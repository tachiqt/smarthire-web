'use client';

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import {
  Briefcase,
  FileUp,
  Search,
  TrendingUp,
  Calendar,
  MapPin,
  Building,
  Clock,
  CheckCircle,
  AlertCircle,
  XCircle,
  ArrowRight,
  Eye,
  RefreshCw,
  Star,
  Sparkles,
  User,
  Loader2
} from 'lucide-react';
import Link from 'next/link';
import { authAPI } from '@/lib/api-service';
import { getUploadUrl } from '@/lib/media-url';
import { useMemo, useState } from 'react';
import {
  DashboardShell,
  DashboardPageHeader,
  DashboardStatCard
} from '@/components/dashboard-shell';
import { useApplicantDashboard } from '@/lib/hooks/use-applicant-queries';

function companyLogoUrl(logo?: string | null) {
  if (!logo) return null;
  if (/^https?:\/\//i.test(logo) || logo.startsWith('data:')) return logo;
  return getUploadUrl(logo);
}

function calculateProfileCompletion(
  profileData: any,
  docs: { hasResume: boolean; hasPds: boolean }
) {
  let completionScore = 0;

  const hasPersonalInfo = !!(
    profileData.firstName &&
    profileData.lastName &&
    profileData.phoneNumber &&
    profileData.address?.street
  );
  if (hasPersonalInfo) completionScore += 20;
  if (profileData.education?.length) completionScore += 20;
  if (profileData.experience?.length) completionScore += 20;
  if (docs.hasResume) completionScore += 20;
  if (docs.hasPds) completionScore += 20;

  return completionScore;
}

export default function ApplicantDashboard() {
  const [user] = useState(() => authAPI.getCurrentUser());
  const { data, isLoading, isFetching } = useApplicantDashboard(user?.id);

  const profile = data?.profile ?? null;
  const applications = data?.applications ?? [];
  const documents = data?.documents ?? [];
  const recommendations = data?.recommendations ?? [];
  const postedJobs = data?.postedJobs ?? [];
  const jobsTotal = data?.jobsTotal ?? 0;

  const stats = useMemo(() => {
    const hasPds = documents.some((doc: any) => doc?.type === 'pds');
    const hasResume = documents.some((doc: any) => doc?.type === 'resume');
    const documentCount = [hasPds, hasResume].filter(Boolean).length;
    const profileCompletion = profile
      ? calculateProfileCompletion(profile, { hasResume, hasPds })
      : 0;
    return {
      applications: applications.length,
      documents: documentCount,
      matches: recommendations.length,
      profileCompletion
    };
  }, [applications, documents, profile, recommendations]);

  const loading = isLoading && !data;

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'screening':
        return <Search className="h-3.5 w-3.5 text-amber-600" />;
      case 'interview':
        return <Calendar className="h-3.5 w-3.5 text-primary" />;
      case 'offered':
      case 'hired':
        return <CheckCircle className="h-3.5 w-3.5 text-emerald-600" />;
      case 'rejected':
      case 'withdrawn':
        return <XCircle className="h-3.5 w-3.5 text-red-500" />;
      default:
        return <Clock className="h-3.5 w-3.5 text-sky-600" />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'screening':
        return 'bg-amber-50 text-amber-800 border-amber-200';
      case 'interview':
        return 'bg-secondary text-primary border-primary/20';
      case 'offered':
      case 'hired':
        return 'bg-emerald-50 text-emerald-800 border-emerald-200';
      case 'rejected':
      case 'withdrawn':
        return 'bg-red-50 text-red-700 border-red-200';
      default:
        return 'bg-sky-50 text-sky-800 border-sky-200';
    }
  };

  const getStatusLabel = (status: string) => {
    const labels: Record<string, string> = {
      applied: 'Applied',
      screening: 'Screening',
      interview: 'Interview',
      offered: 'Offered',
      hired: 'Hired',
      rejected: 'Rejected',
      withdrawn: 'Withdrawn'
    };
    return (
      labels[status] ||
      status.charAt(0).toUpperCase() + status.slice(1)
    );
  };

  const formatDate = (dateString?: string) => {
    if (!dateString) return '';
    return new Date(dateString).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    });
  };

  const getMatchTone = (score: number) => {
    if (score >= 85) return 'bg-emerald-50 text-emerald-800 border-emerald-200';
    if (score >= 70) return 'bg-teal-50 text-teal-800 border-teal-200';
    return 'bg-amber-50 text-amber-800 border-amber-200';
  };

  const getProfileSectionStatus = (section: string) => {
    if (!profile) return { completed: false, label: 'Incomplete' };

    switch (section) {
      case 'personal':
        return {
          completed: !!(
            profile.firstName &&
            profile.lastName &&
            profile.phoneNumber &&
            profile.address?.street
          ),
          label: 'Complete'
        };
      case 'education':
        return {
          completed: !!(profile.education && profile.education.length > 0),
          label:
            profile.education?.length > 0 ? 'Complete' : 'Incomplete'
        };
      case 'experience':
        return {
          completed: !!(profile.experience && profile.experience.length > 0),
          label:
            profile.experience?.length > 0 ? 'Complete' : 'Incomplete'
        };
      case 'documents': {
        const hasResume = documents.some(doc => doc.type === 'resume');
        const hasPds = documents.some(doc => doc.type === 'pds');
        const done = hasResume && hasPds;
        return {
          completed: done,
          label: done
            ? 'Complete'
            : hasResume || hasPds
              ? 'Partially done'
              : 'Incomplete'
        };
      }
      default:
        return { completed: false, label: 'Incomplete' };
    }
  };

  if (loading) {
    return (
      <DashboardShell>
        <div className="flex min-h-[40vh] items-center justify-center">
          <div className="flex flex-col items-center gap-4">
            <RefreshCw className="h-8 w-8 animate-spin text-primary" />
            <p className="font-medium text-muted-foreground">
              Loading your dashboard...
            </p>
          </div>
        </div>
      </DashboardShell>
    );
  }

  const recentApplications = applications.slice(0, 4);
  const firstName = user?.firstName || profile?.firstName || 'there';

  return (
    <DashboardShell>
      <DashboardPageHeader
        title={`Welcome back, ${firstName}`}
        description="Track applications, review matches, and explore newly posted roles — all in one place."
        action={{
          label: 'Find Jobs',
          href: '/dashboard/applicant/jobs',
          icon: Search
        }}
      />

      {/* Stats */}
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <DashboardStatCard
          label="Applications"
          value={stats.applications}
          icon={Briefcase}
        />
        <DashboardStatCard
          label="Documents ready"
          value={`${stats.documents}/2`}
          icon={FileUp}
        />
        <DashboardStatCard
          label="Job matches"
          value={stats.matches}
          icon={Star}
        />
        <DashboardStatCard
          label="Profile"
          value={`${stats.profileCompletion}%`}
          icon={TrendingUp}
        />
      </div>

      {/* Quick actions */}
      <div className="grid gap-3 sm:grid-cols-3">
        {[
          {
            href: '/dashboard/applicant/recommendations',
            icon: Sparkles,
            title: 'AI Recommendations',
            desc: 'Roles matched to your profile'
          },
          {
            href: '/dashboard/applicant/jobs',
            icon: Briefcase,
            title: 'Browse jobs',
            desc: `${jobsTotal || postedJobs.length} openings available`
          },
          {
            href: '/dashboard/applicant/profile',
            icon: User,
            title: 'Update profile',
            desc: 'Improve your match score'
          }
        ].map(item => (
          <Link
            key={item.href}
            href={item.href}
            className="group flex items-center gap-3 rounded-xl border border-border/80 bg-card p-4 shadow-sm transition-colors hover:border-primary/30 hover:bg-primary/[0.03]">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
              <item.icon className="h-4 w-4" />
            </span>
            <span className="min-w-0">
              <span className="block text-sm font-semibold text-foreground">
                {item.title}
              </span>
              <span className="block truncate text-xs text-muted-foreground">
                {item.desc}
              </span>
            </span>
            <ArrowRight className="ml-auto h-4 w-4 shrink-0 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100" />
          </Link>
        ))}
      </div>

      {/* Recommendations + Posted jobs */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="border-border/80 shadow-sm">
          <CardHeader className="pb-3">
            <div className="flex items-start justify-between gap-3">
              <div>
                <CardTitle className="flex items-center gap-2 text-lg">
                  <Sparkles className="h-4 w-4 text-primary" />
                  Job recommendations
                </CardTitle>
                <CardDescription>
                  Top matches from your PDS and resume
                </CardDescription>
              </div>
              <Button variant="ghost" size="sm" asChild className="shrink-0">
                <Link
                  href="/dashboard/applicant/recommendations"
                  className="gap-1">
                  View all
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </Button>
            </div>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {recommendations.length === 0 ? (
              <div className="rounded-xl border border-dashed px-4 py-10 text-center">
                <Star className="mx-auto mb-2 h-9 w-9 text-muted-foreground/40" />
                <p className="text-sm font-medium text-foreground">
                  No matches yet
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  Upload your resume or PDS, then refresh recommendations.
                </p>
                <Button variant="outline" size="sm" asChild className="mt-3">
                  <Link href="/dashboard/applicant/profile?manageDocs=1">
                    Manage documents
                  </Link>
                </Button>
              </div>
            ) : (
              recommendations.map(job => {
                const logo = companyLogoUrl(job.companyId?.logo);
                return (
                  <Link
                    key={job._id}
                    href={`/jobs/${job._id}`}
                    className="flex items-center gap-3 rounded-xl border border-border/70 bg-background p-3 transition-colors hover:border-primary/25 hover:bg-muted/20">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-muted">
                      {logo ? (
                        <img
                          src={logo}
                          alt=""
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <Building className="h-4 w-4 text-muted-foreground" />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <p className="truncate text-sm font-semibold text-foreground">
                          {job.title}
                        </p>
                        <Badge
                          variant="outline"
                          className={`shrink-0 tabular-nums text-[10px] ${getMatchTone(
                            Number(job.matchScore) || 0
                          )}`}>
                          {job.matchScore}%
                        </Badge>
                      </div>
                      <p className="truncate text-xs text-muted-foreground">
                        {job.companyId?.name || 'Company'}
                        {job.location ? ` · ${job.location}` : ''}
                      </p>
                    </div>
                    <ArrowRight className="h-4 w-4 shrink-0 text-muted-foreground" />
                  </Link>
                );
              })
            )}
          </CardContent>
        </Card>

        <Card className="border-border/80 shadow-sm">
          <CardHeader className="pb-3">
            <div className="flex items-start justify-between gap-3">
              <div>
                <CardTitle className="flex items-center gap-2 text-lg">
                  <Briefcase className="h-4 w-4 text-primary" />
                  Current posted jobs
                </CardTitle>
                <CardDescription>
                  Latest openings across the platform
                </CardDescription>
              </div>
              <Button variant="ghost" size="sm" asChild className="shrink-0">
                <Link href="/dashboard/applicant/jobs" className="gap-1">
                  Browse all
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </Button>
            </div>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {postedJobs.length === 0 ? (
              <div className="rounded-xl border border-dashed px-4 py-10 text-center">
                <Briefcase className="mx-auto mb-2 h-9 w-9 text-muted-foreground/40" />
                <p className="text-sm font-medium text-foreground">
                  No jobs posted yet
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  Check back soon for new opportunities.
                </p>
              </div>
            ) : (
              postedJobs.map(job => {
                const logo = companyLogoUrl(job.companyId?.logo);
                return (
                  <Link
                    key={job._id}
                    href={`/jobs/${job._id}`}
                    className="flex items-center gap-3 rounded-xl border border-border/70 bg-background p-3 transition-colors hover:border-primary/25 hover:bg-muted/20">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-muted">
                      {logo ? (
                        <img
                          src={logo}
                          alt=""
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <Building className="h-4 w-4 text-muted-foreground" />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-foreground">
                        {job.title}
                      </p>
                      <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-muted-foreground">
                        <span className="truncate">
                          {job.companyId?.name || 'Company'}
                        </span>
                        {job.location && (
                          <span className="inline-flex items-center gap-0.5">
                            <MapPin className="h-3 w-3" />
                            <span className="truncate max-w-[140px]">
                              {job.location}
                            </span>
                          </span>
                        )}
                        {(job.postedDate || job.createdAt) && (
                          <span className="inline-flex items-center gap-0.5">
                            <Clock className="h-3 w-3" />
                            {formatDate(job.postedDate || job.createdAt)}
                          </span>
                        )}
                      </div>
                    </div>
                    {job.employmentType && (
                      <Badge
                        variant="secondary"
                        className="hidden shrink-0 text-[10px] sm:inline-flex">
                        {job.employmentType}
                      </Badge>
                    )}
                  </Link>
                );
              })
            )}
          </CardContent>
        </Card>
      </div>

      {/* Applications + Profile */}
      <div className="grid gap-6 lg:grid-cols-5">
        <Card className="border-border/80 shadow-sm lg:col-span-3">
          <CardHeader className="pb-3">
            <div className="flex items-start justify-between gap-3">
              <div>
                <CardTitle className="text-lg">Recent applications</CardTitle>
                <CardDescription>
                  Latest status updates on roles you applied to
                </CardDescription>
              </div>
              <Button variant="ghost" size="sm" asChild>
                <Link
                  href="/dashboard/applicant/applications"
                  className="gap-1">
                  View all
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </Button>
            </div>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {recentApplications.length === 0 ? (
              <div className="rounded-xl border border-dashed px-4 py-10 text-center">
                <Briefcase className="mx-auto mb-2 h-9 w-9 text-muted-foreground/40" />
                <p className="text-sm font-medium">No applications yet</p>
                <Button variant="outline" size="sm" asChild className="mt-3">
                  <Link href="/dashboard/applicant/jobs">Browse jobs</Link>
                </Button>
              </div>
            ) : (
              recentApplications.map(app => {
                const logo = companyLogoUrl(app.jobId?.companyId?.logo);
                return (
                  <div
                    key={app._id}
                    className="flex items-center gap-3 rounded-xl border border-border/70 p-3 transition-colors hover:bg-muted/20">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-muted">
                      {logo ? (
                        <img
                          src={logo}
                          alt=""
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <Building className="h-4 w-4 text-muted-foreground" />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="mb-0.5 flex flex-wrap items-center gap-2">
                        <h4 className="truncate text-sm font-semibold">
                          {app.jobId?.title || 'Untitled role'}
                        </h4>
                        <Badge
                          variant="outline"
                          className={`gap-1 text-[10px] ${getStatusColor(
                            app.status
                          )}`}>
                          {getStatusIcon(app.status)}
                          {getStatusLabel(app.status)}
                        </Badge>
                      </div>
                      <p className="truncate text-xs text-muted-foreground">
                        {app.jobId?.companyId?.name || 'Company'}
                        {app.createdAt
                          ? ` · Applied ${formatDate(app.createdAt)}`
                          : ''}
                      </p>
                    </div>
                    <Button variant="ghost" size="icon" className="shrink-0" asChild>
                      <Link
                        href={`/dashboard/applicant/applications?id=${app._id}`}>
                        <Eye className="h-4 w-4" />
                      </Link>
                    </Button>
                  </div>
                );
              })
            )}
          </CardContent>
        </Card>

        <Card className="border-border/80 shadow-sm lg:col-span-2">
          <CardHeader className="pb-3">
            <CardTitle className="text-lg">Profile health</CardTitle>
            <CardDescription>
              Complete these sections for stronger matches
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            <div>
              <div className="mb-2 flex items-center justify-between">
                <span className="text-sm font-medium">
                  {stats.profileCompletion}% complete
                </span>
                <span className="text-xs text-muted-foreground">
                  {
                    (
                      [
                        'personal',
                        'education',
                        'experience',
                        'documents'
                      ] as const
                    ).filter(s => getProfileSectionStatus(s).completed).length
                  }
                  /4
                </span>
              </div>
              <Progress value={stats.profileCompletion} className="h-2" />
            </div>

            <div className="space-y-2">
              {(
                [
                  ['personal', 'Personal information'],
                  ['education', 'Education'],
                  ['experience', 'Work experience']
                ] as const
              ).map(([key, label]) => {
                const status = getProfileSectionStatus(key);
                return (
                  <div
                    key={key}
                    className={`flex items-center gap-3 rounded-xl border px-3 py-2.5 ${
                      status.completed
                        ? 'border-emerald-200/70 bg-emerald-50/50'
                        : 'border-border/70 bg-muted/15'
                    }`}>
                    {status.completed ? (
                      <CheckCircle className="h-4 w-4 shrink-0 text-emerald-600" />
                    ) : (
                      <AlertCircle className="h-4 w-4 shrink-0 text-amber-500" />
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium">{label}</p>
                      <p className="text-[11px] text-muted-foreground">
                        {status.label}
                      </p>
                    </div>
                  </div>
                );
              })}

              {(() => {
                const status = getProfileSectionStatus('documents');
                return (
                  <Link
                    href="/dashboard/applicant/profile?manageDocs=1"
                    className={`flex items-center gap-3 rounded-xl border px-3 py-2.5 transition-colors ${
                      status.completed
                        ? 'border-emerald-200/70 bg-emerald-50/50 hover:bg-emerald-50'
                        : 'border-border/70 bg-muted/15 hover:bg-muted/30'
                    }`}>
                    {status.completed ? (
                      <CheckCircle className="h-4 w-4 shrink-0 text-emerald-600" />
                    ) : (
                      <AlertCircle className="h-4 w-4 shrink-0 text-amber-500" />
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium">
                        Documents (PDS & resume)
                      </p>
                      <p className="text-[11px] text-muted-foreground">
                        {status.completed
                          ? status.label
                          : 'Upload required files'}
                      </p>
                    </div>
                    <ArrowRight className="h-3.5 w-3.5 text-muted-foreground" />
                  </Link>
                );
              })()}
            </div>

            <Button className="w-full" asChild>
              <Link href="/dashboard/applicant/profile">
                Open profile
              </Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    </DashboardShell>
  );
}
