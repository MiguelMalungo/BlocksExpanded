#!/usr/bin/env node
// Block setting. Solves every sentence as a broadside block from the font's own metrics:
// each line is set to exactly the same measure, heavy lines narrow and tall, the lines between
// them wide and small. The measure is taken from ink to ink: a line starts where its first
// letter's ink starts and ends where its last letter's ink ends, and a full stop, comma, colon
// or semicolon at the end of a line hangs outside the measure. Writes
//   src/data/type.json          widths and sizes per line (the page sets real text from it)
//   public/plates/<slug>.png    the same outlines as a mask, cut into the block's copper plate
//   .proofs/type-*.png          contact sheets for review (with --proof)
// Run: npm run type [-- --proof]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as fontkit from 'fontkit';
import sharp from 'sharp';
import { poems } from '../src/data/poems.ts';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const font = fontkit.openSync(path.join(root, 'src/assets/fonts/science-gothic-100_900-normal.woff2'));
const UPM = font.unitsPerEm;
const CAP = font.capHeight / UPM; // 0.7: the line box is trimmed to this
const PROOF = process.argv.includes('--proof');

// ---- the rules of the setting (all lengths in units of the measure) -------------------------
export const RULES = {
  gap: 0.03, // space between lines
  big: { wght: 900, wdth: 50, cap: [0.105, 0.31] }, // lines that carry the sentence
  small: { wght: 800, wdth: 185, cap: [0.043, 0.082] }, // the lines between
  catch: { wght: 800, wdth: 150, cap: 0.058, pad: 0.035 }, // a word too short to fill the measure: centred between two bars
};

const instances = new Map();
const inst = (wght, wdth) => {
  const k = `${wght}|${wdth.toFixed(3)}`;
  if (!instances.has(k)) instances.set(k, font.getVariation({ wght, wdth }));
  return instances.get(k);
};
/** Advance width of `text` in em. */
function advance(text, wght, wdth) {
  const run = inst(wght, wdth).layout(text);
  return run.positions.reduce((a, p) => a + p.xAdvance, 0) / UPM;
}
const HANG = new Set(['.', ',', ';', ':']); // at the end of a line these hang outside the measure
/** Where the ink of `text` lies, in em from its origin: `left` where it starts, `body` where
 *  the last letter ends, `end` where the whole line ends (punctuation that hangs included),
 *  and `adv`, the advance. With `hang` false the punctuation counts as part of the body. */
function ink(text, wght, wdth, hang = true) {
  const run = inst(wght, wdth).layout(text);
  const chars = [...text];
  let letters = run.glyphs.length;
  if (hang && chars.length === letters) while (letters > 1 && HANG.has(chars[letters - 1])) letters--;
  let x = 0, left = null, body = 0, end = 0;
  run.glyphs.forEach((g, i) => {
    const b = g.bbox;
    if (Number.isFinite(b.minX) && b.maxX > b.minX) { // a space has no ink
      if (left === null) left = x + b.minX;
      if (i < letters) body = x + b.maxX;
      end = x + b.maxX;
    }
    x += run.positions[i].xAdvance;
  });
  left ??= 0;
  return { left: left / UPM, body: body / UPM, end: end / UPM, adv: x / UPM, width: (body - left) / UPM };
}
/** How far the ink of `text` hangs below the baseline, in em (commas, semicolons, Q). */
function descent(text, wght, wdth) {
  const run = inst(wght, wdth).layout(text);
  const low = Math.min(0, ...run.glyphs.map((g) => g.bbox.minY));
  return -low / UPM;
}
/** The width axis value at which the ink of `text` is `em` wide (it grows with width). */
function widthFor(text, wght, em) {
  let lo = 50, hi = 200;
  if (ink(text, wght, lo).width >= em) return lo;
  if (ink(text, wght, hi).width <= em) return hi;
  for (let i = 0; i < 26; i++) {
    const mid = (lo + hi) / 2;
    if (ink(text, wght, mid).width > em) hi = mid; else lo = mid;
  }
  return (lo + hi) / 2;
}

/** One line set to the measure. All lengths are fractions of the measure:
 *  s font size, i how far the text starts left of the measure (the first letter's side bearing),
 *  a the advance of the whole line, e how far its ink runs past the measure (hanging punctuation).
 *  A catchword has tw, the width of its ink, and j, the side bearing after its last glyph. */
function setLine(text, big) {
  const up = text.toUpperCase();
  const r = big ? RULES.big : RULES.small;
  const [lo, hi] = r.cap;
  let w = r.wdth;
  let s = 1 / ink(up, r.wght, w).width;
  if (s * CAP > hi) { // too tall: widen until it comes down
    w = widthFor(up, r.wght, CAP / hi);
    s = 1 / ink(up, r.wght, w).width;
  } else if (s * CAP < lo) { // too small: narrow until it comes up
    w = widthFor(up, r.wght, CAP / lo);
    s = 1 / ink(up, r.wght, w).width;
  }
  if (!big && CAP / advance(up, r.wght, w) > hi * 1.18) { // still too tall at the widest: a catchword between bars
    const c = RULES.catch;
    const size = c.cap / CAP;
    const m = ink(up, c.wght, c.wdth, false);
    return { t: text, k: 'c', w: c.wdth, g: c.wght, s: size, d: descent(up, c.wght, c.wdth) * size, tw: m.width * size, i: m.left * size, j: (m.adv - m.end) * size, a: m.adv * size, e: 0 };
  }
  w = +w.toFixed(2);
  const m = ink(up, r.wght, w);
  s = 1 / m.width;
  return { t: text, k: big ? 'b' : 's', w, g: r.wght, s, d: descent(up, r.wght, w) * s, i: m.left * s, a: m.adv * s, e: Math.max(0, (m.end - m.left) * s - 1) };
}

function setBlock(set) {
  const lines = set.split('|').map((l) => setLine(l.replace(/^\*/, ''), l.startsWith('*')));
  // A comma under a tall line hangs into the next one: the gap after a line grows by its descent.
  lines.forEach((l, i) => { l.d = i < lines.length - 1 && l.d > 0.006 ? +(l.d * 0.82).toFixed(5) : 0; });
  const h = lines.reduce((a, l) => a + l.s * CAP + l.d, 0) + RULES.gap * (lines.length - 1);
  return finish(lines, h);
}
const round = (v) => (v === undefined ? undefined : +v.toFixed(5));
/** A block as it is stored: `ar` its measure over its height, `r` how far hanging punctuation runs past the measure. */
function finish(lines, h) {
  const r = Math.max(0, ...lines.map((l) => l.e || 0));
  return {
    ar: +(1 / h).toFixed(4),
    r: r > 0 ? +(Math.ceil(r * 1e4) / 1e4).toFixed(4) : undefined,
    lines: lines.map((l) => ({ t: l.t, k: l.k, w: l.w, g: l.g, s: round(l.s), d: l.d, i: round(l.i), a: round(l.a), tw: round(l.tw), j: round(l.j) })),
  };
}

// ---- outlines (for the plate masks and the proofs) -------------------------------------------
/** SVG path data for a set block, `M` px wide, origin top-left. */
function blockPaths(block, M, mirror = false) {
  let y = 0;
  const out = [];
  for (const l of block.lines) {
    const size = l.s * M;
    const capH = size * CAP;
    const up = l.t.toUpperCase();
    const run = inst(l.g, l.w).layout(up);
    const k = size / UPM;
    // the ink starts on the measure's left edge; a catchword's ink is centred between its bars
    let x = (l.k === 'c' ? (1 - l.tw) / 2 - l.i : -l.i) * M;
    if (l.k === 'c') {
      const bar = Math.max(0, ((1 - l.tw) / 2 - RULES.catch.pad) * M);
      const bh = capH; const by = y;
      out.push(`M0 ${by}h${bar}v${bh}h${-bar}z`, `M${M - bar} ${by}h${bar}v${bh}h${-bar}z`);
    }
    run.glyphs.forEach((g, i) => {
      const p = g.path.scale(k, -k).translate(x, y + capH);
      out.push(p.toSVG());
      x += run.positions[i].xAdvance * k;
    });
    y += capH + (RULES.gap + (l.d || 0)) * M;
  }
  const d = out.join('');
  return mirror ? `<g transform="translate(${M} 0) scale(-1 1)"><path d="${d}"/></g>` : `<path d="${d}"/>`;
}

// ---- build ------------------------------------------------------------------------------------
const data = { cap: CAP, gap: RULES.gap, catchPad: RULES.catch.pad, blocks: {}, headings: {} };
for (const p of poems) data.blocks[p.slug] = setBlock(p.set);

// Headings set the same way on the other pages.
const HEADINGS = {
  wordmark: '*BLOCKS|REDUX',
  colophon: 'HOW THIS BOOK|*IS PRINTED',
  missing: 'THIS|*BLOCK|HAS NOT BEEN|*CUT.',
};
for (const [k, set] of Object.entries(HEADINGS)) data.headings[k] = setBlock(set);
data.headings.wordmark = (() => { // BLOCKS runs the full measure, cap height 0.15 of it; REDUX runs the measure under it
  const g = 900, w = +widthFor('BLOCKS', g, CAP / 0.15).toFixed(2), m = ink('BLOCKS', g, w), s = 1 / m.width;
  const redux = (() => { // as wide as the font goes, whatever height that gives
    const r = RULES.small, n = ink('REDUX', r.wght, r.wdth), z = 1 / n.width;
    return { t: 'REDUX', k: 's', w: r.wdth, g: r.wght, s: z, d: 0, i: n.left * z, a: n.adv * z, e: 0 };
  })();
  const lines = [{ t: 'BLOCKS', k: 'b', w, g, s, d: 0, i: m.left * s, a: m.adv * s, e: 0 }, redux];
  const h = lines.reduce((a, l) => a + l.s * CAP, 0) + RULES.gap;
  return finish(lines, h);
})();

fs.writeFileSync(path.join(root, 'src/data/type.json'), JSON.stringify(data));

// Plate masks: white outlines on black, the measure 1536 px wide, tight to the block. Where
// punctuation hangs past the measure the mask is that much wider (the block's `r`), and the
// page lays it over a rectangle widened the same way.
const plates = path.join(root, 'public/plates');
fs.mkdirSync(plates, { recursive: true });
const M = 1536;
const jobs = [];
for (const [slug, block] of [...Object.entries(data.blocks), ...Object.entries(data.headings).map(([k, b]) => [`_${k}`, b])]) {
  const H = Math.ceil(M / block.ar);
  const W = Math.round(M * (1 + (block.r || 0)));
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><rect width="${W}" height="${H}" fill="#000"/><g fill="#fff">${blockPaths(block, M)}</g></svg>`;
  jobs.push(sharp(Buffer.from(svg)).greyscale().png({ compressionLevel: 9, palette: true, colours: 16 }).toFile(path.join(plates, `${slug}.png`)));
}
await Promise.all(jobs);

// The contents wall: each brick's length is its title's own width in em (800, width 112, tracked).
data.bricks = {};
for (const title of [...poems.map((p) => [p.slug, p.title]), ['colophon', 'Colophon']]) {
  const up = title[1].toUpperCase();
  data.bricks[title[0]] = +(advance(up, 800, 112) + 0.03 * up.length).toFixed(3);
}
fs.writeFileSync(path.join(root, 'src/data/type.json'), JSON.stringify(data));

const ars = Object.values(data.blocks).map((b) => b.ar);
console.log(`set ${poems.length} blocks; aspect ${Math.min(...ars).toFixed(2)} to ${Math.max(...ars).toFixed(2)}; ${Object.values(data.blocks).flatMap((b) => b.lines).filter((l) => l.k === 'c').length} catchwords`);

// ---- share images (--og): the spread as a 1200 x 630 card, one per poem ---------------------
if (process.argv.includes('--og')) {
  const dir = path.join(root, 'public/og');
  fs.mkdirSync(dir, { recursive: true });
  const BG = '#e2431c', INK = '#0a0908';
  const OW = 1200, OH = 630, SPINE_X = 574, SPINE_W = 30, PIC = OH;
  /** A grey ink map as an RGBA layer: black ink and white ink on nothing. */
  const inkLayers = new Map();
  async function inkLayer(name) {
    if (!inkLayers.has(name)) {
      const { data, info } = await sharp(path.join(root, `public/cuts/${name}-1024.webp`)).resize(PIC, PIC).greyscale().raw().toBuffer({ resolveWithObject: true });
      const out = Buffer.alloc(info.width * info.height * 4);
      for (let i = 0; i < data.length; i++) {
        const g = data[i];
        const black = g < 128;
        out[i * 4] = out[i * 4 + 1] = out[i * 4 + 2] = black ? 10 : 250;
        out[i * 4 + 3] = black ? Math.min(255, (128 - g) * 2) : Math.min(255, (g - 128) * 2);
      }
      inkLayers.set(name, await sharp(out, { raw: { width: info.width, height: info.height, channels: 4 } }).png().toBuffer());
    }
    return inkLayers.get(name);
  }
  /** A line of small caps as outlines. */
  function caps(text, x, y, size, wght = 700, wdth = 135, track = 0.12) {
    const run = inst(wght, wdth).layout(text.toUpperCase());
    const k = size / UPM;
    let d = '';
    run.glyphs.forEach((g, i) => {
      d += g.path.scale(k, -k).translate(x, y).toSVG();
      x += run.positions[i].xAdvance * k + track * size;
    });
    return { d, end: x };
  }
  const label = (text, x, y) => {
    const t = caps(text, x + 12, y + 20, 12.5);
    return `<rect x="${x}" y="${y}" width="${t.end - x + 12 - 1.5}" height="30" fill="${INK}"/><path d="${t.d}" fill="${BG}"/>`;
  };
  const pad2 = (n) => String(n).padStart(2, '0');
  const cards = [
    ...poems.map((p) => ({ file: `og/${p.slug}.jpg`, block: data.blocks[p.slug], cut: p.cut, tag: `${pad2(p.n)} / 67`, name: p.title })),
    { file: 'og.jpg', block: data.headings.wordmark, render: 'cover', tag: '67 poems', name: 'Miguel Ferraz Guedes' },
  ];
  for (const c of cards) {
    const maxW = SPINE_X - 2 * 56, maxH = OH - 2 * 96;
    const w = Math.min(maxW, maxH * c.block.ar), h = w / c.block.ar;
    const x = 56, y = OH - 92 - h; // the block rests on the bottom margin, as on the page
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${OW}" height="${OH}">
      <rect width="${OW}" height="${OH}" fill="${BG}"/>
      <g transform="translate(${x} ${Math.max(96, y)})" fill="${INK}">${blockPaths(c.block, w)}</g>
      ${label('Blocks Redux', 56, 40)}
      <path d="${caps(c.name, 56, OH - 44, 12.5, 800).d}" fill="${INK}"/>
      <path d="${caps(c.tag, SPINE_X - 56 - 86, OH - 44, 12.5, 600).d}" fill="${INK}"/>
    </svg>`;
    const spine = `<svg xmlns="http://www.w3.org/2000/svg" width="${OW}" height="${OH}"><rect x="${SPINE_X}" width="${SPINE_W}" height="${OH}" fill="${INK}"/><rect x="${SPINE_X}" width="3" height="${OH}" fill="#c96a42"/><rect x="${SPINE_X + SPINE_W - 3}" width="3" height="${OH}" fill="#c96a42"/></svg>`;
    // a poem's card carries its picture; the cover's carries the block itself, lying on the page
    const right = c.render
      ? { input: await sharp(path.join(root, `assets-src/renders/${c.render}.webp`)).resize({ height: OH - 36 }).toBuffer(), left: SPINE_X + SPINE_W + 62, top: 18 }
      : { input: await inkLayer(c.cut), left: SPINE_X + SPINE_W - 12, top: 0 };
    await sharp(Buffer.from(svg))
      .composite([right, { input: Buffer.from(spine), left: 0, top: 0 }])
      .jpeg({ quality: 84, mozjpeg: true })
      .toFile(path.join(root, 'public', c.file));
  }
  console.log(`${cards.length} share images in public/og`);
}

if (PROOF) {
  const dir = path.join(root, '.proofs');
  fs.mkdirSync(dir, { recursive: true });
  const W = 300, PAD = 26, COLS = 6, PER = 18;
  const list = Object.entries(data.blocks);
  for (let sheet = 0; sheet * PER < list.length; sheet++) {
    const items = list.slice(sheet * PER, sheet * PER + PER);
    const rows = Math.ceil(items.length / COLS);
    const cellH = 420;
    let body = '';
    items.forEach(([slug, block], i) => {
      const x = PAD + (i % COLS) * (W + PAD), y = PAD + Math.floor(i / COLS) * (cellH + PAD);
      body += `<g transform="translate(${x} ${y})"><text x="0" y="-8" font-family="Helvetica" font-size="11" fill="#0a0908">${sheet * PER + i + 1} ${slug}  ar ${block.ar}</text><g fill="#0a0908">${blockPaths(block, W)}</g></g>`;
    });
    const SW = PAD + COLS * (W + PAD), SH = PAD + rows * (cellH + PAD);
    await sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${SW}" height="${SH}"><rect width="100%" height="100%" fill="#E2431C"/>${body}</svg>`)).png().toFile(path.join(dir, `type-${sheet + 1}.png`));
  }
  console.log('proofs in .proofs/');
}
