#!/usr/bin/env python3
"""Bikin assets emoji.tsv (Unicode CLDR, nama+kata kunci Indonesia & Inggris) dan kamus.tsv (wordfreq, CC BY-SA 4.0)."""
import json,os,re
A=os.path.dirname(os.path.abspath(__file__))+'/../app/src/main/assets'; N='/tmp/k/node_modules'
an=lambda l:{**json.load(open(f'{N}/cldr-annotations-full/annotations/{l}/annotations.json'))['annotations']['annotations']}
i,e=an('id'),an('en'); g={}
for d in json.load(open(N+'/emojibase-data/en/data.json')):
    if d.get('group') in(None,2): continue
    em=d['emoji']; b=em.replace('\ufe0f',''); q=i.get(em) or i.get(b) or {}; r=e.get(em) or e.get(b) or {}
    kata=[]; 
    for w in (q.get('tts',[])+q.get('default',[])+r.get('tts',[])+r.get('default',[]) or [d['label']]):
        w=w.lower()
        if w not in kata: kata.append(w)
    kulit=[s['emoji'] for s in d.get('skins',[]) if isinstance(s.get('tone'),int)]
    g.setdefault(d['group'],[]).append((d.get('order',0),em,' '.join(kulit),'|'.join(kata)))
with open(A+'/emoji.tsv','w') as f:
    for k in(0,1,3,4,5,6,7,8,9):
        for _,em,ku,ka in sorted(g[k]): f.write(f'{k}\t{em}\t{ku}\t{ka}\n')
print({k:len(v) for k,v in g.items()})
from wordfreq import top_n_list,zipf_frequency as z
buang=set('porn porno sex seks anal cock dick fuck pussy cunt nigger nigga faggot memek kontol ngentot bokep xxx xnxx entot penis vagina sexy tits boobs slut whore rape'.split())
w={}
for l,n in(('id',30000),('en',22000)):
    for k in top_n_list(l,n):
        if re.fullmatch(r"[a-z]+(?:['-][a-z]+)*",k) and (len(k)>1 or k in 'ia') and k not in buang: w[k]=max(w.get(k,0),z(k,l)+(.35 if l=='id' else 0))
tambah='gua gue lu lo elu kagak nggak gak ngga enggak banget anjay wkwk wkwkwk makasih bro kuy gas mager santuy gabut dong deh sih nih tuh yaudah gimana kenapa gitu gini bentar udah belom otw btw'.split()
for k in tambah: w[k]=max(w.get(k,0),5.0)
with open(A+'/kamus.tsv','w') as f:
    for k,v in sorted(w.items()): f.write(f'{k}\t{int(v*100)}\n')
print(len(w))
