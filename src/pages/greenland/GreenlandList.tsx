import { useState, useEffect, useMemo, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Search,
  Map as MapIcon,
  Table as TableIcon,
  Plus,
  Download,
  Filter,
  MapPin,
  User,
  Droplets,
  Gauge,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  X,
  Droplet,
  Sprout,
  Trees,
  Flower2,
  Grid3X3,
  Eye,
  RotateCcw,
} from 'lucide-react';
import { MapContainer, TileLayer, Polygon, Marker, Tooltip, Popup } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';
import {
  districts,
  users,
  plants,
  devices,
  careStandards,
  type Greenland,
  type Plant,
  type District,
} from '@/data/mockData';
import { api, getErrorMessage } from '@/lib/api';
import { Toast } from '@/lib/toast';
import { useDebounce } from '@/hooks/useDebounce';
import DataCard from '@/components/ui/DataCard';
import Badge, { StatusBadge } from '@/components/ui/Badge';
import { cn } from '@/lib/utils';

const customIcon = (type: 'valve' | 'sensor', status: string) => {
  const color = status === 'online' ? '#10b981' : status === 'fault' ? '#ef4444' : '#f59e0b';
  const icon = type === 'valve' ? '💧' : '📡';
  return L.divIcon({
    className: 'custom-marker',
    html: `<div style="background:${color}20;border:2px solid ${color};border-radius:50%;width:28px;height:28px;display:flex;align-items:center;justify-content:center;box-shadow:0 0 10px ${color}60;">${icon}</div>`,
    iconSize: [28, 28],
    iconAnchor: [14, 14],
  });
};

function getHealthColor(h: number): string {
  if (h < 60) return '#ef4444';
  if (h < 75) return '#f59e0b';
  if (h < 90) return '#3b82f6';
  return '#10b981';
}

function getHealthVariant(h: number): 'danger' | 'warning' | 'info' | 'success' {
  if (h < 60) return 'danger';
  if (h < 75) return 'warning';
  if (h < 90) return 'info';
  return 'success';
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

function getPlantCategoryIcon(cat: Plant['category']) {
  switch (cat) {
    case 'tree': return Trees;
    case 'shrub': return Sprout;
    case 'flower': return Flower2;
    case 'lawn': return Grid3X3;
  }
}

interface GreenlandStats {
  totalCount: number;
  totalArea: number;
}

interface GreenlandListResponse {
  records: Greenland[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
  stats: GreenlandStats;
}

interface DetailDrawerProps {
  greenland: Greenland | null;
  loading: boolean;
  onClose: () => void;
  onNavigate: (id: number) => void;
}

function DetailDrawer({ greenland, loading, onClose, onNavigate }: DetailDrawerProps) {
  if (!greenland) return null;

  const district = districts.find(d => d.id === greenland.districtId);
  const manager = users.find(u => u.id === greenland.managerId);
  const greenlandPlants = plants.filter(p => greenland.plantIds.includes(p.id));
  const greenlandDevices = devices.filter(d => d.greenlandId === greenland.id);
  const standard = careStandards.find(c => c.id === greenland.standardId);

  return (
    <div className="fixed inset-0 z-50 flex justify-end animate-fade-in">
      <div
        className="absolute inset-0 bg-slate-950/70 backdrop-blur-sm"
        onClick={onClose}
      />
      <div className="relative w-full max-w-lg h-full bg-slate-900/98 backdrop-blur-xl border-l border-slate-700/60 shadow-2xl overflow-hidden flex flex-col animate-slide-in-right">
        <div
          className="h-48 bg-cover bg-center relative"
          style={{
            backgroundImage: `url(https://picsum.photos/seed/greenland${greenland.id}/800/400)`,
          }}
        >
          <div className="absolute inset-0 bg-gradient-to-t from-slate-900 via-slate-900/50 to-transparent" />
          <button
            onClick={onClose}
            className="absolute top-4 right-4 w-9 h-9 rounded-full bg-slate-900/70 backdrop-blur-md border border-slate-700/50 flex items-center justify-center text-slate-300 hover:text-white hover:bg-slate-800 transition-all"
          >
            <X className="w-5 h-5" />
          </button>
          <div className="absolute bottom-4 left-6 right-6">
            <Badge variant="info" size="sm" className="mb-2">
              {district?.name}
            </Badge>
            <h2 className="text-2xl font-bold text-white font-serif-sc">{greenland.name}</h2>
            <div className="flex items-center gap-3 mt-1 text-sm text-slate-300">
              <span className="flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5" />
                编号 GL-{String(greenland.id).padStart(4, '0')}
              </span>
              <span className="flex items-center gap-1">
                <Droplets className="w-3.5 h-3.5" />
                {greenland.area.toLocaleString()} ㎡
              </span>
            </div>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto scrollbar-thin p-6 space-y-5">
          {loading ? (
            <div className="space-y-4">
              <div className="grid grid-cols-3 gap-3">
                {[1, 2, 3].map(i => (
                  <div key={i} className="glass-card p-3">
                    <div className="h-8 w-12 bg-slate-700/50 animate-pulse rounded mx-auto" />
                    <div className="h-3 w-16 bg-slate-700/50 animate-pulse rounded mx-auto mt-2" />
                  </div>
                ))}
              </div>
              <div className="glass-card p-4 h-48 animate-pulse rounded-xl" />
            </div>
          ) : (
            <>
              <div className="grid grid-cols-3 gap-3">
                <div className="glass-card p-3 text-center">
                  <div className="text-2xl font-bold font-serif-sc" style={{ color: getHealthColor(greenland.healthIndex) }}>
                    {greenland.healthIndex}
                  </div>
                  <div className="text-xs text-slate-500 mt-1">健康指数</div>
                </div>
                <div className="glass-card p-3 text-center">
                  <div className="text-2xl font-bold font-serif-sc text-blue-400">
                    {greenlandPlants.length}
                  </div>
                  <div className="text-xs text-slate-500 mt-1">植物种类</div>
                </div>
                <div className="glass-card p-3 text-center">
                  <div className="text-2xl font-bold font-serif-sc text-purple-400">
                    {greenlandDevices.length}
                  </div>
                  <div className="text-xs text-slate-500 mt-1">设备数量</div>
                </div>
              </div>

              <div className="glass-card p-4">
                <h3 className="text-sm font-semibold text-slate-200 mb-3 flex items-center gap-2">
                  <User className="w-4 h-4 text-forest-400" />
                  基本信息
                </h3>
                <div className="space-y-2.5 text-sm">
                  <div className="flex justify-between">
                    <span className="text-slate-500">详细地址</span>
                    <span className="text-slate-300 text-right max-w-[60%]">{greenland.address}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">所属区域</span>
                    <span className="text-slate-300">{district?.name}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">养护标准</span>
                    <span className="text-slate-300">{standard?.name || '-'}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">养护负责人</span>
                    <span className="text-slate-300 flex items-center gap-1.5">
                      {manager?.avatar && (
                        <img src={manager.avatar} className="w-5 h-5 rounded-full" alt="" />
                      )}
                      {manager?.realName || '未分配'}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">创建时间</span>
                    <span className="text-slate-300">{greenland.createdAt.slice(0, 10)}</span>
                  </div>
                  <div className="flex justify-between items-start">
                    <span className="text-slate-500 pt-0.5">GPS坐标</span>
                    <span className="text-slate-300 text-right font-mono text-xs">
                      {greenland.coordinates.map(c => `(${c[1].toFixed(4)}, ${c[0].toFixed(4)})`).join(', ')}
                    </span>
                  </div>
                </div>
              </div>

              <div className="glass-card p-4">
                <h3 className="text-sm font-semibold text-slate-200 mb-3 flex items-center gap-2">
                  <Trees className="w-4 h-4 text-forest-400" />
                  植物清单 ({greenlandPlants.length})
                </h3>
                <div className="grid grid-cols-2 gap-2">
                  {greenlandPlants.slice(0, 8).map(p => {
                    const IconC = getPlantCategoryIcon(p.category);
                    return (
                      <div
                        key={p.id}
                        className="flex items-center gap-2 p-2 rounded-lg bg-slate-800/50 border border-slate-700/40 hover:bg-slate-800 transition-colors"
                      >
                        <div className="w-8 h-8 rounded-lg bg-forest-500/15 flex items-center justify-center shrink-0">
                          <IconC className="w-4 h-4 text-forest-400" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="text-sm text-slate-200 font-medium truncate">{p.name}</div>
                          <div className="text-xs text-slate-500">{getPlantCategoryName(p.category)}</div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="glass-card p-4">
                <h3 className="text-sm font-semibold text-slate-200 mb-3 flex items-center gap-2">
                  <Gauge className="w-4 h-4 text-blue-400" />
                  设备状态
                </h3>
                <div className="space-y-2">
                  {greenlandDevices.slice(0, 6).map(d => (
                    <div
                      key={d.id}
                      className="flex items-center justify-between p-2 rounded-lg bg-slate-800/40 border border-slate-700/30"
                    >
                      <div className="flex items-center gap-2">
                        <div className={cn(
                          'w-2 h-2 rounded-full',
                          d.status === 'online' ? 'bg-emerald-500' : d.status === 'fault' ? 'bg-red-500' : 'bg-amber-500'
                        )} />
                        <span className="text-sm text-slate-300">{d.name}</span>
                      </div>
                      <StatusBadge status={d.status} type="device" />
                    </div>
                  ))}
                  {greenlandDevices.length === 0 && (
                    <div className="text-xs text-slate-500 text-center py-4">暂无设备</div>
                  )}
                </div>
              </div>
            </>
          )}
        </div>

        <div className="shrink-0 p-4 border-t border-slate-700/50 bg-slate-900/80">
          <div className="grid grid-cols-2 gap-3">
            <button
              onClick={onClose}
              className="btn-secondary"
            >
              关闭
            </button>
            <button
              onClick={() => onNavigate(greenland.id)}
              className="btn-primary"
            >
              <Eye className="w-4 h-4" />
              查看详情
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function GreenlandList() {
  const navigate = useNavigate();
  const [viewMode, setViewMode] = useState<'map' | 'table'>('map');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(15);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [records, setRecords] = useState<Greenland[]>([]);
  const [loading, setLoading] = useState(false);
  const [stats, setStats] = useState<GreenlandStats>({ totalCount: 0, totalArea: 0 });

  const [search, setSearch] = useState('');
  const [districtFilter, setDistrictFilter] = useState<number | ''>('');
  const [plantFilter, setPlantFilter] = useState<number | ''>('');
  const [plantCategoryFilter, setPlantCategoryFilter] = useState<Plant['category'] | ''>('');
  const [healthFilter, setHealthFilter] = useState<string>('');
  const [areaRange, setAreaRange] = useState<{ min: string; max: string }>({ min: '', max: '' });
  const [standardFilter, setStandardFilter] = useState<number | ''>('');

  const [selectedDetail, setSelectedDetail] = useState<Greenland | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);

  const debouncedSearch = useDebounce(search, 300);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const params: Record<string, any> = {
        page,
        pageSize,
      };

      if (debouncedSearch) params.keyword = debouncedSearch;
      if (districtFilter) params.districtId = districtFilter;
      if (plantFilter) params.plantId = plantFilter;
      if (plantCategoryFilter) params.plantCategory = plantCategoryFilter;
      if (healthFilter) {
        const [min, max] = healthFilter.split('-').map(Number);
        params.healthMin = min;
        params.healthMax = max;
      }
      if (areaRange.min) params.areaMin = Number(areaRange.min);
      if (areaRange.max) params.areaMax = Number(areaRange.max);
      if (standardFilter) params.standardId = standardFilter;

      const res = await api.get<GreenlandListResponse>('/greenlands', params);
      const data = res.data;
      if (data) {
        setRecords(data.records || []);
        setTotal(data.total || 0);
        setTotalPages(data.totalPages || Math.ceil((data.total || 0) / pageSize));
        setStats(data.stats || { totalCount: data.total || 0, totalArea: 0 });
      }
    } catch (error) {
      Toast.error(getErrorMessage(error, '获取绿地列表失败'));
    } finally {
      setLoading(false);
    }
  }, [page, pageSize, debouncedSearch, districtFilter, plantFilter, plantCategoryFilter, healthFilter, areaRange, standardFilter]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  useEffect(() => {
    setPage(1);
  }, [debouncedSearch, districtFilter, plantFilter, plantCategoryFilter, healthFilter, areaRange, standardFilter, pageSize]);

  const clearFilters = () => {
    setSearch('');
    setDistrictFilter('');
    setPlantFilter('');
    setPlantCategoryFilter('');
    setHealthFilter('');
    setAreaRange({ min: '', max: '' });
    setStandardFilter('');
    setPage(1);
  };

  const handleExport = () => {
    Toast.info('导出功能开发中');
  };

  const handleOpenDetail = async (g: Greenland) => {
    setSelectedDetail(g);
    setDetailLoading(true);
    try {
      await api.get(`/greenlands/${g.id}`);
    } catch {
    } finally {
      setDetailLoading(false);
    }
  };

  const mapCenter: [number, number] = [39.904, 116.407];

  const hasActiveFilter = !!(search || districtFilter || plantFilter || plantCategoryFilter || healthFilter || areaRange.min || areaRange.max || standardFilter);

  return (
    <div className="min-h-screen bg-[#0a0f1c] bg-dots">
      <div className="absolute inset-0 bg-gradient-to-b from-forest-950/15 via-transparent to-transparent pointer-events-none" />

      <div className="relative p-4 max-w-[1920px] mx-auto">
        <div className="flex items-center justify-between mb-4 flex-wrap gap-3">
          <div>
            <h1 className="text-2xl font-bold gradient-text font-serif-sc">绿地管理</h1>
            <p className="text-slate-500 text-sm mt-1">
              {loading ? (
                <span className="inline-flex items-center gap-2">
                  <span className="w-10 h-4 bg-slate-700/50 animate-pulse rounded inline-block" />
                  <span className="w-16 h-4 bg-slate-700/50 animate-pulse rounded inline-block" />
                </span>
              ) : (
                <>共 <span className="text-forest-400 font-semibold">{stats.totalCount}</span> 块绿化区域 · 总面积 <span className="text-forest-400 font-semibold">{stats.totalArea.toLocaleString()}</span> ㎡</>
              )}
            </p>
          </div>
          <div className="flex items-center gap-3">
            {hasActiveFilter && (
              <button
                onClick={clearFilters}
                className="btn-secondary !px-3"
              >
                <RotateCcw className="w-4 h-4" />
                重置筛选
              </button>
            )}
            <button onClick={handleExport} className="btn-secondary">
              <Download className="w-4 h-4" />
              导出Excel
            </button>
            <button className="btn-primary">
              <Plus className="w-4 h-4" />
              新增绿地
            </button>
          </div>
        </div>

        <DataCard
          className="mb-4"
          headerClassName="!py-3"
          bodyClassName="!p-0"
        >
          <div className="p-4 flex flex-wrap items-center gap-3">
            <div className="relative flex-1 min-w-[240px]">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
              <input
                value={search}
                onChange={e => setSearch(e.target.value)}
                type="text"
                placeholder="搜索绿地名称、地址..."
                className="input-field pl-9"
              />
            </div>

            <select
              value={districtFilter}
              onChange={e => setDistrictFilter(e.target.value ? Number(e.target.value) : '')}
              className="select-field w-40"
            >
              <option value="">全部区域</option>
              {districts.map(d => (
                <option key={d.id} value={d.id}>{d.name}</option>
              ))}
            </select>

            <select
              value={plantFilter}
              onChange={e => setPlantFilter(e.target.value ? Number(e.target.value) : '')}
              className="select-field w-40"
            >
              <option value="">植物品种</option>
              {plants.map(p => (
                <option key={p.id} value={p.id}>{p.name}</option>
              ))}
            </select>

            <select
              value={plantCategoryFilter}
              onChange={e => setPlantCategoryFilter(e.target.value as Plant['category'] | '')}
              className="select-field w-36"
            >
              <option value="">植物类型</option>
              <option value="tree">乔木</option>
              <option value="shrub">灌木</option>
              <option value="flower">花卉</option>
              <option value="lawn">草坪</option>
            </select>

            <select
              value={healthFilter}
              onChange={e => setHealthFilter(e.target.value)}
              className="select-field w-36"
            >
              <option value="">健康等级</option>
              <option value="90-100">优秀 (90+)</option>
              <option value="75-89">良好 (75-89)</option>
              <option value="60-74">一般 (60-74)</option>
              <option value="0-59">较差 ({'<'}60)</option>
            </select>

            <select
              value={standardFilter}
              onChange={e => setStandardFilter(e.target.value ? Number(e.target.value) : '')}
              className="select-field w-44"
            >
              <option value="">养护标准</option>
              {careStandards.map(c => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>

            <div className="flex items-center gap-2 px-3 py-2 bg-slate-900/80 border border-slate-700/70 rounded-lg">
              <Filter className="w-4 h-4 text-slate-500" />
              <span className="text-xs text-slate-500">面积</span>
              <input
                type="number"
                value={areaRange.min}
                onChange={e => setAreaRange(prev => ({ ...prev, min: e.target.value }))}
                className="w-16 bg-transparent border-b border-slate-600 text-sm text-slate-300 text-center focus:outline-none focus:border-forest-500"
                placeholder="最小"
              />
              <span className="text-slate-500">~</span>
              <input
                type="number"
                value={areaRange.max}
                onChange={e => setAreaRange(prev => ({ ...prev, max: e.target.value }))}
                className="w-16 bg-transparent border-b border-slate-600 text-sm text-slate-300 text-center focus:outline-none focus:border-forest-500"
                placeholder="最大"
              />
              <span className="text-xs text-slate-500">㎡</span>
            </div>

            <div className="ml-auto flex items-center gap-1 p-1 bg-slate-900/60 rounded-xl border border-slate-700/50">
              <button
                onClick={() => setViewMode('map')}
                className={cn(
                  'flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium transition-all',
                  viewMode === 'map'
                    ? 'bg-gradient-to-r from-forest-600 to-emerald-600 text-white shadow-md'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
                )}
              >
                <MapIcon className="w-4 h-4" />
                地图视图
              </button>
              <button
                onClick={() => setViewMode('table')}
                className={cn(
                  'flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium transition-all',
                  viewMode === 'table'
                    ? 'bg-gradient-to-r from-forest-600 to-emerald-600 text-white shadow-md'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
                )}
              >
                <TableIcon className="w-4 h-4" />
                表格视图
              </button>
            </div>
          </div>
        </DataCard>

        {viewMode === 'map' ? (
          <DataCard className="overflow-hidden" bodyClassName="!p-0" showExpand showRefresh refresh={fetchData}>
            <div className="relative" style={{ height: 'calc(100vh - 280px)', minHeight: 520 }}>
              {loading && (
                <div className="absolute inset-0 z-[999] bg-slate-900/70 backdrop-blur-sm flex items-center justify-center">
                  <div className="flex flex-col items-center gap-3">
                    <div className="w-10 h-10 border-3 border-forest-500 border-t-transparent rounded-full animate-spin" />
                    <div className="text-sm text-slate-400">加载地图数据中...</div>
                  </div>
                </div>
              )}
              <MapContainer
                center={mapCenter}
                zoom={12}
                style={{ height: '100%', width: '100%', zIndex: 1 }}
              >
                <TileLayer
                  url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
                  attribution='&copy; OpenStreetMap &copy; CARTO'
                />

                {records.map(g => {
                  const color = getHealthColor(g.healthIndex);
                  const latlngs = g.coordinates.map(c => [c[1], c[0]] as [number, number]);
                  const district = districts.find(d => d.id === g.districtId);
                  const manager = users.find(u => u.id === g.managerId);

                  return (
                    <Polygon
                      key={g.id}
                      positions={latlngs}
                      pathOptions={{
                        color,
                        fillColor: color,
                        fillOpacity: 0.4,
                        weight: 2,
                        opacity: 0.9,
                      }}
                      eventHandlers={{
                        click: () => handleOpenDetail(g),
                      }}
                    >
                      <Tooltip direction="top" offset={[0, -8]} opacity={0.95}>
                        <div className="text-sm py-0.5">
                          <div className="font-bold text-slate-800 mb-1">{g.name}</div>
                          <div className="text-xs text-slate-600 flex items-center gap-1">
                            <Droplet className="w-3 h-3" />
                            面积: {g.area.toLocaleString()} ㎡
                          </div>
                          <div className="text-xs text-slate-600 flex items-center gap-1 mt-0.5">
                            <User className="w-3 h-3" />
                            {manager?.realName || '未分配'}
                          </div>
                          <div className="text-xs text-slate-600 flex items-center gap-1 mt-0.5">
                            <Badge
                              variant={getHealthVariant(g.healthIndex)}
                              size="sm"
                              dot
                            >
                              健康 {g.healthIndex}
                            </Badge>
                          </div>
                          {district && (
                            <div className="text-xs text-slate-500 mt-0.5">{district.name}</div>
                          )}
                        </div>
                      </Tooltip>
                    </Polygon>
                  );
                })}

                {records.flatMap(g =>
                  devices
                    .filter(d => d.greenlandId === g.id)
                    .filter(d => d.type === 'valve' || d.type === 'moisture_sensor' || d.type === 'flow_sensor')
                    .slice(0, 2)
                    .map(d => (
                      <Marker
                        key={d.id}
                        position={[d.location.lat, d.location.lng]}
                        icon={customIcon(
                          d.type === 'valve' ? 'valve' : 'sensor',
                          d.status
                        )}
                      >
                        <Popup>
                          <div className="text-sm">
                            <div className="font-semibold text-slate-800">{d.name}</div>
                            <div className="text-xs text-slate-500 mt-1">
                              {d.status === 'online' ? '在线' : d.status === 'fault' ? '故障' : '离线'}
                            </div>
                          </div>
                        </Popup>
                      </Marker>
                    ))
                )}
              </MapContainer>

              <div className="absolute bottom-4 left-4 z-[1000] glass-card p-3 space-y-2">
                <div className="text-xs font-semibold text-slate-300 mb-2">健康度图例</div>
                {[
                  { label: '优秀 (90+)', color: '#10b981' },
                  { label: '良好 (75-89)', color: '#3b82f6' },
                  { label: '一般 (60-74)', color: '#f59e0b' },
                  { label: '较差 (<60)', color: '#ef4444' },
                ].map(item => (
                  <div key={item.label} className="flex items-center gap-2">
                    <div className="w-4 h-4 rounded" style={{ backgroundColor: item.color, opacity: 0.7 }} />
                    <span className="text-xs text-slate-400">{item.label}</span>
                  </div>
                ))}
                <div className="divider my-2" />
                <div className="flex items-center gap-2">
                  <div className="w-4 h-4 rounded-full flex items-center justify-center text-[10px] bg-blue-500/20 border border-blue-500">💧</div>
                  <span className="text-xs text-slate-400">阀门/传感器</span>
                </div>
              </div>

              <div className="absolute top-4 right-4 z-[1000] glass-card px-4 py-2">
                <div className="flex items-center gap-4 text-xs">
                  <span className="text-slate-400">显示绿地: <span className="text-forest-400 font-semibold">{records.length}</span> 块</span>
                  <span className="text-slate-500">|</span>
                  <span className="text-slate-400">设备: <span className="text-blue-400 font-semibold">{records.reduce((s, g) => s + devices.filter(d => d.greenlandId === g.id).length, 0)}</span> 个</span>
                </div>
              </div>
            </div>
          </DataCard>
        ) : (
          <DataCard className="overflow-hidden" bodyClassName="!p-0" showExpand>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="table-header">
                    <th className="table-cell text-left text-slate-400 font-semibold">编号</th>
                    <th className="table-cell text-left text-slate-400 font-semibold">名称</th>
                    <th className="table-cell text-left text-slate-400 font-semibold">所属区域</th>
                    <th className="table-cell text-right text-slate-400 font-semibold">面积(㎡)</th>
                    <th className="table-cell text-center text-slate-400 font-semibold">植物种类</th>
                    <th className="table-cell text-left text-slate-400 font-semibold">负责人</th>
                    <th className="table-cell text-center text-slate-400 font-semibold">健康指数</th>
                    <th className="table-cell text-center text-slate-400 font-semibold">养护标准</th>
                    <th className="table-cell text-center text-slate-400 font-semibold">操作</th>
                  </tr>
                </thead>
                <tbody>
                  {loading ? (
                    Array.from({ length: 8 }).map((_, i) => (
                      <tr key={i} className="table-row">
                        {Array.from({ length: 9 }).map((_, j) => (
                          <td key={j} className="table-cell">
                            <div className="h-5 bg-slate-700/40 animate-pulse rounded" style={{ animationDelay: `${(i + j) * 40}ms` }} />
                          </td>
                        ))}
                      </tr>
                    ))
                  ) : (
                    records.map((g, idx) => {
                      const district = districts.find(d => d.id === g.districtId);
                      const manager = users.find(u => u.id === g.managerId);
                      const plantCount = g.plantIds.length;
                      const standard = careStandards.find(c => c.id === g.standardId);
                      const healthColor = getHealthColor(g.healthIndex);
                      const isDanger = g.healthIndex < 60;

                      return (
                        <tr
                          key={g.id}
                          className={cn(
                            'table-row cursor-pointer group',
                            isDanger && 'bg-red-500/5'
                          )}
                          style={{ animationDelay: `${idx * 30}ms` }}
                          onClick={() => navigate(`/greenland/${g.id}`)}
                        >
                          <td className="table-cell font-mono text-xs text-slate-500">
                            GL-{String(g.id).padStart(4, '0')}
                          </td>
                          <td className="table-cell">
                            <div className="flex items-center gap-3">
                              <div
                                className="w-11 h-11 rounded-xl bg-cover bg-center border border-slate-700/50 shrink-0 group-hover:scale-105 transition-transform"
                                style={{
                                  backgroundImage: `url(https://picsum.photos/seed/greenland${g.id}/100/100)`,
                                }}
                              />
                              <div className="min-w-0">
                                <div className={cn(
                                  'font-medium text-slate-200 group-hover:text-forest-400 transition-colors truncate',
                                  isDanger && 'text-red-300'
                                )}>
                                  {g.name}
                                </div>
                                <div className="text-xs text-slate-500 truncate max-w-[200px]">
                                  {g.address}
                                </div>
                              </div>
                            </div>
                          </td>
                          <td className="table-cell">
                            <Badge variant="info" size="sm">
                              <MapPin className="w-3 h-3" />
                              {district?.name}
                            </Badge>
                          </td>
                          <td className="table-cell text-right font-mono text-slate-200">
                            {g.area.toLocaleString()}
                          </td>
                          <td className="table-cell text-center">
                            <span className="inline-flex items-center justify-center px-2 py-0.5 rounded-md bg-purple-500/15 text-purple-400 text-sm font-semibold">
                              {plantCount}
                            </span>
                          </td>
                          <td className="table-cell">
                            <div className="flex items-center gap-2">
                              {manager?.avatar && (
                                <img src={manager.avatar} className="w-6 h-6 rounded-full border border-slate-700" alt="" />
                              )}
                              <span className="text-slate-300 text-sm">{manager?.realName || '未分配'}</span>
                            </div>
                          </td>
                          <td className="table-cell">
                            <div className="flex items-center justify-center gap-2 min-w-[140px]">
                              <div className="flex-1 max-w-[80px] h-2 bg-slate-700/60 rounded-full overflow-hidden">
                                <div
                                  className="h-full rounded-full transition-all duration-700"
                                  style={{
                                    width: `${g.healthIndex}%`,
                                    backgroundColor: healthColor,
                                    boxShadow: `0 0 8px ${healthColor}60`,
                                  }}
                                />
                              </div>
                              <span
                                className={cn(
                                  'font-bold text-sm tabular-nums min-w-[32px]',
                                  isDanger && 'text-red-400 animate-pulse-slow'
                                )}
                                style={{ color: !isDanger ? healthColor : undefined }}
                              >
                                {g.healthIndex}
                              </span>
                            </div>
                          </td>
                          <td className="table-cell text-center">
                            <span className="text-xs text-slate-400">{standard?.level ? { basic: '四级', standard: '三级', premium: '二级', elite: '一级' }[standard.level] : '-'}</span>
                          </td>
                          <td className="table-cell">
                            <div className="flex items-center justify-center gap-1" onClick={e => e.stopPropagation()}>
                              <button
                                onClick={() => handleOpenDetail(g)}
                                className="p-1.5 rounded-lg text-slate-400 hover:text-blue-400 hover:bg-blue-500/15 transition-all"
                                title="快速预览"
                              >
                                <Eye className="w-4 h-4" />
                              </button>
                              <button
                                onClick={() => navigate(`/greenland/${g.id}`)}
                                className="p-1.5 rounded-lg text-slate-400 hover:text-forest-400 hover:bg-forest-500/15 transition-all"
                                title="查看详情"
                              >
                                <ChevronRight className="w-4 h-4" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                  {!loading && records.length === 0 && (
                    <tr>
                      <td colSpan={9} className="py-20 text-center text-slate-500">
                        暂无符合条件的绿地数据
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            <Pagination
              page={page}
              pageSize={pageSize}
              total={total}
              totalPages={totalPages}
              onPageChange={setPage}
              onPageSizeChange={(s) => { setPageSize(s); setPage(1); }}
            />
          </DataCard>
        )}
      </div>

      <DetailDrawer
        greenland={selectedDetail}
        loading={detailLoading}
        onClose={() => setSelectedDetail(null)}
        onNavigate={(id) => {
          setSelectedDetail(null);
          navigate(`/greenland/${id}`);
        }}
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
    <div className="flex items-center justify-between px-5 py-3.5 border-t border-slate-700/40 bg-slate-800/30">
      <div className="flex items-center gap-4">
        <div className="text-sm text-slate-500">
          共 <span className="text-slate-300 font-semibold">{total}</span> 条记录，
          第 <span className="text-slate-300 font-semibold">{page}</span> / {totalPages || 1} 页
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs text-slate-500">每页</span>
          <select
            value={pageSize}
            onChange={(e) => onPageSizeChange(Number(e.target.value))}
            className="px-2 py-1 rounded-lg bg-slate-800 border border-slate-700 text-xs text-slate-300 focus:outline-none focus:ring-2 focus:ring-forest-500/50"
          >
            {[15, 30, 50].map(s => <option key={s} value={s}>{s}条</option>)}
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
