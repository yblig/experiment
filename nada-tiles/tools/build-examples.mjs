// Pre-charts the bundled example tracks with the same Auto Tiling the app uses.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import { analyze, autoTile } from '../src/core/autotile.js';
const songs = { 'neon-rush': 'normal', 'pixel-hearts': 'normal', 'midnight-drive': 'hard' };
const out = {};
for (const [k, diff] of Object.entries(songs)) {
  const raw = execFileSync('ffmpeg', ['-v', 'quiet', '-i', `public/songs/${k}.ogg`, '-ac', '1', '-ar', '44100', '-f', 'f32le', '-'], { maxBuffer: 1 << 30 });
  const mono = new Float32Array(raw.buffer, raw.byteOffset, raw.length / 4);
  const f = await analyze(mono, 44100);
  const r = await autoTile(f, { difficulty: diff, seed: k.length * 31 });
  out[k] = { bpm: r.bpm, offset: r.offset, duration: +r.duration.toFixed(2), notes: r.notes };
  console.log(k, r.bpm, r.notes.length);
}
fs.writeFileSync('src/data/audio-charts.json', JSON.stringify(out));
