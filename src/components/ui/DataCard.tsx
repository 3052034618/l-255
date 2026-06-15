import { type ReactNode } from 'react';
import { Maximize2, Minimize2, RefreshCw, MoreHorizontal } from 'lucide-react';
import { useState } from 'react';
import { cn } from '@/lib/utils';

interface DataCardProps {
  title?: string;
  subtitle?: string;
  icon?: React.ElementType;
  actions?: ReactNode;
  showMore?: boolean;
  showExpand?: boolean;
  showRefresh?: boolean;
  refresh?: () => void;
  isLoading?: boolean;
  loadingRows?: number;
  scrollable?: boolean;
  maxHeight?: string;
  className?: string;
  headerClassName?: string;
  bodyClassName?: string;
  footer?: ReactNode;
  children?: ReactNode;
}

function Skeleton({ count = 1, className }: { count?: number; className?: string }) {
  return (
    <>
      {Array.from({ length: count }).map((_, i) => (
        <div
          key={i}
          className={cn(
            'h-4 rounded-md bg-slate-700/40 animate-pulse mb-2 last:mb-0',
            className
          )}
          style={{
            width: `${85 + Math.sin(i * 1.5) * 15}%`,
            animationDelay: `${i * 80}ms`,
          }}
        />
      ))}
    </>
  );
}

function SkeletonCard({ rows = 4 }: { rows?: number }) {
  return (
    <div className="space-y-4 animate-fade-in">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-slate-700/50 animate-pulse" />
        <div className="flex-1 space-y-2">
          <Skeleton count={1} className="h-5 w-1/3" />
          <Skeleton count={1} className="h-3 w-1/4" />
        </div>
      </div>
      <div className="divider" />
      <div className="grid grid-cols-3 gap-4">
        {[...Array(3)].map((_, i) => (
          <div key={i} className="p-3 rounded-xl bg-slate-800/40 space-y-2">
            <Skeleton count={1} className="h-3 w-1/2" />
            <Skeleton count={1} className="h-6 w-full" />
            <Skeleton count={1} className="h-3 w-3/4" />
          </div>
        ))}
      </div>
      <div className="h-40 rounded-xl bg-slate-800/40 animate-pulse" />
      <Skeleton count={rows} />
    </div>
  );
}

export default function DataCard({
  title,
  subtitle,
  icon: Icon,
  actions,
  showMore = false,
  showExpand = false,
  showRefresh = false,
  refresh,
  isLoading = false,
  loadingRows = 6,
  scrollable = false,
  maxHeight,
  className,
  headerClassName,
  bodyClassName,
  footer,
  children,
}: DataCardProps) {
  const [isExpanded, setIsExpanded] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [showMenu, setShowMenu] = useState(false);

  const handleRefresh = () => {
    if (refresh) {
      setIsRefreshing(true);
      refresh();
      setTimeout(() => setIsRefreshing(false), 800);
    }
  };

  const hasHeader = title || actions || showExpand || showRefresh || showMore;

  return (
    <div
      className={cn(
        'glass-card flex flex-col overflow-hidden transition-all duration-300',
        isExpanded && 'fixed inset-6 z-50 !rounded-3xl !shadow-2xl',
        className
      )}
    >
      {hasHeader && (
        <div className={cn(
          'flex items-center justify-between gap-3 px-5 py-4 border-b border-slate-700/40 bg-slate-800/30 shrink-0',
          headerClassName
        )}>
          <div className="flex items-center gap-3 min-w-0">
            {Icon && (
              <div className={cn(
                'w-9 h-9 rounded-xl flex items-center justify-center shrink-0',
                'bg-forest-500/15 text-forest-400 border border-forest-500/20'
              )}>
                <Icon className="w-5 h-5" />
              </div>
            )}
            <div className="min-w-0">
              {title && (
                <h3 className="text-base font-semibold text-slate-100 truncate tracking-wide">
                  {title}
                </h3>
              )}
              {subtitle && (
                <p className="text-xs text-slate-500 mt-0.5 truncate">{subtitle}</p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            {actions}

            {showRefresh && (
              <button
                onClick={handleRefresh}
                disabled={isRefreshing}
                className="p-2 rounded-lg text-slate-400 hover:text-slate-200 hover:bg-slate-700/50 transition-all disabled:opacity-50"
                title="刷新"
              >
                <RefreshCw className={cn('w-4 h-4', isRefreshing && 'animate-spin')} />
              </button>
            )}

            {showExpand && (
              <button
                onClick={() => setIsExpanded(!isExpanded)}
                className="p-2 rounded-lg text-slate-400 hover:text-slate-200 hover:bg-slate-700/50 transition-all"
                title={isExpanded ? '还原' : '全屏'}
              >
                {isExpanded ? (
                  <Minimize2 className="w-4 h-4" />
                ) : (
                  <Maximize2 className="w-4 h-4" />
                )}
              </button>
            )}

            {showMore && (
              <div className="relative">
                <button
                  onClick={() => setShowMenu(!showMenu)}
                  className="p-2 rounded-lg text-slate-400 hover:text-slate-200 hover:bg-slate-700/50 transition-all"
                  title="更多"
                >
                  <MoreHorizontal className="w-4 h-4" />
                </button>
                {showMenu && (
                  <div
                    className="absolute right-0 mt-2 w-40 py-1 bg-slate-800 border border-slate-700/60 rounded-xl shadow-2xl z-50 animate-fade-in-up"
                    onMouseLeave={() => setShowMenu(false)}
                  >
                    <button className="w-full px-4 py-2 text-left text-sm text-slate-300 hover:bg-slate-700/40 transition-colors">
                      导出数据
                    </button>
                    <button className="w-full px-4 py-2 text-left text-sm text-slate-300 hover:bg-slate-700/40 transition-colors">
                      查看详情
                    </button>
                    <button className="w-full px-4 py-2 text-left text-sm text-slate-300 hover:bg-slate-700/40 transition-colors">
                      设置
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      <div
        className={cn(
          'flex-1 min-h-0',
          scrollable && 'overflow-y-auto scrollbar-thin',
          bodyClassName
        )}
        style={maxHeight ? { maxHeight: isExpanded ? 'none' : maxHeight } : undefined}
      >
        {isLoading ? (
          <div className="p-5">
            <SkeletonCard rows={loadingRows} />
          </div>
        ) : (
          <div className="h-full">{children}</div>
        )}
      </div>

      {footer && (
        <div className="px-5 py-3 border-t border-slate-700/40 bg-slate-800/20 shrink-0">
          {footer}
        </div>
      )}
    </div>
  );
}

export { Skeleton, SkeletonCard };
