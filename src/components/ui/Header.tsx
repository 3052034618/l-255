import { useState, useEffect, useRef } from 'react';
import {
  Search,
  Bell,
  Sun,
  Cloud,
  CloudRain,
  CloudSnow,
  Wind,
  Clock,
  ChevronDown,
  MapPin,
  Flower2,
  Calendar,
  SlidersHorizontal,
  User,
  LogOut,
  Settings as SettingsIcon,
  UserCircle,
  X,
  Check,
  FilterX,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useLocation } from 'react-router-dom';
import { useAuthStore } from '@/store/authStore';
import { useAppStore } from '@/store/appStore';
import { districts, plants } from '@/data/mockData';
import { cn } from '@/lib/utils';

const BREADCRUMB_MAP: Record<string, { label: string; parent?: string }> = {
  '/dashboard': { label: '首页大屏' },
  '/greenland': { label: '绿地管理', parent: '/greenland' },
  '/plants': { label: '植物台账', parent: '/greenland' },
  '/workorders': { label: '养护作业' },
  '/pest-disease': { label: '病虫害' },
  '/equipment': { label: '设备台账', parent: '/equipment' },
  '/equipment/repair': { label: '维修工单', parent: '/equipment' },
  '/cost': { label: '成本中心' },
  '/system/users': { label: '用户管理', parent: '/system' },
  '/system/permissions': { label: '权限管理', parent: '/system' },
};

const PARENT_LABELS: Record<string, string> = {
  '/greenland': '绿地资源',
  '/equipment': '设备管理',
  '/system': '系统设置',
};

const WEATHER_OPTIONS = [
  { type: 'sunny', icon: Sun, temp: 28, desc: '晴', color: 'text-amber-400' },
  { type: 'cloudy', icon: Cloud, temp: 24, desc: '多云', color: 'text-slate-300' },
  { type: 'rainy', icon: CloudRain, temp: 20, desc: '小雨', color: 'text-blue-400' },
  { type: 'snowy', icon: CloudSnow, temp: -2, desc: '小雪', color: 'text-cyan-300' },
] as const;

export default function Header() {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, logout } = useAuthStore();
  const {
    filters,
    setDistrictFilter,
    setPlantFilter,
    setDateRange,
    setSearchKeyword,
    resetFilters,
    notifications,
    unreadCount,
    markAsRead,
    markAllAsRead,
  } = useAppStore();

  const [currentTime, setCurrentTime] = useState(new Date());
  const [showDistrictDropdown, setShowDistrictDropdown] = useState(false);
  const [showPlantDropdown, setShowPlantDropdown] = useState(false);
  const [showNotificationPanel, setShowNotificationPanel] = useState(false);
  const [showUserDropdown, setShowUserDropdown] = useState(false);
  const [showFilters, setShowFilters] = useState(false);
  const [searchValue, setSearchValue] = useState(filters.searchKeyword);
  const [startDate, setStartDate] = useState(filters.dateRange?.start || '');
  const [endDate, setEndDate] = useState(filters.dateRange?.end || '');

  const weather = WEATHER_OPTIONS[0];
  const WeatherIcon = weather.icon;

  const districtRef = useRef<HTMLDivElement>(null);
  const plantRef = useRef<HTMLDivElement>(null);
  const notifRef = useRef<HTMLDivElement>(null);
  const userRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (districtRef.current && !districtRef.current.contains(e.target as Node)) {
        setShowDistrictDropdown(false);
      }
      if (plantRef.current && !plantRef.current.contains(e.target as Node)) {
        setShowPlantDropdown(false);
      }
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setShowNotificationPanel(false);
      }
      if (userRef.current && !userRef.current.contains(e.target as Node)) {
        setShowUserDropdown(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  useEffect(() => {
    const debounce = setTimeout(() => {
      setSearchKeyword(searchValue);
    }, 300);
    return () => clearTimeout(debounce);
  }, [searchValue, setSearchKeyword]);

  const getBreadcrumbs = () => {
    const current = BREADCRUMB_MAP[location.pathname];
    if (!current) return [{ label: '首页', path: '/dashboard' }];

    const crumbs: { label: string; path?: string }[] = [{ label: '首页', path: '/dashboard' }];
    if (current.parent) {
      crumbs.push({ label: PARENT_LABELS[current.parent] || '', path: current.parent });
    }
    crumbs.push({ label: current.label, path: location.pathname });
    return crumbs.filter(c => c.label);
  };

  const breadcrumbs = getBreadcrumbs();

  const toggleDistrict = (id: number) => {
    const exists = filters.districtIds.includes(id);
    setDistrictFilter(exists ? filters.districtIds.filter(i => i !== id) : [...filters.districtIds, id]);
  };

  const togglePlant = (id: number) => {
    const exists = filters.plantIds.includes(id);
    setPlantFilter(exists ? filters.plantIds.filter(i => i !== id) : [...filters.plantIds, id]);
  };

  const handleDateApply = () => {
    if (startDate && endDate) {
      setDateRange({ start: startDate, end: endDate });
    } else if (!startDate && !endDate) {
      setDateRange(null);
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/login', { replace: true });
  };

  const formatTime = (date: Date) => {
    return date.toLocaleTimeString('zh-CN', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false,
    });
  };

  const formatDateStr = (date: Date) => {
    return date.toLocaleDateString('zh-CN', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      weekday: 'long',
    });
  };

  const hasActiveFilters =
    filters.districtIds.length > 0 ||
    filters.plantIds.length > 0 ||
    filters.dateRange !== null ||
    filters.searchKeyword !== '';

  return (
    <header className="flex flex-col bg-slate-900/80 backdrop-blur-xl border-b border-slate-700/50 sticky top-0 z-40">
      <div className="flex items-center gap-4 px-6 py-3">
        <nav className="flex items-center gap-2 text-sm">
          {breadcrumbs.map((crumb, idx) => (
            <div key={idx} className="flex items-center gap-2">
              {idx > 0 && <span className="text-slate-600">/</span>}
              {idx === breadcrumbs.length - 1 ? (
                <span className="text-forest-400 font-medium">{crumb.label}</span>
              ) : (
                <button
                  onClick={() => crumb.path && navigate(crumb.path)}
                  className="text-slate-400 hover:text-slate-200 transition-colors"
                >
                  {crumb.label}
                </button>
              )}
            </div>
          ))}
        </nav>

        <div className="flex-1 flex items-center justify-center max-w-md mx-auto">
          <div className="relative w-full">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
            <input
              type="text"
              value={searchValue}
              onChange={e => setSearchValue(e.target.value)}
              placeholder="搜索绿地、工单、设备..."
              className="w-full pl-10 pr-4 py-2 bg-slate-800/60 border border-slate-700/50 rounded-xl text-sm text-slate-200 placeholder-slate-500 focus:outline-none focus:border-forest-500/50 focus:ring-2 focus:ring-forest-500/20 transition-all"
            />
            {searchValue && (
              <button
                onClick={() => setSearchValue('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="hidden md:flex items-center gap-3 px-3 py-1.5 rounded-xl bg-slate-800/50 border border-slate-700/40">
            <WeatherIcon className={cn('w-5 h-5', weather.color)} />
            <div className="flex flex-col leading-tight">
              <span className="text-sm font-semibold text-slate-200">
                {weather.temp}°C {weather.desc}
              </span>
              <span className="text-[11px] text-slate-500 flex items-center gap-1">
                <Wind className="w-3 h-3" /> 东南风 3级 · 湿度 65%
              </span>
            </div>
          </div>

          <div className="hidden lg:flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-800/50 border border-slate-700/40">
            <Clock className="w-4 h-4 text-forest-400" />
            <div className="flex flex-col leading-tight">
              <span className="text-sm font-mono font-semibold text-slate-200 tabular-nums">
                {formatTime(currentTime)}
              </span>
              <span className="text-[11px] text-slate-500">{formatDateStr(currentTime)}</span>
            </div>
          </div>

          <div className="relative" ref={notifRef}>
            <button
              onClick={() => setShowNotificationPanel(!showNotificationPanel)}
              className="relative p-2.5 rounded-xl bg-slate-800/50 border border-slate-700/40 text-slate-400 hover:text-slate-200 hover:bg-slate-800 transition-all"
            >
              <Bell className="w-5 h-5" />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] flex items-center justify-center px-1 text-[10px] font-bold text-white bg-red-500 rounded-full animate-pulse-red">
                  {unreadCount > 99 ? '99+' : unreadCount}
                </span>
              )}
            </button>

            {showNotificationPanel && (
              <div className="absolute right-0 mt-2 w-96 max-h-[480px] bg-slate-800 border border-slate-700/60 rounded-2xl shadow-2xl shadow-black/40 overflow-hidden animate-fade-in-up z-50">
                <div className="flex items-center justify-between px-4 py-3 border-b border-slate-700/50 bg-slate-800/80">
                  <span className="font-semibold text-slate-200">通知中心</span>
                  {unreadCount > 0 && (
                    <button
                      onClick={() => markAllAsRead()}
                      className="text-xs text-forest-400 hover:text-forest-300 transition-colors"
                    >
                      全部已读
                    </button>
                  )}
                </div>
                <div className="overflow-y-auto max-h-[400px] scrollbar-thin">
                  {notifications.length === 0 ? (
                    <div className="py-12 text-center text-slate-500">
                      <Bell className="w-12 h-12 mx-auto mb-3 opacity-30" />
                      <p className="text-sm">暂无通知</p>
                    </div>
                  ) : (
                    notifications.slice(0, 20).map(notif => (
                      <div
                        key={notif.id}
                        onClick={() => !notif.read && markAsRead(notif.id)}
                        className={cn(
                          'px-4 py-3 border-b border-slate-700/30 cursor-pointer transition-colors hover:bg-slate-700/30',
                          !notif.read && 'bg-forest-900/20'
                        )}
                      >
                        <div className="flex items-start gap-3">
                          {!notif.read && (
                            <span className="mt-2 w-2 h-2 rounded-full bg-forest-400 flex-shrink-0" />
                          )}
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between gap-2">
                              <span className={cn('text-sm font-medium', !notif.read ? 'text-slate-100' : 'text-slate-300')}>
                                {notif.title}
                              </span>
                              <span className="text-[10px] text-slate-500 flex-shrink-0">
                                {new Date(notif.timestamp).toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' })}
                              </span>
                            </div>
                            <p className="mt-1 text-xs text-slate-500 line-clamp-2">{notif.message}</p>
                          </div>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>

          <div className="relative" ref={userRef}>
            <button
              onClick={() => setShowUserDropdown(!showUserDropdown)}
              className="flex items-center gap-2 p-1 pr-3 rounded-xl bg-slate-800/50 border border-slate-700/40 hover:bg-slate-800 transition-all"
            >
              {user?.avatar ? (
                <img
                  src={user.avatar}
                  alt={user.realName}
                  className="w-8 h-8 rounded-lg object-cover"
                />
              ) : (
                <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-forest-500 to-forest-700 flex items-center justify-center">
                  <User className="w-4 h-4 text-white" />
                </div>
              )}
              <span className="hidden sm:block text-sm text-slate-300">{user?.realName || '用户'}</span>
              <ChevronDown className="w-4 h-4 text-slate-500" />
            </button>

            {showUserDropdown && (
              <div className="absolute right-0 mt-2 w-56 bg-slate-800 border border-slate-700/60 rounded-2xl shadow-2xl shadow-black/40 overflow-hidden animate-fade-in-up z-50">
                <div className="px-4 py-3 border-b border-slate-700/50 bg-slate-800/80">
                  <div className="font-semibold text-slate-200">{user?.realName}</div>
                  <div className="text-xs text-slate-500 mt-0.5">@{user?.username}</div>
                </div>
                <div className="py-1">
                  <button className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-slate-300 hover:bg-slate-700/40 hover:text-white transition-colors">
                    <UserCircle className="w-4 h-4" />
                    个人中心
                  </button>
                  <button className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-slate-300 hover:bg-slate-700/40 hover:text-white transition-colors">
                    <SettingsIcon className="w-4 h-4" />
                    账号设置
                  </button>
                </div>
                <div className="border-t border-slate-700/50 py-1">
                  <button
                    onClick={handleLogout}
                    className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-red-400 hover:bg-red-500/10 transition-colors"
                  >
                    <LogOut className="w-4 h-4" />
                    退出登录
                  </button>
                </div>
              </div>
            )}
          </div>

          <button
            onClick={() => setShowFilters(!showFilters)}
            className={cn(
              'relative p-2.5 rounded-xl border transition-all',
              showFilters || hasActiveFilters
                ? 'bg-forest-600/20 border-forest-500/40 text-forest-300'
                : 'bg-slate-800/50 border-slate-700/40 text-slate-400 hover:text-slate-200 hover:bg-slate-800'
            )}
          >
            <SlidersHorizontal className="w-5 h-5" />
            {hasActiveFilters && !showFilters && (
              <span className="absolute -top-1 -right-1 w-2 h-2 rounded-full bg-forest-400" />
            )}
          </button>
        </div>
      </div>

      {showFilters && (
        <div className="flex flex-wrap items-center gap-3 px-6 py-3 border-t border-slate-700/40 bg-slate-900/50 animate-fade-in">
          <div className="relative" ref={districtRef}>
            <button
              onClick={() => setShowDistrictDropdown(!showDistrictDropdown)}
              className={cn(
                'flex items-center gap-2 px-3 py-2 rounded-xl border text-sm transition-all',
                filters.districtIds.length > 0
                  ? 'bg-forest-900/30 border-forest-600/40 text-forest-200'
                  : 'bg-slate-800/50 border-slate-700/40 text-slate-300 hover:border-slate-600'
              )}
            >
              <MapPin className="w-4 h-4" />
              <span>区域</span>
              {filters.districtIds.length > 0 && (
                <span className="px-1.5 py-0.5 rounded-md bg-forest-600/30 text-[11px] font-medium">
                  {filters.districtIds.length}
                </span>
              )}
              <ChevronDown className={cn('w-4 h-4 transition-transform', showDistrictDropdown && 'rotate-180')} />
            </button>
            {showDistrictDropdown && (
              <div className="absolute left-0 mt-2 w-56 max-h-64 overflow-y-auto bg-slate-800 border border-slate-700/60 rounded-xl shadow-2xl z-50 scrollbar-thin animate-fade-in-up">
                {districts.map(d => (
                  <button
                    key={d.id}
                    onClick={() => toggleDistrict(d.id)}
                    className="w-full flex items-center gap-3 px-3 py-2.5 text-sm text-slate-300 hover:bg-slate-700/40 transition-colors"
                  >
                    <span className={cn(
                      'w-4 h-4 rounded border flex items-center justify-center transition-colors',
                      filters.districtIds.includes(d.id)
                        ? 'bg-forest-500 border-forest-500'
                        : 'border-slate-600'
                    )}>
                      {filters.districtIds.includes(d.id) && <Check className="w-3 h-3 text-white" />}
                    </span>
                    <span>{d.name}</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="relative" ref={plantRef}>
            <button
              onClick={() => setShowPlantDropdown(!showPlantDropdown)}
              className={cn(
                'flex items-center gap-2 px-3 py-2 rounded-xl border text-sm transition-all',
                filters.plantIds.length > 0
                  ? 'bg-forest-900/30 border-forest-600/40 text-forest-200'
                  : 'bg-slate-800/50 border-slate-700/40 text-slate-300 hover:border-slate-600'
              )}
            >
              <Flower2 className="w-4 h-4" />
              <span>植物</span>
              {filters.plantIds.length > 0 && (
                <span className="px-1.5 py-0.5 rounded-md bg-forest-600/30 text-[11px] font-medium">
                  {filters.plantIds.length}
                </span>
              )}
              <ChevronDown className={cn('w-4 h-4 transition-transform', showPlantDropdown && 'rotate-180')} />
            </button>
            {showPlantDropdown && (
              <div className="absolute left-0 mt-2 w-64 max-h-72 overflow-y-auto bg-slate-800 border border-slate-700/60 rounded-xl shadow-2xl z-50 scrollbar-thin animate-fade-in-up">
                {plants.map(p => (
                  <button
                    key={p.id}
                    onClick={() => togglePlant(p.id)}
                    className="w-full flex items-center gap-3 px-3 py-2 text-sm text-slate-300 hover:bg-slate-700/40 transition-colors"
                  >
                    <span className={cn(
                      'w-4 h-4 rounded border flex items-center justify-center transition-colors',
                      filters.plantIds.includes(p.id)
                        ? 'bg-forest-500 border-forest-500'
                        : 'border-slate-600'
                    )}>
                      {filters.plantIds.includes(p.id) && <Check className="w-3 h-3 text-white" />}
                    </span>
                    <div className="flex-1 text-left min-w-0">
                      <div className="truncate">{p.name}</div>
                      <div className="text-[11px] text-slate-500 truncate">{p.scientificName}</div>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-800/50 border border-slate-700/40">
            <Calendar className="w-4 h-4 text-slate-500" />
            <input
              type="date"
              value={startDate}
              onChange={e => setStartDate(e.target.value)}
              className="bg-transparent text-sm text-slate-300 focus:outline-none w-[120px]"
            />
            <span className="text-slate-600">~</span>
            <input
              type="date"
              value={endDate}
              onChange={e => setEndDate(e.target.value)}
              className="bg-transparent text-sm text-slate-300 focus:outline-none w-[120px]"
            />
            <button
              onClick={handleDateApply}
              className="ml-1 px-2 py-1 text-xs rounded-md bg-forest-600/30 text-forest-300 hover:bg-forest-600/50 transition-colors"
            >
              应用
            </button>
          </div>

          <div className="flex-1" />

          {hasActiveFilters && (
            <button
              onClick={() => {
                resetFilters();
                setSearchValue('');
                setStartDate('');
                setEndDate('');
              }}
              className="flex items-center gap-2 px-3 py-2 rounded-xl text-sm text-slate-400 hover:text-slate-200 hover:bg-slate-800/50 transition-colors"
            >
              <FilterX className="w-4 h-4" />
              重置筛选
            </button>
          )}
        </div>
      )}
    </header>
  );
}
