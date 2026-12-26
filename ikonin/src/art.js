// Semua icon dirakit jadi satu string SVG 1024x1024: dipakai buat preview dan buat PNG akhir.
const raw = import.meta.glob('/node_modules/lucide-static/icons/{message-circle,phone,camera,images,music,play,gamepad-2,globe,shopping-bag,map-pin,clock,calculator,calendar,mail,settings,folder,pencil,heart,send,users,bot,cloud-sun,wallet,book-open,tv,mic,zap,star,download,car}.svg', { query: '?raw', import: 'default', eager: true });
export const GLYPHS = Object.fromEntries(Object.entries(raw).map(([p, s]) => [p.split('/').pop().replace('.svg', ''), s.slice(s.indexOf('>', s.indexOf('<svg')) + 1, s.lastIndexOf('</svg>'))]));

export const BGS = [
  ['pinus', '#1F7A5A', '#0D4A38', '#FFF6E6'], ['merah', '#E0424F', '#8F1530', '#FFF6E6'], ['malam', '#2B4173', '#0F1A36', '#FFE9B0'],
  ['emas', '#FFD978', '#E59A2B', '#7A2415'], ['krem', '#FFF8EA', '#F0DDB8', '#C4243A'], ['es', '#D8F0FA', '#8CC4E0', '#1D3F66'],
  ['ungu', '#7A56C8', '#3A2378', '#FFE9F4'], ['pink', '#FFB3C7', '#EE6C90', '#FFFFFF'], ['arang', '#3B3F47', '#15171B', '#FFFFFF'], ['toska', '#3CC4B4', '#14716F', '#FFFFFF']
].map(([id, a, b, fg]) => ({ id, a, b, fg }));

const hat = (x, y, s, r, c = '#D7263D', d = '#A9182C') => `<g transform="translate(${x} ${y}) rotate(${r}) scale(${s})"><path d="M-190 0 C-170 -150 -60 -270 70 -260 C170 -250 235 -170 245 -70 C200 -125 165 -135 140 -120 C175 -80 190 -40 190 0Z" fill="${c}"/><path d="M140 -120 C100 -160 60 -170 20 -165 C80 -145 120 -90 130 0 L190 0 C190 -40 175 -80 140 -120Z" fill="${d}"/><circle cx="245" cy="-55" r="48" fill="#fff"/><rect x="-225" y="-38" width="450" height="88" rx="44" fill="#fff"/></g>`;
const eyes = (x1, x2, y, c = '#3A2230', k = 1) => [x1, x2].map(x => `<ellipse cx="${x}" cy="${y}" rx="${32 * k}" ry="${44 * k}" fill="${c}"/><circle cx="${x + 11 * k}" cy="${y - 17 * k}" r="${12 * k}" fill="#fff"/>`).join('');
const smile = (x, y, w, c = '#3A2230') => `<path d="M${x - w} ${y} Q${x} ${y + w * 1.1} ${x + w} ${y}" fill="none" stroke="${c}" stroke-width="20" stroke-linecap="round"/>`;
const blush = (x1, x2, y) => [x1, x2].map(x => `<circle cx="${x}" cy="${y}" r="32" fill="#FF8A95" opacity=".65"/>`).join('');
const star = (x, y, R, r, n = 5) => Array.from({ length: n * 2 }, (_, i) => { const a = Math.PI * i / n - Math.PI / 2, q = i % 2 ? r : R; return `${(x + Math.cos(a) * q).toFixed(1)},${(y + Math.sin(a) * q).toFixed(1)}`; }).join(' ');

export const CHARS = {
  bubble: ['Chat', '<path d="M372 400H652A130 130 0 0 1 782 530V620A130 130 0 0 1 652 750H480L350 850V748A130 130 0 0 1 242 620V530A130 130 0 0 1 372 400Z" fill="#FFF6E6"/>' + eyes(410, 614, 565) + smile(512, 625, 50) + blush(345, 679, 640) + hat(500, 412, 1, -6)],
  robot: ['Robot', '<rect x="196" y="530" width="70" height="150" rx="35" fill="#8FB8D0"/><rect x="758" y="530" width="70" height="150" rx="35" fill="#8FB8D0"/><rect x="236" y="410" width="552" height="400" rx="120" fill="#DCEEF7"/><rect x="292" y="480" width="440" height="250" rx="90" fill="#1D2B44"/><path d="M370 620Q415 550 460 620M564 620Q609 550 654 620" fill="none" stroke="#7DF0C8" stroke-width="28" stroke-linecap="round"/>' + smile(512, 655, 37, '#7DF0C8') + hat(505, 415, 1.05, -5, '#2E9E6B', '#1D7550')],
  rusa: ['Rusa', '<path d="M400 380C370 290 300 280 290 180M345 290C300 300 260 280 240 240M624 380C654 290 724 280 734 180M679 290C724 300 764 280 784 240" fill="none" stroke="#6B3F22" stroke-width="38" stroke-linecap="round"/><ellipse cx="265" cy="470" rx="100" ry="50" transform="rotate(20 265 470)" fill="#8A5530"/><ellipse cx="759" cy="470" rx="100" ry="50" transform="rotate(-20 759 470)" fill="#8A5530"/><path d="M512 340C660 340 730 440 730 560C730 740 640 850 512 850C384 850 294 740 294 560C294 440 364 340 512 340Z" fill="#B87443"/><ellipse cx="512" cy="705" rx="165" ry="130" fill="#EBC79C"/>' + eyes(415, 609, 530) + '<circle cx="512" cy="655" r="62" fill="#E0283C"/><circle cx="492" cy="634" r="17" fill="#fff" opacity=".8"/>' + smile(512, 755, 45)],
  salju: ['Boneka salju', '<circle cx="512" cy="700" r="185" fill="#EAF6FC"/><circle cx="512" cy="450" r="165" fill="#fff"/><path d="M362 560Q512 640 662 560L672 615Q512 700 352 615Z" fill="#D7263D"/><path d="M590 615L680 760L610 785L545 640Z" fill="#B31C32"/>' + eyes(450, 574, 420, '#26303C', .75) + '<path d="M505 460L625 492L505 505Z" fill="#F28C28"/>' + smile(500, 522, 34, '#26303C') + '<circle cx="512" cy="745" r="19" fill="#26303C"/><circle cx="512" cy="815" r="19" fill="#26303C"/><rect x="340" y="285" width="344" height="42" rx="21" fill="#26303C"/><rect x="400" y="130" width="224" height="175" rx="22" fill="#26303C"/><rect x="400" y="240" width="224" height="44" fill="#F4C95D"/>'],
  jahe: ['Kue jahe', '<g fill="#B8692E" stroke="#8D4A1B" stroke-width="16"><path d="M512 200C630 200 695 285 680 385C672 435 650 460 640 470L770 470C840 470 850 580 775 590L650 605L690 800C700 880 590 900 565 830L512 700L459 830C434 900 324 880 334 800L374 605L249 590C174 580 184 470 254 470L384 470C374 460 352 435 344 385C329 285 394 200 512 200Z" stroke-linejoin="round"/></g>' + eyes(450, 574, 335, '#3A2230', .75) + smile(512, 390, 48, '#FFF6E6') + '<path d="M250 515l22 25 22-25 22 25 22-25M688 515l22 25 22-25 22 25 22-25M350 800l24 22 24-22 24 22M602 822l24-22 24 22 24-22" fill="none" stroke="#FFF6E6" stroke-width="16" stroke-linecap="round" stroke-linejoin="round"/><circle cx="512" cy="530" r="25" fill="#D7263D"/><circle cx="512" cy="620" r="25" fill="#2E9E6B"/>'],
  pohon: ['Pohon', '<rect x="462" y="770" width="100" height="110" rx="18" fill="#7A4A28"/><path d="M512 470L770 760Q780 800 735 800H289Q244 800 254 760Z" fill="#1E8A5C"/><path d="M512 330L715 580Q722 615 685 615H339Q302 615 309 580Z" fill="#28A36F"/><path d="M512 200L650 400Q655 432 622 432H402Q369 432 374 400Z" fill="#36BD84"/>' + `<polygon points="${star(512, 195, 88, 40)}" fill="#FFD45C" stroke="#FFD45C" stroke-width="16" stroke-linejoin="round"/>` + [[455, 380, '#fff'], [565, 520, '#E0424F'], [420, 555, '#FFD45C'], [370, 735, '#E0424F'], [512, 700, '#fff'], [650, 735, '#FFD45C']].map(([x, y, c]) => `<circle cx="${x}" cy="${y}" r="27" fill="${c}"/>`).join('')],
  kado: ['Kado', '<rect x="270" y="470" width="484" height="370" rx="40" fill="#E0424F"/><rect x="235" y="380" width="554" height="130" rx="36" fill="#F2606B"/><rect x="457" y="380" width="110" height="460" fill="#FFD45C"/><path d="M512 380C420 370 320 330 340 245C360 170 480 210 512 380C544 210 664 170 684 245C704 330 604 370 512 380Z" fill="#FFD45C" stroke="#E5A92F" stroke-width="16" stroke-linejoin="round"/><rect x="467" y="330" width="90" height="75" rx="26" fill="#E5A92F"/>'],
  ornamen: ['Bola hias', '<path d="M512 0V210" stroke="#F4C95D" stroke-width="14"/><circle cx="512" cy="250" r="42" fill="none" stroke="#F4C95D" stroke-width="20"/><rect x="442" y="280" width="140" height="80" rx="20" fill="#F4C95D"/><circle cx="512" cy="590" r="260" fill="#D7263D"/><path d="M285 465l45 34 61-44 61 44 60-44 60 44 61-44 61 44 45-34" fill="none" stroke="#fff" stroke-width="22" stroke-linejoin="round"/><path d="M412 525H612A50 50 0 0 1 662 575V635A50 50 0 0 1 612 685H480L420 728V685H412A50 50 0 0 1 362 635V575A50 50 0 0 1 412 525Z" fill="#FFF6E6"/><g fill="#24365F"><circle cx="437" cy="605" r="24"/><circle cx="512" cy="605" r="24"/><circle cx="587" cy="605" r="24"/></g>'],
  permen: ['Permen', '<g transform="rotate(14 512 512)"><path id="pm" d="M430 850V380A125 125 0 0 1 680 380V430" fill="none" stroke="#fff" stroke-width="118" stroke-linecap="round"/><path d="M430 850V380A125 125 0 0 1 680 380V430" fill="none" stroke="#E0283C" stroke-width="118" stroke-dasharray="62 62"/></g>'],
  bintang: ['Bintang', `<polygon points="${star(512, 540, 330, 185)}" fill="#FFD45C" stroke="#FFD45C" stroke-width="70" stroke-linejoin="round"/>` + eyes(430, 594, 520) + smile(512, 590, 48) + blush(365, 659, 600)]
};

export const TOPS = {
  none: ['Kosong', ''],
  santa: ['Topi santa', hat(500, 335, .82, -8)],
  elf: ['Topi elf', hat(500, 335, .82, -8, '#2E9E6B', '#1D7550')],
  tanduk: ['Tanduk rusa', '<path d="M410 350C390 260 320 250 310 140M362 255C310 265 270 245 250 200M614 350C634 260 704 250 714 140M662 255C714 265 754 245 774 200" fill="none" stroke="#7A4A28" stroke-width="40" stroke-linecap="round"/><path d="M335 340Q512 270 689 340" fill="none" stroke="#D7263D" stroke-width="36" stroke-linecap="round"/>'],
  pesta: ['Topi pesta', '<path d="M512 90L640 335Q512 385 384 335Z" fill="#7A56C8"/><path d="M468 175L578 215M432 245L616 290" stroke="#FFD45C" stroke-width="28"/><circle cx="512" cy="95" r="42" fill="#FF7F9F"/>'],
  lampu: ['Lampu', '<path d="M-20 90Q256 290 512 170T1044 90" fill="none" stroke="#12372C" stroke-width="16"/>' + [[95, 168, '#FF5964'], [245, 222, '#FFD45C'], [400, 215, '#5BD6A0'], [560, 162, '#6EC1F2'], [715, 160, '#FF5964'], [870, 168, '#FFD45C']].map(([x, y, c]) => `<rect x="${x - 17}" y="${y - 12}" width="34" height="32" rx="8" fill="#12372C"/><ellipse cx="${x}" cy="${y + 58}" rx="36" ry="48" fill="${c}"/><ellipse cx="${x - 11}" cy="${y + 44}" rx="9" ry="16" fill="#fff" opacity=".7"/>`).join('')],
  holly: ['Daun holly', '<g transform="translate(765 270) rotate(25)"><path d="M0 0C-40 -30 -60 -20 -90 -60C-120 -30 -150 -40 -190 0C-150 40 -120 30 -90 60C-60 20 -40 30 0 0Z" fill="#2E9E6B" stroke="#1D7550" stroke-width="10"/><path d="M0 0C-30 40 -20 60 -60 90C-30 120 -40 150 0 190C40 150 30 120 60 90C20 60 30 40 0 0Z" fill="#36BD84" stroke="#1D7550" stroke-width="10"/><g fill="#E0283C"><circle cx="8" cy="-22" r="38"/><circle cx="-34" cy="24" r="38"/><circle cx="38" cy="32" r="38"/></g></g>'],
  pita: ['Pita', '<g transform="translate(512 270)"><path d="M0 0C-90 -110 -230 -120 -220 0C-230 120 -90 110 0 0C90 110 230 120 220 0C230 -120 90 -110 0 0Z" fill="#E0424F" stroke="#A9182C" stroke-width="14" stroke-linejoin="round"/><rect x="-46" y="-50" width="92" height="100" rx="30" fill="#A9182C"/></g>']
};
const ONHEAD = ['santa', 'elf', 'tanduk', 'pesta', 'pita'];

export const SHAPES = {
  hp: ['Ikut HP', 'M512 0C860 0 1024 164 1024 512S860 1024 512 1024S0 860 0 512S164 0 512 0Z'],
  bulat: ['Bulat', 'M512 0A512 512 0 0 1 512 1024A512 512 0 0 1 512 0Z'],
  kotak: ['Kotak', 'M150 0H874A150 150 0 0 1 1024 150V874A150 150 0 0 1 874 1024H150A150 150 0 0 1 0 874V150A150 150 0 0 1 150 0Z'],
  hati: ['Hati', 'M512 985C250 800 10 610 10 340C10 160 140 50 290 50C390 50 470 100 512 180C554 100 634 50 734 50C884 50 1014 160 1014 340C1014 610 774 800 512 985Z'],
  tetes: ['Daun', 'M512 0H1024V512A512 512 0 0 1 512 1024H0V512A512 512 0 0 1 512 0Z'],
  polos: ['Tanpa latar', null]
};

const FLAKES = [[90, 130, 14], [230, 70, 9], [150, 330, 11], [60, 520, 16], [130, 720, 10], [70, 900, 13], [260, 930, 9], [450, 965, 14], [640, 940, 10], [820, 900, 16], [950, 780, 10], [900, 600, 13], [970, 430, 9], [880, 290, 15], [960, 120, 11], [760, 80, 13], [380, 55, 8], [580, 60, 10], [200, 840, 12], [890, 960, 8]];

export const bgOf = d => d.bg === 'custom' ? { a: d.color, b: d.color, fg: lum(d.color) > .6 ? '#3A2230' : '#FFFFFF' } : BGS.find(b => b.id === d.bg) || BGS[0];
const lum = h => { const n = parseInt(h.slice(1), 16); return (.299 * (n >> 16) + .587 * (n >> 8 & 255) + .114 * (n & 255)) / 255; };

let uid = 0;
/** square: true = tanpa potongan bentuk (buat icon adaptif). */
export function svg(d, { square = false } = {}) {
  const b = bgOf(d), id = 'i' + (++uid), polos = d.shape === 'polos', shape = SHAPES[d.shape]?.[1];
  const head = ONHEAD.includes(d.top) && d.src !== 'char';
  let art = '';
  if (d.src === 'char') art = CHARS[d.char][1];
  else if (d.src === 'glyph') art = `<g transform="translate(512 ${head ? 590 : 512}) scale(${head ? 20 : 23}) translate(-12 -12)" fill="none" stroke="${b.fg}" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">${GLYPHS[d.glyph]}</g>`;
  else if (d.img) {
    const full = d.src === 'foto' && !head, s = full ? 1024 : d.src === 'foto' ? 640 : head ? 560 : 700, y = head ? 600 : 512, c = 'p' + id;
    art = full ? `<image href="${d.img}" width="1024" height="1024" preserveAspectRatio="xMidYMid slice"/>`
      : d.src === 'foto' ? `<clipPath id="${c}"><rect x="${512 - s / 2}" y="${y - s / 2}" width="${s}" height="${s}" rx="150"/></clipPath><g clip-path="url(#${c})"><image href="${d.img}" x="${512 - s / 2}" y="${y - s / 2}" width="${s}" height="${s}" preserveAspectRatio="xMidYMid slice"/></g>`
      : `<image href="${d.img}" x="${512 - s / 2}" y="${y - s / 2}" width="${s}" height="${s}"/>`;
  }
  const z = d.zoom || 1, [tx, ty] = d.pos || [0, 0];
  const top = TOPS[d.top]?.[1] || '';
  art = `<g transform="translate(${512 + tx} ${512 + ty}) scale(${z}) translate(-512 -512)">${art}${head ? top : ''}</g>` + (head ? '' : d.src === 'char' && ONHEAD.includes(d.top) ? '' : top);
  const snow = d.snow ? `<g fill="${lum(b.a) > .8 ? '#9CC9E0' : '#fff'}" opacity=".85">${FLAKES.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}"/>`).join('')}</g>` : '';
  const clip = !square && shape;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 1024 1024"><defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${b.a}"/><stop offset="1" stop-color="${b.b}"/></linearGradient>${clip ? `<clipPath id="c${id}"><path d="${shape}"/></clipPath>` : ''}</defs><g${clip ? ` clip-path="url(#c${id})"` : ''}>${polos ? '' : `<rect width="1024" height="1024" fill="url(#${id})"/>`}${polos ? '' : snow}${art}</g></svg>`;
}
export const svgUrl = (d, o) => 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg(d, o));

export function loadImg(src) {
  return new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error('Gambar gak bisa dibuka')); i.src = src; });
}
export async function toPng(d, o, size = 432) {
  const i = await loadImg(svgUrl(d, o)), c = document.createElement('canvas');
  await i.decode().catch(() => {});
  c.width = c.height = size;
  c.getContext('2d').drawImage(i, 0, 0, size, size);
  return c.toDataURL('image/png');
}
/** Kecilin foto galeri jadi kotak 512 biar enteng disimpen. */
export async function photo(file) {
  const u = URL.createObjectURL(file);
  try {
    const i = await loadImg(u), c = document.createElement('canvas'), s = Math.min(i.naturalWidth, i.naturalHeight);
    if (!s) throw new Error('Gambar kosong');
    c.width = c.height = 512;
    c.getContext('2d').drawImage(i, (i.naturalWidth - s) / 2, (i.naturalHeight - s) / 2, s, s, 0, 0, 512, 512);
    return c.toDataURL('image/webp', .9);
  } finally { URL.revokeObjectURL(u); }
}

const GUESS = [[/claude|gpt|gemini|copilot|assistant|\bai\b/, 'bot'], [/whatsapp|messag|chat|pesan|line|discord/, 'message-circle'], [/telegram/, 'send'], [/dialer|phone|telepon/, 'phone'], [/camera|kamera/, 'camera'], [/gallery|galeri|photo|foto/, 'images'], [/music|musik|spotify|audio|putarin/, 'music'], [/youtube|video|tiktok|netflix|player/, 'play'], [/game|roblox|minecraft|mojang|legend/, 'gamepad-2'], [/chrome|browser|internet|firefox/, 'globe'], [/shop|toko|store|lazada/, 'shopping-bag'], [/map|peta/, 'map-pin'], [/clock|jam|alarm/, 'clock'], [/calculator|kalkulator/, 'calculator'], [/calendar|kalender/, 'calendar'], [/mail|surel/, 'mail'], [/setting|setelan|pengaturan/, 'settings'], [/file|berkas/, 'folder'], [/note|catatan/, 'pencil'], [/instagram/, 'camera'], [/facebook|contact|kontak/, 'users'], [/weather|cuaca/, 'cloud-sun'], [/bank|pay|dana|wallet|ovo/, 'wallet'], [/book|buku/, 'book-open'], [/tv/, 'tv'], [/record|perekam/, 'mic'], [/gojek|grab|car|drive/, 'car']];
export const guess = a => (GUESS.find(([r]) => r.test((a.label + ' ' + a.id.split('/')[0]).toLowerCase())) || [0, 'star'])[1];
