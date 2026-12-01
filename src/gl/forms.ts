// The swarms. Six poems have a drawn picture; the other sixty-one have a form made of ink
// particles, coded here: one form per poem, none used twice. A form is a cloud of points in three
// dimensions (x right, y up, z toward the reader, all within about -1..1). The page shows it as
// a living swarm; the block presses it flat into a print; tools/build-swarms.mjs prints the same
// points to a picture for readers without WebGL. No imports: the browser and the tool share it.
// White ink prints over black, so a dark mark inside a white area has to be left bare (the sail's
// seams, the ribbon's dashes, the butterfly's veins).

type V3 = [number, number, number];
type Opt = { white?: number; size?: number; phase?: boolean };
export type Motion = {
  spin?: number; // turns about the vertical, radians per second
  sway?: number; // or swings this far to each side, radians
  jit?: number; // how far each particle wanders from its place
  pulse?: number; // the whole form breathes
  fall?: number; // particles fall through the form and return at the top
  flow?: number; // a wave of weight runs along every line
};
export type Form = { alt: string; motion: Motion; build: (c: Cloud) => void };

const TAU = Math.PI * 2;
const { sin, cos, abs, sqrt, pow, exp, floor, min, max, PI } = Math;
const rotX = ([x, y, z]: V3, a: number): V3 => [x, y * cos(a) - z * sin(a), y * sin(a) + z * cos(a)];
const rotY = ([x, y, z]: V3, a: number): V3 => [x * cos(a) + z * sin(a), y, -x * sin(a) + z * cos(a)];
const rotZ = ([x, y, z]: V3, a: number): V3 => [x * cos(a) - y * sin(a), x * sin(a) + y * cos(a), z];
const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const mul = (a: V3, k: number): V3 => [a[0] * k, a[1] * k, a[2] * k];
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

function mulberry(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A cloud being filled. Six numbers a point: x, y, z, white (0 or 1), size, phase (0..1 along its line). */
export class Cloud {
  data: number[] = [];
  r: () => number;
  n: number;
  constructor(seed: number, n: number) { this.r = mulberry(seed); this.n = n; }
  /** A normal deviate. */
  g() { return sqrt(-2 * Math.log(1 - this.r())) * cos(TAU * this.r()); }
  put(p: V3, o: Opt = {}, phase = 0) {
    this.data.push(p[0], p[1], p[2], o.white && this.r() < o.white ? 1 : 0, (o.size ?? 1) * (0.7 + 0.6 * this.r()), phase);
  }
  onSphere(): V3 {
    const u = this.r() * 2 - 1, a = this.r() * TAU, s = sqrt(1 - u * u);
    return [s * cos(a), u, s * sin(a)];
  }
  /** n points along f(t), t in 0..1, scattered `thick` around it. */
  curve(f: (t: number) => V3, n: number, thick = 0.008, o: Opt = {}, taper?: (t: number) => number) {
    for (let i = 0; i < n; i++) {
      const t = this.r(), k = thick * (taper ? taper(t) : 1);
      this.put(add(f(t), [this.g() * k, this.g() * k, this.g() * k]), o, t);
    }
  }
  /** n points on f(u, v), u and v in 0..1. */
  surface(f: (u: number, v: number) => V3, n: number, thick = 0, o: Opt = {}) {
    for (let i = 0; i < n; i++) {
      const u = this.r(), v = this.r();
      this.put(add(f(u, v), [this.g() * thick, this.g() * thick, this.g() * thick]), o, u);
    }
  }
  shell(R: number, n: number, thick = 0.01, o: Opt = {}, at: V3 = [0, 0, 0]) {
    for (let i = 0; i < n; i++) this.put(add(at, mul(this.onSphere(), R + this.g() * thick)), o);
  }
  /** A ball, denser toward the middle the higher `core` is. */
  ball(R: number, n: number, o: Opt = {}, at: V3 = [0, 0, 0], core = 1.6) {
    for (let i = 0; i < n; i++) this.put(add(at, mul(this.onSphere(), R * pow(this.r(), core / 3 + 0.34))), o);
  }
  ring(R: number, n: number, thick = 0.01, o: Opt = {}, turn: (p: V3) => V3 = (p) => p) {
    this.curve((t) => turn([R * cos(t * TAU), 0, R * sin(t * TAU)]), n, thick, o);
  }
  /** Loose ink around the form, thinning out. */
  dust(n: number, R = 1, o: Opt = {}) {
    for (let i = 0; i < n; i++) this.put(mul(this.onSphere(), R * (0.35 + 0.65 * pow(this.r(), 0.5))), { size: 0.7, ...o });
  }
  line(a: V3, b: V3, n: number, thick = 0.006, o: Opt = {}) {
    this.curve((t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)], n, thick, o);
  }
}

/** Smooth value noise, good enough for clouds and land. */
function noise3(x: number, y: number, z: number) {
  const h = (i: number, j: number, k: number) => {
    const s = sin(i * 127.1 + j * 311.7 + k * 74.7) * 43758.5453;
    return s - floor(s);
  };
  const xi = floor(x), yi = floor(y), zi = floor(z);
  const f = (t: number) => t * t * (3 - 2 * t);
  const u = f(x - xi), v = f(y - yi), w = f(z - zi);
  const l = (a: number, b: number, t: number) => a + (b - a) * t;
  return l(
    l(l(h(xi, yi, zi), h(xi + 1, yi, zi), u), l(h(xi, yi + 1, zi), h(xi + 1, yi + 1, zi), u), v),
    l(l(h(xi, yi, zi + 1), h(xi + 1, yi, zi + 1), u), l(h(xi, yi + 1, zi + 1), h(xi + 1, yi + 1, zi + 1), u), v),
    w,
  );
}

type P2 = [number, number];

/** A closed outline through the points `q`, as a fine polygon: rounded through them, or straight-edged. */
function outline(q: P2[], round = true, per = 14): P2[] {
  const out: P2[] = [], n = q.length;
  for (let i = 0; i < n; i++) {
    const a = q[(i + n - 1) % n], b = q[i], d = q[(i + 1) % n], e = q[(i + 2) % n];
    for (let k = 0; k < per; k++) {
      const t = k / per, t2 = t * t, t3 = t2 * t;
      const f = (j: 0 | 1) => round
        ? 0.5 * (2 * b[j] + (d[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * d[j] - e[j]) * t2 + (3 * b[j] - a[j] - 3 * d[j] + e[j]) * t3)
        : mix(b[j], d[j], t);
      out.push([f(0), f(1)]);
    }
  }
  return out;
}
/** Is (x, y) inside the polygon? */
function inside(q: P2[], x: number, y: number) {
  let hit = false;
  for (let i = 0, j = q.length - 1; i < q.length; j = i++) {
    if (q[i][1] > y !== q[j][1] > y && x < ((q[j][0] - q[i][0]) * (y - q[i][1])) / (q[j][1] - q[i][1]) + q[i][0]) hit = !hit;
  }
  return hit;
}
/** The way along a line through the points `q` (all the way round, when it is `closed`): t in 0..1, by length. */
function trace(q: P2[], closed = true) {
  const pts = closed ? [...q, q[0]] : q, len = [0];
  for (let i = 1; i < pts.length; i++) len.push(len[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  return (t: number): P2 => {
    const want = min(1, max(0, t)) * len[len.length - 1];
    let lo = 1, hi = len.length - 1;
    while (lo < hi) { const m = (lo + hi) >> 1; if (len[m] < want) lo = m + 1; else hi = m; }
    const u = (want - len[lo - 1]) / (len[lo] - len[lo - 1] || 1);
    return [mix(pts[lo - 1][0], pts[lo][0], u), mix(pts[lo - 1][1], pts[lo][1], u)];
  };
}
/** n points inside the polygon, each set in space by `to` (which may refuse a place by returning null). */
function fill(c: Cloud, q: P2[], n: number, to: (x: number, y: number) => V3 | null, o: Opt = {}) {
  let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
  for (const [x, y] of q) { x0 = min(x0, x); x1 = max(x1, x); y0 = min(y0, y); y1 = max(y1, y); }
  for (let made = 0, tries = 0; made < n && tries < n * 30; tries++) {
    const x = mix(x0, x1, c.r()), y = mix(y0, y1, c.r());
    if (!inside(q, x, y)) continue;
    const p = to(x, y);
    if (p) { c.put(p, o, c.r()); made++; }
  }
}
/** n points along the polygon's edge. */
function edge(c: Cloud, q: P2[], n: number, to: (x: number, y: number) => V3, thick = 0.006, o: Opt = {}, closed = true) {
  const at = trace(q, closed);
  c.curve((t) => { const [x, y] = at(t); return to(x, y); }, n, thick, o);
}

const W = { white: 1 }; // white ink
const N = (c: Cloud, f: number) => floor(c.n * f);

export const forms: Record<string, Form> = {
  sail: {
    alt: 'A swarm of ink particles: a small boat under one full white sail and a dark jib, riding a long swell.',
    motion: { sway: 0.4, jit: 0.006, flow: 0.5 },
    build(c) {
      const sheer = (x: number) => -0.3 + 0.08 * pow(x / 0.56, 2); // the deck line, rising to bow and stern
      const hull = (u: number, v: number): V3 => {
        const x = (u * 2 - 1) * 0.56, k = pow(sin(u * PI), 0.5), th = v * PI;
        return [x, sheer(x) - 0.17 * k * sin(th), 0.15 * k * cos(th)];
      };
      c.surface(hull, N(c, 0.14), 0.003, { size: 0.75 });
      for (const v of [0, 0.5, 1]) c.curve((t) => hull(t, v), N(c, 0.02), 0.005);
      const top: V3 = [0.02, 0.86, 0];
      c.line([0.02, -0.3, 0], top, N(c, 0.04), 0.006); // the mast
      const main = (u: number, v: number): V3 => {
        const w = (1 - v) * 0.58 + 0.09 * sin(PI * v);
        return [0.05 + u * w, -0.17 + v * 0.99 - 0.04 * sin(PI * u) * (1 - v), 0.22 * sin(PI * u) * (1 - 0.6 * v)];
      };
      for (let made = 0; made < N(c, 0.24); ) {
        const u = c.r(), v = c.r(), seam = (v * 4.5) % 1;
        if (c.r() > 1.1 - v || (v > 0.1 && (seam < 0.03 || seam > 0.97))) continue; // even cloth, its seams left bare
        c.put(main(u, v), { ...W, size: 0.8 }, u);
        made++;
      }
      c.curve((t) => main(1, t), N(c, 0.035), 0.005, W);
      c.curve((t) => main(t, 0), N(c, 0.025), 0.005, W);
      c.line([0.03, -0.18, 0], [0.68, -0.2, 0.02], N(c, 0.02), 0.006); // the boom
      const jib = (u: number, v: number): V3 => {
        const k = u * (1 - v), b = sin(PI * u) * (1 - v);
        return [-0.56 + 0.48 * v + 0.51 * k - 0.05 * b, -0.2 + 0.86 * v + 0.05 * k, 0.14 * b];
      };
      c.surface(jib, N(c, 0.1), 0.003, { size: 0.7 });
      c.curve((t) => jib(0, t), N(c, 0.014), 0.004);
      c.curve((t) => jib(1, t), N(c, 0.012), 0.004);
      c.curve((t) => jib(t, 0), N(c, 0.01), 0.004);
      for (const s of [-1, 1]) c.line(top, [s * 0.56, sheer(0.56), 0], N(c, 0.008), 0.003, { size: 0.6 }); // the stays
      c.curve((t) => [0.02 + 0.17 * t, 0.86 + 0.02 * sin(t * 9), 0], N(c, 0.012), 0.005, W, (t) => 1.6 - t);
      for (let k = 0; k < 6; k++) { // the swell
        const y = -0.47 - 0.085 * k, half = 0.98 * sqrt(max(0.05, 1 - y * y)), ph = k * 2.1;
        c.curve((t) => { const x = (t * 2 - 1) * half; return [x, y + (0.022 + 0.004 * k) * sin(x * 7 + ph), -0.25 + 0.14 * k]; }, N(c, 0.034), 0.004, { phase: true, size: 0.8 });
      }
      c.dust(N(c, 0.04));
    },
  },
  actions: {
    alt: 'A swarm of ink particles: a hammer coming down on an anvil, white sparks flying from the blow.',
    motion: { sway: 0.5, jit: 0.007 },
    build(c) {
      const anvil = outline([[-0.8, -0.03], [-0.3, 0], [0.5, 0], [0.5, -0.11], [0.3, -0.16], [0.2, -0.36], [0.4, -0.52], [0.48, -0.64], [-0.38, -0.64], [-0.3, -0.52], [-0.1, -0.36], [-0.22, -0.17], [-0.5, -0.11]], false);
      fill(c, anvil, N(c, 0.3), (x, y) => [x, y, (c.r() - 0.5) * 0.3]);
      for (const z of [-0.15, 0.15]) edge(c, anvil, N(c, 0.06), (x, y) => [x, y, z], 0.006);
      c.line([-0.3, 0.012, 0.15], [0.5, 0.012, 0.15], N(c, 0.02), 0.004, { ...W, size: 0.7 }); // its worn face
      // the hammer, as it lands: the handle runs along `shaft`, the head across it
      const shaft: V3 = [cos(0.36), sin(0.36), 0], across: V3 = [-sin(0.36), cos(0.36), 0], head: V3 = [0, 0.17, 0];
      const on = (a: number, b: number, z: number): V3 => add(head, add(mul(across, a * 0.16), add(mul(shaft, b * 0.095), [0, 0, z * 0.09])));
      for (let i = 0; i < N(c, 0.13); i++) c.put(on(c.r() * 2 - 1, c.r() * 2 - 1, c.r() * 2 - 1));
      for (const [a0, b0, a1, b1] of [[-1, -1, 1, -1], [1, -1, 1, 1], [1, 1, -1, 1], [-1, 1, -1, -1]]) c.line(on(a0, b0, 1), on(a1, b1, 1), N(c, 0.0075), 0.005);
      const grip = add(head, mul(shaft, 1.02));
      c.curve((t) => add(head, mul(shaft, 0.09 + 0.93 * t)), N(c, 0.09), 0.014, {}, (t) => 0.8 + 0.5 * t);
      for (const off of [-0.11, 0, 0.11]) c.curve((t) => { const a = 3.02 + 0.26 * t; return add(grip, [(1.02 + off) * cos(a), (1.02 + off) * sin(a), 0]); }, N(c, 0.008), 0.003, { size: 0.55 }, (t) => 1.6 - t); // where it has just been
      const blow: V3 = [0.06, 0.012, 0.1];
      for (let i = 0; i < 64; i++) { // sparks, thrown low to either side
        const a = c.r() < 0.5 ? 0.1 + 0.95 * c.r() : PI - 0.1 - 0.95 * c.r(), v = 0.5 + 0.8 * c.r(), from = 0.08 + 0.3 * c.r(), till = from + 0.1 + 0.2 * c.r(), vz = c.g() * 0.3;
        c.curve((u) => { const t = mix(from, till, u); return add(blow, [v * cos(a) * t, v * sin(a) * t * 0.8 - 0.75 * t * t, vz * t]); }, N(c, 0.0027), 0.003, { ...W, size: 0.9 }, (u) => 0.5 + u);
      }
      c.ball(0.06, N(c, 0.03), W, blow, 0.5);
      c.surface((u, v) => [(u * 2 - 1) * 0.85, -0.66, (v * 2 - 1) * 0.4], N(c, 0.04), 0.003, { size: 0.55 });
      c.dust(N(c, 0.04));
    },
  },
  sprout: {
    alt: 'A swarm of ink particles: five buried seeds, each sprouted further than the last, the tallest in white leaf.',
    motion: { sway: 0.4, jit: 0.009, flow: 0.3 },
    build(c) {
      const ground = (x: number) => -0.2 + 0.025 * sin(x * 4);
      c.curve((t) => [t * 2 - 1, ground(t * 2 - 1), 0], N(c, 0.07), 0.006, { phase: true });
      for (let i = 0; i < N(c, 0.2); i++) { // the soil, thinning with depth
        const x = c.r() * 2 - 1, y = ground(x) - 0.02 - 0.72 * pow(c.r(), 1.5);
        if (x * x + y * y < 0.98) c.put([x, y, c.g() * 0.2], { size: 0.6 }, c.r());
      }
      [0.1, 0.3, 0.52, 0.76, 1].forEach((grown, i) => {
        const x = -0.72 + i * 0.36, seed: V3 = [x, ground(x) - 0.2 - 0.03 * (i % 2), 0], ink = i === 4 ? W : {};
        c.ball(0.04, N(c, 0.022), {}, seed, 0.5);
        for (let k = 0; k < 2 + i; k++) { // its roots
          const a = c.g() * 0.75, len = 0.07 + 0.3 * grown * (0.5 + 0.5 * c.r());
          c.curve((t) => add(seed, [sin(a) * len * t + 0.02 * sin(t * 9 + k), -0.02 - cos(a) * len * t, 0.05 * sin(t * 5 + k)]), N(c, 0.006 + 0.004 * grown), 0.003, { size: 0.7, phase: true }, (t) => 1.4 - t);
        }
        const lean = 0.05 * sin(i * 2.1) * (0.5 + grown);
        const stem = (t: number): V3 => add(seed, [lean * sin(t * PI * 0.9), 0.03 + 1.05 * grown * t, 0]);
        c.curve(stem, N(c, 0.012 + 0.03 * grown), 0.006, { ...ink, phase: true }, (t) => 1.3 - 0.6 * t);
        for (let p = 0; p < [0, 1, 1, 2, 3][i]; p++) for (const s of [-1, 1]) { // its leaves, in pairs
          const q = stem(1 - p * 0.27), L = (i === 1 ? 0.07 : 0.13 + 0.05 * grown) * (1 + 0.25 * p), up = i === 1 ? 1.15 : 0.5 + 0.12 * p;
          c.surface((u, v) => {
            const w = (v - 0.5) * 0.44 * L * sin(PI * pow(u, 0.8));
            return add(q, [s * (cos(up) * u * L - sin(up) * w), sin(up) * u * L + cos(up) * w, 0.05 * sin(PI * u)]);
          }, N(c, 0.017), 0.003, { ...ink, size: 0.75 });
        }
        if (i === 4) c.ball(0.03, N(c, 0.012), W, stem(1), 0.5);
      });
      c.dust(N(c, 0.04));
    },
  },
  prism: {
    alt: 'A swarm of ink particles: a prism taking in one white beam and letting it out as a wide fan of rays.',
    motion: { sway: 0.45, jit: 0.004, flow: 1.0 },
    build(c) {
      const turn = (p: V3) => rotX(rotY(p, -0.5), 0.22), deep = 0.24;
      const tri: V3[] = [[-0.36, -0.34, 0], [0.36, -0.34, 0], [0, 0.3, 0]];
      for (let i = 0; i < 3; i++) {
        const p = tri[i], q = tri[(i + 1) % 3];
        for (const z of [-deep, deep]) c.line(turn([p[0], p[1], z]), turn([q[0], q[1], z]), N(c, 0.03), 0.006);
        c.line(turn([p[0], p[1], -deep]), turn([p[0], p[1], deep]), N(c, 0.02), 0.006);
        c.surface((u, v) => turn([mix(p[0], q[0], u), mix(p[1], q[1], u), (v * 2 - 1) * deep]), N(c, 0.04), 0.002, { size: 0.5 });
      }
      const enter: V3 = [-0.198, -0.052, 0], leave: V3 = [0.18, -0.02, 0];
      c.line(turn([-1.08, -0.245, 0]), turn(enter), N(c, 0.11), 0.007, { ...W, phase: true });
      c.line(turn(enter), turn(leave), N(c, 0.03), 0.009, { white: 0.75, size: 0.7 });
      const fan = (i: number) => -(0.06 + i * 0.105);
      for (let i = 0; i < 7; i++) {
        const a = fan(i), len = 0.86 / cos(a);
        c.curve((t) => turn(add(leave, [cos(a) * len * t, sin(a) * len * t, 0])), N(c, 0.05), 0.004, { white: i % 2 ? 0 : 1, phase: true }, (t) => 0.5 + 2.4 * t);
      }
      c.surface((u, v) => { const a = fan(v * 6), r = (0.86 / cos(a)) * pow(u, 0.6); return turn(add(leave, [cos(a) * r, sin(a) * r, 0])); }, N(c, 0.07), 0.002, { size: 0.5 });
      c.dust(N(c, 0.05));
    },
  },
  ego: {
    alt: 'A swarm of ink particles: a balloon risen far above the ground, one white point alone in its basket.',
    motion: { sway: 0.45, jit: 0.005, pulse: 0.015 },
    build(c) {
      const R = 0.5, mid = 0.4, th0 = 2.05, mouth = -0.34;
      const skin = (v: number): P2 => { // radius and height, from the crown down to the mouth
        if (v < 0.7) { const th = (v / 0.7) * th0; return [R * sin(th), mid + R * cos(th)]; }
        const u = (v - 0.7) / 0.3;
        return [mix(R * sin(th0), 0.07, pow(u, 0.85)), mix(mid + R * cos(th0), mouth, u)];
      };
      const at = (a: number, v: number): V3 => { const [r, y] = skin(v); return [r * cos(a), y, r * sin(a)]; };
      for (let made = 0; made < N(c, 0.48); ) { // twelve gores, every other one dark
        const a = c.r() * TAU, v = c.r(), gore = floor(((a + TAU - PI / 12) % TAU) / (PI / 6));
        if (c.r() > skin(v)[0] / R || (gore % 2 === 1 && c.r() > 0.16)) continue;
        c.put(at(a, v), { size: 0.7 });
        made++;
      }
      for (let i = 0; i < 12; i++) { const a = PI / 12 + (i / 12) * TAU; c.curve((t) => at(a, t), N(c, 0.011), 0.004, { size: 0.8 }); }
      c.ring(0.07, N(c, 0.014), 0.004, {}, (p) => add(p, [0, mouth, 0]));
      const rim = -0.56, foot = -0.69, wide = 0.09;
      for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU + 0.3; c.line([0.07 * cos(a), mouth, 0.07 * sin(a)], [wide * cos(a), rim, wide * sin(a)], N(c, 0.007), 0.003, { size: 0.7 }); }
      c.surface((u, v) => { const a = u * TAU, r = wide * (1 - 0.14 * v); return [r * cos(a), mix(rim, foot, v), r * sin(a)]; }, N(c, 0.035), 0.003, { size: 0.65 });
      c.ring(wide, N(c, 0.012), 0.005, {}, (p) => add(p, [0, rim, 0]));
      c.ring(wide * 0.86, N(c, 0.012), 0.005, {}, (p) => add(p, [0, foot, 0]));
      c.ball(0.042, N(c, 0.03), W, [0, rim + 0.04, 0], 0.5);
      c.curve((t) => [0.05 * sin(t * 6) * t, foot - 0.2 * t, 0.03 * sin(t * 4)], N(c, 0.018), 0.003, { size: 0.7 }, (t) => 0.8 + t); // the rope it left by
      for (let i = 0; i < N(c, 0.15); i++) { // the ground, and everyone on it
        const a = c.r() * TAU, r = 0.95 * sqrt(c.r());
        c.put([r * cos(a), -0.95 - 0.11 * r * sin(a), r * sin(a)], { size: c.r() < 0.1 ? 1.3 : 0.6 });
      }
      c.dust(N(c, 0.04));
    },
  },
  story: {
    alt: 'A swarm of ink particles: a reel paying out a long white ribbon, set with dashes like lines of text.',
    motion: { sway: 0.5, jit: 0.005, flow: 0.6 },
    build(c) {
      const hub: V3 = [-0.5, 0.48, 0], R = 0.36;
      for (const z of [-0.07, 0.07]) {
        c.ring(R, N(c, 0.034), 0.006, {}, (p) => add(rotX(p, PI / 2), [hub[0], hub[1], z]));
        for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU + 0.3; c.line(add(hub, [0.08 * cos(a), 0.08 * sin(a), z]), add(hub, [R * cos(a), R * sin(a), z]), N(c, 0.004), 0.004, { size: 0.8 }); }
      }
      c.ring(0.08, N(c, 0.014), 0.006, {}, (p) => add(rotX(p, PI / 2), hub));
      c.curve((t) => { const r = 0.1 + 0.17 * t, a = t * TAU * 9; return add(hub, [r * cos(a), r * sin(a), c.g() * 0.02]); }, N(c, 0.14), 0.004, { size: 0.8, phase: true }); // what is still wound on it
      c.line(add(hub, [0, 0, 0.08]), add(hub, [0.17, 0.13, 0.12]), N(c, 0.012), 0.005); // its crank
      c.ball(0.03, N(c, 0.01), {}, add(hub, [0.17, 0.13, 0.14]), 0.5);
      // the ribbon: off the reel and away, line under line
      const knots: P2[] = [[-0.5, 0.21], [-0.5, 0.21], [-0.2, 0.17], [0.25, 0.3], [0.64, 0.52], [0.9, 0.3], [0.64, 0.03], [0.15, -0.05], [-0.32, -0.16], [-0.66, -0.4], [-0.42, -0.7], [0.05, -0.62], [0.46, -0.46], [0.8, -0.6], [0.9, -0.84], [0.9, -0.84]];
      const way = (t: number): P2 => {
        const f = min(0.9999, max(0, t)) * (knots.length - 2), i = floor(f), u = f - i, a = knots[i], b = knots[i + 1], e = knots[i + 2];
        const q = (j: 0 | 1) => 0.5 * (1 - u) * (1 - u) * a[j] + (0.5 + u * (1 - u)) * b[j] + 0.5 * u * u * e[j];
        return [q(0), q(1)];
      };
      const band = (t: number, v: number): V3 => {
        const [x, y] = way(t), [x1, y1] = way(t + 0.004), [x0, y0] = way(t - 0.004);
        const dx = x1 - x0, dy = y1 - y0, l = Math.hypot(dx, dy) || 1, twist = 1.2 * sin(t * TAU * 2 + 0.5), w = (v * 2 - 1) * 0.07;
        return [x - (dy / l) * w * cos(twist), y + (dx / l) * w * cos(twist), w * sin(twist)];
      };
      // two rows of dashes, where the words are: the ribbon is white everywhere else
      const rows = [0.3, 0.7].map((v) => {
        const marks: P2[] = [];
        for (let t = 0.02 + 0.01 * v; t < 0.975; ) { const len = 0.007 + 0.02 * c.r(); marks.push([t, t + len]); t += len + 0.006 + (c.r() < 0.15 ? 0.022 : 0.008 * c.r()); }
        return { v, marks };
      });
      for (let made = 0; made < N(c, 0.34); ) {
        const t = c.r(), v = c.r();
        if (rows.some((row) => abs(v - row.v) < 0.085 && row.marks.some(([a, b]) => t > a && t < b))) continue;
        c.put(band(t, v), { ...W, size: 0.8 }, t);
        made++;
      }
      for (const v of [0, 1]) c.curve((t) => band(t, v), N(c, 0.07), 0.004, { phase: true });
      for (const row of rows) for (const [a, b] of row.marks) c.curve((u) => band(mix(a, b, u), row.v), floor(c.n * 0.05 * (b - a)), 0.003, { size: 0.9 });
      c.dust(N(c, 0.04));
    },
  },
  coin: {
    alt: 'A swarm of ink particles: a tossed coin at the top of its flight, still turning, a white heart on its face.',
    motion: { sway: 0.5, jit: 0.006 },
    build(c) {
      const flight = (t: number): V3 => [-0.92 + 1.84 * t, -0.8 + 5 * t * (1 - t), 0];
      const coin = (at: V3, R: number, tip: number, lean: number, share: number) => {
        const to = (p: V3) => add(rotZ(rotX(p, tip), lean), at), n = c.n * share;
        for (const z of [-0.022, 0.022]) c.curve((t) => to([R * cos(t * TAU), R * sin(t * TAU), z]), floor(n * 0.26), 0.005);
        c.curve((t) => to([0.85 * R * cos(t * TAU), 0.85 * R * sin(t * TAU), 0.022]), floor(n * 0.12), 0.004, { size: 0.8 });
        for (let i = 0; i < floor(n * 0.36); i++) { const a = c.r() * TAU, r = 0.85 * R * sqrt(c.r()); c.put(to([r * cos(a), r * sin(a), 0.022]), { size: 0.6 }); }
        return to;
      };
      coin(flight(0.07), 0.2, 1.25, -0.5, 0.08); // as it was, on the way up
      coin(flight(0.18), 0.2, 0.75, -0.35, 0.09);
      coin(flight(0.3), 0.2, 1.1, -0.2, 0.1);
      const R = 0.3, face = coin(flight(0.5), R, 0.3, 0.1, 0.4);
      const heart = (a: number, k: number): V3 => {
        const s = (R * 0.5 * k) / 16;
        return [s * 16 * pow(sin(a), 3), s * (13 * cos(a) - 5 * cos(2 * a) - 2 * cos(3 * a) - cos(4 * a) + 2.5), 0.03];
      };
      for (let i = 0; i < N(c, 0.14); i++) c.put(face(heart(c.r() * TAU, sqrt(c.r()))), W);
      c.curve((t) => face(heart(t * TAU, 1)), N(c, 0.03), 0.004, W);
      for (let k = 0; k < 44; k++) { // the toss: the part behind it, and the part still to come
        const t = (k / 43) * 0.86, weight = t < 0.5 ? 1 : 1 - (t - 0.5) / 0.4;
        c.ball(0.011, floor(c.n * 0.0019 * weight), { size: 0.8 }, flight(t), 0.5);
      }
      c.dust(N(c, 0.05));
    },
  },
  search: {
    alt: 'A swarm of ink particles: four doorways of different shapes in a ring, all opening on one white light.',
    motion: { sway: 0.55, jit: 0.005, flow: 0.6 },
    build(c) {
      const lay = (p: V3) => rotX(p, 0.6), ground = -0.42, far = 0.72, w = 0.19;
      const arc = (cx: number, cy: number, r: number, from: number, to: number): P2[] => Array.from({ length: 13 }, (_, i): P2 => { const a = mix(from, to, i / 12); return [cx + r * cos(a), cy + r * sin(a)]; });
      const doors: P2[][] = [
        [[-w, 0], ...arc(0, 0.42, w, PI, 0), [w, 0]], // a round arch
        [[-w, 0], ...arc(w, 0.36, 2 * w, PI, (2 * PI) / 3), ...arc(-w, 0.36, 2 * w, PI / 3, 0), [w, 0]], // a pointed one
        [[-w, 0], [-w, 0.6], [w, 0.6], [w, 0]], // a plain lintel
        [[-w, 0], [-w, 0.42], [0, 0.7], [w, 0.42], [w, 0]], // a gable
      ];
      doors.forEach((door, k) => {
        const a = PI / 4 + (k * PI) / 2, at: V3 = [far * cos(a), ground, far * sin(a)];
        const stand = (s: number, h: number): V3 => lay(add(at, [-sin(a) * s, h, cos(a) * s]));
        edge(c, door, N(c, 0.08), stand, 0.007, { phase: true }, false);
        edge(c, door, N(c, 0.035), (s, h) => stand(s * 0.72, h * 0.9), 0.005, { size: 0.8 }, false);
        c.line(stand(-w * 1.25, 0), stand(w * 1.25, 0), N(c, 0.012), 0.006); // its threshold
        for (const s of [-0.09, 0.09]) { // and the path in from it
          c.curve((t) => lay([at[0] * (1 - 0.8 * t) - sin(a) * s * (1 - 0.6 * t), ground, at[2] * (1 - 0.8 * t) + cos(a) * s * (1 - 0.6 * t)]), N(c, 0.012), 0.004, { size: 0.7, phase: true });
        }
      });
      c.ring(0.97, N(c, 0.05), 0.005, { size: 0.7 }, (p) => lay(add(p, [0, ground, 0])));
      for (let i = 0; i < N(c, 0.07); i++) { const a = c.r() * TAU, r = 0.95 * sqrt(c.r()); c.put(lay([r * cos(a), ground, r * sin(a)]), { size: 0.5 }, c.r()); }
      const light = lay([0, ground + 0.3, 0]);
      c.ball(0.11, N(c, 0.1), W, light, 0.45);
      for (let i = 0; i < 16; i++) { const d = c.onSphere(); c.line(add(light, mul(d, 0.13)), add(light, mul(d, 0.2 + 0.1 * c.r())), N(c, 0.0035), 0.003, { ...W, size: 0.7 }); }
      for (let i = 0; i < N(c, 0.012); i++) { const a = c.r() * TAU, r = 0.2 * sqrt(c.r()); c.put(lay([r * cos(a), ground, r * sin(a)]), { ...W, size: 0.55 }, c.r()); }
      c.dust(N(c, 0.04));
    },
  },
  garden: {
    alt: 'A swarm of ink particles: a bed with one white flower left standing, a weed lifted out of it, roots and all.',
    motion: { sway: 0.5, jit: 0.009 },
    build(c) {
      const lay = (p: V3) => rotX(p, 0.5), bed = -0.5;
      c.ring(0.84, N(c, 0.07), 0.012, {}, (p) => lay(add(p, [0, bed, 0])));
      for (let i = 0; i < N(c, 0.15); i++) { const a = c.r() * TAU, r = 0.82 * sqrt(c.r()); c.put(lay([r * cos(a), bed + c.g() * 0.006, r * sin(a)]), { size: 0.55 }); }
      // a weed: blades up from its crown and, once it is out, its clod and roots
      const weed = (at: V3, big: number, tilt: number, out: boolean, share: number) => {
        const to = (p: V3) => lay(add(at, rotZ(mul(p, big), tilt))), blades = 6;
        for (let k = 0; k < blades; k++) {
          const a = (k / (blades - 1) - 0.5) * 1.25 + c.g() * 0.06, L = 0.26 + 0.14 * c.r(), z = c.g() * 0.05;
          c.curve((t) => to([sin(a) * L * (t + 0.5 * t * t), cos(a) * L * t - 0.22 * L * abs(sin(a)) * t * t, z * t]), floor((c.n * share * (out ? 0.6 : 1)) / blades), 0.005, {}, (t) => 1.6 - 1.2 * t);
        }
        if (!out) return;
        c.ball(0.04 * big, floor(c.n * share * 0.12), {}, to([0, -0.02, 0]), 0.5);
        for (let k = 0; k < 6; k++) {
          const a = (k / 5 - 0.5) * 1.1, L = 0.14 + 0.12 * c.r();
          c.curve((t) => to([sin(a) * L * t + 0.02 * sin(t * 9 + k), -0.03 - cos(a) * L * t, 0.02 * sin(t * 7 + k)]), floor((c.n * share * 0.28) / 6), 0.0025, { size: 0.6 }, (t) => 1.3 - t);
        }
      };
      weed([-0.12, bed, -0.64], 0.7, 0.08, false, 0.045); // three still to do
      weed([0.58, bed, -0.3], 0.65, -0.1, false, 0.04);
      weed([0.5, bed, 0.32], 0.6, 0.12, false, 0.04);
      const hand: V3 = [-0.46, bed + 0.56, 0.05];
      weed(hand, 1.1, 0.35, true, 0.17); // the one in hand
      for (let i = 0; i < N(c, 0.018); i++) c.put(lay([hand[0] + c.g() * 0.07, bed + 0.36 * pow(c.r(), 0.7), hand[2] + c.g() * 0.05]), { size: 0.85 }); // soil falling from it
      for (const [x, z, r] of [[hand[0], hand[2], 0.075], [0.24, -0.3, 0.05], [-0.08, 0.5, 0.05], [0.72, 0.02, 0.045]]) c.ring(r, N(c, 0.01), 0.007, {}, (p) => lay(add(p, [x, bed, z]))); // the hole it left, and older ones
      const stem = (t: number): V3 => [0.06 + 0.035 * sin(t * 3), bed + 0.98 * t, 0];
      c.curve((t) => lay(stem(t)), N(c, 0.05), 0.007);
      for (const [t, s] of [[0.3, -1], [0.46, 1]]) {
        const q = stem(t), L = 0.24;
        c.surface((u, v) => { const wd = (v - 0.5) * 0.4 * L * sin(PI * pow(u, 0.8)); return lay(add(q, [s * (0.72 * u * L - 0.69 * wd), 0.69 * u * L + 0.72 * wd, 0.05 * sin(PI * u)])); }, N(c, 0.03), 0.003, { size: 0.75 });
      }
      const head = stem(1);
      for (let k = 0; k < 13; k++) { // thirteen white petals
        const a = (k / 13) * TAU;
        c.surface((u, v) => { const r = 0.05 + 0.19 * u, wd = (v * 2 - 1) * 0.04 * sin(PI * pow(u, 0.7)); return lay(add(head, [r * cos(a) - wd * sin(a), r * sin(a) + wd * cos(a), 0.05 + 0.06 * sin(PI * u)])); }, N(c, 0.0145), 0.003, W);
      }
      c.ball(0.05, N(c, 0.025), {}, lay(add(head, [0, 0, 0.08])), 0.5);
      c.dust(N(c, 0.04));
    },
  },
  dreaming: {
    alt: 'A swarm of ink particles: a butterfly with its wings open, one side black and the other white.',
    motion: { sway: 0.6, jit: 0.006, pulse: 0.03 },
    build(c) {
      const fore = outline([[0.04, 0.1], [0.22, 0.5], [0.6, 0.82], [0.93, 0.86], [0.97, 0.58], [0.8, 0.28], [0.46, 0.1], [0.12, 0.04]]);
      const hind = outline([[0.04, 0.02], [0.4, 0.03], [0.7, -0.12], [0.74, -0.42], [0.54, -0.7], [0.36, -0.88], [0.27, -0.6], [0.1, -0.36]]);
      const veins: [P2, P2][] = [];
      for (let k = 0; k < 6; k++) veins.push([[0.06, 0.09], fore[floor(fore.length * (0.16 + 0.095 * k))]]);
      for (let k = 0; k < 5; k++) veins.push([[0.06, 0], hind[floor(hind.length * (0.2 + 0.1 * k))]]);
      const eye: P2 = [0.72, 0.62];
      const bare = (x: number, y: number) => Math.hypot(x - eye[0], y - eye[1]) < 0.09 || veins.some(([a, b]) => { // the veins and the eye are left as bare page
        const dx = b[0] - a[0], dy = b[1] - a[1], t = max(0, min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy)));
        return Math.hypot(x - a[0] - t * dx, y - a[1] - t * dy) < 0.007;
      });
      for (const s of [-1, 1]) {
        const ink = s > 0 ? W : {}, other = s > 0 ? {} : W;
        const to = (x: number, y: number): V3 => [s * x, y, 0.3 * x - 0.12]; // the wings lifted a little toward the reader
        for (const [wing, share] of [[fore, 0.17], [hind, 0.12]] as const) {
          fill(c, wing as P2[], N(c, share), (x, y) => (bare(x, y) ? null : to(x, y)), { ...ink, size: s > 0 ? 0.75 : 0.95 });
          edge(c, wing as P2[], N(c, share * 0.24), to, 0.007, ink);
        }
        c.curve((t) => to(eye[0] + 0.06 * cos(t * TAU), eye[1] + 0.06 * sin(t * TAU)), N(c, 0.012), 0.005, other); // an eye on each forewing, in the other ink
        c.ball(0.028, N(c, 0.008), other, to(eye[0], eye[1]), 0.5);
      }
      c.curve((t) => [0, 0.2 - 0.62 * t, 0.02], N(c, 0.045), 0.02, {}, (t) => 1.3 - 0.9 * t);
      c.ball(0.04, N(c, 0.012), {}, [0, 0.25, 0.02], 0.5);
      for (const s of [-1, 1]) {
        c.curve((t) => [s * (0.03 + 0.22 * t + 0.04 * sin(t * PI)), 0.28 + 0.36 * t - 0.08 * t * t, 0.05], N(c, 0.008), 0.003);
        c.ball(0.014, N(c, 0.003), {}, [s * 0.25, 0.56, 0.05], 0.5);
      }
      c.dust(N(c, 0.04));
    },
  },
  moon: {
    alt: 'A swarm of ink particles: a white crescent moon holding the faint whole disc, its light broken on water.',
    motion: { sway: 0.35, jit: 0.005 },
    build(c) {
      const at: V3 = [-0.05, 0.38, 0], R = 0.46, shade: P2 = [-0.14, 0.05]; // the shadow is a disc of its own, off to one side
      const lit = (x: number, y: number) => Math.hypot(x - shade[0], y - shade[1]) > R;
      const round = (x: number, y: number): V3 => add(at, [x, y, 0.3 * sqrt(max(0, R * R - x * x - y * y))]);
      for (let made = 0; made < N(c, 0.3); ) {
        const a = c.r() * TAU, r = R * sqrt(c.r()), x = r * cos(a), y = r * sin(a);
        if (!lit(x, y)) continue;
        c.put(round(x, y), W);
        made++;
      }
      for (let made = 0; made < N(c, 0.04); ) { const a = c.r() * TAU, x = R * cos(a), y = R * sin(a); if (lit(x, y)) { c.put(round(x, y), W); made++; } }
      for (let made = 0; made < N(c, 0.085); ) { // the rest of the disc, only just there
        const a = c.r() * TAU, r = R * sqrt(c.r()), x = r * cos(a), y = r * sin(a);
        if (lit(x, y) || c.r() > 0.22 + 0.78 * noise3(x * 6 + 4, y * 6, 1)) continue;
        c.put(round(x, y), { size: 0.55 });
        made++;
      }
      c.curve((t) => add(at, [R * cos(t * TAU), R * sin(t * TAU), 0]), N(c, 0.03), 0.003, { size: 0.6 });
      const shore = -0.36;
      c.line([-0.96, shore, 0], [0.96, shore, 0], N(c, 0.035), 0.004);
      for (let k = 0; k < 9; k++) {
        const y = shore - 0.05 - 0.062 * k, half = 0.98 * sqrt(max(0.02, 1 - y * y)), z = 0.06 * k;
        for (let x = -half; x < half; ) { // the water, in broken lines
          const len = 0.06 + 0.2 * c.r();
          if (c.r() < 0.72) c.line([x, y, z], [min(half, x + len), y + c.g() * 0.004, z], floor(c.n * 0.02 * len), 0.003, { size: 0.7 });
          x += len + 0.03 + 0.08 * c.r();
        }
        for (let j = 0; j < 3 + k / 2; j++) { // and the moon's light on it, wider the nearer it comes
          const x = at[0] + 0.3 + c.g() * (0.05 + 0.028 * k), len = 0.04 + 0.05 * c.r() + 0.012 * k;
          c.line([x - len / 2, y + 0.016, z + 0.02], [x + len / 2, y + 0.016, z + 0.02], floor(c.n * 0.036 * len), 0.004, W);
        }
      }
      for (let i = 0; i < 46; i++) { // a few stars
        const p: V3 = [c.r() * 1.9 - 0.95, shore + 0.08 + c.r() * (0.87 - shore), -0.3], big = i % 9 === 0;
        if (p[0] * p[0] + p[1] * p[1] > 0.95 || Math.hypot(p[0] - at[0], p[1] - at[1]) < R + 0.06) continue;
        c.ball(big ? 0.016 : 0.008, floor(c.n * (big ? 0.0022 : 0.0009)), big ? W : { size: 0.8 }, p, 0.5);
      }
      c.dust(N(c, 0.03));
    },
  },
  love: {
    alt: 'A swarm of ink particles: a single flame with a white heart, burning with no candle under it.',
    motion: { sway: 0.4, jit: 0.012, pulse: 0.04, flow: 1.1 },
    build(c) {
      // a tongue of flame: strands rising from its foot between two edges that close to a tip, the tip hooked to one side
      const tongue = (share: number, foot: V3, girth: number, height: number, hook: number, ink: Opt) => {
        const lines = floor(72 * sqrt(share / 0.5)), each = floor((c.n * share) / lines);
        for (let i = 0; i < lines; i++) {
          const o = max(-1.15, min(1.15, c.g() * 0.5)), oz = c.g() * 0.4, stop = 0.5 + 0.5 * c.r(), ph = c.r() * TAU;
          c.curve((u) => {
            const t = u * stop, w = girth * 0.4 * pow(sin(PI * pow(t, 0.62)), 1.1) * (1 - 0.2 * t);
            const mid = hook * (0.3 * pow(t, 1.5) * sin(2.4 * t + 0.2) - 0.07 * sin(PI * t));
            return add(foot, [mid * height + o * w * (1 + 0.1 * sin(t * 12 + ph)), 1.7 * height * t, oz * w * 0.7]);
          }, each, 0.003, { ...ink, phase: true, size: 0.8 }, (u) => 1.5 - u);
        }
      };
      tongue(0.5, [0, -0.86, 0], 1, 1, 1, {});
      tongue(0.11, [-0.1, -0.84, 0.05], 0.5, 0.55, -2.6, {});
      tongue(0.09, [0.11, -0.84, -0.05], 0.46, 0.44, 2.4, {});
      tongue(0.24, [0, -0.76, 0.05], 0.45, 0.58, 1, W);
      for (let i = 0; i < 14; i++) c.ball(0.012, floor(c.n * 0.0009), { white: i % 3 ? 0 : 1, size: 0.9 }, [0.12 + c.g() * 0.2, 0.25 + 0.7 * c.r(), c.g() * 0.1], 0.5); // sparks
      c.dust(N(c, 0.05));
    },
  },
  source: {
    alt: 'A swarm of ink particles: a spring rising from the ground and falling back on every side, white at its crest.',
    motion: { sway: 0.5, jit: 0.007, flow: 1.1 },
    build(c) {
      const lay = (p: V3) => rotX(p, 0.3), low = -0.62, crest = 0.64;
      for (let i = 0; i < N(c, 0.09); i++) { // the jet
        const t = c.r(), a = floor(c.r() * 7) * (TAU / 7) + t * 4, r = 0.018 + 0.022 * t;
        c.put(lay([r * cos(a) + c.g() * 0.004, mix(low, crest, t), r * sin(a) + c.g() * 0.004]), { white: t > 0.8 ? 0.95 : t > 0.6 ? 0.45 : 0 }, t * 0.5);
      }
      const falls = 60, each = floor((c.n * 0.64) / falls);
      for (let i = 0; i < falls; i++) {
        const a = i * 2.39996, reach = 0.34 + 0.6 * pow(c.r(), 0.8), b = 0.4 + 0.55 * c.r();
        for (let k = 0; k < each; k++) {
          const t = pow(c.r(), 0.85), r = 0.02 + reach * t;
          c.put(lay([r * cos(a) + c.g() * 0.005, crest + b * t - (crest - low + b) * t * t + c.g() * 0.005, r * sin(a) + c.g() * 0.005]), { white: t < 0.16 ? 0.95 : t < 0.32 ? 0.45 : 0, size: 0.85 }, 0.5 + t * 0.5);
        }
        c.ball(0.03, 12, { size: 0.7 }, lay([reach * cos(a), low + 0.01, reach * sin(a)]), 0.6);
      }
      for (const r of [0.3, 0.48, 0.66, 0.82, 0.96]) c.ring(r, N(c, 0.024), 0.004, { size: 0.7 }, (p) => lay(add(p, [0, low, 0])));
      for (let i = 0; i < 8; i++) { const a = i * 0.83 + 0.4, r = 0.11 + 0.05 * c.r(); c.ball(0.02 + 0.015 * c.r(), N(c, 0.0035), {}, lay([r * cos(a), low + 0.012, r * sin(a)]), 0.6); } // the stones it comes up between
      c.dust(N(c, 0.04));
    },
  },
  road: {
    alt: 'A swarm of ink particles: a road narrowing toward a white sun, two travellers on it side by side.',
    motion: { sway: 0.5, jit: 0.006, flow: 0.25 },
    build(c) {
      const mid = (t: number): V3 => [0.34 * sin(t * 5.2) * (1 - 0.6 * t), -0.92 + 1.5 * t, 0.85 - 1.7 * t];
      const half = (t: number) => 0.2 * (1 - t) + 0.02;
      for (const s of [-1, 1]) c.curve((t) => add(mid(t), [s * half(t), 0, 0]), N(c, 0.24), 0.012, { phase: true }, (t) => 1.5 - t);
      c.curve(mid, N(c, 0.08), 0.004, { size: 0.8 });
      c.surface((u, v) => add(mid(u), [(v * 2 - 1) * half(u), 0, 0]), N(c, 0.14), 0.003, { size: 0.6 });
      const at = mid(0.3);
      c.ball(0.05, N(c, 0.05), {}, add(at, [-0.06, 0.07, 0]));
      c.ball(0.05, N(c, 0.05), {}, add(at, [0.06, 0.07, 0]));
      c.ball(0.2, N(c, 0.14), W, [0.02, 0.78, -0.86], 0.4);
      c.dust(N(c, 0.06));
    },
  },
  freedom: {
    alt: 'A swarm of ink particles: a flock of birds rising in a widening spiral, one of them white.',
    motion: { spin: 0.16, jit: 0.022 },
    build(c) {
      const birds = 150, each = floor((c.n * 0.94) / birds);
      for (let b = 0; b < birds; b++) {
        const t = pow(c.r(), 0.8), a = t * 9 + c.r() * 1.4, rad = 0.12 + 0.75 * t;
        const at: V3 = [rad * cos(a), -0.85 + 1.7 * t + c.g() * 0.05, rad * sin(a)];
        const head = a + PI / 2, span = 0.035 + 0.035 * c.r(), white = b === 7 ? W : {};
        for (const s of [-1, 1]) {
          c.curve((u) => {
            const w = s * u * span;
            return add(at, rotY([w, 0.5 * span * (1 - pow(1 - u, 2)) - abs(w) * 0.2, -abs(w) * 0.9], -head));
          }, floor(each / 2), 0.003, white);
        }
      }
      c.dust(N(c, 0.06), 1, { size: 0.6 });
    },
  },
  change: {
    alt: 'A swarm of ink particles: a white bolt of lightning forking down from a dark cloud to a small new shoot.',
    motion: { sway: 0.45, jit: 0.01, flow: 0.9 },
    build(c) {
      for (let i = 0; i < N(c, 0.34); i++) {
        const p = mul(c.onSphere(), pow(c.r(), 0.4)), x = p[0] * 0.75, y = 0.72 + p[1] * 0.2, z = p[2] * 0.5;
        if (noise3(x * 3 + 5, y * 3, z * 3) > 0.34) c.put([x, y, z]);
      }
      const bolt = (a: V3, b: V3, n: number, depth: number, wide: number) => {
        const pts: V3[] = [a, b];
        for (let d = 0; d < 6; d++) {
          for (let i = pts.length - 1; i > 0; i--) {
            const m = mul(add(pts[i], pts[i - 1]), 0.5), k = wide / pow(1.75, d);
            pts.splice(i, 0, [m[0] + c.g() * k, m[1] + c.g() * k * 0.3, m[2] + c.g() * k]);
          }
        }
        c.curve((t) => {
          const f = t * (pts.length - 1), i = min(pts.length - 2, floor(f)), u = f - i;
          return [mix(pts[i][0], pts[i + 1][0], u), mix(pts[i][1], pts[i + 1][1], u), mix(pts[i][2], pts[i + 1][2], u)];
        }, n, 0.005 + 0.004 * depth, { ...W, phase: true, size: 0.9 + 0.5 * depth });
        if (depth > 0) for (let k = 0; k < 2; k++) {
          const s = pts[floor(pts.length * (0.25 + 0.5 * c.r()))];
          bolt(s, add(s, [c.g() * 0.4, -0.25 - c.r() * 0.3, c.g() * 0.3]), floor(n * 0.3), depth - 1, wide * 0.6);
        }
      };
      bolt([0.05, 0.6, 0], [-0.1, -0.78, 0.1], N(c, 0.26), 2, 0.2);
      c.curve((t) => [-0.1 + 0.03 * sin(t * 3), -0.95 + 0.22 * t, 0.1], N(c, 0.04), 0.006);
      for (const s of [-1, 1]) c.curve((t) => [-0.1 + s * 0.11 * t, -0.74 + 0.07 * sin(t * PI), 0.1 + 0.03 * t], N(c, 0.03), 0.007);
      c.surface((u, v) => [(u * 2 - 1) * 0.6, -0.96, (v * 2 - 1) * 0.4], N(c, 0.08), 0.004, { size: 0.6 });
      c.dust(N(c, 0.05));
    },
  },
  unexpected: {
    alt: 'A swarm of ink particles: a burst flung out from one white point in every direction.',
    motion: { spin: 0.2, jit: 0.012, pulse: 0.07, flow: 0.7 },
    build(c) {
      const rays = 110, each = floor((c.n * 0.72) / rays);
      for (let i = 0; i < rays; i++) {
        const d = c.onSphere(), len = 0.3 + 0.68 * pow(c.r(), 1.6), start = 0.1 + 0.1 * c.r();
        c.curve((t) => mul(d, mix(start, len, pow(t, 0.75))), each, 0.006, { phase: true }, (t) => 1.6 - t);
        c.ball(0.012, 5, { size: 1.5 }, mul(d, len));
      }
      c.ball(0.16, N(c, 0.2), W, [0, 0, 0], 0.5);
      c.dust(N(c, 0.06));
    },
  },
  people: {
    alt: 'A swarm of ink particles: seven spheres of different sizes joined in one ring by fine threads.',
    motion: { spin: 0.2, jit: 0.008 },
    build(c) {
      const turn = (p: V3) => rotX(p, 0.42);
      const sizes = [0.19, 0.13, 0.16, 0.1, 0.17, 0.12, 0.15];
      sizes.forEach((s, i) => {
        const a = (i / sizes.length) * TAU;
        const at = turn([0.7 * cos(a), 0, 0.7 * sin(a)]);
        c.shell(s, N(c, 0.075), 0.006, i === 3 ? W : {}, at);
        c.ball(s * 0.7, N(c, 0.035), i === 3 ? W : {}, at);
      });
      c.ring(0.7, N(c, 0.12), 0.006, { size: 0.7 }, turn);
      for (let i = 0; i < sizes.length; i++) {
        const a = (i / sizes.length) * TAU, b = ((i + 3) / sizes.length) * TAU;
        c.line(turn([0.7 * cos(a), 0, 0.7 * sin(a)]), turn([0.7 * cos(b), 0, 0.7 * sin(b)]), N(c, 0.012), 0.003, { size: 0.55 });
      }
      c.dust(N(c, 0.04));
    },
  },
  rest: {
    alt: 'A swarm of ink particles: a low smooth form lying still, with a thin white thread rising from it.',
    motion: { sway: 0.4, jit: 0.005, pulse: 0.025 },
    build(c) {
      const layers = 26;
      for (let l = 0; l < layers; l++) {
        const y = -0.5 + (l / (layers - 1)) * 0.5, k = sqrt(max(0, 1 - pow((y + 0.25) / 0.27, 2)));
        if (k <= 0) continue;
        c.curve((t) => [0.95 * k * cos(t * TAU), y, 0.6 * k * sin(t * TAU)], floor((c.n * 0.78 * k) / 20), 0.004);
      }
      c.curve((t) => [0.1 + 0.07 * sin(t * 7), 0.02 + 0.95 * t, 0.05 * cos(t * 5)], N(c, 0.09), 0.004, { ...W, phase: true }, (t) => 0.6 + 3 * t);
      c.surface((u, v) => [(u * 2 - 1), -0.54, (v * 2 - 1) * 0.7], N(c, 0.07), 0.004, { size: 0.55 });
    },
  },
  illusion: {
    alt: 'A swarm of ink particles: a band with a single twist, so that it has only one side.',
    motion: { spin: 0.24, jit: 0.006, flow: 0.3 },
    build(c) {
      const f = (u: number, v: number): V3 => {
        const a = u * TAU, w = (v * 2 - 1) * 0.3;
        return rotX([(0.7 + w * cos(a / 2)) * cos(a), w * sin(a / 2), (0.7 + w * cos(a / 2)) * sin(a)], 0.5);
      };
      c.surface(f, N(c, 0.62), 0.004, { size: 0.8 });
      for (const v of [0, 1]) c.curve((t) => f(t, v), N(c, 0.13), 0.005, { phase: true });
      c.curve((t) => f(t, 0.5), N(c, 0.07), 0.004, { ...W, phase: true });
      c.dust(N(c, 0.04));
    },
  },
  actor: {
    alt: 'A swarm of ink particles: a white mask with two empty eyes, held in front of a dark head.',
    motion: { sway: 0.6, jit: 0.006 },
    build(c) {
      c.ball(0.6, N(c, 0.3), {}, [0, 0, -0.12], 0.3);
      c.shell(0.6, N(c, 0.14), 0.01, {}, [0, 0, -0.12]);
      let made = 0;
      while (made < N(c, 0.46)) {
        const p = c.onSphere();
        if (p[2] < 0.12) continue;
        const x = p[0] * 0.62, y = p[1] * 0.8, z = p[2] * 0.5 + 0.2;
        if (pow((abs(x) - 0.24) / 0.15, 2) + pow((y - 0.16) / 0.075, 2) < 1) continue; // the eyes
        if (pow(x / 0.2, 2) + pow((y + 0.42) / 0.035, 2) < 1) continue; // the mouth
        c.put([x, y, z], W);
        made++;
      }
      c.dust(N(c, 0.06));
    },
  },
  light: {
    alt: 'A swarm of ink particles: a white core with fine rays leaving it in every direction.',
    motion: { spin: 0.14, jit: 0.006, pulse: 0.03, flow: 1.1 },
    build(c) {
      c.ball(0.24, N(c, 0.26), W, [0, 0, 0], 0.4);
      const rays = 190, each = floor((c.n * 0.66) / rays);
      for (let i = 0; i < rays; i++) {
        const d = c.onSphere(), len = 0.5 + 0.48 * c.r();
        c.curve((t) => mul(d, 0.27 + (len - 0.27) * t), each, 0.0025, { phase: true, white: 0.25, size: 0.75 });
      }
      c.dust(N(c, 0.06));
    },
  },
  king: {
    alt: 'A swarm of ink particles: a crown, a plain band with seven points and a white bead on each.',
    motion: { spin: 0.26, jit: 0.005 },
    build(c) {
      const R = 0.62, peaks = 7;
      const top = (a: number) => 0.02 + 0.52 * pow(abs(cos((a * peaks) / 2)), 1.6);
      c.surface((u, v) => { const a = u * TAU; return [R * cos(a), -0.42 + v * (0.42 + top(a)), R * sin(a)]; }, N(c, 0.5), 0.004, { size: 0.8 });
      c.curve((t) => { const a = t * TAU; return [R * cos(a), top(a), R * sin(a)]; }, N(c, 0.14), 0.005);
      for (const y of [-0.42, -0.3]) c.ring(R, N(c, 0.08), 0.007, {}, (p) => add(p, [0, y, 0]));
      for (let i = 0; i < peaks; i++) {
        const a = (i / peaks) * TAU;
        c.ball(0.05, N(c, 0.022), W, [R * cos(a), 0.59, R * sin(a)], 0.5);
      }
      c.dust(N(c, 0.05));
    },
  },
  woman: {
    alt: 'A swarm of ink particles: a rose seen from above, wound from one long petal, on a stem with white thorns.',
    motion: { sway: 0.5, jit: 0.006 },
    build(c) {
      const tilt = (p: V3) => add(rotX(p, 0.92), [0, 0.3, 0]);
      const rim = (t: number): V3 => {
        const a = t * TAU * 3.7, r = 0.05 + 0.6 * pow(t, 0.85), lobe = 1 + 0.07 * sin(a * 2.5);
        return [r * lobe * cos(a), 0.3 * (1 - t), r * lobe * sin(a)];
      };
      c.curve((t) => tilt(rim(t)), N(c, 0.3), 0.007);
      c.surface((u, v) => { const p = rim(u), k = 1 - 0.2 * v; return tilt([p[0] * k, p[1] - 0.3 * v * (1 - 0.3 * u), p[2] * k]); }, N(c, 0.4), 0.004, { size: 0.7 });
      const stem = (t: number): V3 => [0.07 * sin(t * 3.4), 0.12 - 1.2 * t, -0.1 + 0.1 * t];
      c.curve(stem, N(c, 0.12), 0.01);
      for (let i = 0; i < 6; i++) {
        const q = stem(0.34 + i * 0.11), side = i % 2 ? 1 : -1;
        c.line(q, add(q, [side * 0.11, 0.05, 0.03]), N(c, 0.012), 0.004, W);
      }
      c.dust(N(c, 0.05));
    },
  },
  heresy: {
    alt: 'A swarm of ink particles: a chain of five links, the middle one broken and throwing white sparks.',
    motion: { sway: 0.7, jit: 0.006 },
    build(c) {
      for (let i = 0; i < 5; i++) {
        const y = 0.76 - i * 0.38 - (i > 2 ? 0.08 : 0), flat = i % 2 === 0, broken = i === 2;
        const n = N(c, 0.17);
        for (let k = 0; k < n; k++) {
          const t = c.r();
          if (broken && t > 0.43 && t < 0.57) continue;
          const a = t * TAU, p: V3 = [0.2 * cos(a), 0.26 * sin(a), 0];
          const q = flat ? p : rotY(p, PI / 2);
          c.put(add([q[0] + (i > 2 ? 0.07 : 0), q[1] + y, q[2]], [c.g() * 0.02, c.g() * 0.02, c.g() * 0.02]));
        }
      }
      for (let i = 0; i < N(c, 0.09); i++) c.put(add([-0.2, 0, 0], mul(c.onSphere(), 0.5 * pow(c.r(), 2))), { ...W, size: 0.9 });
      c.dust(N(c, 0.05));
    },
  },
  winds: {
    alt: 'A swarm of ink particles: long streams of wind bending around each other from one side to the other.',
    motion: { sway: 0.4, jit: 0.007, flow: 0.8 },
    build(c) {
      const lines = 170, each = floor((c.n * 0.95) / lines);
      for (let i = 0; i < lines; i++) {
        const y0 = c.g() * 0.4, z0 = c.g() * 0.4, ph = c.r() * TAU, k = 1.4 + c.r() * 1.2;
        const from = c.r() * 0.3, to = 0.7 + c.r() * 0.3; // every stream starts and ends somewhere of its own
        c.curve((u) => {
          const t = from + u * (to - from), x = t * 2 - 1, open = 0.45 + 0.75 * sin(t * PI);
          const sw = 0.16 * sin(x * k + ph) + 0.1 * sin(x * 4.1 + y0 * 6);
          return [x, y0 * open + sw, z0 * open + 0.16 * cos(x * k * 0.8 + ph + z0 * 5)];
        }, each, 0.003, { phase: true, white: i % 17 === 0 ? 1 : 0, size: 0.8 }, (u) => 0.4 + 2.2 * (1 - sin(u * PI)));
      }
      c.dust(N(c, 0.05));
    },
  },
  thinking: {
    alt: 'A swarm of ink particles: a knot of one thick line turning inside a faint sphere.',
    motion: { spin: 0.24, jit: 0.006, flow: 0.4 },
    build(c) {
      c.curve((t) => {
        const a = t * TAU, r = 0.4 + 0.17 * cos(3 * a);
        return [r * cos(2 * a), 0.3 * sin(3 * a), r * sin(2 * a)];
      }, N(c, 0.6), 0.03, { phase: true });
      c.shell(0.92, N(c, 0.3), 0.004, { size: 0.6 });
      c.ball(0.07, N(c, 0.05), W, [0, 0, 0], 0.5);
      c.dust(N(c, 0.05));
    },
  },
  surf: {
    alt: 'A swarm of ink particles: a wave seen from the side as it curls over, white spray thrown from its lip.',
    motion: { sway: 0.5, jit: 0.007, flow: 0.5 },
    build(c) {
      // the wave's outline from the side: a long back, then the curl
      const side = (v: number, e: number): V3 => {
        if (v < 0.42) { const u = v / 0.42, k = u * u * (3 - 2 * u); return [-1 + 1.05 * u, -0.5 + 0.95 * e * k, 0]; }
        const th = PI / 2 - ((v - 0.42) / 0.58) * 3.75, R = 0.4 * e;
        return [0.05 + R * cos(th), -0.5 + 0.95 * e - R + R * sin(th), 0];
      };
      const wave = (u: number, v: number): V3 => { const e = 1 - 0.42 * u; return add(side(v, e), [0.3 * u, 0, 0.75 - 1.5 * u]); };
      c.surface(wave, N(c, 0.56), 0.004, { size: 0.75, phase: true });
      for (let i = 0; i < 9; i++) c.curve((t) => wave(i / 8, t), N(c, 0.017), 0.004, { phase: true });
      for (let i = 0; i < N(c, 0.15); i++) {
        const p = wave(c.r(), 0.86 + 0.14 * c.r());
        c.put(add(p, [c.g() * 0.08 + 0.05, c.g() * 0.09, c.g() * 0.05]), W);
      }
      c.surface((u, v) => [u * 2.1 - 1.05, -0.5 + 0.015 * sin(u * 40 + v * 9), (v * 2 - 1) * 0.8], N(c, 0.11), 0.004, { size: 0.6 });
    },
  },
  maps: {
    alt: 'A swarm of ink particles: an island drawn only in its contour lines, level above level.',
    motion: { spin: 0.14, jit: 0.004 },
    build(c) {
      const h = (x: number, y: number) => max(0, 1.25 * (noise3(x * 1.7 + 3, y * 1.7 + 8, 0) * 0.7 + noise3(x * 4, y * 4, 3) * 0.3) - 0.32 - 0.5 * (x * x + y * y));
      let made = 0, tries = 0;
      while (made < N(c, 0.9) && tries++ < c.n * 60) {
        const x = c.r() * 2 - 1, y = c.r() * 2 - 1, v = h(x, y);
        if (v <= 0) continue;
        const band = v * 13, near = abs(band - Math.round(band));
        if (near > 0.07) continue;
        c.put(rotX([x * 0.98, v * 0.95 - 0.3, y * 0.98], 0.5), { white: Math.round(band) % 5 === 0 ? 1 : 0, size: 0.8 });
        made++;
      }
      c.ring(0.99, N(c, 0.06), 0.004, { size: 0.6 }, (p) => rotX(add(p, [0, -0.3, 0]), 0.5));
    },
  },
  autobiography: {
    alt: 'A swarm of ink particles: an open book, its pages lined with rows of dots where the words would be.',
    motion: { sway: 0.55, jit: 0.004 },
    build(c) {
      const page = (side: number, u: number, v: number, lift: number): V3 =>
        rotX([side * (0.02 + u * 0.9), (v * 2 - 1) * 0.62, 0.3 * sin(u * PI * 0.9) * (1 - 0.35 * u) + lift], -0.55);
      for (const side of [-1, 1]) {
        for (let l = 0; l < 5; l++) c.surface((u, v) => page(side, u, v, -l * 0.022), N(c, 0.03), 0.002, { size: 0.55 });
        for (let row = 0; row < 15; row++) {
          const v = 0.1 + row * 0.057, end = 0.55 + 0.4 * c.r();
          c.curve((t) => page(side, 0.1 + t * (end - 0.1) * 0.95, v, 0.006), N(c, 0.014), 0.002, { size: 0.9 });
        }
        c.curve((t) => page(side, 1, t, 0), N(c, 0.035), 0.004);
        for (const v of [0, 1]) c.curve((t) => page(side, t, v, 0), N(c, 0.035), 0.004);
      }
      c.curve((t) => page(1, 0, t, 0.01), N(c, 0.05), 0.006, W);
      c.dust(N(c, 0.04));
    },
  },
  better: {
    alt: 'A swarm of ink particles: two strands, one black and one white, winding upward around each other.',
    motion: { spin: 0.3, jit: 0.005, flow: 0.5 },
    build(c) {
      const strand = (off: number) => (t: number): V3 => {
        const a = t * TAU * 2.4 + off, r = 0.4 * (1 - 0.45 * pow(t, 2));
        return [r * cos(a), -0.94 + 1.88 * t, r * sin(a)];
      };
      const A = strand(0), B = strand(PI);
      c.curve(A, N(c, 0.34), 0.016, { phase: true });
      c.curve(B, N(c, 0.34), 0.016, { ...W, phase: true });
      for (let i = 0; i < 26; i++) {
        const t = (i + 0.5) / 26;
        c.line(A(t), B(t), N(c, 0.009), 0.003, { size: 0.6 });
      }
      c.dust(N(c, 0.06));
    },
  },
  forces: {
    alt: 'A swarm of ink particles: the lines of a field looping out of one pole and back into the other.',
    motion: { spin: 0.18, jit: 0.005, flow: 0.9 },
    build(c) {
      const lines = 96, each = floor((c.n * 0.86) / lines);
      for (let i = 0; i < lines; i++) {
        const az = (i / lines) * TAU * 6.18, L = 0.32 + 0.66 * pow((i % 8) / 7, 1.2);
        c.curve((t) => {
          const th = 0.16 + t * (PI - 0.32), r = L * sin(th) * sin(th);
          return rotY([r * sin(th), r * cos(th) * 1.25, 0], az);
        }, each, 0.003, { phase: true, size: 0.8 });
      }
      c.ball(0.06, N(c, 0.05), W, [0, 0.11, 0], 0.5);
      c.ball(0.06, N(c, 0.05), {}, [0, -0.11, 0], 0.5);
      c.dust(N(c, 0.03));
    },
  },
  muse: {
    alt: 'A swarm of ink particles: a round cage standing open, and a small white bird already outside it.',
    motion: { sway: 0.7, jit: 0.006 },
    build(c) {
      const bars = 16;
      for (let i = 0; i < bars; i++) {
        if (i === 0 || i === 1 || i === bars - 1) continue; // the door
        const a = (i / bars) * TAU + PI / 2;
        c.curve((t) => { const th = t * PI; return [0.6 * sin(th) * cos(a), -0.2 + 0.62 * cos(th), 0.6 * sin(th) * sin(a)]; }, N(c, 0.05), 0.005);
      }
      for (const y of [-0.62, -0.2, 0.18]) {
        const r = 0.6 * sqrt(max(0.05, 1 - pow((y + 0.2) / 0.62, 2)));
        c.ring(r, N(c, 0.05), 0.005, {}, (p) => add(p, [0, y, 0]));
      }
      c.line([0, 0.42, 0], [0, 0.6, 0], N(c, 0.015), 0.006);
      c.ring(0.06, N(c, 0.015), 0.004, {}, (p) => add(rotX(p, PI / 2), [0, 0.66, 0]));
      const at: V3 = [0.55, 0.62, 0.62];
      c.ball(0.05, N(c, 0.05), W, at, 0.5);
      for (const s of [-1, 1]) c.curve((t) => add(at, [s * t * 0.2, 0.09 * sin(t * PI) + 0.04 * t, -0.08 * t]), N(c, 0.035), 0.006, W);
      c.dust(N(c, 0.05));
    },
  },
  palette: {
    alt: 'A swarm of ink particles: a painter’s palette, daubs of black and white paint, a brush where they mix.',
    motion: { sway: 0.5, jit: 0.005 },
    build(c) {
      const lay = (p: V3) => rotZ(rotX(p, 0.72), -0.16);
      const board = outline([[-0.84, 0.04], [-0.64, 0.5], [-0.12, 0.66], [0.45, 0.56], [0.85, 0.2], [0.84, -0.26], [0.5, -0.56], [0.1, -0.47], [-0.12, -0.2], [-0.42, -0.42], [-0.76, -0.3]]);
      const thumb = (x: number, y: number) => pow((x + 0.52) / 0.13, 2) + pow((y + 0.04) / 0.1, 2) < 1;
      fill(c, board, N(c, 0.24), (x, y) => (thumb(x, y) ? null : lay([x, y, 0])), { size: 0.55 });
      edge(c, board, N(c, 0.11), (x, y) => lay([x, y, 0]), 0.007);
      edge(c, board, N(c, 0.04), (x, y) => lay([x, y, -0.035]), 0.004, { size: 0.7 });
      c.curve((t) => lay([-0.52 + 0.13 * cos(t * TAU), -0.04 + 0.1 * sin(t * TAU), 0]), N(c, 0.03), 0.005);
      const daubs: P2[] = [[-0.56, 0.28], [-0.3, 0.46], [0.02, 0.5], [0.34, 0.43], [0.62, 0.24], [0.68, -0.04], [0.54, -0.3]];
      daubs.forEach(([x, y], i) => {
        const r = 0.085 + 0.02 * c.r(), ink = i % 2 ? { white: 1, size: 0.9 } : { size: 0.9 };
        for (let k = 0; k < N(c, 0.04); k++) { const p = c.onSphere(), q = sqrt(c.r()); c.put(lay([x + p[0] * r * q, y + p[1] * r * q, 0.01 + abs(p[2]) * r * 0.6 * q]), ink); }
      });
      for (const [from, ink] of [[0, {}], [PI, W]] as const) { // where the two are mixed
        c.curve((t) => { const r = 0.03 + 0.19 * t, a = from + t * TAU * 2.1; return lay([0.1 + r * cos(a), 0.9 * r * sin(a), 0.012]); }, N(c, 0.05), 0.011, ink);
      }
      const tip: V3 = [0.2, 0.06, 0.03], neck: V3 = [0.36, -0.12, 0.06], band: V3 = [0.45, -0.22, 0.08], end: V3 = [1.0, -0.86, 0.22]; // the brush
      c.line(lay(band), lay(end), N(c, 0.06), 0.008);
      c.line(lay(neck), lay(band), N(c, 0.02), 0.014);
      c.curve((t) => lay([mix(neck[0], tip[0], t), mix(neck[1], tip[1], t), mix(neck[2], tip[2], t)]), N(c, 0.03), 0.016, { white: 0.55 }, (t) => 1.1 - 0.85 * t);
      c.dust(N(c, 0.04));
    },
  },
  channel: {
    alt: 'A swarm of ink particles: rings widening one after another from a single point, like a signal going out.',
    motion: { sway: 0.6, jit: 0.004, flow: 1.2 },
    build(c) {
      const rings = 15;
      for (let i = 0; i < rings; i++) {
        const t = (i + 1) / rings, R = 0.08 + 0.86 * pow(t, 1.15);
        const turn = (p: V3) => rotZ(rotX(add(rotX(p, PI / 2), [0, 0, -0.75 + 1.5 * t]), -0.3), 0.25);
        const n = floor(c.n * 0.058 * (0.5 + t));
        for (let k = 0; k < n; k++) {
          const a = c.r() * TAU;
          c.put(turn([R * cos(a) + c.g() * 0.004, c.g() * 0.004, R * sin(a) + c.g() * 0.004]), { white: i % 3 === 0 ? 1 : 0 }, t);
        }
      }
      c.ball(0.06, N(c, 0.05), {}, rotZ(rotX([0, 0, -0.8], -0.3), 0.25), 0.5);
      c.dust(N(c, 0.04));
    },
  },
  part: {
    alt: 'A swarm of ink particles: the edge of an immense white sphere, mostly out of sight, a dark point before it.',
    motion: { sway: 0.4, jit: 0.005 },
    build(c) {
      let made = 0;
      while (made < N(c, 0.78)) {
        const p = c.onSphere();
        if (p[2] < 0) continue;
        const q: V3 = [0.8 + p[0] * 1.5, 1.2 + p[1] * 1.5, -0.6 + p[2] * 0.9];
        if (q[0] * q[0] + q[1] * q[1] > 0.96) continue; // only what falls inside the picture
        c.put(q, { white: 0.92, size: 0.85 });
        made++;
      }
      c.ball(0.05, N(c, 0.08), {}, [-0.45, -0.55, 0.5], 0.5);
      c.dust(N(c, 0.14));
    },
  },
  beauty: {
    alt: 'A swarm of ink particles: an open eye with its lashes, and a white band tied across it.',
    motion: { sway: 0.5, jit: 0.005 },
    build(c) {
      const lid = (s: number) => (t: number): V3 => { const x = t * 2 - 1; return [x * 0.92, s * 0.44 * pow(1 - x * x, 0.7), 0.12 * (1 - x * x)]; };
      c.curve(lid(1), N(c, 0.13), 0.01);
      c.curve(lid(-1), N(c, 0.1), 0.008);
      c.ring(0.3, N(c, 0.1), 0.008, {}, (p) => rotX(p, PI / 2));
      for (let i = 0; i < N(c, 0.16); i++) { const a = c.r() * TAU, r = 0.12 + 0.18 * c.r(); c.put([r * cos(a), r * sin(a), 0.03], { size: 0.7 }); }
      c.ball(0.12, N(c, 0.12), {}, [0, 0, 0.05], 0.3);
      for (let i = 0; i < 17; i++) {
        const t = 0.1 + (i / 16) * 0.8, p = lid(1)(t), x = t * 2 - 1;
        c.line(p, add(p, [x * 0.12, 0.13 + 0.05 * (1 - x * x), 0.12]), N(c, 0.006), 0.003);
      }
      c.surface((u, v) => [(u * 2 - 1) * 1.0, (v * 2 - 1) * 0.2 + 0.06 * sin(u * 9), 0.3 + 0.1 * (1 - pow(u * 2 - 1, 2))], N(c, 0.24), 0.004, { white: 0.82, size: 0.8 });
      c.dust(N(c, 0.04));
    },
  },
  faith: {
    alt: 'A swarm of ink particles: a line across empty space, a small figure halfway along it, a white sun ahead.',
    motion: { sway: 0.45, jit: 0.005, flow: 0.3 },
    build(c) {
      const rope = (t: number): V3 => [t * 2 - 1, -0.05 + 0.5 * t - 0.1 * sin(t * PI), 0.5 - t];
      c.curve(rope, N(c, 0.3), 0.004, { phase: true });
      const at = rope(0.5);
      c.ball(0.045, N(c, 0.07), {}, add(at, [0, 0.21, 0]), 0.5);
      c.line(add(at, [0, 0.02, 0]), add(at, [0, 0.17, 0]), N(c, 0.06), 0.012);
      c.line(add(at, [-0.2, 0.13, 0.03]), add(at, [0.2, 0.13, -0.03]), N(c, 0.04), 0.004);
      c.ball(0.17, N(c, 0.2), W, [0.74, 0.68, -0.5], 0.4);
      for (let i = 0; i < N(c, 0.3); i++) { // nothing underneath but a few grains, thicker the further down
        const a = c.r() * TAU, y = -0.15 - 0.8 * pow(c.r(), 0.45), r = sqrt(max(0, 1 - y * y)) * sqrt(c.r());
        c.put([r * cos(a), y, r * sin(a)], { size: 0.6 });
      }
    },
  },
  merge: {
    alt: 'A swarm of ink particles: two streams, one black and one white, running together into one.',
    motion: { sway: 0.6, jit: 0.006, flow: 0.8 },
    build(c) {
      const lines = 60, each = floor((c.n * 0.92) / (lines * 2));
      for (const s of [-1, 1]) for (let i = 0; i < lines; i++) {
        const o = c.g() * 0.07, oz = c.g() * 0.07;
        c.curve((t) => {
          const join = pow(min(1, t / 0.55), 1.4), x = s * 0.62 * (1 - join) + o * (1 - 0.3 * t);
          return [x, 0.95 - 1.9 * t, oz + s * 0.3 * (1 - join) * 0.5 + 0.06 * sin(t * 12 + i)];
        }, each, 0.003, { phase: true, white: s > 0 ? 1 : 0, size: 0.8 });
      }
      c.dust(N(c, 0.06));
    },
  },
  fate: {
    alt: 'A swarm of ink particles: a sphere coming apart on one side into a long drift of grains.',
    motion: { sway: 0.5, jit: 0.012 },
    build(c) {
      for (let i = 0; i < N(c, 0.94); i++) {
        const p = c.onSphere(), side = (p[0] + 1) / 2, loose = pow(side, 2.2) * c.r();
        const far = loose * loose * 1.9;
        c.put([-0.4 + p[0] * 0.5 + far, p[1] * 0.5 * (1 + far * 0.25) + c.g() * far * 0.12, p[2] * 0.5 + c.g() * far * 0.16], { white: far > 0.9 ? 0.5 : 0 });
      }
      c.ball(0.3, N(c, 0.06), {}, [-0.4, 0, 0], 0.4);
    },
  },
  leaves: {
    alt: 'A swarm of ink particles: two leaves facing each other on one stem, each with its veins.',
    motion: { sway: 0.55, jit: 0.018 },
    build(c) {
      for (const s of [-1, 1]) {
        const leaf = (u: number, v: number): V3 => {
          const w = 0.3 * sin(u * PI) * pow(1 - u, 0.25), x = (v * 2 - 1) * w;
          return rotZ([x, u * 0.95, 0.5 * x * x * 4 - 0.1 * sin(u * PI)], s * -0.62);
        };
        const base: V3 = [s * 0.04, -0.25, 0];
        c.surface((u, v) => add(base, leaf(u, v)), N(c, 0.24), 0.003, { size: 0.7 });
        c.curve((t) => add(base, leaf(t, 0.5)), N(c, 0.05), 0.005, s > 0 ? W : {});
        for (const e of [0, 1]) c.curve((t) => add(base, leaf(t, e)), N(c, 0.05), 0.004);
        for (let k = 1; k < 8; k++) for (const e of [0, 1]) {
          const u0 = k / 9;
          c.curve((t) => add(base, leaf(u0 + 0.1 * t, 0.5 + (e - 0.5) * t)), N(c, 0.005), 0.003, { size: 0.7 });
        }
      }
      c.curve((t) => [0.02 * sin(t * 5), -0.25 - 0.7 * t, 0], N(c, 0.06), 0.007);
      c.dust(N(c, 0.05));
    },
  },
  real: {
    alt: 'A swarm of ink particles: rain falling in long strokes and opening rings where it lands.',
    motion: { sway: 0.35, jit: 0.003, fall: 0.5 },
    build(c) {
      const tilt = (p: V3) => rotX(p, 0.42);
      const drops = 520, each = floor((c.n * 0.6) / drops);
      for (let i = 0; i < drops; i++) {
        const a = c.r() * TAU, r = 0.9 * sqrt(c.r()), y = c.r() * 1.6 - 0.7, len = 0.05 + 0.09 * c.r(), white = c.r() < 0.12 ? W : {};
        for (let k = 0; k < each; k++) c.put(tilt([r * cos(a) + c.g() * 0.002, y + c.r() * len, r * sin(a) + c.g() * 0.002]), { ...white, size: 0.8 });
      }
      for (let i = 0; i < 40; i++) {
        const a = c.r() * TAU, r = 0.85 * sqrt(c.r()), R = 0.04 + 0.13 * c.r();
        c.ring(R, N(c, 0.008), 0.003, { size: 0.7 }, (p) => tilt(add(p, [r * cos(a), -0.86, r * sin(a)])));
      }
    },
  },
  avatar: {
    alt: 'A swarm of ink particles: twelve hollow heads alike in three rows, each with two eyes, one of them white.',
    motion: { sway: 0.6, jit: 0.006 },
    build(c) {
      for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) {
        const x = (i - 1.5) * 0.48, at: V3 = [x, (j - 1) * 0.52, -0.5 * x * x], odd = i === 2 && j === 1;
        c.shell(0.18, N(c, 0.058), 0.004, odd ? W : {}, at);
        for (const s of [-1, 1]) c.ball(0.032, N(c, 0.005), odd ? {} : W, add(at, [s * 0.065, 0.035, 0.16]), 0.4);
      }
      c.dust(N(c, 0.07));
    },
  },
  vagabond: {
    alt: 'A swarm of ink particles: one wandering path that crosses itself again and again, a white point at its head.',
    motion: { spin: 0.18, jit: 0.006, flow: 0.4 },
    build(c) {
      const knots: V3[] = [];
      let p: V3 = [-0.8, -0.6, 0], d = c.onSphere();
      for (let i = 0; i < 44; i++) {
        d = add(mul(d, 0.72), mul(c.onSphere(), 0.55));
        const l = sqrt(d[0] * d[0] + d[1] * d[1] + d[2] * d[2]);
        p = add(p, mul(d, 0.2 / l));
        const far = sqrt(p[0] * p[0] + p[1] * p[1] + p[2] * p[2]);
        if (far > 0.92) { p = mul(p, 0.9 / far); d = mul(p, -1); }
        knots.push(p);
      }
      const at = (t: number): V3 => {
        const f = t * (knots.length - 3), i = floor(f), u = f - i;
        const a = knots[i], b = knots[i + 1], e = knots[i + 2];
        const q = (x: number, y: number, z: number) => 0.5 * ((1 - u) * (1 - u) * x) + (0.5 + u * (1 - u)) * y + 0.5 * u * u * z; // quadratic B-spline
        return [q(a[0], b[0], e[0]), q(a[1], b[1], e[1]), q(a[2], b[2], e[2])];
      };
      c.curve(at, N(c, 0.82), 0.006, { phase: true }, (t) => 0.5 + t);
      c.ball(0.05, N(c, 0.07), W, at(1), 0.4);
      c.dust(N(c, 0.06));
    },
  },
  void: {
    alt: 'A swarm of ink particles: a thick ring of ink gathered around a centre that holds nothing.',
    motion: { spin: 0.2, jit: 0.006 },
    build(c) {
      for (let i = 0; i < N(c, 0.92); i++) {
        const a = c.r() * TAU, r = 0.36 + 0.6 * pow(c.r(), 2.6);
        c.put(rotX([r * cos(a), c.g() * 0.035 * (0.4 + (r - 0.36) * 1.6), r * sin(a)], 1.02), { white: r < 0.375 ? 0.9 : 0, size: r < 0.42 ? 1.1 : 0.8 });
      }
      c.dust(N(c, 0.06));
    },
  },
  altruisms: {
    alt: 'A swarm of ink particles: a small white sphere under a dome of bars that comes down over it.',
    motion: { sway: 0.6, jit: 0.005 },
    build(c) {
      for (let i = 0; i < 14; i++) {
        const a = (i / 14) * TAU;
        c.curve((t) => { const th = t * PI * 0.5; return [0.8 * sin(th) * cos(a), -0.45 + 0.95 * cos(th), 0.8 * sin(th) * sin(a)]; }, N(c, 0.042), 0.006);
      }
      for (const k of [0.35, 0.68, 1]) c.ring(0.8 * sin(k * PI * 0.5), N(c, 0.05), 0.006, {}, (p) => add(p, [0, -0.45 + 0.95 * cos(k * PI * 0.5), 0]));
      c.ball(0.2, N(c, 0.16), W, [0, -0.25, 0], 0.4);
      c.surface((u, v) => { const a = u * TAU, r = sqrt(v) * 0.95; return [r * cos(a), -0.46, r * sin(a)]; }, N(c, 0.08), 0.003, { size: 0.55 });
      c.dust(N(c, 0.04));
    },
  },
  artist: {
    alt: 'A swarm of ink particles: one broad brush stroke sweeping round, breaking into white flecks where it lifts.',
    motion: { sway: 0.55, jit: 0.006, flow: 0.6 },
    build(c) {
      const path = (t: number): V3 => { const a = -2.4 + t * 4.7; return [0.66 * cos(a) * (1 - 0.15 * t), 0.62 * sin(a) + 0.1 * t, 0.5 * sin(t * PI * 1.2) - 0.2]; };
      const hairs = 54, each = floor((c.n * 0.8) / hairs);
      for (let i = 0; i < hairs; i++) {
        const o = c.g() * 0.085, oz = c.g() * 0.03, stop = 0.72 + 0.28 * c.r();
        c.curve((t) => { const u = t * stop, p = path(u), w = 1 - 0.55 * u; return [p[0] * (1 + o * w), p[1] * (1 + o * w), p[2] + oz]; }, each, 0.003, { phase: true, size: 0.8 });
      }
      const end = path(1);
      for (let i = 0; i < N(c, 0.14); i++) c.put(add(end, [c.g() * 0.2 + 0.1, c.g() * 0.2 - 0.05, c.g() * 0.15]), { white: 0.75 });
      c.dust(N(c, 0.04));
    },
  },
  clouds: {
    alt: 'A swarm of ink particles: three white clouds at different depths, and small stars scattered behind them.',
    motion: { sway: 0.45, jit: 0.009 },
    build(c) {
      const puffs: [number, number, number, number][] = [];
      for (const [x, y, z, s] of [[-0.3, 0.32, 0.3, 1], [0.38, -0.04, -0.2, 0.85], [-0.12, -0.46, 0.55, 0.7]] as const) {
        for (let k = 0; k < 7; k++) puffs.push([x + (k - 3) * 0.12 * s + c.g() * 0.02, y + abs(c.g()) * 0.07 * s - abs(k - 3) * 0.03, z + c.g() * 0.06, (0.16 - abs(k - 3) * 0.022) * s]);
      }
      const each = floor((c.n * 0.74) / puffs.length);
      for (const [x, y, z, r] of puffs) for (let i = 0; i < each; i++) {
        const p = c.onSphere();
        if (p[1] < -0.35) continue;
        c.put([x + p[0] * r, y + p[1] * r, z + p[2] * r], { white: 0.9, size: 0.85 });
      }
      for (let i = 0; i < N(c, 0.2); i++) c.put(mul(c.onSphere(), pow(c.r(), 0.4)), { size: c.r() < 0.1 ? 1.6 : 0.7, white: 0.2 });
    },
  },
  unhide: {
    alt: 'A swarm of ink particles: a dark shell opened in two halves, and the white core that was inside it.',
    motion: { spin: 0.2, jit: 0.006, pulse: 0.03 },
    build(c) {
      for (const s of [-1, 1]) {
        let made = 0;
        while (made < N(c, 0.3)) {
          const p = c.onSphere();
          if (p[0] * s < 0.02) continue;
          c.put(add(rotZ(mul(p, 0.62), s * -0.42), [s * 0.34, 0, 0]));
          made++;
        }
        c.curve((t) => add(rotZ([0.013 * s, 0.62 * cos(t * TAU), 0.62 * sin(t * TAU)], s * -0.42), [s * 0.34, 0, 0]), N(c, 0.05), 0.006);
      }
      c.ball(0.25, N(c, 0.22), W, [0, 0, 0], 0.4);
      c.dust(N(c, 0.06), 1, { white: 0.4 });
    },
  },
  sun: {
    alt: 'A swarm of ink particles: one white sun, dense at its heart, in a wide field of small dark stars.',
    motion: { spin: 0.1, jit: 0.006, pulse: 0.02 },
    build(c) {
      c.ball(0.34, N(c, 0.42), W, [0, 0, 0], 0.35);
      for (let i = 0; i < N(c, 0.16); i++) c.put(mul(c.onSphere(), 0.34 + 0.2 * pow(c.r(), 2)), { size: 0.7 });
      for (let i = 0; i < N(c, 0.42); i++) c.put(mul(c.onSphere(), 0.55 + 0.45 * pow(c.r(), 0.6)), { size: c.r() < 0.06 ? 1.7 : 0.65 });
    },
  },
  puzzle: {
    alt: 'A swarm of ink particles: a cube built of sixty-four small blocks, some pulled out of place and one white.',
    motion: { spin: 0.22, jit: 0.004 },
    build(c) {
      const k = 4, s = 0.36, each = floor((c.n * 0.95) / (k * k * k));
      for (let x = 0; x < k; x++) for (let y = 0; y < k; y++) for (let z = 0; z < k; z++) {
        const id = x * 16 + y * 4 + z;
        if (id === 21 || id === 38) continue; // two places left empty
        const out = c.r() < 0.16 ? 0.25 + 0.3 * c.r() : 0;
        const at: V3 = [(x - 1.5) * s, (y - 1.5) * s, (z - 1.5) * s];
        const push = out ? mul(at, 1 + out) : at, white = id === 44 ? W : {};
        for (let i = 0; i < each; i++) {
          const f = floor(c.r() * 3), u = (c.r() - 0.5) * s * 0.9, v = (c.r() - 0.5) * s * 0.9, w = (c.r() < 0.5 ? -0.5 : 0.5) * s * 0.9;
          const edge = c.r() < 0.5 ? (c.r() < 0.5 ? -0.5 : 0.5) * s * 0.9 : v;
          const face: V3 = f === 0 ? [w, u, edge] : f === 1 ? [u, w, edge] : [u, edge, w];
          c.put(add(push, face), { ...white, size: 0.7 });
        }
      }
    },
  },
  depths: {
    alt: 'A swarm of ink particles: a funnel turning as it narrows, drawing everything down to one white point.',
    motion: { spin: 0.32, jit: 0.005, flow: 0.9 },
    build(c) {
      const arms = 26, each = floor((c.n * 0.7) / arms);
      for (let i = 0; i < arms; i++) {
        const off = (i / arms) * TAU;
        c.curve((t) => { const r = 0.03 + 0.92 * pow(1 - t, 2.4), a = off + t * 7.5; return [r * cos(a), 0.86 - 1.76 * t, r * sin(a)]; }, each, 0.004, { phase: true, size: 0.8 });
      }
      c.surface((u, v) => { const r = 0.03 + 0.92 * pow(1 - v, 2.4), a = u * TAU; return [r * cos(a), 0.86 - 1.76 * v, r * sin(a)]; }, N(c, 0.2), 0.003, { size: 0.55 });
      c.ball(0.05, N(c, 0.05), W, [0, -0.92, 0], 0.4);
      c.dust(N(c, 0.04));
    },
  },
  art: {
    alt: 'A swarm of ink particles: a single unbroken line wound round and round into a sphere, ending in white.',
    motion: { spin: 0.26, jit: 0.004, flow: 0.35 },
    build(c) {
      c.curve((t) => {
        const th = PI * (0.03 + 0.94 * t), a = t * TAU * 21;
        return rotX([0.86 * sin(th) * cos(a), 0.86 * cos(th), 0.86 * sin(th) * sin(a)], 0.35);
      }, N(c, 0.9), 0.004, { phase: true });
      c.curve((t) => rotX([0.06 * cos(t * 9), -0.86 - 0.12 * t, 0.06 * sin(t * 9)], 0.35), N(c, 0.05), 0.004, W);
      c.dust(N(c, 0.04));
    },
  },
  second: {
    alt: 'A swarm of ink particles: an hourglass, white sand falling in a thread from the upper glass to the heap.',
    motion: { spin: 0.2, jit: 0.004 },
    build(c) {
      const r = (y: number) => 0.045 + 0.52 * pow(abs(y) / 0.8, 1.25);
      c.surface((u, v) => { const y = (v * 2 - 1) * 0.8, a = u * TAU; return [r(y) * cos(a), y, r(y) * sin(a)]; }, N(c, 0.34), 0.003, { size: 0.65 });
      for (const y of [-0.8, 0.8]) { c.ring(0.6, N(c, 0.05), 0.012, {}, (p) => add(p, [0, y, 0])); c.surface((u, v) => { const a = u * TAU, q = sqrt(v) * 0.6; return [q * cos(a), y + (y > 0 ? 0.03 : -0.03), q * sin(a)]; }, N(c, 0.04), 0.004); }
      for (let i = 0; i < 4; i++) { const a = (i / 4) * TAU + 0.4; c.line([0.6 * cos(a), -0.8, 0.6 * sin(a)], [0.6 * cos(a), 0.8, 0.6 * sin(a)], N(c, 0.025), 0.006); }
      for (let i = 0; i < N(c, 0.2); i++) { const a = c.r() * TAU, y = -0.78 + 0.34 * pow(c.r(), 1.6), q = (r(y) - 0.02) * sqrt(c.r()) * (1 - (y + 0.78) / 0.5); c.put([q * cos(a), y, q * sin(a)], W); }
      for (let i = 0; i < N(c, 0.09); i++) { const a = c.r() * TAU, y = 0.2 + 0.24 * c.r(), q = (r(y) - 0.02) * sqrt(c.r()); c.put([q * cos(a), y, q * sin(a)], W); }
      c.line([0, 0.2, 0], [0, -0.5, 0], N(c, 0.04), 0.004, W);
    },
  },
  moment: {
    alt: 'A swarm of ink particles: a dandelion head, some of its white seeds already carried off to one side.',
    motion: { sway: 0.5, jit: 0.012 },
    build(c) {
      const seeds = 120, each = floor((c.n * 0.84) / seeds);
      for (let i = 0; i < seeds; i++) {
        const d = c.onSphere(), gone = c.r() < 0.2 && d[0] > -0.2;
        const drift: V3 = gone ? [0.25 + 0.6 * c.r(), 0.05 + 0.35 * c.r(), c.g() * 0.25] : [0, 0, 0];
        const root = add([0, 0.2, 0], add(mul(d, 0.05), drift)), tip = add([0, 0.2, 0], add(mul(d, 0.42), drift));
        c.line(root, tip, floor(each * 0.4), 0.002, { size: 0.6 });
        for (let k = 0; k < floor(each * 0.6); k++) {
          const q = c.onSphere(), side = add(q, mul(d, -(q[0] * d[0] + q[1] * d[1] + q[2] * d[2])));
          c.put(add(tip, add(mul(side, 0.09 * sqrt(c.r())), mul(d, 0.03 * c.r()))), { ...W, size: 0.7 });
        }
      }
      c.curve((t) => [0.03 * sin(t * 4), 0.15 - 1.1 * t, 0.02 * cos(t * 3)], N(c, 0.08), 0.007);
      c.ball(0.05, N(c, 0.03), {}, [0, 0.2, 0], 0.4);
    },
  },
  measure: {
    alt: 'A swarm of ink particles: a shell growing in a spiral, divided into chambers by even white walls.',
    motion: { sway: 0.6, jit: 0.004 },
    build(c) {
      const sp = (t: number, w: number): V3 => { const a = t * TAU * 2.6, r = 0.035 * exp(0.2 * a) * (1 + w); return rotX([r * cos(a), r * sin(a), 0.16 * w * (r + 0.1) * 3], 0.25); };
      c.curve((t) => sp(t, 0), N(c, 0.3), 0.006);
      c.curve((t) => sp(t, -0.42), N(c, 0.22), 0.005);
      c.surface((u, v) => sp(u, -0.42 * v), N(c, 0.2), 0.003, { size: 0.55 });
      for (let i = 6; i < 60; i++) {
        const t = pow(i / 60, 0.8);
        c.curve((u) => sp(t, -0.42 * u), N(c, 0.0045), 0.003, W);
      }
      c.dust(N(c, 0.04));
    },
  },
  empire: {
    alt: 'A swarm of ink particles: an armillary sphere, rings set inside rings around one white point.',
    motion: { spin: 0.24, jit: 0.004 },
    build(c) {
      const rings: [number, number, number][] = [[0.9, 0, 0], [0.9, PI / 2, 0], [0.84, PI / 2, PI / 2], [0.76, 0.41, 0.2], [0.76, -0.41, 1.1], [0.6, 1.1, 0.5]];
      for (const [R, ax, az] of rings) c.ring(R, N(c, 0.115), 0.008, {}, (p) => rotZ(rotX(p, ax), az));
      c.surface((u, v) => { const a = u * TAU; return rotZ(rotX([0.9 * cos(a), (v - 0.5) * 0.09, 0.9 * sin(a)], 0.41), 0.2); }, N(c, 0.1), 0.002, { size: 0.6 });
      c.line(rotZ([0, -1, 0], 0.2), rotZ([0, 1, 0], 0.2), N(c, 0.06), 0.006);
      c.ball(0.11, N(c, 0.09), W, [0, 0, 0], 0.4);
      c.dust(N(c, 0.04));
    },
  },
  patience: {
    alt: 'A swarm of ink particles: an egg built up layer on layer, heavier toward its base, a white seed at its heart.',
    motion: { sway: 0.5, jit: 0.003, pulse: 0.03 },
    build(c) {
      const layers = 46;
      for (let l = 0; l < layers; l++) {
        const v = l / (layers - 1), y = -0.82 + 1.64 * v, th = Math.acos(mix(-1, 1, v));
        const r = 0.62 * sin(th) * (1 - 0.2 * cos(th));
        c.ring(max(0.01, r), floor(c.n * 0.02 * (1.6 - v) * (0.3 + r)), 0.004, { size: 0.8 }, (p) => add(p, [0, y, 0]));
      }
      c.ball(0.1, N(c, 0.07), W, [0, -0.15, 0], 0.4);
      c.dust(N(c, 0.04));
    },
  },
  ecstatic: {
    alt: 'A swarm of ink particles: a spiral of stars turning around a white centre.',
    motion: { spin: 0.3, jit: 0.006 },
    build(c) {
      const turn = (p: V3) => rotX(p, 1.02);
      for (let i = 0; i < N(c, 0.66); i++) {
        const arm = floor(c.r() * 2), r = 0.1 + 0.86 * pow(c.r(), 0.8), a = arm * PI + 2.6 * Math.log(r * 9 + 1) + c.g() * (0.24 - 0.12 * r);
        c.put(turn([r * cos(a), c.g() * 0.035 * (1 - r), r * sin(a)]), { size: c.r() < 0.04 ? 1.7 : 0.8 });
      }
      for (let i = 0; i < N(c, 0.12); i++) { const a = c.r() * TAU, r = 0.95 * sqrt(c.r()); c.put(turn([r * cos(a), c.g() * 0.02, r * sin(a)]), { size: 0.6 }); }
      c.ball(0.2, N(c, 0.2), W, [0, 0, 0], 0.35);
      c.dust(N(c, 0.02));
    },
  },
  vibrating: {
    alt: 'A swarm of ink particles: a skin rippling from two points at once, the two sets of waves crossing.',
    motion: { sway: 0.5, jit: 0.004, flow: 1.0 },
    build(c) {
      const turn = (p: V3) => rotZ(rotX(p, 0.95), 0.3);
      let made = 0;
      while (made < N(c, 0.96)) {
        const a = c.r() * TAU, r = 0.97 * sqrt(c.r()), x = r * cos(a), z = r * sin(a);
        const d1 = sqrt(pow(x - 0.42, 2) + pow(z - 0.12, 2)), d2 = sqrt(pow(x + 0.3, 2) + pow(z + 0.3, 2));
        const s = sin(d1 * 19) / (1 + d1 * 1.6) + sin(d2 * 27) / (1 + d2 * 1.6);
        if (c.r() > 0.12 + 0.88 * pow(abs(s) / 1.3, 1.5)) continue; // ink gathers on the crests and in the troughs
        c.put(turn([x, 0.075 * s, z]), { white: s > 0.55 ? 1 : 0, size: 0.8 }, (d1 * 2) % 1);
        made++;
      }
    },
  },
  river: {
    alt: 'A swarm of ink particles: a river winding through its bends, white foam on it, three trees on its banks.',
    motion: { sway: 0.5, jit: 0.006, flow: 0.7 },
    build(c) {
      const lay = (p: V3) => rotX(p, 0.82); // seen from above the near bank
      const mid = (t: number): V3 => [0.5 * sin(t * 7.2 + 0.6) * (1 - 0.3 * t), 0, 0.95 - 1.9 * t];
      const half = (t: number) => 0.2 * (1 - 0.7 * t);
      const lines = 38, each = floor((c.n * 0.7) / lines);
      for (let i = 0; i < lines; i++) {
        const o = (i / (lines - 1)) * 2 - 1;
        c.curve((t) => lay(add(mid(t), [o * half(t), 0.012 * sin(t * 40 + i), 0])), each, 0.003, { phase: true, white: i % 9 === 4 ? 1 : 0, size: 0.75 });
      }
      for (const s of [-1, 1]) c.curve((t) => lay(add(mid(t), [s * (half(t) + 0.03), 0.01, 0])), N(c, 0.06), 0.012);
      for (const t of [0.16, 0.48, 0.8]) {
        const p = add(mid(t), [(t === 0.48 ? -1 : 1) * (half(t) + 0.2), 0, 0]), k = 1 - 0.5 * t;
        c.line(lay(p), lay(add(p, [0, 0.3 * k, 0])), N(c, 0.014), 0.006);
        c.ball(0.15 * k, N(c, 0.04), {}, lay(add(p, [0, 0.4 * k, 0])), 0.6);
      }
      c.dust(N(c, 0.03));
    },
  },
};

/** The poems that have a swarm, in the order of the book. */
export const swarmSlugs = Object.keys(forms);
export const isSwarm = (cut: string) => cut.startsWith('swarm-');
export const swarmCut = (slug: string) => `swarm-${slug}`;

/** Build a form: `n` particles, fitted into the unit sphere. Returns x, y, z, white, size, phase per point. */
export function buildForm(slug: string, n: number): Float32Array {
  const form = forms[slug];
  let seed = 67;
  for (const ch of slug) seed = (seed * 31 + ch.charCodeAt(0)) >>> 0;
  const c = new Cloud(seed, n);
  form.build(c);
  const d = c.data, count = d.length / 6;
  // centre on the middle of its extent, then scale so that all but a few stray grains are inside
  let lo: V3 = [1e9, 1e9, 1e9], hi: V3 = [-1e9, -1e9, -1e9];
  for (let i = 0; i < count; i++) for (let k = 0; k < 3; k++) { lo[k] = min(lo[k], d[i * 6 + k]); hi[k] = max(hi[k], d[i * 6 + k]); }
  const mid: V3 = [(lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2, (lo[2] + hi[2]) / 2];
  const radii = new Float32Array(count);
  for (let i = 0; i < count; i++) radii[i] = Math.hypot(d[i * 6] - mid[0], d[i * 6 + 1] - mid[1], d[i * 6 + 2] - mid[2]);
  const sorted = Float32Array.from(radii).sort();
  const k = 1 / (sorted[floor(count * 0.985)] || 1);
  const out = new Float32Array(count * 6);
  for (let i = 0; i < count; i++) {
    for (let j = 0; j < 3; j++) out[i * 6 + j] = (d[i * 6 + j] - mid[j]) * k;
    out[i * 6 + 3] = d[i * 6 + 3];
    out[i * 6 + 4] = d[i * 6 + 4];
    out[i * 6 + 5] = d[i * 6 + 5];
  }
  return out;
}
