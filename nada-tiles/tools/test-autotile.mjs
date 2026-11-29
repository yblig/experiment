import { execFileSync } from 'node:child_process';
import { analyze, autoTile, rateDifficulty } from '../src/core/autotile.js';
const file = process.argv[2];
const raw = execFileSync('ffmpeg', ['-v', 'error', '-i', file, '-ac', '1', '-ar', '44100', '-f', 'f32le', '-'], { maxBuffer: 1 << 30 });
const mono = new Float32Array(raw.buffer, raw.byteOffset, raw.length / 4);
const t0 = Date.now();
const f = await analyze(mono, 44100);
for (const d of ['easy', 'normal', 'hard', 'insane']) {
  const r = await autoTile(f, { difficulty: d });
  console.log(d, 'bpm', r.bpm, 'off', r.offset, 'notes', r.notes.length, 'holds', r.notes.filter(n => n.d).length, 'diff', rateDifficulty(r.notes, r.duration), r.notes.slice(0, 8).map(n => `${n.t}:${n.l}${n.d ? 'h' + n.d : ''}`).join(' '));
}
console.log('ms', Date.now() - t0);
