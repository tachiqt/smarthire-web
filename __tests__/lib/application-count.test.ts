import { describe, expect, it } from 'vitest';
import {
  resolveApplicationTotal,
  trendEmptyMessage
} from '@/lib/application-count';

describe('application-count', () => {
  it('prefers total over paginated applications length', () => {
    expect(
      resolveApplicationTotal({
        total: 50,
        applications: new Array(10).fill({ _id: 'x' })
      })
    ).toBe(50);
  });

  it('falls back to applications.length when total missing', () => {
    expect(
      resolveApplicationTotal({
        applications: [{}, {}, {}]
      })
    ).toBe(3);
  });

  it('returns 0 for null/empty payloads', () => {
    expect(resolveApplicationTotal(null)).toBe(0);
    expect(resolveApplicationTotal(undefined)).toBe(0);
    expect(resolveApplicationTotal({})).toBe(0);
    expect(resolveApplicationTotal({ total: NaN, applications: null })).toBe(0);
  });

  it('clamps negative totals to 0', () => {
    expect(resolveApplicationTotal({ total: -5 })).toBe(0);
  });
});

describe('trendEmptyMessage', () => {
  it('uses fallback when overview totals are zero', () => {
    expect(
      trendEmptyMessage('applications', { totalApplications: 0 }, 'No trend data')
    ).toBe('No trend data');
  });

  it('warns when totals exist but series are empty', () => {
    const msg = trendEmptyMessage(
      'jobs',
      { totalJobs: 12 },
      'No trend data'
    );
    expect(msg).toMatch(/could not be aggregated/i);
  });
});
