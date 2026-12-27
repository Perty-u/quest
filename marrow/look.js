// How everything is lit: one flashlight that throws real shadows, up to four small flames, moonlight, fog.
// All surfaces are painted here at load, no image files.
import * as T from 'three';
export const N0=512;
const cl=(x,a=0,b=1)=>x<a?a:x>b?b:x,ss=(a,b,x)=>{x=cl((x-a)/(b-a));return x*x*(3-2*x)},mx=(a,b,t)=>a+(b-a)*t,{sin,cos,abs,floor,sqrt,PI,hypot}=Math;
export const LAY={paper:0,boards:1,panel:2,stone:3,flags:4,ground:5,plaster:6,cloth:7,rust:8,skulls:9,tile:10,bark:11,skin:12,wood:13,sheet:14,rug:15};
const h2=(x,y,s=0)=>{let h=(x*374761393+y*668265263+s*2147483)|0;h=Math.imul(h^(h>>>13),1274126177);return((h^(h>>>16))>>>0)/4294967295};
/* tileable noise, made once and reused at whole-number scales so it still tiles */
function fbm(cells,oct,seed){const o=new Float32Array(N0*N0);let amp=.5,sum=0;for(let k=0;k<oct;k++,cells*=2,amp*=.5){sum+=amp;const g=new Float32Array(cells*cells);for(let j=0;j<cells;j++)for(let i=0;i<cells;i++)g[j*cells+i]=h2(i,j,seed+k);
  for(let y=0;y<N0;y++){const fy=y/N0*cells,j=floor(fy),v=fy-j,V=v*v*(3-2*v),a=j%cells*cells,b=(j+1)%cells*cells;for(let x=0;x<N0;x++){const fx=x/N0*cells,i=floor(fx),u=fx-i,U=u*u*(3-2*u),c=i%cells,d=(i+1)%cells;const p=g[a+c]+(g[a+d]-g[a+c])*U,q=g[b+c]+(g[b+d]-g[b+c])*U;o[y*N0+x]+=(p+(q-p)*V)*amp}}}for(let i=0;i<o.length;i++)o[i]/=sum;return o}
export async function textures(tick){
 const A=fbm(4,6,1),B=fbm(8,5,20),C=fbm(32,4,40),M=N0-1,S=(F,x,y)=>F[((y|0)&M)*N0+((x|0)&M)];
 const al=new Uint8Array(N0*N0*4*16),nm=new Uint8Array(N0*N0*4*16),H=new Float32Array(N0*N0),g=new Float32Array(N0*N0);
 const wood=(x,y,seed)=>{const a=S(A,x*4+seed*97,y+seed*51),b=S(C,x*5+seed*31,y+seed*77)*.6+S(B,x*8+seed*31,y+seed*7)*.4;return cl(.5+.5*sin((a*9+x/N0*22+seed)*2.2))*.45+b*.55};
 const F=[
 (x,y,u,v)=>{const U0=u*4,j0=floor(U0),X=U0-j0-.5,Y0=v*3+(j0%2)*.5,Y=Y0-floor(Y0)-.5,ax=abs(X),r=hypot(X*1.15,Y),th=Math.atan2(X,Y),og=abs(ax-.40*cos(Y*PI)**.8),fl=r-(.17+.075*cos(th*6)),st0=hypot(ax-.12-.10*sin((Y+.28)*9),0)+(Y>-.1||Y<-.44?1:0),tp=hypot(ax*1.7,Y-.33+ax*.9);let d=Math.max(1-og*17,ss(.02,-.02,fl)-ss(-.09,-.11,fl)*.9,1-st0*22,ss(.10,.07,tp));const p=ss(.25,.45,d),st=S(A,x,y),peel=ss(.60,.615,S(A,x+190,y+60)+.12*(S(C,x,y)-.5)),stain=ss(.5,.8,S(A,x*2+77,y+9))*.6;
  const w=[mx(.115,.215,p),mx(.098,.165,p),mx(.075,.10,p)],q=.30+.12*S(B,x,y);const k=(1-stain*.75)*(.65+.7*st);return[mx(w[0],q,peel)*k,mx(w[1],q*.88,peel)*k,mx(w[2],q*.68,peel)*k,.6+p*.04-peel*.28+.05*S(C,x,y),.18*p*(1-peel)+.06]},
 (x,y,u,v)=>{const n=8,i=floor(u*n),f=u*n-i,off=h2(i,3),j=floor(v*1+off),e=abs((v+off)%1),gap=Math.min(ss(0,.05,f)*ss(1,.95,f),ss(0,.004,e)*ss(1,.996,e)),s=h2(i,0,5),w=wood(x,y,i),d=S(B,x,y),k=(.45+.65*w)*(.6+.55*s)*(.45+.8*d)*gap;return[.27*k,.165*k,.095*k,gap*.7+w*.09,.10+.38*w*d]},
 (x,y,u,v)=>{const f=u*2%1,q=v*2%1,e=Math.min(f,1-f,q,1-q),w=wood(x,y,floor(u*2)),fr=ss(.10,.125,e)-ss(.15,.20,e)*.75,k=(.4+.7*w)*(.55+.7*S(A,x,y))*(.6+.4*ss(0,.012,e));return[.165*k,.085*k,.048*k,.5+ss(0,.02,e)*.2-fr*.28+w*.05,.24+.2*w]},
 (x,y,u,v)=>{const r=8,j=floor(v*r),wob=(S(B,x,y)-.5)*.10,q=v*r-j,U=u*5+(j%2)*.5+h2(j,1)*.25,i=floor(U),f=U-i,e=Math.min(Math.min(f,1-f)*1.6,Math.min(q,1-q))+wob,m=ss(.05,.14,e),s=h2(i%5,j,9),n=S(A,x+s*300,y),c=S(C,x,y),k=(.38+.5*s+.5*(n-.5))*(.7+.6*c)*mx(.30,1,m),g=ss(.55,.75,S(A,x+300,y+99))*.5;return[.25*k*(1-g*.55),.238*k*(1-g*.2),.215*k*(1-g*.65),m*.55+n*.28+c*.12,.10+.3*(1-m)+.2*n]},
 (x,y,u,v)=>{const n=4,j=floor(v*n),U=u*n+(j%2)*.5,i=floor(U),f=U-i,q=v*n-j,wob=(S(B,x,y)-.5)*.07,e=Math.min(f,1-f,q,1-q)+wob,m=ss(.015,.055,e),s=h2(i%n,j,4),c=S(C,x,y),a=S(A,x,y),k=(.45+.5*s)*(.55+.9*a*c+.2)*mx(.25,1,m);return[.215*k,.20*k,.18*k,m*.4+a*.16+c*.08+s*.08,.12+.5*ss(.42,.68,S(A,x+123,y+40))]},
 (x,y,u,v)=>{const a=S(A,x,y),c=S(C,x,y),b=S(B,x*2,y*2),gr=ss(.42,.7,S(C,x*4,y)*.6+a*.5),lf=ss(.70,.76,S(C,x+99,y+33));let k=.4+.8*c;return[mx(.17,.15,gr)*k+lf*.13,mx(.125,.155,gr)*k+lf*.06,mx(.085,.08,gr)*k+lf*.02,a*.45+c*.3+b*.2+lf*.12,.06+.25*ss(.55,.3,a)]},
 (x,y,u,v)=>{const a=S(A,x,y),c=S(C,x,y),cr=1-ss(0,.014,abs(S(A,x+44,y+210)-.5)),d=ss(.62,.64,S(A,x+260,y+100)),st=ss(.45,.8,S(A,x+80,y+20)),k=(.62+.5*a)*(.85+.3*c)*(1-cr*.75);return[mx(.31,.16,d)*k*(1-st*.55),mx(.285,.115,d)*k*(1-st*.62),mx(.235,.075,d)*k*(1-st*.7),.6-cr*.28-d*.22+c*.09,.05]},
 (x,y,u,v)=>{const w=.5+.25*(sin(u*N0*PI/2)*sin(v*N0*PI/2)),f=S(A,x,y),k=(.5+.7*f)*(.75+.5*S(C,x,y))*w;return[.30*k,.27*k,.235*k,f*.9+.06*w,.04]},
 (x,y,u,v)=>{const a=S(A,x,y),c=S(C,x*2,y*2),r=ss(.42,.62,a*.6+c*.4);const k=.5+.8*c;return[mx(.055,.17,r)*k,mx(.055,.066,r)*k,mx(.06,.028,r)*k,.5+r*.18+c*.16*r,mx(.75,.10,r)]},
 (x,y,u,v)=>{ // stacked skulls and knuckle ends of long bones
  const n=6,rows=6;let best=-1,hx=0,hy=0,id=0;for(let dj=-1;dj<=1;dj++)for(let di=-1;di<=1;di++){const j=floor(v*rows)+dj,o=((j%2)+2)%2*.5,i=floor(u*n-o)+di,jj=(j+rows)%rows,ii=(i+n)%n,px=(u*n-o-i-.5-(h2(ii,jj,1)-.5)*.18),py=(v*rows-j-.5-(h2(ii,jj,2)-.5)*.14),ro=(h2(ii,jj,3)-.5)*.7,X=px*cos(ro)-py*sin(ro),Y=px*sin(ro)+py*cos(ro),ww=.47-.20*ss(-.02,-.42,Y),d=1-(X*X/(ww*ww)+(Y-.02)*(Y-.02)/.25);if(d>best){best=d;hx=X;hy=Y;id=h2(ii,jj,6)}}
  let h=best>0?sqrt(best):0;const crown=id>.62,eye=crown?1.6+3*abs(hx-.06*sin(hy*22)):Math.min(hypot((abs(hx)-.185)*(1-.9*(hy+.02)),hy+.03)/.142,hypot(hx*(1.7+3*(hy+.19)),(hy+.19)*.8)/.062),s=ss(.82,1.08,eye+.25*(S(B,x*2,y*2)-.5)),jaw=!crown&&hy<-.30?ss(-.44,-.30,hy):1,teeth=!crown&&hy<-.33&&abs(hx)<.2?.45+.55*abs(sin(hx*44)):1,c=S(C,x,y),k=(.10+.95*h)*(.16+.84*s)*teeth*(.45+.9*c)*(.35+.85*S(A,x,y))*(.5+.8*(id*7.3%1))*(best>0?1:.10);
  return[.36*k,.31*k,.215*k,h*.95*mx(.35,1,s)*jaw*mx(.85,1,teeth),.10+.16*c]},
 (x,y,u,v)=>{const n=8,i=floor(u*n),j=floor(v*n),f=u*n-i,q=v*n-j,e=Math.min(f,1-f,q,1-q),m=ss(.02,.05,e),b=(i+j)%2,cr=(1-ss(0,.010,abs(S(A,x+70,y+130)-.52))),a=S(A,x,y),gr=ss(.35,.75,a),c=S(C,x,y),k=m*(1-cr*.7)*(.55+.6*c);return[mx(.42,.045,b)*k*(1-gr*.6)+.02,mx(.40,.045,b)*k*(1-gr*.68)+.015,mx(.34,.045,b)*k*(1-gr*.8)+.01,m*.32-cr*.15+c*.03,m*(.62-gr*.45)]},
 (x,y,u,v)=>{const r=S(A,x*4,y)*.6+S(C,x*3,y)*.4,k=.3+1.0*r;return[.085*k,.07*k,.058*k,r*1.5,.05]},
 (x,y,u,v)=>{const p=S(C,x*2,y*2),a=S(B,x,y),vn=1-ss(0,.03,abs(S(A,x,y)-.5)),wr=S(C,x,y*4);const k=.72+.45*p*(.7+.5*a);return[k,k*(1-.12*vn),k*(1-.04*vn),p*.42+a*.22+vn*.16+wr*.14,.22+.45*a]},
 (x,y,u,v)=>{const w=wood(x,y,2),a=S(A,x,y),k=(.35+.75*w)*(.5+.7*a);return[.17*k,.10*k,.06*k,w*.12+a*.04,.20+.3*a]},
 (x,y,u,v)=>{const f=.5+.5*sin(u*PI*2*7+S(A,x,y)*7),a=S(A,x+20,y),st=ss(.55,.75,S(A,x+200,y+140)),k=(.62+.36*f)*(.8+.3*S(C,x,y));return[mx(.42,.20,st)*k,mx(.40,.14,st)*k,mx(.35,.08,st)*k,f*1.3+a*.3,.03]},
 (x,y,u,v)=>{const a=abs(u-.5)*2,b=abs((v*2)%1-.5)*2,bd=ss(.74,.76,a)-ss(.90,.92,a),d=cos(u*PI*2*6)*cos(v*PI*2*6)+.5*cos((u+v)*PI*2*6),p=ss(.1,.25,d)*(a<.74?1:0),me=ss(.02,.0,abs(a*.55+b*.45-.5)),wr=ss(.5,.8,S(A,x,y)),c=S(C,x*2,y*2),k=(.5+.7*c)*(1-wr*.6);return[mx(mx(.16,.055,p),.24,Math.max(bd*.6,me*(a<.74?1:0)))*k,mx(mx(.022,.02,p),.17,Math.max(bd*.6,me*(a<.74?1:0)))*k,mx(mx(.020,.028,p),.09,bd*.6)*k,.3+c*.25,.02]}];
 const depth=[.9,1.6,2.2,3.2,2.0,3.4,1.5,1.4,1.5,5.5,1.2,3.6,1.7,1,.85,1.4];
 for(let L=0;L<16;L++){const f=F[L],o=L*N0*N0*4,D=depth[L]*5;for(let y=0;y<N0;y++)for(let x=0;x<N0;x++){const p=y*N0+x,q=o+p*4,c=f(x,y,x/N0,y/N0);al[q]=sqrt(cl(c[0]))*255;al[q+1]=sqrt(cl(c[1]))*255;al[q+2]=sqrt(cl(c[2]))*255;H[p]=c[3];g[p]=c[4]}
  for(let y=0;y<N0;y++)for(let x=0;x<N0;x++){const p=y*N0+x,q=o+p*4,X=(H[y*N0+((x+1)&M)]-H[y*N0+((x-1)&M)])*D,Y=(H[((y+1)&M)*N0+x]-H[((y-1)&M)*N0+x])*D,l=1/sqrt(X*X+Y*Y+1),av=(H[((y+6)&M)*N0+x]+H[((y-6)&M)*N0+x]+H[y*N0+((x+6)&M)]+H[y*N0+((x-6)&M)])/4;nm[q]=(.5-.5*X*l)*255;nm[q+1]=(.5-.5*Y*l)*255;nm[q+2]=cl(g[p])*255;nm[q+3]=cl(1-(av-H[p])*2.6)*255;al[q+3]=cl(H[p])*255}
  if(tick)await tick(L/16)}
 const mk=d=>{const t=new T.DataArrayTexture(d,N0,N0,16);t.wrapS=t.wrapT=T.RepeatWrapping;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.generateMipmaps=true;t.anisotropy=2;t.needsUpdate=true;return t};
 U.tA.value=mk(al);U.tN.value=mk(nm)}

const v3=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
export const U={tA:{value:null},tN:{value:null},uFP:{value:v3()},uFD:{value:v3(0,0,-1)},uFI:{value:0},uFC:{value:v3(1,.90,.74)},uSM:{value:null},uSX:{value:new T.Matrix4()},
 uPL:{value:[0,1,2,3].map(()=>new T.Vector4(0,0,0,1))},uPC:{value:[0,1,2,3].map(()=>v3())},uAm:{value:v3(.012,.016,.028)},uAl:{value:v3(.006,.006,.008)},uFog:{value:new T.Vector4(.01,.012,.02,.05)},uBolt:{value:0},uMoon:{value:v3()},uMD:{value:v3(.35,.75,-.5).normalize()},uT:{value:0},uRed:{value:0}};
export const LIGHT=`
precision highp float;precision highp sampler2DArray;precision highp sampler2DShadow;
uniform sampler2DArray tA,tN;uniform sampler2DShadow uSM;uniform mat4 uSX;uniform vec3 uFP,uFD,uFC,uAm,uAl,uMoon,uMD,uPC[4];uniform vec4 uPL[4],uFog;uniform float uFI,uBolt,uT,uRed;
float torch(vec3 P,vec3 N,out vec3 l){vec3 d=uFP-P;float D=length(d);l=d/D;float c=dot(-l,uFD);if(uFI<.001||c<.58||D>30.)return 0.;
 float ring=1.+.10*sin(c*c*150.);float cone=smoothstep(.835,.925,c)*.42*ring+smoothstep(.915,.988,c)*.95+smoothstep(.58,.9,c)*.045;
 vec4 s=uSX*vec4(P+N*(.012+.004*D),1.);vec3 p=s.xyz/s.w;p.z-=.00012;float k=1.;if(p.x>0.&&p.x<1.&&p.y>0.&&p.y<1.&&s.w>0.){float r=.00085;k=.25*(texture(uSM,p+vec3(-r,-r*.4,0.))+texture(uSM,p+vec3(r*.4,-r,0.))+texture(uSM,p+vec3(r,r*.4,0.))+texture(uSM,p+vec3(-r*.4,r,0.)));}
 return cone*k*uFI*15./(5.+D*D*.5)*smoothstep(30.,14.,D);}
vec3 lit(vec3 P,vec3 N,vec3 V,vec3 al,float gl,float ao,float wrap){
 vec3 c=al*mix(uAl,uAm,N.y*.5+.5)*ao,l;float t=wrap>0.||dot(N,uFP-P)>0.?torch(P,N,l):0.;float sp=gl*gl*90.+6.;
 if(t>0.){float n=dot(N,l);vec3 h=normalize(l+V);float d=max(n,0.);c+=uFC*t*(al*d+al*vec3(1.,.28,.18)*wrap*max(0.,(n+.45)/1.45)*.55*(1.-d)+pow(max(dot(N,h),0.),sp)*gl*gl*.75*step(0.,n))*mix(1.,ao,.55);}
 for(int i=0;i<4;i++){vec3 d=uPL[i].xyz-P;float D=dot(d,d),r=uPL[i].w;float a=1.-D/(r*r);if(a>0.&&uPC[i].x>0.){vec3 q=d/sqrt(D+1e-4);float n=dot(N,q);vec3 h=normalize(q+V);c+=uPC[i]*a*a/(.35+D)*(al*max(0.,(n+wrap*.3)/(1.+wrap*.3))+pow(max(dot(N,h),0.),sp)*gl*gl*.5*step(0.,n))*ao;}}
 float m=max(dot(N,uMD),0.);c+=al*(uMoon+vec3(.62,.72,1.)*uBolt)*(m+.10)*ao;return c;}
bool lamp(vec3 P){if(uMoon.z+uBolt>.002)return true;vec3 d=P-uFP;if(uFI>.001&&dot(d,uFD)>.58*length(d))return true;for(int i=0;i<4;i++){vec3 e=uPL[i].xyz-P;if(uPC[i].x>0.&&dot(e,e)<uPL[i].w*uPL[i].w)return true;}return false;}
float hs(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
vec4 done(vec3 c,vec3 P){float D=length(P-cameraPosition);float f=1.-exp(-D*uFog.w-max(0.,D-6.)*uFog.w*.6);c=mix(c,uFog.rgb*(1.+uBolt*3.5),f);
 c=mix(c,vec3(dot(c,vec3(.5,.35,.15)))*vec3(1.6,.16,.09),uRed);c=1.-exp(-c*1.55);c=pow(max(c,0.),vec3(.4545));c+=(hs(gl_FragCoord.xy+fract(uT*7.)*91.)-.5)*.014;return vec4(c,1.);}
`;
const list=[];const M=(o,more={})=>{const m=new T.ShaderMaterial({...o,uniforms:{...U,...more},glslVersion:T.GLSL3});list.push(m);return m};
const OUT='out highp vec4 o;\n';
/* the building: every wall, floor and stick of furniture in one material */
export const world=()=>M({vertexShader:`in vec4 col;in float lay;out vec3 vP,vN;out vec2 vU;out vec4 vC;flat out float vL;void main(){vec4 w=modelMatrix*vec4(position,1.);vP=w.xyz;vN=mat3(modelMatrix)*normal;vU=uv;vC=col;vL=lay;gl_Position=projectionMatrix*viewMatrix*w;}`,
 fragmentShader:LIGHT+OUT+`in vec3 vP,vN;in vec2 vU;in vec4 vC;flat in float vL;void main(){if(vL>15.5){o=done(vC.rgb*(vL>16.5?.10+uBolt*5.*vC.a:vC.a*4.),vP);return;}vec3 N=normalize(vN);if(!gl_FrontFacing)N=-N;vec4 a=texture(tA,vec3(vU,vL));a.rgb*=a.rgb;vec3 dx=dFdx(vP),dy=dFdy(vP);vec2 ux=dFdx(vU),uy=dFdy(vU);float g=textureLod(tA,vec3(vU*.137+.3,6.),2.).a;vec3 al=a.rgb*vC.rgb*(.55+.8*g);
 if(!lamp(vP)){o=done(al*mix(uAl,uAm,N.y*.5+.5)*vC.a,vP);return;}
 vec4 n=textureGrad(tN,vec3(vU,vL),ux,uy);vec3 dyp=cross(dy,N),dxp=cross(N,dx);vec3 Tn=dyp*ux.x+dxp*uy.x,Bn=dyp*ux.y+dxp*uy.y;float iv=inversesqrt(max(max(dot(Tn,Tn),dot(Bn,Bn)),1e-12));vec2 q=n.xy*2.-1.;N=normalize(Tn*iv*q.x+Bn*iv*q.y+N*sqrt(max(.05,1.-dot(q,q))));
 vec3 V=normalize(cameraPosition-vP);o=done(lit(vP,N,V,al,n.z,n.w*vC.a,0.),vP);}`});
/* skin, cloth, bone, hair */
export const flesh=(o={})=>M({side:o.two?T.DoubleSide:T.FrontSide,vertexShader:`in vec4 col;in vec4 fx;out vec3 vP,vN,vR,vO;out vec4 vC,vF;
 #include <skinning_pars_vertex>
 #ifdef USE_INSTANCING
 in vec2 turn;
 #endif
 void main(){vec3 objectNormal=normal;vec3 transformed=position;
 #include <skinbase_vertex>
 #include <skinnormal_vertex>
 #include <skinning_vertex>
 mat4 W=modelMatrix;vF=fx;
 #ifdef USE_INSTANCING
 float k=smoothstep(1.36,1.5,position.y)*turn.x,s=sin(k),c=cos(k);transformed.xz=mat2(c,-s,s,c)*transformed.xz;objectNormal.xz=mat2(c,-s,s,c)*objectNormal.xz;W=modelMatrix*instanceMatrix;vF.z*=turn.y;
 #endif
 vec4 w=W*vec4(transformed,1.);vP=w.xyz;vN=mat3(W)*objectNormal;vR=position;vO=normal;vC=col;gl_Position=projectionMatrix*viewMatrix*w;}`,
 fragmentShader:LIGHT+OUT+`in vec3 vP,vN,vR,vO;in vec4 vC,vF;uniform float uGlow,uChar;void main(){vec3 N=normalize(vN);if(!gl_FrontFacing)N=-N;vec3 al=vC.rgb*vC.rgb;float kind=vF.x*3.1875,gl=max(vF.y,.22);vec3 b=abs(vO);vec2 u=b.z>max(b.x,b.y)?vR.xy:b.x>b.y?vR.zy:vR.xz;
 float L=kind<.5?12.:kind<1.5?7.:kind<2.5?6.:11.;float sc=kind<.5?3.6:kind<1.5?2.2:5.;vec4 a=texture(tA,vec3(u*sc,L)),n=texture(tN,vec3(u*sc,L));vec2 q=(n.xy*2.-1.)*(kind<.5?.55:.8);vec3 T1=normalize(cross(vec3(0.,1.,.001),N)),B1=cross(N,T1);N=normalize(N+T1*q.x+B1*q.y);
 if(kind<.5){float lm=dot(al,vec3(.33));al*=.34+.40*a.g;gl=(.22+.5*n.z)*smoothstep(.0,.10,lm);}else al*=.55+.9*a.a;
 vec3 V=normalize(cameraPosition-vP);vec3 c=lit(vP,N,V,al,gl,vC.a*mix(1.,n.w,.6),kind<.5?1.:0.);
 c+=vC.rgb*vC.rgb*vF.z*uGlow;float em=max(0.,vC.r-.62)*step(vC.g*1.7,vC.r)*uChar;c+=vec3(3.6,.62,.07)*em*(.75+.35*sin(uT*3.+vR.y*5.+vR.x*7.)+.15*sin(uT*17.));o=done(c,vP);}`},{uGlow:{value:1.4},uChar:{value:0}});
/* scratched words, blood, paint: decals lying on walls */
export const decal=t=>M({transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2,vertexShader:`in vec4 col;out vec3 vP,vN;out vec2 vU;out vec4 vC;void main(){vec4 w=modelMatrix*vec4(position,1.);vP=w.xyz;vN=mat3(modelMatrix)*normal;vU=uv;vC=col;gl_Position=projectionMatrix*viewMatrix*w;}`,
 fragmentShader:LIGHT+OUT+`uniform sampler2D tD;in vec3 vP,vN;in vec2 vU;in vec4 vC;void main(){vec4 a=texture(tD,vU);if(a.a<.02)discard;o=done(lit(vP,normalize(vN),normalize(cameraPosition-vP),a.rgb*a.rgb*vC.rgb,.45,1.,0.),vP);o.a=a.a*vC.a;}`},{tD:{value:t}});
/* only distance from the flashlight matters here */
export const depthMat=new T.ShaderMaterial({side:T.DoubleSide,vertexShader:`
 #include <skinning_pars_vertex>
 void main(){vec3 transformed=position;vec3 objectNormal=normal;
 #include <skinbase_vertex>
 #include <skinning_vertex>
 mat4 W=modelMatrix;
 #ifdef USE_INSTANCING
 W=modelMatrix*instanceMatrix;
 #endif
 gl_Position=projectionMatrix*viewMatrix*W*vec4(transformed,1.);}`,fragmentShader:'void main(){gl_FragColor=vec4(1.);}'});
export const unpack=m=>{const s=atob(m.d),b=new Uint8Array(s.length);for(let i=0;i<b.length;i++)b[i]=s.charCodeAt(i);const n=m.n,g=new T.BufferGeometry();let p=0;const take=(A,k)=>{const a=new A(b.buffer,p,k);p+=a.byteLength;return a};
 const P=take(Int16Array,n*4),N=take(Int8Array,n*4),C=take(Uint8Array,n*4),F=take(Uint8Array,n*4),SI=take(Uint8Array,n*4),SW=take(Uint8Array,n*4),I=take(m.big?Uint32Array:Uint16Array,m.i),Q=new Float32Array(n*3);for(let i=0;i<n;i++)for(let k=0;k<3;k++)Q[i*3+k]=P[i*4+k]/32767*m.R;
 g.setAttribute('position',new T.BufferAttribute(Q,3));g.setAttribute('normal',new T.BufferAttribute(N,4,true));g.setAttribute('col',new T.BufferAttribute(C,4,true));g.setAttribute('fx',new T.BufferAttribute(F,4,true));g.setAttribute('skinIndex',new T.BufferAttribute(SI,4));g.setAttribute('skinWeight',new T.BufferAttribute(SW,4,true));g.setIndex(new T.BufferAttribute(I,1));return g};
/* a flashlight with a shadow camera inside it */
export class Torch{constructor(R,size=1024){this.R=R;this.cam=new T.PerspectiveCamera(66,1,.07,26);this.cam.layers.set(1);const d=new T.DepthTexture(size,size,T.UnsignedIntType);d.compareFunction=T.LessEqualCompare;d.minFilter=d.magFilter=T.LinearFilter;this.rt=new T.WebGLRenderTarget(size,size,{depthTexture:d,depthBuffer:true,minFilter:T.NearestFilter,magFilter:T.NearestFilter});U.uSM.value=d;R.initRenderTarget(this.rt);this.bias=new T.Matrix4().set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1);this.raw=R.render.bind(R)}
 draw(S,pos,dir){/* the shadows are redrawn every `every` frames; the beam itself moves on all of them */if(this.every>1&&this.ran&&(this.n=(this.n||0)+1)%this.every){U.uFP.value.copy(pos);U.uFD.value.copy(dir);return}U.uFP.value.copy(pos);U.uFD.value.copy(dir);const c=this.cam;c.position.copy(pos);c.up.set(0,abs(dir.y)>.98?0:1,abs(dir.y)>.98?1:0);c.lookAt(pos.x+dir.x,pos.y+dir.y,pos.z+dir.z);c.updateMatrixWorld();U.uSX.value.multiplyMatrices(this.bias,c.projectionMatrix).multiply(c.matrixWorldInverse);if(U.uFI.value<.001&&this.ran)return;this.ran=true;
  const R=this.R,x=R.xr.enabled,t=R.getRenderTarget(),o=S.overrideMaterial;R.xr.enabled=false;S.overrideMaterial=depthMat;R.setRenderTarget(this.rt);R.clear();this.raw(S,c);R.setRenderTarget(t);S.overrideMaterial=o;R.xr.enabled=x}}
