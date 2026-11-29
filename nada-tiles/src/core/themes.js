// Visual themes. Each song picks one; during play the palette rotates through
// the "journey" at every star (e.g. sunset orange → neon purple, like the
// classic tiles games).
export const THEMES = {
  sunset: { name: 'Senja',    bg: ['#ffb347', '#ff5e62', '#7a1f5c'], accent: '#ffe07a', glow: '#ffcf6e', scene: 'city' },
  neon:   { name: 'Neon',     bg: ['#3a0ca3', '#7b2ff7', '#f72585'], accent: '#4cc9f0', glow: '#c77dff', scene: 'city' },
  ocean:  { name: 'Samudra',  bg: ['#0a9396', '#005f73', '#001d3d'], accent: '#94fbff', glow: '#7df9ff', scene: 'waves' },
  galaxy: { name: 'Galaksi',  bg: ['#5a189a', '#240046', '#06011a'], accent: '#ffd166', glow: '#b8a1ff', scene: 'stars' },
  candy:  { name: 'Permen',   bg: ['#ffafcc', '#ff70a6', '#9d4edd'], accent: '#fff3b0', glow: '#ffd6ff', scene: 'bubbles' },
  forest: { name: 'Hutan',    bg: ['#b7e4c7', '#2d6a4f', '#081c15'], accent: '#e9ff70', glow: '#95d5b2', scene: 'mountains' },
  sakura: { name: 'Sakura',   bg: ['#ffe5ec', '#ffb3c6', '#c9184a'], accent: '#ffffff', glow: '#ffc8dd', scene: 'petals' },
  cyber:  { name: 'Cyber',    bg: ['#0f3d3e', '#071a1b', '#000000'], accent: '#39ff14', glow: '#00f5d4', scene: 'grid' }
};
export const THEME_IDS = Object.keys(THEMES);
export const JOURNEY = {
  sunset: ['sunset', 'candy', 'neon', 'galaxy'],
  neon: ['neon', 'galaxy', 'ocean', 'candy'],
  ocean: ['ocean', 'forest', 'galaxy', 'neon'],
  galaxy: ['galaxy', 'neon', 'sunset', 'candy'],
  candy: ['candy', 'sunset', 'neon', 'galaxy'],
  forest: ['forest', 'ocean', 'sunset', 'neon'],
  sakura: ['sakura', 'candy', 'sunset', 'galaxy'],
  cyber: ['cyber', 'neon', 'galaxy', 'ocean']
};
export function coverGradient(id) {
  const t = THEMES[id] || THEMES.neon;
  return `linear-gradient(145deg, ${t.bg[0]} 0%, ${t.bg[1]} 55%, ${t.bg[2]} 100%)`;
}
export function hexToRgb(h) { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
export const lerp = (a, b, t) => a + (b - a) * t;
export function mixHex(a, b, t) {
  const A = hexToRgb(a), B = hexToRgb(b);
  return `rgb(${Math.round(lerp(A[0], B[0], t))},${Math.round(lerp(A[1], B[1], t))},${Math.round(lerp(A[2], B[2], t))})`;
}
