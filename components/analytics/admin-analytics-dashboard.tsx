'use client';

import { useEffect, useMemo, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Users,
  Briefcase,
  FileText,
  Building,
  AlertCircle,
  RefreshCw,
  Download,
  Loader2,
  TrendingUp
} from 'lucide-react';
import { useAnalyticsBreakdown } from '@/lib/hooks/use-admin-queries';
import { analyticsAPI } from '@/lib/api-service';
import { buildLocalAnalyticsInsights } from '@/lib/analytics-insights';
import { downloadSmartHireHubAnalyticsReport } from '@/lib/analytics-export';
import { toast } from 'sonner';
import {
  DashboardShell,
  DashboardPageHeader,
  DashboardStatCard
} from '@/components/dashboard-shell';
import { AnalyticsVisualCard } from '@/components/analytics/analytics-visual-card';
import {
  AnalyticsLineChart,
  AnalyticsPieChart,
  AnalyticsTopJobsBarChart,
  LINE_COLORS,
  toPieData
} from '@/components/analytics/analytics-charts';
import { cn } from '@/lib/utils';

type Breakdown = NonNullable<ReturnType<typeof useAnalyticsBreakdown>['data']>;

export function AdminAnalyticsDashboard() {
  const { data: breakdown, isLoading, refetch, isFetching, isError, error } =
    useAnalyticsBreakdown();
  const [exporting, setExporting] = useState(false);
  const [insights, setInsights] = useState<Record<string, string>>({});
  const [insightSource, setInsightSource] = useState<'openai' | 'rules'>('rules');
  const [insightsLoading, setInsightsLoading] = useState(false);

  const localInsights = useMemo(
    () => (breakdown ? buildLocalAnalyticsInsights(breakdown as Breakdown) : {}),
    [breakdown]
  );

  useEffect(() => {
    if (!breakdown) return;

    const local = buildLocalAnalyticsInsights(breakdown as Breakdown);
    setInsights(local);
    let cancelled = false;

    const claimsMissingData = (text?: string) =>
      !!text &&
      /not included|not provided|does not specify|not detailed|not available|dataset does not|information is not|does not provide|are not detailed|is not provided/i.test(
        text
      );

    async function loadAiInsights() {
      setInsightsLoading(true);
      try {
        const result = await analyticsAPI.getInsights(breakdown);
        if (!cancelled && result?.insights) {
          const merged = { ...local };
          for (const [key, value] of Object.entries(result.insights)) {
            if (typeof value !== 'string' || !value.trim()) continue;
            if (claimsMissingData(value) && local[key as keyof typeof local]) {
              merged[key as keyof typeof merged] =
                local[key as keyof typeof local];
            } else {
              merged[key as keyof typeof merged] = value;
            }
          }
          setInsights(merged);
          if (result.source === 'openai') setInsightSource('openai');
        }
      } catch {
        /* keep local insights */
      } finally {
        if (!cancelled) setInsightsLoading(false);
      }
    }

    loadAiInsights();
    return () => {
      cancelled = true;
    };
  }, [breakdown]);

  const handleExport = async () => {
    if (!breakdown || exporting) {
      if (!breakdown) toast.error('No data to export');
      return;
    }

    setExporting(true);
    try {
      downloadSmartHireHubAnalyticsReport(
        breakdown as Breakdown,
        insights,
        insightSource
      );
      toast.success('SmartHire Hub analytics report exported');
    } catch {
      toast.error('Failed to export analytics report');
    } finally {
      await new Promise(resolve => setTimeout(resolve, 300));
      setExporting(false);
    }
  };

  if (isLoading) {
    return (
      <DashboardShell>
        <div className="flex min-h-[40vh] items-center justify-center">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      </DashboardShell>
    );
  }

  if (isError || !breakdown) {
    return (
      <DashboardShell>
        <div className="flex min-h-[40vh] items-center justify-center">
          <div className="text-center">
            <AlertCircle className="mx-auto mb-4 h-12 w-12 text-muted-foreground" />
            <h3 className="mb-2 text-lg font-semibold">
              {isError ? 'Failed to load analytics' : 'No data available'}
            </h3>
            <p className="mb-4 text-muted-foreground">
              {isError
                ? (error as Error)?.message ||
                  'Unable to load analytics data. Check your session and try again.'
                : 'Unable to load analytics data'}
            </p>
            <Button variant="outline" size="sm" onClick={() => refetch()}>
              <RefreshCw className="mr-2 h-4 w-4" />
              Retry
            </Button>
          </div>
        </div>
      </DashboardShell>
    );
  }

  const statusPie = toPieData(
    breakdown.applicationStats.byStatus,
    'status',
    'count'
  );
  const categoryPie = toPieData(
    breakdown.jobStats.byCategory,
    'category',
    'count'
  );
  const locationPie = toPieData(
    breakdown.jobStats.byLocation,
    'location',
    'count'
  );
  const employmentPie = toPieData(
    breakdown.jobStats.byEmploymentType,
    'type',
    'count'
  );
  const salaryPie = toPieData(
    breakdown.jobStats.bySalaryRange,
    'range',
    'count'
  );
  const educationPie = toPieData(
    breakdown.reports?.byEducation || [],
    'level',
    'count'
  );
  const experiencePie = toPieData(
    breakdown.reports?.byExperience || [],
    'range',
    'count'
  );
  const topJobsSource =
    breakdown.reports?.applicationsPerJob?.length > 0
      ? breakdown.reports.applicationsPerJob
      : breakdown.applicationStats.byJob.map(job => ({
          jobTitle: job.jobTitle,
          company: job.company,
          applications: job.count
        }));

  const topJobsBar = [...topJobsSource]
    .sort((a, b) => (b.applications || 0) - (a.applications || 0))
    .slice(0, 10)
    .map(job => {
      const title = job.jobTitle || 'Unknown job';
      return {
        name: title.length > 22 ? `${title.slice(0, 22)}…` : title,
        fullTitle: title,
        value: job.applications ?? job.count ?? 0
      };
    });

  const appsTotal = breakdown.overview?.totalApplications ?? 0;
  const jobsTotal = breakdown.overview?.totalJobs ?? 0;
  const applicantsTotal = breakdown.overview?.totalApplicants ?? 0;
  const trendEmpty = (kind: 'applications' | 'jobs' | 'applicants') => {
    const has =
      kind === 'applications'
        ? appsTotal > 0
        : kind === 'jobs'
          ? jobsTotal > 0
          : applicantsTotal > 0;
    if (!has) return undefined;
    return 'Trend data could not be aggregated for this period. Totals exist — try refreshing after a redeploy.';
  };

  return (
    <DashboardShell>
      <DashboardPageHeader
        title="Analytics"
        description="Full recruitment intelligence — all metrics, trends, and AI insights in one view"
      />

      <div className="mb-2 flex flex-wrap items-center justify-between gap-3">
        <Badge variant="secondary" className="gap-1.5">
          <TrendingUp className="h-3.5 w-3.5" />
          Unified dashboard
        </Badge>
        <div className="flex flex-wrap gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => refetch()}
            disabled={isFetching}>
            <RefreshCw
              className={cn('mr-2 h-4 w-4', isFetching && 'animate-spin')}
            />
            Refresh
          </Button>
          <Button size="sm" onClick={handleExport} disabled={exporting}>
            {exporting ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              <Download className="mr-2 h-4 w-4" />
            )}
            Export
          </Button>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <DashboardStatCard
          label="Total Jobs"
          value={breakdown.overview.totalJobs}
          icon={Briefcase}
          hint={`${breakdown.overview.activeJobs} active`}
        />
        <DashboardStatCard
          label="Total Applicants"
          value={breakdown.overview.totalApplicants}
          icon={Users}
          hint={`${breakdown.overview.newApplicantsThisMonth || 0} new this month`}
        />
        <DashboardStatCard
          label="Total Applications"
          value={breakdown.overview.totalApplications}
          icon={FileText}
          hint={`${breakdown.overview.pendingApplications} pending`}
        />
        <DashboardStatCard
          label="Companies"
          value={breakdown.overview.totalCompanies}
          icon={Building}
        />
      </div>

      <section className="dashboard-surface mt-6 space-y-6 p-4 md:p-6">
        <div>
          <h2 className="text-lg font-semibold">Executive summary</h2>
          <p className="text-sm text-muted-foreground">
            High-level platform health at a glance
          </p>
        </div>
        <AnalyticsVisualCard
          title="Platform overview"
          description="Jobs, applicants, applications, and pipeline conversion"
          insight={insights.overview || localInsights.overview}
          insightLoading={insightsLoading && !insights.overview}
          insightSource={insightSource}
          className="max-w-none">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { label: 'Active jobs', value: breakdown.overview.activeJobs },
              { label: 'Inactive jobs', value: breakdown.overview.inactiveJobs },
              {
                label: 'Pending applications',
                value: breakdown.overview.pendingApplications
              },
              {
                label: 'Hired / offered',
                value: breakdown.overview.approvedApplications
              },
              {
                label: 'Rejected',
                value: breakdown.overview.rejectedApplications
              },
              {
                label: 'New applicants (month)',
                value: breakdown.overview.newApplicantsThisMonth || 0
              }
            ].map(item => (
              <div
                key={item.label}
                className="rounded-xl border border-border bg-muted/20 p-4">
                <p className="text-xs text-muted-foreground">{item.label}</p>
                <p className="mt-1 text-2xl font-semibold">{item.value}</p>
              </div>
            ))}
          </div>
        </AnalyticsVisualCard>
      </section>

      <section className="dashboard-surface mt-6 space-y-6 p-4 md:p-6">
        <div>
          <h2 className="text-lg font-semibold">Applications</h2>
          <p className="text-sm text-muted-foreground">
            Pipeline distribution, volume trends, and top-performing roles
          </p>
        </div>
        <div className="grid gap-6 lg:grid-cols-2">
          <AnalyticsVisualCard
            title="Application status distribution"
            description="Share of applications by hiring stage"
            insight={insights.applicationStatus}
            insightLoading={insightsLoading}
            insightSource={insightSource}>
            <AnalyticsPieChart data={statusPie} />
          </AnalyticsVisualCard>

          <AnalyticsVisualCard
            title="Applications over time"
            description="Monthly application volume trend"
            insight={insights.applicationsTrend}
            insightLoading={insightsLoading}
            insightSource={insightSource}>
            <AnalyticsLineChart
              data={breakdown.applicationStats.byMonth}
              emptyMessage={
                trendEmpty('applications') ||
                'No trend data for this period yet.'
              }
            />
          </AnalyticsVisualCard>

          <AnalyticsVisualCard
            title="Top 10 job postings by applications"
            description="Most in-demand roles ranked by application volume"
            insight={insights.topJobs}
            insightLoading={insightsLoading}
            insightSource={insightSource}
            className="lg:col-span-2">
            <AnalyticsTopJobsBarChart data={topJobsBar} />
          </AnalyticsVisualCard>
        </div>
      </section>

      <section className="dashboard-surface mt-6 space-y-6 p-4 md:p-6">
        <div>
          <h2 className="text-lg font-semibold">Job marketplace</h2>
          <p className="text-sm text-muted-foreground">
            How employer demand is distributed across categories and attributes
          </p>
        </div>
        <div className="grid gap-6 md:grid-cols-2">
          <AnalyticsVisualCard
            title="Jobs by category"
            insight={insights.jobCategory}
            insightLoading={insightsLoading}
            insightSource={insightSource}>
            <AnalyticsPieChart data={categoryPie} />
          </AnalyticsVisualCard>
          <AnalyticsVisualCard
            title="Jobs by location"
            insight={insights.jobLocation}
            insightLoading={insightsLoading}
            insightSource={insightSource}>
            <AnalyticsPieChart data={locationPie} />
          </AnalyticsVisualCard>
          <AnalyticsVisualCard
            title="Employment types"
            insight={insights.employmentType}
            insightLoading={insightsLoading}
            insightSource={insightSource}>
            <AnalyticsPieChart data={employmentPie} />
          </AnalyticsVisualCard>
          <AnalyticsVisualCard
            title="Salary ranges"
            insight={insights.salaryRange}
            insightLoading={insightsLoading}
            insightSource={insightSource}>
            <AnalyticsPieChart data={salaryPie} />
          </AnalyticsVisualCard>
        </div>
      </section>

      <section className="dashboard-surface mt-6 space-y-6 p-4 md:p-6">
        <div>
          <h2 className="text-lg font-semibold">Growth trends</h2>
          <p className="text-sm text-muted-foreground">
            Six-month trends for supply and demand
          </p>
        </div>
        <div className="grid gap-6 lg:grid-cols-3">
          <AnalyticsVisualCard
            title="Job postings"
            insight={insights.jobPostingsTrend}
            insightLoading={insightsLoading}
            insightSource={insightSource}>
            <AnalyticsLineChart
              data={breakdown.trends.jobPostings}
              stroke={LINE_COLORS.secondary}
              emptyMessage={
                trendEmpty('jobs') || 'No trend data for this period yet.'
              }
            />
          </AnalyticsVisualCard>
          <AnalyticsVisualCard
            title="Application volume"
            insight={insights.applicationsVolumeTrend}
            insightLoading={insightsLoading}
            insightSource={insightSource}>
            <AnalyticsLineChart
              data={breakdown.trends.applications}
              stroke={LINE_COLORS.primary}
              emptyMessage={
                trendEmpty('applications') ||
                'No trend data for this period yet.'
              }
            />
          </AnalyticsVisualCard>
          <AnalyticsVisualCard
            title="Applicant registrations"
            description="New applicant sign-ups over the last six months"
            insight={insights.userRegistrationsTrend}
            insightLoading={insightsLoading}
            insightSource={insightSource}>
            <AnalyticsLineChart
              data={breakdown.trends.userRegistrations}
              stroke={LINE_COLORS.tertiary}
              emptyMessage={
                trendEmpty('applicants') ||
                'No applicant registrations recorded in the last six months.'
              }
            />
          </AnalyticsVisualCard>
        </div>
      </section>

      {breakdown.reports ? (
        <section className="dashboard-surface mt-6 space-y-6 p-4 md:p-6">
          <div>
            <h2 className="text-lg font-semibold">Applicant pool profile</h2>
            <p className="text-sm text-muted-foreground">
              Education and experience composition of registered seekers
            </p>
          </div>
          <div className="grid gap-6 md:grid-cols-2">
            <AnalyticsVisualCard
              title="Education levels"
              insight={insights.applicantEducation}
              insightLoading={insightsLoading}
              insightSource={insightSource}>
              <AnalyticsPieChart data={educationPie} />
            </AnalyticsVisualCard>
            <AnalyticsVisualCard
              title="Experience bands"
              insight={insights.applicantExperience}
              insightLoading={insightsLoading}
              insightSource={insightSource}>
              <AnalyticsPieChart data={experiencePie} />
            </AnalyticsVisualCard>
          </div>
        </section>
      ) : null}
    </DashboardShell>
  );
}
