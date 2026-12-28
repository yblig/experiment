"""Ngelatih AI kecil punya Jarvis: dari kalimat bebas ke perintah. python3 tools/latih_niat.py
Butuh app/build/cmds.json (kebuat pas jalanin tes). Hasil: app/src/main/assets/niat.bin"""
import json, random, re, struct, collections, numpy as np, pathlib
from sklearn.linear_model import LogisticRegression
from scipy.sparse import csr_matrix
random.seed(3); ROOT = pathlib.Path(__file__).parent.parent; DIM = 1 << 14
cmds = {c['id']: c['ex'] for c in json.load(open(ROOT / 'app/build/cmds.json'))}
P = {}  # parafrase tangan
for l in open(ROOT / 'tools/parafrase.txt'):
    l = l.strip()
    if l and l[0] != '#': k, v = l.split(':', 1); P.setdefault(k, []).extend(x.strip() for x in v.split('|') if x.strip())
UJI = {}
for l in open(ROOT / 'tools/parafrase_uji.txt'):
    l = l.strip()
    if l and l[0] != '#': k, v = l.split(':', 1); UJI.setdefault(k, []).extend(x.strip() for x in v.split('|') if x.strip())
assert not (set(P) | set(UJI)) - set(cmds) - {'none'}, (set(P) | set(UJI)) - set(cmds)
SIN = [['nyalain', 'hidupin', 'aktifin', 'idupin', 'nyalakan'], ['matiin', 'padamin', 'nonaktifin', 'matikan'], ['buka', 'bukain', 'bukakan'], ['kasih', 'kasi', 'liatin', 'tunjukin'], ['aku', 'gw', 'gue'], ['gedein', 'besarin', 'naikin'], ['kecilin', 'turunin', 'pelanin'], ['tidak', 'gak', 'nggak'], ['berapa', 'brp'], ['bikin', 'bikinin', 'buatin'], ['hapus', 'hapusin', 'buang'], ['layar', 'layarnya'], ['suara', 'suaranya', 'volume'], ['sekarang', 'skrg'], ['cuaca', 'cuacanya']]
SM = {w: g for g in SIN for w in g}
PRE = ['', '', '', 'tolong ', 'coba ', 'bro ', 'bisa gak ', 'aku mau ', 'eh ', 'dong ', 'please ', 'can you ', 'bantuin ']; SUF = ['', '', '', ' dong', ' ya', ' bro', ' sekarang', ' please', ' deh', ' nih', ' cepet']
def aug(s):
    w = s.split()
    w = [random.choice(SM[x]) if x in SM and random.random() < .5 else x for x in w]
    if len(w) > 3 and random.random() < .2: w.pop(random.randrange(len(w)))
    if len(w) > 2 and random.random() < .12: i = random.randrange(len(w) - 1); w[i], w[i + 1] = w[i + 1], w[i]
    if random.random() < .25:
        i = random.randrange(len(w)); x = w[i]
        if len(x) > 4: j = random.randrange(1, len(x) - 1); w[i] = random.choice([x[:j] + x[j + 1:], x[:j] + x[j] + x[j:], x[:j] + random.choice('aiueo') + x[j + 1:]])
    return random.choice(PRE) + ' '.join(w) + random.choice(SUF)
FIL = set('dong donk deh sih ya yah nih tuh bro bang bos please tolong coba eh oke ok bisa bantuin can you gak cepet'.split())
def fnv(s):
    h = 0x811c9dc5
    for b in s.encode(): h = ((h ^ b) * 0x01000193) & 0xffffffff
    return h % DIM
def feat(s):
    w = [x for x in re.sub(r'[^a-z0-9 ]', ' ', s.lower()).split() if x not in FIL]; w = ['0' if x.isdigit() else x for x in w]; f = collections.Counter()
    for x in w:
        f[fnv('w' + x)] += 2.0
        for n in (3, 4): 
            y = '<' + x + '>'
            for i in range(len(y) - n + 1): f[fnv('c' + y[i:i + n])] += .5
    for a, b in zip(w, w[1:]): f[fnv('b' + a + '_' + b)] += 1.5
    z = np.sqrt(sum(v * v for v in f.values())) or 1; return {k: v / z for k, v in f.items()}
def mat(S):
    r, c, v = [], [], []
    for i, s in enumerate(S):
        for k, x in feat(s).items(): r.append(i); c.append(k); v.append(x)
    return csr_matrix((v, (r, c)), (len(S), DIM))
X, Y = [], []
for k in list(cmds) + ['none']:
    b = cmds.get(k, []) + P.get(k, []) * 2
    for n in range(90 if k != 'none' else 900): s = random.choice(b); X.append(s if n < len(b) else aug(s)); Y.append(k)
ID = sorted(set(Y)); y = np.array([ID.index(a) for a in Y])
m = LogisticRegression(C=30, max_iter=300).fit(mat(X), y); W = m.coef_.astype('f4'); B = m.intercept_.astype('f4')
sk = np.abs(W).max(axis=1) / 127; Q = np.round(W / sk[:, None]).astype(np.int8); W2 = Q * sk[:, None]
def tebak(s):
    f = feat(s); z = B + sum(W2[:, k] * v for k, v in f.items()); z = np.exp(z - z.max()); z /= z.sum(); i = z.argmax(); return ID[i], z[i]
ok = sal = ragu = 0; j = []
for k, v in UJI.items():
    for s in v:
        a, p = tebak(s); a = a if p >= .5 else 'none'
        if a == k: ok += 1
        elif a == 'none': ragu += 1; j.append(('RAGU', k, s, tebak(s)))
        else: sal += 1; j.append(('SALAH', k, s, a, round(float(p), 2)))
print(f'latih {len(X)} kalimat, {len(ID)} niat. uji {ok + sal + ragu}: bener {ok}, ragu {ragu}, salah {sal}'); [print(*x) for x in j]
o = bytearray(struct.pack('<ii', len(ID), DIM))
for i, k in enumerate(ID): b = k.encode(); o += struct.pack('<B', len(b)) + b + struct.pack('<ff', B[i], sk[i])
nz = [(c, np.nonzero(np.abs(Q[:, c]) > 1)[0]) for c in range(DIM)]
for c, r in nz: o += struct.pack('<H', len(r)) + b''.join(struct.pack('<Hb', a, Q[a, c]) for a in r)
(ROOT / 'app/src/main/assets/niat.bin').write_bytes(o); print('niat.bin', len(o) // 1024, 'KB')
json.dump([[s, *map(str, tebak(s)[:1])] for v in UJI.values() for s in v], open(ROOT / 'app/src/test/niat_uji.json', 'w'))
