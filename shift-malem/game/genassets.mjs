import fs from 'fs';import{execSync}from'child_process';
let o='export const A={tex:{},snd:{},v:{},dur:{}};\n';const b=f=>fs.readFileSync(f).toString('base64');
for(const f of fs.readdirSync('assets/t'))o+=`A.tex[${JSON.stringify(f.slice(0,-4))}]="data:image/jpeg;base64,${b('assets/t/'+f)}";\n`;
for(const f of fs.readdirSync('assets/s'))o+=`A.snd[${JSON.stringify(f.slice(0,-4))}]="${b('assets/s/'+f)}";\n`;
for(const f of fs.readdirSync('assets/v')){const d=+execSync('ffprobe -v error -show_entries format=duration -of csv=p=0 assets/v/'+f);o+=`A.v.${f.slice(0,-4)}="${b('assets/v/'+f)}";A.dur.${f.slice(0,-4)}=${d.toFixed(2)};\n`}
fs.writeFileSync('src/assets.js',o);console.log((o.length/1e6).toFixed(2)+' MB');
