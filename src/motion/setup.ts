// Global motion for this site: runs once on the client, before the first page initializes.
import { navigate } from 'astro:transitions/client';
import { onPage, prefersReducedMotion } from '../engine';

/** fontkit and the browser agree on a line's width to a fraction of a percent. Take up the rest,
 *  so every line of a block ends exactly on the measure. */
function fitBlocks() {
  for (const line of document.querySelectorAll<HTMLElement>('.bt__l:not(.bt__l--c)')) {
    const text = line.firstElementChild as HTMLElement | null;
    if (!text) continue;
    text.style.removeProperty('--k');
    const want = line.getBoundingClientRect().width * (parseFloat(line.style.getPropertyValue('--a')) || 1); // the line's advance: wider than the measure by its side bearings and what hangs
    const have = text.getBoundingClientRect().width;
    if (have > 0 && Math.abs(want / have - 1) < 0.04) text.style.setProperty('--k', (want / have).toFixed(5));
  }
}

function hasWebGL2() {
  try { return !!document.createElement('canvas').getContext('webgl2'); } catch { return false; }
}

export function setupMotion() {
  onPage(() => {
    fitBlocks();
    document.fonts.ready.then(fitBlocks);

    // Left and right arrows turn the pages of the book.
    const key = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || (e.target as HTMLElement).closest('input, textarea, select')) return;
      const link = e.key === 'ArrowRight' ? '[data-nav="next"]' : e.key === 'ArrowLeft' ? '[data-nav="prev"]' : null;
      const a = link && document.querySelector<HTMLAnchorElement>(link);
      if (a) { e.preventDefault(); navigate(a.href); }
    };
    addEventListener('keydown', key);
    return () => removeEventListener('keydown', key);
  });

  // The block needs WebGL 2 and a reader who has not asked for stillness. Three.js is loaded
  // only then, and only after the page has painted.
  if (!prefersReducedMotion() && hasWebGL2()) {
    const go = () => import('./press').then((m) => m.startPress()).catch(() => document.documentElement.classList.remove('gl-pending'));
    if (document.readyState === 'complete') go(); else addEventListener('load', go, { once: true });
  }
}
