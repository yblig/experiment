// Rakit folder dist: game web + three.js + font, semuanya lokal biar jalan tanpa internet.
import {build} from 'esbuild';import fs from 'node:fs';import path from 'node:path';
fs.cpSync('game','dist',{recursive:true,filter:f=>!f.endsWith('thumb.jpg')});
const T='node_modules/three/';fs.mkdirSync('dist/lib',{recursive:true});fs.copyFileSync(T+'build/three.module.min.js','dist/lib/three.module.min.js');
if(fs.existsSync(T+'build/three.core.min.js'))fs.copyFileSync(T+'build/three.core.min.js','dist/lib/three.core.min.js');
const seen=new Set(),ambil=f=>{if(seen.has(f))return;seen.add(f);const s=fs.readFileSync(T+'examples/jsm/'+f,'utf8'),o='dist/lib/jsm/'+f;fs.mkdirSync(path.dirname(o),{recursive:true});fs.writeFileSync(o,s);for(const m of s.matchAll(/from\s+['"](\.[^'"]+)['"]/g))ambil(path.posix.join(path.posix.dirname(f),m[1]))};
['loaders/GLTFLoader.js','utils/BufferGeometryUtils.js','utils/SkeletonUtils.js','postprocessing/EffectComposer.js','postprocessing/RenderPass.js','postprocessing/UnrealBloomPass.js','postprocessing/OutputPass.js'].forEach(ambil);
let css='';fs.mkdirSync('dist/font',{recursive:true});for(const[p,n,w]of[['bungee','Bungee',400],['barlow-semi-condensed','Barlow Semi Condensed',500],['barlow-semi-condensed','Barlow Semi Condensed',600],['barlow-semi-condensed','Barlow Semi Condensed',700]]){const f=`${p}-latin-${w}-normal.woff2`;fs.copyFileSync(`node_modules/@fontsource/${p}/files/${f}`,'dist/font/'+f);css+=`@font-face{font-family:"${n}";font-weight:${w};font-display:block;src:url(font/${f}) format("woff2")}\n`}
let h=fs.readFileSync('dist/index.html','utf8');h=h.replace(/<link rel="stylesheet" href="https:\/\/fonts[^>]*>/,`<style>${css}</style>`).replace(/<link rel="preconnect"[^>]*>/g,'').replaceAll('https://cdn.jsdelivr.net/npm/three@0.170.0/build/','./lib/').replaceAll('https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/','./lib/jsm/').replace('<script type="module" src="js/main.js">','<script src="apk.js"></script>\n<script type="module" src="js/main.js">');
if(/https:\/\/(cdn|fonts)/.test(h)||!h.includes('apk.js'))throw Error('index.html belum bersih');fs.writeFileSync('dist/index.html',h);
// versi web buat itch.io: sama persis, cuma tanpa jembatan Android
fs.cpSync('dist','dist-web',{recursive:true,filter:f=>!f.endsWith('apk.js')});fs.writeFileSync('dist-web/index.html',h.replace('<script src="apk.js"></script>\n',''));
await build({entryPoints:['src/apk.js'],bundle:true,minify:true,format:'iife',outfile:'dist/apk.js',target:'es2020'});console.log('dist beres',seen.size,'modul');
