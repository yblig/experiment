import * as THREE from './three.module.min.js';
import { RoundedBoxGeometry } from './RoundedBoxGeometry.js';
import { C } from './core.js';
import { TEX, ENV, QS, pbr, rep } from './assets.js';
import { THEMES } from './data.js';

const add = (o, p = C.world) => { o.traverse?.(c => { if (c.isMesh) { c.castShadow = true; c.receiveShadow = true; } }); p.add(o); return o; };
const mesh = (g, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); return o; };
let animators = [];
export function worldTick(dt, t) { for (const a of animators) a(dt, t); }

function setEnv(name, fog, fogNear = 30, fogFar = 90, bgBlur = 0) {
  const e = ENV[name] || ENV.day;
  C.scene.environment = e?.env || null; C.scene.background = e?.bg || new THREE.Color(fog);
  C.scene.backgroundBlurriness = bgBlur; C.scene.environmentIntensity = name === 'night' ? 0.7 : 0.9;
  C.scene.fog = new THREE.Fog(fog, fogNear, fogFar);
}

function hazardTex() {
  const c = document.createElement('canvas'); c.width = 128; c.height = 32; const g = c.getContext('2d');
  g.fillStyle = '#151515'; g.fillRect(0, 0, 128, 32); g.fillStyle = '#f2b705';
  for (let i = -32; i < 160; i += 32) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + 16, 0); g.lineTo(i - 16 + 16, 32); g.lineTo(i - 16, 32); g.fill(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; return t;
}

// =============== ARENA ===============
export function buildArena(themeKey) {
  animators = [];
  const T = THEMES[themeKey] || THEMES.factory; const R = 16;
  setEnv(T.env, T.fog, 35, 110, themeKey === 'factory' || themeKey === 'desert' ? 0 : 0.05);
  C.sun.color.set(T.light); C.sun.intensity = T.env === 'night' ? 2.2 : 2.6; C.hemi.intensity = T.env === 'night' ? 0.7 : 0.5; C.renderer.toneMappingExposure = T.env === 'night' ? 1.35 : 1.0;
  // floor
  const floorMat = pbr(T.floor, { repeat: 7, metal: T.floor === 'grate' || T.floor === 'plate2' ? 1 : 0.1, rough: 1 });
  const floor = mesh(new THREE.CircleGeometry(R + 0.5, 64), floorMat); floor.rotation.x = -Math.PI / 2; add(floor); floor.castShadow = false;
  // inner circle markings
  const lineM = new THREE.MeshStandardMaterial({ color: '#f2efe8', roughness: 0.9, transparent: true, opacity: 0.55 });
  for (const r of [4, R - 1]) { const l = mesh(new THREE.RingGeometry(r - 0.08, r, 64), lineM); l.rotation.x = -Math.PI / 2; l.position.y = 0.012; C.world.add(l); }
  const ht = hazardTex(); ht.repeat.set(40, 1);
  const edge = mesh(new THREE.CylinderGeometry(R + 0.55, R + 0.55, 0.32, 80, 1, true), new THREE.MeshStandardMaterial({ map: ht, roughness: 0.8, side: THREE.DoubleSide })); edge.position.y = 0.16; add(edge);
  // walls
  const wallMat = pbr(T.wall, { metal: 0.9 });
  const pillarMat = pbr('plate2', { color: '#5a5f66' });
  const glowM = new THREE.MeshStandardMaterial({ color: '#000', emissive: themeKey === 'lava' ? '#ff5a1a' : themeKey === 'sky' ? '#5ab4ff' : themeKey === 'omega' ? '#c03fd1' : '#ffb347', emissiveIntensity: 2.5 });
  const segs = 24;
  if (themeKey !== 'sky') {
    for (let i = 0; i < segs; i++) {
      const a = i / segs * Math.PI * 2, r = R + 1.6;
      const w = mesh(new RoundedBoxGeometry(4.3, 2.4 + (i % 3) * 0.6, 0.5, 2, 0.06), wallMat, Math.cos(a) * r, 1.2, Math.sin(a) * r); w.lookAt(0, 1.2, 0); add(w);
      if (i % 2 === 0) {
        const p = mesh(new RoundedBoxGeometry(0.7, 4.4, 0.7, 2, 0.08), pillarMat, Math.cos(a + 0.13) * (r - 0.1), 2.2, Math.sin(a + 0.13) * (r - 0.1)); p.lookAt(0, 2.2, 0); add(p);
        const lamp = mesh(new THREE.BoxGeometry(0.4, 0.15, 0.2), glowM, Math.cos(a + 0.13) * (r - 0.5), 4.1, Math.sin(a + 0.13) * (r - 0.5)); lamp.lookAt(0, 4, 0); C.world.add(lamp);
      }
    }
  }
  // outer props
  const crateM = pbr('wood', { metal: 0, color: '#c8b8a0' }), contM = pbr('corr', { color: '#a7432a' }), contM2 = pbr('corr', { color: '#2b6f8f' }), barrelM = pbr('rust', { color: '#d0d0d0' });
  const rng = mulberry(themeKey.length * 977);
  if (themeKey === 'factory' || themeKey === 'desert') {
    for (let i = 0; i < 14; i++) {
      const a = rng() * Math.PI * 2, r = R + 5 + rng() * 14;
      const kind = rng();
      if (kind < 0.4) { const c = mesh(new THREE.BoxGeometry(6, 2.6, 2.4), rng() < 0.5 ? contM : contM2, Math.cos(a) * r, 1.3 + (rng() < 0.3 ? 2.6 : 0), Math.sin(a) * r); c.rotation.y = rng() * 3; add(c); }
      else if (kind < 0.75) { const c = mesh(new THREE.BoxGeometry(1.4, 1.4, 1.4), crateM, Math.cos(a) * r, 0.7, Math.sin(a) * r); c.rotation.y = rng() * 3; add(c); }
      else { const c = mesh(new THREE.CylinderGeometry(0.5, 0.5, 1.3, 16), barrelM, Math.cos(a) * r, 0.65, Math.sin(a) * r); add(c); }
    }
    // gantry crane
    const steel = pbr('plate2', { color: '#d9a21b' });
    for (const s of [-1, 1]) add(mesh(new THREE.BoxGeometry(0.8, 12, 0.8), steel, s * 22, 6, -20));
    add(mesh(new THREE.BoxGeometry(46, 1.2, 1.2), steel, 0, 12, -20));
    const hook = mesh(new THREE.BoxGeometry(2, 0.8, 2), pbr('plate', { color: '#888' }), 0, 10.6, -20); add(hook);
    const ground = mesh(new THREE.PlaneGeometry(260, 260), pbr(themeKey === 'desert' ? 'cracked' : 'asphalt', { repeat: 40, metal: 0 }));
    ground.rotation.x = -Math.PI / 2; ground.position.y = -0.02; ground.receiveShadow = true; C.world.add(ground);
  }
  if (themeKey === 'lava') {
    const lavaMat = new THREE.MeshStandardMaterial({ map: rep(TEX.lava?.map, 18), emissiveMap: rep(TEX.lava?.map, 18), emissive: '#ff6a20', emissiveIntensity: 1.6, color: '#552211', roughness: 0.6 });
    const lava = mesh(new THREE.PlaneGeometry(300, 300), lavaMat); lava.rotation.x = -Math.PI / 2; lava.position.y = -0.8; C.world.add(lava);
    animators.push((dt) => { lavaMat.map.offset.x += dt * 0.01; lavaMat.emissiveMap.offset.x += dt * 0.01; lavaMat.emissiveIntensity = 1.4 + Math.sin(performance.now() / 600) * 0.3; });
    const rockM = pbr('rock', { metal: 0, color: '#5a4a44', repeat: 2 });
    for (let i = 0; i < 26; i++) { const a = rng() * 6.28, r = R + 4 + rng() * 20; const s = 1 + rng() * 3; const g = rockGeo(s, rng); const o = mesh(g, rockM, Math.cos(a) * r, s * 0.3 - 0.8, Math.sin(a) * r); add(o); }
    const pl = new THREE.PointLight('#ff6a20', 30, 40, 1.5); pl.position.set(0, -0.3, 0); C.world.add(pl);
    // platform underside
    add(mesh(new THREE.CylinderGeometry(R + 0.5, R - 2, 3, 48), pbr('rock', { metal: 0, color: '#3a302c', repeat: 6 }), 0, -1.52, 0));
  }
  if (themeKey === 'sky' || themeKey === 'omega') {
    add(mesh(new THREE.CylinderGeometry(R + 0.6, R - 4, 3, 48), pbr('plate2', { color: '#50565e', repeat: 4 }), 0, -1.52, 0));
    const ringM = new THREE.MeshStandardMaterial({ color: '#000', emissive: themeKey === 'sky' ? '#5ab4ff' : '#c03fd1', emissiveIntensity: 2.2 });
    const rg = mesh(new THREE.TorusGeometry(R + 0.6, 0.12, 8, 96), ringM, 0, 0.05, 0); rg.rotation.x = Math.PI / 2; C.world.add(rg);
    // floating towers
    for (let i = 0; i < 10; i++) {
      const a = i / 10 * Math.PI * 2 + 0.2, r = R + 14 + rng() * 25, h = 10 + rng() * 30;
      const t = mesh(new THREE.BoxGeometry(4 + rng() * 4, h, 4 + rng() * 4), pbr(themeKey === 'sky' ? 'blue' : 'plate', { repeat: 3, color: '#8a93a0' }), Math.cos(a) * r, h / 2 - 15 + rng() * 10, Math.sin(a) * r); add(t);
      const strip = mesh(new THREE.BoxGeometry(0.3, h * 0.8, 0.3), ringM, t.position.x, t.position.y, t.position.z); C.world.add(strip);
    }
    if (themeKey === 'omega') {
      const core = mesh(new THREE.IcosahedronGeometry(3, 1), new THREE.MeshStandardMaterial({ color: '#000', emissive: '#c03fd1', emissiveIntensity: 1.5, wireframe: true }), 0, 18, -30); C.world.add(core);
      animators.push(dt => { core.rotation.y += dt * 0.3; core.rotation.x += dt * 0.1; });
    }
    C.scene.fog.near = 40; C.scene.fog.far = 140;
  }
  if (themeKey === 'sky') {
    // railings
    const railM = pbr('plate2', { color: '#9aa4ad' });
    for (let i = 0; i < 32; i++) { const a = i / 32 * Math.PI * 2; add(mesh(new THREE.CylinderGeometry(0.06, 0.06, 1.2, 6), railM, Math.cos(a) * (R + 0.3), 0.6, Math.sin(a) * (R + 0.3))); }
    const tr = mesh(new THREE.TorusGeometry(R + 0.3, 0.06, 6, 96), railM, 0, 1.2, 0); tr.rotation.x = Math.PI / 2; add(tr);
  }
  // spotlight flavour lights
  const hl = new THREE.PointLight(glowM.emissive, 8, 30, 1.6); hl.position.set(0, 9, 0); C.world.add(hl);
  // explosive barrels
  const bm = pbr('rust', { color: '#c8321e' }); const bt = new THREE.MeshStandardMaterial({ map: (() => { const t = hazardTex(); t.repeat.set(3, 1); return t; })() });
  const barrels = [];
  for (let i = 0; i < 5; i++) {
    const a = i / 5 * Math.PI * 2 + 0.6, r = 10 + (i % 2) * 2.5; const g = new THREE.Group(); g.position.set(Math.cos(a) * r, 0, Math.sin(a) * r);
    g.add(mesh(new THREE.CylinderGeometry(0.45, 0.45, 1.15, 16), bm, 0, 0.58, 0)); g.add(mesh(new THREE.CylinderGeometry(0.46, 0.46, 0.18, 16), bt, 0, 0.75, 0));
    g.add(mesh(new THREE.CylinderGeometry(0.47, 0.47, 0.05, 16), pbr('plate2', { color: '#333' }), 0, 0.3, 0)); add(g); barrels.push(g);
  }
  return { radius: R, obstacles: [], barrels };
}

export function rockGeo(s, rng = Math.random) {
  const g = new THREE.IcosahedronGeometry(s, 2); const p = g.attributes.position; const v = new THREE.Vector3();
  const k1 = rng() * 10, k2 = rng() * 10;
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const n = 1 + Math.sin(v.x * 2.1 + k1) * 0.12 + Math.cos(v.z * 1.7 + k2) * 0.12 + Math.sin(v.y * 3.3) * 0.06; v.multiplyScalar(n); v.y *= 0.7; p.setXYZ(i, v.x, v.y, v.z); }
  g.computeVertexNormals(); return g;
}
function mulberry(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

// =============== FREE ROAM ===============
export function buildFreeRoam() {
  animators = []; C.renderer.toneMappingExposure = 1.0;
  setEnv('day', '#a9b7c0', 45, 150);
  C.sun.color.set('#fff1dc'); C.sun.intensity = 2.7; C.hemi.intensity = 0.55;
  const S = 260, H = S / 2; const rng = mulberry(4242); const obstacles = []; const chests = []; const pads = []; const spawns = [];
  const ground = mesh(new THREE.PlaneGeometry(S, S), pbr('grass', { repeat: 34, metal: 0 })); ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; C.world.add(ground);
  const road = pbr('asphalt', { repeat: 1, metal: 0 }); road.map.repeat.set(1, 30); road.normalMap?.repeat.set(1, 30); road.roughnessMap?.repeat.set(1, 30);
  for (const rot of [0, Math.PI / 2]) { const r = mesh(new THREE.PlaneGeometry(9, S), road); r.rotation.set(-Math.PI / 2, 0, rot); r.position.y = 0.02; r.receiveShadow = true; C.world.add(r); }
  // road lines
  const lm = new THREE.MeshBasicMaterial({ color: '#e8e2c8' });
  for (let i = -H; i < H; i += 6) for (const rot of [0, 1]) { if (Math.abs(i) < 8) continue; const l = mesh(new THREE.PlaneGeometry(0.25, 2.5), lm); l.rotation.x = -Math.PI / 2; if (rot) { l.rotation.z = Math.PI / 2; l.position.set(i, 0.03, 0); } else l.position.set(0, 0.03, i); C.world.add(l); }
  // hub plaza
  const plaza = mesh(new THREE.CircleGeometry(12, 48), pbr('concrete', { repeat: 5, metal: 0 })); plaza.rotation.x = -Math.PI / 2; plaza.position.y = 0.035; plaza.receiveShadow = true; C.world.add(plaza);
  const ht = hazardTex(); ht.repeat.set(30, 1);
  add(mesh(new THREE.CylinderGeometry(12.1, 12.1, 0.2, 64, 1, true), new THREE.MeshStandardMaterial({ map: ht, side: THREE.DoubleSide }), 0, 0.1, 0));
  const beacon = mesh(new THREE.CylinderGeometry(0.4, 0.6, 7, 12), pbr('plate2', { color: '#9aa4ad' }), 0, 3.5, -8); add(beacon); obstacles.push({ x: 0, z: -8, r: 0.8 });
  const bm = new THREE.MeshStandardMaterial({ color: '#000', emissive: '#18b6c9', emissiveIntensity: 3 });
  const bl = mesh(new THREE.SphereGeometry(0.5, 16, 12), bm, 0, 7.3, -8); C.world.add(bl);
  // buildings
  const mats = [pbr('brick', { repeat: 3, metal: 0 }), pbr('corr', { repeat: 2, color: '#b9bec4' }), pbr('shutter', { repeat: 2 }), pbr('corr', { repeat: 2, color: '#a7432a' }), pbr('blue', { repeat: 2 })];
  const roofM = pbr('plate2', { color: '#5a5f66', repeat: 3 });
  const winM = new THREE.MeshStandardMaterial({ color: '#0d1419', metalness: 0.9, roughness: 0.1, emissive: '#ffcc77', emissiveIntensity: 0.15 });
  const clear = (x, z, r) => Math.abs(x) > 6 + r && Math.abs(z) > 6 + r && Math.hypot(x, z) > 18 + r;
  for (let i = 0; i < 46; i++) {
    const w = 6 + rng() * 9, d = 6 + rng() * 9, h = 4 + rng() * 12; let x, z, tries = 0;
    do { x = (rng() - 0.5) * (S - 30); z = (rng() - 0.5) * (S - 30); tries++; } while ((!clear(x, z, Math.max(w, d) / 2 + 2) || obstacles.some(o => Math.hypot(o.x - x, o.z - z) < o.r + Math.max(w, d) / 2 + 3)) && tries < 40);
    if (tries >= 40) continue;
    const b = new THREE.Group(); b.position.set(x, 0, z);
    const mm = mats[(rng() * mats.length) | 0].clone(); mm.map = rep(mm.map, w / 4, h / 4); mm.normalMap = rep(mm.normalMap, w / 4, h / 4);
    b.add(mesh(new THREE.BoxGeometry(w, h, d), mm, 0, h / 2, 0));
    b.add(mesh(new THREE.BoxGeometry(w + 0.4, 0.4, d + 0.4), roofM, 0, h + 0.2, 0));
    if (!QS.xlow) for (let f = 1; f < Math.min(4, h / 3); f++) for (const side of [1, -1]) { const wn = mesh(new THREE.BoxGeometry(w * 0.8, 0.9, 0.05), winM, 0, f * 3, side * (d / 2 + 0.03)); b.add(wn); }
    if (rng() < 0.5) b.add(mesh(new THREE.BoxGeometry(1.6, 1.2, 1.6), roofM, (rng() - 0.5) * w * 0.6, h + 1, (rng() - 0.5) * d * 0.6));
    add(b); obstacles.push({ x, z, r: Math.max(w, d) / 2 * 0.95, box: { w: w / 2, d: d / 2 } });
  }
  // rocks
  const rockM = pbr('rock', { metal: 0, repeat: 2 });
  for (let i = 0; i < 60; i++) { const s = 0.8 + rng() * 2.8; const x = (rng() - 0.5) * S * 0.95, z = (rng() - 0.5) * S * 0.95; if (!clear(x, z, s) || obstacles.some(o => Math.hypot(o.x - x, o.z - z) < o.r + s)) continue; const r = mesh(rockGeo(s, rng), rockM, x, s * 0.25, z); r.rotation.y = rng() * 6; add(r); obstacles.push({ x, z, r: s * 0.9 }); }
  // trees
  const trunkM = pbr('wood', { metal: 0, color: '#6a4a33' }); const leafM = pbr('grass', { metal: 0, color: '#6fa24a', repeat: 2 });
  for (let i = 0; i < 48; i++) {
    const x = (rng() - 0.5) * S * 0.95, z = (rng() - 0.5) * S * 0.95; if (!clear(x, z, 2) || obstacles.some(o => Math.hypot(o.x - x, o.z - z) < o.r + 2)) continue;
    const t = new THREE.Group(); t.position.set(x, 0, z); const h = 2 + rng() * 2.5;
    t.add(mesh(new THREE.CylinderGeometry(0.18, 0.3, h, 8), trunkM, 0, h / 2, 0));
    for (let k = 0; k < (QS.xlow ? 1 : 3); k++) { const f = mesh(new THREE.IcosahedronGeometry(1.4 - k * 0.3 + rng() * 0.4, QS.xlow ? 0 : 1), leafM, (rng() - 0.5) * 0.6, h + k * 0.9, (rng() - 0.5) * 0.6); t.add(f); }
    add(t); obstacles.push({ x, z, r: 0.5 });
  }
  // containers & crates
  const crateM = pbr('wood', { metal: 0, color: '#c8b8a0' });
  for (let i = 0; i < 40; i++) {
    const x = (rng() - 0.5) * S * 0.9, z = (rng() - 0.5) * S * 0.9; if (!clear(x, z, 3) || obstacles.some(o => Math.hypot(o.x - x, o.z - z) < o.r + 3)) continue;
    if (rng() < 0.5) { const c = mesh(new THREE.BoxGeometry(6, 2.6, 2.4), mats[1 + ((rng() * 4) | 0)], x, 1.3, z); const ry = rng() < 0.5 ? 0 : Math.PI / 2; c.rotation.y = ry; add(c); obstacles.push({ x, z, r: 1.4, box: ry ? { w: 1.2, d: 3 } : { w: 3, d: 1.2 } }); }
    else { for (let k = 0; k < 3; k++) { const c = mesh(new THREE.BoxGeometry(1.3, 1.3, 1.3), crateM, x + (k % 2) * 1.35, 0.65 + (k === 2 ? 1.3 : 0), z); c.rotation.y = rng() * 0.3; add(c); } obstacles.push({ x: x + 0.6, z, r: 1.4 }); }
  }
  // chests
  const chestM = pbr('wood', { metal: 0, color: '#d9a21b' }); const bandM = pbr('plate2', { color: '#3b4148' }); const gm = new THREE.MeshStandardMaterial({ color: '#000', emissive: '#ffc21a', emissiveIntensity: 2.5 });
  for (let i = 0; i < 18; i++) {
    let x, z, tries = 0; do { x = (rng() - 0.5) * S * 0.85; z = (rng() - 0.5) * S * 0.85; tries++; } while ((obstacles.some(o => Math.hypot(o.x - x, o.z - z) < o.r + 2) || Math.hypot(x, z) < 14) && tries < 50);
    const g = new THREE.Group(); g.position.set(x, 0, z);
    g.add(mesh(new THREE.BoxGeometry(1.1, 0.6, 0.75), chestM, 0, 0.3, 0)); const lid = mesh(new THREE.CylinderGeometry(0.375, 0.375, 1.1, 12, 1, false, 0, Math.PI), chestM, 0, 0.6, 0); lid.rotation.z = Math.PI / 2; lid.rotation.y = Math.PI / 2; g.add(lid);
    g.add(mesh(new THREE.BoxGeometry(1.14, 0.1, 0.8), bandM, 0, 0.45, 0)); g.add(mesh(new THREE.BoxGeometry(0.16, 0.18, 0.1), gm, 0, 0.5, 0.4));
    const beamM = new THREE.MeshBasicMaterial({ color: '#ffc21a', transparent: true, opacity: 0.25, blending: THREE.AdditiveBlending, depthWrite: false });
    g.add(mesh(new THREE.CylinderGeometry(0.4, 0.6, 14, 12, 1, true), beamM, 0, 7, 0));
    add(g); chests.push({ g, x, z, open: false, t: 0, tier: Math.hypot(x, z) > 80 ? 2 : Math.hypot(x, z) > 45 ? 1 : 0 });
  }
  // repair pads
  const padM = new THREE.MeshStandardMaterial({ color: '#000', emissive: '#1fa36b', emissiveIntensity: 1.8 });
  for (const [x, z] of [[8, 8], [-60, 50], [70, -55], [-80, -80], [90, 90]]) {
    const p = mesh(new THREE.CylinderGeometry(1.8, 1.8, 0.08, 24), padM, x, 0.05, z); C.world.add(p);
    const rr = mesh(new THREE.TorusGeometry(1.8, 0.08, 6, 32), pbr('plate2', { color: '#9aa4ad' }), x, 0.1, z); rr.rotation.x = Math.PI / 2; add(rr);
    pads.push({ x, z });
  }
  // boundary
  const fenceM = pbr('grate', { repeat: 1 });
  for (let i = 0; i < 4; i++) { const f = mesh(new THREE.BoxGeometry(S, 4, 0.3), fenceM); const a = i * Math.PI / 2; f.position.set(Math.sin(a) * H, 2, Math.cos(a) * H); f.rotation.y = a; add(f); }
  animators.push((dt, t) => { for (const c of chests) if (!c.open) { c.g.rotation.y += dt * 0.5; c.g.position.y = Math.sin(t * 2 + c.x) * 0.06; } bl.scale.setScalar(1 + Math.sin(t * 3) * 0.15); padM.emissiveIntensity = 1.5 + Math.sin(t * 3) * 0.5; });
  // world boss arena marker
  const bossPos = { x: -95, z: 95 };
  const bf = mesh(new THREE.CircleGeometry(14, 48), pbr('cracked', { repeat: 6, metal: 0 }), bossPos.x, 0.04, bossPos.z); bf.rotation.x = -Math.PI / 2; bf.receiveShadow = true; C.world.add(bf);
  for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; const p = mesh(new THREE.CylinderGeometry(0.5, 0.7, 6, 8), pbr('rust'), bossPos.x + Math.cos(a) * 14, 3, bossPos.z + Math.sin(a) * 14); add(p); obstacles.push({ x: p.position.x, z: p.position.z, r: 0.8 }); }
  return { size: S, half: H - 2, obstacles, chests, pads, bossPos };
}

// =============== GARAGE ===============
export function buildGarage() {
  animators = []; C.renderer.toneMappingExposure = 1.05;
  setEnv('day', '#55595e', 30, 80, 0.35);
  C.sun.color.set('#fff1dc'); C.sun.intensity = 2.2; C.hemi.intensity = 0.5;
  const floor = mesh(new THREE.PlaneGeometry(60, 60), pbr('concrete', { repeat: 10, metal: 0 })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; C.world.add(floor);
  const turn = new THREE.Group(); C.world.add(turn);
  const disc = mesh(new THREE.CylinderGeometry(2.4, 2.6, 0.24, 64), pbr('plate', { repeat: 2, color: '#b9bec4' }), 0, 0.12, 0); add(disc, turn);
  const ht = hazardTex(); ht.repeat.set(16, 1);
  add(mesh(new THREE.CylinderGeometry(2.62, 2.62, 0.25, 64, 1, true), new THREE.MeshStandardMaterial({ map: ht, side: THREE.DoubleSide }), 0, 0.12, 0), turn);
  const gm = new THREE.MeshStandardMaterial({ color: '#000', emissive: '#18b6c9', emissiveIntensity: 2 });
  const rr = mesh(new THREE.TorusGeometry(2.3, 0.03, 6, 64), gm, 0, 0.25, 0); rr.rotation.x = Math.PI / 2; turn.add(rr);
  // back wall & frames
  const wall = pbr('corr', { repeat: 1, color: '#c9ced4' }); wall.map = rep(wall.map, 5, 2); wall.normalMap = rep(wall.normalMap, 5, 2);
  add(mesh(new THREE.BoxGeometry(30, 12, 0.4), wall, 0, 6, -8));
  const steel = pbr('plate2', { color: '#d9a21b' });
  for (const x of [-6, 6]) { add(mesh(new THREE.BoxGeometry(0.6, 9, 0.6), steel, x, 4.5, -5)); }
  add(mesh(new THREE.BoxGeometry(12.6, 0.6, 0.6), steel, 0, 9, -5));
  for (const x of [-3, 0, 3]) { const lamp = mesh(new THREE.BoxGeometry(1.4, 0.12, 0.4), new THREE.MeshStandardMaterial({ color: '#000', emissive: '#fff4e0', emissiveIntensity: 3 }), x, 8.65, -5); C.world.add(lamp); }
  const tools = pbr('shutter', { repeat: 1 });
  add(mesh(new THREE.BoxGeometry(3, 2, 1), tools, -9, 1, -6)); add(mesh(new THREE.BoxGeometry(1.4, 3.2, 1), pbr('blue'), 9, 1.6, -6));
  const crateM = pbr('wood', { metal: 0, color: '#c8b8a0' });
  add(mesh(new THREE.BoxGeometry(1.3, 1.3, 1.3), crateM, 7, 0.65, -3)); add(mesh(new THREE.BoxGeometry(1.3, 1.3, 1.3), crateM, 7.4, 1.95, -3.2));
  add(mesh(new THREE.CylinderGeometry(0.5, 0.5, 1.3, 16), pbr('rust', { color: '#d0d0d0' }), -7, 0.65, -2.5));
  const spot = new THREE.SpotLight('#ffffff', 60, 20, 0.5, 0.6, 1.2); spot.position.set(3, 9, 6); spot.target.position.set(0, 1, 0); C.world.add(spot); C.world.add(spot.target);
  const rim = new THREE.PointLight('#18b6c9', 10, 12, 1.5); rim.position.set(-3, 3, -3); C.world.add(rim);
  return { turn };
}
