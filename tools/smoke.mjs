import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { readFileSync } from 'node:fs';
import { extname } from 'node:path';
import { isAllowedPreviewFile } from './preview.mjs';

const types = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
  '.webmanifest': 'application/manifest+json',
  '.png': 'image/png',
  '.shortcut': 'application/octet-stream'
};

async function checkRemoteUrl(baseUrl) {
  const expected = readFileSync(new URL('../version.js', import.meta.url), 'utf8').match(/RELEASE\s*=\s*'([^']+)'/)?.[1] || '';
  const target = baseUrl.endsWith('/') ? baseUrl : baseUrl + '/';
  const [home, ver, offline] = await Promise.all([
    fetch(target),
    fetch(target + 'version.js'),
    fetch(target + 'offline.html')
  ]);
  const issues = [];
  if (!home.ok) issues.push(`index HTTP ${home.status}`);
  if (!ver.ok) issues.push(`version.js HTTP ${ver.status}`);
  if (!offline.ok) issues.push(`offline.html HTTP ${offline.status}`);
  const verText = ver.ok ? await ver.text() : '';
  if (expected && !verText.includes(expected)) issues.push(`version mismatch: expected ${expected}`);
  if (issues.length) {
    console.error('FAIL pages-smoke:', issues.join('; '));
    process.exit(1);
  }
  console.log(`PASS pages-smoke: ${target} (${expected || 'ok'}, index/version/offline 200)`);
}

async function runBrowserSmoke() {
  let playwright;
  try {
    playwright = await import('playwright');
  } catch {
    console.error('FAIL smoke: playwright not installed. Run inside GitHub Actions or install playwright.');
    process.exit(1);
  }

  const server = createServer(async (req, res) => {
    const path = new URL(req.url, 'http://localhost').pathname;
    const file = path === '/' ? 'index.html' : path.slice(1);
    if (isAllowedPreviewFile(file)) {
      try {
        const data = await readFile(new URL('../' + file, import.meta.url));
        res.writeHead(200, { 'Content-Type': types[extname(file)] || 'text/plain; charset=utf-8' });
        res.end(data);
        return;
      } catch { /* fallthrough 404 */ }
    }
    res.writeHead(404).end();
  });

  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  const url = `http://127.0.0.1:${port}/`;
  const browser = await playwright.chromium.launch();
  const failures = [];
  const viewports = [
    { name: 'desktop', width: 1280, height: 800 },
    { name: 'mobile', width: 390, height: 844 }
  ];

  try {
    for (const vp of viewports) {
      const context = await browser.newContext({ viewport: { width: vp.width, height: vp.height }, permissions: ['clipboard-read', 'clipboard-write'] });
      const page = await context.newPage();
      page.on('console', msg => { if (msg.type() === 'error') failures.push(`[${vp.name}] console.error: ${msg.text()}`); });
      page.on('pageerror', err => failures.push(`[${vp.name}] pageerror: ${err.message}`));
      page.on('response', res => { if (res.status() >= 400) failures.push(`[${vp.name}] HTTP ${res.status()}: ${res.url()}`); });
      await page.goto(url, { waitUntil: 'networkidle' });
      const layout = await page.evaluate(() => {
        const help = document.getElementById('help')?.getBoundingClientRect();
        const trash = document.getElementById('trash')?.getBoundingClientRect();
        return {
          overflow: document.documentElement.scrollWidth > window.innerWidth + 1,
          helpOk: Boolean(help && help.width >= 44 && help.height >= 44 && help.right <= window.innerWidth + 1),
          trashOk: Boolean(trash && trash.width >= 44 && trash.height >= 44 && trash.left >= -1)
        };
      });
      if (layout.overflow) failures.push(`[${vp.name}] horizontal overflow detected`);
      if (!layout.helpOk || !layout.trashOk) failures.push(`[${vp.name}] primary buttons off-screen or too small`);

      // Draw a stroke, verify persistence across reload, open help, share toast.
      await page.mouse.move(100, 220);
      await page.mouse.down();
      await page.mouse.move(220, 260, { steps: 6 });
      await page.mouse.up();
      await page.waitForTimeout(50);
      const savedBefore = await page.evaluate(() => localStorage.getItem('webNotePaper.ink.v1'));
      if (!savedBefore) failures.push(`[${vp.name}] stroke not persisted`);
      await page.reload({ waitUntil: 'networkidle' });
      const savedAfter = await page.evaluate(() => localStorage.getItem('webNotePaper.ink.v1'));
      if (savedAfter !== savedBefore) failures.push(`[${vp.name}] stroke lost after reload`);

      await page.click('#help');
      await page.waitForSelector('#guideBox[open]');
      await page.click('#shareApp');
      await page.waitForTimeout(150);
      const toastVisible = await page.evaluate(() => {
        const t = document.getElementById('toast');
        return Boolean(t && !t.hidden && t.textContent.trim());
      });
      if (!toastVisible) failures.push(`[${vp.name}] share toast did not appear`);
      await page.keyboard.press('Escape');
      await context.close();
    }
  } finally {
    await browser.close();
    server.close();
  }

  if (failures.length) {
    console.error(`FAIL smoke (${failures.length} issues):\n` + failures.join('\n'));
    process.exit(1);
  }
  console.log('PASS smoke: desktop(1280x800) + mobile(390x844), draw/persist/share/toast, 0 errors, 0 overflow');
}

const urlFlag = process.argv.indexOf('--url');
if (urlFlag !== -1 && process.argv[urlFlag + 1]) {
  await checkRemoteUrl(process.argv[urlFlag + 1]);
} else {
  await runBrowserSmoke();
}
