'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { JobPostingForm } from '@/components/job-posting-form';
import { Briefcase, Loader2 } from 'lucide-react';
import { authAPI, companyAPI } from '@/lib/api-service';
import {
  DashboardShell,
  DashboardPageHeader
} from '@/components/dashboard-shell';

export default function CreateJobPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [companyId, setCompanyId] = useState<string | null>(null);
  const [companyName, setCompanyName] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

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

        const company = await companyAPI.getMyCompany();
        setCompanyId(company._id);
        setCompanyName(company.name);
      } catch (err: any) {
        setError(
          err?.response?.data?.message ||
            err?.message ||
            'No company is linked to your employer account'
        );
      } finally {
        setLoading(false);
      }
    };
    init();
  }, [router]);

  if (loading) {
    return (
      <DashboardShell>
        <div className="flex min-h-[40vh] items-center justify-center gap-2 text-muted-foreground">
          <Loader2 className="h-5 w-5 animate-spin" />
          Loading…
        </div>
      </DashboardShell>
    );
  }

  return (
    <DashboardShell>
      <DashboardPageHeader
        title="Create Job Posting"
        description={
          companyName
            ? `Posting for ${companyName}`
            : 'Fill out the details to publish a new opening'
        }
      />

      {error || !companyId ? (
        <div className="dashboard-surface border-destructive/30 bg-destructive/5 px-5 py-8 text-sm text-destructive">
          {error ||
            'Your account is not linked to a company. Ask an admin to set company.adminId to your user.'}
        </div>
      ) : (
        <div className="dashboard-surface p-5 md:p-8">
          <div className="mb-6">
            <h2 className="flex items-center gap-2 text-lg font-semibold text-foreground">
              <Briefcase className="h-5 w-5 text-primary" />
              Job details
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Company is locked to your employer account. Required fields are
              marked with *.
            </p>
          </div>
          <JobPostingForm mode="employer" fixedCompanyId={companyId} />
        </div>
      )}
    </DashboardShell>
  );
}
