// Engine core (from the awwwards engine, trimmed): a framework-agnostic page lifecycle.
// The adapter calls:
//   boot(setup)            once, on first load
//   leave() -> cleanup()   before the route swaps (leave runs in parallel with the fetch)
//   enter()                after the new page is in the DOM
// Project code hooks in with onPage(fn): fn runs on every page load inside a gsap.context, so the
// tweens it creates are reverted on navigation. Return a cleanup for anything else.
// This site has no smooth scroll, loader, split text or cursor follower, so those parts are gone.
import { gsap } from 'gsap';
import { prefersReducedMotion } from './env';

export { ease, isTouch, isTall, prefersReducedMotion } from './env';

export type PageFn = (page: { path: string; first: boolean }) => void | (() => void);
export type Transition = { leave: (to: URL | null) => Promise<unknown>; enter: () => Promise<unknown> };

const pageFns = new Set<PageFn>();
const cleanups: (() => void)[] = [];
let ctx: gsap.Context | null = null;
let ready = false;
let booted = false;
let first = true;
let transition: Transition = { leave: async () => {}, enter: async () => {} };

/** Replace the page transition. `leave` resolves when the old page may be swapped out. */
export const setTransition = (t: Transition) => { transition = t; };

/** Run fn on every page load (and now, if a page is ready). Returns an unsubscribe. */
export function onPage(fn: PageFn) {
  pageFns.add(fn);
  if (ready) runPageFn(fn);
  return () => { pageFns.delete(fn); };
}

function runPageFn(fn: PageFn) {
  ctx?.add(() => {
    const c = fn({ path: location.pathname, first });
    if (typeof c === 'function') cleanups.push(c);
  });
}

// Flags on <html>. Re-applied on every page because the router swaps root attributes.
const kept = new Set<string>();
export function keepFlag(name: string, on = true) {
  if (on) kept.add(name); else kept.delete(name);
  document.documentElement.classList.toggle(name, on);
}
export function syncFlags() {
  const h = document.documentElement.classList;
  h.add('js', 'is-booted');
  h.toggle('motion', !prefersReducedMotion());
  kept.forEach((k) => h.add(k));
}

function initPage() {
  syncFlags();
  ctx = gsap.context(() => {});
  ready = true;
  pageFns.forEach(runPageFn);
  first = false;
}

export async function boot(setup?: () => void) {
  if (booted) return;
  booted = true;
  syncFlags();
  setup?.();
  initPage();
}

/** Play the leave animation (resolves when the old page may go). */
export async function leave(to: URL | null = null) {
  await transition.leave(to);
}

/** Tear down the current page: reverts every tween made in onPage and runs its cleanups. */
export function cleanup() {
  if (!ready) return;
  ready = false;
  cleanups.splice(0).forEach((c) => c());
  ctx?.revert();
  ctx = null;
}

/** Init the new page, then play the enter animation. */
export async function enter() {
  if (!booted) return;
  cleanup(); // no-op if the adapter already cleaned up
  scrollTo(0, 0);
  initPage();
  await transition.enter();
}
