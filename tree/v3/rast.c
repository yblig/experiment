// rast.c - small software renderer: z-buffer G-buffer, shadow map, cel + environment shading, ink lines
#include <math.h>
#include <stdlib.h>
#include <string.h>
#include <stdint.h>
typedef struct {int w,h; float *z; uint32_t *n; uint16_t *mat,*grp; float *a;} GB;   // z = 1/w (0 = empty); a = u,v,s
static inline uint32_t packn(float x,float y,float z){return ((uint32_t)((x*.5f+.5f)*1023.f+.5f)<<20)|((uint32_t)((y*.5f+.5f)*1023.f+.5f)<<10)|(uint32_t)((z*.5f+.5f)*1023.f+.5f);}
static inline void unpackn(uint32_t p,float*n){n[0]=((p>>20)&1023)/511.5f-1;n[1]=((p>>10)&1023)/511.5f-1;n[2]=(p&1023)/511.5f-1;}
typedef struct{float x,y,w,n[3],a[3];} V;   // camera space x,y, depth w
static int CUTS=0; void setcut(int c){CUTS=c;}
static void tri(GB*g,const V*v,float fx,float fy,float cx,float cy,uint16_t mat,uint16_t grp,int cull){
  float X[3],Y[3],I[3];for(int i=0;i<3;i++){I[i]=1.f/v[i].w;X[i]=cx+fx*v[i].x*I[i];Y[i]=cy-fy*v[i].y*I[i];}
  float ar=(X[1]-X[0])*(Y[2]-Y[0])-(X[2]-X[0])*(Y[1]-Y[0]); if(ar==0||ar!=ar)return; int back=ar>0; if(cull==1&&back)return; if(cull==2)back=0;
  float mnx=fminf(X[0],fminf(X[1],X[2])),mxx=fmaxf(X[0],fmaxf(X[1],X[2])),mny=fminf(Y[0],fminf(Y[1],Y[2])),mxy=fmaxf(Y[0],fmaxf(Y[1],Y[2]));
  if(mxx<0||mxy<0||mnx>=g->w||mny>=g->h)return;
  int x0=mnx<0?0:(int)mnx,x1=mxx>=g->w-1?g->w-1:(int)mxx+1,y0=mny<0?0:(int)mny,y1=mxy>=g->h-1?g->h-1:(int)mxy+1;if(x1>g->w-1)x1=g->w-1;if(y1>g->h-1)y1=g->h-1;
  float ia=1.f/ar; float d1x=(Y[2]-Y[0])*ia,d1y=-(X[2]-X[0])*ia,d2x=-(Y[1]-Y[0])*ia,d2y=(X[1]-X[0])*ia;
  for(int y=y0;y<=y1;y++){float py=y+.5f; float b1r=((x0+.5f)-X[0])*d1x+(py-Y[0])*d1y,b2r=((x0+.5f)-X[0])*d2x+(py-Y[0])*d2y;
    // solve the span instead of walking the box
    float lo=0,hi=x1-x0; 
    #define CUT(c,s) {if(fabsf(s)<1e-20f){if((c)<-1e-6f)continue;}else{float t=-(c)/(s); if((s)>0){if(t>lo)lo=t;}else{if(t<hi)hi=t;}}}
    CUT(b1r,d1x) CUT(b2r,d2x) {float c0=1-b1r-b2r,s0=-d1x-d2x; CUT(c0,s0)}
    int a0=(int)ceilf(lo-1e-4f),a1=(int)floorf(hi+1e-4f);if(a0<0)a0=0;if(a1>x1-x0)a1=x1-x0;
    size_t o=(size_t)y*g->w+x0;
    for(int k=a0;k<=a1;k++){float b1=b1r+k*d1x,b2=b2r+k*d2x,b0=1-b1-b2; float iz=b0*I[0]+b1*I[1]+b2*I[2]; size_t p=o+k; if(iz>g->z[p]){ if(CUTS){float w=1.f/iz;if((b0*I[0]*v[0].a[2]+b1*I[1]*v[1].a[2]+b2*I[2]*v[2].a[2])*w>0)continue;} g->z[p]=iz; g->mat[p]=mat; g->grp[p]=grp; if(g->n){
        float w=1.f/iz,q0=b0*I[0]*w,q1=b1*I[1]*w,q2=b2*I[2]*w; float n[3];for(int c=0;c<3;c++)n[c]=q0*v[0].n[c]+q1*v[1].n[c]+q2*v[2].n[c];
        float l=1.f/sqrtf(n[0]*n[0]+n[1]*n[1]+n[2]*n[2]+1e-12f); if(back)l=-l; g->n[p]=packn(n[0]*l,n[1]*l,n[2]*l);
        for(int c=0;c<3;c++)g->a[p*3+c]=q0*v[0].a[c]+q1*v[1].a[c]+q2*v[2].a[c];}}}
  }}
// cam: R rows right,up,forward (9), pos(3), fx,fy,cx,cy, near
void draw(int w,int h,float*z,uint32_t*nb,uint16_t*mb,uint16_t*gb,float*ab,const float*cam,int nv,const float*P,const float*N,const float*A,int nt,const int*T,const uint16_t*M,const uint16_t*G,int cull){
  GB g={w,h,z,nb,mb,gb,ab}; float nr=cam[16]; float*C=malloc(sizeof(float)*3*nv);
  for(int i=0;i<nv;i++){float d[3]={P[i*3]-cam[9],P[i*3+1]-cam[10],P[i*3+2]-cam[11]};for(int r=0;r<3;r++)C[i*3+r]=cam[r*3]*d[0]+cam[r*3+1]*d[1]+cam[r*3+2]*d[2];}
  for(int t=0;t<nt;t++){V v[4];int in=0;for(int i=0;i<3;i++){int k=T[t*3+i];v[i].x=C[k*3];v[i].y=C[k*3+1];v[i].w=C[k*3+2];if(N)memcpy(v[i].n,N+k*3,12);if(A)memcpy(v[i].a,A+k*3,12);if(v[i].w>nr)in++;}
    if(!in)continue; if(in==3){tri(&g,v,cam[12],cam[13],cam[14],cam[15],M[t],G[t],cull);continue;}
    V o[4];int m=0;for(int i=0;i<3;i++){V*a=&v[i],*b=&v[(i+1)%3];int ia=a->w>nr,ib=b->w>nr;if(ia)o[m++]=*a;if(ia!=ib){float u=(nr-a->w)/(b->w-a->w);V q;float*pa=(float*)a,*pb=(float*)b,*pq=(float*)&q;for(int c=0;c<9;c++)pq[c]=pa[c]+(pb[c]-pa[c])*u;q.w=nr*1.0001f;o[m++]=q;}}
    tri(&g,o,cam[12],cam[13],cam[14],cam[15],M[t],G[t],cull);if(m==4){V q[3]={o[0],o[2],o[3]};tri(&g,q,cam[12],cam[13],cam[14],cam[15],M[t],G[t],cull);}}
  free(C);}
// orthographic depth for the shadow map: S = 3x3 rows (right, up, dir) + centre + scale; stores smallest distance
void shadow(int n,float*z,const float*S,int nv,const float*P,int nt,const int*T){
  float*C=malloc(12*nv);for(int i=0;i<nv;i++){float d[3]={P[i*3]-S[9],P[i*3+1]-S[10],P[i*3+2]-S[11]};C[i*3]=(S[0]*d[0]+S[1]*d[1]+S[2]*d[2])*S[12]+n*.5f;C[i*3+1]=(S[3]*d[0]+S[4]*d[1]+S[5]*d[2])*S[12]+n*.5f;C[i*3+2]=S[6]*d[0]+S[7]*d[1]+S[8]*d[2];}
  for(int t=0;t<nt;t++){const float*a=C+T[t*3]*3,*b=C+T[t*3+1]*3,*c=C+T[t*3+2]*3;float ar=(b[0]-a[0])*(c[1]-a[1])-(c[0]-a[0])*(b[1]-a[1]);if(fabsf(ar)<1e-9f)continue;float ia=1/ar;
    int x0=fmaxf(0,floorf(fminf(a[0],fminf(b[0],c[0])))),x1=fminf(n-1,ceilf(fmaxf(a[0],fmaxf(b[0],c[0])))),y0=fmaxf(0,floorf(fminf(a[1],fminf(b[1],c[1])))),y1=fminf(n-1,ceilf(fmaxf(a[1],fmaxf(b[1],c[1]))));
    for(int y=y0;y<=y1;y++)for(int x=x0;x<=x1;x++){float px=x+.5f-a[0],py=y+.5f-a[1];float u=(px*(c[1]-a[1])-py*(c[0]-a[0]))*ia,v=(py*(b[0]-a[0])-px*(b[1]-a[1]))*ia;if(u<-.001f||v<-.001f||u+v>1.001f)continue;float d=a[2]+u*(b[2]-a[2])+v*(c[2]-a[2]);if(d<z[y*n+x])z[y*n+x]=d;}}
  free(C);}
static inline float cl(float x){return x<0?0:x>1?1:x;}
static inline float ss(float a,float b,float x){x=cl((x-a)/(b-a));return x*x*(3-2*x);}
static inline float hsh(int x,int y,int z){uint32_t h=x*374761393u+y*668265263u+z*2147483647u;h=(h^(h>>13))*1274126177u;return ((h^(h>>16))&0xffff)/65535.f;}
static float vn(float x,float y,float z){int i=floorf(x),j=floorf(y),k=floorf(z);float a=x-i,b=y-j,c=z-k;a=a*a*(3-2*a);b=b*b*(3-2*b);c=c*c*(3-2*c);float r=0;for(int q=0;q<8;q++)r+=hsh(i+(q&1),j+((q>>1)&1),k+(q>>2))*((q&1)?a:1-a)*((q&2)?b:1-b)*((q&4)?c:1-c);return r;}
/* materials: 16 floats each: 0 type (0 cel,1 env,2 emissive,3 face), 1-3 lit, 4-6 shade, 7-9 deep, 10 alt material (scalar>0) or -1, 11 noise amount, 12 noise scale, 13 spec, 14 line strength, 15 reflect
   light: 0-2 dir to light, 3-5 key tint, 6-8 shade tint, 9-11 ambient (env), 12 fog density, 13-15 fog colour, 16 rim strength, 17-19 rim colour, 20 threshold, 21 shadow strength env, 22 npoint, then per point: xyz, rgb, radius, toon weight (8) */
void shade(int w,int h,const float*z,const uint32_t*nb,const uint16_t*mb,const uint16_t*gb,const float*ab,const float*cam,const float*mats,const float*L,int sn,const float*sz,const float*S,
           const uint8_t*tex,int tw,int th,const uint8_t*refl,int rw,int rh,const uint8_t*sky,float lineR,float*lineO,uint8_t*out,float*zout,uint8_t*cmask){
  const int ss2=2;int W=w/ss2,H=h/ss2;float iw=1.f/cam[12],ih=1.f/cam[13];int np=(int)L[22];int R=(int)(lineR+.5f);if(R<1)R=1;
  float*acc=malloc(sizeof(float)*3*w*ss2);
  for(int Y=0;Y<H;Y++){for(int sy=0;sy<ss2;sy++){int y=Y*ss2+sy;for(int x=0;x<w;x++){size_t p=(size_t)y*w+x;float*o=acc+((size_t)sy*w+x)*3;float iz=z[p];
    if(iz<=0){const uint8_t*k=sky+((size_t)Y*W+x/ss2)*3;o[0]=k[0]/255.f;o[1]=k[1]/255.f;o[2]=k[2]/255.f;
    } else {
      float d=1.f/iz,vx=(x+.5f-cam[14])*iw,vy=-(y+.5f-cam[15])*ih;float V3[3],P[3];for(int c=0;c<3;c++){V3[c]=cam[c]*vx+cam[3+c]*vy+cam[6+c];P[c]=cam[9+c]+V3[c]*d;}
      float vl=1.f/sqrtf(V3[0]*V3[0]+V3[1]*V3[1]+V3[2]*V3[2]);for(int c=0;c<3;c++)V3[c]*=-vl; float n[3];unpackn(nb[p],n);
      const float*m=mats+mb[p]*16;const float*a=ab+p*3;int type=(int)m[0]; if(m[10]>=0&&a[2]>0&&type!=1){m=mats+(int)m[10]*16;type=(int)m[0];}
      float ndl=n[0]*L[0]+n[1]*L[1]+n[2]*L[2]; float sh=1;
      if(sz&&type!=2&&!(type==3&&a[1]>-1)){float q[3]={P[0]+n[0]*.012f-S[9],P[1]+n[1]*.012f-S[10],P[2]+n[2]*.012f-S[11]};float sx=(S[0]*q[0]+S[1]*q[1]+S[2]*q[2])*S[12]+sn*.5f,syy=(S[3]*q[0]+S[4]*q[1]+S[5]*q[2])*S[12]+sn*.5f,sd=S[6]*q[0]+S[7]*q[1]+S[8]*q[2];
        if(sx>1&&syy>1&&sx<sn-2&&syy<sn-2){float fx=sx-.5f,fy=syy-.5f;int ix=fx,iy=fy;fx-=ix;fy-=iy;float b=S[13];float s00=sd-b<sz[iy*sn+ix],s10=sd-b<sz[iy*sn+ix+1],s01=sd-b<sz[(iy+1)*sn+ix],s11=sd-b<sz[(iy+1)*sn+ix+1];sh=(s00*(1-fx)+s10*fx)*(1-fy)+(s01*(1-fx)+s11*fx)*fy;}}
      float C[3];
      if(type==2){for(int c=0;c<3;c++)C[c]=m[1+c];}
      else if(type==1){ // painted environment
        float ns=1;if(m[11]>0){float s=m[12];ns=1+m[11]*(vn(P[0]*s,P[1]*s,P[2]*s)*.6f+vn(P[0]*s*3.1f,P[1]*s*3.1f,P[2]*s*3.1f)*.4f-.5f)*2;}
        float k=cl(ndl)*(1-L[21]+L[21]*sh),hem=.62f+.38f*n[1];float e[3]={L[9]*hem+L[3]*k*L[21],L[10]*hem+L[4]*k*L[21],L[11]*hem+L[5]*k*L[21]};
        for(int i=0;i<np;i++){const float*q=L+23+i*8;float dx=q[0]-P[0],dy=q[1]-P[1],dz=q[2]-P[2],r2=dx*dx+dy*dy+dz*dz,r=sqrtf(r2)+1e-4f;float at=cl(1-r/q[6]);if(at<=0)continue;at*=at;float nl=(n[0]*dx+n[1]*dy+n[2]*dz)/r;nl=cl(nl*.75f+.25f);for(int c=0;c<3;c++)e[c]+=q[3+c]*at*nl;
          if(m[13]>0&&m[10]!=-3){float hx=dx/r+V3[0],hy=dy/r+V3[1],hz=dz/r+V3[2],hl=1.f/sqrtf(hx*hx+hy*hy+hz*hz+1e-9f);float s=cl((n[0]*hx+n[1]*hy+n[2]*hz)*hl);s*=s;s*=s;s*=s;s*=s;s*=s;for(int c=0;c<3;c++)e[c]+=q[3+c]*at*s*m[13]*1.4f/fmaxf(.15f,m[1+c]);}}
        for(int c=0;c<3;c++)C[c]=m[1+c]*ns*e[c];
        if(m[10]==-3&&fabsf(n[1])<.5f){ // building windows, world grid: m[12] cell size, m[13] share of lit rooms
          float cs=m[12],uu=(fabsf(n[0])>.7f?P[2]:P[0])/cs,vv=P[1]/(cs*1.25f);int iu=floorf(uu),iv=floorf(vv);float fu=uu-iu,fv=vv-iv;float px=d*iw*2.2f/cs;float in_=ss(.14f-px,.14f+px,fu)*ss(.86f+px,.86f-px,fu)*ss(.22f-px,.22f+px,fv)*ss(.80f+px,.80f-px,fv);
          int sd=(int)floorf((fabsf(n[0])>.7f?P[0]:P[2])*.05f);float r=hsh(iu,iv,sd),r2=hsh(iu+7,iv+3,sd);float g=.5f+.5f*(1-cl(fabsf(n[0]*V3[0]+n[2]*V3[2])));float w3[3];
          if(r<m[13]){w3[0]=1.f*(.6f+.4f*r2);w3[1]=.80f*(.6f+.4f*r2);w3[2]=.50f*(.6f+.4f*r2);}else for(int c=0;c<3;c++)w3[c]=m[4+c]*(.7f+.7f*r2)*g*1.4f; for(int c=0;c<3;c++)C[c]=C[c]*(1-in_)+w3[c]*in_;}
        if(m[15]>0&&refl){int rx=(int)((x+.5f)/w*rw+(vn(P[0]*9,P[2]*9,1)-.5f)*rw*.012f),ry=(int)((y+.5f)/h*rh+(vn(P[0]*7,P[2]*7,5)-.5f)*rh*.03f);rx=rx<0?0:rx>=rw?rw-1:rx;ry=ry<0?0:ry>=rh?rh-1:ry;const uint8_t*k=refl+((size_t)ry*rw+rx)*3;float fr=1-cl(n[0]*V3[0]+n[1]*V3[1]+n[2]*V3[2]);float pud=m[11]>0?ss(.40f,.62f,vn(P[0]*.9f,P[2]*.9f,9)):1;float kk=m[15]*(.35f+.65f*fr*fr)*(.35f+.65f*pud);for(int c=0;c<3;c++)C[c]=C[c]*(1-kk*.55f)+k[c]/255.f*kk;}
      } else { // cel
        float ao=0; float t=ndl; float lit=ss(L[20]-.02f,L[20]+.02f,t)*(sh>.5f?1:0); if(sh<1&&sh>0){lit=ss(L[20]-.02f,L[20]+.02f,t)*ss(.35f,.65f,sh);}
        float deep=ss(-.52f,-.60f,t);
        float col[3],al=0,td[3]={0,0,0}; const float*b=m+1,*s1=m+4,*s2=m+7;
        for(int c=0;c<3;c++){float s_=s1[c]*(1-deep)+s2[c]*deep;col[c]=(b[c]*L[3+c])*lit+(s_*L[6+c])*(1-lit);}
        if(type==3&&tex){float u=a[0]*tw-.5f,v=a[1]*th-.5f;if(u>=0&&v>=0&&u<tw-1&&v<th-1){int iu=u,iv=v;float fu=u-iu,fv=v-iv;const uint8_t*q=tex+((size_t)iv*tw+iu)*4;for(int c=0;c<4;c++){float t0=q[c]*(1-fu)+q[c+4]*fu,t1=q[c+tw*4]*(1-fu)+q[c+tw*4+4]*fu;float r=(t0*(1-fv)+t1*fv)/255.f;if(c<3)td[c]=r;else al=r;}  // premultiplied
          for(int c=0;c<3;c++){float tl=L[3+c]*lit+(L[6+c]*.86f)*(1-lit);col[c]=col[c]*(1-al)+td[c]*tl;}}}
        for(int i=0;i<np;i++){const float*q=L+23+i*8;if(q[7]<=0)continue;float dx=q[0]-P[0],dy=q[1]-P[1],dz=q[2]-P[2],r=sqrtf(dx*dx+dy*dy+dz*dz)+1e-4f;float at=cl(1-r/q[6]);if(at<=0)continue;float nl=(n[0]*dx+n[1]*dy+n[2]*dz)/r;float k=ss(.28f,.34f,nl)*at*q[7];for(int c=0;c<3;c++)col[c]+=q[3+c]*k*(.35f+.65f*b[c]);}
        if(m[13]>0){float hx=L[0]+V3[0],hy=L[1]+V3[1],hz=L[2]+V3[2],hl=1.f/sqrtf(hx*hx+hy*hy+hz*hz+1e-9f);float s=(n[0]*hx+n[1]*hy+n[2]*hz)*hl;float k=ss(.955f,.965f,s)*m[13]*lit;for(int c=0;c<3;c++)col[c]=col[c]*(1-k)+k*L[3+c];}
        // screen-space rim on the side turned to the rim light (up and to both sides)
        if(L[16]>0){float nx=n[0]*cam[0]+n[1]*cam[1]+n[2]*cam[2],ny=n[0]*cam[3]+n[1]*cam[4]+n[2]*cam[5];float ln=sqrtf(nx*nx+ny*ny)+1e-5f;nx/=ln;ny/=ln;float side=L[0]*cam[0]+L[1]*cam[1]+L[2]*cam[2];float wq=lineR*2.6f+1.f;int xx=x+(int)(nx*wq),yy=y-(int)(ny*wq);if(xx>=0&&yy>=0&&xx<w&&yy<h){float zz=z[(size_t)yy*w+xx];float dd=zz>0?1.f/zz-d:9;float k=ss(.12f,.3f,dd)*ss(-.35f,.15f,ny*.6f-nx*(side>0?1:-1)*.8f)*L[16];if(ln<.35f)k*=ln/.35f;for(int c=0;c<3;c++)col[c]=col[c]*(1-k)+k*L[17+c]*(.35f+.65f*b[c]);}}
        for(int c=0;c<3;c++)C[c]=col[c];}
      // ink lines
      float ls=m[14]; if(ls>0){float e=0;static const int DX[4]={1,-1,0,0},DY[4]={0,0,1,-1};float gz=0;
        int isc=type!=1; for(int r=1;r<=R;r++)for(int i=0;i<4;i++){int xx=x+DX[i]*r,yy=y+DY[i]*r;if(xx<0||yy<0||xx>=w||yy>=h)continue;size_t q=(size_t)yy*w+xx;float zq=z[q],dq=zq>0?1.f/zq:1e6f;
          if(isc){ if(gb[q]!=gb[p]&&dq>=d-.002f)e=1; else if(dq-d>.055f+.02f*d)e=1; else if(r==1&&gb[q]==gb[p]&&mb[q]==mb[p]&&m[10]>=0&&((ab[q*3+2]>0)!=(a[2]>0)))e=fmaxf(e,.9f);
            else if(r==1&&gb[q]==gb[p]&&type!=3){float nq[3];unpackn(nb[q],nq);float dt=n[0]*nq[0]+n[1]*nq[1]+n[2]*nq[2];if(dt<.90f){float px=nq[0]-n[0],pyy=nq[1]-n[1],pz=nq[2]-n[2];float side=(px*(DX[i]*cam[0]-DY[i]*cam[3])+pyy*(DX[i]*cam[1]-DY[i]*cam[4])+pz*(DX[i]*cam[2]-DY[i]*cam[5]));if(side<0)e=fmaxf(e,ss(.93f,.80f,dt)*.85f);}}}
          else if(r<=1){if(gb[q]!=gb[p]&&dq>=d-.01f)e=fmaxf(e,.55f);else if(dq-d>.15f+.05f*d&&zq>0)e=fmaxf(e,.55f);}}
        e*=ls;if(!isc)e*=cl(1.2f-d*.04f);for(int c=0;c<3;c++)C[c]=C[c]*(1-e)+lineO[c]*e*(isc?1:.6f);}
      float f=1-expf(-L[12]*d);if(type==2)f*=.5f;for(int c=0;c<3;c++)o[c]=C[c]*(1-f)+L[13+c]*f;
    }}}
    for(int X=0;X<W;X++){float r=0,g=0,b=0,zz=0;int cm=0;for(int sy=0;sy<2;sy++)for(int sx=0;sx<2;sx++){float*o=acc+((size_t)sy*w+X*2+sx)*3;r+=cl(o[0]);g+=cl(o[1]);b+=cl(o[2]);size_t p=(size_t)(Y*2+sy)*w+X*2+sx;if(z[p]>zz)zz=z[p];if(z[p]>0&&mats[mb[p]*16]!=1.f&&mats[mb[p]*16]!=2.f)cm++;}
      uint8_t*q=out+((size_t)Y*W+X)*3;q[0]=r*63.75f+.5f;q[1]=g*63.75f+.5f;q[2]=b*63.75f+.5f;zout[(size_t)Y*W+X]=zz>0?1.f/zz:1e4f;cmask[(size_t)Y*W+X]=cm*63;}}
  free(acc);}
// verlet cloth: x,p (n*3), links (m*2), rest, inv mass; capsules (k*7: a,b,r)
void cloth(int n,float*x,float*p,const float*im,int m,const int*lk,const float*rest,int nc,const float*cap,float dt,float gx,float gy,float gz,float damp,int it,float floorY){
  for(int i=0;i<n;i++)if(im[i]>0){float a[3]={gx,gy,gz};for(int c=0;c<3;c++){float v=(x[i*3+c]-p[i*3+c])*damp;p[i*3+c]=x[i*3+c];x[i*3+c]+=v+a[c]*dt*dt;}}else for(int c=0;c<3;c++)p[i*3+c]=x[i*3+c];
  for(int t=0;t<it;t++){for(int e=0;e<m;e++){int a=lk[e*2],b=lk[e*2+1];float w=im[a]+im[b];if(w<=0)continue;float d[3],l=0;for(int c=0;c<3;c++){d[c]=x[b*3+c]-x[a*3+c];l+=d[c]*d[c];}l=sqrtf(l)+1e-9f;float k=(l-rest[e])/l/w;for(int c=0;c<3;c++){x[a*3+c]+=d[c]*k*im[a];x[b*3+c]-=d[c]*k*im[b];}}
    for(int i=0;i<n;i++)if(im[i]>0){for(int k=0;k<nc;k++){const float*q=cap+k*7;float ab[3],ap[3],ll=0,dt2=0;for(int c=0;c<3;c++){ab[c]=q[3+c]-q[c];ap[c]=x[i*3+c]-q[c];ll+=ab[c]*ab[c];dt2+=ab[c]*ap[c];}float u=cl(dt2/(ll+1e-9f)),r=0,v[3];for(int c=0;c<3;c++){v[c]=ap[c]-ab[c]*u;r+=v[c]*v[c];}r=sqrtf(r)+1e-9f;if(r<q[6])for(int c=0;c<3;c++)x[i*3+c]+=v[c]/r*(q[6]-r);}if(x[i*3+1]<floorY)x[i*3+1]=floorY;}}}
