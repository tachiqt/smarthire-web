'use client';

import { Suspense, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ModernJobsPage } from '@/components/modern-jobs-page';
import {
  DashboardShell,
  DashboardPageHeader
} from '@/components/dashboard-shell';
import { authAPI } from '@/lib/api-service';

function JobsBrowseContent() {
  return (
    <ModernJobsPage
      variant="dashboard"
      basePath="/dashboard/applicant/jobs"
    />
  );
}

export default function ApplicantJobsPage() {
  const router = useRouter();
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (!authAPI.isAuthenticated()) {
      router.replace('/login?redirect=/dashboard/applicant/jobs');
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
        title="Browse Jobs"
        description="Find openings that match your skills and experience."
      />
      <Suspense
        fallback={
          <div className="flex min-h-[40vh] items-center justify-center">
            <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
          </div>
        }>
        <JobsBrowseContent />
      </Suspense>
    </DashboardShell>
  );
}
