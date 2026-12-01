#!/usr/bin/env node
// Prints the swarms. Each of the 61 coded forms (src/gl/forms.ts) is pressed flat, the way the
// block presses it on the page, and written as an ink map like the drawn pictures:
//   public/cuts/swarm-<slug>-<size>.webp   one grey channel (mid grey = bare page)
//   src/data/cuts.json                      gets an entry per swarm
//   .proofs/swarms-*.png                    contact sheets (with --proof)
// Run: npm run swarms [-- --proof]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { forms, buildForm, swarmCut } from '../src/gl/forms.ts';
import { poems } from '../src/data/poems.ts';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const out = path.join(root, 'public/cuts');
const SIZES = [640, 1024, 1600];
export const COUNT = 46000; // particles in a swarm
export const RADIUS = 0.31; // the swarm's radius, as a fraction of the picture's width
export const DOT = 0.0075; // a particle's diameter, as a fraction of that radius

/** One swarm pressed flat into a size x size ink map. */
function print(points, size) {
  const black = new Float32Array(size * size), white = new Float32Array(size * size);
  const R = RADIUS * size, c = size / 2;
  for (let i = 0; i < points.length; i += 6) {
    const x = c + points[i] * R, y = c - points[i + 1] * R, z = points[i + 2];
    const rad = Math.max(0.45, (points[i + 4] * DOT * R * (1 + 0.3 * z)) / 2);
    const weight = 0.62 + 0.38 * Math.min(1, Math.max(0, (z + 1) / 2)); // far grains print lighter
    const buf = points[i + 3] > 0.5 ? white : black;
    const x0 = Math.max(0, Math.floor(x - rad - 1)), x1 = Math.min(size - 1, Math.ceil(x + rad + 1));
    const y0 = Math.max(0, Math.floor(y - rad - 1)), y1 = Math.min(size - 1, Math.ceil(y + rad + 1));
    for (let py = y0; py <= y1; py++) for (let px = x0; px <= x1; px++) {
      const d = Math.hypot(px + 0.5 - x, py + 0.5 - y);
      const cov = Math.min(1, Math.max(0, rad + 0.5 - d));
      if (cov > 0) buf[py * size + px] += cov * weight;
    }
  }
  const grey = Buffer.alloc(size * size);
  let ink = 0;
  for (let i = 0; i < grey.length; i++) {
    const w = 1 - Math.exp(-white[i] * 1.7), b = (1 - Math.exp(-black[i] * 1.5)) * (1 - w);
    ink += b + w;
    grey[i] = Math.round(255 * Math.min(1, Math.max(0, 0.5 + 0.5 * (0.96 * w - b))));
  }
  return { grey, ink: ink / grey.length };
}

fs.mkdirSync(out, { recursive: true });
const cutsFile = path.join(root, 'src/data/cuts.json');
const cuts = JSON.parse(fs.readFileSync(cutsFile, 'utf8'));
const only = process.argv.find((a) => a.startsWith('--only='))?.slice(7).split(',');
const proofs = [];
for (const slug of Object.keys(forms)) {
  if (only && !only.includes(slug)) continue;
  const points = buildForm(slug, COUNT);
  for (const size of SIZES) {
    const { grey, ink } = print(points, size);
    await sharp(grey, { raw: { width: size, height: size, channels: 1 } }).webp({ quality: 78, effort: 6 }).toFile(path.join(out, `${swarmCut(slug)}-${size}.webp`));
    if (size === 640) proofs.push({ slug, grey });
    if (size === 1024) cuts[swarmCut(slug)] = { swarm: true, paper: [226, 67, 28], box: [0.16, 0.16, 0.84, 0.84], focus: [0.5, 0.5], ink: +ink.toFixed(4), white: 0, touches: { top: false, bottom: false, left: false, right: false } };
  }
  process.stdout.write('.');
}
fs.writeFileSync(cutsFile, JSON.stringify(cuts, null, 1));
console.log(`\n${Object.keys(forms).length} swarms printed`);

if (process.argv.includes('--proof')) {
  const dir = path.join(root, '.proofs');
  fs.mkdirSync(dir, { recursive: true });
  const T = 400, COLS = 6, PER = 12;
  for (let s = 0; s * PER < proofs.length; s++) {
    const items = proofs.slice(s * PER, s * PER + PER);
    const rows = Math.ceil(items.length / COLS);
    const sheet = Buffer.alloc(COLS * T * rows * T * 3);
    const BG = [0xe2, 0x43, 0x1c];
    for (let i = 0; i < sheet.length; i += 3) { sheet[i] = BG[0]; sheet[i + 1] = BG[1]; sheet[i + 2] = BG[2]; }
    for (const [k, it] of items.entries()) {
      const { data: small, info } = await sharp(it.grey, { raw: { width: 640, height: 640, channels: 1 } }).resize(T, T).raw().toBuffer({ resolveWithObject: true });
      const ox = (k % COLS) * T, oy = Math.floor(k / COLS) * T;
      for (let y = 0; y < T; y++) for (let x = 0; x < T; x++) {
        const v = small[(y * T + x) * info.channels] / 255, o = ((oy + y) * COLS * T + ox + x) * 3;
        for (let ch = 0; ch < 3; ch++) { const B = BG[ch] / 255; sheet[o + ch] = Math.round(255 * (v <= 0.5 ? 2 * v * B : 1 - 2 * (1 - v) * (1 - B))); }
      }
    }
    // each proof carries its poem's number and title, so a picture can be named when it is rejected
    const name = (slug) => { const p = poems.find((x) => x.slug === slug); return p ? `${String(p.n).padStart(2, '0')}  ${p.title}` : slug; };
    const labels = items.map((it, k) => `<text x="${(k % COLS) * T + 12}" y="${Math.floor(k / COLS) * T + 26}" font-family="Helvetica" font-weight="bold" font-size="17" fill="#0a0908">${name(it.slug)}</text>`).join('');
    await sharp(sheet, { raw: { width: COLS * T, height: rows * T, channels: 3 } })
      .composite([{ input: Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${COLS * T}" height="${rows * T}">${labels}</svg>`), left: 0, top: 0 }])
      .png().toFile(path.join(dir, `swarms-${s + 1}.png`));
  }
  console.log('proofs in .proofs/');
}
