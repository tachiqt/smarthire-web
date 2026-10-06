/**
 * Client-side resume skill normalization (mirrors backend resumeSkillsNormalizer.js).
 * Ensures legacy IT-only buckets render with profession-appropriate categories.
 */

export interface SkillCategory {
  name: string;
  skills: string[];
}

export interface ResumeSkillData {
  professionalField?: string;
  skillsSectionTitle?: string;
  skillCategories?: SkillCategory[];
  coreCompetencies?: string[];
  technicalSkills?: Record<string, string[]>;
  personalInfo?: {
    professionalTitle?: string;
  };
  professionalSummary?: string;
  workExperience?: Array<{ position?: string; company?: string }>;
  education?: Array<{ degree?: string; institution?: string }>;
  metadata?: { targetIndustry?: string };
}

const LEGACY_TECH_LABELS: Record<string, string> = {
  programmingLanguages: 'Programming Languages',
  frameworksLibraries: 'Frameworks & Libraries',
  frameworks: 'Frameworks & Libraries',
  toolsPlatforms: 'Tools & Platforms',
  tools: 'Tools',
  platforms: 'Platforms',
  databases: 'Databases',
  other: 'Other Skills'
};

const HEALTHCARE_HINTS =
  /\b(nurse|nursing|rn|lpn|medical|clinical|healthcare|hospital|patient|physician|doctor|midwife|pharmac|therapist|caregiver|bsn|bs nursing)\b/i;

const IT_HINTS =
  /\b(software|developer|engineer|programmer|devops|full.?stack|frontend|backend|information technology|bsit|computer science|data scientist|cybersecurity|web developer)\b/i;

const EDUCATION_HINTS =
  /\b(teacher|professor|educator|instructor|faculty|teaching|education|pedagogy|school|university lecturer)\b/i;

const FINANCE_HINTS =
  /\b(accountant|finance|financial|auditor|bookkeeper|banking|investment|cpa)\b/i;

function uniqueStrings(items: unknown[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const item of items || []) {
    const text = String(item || '').trim();
    if (!text) continue;
    const key = text.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(text);
  }
  return out;
}

function collectText(resumeData: ResumeSkillData): string {
  const parts = [
    resumeData?.personalInfo?.professionalTitle,
    resumeData?.professionalSummary,
    ...(resumeData?.coreCompetencies || []),
    ...(resumeData?.workExperience || []).map(
      w => `${w.position || ''} ${w.company || ''}`
    ),
    ...(resumeData?.education || []).map(
      e => `${e.degree || ''} ${e.institution || ''}`
    )
  ];
  return parts.filter(Boolean).join(' ');
}

export function inferProfessionalField(
  resumeData: ResumeSkillData,
  explicitField?: string
): string {
  if (explicitField && String(explicitField).trim()) {
    return String(explicitField).trim();
  }

  const blob = collectText(resumeData);
  if (HEALTHCARE_HINTS.test(blob)) return 'Healthcare';
  if (IT_HINTS.test(blob)) return 'Information Technology';
  if (EDUCATION_HINTS.test(blob)) return 'Education';
  if (FINANCE_HINTS.test(blob)) return 'Finance';
  return 'General';
}

function defaultSkillsSectionTitle(field: string): string {
  if (field === 'Information Technology') return 'Technical Skills';
  return 'Skills';
}

function flattenLegacyTechnicalSkills(
  technicalSkills: Record<string, string[]>,
  field: string
): SkillCategory[] {
  if (field !== 'Information Technology') {
    const allSkills = uniqueStrings(
      Object.values(technicalSkills).flatMap(skills =>
        Array.isArray(skills) ? skills : []
      )
    );
    if (!allSkills.length) return [];
    return [{ name: 'Skills', skills: allSkills }];
  }

  const categories: SkillCategory[] = [];
  for (const [key, skills] of Object.entries(technicalSkills)) {
    const list = uniqueStrings(Array.isArray(skills) ? skills : []);
    if (!list.length) continue;
    categories.push({
      name:
        LEGACY_TECH_LABELS[key] ||
        key.replace(/([A-Z])/g, ' $1').trim(),
      skills: list
    });
  }
  return categories;
}

function convertLegacyToSkillCategories(
  resumeData: ResumeSkillData,
  field: string
): SkillCategory[] {
  const tech = resumeData?.technicalSkills || {};
  const isIt = field === 'Information Technology';

  if (!isIt) {
    const allSkills = uniqueStrings([
      ...(tech.programmingLanguages || []),
      ...(tech.frameworksLibraries || tech.frameworks || []),
      ...(tech.databases || []),
      ...(tech.toolsPlatforms || []),
      ...(tech.tools || []),
      ...(tech.platforms || []),
      ...(tech.other || [])
    ]);
    if (!allSkills.length) return [];
    return [{ name: 'Skills', skills: allSkills }];
  }

  const categories: SkillCategory[] = [];
  const programming = uniqueStrings(tech.programmingLanguages || []);
  const frameworks = uniqueStrings(
    tech.frameworksLibraries || tech.frameworks || []
  );
  const databases = uniqueStrings(tech.databases || []);
  const tools = uniqueStrings([
    ...(tech.toolsPlatforms || []),
    ...(tech.tools || []),
    ...(tech.platforms || [])
  ]);
  const other = uniqueStrings(tech.other || []);

  if (programming.length) {
    categories.push({ name: 'Programming Languages', skills: programming });
  }
  if (frameworks.length) {
    categories.push({ name: 'Frameworks & Libraries', skills: frameworks });
  }
  if (databases.length) {
    categories.push({ name: 'Databases', skills: databases });
  }
  if (tools.length) {
    categories.push({ name: 'Tools & Platforms', skills: tools });
  }
  if (other.length) {
    categories.push({ name: 'Other Technical Skills', skills: other });
  }

  return categories;
}

const IT_CATEGORY_PATTERN =
  /programming|language|framework|library|database|tool|platform|technical/i;

function finalizeCategories(
  categories: SkillCategory[],
  field: string
): SkillCategory[] {
  const filtered = categories.filter(cat => cat.name && cat.skills.length);
  if (field === 'Information Technology') return filtered;

  const allSkills = uniqueStrings(filtered.flatMap(cat => cat.skills));
  if (!allSkills.length) return [];

  const hasMeaningfulGroups = filtered.some(
    cat => cat.name !== 'Skills' && !IT_CATEGORY_PATTERN.test(cat.name)
  );
  if (hasMeaningfulGroups && filtered.length > 1) {
    return filtered.map(cat => ({
      name: IT_CATEGORY_PATTERN.test(cat.name) ? 'Skills' : cat.name,
      skills: cat.skills
    }));
  }

  return [{ name: 'Skills', skills: allSkills }];
}

function normalizeSkillCategories(rawCategories: unknown): SkillCategory[] {
  if (!Array.isArray(rawCategories)) return [];

  return rawCategories
    .map(cat => {
      const row = cat as { name?: string; category?: string; skills?: string[]; items?: string[] };
      return {
        name: String(row?.name || row?.category || '').trim(),
        skills: uniqueStrings(row?.skills || row?.items || [])
      };
    })
    .filter(cat => cat.name && cat.skills.length);
}

export function normalizeResumeSkills<T extends ResumeSkillData>(
  resumeData: T | null | undefined
): T | null | undefined {
  if (!resumeData || typeof resumeData !== 'object') {
    return resumeData;
  }

  const copy = { ...resumeData } as T & ResumeSkillData;
  const field = inferProfessionalField(
    copy,
    copy.professionalField || copy.metadata?.targetIndustry
  );

  let categories = normalizeSkillCategories(copy.skillCategories);

  if (!categories.length) {
    categories = convertLegacyToSkillCategories(copy, field);
  }

  if (!categories.length && copy.technicalSkills) {
    categories = flattenLegacyTechnicalSkills(copy.technicalSkills, field);
  }

  categories = finalizeCategories(categories, field);

  copy.professionalField = field;
  copy.skillsSectionTitle =
    field === 'Information Technology'
      ? copy.skillsSectionTitle?.trim() || 'Technical Skills'
      : 'Skills';
  copy.skillCategories = categories;

  return copy as T;
}

export function shouldHideSkillSubgroups(categories: SkillCategory[]): boolean {
  return (
    categories.length === 1 &&
    (categories[0].name === 'Skills' || categories[0].name === '')
  );
}

export function getSkillCategories(resumeData: ResumeSkillData): SkillCategory[] {
  const normalized = normalizeResumeSkills(resumeData);
  return normalized?.skillCategories || [];
}

export function getSkillsSectionTitle(resumeData: ResumeSkillData): string {
  const normalized = normalizeResumeSkills(resumeData);
  return normalized?.skillsSectionTitle || 'Skills';
}

export function countAllSkills(resumeData: ResumeSkillData): number {
  const normalized = normalizeResumeSkills(resumeData);
  const fromCategories = (normalized?.skillCategories || []).flatMap(
    cat => cat.skills
  );
  const fromCompetencies = normalized?.coreCompetencies || [];
  return uniqueStrings([...fromCategories, ...fromCompetencies]).length;
}

export function usesLegacySkillFormat(resumeData: ResumeSkillData): boolean {
  if (!resumeData) return false;
  const hasCategories =
    Array.isArray(resumeData.skillCategories) &&
    resumeData.skillCategories.length > 0;
  const hasLegacyTech = resumeData.technicalSkills
    ? Object.values(resumeData.technicalSkills).some(
        skills => Array.isArray(skills) && skills.length > 0
      )
    : false;
  return !hasCategories && hasLegacyTech;
}
