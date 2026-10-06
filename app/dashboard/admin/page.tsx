'use client';

import dynamic from 'next/dynamic';
import {
  BarChart,
  Briefcase,
  FileUp,
  Users,
  Activity,
  Loader2
} from 'lucide-react';
import { ChartsSkeleton } from '@/components/admin-dashboard-charts';
import { useEffect, useMemo, useState } from 'react';
import { authAPI } from '@/lib/api-service';
import { useAdminHome } from '@/lib/hooks/use-admin-queries';
import {
  DashboardShell,
  DashboardPageHeader,
  DashboardStatCard
} from '@/components/dashboard-shell';

const AdminDashboardCharts = dynamic(
  () =>
    import('@/components/admin-dashboard-charts').then(
      mod => mod.AdminDashboardCharts
    ),
  { ssr: false, loading: () => <ChartsSkeleton /> }
);

export default function AdminDashboard() {
  const [user, setUser] = useState<any>(null);
  const { data: home, isLoading: loading } = useAdminHome();

  useEffect(() => {
    setUser(authAPI.getCurrentUser());
  }, []);

  const stats = useMemo(
    () => ({
      activeJobs: home?.summary?.activeJobs || 0,
      totalApplicants: home?.summary?.totalApplicants || 0,
      documentsProcessed: home?.summary?.totalDocuments || 0,
      successfulMatches: home?.summary?.successfulMatches || 0,
      successRate: home?.summary?.successRate || 0
    }),
    [home]
  );

  const chartData = home?.charts || null;
  const displayName = user?.firstName
    ? `${user.firstName}${user.lastName ? ` ${user.lastName}` : ''}`
    : 'Admin';

  if (loading) {
    return (
      <DashboardShell>
        <div className="flex min-h-[40vh] items-center justify-center">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      </DashboardShell>
    );
  }

  return (
    <DashboardShell>
      <DashboardPageHeader
        title="Dashboard"
        description={`Welcome back, ${displayName}. Overview of jobs, applicants, and system activity.`}
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <DashboardStatCard
          label="Active jobs"
          value={stats.activeJobs}
          icon={Briefcase}
          hint="Open positions"
        />
        <DashboardStatCard
          label="Applicants"
          value={stats.totalApplicants}
          icon={Users}
          hint="Registered users"
        />
        <DashboardStatCard
          label="Documents"
          value={stats.documentsProcessed}
          icon={FileUp}
          hint="PDS and resumes"
        />
        <DashboardStatCard
          label="Success rate"
          value={`${stats.successRate}%`}
          icon={BarChart}
          hint={`${stats.successfulMatches} matches`}
        />
      </div>

      <div className="dashboard-surface p-5 md:p-6">
        <div className="mb-4 flex items-center gap-2">
          <Activity className="h-5 w-5 text-primary" />
          <div>
            <h2 className="font-display text-lg font-semibold">Analytics</h2>
            <p className="text-sm text-muted-foreground">
              Key metrics and trends for the job application system
            </p>
          </div>
        </div>
        <AdminDashboardCharts chartData={chartData} />
      </div>
    </DashboardShell>
  );
}
