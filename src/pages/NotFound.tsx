import { useNavigate, Link } from 'react-router-dom';
import { 
  TreeDeciduous, 
  Home, 
  Search, 
  ArrowLeft, 
  Sprout, 
  Leaf, 
  TreePine,
  Bird
} from 'lucide-react';

export default function NotFound() {
  const navigate = useNavigate();

  return (
    <div className="relative min-h-screen w-full overflow-hidden bg-gradient-to-br from-slate-900 via-forest-950 to-slate-950 flex items-center justify-center px-4 py-8">
      {/* 背景装饰 */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        {/* 网格背景 */}
        <div className="absolute inset-0 bg-grid opacity-20" />

        {/* 漂浮植物装饰 */}
        <svg 
          className="absolute top-16 left-[8%] w-40 h-40 text-forest-500/15 animate-float" 
          style={{ animationDelay: '0s' }}
          viewBox="0 0 100 100"
        >
          <TreePine 
            className="w-full h-full" 
            stroke="currentColor" 
            strokeWidth="1.5" 
            fill="none"
          />
        </svg>

        <svg 
          className="absolute top-[25%] right-[10%] w-32 h-32 text-emerald-500/12 animate-float rotate-12" 
          style={{ animationDelay: '1s' }}
          viewBox="0 0 100 100"
        >
          <Leaf 
            className="w-full h-full" 
            stroke="currentColor" 
            strokeWidth="1.5" 
            fill="none"
          />
        </svg>

        <svg 
          className="absolute bottom-[20%] left-[12%] w-28 h-28 text-forest-400/15 animate-float -rotate-12" 
          style={{ animationDelay: '2s' }}
          viewBox="0 0 100 100"
        >
          <Sprout 
            className="w-full h-full" 
            stroke="currentColor" 
            strokeWidth="1.5" 
            fill="none"
          />
        </svg>

        {/* 小鸟装饰 */}
        <svg 
          className="absolute top-[35%] left-[20%] w-10 h-10 text-slate-500/30 animate-float" 
          style={{ animationDelay: '0.5s' }}
          viewBox="0 0 24 24"
          fill="none"
        >
          <path 
            d="M16 7h.01M3.75 14.25C4.5 15 6 16 8 16c2.5 0 4-1.5 4-3 0 1.5 1.5 3 4 3 2 0 3.5-1 4.25-1.75M14 9c0-1.5-1-3-3-3s-3 1.5-3 3 1 3 3 3 3-1.5 3-3z" 
            stroke="currentColor" 
            strokeWidth="1.5" 
            strokeLinecap="round" 
            strokeLinejoin="round"
          />
        </svg>

        {/* 径向光晕 */}
        <div className="absolute top-1/3 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] rounded-full bg-forest-600/10 blur-3xl" />
        <div className="absolute bottom-0 right-1/4 w-[400px] h-[400px] rounded-full bg-emerald-700/10 blur-3xl" />
      </div>

      {/* 主内容 */}
      <div className="relative z-10 max-w-2xl w-full text-center">
        {/* 创意插图 */}
        <div className="relative inline-block mb-8">
          {/* 404 大号文字 */}
          <div className="relative">
            <h2 className="text-[140px] md:text-[200px] font-black leading-none tracking-tighter">
              <span className="bg-clip-text text-transparent bg-gradient-to-b from-forest-300 via-forest-500 to-forest-800 drop-shadow-2xl">
                404
              </span>
            </h2>
            
            {/* 中央插图 - 迷路的小动物在森林里 */}
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
              <div className="relative">
                {/* 树木背景 */}
                <svg 
                  className="w-32 h-32 md:w-44 md:h-44 text-forest-600/40" 
                  viewBox="0 0 100 100"
                  fill="currentColor"
                >
                  <ellipse cx="50" cy="42" rx="38" ry="32" opacity="0.3" />
                  <path 
                    d="M50 8 L22 48 L34 48 L18 78 L40 78 L40 92 L60 92 L60 78 L82 78 L66 48 L78 48 Z" 
                    fill="currentColor"
                    opacity="0.6"
                  />
                </svg>
                
                {/* 小树苗装饰 */}
                <div className="absolute -bottom-2 left-1/2 -translate-x-1/2">
                  <div className="w-16 h-16 md:w-20 md:h-20 rounded-2xl bg-gradient-to-br from-forest-500 to-emerald-700 flex items-center justify-center shadow-xl shadow-forest-500/40 border-4 border-slate-900">
                    <TreeDeciduous className="w-9 h-9 md:w-11 md:h-11 text-white" strokeWidth={2} />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* 提示文字 */}
        <div className="space-y-3 mb-8">
          <h1 className="text-2xl md:text-3xl font-bold text-white font-serif-sc">
            哎呀，这片绿地迷路了
          </h1>
          <p className="text-slate-400 text-sm md:text-base max-w-md mx-auto leading-relaxed">
            您访问的页面可能已被移除、名称已更改，
            <br className="hidden sm:block" />
            或者暂时不可用。让我们带您回到熟悉的地方。
          </p>
        </div>

        {/* 搜索框 */}
        <div className="max-w-md mx-auto mb-8">
          <div className="relative group">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-500 group-focus-within:text-forest-400 transition-colors" />
            <input
              type="text"
              placeholder="搜索绿地、工单、植物..."
              className="w-full pl-12 pr-4 py-3.5 bg-slate-800/60 backdrop-blur border border-slate-700/60 rounded-2xl text-slate-200 placeholder-slate-500 transition-all duration-200 focus:outline-none focus:border-forest-500/50 focus:ring-4 focus:ring-forest-500/10 focus:bg-slate-800/80 text-sm"
            />
          </div>
        </div>

        {/* 操作按钮 */}
        <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
          <button
            onClick={() => navigate(-1)}
            className="group flex items-center gap-2.5 px-5 py-3 bg-slate-800/60 backdrop-blur border border-slate-700/60 rounded-xl text-slate-300 font-medium hover:bg-slate-700/80 hover:border-slate-600 hover:text-white transition-all duration-200"
          >
            <ArrowLeft className="w-4.5 h-4.5 group-hover:-translate-x-0.5 transition-transform" strokeWidth={2} />
            返回上一页
          </button>
          
          <Link
            to="/dashboard"
            className="group flex items-center gap-2.5 px-6 py-3 bg-gradient-to-r from-forest-600 via-forest-500 to-emerald-600 rounded-xl text-white font-semibold shadow-lg shadow-forest-500/30 hover:shadow-xl hover:shadow-forest-500/40 hover:-translate-y-0.5 transition-all duration-200"
          >
            <Home className="w-4.5 h-4.5" strokeWidth={2} />
            返回首页
          </Link>
        </div>

        {/* 快捷链接 */}
        <div className="mt-10 pt-6 border-t border-slate-800/60">
          <p className="text-xs text-slate-500 mb-4 uppercase tracking-wider">
            您可能想访问
          </p>
          <div className="flex flex-wrap items-center justify-center gap-2">
            {[
              { label: '数据看板', path: '/dashboard' },
              { label: '绿地列表', path: '/greenland' },
              { label: '工单管理', path: '/workorders' },
              { label: '植物库', path: '/plants' },
            ].map((item) => (
              <Link
                key={item.path}
                to={item.path}
                className="px-4 py-2 rounded-lg text-sm text-slate-400 bg-slate-800/40 border border-slate-700/40 hover:bg-forest-500/10 hover:border-forest-500/30 hover:text-forest-300 transition-all duration-200"
              >
                {item.label}
              </Link>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
