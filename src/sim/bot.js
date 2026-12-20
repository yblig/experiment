// Bot brains: leave land, draw a loop (out, sideways, back), run home when threatened,
// cut enemy trails when it's worth it, grab power-ups, avoid own trail and walls.
import { CFG, BOT_LEVELS } from '../config.js';

const TAU = Math.PI * 2;
const rnd = (a, b) => a + Math.random() * (b - a);

export function newBotBrain(level = 'normal') {
  const L = BOT_LEVELS[level] || BOT_LEVELS.normal;
  return {
    L, t: Math.random() * L.think, mode: 'home', heading: 0, legDist: 0, leg: 0, side: 1,
    l1: 0, l2: 0, legStart: 0, goal: null, attackT: 0, greed: rnd(0.7, 1.35), reset: true,
    homeAt: 0, wander: Math.random() * TAU,
  };
}

function isBlocked(w, p, x, y) {
  const dx = x - CFG.CX, dy = y - CFG.CY;
  if (dx * dx + dy * dy > (CFG.R - 3) * (CFG.R - 3)) return true;
  const i = w.idx(x, y);
  if (w.trail[i] === p.id && p.dist - w.trailD[i] > CFG.SELF_HIT - 0.6) return true;
  return false;
}

function safeAngle(w, p, ang, look) {
  const tries = [0, 0.35, -0.35, 0.7, -0.7, 1.05, -1.05, 1.45, -1.45, 1.9, -1.9, 2.5, -2.5, Math.PI];
  for (const o of tries) {
    const a = ang + o; let ok = true;
    for (let s = 1.2; s <= look; s += 1.1) {
      if (isBlocked(w, p, p.x + Math.cos(a) * s, p.y + Math.sin(a) * s)) { ok = false; break; }
    }
    if (ok) return a;
  }
  return ang;
}

function threat(w, p) {
  // distance from any enemy head to my trail (sampled) or to my head when outside
  let best = 1e9;
  const tc = p.trailCells, N = w.N;
  for (const q of w.players.values()) {
    if (q === p || !q.alive) continue;
    const dh = Math.hypot(q.x - p.x, q.y - p.y);
    if (dh > 60) continue;
    if (dh < best) best = dh;
    for (let k = 0; k < tc.length; k += 5) {
      const i = tc[k]; const x = i % N + 0.5, y = ((i / N) | 0) + 0.5;
      const d = Math.abs(q.x - x) + Math.abs(q.y - y);
      if (d < best) best = d;
    }
  }
  return best;
}

function findTarget(w, p, range) {
  let best = null, bd = range;
  const N = w.N;
  for (const q of w.players.values()) {
    if (q === p || !q.alive || !q.trailCells.length || q.shield > 0 || q.protect > 0) continue;
    if (Math.abs(q.x - p.x) > range + 40 || Math.abs(q.y - p.y) > range + 40) continue;
    const tc = q.trailCells;
    for (let k = 0; k < tc.length; k += 3) {
      const i = tc[k]; const x = i % N + 0.5, y = ((i / N) | 0) + 0.5;
      const d = Math.hypot(x - p.x, y - p.y);
      if (d < bd) { bd = d; best = { x, y }; }
    }
  }
  return best;
}

export function botThink(w, p, dt) {
  const ai = p.ai, L = ai.L;
  if (ai.reset) { ai.reset = false; ai.mode = 'home'; ai.t = 0; }
  ai.t -= dt;
  let desired = p.target ?? p.ang;
  if (ai.t <= 0) {
    ai.t = L.think * rnd(0.8, 1.25);
    const onOwn = w.terr[w.idx(p.x, p.y)] === p.id;
    const trailLen = p.trailCells.length / 2.2;

    // power-up nearby?
    let pu = null;
    if (w.powerups.length && (onOwn || trailLen < 12)) {
      for (const u of w.powerups) { const d = Math.hypot(u.x - p.x, u.y - p.y); if (d < 11 && (!pu || d < pu.d)) pu = { ...u, d }; }
    }

    if (!onOwn && ai.mode === 'home') ai.mode = trailLen < 3 ? 'out' : 'return';
    if (!onOwn && ai.mode === 'out' && ai.l1 === 0) { ai.l1 = rnd(L.l1[0], L.l1[1]); ai.l2 = rnd(L.l2[0], L.l2[1]); ai.legStart = p.dist; ai.leg = 0; ai.heading = p.ang; }
    if (onOwn) {
      if (ai.mode !== 'home' && ai.mode !== 'attack' && ai.mode !== 'pu') { ai.mode = 'home'; ai.homeAt = w.time; ai.l1 = 0; }
      // maybe hunt from home
      if (L.attack > 0 && Math.random() < L.attack * 0.5) {
        const t = findTarget(w, p, 16);
        if (t) { ai.mode = 'attack'; ai.goal = t; ai.attackT = 1.6; }
      }
      if (ai.mode === 'home') {
        if (pu) { ai.goal = { x: pu.x, y: pu.y }; ai.mode = 'pu'; }
        else if (w.time - ai.homeAt > rnd(0.2, 0.8)) {
          // start an excursion: head outward-ish from land centre
          const cx = (p.bx0 + p.bx1) / 2, cy = (p.by0 + p.by1) / 2;
          let base = Math.atan2(p.y - cy, p.x - cx);
          if (!isFinite(base) || Math.hypot(p.x - cx, p.y - cy) < 1) base = Math.random() * TAU;
          ai.heading = base + rnd(-0.9, 0.9);
          // stay away from the wall
          const dw = Math.hypot(p.x - CFG.CX, p.y - CFG.CY);
          if (dw > CFG.R - 30) ai.heading = Math.atan2(CFG.CY - p.y, CFG.CX - p.x) + rnd(-0.8, 0.8);
          ai.side = Math.random() < 0.5 ? 1 : -1;
          ai.l1 = rnd(L.l1[0], L.l1[1]) * ai.greed; ai.l2 = rnd(L.l2[0], L.l2[1]) * ai.greed;
          ai.leg = 0; ai.legStart = p.dist; ai.mode = 'out'; ai.leftAt = p.dist;
        } else desired = p.ang + 0.6 * ai.side;
      }
    }

    if (ai.mode === 'out' || ai.mode === 'return' || ai.mode === 'pu' || ai.mode === 'attack') {
      // danger → go home
      if (!onOwn && p.trailCells.length > 0) {
        const th = threat(w, p);
        const danger = L.danger * (0.6 + Math.min(1.4, trailLen / 30));
        if (th < danger || trailLen > L.maxTrail * ai.greed) { if (ai.mode !== 'attack' || th < 5) ai.mode = 'return'; }
      }
      if (ai.mode === 'attack') {
        ai.attackT -= L.think;
        const t = findTarget(w, p, 20);
        if (t && ai.attackT > 0) ai.goal = t; else ai.mode = onOwn ? 'home' : 'return';
      }
      if (ai.mode === 'out' && L.attack > 0 && Math.random() < L.attack * 0.25) {
        const t = findTarget(w, p, 10);
        if (t && trailLen < 20) { ai.mode = 'attack'; ai.goal = t; ai.attackT = 1.2; }
      }
      if (ai.mode === 'pu') {
        if (!w.powerups.some(u => Math.hypot(u.x - ai.goal.x, u.y - ai.goal.y) < 0.5)) ai.mode = onOwn ? 'home' : 'return';
      }
      if (ai.mode === 'out') {
        const along = p.dist - ai.legStart;
        if (ai.leg === 0 && along > ai.l1) { ai.leg = 1; ai.legStart = p.dist; ai.heading += ai.side * Math.PI / 2 * rnd(0.8, 1.1); }
        else if (ai.leg === 1 && along > ai.l2) { ai.leg = 2; ai.mode = 'return'; }
        desired = ai.heading + Math.sin(w.time * 1.7 + p.id) * 0.12;
      }
      if (ai.mode === 'return') {
        const c = w.nearestOwn(p, 70) || { x: p.exitX, y: p.exitY };
        desired = Math.atan2(c.y - p.y, c.x - p.x);
      }
      if ((ai.mode === 'attack' || ai.mode === 'pu') && ai.goal) desired = Math.atan2(ai.goal.y - p.y, ai.goal.x - p.x);
    }
    p.target = safeAngle(w, p, desired, L.look);
  } else if (p.target != null) {
    // cheap per-tick safety check straight ahead
    if (isBlocked(w, p, p.x + Math.cos(p.ang) * 1.6, p.y + Math.sin(p.ang) * 1.6)) p.target = safeAngle(w, p, p.target, L.look);
  }
}
