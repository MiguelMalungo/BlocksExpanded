/* ═══════════════════════════════════════════════════════════════
   BLOCKS — grains of ink.
   Every picture is read into a few hundred thousand grains: its
   plate. Black grains are the ink, cream grains the highlights.
   A cut sets the same grains somewhere else — on lines, on rings,
   in shifted blocks, down long strings — and can give way to the
   picture as it was made. Moving on sends each grain to its place
   in the next picture.
   WebGL2, no libraries.

   Ink.create(canvas, options) → engine, or null when the browser
   cannot run it (the page then shows the plain pictures instead).
   ═══════════════════════════════════════════════════════════════ */
(function () {
'use strict';

const VS = `#version 300 es
precision highp float;
layout(location=0) in vec3 aPA;   // where the grain is
layout(location=1) in vec2 aKA;   // x: present 0-1, y: ink 0 … cream 1
layout(location=2) in vec3 aPB;   // where it is going
layout(location=3) in vec2 aKB;
layout(location=4) in vec4 aR;    // four random numbers, fixed per grain
uniform float uM;     // progress of the move, 0 → 1
uniform float uCalm;  // 1 = no flight, grains simply fade across
uniform float uT;
uniform vec2 uRot;    // turn of the whole picture: yaw, pitch
uniform vec4 uRect;   // centre and half-size of the picture, clip space
uniform float uPt;    // grain size in device pixels
uniform vec4 uPtr;    // pointer x, y in picture space, strength, radius
uniform float uPass;  // 0 draws ink, 1 draws cream
uniform vec4 uBleed;  // how far ink at each edge is drawn out: left, right, bottom, top
uniform vec4 uFade;   // 1 where an edge of the picture falls inside the page
out vec3 tfPos;
out vec2 tfK;
out float vA;
void main(){
  /* a wave crosses the picture; every grain leaves a little later than its neighbour */
  float delay = (clamp(.5 + .5*(aPA.x*.6 - aPA.y*.4), 0., 1.)*.66 + aR.x*.34)*.60;
  float t = clamp((uM - delay)/.40, 0., 1.);
  float e = t*t*t*(t*(t*6. - 15.) + 10.);
  vec3 p = mix(aPA, aPB, e);
  vec2 k = mix(aKA, aKB, e);
  float arc = sin(e*3.14159265)*(1. - uCalm);
  vec2 d = aPB.xy - aPA.xy;
  float far = min(1., length(d)*2.2 + .15);
  p.xy += vec2(-d.y, d.x)*arc*(aR.y - .5)*.34;
  p.xy += arc*far*.030*vec2(sin(aR.z*6.283 + uT*.9), cos(aR.w*6.283 + uT*.8));
  p.z += arc*far*(.05 + .34*aR.y*aR.y);
  tfPos = p; tfK = k;

  /* ink in the outer strip of the picture is drawn out past the edge of the
     page, so strings and branches run off the sheet instead of stopping where
     the picture stops; an edge that falls inside the page thins out instead */
  vec2 into = max(abs(p.xy) - .94, 0.);
  vec2 reach = vec2(p.x < 0. ? uBleed.x : uBleed.y, p.y < 0. ? uBleed.z : uBleed.w);
  vec2 thin = vec2(p.x < 0. ? uFade.x : uFade.y, p.y < 0. ? uFade.z : uFade.w);
  float gone = max(thin.x*smoothstep(.76, 1., abs(p.x)), thin.y*smoothstep(.76, 1., abs(p.y)));
  p.xy += sign(p.xy)*into*reach*(1. - k.y);
  k.x *= step(gone, aR.z*.999 + .001);

  /* at rest the grains breathe */
  p.xy += .0011*vec2(sin(uT*1.3 + aR.z*40.), cos(uT*1.1 + aR.w*40.));
  /* the pointer parts them */
  vec2 dp = p.xy - uPtr.xy;
  float dl = length(dp);
  float f = smoothstep(uPtr.w, 0., dl)*uPtr.z;
  p.xy += dp/(dl + 1e-4)*f*uPtr.w*(.35 + .5*aR.x);
  p.z += f*.12*aR.y;

  float cy = cos(uRot.x), sy = sin(uRot.x), cx = cos(uRot.y), sx = sin(uRot.y);
  vec3 q = vec3(p.x*cy + p.z*sy, p.y, -p.x*sy + p.z*cy);
  q = vec3(q.x, q.y*cx - q.z*sx, q.y*sx + q.z*cx);
  float persp = 3.6/(3.6 - q.z);
  float share = uPass < .5 ? 1. - k.y : k.y;
  float size = uPt*persp*(.82 + .42*aR.w)*(1. + arc*.5)*sqrt(share);
  vA = k.x;
  gl_PointSize = size;
  gl_Position = (k.x*share < .02) ? vec4(2., 2., 2., 1.) : vec4(uRect.xy + q.xy*persp*uRect.zw, 0., 1.);
}`;

const FS = `#version 300 es
precision mediump float;
in float vA;
uniform vec3 uCol;
out vec4 o;
void main(){
  vec2 c = gl_PointCoord - .5;
  float r = dot(c, c);
  if(r > .25) discard;
  float a = vA*smoothstep(.25, .17, r);
  o = vec4(uCol*a, a);
}`;

/* the order in which a Hilbert curve visits a G×G grid: walking the
   picture this way keeps neighbouring grains neighbours, so a portrait
   pours into the next one instead of scattering */
const hilbertCache = {};
function hilbert(G) {
  if (hilbertCache[G]) return hilbertCache[G];
  const n = G*G, out = new Uint32Array(n);
  for (let d = 0; d < n; d++) {
    let t = d, x = 0, y = 0;
    for (let s = 1; s < G; s *= 2) {
      const rx = 1 & (t >> 1), ry = 1 & (t ^ rx);
      if (ry === 0) {
        if (rx === 1) { x = s - 1 - x; y = s - 1 - y; }
        const q = x; x = y; y = q;
      }
      x += s*rx; y += s*ry; t >>= 2;
    }
    out[d] = y*G + x;
  }
  return (hilbertCache[G] = out);
}

function boxBlur(src, w, h, r) {
  const tmp = new Float32Array(w*h), out = new Float32Array(w*h), n = 2*r + 1;
  for (let y = 0; y < h; y++) {
    let s = 0;
    for (let x = -r; x <= r; x++) s += src[y*w + Math.min(w - 1, Math.max(0, x))];
    for (let x = 0; x < w; x++) {
      tmp[y*w + x] = s/n;
      s += src[y*w + Math.min(w - 1, x + r + 1)] - src[y*w + Math.max(0, x - r)];
    }
  }
  for (let x = 0; x < w; x++) {
    let s = 0;
    for (let y = -r; y <= r; y++) s += tmp[Math.min(h - 1, Math.max(0, y))*w + x];
    for (let y = 0; y < h; y++) {
      out[y*w + x] = s/n;
      s += tmp[Math.min(h - 1, y + r + 1)*w + x] - tmp[Math.max(0, y - r)*w + x];
    }
  }
  return out;
}

function create(canvas, opts) {
  opts = opts || {};
  const gl = canvas.getContext('webgl2', {
    alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false,
    powerPreference: 'high-performance',
  });
  if (!gl) return null;

  const small = !!opts.small;
  const G = small ? 512 : 1024;
  const N = opts.count || (small ? 130000 : 400000);
  const STRIDE = 5;

  function shader(type, src) {
    const s = gl.createShader(type);
    gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
    return s;
  }
  let prog;
  const U = {};
  try {
    prog = gl.createProgram();
    gl.attachShader(prog, shader(gl.VERTEX_SHADER, VS));
    gl.attachShader(prog, shader(gl.FRAGMENT_SHADER, FS));
    gl.transformFeedbackVaryings(prog, ['tfPos', 'tfK'], gl.INTERLEAVED_ATTRIBS);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
    ['uM', 'uCalm', 'uT', 'uRot', 'uRect', 'uPt', 'uPtr', 'uPass', 'uCol', 'uBleed', 'uFade'].forEach(n => { U[n] = gl.getUniformLocation(prog, n); });
  } catch (err) { console.error(err); return null; }

  /* three stores of grains: where they are, where they go, and a spare
     to freeze a move that is interrupted half way */
  function store(data) {
    const b = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, b);
    gl.bufferData(gl.ARRAY_BUFFER, data || N*STRIDE*4, gl.DYNAMIC_COPY);
    return b;
  }
  const rand = new Float32Array(N*4);
  { let s = 20260501; for (let i = 0; i < rand.length; i++) { s = Math.imul(s ^ (s >>> 15), 2246822519) + 0x9E3779B9 | 0; rand[i] = ((s ^ (s >>> 13)) >>> 0)/4294967296; } }
  const bRand = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, bRand);
  gl.bufferData(gl.ARRAY_BUFFER, rand, gl.STATIC_DRAW);

  /* before the first portrait: dust hanging in front of the page */
  const dust = new Float32Array(N*STRIDE);
  for (let i = 0; i < N; i++) {
    const a = rand[i*4]*6.2832, r = .25 + 1.5*Math.sqrt(rand[i*4 + 1]);
    dust[i*5] = Math.cos(a)*r; dust[i*5 + 1] = Math.sin(a)*r*.9;
    dust[i*5 + 2] = -.4 + 1.3*rand[i*4 + 2]; dust[i*5 + 3] = 0; dust[i*5 + 4] = 0;
  }
  let A = store(dust), B = store(dust), C = store();
  const tf = gl.createTransformFeedback();
  const vaos = new Map();
  function vao(a, b) {
    let m = vaos.get(a);
    if (!m) { m = new Map(); vaos.set(a, m); }
    let v = m.get(b);
    if (v) return v;
    v = gl.createVertexArray();
    gl.bindVertexArray(v);
    gl.bindBuffer(gl.ARRAY_BUFFER, a);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 20, 0);
    gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 20, 12);
    gl.bindBuffer(gl.ARRAY_BUFFER, b);
    gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 3, gl.FLOAT, false, 20, 0);
    gl.enableVertexAttribArray(3); gl.vertexAttribPointer(3, 2, gl.FLOAT, false, 20, 12);
    gl.bindBuffer(gl.ARRAY_BUFFER, bRand);
    gl.enableVertexAttribArray(4); gl.vertexAttribPointer(4, 4, gl.FLOAT, false, 16, 0);
    gl.bindVertexArray(null);
    gl.bindBuffer(gl.ARRAY_BUFFER, null);
    m.set(b, v);
    return v;
  }

  /* ── a picture becomes grains ───────────────────────────── */
  const work = document.createElement('canvas');
  work.width = work.height = G;
  const wctx = work.getContext('2d', { willReadFrequently: true });
  const cache = new Map();
  const seeded = seed => { let s = seed | 0; return () => { s = Math.imul(s ^ (s >>> 15), 2246822519) + 0x9E3779B9 | 0; return ((s ^ (s >>> 13)) >>> 0)/4294967296; }; };

  /* the plate: every grain of a picture in its true place */
  function plateFrom(px, mayMirror) {
    /* the paper colour is read from the rim of the picture: of a ring of small
       patches the reddest is bare paper, since ink and white are both less red */
    let br = 0, bb = 0, best = -1;
    const c = Math.max(4, Math.round(G*.012)), spots = [0, .25, .5, .75, 1];
    for (const fy of spots) for (const fx of spots) {
      if (fx > 0 && fx < 1 && fy > 0 && fy < 1) continue;
      const x0 = Math.round(fx*(G - c)), y0 = Math.round(fy*(G - c));
      let r = 0, b = 0;
      for (let y = y0; y < y0 + c; y++) for (let x = x0; x < x0 + c; x++) { r += px[(y*G + x)*4]; b += px[(y*G + x)*4 + 2]; }
      r /= c*c; b /= c*c;
      if (r - b > best) { best = r - b; br = r; bb = b; }
    }
    const n = G*G, ink = new Float32Array(n), acc = new Float32Array(n);
    const q = 8, Q = G/q, fig = new Float32Array(Q*Q), wht = new Float32Array(Q*Q);
    let sum = 0, left = 0, right = 0;
    const band = Math.round(G*.03);
    for (let y = 0; y < G; y++) {
      const row = (y/q | 0)*Q;
      for (let x = 0; x < G; x++) {
        const i = y*G + x;
        let k = ((br - px[i*4])/(br - 24) - .12)/.88;
        k = k < 0 ? 0 : k > 1 ? 1 : k;
        let a = (px[i*4 + 2] - bb - 46)/150;
        a = a < 0 ? 0 : a > 1 ? 1 : a;
        ink[i] = k; acc[i] = a; sum += k + a;
        if (x < band) left += k; else if (x >= G - band) right += k;
        const f = k + a;
        fig[row + (x/q | 0)] += (f > 1 ? 1 : f)/(q*q);
        wht[row + (x/q | 0)] += a/(q*q);
      }
    }
    /* a low relief: the mass of the figure swells toward you, thin lines
       and dust stay on the page, and a flat white disc sits behind */
    const near = boxBlur(boxBlur(fig, Q, Q, 2), Q, Q, 2);
    const wide = boxBlur(boxBlur(fig, Q, Q, 7), Q, Q, 7);
    const disc = boxBlur(boxBlur(wht, Q, Q, 3), Q, Q, 3);

    /* a picture whose ink leans on its left edge (a cliff, a wall) is turned
       round when that edge would fall in the middle of the page, so the mass
       meets the edge of the page instead of stopping in mid-air */
    const flip = !!mayMirror && left > .008*n && left > 2*right;

    /* where the sun is, where the weight of the figure is, and where the face is */
    let da = 0, dx = 0, dy = 0, ma = 0, mx = 0, my = 0;
    for (let by = 0; by < Q; by++) for (let bx = 0; bx < Q; bx++) {
      const b = by*Q + bx, w = wide[b]*wide[b];
      if (disc[b] > .6) { da++; dx += bx; dy += by; }
      ma += w; mx += w*bx; my += w*by;
    }
    const toX = v => ((v + .5)/Q*2 - 1)*(flip ? -1 : 1), toY = v => 1 - (v + .5)/Q*2;
    const sun = da*q*q > .004*n ? { x: toX(dx/da), y: toY(dy/da), r: Math.sqrt(da*q*q/Math.PI)/G*2 } : null;
    const centre = ma ? { x: toX(mx/ma), y: toY(my/ma) } : { x: 0, y: 0 };
    const focus = sun ? { x: sun.x, y: sun.y > .45 ? .30 : sun.y } : centre;

    const scale = Math.min(1, N*.985/sum);
    const H = hilbert(G);
    const live = new Float32Array(N*4);
    let m = 0;
    const rnd = seeded(987654321);
    for (let d = 0; d < n && m < N; d++) {
      const i = H[d], w = ink[i] + acc[i];
      if (w <= 0) continue;
      if (rnd() >= w*scale) continue;
      const x = i % G, y = (i/G) | 0;
      const cream = rnd() < acc[i]/w ? 1 : 0;
      const fx = Math.min(Q - 1.001, Math.max(0, x/q - .5)), fy = Math.min(Q - 1.001, Math.max(0, y/q - .5));
      const x0 = fx | 0, y0 = fy | 0, ax = fx - x0, ay = fy - y0, q0 = y0*Q + x0;
      const tap = map => (map[q0]*(1 - ax) + map[q0 + 1]*ax)*(1 - ay) + (map[q0 + Q]*(1 - ax) + map[q0 + Q + 1]*ax)*ay;
      const flat = Math.min(1, Math.max(0, (tap(disc) - .55)/.4));
      let z = .20*Math.pow(tap(wide), 1.15)*(.55 + .45*tap(near))*(1 - flat*flat) - .06*flat*flat;
      if (cream) z += .010;
      const px0 = (x + .2 + .6*rnd())/G*2 - 1;
      live[m*4] = flip ? -px0 : px0;
      live[m*4 + 1] = 1 - (y + .2 + .6*rnd())/G*2;
      live[m*4 + 2] = z + (rnd() - .5)*.006;
      live[m*4 + 3] = cream;
      m++;
    }
    return { live, m, sun, centre, focus };
  }

  function load(src) {
    const mayMirror = S.mirror, key = src + (mayMirror ? '|turned' : '');
    if (cache.has(key)) { const hit = cache.get(key); cache.delete(key); cache.set(key, hit); return hit; }
    /* keep only the last few plates; the others are read again when needed */
    while (cache.size >= 7) cache.delete(cache.keys().next().value);
    const p = new Promise((resolve, reject) => {
      const img = new Image();
      img.decoding = 'async';
      img.onload = () => {
        const run = () => {
          try {
            wctx.clearRect(0, 0, G, G);
            wctx.drawImage(img, 0, 0, G, G);
            resolve(plateFrom(wctx.getImageData(0, 0, G, G).data, mayMirror));
          } catch (err) { reject(err); }
        };
        (window.requestIdleCallback || (f => setTimeout(f, 0)))(run, { timeout: 400 });
      };
      img.onerror = () => reject(new Error('could not load ' + src));
      img.src = src;
    });
    cache.set(key, p);
    p.catch(() => cache.delete(key));
    return p;
  }
  /* a word set in the display face, as a plate of its own */
  function textPlate(text, family) {
    const face = '"' + (family || 'Sofia Sans Extra Condensed') + '", "Arial Narrow", sans-serif';
    wctx.fillStyle = 'rgb(226,71,28)'; wctx.fillRect(0, 0, G, G);
    wctx.fillStyle = 'rgb(18,10,7)'; wctx.textAlign = 'center'; wctx.textBaseline = 'alphabetic';
    let size = G*.5;
    wctx.font = '400 ' + size + 'px ' + face;
    size = Math.min(G*.9, size*G*.92/Math.max(1, wctx.measureText(text).width));
    wctx.font = '400 ' + size + 'px ' + face;
    wctx.fillText(text, G/2, G/2 + size*.355);
    return plateFrom(wctx.getImageData(0, 0, G, G).data, false);
  }

  /* ── the cuts ───────────────────────────────────────────────
     A cut takes the grains of a plate and sets them somewhere else:
     onto lines, onto rings, into shifted blocks, down long strings.
     Nothing is added and nothing is lost — it is the same ink. */
  const CUTS = ['plain', 'strata', 'rain', 'rings', 'blocks', 'strings', 'wind', 'fall', 'void', 'echo', 'stars'];
  function arrange(plate, cut, seed) {
    const out = new Float32Array(N*STRIDE), live = plate.live, m = plate.m;
    const R = seeded((seed | 0)*40503 + 977), P = S.page;
    const fx = plate.focus.x, fy = plate.focus.y;
    const rx = plate.sun ? plate.sun.x : fx, ry = plate.sun ? plate.sun.y : fy;
    const wob = R()*6.2832;
    let step = .03, cols = 1, rows = 1, cells = null, edges = null, shift = null;
    if (cut === 'strata' || cut === 'rain') step = .030 + R()*.012;
    else if (cut === 'rings') step = .034 + R()*.012;
    else if (cut === 'blocks') {
      cols = 4 + (R()*2 | 0); rows = 4 + (R()*3 | 0); cells = [];
      for (let i = 0; i < cols*rows; i++) {
        const far = R() < .2, along = R() < .5, amt = far ? (.10 + R()*.12)*(R() < .5 ? -1 : 1) : (R() - .5)*.05, k = R();
        cells.push({ dx: along ? amt : (R() - .5)*.04, dy: along ? (R() - .5)*.04 : amt, kind: k < .46 ? 0 : k < .64 ? 1 : k < .78 ? 2 : k < .88 ? 3 : 4 });
      }
    } else if (cut === 'strings') {
      edges = [-1.001]; shift = [];
      let x = -1, sgn = R() < .5 ? 1 : -1;
      while (x < 1) {
        x = Math.min(1.001, x + .05 + R()*.17); edges.push(x);
        shift.push(R() < .3 ? 0 : sgn*(.05 + R()*.19)); sgn = -sgn;
      }
    }
    let last = -1;
    for (let j = 0; j < N; j++) {
      const k = m ? Math.min(m - 1, Math.floor(j*m/N)) : 0, o = j*STRIDE, s = k*4;
      let x = live[s], y = live[s + 1], z = live[s + 2], c = live[s + 3], on = (m && k !== last) ? 1 : 0;
      last = k;
      const u1 = rand[s], u2 = rand[s + 1], u3 = rand[s + 2];
      if (cut === 'strata') {                         // the figure ruled into lines that rise over its weight
        const l = Math.round(y/step)*step; y = l + (y - l)*.32 + z*.42;
      } else if (cut === 'rain') {                    // ruled downward, with threads that fall to the foot of the page
        const l = Math.round(x/step)*step; x = l + (x - l)*.32;
        if (u1 < .07) { y -= u2*u2*(1.2 + y - P.b); z *= .3; }
      } else if (cut === 'rings') {                   // rings spreading from the sun
        const dx = x - rx, dy = y - ry, r = Math.hypot(dx, dy) + 1e-6, l = Math.round(r/step)*step, r2 = l + (r - l)*.32;
        x = rx + dx/r*r2; y = ry + dy/r*r2;
      } else if (cut === 'blocks') {                  // cut into blocks, each one set a little differently
        const ci = Math.min(cols - 1, Math.max(0, ((x + 1)*.5*cols) | 0)), ri = Math.min(rows - 1, Math.max(0, ((y + 1)*.5*rows) | 0)), cell = cells[ri*cols + ci];
        const bx = (ci + .5)/cols*2 - 1, by = (ri + .5)/rows*2 - 1;
        let lx = (x - bx)*.88, ly = (y - by)*.88;
        if (cell.kind === 1) { const l = Math.round(ly/.03)*.03; ly = l + (ly - l)*.3; }
        else if (cell.kind === 2) { const l = Math.round(lx/.03)*.03; lx = l + (lx - l)*.3; }
        else if (cell.kind === 3) c = 1 - c;
        else if (cell.kind === 4 && u3 > .3) on = 0;
        x = bx + lx + cell.dx; y = by + ly + cell.dy; z *= .6;
      } else if (cut === 'strings') {                 // ribbons slipped up and down, hung on strings that leave the page
        let b = 0;
        while (b < shift.length - 1 && x > edges[b + 1]) b++;
        if (u1 < .075) { x = edges[b] + (u2 - .5)*.003; y = P.b - .15 + u3*(P.t - P.b + .3); z = 0; c = 0; }
        else y += shift[b];
      } else if (cut === 'wind') {                    // one side carried off across the page
        const edge = -.15 + .22*Math.sin(y*3.1 + wob), t = Math.min(1, Math.max(0, (x - edge)/.9)), a = t*t*u1*u1*(1.4 + P.r);
        x += a; y += a*(u2 - .5)*.16 + .03*a*Math.sin(x*5 + wob); z += a*.08;
      } else if (cut === 'fall') {                    // the lower part let go
        const edge = .12 + .2*Math.sin(x*3.3 + wob), t = Math.min(1, Math.max(0, (edge - y)/.9)), a = t*t*u1*u1*(1.4 - P.b);
        y -= a; x += a*(u2 - .5)*.07; z += a*.05;
      } else if (cut === 'void') {                    // the face gathered into a ring around nothing
        const dx = x - fx, dy = y - fy, r = Math.hypot(dx, dy), Rv = .29;
        if (r < Rv) { const r2 = Rv + (u1 - .35)*.032, d = r > 1e-4 ? r : 1e-4; x = fx + dx/d*r2; y = fy + dy/d*r2; z = .16; }
      } else if (cut === 'echo') {                    // the same figure three times over
        const g = k & 3;
        if (g === 0) { x = x*.9 - .34; y *= .9; z *= .5; } else if (g === 1) { x = x*.9 + .34; y *= .9; z *= .5; }
      } else if (cut === 'stars') {                   // most of the ink let out into the sky
        if (u1 > .17) {
          const a = u2*6.2832, rr = Math.sqrt(u3)*2.4;
          x = fx + Math.cos(a)*rr*1.2; y = fy + Math.sin(a)*rr; z = (rand[s + 3] - .5)*.6;
          if (rand[s + 3] > .15) on = 0;
        }
      }
      out[o] = x; out[o + 1] = y; out[o + 2] = z; out[o + 3] = on; out[o + 4] = c;
    }
    return out;
  }

  /* ── state ──────────────────────────────────────────────── */
  const S = {
    t: 0, m: 1, moving: false, t0: 0, dur: 2.8, calm: 0,
    rect: [0, 0, 1, 1], pt: 2, tilt: 1, bleed: [0, 0, 0, 0], fade: [0, 0, 0, 0],
    page: { l: -1, r: 1, b: -1, t: 1 }, glide: null,
    ptr: [9, 9], ptrS: [9, 9], ptrK: 0, ptrGoal: 0, lean: [0, 0], leanS: [0, 0],
    ink: [0.078, 0.043, 0.031], cream: [0.965, 0.894, 0.827],
    token: 0, cur: null, mirror: false,
  };
  let cw = 0, ch = 0, dpr = 1;

  function uniforms(m) {
    gl.uniform1f(U.uM, m);
    gl.uniform1f(U.uCalm, S.calm);
    gl.uniform1f(U.uT, S.t);
  }
  /* freeze the grains exactly where the running move has taken them */
  function freeze() {
    gl.useProgram(prog);
    uniforms(S.m);
    gl.bindVertexArray(vao(A, B));
    gl.bindBuffer(gl.ARRAY_BUFFER, null);
    gl.enable(gl.RASTERIZER_DISCARD);
    gl.bindTransformFeedback(gl.TRANSFORM_FEEDBACK, tf);
    gl.bindBufferBase(gl.TRANSFORM_FEEDBACK_BUFFER, 0, C);
    gl.beginTransformFeedback(gl.POINTS);
    gl.drawArrays(gl.POINTS, 0, N);
    gl.endTransformFeedback();
    gl.bindBufferBase(gl.TRANSFORM_FEEDBACK_BUFFER, 0, null);
    gl.bindTransformFeedback(gl.TRANSFORM_FEEDBACK, null);
    gl.disable(gl.RASTERIZER_DISCARD);
    gl.bindVertexArray(null);
    const x = A; A = C; C = x;
  }
  function moveTo(data, dur) {
    if (S.moving && S.m < 1) freeze();
    else { const x = A; A = B; B = x; }
    gl.bindBuffer(gl.ARRAY_BUFFER, B);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, data);
    gl.bindBuffer(gl.ARRAY_BUFFER, null);
    S.m = 0; S.moving = true; S.t0 = -1; S.dur = dur;        // the clock starts with the first frame that is actually drawn
  }
  /* show a picture in a given cut; resolves with its number of grains once it starts to form */
  function show(src, o) {
    o = o || {};
    const token = ++S.token;
    return load(src).then(plate => {
      if (token !== S.token) return null;
      const cut = CUTS.indexOf(o.cut) > 0 ? o.cut : 'plain';
      S.cur = { src, plate, cut, seed: o.seed || 1, whole: cut === 'plain' };
      moveTo(arrange(plate, cut, S.cur.seed), o.dur || 2.8);
      return plate.m;
    });
  }
  function showText(text, o) {
    o = o || {};
    ++S.token;
    const plate = textPlate(text, o.family);
    S.cur = { src: null, plate, cut: 'plain', seed: 1, whole: true };
    moveTo(arrange(plate, 'plain', 1), o.dur || 2.4);
    return plate.m;
  }
  /* the cut gives way to the picture as it was made, or comes back */
  function reveal(on, dur) {
    const c = S.cur;
    on = !!on;
    if (!c || c.cut === 'plain' || c.whole === on) return false;
    c.whole = on;
    moveTo(arrange(c.plate, on ? 'plain' : c.cut, c.seed), dur || 1.2);
    return true;
  }

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(2, Math.round(canvas.clientWidth*dpr)), h = Math.max(2, Math.round(canvas.clientHeight*dpr));
    if (w !== cw || h !== ch) { cw = canvas.width = w; ch = canvas.height = h; }
  }
  /* where the square picture sits, in CSS pixels of the canvas; with a
     duration it glides there instead of jumping */
  function place(x, y, size, dur) {
    const w = canvas.clientWidth || 1, h = canvas.clientHeight || 1;
    const rect = [(x + size/2)/w*2 - 1, 1 - (y + size/2)/h*2, size/w, size/h];
    const pt = Math.max(1.3, size*Math.min(window.devicePixelRatio || 1, 2)/G*1.58);
    if (dur && S.box) S.glide = { from: S.rect.slice(), to: rect, ptFrom: S.pt, ptTo: pt, t0: -1, dur };
    else { S.rect = rect; S.pt = pt; S.glide = null; }
    S.box = [x, y, size];
    /* the edges of the page, in the units of the picture */
    S.page = { l: -1 - 2*x/size, r: 1 + 2*(w - x - size)/size, b: -1 - 2*(h - y - size)/size, t: 1 + 2*y/size };
    /* distance from each edge of the picture to the edge of the page */
    const gaps = [x, w - (x + size), h - (y + size), y].map(g => Math.max(0, g)/size*2);
    S.bleed = gaps.map(g => g <= .5 ? (g + .09)/.06 : 0);
    S.fade = gaps.map(g => g <= .5 ? 0 : 1);
    const mirror = S.fade[0] === 1;
    if (mirror !== S.mirror) {
      S.mirror = mirror;
      const c = S.cur;
      if (c && c.src) show(c.src, { cut: c.whole ? 'plain' : c.cut, seed: c.seed, dur: 1.6 });
    }
  }
  function pointer(x, y, on) {
    if (!S.box) return;
    const [bx, by, bs] = S.box;
    S.ptr[0] = (x - bx)/bs*2 - 1; S.ptr[1] = 1 - (y - by)/bs*2;
    S.ptrGoal = on ? 1 : 0;
    const w = canvas.clientWidth || 1, h = canvas.clientHeight || 1;
    S.lean[0] = on ? (x/w*2 - 1) : 0; S.lean[1] = on ? (y/h*2 - 1) : 0;
  }

  function frame(now) {
    const t = now/1000, dt = Math.min(.1, Math.max(0, t - S.t));
    S.t = t;
    resize();
    if (S.moving) {
      if (S.t0 < 0) S.t0 = t;
      S.m = Math.min(1, (t - S.t0)/S.dur);
      if (S.m >= 1) S.moving = false;
    }
    if (S.glide) {
      const g = S.glide;
      if (g.t0 < 0) g.t0 = t;
      const k = Math.min(1, (t - g.t0)/g.dur), e = k < .5 ? 4*k*k*k : 1 - Math.pow(-2*k + 2, 3)/2;
      for (let i = 0; i < 4; i++) S.rect[i] = g.from[i] + (g.to[i] - g.from[i])*e;
      S.pt = g.ptFrom + (g.ptTo - g.ptFrom)*e;
      if (k >= 1) S.glide = null;
    }
    const k = Math.min(1, dt*6);
    if (S.ptrS[0] > 8) { S.ptrS[0] = S.ptr[0]; S.ptrS[1] = S.ptr[1]; }
    S.ptrS[0] += (S.ptr[0] - S.ptrS[0])*k; S.ptrS[1] += (S.ptr[1] - S.ptrS[1])*k;
    S.ptrK += (S.ptrGoal - S.ptrK)*Math.min(1, dt*4);
    S.leanS[0] += (S.lean[0] - S.leanS[0])*Math.min(1, dt*2.2);
    S.leanS[1] += (S.lean[1] - S.leanS[1])*Math.min(1, dt*2.2);

    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, cw, ch);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.useProgram(prog);
    uniforms(S.m);
    gl.uniform2f(U.uRot, S.tilt*(S.leanS[0]*.22 + .04*Math.sin(t*.23)), S.tilt*(S.leanS[1]*.09 + .015*Math.sin(t*.17 + 1.)));
    gl.uniform4fv(U.uBleed, S.bleed);
    gl.uniform4fv(U.uFade, S.fade);
    gl.uniform4fv(U.uRect, S.rect);
    gl.uniform1f(U.uPt, S.pt);
    gl.uniform4f(U.uPtr, S.ptrS[0], S.ptrS[1], S.ptrK, .15);
    gl.bindVertexArray(vao(A, B));
    gl.uniform1f(U.uPass, 0); gl.uniform3fv(U.uCol, S.ink);
    gl.drawArrays(gl.POINTS, 0, N);
    gl.uniform1f(U.uPass, 1); gl.uniform3fv(U.uCol, S.cream);
    gl.drawArrays(gl.POINTS, 0, N);
    gl.bindVertexArray(null);
  }
  let raf = 0;
  function loop(now) { frame(now); raf = requestAnimationFrame(loop); }
  function start() { if (!raf) raf = requestAnimationFrame(loop); }
  function stop() { cancelAnimationFrame(raf); raf = 0; }
  document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); else start(); });

  return { count: N, cuts: CUTS, state: S, load, show, showText, reveal, place, pointer, start, stop, frame, resize };
}

window.Ink = { create };
})();
