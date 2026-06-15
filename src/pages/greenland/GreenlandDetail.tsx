import { useState, useMemo, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import ReactECharts from 'echarts-for-react';
import {
  ArrowLeft,
  Home,
  ChevronRight,
  Edit3,
  FileText,
  MapPin,
  Phone,
  Mail,
  User,
  Droplets,
  Gauge,
  Activity,
  TrendingUp,
  TrendingDown,
  Calendar,
  Clock,
  Leaf,
  Trees,
  Sprout,
  Flower2,
  Grid3X3,
  Wrench,
  AlertTriangle,
  DollarSign,
  Camera,
  Info,
  Zap,
  Thermometer,
  ListTodo,
  Bug,
  type LucideIcon,
} from 'lucide-react';
import {
  greenlands,
  districts,
  users,
  plants,
  devices,
  sensorReadings,
  workOrders,
  pestAlerts,
  careStandards,
  type Greenland,
  type Plant,
  type Device,
  type WorkOrder,
} from '@/data/mockData';
import DataCard from '@/components/ui/DataCard';
import Badge, { StatusBadge, PriorityBadge } from '@/components/ui/Badge';
import StatCard from '@/components/ui/StatCard';
import { cn } from '@/lib/utils';

type TabKey = 'overview' | 'equipment' | 'workorders' | 'pests' | 'cost';

const TAB_CONFIG: { key: TabKey; label: string; icon: LucideIcon }[] = [
  { key: 'overview', label: '概览', icon: Info },
  { key: 'equipment', label: '设备列表', icon: Wrench },
  { key: 'workorders', label: '养护工单', icon: ListTodo },
  { key: 'pests', label: '病虫害记录', icon: Bug },
  { key: 'cost', label: '成本明细', icon: DollarSign },
];

function getPlantCategoryName(cat: Plant['category']): string {
  const map: Record<Plant['category'], string> = {
    tree: '乔木',
    shrub: '灌木',
    flower: '花卉',
    lawn: '草坪',
  };
  return map[cat];
}

function getPlantCategoryIcon(cat: Plant['category']) {
  switch (cat) {
    case 'tree': return Trees;
    case 'shrub': return Sprout;
    case 'flower': return Flower2;
    case 'lawn': return Grid3X3;
  }
}

function getWorkOrderTypeName(type: WorkOrder['type']): string {
  const map: Record<WorkOrder['type'], string> = {
    water: '浇水灌溉',
    fertilize: '施肥作业',
    prune: '修剪整形',
    pest_control: '病虫害防治',
  };
  return map[type];
}

function getWorkOrderTypeIcon(type: WorkOrder['type']) {
  switch (type) {
    case 'water': return Droplets;
    case 'fertilize': return Leaf;
    case 'prune': return Sprout;
    case 'pest_control': return Bug;
  }
}

function HealthGauge({ value }: { value: number }) {
  const color = value >= 90 ? '#10b981' : value >= 75 ? '#3b82f6' : value >= 60 ? '#f59e0b' : '#ef4444';
  const option = {
    backgroundColor: 'transparent',
    series: [
      {
        type: 'gauge',
        startAngle: 200,
        endAngle: -20,
        min: 0,
        max: 100,
        splitNumber: 10,
        radius: '95%',
        center: ['50%', '70%'],
        itemStyle: {
          color,
          shadowColor: `${color}80`,
          shadowBlur: 20,
        },
        progress: {
          show: true,
          width: 16,
          roundCap: true,
        },
        pointer: { show: false },
        axisLine: {
          lineStyle: {
            width: 16,
            color: [[1, '#1e293b']],
          },
          roundCap: true,
        },
        axisTick: { show: false },
        splitLine: { show: false },
        axisLabel: { show: false },
        anchor: { show: false },
        title: { show: false },
        detail: {
          valueAnimation: true,
          offsetCenter: [0, '-15%'],
          fontSize: 44,
          fontWeight: 'bold',
          color,
          fontFamily: 'Noto Serif SC',
          formatter: '{value}',
        },
        data: [{ value }],
      },
    ],
  };

  return (
    <div style={{ height: 180 }}>
      <ReactECharts option={option} opts={{ renderer: 'canvas' }} style={{ height: '100%' }} />
    </div>
  );
}

function SensorMiniChart({ data, color, unit }: { data: number[]; color: string; unit: string }) {
  const option = {
    backgroundColor: 'transparent',
    grid: { top: 8, right: 8, bottom: 8, left: 8 },
    xAxis: {
      type: 'category',
      show: false,
      data: data.map((_, i) => i),
    },
    yAxis: { type: 'value', show: false, min: 'dataMin', max: 'dataMax' },
    series: [
      {
        type: 'line',
        smooth: true,
        symbol: 'none',
        data,
        lineStyle: { color, width: 2 },
        areaStyle: {
          color: {
            type: 'linear',
            x: 0, y: 0, x2: 0, y2: 1,
            colorStops: [
              { offset: 0, color: `${color}50` },
              { offset: 1, color: `${color}00` },
            ],
          },
        },
      },
    ],
    tooltip: {
      trigger: 'axis',
      backgroundColor: 'rgba(15,23,42,0.95)',
      borderColor: '#334155',
      textStyle: { color: '#e2e8f0' },
      formatter: (params: any) => `${params[0].value} ${unit}`,
    },
  };

  return (
    <div style={{ height: 60 }}>
      <ReactECharts option={option} opts={{ renderer: 'canvas' }} style={{ height: '100%' }} />
    </div>
  );
}

function SensorCard({
  title,
  value,
  unit,
  icon: Icon,
  color,
  trend,
  historyData,
}: {
  title: string;
  value: number;
  unit: string;
  icon: LucideIcon;
  color: string;
  trend: number;
  historyData: number[];
}) {
  const [currentValue, setCurrentValue] = useState(value);

  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentValue(v => {
        const jitter = (Math.random() - 0.5) * (v * 0.05);
        return parseFloat((v + jitter).toFixed(unit === 'MPa' ? 3 : 1));
      });
    }, 3000);
    return () => clearInterval(interval);
  }, [value, unit]);

  const isPositive = trend >= 0;

  return (
    <div className="glass-card p-4 hover:shadow-lg transition-all duration-300">
      <div className="flex items-start justify-between mb-3">
        <div className="flex items-center gap-2">
          <div className="w-9 h-9 rounded-xl flex items-center justify-center" style={{ backgroundColor: `${color}20` }}>
            <Icon className="w-4.5 h-4.5" style={{ color }} />
          </div>
          <span className="text-sm font-medium text-slate-400">{title}</span>
        </div>
        <span className={cn(
          'inline-flex items-center gap-0.5 text-xs font-semibold px-1.5 py-0.5 rounded-md',
          isPositive ? 'text-emerald-400 bg-emerald-500/15' : 'text-red-400 bg-red-500/15'
        )}>
          {isPositive ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
          {Math.abs(trend).toFixed(1)}%
        </span>
      </div>

      <div className="flex items-baseline gap-1 mb-2">
        <span className="text-3xl font-bold font-serif-sc tabular-nums" style={{ color }}>
          {currentValue}
        </span>
        <span className="text-sm text-slate-500">{unit}</span>
        <Zap className="w-3 h-3 text-yellow-500 ml-1 animate-pulse" />
      </div>

      <SensorMiniChart data={historyData} color={color} unit={unit} />
    </div>
  );
}

function TimelineItem({
  workOrder,
  index,
  isLast,
}: {
  workOrder: WorkOrder;
  index: number;
  isLast: boolean;
}) {
  const Icon = getWorkOrderTypeIcon(workOrder.type);
  const assignee = users.find(u => u.id === workOrder.assigneeId);
  const colors = ['#3b82f6', '#10b981', '#8b5cf6', '#f59e0b'];
  const color = colors[index % colors.length];

  return (
    <div className="flex gap-4">
      <div className="flex flex-col items-center">
        <div
          className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0 shadow-lg"
          style={{ backgroundColor: `${color}20`, border: `2px solid ${color}50` }}
        >
          <Icon className="w-5 h-5" style={{ color }} />
        </div>
        {!isLast && (
          <div className="w-0.5 flex-1 mt-2 bg-gradient-to-b from-slate-600/50 to-transparent" />
        )}
      </div>

      <div className={cn(
        'flex-1 glass-card p-4 mb-4 hover:shadow-md transition-all duration-200',
        !isLast && 'pb-4'
      )}>
        <div className="flex items-start justify-between gap-4 mb-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2 mb-1">
              <h4 className="font-semibold text-slate-200">{workOrder.title}</h4>
              <StatusBadge status={workOrder.status} type="workorder" />
              <PriorityBadge priority={workOrder.priority} />
            </div>
            <div className="flex items-center gap-3 text-xs text-slate-500">
              <span className="flex items-center gap-1">
                <Calendar className="w-3 h-3" />
                {workOrder.planTime.slice(0, 10)}
              </span>
              <span className="flex items-center gap-1">
                <Clock className="w-3 h-3" />
                {workOrder.planTime.slice(11, 16)}
              </span>
              <Badge variant="info" size="sm">
                {getWorkOrderTypeName(workOrder.type)}
              </Badge>
            </div>
          </div>
          {workOrder.workHours && (
            <div className="text-right shrink-0">
              <div className="text-lg font-bold text-forest-400 font-serif-sc">{workOrder.workHours}</div>
              <div className="text-[10px] text-slate-500">工时(h)</div>
            </div>
          )}
        </div>

        <p className="text-sm text-slate-400 mb-3 line-clamp-2">{workOrder.content}</p>

        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            {assignee?.avatar && (
              <img src={assignee.avatar} className="w-6 h-6 rounded-full border border-slate-700" alt="" />
            )}
            <span className="text-sm text-slate-300">{assignee?.realName}</span>
            {assignee?.phone && (
              <span className="text-xs text-slate-500 flex items-center gap-1">
                <Phone className="w-3 h-3" />
                {assignee.phone}
              </span>
            )}
          </div>

          {workOrder.photos && workOrder.photos.length > 0 && (
            <div className="flex items-center gap-1">
              {workOrder.photos.slice(0, 3).map((photo, i) => (
                <div
                  key={i}
                  className="w-9 h-9 rounded-lg bg-cover bg-center border border-slate-700/50 cursor-pointer hover:scale-110 transition-transform"
                  style={{ backgroundImage: `url(${photo})` }}
                >
                  {i === 2 && workOrder.photos!.length > 3 && (
                    <div className="w-full h-full rounded-lg bg-slate-900/80 flex items-center justify-center text-xs text-slate-300 font-medium">
                      +{workOrder.photos!.length - 3}
                    </div>
                  )}
                </div>
              ))}
              <Camera className="w-4 h-4 text-slate-500 ml-1" />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function GreenlandDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<TabKey>('overview');

  const greenland = useMemo(() =>
    greenlands.find(g => g.id === Number(id)) || greenlands[0], [id]);
  const district = useMemo(() =>
    districts.find(d => d.id === greenland.districtId), [greenland]);
  const manager = useMemo(() =>
    users.find(u => u.id === greenland.managerId), [greenland]);
  const standard = useMemo(() =>
    careStandards.find(s => s.id === greenland.standardId), [greenland]);
  const greenlandPlants = useMemo(() =>
    plants.filter(p => greenland.plantIds.includes(p.id)), [greenland]);
  const greenlandDevices = useMemo(() =>
    devices.filter(d => d.greenlandId === greenland.id), [greenland]);
  const greenlandWorkOrders = useMemo(() =>
    workOrders.filter(w => w.greenlandId === greenland.id).sort((a, b) =>
      new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    ), [greenland]);
  const greenlandPests = useMemo(() =>
    pestAlerts.filter(p => p.greenlandId === greenland.id), [greenland]);

  const gpsCenter = useMemo(() => {
    const lngs = greenland.coordinates.map(c => c[0]);
    const lats = greenland.coordinates.map(c => c[1]);
    return {
      lat: ((Math.min(...lats) + Math.max(...lats)) / 2).toFixed(5),
      lng: ((Math.min(...lngs) + Math.max(...lngs)) / 2).toFixed(5),
    };
  }, [greenland]);

  const sensorData = useMemo(() => {
    const moistureDevice = greenlandDevices.find(d => d.type === 'moisture_sensor');
    const flowDevice = greenlandDevices.find(d => d.type === 'flow_sensor');
    const pressureDevice = greenlandDevices.find(d => d.type === 'pressure_sensor');

    const getReadings = (deviceId: number | undefined) => {
      if (!deviceId) return { current: 0, history: [] as number[] };
      const readings = sensorReadings.filter(r => r.deviceId === deviceId);
      const history = readings.slice(0, 48).map(r => r.value).reverse();
      return {
        current: readings[0]?.value || 0,
        history,
      };
    };

    return {
      moisture: getReadings(moistureDevice?.id),
      flow: getReadings(flowDevice?.id),
      pressure: getReadings(pressureDevice?.id),
    };
  }, [greenlandDevices]);

  const totalCost = useMemo(() => {
    return greenlandWorkOrders.reduce((sum, wo) => {
      if (wo.workHours) sum += wo.workHours * 50;
      if (wo.type === 'fertilize') sum += 200;
      if (wo.type === 'pest_control') sum += 350;
      return sum;
    }, 0) + greenlandDevices.length * 30;
  }, [greenlandWorkOrders, greenlandDevices]);

  return (
    <div className="min-h-screen bg-[#0a0f1c] bg-dots">
      <div className="absolute inset-0 bg-gradient-to-b from-forest-950/15 via-transparent to-transparent pointer-events-none" />

      <div className="relative p-4 max-w-[1920px] mx-auto">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-4">
            <button
              onClick={() => navigate(-1)}
              className="p-2 rounded-xl bg-slate-800/60 border border-slate-700/50 hover:bg-slate-700/80 text-slate-400 hover:text-white transition-all"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div>
              <nav className="flex items-center gap-1.5 text-xs text-slate-500 mb-1">
                <Home className="w-3 h-3 cursor-pointer hover:text-slate-300" onClick={() => navigate('/')} />
                <ChevronRight className="w-3 h-3" />
                <span className="cursor-pointer hover:text-slate-300" onClick={() => navigate('/greenland')}>绿地管理</span>
                <ChevronRight className="w-3 h-3" />
                <span className="text-forest-400">{greenland.name}</span>
              </nav>
              <h1 className="text-2xl font-bold gradient-text font-serif-sc">{greenland.name}</h1>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button className="btn-secondary">
              <MapPin className="w-4 h-4" />
              查看地图
            </button>
            <button className="btn-secondary">
              <FileText className="w-4 h-4" />
              生成工单
            </button>
            <button className="btn-primary">
              <Edit3 className="w-4 h-4" />
              编辑
            </button>
          </div>
        </div>

        <div className="flex items-center gap-2 mb-4 p-1 bg-slate-900/60 border border-slate-700/50 rounded-xl w-fit">
          {TAB_CONFIG.map(tab => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.key}
                onClick={() => setActiveTab(tab.key)}
                className={cn(
                  'flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all',
                  activeTab === tab.key
                    ? 'bg-gradient-to-r from-forest-600 to-emerald-600 text-white shadow-md'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
                )}
              >
                <Icon className="w-4 h-4" />
                {tab.label}
              </button>
            );
          })}
        </div>

        {(activeTab === 'overview') && (
          <>
            <div className="grid grid-cols-12 gap-4 mb-4">
              <div className="col-span-5 space-y-4">
                <DataCard
                  title="基本信息"
                  subtitle={`GL-${String(greenland.id).padStart(4, '0')}`}
                  icon={Info}
                  showExpand
                >
                  <div className="p-5 space-y-5">
                    <div
                      className="h-44 rounded-2xl bg-cover bg-center mb-2 border border-slate-700/40 relative overflow-hidden"
                      style={{
                        backgroundImage: `url(https://picsum.photos/seed/greenland${greenland.id}/800/400)`,
                      }}
                    >
                      <div className="absolute inset-0 bg-gradient-to-t from-slate-900/80 via-transparent to-transparent" />
                      <div className="absolute bottom-3 left-4 right-4 flex items-end justify-between">
                        <div>
                          <Badge variant="info" size="sm" className="mb-1.5">{district?.name}</Badge>
                          <h2 className="text-xl font-bold text-white font-serif-sc">{greenland.name}</h2>
                        </div>
                        <div className="text-right">
                          <div className="text-xs text-slate-400">面积</div>
                          <div className="text-2xl font-bold text-white font-serif-sc">
                            {greenland.area.toLocaleString()}<span className="text-sm font-normal text-slate-300"> ㎡</span>
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-x-4 gap-y-3">
                      <div>
                        <div className="text-xs text-slate-500 mb-1">详细地址</div>
                        <div className="text-sm text-slate-200">{greenland.address}</div>
                      </div>
                      <div>
                        <div className="text-xs text-slate-500 mb-1">所属区域</div>
                        <div className="text-sm text-slate-200">{district?.name}</div>
                      </div>
                      <div>
                        <div className="text-xs text-slate-500 mb-1">GPS 中心坐标</div>
                        <div className="text-sm font-mono text-slate-200">
                          {gpsCenter.lat}, {gpsCenter.lng}
                        </div>
                      </div>
                      <div>
                        <div className="text-xs text-slate-500 mb-1">创建时间</div>
                        <div className="text-sm text-slate-200">{greenland.createdAt.slice(0, 10)}</div>
                      </div>
                      <div className="col-span-2">
                        <div className="text-xs text-slate-500 mb-1">养护标准等级</div>
                        <Badge variant="success" size="md">
                          <Activity className="w-3 h-3" />
                          {standard?.name}
                        </Badge>
                      </div>
                    </div>
                  </div>
                </DataCard>

                <DataCard
                  title="植物健康指数"
                  subtitle="实时监测评估"
                  icon={Activity}
                >
                  <div className="p-5">
                    <HealthGauge value={greenland.healthIndex} />
                    <div className="flex justify-between text-xs mt-2 text-slate-500 px-4">
                      <span className="text-red-400">0 较差</span>
                      <span className="text-amber-400">60 一般</span>
                      <span className="text-blue-400">75 良好</span>
                      <span className="text-emerald-400">100 优秀</span>
                    </div>
                  </div>
                </DataCard>

                <DataCard title="养护负责人" icon={User}>
                  <div className="p-5">
                    {manager && (
                      <div className="flex items-start gap-4">
                        <div className="relative">
                          <img
                            src={manager.avatar}
                            className="w-20 h-20 rounded-2xl border-2 border-forest-500/40 shadow-lg"
                            alt=""
                          />
                          <div className="absolute -bottom-1 -right-1 w-5 h-5 rounded-full bg-emerald-500 border-2 border-slate-900 flex items-center justify-center">
                            <div className="w-2 h-2 rounded-full bg-white" />
                          </div>
                        </div>
                        <div className="flex-1 min-w-0">
                          <h3 className="text-lg font-bold text-slate-200 font-serif-sc">{manager.realName}</h3>
                          <Badge variant="info" size="sm" className="mt-1">
                            {manager.role === 'supervisor' ? '主管' : manager.role === 'technician' ? '技术员' : '护工'}
                          </Badge>
                          <div className="mt-3 space-y-2">
                            <div className="flex items-center gap-2 text-sm">
                              <Phone className="w-4 h-4 text-slate-500" />
                              <span className="text-slate-300 font-mono">{manager.phone || '138-xxxx-xxxx'}</span>
                            </div>
                            <div className="flex items-center gap-2 text-sm">
                              <Mail className="w-4 h-4 text-slate-500" />
                              <span className="text-slate-300">{manager.username}@greenland.com</span>
                            </div>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                </DataCard>
              </div>

              <div className="col-span-7 space-y-4">
                <DataCard
                  title="植物清单"
                  subtitle={`共 ${greenlandPlants.length} 种植物`}
                  icon={Trees}
                  showExpand
                  showRefresh
                >
                  <div className="overflow-x-auto max-h-[380px] scrollbar-thin">
                    <table className="w-full">
                      <thead className="sticky top-0 z-10">
                        <tr className="table-header">
                          <th className="table-cell text-left text-slate-400 font-semibold py-2.5">植物</th>
                          <th className="table-cell text-center text-slate-400 font-semibold py-2.5">类别</th>
                          <th className="table-cell text-center text-slate-400 font-semibold py-2.5">数量</th>
                          <th className="table-cell text-center text-slate-400 font-semibold py-2.5">浇水需求</th>
                          <th className="table-cell text-left text-slate-400 font-semibold py-2.5">易感病虫害</th>
                        </tr>
                      </thead>
                      <tbody>
                        {greenlandPlants.map((p, idx) => {
                          const Icon = getPlantCategoryIcon(p.category);
                          const waterDropCount = p.waterNeed === 'high' ? 3 : p.waterNeed === 'medium' ? 2 : 1;
                          return (
                            <tr key={p.id} className="table-row" style={{ animationDelay: `${idx * 30}ms` }}>
                              <td className="table-cell">
                                <div className="flex items-center gap-3">
                                  <div
                                    className="w-10 h-10 rounded-xl bg-cover bg-center border border-slate-700/40 shrink-0"
                                    style={{
                                      backgroundImage: `url(https://picsum.photos/seed/plant${p.id}/80/80)`,
                                    }}
                                  />
                                  <div className="min-w-0">
                                    <div className="font-medium text-slate-200">{p.name}</div>
                                    <div className="text-xs text-slate-500 italic">{p.scientificName}</div>
                                  </div>
                                </div>
                              </td>
                              <td className="table-cell text-center">
                                <Badge variant="info" size="sm">
                                  <Icon className="w-3 h-3" />
                                  {getPlantCategoryName(p.category)}
                                </Badge>
                              </td>
                              <td className="table-cell text-center font-mono text-slate-200 font-semibold">
                                {Math.floor(Math.random() * 80) + 10}
                              </td>
                              <td className="table-cell text-center">
                                <div className="flex items-center justify-center gap-0.5">
                                  {Array.from({ length: 3 }).map((_, i) => (
                                    <Droplets
                                      key={i}
                                      className={cn(
                                        'w-4 h-4 transition-all',
                                        i < waterDropCount
                                          ? 'text-blue-400'
                                          : 'text-slate-700'
                                      )}
                                    />
                                  ))}
                                </div>
                              </td>
                              <td className="table-cell">
                                <div className="flex flex-wrap gap-1">
                                  {p.pestRisk.slice(0, 3).map(pest => (
                                    <Badge key={pest} variant="warning" size="sm" dot>
                                      {pest}
                                    </Badge>
                                  ))}
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </DataCard>

                <div className="grid grid-cols-3 gap-4">
                  <SensorCard
                    title="土壤湿度"
                    value={sensorData.moisture.current || 45.6}
                    unit="%"
                    icon={Droplets}
                    color="#38bdf8"
                    trend={2.3}
                    historyData={sensorData.moisture.history.length ? sensorData.moisture.history : [40, 42, 45, 43, 46, 48, 47, 50, 49, 48, 46, 45]}
                  />
                  <SensorCard
                    title="管道流量"
                    value={sensorData.flow.current || 18.4}
                    unit="L/min"
                    icon={Activity}
                    color="#34d399"
                    trend={-1.2}
                    historyData={sensorData.flow.history.length ? sensorData.flow.history : [15, 18, 20, 16, 19, 22, 18, 17, 20, 18, 16, 18]}
                  />
                  <SensorCard
                    title="管道压力"
                    value={sensorData.pressure.current || 0.365}
                    unit="MPa"
                    icon={Gauge}
                    color="#a78bfa"
                    trend={0.8}
                    historyData={sensorData.pressure.history.length ? sensorData.pressure.history : [0.32, 0.34, 0.35, 0.33, 0.36, 0.38, 0.36, 0.35, 0.37, 0.36, 0.35, 0.37]}
                  />
                </div>

                <DataCard
                  title="24小时传感器趋势"
                  subtitle="实时监测数据"
                  icon={Thermometer}
                  showExpand
                >
                  <div className="p-4 pt-2" style={{ height: 220 }}>
                    <ReactECharts
                      option={{
                        backgroundColor: 'transparent',
                        tooltip: {
                          trigger: 'axis',
                          backgroundColor: 'rgba(15,23,42,0.95)',
                          borderColor: '#334155',
                          textStyle: { color: '#e2e8f0' },
                        },
                        legend: {
                          data: ['土壤湿度(%)', '流量(L/min)', '压力(x10 MPa)'],
                          textStyle: { color: '#94a3b8', fontSize: 12 },
                          top: 0, right: 0,
                        },
                        grid: { left: 45, right: 20, top: 30, bottom: 25 },
                        xAxis: {
                          type: 'category',
                          data: Array.from({ length: 24 }, (_, i) => `${String(i).padStart(2, '0')}:00`),
                          axisLine: { lineStyle: { color: '#334155' } },
                          axisLabel: { color: '#64748b', fontSize: 10, interval: 2 },
                          axisTick: { show: false },
                        },
                        yAxis: {
                          type: 'value',
                          axisLine: { show: false },
                          axisLabel: { color: '#64748b', fontSize: 10 },
                          splitLine: { lineStyle: { color: 'rgba(51,65,85,0.5)' } },
                        },
                        series: [
                          {
                            name: '土壤湿度(%)', type: 'line', smooth: true, symbol: 'none',
                            data: sensorData.moisture.history.slice(-24).length ? sensorData.moisture.history.slice(-24) : [40, 42, 45, 43, 46, 48, 47, 50, 49, 48, 46, 45, 43, 42, 44, 46, 48, 50, 49, 47, 45, 43, 44, 46],
                            lineStyle: { color: '#38bdf8', width: 2.5 },
                            areaStyle: { color: { type: 'linear', x: 0, y: 0, x2: 0, y2: 1, colorStops: [{ offset: 0, color: 'rgba(56,189,248,0.3)' }, { offset: 1, color: 'rgba(56,189,248,0)' }] } },
                          },
                          {
                            name: '流量(L/min)', type: 'line', smooth: true, symbol: 'none',
                            data: sensorData.flow.history.slice(-24).length ? sensorData.flow.history.slice(-24) : [15, 18, 20, 16, 19, 22, 18, 17, 20, 18, 16, 18, 20, 22, 19, 17, 15, 18, 20, 21, 18, 16, 17, 18],
                            lineStyle: { color: '#34d399', width: 2.5 },
                            areaStyle: { color: { type: 'linear', x: 0, y: 0, x2: 0, y2: 1, colorStops: [{ offset: 0, color: 'rgba(52,211,153,0.25)' }, { offset: 1, color: 'rgba(52,211,153,0)' }] } },
                          },
                          {
                            name: '压力(x10 MPa)', type: 'line', smooth: true, symbol: 'none',
                            data: (sensorData.pressure.history.slice(-24).length ? sensorData.pressure.history.slice(-24) : [3.2, 3.4, 3.5, 3.3, 3.6, 3.8, 3.6, 3.5, 3.7, 3.6, 3.5, 3.7, 3.8, 3.6, 3.4, 3.3, 3.5, 3.7, 3.8, 3.6, 3.5, 3.4, 3.5, 3.6]).map(v => v * 10),
                            lineStyle: { color: '#a78bfa', width: 2.5 },
                            areaStyle: { color: { type: 'linear', x: 0, y: 0, x2: 0, y2: 1, colorStops: [{ offset: 0, color: 'rgba(167,139,250,0.25)' }, { offset: 1, color: 'rgba(167,139,250,0)' }] } },
                          },
                        ],
                      }}
                      style={{ height: '100%', width: '100%' }}
                      opts={{ renderer: 'canvas' }}
                    />
                  </div>
                </DataCard>
              </div>
            </div>

            <DataCard
              title="养护历史时间轴"
              subtitle={`共 ${greenlandWorkOrders.length} 条作业记录`}
              icon={Calendar}
              showExpand
            >
              <div className="p-5 max-h-[500px] overflow-y-auto scrollbar-thin">
                {greenlandWorkOrders.length > 0 ? (
                  greenlandWorkOrders.map((wo, idx) => (
                    <TimelineItem
                      key={wo.id}
                      workOrder={wo}
                      index={idx}
                      isLast={idx === greenlandWorkOrders.length - 1}
                    />
                  ))
                ) : (
                  <div className="py-12 text-center text-slate-500">
                    暂无养护记录
                  </div>
                )}
              </div>
            </DataCard>
          </>
        )}

        {activeTab === 'equipment' && (
          <DataCard title={`设备列表 (${greenlandDevices.length})`} icon={Wrench} showExpand>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="table-header">
                    <th className="table-cell text-left text-slate-400 font-semibold">设备名称</th>
                    <th className="table-cell text-center text-slate-400 font-semibold">类型</th>
                    <th className="table-cell text-center text-slate-400 font-semibold">状态</th>
                    <th className="table-cell text-center text-slate-400 font-semibold">故障率</th>
                    <th className="table-cell text-left text-slate-400 font-semibold">位置</th>
                    <th className="table-cell text-left text-slate-400 font-semibold">上次维护</th>
                    <th className="table-cell text-left text-slate-400 font-semibold">安装日期</th>
                  </tr>
                </thead>
                <tbody>
                  {greenlandDevices.map((d, idx) => (
                    <tr key={d.id} className="table-row" style={{ animationDelay: `${idx * 30}ms` }}>
                      <td className="table-cell">
                        <div className="font-medium text-slate-200">{d.name}</div>
                        <div className="text-xs text-slate-500 font-mono">DEV-{String(d.id).padStart(5, '0')}</div>
                      </td>
                      <td className="table-cell text-center">
                        <Badge variant="info" size="sm">
                          {d.type === 'valve' ? '电磁阀' :
                            d.type === 'sprinkler' ? '喷灌喷头' :
                              d.type === 'flow_sensor' ? '流量传感器' :
                                d.type === 'pressure_sensor' ? '压力传感器' :
                                  '湿度传感器'}
                        </Badge>
                      </td>
                      <td className="table-cell text-center">
                        <StatusBadge status={d.status} type="device" />
                      </td>
                      <td className="table-cell text-center">
                        <span className={cn(
                          'font-mono font-semibold',
                          d.faultRate > 0.05 ? 'text-red-400' : d.faultRate > 0.03 ? 'text-amber-400' : 'text-emerald-400'
                        )}>
                          {(d.faultRate * 100).toFixed(2)}%
                        </span>
                      </td>
                      <td className="table-cell">
                        <span className="text-xs text-slate-300 font-mono">
                          {d.location.lat.toFixed(4)}, {d.location.lng.toFixed(4)}
                        </span>
                      </td>
                      <td className="table-cell text-sm text-slate-300">{d.lastMaintenance.slice(0, 10)}</td>
                      <td className="table-cell text-sm text-slate-300">{d.installDate?.slice(0, 10) || '-'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </DataCard>
        )}

        {activeTab === 'workorders' && (
          <DataCard title={`养护工单 (${greenlandWorkOrders.length})`} icon={ListTodo} showExpand>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="table-header">
                    <th className="table-cell text-left text-slate-400 font-semibold">工单标题</th>
                    <th className="table-cell text-center text-slate-400 font-semibold">类型</th>
                    <th className="table-cell text-center text-slate-400 font-semibold">优先级</th>
                    <th className="table-cell text-center text-slate-400 font-semibold">状态</th>
                    <th className="table-cell text-left text-slate-400 font-semibold">负责人</th>
                    <th className="table-cell text-left text-slate-400 font-semibold">计划时间</th>
                    <th className="table-cell text-center text-slate-400 font-semibold">工时</th>
                    <th className="table-cell text-left text-slate-400 font-semibold">截止日期</th>
                  </tr>
                </thead>
                <tbody>
                  {greenlandWorkOrders.map((wo, idx) => {
                    const assignee = users.find(u => u.id === wo.assigneeId);
                    return (
                      <tr key={wo.id} className="table-row cursor-pointer hover:bg-slate-800/50" style={{ animationDelay: `${idx * 30}ms` }}
                        onClick={() => navigate(`/workorders/${wo.id}`)}
                      >
                        <td className="table-cell">
                          <div className="font-medium text-slate-200 line-clamp-1">{wo.title}</div>
                          <div className="text-xs text-slate-500 line-clamp-1">{wo.content}</div>
                        </td>
                        <td className="table-cell text-center">
                          <Badge variant="info" size="sm">
                            {getWorkOrderTypeName(wo.type)}
                          </Badge>
                        </td>
                        <td className="table-cell text-center">
                          <PriorityBadge priority={wo.priority} />
                        </td>
                        <td className="table-cell text-center">
                          <StatusBadge status={wo.status} type="workorder" />
                        </td>
                        <td className="table-cell">
                          <div className="flex items-center gap-2">
                            {assignee?.avatar && (
                              <img src={assignee.avatar} className="w-5 h-5 rounded-full" alt="" />
                            )}
                            <span className="text-sm text-slate-300">{assignee?.realName}</span>
                          </div>
                        </td>
                        <td className="table-cell text-sm text-slate-300">{wo.planTime.slice(0, 16).replace('T', ' ')}</td>
                        <td className="table-cell text-center font-mono font-semibold text-forest-400">
                          {wo.workHours ? `${wo.workHours}h` : '-'}
                        </td>
                        <td className="table-cell text-sm text-slate-300">{wo.deadline.slice(0, 10)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </DataCard>
        )}

        {activeTab === 'pests' && (
          <DataCard title={`病虫害记录 (${greenlandPests.length})`} icon={Bug} showExpand>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="table-header">
                    <th className="table-cell text-left text-slate-400 font-semibold">告警编号</th>
                    <th className="table-cell text-left text-slate-400 font-semibold">病虫害名称</th>
                    <th className="table-cell text-center text-slate-400 font-semibold">置信度</th>
                    <th className="table-cell text-center text-slate-400 font-semibold">严重程度</th>
                    <th className="table-cell text-center text-slate-400 font-semibold">状态</th>
                    <th className="table-cell text-left text-slate-400 font-semibold">上报人</th>
                    <th className="table-cell text-left text-slate-400 font-semibold">现场照片</th>
                    <th className="table-cell text-left text-slate-400 font-semibold">上报时间</th>
                  </tr>
                </thead>
                <tbody>
                  {greenlandPests.map((p, idx) => {
                    const reporter = users.find(u => u.id === p.reporterId);
                    return (
                      <tr key={p.id} className="table-row cursor-pointer hover:bg-slate-800/50" style={{ animationDelay: `${idx * 30}ms` }}
                        onClick={() => navigate(`/pest-alert/${p.id}`)}
                      >
                        <td className="table-cell font-mono text-xs text-slate-500">
                          PA-{String(p.id).padStart(6, '0')}
                        </td>
                        <td className="table-cell">
                          {p.aiResult?.pestName ? (
                            <span className="font-medium text-slate-200">{p.aiResult.pestName}</span>
                          ) : (
                            <Badge variant="warning" size="sm">待识别</Badge>
                          )}
                        </td>
                        <td className="table-cell text-center">
                          {p.aiResult ? (
                            <span className={cn(
                              'font-mono font-semibold',
                              p.aiResult.confidence >= 0.9 ? 'text-emerald-400' :
                                p.aiResult.confidence >= 0.8 ? 'text-blue-400' : 'text-amber-400'
                            )}>
                              {(p.aiResult.confidence * 100).toFixed(1)}%
                            </span>
                          ) : '-'}
                        </td>
                        <td className="table-cell text-center">
                          {p.aiResult?.severity ? (
                            <PriorityBadge priority={p.aiResult.severity} />
                          ) : '-'}
                        </td>
                        <td className="table-cell text-center">
                          <StatusBadge status={p.status} type="pest" />
                        </td>
                        <td className="table-cell">
                          <div className="flex items-center gap-2">
                            {reporter?.avatar && (
                              <img src={reporter.avatar} className="w-5 h-5 rounded-full" alt="" />
                            )}
                            <span className="text-sm text-slate-300">{reporter?.realName}</span>
                          </div>
                        </td>
                        <td className="table-cell">
                          <div className="flex items-center gap-1">
                            {p.photos.slice(0, 2).map((photo, i) => (
                              <div
                                key={i}
                                className="w-8 h-8 rounded-lg bg-cover bg-center border border-slate-700/50"
                                style={{ backgroundImage: `url(${photo})` }}
                              />
                            ))}
                            {p.photos.length > 2 && (
                              <span className="text-xs text-slate-500">+{p.photos.length - 2}</span>
                            )}
                          </div>
                        </td>
                        <td className="table-cell text-sm text-slate-300">{p.createdAt.slice(0, 10)}</td>
                      </tr>
                    );
                  })}
                  {greenlandPests.length === 0 && (
                    <tr>
                      <td colSpan={8} className="py-16 text-center text-slate-500">
                        暂无病虫害记录
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </DataCard>
        )}

        {activeTab === 'cost' && (
          <div className="grid grid-cols-12 gap-4">
            <div className="col-span-4">
              <StatCard
                title="累计养护成本"
                value={totalCost}
                prefix="¥"
                decimals={0}
                trend={5.8}
                icon={DollarSign}
                colorScheme="green"
                sparklineData={[1200, 1450, 1380, 1620, 1580, 1890, 1750, 2100, 2050, 2280, 2400, totalCost / 12]}
              />
            </div>
            <div className="col-span-4">
              <StatCard
                title="本月成本"
                value={totalCost / 6}
                prefix="¥"
                decimals={0}
                trend={-2.3}
                icon={DollarSign}
                colorScheme="blue"
                sparklineData={[380, 420, 390, 450, 430, 470, 450, 480, 460, 500, 490, totalCost / 72]}
              />
            </div>
            <div className="col-span-4">
              <StatCard
                title="单位面积成本"
                value={totalCost / greenland.area * 1000}
                prefix="¥"
                suffix="/千㎡"
                decimals={1}
                trend={1.2}
                icon={DollarSign}
                colorScheme="orange"
                sparklineData={[85, 88, 92, 90, 95, 98, 96, 100, 102, 105, 108, totalCost / greenland.area * 1000]}
              />
            </div>

            <div className="col-span-7">
              <DataCard title="成本明细" icon={DollarSign} showExpand>
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="table-header">
                        <th className="table-cell text-left text-slate-400 font-semibold">日期</th>
                        <th className="table-cell text-left text-slate-400 font-semibold">类别</th>
                        <th className="table-cell text-left text-slate-400 font-semibold">关联工单</th>
                        <th className="table-cell text-left text-slate-400 font-semibold">说明</th>
                        <th className="table-cell text-right text-slate-400 font-semibold">金额(¥)</th>
                      </tr>
                    </thead>
                    <tbody>
                      {greenlandWorkOrders.slice(0, 12).map((wo, idx) => {
                        const laborCost = (wo.workHours || 4) * 50;
                        const materialCost = wo.type === 'fertilize' ? 200 : wo.type === 'pest_control' ? 350 : wo.type === 'prune' ? 80 : 0;
                        const amount = laborCost + materialCost;
                        return (
                          <tr key={wo.id} className="table-row" style={{ animationDelay: `${idx * 30}ms` }}>
                            <td className="table-cell text-sm text-slate-300">{wo.createdAt.slice(0, 10)}</td>
                            <td className="table-cell">
                              <Badge variant="info" size="sm">
                                {getWorkOrderTypeName(wo.type)}
                              </Badge>
                            </td>
                            <td className="table-cell font-mono text-xs text-slate-400">
                              WO-{String(wo.id).padStart(6, '0')}
                            </td>
                            <td className="table-cell text-sm text-slate-300">
                              人工费 ¥{laborCost}{materialCost > 0 && ` + 材料费 ¥${materialCost}`}
                            </td>
                            <td className="table-cell text-right font-mono font-semibold text-slate-200">
                              {amount.toLocaleString()}
                            </td>
                          </tr>
                        );
                      })}
                      <tr className="border-t-2 border-forest-500/30 bg-forest-500/5">
                        <td colSpan={4} className="table-cell text-right font-semibold text-slate-200">
                          小计
                        </td>
                        <td className="table-cell text-right font-mono font-bold text-forest-400 text-lg">
                          ¥{(totalCost * 0.7).toFixed(0).toLocaleString()}
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </DataCard>
            </div>

            <div className="col-span-5">
              <DataCard title="成本构成分析" icon={AlertTriangle} showExpand>
                <div style={{ height: 320 }}>
                  <ReactECharts
                    option={{
                      backgroundColor: 'transparent',
                      tooltip: {
                        trigger: 'item',
                        backgroundColor: 'rgba(15,23,42,0.95)',
                        borderColor: '#334155',
                        textStyle: { color: '#e2e8f0' },
                        formatter: '{b}: ¥{c} ({d}%)',
                      },
                      legend: {
                        orient: 'vertical',
                        left: 'left',
                        textStyle: { color: '#94a3b8', fontSize: 12 },
                        top: 'center',
                      },
                      series: [
                        {
                          type: 'pie',
                          radius: ['45%', '75%'],
                          center: ['65%', '50%'],
                          avoidLabelOverlap: true,
                          itemStyle: {
                            borderRadius: 6,
                            borderColor: '#0f172a',
                            borderWidth: 3,
                          },
                          label: { show: false },
                          data: [
                            { value: Math.round(totalCost * 0.45), name: '人工费用', itemStyle: { color: '#10b981' } },
                            { value: Math.round(totalCost * 0.2), name: '农药肥料', itemStyle: { color: '#3b82f6' } },
                            { value: Math.round(totalCost * 0.15), name: '设备维护', itemStyle: { color: '#8b5cf6' } },
                            { value: Math.round(totalCost * 0.12), name: '水电消耗', itemStyle: { color: '#f59e0b' } },
                            { value: Math.round(totalCost * 0.08), name: '其他费用', itemStyle: { color: '#ef4444' } },
                          ],
                        },
                      ],
                    }}
                    style={{ height: '100%', width: '100%' }}
                    opts={{ renderer: 'canvas' }}
                  />
                </div>
              </DataCard>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
