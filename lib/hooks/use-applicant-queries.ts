'use client';

import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  applicationAPI,
  authAPI,
  careerPathAPI,
  documentAPI,
  jobAPI,
  matchingAPI,
  userAPI
} from '@/lib/api-service';

/** Align with server memoryCache TTLs */
export const CACHE_6H = 6 * 60 * 60 * 1000;
export const CACHE_24H = 24 * 60 * 60 * 1000;
export const CACHE_5M = 5 * 60 * 1000;

export const applicantKeys = {
  dashboard: (userId: string) => ['applicant', 'dashboard', userId] as const,
  recommendations: (filters: Record<string, unknown>) =>
    ['applicant', 'recommendations', filters] as const,
  careerPaths: (filters: Record<string, unknown>) =>
    ['applicant', 'career-paths', filters] as const,
  successPrediction: (limit: number, page: number) =>
    ['applicant', 'success-prediction', limit, page] as const,
  myDocuments: () => ['applicant', 'my-documents'] as const,
  myApplications: () => ['applicant', 'my-applications'] as const
};

export type RecommendationFilters = {
  minMatchScore?: number;
  location?: string;
  employmentType?: string;
  category?: string;
  salaryRange?: string;
  limit?: number;
};

/** Shared recommendation fetch params — dashboard preview + Recommendations tab. */
export const SHARED_RECOMMENDATION_FILTERS = {
  minMatchScore: 50,
  limit: 20
} as const;

async function fetchDashboardBundle(userId: string) {
  const [profileRes, applicationsRes, documentsRes, jobsRes, recsRes] =
    await Promise.allSettled([
      userAPI.getUserById(userId),
      applicationAPI.getMyApplications(),
      documentAPI.getMyDocuments(),
      jobAPI.getJobs({ limit: 8, page: 1, sort: '-postedDate' }),
      // Same endpoint + params as Recommendations tab (shared cache on server + client)
      jobAPI.getJobRecommendations({ ...SHARED_RECOMMENDATION_FILTERS })
    ]);

  const profile = profileRes.status === 'fulfilled' ? profileRes.value : null;
  const rawApps =
    applicationsRes.status === 'fulfilled' ? applicationsRes.value : null;
  const applications = Array.isArray(rawApps?.applications)
    ? rawApps.applications
    : Array.isArray(rawApps)
      ? rawApps
      : [];
  const documents = Array.isArray(
    documentsRes.status === 'fulfilled' ? documentsRes.value : null
  )
    ? (documentsRes as PromiseFulfilledResult<any>).value
    : [];
  const jobsPayload = jobsRes.status === 'fulfilled' ? jobsRes.value : null;
  const jobsList = Array.isArray(jobsPayload?.jobs)
    ? jobsPayload.jobs
    : Array.isArray(jobsPayload)
      ? jobsPayload
      : [];
  const recsPayload = recsRes.status === 'fulfilled' ? recsRes.value : null;
  const recommendations = Array.isArray(recsPayload?.recommendations)
    ? recsPayload.recommendations
    : [];

  return {
    profile,
    applications,
    documents,
    postedJobs: jobsList.slice(0, 5),
    jobsTotal: Number(jobsPayload?.total) || jobsList.length,
    // Preview: top 4 of the same ranked list the Recommendations tab uses
    recommendations: recommendations.slice(0, 4),
    recommendationsAll: recommendations,
    recommendationsMeta: {
      fromCache: !!recsPayload?.fromCache,
      matchingMethod: recsPayload?.matchingMethod || null,
      total: recommendations.length
    }
  };
}

export function useApplicantDashboard(userId?: string | null) {
  const queryClient = useQueryClient();
  const sharedRecKey = applicantKeys.recommendations({
    minMatchScore: SHARED_RECOMMENDATION_FILTERS.minMatchScore,
    location: undefined,
    employmentType: undefined,
    category: undefined,
    salaryRange: undefined,
    limit: SHARED_RECOMMENDATION_FILTERS.limit
  });

  return useQuery({
    queryKey: applicantKeys.dashboard(String(userId || 'anon')),
    queryFn: async () => {
      const data = await fetchDashboardBundle(String(userId));
      // Keep Recommendations tab in sync with the same ranked list
      if (data.recommendationsAll?.length != null) {
        queryClient.setQueryData(sharedRecKey, {
          recommendations: data.recommendationsAll,
          fromCache: data.recommendationsMeta?.fromCache,
          matchingMethod: data.recommendationsMeta?.matchingMethod,
          total: data.recommendationsMeta?.total
        });
      }
      return data;
    },
    enabled: !!userId,
    staleTime: CACHE_5M,
    gcTime: CACHE_6H
  });
}

export function useJobRecommendations(
  filters: RecommendationFilters,
  enabled = true
) {
  const normalized = {
    minMatchScore:
      filters.minMatchScore ?? SHARED_RECOMMENDATION_FILTERS.minMatchScore,
    location:
      filters.location && filters.location !== 'all'
        ? filters.location
        : undefined,
    employmentType:
      filters.employmentType && filters.employmentType !== 'all'
        ? filters.employmentType
        : undefined,
    category:
      filters.category && filters.category !== 'all'
        ? filters.category
        : undefined,
    salaryRange:
      filters.salaryRange && filters.salaryRange !== 'all'
        ? filters.salaryRange
        : undefined,
    limit: filters.limit ?? SHARED_RECOMMENDATION_FILTERS.limit
  };

  return useQuery({
    queryKey: applicantKeys.recommendations(normalized),
    queryFn: () => jobAPI.getJobRecommendations(normalized),
    enabled,
    staleTime: CACHE_6H,
    gcTime: CACHE_6H,
    placeholderData: previous => previous
  });
}

export function useRefreshJobRecommendations() {
  const queryClient = useQueryClient();
  return async (filters: RecommendationFilters) => {
    const normalized = {
      minMatchScore:
        filters.minMatchScore ?? SHARED_RECOMMENDATION_FILTERS.minMatchScore,
      location:
        filters.location && filters.location !== 'all'
          ? filters.location
          : undefined,
      employmentType:
        filters.employmentType && filters.employmentType !== 'all'
          ? filters.employmentType
          : undefined,
      category:
        filters.category && filters.category !== 'all'
          ? filters.category
          : undefined,
      salaryRange:
        filters.salaryRange && filters.salaryRange !== 'all'
          ? filters.salaryRange
          : undefined,
      limit: filters.limit ?? SHARED_RECOMMENDATION_FILTERS.limit
    };
    const data = await jobAPI.getJobRecommendations({
      ...normalized,
      refresh: true
    });
    queryClient.setQueryData(applicantKeys.recommendations(normalized), data);
    queryClient.invalidateQueries({ queryKey: ['applicant', 'dashboard'] });
    return data;
  };
}

/** Regenerate recommendations after resume/PDS upload or profile change. */
export function useRefreshRecommendationsAfterDocuments() {
  const queryClient = useQueryClient();
  const refresh = useRefreshJobRecommendations();

  return async (filters: RecommendationFilters = SHARED_RECOMMENDATION_FILTERS) => {
    const data = await refresh(filters);
    queryClient.invalidateQueries({ queryKey: ['applicant', 'recommendations'] });
    return data;
  };
}

export function useCareerPaths(
  filters: { category?: string; level?: string },
  enabled = true
) {
  const normalized = {
    category: filters.category && filters.category !== 'all' ? filters.category : undefined,
    level: filters.level && filters.level !== 'all' ? filters.level : undefined
  };

  return useQuery({
    queryKey: applicantKeys.careerPaths(normalized),
    queryFn: async () => {
      const pathsResponse = await careerPathAPI.getCareerPaths(normalized);
      const [goalsResponse, insightsResponse] = await Promise.allSettled([
        careerPathAPI.getUserGoals(),
        careerPathAPI.getCareerInsights()
      ]);
      return {
        careerPaths: pathsResponse.careerPaths || [],
        fromCache: !!pathsResponse.fromCache,
        goals:
          goalsResponse.status === 'fulfilled'
            ? goalsResponse.value?.goals || []
            : [],
        insights:
          insightsResponse.status === 'fulfilled'
            ? insightsResponse.value?.insights || []
            : []
      };
    },
    enabled,
    staleTime: CACHE_24H,
    gcTime: CACHE_24H,
    placeholderData: previous => previous
  });
}

export function useRefreshCareerPaths() {
  const queryClient = useQueryClient();
  return async (filters: { category?: string; level?: string }) => {
    const normalized = {
      category:
        filters.category && filters.category !== 'all'
          ? filters.category
          : undefined,
      level:
        filters.level && filters.level !== 'all' ? filters.level : undefined
    };
    const pathsResponse = await careerPathAPI.getCareerPaths({
      ...normalized,
      refresh: true
    });
    const [goalsResponse, insightsResponse] = await Promise.allSettled([
      careerPathAPI.getUserGoals(),
      careerPathAPI.getCareerInsights()
    ]);
    const data = {
      careerPaths: pathsResponse.careerPaths || [],
      fromCache: !!pathsResponse.fromCache,
      goals:
        goalsResponse.status === 'fulfilled'
          ? goalsResponse.value?.goals || []
          : [],
      insights:
        insightsResponse.status === 'fulfilled'
          ? insightsResponse.value?.insights || []
          : []
    };
    queryClient.setQueryData(applicantKeys.careerPaths(normalized), data);
    return data;
  };
}

export function useSuccessPrediction(
  limit = 6,
  enabled = true,
  page = 1
) {
  return useQuery({
    queryKey: applicantKeys.successPrediction(limit, page),
    queryFn: () => matchingAPI.getMatchingJobs(limit, { page }),
    enabled,
    staleTime: CACHE_6H,
    gcTime: CACHE_6H,
    placeholderData: previous => previous
  });
}

export function useRefreshSuccessPrediction() {
  const queryClient = useQueryClient();
  return async (limit = 6, page = 1) => {
    const data = await matchingAPI.getMatchingJobs(limit, {
      refresh: true,
      page
    });
    queryClient.setQueryData(
      applicantKeys.successPrediction(limit, page),
      data
    );
    // Drop other pages so they refetch with the refreshed related set
    queryClient.invalidateQueries({
      queryKey: ['applicant', 'success-prediction']
    });
    return data;
  };
}

export function useMyDocuments(enabled = true) {
  return useQuery({
    queryKey: applicantKeys.myDocuments(),
    queryFn: () => documentAPI.getMyDocuments(),
    enabled: enabled && authAPI.isAuthenticated(),
    staleTime: CACHE_5M,
    gcTime: CACHE_6H
  });
}

export function useMyApplications(enabled = true) {
  return useQuery({
    queryKey: applicantKeys.myApplications(),
    queryFn: () => applicationAPI.getMyApplications(),
    enabled: enabled && authAPI.isAuthenticated(),
    staleTime: CACHE_5M,
    gcTime: CACHE_6H
  });
}
