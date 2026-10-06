'use client';

import { Sparkles, Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';

export function AnalyticsInsightPanel({
  insight,
  loading = false,
  source
}: {
  insight?: string;
  loading?: boolean;
  source?: 'openai' | 'rules';
}) {
  if (loading) {
    return (
      <div className="mt-4 flex items-start gap-2 rounded-lg border border-primary/15 bg-primary/5 p-3">
        <Loader2 className="mt-0.5 h-4 w-4 shrink-0 animate-spin text-primary" />
        <p className="text-sm text-muted-foreground">Generating AI analysis…</p>
      </div>
    );
  }

  if (!insight) return null;

  return (
    <div className="mt-4 rounded-lg border border-primary/15 bg-gradient-to-br from-primary/5 to-transparent p-3">
      <div className="mb-1.5 flex items-center gap-2">
        <Sparkles className="h-4 w-4 text-primary" />
        <span className="text-xs font-semibold uppercase tracking-wide text-primary">
          AI analysis
        </span>
        {source === 'openai' ? (
          <span className="rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-medium text-primary">
            OpenAI
          </span>
        ) : null}
      </div>
      <p className="text-sm leading-relaxed text-muted-foreground">{insight}</p>
    </div>
  );
}

export function AnalyticsVisualCard({
  title,
  description,
  children,
  insight,
  insightLoading,
  insightSource,
  className
}: {
  title: string;
  description?: string;
  children: React.ReactNode;
  insight?: string;
  insightLoading?: boolean;
  insightSource?: 'openai' | 'rules';
  className?: string;
}) {
  return (
    <section
      className={cn(
        'flex h-full flex-col rounded-xl border border-border bg-card p-4 shadow-sm md:p-5',
        className
      )}>
      <div className="mb-4">
        <h3 className="text-base font-semibold text-foreground">{title}</h3>
        {description ? (
          <p className="mt-1 text-sm text-muted-foreground">{description}</p>
        ) : null}
      </div>
      <div className="min-h-[280px] flex-1">{children}</div>
      <AnalyticsInsightPanel
        insight={insight}
        loading={insightLoading}
        source={insightSource}
      />
    </section>
  );
}
