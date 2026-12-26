import { registerPlugin, Capacitor } from '@capacitor/core';
import { svgUrl } from './art.js';
const real = registerPlugin('Ikonin');
const on = Capacitor.isNativePlatform();
// Di browser (buat ngetes tampilan) pakai app boongan.
const fake = [['Pesan', 'message-circle', 'toska'], ['Kamera', 'camera', 'arang'], ['Galeri', 'images', 'pink'], ['Musik', 'music', 'ungu'], ['Internet', 'globe', 'es'], ['Jam', 'clock', 'malam'], ['Kalkulator', 'calculator', 'emas'], ['Email', 'mail', 'merah'], ['Catatan', 'pencil', 'krem'], ['Peta', 'map-pin', 'pinus'], ['Pengaturan', 'settings', 'arang'], ['Toko', 'shopping-bag', 'pink']]
  .map(([label, glyph, bg]) => ({ id: 'demo.' + label + '/.Main', label, icon: svgUrl({ src: 'glyph', glyph, bg, shape: 'hp', top: 'none' }) }));
export const bridge = {
  listApps: async () => on ? (await real.listApps()).apps : fake,
  appIcon: async a => on ? (await real.appIcon({ id: a.id })).icon : a.icon,
  support: async () => on ? real.support() : { widget: true, shortcut: true },
  pin: async o => on ? real.pin(o) : (setTimeout(() => window.__pinned?.({ key: 'demo' }), 500), { key: 'demo' }),
  goHome: async () => { if (on) await real.goHome(); },
  onPinned: fn => { if (on) real.addListener('pinned', fn); else window.__pinned = fn; }
};
