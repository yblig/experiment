import {generate,simplify} from './modelgen.js';
const bf=g=>[g.pos.buffer,g.nor.buffer,g.col.buffer,g.piv.buffer,g.ani.buffer,g.mat.buffer,g.idx.buffer];
onmessage=e=>{const{id,spec,res}=e.data;try{const g=generate(spec,res),big=g.idx.length>4500;g.l=big?[simplify(g,.34),simplify(g,.1)]:null;postMessage({id,g},[g,...(g.l||[])].flatMap(bf))}catch(x){postMessage({id,err:String(x)})}};
