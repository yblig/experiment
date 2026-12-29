import {generate} from './modelgen.js';
onmessage=e=>{const{id,spec,res}=e.data;try{const g=generate(spec,res);postMessage({id,g},[g.pos.buffer,g.nor.buffer,g.col.buffer,g.piv.buffer,g.ani.buffer,g.mat.buffer,g.idx.buffer])}catch(x){postMessage({id,err:String(x)})}};
