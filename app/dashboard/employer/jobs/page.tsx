'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu';
import {
  Briefcase,
  Plus,
  Trash2,
  Eye,
  Loader2,
  Pause,
  Play,
  Award,
  Pencil,
  MoreHorizontal,
  MapPin,
  Users
} from 'lucide-react';
import { authAPI, jobAPI } from '@/lib/api-service';
import { useToast } from '@/components/ui/use-toast';
import {
  DashboardShell,
  DashboardPageHeader
} from '@/components/dashboard-shell';

type Job = {
  _id: string;
  title: string;
  location?: string;
  employmentType?: string;
  salaryMin?: number;
  salaryMax?: number;
  status?: string;
  applicationCount?: number;
  postedDate?: string;
  createdAt?: string;
  categoryId?: { name?: string } | string;
};

function formatSalary(job: Job) {
  if (job.salaryMin == null && job.salaryMax == null) return null;
  const min =
    job.salaryMin != null ? `₱${job.salaryMin.toLocaleString()}` : '';
  const max =
    job.salaryMax != null ? `₱${job.salaryMax.toLocaleString()}` : '';
  if (min && max) return `${min} – ${max}`;
  return min || max;
}

function formatDate(value?: string) {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleDateString();
}

function categoryName(job: Job) {
  if (typeof job.categoryId === 'object' && job.categoryId?.name) {
    return job.categoryId.name;
  }
  return null;
}

function statusBadgeClass(status?: string) {
  switch ((status || '').toLowerCase()) {
    case 'active':
      return 'bg-emerald-50 text-emerald-700 border-emerald-200';
    case 'paused':
      return 'bg-amber-50 text-amber-700 border-amber-200';
    case 'closed':
    case 'archived':
      return 'bg-slate-50 text-slate-600 border-slate-200';
    case 'draft':
      return 'bg-sky-50 text-sky-700 border-sky-200';
    default:
      return '';
  }
}

export default function EmployerJobsPage() {
  const router = useRouter();
  const { toast } = useToast();
  const [loading, setLoading] = useState(true);
  const [jobs, setJobs] = useState<Job[]>([]);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadJobs = async () => {
    const res = await jobAPI.getEmployerJobs({ limit: 100 });
    setJobs(res.jobs || []);
  };

  useEffect(() => {
    const init = async () => {
      try {
        if (!authAPI.getToken()) {
          router.replace('/login');
          return;
        }
        const user = authAPI.getCurrentUser();
        if (!user || user.role !== 'employer') {
          router.replace('/login');
          return;
        }
        await loadJobs();
      } catch (err: any) {
        setError(
          err?.response?.data?.message ||
            err?.message ||
            'Failed to load jobs'
        );
      } finally {
        setLoading(false);
      }
    };
    init();
  }, [router]);

  const handleDelete = async (id: string, title: string) => {
    if (!confirm(`Delete job "${title}"? This cannot be undone.`)) return;
    setBusyId(id);
    try {
      await jobAPI.deleteJob(id);
      setJobs(prev => prev.filter(j => j._id !== id));
      toast({ title: 'Job deleted', description: title });
    } catch (err: any) {
      toast({
        title: 'Delete failed',
        description: err?.response?.data?.message || err?.message,
        variant: 'destructive'
      });
    } finally {
      setBusyId(null);
    }
  };

  const handleToggleStatus = async (job: Job) => {
    const nextStatus = job.status === 'active' ? 'paused' : 'active';
    setBusyId(job._id);
    try {
      await jobAPI.updateJob(job._id, { status: nextStatus });
      setJobs(prev =>
        prev.map(j => (j._id === job._id ? { ...j, status: nextStatus } : j))
      );
      toast({
        title: 'Status updated',
        description: `"${job.title}" is now ${nextStatus}`
      });
    } catch (err: any) {
      toast({
        title: 'Update failed',
        description: err?.response?.data?.message || err?.message,
        variant: 'destructive'
      });
    } finally {
      setBusyId(null);
    }
  };

  if (loading) {
    return (
      <DashboardShell>
        <div className="flex min-h-[40vh] items-center justify-center gap-2 text-muted-foreground">
          <Loader2 className="h-5 w-5 animate-spin" />
          Loading jobs…
        </div>
      </DashboardShell>
    );
  }

  return (
    <DashboardShell>
      <DashboardPageHeader
        title="My jobs"
        description="Manage openings, pause listings, and jump to ranking or applications"
        action={{
          label: 'Post Job',
          href: '/dashboard/employer/jobs/create',
          icon: Plus
        }}
      />

      {error && (
        <div className="rounded-xl border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive">
          {error}
        </div>
      )}

      {jobs.length === 0 ? (
        <div className="dashboard-surface py-14 text-center">
          <Briefcase className="mx-auto mb-3 h-10 w-10 text-muted-foreground" />
          <p className="mb-4 text-sm text-muted-foreground">
            No jobs posted yet for your company.
          </p>
          <Button asChild>
            <Link href="/dashboard/employer/jobs/create">
              <Plus className="mr-2 h-4 w-4" />
              Create your first job
            </Link>
          </Button>
        </div>
      ) : (
        <div className="grid gap-4">
          {jobs.map(job => {
            const salary = formatSalary(job);
            const category = categoryName(job);
            const busy = busyId === job._id;
            const canToggleStatus =
              job.status === 'active' ||
              job.status === 'paused' ||
              job.status === 'draft';

            return (
              <article
                key={job._id}
                className="dashboard-surface overflow-hidden transition-shadow hover:shadow-md">
                <div className="p-5 md:p-6">
                  <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                    <div className="min-w-0 flex-1">
                      <div className="mb-2 flex flex-wrap items-center gap-2">
                        <Badge
                          variant="outline"
                          className={statusBadgeClass(job.status)}>
                          {job.status || 'draft'}
                        </Badge>
                        {category ? (
                          <Badge variant="secondary" className="font-normal">
                            {category}
                          </Badge>
                        ) : null}
                      </div>

                      <h2 className="flex items-start gap-2 text-lg font-semibold text-foreground md:text-xl">
                        <Briefcase className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
                        <span className="min-w-0 break-words">{job.title}</span>
                      </h2>

                      <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground">
                        {job.location ? (
                          <span className="inline-flex items-center gap-1.5">
                            <MapPin className="h-3.5 w-3.5 shrink-0" />
                            {job.location}
                          </span>
                        ) : null}
                        {job.employmentType ? (
                          <span>{job.employmentType}</span>
                        ) : null}
                        {salary ? <span>{salary}</span> : null}
                      </div>
                    </div>

                    <div className="flex shrink-0 flex-wrap items-center gap-2 lg:justify-end">
                      <Button size="sm" asChild>
                        <Link href={`/dashboard/employer/jobs/${job._id}/edit`}>
                          <Pencil className="mr-2 h-4 w-4" />
                          Edit
                        </Link>
                      </Button>

                      <Button variant="outline" size="sm" asChild>
                        <Link
                          href={`/dashboard/employer/applications?jobId=${job._id}`}>
                          <Eye className="mr-2 h-4 w-4" />
                          Applications
                        </Link>
                      </Button>

                      <Button variant="outline" size="sm" asChild>
                        <Link
                          href={`/dashboard/employer/ranking?jobId=${job._id}`}>
                          <Award className="mr-2 h-4 w-4" />
                          Ranking
                        </Link>
                      </Button>

                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button
                            variant="outline"
                            size="icon"
                            className="h-9 w-9"
                            disabled={busy}>
                            {busy ? (
                              <Loader2 className="h-4 w-4 animate-spin" />
                            ) : (
                              <MoreHorizontal className="h-4 w-4" />
                            )}
                            <span className="sr-only">More actions</span>
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="w-48">
                          {canToggleStatus ? (
                            <DropdownMenuItem
                              onClick={() => handleToggleStatus(job)}>
                              {job.status === 'active' ? (
                                <>
                                  <Pause className="mr-2 h-4 w-4" />
                                  Pause listing
                                </>
                              ) : (
                                <>
                                  <Play className="mr-2 h-4 w-4" />
                                  Activate listing
                                </>
                              )}
                            </DropdownMenuItem>
                          ) : null}
                          <DropdownMenuItem asChild>
                            <Link
                              href={`/dashboard/employer/jobs/${job._id}/edit`}>
                              <Pencil className="mr-2 h-4 w-4" />
                              Edit job
                            </Link>
                          </DropdownMenuItem>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem
                            className="text-destructive focus:text-destructive"
                            onClick={() =>
                              handleDelete(job._id, job.title)
                            }>
                            <Trash2 className="mr-2 h-4 w-4" />
                            Delete job
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border/60 bg-muted/25 px-5 py-3 text-sm md:px-6">
                  <div className="flex flex-wrap items-center gap-4 text-muted-foreground">
                    <span className="inline-flex items-center gap-1.5 font-medium text-foreground">
                      <Users className="h-4 w-4 text-primary" />
                      {job.applicationCount || 0} applications
                    </span>
                    <span>
                      Posted {formatDate(job.postedDate || job.createdAt)}
                    </span>
                  </div>
                  {canToggleStatus && job.status !== 'active' ? (
                    <Button
                      variant="secondary"
                      size="sm"
                      disabled={busy}
                      onClick={() => handleToggleStatus(job)}>
                      <Play className="mr-2 h-4 w-4" />
                      Publish now
                    </Button>
                  ) : null}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </DashboardShell>
  );
}
