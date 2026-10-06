import { describe, expect, it } from 'vitest';
import {
  countAllSkills,
  getSkillCategories,
  getSkillsSectionTitle,
  inferProfessionalField,
  normalizeResumeSkills,
  shouldHideSkillSubgroups,
  usesLegacySkillFormat
} from '@/lib/resume-skills';

describe('resume-skills', () => {
  it('inferProfessionalField uses explicit field then text hints', () => {
    expect(
      inferProfessionalField({ professionalSummary: 'nurse at hospital' })
    ).toBe('Healthcare');
    expect(
      inferProfessionalField({
        personalInfo: { professionalTitle: 'Software Developer' }
      })
    ).toBe('Information Technology');
    expect(
      inferProfessionalField({ professionalSummary: 'classroom teacher' })
    ).toBe('Education');
    expect(
      inferProfessionalField({ professionalSummary: 'CPA accountant' })
    ).toBe('Finance');
    expect(inferProfessionalField({}, 'Custom Field')).toBe('Custom Field');
    expect(inferProfessionalField({})).toBe('General');
  });

  it('normalizeResumeSkills converts legacy IT buckets', () => {
    const normalized = normalizeResumeSkills({
      personalInfo: { professionalTitle: 'Full Stack Developer' },
      technicalSkills: {
        programmingLanguages: ['TypeScript', 'typescript', ''],
        frameworks: ['React'],
        databases: ['MongoDB']
      }
    });
    expect(normalized?.professionalField).toBe('Information Technology');
    expect(normalized?.skillsSectionTitle).toBe('Technical Skills');
    expect(normalized?.skillCategories?.map(c => c.name)).toEqual([
      'Programming Languages',
      'Frameworks & Libraries',
      'Databases'
    ]);
    expect(normalized?.skillCategories?.[0].skills).toEqual(['TypeScript']);
  });

  it('normalizeResumeSkills collapses non-IT legacy skills', () => {
    const normalized = normalizeResumeSkills({
      professionalSummary: 'Registered nurse',
      technicalSkills: {
        programmingLanguages: ['Patient Care'],
        other: ['IV Therapy']
      }
    });
    expect(normalized?.professionalField).toBe('Healthcare');
    expect(normalized?.skillsSectionTitle).toBe('Skills');
    expect(normalized?.skillCategories).toEqual([
      { name: 'Skills', skills: ['Patient Care', 'IV Therapy'] }
    ]);
  });

  it('helpers for categories, titles, counts, and legacy detection', () => {
    expect(shouldHideSkillSubgroups([{ name: 'Skills', skills: ['A'] }])).toBe(
      true
    );
    expect(
      shouldHideSkillSubgroups([
        { name: 'Programming Languages', skills: ['TS'] },
        { name: 'Databases', skills: ['Mongo'] }
      ])
    ).toBe(false);

    const resume = {
      professionalSummary: 'software engineer',
      skillCategories: [
        { name: 'Programming Languages', skills: ['Go', 'Rust'] }
      ],
      coreCompetencies: ['Leadership', 'Go']
    };
    expect(getSkillCategories(resume).length).toBe(1);
    expect(getSkillsSectionTitle(resume)).toBe('Technical Skills');
    expect(countAllSkills(resume)).toBe(3);

    expect(
      usesLegacySkillFormat({
        technicalSkills: { programmingLanguages: ['Java'] }
      })
    ).toBe(true);
    expect(usesLegacySkillFormat(resume)).toBe(false);
    expect(normalizeResumeSkills(null)).toBeNull();
  });
});
