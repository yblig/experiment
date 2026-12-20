import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft, Play, Pause, SkipBack, SkipForward, Mic, Square, Headphones, SlidersHorizontal, Upload, Plus, Minus,
  Trash2, Volume2, Pencil, Wand2, ZoomIn, ZoomOut, Check, Users, RotateCcw, X, AudioLines
} from 'lucide-react';
import { db, uid } from '../db.js';
import { engine } from '../audio/engine.js';
import { useApp, sfx, tap, fmt, CHAR_COLORS } from '../store.js';
import { storage } from '../lib/storage.js';
import { haptics } from '../lib/haptics.js';
import { native } from '../lib/native.js';
import { applyClusters } from '../project.js';
import { Btn, IconBtn, Sheet } from '../components/ui.jsx';
import ExportSheet from './ExportSheet.jsx';

export default function Studio({ projectId }) {
  const { close, say } = useApp();
  const [p, setP] = useState(null);
  const [videoUrl, setVideoUrl] = useState('');
  const [ready, setReady] = useState(false);
  const [selSeg, setSelSeg] = useState(null);
  const [selChar, setSelChar] = useState(null);
  const [playing, setPlaying] = useState(false);
  const [rec, setRec] = useState(null); // {segId, phase, count}
  const [level, setLevel] = useState(0);
  const [sheet, setSheet] = useState(null); // 'chars' | 'detect' | 'mix' | 'export' | {charEdit} | {segChar}
  const [pps, setPps] = useState(60);
  const [peaks, setPeaks] = useState(null);
  const [speaking, setSpeaking] = useState(null);
  const videoRef = useRef(); const headRef = useRef(); const timeRef = useRef(); const tlRef = useRef();
  const saveT = useRef(); const turnsRef = useRef(null); const pRef = useRef(null);
  pRef.current = p;

  const update = useCallback(fn => {
    setP(prev => {
      const next = typeof fn === 'function' ? fn(prev) : fn;
      clearTimeout(saveT.current);
      saveT.current = setTimeout(() => db.saveProject(next), 300);
      return next;
    });
  }, []);

  // ---------- load ----------
  useEffect(() => {
    let url = '', alive = true;
    (async () => {
      const proj = await db.get(`p:${projectId}`);
      if (!proj) { say('Proyek gak ketemu', 'error'); close(); return; }
      const blob = await db.get(`video:${projectId}`);
      url = blob ? URL.createObjectURL(blob) : '';
      const bg = await db.get(`bg:${projectId}`);
      const vo = await db.get(`vo:${projectId}`);
      engine.ensure();
      engine.clearTakes();
      engine.setTracks({
        bg: bg ? engine.bufferFromInt16(bg.data, bg.sr) : null,
        vo: vo ? engine.bufferFromInt16(vo.data, vo.sr) : null
      });
      for (const [segId, t] of Object.entries(proj.takes || {})) {
        const d = await db.get(`take:${t.id}`);
        if (d) engine.setTake(segId, engine.bufferFromFloat(d.data, d.sr));
      }
      turnsRef.current = await db.get(`turns:${projectId}`);
      engine.mix = { ...proj.mix };
      engine.latency = storage.get('latency', 0) / 1000;
      if (!alive) return;
      setPeaks(makePeaks(vo || bg, proj.duration));
      setVideoUrl(url); setP(proj); setSelChar(proj.characters[0]?.id || null); setReady(true);
    })();
    return () => { alive = false; engine.stop(); engine.closeMic(); if (url) URL.revokeObjectURL(url); clearTimeout(saveT.current); if (pRef.current) db.saveProject(pRef.current); };
  }, [projectId]);

  useEffect(() => { if (ready) engine.video = videoRef.current; }, [ready, videoUrl]);
  useEffect(() => { engine.onLevel = l => setLevel(v => Math.max(l, v * 0.85)); return () => { engine.onLevel = null; }; }, []);

  // back button: stop recording / close sheet / leave
  useEffect(() => native.onBack(() => {
    if (rec) { engine.abortRecording(); return true; }
    if (sheet) { setSheet(null); return true; }
    leave(); return true;
  }), [rec, sheet]);

  // ---------- derived ----------
  const charById = useMemo(() => Object.fromEntries((p?.characters || []).map(c => [c.id, c])), [p]);
  const seg = p?.segments.find(s => s.id === selSeg) || null;
  const segAt = useCallback(t => pRef.current?.segments.find(s => t >= s.start && t <= s.end) || null, []);

  // ---------- play loop ----------
  const raf = useRef();
  const draw = useCallback(t => {
    if (headRef.current) headRef.current.style.transform = `translateX(${t * ppsRef.current}px)`;
    if (timeRef.current) timeRef.current.textContent = fmt(t);
    const s = segAt(t);
    setSpeaking(prev => (prev === (s?.id || null) ? prev : s?.id || null));
  }, [segAt]);
  const ppsRef = useRef(pps); ppsRef.current = pps;

  const loop = useCallback(() => {
    const t = engine.position();
    draw(t);
    const tl = tlRef.current;
    if (tl && engine.playing) {
      const x = t * ppsRef.current + 120;
      if (x > tl.scrollLeft + tl.clientWidth - 60 || x < tl.scrollLeft + 120) tl.scrollLeft = x - 200;
    }
    if (engine.playing && stopAtRef.current != null && t >= stopAtRef.current) { pause(); return; }
    if (engine.playing && t >= (pRef.current?.duration || 0)) { pause(); engine.seek(0); draw(0); return; }
    if (engine.playing) raf.current = requestAnimationFrame(loop);
  }, [draw]);
  const stopAtRef = useRef(null);

  const playFrom = (t, stopAt = null) => {
    const pr = pRef.current;
    stopAtRef.current = stopAt;
    engine.mix = { ...pr.mix };
    engine.play(t, { segments: pr.segments, takeInfo: pr.takes });
    setPlaying(true);
    cancelAnimationFrame(raf.current); raf.current = requestAnimationFrame(loop);
  };
  const pause = () => { engine.stop(); setPlaying(false); cancelAnimationFrame(raf.current); stopAtRef.current = null; draw(engine.from); };
  const toggle = () => { tap(); if (engine.playing) pause(); else playFrom(engine.from >= (p.duration - 0.05) ? 0 : engine.from); };
  const seek = t => { t = Math.max(0, Math.min(p.duration, t)); const was = engine.playing; engine.seek(t); draw(t); if (was) playFrom(t); };

  // plays just the original voice of a line, loud, so you hear how it should sound
  const playDemo = (s, onTick) => new Promise(resolve => {
    const pr = pRef.current;
    const from = Math.max(0, s.start - 0.25), to = s.end + 0.25;
    engine.play(from, { guideOnly: 1, bgGain: 0.35, noTakes: true });
    setPlaying(true);
    const tick = () => {
      if (!engine.playing) { setPlaying(false); return resolve(false); }
      const t = engine.position(); draw(t); onTick?.(t);
      if (t >= to || demoStop.current) { demoStop.current = false; engine.stop(false); setPlaying(false); return resolve(true); }
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });
  const demoStop = useRef(false);

  const leave = () => { engine.stop(); clearTimeout(saveT.current); if (pRef.current) db.saveProject(pRef.current); close(); };

  // ---------- recording ----------
  const doRecord = async (target) => {
    if (rec) return;
    const pr = pRef.current;
    let s = target;
    let free = false;
    if (!s) {
      const cid = selChar || pr.characters[0]?.id;
      if (!cid) return;
      const st = Math.max(0, engine.from);
      s = { id: uid(), charId: cid, start: +st.toFixed(3), end: Math.min(pr.duration, st + 60) };
      free = true;
    }
    pause();
    try { await engine.openMic(storage.get('echoCancel', true)); }
    catch (e) { say(e?.name === 'NotAllowedError' ? 'Izinin mic dulu ya, buka Setelan HP > Aplikasi > Dubbingin > Izin' : (e.message || 'Mic error'), 'error'); return; }
    setSelSeg(free ? null : s.id);
    const preroll = storage.get('preroll', 1.5);
    let lastCount = null;
    if (!free && engine.vo && storage.get('demoFirst', true)) {
      setRec({ segId: s.id, phase: 'demo', count: 0, start: s.start, end: s.end });
      const ok = await playDemo(s, t => setRec(r => r && { ...r, prog: Math.max(0, Math.min(1, (t - s.start) / (s.end - s.start))) }));
      if (!ok) { setRec(null); return; }
      await new Promise(r => setTimeout(r, 350));
    }
    setRec({ segId: s.id, phase: 'pre', count: Math.ceil(preroll), free, end: s.end, start: s.start });
    haptics.medium();
    let result;
    try {
      result = await engine.record(s.start, s.end, {
        preroll, segments: pr.segments, takeInfo: pr.takes, skipSeg: s.id,
        guide: storage.get('guideRec', true) ? storage.get('guideRecVol', 0.45) : 0,
        echoCancel: storage.get('echoCancel', true),
        onTick: t => {
          draw(t);
          const left = s.start - t;
          if (left > 0) {
            const c = Math.ceil(left);
            if (c !== lastCount) { lastCount = c; sfx('tick'); }
            setRec(r => r && (r.count === c && r.phase === 'pre' ? r : { ...r, phase: 'pre', count: c, prog: 0 }));
          } else {
            if (lastCount !== 0) { lastCount = 0; sfx('go'); haptics.light(); }
            setRec(r => r && { ...r, phase: 'rec', count: 0, prog: Math.min(1, (t - s.start) / Math.max(0.1, s.end - s.start)) });
          }
        }
      });
    } catch (e) { say(e.message || 'Gagal rekam', 'error'); }
    setRec(null); setLevel(0);
    if (!result || !result.data.length) { sfx('back'); return; }
    sfx('recstop'); haptics.success();
    const takeId = uid();
    await db.set(`take:${takeId}`, { sr: result.sampleRate, data: result.data });
    engine.setTake(s.id, engine.bufferFromFloat(result.data, result.sampleRate));
    let nextSel = null;
    update(prev => {
      const old = prev.takes[s.id];
      if (old) db.del(`take:${old.id}`);
      let segments = prev.segments;
      if (free) segments = [...segments, { ...s, end: +Math.min(prev.duration, result.end).toFixed(3) }].sort((a, b) => a.start - b.start);
      const takes = { ...prev.takes, [s.id]: { id: takeId, offset: 0, gain: 1, at: Date.now() } };
      if (!free && storage.get('autoNext', true)) {
        nextSel = segments.find(x => x.start > s.start && x.charId === s.charId && !takes[x.id]) || null;
      }
      return { ...prev, segments, takes };
    });
    setTimeout(() => {
      if (nextSel) { setSelSeg(nextSel.id); engine.seek(Math.max(0, nextSel.start - 0.3)); draw(engine.from); say('Tersimpan! Lanjut dialog berikutnya'); scrollTo(nextSel.start); }
      else { setSelSeg(free ? s.id : s.id); say('Take tersimpan'); }
    }, 0);
  };

  const scrollTo = t => { const tl = tlRef.current; if (tl) tl.scrollTo({ left: Math.max(0, t * ppsRef.current - 160), behavior: 'smooth' }); };

  // ---------- segment edits ----------
  const editSeg = (id, fn) => update(prev => ({ ...prev, segments: prev.segments.map(s => s.id === id ? fn(s) : s).sort((a, b) => a.start - b.start) }));
  const setTake = (id, fn) => update(prev => ({ ...prev, takes: { ...prev.takes, [id]: fn(prev.takes[id]) } }));
  const delTake = id => update(prev => { const t = prev.takes[id]; if (t) db.del(`take:${t.id}`); engine.setTake(id, null); const takes = { ...prev.takes }; delete takes[id]; return { ...prev, takes }; });
  const delSeg = id => { delTake(id); update(prev => ({ ...prev, segments: prev.segments.filter(s => s.id !== id) })); setSelSeg(null); };
  const addSeg = () => {
    const cid = selChar || p.characters[0]?.id; if (!cid) return;
    const st = engine.from;
    const ns = { id: uid(), charId: cid, start: +st.toFixed(3), end: +Math.min(p.duration, st + 2).toFixed(3) };
    update(prev => ({ ...prev, segments: [...prev.segments, ns].sort((a, b) => a.start - b.start) }));
    setSelSeg(ns.id); sfx('confirm');
  };
  const listen = s => { const tk = p.takes[s.id]; playFrom(Math.max(0, s.start - 0.4), s.end + 0.5 + (tk?.offset > 0 ? tk.offset : 0)); };

  const jump = dir => {
    const list = p.segments.filter(s => !selChar || s.charId === selChar || !p.characters.length);
    const cur = seg?.start ?? engine.from;
    const n = dir > 0 ? list.find(s => s.start > cur + 0.01) : [...list].reverse().find(s => s.start < cur - 0.01);
    if (n) { pause(); setSelSeg(n.id); engine.seek(Math.max(0, n.start - 0.3)); draw(engine.from); scrollTo(n.start); }
  };

  if (!ready || !p) {
    return <div className="screen" style={{ display: 'grid', placeItems: 'center' }}><span className="muted">Buka studio…</span></div>;
  }

  const total = p.segments.length, done = p.segments.filter(s => p.takes[s.id]).length;
  const spk = speaking && p.segments.find(s => s.id === speaking);
  const recSeg = rec && (p.segments.find(s => s.id === rec.segId) || { charId: selChar, start: rec.start, end: rec.end });

  return (
    <div className="screen studio">
      <style>{STUDIO_CSS}</style>
      <header className="top">
        <IconBtn title="Kembali" onClick={leave}><ArrowLeft /></IconBtn>
        <input className="title" value={p.title} onChange={e => update({ ...p, title: e.target.value.slice(0, 60) })} />
        <span className="chip" title="dialog yang udah didubbing"><Mic size={14} color="var(--amber)" />{done}/{total}</span>
        <span className="grow" />
        <IconBtn title="Mixer" onClick={() => setSheet('mix')}><SlidersHorizontal /></IconBtn>
        <Btn kind="primary" onClick={() => { pause(); setSheet('export'); }}><Upload size={18} />Export</Btn>
      </header>

      <div className="mid">
        <div className="stage" onClick={() => !rec && toggle()}>
          <video ref={videoRef} src={videoUrl} muted playsInline preload="auto" />
          {spk && !rec && charById[spk.charId] && (
            <div className="who" style={{ '--c': charById[spk.charId].color }}>
              <i className="dot" style={{ background: 'var(--c)' }} />{charById[spk.charId].name}{p.takes[spk.id] ? ' · dubbed' : ''}
            </div>
          )}
          {rec && (
            <div className={`recov ${rec.phase}`}>
              {rec.phase === 'demo'
                ? <div className="recbadge demo"><Headphones size={14} />CONTOH ASLI</div>
                : <div className="recbadge"><i />REC</div>}
              {rec.phase === 'demo' ? <div className="say demo">Dengerin dulu nadanya…</div>
                : rec.phase === 'pre' ? <div className="count" key={rec.count}>{rec.count}</div>
                : <div className="say">Ngomong sekarang!</div>}
              {peaks && recSeg && <LineWave peaks={peaks} start={recSeg.start} end={recSeg.end} prog={rec.prog || 0} color={charById[recSeg.charId]?.color} />}
              <div className="recname" style={{ color: charById[recSeg?.charId]?.color }}>{charById[recSeg?.charId]?.name}</div>
              <div className="meter"><i style={{ width: `${Math.min(1, level * 1.6) * 100}%`, background: level > 0.9 ? 'var(--rec)' : undefined }} /></div>
            </div>
          )}
          {!playing && !rec && <div className="bigplay"><Play size={34} fill="currentColor" /></div>}
        </div>

        <aside className="side">
          <div className="row"><b className="grow">Karakter</b>
            <IconBtn title="Tambah karakter" onClick={() => {
              const c = { id: uid(), name: `Karakter ${p.characters.length + 1}`, color: CHAR_COLORS[p.characters.length % CHAR_COLORS.length] };
              update({ ...p, characters: [...p.characters, c] }); setSelChar(c.id); setSheet({ charEdit: c.id });
            }}><Plus size={20} /></IconBtn>
          </div>
          <div className="chars scroll-y">
            {p.characters.map(c => {
              const segs = p.segments.filter(s => s.charId === c.id);
              const d = segs.filter(s => p.takes[s.id]).length;
              return (
                <div key={c.id} className={`charrow ${selChar === c.id ? 'on' : ''}`} style={{ '--c': c.color }}
                  onClick={() => { tap(); setSelChar(c.id); }}>
                  <i className="av">{/^Karakter (\d+)$/.test(c.name) ? c.name.split(' ')[1] : (c.name.trim()[0]?.toUpperCase() || '?')}</i>
                  <div className="grow col" style={{ gap: 2 }}>
                    <b className="nm">{c.name}</b>
                    <span className="muted" style={{ fontSize: 12 }}>{d}/{segs.length} dialog</span>
                  </div>
                  <button className="ed" onClick={e => { e.stopPropagation(); tap(); setSheet({ charEdit: c.id }); }}><Pencil size={16} /></button>
                </div>
              );
            })}
          </div>
          {turnsRef.current?.length > 0 && <Btn small onClick={() => setSheet('detect')}><Wand2 size={16} />Atur deteksi AI</Btn>}
        </aside>
      </div>

      <div className="insp">
        {seg ? (
          <>
            <button className="chip big" style={{ borderColor: charById[seg.charId]?.color }} onClick={() => { tap(); setSheet({ segChar: seg.id }); }}>
              <i className="dot" style={{ background: charById[seg.charId]?.color }} />{charById[seg.charId]?.name}
            </button>
            <span className="muted tm">{fmt(seg.start)} – {fmt(seg.end)}</span>
            <div className="nud"><button onClick={() => { tap(); editSeg(seg.id, s => ({ ...s, start: Math.max(0, +(s.start - 0.1).toFixed(3)) })); }}><Minus size={14} /></button><span>awal</span><button onClick={() => { tap(); editSeg(seg.id, s => ({ ...s, start: Math.min(s.end - 0.2, +(s.start + 0.1).toFixed(3)) })); }}><Plus size={14} /></button></div>
            <div className="nud"><button onClick={() => { tap(); editSeg(seg.id, s => ({ ...s, end: Math.max(s.start + 0.2, +(s.end - 0.1).toFixed(3)) })); }}><Minus size={14} /></button><span>akhir</span><button onClick={() => { tap(); editSeg(seg.id, s => ({ ...s, end: Math.min(p.duration, +(s.end + 0.1).toFixed(3)) })); }}><Plus size={14} /></button></div>
            {p.takes[seg.id] && <>
              <div className="nud"><button onClick={() => { tap(); setTake(seg.id, t => ({ ...t, offset: +((t.offset || 0) - 0.05).toFixed(3) })); }}><Minus size={14} /></button><span>sinkron {((p.takes[seg.id].offset || 0) * 1000).toFixed(0)}ms</span><button onClick={() => { tap(); setTake(seg.id, t => ({ ...t, offset: +((t.offset || 0) + 0.05).toFixed(3) })); }}><Plus size={14} /></button></div>
              <div className="nud"><button onClick={() => { tap(); setTake(seg.id, t => ({ ...t, gain: Math.max(0.2, +((t.gain ?? 1) - 0.1).toFixed(2)) })); }}><Minus size={14} /></button><span><Volume2 size={13} /> {Math.round((p.takes[seg.id].gain ?? 1) * 100)}%</span><button onClick={() => { tap(); setTake(seg.id, t => ({ ...t, gain: Math.min(2.5, +((t.gain ?? 1) + 0.1).toFixed(2)) })); }}><Plus size={14} /></button></div>
              <Btn small onClick={() => delTake(seg.id)}><RotateCcw size={15} />Hapus take</Btn>
            </>}
            <span className="grow" />
            {engine.vo && <Btn small onClick={() => playDemo(seg)}><AudioLines size={16} />Contoh asli</Btn>}
            <Btn small onClick={() => listen(seg)}><Headphones size={16} />{p.takes[seg.id] ? 'Dengar hasil' : 'Dengar'}</Btn>
            <IconBtn title="Hapus dialog" onClick={() => delSeg(seg.id)}><Trash2 size={18} /></IconBtn>
            <IconBtn title="Tutup" onClick={() => setSelSeg(null)}><X size={18} /></IconBtn>
          </>
        ) : (
          <span className="muted" style={{ fontSize: 13 }}>
            {total ? 'Tap kotak dialog di timeline buat milih, terus tekan Rekam.' : 'Belum ada dialog. Pilih karakter, taruh garis putih di tempat dia ngomong, terus Rekam atau Tambah dialog.'}
          </span>
        )}
      </div>

      <div className="bottom">
        <div className="transport">
          <IconBtn title="Dialog sebelumnya" onClick={() => jump(-1)}><SkipBack size={20} /></IconBtn>
          <IconBtn title="Play" on={playing} onClick={toggle}>{playing ? <Pause size={22} /> : <Play size={22} />}</IconBtn>
          <IconBtn title="Dialog berikutnya" onClick={() => jump(1)}><SkipForward size={20} /></IconBtn>
          <span className="clock" ref={timeRef}>{fmt(engine.from)}</span>
          {rec ? (
            rec.phase === 'demo'
              ? <Btn kind="rec" onClick={() => { demoStop.current = true; }}><Mic size={18} />Langsung rekam</Btn>
              : <Btn kind="rec" onClick={() => engine.finishRecording()}><Square size={18} fill="#fff" />Stop</Btn>
          ) : (
            <Btn kind="rec" onClick={() => doRecord(seg)}><Mic size={20} />{seg ? (p.takes[seg.id] ? 'Rekam ulang' : 'Rekam') : 'Rekam bebas'}</Btn>
          )}
          {!seg && !rec && <Btn small onClick={addSeg}><Plus size={16} />Dialog</Btn>}
          <span className="grow" />
          <IconBtn title="Perkecil" onClick={() => setPps(v => Math.max(12, v / 1.5))}><ZoomOut size={20} /></IconBtn>
          <IconBtn title="Perbesar" onClick={() => setPps(v => Math.min(300, v * 1.5))}><ZoomIn size={20} /></IconBtn>
        </div>
        <Timeline p={p} pps={pps} peaks={peaks} tlRef={tlRef} headRef={headRef} selSeg={selSeg} selChar={selChar}
          onName={c => { tap(); if (selChar === c.id) setSheet({ charEdit: c.id }); else setSelChar(c.id); }}
          onSeek={t => { if (!rec) seek(t); }}
          onPick={s => { if (rec) return; tap(); setSelSeg(s.id); setSelChar(s.charId); pause(); engine.seek(Math.max(0, s.start - 0.3)); draw(engine.from); }} />
      </div>

      {sheet === 'mix' && <MixSheet p={p} update={update} onClose={() => setSheet(null)} />}
      {sheet === 'detect' && <DetectSheet p={p} turns={turnsRef.current} onClose={() => setSheet(null)} onApply={opts => {
        const next = applyClusters(p, turnsRef.current, opts);
        for (const id of Object.keys(p.takes)) if (!next.takes[id]) engine.setTake(id, null);
        // re-key moved takes in the engine
        Promise.all(Object.entries(next.takes).map(async ([segId, t]) => { const d = await db.get(`take:${t.id}`); if (d) engine.setTake(segId, engine.bufferFromFloat(d.data, d.sr)); }));
        update(next); setSelSeg(null); setSelChar(next.characters[0]?.id); setSheet(null); sfx('confirm');
        say(`Ketemu ${next.characters.length} karakter`);
      }} />}
      {sheet?.charEdit && <CharSheet p={p} id={sheet.charEdit} update={update} onClose={() => setSheet(null)} onDeleted={() => setSelChar(p.characters[0]?.id)} />}
      {sheet?.segChar && (
        <Sheet onClose={() => setSheet(null)}>
          <h2>Dialog ini punya siapa?</h2>
          <div className="row" style={{ flexWrap: 'wrap' }}>
            {p.characters.map(c => (
              <Btn key={c.id} kind={seg?.charId === c.id ? 'primary' : ''} onClick={() => { editSeg(sheet.segChar, s => ({ ...s, charId: c.id })); setSelChar(c.id); setSheet(null); }}>
                <i className="dot" style={{ background: c.color }} />{c.name}
              </Btn>
            ))}
          </div>
        </Sheet>
      )}
      {sheet === 'export' && <ExportSheet p={p} onClose={() => setSheet(null)} />}
    </div>
  );
}

function LineWave({ peaks, start, end, prog, color }) {
  const a = Math.floor(start / 0.05), b = Math.max(a + 1, Math.ceil(end / 0.05));
  const slice = Array.from(peaks.slice(a, b));
  const n = slice.length;
  return (
    <svg className="linewave" viewBox={`0 0 ${n} 40`} preserveAspectRatio="none">
      {slice.map((v, i) => <rect key={i} x={i + 0.15} width="0.7" y={20 - v * 18 - 1} height={v * 36 + 2} fill={i / n <= prog ? (color || '#fff') : 'rgba(255,255,255,.35)'} />)}
    </svg>
  );
}

function makePeaks(track, duration) {
  if (!track) return null;
  const { data, sr } = track;
  const step = 0.05;
  const n = Math.ceil(duration / step);
  const out = new Float32Array(n);
  const per = Math.floor(sr * step);
  for (let i = 0; i < n; i++) {
    let m = 0; const s = i * per * 2, e = Math.min(data.length, s + per * 2);
    for (let j = s; j < e; j += 8) { const v = Math.abs(data[j]); if (v > m) m = v; }
    out[i] = m / 32768;
  }
  let mx = 0; for (const v of out) mx = Math.max(mx, v);
  if (mx > 0) for (let i = 0; i < n; i++) out[i] = Math.sqrt(out[i] / mx);
  return out;
}

function Timeline({ p, pps, peaks, tlRef, headRef, selSeg, selChar, onSeek, onPick, onName }) {
  const W = p.duration * pps;
  const canvasRef = useRef();
  useEffect(() => {
    const c = canvasRef.current; if (!c || !peaks) return;
    const w = Math.min(8000, Math.ceil(W)); c.width = w; c.height = 40;
    const g = c.getContext('2d'); g.clearRect(0, 0, w, 40);
    g.fillStyle = 'rgba(244,241,234,.28)';
    const scale = w / peaks.length;
    for (let i = 0; i < peaks.length; i++) { const h = peaks[i] * 34 + 1; g.fillRect(i * scale, 20 - h / 2, Math.max(1, scale * 0.7), h); }
  }, [peaks, W]);
  useEffect(() => { if (headRef.current) headRef.current.style.transform = `translateX(${engine.position() * pps}px)`; }, [pps]);
  const ticks = [];
  const every = pps > 90 ? 1 : pps > 35 ? 5 : 10;
  for (let t = 0; t <= p.duration; t += every) ticks.push(t);
  const timeFromEvent = e => {
    const r = e.currentTarget.getBoundingClientRect();
    return (e.clientX - r.left) / pps;
  };
  return (
    <div className="tl" ref={tlRef}>
      <div className="tlin" style={{ width: W + 120 + 40 }}>
        <div className="names">
          <div className="nh" />
          {p.characters.map(c => <div key={c.id} className={`nm ${selChar === c.id ? 'on' : ''}`} style={{ '--c': c.color }} onClick={() => onName(c)}><i className="dot" style={{ background: c.color }} />{c.name}{selChar === c.id && <Pencil size={11} style={{ marginLeft: 'auto', flex: 'none' }} />}</div>)}
        </div>
        <div className="lanes" style={{ width: W }}>
          <div className="ruler" onPointerDown={e => onSeek(timeFromEvent(e))}>
            <canvas ref={canvasRef} style={{ width: W, height: 40 }} />
            {ticks.map(t => <span key={t} style={{ left: t * pps }}>{fmt(t).split('.')[0]}</span>)}
          </div>
          {p.characters.map(c => (
            <div key={c.id} className={`lane ${selChar === c.id ? 'on' : ''}`} onPointerDown={e => { if (e.target === e.currentTarget) onSeek(timeFromEvent(e)); }}>
              {p.segments.filter(s => s.charId === c.id).map(s => (
                <button key={s.id} className={`blk ${p.takes[s.id] ? 'done' : ''} ${selSeg === s.id ? 'sel' : ''}`}
                  style={{ left: s.start * pps, width: Math.max(8, (s.end - s.start) * pps), '--c': c.color }}
                  onClick={() => onPick(s)}>
                  {p.takes[s.id] && (s.end - s.start) * pps > 26 && <Check size={14} strokeWidth={3} />}
                </button>
              ))}
            </div>
          ))}
          <div className="head" ref={headRef}><i /></div>
        </div>
      </div>
    </div>
  );
}

function MixSheet({ p, update, onClose }) {
  const [echo, setEcho] = useState(storage.get('echoCancel', true));
  const [lat, setLat] = useState(storage.get('latency', 0));
  const [pre, setPre] = useState(storage.get('preroll', 1.5));
  const [guideRec, setGuideRec] = useState(storage.get('guideRec', true));
  const [autoNext, setAutoNext] = useState(storage.get('autoNext', true));
  const [demo, setDemo] = useState(storage.get('demoFirst', true));
  const [grv, setGrv] = useState(storage.get('guideRecVol', 0.45));
  const setMix = (k, v) => { const mix = { ...p.mix, [k]: v }; engine.mix = mix; update({ ...p, mix }); };
  const S = ({ label, k, max = 1.5 }) => (
    <label className="field">{label} · {Math.round(p.mix[k] * 100)}%
      <input type="range" min="0" max={max} step="0.05" value={p.mix[k]} onChange={e => setMix(k, +e.target.value)} />
    </label>
  );
  const T = ({ on, set, label, sub, keyName }) => (
    <button className="tog" onClick={() => { tap(); storage.set(keyName, !on); set(!on); }}>
      <span className="col grow" style={{ gap: 0, textAlign: 'left' }}><b>{label}</b><span className="muted" style={{ fontSize: 12 }}>{sub}</span></span>
      <i className={on ? 'on' : ''} />
    </button>
  );
  return (
    <Sheet onClose={onClose}>
      <h2>Mixer & rekaman</h2>
      {S({ label: "Backsound", k: "bg" })}
      {S({ label: "Suara asli (panduan)", k: "guide", max: 1 })}
      {S({ label: "Suara dubbing kamu", k: "dub", max: 2 })}
      {T({ on: demo, set: setDemo, keyName: "demoFirst", label: "Putar contoh suara asli dulu sebelum rekam", sub: "Biar tau nada & cara ngomongnya, abis itu baru hitung mundur" })}
      {T({ on: guideRec, set: setGuideRec, keyName: "guideRec", label: "Suara asli tetep kedengeran pas rekam", sub: "Biar bisa ngikutin nada & timing nya. Paling enak pakai headset" })}
      {guideRec && <label className="field">Volume suara asli pas rekam · {Math.round(grv * 100)}%
        <input type="range" min="0.1" max="1" step="0.05" value={grv} onChange={e => { setGrv(+e.target.value); storage.set('guideRecVol', +e.target.value); }} />
      </label>}
      {T({ on: echo, set: v => { setEcho(v); engine.closeMic(); }, keyName: "echoCancel", label: "Gak pakai headset", sub: "Nyalain kalau rekam pakai speaker HP biar backsound gak ikut kerekam" })}
      {T({ on: autoNext, set: setAutoNext, keyName: "autoNext", label: "Abis rekam, lanjut ke dialog berikutnya", sub: "Dialog karakter yang sama" })}
      <label className="field">Hitung mundur sebelum rekam · {pre.toFixed(1)} detik
        <input type="range" min="0.5" max="3" step="0.5" value={pre} onChange={e => { setPre(+e.target.value); storage.set('preroll', +e.target.value); }} />
      </label>
      <label className="field">Koreksi telat suara · {lat} ms
        <input type="range" min="-200" max="300" step="10" value={lat} onChange={e => { setLat(+e.target.value); storage.set('latency', +e.target.value); engine.latency = +e.target.value / 1000; }} />
      </label>
      <span className="muted" style={{ fontSize: 12 }}>Kalau suara rekaman kamu kedengeran telat dari mulut karakter, naikin koreksi telatnya.</span>
    </Sheet>
  );
}

function DetectSheet({ p, turns, onApply, onClose }) {
  const [th, setTh] = useState(p.cluster?.threshold ?? 0.45);
  const [force, setForce] = useState(p.cluster?.forceCount ?? 0);
  const preview = useMemo(() => applyClusters({ ...p, takes: {}, segments: [] }, turns, { threshold: th, forceCount: force }), [th, force]);
  return (
    <Sheet onClose={onClose}>
      <h2>Atur deteksi karakter</h2>
      <p className="muted" style={{ margin: 0 }}>AI ngelompokin suara yang mirip jadi satu karakter. Kalau dua karakter kegabung, naikin kepekaan. Kalau satu karakter kepecah jadi banyak, turunin.</p>
      <label className="field">Kepekaan · {Math.round(th * 100)}
        <input type="range" min="0.2" max="0.8" step="0.01" value={th} disabled={force > 0} onChange={e => setTh(+e.target.value)} />
      </label>
      <div className="field">Jumlah karakter
        <div className="row" style={{ flexWrap: 'wrap' }}>
          {[0, 1, 2, 3, 4, 5, 6].map(n => <Btn key={n} small kind={force === n ? 'primary' : ''} onClick={() => setForce(n)}>{n === 0 ? 'Otomatis' : n}</Btn>)}
        </div>
      </div>
      <div className="card" style={{ padding: 12 }}>
        <b>Hasilnya: {preview.characters.length} karakter, {preview.segments.length} dialog</b>
        <div className="row" style={{ flexWrap: 'wrap', marginTop: 8 }}>
          {preview.characters.map((c, i) => <span key={c.id} className="chip"><i className="dot" style={{ background: c.color }} />{c.name} · {preview.segments.filter(s => s.charId === c.id).length}</span>)}
        </div>
      </div>
      {Object.keys(p.takes).length > 0 && <span className="muted" style={{ fontSize: 12 }}>Rekaman yang udah ada tetep aman, dipindah ke dialog yang posisinya sama.</span>}
      <div className="row"><span className="grow" /><Btn onClick={onClose}>Batal</Btn><Btn kind="primary" onClick={() => onApply({ threshold: th, forceCount: force })}>Terapkan</Btn></div>
    </Sheet>
  );
}

function CharSheet({ p, id, update, onClose, onDeleted }) {
  const c = p.characters.find(x => x.id === id);
  const [name, setName] = useState(c?.name || '');
  if (!c) return null;
  const segs = p.segments.filter(s => s.charId === id);
  const save = patch => update({ ...p, characters: p.characters.map(x => x.id === id ? { ...x, ...patch } : x) });
  const mergeInto = other => {
    update({ ...p, characters: p.characters.filter(x => x.id !== id), segments: p.segments.map(s => s.charId === id ? { ...s, charId: other } : s) });
    sfx('confirm'); onDeleted(); onClose();
  };
  return (
    <Sheet onClose={() => { save({ name: name.trim() || c.name }); onClose(); }}>
      <h2>Edit karakter</h2>
      <label className="field">Nama
        <input value={name} autoFocus onChange={e => setName(e.target.value.slice(0, 24))} onBlur={() => save({ name: name.trim() || c.name })} />
      </label>
      <div className="field">Warna
        <div className="row" style={{ flexWrap: 'wrap' }}>
          {CHAR_COLORS.map(col => <button key={col} onClick={() => { tap(); save({ color: col }); }} style={{ width: 40, height: 40, borderRadius: 12, background: col, outline: c.color === col ? '3px solid #fff' : 'none', outlineOffset: 2 }} />)}
        </div>
      </div>
      {p.characters.length > 1 && (
        <div className="field">Gabungin ke karakter lain (kalau sebenernya orang yang sama)
          <div className="row" style={{ flexWrap: 'wrap' }}>
            {p.characters.filter(x => x.id !== id).map(x => <Btn key={x.id} small onClick={() => mergeInto(x.id)}><Users size={14} /><i className="dot" style={{ background: x.color }} />{x.name}</Btn>)}
          </div>
        </div>
      )}
      <div className="row">
        <span className="muted" style={{ fontSize: 13 }}>{segs.length} dialog</span><span className="grow" />
        {segs.length === 0 && p.characters.length > 1 && <Btn kind="rec" small onClick={() => { update({ ...p, characters: p.characters.filter(x => x.id !== id) }); onDeleted(); onClose(); }}><Trash2 size={15} />Hapus karakter</Btn>}
        <Btn kind="primary" onClick={() => { save({ name: name.trim() || c.name }); onClose(); }}>Selesai</Btn>
      </div>
    </Sheet>
  );
}

const STUDIO_CSS = `
.studio{padding:calc(8px + var(--safe-t)) calc(12px + var(--safe-r)) calc(8px + var(--safe-b)) calc(12px + var(--safe-l));gap:8px}
.top{display:flex;align-items:center;gap:10px;flex:none}
.top .title{background:transparent;border:1px solid transparent;border-radius:10px;padding:6px 10px;font:800 19px var(--h);width:min(40vw,420px);outline:none}
.top .title:focus{border-color:var(--line);background:var(--panel)}
.mid{flex:1;display:flex;gap:10px;min-height:0}
.stage{flex:1;position:relative;background:#000;border-radius:18px;overflow:hidden;display:grid;place-items:center;border:1px solid var(--line)}
.stage video{width:100%;height:100%;object-fit:contain;display:block}
.bigplay{position:absolute;width:72px;height:72px;border-radius:50%;background:rgba(12,13,22,.6);display:grid;place-items:center;backdrop-filter:blur(4px);pointer-events:none;padding-left:5px}
.who{position:absolute;left:12px;top:12px;display:flex;align-items:center;gap:8px;padding:6px 12px;border-radius:99px;background:rgba(12,13,22,.72);border:2px solid var(--c);font-weight:800;font-size:13px;animation:fade .2s}
.recov{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;background:rgba(12,13,22,.25);pointer-events:none}
.recov.pre{background:rgba(12,13,22,.55)}
.recbadge{position:absolute;top:12px;left:12px;display:flex;align-items:center;gap:8px;background:var(--rec);color:#fff;font:800 13px var(--h);padding:6px 12px;border-radius:10px}
.recbadge.demo{background:var(--cyan);color:#062b27}
.say.demo{background:rgba(61,224,208,.9);color:#062b27}
.linewave{position:absolute;left:16px;right:16px;bottom:34px;height:44px;width:calc(100% - 32px)}
.recbadge i{width:10px;height:10px;border-radius:50%;background:#fff;animation:blink 1s infinite}@keyframes blink{50%{opacity:.2}}
.count{font:800 96px/1 var(--h);color:#fff;text-shadow:0 6px 30px rgba(0,0,0,.6);animation:cnt .9s ease-out}
@keyframes cnt{from{transform:scale(1.6);opacity:0}30%{opacity:1}to{transform:scale(1)}}
.say{font:800 26px var(--h);color:#fff;background:rgba(255,59,92,.85);padding:8px 18px;border-radius:14px;position:absolute;bottom:92px}
.recov.rec .recname{position:absolute;top:14px;right:14px;font:800 16px var(--h);background:rgba(12,13,22,.7);padding:4px 12px;border-radius:10px}
.recov.pre .recname{font:800 20px var(--h)}
.meter{position:absolute;left:16px;right:16px;bottom:16px;height:10px;border-radius:99px;background:rgba(255,255,255,.15);overflow:hidden}
.meter i{display:block;height:100%;background:var(--cyan);transition:width .06s}
.side{width:clamp(200px,24vw,290px);display:flex;flex-direction:column;gap:8px;background:var(--panel);border:1px solid var(--line);border-radius:18px;padding:10px}
.side .icon-btn{width:40px;height:40px}
.chars{flex:1;display:flex;flex-direction:column;gap:6px}
.charrow{display:flex;align-items:center;gap:10px;padding:8px;border-radius:14px;border:1px solid transparent;transition:background .15s}
.charrow.on{background:var(--panel2);border-color:var(--c)}
.charrow .av{width:38px;height:38px;border-radius:12px;background:var(--c);color:#111;font:800 17px var(--h);display:grid;place-items:center;font-style:normal;flex:none}
.charrow .nm{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-size:14px}
.charrow .ed{width:36px;height:36px;border-radius:10px;display:grid;place-items:center;color:var(--muted)}
.insp{flex:none;min-height:52px;display:flex;align-items:center;gap:8px;overflow-x:auto;background:var(--panel);border:1px solid var(--line);border-radius:14px;padding:6px 10px}
.insp .icon-btn{width:40px;height:40px}
.insp .chip.big{height:40px;padding:0 14px;font-size:14px;border-width:2px;flex:none}
.insp .tm{font-size:12px;white-space:nowrap;flex:none}
.nud{display:flex;align-items:center;background:var(--ink);border:1px solid var(--line);border-radius:12px;flex:none;height:40px}
.nud button{width:34px;height:38px;display:grid;place-items:center}
.nud span{font-size:12px;font-weight:700;color:var(--muted);padding:0 2px;white-space:nowrap;display:flex;align-items:center;gap:3px}
.bottom{flex:none;height:clamp(170px,36vh,300px);display:flex;flex-direction:column;gap:6px;background:var(--panel);border:1px solid var(--line);border-radius:18px;padding:8px}
.transport{display:flex;align-items:center;gap:8px;flex:none}
.transport .icon-btn{width:44px;height:44px}
.clock{font:800 18px var(--h);font-variant-numeric:tabular-nums;min-width:76px;text-align:center}
.tl{flex:1;overflow:auto;position:relative;border-radius:12px;background:var(--ink)}
.tlin{display:flex;position:relative;min-height:100%}
.names{position:sticky;left:0;z-index:3;width:120px;flex:none;background:var(--ink);border-right:1px solid var(--line)}
.names .nh{height:40px;border-bottom:1px solid var(--line)}
.names .nm{height:44px;display:flex;align-items:center;gap:6px;padding:0 8px;font-size:12px;font-weight:700;white-space:nowrap;overflow:hidden;color:var(--muted);border-bottom:1px solid #1a1d2e}
.names .nm.on{color:var(--text);background:var(--panel2)}
.lanes{position:relative;flex:none}
.ruler{height:40px;position:relative;border-bottom:1px solid var(--line);cursor:pointer}
.ruler canvas{position:absolute;left:0;top:0;pointer-events:none}
.ruler span{position:absolute;bottom:2px;font-size:10px;color:var(--muted);transform:translateX(3px);pointer-events:none;border-left:1px solid var(--line);padding-left:3px;height:14px}
.lane{height:44px;position:relative;border-bottom:1px solid #1a1d2e}
.lane.on{background:rgba(255,255,255,.03)}
.blk{position:absolute;top:6px;height:32px;border-radius:9px;border:2px solid var(--c);background:repeating-linear-gradient(45deg,color-mix(in srgb,var(--c) 22%,transparent) 0 6px,transparent 6px 12px);display:grid;place-items:center;color:#111;transition:transform .1s}
.blk.done{background:var(--c)}
.blk.sel{box-shadow:0 0 0 3px #fff;z-index:2}
.blk:active{transform:scale(.95)}
.head{position:absolute;top:0;bottom:0;left:0;width:0;z-index:4;pointer-events:none}
.head i{position:absolute;top:0;bottom:0;left:-1px;width:2px;background:#fff;box-shadow:0 0 8px rgba(255,255,255,.6)}
.head i::before{content:'';position:absolute;top:0;left:-6px;border:7px solid transparent;border-top-color:#fff}
.tog{display:flex;align-items:center;gap:12px;padding:10px 12px;border-radius:14px;background:var(--ink);border:1px solid var(--line);text-align:left}
.tog i{width:50px;height:30px;border-radius:99px;background:var(--line);position:relative;flex:none;transition:background .2s}
.tog i::after{content:'';position:absolute;top:3px;left:3px;width:24px;height:24px;border-radius:50%;background:#fff;transition:transform .2s}
.tog i.on{background:var(--cyan)}.tog i.on::after{transform:translateX(20px)}
@media (max-height:520px){
  .bottom{height:46vh}.lane,.names .nm{height:34px}.blk{top:4px;height:26px}.ruler,.names .nh{height:30px}
  .top .btn{min-height:40px}.top .icon-btn{width:40px;height:40px}.insp{min-height:44px;padding:3px 8px}
  .side{display:none}.bottom{height:44vh;padding:6px}.transport .icon-btn{width:38px;height:38px}.transport .btn{min-height:40px}
  .insp .icon-btn,.insp .chip.big,.nud{height:36px}.insp .icon-btn{width:36px}.insp .btn{min-height:36px}.clock{font-size:15px;min-width:60px}
}
`;
