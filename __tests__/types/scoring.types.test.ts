import { describe, expect, it } from 'vitest';
import {
  DEFAULT_SCORING_CONFIG,
  calculateMaxScore,
  validateScoringWeights
} from '@/types/scoring.types';

describe('scoring.types', () => {
  it('DEFAULT_SCORING_CONFIG weights sum to 100 and max score is 100', () => {
    expect(validateScoringWeights(DEFAULT_SCORING_CONFIG)).toBe(true);
    expect(calculateMaxScore(DEFAULT_SCORING_CONFIG)).toBe(100);
  });

  it('calculateMaxScore ignores disabled criteria', () => {
    const config = {
      ...DEFAULT_SCORING_CONFIG,
      awards: { ...DEFAULT_SCORING_CONFIG.awards, enabled: false }
    };
    expect(calculateMaxScore(config)).toBe(95);
  });

  it('validateScoringWeights fails when enabled weights diverge from 100', () => {
    const config = {
      ...DEFAULT_SCORING_CONFIG,
      education: { ...DEFAULT_SCORING_CONFIG.education, weight: 50 }
    };
    expect(validateScoringWeights(config)).toBe(false);
  });
});
