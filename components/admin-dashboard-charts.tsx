'use client';

import { useEffect, useState } from 'react';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle
} from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from 'recharts';
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent
} from '@/components/ui/chart';
import { analyticsAPI } from '@/lib/api-service';

const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884d8'];

const CHART_CONTENT_CLASS =
  'min-h-[420px] h-[420px] md:min-h-[480px] md:h-[480px] overflow-visible';
const CHART_CONTAINER_CLASS = 'h-full w-full min-h-[380px] aspect-auto';

export type AdminChartData = {
  applicantTrends: Array<{ month: string; count: number }>;
  jobCategoryDistribution: Array<{ name: string; value: number }>;
  applicationStatusBreakdown: Array<{ name: string; count: number }>;
  applicationsPerJob: Array<{ title: string; count: number }>;
};

function ChartAreaSkeleton() {
  return (
    <div className={`${CHART_CONTENT_CLASS} flex flex-col gap-4 p-2`}>
      <Skeleton className="h-6 w-48" />
      <Skeleton className="flex-1 w-full rounded-lg" />
    </div>
  );
}

export function ChartsSkeleton() {
  return (
    <div className="space-y-4">
      <div className="flex gap-2 flex-wrap">
        {[1, 2, 3, 4].map(i => (
          <Skeleton key={i} className="h-9 w-28 rounded-md" />
        ))}
      </div>
      <Card>
        <CardHeader>
          <Skeleton className="h-6 w-40" />
          <Skeleton className="h-4 w-64 mt-2" />
        </CardHeader>
        <CardContent>
          <ChartAreaSkeleton />
        </CardContent>
      </Card>
    </div>
  );
}

type AdminDashboardChartsProps = {
  chartData?: AdminChartData | null;
};

export function AdminDashboardCharts({ chartData }: AdminDashboardChartsProps) {
  const [loading, setLoading] = useState(!chartData);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState('applicants');
  const [data, setData] = useState<AdminChartData | null>(chartData ?? null);

  useEffect(() => {
    if (chartData) {
      setData(chartData);
      setLoading(false);
      return;
    }

    async function fetchData() {
      setLoading(true);
      setError(null);
      try {
        const response = await analyticsAPI.getCharts();
        setData(response);
      } catch (err: any) {
        setError(err.message || 'Failed to load analytics data.');
      } finally {
        setLoading(false);
      }
    }
    fetchData();
  }, [chartData]);

  if (loading) return <ChartsSkeleton />;

  if (error || !data) {
    return (
      <div className="py-12 text-center text-destructive rounded-lg border border-destructive/20 bg-destructive/5">
        {error || 'Failed to load analytics data.'}
      </div>
    );
  }

  return (
    <Tabs
      value={activeTab}
      onValueChange={setActiveTab}
      className="space-y-4">
      <TabsList>
        <TabsTrigger value="applicants">Applicants</TabsTrigger>
        <TabsTrigger value="jobs">Job Categories</TabsTrigger>
        <TabsTrigger value="matching">Matching Analytics</TabsTrigger>
        <TabsTrigger value="perjob">Applications per Job</TabsTrigger>
      </TabsList>

      {activeTab === 'applicants' && (
        <Card>
          <CardHeader>
            <CardTitle>Applicant Trends</CardTitle>
            <CardDescription>
              Monthly applicant registrations over the last 12 months
            </CardDescription>
          </CardHeader>
          <CardContent className={CHART_CONTENT_CLASS}>
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={data.applicantTrends}
                margin={{ top: 12, right: 24, left: 0, bottom: 8 }}>
                <defs>
                  <linearGradient id="applicantTrendFill" x1="0" y1="0" x2="0" y2="1">
                    <stop
                      offset="0%"
                      stopColor="hsl(var(--primary))"
                      stopOpacity={0.28}
                    />
                    <stop
                      offset="100%"
                      stopColor="hsl(var(--primary))"
                      stopOpacity={0.02}
                    />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" className="stroke-border/60" />
                <XAxis
                  dataKey="month"
                  tickLine={false}
                  axisLine={false}
                  tickMargin={10}
                />
                <YAxis
                  allowDecimals={false}
                  tickLine={false}
                  axisLine={false}
                  width={36}
                  domain={[0, 'auto']}
                />
                <Tooltip
                  formatter={(value: number) => [value, 'Applicants']}
                  labelFormatter={label => `Month: ${label}`}
                  contentStyle={{
                    borderRadius: '12px',
                    border: '1px solid hsl(var(--border))',
                    boxShadow: '0 8px 24px rgba(0,0,0,0.08)'
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="count"
                  name="Applicants"
                  stroke="hsl(var(--primary))"
                  strokeWidth={2.5}
                  fill="url(#applicantTrendFill)"
                  dot={{
                    r: 4,
                    fill: 'hsl(var(--primary))',
                    stroke: 'hsl(var(--background))',
                    strokeWidth: 2
                  }}
                  activeDot={{ r: 7 }}
                  connectNulls
                />
              </AreaChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      )}

      {activeTab === 'jobs' && (
        <Card>
          <CardHeader>
            <CardTitle>Job Categories Distribution</CardTitle>
            <CardDescription>
              Distribution of job postings by category
            </CardDescription>
          </CardHeader>
          <CardContent className={CHART_CONTENT_CLASS}>
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={data.jobCategoryDistribution}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={({ name, percent }) =>
                    `${name}: ${((percent ?? 0) * 100).toFixed(0)}%`
                  }
                  outerRadius={110}
                  fill="#8884d8"
                  dataKey="value">
                  {data.jobCategoryDistribution.map((entry, index) => (
                    <Cell
                      key={`cell-${index}`}
                      fill={COLORS[index % COLORS.length]}
                    />
                  ))}
                </Pie>
                <Tooltip />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      )}

      {activeTab === 'matching' && (
        <Card>
          <CardHeader>
            <CardTitle>Matching Analytics</CardTitle>
            <CardDescription>Application status breakdown</CardDescription>
          </CardHeader>
          <CardContent className={CHART_CONTENT_CLASS}>
            <ChartContainer
              className={CHART_CONTAINER_CLASS}
              config={{
                count: {
                  label: 'Applications',
                  color: 'hsl(var(--chart-1))'
                }
              }}>
              <BarChart
                data={data.applicationStatusBreakdown}
                margin={{ right: 40, bottom: 8 }}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" />
                <YAxis allowDecimals={false} />
                <ChartTooltip content={<ChartTooltipContent />} />
                <Legend />
                <Bar dataKey="count" fill="var(--color-count)" />
              </BarChart>
            </ChartContainer>
          </CardContent>
        </Card>
      )}

      {activeTab === 'perjob' && (
        <Card>
          <CardHeader>
            <CardTitle>Applications per Job</CardTitle>
            <CardDescription>
              Top 10 jobs by number of applications
            </CardDescription>
          </CardHeader>
          <CardContent
            className={`${CHART_CONTENT_CLASS} ${
              data.applicationsPerJob.length > 8
                ? 'overflow-x-auto'
                : 'overflow-visible'
            }`}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={data.applicationsPerJob}
                margin={{
                  right: 40,
                  bottom: data.applicationsPerJob.length > 6 ? 72 : 24
                }}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis
                  dataKey="title"
                  interval={0}
                  angle={-20}
                  textAnchor="end"
                  height={60}
                />
                <YAxis allowDecimals={false} />
                <Tooltip />
                <Legend />
                <Bar dataKey="count" fill="#0088FE" />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      )}
    </Tabs>
  );
}
