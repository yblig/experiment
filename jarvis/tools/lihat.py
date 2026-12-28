"""Potret UI pakai jembatan palsu. python3 tools/lihat.py <folder keluaran>"""
import sys, json, pathlib, time
from playwright.sync_api import sync_playwright
o = pathlib.Path(sys.argv[1]); o.mkdir(exist_ok=True, parents=True)
ui = pathlib.Path(__file__).parent.parent / 'app/src/main/assets'
now = int(time.time() * 1000)
data = dict(note=[dict(id=1, text='Beli susu di Indomaret'), dict(id=2, text='Password wifi rumah tanya bapak')], todo=[dict(id=3, text='ngerjain PR matematika', penting=True), dict(id=4, text='nyapu kamar', done=True)], shop=[dict(id=5, text='telur')], mem=[],
  alarm=[dict(id=6, kind='alarm', at=now + 3e7, text='', repeat='daily', on=True), dict(id=7, kind='remind', at=now + 4e6, text='angkat jemuran', repeat='', on=True), dict(id=8, kind='alarm', at=now + 5e7, text='', repeat='weekend', on=False)])
st = dict(izin=dict(mic=True, overlay=True, akses=False, notif=True, baterai=False, terang=False, alarm=True), hidup=True, st='diam', whisper=False, gemma=False, gemmaPersen=-1, gemmaBisa=True, ram=3.4, unduh=-1, google=True, masalah='', terlatih=2, set=dict(warna='kuning', peka='med', denger='id-ID', stt='auto', suara='6', cepat='105', langkah='8', mesin='natural', bahasa='auto', cctvFreeze='1', teks='1', mata='1', claudeDikte='1', claudeKirim='1', terus='0', kota='Denpasar', nama='', geminiKey=''))
cams = [[c[0], c[2]] for c in json.load(open(ui / 'cctv.json'))]
js = f"window.D={json.dumps(data)};window.ST={json.dumps(st)};window.Tablet={{panggil(m,a){{(window.LOG=window.LOG||[]).push([m,a]);if(m=='status')return JSON.stringify(ST);if(m=='list')return JSON.stringify(D[a]);if(m=='cams')return JSON.stringify({json.dumps(cams)});if(m=='cmds')return JSON.stringify([{{c:'Waktu',e:['jam berapa sekarang','what time is it']}},{{c:'Claude',e:['open a new chat','another chat']}}]);if(m=='set'){{const o=JSON.parse(a);ST.set[o.k]=o.v}}return ''}}}}"
with sync_playwright() as p:
    b = p.chromium.launch(args=['--allow-file-access-from-files'])
    for nm, w, h in (('land', 1280, 752), ('port', 800, 1232), ('hp', 390, 800)):
        g = b.new_page(viewport=dict(width=w, height=h)); er = []
        g.on('pageerror', lambda e: er.append(str(e))); g.on('console', lambda c: er.append(c.text) if c.type == 'error' else None)
        g.add_init_script(js); g.goto((ui / 'ui/index.html').as_uri()); g.wait_for_timeout(500); g.screenshot(path=o / f'{nm}-0.png')
        g.evaluate("on('user','kasih aku CCTV di Kuta');on('jarvis','Nih Pantai Kuta.','');on('user','kapan borobudur dibangun');on('jarvis','Candi ini dibangun sekitar tahun 800-an Masehi pada masa wangsa Syailendra.','Wikipedia: Borobudur');on('st','denger','');on('lv','0.12');on('sebagian','open a new chat')"); g.wait_for_timeout(500); g.screenshot(path=o / f'{nm}-1.png')
        g.evaluate("on('tanya','Gue mau pencet Hapus. Boleh?');on('st','diam','')"); g.wait_for_timeout(200); g.screenshot(path=o / f'{nm}-2.png'); g.evaluate("on('tanya','')")
        for s in ('catatan', 'alarm', 'cctv', 'perintah', 'setelan'):
            g.evaluate(f"buka('{s}')"); g.evaluate("on('cams',JSON.stringify(CM?CM.filter(c=>c[1]=='Jogja').map(c=>c[0]):[]),'Jogja')"); g.wait_for_timeout(120); g.screenshot(path=o / f'{nm}-{s}.png')
            ov = g.evaluate("(()=>{const s=document.querySelector('section.on');return [s.scrollWidth-s.clientWidth,document.documentElement.scrollWidth-innerWidth]})()")
            if max(ov) > 1: print('MELEBAR', nm, s, ov)
        g.evaluate("document.querySelector('#setelan').scrollTop=700"); g.screenshot(path=o / f'{nm}-setelan2.png'); print(nm, er)
    b.close()
