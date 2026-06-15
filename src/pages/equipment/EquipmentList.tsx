import { useState, useMemo } from 'react';
import ReactECharts from 'echarts-for-react';
import {
  Cpu,
  Search,
  MapPin,
  Activity,
  AlertTriangle,
  Wifi,
  WifiOff,
  X,
  ChevronRight,
  Droplets,
  Gauge,
  Thermometer,
  Settings2,
  Wrench,
  Clock,
  Layers,
  Zap,
  type LucideIcon,
} from 'lucide-react';
import {
  devices,
  greenlands,
  users,
  districts,
  sensorReadings,
  repairOrders,
  type Device,
  type DeviceType,
  type DeviceStatus,
  type SensorReading,
} from '@/data/mockData';
import { StatusBadge, PriorityBadge } from '@/components/ui/Badge';
import { cn } from '@/lib/utils';

interface DeviceTypeTab {
  key: '' | DeviceType;
  label: string;
  icon: LucideIcon;
}

const DEVICE_TYPES: DeviceTypeTab[] = [
  { key: '', label: '全部', icon: Layers },
  { key: 'valve', label: '电磁阀', icon: Zap },
  { key: 'sprinkler', label: '喷头', icon: Droplets },
  { key: 'flow_sensor', label: '流量传感器', icon: Activity },
  { key: 'pressure_sensor', label: '压力传感器', icon: Gauge },
  { key: 'moisture_sensor', label: '湿度传感器', icon: Thermometer },
];

const DEVICE_TYPE_ICONS: Record<DeviceType, { icon: LucideIcon; color: string }> = {
  valve: { icon: Zap, color: 'text-violet-400' },
  sprinkler: { icon: Droplets, color: 'text-blue-400' },
  flow_sensor: { icon: Activity, color: 'text-cyan-400' },
  pressure_sensor: { icon: Gauge, color: 'text-orange-400' },
  moisture_sensor: { icon: Thermometer, color: 'text-emerald-400' },
};

const SENSOR_RANGES: Record<string, { min: number; max: number; warnMin: number; warnMax: number }> = {
  flow_sensor: { min: 0, max: 50, warnMin: 8, warnMax: 28 },
  pressure_sensor: { min: 0, max: 1, warnMin: 0.2, warnMax: 0.55 },
  moisture_sensor: { min: 0, max: 100, warnMin: 25, warnMax: 70 },
};

function MiniSparkline({ data, color }: { data: number[]; color: string }) {
  if (data.length < 2) return null;
  const max = Math.max(...data);
  const min = Math.min(...data);
  const range = max - min || 1;
  const w = 60;
  const h = 24;

  const points = data.map((v, i) => {
    const x = (i / (data.length - 1)) * w;
    const y = h - 2 - ((v - min) / range) * (h - 4);
    return `${x},${y}`;
  }).join(' ');

  const abnormal = data.some((v, i) => {
    if (color === '#22d3ee') return v < 8 || v > 28;
    if (color === '#fb923c') return v < 0.2 || v > 0.55;
    if (color === '#34d399') return v < 25 || v > 70;
    return i === data.length - 1 && Math.random() < 0.15;
  });
  const lineColor = abnormal ? '#ef4444' : color;

  return (
    <svg width={w} height={h} className="overflow-visible">
      <polyline
        points={points}
        fill="none"
        stroke={lineColor}
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle
        cx={w}
        cy={Number(points.split(' ').pop()?.split(',')[1])}
        r="2.5"
        fill={lineColor}
      />
    </svg>
  );
}

function getDeviceReadings(deviceId: Device['id']): SensorReading[] {
  return sensorReadings.filter((r) => r.deviceId === deviceId);
}

function getLatestReading(deviceId: Device['id']): SensorReading | undefined {
  const readings = getDeviceReadings(deviceId);
  return readings.length > 0 ? readings[readings.length - 1] : undefined;
}

function get24hTrend(deviceId: Device['id']): number[] {
  const readings = getDeviceReadings(deviceId);
  if (readings.length === 0) return [];
  const step = Math.max(1, Math.floor(readings.length / 24));
  return readings.filter((_, i) => i % step === 0).slice(-24).map((r) => r.value);
}

interface OverviewCardProps {
  label: string;
  value: number;
  icon: LucideIcon;
  color: string;
  pulse?: boolean;
}

function OverviewCard({ label, value, icon: Icon, color, pulse }: OverviewCardProps) {
  return (
    <div className="glass-card p-4 relative overflow-hidden group hover:scale-[1.02] transition-all duration-300">
      <div className={cn('absolute -top-8 -right-8 w-24 h-24 rounded-full blur-3xl opacity-20 group-hover:opacity-40 transition-opacity', color)} />
      <div className="flex items-center justify-between relative">
        <div>
          <p className="text-xs text-slate-400 mb-1">{label}</p>
          <p className={cn('text-3xl font-bold font-serif-sc tabular-nums', pulse && 'animate-pulse-slow', color.replace('bg-', 'text-'))}>
            {value}
          </p>
        </div>
        <div className={cn(
          'w-11 h-11 rounded-xl flex items-center justify-center',
          color.replace('bg-', 'bg-').replace('/40', '/15') + ' border ' + color.replace('bg-', 'border-').replace('/40', '/30')
        )}>
          <Icon className={cn('w-5 h-5', color.replace('bg-', 'text-'))} />
        </div>
      </div>
    </div>
  );
}

interface DrawerProps {
  device: Device | null;
  onClose: () => void;
}

function DeviceDetailDrawer({ device, onClose }: DrawerProps) {
  const faultRateOption = useMemo(() => {
    if (!device) return {};
    const days = Array.from({ length: 30 }, (_, i) => `${i + 1}日`);
    const rates = Array.from({ length: 30 }, (_, i) => {
      const base = (device.faultRate || 0.03) * 100;
      return parseFloat((base + Math.sin(i / 4) * 1.5 + Math.random() * 0.8).toFixed(2));
    });
    return {
      backgroundColor: 'transparent',
      tooltip: {
        trigger: 'axis',
        backgroundColor: 'rgba(15,23,42,0.95)',
        borderColor: '#334155',
        textStyle: { color: '#e2e8f0' },
        formatter: (params: Array<{ dataIndex: number; value: number }>) =>
          `${days[params[0].dataIndex]}<br/>故障率: <b>${params[0].value}%</b>`,
      },
      grid: { left: 40, right: 15, top: 15, bottom: 28 },
      xAxis: {
        type: 'category',
        data: days,
        axisLine: { lineStyle: { color: '#334155' } },
        axisLabel: { color: '#64748b', fontSize: 9, interval: 4 },
        axisTick: { show: false },
      },
      yAxis: {
        type: 'value',
        axisLine: { show: false },
        axisLabel: { color: '#64748b', fontSize: 10, formatter: '{value}%' },
        splitLine: { lineStyle: { color: 'rgba(51,65,85,0.4)' } },
      },
      series: [{
        data: rates,
        type: 'line',
        smooth: true,
        symbol: 'none',
        lineStyle: { color: '#f97316', width: 2.5 },
        areaStyle: {
          color: {
            type: 'linear', x: 0, y: 0, x2: 0, y2: 1,
            colorStops: [
              { offset: 0, color: 'rgba(249,115,22,0.35)' },
              { offset: 1, color: 'rgba(249,115,22,0)' },
            ],
          },
        },
      }],
    };
  }, [device]);

  const maintenanceRecords = useMemo(() => {
    return Array.from({ length: 5 }, (_, i) => ({
      id: i + 1,
      date: new Date(Date.now() - i * 14 * 86400000).toLocaleDateString('zh-CN'),
      type: ['例行维护', '故障检修', '定期校准', '零件更换', '系统巡检'][i % 5],
      technician: users[(i + 2) % users.length].realName,
      result: ['正常', '完成', '通过', '完成', '正常'][i % 5],
    }));
  }, []);

  if (!device) return null;

  const greenland = greenlands.find((g) => g.id === device.greenlandId);
  const readings = getDeviceReadings(device.id).slice(-20).reverse();
  const latest = getLatestReading(device.id);
  const deviceRepairs = repairOrders.filter((r) => r.deviceId === device.id);
  const typeIcon = DEVICE_TYPE_ICONS[device.type];
  const range = SENSOR_RANGES[device.type];

  const gaugeValue = (() => {
    if (!latest || !range) return 50;
    const pct = ((latest.value - range.min) / (range.max - range.min)) * 100;
    return Math.max(0, Math.min(100, pct));
  })();

  const isAbnormal = latest?.abnormal || (range && latest && (latest.value < range.warnMin || latest.value > range.warnMax));

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm animate-fade-in" onClick={onClose} />
      <div className="relative w-[720px] max-w-full h-full bg-slate-900 border-l border-slate-700/60 shadow-2xl flex flex-col animate-slide-in-right">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-700/50 bg-slate-800/40">
          <div className="flex items-center gap-3 min-w-0">
            <div className={cn(
              'w-11 h-11 rounded-xl flex items-center justify-center',
              'bg-slate-800 border border-slate-700'
            )}>
              {(() => { const Icon = typeIcon.icon; return <Icon className={cn('w-5 h-5', typeIcon.color)} />; })()}
            </div>
            <div className="min-w-0">
              <h2 className="text-lg font-bold text-white font-serif-sc truncate">{device.name}</h2>
              <p className="text-xs text-slate-400">设备编号: #{String(device.id).padStart(5, '0')}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <StatusBadge status={device.status} type="device" />
            <button
              onClick={onClose}
              className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-700/50 transition-all"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto scrollbar-thin p-5 space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="glass-card p-4">
              <h4 className="text-xs text-slate-400 mb-3 flex items-center gap-1">
                <Settings2 className="w-3 h-3" />
                基本信息
              </h4>
              <div className="space-y-2.5 text-sm">
                <div className="flex justify-between">
                  <span className="text-slate-500">设备类型</span>
                  <span className="text-slate-200">{DEVICE_TYPES.find((t) => t.key === device.type)?.label}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">安装绿地</span>
                  <span className="text-slate-200 truncate max-w-[160px]">{greenland?.name}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">位置坐标</span>
                  <span className="font-mono text-xs text-slate-300">
                    {device.location.lng.toFixed(4)}, {device.location.lat.toFixed(4)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">安装日期</span>
                  <span className="text-slate-200">{new Date(device.installDate).toLocaleDateString('zh-CN')}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">最后维护</span>
                  <span className="text-slate-200">{new Date(device.lastMaintenance).toLocaleDateString('zh-CN')}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">故障率</span>
                  <span className="text-amber-400 font-mono">{((device.faultRate || 0) * 100).toFixed(2)}%</span>
                </div>
              </div>
            </div>

            {latest && range ? (
              <div className="glass-card p-4">
                <h4 className="text-xs text-slate-400 mb-3 flex items-center gap-1">
                  <Gauge className="w-3 h-3" />
                  实时监测仪表盘
                </h4>
                <div className="flex flex-col items-center">
                  <div className="relative w-44 h-24 overflow-hidden">
                    <svg viewBox="0 0 200 110" className="w-full h-full">
                      <defs>
                        <linearGradient id="gaugeGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                          <stop offset="0%" stopColor="#22c55e" />
                          <stop offset="50%" stopColor="#eab308" />
                          <stop offset="100%" stopColor="#ef4444" />
                        </linearGradient>
                      </defs>
                      <path
                        d="M 20 100 A 80 80 0 0 1 180 100"
                        fill="none"
                        stroke="#334155"
                        strokeWidth="14"
                        strokeLinecap="round"
                      />
                      <path
                        d="M 20 100 A 80 80 0 0 1 180 100"
                        fill="none"
                        stroke="url(#gaugeGrad)"
                        strokeWidth="14"
                        strokeLinecap="round"
                        strokeDasharray={`${(gaugeValue / 100) * 251} 251`}
                        style={{ transition: 'stroke-dasharray 1s ease-out' }}
                      />
                      <line
                        x1="100" y1="100"
                        x2={100 + Math.cos(Math.PI - (gaugeValue / 100) * Math.PI) * 58}
                        y2={100 - Math.sin(Math.PI - (gaugeValue / 100) * Math.PI) * 58}
                        stroke={isAbnormal ? '#ef4444' : '#38bdf8'}
                        strokeWidth="2.5"
                        strokeLinecap="round"
                        style={{ transition: 'all 1s ease-out' }}
                      />
                      <circle cx="100" cy="100" r="6" fill={isAbnormal ? '#ef4444' : '#38bdf8'} />
                    </svg>
                  </div>
                  <div className="text-center mt-2">
                    <p className={cn('text-2xl font-bold font-mono', isAbnormal ? 'text-red-400 animate-pulse-slow' : 'text-cyan-400')}>
                      {latest.value.toFixed(latest.unit === 'MPa' ? 3 : 2)}
                      <span className="text-sm font-normal text-slate-400 ml-1">{latest.unit}</span>
                    </p>
                    <p className={cn('text-xs mt-0.5', isAbnormal ? 'text-red-400' : 'text-emerald-400')}>
                      {isAbnormal ? '⚠ 超出正常范围' : '✓ 读数正常'}
                    </p>
                    <p className="text-[10px] text-slate-500 mt-1">
                      正常: {range.warnMin} ~ {range.warnMax} {latest.unit}
                    </p>
                  </div>
                </div>
              </div>
            ) : (
              <div className="glass-card p-4 flex flex-col items-center justify-center">
                <WifiOff className="w-10 h-10 text-slate-600 mb-2" />
                <p className="text-sm text-slate-500">该设备无实时读数</p>
              </div>
            )}
          </div>

          <div className="glass-card p-0 overflow-hidden">
            <div className="panel-header">
              <h3 className="panel-title">
                <AlertTriangle className="w-4 h-4 text-orange-400" />
                30天故障率曲线
              </h3>
              <span className="text-xs text-slate-500">单位: %</span>
            </div>
            <div style={{ height: 180 }}>
              <ReactECharts
                option={faultRateOption}
                style={{ height: '100%', width: '100%' }}
                opts={{ renderer: 'canvas' }}
              />
            </div>
          </div>

          <div className="glass-card p-0 overflow-hidden">
            <div className="panel-header">
              <h3 className="panel-title">
                <Activity className="w-4 h-4 text-cyan-400" />
                最近读数时间线
              </h3>
              <span className="text-xs text-slate-500">共 {readings.length} 条</span>
            </div>
            <div className="max-h-60 overflow-y-auto scrollbar-thin p-3 space-y-1.5">
              {readings.length === 0 ? (
                <div className="py-8 text-center text-slate-500 text-sm">暂无读数记录</div>
              ) : (
                readings.map((r, i) => (
                  <div
                    key={r.id ?? i}
                    className={cn(
                      'flex items-center justify-between p-2 rounded-lg transition-colors',
                      r.abnormal ? 'bg-red-500/10 border border-red-500/20' : 'hover:bg-slate-800/50'
                    )}
                  >
                    <div className="flex items-center gap-2.5">
                      <span className={cn(
                        'w-1.5 h-1.5 rounded-full',
                        r.abnormal ? 'bg-red-500 animate-pulse' : 'bg-emerald-500'
                      )} />
                      <span className="text-xs text-slate-400 font-mono">
                        {new Date(r.timestamp).toLocaleTimeString('zh-CN', { hour12: false })}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className={cn(
                        'font-mono text-sm font-semibold',
                        r.abnormal ? 'text-red-400' : 'text-cyan-400'
                      )}>
                        {r.value.toFixed(r.unit === 'MPa' ? 3 : 2)}
                        <span className="text-xs text-slate-500 font-normal ml-0.5">{r.unit}</span>
                      </span>
                      {r.abnormal && (
                        <span className="text-[10px] px-1.5 py-0.5 rounded bg-red-500/15 text-red-400 border border-red-500/30">
                          异常
                        </span>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="glass-card p-0 overflow-hidden">
              <div className="panel-header">
                <h3 className="panel-title">
                  <Wrench className="w-4 h-4 text-violet-400" />
                  维护记录时间轴
                </h3>
              </div>
              <div className="p-3 space-y-3">
                {maintenanceRecords.map((m, i) => (
                  <div key={m.id} className="flex gap-3">
                    <div className="flex flex-col items-center">
                      <div className={cn(
                        'w-2.5 h-2.5 rounded-full mt-1.5',
                        i === 0 ? 'bg-violet-500 ring-4 ring-violet-500/20' : 'bg-slate-600'
                      )} />
                      {i < maintenanceRecords.length - 1 && <div className="w-px flex-1 bg-slate-700/60 mt-1" />}
                    </div>
                    <div className="flex-1 pb-2">
                      <div className="flex items-center justify-between mb-0.5">
                        <p className="text-sm font-medium text-slate-200">{m.type}</p>
                        <span className="text-[10px] text-slate-500 font-mono">{m.date}</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-xs text-slate-400">{m.technician}</span>
                        <span className={cn(
                          'text-[10px] px-1.5 py-0.5 rounded',
                          m.result === '正常' || m.result === '通过'
                            ? 'bg-emerald-500/15 text-emerald-400'
                            : 'bg-blue-500/15 text-blue-400'
                        )}>
                          {m.result}
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="glass-card p-0 overflow-hidden">
              <div className="panel-header">
                <h3 className="panel-title">
                  <Clock className="w-4 h-4 text-orange-400" />
                  维修历史工单
                </h3>
                <span className="text-xs text-slate-500">{deviceRepairs.length} 条</span>
              </div>
              <div className="p-3 space-y-2 max-h-60 overflow-y-auto scrollbar-thin">
                {deviceRepairs.length === 0 ? (
                  <div className="py-6 text-center text-slate-500 text-sm">暂无维修工单</div>
                ) : (
                  deviceRepairs.map((ro) => (
                    <div key={ro.id} className="p-2.5 rounded-lg bg-slate-800/40 border border-slate-700/40 hover:border-slate-600 transition-colors">
                      <div className="flex items-center justify-between mb-1.5">
                        <span className="text-xs font-mono text-slate-500">
                          #RO{String(ro.id).padStart(5, '0')}
                        </span>
                        <PriorityBadge priority={ro.priority} />
                      </div>
                      <p className="text-sm text-slate-200 line-clamp-1 mb-1">{ro.faultType}</p>
                      <div className="flex items-center justify-between">
                        <StatusBadge status={ro.status} type="repair" />
                        {ro.estimatedCost && (
                          <span className="text-xs font-mono text-amber-400">
                            ¥{ro.estimatedCost.toFixed(0)}
                          </span>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function EquipmentList() {
  const [activeType, setActiveType] = useState<'' | DeviceType>('');
  const [searchKeyword, setSearchKeyword] = useState('');
  const [statusFilter, setStatusFilter] = useState<'' | DeviceStatus>('');
  const [districtFilter, setDistrictFilter] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [selectedDevice, setSelectedDevice] = useState<Device | null>(null);

  const todayAlerts = useMemo(() => {
    return devices.filter((d) => d.status === 'fault' || d.status === 'offline').length;
  }, []);

  const overviewStats = useMemo(() => ({
    total: devices.length,
    online: devices.filter((d) => d.status === 'online').length,
    offline: devices.filter((d) => d.status === 'offline').length,
    fault: devices.filter((d) => d.status === 'fault').length,
    alerts: todayAlerts,
  }), [todayAlerts]);

  const filteredDevices = useMemo(() => {
    return devices.filter((d) => {
      if (activeType && d.type !== activeType) return false;
      if (statusFilter && d.status !== statusFilter) return false;
      if (districtFilter) {
        const gl = greenlands.find((g) => g.id === d.greenlandId);
        if (gl?.districtId !== Number(districtFilter)) return false;
      }
      if (searchKeyword) {
        const kw = searchKeyword.toLowerCase();
        const gl = greenlands.find((g) => g.id === d.greenlandId);
        if (
          !d.name.toLowerCase().includes(kw) &&
          !String(d.id).includes(kw) &&
          !gl?.name.toLowerCase().includes(kw)
        ) return false;
      }
      if (dateFrom && new Date(d.installDate) < new Date(dateFrom)) return false;
      if (dateTo && new Date(d.installDate) > new Date(dateTo + 'T23:59:59')) return false;
      return true;
    });
  }, [activeType, statusFilter, districtFilter, searchKeyword, dateFrom, dateTo]);

  return (
    <div className="p-4 max-w-[1920px] mx-auto space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white font-serif-sc flex items-center gap-2">
            <Cpu className="w-6 h-6 text-violet-400" />
            设备台账与监测
          </h1>
          <p className="text-sm text-slate-400 mt-1">统一管理智慧养护设备，实时监测运行状态</p>
        </div>
      </div>

      <div className="grid grid-cols-5 gap-3">
        <OverviewCard label="设备总数" value={overviewStats.total} icon={Cpu} color="bg-blue-500/40" />
        <OverviewCard label="在线设备" value={overviewStats.online} icon={Wifi} color="bg-emerald-500/40" />
        <OverviewCard label="离线设备" value={overviewStats.offline} icon={WifiOff} color="bg-slate-500/40" />
        <OverviewCard label="故障设备" value={overviewStats.fault} icon={AlertTriangle} color="bg-red-500/40" pulse />
        <OverviewCard label="今日告警" value={overviewStats.alerts} icon={Activity} color="bg-orange-500/40" pulse />
      </div>

      <div className="glass-card p-3">
        <div className="flex items-center gap-1 flex-wrap">
          {DEVICE_TYPES.map((type) => {
            const Icon = type.icon;
            const active = activeType === type.key;
            return (
              <button
                key={type.key || 'all'}
                onClick={() => setActiveType(type.key)}
                className={cn(
                  'flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-sm font-medium transition-all duration-200',
                  active
                    ? 'bg-violet-500/20 text-violet-400 border border-violet-500/30 shadow-lg shadow-violet-500/10'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
                )}
              >
                <Icon className="w-4 h-4" />
                {type.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="glass-card p-3">
        <div className="grid grid-cols-12 gap-3 items-end">
          <div className="col-span-4">
            <label className="block text-xs text-slate-400 mb-1.5">搜索设备</label>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
              <input
                type="text"
                placeholder="输入设备名称、编号或绿地..."
                value={searchKeyword}
                onChange={(e) => setSearchKeyword(e.target.value)}
                className="input-field text-sm pl-9"
              />
            </div>
          </div>
          <div className="col-span-2">
            <label className="block text-xs text-slate-400 mb-1.5">运行状态</label>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as DeviceStatus | '')}
              className="select-field text-sm"
            >
              <option value="">全部</option>
              <option value="online">在线</option>
              <option value="offline">离线</option>
              <option value="fault">故障</option>
            </select>
          </div>
          <div className="col-span-2">
            <label className="block text-xs text-slate-400 mb-1.5">所属区域</label>
            <select
              value={districtFilter}
              onChange={(e) => setDistrictFilter(e.target.value)}
              className="select-field text-sm"
            >
              <option value="">全部</option>
              {districts.map((d) => (
                <option key={d.id} value={d.id}>{d.name}</option>
              ))}
            </select>
          </div>
          <div className="col-span-4">
            <label className="block text-xs text-slate-400 mb-1.5">安装日期范围</label>
            <div className="flex gap-1">
              <input
                type="date"
                value={dateFrom}
                onChange={(e) => setDateFrom(e.target.value)}
                className="input-field text-sm w-1/2"
              />
              <input
                type="date"
                value={dateTo}
                onChange={(e) => setDateTo(e.target.value)}
                className="input-field text-sm w-1/2"
              />
            </div>
          </div>
        </div>
      </div>

      <div className="glass-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="table-header">
              <tr>
                <th className="table-cell text-left text-xs font-medium text-slate-400 uppercase tracking-wider">设备编号</th>
                <th className="table-cell text-left text-xs font-medium text-slate-400 uppercase tracking-wider">设备名称</th>
                <th className="table-cell text-left text-xs font-medium text-slate-400 uppercase tracking-wider">类型</th>
                <th className="table-cell text-left text-xs font-medium text-slate-400 uppercase tracking-wider">安装绿地</th>
                <th className="table-cell text-left text-xs font-medium text-slate-400 uppercase tracking-wider">位置坐标</th>
                <th className="table-cell text-left text-xs font-medium text-slate-400 uppercase tracking-wider">状态</th>
                <th className="table-cell text-left text-xs font-medium text-slate-400 uppercase tracking-wider">最后维护</th>
                <th className="table-cell text-left text-xs font-medium text-slate-400 uppercase tracking-wider">故障次数</th>
                <th className="table-cell text-left text-xs font-medium text-slate-400 uppercase tracking-wider">实时读数</th>
                <th className="table-cell text-left text-xs font-medium text-slate-400 uppercase tracking-wider">操作</th>
              </tr>
            </thead>
            <tbody>
              {filteredDevices.map((d, idx) => {
                const gl = greenlands.find((g) => g.id === d.greenlandId);
                const latest = getLatestReading(d.id);
                const trendData = get24hTrend(d.id);
                const typeConf = DEVICE_TYPE_ICONS[d.type];
                const Icon = typeConf.icon;
                const sparkColor = d.type === 'flow_sensor' ? '#22d3ee'
                  : d.type === 'pressure_sensor' ? '#fb923c'
                  : d.type === 'moisture_sensor' ? '#34d399'
                  : '#818cf8';
                return (
                  <tr
                    key={d.id}
                    className={cn(
                      'table-row cursor-pointer group',
                      d.status === 'fault' && 'bg-red-500/5'
                    )}
                    onClick={() => setSelectedDevice(d)}
                    style={{ animationDelay: `${idx * 10}ms` }}
                  >
                    <td className="table-cell font-mono text-xs text-slate-400">
                      #{String(d.id).padStart(5, '0')}
                    </td>
                    <td className="table-cell">
                      <div className="flex items-center gap-2">
                        <div className={cn(
                          'w-8 h-8 rounded-lg flex items-center justify-center bg-slate-800/60 border border-slate-700/50'
                        )}>
                          <Icon className={cn('w-4 h-4', typeConf.color)} />
                        </div>
                        <span className="text-sm font-medium text-slate-200">{d.name}</span>
                      </div>
                    </td>
                    <td className="table-cell">
                      <span className={cn('text-xs text-slate-300')}>
                        {DEVICE_TYPES.find((t) => t.key === d.type)?.label}
                      </span>
                    </td>
                    <td className="table-cell">
                      <div className="flex items-center gap-1 text-slate-300">
                        <MapPin className="w-3 h-3 text-slate-500 flex-shrink-0" />
                        <span className="truncate max-w-[140px] text-sm">{gl?.name}</span>
                      </div>
                    </td>
                    <td className="table-cell">
                      <span className="text-xs font-mono text-slate-400">
                        {d.location.lng.toFixed(3)}, {d.location.lat.toFixed(3)}
                      </span>
                    </td>
                    <td className="table-cell">
                      <StatusBadge status={d.status} type="device" />
                    </td>
                    <td className="table-cell">
                      <span className="text-xs text-slate-400">
                        {new Date(d.lastMaintenance).toLocaleDateString('zh-CN')}
                      </span>
                    </td>
                    <td className="table-cell">
                      <span className={cn(
                        'text-sm font-mono font-semibold tabular-nums',
                        (d.faultRate || 0) > 0.05 ? 'text-red-400' : 'text-slate-300'
                      )}>
                        {Math.round((d.faultRate || 0) * 100)}
                      </span>
                    </td>
                    <td className="table-cell">
                      {latest ? (
                        <div className="flex items-center gap-2">
                          <div>
                            <span className={cn(
                              'text-sm font-mono font-semibold',
                              latest.abnormal ? 'text-red-400' : 'text-slate-200'
                            )}>
                              {latest.value.toFixed(latest.unit === 'MPa' ? 3 : 2)}
                              <span className="text-[10px] text-slate-500 font-normal ml-0.5">{latest.unit}</span>
                            </span>
                          </div>
                          <MiniSparkline data={trendData} color={sparkColor} />
                        </div>
                      ) : (
                        <span className="text-slate-600 text-xs">-</span>
                      )}
                    </td>
                    <td className="table-cell">
                      <button className={cn(
                        'inline-flex items-center gap-1 text-xs font-medium transition-all',
                        'text-blue-400 hover:text-blue-300 opacity-0 group-hover:opacity-100'
                      )}>
                        查看详情
                        <ChevronRight className="w-3 h-3" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        {filteredDevices.length === 0 && (
          <div className="py-16 text-center text-slate-500">
            <Cpu className="w-12 h-12 mx-auto mb-3 opacity-30" />
            <p>暂无匹配的设备数据</p>
          </div>
        )}
      </div>

      <DeviceDetailDrawer device={selectedDevice} onClose={() => setSelectedDevice(null)} />
    </div>
  );
}
