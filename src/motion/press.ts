// The press: the one driver of the site. A single number, theta, says where the block is
// (0 standing in the gutter, +90deg lying on the picture leaf, -90deg on the words leaf), and
// everything that carries the concept hangs off it: the block, its shadow, what is cut into its
// plates, the page change, the contents wall. The eye (pointer, or a slow drift) is the idle input.
import { gsap } from 'gsap';
import { Stage, type Layout, type Rect, type Side } from '../gl/stage';
import { ease, isTall, isTouch, keepFlag, onPage, setTransition } from '../engine';
import { asset } from '../lib/paths';
import { poems } from '../data/poems';
import { cutAlt, cutFree, cutPosition } from '../data/site';
import { isSwarm } from '../gl/forms';
import { coverMask } from '../gl/cover';

type Pose = 'stand' | 'words' | 'cut';
const HALF = Math.PI / 2;
const ANGLE: Record<Pose, number> = { stand: 0, words: -HALF, cut: HALF };
const FALL = 0.36; // a quarter turn coming down
const LIFT = 0.52; // a quarter turn going up
const PACE = 1.3; // a page change runs this much faster than a turn by hand: the new print is under the block about a second after the click

const st = { theta: 0, rise: 0, shake: 0 };
let stage: Stage;
let pose: Pose = 'stand';
let move: gsap.core.Timeline | null = null;
let moved: (() => void) | null = null; // resolves whoever is waiting on the running move
let run = 0; // every page change takes a number; an older one stops when a newer one starts
let busy = false; // a page change is running
let printing = false; // the contents wall is driving the block
let want: string | null = null;
let shown: string | null = null;
const eye = { x: 0, y: 0, tx: 0, ty: 0, last: -10 };
const pointer = { x: 0, y: 0 }; // where the pointer is, viewport px
let lean = 0; // the standing block leans away from a pointer that comes near it
let lieDown = 0; // timer: on the cover the block lies down again when the wall is left
let flat = 1; // how far the swarm is pressed into the page
const pace = { frames: 0, slow: 0, done: false }; // watches the frame rate for the first seconds
let down = 0; // time of the last pointer move, for the idle drift
let away = false; // a tall page has been scrolled past the block: nothing of it is on screen
// the block held by its foot: where the pointer took it, the angle it had, whether it has been pulled yet
let grab: { id: number; x: number; y: number; from: number; pulled: boolean } | null = null;
let dragged = false; // the click that ends a pull is not a turn

const $ = <T extends Element>(s: string, root: ParentNode = document) => root.querySelector<T>(s);
const cutUrl = (name: string, big = !isTall() || innerWidth > 700) => asset(`cuts/${name}-${big ? 1024 : 640}.webp`);
const plateUrl = (name: string) => asset(`plates/${name}.png`);
/** How the block rests on this page: standing in the gutter, or (the cover, the 404) lying on the picture leaf. */
const rest = (): Pose => ($<HTMLElement>('#main')?.dataset.rest === 'cut' ? 'cut' : 'stand');
const cutLeaf = () => $<HTMLElement>('#main .leaf--cut');

// ---- reading the page ---------------------------------------------------------------------------
function measure(): Layout {
  const tall = isTall();
  const host = document.getElementById('gl')!;
  const vw = host.clientWidth, vh = host.clientHeight;
  const g = $<HTMLElement>('#main .gutter')!.getBoundingClientRect();
  const c = cutLeaf()!.getBoundingClientRect();
  // On a tall page the two leaves need not be the same length. The block is as long as the
  // longer of the picture leaf and the words it prints, so each plate covers what it prints.
  const words = tall ? $<HTMLElement>('#main .leaf--words [data-block]')?.getBoundingClientRect() : null;
  const printed = words ? words.bottom - g.bottom + 14 : 0;
  return {
    tall, vw, vh,
    T: tall ? g.height : g.width,
    L: tall ? g.width : Math.min(g.height, vh),
    W: tall ? Math.max(c.height, printed) : c.width,
    cx: g.left + g.width / 2,
    cy: g.top + (tall ? g.height / 2 : Math.min(g.height, vh) / 2),
  };
}
/** Where the picture really is inside its leaf (object-fit and object-position resolved). */
function pictureRect(): { rect: Rect; img: HTMLImageElement } | null {
  const img = $<HTMLImageElement>('#main .leaf--cut img.cut:not(.cut--render)');
  if (!img) return null;
  const box = img.getBoundingClientRect();
  const iw = img.naturalWidth || 1024, ih = img.naturalHeight || 1024;
  const cs = getComputedStyle(img);
  const contain = cs.objectFit === 'contain';
  const k = contain ? Math.min(box.width / iw, box.height / ih) : Math.max(box.width / iw, box.height / ih);
  const w = iw * k, h = ih * k;
  const [px, py] = cs.objectPosition.split(' ').map((v) => (v.endsWith('%') ? parseFloat(v) / 100 : 0.5));
  return { img, rect: { left: box.left + (box.width - w) * px, top: box.top + (box.height - h) * py, width: w, height: h } };
}
/** Where the words are: the block's measure, widened by whatever hangs past it (the plate's mask is that much wider too). */
function wordsRect(): Rect | null {
  const el = $<HTMLElement>('#main .leaf--words [data-block]');
  if (!el) return null;
  const r = el.getBoundingClientRect();
  return { left: r.left, top: r.top, width: r.width * (1 + (parseFloat(el.dataset.over || '0') || 0)), height: r.height };
}

/** While the block covers the picture leaf: change what lies under it. A coded swarm takes the
 *  place of its printed picture (the two are the same grains); a drawn picture stays a picture. */
function underCover() {
  const p = pictureRect();
  const name = p?.img.dataset.cut ?? '';
  const live = isSwarm(name);
  gsap.killTweensOf(stage.swarm.uniforms.uAlpha);
  stage.swarm.uniforms.uAlpha.value = 1;
  stage.swarm.set(live ? name.slice(6) : null);
  if (live) stage.placeSwarm(p!.rect);
  const leaf = cutLeaf();
  leaf?.classList.toggle('is-live', live);
  leaf?.classList.remove('is-blind'); // it has been printed
  flat = 1;
}

/** Cut the page's words into their plate. A poem's words are a mask made at build time. The
 *  cover's plate carries its whole leaf (wordmark, statement, wall), drawn from the page. */
async function engraveWords() {
  const main = $<HTMLElement>('#main')!;
  const plate = main.dataset.plate;
  if (main.dataset.page === 'home') {
    const mark = plate ? await stage.texture(plateUrl(plate)).catch(() => null) : null;
    const m = coverMask((mark?.image as HTMLImageElement) ?? null, stage.layout.W, stage.layout.tall);
    if (m) return stage.engraveCanvas('words', m.canvas, m.rect);
  }
  await stage.engrave('words', plate ? plateUrl(plate) : null, wordsRect(), true);
}
/** Cut the current page into the plates. `only` limits it to the plate that is face down. */
async function engravePage(only?: Side) {
  const jobs: Promise<void>[] = [];
  if (only !== 'cut') jobs.push(engraveWords());
  if (only !== 'words') {
    const p = pictureRect();
    shown = p?.img.dataset.cut ?? null;
    jobs.push(stage.engrave('cut', p ? p.img.currentSrc || p.img.src : null, p?.rect ?? null));
  }
  await Promise.race([Promise.all(jobs), new Promise((r) => setTimeout(r, 1400))]);
}
function replace() {
  if (!stage?.ready) return;
  stage.fit(measure());
  if ($<HTMLElement>('#main')?.dataset.page === 'home') engraveWords(); // the wall has been laid again: cut it again
  else stage.place('words', wordsRect());
  const p = pictureRect();
  if (p) { stage.place('cut', p.rect); stage.placeSwarm(p.rect); }
}

// ---- moving the block ---------------------------------------------------------------------------
function bite() {
  gsap.fromTo(st, { shake: 5 }, { shake: 0, duration: 0.26, ease: 'elastic.out(1.4, 0.32)', overwrite: 'auto' });
}
/** Take the block to a pose: up with `lift`, down with `fall`, over the top without stopping. */
function moveTo(target: Pose, speed = 1): Promise<void> {
  move?.kill();
  moved?.(); // a move that is cut short still lets its waiter go on
  const to = ANGLE[target], from = st.theta;
  const tl = (move = gsap.timeline());
  const up = (angle: number) => (LIFT * Math.pow(Math.abs(angle) / HALF, 0.7)) / speed;
  const dn = (angle: number) => (FALL * Math.sqrt(Math.abs(angle) / HALF)) / speed;
  if (Math.abs(to - from) > 1e-3) {
    if (from * to < 0) { // from one leaf to the other: lift, hang at the top, come down
      tl.to(st, { theta: 0, duration: up(from) * 0.82, ease: 'power2.out' });
      tl.to(st, { theta: to, duration: dn(to), ease: ease.fall });
    } else if (Math.abs(to) < Math.abs(from)) {
      tl.to(st, { theta: to, duration: up(from - to), ease: ease.lift });
    } else {
      tl.to(st, { theta: to, duration: dn(to - from), ease: ease.fall });
    }
    if (target !== 'stand') tl.add(bite).to({}, { duration: 0.1 / speed }); // it bites, and stays a moment
  }
  pose = target;
  return new Promise((done) => {
    const end = () => { if (moved === end) moved = null; done(); };
    moved = end;
    tl.eventCallback('onComplete', end);
    if (!tl.duration()) end();
  });
}
/** Bring a running move to its end at once (a second navigation, a new request). */
function settle() { move?.progress(1); }

// ---- the page change: two impressions -----------------------------------------------------------
function next(to: URL | null) {
  if (!to) return;
  const m = to.pathname.match(/\/block\/([^/]+)\/?$/);
  const p = m && poems.find((x) => x.slug === m[1]);
  if (p) { stage.texture(plateUrl(p.slug)); stage.texture(cutUrl(p.cut)); }
}
function holdGhost() {
  const ghost = document.getElementById('ghost')!;
  const leaf = cutLeaf();
  ghost.replaceChildren();
  if (!leaf) return;
  const r = leaf.getBoundingClientRect();
  const copy = leaf.cloneNode(true) as HTMLElement;
  copy.removeAttribute('data-leaf');
  Object.assign(copy.style, { position: 'absolute', left: `${r.left}px`, top: `${r.top}px`, width: `${r.width}px`, height: `${r.height}px` });
  ghost.appendChild(copy);
}
const dropGhost = () => document.getElementById('ghost')!.replaceChildren();
/** The old proof is taken away: it fades, and what shows through is the new picture, not yet inked. */
function fadeGhost() {
  const old = document.getElementById('ghost')!.firstElementChild;
  if (old) gsap.to(old, { opacity: 0, duration: 0.34, ease: 'power1.out' });
  gsap.to(stage.swarm.uniforms.uAlpha, { value: 0, duration: 0.3, ease: 'power1.out' });
}

const pressTransition = {
  async leave(to: URL | null) {
    const id = ++run; // any page change still finishing stops here
    busy = true;
    keepFlag('is-turning'); // the labels printed with the words go under the block with them
    want = null;
    settle();
    next(to);
    if (scrollY > 0) scrollTo(0, 0);
    if (!document.getElementById('ghost')!.firstChild) holdGhost(); // the old picture stays in view...
    await moveTo('words', id > 1 && st.theta < -1 ? 4 : PACE); // ...while the block comes down on the words
    if (id !== run) return;
  },
  async enter() {
    const id = run;
    stage.fit(measure());
    const main = $<HTMLElement>('#main')!;
    stage.label(main.dataset.spine || '');
    cutLeaf()?.classList.add('is-blind'); // the new picture is on the page as a blind impression...
    fadeGhost(); // ...and shows as the old proof goes
    await engravePage('words'); // the words plate is face down: cut the new words into it
    if (id !== run) return;
    await moveTo('cut', PACE); // over the top, onto the picture leaf
    if (id !== run) return;
    dropGhost();
    await engravePage('cut'); // now the picture plate is face down
    if (id !== run) return;
    underCover(); // inked
    keepFlag('is-turning', false);
    if (rest() === 'stand') await moveTo('stand', PACE);
    if (id === run) busy = false;
  },
};

// ---- the contents wall: point at a title and the block prints its picture -------------------------
function setPicture(name: string) {
  let img = pictureRect()?.img;
  if (!img) { // the cover has no picture of its own: the proofs pulled from the wall are laid here
    img = Object.assign(document.createElement('img'), { className: 'cut', width: 1024, height: 1024, decoding: 'async' });
    cutLeaf()?.appendChild(img);
  }
  if (img.dataset.cut === name) return;
  img.dataset.cut = name;
  img.srcset = '';
  img.src = cutUrl(name, true);
  img.alt = cutAlt[name];
  img.style.objectPosition = cutPosition(name);
  img.toggleAttribute('data-free', cutFree(name));
}
async function print(name: string) {
  want = name;
  clearTimeout(lieDown);
  if (printing || busy || !stage.ready) return;
  printing = true;
  while (want && !busy) {
    const n: string = want;
    if (n !== shown) {
      const tex = stage.texture(cutUrl(n, true));
      await moveTo('cut', 1.25); // (on the cover it is already lying there)
      if (busy) break;
      await tex;
      setPicture(n);
      await pictureRect()?.img.decode().catch(() => {}); // the new picture is on the page before the block lifts
      const p = pictureRect();
      await stage.engrave('cut', cutUrl(n, true), p?.rect ?? null);
      underCover();
      shown = n;
    }
    if (want === n) break;
  }
  printing = false;
  if (!busy && want) await moveTo('stand', 1.15);
}
/** The pointer has left the wall: on the cover, the block lies down again over the last proof. */
function unprint() {
  want = null;
  clearTimeout(lieDown);
  lieDown = window.setTimeout(() => {
    if (!want && !busy && !printing && pose === 'stand' && rest() === 'cut') moveTo('cut');
  }, 900);
}

// ---- turning it by hand ---------------------------------------------------------------------------
function turn() {
  if (busy || printing || !stage.ready) return;
  clearTimeout(lieDown);
  // standing -> on the words (the picture plate beside its print) -> on the picture -> standing
  const order: Pose[] = ['stand', 'words', 'cut'];
  moveTo(order[(order.indexOf(pose) + 1) % order.length]);
  say();
}
/** The button says what the next turn will do. */
function say() {
  const next = { stand: 'lay it on the words', words: 'lay it on the picture', cut: 'stand it up' }[pose];
  $<HTMLButtonElement>('[data-turn-button]')?.setAttribute('aria-label', `Turn the block: ${next}`);
}

// ---- taking it by the foot ---------------------------------------------------------------------------
// The block stands on the gutter. Press there and pull across the page, and it tips with the
// hand; let go and it falls onto the leaf it leans over, or stands up again if it was not far gone.
function take(e: PointerEvent) {
  const foot = (e.target as HTMLElement).closest?.<HTMLElement>('.gutter[data-turn]');
  if (!foot || busy || printing || !stage.ready || e.button !== 0) return;
  grab = { id: e.pointerId, x: e.clientX, y: e.clientY, from: st.theta, pulled: false };
  foot.setPointerCapture(e.pointerId);
}
function pull(e: PointerEvent) {
  if (!grab || e.pointerId !== grab.id) return;
  if (busy) { grab = null; return; } // a page change has taken the block
  const l = stage.layout;
  const across = l.tall ? grab.y - e.clientY : e.clientX - grab.x; // toward the picture leaf
  if (!grab.pulled) {
    if (Math.abs(across) < 6) return;
    grab.pulled = true;
    move?.kill();
    moved?.();
    clearTimeout(lieDown);
    document.documentElement.classList.add('is-grabbing');
  }
  st.theta = Math.max(-HALF, Math.min(HALF, grab.from + (across / (l.W * 0.8)) * HALF));
}
function release(e: PointerEvent) {
  if (!grab || e.pointerId !== grab.id) return;
  const pulled = grab.pulled;
  grab = null;
  document.documentElement.classList.remove('is-grabbing');
  if (!pulled) return; // a plain click: the click handler turns the block
  dragged = true;
  setTimeout(() => { dragged = false; }, 0);
  moveTo(st.theta > 0.6 ? 'cut' : st.theta < -0.6 ? 'words' : 'stand');
  say();
}

// ---- the clock -------------------------------------------------------------------------------------
function tick(time: number) {
  if (document.hidden || !stage.ready) return;
  const l = stage.layout;
  const g = $<HTMLElement>('#main .gutter');
  if (g) { // follow the page when it scrolls
    const r = g.getBoundingClientRect();
    l.cx = r.left + r.width / 2;
    l.cy = r.top + (l.tall ? r.height / 2 : Math.min(r.height, l.vh) / 2);
    // On a tall page the picture leaf and the gutter scroll away. Once they are above the
    // screen there is nothing to draw: one last frame clears the canvas, then the clock idles.
    const gone = l.tall && r.bottom < -8 && !move?.isActive();
    if (gone && away) { eye.last = time; return; }
    away = gone;
  }
  // the idle input: with no pointer, the eye drifts
  if (time - down > 1.6) {
    // A small drift, a little to the words' side of the gutter: the standing block is seen
    // almost edge on, with a thin strip of its words plate, and its top stays clear of a full
    // stop hanging off the measure.
    const sx = Math.sin(time * 0.21), sy = Math.sin(time * 0.29 + 1.3);
    eye.tx = (l.tall ? sx * 0.07 : sx * 0.045 - 0.012) * l.vw;
    eye.ty = (l.tall ? sy * 0.045 - 0.015 : sy * 0.07) * l.vh;
  }
  const raw = time - eye.last;
  const dt = Math.min(0.05, raw);
  eye.last = time;
  // a device that cannot hold the pace gets a lighter canvas, once or twice, and is then left alone
  if (!pace.done && raw < 0.5) {
    pace.frames++;
    if (raw > 0.026) pace.slow++;
    if (pace.frames >= 120) {
      if (pace.slow > 50 && stage.ease()) { pace.frames = 0; pace.slow = 0; } else pace.done = true;
    }
  }
  const k = 1 - Math.exp(-dt * 3.2);
  eye.x += (eye.tx - eye.x) * k;
  eye.y += (eye.ty - eye.y) * k;
  // the swarm: pressed flat as the block comes down on it, let go as the block lifts
  const press = Math.min(1, Math.max(0, (st.theta - 0.3) / 1.12));
  const want = press * press * (3 - 2 * press);
  flat += (want - flat) * (want > flat ? 1 : 1 - Math.exp(-dt * 4.2));
  stage.swarm.frame(time, flat);
  // the block answers the pointer: standing, it leans away from a pointer that comes close
  let to = 0;
  if (pose === 'stand' && !grab && !busy && !printing && !move?.isActive() && time - down < 3) {
    const d = l.tall ? l.cy - pointer.y : pointer.x - l.cx; // across the gutter, the picture side positive
    const near = Math.exp(-Math.abs(d) / (0.24 * l.W)), off = Math.min(1, Math.abs(d) / (l.T * 0.9));
    to = -Math.sign(d) * 0.13 * near * off * off;
  }
  lean += (to - lean) * (1 - Math.exp(-dt * 5));
  stage.pose(st.theta + lean, st.rise, st.shake);
  stage.render(eye.x, eye.y);
}

function wire() {
  if (!isTouch()) {
    addEventListener('pointermove', (e) => {
      const l = stage.layout;
      pointer.x = e.clientX; pointer.y = e.clientY;
      // the eye follows the pointer, less far on the picture's side: from there the block's top
      // would swing over the ends of the lines it stands beside
      eye.tx = Math.min(0.11, (e.clientX / l.vw - 0.5) * 2 * 0.2) * l.vw;
      eye.ty = -(e.clientY / l.vh - 0.5) * 2 * 0.16 * l.vh;
      down = gsap.ticker.time;
    }, { passive: true });
  }
  let rs = 0;
  addEventListener('resize', () => { clearTimeout(rs); rs = window.setTimeout(replace, 120); });
  document.addEventListener('pointerdown', take);
  document.addEventListener('pointermove', pull);
  document.addEventListener('pointerup', release);
  document.addEventListener('pointercancel', release);
  document.addEventListener('click', (e) => {
    const t = e.target as HTMLElement;
    if (dragged) return;
    if (t.closest('[data-turn-button]')) return turn();
    if (t.closest('a, button')) return;
    if (t.closest('[data-turn]')) turn();
  });
  const canvas = stage.renderer.domElement;
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); keepFlag('gl-on', false); });
  canvas.addEventListener('webglcontextrestored', () => location.reload());
}

export async function startPress() {
  stage = new Stage(document.getElementById('gl')!);
  stage.fit(measure());
  try {
    await stage.load();
  } catch {
    stage.dispose();
    keepFlag('gl-pending', false);
    return;
  }
  setTransition(pressTransition);
  wire();
  if (import.meta.env.DEV) (window as any).__press = { st, stage, moveTo, turn, print, eye };
  await document.fonts.ready;
  stage.fit(measure());
  stage.label($<HTMLElement>('#main')!.dataset.spine || '');
  await engravePage();
  // On the cover and the 404 the block is already lying on the picture leaf: a still of it
  // has held the place. The first frame is drawn before that still steps back.
  const lying = rest() === 'cut';
  if (lying) { st.rise = 1; st.theta = ANGLE.cut; pose = 'cut'; }
  printing = true; // the contents wall waits until the first impression is made
  stage.pose(st.theta, st.rise, st.shake);
  // the shaders are built off the main thread where the browser can, so the page does not hitch when the block arrives
  await stage.renderer.compileAsync(stage.scene, stage.camera).catch(() => {});
  stage.render(0, 0);
  keepFlag('gl-on');
  gsap.ticker.add(tick);

  onPage(() => {
    const button = $<HTMLButtonElement>('[data-turn-button]');
    if (button) button.hidden = false;
    const cells = [...document.querySelectorAll<HTMLElement>('.cell[data-cut]')];
    const wall = $<HTMLElement>('.wall');
    const over = (e: Event) => print((e.currentTarget as HTMLElement).dataset.cut!);
    if (!isTouch()) {
      cells.forEach((c) => { c.addEventListener('pointerenter', over); c.addEventListener('focus', over); });
      wall?.addEventListener('pointerleave', unprint);
      wall?.addEventListener('focusout', unprint);
    }
    const img = pictureRect()?.img;
    const loaded = () => replace();
    img?.addEventListener('load', loaded);
    return () => {
      clearTimeout(lieDown);
      cells.forEach((c) => { c.removeEventListener('pointerenter', over); c.removeEventListener('focus', over); });
      wall?.removeEventListener('pointerleave', unprint);
      wall?.removeEventListener('focusout', unprint);
      img?.removeEventListener('load', loaded);
    };
  });

  // The first impression. On a poem the block rises out of the gutter, comes down on the picture
  // leaf, and stands. On the cover and the 404 it lifts off the leaf it lies on and comes down
  // again, and stays: there the plate is the picture.
  // (A reader who leaves during it is taken over by the page change, which does the same work.)
  if (lying) {
    await new Promise((done) => gsap.delayedCall(0.45, done));
    if (!busy) await moveTo('stand');
    if (!busy) await new Promise((done) => gsap.delayedCall(0.12, done));
  } else {
    await gsap.to(st, { rise: 1, duration: 0.5, ease: ease.lift });
  }
  if (!busy) await moveTo('cut');
  keepFlag('gl-pending', false);
  document.documentElement.classList.remove('gl-pending');
  printing = false;
  if (busy) return;
  underCover();
  if (rest() === 'stand') await moveTo('stand');
  else if (want) print(want); // a title was pointed at meanwhile
}
