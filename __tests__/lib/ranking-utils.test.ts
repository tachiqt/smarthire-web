import { describe, expect, it } from 'vitest';
import {
  RANKING_MET_THRESHOLD,
  meetsRankingThreshold,
  partitionRankings,
  withDisplayRank,
  sortJobsByApplicationCount,
  ensureJobInList,
  resolveSelectedJobId
} from '@/lib/ranking-utils';

describe('ranking-utils', () => {
  it('exposes met threshold of 80', () => {
    expect(RANKING_MET_THRESHOLD).toBe(80);
  });

  it('meetsRankingThreshold treats null/undefined as 0', () => {
    expect(meetsRankingThreshold(80)).toBe(true);
    expect(meetsRankingThreshold(79.9)).toBe(false);
    expect(meetsRankingThreshold(null)).toBe(false);
    expect(meetsRankingThreshold(undefined)).toBe(false);
  });

  it('partitionRankings splits met and unmet', () => {
    const items = [
      { id: 1, overallScore: 90 },
      { id: 2, overallScore: 50 },
      { id: 3, overallScore: 80 },
      { id: 4 }
    ];
    const { met, unmet } = partitionRankings(items);
    expect(met.map(i => i.id)).toEqual([1, 3]);
    expect(unmet.map(i => i.id)).toEqual([2, 4]);
  });

  it('withDisplayRank assigns 1-based ranks', () => {
    expect(withDisplayRank([{ name: 'a' }, { name: 'b' }])).toEqual([
      { name: 'a', displayRank: 1 },
      { name: 'b', displayRank: 2 }
    ]);
  });

  it('sortJobsByApplicationCount puts applicants first', () => {
    const sorted = sortJobsByApplicationCount([
      { _id: 'a', applicationCount: 0 },
      { _id: 'b', applicationCount: 50 },
      { _id: 'c', applicationCount: 3 }
    ]);
    expect(sorted.map(j => j._id)).toEqual(['b', 'c', 'a']);
  });

  it('ensureJobInList prepends missing deep-linked job', () => {
    const jobs = [{ _id: 'a', applicationCount: 1 }];
    expect(ensureJobInList(jobs, { _id: 'a', applicationCount: 1 })).toEqual(
      jobs
    );
    expect(
      ensureJobInList(jobs, { _id: 'z', applicationCount: 0 }).map(j => j._id)
    ).toEqual(['z', 'a']);
  });

  it('resolveSelectedJobId prefers URL then current then first job', () => {
    const jobs = [
      { _id: 'j1', applicationCount: 0 },
      { _id: 'j2', applicationCount: 5 }
    ];
    expect(resolveSelectedJobId('j2', jobs)).toBe('j2');
    expect(resolveSelectedJobId(null, jobs, 'j1')).toBe('j1');
    expect(resolveSelectedJobId(null, jobs)).toBe('j1');
    expect(resolveSelectedJobId(null, [])).toBe('');
  });

  it('partitionRankings handles large lists without dropping rows', () => {
    const items = Array.from({ length: 500 }, (_, i) => ({
      id: i,
      overallScore: i % 2 === 0 ? 90 : 40
    }));
    const { met, unmet } = partitionRankings(items);
    expect(met.length + unmet.length).toBe(500);
    expect(met.length).toBe(250);
  });
});
