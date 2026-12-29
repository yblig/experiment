"""Ambil isi web (folder web/) terus jadiin halaman aplikasi: font lokal, menu bawah. Jalanin: python3 sinkron.py"""
import re,shutil,os
D=os.path.dirname(os.path.abspath(__file__))+'/'
s=open(D+'web/index.html').read()
s=re.sub(r'<link rel="preconnect"[^>]*>\n<link rel="stylesheet"[^>]*>','<link rel="stylesheet" href="./src/apk.css">',s)
s=re.sub(r'<meta name="claude:search"[^>]*>\n','',s)
s=s.replace('width=device-width,initial-scale=1"','width=device-width,initial-scale=1,viewport-fit=cover"').replace('<body>','<body class="apk">',1)
s=s.replace('</body>','<script type="module" src="./src/main.js"></script>\n</body>')
open(D+'index.html','w').write(s)
for n in ('mesin.js','widget.js','puas.js','matter.min.js'): shutil.copy(D+'web/'+n,D+'public/'+n)
shutil.copytree(D+'web/suara',D+'public/suara',dirs_exist_ok=True)
