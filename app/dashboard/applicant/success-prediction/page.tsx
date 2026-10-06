'use client';

import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  AlertCircle,
  Briefcase,
  Loader2,
  RefreshCw,
  Sparkles,
  Target
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  authAPI,
  applicationAPI,
  userAPI
} from '@/lib/api-service';
import {
  DashboardShell,
  DashboardPageHeader,
  DashboardStatCard
} from '@/components/dashboard-shell';
import { getDashboardPath } from '@/lib/auth-routing';
import { toast } from 'sonner';
import { ApplicationSubmittedModal } from '@/components/application-submitted-modal';
import { SuccessPredictionMatchCard } from '@/components/success-prediction-match-card';
import {
  useSuccessPrediction,
  useRefreshSuccessPrediction
} from '@/lib/hooks/use-applicant-queries';
import { toMatchPercent } from '@/lib/success-prediction-utils';
import type {
  SuccessMatchAnalysis,
  SuccessMatchDetails
} from '@/lib/success-prediction-utils';

const PAGE_SIZE = 6;

function getMatchingLoadErrorMessage(err: unknown): string {
  const e = err as {
    code?: string;
    message?: string;
    response?: { status?: number; data?: { message?: string; error?: string } };
  };

  if (e?.code === 'ECONNABORTED') {
    return 'Success prediction is taking longer than usual. Click Refresh matches to try again.';
  }
  if (e?.response?.status === 429) {
    return (
      e.response.data?.message ||
      'Too many requests. Please wait a minute and refresh.'
    );
  }
  if (e?.response?.status === 401) {
    return 'Your session expired. Please log in again.';
  }

  const serverMsg =
    e?.response?.data?.message || e?.response?.data?.error || e?.message;

  if (
    serverMsg &&
    /no pds or resume|upload and parse/i.test(serverMsg)
  ) {
    return serverMsg;
  }

  if (serverMsg && !/^request failed with status code/i.test(serverMsg)) {
    return serverMsg;
  }

  return 'Could not load success predictions. Ensure your resume or PDS is uploaded and parsed, then click Refresh matches.';
}

interface MatchResult {
  job: any;
  matchScore: number;
  matchDetails?: SuccessMatchDetails;
  analysis?: SuccessMatchAnalysis;
}

export default function SuccessPredictionPage() {
  const router = useRouter();
  const [authReady, setAuthReady] = useState(false);
  const [page, setPage] = useState(1);
  const [applications, setApplications] = useState<any[]>([]);
  const [profileUser, setProfileUser] = useState<any>(null);
  const [statusModalOpen, setStatusModalOpen] = useState(false);
  const [selectedApplication, setSelectedApplication] = useState<any | null>(
    null
  );
  const [refreshing, setRefreshing] = useState(false);

  const {
    data,
    isLoading,
    isFetching,
    error: queryError,
    isError
  } = useSuccessPrediction(PAGE_SIZE, authReady, page);

  const refreshPrediction = useRefreshSuccessPrediction();

  const matches: MatchResult[] = useMemo(() => {
    if (!data) return [];
    return Array.isArray(data) ? data : data?.matches || [];
  }, [data]);

  const total = !data || Array.isArray(data) ? matches.length : data.total ?? matches.length;
  const totalPages = !data || Array.isArray(data)
    ? Math.max(1, Math.ceil(matches.length / PAGE_SIZE))
    : data.totalPages ?? 1;
  const fromCache = !!(data && !Array.isArray(data) && data.fromCache);
  const error = isError
    ? getMatchingLoadErrorMessage(queryError)
    : null;

  useEffect(() => {
    if (!authAPI.isAuthenticated()) {
      router.push('/login');
      toast.error('Please log in to view success predictions.');
      return;
    }
    const user = authAPI.getCurrentUser();
    if (!user || user.role !== 'applicant') {
      toast.error('Access denied');
      router.push(getDashboardPath(user?.role));
      return;
    }
    if (user?.id) {
      userAPI
        .getUserById(user.id)
        .then(setProfileUser)
        .catch(() => setProfileUser(user));
    }
    applicationAPI
      .getMyApplications()
      .then(res => {
        const list = Array.isArray(res?.applications)
          ? res.applications
          : Array.isArray(res)
            ? res
            : [];
        setApplications(list);
      })
      .catch(() => setApplications([]));
    setAuthReady(true);
  }, [router]);

  const averageScore = useMemo(() => {
    if (!matches.length) return 0;
    const sum = matches.reduce((s, m) => s + toMatchPercent(m.matchScore), 0);
    return Math.round(sum / matches.length);
  }, [matches]);

  const findApplicationForJob = (jobId: string) => {
    return applications.find((app: any) => {
      const appJobId =
        app.jobId?._id || app.jobId?.id || app.jobId || app.job?._id;
      return String(appJobId) === String(jobId);
    });
  };

  const handleApplyClick = async (jobId: string) => {
    let existing = findApplicationForJob(jobId);
    if (!existing) {
      try {
        const res = await applicationAPI.getMyApplications();
        const list = Array.isArray(res?.applications)
          ? res.applications
          : Array.isArray(res)
            ? res
            : [];
        setApplications(list);
        existing = list.find((app: any) => {
          const appJobId =
            app.jobId?._id || app.jobId?.id || app.jobId || app.job?._id;
          return String(appJobId) === String(jobId);
        });
      } catch {
        // Fall through
      }
    }
    if (existing) {
      setSelectedApplication(existing);
      setStatusModalOpen(true);
      return;
    }
    router.push(
      `/jobs/${jobId}/apply?from=${encodeURIComponent(
        '/dashboard/applicant/success-prediction'
      )}`
    );
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      setPage(1);
      const result = await refreshPrediction(PAGE_SIZE, 1);
      toast.success(
        result?.fromCache
          ? 'Loaded predictions'
          : 'Refreshed predictions with latest scoring'
      );
    } catch (err: any) {
      toast.error(
        err?.response?.data?.message || 'Could not refresh predictions'
      );
    } finally {
      setRefreshing(false);
    }
  };

  if (authReady && isLoading && !data) {
    return (
      <DashboardShell>
        <div className="flex min-h-[40vh] items-center justify-center">
          <div className="flex flex-col items-center gap-3">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
            <p className="text-sm text-muted-foreground">
              Analyzing resume-related job matches…
            </p>
          </div>
        </div>
      </DashboardShell>
    );
  }

  return (
    <DashboardShell>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <DashboardPageHeader
          title="Success Prediction"
          description="Uses the same job/company scoring criteria as employer ranking — your match % should align with your ranking score after you apply."
        />
        <Button
          variant="outline"
          size="sm"
          className="shrink-0 rounded-lg"
          onClick={handleRefresh}
          disabled={refreshing || isFetching}>
          {refreshing || isFetching ? (
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          ) : (
            <RefreshCw className="mr-2 h-4 w-4" />
          )}
          Refresh matches
        </Button>
      </div>

      {(fromCache || (data && !isFetching)) && !error && (
        <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <Sparkles className="h-3.5 w-3.5" />
          {fromCache
            ? 'Showing cached predictions — refresh for the latest breakdown.'
            : isFetching
              ? 'Updating scores…'
              : 'Scores reflect your verified PDS/resume against each posting.'}
        </p>
      )}

      {error && (
        <div className="dashboard-surface flex items-start gap-3 border-orange-200/80 bg-orange-50/50 p-4">
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-orange-600" />
          <p className="text-sm text-orange-900">{error}</p>
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <DashboardStatCard
          label="Average match"
          value={`${averageScore}%`}
          hint="This page"
          icon={Target}
        />
        <DashboardStatCard
          label="Related jobs"
          value={total}
          hint="Matched to your resume"
          icon={Briefcase}
        />
      </div>

      {!matches.length ? (
        <div className="dashboard-surface flex flex-col items-center rounded-2xl px-6 py-12 text-center">
          <Target className="mb-3 h-10 w-10 text-muted-foreground/40" />
          <p className="font-medium text-foreground">No related matches yet</p>
          <p className="mt-1 max-w-md text-sm text-muted-foreground">
            Upload and parse your resume or PDS. Predictions only include jobs
            related to your background — not every posting.
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-2">
            <Button asChild variant="outline" size="sm" className="rounded-lg">
              <Link href="/dashboard/applicant/profile?manageDocs=1">
                Upload documents
              </Link>
            </Button>
            <Button
              size="sm"
              className="rounded-lg"
              onClick={handleRefresh}
              disabled={refreshing}>
              {refreshing ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : null}
              Refresh matches
            </Button>
          </div>
        </div>
      ) : (
        <>
          <div className="grid gap-5 xl:grid-cols-2">
            {matches.map((match, index) => {
              const job = match.job || {};
              const jobId = String(job._id || `match-${index}`);
              const alreadyApplied = !!findApplicationForJob(jobId);

              return (
                <SuccessPredictionMatchCard
                  key={jobId}
                  job={job}
                  matchScore={match.matchScore}
                  matchDetails={match.matchDetails}
                  analysis={match.analysis}
                  alreadyApplied={alreadyApplied}
                  onApplyClick={() => handleApplyClick(jobId)}
                />
              );
            })}
          </div>

          {totalPages > 1 && (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm text-muted-foreground">
                Page {page} of {totalPages} · {total} related job
                {total === 1 ? '' : 's'}
              </p>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={page <= 1 || isFetching}
                  onClick={() => setPage(p => Math.max(1, p - 1))}>
                  Previous
                </Button>
                <div className="flex gap-1">
                  {Array.from({ length: totalPages }, (_, i) => i + 1)
                    .filter(
                      p =>
                        p === 1 ||
                        p === totalPages ||
                        Math.abs(p - page) <= 1
                    )
                    .map((p, idx, arr) => {
                      const prev = arr[idx - 1];
                      const showEllipsis = prev != null && p - prev > 1;
                      return (
                        <span key={p} className="flex items-center gap-1">
                          {showEllipsis ? (
                            <span className="px-1 text-muted-foreground">…</span>
                          ) : null}
                          <Button
                            variant={p === page ? 'default' : 'outline'}
                            size="sm"
                            className="w-9"
                            disabled={isFetching}
                            onClick={() => setPage(p)}>
                            {p}
                          </Button>
                        </span>
                      );
                    })}
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={page >= totalPages || isFetching}
                  onClick={() =>
                    setPage(p => Math.min(totalPages, p + 1))
                  }>
                  Next
                </Button>
              </div>
            </div>
          )}
        </>
      )}

      <ApplicationSubmittedModal
        open={statusModalOpen}
        onOpenChange={open => {
          setStatusModalOpen(open);
          if (!open) setSelectedApplication(null);
        }}
        application={selectedApplication}
        user={profileUser}
      />
    </DashboardShell>
  );
}
