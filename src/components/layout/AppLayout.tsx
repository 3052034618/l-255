import { useEffect, useState } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  ShieldAlert,
  Lock,
  ArrowLeft,
  CheckCircle2,
  AlertCircle,
  Info,
  X,
  AlertTriangle,
} from 'lucide-react';
import type { UserRole } from '@shared/types';
import Sidebar from '@/components/ui/Sidebar';
import Header from '@/components/ui/Header';
import { useAuthStore } from '@/store/authStore';
import { useAppStore, type Notification } from '@/store/appStore';
import { cn } from '@/lib/utils';

interface RoutePermission {
  path: string;
  roles: UserRole[];
  exact?: boolean;
}

const ROUTE_PERMISSIONS: RoutePermission[] = [
  { path: '/dashboard', roles: ['worker', 'technician', 'supervisor', 'admin'] },
  { path: '/greenland', roles: ['technician', 'supervisor', 'admin'] },
  { path: '/plants', roles: ['technician', 'supervisor', 'admin'] },
  { path: '/workorders', roles: ['worker', 'technician', 'supervisor', 'admin'] },
  { path: '/pest-disease', roles: ['technician', 'supervisor', 'admin'] },
  { path: '/equipment', roles: ['technician', 'supervisor', 'admin'] },
  { path: '/equipment/repair', roles: ['technician', 'supervisor', 'admin'] },
  { path: '/cost', roles: ['supervisor', 'admin'] },
  { path: '/system/users', roles: ['admin'] },
  { path: '/system/permissions', roles: ['admin'] },
];

interface ToastItem {
  id: string;
  type: 'success' | 'error' | 'warning' | 'info';
  title: string;
  message: string;
}

const PUBLIC_PATHS = ['/login', '/register', '/forgot-password', '/404'];

function checkPermission(pathname: string, userRole: UserRole | undefined): boolean {
  if (!userRole) return false;

  for (const perm of ROUTE_PERMISSIONS) {
    if (perm.exact) {
      if (pathname === perm.path) {
        return perm.roles.includes(userRole);
      }
    } else {
      if (pathname === perm.path || pathname.startsWith(perm.path + '/')) {
        return perm.roles.includes(userRole);
      }
    }
  }

  return true;
}

function ForbiddenPage() {
  const navigate = useNavigate();
  return (
    <div className="flex-1 flex items-center justify-center p-8">
      <div className="text-center max-w-md animate-fade-in-up">
        <div className="relative mx-auto w-32 h-32 mb-8">
          <div className="absolute inset-0 rounded-full bg-gradient-to-br from-red-500/20 to-orange-500/20 animate-pulse-slow" />
          <div className="absolute inset-2 rounded-full bg-gradient-to-br from-red-500/30 to-orange-500/30" />
          <div className="absolute inset-0 flex items-center justify-center">
            <ShieldAlert className="w-16 h-16 text-red-400" strokeWidth={1.5} />
          </div>
        </div>
        <h1 className="text-5xl font-bold text-slate-200 mb-2 tracking-tight">403</h1>
        <h2 className="text-xl font-semibold text-slate-300 mb-3">访问被拒绝</h2>
        <p className="text-slate-500 mb-8 leading-relaxed">
          抱歉，您的账号没有访问该页面的权限。<br />
          如需访问，请联系管理员为您分配相应角色。
        </p>
        <div className="flex items-center justify-center gap-3">
          <button
            onClick={() => navigate(-1)}
            className="btn-secondary"
          >
            <ArrowLeft className="w-4 h-4" />
            返回上一页
          </button>
          <button
            onClick={() => navigate('/dashboard', { replace: true })}
            className="btn-primary"
          >
            <Lock className="w-4 h-4" />
            返回首页
          </button>
        </div>
      </div>
    </div>
  );
}

function ToastContainer() {
  const { notifications, removeNotification } = useAppStore();
  const [visibleToasts, setVisibleToasts] = useState<ToastItem[]>([]);

  useEffect(() => {
    const recent = notifications
      .filter(n => {
        const age = Date.now() - new Date(n.timestamp).getTime();
        return age < 5000;
      })
      .slice(0, 5)
      .map(n => ({
        id: n.id,
        type: n.type as ToastItem['type'],
        title: n.title,
        message: n.message,
      }));
    setVisibleToasts(recent);
  }, [notifications]);

  const getIcon = (type: ToastItem['type']) => {
    switch (type) {
      case 'success':
        return <CheckCircle2 className="w-5 h-5 text-emerald-400" />;
      case 'error':
        return <AlertCircle className="w-5 h-5 text-red-400" />;
      case 'warning':
        return <AlertTriangle className="w-5 h-5 text-amber-400" />;
      default:
        return <Info className="w-5 h-5 text-blue-400" />;
    }
  };

  const getBorderColor = (type: ToastItem['type']) => {
    switch (type) {
      case 'success':
        return 'border-emerald-500/40';
      case 'error':
        return 'border-red-500/40';
      case 'warning':
        return 'border-amber-500/40';
      default:
        return 'border-blue-500/40';
    }
  };

  return (
    <div className="fixed top-20 right-6 z-[100] flex flex-col gap-3 w-96 max-w-[calc(100vw-3rem)] pointer-events-none">
      {visibleToasts.map(toast => (
        <div
          key={toast.id}
          className={cn(
            'pointer-events-auto flex items-start gap-3 p-4 rounded-2xl shadow-2xl backdrop-blur-xl border animate-slide-in-right',
            'bg-slate-800/95',
            getBorderColor(toast.type)
          )}
          style={{
            animation: 'slideInRight 0.3s ease-out forwards',
          }}
        >
          <div className="flex-shrink-0 mt-0.5">{getIcon(toast.type)}</div>
          <div className="flex-1 min-w-0">
            <h4 className="text-sm font-semibold text-slate-100 mb-0.5">{toast.title}</h4>
            <p className="text-xs text-slate-400 line-clamp-2">{toast.message}</p>
          </div>
          <button
            onClick={() => removeNotification(toast.id)}
            className="flex-shrink-0 p-1 rounded-lg text-slate-500 hover:text-slate-300 hover:bg-slate-700/50 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      ))}
    </div>
  );
}

export default function AppLayout() {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, isAuthenticated, validateToken } = useAuthStore();
  const { sidebarCollapsed, addNotification } = useAppStore();
  const [isForbidden, setIsForbidden] = useState(false);
  const [isChecking, setIsChecking] = useState(true);

  useEffect(() => {
    const isPublic = PUBLIC_PATHS.some(p =>
      location.pathname === p || location.pathname.startsWith(p + '/')
    );

    if (isPublic) {
      setIsChecking(false);
      setIsForbidden(false);
      return;
    }

    if (!isAuthenticated || !validateToken()) {
      navigate('/login', {
        replace: true,
        state: { from: location.pathname },
      });
      return;
    }

    const hasPermission = checkPermission(location.pathname, user?.role);
    setIsForbidden(!hasPermission);
    setIsChecking(false);

    if (!hasPermission && user) {
      addNotification({
        type: 'warning',
        title: '权限不足',
        message: `您当前角色为【${user.role}】，无权访问该页面`,
      });
    }
  }, [location.pathname, isAuthenticated, user, navigate, validateToken, addNotification]);

  const isPublic = PUBLIC_PATHS.some(p =>
    location.pathname === p || location.pathname.startsWith(p + '/')
  );

  if (isPublic) {
    return (
      <div className="min-h-screen bg-slate-900">
        <Outlet />
        <ToastContainer />
      </div>
    );
  }

  if (isChecking) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <div className="w-12 h-12 border-4 border-forest-500/30 border-t-forest-500 rounded-full animate-spin" />
          <p className="text-slate-400 text-sm">正在验证权限...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen bg-slate-900 bg-grid">
      <Sidebar />

      <div
        className={cn(
          'flex-1 flex flex-col min-w-0 transition-all duration-300',
        )}
        style={{
          marginLeft: sidebarCollapsed ? '0px' : '0px',
        }}
      >
        <Header />

        {isForbidden ? (
          <ForbiddenPage />
        ) : (
          <main className="flex-1 overflow-y-auto scrollbar-thin p-6">
            <div className="animate-fade-in-up">
              <Outlet />
            </div>
          </main>
        )}
      </div>

      <ToastContainer />
    </div>
  );
}
