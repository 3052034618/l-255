import { useState, useMemo } from 'react';
import {
  Bug,
  Search,
  Filter,
  Grid3X3,
  List,
  Calendar,
  MapPin,
  User,
  AlertTriangle,
  Clock,
  Eye,
  HelpCircle,
  ChevronDown,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import {
  pestAlerts,
  greenlands,
  users,
  districts,
  type PestAlert,
  type PestSeverity,
  type PestAlertStatus,
} from '@/data/mockData';
import { StatusBadge, PriorityBadge } from '@/components/ui/Badge';
import { cn } from '@/lib/utils';

type ViewMode = 'kanban' | 'table';

interface StatusColumn {
  key: PestAlertStatus;
  label: string;
  color: string;
  bg: string;
  border: string;
  text: string;
  bar: string;
}

const STATUS_COLUMNS: StatusColumn[] = [
  { key: 'pending_identify', label: '待识别', color: 'amber', bg: 'bg-amber-500/15', border: 'border-amber-500/30', text: 'text-amber-400', bar: 'bg-amber-500' },
  { key: 'identified', label: '已识别', color: 'blue', bg: 'bg-blue-500/15', border: 'border-blue-500/30', text: 'text-blue-400', bar: 'bg-blue-500' },
  { key: 'pending_approval', label: '待审批', color: 'violet', bg: 'bg-violet-500/15', border: 'border-violet-500/30', text: 'text-violet-400', bar: 'bg-violet-500' },
  { key: 'in_treatment', label: '防治中', color: 'orange', bg: 'bg-orange-500/15', border: 'border-orange-500/30', text: 'text-orange-400', bar: 'bg-orange-500' },
  { key: 'pending_recheck', label: '待复检', color: 'cyan', bg: 'bg-cyan-500/15', border: 'border-cyan-500/30', text: 'text-cyan-400', bar: 'bg-cyan-500' },
  { key: 'closed', label: '已闭环', color: 'emerald', bg: 'bg-emerald-500/15', border: 'border-emerald-500/30', text: 'text-emerald-400', bar: 'bg-emerald-500' },
];

const STATUS_ORDER: PestAlertStatus[] = [
  'pending_identify',
  'identified',
  'pending_approval',
  'in_treatment',
  'pending_recheck',
  'closed',
];

const severityConfig: Record<PestSeverity, { label: string; color: string; bg: string }> = {
  light: { label: '轻微', color: 'text-blue-400', bg: 'bg-blue-500/20' },
  medium: { label: '中等', color: 'text-amber-400', bg: 'bg-amber-500/20' },
  severe: { label: '严重', color: 'text-red-400', bg: 'bg-red-500/20' },
};

function getProgress(status: PestAlertStatus): number {
  const idx = STATUS_ORDER.indexOf(status);
  return Math.round(((idx + 1) / STATUS_ORDER.length) * 100);
}

function formatDate(dateStr: string): string {
  const d = new Date(dateStr);
  const now = new Date('2026-06-16T10:00:00');
  const diff = now.getTime() - d.getTime();
  const hours = Math.floor(diff / (1000 * 60 * 60));
  const days = Math.floor(hours / 24);
  if (days > 0) return `${days}天前`;
  if (hours > 0) return `${hours}小时前`;
  return '刚刚';
}

function getDuration(start: string): string {
  const d = new Date(start);
  const now = new Date('2026-06-16T10:00:00');
  const diff = now.getTime() - d.getTime();
  const hours = Math.floor(diff / (1000 * 60 * 60));
  const days = Math.floor(hours / 24);
  const remainHours = hours % 24;
  if (days > 0) return `${days}天${remainHours}h`;
  return `${hours}h`;
}

interface StatusStatCardProps {
  column: StatusColumn;
  count: number;
  active: boolean;
  onClick: () => void;
}

function StatusStatCard({ column, count, active, onClick }: StatusStatCardProps) {
  return (
    <button
      onClick={onClick}
      className={cn(
        'relative overflow-hidden rounded-xl border p-4 text-left transition-all duration-300 hover:scale-[1.02] hover:shadow-lg',
        column.bg,
        column.border,
        active ? 'ring-2 ring-offset-2 ring-offset-slate-900 shadow-xl scale-[1.02]' : ''
      )}
      style={{ boxShadow: active ? `0 0 20px ${column.color}40` : undefined }}
    >
      <div className={cn('absolute top-0 left-0 right-0 h-1', column.bar)} />
      <div className="flex items-start justify-between">
        <div>
          <p className={cn('text-sm font-medium', column.text)}>{column.label}</p>
          <p className={cn('text-3xl font-bold mt-2 font-serif-sc tabular-nums', column.text)}>
            {count}
          </p>
        </div>
        <div className={cn(
          'w-10 h-10 rounded-lg flex items-center justify-center',
          column.bg
        )}>
          {column.key === 'pending_identify' && <Clock className={cn('w-5 h-5', column.text)} />}
          {column.key === 'identified' && <Eye className={cn('w-5 h-5', column.text)} />}
          {column.key === 'pending_approval' && <AlertTriangle className={cn('w-5 h-5', column.text)} />}
          {column.key === 'in_treatment' && <Bug className={cn('w-5 h-5', column.text)} />}
          {column.key === 'pending_recheck' && <Search className={cn('w-5 h-5', column.text)} />}
          {column.key === 'closed' && <CheckCircleDone className={cn('w-5 h-5', column.text)} />}
        </div>
      </div>
    </button>
  );
}

function CheckCircleDone({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
      <polyline points="22 4 12 14.01 9 11.01" />
    </svg>
  );
}

interface AlertCardProps {
  alert: PestAlert;
  onClick: () => void;
}

function AlertCard({ alert, onClick }: AlertCardProps) {
  const greenland = greenlands.find((g) => g.id === alert.greenlandId);
  const reporter = users.find((u) => u.id === alert.reporterId);
  const statusIdx = STATUS_ORDER.indexOf(alert.status);
  const progress = getProgress(alert.status);
  const severity = alert.aiResult?.severity;

  return (
    <div
      onClick={onClick}
      className="group bg-slate-800/60 hover:bg-slate-800 rounded-xl border border-slate-700/50 overflow-hidden cursor-pointer transition-all duration-200 hover:border-slate-600 hover:shadow-lg animate-fade-in"
    >
      <div className="flex gap-3 p-3">
        <div className="relative w-20 h-20 rounded-lg overflow-hidden flex-shrink-0 bg-slate-700">
          <img
            src={alert.photos[0]}
            alt="告警图片"
            className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-300"
          />
          {!alert.aiResult && (
            <div className="absolute inset-0 bg-slate-900/60 flex items-center justify-center">
              <HelpCircle className="w-6 h-6 text-slate-400" />
            </div>
          )}
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-2 mb-1">
            <span className="text-xs font-mono text-slate-500">
              #PA{String(alert.id).padStart(5, '0')}
            </span>
            {severity && (
              <span className={cn(
                'text-[10px] px-1.5 py-0.5 rounded font-medium shrink-0',
                severityConfig[severity].bg,
                severityConfig[severity].color
              )}>
                {severityConfig[severity].label}
              </span>
            )}
          </div>

          <p className="text-sm font-medium text-slate-200 line-clamp-1 mb-1">
            {alert.aiResult?.pestName || 'AI识别中...'}
          </p>

          <div className="flex items-center gap-1 text-xs text-slate-500 mb-1">
            <MapPin className="w-3 h-3 flex-shrink-0" />
            <span className="truncate">{greenland?.name}</span>
          </div>

          <div className="flex items-center gap-1 text-xs text-slate-500">
            <Calendar className="w-3 h-3 flex-shrink-0" />
            <span>{formatDate(alert.createdAt)}</span>
          </div>
        </div>
      </div>

      <div className="px-3 pb-2 flex items-center justify-between">
        <div className="flex items-center gap-1.5">
          {reporter?.avatar ? (
            <img
              src={reporter.avatar}
              alt={reporter.realName}
              className="w-5 h-5 rounded-full border border-slate-600"
            />
          ) : (
            <div className="w-5 h-5 rounded-full bg-slate-600 flex items-center justify-center">
              <User className="w-3 h-3 text-slate-400" />
            </div>
          )}
          <span className="text-[11px] text-slate-400">{reporter?.realName}</span>
        </div>
        <StatusBadge status={alert.status} type="pest" />
      </div>

      <div className="px-3 pb-3">
        <div className="flex items-center justify-between text-[10px] text-slate-500 mb-1">
          <span>处理进度</span>
          <span>{statusIdx + 1}/{STATUS_ORDER.length}</span>
        </div>
        <div className="h-1.5 bg-slate-700/50 rounded-full overflow-hidden">
          <div
            className={cn('h-full rounded-full transition-all duration-500', STATUS_COLUMNS[statusIdx].bar)}
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>
    </div>
  );
}

export default function PestAlertList() {
  const navigate = useNavigate();
  const [viewMode, setViewMode] = useState<ViewMode>('kanban');
  const [activeStatus, setActiveStatus] = useState<PestAlertStatus | null>(null);
  const [showFilters, setShowFilters] = useState(false);

  const [filters, setFilters] = useState({
    severity: '' as '' | PestSeverity,
    reporter: '',
    district: '',
    keyword: '',
    dateFrom: '',
    dateTo: '',
  });

  const statusCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    STATUS_ORDER.forEach((s) => (counts[s] = 0));
    pestAlerts.forEach((a) => {
      counts[a.status] = (counts[a.status] || 0) + 1;
    });
    return counts;
  }, []);

  const filteredAlerts = useMemo(() => {
    return pestAlerts.filter((alert) => {
      if (activeStatus && alert.status !== activeStatus) return false;
      if (filters.severity && alert.aiResult?.severity !== filters.severity) return false;
      if (filters.reporter && alert.reporterId !== Number(filters.reporter)) return false;
      if (filters.district) {
        const gl = greenlands.find((g) => g.id === alert.greenlandId);
        if (gl?.districtId !== Number(filters.district)) return false;
      }
      if (filters.keyword) {
        const kw = filters.keyword.toLowerCase();
        const gl = greenlands.find((g) => g.id === alert.greenlandId);
        const reporter = users.find((u) => u.id === alert.reporterId);
        if (
          !alert.aiResult?.pestName.toLowerCase().includes(kw) &&
          !gl?.name.toLowerCase().includes(kw) &&
          !reporter?.realName.includes(kw)
        ) {
          return false;
        }
      }
      if (filters.dateFrom && new Date(alert.createdAt) < new Date(filters.dateFrom)) return false;
      if (filters.dateTo && new Date(alert.createdAt) > new Date(filters.dateTo + 'T23:59:59')) return false;
      return true;
    });
  }, [activeStatus, filters]);

  const groupedAlerts = useMemo(() => {
    const groups: Record<string, PestAlert[]> = {};
    STATUS_ORDER.forEach((s) => (groups[s] = []));
    filteredAlerts.forEach((a) => {
      groups[a.status].push(a);
    });
    return groups;
  }, [filteredAlerts]);

  return (
    <div className="space-y-4 p-4 max-w-[1920px] mx-auto">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white font-serif-sc flex items-center gap-2">
            <Bug className="w-6 h-6 text-amber-400" />
            病虫害告警看板
          </h1>
          <p className="text-sm text-slate-400 mt-1">实时监控病虫害告警，追踪处置全流程</p>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex items-center bg-slate-800/60 rounded-lg border border-slate-700/50 p-0.5">
            <button
              onClick={() => setViewMode('kanban')}
              className={cn(
                'flex items-center gap-1.5 px-3 py-1.5 rounded-md text-sm font-medium transition-all',
                viewMode === 'kanban'
                  ? 'bg-blue-500/20 text-blue-400 border border-blue-500/30'
                  : 'text-slate-400 hover:text-slate-200'
              )}
            >
              <Grid3X3 className="w-4 h-4" />
              看板视图
            </button>
            <button
              onClick={() => setViewMode('table')}
              className={cn(
                'flex items-center gap-1.5 px-3 py-1.5 rounded-md text-sm font-medium transition-all',
                viewMode === 'table'
                  ? 'bg-blue-500/20 text-blue-400 border border-blue-500/30'
                  : 'text-slate-400 hover:text-slate-200'
              )}
            >
              <List className="w-4 h-4" />
              表格视图
            </button>
          </div>
          <button
            onClick={() => setShowFilters(!showFilters)}
            className={cn(
              'flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium transition-all border',
              showFilters
                ? 'bg-violet-500/20 text-violet-400 border-violet-500/30'
                : 'bg-slate-800/60 text-slate-300 border-slate-700/50 hover:border-slate-600'
            )}
          >
            <Filter className="w-4 h-4" />
            高级筛选
            <ChevronDown className={cn('w-3 h-3 transition-transform', showFilters && 'rotate-180')} />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-6 gap-3">
        {STATUS_COLUMNS.map((col) => (
          <StatusStatCard
            key={col.key}
            column={col}
            count={statusCounts[col.key] || 0}
            active={activeStatus === col.key}
            onClick={() => setActiveStatus(activeStatus === col.key ? null : col.key)}
          />
        ))}
      </div>

      {showFilters && (
        <div className="glass-card p-4 animate-fade-in">
          <div className="grid grid-cols-6 gap-3">
            <div>
              <label className="block text-xs text-slate-400 mb-1.5">严重程度</label>
              <select
                value={filters.severity}
                onChange={(e) => setFilters({ ...filters, severity: e.target.value as PestSeverity | '' })}
                className="select-field text-sm"
              >
                <option value="">全部</option>
                <option value="light">轻微</option>
                <option value="medium">中等</option>
                <option value="severe">严重</option>
              </select>
            </div>
            <div>
              <label className="block text-xs text-slate-400 mb-1.5">上报时间</label>
              <div className="flex gap-1">
                <input
                  type="date"
                  value={filters.dateFrom}
                  onChange={(e) => setFilters({ ...filters, dateFrom: e.target.value })}
                  className="input-field text-sm w-1/2"
                />
                <input
                  type="date"
                  value={filters.dateTo}
                  onChange={(e) => setFilters({ ...filters, dateTo: e.target.value })}
                  className="input-field text-sm w-1/2"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs text-slate-400 mb-1.5">上报人</label>
              <select
                value={filters.reporter}
                onChange={(e) => setFilters({ ...filters, reporter: e.target.value })}
                className="select-field text-sm"
              >
                <option value="">全部</option>
                {users.filter((u) => u.role === 'worker').map((u) => (
                  <option key={u.id} value={u.id}>{u.realName}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs text-slate-400 mb-1.5">所属区域</label>
              <select
                value={filters.district}
                onChange={(e) => setFilters({ ...filters, district: e.target.value })}
                className="select-field text-sm"
              >
                <option value="">全部</option>
                {districts.map((d) => (
                  <option key={d.id} value={d.id}>{d.name}</option>
                ))}
              </select>
            </div>
            <div className="col-span-2">
              <label className="block text-xs text-slate-400 mb-1.5">关键字搜索</label>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                <input
                  type="text"
                  placeholder="搜索病虫害名、绿地名、上报人..."
                  value={filters.keyword}
                  onChange={(e) => setFilters({ ...filters, keyword: e.target.value })}
                  className="input-field text-sm pl-9"
                />
              </div>
            </div>
          </div>
        </div>
      )}

      {viewMode === 'kanban' ? (
        <div className="grid grid-cols-5 gap-3">
          {(activeStatus ? STATUS_COLUMNS.filter((c) => c.key === activeStatus) : STATUS_COLUMNS.slice(0, 5)).map((col) => (
            <div
              key={col.key}
              className={cn(
                'rounded-xl border flex flex-col overflow-hidden bg-slate-800/30 max-h-[calc(100vh-380px)]',
                col.border
              )}
            >
              <div className={cn('px-3 py-2.5 flex items-center justify-between', col.bg)}>
                <div className="flex items-center gap-2">
                  <div className={cn('w-1 h-5 rounded-full', col.bar)} />
                  <span className={cn('text-sm font-semibold', col.text)}>{col.label}</span>
                </div>
                <span className={cn(
                  'text-xs font-bold px-2 py-0.5 rounded-full',
                  col.bg,
                  col.text,
                  'border',
                  col.border
                )}>
                  {groupedAlerts[col.key]?.length || 0}
                </span>
              </div>
              <div className="flex-1 overflow-y-auto scrollbar-thin p-2 space-y-2">
                {groupedAlerts[col.key]?.map((alert) => (
                  <AlertCard
                    key={alert.id}
                    alert={alert}
                    onClick={() => navigate(`/pest-disease/${alert.id}`)}
                  />
                ))}
                {(!groupedAlerts[col.key] || groupedAlerts[col.key].length === 0) && (
                  <div className="flex flex-col items-center justify-center py-8 text-slate-600">
                    <Bug className="w-8 h-8 mb-2 opacity-40" />
                    <span className="text-xs">暂无告警</span>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="glass-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="table-header">
                <tr>
                  <th className="table-cell text-left text-xs font-medium text-slate-400 uppercase tracking-wider">ID</th>
                  <th className="table-cell text-left text-xs font-medium text-slate-400 uppercase tracking-wider">缩略图</th>
                  <th className="table-cell text-left text-xs font-medium text-slate-400 uppercase tracking-wider">病虫害名</th>
                  <th className="table-cell text-left text-xs font-medium text-slate-400 uppercase tracking-wider">置信度</th>
                  <th className="table-cell text-left text-xs font-medium text-slate-400 uppercase tracking-wider">严重度</th>
                  <th className="table-cell text-left text-xs font-medium text-slate-400 uppercase tracking-wider">所属绿地</th>
                  <th className="table-cell text-left text-xs font-medium text-slate-400 uppercase tracking-wider">上报人</th>
                  <th className="table-cell text-left text-xs font-medium text-slate-400 uppercase tracking-wider">当前状态</th>
                  <th className="table-cell text-left text-xs font-medium text-slate-400 uppercase tracking-wider">耗时</th>
                  <th className="table-cell text-left text-xs font-medium text-slate-400 uppercase tracking-wider">操作</th>
                </tr>
              </thead>
              <tbody>
                {filteredAlerts.map((alert) => {
                  const greenland = greenlands.find((g) => g.id === alert.greenlandId);
                  const reporter = users.find((u) => u.id === alert.reporterId);
                  return (
                    <tr key={alert.id} className="table-row group">
                      <td className="table-cell font-mono text-xs text-slate-400">
                        #PA{String(alert.id).padStart(5, '0')}
                      </td>
                      <td className="table-cell">
                        <img
                          src={alert.photos[0]}
                          alt=""
                          className="w-12 h-12 rounded-lg object-cover border border-slate-700"
                        />
                      </td>
                      <td className="table-cell">
                        <div className="font-medium text-slate-200">
                          {alert.aiResult?.pestName || '待识别'}
                        </div>
                      </td>
                      <td className="table-cell">
                        {alert.aiResult ? (
                          <div className="flex items-center gap-2">
                            <div className="w-20 h-1.5 bg-slate-700 rounded-full overflow-hidden">
                              <div
                                className="h-full bg-gradient-to-r from-blue-500 to-cyan-400 rounded-full"
                                style={{ width: `${alert.aiResult.confidence * 100}%` }}
                              />
                            </div>
                            <span className="text-xs font-mono text-slate-400">
                              {(alert.aiResult.confidence * 100).toFixed(0)}%
                            </span>
                          </div>
                        ) : (
                          <span className="text-slate-600">-</span>
                        )}
                      </td>
                      <td className="table-cell">
                        {alert.aiResult?.severity ? (
                          <PriorityBadge priority={alert.aiResult.severity} />
                        ) : (
                          <span className="text-slate-600">-</span>
                        )}
                      </td>
                      <td className="table-cell">
                        <div className="flex items-center gap-1 text-slate-300">
                          <MapPin className="w-3 h-3 text-slate-500 flex-shrink-0" />
                          <span className="truncate max-w-[140px]">{greenland?.name}</span>
                        </div>
                      </td>
                      <td className="table-cell">
                        <div className="flex items-center gap-2">
                          {reporter?.avatar && (
                            <img src={reporter.avatar} alt="" className="w-6 h-6 rounded-full" />
                          )}
                          <span className="text-slate-300 text-sm">{reporter?.realName}</span>
                        </div>
                      </td>
                      <td className="table-cell">
                        <StatusBadge status={alert.status} type="pest" />
                      </td>
                      <td className="table-cell">
                        <span className="text-xs font-mono text-slate-400">
                          {getDuration(alert.createdAt)}
                        </span>
                      </td>
                      <td className="table-cell">
                        <button
                          onClick={() => navigate(`/pest-disease/${alert.id}`)}
                          className="text-xs text-blue-400 hover:text-blue-300 font-medium opacity-0 group-hover:opacity-100 transition-opacity"
                        >
                          查看详情 →
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          {filteredAlerts.length === 0 && (
            <div className="py-16 text-center text-slate-500">
              <Bug className="w-12 h-12 mx-auto mb-3 opacity-30" />
              <p>暂无匹配的告警数据</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
