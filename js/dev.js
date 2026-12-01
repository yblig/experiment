// Developer panel. Only loaded when the game runs as a Claude artifact (or with #dev in the URL).
// On your own website this file is never imported, so you can also just delete it.
export function initDev(api) {
  const { G, B, C, D } = api;
  const css = document.createElement('style');
  css.textContent = `
  #devBtn{position:fixed;left:50%;transform:translateX(-50%);bottom:calc(6px + env(safe-area-inset-bottom,0px));z-index:60;background:#7a1fd1;color:#fff;border:1px solid #c79bff;border-radius:999px;padding:4px 12px;font:700 11px 'Russo One',sans-serif;letter-spacing:1px;opacity:.85}
  #devPanel{position:fixed;left:8px;right:8px;bottom:calc(36px + env(safe-area-inset-bottom,0px));max-width:420px;margin:0 auto;max-height:62vh;overflow:auto;z-index:61;background:#160d22f2;border:1px solid #7a1fd1;border-radius:14px;padding:10px;display:none;font:600 13px 'Chakra Petch',sans-serif;color:#f2efe8;box-shadow:0 10px 30px #000a}
  #devPanel.on{display:block}
  #devPanel h4{margin:8px 0 4px;font:400 12px 'Russo One';color:#c79bff;letter-spacing:1px}
  #devPanel .g{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:5px}
  #devPanel button{background:#2a1a3d;border:1px solid #5a3a85;color:#fff;border-radius:8px;padding:8px 4px;font:600 12px 'Chakra Petch';min-height:36px}
  #devPanel button.on{background:#7a1fd1}
  #devPanel input{background:#0008;border:1px solid #5a3a85;color:#fff;border-radius:8px;padding:6px;width:64px;font:600 14px 'Chakra Petch'}
  #devStats{font:12px monospace;color:#bfa8e8;white-space:pre-wrap;margin-top:4px}
  #devFps{position:fixed;left:6px;top:calc(50% - 10px);z-index:60;font:11px monospace;color:#c79bff;background:#000a;padding:2px 5px;border-radius:5px;display:none;pointer-events:none}`;
  document.head.appendChild(css);
  const btn = document.createElement('button'); btn.id = 'devBtn'; btn.textContent = 'DEV'; document.body.appendChild(btn);
  const fps = document.createElement('div'); fps.id = 'devFps'; document.body.appendChild(fps);
  const p = document.createElement('div'); p.id = 'devPanel'; document.body.appendChild(p);
  p.innerHTML = `
  <div style="display:flex;justify-content:space-between;align-items:center"><b style="font-family:'Russo One'">DEVELOPER PANEL</b><span style="font-size:11px;color:#bfa8e8">cuma muncul di artifact</span></div>
  <h4>EKONOMI</h4><div class="g">
    <button data-d="coins">+10.000 koin</button><button data-d="gems">+1.000 gem</button><button data-d="items">Item x10</button>
    <button data-d="unlockAll">Buka semua item</button><button data-d="premium">Premium on/off</button><button data-d="xp">+5 level pilot</button>
  </div>
  <h4>PROGRESS</h4><div class="g">
    <button data-d="allLevels">Buka 50 level</button><button data-d="stars">3 bintang semua</button><button data-d="maxUpg">Upgrade max</button>
  </div>
  <div style="display:flex;gap:6px;align-items:center;margin-top:6px">Lompat ke level <input id="devLv" type="number" min="1" max="50" value="10"><button data-d="goLevel" style="flex:1">Main</button></div>
  <h4>BATTLE</h4><div class="g">
    <button data-t="god">God mode</button><button data-t="oneHit">One hit kill</button><button data-d="killAll">Bunuh semua musuh</button>
    <button data-d="heal">Full HP</button><button data-d="energy">Full energy</button><button data-d="noCd">Reset cooldown</button>
    <button data-d="spawn">Spawn musuh</button><button data-d="spawnBoss">Spawn boss</button><button data-d="win">Langsung menang</button>
  </div>
  <h4>KECEPATAN GAME</h4><div class="g"><button data-s="0.5">0.5x</button><button data-s="1" class="on">1x</button><button data-s="2">2x</button></div>
  <h4>TAMPILAN</h4><div class="g"><button data-t="fps">FPS counter</button><button data-t="wire">Wireframe</button><button data-d="reload">Reload game</button></div>
  <div id="devStats"></div>`;
  btn.onclick = () => p.classList.toggle('on');
  const S = () => api.S();
  const ok = t => { api.save(); api.refresh(); api.toast('DEV: ' + t); };
  const D_ = {
    coins: () => { S().coins += 10000; ok('+10.000 koin'); },
    gems: () => { S().gems += 1000; ok('+1.000 gem'); },
    items: () => { for (const k in D.ITEMS) S().items[k] = (S().items[k] || 0) + 10; ok('semua item +10'); },
    unlockAll: () => {
      const o = S().owned; const add = (k, l) => { for (const x of l) if (!o[k].includes(x.id)) o[k].push(x.id); };
      add('head', D.HEADS); add('body', D.BODIES); add('arms', D.ARMS); add('legs', D.LEGS); add('weapon', D.WEAPONS); add('part', D.PARTS); add('skin', D.SKINS); add('def', D.DEFENSES); add('ult', D.ULTS); add('acc', D.ACCS); add('robot', D.BLUEPRINTS);
      ok('semua item kebuka');
    },
    premium: () => { S().premium = !S().premium; ok('premium ' + (S().premium ? 'ON' : 'OFF')); },
    xp: () => { S().plv += 5; ok('pilot level ' + S().plv); },
    allLevels: () => { S().level = 51; ok('semua level kebuka'); },
    stars: () => { for (let i = 1; i <= 50; i++) S().stars[i] = 3; S().level = Math.max(S().level, 51); ok('150 bintang'); },
    maxUpg: () => { for (const u of D.UPGRADES) S().upg[u.id] = u.max; ok('upgrade max'); },
    goLevel: () => { const n = Math.max(1, Math.min(50, +document.getElementById('devLv').value || 1)); S().level = Math.max(S().level, n); api.save(); p.classList.remove('on'); api.startLevel(n); },
    killAll: () => { for (const f of B.fighters) if (f.alive && f.team !== 1 && !f.remote) { f.hp = 1; api.applyDamage(f, 999999, true, G.player); } },
    heal: () => { if (G.player) G.player.hp = G.player.maxHp; },
    energy: () => { if (G.player) G.player.en = 100; },
    noCd: () => { if (G.player) for (const k in G.player.cd) G.player.cd[k] = 0; },
    spawn: () => { if (!G.player) return api.toast('Masuk battle dulu'); const q = G.player.pos.clone(); q.z -= 6; api.spawnEnemy(S().level, q, { zone: { x: q.x, z: q.z } }); },
    spawnBoss: () => { if (!G.player) return api.toast('Masuk battle dulu'); const k = [10, 20, 30, 40, 50][(Math.random() * 5) | 0]; const q = G.player.pos.clone(); q.z -= 8; api.spawnEnemy(k, q, { boss: D.BOSSES[k], cfg: D.BOSSES[k].cfg, zone: { x: q.x, z: q.z } }); },
    win: () => { D_.killAll(); },
    reload: () => location.reload(),
  };
  p.querySelectorAll('[data-d]').forEach(b => b.onclick = () => D_[b.dataset.d]());
  const T = { god: false, oneHit: false, fps: false, wire: false };
  p.querySelectorAll('[data-t]').forEach(b => b.onclick = () => {
    const k = b.dataset.t; T[k] = !T[k]; b.classList.toggle('on', T[k]);
    if (k === 'god') B.god = T.god; if (k === 'oneHit') B.oneHit = T.oneHit; if (k === 'fps') fps.style.display = T.fps ? 'block' : 'none';
    if (k === 'wire') C.scene.traverse(o => { if (o.isMesh && o.material && 'wireframe' in o.material) o.material.wireframe = T.wire; });
  });
  p.querySelectorAll('[data-s]').forEach(b => b.onclick = () => { B.timeScale = +b.dataset.s; p.querySelectorAll('[data-s]').forEach(x => x.classList.toggle('on', x === b)); });
  let frames = 0, last = performance.now();
  (function tick() {
    requestAnimationFrame(tick); frames++;
    const now = performance.now(); if (now - last < 500) return;
    const f = Math.round(frames * 1000 / (now - last)); frames = 0; last = now;
    const inf = C.renderer.info.render;
    fps.textContent = `${f} fps · ${inf.calls} draw`;
    if (p.classList.contains('on')) document.getElementById('devStats').textContent =
      `FPS ${f} | draw calls ${inf.calls} | tris ${(inf.triangles / 1000).toFixed(0)}k\nmode ${G.mode} | robot ${B.fighters.length} | level ${S().level} | pilot ${S().plv}\nkoin ${S().coins} | gem ${S().gems} | premium ${S().premium}`;
  })();
}
