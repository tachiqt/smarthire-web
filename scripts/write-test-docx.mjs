/**
 * Builds docs/automated-test-results.docx from Vitest + Jest JSON + live smoke MD.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  AlignmentType,
  BorderStyle,
  Document,
  Footer,
  HeadingLevel,
  Packer,
  PageNumber,
  Paragraph,
  Table,
  TableCell,
  TableRow,
  TextRun,
  WidthType
} from 'docx';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');
const docsDir = path.join(root, 'docs');
const outPath = path.join(docsDir, 'automated-test-results.docx');

const vitestPath = path.join(docsDir, 'vitest-results.json');
const jestPath = path.join(docsDir, 'jest-results.json');
const smokePath = path.join(docsDir, 'live-smoke-results.md');

const thinBorder = {
  style: BorderStyle.SINGLE,
  size: 4,
  color: 'CBD5E1'
};
const borders = {
  top: thinBorder,
  bottom: thinBorder,
  left: thinBorder,
  right: thinBorder
};

function statusLabel(status) {
  if (status === 'passed') return 'PASS';
  if (status === 'failed') return 'FAIL';
  if (status === 'skipped' || status === 'pending') return 'SKIP';
  return String(status || 'UNKNOWN').toUpperCase();
}

function statusColor(status) {
  if (status === 'passed' || status === 'PASS') return '15803D';
  if (status === 'failed' || status === 'FAIL') return 'B91C1C';
  return '64748B';
}

function relPath(filePath, base = root) {
  return path.relative(base, filePath).replace(/\\/g, '/');
}

function cell(text, opts = {}) {
  const {
    bold = false,
    width = 2000,
    fill,
    color,
    align = AlignmentType.LEFT
  } = opts;
  return new TableCell({
    borders,
    width: { size: width, type: WidthType.DXA },
    shading: fill ? { fill } : undefined,
    children: [
      new Paragraph({
        alignment: align,
        children: [
          new TextRun({
            text: String(text ?? ''),
            bold,
            size: 18,
            font: 'Calibri',
            color: color || '0F172A'
          })
        ]
      })
    ]
  });
}

function headerRow(labels, widths) {
  return new TableRow({
    children: labels.map((label, i) =>
      cell(label, {
        bold: true,
        width: widths[i],
        fill: '1E3A5F',
        color: 'FFFFFF',
        align: AlignmentType.CENTER
      })
    )
  });
}

function summaryTable(rows) {
  const widths = [3200, 6400];
  return new Table({
    width: { size: 9600, type: WidthType.DXA },
    columnWidths: widths,
    rows: [
      headerRow(['Metric', 'Value'], widths),
      ...rows.map(([k, v, color]) =>
        new TableRow({
          children: [
            cell(k, { bold: true, width: widths[0], fill: 'F8FAFC' }),
            cell(v, { width: widths[1], color, bold: Boolean(color) })
          ]
        })
      )
    ]
  });
}

function detailTable(cases) {
  const widths = [2800, 4200, 1200, 1400];
  return new Table({
    width: { size: 9600, type: WidthType.DXA },
    columnWidths: widths,
    rows: [
      headerRow(['Suite', 'Test', 'Result', 'Duration (ms)'], widths),
      ...cases.map(c =>
        new TableRow({
          children: [
            cell(c.suite, { width: widths[0] }),
            cell(c.name, { width: widths[1] }),
            cell(statusLabel(c.status), {
              width: widths[2],
              bold: true,
              color: statusColor(c.status),
              align: AlignmentType.CENTER
            }),
            cell(String(Math.round(c.durationMs || 0)), {
              width: widths[3],
              align: AlignmentType.RIGHT
            })
          ]
        })
      )
    ]
  });
}

function heading(text, level = HeadingLevel.HEADING_1) {
  return new Paragraph({
    heading: level,
    spacing: { before: 280, after: 120 },
    children: [new TextRun({ text, bold: true, font: 'Calibri' })]
  });
}

function para(text, opts = {}) {
  return new Paragraph({
    spacing: { after: 80 },
    children: [
      new TextRun({
        text,
        size: opts.size || 20,
        italics: opts.italics,
        bold: opts.bold,
        font: 'Calibri',
        color: opts.color || '334155'
      })
    ]
  });
}

function parseJestOrVitest(raw, projectRoot) {
  const files = raw.testResults || [];
  const suites = [];
  let passed = 0;
  let failed = 0;
  let skipped = 0;

  for (const file of files) {
    const cases = (file.assertionResults || []).map(a => {
      const status = a.status || 'unknown';
      if (status === 'passed') passed += 1;
      else if (status === 'failed') failed += 1;
      else if (status === 'skipped' || status === 'pending') skipped += 1;
      return {
        suite: (a.ancestorTitles || []).join(' > ') || '(root)',
        name: a.title || a.fullName || '(unnamed)',
        status,
        durationMs: a.duration || 0,
        error: a.failureMessages?.[0] || null
      };
    });
    suites.push({
      file: relPath(file.name || file.filepath || 'unknown', projectRoot),
      status: file.status || (cases.some(c => c.status === 'failed') ? 'failed' : 'passed'),
      cases
    });
  }

  const startTime = raw.startTime ? new Date(raw.startTime).toISOString() : null;
  let durationMs = 0;
  for (const f of files) {
    if (f.startTime && f.endTime) durationMs += f.endTime - f.startTime;
  }

  return {
    success: Boolean(raw.success) && failed === 0,
    passed:
      raw.numPassedTests ??
      passed,
    failed: raw.numFailedTests ?? failed,
    skipped: raw.numPendingTests ?? skipped,
    total: raw.numTotalTests ?? passed + failed + skipped,
    suitesTotal: raw.numTotalTestSuites ?? files.length,
    suitesPassed: raw.numPassedTestSuites ?? files.filter(f => f.status === 'passed').length,
    startTime,
    durationMs,
    suites
  };
}

function parseSmokeMarkdown(md) {
  const checks = [];
  const lines = md.split(/\r?\n/);
  let generatedAt = null;
  let overall = null;

  for (const line of lines) {
    const gen = line.match(/_Generated\s+(.+?)_/);
    if (gen) generatedAt = gen[1].trim();
    const overallMatch = line.match(/\*\*Overall:\*\*\s*(.+)/);
    if (overallMatch) overall = overallMatch[1].trim();
    if (!line.startsWith('|') || line.includes('---') || line.includes('Check')) continue;
    const cols = line
      .split('|')
      .map(c => c.trim())
      .filter(Boolean);
    if (cols.length < 3) continue;
    if (cols[0] === 'Check') continue;
    checks.push({
      name: cols[0],
      status: cols[1].replace(/\*\*/g, ''),
      detail: cols[2] || '—',
      durationMs: Number(cols[3] || 0)
    });
  }

  const passed = checks.filter(c => c.status === 'PASS').length;
  const failed = checks.filter(c => c.status === 'FAIL').length;
  return { generatedAt, overall, checks, passed, failed, total: checks.length };
}

async function main() {
  if (!fs.existsSync(vitestPath)) {
    console.error(`Missing ${vitestPath}`);
    process.exit(1);
  }
  if (!fs.existsSync(jestPath)) {
    console.error(`Missing ${jestPath} (copy from SmartJob/docs/jest-results.json)`);
    process.exit(1);
  }

  const frontend = parseJestOrVitest(
    JSON.parse(fs.readFileSync(vitestPath, 'utf8')),
    root
  );
  const backend = parseJestOrVitest(
    JSON.parse(fs.readFileSync(jestPath, 'utf8')),
    path.resolve(root, '..', 'SmartJob')
  );
  const smoke = fs.existsSync(smokePath)
    ? parseSmokeMarkdown(fs.readFileSync(smokePath, 'utf8'))
    : { checks: [], passed: 0, failed: 0, total: 0, overall: 'N/A' };

  const generatedAt = new Date().toISOString();
  const overallPass =
    frontend.failed === 0 && backend.failed === 0 && smoke.failed === 0;

  const children = [
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 80 },
      children: [
        new TextRun({
          text: 'IntelliHire / SmartHire',
          bold: true,
          size: 36,
          font: 'Calibri',
          color: '1E3A5F'
        })
      ]
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 200 },
      children: [
        new TextRun({
          text: 'Automated Testing Results Report',
          bold: true,
          size: 28,
          font: 'Calibri',
          color: '0F172A'
        })
      ]
    }),
    para(`Generated (UTC): ${generatedAt}`, { italics: true }),
    para(
      'This document records automated test runs for the frontend (IntelliHire-Client / Vitest), backend (SmartJob / Jest), and live API/web smoke checks.'
    ),

    heading('1. Executive Summary'),
    summaryTable([
      [
        'Overall result',
        overallPass ? 'PASS' : 'FAIL',
        overallPass ? '15803D' : 'B91C1C'
      ],
      [
        'Frontend unit tests (Vitest)',
        `${frontend.passed}/${frontend.total} passed · ${frontend.suitesPassed}/${frontend.suitesTotal} files`
      ],
      [
        'Backend unit/integration (Jest)',
        `${backend.passed}/${backend.total} passed · ${backend.suitesPassed}/${backend.suitesTotal} suites`
      ],
      [
        'Live smoke (API + Web)',
        `${smoke.passed}/${smoke.total} passed`
      ],
      [
        'Combined automated cases',
        `${frontend.passed + backend.passed + smoke.passed} passed / ${frontend.total + backend.total + smoke.total} total`
      ]
    ]),

    heading('2. Environment'),
    summaryTable([
      ['Frontend project', 'IntelliHire-Client (Next.js)'],
      ['Frontend runner', 'Vitest v5 (npm run test:report)'],
      ['Backend project', 'SmartJob / intelihire-server'],
      ['Backend runner', 'Jest (npm test -- --json --outputFile=docs/jest-results.json)'],
      ['Live smoke', 'scripts/live-smoke.mjs against Cloud Run'],
      ['API base', 'https://smarthire-api-i3gelz4h6a-as.a.run.app'],
      ['Web base', 'https://smarthire-web-i3gelz4h6a-as.a.run.app']
    ]),

    heading('3. Frontend — Vitest Unit Tests'),
    summaryTable([
      [
        'Result',
        frontend.failed === 0 ? 'PASS' : 'FAIL',
        frontend.failed === 0 ? '15803D' : 'B91C1C'
      ],
      ['Started (UTC)', frontend.startTime || '—'],
      ['Duration (ms)', String(Math.round(frontend.durationMs || 0))],
      ['Total tests', String(frontend.total)],
      ['Passed', String(frontend.passed)],
      ['Failed', String(frontend.failed)],
      ['Skipped', String(frontend.skipped)]
    ]),
    para('Coverage focuses on pure TypeScript helpers under lib/, validations, and scoring types.')
  ];

  for (const suite of frontend.suites) {
    children.push(heading(suite.file, HeadingLevel.HEADING_2));
    children.push(detailTable(suite.cases));
  }

  children.push(heading('4. Backend — Jest Automated Tests'));
  children.push(
    summaryTable([
      [
        'Result',
        backend.failed === 0 ? 'PASS' : 'FAIL',
        backend.failed === 0 ? '15803D' : 'B91C1C'
      ],
      ['Started (UTC)', backend.startTime || '—'],
      ['Duration (ms)', String(Math.round(backend.durationMs || 0))],
      ['Total tests', String(backend.total)],
      ['Passed', String(backend.passed)],
      ['Failed', String(backend.failed)],
      ['Skipped', String(backend.skipped)],
      [
        'Notes',
        'Includes auth/RBAC/IDOR/rate-limit security cases, hiring/ranking flows, Firestore ODM helpers, and email utilities. Email SMTP is intentionally unavailable in test; status emails log fallbacks without failing assertions.'
      ]
    ])
  );

  for (const suite of backend.suites) {
    children.push(heading(suite.file, HeadingLevel.HEADING_2));
    children.push(detailTable(suite.cases));
  }

  children.push(heading('5. Live Smoke — Deployed API & Web'));
  children.push(
    summaryTable([
      [
        'Result',
        smoke.failed === 0 && smoke.total > 0 ? 'PASS' : smoke.total ? 'FAIL' : 'N/A',
        smoke.failed === 0 && smoke.total > 0 ? '15803D' : 'B91C1C'
      ],
      ['Generated (UTC)', smoke.generatedAt || '—'],
      ['Summary line', smoke.overall || '—'],
      ['Passed', String(smoke.passed)],
      ['Failed', String(smoke.failed)]
    ])
  );

  if (smoke.checks.length) {
    children.push(
      detailTable(
        smoke.checks.map(c => ({
          suite: 'Live smoke',
          name: `${c.name}${c.detail && c.detail !== '—' ? ` — ${c.detail}` : ''}`,
          status: c.status === 'PASS' ? 'passed' : 'failed',
          durationMs: c.durationMs
        }))
      )
    );
  }

  children.push(heading('6. How to Reproduce'));
  children.push(para('Frontend unit tests + Markdown report:', { bold: true }));
  children.push(para('cd IntelliHire-Client && npm run test:report'));
  children.push(para('Frontend live smoke:', { bold: true }));
  children.push(para('cd IntelliHire-Client && npm run test:live'));
  children.push(para('Backend Jest (with JSON artifact):', { bold: true }));
  children.push(
    para(
      'cd SmartJob && npx jest --runInBand --forceExit --json --outputFile=docs/jest-results.json'
    )
  );
  children.push(para('Regenerate this Word document:', { bold: true }));
  children.push(para('cd IntelliHire-Client && node scripts/write-test-docx.mjs'));

  children.push(heading('7. Conclusion'));
  children.push(
    para(
      overallPass
        ? 'All automated frontend unit tests, backend Jest suites, and live smoke checks passed in this run. The system is green for the covered unit, integration/security, and deployed smoke surfaces.'
        : 'One or more automated checks failed. See the detailed tables above for failing cases.'
    )
  );

  const doc = new Document({
    creator: 'IntelliHire Automated Testing',
    title: 'IntelliHire Automated Testing Results',
    description: 'Combined frontend Vitest, backend Jest, and live smoke results',
    sections: [
      {
        properties: {
          page: {
            margin: { top: 720, right: 720, bottom: 720, left: 720 }
          }
        },
        footers: {
          default: new Footer({
            children: [
              new Paragraph({
                alignment: AlignmentType.CENTER,
                children: [
                  new TextRun({
                    text: 'IntelliHire Automated Testing  ·  Page ',
                    size: 16,
                    color: '64748B',
                    font: 'Calibri'
                  }),
                  new TextRun({
                    children: [PageNumber.CURRENT],
                    size: 16,
                    color: '64748B',
                    font: 'Calibri'
                  })
                ]
              })
            ]
          })
        },
        children
      }
    ]
  });

  const buffer = await Packer.toBuffer(doc);
  fs.mkdirSync(docsDir, { recursive: true });
  fs.writeFileSync(outPath, buffer);
  console.log(
    `Wrote ${path.relative(root, outPath)} (frontend ${frontend.passed}/${frontend.total}, backend ${backend.passed}/${backend.total}, smoke ${smoke.passed}/${smoke.total})`
  );
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
