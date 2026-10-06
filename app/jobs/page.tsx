'use client';

import { Suspense } from 'react';
import { MainHeader } from '@/components/main-header';
import { ModernFooter } from '@/components/modern-footer';
import { ModernJobsPage } from '@/components/modern-jobs-page';
import { RolePublicGuard } from '@/components/role-public-guard';

function JobsPageContent() {
  return (
    <RolePublicGuard>
      <div className="flex min-h-screen flex-col page-shell">
        <MainHeader />
        <main className="flex-1">
          <ModernJobsPage />
        </main>
        <ModernFooter />
      </div>
    </RolePublicGuard>
  );
}

export default function JobsPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen flex-col page-shell">
          <MainHeader />
          <main className="flex flex-1 items-center justify-center">
            <div className="text-center">
              <div className="mx-auto mb-4 h-8 w-8 animate-spin rounded-full border-b-2 border-primary"></div>
              <p className="text-muted-foreground">Loading jobs...</p>
            </div>
          </main>
          <ModernFooter />
        </div>
      }>
      <JobsPageContent />
    </Suspense>
  );
}
