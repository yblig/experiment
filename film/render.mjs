// node render.mjs still 12.5,30 OUT | node render.mjs info | node render.mjs part K N OUT.mp4
import http from 'http';import fs from 'fs';import path from 'path';import {spawn} from 'child_process';import {createRequire} from 'module';
const rq=createRequire(import.meta.url);let pw;try{pw=rq('playwright')}catch{pw=rq('/opt/node22/lib/node_modules/playwright')}
const D=path.dirname(new URL(import.meta.url).pathname),M={'.html':'text/html','.js':'text/javascript','.json':'application/json','.jpg':'image/jpeg','.woff2':'font/woff2'};
const srv=http.createServer((q,r)=>{const f=path.join(D,decodeURIComponent(q.url.split('?')[0]));if(!f.startsWith(D)||!fs.existsSync(f)){r.writeHead(404);return r.end()}r.writeHead(200,{'content-type':M[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(r)}).listen(0);
const [mode,a,b,o]=process.argv.slice(2),br=await pw.chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const p=await br.newPage();p.on('pageerror',e=>console.error('PAGE',e.message));p.on('console',m=>m.type()=='error'&&console.error(m.text().slice(0,600)));
await p.goto(`http://localhost:${srv.address().port}/render.html?w=${process.env.RW||1920}&h=${process.env.RH||1080}`);await p.waitForFunction('window.ready',null,{timeout:180000});const rd=await p.evaluate('window.ready');if(rd!==1){console.error(rd);process.exit(1)}
const inf=await p.evaluate('window.info');
if(mode=='info')fs.writeFileSync(a||'info.json',JSON.stringify(inf));
if(mode=='still'){fs.mkdirSync(b,{recursive:true});for(const s of a.split(',')){const t=s.startsWith('L')?(()=>{const[n,x]=s.slice(1).split('+');return inf.s[n-1]+(+x||0)})():+s;const z=Date.now();fs.writeFileSync(`${b}/${s}.jpg`,Buffer.from(await p.evaluate(n=>window.shot(n),Math.round(t*30)),'base64'));console.log(s,t.toFixed(2),Date.now()-z,'ms')}}
if(mode=='part'){const N=+b,K=+a,F=process.env.TO?+process.env.TO:inf.frames,s=process.env.FROM?+process.env.FROM:Math.floor(F*K/N),e=process.env.FROM?F:Math.floor(F*(K+1)/N),tmp=o.replace(/\.mp4$/,'.tmp.mp4');
 const ff=spawn('ffmpeg',['-y','-v','error','-f','image2pipe','-framerate','30','-c:v','mjpeg','-i','-','-vf','scale=out_color_matrix=bt709:out_range=tv,format=yuv420p','-c:v','libx264','-crf','18','-preset','fast','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-video_track_timescale','15360',tmp],{stdio:['pipe','inherit','inherit']});
 for(let i=s;i<e;i++){const j=Buffer.from(await p.evaluate(n=>window.shot(n),i),'base64');if(!ff.stdin.write(j))await new Promise(r=>ff.stdin.once('drain',r));if((i-s)%60==0)console.log(`part ${K}: ${i-s}/${e-s}`)}
 ff.stdin.end();const code=await new Promise(r=>ff.on('close',r));if(code)process.exit(code);fs.renameSync(tmp,o);console.log('done',o)}
await br.close();srv.close();
