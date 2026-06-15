import { useState, useMemo } from 'react';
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
  type LucideIcon,
} from 'lucide-react';
import {
  repairOrders,
  devices,
  greenlands,
  users,
  type RepairOrder,
  type RepairOrderStatus,
  type DeviceType,
} from '@/data/mockData';
import { StatusBadge, PriorityBadge } from '@/components/ui/Badge';
import { cn } from '@/lib/utils';

interface PriorityStat {
  key: 'urgent' | 'high' | 'medium' | 'low';
  label: string;
  color: string;
  bg: string;
  border: string;
  text: string;
  bar: string;
  flash?: boolean;
  icon: LucideIcon;
}

const PRIORITY_STATS: PriorityStat[] = [
  { key: 'urgent', label: '紧急', color: 'red', bg: 'bg-red-500/15', border: 'border-red-500/30', text: 'text-red-400', bar: 'bg-red-500', flash: true, icon: AlertTriangle },
  { key: 'high', label: '高优先级', color: 'orange', bg: 'bg-orange-500/15', border: 'border-orange-500/30', text: 'text-orange-400', bar: 'bg-orange-500', icon: AlertTriangle },
  { key: 'medium', label: '中优先级', color: 'amber', bg: 'bg-amber-500/15', border: 'border-amber-500/30', text: 'text-amber-400', bar: 'bg-amber-500', icon: Clock },
  { key: 'low', label: '低优先级', color: 'blue', bg: 'bg-blue-500/15', border: 'border-blue-500/30', text: 'text-blue-400', bar: 'bg-blue-500', icon: Wrench },
];

const REASSIGN_REASONS = [
  '人员临时请假',
  '技术能力不匹配',
  '区域距离过远',
  '工作冲突需调班',
  '需要更专业设备',
];

function getWaitTime(createdAt: string, assigneeId?: number): { wait: string; isOverdue: boolean; hours: number } {
  const created = new Date(createdAt);
  const now = new Date('2026-06-16T10:00:00');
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

interface PriorityStatCardProps {
  stat: PriorityStat;
  count: number;
  active: boolean;
  onClick: () => void;
}

function PriorityStatCard({ stat, count, active, onClick }: PriorityStatCardProps) {
  const Icon = stat.icon;
  return (
    <button
      onClick={onClick}
      className={cn(
        'relative overflow-hidden rounded-xl border p-4 text-left transition-all duration-300 hover:scale-[1.02] hover:shadow-lg',
        stat.bg,
        stat.border,
        active && 'ring-2 ring-offset-2 ring-offset-slate-900 shadow-xl scale-[1.02]',
        stat.flash && count > 0 && 'animate-urgent-pulse'
      )}
    >
      <div className={cn('absolute top-0 left-0 right-0 h-1', stat.bar)} />
      <div className="flex items-start justify-between">
        <div>
          <p className={cn('text-sm font-medium', stat.text)}>{stat.label}</p>
          <p className={cn(
            'text-3xl font-bold mt-2 font-serif-sc tabular-nums',
            stat.text,
            stat.flash && count > 0 && 'animate-pulse'
          )}>
            {count}
          </p>
        </div>
        <div className={cn('w-10 h-10 rounded-lg flex items-center justify-center', stat.bg)}>
          <Icon className={cn('w-5 h-5', stat.text, stat.flash && count > 0 && 'animate-bounce')} />
        </div>
      </div>
    </button>
  );
}

interface DrawerProps {
  order: RepairOrder | null;
  onClose: () => void;
}

function RepairDetailDrawer({ order, onClose }: DrawerProps) {
  if (!order) return null;

  const device = devices.find((d) => d.id === order.deviceId);
  const greenland = device ? greenlands.find((g) => g.id === device.greenlandId) : undefined;
  const assignee = order.assigneeId ? users.find((u) => u.id === order.assigneeId) : undefined;

  const repairSteps = [
    { id: 1, name: '设备断电与安全检查', done: true, desc: '确保设备断电，挂标识牌，进行安全排查' },
    { id: 2, name: '故障部位拆解检查', done: true, desc: '拆解设备外壳，检查内部元器件状态' },
    { id: 3, name: '更换损坏零部件', done: order.status === 'in_progress' || order.status === 'completed' || order.status === 'closed', desc: '更换已损坏的传感器芯片和连接线' },
    { id: 4, name: '调试与功能测试', done: order.status === 'completed' || order.status === 'closed', desc: '通电测试各项功能，校准传感器读数' },
    { id: 5, name: '现场清理与验收', done: order.status === 'closed', desc: '清理作业现场，确认设备运行正常' },
  ];

  const materials = [
    { name: '电磁阀线圈', spec: '24V DC 5W', qty: 1, unit: '个', price: 85 },
    { name: '防水接线盒', spec: 'IP68 标准型', qty: 1, unit: '套', price: 35 },
    { name: '密封硅胶', spec: '704 耐候型', qty: 1, unit: '支', price: 18 },
    { name: '热缩管套装', spec: 'Φ3-Φ10 混装', qty: 1, unit: '包', price: 12 },
  ];

  const costBreakdown = [
    { label: '配件成本', amount: materials.reduce((s, m) => s + m.qty * m.price, 0), type: 'material' },
    { label: '人工工时', amount: Math.round(((order.estimatedCost || 500) - 150) * 0.5), type: 'labor' },
    { label: '上门服务费', amount: 80, type: 'service' },
    { label: '其他费用', amount: 50, type: 'other' },
  ];
  const totalAmount = costBreakdown.reduce((s, c) => s + c.amount, 0);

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
                  #RO{String(order.id).padStart(5, '0')}
                </span>
              </h2>
              <p className="text-xs text-slate-400 mt-0.5 truncate">{order.faultType}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <PriorityBadge priority={order.priority} />
            <StatusBadge status={order.status} type="repair" />
            <button
              onClick={onClose}
              className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-700/50 transition-all"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto scrollbar-thin p-5 space-y-4">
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

          <div className="glass-card p-0 overflow-hidden">
            <div className="panel-header">
              <h3 className="panel-title">
                <Camera className="w-4 h-4 text-cyan-400" />
                现场照片
              </h3>
              <span className="text-xs text-slate-500">4 张</span>
            </div>
            <div className="p-3 grid grid-cols-4 gap-2">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="relative aspect-square rounded-lg overflow-hidden border border-slate-700/50 group cursor-pointer">
                  <img
                    src={`https://picsum.photos/seed/repair${order.id}${i}/200/200`}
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
        </div>
      </div>
    </div>
  );
}

export default function RepairOrders() {
  const [activePriority, setActivePriority] = useState<'' | RepairOrder['priority']>('');
  const [showFilters, setShowFilters] = useState(false);
  const [statusFilter, setStatusFilter] = useState<'' | RepairOrderStatus>('');
  const [deviceTypeFilter, setDeviceTypeFilter] = useState<'' | DeviceType>('');
  const [assigneeFilter, setAssigneeFilter] = useState('');
  const [reassignFilter, setReassignFilter] = useState<'' | 'yes' | 'no'>('');
  const [searchKeyword, setSearchKeyword] = useState('');
  const [selectedOrder, setSelectedOrder] = useState<RepairOrder | null>(null);

  const priorityCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    PRIORITY_STATS.forEach((p) => (counts[p.key] = 0));
    repairOrders.forEach((ro) => {
      counts[ro.priority] = (counts[ro.priority] || 0) + 1;
    });
    return counts;
  }, []);

  const filteredOrders = useMemo(() => {
    return repairOrders.filter((ro) => {
      if (activePriority && ro.priority !== activePriority) return false;
      if (statusFilter && ro.status !== statusFilter) return false;
      if (deviceTypeFilter) {
        const dev = devices.find((d) => d.id === ro.deviceId);
        if (dev?.type !== deviceTypeFilter) return false;
      }
      if (assigneeFilter && ro.assigneeId !== Number(assigneeFilter)) return false;
      if (reassignFilter === 'yes' && !ro.reassigned) return false;
      if (reassignFilter === 'no' && ro.reassigned) return false;
      if (searchKeyword) {
        const kw = searchKeyword.toLowerCase();
        const dev = devices.find((d) => d.id === ro.deviceId);
        if (
          !String(ro.id).includes(kw) &&
          !ro.faultType.toLowerCase().includes(kw) &&
          !dev?.name.toLowerCase().includes(kw)
        ) return false;
      }
      return true;
    });
  }, [activePriority, statusFilter, deviceTypeFilter, assigneeFilter, reassignFilter, searchKeyword]);

  const deviceTypeNames: Record<DeviceType, string> = {
    valve: '电磁阀',
    sprinkler: '喷头',
    flow_sensor: '流量传感器',
    pressure_sensor: '压力传感器',
    moisture_sensor: '湿度传感器',
  };

  return (
    <div className="p-4 max-w-[1920px] mx-auto space-y-4">
      <style>{`
        @keyframes urgent-pulse {
          0%, 100% { box-shadow: 0 0 0 0 rgba(239,68,68,0.4); }
          50% { box-shadow: 0 0 20px 5px rgba(239,68,68,0.2); }
        }
        .animate-urgent-pulse { animation: urgent-pulse 2s ease-in-out infinite; }
        @keyframes row-shake {
          0%, 100% { transform: translateX(0); }
          20% { transform: translateX(-3px); }
          40% { transform: translateX(3px); }
          60% { transform: translateX(-2px); }
          80% { transform: translateX(2px); }
        }
        .animate-row-shake { animation: row-shake 2.5s ease-in-out infinite; }
        @keyframes slide-in-right {
          from { transform: translateX(100%); opacity: 0; }
          to { transform: translateX(0); opacity: 1; }
        }
        .animate-slide-in-right { animation: slide-in-right 0.3s ease-out forwards; }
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

      <div className="grid grid-cols-4 gap-3">
        {PRIORITY_STATS.map((stat) => (
          <PriorityStatCard
            key={stat.key}
            stat={stat}
            count={priorityCounts[stat.key] || 0}
            active={activePriority === stat.key}
            onClick={() => setActivePriority(activePriority === stat.key ? '' : stat.key)}
          />
        ))}
      </div>

      {showFilters && (
        <div className="glass-card p-4 animate-fade-in">
          <div className="grid grid-cols-6 gap-3 items-end">
            <div className="col-span-2">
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
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as RepairOrderStatus | '')}
                className="select-field text-sm"
              >
                <option value="">全部</option>
                <option value="pending">待派单</option>
                <option value="assigned">已派单</option>
                <option value="in_progress">维修中</option>
                <option value="completed">已完成</option>
                <option value="closed">已关闭</option>
                <option value="reassigned">已改派</option>
              </select>
            </div>
            <div>
              <label className="block text-xs text-slate-400 mb-1.5">设备类型</label>
              <select
                value={deviceTypeFilter}
                onChange={(e) => setDeviceTypeFilter(e.target.value as DeviceType | '')}
                className="select-field text-sm"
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
              <label className="block text-xs text-slate-400 mb-1.5">维修人员</label>
              <select
                value={assigneeFilter}
                onChange={(e) => setAssigneeFilter(e.target.value)}
                className="select-field text-sm"
              >
                <option value="">全部</option>
                {users.filter((u) => u.role === 'technician' || u.role === 'worker').map((u) => (
                  <option key={u.id} value={u.id}>{u.realName}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs text-slate-400 mb-1.5">转派状态</label>
              <select
                value={reassignFilter}
                onChange={(e) => setReassignFilter(e.target.value as '' | 'yes' | 'no')}
                className="select-field text-sm"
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
                <th className="table-cell text-left text-xs font-medium text-slate-400 uppercase tracking-wider">接单时间</th>
                <th className="table-cell text-left text-xs font-medium text-slate-400 uppercase tracking-wider">状态</th>
                <th className="table-cell text-left text-xs font-medium text-slate-400 uppercase tracking-wider">转派</th>
                <th className="table-cell text-left text-xs font-medium text-slate-400 uppercase tracking-wider">操作</th>
              </tr>
            </thead>
            <tbody>
              {filteredOrders.map((ro, idx) => {
                const device = devices.find((d) => d.id === ro.deviceId);
                const greenland = device ? greenlands.find((g) => g.id === device.greenlandId) : undefined;
                const assignee = ro.assigneeId ? users.find((u) => u.id === ro.assigneeId) : undefined;
                const { wait, isOverdue, hours } = getWaitTime(ro.createdAt, ro.assigneeId);
                const reassignCount = ro.reassigned ? (idx % 3) + 1 : 0;
                const reassignReason = ro.reassigned ? REASSIGN_REASONS[idx % REASSIGN_REASONS.length] : '';

                return (
                  <tr
                    key={ro.id}
                    className={cn(
                      'table-row group transition-all duration-200',
                      isOverdue && 'bg-red-500/10 hover:bg-red-500/15 animate-row-shake',
                      isOverdue && hours > 4 && 'bg-red-500/15 hover:bg-red-500/20'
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
                        onClick={() => setSelectedOrder(ro)}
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
                          {new Date(ro.createdAt).toLocaleDateString('zh-CN')}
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
                          <span className="text-[9px] text-slate-500 truncate max-w-[80px]" title={reassignReason}>
                            {reassignReason}
                          </span>
                        </div>
                      ) : (
                        <span className="text-[10px] text-slate-600">—</span>
                      )}
                    </td>
                    <td className="table-cell">
                      <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                        {ro.status === 'pending' && (
                          <button className="p-1.5 rounded-md bg-blue-500/15 text-blue-400 hover:bg-blue-500/25 border border-blue-500/30 transition-colors" title="派单">
                            <User className="w-3.5 h-3.5" />
                          </button>
                        )}
                        {(ro.status === 'pending' || ro.status === 'assigned') && (
                          <button className="p-1.5 rounded-md bg-violet-500/15 text-violet-400 hover:bg-violet-500/25 border border-violet-500/30 transition-colors" title="转派">
                            <RotateCcw className="w-3.5 h-3.5" />
                          </button>
                        )}
                        <button
                          onClick={() => setSelectedOrder(ro)}
                          className="p-1.5 rounded-md bg-slate-700/50 text-slate-300 hover:bg-slate-700 border border-slate-600/50 transition-colors"
                          title="查看详情"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </button>
                        {(ro.status === 'in_progress') && (
                          <button className="p-1.5 rounded-md bg-emerald-500/15 text-emerald-400 hover:bg-emerald-500/25 border border-emerald-500/30 transition-colors" title="确认完成">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        {filteredOrders.length === 0 && (
          <div className="py-16 text-center text-slate-500">
            <Wrench className="w-12 h-12 mx-auto mb-3 opacity-30" />
            <p>暂无匹配的维修工单</p>
          </div>
        )}
      </div>

      <RepairDetailDrawer order={selectedOrder} onClose={() => setSelectedOrder(null)} />
    </div>
  );
}
