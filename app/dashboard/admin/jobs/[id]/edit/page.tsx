'use client';

// Force dynamic rendering - skip static generation
export const dynamic = 'force-dynamic';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';

import { ArrowLeft, Loader2 } from 'lucide-react';
import Link from 'next/link';
import { jobAPI, authAPI } from '@/lib/api-service';
import { getDashboardPath } from '@/lib/auth-routing';
import { useToast } from '@/components/ui/use-toast';
import { JobPostingForm } from '@/components/job-posting-form';
import {
  DashboardShell,
  DashboardPageHeader
} from '@/components/dashboard-shell';

export default function EditJobPage() {
  const params = useParams();
  const router = useRouter();
  const { toast } = useToast();
  const [job, setJob] = useState(null);
  const [loading, setLoading] = useState(true);

  const jobId = params.id as string;

  useEffect(() => {
    const checkAuth = () => {
      if (!authAPI.isAuthenticated()) {
        router.push('/login');
        return;
      }

      const user = authAPI.getCurrentUser();
      if (user && user.role !== 'admin') {
        toast({
          title: 'Access Denied',
          description: 'You do not have permission to access this page',
          variant: 'destructive'
        });
        router.push(getDashboardPath(user.role));
        return;
      }
    };

    checkAuth();
  }, [router, toast]);

  useEffect(() => {
    const loadJob = async () => {
      try {
        setLoading(true);
        const response = await jobAPI.getJobById(jobId);

        console.log({ response });
        setJob(response);
      } catch (error) {
        console.error('Error loading job:', error);
        toast({
          title: 'Error',
          description: 'Failed to load job details',
          variant: 'destructive'
        });
        router.push('/dashboard/admin/jobs');
      } finally {
        setLoading(false);
      }
    };

    if (jobId) {
      loadJob();
    }
  }, [jobId, router, toast]);

  const handleJobUpdate = async (jobData: any) => {
    try {
      await jobAPI.updateJob(jobId, jobData);
      toast({
        title: 'Success',
        description: 'Job updated successfully'
      });
      router.push(`/dashboard/admin/jobs/${jobId}`);
    } catch (error) {
      console.error('Error updating job:', error);
      toast({
        title: 'Error',
        description: 'Failed to update job',
        variant: 'destructive'
      });
    }
  };

  if (loading) {
    return (
      <DashboardShell>
        <div className="flex min-h-[40vh] items-center justify-center">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      </DashboardShell>
    );
  }

  if (!job) {
    return (
      <DashboardShell>
        <div className="flex min-h-[40vh] flex-col items-center justify-center gap-4">
          <p className="text-lg font-semibold">Job not found</p>
          <Button asChild>
            <Link href="/dashboard/admin/jobs">
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back to Jobs
            </Link>
          </Button>
        </div>
      </DashboardShell>
    );
  }

  return (
    <DashboardShell>
      <div className="flex items-center gap-2">
        <Button variant="ghost" size="icon" asChild>
          <Link href={`/dashboard/admin/jobs/${jobId}`}>
            <ArrowLeft className="h-4 w-4" />
          </Link>
        </Button>
        <DashboardPageHeader
          title="Edit Job"
          description={`Editing: ${job.title}`}
        />
      </div>
      <div className="dashboard-surface p-4 md:p-5">
        <p className="text-sm text-muted-foreground mb-4">
          Update the job posting details. All changes will be saved when you
          submit the form.
        </p>
        <JobPostingForm
          initialData={job}
          onSubmit={handleJobUpdate}
          isEditing={true}
        />
      </div>
    </DashboardShell>
  );
}
