import type React from 'react';
import { DashboardRoleGuard } from '@/components/dashboard-role-guard';
import { DashboardFrame } from '@/components/dashboard-frame';

export default function ApplicantDashboardLayout({
  children
}: {
  children: React.ReactNode;
}) {
  return (
    <DashboardRoleGuard role="applicant">
      <DashboardFrame role="applicant">{children}</DashboardFrame>
    </DashboardRoleGuard>
  );
}
