'use client';

import { useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  Briefcase,
  Building,
  ChevronDown,
  MapPin,
  Sparkles
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger
} from '@/components/ui/collapsible';
import { getUploadUrl } from '@/lib/media-url';
import {
  CRITERION_META,
  getCriteriaEntries,
  matchScoreBadgeClass,
  matchScoreLabel,
  resolveCriteriaBreakdown,
  buildFallbackBreakdown,
  toMatchPercent,
  type SuccessCriterionBreakdown,
  type SuccessMatchAnalysis,
  type SuccessMatchDetails
} from '@/lib/success-prediction-utils';

interface SuccessPredictionMatchCardProps {
  job: any;
  matchScore: number;
  matchDetails?: SuccessMatchDetails;
  analysis?: SuccessMatchAnalysis;
  alreadyApplied?: boolean;
  returnPath?: string;
  onApplyClick: () => void;
}

function CriterionCard({
  criterionKey,
  criterion
}: {
  criterionKey: string;
  criterion: SuccessCriterionBreakdown;
}) {
  const meta = CRITERION_META[criterionKey] || CRITERION_META.skills;
  const Icon = meta.icon;
  const score = toMatchPercent(criterion.score);

  return (
    <div
      className={`rounded-xl border p-4 shadow-sm transition-shadow hover:shadow-md ${meta.accent}`}>
      <div className="mb-3 flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-start gap-3">
          <div className="rounded-lg border bg-white/80 p-2 shadow-sm">
            <Icon className="h-4 w-4" />
          </div>
          <div className="min-w-0">
            <p className="text-sm font-semibold text-foreground">
              {criterion.label}
            </p>
            <p className="mt-0.5 text-xs text-muted-foreground">
              {criterion.weight
                ? `Weight ${criterion.weight}%${
                    criterion.weightedContribution != null
                      ? ` · +${criterion.weightedContribution} pts to match`
                      : ''
                  }`
                : 'Profile signal'}
            </p>
          </div>
        </div>
        <div className="shrink-0 text-right">
          <p className="text-lg font-bold tabular-nums text-foreground">
            {score}%
          </p>
        </div>
      </div>

      <Progress
        value={score}
        className="h-2.5 bg-muted/80 [&>div]:rounded-full"
        indicatorClassName={meta.bar}
      />

      {criterion.matchedCriteria ? (
        <p className="mt-2.5 text-xs font-medium text-foreground/80">
          {criterion.matchedCriteria}
        </p>
      ) : null}

      {criterion.explanation ? (
        <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
          {criterion.explanation}
        </p>
      ) : null}

      {(criterion.relevantItems?.length ?? 0) > 0 && (
        <p className="mt-2 text-[11px] leading-relaxed text-emerald-800">
          <span className="font-semibold">Counted: </span>
          {criterion.relevantItems!.slice(0, 5).join(', ')}
          {(criterion.relevantItems?.length ?? 0) > 5 ? '…' : ''}
        </p>
      )}

      {(criterion.excludedItems?.length ?? 0) > 0 && (
        <p className="mt-1 text-[11px] leading-relaxed text-amber-800">
          <span className="font-semibold">Excluded (not job-related): </span>
          {criterion.excludedItems!.slice(0, 4).join(', ')}
          {(criterion.excludedItems?.length ?? 0) > 4 ? '…' : ''}
        </p>
      )}

      {(criterion.missingRequired?.length ?? 0) > 0 && (
        <p className="mt-1 text-[11px] leading-relaxed text-rose-800">
          <span className="font-semibold">Missing from posting: </span>
          {criterion.missingRequired!.join(', ')}
        </p>
      )}
    </div>
  );
}

export function SuccessPredictionMatchCard({
  job,
  matchScore,
  matchDetails,
  analysis,
  alreadyApplied,
  returnPath = '/dashboard/applicant/success-prediction',
  onApplyClick
}: SuccessPredictionMatchCardProps) {
  const [open, setOpen] = useState(false);
  const score = toMatchPercent(matchScore);
  const jobId = job._id || job.id;
  const company = typeof job.companyId === 'object' ? job.companyId : null;
  const companyName = company?.name || job.companyName || 'Company';
  const location =
    [job.location?.city, job.location?.province].filter(Boolean).join(', ') ||
    (typeof job.location === 'string' ? job.location : '') ||
    'Location not specified';

  const breakdown =
    resolveCriteriaBreakdown(matchDetails, analysis) ||
    (matchDetails ? buildFallbackBreakdown(matchDetails) : null);
  const criteriaEntries = getCriteriaEntries(breakdown);
  const details = matchDetails || {};

  return (
    <article className="group overflow-hidden rounded-2xl border border-border/70 bg-card shadow-sm transition-all hover:border-primary/20 hover:shadow-md">
      <div className="border-b border-border/60 bg-gradient-to-br from-slate-50 via-white to-blue-50/40 p-4 md:p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 items-start gap-3">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl border bg-white shadow-sm">
              {company?.logo ? (
                <img
                  src={getUploadUrl(company.logo)}
                  alt={companyName}
                  className="h-full w-full object-cover"
                />
              ) : (
                <Building className="h-6 w-6 text-muted-foreground" />
              )}
            </div>
            <div className="min-w-0">
              <h3 className="font-display text-lg font-semibold tracking-tight text-foreground">
                {job.title || 'Untitled role'}
              </h3>
              <p className="text-sm text-muted-foreground">{companyName}</p>
              <p className="mt-1 flex items-center gap-1 text-xs text-muted-foreground">
                <MapPin className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">{location}</span>
              </p>
            </div>
          </div>

          <div className="flex shrink-0 flex-col items-end gap-1.5">
            <Badge
              className={`px-2.5 py-1 text-sm font-semibold ring-1 ${matchScoreBadgeClass(score)}`}>
              {score}% match
            </Badge>
            <span className="text-[11px] font-medium text-muted-foreground">
              {matchScoreLabel(score)}
            </span>
          </div>
        </div>

        {(details.totalYears != null || details.relevantYears != null) && (
          <div className="mt-4 flex flex-wrap gap-2">
            {details.totalYears != null && (
              <span className="rounded-full border bg-white/80 px-2.5 py-1 text-xs text-muted-foreground">
                {details.totalYears}y total experience
              </span>
            )}
            {details.relevantYears != null && (
              <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs text-emerald-800">
                {details.relevantYears}y relevant to this role
              </span>
            )}
            {matchDetails?.scoringSourceLabel && (
              <span className="rounded-full border border-slate-200 bg-white px-2.5 py-1 text-xs text-slate-700">
                {matchDetails.scoringSourceLabel}
              </span>
            )}
            {matchDetails?.scoreComposition?.pdsPercentage != null && (
              <span className="rounded-full border border-blue-200 bg-blue-50 px-2.5 py-1 text-xs text-blue-900">
                Criteria {matchDetails.scoreComposition.pdsPercentage}%
                {matchDetails.scoreComposition.aiScore != null
                  ? ` · AI ${matchDetails.scoreComposition.aiScore}%`
                  : ''}
              </span>
            )}
            {analysis?.source === 'ranking-unified-ai' && (
              <span className="inline-flex items-center gap-1 rounded-full border border-blue-200 bg-blue-50 px-2.5 py-1 text-xs text-blue-800">
                <Sparkles className="h-3 w-3" />
                Same as employer ranking
              </span>
            )}
          </div>
        )}
      </div>

      <div className="space-y-4 p-4 md:p-5">
        {analysis?.summary ? (
          <div className="rounded-xl border border-border/80 bg-slate-50/80 p-4">
            <p className="mb-2 text-xs font-semibold uppercase tracking-[0.08em] text-primary">
              Why this score
            </p>
            <p className="text-sm leading-relaxed text-foreground/90">
              {analysis.summary}
            </p>
          </div>
        ) : null}

        {(analysis?.strengths?.length ?? 0) > 0 && (
          <div>
            <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-emerald-700">
              Strengths
            </p>
            <ul className="space-y-1.5">
              {analysis!.strengths!.map(item => (
                <li
                  key={item}
                  className="rounded-lg border border-emerald-100 bg-emerald-50/60 px-3 py-2 text-xs leading-relaxed text-emerald-900">
                  {item}
                </li>
              ))}
            </ul>
          </div>
        )}

        {(analysis?.gaps?.length ?? 0) > 0 && (
          <div>
            <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-amber-800">
              Gaps to improve
            </p>
            <ul className="space-y-1.5">
              {analysis!.gaps!.map(item => (
                <li
                  key={item}
                  className="rounded-lg border border-amber-100 bg-amber-50/60 px-3 py-2 text-xs leading-relaxed text-amber-900">
                  {item}
                </li>
              ))}
            </ul>
          </div>
        )}

        <Collapsible open={open} onOpenChange={setOpen}>
          <CollapsibleTrigger asChild>
            <Button
              variant="outline"
              size="sm"
              className="h-9 w-full justify-between rounded-xl border-dashed">
              <span className="font-medium">
                {open ? 'Hide' : 'View'} detailed score breakdown
              </span>
              <ChevronDown
                className={`h-4 w-4 transition-transform ${open ? 'rotate-180' : ''}`}
              />
            </Button>
          </CollapsibleTrigger>
          <CollapsibleContent className="pt-4">
            {criteriaEntries.length > 0 ? (
              <div className="grid gap-3 md:grid-cols-2">
                {criteriaEntries.map(([key, criterion]) => (
                  <CriterionCard
                    key={key}
                    criterionKey={key}
                    criterion={criterion}
                  />
                ))}
              </div>
            ) : (
              <p className="rounded-xl border border-dashed px-4 py-6 text-center text-sm text-muted-foreground">
                Detailed breakdown is not available yet. Click Refresh matches
                to regenerate scores.
              </p>
            )}
          </CollapsibleContent>
        </Collapsible>

        <div className="flex flex-wrap gap-2 border-t border-border/60 pt-4">
          <Button variant="outline" size="sm" className="h-9 rounded-lg" asChild>
            <Link
              href={`/jobs/${jobId}?from=${encodeURIComponent(returnPath)}`}>
              <Briefcase className="mr-1.5 h-3.5 w-3.5" />
              View job
            </Link>
          </Button>
          <Button size="sm" className="h-9 rounded-lg" onClick={onApplyClick}>
            {alreadyApplied ? 'View status' : 'Apply'}
            <ArrowRight className="ml-1.5 h-3.5 w-3.5" />
          </Button>
        </div>
      </div>
    </article>
  );
}
