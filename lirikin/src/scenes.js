// Kinetic lyric scenes. Each scene builds DOM for one lyric line (build), reacts to the
// current word (word) and optionally runs every frame (frame).
export const STYLES = [
  { id: 'pop', name: 'Kuning gede', c: '#e3f20a' },
  { id: 'karaoke', name: 'Karaoke', c: '#f4f4f0' },
  { id: 'echo', name: 'Gema biru', c: '#6b5cff' },
  { id: 'letter', name: 'Huruf raksasa', c: '#e3f20a' },
  { id: 'book', name: 'Halaman buku', c: '#efe9dc' },
  { id: 'tunnel', name: 'Terowongan', c: '#6b5cff' },
  { id: 'neon', name: 'Neon glitch', c: '#ff2d95' },
  { id: 'stack', name: 'Tumpuk', c: '#b18cff' },
  { id: 'type', name: 'Mesin ketik', c: '#39ff88' },
  { id: 'split', name: 'Belah dua', c: '#ff5a1f' },
  { id: 'chat', name: 'Chat bubble', c: '#3d8bff' },
  { id: 'flip', name: 'Flip merah', c: '#e8202a' },
  { id: 'marquee', name: 'Teks jalan', c: '#ff7a00' },
  { id: 'wave', name: 'Ombak sunset', c: '#ffb347' },
  { id: 'sticker', name: 'Stiker', c: '#ffd6e7' },
  { id: 'retro', name: 'Retro 80an', c: '#c86bff' },
  { id: 'rain', name: 'Huruf jatuh', c: '#7fd8ff' },
  { id: 'minimal', name: 'Minimalis', c: '#9fe7e0' },
  { id: 'album', name: 'Cover album', c: '#ffffff' },
  { id: 'photo', name: 'Foto kamu', c: '#ffcf4a' },
  { id: 'vhs', name: 'Kaset VHS', c: '#5ad1ff' },
  { id: 'comic', name: 'Komik', c: '#ffde00' },
  { id: 'news', name: 'Koran', c: '#f1ece1' },
  { id: 'graffiti', name: 'Grafiti', c: '#c4532f' },
  { id: 'sign', name: 'Papan neon', c: '#ff4fd8' },
  { id: 'matrix', name: 'Hacker', c: '#00ff66' },
  { id: 'note', name: 'Buku tulis', c: '#fffdf6' },
  { id: 'bounce', name: 'Bola karaoke', c: '#8a5cff' },
  { id: 'zoom', name: 'Zoom kilat', c: '#ffffff' },
  { id: 'grid', name: 'Kotak 3x3', c: '#e3f20a' },
  { id: 'list', name: 'Lirik full', c: '#1db954' },
  { id: 'cinema', name: 'Subtitle film', c: '#ffd800' },
  { id: 'jelly', name: 'Jeli pastel', c: '#ffc2ec' },
  { id: 'pixel', name: 'Dialog pixel', c: '#ff3333' },
  { id: 'stamp', name: 'Stempel', c: '#c4161c' },
  { id: 'liquid', name: 'Gradasi cair', c: '#22d3ee' },
  { id: 'orbit', name: 'Orbit', c: '#a5b4fc' },
  { id: 'confetti', name: 'Konfeti', c: '#ff6b6b' },
  { id: 'caption', name: 'Caption TikTok', c: '#fde047' },
  { id: 'mirror', name: 'Cermin', c: '#c7d2fe' },
  { id: 'tiles', name: 'Ubin huruf', c: '#f5deb3' },
  { id: 'postit', name: 'Kertas tempel', c: '#fff275' },
  { id: 'led', name: 'Papan LED', c: '#ffb000' }
];

const FILL = 'The old station had not seen a train in years, yet every evening the lamps along the platform flickered on as if someone were still expected. A boy on a bicycle rode past the ticket window and counted the posters peeling from the wall. Somewhere above the market a radio played too loud, and the woman who sold oranges hummed along without knowing the words. When the rain started nobody hurried; they only pulled their collars higher and kept walking toward the river, where the bridge lights came on one by one and the water carried them away. By morning the posters had changed again, and the town pretended not to notice.';
const BRIGHT = ['#ff2d95', '#e3f20a', '#2418e6', '#39ff88', '#ff7a00', '#ffffff', '#22d3ee'];
const NOTES = ['#fff275', '#ffb3d1', '#9be7ff', '#b6f09c', '#ffd08a'];
const MCH = 'アイウエオカキクケコサシスセソタチツテトナニヌネノ0123456789ABCDEFXYZ';

export const cfg = { scale: 1 };
export const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const W = () => innerWidth, H = () => innerHeight;
const fsWord = (w, wf, hf) => cfg.scale * Math.min(H() * hf, W() * wf / (Math.max(2, [...w].length) * .66));
const fsText = (n, area, cap) => cfg.scale * Math.min(H() * cap, Math.sqrt(W() * H() * area / (Math.max(6, n) * .72)));
const replay = (el, c = 'in') => { if (!el) return; el.classList.remove(c); void el.offsetWidth; el.classList.add(c); };
const spans = ws => ws.map((w, i) => `<span data-i="${i}">${esc(w)}</span>`).join(' ');
const rnd = k => { const x = Math.sin(k * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const letters = (w, extra = () => '') => [...w].map((c, k) => `<span style="--i:${k};${extra(k)}">${c === ' ' ? '&nbsp;' : esc(c)}</span>`).join('');

export function makeScenes(root, ctx) {
  const q = s => root.querySelector(s), qa = s => root.querySelectorAll(s);
  const bigWord = (wf, hf, cls = 'in') => ({
    word(l, i) { const b = q('.w'); b.textContent = l.words[i]; b.style.fontSize = fsWord(l.words[i], wf, hf) + 'px'; replay(b, cls); }
  });
  const karaokeMark = sel => (l, i) => qa(sel).forEach((s, k) => s.className = k < i ? 'past' : k === i ? 'now' : '');
  const progress = (l, i) => { const t = ctx.time(), nx = l.st[i + 1] ?? l.st[i] + .5; return Math.min(1, Math.max(0, (t - l.st[i]) / Math.max(.15, nx - l.st[i]))); };
  let mx = null;

  return {
    pop: { build() { root.innerHTML = '<div class="dotsbg"></div><b class="w H"></b>'; }, ...bigWord(.9, .36) },
    karaoke: {
      build(l) { root.innerHTML = `<p class="H">${spans(l.words)}</p>`; q('p').style.fontSize = fsText(l.text.length, .42, .17) + 'px'; },
      word: karaokeMark('span')
    },
    echo: {
      build() { root.innerHTML = '<div class="ctx"></div><div class="stk H"></div>'; },
      word(l, i) {
        const w = esc(l.words[i]);
        q('.ctx').textContent = [l.words[i - 1], l.words[i + 1]].filter(Boolean).join('  ·  ');
        const s = q('.stk'); s.style.fontSize = fsWord(l.words[i], .8, .22) + 'px';
        s.innerHTML = [0, 1, 2, 3, 4, 5].map(k => `<span style="--k:${k}">${w}</span>`).join(''); replay(s);
      }
    },
    letter: {
      build() { root.innerHTML = '<b class="L H"></b><div class="sm"></div>'; },
      word(l, i) { const w = l.words[i], L = q('.L'); L.textContent = (w.match(/[\p{L}\p{N}]/u) || [w[0]])[0]; q('.sm').textContent = w; replay(L); }
    },
    book: {
      build(l) {
        const a = (Math.max(0, ctx.lineIndex()) * 97) % 300, pre = FILL.slice(a, a + 260), post = FILL.slice(0, 320);
        root.innerHTML = `<div class="pg"><p>${esc(pre)} <span class="ly">${spans(l.words)}</span> ${esc(post)}</p></div>`;
        const pg = q('.pg'), ly = q('.ly');
        requestAnimationFrame(() => {
          const r = ly.getBoundingClientRect(), p = pg.getBoundingClientRect();
          pg.style.transformOrigin = `${r.left - p.left + r.width / 2}px ${r.top - p.top + r.height / 2}px`;
          pg.style.transitionDuration = Math.min(8, l.dur) + 's'; pg.style.transform = 'scale(1.6)';
        });
      },
      word(l, i) { qa('.ly span').forEach((s, k) => s.classList.toggle('on', k <= i)); }
    },
    tunnel: { build() { root.innerHTML = [0, 1, 2, 3, 4, 5].map(d => `<i style="--d:${d}"></i>`).join('') + '<b class="w H"></b>'; }, ...bigWord(.7, .24) },
    neon: {
      build() { root.innerHTML = '<div class="box"><b class="w2 H"></b><b class="w H"></b></div>'; },
      word(l, i) { const w = l.words[i], f = fsWord(w, .85, .28) + 'px'; for (const b of qa('.box b')) { b.textContent = w; b.style.fontSize = f; } replay(q('.box')); },
      frame() { const b = q('.w'); if (b) b.style.transform = ctx.pulse() > .45 ? `translate(${(Math.random() - .5) * 18}px,${(Math.random() - .5) * 8}px)` : ''; }
    },
    stack: {
      build(l) {
        root.innerHTML = '<div class="rows H">' + [0, 1, 2, 3, 4].map(r => `<div class="row" style="--r:${r}">${spans(l.words)}</div>`).join('') + '</div>';
        q('.rows').style.fontSize = cfg.scale * Math.min(H() * .14, W() * .95 / (l.text.length * .7 + 1)) + 'px';
      },
      word(l, i) { qa('.row span').forEach(s => s.classList.toggle('now', +s.dataset.i === i)); }
    },
    type: {
      build(l) { root.innerHTML = '<div class="scan"></div><div class="tw"><span class="pr">&gt; </span><span class="tx"></span><i class="cur"></i></div>'; q('.tw').style.fontSize = fsText(l.text.length, .3, .12) + 'px'; },
      word() {},
      frame(l, i) {
        const p = progress(l, i), w = l.words[i];
        const txt = l.words.slice(0, i).join(' ') + (i ? ' ' : '') + w.slice(0, Math.ceil(w.length * p));
        const el = q('.tx'); if (el && el.textContent !== txt) el.textContent = txt;
      }
    },
    split: {
      build() { root.innerHTML = '<div class="sp H"><b class="a"></b><b class="b"></b></div>'; },
      word(l, i) { const w = l.words[i], f = fsWord(w, .85, .34) + 'px'; for (const b of qa('.sp b')) { b.textContent = w; b.style.fontSize = f; replay(b, 'go'); } }
    },
    chat: {
      // history only from this song (the lines right before), newest bubble pinned at the bottom
      build() {
        const prev = ctx.prevLines(3);
        const old = prev.map((x, k) => `<div class="bb ${(prev.length - k) % 2 ? 'me' : ''} old">${esc(x)}</div>`).join('');
        root.innerHTML = `<div class="phone"><div class="ph"><i></i><div><b>${esc(ctx.songTitle() || 'Lirikin')}</b><span>lagi ngetik...</span></div></div><div class="thread">${old}<div class="bb new ${prev.length % 2 ? '' : 'me'}"></div></div></div>`;
        q('.thread').style.fontSize = cfg.scale * Math.min(H() * .05, W() * .03) + 'px';
      },
      word(l, i) { const b = q('.bb.new'); b.textContent = l.words.slice(0, i + 1).join(' '); }
    },
    flip: { build() { root.innerHTML = '<div class="rays"></div><b class="w H"></b>'; }, ...bigWord(.85, .32, 'fl') },
    marquee: {
      build(l) {
        const row = esc((l.text + '  ✶  ').repeat(4));
        root.innerHTML = '<div class="mq H">' + [0, 1, 2, 3, 4].map(r => `<div style="--r:${r}"><span>${row}</span></div>`).join('') + '</div><b class="w H"></b>';
      },
      ...bigWord(.75, .26)
    },
    wave: {
      build(l) { root.innerHTML = `<div class="sun"></div><div class="sea"></div><div class="wv H"></div><div class="ln">${esc(l.text)}</div>`; },
      word(l, i) { const w = l.words[i], el = q('.wv'); el.style.fontSize = fsWord(w, .85, .3) + 'px'; el.innerHTML = letters(w); }
    },
    sticker: {
      build() { root.innerHTML = '<div class="stk2 H"></div>'; },
      word(l, i) {
        const box = q('.stk2');
        box.style.fontSize = cfg.scale * Math.min(H() * .14, Math.sqrt(W() * H() * .3 / (l.text.length * .8 + 4))) + 'px';
        for (let k = box.children.length; k <= i; k++) {
          const r = rnd(k + ctx.lineIndex() * 7), bg = BRIGHT[(k + ctx.lineIndex()) % BRIGHT.length];
          const e = document.createElement('span'); e.textContent = l.words[k];
          e.style.cssText = `--rot:${((r - .5) * 18).toFixed(1)}deg;background:${bg};color:${bg === '#2418e6' || bg === '#ff2d95' ? '#fff' : '#111'}`;
          box.appendChild(e);
        }
      }
    },
    retro: { build() { root.innerHTML = '<div class="sky"></div><div class="rsun"></div><div class="floor"></div><b class="w H"></b>'; }, ...bigWord(.8, .26) },
    rain: {
      build(l) { root.innerHTML = `<div class="drops">${Array.from({ length: 40 }, (_, k) => `<i style="--x:${(rnd(k) * 100).toFixed(1)}%;--d:${(rnd(k + 9) * 2).toFixed(2)}s;--s:${(.6 + rnd(k + 3)).toFixed(2)}s"></i>`).join('')}</div><div class="rn H"></div><div class="ln">${esc(l.text)}</div>`; },
      word(l, i) { const w = l.words[i], el = q('.rn'); el.style.fontSize = fsWord(w, .85, .3) + 'px'; el.innerHTML = letters(w, k => `--x:${(Math.sin(k * 3.1) * 30).toFixed(0)}deg`); }
    },
    minimal: {
      build(l) { root.innerHTML = `<p>${spans(l.words)}</p>`; q('p').style.fontSize = fsText(l.text.length, .3, .11) + 'px'; },
      word: karaokeMark('span')
    },

    /* ---------- v2 templates ---------- */
    album: {
      build(l) {
        const a = ctx.art();
        root.style.setProperty('--ac', ctx.color());
        root.innerHTML = `<div class="bgimg" ${a ? `style="background-image:url(${a})"` : ''}></div><div class="al"><div class="cv" ${a ? `style="background-image:url(${a})"` : ''}>${a ? '' : '<svg viewBox="0 0 24 24"><path d="M9 18V5l11-2v13" stroke="#fff" stroke-width="2" fill="none"/><circle cx="6" cy="18" r="3" fill="#fff"/><circle cx="17" cy="16" r="3" fill="#fff"/></svg>'}</div><div class="tx"><small>${esc(ctx.songTitle())}</small><p class="H">${spans(l.words)}</p></div></div>`;
        q('p').style.fontSize = fsText(l.text.length, .2, .1) + 'px';
      },
      word: karaokeMark('.tx p span')
    },
    photo: {
      build(l) {
        const p = ctx.photo() || ctx.art();
        root.innerHTML = `<div class="ph" ${p ? `style="background-image:url(${p})"` : ''}></div><div class="shade"></div><b class="w H"></b><div class="ln">${esc(l.text)}</div>`;
      },
      ...bigWord(.85, .3)
    },
    vhs: {
      build() { root.innerHTML = '<div class="noise"></div><div class="lines"></div><div class="osd tl">PLAY ▶</div><div class="osd tr">00:00:00</div><div class="osd bl">SP  CH 03</div><b class="w H"></b>'; },
      ...bigWord(.8, .28, 'jit'),
      frame() { const e = q('.tr'); if (e) { const s = Math.max(0, Math.floor(ctx.time())); const v = `00:${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`; if (e.textContent !== v) e.textContent = v; } }
    },
    comic: {
      build() { root.innerHTML = '<svg class="burst" viewBox="-100 -100 200 200"><polygon points="' + Array.from({ length: 28 }, (_, k) => { const a = k / 28 * Math.PI * 2, r = k % 2 ? 58 : 96; return `${(Math.cos(a) * r).toFixed(1)},${(Math.sin(a) * r).toFixed(1)}`; }).join(' ') + '"/></svg><div class="bubble"></div><b class="w"></b>'; },
      word(l, i) {
        const b = q('.w'), w = l.words[i];
        b.textContent = w; b.style.fontSize = fsWord(w, .7, .26) + 'px'; b.style.setProperty('--r', ((rnd(i + ctx.lineIndex()) - .5) * 14).toFixed(1) + 'deg');
        replay(b, 'boom'); replay(q('.burst'), 'spin');
        q('.bubble').textContent = l.words.slice(0, i + 1).join(' ');
      }
    },
    news: {
      build(l) {
        const d = new Date();
        root.innerHTML = `<div class="paper"><div class="mast">The Lirikin Times</div><div class="dl"><span>EDISI ${Math.max(1, ctx.lineIndex() + 1)}</span><span>${esc(d.toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }))}</span><span>MUSIK</span></div><h1>${spans(l.words)}</h1><div class="cols"><p>${esc(FILL)}</p><p>${esc(FILL.slice(120))}</p><p>${esc(FILL.slice(260))}</p></div></div>`;
        q('h1').style.fontSize = fsText(l.text.length, .16, .12) + 'px';
      },
      word: karaokeMark('h1 span')
    },
    graffiti: {
      build() { root.innerHTML = '<div class="wall"></div><div class="tags"></div>'; },
      word(l, i) {
        const box = q('.tags'); box.style.fontSize = cfg.scale * Math.min(H() * .17, Math.sqrt(W() * H() * .35 / (l.text.length * .7 + 4))) + 'px';
        for (let k = box.children.length; k <= i; k++) {
          const c = ['#ff2d95', '#e3f20a', '#22d3ee', '#ffffff', '#39ff88'][(k + ctx.lineIndex()) % 5];
          const e = document.createElement('span'); e.textContent = l.words[k];
          e.style.cssText = `color:${c};--rot:${((rnd(k * 3 + ctx.lineIndex()) - .5) * 14).toFixed(1)}deg`;
          box.appendChild(e);
        }
      }
    },
    sign: {
      build(l) { root.innerHTML = `<div class="brick"></div><div class="top">${esc(l.text)}</div><b class="w"></b>`; },
      ...bigWord(.8, .26, 'flick')
    },
    matrix: {
      build() {
        root.innerHTML = '<canvas class="mx"></canvas><b class="w H"></b>';
        const c = q('.mx'); c.width = Math.ceil(W() / 2); c.height = Math.ceil(H() / 2);
        mx = { c, g: c.getContext('2d'), cols: Array.from({ length: Math.ceil(c.width / 9) }, () => Math.random() * -50), last: 0 };
        mx.g.fillStyle = '#000'; mx.g.fillRect(0, 0, c.width, c.height);
      },
      ...bigWord(.8, .26),
      frame() {
        if (!mx || !mx.c.isConnected) return;
        const n = performance.now(); if (n - mx.last < 50) return; mx.last = n;
        const { g, c, cols } = mx; g.fillStyle = 'rgba(0,0,0,.12)'; g.fillRect(0, 0, c.width, c.height);
        g.font = '10px monospace'; g.fillStyle = '#00ff66';
        cols.forEach((y, k) => { g.fillText(MCH[Math.random() * MCH.length | 0], k * 9, y * 10); cols[k] = y * 10 > c.height && Math.random() > .97 ? 0 : y + 1; });
      }
    },
    note: {
      build(l) { root.innerHTML = `<div class="sheet2"><p>${spans(l.words)}</p></div>`; q('p').style.fontSize = fsText(l.text.length, .25, .12) + 'px'; },
      word(l, i) { qa('p span').forEach((s, k) => { s.classList.toggle('vis', k <= i); s.classList.toggle('now', k === i); }); }
    },
    bounce: {
      build(l) { root.innerHTML = `<div class="kb"><i class="ball"></i><p class="H">${spans(l.words)}</p></div>`; q('p').style.fontSize = fsText(l.text.length, .3, .13) + 'px'; },
      word: karaokeMark('p span'),
      frame(l, i) {
        const ss = qa('p span'), s = ss[i], b = q('.ball'), box = q('.kb'); if (!s || !b) return;
        const nx = ss[i + 1] || s, p = progress(l, i), r1 = s.getBoundingClientRect(), r2 = nx.getBoundingClientRect(), rb = box.getBoundingClientRect();
        const x = (r1.left + r1.width / 2) * (1 - p) + (r2.left + r2.width / 2) * p - rb.left;
        const y = (r1.top * (1 - p) + r2.top * p) - rb.top - Math.sin(p * Math.PI) * r1.height * .9 - r1.height * .3;
        b.style.transform = `translate(${x}px,${y}px)`;
      }
    },
    zoom: { build() { root.innerHTML = '<div class="streak"></div><b class="w H"></b>'; }, ...bigWord(.85, .3, 'zm') },
    grid: {
      build(l) {
        const cells = Array.from({ length: 9 }, (_, k) => l.words[k % l.words.length]);
        root.innerHTML = `<div class="g9 H">${cells.map((w, k) => `<div data-i="${k % l.words.length}"><span>${esc(w)}</span></div>`).join('')}</div>`;
        const longest = Math.max(...l.words.map(w => w.length));
        q('.g9').style.fontSize = cfg.scale * Math.min(H() * .09, (Math.min(W(), H() * 1.5) / 3.3) / (longest * .7)) + 'px';
      },
      word(l, i) { qa('.g9 div').forEach(d => d.classList.toggle('on', +d.dataset.i === i)); }
    },
    list: {
      build() {
        const L = ctx.lines(), cur = ctx.lineIndex();
        root.style.setProperty('--ac', ctx.color());
        root.innerHTML = `<div class="lst">${L.map((x, k) => `<p class="${k < cur ? 'past' : k === cur ? 'now' : ''}">${esc(x.text || '♪')}</p>`).join('')}</div>`;
        const box = q('.lst'), el = box.children[cur];
        box.style.fontSize = cfg.scale * Math.min(H() * .065, W() * .04) + 'px';
        if (el) box.style.transform = `translateY(${H() * .45 - el.offsetTop - el.offsetHeight / 2}px)`;
      },
      word() {}
    },
    cinema: {
      build(l) {
        const a = ctx.art();
        root.innerHTML = `<div class="scr" ${a ? `style="background-image:url(${a})"` : ''}></div><div class="grain"></div><div class="bars"></div><div class="sub">${spans(l.words)}</div>`;
        q('.sub').style.fontSize = cfg.scale * Math.min(H() * .055, W() * .035) + 'px';
      },
      word(l, i) { qa('.sub span').forEach((s, k) => s.classList.toggle('on', k <= i)); }
    },
    jelly: {
      build() { root.innerHTML = '<i class="blob b1"></i><i class="blob b2"></i><i class="blob b3"></i><b class="w"></b>'; },
      ...bigWord(.85, .3, 'wob')
    },
    pixel: {
      build() { root.innerHTML = '<div class="stars"></div><div class="soul"></div><div class="dlg"><span class="tx"></span></div>'; },
      word() {},
      frame(l, i) {
        const p = progress(l, i), w = l.words[i];
        const txt = '* ' + l.words.slice(0, i).join(' ') + (i ? ' ' : '') + w.slice(0, Math.ceil(w.length * p));
        const el = q('.tx'); if (el && el.textContent !== txt) el.textContent = txt;
      }
    },
    stamp: {
      build() { root.innerHTML = '<div class="kraft"></div><div class="stamps"></div>'; },
      word(l, i) {
        const box = q('.stamps'); box.style.fontSize = cfg.scale * Math.min(H() * .13, Math.sqrt(W() * H() * .28 / (l.text.length * .75 + 4))) + 'px';
        for (let k = box.children.length; k <= i; k++) {
          const e = document.createElement('span'); e.textContent = l.words[k];
          e.style.setProperty('--rot', ((rnd(k + ctx.lineIndex() * 5) - .5) * 16).toFixed(1) + 'deg');
          box.appendChild(e);
        }
      }
    },
    liquid: { build() { root.innerHTML = '<i class="aur a1"></i><i class="aur a2"></i><b class="w H"></b>'; }, ...bigWord(.88, .34) },
    orbit: {
      build(l) {
        const n = l.words.length;
        root.innerHTML = `<div class="ring"></div><div class="orb">${l.words.map((w, k) => `<span data-i="${k}" style="--a:${(k / n * 360).toFixed(1)}deg">${esc(w)}</span>`).join('')}</div><b class="w H"></b>`;
      },
      word(l, i) { qa('.orb span').forEach(s => s.classList.toggle('now', +s.dataset.i === i)); const b = q('.w'); b.textContent = l.words[i]; b.style.fontSize = fsWord(l.words[i], .4, .16) + 'px'; replay(b); }
    },
    confetti: {
      build() { root.innerHTML = '<div class="cf"></div><b class="w H"></b>'; },
      word(l, i) {
        const b = q('.w'); b.textContent = l.words[i]; b.style.fontSize = fsWord(l.words[i], .8, .28) + 'px'; replay(b);
        q('.cf').innerHTML = Array.from({ length: 26 }, (_, k) => {
          const a = rnd(k + i * 31) * Math.PI * 2, d = 25 + rnd(k * 7 + i) * 30;
          return `<i style="--x:${(Math.cos(a) * d).toFixed(1)}vw;--y:${(Math.sin(a) * d).toFixed(1)}vh;--r:${(rnd(k) * 720).toFixed(0)}deg;background:${BRIGHT[k % BRIGHT.length]}"></i>`;
        }).join('');
      }
    },
    caption: {
      build(l) {
        const a = ctx.art(), prev = ctx.prevLines(1)[0] || '';
        root.innerHTML = `<div class="bgimg" ${a ? `style="background-image:url(${a})"` : ''}></div><div class="cap"><div class="pv">${esc(prev)}</div><p>${spans(l.words)}</p></div>`;
        q('p').style.fontSize = fsText(l.text.length, .22, .1) + 'px';
      },
      word(l, i) { qa('p span').forEach((s, k) => { s.classList.toggle('vis', k <= i); s.classList.toggle('now', k === i); }); }
    },
    mirror: { build() { root.innerHTML = '<div class="flr"></div><b class="w H"></b>'; }, ...bigWord(.8, .24) },
    tiles: {
      build(l) { root.innerHTML = `<div class="felt"></div><div class="rack"></div><div class="ln">${esc(l.text)}</div>`; },
      word(l, i) {
        const w = l.words[i].toUpperCase(), r = q('.rack'), n = [...w].length;
        r.style.fontSize = cfg.scale * Math.min(H() * .16, W() * .86 / (n * 1.15)) + 'px';
        r.innerHTML = [...w].map((c, k) => `<span style="--i:${k};--rot:${((rnd(k + i) - .5) * 8).toFixed(1)}deg">${esc(c)}<sub>${1 + Math.floor(rnd(c.charCodeAt(0)) * 9)}</sub></span>`).join('');
      }
    },
    postit: {
      build() { root.innerHTML = '<div class="cork"></div><div class="notes"></div>'; },
      word(l, i) {
        const box = q('.notes'); box.style.fontSize = cfg.scale * Math.min(H() * .085, Math.sqrt(W() * H() * .16 / (l.words.length * 3 + 6))) + 'px';
        for (let k = box.children.length; k <= i; k++) {
          const e = document.createElement('div'); e.innerHTML = `<i></i>${esc(l.words[k])}`;
          e.style.cssText = `--rot:${((rnd(k * 5 + ctx.lineIndex()) - .5) * 12).toFixed(1)}deg;background:${NOTES[(k + ctx.lineIndex()) % NOTES.length]}`;
          box.appendChild(e);
        }
      }
    },
    led: {
      build(l) { root.innerHTML = `<div class="panel"><b class="w H"></b></div><div class="ticker"><span>${esc((l.text + '   •   ').repeat(6))}</span></div>`; },
      ...bigWord(.75, .26)
    }
  };
}

// --- lyrics parsing & word timing ---
export function parseLRC(txt) {
  const out = [];
  for (const raw of String(txt || '').split(/\r?\n/)) {
    const ts = [...raw.matchAll(/\[(\d+):(\d+(?:[.:]\d+)?)\]/g)];
    const text = raw.replace(/\[[^\]]*\]/g, '').trim();
    for (const m of ts) out.push({ t: +m[1] * 60 + parseFloat(m[2].replace(':', '.')), text });
  }
  return out.sort((a, b) => a.t - b.t);
}
export function plainToLines(txt, durSec) {
  const ls = String(txt || '').split(/\r?\n/).map(s => s.trim()).filter(Boolean);
  const span = Math.max(ls.length * 2.5, (durSec || ls.length * 3.5) - 8);
  return ls.map((text, i) => ({ t: 4 + i * span / ls.length, text }));
}
export function retime(L) {
  L.forEach((l, i) => {
    l.words = l.text.split(/\s+/).filter(Boolean);
    let nx = L[i + 1]?.t; if (!isFinite(nx)) nx = l.t + 4;
    const dur = Math.max(.4, Math.min(nx - l.t - .05, Math.max(.8, l.words.length * .42)));
    const wt = l.words.map(w => w.length + 3), tot = wt.reduce((a, b) => a + b, 0) || 1;
    let acc = l.t; l.st = wt.map(w => { const s = acc; acc += dur * w / tot; return s; }); l.dur = Math.max(1, nx - l.t);
  });
  return L;
}
export function toLRC(L) {
  const f = t => { const m = Math.floor(t / 60), s = (t - m * 60).toFixed(2).padStart(5, '0'); return `[${String(m).padStart(2, '0')}:${s}]`; };
  return L.map(l => f(l.t) + l.text).join('\n');
}
