import { useEffect, useRef, useState } from 'react';
import { Check, Loader2, X, Download, AudioWaveform, Users, FileAudio, Cpu, Zap } from 'lucide-react';
import { db, uid } from '../db.js';
import { useApp, sfx } from '../store.js';
import { storage } from '../lib/storage.js';
import { haptics } from '../lib/haptics.js';
import { decodeVideoAudio, videoInfo, runAI } from '../ai/runner.js';
import { interleave, applyClusters, newProject } from '../project.js';
import { Btn, Bar } from '../components/ui.jsx';

const STEPS = [
  { id: 'read', label: 'Baca suara video', Icon: FileAudio },
  { id: 'download', label: 'Download otak AI (sekali aja)', Icon: Download },
  { id: 'separate', label: 'Pisahin suara ngomong & backsound', Icon: AudioWaveform },
  { id: 'detect', label: 'Kenalin tiap karakter', Icon: Users }
];

export default function Process({ file, fileName, source }) {
  const { open, close, say } = useApp();
  const [stage, setStage] = useState('read');
  const [prog, setProg] = useState({});
  const [detail, setDetail] = useState('');
  const [eta, setEta] = useState(null);
  const [ep, setEp] = useState('');
  const [err, setErr] = useState('');
  const [thumb, setThumb] = useState('');
  const job = useRef(null);
  const ctx = useRef({});

  const start = async (engineMode) => {
    setErr(''); setStage('read'); setProg({}); setEta(null);
    try {
      const c = ctx.current;
      if (!c.id) {
        c.id = uid();
        const url = URL.createObjectURL(file);
        c.info = await videoInfo(url);
        URL.revokeObjectURL(url);
        setThumb(c.info.thumb);
        await db.set(`video:${c.id}`, file);
      }
      if (!c.audio) {
        setDetail('Lagi ngebaca…');
        c.audio = await decodeVideoAudio(file);
        if (c.audio.trimmed) say('Videonya kepanjangan, yang dipake 6 menit pertama');
      }
      setProg(p => ({ ...p, read: 1 }));
      setStage('download');
      job.current = runAI(c.audio, {
        engine: engineMode || storage.get('engine', 'auto'),
        quality: storage.get('sepQuality', 'fast'),
        onEngine: setEp,
        onProgress: d => {
          setStage(d.stage);
          setProg(p => ({ ...p, [d.stage]: d.p, ...(d.stage !== 'download' ? { download: 1 } : {}), ...(d.stage === 'detect' ? { separate: 1 } : {}) }));
          if (d.detail) setDetail(d.detail);
          setEta(d.eta ?? null);
        }
      });
      const res = await job.current.promise;
      setProg({ read: 1, download: 1, separate: 1, detect: 1 });
      setDetail('Nyimpen proyek…');
      await finish(res);
    } catch (e) {
      if (e.message === 'dibatalin') return;
      setErr(e.message || String(e));
      sfx('error'); haptics.error();
    }
  };

  const finish = async (res) => {
    const c = ctx.current;
    const title = (fileName || file.name || 'Video').replace(/\.[^.]+$/, '').slice(0, 60);
    let p = newProject({ id: c.id, title, info: { ...c.info, duration: c.audio.duration }, source });
    if (res) {
      await db.set(`bg:${c.id}`, { sr: 44100, data: interleave(res.bgL, res.bgR) });
      await db.set(`vo:${c.id}`, { sr: 44100, data: interleave(res.voL, res.voR) });
      await db.set(`turns:${c.id}`, res.turns);
      p = applyClusters(p, res.turns, p.cluster);
      p.hasAI = true;
      if (res.detectError) say('Suara udah kepisah, tapi deteksi karakter gagal. Tandain dialognya manual ya', 'error');
      else if (!res.turns.length) say('AI gak nemu orang ngomong. Tandain dialognya manual ya');
    } else {
      await db.set(`bg:${c.id}`, { sr: 44100, data: interleave(c.audio.left, c.audio.right) });
      p = applyClusters(p, [], p.cluster);
      p.mix.guide = 0;
    }
    await db.saveProject(p);
    sfx('win'); haptics.success();
    open({ name: 'studio', projectId: c.id });
  };

  useEffect(() => { start(); return () => job.current?.cancel(); }, []);

  const cancel = async () => {
    job.current?.cancel();
    if (ctx.current.id) await db.del(`video:${ctx.current.id}`);
    close();
  };

  const idx = STEPS.findIndex(s => s.id === stage);
  return (
    <div className="screen pad" style={{ flexDirection: 'row', gap: 26, alignItems: 'center', justifyContent: 'center' }}>
      <style>{`
        .pv{width:min(44%,520px);display:flex;flex-direction:column;gap:14px}
        .pv .th{aspect-ratio:16/9;border-radius:20px;background:#000 center/cover;position:relative;overflow:hidden;border:1px solid var(--line)}
        .pv .scan{position:absolute;inset:0;background:linear-gradient(90deg,transparent,rgba(255,194,61,.35),transparent);width:30%;animation:scan 1.6s linear infinite}
        @keyframes scan{from{transform:translateX(-100%)}to{transform:translateX(430%)}}
        .steps{flex:1;max-width:540px;display:flex;flex-direction:column;gap:12px}
        .step{display:flex;gap:14px;align-items:center;padding:14px 16px;border-radius:16px;background:var(--panel);border:1px solid var(--line);transition:opacity .2s}
        .step.wait{opacity:.45}.step.now{border-color:var(--amber);box-shadow:0 0 0 3px rgba(255,194,61,.12)}
        .step .ic{width:42px;height:42px;border-radius:12px;display:grid;place-items:center;background:var(--panel2);flex:none}
        .step.ok .ic{background:var(--cyan);color:#062b27}
        .spin{animation:spin 1s linear infinite}@keyframes spin{to{transform:rotate(360deg)}}
      `}</style>
      <div className="pv">
        <div className="th" style={{ backgroundImage: thumb ? `url(${thumb})` : undefined }}>{!err && <div className="scan" />}</div>
        <h2 style={{ fontSize: 24 }}>{err ? 'Waduh, macet' : 'AI lagi kerja…'}</h2>
        <p className="muted" style={{ margin: 0 }}>{err ? err : 'Jangan tutup app ya. Video 1 menit biasanya butuh 1 sampai 3 menit, tergantung HP nya.'}</p>
        {ep && !err && <span className="chip" style={{ alignSelf: 'flex-start' }}>{ep === 'webgpu' ? <Zap size={14} color="var(--amber)" /> : <Cpu size={14} />}{ep === 'webgpu' ? 'Pakai GPU (cepet)' : 'Pakai CPU'}</span>}
        <div className="row" style={{ flexWrap: 'wrap' }}>
          {err ? <>
            <Btn kind="primary" onClick={() => start()}>Coba lagi</Btn>
            <Btn onClick={() => start('wasm')}><Cpu size={18} />Pakai mode CPU</Btn>
            <Btn onClick={() => finish(null)}>Lanjut tanpa AI</Btn>
          </> : null}
          <Btn kind="ghost" onClick={cancel}><X size={18} />Batal</Btn>
        </div>
      </div>
      <div className="steps">
        {STEPS.map((s, i) => {
          const st = (prog[s.id] ?? 0) >= 1 ? 'ok' : i === idx ? 'now' : i < idx ? 'ok' : 'wait';
          return (
            <div key={s.id} className={`step ${st}`}>
              <div className="ic">{st === 'ok' ? <Check size={22} strokeWidth={3} /> : st === 'now' && !err ? <Loader2 className="spin" size={22} /> : <s.Icon size={22} />}</div>
              <div className="col grow" style={{ gap: 6 }}>
                <b>{s.label}</b>
                {st === 'now' && (
                  <>
                    <Bar value={prog[s.id] || 0} />
                    <span className="muted" style={{ fontSize: 12 }}>
                      {Math.round((prog[s.id] || 0) * 100)}%{s.id === 'separate' && eta != null ? ` · sisa ±${Math.ceil(eta)} detik` : ''}{detail && s.id === 'download' ? ` · ${detail}` : ''}
                    </span>
                  </>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
