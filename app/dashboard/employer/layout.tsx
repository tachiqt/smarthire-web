import type React from 'react';
import { DashboardRoleGuard } from '@/components/dashboard-role-guard';
import { DashboardFrame } from '@/components/dashboard-frame';

export default function EmployerDashboardLayout({
  children
}: {
  children: React.ReactNode;
}) {
  return (
    <DashboardRoleGuard role="employer">
      <DashboardFrame role="employer">{children}</DashboardFrame>
    </DashboardRoleGuard>
  );
}
