import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');
const jsonPath = path.join(root, 'docs', 'vitest-results.json');
const mdPath = path.join(root, 'docs', 'test-results.md');

function statusIcon(status) {
  if (status === 'passed') return 'PASS';
  if (status === 'failed') return 'FAIL';
  if (status === 'skipped') return 'SKIP';
  return String(status || 'unknown').toUpperCase();
}

function collectTests(suite, rows = [], ancestors = []) {
  const name = suite.name || suite.title || '';
  const nextAncestors = name ? [...ancestors, name] : ancestors;

  for (const test of suite.tests || suite.tasks || []) {
    if (test.type === 'suite' || test.tasks) {
      collectTests(test, rows, nextAncestors);
      continue;
    }
    const result = test.result || {};
    rows.push({
      suite: nextAncestors.filter(Boolean).join(' > ') || '(root)',
      name: test.name || test.title || '(unnamed)',
      status: result.state || test.status || 'unknown',
      durationMs: result.duration ?? test.duration ?? 0,
      error:
        result.errors?.[0]?.message ||
        result.error?.message ||
        test.failureMessage ||
        null
    });
  }

  for (const child of suite.suites || []) {
    collectTests(child, rows, nextAncestors);
  }

  return rows;
}

function main() {
  if (!fs.existsSync(jsonPath)) {
    console.error(`Missing Vitest JSON report at ${jsonPath}`);
    process.exit(1);
  }

  const raw = JSON.parse(fs.readFileSync(jsonPath, 'utf8'));
  const files = raw.testResults || raw.files || [];
  const startedAt = raw.startTime
    ? new Date(raw.startTime).toISOString()
    : new Date().toISOString();
  const durationMs =
    raw.duration ??
    files.reduce((sum, f) => {
      if (f.startTime && f.endTime) return sum + (f.endTime - f.startTime);
      return sum + (f.duration || 0);
    }, 0);

  let passed = 0;
  let failed = 0;
  let skipped = 0;
  const sections = [];

  for (const file of files) {
    const fileName =
      file.name ||
      file.filepath ||
      file.file ||
      'unknown-file';
    const relative = path.relative(root, fileName).replace(/\\/g, '/');
    const assertionResults =
      file.assertionResults ||
      collectTests(file);

    // Vitest json reporter (default) uses assertionResults on some versions;
    // custom collect covers nested suite shapes.
    let cases = [];
    if (Array.isArray(file.assertionResults) && file.assertionResults.length) {
      cases = file.assertionResults.map(a => ({
        suite: (a.ancestorTitles || []).join(' > ') || '(root)',
        name: a.title || a.fullName || '(unnamed)',
        status: a.status || 'unknown',
        durationMs: a.duration || 0,
        error: a.failureMessages?.[0] || null
      }));
    } else if (file.tasks || file.suites || file.tests) {
      cases = collectTests(file);
    } else if (assertionResults.length) {
      cases = assertionResults;
    }

    for (const c of cases) {
      if (c.status === 'passed') passed += 1;
      else if (c.status === 'failed') failed += 1;
      else if (c.status === 'skipped' || c.status === 'pending') skipped += 1;
    }

    const lines = [
      `### \`${relative}\``,
      '',
      '| Suite | Test | Result | Duration (ms) |',
      '| --- | --- | --- | ---: |'
    ];

    for (const c of cases) {
      const errNote = c.error
        ? `<br/><sub>${String(c.error).replace(/\|/g, '\\|').slice(0, 240)}</sub>`
        : '';
      lines.push(
        `| ${c.suite.replace(/\|/g, '\\|')} | ${c.name.replace(/\|/g, '\\|')}${errNote} | **${statusIcon(c.status)}** | ${Math.round(c.durationMs || 0)} |`
      );
    }

    if (!cases.length) {
      lines.push('| — | No cases parsed | — | — |');
    }

    sections.push(lines.join('\n'));
  }

  const total = passed + failed + skipped;
  const md = [
    '# Automated Test Results',
    '',
    `_Generated from Vitest JSON by \`scripts/write-test-report.mjs\`._`,
    '',
    '## Summary',
    '',
    `| Metric | Value |`,
    `| --- | --- |`,
    `| Generated at (UTC) | ${startedAt} |`,
    `| Duration (ms) | ${Math.round(durationMs || 0)} |`,
    `| Total tests | ${total} |`,
    `| Passed | ${passed} |`,
    `| Failed | ${failed} |`,
    `| Skipped | ${skipped} |`,
    `| Overall | **${failed === 0 ? 'PASS' : 'FAIL'}** |`,
    '',
    '## Modules',
    '',
    ...sections,
    ''
  ].join('\n');

  fs.mkdirSync(path.dirname(mdPath), { recursive: true });
  fs.writeFileSync(mdPath, md, 'utf8');
  console.log(`Wrote ${path.relative(root, mdPath)} (${passed} passed, ${failed} failed, ${skipped} skipped)`);
}

main();
