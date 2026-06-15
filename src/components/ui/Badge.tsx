import type { CSSProperties, ReactNode } from 'react';
import { cn } from '@/lib/utils';

export type BadgeVariant =
  | 'success'
  | 'warning'
  | 'danger'
  | 'info'
  | 'pending'
  | 'processing'
  | 'default';

export type BadgeSize = 'sm' | 'md' | 'lg';

interface BadgeProps {
  variant?: BadgeVariant;
  size?: BadgeSize;
  dot?: boolean;
  pulse?: boolean;
  icon?: ReactNode;
  children?: ReactNode;
  className?: string;
  style?: CSSProperties;
  color?: string;
}

const VARIANT_STYLES: Record<BadgeVariant, string> = {
  success:
    'bg-emerald-500/15 text-emerald-400 border-emerald-500/30 [&>span.dot]:bg-emerald-400',
  warning:
    'bg-amber-500/15 text-amber-400 border-amber-500/30 [&>span.dot]:bg-amber-400',
  danger:
    'bg-red-500/15 text-red-400 border-red-500/30 [&>span.dot]:bg-red-400',
  info:
    'bg-blue-500/15 text-blue-400 border-blue-500/30 [&>span.dot]:bg-blue-400',
  pending:
    'bg-violet-500/15 text-violet-400 border-violet-500/30 [&>span.dot]:bg-violet-400',
  processing:
    'bg-cyan-500/15 text-cyan-400 border-cyan-500/30 [&>span.dot]:bg-cyan-400',
  default:
    'bg-slate-500/15 text-slate-400 border-slate-500/30 [&>span.dot]:bg-slate-400',
};

const SIZE_STYLES: Record<BadgeSize, string> = {
  sm: 'px-1.5 py-0.5 text-[11px] gap-1',
  md: 'px-2.5 py-0.5 text-xs gap-1.5',
  lg: 'px-3 py-1 text-sm gap-2',
};

export default function Badge({
  variant = 'default',
  size = 'md',
  dot = false,
  pulse = false,
  icon,
  children,
  className,
  style,
  color,
}: BadgeProps) {
  const customStyle: CSSProperties = { ...style };

  if (color) {
    customStyle.backgroundColor = `${color}20`;
    customStyle.color = color;
    customStyle.borderColor = `${color}50`;
  }

  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full border font-medium whitespace-nowrap',
        VARIANT_STYLES[variant],
        SIZE_STYLES[size],
        className
      )}
      style={color ? customStyle : style}
    >
      {dot && (
        <span
          className={cn(
            'dot relative inline-flex items-center justify-center flex-shrink-0',
            size === 'sm' ? 'w-1.5 h-1.5' : size === 'md' ? 'w-2 h-2' : 'w-2.5 h-2.5'
          )}
        >
          {pulse && (
            <span
              className="dot absolute inline-flex w-full h-full rounded-full opacity-60"
              style={{
                backgroundColor: color || 'currentColor',
                animation: 'pulseBadge 1.5s cubic-bezier(0, 0, 0.2, 1) infinite',
              }}
            />
          )}
          <span
            className="dot relative inline-flex w-full h-full rounded-full"
            style={{
              backgroundColor: color || 'currentColor',
            }}
          />
        </span>
      )}
      {!dot && icon && (
        <span className="flex-shrink-0">{icon}</span>
      )}
      {children && <span className="leading-tight">{children}</span>}
    </span>
  );
}

export function StatusBadge({
  status,
  type,
  size = 'md',
}: {
  status: string;
  type: 'workorder' | 'pest' | 'device' | 'repair' | 'settlement';
  size?: BadgeSize;
}) {
  const configs: Record<string, Record<string, { label: string; variant: BadgeVariant; pulse?: boolean; dot?: boolean }>> = {
    workorder: {
      pending: { label: '待处理', variant: 'warning', dot: true },
      in_progress: { label: '进行中', variant: 'processing', pulse: true, dot: true },
      completed: { label: '已完成', variant: 'success', dot: true },
      escalated: { label: '已升级', variant: 'danger', pulse: true, dot: true },
      closed: { label: '已关闭', variant: 'default', dot: true },
    },
    pest: {
      pending_identify: { label: '待识别', variant: 'warning', dot: true },
      identified: { label: '已识别', variant: 'info', dot: true },
      pending_approval: { label: '待审批', variant: 'pending', dot: true },
      in_treatment: { label: '防治中', variant: 'processing', pulse: true, dot: true },
      pending_recheck: { label: '待复查', variant: 'warning', dot: true },
      closed: { label: '已闭环', variant: 'success', dot: true },
    },
    device: {
      online: { label: '在线', variant: 'success', pulse: true, dot: true },
      offline: { label: '离线', variant: 'warning', dot: true },
      fault: { label: '故障', variant: 'danger', pulse: true, dot: true },
    },
    repair: {
      pending: { label: '待派单', variant: 'warning', dot: true },
      assigned: { label: '已派单', variant: 'info', dot: true },
      in_progress: { label: '维修中', variant: 'processing', pulse: true, dot: true },
      completed: { label: '已完成', variant: 'success', dot: true },
      closed: { label: '已关闭', variant: 'default', dot: true },
      reassigned: { label: '已改派', variant: 'pending', dot: true },
    },
    settlement: {
      draft: { label: '草稿', variant: 'default', dot: true },
      confirmed: { label: '已确认', variant: 'info', dot: true },
      paid: { label: '已结算', variant: 'success', dot: true },
    },
  };

  const config = configs[type]?.[status];

  if (!config) {
    return <Badge variant="default">{status}</Badge>;
  }

  return (
    <Badge
      variant={config.variant}
      dot={config.dot}
      pulse={config.pulse}
      size={size}
    >
      {config.label}
    </Badge>
  );
}

export function PriorityBadge({ priority }: { priority: string }) {
  const configs: Record<string, { label: string; variant: BadgeVariant }> = {
    low: { label: '低优先级', variant: 'info' },
    medium: { label: '中优先级', variant: 'warning' },
    high: { label: '高优先级', variant: 'danger' },
    urgent: { label: '紧急', variant: 'danger' },
    severe: { label: '严重', variant: 'danger' },
    light: { label: '轻微', variant: 'info' },
  };

  const config = configs[priority] || { label: priority, variant: 'default' as BadgeVariant };

  return (
    <Badge variant={config.variant} dot>
      {config.label}
    </Badge>
  );
}
