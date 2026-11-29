// Small music-theory helpers: note names ↔ MIDI, chord parsing.
const NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const BASE = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

export function noteToMidi(s) {
  const m = /^([A-G])([#b]?)(-?\d)$/.exec(s.trim());
  if (!m) throw new Error('Bad note ' + s);
  return 12 * (+m[3] + 1) + BASE[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0);
}
export const midiToName = (m) => NAMES[((m % 12) + 12) % 12] + (Math.floor(m / 12) - 1);
export const midiToHz = (m) => 440 * Math.pow(2, (m - 69) / 12);

export function parseChord(sym) {
  const m = /^([A-G])([#b]?)(m7|maj7|m|7|dim|sus4|sus2)?$/.exec(sym);
  if (!m) return null;
  const root = 48 + BASE[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0);
  const q = m[3] || '';
  const iv = { '': [0, 4, 7], m: [0, 3, 7], '7': [0, 4, 7, 10], m7: [0, 3, 7, 10], maj7: [0, 4, 7, 11], dim: [0, 3, 6], sus4: [0, 5, 7], sus2: [0, 2, 7] }[q];
  return { root, tones: iv.map(i => root + i) };
}
