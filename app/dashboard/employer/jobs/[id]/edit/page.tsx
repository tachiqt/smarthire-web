'use client';

export const dynamic = 'force-dynamic';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft, Briefcase, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { JobPostingForm } from '@/components/job-posting-form';
import { authAPI, companyAPI, jobAPI } from '@/lib/api-service';
import { useToast } from '@/components/ui/use-toast';
import {
  DashboardShell,
  DashboardPageHeader
} from '@/components/dashboard-shell';

export default function EmployerEditJobPage() {
  const params = useParams();
  const router = useRouter();
  const { toast } = useToast();
  const jobId = params.id as string;

  const [job, setJob] = useState<Record<string, unknown> | null>(null);
  const [companyId, setCompanyId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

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

        const [jobData, company] = await Promise.all([
          jobAPI.getJobById(jobId),
          companyAPI.getMyCompany()
        ]);

        const jobCompanyId =
          typeof jobData.companyId === 'object'
            ? jobData.companyId?._id
            : jobData.companyId;

        if (!jobCompanyId || jobCompanyId !== company._id) {
          toast({
            title: 'Access denied',
            description: 'You can only edit jobs for your company.',
            variant: 'destructive'
          });
          router.replace('/dashboard/employer/jobs');
          return;
        }

        setCompanyId(company._id);
        setJob(jobData);
      } catch (err: any) {
        toast({
          title: 'Failed to load job',
          description:
            err?.response?.data?.message ||
            err?.message ||
            'Job not found or unavailable',
          variant: 'destructive'
        });
        router.replace('/dashboard/employer/jobs');
      } finally {
        setLoading(false);
      }
    };

    if (jobId) {
      init();
    }
  }, [jobId, router, toast]);

  const handleJobUpdate = async (jobData: Record<string, unknown>) => {
    await jobAPI.updateJob(jobId, jobData);
    toast({
      title: 'Job updated',
      description: 'Your changes have been saved.'
    });
    router.push('/dashboard/employer/jobs');
  };

  if (loading) {
    return (
      <DashboardShell>
        <div className="flex min-h-[40vh] items-center justify-center gap-2 text-muted-foreground">
          <Loader2 className="h-5 w-5 animate-spin" />
          Loading job…
        </div>
      </DashboardShell>
    );
  }

  if (!job || !companyId) {
    return (
      <DashboardShell>
        <div className="flex min-h-[40vh] flex-col items-center justify-center gap-4">
          <p className="text-lg font-semibold">Job not found</p>
          <Button asChild>
            <Link href="/dashboard/employer/jobs">
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back to My jobs
            </Link>
          </Button>
        </div>
      </DashboardShell>
    );
  }

  return (
    <DashboardShell>
      <div className="mb-2 flex items-center gap-2">
        <Button variant="ghost" size="icon" asChild>
          <Link href="/dashboard/employer/jobs">
            <ArrowLeft className="h-4 w-4" />
          </Link>
        </Button>
        <DashboardPageHeader
          title="Edit job"
          description={`Update details for ${String(job.title || 'this posting')}`}
        />
      </div>

      <div className="dashboard-surface p-5 md:p-8">
        <div className="mb-6">
          <h2 className="flex items-center gap-2 text-lg font-semibold text-foreground">
            <Briefcase className="h-5 w-5 text-primary" />
            Job details
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Changes are saved when you submit the form below.
          </p>
        </div>
        <JobPostingForm
          mode="employer"
          fixedCompanyId={companyId}
          initialData={job}
          onSubmit={handleJobUpdate}
          isEditing
        />
      </div>
    </DashboardShell>
  );
}
