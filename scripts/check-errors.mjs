import { chromium } from 'playwright';

const urls = [
  'http://localhost:3000/',
  'http://localhost:3000/login',
  'http://localhost:3000/dashboard/applicant',
  'http://localhost:3000/dashboard/applicant/profile',
  'http://localhost:3000/dashboard/applicant/applications',
  'http://localhost:3000/dashboard/applicant/recommendations',
  'http://localhost:3000/jobs'
];

const browser = await chromium.launch({ headless: true });
const page = await browser.newPage();

for (const url of urls) {
  const errors = [];
  const onPage = (e) =>
    errors.push(
      `PAGE: ${e.message}\n${(e.stack || '').split('\n').slice(0, 8).join('\n')}`
    );
  const onConsole = (m) => {
    if (m.type() === 'error') errors.push(`CONSOLE: ${m.text()}`);
  };
  page.on('pageerror', onPage);
  page.on('console', onConsole);
  try {
    await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 45000 });
    await page.waitForTimeout(3500);
    const body = await page.locator('body').innerText().catch(() => '');
    console.log(`\n=== ${url} ===`);
    console.log('Application error overlay:', /Application error/i.test(body));
    console.log('Body snippet:', body.slice(0, 180).replace(/\s+/g, ' '));
    if (errors.length) console.log(errors.join('\n---\n'));
    else console.log('No captured JS errors');
  } catch (e) {
    console.log(`\n=== ${url} === NAV FAILED: ${e.message}`);
  }
  page.removeListener('pageerror', onPage);
  page.removeListener('console', onConsole);
}

await browser.close();
