// combat.js: HP bertahap, darah & luka low-poly, serangan, sonar, AI Monster, dan bot Survivor.
import * as THREE from 'three';
import { bake, box, cyl, skinMat, handMat, clamp, damp } from './player.js';
import { sfx } from './audio.js';

export const HP = [100, 60, 25, 0];                       // tahap 1..4
export const STAGE_NAME = ['SEHAT', 'TERLUKA', 'KRITIS', 'TUMBANG'];
const rnd = (a, b) => a + Math.random() * (b - a);
const angDiff = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));

/* ================= DARAH: percikan 3D + bercak lantai ================= */
export class Blood {
  constructor(scene, world) {
    this.world = world; this.N = 110; this.M = 90; this.i = 0; this.j = 0; this.m = new THREE.Object3D();
    this.bits = new THREE.InstancedMesh(box(1, 1, 1), new THREE.MeshLambertMaterial({ color: '#7a0a10', emissive: '#2a0205' }), this.N);
    this.p = Array.from({ length: this.N }, () => ({ life: 0, pos: new THREE.Vector3(), vel: new THREE.Vector3(), s: 0 }));
    const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); g.fillStyle = '#fff';
    for (let k = 0; k < 34; k++) { const a = Math.random() * 6.28, r = Math.pow(Math.random(), 1.6) * 54; g.beginPath(); g.arc(64 + Math.cos(a) * r, 64 + Math.sin(a) * r, (1 - r / 60) * 17 + 1.5, 0, 7); g.fill(); }
    const t = new THREE.CanvasTexture(c), pg = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
    this.marks = new THREE.InstancedMesh(pg, new THREE.MeshLambertMaterial({ color: '#4a060b', map: t, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }), this.M);
    for (const x of [this.bits, this.marks]) { x.frustumCulled = false; scene.add(x); } this.clear();
  }
  clear() { this.m.scale.setScalar(0); this.m.position.set(0, -9, 0); this.m.updateMatrix(); for (let i = 0; i < this.N; i++) { this.p[i].life = 0; this.bits.setMatrixAt(i, this.m.matrix); } for (let i = 0; i < this.M; i++) this.marks.setMatrixAt(i, this.m.matrix); this.bits.instanceMatrix.needsUpdate = this.marks.instanceMatrix.needsUpdate = true; }
  burst(x, y, z, dx = 0, dz = 0, n = 26) {
    for (let k = 0; k < n; k++) { const q = this.p[this.i = (this.i + 1) % this.N]; q.life = rnd(.7, 1.5); q.pos.set(x + rnd(-.1, .1), y + rnd(-.1, .15), z + rnd(-.1, .1)); q.vel.set(dx * rnd(1, 4) + rnd(-1.8, 1.8), rnd(.6, 3.6), dz * rnd(1, 4) + rnd(-1.8, 1.8)); q.s = rnd(.018, .06); q.mark = k % 4 === 0; }
  }
  mark(x, z, s, y = 0) {
    const o = this.m; o.position.set(x, this.world.heightAt(x, z, y + 1) + .012, z); o.rotation.set(0, Math.random() * 6.28, 0); o.scale.set(s, 1, s * rnd(.7, 1.2)); o.updateMatrix();
    this.marks.setMatrixAt(this.j = (this.j + 1) % this.M, o.matrix); this.marks.instanceMatrix.needsUpdate = true;
  }
  update(dt) {
    let any = false; const o = this.m;
    for (let i = 0; i < this.N; i++) {
      const q = this.p[i]; if (q.life <= 0) continue; any = true; q.life -= dt; q.vel.y -= 9.5 * dt; q.pos.addScaledVector(q.vel, dt);
      if (q.pos.y < .02 && q.vel.y < 0) { q.pos.y = .02; q.vel.set(0, 0, 0); if (q.mark) { this.mark(q.pos.x, q.pos.z, rnd(.18, .5)); q.mark = false; } }
      o.position.copy(q.pos); o.rotation.set(q.life * 9, q.life * 7, 0); o.scale.setScalar(q.life > 0 ? q.s * Math.min(1, q.life * 3) : 0); o.updateMatrix(); this.bits.setMatrixAt(i, o.matrix);
    }
    if (any) this.bits.instanceMatrix.needsUpdate = true;
  }
}

/* ================= GELOMBANG SONAR ================= */
export class Sonar {
  constructor(scene) {
    const c = document.createElement('canvas'); c.width = 4; c.height = 64; const g = c.getContext('2d'), l = g.createLinearGradient(0, 0, 0, 64); l.addColorStop(0, '#000'); l.addColorStop(.8, '#777'); l.addColorStop(1, '#fff'); g.fillStyle = l; g.fillRect(0, 0, 4, 64);
    this.mat = new THREE.MeshBasicMaterial({ color: '#ff3b30', map: new THREE.CanvasTexture(c), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false });
    this.mesh = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1.5, 48, 1, true).translate(0, .75, 0), this.mat); this.mesh.visible = false; scene.add(this.mesh); this.t = 9;
  }
  fire(pos, color = '#ff3b30', range = 34) { this.mesh.position.set(pos.x, .02, pos.z); this.mat.color.set(color); this.t = 0; this.range = range; this.mesh.visible = true; }
  update(dt) { if (this.t > 2) { this.mesh.visible = false; return; } this.t += dt; const k = this.t / 2, r = .5 + this.range * k; this.mesh.scale.set(r, 1, r); this.mat.opacity = .8 * (1 - k); }
}

/* ================= GERAK AI (bersama) ================= */
function walk(world, e, tx, tz, speed, dt, r) {
  let dx = tx - e.pos.x, dz = tz - e.pos.z; const d = Math.hypot(dx, dz); if (d < .05) return d; dx /= d; dz /= d;
  const h = world.heightAt(e.pos.x, e.pos.z, 2); if (h > .5) speed *= .55; // manjat bikin lambat
  if (e.side > 0) { const t = dx; dx = dx * .3 - dz * e.dir; dz = dz * .3 + t * e.dir; e.side -= dt; }
  const s = Math.min(d, speed * dt), ox = e.pos.x, oz = e.pos.z; e.pos.x += dx * s; e.pos.z += dz * s;
  for (const o of world.near(e.pos.x, e.pos.z)) {
    if (o.top < 2) continue; const cx = clamp(e.pos.x, o.x0, o.x1), cz = clamp(e.pos.z, o.z0, o.z1), ax = e.pos.x - cx, az = e.pos.z - cz, l = Math.hypot(ax, az);
    if (l < r) { if (l > .001) { e.pos.x = cx + ax / l * r; e.pos.z = cz + az / l * r; } else { e.pos.x = ox; e.pos.z = oz; } }
  }
  if (Math.hypot(e.pos.x - ox, e.pos.z - oz) < s * .25 && s > .002) { e.stuck = (e.stuck || 0) + dt; if (e.stuck > .25) { e.stuck = 0; e.side = .5; e.dir = Math.random() < .5 ? 1 : -1; } } else e.stuck = 0;
  e.pos.y = damp(e.pos.y, world.heightAt(e.pos.x, e.pos.z, 2), 8, dt);
  e.yaw += clamp(angDiff(Math.atan2(-dx, -dz), e.yaw), -7 * dt, 7 * dt); return d;
}
function follow(world, e, tx, tz, speed, dt, r) {
  e.repath = (e.repath || 0) - dt;
  if (e.repath <= 0 || !e.path) { e.repath = rnd(.4, .6); e.path = world.path(e.pos.x, e.pos.z, tx, tz); }
  while (e.path.length > 1 && Math.hypot(e.path[0][0] - e.pos.x, e.path[0][1] - e.pos.z) < .7) e.path.shift();
  const n = e.path[0], last = e.path.length <= 1; walk(world, e, last ? tx : n[0], last ? tz : n[1], speed, dt, r);
  return Math.hypot(tx - e.pos.x, tz - e.pos.z);
}

/* ================= BOT SURVIVOR ================= */
const MEAT = '#a3161c', MEAT2 = '#d1423f', BONE = '#e6dcc0', BLOOD = '#6d0a10', ORG = '#8c2f4a';
const lean = [.35, 0, 0], SKIN = '#d9a67c', ico = (r, d = 1) => new THREE.IcosahedronGeometry(r, d);
function bodyGeo(col, dark, st) { // monyet: badan pendek, kepala bulat, mata dipasang terpisah biar bisa membesar
  const p = [
    { g: ico(.25), c: col, p: [0, .74, .02], r: lean, s: [1, 1.12, .8] }, { g: ico(.21), c: col, p: [0, .5, .08], s: [1, 1, .9] }, { g: ico(.16), c: dark, p: [0, .36, .1] }, { g: ico(.18), c: SKIN, p: [0, .66, -.09], r: lean, s: [.9, 1.15, .55] },
    ...[-1, 1].flatMap(k => [{ g: cyl(.105, .105, .05, 9), c: col, p: [k * .27, 1.2, -.03], r: [Math.PI / 2, 0, 0] }, { g: cyl(.068, .068, .06, 9), c: SKIN, p: [k * .275, 1.2, -.035], r: [Math.PI / 2, 0, 0] },          // kuping
      { g: ico(.105, 2), c: SKIN, p: [k * .08, 1.215, -.235], s: [1, 1.1, .5] }]),
    { g: ico(.25, 2), c: col, p: [0, 1.2, -.06] }, { g: ico(.12, 1), c: SKIN, p: [0, 1.08, -.27], s: [1.15, .75, .75] }, { g: box(.045, .02, .02), c: '#4a2c1c', p: [0, 1.125, -.36] }, { g: box(.11, .014, .02), c: '#4a2c1c', p: [0, 1.05, -.357] },
    { g: new THREE.ConeGeometry(.05, .13, 4), c: col, p: [0, 1.48, -.04], r: [.4, 0, 0] },
  ];
  for (let i = 0; i < 8; i++) p.push({ g: ico(.042 - i * .002, 0), c: i % 2 ? col : dark, p: [Math.sin(i * .5) * .07, .42 + i * i * .014, .3 + Math.sin(i * .42) * .26] }); // ekor
  if (st > 0) { // sobekan di bahu dan perut: otot + tulang low-poly
    p.push({ g: box(.2, .18, .05), c: BLOOD, p: [-.08, .74, -.17], r: lean }, { g: box(.15, .13, .05), c: MEAT, p: [-.08, .745, -.182], r: [.35, 0, .2] }, { g: box(.13, .022, .05), c: BONE, p: [-.08, .77, -.194], r: [.35, 0, .15] }, { g: box(.12, .022, .05), c: BONE, p: [-.075, .725, -.178], r: [.35, 0, .15] });
  }
  if (st > 1) {
    p.push({ g: box(.32, .3, .05), c: BLOOD, p: [0, .7, -.178], r: lean }, { g: box(.27, .25, .05), c: MEAT, p: [0, .7, -.19], r: lean });
    for (let i = 0; i < 4; i++) p.push({ g: box(.24 - i * .02, .02, .04), c: BONE, p: [.005, .79 - i * .05, -.232 + i * .018], r: [.35, 0, i % 2 ? .06 : -.05] });
    p.push({ g: new THREE.IcosahedronGeometry(.06, 0), c: ORG, p: [.05, .59, -.15] }, { g: new THREE.IcosahedronGeometry(.05, 0), c: MEAT2, p: [-.05, .58, -.15] }, { g: box(.1, .06, .03), c: BLOOD, p: [.08, 1.2, -.23] });
  }
  return bake(p);
}
function limbGeo(col, st) { // titik putar di bahu, panjang ke bawah
  const p = [{ g: cyl(.08, .07, .34, 7), c: col, p: [0, -.16, 0] }, { g: box(.15, .1, .18), c: SKIN, p: [0, -.72, -.02] }, { g: box(.14, .05, .1), c: '#b07f57', p: [0, -.73, -.14] }];
  if (!st) p.push({ g: cyl(.07, .075, .38, 7), c: col, p: [0, -.5, 0] });
  else { p.push({ g: box(.09, .36, .09), c: MEAT, p: [0, -.5, 0] }, { g: box(.03, .32, .03), c: BONE, p: [0, -.5, -.045] }, { g: box(.13, .1, .14), c: col, p: [0, -.63, 0] }); for (let i = 0; i < 4; i++) p.push({ g: new THREE.ConeGeometry(.04, .11, 3), c: i % 2 ? col : BLOOD, p: [(i % 2 ? 1 : -1) * .045, -.37, (i > 1 ? 1 : -1) * .045], r: [Math.PI, 0, 0] }); }
  return bake(p);
}
// garis cakaran: digambar segmen demi segmen di permukaan tubuh yang kena
const MZ = new THREE.Vector3(), MX = new THREE.Vector3(), MM = new THREE.Matrix4(), MC = new THREE.Color();
class Marks {
  constructor(part) { this.n = 0; this.m = new THREE.InstancedMesh(box(1, 1, 1), new THREE.MeshLambertMaterial({ color: '#fff', emissive: '#250204' }), 520); this.m.count = 0; this.m.frustumCulled = false; part.add(this.m); }
  seg(a, b, nor, w, lift, col) {
    MZ.subVectors(b, a); const l = MZ.length(); if (l < 1e-4) return; MZ.divideScalar(l); MX.crossVectors(nor, MZ); if (MX.lengthSq() < 1e-6) return; MX.normalize(); const y = new THREE.Vector3().crossVectors(MZ, MX);
    MM.makeBasis(MX.multiplyScalar(w), y.clone().multiplyScalar(.008), MZ.multiplyScalar(l + w * .6)); MM.setPosition((a.x + b.x) / 2 + y.x * lift, (a.y + b.y) / 2 + y.y * lift, (a.z + b.z) / 2 + y.z * lift);
    const i = this.n % 520; this.m.setMatrixAt(i, MM); this.m.setColorAt(i, MC.set(col)); this.n++; this.m.count = Math.min(520, this.n); this.m.instanceMatrix.needsUpdate = this.m.instanceColor.needsUpdate = true;
  }
}
const stubG = k => bake([{ g: cyl(.085, .078, .1, 7), c: k, p: [0, -.03, 0] }, { g: cyl(.07, .06, .05, 7), c: MEAT, p: [0, -.09, 0] }, { g: cyl(.024, .024, .13, 6), c: BONE, p: [0, -.11, 0] }]);
// kelopak: setengah bola seukuran mata, diputar dari belakang alis ke depan. Warnanya sama kayak kulit di sekitar mata
const lidG = bake([{ g: new THREE.SphereGeometry(.106, 12, 7, 0, 6.2832, 0, 1.62), c: '#e2b48b' }, { g: new THREE.TorusGeometry(.107, .007, 4, 10, 1.5), c: '#4a2c1c', r: [0, 0, .82] }]);
const eyeG = [-1, 1].map(k => bake([{ g: ico(.098, 2), c: '#ffffff', s: [1, 1.12, .6] }, { g: ico(.052, 1), c: '#120b08', p: [k * -.01, -.005, -.048], s: [1, 1.1, .5] }, { g: ico(.017, 0), c: '#ffffff', p: [k * -.01 + .02, .023, -.075] }]));
// suara pelan: mata biasa aja. Teriak: mata melotot gede
const eyeSize = v => { const t = clamp((v - .45) / .45, 0, 1); return .7 + .62 * t * t * (3 - 2 * t); };
const mouthG = ico(.05, 1), mouthM = new THREE.MeshLambertMaterial({ color: '#4d1216' });
const silMat = new THREE.MeshBasicMaterial({ color: '#ff4a2a', transparent: true, opacity: .75, depthTest: false, depthWrite: false, fog: false });
const COL = [['#7d7f86', '#565860'], ['#d09a3e', '#96682a'], ['#a5502c', '#74351d'], ['#4b3a33', '#33261f'], ['#7a4a2a', '#57331c']], NAMES = ['Dimas', 'Sari', 'Bagas', 'Wulan'];

const AD = new THREE.Vector3(0, -1, 0), AV = new THREE.Vector3(), AQ = new THREE.Quaternion();
function aim(part, x, y, z, h, i, len, k) { part.position.set(x, y, z); AV.set(h[i] - x, h[i + 1] - y, h[i + 2] - z); const l = AV.length() || 1; AQ.setFromUnitVectors(AD, AV.divideScalar(l)); part.quaternion.slerp(AQ, k); part.scale.y += (clamp(l / len, .5, 1.7) - part.scale.y) * k; }
export class SurvivorBot {
  constructor(scene, G, i, dummy = false) {
    this.G = G; this.i = i; this.name = NAMES[i % 4]; this.dummy = dummy; this.scene = scene; const [a, b] = COL[i % 5];
    this.geo = [0, 1, 2].map(s => ({ body: bodyGeo(a, b, s), L: limbGeo(a, s > 0 ? 1 : 0), R: limbGeo(a, s > 1 ? 1 : 0) }));
    this.g = new THREE.Group(); this.parts = {}; this.sil = [];
    for (const k of ['body', 'L', 'R']) {
      const m = this.parts[k] = new THREE.Mesh(this.geo[0][k], skinMat), s = new THREE.Mesh(this.geo[0][k], silMat);
      s.renderOrder = 20; s.visible = false; m.add(s); this.sil.push(s); this.g.add(m); if (k !== 'body') m.position.set(k === 'L' ? -.29 : .29, .9, -.06);
    }
    this.lids = [-1, 1].map(k => { const o = new THREE.Group(), w = new THREE.Group(), l = new THREE.Mesh(lidG, skinMat); o.position.set(k * .085, 1.23, -.28); w.scale.set(1.04, 1.16, .96); w.add(l); o.add(new THREE.Mesh(eyeG[k > 0 ? 1 : 0], skinMat), w); o.scale.setScalar(.7); this.parts.body.add(o); (this.eyes ||= []).push(o); return l; }); this.say = 0; this.bk = rnd(1, 4);
    this.mouth = new THREE.Mesh(mouthG, mouthM); this.mouth.position.set(0, 1.045, -.352); this.mouth.visible = false; this.parts.body.add(this.mouth); this.talk = 0;
    scene.add(this.g); this.pos = this.g.position; this.reset(0, 0);
  }
  reset(x, z) { for (const k of ['L', 'R']) this.parts[k].scale.y = 1; this.pos.set(x, 0, z); this.home = [x, z]; this.yaw = Math.random() * 6; this.hp = 100; this.alive = true; this.escaped = false; this.boost = 0; this.t = Math.random() * 9; this.tk = 0; this.wait = rnd(.5, 3); this.goal = null; this.flee = 0; this.reveal = 0; this.vel = 0; this.fall = 0; this.flinch = 0; this.g.visible = true; this.wave = 0; this.held = false; this.restore(); this.setStage(0); }
  restore() { // tumbuh lagi (dipakai mode tes dan ronde baru)
    for (const k in this.stubs || {}) this.g.remove(this.stubs[k]); this.stubs = {}; for (const k in this.marks || {}) this.marks[k].m.removeFromParent(); this.marks = {}; this.cut = 0; this.armCut = { L: 0, R: 0 }; for (const k of ['L', 'R']) this.parts[k].visible = true;
  }
  // badan temen online: posisi, arah, dan kedua tangannya persis kayak di layar dia
  follow(dt) {
    const n = this.net, k = 1 - Math.exp(-14 * dt), P = this.parts; this.pos.x += (n.x - this.pos.x) * k; this.pos.y += (n.y - this.pos.y) * k; this.pos.z += (n.z - this.pos.z) * k; this.yaw += angDiff(n.yaw, this.yaw) * k;
    this.fall = damp(this.fall, this.alive ? 0 : 1, 5, dt); P.body.position.y = 0; this.g.rotation.set(-this.fall * 1.45, this.yaw, this.fall * .35, 'YXZ');
    for (const [q, s, i] of [['L', -1, 0], ['R', 1, 3]]) aim(P[q], s * .29, .9, -.06, n.h, i, .74, k);
  }
  greet() { if (!this.alive || this.flee || this.held) return false; this.wave = 2.3; return true; }
  // satu goresan di bagian k. deep 0..1: pelan = garis tipis, kencang = lebar dan dalam
  scratch(k, a, b, nor, deep, main) {
    const M = this.marks[k] ||= new Marks(this.parts[k]), w = .007 + deep * .02;
    M.seg(a, b, nor, w + .008, .002, BLOOD); if (deep > .3) M.seg(a, b, nor, w * .75, .006, MEAT2); if (deep > .8) M.seg(a, b, nor, w * .22, .01, BONE);
    if (!main) return null; const l = a.distanceTo(b); this.cut += l * (.25 + deep * .9);
    if (k !== 'body' && deep > .55) { this.armCut[k] += l; if (this.armCut[k] > .2) return 'putus'; } return null;
  }
  sever(k) { // lengan lepas jadi benda sendiri, sisanya puntung low-poly
    const p = this.parts[k], m = new THREE.Mesh(p.geometry, skinMat); p.updateWorldMatrix(true, false); p.matrixWorld.decompose(m.position, m.quaternion, m.scale); if (this.marks[k]) { m.add(this.marks[k].m); delete this.marks[k]; }
    p.visible = false; const s = this.stubs[k] = new THREE.Mesh(stubG(COL[this.i % 5][0]), skinMat); s.position.set(k === 'L' ? -.29 : .29, .9, -.06); s.rotation.z = k === 'L' ? -.5 : .5; this.g.add(s); return m;
  }

  setStage(s) { this.stage = s; const g = this.geo[Math.min(s, 2)];['body', 'L', 'R'].forEach((k, i) => { this.parts[k].geometry = this.sil[i].geometry = g[k]; }); }
  think() {
    const G = this.G, W = G.world, M = G.monster; this.flee = Math.max(0, this.flee - .4);
    if (M) { const d = Math.hypot(M.pos.x - this.pos.x, M.pos.z - this.pos.z); if (d < 4.5 || (d < 12 && W.los(this.pos.x, 1, this.pos.z, M.pos.x, 2, M.pos.z))) { if (!this.flee) this.goal = null; this.flee = 2.6; } }
    if (this.flee && M) { // cari titik yang jauh dari monster tapi dekat dari dia sendiri
      if (this.goal?.flee && Math.random() < .8) return; const fm = W.field(M.pos.x, M.pos.z), fs = W.field(this.pos.x, this.pos.z); let best = -1e9;
      for (const s of W.spots) { const k = W.idx(s.x, s.z), v = fm[k] - fs[k] * .75 + Math.random() * 3 - (fs[k] >= fm[k] ? 14 : 0) - (fs[k] < 2 ? 6 : 0); if (v > best) { best = v; this.goal = { x: s.x, z: s.z, flee: 1 }; } } return;
    }
    if (this.goal?.flee) this.goal = null;
    if (G.gateOpen) { this.goal = { x: W.exit.x, z: W.exit.z, exit: 1 }; return; }
    if (G.got >= 2) { this.goal = { x: W.gate.x, z: W.gate.z + 2.2, gate: 1 }; return; }
    if (!this.goal) { // periksa tempat yang belum digeledah
      const f = W.field(this.pos.x, this.pos.z), L = W.cardSpots.filter(s => !G.searched.has(s)); if (!L.length) { G.searched.clear(); return; }
      let best = 1e9; for (const s of L) { const v = f[W.idx(s.x, s.z)] + Math.random() * 9 + (G.claimed.get(s) && G.claimed.get(s) !== this ? 12 : 0); if (v < best) { best = v; this.goal = { x: s.x, z: s.z, spot: s }; } } G.claimed.set(this.goal.spot, this);
    }
  }
  update(dt) {
    const G = this.G, W = G.world; this.t += dt; this.boost -= dt; this.flinch = Math.max(0, this.flinch - dt * 3); let v = 0;
    if ((this.bk -= dt) < -.2) this.bk = Math.random() < .2 ? .12 : rnd(1.6, 5);
    const cl = !this.alive ? 1 : this.shut ?? (this.bk < 0 ? Math.sin(Math.min(1, -this.bk / .2) * Math.PI) : 0); for (const l of this.lids) { l.visible = cl > .06; l.rotation.x = .75 - 2.25 * cl; } // kedip
    this.say = Math.max(0, this.say - dt * 1.6); const tk = this.alive ? Math.max(this.talk, this.say) : 0, ez = eyeSize(tk); // mulut kebuka ngikutin suara, mata cuma membesar kalau keras
    for (const o of this.eyes) o.scale.setScalar(damp(o.scale.x, ez, ez > o.scale.x ? 22 : 7, dt)); this.mouth.visible = tk > .04; this.mouth.scale.set(1 + tk * .3, .25 + tk * 1.25, .5);
    if (this.net) return this.follow(dt);
    this.reveal -= dt; for (const s of this.sil) s.visible = this.reveal > 0 && this.alive;
    if (this.held) { // digendong monster: meronta pelan, lengan kebuka
      const w = Math.sin(this.t * 3.1) * .05, P = this.parts; this.fall = 0; P.body.position.y = 0; P.L.position.y = P.R.position.y = .9; P.L.rotation.set(.35 + w, 0, -1.15 + w); P.R.rotation.set(.35 - w, 0, 1.15 + w); this.g.rotation.set(0, this.yaw, w * .6, 'YXZ'); return;
    }
    if (!this.alive) { this.fall = damp(this.fall, 1, 5, dt); this.pos.y = damp(this.pos.y, W.heightAt(this.pos.x, this.pos.z, 2) + .16 * this.fall, 8, dt); }
    else if (this.wave > 0 && !this.flee) { this.wave -= dt; const c = G.hail; if (c) this.yaw += clamp(angDiff(Math.atan2(this.pos.x - c.x, this.pos.z - c.z), this.yaw), -6 * dt, 6 * dt); if (!this.dummy && (this.tk -= dt) <= 0) { this.tk = .4; this.think(); } }
    else if (!this.dummy) {
      if ((this.tk -= dt) <= 0) { this.tk = .4; this.think(); if (Math.random() < .035) { this.say = .4; const [d, p] = G.hear(this.pos); sfx.ook(d, p); } }
      if (this.wait > 0 && !this.flee) { this.wait -= dt; this.yaw += Math.sin(this.t * 1.3) * dt * 1.4; }
      else if (this.goal) {
        v = (this.flee || this.boost > 0 ? 6 : 3.7) * [1, .87, .72][this.stage] * (this.boost > 0 ? 1.25 : 1);
        const g = this.goal, d = follow(W, this, g.x, g.z, v, dt, .32);
        if (g.exit && this.pos.z < W.exit.z + 1.6) { G.escape(this); return; }
        if (d < 1.1) {
          v = 0; if (g.flee) this.goal = null;
          else if (g.spot) { G.searched.add(g.spot); G.claimed.delete(g.spot); const c = G.cards.find(c => !c.got && c.spot === g.spot); if (c && G.botMayPick()) G.pick(c, this); this.goal = null; this.wait = rnd(1.5, 4); }
          else if (g.gate) { this.gateT = (this.gateT || 0) + dt; if (this.gateT > 3) G.openGate(this); }
        }
      }
      if (v) { this.vel += v * dt; if (this.vel > 1.5) { this.vel = 0; const [d, p] = G.hear(this.pos); if (d < 16) sfx.slap(this.flee ? .5 : .25, 'floor', p, d); G.noise(this.pos, this.flee ? 9 : 4, this); if (this.stage === 2) G.blood.mark(this.pos.x, this.pos.z, rnd(.2, .42), this.pos.y); } }
    }
    // animasi: loncat bertumpu pada dua tangan panjang
    const w = this.t * (v ? 7.5 : 1.5), A = v ? .95 : .06, P = this.parts;
    P.L.rotation.set(Math.sin(w) * A + .2, 0, -.18); P.R.rotation.set(Math.sin(w + (v ? 2.4 : 0)) * A + .2, 0, this.stage > 1 ? .5 : .18);
    P.body.position.y = P.L.position.y = P.R.position.y = v ? Math.abs(Math.sin(w)) * .13 : 0; P.L.position.y += .9; P.R.position.y += .9;
    if (this.wave > 0 && this.alive && !v) P[P.R.visible ? 'R' : 'L'].rotation.set(2.75, 0, (P.R.visible ? 1 : -1) * (.35 + Math.sin(this.t * 13) * .42)); // dada-dada balik
    this.g.rotation.set(-this.fall * 1.45 - this.flinch * .5, this.yaw, this.fall * .35 + Math.sin(this.t * 40) * this.flinch * .1, 'YXZ');
  }
  dispose() { this.scene.remove(this.g); for (const s of this.geo) for (const k in s) s[k].dispose(); }
}

/* ================= MODEL MONSTER: KERA RAKSASA, MATA GEDE ================= */
const FL = '#2b2320', FL2 = '#181311', PALE = '#a3947c', GUM = '#5a1418', FACE = '#6e5a50', HIDE = '#3b302b';
export function monsterModel() {
  const g = new THREE.Group(), part = (geo, x, y, z) => { const m = new THREE.Mesh(geo, skinMat); m.position.set(x, y, z); g.add(m); return m; };
  const t = [{ g: ico(.5), c: FL, p: [0, .72, 0], s: [1.12, .92, .8] }, { g: ico(.36), c: FL2, p: [0, .18, .06], s: [1, 1, .85] }, { g: ico(.27), c: FL2, p: [0, -.1, .1] }, { g: ico(.17), c: FL, p: [0, -.3, .14] }, { g: ico(.36), c: HIDE, p: [0, .66, -.2], s: [1.05, .85, .6] }, { g: ico(.27), c: FL, p: [-.5, .92, 0] }, { g: ico(.27), c: FL, p: [.5, .92, 0] }];
  for (let i = 0; i < 4; i++) for (const s of [-1, 1]) t.push({ g: box(.21, .03, .05), c: PALE, p: [s * .14, .46 + i * .095, -.4 - Math.sin(i / 3 * 3) * .02], r: [0, s * .5, s * .24] }); // rusuk nongol
  for (let i = 0; i < 34; i++) { const a = i * 2.4, y = .15 + (i % 9) * .11; t.push({ g: new THREE.ConeGeometry(.06, .3, 3), c: i % 3 ? FL2 : HIDE, p: [Math.cos(a) * .48, y, .12 + Math.abs(Math.sin(a)) * .3], r: [2.3, a, 0] }); } // bulu gimbal
  const torso = part(bake(t), 0, 1, 0);
  const h = [{ g: ico(.3, 2), c: FL, s: [1, 1.05, 1] }, { g: new THREE.ConeGeometry(.17, .34, 6), c: FL, p: [0, .28, .06], r: [.3, 0, 0] }, { g: ico(.25, 1), c: FACE, p: [0, .02, -.16], s: [1, .95, .65] }, { g: box(.46, .07, .12), c: FL2, p: [0, .19, -.28], r: [.2, 0, 0] },
    { g: ico(.21, 1), c: FACE, p: [0, -.13, -.27], s: [1.15, .6, .9] }, { g: box(.27, .13, .13), c: GUM, p: [0, -.22, -.35] }, { g: box(.035, .03, .03), c: '#000', p: [-.035, -.07, -.46] }, { g: box(.035, .03, .03), c: '#000', p: [.035, -.07, -.46] }];
  const jw = [{ g: ico(.19, 1), c: FACE, p: [0, -.16, -.15], s: [1.1, .42, .95] }, { g: box(.25, .13, .1), c: GUM, p: [0, -.07, -.17] }];
  for (let i = 0; i < 7; i++) { const x = (i - 3) * .042, big = Math.abs(i - 3) === 2 ? 1.9 : 1; h.push({ g: new THREE.ConeGeometry(.02, .075 * big, 4), c: '#efe3c4', p: [x, -.19 - .02 * big, -.44 + Math.abs(i - 3) * .012], r: [Math.PI, 0, 0] }); jw.push({ g: new THREE.ConeGeometry(.018, .06 * big, 4), c: '#efe3c4', p: [x, -.1 + .01 * big, -.31 + Math.abs(i - 3) * .012] }); }
  for (const s of [-1, 1]) h.push({ g: cyl(.12, .12, .05, 8), c: FL, p: [s * .32, .04, .02], r: [Math.PI / 2, 0, 0] }, { g: cyl(.075, .075, .06, 8), c: FACE, p: [s * .325, .04, .015], r: [Math.PI / 2, 0, 0] }, { g: ico(.135, 1), c: '#0a0505', p: [s * .125, .08, -.27], s: [1, 1, .5] });
  const head = part(bake(h), 0, 1.98, -.5), jaw = new THREE.Mesh(bake(jw), skinMat); jaw.position.set(0, -.22, -.12); head.add(jaw); const eyes = [];
  const eyeM = new THREE.MeshBasicMaterial({ color: '#ffd9c8', fog: false }), irisM = new THREE.MeshBasicMaterial({ color: '#ff1608', fog: false }), eg = ico(.112, 2), pg = ico(.038, 1);
  for (const s of [-1, 1]) { const o = new THREE.Group(), e = new THREE.Mesh(eg, eyeM), q = new THREE.Mesh(pg, irisM); o.position.set(s * .125, .08, -.295); e.scale.set(1, 1.05, .55); q.position.set(s * -.01, -.005, -.057); q.scale.z = .5; o.add(e, q); head.add(o); eyes.push(o); }
  const arm = () => bake([{ g: cyl(.16, .12, .85, 7), c: FL, p: [0, -.4, 0] }, { g: ico(.14, 0), c: HIDE, p: [0, -.84, .02] }, { g: cyl(.13, .1, .8, 7), c: FL2, p: [0, -1.22, -.06], r: [.12, 0, 0] }, { g: box(.25, .16, .26), c: FACE, p: [0, -1.68, -.13] }, ...[-1.5, -.5, .5, 1.5].flatMap(k => [{ g: box(.05, .06, .18), c: FACE, p: [k * .06, -1.72, -.32], r: [.3, 0, 0] }, { g: new THREE.ConeGeometry(.024, .13, 4), c: PALE, p: [k * .06, -1.77, -.44], r: [-1.9, 0, 0] }]),
    ...Array.from({ length: 14 }, (_, i) => ({ g: new THREE.ConeGeometry(.05, .26, 3), c: i % 2 ? FL2 : HIDE, p: [Math.cos(i * 2.4) * .11, -.25 - i * .09, Math.sin(i * 2.4) * .11], r: [Math.PI, 0, 0] }))]);
  const L = part(arm(), -.62, 1.82, -.2), R = part(arm(), .62, 1.82, -.2);
  const light = new THREE.PointLight('#ff2a14', 3.2, 6, 1.6); light.position.set(0, 1.9, -1.1); g.add(light);
  return { g, torso, head, L, R, light, eyeM, jaw, eyes, v: 0 };
}
// v = keras suaranya, lid = seberapa merem
export function monsterFace(m, v, dt, lid = 0) { m.v = damp(m.v, v, 20, dt); m.jaw.rotation.x = .5 - m.v * .85; const z = eyeSize(m.v) * 1.08; for (const o of m.eyes) o.scale.set(z, z * (1 - lid * .95), z); }
export function poseMonster(m, phase, moving, atk, t, crouch) {
  const q = Math.floor(phase * 7) / 7, a = q * Math.PI, s = moving ? .55 : .04; // fase dipatah-patahkan supaya geraknya kaku
  const twitch = Math.sin(Math.floor(t * 9) * 12.9) * .06; m.head.rotation.set(twitch, twitch * 2, Math.sin(Math.floor(t * 3) * 7.7) * .16);
  let l = -Math.sin(a) * s * 1.45 + .12, r = Math.sin(a) * s * 1.45 + .12;
  if (atk > 0) { const k = atk > .45 ? (1 - atk) / .55 : 1 - atk / .45; if (atk > .45) { r = 2.7 * k; l = 1.1 * k; } else { r = 2.7 - 2.3 * k; l = 1.1 - .9 * k; } }
  m.L.rotation.set(l, 0, -.16); m.R.rotation.set(r, 0, .16); m.torso.rotation.x = -.38 - (atk > 0 && atk < .45 ? .35 : 0);
  m.g.scale.set(1, crouch, 1); const lift = moving ? Math.abs(Math.cos(a)) * .13 : 0; m.torso.position.y = 1 + lift; m.head.position.y = 1.98 + lift; m.L.position.y = m.R.position.y = 1.82 + lift; m.torso.rotation.z = moving ? Math.sin(a) * .13 : 0;
}

/* ================= AI MONSTER ================= */
export class MonsterBot {
  constructor(scene, G) { this.G = G; this.scene = scene; this.m = monsterModel(); this.g = this.m.g; scene.add(this.g); this.pos = this.g.position; this.reset(0, 0); }
  reset(x, z) { this.pos.set(x, 0, z); this.yaw = 0; this.state = 'patrol'; this.t = 0; this.ph = 0; this.sus = 0; this.target = null; this.lost = 0; this.wp = null; this.atk = 0; this.cd = 0; this.rest = 0; this.sleep = 7; this.path = null; this.crouch = 1; this.gr = 5; this.look = 0; }
  sees(s) {
    if (!s.alive || s.escaped) return 0; const dx = s.pos.x - this.pos.x, dz = s.pos.z - this.pos.z, d = Math.hypot(dx, dz); if (d > 16) return 0;
    const a = Math.abs(angDiff(Math.atan2(-dx, -dz), this.yaw)); if (a > (this.state === 'chase' ? 2.2 : 1.05) && d > 2.6) return 0;
    if (!this.G.world.los(this.pos.x, this.pos.y + 1.95 * this.crouch, this.pos.z, s.pos.x, s.pos.y + .8, s.pos.z)) return 0; return 1 - d / 18;
  }
  hearNoise(p, r, who) { if (this.sleep > 0 || this.state === 'chase' || this.rest > 0) return; if (Math.hypot(p.x - this.pos.x, p.z - this.pos.z) > r) return; if (who && !who.isPlayer && Math.random() < .5) return; if (this.state !== 'alert') { const [d, pan] = this.G.hear(this.pos); sfx.growl(d, pan); } this.state = 'alert'; this.goal = { x: p.x + rnd(-1, 1), z: p.z + rnd(-1, 1) }; this.look = 3; }
  startChase(s) { if (this.state !== 'chase') { const [d, p] = this.G.hear(this.pos); sfx.screech(d, p); this.wind = .55; this.G.onChase?.(s); } this.state = 'chase'; this.target = s; this.lost = 0; }
  update(dt) {
    const G = this.G, W = G.world; this.t += dt; let v = 0;
    if ((this.sleep -= dt) > 0) { poseMonster(this.m, 0, false, 0, this.t, this.crouch); return; }
    this.cd -= dt; this.rest -= dt; let best = 0, who = null;
    for (const s of G.survivors) { const k = this.sees(s) * (s === this.target ? 1.35 : 1); if (k > best) { best = k; who = s; } }
    if (this.rest > 0) { v = .5; walk(W, this, this.pos.x - Math.sin(this.yaw), this.pos.z - Math.cos(this.yaw), v, dt, .4); }
    else if (this.state === 'chase') {
      const s = this.target; if (who && who !== s && this.lost > .8) this.target = who;
      if (!s.alive || s.escaped) { this.state = 'patrol'; this.wp = null; this.target = null; }
      else {
        if (this.sees(s)) { this.lost = 0; this.goal = { x: s.pos.x, z: s.pos.z }; } else { this.lost += dt; if (this.lost < 1.2) this.goal = { x: s.pos.x, z: s.pos.z }; if (this.lost > 5) { this.state = 'alert'; this.look = 3; } }
        this.wind -= dt; const d = Math.hypot(s.pos.x - this.pos.x, s.pos.z - this.pos.z), dy = Math.abs(s.pos.y - this.pos.y);
        if (this.wind <= 0 && this.atk <= 0) {
          v = 5.7 + G.got * .25; if (d < 3 && this.lost === 0) { if (d > 1.2) walk(W, this, s.pos.x, s.pos.z, v, dt, .4); else v = 0; } else follow(W, this, this.goal.x, this.goal.z, v, dt, .4);
          if (d < 2 && dy < 2.6 && this.cd <= 0 && this.lost === 0) { this.atk = 1; this.did = false; const [q, p] = G.hear(this.pos); sfx.swing(q, p); }
        }
      }
    } else {
      this.sus = who ? this.sus + dt * (1 + best * 3) : Math.max(0, this.sus - dt); if (this.sus > .9) { this.sus = 0; this.startChase(who); }
      if (this.state === 'alert') { v = 4.2; if (follow(W, this, this.goal.x, this.goal.z, v, dt, .4) < 1.3) { v = 0; this.look -= dt; this.yaw += Math.sin(this.t * 1.8) * dt * 2.4; if (this.look <= 0) this.state = 'patrol'; } }
      else {
        if (!this.wp) { const a = G.survivors.filter(s => s.alive && !s.escaped), near = a[Math.random() * a.length | 0]; // patroli condong ke area yang ada orangnya
          const o = W.waypoints.map(w => ({ w, k: Math.random() * 26 + (near ? Math.hypot(w.x - near.pos.x, w.z - near.pos.z) : 0) + (Math.hypot(w.x - this.pos.x, w.z - this.pos.z) < 4 ? 99 : 0) })).sort((a, b) => a.k - b.k); this.wp = o[0].w; this.look = rnd(.6, 2); }
        v = 2.9; if (follow(W, this, this.wp.x, this.wp.z, v, dt, .4) < 1.2) { v = 0; this.look -= dt; if (this.look <= 0) this.wp = null; }
      }
    }
    if (this.atk > 0) { // ancang-ancang 0.45 dtk, jadi masih bisa dihindari
      this.atk -= dt / .85; const s = this.target;
      if (s) this.yaw += clamp(angDiff(Math.atan2(this.pos.x - s.pos.x, this.pos.z - s.pos.z), this.yaw), -4 * dt, 4 * dt);
      if (this.atk < .45 && !this.did) { this.did = true; this.cd = 1.5; if (s && s.alive && Math.hypot(s.pos.x - this.pos.x, s.pos.z - this.pos.z) < 2.35 && Math.abs(s.pos.y - this.pos.y) < 2.6) { G.damage(s, this.pos); this.rest = 2.6; this.state = 'alert'; this.goal = { x: s.pos.x, z: s.pos.z }; this.look = 1; } }
    }
    this.gr -= dt; if (this.gr < 0) { this.gr = rnd(5, 11); const [d, p] = G.hear(this.pos); sfx.growl(d, p); }
    const o = this.ph; this.ph += v * dt * .5; if (Math.floor(o) !== Math.floor(this.ph)) { const [d, p] = G.hear(this.pos); sfx.step(d, p); }
    this.crouch = damp(this.crouch, clamp((W.CEIL - .15 - this.pos.y) / 2.5, .6, 1), 6, dt); this.g.rotation.y = this.yaw;
    monsterFace(this.m, this.atk > 0 || this.wind > 0 ? 1 : this.state === 'chase' ? .5 : this.gr > 20 ? .3 : 0, dt);
    this.m.light.intensity = this.state === 'chase' ? 6 : 2.6; poseMonster(this.m, this.ph, v > .1, Math.max(0, this.atk), this.t, this.crouch);
  }
  dispose() { this.scene.remove(this.g); }
}

// monster yang dimainin temen
export class MonsterFriend {
  constructor(scene, G) { this.G = G; this.scene = scene; this.m = monsterModel(); this.g = this.m.g; scene.add(this.g); this.pos = this.g.position; this.yaw = 0; this.alive = true; this.talk = 0; this.t = 0; }
  update(dt) {
    const n = this.net, k = 1 - Math.exp(-14 * dt), m = this.m; this.t += dt; this.pos.x += (n.x - this.pos.x) * k; this.pos.y += (n.y - this.pos.y) * k; this.pos.z += (n.z - this.pos.z) * k; this.yaw += angDiff(n.yaw, this.yaw) * k; this.g.rotation.y = this.yaw;
    if (n.atk > 0) { m.R.quaternion.identity(); m.R.scale.y = 1; m.R.rotation.x = 2.6 - 2.2 * (1 - n.atk); aim(m.L, -.62, 1.82, -.2, n.h, 0, 1.7, k); } else { aim(m.L, -.62, 1.82, -.2, n.h, 0, 1.7, k); aim(m.R, .62, 1.82, -.2, n.h, 3, 1.7, k); }
    monsterFace(m, this.talk, dt, this.shut || 0); m.torso.rotation.x = -.38; m.head.rotation.set(-this.talk * .2, Math.sin(this.t * 1.3) * .1, 0);
  }
  dispose() { this.scene.remove(this.g); }
}

/* ================= CAKAR (tampilan first-person Monster) ================= */
export function makeClaws() {
  const group = new THREE.Group(), arms = [-1, 1].map(s => {
    const p = [{ g: cyl(.055, .07, .9, 7), c: FL, r: [Math.PI / 2, 0, 0], p: [0, 0, .5] }, { g: box(.17, .07, .19), c: FL2 }, { g: new THREE.IcosahedronGeometry(.075, 0), c: PALE, p: [0, .02, .13] }];
    for (let i = 0; i < 4; i++) { const x = (i - 1.5) * .05; p.push({ g: cyl(.018, .024, .17, 5), c: FL, p: [x, .015, -.16], r: [Math.PI / 2 - .25, 0, 0] }, { g: new THREE.IcosahedronGeometry(.026, 0), c: PALE, p: [x, .035, -.245] }, { g: new THREE.ConeGeometry(.021, .32 - Math.abs(i - 1.5) * .05, 4), c: PALE, p: [x, -.02, -.385], r: [-Math.PI / 2 - .35, 0, 0] }); }
    p.push({ g: new THREE.ConeGeometry(.02, .2, 4), c: PALE, p: [s * -.12, -.01, -.1], r: [-Math.PI / 2, 0, s * .6] });
    const m = new THREE.Mesh(bake(p), handMat); m.frustumCulled = false; group.add(m); return { m, s };
  });
  return {
    group, atk: 0, cd: 0, side: 1,
    swing() { if (this.cd > 0) return false; this.cd = .95; this.atk = 1; this.side *= -1; this.did = false; sfx.swing(); return true; },
    update(dt, stride, v) {
      if (this.hold) { // kanan megang, kiri jadi pena cakar
        const k = 1 - Math.exp(-22 * dt), [L, R] = arms.map(a => a.m), d = this.pen; this.atk = 0; this.t = (this.t || 0) + dt;
        const to = (m, x, y, z, a, b, c) => { m.position.x += (x - m.position.x) * k; m.position.y += (y - m.position.y) * k; m.position.z += (z - m.position.z) * k; m.rotation.x += (a - m.rotation.x) * k; m.rotation.y += (b - m.rotation.y) * k; m.rotation.z += (c - m.rotation.z) * k; };
        to(R, .3, -.42, -.52, .5, .45, .9); d ? to(L, d.x - .1, d.y - .06, d.z + .53, .02, -.2, 0) : to(L, -.45, -.2 + Math.sin(this.t * 2) * .015, -.55, .35, .1, -.2); return;
      }
      this.cd -= dt; this.atk = Math.max(0, this.atk - dt / .5); this.t = (this.t || 0) + dt;
      for (const { m, s } of arms) {
        const k = this.side === s ? 1 - this.atk : 1, w = stride * Math.PI + (s > 0 ? 0 : Math.PI), b = Math.min(1, v / 3);
        let x = s * .48, y = -.42 + Math.sin(w) * .035 * b + Math.sin(this.t * 1.6 + s) * .01, z = -.72 + Math.cos(w) * .06 * b, rx = .3, rz = s * .25, ry = -s * -.12;
        if (k < 1) { const q = k < .3 ? k / .3 : 1 - (k - .3) / .7, e = k < .3 ? 0 : Math.sin((k - .3) / .7 * Math.PI); x += s * .1 * q - s * .85 * e; y += .5 * q; z -= .25 * e; rx += .7 * q - .5 * e; ry += s * .9 * e; rz -= s * .6 * e; }
        m.position.set(x, y, z); m.rotation.set(rx, ry, rz);
      }
    },
  };
}
