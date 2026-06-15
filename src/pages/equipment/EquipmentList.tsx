import { useState, useMemo, useEffect, useCallback } from 'react';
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
  ChevronLeft,
  type LucideIcon,
} from 'lucide-react';
import {
  greenlands,
  users,
  districts,
  type Device,
  type DeviceType,
  type DeviceStatus,
  type SensorReading,
} from '@/data/mockData';
import { StatusBadge, PriorityBadge } from '@/components/ui/Badge';
import { api, type PaginatedData } from '@/lib/api';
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

interface DeviceDetailData extends Device {
  sensorReadings?: SensorReading[];
  maintenanceRecords?: Array<{
    id: number;
    date: string;
    type: string;
    technician: string;
    result: string;
  }>;
  repairOrders?: Array<{
    id: number;
    faultType: string;
    priority: string;
    status: string;
    estimatedCost?: number;
    createdAt: string;
  }>;
  faultTrend30d?: number[];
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
                  ? 'bg-violet-500/20 text-violet-400 border border-violet-500/30'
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

interface DrawerProps {
  deviceId: number | null;
  onClose: () => void;
}

function DeviceDetailDrawer({ deviceId, onClose }: DrawerProps) {
  const [deviceDetail, setDeviceDetail] = useState<DeviceDetailData | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!deviceId) {
      setDeviceDetail(null);
      return;
    }
    const fetchDetail = async () => {
      setLoading(true);
      try {
        const res = await api.get<DeviceDetailData>(`/devices/${deviceId}`);
        if (res.code === 0) {
          setDeviceDetail(res.data);
        }
      } catch (err) {
        console.error('获取设备详情失败:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchDetail();
  }, [deviceId]);

  const device = deviceDetail;

  const faultRateOption = useMemo(() => {
    if (!device) return {};
    const days = Array.from({ length: 30 }, (_, i) => `${i + 1}日`);
    const rates = device.faultTrend30d && device.faultTrend30d.length > 0
      ? device.faultTrend30d
      : Array.from({ length: 30 }, (_, i) => {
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
    if (device?.maintenanceRecords && device.maintenanceRecords.length > 0) {
      return device.maintenanceRecords;
    }
    return Array.from({ length: 5 }, (_, i) => ({
      id: i + 1,
      date: new Date(Date.now() - i * 14 * 86400000).toLocaleDateString('zh-CN'),
      type: ['例行维护', '故障检修', '定期校准', '零件更换', '系统巡检'][i % 5],
      technician: users[(i + 2) % users.length].realName,
      result: ['正常', '完成', '通过', '完成', '正常'][i % 5],
    }));
  }, [device]);

  if (!deviceId) return null;

  const greenland = device ? greenlands.find((g) => g.id === device.greenlandId) : undefined;
  const readings = device?.sensorReadings?.slice(-20).reverse() || [];
  const latest = readings.length > 0 ? readings[0] : undefined;
  const deviceRepairs = device?.repairOrders || [];
  const typeIcon = device ? DEVICE_TYPE_ICONS[device.type] : null;
  const range = device ? SENSOR_RANGES[device.type] : undefined;

  const gaugeValue = (() => {
    if (!latest || !range) return 50;
    const pct = ((latest.value - range.min) / (range.max - range.min)) * 100;
    return Math.max(0, Math.min(100, pct));
  })();

  const isAbnormal = latest?.abnormal || (range && latest && (latest.value < range.warnMin || latest.value > range.warnMax));

  const trendData = readings.slice(0, 24).map(r => r.value).reverse();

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
              {typeIcon && (() => { const Icon = typeIcon.icon; return <Icon className={cn('w-5 h-5', typeIcon.color)} />; })()}
            </div>
            <div className="min-w-0">
              <h2 className="text-lg font-bold text-white font-serif-sc truncate">
                {loading ? '加载中...' : device?.name || '设备详情'}
              </h2>
              <p className="text-xs text-slate-400">设备编号: #{String(deviceId).padStart(5, '0')}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {device && <StatusBadge status={device.status} type="device" />}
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
              <div className="w-10 h-10 mx-auto mb-4 border-4 border-slate-600 border-t-violet-500 rounded-full animate-spin" />
              <p>正在加载设备详情...</p>
            </div>
          ) : device ? (
            <>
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
                            <PriorityBadge priority={ro.priority as any} />
                          </div>
                          <p className="text-sm text-slate-200 line-clamp-1 mb-1">{ro.faultType}</p>
                          <div className="flex items-center justify-between">
                            <StatusBadge status={ro.status as any} type="repair" />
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
            </>
          ) : (
            <div className="py-20 text-center text-slate-500">
              <AlertTriangle className="w-12 h-12 mx-auto mb-3 opacity-30" />
              <p>无法加载设备详情</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function EquipmentList() {
  const [activeTypes, setActiveTypes] = useState<DeviceType[]>([]);
  const [searchKeyword, setSearchKeyword] = useState('');
  const [statusFilter, setStatusFilter] = useState<'' | DeviceStatus>('');
  const [districtFilter, setDistrictFilter] = useState('');
  const [greenlandFilter, setGreenlandFilter] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize] = useState(20);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [devices, setDevices] = useState<Device[]>([]);
  const [loading, setLoading] = useState(false);
  const [selectedDeviceId, setSelectedDeviceId] = useState<number | null>(null);

  const fetchDevices = useCallback(async () => {
    setLoading(true);
    try {
      const params: any = {
        page,
        pageSize,
      };
      if (activeTypes.length > 0) {
        params.type = activeTypes.join(',');
      }
      if (statusFilter) params.status = statusFilter;
      if (greenlandFilter) params.greenlandId = greenlandFilter;
      if (districtFilter) params.districtId = districtFilter;
      if (searchKeyword) params.keyword = searchKeyword;

      const res = await api.get<PaginatedData<Device>>('/devices', params);
      if (res.code === 0 && res.data) {
        setDevices(res.data.list || []);
        setTotal(res.data.total || 0);
        setTotalPages(res.data.totalPages || Math.ceil((res.data.total || 0) / pageSize));
      }
    } catch (err) {
      console.error('获取设备列表失败:', err);
    } finally {
      setLoading(false);
    }
  }, [activeTypes, statusFilter, districtFilter, greenlandFilter, searchKeyword, page, pageSize]);

  useEffect(() => {
    fetchDevices();
  }, [fetchDevices]);

  useEffect(() => {
    setPage(1);
  }, [activeTypes, statusFilter, districtFilter, greenlandFilter, searchKeyword]);

  const todayAlerts = useMemo(() => {
    return devices.filter((d) => d.status === 'fault' || d.status === 'offline').length;
  }, [devices]);

  const overviewStats = useMemo(() => ({
    total: total,
    online: devices.filter((d) => d.status === 'online').length,
    offline: devices.filter((d) => d.status === 'offline').length,
    fault: devices.filter((d) => d.status === 'fault').length,
    alerts: todayAlerts,
  }), [devices, total, todayAlerts]);

  const toggleDeviceType = (type: DeviceType) => {
    setActiveTypes(prev =>
      prev.includes(type)
        ? prev.filter(t => t !== type)
        : [...prev, type]
    );
  };

  const deviceTypeNames: Record<DeviceType, string> = {
    valve: '电磁阀',
    sprinkler: '喷头',
    flow_sensor: '流量传感器',
    pressure_sensor: '压力传感器',
    moisture_sensor: '湿度传感器',
  };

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
          {DEVICE_TYPES.filter(t => t.key !== '').map((type) => {
            const Icon = type.icon;
            const active = activeTypes.includes(type.key as DeviceType);
            return (
              <button
                key={type.key || 'all'}
                onClick={() => toggleDeviceType(type.key as DeviceType)}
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
          <div className="col-span-3">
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
              onChange={(e) => { setDistrictFilter(e.target.value); setGreenlandFilter(''); }}
              className="select-field text-sm"
            >
              <option value="">全部</option>
              {districts.map((d) => (
                <option key={d.id} value={d.id}>{d.name}</option>
              ))}
            </select>
          </div>
          <div className="col-span-2">
            <label className="block text-xs text-slate-400 mb-1.5">所属绿地</label>
            <select
              value={greenlandFilter}
              onChange={(e) => setGreenlandFilter(e.target.value)}
              className="select-field text-sm"
            >
              <option value="">全部</option>
              {greenlands
                .filter(g => !districtFilter || g.districtId === Number(districtFilter))
                .map((g) => (
                  <option key={g.id} value={g.id}>{g.name}</option>
                ))}
            </select>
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
                <th className="table-cell text-left text-xs font-medium text-slate-400 uppercase tracking-wider">故障率</th>
                <th className="table-cell text-left text-xs font-medium text-slate-400 uppercase tracking-wider">操作</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={9} className="py-16 text-center text-slate-500">
                    <div className="w-10 h-10 mx-auto mb-3 border-4 border-slate-600 border-t-violet-500 rounded-full animate-spin" />
                    <p>加载中...</p>
                  </td>
                </tr>
              ) : devices.length === 0 ? (
                <tr>
                  <td colSpan={9}>
                    <div className="py-16 text-center text-slate-500">
                      <Cpu className="w-12 h-12 mx-auto mb-3 opacity-30" />
                      <p>暂无匹配的设备数据</p>
                    </div>
                  </td>
                </tr>
              ) : (
                devices.map((d, idx) => {
                  const gl = greenlands.find((g) => g.id === d.greenlandId);
                  const typeConf = DEVICE_TYPE_ICONS[d.type];
                  const Icon = typeConf.icon;
                  const trendData: number[] = [];
                  return (
                    <tr
                      key={d.id}
                      className={cn(
                        'table-row cursor-pointer group',
                        d.status === 'fault' && 'bg-red-500/5'
                      )}
                      onClick={() => setSelectedDeviceId(d.id)}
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
                          {deviceTypeNames[d.type]}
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
                          {Math.round((d.faultRate || 0) * 100)}%
                        </span>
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

      <DeviceDetailDrawer deviceId={selectedDeviceId} onClose={() => setSelectedDeviceId(null)} />
    </div>
  );
}
