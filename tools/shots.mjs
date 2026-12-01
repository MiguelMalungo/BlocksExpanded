#!/usr/bin/env node
// Dev utility: screenshots of the built site in a headless browser, at chosen moments.
//   node tools/shots.mjs <out-dir> <spec> [<spec> ...]
//   spec = path[@WxH][+turn][+turn][+wait=ms][+next]   e.g.  /block/void/+turn   /@390x844
// Needs the built site served on port 4400 and a Chrome that Playwright can drive.
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright';

const [out, ...specs] = process.argv.slice(2);
fs.mkdirSync(out, { recursive: true });
const args = ['--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'];
const browser = await chromium.launch({ channel: 'chrome', args }).catch(() => chromium.launch({ args }));
for (const spec of specs) {
  const [head, ...steps] = spec.split('+');
  const [p, size] = head.split('@');
  const [w, h] = (size || '1440x900').split('x').map(Number);
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: w < 700 ? 2 : 1, hasTouch: w < 700, isMobile: w < 700 });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto(`http://127.0.0.1:4400${p}`, { waitUntil: 'load' });
  await page.waitForTimeout(6500); // the block arrives, prints, stands
  const name = (p.replace(/\W+/g, '-').replace(/^-|-$/g, '') || 'home') + (size ? `-${size}` : '');
  let n = 0;
  const shot = async (tag) => page.screenshot({ path: path.join(out, `${name}-${n++}${tag ? '-' + tag : ''}.png`) });
  await shot('rest');
  for (const s of steps) {
    if (s === 'turn') { await page.click('[data-turn-button]'); await page.waitForTimeout(1600); await shot('turn'); }
    else if (s === 'next') { await page.click('[data-nav="next"]'); await page.waitForTimeout(700); await shot('next-a'); await page.waitForTimeout(700); await shot('next-b'); await page.waitForTimeout(2600); await shot('next-c'); }
    else if (s.startsWith('wait=')) { await page.waitForTimeout(+s.slice(5)); await shot('wait'); }
    else if (s.startsWith('hover=')) { await page.hover(`.cell[href$="/block/${s.slice(6)}/"]`); await page.waitForTimeout(2200); await shot('hover'); }
  }
  if (errors.length) console.log(spec, 'ERRORS', errors.slice(0, 4));
  await ctx.close();
}
await browser.close();
console.log('shots in', out);
