// The stage: one transparent canvas laid over the page, and the block standing on it.
//
// The page plane (z = 0) maps exactly onto the viewport, pixel for pixel, whatever the eye
// does: the camera is an off-axis frustum whose near rectangle is the screen. So the block can
// be placed from DOM rectangles, its shadow falls on the real text, and moving the eye (the
// pointer) shows the faces of a block that itself stands still.
//
// Units are CSS pixels. x right, y up, z toward the eye. Origin: the middle of the viewport.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { asset } from '../lib/paths';
import { RADIUS, Swarm } from './swarm';

// ---- the contract with blender/build_block.py ---------------------------------------------------
const MODEL = { W: 0.6, L: 0.6, T: 0.075, SPLIT: 0.2, LABEL_L: 0.36, LABEL_H: 0.03 };

export type Layout = {
  tall: boolean; // leaves stacked (picture above the words)
  vw: number;
  vh: number;
  T: number; // the gutter's thickness = the block's thickness
  W: number; // across a leaf = the block's height when it stands
  L: number; // along the gutter = the block's length
  cx: number; // the gutter's centre, viewport px
  cy: number;
};
export type Rect = { left: number; top: number; width: number; height: number };
export type Side = 'words' | 'cut';

const COPPER = new THREE.Color(0.86, 0.4, 0.23);

// One shader for everything cut into copper: the two plates and the label on the spine.
// The ink map is one grey channel: mid grey is bare copper, black is ink lying in the cut,
// white is enamel. A mask (white on black) can be used instead, for type.
function engraved(tangent: THREE.Vector3, bitangent: THREE.Vector3, useUv: boolean) {
  const mat = new THREE.MeshStandardMaterial({ color: COPPER, metalness: 1, roughness: 0.3 });
  const uniforms = {
    tInk: { value: null as THREE.Texture | null },
    uInkM: { value: new THREE.Matrix3() },
    uInkOn: { value: 0 },
    uMask: { value: 0 },
    uTexel: { value: new THREE.Vector2(1 / 1024, 1 / 1024) },
    uDepth: { value: 1.6 }, // how deep the cut is, px
    uScale: { value: new THREE.Vector2(1, 1) }, // px per unit of the surface parameter
    uTanL: { value: tangent },
    uBitL: { value: bitangent },
  };
  if (useUv) mat.defines = { ...(mat.defines || {}), USE_UV: '' };
  mat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>
        uniform vec3 uTanL; uniform vec3 uBitL;
        varying vec2 vSurf; varying vec3 vTanV; varying vec3 vBitV; varying vec3 vFaceV; varying vec3 vEyeV;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vSurf = ${useUv ? 'uv' : 'position.xy'};
        vTanV = normalize(normalMatrix * uTanL);
        vBitV = normalize(normalMatrix * uBitL);
        vFaceV = normalize(normalMatrix * normal);
        vEyeV = -(modelViewMatrix * vec4(position, 1.0)).xyz;`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
        uniform sampler2D tInk; uniform mat3 uInkM; uniform float uInkOn; uniform float uMask;
        uniform vec2 uTexel; uniform float uDepth; uniform vec2 uScale;
        varying vec2 vSurf; varying vec3 vTanV; varying vec3 vBitV; varying vec3 vFaceV; varying vec3 vEyeV;
        float gBlack; float gWhite; float gInk; vec2 gSlope; float gWear;
        vec2 inkAt(vec2 uv) {
          float inside = step(0., uv.x) * step(uv.x, 1.) * step(0., uv.y) * step(uv.y, 1.) * uInkOn;
          float g = texture2D(tInk, uv).r;
          vec2 bw = mix(vec2(clamp(1. - 2. * g, 0., 1.), clamp(2. * g - 1., 0., 1.)), vec2(g, 0.), uMask);
          return bw * inside;
        }
        float hash21(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
        float grain(vec2 p) { // smooth noise: no cells, no steps
          vec2 i = floor(p), f = fract(p);
          f = f * f * (3. - 2. * f);
          return mix(mix(hash21(i), hash21(i + vec2(1., 0.)), f.x), mix(hash21(i + vec2(0., 1.)), hash21(i + vec2(1., 1.)), f.x), f.y);
        }
        void engrave() {
          vec2 uv = (uInkM * vec3(vSurf, 1.)).xy;
          vec2 bw = inkAt(uv);
          // Seen nearly edge on, a plate is a sheet of copper: letters squeezed into a sliver are only
          // noise. The cut shows as the face turns to the eye, and is all there from 25 degrees.
          float facing = abs(dot(normalize(vEyeV), normalize(vFaceV)));
          float shown = smoothstep(0.24, 0.46, facing);
          gBlack = bw.x * shown; gWhite = bw.y * shown;
          // how much ink lies here: a drawing's lightest stipple still holds some; type is inked to its outline
          gInk = mix(smoothstep(0.04, 0.62, gBlack), smoothstep(0.3, 0.7, gBlack), uMask);
          vec2 e = max(uTexel * 1.25, fwidth(uv) * 0.75);
          // the cut is a hollow: its depth follows the black
          float du = inkAt(uv + vec2(e.x, 0.)).x - inkAt(uv - vec2(e.x, 0.)).x;
          float dv = inkAt(uv + vec2(0., e.y)).x - inkAt(uv - vec2(0., e.y)).x;
          vec2 dUv = vec2(du / (2. * e.x), dv / (2. * e.y)); // d(black)/d(uv)
          // chain rule to the surface, in px
          vec2 colX = vec2(uInkM[0][0], uInkM[0][1]);
          vec2 colY = vec2(uInkM[1][0], uInkM[1][1]);
          gSlope = shown * uDepth * vec2(dot(dUv, colX), dot(dUv, colY)) / uScale;
          // the plate is wiped along its length: fine scratches that catch the light
          vec2 p = vSurf * uScale;
          gWear = grain(vec2(p.x * 1.9, p.y * 0.022)) * 0.5 + grain(vec2(p.x * 4.7, p.y * 0.06)) * 0.32 + grain(p * 0.8) * 0.18;
        }`)
      .replace('void main() {', 'void main() {\n engrave();')
      .replace('#include <color_fragment>', `#include <color_fragment>
        diffuseColor.rgb *= 0.93 + 0.14 * gWear; // the brushing shows in the metal itself, whatever light it stands in
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.008, 0.007, 0.006), gInk);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.95, 0.93, 0.88), gWhite);`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        roughnessFactor = roughnessFactor + (gWear - 0.5) * 0.10;
        roughnessFactor = mix(roughnessFactor, 0.7, gInk);
        roughnessFactor = mix(roughnessFactor, 0.36, gWhite);`)
      .replace('#include <metalnessmap_fragment>', `#include <metalnessmap_fragment>
        metalnessFactor *= 1. - max(gInk, gWhite);`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        normal = normalize(normal + gSlope.x * vTanV + gSlope.y * vBitV);`);
  };
  return { mat, uniforms };
}

export type Face = ReturnType<typeof engraved>;

export class Stage {
  renderer: THREE.WebGLRenderer;
  scene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera();
  rig = new THREE.Group(); // at the gutter, turned for the layout
  pivot = new THREE.Group(); // the edge the block tips over
  body = new THREE.Group(); // the block, standing
  shadowPlane: THREE.Mesh;
  sun = new THREE.DirectionalLight(0xfff1e2, 2.4);
  faces: { words: Face; cut: Face; label: Face };
  layout: Layout = { tall: false, vw: 1, vh: 1, T: 50, W: 600, L: 800, cx: 0, cy: 0 };
  eye = new THREE.Vector3(0, 0, 2000);
  ready = false;
  swarm: Swarm;
  private swarmAt = { x: 0, y: 0, r: 100 }; // from the gutter's centre, viewport px
  // where the shadow starts (the block's foot on the picture's side), which way it runs, how far
  private shade = { uFoot: { value: new THREE.Vector2() }, uAcross: { value: new THREE.Vector2(1, 0) }, uReach: { value: 300 } };
  private parts: { geo: THREE.BufferGeometry; rest: Float32Array }[] = [];
  private textures = new Map<string, Promise<THREE.Texture>>();
  private loader = new THREE.TextureLoader();
  private drawn: THREE.CanvasTexture | null = null; // the cover's mask, drawn from the page
  private labelCanvas = document.createElement('canvas');
  private labelTex: THREE.CanvasTexture;
  private dpr = 1;
  private cap = 2; // lowered when the device cannot keep up (see ease())

  constructor(host: HTMLElement) {
    const r = (this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' }));
    r.setClearColor(0x000000, 0);
    r.outputColorSpace = THREE.SRGBColorSpace;
    r.toneMapping = THREE.NeutralToneMapping;
    r.toneMappingExposure = 1.0;
    r.shadowMap.enabled = true;
    r.shadowMap.type = THREE.VSMShadowMap;
    r.domElement.className = 'gl-canvas';
    host.appendChild(r.domElement);

    this.faces = {
      words: engraved(new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 1, 0), false),
      cut: engraved(new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 1, 0), false),
      label: engraved(new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0, 1), true),
    };
    this.labelCanvas.width = 1024;
    this.labelCanvas.height = 96;
    this.labelTex = new THREE.CanvasTexture(this.labelCanvas);
    this.labelTex.flipY = false;
    this.labelTex.colorSpace = THREE.NoColorSpace;
    this.labelTex.anisotropy = 8;
    this.faces.label.uniforms.tInk.value = this.labelTex;
    this.faces.label.uniforms.uInkOn.value = 1;
    this.faces.label.uniforms.uTexel.value.set(1 / 1024, 1 / 96);
    this.faces.label.uniforms.uDepth.value = 0.9;
    // text runs down the spine (toward -y), its head toward the picture plate (-z)
    this.faces.label.uniforms.uInkM.value.set(-1, 0, 1, 0, -1, 1, 0, 0, 1);

    this.scene.add(this.rig);
    this.rig.add(this.pivot);
    this.pivot.add(this.body);
    this.body.rotation.y = -Math.PI / 2; // spine up, words plate toward the words leaf

    // The page takes the block's shadow and nothing else. The shadow is darkest at the foot of
    // the block and thins out, eased, to nothing where it ends: no flat band, no hard edge.
    const shade = new THREE.ShadowMaterial({ opacity: 0.34, color: 0x1a0500 });
    shade.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, this.shade);
      sh.vertexShader = sh.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec2 vPage;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvPage = (modelMatrix * vec4(position, 1.0)).xy;');
      sh.fragmentShader = sh.fragmentShader
        .replace('#include <common>', '#include <common>\nvarying vec2 vPage;\nuniform vec2 uFoot, uAcross;\nuniform float uReach;')
        .replace('gl_FragColor = vec4( color, opacity * ( 1.0 - getShadowMask() ) );', `
          float far = clamp(dot(vPage - uFoot, uAcross) / uReach, 0.0, 1.0);
          gl_FragColor = vec4( color, opacity * ( 1.0 - getShadowMask() ) * pow(1.0 - far, 1.35) );`);
    };
    this.shadowPlane = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), shade);
    this.shadowPlane.receiveShadow = true;
    this.scene.add(this.shadowPlane);

    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(1024, 1024);
    this.sun.shadow.radius = 22;
    this.sun.shadow.blurSamples = 25;
    this.sun.shadow.bias = -0.0004;
    this.scene.add(this.sun, this.sun.target);
    this.scene.environment = this.room();
    this.scene.environmentIntensity = 1.0;

    this.swarm = new Swarm(host.clientWidth < 700 ? 22000 : 46000);
    this.scene.add(this.swarm.group);
  }

  /** What the copper reflects: a soft light overhead, a dim warm room, the vermilion page below. */
  private room() {
    const env = new THREE.Scene();
    const panel = (w: number, h: number, colour: number, power: number, pos: [number, number, number]) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(colour).multiplyScalar(power), side: THREE.DoubleSide }));
      m.position.set(...pos);
      m.lookAt(0, 0, 0);
      env.add(m);
    };
    env.background = new THREE.Color(0x1c0b06);
    panel(40, 40, 0xffe9d6, 0.34, [0, 0, 12]); // the ceiling: what a plate lying flat reflects
    panel(3.4, 2.3, 0xfff6ea, 3.4, [-1.7, 2.0, 6]); // a softbox up and to the left: the gleam
    panel(2.2, 12, 0xffe0cc, 1.5, [7, 0, 2.6]); // a long strip to the right...
    panel(2.2, 12, 0xffe0cc, 1.1, [-7, 0, 2.6]); // ...and to the left: what the standing faces catch
    panel(12, 2.2, 0xffd0b4, 1.0, [0, 7, 2.6]);
    panel(12, 2.2, 0xff9a70, 0.8, [0, -7, 2.2]);
    // Under everything, where the page would be: a standing plate, seen from above, mirrors what
    // lies at its foot. A mirror of the vermilion page turns copper to a flat red, and the plate
    // stops reading as copper, so what it is given to mirror is a pale warm ground instead.
    panel(40, 40, 0xffd9c2, 0.55, [0, 0, -4]);
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    const tex = pmrem.fromScene(env, 0.035).texture;
    pmrem.dispose();
    return tex;
  }

  async load() {
    const gltf = await new GLTFLoader().loadAsync(asset('models/block.glb'));
    const meshes: THREE.Mesh[] = [];
    gltf.scene.traverse((o) => { if ((o as THREE.Mesh).isMesh) meshes.push(o as THREE.Mesh); });
    for (const m of meshes) {
      const name = (m.material as THREE.Material).name;
      const geo = m.geometry;
      m.updateWorldMatrix(true, false);
      geo.applyMatrix4(m.matrixWorld); // parts ship at identity; this keeps it true if they ever do not
      const mesh = new THREE.Mesh(geo, m.material as THREE.Material);
      if (name === 'face_words') mesh.material = this.faces.words.mat;
      else if (name === 'face_picture') mesh.material = this.faces.cut.mat;
      else if (name === 'label') mesh.material = this.faces.label.mat;
      else if (name === 'copper') mesh.material = new THREE.MeshStandardMaterial({ color: COPPER, metalness: 1, roughness: 0.36 });
      else if (name === 'brass') mesh.material = new THREE.MeshStandardMaterial({ color: new THREE.Color(0.9, 0.66, 0.3), metalness: 1, roughness: 0.3 });
      else if (name === 'wood') {
        const w = mesh.material as THREE.MeshStandardMaterial;
        w.envMapIntensity = 0.8;
        w.roughness = 1; // the baked map carries it
      }
      mesh.castShadow = true;
      mesh.receiveShadow = name === 'wood';
      this.body.add(mesh);
      this.parts.push({ geo, rest: Float32Array.from(geo.attributes.position.array as Float32Array) });
    }
    this.ready = true;
    this.fit(this.layout);
  }

  /** Stretch the smallest block to the leaf: whatever lies beyond the split line moves out with its edge. */
  fit(l: Layout) {
    this.layout = l;
    const k = l.T / MODEL.T;
    const dx = (l.W - MODEL.W * k) / 2;
    const dy = (l.L - MODEL.L * k) / 2;
    for (const { geo, rest } of this.parts) {
      const p = geo.attributes.position.array as Float32Array;
      for (let i = 0; i < rest.length; i += 3) {
        const x = rest[i], y = rest[i + 1];
        p[i] = x * k + (Math.abs(x) > MODEL.SPLIT ? Math.sign(x) * dx : 0);
        p[i + 1] = y * k + (Math.abs(y) > MODEL.SPLIT ? Math.sign(y) * dy : 0);
        p[i + 2] = rest[i + 2] * k;
      }
      geo.attributes.position.needsUpdate = true;
      geo.computeBoundingSphere();
      geo.computeBoundingBox();
    }
    this.faces.label.uniforms.uScale.value.set(MODEL.LABEL_L * k, MODEL.LABEL_H * k);

    // the canvas, at the device's own resolution (capped)
    this.dpr = Math.min(window.devicePixelRatio || 1, l.vw < 700 ? 2 : 1.75, this.cap);
    this.renderer.setPixelRatio(this.dpr);
    this.renderer.setSize(l.vw, l.vh, false);

    this.rig.rotation.z = l.tall ? Math.PI / 2 : 0;
    this.eye.z = Math.max(l.W * 3.9, Math.max(l.vw, l.vh) * 1.5);

    // Light from the left, steep enough that the shadow stays near the gutter, and always from
    // the words' side, so the block's shadow falls on the picture leaf and never on the text.
    const reach = Math.max(l.vw, l.vh) * 0.9 + l.W;
    this.sun.position.set(-0.36, l.tall ? -0.34 : 0.3, 0.88).multiplyScalar(reach * 2.2);
    const cam = this.sun.shadow.camera;
    cam.left = -reach; cam.right = reach; cam.top = reach; cam.bottom = -reach;
    cam.near = reach * 0.4; cam.far = reach * 4.2;
    cam.updateProjectionMatrix();
    this.shadowPlane.scale.set(l.vw * 3, l.vh * 3, 1);

    const u = this.swarm.uniforms, sun = this.sun.position;
    u.uDpr.value = this.dpr;
    u.uEyeZ.value = this.eye.z;
    u.uLight.value.set(-sun.x / sun.z, -sun.y / sun.z); // where a grain's shadow falls, per unit of height
  }

  /** The swarm hangs over its picture: `rect` is where that picture is, in viewport px. */
  placeSwarm(rect: Rect | null) {
    if (!rect) return;
    const { cx, cy } = this.layout;
    this.swarmAt = { x: rect.left + rect.width / 2 - cx, y: rect.top + rect.height / 2 - cy, r: RADIUS * rect.width };
  }

  /** Where the block is: `theta` 0 standing, +90deg on the picture leaf, -90deg on the words leaf. */
  pose(theta: number, rise = 1, shake = 0) {
    const { T, W, vw, vh, cx, cy } = this.layout;
    const side = theta >= 0 ? 1 : -1;
    this.rig.position.set(cx - vw / 2 + shake, vh / 2 - cy - shake * 0.6, 0);
    this.pivot.position.set((side * T) / 2, 0, 0);
    this.pivot.rotation.y = theta;
    this.pivot.scale.set(1, 1, Math.max(rise, 0.0001));
    this.body.position.set((-side * T) / 2, 0, W / 2);
    this.sun.target.position.copy(this.rig.position);
    // the shadow runs from the foot of the block across the picture leaf, as far as the block is tall
    const tall = this.layout.tall, sun = this.sun.position;
    const across = this.shade.uAcross.value.set(tall ? 0 : 1, tall ? 1 : 0);
    const high = W * Math.abs(Math.cos(theta)) * Math.max(rise, 0); // how far its top edge is above the page
    const over = W * Math.sin(theta); // and how far that edge hangs over the picture leaf (negative: over the words)
    const from = T * 0.5 + Math.max(over, 0); // the shadow shows from under the block's outline...
    this.shade.uFoot.value.set(this.rig.position.x + across.x * from, this.rig.position.y + across.y * from);
    const lean = Math.abs((tall ? sun.y : sun.x) / sun.z); // a shadow runs this far per unit of height
    this.shade.uReach.value = Math.max(0, high * lean * 1.12 + Math.min(over, 0)) + T * 1.6; // ...to where it ends
    const s = this.swarmAt;
    this.swarm.uniforms.uCentre.value.set(cx + s.x - vw / 2, vh / 2 - (cy + s.y), 0);
    this.swarm.uniforms.uRadius.value = s.r;
  }

  /** The matrix that takes a point of a plate (block px) to the uv of what lies under it when pressed. */
  private under(side: Side, rect: Rect) {
    const { tall, T, W, cx, cy } = this.layout;
    const s = side === 'cut' ? 1 : -1;
    const off = T / 2 + W / 2;
    // viewport px of the plate point (x, y) when the block lies on that leaf
    //   wide: vx = cx + s (off + x), vy = cy - y        tall: vx = cx - y, vy = cy - s (off + x)
    const m = new THREE.Matrix3();
    if (!tall) m.set(s / rect.width, 0, (cx + s * off - rect.left) / rect.width, 0, -1 / rect.height, (cy - rect.top) / rect.height, 0, 0, 1);
    else m.set(0, -1 / rect.width, (cx - rect.left) / rect.width, -s / rect.height, 0, (cy - s * off - rect.top) / rect.height, 0, 0, 1);
    return m;
  }

  texture(url: string) {
    let t = this.textures.get(url);
    if (!t) {
      t = this.loader.loadAsync(url).then((tex) => {
        tex.flipY = false;
        tex.colorSpace = THREE.NoColorSpace;
        tex.anisotropy = this.renderer.capabilities.getMaxAnisotropy();
        tex.minFilter = THREE.LinearMipmapLinearFilter;
        tex.generateMipmaps = true;
        tex.needsUpdate = true;
        return tex;
      });
      this.textures.set(url, t);
      if (this.textures.size > 10) { // let the oldest go
        const [first] = this.textures.keys();
        this.textures.get(first)?.then((x) => x.dispose());
        this.textures.delete(first);
      }
    }
    return t;
  }

  /** Cut `url` into a plate so that it lies exactly over `rect` (viewport px) when pressed. */
  async engrave(side: Side, url: string | null, rect: Rect | null, mask = false) {
    const u = this.faces[side].uniforms;
    if (!url || !rect || rect.width < 2) { u.uInkOn.value = 0; return; }
    const tex = await this.texture(url);
    u.tInk.value = tex;
    u.uMask.value = mask ? 1 : 0;
    u.uInkOn.value = 1;
    u.uInkM.value.copy(this.under(side, rect));
    const img = tex.image as HTMLImageElement;
    u.uTexel.value.set(1 / img.width, 1 / img.height);
    u.uDepth.value = mask ? 2.2 : 1.5;
  }
  /** Cut a drawn mask (white where the page prints black) into a plate, over `rect`. */
  engraveCanvas(side: Side, canvas: HTMLCanvasElement, rect: Rect) {
    const u = this.faces[side].uniforms;
    this.drawn?.dispose();
    const tex = (this.drawn = new THREE.CanvasTexture(canvas));
    tex.flipY = false;
    tex.colorSpace = THREE.NoColorSpace;
    tex.anisotropy = this.renderer.capabilities.getMaxAnisotropy();
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.generateMipmaps = true;
    u.tInk.value = tex;
    u.uMask.value = 1;
    u.uInkOn.value = 1;
    u.uInkM.value.copy(this.under(side, rect));
    u.uTexel.value.set(1 / canvas.width, 1 / canvas.height);
    u.uDepth.value = 2.2;
  }
  /** Move what is already cut (after a resize or a reflow) without loading anything. */
  place(side: Side, rect: Rect | null) {
    const u = this.faces[side].uniforms;
    if (!rect || rect.width < 2) return;
    u.uInkM.value.copy(this.under(side, rect));
  }

  /** The spine says where you are. */
  label(text: string) {
    const c = this.labelCanvas, g = c.getContext('2d')!;
    g.fillStyle = '#808080';
    g.fillRect(0, 0, c.width, c.height);
    g.fillStyle = '#000';
    g.textBaseline = 'middle';
    g.textAlign = 'center';
    g.font = '700 46px "Science Gothic", sans-serif';
    try { (g as any).fontStretch = 'expanded'; (g as any).letterSpacing = '9px'; } catch {}
    g.fillText(text.toUpperCase(), c.width / 2, c.height / 2 + 2, c.width - 150);
    // a grip cut into each end of the label: the block can be taken and pulled over
    for (const end of [34, c.width - 34]) for (let i = -2; i <= 2; i++) g.fillRect(end + i * 9 - 2, 22, 4, c.height - 44);
    this.labelTex.needsUpdate = true;
  }

  /** The device is dropping frames: draw fewer pixels. Returns false when there is nothing left to give. */
  ease() {
    if (this.dpr <= 1) return false;
    this.cap = Math.max(1, this.dpr - 0.5);
    this.fit(this.layout);
    return true;
  }

  /** Draw. The eye is (ex, ey) px off the middle of the viewport, `eye.z` above the page. */
  render(ex: number, ey: number) {
    if (!this.ready) return;
    const { vw, vh } = this.layout;
    const d = this.eye.z, near = Math.max(40, d - this.layout.W * 1.25 - 400), far = d + 4000;
    this.eye.set(ex, ey, d);
    const k = near / d;
    this.camera.position.copy(this.eye);
    this.camera.projectionMatrix.makePerspective((-vw / 2 - ex) * k, (vw / 2 - ex) * k, (vh / 2 - ey) * k, (-vh / 2 - ey) * k, near, far);
    this.camera.projectionMatrixInverse.copy(this.camera.projectionMatrix).invert();
    this.camera.updateMatrixWorld();
    this.renderer.render(this.scene, this.camera);
  }

  dispose() {
    this.renderer.dispose();
    this.renderer.domElement.remove();
  }
}
