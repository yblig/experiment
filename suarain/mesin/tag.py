"""Baca tag [kayak gini]. Hasilnya daftar bagian: {"teks","gaya","emosi"} atau {"efek"} buat bunyi benda yang belum bisa dibikin.
Tag boleh lebih dari satu kata. Yang gak dikenal dipake langsung sebagai arahan cara ngomong."""
import re
def peta(d): return {k: v for v, ks in d.items() for k in ks.split()}
# tag bunyi bawaan model
ASLI = peta({"[laughing]": "laugh laughs laughing laughter chuckle chuckles chuckling giggle giggles giggling ketawa tertawa ngakak cekikikan terkekeh",
    "[sigh]": "sigh sighs sighing exhale exhales napas nafas", "[Uhm]": "uhm um uh hmm hm thinking mikir bingung", "[Shh]": "shh sst shush",
    "[Question-ah]": "huh hah", "[Surprise-wa]": "surprised wow kaget terkejut", "[Dissatisfaction-hnn]": "hmph annoyed kesel sebel"})
# cara ngomong per emosi: arahan buat model + kalimat contoh yang dibikin/direkam sekali per suara
EMOSI = {"teriak": ("screaming at the top of the lungs, voice cracking", "Awas! Lari sekarang juga! Jangan nengok ke belakang!"),
    "marah": ("very angry, snapping, intense", "Udah cukup! Aku gak mau dengar alasan kamu lagi!"),
    "sedih": ("sobbing, heartbroken, trembling voice", "Aku kangen banget sama dia. Kenapa dia harus pergi secepat itu?"),
    "ceria": ("overjoyed, laughing, very excited", "Yeay, kita menang! Aku gak percaya, ini keren banget!"),
    "bisik": ("whispering very quietly, breathy, secretive", "Sst, jangan berisik. Dia ada di balik pintu itu."),
    "takut": ("terrified, panicking, breathless, shaking voice", "Siapa di sana? Tolong, jangan mendekat. Aku mohon.")}
KATA = peta({"teriak": "scream screams screaming shout shouts shouting yell yells yelling teriak jerit menjerit berteriak teriakan",
    "marah": "angry angrily furious mad rage marah ngamuk emosi membentak bentak", "sedih": "cry cries crying sob sobs sobbing sad sadly weeping nangis menangis sedih",
    "ceria": "happy happily excited cheerful joyful laughingly senang seneng ceria gembira semangat", "bisik": "whisper whispers whispering bisik bisikbisik berbisik",
    "takut": "scared afraid terrified nervous nervously panic panicking fear takut ketakutan panik gugup"})
BUNYI = {"teriak": "Aaaaaaaaah!", "sedih": "Hiks, hiks, huhuhuuu."}
MULUT = peta({"Uhuk, uhuk, uhuk!|coughing hard": "cough coughs coughing batuk", "Haaah!|gasping in shock, breathless": "gasp gasps gasping tersentak",
    "Hoaaaahm.|yawning, very sleepy": "yawn yawns yawning nguap menguap", "Hatsyiii!|sneezing suddenly": "sneeze sneezes sneezing bersin",
    "Grrraaaah!|growling angrily like a beast": "growl growls roar roars geram menggeram mengaum", "Ehem, ehem.|clearing throat": "throat ahem ehem berdehem",
    "Mmm, hmm hmm hmmm.|humming softly": "hum hums humming bersenandung"})
BENDA = set("walk walks walking footstep footsteps steps run runs running door knock knocks rain thunder wind explosion gunshot car engine glass music applause clap claps clapping dog cat bell phone beep fire water jalan langkah lari pintu ketuk hujan petir angin ledakan tembakan mobil motor kaca musik tepuk anjing kucing bel telepon api air".split())
def kata(p): return re.findall(r"[a-z]+", p.lower())
def cari(ks, d): return next((d[k] for k in ks if k in d), None)
def otomatis(t):
    """Kalimat tanpa tag: tebak ekspresinya dari tanda baca, biar gak datar."""
    h = re.findall(r"[A-Za-z]", t)
    if len(h) >= 5 and sum(c.isupper() for c in h) > .7 * len(h): return EMOSI["teriak"][0], "teriak"
    if re.search(r"\b(ha){2,}h?\b|\bwk(wk)+", t, re.I): return "laughing while talking, amused", "ceria"
    if re.search(r"\bhiks\b|\bhuhu", t, re.I): return EMOSI["sedih"][0], "sedih"
    if "!" in t: return "lively, emphatic, full of energy", None
    if "..." in t or "…" in t: return "hesitant, soft, emotional", None
    if "?" in t: return "curious, playful, natural intonation", None
    return "expressive, natural, like talking to a close friend", None
def urai(teks, gaya="", emosi=None):
    out = []; buf = ""; g, e = gaya, emosi; gantung = None
    def tutup():
        nonlocal buf, gantung
        if re.search(r"\w", buf):
            out.append({"teks": buf.strip(), "gaya": g, "emosi": e}); gantung = None
        buf = ""
    def lepas():
        # [scream] yang gak ada teks sesudahnya = bunyi teriakannya aja
        nonlocal gantung
        if gantung in BUNYI: out.append({"teks": BUNYI[gantung], "gaya": EMOSI[gantung][0], "emosi": gantung})
        gantung = None
    for p in re.split(r"(\[[^\[\]\n]{1,60}\]|\n+)", teks):
        if p and p[0] == "\n": tutup(); lepas(); g, e = gaya, emosi; continue
        if not re.fullmatch(r"\[[^\[\]]+\]", p or ""): buf += p.replace("[", " ").replace("]", " "); continue
        ks = kata(p)
        if not ks: continue
        em, asli, mulut = cari(ks, KATA), cari(ks, ASLI), cari(ks, MULUT)
        if em:
            tutup(); lepas(); e = em; gantung = em
            lain = " ".join(k for k in ks if KATA.get(k) != em); g = EMOSI[em][0] + (f", {lain}" if lain else "")
        elif asli: buf += f" {asli} "
        elif mulut: tutup(); lepas(); t, gy = mulut.split("|"); out.append({"teks": t, "gaya": gy, "emosi": None})
        elif any(k in BENDA for k in ks): tutup(); lepas(); out.append({"efek": p[1:-1].strip()})
        elif ks[0] in ("normal", "biasa", "reset"): tutup(); lepas(); g, e = gaya, emosi
        else: tutup(); lepas(); g, e = p[1:-1].strip(), None
    tutup(); lepas(); return out
