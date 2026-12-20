// Skin catalogue + canvas painters for cube faces. Every skin is drawn in code; a set of
// skins uses real photographed CC0 textures (Poly Haven) under the cute face.
const IMG = {};
const TEX_FILES = { wood: 'tex/wood.jpg', darkwood: 'tex/darkwood.jpg', denim: 'tex/denim.jpg', leather: 'tex/leather.jpg',
  brick: 'tex/brick.jpg', roof: 'tex/roof.jpg', metal: 'tex/metal.jpg', rust: 'tex/rust.jpg', marble: 'tex/marble.jpg',
  snow: 'tex/snow.jpg', sand: 'tex/sand.jpg' };

export function loadSkinImages() {
  return Promise.all(Object.entries(TEX_FILES).map(([k, src]) => new Promise(res => {
    const im = new Image(); im.onload = () => { IMG[k] = im; res(); }; im.onerror = () => res(); im.src = src;
  })));
}

// acc: ears | bunny | antenna | antenna2 | crown | beak | snout | band | frog | horns | leaf | propeller
export const SKINS = [
  { id: 'merah', name: 'Merah', color: '#ff4d5e', price: 0 },
  { id: 'biru', name: 'Biru', color: '#3f8cff', price: 0 },
  { id: 'hijau', name: 'Hijau', color: '#2fcf78', price: 0 },
  { id: 'kuning', name: 'Kuning', color: '#ffc53d', price: 0 },
  { id: 'gby', name: 'GBY', color: '#30344a', price: 0, face: 'gby', acc: 'band', band: '#15161c', top: '#f4f6fb', special: true },
  { id: 'ungu', name: 'Ungu', color: '#9b5cff', price: 40 },
  { id: 'oranye', name: 'Oranye', color: '#ff8a3d', price: 40 },
  { id: 'pink', name: 'Pink', color: '#ff6fb5', price: 40 },
  { id: 'tosca', name: 'Tosca', color: '#1fc8bd', price: 40 },
  { id: 'langit', name: 'Langit', color: '#4fc8ff', price: 60 },
  { id: 'limau', name: 'Limau', color: '#a3dc2e', price: 60 },
  { id: 'coklat', name: 'Cokelat', color: '#a8683e', price: 60 },
  { id: 'abu', name: 'Abu Keren', color: '#76839a', price: 60 },
  { id: 'kucing', name: 'Kucing Oren', color: '#ff9a35', price: 120, face: 'cat', acc: 'ears', pattern: 'tabby' },
  { id: 'kucinghitam', name: 'Kucing Hitam', color: '#3a3e58', price: 150, face: 'cat', acc: 'ears', eye: '#ffd23f' },
  { id: 'katak', name: 'Katak', color: '#45d35f', price: 150, face: 'frog', acc: 'frog' },
  { id: 'bebek', name: 'Bebek', color: '#ffd52e', price: 150, face: 'basic', acc: 'beak' },
  { id: 'babi', name: 'Babi', color: '#ff9fb4', price: 150, face: 'basic', acc: 'snout', acc2: 'ears' },
  { id: 'kelinci', name: 'Kelinci', color: '#ff8ccc', price: 150, face: 'basic', acc: 'bunny', top: '#fff1f8' },
  { id: 'panda', name: 'Panda', color: '#4a4e63', price: 160, face: 'panda', acc: 'ears', top: '#f7f7fa', earColor: '#23252f' },
  { id: 'sapi', name: 'Sapi', color: '#6c4f3c', price: 160, face: 'basic', pattern: 'spots', top: '#fafafa', acc: 'horns' },
  { id: 'semangka', name: 'Semangka', color: '#ff4f6d', price: 160, face: 'basic', pattern: 'melon' },
  { id: 'donat', name: 'Donat', color: '#ff86c0', price: 160, face: 'basic', pattern: 'sprinkle', sideColor: '#d9964a' },
  { id: 'pizza', name: 'Pizza', color: '#ffb23f', price: 170, face: 'basic', pattern: 'pepperoni', sideColor: '#e3a05a' },
  { id: 'burger', name: 'Burger', color: '#e3943d', price: 180, face: 'basic', pattern: 'burger' },
  { id: 'eskrim', name: 'Es Krim', color: '#ffb3d9', price: 180, face: 'basic', pattern: 'drip', top: '#ffe3f1' },
  { id: 'robot', name: 'Robot', color: '#8fa0b8', price: 200, face: 'robot', acc: 'antenna', pattern: 'bolts' },
  { id: 'alien', name: 'Alien', color: '#78ec55', price: 200, face: 'alien', acc: 'antenna2' },
  { id: 'zombie', name: 'Zombie', color: '#6eb866', price: 200, face: 'zombie', pattern: 'stitch' },
  { id: 'ninja', name: 'Ninja', color: '#2a2e45', price: 220, face: 'ninja', acc: 'band', band: '#ff3b4e' },
  { id: 'harimau', name: 'Harimau', color: '#ff8a1c', price: 220, face: 'cat', acc: 'ears', pattern: 'tiger' },
  { id: 'kayu', name: 'Kayu', color: '#b47a45', price: 200, face: 'basic', tex: 'wood' },
  { id: 'kayugelap', name: 'Kayu Jati', color: '#8a3f22', price: 220, face: 'basic', tex: 'darkwood' },
  { id: 'jeans', name: 'Jeans', color: '#4a80c4', price: 220, face: 'basic', tex: 'denim' },
  { id: 'kulit', name: 'Jaket Kulit', color: '#8f4d22', price: 220, face: 'basic', tex: 'leather' },
  { id: 'bata', name: 'Bata', color: '#c7543c', price: 240, face: 'basic', tex: 'brick' },
  { id: 'genteng', name: 'Genteng', color: '#b9532b', price: 240, face: 'basic', tex: 'roof' },
  { id: 'besi', name: 'Pelat Besi', color: '#66744f', price: 260, face: 'robot', tex: 'metal' },
  { id: 'karat', name: 'Karatan', color: '#c96a2b', price: 260, face: 'zombie', tex: 'rust' },
  { id: 'marmer', name: 'Marmer', color: '#cdb07a', price: 280, face: 'basic', tex: 'marble' },
  { id: 'salju', name: 'Manusia Salju', color: '#8fc0ea', price: 280, face: 'basic', tex: 'snow', acc: 'snout', snoutColor: '#ff8a2a' },
  { id: 'pasir', name: 'Istana Pasir', color: '#c9ad7f', price: 260, face: 'basic', tex: 'sand', acc: 'crown', crownColor: '#e0c48c' },
  { id: 'lava', name: 'Lava', color: '#ff5a1f', price: 320, face: 'angry', pattern: 'lava' },
  { id: 'es', name: 'Es Batu', color: '#8fe3ff', price: 320, face: 'basic', pattern: 'ice' },
  { id: 'galaksi', name: 'Galaksi', color: '#5a3fd6', price: 380, face: 'basic', pattern: 'galaxy' },
  { id: 'pelangi', name: 'Pelangi', color: '#b45cff', price: 400, face: 'basic', pattern: 'rainbow' },
  { id: 'raja', name: 'Raja', color: '#ffc21a', price: 500, face: 'cool', acc: 'crown', pattern: 'gold' },
  { id: 'emas', name: 'Sultan Emas', color: '#f2b705', price: 600, face: 'cool', acc: 'crown', pattern: 'gold', crownColor: '#ff4d8d' },
];
export const SKIN_BY_ID = Object.fromEntries(SKINS.map(s => [s.id, s]));
export const skinOf = id => SKIN_BY_ID[id] || SKINS[0];

// ---------- colour helpers ----------
export function hexToRgb(h) { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
export function shade(hex, f) { // f<0 darker, f>0 lighter
  const [r, g, b] = hexToRgb(hex); const m = c => Math.round(f < 0 ? c * (1 + f) : c + (255 - c) * f);
  return `rgb(${m(r)},${m(g)},${m(b)})`;
}
export function shadeRgb(hex, f) { const [r, g, b] = hexToRgb(hex); const m = c => Math.round(f < 0 ? c * (1 + f) : c + (255 - c) * f); return [m(r), m(g), m(b)]; }

function mkCanvas(w, h = w) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }

function rngFrom(seed) { let s = 0; for (const ch of seed) s = (s * 31 + ch.charCodeAt(0)) >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }

function fillBase(ctx, S, skin, isTop) {
  const base = isTop ? (skin.top || skin.color) : (skin.sideColor || skin.color);
  if (skin.tex && IMG[skin.tex]) {
    ctx.drawImage(IMG[skin.tex], 0, 0, S, S);
    const g = ctx.createLinearGradient(0, 0, 0, S);
    g.addColorStop(0, 'rgba(255,255,255,0.18)'); g.addColorStop(1, 'rgba(0,0,0,0.12)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, S, S);
    return;
  }
  const g = ctx.createLinearGradient(0, 0, S, S);
  g.addColorStop(0, shade(base, 0.22)); g.addColorStop(0.55, base); g.addColorStop(1, shade(base, -0.12));
  ctx.fillStyle = g; ctx.fillRect(0, 0, S, S);
}

function drawPattern(ctx, S, skin, isTop) {
  const r = rngFrom(skin.id + (isTop ? 't' : 's'));
  const p = skin.pattern;
  ctx.save();
  if (p === 'tabby' || p === 'tiger') {
    ctx.fillStyle = p === 'tiger' ? 'rgba(40,20,10,0.85)' : shade(skin.color, -0.28);
    for (let k = 0; k < 5; k++) { const y = 20 + k * S / 5.2; ctx.beginPath(); ctx.moveTo(0, y); ctx.quadraticCurveTo(S * 0.18, y + 10, S * 0.3, y - 2); ctx.lineTo(S * 0.3, y + 9); ctx.quadraticCurveTo(S * 0.16, y + 20, 0, y + 14); ctx.fill(); }
  } else if (p === 'spots') {
    ctx.fillStyle = '#2b2b33';
    for (let k = 0; k < 6; k++) { ctx.beginPath(); ctx.ellipse(r() * S, r() * S, 14 + r() * 22, 10 + r() * 16, r() * 3, 0, 7); ctx.fill(); }
  } else if (p === 'melon') {
    if (!isTop) { ctx.fillStyle = '#2f9e45'; ctx.fillRect(0, 0, S, S); ctx.fillStyle = '#7fd35a'; for (let k = 0; k < 6; k++) ctx.fillRect(k * S / 6 + 6, 0, 10, S); ctx.fillStyle = '#f4ffe9'; ctx.fillRect(0, 0, S, S * 0.12); }
    else { ctx.fillStyle = '#2a2224'; for (let k = 0; k < 9; k++) { ctx.beginPath(); ctx.ellipse(20 + r() * (S * 0.5), 20 + r() * (S - 40), 4, 7, 1, 0, 7); ctx.fill(); } }
  } else if (p === 'sprinkle') {
    if (isTop) { const cols = ['#fff', '#58d0ff', '#ffe14d', '#7cff7a', '#b48cff']; for (let k = 0; k < 34; k++) { ctx.save(); ctx.translate(r() * S, r() * S); ctx.rotate(r() * 3); ctx.fillStyle = cols[k % 5]; ctx.fillRect(-7, -2.5, 14, 5); ctx.restore(); } }
    else { ctx.fillStyle = skin.color; ctx.beginPath(); ctx.moveTo(0, 0); for (let x = 0; x <= S; x += 16) ctx.quadraticCurveTo(x + 8, 34 + r() * 22, x + 16, 26); ctx.lineTo(S, 0); ctx.fill(); }
  } else if (p === 'pepperoni') {
    if (isTop) { for (let k = 0; k < 6; k++) { const x = 20 + r() * (S * 0.55), y = 25 + r() * (S - 50); ctx.fillStyle = '#c4302b'; ctx.beginPath(); ctx.arc(x, y, 15, 0, 7); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,0.25)'; ctx.beginPath(); ctx.arc(x - 4, y - 4, 4, 0, 7); ctx.fill(); } }
  } else if (p === 'burger') {
    if (!isTop) { const L = [['#f2b35d', 0.28], ['#5ec44a', 0.1], ['#ffd23a', 0.1], ['#7a3a1e', 0.22], ['#e9a24e', 0.3]]; let y = 0; for (const [c, h] of L) { ctx.fillStyle = c; ctx.fillRect(0, y, S, h * S); y += h * S; } }
    else { ctx.fillStyle = '#fff6d8'; for (let k = 0; k < 10; k++) { ctx.beginPath(); ctx.ellipse(20 + r() * (S - 40), 20 + r() * (S - 40), 6, 3.5, r() * 3, 0, 7); ctx.fill(); } }
  } else if (p === 'drip') {
    if (!isTop) { ctx.fillStyle = '#f3c38a'; ctx.fillRect(0, 0, S, S); ctx.strokeStyle = 'rgba(140,80,30,0.35)'; ctx.lineWidth = 4; for (let k = -S; k < S; k += 22) { ctx.beginPath(); ctx.moveTo(k, 0); ctx.lineTo(k + S, S); ctx.stroke(); ctx.beginPath(); ctx.moveTo(k + S, 0); ctx.lineTo(k, S); ctx.stroke(); } ctx.fillStyle = skin.top; ctx.beginPath(); ctx.moveTo(0, 0); for (let x = 0; x <= S; x += 20) ctx.quadraticCurveTo(x + 10, 40 + r() * 40, x + 20, 30); ctx.lineTo(S, 0); ctx.fill(); }
  } else if (p === 'bolts') {
    ctx.fillStyle = 'rgba(40,50,70,0.5)'; for (const [x, y] of [[16, 16], [S - 16, 16], [16, S - 16], [S - 16, S - 16]]) { ctx.beginPath(); ctx.arc(x, y, 7, 0, 7); ctx.fill(); }
    ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 3; ctx.strokeRect(8, 8, S - 16, S - 16);
  } else if (p === 'stitch') {
    ctx.strokeStyle = '#2d3a2b'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(S * 0.15, S * 0.8); ctx.lineTo(S * 0.55, S * 0.6); ctx.stroke();
    for (let k = 0; k < 5; k++) { const x = S * 0.15 + k * S * 0.08, y = S * 0.8 - k * S * 0.04; ctx.beginPath(); ctx.moveTo(x - 4, y - 10); ctx.lineTo(x + 4, y + 10); ctx.stroke(); }
  } else if (p === 'lava') {
    ctx.fillStyle = '#3a1712'; ctx.fillRect(0, 0, S, S);
    ctx.strokeStyle = '#ffb02e'; ctx.shadowColor = '#ff6a00'; ctx.shadowBlur = 12; ctx.lineWidth = 6; ctx.lineCap = 'round';
    for (let k = 0; k < 7; k++) { ctx.beginPath(); let x = r() * S, y = r() * S; ctx.moveTo(x, y); for (let j = 0; j < 4; j++) { x += (r() - 0.5) * 70; y += (r() - 0.5) * 70; ctx.lineTo(x, y); } ctx.stroke(); }
  } else if (p === 'ice') {
    ctx.fillStyle = 'rgba(255,255,255,0.55)'; ctx.beginPath(); ctx.moveTo(10, 10); ctx.lineTo(S * 0.5, 10); ctx.lineTo(10, S * 0.5); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = 3; for (let k = 0; k < 4; k++) { ctx.beginPath(); ctx.moveTo(r() * S, r() * S); ctx.lineTo(r() * S, r() * S); ctx.stroke(); }
  } else if (p === 'galaxy') {
    const g = ctx.createRadialGradient(S * 0.3, S * 0.3, 5, S * 0.5, S * 0.5, S * 0.8); g.addColorStop(0, '#ff7ad9'); g.addColorStop(0.45, '#5a3fd6'); g.addColorStop(1, '#141047');
    ctx.fillStyle = g; ctx.fillRect(0, 0, S, S); ctx.fillStyle = '#fff';
    for (let k = 0; k < 40; k++) { ctx.globalAlpha = 0.4 + r() * 0.6; ctx.beginPath(); ctx.arc(r() * S, r() * S, r() * 2.6 + 0.6, 0, 7); ctx.fill(); }
    ctx.globalAlpha = 1;
  } else if (p === 'rainbow') {
    const cols = ['#ff4d5e', '#ff9a35', '#ffd23f', '#45d35f', '#3f8cff', '#9b5cff'];
    cols.forEach((c, k) => { ctx.fillStyle = c; ctx.fillRect(0, k * S / 6, S, S / 6 + 1); });
  } else if (p === 'gold') {
    const g = ctx.createLinearGradient(0, 0, S, S); g.addColorStop(0, '#fff3a6'); g.addColorStop(0.35, '#ffcc1a'); g.addColorStop(0.7, '#e09b00'); g.addColorStop(1, '#ffe066');
    ctx.fillStyle = g; ctx.fillRect(0, 0, S, S);
    ctx.fillStyle = 'rgba(255,255,255,0.55)'; ctx.beginPath(); ctx.moveTo(S * 0.1, 0); ctx.lineTo(S * 0.3, 0); ctx.lineTo(0, S * 0.3); ctx.lineTo(0, S * 0.1); ctx.fill();
  }
  ctx.restore();
}

function eye(ctx, x, y, r, opts = {}) {
  ctx.fillStyle = opts.white || '#fff'; ctx.beginPath(); ctx.ellipse(x, y, r * 1.05, r * 1.18, 0, 0, 7); ctx.fill();
  ctx.lineWidth = r * 0.18; ctx.strokeStyle = 'rgba(20,24,48,0.9)'; ctx.stroke();
  ctx.fillStyle = opts.pupil || '#1b2148'; ctx.beginPath(); ctx.ellipse(x + r * 0.38, y, r * 0.55, r * 0.66, 0, 0, 7); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x + r * 0.55, y - r * 0.3, r * 0.2, 0, 7); ctx.fill();
}

// Face on the top texture. Forward is +x (right side of the canvas); eyes stacked vertically.
function drawFace(ctx, S, skin) {
  const f = skin.face || 'basic';
  const ex = S * 0.66, e1 = S * 0.33, e2 = S * 0.67, er = S * 0.12;
  ctx.save();
  if (f === 'panda') {
    ctx.fillStyle = '#23252f';
    ctx.beginPath(); ctx.ellipse(ex - 4, e1, er * 1.6, er * 1.25, -0.5, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.ellipse(ex - 4, e2, er * 1.6, er * 1.25, 0.5, 0, 7); ctx.fill();
  }
  if (f === 'robot') {
    ctx.fillStyle = '#1d2433'; ctx.fillRect(ex - er, e1 - er * 1.2, er * 2.2, (e2 - e1) + er * 2.4);
    ctx.fillStyle = '#4dfcff'; ctx.shadowColor = '#4dfcff'; ctx.shadowBlur = 14;
    ctx.fillRect(ex - er * 0.2, e1 - er * 0.55, er * 1.1, er * 1.1); ctx.fillRect(ex - er * 0.2, e2 - er * 0.55, er * 1.1, er * 1.1);
    ctx.restore(); return;
  }
  if (f === 'alien') {
    ctx.fillStyle = '#121528';
    ctx.beginPath(); ctx.ellipse(ex, e1 + 4, er * 1.2, er * 1.7, -0.6, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.ellipse(ex, e2 - 4, er * 1.2, er * 1.7, 0.6, 0, 7); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.8)'; ctx.beginPath(); ctx.arc(ex + 6, e1 - 6, 5, 0, 7); ctx.fill(); ctx.beginPath(); ctx.arc(ex + 6, e2 - 10, 5, 0, 7); ctx.fill();
    ctx.restore(); return;
  }
  if (f === 'ninja') {
    ctx.fillStyle = '#f2d3b0'; ctx.fillRect(ex - er * 1.6, e1 - er * 1.5, er * 3.1, (e2 - e1) + er * 3);
  }
  if (f === 'zombie') {
    eye(ctx, ex, e1, er, { white: '#f4ffd8', pupil: '#7a1f1f' });
    ctx.strokeStyle = '#1d2a1b'; ctx.lineWidth = 7; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(ex - er, e2 - er); ctx.lineTo(ex + er, e2 + er); ctx.moveTo(ex + er, e2 - er); ctx.lineTo(ex - er, e2 + er); ctx.stroke();
  } else if (f === 'frog') {
    // frog eyes are 3D bumps; draw a wide smile
  } else if (f === 'gby') {
    // stickman-simple: two dot eyes + small smile
    ctx.fillStyle = '#15161c';
    ctx.beginPath(); ctx.ellipse(ex, e1 + 6, er * 0.42, er * 0.55, 0, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.ellipse(ex, e2 - 6, er * 0.42, er * 0.55, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(ex + 4, e1 + 2, 4, 0, 7); ctx.arc(ex + 4, e2 - 10, 4, 0, 7); ctx.fill();
  } else if (f === 'cool') {
    ctx.fillStyle = '#14162b';
    ctx.beginPath(); ctx.roundRect(ex - er * 1.1, e1 - er * 1.1, er * 2.2, er * 2.2, 10); ctx.fill();
    ctx.beginPath(); ctx.roundRect(ex - er * 1.1, e2 - er * 1.1, er * 2.2, er * 2.2, 10); ctx.fill();
    ctx.fillRect(ex - 4, e1, 8, e2 - e1);
    ctx.fillStyle = 'rgba(255,255,255,0.5)'; ctx.fillRect(ex - er * 0.6, e1 - er * 0.7, er * 0.5, er * 0.5); ctx.fillRect(ex - er * 0.6, e2 - er * 0.7, er * 0.5, er * 0.5);
  } else {
    const opts = skin.eye ? { white: skin.eye } : {};
    eye(ctx, ex, e1, er, opts); eye(ctx, ex, e2, er, opts);
    if (f === 'angry') {
      ctx.strokeStyle = '#1b1020'; ctx.lineWidth = 8; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(ex - er * 1.5, e1 - er * 0.6); ctx.lineTo(ex - er * 0.2, e1 + er * 0.4); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(ex - er * 1.5, e2 + er * 0.6); ctx.lineTo(ex - er * 0.2, e2 - er * 0.4); ctx.stroke();
    }
  }
  // blush
  if (!['robot', 'alien', 'cool'].includes(f)) {
    ctx.fillStyle = 'rgba(255,90,130,0.35)';
    ctx.beginPath(); ctx.ellipse(ex + er * 0.3, e1 - er * 1.7, er * 0.7, er * 0.4, 0, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.ellipse(ex + er * 0.3, e2 + er * 1.7, er * 0.7, er * 0.4, 0, 0, 7); ctx.fill();
  }
  // mouth (vertical smile toward the front edge)
  ctx.strokeStyle = '#1b2148'; ctx.lineWidth = S * 0.028; ctx.lineCap = 'round';
  const mx = S * 0.86, my = S * 0.5;
  ctx.beginPath();
  if (f === 'cat') { ctx.arc(mx - 6, my - 9, 9, -0.2, Math.PI * 0.75); ctx.moveTo(mx - 6, my + 9 + 9); ctx.arc(mx - 6, my + 9, 9, -Math.PI * 0.75, 0.2); }
  else if (f === 'frog') { ctx.arc(S * 0.62, my, S * 0.3, -0.75, 0.75); }
  else if (f === 'angry' || f === 'zombie') { ctx.moveTo(mx, my - 14); ctx.lineTo(mx - 6, my); ctx.lineTo(mx, my + 14); }
  else ctx.arc(mx - 10, my, 14, -1.1, 1.1);
  ctx.stroke();
  if (f === 'cat') { ctx.strokeStyle = 'rgba(30,30,50,0.7)'; ctx.lineWidth = 3; for (const s of [-1, 1]) for (const k of [-1, 1]) { ctx.beginPath(); ctx.moveTo(mx - 20, my + s * 34); ctx.lineTo(mx - 6 + k * 14, my + s * 62); ctx.stroke(); } }
  ctx.restore();
}

const cache = new Map();
export function skinCanvases(id) {
  if (cache.has(id)) return cache.get(id);
  const skin = skinOf(id);
  const S = 256;
  const top = mkCanvas(S); let c = top.getContext('2d');
  fillBase(c, S, skin, true); drawPattern(c, S, skin, true);
  // soft bevel highlight
  c.strokeStyle = 'rgba(255,255,255,0.35)'; c.lineWidth = 10; c.strokeRect(5, 5, S - 10, S - 10);
  drawFace(c, S, skin);
  const side = mkCanvas(128); c = side.getContext('2d');
  fillBase(c, 128, skin, false); drawPattern(c, 128, skin, false);
  const g = c.createLinearGradient(0, 0, 0, 128); g.addColorStop(0, 'rgba(255,255,255,0.12)'); g.addColorStop(1, 'rgba(0,0,30,0.28)');
  c.fillStyle = g; c.fillRect(0, 0, 128, 128);
  if (skin.id === 'gby') { // headband text on the side
    c.fillStyle = skin.band; c.fillRect(0, 22, 128, 30);
    c.fillStyle = '#fff'; c.font = '900 22px "Lilita One", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('GBY', 64, 38);
  }
  const res = { top, side };
  cache.set(id, res);
  return res;
}

// Small square preview (for menus): draws an isometric-ish cube into a canvas.
export function skinPreview(id, size = 128) {
  const { top, side } = skinCanvases(id);
  const cv = mkCanvas(size), c = cv.getContext('2d');
  const s = size * 0.62, x = (size - s) / 2, y = size * 0.1;
  c.fillStyle = 'rgba(0,0,40,0.18)'; c.beginPath(); c.ellipse(size / 2, size * 0.9, s * 0.55, s * 0.12, 0, 0, 7); c.fill();
  // front face
  c.save(); c.beginPath(); c.roundRect(x, y + s * 0.62, s, s * 0.5, s * 0.1); c.clip(); c.drawImage(side, x, y + s * 0.62, s, s * 0.5);
  c.fillStyle = 'rgba(0,0,30,0.12)'; c.fillRect(x, y + s * 0.62, s, s * 0.5); c.restore();
  // top face (rotate so forward points down = toward viewer)
  c.save(); c.beginPath(); c.roundRect(x, y, s, s * 0.7, s * 0.12); c.clip();
  c.translate(x + s / 2, y + s * 0.35); c.rotate(Math.PI / 2); c.scale(0.7, 1); c.drawImage(top, -s / 2, -s / 2, s, s); c.restore();
  c.strokeStyle = 'rgba(20,24,60,0.25)'; c.lineWidth = 2; c.beginPath(); c.roundRect(x, y, s, s * 1.12, s * 0.12); c.stroke();
  return cv;
}
