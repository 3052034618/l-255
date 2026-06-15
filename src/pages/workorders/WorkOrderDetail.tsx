import { useState, useMemo, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  ArrowLeft, QrCode, MapPin, Clock, User, Users, Calendar, CheckCircle2, AlertTriangle, Play, Pause, ArrowUpRight, X, ZoomIn, ChevronRight, Timer, Package, FileText, Leaf, Droplets, Scissors, Bug, Shield, Send, Flag, Camera, Trees, Sprout, Flower2, Grid3X3, type LucideIcon,
} from 'lucide-react';
import Badge, { StatusBadge, PriorityBadge } from '@/components/ui/Badge';
import { workOrders, users, teams, districts, greenlands, careStandards, plants, type WorkOrder, type WorkOrderType, type Greenland, type CareStandard, type Plant } from '@/data/mockData';
import { api, getErrorMessage } from '@/lib/api';
import { Toast } from '@/lib/toast';
import { cn } from '@/lib/utils';

const TYPE_META: Record<WorkOrderType, { label: string; icon: any; color: string }> = {
  water: { label: '浇水灌溉', icon: Droplets, color: '#3b82f6' },
  fertilize: { label: '施肥作业', icon: Leaf, color: '#10b981' },
  prune: { label: '修剪整形', icon: Scissors, color: '#8b5cf6' },
  pest_control: { label: '病虫害防治', icon: Bug, color: '#f59e0b' },
};

function getPlantCategoryIcon(cat: Plant['category']): LucideIcon {
  switch (cat) {
    case 'tree': return Trees;
    case 'shrub': return Sprout;
    case 'flower': return Flower2;
    case 'lawn': return Grid3X3;
  }
}

function getPlantCategoryName(cat: Plant['category']): string {
  const map: Record<Plant['category'], string> = {
    tree: '乔木',
    shrub: '灌木',
    flower: '花卉',
    lawn: '草坪',
  };
  return map[cat];
}

function getHealthColor(h: number): string {
  if (h < 60) return '#ef4444';
  if (h < 75) return '#f59e0b';
  if (h < 90) return '#3b82f6';
  return '#10b981';
}

interface EscalationRecord {
  id: number;
  time: string;
  reason: string;
  operator: string;
  handler: string;
  result: string;
  handlerUserId?: number;
  operatorUserId?: number;
}

interface WorkOrderDetailResponse {
  workOrder: WorkOrder;
  greenland?: Greenland;
  careStandard?: CareStandard;
  relatedPlants?: Plant[];
  escalationHistory: EscalationRecord[];
}

const defaultMaterials = [
  { id: 1, name: '复合肥', unit: 'kg', planQty: 15, actualQty: 14.5, unitPrice: 8.5, remark: '按标准用量' },
  { id: 2, name: '尿素', unit: 'kg', planQty: 8, actualQty: 7.8, unitPrice: 5.2, remark: '' },
  { id: 3, name: '农药-吡虫啉', unit: 'L', planQty: 2, actualQty: 2, unitPrice: 120, remark: '稀释2000倍' },
  { id: 4, name: '手套', unit: '双', planQty: 2, actualQty: 2, unitPrice: 12, remark: '劳保用品' },
];

export default function WorkOrderDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [previewPhoto, setPreviewPhoto] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [workOrder, setWorkOrder] = useState<WorkOrder | null>(null);
  const [greenland, setGreenland] = useState<Greenland | null>(null);
  const [careStandard, setCareStandard] = useState<CareStandard | null>(null);
  const [relatedPlants, setRelatedPlants] = useState<Plant[]>([]);
  const [escalationHistory, setEscalationHistory] = useState<EscalationRecord[]>([]);

  const orderId = Number(id);

  useEffect(() => {
    const fetchDetail = async () => {
      setLoading(true);
      try {
        const res = await api.get<WorkOrderDetailResponse>(`/workorders/${orderId}`);
        if (res.data) {
          const data = res.data;
          setWorkOrder(data.workOrder);
          setGreenland(data.greenland || greenlands.find(g => g.id === data.workOrder.greenlandId) || null);
          setCareStandard(data.careStandard || null);
          setRelatedPlants(data.relatedPlants || []);
          setEscalationHistory(data.escalationHistory || []);
        }
      } catch (error) {
        Toast.error(getErrorMessage(error, '获取工单详情失败'));
        const fallback = workOrders.find(w => w.id === orderId) || null;
        setWorkOrder(fallback);
        if (fallback) {
          setGreenland(greenlands.find(g => g.id === fallback.greenlandId) || null);
        }
      } finally {
        setLoading(false);
      }
    };

    fetchDetail();
  }, [orderId]);

  const order = workOrder;

  const resolvedGreenland = greenland || (order ? greenlands.find(g => g.id === order.greenlandId) : null);
  const resolvedDistrict = resolvedGreenland ? districts.find(d => d.id === resolvedGreenland.districtId) : null;
  const resolvedCareStandard = careStandard || (resolvedGreenland ? careStandards.find(c => c.id === resolvedGreenland.standardId) : null);
  const resolvedPlants = relatedPlants.length > 0
    ? relatedPlants
    : (resolvedGreenland ? plants.filter(p => resolvedGreenland.plantIds.includes(p.id)) : []);
  const typeMeta = order ? TYPE_META[order.type] : null;
  const assignee = order ? users.find(u => u.id === order.assigneeId) : null;
  const team = order ? teams.find(t => t.id === order.teamId) : null;
  const teamMembers = team ? team.memberIds.map(mid => users.find(u => u.id === mid)).filter(Boolean) : [];

  const planHours = useMemo(() => {
    if (!order) return 0;
    const start = new Date(order.planTime);
    const end = new Date(order.deadline);
    return Math.max(1, Math.round((end.getTime() - start.getTime()) / (1000 * 60 * 60)));
  }, [order]);

  const actualHours = order?.workHours || 0;
  const progressPercent = planHours > 0 ? Math.min(100, Math.round((actualHours / planHours) * 100)) : 0;

  const getUserName = (id: number) => users.find(u => u.id === id)?.realName || '未分配';
  const getUserAvatar = (id: number) => users.find(u => u.id === id)?.avatar;

  const timeline = useMemo(() => {
    if (!order) return [];
    const items: Array<{ key: string; icon: any; label: string; time: string; user: string; done: boolean }> = [
      { key: 'create', icon: FileText, label: '工单生成', time: order.createdAt, user: '系统', done: true },
      { key: 'push', icon: Send, label: '推送通知', time: order.createdAt, user: '系统', done: true },
    ];
    if (order.actualStart || order.status !== 'pending') {
      items.push({ key: 'scan', icon: QrCode, label: '扫码打卡', time: order.actualStart || order.planTime, user: getUserName(order.assigneeId), done: true });
      items.push({ key: 'start', icon: Play, label: '开始作业', time: order.actualStart || order.planTime, user: getUserName(order.assigneeId), done: true });
    }
    if (order.type === 'pest_control') {
      items.push({ key: 'node1', icon: Shield, label: '喷洒药剂', time: order.actualStart || order.planTime, user: getUserName(order.assigneeId), done: order.status === 'completed' || order.status === 'closed' });
    } else if (order.type === 'prune') {
      items.push({ key: 'node1', icon: Scissors, label: '修剪作业', time: order.actualStart || order.planTime, user: getUserName(order.assigneeId), done: order.status === 'completed' || order.status === 'closed' });
    } else if (order.type === 'fertilize') {
      items.push({ key: 'node1', icon: Leaf, label: '施肥作业', time: order.actualStart || order.planTime, user: getUserName(order.assigneeId), done: order.status === 'completed' || order.status === 'closed' });
    } else {
      items.push({ key: 'node1', icon: Droplets, label: '浇水灌溉', time: order.actualStart || order.planTime, user: getUserName(order.assigneeId), done: order.status === 'completed' || order.status === 'closed' });
    }
    if (order.photos && order.photos.length > 0) {
      items.push({ key: 'photos', icon: Camera, label: '上传照片', time: order.actualEnd || order.deadline, user: getUserName(order.assigneeId), done: true });
    }
    if (order.status === 'completed' || order.status === 'closed') {
      items.push({ key: 'complete', icon: CheckCircle2, label: '完成确认', time: order.actualEnd || order.deadline, user: '系统', done: true });
    }
    return items;
  }, [order]);

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center gap-4">
          <button onClick={() => navigate(-1)} className="p-2 rounded-xl bg-slate-800/60 text-slate-400">
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div className="flex-1 space-y-2">
            <div className="h-8 bg-slate-700/50 animate-pulse rounded w-80" />
            <div className="h-4 bg-slate-700/30 animate-pulse rounded w-64" />
          </div>
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-10 gap-5">
          <div className="lg:col-span-7 space-y-5">
            {[1, 2, 3].map(i => (
              <div key={i} className="rounded-2xl bg-slate-800/50 h-80 animate-pulse border border-slate-700/40" />
            ))}
          </div>
          <div className="lg:col-span-3 space-y-5">
            {[1, 2, 3, 4].map(i => (
              <div key={i} className="rounded-2xl bg-slate-800/50 h-48 animate-pulse border border-slate-700/40" />
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (!order) {
    return (
      <div className="space-y-6">
        <div className="flex items-center gap-4">
          <button onClick={() => navigate(-1)} className="p-2 rounded-xl bg-slate-800/60 hover:bg-slate-700/80 text-slate-400 hover:text-white transition-colors">
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h1 className="text-2xl font-bold text-white font-serif-sc">工单不存在</h1>
          </div>
        </div>
      </div>
    );
  }

  const formatDateTime = (s: string) => {
    const d = new Date(s);
    return `${d.getFullYear()}/${d.getMonth() + 1}/${d.getDate()} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  };

  const updateStatus = (status: WorkOrder['status']) => {
    const today = new Date();
    setWorkOrder(prev => prev ? {
      ...prev,
      status,
      escalated: status === 'escalated' || prev.escalated,
      actualStart: (status === 'in_progress' && !prev.actualStart) ? today.toISOString().replace('Z', '') : prev.actualStart,
      actualEnd: (status === 'completed' && !prev.actualEnd) ? today.toISOString().replace('Z', '') : prev.actualEnd,
    } : prev);
  };

  const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=180x180&data=${encodeURIComponent(order.qrCode)}&bgcolor=1a2436&color=4CAF78`;

  const showEscalation = order.escalated || order.status === 'escalated' || escalationHistory.length > 0;

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-4 flex-wrap">
        <button onClick={() => navigate(-1)} className="p-2 rounded-xl bg-slate-800/60 hover:bg-slate-700/80 text-slate-400 hover:text-white transition-colors">
          <ArrowLeft className="w-5 h-5" />
        </button>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-3 flex-wrap">
            <h1 className="text-2xl font-bold text-white font-serif-sc flex items-center gap-3">
              <span className="font-mono text-lg text-slate-400">WO{String(order.id).padStart(6, '0')}</span>
              {typeMeta && (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl text-sm font-semibold" style={{ background: `${typeMeta.color}20`, color: typeMeta.color }}>
                  <typeMeta.icon className="w-4 h-4" />{typeMeta.label}
                </span>
              )}
            </h1>
            <div className="flex items-center gap-2">
              <StatusBadge status={order.status} type="workorder" size="lg" />
              <PriorityBadge priority={order.priority} />
              {showEscalation && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-red-500/15 text-red-400 text-xs font-bold border border-red-500/30">
                  <Flag className="w-3 h-3" />已升级
                </span>
              )}
            </div>
          </div>
          <p className="text-sm text-slate-400 mt-1.5">{order.title}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-10 gap-5">
        <div className="lg:col-span-7 space-y-5">
          <div className="rounded-2xl bg-slate-850/50 border border-slate-700/50 backdrop-blur-md p-5">
            <h2 className="text-sm font-bold text-white mb-4 flex items-center gap-2">
              <FileText className="w-4 h-4 text-forest-400" />工单基本信息
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-4">
              <InfoRow label="绿地名称">
                <Link to={`/greenland/${resolvedGreenland?.id}`} className="text-sm text-forest-400 hover:text-forest-300 font-medium inline-flex items-center gap-1 transition-colors">
                  {resolvedGreenland?.name || '-'} <ChevronRight className="w-3.5 h-3.5" />
                </Link>
              </InfoRow>
              <InfoRow label="所属区域">
                <span className="text-sm text-slate-300">{resolvedDistrict?.name || '-'}</span>
              </InfoRow>
              <InfoRow label="绿地地址">
                <span className="text-sm text-slate-300">{resolvedGreenland?.address || '-'}</span>
              </InfoRow>
              <InfoRow label="养护标准">
                <span className="text-sm text-slate-300">{resolvedCareStandard?.name || '-'}</span>
              </InfoRow>
              <InfoRow label="计划时间">
                <span className="text-sm text-slate-300 inline-flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5 text-slate-500" />{formatDateTime(order.planTime)}
                </span>
              </InfoRow>
              <InfoRow label="截止时间">
                <span className="text-sm text-slate-300 inline-flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5 text-slate-500" />{formatDateTime(order.deadline)}
                </span>
              </InfoRow>
              <InfoRow label="实际开始">
                <span className="text-sm text-slate-300">{order.actualStart ? formatDateTime(order.actualStart) : '-'}</span>
              </InfoRow>
              <InfoRow label="实际结束">
                <span className="text-sm text-slate-300">{order.actualEnd ? formatDateTime(order.actualEnd) : '-'}</span>
              </InfoRow>
              <InfoRow label="负责人">
                <div className="flex items-center gap-2">
                  {assignee?.avatar && <img src={assignee.avatar} alt="" className="w-5 h-5 rounded-full" />}
                  <span className="text-sm text-slate-300">{assignee?.realName || '未分配'}</span>
                  {assignee?.phone && <span className="text-xs text-slate-500">{assignee.phone}</span>}
                </div>
              </InfoRow>
              <InfoRow label="所属班组">
                <span className="text-sm text-slate-300 inline-flex items-center gap-1">
                  <Users className="w-3.5 h-3.5 text-slate-500" />{team?.name || '未分配'}
                </span>
              </InfoRow>
              <InfoRow label="协助人员" full>
                <div className="flex items-center gap-2 flex-wrap">
                  {teamMembers.filter(m => m?.id !== order.assigneeId).map(m => m && (
                    <div key={m.id} className="flex items-center gap-1.5 px-2 py-1 rounded-lg bg-slate-800/60">
                      {m.avatar && <img src={m.avatar} alt="" className="w-4 h-4 rounded-full" />}
                      <span className="text-xs text-slate-300">{m.realName}</span>
                    </div>
                  ))}
                  {teamMembers.filter(m => m?.id !== order.assigneeId).length === 0 && <span className="text-xs text-slate-500">无</span>}
                </div>
              </InfoRow>
              <InfoRow label="作业内容描述" full>
                <div className="text-sm text-slate-300 leading-relaxed bg-slate-800/40 rounded-xl p-3 border border-slate-700/40">
                  {order.content}
                </div>
              </InfoRow>
              {resolvedCareStandard && (
                <InfoRow label="养护标准要求" full>
                  <div className="space-y-2">
                    {order.type === 'water' && resolvedCareStandard.waterRules.length > 0 && resolvedCareStandard.waterRules.map((r, i) => (
                      <div key={i} className="flex items-start gap-2 text-xs text-slate-400 bg-blue-500/5 rounded-lg p-2 border border-blue-500/10">
                        <Droplets className="w-3.5 h-3.5 text-blue-400 flex-shrink-0 mt-0.5" />
                        <span><span className="text-blue-400 font-medium">{r.season}：</span>{r.description}</span>
                      </div>
                    ))}
                    {order.type === 'fertilize' && resolvedCareStandard.fertilizeRules.length > 0 && resolvedCareStandard.fertilizeRules.map((r, i) => (
                      <div key={i} className="flex items-start gap-2 text-xs text-slate-400 bg-emerald-500/5 rounded-lg p-2 border border-emerald-500/10">
                        <Leaf className="w-3.5 h-3.5 text-emerald-400 flex-shrink-0 mt-0.5" />
                        <span><span className="text-emerald-400 font-medium">{r.months.join('/')}月：</span>{r.type} {r.dosage}</span>
                      </div>
                    ))}
                    {order.type === 'prune' && resolvedCareStandard.pruneRules.length > 0 && resolvedCareStandard.pruneRules.map((r, i) => (
                      <div key={i} className="flex items-start gap-2 text-xs text-slate-400 bg-violet-500/5 rounded-lg p-2 border border-violet-500/10">
                        <Scissors className="w-3.5 h-3.5 text-violet-400 flex-shrink-0 mt-0.5" />
                        <span><span className="text-violet-400 font-medium">{r.months.join('/')}月 {r.method}：</span>{'description' in r ? (r as any).description : '按标准执行'}</span>
                      </div>
                    ))}
                  </div>
                </InfoRow>
              )}
            </div>
          </div>

          {resolvedGreenland && (
            <div className="rounded-2xl bg-slate-850/50 border border-slate-700/50 backdrop-blur-md p-5">
              <h2 className="text-sm font-bold text-white mb-4 flex items-center gap-2">
                <MapPin className="w-4 h-4 text-blue-400" />关联绿地信息
              </h2>
              <Link to={`/greenland/${resolvedGreenland.id}`} className="block group">
                <div className="flex items-center gap-4 p-3 rounded-xl bg-slate-800/50 border border-slate-700/50 hover:border-forest-500/50 transition-all">
                  <div
                    className="w-20 h-20 rounded-xl bg-cover bg-center shrink-0 border border-slate-700/50 group-hover:scale-105 transition-transform"
                    style={{
                      backgroundImage: `url(https://picsum.photos/seed/greenland${resolvedGreenland.id}/160/160)`,
                    }}
                  />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-base font-semibold text-slate-100 group-hover:text-forest-400 transition-colors">
                        {resolvedGreenland.name}
                      </span>
                      <Badge variant="info" size="sm">{resolvedDistrict?.name}</Badge>
                    </div>
                    <div className="text-xs text-slate-500 mb-2">{resolvedGreenland.address}</div>
                    <div className="flex items-center gap-4 text-xs">
                      <span className="text-slate-400">面积: <span className="font-mono text-slate-300">{resolvedGreenland.area.toLocaleString()} ㎡</span></span>
                      <div className="flex items-center gap-1.5">
                        <span className="text-slate-400">健康度:</span>
                        <div className="w-16 h-1.5 bg-slate-700/60 rounded-full overflow-hidden">
                          <div
                            className="h-full rounded-full transition-all"
                            style={{
                              width: `${resolvedGreenland.healthIndex}%`,
                              backgroundColor: getHealthColor(resolvedGreenland.healthIndex),
                            }}
                          />
                        </div>
                        <span
                          className="font-bold tabular-nums"
                          style={{ color: getHealthColor(resolvedGreenland.healthIndex) }}
                        >
                          {resolvedGreenland.healthIndex}
                        </span>
                      </div>
                    </div>
                  </div>
                  <ChevronRight className="w-5 h-5 text-slate-500 group-hover:text-forest-400 group-hover:translate-x-0.5 transition-all shrink-0" />
                </div>
              </Link>
            </div>
          )}

          {resolvedPlants.length > 0 && (
            <div className="rounded-2xl bg-slate-850/50 border border-slate-700/50 backdrop-blur-md p-5">
              <h2 className="text-sm font-bold text-white mb-4 flex items-center gap-2">
                <Trees className="w-4 h-4 text-emerald-400" />关联植物清单
                <span className="text-xs font-normal text-slate-500">（共 {resolvedPlants.length} 种）</span>
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                {resolvedPlants.slice(0, 8).map(p => {
                  const Icon = getPlantCategoryIcon(p.category);
                  return (
                    <div
                      key={p.id}
                      className="flex items-center gap-3 p-2.5 rounded-xl bg-slate-800/50 border border-slate-700/40 hover:bg-slate-800 transition-colors"
                    >
                      <div
                        className="w-12 h-12 rounded-lg bg-cover bg-center shrink-0 border border-slate-700/50"
                        style={{
                          backgroundImage: `url(https://picsum.photos/seed/plant${p.id}/80/80)`,
                        }}
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5 mb-0.5">
                          <span className="text-sm font-semibold text-slate-200 truncate">{p.name}</span>
                          <Badge variant="info" size="sm">
                            <Icon className="w-3 h-3" />
                            {getPlantCategoryName(p.category)}
                          </Badge>
                        </div>
                        <div className="text-xs text-slate-500 italic truncate">{p.scientificName}</div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          <div className="rounded-2xl bg-slate-850/50 border border-slate-700/50 backdrop-blur-md p-5">
            <h2 className="text-sm font-bold text-white mb-5 flex items-center gap-2">
              <Timer className="w-4 h-4 text-forest-400" />作业时间轴
            </h2>
            <div className="relative pl-6">
              <div className="absolute left-[11px] top-1 bottom-1 w-px bg-gradient-to-b from-forest-500/60 via-cyan-500/40 to-slate-600/30" />
              <div className="space-y-5">
                {timeline.map((item, idx) => {
                  const Icon = item.icon;
                  const isLast = idx === timeline.length - 1;
                  return (
                    <div key={item.key} className="relative">
                      <div className={cn(
                        'absolute -left-6 w-6 h-6 rounded-full flex items-center justify-center border-2 transition-all',
                        item.done
                          ? 'bg-forest-500/20 border-forest-500 text-forest-400'
                          : 'bg-slate-800 border-slate-600 text-slate-500'
                      )}>
                        <Icon className="w-3 h-3" />
                      </div>
                      <div className={cn(
                        'rounded-xl p-3.5 ml-2 transition-all',
                        item.done ? 'bg-slate-800/60 border border-slate-700/60' : 'bg-slate-800/30 border border-slate-700/30 opacity-60'
                      )}>
                        <div className="flex items-center justify-between flex-wrap gap-2">
                          <div className="flex items-center gap-2">
                            <span className={cn('text-sm font-semibold', item.done ? 'text-white' : 'text-slate-500')}>{item.label}</span>
                            {item.done && isLast && (
                              <span className="px-2 py-0.5 rounded-full bg-forest-500/15 text-forest-400 text-[10px] font-bold border border-forest-500/30">最新</span>
                            )}
                          </div>
                          <div className="flex items-center gap-2">
                            {getUserAvatar(users.find(u => u.realName === item.user)?.id || 0) && (
                              <img src={getUserAvatar(users.find(u => u.realName === item.user)?.id || 0)} alt="" className="w-4 h-4 rounded-full" />
                            )}
                            <span className="text-xs text-slate-500">{item.user}</span>
                            <span className="text-xs text-slate-600">·</span>
                            <span className="text-xs text-slate-500 font-mono">{formatDateTime(item.time)}</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {showEscalation && escalationHistory.length > 0 && (
            <div className="rounded-2xl bg-red-950/20 border border-red-500/30 backdrop-blur-md p-5">
              <h2 className="text-sm font-bold text-red-400 mb-5 flex items-center gap-2">
                <Flag className="w-4 h-4" />升级历史
                <span className="text-xs font-normal text-red-400/60">（共 {escalationHistory.length} 次升级）</span>
              </h2>
              <div className="relative pl-6">
                <div className="absolute left-[11px] top-1 bottom-1 w-px bg-gradient-to-b from-red-500/60 to-red-500/20" />
                <div className="space-y-5">
                  {escalationHistory.map((record, idx) => {
                    const isLast = idx === escalationHistory.length - 1;
                    const handlerUser = record.handlerUserId ? users.find(u => u.id === record.handlerUserId) : users.find(u => u.realName === record.handler);
                    const operatorUser = record.operatorUserId ? users.find(u => u.id === record.operatorUserId) : users.find(u => u.realName === record.operator);
                    return (
                      <div key={record.id} className="relative">
                        <div className={cn(
                          'absolute -left-6 w-6 h-6 rounded-full flex items-center justify-center border-2',
                          'bg-red-500/20 border-red-500 text-red-400'
                        )}>
                          <ArrowUpRight className="w-3 h-3" />
                        </div>
                        <div className="rounded-xl p-4 ml-2 bg-slate-800/70 border border-slate-700/60">
                          <div className="flex items-center justify-between flex-wrap gap-2 mb-3">
                            <div className="flex items-center gap-2">
                              <span className="text-sm font-semibold text-white">
                                第 {idx + 1} 次升级
                              </span>
                              <span className="px-2 py-0.5 rounded-full bg-red-500/15 text-red-400 text-[10px] font-bold border border-red-500/30">
                                {isLast ? '最新' : '已处理'}
                              </span>
                            </div>
                            <span className="text-xs text-slate-500 font-mono">{record.time}</span>
                          </div>

                          <div className="space-y-2 mb-3">
                            <div className="flex items-start gap-2 text-xs">
                              <AlertTriangle className="w-3.5 h-3.5 text-red-400 flex-shrink-0 mt-0.5" />
                              <div>
                                <span className="text-slate-500 font-medium">升级原因：</span>
                                <span className="text-slate-300">{record.reason}</span>
                              </div>
                            </div>
                            <div className="flex items-center gap-2 text-xs">
                              <div className="flex items-center gap-1.5">
                                <span className="text-slate-500">操作人：</span>
                                {operatorUser?.avatar && <img src={operatorUser.avatar} className="w-4 h-4 rounded-full" alt="" />}
                                <span className="text-slate-300 font-medium">{record.operator}</span>
                              </div>
                              <ChevronRight className="w-3 h-3 text-slate-600" />
                              <div className="flex items-center gap-1.5">
                                <span className="text-slate-500">通知主管：</span>
                                {handlerUser?.avatar && <img src={handlerUser.avatar} className="w-4 h-4 rounded-full" alt="" />}
                                <span className="text-forest-400 font-medium">{record.handler}</span>
                              </div>
                            </div>
                          </div>

                          <div className="rounded-lg bg-slate-900/60 border border-slate-700/40 p-3">
                            <div className="flex items-start gap-2 text-xs">
                              <CheckCircle2 className="w-3.5 h-3.5 text-forest-400 flex-shrink-0 mt-0.5" />
                              <div>
                                <span className="text-forest-400 font-medium">处理结果：</span>
                                <span className="text-slate-300">{record.result}</span>
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          <div className="rounded-2xl bg-slate-850/50 border border-slate-700/50 backdrop-blur-md p-5">
            <h2 className="text-sm font-bold text-white mb-4 flex items-center gap-2">
              <Camera className="w-4 h-4 text-forest-400" />完工照片
              <span className="text-xs font-normal text-slate-500">（共 {order.photos?.length || 0} 张）</span>
            </h2>
            {order.photos && order.photos.length > 0 ? (
              <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                {order.photos.map((url, i) => (
                  <div
                    key={i}
                    onClick={() => setPreviewPhoto(url)}
                    className="group relative aspect-[4/3] rounded-xl overflow-hidden cursor-pointer border border-slate-700/50 hover:border-forest-500/50 transition-all"
                  >
                    <img src={url} alt="" className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex items-end justify-between p-3">
                      <span className="text-xs text-white font-medium">作业照片 {i + 1}</span>
                      <div className="p-1.5 rounded-lg bg-white/20 backdrop-blur-sm">
                        <ZoomIn className="w-4 h-4 text-white" />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="py-12 text-center text-xs text-slate-500 border-2 border-dashed border-slate-700/40 rounded-xl">
                <Camera className="w-8 h-8 mx-auto mb-2 opacity-30" />暂无上传照片
              </div>
            )}
          </div>

          <div className="rounded-2xl bg-slate-850/50 border border-slate-700/50 backdrop-blur-md p-5">
            <h2 className="text-sm font-bold text-white mb-4 flex items-center gap-2">
              <QrCode className="w-4 h-4 text-forest-400" />扫码打卡
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              <div className="flex flex-col items-center">
                <div className="p-4 rounded-2xl bg-white border-4 border-forest-500/30 shadow-xl shadow-forest-500/10">
                  <img src={qrUrl} alt="" className="w-[160px] h-[160px]" />
                </div>
                <div className="mt-3 text-center">
                  <div className="font-mono text-sm text-white font-bold tracking-wider">{order.qrCode}</div>
                  <div className="text-xs text-slate-500 mt-1">现场扫码确认身份与位置</div>
                </div>
              </div>
              <div className="md:col-span-2 space-y-3">
                <div className="rounded-xl bg-slate-800/50 border border-slate-700/50 p-4">
                  <div className="flex items-center justify-between mb-3">
                    <div className="text-xs text-slate-400 font-medium">扫码状态</div>
                    <StatusBadge status={order.actualStart ? 'completed' : 'pending'} type="workorder" size="sm" />
                  </div>
                  <div className="text-sm text-white">
                    {order.actualStart ? (
                      <span>已于 <span className="text-forest-400 font-mono">{formatDateTime(order.actualStart)}</span> 完成扫码打卡</span>
                    ) : (
                      <span className="text-slate-500">尚未扫码，待作业人员现场扫码后开始</span>
                    )}
                  </div>
                </div>
                <div className="rounded-xl bg-slate-800/50 border border-slate-700/50 p-4">
                  <div className="text-xs text-slate-400 font-medium mb-3 flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-red-400" />GPS 定位信息
                  </div>
                  {order.actualStart && resolvedGreenland ? (
                    <div className="grid grid-cols-2 gap-3 text-sm">
                      <div>
                        <div className="text-xs text-slate-500 mb-0.5">打卡经度</div>
                        <div className="text-slate-300 font-mono">{resolvedGreenland.coordinates[0][0].toFixed(6)}° E</div>
                      </div>
                      <div>
                        <div className="text-xs text-slate-500 mb-0.5">打卡纬度</div>
                        <div className="text-slate-300 font-mono">{resolvedGreenland.coordinates[0][1].toFixed(6)}° N</div>
                      </div>
                      <div className="col-span-2">
                        <div className="text-xs text-slate-500 mb-0.5">定位地址</div>
                        <div className="text-slate-300">{resolvedGreenland.address}</div>
                      </div>
                      <div>
                        <div className="text-xs text-slate-500 mb-0.5">定位精度</div>
                        <div className="text-slate-300">± 5.2 米</div>
                      </div>
                      <div>
                        <div className="text-xs text-slate-500 mb-0.5">设备信息</div>
                        <div className="text-slate-300">Android 14 / GPS</div>
                      </div>
                    </div>
                  ) : (
                    <div className="text-sm text-slate-500">打卡后将自动获取现场GPS定位数据</div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="lg:col-span-3 space-y-5">
          <div className="rounded-2xl bg-slate-850/50 border border-slate-700/50 backdrop-blur-md p-5">
            <h2 className="text-sm font-bold text-white mb-4 flex items-center gap-2">
              <Timer className="w-4 h-4 text-cyan-400" />作业计时
            </h2>
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-xl bg-slate-800/60 p-3 text-center border border-slate-700/40">
                  <div className="text-xs text-slate-500 mb-1">计划工时</div>
                  <div className="text-2xl font-bold text-white font-serif-sc">{planHours}<span className="text-sm text-slate-500 ml-0.5">h</span></div>
                </div>
                <div className="rounded-xl bg-forest-500/10 p-3 text-center border border-forest-500/30">
                  <div className="text-xs text-forest-400 mb-1">实际工时</div>
                  <div className="text-2xl font-bold text-forest-400 font-serif-sc">{actualHours}<span className="text-sm text-forest-500/70 ml-0.5">h</span></div>
                </div>
              </div>
              <div>
                <div className="flex items-center justify-between text-xs mb-2">
                  <span className="text-slate-400">进度</span>
                  <span className={cn('font-bold', progressPercent >= 100 ? 'text-forest-400' : 'text-cyan-400')}>{progressPercent}%</span>
                </div>
                <div className="h-2.5 rounded-full bg-slate-700/60 overflow-hidden">
                  <div
                    className={cn(
                      'h-full rounded-full transition-all duration-700',
                      progressPercent >= 100 ? 'bg-gradient-to-r from-forest-500 to-emerald-400' : 'bg-gradient-to-r from-cyan-500 to-forest-500'
                    )}
                    style={{ width: `${progressPercent}%` }}
                  />
                </div>
              </div>
              <div className="flex items-center justify-between text-xs text-slate-500 pt-2 border-t border-slate-700/40">
                <span>创建时间</span>
                <span className="font-mono">{formatDateTime(order.createdAt)}</span>
              </div>
            </div>
          </div>

          <div className="rounded-2xl bg-slate-850/50 border border-slate-700/50 backdrop-blur-md p-5">
            <h2 className="text-sm font-bold text-white mb-4 flex items-center gap-2">
              <Package className="w-4 h-4 text-orange-400" />物料消耗清单
            </h2>
            <div className="overflow-x-auto -mx-1">
              <table className="w-full min-w-[320px]">
                <thead>
                  <tr className="border-b border-slate-700/50">
                    {['物料', '计划', '实际', '金额'].map(h => (
                      <th key={h} className="px-2 py-2 text-left text-[11px] font-semibold text-slate-400 whitespace-nowrap">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {defaultMaterials.map(item => (
                    <tr key={item.id} className="border-b border-slate-700/30 last:border-0">
                      <td className="px-2 py-2.5">
                        <div className="text-xs text-white font-medium">{item.name}</div>
                        {item.remark && <div className="text-[10px] text-slate-500 mt-0.5">{item.remark}</div>}
                      </td>
                      <td className="px-2 py-2.5 text-xs text-slate-400">{item.planQty}{item.unit}</td>
                      <td className="px-2 py-2.5 text-xs text-slate-300">{item.actualQty}{item.unit}</td>
                      <td className="px-2 py-2.5 text-xs text-amber-400 font-semibold">¥{(item.actualQty * item.unitPrice).toFixed(0)}</td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr className="border-t-2 border-slate-700/50">
                    <td colSpan={3} className="px-2 py-3 text-xs font-semibold text-slate-400">合计</td>
                    <td className="px-2 py-3 text-sm font-bold text-amber-400">
                      ¥{defaultMaterials.reduce((s, i) => s + i.actualQty * i.unitPrice, 0).toFixed(0)}
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>

          {showEscalation && escalationHistory.length === 0 && (
            <div className="rounded-2xl bg-red-950/20 border border-red-500/30 backdrop-blur-md p-5">
              <h2 className="text-sm font-bold text-red-400 mb-4 flex items-center gap-2">
                <Flag className="w-4 h-4" />升级标记
              </h2>
              <div className="rounded-xl bg-slate-800/60 border border-slate-700/50 p-3 text-xs text-slate-400">
                该工单已标记为升级状态，等待主管处理。处理记录将在此处显示。
              </div>
            </div>
          )}

          <div className="rounded-2xl bg-slate-850/50 border border-slate-700/50 backdrop-blur-md p-5">
            <h2 className="text-sm font-bold text-white mb-4 flex items-center gap-2">
              <User className="w-4 h-4 text-forest-400" />操作面板
            </h2>
            <div className="space-y-2.5">
              {order.status === 'pending' && (
                <>
                  <button className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-gradient-to-r from-forest-600 to-forest-500 text-white text-sm font-semibold shadow-lg shadow-forest-500/20 hover:shadow-forest-500/30 transition-all">
                    <QrCode className="w-4 h-4" />扫码打卡开始
                  </button>
                  <button className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-slate-800/60 border border-slate-700 text-slate-200 text-sm font-medium hover:bg-slate-700/80 transition-colors">
                    <Users className="w-4 h-4" />分配他人
                  </button>
                </>
              )}
              {order.status === 'in_progress' && (
                <>
                  <button onClick={() => updateStatus('completed')} className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-gradient-to-r from-emerald-600 to-emerald-500 text-white text-sm font-semibold shadow-lg shadow-emerald-500/20 hover:shadow-emerald-500/30 transition-all">
                    <CheckCircle2 className="w-4 h-4" />完成作业
                  </button>
                  <div className="grid grid-cols-2 gap-2.5">
                    <button className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl bg-slate-800/60 border border-slate-700 text-slate-200 text-xs font-medium hover:bg-slate-700/80 transition-colors">
                      <Pause className="w-3.5 h-3.5" />暂停
                    </button>
                    <button onClick={() => updateStatus('escalated')} className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl bg-red-500/15 border border-red-500/30 text-red-400 text-xs font-medium hover:bg-red-500/25 transition-colors">
                      <ArrowUpRight className="w-3.5 h-3.5" />升级工单
                    </button>
                  </div>
                </>
              )}
              {order.status === 'escalated' && (
                <>
                  <button className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-gradient-to-r from-cyan-600 to-cyan-500 text-white text-sm font-semibold shadow-lg shadow-cyan-500/20 hover:shadow-cyan-500/30 transition-all">
                    <Users className="w-4 h-4" />转派处理
                  </button>
                  <div className="grid grid-cols-2 gap-2.5">
                    <button className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl bg-amber-500/15 border border-amber-500/30 text-amber-400 text-xs font-medium hover:bg-amber-500/25 transition-colors">
                      <Clock className="w-3.5 h-3.5" />延长时限
                    </button>
                    <button onClick={() => updateStatus('closed')} className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl bg-slate-800/60 border border-slate-700 text-slate-300 text-xs font-medium hover:bg-slate-700/80 transition-colors">
                      <X className="w-3.5 h-3.5" />关闭工单
                    </button>
                  </div>
                </>
              )}
              {(order.status === 'completed' || order.status === 'closed') && (
                <div className="rounded-xl bg-forest-500/10 border border-forest-500/30 p-4 text-center">
                  <CheckCircle2 className="w-10 h-10 text-forest-400 mx-auto mb-2" />
                  <div className="text-sm font-semibold text-forest-400">工单已{order.status === 'closed' ? '关闭' : '完成'}</div>
                  <div className="text-xs text-slate-500 mt-1">所有作业流程已闭环</div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {previewPhoto && (
        <div
          onClick={() => setPreviewPhoto(null)}
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-6 animate-fade-in-up"
        >
          <button
            onClick={(e) => { e.stopPropagation(); setPreviewPhoto(null); }}
            className="absolute top-6 right-6 p-2 rounded-xl bg-slate-800/80 text-white hover:bg-slate-700 transition-colors"
          >
            <X className="w-6 h-6" />
          </button>
          <img
            src={previewPhoto.replace('/400/300', '/1200/900')}
            alt=""
            onClick={(e) => e.stopPropagation()}
            className="max-w-full max-h-full rounded-2xl shadow-2xl object-contain"
          />
        </div>
      )}
    </div>
  );
}

function InfoRow({ label, children, full }: { label: string; children: React.ReactNode; full?: boolean }) {
  return (
    <div className={cn(full ? 'md:col-span-2' : '')}>
      <div className="text-xs text-slate-500 mb-1.5 font-medium">{label}</div>
      {children}
    </div>
  );
}
