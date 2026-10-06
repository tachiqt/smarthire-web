'use client';

import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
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
  Briefcase,
  Users,
  FileText,
  Plus,
  Calendar,
  Loader2
} from 'lucide-react';
import {
  authAPI,
  jobAPI,
  applicationAPI,
  companyAPI
} from '@/lib/api-service';
import {
  DashboardShell,
  DashboardPageHeader,
  DashboardStatCard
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
};

type Application = {
  _id: string;
  status: string;
  createdAt?: string;
  updatedAt?: string;
  jobId?: { _id: string; title?: string } | string;
  applicantId?: { firstName?: string; lastName?: string; email?: string };
};

function formatSalary(job: Job) {
  if (job.salaryMin == null && job.salaryMax == null) return null;
  const min = job.salaryMin != null ? `₱${job.salaryMin.toLocaleString()}` : '';
  const max = job.salaryMax != null ? `₱${job.salaryMax.toLocaleString()}` : '';
  if (min && max) return `${min} - ${max}`;
  return min || max;
}

function formatRelativeDate(value?: string) {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  const days = Math.floor((Date.now() - date.getTime()) / (1000 * 60 * 60 * 24));
  if (days <= 0) return 'Today';
  if (days === 1) return 'Yesterday';
  if (days < 7) return `${days} days ago`;
  if (days < 30) return `${Math.floor(days / 7)} week(s) ago`;
  return date.toLocaleDateString();
}

function statusBadgeVariant(status?: string) {
  switch ((status || '').toLowerCase()) {
    case 'active':
      return 'secondary';
    case 'interview':
    case 'hired':
    case 'offered':
      return 'default';
    case 'paused':
    case 'draft':
    case 'closed':
    case 'rejected':
      return 'outline';
    default:
      return 'outline';
  }
}

export default function EmployerDashboard() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [userName, setUserName] = useState('Employer');
  const [companyName, setCompanyName] = useState<string | null>(null);
  const [jobs, setJobs] = useState<Job[]>([]);
  const [applications, setApplications] = useState<Application[]>([]);

  useEffect(() => {
    const load = async () => {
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

        setUserName(user.firstName || user.name || 'Employer');

        const [jobsRes, appsRes, company] = await Promise.all([
          jobAPI.getEmployerJobs({ limit: 50 }),
          applicationAPI.getAdminApplications({ limit: 100, sort: '-createdAt' }),
          companyAPI.getMyCompany().catch(() => null)
        ]);

        setJobs(jobsRes.jobs || []);
        setApplications(appsRes.applications || []);
        setCompanyName(company?.name || jobsRes.company?.name || null);
      } catch (err: any) {
        console.error(err);
        setError(
          err?.response?.data?.message ||
            err?.message ||
            'Failed to load dashboard data'
        );
      } finally {
        setLoading(false);
      }
    };

    load();
  }, [router]);

  const stats = useMemo(() => {
    const activeJobs = jobs.filter(j => j.status === 'active').length;
    const totalApplications =
      applications.length ||
      jobs.reduce((sum, j) => sum + (j.applicationCount || 0), 0);
    const interviews = applications.filter(a => a.status === 'interview').length;
    const startOfMonth = new Date();
    startOfMonth.setDate(1);
    startOfMonth.setHours(0, 0, 0, 0);
    const hiredThisMonth = applications.filter(a => {
      if (a.status !== 'hired') return false;
      const ts = a.updatedAt || a.createdAt;
      if (!ts) return false;
      return new Date(ts) >= startOfMonth;
    }).length;

    return { activeJobs, totalApplications, interviews, hiredThisMonth };
  }, [jobs, applications]);

  const recentJobs = useMemo(() => jobs.slice(0, 5), [jobs]);

  const recentActivity = useMemo(() => {
    const jobItems = jobs.slice(0, 5).map(job => ({
      id: `job-${job._id}`,
      title: job.title,
      subtitle: `${job.applicationCount || 0} application(s)`,
      status: job.status || 'draft',
      at: job.postedDate || job.createdAt
    }));

    const appItems = applications.slice(0, 5).map(app => {
      const name = app.applicantId
        ? `${app.applicantId.firstName || ''} ${app.applicantId.lastName || ''}`.trim()
        : 'Applicant';
      const jobTitle =
        typeof app.jobId === 'object' ? app.jobId?.title : 'Application';
      return {
        id: `app-${app._id}`,
        title: name || 'Applicant',
        subtitle: jobTitle || 'Application update',
        status: app.status,
        at: app.updatedAt || app.createdAt
      };
    });

    return [...appItems, ...jobItems]
      .sort(
        (a, b) =>
          new Date(b.at || 0).getTime() - new Date(a.at || 0).getTime()
      )
      .slice(0, 6);
  }, [jobs, applications]);

  if (loading) {
    return (
      <DashboardShell>
        <div className="flex min-h-[50vh] items-center justify-center gap-2 text-muted-foreground">
          <Loader2 className="h-5 w-5 animate-spin" />
          Loading dashboard…
        </div>
      </DashboardShell>
    );
  }

  return (
    <DashboardShell>
      <DashboardPageHeader
        title={`Welcome back, ${userName}`}
        description={
          companyName
            ? `Hiring overview for ${companyName}`
            : 'Manage your job postings, review applications, and track hiring progress.'
        }
        action={{
          label: 'Post Job',
          href: '/dashboard/employer/jobs/create',
          icon: Plus
        }}
      />

      {error && (
        <div className="rounded-lg border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <DashboardStatCard
          label="Active Jobs"
          value={stats.activeJobs}
          icon={Briefcase}
        />
        <DashboardStatCard
          label="Total Applications"
          value={stats.totalApplications}
          icon={FileText}
        />
        <DashboardStatCard
          label="Interviews"
          value={stats.interviews}
          icon={Calendar}
        />
        <DashboardStatCard
          label="Hired This Month"
          value={stats.hiredThisMonth}
          icon={Users}
        />
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <Link
          href="/dashboard/employer/jobs/create"
          className="dashboard-surface flex items-center justify-between gap-3 p-4 transition hover:border-primary/40 hover:shadow-md">
          <div>
            <p className="font-semibold text-foreground">Post a job</p>
            <p className="text-sm text-muted-foreground">
              Publish a new opening
            </p>
          </div>
          <Plus className="h-5 w-5 text-primary" />
        </Link>
        <Link
          href="/dashboard/employer/applications"
          className="dashboard-surface flex items-center justify-between gap-3 p-4 transition hover:border-primary/40 hover:shadow-md">
          <div>
            <p className="font-semibold text-foreground">Review applications</p>
            <p className="text-sm text-muted-foreground">
              Update candidate status
            </p>
          </div>
          <FileText className="h-5 w-5 text-primary" />
        </Link>
        <Link
          href="/dashboard/employer/company"
          className="dashboard-surface flex items-center justify-between gap-3 p-4 transition hover:border-primary/40 hover:shadow-md">
          <div>
            <p className="font-semibold text-foreground">Company profile</p>
            <p className="text-sm text-muted-foreground">
              Logo and company details
            </p>
          </div>
          <Users className="h-5 w-5 text-primary" />
        </Link>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card className="dashboard-surface border-0 shadow-none">
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2 text-lg">
                <Briefcase className="h-5 w-5 text-primary" />
                Recent job postings
              </CardTitle>
              <CardDescription className="text-sm">
                Your latest openings and application counts
              </CardDescription>
            </div>
            <Button variant="outline" size="sm" asChild>
              <Link href="/dashboard/employer/jobs">View all</Link>
            </Button>
          </CardHeader>
          <CardContent>
            {recentJobs.length === 0 ? (
              <div className="rounded-xl border border-dashed border-border bg-secondary/40 p-8 text-center">
                <p className="mb-4 text-sm text-muted-foreground">
                  You have not posted any jobs yet.
                </p>
                <Button asChild>
                  <Link href="/dashboard/employer/jobs/create">
                    <Plus className="mr-2 h-4 w-4" />
                    Post your first job
                  </Link>
                </Button>
              </div>
            ) : (
              <div className="space-y-3">
                {recentJobs.map(job => {
                  const salary = formatSalary(job);
                  return (
                    <div
                      key={job._id}
                      className="flex flex-col justify-between gap-3 rounded-xl border border-border/70 bg-secondary/30 p-4 transition-colors hover:bg-secondary/50 sm:flex-row sm:items-center">
                      <div className="min-w-0">
                        <h3 className="truncate font-semibold text-foreground">
                          {job.title}
                        </h3>
                        <p className="text-sm text-muted-foreground">
                          {[job.location, job.employmentType, salary]
                            .filter(Boolean)
                            .join(' · ')}
                        </p>
                        <p className="mt-1 text-sm text-muted-foreground">
                          Posted{' '}
                          {formatRelativeDate(job.postedDate || job.createdAt)}
                        </p>
                      </div>
                      <div className="flex shrink-0 items-center gap-4">
                        <div className="text-right">
                          <p className="text-sm font-semibold">
                            {job.applicationCount || 0}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            Applications
                          </p>
                        </div>
                        <Badge variant={statusBadgeVariant(job.status)}>
                          {job.status || 'draft'}
                        </Badge>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="dashboard-surface border-0 shadow-none">
          <CardHeader>
            <CardTitle className="text-lg">Recent activity</CardTitle>
            <CardDescription className="text-sm">
              Latest applications and job updates
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {recentActivity.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                No recent activity yet. Post a job to get started.
              </p>
            ) : (
              recentActivity.map(item => (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-border/70 bg-secondary/30 p-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold">{item.title}</p>
                    <p className="truncate text-sm text-muted-foreground">
                      {item.subtitle}
                      {item.at ? ` · ${formatRelativeDate(item.at)}` : ''}
                    </p>
                  </div>
                  <Badge variant={statusBadgeVariant(item.status)}>
                    {item.status}
                  </Badge>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>
    </DashboardShell>
  );
}
