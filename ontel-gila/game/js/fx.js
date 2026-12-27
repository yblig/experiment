// Shader layar enteng: satu kali gambar layar penuh (bloom dari mipmap, silau matahari, warna film, tajamin, vignette)
import * as THREE from 'three';
export class Fx{
  constructor(R,msaa){this.R=R;this.on=true;this.rt=new THREE.WebGLRenderTarget(4,4,{type:THREE.HalfFloatType,samples:msaa,generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter,magFilter:THREE.LinearFilter});
    this.u={t:{value:this.rt.texture},px:{value:new THREE.Vector2()},sun:{value:new THREE.Vector3()},sc:{value:new THREE.Color(1,.8,.5)},bl:{value:.3},nt:{value:0},lj:{value:0}};
    this.m=new THREE.ShaderMaterial({uniforms:this.u,depthTest:false,depthWrite:false,vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:`
varying vec2 v;uniform sampler2D t;uniform vec2 px;uniform vec3 sun,sc;uniform float bl,nt,lj;
vec3 S(vec2 p,float l){return min(textureLod(t,p,l).rgb,vec3(12.));}
void main(){
  vec3 c=S(v,0.);
  vec3 r=(S(v+vec2(px.x,0.),0.)+S(v-vec2(px.x,0.),0.)+S(v+vec2(0.,px.y),0.)+S(v-vec2(0.,px.y),0.))*.25;
  c=max(c+(c-r)*.38,c*.6);
  vec2 d=v-.5;
  if(lj>.01){vec3 a=vec3(0.);for(int i=1;i<5;i++)a+=S(v-d*lj*.022*float(i),1.);c=mix(c,a*.25,smoothstep(.12,.5,dot(d,d)*2.)*.85);}
  vec2 o=px*14.;vec3 b=S(v+o,3.2)+S(v-o,3.2)+S(v+vec2(o.x,-o.y),3.2)+S(v+vec2(-o.x,o.y),3.2);
  o*=3.2;b+=(S(v+o,5.)+S(v-o,5.)+S(v+vec2(o.x,-o.y),5.)+S(v+vec2(-o.x,o.y),5.))*.8;b/=7.2;
  float lb=dot(b,vec3(.3,.6,.1));c+=b*smoothstep(.55,1.6,lb)*bl;
  if(sun.z>0.){float vis=smoothstep(.55,1.,dot(S(clamp(sun.xy,.02,.98),4.),vec3(.33)));vec2 q=(v-sun.xy)*vec2(px.y/px.x,1.);float k=length(q);c+=sc*vis*sun.z*(.42*exp(-k*3.6)+.35*exp(-k*14.));}
  float l=dot(c,vec3(.2126,.7152,.0722));c=mix(vec3(l),c,1.16);
  c=mix(c*vec3(.95,1.,1.05),c*vec3(1.035,1.,.965),smoothstep(.04,.75,l));
  c*=1.-dot(d,d)*.42;
  gl_FragColor=vec4(max(c,0.),1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`});this.s=new THREE.Scene();const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3));g.setAttribute('uv',new THREE.Float32BufferAttribute([0,0,2,0,0,2],2));const q=new THREE.Mesh(g,this.m);q.frustumCulled=false;this.s.add(q);this.c=new THREE.Camera()}
  size(w,h){this.rt.setSize(Math.max(4,w|0),Math.max(4,h|0));this.u.px.value.set(1/w,1/h)}
  render(scene,cam,sunDir,k){const p=this.u.sun.value;if(sunDir&&k>0){p.copy(sunDir).multiplyScalar(500).add(cam.position).project(cam);const f=cam.getWorldDirection(V1).dot(sunDir);p.set(p.x*.5+.5,p.y*.5+.5,f>0?k*THREE.MathUtils.smoothstep(f,.35,.8):0)}else p.z=0;
    this.R.setRenderTarget(this.rt);this.R.render(scene,cam);this.R.setRenderTarget(null);this.R.render(this.s,this.c)}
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
