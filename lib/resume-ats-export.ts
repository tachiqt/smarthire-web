import {
  AlignmentType,
  Document,
  Packer,
  Paragraph,
  TextRun,
  BorderStyle,
  WidthType,
  Table,
  TableRow,
  TableCell
} from 'docx';
import { saveAs } from 'file-saver';
import {
  getSkillCategories,
  getSkillsSectionTitle,
  normalizeResumeSkills,
  shouldHideSkillSubgroups
} from '@/lib/resume-skills';

export function escapeHtml(value: unknown) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/** Clean contact fields so print/PDF does not show mid-word gaps. */
export function cleanContactText(value: unknown): string {
  let s = String(value ?? '')
    .replace(/[\u200B-\u200D\uFEFF]/g, '')
    .trim();
  if (!s) return '';

  if (s.includes('@')) {
    return s.replace(/\s+/g, '');
  }

  if (/^[\d\s+\-().]+$/.test(s)) {
    return s.replace(/\s+/g, '');
  }

  s = s.replace(
    /\b([A-Za-z]{1,3})(?:\s+([A-Za-z]{1,3}))+\b/g,
    match => match.replace(/\s+/g, '')
  );

  return s.replace(/\s+/g, ' ').trim();
}

export function getProjectBullets(project: any): string[] {
  if (!project) return [];
  if (typeof project === 'string') {
    return project
      .split(/\n|•|;/)
      .map(s => s.replace(/^[-*]\s*/, '').trim())
      .filter(Boolean);
  }

  const lists = [
    project.bullets,
    project.achievements,
    project.highlights,
    project.keyPoints,
    project.details
  ].filter(Array.isArray) as string[][];

  const fromLists = lists.flat().map(s => String(s).trim()).filter(Boolean);
  if (fromLists.length) return fromLists;

  const text =
    project.description ||
    project.summary ||
    project.overview ||
    project.detailsText ||
    '';
  if (typeof text === 'string' && text.trim()) {
    const parts = text
      .split(/\n|•|;|(?<=\.)\s+(?=[A-Z])/)
      .map(s => s.replace(/^[-*]\s*/, '').trim())
      .filter(s => s.length > 8);
    if (parts.length > 1) return parts;
    return [text.trim()];
  }
  return [];
}

export function getProjectName(project: any) {
  if (typeof project === 'string')
    return project.split(/[:\-–]/)[0]?.trim() || 'Project';
  return project?.name || project?.title || project?.projectName || 'Project';
}

export function getProjectMeta(project: any) {
  if (typeof project !== 'object' || !project) return '';
  const techRaw = Array.isArray(project.technologies)
    ? project.technologies.join(', ')
    : project.techStack || project.stack || '';
  const tech = String(techRaw)
    .replace(/,\s*/g, ', ')
    .replace(/\s+,/g, ',')
    .trim();
  const bits = [
    project.role,
    tech,
    project.date || project.year || project.period
  ].filter(Boolean);
  return bits.join(' · ');
}

function safeFileBase(resumeData: any) {
  const name = String(resumeData?.personalInfo?.fullName || 'ATS_Resume')
    .replace(/[^\w\s-]/g, '')
    .trim()
    .replace(/\s+/g, '_');
  return name || 'ATS_Resume';
}

export const ATS_PRINT_STYLES = `
  @page { margin: 0.55in 0.6in 0.55in 0.65in; size: letter; }
  * { box-sizing: border-box; }
  body {
    margin: 0;
    font-family: 'Segoe UI', Calibri, Arial, sans-serif;
    font-size: 10.5pt;
    line-height: 1.45;
    color: #1a1a1a;
    -webkit-print-color-adjust: exact;
    print-color-adjust: exact;
    background: #fff;
  }
  .page { max-width: 8.5in; margin: 0 auto; padding: 0.15in 0.1in; background: #fff; }
  .header {
    text-align: center;
    padding-bottom: 12px;
    margin-bottom: 16px;
    border-bottom: 2.5px solid #0f5c4c;
  }
  .name {
    margin: 0 0 4px;
    font-size: 22pt;
    font-weight: 700;
    letter-spacing: -0.02em;
    color: #0b1f1a;
  }
  .title {
    margin: 0 0 8px;
    font-size: 11.5pt;
    font-weight: 600;
    color: #0f5c4c;
  }
  .contact {
    margin: 0;
    font-size: 9.5pt;
    color: #444;
    text-align: center;
    letter-spacing: normal;
    word-spacing: normal;
    white-space: normal;
  }
  .section { margin-bottom: 14px; page-break-inside: avoid; }
  .section-title {
    margin: 0 0 8px;
    padding-bottom: 3px;
    font-size: 10.5pt;
    font-weight: 700;
    letter-spacing: 0.06em;
    text-transform: uppercase;
    color: #0f5c4c;
    border-bottom: 1.5px solid #c7e0d8;
  }
  .body-text { margin: 0; text-align: left; }
  .competencies { margin: 0; color: #222; font-size: 10pt; }
  .competency-grid {
    display: grid;
    grid-template-columns: 1fr 1fr;
    column-gap: 18px;
    row-gap: 3px;
    margin: 0;
    padding-left: 1.35em;
    list-style-type: disc;
    list-style-position: outside;
  }
  .competency-grid li {
    margin: 0;
    padding-left: 0.2em;
    font-size: 10pt;
    color: #222;
    break-inside: avoid;
  }
  .tech-grid { display: grid; gap: 4px; }
  .tech-row {
    display: grid;
    grid-template-columns: 150px 1fr;
    gap: 8px;
    align-items: start;
  }
  .tech-label {
    font-weight: 700;
    font-size: 9.5pt;
    color: #333;
    text-transform: capitalize;
  }
  .tech-values { font-size: 9.5pt; color: #333; }
  .item { margin-bottom: 10px; page-break-inside: avoid; overflow: visible; }
  .item-head {
    display: flex;
    justify-content: space-between;
    gap: 12px;
    align-items: flex-start;
  }
  .item-title {
    margin: 0;
    font-size: 11pt;
    font-weight: 700;
    color: #111;
  }
  .item-sub {
    margin: 1px 0 0;
    font-size: 10pt;
    font-weight: 600;
    color: #0f5c4c;
  }
  .item-date {
    margin: 0;
    white-space: nowrap;
    font-size: 9.5pt;
    color: #555;
    font-style: italic;
    text-align: right;
  }
  .muted { font-style: normal; color: #777; font-size: 8.5pt; }
  .bullets {
    margin: 6px 0 0 0.15em;
    padding-left: 1.45em;
    list-style-type: disc;
    list-style-position: outside;
    overflow: visible;
  }
  .bullets li {
    margin: 0 0 4px;
    padding-left: 0.35em;
    line-height: 1.4;
    text-align: left;
  }
  @media print {
    body { margin: 0; }
    .page { padding: 0 0.1in; overflow: visible; }
    .competency-grid, .bullets { list-style-position: outside; }
  }
`;

export function generateResumeContent(resumeData: any) {
  const normalized = normalizeResumeSkills(resumeData) || resumeData;
  const skillCategories = getSkillCategories(normalized);
  const skillsSectionTitle = getSkillsSectionTitle(normalized);
  const flatSkillsLayout = shouldHideSkillSubgroups(skillCategories);
  const techSections = flatSkillsLayout
    ? `<p class="competencies">${skillCategories[0].skills
        .map(s => escapeHtml(s))
        .join(', ')}</p>`
    : skillCategories
        .map(
          cat => `
        <div class="tech-row">
          <span class="tech-label">${escapeHtml(cat.name)}</span>
          <span class="tech-values">${cat.skills
            .map(s => escapeHtml(s))
            .join(', ')}</span>
        </div>`
        )
        .join('');

  const contactParts = [
    resumeData.personalInfo?.email,
    resumeData.personalInfo?.phone,
    resumeData.personalInfo?.address,
    resumeData.personalInfo?.linkedin || resumeData.personalInfo?.portfolio
  ]
    .map(cleanContactText)
    .filter(Boolean);

  const competencies = Array.isArray(resumeData.coreCompetencies)
    ? resumeData.coreCompetencies
        .map((s: string) => String(s).trim())
        .filter(Boolean)
    : [];

  return `
    <div class="page">
      <header class="header">
        <h1 class="name">${escapeHtml(
          resumeData.personalInfo?.fullName || 'Your Name'
        )}</h1>
        <p class="title">${escapeHtml(
          resumeData.personalInfo?.professionalTitle || 'Professional Title'
        )}</p>
        ${
          contactParts.length
            ? `<p class="contact">${contactParts
                .map(c => escapeHtml(c))
                .join(' • ')}</p>`
            : ''
        }
      </header>

      ${
        resumeData.professionalSummary
          ? `<section class="section">
              <h2 class="section-title">Professional Summary</h2>
              <p class="body-text">${escapeHtml(
                resumeData.professionalSummary
              )}</p>
            </section>`
          : ''
      }

      ${
        competencies.length
          ? `<section class="section">
              <h2 class="section-title">Core Competencies</h2>
              <ul class="competency-grid">
                ${competencies
                  .map((s: string) => `<li>${escapeHtml(s)}</li>`)
                  .join('')}
              </ul>
            </section>`
          : ''
      }

      ${
        techSections
          ? `<section class="section">
              <h2 class="section-title">${escapeHtml(skillsSectionTitle)}</h2>
              <div class="tech-grid">${techSections}</div>
            </section>`
          : ''
      }

      ${
        resumeData.workExperience?.length
          ? `<section class="section">
              <h2 class="section-title">Work Experience</h2>
              ${resumeData.workExperience
                .map((work: any) => {
                  const dates = `${work.startDate || 'Start'} – ${
                    work.endDate || 'Present'
                  }`;
                  return `
                <article class="item">
                  <div class="item-head">
                    <div>
                      <h3 class="item-title">${escapeHtml(
                        work.position || 'Position'
                      )}</h3>
                      <p class="item-sub">${escapeHtml(
                        work.company || 'Company'
                      )}${
                        work.location
                          ? ` · ${escapeHtml(work.location)}`
                          : ''
                      }</p>
                    </div>
                    <p class="item-date">${escapeHtml(dates)}</p>
                  </div>
                  ${
                    work.achievements?.length
                      ? `<ul class="bullets">${work.achievements
                          .map((a: string) => `<li>${escapeHtml(a)}</li>`)
                          .join('')}</ul>`
                      : ''
                  }
                </article>`;
                })
                .join('')}
            </section>`
          : ''
      }

      ${
        resumeData.education?.length
          ? `<section class="section">
              <h2 class="section-title">Education</h2>
              ${resumeData.education
                .map(
                  (edu: any) => `
                <article class="item">
                  <div class="item-head">
                    <div>
                      <h3 class="item-title">${escapeHtml(
                        edu.degree || 'Degree'
                      )}</h3>
                      <p class="item-sub">${escapeHtml(
                        edu.institution || 'Institution'
                      )}${
                        edu.location ? ` · ${escapeHtml(edu.location)}` : ''
                      }${
                        edu.honors ? ` · ${escapeHtml(edu.honors)}` : ''
                      }</p>
                    </div>
                    <p class="item-date">${escapeHtml(
                      edu.graduationYear || edu.end || ''
                    )}</p>
                  </div>
                </article>`
                )
                .join('')}
            </section>`
          : ''
      }

      ${
        resumeData.projects?.length
          ? `<section class="section">
              <h2 class="section-title">Projects</h2>
              ${resumeData.projects
                .map((project: any) => {
                  const name = getProjectName(project);
                  const meta = getProjectMeta(project);
                  const bullets = getProjectBullets(project);
                  return `
                <article class="item">
                  <div class="item-head">
                    <div>
                      <h3 class="item-title">${escapeHtml(name)}</h3>
                      ${
                        meta
                          ? `<p class="item-sub">${escapeHtml(meta)}</p>`
                          : ''
                      }
                    </div>
                  </div>
                  ${
                    bullets.length
                      ? `<ul class="bullets">${bullets
                          .map(b => `<li>${escapeHtml(b)}</li>`)
                          .join('')}</ul>`
                      : ''
                  }
                </article>`;
                })
                .join('')}
            </section>`
          : ''
      }

      ${
        resumeData.certifications?.length
          ? `<section class="section">
              <h2 class="section-title">Certifications</h2>
              ${resumeData.certifications
                .map(
                  (cert: any) => `
                <article class="item">
                  <div class="item-head">
                    <div>
                      <h3 class="item-title">${escapeHtml(
                        cert.name || 'Certification'
                      )}</h3>
                      <p class="item-sub">${escapeHtml(
                        cert.issuer || 'Issuer'
                      )}${
                        cert.credentialId
                          ? ` · ID: ${escapeHtml(cert.credentialId)}`
                          : ''
                      }</p>
                    </div>
                    <p class="item-date">${escapeHtml(
                      cert.dateObtained || cert.date || ''
                    )}${
                      cert.expiryDate
                        ? `<br/><span class="muted">Expires ${escapeHtml(
                            cert.expiryDate
                          )}</span>`
                        : ''
                    }</p>
                  </div>
                </article>`
                )
                .join('')}
            </section>`
          : ''
      }
    </div>
  `;
}

export function openPrintWindow(resumeData: any) {
  const printWindow = window.open('', '_blank');
  if (!printWindow || !resumeData) return;
  const fullName = resumeData.personalInfo?.fullName || 'Resume';
  printWindow.document.write(`
    <!DOCTYPE html>
    <html>
      <head>
        <meta charset="utf-8" />
        <title>ATS Resume - ${escapeHtml(fullName)}</title>
        <style>${ATS_PRINT_STYLES}</style>
      </head>
      <body>${generateResumeContent(resumeData)}</body>
    </html>
  `);
  printWindow.document.close();
  printWindow.focus();
  setTimeout(() => {
    printWindow.print();
    printWindow.close();
  }, 400);
}

function sectionHeading(text: string) {
  return new Paragraph({
    spacing: { before: 200, after: 80 },
    border: {
      bottom: { style: BorderStyle.SINGLE, size: 12, color: 'C7E0D8', space: 4 }
    },
    children: [
      new TextRun({
        text: text.toUpperCase(),
        bold: true,
        size: 21,
        color: '0F5C4C',
        font: 'Calibri'
      })
    ]
  });
}

function bodyPara(text: string, opts?: { bold?: boolean; color?: string; size?: number; italics?: boolean }) {
  return new Paragraph({
    spacing: { after: 60 },
    children: [
      new TextRun({
        text,
        bold: opts?.bold,
        italics: opts?.italics,
        size: opts?.size ?? 20,
        color: opts?.color || '1A1A1A',
        font: 'Calibri'
      })
    ]
  });
}

function bulletPara(text: string) {
  return new Paragraph({
    spacing: { after: 40 },
    indent: { left: 288 },
    children: [
      new TextRun({
        text: `• ${text}`,
        size: 20,
        font: 'Calibri',
        color: '1A1A1A'
      })
    ]
  });
}

export async function downloadResumeDocx(resumeData: any) {
  if (!resumeData) return;

  const normalized = normalizeResumeSkills(resumeData) || resumeData;
  const skillCategories = getSkillCategories(normalized);
  const skillsSectionTitle = getSkillsSectionTitle(normalized);
  const flatSkillsLayout = shouldHideSkillSubgroups(skillCategories);

  const contactParts = [
    resumeData.personalInfo?.email,
    resumeData.personalInfo?.phone,
    resumeData.personalInfo?.address,
    resumeData.personalInfo?.linkedin || resumeData.personalInfo?.portfolio
  ]
    .map(cleanContactText)
    .filter(Boolean);

  const competencies = Array.isArray(resumeData.coreCompetencies)
    ? resumeData.coreCompetencies
        .map((s: string) => String(s).trim())
        .filter(Boolean)
    : [];

  const children: (Paragraph | Table)[] = [
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 40 },
      children: [
        new TextRun({
          text: resumeData.personalInfo?.fullName || 'Your Name',
          bold: true,
          size: 36,
          color: '0B1F1A',
          font: 'Calibri'
        })
      ]
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 60 },
      children: [
        new TextRun({
          text:
            resumeData.personalInfo?.professionalTitle || 'Professional Title',
          bold: true,
          size: 22,
          color: '0F5C4C',
          font: 'Calibri'
        })
      ]
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 160 },
      border: {
        bottom: {
          style: BorderStyle.SINGLE,
          size: 24,
          color: '0F5C4C',
          space: 8
        }
      },
      children: [
        new TextRun({
          text: contactParts.join('  •  '),
          size: 18,
          color: '444444',
          font: 'Calibri'
        })
      ]
    })
  ];

  if (resumeData.professionalSummary) {
    children.push(sectionHeading('Professional Summary'));
    children.push(bodyPara(String(resumeData.professionalSummary)));
  }

  if (competencies.length) {
    children.push(sectionHeading('Core Competencies'));
    const rows: TableRow[] = [];
    for (let i = 0; i < competencies.length; i += 2) {
      const left = competencies[i];
      const right = competencies[i + 1];
      rows.push(
        new TableRow({
          children: [
            new TableCell({
              width: { size: 4500, type: WidthType.DXA },
              borders: {
                top: { style: BorderStyle.NONE },
                bottom: { style: BorderStyle.NONE },
                left: { style: BorderStyle.NONE },
                right: { style: BorderStyle.NONE }
              },
              children: [bulletPara(left)]
            }),
            new TableCell({
              width: { size: 4500, type: WidthType.DXA },
              borders: {
                top: { style: BorderStyle.NONE },
                bottom: { style: BorderStyle.NONE },
                left: { style: BorderStyle.NONE },
                right: { style: BorderStyle.NONE }
              },
              children: [right ? bulletPara(right) : new Paragraph({ children: [] })]
            })
          ]
        })
      );
    }
    children.push(
      new Table({
        width: { size: 9000, type: WidthType.DXA },
        rows
      })
    );
  }

  if (skillCategories.length) {
    children.push(sectionHeading(skillsSectionTitle));
    if (flatSkillsLayout) {
      children.push(bodyPara(skillCategories[0].skills.join(', ')));
    } else {
      skillCategories.forEach(cat => {
        children.push(
          new Paragraph({
            spacing: { after: 40 },
            children: [
              new TextRun({
                text: `${cat.name}: `,
                bold: true,
                size: 19,
                font: 'Calibri'
              }),
              new TextRun({
                text: cat.skills.join(', '),
                size: 19,
                font: 'Calibri'
              })
            ]
          })
        );
      });
    }
  }

  if (resumeData.workExperience?.length) {
    children.push(sectionHeading('Work Experience'));
    resumeData.workExperience.forEach((work: any) => {
      children.push(
        bodyPara(work.position || 'Position', { bold: true, size: 21 })
      );
      children.push(
        new Paragraph({
          spacing: { after: 40 },
          children: [
            new TextRun({
              text: `${work.company || 'Company'}${
                work.location ? ` · ${work.location}` : ''
              }`,
              bold: true,
              size: 19,
              color: '0F5C4C',
              font: 'Calibri'
            }),
            new TextRun({
              text: `    ${work.startDate || 'Start'} – ${
                work.endDate || 'Present'
              }`,
              italics: true,
              size: 18,
              color: '555555',
              font: 'Calibri'
            })
          ]
        })
      );
      (work.achievements || []).forEach((a: string) =>
        children.push(bulletPara(a))
      );
    });
  }

  if (resumeData.education?.length) {
    children.push(sectionHeading('Education'));
    resumeData.education.forEach((edu: any) => {
      children.push(bodyPara(edu.degree || 'Degree', { bold: true, size: 21 }));
      children.push(
        bodyPara(
          `${edu.institution || 'Institution'}${
            edu.location ? ` · ${edu.location}` : ''
          }${edu.honors ? ` · ${edu.honors}` : ''}${
            edu.graduationYear || edu.end
              ? `  |  ${edu.graduationYear || edu.end}`
              : ''
          }`,
          { color: '0F5C4C', bold: true, size: 19 }
        )
      );
    });
  }

  if (resumeData.projects?.length) {
    children.push(sectionHeading('Projects'));
    resumeData.projects.forEach((project: any) => {
      children.push(bodyPara(getProjectName(project), { bold: true, size: 21 }));
      const meta = getProjectMeta(project);
      if (meta) {
        children.push(bodyPara(meta, { color: '0F5C4C', bold: true, size: 19 }));
      }
      getProjectBullets(project).forEach(b => children.push(bulletPara(b)));
    });
  }

  if (resumeData.certifications?.length) {
    children.push(sectionHeading('Certifications'));
    resumeData.certifications.forEach((cert: any) => {
      children.push(
        bodyPara(cert.name || 'Certification', { bold: true, size: 21 })
      );
      children.push(
        bodyPara(
          `${cert.issuer || 'Issuer'}${
            cert.credentialId ? ` · ID: ${cert.credentialId}` : ''
          }${
            cert.dateObtained || cert.date
              ? `  |  ${cert.dateObtained || cert.date}`
              : ''
          }${cert.expiryDate ? ` (Expires ${cert.expiryDate})` : ''}`,
          { color: '0F5C4C', bold: true, size: 19 }
        )
      );
    });
  }

  const doc = new Document({
    sections: [
      {
        properties: {
          page: {
            margin: {
              top: 720,
              bottom: 720,
              left: 720,
              right: 720
            }
          }
        },
        children
      }
    ]
  });

  const blob = await Packer.toBlob(doc);
  saveAs(blob, `${safeFileBase(resumeData)}_ATS_Resume.docx`);
}
