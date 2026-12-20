// Project helpers: turning detection results into characters + dialogue segments.
import { clusterTurns } from './ai/diarize.js';
import { uid } from './db.js';
import { CHAR_COLORS } from './store.js';

export function interleave(L, R) {
  const o = new Int16Array(L.length * 2);
  for (let i = 0; i < L.length; i++) {
    o[2 * i] = Math.max(-1, Math.min(1, L[i])) * 32767;
    o[2 * i + 1] = Math.max(-1, Math.min(1, R[i])) * 32767;
  }
  return o;
}

/** Re-run clustering; keeps names/colours of characters by order and moves existing takes onto overlapping new segments. */
export function applyClusters(project, turns, opts) {
  const turnsF = turns.map(t => ({ ...t, emb: Float32Array.from(t.emb) }));
  const merged = clusterTurns(turnsF, opts);
  const nChars = merged.reduce((m, s) => Math.max(m, s.speaker + 1), 0);
  const old = project.characters || [];
  const characters = Array.from({ length: nChars }, (_, i) => old[i] ? { ...old[i] } : {
    id: uid(), name: `Karakter ${i + 1}`, color: CHAR_COLORS[i % CHAR_COLORS.length]
  });
  // keep manually-added characters that the AI didn't produce
  const segments = merged.map(s => ({ id: uid(), charId: characters[s.speaker].id, start: +s.start.toFixed(3), end: +s.end.toFixed(3) }));
  const takes = {};
  const oldSegs = project.segments || [];
  for (const [segId, take] of Object.entries(project.takes || {})) {
    const os = oldSegs.find(s => s.id === segId);
    if (!os) continue;
    let best = null, bestOv = 0;
    for (const ns of segments) {
      if (takes[ns.id]) continue;
      const ov = Math.min(os.end, ns.end) - Math.max(os.start, ns.start);
      if (ov > bestOv) { bestOv = ov; best = ns; }
    }
    if (best && bestOv > 0.3 * (os.end - os.start)) { takes[best.id] = { ...take, offset: (take.offset || 0) + (os.start - best.start) }; }
    else { // keep it as its own segment so nothing recorded gets lost
      const keep = { ...os };
      if (!characters.some(c => c.id === keep.charId)) keep.charId = characters[0]?.id;
      segments.push(keep); takes[keep.id] = take;
    }
  }
  if (!characters.length) characters.push({ id: uid(), name: 'Karakter 1', color: CHAR_COLORS[0] });
  segments.sort((a, b) => a.start - b.start);
  return { ...project, characters, segments, takes, cluster: opts };
}

export function newProject({ id, title, info, source }) {
  return {
    id, title, source: source || '', createdAt: Date.now(), updatedAt: Date.now(),
    duration: info.duration, width: info.width, height: info.height, thumb: info.thumb,
    characters: [], segments: [], takes: {}, cluster: { threshold: 0.45, forceCount: 0 },
    hasAI: false, mix: { bg: 1, guide: 0.15, dub: 1 }
  };
}
