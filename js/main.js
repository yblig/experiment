import * as THREE from './three.module.min.js';
import { jingle, rainAmb, floatText, C, render, initCore, setQuality, clearWorld, sunFollow, Controls, bindJoystick, bindButtons, bindKeys, readMove, audioInit, sfx, setVolume, setMusic, musicMode, updateFx, setFxLayer, updateFloaters, clearFloaters, project, explosion, burst, ring } from './core.js';
import { loadAll } from './assets.js';
import { Robot } from './robot.js';
import { buildArena, buildFreeRoam, buildGarage, worldTick } from './world.js';
import { useDefense, B, addBarrel, hazard, dodge, dodgeFx, kill, rocket, telCircle, telRect, resetBattle, makeFighter, updateBattle, playerInput, heal, applyDamage, performAttack, defenseFx, ultPerform, partPerform, nearestEnemy, removeFighter, hitsObstacle } from './battle.js';
import * as D from './data.js';
import { playCut, cutTick, abortCut, orbit, dolly, cineOn } from './cine.js';

const $ = s => document.querySelector(s); const $$ = s => [...document.querySelectorAll(s)];
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmt = n => Math.round(n).toLocaleString('id-ID');
const rnd = (a, b) => a + Math.random() * (b - a); const pick = a => a[(Math.random() * a.length) | 0];
const today = () => new Date().toISOString().slice(0, 10);

// ================= SAVE =================
const KEY = 'ironclash_save_v1';
const DEF = () => ({
  name: 'PILOT', coins: 600, gems: 20, xp: 0, plv: 1, level: 1, stars: {}, premium: false,
  owned: { head: ['visor'], body: ['standard'], arms: ['standard'], legs: ['biped'], weapon: ['fist', 'blaster'], part: [], skin: ['std'], def: ['barrier'], ult: ['nova'], acc: [], robot: [] },
  cfg: { head: 'visor', body: 'standard', arms: 'standard', legs: 'biped', wl: 'fist', wr: 'blaster', parts: [], acc: [], skin: 'std', c1: '#e8eaed', c2: '#3b4148', c3: '#18b6c9', def: 'barrier', ult: 'nova' },
  upg: { hp: 0, atk: 0, def: 0, spd: 0, en: 0, crit: 0 }, items: { repair: 2, cell: 1, power: 0, xp: 0, magnet: 0, revive: 0, crate: 1 },
  stats: { wins: 0, kills: 0, ults: 0, chests: 0, dmg: 0, pvpWins: 0, bestCombo: 0, flawless: 0, dodges: 0, barrels: 0, pickups: 0, coopWins: 0, bounties: 0, rushDone: 0, photos: 0 }, ach: {}, best: {}, loadouts: [null, null, null], title: '', robotName: '',
  daily: { last: '', streak: 0 }, spinDay: '', missions: { day: '', prog: {}, claimed: {} },
  settings: { q: 'med', vol: 0.7, music: true, shake: true, dmg: true, diff: 'normal', joy: 'm', lefty: false, fps30: false },
});
let S;
function load() {
  try { const r = localStorage.getItem(KEY); S = r ? deepMerge(DEF(), JSON.parse(r)) : DEF(); } catch (e) { S = DEF(); }
}
function deepMerge(a, b) { for (const k in b) { if (b[k] && typeof b[k] === 'object' && !Array.isArray(b[k]) && a[k] && typeof a[k] === 'object') deepMerge(a[k], b[k]); else a[k] = b[k]; } return a; }
function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { } refreshTop(); }
function track(key, n = 1) {
  if (key in S.stats) S.stats[key] += n;
  if (S.missions.day === today()) S.missions.prog[key] = (S.missions.prog[key] || 0) + n;
  checkAch();
}
function checkAch() {
  for (const a of D.ACHIEVEMENTS) if (!S.ach[a.id] && a.test(S)) { S.ach[a.id] = 1; S.gems += a.gems; toast(`Pencapaian: ${a.name} (+${a.gems} gem)`); sfx('level'); }
}
const owns = (cat, id) => S.owned[cat]?.includes(id);
function grantXp(x) {
  S.xp += x; let up = false;
  while (S.xp >= xpNeed()) { S.xp -= xpNeed(); S.plv++; up = true; S.gems += 5; }
  if (up) { toast(`Pilot naik ke level ${S.plv}! (+5 gem)`); sfx('level'); }
}
const xpNeed = () => 100 + S.plv * 60;

// ================= STATS =================
function playerStats(cfg = S.cfg, upg = S.upg, plv = S.plv) {
  const st = { hp: 420, atk: 22, def: 6, spd: 5.2, crit: 0.05, en: 0 };
  for (const [list, id] of [[D.HEADS, cfg.head], [D.BODIES, cfg.body], [D.ARMS, cfg.arms], [D.LEGS, cfg.legs], [D.SKINS, cfg.skin]]) {
    const p = list.find(x => x.id === id); if (p) for (const k in p.st) st[k] = (st[k] || 0) + p.st[k];
  }
  for (const u of D.UPGRADES) { if (u.id === 'en') continue; st[u.id] += u.per * (upg[u.id] || 0); }
  const m = 1 + 0.03 * (plv - 1);
  return { hp: Math.round(st.hp * m), atk: st.atk * m, def: st.def, spd: st.spd, crit: st.crit, enGain: 1 + (st.en || 0) / 100 + D.UPGRADES[4].per * (upg.en || 0) };
}
function enemyStats(n, mult = 1) {
  return { hp: Math.round((140 + 28 * n) * mult), atk: (8 + 1.3 * n) * Math.sqrt(mult), def: 2 + 0.45 * n, spd: 4 + Math.min(1.6, n * 0.035), crit: 0.04, enGain: 0.8 };
}
const aiSlow = n => 2.0 - Math.min(0.6, n * 0.012);
function skillsUnlocked() { return { def: S.level >= 2, ult: S.level >= 3, parts: S.level >= 6 ? 2 : S.level >= 4 ? 1 : 0 }; }
function randomCfg(n, seed = Math.random()) {
  const tier = Math.min(4, Math.floor(n / 10)); const np = l => l.filter(x => !x.premium);
  const heads = np(D.HEADS).slice(0, 3 + tier * 2).map(h => h.id), bodies = np(D.BODIES).slice(0, 2 + tier * 2).map(b => b.id), legs = D.LEGS.slice(0, 2 + tier).map(l => l.id);
  const acc = []; if (Math.random() < 0.25 + tier * 0.12) acc.push(pick(np(D.ACCS)).id); if (tier >= 2 && Math.random() < 0.4) { const a = pick(np(D.ACCS)).id; if (!acc.includes(a)) acc.push(a); }
  const weps = D.WEAPONS.filter(w => w.price <= 400 + n * 50).map(w => w.id);
  const parts = []; if (n >= 8 && Math.random() < 0.6) parts.push(pick(D.PARTS).id); if (n >= 25 && Math.random() < 0.6) { const p = pick(D.PARTS).id; if (!parts.includes(p)) parts.push(p); }
  const skins = ['rust', 'std', 'shutter', 'blue', 'plate2'];
  const pal = [['#7a7f86', '#2a2d31', '#ff3b30'], ['#a7432a', '#2a2d31', '#ffb000'], ['#55606a', '#1c1f23', '#ff6a13'], ['#4d5a3a', '#26292d', '#ff3b30'], ['#30343a', '#a7432a', '#ff5a1a'], ['#8a7f6a', '#3b4148', '#c03fd1']];
  const p = pick(pal);
  return { head: pick(heads), body: pick(bodies), arms: pick(D.ARMS.slice(0, 1 + Math.min(3, tier)).map(a => a.id)), legs: pick(legs), wl: pick(weps), wr: pick(weps), parts, acc, skin: pick(skins.slice(0, 1 + tier)), c1: p[0], c2: p[1], c3: p[2], def: pick(D.DEFENSES.slice(0, 1 + tier)).id, ult: pick(D.ULTS).id };
}

// ================= UI HELPERS =================
let curScreen = 'load';
function show(id) {
  if (curScreen !== id && id !== 'hud') sfx('ui');
  $$('.screen').forEach(s => s.classList.toggle('on', s.id === id)); curScreen = id;
  $('#hud2').style.display = 'none';
  if (id !== 'garage' && G.try) clearTry(false);
  if (id !== 'hud' && id !== 'load') enterGarageScene();

  if (id === 'menu') { renderMenu(); musicMode('menu'); }
  if (id === 'garage') renderGarage();
  if (id === 'levels') renderLevels();
  if (id === 'shop') renderShop();
  if (id === 'premium') renderPremium();
  if (id === 'mp') renderMp();
}
function toast(t) { const d = document.createElement('div'); d.className = 'toast'; d.textContent = t; $('#toast').appendChild(d); setTimeout(() => d.remove(), 2600); }
function modal(html, onBind) { $('#modalBody').innerHTML = html; $('#modal').classList.add('on'); onBind && onBind($('#modalBody')); }
function closeModal() { $('#modal').classList.remove('on'); }
$('#modal').addEventListener('pointerdown', e => { if (e.target.id === 'modal' && !$('#modal').dataset.lock) closeModal(); });
function announce(t, col) { const a = $('#announce'); a.textContent = t; a.style.color = col || '#fff'; a.classList.remove('show'); void a.offsetWidth; a.classList.add('show'); }
function refreshTop() {
  if (!S) return;
  $('#mCoins').textContent = fmt(S.coins); $('#mGems').textContent = fmt(S.gems); $('#mLvl').textContent = S.plv;
  $('#mName').innerHTML = esc(S.name) + (S.premium ? ' <span class="prem-badge">PASS</span>' : '') + (S.title ? `<div style="font-size:10px;color:var(--acc2)">${esc(S.title)}</div>` : ''); $('#mXp').style.width = (S.xp / xpNeed() * 100) + '%';
  $$('.cCoins').forEach(e => e.textContent = fmt(S.coins)); $$('.cGems').forEach(e => e.textContent = fmt(S.gems));
  $('#mCamp').textContent = S.level > 50 ? 'Tamat! Main lagi buat 3 bintang' : `Level ${S.level} / 50 · Boss tiap 10 level`;
  $('#bDaily').style.display = S.daily.last !== today() ? '' : 'none';
  $('#bSpin').style.display = S.spinDay !== today() ? '' : 'none';
  ensureMissions(); $('#bMis').style.display = D.MISSIONS.some(m => (S.missions.prog[m.key] || 0) >= m.goal && !S.missions.claimed[m.id]) ? '' : 'none';
}
document.addEventListener('click', e => {
  const g = e.target.closest('[data-go]'); if (g) { sfx('click'); show(g.dataset.go); return; }
  const a = e.target.closest('[data-act]'); if (a) { sfx('click'); ACTIONS[a.dataset.act]?.(a); }
});
document.addEventListener('pointerdown', () => audioInit(), { once: false, passive: true });

// ================= GARAGE SCENE =================
const G = { netSeq: 0, fails: {}, orbs: [], orbMarks: [], camYaw: 0, zoom: 1, mode: 'menu', preview: null, turn: null, yaw: 0.5, drag: null, player: null, ctl: new Controls(), ctl2: new Controls(), camPos: new THREE.Vector3(0, 10, 10), camLook: new THREE.Vector3(), level: null, boosts: {}, ebars: new Map(), focus: null };
function enterGarageScene() {
  if (G.mode === 'garage') { return; }
  endBattleScene(); clearWorld(); const g = buildGarage(); G.turn = g.turn; G.mode = 'garage'; G.preview = null; rebuildPreview();
}
function rebuildPreview() {
  if (G.preview) { G.turn.remove(G.preview.root); G.preview.dispose(); }
  G.preview = new Robot(G.previewCfg || S.cfg); G.preview.root.position.y = 0.24; G.turn.add(G.preview.root);
}
const cv = $('#c');
cv.addEventListener('pointerdown', e => { if (G.photo) { G.drag = { x: e.clientX, y: e.clientY, y0: G.photo.yaw, p0: G.photo.pitch, photo: 1 }; cv.setPointerCapture(e.pointerId); return; } if (G.mode === 'garage' || G.mode === 'roam') { G.drag = { x: e.clientX, y0: G.mode === 'roam' ? G.camYaw : G.yaw }; cv.setPointerCapture(e.pointerId); } });
cv.addEventListener('pointermove', e => { if (!G.drag) return; if (G.drag.photo && G.photo) { G.photo.yaw = G.drag.y0 - (e.clientX - G.drag.x) * 0.01; G.photo.pitch = Math.max(-0.1, Math.min(1.3, G.drag.p0 + (e.clientY - G.drag.y) * 0.006)); return; } const v = G.drag.y0 + (e.clientX - G.drag.x) * (G.mode === 'roam' ? -0.008 : 0.01); if (G.mode === 'roam') G.camYaw = v; else G.yaw = v; });
cv.addEventListener('wheel', e => { if (G.photo) { G.photo.dist = Math.max(3, Math.min(16, G.photo.dist + e.deltaY * 0.01)); return; } if (G.mode === 'roam') G.zoom = Math.max(0.6, Math.min(1.6, G.zoom + e.deltaY * 0.001)); }, { passive: true });
window.addEventListener('keydown', e => { if (G.mode !== 'roam' || e.target.tagName === 'INPUT') return; if (e.code === 'KeyQ') G.camKey = -1; if (e.code === 'KeyE') G.camKey = 1; if (e.code === 'KeyZ') G.zoom = Math.max(0.6, G.zoom - 0.1); if (e.code === 'KeyX') G.zoom = Math.min(1.6, G.zoom + 0.1); });
window.addEventListener('keyup', e => { if (e.code === 'KeyQ' || e.code === 'KeyE') G.camKey = 0; });
cv.addEventListener('pointerup', () => G.drag = null);

// ================= MENU =================
function renderMenu() { refreshTop(); }
const ACTIONS_EXTRA = {};
const ACTIONS = {
  settings: openSettings, daily: openDaily, spin: openSpin, missions: openMissions, ach: openAch, inv: openInv,
  roam: () => startRoam(), pause: openPause, extra: () => openExtra(),
  auto: () => toggleAuto(), emote: () => doEmote(G.player, true), tp: () => teleport(), profile: () => openProfile(), codex: () => openCodex(), lock: () => ACTIONS_EXTRA.lock(),
};

// ================= LEVELS =================
function renderLevels() {
  const tot = Object.values(S.stars).reduce((a, b) => a + b, 0); $('#lvStars').textContent = tot + ' / 150';
  let h = '';
  for (let c = 0; c < 5; c++) {
    const th = D.THEMES[D.themeFor(c * 10 + 1)];
    h += `<div class="chapter">Bab ${c + 1} · ${esc(th.name)}</div><div class="lvgrid">`;
    for (let i = 1; i <= 10; i++) {
      const n = c * 10 + i, st = S.stars[n] || 0, lock = n > S.level, cur = n === Math.min(50, S.level);
      const stars = '★'.repeat(st) + '<span style="opacity:.25">' + '★'.repeat(3 - st) + '</span>';
      if (D.BOSSES[n]) h += `<button class="lv boss ${lock ? 'lock' : ''} ${cur ? 'cur' : ''}" data-lv="${n}"><span>BOSS ${n}</span><span style="font-size:14px">${esc(D.BOSSES[n].name)}</span><span class="st">${stars}</span></button>`;
      else h += `<button class="lv ${lock ? 'lock' : ''} ${cur ? 'cur' : ''}" data-lv="${n}">${D.MINIBOSS[n] ? '<span class="el">ELITE</span>' : ''}${n}<span class="st">${lock ? '' : stars}</span></button>`;
    }
    h += '</div>';
  }
  $('#lvList').innerHTML = h;
  $$('#lvList [data-lv]').forEach(b => b.onclick = () => { const n = +b.dataset.lv; if (n > S.level) { toast('Menangin level sebelumnya dulu'); return; } sfx('click'); preBattle(n); });
  setTimeout(() => { const c = $('#lvList .cur'); c && c.scrollIntoView({ block: 'center' }); }, 30);
}
function preBattle(n) {
  const L = D.levelDef(n); const th = D.THEMES[L.theme];
  const boostIds = ['power', 'xp', 'magnet', 'revive'];
  G.boosts = {};
  const sk = skillsUnlocked();
  modal(`<h3>${L.boss ? 'BOSS · ' + esc(L.boss.name) : 'Level ' + n}</h3><div class="muted">${esc(th.name)} · ${L.boss ? 'Boss fight!' : L.count + ' robot musuh'} · Lv musuh ${n}</div>
  <div class="tape" style="margin:10px 0"></div>
  <div class="muted">Hadiah: ${fmt(rewardCoins(n))} koin, ${fmt(50 + n * 14)} XP${S.stars[n] ? '' : `, ${L.boss ? 25 : 5} gem pertama kali`}</div>
  <div class="muted" style="margin-top:6px">Skill kebuka: Attack${sk.def ? ', Defense' : ''}${sk.ult ? ', Ultimate' : ''}${sk.parts ? ', ' + sk.parts + ' slot part' : ''}</div>
  <div style="margin-top:10px" class="muted">Boost (sekali pakai):</div>
  <div class="list" id="boostList">${boostIds.map(id => `<label class="li"><input type="checkbox" data-b="${id}" ${S.items[id] ? '' : 'disabled'}><span class="grow">${esc(D.ITEMS[id].name)}<small>${esc(D.ITEMS[id].desc)}</small></span><b>x${S.items[id] || 0}</b></label>`).join('')}</div>
  <div class="row" style="margin-top:12px"><button class="btn grow" id="pbX">Batal</button><button class="btn pri grow" id="pbGo">Gas!</button></div>`, el => {
    el.querySelector('#pbX').onclick = closeModal;
    el.querySelector('#pbGo').onclick = () => { el.querySelectorAll('[data-b]').forEach(c => { if (c.checked) G.boosts[c.dataset.b] = true; }); closeModal(); startLevel(n); };
  });
}
const rewardCoins = n => Math.round((80 + n * 18 + (D.BOSSES[n] ? 300 + n * 15 : 0)) * (S.premium ? 2 : 1));

// ================= BATTLE (common) =================
function endBattleScene() {
  resetBattle(null); clearFloaters(); for (const [, el] of G.ebars) el.remove(); G.ebars.clear();
  abortCut(); rainAmb(false); if (G.tut) tutHide(); $('#tpBtn').style.display = 'none'; G.photo = null; document.body.classList.remove('photo'); $('#photoExit').style.display = 'none'; B.netHost = false; G.ally = null; G.puppets = new Map(); B.hooks = {}; G.player = null; G.p2 = null; G.lock = null; G.orbs = []; $('#hurt').style.opacity = 0; reticle = null; G.camYaw = 0; C.camera.clearViewOffset(); $('#minimap').style.display = 'none';
  if (G.mp && G.mode === 'online') { }
}
function spawnPlayer(pos, heading, skills) {
  const st = playerStats();
  if (G.boosts.power) st.power = 1.3; if (G.boosts.revive) st.revive = true;
  const f = makeFighter({ cfg: S.cfg, team: 1, stats: st, name: S.robotName ? S.robotName : S.name, isPlayer: true, pos, heading, skills: skills || skillsUnlocked() });
  G.player = f; G.bs = { dealt: 0, taken: 0, kills: 0, maxCombo: 0, dodges: 0, t0: performance.now() }; G.lastCombo = 0; G.auto = false; return f;
}
function spawnEnemy(n, pos, o = {}) {
  const cfg = o.cfg || randomCfg(n); const boss = o.boss;
  const st = enemyStats(n, boss ? boss.hp * 0.62 : (o.elite ? 3 : 1)); if (boss) st.atk = enemyStats(n, 1).atk * boss.atk * 1.35;
  if ((boss || o.elite) && G.player) { // adaptive: strong robots get a tougher boss, weak ones don't get crushed
    const k = Math.min(1, n / 50), Ea = 1 + 1.7 * Math.pow(k, 1.1), Eh = 1 + 1.5 * k;
    const hm = Math.max(0.85, Math.min(2.0, Math.sqrt((G.player.atk / 22) / Ea))), am = Math.max(0.9, Math.min(1.9, Math.pow((G.player.maxHp / 420) / Eh, 0.55)));
    st.hp = Math.round(st.hp * (boss ? hm : Math.pow(hm, 0.7)) * (G.mp && G.mp.coop ? 1.6 : 1)); st.atk *= boss ? am : Math.pow(am, 0.7);
  }
  const f = makeFighter({ cfg, team: 2, stats: st, name: boss ? boss.name : (o.elite ? 'ELITE ' : '') + D.enemyName((Math.random() * 999) | 0), level: n, pos, heading: o.heading ?? Math.PI, ai: { slow: aiSlow(n) * (boss ? 0.85 : 1) }, boss, scale: boss ? boss.scale : o.elite ? 1.3 : 1, skills: { def: n >= 5, ult: n >= 12, parts: 2 }, zone: o.zone });
  f.xpVal = o.xp ?? 10 + n * 2; f.coinVal = o.coins ?? 15 + n * 3;
  if (B.netHost) { f.netId = ++G.netSeq; f.bossKey = boss ? +(Object.entries(D.BOSSES).find(([, v]) => v.name === boss.name)?.[0] || 10) : 0; }
  return f;
}
function setupHud(kind) {
  show('hud'); const sk = G.player.skills;
  $('#hName').textContent = G.player.name;
  $('#ctl1 .sk.def').classList.toggle('hide', !sk.def);
  $('#ctl1 .sk.ult').classList.toggle('hide', !sk.ult);
  $('#hud').classList.toggle('local', kind === 'local');
  setPartButtons($('#ctl1'), G.player);
  $('#itemBtns').style.display = kind === 'online' || kind === 'local' ? 'none' : '';
  $('#bossbar').style.display = 'none'; $('#combo').style.display = 'none'; $('#lockBtn').style.display = kind === 'campaign' || kind === 'online' ? '' : 'none';
  $('#autoBtn').classList.remove('on'); $('#chatRow').style.display = kind === 'online' || (G.mp && G.mp.coop) ? 'flex' : 'none';
  updItemCounts();
}
function setPartButtons(root, f) {
  for (let i = 0; i < 2; i++) {
    const b = root.querySelector('.sk.p' + i); const p = f.parts[i];
    b.classList.toggle('hide', !p || f.skills.parts <= i);
    if (p) b.querySelector('use').setAttribute('href', '#i-' + ({ rocket: 'rocket', laser: 'laser', jetpack: 'jet', drone: 'drone', repair: 'repair', emp: 'emp', wings: 'wing', cannon: 'cannon', turret: 'turret' })[p.id]);
  }
}
function updItemCounts() { $('#cntRepair').textContent = S.items.repair; $('#cntCell').textContent = S.items.cell; }
function hudSkills(root, f) {
  const set = (cls, cd, max) => { const b = root.querySelector('.sk.' + cls); if (!b) return; b.querySelector('.cdv').style.setProperty('--p', (cd > 0 ? cd / max * 100 : 0) + '%'); const t = b.querySelector('.cdt'); if (t) t.textContent = cd > 0.05 ? Math.ceil(cd) : ''; };
  set('def', f.cd.def, f.defSkill.cd); set('dodge', f.cd.dodge, 2.2); f.parts.forEach((p, i) => set('p' + i, f.cd['p' + i], p.cd));
  const ab = root.querySelector('.sk.atk .cdv'); ab.style.setProperty('--p', '0%');
  const u = root.querySelector('.sk.ult'); u.classList.toggle('ready', f.en >= 100); u.querySelector('.enring').style.setProperty('--e', f.en + '%');
}
function setBar(fillSel, backSel, k) { const a = $(fillSel); if (a) a.style.transform = `scaleX(${Math.max(0, k)})`; if (backSel) { const b = $(backSel); if (b) b.style.transform = `scaleX(${Math.max(0, k)})`; } }
function updateEbars() {
  const live = new Set();
  for (const f of B.fighters) {
    if (f === G.player || f === G.p2 || f.boss && G.mode === 'campaign') continue;
    if (!f.alive) continue;
    const p = project(f.pos.clone().setY(f.R.height + 0.35)); if (!p.vis || p.x < -50 || p.x > innerWidth + 50) continue;
    let el = G.ebars.get(f); if (!el) { el = document.createElement('div'); el.className = 'ebar' + (f.team === 1 ? ' ally' : ''); el.innerHTML = `<div class="n"></div><div class="meter"><i class="hp"></i></div>`; el.querySelector('.n').textContent = `${f.name} · ${f.level}`; $('#ebars').appendChild(el); G.ebars.set(f, el); }
    el.style.transform = `translate(${p.x}px,${p.y}px) translate(-50%,-100%)`; el.querySelector('.hp').style.transform = `scaleX(${Math.max(0, f.hp / f.maxHp)})`; live.add(f);
  }
  for (const [f, el] of G.ebars) if (!live.has(f)) { el.remove(); G.ebars.delete(f); }
}
function commonHooks() {
  B.diff = { easy: 0.6, normal: 1, hard: 1.45 }[S.settings.diff] || 1;
  B.hooks.dealt = (d, combo) => { track('dmg', d); if (combo > S.stats.bestCombo) S.stats.bestCombo = combo; if (G.bs) { G.bs.dealt += d; G.bs.maxCombo = Math.max(G.bs.maxCombo, combo); } };
  B.hooks.dodged = () => { if (G.bs) G.bs.dodges++; track('dodges'); };
  B.hooks.barrel = () => track('barrels');
  B.hooks.drop = (t, src) => { feed(t, src); if (t.boss && t.team === 2 && G.mode !== 'campaign') { jingle(); sfx('cheer'); } if (t.team === 2 && G.bs && src === G.player) G.bs.kills++; if (t.team === 2 && !t.boss && G.mode !== 'online' && G.mode !== 'local' && Math.random() < 0.22) dropPickup(t.pos.clone()); };
  B.hooks.ult = () => { track('ults'); $('#flash').animate([{ opacity: 0.6 }, { opacity: 0 }], { duration: 400 }); };
  B.hooks.playerHurt = (d) => { if (!G.player) return; G.hurtT = 0.15; if (G.bs) G.bs.taken += d; $('#hurt').style.opacity = Math.min(0.85, 0.3 + d / G.player.maxHp * 4).toFixed(2); };
  B.hooks.revived = () => { S.items.revive = Math.max(0, S.items.revive - 0); };
}
function useItemKeys() {
  if (G.ctl.consume('item')) { if (S.items.repair > 0 && G.player.alive && G.player.hp < G.player.maxHp) { S.items.repair--; heal(G.player, G.player.maxHp * 0.4); sfx('heal'); ring(G.player.pos, 3, '#1fa36b', 0.5); updItemCounts(); } else toast(S.items.repair ? 'HP masih penuh' : 'Repair Kit habis, beli di toko'); }
  if (G.ctl.consume('cell')) { if (S.items.cell > 0 && G.player.alive && G.player.en < 100) { S.items.cell--; G.player.en = 100; sfx('shield'); updItemCounts(); } else toast(S.items.cell ? 'Energy udah penuh' : 'Energy Cell habis'); }
}
let reticle = null;
function makeReticle() {
  const g = new THREE.Group();
  const mat = new THREE.MeshBasicMaterial({ color: '#ff3b30', transparent: true, opacity: 0.85, depthWrite: false, side: THREE.DoubleSide });
  const r = new THREE.Mesh(new THREE.RingGeometry(1.05, 1.2, 40), mat); r.rotation.x = -Math.PI / 2; g.add(r);
  for (let i = 0; i < 4; i++) { const t = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 0.5), mat); t.rotation.x = -Math.PI / 2; t.rotation.z = i * Math.PI / 2; t.position.set(Math.sin(i * Math.PI / 2) * 1.45, 0, Math.cos(i * Math.PI / 2) * 1.45); t.rotation.order = 'YXZ'; t.rotation.y = i * Math.PI / 2; g.add(t); }
  g.position.y = 0.07; C.world.add(g); reticle = g;
}
const lockModes = () => ['campaign', 'online', 'survival', 'rush', 'tutorial'].includes(G.mode);
function pickLock(next) {
  const p = G.player; if (!p) return null;
  const foes = B.fighters.filter(f => f.alive && f.team !== p.team).sort((a, b) => a.pos.distanceTo(p.pos) - b.pos.distanceTo(p.pos));
  if (!foes.length) return null;
  if (next && G.lock) { const i = foes.indexOf(G.lock); return foes[(i + 1) % foes.length]; }
  return foes.find(f => f.boss) || foes[0];
}
function updateLock(dt) {
  const p = G.player; if (!lockModes() || !p) { if (reticle) reticle.visible = false; return; }
  if (!G.lock || !G.lock.alive) G.lock = pickLock(false);
  p.lockTarget = G.lock;
  if (!reticle || !reticle.parent) makeReticle();
  reticle.visible = !!G.lock;
  if (G.lock) {
    const t = G.lock; reticle.position.x = t.pos.x; reticle.position.z = t.pos.z; reticle.scale.setScalar(Math.max(1, t.R.scale) * (1 + Math.sin(performance.now() / 150) * 0.05)); reticle.rotation.y += dt * 1.5;
    const want = Math.atan2(p.pos.x - t.pos.x, p.pos.z - t.pos.z);
    if (p.pos.distanceTo(t.pos) > 1.2) { let d = want - G.camYaw; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; G.camYaw += d * Math.min(1, dt * 3.5); }
  }
  $('#lockBtn').style.display = '';
}
ACTIONS_EXTRA.lock = () => { G.lock = pickLock(true); sfx('click'); };
function camFollow(dt, focus, extra = 0, yaw = 0) {
  const port = innerWidth < innerHeight; const fov = port ? 60 : 45; if (C.camera.fov !== fov) { C.camera.fov = fov; C.camera.updateProjectionMatrix(); }
  const h = (port ? 15 : 10.5) + extra, d = (port ? 11 : 10) + extra * 0.8;
  const z = G.mode === 'roam' ? G.zoom : 1;
  const td = G.mode === 'roam'; const hh = td ? 27 : h, dd = td ? 4.5 : d;
  const want = new THREE.Vector3(focus.x + Math.sin(yaw) * dd * z, hh * z, focus.z + Math.cos(yaw) * dd * z);
  G.camPos.lerp(want, Math.min(1, dt * 5)); G.camLook.lerp(new THREE.Vector3(focus.x, 0.8, focus.z), Math.min(1, dt * 6));
  C.camera.position.copy(G.camPos);
  if (C.shake > 0 && S.settings.shake) { C.camera.position.x += (Math.random() - 0.5) * C.shake; C.camera.position.y += (Math.random() - 0.5) * C.shake; }
  C.shake = Math.max(0, C.shake - dt * 2.5);
  C.camera.lookAt(G.camLook); sunFollow(focus);
}

// ================= CAMPAIGN =================
function startLevel(n, net = null) {
  G.mode = 'campaign'; endBattleScene(); clearWorld();
  const L = D.levelDef(n); G.level = L; G.lvT = 0; G.ended = false; G.introT = 0; G.lavaT = 6;
  const A = buildArena(L.theme); resetBattle({ r: A.radius }, []); commonHooks(); B.netHost = net === 'host'; if (!net) setupBarrels(A);
  const p = spawnPlayer(new THREE.Vector3(net ? (net === 'host' ? -2.5 : 2.5) : 0, 0, 7), Math.PI);
  if (net === 'guest') { musicMode(L.boss ? 'boss' : 'battle'); playCut([{ t0: 0, t1: 1.9, cam: orbit(p.pos, 6, 2.6, -2.3, 0.15, 1.2), cap: [(L.boss ? 'BOSS ' : 'LEVEL ') + n, 'Co-op bareng temen'] }], [], () => announce('FIGHT!')); }
  else if (L.boss) {
    const b = spawnEnemy(n, new THREE.Vector3(0, 0, -6), { boss: L.boss, cfg: L.boss.cfg, heading: 0, xp: 300 + n * 10, coins: 0 });
    G.focus = b; musicMode('boss');
    const sc = b.R.scale;
    playCut([
      { t0: 0, t1: 2.8, cam: orbit(b.pos, 6.5 * sc, 1.3 * sc, 0.75, -0.45, 1.6 * sc), cap: [L.boss.name, 'BOSS LEVEL ' + n] },
      { t0: 2.8, t1: 3.8, cam: dolly(new THREE.Vector3(b.pos.x, 3 * sc, b.pos.z + 7 * sc), new THREE.Vector3(0, 15, 18), b.pos.clone().setY(1.5 * sc), new THREE.Vector3(0, 0.8, 7)) },
    ], [{ t: 0.4, fn: () => { b.R.pose = 'victory'; sfx('alarm'); C.shake = 0.4; } }, { t: 2.6, fn: () => { b.R.pose = null; }, must: true }], () => announce('FIGHT!'));
    B.hooks.summon = (boss, k) => { for (let i = 0; i < k; i++) { const a = Math.random() * 6.28; const m = spawnEnemy(Math.max(1, n - (n >= 40 ? 15 : 5)), boss.pos.clone().add(new THREE.Vector3(Math.cos(a) * 3, 0, Math.sin(a) * 3))); explosion(m.pos.clone().setY(0.5), 0.8, '#ff6a20'); } };
    B.hooks.bossPhase = () => announce('ENRAGED!', '#ff5a3a');
  } else {
    if (L.mini) {
      const e = spawnEnemy(n, new THREE.Vector3(2, 0, -7), { heading: 0, elite: true, cfg: L.mini.cfg, xp: 80 + n * 6, coins: 0 }); e.name = 'ELITE ' + L.mini.name.toUpperCase(); G.focus = e;
      spawnEnemy(n, new THREE.Vector3(-3, 0, -5), { heading: 0 }); musicMode('boss');
      playCut([{ t0: 0, t1: 2.2, cam: orbit(e.pos, 5, 1.6, 0.6, -0.4, 1.6), cap: [e.name, 'Robot elit, hati hati'] }], [{ t: 0.3, fn: () => { e.R.pose = 'victory'; sfx('alarm'); } }, { t: 2, fn: () => { e.R.pose = null; }, must: true }], () => announce('FIGHT!'));
    } else {
      for (let i = 0; i < L.count; i++) spawnEnemy(n, new THREE.Vector3((i - (L.count - 1) / 2) * 3.5, 0, -6 - (i % 2)), { heading: 0 }); musicMode('battle');
      playCut([{ t0: 0, t1: 1.9, cam: orbit(p.pos, 6, 2.6, -2.3, 0.15, 1.2), cap: ['LEVEL ' + n, D.THEMES[L.theme].name] }], [], () => announce('FIGHT!'));
    }
  }
  B.hooks.kill = (t, src) => {
    if (t.team === 2) { track('kills'); }
    if (t === G.player && G.mp && G.mp.coop) { toast('Kamu hancur! Temen kamu masih tarung'); announce('HANCUR', '#ff5a3a'); return; }
    if (G.mp && G.mp.coop) { if (G.mp.coop.host && !G.ended && !B.fighters.some(f => f.team === 2 && f.alive)) { G.ended = true; G.mp.res = 'win'; victoryCut(t, L); } return; }
    if (t === G.player) { if (G.ended) return; G.ended = true; playCut([{ t0: 0, t1: 2.2, cam: orbit(t.pos, 5, 3.2, t.heading + 0.8, t.heading + 1.6, 0.6), cap: ['HANCUR...', 'Coba lagi, pake shield pas musuh ngayun'] }], [], () => endLevel(false)); return; }
    if (!B.fighters.some(f => f.team === 2 && f.alive) && !G.ended) { G.ended = true; victoryCut(t, L); }
  };
  setupHud('campaign'); $('#hLvl').textContent = L.boss ? 'BOSS ' + n : 'LEVEL ' + n; $('#hInfo').textContent = D.THEMES[L.theme].name;
  if (L.boss) { $('#bossbar').style.display = 'block'; $('#bossName').textContent = L.boss.name; }
  G.orbs = []; G.orbMarks = [0.75, 0.5, 0.25];
  if (L.boss && (G.fails[n] || 0) >= 2) { p.maxHp = Math.round(p.maxHp * 1.3); p.hp = p.maxHp; p.atk *= 1.2; setTimeout(() => toast('Bantuan aktif: HP +30%, ATK +20%'), 4000); }

  G.camPos.set(0, 20, 22);
  for (const k of ['power', 'xp', 'magnet', 'revive']) if (G.boosts[k]) { S.items[k] = Math.max(0, S.items[k] - 1); } save();
}
function victoryCut(t, L) {
  const p = G.player; p.invulnT = 99; const ph = p.heading; const n = L.n;
  if (t.boss) {
    const s2 = t.R.scale, bp = t.pos.clone(), bh = t.heading;
    playCut([
      { t0: 0, t1: 3.3, cam: orbit(bp, 7 * s2, 2.4 * s2, bh + 0.7, bh - 0.5, 1.3 * s2) },
      { t0: 3.3, t1: 4.6, cam: dolly(new THREE.Vector3(bp.x + Math.sin(bh) * 7 * s2, 3 * s2, bp.z + Math.cos(bh) * 7 * s2), new THREE.Vector3(bp.x + Math.sin(bh) * 9, 13, bp.z + Math.cos(bh) * 9), bp.clone().setY(1), bp.clone().setY(0)), cap: [t.name, 'DIHANCURKAN!'] },
      { t0: 4.6, t1: 7.4, cam: orbit(p.pos, 4.4, 1.9, ph + 1.1, ph - 0.25, 1.4), cap: ['BOSS DOWN!', n >= 50 ? 'Campaign tamat, kamu juara!' : 'Bab ' + (n / 10) + ' beres'] },
    ], [{ t: 4.6, fn: () => { p.R.pose = 'victory'; jingle(); sfx('cheer'); burst(p.pos.clone().setY(2), { n: 30, color: '#ffd45a', speed: 7, size: 0.4, life: 1.2, grav: 3 }); }, must: true }], () => endLevel(true));
  } else {
    const wp = t.pos.clone();
    playCut([
      { t0: 0, t1: 1.4, cam: orbit(wp, 5, 2.2, t.heading + 0.4, t.heading + 1.2, 0.7) },
      { t0: 1.4, t1: 3.6, cam: orbit(p.pos, 4.2, 1.8, ph + 0.9, ph - 0.25, 1.3), cap: ['MENANG!', 'Level ' + n + ' beres'] },
    ], [{ t: 1.4, fn: () => { p.R.pose = 'victory'; sfx('coin'); }, must: true }], () => endLevel(true));
  }
}
const PICKS = {
  orb: { name: 'REPAIR', col: '#3fd07a', fn: p => heal(p, p.maxHp * 0.25) },
  hp: { name: '+HP', col: '#3fd07a', fn: p => heal(p, p.maxHp * 0.2) },
  pow: { name: 'DAMAGE x1.5', col: '#ff6a13', fn: p => { p.powT = 10; } },
  spd: { name: 'SPEED UP', col: '#5ad1ff', fn: p => { p.spdT = 10; } },
  shd: { name: 'SHIELD', col: '#c9b8ff', fn: p => { p.shieldT = 4; p.shieldType = 'barrier'; p.bubble.material.emissive.set('#c9b8ff'); } },
  en: { name: '+ENERGY', col: '#ffc21a', fn: p => { p.en = Math.min(100, p.en + 40); } },
};
function dropPickup(pos) {
  const type = pick(['hp', 'pow', 'spd', 'shd', 'en']); const T = PICKS[type]; pos.y = 0;
  const g = new THREE.Group(); g.position.copy(pos);
  const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.3, 0), new THREE.MeshStandardMaterial({ color: '#000', emissive: T.col, emissiveIntensity: 3 })); core.position.y = 0.8; g.add(core);
  const rr = new THREE.Mesh(new THREE.RingGeometry(0.6, 0.72, 24), new THREE.MeshBasicMaterial({ color: T.col, transparent: true, opacity: 0.7, side: THREE.DoubleSide })); rr.rotation.x = -Math.PI / 2; rr.position.y = 0.06; g.add(rr);
  C.world.add(g); G.orbs.push({ g, core, type, t: 20 });
}
function feed(t, src) {
  const el = $('#feed'); if (!el || !t) return; const d = document.createElement('div');
  d.textContent = `${src ? src.name : 'Ledakan'} › ${t.name}`; el.appendChild(d); while (el.children.length > 4) el.firstChild.remove(); setTimeout(() => d.remove(), 4000);
}
function orbTick(dt) {
  const b = B.fighters.find(f => f.boss && f.alive); const p = G.player;
  if (b && G.orbMarks) while (G.orbMarks.length && b.hp / b.maxHp < G.orbMarks[0]) {
    G.orbMarks.shift(); const a = Math.random() * 6.28; const pos = p.pos.clone().add(new THREE.Vector3(Math.cos(a) * 5, 0, Math.sin(a) * 5)); if (pos.length() > 13) pos.setLength(13);
    const g = new THREE.Group(); g.position.copy(pos);
    const core = new THREE.Mesh(new THREE.IcosahedronGeometry(0.35, 1), new THREE.MeshStandardMaterial({ color: '#000', emissive: '#3fd07a', emissiveIntensity: 3 })); core.position.y = 0.9; g.add(core);
    const rr = new THREE.Mesh(new THREE.RingGeometry(0.8, 0.95, 32), new THREE.MeshBasicMaterial({ color: '#3fd07a', transparent: true, opacity: 0.7, side: THREE.DoubleSide })); rr.rotation.x = -Math.PI / 2; rr.position.y = 0.06; g.add(rr);
    C.world.add(g); G.orbs.push({ g, core, type: 'orb', t: 999 }); toast('Repair orb muncul! Ambil buat isi HP');
  }
  for (let i = G.orbs.length - 1; i >= 0; i--) {
    const o = G.orbs[i]; o.core.rotation.y += dt * 2; o.core.position.y = 0.9 + Math.sin(performance.now() / 250) * 0.15;
    o.t -= dt; if (o.t <= 0) { C.world.remove(o.g); G.orbs.splice(i, 1); continue; }
    if (p.alive && o.g.position.distanceTo(p.pos) < 1.6) {
      const T = PICKS[o.type] || PICKS.orb; T.fn(p); sfx(o.type === 'orb' || o.type === 'hp' ? 'heal' : 'shield'); ring(p.pos, 3, T.col, 0.5); floatText(p.pos.clone().setY(p.R.height + 0.5), T.name, 'heal'); track('pickups');
      C.world.remove(o.g); G.orbs.splice(i, 1);
    }
  }
}
function endLevel(win) {
  if (G.mode !== 'campaign') return; const n = G.level.n; const p = G.player;
  B.paused = true; let h;
  if (win) {
    const hpk = p.hp / p.maxHp; const stars = hpk > 0.7 ? 3 : hpk > 0.35 ? 2 : 1; const first = !S.stars[n];
    let coins = rewardCoins(n) * (first ? 1 : 0.5) * (G.boosts.magnet ? 2 : 1); let xp = (50 + n * 14) * (G.boosts.xp ? 2 : 1); let gems = first ? (G.level.boss ? 25 : 5) : 0;
    if (G.level.boss && first) { S.items.crate += 1; }
    S.coins += Math.round(coins); S.gems += gems; S.stars[n] = Math.max(S.stars[n] || 0, stars); const oldSk = skillsUnlocked();
    if (n === S.level) S.level = n + 1; track('wins'); if (p.dmgTaken === 0) track('flawless'); grantXp(xp);
    const newSk = skillsUnlocked(); const unlocks = [];
    if (!oldSk.def && newSk.def) unlocks.push('DEFENSE'); if (!oldSk.ult && newSk.ult) unlocks.push('ULTIMATE'); if (oldSk.parts < newSk.parts) unlocks.push('SLOT PART ' + newSk.parts);
    const secs = (performance.now() - (G.bs ? G.bs.t0 : performance.now())) / 1000; S.best = S.best || {}; S.best.time = S.best.time || {}; const recT = !S.best.time[n] || secs < S.best.time[n]; if (recT) S.best.time[n] = Math.round(secs);
    if (G.mp && G.mp.coop) track('coopWins');
    save(); p.R.pose = 'victory'; G.lastStats = statsHtml(secs) + `<div class="muted" style="margin-top:4px">${recT ? 'REKOR WAKTU BARU!' : 'Rekor waktu: ' + fmtT(S.best.time[n])}</div>`;
    h = `<h3 style="color:var(--acc2)">MENANG!</h3><div style="font-size:40px;color:var(--acc2);text-align:center">${'★'.repeat(stars)}<span style="opacity:.2">${'★'.repeat(3 - stars)}</span></div>
    <div class="list"><div class="li"><div class="dot coin" style="width:24px;height:24px;border-radius:50%"></div><span class="grow">Koin</span><b>+${fmt(coins)}</b></div><div class="li"><span class="grow">XP</span><b>+${fmt(xp)}</b></div>${gems ? `<div class="li"><span class="grow">Gem</span><b>+${gems}</b></div>` : ''}${G.level.boss && first ? '<div class="li"><span class="grow">Mystery Crate</span><b>+1</b></div>' : ''}</div>
    ${G.lastStats || ''}
    ${unlocks.length ? `<div class="toast" style="margin-top:10px;animation:none">Skill baru kebuka: ${unlocks.join(', ')}!</div>` : ''}
    <div class="row" style="margin-top:12px"><button class="btn grow" id="rMenu">Menu</button>${n < 50 ? '<button class="btn pri grow" id="rNext">Lanjut</button>' : '<button class="btn gold grow" id="rMenu2">TAMAT!</button>'}</div>`;
  } else {
    sfx('lose'); if (G.level.boss) G.fails[n] = (G.fails[n] || 0) + 1; const fl = G.fails[n] || 0;
    h = `<h3 style="color:var(--bad)">KALAH</h3><p class="muted">Tips: lingkaran merah di lantai = serangan boss, lari keluar dari situ. Pakai shield pas musuh ngayun, ambil repair orb hijau, upgrade stat di Garasi.</p>${G.level.boss ? `<p class="muted">${fl >= 2 ? 'Percobaan berikutnya dapet bantuan: HP +30%, ATK +20%.' : 'Kalah 2x di boss ini = dapet bantuan otomatis.'}</p>` : ''}
    <div class="row" style="margin-top:12px"><button class="btn grow" id="rMenu">Menu</button><button class="btn grow" id="rGarage">Garasi</button><button class="btn pri grow" id="rRetry">Ulang</button></div>`;
  }
  $('#modal').dataset.lock = 1;
  if (G.mp && G.mp.coop) h = h.replace(/<div class="row" style="margin-top:12px">[\s\S]*<\/div>\s*$/, '') + '<button class="btn pri" style="width:100%;margin-top:12px" id="rLobby">Balik ke Lobby</button>';
  modal(h, el => {
    const lb = el.querySelector('#rLobby'); if (lb) lb.onclick = () => { delete $('#modal').dataset.lock; closeModal(); B.paused = false; const code = G.mp.code, cr = G.mp.creator; leaveOnline(); G.mode = 'none'; show('mp'); joinOnline(code, cr); };
    const go = f => () => { delete $('#modal').dataset.lock; closeModal(); B.paused = false; f(); };
    el.querySelector('#rMenu') && (el.querySelector('#rMenu').onclick = go(() => show('levels')));
    el.querySelector('#rMenu2') && (el.querySelector('#rMenu2').onclick = go(() => show('menu')));
    el.querySelector('#rNext') && (el.querySelector('#rNext').onclick = go(() => preBattle(n + 1)));
    el.querySelector('#rRetry') && (el.querySelector('#rRetry').onclick = go(() => startLevel(n)));
    el.querySelector('#rGarage') && (el.querySelector('#rGarage').onclick = go(() => show('garage')));
  });
}
function openPause() {
  B.paused = true;
  modal(`<h3>Pause</h3><div class="col" style="margin-top:10px"><button class="btn pri" id="pRes">Lanjut</button>${G.mode === 'campaign' ? '<button class="btn" id="pRe">Ulang Level</button>' : ''}<button class="btn" id="pPhoto">Mode Foto</button><button class="btn" id="pSet">Pengaturan</button><button class="btn" id="pQuit">Keluar</button></div>`, el => {
    el.querySelector('#pRes').onclick = () => { closeModal(); B.paused = false; };
    el.querySelector('#pRe') && (el.querySelector('#pRe').onclick = () => { closeModal(); B.paused = false; startLevel(G.level.n); });
    el.querySelector('#pSet').onclick = () => { openSettings(); };
    el.querySelector('#pPhoto').onclick = () => startPhoto();
    el.querySelector('#pQuit').onclick = () => { closeModal(); B.paused = false; quitBattle(); };
  });
}
function quitBattle() { if (G.mode === 'tutorial') { tutHide(); G.mode = 'none'; show('menu'); return; } if (G.mode === 'online' || (G.mp && G.mp.coop)) { leaveOnline(); G.mode = 'none'; show('mp'); return; } const m = G.mode; G.mode = 'none'; show(m === 'campaign' ? 'levels' : m === 'online' || m === 'local' ? 'mp' : 'menu'); }

// ================= FREE ROAM =================
function startRoam(net = null) {
  G.mode = 'roam'; endBattleScene(); clearWorld(); G.boosts = {}; G.camYaw = 0; G.zoom = 1;
  const W = buildFreeRoam(); G.roam = { W, spawnT: 0, bossCd: 0, boss: null, kills: 0, coins: 0, guest: net === 'guest', tod: 0.15, night: false, rainT: 90, raining: 0, bountyT: 45, bounty: null };
  { const n = 700, pos = new Float32Array(n * 6); const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); const rain = new THREE.LineSegments(geo, new THREE.LineBasicMaterial({ color: '#aac4d8', transparent: true, opacity: 0.55 })); rain.frustumCulled = false; rain.visible = false; C.world.add(rain); G.roam.rain = rain; for (let i = 0; i < n; i++) { pos[i * 6] = rnd(-30, 30); pos[i * 6 + 1] = rnd(0, 25); pos[i * 6 + 2] = rnd(-30, 30); } }
  resetBattle({ half: W.half }, W.obstacles); commonHooks(); B.netHost = net === 'host';
  spawnPlayer(new THREE.Vector3(net === 'guest' ? 2.5 : 0, 0, 4), Math.PI);
  B.hooks.kill = (t) => {
    if (t === G.player) { announce('HANCUR!', '#ff5a3a'); setTimeout(() => { if (G.mode !== 'roam') return; G.player.alive = true; G.player.hp = G.player.maxHp; G.player.R.revive(); G.player.pos.set(0, 0, 4); G.player.invulnT = 2; toast('Respawn di markas'); }, 2200); return; }
    if (t.team === 2) {
      if (G.roam.guest && G.player && t.pos.distanceTo(G.player.pos) > 35) return;
      track('kills'); let c = Math.round(t.coinVal * (S.premium ? 2 : 1) * (G.roam.night ? 1.25 : 1)); if (t.bounty) { c += 500; S.gems += 10; track('bounties'); toast('BOUNTY beres! +500 koin +10 gem'); sfx('buy'); G.roam.bounty = null; } S.coins += c; grantXp(t.xpVal); G.roam.kills++; G.roam.coins += c;
      toast(`+${c} koin · +${t.xpVal} XP`); sfx('coin');
      if (t === G.roam.boss) { setTimeout(() => { if (G.mode === 'roam') removeFighter(t); }, 6000); const g = 40; S.gems += g; S.items.crate++; toast(`WORLD BOSS kalah! +${g} gem +1 crate`); G.roam.boss = null; G.roam.bossCd = 120; }
      if (Math.random() < 0.18) { const it = pick(['repair', 'cell', 'repair']); S.items[it]++; toast(`Dapet ${D.ITEMS[it].name}!`); updItemCounts(); }
      save();
    }
  };
  setupHud('roam'); $('#hLvl').textContent = 'FREE ROAM'; toast('Geser layar buat muter kamera (keyboard: Q / E, zoom Z / X)'); $('#hInfo').textContent = 'Kota Besi'; $('#minimap').style.display = 'block';
  announce('FREE ROAM'); musicMode('roam'); G.camPos.set(0, 20, 22); drawMiniBase();
}
function roamTick(dt) {
  const R = G.roam, W = R.W, p = G.player; if (!p) return;
  R.spawnT -= dt; R.bossCd = Math.max(0, R.bossCd - dt);
  const foes = B.fighters.filter(f => f.team === 2 && f.alive);
  const anchors = [p, G.ally].filter(Boolean);
  if (!R.guest) for (const f of foes) if (anchors.every(a => f.pos.distanceTo(a.pos) > 75) && f !== R.boss) removeFighter(f);
  if (!R.guest && R.spawnT <= 0 && foes.length < (C.q === 'low' ? 4 : 6) + (G.ally ? 2 : 0) && p.alive) {
    R.spawnT = 2.2; const an = pick(anchors);
    for (let tries = 0; tries < 12; tries++) {
      const a = Math.random() * 6.28, d = rnd(24, 40); const x = an.pos.x + Math.cos(a) * d, z = an.pos.z + Math.sin(a) * d;
      if (Math.abs(x) > W.half - 3 || Math.abs(z) > W.half - 3 || Math.hypot(x, z) < 18 || hitsObstacle(x, z, 1.2)) continue;
      const lvl = Math.max(1, Math.min(60, Math.max(1, S.level - 3) + Math.floor(Math.hypot(x, z) / 14)));
      const elite = Math.random() < 0.08;
      const f = spawnEnemy(lvl, new THREE.Vector3(x, 0, z), { zone: { x, z }, elite, xp: (10 + lvl * 2) * (elite ? 3 : 1), coins: (15 + lvl * 3) * (elite ? 3 : 1) });
      f.ai.slow *= 1.15; break;
    }
  }
  // world boss
  const bp = W.bossPos; if (!R.guest && !R.boss && R.bossCd <= 0 && anchors.some(a => Math.hypot(a.pos.x - bp.x, a.pos.z - bp.z) < 30)) {
    const lvl = Math.max(10, S.level + 5); const bk = [10, 20, 30, 40, 50][Math.min(4, Math.floor((lvl - 1) / 12))];
    R.boss = spawnEnemy(lvl, new THREE.Vector3(bp.x, 0, bp.z), { boss: { ...D.BOSSES[bk], hp: D.BOSSES[bk].hp * 0.7 }, cfg: D.BOSSES[bk].cfg, xp: 400, coins: 1500, zone: { x: bp.x, z: bp.z } });
    R.boss.name = 'WORLD BOSS ' + D.BOSSES[bk].name; announce('WORLD BOSS!', '#ff5a3a'); sfx('alarm');
    B.hooks.summon = (boss, k) => { for (let i = 0; i < k; i++) spawnEnemy(Math.max(1, lvl - 6), boss.pos.clone().add(new THREE.Vector3(rnd(-3, 3), 0, rnd(-3, 3))), { zone: { x: bp.x, z: bp.z } }); };
  }
  if (R.guest) R.boss = [...G.puppets.values()].find(f => f.boss && f.alive) || null;
  $('#bossbar').style.display = R.boss && R.boss.alive && R.boss.pos.distanceTo(p.pos) < 40 ? 'block' : 'none';
  if (R.boss) { $('#bossName').textContent = R.boss.name; }
  // chests
  for (const c of W.chests) {
    if (c.open) { c.t -= dt; if (c.t <= 0) { c.open = false; c.g.visible = true; } continue; }
    if (p.alive && Math.hypot(c.x - p.pos.x, c.z - p.pos.z) < 1.8) {
      c.open = true; c.t = 120; c.g.visible = false; burst(new THREE.Vector3(c.x, 0.6, c.z), { n: 24, color: '#ffc21a', speed: 6, size: 0.4, life: 0.8, grav: 4 }); sfx('coin'); track('chests');
      const coins = Math.round((100 + c.tier * 250 + rnd(0, 150)) * (S.premium ? 2 : 1)); S.coins += coins; let msg = `Peti: +${coins} koin`;
      if (Math.random() < 0.35 + c.tier * 0.2) { const g = 5 + c.tier * 8; S.gems += g; msg += `, +${g} gem`; }
      if (Math.random() < 0.4) { const it = pick(['repair', 'cell', 'power', 'xp', 'magnet']); S.items[it]++; msg += `, ${D.ITEMS[it].name}`; }
      if (c.tier === 2 && Math.random() < 0.3) { S.items.crate++; msg += ', Mystery Crate'; }
      toast(msg); save(); updItemCounts();
    }
  }
  // pads
  for (const pd of W.pads) if (p.alive && Math.hypot(pd.x - p.pos.x, pd.z - p.pos.z) < 1.9 && p.hp < p.maxHp) { p.hp = Math.min(p.maxHp, p.hp + p.maxHp * 0.2 * dt); if (Math.random() < dt * 10) burst(p.pos.clone().setY(0.3), { n: 1, color: '#4fe08a', speed: 2, size: 0.3, life: 0.6, grav: -4 }); }
  // hub safe heal
  if (Math.hypot(p.pos.x, p.pos.z) < 12 && p.hp < p.maxHp) p.hp = Math.min(p.maxHp, p.hp + p.maxHp * 0.05 * dt);
  // day / night
  R.tod = (R.tod + dt / 240) % 1; const day = Math.max(0, Math.sin(R.tod * Math.PI * 2)) ** 0.6; const night = day < 0.15;
  if (night !== R.night) { R.night = night; toast(night ? 'Malam tiba: koin robot +25%' : 'Pagi lagi!'); }
  C.renderer.toneMappingExposure = 0.42 + 0.6 * day; C.sun.intensity = 0.4 + 2.3 * day; C.hemi.intensity = 0.25 + 0.3 * day; if (C.scene.fog) C.scene.fog.color.setRGB(0.66 * (0.3 + 0.7 * day), 0.72 * (0.3 + 0.7 * day), 0.75 * (0.35 + 0.65 * day));
  // rain
  R.rainT -= dt; if (R.rainT <= 0) { if (R.raining > 0) { R.raining = 0; R.rainT = rnd(120, 200); toast('Hujan berhenti'); rainAmb(false); } else { R.raining = 1; R.rainT = rnd(40, 60); toast('Hujan turun!'); rainAmb(true); sfx('thunder'); } }
  if (R.raining && Math.random() < dt / 9) { sfx('thunder'); C.renderer.toneMappingExposure += 0.8; }
  R.rain.visible = R.raining > 0 && C.q !== 'xlow'; if (R.rain.visible) { const a = R.rain.geometry.attributes.position.array; for (let i = 0; i < a.length; i += 6) { a[i + 1] -= dt * 30; if (a[i + 1] < 0) { a[i] = p.pos.x + rnd(-30, 30); a[i + 2] = p.pos.z + rnd(-30, 30); a[i + 1] = 25; } a[i + 3] = a[i] + 0.1; a[i + 4] = a[i + 1] + 0.8; a[i + 5] = a[i + 2]; } R.rain.geometry.attributes.position.needsUpdate = true; if (C.scene.fog) C.scene.fog.far = 90; } else if (C.scene.fog) C.scene.fog.far = 150;
  // bounty target
  if (!R.guest) { R.bountyT -= dt; if (!R.bounty && R.bountyT <= 0) { R.bountyT = 90;
    for (let k = 0; k < 20; k++) { const a = Math.random() * 6.28, d = rnd(45, 80); const x = p.pos.x + Math.cos(a) * d, z = p.pos.z + Math.sin(a) * d; if (Math.abs(x) > W.half - 4 || Math.abs(z) > W.half - 4 || hitsObstacle(x, z, 1.5)) continue;
      const bp = pick(D.BLUEPRINTS); const lv = Math.max(5, S.level + 4); const e = spawnEnemy(lv, new THREE.Vector3(x, 0, z), { elite: true, cfg: bp.cfg, zone: { x, z }, xp: 150 + lv * 4, coins: 100 }); e.name = 'BOUNTY ' + bp.name.toUpperCase(); e.bounty = true; R.bounty = e;
      toast('Bounty baru! Cari ' + bp.name + ' (bintang kuning di minimap)'); sfx('alarm'); break; } }
    if (R.bounty && !R.bounty.alive) R.bounty = null; }
  // teleport pads
  const onPad = W.pads.findIndex(pd => Math.hypot(pd.x - p.pos.x, pd.z - p.pos.z) < 1.9); R.pad = onPad; $('#tpBtn').style.display = onPad >= 0 && p.alive ? 'block' : 'none';
  $('#hInfo').textContent = `KO ${G.roam.kills} · +${fmt(G.roam.coins)} koin${R.night ? ' · MALAM' : ''}`;
  drawMini();
}
let miniBase = null;
function drawMiniBase() {
  const W = G.roam.W; const c = document.createElement('canvas'); c.width = c.height = 220; const g = c.getContext('2d'); const k = 220 / (W.half * 2 + 4);
  g.fillStyle = '#3c5a2a'; g.fillRect(0, 0, 220, 220); g.fillStyle = '#2a2c2e'; g.fillRect(110 - 4.5 * k, 0, 9 * k, 220); g.fillRect(0, 110 - 4.5 * k, 220, 9 * k);
  g.fillStyle = '#8a8f96'; for (const o of W.obstacles) { if (o.box) g.fillRect(110 + (o.x - o.box.w) * k, 110 + (o.z - o.box.d) * k, o.box.w * 2 * k, o.box.d * 2 * k); else if (o.r > 1) { g.beginPath(); g.arc(110 + o.x * k, 110 + o.z * k, o.r * k, 0, 7); g.fill(); } }
  g.strokeStyle = '#ffb000'; g.lineWidth = 2; g.beginPath(); g.arc(110, 110, 12 * k, 0, 7); g.stroke();
  g.strokeStyle = '#ff3b30'; g.beginPath(); g.arc(110 + W.bossPos.x * k, 110 + W.bossPos.z * k, 14 * k, 0, 7); g.stroke();
  miniBase = { c, k };
}
function drawMini() {
  const g = $('#minimap').getContext('2d'); const { c, k } = miniBase; g.drawImage(c, 0, 0);
  g.fillStyle = '#ffc21a'; for (const ch of G.roam.W.chests) if (!ch.open) g.fillRect(110 + ch.x * k - 2, 110 + ch.z * k - 2, 4, 4);
  g.fillStyle = '#1fa36b'; for (const pd of G.roam.W.pads) g.fillRect(110 + pd.x * k - 2, 110 + pd.z * k - 2, 4, 4);
  for (const f of B.fighters) if (f.alive && f.team === 2) { g.fillStyle = f.boss ? '#ff00aa' : '#ff3b30'; g.beginPath(); g.arc(110 + f.pos.x * k, 110 + f.pos.z * k, f.boss ? 5 : 3, 0, 7); g.fill(); }
  if (G.roam.bounty && G.roam.bounty.alive) { const b = G.roam.bounty.pos; g.fillStyle = '#ffd400'; g.font = 'bold 16px sans-serif'; g.fillText('★', 104 + b.x * k, 116 + b.z * k); }
  if (G.ally) { g.fillStyle = '#3fd07a'; g.beginPath(); g.arc(110 + G.ally.pos.x * k, 110 + G.ally.pos.z * k, 4, 0, 7); g.fill(); }
  const p = G.player; g.fillStyle = '#5ad1ff'; g.beginPath(); g.arc(110 + p.pos.x * k, 110 + p.pos.z * k, 4.5, 0, 7); g.fill();
}

// ================= MULTIPLAYER =================
let ROOM = null, ROOMNS = null, roomTried = false, lobbyPeers = [], lobbySub = null;
async function getRoomNs() {
  if (ROOMNS || roomTried) return ROOMNS; roomTried = true;
  try { if (window.claude && window.claude.use) ROOMNS = await window.claude.use('room'); } catch (e) { ROOMNS = null; }
  if (ROOMNS && !lobbySub && typeof ROOMNS.onPeers === 'function') { try { lobbySub = ROOMNS.onPeers(ch => { lobbyPeers = ch.peers; }); } catch (e) { } }
  return ROOMNS;
}
const MPMODES = [['duel', 'Duel 1v1'], ['camp', 'Co-op Campaign'], ['roam', 'Co-op Roam']];
function renderMp() {
  $('#mpName').value = S.name; G.mpMode = G.mpMode || 'duel'; G.mpLv = Math.min(G.mpLv || S.level, Math.min(50, S.level));
  $$('#mpSeg button').forEach(b => b.onclick = () => { $$('#mpSeg button').forEach(x => x.classList.toggle('on', x === b)); $('#mpOnline').style.display = b.dataset.m === 'online' ? '' : 'none'; $('#mpLocal').style.display = b.dataset.m === 'local' ? '' : 'none'; });
  $('#mpModes').innerHTML = MPMODES.map(([k, n]) => `<button class="${G.mpMode === k ? 'on' : ''}" data-mm="${k}">${n}</button>`).join('');
  $$('#mpModes [data-mm]').forEach(b => b.onclick = () => { G.mpMode = b.dataset.mm; if (ROOM && G.mp) ROOM.presence({ gm: G.mpMode, glv: G.mpLv }); renderMp(); if (G.mp) renderPeers(ROOM.peers()); });
  $('#mpLvRow').style.display = G.mpMode === 'camp' ? 'flex' : 'none';
  $('#mpLv').max = Math.min(50, S.level); $('#mpLv').value = G.mpLv;
  $('#mpLv').onchange = () => { G.mpLv = Math.max(1, Math.min(Math.min(50, S.level), +$('#mpLv').value || 1)); $('#mpLv').value = G.mpLv; if (ROOM && G.mp) ROOM.presence({ glv: G.mpLv }); };
  $('#p2Grid').innerHTML = D.PRESETS.map((p, i) => `<button class="card ${i === (G.p2pick || 0) ? 'eq' : ''}" data-p="${i}"><b>${esc(p.name)}</b><small>${esc(D.WEAPONS.find(w => w.id === p.cfg.wl).name)} + ${esc(D.WEAPONS.find(w => w.id === p.cfg.wr).name)}</small><small>${esc(D.ULTS.find(u => u.id === p.cfg.ult).name)}</small></button>`).join('');
  $$('#p2Grid [data-p]').forEach(b => b.onclick = () => { G.p2pick = +b.dataset.p; renderMp(); });
  $('#localStart').onclick = () => startLocal();
  $('#mpCreate').onclick = () => joinOnline(randCode(), true);
  $('#mpJoin').onclick = () => { const c = $('#mpCode').value.trim().toUpperCase(); if (!/^[A-Z]{4}$/.test(c)) { toast('Kode harus 4 huruf'); return; } joinOnline(c, false); };
  $('#mpQuick').onclick = () => quickJoin();
  $('#mpLeave').onclick = () => leaveOnline();
  $('#mpName').onchange = () => { S.name = ($('#mpName').value.trim() || 'PILOT').toUpperCase().slice(0, 12); save(); };
}
const randCode = () => Array.from({ length: 4 }, () => 'ABCDEFGHJKLMNPQRSTUVWXYZ'[(Math.random() * 24) | 0]).join('');
function noRoomModal() { modal(`<h3>Online belum bisa di sini</h3><p class="muted">Mode online jalan kalau game ini dibuka dari claude.ai dan link-nya udah kamu share ke temen. Sementara itu coba mode 1 HP Berdua.</p><button class="btn pri" style="width:100%" id="nrOk">Oke</button>`, el => el.querySelector('#nrOk').onclick = closeModal); }
async function quickJoin() {
  const ns = await getRoomNs(); if (!ns) { noRoomModal(); return; }
  $('#mpStatus').textContent = 'Nyari room publik…'; toast('Nyari lawan / temen…');
  await new Promise(r => setTimeout(r, 1500));
  const mode = G.mpMode || 'duel';
  const open = (lobbyPeers.length ? lobbyPeers : ns.peers()).filter(p => !p.sameTab && p.presence && typeof p.presence.qj === 'string' && /^[A-Z]{4}$/.test(p.presence.qj) && p.presence.qo && p.presence.qm === mode);
  if (open.length) { const p = pick(open); toast('Ketemu room ' + p.presence.qj + '!'); joinOnline(p.presence.qj, false, true); }
  else { const code = randCode(); await joinOnline(code, true, true); try { ns.presence({ qj: code, qm: mode, qo: true }); } catch (e) { } toast('Belum ada room, kamu jadi host. Nunggu orang masuk…'); }
}
async function joinOnline(code, creator = false, quick = false) {
  S.name = ($('#mpName').value.trim() || S.name).toUpperCase().slice(0, 12); save();
  $('#mpStatus').textContent = 'Nyambung…';
  const ns = await getRoomNs(); if (!ns) { noRoomModal(); return; }
  if (ROOM) leaveOnline(true);
  try { ROOM = await ns.join('ic-' + code.toLowerCase()); } catch (e) { toast('Gagal masuk room, coba lagi'); return; }
  G.mp = { code, creator, quick, me: null, opp: null, oppPeer: null, ready: false, round: 0, score: [0, 0], evN: 0, ev: [], hits: [], hitN: 0, eev: [], eevN: 0, seenEv: 0, seenHit: 0, seenEev: 0, state: 'lobby', lastSend: 0, res: null };
  $('#mpRoom').style.display = ''; $('#mpRoomCode').textContent = code;
  ROOM.presence({ nm: S.name, cfg: S.cfg, st: 'lobby', rdy: false, lv: S.plv, host: creator ? 1 : 0, gm: G.mpMode || 'duel', glv: G.mpLv || 1, ul: Math.min(50, S.level) });
  ROOM.onPeers(ch => onPeers(ch.peers));
  ROOM.onConnection(c => { if (!c && G.mp) $('#mpStatus').textContent = 'Koneksi putus, nyoba lagi…'; });
  renderPeers(ROOM.peers());
}
function hostOf(peers) { const hs = peers.filter(p => p.presence && p.presence.host === 1).sort((a, b) => a.peer < b.peer ? -1 : 1); return hs[0] || [...peers].sort((a, b) => a.peer < b.peer ? -1 : 1)[0]; }
function renderPeers(peers) {
  if (!G.mp) return; const h = hostOf(peers); const hp = h && h.presence || {}; const mm = MPMODES.find(m => m[0] === hp.gm) || MPMODES[0];
  $('#mpPeers').innerHTML = peers.map(p => `<div class="li"><span class="grow">${esc(p.presence?.nm || 'Pilot')}${p.sameTab ? ' (kamu)' : ''}${p === h ? ' · HOST' : ''}<small>Lv ${esc(p.presence?.lv ?? '?')}</small></span><b>${p.presence?.rdy ? 'SIAP' : '…'}</b></div>`).join('') +
    `<div class="muted" style="margin-top:6px">Mode: <b>${esc(mm[1])}</b>${hp.gm === 'camp' ? ' · Level ' + esc(hp.glv | 0) : ''} ${h && h.sameTab ? '(kamu yang pilih, atur di atas)' : '(dipilih host)'}</div>` +
    (peers.length >= 2 ? `<button class="btn pri" id="mpReady" style="margin-top:6px;width:100%">${G.mp.ready ? 'Batal Siap' : 'SIAP!'}</button>` : '');
  const rb = $('#mpReady'); if (rb) rb.onclick = () => { G.mp.ready = !G.mp.ready; ROOM.presence({ rdy: G.mp.ready }); renderPeers(ROOM.peers()); };
  $('#mpStatus').textContent = peers.length < 2 ? 'Nunggu orang masuk pakai kode ini…' : peers.length > 2 ? 'Room penuh, cuma 2 orang' : 'Udah berdua! Tekan SIAP';
  if (G.mp.quick && G.mp.creator && ROOMNS) { try { ROOMNS.presence({ qo: peers.length < 2 }); } catch (e) { } }
}
function onPeers(peers) {
  if (!G.mp) return; const me = peers.find(p => p.sameTab); const others = peers.filter(p => !p.sameTab).sort((a, b) => a.peer < b.peer ? -1 : 1);
  G.mp.me = me; const opp = G.mp.oppPeer ? others.find(p => p.peer === G.mp.oppPeer) : others[0];
  if (G.mp.state === 'lobby') {
    renderPeers(peers);
    if (opp && me && opp.presence?.rdy && G.mp.ready && opp.presence?.cfg) {
      const h = hostOf([me, opp]); const hp = h.presence || {}; const mode = ['duel', 'camp', 'roam'].includes(hp.gm) ? hp.gm : 'duel';
      if (mode === 'duel') startOnline(me, opp); else startCoop(me, opp, mode, Math.max(1, Math.min(50, hp.glv | 0 || 1)), h === me);
    }
  } else if (G.mp.state === 'fight') {
    if (!opp) { if (G.mp.coop) coopEnd('Temen kamu keluar dari room'); else finishOnline(true, 'Lawan kabur'); return; }
    G.mp.oppP = opp.presence; if (G.mp.coop) applyCoop(opp.presence); else applyRemote(opp.presence);
  }
}
const cfgPack = c => [c.head, c.body, c.arms, c.legs, c.wl, c.wr, (c.parts || []).join('.'), (c.acc || []).join('.'), c.skin, c.c1, c.c2, c.c3, c.def, c.ult];
const cfgUnpack = a => Array.isArray(a) ? sanitizeCfg({ head: a[0], body: a[1], arms: a[2], legs: a[3], wl: a[4], wr: a[5], parts: String(a[6] || '').split('.').filter(Boolean), acc: String(a[7] || '').split('.').filter(Boolean), skin: a[8], c1: a[9], c2: a[10], c3: a[11], def: a[12], ult: a[13] }) : sanitizeCfg({});
// ---------- CO-OP (campaign / roam together) ----------
function startCoop(me, opp, mode, lv, host) {
  const mp = G.mp; mp.state = 'fight'; mp.oppPeer = opp.peer; mp.coop = { mode, host, lv }; mp.res = null; mp.eev = []; mp.eevN = 0;
  mp.seenEv = (opp.presence.ev || []).reduce((m, e) => Math.max(m, e.i | 0), 0); mp.seenHit = (opp.presence.hits || []).reduce((m, e) => Math.max(m, e.i | 0), 0); mp.seenEev = (opp.presence.EV || []).reduce((m, e) => Math.max(m, e.i | 0), 0);
  G.netSeq = 0; G.boosts = {};
  if (mode === 'camp') startLevel(lv, host ? 'host' : 'guest'); else startRoam(host ? 'host' : 'guest');
  G.mp = mp; // startLevel resets nothing in mp, keep reference
  const cfg = sanitizeCfg(opp.presence.cfg);
  G.ally = makeFighter({ cfg, team: 1, stats: { hp: 1000, atk: 20, def: 5, spd: 5 }, name: String(opp.presence.nm || 'TEMEN').slice(0, 12), remote: true, pos: G.player.pos.clone().add(new THREE.Vector3(host ? 5 : -5, 0, 0)), heading: Math.PI, skills: { def: true, ult: true, parts: 2 } });
  G.ally.level = opp.presence.lv | 0; G.ally.isAlly = true;
  B.hooks.event = ev => { mp.evN++; mp.ev.push({ i: mp.evN, ...ev }); if (mp.ev.length > 8) mp.ev.shift(); };
  B.hooks.remoteHit = (d, c, st, tgt) => { if (!tgt) return; mp.hitN++; mp.hits.push({ i: mp.hitN, d: Math.min(9999, d), c: c ? 1 : 0, s: st, t: tgt === G.ally ? 'P' : tgt.netId | 0 }); if (mp.hits.length > 10) mp.hits.shift(); };
  if (host) {
    const pushE = o => { mp.eevN++; mp.eev.push({ i: mp.eevN, ...o }); if (mp.eev.length > 10) mp.eev.shift(); };
    B.hooks.enemyEvent = (f, ev) => pushE({ id: f.netId, ...ev });
    B.hooks.tel = t => pushE({ id: 0, ...t });
  }
  $('#hInfo').textContent = 'Co-op · ' + mp.code; toast('Main bareng ' + G.ally.name + '!');
  ROOM.presence({ st: 'fight' });
}
function puppetFor(id, r) {
  let f = G.puppets.get(id); if (f) return f;
  if (!r) return null;
  const boss = r[4] ? { ...(D.BOSSES[r[4]] || D.BOSSES[10]) } : null;
  f = makeFighter({ cfg: cfgUnpack(r[0]), team: 2, remote: true, stats: { hp: 100, atk: 10, def: 0, spd: 4 }, name: String(r[1] || 'Robot').slice(0, 30), level: r[2] | 0, scale: Math.max(0.5, Math.min(3, +r[3] || 1)), boss, pos: new THREE.Vector3(0, 0, -30) });
  f.netId = id; f.fresh = true; G.puppets.set(id, f); return f;
}
function applyCoop(pr) {
  const mp = G.mp, o = G.ally; if (!o || !pr) return;
  if (typeof pr.x === 'number') { o.tx = pr.x; o.tz = pr.z; o.th = pr.h; }
  o.remoteMove = +pr.mv || 0; if (typeof pr.hp === 'number') { o.hp = pr.hp; o.maxHp = pr.mh || 1000; } o.en = +pr.en || 0;
  const al = pr.al !== 0; if (o.alive && !al) { o.alive = false; o.R.die(); explosion(o.pos.clone().setY(1.2), 1.2); sfx('boom'); toast(o.name + ' hancur!'); } else if (!o.alive && al) { o.alive = true; o.R.revive(); }
  for (const e of (pr.ev || [])) if ((e.i | 0) > mp.seenEv) { mp.seenEv = e.i | 0; if (o.alive) netVisual(o, e); }
  for (const h of (pr.hits || [])) if ((h.i | 0) > mp.seenHit) {
    mp.seenHit = h.i | 0; const d = Math.max(0, Math.min(9999, +h.d || 0)), st = Math.min(2, +h.s || 0);
    if (h.t === 'P') { if (G.player.alive) { const src = nearestEnemy(G.player, 40) || o; applyDamage(G.player, d, !!h.c, src, { stun: st }); } }
    else if (mp.coop.host) { const e = B.fighters.find(f => f.netId === (h.t | 0) && f.alive); if (e) applyDamage(e, d, !!h.c, o, { stun: st }); }
  }
  if (!mp.coop.host) {
    const ro = pr.R && typeof pr.R === 'object' ? pr.R : {};
    const seen = new Set();
    for (const e of (Array.isArray(pr.E) ? pr.E : [])) {
      const id = e[0] | 0; seen.add(id); const f = puppetFor(id, ro[id]); if (!f) continue;
      f.tx = +e[1] || 0; f.tz = +e[2] || 0; f.th = +e[3] || 0; f.maxHp = Math.max(1, +e[5] || 1); f.hp = Math.max(0, +e[4] || 0); f.remoteMove = (+e[6] || 0) / 10;
      if (f.fresh) { f.pos.set(f.tx, 0, f.tz); f.heading = f.th; f.fresh = false; }
      if (f.alive && !e[7]) { f.hp = 0; kill(f, null); }
    }
    for (const [id, f] of G.puppets) if (!seen.has(id)) { if (f.alive) removeFighter(f); else if (!f.keepWreck) { } G.puppets.delete(id); if (!f.boss) removeFighter(f); }
    for (const e of (Array.isArray(pr.EV) ? pr.EV : [])) if ((e.i | 0) > mp.seenEev) {
      mp.seenEev = e.i | 0;
      if (e.id === 0) { const col = /^#[0-9a-f]{6}$/i.test(e.c) ? e.c : null; const pos = new THREE.Vector3(+e.x || 0, 0, +e.z || 0);
        if (e.k === 'tc') telCircle(pos, Math.min(20, +e.r || 2), Math.min(4, +e.d || 1), () => { ring(pos, (+e.r || 2) * 2, col || '#ffb347', 0.4); burst(pos.clone().setY(0.4), { n: 10, color: col || '#ffb347', speed: 6, size: 0.4 }); sfx('boom'); }, col);
        else if (e.k === 'tr') telRect(pos, +e.a || 0, Math.min(6, +e.w || 1), Math.min(30, +e.l || 5), Math.min(4, +e.d || 1), null);
        continue; }
      const f = G.puppets.get(e.id | 0); if (f && f.alive) netVisual(f, e);
    }
    if (pr.res === 'win' && !G.ended && G.mode === 'campaign') { G.ended = true; const t = [...G.puppets.values()].find(f => f.boss) || [...G.puppets.values()][0] || G.ally; victoryCut(t, G.level); }
    if (pr.res === 'lose' && !G.ended && G.mode === 'campaign') { G.ended = true; endLevel(false); }
  }
}
function netVisual(f, e) {
  if (e.k === 'atk') { const side = e.s === 'L' ? 'L' : 'R'; performAttack(f, side, side === 'L' ? f.WL : f.WR, nearestEnemy(f, 20), true); }
  else if (e.k === 'def') defenseFx(f, String(e.id));
  else if (e.k === 'dodge') dodgeFx(f);
  else if (e.k === 'ult' && D.ULTS.some(u => u.id === e.id)) ultPerform(f, e.id, true);
  else if (e.k === 'part' && D.PARTS.some(p => p.id === e.id)) partPerform(f, e.id, true);
  else if (e.k === 'blz') { f.bossLaser = { t: 0, dur: 1.6, a0: +e.a || 0, a1: (+e.a || 0) + 1.4, visual: true }; sfx('laser'); }
  else if (e.k === 'rk') { const from = f.pos.clone().setY(f.R.height); rocket(f, from, null, 0, { point: new THREE.Vector3(+e.x || 0, 0, +e.z || 0), visual: true }); sfx('rocket'); }
  else if (e.k === 'cyc') { f.cycloneT = 3; f.cycVisual = true; f.R.spinT = 3; }
  else if (e.k === 'jump') f.jumpT = 0.95;
  else if (e.k === 'emo') doEmote(f, false);
  else if (e.k === 'chat') { const m = CHATS[e.m | 0] || 'GG!'; floatText(f.pos.clone().setY(f.R.height + 0.6), m, 'heal'); toast(`${f.name}: ${m}`); }
}
function coopTick(dt) {
  const mp = G.mp; if (!mp || !mp.coop) return;
  for (const f of [G.ally, ...G.puppets.values()]) {
    if (!f || f.tx === undefined) continue;
    f.pos.x += (f.tx - f.pos.x) * Math.min(1, dt * 12); f.pos.z += (f.tz - f.pos.z) * Math.min(1, dt * 12);
    let d = f.th - f.heading; while (d > Math.PI) d -= 6.283; while (d < -Math.PI) d += 6.283; if (!f.bossLaser) { f.heading += d * Math.min(1, dt * 12); f.R.root.rotation.y = f.heading; }
  }
  const p = G.player;
  if (mp.coop.host && G.mode === 'campaign' && !G.ended && !p.alive && G.ally && !G.ally.alive) { G.ended = true; mp.res = 'lose'; endLevel(false); }
  mp.lastSend -= dt; if (mp.lastSend > 0) return; mp.lastSend = 0.06;
  const pkt = { x: +p.pos.x.toFixed(2), z: +p.pos.z.toFixed(2), h: +p.heading.toFixed(2), hp: Math.max(0, Math.round(p.hp)), mh: p.maxHp, mv: +(p.moveDir ? Math.min(1, p.moveDir.length()) : 0).toFixed(1), en: Math.round(p.en), al: p.alive ? 1 : 0, ev: mp.ev, hits: mp.hits };
  if (mp.coop.host) {
    const foes = B.fighters.filter(f => f.team === 2 && f.netId && (f.alive || f.boss));
    pkt.E = foes.map(f => [f.netId, +f.pos.x.toFixed(1), +f.pos.z.toFixed(1), +f.heading.toFixed(2), Math.max(0, Math.round(f.hp)), Math.round(f.maxHp), Math.round((f.dashT > 0 ? 1 : f.moveDir ? Math.min(1, f.moveDir.length()) : 0) * 10), f.alive ? 1 : 0]);
    pkt.R = {}; for (const f of foes) pkt.R[f.netId] = [cfgPack(f.cfg), f.name.slice(0, 30), f.level, +f.R.scale.toFixed(2), f.bossKey || 0];
    pkt.EV = mp.eev; pkt.res = mp.res;
  }
  let js = JSON.stringify(pkt).length;
  if (js > 3800) { pkt.EV = (pkt.EV || []).slice(-5); pkt.hits = pkt.hits.slice(-5); pkt.ev = pkt.ev.slice(-4); if (pkt.R) for (const k in pkt.R) pkt.R[k][1] = pkt.R[k][1].slice(0, 10); js = JSON.stringify(pkt).length; }
  if (js > 3950 && pkt.E) { pkt.E = pkt.E.slice(0, 6); const keep = new Set(pkt.E.map(e => String(e[0]))); for (const k in pkt.R) if (!keep.has(k)) delete pkt.R[k]; }
  ROOM.presence(pkt).catch(() => { });
}
function coopEnd(why) {
  if (!G.mp) return; G.mp.state = 'done';
  modal(`<h3>Co-op selesai</h3><p class="muted">${esc(why)}</p><button class="btn pri" style="width:100%" id="ceOk">Balik ke Multiplayer</button>`, el => el.querySelector('#ceOk').onclick = () => { closeModal(); leaveOnline(); G.mode = 'none'; show('mp'); });
}
function startOnline(me, opp) {
  G.mp.state = 'fight'; G.mp.oppPeer = opp.peer; G.mp.score = [0, 0]; G.mp.round = 1; G.mp.roundLive = true;
  G.mode = 'online'; endBattleScene(); clearWorld();
  const A = buildArena('factory'); resetBattle({ r: A.radius }, []); B.diff = 1; G.boosts = {};
  const first = me.peer < opp.peer;
  const p = spawnPlayer(new THREE.Vector3(0, 0, first ? 7 : -7), first ? Math.PI : 0, { def: true, ult: true, parts: 2 });
  const cfg = sanitizeCfg(opp.presence.cfg);
  G.opp = makeFighter({ cfg, team: 2, stats: { hp: 1000, atk: 20, def: 5, spd: 5 }, name: String(opp.presence.nm || 'LAWAN').slice(0, 12), remote: true, pos: new THREE.Vector3(0, 0, first ? -7 : 7), heading: first ? 0 : Math.PI, skills: { def: true, ult: true, parts: 2 } });
  G.opp.level = opp.presence.lv | 0;
  B.hooks.event = ev => { G.mp.evN++; G.mp.ev.push({ i: G.mp.evN, ...ev }); if (G.mp.ev.length > 8) G.mp.ev.shift(); };
  B.hooks.remoteHit = (d, c, st) => { G.mp.hitN++; G.mp.hits.push({ i: G.mp.hitN, d: Math.min(5000, d), c: c ? 1 : 0, s: st }); if (G.mp.hits.length > 12) G.mp.hits.shift(); };
  B.hooks.kill = (t) => { if (t === G.player) roundOver(false); };
  setupHud('online'); $('#hLvl').textContent = 'ONLINE · ' + G.mp.code; $('#hInfo').textContent = `Ronde 1 · ${G.mp.score[0]}-${G.mp.score[1]}`;
  $('#bossbar').style.display = 'block'; $('#bossName').textContent = G.opp.name;
  announce('ROUND 1'); musicMode('battle'); sfx('countdown'); G.camPos.set(0, 20, 22);
  G.mp.seenEv = (opp.presence.ev || []).reduce((m, e) => Math.max(m, e.i | 0), 0); G.mp.seenHit = (opp.presence.hits || []).reduce((m, e) => Math.max(m, e.i | 0), 0);
  ROOM.presence({ st: 'fight', rd: 1 });
}
function sanitizeCfg(c) {
  const ok = (list, v, d) => list.some(x => x.id === v) ? v : d; const col = v => /^#[0-9a-f]{6}$/i.test(v) ? v : '#888888';
  c = c || {};
  return { head: ok(D.HEADS, c.head, 'visor'), body: ok(D.BODIES, c.body, 'standard'), arms: ok(D.ARMS, c.arms, 'standard'), legs: ok(D.LEGS, c.legs, 'biped'), wl: ok(D.WEAPONS, c.wl, 'fist'), wr: ok(D.WEAPONS, c.wr, 'fist'), parts: (Array.isArray(c.parts) ? c.parts : []).filter(p => D.PARTS.some(x => x.id === p)).slice(0, 2), acc: (Array.isArray(c.acc) ? c.acc : []).filter(p => D.ACCS.some(x => x.id === p)).slice(0, 3), skin: ok(D.SKINS, c.skin, 'std'), c1: col(c.c1), c2: col(c.c2), c3: col(c.c3), def: ok(D.DEFENSES, c.def, 'barrier'), ult: ok(D.ULTS, c.ult, 'nova') };
}
function applyRemote(pr) {
  const o = G.opp; if (!o || !pr) return;
  if (typeof pr.x === 'number') { o.tx = pr.x; o.tz = pr.z; o.th = pr.h; }
  o.remoteMove = +pr.mv || 0; if (typeof pr.hp === 'number') { o.hp = pr.hp; o.maxHp = pr.mh || 1000; } o.en = +pr.en || 0;
  if (pr.rd && pr.rd > G.mp.round && G.mp.betweenRounds) { }
  if (pr.hp <= 0 && o.alive && G.mp.roundLive) { o.alive = false; o.R.die(); explosion(o.pos.clone().setY(1.2), 1.4); sfx('boom'); roundOver(true); }
  for (const e of (pr.ev || [])) if ((e.i | 0) > G.mp.seenEv) {
    G.mp.seenEv = e.i | 0; if (!o.alive) continue;
    if (e.k === 'atk') { const side = e.s === 'L' ? 'L' : 'R'; performAttack(o, side, side === 'L' ? o.WL : o.WR, G.player, true); }
    else if (e.k === 'def') defenseFx(o, String(e.id));
    else if (e.k === 'dodge') dodgeFx(o);
    else if (e.k === 'emo' || e.k === 'chat') netVisual(o, e);
    else if (e.k === 'ult' && D.ULTS.some(u => u.id === e.id)) ultPerform(o, e.id, true);
    else if (e.k === 'part' && D.PARTS.some(p => p.id === e.id)) partPerform(o, e.id, true);
  }
  for (const h of (pr.hits || [])) if ((h.i | 0) > G.mp.seenHit) {
    G.mp.seenHit = h.i | 0; if (G.player.alive && G.mp.roundLive) applyDamage(G.player, Math.max(0, Math.min(5000, +h.d || 0)), !!h.c, o, { stun: Math.min(2, +h.s || 0) });
  }
}
function onlineTick(dt) {
  const o = G.opp, mp = G.mp; if (!o || !mp) return;
  if (o.tx !== undefined) { o.pos.x += (o.tx - o.pos.x) * Math.min(1, dt * 12); o.pos.z += (o.tz - o.pos.z) * Math.min(1, dt * 12); let d = o.th - o.heading; while (d > Math.PI) d -= 6.283; while (d < -Math.PI) d += 6.283; o.heading += d * Math.min(1, dt * 12); o.R.root.rotation.y = o.heading; }
  mp.lastSend -= dt;
  if (mp.lastSend <= 0) { mp.lastSend = 0.05; const p = G.player; ROOM.presence({ x: +p.pos.x.toFixed(2), z: +p.pos.z.toFixed(2), h: +p.heading.toFixed(2), hp: Math.max(0, Math.round(p.hp)), mh: p.maxHp, mv: +(p.moveDir ? Math.min(1, p.moveDir.length()) : 0).toFixed(2), en: Math.round(p.en), ev: mp.ev, hits: mp.hits, rd: mp.round }).catch(() => { }); }
  setBar('#bossHpF', '#bossHpB', o.hp / o.maxHp);
}
function roundOver(iWon) {
  const mp = G.mp; if (!mp || !mp.roundLive) return; mp.roundLive = false;
  mp.score[iWon ? 0 : 1]++; announce(iWon ? 'RONDE MENANG!' : 'RONDE KALAH', iWon ? '#ffb000' : '#ff5a3a');
  $('#hInfo').textContent = `Ronde ${mp.round} · ${mp.score[0]}-${mp.score[1]}`;
  if (mp.score[0] >= 2 || mp.score[1] >= 2) { setTimeout(() => finishOnline(mp.score[0] >= 2), 2200); return; }
  setTimeout(() => {
    if (G.mode !== 'online') return; mp.round++; const p = G.player; const first = mp.me && mp.me.peer < mp.oppPeer;
    p.alive = true; p.hp = p.maxHp; p.en = 0; p.R.revive(); p.pos.set(0, 0, first ? 7 : -7); p.invulnT = 1.5;
    G.opp.alive = true; G.opp.R.revive(); G.opp.hp = G.opp.maxHp; mp.roundLive = true; announce('ROUND ' + mp.round); $('#hInfo').textContent = `Ronde ${mp.round} · ${mp.score[0]}-${mp.score[1]}`;
  }, 3000);
}
function finishOnline(win, why) {
  if (!G.mp || G.mp.state !== 'fight') return; G.mp.state = 'done';
  if (win) { S.stats.pvpWins++; S.coins += 400; S.gems += 5; grantXp(150); checkAch(); sfx('coin'); } else { S.coins += 100; grantXp(50); sfx('lose'); }
  save();
  modal(`<h3 style="color:${win ? 'var(--acc2)' : 'var(--bad)'}">${win ? 'KAMU MENANG!' : 'KAMU KALAH'}</h3><p class="muted">${esc(why || `Skor ${G.mp.score[0]} - ${G.mp.score[1]}`)}</p><div class="li">+${win ? 400 : 100} koin${win ? ' · +5 gem' : ''}</div><button class="btn pri" style="width:100%;margin-top:12px" id="mpDone">Balik ke Lobby</button>`, el => {
    el.querySelector('#mpDone').onclick = () => { closeModal(); const code = G.mp.code; leaveOnline(); G.mode = 'none'; show('mp'); joinOnline(code); };
  });
}
function leaveOnline(keepUi) { try { ROOM && ROOM.leave(); } catch (e) { } try { ROOMNS && G.mp && G.mp.quick && ROOMNS.presence({ qj: null, qm: null, qo: null }); } catch (e) { } ROOM = null; G.mp = null; G.opp = null; if (!keepUi) $('#mpRoom').style.display = 'none'; }

// local 2P
function startLocal() {
  G.mode = 'local'; endBattleScene(); clearWorld();
  const A = buildArena(pick(['factory', 'desert', 'sky'])); resetBattle({ r: A.radius }, []); B.diff = 1; G.boosts = {};
  const all = { def: true, ult: true, parts: 2 };
  spawnPlayer(new THREE.Vector3(0, 0, 6), Math.PI, all); G.player.name = 'P1';
  const pc = D.PRESETS[G.p2pick || 0].cfg;
  G.p2 = makeFighter({ cfg: pc, team: 2, stats: playerStats(pc, S.upg, S.plv), name: 'P2', isPlayer: false, pos: new THREE.Vector3(0, 0, -6), heading: 0, skills: all });
  G.local = { score: [0, 0], round: 1, live: true };
  B.hooks.kill = (t) => {
    if (!G.local.live) return; G.local.live = false; const w = t === G.p2 ? 0 : 1; G.local.score[w]++;
    announce(w === 0 ? 'P1 MENANG RONDE' : 'P2 MENANG RONDE', '#ffb000');
    if (G.local.score[w] >= 2) { setTimeout(() => { sfx('coin'); modal(`<h3>${w === 0 ? 'PLAYER 1' : 'PLAYER 2'} JUARA!</h3><p class="muted">Skor ${G.local.score[0]} - ${G.local.score[1]}</p><div class="row"><button class="btn grow" id="lq">Keluar</button><button class="btn pri grow" id="lr">Rematch</button></div>`, el => { el.querySelector('#lq').onclick = () => { closeModal(); G.mode = 'none'; show('mp'); }; el.querySelector('#lr').onclick = () => { closeModal(); startLocal(); }; }); }, 2000); return; }
    setTimeout(() => { if (G.mode !== 'local') return; G.local.round++; for (const [f, z, h] of [[G.player, 6, Math.PI], [G.p2, -6, 0]]) { f.alive = true; f.hp = f.maxHp; f.en = 0; f.R.revive(); f.pos.set(0, 0, z); f.heading = h; f.invulnT = 1.2; } G.local.live = true; announce('ROUND ' + G.local.round); }, 2600);
  };
  setupHud('local'); $('#hLvl').textContent = 'LOKAL 2P'; $('#hInfo').textContent = '';
  const port = innerWidth < innerHeight; $('#hud2').style.display = port ? 'block' : 'none';
  const r2 = $('#hud2'); r2.querySelector('.sk.def').classList.remove('hide'); r2.querySelector('.sk.ult').classList.remove('hide'); setPartButtons(r2, G.p2);
  $('#bossbar').style.display = port ? 'none' : 'block'; $('#bossName').textContent = 'P2';
  announce('ROUND 1'); musicMode('battle'); G.camPos.set(0, 22, 18);
}

// ================= GARAGE UI =================
const GTABS = [['robot', 'Robot Jadi'], ['head', 'Kepala'], ['body', 'Badan'], ['arms', 'Lengan'], ['legs', 'Kaki'], ['wl', 'Senjata Kiri'], ['wr', 'Senjata Kanan'], ['part', 'Part'], ['color', 'Warna'], ['skin', 'Skin'], ['acc', 'Aksesoris'], ['def', 'Defense'], ['ult', 'Ultimate'], ['upg', 'Upgrade'], ['load', 'Loadout']];
let gTab = 'head';
function renderGarage() {
  refreshTop();
  $('#gTabs').innerHTML = GTABS.map(([k, n]) => `<button class="tab ${k === gTab ? 'on' : ''}" data-t="${k}">${n}</button>`).join('');
  $$('#gTabs .tab').forEach(b => b.onclick = () => { gTab = b.dataset.t; sfx('click'); renderGarage(); });
  const st = playerStats(G.previewCfg || S.cfg), so = playerStats();
  const df = (a, b, f = 0, k = 1) => { const d = (a - b) * k; return Math.abs(d) < 0.01 ? '' : ` <i style="font-style:normal;color:${d > 0 ? 'var(--good)' : 'var(--bad)'}">${d > 0 ? '+' : ''}${d.toFixed(f)}</i>`; };
  $('#gStats').innerHTML = [['HP', st.hp + df(st.hp, so.hp)], ['ATK', st.atk.toFixed(0) + df(st.atk, so.atk)], ['DEF', st.def.toFixed(1) + df(st.def, so.def, 1)], ['SPD', st.spd.toFixed(1) + df(st.spd, so.spd, 1)], ['CRIT', (st.crit * 100).toFixed(0) + '%' + df(st.crit, so.crit, 0, 100)], ['EN', 'x' + st.enGain.toFixed(2)]].map(([a, b]) => `<div>${a}<b>${b}</b></div>`).join('');
  renderTryBar();
  const g = $('#gGrid'); let h = '';
  const card = (cat, item, eq, extra = '') => {
    const own = owns(cat, item.id) || (S.premium && item.premium);
    const price = own ? (eq ? '<span style="color:var(--acc)">DIPAKAI</span>' : 'Pakai') : G.try && G.try.cat === cat && G.try.id === item.id ? '<span style="color:var(--gem)">Tap lagi buat beli</span>' : item.premium && !item.price ? `<span class="dot gem" style="width:14px;height:14px"></span>${item.gems} · atau Premium` : `<span class="dot coin" style="width:14px;height:14px;border-radius:50%"></span>${fmt(item.price)}`;
    const tr = G.try && G.try.cat === cat && G.try.id === item.id;
    return `<button class="card ${eq ? 'eq' : ''} ${own ? '' : 'lock'} ${tr ? 'try' : ''}" data-cat="${cat}" data-id="${item.id}">${tr ? '<span class="tag" style="background:var(--gem)">COBA</span>' : ''}${item.premium ? '<span class="tag p">PASS</span>' : ''}<b>${esc(item.name)}</b>${extra}<span class="price">${price}</span></button>`;
  };
  const stx = p => p.st ? `<small>${Object.entries(p.st).map(([k, v]) => `${k.toUpperCase()} ${v > 0 ? '+' : ''}${k === 'crit' ? Math.round(v * 100) + '%' : v}`).join(' · ') || 'Seimbang'}</small>` : '';
  if (gTab === 'head') h = D.HEADS.map(x => card('head', x, S.cfg.head === x.id, stx(x))).join('');
  if (gTab === 'body') h = D.BODIES.map(x => card('body', x, S.cfg.body === x.id, stx(x))).join('');
  if (gTab === 'arms') h = D.ARMS.map(x => card('arms', x, S.cfg.arms === x.id, stx(x))).join('');
  if (gTab === 'legs') h = D.LEGS.map(x => card('legs', x, S.cfg.legs === x.id, stx(x))).join('');
  if (gTab === 'wl' || gTab === 'wr') h = D.WEAPONS.map(x => card('weapon', x, S.cfg[gTab] === x.id, `<small>${x.kind === 'melee' ? 'Jarak dekat' : 'Tembak'} · DMG x${x.mult} · ${(1 / x.rate).toFixed(1)}/dtk</small>`)).join('');
  if (gTab === 'part') {
    const sk = skillsUnlocked();
    h = `<div class="muted" style="grid-column:1/-1">Pilih sampai 2 part. Tiap part nambah skill. Slot kebuka: ${sk.parts}/2 ${sk.parts < 2 ? '(menang level ' + (sk.parts ? 6 : 4) + ' buat buka)' : ''}</div>` + D.PARTS.map(x => card('part', x, S.cfg.parts.includes(x.id), `<small>${esc(x.skill)}: ${esc(x.desc)} · CD ${x.cd}s</small>`)).join('');
  }
  if (gTab === 'robot') h = `<div class="muted" style="grid-column:1/-1">Robot rakitan lengkap. Beli sekali, semua part-nya jadi punya kamu.</div>` + D.BLUEPRINTS.map(b => { const own = owns('robot', b.id); return `<button class="card ${own ? '' : 'lock'} ${G.try && G.try.type === 'bp' && G.try.id === b.id ? 'try' : ''}" data-bp="${b.id}"><b>${esc(b.name)}</b><small>${esc(D.HEADS.find(x => x.id === b.cfg.head).name)} · ${esc(D.LEGS.find(x => x.id === b.cfg.legs).name)}</small><small>${esc(D.WEAPONS.find(x => x.id === b.cfg.wl).name)} + ${esc(D.WEAPONS.find(x => x.id === b.cfg.wr).name)}</small><span class="price">${own ? 'Pakai' : `<span class="dot coin" style="width:14px;height:14px;border-radius:50%"></span>${fmt(b.price)}`}</span></button>`; }).join('');
  if (gTab === 'acc') h = `<div class="muted" style="grid-column:1/-1">Pasang sampai 3 aksesoris (kosmetik). Tap lagi buat copot.</div>` + D.ACCS.map(x => card('acc', x, (S.cfg.acc || []).includes(x.id), `<small>Slot ${esc(x.slot)}</small>`)).join('');
  if (gTab === 'skin') h = D.SKINS.map(x => card('skin', x, S.cfg.skin === x.id, `${stx(x)}<small>${x.fixed ? 'Warna khusus' : 'Bisa diwarnain'} · tekstur ${esc(x.tex)}</small>`)).join('');
  if (gTab === 'def') h = D.DEFENSES.map(x => card('def', x, S.cfg.def === x.id, `<small>${esc(x.desc)} · CD ${x.cd}s</small>`)).join('');
  if (gTab === 'ult') h = D.ULTS.map(x => card('ult', x, S.cfg.ult === x.id, `<small>${esc(x.desc)}</small>`)).join('');
  if (gTab === 'color') {
    const sw = (k) => `<div class="swatches">${D.COLORS.map(c => `<button class="sw ${S.cfg[k] === c ? 'on' : ''}" style="background:${c}" data-col="${k}" data-c="${c}" aria-label="${c}"></button>`).join('')}</div>`;
    h = `<div style="grid-column:1/-1" class="col">${[['c1', 'Armor utama'], ['c2', 'Rangka'], ['c3', 'Lampu / glow']].map(([k, n]) => `<div><div class="colrow"><span class="grow">${n}</span><input type="color" value="${S.cfg[k]}" data-cc="${k}"></div>${sw(k)}</div>`).join('')}
    <button class="btn sm" id="randCol">Acak warna</button></div>`;
  }
  if (gTab === 'upg') {
    h = D.UPGRADES.map(u => { const l = S.upg[u.id] || 0, cost = upgCost(u, l); return `<div class="upg"><div class="grow"><b>${esc(u.name)}</b> <span class="muted">Lv ${l}/${u.max}</span><div class="muted">+${u.id === 'crit' ? (u.per * 100).toFixed(1) + '% crit' : u.id === 'en' ? Math.round(u.per * 100) + '% energy' : u.per + ' ' + u.id.toUpperCase()} per level</div><div class="pips">${Array.from({ length: u.max }, (_, i) => `<i class="${i < l ? 'on' : ''}"></i>`).join('')}</div></div>${l < u.max ? `<button class="btn sm pri" data-upg="${u.id}">${fmt(cost)}</button>` : '<b>MAX</b>'}</div>`; }).join('');
  }
  if (gTab === 'load') {
    h = `<div style="grid-column:1/-1" class="col"><div class="li"><span class="grow">Nama robot<small>Muncul di atas robot kamu pas tarung</small></span><input class="txt" id="rbName" maxlength="14" value="${esc(S.robotName || '')}" placeholder="${esc(S.name)}" style="width:46%"></div>
    <button class="btn sm" id="randBuild">Acak build dari item yang kamu punya</button>
    ${[0, 1, 2].map(i => { const L = S.loadouts[i]; return `<div class="li"><span class="grow">Slot ${i + 1}<small>${L ? esc(L.name) : 'Kosong'}</small></span><button class="btn sm" data-ls="${i}">Simpan</button>${L ? `<button class="btn sm pri" data-ll="${i}">Pakai</button>` : ''}</div>`; }).join('')}</div>`;
  }
  g.innerHTML = h;
  const rn = $('#rbName'); if (rn) rn.onchange = () => { S.robotName = rn.value.trim().toUpperCase().slice(0, 14); save(); toast('Nama robot disimpan'); };
  const rbd = $('#randBuild'); if (rbd) rbd.onclick = () => { const o = S.owned, c = S.cfg; c.head = pick(o.head); c.body = pick(o.body); c.arms = pick(o.arms); c.legs = pick(o.legs); c.wl = pick(o.weapon); c.wr = pick(o.weapon); c.skin = pick(o.skin); c.def = pick(o.def); c.ult = pick(o.ult); c.parts = [...o.part].sort(() => Math.random() - 0.5).slice(0, 2); c.acc = [...o.acc].sort(() => Math.random() - 0.5).slice(0, 2); c.c1 = pick(D.COLORS); c.c2 = pick(D.COLORS); c.c3 = pick(D.COLORS.slice(4)); save(); rebuildPreview(); renderGarage(); G.preview.attack('R', 'melee', 0.5); };
  g.querySelectorAll('[data-ls]').forEach(b => b.onclick = () => { const i = +b.dataset.ls; S.loadouts[i] = { name: `${D.HEADS.find(x => x.id === S.cfg.head).name} + ${D.WEAPONS.find(x => x.id === S.cfg.wr).name}`, cfg: JSON.parse(JSON.stringify(S.cfg)) }; save(); renderGarage(); toast('Loadout ' + (i + 1) + ' disimpan'); });
  g.querySelectorAll('[data-ll]').forEach(b => b.onclick = () => { const L = S.loadouts[+b.dataset.ll]; if (!L) return; S.cfg = sanitizeCfg(L.cfg); save(); rebuildPreview(); renderGarage(); toast('Loadout dipasang'); });
  g.querySelectorAll('[data-cat]').forEach(b => b.onclick = () => garageClick(b.dataset.cat, b.dataset.id));
  g.querySelectorAll('[data-bp]').forEach(b => b.onclick = () => { const id = b.dataset.bp; if (owns('robot', id) || (G.try && G.try.type === 'bp' && G.try.id === id)) buyBlueprint(id); else startTry({ type: 'bp', id }); });
  g.querySelectorAll('[data-col]').forEach(b => b.onclick = () => { S.cfg[b.dataset.col] = b.dataset.c; save(); rebuildPreview(); renderGarage(); });
  g.querySelectorAll('[data-cc]').forEach(i => i.oninput = () => { S.cfg[i.dataset.cc] = i.value; save(); rebuildPreview(); });
  g.querySelectorAll('[data-upg]').forEach(b => b.onclick = () => { const u = D.UPGRADES.find(x => x.id === b.dataset.upg); const l = S.upg[u.id] || 0, c = upgCost(u, l); if (S.coins < c) { toast('Koin kurang'); return; } S.coins -= c; S.upg[u.id] = l + 1; sfx('upgrade'); save(); checkAch(); renderGarage(); });
  const rc = $('#randCol'); if (rc) rc.onclick = () => { S.cfg.c1 = pick(D.COLORS); S.cfg.c2 = pick(D.COLORS); S.cfg.c3 = pick(D.COLORS.slice(4)); save(); rebuildPreview(); renderGarage(); };
}
const upgCost = (u, l) => Math.round(u.base * Math.pow(l + 1, 1.45));
function buyBlueprint(id) {
  const bp = D.BLUEPRINTS.find(b => b.id === id); const own = owns('robot', id);
  const apply = () => { const c = bp.cfg; const map = [['head', c.head], ['body', c.body], ['arms', c.arms], ['legs', c.legs], ['weapon', c.wl], ['weapon', c.wr], ['def', c.def], ['ult', c.ult], ['skin', c.skin], ...c.parts.map(p => ['part', p]), ...(c.acc || []).map(a => ['acc', a])];
    for (const [k, v] of map) if (!owns(k, v)) S.owned[k].push(v); if (!owns('robot', id)) S.owned.robot.push(id); S.cfg = JSON.parse(JSON.stringify(c)); G.try = null; G.previewCfg = null; save(); rebuildPreview(); renderGarage(); G.preview.attack('R', 'melee', 0.5); };
  if (own) { apply(); toast(bp.name + ' dipasang'); return; }
  modal(`<h3>${esc(bp.name)}</h3><p class="muted">Dapet semua part robot ini: kepala, badan, kaki, 2 senjata, part, aksesoris, skill.</p><div class="row"><button class="btn grow" id="bp0">Batal</button><button class="btn pri grow" id="bp1">${fmt(bp.price)} koin</button></div>`, el => {
    el.querySelector('#bp0').onclick = closeModal;
    el.querySelector('#bp1').onclick = () => { if (S.coins < bp.price) { toast('Koin kurang'); return; } S.coins -= bp.price; closeModal(); sfx('level'); apply(); toast('Robot ' + bp.name + ' kebeli!'); };
  });
}
const LISTS = () => ({ acc: D.ACCS, head: D.HEADS, body: D.BODIES, arms: D.ARMS, legs: D.LEGS, weapon: D.WEAPONS, part: D.PARTS, skin: D.SKINS, def: D.DEFENSES, ult: D.ULTS });
function applyTo(c, cat, id) {
  if (cat === 'weapon') c[gTab === 'wl' ? 'wl' : 'wr'] = id;
  else if (cat === 'acc') { c.acc = c.acc || []; const i = c.acc.indexOf(id); if (i >= 0) c.acc.splice(i, 1); else { c.acc.push(id); if (c.acc.length > 3) c.acc.shift(); } }
  else if (cat === 'part') { const i = c.parts.indexOf(id); if (i >= 0) c.parts.splice(i, 1); else { c.parts.push(id); if (c.parts.length > 2) c.parts.shift(); } }
  else c[cat] = id;
  return c;
}
function startTry(t) {
  G.try = t;
  G.previewCfg = t.type === 'bp' ? JSON.parse(JSON.stringify(D.BLUEPRINTS.find(b => b.id === t.id).cfg)) : applyTo(JSON.parse(JSON.stringify(S.cfg)), t.cat, t.id);
  sfx('click'); rebuildPreview(); renderGarage(); G.preview.attack('R', 'melee', 0.5);
}
function clearTry(rebuild = true) { G.try = null; G.previewCfg = null; if (rebuild && G.preview) { rebuildPreview(); renderGarage(); } }
function renderTryBar() {
  const bar = $('#tryBar'); const t = G.try;
  if (!t || curScreen !== 'garage') { bar.style.display = 'none'; return; }
  const it = t.type === 'bp' ? D.BLUEPRINTS.find(b => b.id === t.id) : LISTS()[t.cat].find(x => x.id === t.id);
  const price = it.premium && !it.price ? `${it.gems} gem` : `${fmt(it.price)} koin`;
  $('#tryName').textContent = 'Lagi nyoba: ' + it.name; $('#tryBuy').textContent = 'Beli · ' + price; bar.style.display = 'flex';
  $('#tryBuy').onclick = () => { const tt = G.try; if (tt.type === 'bp') { buyBlueprint(tt.id); return; } buyItem(tt.cat, tt.id, () => { clearTry(false); equip(tt.cat, tt.id); }); };
  $('#tryX').onclick = () => clearTry();
}
function buyItem(cat, id, done) {
  const it = LISTS()[cat].find(x => x.id === id);
  if (it.premium && !it.price) {
    modal(`<h3>${esc(it.name)}</h3><p class="muted">Item eksklusif Iron Pass. Beli pakai ${it.gems} gem, atau ambil Premium buat dapet semua.</p><div class="row"><button class="btn grow" id="g1">Batal</button><button class="btn blue grow" id="g2">${it.gems} gem</button><button class="btn gold grow" id="g3">Premium</button></div>`, el => {
      el.querySelector('#g1').onclick = closeModal; el.querySelector('#g3').onclick = () => { closeModal(); clearTry(false); show('premium'); };
      el.querySelector('#g2').onclick = () => { if (S.gems < it.gems) { toast('Gem kurang'); return; } S.gems -= it.gems; S.owned[cat].push(id); closeModal(); sfx('coin'); toast(`Kebeli: ${it.name}`); done(); };
    }); return;
  }
  if (S.coins < it.price) { toast(`Koin kurang (${fmt(it.price)})`); return; }
  S.coins -= it.price; S.owned[cat].push(id); sfx('buy'); toast(`Kebeli: ${it.name}`); done();
}
function garageClick(cat, id) {
  const it = LISTS()[cat].find(x => x.id === id); const own = owns(cat, id) || (S.premium && it.premium);
  if (!own) { if (G.try && G.try.cat === cat && G.try.id === id) { $('#tryBuy').click(); return; } startTry({ type: 'item', cat, id }); return; }
  clearTry(false); equip(cat, id);
}
function equip(cat, id) {
  applyTo(S.cfg, cat, id);
  save(); rebuildPreview(); renderGarage(); G.preview.attack('R', 'melee', 0.5); sfx('equip');
}
// ================= SHOP =================
let sTab = 'item';
function renderShop() {
  refreshTop();
  const tabs = [['item', 'Item'], ['crate', 'Peti'], ['skin', 'Skin Gem'], ['gem', 'Tukar Gem']];
  $('#sTabs').innerHTML = tabs.map(([k, n]) => `<button class="tab ${k === sTab ? 'on' : ''}" data-t="${k}">${n}</button>`).join('');
  $$('#sTabs .tab').forEach(b => b.onclick = () => { sTab = b.dataset.t; renderShop(); });
  let h = '';
  if (sTab === 'item') h = Object.entries(D.ITEMS).filter(([k]) => k !== 'crate').map(([k, it]) => `<button class="card" data-buy="${k}"><b>${esc(it.name)}</b><small>${esc(it.desc)}</small><small>Punya: ${S.items[k] || 0}</small><span class="price"><span class="dot coin" style="width:14px;height:14px;border-radius:50%"></span>${fmt(it.price)}</span></button>`).join('')
    + `<button class="card" data-buy="bundle"><span class="tag">HEMAT</span><b>Paket Tempur</b><small>5 Repair Kit + 3 Energy Cell + 1 Revive</small><span class="price"><span class="dot coin" style="width:14px;height:14px;border-radius:50%"></span>1.400</span></button>`;
  if (sTab === 'crate') h = `<button class="card" data-buy="crate"><b>Mystery Crate</b><small>Isi random: koin, gem, item, atau part gratis</small><small>Punya: ${S.items.crate}</small><span class="price"><span class="dot gem" style="width:14px;height:14px"></span>30</span></button>
    <button class="card" data-buy="crate5"><span class="tag">x5</span><b>5 Mystery Crate</b><small>Diskon 20%</small><span class="price"><span class="dot gem" style="width:14px;height:14px"></span>120</span></button>
    <button class="card" data-act="inv"><b>Buka Peti</b><small>Buka peti yang kamu punya</small><span class="price">Inventori</span></button>`;
  if (sTab === 'skin') h = D.SKINS.filter(s => s.premium).map(s => `<button class="card ${owns('skin', s.id) || S.premium ? 'eq' : ''}" data-skin="${s.id}"><span class="tag p">PASS</span><b>${esc(s.name)}</b><small>${owns('skin', s.id) || S.premium ? 'Udah punya' : 'Skin eksklusif'}</small><span class="price"><span class="dot gem" style="width:14px;height:14px"></span>${s.gems}</span></button>${owns('skin', s.id) || S.premium ? '' : `<button class="card" data-tryskin="${s.id}" style="min-height:0"><b>Coba ${esc(s.name)}</b><small>Liat di robot kamu dulu</small></button>`}`).join('');
  if (sTab === 'gem') h = [[20, 800], [50, 2200], [120, 6000]].map(([g, c]) => `<button class="card" data-ex="${g},${c}"><b>${fmt(c)} koin</b><small>Tukar ${g} gem</small><span class="price"><span class="dot gem" style="width:14px;height:14px"></span>${g}</span></button>`).join('') + `<div class="muted" style="grid-column:1/-1">Gem didapat dari boss, pencapaian, daily, spin, peti, dan Premium.</div>`;
  $('#sGrid').innerHTML = h;
  $$('#sGrid [data-buy]').forEach(b => b.onclick = () => {
    const k = b.dataset.buy;
    if (k === 'bundle') { if (S.coins < 1400) return toast('Koin kurang'); S.coins -= 1400; S.items.repair += 5; S.items.cell += 3; S.items.revive += 1; }
    else if (k === 'crate') { if (S.gems < 30) return toast('Gem kurang'); S.gems -= 30; S.items.crate++; }
    else if (k === 'crate5') { if (S.gems < 120) return toast('Gem kurang'); S.gems -= 120; S.items.crate += 5; }
    else { const it = D.ITEMS[k]; if (S.coins < it.price) return toast('Koin kurang'); S.coins -= it.price; S.items[k]++; }
    sfx('buy'); toast('Kebeli!'); save(); renderShop();
  });
  $$('#sGrid [data-skin]').forEach(b => b.onclick = () => { const s = D.SKINS.find(x => x.id === b.dataset.skin); if (owns('skin', s.id) || S.premium) { S.cfg.skin = s.id; save(); toast('Skin dipasang'); return; } if (S.gems < s.gems) return toast('Gem kurang'); S.gems -= s.gems; S.owned.skin.push(s.id); S.cfg.skin = s.id; sfx('coin'); save(); renderShop(); toast('Skin kebeli & dipasang'); });
  $$('#sGrid [data-tryskin]').forEach(b => b.onclick = () => { gTab = 'skin'; show('garage'); startTry({ type: 'item', cat: 'skin', id: b.dataset.tryskin }); });
  $$('#sGrid [data-ex]').forEach(b => b.onclick = () => { const [g, c] = b.dataset.ex.split(',').map(Number); if (S.gems < g) return toast('Gem kurang'); S.gems -= g; S.coins += c; sfx('coin'); save(); renderShop(); });
}

// ================= PREMIUM =================
function renderPremium() {
  const perks = ['Semua 7 skin premium (Gold, Chrome, Magma, Carbon, Stealth, Grate, Ghost)', 'Kepala eksklusif Death Skull + aksesoris Gold Crown & War Banner', 'Bonus 10.000 koin + 500 gem', '10x semua item (Repair, Energy, Power, XP, Magnet, Revive)', '10 Mystery Crate', 'Koin x2 permanen di semua mode', 'Badge PASS emas di nama'];
  $('#premPerks').innerHTML = perks.map(p => `<div class="perk"><svg class="ic"><use href="#i-crown"/></svg><span>${p}</span></div>`).join('');
  const b = $('#premBuy'); b.disabled = S.premium; b.textContent = S.premium ? 'Udah Premium' : 'Beli Iron Pass · Rp16.000';
  b.onclick = () => modal(`<h3>Konfirmasi (Demo)</h3><div class="li"><span class="grow">Iron Pass</span><b>Rp16.000</b></div><p class="muted">Ini simulasi. Belum ada payment gateway, jadi nggak ada uang yang ditarik. Buat versi rilis perlu disambung ke Midtrans, Xendit, atau Google Play Billing.</p><div class="row"><button class="btn grow" id="pc0">Batal</button><button class="btn gold grow" id="pc1">Bayar (simulasi)</button></div>`, el => {
    el.querySelector('#pc0').onclick = closeModal;
    el.querySelector('#pc1').onclick = () => {
      S.premium = true; S.coins += 10000; S.gems += 500; for (const k of ['repair', 'cell', 'power', 'xp', 'magnet', 'revive']) S.items[k] += 10; S.items.crate += 10;
      for (const s of D.SKINS) if (s.premium && !owns('skin', s.id)) S.owned.skin.push(s.id); if (!owns('head', 'skull')) S.owned.head.push('skull'); for (const a of D.ACCS) if (a.premium && !owns('acc', a.id)) S.owned.acc.push(a.id);
      save(); closeModal(); sfx('level'); explosion(new THREE.Vector3(0, 1, 0), 1.5, '#ffd45a'); toast('Iron Pass aktif! Semua skin kebuka'); renderPremium(); checkAch();
    };
  });
}

// ================= DAILY / SPIN / MISSIONS / ACH / INV / SETTINGS =================
function openDaily() {
  const t = today(); const y = new Date(Date.now() - 864e5).toISOString().slice(0, 10);
  const can = S.daily.last !== t; const next = can ? (S.daily.last === y ? S.daily.streak % 7 + 1 : 1) : S.daily.streak;
  modal(`<h3>Hadiah Harian</h3><div class="muted">Login tiap hari, makin lama makin gede</div><div class="lvgrid" style="grid-template-columns:repeat(7,minmax(0,1fr));margin:10px 0">${D.DAILY.map((v, i) => `<div class="lv ${i + 1 < next || (!can && i + 1 === next) ? '' : i + 1 === next ? 'cur' : 'lock'}" style="font-size:12px;aspect-ratio:.75">H${i + 1}<span class="st" style="font-size:11px;height:auto">${i === 3 || i === 6 ? v + ' gem' : v}</span></div>`).join('')}</div>
  <button class="btn pri" style="width:100%" id="dc" ${can ? '' : 'disabled'}>${can ? 'Ambil' : 'Udah diambil, balik besok'}</button>`, el => {
    el.querySelector('#dc').onclick = () => { const v = D.DAILY[next - 1]; if (next === 4 || next === 7) S.gems += v; else S.coins += v; S.daily = { last: t, streak: next }; if (next === 7) S.items.crate++; sfx('coin'); save(); closeModal(); toast(`Hari ${next}: +${v} ${next === 4 || next === 7 ? 'gem' : 'koin'}`); };
  });
}
function openSpin() {
  const free = S.spinDay !== today(); const segs = D.SPIN; const cols = ['#ff6a13', '#2a2f35', '#ffb000', '#3a4048', '#5ad1ff', '#2a2f35', '#c03fd1', '#3a4048'];
  const grad = segs.map((s, i) => `${cols[i]} ${i * 45}deg ${(i + 1) * 45}deg`).join(',');
  modal(`<h3>Lucky Spin</h3><div class="wheelptr"></div><div class="wheel" id="wh" style="background:conic-gradient(${grad})">${segs.map((s, i) => `<div style="position:absolute;left:50%;top:50%;transform:rotate(${i * 45 + 22.5}deg) translateY(-88px) translateX(-50%);font-size:11px;white-space:nowrap;text-shadow:0 1px 2px #000;transform-origin:0 0">${esc(s.label)}</div>`).join('')}</div>
  <button class="btn ${free ? 'pri' : 'blue'}" style="width:100%" id="sp">${free ? 'Spin Gratis' : 'Spin · 30 gem'}</button>`, el => {
    el.querySelector('#sp').onclick = e => {
      if (!free && S.gems < 30) { toast('Gem kurang'); return; } if (free) S.spinDay = today(); else S.gems -= 30;
      e.target.disabled = true; const i = (Math.random() * segs.length) | 0; const s = segs[i];
      el.querySelector('#wh').style.transform = `rotate(${360 * 5 + (360 - (i * 45 + 22.5))}deg)`; sfx('spin');
      setTimeout(() => { if (s.t === 'coins') S.coins += s.v; else if (s.t === 'gems') S.gems += s.v; else S.items[s.v]++; save(); sfx('buy'); toast('Dapet ' + s.label + '!'); closeModal(); }, 3300);
    };
  });
}
function ensureMissions() { if (S.missions.day !== today()) S.missions = { day: today(), prog: {}, claimed: {} }; }
function openMissions() {
  ensureMissions();
  modal(`<h3>Misi Harian</h3><div class="list">${D.MISSIONS.map(m => { const p = Math.min(m.goal, S.missions.prog[m.key] || 0); const done = p >= m.goal, cl = S.missions.claimed[m.id]; return `<div class="li"><span class="grow">${esc(m.name)}<small>${fmt(p)} / ${fmt(m.goal)} · ${m.coins} koin</small></span>${cl ? '<b>✓</b>' : `<button class="btn sm ${done ? 'pri' : ''}" data-m="${m.id}" ${done ? '' : 'disabled'}>Ambil</button>`}</div>`; }).join('')}</div><p class="muted">Reset tiap hari.</p>`, el => {
    el.querySelectorAll('[data-m]').forEach(b => b.onclick = () => { const m = D.MISSIONS.find(x => x.id === b.dataset.m); S.missions.claimed[m.id] = 1; S.coins += m.coins; sfx('coin'); save(); openMissions(); });
  });
}
function openAch() {
  modal(`<h3>Pencapaian</h3><div class="muted">${Object.keys(S.ach).length} / ${D.ACHIEVEMENTS.length}</div><div class="list" style="margin-top:8px">${D.ACHIEVEMENTS.map(a => `<div class="li" style="${S.ach[a.id] ? '' : 'opacity:.55'}"><svg class="ic" style="color:${S.ach[a.id] ? 'var(--acc2)' : '#777'}"><use href="#i-trophy"/></svg><span class="grow">${esc(a.name)}<small>${esc(a.desc)}</small></span><b>${a.gems} gem</b></div>`).join('')}</div>`);
}
function openInv() {
  modal(`<h3>Inventori</h3><div class="list">${Object.entries(D.ITEMS).map(([k, it]) => `<div class="li"><span class="grow">${esc(it.name)}<small>${esc(it.desc)}</small></span><b>x${S.items[k] || 0}</b>${k === 'crate' && S.items.crate > 0 ? '<button class="btn sm pri" id="openCrate">Buka</button>' : ''}</div>`).join('')}</div>
  <div class="muted" style="margin-top:8px">Statistik: ${fmt(S.stats.kills)} robot hancur · ${fmt(S.stats.wins)} menang · combo terbaik ${S.stats.bestCombo} · ${fmt(S.stats.dmg)} damage</div>`, el => {
    const b = el.querySelector('#openCrate'); if (b) b.onclick = () => { S.items.crate--; const msg = openCrate(); save(); sfx('buy'); toast(msg); openInv(); };
  });
}
function openCrate() {
  const r = Math.random();
  if (r < 0.45) { const c = Math.round(rnd(300, 1500)); S.coins += c; return `Crate: +${fmt(c)} koin`; }
  if (r < 0.65) { const g = Math.round(rnd(10, 50)); S.gems += g; return `Crate: +${g} gem`; }
  if (r < 0.88) { const it = pick(['repair', 'cell', 'power', 'xp', 'magnet', 'revive']); const n = 2 + ((Math.random() * 2) | 0); S.items[it] += n; return `Crate: ${n}x ${D.ITEMS[it].name}`; }
  const pools = [['head', D.HEADS], ['body', D.BODIES], ['legs', D.LEGS], ['weapon', D.WEAPONS], ['part', D.PARTS]].flatMap(([c, l]) => l.filter(x => !x.premium && !owns(c, x.id)).map(x => [c, x]));
  if (!pools.length) { S.gems += 60; return 'Crate: +60 gem'; }
  const [c, x] = pick(pools); S.owned[c].push(x.id); return `Crate JACKPOT: ${x.name} gratis!`;
}
function openSettings() {
  const st = S.settings;
  modal(`<h3>Pengaturan</h3>
  <div class="muted">Grafis</div><div class="seg" id="sQ">${['xlow', 'low', 'med', 'high'].map(q => `<button class="${st.q === q ? 'on' : ''}" data-v="${q}">${{ xlow: 'Super Ringan', low: 'Ringan', med: 'Sedang', high: 'Tinggi' }[q]}</button>`).join('')}</div>
  <div class="muted" style="font-size:12px;margin-top:4px">Super Ringan: resolusi rendah, tanpa bayangan, glow, dan detail tekstur, 30 FPS. Buat HP kentang.</div>
  <div class="muted" style="margin-top:10px">Kesulitan</div><div class="seg" id="sD">${['easy', 'normal', 'hard'].map(q => `<button class="${st.diff === q ? 'on' : ''}" data-v="${q}">${{ easy: 'Gampang', normal: 'Normal', hard: 'Susah' }[q]}</button>`).join('')}</div>
  <div class="li" style="margin-top:10px"><span class="grow">Volume</span><input type="range" min="0" max="1" step="0.05" value="${st.vol}" id="sV" style="width:50%"></div>
  <label class="li"><span class="grow">Musik</span><input type="checkbox" id="sM" ${st.music ? 'checked' : ''}></label>
  <div class="muted" style="margin-top:10px">Ukuran joystick</div><div class="seg" id="sJ">${['s', 'm', 'l'].map(q => `<button class="${st.joy === q ? 'on' : ''}" data-v="${q}">${{ s: 'Kecil', m: 'Sedang', l: 'Besar' }[q]}</button>`).join('')}</div>
  <label class="li" style="margin-top:8px"><span class="grow">Mode kidal (kontrol dibalik)</span><input type="checkbox" id="sL" ${st.lefty ? 'checked' : ''}></label>
  <label class="li"><span class="grow">Hemat baterai (30 FPS)</span><input type="checkbox" id="sF" ${st.fps30 ? 'checked' : ''}></label>
  <label class="li"><span class="grow">Efek glow (bloom)</span><input type="checkbox" id="sB" ${st.bloom !== false ? 'checked' : ''}></label>
  <label class="li"><span class="grow">Getar kamera</span><input type="checkbox" id="sS" ${st.shake ? 'checked' : ''}></label>
  <label class="li"><span class="grow">Angka damage</span><input type="checkbox" id="sN" ${st.dmg ? 'checked' : ''}></label>
  <div class="li"><span class="grow">Nama pilot</span><input class="txt" id="sName" maxlength="12" value="${esc(S.name)}" style="width:50%"></div>
  <p class="muted">Keyboard: WASD/panah gerak, J/Spasi serang, Shift dodge roll, K defense, L ultimate, U/I part, O repair kit, P energy cell, Tab ganti target lock, B auto battle, T emote. Esc pause. Free roam: Q/E putar kamera, Z/X zoom, scroll mouse zoom.</p><p class="muted">Icon dari game-icons.net (Lorc, Delapouite, sbed, guard13007) lisensi CC BY 3.0. Tekstur & HDRI dari Poly Haven (CC0) dan contoh three.js.</p>
  <button class="btn sm" id="sTut" style="width:100%;margin:6px 0">Main Tutorial Lagi</button>
  <div class="row"><button class="btn sm" id="sReset">Reset Data</button><div class="grow"></div><button class="btn pri" id="sOk">Simpan</button></div>`, el => {
    el.querySelectorAll('#sQ button').forEach(b => b.onclick = () => { const was = st.q; st.q = b.dataset.v; el.querySelectorAll('#sQ button').forEach(x => x.classList.toggle('on', x === b)); setQuality(st.q); save(); if ((was === 'xlow') !== (st.q === 'xlow')) { if (G.mode === 'garage') { G.mode = 'none'; enterGarageScene(); } toast(G.player ? 'Detail tekstur berubah di battle berikutnya' : 'Grafis diterapin'); } });
    el.querySelectorAll('#sD button').forEach(b => b.onclick = () => { st.diff = b.dataset.v; el.querySelectorAll('#sD button').forEach(x => x.classList.toggle('on', x === b)); B.diff = { easy: 0.6, normal: 1, hard: 1.45 }[st.diff]; save(); });
    el.querySelector('#sV').oninput = e => { st.vol = +e.target.value; setVolume(st.vol); };
    el.querySelector('#sM').onchange = e => { st.music = e.target.checked; setMusic(st.music); };
    el.querySelector('#sS').onchange = e => { st.shake = e.target.checked; };
    el.querySelectorAll('#sJ button').forEach(b => b.onclick = () => { st.joy = b.dataset.v; el.querySelectorAll('#sJ button').forEach(x => x.classList.toggle('on', x === b)); applyCtlPrefs(); save(); });
    el.querySelector('#sL').onchange = e => { st.lefty = e.target.checked; applyCtlPrefs(); save(); };
    el.querySelector('#sF').onchange = e => { st.fps30 = e.target.checked; save(); };
    el.querySelector('#sB').onchange = e => { st.bloom = e.target.checked; C.bloomOn = st.bloom; C.bloom = st.bloom && st.q !== 'low'; save(); };
    el.querySelector('#sN').onchange = e => { st.dmg = e.target.checked; $('#fx').style.display = st.dmg ? '' : 'none'; };
    el.querySelector('#sTut').onclick = () => { closeModal(); B.paused = false; startTutorial(); };
    el.querySelector('#sOk').onclick = () => { S.name = (el.querySelector('#sName').value.trim() || 'PILOT').toUpperCase().slice(0, 12); save(); closeModal(); if (B.paused && G.mode !== 'garage') openPause(); };
    let armed = false; el.querySelector('#sReset').onclick = e => { if (!armed) { armed = true; e.target.textContent = 'Yakin? Tekan lagi'; return; } S = DEF(); save(); closeModal(); location.reload(); };
  });
}


function teleport() {
  const R = G.roam; if (!R || R.pad < 0 || !G.player) return; const pads = R.W.pads; const to = pads[(R.pad + 1) % pads.length];
  burst(G.player.pos.clone().setY(1), { n: 20, color: '#3fd07a', speed: 5, size: 0.4, life: 0.5, grav: -3 }); G.player.pos.set(to.x + 2.2, 0, to.z); G.camPos.set(to.x, 30, to.z + 5);
  burst(G.player.pos.clone().setY(1), { n: 20, color: '#3fd07a', speed: 5, size: 0.4, life: 0.5, grav: -3 }); sfx('shield'); toast('Teleport!');
}
function lavaTick(dt) {
  if (!G.level || G.level.theme !== 'lava' || G.ended || cineOn() || (G.mp && G.mp.coop && !G.mp.coop.host)) return;
  G.lavaT = (G.lavaT ?? 6) - dt; if (G.lavaT > 0) return; G.lavaT = rnd(4.5, 7);
  for (let i = 0; i < 2; i++) { const a = Math.random() * 6.28, r = rnd(3, 13); const pos = new THREE.Vector3(Math.cos(a) * r, 0, Math.sin(a) * r);
    telCircle(pos, 2.2, 1.4, () => { explosion(pos.clone().setY(0.4), 1.1, '#ff5a1a'); sfx('boom'); hazard(pos, 2.2, 0.12); }, '#ff5a1a'); }
}
// ================= PROFILE / CODEX =================
function openProfile() {
  const st = S.stats, b = S.best || {}; const titles = D.ACHIEVEMENTS.filter(a => S.ach[a.id]);
  const rows = [['Pilot level', S.plv], ['Campaign', Math.min(50, S.level - 1) + ' / 50'], ['Bintang', Object.values(S.stars).reduce((a, c) => a + c, 0)], ['Robot hancur', st.kills], ['Menang level', st.wins], ['Total damage', st.dmg], ['Combo terbaik', st.bestCombo], ['Peti dibuka', st.chests], ['Menang PvP', st.pvpWins], ['Menang co-op', st.coopWins], ['Dodge', st.dodges], ['Wave survival terbaik', b.wave || 0], ['Boss Rush terbaik', b.rush ? fmtT(b.rush) : '-'], ['Bounty selesai', st.bounties]];
  modal(`<h3>${esc(S.name)}${S.premium ? ' <span class="prem-badge">PASS</span>' : ''}</h3><div class="muted">${S.title ? 'Gelar: ' + esc(S.title) : 'Belum pake gelar'}</div>
  <div class="stats" style="grid-template-columns:repeat(2,minmax(0,1fr));margin:10px 0">${rows.map(([a, v]) => `<div>${a}<b>${typeof v === 'number' ? fmt(v) : esc(v)}</b></div>`).join('')}</div>
  <div class="muted">Pilih gelar (dari pencapaian)</div><div class="list" style="margin-top:6px">${titles.length ? titles.map(a => `<button class="li" data-ti="${a.id}" style="${S.title === a.name ? 'border-color:var(--acc)' : ''}"><span class="grow">${esc(a.name)}</span>${S.title === a.name ? '<b>DIPAKAI</b>' : ''}</button>`).join('') : '<div class="muted">Buka pencapaian dulu buat dapet gelar</div>'}</div>`, el => {
    el.querySelectorAll('[data-ti]').forEach(b2 => b2.onclick = () => { const a = D.ACHIEVEMENTS.find(x => x.id === b2.dataset.ti); S.title = S.title === a.name ? '' : a.name; save(); openProfile(); });
  });
}
const BOSS_INFO = { 10: 'Lompat & banting area, nabrak lurus, hujan roket. Lari keluar lingkaran merah.', 20: 'Super cepet: dash 3x berturut, puter pedang. Roll pas dia mau nabrak.', 30: 'Hujan meteor & EMP yang bikin stun. Pake shield pas lingkaran biru.', 40: 'Laser nyapu, roket, panggil anak buah. Jaga jarak dari garis laser.', 50: 'Semua jurus boss lain digabung. Ambil repair orb, simpen ultimate.' };
function openCodex() {
  const bosses = Object.entries(D.BOSSES).map(([k, b]) => { const seen = S.level > +k; return `<div class="li" style="${seen ? '' : 'opacity:.5'}"><svg class="ic"><use href="#i-codex"/></svg><span class="grow">${seen ? esc(b.name) : '???'}<small>Boss level ${k} · ${seen ? esc(BOSS_INFO[k]) : 'Kalahin buat buka info'}</small></span></div>`; }).join('');
  const elites = Object.entries(D.MINIBOSS).map(([k, id]) => { const bp = D.BLUEPRINTS.find(x => x.id === id); const seen = S.level > +k; return `<div class="li" style="${seen ? '' : 'opacity:.5'}"><span class="grow">${seen ? 'ELITE ' + esc(bp.name) : '???'}<small>Level ${k} · ${seen ? esc(D.WEAPONS.find(w => w.id === bp.cfg.wl).name) + ' + ' + esc(D.WEAPONS.find(w => w.id === bp.cfg.wr).name) : 'Belum ketemu'}</small></span></div>`; }).join('');
  modal(`<h3>Codex Robot</h3><div class="muted">Info boss & robot elite yang udah kamu lawan</div><div class="list" style="margin-top:8px">${bosses}${elites}</div>`);
}
// ================= TUTORIAL =================
const fine = () => matchMedia('(hover:hover) and (pointer:fine)').matches;
const TUT = [
  { t: 'Geser joystick kiri buat jalan', k: 'WASD', sel: '#ctl1 .joy', done: T => T.moved - T.b.moved > 5 },
  { t: 'Tahan tombol oranye buat nyerang robot latihan', k: 'J / Spasi', sel: '#ctl1 .sk.atk', done: T => T.hits - T.b.hits >= 4 },
  { t: 'Tekan ROLL buat guling ngehindar, kebal sebentar', k: 'Shift', sel: '#ctl1 .sk.dodge', done: T => T.dodges > T.b.dodges },
  { t: 'Tekan DEF buat pasang shield, damage jadi kecil', k: 'K', sel: '#ctl1 .sk.def', done: T => T.defs > T.b.defs },
  { t: 'Energy kamu penuh! Tekan ULT buat jurus pamungkas', k: 'L', sel: '#ctl1 .sk.ult', start: () => { G.player.en = 100; }, done: T => T.ults > T.b.ults },
  { t: 'Lingkaran merah = serangan musuh. Keluar dari lingkaran sebelum penuh!', k: '', sel: null, start: T => tutCircle(T), done: T => T.dodged > T.b.dodged },
  { t: 'Musuh kadang jatuhin power-up. Ambil yang bersinar itu!', k: '', sel: null, start: () => dropPickup(G.player.pos.clone().add(new THREE.Vector3(3, 0, -2))), done: T => S.stats.pickups > T.pick0 },
  { t: 'Kamera ngunci ke musuh. Tombol crosshair buat ganti target', k: 'Tab', sel: '#lockBtn', btn: 'Ngerti', done: T => T.next },
  { t: 'Tombol kunci perak di kiri bawah: Repair Kit buat isi HP, Energy Cell buat isi energy', k: 'O / P', sel: '#itemBtns', btn: 'Ngerti', done: T => T.next },
  { t: 'Mantap! Kamu siap tarung. Kalahin robot latihan buat lulus!', k: '', sel: null, start: T => { T.dummy.hp = Math.min(T.dummy.hp, 120); }, done: T => T.dummyDead },
];
function startTutorial() {
  G.mode = 'tutorial'; endBattleScene(); clearWorld(); G.boosts = {}; G.ended = false;
  const A = buildArena('factory'); resetBattle({ r: A.radius }, []); commonHooks(); setupBarrels(A);
  spawnPlayer(new THREE.Vector3(0, 0, 6), Math.PI, { def: true, ult: true, parts: 0 });
  const T = G.tut = { i: -1, moved: 0, hits: 0, dodges: 0, defs: 0, ults: 0, dodged: 0, next: false, dummyDead: false, last: G.player.pos.clone(), pick0: S.stats.pickups };
  const mkDummy = () => { const d = spawnEnemy(1, new THREE.Vector3(0, 0, -4), { heading: 0, cfg: { head: 'visor', body: 'standard', arms: 'standard', legs: 'biped', wl: 'fist', wr: 'fist', parts: [], skin: 'rust', c1: '#c9a66b', c2: '#3b4148', c3: '#ffb000' }, xp: 0, coins: 0 }); d.ai = null; d.name = 'ROBOT LATIHAN'; d.maxHp = d.hp = 900; d.atk = 4; return d; };
  T.dummy = mkDummy();
  const dealt = B.hooks.dealt; B.hooks.dealt = (d, c) => { dealt(d, c); T.hits++; };
  const dg = B.hooks.dodged; B.hooks.dodged = () => { dg(); T.dodges++; };
  const ul = B.hooks.ult; B.hooks.ult = u => { ul(u); T.ults++; };
  B.hooks.kill = t => { if (t === T.dummy) { if (T.i >= TUT.length - 1) { T.dummyDead = true; } else setTimeout(() => { if (G.mode === 'tutorial') T.dummy = mkDummy(); }, 1500); } if (t === G.player) setTimeout(() => { if (G.mode !== 'tutorial') return; const p = G.player; p.alive = true; p.hp = p.maxHp; p.R.revive(); p.invulnT = 2; }, 1500); };
  setupHud('campaign'); $('#hLvl').textContent = 'TUTORIAL'; $('#hInfo').textContent = 'Latihan dasar'; $('#lockBtn').style.display = '';
  $('#tut').style.display = 'block'; musicMode('menu'); G.camPos.set(0, 20, 22); tutNext();
}
function tutCircle(T) { const p = G.player.pos.clone(); telCircle(p, 2.6, 2.2, () => { explosion(p.clone().setY(0.3), 1, '#ff5a1a'); sfx('boom'); if (G.player.pos.distanceTo(p) < 2.6 + G.player.radius && G.player.invulnT <= 0) { hazard(p, 2.6, 0.08); toast('Kena! Coba lagi, lari keluar lingkaran'); setTimeout(() => G.tut && G.tut.i === 5 && tutCircle(T), 900); } else T.dodged++; }); }
function tutNext() {
  const T = G.tut; T.i++; T.next = false; T.b = { moved: T.moved, hits: T.hits, dodges: T.dodges, defs: T.defs, ults: T.ults, dodged: T.dodged };
  if (T.i >= TUT.length) { tutFinish(); return; }
  const st = TUT[T.i]; st.start && st.start(T);
  $('#tutStep').textContent = `Langkah ${T.i + 1} / ${TUT.length}`; $('#tutText').textContent = st.t;
  $('#tutKey').textContent = fine() && st.k ? 'Keyboard: ' + st.k : '';
  $('#tutOk').style.display = st.btn ? '' : 'none'; $('#tutOk').textContent = st.btn || 'Ngerti';
  sfx('ui');
}
function tutTick(dt) {
  const T = G.tut; if (!T || T.i < 0 || T.i >= TUT.length) return; const p = G.player;
  T.moved += p.pos.distanceTo(T.last); T.last.copy(p.pos); if (p.cd.def > 0 && !T.defWas) T.defs++; T.defWas = p.cd.def > 0;
  const st = TUT[T.i]; const hl = $('#tutHl');
  const el = st.sel && $(st.sel); if (el && el.offsetParent !== null) { const r = el.getBoundingClientRect(); hl.style.display = 'block'; hl.style.left = (r.left - 8) + 'px'; hl.style.top = (r.top - 8) + 'px'; hl.style.width = (r.width + 16) + 'px'; hl.style.height = (r.height + 16) + 'px'; } else hl.style.display = 'none';
  if (st.done(T)) { sfx('coin'); floatText(p.pos.clone().setY(p.R.height + 0.5), 'MANTAP!', 'heal'); tutNext(); }
}
function tutFinish() {
  const first = !S.tutDone; S.tutDone = 1; if (first) { S.coins += 300; S.items.repair += 2; } save(); tutHide();
  sfx('coin'); G.ended = true;
  modal(`<h3>Tutorial lulus!</h3><p class="muted">${first ? 'Hadiah: 300 koin + 2 Repair Kit.' : 'Kamu udah jago.'} Sekarang gas ke Campaign level 1, atau upgrade robot dulu di Garasi.</p><div class="row"><button class="btn grow" id="tf0">Menu</button><button class="btn pri grow" id="tf1">Main Campaign</button></div>`, el => {
    el.querySelector('#tf0').onclick = () => { closeModal(); G.mode = 'none'; show('menu'); };
    el.querySelector('#tf1').onclick = () => { closeModal(); startLevel(Math.min(S.level, 50)); };
  });
}
function tutHide() { $('#tut').style.display = 'none'; $('#tutHl').style.display = 'none'; G.tut = null; }
$('#tutOk').onclick = () => { if (G.tut) G.tut.next = true; };
$('#tutSkip').onclick = () => { S.tutDone = 1; save(); tutHide(); G.mode = 'none'; show('menu'); toast('Tutorial di-skip. Bisa main lagi dari Pengaturan'); };
function offerTutorial() {
  modal(`<h3>Selamat datang, Pilot!</h3><p class="muted">Baru pertama main? Ikutin tutorial singkat 2 menit: gerak, nyerang, dodge, shield, ultimate, sama baca serangan boss. Lulus dapet 300 koin.</p><div class="row"><button class="btn grow" id="ot0">Skip</button><button class="btn pri grow" id="ot1">Main Tutorial</button></div>`, el => {
    el.querySelector('#ot0').onclick = () => { S.tutDone = 1; save(); closeModal(); if (S.daily.last !== today()) setTimeout(openDaily, 300); };
    el.querySelector('#ot1').onclick = () => { closeModal(); startTutorial(); };
  });
}
// ================= AUTO / EMOTE / CHAT / PHOTO =================
function toggleAuto() {
  const p = G.player; if (!p || G.mode === 'online' || G.mode === 'local') { toast('Auto battle nggak bisa di PvP'); return; }
  G.auto = !G.auto; p.ai = G.auto ? { t: 0, atkCd: 0, strafe: 1, slow: 1, think: 0, ultDelay: 0, mode: 'chase' } : null;
  $('#autoBtn').classList.toggle('on', G.auto); $('#autoBtn').style.background = G.auto ? 'var(--acc)' : ''; toast(G.auto ? 'Auto battle ON, robot main sendiri' : 'Auto battle OFF');
}
const TAUNTS = ['Ayo sini!', 'Gampang!', 'Cuma segitu?', 'Robot terkuat!', 'Next!'];
function doEmote(f, mine, txt) {
  if (!f || !f.alive) return; f.R.pose = 'victory'; setTimeout(() => { if (f.R.pose === 'victory') f.R.pose = null; }, 1300);
  floatText(f.pos.clone().setY(f.R.height + 0.6), txt || pick(TAUNTS), 'crit'); sfx('click');
  if (mine && B.hooks.event) B.hooks.event({ k: 'emo' });
}
const CHATS = ['GG!', 'Tolongin!', 'Ayo serang!', 'Mantap!'];
document.querySelectorAll('#chatRow [data-chat]').forEach((b, i) => b.onclick = () => { if (!G.player) return; floatText(G.player.pos.clone().setY(G.player.R.height + 0.6), CHATS[i], 'heal'); B.hooks.event && B.hooks.event({ k: 'chat', m: i }); sfx('click'); });
function startPhoto() {
  closeModal(); B.paused = true; G.photo = { yaw: G.camYaw + 0.6, pitch: 0.35, dist: 7 }; document.body.classList.add('photo'); $('#photoExit').style.display = 'block'; track('photos');
}
$('#photoExit').onclick = () => { G.photo = null; document.body.classList.remove('photo'); $('#photoExit').style.display = 'none'; B.paused = false; };
function applyCtlPrefs() {
  const k = { s: 120, m: 150, l: 180 }[S.settings.joy] || 150; $$('.joy').forEach(j => { j.style.width = j.style.height = k + 'px'; });
  document.body.classList.toggle('lefty', !!S.settings.lefty);
}
// ================= EXTRA MODES: SURVIVAL & BOSS RUSH =================
function openExtra() {
  const bosses = [10, 20, 30, 40, 50].filter(k => S.level > k); const b = S.best || {};
  modal(`<h3>Mode Lain</h3><div class="list">
  <div class="li"><svg class="ic"><use href="#i-surv"/></svg><span class="grow">Survival<small>Wave musuh tanpa akhir, makin lama makin kuat. Boss tiap 10 wave. Rekor: wave ${b.wave || 0}</small></span><button class="btn sm pri" id="xS">Main</button></div>
  <div class="li"><svg class="ic"><use href="#i-rush"/></svg><span class="grow">Boss Rush<small>${bosses.length ? `Lawan ${bosses.length} boss berturut turut. Rekor: ${b.rush ? fmtT(b.rush) : '-'}` : 'Kalahin boss level 10 dulu buat buka'}</small></span><button class="btn sm pri" id="xR" ${bosses.length ? '' : 'disabled'}>Main</button></div></div>`, el => {
    el.querySelector('#xS').onclick = () => { closeModal(); startRun('survival'); };
    el.querySelector('#xR').onclick = () => { closeModal(); startRun('rush'); };
  });
}
const fmtT = sec => `${Math.floor(sec / 60)}:${String(Math.floor(sec % 60)).padStart(2, '0')}`;
function startRun(kind) {
  G.mode = kind; endBattleScene(); clearWorld(); G.boosts = {}; G.ended = false;
  const A = buildArena(kind === 'survival' ? 'factory' : 'omega'); resetBattle({ r: A.radius }, []); commonHooks(); setupBarrels(A);
  spawnPlayer(new THREE.Vector3(0, 0, 7), Math.PI, { def: true, ult: true, parts: 2 });
  G.run = { kind, wave: 0, t0: performance.now(), next: 2, bosses: [10, 20, 30, 40, 50].filter(k => S.level > k), idx: 0, coins: 0 };
  G.orbs = []; G.orbMarks = [];
  B.hooks.kill = (t) => {
    if (t === G.player) { if (!G.ended) { G.ended = true; playCut([{ t0: 0, t1: 2, cam: orbit(t.pos, 5, 3.2, t.heading + 0.8, t.heading + 1.6, 0.6), cap: ['HANCUR...', kind === 'survival' ? 'Bertahan sampai wave ' + G.run.wave : 'Boss ke ' + G.run.idx] }], [], () => runOver(false)); } return; }
    if (t.team === 2) { track('kills'); const c = Math.round((10 + t.level * 2) * (S.premium ? 2 : 1)); S.coins += c; G.run.coins += c; }
  };
  B.hooks.summon = (boss, k) => { for (let i = 0; i < k; i++) { const a = Math.random() * 6.28; spawnEnemy(Math.max(1, boss.level - 12), boss.pos.clone().add(new THREE.Vector3(Math.cos(a) * 3, 0, Math.sin(a) * 3))); } };
  setupHud('campaign'); $('#hLvl').textContent = kind === 'survival' ? 'SURVIVAL' : 'BOSS RUSH'; $('#hInfo').textContent = 'Siap siap…';
  musicMode(kind === 'rush' ? 'boss' : 'survival'); G.camPos.set(0, 20, 22); setTimeout(() => sfx('countdown'), 600);
  playCut([{ t0: 0, t1: 1.8, cam: orbit(G.player.pos, 6, 2.6, -2.3, 0.15, 1.2), cap: [kind === 'survival' ? 'SURVIVAL' : 'BOSS RUSH', kind === 'survival' ? 'Bertahan selama mungkin' : G.run.bosses.length + ' boss menunggu'] }], [], () => { });
}
function runTick(dt) {
  const R = G.run; if (!R || G.ended || cineOn()) return;
  if (!B.fighters.some(f => f.team === 2 && f.alive)) { R.next -= dt; if (R.next <= 0) { R.next = 3.5; nextWave(); } }
  const b = B.fighters.find(f => f.boss && f.alive); $('#bossbar').style.display = b ? 'block' : 'none'; if (b) { $('#bossName').textContent = b.name; setBar('#bossHpF', '#bossHpB', b.hp / b.maxHp); }
  $('#hInfo').textContent = R.kind === 'survival' ? `Wave ${R.wave} · +${fmt(R.coins)} koin` : `Boss ${R.idx}/${R.bosses.length} · ${fmtT((performance.now() - R.t0) / 1000)}`;
}
function nextWave() {
  const R = G.run, p = G.player; if (!p.alive) return;
  const ringPos = () => { const a = Math.random() * 6.28; return new THREE.Vector3(Math.cos(a) * 11, 0, Math.sin(a) * 11); };
  if (R.kind === 'survival') {
    R.wave++; if (R.wave > 1) { heal(p, p.maxHp * 0.15); }
    const lvl = Math.max(1, Math.min(60, S.level - 3 + R.wave));
    if (R.wave % 10 === 0) { const k = [10, 20, 30, 40, 50][Math.min(4, R.wave / 10 - 1)]; const b = spawnEnemy(lvl, ringPos(), { boss: D.BOSSES[k], cfg: D.BOSSES[k].cfg }); G.orbMarks = [0.66, 0.33]; announce('BOSS WAVE ' + R.wave, '#ff5a3a'); sfx('alarm'); }
    else { const n = Math.min(5, 1 + Math.floor(R.wave / 2)); for (let i = 0; i < n; i++) spawnEnemy(lvl, ringPos(), {}); if (R.wave % 5 === 0) { const bp = pick(D.BLUEPRINTS); const e = spawnEnemy(lvl, ringPos(), { elite: true, cfg: bp.cfg }); e.name = 'ELITE ' + bp.name.toUpperCase(); } announce('WAVE ' + R.wave); }
  } else {
    if (R.idx >= R.bosses.length) { runOver(true); return; }
    if (R.idx > 0) heal(p, p.maxHp * 0.3);
    const k = R.bosses[R.idx++]; spawnEnemy(k, new THREE.Vector3(0, 0, -6), { boss: D.BOSSES[k], cfg: D.BOSSES[k].cfg, heading: 0 }); G.orbMarks = [0.75, 0.5, 0.25];
    announce(D.BOSSES[k].name, '#ff8a5a'); sfx('alarm');
  }
}
function runOver(win) {
  const R = G.run; G.ended = true; B.paused = true; S.best = S.best || {};
  const secs = (performance.now() - R.t0) / 1000; let gems = 0, rec = false;
  if (R.kind === 'survival') { gems = Math.floor(R.wave / 5) * 5; if (R.wave > (S.best.wave || 0)) { S.best.wave = R.wave; rec = true; } }
  else { gems = (R.idx - (win ? 0 : 1)) * 15 + (win ? 100 : 0); if (win && (!S.best.rush || secs < S.best.rush)) { S.best.rush = secs; rec = true; } if (win) S.stats.rushDone = 1; }
  S.gems += Math.max(0, gems); grantXp(R.kind === 'survival' ? R.wave * 25 : R.idx * 120); save(); checkAch(); sfx(win ? 'cheer' : 'lose');
  $('#modal').dataset.lock = 1;
  modal(`<h3 style="color:${win ? 'var(--acc2)' : 'var(--bad)'}">${R.kind === 'survival' ? 'WAVE ' + R.wave : win ? 'BOSS RUSH TAMAT!' : 'BOSS RUSH GAGAL'}</h3>${rec ? '<div class="toast" style="animation:none">REKOR BARU!</div>' : ''}
  ${statsHtml(secs)}<div class="list" style="margin-top:6px"><div class="li"><span class="grow">Koin</span><b>+${fmt(R.coins)}</b></div><div class="li"><span class="grow">Gem</span><b>+${Math.max(0, gems)}</b></div></div>
  <div class="row" style="margin-top:12px"><button class="btn grow" id="ro0">Menu</button><button class="btn pri grow" id="ro1">Main Lagi</button></div>`, el => {
    const go = f => () => { delete $('#modal').dataset.lock; closeModal(); B.paused = false; f(); };
    el.querySelector('#ro0').onclick = go(() => { G.mode = 'none'; show('menu'); }); el.querySelector('#ro1').onclick = go(() => startRun(R.kind));
  });
}
function setupBarrels(A) { for (const b of A.barrels || []) addBarrel(b); }
function statsHtml(secs) {
  const b = G.bs || {}; return `<div class="stats" style="grid-template-columns:repeat(2,minmax(0,1fr));margin-top:8px"><div>Damage dikasih<b>${fmt(b.dealt || 0)}</b></div><div>Damage diterima<b>${fmt(b.taken || 0)}</b></div><div>Robot hancur<b>${b.kills || 0}</b></div><div>Combo terbaik<b>${b.maxCombo || 0}</b></div><div>Waktu<b>${fmtT(secs)}</b></div><div>Dodge<b>${b.dodges || 0}</b></div></div>`;
}

// ================= AUTO ICONS ON EVERY BUTTON =================
const ICON_RULES = [['batal', 'x'], ['tutup', 'x'], ['keluar', 'exit'], ['lobby', 'home'], ['menu', 'home'], ['beli', 'cart'], ['bayar', 'cart'], ['ambil', 'chestopen'], ['buka', 'chestopen'], ['spin', 'spin'], ['simpan', 'save'], ['pakai', 'ok'], ['oke', 'ok'], ['siap', 'ok'], ['lanjut', 'next'], ['ulang', 'retry'], ['main lagi', 'retry'], ['rematch', 'retry'], ['reload', 'retry'], ['quick', 'quick'], ['bikin', 'team'], ['masuk', 'door'], ['garasi', 'tinker'], ['toko', 'shop'], ['premium', 'crown'], ['pass', 'crown'], ['gem', 'gem'], ['koin', 'coins'], ['acak', 'rand'], ['reset', 'trash'], ['foto', 'photo'], ['pengaturan', 'gear'], ['coba', 'search'], ['teleport', 'tp'], ['tamat', 'podium'], ['upgrade', 'upg'], ['main', 'play'], ['gas', 'play'], ['mulai', 'play'], ['duel', 'vs'], ['co-op', 'team'], ['online', 'team'], ['berdua', 'vs'], ['ringan', 'gear'], ['sedang', 'gear'], ['tinggi', 'gear'], ['kecil', 'gear'], ['besar', 'gear'], ['gampang', 'shield'], ['normal', 'shield'], ['susah', 'sword'], ['level', 'flag'], ['item', 'bag'], ['peti', 'chestopen'], ['crate', 'chestopen'], ['skin', 'paint'], ['tukar', 'coins'], ['god', 'shield'], ['hit', 'sword'], ['bunuh', 'sword'], ['spawn', 'robot'], ['boss', 'codex'], ['hp', 'repair'], ['energy', 'bolt'], ['cooldown', 'retry'], ['fps', 'gear'], ['wireframe', 'gear'], ['x', 'next']];
const CARD_ICON = { head: 'helm', body: 'armor', arms: 'arm', legs: 'leg', weapon: 'sword', part: 'rocket', skin: 'paint', acc: 'crown', def: 'shield', ult: 'star' };
const TAB_ICON = { robot: 'robot', head: 'helm', body: 'armor', arms: 'arm', legs: 'leg', wl: 'sword', wr: 'sword', part: 'rocket', color: 'paint', skin: 'paint', acc: 'crown', def: 'shield', ult: 'star', upg: 'upg', load: 'save', item: 'bag', crate: 'chestopen', gem: 'coins' };
const ico = (id, cls) => `<svg class="ic ${cls}"><use href="#i-${id}"/></svg>`;
function pickIcon(b) {
  if (b.dataset.t && TAB_ICON[b.dataset.t]) return TAB_ICON[b.dataset.t];
  if (b.dataset.mm) return { duel: 'vs', camp: 'flag', roam: 'map' }[b.dataset.mm];
  if (b.dataset.m) return b.dataset.m === 'online' ? 'team' : 'vs';
  if (b.dataset.chat !== undefined) return 'talk';
  const t = (b.textContent || '').toLowerCase().trim();
  for (const [k, v] of ICON_RULES) if (t.includes(k)) return v;
  return 'ok';
}
function decorate(root) {
  root.querySelectorAll('button').forEach(b => {
    if (b.querySelector('svg.ic') || b.classList.contains('sw') || b.classList.contains('lv') || b.id === 'devBtn') return;
    if (b.classList.contains('card')) { const c = b.dataset.cat ? CARD_ICON[b.dataset.cat] : b.dataset.bp ? 'robot' : b.dataset.buy ? 'bag' : b.dataset.skin || b.dataset.tryskin ? 'paint' : b.dataset.ex ? 'coins' : b.dataset.p !== undefined ? 'robot' : 'bag'; b.insertAdjacentHTML('beforeend', ico(c, 'ci')); return; }
    if (b.classList.contains('li')) return;
    b.insertAdjacentHTML('afterbegin', ico(pickIcon(b), 'bi'));
  });
}
let decoQ = false; new MutationObserver(() => { if (decoQ) return; decoQ = true; queueMicrotask(() => { decoQ = false; decorate(document.body); }); }).observe(document.body, { childList: true, subtree: true });
decorate(document.body);

// ================= MAIN LOOP =================
let lastT = performance.now();
function loop(now) {
  requestAnimationFrame(loop);
  if ((S.settings.fps30 || S.settings.q === 'xlow') && now - lastT < 31) return;
  const dt = Math.min(0.05, (now - lastT) / 1000); lastT = now; const t = now / 1000;
  worldTick(dt, t);
  if (G.mode === 'garage') {
    if (G.preview) { G.turn.rotation.y += ((G.drag ? 0 : dt * 0.25) + 0); G.preview.root.rotation.y = G.yaw; G.preview.update(dt, 0); }
    const port = innerWidth < innerHeight; const w = innerWidth, h = innerHeight;
    const inGarage = curScreen === 'garage';
    if (C.camera.fov !== 45) { C.camera.fov = 45; C.camera.updateProjectionMatrix(); }
    C.camera.position.set(0, port ? 2.7 : 2.2, port ? (inGarage ? 11 : 10.6) : 7.8); C.camera.lookAt(0, 1.45, 0);
    if (port) C.camera.setViewOffset(w, h, 0, h * (inGarage ? 0.21 : 0.17), w, h); else C.camera.setViewOffset(w, h, w * (inGarage ? 0.24 : 0.2), 0, w, h);
  } else if (G.player) {
    const ctl = G.ctl; const mv = readMove(ctl);
    if (!B.paused) {
      if (cineOn()) { mv.x = mv.y = 0; G.player.moveDir && G.player.moveDir.set(0, 0, 0); for (const k in ctl.tap) ctl.tap[k] = false; }
      else if (G.auto) { if (G.player.alive) { const k2 = ctl.consume('def'); if (k2) useDefense(G.player); } }
      else { if (G.mode === 'roam' && G.camKey) G.camYaw += G.camKey * dt * 2; playerInput(G.player, ctl, mv, G.mode === 'roam' || lockModes() ? G.camYaw : 0); if (['campaign', 'roam', 'survival', 'rush'].includes(G.mode)) useItemKeys(); }
      if (G.mode === 'local' && G.p2) playerInput(G.p2, G.ctl2, readMove(G.ctl2));
      updateBattle(dt); updateLock(dt);
      if (G.mode === 'roam') roamTick(dt);
      if (G.mode === 'online') onlineTick(dt);
      if (G.mp && G.mp.coop && G.mp.state === 'fight') coopTick(dt);
    }
    // camera
    let focus = G.player.pos, extra = 0;
    if (G.introT > 0 && G.focus) focus = G.focus.pos;
    else if (G.mode === 'local' && G.p2) { focus = G.player.pos.clone().lerp(G.p2.pos, 0.5); extra = Math.max(0, G.player.pos.distanceTo(G.p2.pos) - 8) * 0.55; }
    else if (lockModes() && G.lock) { focus = G.player.pos.clone().lerp(G.lock.pos, 0.22); extra = G.lock.boss ? 2 : 0; }
    if (innerWidth < innerHeight && G.mode !== 'local' && G.mode !== 'roam' && !(G.introT > 0)) { focus = focus.clone(); const y = G.camYaw; focus.x += Math.sin(y) * 3; focus.z += Math.cos(y) * 3; }
    if (G.photo) { const ph = G.photo, c = G.player.pos; C.camera.position.set(c.x + Math.sin(ph.yaw) * ph.dist * Math.cos(ph.pitch), 1.2 + Math.sin(ph.pitch) * ph.dist, c.z + Math.cos(ph.yaw) * ph.dist * Math.cos(ph.pitch)); C.camera.lookAt(c.x, 1.2, c.z); }
    else if (!cutTick(dt)) camFollow(dt, focus, extra, G.mode === 'roam' || lockModes() ? G.camYaw : 0);
    else { G.camPos.copy(C.camera.position); G.camLook.copy(C.camera.position).add(C.camera.getWorldDirection(new THREE.Vector3()).multiplyScalar(14)); }
    if (['campaign', 'roam', 'survival', 'rush', 'tutorial'].includes(G.mode)) orbTick(dt);
    if (G.mode === 'survival' || G.mode === 'rush') runTick(dt);
    if (G.mode === 'campaign') lavaTick(dt);
    if (G.mode === 'tutorial') tutTick(dt);
    const hk = G.player.alive ? Math.max(0, 1 - G.player.hp / (G.player.maxHp * 0.3)) : 0; if (!G.hurtT) $('#hurt').style.opacity = (hk * 0.45).toFixed(2); else G.hurtT = Math.max(0, G.hurtT - dt);
    // hud
    const p = G.player;
    setBar('#hHpF', '#hHpB', p.hp / p.maxHp); $('#hHp').textContent = `${Math.max(0, Math.round(p.hp))} / ${p.maxHp}`; setBar('#hEnF', null, p.en / 100);
    hudSkills($('#ctl1'), p);
    if (G.mode === 'campaign') { const b = B.fighters.find(f => f.boss); if (b) setBar('#bossHpF', '#bossHpB', b.hp / b.maxHp); }
    if (G.mode === 'roam' && G.roam.boss) setBar('#bossHpF', '#bossHpB', G.roam.boss.hp / G.roam.boss.maxHp);
    if (G.mode === 'local' && G.p2) { hudSkills($('#hud2'), G.p2); $('#h2HpF').style.transform = `scaleX(${Math.max(0, G.p2.hp / G.p2.maxHp)})`; $('#h2EnF').style.transform = `scaleX(${G.p2.en / 100})`; $('#h2Hp').textContent = Math.max(0, Math.round(G.p2.hp)); setBar('#bossHpF', '#bossHpB', G.p2.hp / G.p2.maxHp); }
    if (B.combo.n < G.lastCombo && G.lastCombo >= 10 && G.mode !== 'online') { const bonus = G.lastCombo * 3; S.coins += bonus; toast(`Combo x${G.lastCombo}! Bonus +${bonus} koin`); sfx('coin'); }
    G.lastCombo = B.combo.n;
    if (p.alive && p.hp < p.maxHp * 0.25) { G.heartT = (G.heartT || 0) - dt; if (G.heartT <= 0) { G.heartT = 0.9; sfx('heart'); } }
    G.buffT = (G.buffT || 0) - dt; if (G.buffT <= 0) { G.buffT = 0.25; const bs = [[p.powT, 'DMG', '#ff6a13'], [p.spdT, 'SPD', '#5ad1ff'], [p.buffT, 'OVERDRIVE', '#ffc21a'], [p.shieldT, 'SHIELD', '#c9b8ff']].filter(x => x[0] > 0); $('#buffs').innerHTML = bs.map(([t, n, c]) => `<span style="background:${c}">${n} ${Math.ceil(t)}</span>`).join(''); }
    const cb = $('#combo'); if (B.combo.n >= 3) { cb.style.display = 'block'; cb.innerHTML = `x${B.combo.n}<small>COMBO</small>`; } else cb.style.display = 'none';
    updateEbars();
  }
  if (G.player && S.settings.q !== 'xlow' && !G.fpsTold) { G.fpsAcc = (G.fpsAcc || 0) + 1; G.fpsT = (G.fpsT || 0) + (now - (G.fpsLast || now)) / 1000; G.fpsLast = now; if (G.fpsT > 8) { if (G.fpsAcc / G.fpsT < 22) { G.fpsTold = true; toast('FPS rendah nih. Coba grafis Super Ringan di Pengaturan'); } G.fpsAcc = 0; G.fpsT = 0; } }
  updateFx(dt); updateFloaters(dt);
  render();
}

// ================= BOOT =================
async function boot() {
  load();
  initCore($('#c'), S.settings.q); C.bloomOn = S.settings.bloom !== false; C.bloom = C.bloomOn && S.settings.q !== 'low'; setFxLayer($('#fx')); setVolume(S.settings.vol); setMusic(S.settings.music);
  if (!S.settings.dmg) $('#fx').style.display = 'none';
  bindJoystick($('#ctl1 .joy'), G.ctl); bindButtons($('#ctl1'), G.ctl);
  bindJoystick($('#ctl2 .joy'), G.ctl2, true); bindButtons($('#ctl2'), G.ctl2);
  bindKeys(G.ctl, () => G.mode === 'local' ? G.ctl2 : G.ctl);
  await loadAll(C.renderer, k => { $('#loadbar').style.width = (k * 100) + '%'; $('#loadtxt').textContent = `Memuat tekstur ${Math.round(k * 100)}%`; });
  ensureMissions(); checkAch(); save(); applyCtlPrefs();
  requestAnimationFrame(loop);
  show('menu');
  if (!S.tutDone && S.level <= 1) setTimeout(offerTutorial, 700); else if (S.daily.last !== today()) setTimeout(openDaily, 800);
  // Developer panel: only inside the Claude artifact (or with #dev). On your own website it never loads.
  const DEV_PANEL = 'auto'; // 'auto' | true | false
  const inArtifact = !!window.claude || /claude/i.test(location.hostname) || location.hash === '#dev';
  if (location.hash === '#dev') { window.__G = G; window.__B = B; }
  if (DEV_PANEL === true || (DEV_PANEL === 'auto' && inArtifact)) import('./dev.js').then(m => m.initDev({ G, B, C, D, S: () => S, save, refresh: () => { refreshTop(); if (curScreen === 'garage') renderGarage(); if (curScreen === 'levels') renderLevels(); }, toast, startLevel, spawnEnemy, applyDamage })).catch(() => { });
}
window.addEventListener('keydown', e => { if (e.target.tagName === 'INPUT' || !G.player) return; if (e.code === 'KeyB') toggleAuto(); if (e.code === 'KeyT') doEmote(G.player, true); });
window.addEventListener('keydown', e => { if (e.code === 'Tab' && G.player && lockModes()) { e.preventDefault(); ACTIONS_EXTRA.lock(); } });
window.addEventListener('keydown', e => { if (e.code === 'Escape' && G.player && !$('#modal').classList.contains('on')) openPause(); });
document.addEventListener('visibilitychange', () => { if (document.hidden && G.player && !B.paused && G.mode === 'campaign') openPause(); });
boot();
