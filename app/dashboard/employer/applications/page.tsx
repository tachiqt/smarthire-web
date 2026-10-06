'use client';

import { useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select';
import { FileText, Loader2, ExternalLink } from 'lucide-react';
import { authAPI, applicationAPI } from '@/lib/api-service';
import applicantRankingAPI from '@/lib/api/applicantRankingAPI';
import {
  meetsRankingThreshold,
  RANKING_MET_THRESHOLD
} from '@/lib/ranking-utils';
import { useToast } from '@/components/ui/use-toast';
import {
  DashboardShell,
  DashboardPageHeader
} from '@/components/dashboard-shell';

/** Matches PATCH /applications/:id/status allowed values */
const STATUS_OPTIONS = [
  { value: 'screening', label: 'Screening' },
  { value: 'interview', label: 'Interview' },
  { value: 'offered', label: 'Offered' },
  { value: 'hired', label: 'Hired' },
  { value: 'rejected', label: 'Rejected' },
  { value: 'withdrawn', label: 'Withdrawn' }
] as const;

type Application = {
  _id: string;
  status: string;
  createdAt?: string;
  jobId?:
    | {
        _id: string;
        title?: string;
      }
    | string;
  applicantId?: {
    _id?: string;
    firstName?: string;
    lastName?: string;
    email?: string;
  };
};

function applicantName(app: Application) {
  const a = app.applicantId;
  if (!a) return 'Unknown applicant';
  const name = `${a.firstName || ''} ${a.lastName || ''}`.trim();
  return name || a.email || 'Unknown applicant';
}

function applicantInitials(app: Application) {
  const a = app.applicantId;
  if (!a) return '?';
  const first = a.firstName?.[0] || a.email?.[0] || '?';
  const last = a.lastName?.[0] || '';
  return (first + last).toUpperCase();
}

function jobTitle(app: Application) {
  if (typeof app.jobId === 'object' && app.jobId?.title) return app.jobId.title;
  return 'Untitled job';
}

function jobId(app: Application) {
  if (typeof app.jobId === 'object') return app.jobId?._id;
  return typeof app.jobId === 'string' ? app.jobId : undefined;
}

function formatDate(value?: string) {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleDateString();
}

function statusBadgeClass(status: string) {
  switch (status) {
    case 'applied':
      return 'bg-sky-50 text-sky-700 border-sky-200';
    case 'screening':
      return 'bg-indigo-50 text-indigo-700 border-indigo-200';
    case 'interview':
      return 'bg-amber-50 text-amber-700 border-amber-200';
    case 'offered':
    case 'hired':
      return 'bg-emerald-50 text-emerald-700 border-emerald-200';
    case 'rejected':
    case 'withdrawn':
      return 'bg-rose-50 text-rose-700 border-rose-200';
    default:
      return '';
  }
}

function statusLabel(status: string) {
  const found = STATUS_OPTIONS.find(o => o.value === status);
  if (found) return found.label;
  if (status === 'applied') return 'Applied';
  return status;
}

export default function EmployerApplicationsPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const jobFilter = searchParams.get('jobId');
  const { toast } = useToast();
  const [applications, setApplications] = useState<Application[]>([]);
  const [metApplicationIds, setMetApplicationIds] = useState<Set<string>>(
    new Set()
  );
  const [rankingsLoaded, setRankingsLoaded] = useState(false);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<string>('all');

  const loadMetApplicationIds = async (apps: Application[]) => {
    const jobIds = [
      ...new Set(
        apps.map(jobId).filter((id): id is string => Boolean(id))
      )
    ];
    const metIds = new Set<string>();

    await Promise.all(
      jobIds.map(async jid => {
        try {
          const res = await applicantRankingAPI.getJobRankings(jid, {
            limit: 500,
            sortBy: 'overallScore',
            sortOrder: 'desc'
          });
          for (const ranking of res.rankings || []) {
            if (!meetsRankingThreshold(ranking.overallScore)) continue;
            const appRef = ranking.applicationId;
            const appId =
              typeof appRef === 'object' && appRef?._id
                ? String(appRef._id)
                : appRef
                  ? String(appRef)
                  : '';
            if (appId) metIds.add(appId);
          }
        } catch {
          /* skip job if rankings unavailable */
        }
      })
    );

    setMetApplicationIds(metIds);
    setRankingsLoaded(true);
  };

  const load = async () => {
    setLoading(true);
    setError(null);
    setRankingsLoaded(false);
    try {
      const res = await applicationAPI.getAdminApplications({ limit: 100 });
      const apps = res.applications || res || [];
      setApplications(apps);
      await loadMetApplicationIds(apps);
    } catch (err: any) {
      setError(
        err?.response?.data?.message ||
          err?.message ||
          'Failed to load applications'
      );
      setApplications([]);
      setMetApplicationIds(new Set());
      setRankingsLoaded(true);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const user = authAPI.getCurrentUser();
    if (!user || !authAPI.isAuthenticated()) {
      router.replace('/login');
      return;
    }
    if (user.role !== 'employer') {
      router.replace('/login');
      return;
    }
    load();
  }, [router]);

  const updateStatus = async (id: string, status: string) => {
    setBusyId(id);
    try {
      const updated = await applicationAPI.updateApplicationStatus(id, {
        status
      });
      setApplications(prev =>
        prev.map(a =>
          a._id === id ? { ...a, status: updated.status || status } : a
        )
      );
      toast({
        title: 'Status updated',
        description: `Moved to ${statusLabel(status)}`
      });
    } catch (err: any) {
      toast({
        title: 'Update failed',
        description:
          err?.response?.data?.message ||
          err?.message ||
          'Could not update status',
        variant: 'destructive'
      });
    } finally {
      setBusyId(null);
    }
  };

  const filtered = applications.filter(app => {
    if (filter !== 'all' && app.status !== filter) return false;
    if (jobFilter && jobId(app) !== jobFilter) return false;
    if (!rankingsLoaded) return false;
    return metApplicationIds.has(String(app._id));
  });

  if (loading) {
    return (
      <DashboardShell>
        <div className="flex items-center gap-2 text-muted-foreground py-16 justify-center">
          <Loader2 className="h-5 w-5 animate-spin" />
          Loading applications…
        </div>
      </DashboardShell>
    );
  }

  return (
    <DashboardShell>
      <DashboardPageHeader
        title="Applications"
        description={
          jobFilter
            ? `Applicants for this job who scored ${RANKING_MET_THRESHOLD}%+ on ranking.`
            : `Only applicants who met the ${RANKING_MET_THRESHOLD}% ranking threshold are shown.`
        }
      />

      <div className="rounded-lg border border-emerald-200 bg-emerald-50/80 px-4 py-3 text-sm text-emerald-900">
        Showing <strong>met</strong> applicants only ({RANKING_MET_THRESHOLD}%+
        match). Below-threshold applicants appear under Ranking → Unmet.
      </div>

      {error && (
        <div className="rounded-lg border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive">
          {error}
        </div>
      )}

      <div className="dashboard-surface flex flex-wrap items-center gap-3 p-4">
        <span className="text-sm font-medium text-foreground">Filter</span>
        <Select value={filter} onValueChange={setFilter}>
          <SelectTrigger className="w-[180px] bg-background">
            <SelectValue placeholder="All statuses" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All statuses</SelectItem>
            <SelectItem value="applied">Applied</SelectItem>
            {STATUS_OPTIONS.map(opt => (
              <SelectItem key={opt.value} value={opt.value}>
                {opt.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <span className="text-sm text-muted-foreground">
          {filtered.length} qualified application
          {filtered.length === 1 ? '' : 's'}
        </span>
      </div>

      <div className="dashboard-surface p-5 md:p-6">
        <div className="mb-5">
          <h2 className="text-lg font-semibold text-foreground">Candidates</h2>
          <p className="text-sm text-muted-foreground">
            Change status anytime — Screening, Interview, Offered, Hired, or
            Rejected.
          </p>
        </div>
          {filtered.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-center text-muted-foreground">
              <FileText className="mb-3 h-10 w-10 opacity-40" />
              <p className="text-sm">
                {`No applications met the ${RANKING_MET_THRESHOLD}% ranking threshold yet.`}
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {filtered.map(app => {
                const jid = jobId(app);
                const busy = busyId === app._id;
                const selectValue = STATUS_OPTIONS.some(
                  o => o.value === app.status
                )
                  ? app.status
                  : undefined;

                return (
                  <div
                    key={app._id}
                    className="flex flex-col gap-3 rounded-xl border border-border/70 bg-secondary/30 p-4 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex min-w-0 items-center gap-3">
                      <Avatar>
                        <AvatarFallback>
                          {applicantInitials(app)}
                        </AvatarFallback>
                      </Avatar>
                      <div className="min-w-0">
                        <h3 className="truncate font-semibold text-foreground">
                          {applicantName(app)}
                        </h3>
                        <p className="truncate text-sm text-muted-foreground">
                          {jobTitle(app)}
                        </p>
                        <p className="text-sm text-muted-foreground">
                          Applied {formatDate(app.createdAt)}
                          {app.applicantId?.email
                            ? ` · ${app.applicantId.email}`
                            : ''}
                        </p>
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge
                        variant="outline"
                        className={statusBadgeClass(app.status)}>
                        {statusLabel(app.status)}
                      </Badge>
                      {jid && (
                        <Button variant="outline" size="sm" asChild>
                          <Link href="/dashboard/employer/jobs">
                            <ExternalLink className="mr-1 h-4 w-4" />
                            Job
                          </Link>
                        </Button>
                      )}
                      <Select
                        value={selectValue}
                        disabled={busy}
                        onValueChange={value => {
                          if (value === app.status) return;
                          updateStatus(app._id, value);
                        }}>
                        <SelectTrigger className="w-[160px] bg-background">
                          {busy ? (
                            <span className="flex items-center gap-2 text-muted-foreground">
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                              Updating…
                            </span>
                          ) : (
                            <SelectValue
                              placeholder={
                                app.status === 'applied'
                                  ? 'Set status…'
                                  : statusLabel(app.status)
                              }
                            />
                          )}
                        </SelectTrigger>
                        <SelectContent>
                          {app.status === 'applied' && (
                            <SelectItem value="applied" disabled>
                              Applied
                            </SelectItem>
                          )}
                          {STATUS_OPTIONS.map(opt => (
                            <SelectItem key={opt.value} value={opt.value}>
                              {opt.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
      </div>
    </DashboardShell>
  );
}
