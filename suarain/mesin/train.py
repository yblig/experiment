"""Latih LoRA VoxCPM2. Bagian beku disimpan bfloat16 biar muat di GPU T4.
python train.py --model DIR --manifest train.jsonl --out DIR [--val val.jsonl] [--steps 300]
Isi manifest per baris: {"audio": path, "text": teks, "ref_audio": path (boleh kosong)}"""
import argparse, json, math, os, random, signal, time
import shim, torch, librosa
from safetensors.torch import save_file
from voxcpm.model.voxcpm2 import VoxCPM2Model, LoRAConfig
from voxcpm.training.data import HFVoxCPMDataset, BatchProcessor

p = argparse.ArgumentParser()
p.add_argument("--model", required=True); p.add_argument("--manifest", required=True)
p.add_argument("--out", required=True); p.add_argument("--val"); p.add_argument("--init")
p.add_argument("--steps", type=int, default=300); p.add_argument("--accum", type=int, default=4)
p.add_argument("--lr", type=float, default=1e-4); p.add_argument("--rank", type=int, default=16)
p.add_argument("--max_sec", type=float, default=15); p.add_argument("--val_every", type=int, default=50)
p.add_argument("--device", default="cuda" if torch.cuda.is_available() else "cpu")
a = p.parse_args()
os.makedirs(a.out, exist_ok=True); random.seed(42); torch.manual_seed(42)

def tulis(**k):
    t = os.path.join(a.out, "progress.json")
    with open(t + ".tmp", "w") as f: json.dump(k, f)
    os.replace(t + ".tmp", t); print(json.dumps(k), flush=True)

def baca(path):
    rows = []
    for l in open(path, encoding="utf-8"):
        if not l.strip(): continue
        r = json.loads(l)
        wav = librosa.load(r["audio"], sr=16000, mono=True)[0]
        if not 0.6 <= len(wav) / 16000 <= a.max_sec: continue
        ref = librosa.load(r["ref_audio"], sr=16000, mono=True)[0][:16000 * 10] if r.get("ref_audio") else None
        rows.append((r["text"], wav, ref))
    return rows

tulis(state="loading", step=0, total=a.steps)
cfg = LoRAConfig(enable_lm=True, enable_dit=True, r=a.rank, alpha=a.rank)
model = VoxCPM2Model.from_local(a.model, optimize=False, device=a.device, lora_config=cfg)
if a.init: model.load_lora_weights(a.init)
for n, q in model.named_parameters():
    q.requires_grad_("lora_" in n)
    if q.requires_grad: q.data = q.data.float()
model.train()
vae = model.audio_vae; vae.eval()
proc = BatchProcessor(config=model.config, audio_vae=vae, dataset_cnt=1, device=torch.device(a.device))
tok = model.text_tokenizer
data = baca(a.manifest); val = baca(a.val) if a.val else []
if not data: raise SystemExit("data latihan kosong")

def loss_of(row, pakai_ref):
    text, wav, ref = row
    s = {"text_ids": tok(text), "audio_array": wav, "dataset_id": 0, "is_prompt": False}
    if pakai_ref and ref is not None: s["ref_audio_array"] = ref
    with torch.no_grad(): b = proc(HFVoxCPMDataset.collate_fn([s]))
    with torch.autocast(a.device.split(":")[0], dtype=torch.bfloat16):
        o = model(b["text_tokens"], b["text_mask"], b["audio_feats"], b["audio_mask"],
                  b["loss_mask"], b["position_ids"], b["labels"], progress=0.0)
    return o["loss/diff"].float() + o["loss/stop"].float()

def ukur():
    # noise dikunci biar angka sebelum dan sesudah bisa dibandingin
    st = torch.get_rng_state(); cst = torch.cuda.get_rng_state_all() if torch.cuda.is_available() else None
    tot = 0.0
    with torch.no_grad():
        for i, r in enumerate(val):
            torch.manual_seed(1000 + i); tot += loss_of(r, r[2] is not None).item()
    torch.set_rng_state(st)
    if cst: torch.cuda.set_rng_state_all(cst)
    return tot / len(val)

def simpan():
    save_file({n: q.detach().float().cpu().contiguous() for n, q in model.named_parameters() if q.requires_grad},
              os.path.join(a.out, "lora_weights.safetensors"))
    json.dump({"base_model": "openbmb/VoxCPM2", "lora_config": cfg.model_dump()},
              open(os.path.join(a.out, "lora_config.json"), "w"), indent=1)

stop = False
def berhenti(*_):
    global stop; stop = True
signal.signal(signal.SIGTERM, berhenti)

par = [q for q in model.parameters() if q.requires_grad]
opt = torch.optim.AdamW(par, lr=a.lr, weight_decay=0.01)
warm = max(1, a.steps // 10)
sch = torch.optim.lr_scheduler.LambdaLR(opt, lambda s: min(1, (s + 1) / warm) * 0.5 * (1 + math.cos(math.pi * min(1, s / a.steps))))
hist = []; vh = []; best = None
if val:
    best = ukur(); vh.append([0, best])
urut = []; t0 = time.time(); avg = None; step = 0
for step in range(1, a.steps + 1):
    opt.zero_grad(set_to_none=True); L = 0.0
    for _ in range(a.accum):
        if not urut: urut = random.sample(range(len(data)), len(data))
        l = loss_of(data[urut.pop()], random.random() < 0.5) / a.accum
        l.backward(); L += l.item()
    if not math.isfinite(L):
        tulis(state="error", step=step, total=a.steps, error="loss rusak (nan)"); raise SystemExit(1)
    torch.nn.utils.clip_grad_norm_(par, 1.0); opt.step(); sch.step()
    avg = L if avg is None else avg * 0.95 + L * 0.05; hist.append(round(avg, 4))
    if val and (step % a.val_every == 0 or step == a.steps):
        v = ukur(); vh.append([step, v])
        if v < best: best = v; simpan()
    if step % 5 == 0 or step == 1:
        tulis(state="training", step=step, total=a.steps, loss=avg, eta=round((time.time() - t0) / step * (a.steps - step)), hist=hist[-300:], val=vh)
    if stop: break
if not val: simpan()
ok = os.path.exists(os.path.join(a.out, "lora_weights.safetensors"))
tulis(state="done" if ok else "no_gain", step=step, total=a.steps, loss=avg, hist=hist[-300:], val=vh, sec=round(time.time() - t0))
