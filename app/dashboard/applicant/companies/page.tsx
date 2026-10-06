'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ModernCompaniesPage } from '@/components/modern-companies-page';
import {
  DashboardShell,
  DashboardPageHeader
} from '@/components/dashboard-shell';
import { authAPI } from '@/lib/api-service';

export default function ApplicantCompaniesPage() {
  const router = useRouter();
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (!authAPI.isAuthenticated()) {
      router.replace('/login?redirect=/dashboard/applicant/companies');
      return;
    }
    const user = authAPI.getCurrentUser();
    if (user?.role !== 'applicant') {
      router.replace('/login');
      return;
    }
    setReady(true);
  }, [router]);

  if (!ready) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
      </div>
    );
  }

  return (
    <DashboardShell>
      <DashboardPageHeader
        title="Companies"
        description="Explore employers hiring in your area."
      />
      <ModernCompaniesPage
        variant="dashboard"
        basePath="/dashboard/applicant/companies"
        jobsBasePath="/dashboard/applicant/jobs"
      />
    </DashboardShell>
  );
}
