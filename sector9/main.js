// main.js: peta, pencahayaan, aturan ronde, menu/HUD, dan game loop.
import * as THREE from 'three';
import { Controls, SurvivorPlayer, MonsterPlayer, bake, box, cyl, skinMat, clamp, damp } from './player.js';
import { Blood, Sonar, SurvivorBot, MonsterBot, MonsterFriend, monsterModel, poseMonster, monsterFace, makeClaws, HP, STAGE_NAME } from './combat.js';
import { Eyes, SENS } from './eyes.js';
import { Hands } from './hands.js';
import { Voice } from './voice.js';
import { Net } from './net.js';
import { initAudio, startDrone, setPaused, sfx } from './audio.js';

const $ = id => document.getElementById(id), rnd = (a, b) => a + Math.random() * (b - a);

/* ================= PETA =================
 # tembok   . lantai   P pilar/tabung   L dinding rendah (panjat)   B kontainer
 K titik keycard   T keycard di atas kontainer   W titik patroli   S spawn   E gerbang   X luar */
const MAP = [
  '###########X###########',
  '#K....#...#E#...#....K#',
  '#.W.......W.......W...#',
  '###..##.#.....#.##..###',
  '#....#....P.P....#....#',
  '#.P..#..#.....#..#..P.#',
  '#....L.W#..W..#W.L....#',
  '##.###..###.###..###.##',
  '#K..#.......B......#..#',
  '#...L..W.P...P..W..L.K#',
  '#.W.#....#####.....#W.#',
  '#...#.##.#K.TL..##.#..#',
  '##.##..#.##.##..#..##.#',
  '#.......W.......W.....#',
  '#.P.##.#..P.P.#.##..P.#',
  '#...#..#.......#..#...#',
  '#.W.L.W###...###W.L.W.#',
  '#K..#......S.......#.T#',
  '#######################'];
const C = 3, CEIL = 3.6, H = MAP.length, WD = MAP[0].length, LOW = 1.3, CRATE = 1.8;

class World {
  constructor() {
    this.CEIL = CEIL; this.cardSpots = []; this.waypoints = []; this.cells = []; this.door = null;
    const at = this.at = (c, r) => MAP[r]?.[c] ?? '#';
    for (let r = 0; r < H; r++) for (let c = 0; c < WD; c++) {
      const k = at(c, r), x = (c + .5) * C, z = (r + .5) * C, b = [], add = (hx, hz, top, ox = 0, oz = 0) => { const o = { x0: x + ox - hx, x1: x + ox + hx, z0: z + oz - hz, z1: z + oz + hz, top }; b.push(o); return o; };
      if (k === '#') add(C / 2, C / 2, CEIL); if (k === 'L') add(C / 2, C / 2, LOW); if (k === 'B' || k === 'T') add(1.3, 1.3, CRATE); if (k === 'P') add(.6, .6, CEIL);
      if (k === 'E') { this.door = add(C / 2, .2, CEIL); this.gate = { x, z }; } if (k === 'X') this.exit = { x, z }; if (k === 'S') this.spawn = { x, z };
      if (k === 'K' || k === 'T') this.cardSpots.push({ x, z, y: k === 'T' ? CRATE : 0 }); if (k === 'W') this.waypoints.push({ x, z });
      // tong di pojokan ruangan
      if (k === '.' && (c * 7 + r * 13) % 11 === 3 && at(c - 1, r) === '#' && at(c, r - 1) === '#') { this.barrels = this.barrels || []; add(.4, .4, .95, -.95, -.95); this.barrels.push([x - .95, z - .95]); }
      this.cells.push(b);
    }
    this.nearL = this.cells.map((_, i) => { const c = i % WD, r = i / WD | 0, l = []; for (let y = -1; y < 2; y++) for (let x = -1; x < 2; x++) if (r + y >= 0 && r + y < H && c + x >= 0 && c + x < WD) l.push(...this.cells[(r + y) * WD + c + x]); return l; });
    this.spots = [...this.waypoints, ...this.cardSpots]; this.D = new Float32Array(WD * H); this.P = new Int16Array(WD * H);
  }
  idx(x, z) { return clamp(z / C | 0, 0, H - 1) * WD + clamp(x / C | 0, 0, WD - 1); }
  near(x, z) { return this.nearL[this.idx(x, z)]; }
  heightAt(x, z, max = 99) { let h = 0; for (const o of this.cells[this.idx(x, z)]) if (o.top <= max && o.top > h && x > o.x0 && x < o.x1 && z > o.z0 && z < o.z1) h = o.top; return h; }
  ray(x, y, z, dx, _, dz, max) { // raycast datar melawan kotak di sekitar
    let best = max; for (const o of this.near(x, z)) {
      if (y >= o.top) continue; let a = 0, b = best;
      if (Math.abs(dx) < 1e-6) { if (x < o.x0 || x > o.x1) continue; } else { const p = (o.x0 - x) / dx, q = (o.x1 - x) / dx; a = Math.max(a, Math.min(p, q)); b = Math.min(b, Math.max(p, q)); }
      if (Math.abs(dz) < 1e-6) { if (z < o.z0 || z > o.z1) continue; } else { const p = (o.z0 - z) / dz, q = (o.z1 - z) / dz; a = Math.max(a, Math.min(p, q)); b = Math.min(b, Math.max(p, q)); }
      if (a <= b && a < best) best = a;
    } return best;
  }
  los(x0, y0, z0, x1, y1, z1) { const d = Math.hypot(x1 - x0, z1 - z0), n = Math.ceil(d / .35); for (let i = 1; i < n; i++) { const t = i / n; if (this.heightAt(x0 + (x1 - x0) * t, z0 + (z1 - z0) * t) > y0 + (y1 - y0) * t) return false; } return true; }
  cost(c, r) { const k = this.at(c, r); return k === '#' ? 0 : k === 'E' || k === 'X' ? (this.door.top ? 0 : 1) : k === 'P' ? 9 : k === 'L' ? 2.2 : k === 'B' || k === 'T' ? 3 : 1; }
  field(x, z) { // jarak tempuh dari satu titik ke semua sel
    const D = new Float32Array(WD * H).fill(999), s = this.idx(x, z), q = [s]; D[s] = 0;
    for (let i = 0; i < q.length; i++) { const u = q[i], c = u % WD, r = u / WD | 0; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const k = this.cost(c + a, r + b); if (!k) continue; const v = u + a + b * WD, d = D[u] + k; if (d < D[v] - .001) { D[v] = d; this.P[v] = u; q.push(v); } } }
    return D;
  }
  path(x0, z0, x1, z1) { // dihitung dari tujuan, jadi tinggal ikuti P
    const s = this.idx(x0, z0), D = this.field(x1, z1), t = this.idx(x1, z1), o = []; if (D[s] >= 999) return [[x0, z0]]; let u = s;
    for (let i = 0; i < 200 && u !== t; i++) { u = this.P[u]; o.push([(u % WD + .5) * C, ((u / WD | 0) + .5) * C]); } return o.length ? o : [[x1, z1]];
  }
}
const world = new World();

/* ================= RENDERER & CAHAYA ================= */
const renderer = new THREE.WebGLRenderer({ canvas: $('view'), antialias: false, powerPreference: 'high-performance' });
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.5;
const scene = new THREE.Scene(); scene.background = new THREE.Color('#2b2410'); scene.fog = new THREE.FogExp2('#2b2410', .058);
const cam = new THREE.PerspectiveCamera(76, 1, .05, 60); scene.add(cam);
const hemi = new THREE.HemisphereLight('#fff2cc', '#c9b684', 2); scene.add(hemi);
const torch = new THREE.SpotLight('#ffe6bd', 26, 26, .56, .65, 1.15); torch.position.set(0, .06, .05); torch.target.position.set(0, -.08, -4); cam.add(torch, torch.target);
let maxDpr = Math.min(devicePixelRatio || 1, 1.5), dpr = Math.min(1, maxDpr);
function resize() { const w = innerWidth, h = innerHeight; renderer.setPixelRatio(dpr); renderer.setSize(w, h, false); cam.aspect = w / h; cam.fov = w > h ? 76 : 92; cam.updateProjectionMatrix(); }
addEventListener('resize', resize); resize();

function canvasTex(w, h, f) { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }
const glowTex = canvasTex(64, 64, g => { const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, '#fff'); r.addColorStop(.25, '#fff8'); r.addColorStop(1, '#0000'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); });
const glow = (color, s) => { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true })); m.scale.setScalar(s); return m; };

/* ================= BANGUN PETA 3D ================= */
class Quads { // kumpulan permukaan bertekstur dalam 1 mesh, warna verteks = bayangan sudut palsu
  constructor() { this.p = []; this.n = []; this.u = []; this.c = []; }
  quad(o, U, V, n, S, shade, uv = 1 / 3) {
    const vtx = (i, j) => { const a = i / S, b = j / S, x = o[0] + U[0] * a + V[0] * b, y = o[1] + U[1] * a + V[1] * b, z = o[2] + U[2] * a + V[2] * b; this.p.push(x, y, z); this.n.push(...n); n[1] ? this.u.push(x * uv, z * uv) : this.u.push((n[0] ? z : x) * uv, y * uv); const s = shade(a, b); this.c.push(s, s, s); };
    for (let i = 0; i < S; i++) for (let j = 0; j < S; j++) { vtx(i, j); vtx(i + 1, j); vtx(i + 1, j + 1); vtx(i, j); vtx(i + 1, j + 1); vtx(i, j + 1); }
  }
  block(o, uv = 1 / 3, li = 1) { const { x0, x1, z0, z1, top: h } = o, x = x1 - x0, z = z1 - z0, s = (a, b) => (.5 + .5 * b) * li, one = () => li; this.quad([x0, 0, z1], [x, 0, 0], [0, h, 0], [0, 0, 1], 2, s, uv); this.quad([x1, 0, z0], [-x, 0, 0], [0, h, 0], [0, 0, -1], 2, s, uv); this.quad([x1, 0, z1], [0, 0, -z], [0, h, 0], [1, 0, 0], 2, s, uv); this.quad([x0, 0, z0], [0, 0, z], [0, h, 0], [-1, 0, 0], 2, s, uv); this.quad([x0, h, z1], [x, 0, 0], [0, 0, -z], [0, 1, 0], 1, one, uv); }
  mesh(mat) { const g = new THREE.BufferGeometry(); for (const [k, a, n] of [['position', this.p, 3], ['normal', this.n, 3], ['uv', this.u, 2], ['color', this.c, 3]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, n)); const m = new THREE.Mesh(g, mat); scene.add(m); return m; }
}
const lamps = []; let doorMesh, leds, lampPts, lampCol, lampMesh;
const solid = (c, r) => world.at(c, r) === '#';

// cahaya lampu neon dihitung sekali di awal lalu disimpan di warna verteks, jadi gratis saat main
const liCache = new Map();
function lightAt(x, z, cx, cz) {
  x += (cx - x) * .14; z += (cz - z) * .14; const k = Math.round(x * 2.5) * 1000 + Math.round(z * 2.5); if (liCache.has(k)) return liCache.get(k);
  let v = .2; for (const l of lamps) { if (l.bad) continue; const d = (l.x - x) ** 2 + (l.z - z) ** 2; if (d < 60 && world.los(l.x, 3, l.z, x, 2.2, z)) v += .95 / (1 + d * .28); } v = Math.min(1.12, v); liCache.set(k, v); return v;
}
function buildMap(T) {
  const wall = new Quads, floor = new Quads, ceil = new Quads, crate = new Quads, deco = [], tint = (c, l) => new THREE.Color(c).multiplyScalar(l);
  for (let r = 0; r < H; r++) for (let c = 0; c < WD; c++) if (!solid(c, r) && !'PEXBT'.includes(world.at(c, r)) && (c + r * 2) % 4 === 1) lamps.push({ x: (c + .5) * C, z: (r + .5) * C, f: Math.random() * 99, bad: (c * 7 + r * 5) % 9 < 3, v: 0 });
  const e = (t, on) => on ? .55 + .45 * Math.min(1, t * 2.6) : 1;
  for (let r = 0; r < H; r++) for (let c = 0; c < WD; c++) {
    if (solid(c, r)) continue; const x = c * C, z = r * C, X = x + C / 2, Z = z + C / 2, k = world.at(c, r), W = solid(c - 1, r), E = solid(c + 1, r), N = solid(c, r - 1), S = solid(c, r + 1);
    const li = (a, b) => lightAt(a, b, X, Z), lc = li(X, Z), sh = (a, b) => e(a, W) * e(1 - a, E) * e(b, S) * e(1 - b, N) * li(x + a * C, z + C - b * C);
    floor.quad([x, 0, z + C], [C, 0, 0], [0, 0, -C], [0, 1, 0], 4, sh); ceil.quad([x, CEIL, z], [C, 0, 0], [0, 0, C], [0, -1, 0], 4, (a, b) => sh(a, 1 - b));
    const v = b => (.6 + .4 * Math.min(1, b * 4)) * (1 - .3 * Math.max(0, b * 2 - 1)), bb = (w, d, px, pz) => deco.push({ g: box(w, .13, d), c: tint('#7d6a38', lc), p: [px, .065, pz] });
    if (N) { wall.quad([x, 0, z], [C, 0, 0], [0, CEIL, 0], [0, 0, 1], 4, (a, b) => v(b) * e(a, W) * e(1 - a, E) * li(x + a * C, z)); bb(C, .04, X, z + .02); }
    if (S) { wall.quad([x + C, 0, z + C], [-C, 0, 0], [0, CEIL, 0], [0, 0, -1], 4, (a, b) => v(b) * e(a, E) * e(1 - a, W) * li(x + C - a * C, z + C)); bb(C, .04, X, z + C - .02); }
    if (W) { wall.quad([x, 0, z + C], [0, 0, -C], [0, CEIL, 0], [1, 0, 0], 4, (a, b) => v(b) * e(a, S) * e(1 - a, N) * li(x, z + C - a * C)); bb(.04, C, x + .02, Z); }
    if (E) { wall.quad([x + C, 0, z], [0, 0, C], [0, CEIL, 0], [-1, 0, 0], 4, (a, b) => v(b) * e(a, N) * e(1 - a, S) * li(x + C, z + a * C)); bb(.04, C, x + C - .02, Z); }
    if (N && (c * 11 + r * 3) % 5 === 0) deco.push({ g: box(.13, .2, .03), c: tint('#e6ddc0', lc), p: [X + .7, .42, z + .015] }, { g: box(.05, .03, .035), c: '#2a2416', p: [X + .7, .46, z + .016] }, { g: box(.05, .03, .035), c: '#2a2416', p: [X + .7, .38, z + .016] }); // stopkontak
    for (const o of world.cells[r * WD + c]) {
      if (k === 'L' || k === 'P') wall.block(o, 1 / 3, lc); if (k === 'B' || k === 'T') crate.block(o, .45, lc);
      if (k === 'L') deco.push({ g: box(C, .07, C), c: tint('#6b4a2a', lc), p: [X, LOW - .03, Z] }, { g: box(C + .04, .13, C + .04), c: tint('#7d6a38', lc), p: [X, .065, Z] });
      if (k === 'P') deco.push({ g: box(1.26, .13, 1.26), c: tint('#7d6a38', lc), p: [X, .065, Z] });
      if (k === 'B' || k === 'T') for (const y of [.05, CRATE - .04]) deco.push({ g: box(2.66, .1, 2.66), c: tint('#4a2d17', lc), p: [X, y, Z] });
    }
  }
  for (const [x, z] of world.barrels || []) deco.push({ g: box(.74, .52, .74), c: '#a57c4c', p: [x, .26, z] }, { g: box(.56, .42, .56), c: '#b58a57', p: [x - .04, .73, z + .03], r: [0, .35, 0] }, { g: box(.1, .53, .75), c: '#cdb27c', p: [x, .262, z] }); // kardus
  const L = (map, normalMap, color = '#fff') => new THREE.MeshLambertMaterial({ ...(map && { map }), ...(normalMap && { normalMap }), color, vertexColors: true });
  wall.mesh(L(T.wall)); floor.mesh(L(T.floor, T.floor_n)); ceil.mesh(L(T.ceiling)); crate.mesh(L(T.crate));
  scene.add(new THREE.Mesh(bake(deco), skinMat));

  // panel lampu neon; yang rusak kedip-kedip pakai 2 PointLight yang pindah ke lampu rusak terdekat
  const lg = new THREE.InstancedMesh(box(1.44, .05, .94), new THREE.MeshBasicMaterial({ color: '#fff', fog: false }), lamps.length); lampMesh = lg; const o = new THREE.Object3D(), pp = []; lampCol = new Float32Array(lamps.length * 3);
  lamps.forEach((l, i) => { o.position.set(l.x, CEIL - .015, l.z); o.updateMatrix(); lg.setMatrixAt(i, o.matrix); lg.setColorAt(i, new THREE.Color('#fffbe6')); pp.push(l.x, CEIL - .16, l.z); }); scene.add(lg);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pp, 3)); g.setAttribute('color', new THREE.BufferAttribute(lampCol, 3));
  lampPts = new THREE.Points(g, new THREE.PointsMaterial({ map: glowTex, size: 2.6, opacity: .55, vertexColors: true, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false })); scene.add(lampPts);

  // gerbang keluar
  const dq = new THREE.MeshLambertMaterial({ map: T.plate, color: '#fff' }), st = canvasTex(256, 32, (g, w, h) => { g.fillStyle = '#1c1814'; g.fillRect(0, 0, w, h); g.fillStyle = '#d6a21e'; for (let i = -1; i < 9; i++) { g.beginPath(); g.moveTo(i * 32, h); g.lineTo(i * 32 + 16, h); g.lineTo(i * 32 + 32, 0); g.lineTo(i * 32 + 16, 0); g.fill(); } }), sm = new THREE.MeshLambertMaterial({ map: st });
  doorMesh = new THREE.Group(); doorMesh.position.set(world.gate.x, 0, world.gate.z); const slab = new THREE.Mesh(box(C, CEIL, .36), dq); slab.position.y = CEIL / 2; doorMesh.add(slab);
  for (const y of [.5, 2.9]) { const s = new THREE.Mesh(box(C, .34, .4), sm); s.position.y = y; doorMesh.add(s); } scene.add(doorMesh);
  leds = [-1, 1].map(s => { const m = new THREE.Mesh(box(.26, .26, .12), new THREE.MeshBasicMaterial({ color: '#ff2211', fog: false })); m.position.set(world.gate.x + s * .5, 3.2, world.gate.z + .24); const gl = glow('#ff2211', 1.3); m.add(gl); m.gl = gl; scene.add(m); return m; });
  const out = new THREE.Mesh(new THREE.PlaneGeometry(C, CEIL), new THREE.MeshBasicMaterial({ color: '#dff0ff', fog: false })); out.position.set(world.exit.x, CEIL / 2, world.exit.z - 1.45); scene.add(out);

  // papan petunjuk: panah dihitung dari rute sebenarnya ke gerbang
  world.door.top = 0; const F = world.field(world.gate.x, world.gate.z); world.door.top = CEIL; let made = 0;
  const sign = a => canvasTex(256, 96, (g, w, h) => { g.fillStyle = '#12291b'; g.fillRect(0, 0, w, h); g.strokeStyle = '#8fe0a0'; g.lineWidth = 5; g.strokeRect(6, 6, w - 12, h - 12); g.fillStyle = '#a9f5b8'; g.font = '700 44px "Barlow Condensed",sans-serif'; g.textAlign = 'center'; g.fillText('KELUAR', a ? 128 - a * 26 : 128, 63); if (a) { g.beginPath(); g.moveTo(128 + a * 100, 48); g.lineTo(128 + a * 64, 24); g.lineTo(128 + a * 64, 72); g.fill(); } });
  const mats = { '-1': 0, 1: 0 };
  for (let r = 1; r < H - 1; r++) for (let c = 1; c < WD - 1; c++) { if (made > 13 || (c * 3 + r * 5) % 6 || !'.W'.includes(world.at(c, r))) continue; const i = r * WD + c;
    const nx = [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(([a, b]) => !solid(c + a, r + b)).sort((p, q) => F[i + p[0] + p[1] * WD] - F[i + q[0] + q[1] * WD])[0]; if (!nx) continue;
    for (const [a, b] of nx[0] ? [[0, -1], [0, 1]] : [[-1, 0], [1, 0]]) if (solid(c + a, r + b)) { const ry = a ? -a * Math.PI / 2 : b < 0 ? 0 : Math.PI, right = [Math.cos(ry), -Math.sin(ry)], s = Math.sign(nx[0] * right[0] + nx[1] * right[1]); const m = new THREE.Mesh(new THREE.PlaneGeometry(1.2, .45), mats[s] ||= new THREE.MeshBasicMaterial({ map: sign(s), color: '#9a9a9a' })); m.position.set((c + .5 + a * .492) * C, 2.6, (r + .5 + b * .492) * C); m.rotation.y = ry; scene.add(m); made++; break; } }
}
const pool = [0, 1].map(() => { const l = new THREE.PointLight('#ffe9b0', 0, 10, 1.3); scene.add(l); return { l, i: -1 }; });
let lampT = 0;
function updateLamps(dt, t) {
  const p = cam.position; if ((lampT -= dt) < 0) { lampT = .3; const o = lamps.map((l, i) => [l.bad ? (l.x - p.x) ** 2 + (l.z - p.z) ** 2 : 1e9, i]).sort((a, b) => a[0] - b[0]).slice(0, 2).map(x => x[1]); for (const q of pool) if (!o.includes(q.i)) { const f = o.find(i => !pool.some(k => k.i === i)); if (f !== undefined) { q.i = f; q.l.intensity = 0; } } }
  lamps.forEach((l, i) => { const s = l.bad ? (Math.sin(t * 13 + l.f) + Math.sin(t * 31 + l.f * 3) > .35 ? .9 : .04) : 1; l.v = l.bad ? damp(l.v, s, 24, dt) : 1; lampCol[i * 3] = l.v; lampCol[i * 3 + 1] = .92 * l.v; lampCol[i * 3 + 2] = .66 * l.v; if (l.bad) lampMesh.setColorAt(i, LC.setRGB(.1 + .9 * l.v, .09 + .88 * l.v, .06 + .74 * l.v)); }); lampPts.geometry.attributes.color.needsUpdate = lampMesh.instanceColor.needsUpdate = true;
  for (const q of pool) { const l = lamps[q.i]; if (!l) continue; q.l.position.set(l.x, CEIL - .5, l.z); q.l.intensity = damp(q.l.intensity, l.v * 9, 20, dt); }
}
const LC = new THREE.Color();
// debu melayang di sekitar kamera
const dustN = 130, dust = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(Array.from({ length: dustN * 3 }, () => rnd(-5, 5)), 3)), new THREE.PointsMaterial({ map: glowTex, color: '#b8a58a', size: .035, transparent: true, opacity: .55, depthWrite: false })); dust.frustumCulled = false; scene.add(dust);
function updateDust(dt) { const a = dust.geometry.attributes.position, p = cam.position; for (let i = 0; i < dustN; i++) { let x = a.getX(i) + dt * .06, y = a.getY(i) - dt * .05, z = a.getZ(i) + dt * .03; x = p.x + ((x - p.x + 5) % 10 + 10) % 10 - 5; z = p.z + ((z - p.z + 5) % 10 + 10) % 10 - 5; y = ((y % CEIL) + CEIL) % CEIL; a.setXYZ(i, x, y, z); } a.needsUpdate = true; }

/* ================= KEYCARD ================= */
const cardTex = canvasTex(128, 80, (g, w, h) => { g.fillStyle = '#ffc83d'; g.fillRect(0, 0, w, h); g.fillStyle = '#241503'; g.fillRect(0, 12, w, 15); g.font = '700 30px sans-serif'; g.fillText('S-9', 10, 62); g.fillRect(88, 42, 26, 24); });
const cardG = box(.42, .27, .02), cardM = new THREE.MeshBasicMaterial({ map: cardTex, color: '#c9b9a0' });
function addCard(x, y, z, spot) { const m = new THREE.Mesh(cardG, cardM); m.position.set(x, y + .55, z); m.add(glow('#a86a10', 1.5)); scene.add(m); const c = { m, x, y: y + .55, z, spot, got: false }; G.cards.push(c); return c; }

/* ================= STATE RONDE ================= */
const input = new Controls($('touch'), $('stickL'), $('stickR'));
const G = {
  world, survivors: [], monster: null, cards: [], got: 0, gateOpen: false, searched: new Set, claimed: new Map, blood: null,
  hear(p) { const dx = p.x - cam.position.x, dz = p.z - cam.position.z, d = Math.hypot(dx, dz), y = cam.rotation.y; return [d, d < .1 ? 0 : (dx * Math.cos(y) - dz * Math.sin(y)) / d * .85]; },
  noise(p, r, who) { bot?.hearNoise(p, r, who); },
  botMayPick() { return role === 'monster' || this.botPicked < 1; },
  pick(c, who, remote) { c.got = true; if (mode === 'online' && !remote) net.send({ t: 'pick', i: world.cardSpots.indexOf(c.spot) }); scene.remove(c.m); this.got++; if (!who.isPlayer) this.botPicked++; sfx.card(); leds.forEach((l, i) => { if (i < this.got) { l.material.color.set('#37ff6a'); l.gl.material.color.set('#37ff6a'); } }); const n = Math.min(2, this.got); toast(who.isPlayer ? (n < 2 ? 'Keycard dapet. Sisa 1 lagi' : 'Lengkap! Ikutin papan KELUAR') : `${who.name} nemu keycard (${n}/2)`); hud(); },
  openGate(who, remote) { if (this.gateOpen) return; this.gateOpen = true; if (mode === 'online' && !remote) net.send({ t: 'gate' }); world.door.top = 0; const [d, p] = this.hear(world.gate); sfx.gate(p, d); sfx.alarm(); toast(role === 'monster' ? 'Gerbang kebuka! Jaga pintunya' : who?.isPlayer ? 'Gerbang kebuka, LARI!' : `${who?.name ?? 'Seseorang'} buka gerbang, LARI!`); if (bot) { bot.sleep = 0; if (bot.state !== 'chase') { bot.state = 'alert'; bot.goal = { x: world.gate.x, z: world.gate.z + 3 }; bot.look = 6; } } },
  escape(s) { s.escaped = true; s.g.visible = false; for (const x of s.sil) x.visible = false; toast(`${s.name} berhasil kabur`); hud(); },
  // orang lain nyapa: temen dekat yang gak lagi kabur bales dada-dada
  greetAll(p) { this.hail = p; let n = 0; for (const s of this.survivors) if (!s.isPlayer && !s.escaped && Math.hypot(s.pos.x - p.x, s.pos.z - p.z) < 11 && s.greet()) { const [d, q] = this.hear(s.pos); setTimeout(() => sfx.ook(d, q), 150 + n++ * 220); } },
  // luka dari cakaran yang digambar: HP turun bertahap tapi bentuk lukanya tetap sesuai gambar
  wound(s) { if (!s.alive) return; const n = s.stage + 1; s.stage = n; s.hp = HP[n]; s.say = 1.2; const [d, p] = this.hear(s.pos); sfx.cry(d, p); if (n === 3) { s.alive = false; s.downT = 0; this.blood.mark(s.pos.x, s.pos.z, 1.7); toast(`${s.name} tumbang`); release(false); } hud(); },
  damage(s, from) { // inti sistem luka: 100 > 60 > 25 > 0
    if (s.net) { net.send({ t: 'hit' }, s.id); this.blood.burst(s.pos.x, s.pos.y + .8, s.pos.z, 0, 0, 26); const [d, p] = this.hear(s.pos); sfx.hit(d, p); return; }
    if (!s.alive) return; const n = s.stage + 1; s.hp = HP[n]; s.setStage(n); s.boost = 2.4; let dx = s.pos.x - from.x, dz = s.pos.z - from.z; const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l;
    const [d, p] = this.hear(s.pos); sfx.hit(d, p);
    if (s.isPlayer) { const y = s.pos.y + .62, f = [-Math.sin(s.yaw), -Math.cos(s.yaw)]; this.blood.burst(s.pos.x + f[0] * .9, y, s.pos.z + f[1] * .9, f[0] * .3, f[1] * .3, 34); s.vel.x += dx * 4.5; s.vel.z += dz * 4.5; s.vel.y += 1.6; flash = 1; shake = 1; try { navigator.vibrate?.([90, 40, 140]); } catch { } }
    else { this.blood.burst(s.pos.x, s.pos.y + .8, s.pos.z, dx * .6, dz * .6, 30); s.flinch = s.say = 1; sfx.cry(d, p); }
    this.blood.mark(s.pos.x, s.pos.z, rnd(.7, 1.1), s.pos.y);
    if (n === 3) { s.alive = false; s.downT = 0; this.blood.mark(s.pos.x + .2, s.pos.z, 1.9, s.pos.y); if (s.isPlayer) { sfx.down(); specWait = 2.2; } else toast(`${s.name} tumbang`); }
    else if (s.isPlayer) toast(n === 1 ? 'Lengan kiri sobek. Dorongan melemah' : 'Kritis! Cari tempat ngumpet'); hud();
  },
  onChase(s) { if (s.isPlayer) shake = Math.max(shake, .35); },
};
let role = 'survivor', mode = 'public', state = 'load', me = null, bot = null, sonar, time = 0, roundT = 0, flash = 0, shake = 0, specWait = 0, spec = -1, specYaw = 0, specPitch = -.3;
let hold = null, holdT = 0, pen = null, ripT = 0; const debris = [], ray = new THREE.Raycaster(), P1 = new THREE.Vector3(), N1 = new THREE.Vector3();
let near = 1, hintT = 0, heartT = 0, breathT = 0, pingCd = 0, creakT = 6, hint = 0, menuMon, menuBot, corpse, claws;

const toastEl = $('toast'); let toastT = 0; const toast = (s, d = 3) => { toastEl.textContent = s; toastEl.classList.add('on'); toastT = d; };
function hud() {
  $('hud').dataset.role = role; const alive = G.survivors.filter(s => s.alive && !s.escaped).length;
  $('cards').textContent = role === 'monster' ? `SURVIVOR: ${alive}/${G.survivors.length}` : `KEYCARD: ${Math.min(2, G.got)}/2`;
  $('cond').textContent = role === 'monster' ? `KEYCARD: ${Math.min(2, G.got)}/2` : `${STAGE_NAME[me?.stage ?? 0]} ${me?.hp ?? 100}%`; $('bloodrim').style.opacity = role === 'survivor' && me ? [0, .28, .9, 1][me.stage] : 0;
}
function clearRound() { release(false); while (debris.length) scene.remove(debris.pop().m); for (const f of friends.values()) dropBody(f); for (const s of G.survivors) if (!s.isPlayer) s.dispose(); me?.dispose(); bot?.dispose(); corpse?.dispose(); me = bot = corpse = null; G.survivors = []; for (const c of G.cards) scene.remove(c.m); G.cards = []; G.got = G.botPicked = 0; G.gateOpen = false; G.searched.clear(); G.claimed.clear(); G.monster = null; world.door.top = CEIL; if (doorMesh) doorMesh.position.y = 0; leds?.forEach(l => { l.material.color.set('#ff2211'); l.gl.material.color.set('#ff2211'); }); G.blood.clear(); sonar.t = 9; spec = -1; specWait = 0; flash = shake = 0; pingCd = 0; $('danger').style.opacity = 0; $('warn').textContent = ''; }

function start(m, r, at) {
  clearRound(); mode = m; role = r; state = 'play'; roundT = 0; hint = 0; hintT = rnd(30, 45); input.reset(); input.role = r; input.enabled = true; if (hands.on) setTimeout(() => { if (me) me.pitch = -.3; }); menuMon.g.visible = menuBot.g.visible = false;
  document.body.className = mode === 'private' ? 'private' : mode === 'online' ? 'private online' : ''; voice.setRole(r); revT = 0; $('code').textContent = m === 'online' ? `ROOM: ${net.code}` : ''; if (okPortrait) document.body.classList.add('okp'); $('over').className = '';
  const S = world.spawn, far = world.cardSpots.filter(s => Math.hypot(s.x - S.x, s.z - S.z) > 14).sort(() => Math.random() - .5), a = far[0], b = far.find(s => Math.hypot(s.x - a.x, s.z - a.z) > 20) || far[1];
  if (m === 'online' && !net.isHost && net.first?.cards) { for (const q of net.first.cards.slice(0, 2)) { const s = world.cardSpots[q.i]; if (s) { const c = addCard(s.x, s.y, s.z, s); if (q.got) { c.got = true; scene.remove(c.m); G.got++; } } } if (net.first.gate) { G.gateOpen = true; world.door.top = 0; } }
  else for (const s of [a, b]) addCard(s.x, s.y, s.z, s);
  const spots = [[-3, 0], [3, 0], [0, -3], [-6, 0]];
  if (r === 'survivor') {
    me = new SurvivorPlayer(scene, world); me.reset(at?.x ?? S.x, at?.z ?? S.z, at?.yaw ?? 0); G.survivors.push(me); me.onNoise = (p, rad) => { G.noise(p, rad, me); if (m === 'online') net.send({ t: 'slap', v: +(rad / 24).toFixed(2) }); };
    me.onWave = () => { G.greetAll(me.pos); if (m === 'online') net.send({ t: 'wave' }); };
    me.onPlant = (s, x, z, type) => { if (s.stage === 2 && type !== 'wall') G.blood.mark(x, z, rnd(.25, .5), s.pos.y); };
  } else { claws = makeClaws(); me = new MonsterPlayer(scene, world, claws); const w = m !== 'public' ? S : world.waypoints[2]; me.reset(at?.x ?? w.x, at?.z ?? w.z, at?.yaw ?? (m !== 'public' ? 0 : Math.PI)); G.monster = m === 'public' ? me : null; }
  if (m === 'public') { const n = r === 'monster' ? 4 : 3; for (let i = 0; i < n; i++) { const s = new SurvivorBot(scene, G, i); s.reset(S.x + spots[i][0], S.z + spots[i][1]); G.survivors.push(s); if (r === 'survivor') s.wave = rnd(1.5, 2.6); } if (r === 'survivor') { bot = new MonsterBot(scene, G); const w = world.waypoints.filter(w => Math.hypot(w.x - S.x, w.z - S.z) > 26); const k = w[Math.random() * w.length | 0]; bot.reset(k.x, k.z); G.monster = bot; } toast(r === 'monster' ? 'Buru mereka sebelum 2 keycard kekumpul' : hands.on ? 'Ayun tangan dari atas ke bawah, sekali ayun sekali lompat' : KB ? 'W buat ngayuh dua tangan, geser mouse buat nengok' : 'Dorong analog ke DEPAN, terus TARIK ke belakang', 5); }
  else if (m === 'online') { if (r === 'monster') { me.onNoise = () => net.send({ t: 'slap', v: .8 }); if (!at) { me.pos.z -= 15; me.yaw = Math.PI; } } G.hail = me.pos; if (!at) me.pos.x += rnd(-2, 2); toast(`Kode room: ${net.code}. Kasih ke temen lu`, 6); }
  else { [[-1.9, -2.6], [1.9, -2.6]].forEach(([x, z], i) => { const s = new SurvivorBot(scene, G, i, true); s.reset(S.x + x, S.z + z); s.yaw = Math.PI; G.survivors.push(s); }); G.hail = me.pos; toast(r === 'monster' ? 'Mode tes: cakar monyet latihannya' : 'Mode tes: bebas, gak ada monster', 4); }
  G.hail = me.pos; hud(); $('bPing').style.setProperty('--cd', 0);
}
function end(win, title, text) { state = 'end'; input.enabled = false; input.reset(); try { document.exitPointerLock?.(); } catch { } $('over').className = 'on' + (win ? ' win' : ''); $('ovT').textContent = title; $('ovP').textContent = text; $('ovA').textContent = 'Main Lagi'; if (win) sfx.win(); }
function pause() { if (state !== 'play') return; if (mode === 'online') { input.reset(); if (document.hidden) return; } state = 'pause'; input.enabled = false; input.reset(); if (mode !== 'online') setPaused(true); try { document.exitPointerLock?.(); } catch { } $('over').className = 'on win'; $('ovT').textContent = 'JEDA'; $('ovP').textContent = KB ? 'WASD kayuh, Shift kencang, C pelan, Spasi lompat, E ambil, klik/F cakar, Q sonar, G dada-dada' : 'Maju: dorong analog ke depan, tarik balik. Mundur: tahan ke belakang sebentar, terus dorong ke depan. Dada-dada: tahan analog di atas terus goyang kiri kanan.'; $('ovA').textContent = 'Lanjut'; }
function toMenu() { net.close(); friends.clear(); clearRound(); state = 'menu'; setPaused(false); input.enabled = false; $('over').className = ''; document.body.className = 'menu' + (okPortrait ? ' okp' : ''); menuMon.g.visible = true; $('bloodrim').style.opacity = 0; $('danger').style.opacity = 0; $('warn').textContent = ''; }

/* ================= TOMBOL ================= */
const eyes = new Eyes($('cam')), hands = new Hands(eyes); let eyeBusy = false;
eyes.say = (s, done) => { $('eyeSay').textContent = s; if (s && state === 'play') toast(s, 2.5); if (done) setTimeout(() => { if (eyes.c) $('eyeSay').textContent = ''; }, 2500); };
async function toggleEyes() {
  if (eyeBusy) return; initAudio(); sfx.click(); const b = $('goEye');
  if (eyes.on) { eyes.stop(); $('eyeSay').textContent = ''; } else { eyeBusy = true; b.querySelector('b').textContent = 'GERAK KEPALA: NYALAIN…'; try { await eyes.start(); } catch (e) { $('eyeSay').textContent = e.message; } eyeBusy = false; }
  if (!eyes.on) hands.stop(); camUI();
}
function camUI() {
  $('goEye').setAttribute('aria-pressed', eyes.on); $('goEye').querySelector('b').textContent = `GERAK KEPALA: ${eyes.on ? 'NYALA' : 'MATI'}`; $('goHand').setAttribute('aria-pressed', hands.on); $('goHand').querySelector('b').textContent = `TANGAN ASLI: ${hands.on ? 'NYALA' : 'MATI'}`;
  $('eyeBox').hidden = !eyes.on; $('eyeBox').classList.toggle('big', hands.on); document.documentElement.classList.toggle('camhands', hands.on); setRole(role);
}
hands.say = eyes.say; eyes.covered = r => hands.covers(r);
$('goHand').onclick = async () => { // butuh kamera yang sama dengan pelacak mata
  if (eyeBusy) return; if (hands.on) { hands.stop(); $('eyeSay').textContent = ''; return camUI(); }
  if (!eyes.on) { await toggleEyes(); if (!eyes.on) return; } else { initAudio(); sfx.click(); }
  eyeBusy = true; $('goHand').querySelector('b').textContent = 'TANGAN ASLI: NYALAIN…'; try { await hands.start(); } catch (e) { $('eyeSay').textContent = e.message; } eyeBusy = false; camUI();
};
/* tangan kamera -> analog virtual, plus aksi yang gak perlu mencet tombol */
let reachT = 0, slashT = 0;
function applyHands(now, dt) {
  hands.update(now, dt); let near = null; if (hands.on && role === 'monster' && !hold) near = grabTarget();
  [input.L, input.R].forEach((s, i) => {
    const h = hands.h[i]; const seen = now - h.seen < 1500; if (h.on && s.id === null && !hold && (seen || !input.kActive)) { s.cam = true; s.active = true; s.x = h.x; s.y = h.y; s.fist = h.fist && !near; s.fg = h.lost ? null : h.fg; s.tilt = h.tilt; if (h.swing) { s.swing = h.swing; h.swing = 0; } } else if (s.cam) { s.cam = false; if (s.id === null) s.up(); }
    if (role !== 'monster' || !h.on || h.lost) return;
    if (h.fist && near && !hold) { grab(near); return; }
    if ((slashT -= dt) < 0 && !hold && Math.abs(h.vx) > 1.7 && Math.abs(h.vx) > Math.abs(h.vy) * 1.6) { slashT = .8; input.press('attack'); } // sabet ke samping = cakar
  });
  if (hold) for (const h of hands.h) h.swing = 0;
  if (hold && hands.on) { const h = !hands.h[0].lost ? hands.h[0] : hands.h[1]; // telapak kebuka = kuku nempel, dikepal = kukunya diangkat
    if (h.on && !h.lost && !h.fist) input.draw = { id: 'cam', x: clamp((h.sx - .5) * 1.5 + .5, 0, 1) * innerWidth, y: clamp((h.sy - .5) * 1.5 + .5, 0, 1) * innerHeight }; else if (input.draw?.id === 'cam') input.draw = null; }
}
$('goEye').onclick = toggleEyes; $('bCenter').onclick = () => { sfx.click(); eyes.center(); }; eyes.done = () => { hands.center(); sfx.click(); };
$('bSens').onclick = () => { sfx.click(); eyes.sens = (eyes.sens + 1) % 3; $('bSens').textContent = 'Belok: ' + SENS[eyes.sens][0]; };
// bidikan di tengah layar selama nyetel mata: cincinnya keisi sambil datanya dikumpulin
function drawAim() {
  const a = $('aim'), on = eyes.on && !eyes.c; if (a.hidden === on) a.hidden = !on; if (!on) return; const wait = performance.now() < eyes.calAt, bad = !eyes.face ? 'Muka kamu gak keliatan kamera' : eyes.occ ? 'Turunin tangan dulu, mukanya ketutup' : '';
  $('aimRing').style.strokeDashoffset = 100 - eyes.progress * 100; a.classList.toggle('bad', !!bad); const s = bad || (wait ? 'Liat titik ini' : 'Tahan, kepala lurus ke depan'); if ($('aimSay').textContent !== s) $('aimSay').textContent = s;
}
let rateT = 0;
function drawEye() { if (hands.on && performance.now() - rateT > 500) { rateT = performance.now(); $('rate').textContent = `lacak ${Math.round(hands.fps)}x/dtk`; } $('rate').hidden = !hands.on; const v = $('cam'), q = v.videoWidth ? v.videoWidth / v.videoHeight : 0; if (q && q !== drawEye.q) { drawEye.q = q; $('eyeView').style.aspectRatio = q; }  if (!eyes.on) return; hands.h.forEach((h, i) => { const e = $(i ? 'dotR' : 'dotL'); e.style.display = h.on ? 'block' : 'none'; if (h.on) { e.style.left = h.sx * 100 + '%'; e.style.top = h.sy * 100 + '%'; e.className = (h.fist ? 'fist' : '') + (h.under ? ' under' : '') + (performance.now() - h.pulse < 220 ? ' hop' : ''); if (h.under) e.style.top = '94%'; } }); const d = $('eyeDot'); d.style.left = clamp(50 + eyes.x * 1.4, 4, 96) + '%'; d.style.top = clamp(50 - eyes.y * 2, 6, 94) + '%'; d.className = !eyes.face || eyes.occ ? 'lost' : eyes.outX ? 'turn' : ''; }
const KB = matchMedia('(pointer:fine)').matches; let okPortrait = false;
const HOW = { survivor: 'Gunakan analog kiri & kanan untuk menggerakkan tangan: dorong ke depan, lalu tarik ke belakang buat maju. Geser tengah layar untuk menoleh, atau nyalain GERAK KEPALA.', monster: 'Jalannya sama, ngayuh dua analog, tapi sekali ayun lebih jauh. Geser layar buat nengok. CAKAR buat nyerang, AMBIL buat nangkep pelari terus gambar cakaran pakai jari, SONAR buat liat siluet nembus tembok.' };
const HOWH = { survivor: 'Senderin tabletnya, duduk agak mundur. Ayun tangan dari atas ke bawah = sekali lompat, gantian kiri kanan. Belokin kepala = nengok. Lagi males? Ayunin telunjuk doang juga bisa. Kepalan ditahan terus diayun = mundur.', monster: 'Ayun gantian kiri kanan buat jalan. Sabet ke samping = cakar. Kepalin tangan pas deket pelari = tangkep, terus buka telapak buat gambar cakaran.' };
const HOWK = ' Keyboard: WASD, Shift, C, Spasi, E, F, Q, G dada.';
function setRole(r) { role = r; document.querySelectorAll('[data-role]').forEach(b => b.setAttribute?.('aria-checked', b.dataset.role === r)); $('how').textContent = document.documentElement.classList.contains('camhands') ? HOWH[r] : HOW[r] + (KB ? HOWK : ''); }
document.querySelectorAll('.roles button').forEach(b => b.onclick = () => { initAudio(); sfx.click(); setRole(b.dataset.role); }); setRole('survivor');
async function go(m) { initAudio(); setPaused(false); startDrone(); sfx.click(); start(m, role); if (!KB) try { await document.documentElement.requestFullscreen?.({ navigationUI: 'hide' }); await screen.orientation?.lock?.('landscape'); } catch { } }
$('goPublic').onclick = () => go('public'); $('goPrivate').onclick = () => go('private');
$('rotOk').onclick = () => { okPortrait = true; document.body.classList.add('okp'); };
$('ovA').onclick = () => { if (state === 'pause') { setPaused(false); $('over').className = ''; state = 'play'; input.enabled = true; } else start(mode, role); };
$('ovB').onclick = toMenu; $('bPause').onclick = pause; $('bQuit').onclick = () => finish(true);
$('bNext').onclick = () => { spec++; };
for (const [id, a] of [['bJump', 'jump'], ['bAct', 'act'], ['bAttack', 'attack'], ['bPing', 'ping'], ['bWave', 'wave']]) $(id).addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); input.press(a); });
addEventListener('keydown', e => { if (e.code === 'Escape' || e.code === 'KeyP') pause(); if (e.code === 'KeyR' && eyes.on) eyes.center(); });
document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
$('bPanel').onclick = () => $('bPanel').setAttribute('aria-expanded', $('bPanel').getAttribute('aria-expanded') !== 'true');
$('panel').onclick = e => {
  const d = e.target.dataset.d; if (!d || state !== 'play') return; sfx.click();
  if (d === 'pos') { me.pos.set(world.spawn.x, 0, world.spawn.z); me.vel.set(0, 0, 0); me.yaw = 0; me.pitch = -.12; toast('Balik ke titik awal', 1.5); }
  if (d === 'role') { const p = { x: me.pos.x, z: me.pos.z, yaw: me.yaw }; if (mode === 'online') { net.first = { cards: net.on.welcome().cards, gate: G.gateOpen }; const h = net.isHost; net.isHost = false; start('online', role === 'survivor' ? 'monster' : 'survivor', p); net.isHost = h; } else start('private', role === 'survivor' ? 'monster' : 'survivor', p); }
  if (d === 'voice') { if (!voice.on) { toast('Nyalain VOICE dulu'); return; } toast('Ngomong sekarang, 3 detik…', 3); voice.test().then(() => toast('Ini suara lu di telinga temen', 2.5), () => toast('Gagal ngerekam')); }
  if (d === 'card' && mode === 'private') { const x = me.pos.x - Math.sin(me.yaw) * 1.7, z = me.pos.z - Math.cos(me.yaw) * 1.7; const ok = world.heightAt(x, z) < 2; addCard(ok ? x : me.pos.x, ok ? world.heightAt(x, z) : me.pos.y, ok ? z : me.pos.z, null); toast('Keycard muncul di depan', 1.5); }
  if (d === 'gore') { const t = role === 'survivor' ? me : G.survivors.filter(s => !s.net).sort((a, b) => a.pos.distanceTo(me.pos) - b.pos.distanceTo(me.pos))[0]; if (!t) return; if (t.stage >= 3) heal(t); else { G.damage(t, { x: t.pos.x - Math.sin(t.yaw), z: t.pos.z - Math.cos(t.yaw) }); toast(`Tahap ${t.stage + 1}: ${STAGE_NAME[t.stage]} (${t.hp}%)`); } }
};
function heal(t) { t.hp = 100; t.alive = true; t.restore?.(); t.setStage(0); if (t.isPlayer) { t.eyeY = .4; specWait = 0; spec = -1; } else t.fall = 0; toast('Pulih: SEHAT (100%)', 1.5); hud(); }

/* ================= LOGIKA PER FRAME ================= */
function finish(force) {
  const downed = G.survivors.filter(s => !s.alive).length, esc = G.survivors.filter(s => s.escaped).length, left = G.survivors.length - downed - esc; if (left && !force) return;
  if (role === 'monster') end(downed > esc, downed > esc ? 'BERBURU SUKSES' : 'MEREKA LOLOS', `${downed} tumbang, ${esc} kabur, dalam ${clock()}.`); else end(false, 'TUMBANG', `Kamu kena di menit ${clock()}. ${esc} temen berhasil kabur.`);
}
/* ================= VOICE CHAT & MAIN BARENG ================= */
const voice = new Voice(), net = new Net(() => voice.stream), friends = new Map(); let netT = 0, revT = 0, callT = 0;
const num = (v, d = 0) => Number.isFinite(v) ? v : d;
$('goVoice').onclick = async () => { initAudio(); sfx.click(); if (voice.on) voice.stop(); else try { voice.setRole(role); await voice.start(); $('eyeSay').textContent = ''; } catch (e) { $('eyeSay').textContent = e.message; } voiceUI(); };
function voiceUI() { $('goVoice').setAttribute('aria-pressed', voice.on); $('goVoice').querySelector('b').textContent = `VOICE CHAT: ${voice.on ? 'NYALA' : 'MATI'}`; $('bTalk').classList.toggle('on', voice.on); }
function friend(id) { let f = friends.get(id); if (!f) friends.set(id, f = { id, i: friends.size, role: null, o: null }); return f; }
function setFriend(f, r) { // bikin ulang badannya kalau dia ganti peran
  if (f.o && f.role === r) return; dropBody(f); f.role = r; const n = f.net ||= { x: world.spawn.x, y: 0, z: world.spawn.z, yaw: 0, h: [-.3, .1, -.2, .3, .1, -.2], atk: 0 };
  if (r === 'monster') f.o = new MonsterFriend(scene, G); else { f.o = new SurvivorBot(scene, G, f.i, true); f.o.id = f.id; G.survivors.push(f.o); } f.o.net = n; f.o.pos.set(n.x, n.y, n.z); hud();
}
function dropBody(f) { if (!f.o) return; const i = G.survivors.indexOf(f.o); if (i >= 0) G.survivors.splice(i, 1); f.o.dispose(); f.o = null; if (state === 'play') hud(); }
net.on.join = id => { friend(id); sfx.ping(0, .6); toast('Temen masuk room!'); };
net.on.leave = id => { const f = friends.get(id); if (f) { dropBody(f); friends.delete(id); } voice.drop(id); if (mode === 'online') toast('Temen keluar'); };
net.on.stream = (id, st) => voice.add(id, st);
net.on.welcome = () => ({ cards: G.cards.map(c => ({ i: world.cardSpots.indexOf(c.spot), got: c.got })), gate: G.gateOpen });
net.on.hi = m => { net.first = m; };
net.on.msg = (id, m) => {
  const f = friend(id); if (mode !== 'online' || state === 'menu') return;
  if (m.t === 's' && Array.isArray(m.p) && Array.isArray(m.h) && m.h.length === 6) {
    f.last = time; setFriend(f, m.r === 'monster' ? 'monster' : 'survivor'); const n = f.net; n.x = clamp(num(m.p[0]), 0, WD * C); n.y = clamp(num(m.p[1]), 0, CEIL); n.z = clamp(num(m.p[2]), 0, H * C); n.yaw = num(m.p[3]); n.h = m.h.map(v => clamp(num(v), -4, 4)); n.atk = clamp(num(m.a), 0, 1);
    f.o.shut = clamp(num(m.b), 0, 1); f.vol = clamp(num(m.v), 0, 1); if (f.role === 'survivor') { const g = clamp(num(m.g) | 0, 0, 3); if (g !== f.o.stage) { f.o.setStage(g); f.o.hp = HP[g]; f.o.alive = g < 3; hud(); } }
  } else if (m.t === 'slap' && f.o) { const [d, p] = G.hear(f.o.pos); if (d < 20) f.role === 'monster' ? sfx.step(d, p) : sfx.slap(clamp(num(m.v), .1, 1), 'floor', p, d); }
  else if (m.t === 'hit' && role === 'survivor' && f.o && Math.hypot(f.o.pos.x - me.pos.x, f.o.pos.z - me.pos.z) < 6) G.damage(me, f.o.pos);
  else if (m.t === 'pick') { const c = G.cards.find(c => !c.got && world.cardSpots.indexOf(c.spot) === m.i); if (c) G.pick(c, { name: 'Temen' }, true); }
  else if (m.t === 'gate') G.openGate({ name: 'Temen' }, true);
  else if (m.t === 'wave' && f.o) toast('Temen dada ke kamu', 1.5);
};
function netTick(dt) {
  if (mode !== 'online') return; for (const f of friends.values()) if (f.o && time - f.last > 6) { dropBody(f); toast('Temen kamu keputus', 2); } // muncul lagi sendiri kalau nyambung balik
  for (const f of friends.values()) if (f.o) { const [d, p] = G.hear(f.o.pos); voice.place(f.id, d, p); f.o.talk = damp(f.o.talk, f.vol || 0, 18, dt); if (f.role === 'monster') f.o.update(dt); }
  if ((netT -= dt) < 0 && net.c.size) { netT = .066; const S = me.S, h = me.hands.flatMap(q => [q.vis.x * S, q.vis.y * S + me.eyeY, q.vis.z * S]).map(v => +v.toFixed(2)); net.send({ t: 's', r: role, p: [me.pos.x, me.pos.y, me.pos.z, me.yaw].map(v => +v.toFixed(3)), h, g: me.stage, a: role === 'monster' ? +claws.atk.toFixed(2) : 0, b: +(eyes.on ? eyes.lid : 0).toFixed(2), v: +voice.level.toFixed(2) }); }
  if (role === 'survivor' && !me.alive && (revT += dt) > 6) { revT = 0; heal(me); me.pos.set(world.spawn.x, 0, world.spawn.z); }
}
// ngomong kenceng kedengeran monster, dan monyet lain kadang nyaut
function voiceTick(dt) { if (!voice.on || role !== 'survivor' || !me.alive) return; if (voice.level > .25 && (callT -= dt) < 0) { callT = 1; G.noise(me.pos, 5 + voice.level * 13, me); const n = G.survivors.find(s => !s.isPlayer && !s.net && s.alive && !s.escaped && Math.hypot(s.pos.x - me.pos.x, s.pos.z - me.pos.z) < 9); if (n && Math.random() < .3) { const [d, p] = G.hear(n.pos); sfx.ook(d, p); } } }
const roomSay = t => { $('roomSay').textContent = t; };
$('goRoom').onclick = () => { initAudio(); sfx.click(); $('room').classList.add('on'); roomSay('Mainnya cuma sama orang yang punya kodenya. Kasih kodenya ke temen lu sendiri aja.'); };
$('roomX').onclick = () => $('room').classList.remove('on');
async function enter(fn) { for (const b of ['roomNew', 'roomGo']) $(b).disabled = true; try { initAudio(); net.close(); for (const f of friends.values()) dropBody(f); friends.clear(); await fn(); $('room').classList.remove('on'); go('online'); } catch (e) { net.close(); roomSay(e.message); } for (const b of ['roomNew', 'roomGo']) $(b).disabled = false; }
$('roomNew').onclick = () => enter(async () => { roomSay('Bikin room…'); await net.host(); });
$('roomGo').onclick = () => { const c = $('roomCode').value.toUpperCase().replace(/[^A-Z]/g, ''); if (c.length !== 5) return roomSay('Kodenya 5 huruf'); enter(async () => { roomSay('Nyambung…'); await net.join(c); }); };
$('bTalk').onclick = () => $('goVoice').onclick();
/* avatar kecil: monyet kita sendiri, kedip dan mulutnya ngikutin orangnya */
const avS = new THREE.Scene(), avC = new THREE.PerspectiveCamera(26, 1, .1, 10); avS.background = new THREE.Color('#3b3216'); avS.add(new THREE.HemisphereLight('#fff2cc', '#c9b684', 3)); let avB, avM;
function drawAvatar(dt) {
  const on = (eyes.on || voice.on) && state !== 'load'; if ($('avatar').hidden === on) $('avatar').hidden = !on; if (!on) return; const mon = role === 'monster';
  if (!avB) { avB = new SurvivorBot(avS, G, 4, true); avM = monsterModel(); avS.add(avM.g); avM.g.rotation.y = Math.PI; }
  avB.g.visible = !mon; avM.g.visible = mon; if (mon) { avC.position.set(0, 1.95, 3); avC.lookAt(0, 1.92, .5); avM.head.rotation.set(-voice.level * .15 + (eyes.on ? eyes.up / 57.3 * .7 : 0), eyes.on ? eyes.yaw / 57.3 * 1.2 : 0, eyes.on ? eyes.roll / 57.3 : 0); monsterFace(avM, voice.level, dt, eyes.on ? eyes.lid : 0); } else { avB.wave = 0; avB.shut = eyes.on ? eyes.lid : undefined; avB.talk = voice.level; avB.update(dt); avB.yaw = Math.PI; const tl = eyes.on ? eyes.roll / 57.3 * .8 : 0; avB.g.rotation.set(eyes.on ? eyes.up / 57.3 * .7 : 0, Math.PI + (eyes.on ? eyes.yaw / 57.3 * 1.2 : 0), tl, 'YXZ'); avB.pos.x = -Math.sin(tl) * .95; avB.pos.y = (1 - Math.cos(tl)) * .95; /* miringnya berporos di leher */ avC.position.set(0, 1.25, 1.95); avC.lookAt(0, 1.16, 0); }
  const r = $('avatar').getBoundingClientRect(), y = innerHeight - r.bottom; avC.aspect = r.width / r.height; avC.updateProjectionMatrix(); renderer.setScissorTest(true); renderer.setViewport(r.left, y, r.width, r.height); renderer.setScissor(r.left, y, r.width, r.height); renderer.render(avS, avC); renderer.setScissorTest(false); renderer.setViewport(0, 0, innerWidth, innerHeight);
}
const clock = () => `${roundT / 60 | 0}:${String(roundT % 60 | 0).padStart(2, '0')}`;
function interact(dt) {
  let act = null; if (role === 'survivor' && me.alive) {
    for (const c of G.cards) if (!c.got && Math.hypot(c.x - me.pos.x, c.z - me.pos.z) < 1.9 && Math.abs(c.y - me.pos.y - .6) < 1.5) act = { t: 'AMBIL', f: () => G.pick(c, me) };
    if (!act && !G.gateOpen && Math.hypot(world.gate.x - me.pos.x, world.gate.z - me.pos.z) < 2.6) act = { t: 'BUKA GERBANG', f: () => { if (G.got >= 2) G.openGate(me); else { sfx.deny(); toast(`Butuh 2 keycard, baru ada ${G.got}`); } } };
  }
  if (role === 'monster') { if (hold) act = { t: 'LEPASIN', f: () => release(false) }; else { const s = grabTarget(); if (s) act = { t: 'AMBIL', f: () => grab(s) }; } }
  const b = $('bAct'); if (b.hidden !== !act) b.hidden = !act; if (act && b.textContent !== act.t) b.textContent = act.t; const auto = hands.on && act && role === 'survivor' && (act.t === 'AMBIL' || G.got >= 2); reachT = auto ? reachT + dt : 0; if ((input.take('act') || reachT > .35) && act) { reachT = 0; act.f(); }
}
/* ----- Monster ngambil pelari, lalu nyakar sambil digambar pakai jari ----- */
function grabTarget() { let t = null, b = 2.5; for (const s of G.survivors) { if (!s.alive || s.escaped || s.net) continue; const dx = s.pos.x - me.pos.x, dz = s.pos.z - me.pos.z, d = Math.hypot(dx, dz), a = Math.atan2(-dx, -dz) - me.yaw; if (d < b && (Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) < .9 || d < 1) && world.los(me.pos.x, 1.9, me.pos.z, s.pos.x, s.pos.y + .8, s.pos.z)) { b = d; t = s; } } return t; }
function grab(s) { hold = s; holdT = 10; pen = null; s.held = true; s.wave = 0; me.held = claws.hold = true; input.drawMode = true; input.draw = null; input.lookId = null; $('hud').classList.add('holding'); try { document.exitPointerLock?.(); } catch { } const [d, p] = G.hear(s.pos); sfx.cry(d, p); sfx.slap(.8); toast(hands.on ? 'Buka telapak terus gerakin buat nyakar. Pelan = robek dikit, kenceng = dalem' : 'Geser jari di badannya buat nyakar. Pelan = robek dikit, kenceng = dalem', 4.5); }
function release(free) {
  if (input.L.cam) input.L.cam = false;
  if (!hold) return; const s = hold; hold = pen = null; s.held = false; if (me) me.held = false; if (claws) { claws.hold = false; claws.pen = null; } input.drawMode = false; input.draw = null; $('hud').classList.remove('holding'); $('warn').textContent = '';
  s.path = null; s.goal = null; s.pos.y = Math.max(0, s.pos.y); s.boost = 2.6; if (free) { me.slow = 1.6; const [d, p] = G.hear(s.pos); sfx.cry(d, p); toast(`${s.name} lepas!`, 1.5); }
}
function updateHold(dt) {
  const s = hold, fx = -Math.sin(me.yaw), fz = -Math.cos(me.yaw), c = me.rig.position; me.pitch = damp(me.pitch, -.04, 8, dt);
  const d = Math.max(.6, Math.min(1.08, world.ray(me.pos.x, 1.5, me.pos.z, fx, 0, fz, 1.5) - .2)); s.pos.set(c.x + fx * d, c.y - .92, c.z + fz * d); s.yaw = me.yaw + Math.PI;
  if (!s.dummy) { holdT -= dt; const w = holdT < 5 ? `DIA LEPAS DALAM ${Math.ceil(holdT)}` : ''; if ($('warn').textContent !== w) $('warn').textContent = w; if (holdT <= 0) return release(true); }
  const D = input.draw; if (!D) { pen = claws.pen = null; return; } if (!pen) pen = { x: D.x, y: D.y, sp: 0, last: [], id: D.id };
  const mv = Math.hypot(D.x - pen.x, D.y - pen.y); pen.sp = damp(pen.sp, mv / innerHeight / Math.max(dt, .008), 14, dt); const deep = clamp((pen.sp - .45) / 1.5, 0, 1);
  s.g.rotation.set(0, s.yaw, 0, 'YXZ'); s.g.updateMatrixWorld(true); me.camera(cam); cam.updateMatrixWorld(true); const list = ['body', 'L', 'R'].filter(k => s.parts[k].visible).map(k => s.parts[k]);
  // jari bisa loncat jauh antar frame, jadi dipecah biar garisnya nyambung
  const st = Math.min(6, Math.max(1, Math.ceil(mv / (innerHeight * .035)))); let cutArm = null, hitC = null;
  for (let i = 1; i <= st && !cutArm; i++) { const x = pen.x + (D.x - pen.x) * i / st, y = pen.y + (D.y - pen.y) * i / st;
    for (let f = 0; f < 3; f++) { // tiga kuku sejajar, tegak lurus arah sabetan
      const ux = mv > .5 ? -(D.y - pen.y) / mv : 1, uy = mv > .5 ? (D.x - pen.x) / mv : 0, o = (f - 1) * innerHeight * .026;
      ray.setFromCamera({ x: (x + ux * o) / innerWidth * 2 - 1, y: 1 - (y + uy * o) / innerHeight * 2 }, cam); const h = ray.intersectObjects(list, false)[0]; if (!h) { pen.last[f] = null; continue; }
      const k = h.object === s.parts.body ? 'body' : h.object === s.parts.L ? 'L' : 'R'; P1.copy(h.point); h.object.worldToLocal(P1); const L = pen.last[f]; if (f === 1) hitC = h.point.clone();
      if (L && L.k === k) { const l = L.p.distanceTo(P1); if (l < .006) continue; if (l < .2 && s.scratch(k, L.p, P1, N1.copy(h.face.normal), deep, f === 1) === 'putus') cutArm = k; } pen.last[f] = { k, p: P1.clone() };
    } }
  if (hitC) { claws.pen = cam.worldToLocal(hitC.clone()); if (mv > 2 && (ripT -= dt) < 0) { ripT = .16; sfx.rip(deep); if (deep > .3) G.blood.burst(hitC.x, hitC.y, hitC.z, -fx * .3, -fz * .3, 3 + deep * 6 | 0); } }
  else { const t = .95 * Math.tan(cam.fov * Math.PI / 360); claws.pen = { x: (D.x / innerWidth * 2 - 1) * t * cam.aspect, y: (1 - D.y / innerHeight * 2) * t, z: -.95 }; }
  pen.x = D.x; pen.y = D.y;
  if (cutArm) { const m = s.sever(cutArm); scene.add(m); debris.push({ m, v: new THREE.Vector3(fz * (cutArm === 'L' ? -1 : 1) * 1.4 - fx, 2.2, -fx * (cutArm === 'L' ? -1 : 1) * 1.4 - fz), w: rnd(3, 6) }); if (debris.length > 8) scene.remove(debris.shift().m); G.blood.burst(m.position.x, m.position.y, m.position.z, 0, 0, 30); sfx.hit(1, 0); shake = .4; pen.last = []; toast('Lengannya putus', 1.5); G.wound(s); }
  else if (s.cut > 1.15) { s.cut = 0; G.wound(s); }
}
function updateDebris(dt) { for (const d of debris) { if (d.done) continue; d.v.y -= 9 * dt; d.m.position.addScaledVector(d.v, dt); d.m.rotation.x += d.w * dt; const f = world.heightAt(d.m.position.x, d.m.position.z, 2) + .1; if (d.m.position.y < f) { d.m.position.y = f; d.m.rotation.set(Math.PI / 2, 0, d.w); d.done = true; G.blood.mark(d.m.position.x, d.m.position.z, .7); } } }
function updateMonsterRole(dt) {
  if (hold) { input.take('attack'); input.take('ping'); pingCd = Math.max(0, pingCd - dt); return updateHold(dt); }
  pingCd = Math.max(0, pingCd - dt); $('bPing').style.setProperty('--cd', (pingCd / 20).toFixed(3)); const lab = pingCd > 0 ? Math.ceil(pingCd) + 's' : 'SONAR'; if ($('bPing').textContent !== lab) $('bPing').textContent = lab;
  if (input.take('ping')) { if (pingCd > 0) toast('Sonar belum siap', 1); else { pingCd = 20; sonar.fire(me.pos, '#ff5a2a', 46); sfx.ping(0, 1.2); for (const s of G.survivors) s.reveal = 5; } }
  if (input.take('attack')) claws.swing();
  if (claws.atk > 0 && claws.atk < .6 && !claws.did) { claws.did = true; let t = null, b = 2.75; for (const s of G.survivors) { if (!s.alive || s.escaped) continue; const dx = s.pos.x - me.pos.x, dz = s.pos.z - me.pos.z, d = Math.hypot(dx, dz), a = Math.abs(Math.atan2(Math.sin(Math.atan2(-dx, -dz) - me.yaw), Math.cos(Math.atan2(-dx, -dz) - me.yaw))); if (d < b && (a < .8 || d < 1) && world.los(me.pos.x, 2, me.pos.z, s.pos.x, s.pos.y + .8, s.pos.z)) { b = d; t = s; } } if (t) { G.damage(t, me.pos); me.slow = 2.1; shake = .35; try { navigator.vibrate?.(50); } catch { } } }
}
const threat = () => bot || [...friends.values()].filter(f => f.o && f.role === 'monster').sort((a, b) => a.o.pos.distanceTo(me.pos) - b.o.pos.distanceTo(me.pos))[0]?.o;
function updateSurvivorRole(dt) {
  const bot = threat(); if (me.alive && bot) {
    const d = Math.hypot(bot.pos.x - me.pos.x, bot.pos.z - me.pos.z), chase = bot.state === 'chase' && bot.target === me, near = clamp(1 - d / 17, 0, 1), k = Math.max(near, me.stage === 2 ? .55 : 0);
    $('danger').style.opacity = (near * .75 * (.75 + .25 * Math.sin(time * 6)) + (chase ? .25 : 0)).toFixed(2); const w = chase ? 'LARI!' : d < 10 ? 'DIA DEKAT' : ''; if ($('warn').textContent !== w) $('warn').textContent = w;
    if (k > 0 && (heartT -= dt) < 0) { heartT = 1.15 - k * .75; sfx.heart(.25 + k * .7); }
    if ((hintT -= dt) < 0) { hintT = rnd(30, 45); const [, p] = G.hear(bot.pos); sonar.fire(bot.pos, '#ff3b30', 30); sfx.ping(p, .8); const a = Math.atan2(bot.pos.x - me.pos.x, -(bot.pos.z - me.pos.z)) + me.yaw + rnd(-.35, .35), e = $('arc'); e.style.transform = `rotate(${a}rad)`; e.classList.remove('on'); void e.offsetWidth; e.classList.add('on'); }
  } else { $('danger').style.opacity = 0; $('warn').textContent = ''; if (me.alive && me.stage === 2 && (heartT -= dt) < 0) { heartT = .62; sfx.heart(.6); } }
  if (me.alive && me.stage === 2 && (breathT -= dt) < 0) { breathT = 1.9; sfx.breath(.5); }
  // tuntunan buat yang belum paham kayuhan
  if (hint === 0 && roundT > 7 && me.travel < 1.2) { hint = 1; toast(hands.on ? 'Ayun tangan dari atas ke bawah. Gantian kiri kanan' : KB ? 'Tahan W. Shift buat ngebut tapi berisik' : 'Kayuh: analog ke atas, terus tarik ke bawah. Gantian kiri kanan', 6); } else if (hint < 2 && me.travel > 9) { hint = 2; if (mode === 'public') toast('Hentakan kencang kedengeran monster. Pelan = aman', 4); }
  if (me.alive && G.gateOpen && me.pos.z < world.exit.z + 1.2 && Math.abs(me.pos.x - world.exit.x) < 2) { if (mode !== 'public') { toast('Kabur berhasil! Balik ke awal'); sfx.win(); me.pos.set(world.spawn.x, 0, world.spawn.z); me.vel.set(0, 0, 0); } else end(true, 'KAMU LOLOS', `Keluar dalam ${clock()} dengan kondisi ${me.hp}%.`); }
}
const V = new THREE.Vector3();
function spectate(dt) {
  const L = G.survivors.filter(s => s !== me && s.alive && !s.escaped); if (bot) L.push(bot); if (!L.length) L.push(me); const t = L[((spec % L.length) + L.length) % L.length];
  specYaw -= input.lookX; specPitch = clamp(specPitch - input.lookY, -1.1, .3); input.lookX = input.lookY = 0; $('specName').textContent = t === me ? 'Kamu tumbang' : `Nonton: ${t === bot ? 'Monster' : t.name}`;
  const h = t === bot ? 2.4 : 1.2, dx = Math.sin(specYaw), dz = Math.cos(specYaw); let d = 0; while (d < 3.6 && world.heightAt(t.pos.x + dx * (d + .4), t.pos.z + dz * (d + .4)) < 3) d += .2;
  V.set(t.pos.x + dx * d, clamp(t.pos.y + h - Math.sin(specPitch) * 2.4, .4, CEIL - .3), t.pos.z + dz * d); cam.position.lerp(V, 1 - Math.exp(-9 * dt)); cam.rotation.set(specPitch, specYaw, 0, 'YXZ');
}
// lirikan mata -> tolehan kamera. Geser jari/mouse tetap bisa dan menang kalau lagi dipakai.
let manual = 0;
function eyeLook(dt) {
  if (input.lookId !== null || Math.abs(input.lookX) + Math.abs(input.lookY) > .002) manual = 1.2; manual -= dt; if (!eyes.on || !eyes.c || hold) return;
  input.lookX += eyes.rate * dt; if (manual < 0 && spec < 0) input.lookY += (me.pitch - ((hands.on ? -.3 : -.1) + eyes.outY * .75)) * 2.4 * dt;
}
function step(dt) {
  time += dt; if (toastT > 0 && (toastT -= dt) <= 0) toastEl.classList.remove('on');
  if (state === 'menu') { menuBot.g.visible = true; menuBot.shut = eyes.on ? eyes.lid : undefined; menuBot.talk = voice.level; menuBot.update(dt); menuBot.yaw = Math.PI + .25; cam.position.set(world.spawn.x - .9 + Math.sin(time * .3) * .2, 1.2, world.spawn.z + .6); cam.rotation.set(.03, .02 + Math.sin(time * .23) * .06, 0, 'YXZ'); poseMonster(menuMon, 0, false, 0, time, 1); }
  else if (state === 'play') {
    roundT += dt; input.update(dt); applyHands(performance.now(), dt); eyeLook(dt); const down = role === 'survivor' && !me.alive;
    if (down && spec < 0 && mode === 'public' && (specWait -= dt) < 0) { spec = 0; specYaw = me.yaw; corpse = new SurvivorBot(scene, G, 4, true); corpse.reset(me.pos.x, me.pos.z); corpse.pos.y = me.pos.y; corpse.yaw = me.yaw; corpse.setStage(2); corpse.alive = false; me.rig.visible = false; document.body.classList.add('spec'); $('warn').textContent = ''; $('bloodrim').style.opacity = .25; }
    me.update(dt, input); if (role === 'monster') updateMonsterRole(dt);
    for (const s of G.survivors) if (!s.isPlayer && !s.escaped) { s.update(dt); if (s.dummy && !s.alive && (s.downT += dt) > 6) heal(s); }
    netTick(dt); voiceTick(dt); corpse?.update(dt); bot?.update(dt); if (spec >= 0) spectate(dt); else me.camera(cam); interact(dt); if (role === 'survivor') updateSurvivorRole(dt);
    if (mode === 'public' && state === 'play' && G.survivors.every(s => !s.alive || s.escaped) && (role === 'monster' || spec >= 0)) finish();
    if ((creakT -= dt) < 0) { creakT = rnd(7, 19); sfx.creak(); }
  }
  if (G.gateOpen && doorMesh.position.y < CEIL) doorMesh.position.y = Math.min(CEIL, doorMesh.position.y + dt * 1.9);
  for (const c of G.cards) if (!c.got) { c.m.rotation.y = time * 1.6; c.m.position.y = c.y + Math.sin(time * 2 + c.x) * .06; }
  flash = Math.max(0, flash - dt * 1.7); $('flash').style.opacity = (flash * .5 * (Math.sin(flash * 24) > -.3 ? 1 : .35)).toFixed(2); shake = Math.max(0, shake - dt * 1.8);
  if (shake) { cam.position.x += rnd(-1, 1) * shake * .06; cam.position.y += rnd(-1, 1) * shake * .06; cam.rotation.z += rnd(-1, 1) * shake * .05; }
  // senter meredup kalau nempel tembok, biar gak silau putih
  const fy = cam.rotation.y, wd = world.ray(cam.position.x, cam.position.y, cam.position.z, -Math.sin(fy), 0, -Math.cos(fy), 4); near = damp(near, clamp(wd / 4, .16, 1), 10, dt);
  torch.intensity = (role === 'monster' && state !== 'menu' ? 5 : 9) * (Math.sin(time * 1.7) * Math.sin(time * 23.1) > .93 ? .45 : 1) * near; torch.color.set(role === 'monster' && state !== 'menu' ? '#ff9a7a' : '#ffe6bd'); hemi.intensity = role === 'monster' && state !== 'menu' ? 2.3 : 2.1;
  updateDebris(dt); G.blood.update(dt); sonar.update(dt); updateLamps(dt, time); updateDust(dt); 
}
// loop + resolusi adaptif: kalau HP kewalahan, resolusi turun sendiri
let last = 0, acc = 0, n = 0;
function loop(t) {
  requestAnimationFrame(loop); const raw = (t - last) / 1000; last = t; eyes.tick(t, Math.min(raw, .05)); hands.tick(t); eyes.slow = hands.on; drawEye(); drawAim(); if (state === 'load') return; if (state === 'pause') { if (mode === 'online') { netTick(Math.min(raw, .05)); renderer.render(scene, cam); } return; } step(Math.min(raw, .05)); renderer.render(scene, cam); drawAvatar(Math.min(raw, .05));
  if (raw < .25) { acc += raw; if (++n >= 50) { const ms = acc / n * 1000; acc = n = 0; const o = dpr; if (ms > 21) dpr = Math.max(.5, dpr * .85); else if (ms < 17.2 && dpr < maxDpr) { dpr = Math.min(maxDpr, dpr * 1.06); } if (ms > 21) maxDpr = Math.max(.5, o * .95); if (Math.abs(o - dpr) > .01) resize(); } }
}
async function boot() {
  const L = new THREE.TextureLoader(), T = {}; await Promise.all(['wall', 'floor', 'floor_n', 'ceiling', 'crate', 'plate'].map(async k => { try { const t = await L.loadAsync(`textures/${k}.jpg`); t.wrapS = t.wrapT = THREE.RepeatWrapping; if (!k.endsWith('_n')) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 2; T[k] = t; } catch { T[k] = null; } }));
  buildMap(T); G.blood = new Blood(scene, world); sonar = new Sonar(scene); menuMon = monsterModel(); menuMon.g.position.set(world.spawn.x + 1.5, 0, world.spawn.z - 5.2); menuMon.g.rotation.y = Math.PI + .3; scene.add(menuMon.g); menuBot = new SurvivorBot(scene, G, 4, true); menuBot.reset(world.spawn.x + .62, world.spawn.z - 1.5);
  toMenu(); $('pubLabel').textContent = 'PUBLIC MATCH'; $('goPublic').disabled = $('goPrivate').disabled = $('goRoom').disabled = false; if (location.hash !== '#tes') requestAnimationFrame(loop); else window.__s9 = { drawAim, monsterFace, menuMon, step, grab, get hold() { return hold; }, debris, eyes, hands, voice, net, friends, drawAvatar, enter, toggleEyes, applyHands, render: () => renderer.render(scene, cam), G, input, world, start, cam, renderer, get me() { return me; }, get bot() { return bot; }, get state() { return state; }, get role() { return role; }, set role(r) { setRole(r); } };
}
boot();
