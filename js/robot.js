import * as THREE from './three.module.min.js';
import { RoundedBoxGeometry } from './RoundedBoxGeometry.js';
import { TEX, FX, pbr, rep } from './assets.js';
import { SKINS } from './data.js';
import { mergeGeometries } from './BufferGeometryUtils.js';

const GC = new Map();
function geo(key, make) { let g = GC.get(key); if (!g) { g = make(); GC.set(key, g); } return g; }
const rb = (w, h, d, r = 0.035) => geo(`rb${w},${h},${d},${r}`, () => new RoundedBoxGeometry(w, h, d, 3, Math.min(r, Math.min(w, h, d) / 2 - 0.002)));
const cy = (rt, rbm, h, s = 16) => geo(`cy${rt},${rbm},${h},${s}`, () => new THREE.CylinderGeometry(rt, rbm, h, s));
const sp = (r, s = 16) => geo(`sp${r},${s}`, () => new THREE.SphereGeometry(r, s, Math.max(8, s * 0.75 | 0)));
const co = (r, h, s = 12) => geo(`co${r},${h},${s}`, () => new THREE.ConeGeometry(r, h, s));
const to = (r, t, s = 24) => geo(`to${r},${t},${s}`, () => new THREE.TorusGeometry(r, t, 8, s));
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const UP = V(0, 1, 0);

let SHARED = null;
function shared() {
  if (SHARED) return SHARED;
  const dark = pbr('plate2', { color: '#4a4f56', metal: 1, rough: 0.75 });
  const joint = new THREE.MeshStandardMaterial({ color: '#1d2024', metalness: 1, roughness: 0.4, normalMap: TEX.plate2?.nor });
  const chrome = new THREE.MeshStandardMaterial({ color: '#cfd6dc', metalness: 1, roughness: 0.12 });
  const rubber = pbr('corr', { color: '#2a2c2f', metal: 0.3, rough: 1 });
  const hole = new THREE.MeshStandardMaterial({ color: '#08090a', metalness: 0.5, roughness: 0.9 });
  const cable = new THREE.MeshStandardMaterial({ color: '#141518', metalness: 0.2, roughness: 0.6 });
  const hazard = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d');
    g.fillStyle = '#1b1b1b'; g.fillRect(0, 0, 64, 64); g.fillStyle = '#f2b705';
    for (let i = -64; i < 128; i += 22) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + 11, 0); g.lineTo(i + 11 - 64, 64); g.lineTo(i - 64, 64); g.fill(); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    return new THREE.MeshStandardMaterial({ map: t, metalness: 0.3, roughness: 0.7 });
  })();
  SHARED = { dark, joint, chrome, rubber, hole, cable, hazard };
  return SHARED;
}

export function robotMats(cfg) {
  const S = shared();
  const skin = SKINS.find(s => s.id === cfg.skin) || SKINS[0];
  const c1 = skin.fixed || cfg.c1 || '#e8eaed';
  let pri;
  if (skin.tex === 'carbon') {
    pri = new THREE.MeshStandardMaterial({ map: rep(TEX.carbon?.map, 3), normalMap: rep(TEX.carbon?.nor, 3), color: c1, metalness: skin.metal, roughness: skin.rough });
  } else if (skin.tex === 'lava') {
    pri = new THREE.MeshStandardMaterial({ map: TEX.lava?.map, emissiveMap: TEX.lava?.map, emissive: '#ff5a1a', emissiveIntensity: 1.3, color: '#6a5a55', metalness: 0.3, roughness: 0.8 });
  } else pri = pbr(skin.tex, { color: c1, metal: skin.metal, rough: skin.rough });
  if (skin.ghost) { pri.transparent = true; pri.opacity = 0.5; pri.envMapIntensity = 2.2; }
  const sec = pbr('plate2', { color: cfg.c2 || '#3b4148', metal: 0.95, rough: 0.8 });
  const c3 = cfg.c3 || '#18b6c9';
  const glow = new THREE.MeshStandardMaterial({ color: '#000', emissive: c3, emissiveIntensity: 3.2 });
  const glass = new THREE.MeshStandardMaterial({ color: '#0a0e12', metalness: 0.9, roughness: 0.06, emissive: c3, emissiveIntensity: 0.18, transparent: true, opacity: 0.85 });
  pri.userData.baseEm = pri.emissive.clone(); pri.userData.baseEi = pri.emissiveIntensity;
  sec.userData.baseEm = sec.emissive.clone(); sec.userData.baseEi = 1;
  return { ...S, pri, sec, glow, glass, c3: new THREE.Color(c3), skin };
}

// ---------- helpers ----------
function m(parent, g, mat, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
  const o = new THREE.Mesh(g, mat); o.position.set(x, y, z); o.rotation.set(rx, ry, rz);
  o.castShadow = true; o.receiveShadow = true; parent.add(o); return o;
}
function grp(parent, x = 0, y = 0, z = 0) { const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g); return g; }
function piston(parent, a, b, M, r = 0.035) {
  const d = b.clone().sub(a), L = d.length(), mid = a.clone().add(b).multiplyScalar(0.5);
  const g = grp(parent, mid.x, mid.y, mid.z); g.quaternion.setFromUnitVectors(UP, d.normalize());
  m(g, cy(r * 1.35, r * 1.35, L * 0.55), M.dark, 0, L * 0.2);
  m(g, cy(r * 0.7, r * 0.7, L * 0.6), M.chrome, 0, -L * 0.18);
  m(g, sp(r * 1.4, 8), M.joint, 0, L / 2); m(g, sp(r * 1.4, 8), M.joint, 0, -L / 2);
  return g;
}
function cable(parent, pts, M, r = 0.022) {
  const c = new THREE.CatmullRomCurve3(pts.map(p => V(...p)));
  return m(parent, new THREE.TubeGeometry(c, 12, r, 6, false), M.cable);
}
function vent(parent, M, x, y, z, w, h, n, ry = 0) {
  const g = grp(parent, x, y, z); g.rotation.y = ry;
  m(g, rb(w + 0.03, h + 0.03, 0.04, 0.01), M.hole, 0, 0, -0.01);
  for (let i = 0; i < n; i++) m(g, rb(w, h / n * 0.55, 0.035, 0.008), M.dark, 0, -h / 2 + (i + 0.5) * h / n, 0.012, -0.5);
  return g;
}
function bolts(parent, M, pts, r = 0.018, axis = 'z') {
  for (const p of pts) { const b = m(parent, cy(r, r, 0.02, 6), M.chrome, ...p); if (axis === 'z') b.rotation.x = Math.PI / 2; else if (axis === 'x') b.rotation.z = Math.PI / 2; }
}
function glowSprite(parent, M, x, y, z, s = 0.25, op = 0.9) {
  const mat = new THREE.SpriteMaterial({ map: FX.glow, color: M.c3, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: op });
  const sp_ = new THREE.Sprite(mat); sp_.position.set(x, y, z); sp_.scale.set(s, s, s); parent.add(sp_); return sp_;
}

// ---------- LEGS ----------
function legChain(R, s, P) {
  const M = R.M; const k = P.k, L = P.l;
  const hip = grp(R.hips, s * 0.2 * k, -0.04, 0);
  m(hip, cy(0.1 * k, 0.1 * k, 0.2 * k), M.joint, 0, 0, 0, 0, 0, Math.PI / 2);
  m(hip, cy(0.055 * k, 0.055 * k, 0.24 * k, 8), M.chrome, s * 0.02, 0, 0, 0, 0, Math.PI / 2);
  m(hip, rb(0.23 * k, 0.48 * L, 0.28 * k, 0.05), M.pri, 0, -0.28 * L, 0);
  m(hip, rb(0.05, 0.34 * L, 0.2 * k, 0.02), M.sec, s * 0.13 * k, -0.27 * L, 0);
  m(hip, rb(0.16 * k, 0.12, 0.06), M.dark, 0, -0.16 * L, 0.14 * k);
  bolts(hip, M, [[s * 0.16 * k, -0.15 * L, 0.06], [s * 0.16 * k, -0.38 * L, 0.06]], 0.016, 'x');
  piston(hip, V(-s * 0.08 * k, -0.08, -0.13 * k), V(-s * 0.08 * k, -0.5 * L, -0.12 * k), M, 0.028 * k);
  const knee = grp(hip, 0, -0.56 * L, 0);
  m(knee, cy(0.11 * k, 0.11 * k, 0.24 * k), M.joint, 0, 0, 0, 0, 0, Math.PI / 2);
  m(knee, rb(0.2 * k, 0.2, 0.1, 0.04), M.pri, 0, 0.03, 0.13 * k, -0.25);
  m(knee, cy(0.03, 0.03, 0.02, 8), M.glow, 0, 0.03, 0.185 * k, Math.PI / 2 - 0.25);
  const sl = (P.shin || 0.5) * L;
  m(knee, rb(0.25 * k, sl * 0.9, 0.29 * k, 0.05), M.pri, 0, -sl * 0.52, -0.01);
  m(knee, rb(0.19 * k, sl * 0.62, 0.06, 0.02), M.sec, 0, -sl * 0.48, 0.15 * k);
  vent(knee, M, 0, -sl * 0.75, 0.16 * k + 0.02, 0.12 * k, 0.1, 3);
  m(knee, rb(0.03, sl * 0.5, 0.03, 0.01), M.glow, s * 0.13 * k, -sl * 0.45, 0.08);
  piston(knee, V(0, -0.06, -0.16 * k), V(0, -sl * 0.85, -0.14 * k), M, 0.03 * k);
  cable(knee, [[s * 0.1 * k, 0.05, -0.1], [s * 0.16 * k, -sl * 0.4, -0.12], [s * 0.1 * k, -sl * 0.9, -0.08]], M);
  const ank = grp(knee, 0, -sl, 0);
  m(ank, sp(0.085 * k, 12), M.joint);
  if (P.claw) {
    m(ank, rb(0.22 * k, 0.1, 0.22, 0.03), M.sec, 0, -0.07, 0.0);
    for (const a of [-0.45, 0, 0.45]) { const t = grp(ank, Math.sin(a) * 0.1, -0.08, 0.08); t.rotation.y = a; m(t, rb(0.07, 0.07, 0.26, 0.02), M.dark, 0, 0, 0.12); m(t, co(0.04, 0.12, 6), M.chrome, 0, -0.01, 0.29, Math.PI / 2); }
    const sp2 = grp(ank, 0, -0.06, -0.12); m(sp2, rb(0.06, 0.06, 0.2, 0.02), M.dark, 0, 0, -0.06, 0.3);
  } else {
    m(ank, rb(0.28 * k, 0.12, 0.44 * (P.footL || 1), 0.035), M.sec, 0, -0.085, 0.06);
    m(ank, rb(0.26 * k, 0.09, 0.15, 0.035), M.pri, 0, -0.1, 0.3 * (P.footL || 1), 0.12);
    m(ank, rb(0.22 * k, 0.1, 0.12, 0.03), M.dark, 0, -0.095, -0.17);
    m(ank, rb(0.3 * k, 0.03, 0.46 * (P.footL || 1), 0.012), M.rubber, 0, -0.145, 0.07);
    m(ank, rb(0.2 * k, 0.05, 0.05, 0.015), M.hazard, 0, -0.06, 0.23);
  }
  if (P.restHip) hip.rotation.x = P.restHip; if (P.restKnee) knee.rotation.x = P.restKnee; if (P.restAnk) ank.rotation.x = P.restAnk;
  return { hip, knee, ank };
}

function buildLegs(R, type) {
  const M = R.M; const h = R.hips;
  m(h, rb(0.62, 0.22, 0.4, 0.06), M.sec, 0, 0.02, 0);
  m(h, rb(0.3, 0.16, 0.12, 0.03), M.pri, 0, 0.0, 0.21, 0.15);
  m(h, rb(0.66, 0.05, 0.42, 0.015), M.hazard, 0, 0.13, 0);
  R.legType = type;
  if (type === 'hover') {
    const b = grp(h, 0, -0.18, 0); R.hoverBase = b;
    const prof = [V(0.05, 0.25, 0), V(0.42, 0.2, 0), V(0.52, 0.0, 0), V(0.4, -0.22, 0), V(0.22, -0.3, 0)].map(p => new THREE.Vector2(p.x, p.y));
    m(b, geo('hoverlathe', () => new THREE.LatheGeometry(prof, 24)), M.pri);
    m(b, to(0.47, 0.035), M.glow, 0, 0.02, 0, Math.PI / 2);
    m(b, cy(0.2, 0.26, 0.12), M.dark, 0, -0.32);
    const disc = m(b, cy(0.19, 0.19, 0.02), M.glow, 0, -0.39); disc.castShadow = false;
    R.thrust = [glowSprite(b, M, 0, -0.55, 0, 0.9, 0.85)];
    for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + Math.PI / 4; const f = grp(b, Math.sin(a) * 0.45, -0.05, Math.cos(a) * 0.45); f.rotation.y = a; m(f, rb(0.05, 0.3, 0.22, 0.02), M.sec, 0, -0.1, 0.05, 0.3); }
    R.hipY = 1.05; return;
  }
  if (type === 'tread') {
    R.wheels = []; R.belts = [];
    for (const s of [-1, 1]) {
      const t = grp(h, s * 0.42, -0.62, 0);
      const beltMat = M.rubber.clone(); beltMat.map = rep(TEX.corr?.map, 1, 3); beltMat.normalMap = rep(TEX.corr?.nor, 1, 3); beltMat.color.set('#55585c');
      R.belts.push(beltMat);
      m(t, rb(0.32, 0.46, 1.15, 0.2), beltMat);
      m(t, rb(0.34, 0.28, 0.9, 0.05), M.pri, 0, 0.17, 0);
      m(t, rb(0.36, 0.06, 0.92, 0.02), M.hazard, 0, 0.32, 0);
      for (let i = 0; i < 4; i++) { const w = m(t, cy(0.16, 0.16, 0.06, 14), M.sec, s * 0.17, -0.03, -0.38 + i * 0.25, 0, 0, Math.PI / 2); R.wheels.push(w); m(w, cy(0.05, 0.05, 0.08, 6), M.chrome); }
      m(t, rb(0.1, 0.3, 0.1, 0.02), M.dark, -s * 0.12, 0.42, 0);
    }
    m(h, rb(0.7, 0.22, 0.6, 0.05), M.dark, 0, -0.18, 0);
    R.hipY = 0.98; return;
  }
  if (type === 'spider') {
    const P = { k: 0.85, l: 0.95, shin: 0.75, claw: true, restHip: -1.05, restKnee: 1.95, restAnk: -0.9 };
    m(h, rb(0.8, 0.26, 0.8, 0.1), M.pri, 0, 0.02, 0); m(h, sp(0.16, 12), M.glow, 0, -0.1, 0);
    const legs = [];
    for (const [x, z, ry] of [[-0.32, 0.3, -0.75], [0.32, 0.3, 0.75], [-0.32, -0.3, -2.4], [0.32, -0.3, 2.4]]) {
      const c = legChain(R, x < 0 ? -1 : 1, P); c.hip.position.set(x, -0.02, z); c.hip.rotation.order = 'YXZ'; c.hip.rotation.y = ry; legs.push(c);
    }
    Object.assign(R.j, { hipL: legs[0].hip, hipR: legs[1].hip, knL: legs[0].knee, knR: legs[1].knee, anL: legs[0].ank, anR: legs[1].ank });
    R.extraLegs = [legs[3], legs[2]];
    R.legRest = { hip: P.restHip, knee: P.restKnee, ank: P.restAnk };
    R.hips.updateMatrixWorld(true); const box = new THREE.Box3(); for (const l of legs) box.expandByObject(l.hip);
    R.hipY = -(box.min.y - R.hips.getWorldPosition(V(0, 0, 0)).y) - 0.005; return;
  }
  const P = type === 'heavy' ? { k: 1.45, l: 1.0, shin: 0.5, footL: 1.2 }
    : type === 'raptor' ? { k: 1.0, l: 1.0, shin: 0.66, claw: true, restHip: -0.6, restKnee: 1.3, restAnk: -0.7 }
      : { k: 1, l: 1, shin: 0.5 };
  if (type === 'heavy') { m(h, rb(0.8, 0.26, 0.48, 0.06), M.pri, 0, 0.02, 0); }
  const L = legChain(R, -1, P), Rr = legChain(R, 1, P);
  Object.assign(R.j, { hipL: L.hip, hipR: Rr.hip, knL: L.knee, knR: Rr.knee, anL: L.ank, anR: Rr.ank });
  R.legRest = { hip: P.restHip || 0, knee: P.restKnee || 0, ank: P.restAnk || 0 };
  R.hips.updateMatrixWorld(true);
  const box = new THREE.Box3();
  for (const leg of [L.hip, Rr.hip]) box.expandByObject(leg);
  R.hips.parent.updateMatrixWorld(true);
  R.hipY = -(box.min.y - R.hips.getWorldPosition(V(0, 0, 0)).y) - 0.005;
}

// ---------- BODY ----------
function buildBody(R, type) {
  const M = R.M, t = R.torso;
  const A = { shX: 0.52, shY: 0.84, neckY: 1.0, backZ: -0.3, chestY: 0.72, armK: 1 };
  m(t, cy(0.2, 0.25, 0.2, 16), M.joint, 0, 0.08);
  m(t, to(0.22, 0.03, 20), M.chrome, 0, 0.12, 0, Math.PI / 2);
  const coreLight = (x, y, z, r = 0.08) => { m(t, cy(r, r, 0.05, 16), M.glow, x, y, z, Math.PI / 2); m(t, to(r + 0.02, 0.02, 16), M.chrome, x, y, z + 0.01); R.coreGlow = glowSprite(t, M, x, y, z + 0.06, r * 5, 0.75); };
  if (type === 'heavy' || type === 'spiked') {
    Object.assign(A, { shX: 0.7, shY: 0.95, neckY: 1.16, backZ: -0.37, chestY: 0.8, armK: 1.2 });
    m(t, rb(0.6, 0.28, 0.42, 0.05), M.sec, 0, 0.32);
    for (let i = 0; i < 3; i++) m(t, rb(0.5, 0.05, 0.05, 0.015), M.dark, 0, 0.24 + i * 0.07, 0.21);
    m(t, rb(1.14, 0.62, 0.66, 0.1), M.pri, 0, 0.8);
    m(t, rb(0.5, 0.36, 0.1, 0.04), M.pri, -0.27, 0.84, 0.33, 0, 0.3);
    m(t, rb(0.5, 0.36, 0.1, 0.04), M.pri, 0.27, 0.84, 0.33, 0, -0.3);
    m(t, rb(0.24, 0.2, 0.1, 0.03), M.dark, 0, 0.62, 0.32);
    coreLight(0, 0.62, 0.38, 0.07);
    vent(t, M, -0.58, 0.78, 0, 0.26, 0.24, 4, -Math.PI / 2); vent(t, M, 0.58, 0.78, 0, 0.26, 0.24, 4, Math.PI / 2);
    m(t, rb(0.8, 0.46, 0.14, 0.04), M.sec, 0, 0.82, -0.36);
    m(t, rb(0.5, 0.12, 0.36, 0.03), M.dark, 0, 1.12, 0);
    bolts(t, M, [[-0.42, 1.0, 0.33], [0.42, 1.0, 0.33], [-0.42, 0.6, 0.33], [0.42, 0.6, 0.33]]);
    if (type === 'spiked') {
      for (const [x, y, z, rx, rz] of [[-0.45, 1.12, 0.1, 0, 0.5], [0.45, 1.12, 0.1, 0, -0.5], [0, 0.95, -0.44, -1.2, 0], [-0.25, 0.75, -0.44, -1.3, 0.3], [0.25, 0.75, -0.44, -1.3, -0.3], [0, 0.6, -0.42, -1.4, 0]])
        m(t, co(0.07, 0.3, 8), M.chrome, x, y, z, rx, 0, rz);
      for (const s of [-1, 1]) m(t, co(0.05, 0.22, 8), M.chrome, s * 0.3, 0.98, 0.36, 1.2, 0, 0);
    }
  } else if (type === 'slim') {
    Object.assign(A, { shX: 0.42, shY: 0.78, neckY: 0.94, backZ: -0.25, chestY: 0.66, armK: 0.9 });
    m(t, rb(0.32, 0.3, 0.26, 0.04), M.sec, 0, 0.32);
    m(t, rb(0.66, 0.42, 0.42, 0.08), M.pri, 0, 0.68);
    m(t, rb(0.28, 0.3, 0.08, 0.03), M.sec, -0.15, 0.7, 0.21, 0, 0.35, 0.15);
    m(t, rb(0.28, 0.3, 0.08, 0.03), M.sec, 0.15, 0.7, 0.21, 0, -0.35, -0.15);
    m(t, rb(0.04, 0.34, 0.03, 0.01), M.glow, 0, 0.66, 0.23);
    R.coreGlow = glowSprite(t, M, 0, 0.66, 0.26, 0.35, 0.6);
    m(t, rb(0.36, 0.08, 0.26, 0.03), M.dark, 0, 0.92, 0);
    m(t, rb(0.5, 0.36, 0.1, 0.03), M.dark, 0, 0.7, -0.24);
  } else if (type === 'tank') {
    Object.assign(A, { shX: 0.66, shY: 0.9, neckY: 1.1, backZ: -0.45, chestY: 0.76, armK: 1.15 });
    m(t, rb(0.7, 0.3, 0.5, 0.05), M.sec, 0, 0.32);
    m(t, rb(1.02, 0.58, 0.82, 0.07), M.pri, 0, 0.76);
    m(t, rb(1.06, 0.06, 0.84, 0.015), M.hazard, 0, 0.5);
    vent(t, M, 0, 0.78, 0.42, 0.5, 0.26, 5);
    for (const s of [-1, 1]) { m(t, rb(0.12, 0.42, 0.7, 0.03), M.sec, s * 0.56, 0.72, 0); bolts(t, M, [[s * 0.63, 0.86, 0.2], [s * 0.63, 0.86, -0.2], [s * 0.63, 0.6, 0.2], [s * 0.63, 0.6, -0.2]], 0.02, 'x'); }
    for (const s of [-1, 1]) { m(t, cy(0.07, 0.08, 0.5, 10), M.dark, s * 0.25, 1.0, -0.46); m(t, cy(0.075, 0.075, 0.05, 10), M.hole, s * 0.25, 1.26, -0.46); }
    m(t, rb(0.46, 0.12, 0.4, 0.03), M.dark, 0, 1.08, 0);
    coreLight(0, 1.0, 0.42, 0.05);
  } else if (type === 'stealth') {
    Object.assign(A, { shX: 0.5, shY: 0.82, neckY: 0.98, backZ: -0.28, chestY: 0.7, armK: 0.95 });
    m(t, rb(0.34, 0.3, 0.28, 0.03), M.sec, 0, 0.3);
    const c1 = m(t, geo('stealthC', () => new THREE.CylinderGeometry(0.42, 0.24, 0.56, 6, 1)), M.pri, 0, 0.72, 0); c1.scale.set(1.05, 1, 0.7); c1.rotation.y = Math.PI / 6;
    m(t, geo('stealthT', () => new THREE.CylinderGeometry(0.3, 0.42, 0.14, 6, 1)), M.sec, 0, 1.04, 0).scale.set(1, 1, 0.7);
    for (const s2 of [-1, 1]) { m(t, rb(0.03, 0.4, 0.03, 0.01), M.glow, s2 * 0.18, 0.72, 0.27, 0.2, 0, s2 * 0.3); m(t, rb(0.04, 0.42, 0.3, 0.01), M.dark, s2 * 0.18, 0.8, -0.3, 0.5, 0, s2 * 0.4); }
    R.coreGlow = glowSprite(t, M, 0, 0.7, 0.3, 0.35, 0.6);
  } else if (type === 'cockpit') {
    Object.assign(A, { shX: 0.6, shY: 0.88, neckY: 1.12, backZ: -0.36, chestY: 0.76, armK: 1.08 });
    m(t, rb(0.56, 0.28, 0.4, 0.05), M.sec, 0, 0.3);
    m(t, rb(0.98, 0.6, 0.66, 0.1), M.pri, 0, 0.76, -0.02);
    m(t, rb(0.62, 0.42, 0.08, 0.03), M.dark, 0, 0.78, 0.3);
    const cg = m(t, geo('canopy', () => new THREE.SphereGeometry(0.3, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2)), M.glass, 0, 0.78, 0.31, Math.PI / 2); cg.scale.set(1, 0.55, 0.65); cg.castShadow = false;
    m(t, rb(0.18, 0.2, 0.12, 0.04), M.sec, 0, 0.74, 0.34);
    m(t, sp(0.06, 10), M.glow, 0, 0.88, 0.36); R.coreGlow = glowSprite(t, M, 0, 0.88, 0.42, 0.4, 0.6);
    m(t, to(0.3, 0.025, 24), M.chrome, 0, 0.78, 0.33);
    vent(t, M, -0.5, 0.76, 0, 0.24, 0.24, 4, -Math.PI / 2); vent(t, M, 0.5, 0.76, 0, 0.24, 0.24, 4, Math.PI / 2);
    m(t, rb(0.7, 0.44, 0.14, 0.04), M.sec, 0, 0.78, -0.38);
    m(t, rb(0.44, 0.12, 0.34, 0.03), M.dark, 0, 1.08, 0);
  } else { // standard / reactor
    m(t, rb(0.46, 0.26, 0.34, 0.04), M.sec, 0, 0.3);
    for (let i = 0; i < 2; i++) m(t, rb(0.4, 0.04, 0.04, 0.012), M.dark, 0, 0.25 + i * 0.08, 0.17);
    m(t, rb(0.84, 0.5, 0.54, 0.08), M.pri, 0, 0.72);
    m(t, rb(0.34, 0.3, 0.08, 0.03), M.pri, -0.2, 0.76, 0.28, 0, 0.28);
    m(t, rb(0.34, 0.3, 0.08, 0.03), M.pri, 0.2, 0.76, 0.28, 0, -0.28);
    vent(t, M, -0.43, 0.72, 0.02, 0.2, 0.2, 3, -Math.PI / 2); vent(t, M, 0.43, 0.72, 0.02, 0.2, 0.2, 3, Math.PI / 2);
    m(t, rb(0.6, 0.38, 0.12, 0.04), M.sec, 0, 0.74, -0.3);
    m(t, rb(0.4, 0.1, 0.3, 0.03), M.dark, 0, 0.99, 0);
    bolts(t, M, [[-0.33, 0.9, 0.27], [0.33, 0.9, 0.27]]);
    if (type === 'reactor') {
      m(t, cy(0.17, 0.17, 0.1, 24), M.dark, 0, 0.7, 0.3, Math.PI / 2);
      m(t, sp(0.12, 16), M.glow, 0, 0.7, 0.34);
      const ring = grp(t, 0, 0.7, 0.36); R.spins.push({ o: ring, ax: 'z', sp: 2.5 });
      m(ring, to(0.2, 0.025, 28), M.chrome);
      for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; m(ring, rb(0.05, 0.05, 0.05, 0.01), M.glow, Math.cos(a) * 0.2, Math.sin(a) * 0.2, 0); }
      R.coreGlow = glowSprite(t, M, 0, 0.7, 0.45, 0.8, 0.8);
      for (const s of [-1, 1]) cable(t, [[s * 0.15, 0.55, 0.3], [s * 0.3, 0.45, 0.22], [s * 0.35, 0.3, 0.1]], M, 0.025);
    } else coreLight(0, 0.62, 0.3, 0.07);
  }
  return A;
}

// ---------- HEAD ----------
function buildHead(R, type) {
  const M = R.M, h = R.j.head;
  m(h, cy(0.08, 0.1, 0.14, 10), M.joint, 0, 0.04);
  for (const s of [-1, 1]) cable(h, [[s * 0.08, 0.02, -0.06], [s * 0.12, 0.08, -0.1], [s * 0.1, 0.16, -0.12]], M, 0.018);
  const eyes = [];
  if (type === 'cyclops') {
    const s = m(h, sp(0.24, 20), M.pri, 0, 0.27, 0); s.scale.set(1, 0.9, 1);
    m(h, rb(0.46, 0.1, 0.4, 0.04), M.sec, 0, 0.16, 0);
    m(h, cy(0.12, 0.13, 0.1, 20), M.dark, 0, 0.28, 0.2, Math.PI / 2);
    m(h, cy(0.08, 0.08, 0.04, 20), M.glow, 0, 0.28, 0.25, Math.PI / 2);
    m(h, to(0.11, 0.015, 20), M.chrome, 0, 0.28, 0.255);
    eyes.push(glowSprite(h, M, 0, 0.28, 0.32, 0.45));
    for (const s2 of [-1, 1]) { m(h, cy(0.06, 0.06, 0.08, 10), M.sec, s2 * 0.24, 0.27, 0, 0, 0, Math.PI / 2); m(h, cy(0.012, 0.012, 0.22, 6), M.chrome, s2 * 0.18, 0.48, -0.05, 0, 0, s2 * 0.3); }
  } else if (type === 'knight') {
    m(h, rb(0.4, 0.4, 0.44, 0.1), M.pri, 0, 0.27, 0);
    m(h, rb(0.34, 0.05, 0.05, 0.01), M.glow, 0, 0.3, 0.22);
    eyes.push(glowSprite(h, M, 0, 0.3, 0.26, 0.4, 0.7));
    m(h, rb(0.06, 0.16, 0.05, 0.01), M.dark, 0, 0.17, 0.22);
    for (let i = -2; i <= 2; i++) m(h, rb(0.03, 0.08, 0.02, 0.005), M.hole, i * 0.05, 0.16, 0.225);
    m(h, rb(0.05, 0.16, 0.5, 0.02), M.sec, 0, 0.52, -0.02);
    m(h, rb(0.44, 0.1, 0.46, 0.04), M.sec, 0, 0.11, -0.01);
    for (const s of [-1, 1]) m(h, cy(0.05, 0.05, 0.04, 10), M.chrome, s * 0.21, 0.28, 0, 0, 0, Math.PI / 2);
  } else if (type === 'samurai') {
    m(h, rb(0.36, 0.34, 0.4, 0.08), M.dark, 0, 0.25, 0);
    m(h, rb(0.48, 0.12, 0.48, 0.05), M.pri, 0, 0.42, -0.02, -0.08);
    m(h, rb(0.5, 0.08, 0.3, 0.03), M.pri, 0, 0.32, -0.16, 0.4);
    m(h, rb(0.3, 0.13, 0.08, 0.03), M.sec, 0, 0.14, 0.2, 0.2);
    for (const s of [-1, 1]) {
      const horn = grp(h, s * 0.1, 0.46, 0.18); horn.rotation.set(-0.3, 0, -s * 0.55);
      m(horn, rb(0.04, 0.36, 0.06, 0.015), M.chrome, 0, 0.18, 0);
      m(horn, co(0.03, 0.1, 6), M.chrome, 0, 0.41, 0);
      m(h, rb(0.08, 0.035, 0.03, 0.008), M.glow, s * 0.08, 0.26, 0.2, 0, 0, s * -0.25);
      eyes.push(glowSprite(h, M, s * 0.08, 0.26, 0.24, 0.22));
    }
    m(h, sp(0.04, 10), M.glow, 0, 0.48, 0.24);
  } else if (type === 'dome') {
    m(h, cy(0.27, 0.24, 0.14, 24), M.pri, 0, 0.14);
    m(h, to(0.27, 0.03, 24), M.chrome, 0, 0.21, 0, Math.PI / 2);
    const g = m(h, geo('dome', () => new THREE.SphereGeometry(0.26, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2)), M.glass, 0, 0.21, 0); g.castShadow = false;
    const brain = m(h, sp(0.14, 14), M.glow, 0, 0.3, 0); brain.scale.set(1, 0.75, 1.1);
    R.spins.push({ o: brain, ax: 'y', sp: 1.2 });
    eyes.push(glowSprite(h, M, 0, 0.3, 0, 0.6, 0.6));
    m(h, rb(0.3, 0.06, 0.04, 0.01), M.glow, 0, 0.13, 0.25);
    for (const s of [-1, 1]) m(h, cy(0.05, 0.07, 0.1, 10), M.sec, s * 0.28, 0.14, 0, 0, 0, Math.PI / 2);
  } else if (type === 'hunter') {
    m(h, rb(0.36, 0.28, 0.46, 0.06), M.pri, 0, 0.24, -0.02);
    m(h, rb(0.3, 0.12, 0.22, 0.04), M.sec, 0, 0.13, 0.14, 0.3);
    for (const s of [-1, 1]) {
      m(h, cy(0.075, 0.08, 0.14, 16), M.dark, s * 0.1, 0.27, 0.22, Math.PI / 2);
      m(h, cy(0.055, 0.055, 0.02, 16), M.glow, s * 0.1, 0.27, 0.3, Math.PI / 2);
      eyes.push(glowSprite(h, M, s * 0.1, 0.27, 0.34, 0.25));
    }
    m(h, cy(0.03, 0.03, 0.1, 8), M.dark, 0.2, 0.36, -0.1, 0, 0, Math.PI / 2);
    m(h, cy(0.008, 0.008, 0.4, 6), M.chrome, 0.24, 0.55, -0.12, 0, 0, -0.1);
    m(h, sp(0.02, 6), M.glow, 0.26, 0.75, -0.12);
  } else if (type === 'skull') {
    const s = m(h, sp(0.25, 20), M.pri, 0, 0.3, -0.02); s.scale.set(0.95, 0.95, 1.05);
    m(h, rb(0.32, 0.16, 0.24, 0.05), M.sec, 0, 0.13, 0.08);
    for (const x of [-1, 1]) { m(h, sp(0.07, 10), M.hole, x * 0.09, 0.32, 0.19); m(h, sp(0.035, 8), M.glow, x * 0.09, 0.32, 0.22); eyes.push(glowSprite(h, M, x * 0.09, 0.32, 0.25, 0.3)); }
    for (let i = -2; i <= 2; i++) m(h, rb(0.035, 0.07, 0.03, 0.008), M.chrome, i * 0.05, 0.09, 0.2);
    for (const x of [-1, 1]) m(h, co(0.05, 0.3, 8), M.chrome, x * 0.2, 0.52, -0.04, -0.2, 0, -x * 0.6);
  } else if (type === 'mantis') {
    m(h, rb(0.3, 0.2, 0.46, 0.06), M.pri, 0, 0.22, 0.02, -0.15);
    m(h, rb(0.22, 0.12, 0.3, 0.04), M.sec, 0, 0.34, -0.06, 0.1);
    for (const s2 of [-1, 1]) {
      const e = m(h, sp(0.11, 14), M.glow, s2 * 0.15, 0.27, 0.16); e.scale.set(0.8, 1, 1.3);
      m(h, to(0.1, 0.015, 14), M.chrome, s2 * 0.15, 0.27, 0.16, 0, s2 * 0.9, 0);
      eyes.push(glowSprite(h, M, s2 * 0.17, 0.27, 0.26, 0.3));
      const md = grp(h, s2 * 0.08, 0.12, 0.24); md.rotation.set(0.3, -s2 * 0.4, 0); m(md, co(0.035, 0.22, 6), M.chrome, 0, 0, 0.08, Math.PI / 2);
      cable(h, [[s2 * 0.06, 0.34, 0.08], [s2 * 0.18, 0.6, 0.0], [s2 * 0.32, 0.72, -0.2]], { cable: M.dark }, 0.012);
    }
  } else if (type === 'gladiator') {
    const d = m(h, sp(0.24, 20), M.pri, 0, 0.27, 0); d.scale.set(0.95, 1, 1);
    m(h, rb(0.36, 0.22, 0.08, 0.03), M.dark, 0, 0.22, 0.2);
    for (let i = -3; i <= 3; i++) m(h, rb(0.022, 0.2, 0.03, 0.006), M.chrome, i * 0.045, 0.22, 0.24);
    for (let i = 0; i < 7; i++) { const a = -0.9 + i * 0.3; m(h, rb(0.05, 0.14, 0.09, 0.02), i % 2 ? M.glow : M.sec, 0, 0.27 + Math.cos(a) * 0.27, Math.sin(a) * 0.27, a); }
    eyes.push(glowSprite(h, M, 0, 0.24, 0.26, 0.3, 0.6));
    for (const s2 of [-1, 1]) m(h, rb(0.06, 0.22, 0.2, 0.02), M.sec, s2 * 0.22, 0.2, 0.06);
  } else if (type === 'turret') {
    m(h, cy(0.26, 0.28, 0.24, 20), M.pri, 0, 0.2);
    m(h, cy(0.18, 0.26, 0.1, 20), M.sec, 0, 0.37);
    m(h, cy(0.08, 0.08, 0.04, 12), M.dark, 0.08, 0.43, -0.05);
    m(h, cy(0.05, 0.055, 0.5, 12), M.dark, 0, 0.24, 0.42, Math.PI / 2);
    m(h, cy(0.065, 0.065, 0.06, 12), M.chrome, 0, 0.24, 0.66, Math.PI / 2);
    m(h, rb(0.16, 0.06, 0.04, 0.01), M.glow, -0.12, 0.26, 0.26, 0, 0.3);
    eyes.push(glowSprite(h, M, -0.12, 0.26, 0.3, 0.22));
    m(h, rb(0.05, 0.16, 0.05, 0.01), M.dark, -0.15, 0.5, -0.05); m(h, rb(0.08, 0.05, 0.1, 0.01), M.glass, -0.15, 0.6, 0);
  } else if (type === 'owl') {
    m(h, rb(0.46, 0.38, 0.38, 0.14), M.pri, 0, 0.25, 0);
    m(h, rb(0.48, 0.12, 0.4, 0.05), M.sec, 0, 0.42, -0.01);
    for (const s2 of [-1, 1]) {
      m(h, cy(0.11, 0.12, 0.08, 20), M.dark, s2 * 0.11, 0.26, 0.18, Math.PI / 2);
      m(h, to(0.1, 0.02, 20), M.chrome, s2 * 0.11, 0.26, 0.225);
      m(h, cy(0.065, 0.065, 0.02, 20), M.glow, s2 * 0.11, 0.26, 0.225, Math.PI / 2);
      eyes.push(glowSprite(h, M, s2 * 0.11, 0.26, 0.27, 0.32));
      m(h, co(0.06, 0.2, 6), M.sec, s2 * 0.17, 0.52, -0.02, 0, 0, -s2 * 0.35);
    }
    m(h, co(0.04, 0.1, 6), M.chrome, 0, 0.15, 0.22, Math.PI / 1.6);
  } else { // visor
    m(h, rb(0.42, 0.36, 0.42, 0.09), M.pri, 0, 0.24, 0);
    m(h, rb(0.38, 0.1, 0.06, 0.03), M.glass, 0, 0.28, 0.2);
    m(h, rb(0.32, 0.03, 0.02, 0.008), M.glow, 0, 0.28, 0.235);
    eyes.push(glowSprite(h, M, 0, 0.28, 0.27, 0.38, 0.7));
    m(h, rb(0.26, 0.1, 0.06, 0.02), M.sec, 0, 0.12, 0.2);
    for (let i = -1; i <= 1; i++) m(h, rb(0.05, 0.05, 0.02, 0.008), M.hole, i * 0.07, 0.12, 0.232);
    for (const s of [-1, 1]) { m(h, cy(0.08, 0.08, 0.06, 14), M.sec, s * 0.22, 0.24, 0, 0, 0, Math.PI / 2); m(h, cy(0.04, 0.04, 0.07, 10), M.glow, s * 0.22, 0.24, 0, 0, 0, Math.PI / 2); }
    m(h, cy(0.01, 0.01, 0.3, 6), M.chrome, 0.14, 0.5, -0.1); m(h, sp(0.022, 6), M.glow, 0.14, 0.66, -0.1);
    m(h, rb(0.08, 0.06, 0.3, 0.02), M.sec, 0, 0.43, -0.02);
  }
  R.eyes = eyes;
}

// ---------- ARMS & WEAPONS ----------
function buildArm(R, s, type, A, wtype) {
  const M = R.M; const k = (type === 'heavy' ? 1.3 : type === 'slim' ? 0.82 : type === 'spiked' ? 1.1 : 1) * A.armK;
  const sh = grp(R.torso, s * A.shX, A.shY, 0);
  m(sh, sp(0.12 * k, 14), M.joint);
  const pad = grp(sh, s * 0.05 * k, 0.06, 0);
  m(pad, rb(0.36 * k, 0.24 * k, 0.42 * k, 0.08 * k), M.pri, 0, 0.04, 0, 0, 0, -s * 0.15);
  m(pad, rb(0.38 * k, 0.05, 0.3 * k, 0.015), M.sec, s * 0.02, 0.17 * k, 0, 0, 0, -s * 0.15);
  m(pad, rb(0.05, 0.12 * k, 0.32 * k, 0.015), M.hazard, s * 0.18 * k, -0.02, 0);
  bolts(pad, M, [[s * 0.1, 0.14 * k, 0.15 * k], [s * 0.1, 0.14 * k, -0.15 * k]], 0.016, 'y');
  if (type === 'spiked') { for (const [x, y, z, rz] of [[s * 0.16, 0.2, 0, -s * 0.7], [s * 0.16, 0.16, 0.12, -s * 0.6], [s * 0.16, 0.16, -0.12, -s * 0.6]]) m(pad, co(0.04 * k, 0.2 * k, 6), M.chrome, x * k, y * k, z * k, 0, 0, rz); }
  const ul = 0.44;
  m(sh, rb(0.17 * k, ul * 0.8, 0.19 * k, 0.04), M.sec, 0, -ul * 0.5, 0);
  m(sh, cy(0.05 * k, 0.05 * k, ul, 8), M.chrome, -s * 0.05 * k, -ul * 0.5, -0.06 * k);
  if (type === 'heavy') piston(sh, V(s * 0.1 * k, -0.08, 0.08), V(s * 0.1 * k, -ul + 0.04, 0.08), M, 0.035);
  const el = grp(sh, 0, -ul - 0.02, 0);
  m(el, cy(0.09 * k, 0.09 * k, 0.2 * k, 12), M.joint, 0, 0, 0, 0, 0, Math.PI / 2);
  const fl = 0.42;
  m(el, rb(0.24 * k, fl * 0.85, 0.26 * k, 0.05), M.pri, 0, -fl * 0.5, 0);
  m(el, rb(0.05, fl * 0.6, 0.2 * k, 0.015), M.sec, s * 0.13 * k, -fl * 0.5, 0);
  m(el, rb(0.025, fl * 0.5, 0.025, 0.008), M.glow, 0, -fl * 0.5, 0.135 * k);
  vent(el, M, 0, -fl * 0.25, -0.135 * k - 0.01, 0.12 * k, 0.1, 3, Math.PI);
  cable(el, [[-s * 0.1 * k, -0.05, -0.08], [-s * 0.15 * k, -fl * 0.5, -0.1], [-s * 0.1 * k, -fl, -0.06]], M);
  if (type === 'spiked') for (let i = 0; i < 3; i++) m(el, co(0.03, 0.14, 6), M.chrome, s * 0.14 * k, -0.1 - i * 0.12, -0.04, 0, 0, -s * 1.3);
  const wp = grp(el, 0, -fl, 0);
  m(wp, cy(0.08 * k, 0.09 * k, 0.06, 12), M.dark);
  sh.rotation.set(-0.12, 0, s * 0.14); el.rotation.x = -0.35;
  const W = buildWeapon(R, wp, wtype, s, k);
  return { sh, el, wp, W, k };
}

function buildWeapon(R, g, type, s, k) {
  const M = R.M; const out = { muzzle: null, spin: null, type };
  const mz = (y) => { const o = new THREE.Object3D(); o.position.set(0, y, 0); g.add(o); out.muzzle = o; };
  if (type === 'blade') {
    m(g, rb(0.14 * k, 0.16, 0.18, 0.03), M.dark, 0, -0.1);
    m(g, rb(0.3, 0.05, 0.12, 0.02), M.sec, 0, -0.2);
    const bl = grp(g, 0, -0.75, 0);
    m(bl, rb(0.04, 1.05, 0.2, 0.012), M.chrome);
    m(bl, rb(0.025, 1.0, 0.04, 0.008), M.glow, 0, 0, 0.11);
    m(bl, co(0.1, 0.22, 4), M.chrome, 0, -0.62, 0, Math.PI, Math.PI / 4).scale.set(0.3, 1, 1);
    out.trail = bl; mz(-1.2);
  } else if (type === 'hammer') {
    m(g, rb(0.16 * k, 0.16, 0.18, 0.03), M.dark, 0, -0.1);
    m(g, cy(0.04, 0.04, 0.6, 8), M.dark, 0, -0.45);
    const hd = grp(g, 0, -0.8, 0);
    m(hd, rb(0.32, 0.3, 0.56, 0.06), M.sec, 0, 0, 0, 0, 0, 0);
    m(hd, rb(0.34, 0.32, 0.12, 0.03), M.pri, 0, 0, 0.28);
    m(hd, rb(0.34, 0.32, 0.12, 0.03), M.pri, 0, 0, -0.28);
    m(hd, rb(0.36, 0.06, 0.4, 0.015), M.hazard, 0, 0.16, 0);
    m(hd, rb(0.03, 0.2, 0.2, 0.01), M.glow, 0.17, 0, 0);
    mz(-0.8);
  } else if (type === 'axe') {
    m(g, rb(0.15 * k, 0.16, 0.18, 0.03), M.dark, 0, -0.1);
    m(g, cy(0.035, 0.035, 0.75, 8), M.dark, 0, -0.5);
    const sh = new THREE.Shape(); sh.moveTo(0, 0.18); sh.quadraticCurveTo(0.42, 0.3, 0.5, 0); sh.quadraticCurveTo(0.42, -0.3, 0, -0.18); sh.quadraticCurveTo(0.18, 0, 0, 0.18);
    const ag = geo('axe', () => { const e = new THREE.ExtrudeGeometry(sh, { depth: 0.04, bevelEnabled: true, bevelSize: 0.015, bevelThickness: 0.015, bevelSegments: 1 }); e.center(); return e; });
    const head = m(g, ag, M.chrome, 0, -0.78, 0.22, 0, Math.PI / 2, -Math.PI / 2);
    m(g, rb(0.08, 0.2, 0.12, 0.02), M.sec, 0, -0.78, 0.04);
    m(g, co(0.04, 0.18, 6), M.chrome, 0, -0.95, 0, Math.PI);
    mz(-0.9);
  } else if (type === 'drill') {
    m(g, cy(0.14 * k, 0.12 * k, 0.2, 14), M.sec, 0, -0.12);
    m(g, to(0.13 * k, 0.025, 16), M.chrome, 0, -0.2, 0, Math.PI / 2);
    const d = grp(g, 0, -0.5, 0); out.spin = d;
    m(d, co(0.13 * k, 0.65, 14), M.chrome, 0, 0, 0, Math.PI);
    for (let i = 0; i < 5; i++) { const r = 0.12 * k * (1 - i / 5.5); m(d, to(r, 0.014, 12), M.dark, 0, 0.22 - i * 0.12, 0, Math.PI / 2 + 0.2, 0, i); }
    mz(-0.8);
  } else if (type === 'saw') {
    m(g, rb(0.14 * k, 0.24, 0.16, 0.03), M.sec, 0, -0.14);
    m(g, rb(0.1, 0.06, 0.2, 0.02), M.hazard, 0, -0.26);
    const d = grp(g, 0, -0.5, 0); out.spin = d; d.rotation.z = Math.PI / 2;
    m(d, cy(0.32, 0.32, 0.025, 28), M.chrome, 0, 0, 0, 0, 0, 0);
    for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2; m(d, co(0.04, 0.08, 4), M.chrome, Math.cos(a) * 0.34, 0, Math.sin(a) * 0.34, Math.PI / 2, 0, -a); }
    m(d, cy(0.08, 0.08, 0.05, 12), M.dark);
    out.spinAxis = 'y'; mz(-0.5);
  } else if (type === 'blaster') {
    m(g, rb(0.2 * k, 0.32, 0.22 * k, 0.04), M.sec, 0, -0.18);
    m(g, cy(0.06, 0.07, 0.42, 12), M.dark, 0, -0.5);
    m(g, cy(0.075, 0.075, 0.06, 12), M.chrome, 0, -0.7);
    for (let i = 0; i < 3; i++) m(g, to(0.075, 0.012, 12), M.glow, 0, -0.38 - i * 0.08, 0, Math.PI / 2);
    m(g, rb(0.06, 0.14, 0.12, 0.02), M.dark, 0, -0.25, 0.14);
    mz(-0.75);
  } else if (type === 'gatling') {
    m(g, rb(0.24 * k, 0.26, 0.24 * k, 0.04), M.sec, 0, -0.15);
    m(g, rb(0.12, 0.22, 0.18, 0.03), M.hazard, s * 0.16, -0.15);
    const d = grp(g, 0, -0.52, 0); out.spin = d;
    for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; m(d, cy(0.028, 0.028, 0.62, 8), M.dark, Math.cos(a) * 0.075, 0, Math.sin(a) * 0.075); }
    m(d, cy(0.12, 0.12, 0.05, 12), M.chrome, 0, 0.2); m(d, cy(0.12, 0.12, 0.05, 12), M.chrome, 0, -0.28);
    mz(-0.85);
  } else if (type === 'plasma') {
    m(g, rb(0.28 * k, 0.34, 0.28 * k, 0.06), M.pri, 0, -0.2);
    m(g, cy(0.12, 0.14, 0.55, 16), M.dark, 0, -0.6);
    for (let i = 0; i < 4; i++) m(g, to(0.15, 0.02, 16), M.glow, 0, -0.42 - i * 0.1, 0, Math.PI / 2);
    m(g, cy(0.16, 0.12, 0.08, 16), M.chrome, 0, -0.9);
    m(g, cy(0.09, 0.09, 0.02, 16), M.glow, 0, -0.94);
    out.charge = glowSprite(g, M, 0, -0.98, 0, 0.35, 0.9);
    cable(g, [[s * 0.15, -0.15, -0.1], [s * 0.2, -0.4, -0.12], [s * 0.14, -0.6, -0.1]], M, 0.025);
    mz(-1.0);
  } else if (type === 'lance') {
    m(g, rb(0.15 * k, 0.16, 0.18, 0.03), M.dark, 0, -0.1);
    m(g, cy(0.12, 0.05, 0.2, 12), M.sec, 0, -0.25);
    m(g, cy(0.04, 0.04, 0.6, 8), M.dark, 0, -0.6);
    m(g, co(0.11, 0.85, 12), M.chrome, 0, -1.3, 0, Math.PI);
    for (let i = 0; i < 3; i++) m(g, to(0.09 - i * 0.02, 0.012, 12), M.glow, 0, -1.0 - i * 0.18, 0, Math.PI / 2);
    out.trail = g; mz(-1.6);
  } else if (type === 'claw') {
    m(g, rb(0.2 * k, 0.16, 0.22 * k, 0.04), M.sec, 0, -0.1);
    for (const x of [-0.07, 0, 0.07]) { const c = grp(g, x * k, -0.18, 0.06); c.rotation.x = 0.35; m(c, rb(0.03, 0.42, 0.06, 0.01), M.chrome, 0, -0.2, 0); m(c, co(0.03, 0.12, 4), M.chrome, 0, -0.46, 0.03, Math.PI + 0.4); m(c, rb(0.012, 0.36, 0.012, 0.004), M.glow, 0, -0.2, 0.035); }
    mz(-0.6);
  } else if (type === 'flamer') {
    m(g, rb(0.22 * k, 0.3, 0.22 * k, 0.04), M.sec, 0, -0.17);
    m(g, cy(0.08, 0.08, 0.34, 12), M.hazard, s * 0.17, -0.2, -0.04);
    m(g, cy(0.045, 0.06, 0.4, 10), M.dark, 0, -0.5);
    m(g, cy(0.08, 0.05, 0.1, 10), M.chrome, 0, -0.74);
    out.charge = glowSprite(g, { c3: new THREE.Color('#ff7a2a') }, 0, -0.8, 0, 0.2, 0.9);
    cable(g, [[s * 0.17, -0.05, -0.04], [s * 0.1, -0.35, 0.1], [0, -0.45, 0.05]], M, 0.02);
    mz(-0.82);
  } else if (type === 'railgun') {
    m(g, rb(0.22 * k, 0.32, 0.24 * k, 0.04), M.pri, 0, -0.18);
    for (const x of [-0.07, 0.07]) m(g, rb(0.04, 0.9, 0.08, 0.01), M.chrome, x, -0.75, 0);
    for (let i = 0; i < 5; i++) m(g, rb(0.2, 0.03, 0.12, 0.01), M.glow, 0, -0.42 - i * 0.14, 0);
    m(g, rb(0.06, 0.3, 0.1, 0.02), M.dark, 0, -0.3, 0.14);
    mz(-1.2);
  } else if (type === 'shotgun') {
    m(g, rb(0.22 * k, 0.3, 0.22 * k, 0.04), M.sec, 0, -0.17);
    for (const x of [-0.045, 0.045]) m(g, cy(0.04, 0.04, 0.55, 10), M.dark, x, -0.55);
    m(g, rb(0.18, 0.1, 0.12, 0.02), M.pri, 0, -0.42, 0.02);
    m(g, rb(0.06, 0.16, 0.06, 0.015), M.chrome, 0, -0.62, 0.08);
    mz(-0.85);
  } else { // fist
    const hnd = grp(g, 0, -0.14, 0);
    m(hnd, rb(0.24 * k, 0.2, 0.24 * k, 0.05), M.sec);
    m(hnd, rb(0.26 * k, 0.08, 0.26 * k, 0.03), M.pri, 0, 0.06, 0);
    for (let i = 0; i < 4; i++) { const f = grp(hnd, -0.08 * k + i * 0.054 * k, -0.1, 0.06); f.rotation.x = 0.9; m(f, rb(0.045 * k, 0.12, 0.05, 0.015), M.dark, 0, -0.05); m(f, rb(0.045 * k, 0.08, 0.05, 0.015), M.dark, 0, -0.12, 0.02, 0.8); }
    const th = grp(hnd, -s * 0.12 * k, -0.04, 0.06); th.rotation.z = s * 0.5; m(th, rb(0.05, 0.12, 0.05, 0.015), M.dark, 0, -0.05);
    m(hnd, rb(0.2 * k, 0.04, 0.04, 0.01), M.glow, 0, 0.02, 0.125 * k);
    mz(-0.28);
  }
  return out;
}

// ---------- PARTS ----------
function buildParts(R, parts, A) {
  const M = R.M, t = R.torso; R.partObj = {};
  for (const p of parts || []) {
    if (p === 'rocket') {
      const g = grp(t, 0.28, A.chestY + 0.38, A.backZ - 0.05); g.rotation.x = -0.25;
      m(g, rb(0.42, 0.3, 0.46, 0.05), M.sec);
      m(g, rb(0.44, 0.05, 0.48, 0.015), M.hazard, 0, 0.16, 0);
      for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) { m(g, cy(0.055, 0.055, 0.04, 10), M.hole, -0.13 + i * 0.13, -0.06 + j * 0.13, 0.23, Math.PI / 2); m(g, co(0.04, 0.06, 8), M.glow, -0.13 + i * 0.13, -0.06 + j * 0.13, 0.22, Math.PI / 2); }
      m(g, rb(0.14, 0.18, 0.2, 0.03), M.dark, 0, -0.2, -0.05);
      R.partObj.rocket = g;
    } else if (p === 'laser') {
      const g = grp(t, -A.shX - 0.02, A.shY + 0.3, -0.05);
      m(g, rb(0.2, 0.18, 0.3, 0.04), M.sec);
      m(g, cy(0.05, 0.065, 0.6, 12), M.dark, 0, 0.02, 0.38, Math.PI / 2);
      m(g, to(0.06, 0.012, 12), M.glow, 0, 0.02, 0.3);
      m(g, to(0.06, 0.012, 12), M.glow, 0, 0.02, 0.46);
      m(g, cy(0.04, 0.04, 0.02, 12), M.glow, 0, 0.02, 0.69, Math.PI / 2);
      const mz = new THREE.Object3D(); mz.position.set(0, 0.02, 0.72); g.add(mz); R.laserMuzzle = mz;
      m(g, cy(0.03, 0.03, 0.2, 8), M.dark, 0, -0.16, 0);
      R.partObj.laser = g;
    } else if (p === 'jetpack') {
      const g = grp(t, 0, A.chestY - 0.05, A.backZ - 0.12);
      m(g, rb(0.46, 0.4, 0.16, 0.05), M.dark);
      R.jets = [];
      for (const s of [-1, 1]) {
        m(g, cy(0.1, 0.1, 0.5, 14), M.sec, s * 0.18, 0, -0.08);
        m(g, cy(0.1, 0.13, 0.1, 14), M.chrome, s * 0.18, -0.3, -0.08);
        m(g, to(0.1, 0.015, 14), M.hazard, s * 0.18, 0.1, -0.08, Math.PI / 2);
        R.jets.push(glowSprite(g, M, s * 0.18, -0.45, -0.08, 0.35, 0.7));
      }
      R.partObj.jetpack = g;
    } else if (p === 'repair') {
      const g = grp(t, -0.32, 0.25, -0.16);
      m(g, rb(0.16, 0.22, 0.26, 0.04), M.sec);
      m(g, rb(0.02, 0.12, 0.04, 0.005), M.glow, -0.085, 0, 0); m(g, rb(0.02, 0.04, 0.12, 0.005), M.glow, -0.085, 0, 0);
      m(g, cy(0.04, 0.04, 0.2, 8), M.chrome, 0, 0.16, -0.06);
      R.partObj.repair = g;
    } else if (p === 'emp') {
      const g = grp(t, -0.18, A.chestY + 0.1, A.backZ - 0.05);
      m(g, rb(0.18, 0.2, 0.14, 0.03), M.sec);
      m(g, cy(0.015, 0.02, 0.9, 6), M.chrome, 0, 0.55, 0);
      for (let i = 0; i < 3; i++) m(g, to(0.07 - i * 0.015, 0.01, 12), M.glow, 0, 0.4 + i * 0.18, 0, Math.PI / 2);
      R.empTip = glowSprite(g, M, 0, 1.0, 0, 0.25);
      R.partObj.emp = g;
    } else if (p === 'wings') {
      const g = grp(t, 0, A.chestY + 0.1, A.backZ - 0.04); R.wingBlades = [];
      for (const s of [-1, 1]) for (let i = 0; i < 3; i++) {
        const w = grp(g, s * 0.15, 0.1 - i * 0.05, 0); w.rotation.set(0.2, -s * 0.5, s * (0.9 + i * 0.35));
        m(w, rb(0.05, 0.1, 0.1, 0.02), M.dark);
        m(w, rb(0.025, 0.7 - i * 0.12, 0.14, 0.01), M.chrome, 0, 0.38 - i * 0.06, 0);
        m(w, rb(0.015, 0.6 - i * 0.12, 0.03, 0.005), M.glow, 0, 0.36 - i * 0.06, 0.08);
        R.wingBlades.push(w);
      }
      R.partObj.wings = g;
    } else if (p === 'cannon') {
      const g = grp(t, -A.shX + 0.1, A.shY + 0.34, -0.18);
      m(g, rb(0.3, 0.24, 0.36, 0.05), M.sec);
      m(g, cy(0.1, 0.12, 0.7, 14), M.dark, 0, 0.04, 0.36, Math.PI / 2);
      m(g, cy(0.13, 0.13, 0.08, 14), M.chrome, 0, 0.04, 0.72, Math.PI / 2);
      m(g, to(0.11, 0.02, 14), M.hazard, 0, 0.04, 0.2);
      m(g, cy(0.04, 0.04, 0.24, 8), M.dark, 0, -0.18, 0);
      R.partObj.cannon = g;
    } else if (p === 'turret') {
      const g = grp(t, 0.3, 0.3, A.backZ - 0.04);
      m(g, rb(0.26, 0.34, 0.2, 0.04), M.sec);
      m(g, cy(0.08, 0.08, 0.05, 12), M.glow, 0, 0.06, -0.11, Math.PI / 2);
      m(g, rb(0.28, 0.06, 0.22, 0.015), M.hazard, 0, 0.19, 0);
      R.partObj.turret = g;
    } else if (p === 'drone') {
      const d = new THREE.Group(); R.root.add(d); R.drone = d;
      m(d, rb(0.3, 0.1, 0.3, 0.04), M.sec);
      m(d, sp(0.07, 10), M.glow, 0, -0.06, 0.1);
      for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
        m(d, rb(0.2, 0.025, 0.03, 0.01), M.dark, x * 0.15, 0, z * 0.15, 0, Math.PI / 4 * x * z);
        const r = m(d, cy(0.1, 0.1, 0.01, 12), M.glass, x * 0.22, 0.04, z * 0.22); r.castShadow = false;
      }
      m(d, cy(0.02, 0.02, 0.2, 6), M.dark, 0, -0.06, 0.15, Math.PI / 2);
      d.position.set(0.9, 2.4, -0.4);
    }
  }
}

// ---------- ACCESSORIES ----------
function buildAccs(R, accs, A) {
  const M = R.M, t = R.torso, h = R.j.neck; R.sway = [];
  const gold = new THREE.MeshStandardMaterial({ color: '#e8b64a', metalness: 1, roughness: 0.25 });
  for (const a of accs || []) {
    if (a === 'horns') for (const s of [-1, 1]) { const g = grp(h, s * 0.16, 0.42, 0.02); g.rotation.set(-0.4, 0, -s * 0.7); m(g, co(0.06, 0.34, 8), M.dark, 0, 0.15, 0); m(g, co(0.035, 0.12, 8), M.chrome, 0, 0.38, -0.04, -0.4); }
    if (a === 'halo') { const r = m(h, to(0.22, 0.025, 28), M.glow, 0, 0.78, -0.02, Math.PI / 2); r.castShadow = false; glowSprite(h, M, 0, 0.78, 0, 0.7, 0.35); R.spins.push({ o: r, ax: 'z', sp: 1.5 }); }
    if (a === 'antenna') for (const [x, hh] of [[-0.15, 0.45], [-0.08, 0.3], [0.17, 0.38]]) { m(h, cy(0.008, 0.01, hh, 6), M.chrome, x, 0.45 + hh / 2, -0.12); m(h, sp(0.025, 6), M.glow, x, 0.45 + hh, -0.12); }
    if (a === 'crown') { const g = grp(h, 0, 0.5, 0); m(g, cy(0.17, 0.15, 0.1, 16, 1), gold); for (let i = 0; i < 6; i++) { const q = i / 6 * Math.PI * 2; m(g, co(0.035, 0.12, 4), gold, Math.cos(q) * 0.15, 0.1, Math.sin(q) * 0.15); m(g, sp(0.02, 6), M.glow, Math.cos(q) * 0.16, 0.0, Math.sin(q) * 0.16); } }
    if (a === 'mohawk') for (let i = 0; i < 5; i++) m(h, rb(0.03, 0.16 + Math.sin(i / 4 * Math.PI) * 0.1, 0.1, 0.01), i % 2 ? M.glow : M.sec, 0, 0.5 + Math.sin(i / 4 * Math.PI) * 0.05, 0.16 - i * 0.09, -0.2 + i * 0.1);
    if (a === 'cape' || a === 'banner') {
      const g = grp(t, 0, A.neckY - 0.08, A.backZ - 0.06); const segs = 4; let par = g; const mat = a === 'banner' ? M.sec : new THREE.MeshStandardMaterial({ color: '#7a1414', roughness: 0.9, side: THREE.DoubleSide, map: TEX.wood?.map ? null : null });
      if (a === 'cape') mat.color.set(R.cfg.c2 === '#1c1f23' ? '#7a1414' : R.cfg.c2);
      if (a === 'banner') { m(g, cy(0.02, 0.02, 1.6, 6), M.chrome, 0.22, 0.5, -0.05); const f = grp(g, 0.22, 1.2, -0.05); R.sway.push({ o: f, ax: 'y', amp: 0.35, sp: 3 }); m(f, rb(0.02, 0.36, 0.5, 0.005), M.pri, 0, 0, -0.26); m(f, rb(0.025, 0.12, 0.12, 0.005), M.glow, 0, 0, -0.26); continue; }
      for (let i = 0; i < segs; i++) { const sg = grp(par, 0, i ? -0.24 : 0, 0); const w = 0.62 + i * 0.06; m(sg, rb(w, 0.25, 0.02, 0.005), mat, 0, -0.12, 0); R.sway.push({ o: sg, ax: 'x', amp: 0.08 + i * 0.04, sp: 3, ph: i * 0.6, base: 0.12 }); par = sg; }
      m(g, rb(0.66, 0.06, 0.06, 0.02), gold, 0, 0.02, 0.02);
    }
    if (a === 'exhaust') for (const s of [-1, 1]) { m(t, cy(0.06, 0.07, 0.6, 10), M.chrome, s * 0.22, A.chestY + 0.25, A.backZ - 0.1); m(t, cy(0.065, 0.065, 0.04, 10), M.hole, s * 0.22, A.chestY + 0.56, A.backZ - 0.1); R.smokeAt = R.smokeAt || []; const o = new THREE.Object3D(); o.position.set(s * 0.22, A.chestY + 0.6, A.backZ - 0.1); t.add(o); R.smokeAt.push(o); }
    if (a === 'tail') { let par = grp(R.hips, 0, 0, -0.25); par.rotation.x = 0.9; for (let i = 0; i < 6; i++) { const sg = grp(par, 0, i ? -0.17 : 0, 0); m(sg, rb(0.12 - i * 0.012, 0.16, 0.12 - i * 0.012, 0.03), i % 2 ? M.sec : M.pri, 0, -0.08, 0); m(sg, sp(0.04, 6), M.joint); R.sway.push({ o: sg, ax: 'z', amp: 0.12, sp: 2.2, ph: i * 0.5, base: 0 }); R.sway.push({ o: sg, ax: 'x', amp: 0.05, sp: 1.6, ph: i * 0.4, base: -0.08 }); par = sg; } m(par, co(0.05, 0.18, 6), M.chrome, 0, -0.24, 0, Math.PI); }
    if (a === 'spikes') for (const arm of [R.armL, R.armR]) { const s = arm === R.armL ? -1 : 1; for (let i = 0; i < 3; i++) m(arm.sh, co(0.045, 0.28, 6), M.chrome, s * (0.12 + i * 0.02), 0.26, -0.12 + i * 0.12, 0, 0, -s * 0.25); }
    if (a === 'emblem') { m(t, cy(0.11, 0.11, 0.03, 6), gold, 0, A.chestY + 0.12, (A.backZ * -1) + 0.02, Math.PI / 2); m(t, cy(0.06, 0.06, 0.035, 6), M.glow, 0, A.chestY + 0.12, (A.backZ * -1) + 0.03, Math.PI / 2); }
    if (a === 'scarf') { const col = new THREE.MeshStandardMaterial({ color: R.cfg.c3 || '#d7261e', roughness: 0.9 }); m(t, to(0.2, 0.06, 16), col, 0, A.neckY - 0.02, 0, Math.PI / 2); let par = grp(t, 0.12, A.neckY - 0.02, -0.18); for (let i = 0; i < 4; i++) { const sg = grp(par, 0, 0, i ? -0.18 : 0); m(sg, rb(0.1, 0.03, 0.18, 0.01), col, 0, 0, -0.09); R.sway.push({ o: sg, ax: 'x', amp: 0.15, sp: 5, ph: i * 0.7, base: 0.15 }); R.sway.push({ o: sg, ax: 'y', amp: 0.2, sp: 3.5, ph: i * 0.5, base: 0 }); par = sg; } }
  }
}

// ---------- ROBOT ----------
export class Robot {
  constructor(cfg, opts = {}) {
    this.cfg = { ...cfg }; this.M = robotMats(cfg);
    this.root = new THREE.Group(); this.root.userData.robot = this;
    this.inner = grp(this.root);
    this.j = {}; this.spins = []; this.t = Math.random() * 10; this.ph = 0;
    this.hips = grp(this.inner, 0, 1, 0);
    this.torso = grp(this.hips, 0, 0.12, 0);
    buildLegs(this, cfg.legs || 'biped');
    this.hips.position.y = this.hipY;
    const A = buildBody(this, cfg.body || 'standard'); this.A = A;
    this.j.neck = grp(this.torso, 0, A.neckY, 0.0);
    this.j.head = this.j.neck;
    buildHead(this, cfg.head || 'visor');
    this.armL = buildArm(this, -1, cfg.arms || 'standard', A, cfg.wl || 'fist');
    this.armR = buildArm(this, 1, cfg.arms || 'standard', A, cfg.wr || 'fist');
    buildParts(this, cfg.parts, A);
    buildAccs(this, cfg.acc, A);
    this.merged = [];
    const keep = new Set([...(this.wheels || []), ...this.spins.map(x => x.o)]); const bones0 = new Set();
    for (const sw of this.sway || []) { bones0.add(sw.o); keep.add(sw.o); }
    for (const l of this.extraLegs || []) { bones0.add(l.hip); bones0.add(l.knee); bones0.add(l.ank); }
    const j = this.j, bones = new Set([...bones0, this.inner, this.hips, this.torso, j.neck, j.hipL, j.hipR, j.knL, j.knR, j.anL, j.anR, this.hoverBase, this.drone, ...this.spins.map(x => x.o)]);
    for (const a of [this.armL, this.armR]) { bones.add(a.sh); bones.add(a.el); bones.add(a.wp); if (a.W.spin) { bones.add(a.W.spin); keep.add(a.W.spin); } }
    bones.delete(undefined); this.root.updateMatrixWorld(true);
    flatten(this.inner, bones);
    bake(this.inner, keep, this.merged);
    this.scale = opts.scale || 1; this.root.scale.setScalar(this.scale);
    this.height = (this.hipY + 0.12 + A.neckY + 0.5) * this.scale;
    this.act = { L: null, R: null }; this.aimT = { L: 0, R: 0 }; this.recoil = { L: 0, R: 0 };
    this.hitT = 0; this.flash = 0; this.dead = false; this.deadT = 0; this.pose = null; this.spinT = 0; this.thrustAmt = 0;
    this.moveAmt = 0; this.lean = 0;
  }
  setFlash(c = '#ffffff', a = 1) { this.flashCol = new THREE.Color(c); this.flash = a; }
  attack(side, kind, dur, onHit) { this.act[side] = { kind, t: 0, dur, onHit, fired: false }; if (kind === 'shoot') this.aimT[side] = 0.6; }
  hit() { this.hitT = 0.28; this.setFlash('#ffffff', 1); }
  die() { this.dead = true; this.deadT = 0; }
  revive() { this.dead = false; this.deadT = 0; this.inner.rotation.set(0, 0, 0); this.inner.position.set(0, 0, 0); }
  update(dt, move = 0) {
    this.t += dt; const t = this.t;
    this.moveAmt += (move - this.moveAmt) * Math.min(1, dt * 10); const mv = this.moveAmt;
    this.ph += dt * (4 + mv * 7) * (mv > 0.05 ? 1 : 0.2);
    const ph = this.ph, j = this.j, LR = this.legRest || { hip: 0, knee: 0, ank: 0 };
    // legs
    if (j.hipL) {
      const sw = Math.sin(ph) * 0.62 * mv;
      j.hipL.rotation.x = LR.hip + sw; j.hipR.rotation.x = LR.hip - sw;
      const kL = Math.max(0, Math.sin(ph + 1.6)) * 0.95 * mv + 0.05, kR = Math.max(0, Math.sin(ph + 1.6 + Math.PI)) * 0.95 * mv + 0.05;
      j.knL.rotation.x = LR.knee + kL; j.knR.rotation.x = LR.knee + kR;
      j.anL.rotation.x = LR.ank - sw * 0.5 - kL * 0.35; j.anR.rotation.x = LR.ank + sw * 0.5 - kR * 0.35;
      if (this.extraLegs) { const [a, b] = this.extraLegs; a.hip.rotation.x = LR.hip + sw; b.hip.rotation.x = LR.hip - sw; a.knee.rotation.x = LR.knee + kL; b.knee.rotation.x = LR.knee + kR; }
      this.hips.position.y = this.hipY - mv * 0.04 + Math.abs(Math.cos(ph)) * 0.06 * mv + Math.sin(t * 2) * 0.008;
      this.hips.rotation.z = Math.sin(ph) * 0.04 * mv;
    } else if (this.legType === 'hover') {
      this.hips.position.y = this.hipY + Math.sin(t * 2.2) * 0.07;
      this.hoverBase.rotation.y += dt * 0.6;
      const f = 0.8 + Math.sin(t * 30) * 0.1 + mv * 0.4; this.thrust[0].scale.set(f, f * 1.4, f);
    } else if (this.legType === 'tread') {
      for (const w of this.wheels) w.rotation.x -= dt * mv * 9;
      for (const b of this.belts) if (b.map) b.map.offset.y -= dt * mv * 1.6;
      this.hips.position.y = this.hipY + Math.sin(t * 25) * 0.006 * mv;
    }
    // torso
    this.lean += ((this.legType === 'hover' ? 0.18 : 0.08) * mv - this.lean) * Math.min(1, dt * 6);
    this.torso.rotation.x = this.lean + Math.sin(t * 1.8) * 0.015 - this.hitT * 0.9;
    this.torso.rotation.y = 0; this.torso.rotation.z = 0;
    j.neck.rotation.y = Math.sin(t * 0.7) * 0.15 * (1 - mv); j.neck.rotation.x = 0;
    // arms
    for (const side of ['L', 'R']) {
      const s = side === 'L' ? -1 : 1, arm = side === 'L' ? this.armL : this.armR;
      let shx = -0.12 - Math.sin(ph) * 0.4 * mv * s * (j.hipL ? 1 : 0.3), shz = s * 0.14, elx = -0.35 - mv * 0.2, twist = 0;
      const a = this.act[side];
      if (this.aimT[side] > 0) { this.aimT[side] -= dt; shx = -1.5; elx = -0.05; shz = s * 0.05; }
      if (a) {
        a.t += dt; const p = a.t / a.dur;
        if (a.kind === 'melee') {
          if (p < 0.4) { const q = p / 0.4; shx = lerp(shx, -2.6, ease(q)); elx = lerp(elx, -1.2, q); twist = -s * 0.35 * q; }
          else if (p < 0.62) { const q = (p - 0.4) / 0.22; shx = lerp(-2.6, -0.9, ease(q)); elx = lerp(-1.2, -0.05, q); twist = lerp(-s * 0.35, s * 0.45, q); if (!a.fired && q > 0.5) { a.fired = true; a.onHit && a.onHit(); } }
          else { const q = (p - 0.62) / 0.38; shx = lerp(-0.9, shx, q); elx = lerp(-0.05, elx, q); twist = lerp(s * 0.45, 0, q); }
        } else if (a.kind === 'shoot') {
          shx = -1.5; elx = -0.05 - (1 - Math.min(1, p * 2)) * 0.35; shz = s * 0.05;
          if (!a.fired) { a.fired = true; a.onHit && a.onHit(); }
        }
        if (a.t >= a.dur) this.act[side] = null;
        this.torso.rotation.y += twist;
      }
      if (this.pose === 'victory') { shx = -2.9 + Math.sin(t * 6) * 0.15; shz = s * 0.4; elx = -0.6; }
      if (this.pose === 'ult') { shx = -1.4; shz = s * 1.2; elx = -0.2; }
      if (this.pose === 'shield') { shx = -1.3; shz = -s * 0.5; elx = -1.4; }
      arm.sh.rotation.x += (shx - arm.sh.rotation.x) * Math.min(1, dt * 22);
      arm.sh.rotation.z += (shz - arm.sh.rotation.z) * Math.min(1, dt * 18);
      arm.el.rotation.x += (elx - arm.el.rotation.x) * Math.min(1, dt * 22);
      const W = arm.W;
      if (W.spin) { const spd = (a || this.aimT[side] > 0 ? 40 : 2); if (W.spinAxis === 'y') W.spin.rotateY(dt * spd); else W.spin.rotation.y += dt * spd; }
      if (W.charge) { const c = 0.3 + Math.sin(t * 8) * 0.05 + (a ? 0.3 : 0); W.charge.scale.set(c, c, c); }
    }
    for (const sp_ of this.spins) sp_.o.rotation[sp_.ax] += dt * sp_.sp;
    for (const w of this.sway || []) w.o.rotation[w.ax] = (w.base || 0) + mv * (w.ax === 'x' ? 0.5 : 0) + Math.sin(t * w.sp * (1 + mv) + (w.ph || 0)) * w.amp;
    if (this.coreGlow) { const c = this.coreGlow.userData.base || (this.coreGlow.userData.base = this.coreGlow.scale.x); const k = c * (1 + Math.sin(t * 4) * 0.12); this.coreGlow.scale.set(k, k, k); }
    if (this.jets) { this.thrustAmt = Math.max(0, this.thrustAmt - dt * 2); for (const jt of this.jets) { const k = 0.25 + this.thrustAmt * 0.9 + Math.sin(t * 40) * 0.04; jt.scale.set(k, k * 1.8, k); } }
    if (this.wingBlades && this.spinT > 0) { this.spinT -= dt; this.inner.rotation.y += dt * 22; } else if (this.spinT <= 0 && !this.dead) this.inner.rotation.y = 0;
    if (this.drone) { const a = t * 1.3; this.drone.position.set(Math.cos(a) * 1.0, 2.5 + Math.sin(t * 2.5) * 0.12, Math.sin(a) * 1.0 - 0.3); this.drone.rotation.y = -a; }
    // hit + flash
    this.hitT = Math.max(0, this.hitT - dt);
    if (this.flash > 0) {
      this.flash = Math.max(0, this.flash - dt * 5);
      for (const mat of [this.M.pri, this.M.sec]) { mat.emissive.copy(mat.userData.baseEm).lerp(this.flashCol, this.flash); mat.emissiveIntensity = Math.max(mat.userData.baseEi, this.flash * 1.6); }
    }
    if (this.stunned) { j.neck.rotation.z = Math.sin(t * 30) * 0.15; }
    if (this.dead) {
      this.deadT += dt; const q = Math.min(1, this.deadT / 0.7);
      this.inner.rotation.x = -ease(q) * 1.45; this.inner.position.y = -q * 0.15 * this.scale;
    }
  }
  dispose() {
    for (const g of this.merged) g.dispose();
    for (const k of ['pri', 'sec', 'glow', 'glass']) this.M[k].dispose();
  }
}
function flatten(bone, bones) {
  for (const c of [...bone.children]) {
    if (bones.has(c)) { flatten(c, bones); continue; }
    if (c.isMesh || c.isSprite || !c.children.length) continue;
    const meshes = []; const walk = o => { for (const k of o.children) { if (bones.has(k)) continue; if (k.isMesh) meshes.push(k); else walk(k); } }; walk(c);
    for (const m of meshes) bone.attach(m);
    for (const k of [...c.children]) if (bones.has(k)) bone.attach(k);
  }
  for (const c of bone.children) if (bones.has(c)) flatten(c, bones);
}
function bake(node, keep, out) {
  const groups = new Map();
  for (const c of [...node.children]) {
    if (c.isMesh && !keep.has(c) && !c.material.transparent) { if (!groups.has(c.material)) groups.set(c.material, []); groups.get(c.material).push(c); }
    else if (!c.isMesh && !c.isSprite) bake(c, keep, out);
  }
  for (const [mat, list] of groups) {
    if (list.length < 2) continue;
    const geos = list.map(m => { m.updateMatrix(); let g = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone(); for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k); g.applyMatrix4(m.matrix); return g; });
    const merged = mergeGeometries(geos, false); geos.forEach(g => g.dispose());
    if (!merged) continue;
    const mm = new THREE.Mesh(merged, mat); mm.castShadow = true; mm.receiveShadow = true; node.add(mm); out.push(merged);
    for (const m of list) node.remove(m);
  }
}
const lerp = (a, b, t) => a + (b - a) * t;
const ease = t => t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
