import * as THREE from './three.module.min.js';
import { FX, QS } from './assets.js';
import { EffectComposer } from './pp/EffectComposer.js';
import { RenderPass } from './pp/RenderPass.js';
import { UnrealBloomPass } from './pp/UnrealBloomPass.js';
import { OutputPass } from './pp/OutputPass.js';

export const C = { renderer: null, scene: null, camera: null, sun: null, hemi: null, world: null, shake: 0, clock: new THREE.Clock(), q: 'med' };

export function initCore(canvas, q) {
  C.q = q;
  QS.xlow = q === 'xlow';
  const r = new THREE.WebGLRenderer({ canvas, antialias: q === 'med' || q === 'high', powerPreference: q === 'xlow' ? 'low-power' : 'high-performance', precision: q === 'xlow' ? 'mediump' : 'highp' });
  r.setPixelRatio(pr(q));
  r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.0;
  r.outputColorSpace = THREE.SRGBColorSpace;
  r.shadowMap.enabled = q !== 'low' && q !== 'xlow'; r.shadowMap.type = THREE.PCFSoftShadowMap;
  C.renderer = r;
  C.scene = new THREE.Scene();
  C.camera = new THREE.PerspectiveCamera(45, 1, 0.1, 500);
  C.hemi = new THREE.HemisphereLight('#dfe8f0', '#3a3530', 0.5); C.scene.add(C.hemi);
  const s = new THREE.DirectionalLight('#fff1dc', 2.6); s.position.set(8, 16, 6); s.castShadow = q !== 'low' && q !== 'xlow';
  const sz = q === 'high' ? 2048 : 1024; s.shadow.mapSize.set(sz, sz);
  Object.assign(s.shadow.camera, { left: -18, right: 18, top: 18, bottom: -18, near: 1, far: 60 }); s.shadow.bias = -0.0004; s.shadow.normalBias = 0.03;
  C.scene.add(s); C.scene.add(s.target); C.sun = s;
  C.world = new THREE.Group(); C.scene.add(C.world);
  try {
    C.composer = new EffectComposer(r); C.composer.addPass(new RenderPass(C.scene, C.camera));
    C.bloomPass = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.6, 0.45, 0.82); C.composer.addPass(C.bloomPass);
    C.composer.addPass(new OutputPass());
  } catch (e) { C.composer = null; }
  C.bloom = q !== 'low' && q !== 'xlow'; if (q === 'xlow') { C.camera.far = 140; C.camera.updateProjectionMatrix(); }
  C.fxGroup = new THREE.Group(); C.scene.add(C.fxGroup);
  resize(); window.addEventListener('resize', resize);
}
export function setQuality(q) {
  C.q = q; QS.xlow = q === 'xlow'; const r = C.renderer; const lo = q === 'low' || q === 'xlow';
  r.setPixelRatio(pr(q)); C.camera.far = q === 'xlow' ? 140 : 500; C.camera.updateProjectionMatrix();
  r.shadowMap.enabled = !lo; C.sun.castShadow = !lo; C.bloom = !lo && C.bloomOn !== false; resize();
  C.scene.traverse(o => { if (o.material) o.material.needsUpdate = true; });
}
const pr = q => q === 'xlow' ? Math.min(1, window.devicePixelRatio || 1) * 0.55 : Math.min(window.devicePixelRatio || 1, q === 'high' ? 2 : q === 'med' ? 1.5 : 1);
export function resize() {
  const w = window.innerWidth, h = window.innerHeight;
  C.renderer.setSize(w, h, false); C.camera.aspect = w / h; C.camera.updateProjectionMatrix();
  if (C.composer) { C.composer.setPixelRatio(C.renderer.getPixelRatio()); C.composer.setSize(w, h); const k = C.q === 'high' ? 0.5 : 0.35; C.bloomPass.resolution.set(w * k, h * k); }
}
export function render() {
  if (C.bloom && C.composer) C.composer.render(); else C.renderer.render(C.scene, C.camera);
}
export function sunFollow(p) { C.sun.position.set(p.x + 8, 16, p.z + 6); C.sun.target.position.set(p.x, 0, p.z); }
export function clearWorld() {
  C.world.traverse(o => { if (o.geometry && !o.geometry.userData.keep) o.geometry.dispose?.(); });
  C.world.clear(); clearFx();
}

// ---------- INPUT ----------
export class Controls {
  constructor() { this.mx = 0; this.my = 0; this.keys = new Set(); this.held = {}; this.tap = {}; }
  press(k) { this.tap[k] = true; this.held[k] = true; }
  release(k) { this.held[k] = false; }
  consume(k) { const v = this.tap[k]; this.tap[k] = false; return v; }
}
export function bindJoystick(el, ctl, flip = false) {
  const knob = el.querySelector('.knob'); let id = null, cx = 0, cy = 0, R = 50;
  const set = (x, y) => {
    let dx = x - cx, dy = y - cy; const d = Math.hypot(dx, dy); if (d > R) { dx *= R / d; dy *= R / d; }
    knob.style.transform = flip ? `translate(${-dx}px,${-dy}px)` : `translate(${dx}px,${dy}px)`;
    ctl.mx = dx / R; ctl.my = dy / R;
  };
  el.addEventListener('pointerdown', e => {
    id = e.pointerId; el.setPointerCapture(id); const b = el.getBoundingClientRect();
    cx = b.left + b.width / 2; cy = b.top + b.height / 2; R = b.width * 0.36; set(e.clientX, e.clientY); e.preventDefault();
  });
  el.addEventListener('pointermove', e => { if (e.pointerId === id) set(e.clientX, e.clientY); });
  const end = e => { if (e.pointerId !== id) return; id = null; ctl.mx = ctl.my = 0; knob.style.transform = ''; };
  el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end);
}
export function bindButtons(root, ctl) {
  root.querySelectorAll('[data-k]').forEach(b => {
    const k = b.dataset.k;
    b.addEventListener('pointerdown', e => { e.preventDefault(); ctl.press(k); b.classList.add('down'); });
    const up = () => { ctl.release(k); b.classList.remove('down'); };
    b.addEventListener('pointerup', up); b.addEventListener('pointerleave', up); b.addEventListener('pointercancel', up);
  });
}
const KEYMAP1 = { KeyW: 'up', KeyS: 'down', KeyA: 'left', KeyD: 'right', KeyJ: 'atk', Space: 'atk', KeyK: 'def', KeyL: 'ult', KeyU: 'p0', KeyI: 'p1', KeyO: 'item', KeyP: 'cell', ShiftLeft: 'dodge' };
const KEYMAP2 = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', Numpad1: 'atk', Comma: 'atk', Numpad2: 'def', Period: 'def', Numpad3: 'ult', Slash: 'ult', Numpad4: 'p0', Semicolon: 'p0', Numpad5: 'p1', Quote: 'p1', ShiftRight: 'dodge', Numpad0: 'dodge' };
export function bindKeys(ctl1, ctl2) {
  const handle = (e, down) => {
    if (e.target && (e.target.tagName === 'INPUT')) return;
    for (const [map, ctl] of [[KEYMAP1, ctl1], [KEYMAP2, typeof ctl2 === 'function' ? ctl2() : ctl2]]) {
      if (!ctl) continue; const k = map[e.code]; if (!k) continue;
      e.preventDefault();
      if (['up', 'down', 'left', 'right'].includes(k)) { down ? ctl.keys.add(k) : ctl.keys.delete(k); }
      else down ? (!ctl.held[k] && ctl.press(k)) : ctl.release(k);
    }
  };
  window.addEventListener('keydown', e => handle(e, true)); window.addEventListener('keyup', e => handle(e, false));
}
export function readMove(ctl) {
  let x = ctl.mx, y = ctl.my;
  if (ctl.keys.size) { x = (ctl.keys.has('right') ? 1 : 0) - (ctl.keys.has('left') ? 1 : 0); y = (ctl.keys.has('down') ? 1 : 0) - (ctl.keys.has('up') ? 1 : 0); const d = Math.hypot(x, y); if (d > 1) { x /= d; y /= d; } }
  return { x, y };
}

// ---------- AUDIO (synth, no files) ----------
export const AU = { ctx: null, master: null, sfxG: null, musG: null, vol: 0.7, music: true, noise: null, musTimer: null, intensity: 0 };
export function audioInit() {
  if (AU.ctx) { AU.ctx.resume?.(); return; }
  try {
    const a = new (window.AudioContext || window.webkitAudioContext)(); AU.ctx = a;
    AU.master = a.createGain(); AU.master.gain.value = AU.vol; AU.master.connect(a.destination);
    const comp = a.createDynamicsCompressor(); comp.connect(AU.master);
    AU.sfxG = a.createGain(); AU.sfxG.connect(comp); AU.musG = a.createGain(); AU.musG.gain.value = 0.32; AU.musG.connect(comp);
    const b = a.createBuffer(1, a.sampleRate, a.sampleRate); const d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; AU.noise = b;
    startMusic(); loadSamples(); switchTrack();
  } catch (e) { AU.ctx = null; }
}
// samples from MyInstants (trimmed); synth below is the fallback
const SAMPLE_FILES = ['boom', 'hit', 'heavy', 'laser', 'charge', 'swing', 'metal', 'dash', 'whoosh', 'shoot', 'gat', 'rocket', 'alarm', 'click', 'coin', 'win', 'robot', 'buy', 'clang', 'powerdown', 'countdown', 'zap', 'servo', 'thunder', 'heart', 'glass', 'spinw', 'cheer', 'swoosh', 'ratchet'];
const SMAP = { hit: ['hit', 0.8], heavy: ['heavy', 0.9], swing: ['swing', 0.55], shoot: ['shoot', 0.45], gat: ['gat', 0.35], laser: ['laser', 0.5], boom: ['boom', 0.8], rocket: ['rocket', 0.35], block: ['metal', 0.6], dash: ['dash', 0.6], coin: ['coin', 0.5], click: ['click', 0.5], win: ['win', 0.7], alarm: ['alarm', 0.45], plasma: ['charge', 0.6], ult: ['robot', 0.6], buy: ['buy', 0.6], clang: ['clang', 0.5], die: ['powerdown', 0.35], countdown: ['countdown', 0.7], emp: ['zap', 0.6], equip: ['servo', 0.5], thunder: ['thunder', 0.6], heart: ['heart', 0.7], shieldbreak: ['glass', 0.45], spin: ['spinw', 0.6], cheer: ['cheer', 0.5], ui: ['swoosh', 0.35], upgrade: ['ratchet', 0.6] };
const SB = {};
function loadSamples() {
  for (const n of SAMPLE_FILES) fetch('sfx/' + n + '.mp3').then(r => r.ok ? r.arrayBuffer() : null).then(b => b && AU.ctx.decodeAudioData(b)).then(buf => { if (buf) SB[n] = buf; }).catch(() => { });
}
function playSample(name, vol) {
  const b = SB[name]; if (!b) return false;
  const a = AU.ctx, s = a.createBufferSource(), g = a.createGain(); s.buffer = b; s.playbackRate.value = 0.92 + Math.random() * 0.16; g.gain.value = vol;
  s.connect(g); g.connect(AU.sfxG); s.start(); return true;
}
export function setVolume(v) { AU.vol = v; if (AU.master) AU.master.gain.value = v; const a = typeof MUS !== 'undefined' && MUS.el[MUS.cur]; if (a) a.volume = AU.music ? v * 0.5 : 0; }
function env(g, t, a, d, peak) { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d); }
function tone(type, f1, f2, dur, vol, dest, t0) {
  const a = AU.ctx, t = t0 ?? a.currentTime; const o = a.createOscillator(), g = a.createGain();
  o.type = type; o.frequency.setValueAtTime(f1, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur);
  env(g, t, 0.005, dur, vol); o.connect(g); g.connect(dest || AU.sfxG); o.start(t); o.stop(t + dur + 0.05);
}
function noise(dur, vol, fType, f1, f2, dest, t0) {
  const a = AU.ctx, t = t0 ?? a.currentTime; const s = a.createBufferSource(); s.buffer = AU.noise;
  const f = a.createBiquadFilter(); f.type = fType; f.frequency.setValueAtTime(f1, t); if (f2) f.frequency.exponentialRampToValueAtTime(f2, t + dur);
  const g = a.createGain(); env(g, t, 0.004, dur, vol); s.connect(f); f.connect(g); g.connect(dest || AU.sfxG); s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.05);
}
let lastS = {};
export function sfx(n) {
  if (!AU.ctx) return; const now = AU.ctx.currentTime; if (lastS[n] && now - lastS[n] < 0.035) return; lastS[n] = now;
  const sm = SMAP[n]; if (sm && playSample(sm[0], sm[1])) { if (n === 'ult') tone('sawtooth', 100, 800, 0.6, 0.15); return; }
  switch (n) {
    case 'hit': noise(0.12, 0.6, 'bandpass', 1800, 400); tone('square', 180, 60, 0.1, 0.25); break;
    case 'heavy': noise(0.3, 0.9, 'lowpass', 1200, 80); tone('sine', 120, 40, 0.3, 0.6); break;
    case 'swing': noise(0.16, 0.25, 'bandpass', 600, 2400); break;
    case 'shoot': tone('square', 900, 200, 0.09, 0.18); noise(0.06, 0.2, 'highpass', 3000); break;
    case 'gat': tone('square', 600, 300, 0.04, 0.1); noise(0.04, 0.18, 'highpass', 2500); break;
    case 'plasma': tone('sawtooth', 300, 80, 0.35, 0.3); tone('sine', 900, 200, 0.25, 0.2); break;
    case 'laser': tone('sawtooth', 1400, 700, 0.6, 0.15); tone('sine', 220, 230, 0.6, 0.15); break;
    case 'boom': noise(0.8, 1, 'lowpass', 1800, 50); tone('sine', 90, 30, 0.7, 0.8); break;
    case 'rocket': noise(0.4, 0.3, 'bandpass', 500, 1500); break;
    case 'shield': tone('sine', 300, 900, 0.3, 0.25); tone('triangle', 600, 1200, 0.3, 0.15); break;
    case 'block': tone('triangle', 1200, 900, 0.12, 0.25); break;
    case 'dash': noise(0.25, 0.4, 'bandpass', 300, 3000); break;
    case 'heal': [523, 659, 784].forEach((f, i) => tone('sine', f, 0, 0.25, 0.18, null, now + i * 0.08)); break;
    case 'coin': tone('square', 988, 0, 0.06, 0.1); tone('square', 1319, 0, 0.18, 0.1, null, now + 0.06); break;
    case 'click': tone('triangle', 700, 500, 0.05, 0.15); break;
    case 'ult': tone('sawtooth', 100, 800, 0.6, 0.25); noise(0.6, 0.3, 'bandpass', 200, 4000); break;
    case 'emp': tone('sine', 60, 2000, 0.4, 0.3); noise(0.5, 0.4, 'highpass', 800, 6000); break;
    case 'win': [523, 659, 784, 1047].forEach((f, i) => tone('square', f, 0, 0.3, 0.12, null, now + i * 0.12)); break;
    case 'lose': [392, 330, 262, 196].forEach((f, i) => tone('triangle', f, 0, 0.4, 0.2, null, now + i * 0.18)); break;
    case 'level': [440, 554, 659, 880, 1109].forEach((f, i) => tone('square', f, 0, 0.2, 0.1, null, now + i * 0.07)); break;
    case 'alarm': for (let i = 0; i < 3; i++) tone('sawtooth', 440, 880, 0.3, 0.15, null, now + i * 0.35); break;
    case 'step': noise(0.05, 0.12, 'lowpass', 300); break;
    case 'heart': tone('sine', 70, 40, 0.12, 0.5); tone('sine', 65, 38, 0.12, 0.4, null, now + 0.16); break;
  }
}
// simple generative music loop
const SCALES = { menu: [0, 3, 5, 7, 10], battle: [0, 1, 5, 7, 8], boss: [0, 1, 3, 6, 7] };
let musMode = 'menu', step = 0, nextT = 0;
// streamed CC0 music tracks (OpenGameArt); synth loop is only a fallback
const TRACKS = { menu: 'music/menu.mp3', battle: 'music/battle.mp3', boss: 'music/boss.mp3', roam: 'music/roam.mp3', survival: 'music/fight.mp3' };
const MUS = { el: {}, cur: null, playing: false };
const musVol = () => AU.music ? AU.vol * 0.5 : 0;
function fadeTo(a, v, ms, done) { const v0 = a.volume, t0 = performance.now(); const id = setInterval(() => { const k = Math.min(1, (performance.now() - t0) / ms); a.volume = Math.max(0, Math.min(1, v0 + (v - v0) * k)); if (k >= 1) { clearInterval(id); done && done(); } }, 40); }
function switchTrack() {
  if (!AU.ctx) return; const m = TRACKS[musMode] ? musMode : 'battle'; if (MUS.cur === m && MUS.el[m] && !MUS.el[m].paused) return;
  const old = MUS.el[MUS.cur]; let nu = MUS.el[m]; if (!nu) { nu = new Audio(TRACKS[m]); nu.loop = true; nu.preload = 'auto'; MUS.el[m] = nu; }
  MUS.cur = m; nu.currentTime = 0; nu.volume = 0;
  nu.play().then(() => { MUS.playing = true; fadeTo(nu, musVol(), 900); }).catch(() => { MUS.playing = false; });
  if (old && old !== nu) fadeTo(old, 0, 700, () => old.pause());
}
export function musicMode(m) { musMode = m; switchTrack(); }
export function setMusic(on) { AU.music = on; if (AU.musG) AU.musG.gain.value = on ? 0.32 : 0; const a = MUS.el[MUS.cur]; if (a) { a.volume = musVol(); if (on && a.paused) a.play().catch(() => { }); } }
export function jingle() { const a = MUS.el[MUS.cur]; if (a) { fadeTo(a, musVol() * 0.25, 300); setTimeout(() => fadeTo(a, musVol(), 1200), 3200); } const j = new Audio('music/win.mp3'); j.volume = Math.min(1, AU.vol * 0.8); j.play().catch(() => { }); }
let rainEl = null;
export function rainAmb(on) { if (!AU.ctx) return; if (!rainEl) { rainEl = new Audio('sfx/rain.mp3'); rainEl.loop = true; } if (on) { rainEl.volume = AU.vol * 0.35; rainEl.play().catch(() => { }); } else rainEl.pause(); }
function startMusic() {
  nextT = AU.ctx.currentTime + 0.1;
  AU.musTimer = setInterval(() => {
    if (!AU.ctx || !AU.music) return; const a = AU.ctx; if (MUS.playing) { nextT = a.currentTime + 0.1; return; }
    while (nextT < a.currentTime + 0.25) {
      const bpm = musMode === 'menu' ? 96 : musMode === 'boss' ? 150 : 132; const st = 60 / bpm / 4; const sc = SCALES[musMode] || SCALES.battle;
      const root = musMode === 'boss' ? 41 : 45; const bar = (step >> 4) % 4; const prog = [0, 0, 3, 4][bar] ? [0, 5, 3, 7][bar] : 0;
      const hz = n => 440 * Math.pow(2, (n - 69) / 12);
      const s = step % 16;
      if (musMode !== 'menu') {
        if (s % 4 === 0) { tone('sine', 140, 40, 0.18, 0.7, AU.musG, nextT); }
        if (s % 8 === 4) noise(0.12, 0.35, 'bandpass', 1800, 900, AU.musG, nextT);
        if (s % 2 === 1) noise(0.03, 0.12, 'highpass', 7000, 0, AU.musG, nextT);
        if (s % 2 === 0) tone('sawtooth', hz(root + prog + (s % 4 === 2 ? 12 : 0)), 0, st * 1.6, 0.13, AU.musG, nextT);
        if ((step * 7) % 5 === 0) tone('square', hz(root + 24 + sc[(step * 3) % sc.length] + prog), 0, st * 1.2, 0.04, AU.musG, nextT);
      } else {
        if (s % 8 === 0) tone('triangle', hz(root - 12 + prog), 0, st * 7, 0.18, AU.musG, nextT);
        if (s % 2 === 0 && (step * 5) % 3) tone('sine', hz(root + 12 + sc[(step * 7) % sc.length] + prog), 0, st * 3, 0.06, AU.musG, nextT);
        if (s % 4 === 2) noise(0.03, 0.05, 'highpass', 8000, 0, AU.musG, nextT);
      }
      step++; nextT += st;
    }
  }, 60);
}

// ---------- PARTICLES / FX ----------
const parts = []; const pool = [];
const debris = []; const rings = []; const beams = [];
function getSprite(map, blend) {
  let s = pool.pop();
  if (!s) { s = new THREE.Sprite(new THREE.SpriteMaterial({ transparent: true, depthWrite: false })); }
  s.material.map = map; s.material.blending = blend; s.material.needsUpdate = true; s.visible = true; C.fxGroup.add(s); return s;
}
export function burst(pos, o = {}) {
  let n = o.n ?? 10; if (QS.xlow) { n = Math.ceil(n * 0.35); if (o.smoke && Math.random() < 0.5) return; } const col = new THREE.Color(o.color || '#ffb347');
  for (let i = 0; i < n; i++) {
    const smoke = o.smoke && i % 2 === 0;
    const s = getSprite(smoke ? FX.smoke : (o.spark === false ? FX.glow : FX.spark), smoke ? THREE.NormalBlending : THREE.AdditiveBlending);
    s.material.color.copy(smoke ? new THREE.Color('#3a3634') : col);
    s.position.copy(pos);
    const sp = (o.speed ?? 6) * (0.4 + Math.random());
    const v = new THREE.Vector3(Math.random() - 0.5, Math.random() * (o.up ?? 0.8), Math.random() - 0.5).normalize().multiplyScalar(sp);
    if (o.dir) v.add(o.dir.clone().multiplyScalar(sp * 0.8));
    const size = (o.size ?? 0.4) * (0.6 + Math.random() * 0.8) * (smoke ? 2.4 : 1);
    parts.push({ s, v, life: (o.life ?? 0.5) * (0.6 + Math.random() * 0.8) * (smoke ? 2 : 1), t: 0, size, grav: o.grav ?? (smoke ? -1.5 : 9), grow: smoke ? 2.5 : (o.grow ?? 0), op: smoke ? 0.55 : 1 });
  }
}
export function explosion(pos, scale = 1, color = '#ff8a3a') {
  burst(pos, { n: 18 * scale | 0, color, speed: 9 * scale, size: 0.7 * scale, life: 0.6, smoke: true, up: 1 });
  burst(pos, { n: 10, color: '#fff2c0', speed: 3 * scale, size: 1.4 * scale, life: 0.25, spark: false, grav: 0 });
  ring(pos, 3.5 * scale, color, 0.45);
  flashLight(pos, color, 6 * scale, 0.3);
}
export function ring(pos, r, color = '#ffffff', life = 0.4, y = 0.08) {
  const g = new THREE.Mesh(new THREE.RingGeometry(0.75, 1, 40), new THREE.MeshBasicMaterial({ color, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
  g.rotation.x = -Math.PI / 2; g.position.set(pos.x, y, pos.z); C.fxGroup.add(g); rings.push({ g, r, life, t: 0 });
}
const lights = [];
export function flashLight(pos, color, intensity, life) {
  if (C.q === 'low' || C.q === 'xlow' || lights.length > 3) return;
  const l = new THREE.PointLight(color, intensity * 4, 10, 2); l.position.copy(pos); l.position.y += 1; C.fxGroup.add(l); lights.push({ l, life, t: 0, i0: intensity * 4 });
}
export function spawnDebris(pos, mat, n = 8, scale = 1) {
  for (let i = 0; i < n; i++) {
    const s = 0.08 + Math.random() * 0.18 * scale;
    const d = new THREE.Mesh(new THREE.BoxGeometry(s, s * (0.5 + Math.random()), s * (0.5 + Math.random())), mat);
    d.position.copy(pos); d.position.y += Math.random(); d.castShadow = true; C.fxGroup.add(d);
    debris.push({ d, v: new THREE.Vector3((Math.random() - 0.5) * 9, 4 + Math.random() * 6, (Math.random() - 0.5) * 9), av: new THREE.Vector3(Math.random() * 10, Math.random() * 10, 0), t: 0, life: 2.5 + Math.random() });
  }
}
export function beam(a, b, color, width = 0.25, life = 0.12) {
  const d = b.clone().sub(a), L = d.length();
  const g = new THREE.Mesh(new THREE.CylinderGeometry(width, width, L, 8, 1, true), new THREE.MeshBasicMaterial({ color, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
  g.position.copy(a).addScaledVector(d, 0.5); g.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
  const core = new THREE.Mesh(g.geometry, new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); core.scale.set(0.35, 1, 0.35); g.add(core);
  C.fxGroup.add(g); beams.push({ g, life, t: 0 }); return g;
}
export function updateFx(dt) {
  for (let i = parts.length - 1; i >= 0; i--) {
    const p = parts[i]; p.t += dt; const k = p.t / p.life;
    if (k >= 1) { C.fxGroup.remove(p.s); pool.push(p.s); parts.splice(i, 1); continue; }
    p.v.y -= p.grav * dt; p.v.multiplyScalar(1 - dt * 1.5); p.s.position.addScaledVector(p.v, dt);
    if (p.s.position.y < 0.05) { p.s.position.y = 0.05; p.v.y *= -0.3; }
    const sz = p.size * (1 + p.grow * k); p.s.scale.set(sz, sz, sz); p.s.material.opacity = p.op * (1 - k);
  }
  for (let i = rings.length - 1; i >= 0; i--) {
    const r = rings[i]; r.t += dt; const k = r.t / r.life;
    if (k >= 1) { C.fxGroup.remove(r.g); r.g.geometry.dispose(); r.g.material.dispose(); rings.splice(i, 1); continue; }
    const s = 0.2 + r.r * (1 - Math.pow(1 - k, 3)); r.g.scale.set(s, s, s); r.g.material.opacity = 1 - k;
  }
  for (let i = debris.length - 1; i >= 0; i--) {
    const d = debris[i]; d.t += dt;
    if (d.t > d.life) { C.fxGroup.remove(d.d); d.d.geometry.dispose(); debris.splice(i, 1); continue; }
    d.v.y -= 20 * dt; d.d.position.addScaledVector(d.v, dt);
    if (d.d.position.y < 0.08) { d.d.position.y = 0.08; d.v.y *= -0.35; d.v.x *= 0.7; d.v.z *= 0.7; d.av.multiplyScalar(0.7); }
    d.d.rotation.x += d.av.x * dt; d.d.rotation.y += d.av.y * dt;
    if (d.t > d.life - 0.5) d.d.scale.setScalar((d.life - d.t) / 0.5);
  }
  for (let i = beams.length - 1; i >= 0; i--) {
    const b = beams[i]; b.t += dt; const k = b.t / b.life;
    if (k >= 1) { C.fxGroup.remove(b.g); b.g.geometry.dispose(); b.g.material.dispose(); beams.splice(i, 1); continue; }
    b.g.material.opacity = 1 - k; b.g.children[0].material.opacity = 1 - k;
  }
  for (let i = lights.length - 1; i >= 0; i--) {
    const l = lights[i]; l.t += dt; if (l.t > l.life) { C.fxGroup.remove(l.l); l.l.dispose(); lights.splice(i, 1); continue; }
    l.l.intensity = l.i0 * (1 - l.t / l.life);
  }
}
export function clearFx() {
  for (const p of parts) { C.fxGroup.remove(p.s); pool.push(p.s); } parts.length = 0;
  for (const r of rings) C.fxGroup.remove(r.g); rings.length = 0;
  for (const d of debris) C.fxGroup.remove(d.d); debris.length = 0;
  for (const b of beams) C.fxGroup.remove(b.g); beams.length = 0;
  for (const l of lights) C.fxGroup.remove(l.l); lights.length = 0;
}

// ---------- FLOATING TEXT ----------
const floaters = []; let fxLayer = null;
export function setFxLayer(el) { fxLayer = el; }
const tmpV = new THREE.Vector3();
export function floatText(pos, text, cls = '') {
  if (!fxLayer) return;
  const d = document.createElement('div'); d.className = 'ftxt ' + cls; d.textContent = text; fxLayer.appendChild(d);
  floaters.push({ d, p: pos.clone().add(new THREE.Vector3((Math.random() - 0.5) * 0.6, 0, 0)), t: 0, life: 0.9 });
  if (floaters.length > 40) { const f = floaters.shift(); f.d.remove(); }
}
export function updateFloaters(dt) {
  const w = window.innerWidth, h = window.innerHeight;
  for (let i = floaters.length - 1; i >= 0; i--) {
    const f = floaters[i]; f.t += dt; if (f.t > f.life) { f.d.remove(); floaters.splice(i, 1); continue; }
    tmpV.copy(f.p); tmpV.y += f.t * 1.6; tmpV.project(C.camera);
    if (tmpV.z > 1) { f.d.style.opacity = 0; continue; }
    f.d.style.transform = `translate(${(tmpV.x * 0.5 + 0.5) * w}px,${(-tmpV.y * 0.5 + 0.5) * h}px) translate(-50%,-50%) scale(${1 + Math.max(0, 0.3 - f.t) * 1.5})`;
    f.d.style.opacity = f.t > f.life * 0.6 ? 1 - (f.t - f.life * 0.6) / (f.life * 0.4) : 1;
  }
}
export function clearFloaters() { for (const f of floaters) f.d.remove(); floaters.length = 0; }
export function project(pos) { tmpV.copy(pos).project(C.camera); return { x: (tmpV.x * 0.5 + 0.5) * window.innerWidth, y: (-tmpV.y * 0.5 + 0.5) * window.innerHeight, vis: tmpV.z < 1 }; }
