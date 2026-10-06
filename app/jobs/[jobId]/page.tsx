'use client';

export const dynamic = 'force-dynamic';

import { useEffect, useState } from 'react';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import { jobAPI, authAPI } from '@/lib/api-service';
import { MainHeader } from '@/components/main-header';
import { ModernFooter } from '@/components/modern-footer';
import { RolePublicGuard } from '@/components/role-public-guard';
import {
  getAuthenticatedJobsListPath,
  getSafeReturnTo,
  returnToLabel,
  withReturnTo
} from '@/lib/auth-routing';
import { Button } from '@/components/ui/button';
import { CompanyLogo } from '@/components/company-logo';
import Link from 'next/link';
import {
  MapPin,
  Clock,
  Briefcase,
  GraduationCap,
  Users,
  Star,
  CheckCircle,
  ArrowLeft,
  PhilippinePeso,
  Globe,
  ExternalLink,
  Award
} from 'lucide-react';

function formatSalary(job: any) {
  const min = job.salaryMin;
  const max = job.salaryMax;
  if (!min && !max) return 'Salary not specified';
  if (min && max) return `₱${min.toLocaleString()} - ₱${max.toLocaleString()}`;
  if (min) return `₱${min.toLocaleString()}+`;
  return `Up to ₱${max.toLocaleString()}`;
}

function getTimeAgo(dateString?: string) {
  if (!dateString) return 'Recently';
  const diffInHours = Math.floor(
    (Date.now() - new Date(dateString).getTime()) / (1000 * 60 * 60)
  );
  if (diffInHours < 1) return 'Just now';
  if (diffInHours < 24) return `${diffInHours}h ago`;
  const days = Math.floor(diffInHours / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(dateString).toLocaleDateString();
}

export default function JobDetailsPage() {
  const { jobId } = useParams();
  const searchParams = useSearchParams();
  const [job, setJob] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [hasApplied, setHasApplied] = useState(false);
  const [applicationStatus, setApplicationStatus] = useState<string | null>(
    null
  );
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [jobsListHref, setJobsListHref] = useState('/jobs');
  const router = useRouter();
  const returnTo = getSafeReturnTo(searchParams.get('from'));
  const backHref = returnTo || jobsListHref;
  const backLabel = returnTo ? returnToLabel(returnTo) : 'Back to jobs';

  useEffect(() => {
    const loggedIn = authAPI.isAuthenticated();
    setIsAuthenticated(loggedIn);
    if (loggedIn) {
      const user = authAPI.getCurrentUser();
      setJobsListHref(
        getAuthenticatedJobsListPath(user?.role) || '/jobs'
      );
    } else {
      setJobsListHref('/jobs');
    }
  }, []);

  useEffect(() => {
    async function fetchJob() {
      setLoading(true);
      if (!jobId || typeof jobId !== 'string') {
        setLoading(false);
        return;
      }

      if (!/^[a-fA-F0-9]{24}$/.test(jobId)) {
        router.replace('/jobs');
        return;
      }

      try {
        const res = await jobAPI.getJobById(jobId);
        setJob(res);
      } catch (error) {
        console.error('Error fetching job:', error);
        setJob(null);
      } finally {
        setLoading(false);
      }
    }
    fetchJob();
    checkApplicationStatus();
  }, [jobId, router]);

  const checkApplicationStatus = async () => {
    if (!authAPI.isAuthenticated()) return;

    try {
      const currentUser = authAPI.getCurrentUser();
      if (!currentUser?.id || !jobId) return;

      const API_URL =
        process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';
      const response = await fetch(
        `${API_URL}/applications?jobId=${jobId}&applicantId=${currentUser.id}`,
        {
          headers: { Authorization: `Bearer ${authAPI.getToken()}` }
        }
      );

      const data = await response.json();
      if (data.applications && data.applications.length > 0) {
        setHasApplied(true);
        setApplicationStatus(data.applications[0].status);
      }
    } catch (error) {
      console.error('Error checking application status:', error);
    }
  };

  const handleApply = () => {
    if (!job) return;
    const applyHref = withReturnTo(`/jobs/${job._id}/apply`, returnTo);
    if (!authAPI.isAuthenticated()) {
      router.push(
        `/login?redirect=${encodeURIComponent(applyHref)}`
      );
      return;
    }
    router.push(applyHref);
  };

  if (loading) {
    return (
      <RolePublicGuard>
        <div className="flex min-h-screen flex-col page-shell">
          <MainHeader showNav={!isAuthenticated} />
          <main className="flex flex-1 items-center justify-center">
            <div className="h-10 w-10 animate-spin rounded-full border-2 border-primary border-t-transparent" />
          </main>
          <ModernFooter />
        </div>
      </RolePublicGuard>
    );
  }

  if (!job) {
    return (
      <RolePublicGuard>
        <div className="flex min-h-screen flex-col page-shell">
          <MainHeader showNav={!isAuthenticated} />
          <main className="flex flex-1 flex-col items-center justify-center gap-4 px-4">
            <p className="text-lg font-semibold text-foreground">Job not found</p>
            <Button asChild variant="outline" className="rounded-xl">
              <Link href={backHref}>{backLabel}</Link>
            </Button>
          </main>
          <ModernFooter />
        </div>
      </RolePublicGuard>
    );
  }

  const companyJobsHref = job.companyId?._id
    ? `${jobsListHref}?company=${job.companyId._id}`
    : jobsListHref;

  const isGov = !!(
    job.companyId?.isGovernment ||
    job.categoryId?.name?.toLowerCase().includes('government')
  );

  return (
    <RolePublicGuard>
      <div className="flex min-h-screen flex-col page-shell">
        <MainHeader showNav={!isAuthenticated} />
        <main className="flex-1 bg-gradient-to-b from-slate-50 via-background to-background">
          <div className="w-full px-3 py-6 sm:px-4 md:px-5 md:py-8 lg:px-6 lg:py-10">
            <Link
              href={backHref}
              className="mb-6 inline-flex items-center gap-2 text-sm font-medium text-muted-foreground transition-colors hover:text-primary">
              <ArrowLeft className="h-4 w-4" />
              {backLabel}
            </Link>

            <article className="overflow-hidden rounded-2xl border border-border/60 bg-card shadow-sm">
              {/* Header */}
              <div className="border-b border-border/60 px-5 pb-5 pt-6 sm:px-8 sm:pt-8">
                <div className="flex items-start gap-4">
                  <CompanyLogo
                    logo={job.companyId?.logo}
                    name={job.companyId?.name}
                    className="h-14 w-14 rounded-xl border border-border/60 bg-muted"
                  />
                  <div className="min-w-0 flex-1">
                    <h1 className="font-display text-2xl font-bold leading-snug tracking-tight text-foreground sm:text-3xl">
                      {job.title}
                    </h1>
                    <p className="mt-1.5 text-base text-muted-foreground">
                      {job.companyId?.name}
                    </p>
                  </div>
                </div>

                <div className="mt-5 flex flex-wrap gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-3 py-1.5 text-sm font-semibold text-primary">
                    <PhilippinePeso className="h-3.5 w-3.5" />
                    {formatSalary(job)}
                  </span>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-muted px-3 py-1.5 text-sm text-muted-foreground">
                    <MapPin className="h-3.5 w-3.5" />
                    {job.location}
                  </span>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-muted px-3 py-1.5 text-sm text-muted-foreground">
                    <Briefcase className="h-3.5 w-3.5" />
                    {job.employmentType}
                  </span>
                  {job.experienceLevel && (
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-muted px-3 py-1.5 text-sm text-muted-foreground">
                      <Users className="h-3.5 w-3.5" />
                      {job.experienceLevel}
                    </span>
                  )}
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-muted px-3 py-1.5 text-sm text-muted-foreground">
                    <Clock className="h-3.5 w-3.5" />
                    {getTimeAgo(job.postedDate)}
                  </span>
                  {job.allowsRemote && (
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-muted px-3 py-1.5 text-sm text-muted-foreground">
                      <Globe className="h-3.5 w-3.5" />
                      Remote
                    </span>
                  )}
                  {job.isFeatured && (
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-primary px-3 py-1.5 text-sm font-medium text-primary-foreground">
                      <Star className="h-3.5 w-3.5" />
                      Featured
                    </span>
                  )}
                  {job.isUrgent && (
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-destructive/10 px-3 py-1.5 text-sm font-medium text-destructive">
                      Urgent
                    </span>
                  )}
                  {isGov && (
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-teal-900/10 px-3 py-1.5 text-sm font-medium text-teal-800">
                      Government
                    </span>
                  )}
                </div>
              </div>

              {/* Body */}
              <div className="space-y-8 px-5 py-7 sm:px-8 sm:py-8">
                {hasApplied && (
                  <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-5 text-center">
                    <div className="mb-2 flex items-center justify-center gap-2">
                      <CheckCircle className="h-5 w-5 text-emerald-600" />
                      <h3 className="font-display text-base font-bold text-emerald-900">
                        Already Applied
                      </h3>
                    </div>
                    <p className="mb-3 text-sm text-emerald-800">
                      You already submitted an application for this position.
                    </p>
                    {applicationStatus && (
                      <p className="mb-4 text-sm text-emerald-700">
                        Status:{' '}
                        <span className="font-semibold capitalize">
                          {applicationStatus}
                        </span>
                      </p>
                    )}
                    <Button asChild variant="outline" size="sm" className="rounded-lg">
                      <Link href="/dashboard/applicant/applications">
                        View Application
                      </Link>
                    </Button>
                  </div>
                )}

                <section>
                  <h2 className="mb-2.5 font-display text-sm font-bold uppercase tracking-[0.08em] text-muted-foreground">
                    Job Description
                  </h2>
                  <p className="whitespace-pre-wrap text-[15px] leading-relaxed text-foreground/85">
                    {job.description}
                  </p>
                </section>

                {job.responsibilities && (
                  <section>
                    <h2 className="mb-2.5 font-display text-sm font-bold uppercase tracking-[0.08em] text-muted-foreground">
                      Responsibilities
                    </h2>
                    <p className="whitespace-pre-wrap text-[15px] leading-relaxed text-foreground/85">
                      {job.responsibilities}
                    </p>
                  </section>
                )}

                {job.requirements && (
                  <section>
                    <h2 className="mb-2.5 font-display text-sm font-bold uppercase tracking-[0.08em] text-muted-foreground">
                      Requirements
                    </h2>
                    <p className="whitespace-pre-wrap text-[15px] leading-relaxed text-foreground/85">
                      {job.requirements}
                    </p>
                  </section>
                )}

                {(job.educationLevel || job.experienceLevel) && (
                  <section className="grid gap-3 sm:grid-cols-2">
                    {job.educationLevel && (
                      <div className="rounded-xl border border-border/60 bg-muted/30 p-4">
                        <div className="mb-1 flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                          <GraduationCap className="h-3.5 w-3.5" />
                          Education
                        </div>
                        <p className="text-sm font-medium text-foreground">
                          {job.educationLevel}
                        </p>
                      </div>
                    )}
                    {job.experienceLevel && (
                      <div className="rounded-xl border border-border/60 bg-muted/30 p-4">
                        <div className="mb-1 flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                          <Users className="h-3.5 w-3.5" />
                          Experience
                        </div>
                        <p className="text-sm font-medium text-foreground">
                          {job.experienceLevel}
                          {job.experienceYearsMin
                            ? ` (${job.experienceYearsMin}${
                                job.experienceYearsMax
                                  ? `–${job.experienceYearsMax}`
                                  : '+'
                              } yrs)`
                            : ''}
                        </p>
                      </div>
                    )}
                  </section>
                )}

                {job.skills?.length > 0 && (
                  <section>
                    <h2 className="mb-3 font-display text-sm font-bold uppercase tracking-[0.08em] text-muted-foreground">
                      Skills
                    </h2>
                    <div className="flex flex-wrap gap-2">
                      {job.skills.map((skill: string) => (
                        <span
                          key={skill}
                          className="rounded-full bg-muted px-3 py-1.5 text-sm text-foreground/80">
                          {skill}
                        </span>
                      ))}
                    </div>
                  </section>
                )}

                {isGov && (
                  <section className="rounded-xl border border-border/60 bg-muted/40 p-4">
                    <div className="mb-2 flex items-center gap-2">
                      <Award className="h-4 w-4 text-primary" />
                      <h2 className="font-display text-sm font-bold text-foreground">
                        Civil Service Eligibility
                      </h2>
                    </div>
                    {job.eligibility?.length > 0 ? (
                      <div className="mt-2 flex flex-wrap gap-2">
                        {job.eligibility.map((item: string) => (
                          <span
                            key={item}
                            className="inline-flex items-center gap-1 rounded-full bg-card px-3 py-1 text-sm text-foreground/80 ring-1 ring-border/60">
                            <CheckCircle className="h-3 w-3 text-primary" />
                            {item}
                          </span>
                        ))}
                      </div>
                    ) : (
                      <p className="text-sm leading-relaxed text-muted-foreground">
                        Government roles may require valid Civil Service
                        eligibility. Requirements are verified during application.
                      </p>
                    )}
                  </section>
                )}

                {job.benefits && (
                  <section>
                    <h2 className="mb-2.5 font-display text-sm font-bold uppercase tracking-[0.08em] text-muted-foreground">
                      Benefits
                    </h2>
                    <p className="whitespace-pre-wrap text-[15px] leading-relaxed text-foreground/85">
                      {job.benefits}
                    </p>
                  </section>
                )}

                {job.companyId?._id && (
                  <section className="flex flex-col gap-3 rounded-xl border border-border/60 p-4 sm:flex-row sm:items-center sm:justify-between">
                    <div className="min-w-0">
                      <h2 className="font-display text-sm font-bold text-foreground">
                        {job.companyId.name}
                      </h2>
                      <p className="mt-0.5 text-sm text-muted-foreground">
                        {job.companyId.description
                          ? String(job.companyId.description).slice(0, 120) +
                            (job.companyId.description.length > 120 ? '…' : '')
                          : 'View more openings from this employer'}
                      </p>
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      className="shrink-0 rounded-lg"
                      asChild>
                      <Link href={companyJobsHref}>
                        <ExternalLink className="mr-2 h-3.5 w-3.5" />
                        View company jobs
                      </Link>
                    </Button>
                  </section>
                )}
              </div>

              {/* Footer CTA */}
              <div className="sticky bottom-0 border-t border-border/60 bg-card/95 px-5 py-4 backdrop-blur-sm sm:px-8">
                <div className="flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <p className="text-center text-sm text-muted-foreground sm:text-left">
                    {job.categoryId?.name || 'Open position'}
                    {job.expiryDate
                      ? ` · Applies until ${new Date(
                          job.expiryDate
                        ).toLocaleDateString()}`
                      : ''}
                  </p>
                  {hasApplied ? (
                    <Button
                      asChild
                      variant="outline"
                      size="lg"
                      className="h-11 w-full rounded-xl sm:w-auto">
                      <Link href="/dashboard/applicant/applications">
                        <CheckCircle className="mr-2 h-4 w-4" />
                        Already Applied
                      </Link>
                    </Button>
                  ) : (
                    <Button
                      size="lg"
                      onClick={handleApply}
                      className="h-11 w-full rounded-xl px-8 sm:w-auto">
                      Apply Now
                    </Button>
                  )}
                </div>
              </div>
            </article>
          </div>
        </main>
        <ModernFooter />
      </div>
    </RolePublicGuard>
  );
}
