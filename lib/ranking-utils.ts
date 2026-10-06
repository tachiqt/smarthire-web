/** Minimum overall score to count as "met" for ranking & applications. */
export const RANKING_MET_THRESHOLD = 80;

export function meetsRankingThreshold(score?: number | null) {
  return (score ?? 0) >= RANKING_MET_THRESHOLD;
}

export function partitionRankings<T extends { overallScore?: number | null }>(
  items: T[]
) {
  const met: T[] = [];
  const unmet: T[] = [];
  for (const item of items) {
    if (meetsRankingThreshold(item.overallScore)) met.push(item);
    else unmet.push(item);
  }
  return { met, unmet };
}

export function withDisplayRank<T>(items: T[]) {
  return items.map((item, index) => ({
    ...item,
    displayRank: index + 1
  }));
}

type JobWithCount = { _id: string; applicationCount?: number | null };

/** Jobs with applicants first; stable for equal counts. */
export function sortJobsByApplicationCount<T extends JobWithCount>(jobs: T[]): T[] {
  return [...jobs].sort(
    (a, b) => (b.applicationCount || 0) - (a.applicationCount || 0)
  );
}

/**
 * Ensure a deep-linked job appears in the dropdown list.
 * Does not remove existing entries.
 */
export function ensureJobInList<T extends JobWithCount>(
  jobs: T[],
  job: T | null | undefined
): T[] {
  if (!job?._id) return jobs;
  const id = String(job._id);
  if (jobs.some(j => String(j._id) === id)) return jobs;
  return [job, ...jobs];
}

/** Initial ranking job selection from URL + available jobs. */
export function resolveSelectedJobId(
  jobIdFromUrl: string | null | undefined,
  jobs: JobWithCount[],
  currentSelected = ''
): string {
  if (jobIdFromUrl) {
    return String(jobIdFromUrl);
  }
  if (currentSelected && jobs.some(j => String(j._id) === String(currentSelected))) {
    return String(currentSelected);
  }
  return jobs[0] ? String(jobs[0]._id) : '';
}
