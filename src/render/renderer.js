// three.js renderer: one big ground plane whose shader draws the arena floor, the land
// slabs (smooth edges, front face, drop shadow) and the trails straight from the grid
// texture; cubes with skins; power-ups; particles; trees outside the arena.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { CFG } from '../config.js';
import { skinOf, skinCanvases, hexToRgb, shadeRgb } from './skins.js';
import { PU } from '../sim/world.js';

const N = CFG.N;

const VERT = /* glsl */`
out vec2 vW;
void main() {
  vec4 wp = modelMatrix * vec4(position, 1.0);
  vW = wp.xz;
  gl_Position = projectionMatrix * viewMatrix * wp;
}`;

const FRAG = /* glsl */`
precision highp float;
precision highp int;
precision highp usampler2D;
uniform usampler2D uGrid;
uniform sampler2D uPal;
uniform sampler2D uGrass;
uniform sampler2D uFloor;
uniform float uN;
uniform float uR;
uniform float uTime;
uniform vec2 uC;
uniform vec4 uGlow[2];
uniform float uBonus;
in vec2 vW;
layout(location = 0) out highp vec4 outColor;

uvec2 cellAt(ivec2 c) {
  if (c.x < 0 || c.y < 0 || c.x >= int(uN) || c.y >= int(uN)) return uvec2(0u);
  return texelFetch(uGrid, c, 0).rg;
}
void pick(uint a, uint b, uint c, uint d, vec4 w, out uint id, out float s) {
  float sa = a == 0u ? 0. : w.x + (b == a ? w.y : 0.) + (c == a ? w.z : 0.) + (d == a ? w.w : 0.);
  float sb = b == 0u ? 0. : w.y + (a == b ? w.x : 0.) + (c == b ? w.z : 0.) + (d == b ? w.w : 0.);
  float sc = c == 0u ? 0. : w.z + (a == c ? w.x : 0.) + (b == c ? w.y : 0.) + (d == c ? w.w : 0.);
  float sd = d == 0u ? 0. : w.w + (a == d ? w.x : 0.) + (b == d ? w.y : 0.) + (c == d ? w.z : 0.);
  id = 0u; s = 0.;
  if (sa > s) { s = sa; id = a; }
  if (sb > s) { s = sb; id = b; }
  if (sc > s) { s = sc; id = c; }
  if (sd > s) { s = sd; id = d; }
}
// Quadratic B-spline smoothing of the categorical grid (9 taps): gives round, smooth
// borders instead of grid stair-steps. Returns the owner and its smoothed coverage.
void sampleQ(vec2 p, out uint tid, out float ts, out uint rid, out float rs) {
  vec2 c = floor(p); vec2 d = p - c - 0.5;
  vec3 wx = vec3(0.5 * (0.5 - d.x) * (0.5 - d.x), 0.75 - d.x * d.x, 0.5 * (0.5 + d.x) * (0.5 + d.x));
  vec3 wy = vec3(0.5 * (0.5 - d.y) * (0.5 - d.y), 0.75 - d.y * d.y, 0.5 * (0.5 + d.y) * (0.5 + d.y));
  ivec2 ic = ivec2(c);
  uvec2 v[9]; float w[9];
  float bt = 0., br = 0.; uint ct = 0u, cr = 0u;
  for (int j = 0; j < 3; j++) for (int i = 0; i < 3; i++) {
    int k = j * 3 + i;
    v[k] = cellAt(ic + ivec2(i - 1, j - 1)); w[k] = wx[i] * wy[j];
    if (v[k].r != 0u && w[k] > bt) { bt = w[k]; ct = v[k].r; }
    if (v[k].g != 0u && w[k] > br) { br = w[k]; cr = v[k].g; }
  }
  tid = v[4].r != 0u ? v[4].r : ct; rid = v[4].g != 0u ? v[4].g : cr;
  ts = 0.; rs = 0.;
  for (int k = 0; k < 9; k++) { ts += v[k].r == tid ? w[k] : 0.; rs += v[k].g == rid ? w[k] : 0.; }
}
void sampleQT(vec2 p, out uint tid, out float ts) {
  vec2 c = floor(p); vec2 d = p - c - 0.5;
  vec3 wx = vec3(0.5 * (0.5 - d.x) * (0.5 - d.x), 0.75 - d.x * d.x, 0.5 * (0.5 + d.x) * (0.5 + d.x));
  vec3 wy = vec3(0.5 * (0.5 - d.y) * (0.5 - d.y), 0.75 - d.y * d.y, 0.5 * (0.5 + d.y) * (0.5 + d.y));
  ivec2 ic = ivec2(c);
  uint v[9]; float w[9]; float bt = 0.; uint ct = 0u;
  for (int j = 0; j < 3; j++) for (int i = 0; i < 3; i++) {
    int k = j * 3 + i; v[k] = cellAt(ic + ivec2(i - 1, j - 1)).r; w[k] = wx[i] * wy[j];
    if (v[k] != 0u && w[k] > bt) { bt = w[k]; ct = v[k]; }
  }
  tid = v[4] != 0u ? v[4] : ct; ts = 0.;
  for (int k = 0; k < 9; k++) ts += v[k] == tid ? w[k] : 0.;
}
void sampleTerr(vec2 p, out uint tid, out float ts) {
  vec2 q = p - 0.5; ivec2 i = ivec2(floor(q)); vec2 f = q - floor(q);
  vec4 w = vec4((1. - f.x) * (1. - f.y), f.x * (1. - f.y), (1. - f.x) * f.y, f.x * f.y);
  pick(cellAt(i).r, cellAt(i + ivec2(1, 0)).r, cellAt(i + ivec2(0, 1)).r, cellAt(i + ivec2(1, 1)).r, w, tid, ts);
}
vec4 pal(uint id, int row) { return texelFetch(uPal, ivec2(int(id), row), 0); }

void main() {
  vec2 p = vW;
  float r = length(p - uC);
  float glow = 0.;
  for (int k = 0; k < 2; k++) { vec2 dd = p - uGlow[k].xy; glow += uGlow[k].z * exp(-dot(dd, dd) / 110.); }
  glow = clamp(glow, 0., 1.);
  // ---- outside: grass + rim ----
  vec3 grass = texture(uGrass, p / 22.).rgb;
  grass = grass * vec3(0.95, 1.4, 0.7) + vec3(0.12, 0.22, 0.04);
  float rimIn = uR, rimOut = uR + 3.2;
  vec3 col;
  if (r > rimIn) {
    float rimShadow = smoothstep(rimOut + 4.5, rimOut, r) * 0.35;
    col = grass * (1. - rimShadow);
    float t = clamp((r - rimIn) / (rimOut - rimIn), 0., 1.);
    vec3 rimCol = mix(vec3(1.0), vec3(0.72, 0.84, 1.0), t);
    rimCol += vec3(0.18, 0.22, 0.3) * (0.5 + 0.5 * sin(uTime * 2.0 + atan(p.y - uC.y, p.x - uC.x) * 12.)) * 0.15;
    rimCol = mix(rimCol, vec3(1.0, 0.86, 0.28) * 1.15, glow);
    float aRim = smoothstep(rimIn, rimIn + 0.25, r) * (1. - smoothstep(rimOut - 0.25, rimOut, r));
    col = mix(col, rimCol, aRim);
    outColor = vec4(col, 1.);
    return;
  }
  // ---- arena floor ----
  vec3 fl = vec3(0.925, 0.948, 0.985);
  float tx = texture(uFloor, p / 30.).r;
  fl *= 0.955 + 0.09 * tx;
  vec2 g = abs(fract(p / 10.) - 0.5);
  fl = mix(fl, fl * 0.982, smoothstep(0.47, 0.5, max(g.x, g.y)));
  fl *= 1. - 0.10 * smoothstep(uR - 6., uR, r);
  fl = mix(fl, vec3(1.0, 0.93, 0.62), glow * smoothstep(uR - 7., uR - 0.5, r) * 0.85);
  col = fl;

  uint tid, rid, sid, hid; float ts, rs, ss, hs;
  sampleQ(p, tid, ts, rid, rs);
  sampleQT(p - vec2(0.55, 1.15), sid, ss);     // drop shadow toward bottom-right
  sampleQT(p - vec2(0., 0.8), hid, hs);        // front face of the slab above
  float fwT = clamp(fwidth(ts), 0.01, 0.08), fwR = clamp(fwidth(rs), 0.01, 0.08), fwH = clamp(fwidth(hs), 0.01, 0.08);
  // shadow
  if (sid != 0u) { float a = smoothstep(0.3, 0.7, ss) * pal(sid, 3).a; col *= 1. - 0.16 * a; }
  // front face
  if (hid != 0u) {
    float hw = fwH;
    float a = smoothstep(0.5 - hw, 0.5 + hw, hs) * pal(hid, 0).a;
    col = mix(col, pal(hid, 1).rgb, a);
  }
  // top face
  if (tid != 0u) {
    vec4 c = pal(tid, 0);
    float w = fwT;
    float a = smoothstep(0.5 - w, 0.5 + w, ts) * c.a;
    float edge = 1. - smoothstep(0.5, 0.78, ts);
    vec3 top = c.rgb * (1.0 + 0.12 * edge);
    top *= 0.97 + 0.06 * tx;
    col = mix(col, top, a);
  }
  // trails
  if (rid != 0u) {
    vec4 c = pal(rid, 2);
    float w = fwR;
    float a = smoothstep(0.5 - w, 0.5 + w, rs) * pal(rid, 0).a;
    float inner = smoothstep(0.55, 0.8, rs);
    vec3 tc = mix(pal(rid, 1).rgb, c.rgb, 0.55 + 0.45 * inner);
    col = mix(col, tc, a * 0.88);
  }
  // edge lane glow over land too
  col = mix(col, col + vec3(0.25, 0.2, 0.0), glow * smoothstep(uR - 7., uR - 0.5, r) * 0.6);
  // bonus round: everything turns golden and sparkles
  if (uBonus > 0.) {
    float lum = dot(col, vec3(0.3, 0.59, 0.11));
    vec3 gold = vec3(1.0, 0.8, 0.22) * (0.55 + 0.55 * lum);
    col = mix(col, gold, uBonus * 0.78);
    vec2 cell = floor(p * 0.6);
    float h = fract(sin(dot(cell, vec2(12.9898, 78.233))) * 43758.5453);
    if (h > 0.975) col += uBonus * 0.55 * max(0., sin(uTime * 5. + h * 80.)) * (1. - smoothstep(0.1, 0.5, length(fract(p * 0.6) - 0.5)));
  }
  outColor = vec4(col, 1.);
}`;

function radialTex(inner = 'rgba(0,0,30,0.45)', outer = 'rgba(0,0,30,0)') {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const x = c.getContext('2d'); const g = x.createRadialGradient(32, 32, 2, 32, 32, 31);
  g.addColorStop(0, inner); g.addColorStop(1, outer); x.fillStyle = g; x.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

function iconTex(type) {
  const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d');
  const cols = { [PU.SPEED]: ['#ffe14d', '#ff9f1a'], [PU.SHIELD]: ['#7fe8ff', '#2f8cff'], [PU.HEART]: ['#ff8fb3', '#ff2e63'], [PU.BOMB]: ['#d2a6ff', '#8a3dff'], 5: ['#ff9a9a', '#e8284a'], 6: ['#9dffcf', '#12b86a'] }[type];
  const g = x.createRadialGradient(50, 44, 8, 64, 64, 60); g.addColorStop(0, cols[0]); g.addColorStop(1, cols[1]);
  x.fillStyle = g; x.beginPath(); x.arc(64, 64, 56, 0, 7); x.fill();
  x.lineWidth = 8; x.strokeStyle = '#1b2a6b'; x.stroke();
  x.fillStyle = '#fff'; x.strokeStyle = '#1b2a6b'; x.lineWidth = 6; x.lineJoin = 'round';
  x.beginPath();
  if (type === PU.SPEED) { x.moveTo(70, 18); x.lineTo(38, 70); x.lineTo(62, 70); x.lineTo(54, 110); x.lineTo(90, 52); x.lineTo(66, 52); x.closePath(); }
  else if (type === PU.SHIELD) { x.moveTo(64, 22); x.lineTo(98, 36); x.quadraticCurveTo(96, 88, 64, 108); x.quadraticCurveTo(32, 88, 30, 36); x.closePath(); }
  else if (type === PU.HEART) { x.moveTo(64, 104); x.bezierCurveTo(10, 66, 30, 18, 64, 44); x.bezierCurveTo(98, 18, 118, 66, 64, 104); }
  else if (type === PU.BOMB) { x.ellipse(64, 74, 30, 26, 0, 0, 7); x.moveTo(50, 48); x.lineTo(56, 26); x.lineTo(76, 26); x.lineTo(80, 48); }
  if (type === 5) { // magnet
    x.lineWidth = 26; x.lineCap = 'butt'; x.strokeStyle = '#1b2a6b';
    x.beginPath(); x.moveTo(40, 34); x.lineTo(40, 66); x.arc(64, 66, 24, Math.PI, 0, true); x.lineTo(88, 34); x.stroke();
    x.lineWidth = 16; x.strokeStyle = '#fff'; x.beginPath(); x.moveTo(40, 40); x.lineTo(40, 66); x.arc(64, 66, 24, Math.PI, 0, true); x.lineTo(88, 40); x.stroke();
    x.fillStyle = '#dfe6ff'; x.fillRect(29, 26, 22, 14); x.fillRect(77, 26, 22, 14);
  } else if (type === 6) { // clock +2
    x.beginPath(); x.arc(64, 64, 36, 0, 7); x.fill(); x.stroke();
    x.lineWidth = 7; x.lineCap = 'round'; x.beginPath(); x.moveTo(64, 64); x.lineTo(64, 40); x.moveTo(64, 64); x.lineTo(80, 72); x.stroke();
    x.font = '400 30px "Lilita One", sans-serif'; x.textAlign = 'center'; x.lineWidth = 6; x.strokeText('+2', 94, 106); x.fillStyle = '#ffd23a'; x.fillText('+2', 94, 106);
  } else { x.stroke(); x.fill(); }
  if (type === PU.BOMB) { x.fillStyle = '#ff5d9e'; x.beginPath(); x.arc(64, 76, 14, 0, 7); x.fill(); }
  x.fillStyle = 'rgba(255,255,255,0.5)'; x.beginPath(); x.ellipse(44, 36, 16, 9, -0.6, 0, 7); x.fill();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

export class Renderer {
  constructor(canvas, labelLayer) {
    this.canvas = canvas; this.labelLayer = labelLayer;
    this.quality = 'tinggi';
    const r = this.r = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    r.setClearColor(0x6fbf4a);
    r.outputColorSpace = THREE.SRGBColorSpace;
    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.Fog(0x9fd66a, 120, 330);
    this.cams = [new THREE.PerspectiveCamera(40, 1, 1, 1200), new THREE.PerspectiveCamera(40, 1, 1, 1200)];
    this.camState = [{ x: CFG.CX, y: CFG.CY, d: 80 }, { x: CFG.CX, y: CFG.CY, d: 80 }];
    const hemi = new THREE.HemisphereLight(0xffffff, 0x8899bb, 1.55); this.scene.add(hemi);
    const sun = new THREE.DirectionalLight(0xffffff, 1.5); sun.position.set(-40, 90, -30); this.scene.add(sun);

    // grid + palette textures
    this.gridData = new Uint8Array(N * N * 2);
    this.gridTex = new THREE.DataTexture(this.gridData, N, N, THREE.RGIntegerFormat, THREE.UnsignedByteType);
    this.gridTex.internalFormat = 'RG8UI';
    this.gridTex.minFilter = this.gridTex.magFilter = THREE.NearestFilter; this.gridTex.generateMipmaps = false;
    this.gridTex.needsUpdate = true;
    this.palData = new Uint8Array(256 * 4 * 4);
    this.palTex = new THREE.DataTexture(this.palData, 256, 4, THREE.RGBAFormat, THREE.UnsignedByteType);
    this.palTex.minFilter = this.palTex.magFilter = THREE.NearestFilter; this.palTex.needsUpdate = true;
    this.palTex.colorSpace = THREE.NoColorSpace;

    const loader = new THREE.TextureLoader();
    const grass = loader.load('tex/grass.jpg'); grass.wrapS = grass.wrapT = THREE.RepeatWrapping; grass.colorSpace = THREE.SRGBColorSpace;
    const floor = loader.load('tex/concrete.jpg'); floor.wrapS = floor.wrapT = THREE.RepeatWrapping;
    this.groundMat = new THREE.ShaderMaterial({
      glslVersion: THREE.GLSL3, vertexShader: VERT, fragmentShader: FRAG,
      uniforms: {
        uGrid: { value: this.gridTex }, uPal: { value: this.palTex }, uGrass: { value: grass }, uFloor: { value: floor },
        uN: { value: N }, uR: { value: CFG.R }, uTime: { value: 0 }, uC: { value: new THREE.Vector2(CFG.CX, CFG.CY) },
        uGlow: { value: [new THREE.Vector4(0, 0, 0, 0), new THREE.Vector4(0, 0, 0, 0)] }, uBonus: { value: 0 },
      },
      fog: false,
    });
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(900, 900), this.groundMat);
    ground.rotation.x = -Math.PI / 2; ground.position.set(CFG.CX, 0, CFG.CY);
    this.scene.add(ground);
    this.buildScenery();

    this.cubeGeo = new RoundedBoxGeometry(2.15, 2.15, 2.15, 3, 0.32);
    this.shadowTex = radialTex();
    this.shadowGeo = new THREE.PlaneGeometry(3.6, 3.6); this.shadowGeo.rotateX(-Math.PI / 2);
    this.shieldMat = new THREE.MeshBasicMaterial({ color: 0x7fe8ff, transparent: true, opacity: 0.28, depthWrite: false });
    this.shieldGeo = new THREE.SphereGeometry(2.2, 20, 14);
    this.meshes = new Map();      // id -> group
    this.skinMats = new Map();    // skin -> materials
    this.puMeshes = new Map();
    this.puTex = {}; for (const t of [1, 2, 3, 4, 5, 6]) this.puTex[t] = iconTex(t);
    // bonus coins
    const coinGeo = new THREE.CylinderGeometry(0.95, 0.95, 0.3, 20); coinGeo.rotateX(Math.PI / 2);
    this.coinMesh = new THREE.InstancedMesh(coinGeo, new THREE.MeshLambertMaterial({ color: 0xffc21a, emissive: 0x6a4200 }), 900);
    this.coinMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); this.coinMesh.count = 0; this.coinMesh.frustumCulled = false;
    this.scene.add(this.coinMesh); this.coins = [];
    this.ringGeo = new THREE.RingGeometry(1.6, 2.4, 32); this.ringGeo.rotateX(-Math.PI / 2);

    // particles
    const PMAX = 700;
    this.parts = []; this.partFree = [];
    this.partMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(0.5, 0.5, 0.5), new THREE.MeshLambertMaterial(), PMAX);
    this.partMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.partMesh.setColorAt(0, new THREE.Color()); this.partMesh.count = 0; this.partMesh.frustumCulled = false;
    this.scene.add(this.partMesh);
    this.PMAX = PMAX;
    this.rings = [];
    this.labels = [new Map(), new Map()];
    this.viewports = [{ x: 0, y: 0, w: 1, h: 1, follow: null }];
    this.shake = [0, 0];
    this.time = 0;
    this.tmpM = new THREE.Matrix4(); this.tmpV = new THREE.Vector3(); this.tmpQ = new THREE.Quaternion(); this.tmpS = new THREE.Vector3(); this.tmpC = new THREE.Color();
    this.resize();
  }

  buildScenery() {
    const rnd = (a, b) => a + Math.random() * (b - a);
    const treeN = 220;
    const trunk = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.5, 0.7, 3, 6), new THREE.MeshLambertMaterial({ color: 0x8a5a35 }), treeN);
    const crown = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(2.8, 0), new THREE.MeshLambertMaterial({ color: 0xffffff, flatShading: true }), treeN);
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), v = new THREE.Vector3(), c = new THREE.Color();
    const greens = [0x5cc94a, 0x46b83c, 0x7ad65a, 0x3ea64a, 0x8ee06a, 0xff9fc3];
    for (let i = 0; i < treeN; i++) {
      const a = Math.random() * Math.PI * 2, d = CFG.R + rnd(9, 75);
      const x = CFG.CX + Math.cos(a) * d, z = CFG.CY + Math.sin(a) * d, k = rnd(0.8, 1.7);
      s.set(k, k, k); v.set(x, 1.5 * k, z); m.compose(v, q, s); trunk.setMatrixAt(i, m);
      q.setFromEuler(new THREE.Euler(rnd(0, 1), rnd(0, 6), 0)); v.set(x, 4.2 * k, z); m.compose(v, q, s); crown.setMatrixAt(i, m); q.identity();
      crown.setColorAt(i, c.setHex(greens[Math.random() < 0.06 ? 5 : (i % 5)]));
    }
    this.scene.add(trunk, crown);
  }

  setQuality(q) { this.quality = q; this.resize(); }

  resize() {
    const w = this.canvas.clientWidth || innerWidth, h = this.canvas.clientHeight || innerHeight;
    const pr = this.quality === 'rendah' ? 0.85 : this.quality === 'sedang' ? Math.min(devicePixelRatio, 1.3) : Math.min(devicePixelRatio, 2);
    this.r.setPixelRatio(pr);
    this.r.setSize(w, h, false);
    this.W = w; this.H = h;
  }

  // ---------- grid + palette ----------
  syncGrid(src) {
    if (src.gridVersion === this.lastGridVersion) return;
    this.lastGridVersion = src.gridVersion;
    const t = src.terr, tr = src.trail, d = this.gridData;
    for (let i = 0, j = 0; i < t.length; i++, j += 2) { d[j] = t[i]; d[j + 1] = tr[i]; }
    this.gridTex.needsUpdate = true;
  }

  syncPalette(players) {
    const d = this.palData;
    for (const p of players) {
      const id = p.id, sk = skinOf(p.skin);
      const top = hexToRgb(sk.color), side = shadeRgb(sk.color, -0.32), trail = shadeRgb(sk.color, 0.45);
      const a = p.dying > 0 ? Math.max(0, Math.min(1, p.dying / 0.45)) : 1;
      const set = (row, c, alpha = 255) => { const o = (row * 256 + id) * 4; d[o] = c[0]; d[o + 1] = c[1]; d[o + 2] = c[2]; d[o + 3] = alpha; };
      set(0, top, Math.round(a * 255)); set(1, side); set(2, trail); set(3, [0, 0, 0], Math.round(a * 255));
    }
    this.palTex.needsUpdate = true;
  }

  // ---------- players ----------
  matsFor(skinId) {
    if (this.skinMats.has(skinId)) return this.skinMats.get(skinId);
    const { top, side } = skinCanvases(skinId);
    const tt = new THREE.CanvasTexture(top); tt.colorSpace = THREE.SRGBColorSpace; tt.anisotropy = 4;
    const st = new THREE.CanvasTexture(side); st.colorSpace = THREE.SRGBColorSpace;
    const sideM = new THREE.MeshLambertMaterial({ map: st }), topM = new THREE.MeshLambertMaterial({ map: tt });
    const mats = [sideM, sideM, topM, sideM, sideM, sideM];
    this.skinMats.set(skinId, mats);
    return mats;
  }

  buildAccessory(g, sk) {
    const col = new THREE.Color(sk.color);
    const lam = c => new THREE.MeshLambertMaterial({ color: c });
    const add = (geo, mat, x, y, z, rx = 0, ry = 0, rz = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); g.add(m); return m; };
    const accs = [sk.acc, sk.acc2].filter(Boolean);
    for (const acc of accs) {
      if (acc === 'ears') {
        const ec = sk.earColor ? new THREE.Color(sk.earColor) : col.clone().multiplyScalar(0.9);
        const geo = new THREE.ConeGeometry(0.42, 0.75, 4);
        add(geo, lam(ec), -0.35, 1.35, -0.62, 0, Math.PI / 4, 0); add(geo, lam(ec), -0.35, 1.35, 0.62, 0, Math.PI / 4, 0);
      } else if (acc === 'bunny') {
        const geo = new THREE.CapsuleGeometry(0.22, 1.1, 4, 8);
        add(geo, lam(0xfff1f8), -0.4, 1.85, -0.45, -0.25, 0, 0.15); add(geo, lam(0xfff1f8), -0.4, 1.85, 0.45, 0.25, 0, 0.15);
      } else if (acc === 'antenna' || acc === 'antenna2') {
        const st = new THREE.CylinderGeometry(0.06, 0.06, 0.9, 6), ball = new THREE.SphereGeometry(0.2, 10, 8);
        const zs = acc === 'antenna' ? [0] : [-0.5, 0.5];
        for (const z of zs) { add(st, lam(0x3a4256), -0.2, 1.5, z, z * 0.5, 0, 0); add(ball, new THREE.MeshBasicMaterial({ color: acc === 'antenna' ? 0xff3b5e : 0xfff15e }), -0.2, 1.97, z * 1.5); }
      } else if (acc === 'crown') {
        const cc = new THREE.Color(sk.crownColor || 0xffd21a);
        add(new THREE.CylinderGeometry(0.62, 0.62, 0.34, 10, 1, true), new THREE.MeshLambertMaterial({ color: cc, side: THREE.DoubleSide }), 0, 1.25, 0);
        const sp = new THREE.ConeGeometry(0.16, 0.42, 5);
        for (let k = 0; k < 5; k++) { const a = k / 5 * Math.PI * 2; add(sp, lam(cc), Math.cos(a) * 0.58, 1.6, Math.sin(a) * 0.58); }
        add(new THREE.SphereGeometry(0.12, 8, 6), new THREE.MeshBasicMaterial({ color: 0xff2e63 }), 0.6, 1.28, 0);
      } else if (acc === 'beak') {
        add(new THREE.ConeGeometry(0.36, 0.7, 4), lam(0xff9a1a), 1.35, 0.25, 0, 0, 0, -Math.PI / 2);
      } else if (acc === 'snout') {
        const sc = sk.snoutColor ? new THREE.Color(sk.snoutColor) : new THREE.Color(sk.color).offsetHSL(0, 0, -0.08);
        if (sk.snoutColor) add(new THREE.ConeGeometry(0.2, 0.8, 8), lam(sc), 1.4, 0.3, 0, 0, 0, -Math.PI / 2);
        else add(new THREE.CylinderGeometry(0.38, 0.38, 0.3, 14), lam(sc), 1.2, 0.2, 0, 0, 0, Math.PI / 2);
      } else if (acc === 'band') {
        const bc = new THREE.Color(sk.band || 0x15161c);
        add(new THREE.BoxGeometry(2.24, 0.42, 2.24), lam(bc), 0, 0.42, 0);
        const tail = new THREE.BoxGeometry(1.2, 0.12, 0.32);
        const t1 = add(tail, lam(bc), -1.55, 0.5, 0.25, 0, 0.35, 0.2); const t2 = add(tail, lam(bc), -1.5, 0.45, -0.3, 0, -0.45, 0.1);
        g.userData.tails = [t1, t2];
      } else if (acc === 'frog') {
        const w = new THREE.SphereGeometry(0.45, 14, 10), pu = new THREE.SphereGeometry(0.22, 10, 8);
        for (const z of [-0.55, 0.55]) { add(w, lam(0xffffff), 0.45, 1.2, z); add(pu, lam(0x151a33), 0.78, 1.28, z); add(w, lam(sk.color), 0.38, 1.08, z).scale.set(1.05, 0.6, 1.05); }
      } else if (acc === 'horns') {
        const h = new THREE.ConeGeometry(0.17, 0.6, 6);
        add(h, lam(0xf1e3c4), -0.2, 1.35, -0.85, -0.6, 0, 0); add(h, lam(0xf1e3c4), -0.2, 1.35, 0.85, 0.6, 0, 0);
      }
    }
  }

  makePlayerMesh(p) {
    const g = new THREE.Group();
    const body = new THREE.Group(); g.add(body);
    const cube = new THREE.Mesh(this.cubeGeo, this.matsFor(p.skin));
    body.add(cube);
    this.buildAccessory(body, skinOf(p.skin));
    const sh = new THREE.Mesh(this.shadowGeo, new THREE.MeshBasicMaterial({ map: this.shadowTex, transparent: true, depthWrite: false }));
    sh.position.y = 0.04; g.add(sh);
    const shield = new THREE.Mesh(this.shieldGeo, this.shieldMat); shield.visible = false; shield.position.y = 1.1; g.add(shield);
    g.userData = { body, shield, skin: p.skin, pop: 0, squash: 0, x: p.x, y: p.y, ang: p.ang, born: this.time };
    body.scale.setScalar(0.01);
    this.scene.add(g);
    return g;
  }

  updatePlayers(list, dt, interp = 1) {
    const seen = new Set();
    for (const p of list) {
      if (!p.alive) continue;
      seen.add(p.id);
      let g = this.meshes.get(p.id);
      if (g && g.userData.skin !== p.skin) { this.scene.remove(g); g = null; }
      if (!g) { g = this.makePlayerMesh(p); this.meshes.set(p.id, g); }
      const u = g.userData;
      const x = p.px != null ? p.px + (p.x - p.px) * interp : p.x, y = p.py != null ? p.py + (p.y - p.py) * interp : p.y;
      u.x = x; u.y = y;
      u.pop = Math.min(1, u.pop + dt * 4);
      const pop = u.pop < 1 ? 1 + Math.sin(u.pop * Math.PI) * 0.35 * (1 - u.pop) : 1;
      const sq = u.squash > 0 ? Math.sin(u.squash * 9) * u.squash * 0.35 : 0; u.squash = Math.max(0, u.squash - dt * 1.6);
      const bob = Math.abs(Math.sin(this.time * 9 + p.id)) * 0.16;
      g.position.set(x, 0, y);
      u.body.position.y = 1.08 + bob;
      u.body.rotation.y = -p.ang;
      u.body.scale.set(Math.min(1, u.pop * 1.2) * pop * (1 + sq), Math.min(1, u.pop * 1.2) * pop * (1 - sq), Math.min(1, u.pop * 1.2) * pop * (1 + sq));
      u.shield.visible = p.shield > 0 || p.protect > 0;
      if (u.shield.visible) { u.shield.scale.setScalar(1 + Math.sin(this.time * 6) * 0.04); u.shield.material.opacity = p.shield > 0 ? 0.3 : 0.16 + 0.1 * Math.sin(this.time * 14); }
      if (u.body.userData.tails) u.body.userData.tails.forEach((t, k) => { t.rotation.y = (k ? -0.45 : 0.35) + Math.sin(this.time * 12 + k) * 0.25; });
      if (p.fast > 0 && Math.random() < 0.6) this.spark(x - Math.cos(p.ang) * 1.2, y - Math.sin(p.ang) * 1.2, 0xffe14d);
      if (p.edge > 0.35 && Math.random() < 0.55) this.spark(x - Math.cos(p.ang) * 1.3, y - Math.sin(p.ang) * 1.3, 0xffd86b);
    }
    for (const [id, g] of this.meshes) if (!seen.has(id)) { this.scene.remove(g); this.meshes.delete(id); }
  }

  squash(id) { const g = this.meshes.get(id); if (g) g.userData.squash = 1; }

  // ---------- power-ups ----------
  updatePowerups(list) {
    const seen = new Set();
    for (const u of list) {
      seen.add(u.id);
      let m = this.puMeshes.get(u.id);
      if (!m) {
        m = new THREE.Group();
        const spr = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.puTex[u.type], depthWrite: false }));
        spr.scale.set(2.8, 2.8, 1); spr.position.y = 2.2; m.add(spr);
        const ringCol = { 1: 0xffc21a, 2: 0x2f8cff, 3: 0xff2e63, 4: 0x8a3dff, 5: 0xe8284a, 6: 0x12b86a }[u.type];
        const ring = new THREE.Mesh(this.ringGeo, new THREE.MeshBasicMaterial({ color: ringCol, transparent: true, opacity: 0.55, depthWrite: false }));
        ring.position.y = 0.06; m.add(ring);
        m.userData = { spr, ring, t: Math.random() * 6 };
        m.position.set(u.x, 0, u.y); this.scene.add(m); this.puMeshes.set(u.id, m);
      }
      const d = m.userData; d.t += 0.016;
      d.spr.position.y = 2.2 + Math.sin(d.t * 3) * 0.35;
      d.ring.scale.setScalar(1 + Math.sin(d.t * 4) * 0.12);
    }
    for (const [id, m] of this.puMeshes) if (!seen.has(id)) { this.scene.remove(m); this.puMeshes.delete(id); }
  }

  // ---------- effects ----------
  burst(x, y, colorHex, n = 24, power = 1) {
    const c = new THREE.Color(colorHex);
    for (let k = 0; k < n; k++) {
      if (this.parts.length >= this.PMAX) this.parts.shift();
      const a = Math.random() * Math.PI * 2, sp = (4 + Math.random() * 10) * power;
      this.parts.push({ x, y: 1 + Math.random(), z: y, vx: Math.cos(a) * sp, vy: 6 + Math.random() * 10 * power, vz: Math.sin(a) * sp,
        life: 0.8 + Math.random() * 0.6, max: 1.4, s: 0.6 + Math.random() * 0.9, rx: Math.random() * 6, c: c.clone().offsetHSL(0, 0, (Math.random() - 0.5) * 0.15) });
    }
  }
  spark(x, y, colorHex) {
    if (this.parts.length >= this.PMAX) return;
    this.parts.push({ x: x + (Math.random() - 0.5), y: 0.6, z: y + (Math.random() - 0.5), vx: 0, vy: 2 + Math.random() * 2, vz: 0, life: 0.35, max: 0.35, s: 0.45, rx: 0, c: new THREE.Color(colorHex) });
  }
  ring(x, y, colorHex, maxR = 9) {
    const m = new THREE.Mesh(new THREE.RingGeometry(0.8, 1.2, 48), new THREE.MeshBasicMaterial({ color: colorHex, transparent: true, opacity: 0.9, depthWrite: false }));
    m.geometry.rotateX(-Math.PI / 2); m.position.set(x, 0.12, y); this.scene.add(m);
    this.rings.push({ m, t: 0, maxR });
  }
  addShake(v, vp = -1) { if (vp < 0) { this.shake[0] = Math.max(this.shake[0], v); this.shake[1] = Math.max(this.shake[1], v); } else this.shake[vp] = Math.max(this.shake[vp], v); }

  stepEffects(dt) {
    const pm = this.partMesh; let n = 0;
    for (let k = this.parts.length - 1; k >= 0; k--) {
      const q = this.parts[k]; q.life -= dt;
      if (q.life <= 0) { this.parts.splice(k, 1); continue; }
      q.vy -= 32 * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; q.rx += dt * 8;
      if (q.y < 0.25) { q.y = 0.25; q.vy *= -0.35; q.vx *= 0.7; q.vz *= 0.7; }
    }
    for (const q of this.parts) {
      const s = q.s * Math.min(1, q.life / q.max * 2.2);
      this.tmpQ.setFromAxisAngle(this.tmpV.set(1, 1, 0).normalize(), q.rx);
      this.tmpM.compose(this.tmpV.set(q.x, q.y, q.z), this.tmpQ, this.tmpS.set(s, s, s));
      pm.setMatrixAt(n, this.tmpM); pm.setColorAt(n, q.c); n++;
    }
    pm.count = n; pm.instanceMatrix.needsUpdate = true; if (pm.instanceColor) pm.instanceColor.needsUpdate = true;
    for (let k = this.rings.length - 1; k >= 0; k--) {
      const r = this.rings[k]; r.t += dt * 1.8;
      r.m.scale.setScalar(1 + r.t * r.maxR); r.m.material.opacity = Math.max(0, 0.9 * (1 - r.t));
      if (r.t >= 1) { this.scene.remove(r.m); r.m.geometry.dispose(); r.m.material.dispose(); this.rings.splice(k, 1); }
    }
  }

  setGlow(i, x, y, s) { this.groundMat.uniforms.uGlow.value[i].set(x, y, s, 0); }
  setBonus(v) { this.bonusTarget = v; }
  setCoins(list) { this.coins = list || []; }
  stepCoins(dt) {
    const u = this.groundMat.uniforms.uBonus; const tgt = this.bonusTarget || 0;
    u.value += (tgt - u.value) * Math.min(1, dt * 3);
    const cm = this.coinMesh, n = Math.min(this.coins.length, 900);
    for (let k = 0; k < n; k++) {
      const c = this.coins[k];
      const y = 1.3 + Math.sin(this.time * 3 + k) * 0.25 + (c.fly ? 0.8 : 0);
      this.tmpQ.setFromAxisAngle(this.tmpV.set(0, 1, 0), this.time * 3 + k * 0.7);
      this.tmpM.compose(this.tmpV.set(c.x, y, c.y), this.tmpQ, this.tmpS.set(1, 1, 1));
      cm.setMatrixAt(k, this.tmpM);
    }
    cm.count = n; cm.instanceMatrix.needsUpdate = true;
  }

  // ---------- camera + labels ----------
  setViewports(vps) { this.viewports = vps; }

  // view: {x, y, ang, zoom (visible short side in cells), lead}
  placeCamera(i, view, dt, snap = false) {
    const cam = this.cams[i], vp = this.viewports[i];
    const w = vp.w * this.W, h = vp.h * this.H;
    cam.aspect = w / h;
    const vis = view.zoom;
    const tanH = Math.tan(THREE.MathUtils.degToRad(cam.fov / 2));
    const portrait = w < h;
    let d = portrait ? vis / (2 * tanH * cam.aspect) : vis / (2 * tanH);
    const st = this.camState[i];
    const tx = view.x + Math.cos(view.ang || 0) * (view.lead || 0), ty = view.y + Math.sin(view.ang || 0) * (view.lead || 0);
    const k = snap ? 1 : 1 - Math.exp(-dt * 6);
    st.x += (tx - st.x) * k; st.y += (ty - st.y) * k; st.d += (d - st.d) * (snap ? 1 : 1 - Math.exp(-dt * 2.5));
    d = st.d;
    const elev = THREE.MathUtils.degToRad(view.elev || 62);
    const sh = this.shake[i]; this.shake[i] = Math.max(0, sh - dt * 2.2);
    const jx = (Math.random() - 0.5) * sh * 1.6, jy = (Math.random() - 0.5) * sh * 1.6;
    const orbit = view.orbit || 0;
    cam.position.set(st.x + jx + Math.sin(orbit) * Math.cos(elev) * d, Math.sin(elev) * d, st.y + jy + Math.cos(orbit) * Math.cos(elev) * d);
    cam.lookAt(st.x + jx, 0, st.y + jy);
    cam.updateProjectionMatrix();
  }

  updateLabels(list, myIds = []) {
    for (let i = 0; i < this.viewports.length; i++) {
      const cam = this.cams[i], vp = this.viewports[i], map = this.labels[i];
      const seen = new Set();
      for (const p of list) {
        if (!p.alive) continue;
        const g = this.meshes.get(p.id); if (!g) continue;
        let el = map.get(p.id);
        if (!el) { el = document.createElement('div'); el.className = 'plabel'; this.labelLayer.appendChild(el); map.set(p.id, el); el._t = ''; }
        const txt = (myIds.includes(p.id) ? (this.viewports.length > 1 ? p.name : 'Kamu') : p.name) + (p.hearts > 0 ? ' ❤' : '');
        if (el._t !== txt) { el.textContent = txt; el._t = txt; el.classList.toggle('me', myIds.includes(p.id)); }
        this.tmpV.set(g.userData.x, 3.6, g.userData.y).project(cam);
        const vis = this.tmpV.z < 1 && Math.abs(this.tmpV.x) < 1.1 && Math.abs(this.tmpV.y) < 1.1;
        el.style.display = vis ? '' : 'none';
        if (vis) {
          const sx = (vp.x + (this.tmpV.x * 0.5 + 0.5) * vp.w) * this.W, sy = (vp.y + (-this.tmpV.y * 0.5 + 0.5) * vp.h) * this.H;
          el.style.transform = `translate(${sx.toFixed(1)}px, ${sy.toFixed(1)}px) translate(-50%, -100%)`;
        }
        seen.add(p.id);
      }
      for (const [id, el] of map) if (!seen.has(id)) { el.remove(); map.delete(id); }
    }
    for (let i = this.viewports.length; i < this.labels.length; i++) { for (const el of this.labels[i].values()) el.remove(); this.labels[i].clear(); }
  }

  worldToScreen(x, y, h = 2, vpI = 0) {
    const cam = this.cams[vpI], vp = this.viewports[vpI] || this.viewports[0];
    this.tmpV.set(x, h, y).project(cam);
    return { x: (vp.x + (this.tmpV.x * 0.5 + 0.5) * vp.w) * this.W, y: (vp.y + (-this.tmpV.y * 0.5 + 0.5) * vp.h) * this.H, vis: this.tmpV.z < 1 };
  }

  render(dt) {
    this.time += dt;
    this.groundMat.uniforms.uTime.value = this.time;
    this.stepEffects(dt);
    this.stepCoins(dt);
    const r = this.r;
    if (this.viewports.length === 1) {
      r.setScissorTest(false); r.setViewport(0, 0, this.W, this.H); r.render(this.scene, this.cams[0]);
      return;
    }
    r.setScissorTest(true);
    this.viewports.forEach((vp, i) => {
      const x = vp.x * this.W, y = (1 - vp.y - vp.h) * this.H, w = vp.w * this.W, h = vp.h * this.H;
      r.setViewport(x, y, w, h); r.setScissor(x, y, w, h); r.render(this.scene, this.cams[i]);
    });
    r.setScissorTest(false);
  }

  clearAll() {
    for (const g of this.meshes.values()) this.scene.remove(g); this.meshes.clear();
    for (const m of this.puMeshes.values()) this.scene.remove(m); this.puMeshes.clear();
    this.parts = []; for (const r of this.rings) this.scene.remove(r.m); this.rings = [];
    this.coins = []; this.bonusTarget = 0; this.groundMat.uniforms.uBonus.value = 0;
    this.groundMat.uniforms.uGlow.value.forEach(v => v.set(0, 0, 0, 0));
    for (const map of this.labels) { for (const el of map.values()) el.remove(); map.clear(); }
    this.palData.fill(0); this.palTex.needsUpdate = true;
  }
}
