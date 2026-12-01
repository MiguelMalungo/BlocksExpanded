// A swarm on the stage: one of the coded forms (forms.ts) as living ink above the page.
// It turns, wanders and breathes; the block presses it flat (uFlat 1), and flat it is exactly
// the print in public/cuts/swarm-<slug>-*.webp, grain for grain.
import * as THREE from 'three';
import { buildForm, forms, type Motion } from './forms';

// keep in step with tools/build-swarms.mjs
export const RADIUS = 0.31; // the swarm's radius, as a fraction of its picture's width
const DOT = 0.0075; // a grain's diameter, as a fraction of that radius

const VERT = /* glsl */ `
  uniform float uTime, uSpin, uFlat, uRadius, uDot, uDpr, uEyeZ, uShadow;
  uniform float uJit, uPulse, uFall, uFlow;
  uniform vec3 uCentre;
  uniform vec2 uLight;
  attribute vec3 aInk;   // white, size, phase along its line
  attribute vec4 aSeed;
  varying float vWhite;
  void main() {
    vec3 p = position;
    float live = 1.0 - uFlat;
    // rain falls through the form and comes back at the top
    float fallen = mod(p.y + 1.0 - uTime * uFall * (0.6 + 0.8 * aSeed.x), 2.0) - 1.0;
    p.y = mix(p.y, fallen, step(0.0001, uFall) * live);
    // the form breathes, and every grain wanders a little from its place
    p *= 1.0 + uPulse * live * sin(uTime * 1.4 + length(p) * 5.0);
    p += uJit * live * vec3(
      sin(uTime * (0.5 + aSeed.x) + aSeed.y * 6.283),
      sin(uTime * (0.4 + aSeed.z) + aSeed.w * 6.283),
      cos(uTime * (0.6 + aSeed.y) + aSeed.x * 6.283));
    // it turns about the vertical
    float c = cos(uSpin), s = sin(uSpin);
    p = vec3(p.x * c + p.z * s, p.y, -p.x * s + p.z * c);
    // pressed, it lies in the page; let go, it stands above it
    float lift = (p.z + 1.15) * 0.62 * live;
    vec3 world = uCentre + vec3(p.xy, lift) * uRadius;
    float size = aInk.y * uDot * uRadius * (1.0 + 0.3 * p.z);
    // a wave of weight runs along every line
    float wave = 0.5 + 0.5 * sin(6.283 * (aInk.z * 3.0 - uTime * uFlow));
    size *= mix(1.0, 0.55 + 0.95 * wave, step(0.0001, uFlow) * live);
    if (uShadow > 0.5) { world.xy += uLight * world.z; world.z = 0.4; size *= 2.3; }
    vec4 mv = modelViewMatrix * vec4(world, 1.0);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = max(1.0, size * uDpr * uEyeZ / max(1.0, -mv.z));
    vWhite = aInk.x;
  }`;
const FRAG = /* glsl */ `
  uniform float uShadow, uAlpha;
  varying float vWhite;
  void main() {
    float d = length(gl_PointCoord - 0.5);
    float a = smoothstep(0.5, 0.34, d);
    if (a < 0.02) discard;
    vec3 ink = mix(vec3(0.04, 0.035, 0.03), vec3(0.985, 0.97, 0.94), vWhite);
    if (uShadow > 0.5) { ink = vec3(0.1, 0.02, 0.0); a *= 0.13 * (1.0 - vWhite * 0.4); }
    gl_FragColor = vec4(ink, a * uAlpha);
  }`;

export class Swarm {
  group = new THREE.Group();
  slug: string | null = null;
  motion: Motion = {};
  uniforms = {
    uTime: { value: 0 }, uSpin: { value: 0 }, uFlat: { value: 1 }, uRadius: { value: 100 }, uDot: { value: DOT },
    uDpr: { value: 1 }, uEyeZ: { value: 2000 }, uShadow: { value: 0 }, uAlpha: { value: 1 },
    uJit: { value: 0 }, uPulse: { value: 0 }, uFall: { value: 0 }, uFlow: { value: 0 },
    uCentre: { value: new THREE.Vector3() }, uLight: { value: new THREE.Vector2() },
  };
  private points: THREE.Points;
  private shadow: THREE.Points;
  private made = new Map<string, THREE.BufferGeometry>();
  private count: number;

  constructor(count: number) {
    this.count = count;
    const material = (shadow: boolean) => {
      const m = new THREE.ShaderMaterial({
        vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: false,
        uniforms: { ...this.uniforms, uShadow: { value: shadow ? 1 : 0 } },
      });
      return m;
    };
    const empty = new THREE.BufferGeometry();
    this.shadow = new THREE.Points(empty, material(true));
    this.points = new THREE.Points(empty, material(false));
    this.shadow.renderOrder = 1;
    this.points.renderOrder = 2;
    this.shadow.frustumCulled = this.points.frustumCulled = false;
    this.group.add(this.shadow, this.points);
    this.group.visible = false;
  }

  private geometry(slug: string) {
    let g = this.made.get(slug);
    if (!g) {
      const data = buildForm(slug, this.count), n = data.length / 6;
      const pos = new Float32Array(n * 3), ink = new Float32Array(n * 3), seed = new Float32Array(n * 4);
      let s = 1234567;
      const rnd = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
      for (let i = 0; i < n; i++) {
        pos.set([data[i * 6], data[i * 6 + 1], data[i * 6 + 2]], i * 3);
        ink.set([data[i * 6 + 3], data[i * 6 + 4], data[i * 6 + 5]], i * 3);
        seed.set([rnd(), rnd(), rnd(), rnd()], i * 4);
      }
      g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      g.setAttribute('aInk', new THREE.BufferAttribute(ink, 3));
      g.setAttribute('aSeed', new THREE.BufferAttribute(seed, 4));
      this.made.set(slug, g);
      if (this.made.size > 5) { // let the oldest go
        const [first] = this.made.keys();
        this.made.get(first)?.dispose();
        this.made.delete(first);
      }
    }
    return g;
  }

  /** Show the swarm of this poem, or none. */
  set(slug: string | null) {
    this.slug = slug && forms[slug] ? slug : null;
    this.group.visible = !!this.slug;
    if (!this.slug) return;
    const g = this.geometry(this.slug);
    this.points.geometry = g;
    this.shadow.geometry = g;
    this.motion = forms[this.slug].motion;
    const u = this.uniforms, m = this.motion;
    u.uJit.value = m.jit ?? 0.006;
    u.uPulse.value = m.pulse ?? 0;
    u.uFall.value = m.fall ?? 0;
    u.uFlow.value = m.flow ?? 0;
  }

  /** `flat` 1: pressed into the page. `time` in seconds. */
  frame(time: number, flat: number) {
    if (!this.slug) return;
    const u = this.uniforms, m = this.motion;
    u.uTime.value = time;
    u.uFlat.value = flat;
    const turn = m.spin ? ((time * m.spin + Math.PI) % (Math.PI * 2)) - Math.PI : (m.sway ?? 0.4) * Math.sin(time * 0.42);
    u.uSpin.value = turn * (1 - flat) * (1 - flat); // pressed, it faces the reader, as in its print
  }
}
