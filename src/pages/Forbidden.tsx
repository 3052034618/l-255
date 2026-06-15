import { useNavigate, Link } from 'react-router-dom';
import { 
  Shield, 
  Home, 
  ArrowLeft, 
  Lock,
  TreeDeciduous,
  Leaf,
  Eye,
  AlertTriangle
} from 'lucide-react';
import { useAuthStore } from '../store/authStore';

export default function Forbidden() {
  const navigate = useNavigate();
  const { user, logout } = useAuthStore();

  const roleLabels: Record<string, string> = {
    admin: '系统管理员',
    supervisor: '养护主管',
    technician: '技术员',
    worker: '养护工人',
  };

  const handleSwitchAccount = () => {
    logout();
    navigate('/login', { replace: true });
  };

  return (
    <div className="relative min-h-screen w-full overflow-hidden bg-gradient-to-br from-slate-900 via-slate-950 to-forest-950 flex items-center justify-center px-4 py-8">
      {/* 背景装饰 */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        {/* 网格背景 */}
        <div className="absolute inset-0 bg-grid opacity-20" />

        {/* 漂浮装饰 */}
        <svg 
          className="absolute top-12 right-[10%] w-36 h-36 text-forest-500/10 animate-float" 
          style={{ animationDelay: '0s' }}
          viewBox="0 0 100 100"
        >
          <TreeDeciduous 
            className="w-full h-full" 
            stroke="currentColor" 
            strokeWidth="1.5" 
            fill="none"
          />
        </svg>

        <svg 
          className="absolute bottom-[15%] left-[8%] w-28 h-28 text-emerald-500/10 animate-float rotate-12" 
          style={{ animationDelay: '1.5s' }}
          viewBox="0 0 100 100"
        >
          <Leaf 
            className="w-full h-full" 
            stroke="currentColor" 
            strokeWidth="1.5" 
            fill="none"
          />
        </svg>

        {/* 径向光晕 - 琥珀色警示感 */}
        <div className="absolute top-1/3 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[450px] h-[450px] rounded-full bg-amber-600/5 blur-3xl" />
        <div className="absolute bottom-0 right-1/4 w-[350px] h-[350px] rounded-full bg-forest-700/10 blur-3xl" />
      </div>

      {/* 主内容 */}
      <div className="relative z-10 max-w-xl w-full">
        <div className="relative backdrop-blur-xl bg-slate-900/60 rounded-3xl border border-slate-800/80 shadow-2xl shadow-black/40 overflow-hidden">
          {/* 顶部装饰条 - 琥珀色警示 */}
          <div className="h-1.5 w-full bg-gradient-to-r from-amber-500 via-orange-500 to-amber-600" />

          <div className="p-8 md:p-10">
            {/* 图标区域 */}
            <div className="flex flex-col items-center mb-8">
              <div className="relative mb-6">
                {/* 盾牌/锁图标 */}
                <div className="w-24 h-24 md:w-28 md:h-28 rounded-3xl bg-gradient-to-br from-amber-500/20 to-orange-600/20 border border-amber-500/30 flex items-center justify-center backdrop-blur-sm">
                  <div className="relative">
                    <Shield className="w-14 h-14 md:w-16 md:h-16 text-amber-400/90" strokeWidth={1.5} />
                    <Lock className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/3 w-7 h-7 md:w-8 md:h-8 text-orange-400" strokeWidth={2.5} />
                  </div>
                </div>
                {/* 警示脉冲 */}
                <div className="absolute -top-2 -right-2">
                  <div className="relative">
                    <div className="w-8 h-8 rounded-full bg-amber-500 flex items-center justify-center shadow-lg shadow-amber-500/50">
                      <AlertTriangle className="w-4 h-4 text-white" strokeWidth={2.5} />
                    </div>
                    <div className="absolute inset-0 rounded-full bg-amber-500/40 animate-ping" />
                  </div>
                </div>
              </div>

              {/* 403 大号文字 */}
              <h2 className="text-7xl md:text-8xl font-black tracking-tighter mb-2">
                <span className="bg-clip-text text-transparent bg-gradient-to-b from-amber-300 via-amber-500 to-orange-600">
                  403
                </span>
              </h2>

              {/* 标题 */}
              <h1 className="text-2xl md:text-3xl font-bold text-white font-serif-sc mb-2">
                访问被拒绝
              </h1>
              <p className="text-sm text-slate-500">
                Access Forbidden
              </p>
            </div>

            {/* 说明文字 */}
            <div className="text-center mb-8 space-y-3">
              <p className="text-slate-300 text-sm md:text-base leading-relaxed">
                抱歉，您当前的账号权限不足，无法访问此页面。
              </p>
              <p className="text-slate-500 text-xs md:text-sm">
                如需访问，请联系系统管理员提升您的权限等级。
              </p>
            </div>

            {/* 当前用户信息卡片 */}
            {user && (
              <div className="mb-8 p-4 rounded-2xl bg-slate-800/50 border border-slate-700/50">
                <div className="flex items-center gap-4">
                  <div className="relative flex-shrink-0">
                    <img
                      src={user.avatar}
                      alt={user.realName}
                      className="w-14 h-14 rounded-2xl ring-2 ring-amber-500/30"
                    />
                    <div className="absolute -bottom-1 -right-1 w-5 h-5 rounded-full bg-slate-800 flex items-center justify-center border-2 border-slate-700">
                      <Eye className="w-3 h-3 text-slate-400" />
                    </div>
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-white font-semibold truncate">
                        {user.realName}
                      </span>
                    </div>
                    <div className="text-xs text-slate-400 mb-2">
                      账号：<span className="text-slate-300">{user.username}</span>
                    </div>
                    <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-500/10 border border-amber-500/20">
                      <Shield className="w-3 h-3 text-amber-400" />
                      <span className="text-xs font-medium text-amber-300">
                        {roleLabels[user.role] || user.role}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* 操作按钮 */}
            <div className="space-y-3">
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-3">
                <button
                  onClick={() => navigate(-1)}
                  className="group flex items-center justify-center gap-2.5 px-5 py-3 bg-slate-800/60 border border-slate-700/60 rounded-xl text-slate-300 font-medium hover:bg-slate-700/80 hover:border-slate-600 hover:text-white transition-all duration-200"
                >
                  <ArrowLeft className="w-4.5 h-4.5 group-hover:-translate-x-0.5 transition-transform" strokeWidth={2} />
                  返回上一页
                </button>
                
                <Link
                  to="/dashboard"
                  className="group flex items-center justify-center gap-2.5 px-6 py-3 bg-gradient-to-r from-forest-600 via-forest-500 to-emerald-600 rounded-xl text-white font-semibold shadow-lg shadow-forest-500/30 hover:shadow-xl hover:shadow-forest-500/40 hover:-translate-y-0.5 transition-all duration-200"
                >
                  <Home className="w-4.5 h-4.5" strokeWidth={2} />
                  返回首页
                </Link>
              </div>

              <button
                onClick={handleSwitchAccount}
                className="w-full flex items-center justify-center gap-2.5 px-5 py-3 bg-transparent border border-amber-500/30 rounded-xl text-amber-300 font-medium hover:bg-amber-500/10 hover:border-amber-500/50 transition-all duration-200"
              >
                <Lock className="w-4.5 h-4.5" strokeWidth={2} />
                切换其他账号登录
              </button>
            </div>

            {/* 权限说明 */}
            <div className="mt-8 pt-6 border-t border-slate-800/60">
              <div className="flex items-start gap-3 p-4 rounded-xl bg-slate-800/30 border border-slate-700/30">
                <AlertTriangle className="w-5 h-5 text-amber-400 flex-shrink-0 mt-0.5" strokeWidth={2} />
                <div className="text-xs text-slate-400 leading-relaxed">
                  <span className="text-slate-300 font-medium block mb-1">权限说明：</span>
                  系统根据角色划分不同的访问权限。如果您认为这是一个错误，
                  请联系系统管理员为您的账号分配相应的访问权限。
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
