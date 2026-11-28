import { cn } from '@/lib/cn';
import type { LucideIcon } from 'lucide-react';

interface Props {
  label: string;
  value: React.ReactNode;
  icon?: LucideIcon;
  tone?: 'default' | 'success' | 'warning' | 'destructive' | 'info';
  hint?: React.ReactNode;
  trend?: { value: string; positive?: boolean };
}

const TONES = {
  default: 'bg-accent-soft text-accent',
  success: 'bg-success/10 text-success',
  warning: 'bg-warning/15 text-warning-foreground dark:text-warning',
  destructive: 'bg-destructive/10 text-destructive',
  info: 'bg-info/10 text-info',
} as const;

export function StatCard({ label, value, icon: Icon, tone = 'default', hint, trend }: Props) {
  return (
    <div className="group rounded-xl border border-border/80 bg-card p-5 shadow-elev-sm ring-subtle transition-all hover:-translate-y-0.5 hover:shadow-elev-md">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0 flex-1">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
            {label}
          </div>
          <div className="mt-2 text-2xl font-semibold tabular-nums tracking-tight">{value}</div>
          {hint || trend ? (
            <div className="mt-1.5 flex items-center gap-2 text-xs text-muted-foreground">
              {trend ? (
                <span
                  className={cn(
                    'inline-flex items-center gap-0.5 rounded-md px-1.5 py-0.5 text-[11px] font-medium',
                    trend.positive !== false
                      ? 'bg-success/10 text-success'
                      : 'bg-destructive/10 text-destructive',
                  )}
                >
                  {trend.positive !== false ? '↑' : '↓'} {trend.value}
                </span>
              ) : null}
              {hint}
            </div>
          ) : null}
        </div>
        {Icon ? (
          <div
            className={cn(
              'flex h-10 w-10 shrink-0 items-center justify-center rounded-lg transition-colors',
              TONES[tone],
            )}
          >
            <Icon className="h-5 w-5" />
          </div>
        ) : null}
      </div>
    </div>
  );
}
