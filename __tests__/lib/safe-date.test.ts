import { describe, expect, it } from 'vitest';
import { formatSafeDate, parseSafeDate } from '@/lib/safe-date';

describe('safe-date', () => {
  it('parses ISO strings and Date instances', () => {
    const iso = parseSafeDate('2026-01-15T00:00:00.000Z');
    expect(iso?.toISOString()).toBe('2026-01-15T00:00:00.000Z');
    expect(parseSafeDate(new Date('2026-02-01'))).toBeInstanceOf(Date);
  });

  it('treats empty objects and invalid values as null', () => {
    expect(parseSafeDate({})).toBeNull();
    expect(parseSafeDate('')).toBeNull();
    expect(parseSafeDate(null)).toBeNull();
    expect(parseSafeDate('not-a-date')).toBeNull();
  });

  it('parses firestore-like timestamp shapes', () => {
    const d = parseSafeDate({ _seconds: 1700000000, _nanoseconds: 0 });
    expect(d?.getTime()).toBe(1700000000 * 1000);
  });

  it('formatSafeDate falls back for invalid dates', () => {
    expect(formatSafeDate({})).toBe('N/A');
    expect(formatSafeDate('2026-03-10T00:00:00.000Z')).toContain('2026');
  });
});
