'use client';

import type { ReactNode } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  ArrowRight,
  BadgeCheck,
  Bell,
  Briefcase,
  Building2,
  Calendar,
  CheckCircle,
  Clock,
  Eye,
  File,
  FileText,
  MapPin,
  Search,
  Sparkles,
  User,
  X,
  XCircle
} from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { getDocumentFileUrl, getUploadUrl } from '@/lib/media-url';
import { cn } from '@/lib/utils';

const PIPELINE_STEPS = [
  { key: 'applied', label: 'Applied', icon: FileText, hint: 'Application received' },
  { key: 'screening', label: 'Screening', icon: Search, hint: 'Profile under review' },
  { key: 'interview', label: 'Interview', icon: Calendar, hint: 'Interview stage' },
  { key: 'offered', label: 'Offered', icon: BadgeCheck, hint: 'Offer extended' },
  { key: 'hired', label: 'Hired', icon: CheckCircle, hint: 'Successfully hired' }
] as const;

const TERMINAL_STEPS = [
  { key: 'rejected', label: 'Rejected', icon: XCircle },
  { key: 'withdrawn', label: 'Withdrawn', icon: ArrowRight }
] as const;

const NEXT_STEPS = [
  {
    icon: Search,
    title: 'Employer review',
    description:
      'Recruiters will evaluate your resume and PDS against this role’s requirements.'
  },
  {
    icon: Bell,
    title: 'Status updates',
    description:
      'You’ll see progress here and in My Applications when your status changes.'
  },
  {
    icon: Sparkles,
    title: 'Stay ready',
    description:
      'Keep your profile and documents updated so screening moves faster.'
  }
] as const;

function StatusBadge({ status }: { status: string }) {
  const map: Record<
    string,
    { label: string; className: string; icon: ReactNode }
  > = {
    applied: {
      label: 'Applied',
      className: 'bg-sky-50 text-sky-800 border-sky-200',
      icon: <FileText className="h-3.5 w-3.5" />
    },
    screening: {
      label: 'Screening',
      className: 'bg-amber-50 text-amber-800 border-amber-200',
      icon: <Search className="h-3.5 w-3.5" />
    },
    interview: {
      label: 'Interview',
      className: 'bg-secondary text-primary border-primary/20',
      icon: <Calendar className="h-3.5 w-3.5" />
    },
    offered: {
      label: 'Offered',
      className: 'bg-emerald-50 text-emerald-800 border-emerald-200',
      icon: <BadgeCheck className="h-3.5 w-3.5" />
    },
    hired: {
      label: 'Hired',
      className: 'bg-emerald-100 text-emerald-900 border-emerald-300',
      icon: <CheckCircle className="h-3.5 w-3.5" />
    },
    rejected: {
      label: 'Rejected',
      className: 'bg-red-50 text-red-700 border-red-200',
      icon: <XCircle className="h-3.5 w-3.5" />
    },
    withdrawn: {
      label: 'Withdrawn',
      className: 'bg-gray-100 text-gray-600 border-gray-200',
      icon: <ArrowRight className="h-3.5 w-3.5" />
    }
  };
  const s = map[status] || map.applied;
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold',
        s.className
      )}>
      {s.icon}
      {s.label}
    </span>
  );
}

function ApplicationProgress({ status }: { status: string }) {
  const positiveIndex = PIPELINE_STEPS.findIndex(s => s.key === status);
  const isTerminal = status === 'rejected' || status === 'withdrawn';

  return (
    <div className="flex h-full flex-col">
      <ol className="relative space-y-0">
        {PIPELINE_STEPS.map((step, i) => {
          const completed =
            !isTerminal && positiveIndex >= 0 && i < positiveIndex;
          const active = !isTerminal && positiveIndex === i;
          const upcoming = !isTerminal && positiveIndex >= 0 && i > positiveIndex;
          const Icon = step.icon;

          return (
            <li key={step.key} className="relative flex gap-4 pb-8 last:pb-0">
              {i < PIPELINE_STEPS.length - 1 && (
                <span
                  aria-hidden
                  className={cn(
                    'absolute left-5 top-10 -ml-px h-[calc(100%-1.25rem)] w-0.5',
                    completed || active ? 'bg-emerald-300' : 'bg-border'
                  )}
                />
              )}
              <div
                className={cn(
                  'relative z-10 flex h-10 w-10 shrink-0 items-center justify-center rounded-full border-2 transition-colors',
                  completed && 'border-emerald-500 bg-emerald-500 text-white',
                  active &&
                    'border-emerald-500 bg-emerald-50 text-emerald-700 ring-4 ring-emerald-100',
                  upcoming && 'border-border bg-muted/50 text-muted-foreground',
                  isTerminal && 'border-border bg-muted/40 text-muted-foreground'
                )}>
                {completed ? (
                  <CheckCircle className="h-4 w-4" />
                ) : (
                  <Icon className="h-4 w-4" />
                )}
              </div>
              <div className="min-w-0 flex-1 pt-1.5">
                <p
                  className={cn(
                    'text-sm font-semibold',
                    active || completed
                      ? 'text-emerald-800'
                      : 'text-muted-foreground'
                  )}>
                  {step.label}
                </p>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  {active
                    ? 'Current stage'
                    : completed
                      ? 'Completed'
                      : step.hint}
                </p>
              </div>
            </li>
          );
        })}
      </ol>

      <div className="mt-auto border-t border-border/60 pt-5">
        <p className="mb-3 text-xs font-medium uppercase tracking-wide text-muted-foreground">
          Other outcomes
        </p>
        <div className="flex flex-wrap gap-2">
          {TERMINAL_STEPS.map(step => {
            const active = status === step.key;
            const Icon = step.icon;
            return (
              <span
                key={step.key}
                className={cn(
                  'inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-medium',
                  active
                    ? step.key === 'rejected'
                      ? 'border-red-200 bg-red-50 text-red-700'
                      : 'border-gray-300 bg-gray-100 text-gray-700'
                    : 'border-transparent bg-muted/50 text-muted-foreground'
                )}>
                <Icon className="h-3.5 w-3.5" />
                {step.label}
              </span>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function DocumentRow({
  label,
  icon: Icon,
  href,
  emptyLabel
}: {
  label: string;
  icon: typeof FileText;
  href: string | null;
  emptyLabel: string;
}) {
  return (
    <div className="flex items-center gap-4 rounded-xl border border-border/60 bg-background p-4">
      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-sky-100 text-sky-700">
        <Icon className="h-5 w-5" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="font-medium text-foreground">{label}</p>
        <p className="text-xs text-muted-foreground">
          {href ? 'Attached to this application' : emptyLabel}
        </p>
      </div>
      {href ? (
        <Button variant="outline" size="sm" asChild className="shrink-0">
          <a href={href} target="_blank" rel="noopener noreferrer">
            <Eye className="mr-1.5 h-3.5 w-3.5" />
            View
          </a>
        </Button>
      ) : (
        <span className="shrink-0 rounded-full bg-muted px-2.5 py-1 text-xs font-medium text-muted-foreground">
          Missing
        </span>
      )}
    </div>
  );
}

function docViewUrl(doc?: { _id?: string; fileUrl?: string } | null) {
  if (!doc) return null;
  if (doc._id) return getDocumentFileUrl(doc._id);
  if (doc.fileUrl) return getUploadUrl(doc.fileUrl);
  return null;
}

export type ApplicationSubmittedModalProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  application: any | null;
  user?: any;
  jobsHref?: string;
  dashboardHref?: string;
};

export function ApplicationSubmittedModal({
  open,
  onOpenChange,
  application,
  user,
  jobsHref = '/dashboard/applicant/jobs',
  dashboardHref = '/dashboard/applicant'
}: ApplicationSubmittedModalProps) {
  if (!application) return null;

  const job = application.jobId || {};
  const companyName = job.companyId?.name || job.companyName || '';
  const location =
    job.location ||
    [job.city, job.province].filter(Boolean).join(', ') ||
    job.workLocation ||
    '';
  const employmentType = job.employmentType || job.type || job.jobType || '';
  const resumeUrl = docViewUrl(application.resumeId);
  const pdsUrl =
    docViewUrl(application.pdsId) ||
    (user?.pdsFile ? getUploadUrl(user.pdsFile) : null);
  const submittedDate = application.createdAt
    ? new Date(application.createdAt).toLocaleDateString(undefined, {
        dateStyle: 'medium'
      })
    : '—';
  const applicationRef = application._id
    ? String(application._id).slice(-8).toUpperCase()
    : null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        size="full"
        className="z-[80] !fixed !inset-0 !left-0 !top-0 !h-[100dvh] !max-h-[100dvh] !w-screen !max-w-none !translate-x-0 !translate-y-0 !rounded-none border-0 shadow-none data-[state=closed]:zoom-out-100 data-[state=open]:zoom-in-100 [&>button]:hidden">
        <div className="relative shrink-0 overflow-hidden border-b px-6 py-5 md:px-10 lg:py-6">
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-emerald-50/80 via-background to-sky-50/60" />
          <div className="pointer-events-none absolute -right-8 top-0 h-32 w-32 rounded-full bg-emerald-200/30 blur-3xl" />
          <DialogHeader className="relative space-y-0 text-left">
            <div className="flex items-start justify-between gap-4">
              <div className="flex min-w-0 items-start gap-4">
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-500 to-primary text-white shadow-md">
                  <CheckCircle className="h-6 w-6" />
                </span>
                <div className="min-w-0 space-y-1.5">
                  <DialogTitle className="text-xl font-bold tracking-tight text-primary md:text-2xl">
                    Application Submitted
                  </DialogTitle>
                  <DialogDescription className="text-sm text-muted-foreground md:text-base">
                    Your application is in the queue. Track progress and next
                    steps below.
                  </DialogDescription>
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <StatusBadge status={application.status || 'applied'} />
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-background/80 px-3 py-1 text-xs font-medium text-muted-foreground ring-1 ring-border/60">
                      <Calendar className="h-3.5 w-3.5" />
                      {submittedDate}
                    </span>
                    {applicationRef && (
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-background/80 px-3 py-1 text-xs font-medium text-muted-foreground ring-1 ring-border/60">
                        Ref #{applicationRef}
                      </span>
                    )}
                  </div>
                </div>
              </div>
              <Button
                variant="ghost"
                size="icon"
                className="h-9 w-9 shrink-0 rounded-full bg-background/70"
                onClick={() => onOpenChange(false)}
                aria-label="Close">
                <X className="h-4 w-4" />
              </Button>
            </div>
          </DialogHeader>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto bg-muted/10">
          <div className="border-b bg-gradient-to-r from-primary to-[hsl(192_72%_22%)] px-6 py-6 text-primary-foreground md:px-10 lg:py-8">
            <div className="mx-auto flex max-w-[1600px] flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
              <div className="min-w-0 flex-1">
                <p className="text-xs font-semibold uppercase tracking-wider text-primary-foreground/70">
                  Applied for
                </p>
                <h2 className="mt-1 text-2xl font-bold leading-tight md:text-3xl lg:text-4xl">
                  {job.title || '—'}
                </h2>
                <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-primary-foreground/85">
                  {companyName && (
                    <span className="inline-flex items-center gap-1.5">
                      <Building2 className="h-4 w-4 shrink-0" />
                      {companyName}
                    </span>
                  )}
                  {location && (
                    <span className="inline-flex items-center gap-1.5">
                      <MapPin className="h-4 w-4 shrink-0" />
                      {location}
                    </span>
                  )}
                  {employmentType && (
                    <span className="inline-flex items-center gap-1.5">
                      <Briefcase className="h-4 w-4 shrink-0" />
                      {employmentType}
                    </span>
                  )}
                </div>
              </div>
              <div className="flex shrink-0 items-center gap-2 rounded-xl bg-white/10 px-4 py-3 text-sm backdrop-blur-sm">
                <Clock className="h-4 w-4" />
                <span>Typical review: 3–7 business days</span>
              </div>
            </div>
          </div>

          <div className="mx-auto grid max-w-[1600px] lg:min-h-[calc(100dvh-22rem)] lg:grid-cols-3 lg:divide-x lg:divide-border/60">
            <section className="space-y-6 p-6 md:p-8 lg:p-10">
              <div>
                <h3 className="mb-4 text-sm font-semibold uppercase tracking-wide text-muted-foreground">
                  Submitted documents
                </h3>
                <div className="space-y-3">
                  <DocumentRow
                    label="Resume"
                    icon={FileText}
                    href={resumeUrl}
                    emptyLabel="No resume attached"
                  />
                  <DocumentRow
                    label="Personal Data Sheet (PDS)"
                    icon={File}
                    href={pdsUrl}
                    emptyLabel="No PDS uploaded"
                  />
                </div>
              </div>
            </section>

            <section className="space-y-6 border-t border-border/60 p-6 md:p-8 lg:border-t-0 lg:p-10">
              <div>
                <h3 className="mb-4 text-sm font-semibold uppercase tracking-wide text-muted-foreground">
                  What happens next
                </h3>
                <div className="space-y-3">
                  {NEXT_STEPS.map(({ icon: Icon, title, description }) => (
                    <div
                      key={title}
                      className="flex gap-3 rounded-xl border border-border/50 bg-card p-4 shadow-sm">
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                        <Icon className="h-4 w-4" />
                      </span>
                      <div>
                        <p className="text-sm font-semibold text-foreground">
                          {title}
                        </p>
                        <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                          {description}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </section>

            <section className="flex flex-col border-t border-border/60 bg-card p-6 md:p-8 lg:border-t-0 lg:p-10">
              <div className="mb-6">
                <h3 className="text-base font-semibold text-foreground">
                  Application progress
                </h3>
                <p className="mt-1 text-sm text-muted-foreground">
                  Your current position in the hiring pipeline.
                </p>
              </div>
              <ApplicationProgress status={application.status || 'applied'} />
            </section>
          </div>
        </div>

        <div className="flex shrink-0 flex-col gap-3 border-t bg-card px-6 py-4 sm:flex-row sm:items-center sm:justify-between md:px-10 lg:py-5">
          <p className="text-sm text-muted-foreground">
            You can close this and check anytime under{' '}
            <span className="font-medium text-foreground">My Applications</span>
            .
          </p>
          <div className="flex flex-col gap-2 sm:flex-row sm:shrink-0">
            <Button
              asChild
              variant="outline"
              className="bg-background"
              onClick={() => onOpenChange(false)}>
              <Link href={dashboardHref}>
                <User className="mr-2 h-4 w-4" />
                Dashboard
              </Link>
            </Button>
            <Button
              asChild
              className="bg-gradient-to-r from-primary to-[hsl(192_72%_22%)] hover:from-primary/90 hover:to-primary"
              onClick={() => onOpenChange(false)}>
              <Link href={jobsHref}>
                <ArrowLeft className="mr-2 h-4 w-4" />
                Back to Jobs
              </Link>
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
