import { describe, expect, it } from 'vitest';
import {
  buildFallbackBreakdown,
  getCriteriaEntries,
  matchScoreBadgeClass,
  matchScoreLabel,
  resolveCriteriaBreakdown,
  toMatchPercent,
  WEIGHTED_CRITERIA_KEYS
} from '@/lib/success-prediction-utils';

describe('success-prediction-utils', () => {
  it('toMatchPercent normalizes fractional and clamps scores', () => {
    expect(toMatchPercent(0.82)).toBe(82);
    expect(toMatchPercent(75)).toBe(75);
    expect(toMatchPercent(150)).toBe(100);
    expect(toMatchPercent(-5)).toBe(0);
    expect(toMatchPercent(undefined)).toBe(0);
    expect(toMatchPercent(Number.NaN)).toBe(0);
  });

  it('matchScoreBadgeClass and label use score bands', () => {
    expect(matchScoreLabel(85)).toBe('Strong match');
    expect(matchScoreLabel(70)).toBe('Good fit');
    expect(matchScoreLabel(50)).toBe('Partial fit');
    expect(matchScoreLabel(20)).toBe('Low fit');
    expect(matchScoreBadgeClass(85)).toContain('emerald');
    expect(matchScoreBadgeClass(70)).toContain('amber');
    expect(matchScoreBadgeClass(50)).toContain('orange');
    expect(matchScoreBadgeClass(20)).toContain('rose');
  });

  it('getCriteriaEntries orders known keys then extras', () => {
    expect(getCriteriaEntries(null)).toEqual([]);
    const entries = getCriteriaEntries({
      custom: { label: 'Custom', score: 10 },
      skills: { label: 'Skills', score: 80 },
      education: { label: 'Education', score: 90 }
    });
    expect(entries.map(([k]) => k)).toEqual([
      'education',
      'skills',
      'custom'
    ]);
    expect(WEIGHTED_CRITERIA_KEYS).toContain('education');
  });

  it('resolveCriteriaBreakdown prefers matchDetails then analysis', () => {
    const details = {
      criteriaBreakdown: { skills: { label: 'Skills', score: 1 } }
    };
    const analysis = {
      criteriaBreakdown: { education: { label: 'Education', score: 2 } }
    };
    expect(resolveCriteriaBreakdown(details, analysis)?.skills?.score).toBe(1);
    expect(resolveCriteriaBreakdown(null, analysis)?.education?.score).toBe(2);
    expect(resolveCriteriaBreakdown(null, null)).toBeNull();
  });

  it('buildFallbackBreakdown maps present scores', () => {
    const map = buildFallbackBreakdown({
      educationScore: 0.9,
      skillsScore: 70,
      roleRelevance: 55,
      weights: { education: 20, skills: 10 }
    });
    expect(map.education).toMatchObject({
      label: 'Education',
      score: 90,
      weight: 20
    });
    expect(map.skills).toMatchObject({ score: 70, weight: 10 });
    expect(map.roleRelevance).toMatchObject({ score: 55, weight: 0 });
    expect(map.experience).toBeUndefined();
  });
});
