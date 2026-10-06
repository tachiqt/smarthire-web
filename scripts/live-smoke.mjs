/**
 * Live Cloud Run smoke (public + demo applicant/employer).
 * Does not require admin credentials.
 *
 * Usage: node scripts/live-smoke.mjs
 * Optional: API_URL=... WEB_URL=...
 */
import { writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const API = (process.env.API_URL || 'https://smarthire-api-i3gelz4h6a-as.a.run.app').replace(
  /\/$/,
  ''
);
const WEB = (process.env.WEB_URL || 'https://smarthire-web-i3gelz4h6a-as.a.run.app').replace(
  /\/$/,
  ''
);

const results = [];

function record(name, ok, detail = '', ms = 0) {
  results.push({ name, ok, detail, ms });
  const mark = ok ? '✓' : '✗';
  console.log(`  ${mark} ${name}${detail ? ` — ${detail}` : ''}${ms ? ` (${ms}ms)` : ''}`);
}

async function timed(fn) {
  const start = Date.now();
  const value = await fn();
  return { value, ms: Date.now() - start };
}

async function getJson(url, { headers } = {}) {
  const res = await fetch(url, { headers });
  const text = await res.text();
  let data = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = { raw: text.slice(0, 200) };
  }
  return { status: res.status, data };
}

async function main() {
  console.log(`\n=== Live smoke — API ${API} | WEB ${WEB} ===\n`);

  {
    const { value, ms } = await timed(() => getJson(`${API}/health`));
    record(
      'API health',
      value.status === 200 && value.data?.status === 'ok',
      `db=${value.data?.database}`,
      ms
    );
  }

  {
    const { value, ms } = await timed(() => getJson(`${API}/api/jobs?limit=20`));
    const jobs = value.data?.jobs || value.data?.data || value.data || [];
    const list = Array.isArray(jobs) ? jobs : jobs.docs || [];
    const isoDates = list.filter(
      j => typeof j.postedDate === 'string' && j.postedDate.includes('T')
    ).length;
    record(
      'Public jobs list',
      value.status === 200 && list.length >= 1,
      `${list.length} jobs, ${isoDates} ISO postedDate`,
      ms
    );
  }

  {
    const { value, ms } = await timed(() => getJson(`${API}/api/categories`));
    const cats = value.data?.categories || value.data || [];
    const list = Array.isArray(cats) ? cats : [];
    record('Categories', value.status === 200 && list.length > 0, `${list.length} categories`, ms);
  }

  for (const path of ['/', '/login/', '/jobs/']) {
    const { value, ms } = await timed(async () => {
      const res = await fetch(`${WEB}${path}`, { redirect: 'follow' });
      return { status: res.status };
    });
    record(`Web ${path}`, value.status === 200, '', ms);
  }

  let applicantToken = null;
  {
    const start = Date.now();
    const res = await fetch(`${API}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'applicant.e2e.01@intellihire.test',
        password: 'Applicant@123'
      })
    });
    const data = await res.json();
    applicantToken = data.token || null;
    record(
      'Applicant login',
      res.status === 200 && !!applicantToken,
      data.user?.role || data.message,
      Date.now() - start
    );
  }

  if (applicantToken) {
    const { value, ms } = await timed(() =>
      getJson(`${API}/api/applications/list/my-applications?limit=5`, {
        headers: { Authorization: `Bearer ${applicantToken}` }
      })
    );
    const apps = value.data?.applications || [];
    record(
      'Applicant my-applications',
      value.status === 200,
      `${Array.isArray(apps) ? apps.length : 0} apps`,
      ms
    );
  }

  {
    const start = Date.now();
    const res = await fetch(`${API}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'employer.e2e@intellihire.test',
        password: 'Employer@123'
      })
    });
    const data = await res.json();
    const token = data.token;
    record(
      'Employer login',
      res.status === 200 && !!token,
      data.user?.role || data.message,
      Date.now() - start
    );

    if (token) {
      const { value, ms } = await timed(() =>
        getJson(`${API}/api/rankings/jobs/available`, {
          headers: { Authorization: `Bearer ${token}` }
        })
      );
      const jobs = value.data?.jobs || [];
      record(
        'Employer rankings jobs/available',
        value.status === 200 && value.data?.success === true,
        `${jobs.length} jobs (company-scoped)`,
        ms
      );
    }
  }

  const passed = results.filter(r => r.ok).length;
  const failed = results.length - passed;
  console.log(`\n=== Summary: ${passed}/${results.length} passed ===\n`);

  const __dirname = dirname(fileURLToPath(import.meta.url));
  const out = join(__dirname, '..', 'docs', 'live-smoke-results.md');
  const lines = [
    '# Live Smoke Results',
    '',
    `_Generated ${new Date().toISOString()}_`,
    '',
    `| Check | Result | Detail | ms |`,
    `| --- | --- | --- | ---: |`,
    ...results.map(
      r =>
        `| ${r.name} | **${r.ok ? 'PASS' : 'FAIL'}** | ${r.detail || '—'} | ${r.ms} |`
    ),
    '',
    `**Overall:** ${failed === 0 ? 'PASS' : 'FAIL'} (${passed}/${results.length})`,
    ''
  ];
  writeFileSync(out, lines.join('\n'), 'utf8');
  console.log(`Wrote ${out}`);
  process.exit(failed === 0 ? 0 : 1);
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
