// Shader layar enteng: satu kali gambar layar penuh (bloom dari mipmap, silau matahari, warna film, tajamin, vignette)
import * as THREE from 'three';
// NaN dan titik super terang dibuang dulu sebelum diblur, dan terang layar gak boleh loncat mendadak, biar gak ada kilatan.
export class Fx{
  constructor(R,msaa){this.R=R;this.on=true;const H=THREE.HalfFloatType,L=THREE.LinearFilter;this.rt=new THREE.WebGLRenderTarget(4,4,{type:H,samples:msaa,minFilter:L,magFilter:L});
    this.kc=new THREE.WebGLRenderTarget(256,144,{type:H,depthBuffer:false,generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter,magFilter:L});this.hal=new THREE.WebGLRenderTarget(1,1,{type:H,depthBuffer:false,minFilter:THREE.NearestFilter,magFilter:THREE.NearestFilter});
    const V='varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',B='vec3 A(vec3 c){return (c.x>=0.&&c.y>=0.&&c.z>=0.&&c.x<9e4&&c.y<9e4&&c.z<9e4)?c:vec3(0.);}\n';
    this.a=new THREE.ShaderMaterial({uniforms:{t:{value:this.rt.texture},px:{value:new THREE.Vector2()}},depthTest:false,depthWrite:false,vertexShader:V,fragmentShader:B+`varying vec2 v;uniform sampler2D t;uniform vec2 px;vec3 S(vec2 o){return min(A(texture2D(t,v+o*px).rgb),vec3(3.));}void main(){gl_FragColor=vec4((S(vec2(-1.5,-1.5))+S(vec2(1.5,-1.5))+S(vec2(-1.5,1.5))+S(vec2(1.5,1.5)))*.25,1.);}`});
    this.b=new THREE.ShaderMaterial({uniforms:{k:{value:this.kc.texture},sun:{value:new THREE.Vector3()},a:{value:1}},transparent:true,depthTest:false,depthWrite:false,vertexShader:V,fragmentShader:B+`uniform sampler2D k;uniform vec3 sun;uniform float a;void main(){float l=dot(A(textureLod(k,vec2(.5),8.).rgb),vec3(.33));float s=sun.z>0.?smoothstep(.55,1.,dot(A(textureLod(k,clamp(sun.xy,.04,.96),3.).rgb),vec3(.33)))*sun.z:0.;gl_FragColor=vec4(l,s,0.,a);}`});
    this.u={t:{value:this.rt.texture},k:{value:this.kc.texture},h:{value:this.hal.texture},px:{value:new THREE.Vector2()},sun:{value:new THREE.Vector3()},sc:{value:new THREE.Color(1,.8,.5)},bl:{value:.3},lj:{value:0}};
    this.m=new THREE.ShaderMaterial({uniforms:this.u,depthTest:false,depthWrite:false,vertexShader:V,fragmentShader:B+`
varying vec2 v;uniform sampler2D t,k,h;uniform vec2 px;uniform vec3 sun,sc;uniform float bl,lj;
vec3 S(vec2 p){return min(A(texture2D(t,p).rgb),vec3(8.));}
void main(){
  vec3 c=S(v),r=(S(v+vec2(px.x,0.))+S(v-vec2(px.x,0.))+S(v+vec2(0.,px.y))+S(v-vec2(0.,px.y)))*.25;
  c=max(c+(c-r)*.35,c*.6);vec2 d=v-.5;
  if(lj>.01){vec3 a=vec3(0.);for(int i=1;i<5;i++)a+=S(v-d*lj*.02*float(i));c=mix(c,a*.25,smoothstep(.12,.5,dot(d,d)*2.)*.8);}
  vec3 b=textureLod(k,v,1.6).rgb*.5+textureLod(k,v,3.2).rgb*.5;float lb=dot(b,vec3(.3,.6,.1));c+=b*smoothstep(.55,1.6,lb)*bl;
  vec2 hl=texture2D(h,vec2(.5)).rg;
  if(sun.z>0.){vec2 q=(v-sun.xy)*vec2(px.y/px.x,1.);float z=length(q);c+=sc*hl.g*(.3*exp(-z*3.6)+.3*exp(-z*14.));}
  float now=dot(textureLod(k,vec2(.5),8.).rgb,vec3(.33));c*=clamp((hl.r*1.25+.02)/max(now,.001),.2,1.);
  float l=dot(c,vec3(.2126,.7152,.0722));c=mix(vec3(l),c,1.15);c=mix(c*vec3(.95,1.,1.05),c*vec3(1.035,1.,.965),smoothstep(.04,.75,l));
  c*=1.-dot(d,d)*.42;gl_FragColor=vec4(max(c,0.),1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`});this.s=new THREE.Scene();const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3));g.setAttribute('uv',new THREE.Float32BufferAttribute([0,0,2,0,0,2],2));this.q=new THREE.Mesh(g,this.m);this.q.frustumCulled=false;this.s.add(this.q);this.c=new THREE.Camera();this.baru=1;this.lt=performance.now()}
  size(w,h){this.rt.setSize(Math.max(4,w|0),Math.max(4,h|0));this.u.px.value.set(1/w,1/h);this.a.uniforms.px.value.set(1/256/1.5*.5,1/144/1.5*.5)}
  lewat(m,rt){this.q.material=m;this.R.setRenderTarget(rt);this.R.render(this.s,this.c)}
  render(scene,cam,sunDir,k){const p=this.u.sun.value,R=this.R;if(this.ls!==scene){this.ls=scene;this.baru=1}if(sunDir&&k>0){p.copy(sunDir).multiplyScalar(500).add(cam.position).project(cam);const f=cam.getWorldDirection(V1).dot(sunDir);p.set(p.x*.5+.5,p.y*.5+.5,f>0?k*THREE.MathUtils.smoothstep(f,.35,.8):0)}else p.z=0;
    const n=performance.now(),dt=Math.min(.1,(n-this.lt)/1000);this.lt=n;this.b.uniforms.sun.value.copy(p);this.b.uniforms.a.value=this.baru?1:1-Math.exp(-dt*2.2);
    R.setRenderTarget(this.rt);R.render(scene,cam);const ac=R.autoClear;R.autoClear=false;this.lewat(this.a,this.kc);this.lewat(this.b,this.hal);R.autoClear=ac;this.baru=0;this.lewat(this.m,null)}
}
const V1=new THREE.Vector3();
// Bayangan bulat di bawah benda (buat mode enteng yang gak punya shadow map)
export class Bayang{
  constructor(scene,n,ground){const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d'),g=x.createRadialGradient(32,32,2,32,32,32);g.addColorStop(0,'rgba(0,0,0,.62)');g.addColorStop(.55,'rgba(0,0,0,.4)');g.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=g;x.fillRect(0,0,64,64);const p=new THREE.PlaneGeometry(1,1);p.rotateX(-Math.PI/2);
    this.m=new THREE.InstancedMesh(p,new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(c),transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-6,polygonOffsetUnits:-6}),n);this.m.frustumCulled=false;this.m.renderOrder=1;this.n=n;this.i=0;this.g=ground;this.o=new THREE.Object3D();scene.add(this.m)}
  mulai(){this.i=0}
  taruh(x,y,z,ry,w,l,pitch=0){if(this.i>=this.n)return;const h=this.g(x,z,y+.5),t=Math.max(0,1-(y-h)/7);if(t<=0)return;const o=this.o;o.position.set(x,h+.045,z);o.rotation.set(pitch,ry,0,'YXZ');o.scale.set(w*(1.3-.3*t)*t**.3,1,l*(1.3-.3*t)*t**.3);o.updateMatrix();this.m.setMatrixAt(this.i++,o.matrix)}
  selesai(){this.m.count=this.i;this.m.instanceMatrix.needsUpdate=true}
}
