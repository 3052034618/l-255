import { useState, useMemo, useEffect, useCallback } from 'react';
import {
  Wrench,
  AlertTriangle,
  MapPin,
  Calendar,
  User,
  Search,
  Filter,
  ChevronDown,
  X,
  Clock,
  CheckCircle2,
  RotateCcw,
  FileText,
  Camera,
  Package,
  DollarSign,
  ArrowRightLeft,
  Eye,
  ListChecks,
  Send,
  ChevronLeft,
  ChevronRight,
  type LucideIcon,
} from 'lucide-react';
import {
  devices,
  greenlands,
  users,
  districts,
  type RepairOrder,
  type RepairOrderStatus,
  type DeviceType,
} from '@/data/mockData';
import { StatusBadge, PriorityBadge } from '@/components/ui/Badge';
import { api, type PaginatedData } from '@/lib/api';
import { useAuthStore } from '@/store/authStore';
import { cn } from '@/lib/utils';

interface RepairOrderStats {
  total: number;
  pending: number;
  inProgress: number;
  completed: number;
  overdue: number;
}

interface ReassignmentRecord {
  id: number;
  timestamp: string;
  fromAssigneeId: number;
  toAssigneeId: number;
  reason: string;
  reasonType: 'overdue' | 'manual';
  sequence: number;
}

interface RepairOrderDetail extends RepairOrder {
  reassignmentHistory?: ReassignmentRecord[];
  faultPhotos?: string[];
  repairSteps?: Array<{
    id: number;
    name: string;
    done: boolean;
    desc: string;
  }>;
  materials?: Array<{
    name: string;
    spec: string;
    qty: number;
    unit: string;
    price: number;
  }>;
  costBreakdown?: Array<{
    label: string;
    amount: number;
    type: 'material' | 'labor' | 'service' | 'other';
  }>;
}

interface StatCardConfig {
  key: keyof RepairOrderStats;
  label: string;
  color: string;
  bg: string;
  border: string;
  text: string;
  icon: LucideIcon;
  flash?: boolean;
}

const STAT_CARDS: StatCardConfig[] = [
  { key: 'total', label: '工单总数', color: 'blue', bg: 'bg-blue-500/15', border: 'border-blue-500/30', text: 'text-blue-400', icon: ListChecks },
  { key: 'pending', label: '待处理', color: 'amber', bg: 'bg-amber-500/15', border: 'border-amber-500/30', text: 'text-amber-400', icon: Clock },
  { key: 'inProgress', label: '处理中', color: 'violet', bg: 'bg-violet-500/15', border: 'border-violet-500/30', text: 'text-violet-400', icon: Wrench },
  { key: 'completed', label: '已完成', color: 'emerald', bg: 'bg-emerald-500/15', border: 'border-emerald-500/30', text: 'text-emerald-400', icon: CheckCircle2 },
  { key: 'overdue', label: '超时', color: 'red', bg: 'bg-red-500/15', border: 'border-red-500/30', text: 'text-red-400', icon: AlertTriangle, flash: true },
];

const REASSIGN_REASONS = [
  '人员临时请假',
  '技术能力不匹配',
  '区域距离过远',
  '工作冲突需调班',
  '需要更专业设备',
  '超时自动转派',
];

function getWaitTime(createdAt: string, assigneeId?: number): { wait: string; isOverdue: boolean; hours: number } {
  const created = new Date(createdAt);
  const now = new Date();
  const diffMs = now.getTime() - created.getTime();
  const hours = diffMs / (1000 * 60 * 60);
  const days = Math.floor(hours / 24);
  const remainHours = Math.floor(hours % 24);
  const mins = Math.floor((hours % 1) * 60);

  if (assigneeId) {
    return { wait: '', isOverdue: false, hours: 0 };
  }

  let wait = '';
  if (days > 0) wait = `${days}天${remainHours}小时`;
  else if (remainHours > 0) wait = `${remainHours}小时${mins}分`;
  else wait = `${mins}分钟`;

  return { wait, isOverdue: hours > 2, hours };
}

interface StatCardProps {
  config: StatCardConfig;
  count: number;
  active: boolean;
  onClick: () => void;
}

function StatCard({ config, count, active, onClick }: StatCardProps) {
  const Icon = config.icon;
  return (
    <button
      onClick={onClick}
      className={cn(
        'relative overflow-hidden rounded-xl border p-4 text-left transition-all duration-300 hover:scale-[1.02] hover:shadow-lg',
        config.bg,
        config.border,
        active && 'ring-2 ring-offset-2 ring-offset-slate-900 shadow-xl scale-[1.02]',
        config.flash && count > 0 && 'animate-urgent-pulse'
      )}
    >
      <div className={cn('absolute top-0 left-0 right-0 h-1', `bg-${config.color}-500`)} />
      <div className="flex items-start justify-between">
        <div>
          <p className={cn('text-sm font-medium', config.text)}>{config.label}</p>
          <p className={cn(
            'text-3xl font-bold mt-2 font-serif-sc tabular-nums',
            config.text,
            config.flash && count > 0 && 'animate-pulse'
          )}>
            {count}
          </p>
        </div>
        <div className={cn('w-10 h-10 rounded-lg flex items-center justify-center', config.bg)}>
          <Icon className={cn('w-5 h-5', config.text, config.flash && count > 0 && 'animate-bounce')} />
        </div>
      </div>
    </button>
  );
}

interface PaginationProps {
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
  onPageChange: (page: number) => void;
}

function Pagination({ page, pageSize, total, totalPages, onPageChange }: PaginationProps) {
  const pages = useMemo(() => {
    const result: (number | string)[] = [];
    const maxVisible = 7;
    let start = Math.max(1, page - 3);
    let end = Math.min(totalPages, start + maxVisible - 1);
    start = Math.max(1, end - maxVisible + 1);
    for (let i = start; i <= end; i++) {
      result.push(i);
    }
    if (start > 1) {
      result.unshift('...');
      result.unshift(1);
    }
    if (end < totalPages) {
      result.push('...');
      result.push(totalPages);
    }
    return result;
  }, [page, totalPages]);

  return (
    <div className="flex items-center justify-between px-4 py-3 border-t border-slate-700/50 bg-slate-800/30">
      <div className="text-xs text-slate-400">
        共 <span className="text-slate-200 font-semibold">{total}</span> 条，第{' '}
        <span className="text-slate-200 font-semibold">{page}</span> / {totalPages} 页
      </div>
      <div className="flex items-center gap-1">
        <button
          onClick={() => onPageChange(Math.max(1, page - 1))}
          disabled={page <= 1}
          className={cn(
            'p-1.5 rounded-md text-sm transition-all',
            page <= 1
              ? 'text-slate-600 cursor-not-allowed'
              : 'text-slate-300 hover:bg-slate-700/50 hover:text-white'
          )}
        >
          <ChevronLeft className="w-4 h-4" />
        </button>
        {pages.map((p, idx) => (
          typeof p === 'number' ? (
            <button
              key={idx}
              onClick={() => onPageChange(p)}
              className={cn(
                'min-w-[32px] h-8 rounded-md text-sm font-medium transition-all',
                p === page
                  ? 'bg-orange-500/20 text-orange-400 border border-orange-500/30'
                  : 'text-slate-400 hover:bg-slate-700/50 hover:text-slate-200'
              )}
            >
              {p}
            </button>
          ) : (
            <span key={idx} className="px-1 text-slate-500 text-sm">...</span>
          )
        ))}
        <button
          onClick={() => onPageChange(Math.min(totalPages, page + 1))}
          disabled={page >= totalPages}
          className={cn(
            'p-1.5 rounded-md text-sm transition-all',
            page >= totalPages
              ? 'text-slate-600 cursor-not-allowed'
              : 'text-slate-300 hover:bg-slate-700/50 hover:text-white'
          )}
        >
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}

interface AssignModalProps {
  orderId: number | null;
  currentAssigneeId?: number;
  onClose: () => void;
  onSuccess: () => void;
}

function AssignModal({ orderId, currentAssigneeId, onClose, onSuccess }: AssignModalProps) {
  const [newAssigneeId, setNewAssigneeId] = useState<string>('');
  const [reason, setReason] = useState('');
  const [loading, setLoading] = useState(false);

  const availableUsers = users.filter(u =>
    u.role === 'technician' || u.role === 'worker'
  );

  const handleSubmit = async () => {
    if (!orderId || !newAssigneeId) return;
    setLoading(true);
    try {
      const res = await api.post(`/devices/repair-orders/${orderId}/assign`, {
        assigneeId: Number(newAssigneeId),
        reason: reason || '手动派单',
      });
      if (res.code === 0) {
        onSuccess();
        onClose();
      }
    } catch (err) {
      console.error('派单失败:', err);
    } finally {
      setLoading(false);
    }
  };

  if (!orderId) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm animate-fade-in" onClick={onClose} />
      <div className="relative w-[480px] max-w-full bg-slate-900 rounded-2xl border border-slate-700/60 shadow-2xl p-6 animate-slide-in-up">
        <div className="flex items-center justify-between mb-5">
          <h3 className="text-lg font-bold text-white font-serif-sc flex items-center gap-2">
            <Send className="w-5 h-5 text-blue-400" />
            派单/转派
          </h3>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-700/50 transition-all"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="space-y-4">
          <div>
            <label className="block text-xs text-slate-400 mb-2 font-medium">
              选择处理人 <span className="text-red-400">*</span>
            </label>
            <select
              value={newAssigneeId}
              onChange={e => setNewAssigneeId(e.target.value)}
              className="select-field w-full"
            >
              <option value="">请选择处理人</option>
              {availableUsers.map(u => (
                <option
                  key={u.id}
                  value={u.id}
                  disabled={currentAssigneeId === u.id}
                >
                  {u.realName} ({u.role === 'technician' ? '技术员' : '养护工'})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs text-slate-400 mb-2 font-medium">
              转派原因
            </label>
            <select
              value={reason}
              onChange={e => setReason(e.target.value)}
              className="select-field w-full mb-2"
            >
              <option value="">选择常用原因...</option>
              {REASSIGN_REASONS.map(r => (
                <option key={r} value={r}>{r}</option>
              ))}
            </select>
            <textarea
              placeholder="或输入自定义原因（可选）"
              value={reason}
              onChange={e => setReason(e.target.value)}
              rows={3}
              className="input-field w-full resize-none text-sm"
            />
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 mt-6">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-lg text-sm text-slate-300 bg-slate-800 hover:bg-slate-700 transition-colors border border-slate-700"
          >
            取消
          </button>
          <button
            onClick={handleSubmit}
            disabled={!newAssigneeId || loading}
            className={cn(
              'px-4 py-2 rounded-lg text-sm font-medium flex items-center gap-2 transition-all',
              !newAssigneeId || loading
                ? 'bg-slate-700 text-slate-500 cursor-not-allowed'
                : 'bg-gradient-to-r from-blue-600 to-violet-600 text-white hover:shadow-lg hover:shadow-blue-500/25'
            )}
          >
            {loading ? (
              <>
                <div className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" />
                提交中...
              </>
            ) : (
              <>
                <Send className="w-4 h-4" />
                确认派单
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}

interface DrawerProps {
  orderId: number | null;
  onClose: () => void;
  onAssign: (orderId: number, currentAssigneeId?: number) => void;
}

function RepairDetailDrawer({ orderId, onClose, onAssign }: DrawerProps) {
  const [orderDetail, setOrderDetail] = useState<RepairOrderDetail | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!orderId) {
      setOrderDetail(null);
      return;
    }
    const fetchDetail = async () => {
      setLoading(true);
      try {
        const res = await api.get<RepairOrderDetail>(`/devices/repair-orders/${orderId}`);
        if (res.code === 0) {
          setOrderDetail(res.data);
        }
      } catch (err) {
        console.error('获取工单详情失败:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchDetail();
  }, [orderId]);

  const order = orderDetail;

  const defaultRepairSteps = [
    { id: 1, name: '设备断电与安全检查', done: true, desc: '确保设备断电，挂标识牌，进行安全排查' },
    { id: 2, name: '故障部位拆解检查', done: true, desc: '拆解设备外壳，检查内部元器件状态' },
    { id: 3, name: '更换损坏零部件', done: false, desc: '更换已损坏的传感器芯片和连接线' },
    { id: 4, name: '调试与功能测试', done: false, desc: '通电测试各项功能，校准传感器读数' },
    { id: 5, name: '现场清理与验收', done: false, desc: '清理作业现场，确认设备运行正常' },
  ];

  const defaultMaterials = [
    { name: '电磁阀线圈', spec: '24V DC 5W', qty: 1, unit: '个', price: 85 },
    { name: '防水接线盒', spec: 'IP68 标准型', qty: 1, unit: '套', price: 35 },
    { name: '密封硅胶', spec: '704 耐候型', qty: 1, unit: '支', price: 18 },
  ];

  const device = order ? devices.find((d) => d.id === order.deviceId) : undefined;
  const greenland = device ? greenlands.find((g) => g.id === device.greenlandId) : undefined;
  const assignee = order?.assigneeId ? users.find((u) => u.id === order.assigneeId) : undefined;

  const repairSteps = order?.repairSteps?.length ? order.repairSteps : defaultRepairSteps;
  const materials = order?.materials?.length ? order.materials : defaultMaterials;
  const costBreakdown = order?.costBreakdown?.length
    ? order.costBreakdown
    : [
        { label: '配件成本', amount: materials.reduce((s, m) => s + m.qty * m.price, 0), type: 'material' as const },
        { label: '人工工时', amount: Math.round(((order?.estimatedCost || 500) - 150) * 0.5), type: 'labor' as const },
        { label: '上门服务费', amount: 80, type: 'service' as const },
        { label: '其他费用', amount: 50, type: 'other' as const },
      ];
  const totalAmount = costBreakdown.reduce((s, c) => s + c.amount, 0);

  const reassignmentHistory = order?.reassignmentHistory || [];

  if (!orderId) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm animate-fade-in" onClick={onClose} />
      <div className="relative w-[760px] max-w-full h-full bg-slate-900 border-l border-slate-700/60 shadow-2xl flex flex-col animate-slide-in-right">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-700/50 bg-slate-800/40">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-11 h-11 rounded-xl flex items-center justify-center bg-orange-500/15 border border-orange-500/30">
              <Wrench className="w-5 h-5 text-orange-400" />
            </div>
            <div className="min-w-0">
              <h2 className="text-lg font-bold text-white font-serif-sc truncate flex items-center gap-2">
                维修工单
                <span className="text-base font-mono text-slate-500 font-sans-sc">
                  #RO{String(orderId).padStart(5, '0')}
                </span>
              </h2>
              <p className="text-xs text-slate-400 mt-0.5 truncate">
                {loading ? '加载中...' : order?.faultType || '工单详情'}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {order && <PriorityBadge priority={order.priority} />}
            {order && <StatusBadge status={order.status} type="repair" />}
            <button
              onClick={onClose}
              className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-700/50 transition-all"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto scrollbar-thin p-5 space-y-4">
          {loading ? (
            <div className="py-20 text-center text-slate-500">
              <div className="w-10 h-10 mx-auto mb-4 border-4 border-slate-600 border-t-orange-500 rounded-full animate-spin" />
              <p>正在加载工单详情...</p>
            </div>
          ) : order ? (
            <>
              <div className="glass-card p-4">
                <h4 className="text-xs text-slate-400 mb-3 flex items-center gap-1">
                  <FileText className="w-3 h-3" />
                  故障描述
                </h4>
                <p className="text-sm text-slate-300 leading-relaxed">{order.description}</p>
                <div className="mt-4 grid grid-cols-4 gap-3 text-xs">
                  <div className="p-2 rounded-lg bg-slate-800/40">
                    <p className="text-slate-500 mb-1">故障设备</p>
                    <p className="text-slate-200 font-medium truncate">{device?.name}</p>
                  </div>
                  <div className="p-2 rounded-lg bg-slate-800/40">
                    <p className="text-slate-500 mb-1">安装绿地</p>
                    <p className="text-slate-200 font-medium truncate">{greenland?.name}</p>
                  </div>
                  <div className="p-2 rounded-lg bg-slate-800/40">
                    <p className="text-slate-500 mb-1">报修时间</p>
                    <p className="text-slate-200 font-mono text-[11px]">
                      {new Date(order.createdAt).toLocaleString('zh-CN', { hour12: false })}
                    </p>
                  </div>
                  <div className="p-2 rounded-lg bg-slate-800/40">
                    <p className="text-slate-500 mb-1">维修人员</p>
                    <p className="text-slate-200 font-medium truncate">{assignee?.realName || '待派单'}</p>
                  </div>
                </div>
              </div>

              {reassignmentHistory.length > 0 && (
                <div className="glass-card p-0 overflow-hidden">
                  <div className="panel-header">
                    <h3 className="panel-title">
                      <ArrowRightLeft className="w-4 h-4 text-violet-400" />
                      转派记录
                    </h3>
                    <span className="text-xs text-slate-500">共 {reassignmentHistory.length} 次转派</span>
                  </div>
                  <div className="p-4 space-y-3">
                    {reassignmentHistory.map((record, i) => {
                      const fromUser = users.find(u => u.id === record.fromAssigneeId);
                      const toUser = users.find(u => u.id === record.toAssigneeId);
                      return (
                        <div key={record.id} className="flex gap-3">
                          <div className="flex flex-col items-center pt-0.5">
                            <div className={cn(
                              'w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-bold transition-all',
                              'bg-violet-500/20 text-violet-400 border border-violet-500/40'
                            )}>
                              {record.sequence || i + 1}
                            </div>
                            {i < reassignmentHistory.length - 1 && (
                              <div className="w-px flex-1 mt-1 min-h-[24px] bg-violet-500/30" />
                            )}
                          </div>
                          <div className="flex-1 pb-3">
                            <div className="flex items-center justify-between mb-1">
                              <div className="flex items-center gap-2 text-sm">
                                <span className="text-slate-400">{fromUser?.realName || '待派单'}</span>
                                <ArrowRightLeft className="w-3 h-3 text-violet-400" />
                                <span className="text-slate-200 font-medium">{toUser?.realName}</span>
                              </div>
                              <span className="text-[10px] text-slate-500 font-mono">
                                {new Date(record.timestamp).toLocaleString('zh-CN', { hour12: false })}
                              </span>
                            </div>
                            <div className="flex items-center gap-2 mt-0.5">
                              <span className={cn(
                                'text-[10px] px-1.5 py-0.5 rounded',
                                record.reasonType === 'overdue'
                                  ? 'bg-red-500/15 text-red-400 border border-red-500/30'
                                  : 'bg-slate-700/50 text-slate-300'
                              )}>
                                {record.reasonType === 'overdue' ? '超时自动转派' : '手动转派'}
                              </span>
                              {record.reason && (
                                <span className="text-[11px] text-slate-500">{record.reason}</span>
                              )}
                              <span className="text-[10px] text-violet-400/70 ml-auto">
                                第 {record.sequence || i + 1} 次转派
                              </span>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="glass-card p-0 overflow-hidden">
                <div className="panel-header">
                  <h3 className="panel-title">
                    <Camera className="w-4 h-4 text-cyan-400" />
                    现场照片
                  </h3>
                  <span className="text-xs text-slate-500">
                    {order.faultPhotos?.length || 4} 张
                  </span>
                </div>
                <div className="p-3 grid grid-cols-4 gap-2">
                  {(order.faultPhotos?.length
                    ? order.faultPhotos
                    : Array.from({ length: 4 }).map((_, i) => `https://picsum.photos/seed/repair${order.id}${i}/200/200`)
                  ).map((photo, i) => (
                    <div key={i} className="relative aspect-square rounded-lg overflow-hidden border border-slate-700/50 group cursor-pointer">
                      <img
                        src={photo}
                        alt={`现场照片${i + 1}`}
                        className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-300"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex items-end p-2">
                        <span className="text-[10px] text-white">照片 {i + 1}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="glass-card p-0 overflow-hidden">
                <div className="panel-header">
                  <h3 className="panel-title">
                    <ListChecks className="w-4 h-4 text-violet-400" />
                    维修步骤清单
                  </h3>
                  <span className="text-xs text-slate-500">
                    {repairSteps.filter((s) => s.done).length}/{repairSteps.length} 已完成
                  </span>
                </div>
                <div className="p-4 space-y-3">
                  {repairSteps.map((step, i) => (
                    <div key={step.id} className="flex gap-3">
                      <div className="flex flex-col items-center pt-0.5">
                        <div className={cn(
                          'w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold transition-all',
                          step.done
                            ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/40'
                            : 'bg-slate-800 text-slate-500 border border-slate-700'
                        )}>
                          {step.done ? <CheckCircle2 className="w-4 h-4" /> : i + 1}
                        </div>
                        {i < repairSteps.length - 1 && (
                          <div className={cn(
                            'w-px flex-1 mt-1 min-h-[24px]',
                            step.done ? 'bg-emerald-500/40' : 'bg-slate-700/40'
                          )} />
                        )}
                      </div>
                      <div className="flex-1 pb-3">
                        <div className="flex items-center justify-between mb-0.5">
                          <p className={cn(
                            'text-sm font-medium',
                            step.done ? 'text-slate-200' : 'text-slate-400'
                          )}>
                            {step.name}
                          </p>
                          {step.done && (
                            <span className="text-[10px] px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-400">
                              已完成
                            </span>
                          )}
                        </div>
                        <p className={cn(
                          'text-xs leading-relaxed',
                          step.done ? 'text-slate-400' : 'text-slate-600'
                        )}>
                          {step.desc}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="glass-card p-0 overflow-hidden">
                <div className="panel-header">
                  <h3 className="panel-title">
                    <Package className="w-4 h-4 text-amber-400" />
                    更换物料清单
                  </h3>
                  <span className="text-xs text-slate-500">{materials.length} 项</span>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead className="table-header">
                      <tr>
                        <th className="table-cell text-left text-xs font-medium text-slate-400">物料名称</th>
                        <th className="table-cell text-left text-xs font-medium text-slate-400">规格</th>
                        <th className="table-cell text-center text-xs font-medium text-slate-400">数量</th>
                        <th className="table-cell text-right text-xs font-medium text-slate-400">单价</th>
                        <th className="table-cell text-right text-xs font-medium text-slate-400">小计</th>
                      </tr>
                    </thead>
                    <tbody>
                      {materials.map((m, i) => (
                        <tr key={i} className="table-row">
                          <td className="table-cell text-sm text-slate-200 font-medium">{m.name}</td>
                          <td className="table-cell text-xs text-slate-400">{m.spec}</td>
                          <td className="table-cell text-center text-sm font-mono text-slate-300">
                            {m.qty} {m.unit}
                          </td>
                          <td className="table-cell text-right text-sm font-mono text-slate-300">¥{m.price.toFixed(2)}</td>
                          <td className="table-cell text-right text-sm font-mono text-amber-400 font-semibold">
                            ¥{(m.qty * m.price).toFixed(2)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                    <tfoot>
                      <tr className="border-t border-slate-700/60 bg-slate-800/30">
                        <td colSpan={4} className="table-cell text-right text-sm text-slate-400 font-medium">物料合计：</td>
                        <td className="table-cell text-right text-sm font-mono text-amber-400 font-bold">
                          ¥{materials.reduce((s, m) => s + m.qty * m.price, 0).toFixed(2)}
                        </td>
                      </tr>
                    </tfoot>
                  </table>
                </div>
              </div>

              <div className="glass-card p-0 overflow-hidden">
                <div className="panel-header">
                  <h3 className="panel-title">
                    <DollarSign className="w-4 h-4 text-emerald-400" />
                    费用明细
                  </h3>
                  <span className="text-xs text-slate-500">预估总费用</span>
                </div>
                <div className="p-4 space-y-3">
                  {costBreakdown.map((c, i) => (
                    <div key={i} className="flex items-center justify-between py-1.5">
                      <div className="flex items-center gap-2">
                        <div className={cn(
                          'w-2 h-2 rounded-full',
                          c.type === 'material' && 'bg-amber-500',
                          c.type === 'labor' && 'bg-blue-500',
                          c.type === 'service' && 'bg-violet-500',
                          c.type === 'other' && 'bg-slate-500'
                        )} />
                        <span className="text-sm text-slate-300">{c.label}</span>
                      </div>
                      <span className="text-sm font-mono text-slate-200">¥{c.amount.toFixed(2)}</span>
                    </div>
                  ))}
                  <div className="divider" />
                  <div className="flex items-center justify-between pt-1">
                    <span className="text-base font-semibold text-slate-100">总计金额</span>
                    <span className="text-2xl font-bold font-mono text-emerald-400 font-serif-sc">
                      ¥{totalAmount.toFixed(2)}
                    </span>
                  </div>
                </div>
              </div>

              {(order.status === 'pending' || order.status === 'assigned') && (
                <div className="flex justify-end">
                  <button
                    onClick={() => onAssign(order.id, order.assigneeId)}
                    className="px-4 py-2.5 rounded-lg text-sm font-medium flex items-center gap-2 bg-gradient-to-r from-blue-600 to-violet-600 text-white hover:shadow-lg hover:shadow-blue-500/25 transition-all"
                  >
                    <Send className="w-4 h-4" />
                    {order.status === 'pending' ? '派单' : '转派工单'}
                  </button>
                </div>
              )}
            </>
          ) : (
            <div className="py-20 text-center text-slate-500">
              <AlertTriangle className="w-12 h-12 mx-auto mb-3 opacity-30" />
              <p>无法加载工单详情</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function RepairOrders() {
  const { user } = useAuthStore();
  const [activeStat, setActiveStat] = useState<keyof RepairOrderStats | ''>('');
  const [showFilters, setShowFilters] = useState(true);
  const [statusFilters, setStatusFilters] = useState<RepairOrderStatus[]>([]);
  const [priorityFilters, setPriorityFilters] = useState<Array<RepairOrder['priority']>>([]);
  const [deviceTypeFilter, setDeviceTypeFilter] = useState<'' | DeviceType>('');
  const [assigneeFilter, setAssigneeFilter] = useState('');
  const [districtFilter, setDistrictFilter] = useState('');
  const [reassignFilter, setReassignFilter] = useState<'' | boolean>('');
  const [searchKeyword, setSearchKeyword] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize] = useState(20);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [orders, setOrders] = useState<RepairOrder[]>([]);
  const [loading, setLoading] = useState(false);
  const [selectedOrderId, setSelectedOrderId] = useState<number | null>(null);
  const [assignModalData, setAssignModalData] = useState<{ orderId: number; currentAssigneeId?: number } | null>(null);
  const [stats, setStats] = useState<RepairOrderStats>({
    total: 0, pending: 0, inProgress: 0, completed: 0, overdue: 0,
  });

  const role = user?.role;

  useEffect(() => {
    if (!user) return;
    if (role === 'worker') {
      setAssigneeFilter(String(user.id));
    } else if (role === 'supervisor' || role === 'technician') {
      if (user.districtIds && user.districtIds.length > 0) {
        setDistrictFilter(String(user.districtIds[0]));
      }
    }
  }, [user, role]);

  const fetchStats = useCallback(async () => {
    try {
      const res = await api.get<RepairOrderStats>('/devices/repair-orders/stats');
      if (res.code === 0 && res.data) {
        setStats(res.data);
      }
    } catch (err) {
      console.error('获取统计数据失败:', err);
    }
  }, []);

  const fetchOrders = useCallback(async () => {
    setLoading(true);
    try {
      const params: any = {
        page,
        pageSize,
      };
      if (statusFilters.length > 0) {
        params.status = statusFilters.join(',');
      }
      if (priorityFilters.length > 0) {
        params.priority = priorityFilters.join(',');
      }
      if (deviceTypeFilter) params.deviceType = deviceTypeFilter;
      if (assigneeFilter) params.assigneeId = assigneeFilter;
      if (districtFilter) params.districtId = districtFilter;
      if (reassignFilter !== '') params.reassigned = reassignFilter;
      if (searchKeyword) params.keyword = searchKeyword;

      const res = await api.get<PaginatedData<RepairOrder>>('/devices/repair-orders', params);
      if (res.code === 0 && res.data) {
        setOrders(res.data.list || []);
        setTotal(res.data.total || 0);
        setTotalPages(res.data.totalPages || Math.ceil((res.data.total || 0) / pageSize));
      }
    } catch (err) {
      console.error('获取维修工单列表失败:', err);
    } finally {
      setLoading(false);
    }
  }, [statusFilters, priorityFilters, deviceTypeFilter, assigneeFilter, districtFilter, reassignFilter, searchKeyword, page, pageSize]);

  useEffect(() => {
    fetchOrders();
    fetchStats();
  }, [fetchOrders, fetchStats]);

  useEffect(() => {
    setPage(1);
  }, [statusFilters, priorityFilters, deviceTypeFilter, assigneeFilter, districtFilter, reassignFilter, searchKeyword, activeStat]);

  const toggleStatus = (s: RepairOrderStatus) => {
    setStatusFilters(prev =>
      prev.includes(s) ? prev.filter(x => x !== s) : [...prev, s]
    );
  };

  const togglePriority = (p: RepairOrder['priority']) => {
    setPriorityFilters(prev =>
      prev.includes(p) ? prev.filter(x => x !== p) : [...prev, p]
    );
  };

  const handleAssignSuccess = () => {
    fetchOrders();
    fetchStats();
  };

  const deviceTypeNames: Record<DeviceType, string> = {
    valve: '电磁阀',
    sprinkler: '喷头',
    flow_sensor: '流量传感器',
    pressure_sensor: '压力传感器',
    moisture_sensor: '湿度传感器',
  };

  const displayStats: RepairOrderStats = {
    total: stats.total,
    pending: stats.pending,
    inProgress: stats.inProgress,
    completed: stats.completed,
    overdue: stats.overdue,
  };

  return (
    <div className="p-4 max-w-[1920px] mx-auto space-y-4">
      <style>{`
        @keyframes urgent-pulse {
          0%, 100% { box-shadow: 0 0 0 0 rgba(239,68,68,0.4); }
          50% { box-shadow: 0 0 20px 5px rgba(239,68,68,0.2); }
        }
        .animate-urgent-pulse { animation: urgent-pulse 2s ease-in-out infinite; }
        @keyframes animate-shake {
          0%, 100% { transform: translateX(0); }
          20% { transform: translateX(-3px); }
          40% { transform: translateX(3px); }
          60% { transform: translateX(-2px); }
          80% { transform: translateX(2px); }
        }
        .animate-shake { animation: animate-shake 2.5s ease-in-out infinite; }
        @keyframes slide-in-right {
          from { transform: translateX(100%); opacity: 0; }
          to { transform: translateX(0); opacity: 1; }
        }
        .animate-slide-in-right { animation: slide-in-right 0.3s ease-out forwards; }
        @keyframes slide-in-up {
          from { transform: translateY(20px); opacity: 0; }
          to { transform: translateY(0); opacity: 1; }
        }
        .animate-slide-in-up { animation: slide-in-up 0.25s ease-out forwards; }
      `}</style>

      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white font-serif-sc flex items-center gap-2">
            <Wrench className="w-6 h-6 text-orange-400" />
            维修工单
          </h1>
          <p className="text-sm text-slate-400 mt-1">管理设备维修工单，跟踪处理进度</p>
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
          筛选
          <ChevronDown className={cn('w-3 h-3 transition-transform', showFilters && 'rotate-180')} />
        </button>
      </div>

      <div className="grid grid-cols-5 gap-3">
        {STAT_CARDS.map((config) => (
          <StatCard
            key={config.key}
            config={config}
            count={displayStats[config.key] || 0}
            active={activeStat === config.key}
            onClick={() => setActiveStat(activeStat === config.key ? '' : config.key)}
          />
        ))}
      </div>

      {showFilters && (
        <div className="glass-card p-4 animate-fade-in">
          <div className="grid grid-cols-12 gap-3 items-end">
            <div className="col-span-3">
              <label className="block text-xs text-slate-400 mb-1.5">关键字搜索</label>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                <input
                  type="text"
                  placeholder="工单号、故障类型、设备名..."
                  value={searchKeyword}
                  onChange={(e) => setSearchKeyword(e.target.value)}
                  className="input-field text-sm pl-9"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs text-slate-400 mb-1.5">工单状态</label>
              <div className="flex flex-wrap gap-1">
                {(['pending', 'assigned', 'in_progress', 'completed', 'closed'] as RepairOrderStatus[]).map(s => (
                  <button
                    key={s}
                    onClick={() => toggleStatus(s)}
                    className={cn(
                      'px-2 py-1 rounded-md text-xs font-medium transition-all border',
                      statusFilters.includes(s)
                        ? 'bg-orange-500/20 text-orange-400 border-orange-500/30'
                        : 'bg-slate-800/50 text-slate-400 border-slate-700/50 hover:text-slate-300'
                    )}
                  >
                    {s === 'pending' ? '待派单' : s === 'assigned' ? '已派单' : s === 'in_progress' ? '维修中' : s === 'completed' ? '已完成' : '已关闭'}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label className="block text-xs text-slate-400 mb-1.5">优先级</label>
              <div className="flex flex-wrap gap-1">
                {(['urgent', 'high', 'medium', 'low'] as Array<RepairOrder['priority']>).map(p => (
                  <button
                    key={p}
                    onClick={() => togglePriority(p)}
                    className={cn(
                      'px-2 py-1 rounded-md text-xs font-medium transition-all border',
                      priorityFilters.includes(p)
                        ? 'bg-red-500/20 text-red-400 border-red-500/30'
                        : 'bg-slate-800/50 text-slate-400 border-slate-700/50 hover:text-slate-300'
                    )}
                  >
                    {p === 'urgent' ? '紧急' : p === 'high' ? '高' : p === 'medium' ? '中' : '低'}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label className="block text-xs text-slate-400 mb-1.5">设备类型</label>
              <select
                value={deviceTypeFilter}
                onChange={(e) => setDeviceTypeFilter(e.target.value as DeviceType | '')}
                className="select-field text-sm w-full"
              >
                <option value="">全部</option>
                <option value="valve">电磁阀</option>
                <option value="sprinkler">喷头</option>
                <option value="flow_sensor">流量传感器</option>
                <option value="pressure_sensor">压力传感器</option>
                <option value="moisture_sensor">湿度传感器</option>
              </select>
            </div>
            <div>
              <label className="block text-xs text-slate-400 mb-1.5">所属区域</label>
              <select
                value={districtFilter}
                onChange={(e) => setDistrictFilter(e.target.value)}
                className="select-field text-sm w-full"
                disabled={(role === 'supervisor' || role === 'technician') && !!districtFilter}
              >
                <option value="">全部</option>
                {districts
                  .filter(d => {
                    if ((role === 'supervisor' || role === 'technician') && user?.districtIds) {
                      return user.districtIds.includes(d.id);
                    }
                    return true;
                  })
                  .map((d) => (
                    <option key={d.id} value={d.id}>{d.name}</option>
                  ))}
              </select>
            </div>
            <div>
              <label className="block text-xs text-slate-400 mb-1.5">维修人员</label>
              <select
                value={assigneeFilter}
                onChange={(e) => setAssigneeFilter(e.target.value)}
                className="select-field text-sm w-full"
                disabled={role === 'worker'}
              >
                <option value="">全部</option>
                {users
                  .filter(u => u.role === 'technician' || u.role === 'worker')
                  .map((u) => (
                    <option key={u.id} value={u.id}>{u.realName}</option>
                  ))}
              </select>
            </div>
            <div>
              <label className="block text-xs text-slate-400 mb-1.5">转派状态</label>
              <select
                value={reassignFilter === '' ? '' : reassignFilter ? 'yes' : 'no'}
                onChange={(e) => {
                  const v = e.target.value;
                  setReassignFilter(v === '' ? '' : v === 'yes');
                }}
                className="select-field text-sm w-full"
              >
                <option value="">全部</option>
                <option value="yes">已转派</option>
                <option value="no">未转派</option>
              </select>
            </div>
          </div>
        </div>
      )}

      <div className="glass-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="table-header">
              <tr>
                <th className="table-cell text-left text-xs font-medium text-slate-400 uppercase tracking-wider">工单号</th>
                <th className="table-cell text-left text-xs font-medium text-slate-400 uppercase tracking-wider">故障设备</th>
                <th className="table-cell text-left text-xs font-medium text-slate-400 uppercase tracking-wider">故障类型</th>
                <th className="table-cell text-left text-xs font-medium text-slate-400 uppercase tracking-wider">紧急程度</th>
                <th className="table-cell text-left text-xs font-medium text-slate-400 uppercase tracking-wider">位置</th>
                <th className="table-cell text-left text-xs font-medium text-slate-400 uppercase tracking-wider">报告时间</th>
                <th className="table-cell text-left text-xs font-medium text-slate-400 uppercase tracking-wider">维修人员</th>
                <th className="table-cell text-left text-xs font-medium text-slate-400 uppercase tracking-wider">等待时长</th>
                <th className="table-cell text-left text-xs font-medium text-slate-400 uppercase tracking-wider">状态</th>
                <th className="table-cell text-left text-xs font-medium text-slate-400 uppercase tracking-wider">转派</th>
                <th className="table-cell text-left text-xs font-medium text-slate-400 uppercase tracking-wider">操作</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={11} className="py-16 text-center text-slate-500">
                    <div className="w-10 h-10 mx-auto mb-3 border-4 border-slate-600 border-t-orange-500 rounded-full animate-spin" />
                    <p>加载中...</p>
                  </td>
                </tr>
              ) : orders.length === 0 ? (
                <tr>
                  <td colSpan={11}>
                    <div className="py-16 text-center text-slate-500">
                      <Wrench className="w-12 h-12 mx-auto mb-3 opacity-30" />
                      <p>暂无匹配的维修工单</p>
                    </div>
                  </td>
                </tr>
              ) : (
                orders.map((ro, idx) => {
                  const device = devices.find((d) => d.id === ro.deviceId);
                  const greenland = device ? greenlands.find((g) => g.id === device.greenlandId) : undefined;
                  const assignee = ro.assigneeId ? users.find((u) => u.id === ro.assigneeId) : undefined;
                  const { wait, isOverdue, hours } = getWaitTime(ro.createdAt, ro.assigneeId);
                  const reassignCount = ro.reassigned ? (ro as any).reassignCount || 1 : 0;
                  const reassignReason = (ro as any).reassignReason || '';

                  return (
                    <tr
                      key={ro.id}
                      className={cn(
                        'table-row group transition-all duration-200',
                        isOverdue && 'bg-red-500/10 hover:bg-red-500/15 animate-shake shadow-[0_0_20px_rgba(239,68,68,0.15)]',
                        isOverdue && hours > 4 && 'bg-red-500/15 hover:bg-red-500/20 shadow-[0_0_30px_rgba(239,68,68,0.25)]'
                      )}
                      style={{ animationDelay: `${idx * 10}ms` }}
                    >
                      <td className="table-cell">
                        <span className="font-mono text-xs text-slate-400">
                          #RO{String(ro.id).padStart(5, '0')}
                        </span>
                      </td>
                      <td className="table-cell">
                        <button
                          onClick={() => setSelectedOrderId(ro.id)}
                          className="text-sm text-blue-400 hover:text-blue-300 font-medium hover:underline truncate max-w-[140px] block text-left"
                        >
                          {device?.name}
                        </button>
                        <span className="text-[10px] text-slate-500 block mt-0.5">
                          {device && deviceTypeNames[device.type]}
                        </span>
                      </td>
                      <td className="table-cell">
                        <span className="text-sm text-slate-200 truncate max-w-[120px] block">{ro.faultType}</span>
                      </td>
                      <td className="table-cell">
                        <PriorityBadge priority={ro.priority} />
                      </td>
                      <td className="table-cell">
                        <div className="flex items-center gap-2">
                          <div className="w-10 h-10 rounded-lg overflow-hidden border border-slate-700/50 flex-shrink-0 bg-slate-800 relative">
                            <img
                              src={`https://picsum.photos/seed/map${device?.id || ro.id}/40/40`}
                              alt=""
                              className="w-full h-full object-cover opacity-70"
                            />
                            <MapPin className="w-3 h-3 text-red-400 absolute inset-0 m-auto drop-shadow-lg" />
                          </div>
                          <div className="min-w-0">
                            <p className="text-xs text-slate-300 truncate max-w-[100px]">{greenland?.name}</p>
                            <p className="text-[10px] font-mono text-slate-500">
                              {device?.location.lng.toFixed(2)}, {device?.location.lat.toFixed(2)}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="table-cell">
                        <div className="flex items-center gap-1.5">
                          <Calendar className="w-3 h-3 text-slate-500 flex-shrink-0" />
                          <span className="text-xs font-mono text-slate-400">
                            {new Date(ro.createdAt).toLocaleDateString('zh-CN')}
                          </span>
                        </div>
                        <p className="text-[10px] text-slate-500 mt-0.5 ml-4">
                          {new Date(ro.createdAt).toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' })}
                        </p>
                      </td>
                      <td className="table-cell">
                        {assignee ? (
                          <div className="flex items-center gap-2">
                            <img src={assignee.avatar} alt="" className="w-6 h-6 rounded-full border border-slate-600" />
                            <span className="text-sm text-slate-200">{assignee.realName}</span>
                          </div>
                        ) : (
                          <span className="text-xs text-slate-500 italic">待派单</span>
                        )}
                      </td>
                      <td className="table-cell">
                        {assignee ? (
                          <span className="text-xs font-mono text-emerald-400">
                            已接单
                          </span>
                        ) : (
                          <div className="flex flex-col">
                            <span className={cn(
                              'text-xs font-mono font-semibold',
                              isOverdue ? 'text-red-400 animate-pulse' : 'text-amber-400'
                            )}>
                              已等待 {wait}
                            </span>
                            {isOverdue && (
                              <span className="text-[10px] text-red-400 flex items-center gap-0.5 mt-0.5">
                                <AlertTriangle className="w-2.5 h-2.5" />
                                超时未接单
                              </span>
                            )}
                          </div>
                        )}
                      </td>
                      <td className="table-cell">
                        <StatusBadge status={ro.status} type="repair" />
                      </td>
                      <td className="table-cell">
                        {ro.reassigned ? (
                          <div className="flex flex-col gap-0.5">
                            <span className="text-[10px] text-violet-400 flex items-center gap-0.5">
                              <ArrowRightLeft className="w-2.5 h-2.5" />
                              已转派 {reassignCount} 次
                            </span>
                            {reassignReason && (
                              <span className="text-[9px] text-slate-500 truncate max-w-[80px]" title={reassignReason}>
                                {reassignReason}
                              </span>
                            )}
                          </div>
                        ) : (
                          <span className="text-[10px] text-slate-600">—</span>
                        )}
                      </td>
                      <td className="table-cell">
                        <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                          {ro.status === 'pending' && (
                            <button
                              onClick={() => setAssignModalData({ orderId: ro.id, currentAssigneeId: ro.assigneeId })}
                              className="p-1.5 rounded-md bg-blue-500/15 text-blue-400 hover:bg-blue-500/25 border border-blue-500/30 transition-colors" title="派单">
                              <User className="w-3.5 h-3.5" />
                            </button>
                          )}
                          {(ro.status === 'pending' || ro.status === 'assigned') && (
                            <button
                              onClick={() => setAssignModalData({ orderId: ro.id, currentAssigneeId: ro.assigneeId })}
                              className="p-1.5 rounded-md bg-violet-500/15 text-violet-400 hover:bg-violet-500/25 border border-violet-500/30 transition-colors" title="转派">
                              <RotateCcw className="w-3.5 h-3.5" />
                            </button>
                          )}
                          <button
                            onClick={() => setSelectedOrderId(ro.id)}
                            className="p-1.5 rounded-md bg-slate-700/50 text-slate-300 hover:bg-slate-700 border border-slate-600/50 transition-colors"
                            title="查看详情"
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </button>
                          {ro.status === 'in_progress' && (
                            <button className="p-1.5 rounded-md bg-emerald-500/15 text-emerald-400 hover:bg-emerald-500/25 border border-emerald-500/30 transition-colors" title="确认完成">
                              <CheckCircle2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
        {totalPages > 0 && (
          <Pagination
            page={page}
            pageSize={pageSize}
            total={total}
            totalPages={totalPages}
            onPageChange={setPage}
          />
        )}
      </div>

      <RepairDetailDrawer
        orderId={selectedOrderId}
        onClose={() => setSelectedOrderId(null)}
        onAssign={(orderId, currentAssigneeId) => setAssignModalData({ orderId, currentAssigneeId })}
      />

      <AssignModal
        orderId={assignModalData?.orderId || null}
        currentAssigneeId={assignModalData?.currentAssigneeId}
        onClose={() => setAssignModalData(null)}
        onSuccess={handleAssignSuccess}
      />
    </div>
  );
}
