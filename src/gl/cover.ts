// The cover's plate carries the whole of its words leaf in reverse: the wordmark, the statement
// and the wall of titles. The wall is laid out by the browser and changes with the window, so
// the mask for the plate is drawn here from the page itself: white wherever the leaf prints
// black. (A poem's plate needs none of this: its mask is made at build time, by build-type.mjs.)
import type { Rect } from './stage';

type Word = { text: string; rect: DOMRect };

/** Every word of `el` with the box the browser set it in. A word never wraps, so one box each. */
function words(el: Element): Word[] {
  const out: Word[] = [];
  const walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  for (let node = walk.nextNode(); node; node = walk.nextNode()) {
    const text = node.textContent || '';
    for (const m of text.matchAll(/\S+/g)) {
      const range = document.createRange();
      range.setStart(node, m.index!);
      range.setEnd(node, m.index! + m[0].length);
      const rect = range.getBoundingClientRect();
      if (rect.width > 0) out.push({ text: m[0], rect });
    }
  }
  return out;
}

/** Draw the text of `el` where the page has it, in `fill`. `k` is canvas px per page px. */
function type(g: CanvasRenderingContext2D, el: Element, at: Rect, k: number, fill: string) {
  const cs = getComputedStyle(el);
  g.font = `${cs.fontStyle} ${cs.fontWeight} ${parseFloat(cs.fontSize) * k}px ${cs.fontFamily}`;
  const wide = parseFloat(cs.fontStretch) || 100;
  try { // the width axis and the tracking, where the canvas knows them
    (g as any).fontStretch = wide >= 143 ? 'extra-expanded' : wide >= 119 ? 'expanded' : wide >= 106 ? 'semi-expanded' : 'normal';
    (g as any).letterSpacing = `${(parseFloat(cs.letterSpacing) || 0) * k}px`;
  } catch { /* an older canvas sets the plain face: close enough at this size */ }
  g.fillStyle = fill;
  g.textAlign = 'center';
  g.textBaseline = 'alphabetic';
  const upper = cs.textTransform === 'uppercase';
  for (const w of words(el)) {
    const text = upper ? w.text.toUpperCase() : w.text;
    const m = g.measureText(text);
    const up = m.fontBoundingBoxAscent ?? parseFloat(cs.fontSize) * k * 0.8, down = m.fontBoundingBoxDescent ?? parseFloat(cs.fontSize) * k * 0.2;
    g.fillText(text, (w.rect.left + w.rect.width / 2 - at.left) * k, (w.rect.top + w.rect.height / 2 - at.top) * k + (up - down) / 2);
  }
}

/** The mask of the cover's words leaf and the rectangle of the page it covers, or null if this
 *  is not the cover. `mark` is the wordmark's own mask (white on black); `reach` is how far
 *  from the gutter a plate can print (a leaf's width): a longer leaf is cut off there. */
export function coverMask(mark: CanvasImageSource | null, reach: number, tall: boolean): { canvas: HTMLCanvasElement; rect: Rect } | null {
  const leaf = document.querySelector<HTMLElement>('#main .leaf--words.home');
  const head = leaf?.querySelector<HTMLElement>('.wordmark');
  const wall = leaf?.querySelector<HTMLElement>('.wall');
  if (!leaf || !head || !wall) return null;
  const h = head.getBoundingClientRect(), w = wall.getBoundingClientRect();
  const left = Math.min(h.left, w.left), right = Math.max(h.right, w.right);
  // On a wide page the plate reaches across the leaf, so the whole height is under it. On a
  // tall page the plate carries the wordmark and nothing else.
  const lede = leaf.querySelector('.lede');
  const bottom = tall ? Math.min(h.bottom, h.top + reach) : w.bottom;
  const rect: Rect = { left, top: h.top, width: right - left, height: bottom - h.top };
  if (rect.width < 2 || rect.height < 2) return null;
  const k = Math.min(2, 2048 / Math.max(rect.width, rect.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(rect.width * k);
  canvas.height = Math.round(rect.height * k);
  const g = canvas.getContext('2d')!;
  g.fillStyle = '#000';
  g.fillRect(0, 0, canvas.width, canvas.height);
  if (mark) g.drawImage(mark, (h.left - rect.left) * k, 0, h.width * k, h.height * k);
  if (tall) return { canvas, rect };
  if (lede) type(g, lede, rect, k, '#fff');
  for (const label of wall.querySelectorAll('.wall__head span')) type(g, label, rect, k, '#fff');
  for (const cell of wall.querySelectorAll<HTMLElement>('.cell')) { // a brick prints black, its title is left bare
    const li = cell.parentElement!;
    const b = { left: li.offsetLeft, top: li.offsetTop, width: li.offsetWidth, height: li.offsetHeight }; // where it rests, even while it is lifted
    const o = li.offsetParent!.getBoundingClientRect();
    g.fillStyle = '#fff';
    g.fillRect((o.left + b.left - rect.left) * k, (o.top + b.top - rect.top) * k, b.width * k, b.height * k);
    type(g, cell, rect, k, '#000');
  }
  return { canvas, rect };
}
