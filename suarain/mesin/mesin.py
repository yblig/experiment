"""Semua urusan model suara. Satu GPU satu kerjaan, jadi dipanggil dari satu thread aja."""
import gc, os, re, subprocess, numpy as np
import shim, torch, soundfile as sf
from voxcpm import VoxCPM
from voxcpm.model.voxcpm2 import LoRAConfig

MODEL = os.environ.get("SUARAIN_MODEL", "openbmb/VoxCPM2")
RANK = 16; SR = 48000
GPU = torch.cuda.is_available()

def ff(*a):
    r = subprocess.run(["ffmpeg", "-y", "-v", "error", *a], capture_output=True)
    if r.returncode: raise RuntimeError("audionya gak kebaca")

def ke_wav(src, dst, sr=16000):
    # rapiin: mono, buang dengung bawah, ratain volume
    ff("-t", "600", "-i", src, "-vn", "-ac", "1", "-ar", str(sr), "-af", "highpass=f=60,loudnorm=I=-20:TP=-2", dst)

def potong(teks, maks=220):
    out = []
    for par in re.split(r"\n+", teks):
        cur = ""
        for k in re.split(r"(?<=[.!?…;:])\s+", par.strip()):
            while len(k) > maks:
                i = max(k.rfind(", ", 0, maks) + 1, k.rfind(" ", 0, maks))
                if i <= 0: i = maks
                if cur: out.append(cur); cur = ""
                out.append(k[:i].strip()); k = k[i:].strip()
            if cur and len(cur) + len(k) > maks: out.append(cur); cur = k
            else: cur = (cur + " " + k).strip()
        if cur: out.append(cur)
    return [c for c in out if re.search(r"\w", c)]

class Mesin:
    def __init__(s): s.m = None; s.stt_m = None; s.lora = None
    def muat(s):
        if s.m: return
        s.m = VoxCPM.from_pretrained(MODEL, load_denoiser=False, optimize=False,
            lora_config=LoRAConfig(enable_lm=True, enable_dit=True, r=RANK, alpha=RANK))
        s.m.set_lora_enabled(False); s.lora = None
    def lepas(s):
        s.m = s.stt_m = None; s.lora = None; gc.collect()
        if GPU: torch.cuda.empty_cache()
    def pasang(s, path):
        s.muat()
        if path == s.lora: return
        if path: s.m.load_lora(path); s.m.set_lora_enabled(True)
        else: s.m.set_lora_enabled(False)
        s.lora = path

    def bicara(s, teks, ref=None, ref_teks=None, gaya="", lora=None, mirip=2.0, langkah=10, seed=None, lapor=lambda x: None):
        s.pasang(lora)
        bagian = potong(teks); hasil = []; tmp = None
        try:
            for i, b in enumerate(bagian):
                kw = dict(cfg_value=mirip, inference_timesteps=langkah, seed=seed, max_len=max(60, len(b) * 2))
                r = ref or tmp
                if r: kw["reference_wav_path"] = r
                # tanpa gaya: pakai rekaman + teksnya biar paling mirip
                if ref and ref_teks and not gaya: kw.update(prompt_wav_path=ref, prompt_text=ref_teks)
                w = s.m.generate(text=(f"({gaya})" if gaya else "") + b, **kw)
                w = np.asarray(w, dtype=np.float32).flatten()
                if not ref and i == 0 and len(bagian) > 1:
                    tmp = os.path.join(os.environ.get("TMPDIR", "/tmp"), f"suarain_ref_{os.getpid()}.wav"); sf.write(tmp, w, SR)
                hasil += [w, np.zeros(int(SR * .22), np.float32)]
                lapor((i + 1) / len(bagian))
        finally:
            if tmp and os.path.exists(tmp): os.remove(tmp)
        w = np.concatenate(hasil[:-1]); pk = np.abs(w).max()
        return w * min(1, .95 / pk) if pk > 0 else w

    def dengar(s, wav16, bahasa=None):
        if not s.stt_m:
            from faster_whisper import WhisperModel
            uk = os.environ.get("SUARAIN_STT", "large-v3-turbo" if GPU else "small")
            try: s.stt_m = WhisperModel(uk, device="cuda" if GPU else "cpu", compute_type="int8")
            except Exception: s.stt_m = WhisperModel("small", device="cpu", compute_type="int8")
        # dibaca sendiri jadi array, decoder bawaannya suka bentrok versi
        x = sf.read(wav16, dtype="float32")[0]
        seg, info = s.stt_m.transcribe(x, language=bahasa, vad_filter=True)
        return [{"a": round(g.start, 2), "b": round(g.end, 2), "t": g.text.strip()} for g in seg], info.language
