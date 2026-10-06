'use client';

import { Suspense, useCallback, useEffect, useMemo, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle
} from '@/components/ui/dialog';
import {
  Award,
  Loader2,
  RefreshCw,
  User,
  Briefcase,
  ChevronRight,
  CheckCircle,
  XCircle,
  Users
} from 'lucide-react';
import { authAPI, jobAPI } from '@/lib/api-service';
import applicantRankingAPI from '@/lib/api/applicantRankingAPI';
import {
  partitionRankings,
  RANKING_MET_THRESHOLD,
  withDisplayRank
} from '@/lib/ranking-utils';
import { useToast } from '@/components/ui/use-toast';
import {
  DashboardShell,
  DashboardPageHeader,
  DashboardStatCard
} from '@/components/dashboard-shell';

type JobOption = {
  _id: string;
  title: string;
  status?: string;
  applicationCount?: number;
};

type CriterionScore = {
  label?: string;
  score?: number;
  earnedPoints?: number;
  maxPoints?: number;
  weight?: number;
  enabled?: boolean;
  matchedCriteria?: string;
  details?: string;
  explanation?: string;
  aiInsight?: string;
  relevantItems?: string[];
  excludedItems?: string[];
};

type Ranking = {
  _id: string;
  rank?: number;
  overallScore?: number;
  percentile?: number;
  totalApplicants?: number;
  status?: string;
  pdsScoreBreakdown?: {
    totalScore?: number;
    maxPossibleScore?: number;
    source?: string;
    scoringSystemUsed?: string;
    criteria?: Record<string, CriterionScore>;
    criteriaScores?: Record<string, CriterionScore>;
  };
  matchReasons?: string[];
  concerns?: string[];
  strengths?: string[];
  aiSummary?: string;
  recommendation?: string;
  aiScore?: number;
  scoreComposition?: {
    pdsWeight?: number;
    aiWeight?: number;
    pdsPercentage?: number | null;
    aiScore?: number;
  };
  applicantId?: {
    _id?: string;
    firstName?: string;
    lastName?: string;
    email?: string;
  };
  applicationId?: string | { _id?: string };
};

function recommendationLabel(value?: string) {
  switch (value) {
    case 'strong_hire':
      return 'Strong hire';
    case 'hire':
      return 'Hire';
    case 'consider':
      return 'Consider';
    case 'weak_fit':
      return 'Weak fit';
    case 'not_recommended':
      return 'Not recommended';
    default:
      return null;
  }
}

function applicantName(r: Ranking) {
  const a = r.applicantId;
  if (!a) return 'Unknown applicant';
  const name = `${a.firstName || ''} ${a.lastName || ''}`.trim();
  return name || a.email || 'Unknown applicant';
}

function scoreBadgeClass(score?: number) {
  const s = score ?? 0;
  if (s >= 80) return 'bg-emerald-50 text-emerald-700 border-emerald-200';
  if (s >= 60) return 'bg-sky-50 text-sky-700 border-sky-200';
  if (s >= 40) return 'bg-amber-50 text-amber-700 border-amber-200';
  return 'bg-rose-50 text-rose-700 border-rose-200';
}

function EmployerRankingContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const jobIdFromUrl = searchParams.get('jobId') || '';
  const { toast } = useToast();

  const [jobs, setJobs] = useState<JobOption[]>([]);
  const [selectedJob, setSelectedJob] = useState(jobIdFromUrl);
  const [rankings, setRankings] = useState<Ranking[]>([]);
  const [loading, setLoading] = useState(true);
  const [recalculating, setRecalculating] = useState(false);
  const [detail, setDetail] = useState<Ranking | null>(null);
  const [error, setError] = useState<string | null>(null);

  const selectedJobMeta = useMemo(
    () => jobs.find(j => j._id === selectedJob),
    [jobs, selectedJob]
  );

  const { met: metRankings, unmet: unmetRankings } = useMemo(
    () => partitionRankings(rankings),
    [rankings]
  );

  const metDisplay = useMemo(
    () =>
      withDisplayRank(
        [...metRankings].sort(
          (a, b) => (a.rank ?? 999) - (b.rank ?? 999)
        )
      ),
    [metRankings]
  );

  const unmetDisplay = useMemo(
    () =>
      withDisplayRank(
        [...unmetRankings].sort(
          (a, b) => (b.overallScore ?? 0) - (a.overallScore ?? 0)
        )
      ),
    [unmetRankings]
  );

  const stats = useMemo(
    () => ({
      count: rankings.length,
      met: metRankings.length,
      unmet: unmetRankings.length
    }),
    [rankings.length, metRankings.length, unmetRankings.length]
  );

  const loadJobs = useCallback(async () => {
    const [available, mine] = await Promise.all([
      applicantRankingAPI.getAvailableJobs().catch(() => ({ jobs: [] })),
      jobAPI.getEmployerJobs({ limit: 100 }).catch(() => ({ jobs: [] }))
    ]);

    const byId = new Map<string, JobOption>();
    for (const j of available.jobs || []) {
      byId.set(j._id, {
        _id: j._id,
        title: j.title,
        status: j.status,
        applicationCount: j.applicationCount
      });
    }
    for (const j of mine.jobs || []) {
      if (!byId.has(j._id)) {
        byId.set(j._id, {
          _id: j._id,
          title: j.title,
          status: j.status,
          applicationCount: j.applicationCount || 0
        });
      } else {
        const existing = byId.get(j._id)!;
        byId.set(j._id, {
          ...existing,
          status: j.status || existing.status,
          applicationCount:
            existing.applicationCount ?? j.applicationCount ?? 0
        });
      }
    }

    const list = Array.from(byId.values());
    setJobs(list);

    if (jobIdFromUrl && list.some(j => j._id === jobIdFromUrl)) {
      setSelectedJob(jobIdFromUrl);
    } else if (!selectedJob && list.length > 0) {
      setSelectedJob(list[0]._id);
    }
  }, [jobIdFromUrl, selectedJob]);

  const loadRankings = useCallback(async (jobId: string) => {
    if (!jobId) {
      setRankings([]);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await applicantRankingAPI.getJobRankings(jobId, {
        limit: 100,
        sortBy: 'rank',
        sortOrder: 'asc'
      });
      setRankings(res.rankings || []);
    } catch (err: any) {
      setError(
        err?.response?.data?.message ||
          err?.message ||
          'Failed to load rankings'
      );
      setRankings([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const user = authAPI.getCurrentUser();
    if (!user || !authAPI.isAuthenticated() || user.role !== 'employer') {
      router.replace('/login');
      return;
    }
    loadJobs().catch(() => {
      setError('Failed to load your jobs');
    });
  }, [router, loadJobs]);

  useEffect(() => {
    if (selectedJob) {
      loadRankings(selectedJob);
    }
  }, [selectedJob, loadRankings]);

  const handleRecalculate = async () => {
    if (!selectedJob) return;
    setRecalculating(true);
    try {
      const res = await applicantRankingAPI.recalculateJobRankings(selectedJob);
      toast({
        title: 'Rankings updated',
        description:
          res.message ||
          `Scored ${res.rankings ?? 'all'} applicants using this job’s scoring setup.`
      });
      await loadRankings(selectedJob);
      await loadJobs();
    } catch (err: any) {
      toast({
        title: 'Could not recalculate',
        description:
          err?.response?.data?.message ||
          err?.message ||
          'Ranking recalculation failed',
        variant: 'destructive'
      });
    } finally {
      setRecalculating(false);
    }
  };

  const criteriaEntries = (r: Ranking) => {
    const criteria =
      r.pdsScoreBreakdown?.criteriaScores || r.pdsScoreBreakdown?.criteria;
    if (!criteria) return [];
    return Object.entries(criteria).filter(([, c]) => {
      if (!c) return false;
      const points = c.earnedPoints ?? c.score ?? 0;
      return c.enabled !== false || points > 0;
    });
  };

  const scoringSourceLabel = (r: Ranking) => {
    const source =
      r.pdsScoreBreakdown?.scoringSystemUsed || r.pdsScoreBreakdown?.source;
    if (source === 'job-custom') return 'Job custom';
    if (source === 'company-custom') return 'Company default';
    if (source) return 'System default';
    return null;
  };

  const criterionPoints = (c: CriterionScore) => c.earnedPoints ?? c.score ?? 0;

  const renderRankingRow = (r: Ranking & { displayRank?: number }) => (
    <button
      key={r._id}
      type="button"
      onClick={() => setDetail(r)}
      className="flex w-full flex-col gap-3 rounded-xl border bg-card p-4 text-left transition hover:border-primary/40 hover:bg-secondary/40 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex min-w-0 items-center gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary/10 font-semibold text-primary">
          #{r.displayRank ?? r.rank ?? '—'}
        </div>
        <div className="min-w-0">
          <p className="font-medium truncate">{applicantName(r)}</p>
          <p className="text-xs text-muted-foreground truncate">
            {r.applicantId?.email || 'No email'}
            {r.percentile != null ? ` · Top ${r.percentile}%` : ''}
          </p>
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <Badge
          variant="outline"
          className={scoreBadgeClass(r.overallScore)}>
          Score {r.overallScore ?? 0}
          {r.pdsScoreBreakdown?.maxPossibleScore
            ? ` / ${r.pdsScoreBreakdown.maxPossibleScore}`
            : ''}
        </Badge>
        {scoringSourceLabel(r) && (
          <Badge variant="secondary" className="text-xs">
            {scoringSourceLabel(r)}
          </Badge>
        )}
        <span className="inline-flex items-center text-xs text-muted-foreground">
          Details
          <ChevronRight className="h-3.5 w-3.5" />
        </span>
      </div>
    </button>
  );

  return (
    <DashboardShell>
      <DashboardPageHeader
        title="Applicant Ranking"
        description="View applicants ranked by the scoring criteria you set for each job post."
        action={{
          label: 'My Jobs',
          href: '/dashboard/employer/jobs',
          icon: Briefcase
        }}
      />

      <Card className="dashboard-surface border-0 shadow-none">
        <CardHeader className="pb-3">
          <CardTitle className="text-lg">Select job</CardTitle>
          <CardDescription>
            Rankings use this job’s scoring mode (company default, system
            default, or custom).
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <Select
            value={selectedJob || undefined}
            onValueChange={value => {
              setSelectedJob(value);
              router.replace(`/dashboard/employer/ranking?jobId=${value}`);
            }}>
            <SelectTrigger className="sm:max-w-md">
              <SelectValue placeholder="Choose a job posting" />
            </SelectTrigger>
            <SelectContent>
              {jobs.map(job => (
                <SelectItem key={job._id} value={job._id}>
                  {job.title}
                  {typeof job.applicationCount === 'number'
                    ? ` (${job.applicationCount} apps)`
                    : ''}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button
            onClick={handleRecalculate}
            disabled={!selectedJob || recalculating}
            className="sm:ml-auto">
            {recalculating ? (
              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
            ) : (
              <RefreshCw className="h-4 w-4 mr-2" />
            )}
            {recalculating ? 'Calculating…' : 'Calculate / Refresh ranking'}
          </Button>
        </CardContent>
      </Card>

      {selectedJobMeta && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <DashboardStatCard
            label="Applicants ranked"
            value={stats.count}
            icon={Users}
            hint="Total scored for this job"
          />
          <DashboardStatCard
            label={`Met (${RANKING_MET_THRESHOLD}%+)`}
            value={stats.met}
            icon={CheckCircle}
            hint="Passed the 80% threshold"
          />
          <DashboardStatCard
            label={`Unmet (below ${RANKING_MET_THRESHOLD}%)`}
            value={stats.unmet}
            icon={XCircle}
            hint="Below the 80% threshold"
          />
        </div>
      )}

      {error && (
        <div className="rounded-lg border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive">
          {error}
        </div>
      )}

      <Card className="dashboard-surface border-0 shadow-none">
        <CardHeader>
          <CardTitle className="text-lg">
            {selectedJobMeta
              ? `Ranking — ${selectedJobMeta.title}`
              : 'Ranking'}
          </CardTitle>
          <CardDescription>
            Higher score means a better match to your scoring criteria. Click a
            row for a criterion-by-criterion breakdown.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {!selectedJob ? (
            <p className="py-10 text-center text-muted-foreground">
              Select a job posting to view rankings.
            </p>
          ) : loading ? (
            <div className="flex items-center justify-center gap-2 py-12 text-muted-foreground">
              <Loader2 className="h-5 w-5 animate-spin" />
              Loading rankings…
            </div>
          ) : rankings.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-3 py-12 text-center">
              <Award className="h-10 w-10 text-muted-foreground/50" />
              <p className="text-muted-foreground max-w-md">
                No rankings yet for this job. If you have applications, click{' '}
                <strong>Calculate / Refresh ranking</strong> to score them
                using this job’s scoring setup.
              </p>
              <Button
                variant="outline"
                onClick={handleRecalculate}
                disabled={recalculating}>
                <RefreshCw className="h-4 w-4 mr-2" />
                Calculate ranking
              </Button>
            </div>
          ) : (
            <div className="space-y-8">
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-base font-semibold text-foreground flex items-center gap-2">
                      <CheckCircle className="h-4 w-4 text-emerald-600" />
                      Met — {RANKING_MET_THRESHOLD}% or higher
                    </h3>
                    <p className="text-sm text-muted-foreground">
                      Qualified applicants ({metDisplay.length}). These appear in
                      Applications.
                    </p>
                  </div>
                  {selectedJob && metDisplay.length > 0 && (
                    <Button variant="outline" size="sm" asChild>
                      <Link
                        href={`/dashboard/employer/applications?jobId=${selectedJob}&metOnly=1`}>
                        View in Applications
                      </Link>
                    </Button>
                  )}
                </div>
                {metDisplay.length === 0 ? (
                  <p className="rounded-lg border border-dashed py-8 text-center text-sm text-muted-foreground">
                    No applicants met the {RANKING_MET_THRESHOLD}% threshold yet.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {metDisplay.map(r => renderRankingRow(r))}
                  </div>
                )}
              </div>

              <div className="space-y-3">
                <div>
                  <h3 className="text-base font-semibold text-foreground flex items-center gap-2">
                    <XCircle className="h-4 w-4 text-amber-600" />
                    Unmet — below {RANKING_MET_THRESHOLD}%
                  </h3>
                  <p className="text-sm text-muted-foreground">
                    Did not reach the threshold ({unmetDisplay.length}). Hidden from
                    Applications.
                  </p>
                </div>
                {unmetDisplay.length === 0 ? (
                  <p className="rounded-lg border border-dashed py-8 text-center text-sm text-muted-foreground">
                    No applicants below the threshold.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {unmetDisplay.map(r => renderRankingRow(r))}
                  </div>
                )}
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog open={!!detail} onOpenChange={open => !open && setDetail(null)}>
        <DialogContent
          size="full"
          className="flex max-h-[92vh] flex-col gap-0 overflow-hidden p-0 sm:rounded-2xl">
          <DialogHeader className="border-b bg-card px-6 py-5 pr-12 text-left sm:px-8">
            <DialogTitle className="font-display text-2xl font-semibold tracking-tight">
              {detail ? applicantName(detail) : 'Applicant'}
            </DialogTitle>
            <DialogDescription className="mt-1 text-sm leading-relaxed text-muted-foreground">
              {detail?.applicantId?.email
                ? `${detail.applicantId.email} · `
                : ''}
              Score breakdown based on this job’s scoring criteria and AI
              assessment.
            </DialogDescription>
          </DialogHeader>

          {detail && (
            <div className="flex-1 space-y-6 overflow-y-auto px-6 py-5 sm:px-8">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="outline" className="px-2.5 py-1 text-sm">
                  Rank #{detail.rank ?? '—'}
                </Badge>
                <Badge
                  variant="outline"
                  className={`px-2.5 py-1 text-sm ${scoreBadgeClass(detail.overallScore)}`}>
                  Overall {detail.overallScore ?? 0}
                </Badge>
                {recommendationLabel(detail.recommendation) && (
                  <Badge variant="secondary" className="px-2.5 py-1 text-sm">
                    {recommendationLabel(detail.recommendation)}
                  </Badge>
                )}
                {detail.scoreComposition?.pdsPercentage != null && (
                  <Badge variant="outline" className="px-2.5 py-1 text-xs">
                    Criteria {detail.scoreComposition.pdsPercentage}%
                    {detail.scoreComposition.aiScore != null
                      ? ` · AI ${detail.scoreComposition.aiScore}%`
                      : ''}
                  </Badge>
                )}
              </div>

              {detail.aiSummary ? (
                <div className="rounded-xl border border-border/80 bg-slate-50 p-4 sm:p-5">
                  <p className="mb-2 text-xs font-semibold uppercase tracking-[0.08em] text-primary">
                    AI assessment
                  </p>
                  <p className="font-sans text-[15px] leading-7 text-foreground/90">
                    {detail.aiSummary}
                  </p>
                </div>
              ) : null}

              <div>
                <p className="mb-3 text-sm font-semibold text-foreground">
                  Criteria scores
                </p>
                {criteriaEntries(detail).length > 0 ? (
                  <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                    {criteriaEntries(detail).map(([key, c]) => {
                      const points = criterionPoints(c);
                      const max = c.maxPoints ?? 0;
                      const pct =
                        max > 0
                          ? Math.min(100, Math.round((points / max) * 100))
                          : 0;
                      return (
                        <div
                          key={key}
                          className="rounded-xl border border-border/80 bg-card p-4 shadow-sm">
                          <div className="mb-2 flex items-start justify-between gap-3">
                            <div className="min-w-0">
                              <p className="font-sans text-sm font-semibold text-foreground">
                                {c.label || key}
                              </p>
                              <p className="mt-0.5 text-xs text-muted-foreground">
                                Weight {c.weight ?? 0}%
                              </p>
                            </div>
                            <p className="shrink-0 font-sans text-base font-bold tabular-nums text-primary">
                              {points}
                              {max ? (
                                <span className="text-sm font-medium text-muted-foreground">
                                  {' '}
                                  / {max}
                                </span>
                              ) : null}
                            </p>
                          </div>
                          <div className="h-2 overflow-hidden rounded-full bg-secondary">
                            <div
                              className="h-full rounded-full bg-primary/80 transition-all"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                          {c.matchedCriteria ? (
                            <p className="mt-2 text-xs font-medium text-primary">
                              {c.matchedCriteria}
                            </p>
                          ) : null}
                          {(c.explanation || c.details) && (
                            <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
                              {c.explanation || c.details}
                            </p>
                          )}
                          {c.aiInsight &&
                          c.aiInsight !== (c.explanation || c.details) ? (
                            <p className="mt-2 rounded-md border border-blue-100 bg-blue-50/70 px-2.5 py-2 text-xs leading-relaxed text-blue-900">
                              {c.aiInsight}
                            </p>
                          ) : null}
                          {(c.relevantItems?.length ?? 0) > 0 && (
                            <p className="mt-2 text-[11px] text-emerald-700">
                              Counted: {c.relevantItems!.slice(0, 4).join(', ')}
                              {(c.relevantItems?.length ?? 0) > 4 ? '…' : ''}
                            </p>
                          )}
                          {(c.excludedItems?.length ?? 0) > 0 && (
                            <p className="mt-1 text-[11px] text-amber-700">
                              Excluded (not job-related):{' '}
                              {c.excludedItems!.slice(0, 3).join(', ')}
                              {(c.excludedItems?.length ?? 0) > 3 ? '…' : ''}
                            </p>
                          )}
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <p className="rounded-xl border border-dashed px-4 py-6 text-sm text-muted-foreground">
                    No detailed criterion breakdown stored. Recalculate ranking
                    to generate scores for this job.
                  </p>
                )}
              </div>

              <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
                {detail.matchReasons && detail.matchReasons.length > 0 && (
                  <div className="rounded-xl border border-border/80 bg-card p-4 sm:p-5">
                    <p className="mb-3 text-sm font-semibold text-foreground">
                      Why they match
                    </p>
                    <ul className="space-y-2.5">
                      {detail.matchReasons.map((s, i) => (
                        <li
                          key={i}
                          className="flex gap-2 font-sans text-sm leading-6 text-muted-foreground">
                          <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-500" />
                          <span>{s}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {detail.strengths && detail.strengths.length > 0 && (
                  <div className="rounded-xl border border-border/80 bg-card p-4 sm:p-5">
                    <p className="mb-3 text-sm font-semibold text-foreground">
                      Strengths
                    </p>
                    <ul className="space-y-2.5">
                      {detail.strengths.map((s, i) => (
                        <li
                          key={i}
                          className="flex gap-2 font-sans text-sm leading-6 text-muted-foreground">
                          <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-sky-500" />
                          <span>{s}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {detail.concerns && detail.concerns.length > 0 && (
                  <div className="rounded-xl border border-border/80 bg-card p-4 sm:p-5">
                    <p className="mb-3 text-sm font-semibold text-foreground">
                      Concerns / gaps
                    </p>
                    <ul className="space-y-2.5">
                      {detail.concerns.map((s, i) => (
                        <li
                          key={i}
                          className="flex gap-2 font-sans text-sm leading-6 text-muted-foreground">
                          <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-amber-500" />
                          <span>{s}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            </div>
          )}

          <div className="flex flex-col-reverse gap-2 border-t bg-card px-6 py-4 sm:flex-row sm:justify-end sm:px-8">
            <Button variant="outline" onClick={() => setDetail(null)}>
              Close
            </Button>
            <Button asChild>
              <Link
                href={
                  selectedJob
                    ? `/dashboard/employer/applications?jobId=${selectedJob}&metOnly=1`
                    : '/dashboard/employer/applications?metOnly=1'
                }>
                Open Applications (Met only)
              </Link>
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </DashboardShell>
  );
}

export default function EmployerRankingPage() {
  return (
    <Suspense
      fallback={
        <DashboardShell>
          <div className="flex items-center justify-center gap-2 py-16 text-muted-foreground">
            <Loader2 className="h-5 w-5 animate-spin" />
            Loading ranking…
          </div>
        </DashboardShell>
      }>
      <EmployerRankingContent />
    </Suspense>
  );
}
