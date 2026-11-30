// Render the report's figures to PNG, beside this file.
//
//   python3 report/figures/make_svgs.py
//   . stack/toolchain.sh && PLAYWRIGHT_MODULE=$PWD/stack/browser-tools/node_modules/playwright-core node report/figures/render.cjs
//
// Figures 1, 2 and 4 are the SVGs make_svgs.py writes, rasterised at twice their size (2600 px wide).
// Figure 3 is three excerpts of one screen of the prototype, the Virginia summary for demonstration
// household 3 (Jordan Elizabeth), taken from BASE_URL (default: the hosted site): the result, how it was
// reached, and the explanation of the credit. The inspection toolbar and its highlighting of every figure
// belong to the IRS's audit mode, not to what a filer would see, so they are hidden for the capture.
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright-core');
const fs = require('fs'); const path = require('path');
const HERE = __dirname;
const BASE = process.env.BASE_URL || 'https://gchickering21.github.io/direct-file-virginia/app/direct-file';
const ONLY = process.argv[2];   // optional: 1, 2, 3 or 4

(async () => {
  const browser = await chromium.launch();
  for (const name of ['figure-1-layers', 'figure-2-funnel', 'figure-4-data-flow']) {
    if (ONLY && !name.startsWith(`figure-${ONLY}-`)) continue;
    const svg = fs.readFileSync(path.join(HERE, `${name}.svg`), 'utf8');
    const [, w, h] = svg.match(/viewBox="0 0 (\d+) (\d+)"/);
    const page = await browser.newPage({ viewport: { width: +w, height: +h }, deviceScaleFactor: 2 });
    await page.setContent(`<body style="margin:0">${svg}</body>`);
    await page.screenshot({ path: path.join(HERE, `${name}.png`) });
    await page.close(); console.log('rendered', `${name}.png`);
  }
  if (!ONLY || ONLY === '3') {
    // The page scrolls inside its own container, so a full-page capture stops at the window's edge:
    // the window is made tall enough to hold the whole screen instead.
    const page = await browser.newPage({ viewport: { width: 900, height: 5200 }, deviceScaleFactor: 2 });
    await page.goto(`${BASE}/your-taxes/virginia/virginia-intro/?demo=3`, { waitUntil: 'load' }); await page.waitForTimeout(5000);
    await page.goto(`${BASE}/your-taxes/virginia/virginia-summary/`, { waitUntil: 'load' }); await page.waitForTimeout(3500);
    if (!/virginia-summary/.test(page.url())) throw new Error(`the household did not load: landed on ${page.url()}`);
    await page.addStyleTag({ content: `
      fact-link, fact-link a, fact-link a * { background: none !important; box-shadow: none !important; border: 0 !important; text-decoration: none !important; color: inherit !important; }
      main .va-math__total.hidden, main .va-result.hidden { display: none !important; }` });
    await page.evaluate(() => { for (const d of document.querySelectorAll('main details')) d.open = /^Line 23/.test((d.querySelector('summary')?.textContent || '').trim()); });
    await page.waitForTimeout(600);
    const rects = await page.evaluate(() => {
      const r = el => { const b = el.getBoundingClientRect(); return { x: b.x + scrollX, y: b.y + scrollY, width: b.width, height: b.height }; };
      const union = els => { const bs = els.map(r); const x = Math.min(...bs.map(b => b.x)), y = Math.min(...bs.map(b => b.y)); return { x, y, width: Math.max(...bs.map(b => b.x + b.width)) - x, height: Math.max(...bs.map(b => b.y + b.height)) - y }; };
      const vis = sel => Array.from(document.querySelectorAll(sel)).filter(e => e.offsetParent !== null && !e.classList.contains('hidden'));
      const table = Array.from(document.querySelectorAll('main table')).find(t => /How Virginia got there/.test(t.caption?.innerText || ''));
      const details = Array.from(document.querySelectorAll('main details')).find(d => d.open);
      if (!table || !details) throw new Error('the summary screen has changed: the result table or the Line 23 explanation was not found');
      return { result: r(vis('main .va-result')[0].parentElement.closest('div, section') || vis('main .va-result')[0]), resultTight: union(vis('main .va-result')), math: union([table, ...vis('main .va-math__total')]), why: r(details) };
    });
    const pad = (b, p) => ({ x: Math.max(0, b.x - p), y: Math.max(0, b.y - p), width: b.width + 2 * p, height: b.height + 2 * p });
    const parts = [['a', pad(rects.resultTight, 26)], ['b', pad(rects.math, 14)], ['c', pad(rects.why, 14)]];
    const shots = [];
    const full = { w: 900, h: 5200 };
    for (const [k, c] of parts) {
      const clip = { x: Math.floor(c.x), y: Math.floor(c.y), width: Math.ceil(Math.min(c.width, full.w - c.x)), height: Math.ceil(Math.min(c.height, full.h - c.y)) };
      const f = path.join(HERE, `.figure-3-${k}.png`); if (clip.height <= 0 || clip.y >= full.h) throw new Error(`excerpt ${k} lies outside the window: make the window taller`);
      await page.screenshot({ path: f, clip }); shots.push([k, f, clip]);
    }
    await page.close();
    // the three excerpts on one sheet, lettered
    const label = { a: 'a. The result', b: 'b. How it was reached', c: 'c. The credit, explained, and what was given up for it' };
    const html = `<body style="margin:0;background:#fff;font-family:system-ui,-apple-system,'Segoe UI',Helvetica,Arial,sans-serif;width:900px">
      <div style="padding:20px 24px">${shots.map(([k, f, c]) => `<p style="font-size:17px;font-weight:700;color:#191919;margin:14px 0 8px">${label[k]}</p>
      <img src="data:image/png;base64,${fs.readFileSync(f).toString('base64')}" style="width:${Math.min(852, Math.round(c.width))}px;border:1.5px solid #c2c2c2;border-radius:6px;display:block">`).join('')}</div></body>`;
    const sheet = await browser.newPage({ viewport: { width: 900, height: 600 }, deviceScaleFactor: 2 });
    await sheet.setContent(html); await sheet.waitForTimeout(300);
    await sheet.screenshot({ path: path.join(HERE, 'figure-3-jordan.png'), fullPage: true });
    for (const [, f] of shots) fs.unlinkSync(f);
    console.log('captured', 'figure-3-jordan.png', 'from', BASE);
  }
  await browser.close();
})().catch(e => { console.error('FAILED:', e.message.split('\n')[0]); process.exit(1); });
