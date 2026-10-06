import { chromium } from 'playwright';

const BASE = 'http://localhost:3000';
const API = 'http://localhost:5000/api';

async function authContext(page) {
  const login = await fetch(`${API}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: 'admin@intellihire.com',
      password: 'Admin@123'
    })
  });
  const data = await login.json();
  await page.goto(`${BASE}/login/`, { waitUntil: 'domcontentloaded' });
  await page.evaluate(
    ({ token, user }) => {
      localStorage.setItem('token', token);
      localStorage.setItem('user', JSON.stringify(user));
    },
    { token: data.token, user: data.user }
  );
}

async function measureNav(page, label, path) {
  const apiCalls = [];
  const handler = req => {
    if (req.url().includes('/api/')) apiCalls.push(req.url());
  };
  page.on('request', handler);
  const start = Date.now();
  await page.goto(`${BASE}${path}`, { waitUntil: 'networkidle', timeout: 90000 });
  const elapsed = Date.now() - start;
  page.off('request', handler);
  return { label, ms: elapsed, apiCount: apiCalls.length, bulk: apiCalls.filter(u => u.includes('limit=1000')).length };
}

async function measureClick(page, label, hrefPart) {
  const apiCalls = [];
  const handler = req => {
    if (req.url().includes('/api/')) apiCalls.push(req.url());
  };
  page.on('request', handler);
  const start = Date.now();
  await page.locator(`a[href*="${hrefPart}"]`).first().click();
  await page.waitForLoadState('networkidle', { timeout: 90000 });
  const elapsed = Date.now() - start;
  page.off('request', handler);
  return { label, ms: elapsed, apiCount: apiCalls.length, bulk: apiCalls.filter(u => u.includes('limit=1000')).length };
}

const browser = await chromium.launch({ headless: true });
const page = await browser.newPage();

try {
  await authContext(page);

  console.log('=== COLD LOAD (first visit) ===');
  const cold = [];
  for (const [label, path] of [
    ['Dashboard', '/dashboard/admin/'],
    ['Jobs', '/dashboard/admin/jobs/'],
    ['Analytics', '/dashboard/admin/analytics/'],
    ['Reports', '/dashboard/admin/reports/'],
    ['Banners', '/dashboard/admin/banners/']
  ]) {
    cold.push(await measureNav(page, label, path));
  }
  console.table(cold.map(r => ({ Page: r.label, 'Load ms': r.ms, APIs: r.apiCount, Bulk: r.bulk })));
  console.log(`Avg cold load: ${Math.round(cold.reduce((s,r)=>s+r.ms,0)/cold.length)}ms\n`);

  console.log('=== WARM TAB SWITCH (sidebar clicks) ===');
  await page.goto(`${BASE}/dashboard/admin/`, { waitUntil: 'networkidle' });
  const warm = [];
  for (const [label, href] of [
    ['→ Jobs', '/dashboard/admin/jobs'],
    ['→ Analytics', '/dashboard/admin/analytics'],
    ['→ Reports', '/dashboard/admin/reports'],
    ['→ Banners', '/dashboard/admin/banners'],
    ['→ Dashboard', '/dashboard/admin']
  ]) {
    warm.push(await measureClick(page, label, href));
  }
  console.table(warm.map(r => ({ Nav: r.label, 'Switch ms': r.ms, APIs: r.apiCount, Bulk: r.bulk })));
  console.log(`Avg tab switch: ${Math.round(warm.reduce((s,r)=>s+r.ms,0)/warm.length)}ms\n`);

  const allBulk = [...cold, ...warm].every(r => r.bulk === 0);
  console.log(allBulk ? 'PASS: No bulk limit=1000 API calls detected.' : 'FAIL: Bulk fetches still present.');
} catch (e) {
  console.error('FAILED:', e.message);
  process.exitCode = 1;
} finally {
  await browser.close();
}
