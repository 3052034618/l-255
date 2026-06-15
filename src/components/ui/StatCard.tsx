import { useEffect, useRef, useState } from 'react';
import { TrendingUp, TrendingDown, type LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';

export type StatColorScheme = 'green' | 'blue' | 'orange' | 'purple';

interface ColorConfig {
  gradient: string;
  border: string;
  text: string;
  accent: string;
  glow: string;
  sparkline: string;
}

const COLOR_CONFIGS: Record<StatColorScheme, ColorConfig> = {
  green: {
    gradient: 'from-forest-900/80 via-forest-800/50 to-slate-900/80',
    border: 'border-forest-500/30',
    text: 'text-forest-300',
    accent: 'text-forest-400',
    glow: 'shadow-forest-500/10',
    sparkline: '#4CAF78',
  },
  blue: {
    gradient: 'from-blue-900/80 via-blue-800/40 to-slate-900/80',
    border: 'border-blue-500/30',
    text: 'text-blue-300',
    accent: 'text-blue-400',
    glow: 'shadow-blue-500/10',
    sparkline: '#60a5fa',
  },
  orange: {
    gradient: 'from-orange-900/70 via-orange-800/40 to-slate-900/80',
    border: 'border-orange-500/30',
    text: 'text-orange-300',
    accent: 'text-orange-400',
    glow: 'shadow-orange-500/10',
    sparkline: '#fb923c',
  },
  purple: {
    gradient: 'from-purple-900/70 via-purple-800/40 to-slate-900/80',
    border: 'border-purple-500/30',
    text: 'text-purple-300',
    accent: 'text-purple-400',
    glow: 'shadow-purple-500/10',
    sparkline: '#c084fc',
  },
};

interface StatCardProps {
  title: string;
  value: number;
  prefix?: string;
  suffix?: string;
  decimals?: number;
  trend?: number;
  trendLabel?: string;
  icon?: LucideIcon;
  colorScheme?: StatColorScheme;
  sparklineData?: number[];
  updatedAt?: string;
  className?: string;
}

function useCountUp(target: number, duration: number = 1200, decimals: number = 0) {
  const [value, setValue] = useState(0);
  const rafRef = useRef<number>();
  const startTimeRef = useRef<number>();
  const startValueRef = useRef(0);

  useEffect(() => {
    startValueRef.current = 0;
    startTimeRef.current = undefined;

    const animate = (timestamp: number) => {
      if (!startTimeRef.current) startTimeRef.current = timestamp;
      const progress = Math.min((timestamp - startTimeRef.current) / duration, 1);
      const easeOutQuart = 1 - Math.pow(1 - progress, 4);
      const current = startValueRef.current + (target - startValueRef.current) * easeOutQuart;
      setValue(parseFloat(current.toFixed(decimals)));

      if (progress < 1) {
        rafRef.current = requestAnimationFrame(animate);
      }
    };

    rafRef.current = requestAnimationFrame(animate);
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [target, duration, decimals]);

  return value;
}

function Sparkline({ data, color, width = 120, height = 48 }: {
  data: number[];
  color: string;
  width?: number;
  height?: number;
}) {
  if (data.length < 2) return null;

  const min = Math.min(...data);
  const max = Math.max(...data);
  const range = max - min || 1;
  const padding = 4;

  const points = data.map((v, i) => {
    const x = padding + (i / (data.length - 1)) * (width - padding * 2);
    const y = height - padding - ((v - min) / range) * (height - padding * 2);
    return `${x},${y}`;
  }).join(' ');

  const areaPoints = [
    `${padding},${height - padding}`,
    points,
    `${width - padding},${height - padding}`,
  ].join(' ');

  return (
    <svg width={width} height={height} className="overflow-visible">
      <defs>
        <linearGradient id={`spark-grad-${color.replace('#', '')}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.35" />
          <stop offset="100%" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>
      <polygon
        points={areaPoints}
        fill={`url(#spark-grad-${color.replace('#', '')})`}
      />
      <polyline
        points={points}
        fill="none"
        stroke={color}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle
        cx={padding + ((data.length - 1) / (data.length - 1)) * (width - padding * 2)}
        cy={height - padding - ((data[data.length - 1] - min) / range) * (height - padding * 2)}
        r="3"
        fill={color}
        stroke="#fff"
        strokeWidth="1.5"
        strokeOpacity="0.3"
      />
    </svg>
  );
}

export default function StatCard({
  title,
  value,
  prefix = '',
  suffix = '',
  decimals = 0,
  trend,
  trendLabel,
  icon: Icon,
  colorScheme = 'green',
  sparklineData,
  updatedAt,
  className,
}: StatCardProps) {
  const config = COLOR_CONFIGS[colorScheme];
  const animatedValue = useCountUp(value, 1400, decimals);
  const [isVisible, setIsVisible] = useState(false);
  const cardRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.1 }
    );
    if (cardRef.current) observer.observe(cardRef.current);
    return () => observer.disconnect();
  }, []);

  const formatNumber = (num: number) => {
    if (num >= 10000) {
      return (num / 10000).toFixed(decimals > 0 ? 1 : 0) + '万';
    }
    return num.toLocaleString('zh-CN', {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    });
  };

  const isPositive = trend !== undefined && trend >= 0;

  return (
    <div
      ref={cardRef}
      className={cn(
        'relative overflow-hidden rounded-2xl border backdrop-blur-md bg-gradient-to-br p-5 shadow-xl transition-all duration-500',
        config.gradient,
        config.border,
        config.glow,
        isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4',
        className
      )}
    >
      <div
        className={cn(
          'absolute -top-20 -right-20 w-40 h-40 rounded-full blur-3xl opacity-20 transition-all duration-700',
          colorScheme === 'green' && 'bg-forest-500',
          colorScheme === 'blue' && 'bg-blue-500',
          colorScheme === 'orange' && 'bg-orange-500',
          colorScheme === 'purple' && 'bg-purple-500',
          isVisible && 'scale-110'
        )}
      />

      <div className="relative flex items-start justify-between gap-4">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1">
            {Icon && (
              <Icon className={cn('w-4 h-4 flex-shrink-0', config.accent)} />
            )}
            <span className="text-sm font-medium text-slate-400 tracking-wide">{title}</span>
          </div>

          <div className="flex items-baseline gap-1 mt-2">
            {prefix && (
              <span className={cn('text-lg font-semibold', config.text)}>{prefix}</span>
            )}
            <span className={cn(
              'text-4xl font-bold tracking-tight tabular-nums font-serif-sc',
              config.accent
            )}>
              {formatNumber(animatedValue)}
            </span>
            {suffix && (
              <span className={cn('text-lg font-semibold ml-0.5', config.text)}>{suffix}</span>
            )}
          </div>

          {trend !== undefined && (
            <div className="flex items-center gap-1.5 mt-3">
              <span className={cn(
                'inline-flex items-center gap-0.5 px-2 py-0.5 rounded-md text-xs font-semibold',
                isPositive
                  ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
                  : 'bg-red-500/15 text-red-400 border border-red-500/30'
              )}>
                {isPositive ? (
                  <TrendingUp className="w-3 h-3" />
                ) : (
                  <TrendingDown className="w-3 h-3" />
                )}
                {Math.abs(trend).toFixed(1)}%
              </span>
              {trendLabel && (
                <span className="text-xs text-slate-500">{trendLabel}</span>
              )}
            </div>
          )}
        </div>

        <div className="flex-shrink-0">
          {sparklineData && sparklineData.length >= 2 ? (
            <Sparkline data={sparklineData} color={config.sparkline} />
          ) : Icon ? (
            <div className={cn(
              'w-14 h-14 rounded-2xl flex items-center justify-center',
              colorScheme === 'green' && 'bg-forest-500/20',
              colorScheme === 'blue' && 'bg-blue-500/20',
              colorScheme === 'orange' && 'bg-orange-500/20',
              colorScheme === 'purple' && 'bg-purple-500/20',
            )}>
              <Icon className={cn('w-7 h-7', config.accent)} />
            </div>
          ) : null}
        </div>
      </div>

      {updatedAt && (
        <div className="relative mt-4 pt-3 border-t border-slate-700/40 flex items-center justify-between">
          <span className="text-xs text-slate-500 flex items-center gap-1">
            <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <circle cx="12" cy="12" r="9" strokeWidth="1.5" />
              <path d="M12 7v5l3 2" strokeWidth="1.5" strokeLinecap="round" />
            </svg>
            {updatedAt}
          </span>
          <div className="flex -space-x-1">
            {[...Array(3)].map((_, i) => (
              <div
                key={i}
                className={cn(
                  'w-1.5 h-1.5 rounded-full opacity-60',
                  colorScheme === 'green' && 'bg-forest-500',
                  colorScheme === 'blue' && 'bg-blue-500',
                  colorScheme === 'orange' && 'bg-orange-500',
                  colorScheme === 'purple' && 'bg-purple-500',
                )}
                style={{ animationDelay: `${i * 150}ms` }}
              />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
