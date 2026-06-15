import { useState, useMemo } from 'react';
import ReactECharts from 'echarts-for-react';
import {
  ChevronLeft,
  ChevronRight,
  Download,
  CheckCircle2,
  Calendar,
  MapPin,
  Users,
  Package,
  FlaskConical,
  Wrench,
  Gift,
  DollarSign,
  TrendingUp,
  AlertTriangle,
  ChevronRight as ArrowMore,
  Building2,
  BarChart3,
  AlertCircle,
  X,
  PanelRightOpen,
  PanelRightClose,
  type LucideIcon,
} from 'lucide-react';
import StatCard, { type StatColorScheme } from '@/components/ui/StatCard';
import DataCard from '@/components/ui/DataCard';
import Badge, { PriorityBadge } from '@/components/ui/Badge';
import { districts, teams, users, workOrders, type User } from '@/data/mockData';
import { cn } from '@/lib/utils';

type CostCategory = 'labor' | 'material' | 'chemical' | 'equipment';

interface CostItem {
  id: number;
  date: string;
  summary: string;
  workOrderId?: number;
  category: CostCategory;
  quantity: number;
  unitPrice: number;
  amount: number;
  handlerId: number;
}

interface TeamCostRank {
  teamId: number;
  teamName: string;
  cost: number;
  budget: number;
}

interface AreaUnitCost {
  areaId: number;
  areaName: string;
  unitCost: number;
  area: number;
}

interface BudgetWarning {
  id: number;
  type: string;
  name: string;
  current: number;
  budget: number;
  level: 'warning' | 'danger';
}

const categoryConfig: Record<CostCategory, { label: string; color: string; bgClass: string; textClass: string; icon: LucideIcon }> = {
  labor: { label: '人工成本', color: '#10b981', bgClass: 'bg-emerald-500/15', textClass: 'text-emerald-400', icon: Users },
  material: { label: '物料成本', color: '#3b82f6', bgClass: 'bg-blue-500/15', textClass: 'text-blue-400', icon: Package },
  chemical: { label: '药剂成本', color: '#f97316', bgClass: 'bg-orange-500/15', textClass: 'text-orange-400', icon: FlaskConical },
  equipment: { label: '设备维护', color: '#a855f7', bgClass: 'bg-purple-500/15', textClass: 'text-purple-400', icon: Wrench },
};

const generateMockCostItems = (monthOffset: number): CostItem[] => {
  const summaries: Record<CostCategory, string[]> = {
    labor: ['养护工人日薪', '加班费', '临时工费用', '主管津贴', '技术员现场费'],
    material: ['复合肥采购', '草坪种子', '有机肥料', '灌溉水管', '绿化耗材'],
    chemical: ['杀虫剂采购', '杀菌剂费用', '除草剂费用', '叶面肥', '植物生长剂'],
    equipment: ['喷灌系统维修', '传感器校准', '割草机保养', '水泵更换', '工具折旧'],
  };
  const items: CostItem[] = [];
  const categories: CostCategory[] = ['labor', 'material', 'chemical', 'equipment'];
  const workerIds = [4, 5, 6, 7, 8];

  const baseDate = new Date('2026-06-16');
  baseDate.setMonth(baseDate.getMonth() + monthOffset);
  const year = baseDate.getFullYear();
  const month = baseDate.getMonth();

  for (let i = 0; i < 24; i++) {
    const category = categories[i % 4];
    const day = (i % 28) + 1;
    const qty = [1, 2, 3, 4, 5, 8, 10, 12, 16, 20][i % 10];
    const price = category === 'labor' ? [150, 200, 280, 350, 500][i % 5]
      : category === 'material' ? [50, 80, 120, 200, 350][i % 5]
      : category === 'chemical' ? [80, 150, 220, 300, 480][i % 5]
      : [200, 500, 800, 1500, 2800][i % 5];

    items.push({
      id: i + 1,
      date: `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`,
      summary: summaries[category][i % summaries[category].length],
      workOrderId: i % 3 === 0 ? (i % 80) + 1 : undefined,
      category,
      quantity: qty,
      unitPrice: price,
      amount: qty * price * (0.8 + (i % 5) * 0.1),
      handlerId: workerIds[i % workerIds.length],
    });
  }
  return items;
};

const monthNames = ['1月', '2月', '3月', '4月', '5月', '6月', '7月', '8月', '9月', '10月', '11月', '12月'];

export default function CostCenter() {
  const [monthOffset, setMonthOffset] = useState(0);
  const [selectedDistrict, setSelectedDistrict] = useState<number | 'all'>('all');
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [confirming, setConfirming] = useState(false);
  const [confirmed, setConfirmed] = useState(false);

  const currentDate = useMemo(() => {
    const d = new Date('2026-06-16');
    d.setMonth(d.getMonth() + monthOffset);
    return d;
  }, [monthOffset]);

  const monthLabel = `${currentDate.getFullYear()}年${monthNames[currentDate.getMonth()]}`;

  const costItems = useMemo(() => generateMockCostItems(monthOffset), [monthOffset]);

  const costSummary = useMemo(() => {
    const sum = { labor: 0, material: 0, chemical: 0, equipment: 0 };
    costItems.forEach(item => {
      sum[item.category] += item.amount;
    });
    return sum;
  }, [costItems]);

  const totalCost = costSummary.labor + costSummary.material + costSummary.chemical + costSummary.equipment;
  const policySubsidy = totalCost * 0.08;
  const payableTotal = totalCost - policySubsidy;

  const pieOption = useMemo(() => ({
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
      right: 10,
      top: 'center',
      textStyle: { color: '#94a3b8', fontSize: 12 },
      itemWidth: 10, itemHeight: 10,
      formatter: (name: string) => {
        const val = name === '人工成本' ? costSummary.labor
          : name === '物料成本' ? costSummary.material
          : name === '药剂成本' ? costSummary.chemical
          : costSummary.equipment;
        return `${name}  ¥${val.toFixed(0)}`;
      },
    },
    title: {
      text: '总成本',
      subtext: `¥${totalCost.toFixed(0)}`,
      left: '32%',
      top: 'center',
      textAlign: 'center',
      textStyle: { color: '#94a3b8', fontSize: 13, fontWeight: 400 },
      subtextStyle: { color: '#f1f5f9', fontSize: 22, fontWeight: 700, fontFamily: '"Noto Serif SC", serif' },
    },
    series: [{
      type: 'pie',
      radius: ['55%', '78%'],
      center: ['32%', '50%'],
      avoidLabelOverlap: true,
      itemStyle: {
        borderRadius: 8,
        borderColor: '#0f172a',
        borderWidth: 3,
      },
      label: { show: false },
      emphasis: {
        label: { show: true, fontSize: 14, fontWeight: 600, color: '#e2e8f0' },
        itemStyle: { shadowBlur: 20, shadowColor: 'rgba(0,0,0,0.5)' },
      },
      data: [
        { value: costSummary.labor, name: '人工成本', itemStyle: { color: '#10b981' } },
        { value: costSummary.material, name: '物料成本', itemStyle: { color: '#3b82f6' } },
        { value: costSummary.chemical, name: '药剂成本', itemStyle: { color: '#f97316' } },
        { value: costSummary.equipment, name: '设备维护', itemStyle: { color: '#a855f7' } },
      ],
    }],
  }), [costSummary, totalCost]);

  const trendOption = useMemo(() => {
    const months: string[] = [];
    const base = new Date('2026-06-16');
    for (let i = 5; i >= 0; i--) {
      const d = new Date(base);
      d.setMonth(d.getMonth() - i + monthOffset);
      months.push(`${d.getMonth() + 1}月`);
    }
    const seed = (v: number) => Math.sin(v * 999) * 0.5 + 0.5;
    const gen = (baseVal: number, idx: number) => Math.round(baseVal * (0.75 + seed(idx + monthOffset * 7) * 0.5));

    return {
      backgroundColor: 'transparent',
      tooltip: {
        trigger: 'axis',
        backgroundColor: 'rgba(15,23,42,0.95)',
        borderColor: '#334155',
        textStyle: { color: '#e2e8f0' },
      },
      legend: {
        data: ['人工成本', '物料成本', '药剂成本', '设备维护'],
        textStyle: { color: '#94a3b8', fontSize: 12 },
        top: 0, right: 10,
        itemWidth: 14, itemHeight: 8,
      },
      grid: { left: 45, right: 20, top: 40, bottom: 30 },
      xAxis: {
        type: 'category',
        data: months,
        axisLine: { lineStyle: { color: '#334155' } },
        axisLabel: { color: '#94a3b8', fontSize: 11 },
        axisTick: { show: false },
      },
      yAxis: {
        type: 'value',
        axisLine: { show: false },
        axisLabel: { color: '#64748b', fontSize: 11, formatter: (v: number) => v >= 10000 ? (v / 10000).toFixed(1) + '万' : v },
        splitLine: { lineStyle: { color: 'rgba(51,65,85,0.5)' } },
      },
      series: [
        { name: '人工成本', type: 'line', smooth: true, symbol: 'circle', symbolSize: 6,
          data: months.map((_, i) => gen(costSummary.labor, i * 4 + 1)),
          lineStyle: { color: '#10b981', width: 3 }, itemStyle: { color: '#10b981' },
          areaStyle: { color: { type: 'linear', x: 0, y: 0, x2: 0, y2: 1, colorStops: [
            { offset: 0, color: 'rgba(16,185,129,0.25)' }, { offset: 1, color: 'rgba(16,185,129,0)' }
          ]}}},
        { name: '物料成本', type: 'line', smooth: true, symbol: 'circle', symbolSize: 6,
          data: months.map((_, i) => gen(costSummary.material, i * 4 + 2)),
          lineStyle: { color: '#3b82f6', width: 3 }, itemStyle: { color: '#3b82f6' },
          areaStyle: { color: { type: 'linear', x: 0, y: 0, x2: 0, y2: 1, colorStops: [
            { offset: 0, color: 'rgba(59,130,246,0.25)' }, { offset: 1, color: 'rgba(59,130,246,0)' }
          ]}}},
        { name: '药剂成本', type: 'line', smooth: true, symbol: 'circle', symbolSize: 6,
          data: months.map((_, i) => gen(costSummary.chemical, i * 4 + 3)),
          lineStyle: { color: '#f97316', width: 3 }, itemStyle: { color: '#f97316' },
          areaStyle: { color: { type: 'linear', x: 0, y: 0, x2: 0, y2: 1, colorStops: [
            { offset: 0, color: 'rgba(249,115,22,0.25)' }, { offset: 1, color: 'rgba(249,115,22,0)' }
          ]}}},
        { name: '设备维护', type: 'line', smooth: true, symbol: 'circle', symbolSize: 6,
          data: months.map((_, i) => gen(costSummary.equipment, i * 4 + 4)),
          lineStyle: { color: '#a855f7', width: 3 }, itemStyle: { color: '#a855f7' },
          areaStyle: { color: { type: 'linear', x: 0, y: 0, x2: 0, y2: 1, colorStops: [
            { offset: 0, color: 'rgba(168,85,247,0.25)' }, { offset: 1, color: 'rgba(168,85,247,0)' }
          ]}}},
      ],
    };
  }, [costSummary, monthOffset]);

  const districtBarOption = useMemo(() => {
    const seed = (v: number) => Math.sin(v * 777) * 0.5 + 0.5;
    const genCat = (dIdx: number, cat: number) => {
      const bases = [costSummary.labor, costSummary.material, costSummary.chemical, costSummary.equipment];
      return Math.round(bases[cat] / 6 * (0.6 + seed(dIdx * 10 + cat + monthOffset * 3) * 0.8));
    };

    return {
      backgroundColor: 'transparent',
      tooltip: {
        trigger: 'axis',
        axisPointer: { type: 'shadow' },
        backgroundColor: 'rgba(15,23,42,0.95)',
        borderColor: '#334155',
        textStyle: { color: '#e2e8f0' },
        formatter: (params: any) => {
          let total = 0;
          let html = `<div style="font-weight:600;margin-bottom:6px">${params[0].axisValue}</div>`;
          params.forEach((p: any) => { total += p.value; html += `<div style="display:flex;justify-content:space-between;gap:16px"><span>${p.marker}${p.seriesName}</span><span style="font-weight:600">¥${p.value.toFixed(0)}</span></div>`; });
          html += `<div style="border-top:1px solid #334155;margin-top:6px;padding-top:6px;display:flex;justify-content:space-between"><span>合计</span><span style="font-weight:700;color:#f8fafc">¥${total.toFixed(0)}</span></div>`;
          return html;
        },
      },
      legend: {
        data: ['人工成本', '物料成本', '药剂成本', '设备维护'],
        textStyle: { color: '#94a3b8', fontSize: 12 },
        top: 0, right: 10,
        itemWidth: 12, itemHeight: 8,
      },
      grid: { left: 50, right: 20, top: 40, bottom: 30 },
      xAxis: {
        type: 'category',
        data: districts.map(d => d.name),
        axisLine: { lineStyle: { color: '#334155' } },
        axisLabel: { color: '#94a3b8', fontSize: 11 },
        axisTick: { show: false },
      },
      yAxis: {
        type: 'value',
        axisLine: { show: false },
        axisLabel: { color: '#64748b', fontSize: 11, formatter: (v: number) => v >= 10000 ? (v / 10000).toFixed(1) + '万' : v },
        splitLine: { lineStyle: { color: 'rgba(51,65,85,0.5)' } },
      },
      series: [
        { name: '人工成本', type: 'bar', stack: 'cost', barWidth: 22,
          data: districts.map((_, i) => genCat(i, 0)),
          itemStyle: { color: '#10b981', borderRadius: [0, 0, 0, 0] } },
        { name: '物料成本', type: 'bar', stack: 'cost',
          data: districts.map((_, i) => genCat(i, 1)),
          itemStyle: { color: '#3b82f6' } },
        { name: '药剂成本', type: 'bar', stack: 'cost',
          data: districts.map((_, i) => genCat(i, 2)),
          itemStyle: { color: '#f97316' } },
        { name: '设备维护', type: 'bar', stack: 'cost',
          data: districts.map((_, i) => genCat(i, 3)),
          itemStyle: { color: '#a855f7', borderRadius: [4, 4, 0, 0] } },
      ],
    };
  }, [districts, costSummary, monthOffset]);

  const teamRanking: TeamCostRank[] = useMemo(() => {
    return teams.map((t, i) => ({
      teamId: t.id,
      teamName: t.name,
      cost: Math.round((8000 + i * 3200) * (0.85 + Math.sin(i + monthOffset) * 0.2)),
      budget: 15000 + i * 2000,
    })).sort((a, b) => b.cost - a.cost);
  }, [teams, monthOffset]);

  const areaUnitCosts: AreaUnitCost[] = useMemo(() => {
    return districts.map((d, i) => ({
      areaId: d.id,
      areaName: d.name,
      unitCost: parseFloat((2.5 + Math.sin(i * 1.5 + monthOffset) * 0.8 + i * 0.15).toFixed(2)),
      area: 120000 + i * 35000,
    }));
  }, [districts, monthOffset]);

  const budgetWarnings: BudgetWarning[] = useMemo(() => ([
    { id: 1, type: '药剂', name: '东城区-杀虫剂超标', current: 8500, budget: 6000, level: 'danger' },
    { id: 2, type: '人工', name: '西城区-加班费预警', current: 12800, budget: 12000, level: 'warning' },
    { id: 3, type: '设备', name: '朝阳区-维修经费', current: 9600, budget: 8000, level: 'warning' },
    { id: 4, type: '物料', name: '海淀区-肥料采购', current: 5400, budget: 5000, level: 'warning' },
    { id: 5, type: '人工', name: '丰台区-临时工费用', current: 7800, budget: 5500, level: 'danger' },
  ]), []);

  const totalAmount = costItems.reduce((s, i) => s + i.amount, 0);
  const totalQty = costItems.reduce((s, i) => s + i.quantity, 0);

  const handleConfirm = () => {
    setConfirming(true);
    setTimeout(() => {
      setConfirming(false);
      setConfirmed(true);
      setTimeout(() => setConfirmed(false), 2500);
    }, 1000);
  };

  return (
    <div className="relative space-y-5 pr-2">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white font-serif-sc">成本结算中心</h1>
          <p className="text-sm text-slate-400 mt-1">多维度成本分析 · 月度结算管理</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setSidebarOpen(!sidebarOpen)}
            className="p-2 rounded-lg bg-slate-800/60 border border-slate-700/50 text-slate-400 hover:text-slate-200 hover:bg-slate-700/60 transition-all"
            title={sidebarOpen ? '收起侧边栏' : '展开侧边栏'}
          >
            {sidebarOpen ? <PanelRightClose className="w-4 h-4" /> : <PanelRightOpen className="w-4 h-4" />}
          </button>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 glass-card px-4 py-3">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1 bg-slate-900/60 rounded-lg border border-slate-700/50 p-1">
            <button
              onClick={() => setMonthOffset(m => m - 1)}
              className="p-1.5 rounded-md text-slate-400 hover:text-forest-400 hover:bg-slate-800 transition-colors"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <div className="flex items-center gap-2 px-3 py-1 min-w-[130px] justify-center">
              <Calendar className="w-4 h-4 text-forest-400" />
              <span className="text-sm font-semibold text-slate-200 font-serif-sc">{monthLabel}</span>
            </div>
            <button
              onClick={() => setMonthOffset(m => m + 1)}
              className="p-1.5 rounded-md text-slate-400 hover:text-forest-400 hover:bg-slate-800 transition-colors"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <div className="flex items-center gap-1 bg-slate-800/60 rounded-lg p-0.5 border border-slate-700/40">
            {[-1, 0, 1].map(o => (
              <button
                key={o}
                onClick={() => setMonthOffset(o)}
                className={cn(
                  'px-3 py-1.5 rounded-md text-xs font-medium transition-all',
                  monthOffset === o
                    ? 'bg-forest-600 text-white shadow-md shadow-forest-500/20'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-700/50'
                )}
              >
                {o === -1 ? '上个月' : o === 0 ? '本月' : '下个月'}
              </button>
            ))}
          </div>

          <div className="relative">
            <MapPin className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <select
              value={selectedDistrict}
              onChange={e => setSelectedDistrict(e.target.value === 'all' ? 'all' : Number(e.target.value))}
              className="select-field pl-9 py-2 min-w-[140px] text-sm"
            >
              <option value="all">全部区域</option>
              {districts.map(d => (
                <option key={d.id} value={d.id}>{d.name}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button className="btn-secondary text-sm">
            <Download className="w-4 h-4" />
            导出PDF
          </button>
          <button
            onClick={handleConfirm}
            disabled={confirming || confirmed}
            className={cn(
              'text-sm transition-all duration-300',
              confirmed
                ? 'bg-gradient-to-r from-emerald-600 to-green-600 text-white shadow-lg shadow-emerald-500/25'
                : 'btn-primary'
            )}
          >
            {confirming ? (
              <>
                <div className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" />
                结算确认中...
              </>
            ) : confirmed ? (
              <>
                <CheckCircle2 className="w-4 h-4" />
                已确认结算
              </>
            ) : (
              <>
                <CheckCircle2 className="w-4 h-4" />
                确认结算
              </>
            )}
          </button>
        </div>
      </div>

      <div className={cn('grid gap-4 transition-all duration-300', sidebarOpen ? 'grid-cols-12' : 'grid-cols-12')}>
        <div className={cn('space-y-4 transition-all duration-300', sidebarOpen ? 'col-span-9' : 'col-span-12')}>
          <div className="grid grid-cols-4 gap-4">
            <StatCard
              title="人工成本"
              value={costSummary.labor}
              prefix="¥"
              decimals={0}
              icon={Users}
              colorScheme="green"
              trend={4.2}
              trendLabel="较上月"
              sparklineData={[85, 92, 78, 88, 95, 86, 90]}
            />
            <StatCard
              title="物料成本"
              value={costSummary.material}
              prefix="¥"
              decimals={0}
              icon={Package}
              colorScheme="blue"
              trend={-1.8}
              trendLabel="较上月"
              sparklineData={[45, 52, 48, 55, 42, 50, 47]}
            />
            <StatCard
              title="药剂成本"
              value={costSummary.chemical}
              prefix="¥"
              decimals={0}
              icon={FlaskConical}
              colorScheme="orange"
              trend={7.5}
              trendLabel="较上月"
              sparklineData={[30, 28, 35, 32, 40, 38, 36]}
            />
            <StatCard
              title="设备维护"
              value={costSummary.equipment}
              prefix="¥"
              decimals={0}
              icon={Wrench}
              colorScheme="purple"
              trend={2.3}
              trendLabel="较上月"
              sparklineData={[18, 22, 20, 25, 23, 28, 26]}
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="relative overflow-hidden rounded-2xl border border-emerald-500/20 bg-gradient-to-br from-emerald-950/60 via-forest-950/40 to-slate-900/80 backdrop-blur-md p-5 shadow-xl">
              <div className="absolute -top-10 -right-10 w-32 h-32 rounded-full bg-emerald-500/10 blur-2xl" />
              <div className="relative flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center">
                    <Gift className="w-6 h-6 text-emerald-400" />
                  </div>
                  <div>
                    <p className="text-sm text-slate-400 font-medium">政策补贴</p>
                    <p className="text-xs text-slate-500 mt-0.5">政府绿化养护扶持资金</p>
                  </div>
                </div>
                <Badge variant="success" size="sm" dot pulse>
                  已发放
                </Badge>
              </div>
              <div className="relative mt-4 flex items-baseline gap-2">
                <span className="text-2xl font-bold text-emerald-400 font-serif-sc">- ¥</span>
                <span className="text-4xl font-bold text-emerald-300 tabular-nums font-serif-sc tracking-tight">
                  {policySubsidy.toFixed(0)}
                </span>
              </div>
              <div className="relative mt-3 pt-3 border-t border-emerald-500/15 flex items-center justify-between text-xs">
                <span className="text-slate-500">补贴比例</span>
                <span className="text-emerald-400 font-semibold">8.00%</span>
              </div>
            </div>

            <div className="relative overflow-hidden rounded-2xl border border-red-500/25 bg-gradient-to-br from-red-950/70 via-rose-950/40 to-slate-900/80 backdrop-blur-md p-5 shadow-xl animate-pulse-slow">
              <div className="absolute -top-10 -right-10 w-32 h-32 rounded-full bg-red-500/10 blur-2xl" />
              <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-transparent via-red-500/60 to-transparent" />
              <div className="relative flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-xl bg-red-500/15 border border-red-500/30 flex items-center justify-center">
                    <DollarSign className="w-6 h-6 text-red-400" />
                  </div>
                  <div>
                    <p className="text-sm text-slate-400 font-medium">应付总额</p>
                    <p className="text-xs text-slate-500 mt-0.5">{monthLabel}·实付金额</p>
                  </div>
                </div>
                <Badge variant="danger" size="sm">
                  待支付
                </Badge>
              </div>
              <div className="relative mt-4 flex items-baseline gap-1">
                <span className="text-2xl font-bold text-red-400 font-serif-sc">¥</span>
                <span className="text-5xl font-black text-red-300 tabular-nums font-serif-sc tracking-tight text-shadow-glow">
                  {payableTotal.toFixed(0)}
                </span>
                <span className="text-lg text-red-400/70 ml-1">.00</span>
              </div>
              <div className="relative mt-3 pt-3 border-t border-red-500/15 flex items-center justify-between text-xs">
                <span className="text-slate-500">已节省</span>
                <span className="text-emerald-400 font-semibold flex items-center gap-1">
                  <TrendingUp className="w-3 h-3" />
                  ¥{policySubsidy.toFixed(0)}
                </span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-12 gap-4">
            <DataCard
              title="成本构成分析"
              subtitle="本月各类成本占比"
              icon={BarChart3}
              className="col-span-5"
              showExpand
            >
              <div className="p-3" style={{ height: 290 }}>
                <ReactECharts option={pieOption} style={{ height: '100%', width: '100%' }} opts={{ renderer: 'canvas' }} />
              </div>
            </DataCard>

            <DataCard
              title="成本趋势分析"
              subtitle="近6个月成本走势"
              icon={TrendingUp}
              className="col-span-7"
              showExpand
            >
              <div className="p-3" style={{ height: 290 }}>
                <ReactECharts option={trendOption} style={{ height: '100%', width: '100%' }} opts={{ renderer: 'canvas' }} />
              </div>
            </DataCard>
          </div>

          <div className="grid grid-cols-12 gap-4">
            <DataCard
              title="区域成本对比"
              subtitle="6大区域堆叠成本对比"
              icon={Building2}
              className="col-span-5"
              showExpand
            >
              <div className="p-3" style={{ height: 340 }}>
                <ReactECharts option={districtBarOption} style={{ height: '100%', width: '100%' }} opts={{ renderer: 'canvas' }} />
              </div>
            </DataCard>

            <DataCard
              title="月度结算明细"
              subtitle={`共 ${costItems.length} 条记录`}
              icon={DollarSign}
              className="col-span-7"
              showExpand
            >
              <div className="overflow-auto scrollbar-thin" style={{ maxHeight: 340 }}>
                <table className="w-full text-sm">
                  <thead className="sticky top-0 z-10 table-header">
                    <tr className="text-slate-400 text-xs">
                      <th className="text-left py-2.5 px-4 font-medium">日期</th>
                      <th className="text-left py-2.5 px-4 font-medium">摘要</th>
                      <th className="text-left py-2.5 px-4 font-medium">关联工单</th>
                      <th className="text-left py-2.5 px-4 font-medium">类别</th>
                      <th className="text-right py-2.5 px-4 font-medium">数量</th>
                      <th className="text-right py-2.5 px-4 font-medium">单价</th>
                      <th className="text-right py-2.5 px-4 font-medium">金额</th>
                      <th className="text-left py-2.5 px-4 font-medium">负责人</th>
                    </tr>
                  </thead>
                  <tbody>
                    {costItems.map((item, idx) => {
                      const cat = categoryConfig[item.category];
                      const CatIcon = cat.icon;
                      const handler = users.find(u => u.id === item.handlerId);
                      return (
                        <tr key={item.id} className={cn('table-row', idx % 2 === 0 && 'bg-slate-800/20')}>
                          <td className="table-cell px-4 text-slate-400 font-mono text-xs">{item.date}</td>
                          <td className="table-cell px-4 text-slate-200 font-medium">{item.summary}</td>
                          <td className="table-cell px-4">
                            {item.workOrderId ? (
                              <span className="text-xs font-mono text-forest-400 bg-forest-500/10 px-2 py-0.5 rounded border border-forest-500/20">
                                WO{String(item.workOrderId).padStart(5, '0')}
                              </span>
                            ) : (
                              <span className="text-slate-600 text-xs">—</span>
                            )}
                          </td>
                          <td className="table-cell px-4">
                            <span className={cn(
                              'inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-xs font-medium',
                              cat.bgClass, cat.textClass,
                              `border-${item.category === 'labor' ? 'emerald' : item.category === 'material' ? 'blue' : item.category === 'chemical' ? 'orange' : 'purple'}-500/30`
                            )}>
                              <CatIcon className="w-3 h-3" />
                              {cat.label}
                            </span>
                          </td>
                          <td className="table-cell px-4 text-right tabular-nums text-slate-300">{item.quantity}</td>
                          <td className="table-cell px-4 text-right tabular-nums text-slate-400">¥{item.unitPrice.toFixed(0)}</td>
                          <td className="table-cell px-4 text-right tabular-nums font-semibold text-slate-100">¥{item.amount.toFixed(2)}</td>
                          <td className="table-cell px-4">
                            <div className="flex items-center gap-2">
                              <div className="w-6 h-6 rounded-full bg-gradient-to-br from-forest-500 to-emerald-600 flex items-center justify-center text-[10px] font-bold text-white border border-slate-700">
                                {handler?.realName.slice(0, 1)}
                              </div>
                              <span className="text-xs text-slate-300">{handler?.realName || '-'}</span>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                  <tfoot className="sticky bottom-0 bg-slate-800/95 border-t-2 border-forest-500/30 backdrop-blur-sm">
                    <tr>
                      <td colSpan={4} className="py-3 px-4 text-sm font-semibold text-forest-400 font-serif-sc">合计</td>
                      <td className="py-3 px-4 text-right text-sm font-bold tabular-nums text-slate-200">{totalQty}</td>
                      <td className="py-3 px-4 text-right text-sm text-slate-500">—</td>
                      <td className="py-3 px-4 text-right text-base font-black tabular-nums text-emerald-400 font-serif-sc">¥{totalAmount.toFixed(2)}</td>
                      <td className="py-3 px-4" />
                    </tr>
                  </tfoot>
                </table>
              </div>
            </DataCard>
          </div>
        </div>

        <div className={cn(
          'col-span-3 transition-all duration-500 overflow-hidden space-y-4',
          sidebarOpen ? 'opacity-100 w-auto' : 'opacity-0 w-0 m-0 p-0 hidden'
        )}>
          <DataCard title="班组成本 TOP10" subtitle="本月支出排名" icon={Users} showExpand>
            <div className="p-4 space-y-2.5 overflow-auto scrollbar-thin" style={{ maxHeight: 250 }}>
              {teamRanking.map((t, idx) => {
                const usage = t.cost / t.budget;
                const rankColors = ['from-amber-400 to-yellow-500', 'from-slate-300 to-slate-400', 'from-amber-700 to-amber-800'];
                const pct = Math.min(usage * 100, 110);
                return (
                  <div key={t.teamId} className="group">
                    <div className="flex items-center justify-between mb-1.5">
                      <div className="flex items-center gap-2">
                        <span className={cn(
                          'w-5 h-5 rounded-md flex items-center justify-center text-[10px] font-bold',
                          idx < 3
                            ? `bg-gradient-to-br ${rankColors[idx]} text-slate-900 shadow-lg`
                            : 'bg-slate-700/60 text-slate-400'
                        )}>
                          {idx + 1}
                        </span>
                        <span className="text-xs font-medium text-slate-200 truncate max-w-[120px] group-hover:text-forest-400 transition-colors">{t.teamName}</span>
                      </div>
                      <span className="text-xs font-bold text-slate-100 tabular-nums">¥{t.cost.toFixed(0)}</span>
                    </div>
                    <div className="h-1.5 rounded-full bg-slate-700/50 overflow-hidden ml-7">
                      <div
                        className={cn(
                          'h-full rounded-full transition-all duration-700',
                          usage > 1 ? 'bg-gradient-to-r from-red-500 to-rose-500'
                            : usage > 0.85 ? 'bg-gradient-to-r from-amber-500 to-orange-500'
                            : 'bg-gradient-to-r from-forest-500 to-emerald-500'
                        )}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </DataCard>

          <DataCard title="单位面积成本" subtitle="元/㎡/月" icon={BarChart3} showExpand>
            <div className="p-4 space-y-3 overflow-auto scrollbar-thin" style={{ maxHeight: 220 }}>
              {areaUnitCosts.map((a, idx) => {
                const max = Math.max(...areaUnitCosts.map(x => x.unitCost));
                const pct = (a.unitCost / max) * 100;
                return (
                  <div key={a.areaId} className="flex items-center gap-3">
                    <span className="text-xs text-slate-400 w-16 shrink-0">{a.areaName}</span>
                    <div className="flex-1 h-6 rounded-lg bg-slate-800/60 relative overflow-hidden">
                      <div
                        className="h-full rounded-lg transition-all duration-700 ease-out"
                        style={{
                          width: `${pct}%`,
                          background: `linear-gradient(90deg, rgba(76,175,120,${0.3 + idx * 0.1}), rgba(16,185,129,${0.6 + idx * 0.06}))`,
                        }}
                      />
                      <div className="absolute inset-0 flex items-center justify-between px-2.5">
                        <span className="text-[10px] text-slate-400">{(a.area / 10000).toFixed(1)}万㎡</span>
                        <span className="text-xs font-bold text-emerald-300 tabular-nums">¥{a.unitCost}</span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </DataCard>

          <DataCard
            title="超预算预警"
            subtitle={`${budgetWarnings.length} 项告警`}
            icon={AlertTriangle}
            className="animate-pulse-slow"
          >
            <div className="p-3 space-y-2 overflow-auto scrollbar-thin" style={{ maxHeight: 280 }}>
              {budgetWarnings.map(w => {
                const overPct = Math.round((w.current - w.budget) / w.budget * 100);
                return (
                  <div
                    key={w.id}
                    className={cn(
                      'p-3 rounded-xl border transition-all hover:scale-[1.01]',
                      w.level === 'danger'
                        ? 'bg-red-500/8 border-red-500/25 hover:border-red-500/40'
                        : 'bg-amber-500/8 border-amber-500/25 hover:border-amber-500/40'
                    )}
                  >
                    <div className="flex items-start justify-between mb-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <AlertCircle className={cn(
                          'w-4 h-4 shrink-0',
                          w.level === 'danger' ? 'text-red-400 animate-pulse' : 'text-amber-400'
                        )} />
                        <div className="min-w-0">
                          <p className="text-xs font-medium text-slate-200 truncate">{w.name}</p>
                          <p className="text-[10px] text-slate-500 mt-0.5">{w.type}类支出</p>
                        </div>
                      </div>
                      <Badge variant={w.level === 'danger' ? 'danger' : 'warning'} size="sm">
                        +{overPct}%
                      </Badge>
                    </div>
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="text-slate-500">当前/预算</span>
                      <span className="tabular-nums">
                        <span className={w.level === 'danger' ? 'text-red-400 font-semibold' : 'text-amber-400 font-semibold'}>¥{w.current.toFixed(0)}</span>
                        <span className="text-slate-600 mx-1">/</span>
                        <span className="text-slate-400">¥{w.budget.toFixed(0)}</span>
                      </span>
                    </div>
                    <div className="mt-2 h-1 rounded-full bg-slate-700/60 overflow-hidden">
                      <div
                        className="h-full rounded-full"
                        style={{
                          width: `${Math.min((w.current / w.budget) * 100, 120)}%`,
                          background: w.level === 'danger'
                            ? 'linear-gradient(90deg, #ef4444, #f43f5e)'
                            : 'linear-gradient(90deg, #f59e0b, #f97316)',
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </DataCard>
        </div>
      </div>
    </div>
  );
}
