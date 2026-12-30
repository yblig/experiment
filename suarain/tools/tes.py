import json,re,subprocess,sys,time,urllib.request,websocket
P="com.yblig.suarain"
def adb(*a): return subprocess.run(["adb",*a],capture_output=True,text=True).stdout
def foto(n): time.sleep(1.2); open(f"hasil/{n}.png","wb").write(subprocess.run(["adb","exec-out","screencap","-p"],capture_output=True).stdout)
pid=adb("shell","pidof",P).strip(); adb("forward","tcp:9222",f"localabstract:webview_devtools_remote_{pid}")
def js(e):
    for i in range(8):
        try:
            u=json.load(urllib.request.urlopen("http://localhost:9222/json"))[0]["webSocketDebuggerUrl"]
            w=websocket.create_connection(u,timeout=20,suppress_origin=True)
            w.send(json.dumps({"id":1,"method":"Runtime.evaluate","params":{"expression":e,"awaitPromise":True,"returnByValue":True,"userGesture":True}}))
            while True:
                m=json.loads(w.recv())
                if m.get("id")==1: w.close(); return m["result"]["result"].get("value")
        except Exception as x: g=x; time.sleep(2)
    raise g
def nunggu(e,d=40):
    t=time.time()
    while time.time()-t<d:
        if js(e): return True
        time.sleep(1)
    foto("gagal"); raise SystemExit("GAGAL nunggu: "+e+" | "+str(js("document.body.innerText"))[:400])
ok=lambda *a:print("OK",*a,flush=True)
nunggu("!!document.querySelector('.o')"); foto("01-awal")
js("Hp.sambung('https://jahat.example.com/#k=abcdefghijkl')"); nunggu("document.querySelector('#e')&&!document.querySelector('#e').hidden"); ok("link asing ditolak")
js("Hp.sambung('http://localhost:8000/#k=kunci123')"); nunggu("!!document.querySelector('#teks')"); foto("02-nyambung"); ok("nyambung")
js("(()=>{const t=document.querySelector('#teks');t.value='Halo [walks] semuanya';t.dispatchEvent(new Event('input'));document.querySelector('#go').click()})()"); nunggu("!document.querySelector('#play').hidden"); nunggu("A.currentTime>0.3"); foto("03-tts"); ok("tts dan putar")
js("document.querySelector('#pd').click()"); time.sleep(5); f=adb("shell","ls","-la","/sdcard/Download/Suarain"); print(f); assert "suarain_" in f and ".mp3" in f; ok("unduh")
js("Hp.teks('1\\n00:00:00,000 --> 00:00:01,000\\nhalo')"); time.sleep(2); assert ".srt" in adb("shell","ls","/sdcard/Download/Suarain"); ok("srt")
js("buka('clone')"); nunggu("(document.querySelector('#fr')||{textContent:''}).textContent.length>20"); js("document.querySelector('#rk').click()"); nunggu("document.querySelector('#rk').classList.contains('on')"); time.sleep(6); foto("04-rekam"); js("document.querySelector('#rk').click()"); nunggu("!document.querySelector('#ls').hidden")
js("document.querySelector('#nm').value='Suaraku';document.querySelector('#go').click()"); nunggu("S.tab=='emosi'&&!!document.querySelector('#es button')"); js("document.querySelector('#rk').click()"); time.sleep(3); js("document.querySelector('#rk').click()"); nunggu("document.querySelector('#es').innerText.includes('✓')"); js("document.querySelector('#ud').click()"); nunggu("S.tab=='tts'&&document.querySelector('#pv').innerText.includes('Suaraku')"); ok("mic, clone, ekspresi")
adb("shell","input","keyevent","4"); 
for _ in range(15):
    time.sleep(1)
    if P not in "".join(l for l in adb("shell","dumpsys","activity","activities").splitlines() if "topResumedActivity" in l): break
else: raise SystemExit("GAGAL: back dari halaman awal gak keluar")
adb("shell","am","start","-n",P+"/.MainActivity"); time.sleep(2)
js("buka('clone')"); time.sleep(1); adb("shell","input","keyevent","4"); nunggu("S.tab=='suara'"); foto("05-suara"); ok("tombol back")
adb("shell","am","start","-a","android.intent.action.VIEW","-d","'suarain://buka?h=coba-aja.trycloudflare.com&k=abcdefghijklmnop'"); time.sleep(2); foto("06-tanya"); adb("shell","uiautomator","dump","/sdcard/u.xml"); x=adb("shell","cat","/sdcard/u.xml"); assert "coba-aja.trycloudflare.com" in x; ok("link luar ditanya dulu"); adb("shell","input","keyevent","4")
L=re.search(r"https://\S+?/#k=[\w-]+",open("hasil/link.txt").read())[0]
js(f"Hp.sambung('{L}')"); nunggu("location.protocol=='https:'&&!!document.querySelector('#teks')",110); foto("10-link-asli"); ok("nyambung lewat link asli")
js("Hp.sambung('http://localhost:8000/#k=kunci123')"); nunggu("location.port=='8000'&&!!document.querySelector('#teks')")
subprocess.run(["pkill","-f","uvicorn server:app --port 8000 --tes"]); nunggu("document.body.innerText.includes('Mesinnya putus')",60); foto("07-putus"); js("Hp.lagi()"); nunggu("!!document.querySelector('#u')&&!document.querySelector('#e').hidden&&document.querySelector('#e').className=='n'"); foto("08-mati"); nunggu("document.querySelector('#e')&&document.querySelector('#e').textContent.startsWith('Gak bisa nyambung')",150); ok("mesin mati ketauan")
adb("shell","settings","put","system","accelerometer_rotation","0"); adb("shell","settings","put","system","user_rotation","1"); time.sleep(3); foto("09-diputer")
