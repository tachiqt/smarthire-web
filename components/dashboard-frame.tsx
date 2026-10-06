'use client';

import { useState } from 'react';
import { DashboardHeader } from '@/components/dashboard-header';
import { SharedSidebar } from '@/components/shared-sidebar';
import { WelcomeModal } from '@/components/welcome-modal';

type DashboardRole = 'admin' | 'applicant' | 'employer';

export function DashboardFrame({
  role,
  children
}: {
  role: DashboardRole;
  children: React.ReactNode;
}) {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className="flex h-dvh max-w-[100vw] flex-col overflow-hidden page-shell">
      <DashboardHeader
        role={role}
        onMenuClick={() => setMobileOpen(open => !open)}
      />
      <div className="flex min-h-0 min-w-0 flex-1 items-stretch overflow-hidden">
        <SharedSidebar
          role={role}
          mobileOpen={mobileOpen}
          onMobileOpenChange={setMobileOpen}
        />
        <main className="relative z-10 min-w-0 flex-1 overflow-x-hidden overflow-y-auto">
          {children}
        </main>
      </div>
      {role === 'applicant' ? <WelcomeModal /> : null}
    </div>
  );
}
