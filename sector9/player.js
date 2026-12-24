// player.js: input (2 analog sentuh, drag-look, keyboard+mouse), fisika badan,
// gerak berbasis tangan (Survivor), dan gerak jalan (Monster).
import * as THREE from 'three';
import { sfx } from './audio.js';

export const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
export const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));

// Gabung banyak bentuk kecil jadi 1 geometri berwarna, supaya 1 model = 1 draw call.
export function bake(parts) {
  const P = [], N = [], C = [], m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), c = new THREE.Color();
  for (const p of parts) {
    const g = p.g.index ? p.g.toNonIndexed() : p.g.clone();
    e.set(...(p.r || [0, 0, 0])); q.setFromEuler(e);
    const s = p.s || [1, 1, 1];
    m.compose(new THREE.Vector3(...(p.p || [0, 0, 0])), q, new THREE.Vector3(...s)); g.applyMatrix4(m);
    c.set(p.c);
    const pa = g.attributes.position, na = g.attributes.normal;
    for (let i = 0; i < pa.count; i++) { P.push(pa.getX(i), pa.getY(i), pa.getZ(i)); N.push(na.getX(i), na.getY(i), na.getZ(i)); C.push(c.r, c.g, c.b); }
    g.dispose();
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
  return g;
}
export const box = (x, y, z) => new THREE.BoxGeometry(x, y, z);
export const cyl = (a, b, h, n = 7) => new THREE.CylinderGeometry(a, b, h, n);
export const handMat = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, color: new THREE.Color(1.05, 1.05, 1.05) }); // tangan sendiri dibuat lebih terang biar kebaca
export const skinMat = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true });

/* ================= INPUT ================= */
class Stick {
  constructor(el) { this.el = el; this.knob = el.firstElementChild; this.id = null; this.x = 0; this.y = 0; this.active = false; }
  down(e, R) {
    this.id = e.pointerId; this.active = true; this.R = R; this.dir = null; this.cam = false;
    const b = this.el.getBoundingClientRect(), cx = b.left + b.width / 2, cy = b.top + b.height / 2;
    // titik tengah ikut ke jempol, dibatasi biar gak kejauhan
    this.ox = cx + clamp(e.clientX - cx, -R * .7, R * .7); this.oy = cy + clamp(e.clientY - cy, -R * .7, R * .7);
    this.el.style.translate = `${this.ox - cx}px ${this.oy - cy}px`; this.el.classList.add('on'); this.move(e);
  }
  move(e) {
    let x = (e.clientX - this.ox) / this.R, y = (this.oy - e.clientY) / this.R; const m = Math.hypot(x, y);
    if (m > 1) { x /= m; y /= m; } this.x = x; this.y = y; this.draw();
  }
  up() { this.id = null; this.active = false; this.x = this.y = 0; this.el.style.translate = ''; this.el.classList.remove('on'); this.draw(); }
  draw() { this.knob.style.transform = `translate(${this.x * 100}%,${-this.y * 100}%)`; }
}

export class Controls {
  constructor(layer, elL, elR) {
    this.layer = layer; this.L = new Stick(elL); this.R = new Stick(elR);
    this.role = 'survivor'; this.enabled = false; this.lookX = 0; this.lookY = 0; this.lookId = null;
    this.keys = {}; this.pressed = {}; this.phase = 0; this.kDir = ''; this.kActive = false;
    layer.addEventListener('pointerdown', e => this.down(e));
    addEventListener('pointermove', e => this.move(e));
    for (const t of ['pointerup', 'pointercancel']) addEventListener(t, e => this.up(e));
    addEventListener('keydown', e => {
      if (e.repeat || !this.enabled) return; this.keys[e.code] = true;
      const a = { Space: 'jump', KeyE: 'act', KeyF: 'attack', KeyQ: 'ping', KeyG: 'wave' }[e.code]; if (a) this.press(a);
      if (/Space|Arrow/.test(e.code)) e.preventDefault();
    });
    addEventListener('keyup', e => { this.keys[e.code] = false; });
    addEventListener('blur', () => this.reset());
    addEventListener('contextmenu', e => e.preventDefault());
    for (const t of ['touchmove', 'gesturestart', 'dblclick']) document.addEventListener(t, e => e.preventDefault(), { passive: false });
  }
  press(a) { if (this.enabled) this.pressed[a] = true; }
  take(a) { const v = this.pressed[a]; this.pressed[a] = false; return !!v; }
  reset() { this.keys = {}; this.pressed = {}; this.L.up(); this.R.up(); this.lookId = null; this.lookX = this.lookY = 0; this.draw = null; }
  down(e) {
    if (!this.enabled) return; e.preventDefault();
    const w = innerWidth, h = innerHeight, R = this.L.el.offsetWidth * .5;
    const low = e.clientY > h * .4;
    if (this.drawMode && !(low && e.clientX < w * .3)) { if (!this.draw) this.draw = { id: e.pointerId, x: e.clientX, y: e.clientY }; return; } // jari = ujung cakar
    if (e.pointerType === 'mouse') {
      if (document.pointerLockElement) { if (e.button === 0) this.press('attack'); return; }
      if (!(low && (e.clientX < w * .2 || e.clientX > w * .8))) {
        try { const p = this.layer.requestPointerLock(); p?.catch?.(() => { }); } catch { }
      }
    }
    if (low && e.clientX < w * .34 && this.L.id === null) return this.L.down(e, R);
    if (low && e.clientX > w * .66 && this.R.id === null) return this.R.down(e, R);
    if (this.lookId === null) { this.lookId = e.pointerId; this.lx = e.clientX; this.ly = e.clientY; }
  }
  move(e) {
    if (document.pointerLockElement) { this.lookX += e.movementX * .0023; this.lookY += e.movementY * .0023; return; }
    if (this.draw?.id === e.pointerId) { this.draw.x = e.clientX; this.draw.y = e.clientY; return; }
    if (e.pointerId === this.L.id) this.L.move(e);
    else if (e.pointerId === this.R.id) this.R.move(e);
    else if (e.pointerId === this.lookId) {
      const k = 3.4 / Math.max(520, innerWidth); // satu usapan selebar layar kira-kira 195 derajat
      this.lookX += (e.clientX - this.lx) * k; this.lookY += (e.clientY - this.ly) * k; this.lx = e.clientX; this.ly = e.clientY;
    }
  }
  up(e) { for (const s of [this.L, this.R]) if (s.id === e.pointerId) s.up(); if (e.pointerId === this.lookId) this.lookId = null; if (this.draw?.id === e.pointerId) this.draw = null; }
  // Keyboard: WASD mengayuh kedua tangan bergantian, Shift = kencang (berisik), C = pelan (sunyi)
  update(dt) {
    const k = this.keys; let x = (k.KeyD || k.ArrowRight ? 1 : 0) - (k.KeyA || k.ArrowLeft ? 1 : 0), y = (k.KeyW || k.ArrowUp ? 1 : 0) - (k.KeyS || k.ArrowDown ? 1 : 0);
    const id = `${x},${y}`, on = (x || y);
    if (!on) {
      if (this.kActive) { this.kActive = false; for (const s of [this.L, this.R]) if (s.id === null && !s.cam) { s.active = false; s.x = s.y = 0; s.draw(); } }
      this.kDir = ''; return;
    }
    const m = Math.hypot(x, y); x /= m; y /= m; this.kActive = true;
    const T = k.ShiftLeft || k.ShiftRight ? .42 : k.KeyC ? 1.05 : .62;
    if (id !== this.kDir) { this.kDir = id; this.phase = 0; this.kNew = true; }
    this.phase += dt / T;
    [this.L, this.R].forEach((s, i) => {
      if (s.id !== null || s.cam) return;
      const ph = this.phase - i * .5, t = ((ph % 1) + 1) % 1;
      if (ph < 0) { s.active = false; s.x = s.y = 0; s.draw(); return; }
      const v = t < .42 ? (ph < 1 ? t / .42 : -1 + 2 * t / .42) : 1 - 2 * (t - .42) / .58;
      s.active = !(this.kNew && i === 0); s.dir = { x, y }; s.x = x * v; s.y = y * v; s.draw();
    });
    this.kNew = false;
  }
}

/* ================= FISIKA BADAN (AABB) ================= */
// b = {pos (telapak bawah), vel}, step = tinggi undakan yang otomatis dinaiki
export function moveBody(world, b, dt, half, height, step = .16) {
  const n = Math.max(1, Math.ceil(Math.hypot(b.vel.x, b.vel.y, b.vel.z) * dt / .18)), h = dt / n;
  b.blocked = false; b.ground = false;
  for (let i = 0; i < n; i++) {
    for (const ax of ['x', 'z']) {
      b.pos[ax] += b.vel[ax] * h; const lo = ax === 'x' ? 'x0' : 'z0', hi = ax === 'x' ? 'x1' : 'z1';
      for (const o of world.near(b.pos.x, b.pos.z)) {
        if (b.pos.x + half <= o.x0 || b.pos.x - half >= o.x1 || b.pos.z + half <= o.z0 || b.pos.z - half >= o.z1 || b.pos.y >= o.top - .02) continue;
        if (o.top - b.pos.y <= step) { b.pos.y = o.top; continue; }
        const a = b.pos[ax] - (o[lo] - half), c = (o[hi] + half) - b.pos[ax];
        b.pos[ax] = a < c ? o[lo] - half - .001 : o[hi] + half + .001; b.vel[ax] = 0; b.blocked = true;
      }
    }
    const prev = b.pos.y; b.pos.y += b.vel.y * h; let floor = 0;
    for (const o of world.near(b.pos.x, b.pos.z))
      if (b.pos.x + half > o.x0 && b.pos.x - half < o.x1 && b.pos.z + half > o.z0 && b.pos.z - half < o.z1 && prev >= o.top - .05) floor = Math.max(floor, o.top);
    if (b.pos.y <= floor) { b.pos.y = floor; if (b.vel.y < 0) b.vel.y = 0; b.ground = true; }
    if (b.pos.y + height > world.CEIL) { b.pos.y = world.CEIL - height; if (b.vel.y > 0) b.vel.y = 0; }
  }
}

/* ================= MODEL TANGAN SURVIVOR ================= */
// stage 0 = utuh, 1 = lengan sobek, 2 = parah
const SUIT = '#7a4a2a', SUIT2 = '#57331c', GLOVE = '#c9976c', PAD = '#7a4a2a', MEAT = '#a3161c', MEAT2 = '#d1423f', BONE = '#e6dcc0', BLOOD = '#6d0a10';
function handGeo(side, stage, bare) {
  const p = [
    { g: box(.15, .06, .15), c: GLOVE }, { g: box(.12, .025, .1), c: PAD, p: [0, .04, .015] },
    { g: cyl(.075, .07, .06, 8), c: SUIT2, r: [Math.PI / 2, 0, 0], p: [0, .005, .1] },
    ...(bare ? [] : [{ g: box(.045, .045, .11), c: GLOVE, p: [side * -.095, -.005, .0], r: [0, side * .6, 0] }]),
  ];
  if (!bare) for (let i = 0; i < 4; i++) {
    const x = (i - 1.5) * .038, l = [.075, .09, .085, .065][i];
    p.push({ g: box(.031, .038, l), c: GLOVE, p: [x, .002, -.075 - l / 2], r: [-.12, 0, 0] }, { g: box(.029, .033, .055), c: '#b07f57', p: [x, -.018, -.085 - l], r: [-.55, 0, 0] });
  }
  if (stage > 0) p.push({ g: box(.07, .008, .08), c: BLOOD, p: [side * .035, .053, .0], r: [0, .4, 0] }, { g: box(.034, .04, .03), c: MEAT, p: [side * .057, .004, -.07] });
  if (stage > 1) p.push({ g: box(.11, .01, .06), c: MEAT, p: [0, .055, -.045], r: [0, -.3, 0] }, { g: box(.1, .012, .012), c: BONE, p: [0, .062, -.05] });
  return bake(p);
}
// lima jari terpisah, dua ruas, buat ngikutin jari asli satu per satu. Urutan: jempol, telunjuk, tengah, manis, kelingking
function fingerRig(side, big) {
  const g = new THREE.Group(), a = big ? AS : GLOVE, b = big ? AS : '#b07f57', mk = (w, h, l, c, claw) => { const q = [{ g: box(w, h, l), c, p: [0, 0, -l / 2] }]; if (claw) q.push({ g: new THREE.ConeGeometry(w * .42, .1, 4), c: AN, p: [0, -.004, -l - .035], r: [-1.6, 0, 0] }); return new THREE.Mesh(bake(q), handMat); }, f = [];
  for (let k = 0; k < 5; k++) {
    const th = k === 0, i = side > 0 ? k - 1 : 4 - k, w = big ? .042 : .034, l = th ? .062 : [.075, .09, .085, .065][k - 1], r = new THREE.Group(), m1 = mk(w, w * 1.1, l, a), m2 = mk(w * .92, w, l * .72, b, big); r.rotation.order = 'YXZ';
    r.position.set(...(th ? [side * -.078, -.004, .035] : [(i - 1.5) * (big ? .044 : .039), .002, -.072])); if (th) r.rotation.y = side * .75; m2.position.z = -l; m1.add(m2); r.add(m1); g.add(r); m1.frustumCulled = m2.frustumCulled = false; f.push({ m1, m2, v: 0, th });
  }
  return { g, f };
}
// lengan sepanjang 1 unit ke arah +z (pergelangan ke bahu), direntang saat runtime
function armGeo(side, stage) {
  const R = [Math.PI / 2, 0, 0], p = [];
  if (!stage) {
    p.push({ g: cyl(.095, .068, 1, 8), c: SUIT, r: R, p: [0, 0, .5] });
    for (let i = 0; i < 26; i++) { const t = i * 2.4, z = .03 + i * .034; p.push({ g: new THREE.ConeGeometry(.03, .15, 3), c: i % 3 ? SUIT2 : '#8f5a35', p: [Math.cos(t) * (.066 + z * .022), Math.sin(t) * (.066 + z * .022), z], r: [-1.45, 0, 0] }); } // bulu
    return bake(p);
  }
  const a = stage > 1 ? .1 : .16, b = stage > 1 ? .64 : .46, mid = (a + b) / 2, len = b - a;
  p.push({ g: cyl(.075, .068, a, 8), c: SUIT, r: R, p: [0, 0, a / 2] }, { g: cyl(.095, .083, 1 - b, 8), c: stage > 1 ? SUIT2 : SUIT, r: R, p: [0, 0, (1 + b) / 2] });
  // otot, urat, dan tulang low-poly di bagian yang robek
  p.push({ g: cyl(.05, .046, len, 6), c: MEAT, r: R, p: [0, -.014, mid] });
  for (let i = 0; i < 5; i++) { const t = -.9 + i * .62; p.push({ g: box(.017, .017, len * .98), c: i % 2 ? MEAT2 : BLOOD, p: [Math.sin(t) * .05, Math.cos(t) * .042 - .012, mid], r: [(i - 2) * .05, (i - 2) * .06, t] }); }
  p.push({ g: cyl(.017, .017, len * .8, 6), c: BONE, r: R, p: [side * -.012, .046, mid] });
  if (stage > 1) p.push({ g: cyl(.013, .013, len * .7, 5), c: BONE, r: [Math.PI / 2, .1, 0], p: [side * .024, .044, mid] }, { g: new THREE.IcosahedronGeometry(.03, 0), c: MEAT2, p: [side * .05, .02, mid + .08] });
  // pinggiran baju yang sobek
  for (let i = 0; i < 7; i++) {
    const t = i / 7 * 6.283, l = .05 + (i * 37 % 5) * .016;
    p.push({ g: new THREE.ConeGeometry(.034, l, 3), c: i % 2 ? SUIT : BLOOD, p: [Math.cos(t) * .075, Math.sin(t) * .075, b - l * .35], r: [-Math.PI / 2, 0, 0] });
    if (i % 2) p.push({ g: new THREE.ConeGeometry(.028, l, 3), c: SUIT2, p: [Math.cos(t) * .066, Math.sin(t) * .066, a + l * .3], r: [Math.PI / 2, 0, 0] });
  }
  return bake(p);
}

/* ================= SURVIVOR: GERAK PAKAI TANGAN ================= */
const REACH = 1.15, G = 8.6, v3 = () => new THREE.Vector3();
export class SurvivorPlayer {
  constructor(scene, world, big) {
    this.world = world; this.scene = scene; this.isPlayer = true; this.name = 'Kamu'; this.big = !!big; this.S = big ? 1.75 : 1;
    this.pos = v3(); this.vel = v3(); this.yaw = 0; this.pitch = -.12; this.eye = .92 * this.S;
    this.rig = new THREE.Group(); this.rig.scale.setScalar(this.S); scene.add(this.rig);
    this.hands = [-1, 1].map(side => {
      const h = { side, A: null, phase: 'free', px: 0, py: 0, u: 0, hold: 0, surf: null, plant: 0, vis: v3(), wall: 0, last: 0 };
      h.geos = (big ? [0] : [0, 1, 2]).map(s => big ? apeGeo(side) : [handGeo(side, s), armGeo(side, s)]);
      h.hand = new THREE.Mesh(h.geos[0][0], handMat); h.arm = new THREE.Mesh(h.geos[0][1], handMat);
      h.hand.frustumCulled = h.arm.frustumCulled = false; this.rig.add(h.hand, h.arm); h.palms = big ? [apeGeo(side, true)[0]] : [0, 1, 2].map(s => handGeo(side, s, true)); h.fr = fingerRig(side, !!big); h.fr.g.visible = false; h.hand.add(h.fr.g); return h;
    });
    this.onNoise = () => { }; this.onWave = () => { }; this.onPlant = () => { }; this.reset(0, 0, 0);
  }
  reset(x, z, yaw) {
    this.pos.set(x, 0, z); this.vel.set(0, 0, 0); this.yaw = yaw; this.pitch = -.12; this.hp = 100; this.stage = 0; this.alive = true; this.escaped = false;
    this.boost = 0; this.jumpCd = 0; this.eyeY = this.eye; this.travel = 0; this.strokes = 0; this.roll = 0; this.lastStroke = -9; this.t = 0; this.waveT = 0;
    for (const h of this.hands) { h.A = null; h.phase = 'free'; h.plant = 0; h.u = 0; h.vis.set(h.side * .4, -.4, -.7); }
    this.setStage(0);
  }
  setStage(s) { // lengan kiri kena duluan, lalu dua-duanya
    this.stage = s; if (!this.big) this.hands.forEach((h, i) => { const g = h.geos[s === 0 ? 0 : s === 1 ? (i === 0 ? 1 : 0) : (i === 0 ? 2 : 1)]; h.hand.geometry = g[0]; h.arm.geometry = g[1]; });
  }
  get power() { return this.big ? 1.6 * (this.slow > 0 ? .5 : 1) * (this.held ? .4 : 1) : [1, .86, .72, 0][this.stage] * (this.boost > 0 ? 1.2 : 1); }

  // permukaan apa yang bisa dipegang tangan ke arah (ax, az)?
  surface(ax, az) {
    const S = this.S, w = this.world, y = this.pos.y, d = w.ray(this.pos.x, y + .6 * S, this.pos.z, ax, 0, az, REACH * S);
    if (d < REACH * S) return { type: 'wall', d };
    const t = w.heightAt(this.pos.x + ax * .72 * S, this.pos.z + az * .72 * S, y + 1.3), diff = t - y;
    if (diff > .15) return { type: 'ledge', diff, d: .72 };
    if (diff > -.55) return { type: 'floor', diff, d: REACH };
    return null;
  }
  // tarikan tangan yang menapak jadi dorongan badan (dipakai analog, keyboard, dan tangan asli)
  drive(h, i, ax, az, dt) {
    const v = this.vel, pw = this.power;
    if (h.u > .7) { // tarikan = dorongan
      this.pushing = 1; this.strokes += dt; const along = v.x * ax + v.z * az;
      const target = Math.min(h.u * 1.02, 8.6) * pw, px = v.x - ax * along, pz = v.z - az * along, grip = 1 - Math.exp(-14 * dt);
      let na = Math.max(along, along + (target - along) * grip);
      if (h.surf.type === 'wall') { v.y = Math.max(v.y, Math.min(h.u * .62, 4.8) * pw); na = Math.max(along, 1.6); }
      else if (h.surf.type === 'ledge') { v.y = Math.max(v.y, Math.sqrt(2 * G * (h.surf.diff + .22))); na = Math.max(na, 2.6); }
      v.x = px * (1 - grip * .5) + ax * na; v.z = pz * (1 - grip * .5) + az * na;
      if (!h.hopped && h.u > 6.5 && this.ground && h.surf.type === 'floor') { // hentakan kuat bikin badan melayang
        h.hopped = true; const both = this.t - this.lastStroke < .16 && this.lastHand !== i;
        v.y = both ? 4.7 * Math.sqrt(pw) : 1.1 + (h.u - 6.5) * .16; if (both) { sfx.slap(1, 'floor'); this.onNoise(this.pos, 20); }
        this.lastStroke = this.t; this.lastHand = i;
      }
    }
  }
  // tangan dari kamera: tiap ayunan atas ke bawah = satu lompatan ke arah pandang (kepalan = mundur)
  camHand(h, i, s, dt, fx, fz) {
    const dx = s.x - h.px; h.px = s.x; h.py = s.y; h.p = s.y; h.A = { x: 0, y: 1 }; h.wave = false; h.u = 0; h.hopT = (h.hopT || 0) - dt; h.phase = h.hopT > 0 ? 'plant' : 'free';
    const d = s.fist ? -1 : 1, ax = fx * d, az = fz * d; h.surf = this.surface(ax, az);
    if (h.hopT > -.2 && h.surf?.type === 'wall') this.cling = true;
    if (s.swing > 0) { const st = s.swing; s.swing = 0; if (!h.surf) h.surf = { type: 'floor', diff: Math.max(-1.1, this.world.heightAt(this.pos.x, this.pos.z, this.pos.y + .1) - this.pos.y), d: REACH * this.S, air: true }; this.hop(h, i, st, ax, az, -fz, fx); } // lagi melayang pun ayunannya tetap keitung
    if (s.y > .2 && Math.abs(dx) > .012) { const q = Math.sign(dx); if (q !== h.wd) { h.wd = q; h.wn = this.t - (h.wt || 0) < .8 ? (h.wn || 0) + 1 : 1; h.wt = this.t; if (h.wn === 4) this.onWave(); } }
  }
  hop(h, i, st, ax, az, rx, rz) {
    const v = this.vel, pw = this.power, y = h.surf.type; h.hopT = .26; h.phase = 'plant'; this.strokes++; this.slapAt(h, st, ax, az, rx, rz);
    const al = v.x * ax + v.z * az, n = Math.max(al, (y === 'wall' ? 1.8 : 4.6 + st * 3.9) * pw); v.x = ax * n; v.z = az * n;
    if (y === 'wall') v.y = Math.max(v.y, (3.6 + st * 1.6) * Math.sqrt(pw)); else if (y === 'ledge') v.y = Math.max(v.y, Math.sqrt(2 * G * (h.surf.diff + .3))); else v.y = Math.max(v.y, h.surf.air ? .5 : this.ground ? 1.9 + st * .8 : 1.5);
    if (this.t - this.lastStroke < .17 && this.lastHand !== i && st > .5 && !h.surf.air && y === 'floor') v.y = Math.max(v.y, 4.7); this.lastStroke = this.t; this.lastHand = i; // dua tangan barengan = lompat tinggi
  }
  slapAt(h, st, ax, az, rx, rz) {
    if (this.big) sfx.step(1.2, h.side * .35); else sfx.slap(st, h.surf.type === 'wall' ? 'wall' : 'floor', h.side * .4);
    this.onNoise(this.pos, 2 + st * st * 22); this.onPlant(this, this.pos.x + ax * .8 + rx * h.side * .3, this.pos.z + az * .8 + rz * h.side * .3, h.surf.type);
  }
  update(dt, input) {
    this.t += dt; this.boost -= dt; this.jumpCd -= dt;
    this.yaw -= input.lookX; this.pitch = clamp(this.pitch - input.lookY, -1.35, 1.35); input.lookX = input.lookY = 0;
    if (input.take('wave') && this.alive) { this.waveT = 1.9; this.onWave(); } this.waveT -= dt;
    const fx = -Math.sin(this.yaw), fz = -Math.cos(this.yaw), rx = -fz, rz = fx, v = this.vel, pw = this.power;
    this.cling = false; this.pushing = 0;
    this.hands.forEach((h, i) => {
      const s = i ? input.R : input.L; h.camOn = !!s.cam && s.active; h.fist = h.camOn && s.fist; h.fg = h.camOn ? s.fg : null; h.tilt = s.tilt;
      if (!s.active || !this.alive) { h.A = null; h.phase = 'free'; h.u = 0; h.px = h.py = 0; h.surf = null; h.wave = false; return; }
      if (s.cam) return this.camHand(h, i, s, dt, fx, fz);
      const dx = s.x - h.px, dy = s.y - h.py, mag = Math.hypot(s.x, s.y); h.px = s.x; h.py = s.y;
      // A = arah jangkauan. Tangan menapak di ujung A, lalu ditarik balik untuk mendorong badan ke A.
      // Baru disentuh: tangan langsung menapak dengan A = depan, jadi usap ke bawah pun sudah mendorong maju.
      if (!h.A) { h.A = s.dir ? { ...s.dir } : { x: 0, y: 1 }; h.phase = s.dir ? 'reach' : 'plant'; h.hopped = false; h.hold = 0; h.u = 0; }
      let p = s.x * h.A.x + s.y * h.A.y; const rate = clamp((dx * h.A.x + dy * h.A.y) / Math.max(dt, .008), -16, 16);
      if (mag > .6 && Math.abs(p) < mag * .55 && h.u < 2) { h.A = { x: s.x / mag, y: s.y / mag }; h.phase = 'reach'; p = mag; h.hold = 0;
        const o = this.hands[1 - i].A; if (o && o.x * h.A.x + o.y * h.A.y < -.5) { h.A = { ...o }; p = s.x * o.x + s.y * o.y; h.phase = 'recover'; } } // dua tangan harus sepakat arahnya
      else if (p < -.6 && Math.abs(rate) < 1) { h.hold += dt; if (h.hold > .3) { h.A = { x: -h.A.x, y: -h.A.y }; p = -p; h.phase = 'reach'; h.hold = 0; } } else h.hold = 0; // ditahan di belakang = mau mundur
      h.u = damp(h.u, -rate, 26, dt); h.p = p;
      // tangan yang sudah terangkat bebas digoyang kiri kanan = dada-dada, gak ikut mendorong badan
      if (h.wave) {
        if (s.y > .12) { h.A = { x: 0, y: 1 }; h.phase = 'plant'; h.hold = 0; if (Math.abs(dx) > .02) { const d = Math.sign(dx); if (d !== h.wd) { h.wd = d; h.wn = this.t - (h.wt || 0) < .7 ? (h.wn || 0) + 1 : 1; h.wt = this.t; if (h.wn === 3) this.onWave(); } } return; }
        h.wave = false; if (h.u < 4 || Math.abs(s.x) > .4) { h.phase = 'recover'; return; }
      }
      const ax = fx * h.A.y + rx * h.A.x, az = fz * h.A.y + rz * h.A.x; h.surf = this.surface(ax, az);
      if (h.phase !== 'plant') {
        if (p > .5 && h.surf) {
          h.phase = 'plant'; h.hopped = false;
          const st = clamp(Math.max(Math.abs(rate), h.last) / 13, .12, 1); h.last = 0;
          this.slapAt(h, st, ax, az, rx, rz);
        }
      } else {
        if (!h.surf) { h.phase = 'reach'; return; }
        if (h.surf.type === 'wall') this.cling = true;
        h.last = Math.max(h.last, h.u);
        this.drive(h, i, ax, az, dt);
        if (p < -.72 || (rate > 1.5 && p < .25)) h.phase = 'recover';
      }
    });
    if (input.take('jump') && this.jumpCd <= 0 && this.alive) {
      this.jumpCd = .55; let nx = 0, nz = 0;
      if (!this.ground) for (const [x, z] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (this.world.ray(this.pos.x, this.pos.y + .5, this.pos.z, x, 0, z, .75) < .75) { nx -= x; nz -= z; }
      const f = nx || nz ? 0 : 2.6; v.y = 4.5 * Math.sqrt(pw || .1); v.x += nx * 4 + fx * f; v.z += nz * 4 + fz * f; sfx.slap(.7); this.onNoise(this.pos, 9);
    }
    v.y -= G * (this.cling && v.y < 1 ? .12 : 1) * dt; if (this.cling && v.y < -.5) v.y = -.5;
    const fr = this.ground ? (this.pushing ? .4 : 2.7) : .35, k = Math.exp(-fr * dt); v.x *= k; v.z *= k;
    const sp = Math.hypot(v.x, v.z), mx = this.big ? 11 : 9.4; if (sp > mx) { v.x *= mx / sp; v.z *= mx / sp; }
    this.big ? moveBody(this.world, this, dt, .42, 1.85, 1.35) : moveBody(this.world, this, dt, .32, 1.05); this.travel += sp * dt;
    this.pose(dt);
  }
  pose(dt) {
    const S = this.S, E = this.eyeY / S, fx0 = -Math.sin(this.yaw), fz0 = -Math.cos(this.yaw);
    this.eyeY = damp(this.eyeY, this.alive ? this.eye : .22, this.alive ? 14 : 3, dt); this.roll = damp(this.roll, this.alive ? 0 : 1.1, 3, dt);
    this.rig.position.set(this.pos.x, this.pos.y + this.eyeY, this.pos.z); this.rig.rotation.y = this.yaw;
    const cp = Math.cos(this.pitch), sp = Math.sin(this.pitch), limp = this.stage ? Math.sin(this.t * (this.stage > 1 ? 9 : 4)) * .008 * this.stage : 0;
    for (const h of this.hands) {
      const planted = h.phase === 'plant', reach = h.phase === 'reach', p = h.A ? h.p : 0;
      h.plant = damp(h.plant, planted ? 1 : reach && h.surf ? clamp(p, 0, 1) * .7 : 0, planted ? 30 : 14, dt);
      const sx = h.px, sy = h.camOn && h.hopT > 0 ? -.45 + h.hopT / .26 * 1.3 : h.py, bob = Math.sin(this.t * 1.7 + h.side) * .012 + limp;
      // pose santai menempel ke arah kamera
      const cx = h.side * .43 + sx * .38, cy = -.4 + bob + (h.phase === 'recover' ? .3 : 0), cz = -.82 - sy * .42;
      let x = cx, y = cy * cp - cz * sp, z = cy * sp + cz * cp; y = Math.max(y, -E + .08);
      // pose menapak: di lantai, tepian, atau dinding
      if (h.surf) {
        const wall = h.surf.type === 'wall', X = h.side * .36 + sx * .5; let Y = -E + (h.surf.diff || 0) / S + .05, Z = -.86 - sy * .52;
        if (wall) { const D = h.surf.d / S - .07; Y = .06 + p * .72; Z = h.A.y > .3 ? -D : Z * .6; }
        x += (X - x) * h.plant; y += (Y - y) * h.plant; z += (Z - z) * h.plant;
      }
      // analog ditahan di depan (atau badan lagi melayang) = tangan diangkat tinggi di atas kepala
      const up = h.A && h.A.y > .3 && h.surf?.type !== 'wall' && p > .75; h.held = up && Math.abs(h.u) < 1.2 ? (h.held || 0) + dt : up ? h.held : 0;
      h.hi = damp(h.hi || 0, up && (h.held > .3 || !h.surf) || h.wave || (h.side > 0 && this.waveT > 0) ? 1 : 0, up || h.wave || this.waveT > 0 ? 9 : 22, dt); if (up && h.held > .3 && h.hi > .5) h.wave = true;
      const wv = h.side > 0 && this.waveT > 0 ? Math.sin(this.waveT * 11) * .9 : sx; h.lean = damp(h.lean || 0, h.hi > .4 ? wv : 0, 16, dt);
      // tangan kamera di udara: posisinya persis ngikutin tangan asli
      const cs = h.camOn, air = damp(h.air || 0, cs && !planted ? 1 : 0, 16, dt); h.air = air;
      if (air > .01) { const q = clamp((sy + 1) / 2, 0, 1), fl = 1 - q, uy = .5 - fl * .8, ux = h.side * .42 + sx * .42, uz = .95 + fl * .1; let ay = uy * cp + uz * sp, az = uy * sp - uz * cp; const w = clamp((fl - .45) / .55, 0, 1); ay += (-E + .06 + Math.max(-.85, this.world.heightAt(this.pos.x + fx0 * 1.1 * S, this.pos.z + fz0 * 1.1 * S, this.pos.y + .4) - this.pos.y) / S - ay) * w; az += (-1.12 - az) * w; x += (ux - x) * air; y += (ay - y) * air; z += (az - z) * air; /* paling bawah = telapak beneran nyentuh lantai */ y = Math.max(y, -E - .8); }
      const up1 = Math.max(h.hi, air * clamp((sy + .1) / .6, 0, 1)); const cam = !!h.camOn; if (h.fr.g.visible !== cam || h.gs !== h.arm.geometry) { h.fr.g.visible = cam; h.gs = h.arm.geometry; const q = h.geos.findIndex(e => e[1] === h.arm.geometry); h.hand.geometry = cam ? h.palms[q] || h.palms[0] : h.geos[q][0]; }
      if (cam) for (let q = 0; q < 5; q++) { const f = h.fr.f[q]; f.v = damp(f.v, h.fg ? h.fg[q] : 0, 20, dt); if (f.th) { f.m1.rotation.y = h.side * f.v * .9; f.m2.rotation.y = h.side * f.v * .7; f.m1.rotation.x = -f.v * .3; } else { f.m1.rotation.x = -.1 - f.v * 1.3; f.m2.rotation.x = -.18 - f.v * 1.45; } }
      if (h.hi > .01) { const uy = .52, uz = -1.12; x += (h.side * .5 + wv * .42 - x) * h.hi; y += (uy * cp - uz * sp - y) * h.hi; z += (uy * sp + uz * cp - z) * h.hi; }
      y = Math.min(y, (this.world.CEIL - this.pos.y - this.eyeY) / S - .08);
      // jangan tembus tembok
      const fx = -Math.sin(this.yaw), fz = -Math.cos(this.yaw), rx = -fz, rz = fx, L = Math.hypot(x, z) || 1, wx = (rx * x - fx * z) / L, wz = (rz * x - fz * z) / L;
      const free = this.world.ray(this.pos.x, this.pos.y + this.eyeY + y * S, this.pos.z, wx, 0, wz, (L + .16) * S) / S - .16; if (free < L) { const k = Math.max(.25, free / L); x *= k; z *= k; }
      h.vis.x = damp(h.vis.x, x, 28, dt); h.vis.y = damp(h.vis.y, y, 28, dt); h.vis.z = damp(h.vis.z, z, 28, dt);
      h.hand.position.copy(h.vis);
      const wall = h.surf?.type === 'wall' ? h.plant * (1 - (h.hi || 0)) : 0;
      h.hand.rotation.set(wall * 1.35 + (1 - h.plant) * (this.pitch * .8 + .25), -h.side * .12 - sx * .2, h.side * (1 - h.plant) * .35 * (1 - up1) - (h.lean || 0) * .75); if (up1 > .01) h.hand.rotation.x += ((h.camOn ? clamp(h.tilt ?? .8, 0, 1) * 1.3 + .1 : 1.15) - h.hand.rotation.x) * up1; // telapak ngadep depan
      h.arm.position.set(0, .01, .11).applyEuler(h.hand.rotation).add(h.vis);
      const hi = up1, th = 1.25 - .4 * hi; TMP.set(h.side * (.34 + .55 * hi), -.34 - .3 * hi, .16 - .5 * hi); h.arm.up.set(0, 1, 0); TMP2.copy(TMP).sub(h.arm.position); const len = TMP2.length();
      h.arm.quaternion.setFromUnitVectors(Z1, TMP2.normalize()); h.arm.scale.set(th, th, len);
    }
  }
  camera(cam) { cam.position.set(this.pos.x, this.pos.y + this.eyeY, this.pos.z); cam.rotation.set(this.pitch, this.yaw, this.roll, 'YXZ'); }
  dispose() { this.scene.remove(this.rig); this.hands.forEach(h => h.geos.flat().forEach(g => g.dispose())); }
}
const TMP = v3(), TMP2 = v3(), Z1 = new THREE.Vector3(0, 0, 1);

/* ================= MONSTER: JUGA JALAN PAKAI TANGAN, CUMA LEBIH GEDE ================= */
const AF = '#2b2320', AF2 = '#181311', AS = '#6e5a50', AN = '#a3947c';
function apeGeo(side, bare) {
  const R = [Math.PI / 2, 0, 0], h = [{ g: box(.17, .07, .17), c: AS }, { g: box(.15, .03, .12), c: AF2, p: [0, .045, .02] }, { g: cyl(.085, .08, .07, 8), c: AF, r: R, p: [0, .005, .11] }, ...(bare ? [] : [{ g: box(.05, .05, .12), c: AS, p: [side * -.105, -.005, 0], r: [0, side * .6, 0] }])];
  if (!bare) for (let i = 0; i < 4; i++) { const x = (i - 1.5) * .043; h.push({ g: box(.037, .042, .1), c: AS, p: [x, .002, -.13], r: [-.12, 0, 0] }, { g: new THREE.ConeGeometry(.016, .11, 4), c: AN, p: [x, -.015, -.225], r: [-1.85, 0, 0] }); }
  const a = [{ g: cyl(.115, .078, 1, 8), c: AF, r: R, p: [0, 0, .5] }];
  for (let i = 0; i < 26; i++) { const t = i * 2.4, z = .03 + i * .034; a.push({ g: new THREE.ConeGeometry(.036, .2, 3), c: i % 3 ? AF2 : '#3b302b', p: [Math.cos(t) * (.076 + z * .03), Math.sin(t) * (.076 + z * .03), z], r: [-1.42, 0, 0] }); }
  return [bake(h), bake(a)];
}
export class MonsterPlayer extends SurvivorPlayer {
  constructor(scene, world, claws) { super(scene, world, true); this.claws = claws; claws.group.scale.setScalar(1 / this.S); this.rig.add(claws.group); this.slow = 0; }
  reset(x, z, yaw) { super.reset(x, z, yaw); this.slow = 0; this.held = false; }
  pose(dt) {
    this.slow -= dt; super.pose(dt); const c = this.claws; if (!c) return; const sp = Math.hypot(this.vel.x, this.vel.z); c.group.rotation.x = this.pitch; c.update(dt, this.travel * .3, sp);
    const use = c.hold || c.atk > 0; c.group.visible = use; for (const h of this.hands) h.hand.visible = h.arm.visible = !use; // lagi nyerang atau megang, tangannya dipakai buat itu
  }
}
