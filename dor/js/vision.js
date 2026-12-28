// Worker: nyari badan orang di gambar kamera + ngitung ciri warna bajunya.
import {FilesetResolver,ObjectDetector} from '../lib/vision_bundle.mjs';
import {sig} from './sig.js';
let det,c=new OffscreenCanvas(20,20),x=c.getContext('2d',{willReadFrequently:true});
const patch=(b,X,Y,W,H)=>{x.drawImage(b,X,Y,Math.max(1,W),Math.max(1,H),0,0,20,20);return sig(x.getImageData(0,0,20,20).data)};
onmessage=async({data:m})=>{
  if(m.init){try{const f=await FilesetResolver.forVisionTasks(m.wasm,true);
      det=await ObjectDetector.createFromOptions(f,{baseOptions:{modelAssetPath:m.model,delegate:'CPU'},runningMode:'IMAGE',scoreThreshold:.34,maxResults:8,categoryAllowlist:['person']});
      det.detect(new ImageData(64,64));postMessage({ready:1})}catch(e){postMessage({err:String(e&&e.message||e)})}return}
  const b=m.bmp;let o=[];const t=performance.now();
  try{for(const d of det.detect(b).detections){let {originX:X,originY:Y,width:w,height:h}=d.boundingBox;
      const X2=Math.min(b.width,X+w),Y2=Math.min(b.height,Y+h);X=Math.max(0,X);Y=Math.max(0,Y);w=X2-X;h=Y2-Y;if(w<8||h<14)continue;
      const cut=Y2>b.height-3,half=cut&&h/w<2.1;                       // badan kepotong bawah layar = orangnya deket
      const top=half?Math.min(.55*h,.62*w):.2*h,th=half?Math.min(h-top,.8*w):.27*h;
      const s={t:patch(b,X+w*.3,Y+top,w*.4,th),l:half?null:patch(b,X+w*.3,Y+h*.56,w*.4,h*.24)};
      o.push({x:X/b.width,y:Y/b.height,w:w/b.width,h:h/b.height,s:d.categories[0].score,head:half?Math.min(.5,.55*w/h):.17,sig:s})}}catch(e){o=[];console.warn(e)}
  b.close();postMessage({o,id:m.id,ms:performance.now()-t})};
