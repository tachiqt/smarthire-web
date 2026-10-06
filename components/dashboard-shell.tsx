import { cn } from '@/lib/utils';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import type { LucideIcon } from 'lucide-react';

export function DashboardShell({
  children,
  className
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        'w-full max-w-full min-w-0 overflow-x-hidden px-3 py-5 sm:px-4 md:px-5 md:py-6 lg:px-6',
        className
      )}>
      <div className="min-w-0 space-y-6 md:space-y-8">{children}</div>
    </div>
  );
}

export function DashboardPageHeader({
  title,
  description,
  action,
  className
}: {
  title: string;
  description?: string;
  action?: {
    label: string;
    href: string;
    icon?: LucideIcon;
  };
  className?: string;
}) {
  const Icon = action?.icon;
  return (
    <div
      className={cn(
        'flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between',
        className
      )}>
      <div className="min-w-0 space-y-1.5">
        <h1 className="font-display text-2xl font-semibold tracking-tight text-foreground md:text-3xl">
          {title}
        </h1>
        {description ? (
          <p className="max-w-3xl text-sm leading-relaxed text-muted-foreground md:text-base">
            {description}
          </p>
        ) : null}
      </div>
      {action ? (
        <Button asChild className="shrink-0">
          <Link href={action.href}>
            {Icon ? <Icon className="mr-2 h-4 w-4" /> : null}
            {action.label}
          </Link>
        </Button>
      ) : null}
    </div>
  );
}

export function DashboardStatCard({
  label,
  value,
  icon: Icon,
  hint
}: {
  label: string;
  value: React.ReactNode;
  icon?: LucideIcon;
  hint?: string;
}) {
  return (
    <div className="dashboard-surface p-4 md:p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm font-medium text-muted-foreground">{label}</p>
          <p className="mt-1.5 text-2xl font-semibold tracking-tight text-foreground">
            {value}
          </p>
          {hint ? (
            <p className="mt-1 text-sm text-muted-foreground">{hint}</p>
          ) : null}
        </div>
        {Icon ? (
          <div className="rounded-xl bg-primary/10 p-2.5 text-primary">
            <Icon className="h-5 w-5" />
          </div>
        ) : null}
      </div>
    </div>
  );
}
