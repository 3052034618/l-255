import { useState, useEffect, ReactNode } from 'react';
import { Outlet, useNavigate, useLocation, NavLink } from 'react-router-dom';
import { 
  TreeDeciduous, 
  LayoutDashboard, 
  Map, 
  Leaf, 
  ClipboardList, 
  Bug, 
  Cpu, 
  Wrench, 
  DollarSign, 
  Users, 
  ShieldCheck,
  ChevronLeft,
  ChevronRight,
  Bell,
  Search,
  User,
  LogOut,
  Settings,
  ChevronDown,
  Menu,
  X
} from 'lucide-react';
import { useAuthStore } from '../store/authStore';
import { cn } from '../lib/utils';

interface MenuItem {
  path: string;
  label: string;
  icon: React.ElementType;
}

interface MenuGroup {
  label: string;
  items: MenuItem[];
}

const menuGroups: MenuGroup[] = [
  {
    label: '概览',
    items: [
      { path: '/dashboard', label: '数据看板', icon: LayoutDashboard },
    ],
  },
  {
    label: '绿地管理',
    items: [
      { path: '/greenland', label: '绿地列表', icon: Map },
      { path: '/plants', label: '植物库', icon: Leaf },
    ],
  },
  {
    label: '养护作业',
    items: [
      { path: '/workorders', label: '工单管理', icon: ClipboardList },
      { path: '/pest-disease', label: '病虫害预警', icon: Bug },
    ],
  },
  {
    label: '设备设施',
    items: [
      { path: '/equipment', label: '设备列表', icon: Cpu },
      { path: '/equipment/repair', label: '维修工单', icon: Wrench },
    ],
  },
  {
    label: '成本中心',
    items: [
      { path: '/cost', label: '费用统计', icon: DollarSign },
    ],
  },
  {
    label: '系统管理',
    items: [
      { path: '/system/users', label: '用户管理', icon: Users },
      { path: '/system/permissions', label: '权限配置', icon: ShieldCheck },
    ],
  },
];

const roleLabels: Record<string, string> = {
  admin: '系统管理员',
  supervisor: '养护主管',
  technician: '技术员',
  worker: '养护工人',
};

export default function AppLayout() {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, logout, isAuthenticated } = useAuthStore();
  
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);

  useEffect(() => {
    if (!isAuthenticated) {
      navigate('/login', { replace: true });
    }
  }, [isAuthenticated, navigate]);

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [location.pathname]);

  const handleLogout = () => {
    logout();
    navigate('/login', { replace: true });
  };

  return (
    <div className="flex min-h-screen bg-slate-950 text-slate-200">
      {/* 移动端遮罩 */}
      {mobileMenuOpen && (
        <div 
          className="fixed inset-0 bg-black/60 backdrop-blur-sm z-40 lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      {/* 侧边栏 */}
      <aside
        className={cn(
          'fixed lg:static inset-y-0 left-0 z-50 flex flex-col',
          'bg-gradient-to-b from-slate-900 via-slate-900 to-slate-950',
          'border-r border-slate-800/80 shadow-2xl',
          'transition-all duration-300 ease-in-out',
          sidebarCollapsed ? 'lg:w-20' : 'lg:w-64',
          'w-64',
          mobileMenuOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        )}
      >
        {/* Logo 区域 */}
        <div className="flex items-center h-16 px-4 border-b border-slate-800/60 flex-shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-forest-500 to-emerald-700 flex items-center justify-center flex-shrink-0 shadow-lg shadow-forest-500/20">
              <TreeDeciduous className="w-6 h-6 text-white" strokeWidth={2} />
            </div>
            {!sidebarCollapsed && (
              <div className="min-w-0 animate-fade-in">
                <h1 className="text-sm font-bold text-white truncate font-serif-sc">
                  智慧养护平台
                </h1>
                <p className="text-[10px] text-slate-500 truncate tracking-wider">
                  GREENLAND MGMT
                </p>
              </div>
            )}
          </div>
          
          {/* 移动端关闭按钮 */}
          <button
            onClick={() => setMobileMenuOpen(false)}
            className="lg:hidden ml-auto p-1.5 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-white transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
          
          {/* 桌面端折叠按钮 */}
          <button
            onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
            className="hidden lg:flex ml-auto p-1.5 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-white transition-colors"
          >
            {sidebarCollapsed ? (
              <ChevronRight className="w-5 h-5" />
            ) : (
              <ChevronLeft className="w-5 h-5" />
            )}
          </button>
        </div>

        {/* 导航菜单 */}
        <nav className="flex-1 overflow-y-auto py-4 px-3 scrollbar-thin">
          {menuGroups.map((group) => (
            <div key={group.label} className="mb-5">
              {!sidebarCollapsed && (
                <div className="px-3 mb-2 text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                  {group.label}
                </div>
              )}
              <div className="space-y-1">
                {group.items.map((item) => {
                  const IconComp = item.icon;
                  return (
                    <NavLink
                      key={item.path}
                      to={item.path}
                      className={({ isActive }) =>
                        cn(
                          'group relative flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all duration-200',
                          'text-slate-400 hover:text-white hover:bg-slate-800/60',
                          isActive && 'text-white bg-gradient-to-r from-forest-600/20 to-emerald-600/10 border border-forest-500/20 shadow-sm',
                          sidebarCollapsed && 'justify-center px-2'
                        )
                      }
                    >
                      {({ isActive }) => (
                        <>
                          {isActive && (
                            <div className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-6 rounded-r-full bg-gradient-to-b from-forest-400 to-emerald-500" />
                          )}
                          <IconComp 
                            className={cn(
                              'w-5 h-5 flex-shrink-0 transition-colors',
                              isActive ? 'text-forest-400' : 'text-slate-500 group-hover:text-slate-300'
                            )} 
                            strokeWidth={2} 
                          />
                          {!sidebarCollapsed && (
                            <span className="text-sm font-medium truncate">
                              {item.label}
                            </span>
                          )}
                        </>
                      )}
                    </NavLink>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        {/* 底部用户信息 */}
        {!sidebarCollapsed && user && (
          <div className="p-3 border-t border-slate-800/60 flex-shrink-0">
            <div className="flex items-center gap-3 p-2.5 rounded-xl bg-slate-800/40 border border-slate-700/40">
              <img
                src={user.avatar}
                alt={user.realName}
                className="w-9 h-9 rounded-full ring-2 ring-forest-500/30"
              />
              <div className="min-w-0 flex-1">
                <div className="text-sm font-medium text-white truncate">
                  {user.realName}
                </div>
                <div className="text-xs text-forest-400 truncate">
                  {roleLabels[user.role] || user.role}
                </div>
              </div>
            </div>
          </div>
        )}
      </aside>

      {/* 主内容区域 */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* 顶部导航栏 */}
        <header className="h-16 bg-slate-900/80 backdrop-blur-xl border-b border-slate-800/60 flex items-center px-4 lg:px-6 sticky top-0 z-30">
          {/* 移动端菜单按钮 */}
          <button
            onClick={() => setMobileMenuOpen(true)}
            className="lg:hidden p-2 -ml-2 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-white transition-colors mr-2"
          >
            <Menu className="w-5 h-5" />
          </button>

          {/* 搜索框 */}
          <div className="hidden md:flex items-center flex-1 max-w-md">
            <div className="relative w-full">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
              <input
                type="text"
                placeholder="搜索绿地、工单、设备..."
                className="w-full pl-10 pr-4 py-2 bg-slate-800/50 border border-slate-700/50 rounded-xl text-sm text-slate-200 placeholder-slate-500 focus:outline-none focus:border-forest-500/50 focus:ring-2 focus:ring-forest-500/10 transition-all"
              />
            </div>
          </div>

          <div className="md:hidden flex-1" />

          {/* 右侧操作区 */}
          <div className="flex items-center gap-2">
            {/* 通知按钮 */}
            <button className="relative p-2.5 rounded-xl hover:bg-slate-800 text-slate-400 hover:text-white transition-colors">
              <Bell className="w-5 h-5" strokeWidth={2} />
              <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-red-500 ring-2 ring-slate-900" />
            </button>

            {/* 设置按钮 */}
            <button className="hidden sm:block p-2.5 rounded-xl hover:bg-slate-800 text-slate-400 hover:text-white transition-colors">
              <Settings className="w-5 h-5" strokeWidth={2} />
            </button>

            {/* 分隔线 */}
            <div className="w-px h-8 bg-slate-700/60 mx-1 hidden sm:block" />

            {/* 用户菜单 */}
            {user && (
              <div className="relative">
                <button
                  onClick={() => setUserMenuOpen(!userMenuOpen)}
                  className="flex items-center gap-2.5 p-1.5 pr-3 rounded-xl hover:bg-slate-800 transition-colors"
                >
                  <img
                    src={user.avatar}
                    alt={user.realName}
                    className="w-8 h-8 rounded-lg ring-2 ring-forest-500/20"
                  />
                  <div className="hidden sm:block text-left">
                    <div className="text-sm font-medium text-white leading-tight">
                      {user.realName}
                    </div>
                    <div className="text-xs text-slate-500 leading-tight">
                      {roleLabels[user.role]}
                    </div>
                  </div>
                  <ChevronDown className={cn(
                    'hidden sm:block w-4 h-4 text-slate-500 transition-transform',
                    userMenuOpen && 'rotate-180'
                  )} />
                </button>

                {/* 用户下拉菜单 */}
                {userMenuOpen && (
                  <div className="absolute right-0 mt-2 w-56 rounded-2xl bg-slate-900 border border-slate-700/60 shadow-2xl shadow-black/40 overflow-hidden animate-slide-in z-50">
                    <div className="p-4 border-b border-slate-800/60 bg-slate-800/30">
                      <div className="flex items-center gap-3">
                        <img
                          src={user.avatar}
                          alt={user.realName}
                          className="w-12 h-12 rounded-xl ring-2 ring-forest-500/30"
                        />
                        <div>
                          <div className="font-semibold text-white">
                            {user.realName}
                          </div>
                          <div className="text-xs text-forest-400">
                            {roleLabels[user.role]}
                          </div>
                        </div>
                      </div>
                    </div>
                    <div className="p-2">
                      <button className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm text-slate-300 hover:bg-slate-800 hover:text-white transition-colors">
                        <User className="w-4 h-4" />
                        个人资料
                      </button>
                      <button className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm text-slate-300 hover:bg-slate-800 hover:text-white transition-colors">
                        <Settings className="w-4 h-4" />
                        账号设置
                      </button>
                    </div>
                    <div className="p-2 border-t border-slate-800/60">
                      <button
                        onClick={handleLogout}
                        className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm text-red-400 hover:bg-red-500/10 hover:text-red-300 transition-colors"
                      >
                        <LogOut className="w-4 h-4" />
                        退出登录
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </header>

        {/* 页面内容 */}
        <main className="flex-1 overflow-y-auto p-4 lg:p-6 scrollbar-thin">
          <div className="min-h-[calc(100vh-8rem)]">
            <Outlet />
          </div>
        </main>
      </div>

      {/* 点击外部关闭用户菜单 */}
      {userMenuOpen && (
        <div 
          className="fixed inset-0 z-20" 
          onClick={() => setUserMenuOpen(false)} 
        />
      )}
    </div>
  );
}
