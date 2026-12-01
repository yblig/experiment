import * as THREE from './three.module.min.js';
import { C, sfx } from './core.js';
import { B } from './battle.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const CUT = { on: false, t: 0, shots: [], evs: [], dur: 0, onEnd: null, from: null };
export const cineOn = () => CUT.on;
const $ = s => document.querySelector(s);

// shot: { t0, t1, cam: k => ({ pos, look }), cap?: [title, sub] }
export function playCut(shots, evs = [], onEnd) {
  CUT.on = true; CUT.t = 0; CUT.shots = shots; CUT.evs = evs.map(e => ({ ...e, done: false }));
  CUT.dur = Math.max(...shots.map(s => s.t1)); CUT.onEnd = onEnd; CUT.capShown = null;
  CUT.from = { pos: C.camera.position.clone(), look: C.camera.position.clone().add(C.camera.getWorldDirection(V(0, 0, 0)).multiplyScalar(10)) };
  B.cine = true; document.body.classList.add('cine'); $('#cine').classList.add('on');
  $('#cineCap').classList.remove('show'); C.camera.clearViewOffset();
}
export function endCut(skip) {
  if (!CUT.on) return; CUT.on = false; B.cine = false;
  if (skip) for (const e of CUT.evs) if (!e.done && e.must) { e.done = true; e.fn(); }
  document.body.classList.remove('cine'); $('#cine').classList.remove('on'); $('#cineCap').classList.remove('show');
  const f = CUT.onEnd; CUT.onEnd = null; f && f();
}
$('#cine').addEventListener('pointerdown', () => { if (CUT.on && CUT.t > 0.4) { sfx('click'); endCut(true); } });

// returns true while a cutscene drives the camera
export function cutTick(dt) {
  if (!CUT.on) return false;
  CUT.t += dt; const t = CUT.t;
  for (const e of CUT.evs) if (!e.done && t >= e.t) { e.done = true; e.fn(); }
  const sh = CUT.shots.find(s => t >= s.t0 && t < s.t1) || CUT.shots[CUT.shots.length - 1];
  const k = Math.min(1, Math.max(0, (t - sh.t0) / (sh.t1 - sh.t0)));
  const { pos, look } = sh.cam(ease(k));
  // first shot blends in from current camera
  const blend = sh === CUT.shots[0] ? Math.min(1, k * 3) : 1;
  C.camera.position.copy(CUT.from.pos).lerp(pos, blend);
  const lk = CUT.from.look.clone().lerp(look, blend);
  if (C.shake > 0) { C.camera.position.x += (Math.random() - 0.5) * C.shake * 0.6; C.camera.position.y += (Math.random() - 0.5) * C.shake * 0.6; C.shake = Math.max(0, C.shake - dt * 2); }
  C.camera.lookAt(lk);
  if (sh.cap && CUT.capShown !== sh) { CUT.capShown = sh; $('#cineT').textContent = sh.cap[0]; $('#cineS').textContent = sh.cap[1] || ''; const c = $('#cineCap'); c.classList.remove('show'); void c.offsetWidth; c.classList.add('show'); }
  if (!sh.cap && CUT.capShown && CUT.capShown !== sh) { $('#cineCap').classList.remove('show'); CUT.capShown = null; }
  if (t >= CUT.dur) endCut(false);
  return true;
}
const ease = k => k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;

// camera helpers: centre is a live Vector3 (e.g. fighter.pos)
export function orbit(center, r, h, a0, a1, lookY = 1.2) {
  return k => { const a = a0 + (a1 - a0) * k; return { pos: V(center.x + Math.sin(a) * r, h, center.z + Math.cos(a) * r), look: V(center.x, lookY, center.z) }; };
}
export function dolly(fromP, toP, fromL, toL) {
  return k => ({ pos: fromP.clone().lerp(toP, k), look: fromL.clone().lerp(toL, k) });
}

export function abortCut() { CUT.onEnd = null; endCut(false); }
