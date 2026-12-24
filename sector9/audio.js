// audio.js: rekaman asli di folder sfx/, diputar lewat Web Audio API (posisi kiri/kanan, jarak, gema).
// Kalau ada file yang gagal dimuat, suara sintesis di bawah otomatis jadi cadangan.
let ctx, master, wet, noiseBuf, drone;
const now = () => ctx.currentTime;

export function initAudio() {
  if (ctx) { ctx.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  const comp = ctx.createDynamicsCompressor();
  comp.threshold.value = -14; comp.ratio.value = 5;
  master = ctx.createGain(); master.gain.value = 0.85;
  master.connect(comp).connect(ctx.destination);

  noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
  const d = noiseBuf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;

  // gema lorong: impulse response buatan (noise yang meluruh dan makin gelap)
  const len = ctx.sampleRate * 1.9 | 0, ir = ctx.createBuffer(2, len, ctx.sampleRate);
  for (let c = 0; c < 2; c++) {
    const b = ir.getChannelData(c); let lp = 0;
    for (let i = 0; i < len; i++) {
      const t = i / len, k = 0.5 - 0.42 * t;
      lp += k * ((Math.random() * 2 - 1) - lp);
      b[i] = lp * Math.pow(1 - t, 3);
    }
  }
  const conv = ctx.createConvolver(); conv.buffer = ir;
  wet = ctx.createGain(); wet.gain.value = 0.55;
  wet.connect(conv).connect(master);
  loadAll();
}
export const audioCtx = () => ctx, audioOut = () => master;
export const setPaused = p => { if (ctx) p ? ctx.suspend() : ctx.resume(); };

// simpul keluaran dengan pan kiri/kanan dan kiriman ke gema
function out(vol, pan = 0, send = 0.4) {
  const g = ctx.createGain(); g.gain.value = vol;
  let n = g;
  if (ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.value = Math.max(-1, Math.min(1, pan)); g.connect(p); n = p; }
  n.connect(master);
  if (send) { const s = ctx.createGain(); s.gain.value = send; n.connect(s).connect(wet); }
  return g;
}
function tone(type, f0, f1, dur, vol, dst, at = 0, attack = 0.004) {
  const t = now() + at, o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(f0, t);
  o.frequency.exponentialRampToValueAtTime(Math.max(1, f1), t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(dst); o.start(t); o.stop(t + dur + 0.02);
  return o;
}
function noise(type, f0, f1, q, dur, vol, dst, at = 0, attack = 0.003) {
  const t = now() + at, s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
  s.buffer = noiseBuf; s.loop = true; f.type = type; f.Q.value = q;
  f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(f).connect(g).connect(dst); s.start(t, Math.random()); s.stop(t + dur + 0.02);
}
const fall = d => 1 / (1 + (d / 5) * (d / 5)); // volume menurut jarak

const syn = {
  // s = kekuatan 0..1, pitch dan kecerahan ikut naik
  slap(s, surface = 'floor', pan = 0, dist = 0) {
    if (!ctx) return;
    const o = out((0.2 + s * 0.75) * fall(dist), pan, 0.25 + s * 0.4), w = surface === 'floor' ? 1 : 1.5;
    tone('sine', (85 + s * 90) * w, 42, 0.13, 0.9, o);
    noise('bandpass', (650 + s * 1900) * w, 300, 0.9, 0.05 + s * 0.05, 0.8, o);
    noise('highpass', 3000, 2500, 0.5, 0.025, 0.2 + s * 0.3, o);
  },
  heart(v) {
    if (!ctx) return; const o = out(v, 0, 0.05);
    tone('sine', 62, 38, 0.16, 0.95, o); tone('sine', 52, 32, 0.2, 0.65, o, 0.19);
  },
  breath(v) {
    if (!ctx) return; const o = out(v, 0, 0.1);
    noise('bandpass', 500, 1150, 1.6, 0.62, 0.4, o, 0, 0.35);
    noise('bandpass', 900, 330, 1.4, 0.85, 0.5, o, 0.78, 0.2);
  },
  card() {
    if (!ctx) return; const o = out(0.22, 0, 0.5);
    [880, 1320, 1760].forEach((f, i) => tone('square', f, f, 0.09, 0.5, o, i * 0.1));
  },
  deny() { if (!ctx) return; const o = out(0.2, 0, 0.3); tone('square', 190, 190, 0.12, 0.6, o); tone('square', 150, 150, 0.2, 0.6, o, 0.16); },
  gate(pan = 0, dist = 0) {
    if (!ctx) return; const o = out(0.75 * Math.max(0.3, fall(dist)), pan, 0.7);
    noise('lowpass', 900, 160, 1, 0.35, 0.9, o); tone('sine', 120, 34, 0.5, 0.9, o);
    noise('bandpass', 180, 420, 4, 2.7, 0.75, o, 0.3, 0.3);
    tone('sawtooth', 46, 72, 2.7, 0.3, o, 0.3, 0.3);
    noise('lowpass', 700, 90, 1, 0.5, 1, o, 3.0);
  },
  alarm() { if (!ctx) return; const o = out(0.13, 0, 0.8); for (let i = 0; i < 4; i++) { tone('sawtooth', 420, 640, 0.42, 0.5, o, i * 0.9, 0.05); tone('sawtooth', 640, 420, 0.42, 0.5, o, i * 0.9 + 0.43, 0.02); } },
  ping(pan = 0, vol = 1) {
    if (!ctx) return; const o = out(0.4 * vol, pan, 1);
    tone('sine', 1180, 1130, 1.5, 0.55, o); tone('sine', 1770, 1700, 0.7, 0.14, o); tone('sine', 590, 560, 1.1, 0.2, o, 0.02);
  },
  step(dist, pan) {
    if (!ctx) return; const v = fall(dist * 0.8); if (v < 0.03) return;
    const o = out(0.75 * v, pan, 0.5);
    tone('sine', 72, 30, 0.22, 0.95, o); noise('lowpass', 420, 120, 1, 0.12, 0.6, o); noise('bandpass', 2300, 1500, 9, 0.05, 0.3, o, 0.03);
  },
  // teriakan kera: "hu hu hu" makin naik, lalu jeritan sumbang
  screech(dist = 0, pan = 0) {
    if (!ctx) return; const o = out(0.42 * Math.max(0.2, fall(dist * 0.6)), pan, 0.8);
    for (let i = 0; i < 4; i++) { const f = 190 + i * 55; tone('sawtooth', f, f * 1.7, 0.13, 0.5, o, i * 0.17, 0.03); noise('bandpass', 700 + i * 160, 1100, 3, 0.13, 0.5, o, i * 0.17, 0.03); }
    [311, 329, 466, 622].forEach((f, i) => {
      const s = tone('sawtooth', f * 0.7, f * 1.9, 1.05, 0.26, o, i * 0.015, 0.08);
      const l = ctx.createOscillator(), g = ctx.createGain(); l.frequency.value = 27 + i * 9; g.gain.value = 70 + i * 25;
      l.connect(g).connect(s.frequency); l.start(); l.stop(now() + 1.2);
    });
    noise('bandpass', 1500, 3600, 2, 0.95, 0.5, o, 0, 0.1);
  },
  growl(dist = 0, pan = 0) {
    if (!ctx) return; const v = fall(dist * 0.7); if (v < 0.04) return;
    const o = out(0.5 * v, pan, 0.5), s = tone('sawtooth', 58, 41, 1.3, 0.5, o, 0, 0.25);
    const l = ctx.createOscillator(), g = ctx.createGain(); l.type = 'square'; l.frequency.value = 23; g.gain.value = 17;
    l.connect(g).connect(s.frequency); l.start(); l.stop(now() + 1.4);
    noise('bandpass', 380, 210, 3, 1.2, 0.4, o, 0, 0.2);
  },
  swing(dist = 0, pan = 0) { if (!ctx) return; const o = out(0.55 * fall(dist), pan, 0.2); noise('bandpass', 500, 2600, 1.6, 0.2, 0.8, o, 0, 0.07); },
  hit(dist = 0, pan = 0) {
    if (!ctx) return; const o = out(0.85 * fall(dist * 0.6), pan, 0.4);
    tone('sine', 150, 36, 0.24, 1, o); noise('lowpass', 1700, 200, 1, 0.17, 1, o); noise('bandpass', 950, 380, 5, 0.26, 0.6, o, 0.05);
  },
  cry(dist = 0, pan = 0) {
    if (!ctx) return; const v = fall(dist * 0.6); if (v < 0.04) return;
    const o = out(0.32 * v, pan, 0.7), f = 330 + Math.random() * 130;
    for (let i = 0; i < 3; i++) tone('sawtooth', f * (1 + i * .22), f * (1.7 + i * .2), 0.12, 0.45, o, i * 0.14, 0.02); noise('bandpass', 1300, 750, 3, 0.45, 0.4, o, 0, 0.04);
  },
  down() { if (!ctx) return; const o = out(0.6, 0, 0.8); tone('sine', 220, 28, 2.2, 0.9, o, 0, 0.05); noise('lowpass', 800, 60, 1, 1.6, 0.7, o); },
  win() { if (!ctx) return; const o = out(0.26, 0, 0.9);[220, 277, 330, 440, 554].forEach((f, i) => tone('triangle', f, f, 2.4, 0.5, o, i * 0.13, 0.3)); },
  creak() { if (!ctx) return; const o = out(0.08 + Math.random() * 0.1, Math.random() * 2 - 1, 1); const f = 90 + Math.random() * 240; noise('bandpass', f, f * (0.6 + Math.random()), 22, 1.4, 1, o, 0, 0.4); },
  click() { if (!ctx) return; const o = out(0.16, 0, 0.1); tone('square', 520, 380, 0.05, 0.5, o); },
};

// dengungan bawah tanah yang jalan terus
function synDrone() {
  if (!ctx || drone) return;
  const g = ctx.createGain(); g.gain.value = 0.0001; g.gain.exponentialRampToValueAtTime(0.3, now() + 4);
  const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 170; f.Q.value = 3;
  for (const [t, hz, v] of [['sawtooth', 36.7, .3], ['sawtooth', 37.1, .3], ['sine', 55, .4], ['triangle', 77.8, .12]]) {
    const o = ctx.createOscillator(), a = ctx.createGain(); o.type = t; o.frequency.value = hz; a.gain.value = v; o.connect(a).connect(f); o.start();
  }
  const l = ctx.createOscillator(), la = ctx.createGain(); l.frequency.value = 0.07; la.gain.value = 80; l.connect(la).connect(f.frequency); l.start();
  const n = ctx.createBufferSource(), nf = ctx.createBiquadFilter(), na = ctx.createGain();
  n.buffer = noiseBuf; n.loop = true; nf.type = 'bandpass'; nf.frequency.value = 260; nf.Q.value = 0.7; na.gain.value = 0.1; n.connect(nf).connect(na).connect(g); n.start();
  // dengung lampu neon backrooms
  const z = ctx.createGain(), zf = ctx.createBiquadFilter(); z.gain.value = 0.05; zf.type = 'bandpass'; zf.frequency.value = 1500; zf.Q.value = 0.6;
  for (const hz of [100, 100.4, 200]) { const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = hz; o.connect(zf); o.start(); } zf.connect(z).connect(g);
  f.connect(g).connect(master); drone = g;
}

/* ================= REKAMAN ASLI ================= */
const TAKES = { floor: 4, wall: 3, ook: 3, cry: 2, growl: 3, breath: 3, stomp: 3, swing: 2, hit: 2, creak: 2, rip: 3 }, ONE = ['scream', 'heart', 'down', 'card', 'deny', 'click', 'gate', 'alarm', 'win', 'ping', 'drip', 'neon'];
const buf = {}, lastTake = {};
function loadAll() {
  const names = [...ONE]; for (const k in TAKES) for (let i = 1; i <= TAKES[k]; i++) names.push(k + i);
  for (const n of names) fetch(new URL(`./sfx/${n}.ogg`, import.meta.url)).then(r => r.ok ? r.arrayBuffer() : Promise.reject(r.status)).then(a => ctx.decodeAudioData(a)).then(b => { buf[n] = b; if (n === 'neon' && wantNeon) startNeon(); }).catch(() => { });
}
function pickTake(k) { // take acak, gak pernah sama dua kali berturut-turut
  if (!TAKES[k]) return buf[k]; let i; do i = 1 + Math.random() * TAKES[k] | 0; while (i === lastTake[k]); lastTake[k] = i; return buf[k + i];
}
// o = {v: volume, pan, d: jarak, r: kecepatan/nada, j: acak nada, send: gema, lp: filter Hz}
function play(k, o = {}) {
  if (!ctx) return true; const b = pickTake(k); if (!b) return false;
  const v = (o.v ?? 1) * (o.d ? fall(o.d * (o.k ?? 1)) : 1); if (v < 0.012) return true;
  const s = ctx.createBufferSource(); s.buffer = b; s.playbackRate.value = (o.r ?? 1) * (1 + (Math.random() - 0.5) * 2 * (o.j ?? 0.05));
  const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = Math.min(o.lp ?? 18000, 18000 / (1 + (o.d || 0) * 0.35)); // makin jauh makin teredam
  s.connect(f).connect(out(v, o.pan || 0, (o.send ?? 0.3) + Math.min(0.5, (o.d || 0) * 0.03))); s.start(); return true;
}
export const sfx = {
  slap(s, surface = 'floor', pan = 0, dist = 0) { play(surface === 'floor' ? 'floor' : 'wall', { v: 0.14 + s * 0.5, r: 0.86 + s * 0.26, pan, d: dist, lp: 2200 + s * 14000, send: 0.12 + s * 0.3 }) || syn.slap(s, surface, pan, dist); },
  heart(v) { play('heart', { v: v * 0.95, j: 0.01, send: 0.02 }) || syn.heart(v); },
  breath(v) { play('breath', { v: v * 0.85, j: 0.04, send: 0.06 }) || syn.breath(v); },
  card() { play('card', { v: 0.32, j: 0 }) || syn.card(); },
  deny() { play('deny', { v: 0.3, j: 0 }) || syn.deny(); },
  gate(pan, dist) { play('gate', { v: 0.95, pan, d: dist, k: 0.35, j: 0, send: 0.5 }) || syn.gate(pan, dist); },
  alarm() { play('alarm', { v: 0.24, j: 0, r: 0.8, send: 0.9 }) || syn.alarm(); },
  ping(pan = 0, vol = 1) { play('ping', { v: 0.4 * vol, pan, j: 0, send: 0.9 }) || syn.ping(pan, vol); },
  step(dist, pan) { play('stomp', { v: 0.85, pan, d: dist, k: 0.75, j: 0.07, send: 0.25 }) || syn.step(dist, pan); },
  screech(dist = 0, pan = 0) { play('scream', { v: 0.95, pan, d: dist, k: 0.4, send: 0.6 }) || syn.screech(dist, pan); },
  growl(dist = 0, pan = 0) { play('growl', { v: 0.75, pan, d: dist, k: 0.65, send: 0.4 }) || syn.growl(dist, pan); },
  swing(dist = 0, pan = 0) { play('swing', { v: 0.45, pan, d: dist, send: 0.12 }) || syn.swing(dist, pan); },
  hit(dist = 0, pan = 0) { play('hit', { v: 0.9, pan, d: dist, k: 0.6 }) || syn.hit(dist, pan); },
  cry(dist = 0, pan = 0) { play('cry', { v: 0.6, pan, d: dist, k: 0.55, j: 0.1, send: 0.5 }) || syn.cry(dist, pan); },
  ook(dist = 0, pan = 0) { play('ook', { v: 0.3, pan, d: dist, k: 0.8, r: 1.3, j: 0.12, send: 0.4 }); },
  rip(s) { play('rip', { v: 0.15 + s * 0.55, r: 0.85 + s * 0.35, j: 0.12, send: 0.1 }); },
  down() { play('down', { v: 0.9, j: 0 }) || syn.down(); },
  win() { play('win', { v: 0.6, j: 0, send: 0.5 }) || syn.win(); },
  creak() { const pan = Math.random() * 1.6 - 0.8; play(Math.random() < 0.3 ? 'drip' : 'creak', { v: 0.12 + Math.random() * 0.12, pan, lp: 1800, send: 1 }) || syn.creak(); },
  click() { play('click', { v: 0.3, send: 0 }) || syn.click(); },
};
// dengung lampu neon backrooms, loop
let wantNeon = false, neonOn = false;
function startNeon() {
  if (neonOn || !buf.neon) return; neonOn = true; const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = buf.neon; s.loop = true;
  g.gain.setValueAtTime(0.0001, now()); g.gain.exponentialRampToValueAtTime(0.085, now() + 3); s.connect(g).connect(master); s.start();
}
export function startDrone() { wantNeon = true; if (ctx) { startNeon(); setTimeout(() => { if (!neonOn) synDrone(); }, 6000); } }
export const audioState = () => ({ ctx, loaded: Object.keys(buf).length, total: ONE.length + Object.values(TAKES).reduce((a, b) => a + b, 0), neonOn });
