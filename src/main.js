import '@fontsource/lilita-one/400.css';
import '@fontsource/fredoka/500.css';
import '@fontsource/fredoka/600.css';
import './style.css';
import { storage } from './lib/storage.js';
import { native } from './lib/native.js';
import { audio } from './lib/audio.js';
import { Renderer } from './render/renderer.js';
import { loadSkinImages } from './render/skins.js';
import { Input } from './input.js';
import { Game } from './game.js';
import { ui } from './ui.js';

const bar = document.querySelector('#boot .loadbar i');
const progress = v => { bar.style.width = `${Math.round(v * 100)}%`; };

const SFX = ['tap', 'pop', 'bubble', 'confetti', 'coin', 'whoosh', 'swoosh', 'kill', 'boom', 'die', 'victory', 'newbest', 'powerup', 'ding', 'boing', 'splash', 'buzz', 'buy', 'wow'];

async function start() {
  await storage.init();
  await native.init();
  progress(0.15);
  await Promise.all([
    document.fonts.load('400 40px "Lilita One"').catch(() => {}),
    document.fonts.load('600 20px "Fredoka"').catch(() => {}),
    loadSkinImages(),
  ]);
  progress(0.4);
  const map = Object.fromEntries(SFX.map(k => [k, `audio/${k}.ogg`]));
  map.music_title = 'audio/music_title.ogg'; map.music_game = 'audio/music_game.ogg';
  await audio.load(map);
  progress(0.8);

  const renderer = new Renderer(document.getElementById('gl'), document.getElementById('labels'));
  renderer.setQuality(storage.get('quality', 'sedang'));
  const input = new Input(document.getElementById('gl'), document.getElementById('joys'));
  const game = new Game(renderer, input);
  window.__game = game;
  ui.init(game);
  ui.showTitle();
  progress(1);
  native.toast = t => ui.toast(t === 'Press back again to exit' ? 'Tekan kembali sekali lagi buat keluar' : t);

  native.onBack(() => {
    if (game.state === 'bonus') return true;
    if (game.mapView) { game.closeMap(); return true; }
    if (ui.back()) return true;
    if (game.state === 'play' && game.mode !== 'attract') { game.pause(); return true; }
    if (game.state === 'paused') { game.resume(); return true; }
    if (ui.current() === 'results') { game.quitToMenu(); return true; }
    return false;
  });
  native.onPause(() => {
    if (game.mode === 'single' || game.mode === 'duo' || game.mode === 'host') { if (game.state === 'play') game.pause(); }
  });
  window.addEventListener('resize', () => { renderer.resize(); game.onResize(); });
  // first interaction starts title music (WebView audio starts suspended)
  const kick = () => { if (ui.current() === 'title') audio.playMusic('music_title'); window.removeEventListener('pointerdown', kick); };
  window.addEventListener('pointerdown', kick);

  setTimeout(() => { document.getElementById('boot').classList.add('gone'); native.hideSplash(); }, 150);
  setTimeout(() => document.getElementById('boot').remove(), 700);
}
start();
