import type React from 'react';
import { DashboardRoleGuard } from '@/components/dashboard-role-guard';
import { DashboardFrame } from '@/components/dashboard-frame';

export default function AdminDashboardLayout({
  children
}: {
  children: React.ReactNode;
}) {
  return (
    <DashboardRoleGuard role="admin">
      <DashboardFrame role="admin">{children}</DashboardFrame>
    </DashboardRoleGuard>
  );
}
