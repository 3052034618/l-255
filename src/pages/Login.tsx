import { useState, useEffect, FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { User, Lock, Eye, EyeOff, Leaf, TreeDeciduous, Sprout, Shield, Wrench, ClipboardList, Loader2 } from 'lucide-react';
import { useAuthStore } from '../store/authStore';

interface DemoAccount {
  username: string;
  password: string;
  label: string;
  role: string;
  icon: React.ElementType;
  color: string;
}

const demoAccounts: DemoAccount[] = [
  { username: 'admin', password: 'admin', label: '系统管理员', role: 'admin', icon: Shield, color: 'from-purple-500 to-indigo-500' },
  { username: 'supervisor', password: '123456', label: '养护主管', role: 'supervisor', icon: ClipboardList, color: 'from-blue-500 to-cyan-500' },
  { username: 'technician', password: '123456', label: '技术员', role: 'technician', icon: Wrench, color: 'from-amber-500 to-orange-500' },
  { username: 'worker', password: '123456', label: '养护工人', role: 'worker', icon: Sprout, color: 'from-emerald-500 to-green-500' },
];

export default function Login() {
  const navigate = useNavigate();
  const { login, isLoading, error, clearError, isAuthenticated } = useAuthStore();
  
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [shake, setShake] = useState(false);

  useEffect(() => {
    if (isAuthenticated) {
      navigate('/dashboard', { replace: true });
    }
  }, [isAuthenticated, navigate]);

  useEffect(() => {
    if (error) {
      setShake(true);
      const timer = setTimeout(() => setShake(false), 500);
      return () => clearTimeout(timer);
    }
  }, [error]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    clearError();
    
    if (!username.trim() || !password.trim()) {
      return;
    }

    const result = await login(username.trim(), password);
    if (result.success) {
      navigate('/dashboard', { replace: true });
    }
  };

  const handleDemoClick = (account: DemoAccount) => {
    clearError();
    setUsername(account.username);
    setPassword(account.password);
  };

  return (
    <div className="relative min-h-screen w-full overflow-hidden bg-gradient-to-br from-slate-900 via-forest-900 to-slate-950">
      {/* 几何叶片SVG装饰图案 */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        {/* 漂浮叶片1 */}
        <svg 
          className="absolute top-10 left-[10%] w-32 h-32 text-forest-500/10 animate-float" 
          style={{ animationDelay: '0s' }}
          viewBox="0 0 100 100" 
          fill="currentColor"
        >
          <path d="M50 5 C30 25, 10 45, 15 70 C20 90, 45 95, 50 95 C55 95, 80 90, 85 70 C90 45, 70 25, 50 5 Z M50 20 L50 85 M35 40 Q50 50, 65 40 M32 55 Q50 65, 68 55 M38 70 Q50 78, 62 70" 
            stroke="currentColor" 
            strokeWidth="2" 
            fill="none" 
            strokeLinecap="round"
          />
        </svg>

        {/* 漂浮叶片2 */}
        <svg 
          className="absolute top-[20%] right-[8%] w-40 h-40 text-forest-400/8 animate-float rotate-12" 
          style={{ animationDelay: '1s' }}
          viewBox="0 0 100 100" 
          fill="currentColor"
        >
          <path d="M50 8 C25 20, 5 50, 20 80 C30 95, 50 92, 50 92 C50 92, 70 95, 80 80 C95 50, 75 20, 50 8 Z" 
            fill="currentColor" 
            opacity="0.5"
          />
          <path d="M50 15 L50 88 M30 35 Q50 50, 70 35 M28 52 Q50 68, 72 52 M35 72 Q50 82, 65 72" 
            stroke="currentColor" 
            strokeWidth="2" 
            fill="none" 
            strokeLinecap="round"
            opacity="0.8"
          />
        </svg>

        {/* 大树叶装饰 */}
        <svg 
          className="absolute bottom-[15%] left-[5%] w-56 h-56 text-forest-600/10 animate-float -rotate-12" 
          style={{ animationDelay: '2s' }}
          viewBox="0 0 100 100"
        >
          <TreeDeciduous 
            className="w-full h-full" 
            stroke="currentColor" 
            strokeWidth="1.5" 
            fill="none"
          />
        </svg>

        {/* 小叶片群 */}
        <svg 
          className="absolute top-[60%] right-[15%] w-24 h-24 text-forest-500/15 animate-float rotate-45" 
          style={{ animationDelay: '0.5s' }}
          viewBox="0 0 100 100"
        >
          <Leaf 
            className="w-full h-full" 
            stroke="currentColor" 
            strokeWidth="1.5" 
            fill="none"
          />
        </svg>

        {/* 底部装饰 */}
        <svg 
          className="absolute bottom-5 right-[25%] w-20 h-20 text-emerald-500/10 animate-float" 
          style={{ animationDelay: '1.5s' }}
          viewBox="0 0 100 100"
        >
          <Sprout 
            className="w-full h-full" 
            stroke="currentColor" 
            strokeWidth="1.5" 
            fill="none"
          />
        </svg>

        {/* 网格背景 */}
        <div className="absolute inset-0 bg-grid opacity-30" />
        
        {/* 径向光晕 */}
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] rounded-full bg-forest-600/10 blur-3xl" />
        <div className="absolute bottom-0 right-0 w-[500px] h-[500px] rounded-full bg-emerald-700/10 blur-3xl" />
      </div>

      {/* 主内容区 */}
      <div className="relative z-10 flex items-center justify-center min-h-screen px-4 py-8">
        <div 
          className={`w-[400px] ${shake ? 'animate-shake' : ''}`}
        >
          {/* 玻璃态登录卡 */}
          <div className="relative backdrop-blur-2xl bg-white/95 rounded-3xl shadow-2xl shadow-forest-900/30 border border-white/60 overflow-hidden">
            {/* 顶部装饰条 */}
            <div className="h-1.5 w-full bg-gradient-to-r from-forest-400 via-emerald-500 to-forest-600" />
            
            <div className="p-8">
              {/* Logo区域 */}
              <div className="flex flex-col items-center mb-6">
                <div className="relative mb-4">
                  <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-forest-500 to-emerald-700 flex items-center justify-center shadow-lg shadow-forest-500/30">
                    <TreeDeciduous className="w-9 h-9 text-white" strokeWidth={2} />
                  </div>
                  <div className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-gradient-to-br from-emerald-400 to-green-500 border-2 border-white" />
                </div>
                
                {/* 标题 */}
                <h1 className="text-xl font-bold text-slate-800 text-center leading-tight mb-1.5 font-serif-sc tracking-wide">
                  城市园林绿化智慧养护管理平台
                </h1>
                <p className="text-xs text-slate-500 tracking-widest uppercase font-medium">
                  Smart Green Land Management Platform
                </p>
              </div>

              {/* 分隔线 */}
              <div className="divider mb-6" />

              {/* 登录表单 */}
              <form onSubmit={handleSubmit} className="space-y-4">
                {/* 用户名输入框 */}
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5 ml-1">
                    用户名
                  </label>
                  <div className="relative group">
                    <div className="absolute inset-y-0 left-0 flex items-center pl-3.5 pointer-events-none">
                      <User className="w-5 h-5 text-slate-400 group-focus-within:text-forest-500 transition-colors" strokeWidth={2} />
                    </div>
                    <input
                      type="text"
                      value={username}
                      onChange={(e) => { setUsername(e.target.value); clearError(); }}
                      placeholder="请输入用户名"
                      className="w-full pl-11 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 placeholder-slate-400 transition-all duration-200 focus:outline-none focus:border-forest-500 focus:ring-4 focus:ring-forest-500/10 focus:bg-white text-sm"
                      autoComplete="username"
                    />
                  </div>
                </div>

                {/* 密码输入框 */}
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5 ml-1">
                    密码
                  </label>
                  <div className="relative group">
                    <div className="absolute inset-y-0 left-0 flex items-center pl-3.5 pointer-events-none">
                      <Lock className="w-5 h-5 text-slate-400 group-focus-within:text-forest-500 transition-colors" strokeWidth={2} />
                    </div>
                    <input
                      type={showPassword ? 'text' : 'password'}
                      value={password}
                      onChange={(e) => { setPassword(e.target.value); clearError(); }}
                      placeholder="请输入密码"
                      className="w-full pl-11 pr-12 py-3 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 placeholder-slate-400 transition-all duration-200 focus:outline-none focus:border-forest-500 focus:ring-4 focus:ring-forest-500/10 focus:bg-white text-sm"
                      autoComplete="current-password"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute inset-y-0 right-0 flex items-center pr-3.5 text-slate-400 hover:text-slate-600 transition-colors"
                    >
                      {showPassword ? (
                        <EyeOff className="w-5 h-5" strokeWidth={2} />
                      ) : (
                        <Eye className="w-5 h-5" strokeWidth={2} />
                      )}
                    </button>
                  </div>
                </div>

                {/* 错误提示 */}
                {error && (
                  <div className="px-3 py-2 bg-red-50 border border-red-200 rounded-lg text-red-600 text-sm flex items-center gap-2 animate-fade-in">
                    <div className="w-1.5 h-1.5 rounded-full bg-red-500" />
                    {error}
                  </div>
                )}

                {/* 登录按钮 */}
                <button
                  type="submit"
                  disabled={isLoading || !username.trim() || !password.trim()}
                  className="w-full py-3.5 mt-2 relative overflow-hidden rounded-xl font-semibold text-white bg-gradient-to-r from-forest-600 via-forest-500 to-emerald-600 shadow-lg shadow-forest-500/30 transition-all duration-300 hover:shadow-xl hover:shadow-forest-500/40 hover:-translate-y-0.5 active:translate-y-0 disabled:opacity-60 disabled:cursor-not-allowed disabled:hover:translate-y-0 disabled:hover:shadow-lg text-base"
                >
                  <span className="relative z-10 flex items-center justify-center gap-2">
                    {isLoading ? (
                      <>
                        <Loader2 className="w-5 h-5 animate-spin" />
                        登录中...
                      </>
                    ) : (
                      '登 录'
                    )}
                  </span>
                  <div className="absolute inset-0 bg-gradient-to-r from-forest-500 via-emerald-500 to-forest-600 opacity-0 hover:opacity-100 transition-opacity duration-300" />
                </button>
              </form>

              {/* 演示账号区 */}
              <div className="mt-7">
                <div className="flex items-center gap-3 mb-4">
                  <div className="flex-1 h-px bg-gradient-to-r from-transparent to-slate-200" />
                  <span className="text-xs text-slate-500 font-medium px-2">演示账号 一键登录</span>
                  <div className="flex-1 h-px bg-gradient-to-l from-transparent to-slate-200" />
                </div>
                
                <div className="grid grid-cols-2 gap-2.5">
                  {demoAccounts.map((account) => {
                    const IconComp = account.icon;
                    const isActive = username === account.username;
                    return (
                      <button
                        key={account.username}
                        type="button"
                        onClick={() => handleDemoClick(account)}
                        className={`group relative flex items-center gap-2.5 px-3 py-2.5 rounded-xl border transition-all duration-200 text-left overflow-hidden ${
                          isActive
                            ? 'border-forest-400 bg-forest-50 shadow-md shadow-forest-100'
                            : 'border-slate-200 bg-slate-50 hover:border-slate-300 hover:bg-white hover:shadow-sm'
                        }`}
                      >
                        <div className={`w-8 h-8 rounded-lg bg-gradient-to-br ${account.color} flex items-center justify-center flex-shrink-0 shadow-sm group-hover:scale-110 transition-transform duration-200`}>
                          <IconComp className="w-4 h-4 text-white" strokeWidth={2.5} />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className={`text-sm font-semibold truncate ${isActive ? 'text-forest-700' : 'text-slate-700'}`}>
                            {account.label}
                          </div>
                          <div className="text-xs text-slate-500 truncate">
                            {account.username}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>

          {/* 底部版权信息 */}
          <div className="mt-6 text-center space-y-1">
            <p className="text-xs text-slate-400/80">
              © 2026 城市园林绿化智慧养护管理平台 版权所有
            </p>
            <p className="text-xs text-slate-500/60">
              Smart Green Land Management Platform v1.0.0
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
