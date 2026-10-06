type AnalyticsBreakdown = {
  overview: {
    totalJobs: number;
    activeJobs: number;
    inactiveJobs?: number;
    totalApplicants: number;
    totalApplications: number;
    totalCompanies?: number;
    pendingApplications: number;
    approvedApplications: number;
    rejectedApplications: number;
    newApplicantsThisMonth?: number;
  };
  jobStats: {
    byCategory: Array<{ category: string; count: number; percentage: number }>;
    byLocation: Array<{ location: string; count: number; percentage: number }>;
    byEmploymentType: Array<{ type: string; count: number; percentage: number }>;
    bySalaryRange: Array<{ range: string; count: number; percentage: number }>;
  };
  applicationStats: {
    byStatus: Array<{ status: string; count: number; percentage: number }>;
    byMonth: Array<{ month: string; count: number }>;
    byJob: Array<{ jobTitle: string; company: string; count: number }>;
  };
  trends: {
    jobPostings: Array<{ month: string; count: number }>;
    applications: Array<{ month: string; count: number }>;
    userRegistrations: Array<{ month: string; count: number }>;
  };
  reports?: {
    byEducation?: Array<{ level: string; count: number }>;
    byExperience?: Array<{ range: string; count: number }>;
    byLocation?: Array<{ location: string; count: number }>;
    applicationsPerJob?: Array<{
      jobTitle: string;
      company: string;
      applications: number;
      successRate?: number;
    }>;
  };
};

type CellStyle = 'title' | 'section' | 'subsection' | 'header' | 'body' | 'insight';

type ExportCell = {
  value: string | number;
  style?: CellStyle;
  colspan?: number;
};

const INSIGHT_LABELS: Record<string, string> = {
  overview: 'Platform overview',
  applicationStatus: 'Application status distribution',
  applicationsTrend: 'Applications over time',
  topJobs: 'Top job postings by applications',
  jobCategory: 'Jobs by category',
  jobLocation: 'Jobs by location',
  employmentType: 'Employment types',
  salaryRange: 'Salary ranges',
  jobPostingsTrend: 'Job postings trend',
  applicationsVolumeTrend: 'Application volume trend',
  userRegistrationsTrend: 'Applicant registrations trend',
  applicantEducation: 'Applicant education levels',
  applicantExperience: 'Applicant experience bands'
};

const STYLE_IDS: Record<CellStyle, string> = {
  title: 'Title',
  section: 'Section',
  subsection: 'Subsection',
  header: 'Header',
  body: 'Body',
  insight: 'Insight'
};

function blankRow(): ExportCell[] {
  return [{ value: '', style: 'body' }];
}

function sectionRow(title: string): ExportCell[] {
  return [{ value: title.toUpperCase(), style: 'section', colspan: 4 }];
}

function tableHeader(cells: string[]): ExportCell[] {
  return cells.map(value => ({ value, style: 'header' as const }));
}

function bodyRow(cells: Array<string | number>): ExportCell[] {
  return cells.map(value => ({ value, style: 'body' as const }));
}

function escapeXml(value: unknown): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function cellType(value: string | number): 'String' | 'Number' {
  return typeof value === 'number' ? 'Number' : 'String';
}

function estimateColumnWidths(rows: ExportCell[][]): number[] {
  const maxCols = Math.max(...rows.map(row => row.length), 4);
  const charWidths = new Array(maxCols).fill(14);

  for (const row of rows) {
    row.forEach((cell, index) => {
      const span = cell.colspan || 1;
      const text = String(cell.value ?? '');
      const perCol = Math.ceil(text.length / span) + 4;
      for (let i = index; i < index + span && i < maxCols; i++) {
        charWidths[i] = Math.max(charWidths[i], perCol);
      }
    });
  }

  return charWidths.map(chars => Math.min(Math.max(chars * 9, 120), 520));
}

function buildExcelSpreadsheet(rows: ExportCell[][]): string {
  const columnWidths = estimateColumnWidths(rows);
  const columnDefs = columnWidths
    .map(width => `<Column ss:AutoFitWidth="0" ss:Width="${width}"/>`)
    .join('');

  const rowXml = rows
    .map(row => {
      const cells = row
        .map(cell => {
          const styleId = STYLE_IDS[cell.style || 'body'];
          const type = cellType(cell.value);
          const merge =
            cell.colspan && cell.colspan > 1
              ? ` ss:MergeAcross="${cell.colspan - 1}"`
              : '';
          return `<Cell ss:StyleID="${styleId}"${merge}><Data ss:Type="${type}">${escapeXml(cell.value)}</Data></Cell>`;
        })
        .join('');
      return `<Row ss:AutoFitHeight="1">${cells}</Row>`;
    })
    .join('');

  return `<?xml version="1.0"?>
<?mso-application progid="Excel.Sheet"?>
<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet"
 xmlns:o="urn:schemas-microsoft-com:office:office"
 xmlns:x="urn:schemas-microsoft-com:office:excel"
 xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet"
 xmlns:html="http://www.w3.org/TR/REC-html40">
<Styles>
  <Style ss:ID="Default" ss:Name="Normal">
    <Alignment ss:Vertical="Center" ss:WrapText="1"/>
    <Font ss:FontName="Segoe UI" ss:Size="11"/>
  </Style>
  <Style ss:ID="Title" ss:Parent="Default">
    <Font ss:FontName="Segoe UI" ss:Size="16" ss:Bold="1" ss:Color="#0F4C5C"/>
    <Alignment ss:Vertical="Center" ss:WrapText="1"/>
  </Style>
  <Style ss:ID="Section" ss:Parent="Default">
    <Font ss:FontName="Segoe UI" ss:Size="12" ss:Bold="1" ss:Color="#0F172A"/>
    <Interior ss:Color="#E0F2FE" ss:Pattern="Solid"/>
    <Alignment ss:Vertical="Center" ss:WrapText="1"/>
  </Style>
  <Style ss:ID="Subsection" ss:Parent="Default">
    <Font ss:FontName="Segoe UI" ss:Size="11" ss:Bold="1" ss:Color="#334155"/>
    <Alignment ss:Vertical="Center" ss:WrapText="1"/>
  </Style>
  <Style ss:ID="Header" ss:Parent="Default">
    <Font ss:FontName="Segoe UI" ss:Size="11" ss:Bold="1" ss:Color="#0F172A"/>
    <Interior ss:Color="#F1F5F9" ss:Pattern="Solid"/>
    <Alignment ss:Vertical="Center" ss:WrapText="1"/>
  </Style>
  <Style ss:ID="Body" ss:Parent="Default">
    <Alignment ss:Vertical="Top" ss:WrapText="1"/>
  </Style>
  <Style ss:ID="Insight" ss:Parent="Default">
    <Alignment ss:Vertical="Top" ss:WrapText="1"/>
    <Interior ss:Color="#F8FAFC" ss:Pattern="Solid"/>
  </Style>
</Styles>
<Worksheet ss:Name="SmartHire Hub Analytics">
<Table>
${columnDefs}
${rowXml}
</Table>
</Worksheet>
</Workbook>`;
}

export function buildSmartHireHubAnalyticsRows(
  breakdown: AnalyticsBreakdown,
  insights: Record<string, string> = {},
  insightSource: 'openai' | 'rules' = 'rules'
): ExportCell[][] {
  const generatedAt = new Date().toLocaleString('en-PH', {
    dateStyle: 'long',
    timeStyle: 'short'
  });

  const rows: ExportCell[][] = [
    [{ value: 'SmartHire Hub — Analytics Report', style: 'title', colspan: 4 }],
    blankRow(),
    bodyRow(['Organization', 'SmartHire Hub']),
    bodyRow(['Report type', 'Recruitment analytics export']),
    bodyRow(['Generated', generatedAt]),
    bodyRow([
      'Insight source',
      insightSource === 'openai' ? 'OpenAI + rules fallback' : 'Rule-based analysis'
    ]),
    blankRow(),
    sectionRow('Executive summary'),
    blankRow(),
    tableHeader(['Metric', 'Value']),
    ...[
      ['Total jobs', breakdown.overview.totalJobs],
      ['Active jobs', breakdown.overview.activeJobs],
      ['Inactive jobs', breakdown.overview.inactiveJobs ?? 0],
      ['Total applicants', breakdown.overview.totalApplicants],
      ['New applicants (this month)', breakdown.overview.newApplicantsThisMonth ?? 0],
      ['Total applications', breakdown.overview.totalApplications],
      ['Pending applications', breakdown.overview.pendingApplications],
      ['Hired / offered', breakdown.overview.approvedApplications],
      ['Rejected applications', breakdown.overview.rejectedApplications],
      ['Registered companies', breakdown.overview.totalCompanies ?? 0]
    ].map(([label, value]) => bodyRow([label, value])),
    blankRow(),
    sectionRow('Application pipeline'),
    blankRow(),
    [{ value: 'Status distribution', style: 'subsection', colspan: 4 }],
    tableHeader(['Status', 'Count', 'Share']),
    ...(breakdown.applicationStats.byStatus.length
      ? breakdown.applicationStats.byStatus.map(item =>
          bodyRow([item.status, item.count, `${item.percentage}%`])
        )
      : [bodyRow(['No data available', '', ''])]),
    blankRow(),
    [{ value: 'Applications by month', style: 'subsection', colspan: 4 }],
    tableHeader(['Month', 'Count']),
    ...breakdown.applicationStats.byMonth.map(item =>
      bodyRow([item.month, item.count])
    ),
    blankRow(),
    [{ value: 'Top jobs by application volume', style: 'subsection', colspan: 4 }],
    tableHeader(['Job title', 'Company', 'Applications']),
    ...(breakdown.applicationStats.byJob.length
      ? breakdown.applicationStats.byJob.map(item =>
          bodyRow([item.jobTitle, item.company, item.count])
        )
      : [bodyRow(['No job application data available', '', ''])]),
    blankRow(),
    sectionRow('Job marketplace'),
    blankRow(),
    [{ value: 'Jobs by category', style: 'subsection', colspan: 4 }],
    tableHeader(['Category', 'Jobs', 'Share']),
    ...breakdown.jobStats.byCategory.map(item =>
      bodyRow([item.category, item.count, `${item.percentage}%`])
    ),
    blankRow(),
    [{ value: 'Jobs by location', style: 'subsection', colspan: 4 }],
    tableHeader(['Location', 'Jobs', 'Share']),
    ...breakdown.jobStats.byLocation.map(item =>
      bodyRow([item.location, item.count, `${item.percentage}%`])
    ),
    blankRow(),
    [{ value: 'Employment types', style: 'subsection', colspan: 4 }],
    tableHeader(['Employment type', 'Jobs', 'Share']),
    ...breakdown.jobStats.byEmploymentType.map(item =>
      bodyRow([item.type, item.count, `${item.percentage}%`])
    ),
    blankRow(),
    [{ value: 'Salary ranges', style: 'subsection', colspan: 4 }],
    tableHeader(['Salary range', 'Jobs', 'Share']),
    ...breakdown.jobStats.bySalaryRange.map(item =>
      bodyRow([item.range, item.count, `${item.percentage}%`])
    ),
    blankRow(),
    sectionRow('Growth trends (last 6 months)'),
    blankRow(),
    [{ value: 'Job postings', style: 'subsection', colspan: 4 }],
    tableHeader(['Month', 'Count']),
    ...breakdown.trends.jobPostings.map(item => bodyRow([item.month, item.count])),
    blankRow(),
    [{ value: 'Application volume', style: 'subsection', colspan: 4 }],
    tableHeader(['Month', 'Count']),
    ...breakdown.trends.applications.map(item => bodyRow([item.month, item.count])),
    blankRow(),
    [{ value: 'Applicant registrations', style: 'subsection', colspan: 4 }],
    tableHeader(['Month', 'Count']),
    ...breakdown.trends.userRegistrations.map(item =>
      bodyRow([item.month, item.count])
    )
  ];

  if (breakdown.reports) {
    rows.push(
      blankRow(),
      sectionRow('Applicant pool profile'),
      blankRow(),
      [{ value: 'Education levels', style: 'subsection', colspan: 4 }],
      tableHeader(['Education level', 'Applicants']),
      ...(breakdown.reports.byEducation?.length
        ? breakdown.reports.byEducation.map(item => bodyRow([item.level, item.count]))
        : [bodyRow(['No education data available', ''])]),
      blankRow(),
      [{ value: 'Experience bands', style: 'subsection', colspan: 4 }],
      tableHeader(['Experience range', 'Applicants']),
      ...(breakdown.reports.byExperience?.length
        ? breakdown.reports.byExperience.map(item => bodyRow([item.range, item.count]))
        : [bodyRow(['No experience data available', ''])]),
      blankRow(),
      [{ value: 'Applications per job (detailed)', style: 'subsection', colspan: 4 }],
      tableHeader(['Job title', 'Company', 'Applications', 'Success rate']),
      ...(breakdown.reports.applicationsPerJob?.length
        ? breakdown.reports.applicationsPerJob.map(item =>
            bodyRow([
              item.jobTitle,
              item.company,
              item.applications,
              item.successRate != null ? `${item.successRate}%` : ''
            ])
          )
        : [bodyRow(['No detailed job success data available', '', '', ''])])
    );
  }

  const insightEntries = Object.entries(insights).filter(
    ([, value]) => typeof value === 'string' && value.trim()
  );

  if (insightEntries.length) {
    rows.push(
      blankRow(),
      sectionRow('AI analysis & recommendations'),
      blankRow(),
      tableHeader(['Section', 'Insight']),
      ...insightEntries.map(([key, value]) => [
        { value: INSIGHT_LABELS[key] || key, style: 'insight' as const },
        { value, style: 'insight' as const, colspan: 3 }
      ] as ExportCell[])
    );
  }

  rows.push(
    blankRow(),
    bodyRow(['End of report', 'SmartHire Hub']),
    bodyRow(['Exported from', 'Admin Analytics Dashboard'])
  );

  return rows;
}

export function buildSmartHireHubAnalyticsWorkbook(
  breakdown: AnalyticsBreakdown,
  insights: Record<string, string> = {},
  insightSource: 'openai' | 'rules' = 'rules'
): string {
  return buildExcelSpreadsheet(
    buildSmartHireHubAnalyticsRows(breakdown, insights, insightSource)
  );
}

/** @deprecated Use workbook export for readable column widths in Excel */
export function buildSmartHireHubAnalyticsCsv(
  breakdown: AnalyticsBreakdown,
  insights: Record<string, string> = {},
  insightSource: 'openai' | 'rules' = 'rules'
): string {
  const rows = buildSmartHireHubAnalyticsRows(breakdown, insights, insightSource);
  const lines = rows.map(row =>
    row
      .map(cell => {
        const text = String(cell.value ?? '');
        return /[",\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
      })
      .join(',')
  );
  return `\uFEFF${lines.join('\r\n')}`;
}

export function downloadSmartHireHubAnalyticsReport(
  breakdown: AnalyticsBreakdown,
  insights: Record<string, string> = {},
  insightSource: 'openai' | 'rules' = 'rules'
) {
  const workbook = buildSmartHireHubAnalyticsWorkbook(
    breakdown,
    insights,
    insightSource
  );
  const blob = new Blob([workbook], {
    type: 'application/vnd.ms-excel;charset=utf-8;'
  });
  const url = window.URL.createObjectURL(blob);
  const link = document.createElement('a');
  const dateStamp = new Date().toISOString().split('T')[0];

  link.href = url;
  link.download = `SmartHire-Hub-Analytics-Report-${dateStamp}.xls`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.URL.revokeObjectURL(url);
}
