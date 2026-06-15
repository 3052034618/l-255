import { useState, useEffect, useMemo, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  LayoutGrid, List, Calendar, Search, Filter, Download, Users, Clock, AlertTriangle, CheckCircle2, ArrowUpDown, Sparkles, ChevronLeft, ChevronRight, Clock3, Droplets, Scissors, Bug, Leaf, QrCode, Play, Check, ArrowUpRight, MoreHorizontal, ArrowUpFromLine, ChevronsLeft, ChevronsRight
} from 'lucide-react';
import { StatusBadge, PriorityBadge } from '@/components/ui/Badge';
import { api, getErrorMessage } from '@/lib/api';
import { Toast } from '@/lib/toast';
import { useAuthStore } from '@/store/authStore';
import { useDebounce } from '@/hooks/useDebounce';
import { users, teams, districts, type WorkOrder, type WorkOrderStatus, type WorkOrderType } from '@/data/mockData';
import { cn } from '@/lib/utils';

type ViewMode = 'kanban' | 'list' | 'calendar';
const today = new Date();

interface WorkOrderStats {
  today: number;
  pending: number;
  inProgress: number;
  completed: number;
  escalated: number;
  overdue: number;
}

interface WorkOrderListResponse {
  records: WorkOrder[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
  stats: WorkOrderStats;
}

const STATUS_META: Record<WorkOrderStatus, { label: string; color: string; bg: string; border: string; dot: string; text: string; accent: string; dotColor: string }> = {
  pending: { label: '待处理', color: '#f59e0b', bg: 'from-amber-900/40', border: 'border-amber-500/30', dot: 'bg-amber-400', text: 'text-amber-400', accent: 'text-amber-300', dotColor: '#f59e0b' },
  in_progress: { label: '进行中', color: '#06b6d4', bg: 'from-cyan-900/40', border: 'border-cyan-500/30', dot: 'bg-cyan-400', text: 'text-cyan-400', accent: 'text-cyan-300', dotColor: '#06b6d4' },
  completed: { label: '已完成', color: '#10b981', bg: 'from-emerald-900/40', border: 'border-emerald-500/30', dot: 'bg-emerald-400', text: 'text-emerald-400', accent: 'text-emerald-300', dotColor: '#10b981' },
  escalated: { label: '已升级', color: '#ef4444', bg: 'from-red-900/40', border: 'border-red-500/30', dot: 'bg-red-400', text: 'text-red-400', accent: 'text-red-300', dotColor: '#ef4444' },
  closed: { label: '已关闭', color: '#64748b', bg: 'from-slate-700/40', border: 'border-slate-500/30', dot: 'bg-slate-400', text: 'text-slate-400', accent: 'text-slate-300', dotColor: '#64748b' },
};

const TYPE_META: Record<WorkOrderType, { label: string; icon: any; color: string; bg: string }> = {
  water: { label: '浇水灌溉', icon: Droplets, color: '#3b82f6', bg: 'bg-blue-500' },
  fertilize: { label: '施肥作业', icon: Leaf, color: '#10b981', bg: 'bg-emerald-500' },
  prune: { label: '修剪整形', icon: Scissors, color: '#8b5cf6', bg: 'bg-violet-500' },
  pest_control: { label: '病虫害防治', icon: Bug, color: '#f59e0b', bg: 'bg-amber-500' },
};

const STATUS_ORDER: WorkOrderStatus[] = ['pending', 'in_progress', 'completed', 'escalated', 'closed'];
const TYPE_OPTIONS: WorkOrderType[] = ['water', 'fertilize', 'prune', 'pest_control'];

const isOverdue = (deadline: string, status: string): boolean => {
  if (status === 'completed' || status === 'closed') return false;
  const deadlineTime = new Date(deadline).getTime();
  const now = today.getTime();
  return now - deadlineTime > 2 * 60 * 60 * 1000;
};

const getRemainingTime = (deadline: string, status: string): { text: string; isOverdue: boolean; hours: number } => {
  const deadlineTime = new Date(deadline).getTime();
  const now = today.getTime();
  const diff = deadlineTime - now;
  const hours = Math.ceil(diff / (1000 * 60 * 60));
  const overdue = hours < 0;
  if (status === 'completed' || status === 'closed') {
    return { text: '已完成', isOverdue: false, hours: 0 };
  }
  if (overdue) {
    const absHours = Math.abs(hours);
    if (absHours >= 24) {
      const days = Math.floor(absHours / 24);
      return { text: `超时 ${days}天`, isOverdue: true, hours: -hours };
    }
    return { text: `超时 ${absHours}小时`, isOverdue: true, hours: -hours };
  }
  if (hours < 24) {
    return { text: `剩余 ${hours}小时`, isOverdue: false, hours };
  }
  const days = Math.floor(hours / 24);
  return { text: `剩余 ${days}天`, isOverdue: false, hours };
};

const getProgress = (wo: WorkOrder): number => {
  if (wo.status === 'completed' || wo.status === 'closed') return 100;
  if (wo.status === 'pending') return 0;
  const planStart = new Date(wo.planTime).getTime();
  const deadline = new Date(wo.deadline).getTime();
  const now = today.getTime() - planStart;
  const total = deadline - planStart;
  if (total <= 0) return 50;
  return Math.min(95, Math.max(5, Math.round((now / total) * 100)));
};

const getUserName = (id: number) => users.find(u => u.id === id)?.realName || '未分配';
const getUserAvatar = (id: number) => users.find(u => u.id === id)?.avatar;
const getTeamName = (id: number) => teams.find(t => t.id === id)?.name || '';

interface EnrichedWorkOrder extends WorkOrder {
  assigneeName: string;
  teamName: string;
  overdue: boolean;
  remaining: { text: string; isOverdue: boolean; hours: number };
  progress: number;
  escalatedTime?: string;
}

function enrichOrder(wo: WorkOrder): EnrichedWorkOrder {
  return {
    ...wo,
    assigneeName: getUserName(wo.assigneeId),
    teamName: getTeamName(wo.teamId),
    overdue: isOverdue(wo.deadline, wo.status),
    remaining: getRemainingTime(wo.deadline, wo.status),
    progress: getProgress(wo),
    escalatedTime: wo.escalated ? wo.createdAt : undefined,
  };
}

function formatDateTime(s: string) {
  const d = new Date(s);
  return `${d.getMonth() + 1}/${d.getDate()} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

function formatDateOnly(s: string) {
  const d = new Date(s);
  return `${d.getMonth() + 1}月${d.getDate()}日`;
}

export default function WorkOrderList() {
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const role = user?.role || 'admin';
  const userDistrictIds = user?.districtIds || [];

  const [viewMode, setViewMode] = useState<ViewMode>('kanban');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(15);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [records, setRecords] = useState<EnrichedWorkOrder[]>([]);
  const [loading, setLoading] = useState(false);
  const [stats, setStats] = useState<WorkOrderStats>({ today: 0, pending: 0, inProgress: 0, completed: 0, escalated: 0, overdue: 0 });

  const [searchKeyword, setSearchKeyword] = useState('');
  const [statuses, setStatuses] = useState<WorkOrderStatus[]>([]);
  const [types, setTypes] = useState<WorkOrderType[]>([]);
  const [priorities, setPriorities] = useState<string[]>([]);
  const [selectedTeam, setSelectedTeam] = useState<number | null>(null);
  const [selectedAssignee, setSelectedAssignee] = useState<number | null>(null);
  const [selectedDistrict, setSelectedDistrict] = useState<number | null>(null);
  const [dateRange, setDateRange] = useState<{ start: string | null; end: string | null }>({ start: null, end: null });
  const [onlyEscalated, setOnlyEscalated] = useState(false);
  const [showFilters, setShowFilters] = useState(false);
  const [calendarDate, setCalendarDate] = useState(new Date(today.getFullYear(), today.getMonth(), 1));
  const [selectedCalendarDay, setSelectedCalendarDay] = useState<Date | null>(null);
  const [draggedOrder, setDraggedOrder] = useState<WorkOrder | null>(null);

  const debouncedSearch = useDebounce(searchKeyword, 300);

  useEffect(() => {
    if ((role === 'supervisor' || role === 'technician') && userDistrictIds.length > 0) {
      setSelectedDistrict(userDistrictIds[0]);
    }
  }, [role, userDistrictIds]);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const params: Record<string, any> = {
        page,
        pageSize,
      };

      if (debouncedSearch) params.keyword = debouncedSearch;
      if (statuses.length > 0) params.status = statuses.join(',');
      if (types.length > 0) params.type = types.join(',');
      if (priorities.length > 0) params.priority = priorities.join(',');
      if (selectedTeam) params.teamId = selectedTeam;
      if (selectedAssignee) params.assigneeId = selectedAssignee;
      if (selectedDistrict) params.districtId = selectedDistrict;
      if (dateRange.start) params.dateFrom = dateRange.start;
      if (dateRange.end) params.dateTo = dateRange.end;
      if (onlyEscalated) params.escalated = true;

      const res = await api.get<WorkOrderListResponse>('/workorders', params);
      const data = res.data;
      if (data) {
        setRecords((data.records || []).map(enrichOrder));
        setTotal(data.total || 0);
        setTotalPages(data.totalPages || Math.ceil((data.total || 0) / pageSize));
        setStats(data.stats || { today: 0, pending: 0, inProgress: 0, completed: 0, escalated: 0, overdue: 0 });
      }
    } catch (error) {
      Toast.error(getErrorMessage(error, '获取工单列表失败'));
    } finally {
      setLoading(false);
    }
  }, [page, pageSize, debouncedSearch, statuses, types, priorities, selectedTeam, selectedAssignee, selectedDistrict, dateRange, onlyEscalated]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  useEffect(() => {
    setPage(1);
  }, [debouncedSearch, statuses, types, priorities, selectedTeam, selectedAssignee, selectedDistrict, dateRange, onlyEscalated, pageSize]);

  const toggleArray = <T,>(arr: T[], value: T, setter: (v: T[]) => void) => {
    setter(arr.includes(value) ? arr.filter(v => v !== value) : [...arr, value]);
  };

  const handleDragStart = (wo: WorkOrder) => setDraggedOrder(wo);
  const handleDrop = async (status: WorkOrderStatus) => {
    if (draggedOrder && draggedOrder.status !== status) {
      try {
        await api.patch(`/workorders/${draggedOrder.id}`, { status });
        Toast.success('状态更新成功');
        fetchData();
      } catch (error) {
        Toast.error(getErrorMessage(error, '更新状态失败'));
      }
    }
    setDraggedOrder(null);
  };

  const clearFilters = () => {
    setStatuses([]);
    setTypes([]);
    setPriorities([]);
    setSelectedTeam(null);
    setSelectedAssignee(null);
    if (role !== 'supervisor' && role !== 'technician') {
      setSelectedDistrict(null);
    } else if (userDistrictIds.length > 0) {
      setSelectedDistrict(userDistrictIds[0]);
    }
    setDateRange({ start: null, end: null });
    setSearchKeyword('');
    setOnlyEscalated(false);
    setPage(1);
  };

  const exportOrders = () => {
    Toast.info('导出功能开发中');
  };

  const generateTodayPlan = () => {
    Toast.info('生成今日计划功能开发中');
  };

  const batchAssign = () => {
    if (role === 'worker') {
      Toast.warning('您没有权限执行此操作');
      return;
    }
    Toast.info('批量分配功能开发中');
  };

  const canChangeDistrict = role !== 'supervisor' && role !== 'technician';
  const canAssign = role !== 'worker';

  const activeFilterCount = statuses.length + types.length + priorities.length
    + (selectedTeam ? 1 : 0) + (selectedAssignee ? 1 : 0)
    + ((canChangeDistrict && selectedDistrict) ? 1 : 0)
    + ((dateRange.start || dateRange.end) ? 1 : 0)
    + (onlyEscalated ? 1 : 0);

  return (
    <div className="space-y-5">
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-2xl font-bold text-white font-serif-sc">工单管理</h1>
          <p className="text-sm text-slate-400 mt-1">统一调度与管理养护作业工单，支持多视图协同作业</p>
        </div>
        <div className="flex gap-2">
          <button onClick={generateTodayPlan} className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-forest-600 to-forest-500 text-white text-sm font-medium shadow-lg shadow-forest-500/20 hover:shadow-forest-500/30 transition-all">
            <Sparkles className="w-4 h-4" />一键生成今日计划
          </button>
          {canAssign && (
            <button onClick={batchAssign} className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-800/60 border border-slate-700 text-slate-200 text-sm font-medium hover:bg-slate-700/80 transition-colors">
              <Users className="w-4 h-4" />批量分配
            </button>
          )}
          <button onClick={exportOrders} className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-800/60 border border-slate-700 text-slate-200 text-sm font-medium hover:bg-slate-700/80 transition-colors">
            <Download className="w-4 h-4" />导出
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
        <StatCard title="今日总数" value={stats.today} icon={Clock3} color="#06b6d4" loading={loading} />
        <StatCard title="待处理" value={stats.pending} icon={Clock} color="#f59e0b" loading={loading} />
        <StatCard title="进行中" value={stats.inProgress} icon={Play} color="#06b6d4" pulse loading={loading} />
        <StatCard title="已完成" value={stats.completed} icon={CheckCircle2} color="#10b981" loading={loading} />
        <StatCard title="已升级" value={stats.escalated} icon={ArrowUpRight} color="#ef4444" loading={loading} />
        <StatCard title="超时预警" value={stats.overdue} icon={AlertTriangle} color="#ef4444" pulse danger loading={loading} />
      </div>

      <div className="rounded-2xl bg-slate-850/50 border border-slate-700/50 backdrop-blur-md p-4">
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-[240px]">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
            <input
              value={searchKeyword}
              onChange={(e) => setSearchKeyword(e.target.value)}
              placeholder="搜索工单号 / 绿地名称..."
              className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-800/60 border border-slate-700 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-forest-500/50 focus:border-forest-500/50 transition-all"
            />
          </div>

          <div className="flex rounded-xl bg-slate-800/60 p-1 border border-slate-700">
            {[
              { key: 'kanban' as const, icon: LayoutGrid, label: '看板' },
              { key: 'list' as const, icon: List, label: '列表' },
              { key: 'calendar' as const, icon: Calendar, label: '日历' },
            ].map(v => (
              <button
                key={v.key}
                onClick={() => setViewMode(v.key)}
                className={cn(
                  'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium transition-all',
                  viewMode === v.key ? 'bg-forest-600 text-white shadow-md' : 'text-slate-400 hover:text-white'
                )}
              >
                <v.icon className="w-4 h-4" />{v.label}
              </button>
            ))}
          </div>

          <button
            onClick={() => setShowFilters(!showFilters)}
            className={cn(
              'inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-sm font-medium transition-all border',
              showFilters
                ? 'bg-forest-600/20 border-forest-500/40 text-forest-400'
                : 'bg-slate-800/60 border-slate-700 text-slate-300 hover:text-white'
            )}
          >
            <Filter className="w-4 h-4" />筛选
            {activeFilterCount > 0 ? (
              <span className="px-1.5 h-4 min-w-[16px] rounded-full bg-forest-500 text-[10px] font-bold text-white flex items-center justify-center">
                {activeFilterCount}
              </span>
            ) : null}
          </button>
        </div>

        {showFilters && (
          <div className="mt-4 pt-4 border-t border-slate-700/50 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 xl:grid-cols-8 gap-4 animate-fade-in-up">
            <FilterGroup label="状态">
              <div className="flex flex-wrap gap-2">
                {STATUS_ORDER.map(s => (
                  <button
                    key={s}
                    onClick={() => toggleArray(statuses, s, setStatuses)}
                    className={cn(
                      'px-3 py-1 rounded-lg text-xs font-medium border transition-all',
                      statuses.includes(s)
                        ? `${STATUS_META[s].text} border-current bg-current/10`
                        : 'text-slate-400 border-slate-600 hover:text-slate-300'
                    )}
                  >{STATUS_META[s].label}</button>
                ))}
              </div>
            </FilterGroup>

            <FilterGroup label="类型">
              <div className="flex flex-wrap gap-2">
                {TYPE_OPTIONS.map(t => {
                  const meta = TYPE_META[t];
                  return (
                    <button
                      key={t}
                      onClick={() => toggleArray(types, t, setTypes)}
                      className={cn(
                        'inline-flex items-center gap-1 px-3 py-1 rounded-lg text-xs font-medium border transition-all',
                        types.includes(t)
                          ? 'border-current bg-current/10'
                          : 'text-slate-400 border-slate-600 hover:text-slate-300'
                      )}
                      style={{ color: types.includes(t) ? meta.color : undefined }}
                    >
                      <meta.icon className="w-3 h-3" />{meta.label}</button>
                  );
                })}
              </div>
            </FilterGroup>

            <FilterGroup label="优先级">
              <div className="flex flex-wrap gap-2">
                {[
                  { k: 'high', l: '高', c: '#ef4444' },
                  { k: 'medium', l: '中', c: '#f59e0b' },
                  { k: 'low', l: '低', c: '#3b82f6' },
                ].map(p => (
                  <button
                    key={p.k}
                    onClick={() => toggleArray(priorities, p.k, setPriorities)}
                    className={cn(
                      'px-3 py-1 rounded-lg text-xs font-medium border transition-all',
                      priorities.includes(p.k)
                        ? 'border-current bg-current/10'
                        : 'text-slate-400 border-slate-600 hover:text-slate-300'
                    )}
                    style={{ color: priorities.includes(p.k) ? p.c : undefined }}
                  >{p.l}</button>
                ))}
              </div>
            </FilterGroup>

            {canAssign && (
              <>
                <FilterGroup label="班组">
                  <select
                    value={selectedTeam || ''}
                    onChange={(e) => setSelectedTeam(e.target.value ? Number(e.target.value) : null)}
                    className="w-full px-3 py-1.5 rounded-lg bg-slate-800 border border-slate-700 text-sm text-white focus:outline-none focus:ring-2 focus:ring-forest-500/50"
                  >
                    <option value="">全部班组</option>
                    {teams.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
                  </select>
                </FilterGroup>

                <FilterGroup label="负责人">
                  <select
                    value={selectedAssignee || ''}
                    onChange={(e) => setSelectedAssignee(e.target.value ? Number(e.target.value) : null)}
                    className="w-full px-3 py-1.5 rounded-lg bg-slate-800 border border-slate-700 text-sm text-white focus:outline-none focus:ring-2 focus:ring-forest-500/50"
                  >
                    <option value="">全部人员</option>
                    {users.filter(u => u.role === 'worker').map(u => <option key={u.id} value={u.id}>{u.realName}</option>)}
                  </select>
                </FilterGroup>
              </>
            )}

            <FilterGroup label="区域">
              <select
                value={selectedDistrict || ''}
                onChange={(e) => canChangeDistrict && setSelectedDistrict(e.target.value ? Number(e.target.value) : null)}
                disabled={!canChangeDistrict}
                className={cn(
                  'w-full px-3 py-1.5 rounded-lg bg-slate-800 border border-slate-700 text-sm text-white focus:outline-none focus:ring-2 focus:ring-forest-500/50',
                  !canChangeDistrict && 'opacity-80 cursor-not-allowed'
                )}
              >
                <option value="">全部区域</option>
                {districts
                  .filter(d => canChangeDistrict || userDistrictIds.includes(d.id))
                  .map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
              </select>
            </FilterGroup>

            <FilterGroup label="日期范围">
              <div className="flex gap-2">
                <input
                  type="date"
                  value={dateRange.start || ''}
                  onChange={(e) => setDateRange(prev => ({ ...prev, start: e.target.value || null }))}
                  className="flex-1 px-2 py-1.5 rounded-lg bg-slate-800 border border-slate-700 text-xs text-white focus:outline-none focus:ring-2 focus:ring-forest-500/50"
                />
                <input
                  type="date"
                  value={dateRange.end || ''}
                  onChange={(e) => setDateRange(prev => ({ ...prev, end: e.target.value || null }))}
                  className="flex-1 px-2 py-1.5 rounded-lg bg-slate-800 border border-slate-700 text-xs text-white focus:outline-none focus:ring-2 focus:ring-forest-500/50"
                />
              </div>
            </FilterGroup>

            <FilterGroup label="其他">
              <label className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-slate-800 border border-slate-700 cursor-pointer hover:bg-slate-700/60 transition-colors w-full">
                <input
                  type="checkbox"
                  checked={onlyEscalated}
                  onChange={(e) => setOnlyEscalated(e.target.checked)}
                  className="w-4 h-4 rounded border-slate-600 bg-slate-700 text-red-500 focus:ring-red-500/50"
                />
                <span className={cn(
                  'text-xs font-medium',
                  onlyEscalated ? 'text-red-400' : 'text-slate-300'
                )}>只看升级工单</span>
              </label>
            </FilterGroup>

            <div className="md:col-span-2 lg:col-span-4 xl:col-span-8 flex justify-end">
              <button onClick={clearFilters} className="text-xs text-slate-400 hover:text-white transition-colors">清除全部筛选条件</button>
            </div>
          </div>
        )}
      </div>

      {viewMode === 'kanban' && (
        <KanbanView
          orders={records}
          loading={loading}
          onDragStart={handleDragStart}
          onDragEnd={() => setDraggedOrder(null)}
          onDrop={handleDrop}
          onOpen={(id) => navigate(`/workorders/${id}`)}
          formatDateTime={formatDateTime}
        />
      )}

      {viewMode === 'list' && (
        <ListView
          orders={records}
          loading={loading}
          onOpen={(id) => navigate(`/workorders/${id}`)}
          formatDateTime={formatDateTime}
        />
      )}

      {viewMode === 'calendar' && (
        <CalendarView
          orders={records}
          loading={loading}
          calendarDate={calendarDate}
          setCalendarDate={setCalendarDate}
          selectedDay={selectedCalendarDay}
          setSelectedDay={setSelectedCalendarDay}
          onOpen={(id) => navigate(`/workorders/${id}`)}
          formatDateTime={formatDateTime}
        />
      )}

      <Pagination
        page={page}
        pageSize={pageSize}
        total={total}
        totalPages={totalPages}
        onPageChange={setPage}
        onPageSizeChange={(s) => { setPageSize(s); setPage(1); }}
      />
    </div>
  );
}

function FilterGroup({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <div className="text-xs text-slate-400 mb-1.5 font-medium">{label}</div>
      {children}
    </div>
  );
}

function StatCard({ title, value, icon: Icon, color, pulse, danger, loading }: { title: string; value: number; icon: any; color: string; pulse?: boolean; danger?: boolean; loading?: boolean }) {
  return (
    <div
      className={cn(
        'relative overflow-hidden rounded-2xl border backdrop-blur-md p-4 transition-all duration-300 hover:scale-[1.02]',
        danger && pulse && value > 0 ? 'animate-pulse-red' : ''
      )}
      style={{
        background: `linear-gradient(135deg, ${color}15, transparent 70%)`,
        borderColor: `${color}30`,
      }}
    >
      <div className="flex items-start justify-between">
        <div>
          <div className="text-xs text-slate-400 font-medium">{title}</div>
          <div className="mt-1.5 flex items-baseline gap-1">
            {loading ? (
              <div className="w-12 h-8 bg-slate-700/50 animate-pulse rounded" />
            ) : (
              <>
                <span className="text-2xl font-bold tracking-tight font-serif-sc" style={{ color }}>{value}</span>
                <span className="text-xs text-slate-500">单</span>
              </>
            )}
          </div>
        </div>
        <div className="p-2 rounded-xl" style={{ background: `${color}20` }}>
          <Icon className="w-5 h-5" style={{ color }} />
        </div>
      </div>
      {danger && value > 0 && (
        <div className="absolute top-2 right-2 w-2 h-2 rounded-full animate-breathe" style={{ background: color }} />
      )}
    </div>
  );
}

function Pagination({ page, pageSize, total, totalPages, onPageChange, onPageSizeChange }: {
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
  onPageChange: (p: number) => void;
  onPageSizeChange: (s: number) => void;
}) {
  const pages: number[] = [];
  const maxVisible = 5;
  let start = Math.max(1, page - Math.floor(maxVisible / 2));
  const end = Math.min(totalPages, start + maxVisible - 1);
  if (end - start + 1 < maxVisible) {
    start = Math.max(1, end - maxVisible + 1);
  }
  for (let i = start; i <= end; i++) pages.push(i);

  return (
    <div className="flex items-center justify-between px-5 py-3.5 rounded-2xl bg-slate-850/50 border border-slate-700/50 backdrop-blur-md">
      <div className="flex items-center gap-4">
        <div className="text-sm text-slate-500">
          共 <span className="text-slate-300 font-semibold">{total}</span> 条记录，
          第 <span className="text-slate-300 font-semibold">{page}</span> / {totalPages || 1} 页
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs text-slate-500">每页</span>
          <select
            value={pageSize}
            onChange={(e) => onPageSizeChange(Number(e.target.value))}
            className="px-2 py-1 rounded-lg bg-slate-800 border border-slate-700 text-xs text-slate-300 focus:outline-none focus:ring-2 focus:ring-forest-500/50"
          >
            {[15, 30, 50].map(s => <option key={s} value={s}>{s}条</option>)}
          </select>
        </div>
      </div>
      <div className="flex items-center gap-1">
        <button
          onClick={() => onPageChange(1)}
          disabled={page === 1}
          className="p-2 rounded-lg text-slate-400 hover:text-slate-200 hover:bg-slate-700/50 transition-all disabled:opacity-40 disabled:cursor-not-allowed"
        >
          <ChevronsLeft className="w-4 h-4" />
        </button>
        <button
          onClick={() => onPageChange(Math.max(1, page - 1))}
          disabled={page === 1}
          className="p-2 rounded-lg text-slate-400 hover:text-slate-200 hover:bg-slate-700/50 transition-all disabled:opacity-40 disabled:cursor-not-allowed"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>
        <div className="flex items-center gap-1 mx-2">
          {pages.map(p => (
            <button
              key={p}
              onClick={() => onPageChange(p)}
              className={cn(
                'w-8 h-8 rounded-lg text-sm font-medium transition-all',
                page === p
                  ? 'bg-gradient-to-r from-forest-600 to-emerald-600 text-white shadow-md'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-700/50'
              )}
            >
              {p}
            </button>
          ))}
        </div>
        <button
          onClick={() => onPageChange(Math.min(totalPages || 1, page + 1))}
          disabled={page >= totalPages}
          className="p-2 rounded-lg text-slate-400 hover:text-slate-200 hover:bg-slate-700/50 transition-all disabled:opacity-40 disabled:cursor-not-allowed"
        >
          <ChevronRight className="w-4 h-4" />
        </button>
        <button
          onClick={() => onPageChange(totalPages || 1)}
          disabled={page >= totalPages}
          className="p-2 rounded-lg text-slate-400 hover:text-slate-200 hover:bg-slate-700/50 transition-all disabled:opacity-40 disabled:cursor-not-allowed"
        >
          <ChevronsRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}

function KanbanView({ orders, loading, onDragStart, onDragEnd, onDrop, onOpen, formatDateTime }: {
  orders: EnrichedWorkOrder[];
  loading: boolean;
  onDragStart: (wo: WorkOrder) => void;
  onDragEnd: () => void;
  onDrop: (s: WorkOrderStatus) => void;
  onOpen: (id: number) => void;
  formatDateTime: (s: string) => string;
}) {
  const columns = STATUS_ORDER.map(status => ({
    status,
    items: orders.filter(o => o.status === status),
  }));

  if (loading) {
    return (
      <div className="grid grid-cols-1 xl:grid-cols-2 2xl:grid-cols-5 gap-4">
        {STATUS_ORDER.map(status => (
          <div
            key={status}
            className="rounded-2xl border border-slate-700/40 backdrop-blur-md bg-slate-800/30 p-3 min-h-[400px]"
          >
            <div className="h-6 w-20 bg-slate-700/50 animate-pulse rounded mb-3" />
            <div className="space-y-2.5">
              {[1, 2, 3].map(i => (
                <div key={i} className="h-32 bg-slate-700/40 animate-pulse rounded-xl" style={{ animationDelay: `${i * 80}ms` }} />
              ))}
            </div>
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 xl:grid-cols-2 2xl:grid-cols-5 gap-4 min-h-[600px]">
      {columns.map(col => {
        const meta = STATUS_META[col.status];
        return (
          <div
            key={col.status}
            onDragOver={(e) => e.preventDefault()}
            onDrop={() => onDrop(col.status)}
            className={cn(
              'rounded-2xl border backdrop-blur-md bg-gradient-to-b p-3 transition-all',
              meta.bg,
              meta.border
            )}
          >
            <div className="flex items-center justify-between mb-3 px-1">
              <div className="flex items-center gap-2">
                <span className={cn('w-2.5 h-2.5 rounded-full', meta.dot)} />
                <span className="text-sm font-semibold" style={{ color: meta.color }}>{meta.label}</span>
                <span className="px-2 py-0.5 rounded-full text-[11px] font-bold" style={{ background: `${meta.color}25`, color: meta.color }}>{col.items.length}</span>
              </div>
              <button className="p-1 rounded-md hover:bg-slate-700/50 text-slate-500 hover:text-slate-300 transition-colors">
                <MoreHorizontal className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2.5 max-h-[calc(100vh-480px)] overflow-y-auto pr-1 custom-scrollbar">
              {col.items.map(wo => {
                const typeMeta = TYPE_META[wo.type as WorkOrderType];
                const isEscalated = wo.status === 'escalated' || wo.escalated;
                return (
                  <div
                    key={wo.id}
                    draggable
                    onDragStart={() => onDragStart(wo)}
                    onDragEnd={onDragEnd}
                    onClick={() => onOpen(wo.id)}
                    className={cn(
                      'group relative rounded-xl border backdrop-blur-sm p-3.5 cursor-grab active:cursor-grabbing transition-all duration-200 hover:shadow-xl hover:-translate-y-0.5 overflow-hidden',
                      'bg-slate-850/70 border-slate-700/60 hover:border-slate-600',
                      wo.overdue ? 'ring-1 ring-red-500/50' : ''
                    )}
                  >
                    {isEscalated && (
                      <div className="absolute left-0 top-0 bottom-0 w-1 bg-gradient-to-b from-red-500 to-red-600 shadow-[0_0_12px_rgba(239,68,68,0.6)]" />
                    )}
                    <div className={cn(isEscalated && 'pl-2')}>
                      <div className="flex items-start justify-between mb-2 gap-2">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="text-[11px] font-mono text-slate-500 group-hover:text-slate-400">WO{String(wo.id).padStart(6, '0')}</span>
                          {isEscalated && (
                            <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-md text-[9px] font-bold bg-red-500/20 text-red-400 border border-red-500/30">
                              <ArrowUpFromLine className="w-2.5 h-2.5" /> 升级
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-1">
                          {isEscalated && wo.escalatedTime && (
                            <span className="text-[9px] text-red-400/80 font-mono mr-1">
                              {formatDateOnly(wo.escalatedTime)}
                            </span>
                          )}
                          <PriorityCorner priority={wo.priority} />
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 mb-1.5">
                        <div className="p-1 rounded-md" style={{ background: `${typeMeta.color}20` }}>
                          <typeMeta.icon className="w-3.5 h-3.5" style={{ color: typeMeta.color }} />
                        </div>
                        <span className="text-sm font-semibold text-white line-clamp-1">{wo.title}</span>
                      </div>

                      <div className="flex items-center justify-between mb-2.5">
                        <div className="flex items-center gap-1.5">
                          {getUserAvatar(wo.assigneeId) ? (
                            <img src={getUserAvatar(wo.assigneeId)} alt="" className="w-5 h-5 rounded-full border border-slate-600" />
                          ) : (
                            <div className="w-5 h-5 rounded-full bg-slate-700 flex items-center justify-center text-[9px] text-slate-400">{wo.assigneeName?.[0]}</div>
                          )}
                          <span className="text-[11px] text-slate-400">{wo.assigneeName}</span>
                        </div>
                      </div>

                      <div className="flex items-center justify-between text-[10px] mb-2">
                        <span className="text-slate-500">{formatDateTime(wo.planTime)}</span>
                        <span className={cn(
                          'font-semibold inline-flex items-center gap-1',
                          wo.remaining.isOverdue ? 'text-red-400' : 'text-slate-400'
                        )}>
                          {wo.remaining.isOverdue && <AlertTriangle className="w-3 h-3" />}
                          {wo.remaining.text}
                        </span>
                      </div>

                      <div className="h-1.5 rounded-full bg-slate-700/60 overflow-hidden">
                        <div
                          className={cn('h-full rounded-full transition-all', wo.remaining.isOverdue ? 'bg-red-500' : '')}
                          style={{
                            width: `${wo.progress}%`,
                            background: wo.remaining.isOverdue ? undefined : `linear-gradient(90deg, ${meta.color}, ${meta.color}aa)`,
                          }}
                        />
                      </div>
                    </div>
                  </div>
                );
              })}
              {col.items.length === 0 && (
                <div className="py-12 text-center text-xs text-slate-500 border-2 border-dashed border-slate-700/40 rounded-xl">
                  暂无工单
                </div>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}

function PriorityCorner({ priority }: { priority: string }) {
  const config = {
    high: { c: '#ef4444', l: '高' },
    medium: { c: '#f59e0b', l: '中' },
    low: { c: '#3b82f6', l: '低' },
  }[priority] || { c: '#64748b', l: '-' };
  return (
    <span
      className="px-1.5 py-0.5 rounded-md text-[9px] font-bold"
      style={{ background: `${config.c}20`, color: config.c }}
    >{config.l}</span>
  );
}

function ListView({ orders, loading, onOpen, formatDateTime }: {
  orders: EnrichedWorkOrder[];
  loading: boolean;
  onOpen: (id: number) => void;
  formatDateTime: (s: string) => string;
}) {
  if (loading) {
    return (
      <div className="rounded-2xl bg-slate-850/50 border border-slate-700/50 backdrop-blur-md p-4">
        <div className="space-y-3">
          {[1, 2, 3, 4, 5, 6, 7, 8].map(i => (
            <div key={i} className="h-14 bg-slate-700/40 animate-pulse rounded-xl" style={{ animationDelay: `${i * 50}ms` }} />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-2xl bg-slate-850/50 border border-slate-700/50 backdrop-blur-md overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="border-b border-slate-700/50">
              {['工单号', '类型', '标题', '优先级', '负责人', '班组', '计划时间', '状态', '剩余时间', '实际工时', '操作'].map((h, i) => (
                <th key={h} className={cn(
                  'px-4 py-3 text-left text-xs font-semibold text-slate-400 whitespace-nowrap',
                  i === 0 && 'pl-6'
                )}>
                  <div className="inline-flex items-center gap-1">{h} {i < 3 && <ArrowUpDown className="w-3 h-3" />}</div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {orders.map(wo => {
              const typeMeta = TYPE_META[wo.type as WorkOrderType];
              const isEscalated = wo.status === 'escalated' || wo.escalated;
              return (
                <tr
                  key={wo.id}
                  onClick={() => onOpen(wo.id)}
                  className={cn(
                    'border-b border-slate-700/30 cursor-pointer transition-colors hover:bg-slate-800/40',
                    wo.overdue && 'bg-red-950/20',
                    isEscalated && 'border-l-4 border-l-red-500'
                  )}
                >
                  <td className="px-4 py-3 pl-6">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs text-slate-400">WO{String(wo.id).padStart(6, '0')}</span>
                      {isEscalated && <span className="text-[9px] text-red-400">●</span>}
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <span className="inline-flex items-center gap-1 text-xs" style={{ color: typeMeta.color }}>
                      <typeMeta.icon className="w-3.5 h-3.5" />{typeMeta.label}</span>
                  </td>
                  <td className="px-4 py-3 text-sm text-white font-medium">{wo.title}</td>
                  <td className="px-4 py-3"><PriorityBadge priority={wo.priority} /></td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-1.5">
                      {getUserAvatar(wo.assigneeId) ? (
                        <img src={getUserAvatar(wo.assigneeId)} alt="" className="w-5 h-5 rounded-full" />
                      ) : null}
                      <span className="text-xs text-slate-400">{wo.assigneeName}</span>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-400">{wo.teamName}</td>
                  <td className="px-4 py-3 text-xs text-slate-400 whitespace-nowrap">{formatDateTime(wo.planTime)}</td>
                  <td className="px-4 py-3"><StatusBadge status={wo.status} type="workorder" /></td>
                  <td className="px-4 py-3">
                    <span className={cn(
                      'text-xs font-medium inline-flex items-center gap-1',
                      wo.remaining.isOverdue ? 'text-red-400' : 'text-slate-400'
                    )}>
                      {wo.remaining.isOverdue && <AlertTriangle className="w-3 h-3" />}
                      {wo.remaining.text}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-400">{wo.workHours ? `${wo.workHours}h` : '-'}</td>
                  <td className="px-4 py-3 pr-6">
                    <div className="flex items-center gap-1" onClick={e => e.stopPropagation()}>
                      {wo.status === 'pending' && (
                        <button className="p-1.5 rounded-lg bg-slate-700/60 hover:bg-forest-600/30 hover:text-forest-400 text-slate-400 transition-colors" title="扫码打卡">
                          <QrCode className="w-3.5 h-3.5" />
                        </button>
                      )}
                      {wo.status === 'in_progress' && (
                        <>
                          <button className="p-1.5 rounded-lg bg-slate-700/60 hover:bg-emerald-600/30 hover:text-emerald-400 text-slate-400 transition-colors" title="完成">
                            <Check className="w-3.5 h-3.5" />
                          </button>
                          <button className="p-1.5 rounded-lg bg-slate-700/60 hover:bg-red-600/30 hover:text-red-400 text-slate-400 transition-colors" title="升级">
                            <ArrowUpRight className="w-3.5 h-3.5" />
                          </button>
                        </>
                      )}
                      <button onClick={() => onOpen(wo.id)} className="p-1.5 rounded-lg bg-slate-700/60 hover:bg-slate-600 text-slate-400 hover:text-white transition-colors" title="查看">
                        <List className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
            {orders.length === 0 && (
              <tr><td colSpan={11} className="px-6 py-16 text-center text-slate-500">暂无匹配的工单数据</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function CalendarView({ orders, loading, calendarDate, setCalendarDate, selectedDay, setSelectedDay, onOpen, formatDateTime }: {
  orders: EnrichedWorkOrder[];
  loading: boolean;
  calendarDate: Date;
  setCalendarDate: (d: Date) => void;
  selectedDay: Date | null;
  setSelectedDay: (d: Date | null) => void;
  onOpen: (id: number) => void;
  formatDateTime: (s: string) => string;
}) {
  const year = calendarDate.getFullYear();
  const month = calendarDate.getMonth();
  const firstDay = new Date(year, month, 1);
  const lastDay = new Date(year, month + 1, 0);
  const startWeekday = firstDay.getDay();
  const daysInMonth = lastDay.getDate();

  const cells: (Date | null)[] = [];
  for (let i = 0; i < startWeekday; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(new Date(year, month, d));
  while (cells.length % 7 !== 0) cells.push(null);

  const getDayOrders = (d: Date) => orders.filter(wo => {
    const pd = new Date(wo.planTime);
    return pd.toDateString() === d.toDateString();
  });

  const weekdayNames = ['日', '一', '二', '三', '四', '五', '六'];

  const prevMonth = () => setCalendarDate(new Date(year, month - 1, 1));
  const nextMonth = () => setCalendarDate(new Date(year, month + 1, 1));

  const selectedOrders = selectedDay ? getDayOrders(selectedDay) : [];

  if (loading) {
    return (
      <div className="rounded-2xl bg-slate-850/50 border border-slate-700/50 backdrop-blur-md p-4 min-h-[600px]">
        <div className="h-8 w-40 bg-slate-700/50 animate-pulse rounded mb-6" />
        <div className="grid grid-cols-7 gap-1">
          {Array.from({ length: 42 }).map((_, i) => (
            <div key={i} className="aspect-square bg-slate-700/30 animate-pulse rounded-xl" style={{ animationDelay: `${i * 30}ms` }} />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 xl:grid-cols-4 gap-4">
      <div className="xl:col-span-3 rounded-2xl bg-slate-850/50 border border-slate-700/50 backdrop-blur-md p-4">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <button onClick={prevMonth} className="p-2 rounded-xl hover:bg-slate-700/60 text-slate-400 hover:text-white transition-colors"><ChevronLeft className="w-4 h-4" /></button>
            <h3 className="text-lg font-bold text-white font-serif-sc">{year}年{month + 1}月</h3>
            <button onClick={nextMonth} className="p-2 rounded-xl hover:bg-slate-700/60 text-slate-400 hover:text-white transition-colors"><ChevronRight className="w-4 h-4" /></button>
          </div>
          <button
            onClick={() => setSelectedDay(new Date(today))}
            className="px-3 py-1.5 rounded-lg text-xs font-medium bg-forest-600/20 border border-forest-500/40 text-forest-400 hover:bg-forest-600/30 transition-colors">今天</button>
        </div>

        <div className="grid grid-cols-7 gap-1">
          {weekdayNames.map((n, i) => (
            <div key={n} className={cn(
              'py-2 text-center text-xs font-semibold text-center',
              i === 0 || i === 6 ? 'text-red-400' : 'text-slate-400'
            )}>{n}</div>
          ))}
          {cells.map((d, i) => {
            if (!d) return <div key={`empty-${i}`} className="aspect-square" />;
            const dayOrders = getDayOrders(d);
            const isToday = d.toDateString() === today.toDateString();
            const isSelected = selectedDay?.toDateString() === d.toDateString();
            const hasEscalated = dayOrders.some(o => o.status === 'escalated' || o.escalated);
            const hasOverdue = dayOrders.some(o => o.overdue);
            return (
              <button
                key={i}
                onClick={() => setSelectedDay(d)}
                className={cn(
                  'aspect-square rounded-xl p-1.5 text-left transition-all border relative',
                  isSelected ? 'bg-forest-600/20 border-forest-500/50' : 'bg-slate-800/40 border-transparent hover:bg-slate-700/40 hover:border-slate-600/50',
                  isToday && !isSelected && 'ring-1 ring-forest-500/40'
                )}
              >
                <div className={cn(
                  'text-xs font-medium mb-1',
                  isToday ? 'text-forest-400' : d.getMonth() === month ? 'text-slate-300' : 'text-slate-600'
                )}>{d.getDate()}</div>
                <div className="space-y-0.5 overflow-hidden max-h-[calc(100%-2rem)]">
                  {dayOrders.slice(0, 3).map(wo => {
                    const tm = TYPE_META[wo.type as WorkOrderType];
                    const isEsc = wo.status === 'escalated' || wo.escalated;
                    return (
                      <div
                        key={wo.id}
                        onClick={(e) => { e.stopPropagation(); onOpen(wo.id); }}
                        className={cn(
                          'text-[9px] px-1 py-0.5 rounded truncate font-medium text-white/90 cursor-pointer hover:opacity-80 transition-opacity',
                          isEsc && 'ring-1 ring-red-400/60'
                        )}
                        style={{ background: isEsc ? '#dc2626' : tm.color }}
                        title={wo.title}
                      >
                        {wo.title}
                      </div>
                    );
                  })}
                  {dayOrders.length > 3 && (
                    <div className="text-[9px] text-slate-500 pl-1">+{dayOrders.length - 3} 更多</div>
                  )}
                </div>
                {(hasEscalated || hasOverdue) && (
                  <div className="absolute top-1 right-1 flex gap-0.5">
                    {hasEscalated && <div className="w-1.5 h-1.5 rounded-full bg-red-500" />}
                    {hasOverdue && <div className="w-1.5 h-1.5 rounded-full bg-amber-500" />}
                  </div>
                )}
              </button>
            );
          })}
        </div>
      </div>

      <div className="rounded-2xl bg-slate-850/50 border border-slate-700/50 backdrop-blur-md p-4">
        <h3 className="text-sm font-bold text-white mb-3 flex items-center gap-2">
          <Calendar className="w-4 h-4 text-forest-400" />
          {selectedDay ? `${selectedDay.getMonth() + 1}月${selectedDay.getDate()}日 工单列表` : '选择日期查看工单'}
        </h3>
        <div className="space-y-2 max-h-[600px] overflow-y-auto custom-scrollbar">
          {selectedOrders.length === 0 ? (
            <div className="py-12 text-center text-xs text-slate-500">{selectedDay ? '当日暂无工单' : '点击日历选择日期'}</div>
          ) : (
            selectedOrders.map(wo => {
              const tm = TYPE_META[wo.type as WorkOrderType];
              const isEscalated = wo.status === 'escalated' || wo.escalated;
              return (
                <div
                  key={wo.id}
                  onClick={() => onOpen(wo.id)}
                  className={cn(
                    'rounded-xl border p-3 cursor-pointer hover:bg-slate-700/60 hover:border-slate-600 transition-all relative overflow-hidden',
                    isEscalated ? 'bg-red-950/20 border-red-500/30' : 'bg-slate-800/60 border-slate-700/60'
                  )}>
                  {isEscalated && (
                    <div className="absolute left-0 top-0 bottom-0 w-1 bg-gradient-to-b from-red-500 to-red-600 shadow-[0_0_8px_rgba(239,68,68,0.5)]" />
                  )}
                  <div className={cn(isEscalated && 'pl-2')}>
                    <div className="flex items-start justify-between mb-1.5">
                      <div className="flex items-center gap-1.5">
                        <div className="p-1 rounded-md" style={{ background: `${tm.color}20` }}>
                          <tm.icon className="w-3 h-3" style={{ color: tm.color }} />
                        </div>
                        <span className="text-xs font-mono text-slate-400">WO{String(wo.id).padStart(6, '0')}</span>
                        {isEscalated && (
                          <span className="text-[9px] px-1 py-0.5 rounded bg-red-500/20 text-red-400 font-bold">升级</span>
                        )}
                      </div>
                      <StatusBadge status={wo.status} type="workorder" size="sm" />
                    </div>
                    <div className="text-sm font-medium text-white mb-1 line-clamp-1">{wo.title}</div>
                    <div className="flex items-center justify-between text-[10px]">
                      <span className="text-slate-500">{formatDateTime(wo.planTime)}</span>
                      <span className={wo.remaining.isOverdue ? 'text-red-400' : 'text-slate-400'}>{wo.remaining.text}</span>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
