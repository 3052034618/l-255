import { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import ReactECharts from 'echarts-for-react';
import {
  RefreshCw,
  TrendingUp,
  TrendingDown,
  AlertTriangle,
  CheckCircle2,
  Clock,
  ArrowUpRight,
  ArrowDownRight,
  Leaf,
  Activity,
  Thermometer,
  Droplets,
  Shield,
  CircleDot,
  Circle,
  type LucideIcon,
} from 'lucide-react';
import { useCountUp } from '@/hooks/useCountUp';
import { dashboardData, districts, greenlands, workOrders, users, type DashboardData } from '@/data/mockData';
import { cn } from '@/lib/utils';

type GradientColors = 'green' | 'cyan' | 'orange' | 'blue';

interface StatCardProps {
  title: string;
  value: number;
  unit?: string;
  icon: LucideIcon;
  gradient: GradientColors;
  miniChart?: React.ReactNode;
  trend?: number;
  decimals?: number;
}

const gradientConfigs: Record<GradientColors, { from: string; via: string; to: string; text: string; border: string; bg: string }> = {
  green: { from: 'from-emerald-900/40', via: 'via-forest-800/30', to: 'to-forest-700/20', text: 'text-emerald-400', border: 'border-emerald-500/30', bg: 'bg-emerald-500/10' },
  cyan: { from: 'from-teal-900/40', via: 'via-cyan-800/30', to: 'to-forest-700/20', text: 'text-cyan-400', border: 'border-cyan-500/30', bg: 'bg-cyan-500/10' },
  orange: { from: 'from-orange-900/40', via: 'via-amber-800/30', to: 'to-yellow-700/20', text: 'text-amber-400', border: 'border-amber-500/30', bg: 'bg-amber-500/10' },
  blue: { from: 'from-blue-900/40', via: 'via-indigo-800/30', to: 'to-cyan-700/20', text: 'text-blue-400', border: 'border-blue-500/30', bg: 'bg-blue-500/10' },
};

function StatCard({ title, value, unit = '', icon: Icon, gradient, miniChart, trend, decimals = 0 }: StatCardProps) {
  const conf = gradientConfigs[gradient];
  const { formatted } = useCountUp(value, { decimals, suffix: unit });

  return (
    <div className={cn(
      'relative overflow-hidden rounded-2xl border backdrop-blur-md p-5 shadow-xl transition-all duration-500 hover:shadow-2xl hover:scale-[1.01]',
      'bg-gradient-to-br', conf.from, conf.via, conf.to, conf.border
    )}>
      <div className="absolute top-0 left-0 right-0 h-0.5 bg-gradient-to-r from-transparent via-current to-transparent opacity-40" />
      <div className="relative z-10 flex items-start justify-between mb-4">
        <div>
          <p className="text-slate-400 text-sm font-medium tracking-wide">{title}</p>
        </div>
        <div className={cn('p-2.5 rounded-xl', conf.bg)}>
          <Icon className={cn('w-5 h-5', conf.text)} />
        </div>
      </div>
      <div className="relative z-10 flex items-end justify-between">
        <div>
          <p className={cn('text-4xl font-bold tracking-tight font-serif-sc', conf.text)}>
            {formatted}
          </p>
          {trend !== undefined && (
            <div className={cn(
              'flex items-center gap-1 mt-2 text-xs font-medium',
              trend >= 0 ? 'text-emerald-400' : 'text-red-400'
            )}>
              {trend >= 0 ? <ArrowUpRight className="w-3 h-3" /> : <ArrowDownRight className="w-3 h-3" />}
              <span>{Math.abs(trend)}% 较昨日</span>
            </div>
          )}
        </div>
        {miniChart}
      </div>
    </div>
  );
}

function MiniLineChart({ data, color = '#10b981' }: { data: number[]; color?: string }) {
  const max = Math.max(...data);
  const min = Math.min(...data);
  const range = max - min || 1;
  const points = data.map((v, i) => {
    const x = (i / (data.length - 1)) * 100;
    const y = 100 - ((v - min) / range) * 80 - 10;
    return `${x},${y}`;
  }).join(' ');

  const areaPoints = `0,100 ${points} 100,100`;

  return (
    <svg viewBox="0 0 100 100" className="w-24 h-14" preserveAspectRatio="none">
      <defs>
        <linearGradient id={`mg-${color}`} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor={color} stopOpacity="0.4" />
          <stop offset="100%" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>
      <polygon points={areaPoints} fill={`url(#mg-${color})`} />
      <polyline points={points} fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function MiniBarChart({ data, color = '#22d3ee' }: { data: number[]; color?: string }) {
  const max = Math.max(...data);
  return (
    <svg viewBox="0 0 100 100" className="w-24 h-14" preserveAspectRatio="none">
      {data.map((v, i) => {
        const h = (v / max) * 80;
        const x = (i / data.length) * 100 + 5;
        return (
          <rect
            key={i}
            x={x}
            y={100 - h - 10}
            width={100 / data.length - 6}
            height={h}
            rx="2"
            fill={color}
            opacity="0.85"
          />
        );
      })}
    </svg>
  );
}

function MiniRingChart({ value, color = '#3b82f6' }: { value: number; color?: string }) {
  const r = 38;
  const c = 2 * Math.PI * r;
  const offset = c * (1 - value / 100);
  return (
    <svg viewBox="0 0 100 100" className="w-16 h-16 -rotate-90">
      <circle cx="50" cy="50" r={r} fill="none" stroke="#334155" strokeWidth="8" />
      <circle
        cx="50" cy="50" r={r} fill="none" stroke={color} strokeWidth="8"
        strokeDasharray={c} strokeDashoffset={offset} strokeLinecap="round"
        style={{ transition: 'stroke-dashoffset 0.8s ease-out' }}
      />
    </svg>
  );
}

function TrendArrows({ value }: { value: number }) {
  return (
    <div className="flex flex-col items-end gap-0.5 w-12">
      <div className={cn('flex items-center gap-0.5', value >= 0 ? 'text-emerald-400' : 'text-red-400')}>
        {value >= 0 ? <TrendingUp className="w-4 h-4" /> : <TrendingDown className="w-4 h-4" />}
        <span className="text-sm font-bold">{Math.abs(value)}</span>
      </div>
      <span className="text-[10px] text-slate-500">{value >= 0 ? '上升' : '下降'}</span>
    </div>
  );
}

interface DistrictHealth {
  id: number;
  name: string;
  avgHealth: number;
  greenlandCount: number;
  worstGreenland: string;
}

const districtPaths: Record<number, string> = {
  1: 'M 50,25 L 90,20 L 100,55 L 75,75 L 45,65 Z',
  2: 'M 10,20 L 50,25 L 45,65 L 15,70 L 5,45 Z',
  3: 'M 90,20 L 160,15 L 175,50 L 160,80 L 100,55 Z',
  4: 'M 5,75 L 45,70 L 55,115 L 35,155 L 10,130 Z',
  5: 'M 45,75 L 100,80 L 110,130 L 70,160 L 35,155 Z',
  6: 'M 100,80 L 160,75 L 180,120 L 160,165 L 110,130 Z',
};

function getHealthColor(h: number): string {
  if (h < 50) return '#ef4444';
  if (h < 70) return '#f97316';
  if (h < 85) return '#eab308';
  return '#22c55e';
}

export default function Dashboard() {
  const [data, setData] = useState<DashboardData>(dashboardData);
  const [lastUpdate, setLastUpdate] = useState<string>(new Date().toLocaleTimeString('zh-CN'));
  const [refreshing, setRefreshing] = useState(false);
  const [hoveredDistrict, setHoveredDistrict] = useState<number | null>(null);
  const [tooltipPos, setTooltipPos] = useState({ x: 0, y: 0 });
  const [selectedDistrict, setSelectedDistrict] = useState<number | null>(null);

  const jitter = useCallback(() => (Math.random() - 0.5) * 6, []);

  const refreshData = useCallback(() => {
    setRefreshing(true);
    setTimeout(() => {
      setData(prev => ({
        ...prev,
        overview: {
          ...prev.overview,
          completionRate: Math.min(99.9, Math.max(50, prev.overview.completionRate + jitter())),
          avgHealthIndex: Math.min(99, Math.max(65, prev.overview.avgHealthIndex + jitter() * 0.5)),
          alertCount: Math.max(0, Math.round(prev.overview.alertCount + jitter() * 0.3)),
          deviceOnlineRate: Math.min(99.9, Math.max(80, prev.overview.deviceOnlineRate + jitter() * 0.3)),
        },
        lastUpdate: new Date().toISOString(),
      }));
      setLastUpdate(new Date().toLocaleTimeString('zh-CN'));
      setRefreshing(false);
    }, 400);
  }, [jitter]);

  useEffect(() => {
    const timer = setInterval(refreshData, 10000);
    return () => clearInterval(timer);
  }, [refreshData]);

  const districtHealthData = useMemo<DistrictHealth[]>(() => {
    return districts.map(d => {
      const gs = greenlands.filter(g => g.districtId === d.id);
      const avg = gs.reduce((s, g) => s + g.healthIndex, 0) / gs.length;
      const worst = gs.reduce((a, b) => a.healthIndex < b.healthIndex ? a : b);
      return {
        id: d.id,
        name: d.name,
        avgHealth: avg + jitter() * 0.3,
        greenlandCount: gs.length,
        worstGreenland: worst.name,
      };
    });
  }, [jitter]);

  const pestRankingFull = useMemo(() => {
    const base = data.pestRanking.slice(0, 6);
    const extraNames = ['介壳虫', '红蜘蛛', '叶斑病', '锈病'];
    for (let i = base.length; i < 10; i++) {
      base.push({
        name: extraNames[i - base.length] || `病虫害${i + 1}`,
        count: Math.max(1, Math.round(12 - i + Math.random() * 5)),
        trend: Math.round((Math.random() - 0.5) * 10),
        severity: ['light', 'medium', 'severe'][i % 3],
      });
    }
    return base.sort((a, b) => b.count - a.count).map((p, i) => ({ ...p, rank: i + 1 }));
  }, [data.pestRanking]);

  const maxPestCount = pestRankingFull[0]?.count || 1;

  const statusConfig: Record<string, { bg: string; color: string; label: string }> = {
    pending_identify: { bg: 'bg-red-500/20 border-red-500/40', color: 'text-red-400', label: '待识别' },
    identified: { bg: 'bg-orange-500/20 border-orange-500/40', color: 'text-orange-400', label: '已识别' },
    pending_approval: { bg: 'bg-amber-500/20 border-amber-500/40', color: 'text-amber-400', label: '待审批' },
    in_treatment: { bg: 'bg-blue-500/20 border-blue-500/40', color: 'text-blue-400', label: '处置中' },
    pending_recheck: { bg: 'bg-purple-500/20 border-purple-500/40', color: 'text-purple-400', label: '待复核' },
    closed: { bg: 'bg-emerald-500/20 border-emerald-500/40', color: 'text-emerald-400', label: '已关闭' },
  };

  const today = new Date('2026-06-16').toDateString();
  const todayWorkOrders = useMemo(() => {
    return workOrders.filter(w => {
      const d = new Date(w.planTime).toDateString();
      return d === today;
    }).slice(0, 24);
  }, []);

  const workOrderByStatus = useMemo(() => {
    const groups: Record<string, typeof workOrders> = {
      pending: [], in_progress: [], completed: [], escalated: [],
    };
    todayWorkOrders.forEach(w => {
      if (w.status === 'pending') groups.pending.push(w);
      else if (w.status === 'in_progress') groups.in_progress.push(w);
      else if (w.status === 'completed' || w.status === 'closed') groups.completed.push(w);
      else if (w.status === 'escalated') groups.escalated.push(w);
    });
    return groups;
  }, [todayWorkOrders]);

  const workOrderTypeNames: Record<string, string> = {
    water: '浇水', fertilize: '施肥', prune: '修剪', pest_control: '防虫',
  };

  const priorityColors: Record<string, string> = {
    low: 'bg-slate-500/30 text-slate-300 border-slate-500/40',
    medium: 'bg-blue-500/20 text-blue-400 border-blue-500/40',
    high: 'bg-amber-500/20 text-amber-400 border-amber-500/40',
    urgent: 'bg-red-500/20 text-red-400 border-red-500/40',
  };

  const progressChartOption = useMemo(() => ({
    backgroundColor: 'transparent',
    tooltip: {
      trigger: 'axis',
      backgroundColor: 'rgba(15,23,42,0.95)',
      borderColor: '#334155',
      textStyle: { color: '#e2e8f0' },
    },
    grid: { left: 40, right: 20, top: 30, bottom: 35 },
    legend: {
      data: ['计划任务', '已完成'],
      textStyle: { color: '#94a3b8', fontSize: 12 },
      top: 0, right: 0,
      itemWidth: 12, itemHeight: 8,
    },
    xAxis: {
      type: 'category',
      data: data.progressByArea.map(p => p.areaName),
      axisLine: { lineStyle: { color: '#334155' } },
      axisLabel: { color: '#94a3b8', fontSize: 11 },
      axisTick: { show: false },
    },
    yAxis: {
      type: 'value',
      axisLine: { show: false },
      axisLabel: { color: '#64748b', fontSize: 11 },
      splitLine: { lineStyle: { color: 'rgba(51,65,85,0.5)' } },
    },
    series: [
      {
        name: '计划任务',
        type: 'bar',
        data: data.progressByArea.map(p => p.planned),
        itemStyle: {
          color: {
            type: 'linear', x: 0, y: 0, x2: 0, y2: 1,
            colorStops: [
              { offset: 0, color: '#64748b' },
              { offset: 1, color: '#334155' },
            ],
          },
          borderRadius: [4, 4, 0, 0],
        },
        barWidth: 18,
      },
      {
        name: '已完成',
        type: 'bar',
        data: data.progressByArea.map(p => ({
          value: p.completed,
          label: {
            show: true,
            position: 'top',
            formatter: `${p.rate}%`,
            color: '#4ade80',
            fontSize: 11,
            fontWeight: 600,
          },
        })),
        itemStyle: {
          color: {
            type: 'linear', x: 0, y: 0, x2: 0, y2: 1,
            colorStops: [
              { offset: 0, color: '#34d399' },
              { offset: 1, color: '#059669' },
            ],
          },
          borderRadius: [4, 4, 0, 0],
        },
        barWidth: 18,
      },
    ],
  }), [data.progressByArea]);

  const devicePieOption = useMemo(() => {
    const entries = Object.entries(data.deviceStats.faultRateByType);
    return {
      backgroundColor: 'transparent',
      tooltip: {
        trigger: 'item',
        backgroundColor: 'rgba(15,23,42,0.95)',
        borderColor: '#334155',
        textStyle: { color: '#e2e8f0' },
        formatter: '{b}: {c}% ({d}%)',
      },
      legend: {
        orient: 'horizontal',
        bottom: 0,
        textStyle: { color: '#94a3b8', fontSize: 11 },
        itemWidth: 10, itemHeight: 10,
      },
      series: [
        {
          type: 'pie',
          radius: ['42%', '68%'],
          center: ['50%', '42%'],
          avoidLabelOverlap: true,
          itemStyle: {
            borderRadius: 6,
            borderColor: '#0f172a',
            borderWidth: 2,
          },
          label: { show: false },
          emphasis: {
            label: { show: true, fontSize: 14, fontWeight: 600, color: '#e2e8f0' },
            itemStyle: {
              shadowBlur: 20,
              shadowOffsetX: 0,
              shadowColor: 'rgba(0,0,0,0.5)',
            },
          },
          data: entries.map(([name, value], i) => ({
            name,
            value,
            itemStyle: {
              color: ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6'][i],
            },
          })),
        },
      ],
    };
  }, [data.deviceStats.faultRateByType]);

  const sensorLineOption = useMemo(() => ({
    backgroundColor: 'transparent',
    tooltip: {
      trigger: 'axis',
      backgroundColor: 'rgba(15,23,42,0.95)',
      borderColor: '#334155',
      textStyle: { color: '#e2e8f0' },
    },
    legend: {
      data: ['流量(L/min)', '压力(MPa)'],
      textStyle: { color: '#94a3b8', fontSize: 12 },
      top: 0, right: 10,
      itemWidth: 14, itemHeight: 8,
    },
    grid: { left: 45, right: 50, top: 40, bottom: 30 },
    xAxis: {
      type: 'category',
      data: data.deviceStats.realtimeReadings.map(r => r.time),
      boundaryGap: false,
      axisLine: { lineStyle: { color: '#334155' } },
      axisLabel: { color: '#64748b', fontSize: 10, interval: 2 },
      axisTick: { show: false },
    },
    yAxis: [
      {
        type: 'value',
        name: 'L/min',
        nameTextStyle: { color: '#64748b', fontSize: 10 },
        axisLine: { show: false },
        axisLabel: { color: '#64748b', fontSize: 10 },
        splitLine: { lineStyle: { color: 'rgba(51,65,85,0.5)' } },
      },
      {
        type: 'value',
        name: 'MPa',
        nameTextStyle: { color: '#64748b', fontSize: 10 },
        axisLine: { show: false },
        axisLabel: { color: '#64748b', fontSize: 10 },
        splitLine: { show: false },
      },
    ],
    series: [
      {
        name: '流量(L/min)',
        type: 'line',
        smooth: true,
        symbol: (val: number, params: { dataIndex: number }) => {
          const reading = data.deviceStats.realtimeReadings[params.dataIndex];
          return reading.flow > 22 || reading.flow < 8 ? 'circle' : 'none';
        },
        symbolSize: 10,
        data: data.deviceStats.realtimeReadings.map((r, i) => ({
          value: r.flow,
          itemStyle: (r.flow > 22 || r.flow < 8) ? {
            color: '#ef4444',
            borderColor: '#fca5a5',
            borderWidth: 2,
          } : undefined,
        })),
        lineStyle: { color: '#38bdf8', width: 3 },
        areaStyle: {
          color: {
            type: 'linear', x: 0, y: 0, x2: 0, y2: 1,
            colorStops: [
              { offset: 0, color: 'rgba(56,189,248,0.3)' },
              { offset: 1, color: 'rgba(56,189,248,0)' },
            ],
          },
        },
        markLine: {
          silent: true,
          symbol: 'none',
          lineStyle: { color: '#ef4444', type: 'dashed', width: 1.5 },
          data: [{ yAxis: 22 }, { yAxis: 8 }],
        },
      },
      {
        name: '压力(MPa)',
        type: 'line',
        yAxisIndex: 1,
        smooth: true,
        symbol: 'none',
        data: data.deviceStats.realtimeReadings.map(r => r.pressure),
        lineStyle: { color: '#34d399', width: 3 },
        areaStyle: {
          color: {
            type: 'linear', x: 0, y: 0, x2: 0, y2: 1,
            colorStops: [
              { offset: 0, color: 'rgba(52,211,153,0.25)' },
              { offset: 1, color: 'rgba(52,211,153,0)' },
            ],
          },
        },
        markLine: {
          silent: true,
          symbol: 'none',
          lineStyle: { color: '#ef4444', type: 'dashed', width: 1.5 },
          data: [{ yAxis: 0.5 }, { yAxis: 0.2 }],
        },
      },
    ],
  }), [data.deviceStats.realtimeReadings]);

  const boardColumns = [
    { key: 'pending', label: '待处理', icon: Clock, color: 'from-amber-500 to-orange-500', border: 'border-amber-500/30', badge: 'bg-amber-500/20 text-amber-400' },
    { key: 'in_progress', label: '进行中', icon: Activity, color: 'from-blue-500 to-indigo-500', border: 'border-blue-500/30', badge: 'bg-blue-500/20 text-blue-400' },
    { key: 'completed', label: '已完成', icon: CheckCircle2, color: 'from-emerald-500 to-green-500', border: 'border-emerald-500/30', badge: 'bg-emerald-500/20 text-emerald-400' },
    { key: 'escalated', label: '已升级', icon: AlertTriangle, color: 'from-red-500 to-rose-500', border: 'border-red-500/30', badge: 'bg-red-500/20 text-red-400' },
  ] as const;

  return (
    <div className="min-h-screen bg-[#0a0f1c] bg-grid">
      <div className="absolute inset-0 bg-gradient-to-b from-forest-950/20 via-transparent to-transparent pointer-events-none" />

      <div className="relative p-4 max-w-[1920px] mx-auto">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h1 className="text-2xl font-bold gradient-text font-serif-sc">城市园林绿化智慧养护指挥中心</h1>
            <p className="text-slate-500 text-sm mt-1">实时监测 · 智能调度 · 数据驱动决策</p>
          </div>
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2 px-4 py-2 bg-slate-800/60 backdrop-blur-sm rounded-xl border border-slate-700/50">
              <CircleDot className="w-4 h-4 text-emerald-400 animate-pulse" />
              <span className="text-xs text-slate-400">数据更新于</span>
              <span className="text-sm font-mono text-slate-200">{lastUpdate}</span>
            </div>
            <button
              onClick={refreshData}
              disabled={refreshing}
              className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-forest-600 to-emerald-600 text-white rounded-xl font-medium transition-all duration-300 hover:shadow-lg hover:shadow-forest-500/30 active:scale-[0.98] disabled:opacity-60"
            >
              <RefreshCw className={cn('w-4 h-4', refreshing && 'animate-spin')} />
              <span className="text-sm">刷新数据</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-4 gap-4 mb-4">
          <StatCard
            title="养护完成率"
            value={data.overview.completionRate}
            unit="%"
            icon={CheckCircle2}
            gradient="green"
            trend={2.1}
            decimals={1}
            miniChart={<MiniLineChart data={[62, 65, 68, 70, 72, 75, data.overview.completionRate]} color="#10b981" />}
          />
          <StatCard
            title="植物健康指数"
            value={data.overview.avgHealthIndex}
            icon={Leaf}
            gradient="cyan"
            trend={0.8}
            decimals={1}
            miniChart={<MiniBarChart data={[12, 8, 15, 10, 18, 14, 9]} color="#22d3ee" />}
          />
          <StatCard
            title="当月告警数"
            value={data.overview.alertCount}
            unit="个"
            icon={AlertTriangle}
            gradient="orange"
            trend={-3}
            miniChart={<TrendArrows value={5} />}
          />
          <StatCard
            title="设备在线率"
            value={data.overview.deviceOnlineRate}
            unit="%"
            icon={Shield}
            gradient="blue"
            trend={1.2}
            decimals={1}
            miniChart={<MiniRingChart value={data.overview.deviceOnlineRate} color="#3b82f6" />}
          />
        </div>

        <div className="grid grid-cols-12 gap-4">
          <div className="col-span-7 glass-card p-0 overflow-hidden animate-fade-in">
            <div className="panel-header">
              <h2 className="panel-title">
                <Leaf className="w-4 h-4 text-forest-400" />
                植物健康热力图
              </h2>
              <div className="flex items-center gap-4">
                <div className="flex items-center gap-2 text-xs text-slate-400">
                  <span className="flex items-center gap-1"><span className="w-3 h-3 rounded bg-red-500" /> {`<50`}</span>
                  <span className="flex items-center gap-1"><span className="w-3 h-3 rounded bg-orange-500" /> 50-70</span>
                  <span className="flex items-center gap-1"><span className="w-3 h-3 rounded bg-yellow-500" /> 70-85</span>
                  <span className="flex items-center gap-1"><span className="w-3 h-3 rounded bg-emerald-500" /> 85+</span>
                </div>
                {selectedDistrict && (
                  <button
                    onClick={() => setSelectedDistrict(null)}
                    className="text-xs px-2 py-1 rounded bg-slate-700/50 text-slate-300 hover:bg-slate-700"
                  >
                    清除筛选
                  </button>
                )}
              </div>
            </div>
            <div className="relative p-5" style={{ minHeight: 340 }}>
              <svg viewBox="0 0 185 175" className="w-full h-[300px]">
                <defs>
                  <filter id="glow">
                    <feGaussianBlur stdDeviation="2" result="coloredBlur" />
                    <feMerge>
                      <feMergeNode in="coloredBlur" />
                      <feMergeNode in="SourceGraphic" />
                    </feMerge>
                  </filter>
                </defs>
                {districtHealthData.map((d) => {
                  const color = getHealthColor(d.avgHealth);
                  const isHovered = hoveredDistrict === d.id;
                  const isSelected = selectedDistrict === d.id;
                  return (
                    <path
                      key={d.id}
                      d={districtPaths[d.id]}
                      fill={color}
                      fillOpacity={isHovered || isSelected ? 0.9 : 0.65}
                      stroke={isSelected ? '#fbbf24' : isHovered ? '#ffffff' : '#0f172a'}
                      strokeWidth={isSelected ? 3 : isHovered ? 2 : 1.5}
                      style={{
                        transition: 'all 0.6s ease-out',
                        filter: isHovered ? 'url(#glow)' : undefined,
                        cursor: 'pointer',
                      }}
                      onMouseEnter={(e) => {
                        setHoveredDistrict(d.id);
                        const rect = (e.currentTarget.ownerSVGElement as SVGSVGElement).getBoundingClientRect();
                        setTooltipPos({ x: e.clientX - rect.left, y: e.clientY - rect.top });
                      }}
                      onMouseLeave={() => setHoveredDistrict(null)}
                      onClick={() => setSelectedDistrict(isSelected ? null : d.id)}
                    />
                  );
                })}
                {districtHealthData.map((d) => {
                  const path = districtPaths[d.id];
                  const coords = path
                    .replace(/[MLZ]/g, '')
                    .trim()
                    .split(/[\s,]+/)
                    .filter(Boolean)
                    .map(Number);
                  let cx = 0, cy = 0, n = 0;
                  for (let i = 0; i < coords.length; i += 2) {
                    cx += coords[i]; cy += coords[i + 1]; n++;
                  }
                  cx /= n; cy /= n;
                  return (
                    <text
                      key={`l-${d.id}`}
                      x={cx}
                      y={cy}
                      textAnchor="middle"
                      dominantBaseline="middle"
                      fill="#f8fafc"
                      fontSize="7"
                      fontWeight="600"
                      style={{ pointerEvents: 'none', textShadow: '0 1px 2px rgba(0,0,0,0.8)' }}
                    >
                      {d.name}
                      <tspan x={cx} dy="9" fontSize="6" opacity="0.9">{d.avgHealth.toFixed(0)}</tspan>
                    </text>
                  );
                })}
              </svg>

              {hoveredDistrict && (() => {
                const d = districtHealthData.find(x => x.id === hoveredDistrict)!;
                return (
                  <div
                    className="absolute z-20 pointer-events-none bg-slate-900/95 backdrop-blur-md border border-slate-700 rounded-xl shadow-2xl p-4 w-60 animate-fade-in"
                    style={{
                      left: Math.min(tooltipPos.x + 15, 520),
                      top: Math.max(tooltipPos.y - 60, 10),
                    }}
                  >
                    <div className="flex items-center gap-2 mb-3">
                      <span
                        className="w-3 h-3 rounded-full"
                        style={{ backgroundColor: getHealthColor(d.avgHealth) }}
                      />
                      <h3 className="font-bold text-slate-100">{d.name}</h3>
                    </div>
                    <div className="space-y-2 text-sm">
                      <div className="flex justify-between text-slate-400">
                        <span>绿地数量</span>
                        <span className="text-slate-200 font-medium">{d.greenlandCount} 块</span>
                      </div>
                      <div className="flex justify-between text-slate-400">
                        <span>平均健康度</span>
                        <span className={cn(
                          'font-bold',
                          d.avgHealth < 50 ? 'text-red-400' : d.avgHealth < 70 ? 'text-orange-400' : d.avgHealth < 85 ? 'text-yellow-400' : 'text-emerald-400'
                        )}>
                          {d.avgHealth.toFixed(1)}
                        </span>
                      </div>
                      <div className="flex justify-between text-slate-400">
                        <span>最差绿地</span>
                        <span className="text-red-400 text-xs line-clamp-1 max-w-[120px]">{d.worstGreenland}</span>
                      </div>
                    </div>
                  </div>
                );
              })()}
            </div>
          </div>

          <div className="col-span-5 glass-card p-0 overflow-hidden animate-fade-in" style={{ animationDelay: '0.05s' }}>
            <div className="panel-header">
              <h2 className="panel-title">
                <TrendingUp className="w-4 h-4 text-emerald-400" />
                养护进度对比
              </h2>
            </div>
            <div className="p-4 pt-2" style={{ height: 340 }}>
              <ReactECharts
                option={progressChartOption}
                style={{ height: '100%', width: '100%' }}
                opts={{ renderer: 'canvas' }}
              />
            </div>
          </div>

          <div className="col-span-7 glass-card p-0 overflow-hidden animate-fade-in" style={{ animationDelay: '0.1s' }}>
            <div className="panel-header">
              <h2 className="panel-title">
                <AlertTriangle className="w-4 h-4 text-amber-400" />
                病虫害告警 TOP 10
              </h2>
              <span className="text-xs text-slate-500">本月累计</span>
            </div>
            <div className="p-4 overflow-auto scrollbar-thin" style={{ maxHeight: 340 }}>
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-slate-500 text-xs">
                    <th className="text-left py-2 px-2 w-10">排名</th>
                    <th className="text-left py-2 px-2">病虫害名称</th>
                    <th className="text-right py-2 px-2 w-16">数量</th>
                    <th className="text-center py-2 px-2 w-14">趋势</th>
                    <th className="text-left py-2 px-2">占比</th>
                    <th className="text-center py-2 px-2 w-20">状态</th>
                  </tr>
                </thead>
                <tbody>
                  {pestRankingFull.map((pest, idx) => {
                    const rowBg = idx === 0 ? 'bg-gradient-to-r from-amber-500/10 to-transparent border-l-2 border-amber-400'
                      : idx === 1 ? 'bg-gradient-to-r from-slate-400/10 to-transparent border-l-2 border-slate-300'
                      : idx === 2 ? 'bg-gradient-to-r from-amber-700/10 to-transparent border-l-2 border-amber-700'
                      : 'hover:bg-slate-800/40 border-l-2 border-transparent';
                    const rankIcon = idx === 0 ? '🥇' : idx === 1 ? '🥈' : idx === 2 ? '🥉' : `${idx + 1}`;
                    const statusKeys = Object.keys(statusConfig);
                    const statusKey = statusKeys[idx % statusKeys.length] as keyof typeof statusConfig;
                    const st = statusConfig[statusKey];
                    const pct = (pest.count / maxPestCount) * 100;

                    return (
                      <tr key={`${pest.name}-${idx}`} className={cn('table-row', rowBg)}>
                        <td className="table-cell px-2 py-2.5 font-bold text-center w-10">
                          <span className={cn('text-base', idx < 3 ? '' : 'text-slate-500 font-normal')}>{rankIcon}</span>
                        </td>
                        <td className="table-cell px-2 py-2.5 font-medium text-slate-200">{pest.name}</td>
                        <td className="table-cell px-2 py-2.5 text-right font-mono font-bold text-slate-100 w-16">{pest.count}</td>
                        <td className="table-cell px-2 py-2.5 text-center w-14">
                          <span className={cn(
                            'inline-flex items-center gap-0.5 text-xs font-bold',
                            pest.trend >= 0 ? 'text-red-400' : 'text-emerald-400'
                          )}>
                            {pest.trend >= 0 ? <ArrowUpRight className="w-3 h-3" /> : <ArrowDownRight className="w-3 h-3" />}
                            {Math.abs(pest.trend)}
                          </span>
                        </td>
                        <td className="table-cell px-2 py-2.5">
                          <div className="flex items-center gap-2">
                            <div className="flex-1 h-2 bg-slate-700/60 rounded-full overflow-hidden min-w-[80px]">
                              <div
                                className="h-full rounded-full transition-all duration-1000 ease-out"
                                style={{
                                  width: `${pct}%`,
                                  background: `linear-gradient(90deg, ${idx < 3 ? '#f97316' : '#3b82f6'}, ${idx < 3 ? '#ef4444' : '#22d3ee'})`,
                                }}
                              />
                            </div>
                            <span className="text-xs text-slate-400 font-mono w-10 text-right">{pct.toFixed(0)}%</span>
                          </div>
                        </td>
                        <td className="table-cell px-2 py-2.5 text-center w-20">
                          <span className={cn(
                            'inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-[10px] font-medium animate-pulse-slow',
                            st.bg, st.color
                          )}>
                            <Circle className="w-1.5 h-1.5 fill-current" />
                            {st.label}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          <div className="col-span-5 glass-card p-0 overflow-hidden animate-fade-in" style={{ animationDelay: '0.15s' }}>
            <div className="panel-header">
              <h2 className="panel-title">
                <Shield className="w-4 h-4 text-blue-400" />
                设备故障率分析
              </h2>
            </div>
            <div className="p-4">
              <div style={{ height: 200 }}>
                <ReactECharts
                  option={devicePieOption}
                  style={{ height: '100%', width: '100%' }}
                  opts={{ renderer: 'canvas' }}
                />
              </div>
              <div className="mt-2 border-t border-slate-700/50 pt-3">
                <p className="text-xs text-slate-500 mb-2 flex items-center gap-1">
                  <AlertTriangle className="w-3 h-3 text-amber-400" />
                  异常设备列表
                </p>
                <div className="space-y-1.5 max-h-[90px] overflow-auto scrollbar-thin">
                  {data.deviceStats.abnormalList.slice(0, 5).map((dev, i) => (
                    <div key={dev.deviceId} className="flex items-center justify-between py-1.5 px-2 rounded-lg bg-slate-800/40 hover:bg-slate-800/60 transition-colors">
                      <div className="flex items-center gap-2">
                        <span className={cn(
                          'w-2 h-2 rounded-full',
                          dev.status === 'fault' ? 'bg-red-500 animate-pulse' : 'bg-orange-500'
                        )} />
                        <span className="text-xs text-slate-300 truncate max-w-[130px]">{dev.deviceName}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className={cn(
                          'text-[10px] px-1.5 py-0.5 rounded border',
                          dev.status === 'fault'
                            ? 'bg-red-500/15 text-red-400 border-red-500/30'
                            : 'bg-orange-500/15 text-orange-400 border-orange-500/30'
                        )}>
                          {dev.status === 'fault' ? '故障' : '离线'}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          <div className="col-span-7 glass-card p-0 overflow-hidden animate-fade-in" style={{ animationDelay: '0.2s' }}>
            <div className="panel-header">
              <h2 className="panel-title">
                <Thermometer className="w-4 h-4 text-cyan-400" />
                实时传感器数据曲线
              </h2>
              <div className="flex items-center gap-3 text-xs">
                <span className="flex items-center gap-1 text-slate-500">
                  <span className="w-3 h-0.5 bg-red-500" />阈值告警线
                </span>
              </div>
            </div>
            <div className="p-4 pt-2" style={{ height: 300 }}>
              <ReactECharts
                option={sensorLineOption}
                style={{ height: '100%', width: '100%' }}
                opts={{ renderer: 'canvas' }}
              />
            </div>
          </div>

          <div className="col-span-5 glass-card p-0 overflow-hidden animate-fade-in" style={{ animationDelay: '0.25s' }}>
            <div className="panel-header">
              <h2 className="panel-title">
                <Droplets className="w-4 h-4 text-forest-400" />
                今日工单流转看板
              </h2>
            </div>
            <div className="grid grid-cols-4 gap-2 p-3" style={{ height: 300 }}>
              {boardColumns.map((col) => {
                const items = workOrderByStatus[col.key as keyof typeof workOrderByStatus] || [];
                const Icon = col.icon;
                return (
                  <div
                    key={col.key}
                    className={cn('rounded-xl border bg-slate-800/30 flex flex-col overflow-hidden', col.border)}
                  >
                    <div className={cn('px-2 py-2 bg-gradient-to-r', col.color, 'bg-opacity-10')}>
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-1">
                          <Icon className="w-3 h-3 text-white" />
                          <span className="text-[11px] font-bold text-white">{col.label}</span>
                        </div>
                        <span className={cn('text-xs font-bold px-1.5 py-0.5 rounded-md', col.badge)}>
                          {items.length}
                        </span>
                      </div>
                    </div>
                    <div className="flex-1 overflow-y-auto scrollbar-thin p-1.5 space-y-1.5">
                      {items.slice(0, 6).map((wo, i) => {
                        const greenland = greenlands.find(g => g.id === wo.greenlandId);
                        const assignee = users.find(u => u.id === wo.assigneeId);
                        return (
                          <div
                            key={wo.id}
                            className="animate-slide-in bg-slate-800/70 hover:bg-slate-700/80 rounded-lg p-2 border border-slate-700/40 cursor-pointer transition-all duration-200 hover:shadow-md"
                            style={{ animationDelay: `${i * 40}ms` }}
                          >
                            <div className="flex items-start justify-between gap-1 mb-1">
                              <span className="text-[11px] font-medium text-slate-200 line-clamp-1 leading-tight">
                                {greenland?.name.split('').slice(0, 6).join('')}
                              </span>
                              <span className={cn(
                                'text-[9px] px-1 py-0.5 rounded border shrink-0',
                                priorityColors[wo.priority]
                              )}>
                                {wo.priority === 'high' ? '高' : wo.priority === 'medium' ? '中' : '低'}
                              </span>
                            </div>
                            <div className="flex items-center justify-between text-[10px]">
                              <span className="text-forest-400 font-medium">{workOrderTypeNames[wo.type]}</span>
                              <span className="text-slate-500 truncate max-w-[50px]">
                                {assignee?.realName.slice(0, 2)}
                              </span>
                            </div>
                          </div>
                        );
                      })}
                      {items.length === 0 && (
                        <div className="flex flex-col items-center justify-center h-full text-slate-600 py-8">
                          <Circle className="w-5 h-5 mb-1 opacity-40" />
                          <span className="text-[10px]">暂无工单</span>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
