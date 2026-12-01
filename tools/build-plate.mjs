#!/usr/bin/env node
// The still of the block lying on the picture leaf (the cover and the 404) is a photograph of
// the live block, so the still and the real thing are the same object in the same light. This
// opens the built 404 page, where the block lies with a blank plate up, at four window shapes,
// and saves what is on the picture leaf.
//   node tools/build-plate.mjs [address of the built site]      default http://127.0.0.1:4400/
// Needs the built site on a local server (astro preview, or any static server) and a Chrome
// that Playwright can drive. Build, run this, build again.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { chromium } from 'playwright';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const base = process.argv[2] || 'http://127.0.0.1:4400/';
const out = path.join(root, 'public/renders');
// name, window, width of the file. Each is used for the windows whose leaf is near its shape
// (src/components/Plate.astro has the same four names). Tall windows get one still, so that a
// phone's address bar sliding away never changes the picture.
const SHOTS = [
  ['desk', 1440, 860, 1040],
  ['desk-narrow', 1024, 768, 740],
  ['desk-wide', 1920, 880, 1160],
  ['tall', 450, 810, 900],
];

const args = ['--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'];
const browser = await chromium.launch({ channel: 'chrome', args }).catch(() => chromium.launch({ args }));
const sizes = {};
for (const [name, w, h, width] of SHOTS) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2 });
  const page = await ctx.newPage();
  await page.goto(new URL('404.html', base).href, { waitUntil: 'load' });
  await page.waitForFunction(() => {
    const c = document.documentElement.classList;
    return c.contains('gl-on') && !c.contains('gl-pending');
  }, null, { timeout: 30000 });
  await page.mouse.move(w / 2, h / 2); // the eye over the middle of the page
  await page.waitForTimeout(3000); // the block has come to rest and the eye has settled
  await page.addStyleTag({ content: '.frame, .skip-link { visibility: hidden !important }' });
  const sharpness = await page.evaluate(() => { const c = document.querySelector('#gl canvas'); return c.width / c.clientWidth; });
  const box = await page.locator('#main .leaf--cut').boundingBox();
  const png = await page.screenshot({ clip: box });
  const height = Math.round((width * box.height) / box.width);
  const file = path.join(out, `plate-${name}.webp`);
  await sharp(png).resize({ width, height, fit: 'fill' }).webp({ quality: 76 }).toFile(file);
  sizes[name] = { w: width, h: height };
  console.log(`plate-${name}.webp`, `${width}x${height}`, `${Math.round(fs.statSync(file).size / 1024)} KB`, `leaf ${Math.round(box.width)}x${Math.round(box.height)}`, `canvas at ${sharpness.toFixed(2)}x`);
  await ctx.close();
}
await browser.close();
fs.writeFileSync(path.join(root, 'src/data/plate.json'), JSON.stringify(sizes, null, 2) + '\n');
