"""Baca tag [kayak gini] di teks. Hasilnya daftar bagian: {"teks","gaya"} atau {"efek"} buat yang belum bisa dibikin."""
import re
ASLI = {"[laughing]": "laugh laughs laughing laughter chuckle chuckles chuckling giggle giggles giggling ketawa tertawa ngakak cekikikan terkekeh",
        "[sigh]": "sigh sighs sighing exhale exhales breath breathes helanapas menghelanapas napas",
        "[Uhm]": "uhm um uh hmm hm thinking mikir bingung", "[Shh]": "shh sst shush",
        "[Question-ah]": "huh hah question", "[Surprise-wa]": "surprised wow kaget terkejut", "[Dissatisfaction-hnn]": "hmph annoyed kesel sebel"}
# suara mulut yang gak ada di list model: ditulis bunyinya, dibacain suara yang sama
MULUT = {("Aaah! Aaaaaah!", "screaming loudly, high-pitched, terrified"): "scream screams screaming teriak jerit menjerit berteriak",
         ("Hiks, hiks, huhuhuuu.", "sobbing and crying"): "cry cries crying sob sobs sobbing nangis menangis",
         ("Uhuk, uhuk, uhuk!", "coughing hard"): "cough coughs coughing batuk",
         ("Haaah!", "gasping in shock, breathless"): "gasp gasps gasping tersentak",
         ("Hoaaaahm.", "yawning, very sleepy"): "yawn yawns yawning nguap menguap",
         ("Hatsyiii!", "sneezing suddenly"): "sneeze sneezes sneezing bersin",
         ("Grrraaaah!", "growling angrily like a beast"): "growl growls roar roars geram menggeram mengaum",
         ("Ehem, ehem.", "clearing throat"): "clearsthroat throatclearing ahem ehem berdehem",
         ("Mmm, hmm hmm hmmm.", "humming softly"): "hum hums humming bersenandung"}
GAYA = {"whispering quietly": "whisper whispers whispering bisik bisikbisik berbisik", "shouting loudly": "shout shouts shouting yell yells yelling membentak",
        "sad, soft and slow": "sad sadly sedih", "angry and intense": "angry angrily marah", "cheerful and energetic": "happy happily excited cheerful senang ceria",
        "calm and gentle": "calm calmly softly tenang lembut", "nervous and trembling": "nervous nervously scared gugup takut ketakutan", "sarcastic": "sarcastic sarkas",
        "": "normal biasa reset"}
def peta(d): return {k: v for v, ks in d.items() for k in ks.split()}
A, M, G = peta(ASLI), peta(MULUT), peta(GAYA)
def urai(teks, gaya=""):
    out = []; buf = ""; g = gaya
    def tutup():
        nonlocal buf
        if re.search(r"\w", re.sub(r"\[[^\]]*\]", "", buf)) or "[" in buf: out.append({"teks": buf.strip(), "gaya": g})
        buf = ""
    for p in re.split(r"(\[[^\[\]]{1,60}\])", teks):
        if not re.fullmatch(r"\[[^\[\]]+\]", p or ""): buf += p.replace("[", " ").replace("]", " "); continue
        k = re.sub(r"[^a-z]", "", p.lower())
        if not k: continue
        if k in A: buf += f" {A[k]} "
        elif k in M: tutup(); out.append({"teks": M[k][0], "gaya": M[k][1], "mulut": 1})
        elif k in G: tutup(); g = G[k] or gaya
        else: tutup(); out.append({"efek": p[1:-1].strip()})
    tutup(); return out
