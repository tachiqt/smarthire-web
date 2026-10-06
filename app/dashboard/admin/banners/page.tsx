'use client';

import dynamic from 'next/dynamic';
import { ImageIcon, CheckCircle, Target, TrendingUp, Loader2 } from 'lucide-react';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Skeleton } from '@/components/ui/skeleton';
import {
  DashboardShell,
  DashboardPageHeader,
  DashboardStatCard
} from '@/components/dashboard-shell';
import {
  BannerAdminProvider,
  useBannerAdmin
} from '@/components/admin/banners/banner-admin-provider';
const BannerManageTab = dynamic(
  () => import('@/components/admin/banners/banner-manage-tab'),
  {
    loading: () => <TabSkeleton />,
    ssr: false
  }
);

const BannerCreateTab = dynamic(
  () => import('@/components/admin/banners/banner-create-tab'),
  {
    loading: () => <TabSkeleton />,
    ssr: false
  }
);

const BannerModals = dynamic(
  () => import('@/components/admin/banners/banner-modals'),
  { ssr: false }
);

function TabSkeleton() {
  return (
    <div className="space-y-4 p-4">
      <Skeleton className="h-10 w-full" />
      <Skeleton className="h-64 w-full" />
    </div>
  );
}

function BannerManagementContent() {
  const { banners, loading, activeTab, setActiveTab, calculateCTR: calcCTR } =
    useBannerAdmin();

  if (loading) {
    return (
      <DashboardShell>
        <div className="flex min-h-[40vh] items-center justify-center">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      </DashboardShell>
    );
  }

  const totalClicks = banners.reduce((sum, b) => sum + b.clicks, 0);
  const totalImpressions = banners.reduce((sum, b) => sum + b.impressions, 0);

  return (
    <DashboardShell>
      <DashboardPageHeader
        title="Banners"
        description="Manage and oversee all promotional banners"
      />

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
        <DashboardStatCard label="Total Banners" value={banners.length} icon={ImageIcon} />
        <DashboardStatCard label="Active Banners" value={banners.filter(b => b.status === 'active').length} icon={CheckCircle} />
        <DashboardStatCard label="Total Clicks" value={totalClicks} icon={Target} />
        <DashboardStatCard label="Avg CTR" value={`${calcCTR(totalClicks, totalImpressions)}%`} icon={TrendingUp} />
      </div>

      <div className="dashboard-surface p-4 md:p-6">
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="mb-6 inline-flex h-10 rounded-lg bg-muted/60 p-1">
            <TabsTrigger
              value="manage"
              className="rounded-md px-4 data-[state=active]:bg-background data-[state=active]:text-foreground data-[state=active]:shadow-sm">
              Manage
            </TabsTrigger>
            <TabsTrigger
              value="create"
              className="rounded-md px-4 data-[state=active]:bg-background data-[state=active]:text-foreground data-[state=active]:shadow-sm">
              Create
            </TabsTrigger>
          </TabsList>

          {activeTab === 'manage' && <BannerManageTab />}
          {activeTab === 'create' && <BannerCreateTab />}
        </Tabs>
      </div>

      <BannerModals />
    </DashboardShell>
  );
}

export default function BannerManagementPage() {
  return (
    <BannerAdminProvider>
      <BannerManagementContent />
    </BannerAdminProvider>
  );
}
