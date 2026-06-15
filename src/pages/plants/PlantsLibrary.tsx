import { useState, useEffect, useCallback } from 'react';
import {
  Search,
  Trees,
  Sprout,
  Flower2,
  Grid3X3,
  Droplets,
  X,
  ChevronRight,
  Eye,
  Check,
  Bug,
  Calendar,
  Pill,
  MapPin,
  Filter,
  List,
  ChevronLeft,
  ChevronsLeft,
  ChevronsRight,
  RotateCcw,
  type LucideIcon,
} from 'lucide-react';
import {
  plants,
  greenlands,
  type Plant,
  type PlantCategory,
  type WaterNeedLevel,
  type Greenland,
} from '@/data/mockData';
import { api, getErrorMessage } from '@/lib/api';
import { Toast } from '@/lib/toast';
import { useDebounce } from '@/hooks/useDebounce';
import DataCard from '@/components/ui/DataCard';
import Badge, { PriorityBadge } from '@/components/ui/Badge';
import { cn } from '@/lib/utils';

const CATEGORIES: { key: 'all' | PlantCategory; label: string; icon: LucideIcon }[] = [
  { key: 'all', label: '全部', icon: List },
  { key: 'tree', label: '乔木', icon: Trees },
  { key: 'shrub', label: '灌木', icon: Sprout },
  { key: 'flower', label: '花卉', icon: Flower2 },
  { key: 'lawn', label: '草坪', icon: Grid3X3 },
];

const SEASONS = ['3-5月', '6-8月', '9-11月', '12-2月', '全年'];
const WATER_NEEDS: { key: WaterNeedLevel | 'all'; label: string }[] = [
  { key: 'all', label: '全部' },
  { key: 'low', label: '低需求' },
  { key: 'medium', label: '中等需求' },
  { key: 'high', label: '高需求' },
];

const MONTH_NAMES = ['1月', '2月', '3月', '4月', '5月', '6月', '7月', '8月', '9月', '10月', '11月', '12月'];

const SEVERITY_PESTICIDE_MAP: Record<string, { pesticide: string; dosage: string; cost: number }[]> = {
  '蚜虫': [
    { pesticide: '吡虫啉', dosage: '2000倍液喷雾', cost: 120 },
    { pesticide: '噻虫嗪', dosage: '3000倍液喷雾', cost: 180 },
  ],
  '红蜘蛛': [
    { pesticide: '阿维菌素', dosage: '4000倍液喷雾', cost: 200 },
    { pesticide: '螺螨酯', dosage: '5000倍液喷雾', cost: 250 },
  ],
  '天牛': [
    { pesticide: '毒死蜱', dosage: '1000倍液注干', cost: 150 },
    { pesticide: '噻虫啉', dosage: '500倍液喷干', cost: 180 },
  ],
  '介壳虫': [
    { pesticide: '石硫合剂', dosage: '3-5波美度冬季清园', cost: 80 },
    { pesticide: '噻嗪酮', dosage: '2000倍液喷雾', cost: 140 },
  ],
  '白粉病': [
    { pesticide: '三唑酮', dosage: '1500倍液喷雾', cost: 100 },
    { pesticide: '腈菌唑', dosage: '3000倍液喷雾', cost: 160 },
  ],
  '黑斑病': [
    { pesticide: '多菌灵', dosage: '800倍液喷雾', cost: 80 },
    { pesticide: '代森锰锌', dosage: '600倍液喷雾', cost: 120 },
  ],
  '叶锈病': [
    { pesticide: '三唑酮', dosage: '2000倍液喷雾', cost: 100 },
    { pesticide: '戊唑醇', dosage: '4000倍液喷雾', cost: 180 },
  ],
  '灰霉病': [
    { pesticide: '腐霉利', dosage: '1500倍液喷雾', cost: 150 },
    { pesticide: '异菌脲', dosage: '1000倍液喷雾', cost: 200 },
  ],
  '根腐病': [
    { pesticide: '恶霉灵', dosage: '1500倍液灌根', cost: 180 },
    { pesticide: '多菌灵', dosage: '500倍液灌根', cost: 100 },
  ],
  '叶斑病': [
    { pesticide: '甲基托布津', dosage: '1000倍液喷雾', cost: 100 },
    { pesticide: '百菌清', dosage: '750倍液喷雾', cost: 120 },
  ],
};

function getCategoryName(cat: PlantCategory): string {
  const map: Record<PlantCategory, string> = {
    tree: '乔木',
    shrub: '灌木',
    flower: '花卉',
    lawn: '草坪',
  };
  return map[cat];
}

function getCategoryIcon(cat: PlantCategory): LucideIcon {
  const map: Record<PlantCategory, LucideIcon> = {
    tree: Trees,
    shrub: Sprout,
    flower: Flower2,
    lawn: Grid3X3,
  };
  return map[cat];
}

function getWaterLevelDrops(level: WaterNeedLevel): number {
  return level === 'high' ? 3 : level === 'medium' ? 2 : 1;
}

function getHealthColor(h: number): string {
  if (h < 60) return '#ef4444';
  if (h < 75) return '#f59e0b';
  if (h < 90) return '#3b82f6';
  return '#10b981';
}

interface PlantDetailDrawerProps {
  plant: Plant | null;
  loading: boolean;
  relatedGreenlands: Array<Greenland & { healthIndex: number }>;
  onClose: () => void;
}

interface PlantListResponse {
  records: Plant[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

interface PlantDetailResponse {
  plant: Plant;
  relatedGreenlands: Array<Greenland & { healthIndex: number }>;
}

function MonthCalendar({ months, color }: { months: number[]; color: string }) {
  return (
    <div className="grid grid-cols-6 gap-2">
      {Array.from({ length: 12 }, (_, i) => i + 1).map(month => {
        const active = months.includes(month);
        return (
          <div
            key={month}
            className={cn(
              'relative aspect-square rounded-lg flex flex-col items-center justify-center text-xs font-medium transition-all',
              active
                ? 'text-white shadow-md'
                : 'bg-slate-800/50 text-slate-500 border border-slate-700/40'
            )}
            style={active ? { backgroundColor: color, boxShadow: `0 0 12px ${color}50` } : undefined}
          >
            {MONTH_NAMES[month - 1].replace('月', '')}
            <span className="text-[10px] opacity-80 mt-0.5">月</span>
            {active && (
              <Check className="absolute top-1 right-1 w-3 h-3 text-white/90" />
            )}
          </div>
        );
      })}
    </div>
  );
}

function PlantDetailDrawer({ plant, loading, relatedGreenlands, onClose }: PlantDetailDrawerProps) {
  if (!plant) return null;

  const waterDrops = getWaterLevelDrops(plant.waterNeed);

  const seasons = Object.entries(plant.careStandard.waterFrequency).map(([season, days]) => ({
    season,
    days,
    times: Math.round(30 / days),
  }));

  return (
    <div className="fixed inset-0 z-50 flex justify-end animate-fade-in">
      <div
        className="absolute inset-0 bg-slate-950/70 backdrop-blur-sm"
        onClick={onClose}
      />
      <div className="relative w-full max-w-2xl h-full bg-slate-900/98 backdrop-blur-xl border-l border-slate-700/60 shadow-2xl overflow-hidden flex flex-col animate-slide-in-right">
        <div className="shrink-0">
          <div
            className="h-64 bg-cover bg-center relative"
            style={{
              backgroundImage: `url(https://picsum.photos/seed/plant${plant.id}/1200/500)`,
            }}
          >
            <div className="absolute inset-0 bg-gradient-to-t from-slate-900 via-slate-900/60 to-transparent" />
            <button
              onClick={onClose}
              className="absolute top-4 right-4 w-10 h-10 rounded-full bg-slate-900/70 backdrop-blur-md border border-slate-700/50 flex items-center justify-center text-slate-300 hover:text-white hover:bg-slate-800 transition-all"
            >
              <X className="w-5 h-5" />
            </button>
            <div className="absolute bottom-6 left-6 right-6">
              <div className="flex items-center gap-2 mb-2 flex-wrap">
                <Badge variant="info" size="md">
                  {getCategoryName(plant.category)}
                </Badge>
                <Badge variant={plant.waterNeed === 'high' ? 'info' : plant.waterNeed === 'medium' ? 'warning' : 'success'} size="md">
                  浇水 {plant.waterNeed === 'high' ? '高' : plant.waterNeed === 'medium' ? '中' : '低'}
                </Badge>
                <Badge variant="default" size="md">
                  生长季 {plant.growthSeason}
                </Badge>
              </div>
              <h1 className="text-3xl font-bold text-white font-serif-sc mb-1">{plant.name}</h1>
              <p className="text-slate-400 italic text-lg">{plant.scientificName}</p>
            </div>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto scrollbar-thin p-6 space-y-6">
          {loading ? (
            <div className="space-y-4">
              <div className="grid grid-cols-4 gap-3">
                {[1, 2, 3, 4].map(i => (
                  <div key={i} className="glass-card p-3 h-20 animate-pulse rounded-xl" />
                ))}
              </div>
              <div className="glass-card p-4 h-64 animate-pulse rounded-xl" />
              <div className="glass-card p-4 h-80 animate-pulse rounded-xl" />
            </div>
          ) : (
            <>
              <div className="grid grid-cols-4 gap-3">
                <div className="glass-card p-3 text-center">
                  <div className="flex items-center justify-center gap-1 mb-1">
                    {Array.from({ length: 3 }).map((_, i) => (
                      <Droplets
                        key={i}
                        className={cn(
                          'w-4 h-4',
                          i < waterDrops ? 'text-blue-400' : 'text-slate-700'
                        )}
                      />
                    ))}
                  </div>
                  <div className="text-xs text-slate-500">浇水需求</div>
                </div>
                <div className="glass-card p-3 text-center">
                  <div className="text-2xl font-bold text-forest-400 font-serif-sc">
                    {plant.pestRisk.length}
                  </div>
                  <div className="text-xs text-slate-500">易感病虫</div>
                </div>
                <div className="glass-card p-3 text-center">
                  <div className="text-2xl font-bold text-purple-400 font-serif-sc">
                    {plant.careStandard.fertilizeMonths.length}
                  </div>
                  <div className="text-xs text-slate-500">施肥次数/年</div>
                </div>
                <div className="glass-card p-3 text-center">
                  <div className="text-2xl font-bold text-amber-400 font-serif-sc">
                    {plant.careStandard.pruneMonths.length}
                  </div>
                  <div className="text-xs text-slate-500">修剪次数/年</div>
                </div>
              </div>

              <div className="glass-card p-4">
                <h3 className="text-sm font-semibold text-slate-200 mb-3 flex items-center gap-2">
                  <Calendar className="w-4 h-4 text-blue-400" />
                  四季浇水频次
                </h3>
                <div className="grid grid-cols-4 gap-3">
                  {seasons.map(s => (
                    <div key={s.season} className="bg-slate-800/50 rounded-xl p-3 border border-slate-700/40">
                      <div className="text-xs text-slate-500 mb-1">{s.season}</div>
                      <div className="text-xl font-bold text-blue-400 font-serif-sc">
                        {s.times}
                        <span className="text-xs font-normal text-slate-500 ml-1">次/月</span>
                      </div>
                      <div className="text-[10px] text-slate-500 mt-0.5">每 {s.days} 天1次</div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="glass-card p-4">
                <h3 className="text-sm font-semibold text-slate-200 mb-3 flex items-center gap-2">
                  <Sprout className="w-4 h-4 text-emerald-400" />
                  施肥月份
                </h3>
                <MonthCalendar months={plant.careStandard.fertilizeMonths} color="#10b981" />
              </div>

              <div className="glass-card p-4">
                <h3 className="text-sm font-semibold text-slate-200 mb-3 flex items-center gap-2">
                  <Trees className="w-4 h-4 text-amber-400" />
                  修剪月份
                </h3>
                <MonthCalendar months={plant.careStandard.pruneMonths} color="#f59e0b" />
              </div>

              <div className="glass-card p-4">
                <h3 className="text-sm font-semibold text-slate-200 mb-3 flex items-center gap-2">
                  <Bug className="w-4 h-4 text-red-400" />
                  易感病虫害及防治方案
                </h3>
                <div className="space-y-3">
                  {plant.pestRisk.map(pest => {
                    const pesticides = SEVERITY_PESTICIDE_MAP[pest] || [
                      { pesticide: '多菌灵', dosage: '800倍液', cost: 100 },
                      { pesticide: '百菌清', dosage: '750倍液', cost: 120 },
                    ];
                    const severities: Array<'light' | 'medium' | 'severe'> = ['light', 'medium', 'severe'];
                    const severity = severities[plant.pestRisk.indexOf(pest) % 3];

                    return (
                      <div key={pest} className="bg-slate-800/50 rounded-xl p-4 border border-slate-700/40">
                        <div className="flex items-center justify-between mb-3">
                          <div className="flex items-center gap-2">
                            <span className="font-semibold text-slate-200">{pest}</span>
                            <PriorityBadge priority={severity} />
                          </div>
                          <span className="text-xs text-slate-500">
                            约 ¥{pesticides[0].cost}-{pesticides[1].cost}/次
                          </span>
                        </div>
                        <div className="space-y-2">
                          {pesticides.map((rec, i) => (
                            <div key={i} className="flex items-center justify-between text-xs">
                              <div className="flex items-center gap-2">
                                <Pill className="w-3.5 h-3.5 text-purple-400" />
                                <span className="text-slate-300 font-medium">{rec.pesticide}</span>
                                <span className="text-slate-500">{rec.dosage}</span>
                              </div>
                              <Badge variant={i === 0 ? 'success' : 'info'} size="sm">
                                {i === 0 ? '首选' : '备选'}
                              </Badge>
                            </div>
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="glass-card p-4">
                <h3 className="text-sm font-semibold text-slate-200 mb-3 flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-forest-400" />
                  关联绿地 ({relatedGreenlands.length})
                </h3>
                {relatedGreenlands.length === 0 ? (
                  <div className="py-6 text-center text-slate-500 text-sm">
                    暂无关联绿地
                  </div>
                ) : (
                  <div className="space-y-2">
                    {relatedGreenlands.map(g => {
                      const color = getHealthColor(g.healthIndex);
                      return (
                        <div
                          key={g.id}
                          className="flex items-center gap-3 p-3 rounded-lg bg-slate-800/50 border border-slate-700/40 hover:bg-slate-800 transition-colors cursor-pointer"
                        >
                          <div
                            className="w-11 h-11 rounded-xl bg-cover bg-center shrink-0 border border-slate-700/50"
                            style={{
                              backgroundImage: `url(https://picsum.photos/seed/greenland${g.id}/80/80)`,
                            }}
                          />
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between mb-1">
                              <div className="text-sm text-slate-200 font-medium truncate">{g.name}</div>
                              <div className="text-xs text-slate-500 font-mono">{g.area.toLocaleString()} ㎡</div>
                            </div>
                            <div className="flex items-center gap-2">
                              <div className="flex-1 h-1.5 bg-slate-700/60 rounded-full overflow-hidden">
                                <div
                                  className="h-full rounded-full transition-all"
                                  style={{
                                    width: `${g.healthIndex}%`,
                                    backgroundColor: color,
                                    boxShadow: `0 0 6px ${color}60`,
                                  }}
                                />
                              </div>
                              <span
                                className="text-xs font-bold tabular-nums min-w-[32px] text-right"
                                style={{ color }}
                              >
                                {g.healthIndex}
                              </span>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </>
          )}
        </div>

        <div className="shrink-0 p-4 border-t border-slate-700/50 bg-slate-900/80">
          <div className="grid grid-cols-2 gap-3">
            <button onClick={onClose} className="btn-secondary">
              关闭
            </button>
            <button className="btn-primary">
              <Eye className="w-4 h-4" />
              生成养护方案
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function PlantsLibrary() {
  const [categories, setCategories] = useState<PlantCategory[]>([]);
  const [search, setSearch] = useState('');
  const [seasonFilter, setSeasonFilter] = useState<string>('');
  const [waterFilter, setWaterFilter] = useState<WaterNeedLevel | 'all'>('all');
  const [compareMode, setCompareMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [detailPlant, setDetailPlant] = useState<Plant | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [relatedGreenlands, setRelatedGreenlands] = useState<Array<Greenland & { healthIndex: number }>>([]);

  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(16);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [records, setRecords] = useState<Plant[]>([]);
  const [listLoading, setListLoading] = useState(false);

  const debouncedSearch = useDebounce(search, 300);

  const fetchData = useCallback(async () => {
    setListLoading(true);
    try {
      const params: Record<string, any> = {
        page,
        pageSize,
      };

      if (debouncedSearch) params.keyword = debouncedSearch;
      if (categories.length > 0) params.category = categories.join(',');
      if (waterFilter !== 'all') params.waterNeed = waterFilter;
      if (seasonFilter) params.growthSeason = seasonFilter;

      const res = await api.get<PlantListResponse>('/plants', params);
      const data = res.data;
      if (data) {
        setRecords(data.records || []);
        setTotal(data.total || 0);
        setTotalPages(data.totalPages || Math.ceil((data.total || 0) / pageSize));
      }
    } catch (error) {
      Toast.error(getErrorMessage(error, '获取植物列表失败'));
    } finally {
      setListLoading(false);
    }
  }, [page, pageSize, debouncedSearch, categories, waterFilter, seasonFilter]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  useEffect(() => {
    setPage(1);
  }, [debouncedSearch, categories, waterFilter, seasonFilter, pageSize]);

  const toggleCategory = (cat: 'all' | PlantCategory) => {
    if (cat === 'all') {
      setCategories([]);
    } else {
      setCategories(prev =>
        prev.includes(cat) ? prev.filter(c => c !== cat) : [...prev, cat]
      );
    }
  };

  const isCategoryActive = (cat: 'all' | PlantCategory) => {
    if (cat === 'all') return categories.length === 0;
    return categories.includes(cat);
  };

  const fetchDetail = async (plantId: number) => {
    setDetailLoading(true);
    setRelatedGreenlands([]);
    try {
      const res = await api.get<PlantDetailResponse>(`/plants/${plantId}`);
      if (res.data) {
        setRelatedGreenlands(res.data.relatedGreenlands || []);
      }
    } catch (error) {
      Toast.error(getErrorMessage(error, '获取植物详情失败'));
    } finally {
      setDetailLoading(false);
    }
  };

  const handleOpenDetail = (plant: Plant) => {
    setDetailPlant(plant);
    fetchDetail(plant.id);
  };

  const toggleCompare = (id: number) => {
    setSelectedIds(prev =>
      prev.includes(id)
        ? prev.filter(x => x !== id)
        : prev.length >= 4 ? prev : [...prev, id]
    );
  };

  const clearFilters = () => {
    setSearch('');
    setCategories([]);
    setSeasonFilter('');
    setWaterFilter('all');
    setPage(1);
  };

  const hasActiveFilter = !!(search || categories.length > 0 || seasonFilter || waterFilter !== 'all');

  const displayPlants = records.length > 0 ? records : [];

  return (
    <div className="min-h-screen bg-[#0a0f1c] bg-dots">
      <div className="absolute inset-0 bg-gradient-to-b from-forest-950/15 via-transparent to-transparent pointer-events-none" />

      <div className="relative p-4 max-w-[1920px] mx-auto">
        <div className="flex items-center justify-between mb-4 flex-wrap gap-3">
          <div>
            <h1 className="text-2xl font-bold gradient-text font-serif-sc">植物品种库</h1>
            <p className="text-slate-500 text-sm mt-1">
              {listLoading ? (
                <span className="inline-flex items-center gap-2">
                  <span className="w-10 h-4 bg-slate-700/50 animate-pulse rounded inline-block" />
                  <span className="w-16 h-4 bg-slate-700/50 animate-pulse rounded inline-block" />
                </span>
              ) : (
                <>收录 <span className="text-forest-400 font-semibold">{total}</span> 种常见园林植物 · 当前页 <span className="text-forest-400 font-semibold">{displayPlants.length}</span> 条</>
              )}
            </p>
          </div>
          <div className="flex items-center gap-3">
            {hasActiveFilter && (
              <button onClick={clearFilters} className="btn-secondary !px-3">
                <RotateCcw className="w-4 h-4" />
                重置筛选
              </button>
            )}
            <button
              onClick={() => {
                setCompareMode(!compareMode);
                if (compareMode) setSelectedIds([]);
              }}
              className={cn(
                'inline-flex items-center gap-2 px-4 py-2 font-medium rounded-lg transition-all',
                compareMode
                  ? 'bg-gradient-to-r from-purple-600 to-indigo-600 text-white shadow-lg shadow-purple-500/25'
                  : 'btn-secondary'
              )}
            >
              <Check className="w-4 h-4" />
              对比选择
              {selectedIds.length > 0 && (
                <span className="px-1.5 py-0.5 rounded-full bg-white/20 text-xs">
                  {selectedIds.length}/4
                </span>
              )}
            </button>
          </div>
        </div>

        <DataCard bodyClassName="!p-0" className="mb-4">
          <div className="p-4 flex flex-wrap items-center gap-3">
            <div className="relative flex-1 min-w-[240px]">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
              <input
                value={search}
                onChange={e => setSearch(e.target.value)}
                type="text"
                placeholder="搜索植物名称、学名..."
                className="input-field pl-9"
              />
            </div>

            <select
              value={seasonFilter}
              onChange={e => setSeasonFilter(e.target.value)}
              className="select-field w-40"
            >
              <option value="">生长季节</option>
              {SEASONS.map(s => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>

            <select
              value={waterFilter}
              onChange={e => setWaterFilter(e.target.value as WaterNeedLevel | 'all')}
              className="select-field w-40"
            >
              {WATER_NEEDS.map(w => (
                <option key={w.key} value={w.key}>{w.label}</option>
              ))}
            </select>

            <div className="flex items-center gap-2 text-xs text-slate-400">
              <Filter className="w-4 h-4" />
              <span>共 {total} 种</span>
            </div>
          </div>
        </DataCard>

        <div className="grid grid-cols-12 gap-4">
          <div className="col-span-2">
            <DataCard bodyClassName="!p-0" className="sticky top-4">
              <div className="p-4 space-y-1">
                {CATEGORIES.map(cat => {
                  const Icon = cat.icon;
                  const isActive = isCategoryActive(cat.key);
                  return (
                    <button
                      key={cat.key}
                      onClick={() => toggleCategory(cat.key)}
                      className={cn(
                        'w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl text-sm font-medium transition-all group',
                        isActive
                          ? 'bg-gradient-to-r from-forest-600/20 to-emerald-600/10 text-forest-400 border border-forest-500/30'
                          : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60 border border-transparent'
                      )}
                    >
                      <div className="flex items-center gap-2.5">
                        <Icon className={cn(
                          'w-4 h-4 transition-all',
                          isActive ? 'text-forest-400' : 'text-slate-500 group-hover:text-slate-300'
                        )} />
                        <span>{cat.label}</span>
                      </div>
                      <span className={cn(
                        'inline-flex items-center justify-center min-w-[24px] h-6 px-1.5 rounded-full text-xs font-semibold',
                        isActive
                          ? 'bg-forest-500/20 text-forest-400'
                          : 'bg-slate-800 text-slate-500 group-hover:bg-slate-700 group-hover:text-slate-300'
                      )}>
                        {cat.key === 'all'
                          ? plants.length
                          : plants.filter(p => p.category === cat.key).length}
                      </span>
                    </button>
                  );
                })}
              </div>
              <div className="divider" />
              <div className="p-4">
                <div className="text-xs font-semibold text-slate-300 mb-3">浇水需求图例</div>
                <div className="space-y-2">
                  {[
                    { level: 'high' as const, label: '高需求', desc: '每日或隔天浇水' },
                    { level: 'medium' as const, label: '中等需求', desc: '每周2-3次' },
                    { level: 'low' as const, label: '低需求', desc: '每周1次或更少' },
                  ].map(item => (
                    <div key={item.level} className="flex items-center gap-2 py-1">
                      <div className="flex items-center gap-0.5 w-14">
                        {Array.from({ length: 3 }).map((_, i) => (
                          <Droplets
                            key={i}
                            className={cn(
                              'w-3.5 h-3.5',
                              i < getWaterLevelDrops(item.level) ? 'text-blue-400' : 'text-slate-700'
                            )}
                          />
                        ))}
                      </div>
                      <div>
                        <div className="text-xs font-medium text-slate-300">{item.label}</div>
                        <div className="text-[10px] text-slate-500">{item.desc}</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </DataCard>
          </div>

          <div className="col-span-10">
            <div className="grid grid-cols-4 gap-4">
              {listLoading ? (
                Array.from({ length: 8 }).map((_, i) => (
                  <div
                    key={i}
                    className="glass-card-hover overflow-hidden animate-pulse"
                    style={{ animationDelay: `${i * 60}ms` }}
                  >
                    <div className="h-40 bg-slate-700/50" />
                    <div className="p-4 space-y-2">
                      <div className="h-6 bg-slate-700/50 rounded w-3/4" />
                      <div className="h-4 bg-slate-700/30 rounded w-1/2" />
                      <div className="h-8 bg-slate-700/20 rounded mt-2" />
                    </div>
                  </div>
                ))
              ) : (
                displayPlants.map((plant, idx) => {
                  const Icon = getCategoryIcon(plant.category);
                  const waterDrops = getWaterLevelDrops(plant.waterNeed);
                  const isSelected = selectedIds.includes(plant.id);

                  return (
                    <div
                      key={plant.id}
                      className={cn(
                        'group relative glass-card-hover overflow-hidden animate-fade-in-up cursor-pointer',
                        isSelected && 'ring-2 ring-purple-500 shadow-lg shadow-purple-500/20'
                      )}
                      style={{ animationDelay: `${idx * 40}ms` }}
                      onClick={() => !compareMode && handleOpenDetail(plant)}
                    >
                      {compareMode && (
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            toggleCompare(plant.id);
                          }}
                          className={cn(
                            'absolute top-3 left-3 z-10 w-6 h-6 rounded-lg flex items-center justify-center transition-all border-2',
                            isSelected
                              ? 'bg-purple-600 border-purple-400 text-white shadow-lg'
                              : 'bg-slate-900/60 backdrop-blur-sm border-slate-600/50 text-transparent group-hover:text-slate-400 group-hover:border-slate-500'
                          )}
                        >
                          <Check className="w-4 h-4" />
                        </button>
                      )}

                      <div
                        className="h-40 bg-cover bg-center relative"
                        style={{
                          backgroundImage: `url(https://picsum.photos/seed/plant${plant.id}/500/300)`,
                        }}
                      >
                        <div className="absolute inset-0 bg-gradient-to-t from-slate-900/90 via-slate-900/20 to-transparent" />
                        <div className="absolute top-3 right-3">
                          <Badge variant="info" size="sm">
                            <Icon className="w-3 h-3" />
                            {getCategoryName(plant.category)}
                          </Badge>
                        </div>
                        <div className="absolute bottom-0 left-0 right-0 p-3">
                          <div className="flex items-center justify-between mb-1">
                            <div className="flex items-center gap-0.5">
                              {Array.from({ length: 3 }).map((_, i) => (
                                <Droplets
                                  key={i}
                                  className={cn(
                                    'w-3.5 h-3.5 transition-transform',
                                    i < waterDrops ? 'text-blue-400' : 'text-slate-700'
                                  )}
                                  style={{ transform: `translateY(${i < waterDrops ? '0' : '2px'})` }}
                                />
                              ))}
                            </div>
                            <span className="text-[10px] text-slate-400 flex items-center gap-1">
                              <Calendar className="w-3 h-3" />
                              {plant.growthSeason}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="p-4">
                        <h3 className="text-lg font-bold text-slate-100 font-serif-sc mb-0.5 group-hover:text-forest-400 transition-colors">
                          {plant.name}
                        </h3>
                        <p className="text-xs text-slate-500 italic mb-3 truncate">
                          {plant.scientificName}
                        </p>

                        <div className="overflow-hidden max-h-0 group-hover:max-h-[100px] transition-all duration-300 ease-out">
                          <div className="pt-2 border-t border-slate-700/40 space-y-2">
                            <div className="flex flex-wrap gap-1">
                              {plant.pestRisk.map(pest => (
                                <Badge key={pest} variant="warning" size="sm" dot>
                                  {pest}
                                </Badge>
                              ))}
                            </div>
                            <div
                              className="flex items-center justify-center gap-1 py-1.5 rounded-lg bg-forest-500/15 text-forest-400 text-xs font-medium hover:bg-forest-500/25 transition-colors"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleOpenDetail(plant);
                              }}
                            >
                              <Eye className="w-3.5 h-3.5" />
                              查看养护详情
                              <ChevronRight className="w-3.5 h-3.5" />
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center justify-between text-[10px] text-slate-500">
                          <span>施肥 {plant.careStandard.fertilizeMonths.length}次/年</span>
                          <span>修剪 {plant.careStandard.pruneMonths.length}次/年</span>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {!listLoading && displayPlants.length === 0 && (
              <div className="glass-card py-20 text-center">
                <Sprout className="w-16 h-16 mx-auto text-slate-700 mb-4" />
                <h3 className="text-lg font-semibold text-slate-400 mb-1">未找到匹配的植物</h3>
                <p className="text-sm text-slate-500">请调整筛选条件重新搜索</p>
              </div>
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
        </div>

        {compareMode && selectedIds.length >= 2 && (
          <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 glass-card px-5 py-3 shadow-2xl animate-fade-in-up border-purple-500/30">
            <div className="flex items-center gap-4">
              <div className="flex -space-x-2">
                {selectedIds.map(id => {
                  const p = plants.find(x => x.id === id)!;
                  return (
                    <div
                      key={id}
                      className="w-10 h-10 rounded-xl border-2 border-slate-900 bg-cover bg-center"
                      style={{ backgroundImage: `url(https://picsum.photos/seed/plant${id}/80/80)` }}
                      title={p.name}
                    />
                  );
                })}
              </div>
              <div>
                <div className="text-sm font-semibold text-slate-200">
                  已选择 {selectedIds.length} 种植物对比
                </div>
                <div className="text-xs text-slate-500">
                  可继续选择（最多4种），或开始对比
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setSelectedIds([])}
                  className="px-3 py-1.5 text-xs text-slate-400 hover:text-slate-200 hover:bg-slate-800 rounded-lg transition-colors"
                >
                  清空
                </button>
                <button className="px-4 py-2 text-sm font-medium bg-gradient-to-r from-purple-600 to-indigo-600 text-white rounded-lg shadow-lg shadow-purple-500/25 hover:shadow-purple-500/40 transition-all">
                  开始对比
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      <PlantDetailDrawer
        plant={detailPlant}
        loading={detailLoading}
        relatedGreenlands={relatedGreenlands}
        onClose={() => setDetailPlant(null)}
      />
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
    <div className="flex items-center justify-between px-5 py-3.5 mt-4 border-t border-slate-700/40 rounded-xl bg-slate-800/30">
      <div className="flex items-center gap-4">
        <div className="text-sm text-slate-500">
          共 <span className="text-slate-300 font-semibold">{total}</span> 种，
          第 <span className="text-slate-300 font-semibold">{page}</span> / {totalPages || 1} 页
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs text-slate-500">每页</span>
          <select
            value={pageSize}
            onChange={(e) => onPageSizeChange(Number(e.target.value))}
            className="px-2 py-1 rounded-lg bg-slate-800 border border-slate-700 text-xs text-slate-300 focus:outline-none focus:ring-2 focus:ring-forest-500/50"
          >
            {[16, 32, 64].map(s => <option key={s} value={s}>{s}种</option>)}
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
