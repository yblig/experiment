// Built-in example songs.
// Piano songs: public-domain melodies in our own arrangements — every tile plays
// its melody note on the piano and an accompaniment runs underneath.
// Audio songs: original tracks bundled with the app, charted by Auto Tiling.
import { noteToMidi, parseChord } from './music.js';
import { assignLanes, rateDifficulty } from './autotile.js';
import audioCharts from '../data/audio-charts.json' with { type: 'json' };

const PIANO = [
  {
    id: 'ex-twinkle', title: 'Twinkle Twinkle', artist: 'Lagu Anak Klasik', theme: 'galaxy', bpm: 104, transpose: 12, style: 'pop', beatsPerBar: 4,
    melody: 'C4 C4 G4 G4 | A4 A4 G4:2 | F4 F4 E4 E4 | D4 D4 C4:2 | G4 G4 F4 F4 | E4 E4 D4:2 | G4 G4 F4 F4 | E4 E4 D4:2 | C4 C4 G4 G4 | A4 A4 G4:2 | F4 F4 E4 E4 | D4 D4 C4:2',
    chords: 'C | F C | F C | G C | C F | C G | C F | C G | C | F C | F C | G C'
  },
  {
    id: 'ex-ode', title: 'Ode to Joy', artist: 'L. v. Beethoven', theme: 'sunset', bpm: 116, transpose: 12, style: 'pop', beatsPerBar: 4,
    melody: 'E4 E4 F4 G4 | G4 F4 E4 D4 | C4 C4 D4 E4 | E4:1.5 D4:.5 D4:2 | E4 E4 F4 G4 | G4 F4 E4 D4 | C4 C4 D4 E4 | D4:1.5 C4:.5 C4:2 | D4 D4 E4 C4 | D4 E4:.5 F4:.5 E4 C4 | D4 E4:.5 F4:.5 E4 D4 | C4 D4 G3:2 | E4 E4 F4 G4 | G4 F4 E4 D4 | C4 C4 D4 E4 | D4:1.5 C4:.5 C4:2',
    chords: 'C | G | C | G | C | G | C | G C | G | G C | G | C G | C | G | C | G C'
  },
  {
    id: 'ex-jingle', title: 'Jingle Bells', artist: 'J. Pierpont', theme: 'candy', bpm: 132, transpose: 12, style: 'pop', beatsPerBar: 4,
    melody: 'E4 E4 E4:2 | E4 E4 E4:2 | E4 G4 C4:1.5 D4:.5 | E4:4 | F4 F4 F4:1.5 F4:.5 | F4 E4 E4 E4:.5 E4:.5 | E4 D4 D4 E4 | D4:2 G4:2 | E4 E4 E4:2 | E4 E4 E4:2 | E4 G4 C4:1.5 D4:.5 | E4:4 | F4 F4 F4 F4 | F4 E4 E4 E4:.5 E4:.5 | G4 G4 F4 D4 | C4:4',
    chords: 'C | C | C | C | F | C | D7 | G | C | C | C | C | F | C | G | C'
  },
  {
    id: 'ex-elise', title: 'Für Elise', artist: 'L. v. Beethoven', theme: 'ocean', bpm: 66, unit: 0.25, style: 'elise', beatsPerBar: 1.5, pickup: 0.5,
    melody: 'E5 D#5 | E5 D#5 E5 B4 D5 C5 | A4:3 C4 E4 A4 | B4:3 E4 G#4 B4 | C5:3 E4 E5 D#5 | E5 D#5 E5 B4 D5 C5 | A4:3 C4 E4 A4 | B4:3 E4 C5 B4 | A4:3 B4 C5 D5 | E5:3 G4 F5 E5 | D5:3 F4 E5 D5 | C5:3 E4 D5 C5 | B4:3 E4 E5 D#5 | E5 D#5 E5 B4 D5 C5 | A4:3 C4 E4 A4 | B4:3 E4 G#4 B4 | C5:3 E4 E5 D#5 | E5 D#5 E5 B4 D5 C5 | A4:3 C4 E4 A4 | B4:3 E4 C5 B4 | A4:6',
    chords: '- | Am | E | Am | - | Am | E | Am | C | G | Am | E | - | Am | E | Am | - | Am | E | Am'
  },
  {
    id: 'ex-canon', title: 'Canon in D', artist: 'J. Pachelbel', theme: 'forest', bpm: 76, style: 'arp', beatsPerBar: 4,
    melody: 'F#5:2 E5:2 | D5:2 C#5:2 | B4:2 A4:2 | B4:2 C#5:2 | D5:2 C#5:2 | B4:2 A4:2 | G4:2 F#4:2 | G4:2 E4:2 | D4:.5 F#4:.5 A4:.5 G4:.5 F#4:.5 D4:.5 F#4:.5 E4:.5 | D4:.5 B3:.5 D4:.5 A4:.5 G4:.5 B4:.5 A4:.5 G4:.5 | F#4:.5 D4:.5 E4:.5 C#5:.5 D5:.5 F#5:.5 A5:.5 A4:.5 | B4:.5 G4:.5 A4:.5 F#4:.5 D4:.5 D5:.5 D5:.75 C#5:.25 | D5 C#5 D5 D4 | C#4 A4 E4 F#4 | D4 D5 C#5 B4 | C#5 F#5 A5 B5 | G5 F#5 E5 G5 | F#5 E5 D5 C#5 | B4 A4 G4 F#4 | E4 G4 F#4 E4 | D5+F#5:4',
    chords: 'D A | Bm F#m | G D | G A | D A | Bm F#m | G D | G A | D A | Bm F#m | G D | G A | D A | Bm F#m | G D | G A | D A | Bm F#m | G D | G A | D'
  },
  {
    id: 'ex-turca', title: 'Rondo alla Turca', artist: 'W. A. Mozart', theme: 'neon', bpm: 118, style: 'march', beatsPerBar: 2, pickup: 1,
    melody: 'B4:.25 A4:.25 G#4:.25 A4:.25 | C5:1 D5:.25 C5:.25 B4:.25 C5:.25 | E5:1 F5:.25 E5:.25 D#5:.25 E5:.25 | B5:.25 A5:.25 G#5:.25 A5:.25 B5:.25 A5:.25 G#5:.25 A5:.25 | C6:2 | A5:.5 B5:.5 C6:.5 B5:.5 | A5:.5 G#5:.5 A5:.5 E5:.5 | F5:.5 D5:.5 C5:.5 B4:.5 | A4:1 B4:.25 A4:.25 G#4:.25 A4:.25 | C5:1 D5:.25 C5:.25 B4:.25 C5:.25 | E5:1 F5:.25 E5:.25 D#5:.25 E5:.25 | B5:.25 A5:.25 G#5:.25 A5:.25 B5:.25 A5:.25 G#5:.25 A5:.25 | C6:2 | A5:.5 B5:.5 C6:.5 B5:.5 | A5:.5 G#5:.5 A5:.5 E5:.5 | F5:.5 D5:.5 C5:.5 B4:.5 | A4:2 | C5:.5 D5:.5 E5:.5 E5:.5 | F5:.25 E5:.25 D5:.25 C5:.25 B4:1 | A4:.5 B4:.5 C5:.5 C5:.5 | D5:.25 C5:.25 B4:.25 A4:.25 G#4:1 | C5:.5 D5:.5 E5:.5 E5:.5 | F5:.25 E5:.25 D5:.25 C5:.25 B4:1 | A4:.5 B4:.5 C5:.5 C5:.5 | D5:.25 C5:.25 B4:.25 A4:.25 G#4:1 | A4:1 B4:.25 A4:.25 G#4:.25 A4:.25 | C5:1 D5:.25 C5:.25 B4:.25 C5:.25 | E5:1 F5:.25 E5:.25 D#5:.25 E5:.25 | B5:.25 A5:.25 G#5:.25 A5:.25 B5:.25 A5:.25 G#5:.25 A5:.25 | C6:2 | A5:.5 B5:.5 C6:.5 B5:.5 | A5:.5 G#5:.5 A5:.5 E5:.5 | F5:.5 D5:.5 C5:.5 B4:.5 | A4+A5:2',
    chords: 'Am | Am | E Am | Am | Am | E Am | Dm E | Am E | Am | Am | E Am | Am | Am | E Am | Dm E | Am | C | G | Am | E | C | G | Am | E | Am E | Am | Am | E Am | Am | Am | E Am | Dm E | Am'
  }
];

// Parse "E4 D#5:1.5 C4+E4:2 -:1 | ..." into timed events (seconds).
function parseMelody(src, beat, unit = 1, transpose = 0) {
  const out = [];
  let t = 0;
  for (const tok of src.split(/\s+/)) {
    if (!tok || tok === '|') continue;
    const [n, d] = tok.split(':');
    const dur = (d ? parseFloat(d) : 1) * unit * beat;
    if (n !== '-') out.push({ t, dur, pitches: n.split('+').map(x => noteToMidi(x) + transpose) });
    t += dur;
  }
  return { events: out, length: t };
}

function accompaniment(def, beat) {
  const acc = [];
  const bars = def.chords.split('|').map(s => s.trim());
  const barLen = def.beatsPerBar * beat;
  const t0 = (def.pickup || 0) * beat;
  const tp = def.accTranspose ?? 0;
  bars.forEach((bar, bi) => {
    const syms = bar.split(/\s+/).filter(Boolean);
    syms.forEach((sym, si) => {
      if (sym === '-') return;
      const c = parseChord(sym); if (!c) return;
      const seg = barLen / syms.length, s = t0 + bi * barLen + si * seg;
      const bass = c.root - 12 + tp, tones = c.tones.map(x => x + tp);
      const add = (t, p, d, v) => acc.push({ t: +t.toFixed(3), p, d: +d.toFixed(3), v });
      if (def.style === 'pop') {
        add(s, bass, seg * 0.9, 0.5);
        for (let b = 1; b < seg / beat - 0.01; b++) add(s + b * beat, tones, beat * 0.8, b % 2 ? 0.22 : 0.18);
      } else if (def.style === 'arp') {
        const pat = [bass, tones[0], tones[1], tones[2], tones[0] + 12, tones[2], tones[1], tones[0]];
        const n = Math.round(seg / (beat / 2));
        for (let k = 0; k < n; k++) add(s + k * beat / 2, pat[k % pat.length], beat * 0.9, k === 0 ? 0.42 : 0.2);
      } else if (def.style === 'elise') {
        const third = c.tones[1] + tp;
        [bass, tones[2] - 12 + 12, sym === 'E' ? third : tones[0]].forEach((p, k) => add(s + k * beat / 4, p, beat * 0.6, 0.3));
      } else if (def.style === 'march') {
        const n = Math.round(seg / (beat / 2));
        for (let k = 0; k < n; k++) add(s + k * beat / 2, k % 2 ? tones : bass, beat * 0.4, k % 2 ? 0.16 : 0.38);
      }
    });
  });
  return acc;
}

function buildPiano(def) {
  const beat = 60 / def.bpm;
  const lead = 1.2; // seconds of breathing room before the first tile
  const { events, length } = parseMelody(def.melody, beat, def.unit || 1, def.transpose || 0);
  let lo = 127, hi = 0;
  for (const e of events) for (const p of e.pitches) { lo = Math.min(lo, p); hi = Math.max(hi, p); }
  const evs = events.map(e => ({
    t: e.t + lead,
    p: (e.pitches[0] - lo) / Math.max(1, hi - lo),
    count: e.pitches.length,
    pitches: e.pitches,
    d: e.dur >= beat * 1.9 ? e.dur * 0.85 : 0
  }));
  const notes = assignLanes(evs, { tileDur: 0.24, seed: def.id.length * 13 }).map(n => ({ ...n, p: n.p }));
  const acc = accompaniment(def, beat).map(a => ({ ...a, t: +(a.t + lead).toFixed(3) }));
  const duration = length + lead + 2;
  return {
    id: def.id, title: def.title, artist: def.artist, theme: def.theme, mode: 'piano', source: 'example',
    bpm: def.bpm, offset: lead, notes, acc, duration, difficulty: rateDifficulty(notes, duration), tileDur: 0.24
  };
}

const AUDIO = [
  { id: 'ex-neon', title: 'Neon Rush', artist: 'Nada Studio', theme: 'neon', file: 'songs/neon-rush.ogg', key: 'neon-rush' },
  { id: 'ex-pixel', title: 'Pixel Hearts', artist: 'Nada Studio', theme: 'candy', file: 'songs/pixel-hearts.ogg', key: 'pixel-hearts' },
  { id: 'ex-midnight', title: 'Midnight Drive', artist: 'Nada Studio', theme: 'sunset', file: 'songs/midnight-drive.ogg', key: 'midnight-drive' }
];

let cache = null;
export function exampleSongs() {
  if (cache) return cache;
  const piano = PIANO.map(buildPiano);
  const audio = AUDIO.map(a => {
    const c = audioCharts[a.key];
    return {
      id: a.id, title: a.title, artist: a.artist, theme: a.theme, mode: 'audio', source: 'example', audioUrl: a.file,
      bpm: c.bpm, offset: c.offset, notes: c.notes, duration: c.duration, difficulty: rateDifficulty(c.notes, c.duration), tileDur: 0.24
    };
  });
  cache = [piano[0], piano[1], audio[0], piano[2], piano[3], audio[1], piano[4], audio[2], piano[5]];
  return cache;
}
