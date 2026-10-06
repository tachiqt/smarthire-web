/**
 * Helpers for admin job details / applications list responses.
 */

/** Prefer API `total` over page `applications.length` (default limit is 10). */
export function resolveApplicationTotal(response: {
  total?: unknown;
  applications?: unknown;
} | null | undefined): number {
  if (response == null) return 0;
  if (typeof response.total === 'number' && Number.isFinite(response.total)) {
    return Math.max(0, response.total);
  }
  if (Array.isArray(response.applications)) {
    return response.applications.length;
  }
  return 0;
}

/** Stable empty-state copy when overview totals exist but trend series are all zero. */
export function trendEmptyMessage(
  kind: 'applications' | 'jobs' | 'applicants',
  totals: {
    totalApplications?: number;
    totalJobs?: number;
    totalApplicants?: number;
  },
  fallback: string
): string {
  const has =
    kind === 'applications'
      ? (totals.totalApplications ?? 0) > 0
      : kind === 'jobs'
        ? (totals.totalJobs ?? 0) > 0
        : (totals.totalApplicants ?? 0) > 0;
  if (!has) return fallback;
  return 'Trend data could not be aggregated for this period. Totals exist — try refreshing after a redeploy.';
}
