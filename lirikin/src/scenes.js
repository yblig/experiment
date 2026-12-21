// Kinetic lyric scenes. Each scene builds DOM for one lyric line, then reacts to
// the current word (word) and optionally every frame (frame).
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
  { id: 'minimal', name: 'Minimalis', c: '#9fe7e0' }
];
let chatHist = [];
const STK = ['#ff2d95', '#e3f20a', '#2418e6', '#39ff88', '#ff7a00', '#ffffff'];

const FILL = 'The old station had not seen a train in years, yet every evening the lamps along the platform flickered on as if someone were still expected. A boy on a bicycle rode past the ticket window and counted the posters peeling from the wall. Somewhere above the market a radio played too loud, and the woman who sold oranges hummed along without knowing the words. When the rain started nobody hurried; they only pulled their collars higher and kept walking toward the river, where the bridge lights came on one by one and the water carried them away. By morning the posters had changed again, and the town pretended not to notice.';

export const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const W = () => innerWidth, H = () => innerHeight;
const fsWord = (w, wf, hf) => Math.min(H() * hf, W() * wf / (Math.max(2, [...w].length) * .66));
const fsText = (n, area, cap) => Math.min(H() * cap, Math.sqrt(W() * H() * area / (Math.max(6, n) * .72)));
const replay = (el, c = 'in') => { el.classList.remove(c); void el.offsetWidth; el.classList.add(c); };
const spans = ws => ws.map((w, i) => `<span data-i="${i}">${esc(w)}</span>`).join(' ');

export function makeScenes(root, ctx) {
  const q = s => root.querySelector(s), qa = s => root.querySelectorAll(s);
  return {
    pop: {
      build() { root.innerHTML = '<b class="w H"></b>'; },
      word(l, i) { const b = q('.w'); b.textContent = l.words[i]; b.style.fontSize = fsWord(l.words[i], .9, .36) + 'px'; replay(b); }
    },
    karaoke: {
      build(l) { root.innerHTML = `<p class="H">${spans(l.words)}</p>`; q('p').style.fontSize = fsText(l.text.length, .42, .17) + 'px'; },
      word(l, i) { qa('span').forEach((s, k) => s.className = k < i ? 'past' : k === i ? 'now' : ''); }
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
        const a = (ctx.lineIndex() * 97) % 300, pre = FILL.slice(a, a + 260), post = FILL.slice(0, 320);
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
    tunnel: {
      build() { root.innerHTML = [0, 1, 2, 3, 4, 5].map(d => `<i style="--d:${d}"></i>`).join('') + '<b class="w H"></b>'; },
      word(l, i) { const b = q('.w'); b.textContent = l.words[i]; b.style.fontSize = fsWord(l.words[i], .7, .24) + 'px'; replay(b); }
    },
    neon: {
      build() { root.innerHTML = '<div class="box"><b class="w2 H"></b><b class="w H"></b></div>'; },
      word(l, i) { const w = l.words[i], f = fsWord(w, .85, .28) + 'px'; for (const b of qa('.box b')) { b.textContent = w; b.style.fontSize = f; } replay(q('.box')); },
      frame() { const b = q('.w'); if (b) b.style.transform = ctx.pulse() > .45 ? `translate(${(Math.random() - .5) * 18}px,${(Math.random() - .5) * 8}px)` : ''; }
    },
    stack: {
      build(l) {
        root.innerHTML = '<div class="rows H">' + [0, 1, 2, 3, 4].map(r => `<div class="row" style="--r:${r}">${spans(l.words)}</div>`).join('') + '</div>';
        q('.rows').style.fontSize = Math.min(H() * .14, W() * .95 / (l.text.length * .7 + 1)) + 'px';
      },
      word(l, i) { qa('.row span').forEach(s => s.classList.toggle('now', +s.dataset.i === i)); }
    },
    type: {
      build(l) { root.innerHTML = '<div class="tw"><span class="tx"></span><i class="cur"></i></div>'; q('.tw').style.fontSize = fsText(l.text.length, .3, .12) + 'px'; },
      word() {},
      frame(l, i) {
        const t = ctx.time(), nx = l.st[i + 1] ?? l.st[i] + .5, p = Math.min(1, Math.max(0, (t - l.st[i]) / Math.max(.15, nx - l.st[i])));
        const w = l.words[i], txt = l.words.slice(0, i).join(' ') + (i ? ' ' : '') + w.slice(0, Math.ceil(w.length * p));
        const el = q('.tx'); if (el && el.textContent !== txt) el.textContent = txt;
      }
    },
    split: {
      build() { root.innerHTML = '<div class="sp H"><b class="a"></b><b class="b"></b></div>'; },
      word(l, i) { const w = l.words[i], f = fsWord(w, .85, .34) + 'px'; for (const b of qa('.sp b')) { b.textContent = w; b.style.fontSize = f; replay(b, 'go'); } }
    },
    chat: {
      build(l) {
        const old = chatHist.slice(-4).map((x, k, a) => `<div class="bb ${(a.length - k) % 2 ? 'me' : ''} old">${esc(x)}</div>`).join('');
        root.innerHTML = `<div class="thread">${old}<div class="bb new ${chatHist.length % 2 ? '' : 'me'}"></div></div>`;
        q('.thread').style.fontSize = Math.min(H() * .07, W() * .04) + 'px';
        chatHist.push(l.text); if (chatHist.length > 20) chatHist = chatHist.slice(-8);
      },
      word(l, i) { q('.bb.new').textContent = l.words.slice(0, i + 1).join(' '); }
    },
    flip: {
      build() { root.innerHTML = '<b class="w H"></b>'; },
      word(l, i) { const b = q('.w'); b.textContent = l.words[i]; b.style.fontSize = fsWord(l.words[i], .85, .32) + 'px'; replay(b, 'fl'); }
    },
    marquee: {
      build(l) {
        const row = esc((l.text + '  ·  ').repeat(4));
        root.innerHTML = '<div class="mq H">' + [0, 1, 2, 3, 4].map(r => `<div style="--r:${r}"><span>${row}</span></div>`).join('') + '</div><b class="w H"></b>';
      },
      word(l, i) { const b = q('.w'); b.textContent = l.words[i]; b.style.fontSize = fsWord(l.words[i], .75, .26) + 'px'; replay(b); }
    },
    wave: {
      build(l) { root.innerHTML = `<div class="wv H"></div><div class="ln">${esc(l.text)}</div><div class="sun"></div>`; },
      word(l, i) {
        const w = l.words[i], el = q('.wv'); el.style.fontSize = fsWord(w, .85, .3) + 'px';
        el.innerHTML = [...w].map((c, k) => `<span style="--i:${k}">${esc(c)}</span>`).join('');
      }
    },
    sticker: {
      build() { root.innerHTML = '<div class="stk2 H"></div>'; },
      word(l, i) {
        const box = q('.stk2'); if (i === 0) box.innerHTML = '';
        box.style.fontSize = Math.min(H() * .14, Math.sqrt(W() * H() * .3 / (l.text.length * .8 + 4))) + 'px';
        for (let k = box.children.length; k <= i; k++) {
          const r = Math.sin((k + 1) * 9.7 + ctx.lineIndex()), bg = STK[(k + ctx.lineIndex()) % STK.length];
          const e = document.createElement('span'); e.textContent = l.words[k];
          e.style.cssText = `--rot:${(r * 9).toFixed(1)}deg;background:${bg};color:${bg === '#2418e6' || bg === '#ff2d95' ? '#fff' : '#111'}`;
          box.appendChild(e);
        }
      }
    },
    retro: {
      build() { root.innerHTML = '<div class="sky"></div><div class="rsun"></div><div class="floor"></div><b class="w H"></b>'; },
      word(l, i) { const b = q('.w'); b.textContent = l.words[i]; b.style.fontSize = fsWord(l.words[i], .8, .26) + 'px'; replay(b); }
    },
    rain: {
      build(l) { root.innerHTML = `<div class="rn H"></div><div class="ln">${esc(l.text)}</div>`; },
      word(l, i) {
        const w = l.words[i], el = q('.rn'); el.style.fontSize = fsWord(w, .85, .3) + 'px';
        el.innerHTML = [...w].map((c, k) => `<span style="--i:${k};--x:${(Math.sin(k * 3.1) * 30).toFixed(0)}deg">${esc(c)}</span>`).join('');
      }
    },
    minimal: {
      build(l) { root.innerHTML = `<p>${spans(l.words)}</p>`; q('p').style.fontSize = fsText(l.text.length, .3, .11) + 'px'; },
      word(l, i) { qa('span').forEach((s, k) => s.className = k < i ? 'past' : k === i ? 'now' : ''); }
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
