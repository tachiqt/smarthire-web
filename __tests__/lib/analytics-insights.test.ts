import { describe, expect, it } from 'vitest';
import { buildLocalAnalyticsInsights } from '@/lib/analytics-insights';

const baseData = {
  overview: {
    totalJobs: 10,
    activeJobs: 4,
    totalApplicants: 50,
    totalApplications: 20,
    pendingApplications: 5,
    approvedApplications: 8,
    rejectedApplications: 7,
    newApplicantsThisMonth: 3
  },
  jobStats: {
    byCategory: [
      { category: 'IT', count: 6, percentage: 60 },
      { category: 'Health', count: 4, percentage: 40 }
    ],
    byLocation: [
      { location: 'Sto. Tomas', count: 7, percentage: 70 },
      { location: 'Manila', count: 3, percentage: 30 }
    ],
    byEmploymentType: [
      { type: 'Full-time', count: 8, percentage: 80 }
    ],
    bySalaryRange: [{ range: '30k-40k', count: 5, percentage: 50 }]
  },
  applicationStats: {
    byStatus: [
      { status: 'pending', count: 12, percentage: 60 },
      { status: 'hired', count: 8, percentage: 40 }
    ],
    byMonth: [
      { month: 'Jan', count: 2 },
      { month: 'Feb', count: 3 },
      { month: 'Mar', count: 8 },
      { month: 'Apr', count: 9 }
    ],
    byJob: [
      { jobTitle: 'Nurse I', count: 11, company: 'City Hall' },
      { jobTitle: 'Clerk', count: 2, company: 'PESO' }
    ]
  },
  trends: {
    jobPostings: [
      { month: 'Jan', count: 1 },
      { month: 'Feb', count: 1 },
      { month: 'Mar', count: 4 },
      { month: 'Apr', count: 5 }
    ],
    applications: [
      { month: 'Jan', count: 2 },
      { month: 'Feb', count: 3 },
      { month: 'Mar', count: 8 },
      { month: 'Apr', count: 9 }
    ],
    userRegistrations: [
      { month: 'Jan', count: 10 },
      { month: 'Feb', count: 9 },
      { month: 'Mar', count: 4 },
      { month: 'Apr', count: 3 }
    ]
  },
  reports: {
    byEducation: [
      { level: "Bachelor's", count: 30 },
      { level: 'Master', count: 5 }
    ],
    byExperience: [
      { range: '2-3 years', count: 18 },
      { range: '0-1 years', count: 7 }
    ]
  }
};

describe('analytics-insights', () => {
  it('buildLocalAnalyticsInsights returns keyed narrative strings', () => {
    const insights = buildLocalAnalyticsInsights(baseData);

    expect(insights.overview).toContain('20 applications');
    expect(insights.overview).toContain('40%');
    expect(insights.applicationStatus).toContain('pending');
    expect(insights.applicationsTrend).toMatch(/upward/i);
    expect(insights.topJobs).toContain('Nurse I');
    expect(insights.jobCategory).toContain('IT');
    expect(insights.jobLocation).toContain('Sto. Tomas');
    expect(insights.employmentType).toContain('Full-time');
    expect(insights.salaryRange).toContain('30k-40k');
    expect(insights.jobPostingsTrend).toMatch(/posting more|healthy/i);
    expect(insights.userRegistrationsTrend).toMatch(/slowing/i);
    expect(insights.applicantEducation).toContain("Bachelor's");
    expect(insights.applicantExperience).toContain('2-3 years');
  });

  it('handles empty buckets with fallback copy', () => {
    const insights = buildLocalAnalyticsInsights({
      ...baseData,
      overview: { ...baseData.overview, totalApplications: 0, approvedApplications: 0 },
      jobStats: {
        byCategory: [],
        byLocation: [],
        byEmploymentType: [],
        bySalaryRange: []
      },
      applicationStats: {
        byStatus: [],
        byMonth: [{ month: 'Jan', count: 1 }],
        byJob: []
      },
      trends: {
        jobPostings: [{ month: 'Jan', count: 1 }],
        applications: [{ month: 'Jan', count: 1 }],
        userRegistrations: [{ month: 'Jan', count: 1 }]
      },
      reports: { byEducation: [], byExperience: [] }
    });

    expect(insights.overview).toContain('0%');
    expect(insights.applicationStatus).toBe('No application status data yet.');
    expect(insights.topJobs).toBe('No job application leaders yet.');
    expect(insights.jobCategory).toMatch(/evenly distributed|not yet populated/i);
    expect(insights.applicantEducation).toMatch(/will appear/i);
  });
});
