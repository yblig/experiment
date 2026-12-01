import * as THREE from './three.module.min.js';
import { C, sfx, burst, explosion, ring, beam, spawnDebris, floatText, flashLight } from './core.js';
import { Robot } from './robot.js';
import { WEAPONS, DEFENSES, ULTS, PARTS } from './data.js';
import { FX } from './assets.js';

const V3 = THREE.Vector3; const tmp = new V3(), tmp2 = new V3();
export const B = {
  fighters: [], projs: [], tels: [], later: [], t: 0, bounds: null, obstacles: [], hooks: {}, combo: { n: 0, t: 0 }, slow: 1, slowT: 0, diff: 1, paused: false,
};
export function resetBattle(bounds, obstacles = []) {
  for (const f of B.fighters) C.world.remove(f.R.root);
  for (const p of B.projs) C.fxGroup.remove(p.mesh);
  for (const t of B.tels) C.fxGroup.remove(t.mesh); clearTurrets();
  B.fighters = []; B.barrels = []; B.projs = []; B.tels = []; B.later = []; B.t = 0; B.bounds = bounds; B.obstacles = obstacles; B.combo = { n: 0, t: 0 }; B.slow = 1; B.slowT = 0;
}
const later = (t, fn) => B.later.push({ t: B.t + t, fn });
const rnd = (a, b) => a + Math.random() * (b - a);
const angDiff = (a, b) => { let d = b - a; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; return d; };

// ---------- FIGHTER ----------
export function makeFighter(o) {
  const R = new Robot(o.cfg, { scale: o.scale || 1 });
  const st = o.stats;
  const f = {
    R, cfg: o.cfg, team: o.team, name: o.name || 'Robot', level: o.level || 1, isPlayer: !!o.isPlayer, remote: !!o.remote, ai: o.ai ? { t: 0, atkCd: 1, strafe: Math.random() < 0.5 ? 1 : -1, slow: o.ai.slow ?? 1.6, think: 0, ultDelay: 0, mode: 'chase' } : null,
    boss: o.boss || null, pos: R.root.position, heading: 0, vel: new V3(), hp: st.hp, maxHp: st.hp, en: 0, atk: st.atk, def: st.def, spd: st.spd, crit: st.crit || 0.05, enGain: st.enGain || 1,
    radius: 0.75 * (o.scale || 1), alive: true, cd: { L: 0, R: 0, def: 0, ult: 0, p0: 0, p1: 0, dodge: 0 }, shieldT: 0, shieldType: null, buffT: 0, stunT: 0, invulnT: 0, dashT: 0, dashV: new V3(),
    laserT: 0, cycloneT: 0, droneT: 0, droneCd: 0, healT: 0, nextSide: 'R', moveAmt: 0, dmgTaken: 0, power: st.power || 1, revive: !!st.revive, skills: o.skills || { def: true, ult: true, parts: 2 },
    WL: WEAPONS.find(w => w.id === (o.cfg.wl || 'fist')) || WEAPONS[0], WR: WEAPONS.find(w => w.id === (o.cfg.wr || 'fist')) || WEAPONS[0],
    defSkill: DEFENSES.find(d => d.id === (o.cfg.def || 'barrier')) || DEFENSES[0], ultSkill: ULTS.find(u => u.id === (o.cfg.ult || 'nova')) || ULTS[0],
    parts: (o.cfg.parts || []).slice(0, 2).map(id => PARTS.find(p => p.id === id)).filter(Boolean), kills: 0, xpVal: o.xpVal || 0, coinVal: o.coinVal || 0, zone: o.zone,
  };
  R.root.position.copy(o.pos || new V3()); f.heading = o.heading || 0; R.root.rotation.y = f.heading;
  C.world.add(R.root); B.fighters.push(f);
  // shield bubble
  const sm = new THREE.MeshStandardMaterial({ color: '#000', emissive: '#5ab4ff', emissiveIntensity: 1.2, transparent: true, opacity: 0.28, depthWrite: false, side: THREE.DoubleSide });
  f.bubble = new THREE.Mesh(new THREE.IcosahedronGeometry(1.5 * (o.scale || 1), 2), sm); f.bubble.position.y = R.height * 0.5 / (o.scale || 1); f.bubble.visible = false; R.root.add(f.bubble); f.bubble.scale.setScalar(1 / (o.scale || 1));
  return f;
}
export function removeFighter(f) { C.world.remove(f.R.root); B.fighters = B.fighters.filter(x => x !== f); }
const enemiesOf = f => B.fighters.filter(e => e.alive && e.team !== f.team);
export function nearestEnemy(f, maxD = 999) {
  let best = null, bd = maxD;
  for (const e of enemiesOf(f)) { const d = e.pos.distanceTo(f.pos) - e.radius; if (d < bd) { bd = d; best = e; } }
  return best;
}
const muzzlePos = (f, side) => { const W = (side === 'L' ? f.R.armL : f.R.armR).W; const o = W.muzzle; f.R.root.updateMatrixWorld(true); return o ? o.getWorldPosition(new V3()) : f.pos.clone().add(new V3(0, 1.4 * f.R.scale, 0)); };
const chestPos = f => f.pos.clone().add(new V3(0, f.R.height * 0.55, 0));
function fxColor(f) { return '#' + f.R.M.c3.getHexString(); }
const emitEv = (f, ev) => { if (f.isPlayer && B.hooks.event) B.hooks.event(ev); else if (B.netHost && f.netId && B.hooks.enemyEvent) B.hooks.enemyEvent(f, ev); };

// ---------- DAMAGE ----------
export function damage(src, tgt, mult, o = {}) {
  if (!tgt.alive || tgt.team === src.team) return 0;
  if (tgt.invulnT > 0) { floatText(chestPos(tgt), 'MISS', 'miss'); return 0; }
  let dmg = src.atk * mult * (src.buffT > 0 ? 1.8 : 1) * (src.power || 1) * (src.powT > 0 ? 1.5 : 1);
  let crit = !o.noCrit && Math.random() < src.crit; if (crit) dmg *= 1.8;
  dmg *= 60 / (60 + tgt.def) * rnd(0.9, 1.1);
  if (tgt.isPlayer && !src.remote) dmg *= B.diff;
  if (B.oneHit && src.isPlayer) dmg = Math.max(dmg, tgt.hp * (60 + tgt.def) / 60 + 1);
  if (tgt.remote) { // online: victim applies
    B.hooks.remoteHit && B.hooks.remoteHit(Math.round(dmg), crit, o.stun || 0, tgt);
    floatText(chestPos(tgt), Math.round(dmg) + (crit ? '!' : ''), crit ? 'crit' : 'dmg');
    tgt.R.hit(); burst(chestPos(tgt), { n: 6, color: '#ffd27a', speed: 5, size: 0.3 }); onHitDealt(src, dmg);
    return dmg;
  }
  return applyDamage(tgt, dmg, crit, src, o);
}
export function applyDamage(tgt, dmg, crit, src, o = {}) {
  if (!tgt.alive) return 0;
  if (B.god && tgt.isPlayer) { floatText(chestPos(tgt), 'GOD', 'miss'); return 0; }
  if (tgt.invulnT > 0) return 0;
  if (tgt.shieldT > 0) {
    const s = tgt.shieldType;
    if (s === 'barrier') { dmg *= 0.2; sfx('block'); }
    else if (s === 'fortify') dmg *= 0.5;
    else if (s === 'reflect') { const back = dmg * 0.6; dmg *= 0.4; sfx('block'); if (src && !o.reflected && src.alive) later(0.05, () => damageRaw(tgt, src, back)); }
  }
  if (o.stun && !(tgt.shieldT > 0 && tgt.shieldType !== 'fortify') && !tgt.boss) { tgt.stunT = Math.max(tgt.stunT, o.stun); tgt.R.stunned = true; floatText(chestPos(tgt), 'STUN', 'miss'); }
  dmg = Math.max(1, Math.round(dmg));
  tgt.hp -= dmg; tgt.dmgTaken += dmg; tgt.en = Math.min(100, tgt.en + 2.5 * tgt.enGain);
  tgt.R.hit();
  floatText(chestPos(tgt), (crit ? 'CRIT ' : '') + dmg, crit ? 'crit' : tgt.isPlayer ? 'hurt' : 'dmg');
  if (src && !o.noKnock) { tmp.copy(tgt.pos).sub(src.pos).setY(0).normalize(); tgt.vel.addScaledVector(tmp, (o.knock ?? 3) / Math.sqrt(tgt.R.scale)); }
  if (src) onHitDealt(src, dmg);
  if (tgt.isPlayer) { C.shake = Math.max(C.shake, 0.25); B.hooks.playerHurt && B.hooks.playerHurt(dmg); }
  else if (crit || dmg > tgt.maxHp * 0.1) B.hitStop = Math.max(B.hitStop || 0, crit ? 0.06 : 0.04);
  if (tgt.hp <= 0) kill(tgt, src);
  return dmg;
}
function damageRaw(src, tgt, d) { if (tgt.remote) { B.hooks.remoteHit && B.hooks.remoteHit(Math.round(d), false, 0, tgt); return; } applyDamage(tgt, d, false, src, { reflected: true }); }
function onHitDealt(src, dmg) {
  src.en = Math.min(100, src.en + 5 * src.enGain);
  if (src.isPlayer) { B.combo.n++; B.combo.t = 2.2; B.hooks.dealt && B.hooks.dealt(dmg, B.combo.n); }
}
export function kill(t, src) {
  if (t.isPlayer && t.revive) {
    t.revive = false; t.hp = t.maxHp * 0.5; floatText(chestPos(t), 'REVIVE!', 'heal'); sfx('heal'); ring(t.pos, 6, '#1fa36b', 0.6); t.invulnT = 1.5; B.hooks.revived && B.hooks.revived(); return;
  }
  t.alive = false; t.hp = 0; t.bubble.visible = false; t.bossLaser = null; t.laserT = 0; t.cycloneT = 0; t.dashT = 0;
  if (t.boss) {
    t.keepWreck = true; t.R.stunned = true; t.R.setFlash('#ff5a1a', 1); sfx('alarm');
    for (let i = 0; i < 6; i++) later(0.3 + i * 0.4, () => { const q = chestPos(t).add(new V3(rnd(-1, 1) * t.R.scale * 0.6, rnd(-0.6, 0.8) * t.R.scale, rnd(-1, 1) * t.R.scale * 0.6)); explosion(q, 0.7, i % 2 ? '#ffb347' : '#ff5a1a'); sfx('boom'); C.shake = Math.max(C.shake, 0.3); t.R.setFlash('#ffffff', 0.8); });
    later(2.9, () => { const q = chestPos(t); t.R.stunned = false; t.R.die(); explosion(q, 2.8, '#ff8a3a'); explosion(q.clone().add(new V3(0, 1, 0)), 1.8, '#fff2c0'); ring(t.pos, 18, '#ffd27a', 0.8); sfx('boom'); C.shake = 1.2; spawnDebris(q, t.R.M.pri, 26, t.R.scale); spawnDebris(q, t.R.M.sec, 12, t.R.scale); });
    B.hooks.drop && B.hooks.drop(t, src); B.hooks.kill && B.hooks.kill(t, src); if (src) src.kills++; return;
  }
  t.R.die();
  const p = chestPos(t); explosion(p, 1 + t.R.scale * 0.5, '#ff8a3a'); sfx('boom'); sfx('die'); C.shake = Math.max(C.shake, 0.5 * t.R.scale);
  spawnDebris(p, t.R.M.pri, 8, t.R.scale); spawnDebris(p, t.R.M.sec, 5, t.R.scale);
  later(0.35, () => explosion(chestPos(t).add(new V3(rnd(-0.5, 0.5), 0.3, rnd(-0.5, 0.5))), 0.6 * t.R.scale));
  if (t.boss || B.fighters.filter(e => e.alive && e.team === t.team).length === 0) { B.slow = 0.25; B.slowT = 0.9; }
  if (src) src.kills++;
  B.hooks.drop && B.hooks.drop(t, src);
  B.hooks.kill && B.hooks.kill(t, src);
  if (!t.isPlayer && !t.remote) later(t.boss ? 3 : 1.8, () => { if (!t.keepWreck) removeFighter(t); });
}
export function hazard(pos, r, pct) { for (const f of B.fighters) if (f.alive && !f.remote && f.pos.distanceTo(pos) < r + f.radius) applyDamage(f, f.maxHp * pct, false, null, { noKnock: true }); }
export function heal(f, amt) { f.hp = Math.min(f.maxHp, f.hp + amt); floatText(chestPos(f), '+' + Math.round(amt), 'heal'); }

// ---------- ATTACKS ----------
export function doAttack(f) {
  if (f.stunT > 0 || !f.alive) return false;
  let side = f.nextSide; if (f.cd[side] > 0) side = side === 'R' ? 'L' : 'R'; if (f.cd[side] > 0) return false;
  const W = side === 'L' ? f.WL : f.WR; f.nextSide = side === 'R' ? 'L' : 'R';
  const rateMul = (f.buffT > 0 ? 0.6 : 1) * (f.ai ? f.ai.slow : 1);
  f.cd[side] = W.rate * rateMul; f.cd[side === 'L' ? 'R' : 'L'] = Math.max(f.cd[side === 'L' ? 'R' : 'L'], W.rate * 0.35);
  const lk = f.lockTarget && f.lockTarget.alive && f.lockTarget.pos.distanceTo(f.pos) < 18 ? f.lockTarget : null;
  const tgt = lk || nearestEnemy(f, 18);
  if (tgt) faceTo(f, tgt.pos, true);
  emitEv(f, { k: 'atk', s: side });
  performAttack(f, side, W, tgt, false);
  return true;
}
export function performAttack(f, side, W, tgt, visualOnly) {
  if (W.kind === 'melee') {
    const fast = W.rate < 0.3;
    if (!fast) sfx('swing');
    f.R.attack(side, fast ? 'shoot' : 'melee', fast ? 0.25 : Math.max(0.32, Math.min(0.62, W.rate * 0.85)), () => { if (!visualOnly) meleeHit(f, W, side); else meleeFx(f, W, side); });
  } else {
    f.R.attack(side, 'shoot', W.id === 'flamer' ? 0.14 : 0.22, () => {
      const m = muzzlePos(f, side); const dir = new V3(Math.sin(f.heading), 0, Math.cos(f.heading));
      if (tgt && tgt.alive) { dir.copy(chestPos(tgt)).sub(m); dir.y *= 0.5; dir.normalize(); }
      if (W.id === 'flamer') {
        burst(m, { n: 5, color: '#ff7a2a', speed: 14, size: 0.6, life: 0.4, grav: -2, dir, up: 0.15 }); burst(m, { n: 2, smoke: true, speed: 6, size: 0.4, dir, up: 0.2 }); sfx('rocket');
        if (!visualOnly) for (const e of enemiesOf(f)) { tmp.copy(e.pos).sub(f.pos).setY(0); const d = tmp.length() - e.radius; if (d > W.range) continue; tmp.normalize(); if (tmp.dot(new V3(dir.x, 0, dir.z).normalize()) > 0.82) damage(f, e, W.mult, { noKnock: true }); }
        return;
      }
      if (W.id === 'railgun') {
        const to = m.clone().addScaledVector(dir, W.range); beam(m, to, fxColor(f), 0.16, 0.3); beam(m, to, '#ffffff', 0.05, 0.2); burst(m, { n: 8, color: fxColor(f), speed: 6, size: 0.4, life: 0.3, grav: 0 }); sfx('laser'); if (f.isPlayer) C.shake = Math.max(C.shake, 0.2);
        if (!visualOnly) for (const e of enemiesOf(f)) { const ep = chestPos(e); const pr = ep.clone().sub(m).dot(dir); if (pr < 0 || pr > W.range) continue; if (m.clone().addScaledVector(dir, pr).distanceTo(ep) < e.radius + 0.5) { damage(f, e, W.mult, { knock: 5 }); burst(ep, { n: 8, color: fxColor(f), speed: 6, size: 0.35 }); } }
        return;
      }
      if (W.id === 'shotgun') {
        for (let i = 0; i < 5; i++) { const d2 = dir.clone().applyAxisAngle(new V3(0, 1, 0), (i - 2) * 0.09).add(new V3(0, rnd(-0.03, 0.03), 0)).normalize(); shoot(f, m, d2, W, visualOnly); }
        sfx('heavy'); burst(m, { n: 6, color: '#ffd27a', speed: 5, size: 0.4, life: 0.15, grav: 0 }); return;
      }
      shoot(f, m, dir, W, visualOnly);
      sfx(W.id === 'gatling' ? 'gat' : W.id === 'plasma' ? 'plasma' : 'shoot');
      burst(m, { n: 3, color: fxColor(f), speed: 3, size: 0.35, life: 0.15, grav: 0 });
    });
  }
}
function meleeFx(f, W, side) { const p = muzzlePos(f, side); burst(p, { n: 4, color: '#ffffff', speed: 4, size: 0.25, life: 0.15 }); }
function meleeHit(f, W, side) {
  const reach = W.range * Math.sqrt(f.R.scale); let any = false;
  const fwd = new V3(Math.sin(f.heading), 0, Math.cos(f.heading));
  for (const e of enemiesOf(f)) {
    tmp.copy(e.pos).sub(f.pos).setY(0); const d = tmp.length() - e.radius;
    if (d > reach) continue; tmp.normalize(); if (tmp.dot(fwd) < 0.25 && d > 0.6) continue;
    damage(f, e, W.mult, { knock: W.id === 'hammer' ? 7 : W.rate < 0.3 ? 0.6 : 3 }); any = true;
    const hp = chestPos(e).lerp(chestPos(f), 0.35);
    burst(hp, { n: W.rate < 0.3 ? 3 : 9, color: '#ffd27a', speed: 7, size: 0.32, life: 0.35 });
  }
  if (W.splash) { const p = f.pos.clone().addScaledVector(fwd, reach * 0.8); ring(p, W.splash * 2, '#ffd27a', 0.35); burst(p, { n: 10, color: '#c9b79c', smoke: true, speed: 4, size: 0.5 }); C.shake = Math.max(C.shake, 0.3); sfx('heavy');
    for (const e of enemiesOf(f)) if (e.pos.distanceTo(p) < W.splash + e.radius && e.pos.distanceTo(f.pos) - e.radius > reach) damage(f, e, W.mult * 0.5); }
  hitBarrels(f.pos.clone().addScaledVector(fwd, reach * 0.6), reach * 0.5, f);
  if (any) { sfx(W.id === 'hammer' ? 'heavy' : 'hit'); if (f.isPlayer) C.shake = Math.max(C.shake, 0.12); }
}

// ---------- EXPLOSIVE BARRELS ----------
export function addBarrel(mesh) { B.barrels.push({ mesh, pos: mesh.position, alive: true }); B.obstacles.push(B.barrels[B.barrels.length - 1].ob = { x: mesh.position.x, z: mesh.position.z, r: 0.6 }); }
export function hitBarrels(p, r, src) {
  for (const b of B.barrels) if (b.alive && Math.hypot(b.pos.x - p.x, b.pos.z - p.z) < r + 0.6) explodeBarrel(b, src);
}
function explodeBarrel(b, src) {
  b.alive = false; b.mesh.visible = false; B.obstacles = B.obstacles.filter(o => o !== b.ob);
  const p = b.pos.clone().setY(0.6); explosion(p, 1.5, '#ff7a2a'); sfx('boom'); sfx('clang'); C.shake = Math.max(C.shake, 0.6); ring(p, 8, '#ffb347', 0.5);
  B.hooks.barrel && src && src.isPlayer && B.hooks.barrel();
  for (const f of B.fighters) if (f.alive && !f.remote && f.pos.distanceTo(b.pos) < 3.6 + f.radius) applyDamage(f, f.maxHp * (f.boss ? 0.05 : 0.18) + 20, false, src && src !== f ? src : null, { knock: 9 });
  later(0.15, () => { for (const o of B.barrels) if (o.alive && o.pos.distanceTo(b.pos) < 3.5) explodeBarrel(o, src); });
}
// ---------- PROJECTILES ----------
const projGeo = { bolt: new THREE.CapsuleGeometry(0.07, 0.5, 2, 6), rocket: new THREE.CylinderGeometry(0.07, 0.09, 0.5, 8), tip: new THREE.ConeGeometry(0.07, 0.18, 8) };
projGeo.bolt.rotateX(Math.PI / 2); projGeo.rocket.rotateX(Math.PI / 2); projGeo.tip.rotateX(Math.PI / 2); projGeo.tip.translate(0, 0, 0.33);
for (const g of Object.values(projGeo)) g.userData.keep = true;
function shoot(f, from, dir, W, visualOnly) {
  const col = fxColor(f);
  const g = new THREE.Group(); g.position.copy(from);
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: FX.glow, color: col, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
  const sz = W.id === 'plasma' ? 1.2 : W.id === 'gatling' ? 0.35 : 0.6; sprite.scale.set(sz, sz, sz); g.add(sprite);
  if (W.id !== 'plasma') { const core = new THREE.Mesh(projGeo.bolt, new THREE.MeshBasicMaterial({ color: '#ffffff' })); core.scale.setScalar(W.id === 'gatling' ? 0.6 : 1); g.add(core); }
  g.lookAt(from.clone().add(dir)); C.fxGroup.add(g);
  B.projs.push({ mesh: g, vel: dir.clone().multiplyScalar(W.speed || 30), src: f, team: f.team, mult: W.mult, splash: W.splash || 0, life: (W.range || 14) / (W.speed || 30) * 1.15, visual: visualOnly, color: col });
}
export { rocketTo };
export function rocket(f, from, target, mult, o = {}) {
  const g = new THREE.Group(); g.position.copy(from);
  g.add(new THREE.Mesh(projGeo.rocket, f.R.M.sec)); g.add(new THREE.Mesh(projGeo.tip, f.R.M.pri));
  const fl = new THREE.Sprite(new THREE.SpriteMaterial({ map: FX.glow, color: '#ffab4a', blending: THREE.AdditiveBlending, depthWrite: false, transparent: true })); fl.position.z = -0.35; fl.scale.set(0.5, 0.5, 0.5); g.add(fl);
  C.fxGroup.add(g);
  const v = new V3(rnd(-3, 3), rnd(6, 9), rnd(-3, 3)).add(new V3(Math.sin(f.heading), 0, Math.cos(f.heading)).multiplyScalar(4));
  B.projs.push({ mesh: g, vel: v, src: f, team: f.team, mult, splash: o.splash ?? 1.6, life: 4, homing: target, point: o.point, rocket: true, visual: o.visual, color: '#ffab4a', smokeT: 0 });
}
function updateProjs(dt) {
  for (let i = B.projs.length - 1; i >= 0; i--) {
    const p = B.projs[i]; p.life -= dt; const pos = p.mesh.position;
    if (p.rocket) {
      const tp = p.homing && p.homing.alive ? chestPos(p.homing) : p.point;
      if (tp) { tmp.copy(tp).sub(pos); const d = tmp.length(); tmp.normalize().multiplyScalar(26); p.vel.lerp(tmp, Math.min(1, dt * (d < 6 ? 8 : 3.5))); }
      p.smokeT -= dt; if (p.smokeT <= 0) { p.smokeT = 0.04; burst(pos, { n: 1, smoke: true, speed: 0.3, size: 0.25, life: 0.5 }); }
      p.mesh.lookAt(pos.clone().add(p.vel));
    }
    pos.addScaledVector(p.vel, dt);
    let hit = null;
    if (pos.y < 0.05) hit = 'ground';
    if (!hit) for (const e of B.fighters) { if (!e.alive || e.team === p.team) continue; tmp2.copy(e.pos); tmp2.y = Math.min(Math.max(pos.y, 0), e.R.height); if (tmp2.distanceTo(pos) < e.radius + 0.25) { hit = e; break; } }
    if (!hit && p.point && pos.distanceTo(p.point) < 0.6) hit = 'ground';
    if (!hit && pos.y < 1.4) for (const br of B.barrels) if (br.alive && Math.hypot(br.pos.x - pos.x, br.pos.z - pos.z) < 0.7) { if (!p.visual) explodeBarrel(br, p.src); hit = 'wall'; break; }
    if (!hit && hitsObstacle(pos.x, pos.z, 0.1) && pos.y < 6) hit = 'wall';
    if (hit || p.life <= 0) {
      if (hit && hit !== 'wall' || p.splash) {
        if (!p.visual && hit && hit.alive !== undefined) damage(p.src, hit, p.mult, { knock: p.splash ? 5 : 1.5 });
        if (p.splash) { explosion(pos, p.rocket ? 0.6 : 0.8, p.color); sfx('boom'); if (!p.visual) hitBarrels(pos, p.splash, p.src); if (!p.visual) for (const e of enemiesOf(p.src)) if (e !== hit && e.pos.distanceTo(pos) < p.splash + e.radius) damage(p.src, e, p.mult * 0.6); }
        else { burst(pos, { n: 6, color: p.color, speed: 5, size: 0.3, life: 0.25 }); sfx('hit'); }
      } else burst(pos, { n: 4, color: p.color, speed: 3, size: 0.25, life: 0.2 });
      C.fxGroup.remove(p.mesh); B.projs.splice(i, 1);
    }
  }
}

// ---------- TELEGRAPHS ----------
const telMat = () => new THREE.MeshBasicMaterial({ color: '#ff2a1a', transparent: true, opacity: 0.35, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
export function telCircle(pos, r, dur, fn, col) {
  if (B.netHost && B.hooks.tel) B.hooks.tel({ k: 'tc', x: +pos.x.toFixed(1), z: +pos.z.toFixed(1), r: +r.toFixed(1), d: +dur.toFixed(2), c: col || '' });
  const g = new THREE.Group(); g.position.set(pos.x, 0.06, pos.z);
  const m1 = telMat(); if (col) m1.color.set(col); const ringM = new THREE.Mesh(new THREE.RingGeometry(r * 0.94, r, 48), m1); ringM.rotation.x = -Math.PI / 2; g.add(ringM);
  const m2 = telMat(); if (col) m2.color.set(col); m2.opacity = 0.25; const fill = new THREE.Mesh(new THREE.CircleGeometry(r, 48), m2); fill.rotation.x = -Math.PI / 2; fill.scale.setScalar(0.01); g.add(fill);
  C.fxGroup.add(g); B.tels.push({ mesh: g, fill, t: 0, dur, fn, circle: true });
}
export function telRect(from, ang, w, L, dur, fn) {
  if (B.netHost && B.hooks.tel) B.hooks.tel({ k: 'tr', x: +from.x.toFixed(1), z: +from.z.toFixed(1), a: +ang.toFixed(2), w: +w.toFixed(1), l: +L.toFixed(1), d: +dur.toFixed(2) });
  const g = new THREE.Group(); g.position.set(from.x, 0.06, from.z); g.rotation.y = ang;
  const m1 = telMat(); m1.opacity = 0.18; const bg = new THREE.Mesh(new THREE.PlaneGeometry(w, L), m1); bg.rotation.x = -Math.PI / 2; bg.position.z = L / 2; g.add(bg);
  const m2 = telMat(); m2.opacity = 0.35; const fill = new THREE.Mesh(new THREE.PlaneGeometry(w, L), m2); fill.rotation.x = -Math.PI / 2; fill.geometry.translate(0, -L / 2, 0); fill.position.z = 0; fill.scale.set(1, 0.01, 1); g.add(fill);
  C.fxGroup.add(g); B.tels.push({ mesh: g, fill, t: 0, dur, fn, rect: true });
}
function updateTels(dt) {
  for (let i = B.tels.length - 1; i >= 0; i--) {
    const t = B.tels[i]; t.t += dt; const k = Math.min(1, t.t / t.dur);
    if (t.circle) t.fill.scale.setScalar(Math.max(0.01, k)); else t.fill.scale.set(1, Math.max(0.01, k), 1);
    if (t.t >= t.dur) { C.fxGroup.remove(t.mesh); B.tels.splice(i, 1); t.fn && t.fn(); }
  }
}

// ---------- DODGE (everyone) ----------
export function dodge(f) {
  if (!f.alive || f.stunT > 0 || f.cd.dodge > 0 || f.dashT > 0) return false;
  f.cd.dodge = 2.2; emitEv(f, { k: 'dodge' }); if (f.isPlayer && B.hooks.dodged) B.hooks.dodged();
  const dir = f.moveDir && f.moveDir.lengthSq() > 0.05 ? f.moveDir.clone().setY(0).normalize() : new V3(-Math.sin(f.heading), 0, -Math.cos(f.heading));
  f.dashV.copy(dir.multiplyScalar(22)); f.dashT = 0.26; f.invulnT = Math.max(f.invulnT, 0.4); dodgeFx(f); return true;
}
export function dodgeFx(f) { sfx('dash'); burst(f.pos.clone().setY(0.4), { n: 8, smoke: true, speed: 3, size: 0.5 }); f.R.lean = -0.4; }
// ---------- SKILLS ----------
export function useDefense(f) {
  if (!f.alive || f.stunT > 0 || f.cd.def > 0) return false; const d = f.defSkill;
  f.cd.def = d.cd; emitEv(f, { k: 'def', id: d.id });
  defenseFx(f, d.id);
  if (d.id === 'phase') {
    f.invulnT = d.dur; const back = new V3(-Math.sin(f.heading), 0, -Math.cos(f.heading)); const mv = (f.isPlayer && f.moveDir && f.moveDir.lengthSq() > 0.1) ? f.moveDir.clone() : back;
    f.dashV.copy(mv.normalize().multiplyScalar(26)); f.dashT = 0.22;
  } else { f.shieldT = d.dur; f.shieldType = d.id; if (d.id === 'fortify') heal(f, f.maxHp * 0.08); }
  return true;
}
export function defenseFx(f, id) {
  if (id === 'phase') { burst(chestPos(f), { n: 14, color: '#c9b8ff', speed: 5, size: 0.4, life: 0.4, grav: 0 }); sfx('dash'); return; }
  const col = id === 'reflect' ? '#ffd27a' : id === 'fortify' ? '#1fa36b' : '#5ab4ff';
  f.bubble.material.emissive.set(col); sfx('shield'); ring(f.pos, 3, col, 0.4);
  if (f.remote) { f.shieldT = DEFENSES.find(d => d.id === id)?.dur || 2; f.shieldType = id; }
}
export function useUlt(f) {
  if (!f.alive || f.stunT > 0 || f.en < 100) return false; f.en = 0; const u = f.ultSkill;
  emitEv(f, { k: 'ult', id: u.id }); B.hooks.ult && f.isPlayer && B.hooks.ult(u);
  ultPerform(f, u.id, false); return true;
}
export function ultPerform(f, id, visual) {
  sfx('ult'); f.R.pose = 'ult'; later(0.7, () => { if (f.R.pose === 'ult') f.R.pose = null; }); f.invulnT = Math.max(f.invulnT, 0.7);
  ring(f.pos, 4, fxColor(f), 0.6); burst(chestPos(f), { n: 20, color: fxColor(f), speed: 6, size: 0.5, life: 0.6, grav: -2 });
  if (id === 'nova') {
    later(0.6, () => {
      explosion(f.pos.clone().setY(1), 2.6, fxColor(f)); ring(f.pos, 16, fxColor(f), 0.7); ring(f.pos, 10, '#ffffff', 0.5); C.shake = 0.9; sfx('boom');
      if (!visual) for (const e of enemiesOf(f)) if (e.pos.distanceTo(f.pos) < 7 + e.radius) damage(f, e, 5, { knock: 12 });
    });
  } else if (id === 'overdrive') {
    f.buffT = 8; flashLight(f.pos, fxColor(f), 5, 0.6);
  } else if (id === 'orbital') {
    const tg = visual ? [] : enemiesOf(f).filter(e => e.pos.distanceTo(f.pos) < 28);
    const pts = visual ? [f.pos.clone().add(new V3(Math.sin(f.heading) * 6, 0, Math.cos(f.heading) * 6))] : tg.map(e => e.pos.clone());
    pts.forEach((p, i) => later(0.3 + i * 0.12, () => telCircle(p, 2.4, 0.9, () => {
      beam(p.clone().setY(40), p.clone().setY(0), fxColor(f), 0.9, 0.5); explosion(p.clone().setY(0.5), 1.4, fxColor(f)); sfx('laser'); C.shake = 0.5;
      if (!visual) for (const e of enemiesOf(f)) if (e.pos.distanceTo(p) < 2.6 + e.radius) damage(f, e, 4, { knock: 4 });
    }, fxColor(f))));
  } else if (id === 'storm') {
    const tg = enemiesOf(f);
    for (let i = 0; i < 16; i++) later(0.4 + i * 0.07, () => {
      const t = tg.length ? tg[i % tg.length] : null; const pt = t ? t.pos.clone().add(new V3(rnd(-2.5, 2.5), 0, rnd(-2.5, 2.5))) : f.pos.clone().add(new V3(rnd(-8, 8), 0, rnd(-8, 8)));
      rocket(f, chestPos(f).add(new V3(0, 1, 0)), null, 1.3, { point: pt, splash: 1.8, visual }); sfx('rocket');
    });
  }
}
export function usePart(f, i) {
  const p = f.parts[i]; const k = 'p' + i; if (!p || !f.alive || f.stunT > 0 || f.cd[k] > 0) return false;
  f.cd[k] = p.cd; emitEv(f, { k: 'part', id: p.id }); partPerform(f, p.id, false); return true;
}
export function partPerform(f, id, visual) {
  const tgt = nearestEnemy(f, 30);
  if (id === 'rocket') {
    const tg = enemiesOf(f).sort((a, b) => a.pos.distanceTo(f.pos) - b.pos.distanceTo(f.pos));
    for (let i = 0; i < 6; i++) later(i * 0.09, () => { const from = f.R.partObj.rocket ? f.R.partObj.rocket.getWorldPosition(new V3()) : chestPos(f); const t = tg[i % Math.max(1, tg.length)]; rocket(f, from.add(new V3(0, 0.3, 0)), t || null, 1.1, { visual, point: t ? null : f.pos.clone().add(new V3(Math.sin(f.heading) * 8 + rnd(-2, 2), 0, Math.cos(f.heading) * 8 + rnd(-2, 2))) }); sfx('rocket'); });
  } else if (id === 'laser') {
    f.laserT = 1.4; f.laserVisual = visual; sfx('laser'); if (tgt) faceTo(f, tgt.pos, true);
  } else if (id === 'jetpack') {
    const dir = f.moveDir && f.moveDir.lengthSq() > 0.1 ? f.moveDir.clone().normalize() : (tgt ? tgt.pos.clone().sub(f.pos).setY(0).normalize() : new V3(Math.sin(f.heading), 0, Math.cos(f.heading)));
    f.dashV.copy(dir.multiplyScalar(30)); f.dashT = 0.28; f.invulnT = Math.max(f.invulnT, 0.3); f.R.thrustAmt = 1.2; sfx('dash');
    burst(f.pos.clone().setY(0.4), { n: 10, smoke: true, speed: 3, size: 0.5 });
  } else if (id === 'drone') { f.droneT = 8; sfx('shield'); }
  else if (id === 'repair') { f.healT = 1.2; if (!visual) heal(f, f.maxHp * 0.3); sfx('heal'); ring(f.pos, 3, '#1fa36b', 0.6); burst(chestPos(f), { n: 16, color: '#4fe08a', speed: 3, size: 0.35, life: 0.8, grav: -3 }); }
  else if (id === 'emp') {
    sfx('emp'); ring(f.pos, 12, '#7fd6ff', 0.5); ring(f.pos, 8, '#ffffff', 0.35); burst(chestPos(f).add(new V3(0, 1, 0)), { n: 20, color: '#7fd6ff', speed: 9, size: 0.3, life: 0.4, grav: 0 });
    if (!visual) for (const e of enemiesOf(f)) if (e.pos.distanceTo(f.pos) < 6 + e.radius) damage(f, e, 1, { stun: 2 });
  } else if (id === 'wings') { f.cycloneT = 1.5; f.cycTick = 0; f.cycVisual = visual; f.R.spinT = 1.5; sfx('swing'); }
  else if (id === 'cannon') {
    const p = tgt ? tgt.pos.clone() : f.pos.clone().add(new V3(Math.sin(f.heading) * 9, 0, Math.cos(f.heading) * 9));
    if (tgt) faceTo(f, tgt.pos, true);
    const from = f.R.partObj.cannon ? f.R.partObj.cannon.getWorldPosition(new V3()).add(new V3(0, 0.3, 0)) : chestPos(f);
    burst(from, { n: 10, smoke: true, speed: 4, size: 0.6 }); sfx('boom'); C.shake = Math.max(C.shake, 0.3);
    telCircle(p, 2.8, 0.75, () => { explosion(p.clone().setY(0.5), 1.6, '#ffab4a'); sfx('boom'); C.shake = Math.max(C.shake, 0.5); if (!visual) for (const e of enemiesOf(f)) if (e.pos.distanceTo(p) < 2.8 + e.radius) damage(f, e, 2.8, { knock: 9 }); }, f.isPlayer || f.team === 1 ? '#ffab4a' : null);
    beam(from, from.clone().add(new V3(0, 30, 0)), '#ffab4a', 0.15, 0.3);
  } else if (id === 'turret') { deployTurret(f, visual); sfx('shield'); }
}

const turrets = [];
function deployTurret(f, visual) {
  const g = new THREE.Group(); const M = f.R.M; g.position.copy(f.pos).add(new V3(Math.sin(f.heading + 1.2) * 1.6, 0, Math.cos(f.heading + 1.2) * 1.6));
  const add = (geo, mat, y, rx = 0) => { const o = new THREE.Mesh(geo, mat); o.position.y = y; o.rotation.x = rx; o.castShadow = true; g.add(o); return o; };
  add(new THREE.CylinderGeometry(0.45, 0.6, 0.3, 10), M.sec, 0.15); add(new THREE.CylinderGeometry(0.12, 0.12, 0.6, 8), M.dark, 0.6);
  const head = new THREE.Group(); head.position.y = 0.95; g.add(head);
  const hb = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.32, 0.5), M.pri); hb.castShadow = true; head.add(hb);
  const br = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.6, 8), M.dark); br.rotation.x = Math.PI / 2; br.position.z = 0.4; head.add(br);
  const eye = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), M.glow); eye.position.set(0, 0.08, 0.26); head.add(eye);
  C.world.add(g); ring(g.position, 2, fxColor(f), 0.4);
  turrets.push({ g, head, f, t: 10, cd: 0.5, visual });
}
function updateTurrets(dt) {
  for (let i = turrets.length - 1; i >= 0; i--) {
    const T = turrets[i]; T.t -= dt; T.cd -= dt;
    if (T.t <= 0 || !T.f.alive) { explosion(T.g.position.clone().setY(0.6), 0.5); C.world.remove(T.g); turrets.splice(i, 1); continue; }
    let best = null, bd = 16; for (const e of enemiesOf(T.f)) { const d = e.pos.distanceTo(T.g.position); if (d < bd) { bd = d; best = e; } }
    if (best) { const a = Math.atan2(best.pos.x - T.g.position.x, best.pos.z - T.g.position.z); T.head.rotation.y = a;
      if (T.cd <= 0) { T.cd = 0.4; const from = T.g.position.clone().add(new V3(Math.sin(a) * 0.7, 0.95, Math.cos(a) * 0.7)); shoot(T.f, from, chestPos(best).sub(from).normalize(), { id: 'blaster', mult: 0.45, speed: 36, range: 18 }, T.visual); sfx('shoot'); } }
  }
}
export function clearTurrets() { for (const T of turrets) C.world.remove(T.g); turrets.length = 0; }
function faceTo(f, p, instant) { const a = Math.atan2(p.x - f.pos.x, p.z - f.pos.z); if (instant) { f.heading = a; f.R.root.rotation.y = a; } else f.wantHeading = a; }

// ---------- BOSS ----------
function bossThink(f, dt) {
  const bs = f.bossState || (f.bossState = { cd: 3, phase: 1, busy: 0 });
  if (bs.busy > 0) { bs.busy -= dt; return true; }
  if (f.hp < f.maxHp * 0.5 && bs.phase === 1) { bs.phase = 2; f.ai.slow *= 0.75; f.spd *= 1.2; floatText(chestPos(f), 'ENRAGED!', 'crit'); sfx('alarm'); f.R.setFlash('#ff2a1a', 1); B.hooks.bossPhase && B.hooks.bossPhase(f); }
  bs.cd -= dt; if (bs.cd > 0 || f.stunT > 0) return false;
  const tgt = nearestEnemy(f, 60); if (!tgt) return false;
  const moves = f.boss.moves; const mv = moves[(Math.random() * moves.length) | 0];
  bs.cd = rnd(2.8, 4.4) / bs.phase * (bs.phase === 2 ? 1.4 : 1) * (f.boss.cdMul || 1);
  const A = f.atk; const TM = f.boss.tele || 1;
  if (mv === 'slam') {
    bs.busy = 1.4; const p = tgt.pos.clone(); f.R.pose = 'victory';
    telCircle(p, 4.2, 1.1 * TM, () => {
      f.pos.x = p.x; f.pos.z = p.z; f.R.pose = null; f.R.attack('R', 'melee', 0.3); explosion(p.clone().setY(0.3), 2, '#ffb347'); ring(p, 9, '#ffd27a', 0.5); C.shake = 0.9; sfx('boom');
      for (const e of enemiesOf(f)) if (e.pos.distanceTo(p) < 4.2 + e.radius) damage(f, e, 2.6, { knock: 10 });
    });
    later(0.15 + 1.1 * (TM - 1), () => { f.jumpT = 0.95; emitEv(f, { k: 'jump' }); }); bs.busy += 1.1 * (TM - 1);
  } else if (mv === 'charge' || mv === 'dashcombo') {
    const n = mv === 'dashcombo' ? 3 : 1; bs.busy = n * 0.9 + 0.3;
    for (let i = 0; i < n; i++) later(i * 0.9, () => {
      if (!f.alive) return; const t2 = nearestEnemy(f, 60); if (!t2) return; const ang = Math.atan2(t2.pos.x - f.pos.x, t2.pos.z - f.pos.z); faceTo(f, t2.pos, true);
      const L = Math.min(16, f.pos.distanceTo(t2.pos) + 4);
      telRect(f.pos, ang, 2.4 * f.R.scale * 0.7, L, 0.55 * TM, () => { f.dashV.set(Math.sin(ang), 0, Math.cos(ang)).multiplyScalar(L / 0.3); f.dashT = 0.3; f.chargeHit = new Set(); f.chargeMult = mv === 'dashcombo' ? 1.6 : 2.4; sfx('dash'); f.R.attack('R', 'melee', 0.3); });
    });
  } else if (mv === 'rockets') {
    bs.busy = 0.8; f.R.attack('L', 'shoot', 0.3);
    for (let i = 0; i < (bs.phase === 2 ? 12 : 8); i++) { const p = tgt.pos.clone().add(new V3(rnd(-4, 4), 0, rnd(-4, 4))); later(i * 0.1, () => telCircle(p, 1.7, 1.2 * TM, null)); later(i * 0.1 + 0.3 + 0.5 * (TM - 1), () => rocketTo(f, p)); }
  } else if (mv === 'firerain') {
    bs.busy = 1;
    for (let i = 0; i < (bs.phase === 2 ? 16 : 11); i++) {
      const p = (i % 3 === 0 ? tgt.pos.clone() : f.pos.clone()).add(new V3(rnd(-9, 9), 0, rnd(-9, 9)));
      if (B.bounds && B.bounds.r && p.length() > B.bounds.r) p.setLength(B.bounds.r - 1);
      later(i * 0.12, () => telCircle(p, 2, 1.3 * TM, () => { beam(p.clone().setY(25), p.clone().setY(0), '#ff6a20', 0.5, 0.25); explosion(p.clone().setY(0.3), 0.9, '#ff6a20'); sfx('boom'); for (const e of enemiesOf(f)) if (e.pos.distanceTo(p) < 2 + e.radius) damage(f, e, 1.4); }, '#ff6a20'));
    }
  } else if (mv === 'laser') {
    bs.busy = 2.4; const a0 = Math.atan2(tgt.pos.x - f.pos.x, tgt.pos.z - f.pos.z);
    telRect(f.pos, a0 - 0.7, 1.2, 18, 0.8 * TM, () => { f.bossLaser = { t: 0, dur: 1.6, a0: a0 - 0.7, a1: a0 + 0.7 }; emitEv(f, { k: 'blz', a: +(a0 - 0.7).toFixed(2) }); sfx('laser'); });
  } else if (mv === 'cyclone') {
    bs.busy = 3; f.cycloneT = 3; f.cycTick = 0; f.R.spinT = 3; f.chaseSpin = true; sfx('swing'); emitEv(f, { k: 'cyc' });
  } else if (mv === 'emp') {
    bs.busy = 1.4; telCircle(f.pos.clone(), 7, 1.2 * TM, () => { sfx('emp'); ring(f.pos, 14, '#7fd6ff', 0.5); for (const e of enemiesOf(f)) if (e.pos.distanceTo(f.pos) < 7 + e.radius) damage(f, e, 1.2, { stun: 1.5 }); }, '#7fd6ff');
  } else if (mv === 'summon') {
    bs.busy = 1; sfx('alarm'); B.hooks.summon && B.hooks.summon(f, 2);
  }
  return true;
}
function rocketTo(f, p) { emitEv(f, { k: 'rk', x: +p.x.toFixed(1), z: +p.z.toFixed(1) }); const from = f.R.partObj.rocket ? f.R.partObj.rocket.getWorldPosition(new V3()) : chestPos(f).add(new V3(0, 1, 0)); rocket(f, from, null, 1.2, { point: p, splash: 1.7 }); sfx('rocket'); }

// ---------- AI ----------
function aiUpdate(f, dt) {
  const ai = f.ai; ai.t += dt; ai.atkCd -= dt; ai.think -= dt;
  const tgt = nearestEnemy(f, f.zone ? 26 : 80);
  f.moveDir = f.moveDir || new V3(); f.moveDir.set(0, 0, 0);
  if (!tgt) { // wander
    if (f.zone) { if (!ai.wp || f.pos.distanceTo(ai.wp) < 1.5 || ai.t > 6) { ai.t = 0; ai.wp = new V3(f.zone.x + rnd(-10, 10), 0, f.zone.z + rnd(-10, 10)); } f.moveDir.copy(ai.wp).sub(f.pos).setY(0).normalize().multiplyScalar(0.45); }
    return;
  }
  if (f.boss && bossThink(f, dt)) return;
  const ranged = f.WL.kind === 'ranged' || f.WR.kind === 'ranged';
  const melee = f.WL.kind === 'melee' || f.WR.kind === 'melee';
  const d = f.pos.distanceTo(tgt.pos) - tgt.radius - f.radius;
  const pref = melee && (!ranged || d < 4) ? 0.6 : Math.min(7, Math.max(f.WL.range || 0, f.WR.range || 0) * 0.6);
  tmp.copy(tgt.pos).sub(f.pos).setY(0).normalize();
  if (ai.think <= 0) { ai.think = rnd(1, 2.5); if (Math.random() < 0.35) ai.strafe *= -1; }
  const side = new V3(-tmp.z, 0, tmp.x).multiplyScalar(ai.strafe * (d < pref + 3 ? 0.6 : 0.2));
  if (d > pref + 0.5) f.moveDir.copy(tmp); else if (d < pref - 2) f.moveDir.copy(tmp).multiplyScalar(-0.7);
  f.moveDir.add(side); if (f.moveDir.length() > 1) f.moveDir.normalize();
  faceTo(f, tgt.pos);
  const rr = Math.min(13, Math.max(f.WL.kind === 'ranged' ? f.WL.range : 0, f.WR.kind === 'ranged' ? f.WR.range : 0) - 0.5);
  const inRange = (melee && d < Math.max(f.WL.range, f.WR.range) * Math.sqrt(f.R.scale) - 0.3) || (ranged && d < rr);
  if (inRange && ai.atkCd <= 0) { if (doAttack(f)) ai.atkCd = rnd(0.15, 0.7) * ai.slow; }
  if (f.skills.def && f.cd.def <= 0 && d < 5 && (tgt.R.act.L || tgt.R.act.R || tgt.laserT > 0) && Math.random() < dt * 2.5 / ai.slow) useDefense(f);
  for (let i = 0; i < f.parts.length; i++) if (f.cd['p' + i] <= 0 && Math.random() < dt * 0.35 / ai.slow && d < 14) { if (f.parts[i].id === 'repair' && f.hp > f.maxHp * 0.6) continue; usePart(f, i); }
  if (f.skills.ult && f.en >= 100) { ai.ultDelay += dt; if (ai.ultDelay > 1.2 && d < 8) { ai.ultDelay = 0; useUlt(f); } }
}

// ---------- COLLISION ----------
export function hitsObstacle(x, z, r) {
  for (const o of B.obstacles) {
    if (o.box) { if (Math.abs(x - o.x) < o.box.w + r && Math.abs(z - o.z) < o.box.d + r) return true; }
    else if ((x - o.x) ** 2 + (z - o.z) ** 2 < (o.r + r) ** 2) return true;
  }
  return false;
}
function resolve(f) {
  const p = f.pos, r = f.radius;
  for (const o of B.obstacles) {
    if (Math.abs(p.x - o.x) > o.r + 12 || Math.abs(p.z - o.z) > o.r + 12) continue;
    if (o.box) {
      const dx = p.x - o.x, dz = p.z - o.z, ox = o.box.w + r - Math.abs(dx), oz = o.box.d + r - Math.abs(dz);
      if (ox > 0 && oz > 0) { if (ox < oz) p.x += Math.sign(dx) * ox; else p.z += Math.sign(dz) * oz; }
    } else { const dx = p.x - o.x, dz = p.z - o.z, d = Math.hypot(dx, dz), m = o.r + r; if (d < m && d > 0.0001) { p.x = o.x + dx / d * m; p.z = o.z + dz / d * m; } }
  }
  const b = B.bounds;
  if (b) {
    if (b.r) { const d = Math.hypot(p.x, p.z); if (d > b.r - r) { p.x *= (b.r - r) / d; p.z *= (b.r - r) / d; } }
    if (b.half) { p.x = Math.max(-b.half, Math.min(b.half, p.x)); p.z = Math.max(-b.half, Math.min(b.half, p.z)); }
  }
}

// ---------- MAIN UPDATE ----------
export function updateBattle(dtReal) {
  if (B.paused) return;
  if (B.hitStop > 0) { B.hitStop -= dtReal; return; }
  if (B.slowT > 0) { B.slowT -= dtReal; if (B.slowT <= 0) B.slow = 1; }
  const dt = Math.min(0.05, dtReal) * B.slow * (B.timeScale || 1); B.t += dt;
  for (let i = B.later.length - 1; i >= 0; i--) if (B.later[i].t <= B.t) { const l = B.later[i]; B.later.splice(i, 1); l.fn(); }
  if (B.combo.t > 0) { B.combo.t -= dt; if (B.combo.t <= 0) B.combo.n = 0; }
  for (const f of B.fighters) {
    for (const k in f.cd) f.cd[k] = Math.max(0, f.cd[k] - dt);
    f.powT = Math.max(0, (f.powT || 0) - dt); f.spdT = Math.max(0, (f.spdT || 0) - dt);
    if (f.isPlayer && f.shieldT > 0 && f.shieldT - dt <= 0) sfx('shieldbreak');
    f.shieldT = Math.max(0, f.shieldT - dt); f.invulnT = Math.max(0, f.invulnT - dt); f.buffT = Math.max(0, f.buffT - dt);
    if (f.stunT > 0) { f.stunT -= dt; if (f.stunT <= 0) f.R.stunned = false; if (Math.random() < dt * 8) burst(chestPos(f).add(new V3(0, 0.6, 0)), { n: 1, color: '#7fd6ff', speed: 2, size: 0.25, life: 0.3 }); }
    f.bubble.visible = f.shieldT > 0 && f.alive; if (f.bubble.visible) { f.bubble.rotation.y += dt; f.bubble.material.opacity = 0.2 + Math.sin(B.t * 12) * 0.06; }
    f.R.pose = f.shieldT > 0 && f.alive && f.shieldType !== 'fortify' ? (f.R.pose === 'ult' ? 'ult' : 'shield') : (f.R.pose === 'shield' ? null : f.R.pose);
    if (!f.alive) { f.R.update(dt, 0); continue; }
    if (f.buffT > 0 && Math.random() < dt * 20) burst(f.pos.clone().add(new V3(rnd(-0.5, 0.5), rnd(0.2, f.R.height), rnd(-0.5, 0.5))), { n: 1, color: fxColor(f), speed: 1, size: 0.3, life: 0.4, grav: -4 });
    if (f.R.smokeAt && Math.random() < dt * 6) for (const o of f.R.smokeAt) burst(o.getWorldPosition(new V3()), { n: 1, smoke: true, speed: 0.6, size: 0.25, life: 0.8 });
    if (f.ai && !f.remote && !B.cine) aiUpdate(f, dt);
    // movement
    let speed = f.spd * (f.buffT > 0 ? 1.4 : 1) * (f.spdT > 0 ? 1.35 : 1);
    if (f.laserT > 0) speed *= 0.25;
    const mv = f.stunT > 0 || f.remote ? null : f.moveDir;
    if (!f.remote) {
      if (f.dashT > 0) { f.dashT -= dt; f.pos.addScaledVector(f.dashV, dt); if (f.chargeHit) { for (const e of enemiesOf(f)) if (!f.chargeHit.has(e) && e.pos.distanceTo(f.pos) < e.radius + f.radius + 0.6) { f.chargeHit.add(e); damage(f, e, f.chargeMult, { knock: 12 }); sfx('heavy'); } if (f.dashT <= 0) f.chargeHit = null; } if (Math.random() < 0.5) burst(f.pos.clone().setY(0.3), { n: 1, smoke: true, speed: 1, size: 0.4 }); }
      else if (mv) f.pos.addScaledVector(mv, speed * dt);
      f.pos.addScaledVector(f.vel, dt); f.vel.multiplyScalar(Math.max(0, 1 - dt * 8));
      if (f.jumpT > 0) { f.jumpT -= dt; f.R.inner.position.y = Math.sin(Math.max(0, f.jumpT) / 0.95 * Math.PI) * 4; if (f.jumpT <= 0) f.R.inner.position.y = 0; }
      if (f.chaseSpin && f.cycloneT > 0) { const t2 = nearestEnemy(f, 40); if (t2) f.pos.addScaledVector(t2.pos.clone().sub(f.pos).setY(0).normalize(), speed * 0.9 * dt); }
      resolve(f);
    }
    if (f.remote && f.jumpT > 0) { f.jumpT -= dt; f.R.inner.position.y = Math.sin(Math.max(0, f.jumpT) / 0.95 * Math.PI) * 4; if (f.jumpT <= 0) f.R.inner.position.y = 0; }
    // separation
    for (const o of B.fighters) { if (o === f || !o.alive) continue; tmp.copy(f.pos).sub(o.pos).setY(0); const d = tmp.length(), m = f.radius + o.radius; if (d < m && d > 0.001 && !f.remote) f.pos.addScaledVector(tmp.normalize(), (m - d) * (o.remote ? 1 : 0.5)); }
    // heading
    if (!f.remote) {
      if (f.wantHeading === undefined && mv && mv.lengthSq() > 0.01) f.wantHeading = Math.atan2(mv.x, mv.z);
      if (f.wantHeading !== undefined) { const d = angDiff(f.heading, f.wantHeading); f.heading += Math.sign(d) * Math.min(Math.abs(d), dt * 11); f.R.root.rotation.y = f.heading; }
      f.wantHeading = undefined;
    }
    const moving = f.remote ? (f.remoteMove || 0) : (f.dashT > 0 ? 1 : mv ? Math.min(1, mv.length()) : 0);
    if (moving > 0.3 && f.R.legType !== 'hover' && f.R.legType !== 'tread' && Math.sin(f.R.ph) * Math.sin(f.R.ph - 0.3) < 0 && f.isPlayer) sfx('step');
    f.R.update(dt, moving);
    // continuous skills
    if (f.laserT > 0) {
      f.laserT -= dt; const tg = nearestEnemy(f, 20); if (tg && !f.remote) faceTo(f, tg.pos);
      const from = f.R.laserMuzzle ? f.R.laserMuzzle.getWorldPosition(new V3()) : chestPos(f);
      const dir = new V3(Math.sin(f.heading), 0, Math.cos(f.heading)); const to = from.clone().addScaledVector(dir, 16); to.y = 0.8;
      beam(from, to, fxColor(f), 0.18 + Math.random() * 0.05, 0.06); f.laserTick = (f.laserTick || 0) - dt;
      if (f.laserTick <= 0) { f.laserTick = 0.1; burst(to, { n: 2, color: fxColor(f), speed: 4, size: 0.3, life: 0.2 });
        if (!f.laserVisual) for (const e of enemiesOf(f)) { const ep = e.pos.clone().setY(from.y); const proj = ep.clone().sub(from).dot(dir); if (proj < 0 || proj > 16) continue; const perp = from.clone().addScaledVector(dir, proj).distanceTo(ep); if (perp < e.radius + 0.5) damage(f, e, 0.45, { noKnock: true, noCrit: true }); } }
    }
    if (f.cycloneT > 0) {
      f.cycloneT -= dt; f.cycTick -= dt; if (f.cycloneT <= 0) f.chaseSpin = false;
      if (f.cycTick <= 0) { f.cycTick = 0.15; ring(f.pos, 2.6 * Math.sqrt(f.R.scale), '#dfe8f0', 0.2); if (!f.cycVisual) for (const e of enemiesOf(f)) if (e.pos.distanceTo(f.pos) < 2.6 * Math.sqrt(f.R.scale) + e.radius) damage(f, e, f.boss ? 0.6 : 0.5, { knock: 2, noCrit: true }); }
    }
    if (f.droneT > 0 && f.R.drone) {
      f.droneT -= dt; f.droneCd -= dt; const tg = nearestEnemy(f, 16);
      if (tg && f.droneCd <= 0) { f.droneCd = 0.35; const from = f.R.drone.getWorldPosition(new V3()); shoot(f, from, chestPos(tg).sub(from).normalize(), { id: 'blaster', mult: 0.4, speed: 34, range: 18 }, f.remote); sfx('shoot'); }
    }
    if (f.bossLaser) {
      const L = f.bossLaser; L.t += dt; const k = Math.min(1, L.t / L.dur); const a = L.a0 + (L.a1 - L.a0) * k; f.heading = a; f.R.root.rotation.y = a;
      const from = chestPos(f).add(new V3(0, 0.3, 0)); const dir = new V3(Math.sin(a), 0, Math.cos(a)); const to = from.clone().addScaledVector(dir, 20); to.y = 0.5;
      beam(from, to, '#ff3a2a', 0.45, 0.06); burst(to, { n: 2, color: '#ff6a2a', speed: 5, size: 0.4, life: 0.3 });
      L.tick = (L.tick || 0) - dt;
      if (L.tick <= 0 && !L.visual) { L.tick = 0.12; for (const e of enemiesOf(f)) { const ep = e.pos.clone().setY(from.y); const pr = ep.clone().sub(from).dot(dir); if (pr < 0 || pr > 20) continue; if (from.clone().addScaledVector(dir, pr).distanceTo(ep) < e.radius + 0.6) damage(f, e, 0.5, { noKnock: true }); } }
      if (L.t >= L.dur) f.bossLaser = null;
    }
  }
  updateProjs(dt); updateTels(dt); updateTurrets(dt);
}

// player input -> fighter
export function playerInput(f, ctl, mv, camYaw = 0) {
  if (!f.alive) return;
  f.moveDir = f.moveDir || new V3();
  const c = Math.cos(camYaw), s = Math.sin(camYaw);
  f.moveDir.set(mv.x * c + mv.y * s, 0, -mv.x * s + mv.y * c);
  if (f.stunT > 0) return;
  const tgt = nearestEnemy(f, 7);
  if ((ctl.consume('atk') || ctl.held.atk) && doAttack(f)) { }
  else if (tgt && (f.R.act.L || f.R.act.R || f.R.aimT.R > 0 || f.R.aimT.L > 0)) faceTo(f, tgt.pos);
  if (ctl.consume('dodge')) dodge(f);
  if (ctl.consume('def') && f.skills.def) useDefense(f);
  if (ctl.consume('ult') && f.skills.ult) useUlt(f);
  if (ctl.consume('p0') && f.skills.parts > 0) usePart(f, 0);
  if (ctl.consume('p1') && f.skills.parts > 1) usePart(f, 1);
}
