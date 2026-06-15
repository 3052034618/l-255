import { useState } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  Leaf,
  LayoutDashboard,
  Map,
  ClipboardList,
  Bug,
  Cpu,
  Calculator,
  Settings,
  ChevronDown,
  ChevronRight,
  LogOut,
  User,
  PanelsTopLeft,
} from 'lucide-react';
import type { UserRole } from '@shared/types';
import { useAuthStore } from '@/store/authStore';
import { useAppStore } from '@/store/appStore';
import { cn } from '@/lib/utils';

interface SubMenuItem {
  label: string;
  path: string;
}

interface MenuGroup {
  id: string;
  label: string;
  icon: React.ElementType;
  path?: string;
  children?: SubMenuItem[];
  allowedRoles: UserRole[];
}

const MENU_GROUPS: MenuGroup[] = [
  {
    id: 'dashboard',
    label: '首页大屏',
    icon: LayoutDashboard,
    path: '/dashboard',
    allowedRoles: ['worker', 'technician', 'supervisor', 'admin'],
  },
  {
    id: 'greenland',
    label: '绿地资源',
    icon: Map,
    children: [
      { label: '绿地管理', path: '/greenland' },
      { label: '植物台账', path: '/plants' },
    ],
    allowedRoles: ['technician', 'supervisor', 'admin'],
  },
  {
    id: 'workorders',
    label: '养护作业',
    icon: ClipboardList,
    path: '/workorders',
    allowedRoles: ['worker', 'technician', 'supervisor', 'admin'],
  },
  {
    id: 'pest-disease',
    label: '病虫害',
    icon: Bug,
    path: '/pest-disease',
    allowedRoles: ['technician', 'supervisor', 'admin'],
  },
  {
    id: 'equipment',
    label: '设备管理',
    icon: Cpu,
    children: [
      { label: '设备台账', path: '/equipment' },
      { label: '维修工单', path: '/equipment/repair-orders' },
    ],
    allowedRoles: ['technician', 'supervisor', 'admin'],
  },
  {
    id: 'cost',
    label: '成本中心',
    icon: Calculator,
    path: '/cost',
    allowedRoles: ['supervisor', 'admin'],
  },
  {
    id: 'system',
    label: '系统设置',
    icon: Settings,
    children: [
      { label: '用户管理', path: '/system/users' },
      { label: '权限管理', path: '/system/permissions' },
    ],
    allowedRoles: ['admin'],
  },
];

const ROLE_LABELS: Record<UserRole, string> = {
  worker: '养护工',
  technician: '技术员',
  supervisor: '主管',
  admin: '管理员',
};

export default function Sidebar() {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, logout } = useAuthStore();
  const { sidebarCollapsed, toggleSidebar } = useAppStore();
  const [expandedGroups, setExpandedGroups] = useState<string[]>(['greenland', 'equipment', 'system']);

  const toggleGroup = (groupId: string) => {
    setExpandedGroups(prev =>
      prev.includes(groupId)
        ? prev.filter(id => id !== groupId)
        : [...prev, groupId]
    );
  };

  const isPathActive = (path: string) => {
    if (location.pathname === path) return true;
    return location.pathname.startsWith(path + '/');
  };

  const isGroupActive = (group: MenuGroup) => {
    if (group.path && isPathActive(group.path)) return true;
    if (group.children) {
      return group.children.some(child => isPathActive(child.path));
    }
    return false;
  };

  const filteredMenuGroups = MENU_GROUPS.filter(group =>
    user ? group.allowedRoles.includes(user.role) : false
  );

  const handleLogout = () => {
    logout();
    navigate('/login', { replace: true });
  };

  return (
    <aside
      className={cn(
        'flex flex-col h-screen bg-gradient-to-b from-forest-900 to-slate-900 border-r border-forest-800/50 transition-all duration-300 ease-in-out',
        sidebarCollapsed ? 'w-20' : 'w-60'
      )}
    >
      <div className={cn(
        'flex items-center gap-3 px-5 py-4 border-b border-forest-800/40',
        sidebarCollapsed && 'justify-center px-3'
      )}>
        <div className="flex items-center justify-center w-10 h-10 rounded-xl bg-gradient-to-br from-forest-500 to-forest-700 shadow-lg shadow-forest-900/50">
          <Leaf className="w-6 h-6 text-white" />
        </div>
        {!sidebarCollapsed && (
          <div className="flex flex-col">
            <span className="text-lg font-bold text-white tracking-wide">智慧养护</span>
            <span className="text-xs text-forest-300/80">Greenland Manager</span>
          </div>
        )}
      </div>

      <nav className="flex-1 overflow-y-auto py-4 px-3 space-y-1 scrollbar-thin">
        {filteredMenuGroups.map(group => {
          const Icon = group.icon;
          const isActive = isGroupActive(group);
          const isExpanded = expandedGroups.includes(group.id);
          const hasChildren = group.children && group.children.length > 0;

          return (
            <div key={group.id} className="space-y-0.5">
              {group.path ? (
                <NavLink
                  to={group.path}
                  className={({ isActive: navActive }) => cn(
                    'flex items-center gap-3 px-3 py-2.5 rounded-lg transition-all duration-200 group',
                    navActive
                      ? 'bg-forest-600/30 text-forest-300 border border-forest-500/30 shadow-inner'
                      : 'text-slate-300 hover:bg-forest-800/30 hover:text-forest-200 border border-transparent',
                    sidebarCollapsed && 'justify-center px-0'
                  )}
                  title={sidebarCollapsed ? group.label : undefined}
                >
                  <Icon className={cn(
                    'w-5 h-5 flex-shrink-0 transition-colors',
                    isActive && 'text-forest-400'
                  )} />
                  {!sidebarCollapsed && (
                    <>
                      <span className="text-sm font-medium flex-1">{group.label}</span>
                    </>
                  )}
                </NavLink>
              ) : (
                <button
                  onClick={() => !sidebarCollapsed && toggleGroup(group.id)}
                  className={cn(
                    'w-full flex items-center gap-3 px-3 py-2.5 rounded-lg transition-all duration-200',
                    isActive
                      ? 'bg-forest-600/20 text-forest-300 border border-forest-500/20'
                      : 'text-slate-300 hover:bg-forest-800/30 hover:text-forest-200 border border-transparent',
                    sidebarCollapsed && 'justify-center px-0'
                  )}
                  title={sidebarCollapsed ? group.label : undefined}
                >
                  <Icon className={cn(
                    'w-5 h-5 flex-shrink-0 transition-colors',
                    isActive && 'text-forest-400'
                  )} />
                  {!sidebarCollapsed && (
                    <>
                      <span className="text-sm font-medium flex-1 text-left">{group.label}</span>
                      {hasChildren && (
                        <ChevronDown
                          className={cn(
                            'w-4 h-4 transition-transform duration-200 text-slate-400',
                            isExpanded && 'rotate-180 text-forest-400'
                          )}
                        />
                      )}
                    </>
                  )}
                </button>
              )}

              {hasChildren && !sidebarCollapsed && isExpanded && (
                <div className="mt-1 ml-4 pl-4 border-l border-forest-800/50 space-y-0.5 animate-fade-in">
                  {group.children!.map(child => (
                    <NavLink
                      key={child.path}
                      to={child.path}
                      className={({ isActive: navActive }) => cn(
                        'flex items-center gap-2 px-3 py-2 rounded-md text-sm transition-all duration-200',
                        navActive
                          ? 'text-forest-300 bg-forest-600/20'
                          : 'text-slate-400 hover:text-forest-200 hover:bg-forest-800/20'
                      )}
                    >
                      <ChevronRight className={cn(
                        'w-3 h-3 transition-colors',
                        isPathActive(child.path) ? 'text-forest-400' : 'text-slate-600'
                      )} />
                      <span>{child.label}</span>
                    </NavLink>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </nav>

      <div className="border-t border-forest-800/40 p-3">
        <div className={cn(
          'flex items-center gap-3 p-3 rounded-xl bg-slate-900/40 backdrop-blur-sm border border-forest-800/30',
          sidebarCollapsed && 'flex-col justify-center p-2'
        )}>
          {user ? (
            <>
              {user.avatar ? (
                <img
                  src={user.avatar}
                  alt={user.realName}
                  className="w-10 h-10 rounded-full border-2 border-forest-500/50 object-cover"
                />
              ) : (
                <div className="w-10 h-10 rounded-full bg-gradient-to-br from-forest-500 to-forest-700 flex items-center justify-center border-2 border-forest-400/40">
                  <User className="w-5 h-5 text-white" />
                </div>
              )}
              {!sidebarCollapsed && (
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-semibold text-white truncate">{user.realName}</div>
                  <div className="text-xs text-forest-300/80 flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-forest-400 animate-pulse" />
                    {ROLE_LABELS[user.role]}
                  </div>
                </div>
              )}
              {!sidebarCollapsed && (
                <button
                  onClick={handleLogout}
                  className="p-2 rounded-lg text-slate-400 hover:text-red-400 hover:bg-red-500/10 transition-all duration-200"
                  title="退出登录"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              )}
            </>
          ) : (
            <div className="w-full flex items-center justify-center text-slate-500">
              <User className="w-8 h-8" />
            </div>
          )}
        </div>

        <button
          onClick={toggleSidebar}
          className={cn(
            'mt-2 w-full flex items-center justify-center gap-2 py-2 rounded-lg text-xs text-slate-400 hover:text-forest-300 hover:bg-forest-800/20 transition-all duration-200',
            sidebarCollapsed && 'rotate-180'
          )}
          title={sidebarCollapsed ? '展开侧边栏' : '折叠侧边栏'}
        >
          <PanelsTopLeft className="w-4 h-4" />
          {!sidebarCollapsed && <span>收起菜单</span>}
        </button>
      </div>
    </aside>
  );
}
