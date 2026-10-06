type NamedCount = { name: string; value: number };
type MonthCount = { month: string; count: number };

function topEntry<T extends Record<string, unknown>>(
  rows: T[],
  labelKey: keyof T,
  valueKey: keyof T
) {
  if (!rows?.length) return null;
  return [...rows].sort(
    (a, b) => Number(b[valueKey] || 0) - Number(a[valueKey] || 0)
  )[0];
}

function trendDirection(rows: MonthCount[]) {
  if (!rows || rows.length < 2) return 'stable';
  const first = rows.slice(0, Math.ceil(rows.length / 2));
  const second = rows.slice(Math.ceil(rows.length / 2));
  const avg = (list: MonthCount[]) =>
    list.reduce((sum, row) => sum + row.count, 0) / Math.max(list.length, 1);
  const delta = avg(second) - avg(first);
  if (delta > 0.5) return 'up';
  if (delta < -0.5) return 'down';
  return 'stable';
}

export function buildLocalAnalyticsInsights(data: {
  overview: {
    totalJobs: number;
    activeJobs: number;
    totalApplicants: number;
    totalApplications: number;
    pendingApplications: number;
    approvedApplications: number;
    rejectedApplications: number;
    newApplicantsThisMonth?: number;
  };
  jobStats: {
    byCategory: Array<{ category: string; count: number; percentage: number }>;
    byLocation: Array<{ location: string; count: number; percentage: number }>;
    byEmploymentType: Array<{ type: string; count: number; percentage: number }>;
    bySalaryRange: Array<{ range: string; count: number; percentage: number }>;
  };
  applicationStats: {
    byStatus: Array<{ status: string; count: number; percentage: number }>;
    byMonth: MonthCount[];
    byJob: Array<{ jobTitle: string; count: number; company: string }>;
  };
  trends: {
    jobPostings: MonthCount[];
    applications: MonthCount[];
    userRegistrations: MonthCount[];
  };
  reports?: {
    byEducation?: Array<{ level: string; count: number }>;
    byExperience?: Array<{ range: string; count: number }>;
  };
}): Record<string, string> {
  const topCategory = topEntry(data.jobStats.byCategory, 'category', 'count');
  const topLocation = topEntry(data.jobStats.byLocation, 'location', 'count');
  const topStatus = topEntry(data.applicationStats.byStatus, 'status', 'count');
  const topJob = topEntry(data.applicationStats.byJob, 'jobTitle', 'count');
  const topEmployment = topEntry(
    data.jobStats.byEmploymentType,
    'type',
    'count'
  );
  const topSalary = topEntry(data.jobStats.bySalaryRange, 'range', 'count');
  const hireRate =
    data.overview.totalApplications > 0
      ? Math.round(
          (data.overview.approvedApplications /
            data.overview.totalApplications) *
            100
        )
      : 0;

  const appTrend = trendDirection(data.applicationStats.byMonth);
  const jobTrend = trendDirection(data.trends.jobPostings);
  const regTrend = trendDirection(data.trends.userRegistrations);

  return {
    overview: `The platform tracks ${data.overview.totalApplications} applications across ${data.overview.activeJobs} active jobs and ${data.overview.totalApplicants} applicants. Conversion to hired/offered is ${hireRate}%, with ${data.overview.pendingApplications} applications still in early pipeline stages.`,
    applicationStatus: topStatus
      ? `${topStatus.status} is the largest application bucket at ${topStatus.percentage.toFixed(0)}% (${topStatus.count} records). Monitor pending vs rejected ratios to spot bottlenecks in employer review cycles.`
      : 'No application status data yet.',
    applicationsTrend:
      appTrend === 'up'
        ? `Application volume is trending upward over recent months, peaking at ${Math.max(...data.applicationStats.byMonth.map(m => m.count), 0)} submissions in the strongest month. Consider scaling screening capacity.`
        : appTrend === 'down'
          ? 'Application volume is cooling compared with earlier months. Refresh job visibility or marketing banners to re-engage seekers.'
          : 'Application volume is relatively steady month to month.',
    topJobs: topJob
      ? `"${topJob.jobTitle}" leads demand with ${topJob.count} applications from ${topJob.company}. High-traffic roles may need faster ranking turnaround.`
      : 'No job application leaders yet.',
    jobCategory: topCategory
      ? `${topCategory.category} dominates listings at ${topCategory.percentage.toFixed(0)}% of jobs. Align recruiter outreach with this category or diversify if hiring goals span other sectors.`
      : 'Job categories are evenly distributed or not yet populated.',
    jobLocation: topLocation
      ? `${topLocation.location} leads hiring locations at ${topLocation.percentage.toFixed(0)}% of active postings (${topLocation.count} jobs).`
      : 'Job locations are spread without a single dominant market.',
    employmentType: topEmployment
      ? `${topEmployment.type} roles make up ${topEmployment.percentage.toFixed(0)}% of openings (${topEmployment.count} jobs).`
      : 'Employment type distribution is balanced.',
    salaryRange: topSalary
      ? `The ${topSalary.range} band is most common at ${topSalary.percentage.toFixed(0)}% of jobs (${topSalary.count} listings).`
      : 'Salary range data is limited; encourage employers to publish salary bands.',
    jobPostingsTrend:
      jobTrend === 'up'
        ? 'Employers are posting more jobs recently—supply-side growth is healthy. Pair with applicant registration trends to avoid talent gaps.'
        : jobTrend === 'down'
          ? 'New job postings have slowed. Proactive employer engagement may be needed to maintain marketplace liquidity.'
          : 'Job posting activity is stable across the last six months.',
    applicationsVolumeTrend:
      appTrend === 'up'
        ? 'Application inflow is rising in parallel with marketplace activity—ensure ranking and notification workflows keep pace.'
        : 'Application inflow is flat or declining; review job freshness and featured placement.',
    userRegistrationsTrend:
      regTrend === 'up'
        ? `Applicant registrations are climbing${data.overview.newApplicantsThisMonth ? `, including ${data.overview.newApplicantsThisMonth} new this month` : ''}. Onboarding and profile-completion nudges can improve match quality.`
        : regTrend === 'down'
          ? 'New applicant sign-ups are slowing. Consider campaigns or PESO partnerships to refill the talent funnel.'
          : 'Applicant registration volume is holding steady.',
    applicantEducation: data.reports?.byEducation?.length &&
      data.reports.byEducation.some(row => row.count > 0)
      ? `${topEntry(data.reports.byEducation, 'level', 'count')?.level || 'Mixed levels'} is the most common education background (${topEntry(data.reports.byEducation, 'level', 'count')?.count || 0} applicants)—tailor job requirements accordingly.`
      : 'Education distribution will appear as more applicants complete profiles.',
    applicantExperience: data.reports?.byExperience?.length &&
      data.reports.byExperience.some(row => row.count > 0)
      ? `${topEntry(data.reports.byExperience, 'range', 'count')?.range || 'Mid-level'} is the largest experience band (${topEntry(data.reports.byExperience, 'range', 'count')?.count || 0} applicants).`
      : 'Experience band analytics need more applicant résumé data.'
  };
}
