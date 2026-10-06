'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Download,
  Eye,
  FileText,
  Globe,
  Mail,
  Phone,
  MapPin,
  Calendar,
  Award,
  GraduationCap,
  Briefcase,
  Users,
  Target,
  Star,
  TrendingUp,
  CheckCircle,
  ExternalLink,
  Copy,
  Share2,
  Settings,
  Palette,
  Type,
  Layout,
  FileImage,
  FileCode,
  FileType,
  FileDown
} from 'lucide-react';
import { toast } from 'sonner';
import {
  countAllSkills,
  getSkillCategories,
  getSkillsSectionTitle,
  normalizeResumeSkills,
  shouldHideSkillSubgroups,
  usesLegacySkillFormat
} from '@/lib/resume-skills';

interface ResumeViewerProps {
  resumeData: any;
  metadata?: any;
  onClose?: () => void;
  defaultTab?: string;
}

function buildAtsImprovementPlan(resumeData: any) {
  const opt = resumeData?.atsOptimization || {};
  const suggestions: { priority: 'high' | 'medium' | 'low'; title: string; detail: string }[] =
    [];

  const aiSuggestions: string[] = Array.isArray(opt.suggestions)
    ? opt.suggestions.filter(Boolean)
    : [];

  aiSuggestions.forEach(s => {
    suggestions.push({
      priority: 'high',
      title: 'AI recommendation',
      detail: s
    });
  });

  const contact = resumeData?.personalInfo || {};
  if (!contact.email) {
    suggestions.push({
      priority: 'high',
      title: 'Add a professional email',
      detail:
        'ATS and recruiters need an email field at the top of your resume. Missing contact blocks many automated pipelines.'
    });
  }
  if (!contact.phone) {
    suggestions.push({
      priority: 'medium',
      title: 'Include a phone number',
      detail:
        'Many employers filter or call candidates quickly. A clear phone line improves reachability after ATS shortlisting.'
    });
  }
  if (!resumeData?.professionalSummary || resumeData.professionalSummary.length < 80) {
    suggestions.push({
      priority: 'high',
      title: 'Strengthen your professional summary',
      detail:
        'Write 3–5 sentences covering your target role, years of experience, top skills, and one measurable outcome. ATS systems heavily weight this section for keyword matches.'
    });
  }
  if (!(resumeData?.workExperience || []).length) {
    suggestions.push({
      priority: 'high',
      title: 'Add work experience entries',
      detail:
        'Without dated roles, ATS match scores drop sharply. List position, company, dates, and 3–6 achievement bullets with metrics where possible.'
    });
  } else {
    const thinBullets = (resumeData.workExperience || []).filter(
      (w: any) => !(w.achievements || []).length
    );
    if (thinBullets.length) {
      suggestions.push({
        priority: 'high',
        title: 'Add achievement bullets under experience',
        detail: `${thinBullets.length} role(s) have no achievements. Prefer “Action + metric + result” (e.g. “Reduced inference latency 35% using …”).`
      });
    }
  }
  if (!(resumeData?.education || []).length) {
    suggestions.push({
      priority: 'medium',
      title: 'List education clearly',
      detail:
        'Include degree, school, and graduation year. For computing roles, list BS Information Technology / related fields so ATS does not under-score your background.'
    });
  }
  const techCount = countAllSkills(resumeData);
  if (techCount < 5) {
    suggestions.push({
      priority: 'medium',
      title: 'Expand professional skills keywords',
      detail:
        'Add tools and skills you actually used in your field. ATS keyword matching prefers exact skill names over soft descriptions.'
    });
  }
  if (!(resumeData?.coreCompetencies || []).length) {
    suggestions.push({
      priority: 'low',
      title: 'Add core competencies',
      detail:
        'A short list of 6–12 role phrases (e.g. Generative AI, Model Deployment) helps recency and industry keyword density.'
    });
  }
  if (!(resumeData?.certifications || []).length) {
    suggestions.push({
      priority: 'low',
      title: 'Certifications boost credibility',
      detail:
        'If you have cloud, security, or vendor certs, add name + issuer + year. They are easy ATS keywords and help ranking for technical openings.'
    });
  }
  const score = opt.atsScore ?? 0;
  if (score > 0 && score < 80) {
    suggestions.push({
      priority: 'medium',
      title: 'Aim for 80+ ATS score before applying',
      detail:
        'Scores under 80 often mean missing sections or weak keywords. Reprocess after edits so the structured ATS resume updates.'
    });
  }

  // de-dupe by detail text
  const seen = new Set<string>();
  return suggestions.filter(s => {
    const key = s.detail.slice(0, 80);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

export function ResumeViewer({
  resumeData: rawResumeData,
  metadata,
  onClose,
  defaultTab = 'preview'
}: ResumeViewerProps) {
  const [activeTab, setActiveTab] = useState(defaultTab);
  const resumeData = useMemo(
    () => normalizeResumeSkills(rawResumeData) || rawResumeData,
    [rawResumeData]
  );
  const skillCategories = useMemo(
    () => getSkillCategories(resumeData),
    [resumeData]
  );
  const skillsSectionTitle = useMemo(
    () => getSkillsSectionTitle(resumeData),
    [resumeData]
  );
  const legacySkillFormat = useMemo(
    () => usesLegacySkillFormat(rawResumeData),
    [rawResumeData]
  );
  const flatSkillsLayout = useMemo(
    () => shouldHideSkillSubgroups(skillCategories),
    [skillCategories]
  );
  const improvementPlan = useMemo(
    () => buildAtsImprovementPlan(resumeData),
    [resumeData]
  );

  useEffect(() => {
    if (defaultTab) setActiveTab(defaultTab);
  }, [defaultTab, resumeData]);

  if (!resumeData) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-center">
          <FileText className="h-16 w-16 text-gray-400 mx-auto mb-4" />
          <p className="text-gray-600">No resume data available</p>
        </div>
      </div>
    );
  }

  const formatDate = (dateString: string) => {
    if (!dateString) return '';
    try {
      return new Date(dateString).toLocaleDateString('en-US', {
        month: 'short',
        year: 'numeric'
      });
    } catch {
      return dateString;
    }
  };

  const getATSColor = (score: number) => {
    if (score >= 80) return 'text-green-600 bg-green-100';
    if (score >= 60) return 'text-yellow-600 bg-yellow-100';
    return 'text-red-600 bg-red-100';
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    toast.success('Copied to clipboard');
  };

  const generateResumeContent = () => {
    return `
      <div class="header">
        <div class="name">${
          resumeData.personalInfo?.fullName || 'Your Name'
        }</div>
        <div class="title">${
          resumeData.personalInfo?.professionalTitle || 'Professional Title'
        }</div>
        <div class="contact">
          ${
            resumeData.personalInfo?.email
              ? `<span>📧 ${resumeData.personalInfo.email}</span>`
              : ''
          }
          ${
            resumeData.personalInfo?.phone
              ? `<span>📞 ${resumeData.personalInfo.phone}</span>`
              : ''
          }
          ${
            resumeData.personalInfo?.address
              ? `<span>📍 ${resumeData.personalInfo.address}</span>`
              : ''
          }
        </div>
      </div>

      ${
        resumeData.professionalSummary
          ? `
        <div class="section">
          <div class="section-title">Professional Summary</div>
          <p>${resumeData.professionalSummary}</p>
        </div>
      `
          : ''
      }

      ${
        resumeData.coreCompetencies && resumeData.coreCompetencies.length > 0
          ? `
        <div class="section">
          <div class="section-title">Core Competencies</div>
          <div class="skills">
            ${resumeData.coreCompetencies
              .map(skill => `<span class="skill">${skill}</span>`)
              .join('')}
          </div>
        </div>
      `
          : ''
      }

      ${
        resumeData.workExperience && resumeData.workExperience.length > 0
          ? `
        <div class="section">
          <div class="section-title">Work Experience</div>
          ${resumeData.workExperience
            .map(
              work => `
            <div class="experience-item">
              <div class="job-title">${work.position || 'Position'}</div>
              <div class="company">${work.company || 'Company'}</div>
              <div class="date">${work.startDate || 'Start'} - ${
                work.endDate || 'Present'
              }</div>
              ${
                work.achievements && work.achievements.length > 0
                  ? `
                <ul class="achievements">
                  ${work.achievements
                    .map(achievement => `<li>${achievement}</li>`)
                    .join('')}
                </ul>
              `
                  : ''
              }
            </div>
          `
            )
            .join('')}
        </div>
      `
          : ''
      }

      ${
        resumeData.education && resumeData.education.length > 0
          ? `
        <div class="section">
          <div class="section-title">Education</div>
          ${resumeData.education
            .map(
              edu => `
            <div class="education-item">
              <div class="job-title">${edu.degree || 'Degree'}</div>
              <div class="company">${edu.institution || 'Institution'}</div>
              <div class="date">${edu.graduationYear || 'Year'}</div>
            </div>
          `
            )
            .join('')}
        </div>
      `
          : ''
      }

      ${
        skillCategories.length > 0
          ? `
        <div class="section">
          <div class="section-title">${skillsSectionTitle}</div>
          ${
            flatSkillsLayout
              ? `<p>${skillCategories[0].skills.join(', ')}</p>`
              : skillCategories
                  .map(
                    cat => `
            <div style="margin-bottom:8px">
              <strong>${cat.name}:</strong>
              ${cat.skills.join(', ')}
            </div>`
                  )
                  .join('')
          }
        </div>
      `
          : ''
      }

      ${
        resumeData.certifications && resumeData.certifications.length > 0
          ? `
        <div class="section">
          <div class="section-title">Certifications</div>
          ${resumeData.certifications
            .map(
              cert => `
            <div class="education-item">
              <div class="job-title">${cert.name || 'Certification'}</div>
              <div class="company">${cert.issuer || 'Issuer'}${
                cert.credentialId ? ` · ID: ${cert.credentialId}` : ''
              }</div>
              <div class="date">${cert.dateObtained || cert.date || 'Date'}${
                cert.expiryDate ? ` · Expires: ${cert.expiryDate}` : ''
              }</div>
            </div>
          `
            )
            .join('')}
        </div>
      `
          : ''
      }

      ${
        resumeData.projects && resumeData.projects.length > 0
          ? `
        <div class="section">
          <div class="section-title">Projects</div>
          ${resumeData.projects
            .map(project => {
              const name =
                typeof project === 'string'
                  ? project.split(/[:\-–]/)[0]?.trim() || 'Project'
                  : project.name || project.title || 'Project';
              const lists = [
                project?.bullets,
                project?.achievements,
                project?.highlights
              ].filter(Array.isArray);
              let bullets = lists.flat().map(String).filter(Boolean);
              if (!bullets.length) {
                const text =
                  typeof project === 'string'
                    ? project
                    : project.description || project.summary || '';
                if (text) {
                  const parts = String(text)
                    .split(/\n|•|;|(?<=\.)\s+(?=[A-Z])/)
                    .map(s => s.replace(/^[-*]\s*/, '').trim())
                    .filter(s => s.length > 8);
                  bullets = parts.length > 1 ? parts : [String(text).trim()];
                }
              }
              const tech = Array.isArray(project?.technologies)
                ? project.technologies.join(', ')
                : '';
              return `
            <div class="education-item">
              <div class="job-title">${name}</div>
              ${tech ? `<div class="company">${tech}</div>` : ''}
              ${
                bullets.length
                  ? `<ul class="achievements">${bullets
                      .map(b => `<li>${b}</li>`)
                      .join('')}</ul>`
                  : ''
              }
            </div>`;
            })
            .join('')}
        </div>
      `
          : ''
      }
    `;
  };

  const generateTextResume = () => {
    let text = '';

    // Header
    text += `${resumeData.personalInfo?.fullName || 'Your Name'}\n`;
    text += `${
      resumeData.personalInfo?.professionalTitle || 'Professional Title'
    }\n`;
    text += `${'='.repeat(50)}\n\n`;

    // Contact Info
    if (resumeData.personalInfo?.email)
      text += `Email: ${resumeData.personalInfo.email}\n`;
    if (resumeData.personalInfo?.phone)
      text += `Phone: ${resumeData.personalInfo.phone}\n`;
    if (resumeData.personalInfo?.address)
      text += `Address: ${resumeData.personalInfo.address}\n`;
    text += '\n';

    // Professional Summary
    if (resumeData.professionalSummary) {
      text += `PROFESSIONAL SUMMARY\n`;
      text += `${'-'.repeat(20)}\n`;
      text += `${resumeData.professionalSummary}\n\n`;
    }

    // Core Competencies
    if (resumeData.coreCompetencies && resumeData.coreCompetencies.length > 0) {
      text += `CORE COMPETENCIES\n`;
      text += `${'-'.repeat(20)}\n`;
      text += `${resumeData.coreCompetencies.join(' • ')}\n\n`;
    }

    // Work Experience
    if (resumeData.workExperience && resumeData.workExperience.length > 0) {
      text += `WORK EXPERIENCE\n`;
      text += `${'-'.repeat(20)}\n`;
      resumeData.workExperience.forEach(work => {
        text += `${work.position || 'Position'}\n`;
        text += `${work.company || 'Company'} | ${
          work.startDate || 'Start'
        } - ${work.endDate || 'Present'}\n`;
        if (work.achievements && work.achievements.length > 0) {
          work.achievements.forEach(achievement => {
            text += `• ${achievement}\n`;
          });
        }
        text += '\n';
      });
    }

    // Education
    if (resumeData.education && resumeData.education.length > 0) {
      text += `EDUCATION\n`;
      text += `${'-'.repeat(20)}\n`;
      resumeData.education.forEach(edu => {
        text += `${edu.degree || 'Degree'}\n`;
        text += `${edu.institution || 'Institution'} | ${
          edu.graduationYear || 'Year'
        }\n`;
        if (edu.honors) text += `Honors: ${edu.honors}\n`;
        text += '\n';
      });
    }

    // Certifications
    if (resumeData.certifications && resumeData.certifications.length > 0) {
      text += `CERTIFICATIONS\n`;
      text += `${'-'.repeat(20)}\n`;
      resumeData.certifications.forEach(cert => {
        text += `${cert.name || 'Certification'}\n`;
        text += `${cert.issuer || 'Issuer'} | ${cert.dateObtained || 'Date'}\n`;
        if (cert.expiryDate) text += `Expires: ${cert.expiryDate}\n`;
        text += '\n';
      });
    }

    return text;
  };

  return (
    <div className="mx-auto w-full max-w-none px-4 py-5 md:px-8 md:py-6">
      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="mb-5 grid h-11 w-full max-w-xl grid-cols-3 rounded-xl bg-muted/70 p-1">
          <TabsTrigger
            value="preview"
            className="gap-2 rounded-lg data-[state=active]:bg-background data-[state=active]:shadow-sm">
            <Eye className="h-4 w-4" />
            Preview
          </TabsTrigger>
          <TabsTrigger
            value="formatted"
            className="gap-2 rounded-lg data-[state=active]:bg-background data-[state=active]:shadow-sm">
            <FileText className="h-4 w-4" />
            Formatted
          </TabsTrigger>
          <TabsTrigger
            value="optimization"
            className="gap-2 rounded-lg data-[state=active]:bg-background data-[state=active]:shadow-sm">
            <TrendingUp className="h-4 w-4" />
            ATS Analysis
          </TabsTrigger>
        </TabsList>

        {/* Preview Tab */}
        <TabsContent value="preview" className="mt-0 space-y-6">
          <div className="rounded-2xl border border-border/70 bg-white p-6 shadow-sm md:p-10">
            {/* Personal Information */}
            <div className="text-center mb-8">
              <h1 className="text-3xl font-bold text-gray-900 mb-2">
                {resumeData.personalInfo?.fullName || 'Your Name'}
              </h1>
              <p className="text-xl text-blue-600 font-medium mb-4">
                {resumeData.personalInfo?.professionalTitle ||
                  'Professional Title'}
              </p>
              <div className="flex justify-center gap-6 text-sm text-gray-600">
                {resumeData.personalInfo?.email && (
                  <div className="flex items-center gap-1">
                    <Mail className="h-4 w-4" />
                    {resumeData.personalInfo.email}
                  </div>
                )}
                {resumeData.personalInfo?.phone && (
                  <div className="flex items-center gap-1">
                    <Phone className="h-4 w-4" />
                    {resumeData.personalInfo.phone}
                  </div>
                )}
                {resumeData.personalInfo?.address && (
                  <div className="flex items-center gap-1">
                    <MapPin className="h-4 w-4" />
                    {resumeData.personalInfo.address}
                  </div>
                )}
              </div>
            </div>

            <Separator className="my-6" />

            {/* Professional Summary */}
            {resumeData.professionalSummary && (
              <div className="mb-6">
                <h2 className="text-xl font-semibold text-gray-900 mb-3 flex items-center gap-2">
                  <Target className="h-5 w-5 text-blue-600" />
                  Professional Summary
                </h2>
                <p className="text-gray-700 leading-relaxed">
                  {resumeData.professionalSummary}
                </p>
              </div>
            )}

            {/* Core Competencies */}
            {resumeData.coreCompetencies &&
              resumeData.coreCompetencies.length > 0 && (
                <div className="mb-6">
                  <h2 className="text-xl font-semibold text-gray-900 mb-3 flex items-center gap-2">
                    <Star className="h-5 w-5 text-blue-600" />
                    Core Competencies
                  </h2>
                  <div className="flex flex-wrap gap-2">
                    {resumeData.coreCompetencies.map(
                      (skill: string, index: number) => (
                        <Badge
                          key={index}
                          variant="secondary"
                          className="px-3 py-1">
                          {skill}
                        </Badge>
                      )
                    )}
                  </div>
                </div>
              )}

            {/* Professional Skills */}
            {skillCategories.length > 0 && (
              <div className="mb-6">
                <h2 className="text-xl font-semibold text-gray-900 mb-3 flex items-center gap-2">
                  <Settings className="h-5 w-5 text-blue-600" />
                  {skillsSectionTitle}
                </h2>
                {flatSkillsLayout ? (
                  <div className="flex flex-wrap gap-1">
                    {skillCategories[0].skills.map(
                      (skill: string, skillIndex: number) => (
                        <Badge
                          key={skillIndex}
                          variant="outline"
                          className="text-xs">
                          {skill}
                        </Badge>
                      )
                    )}
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {skillCategories.map((category, index) => (
                      <div
                        key={`${category.name}-${index}`}
                        className="space-y-2">
                        <h3 className="font-medium text-gray-800">
                          {category.name}
                        </h3>
                        <div className="flex flex-wrap gap-1">
                          {category.skills.map(
                            (skill: string, skillIndex: number) => (
                              <Badge
                                key={skillIndex}
                                variant="outline"
                                className="text-xs">
                                {skill}
                              </Badge>
                            )
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Work Experience */}
            {resumeData.workExperience &&
              resumeData.workExperience.length > 0 && (
                <div className="mb-6">
                  <h2 className="text-xl font-semibold text-gray-900 mb-3 flex items-center gap-2">
                    <Briefcase className="h-5 w-5 text-blue-600" />
                    Work Experience
                  </h2>
                  <div className="space-y-4">
                    {resumeData.workExperience.map(
                      (work: any, index: number) => (
                        <div
                          key={index}
                          className="border-l-4 border-blue-200 pl-4">
                          <div className="flex justify-between items-start mb-2">
                            <div>
                              <h3 className="font-semibold text-gray-900">
                                {work.position}
                              </h3>
                              <p className="text-gray-700">{work.company}</p>
                              <p className="text-sm text-gray-600">
                                {work.location}
                              </p>
                            </div>
                            <div className="text-right text-sm text-gray-600">
                              <p>
                                {work.startDate} - {work.endDate}
                              </p>
                              {work.isCurrentRole && (
                                <Badge variant="secondary" className="text-xs">
                                  Current
                                </Badge>
                              )}
                            </div>
                          </div>
                          {work.achievements &&
                            work.achievements.length > 0 && (
                              <ul className="list-disc list-inside space-y-1 text-sm text-gray-700">
                                {work.achievements.map(
                                  (achievement: string, idx: number) => (
                                    <li key={idx}>{achievement}</li>
                                  )
                                )}
                              </ul>
                            )}
                        </div>
                      )
                    )}
                  </div>
                </div>
              )}

            {/* Education */}
            {resumeData.education && resumeData.education.length > 0 && (
              <div className="mb-6">
                <h2 className="text-xl font-semibold text-gray-900 mb-3 flex items-center gap-2">
                  <GraduationCap className="h-5 w-5 text-blue-600" />
                  Education
                </h2>
                <div className="space-y-3">
                  {resumeData.education.map((edu: any, index: number) => (
                    <div
                      key={index}
                      className="flex justify-between items-start">
                      <div>
                        <h3 className="font-semibold text-gray-900">
                          {edu.degree}
                        </h3>
                        <p className="text-gray-700">{edu.institution}</p>
                        <p className="text-sm text-gray-600">{edu.location}</p>
                        {edu.honors && (
                          <Badge variant="secondary" className="text-xs mt-1">
                            {edu.honors}
                          </Badge>
                        )}
                      </div>
                      <p className="text-sm text-gray-600">
                        {edu.graduationYear}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Certifications */}
            {resumeData.certifications &&
              resumeData.certifications.length > 0 && (
                <div className="mb-6">
                  <h2 className="text-xl font-semibold text-gray-900 mb-3 flex items-center gap-2">
                    <Award className="h-5 w-5 text-blue-600" />
                    Certifications
                  </h2>
                  <div className="space-y-2">
                    {resumeData.certifications.map(
                      (cert: any, index: number) => (
                        <div
                          key={index}
                          className="flex justify-between items-center">
                          <div>
                            <h3 className="font-medium text-gray-900">
                              {cert.name}
                            </h3>
                            <p className="text-sm text-gray-600">
                              {cert.issuer}
                            </p>
                          </div>
                          <div className="text-right text-sm text-gray-600">
                            <p>{cert.dateObtained}</p>
                            {cert.expiryDate && (
                              <p>Expires: {cert.expiryDate}</p>
                            )}
                          </div>
                        </div>
                      )
                    )}
                  </div>
                </div>
              )}

            {/* Projects */}
            {resumeData.projects && resumeData.projects.length > 0 && (
              <div className="mb-6">
                <h2 className="text-xl font-semibold text-gray-900 mb-3 flex items-center gap-2">
                  <FileCode className="h-5 w-5 text-blue-600" />
                  Projects
                </h2>
                <div className="space-y-4">
                  {resumeData.projects.map((project: any, index: number) => {
                    const name =
                      typeof project === 'string'
                        ? project.split(/[:\-–]/)[0]?.trim() || 'Project'
                        : project?.name ||
                          project?.title ||
                          project?.projectName ||
                          'Project';
                    const meta =
                      typeof project === 'object' && project
                        ? [
                            project.role,
                            Array.isArray(project.technologies)
                              ? project.technologies.join(', ')
                              : project.techStack || project.stack,
                            project.date || project.year || project.period
                          ]
                            .filter(Boolean)
                            .join(' · ')
                        : '';
                    const bullets = (() => {
                      if (typeof project === 'string') {
                        return project
                          .split(/\n|•|;/)
                          .map(s => s.replace(/^[-*]\s*/, '').trim())
                          .filter(Boolean)
                          .slice(1);
                      }
                      const lists = [
                        project?.bullets,
                        project?.achievements,
                        project?.highlights,
                        project?.keyPoints,
                        project?.details
                      ].filter(Array.isArray) as string[][];
                      const fromLists = lists
                        .flat()
                        .map(s => String(s).trim())
                        .filter(Boolean);
                      if (fromLists.length) return fromLists;
                      const text =
                        project?.description ||
                        project?.summary ||
                        project?.overview ||
                        '';
                      if (!text) return [];
                      const parts = String(text)
                        .split(/\n|•|;|(?<=\.)\s+(?=[A-Z])/)
                        .map(s => s.replace(/^[-*]\s*/, '').trim())
                        .filter(s => s.length > 8);
                      return parts.length > 1 ? parts : [String(text).trim()];
                    })();

                    return (
                      <div
                        key={index}
                        className="border-l-4 border-teal-200 pl-4">
                        <h3 className="font-semibold text-gray-900">{name}</h3>
                        {meta && (
                          <p className="text-sm text-teal-700 font-medium">
                            {meta}
                          </p>
                        )}
                        {bullets.length > 0 && (
                          <ul className="mt-2 list-disc list-inside space-y-1 text-sm text-gray-700">
                            {bullets.map((b, i) => (
                              <li key={i}>{b}</li>
                            ))}
                          </ul>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </TabsContent>

        {/* Formatted Tab */}
        <TabsContent value="formatted" className="space-y-6">
          <Card className="group hover:shadow-xl transition-all duration-300 bg-white/80 backdrop-blur-xl border border-white/50 shadow-lg hover:-translate-y-1">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 bg-gradient-to-r from-gray-900 to-gray-700 bg-clip-text text-transparent">
                <FileType className="h-5 w-5 text-blue-600" />
                Formatted View
              </CardTitle>
              <CardDescription>
                Clean, ATS-friendly format ready for applications
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="bg-white/60 backdrop-blur-sm border border-white/50 p-6 rounded-xl font-mono text-sm shadow-lg">
                <pre className="whitespace-pre-wrap">
                  {`${resumeData.personalInfo?.fullName || 'Your Name'}
${resumeData.personalInfo?.professionalTitle || 'Professional Title'}
${resumeData.personalInfo?.email || ''} | ${
                    resumeData.personalInfo?.phone || ''
                  } | ${resumeData.personalInfo?.address || ''}

PROFESSIONAL SUMMARY
${resumeData.professionalSummary || ''}

CORE COMPETENCIES
${
  resumeData.coreCompetencies?.length
    ? resumeData.coreCompetencies
        .map((s: string, i: number) =>
          i % 2 === 0
            ? `• ${s}${
                resumeData.coreCompetencies[i + 1]
                  ? `          • ${resumeData.coreCompetencies[i + 1]}`
                  : ''
              }`
            : null
        )
        .filter(Boolean)
        .join('\n')
    : ''
}

${skillsSectionTitle.toUpperCase()}
${
  flatSkillsLayout
    ? skillCategories[0]?.skills.join(', ') || ''
    : skillCategories
        .map(cat => `${cat.name}: ${cat.skills.join(', ')}`)
        .join('\n')
}

WORK EXPERIENCE
${
  resumeData.workExperience
    ?.map(
      (work: any) =>
        `${work.position} | ${work.company} | ${work.startDate} - ${
          work.endDate
        }
${work.location}
${
  work.achievements
    ?.map((achievement: string) => `• ${achievement}`)
    .join('\n') || ''
}`
    )
    .join('\n\n') || ''
}

EDUCATION
${
  resumeData.education
    ?.map(
      (edu: any) =>
        `${edu.degree} | ${edu.institution} | ${edu.graduationYear}
${edu.location}${edu.honors ? ` | ${edu.honors}` : ''}`
    )
    .join('\n') || ''
}

CERTIFICATIONS
${
  resumeData.certifications
    ?.map(
      (cert: any) =>
        `${cert.name} | ${cert.issuer} | ${cert.dateObtained}${
          cert.expiryDate ? ` | Expires: ${cert.expiryDate}` : ''
        }`
    )
    .join('\n') || ''
}`}
                </pre>
              </div>
              <div className="flex gap-2 mt-4">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => copyToClipboard('formatted')}
                  className="bg-white/60 backdrop-blur-sm border-white/50 hover:bg-white/80 hover:shadow-lg transition-all duration-300">
                  <Copy className="h-4 w-4 mr-2" />
                  Copy Text
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => downloadResume('TXT')}
                  className="bg-white/60 backdrop-blur-sm border-white/50 hover:bg-white/80 hover:shadow-lg transition-all duration-300">
                  <FileDown className="h-4 w-4 mr-2" />
                  Download TXT
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Raw Data Tab */}
        <TabsContent value="raw" className="space-y-6">
          <Card className="group hover:shadow-xl transition-all duration-300 bg-white/80 backdrop-blur-xl border border-white/50 shadow-lg hover:-translate-y-1">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 bg-gradient-to-r from-gray-900 to-gray-700 bg-clip-text text-transparent">
                <FileCode className="h-5 w-5 text-blue-600" />
                Raw JSON Data
              </CardTitle>
              <CardDescription>
                Complete resume data structure for developers
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="bg-gray-900/90 backdrop-blur-sm text-green-400 p-6 rounded-xl overflow-auto max-h-96 shadow-lg border border-gray-700/50">
                <pre className="text-sm">
                  {JSON.stringify(resumeData, null, 2)}
                </pre>
              </div>
              <div className="flex gap-2 mt-4">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    copyToClipboard(JSON.stringify(resumeData, null, 2))
                  }
                  className="bg-white/60 backdrop-blur-sm border-white/50 hover:bg-white/80 hover:shadow-lg transition-all duration-300">
                  <Copy className="h-4 w-4 mr-2" />
                  Copy JSON
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => downloadResume('JSON')}
                  className="bg-white/60 backdrop-blur-sm border-white/50 hover:bg-white/80 hover:shadow-lg transition-all duration-300">
                  <FileDown className="h-4 w-4 mr-2" />
                  Download JSON
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* ATS Analysis Tab */}
        <TabsContent value="optimization" className="mt-0 space-y-5">
          {(() => {
            const opt = resumeData.atsOptimization || {};
            const score = Number(opt.atsScore ?? metadata?.atsScore ?? 0) || 0;
            const keywords: string[] = Array.isArray(opt.industryKeywords)
              ? opt.industryKeywords.filter(Boolean)
              : [];
            const density = opt.keywordDensity;
            const densityLabel =
              typeof density === 'string'
                ? density
                : density?.primary?.length || density?.secondary?.length
                  ? 'Structured'
                  : keywords.length > 8
                    ? 'Strong'
                    : keywords.length > 3
                      ? 'Moderate'
                      : 'Low';
            const primaryKw: string[] = Array.isArray(density?.primary)
              ? density.primary
              : [];
            const secondaryKw: string[] = Array.isArray(density?.secondary)
              ? density.secondary
              : [];
            const work = resumeData.workExperience || [];
            const edu = resumeData.education || [];
            const certs = resumeData.certifications || [];
            const projects = resumeData.projects || [];
            const tech = countAllSkills(resumeData);
            const checklist = [
              {
                label: 'Contact email',
                ok: !!resumeData.personalInfo?.email
              },
              {
                label: 'Phone number',
                ok: !!resumeData.personalInfo?.phone
              },
              {
                label: 'Professional title',
                ok: !!resumeData.personalInfo?.professionalTitle
              },
              {
                label: 'Summary (≥ 80 chars)',
                ok: (resumeData.professionalSummary || '').length >= 80
              },
              {
                label: 'Work experience (≥ 1)',
                ok: work.length >= 1
              },
              {
                label: 'Achievement bullets',
                ok: work.some((w: any) => (w.achievements || []).length > 0)
              },
              {
                label: 'Education',
                ok: edu.length >= 1
              },
              {
                label: 'Professional skills (≥ 5)',
                ok: tech >= 5
              },
              {
                label: 'Industry keywords (≥ 5)',
                ok: keywords.length >= 5
              },
              {
                label: 'ATS score ≥ 80',
                ok: score >= 80
              }
            ];
            const passed = checklist.filter(c => c.ok).length;
            const high = improvementPlan.filter(i => i.priority === 'high');
            const medium = improvementPlan.filter(i => i.priority === 'medium');
            const low = improvementPlan.filter(i => i.priority === 'low');

            return (
              <div className="space-y-5">
                <div className="grid gap-4 lg:grid-cols-[1.1fr_0.9fr]">
                  <div className="rounded-2xl border bg-white p-6 shadow-sm">
                    <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                      Overall ATS compatibility
                    </p>
                    <div className="mt-2 flex items-end gap-3">
                      <span className="text-5xl font-bold tabular-nums tracking-tight text-foreground">
                        {score}
                      </span>
                      <span className="mb-1.5 text-muted-foreground">/ 100</span>
                      <Badge
                        className={`mb-1.5 ml-auto ${getATSColor(score)}`}>
                        {score >= 80
                          ? 'Strong'
                          : score >= 60
                            ? 'Good'
                            : 'Needs work'}
                      </Badge>
                    </div>
                    <div className="mt-4 h-2.5 overflow-hidden rounded-full bg-slate-100">
                      <div
                        className={`h-full rounded-full ${
                          score >= 80
                            ? 'bg-emerald-500'
                            : score >= 60
                              ? 'bg-amber-500'
                              : 'bg-red-500'
                        }`}
                        style={{ width: `${Math.min(100, score)}%` }}
                      />
                    </div>
                    <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
                      This score estimates how cleanly parsers can extract your
                      contact info, jobs, education, and skills — and how well
                      keyword phrases match common job postings. It is guidance
                      for improving structure, not a hiring decision.
                    </p>
                    {legacySkillFormat && (
                      <p className="mt-2 text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
                        Re-run ATS analysis for best field-specific skill grouping.
                      </p>
                    )}
                    <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
                      {[
                        { label: 'Roles', value: work.length },
                        { label: 'Education', value: edu.length },
                        { label: 'Skills', value: tech },
                        { label: 'Keywords', value: keywords.length }
                      ].map(m => (
                        <div
                          key={m.label}
                          className="rounded-xl border bg-slate-50 px-3 py-2.5 text-center">
                          <p className="text-lg font-semibold tabular-nums">
                            {m.value}
                          </p>
                          <p className="text-[11px] text-muted-foreground">
                            {m.label}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="rounded-2xl border bg-white p-6 shadow-sm">
                    <p className="text-sm font-semibold text-foreground">
                      Readiness checklist
                    </p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {passed} of {checklist.length} ATS basics covered
                    </p>
                    <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-slate-100">
                      <div
                        className="h-full rounded-full bg-teal-600"
                        style={{
                          width: `${(passed / checklist.length) * 100}%`
                        }}
                      />
                    </div>
                    <ul className="mt-4 space-y-2">
                      {checklist.map(item => (
                        <li
                          key={item.label}
                          className="flex items-center gap-2 text-sm">
                          <CheckCircle
                            className={`h-4 w-4 shrink-0 ${
                              item.ok ? 'text-emerald-600' : 'text-slate-300'
                            }`}
                          />
                          <span
                            className={
                              item.ok
                                ? 'text-foreground'
                                : 'text-muted-foreground'
                            }>
                            {item.label}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                <div className="grid gap-4 md:grid-cols-3">
                  <div className="rounded-2xl border bg-white p-4 shadow-sm">
                    <p className="text-[11px] font-semibold uppercase text-muted-foreground">
                      Keyword density
                    </p>
                    <p className="mt-1 text-lg font-semibold">{densityLabel}</p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      Balance of role terms vs filler language
                    </p>
                  </div>
                  <div className="rounded-2xl border bg-white p-4 shadow-sm">
                    <p className="text-[11px] font-semibold uppercase text-muted-foreground">
                      Certifications / projects
                    </p>
                    <p className="mt-1 text-lg font-semibold">
                      {certs.length} / {projects.length}
                    </p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      Extra proof points that parsers can index
                    </p>
                  </div>
                  <div className="rounded-2xl border bg-white p-4 shadow-sm">
                    <p className="text-[11px] font-semibold uppercase text-muted-foreground">
                      Source
                    </p>
                    <p className="mt-1 text-lg font-semibold">
                      {metadata?.sourceType === 'uploaded_resume'
                        ? 'Uploaded resume'
                        : 'PDS / AI resume'}
                    </p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {metadata?.generatedAt
                        ? new Date(metadata.generatedAt).toLocaleString()
                        : 'Generated recently'}
                    </p>
                  </div>
                </div>

                {/* Keywords */}
                <div className="rounded-2xl border bg-white p-5 shadow-sm">
                  <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold">
                    <Target className="h-4 w-4 text-teal-700" />
                    Industry & role keywords
                  </h3>
                  {keywords.length ? (
                    <div className="flex flex-wrap gap-2">
                      {keywords.map((keyword: string, index: number) => (
                        <Badge
                          key={index}
                          variant="secondary"
                          className="rounded-full px-3 py-1 font-normal">
                          {keyword}
                        </Badge>
                      ))}
                    </div>
                  ) : (
                    <p className="rounded-xl border border-dashed px-4 py-6 text-sm text-muted-foreground">
                      No industry keywords detected yet. Add exact tool and role
                      names to your source document, then reprocess.
                    </p>
                  )}
                  {(primaryKw.length > 0 || secondaryKw.length > 0) && (
                    <div className="mt-4 grid gap-4 md:grid-cols-2">
                      <div>
                        <p className="mb-2 text-xs font-semibold uppercase text-muted-foreground">
                          Primary
                        </p>
                        <div className="flex flex-wrap gap-1.5">
                          {primaryKw.map((k, i) => (
                            <Badge key={i} className="text-xs">
                              {k}
                            </Badge>
                          ))}
                        </div>
                      </div>
                      <div>
                        <p className="mb-2 text-xs font-semibold uppercase text-muted-foreground">
                          Secondary
                        </p>
                        <div className="flex flex-wrap gap-1.5">
                          {secondaryKw.map((k, i) => (
                            <Badge key={i} variant="outline" className="text-xs">
                              {k}
                            </Badge>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                {/* Improvement suggestions */}
                <div className="rounded-2xl border bg-white p-5 shadow-sm">
                  <h3 className="mb-1 flex items-center gap-2 text-sm font-semibold">
                    <TrendingUp className="h-4 w-4 text-amber-600" />
                    Suggestions to improve this ATS score
                  </h3>
                  <p className="mb-4 text-xs text-muted-foreground">
                    Prioritized actions based on your structured resume and AI
                    analysis. Apply changes in your source file, upload again,
                    then reprocess.
                  </p>
                  {improvementPlan.length === 0 ? (
                    <p className="rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
                      Your ATS structure looks solid. Keep bullets measurable and
                      refresh keywords when you target a new role family.
                    </p>
                  ) : (
                    <div className="space-y-4">
                      {[
                        { key: 'high', label: 'High priority', items: high, tone: 'border-red-200 bg-red-50/70 text-red-950' },
                        { key: 'medium', label: 'Medium priority', items: medium, tone: 'border-amber-200 bg-amber-50/70 text-amber-950' },
                        { key: 'low', label: 'Nice to have', items: low, tone: 'border-slate-200 bg-slate-50 text-slate-800' }
                      ]
                        .filter(g => g.items.length)
                        .map(group => (
                          <div key={group.key}>
                            <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                              {group.label}
                            </p>
                            <ul className="space-y-2">
                              {group.items.map((item, idx) => (
                                <li
                                  key={`${group.key}-${idx}`}
                                  className={`rounded-xl border px-4 py-3 ${group.tone}`}>
                                  <p className="text-sm font-semibold">
                                    {item.title}
                                  </p>
                                  <p className="mt-1 text-sm leading-relaxed opacity-90">
                                    {item.detail}
                                  </p>
                                </li>
                              ))}
                            </ul>
                          </div>
                        ))}
                    </div>
                  )}
                </div>

                {resumeData.professionalSummary && (
                  <div className="rounded-2xl border bg-white p-5 shadow-sm">
                    <h3 className="mb-2 text-sm font-semibold">
                      Summary as ATS will read it
                    </h3>
                    <p className="text-sm leading-relaxed text-muted-foreground">
                      {resumeData.professionalSummary}
                    </p>
                  </div>
                )}
              </div>
            );
          })()}
        </TabsContent>
      </Tabs>
    </div>
  );
}
