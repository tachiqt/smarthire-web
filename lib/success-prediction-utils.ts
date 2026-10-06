import {
  BadgeCheck,
  BookOpen,
  Briefcase,
  FileCheck,
  GraduationCap,
  Target,
  TrendingUp,
  type LucideIcon
} from 'lucide-react';

export interface SuccessCriterionBreakdown {
  label: string;
  score: number;
  weight?: number;
  weightedContribution?: number;
  matchedCriteria?: string;
  explanation?: string;
  relevantItems?: string[];
  excludedItems?: string[];
  missingRequired?: string[];
}

export interface SuccessMatchAnalysis {
  summary?: string;
  strengths?: string[];
  gaps?: string[];
  criteriaBreakdown?: Record<string, SuccessCriterionBreakdown>;
  source?: string;
}

export interface SuccessMatchDetails {
  educationScore?: number;
  experienceScore?: number;
  skillsScore?: number;
  eligibilityScore?: number;
  roleRelevance?: number;
  totalYears?: number;
  relevantYears?: number;
  weights?: Record<string, number>;
  criteriaBreakdown?: Record<string, SuccessCriterionBreakdown>;
  verifiedFacts?: Record<string, unknown>;
}

export const WEIGHTED_CRITERIA_KEYS = [
  'education',
  'experience',
  'training',
  'eligibility',
  'skills',
  'awards',
  'relevantExperience',
  'certifications'
] as const;

export const SUPPLEMENTARY_CRITERIA_KEYS = [] as const;

export const CRITERION_META: Record<
  string,
  { icon: LucideIcon; accent: string; bar: string }
> = {
  education: {
    icon: GraduationCap,
    accent: 'text-blue-700 bg-blue-50 border-blue-100',
    bar: 'bg-blue-600'
  },
  experience: {
    icon: Briefcase,
    accent: 'text-primary bg-primary/5 border-primary/20',
    bar: 'bg-primary'
  },
  skills: {
    icon: Target,
    accent: 'text-violet-700 bg-violet-50 border-violet-100',
    bar: 'bg-violet-600'
  },
  eligibility: {
    icon: FileCheck,
    accent: 'text-orange-700 bg-orange-50 border-orange-100',
    bar: 'bg-orange-500'
  },
  relevantExperience: {
    icon: TrendingUp,
    accent: 'text-indigo-700 bg-indigo-50 border-indigo-100',
    bar: 'bg-indigo-600'
  },
  training: {
    icon: BookOpen,
    accent: 'text-emerald-700 bg-emerald-50 border-emerald-100',
    bar: 'bg-emerald-600'
  },
  awards: {
    icon: Target,
    accent: 'text-amber-700 bg-amber-50 border-amber-100',
    bar: 'bg-amber-500'
  },
  certifications: {
    icon: BadgeCheck,
    accent: 'text-teal-700 bg-teal-50 border-teal-100',
    bar: 'bg-teal-600'
  }
};

export function toMatchPercent(score?: number) {
  if (score == null || Number.isNaN(score)) return 0;
  if (score > 0 && score <= 1) return Math.round(score * 100);
  return Math.round(Math.min(100, Math.max(0, score)));
}

export function matchScoreBadgeClass(score: number) {
  if (score >= 80) return 'bg-emerald-100 text-emerald-800 ring-emerald-200';
  if (score >= 65) return 'bg-amber-100 text-amber-900 ring-amber-200';
  if (score >= 45) return 'bg-orange-100 text-orange-900 ring-orange-200';
  return 'bg-rose-100 text-rose-900 ring-rose-200';
}

export function matchScoreLabel(score: number) {
  if (score >= 80) return 'Strong match';
  if (score >= 65) return 'Good fit';
  if (score >= 45) return 'Partial fit';
  return 'Low fit';
}

export function getCriteriaEntries(
  breakdown?: Record<string, SuccessCriterionBreakdown> | null
) {
  if (!breakdown) return [];
  const ordered = [
    ...WEIGHTED_CRITERIA_KEYS,
    ...SUPPLEMENTARY_CRITERIA_KEYS
  ];
  const entries: Array<[string, SuccessCriterionBreakdown]> = [];
  for (const key of ordered) {
    if (breakdown[key]) entries.push([key, breakdown[key]]);
  }
  for (const [key, value] of Object.entries(breakdown)) {
    if (!ordered.includes(key as (typeof ordered)[number])) {
      entries.push([key, value]);
    }
  }
  return entries;
}

export function resolveCriteriaBreakdown(
  matchDetails?: SuccessMatchDetails | null,
  analysis?: SuccessMatchAnalysis | null
) {
  return (
    matchDetails?.criteriaBreakdown ||
    analysis?.criteriaBreakdown ||
    null
  );
}

export function buildFallbackBreakdown(
  details: SuccessMatchDetails
): Record<string, SuccessCriterionBreakdown> {
  const map: Record<string, SuccessCriterionBreakdown> = {};
  const pairs: Array<[string, number | undefined, string, string?]> = [
    ['education', details.educationScore, 'Education', 'education'],
    ['experience', details.experienceScore, 'Experience', 'experience'],
    ['skills', details.skillsScore, 'Skills', 'skills'],
    ['eligibility', details.eligibilityScore, 'Eligibility', 'eligibility'],
    ['roleRelevance', details.roleRelevance, 'Role relevance', undefined]
  ];
  for (const [key, score, label, weightKey] of pairs) {
    if (score == null) continue;
    map[key] = {
      label,
      score: toMatchPercent(score),
      weight: weightKey ? details.weights?.[weightKey] : 0
    };
  }
  return map;
}
