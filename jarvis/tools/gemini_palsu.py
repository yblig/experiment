"""Gemini boongan buat ngetes agen di emulator: baca daftar layar, pencet yang diminta, terus selesai."""
import json, re
from http.server import BaseHTTPRequestHandler, HTTPServer
class H(BaseHTTPRequestHandler):
    def do_POST(s):
        b = json.loads(s.rfile.read(int(s.headers['content-length']))); teks = json.dumps(b, ensure_ascii=False)
        ps = [p for c in b['contents'] for p in c['parts']]; tugas = [p['text'] for p in ps if p.get('text', '').startswith('Perintah user')]
        if not tugas: r = [{'text': 'siap'}]
        else:
            t = tugas[-1]; lay = [p['text'] for p in ps if p.get('text', '').startswith('<layar app')]; n = sum('functionResponse' in p for p in ps); gb = sum('inlineData' in p for p in ps)
            print('MINTA', t, 'balasan', n, 'gambar', gb, 'layar', len(lay), flush=True)
            def cari(x): m = re.search(r'^(\d+) tombol "[^"]*' + x, lay[-1], re.M | re.I) if lay else None; return int(m[1]) if m else None
            f = lambda n, **a: {'functionCall': {'name': n, 'args': a}, 'thoughtSignature': 'eA=='}
            if 'baterai' in t: r = [f('pencet', nomor=cari('Battery'))] if n == 0 else [f('selesai', ucapan='Udah gue buka baterainya.')]
            elif 'reset' in t: r = [f('pencet_titik', x=500, y=990, apa='Reset semua')] if n == 0 else [f('selesai', ucapan='Hasil: ' + json.dumps(ps[-1] if 'functionResponse' in ps[-1] else [p for p in ps if 'functionResponse' in p][-1], ensure_ascii=False)[-90:])]
            else: r = [f('tunjuk', nomor=cari('Battery'), ucapan='Pencet yang ini')] if n == 0 else [f('selesai', ucapan='Nah gitu.')]
            if lay: open('hasil/layar-terakhir.txt', 'w').write(lay[-1])
        o = json.dumps({'candidates': [{'content': {'role': 'model', 'parts': r}}]}).encode()
        s.send_response(200); s.send_header('content-type', 'application/json'); s.send_header('content-length', str(len(o))); s.end_headers(); s.wfile.write(o)
    def log_message(s, *a): pass
HTTPServer(('0.0.0.0', 8099), H).serve_forever()
