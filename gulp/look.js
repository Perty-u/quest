// One light, one sky, one soft clay material for everything, so the whole world sits together.
import * as T from 'three';
const C=h=>new T.Color(h),lin=(a,b,t,o)=>o.copy(a).lerp(b,t);
// Each act is a time of day. The game slides from one to the next.
export const SKIES={
 dawn:{zen:0x4f7fd0,mid:0xa9b6ea,hor:0xffd3b0,low:0xf3a9b4,sun:0xffd9a0,sunI:1.5,dir:[-.62,.3,-.72],amb:0xa9b8ee,gnd:0xe9a8b0,rim:0xffe3c0,cl:0xfff0dc,cs:0xa98ad6,star:0,glow:.9,aur:0},
 noon:{zen:0x1a6fd6,mid:0x4fa8ee,hor:0xc9ecff,low:0xa8d4f2,sun:0xfff3d2,sunI:1.75,dir:[.5,.75,-.3],amb:0x9cc6f5,gnd:0xb9d8ee,rim:0xffffff,cl:0xe2efff,cs:0x6a96d8,star:0,glow:.45,aur:0},
 dusk:{zen:0x3a2a7c,mid:0xb2508f,hor:0xffa24e,low:0xe2636f,sun:0xffb060,sunI:1.7,dir:[.55,.16,-.82],amb:0xa583d6,gnd:0xe0788a,rim:0xffc27a,cl:0xffd0a8,cs:0x8452a4,star:.25,glow:1.2,aur:0},
 night:{zen:0x0a1240,mid:0x1c2f78,hor:0x4a6cb4,low:0x2f4a90,sun:0xcfe0ff,sunI:1.05,dir:[-.4,.5,-.76],amb:0x5f78cc,gnd:0x3a4a98,rim:0xbfe0ff,cl:0x8ea6e0,cs:0x27357c,star:1,glow:.5,aur:1}};
for(const s of Object.values(SKIES)){for(const k of['zen','mid','hor','low','sun','amb','gnd','rim','cl','cs'])s[k]=C(s[k]);s.dir=new T.Vector3(...s.dir).normalize()}
const G={};for(const k of['zen','mid','hor','low','sun','amb','gnd','rim','cl','cs'])G['u_'+k]={value:C(0)};
Object.assign(G,{u_sunI:{value:1},u_dir:{value:new T.Vector3(0,1,0)},u_star:{value:0},u_glow:{value:1},u_aur:{value:0},u_t:{value:0},u_scroll:{value:0},u_fog:{value:.0042},u_flash:{value:0},u_h:{value:null},u_sea:{value:-15},u_key:{value:new T.Vector3(0,.6,.8)}});
export const U=G;
let from=SKIES.dawn,to=SKIES.dawn,k=1;
export function setSky(n,now){from=now?SKIES[n]:snap();to=SKIES[n];k=now?1:0;if(now)apply(1)}
function snap(){const o={dir:G.u_dir.value.clone()};for(const q of['zen','mid','hor','low','sun','amb','gnd','rim','cl','cs'])o[q]=G['u_'+q].value.clone();for(const q of['sunI','star','glow','aur'])o[q]=G['u_'+q].value;return o}
function apply(t){for(const q of['zen','mid','hor','low','sun','amb','gnd','rim','cl','cs'])lin(from[q],to[q],t,G['u_'+q].value);for(const q of['sunI','star','glow','aur'])G['u_'+q].value=from[q]+(to[q]-from[q])*t;G.u_dir.value.copy(from.dir).lerp(to.dir,t).normalize();key()}
// people and animals are lit from over your shoulder, so faces read even when the sun is behind them
function key(){const d=G.u_dir.value;G.u_key.value.set(d.x*.75,Math.max(d.y,.35)+.2,Math.abs(d.z)*.45+.55).normalize()}
export function skyStep(dt){G.u_t.value+=dt;G.u_scroll.value+=dt*2.4;if(k<1){k=Math.min(1,k+dt/5);apply(k*k*(3-2*k))}}

export const GL=`
uniform vec3 u_zen,u_mid,u_hor,u_low,u_sun,u_amb,u_gnd,u_rim,u_cl,u_cs,u_dir;uniform float u_sunI,u_star,u_glow,u_aur,u_t,u_scroll,u_fog,u_flash,u_sea;
vec3 skyc(vec3 d){float h=d.y;vec3 c=mix(u_hor,u_mid,smoothstep(0.,.3,h));c=mix(c,u_zen,smoothstep(.18,.85,h));c=mix(c,u_low,smoothstep(0.,-.22,h));
 float s=max(dot(d,u_dir),0.);return c+u_sun*u_glow*(pow(s,5.)*.22+pow(s,32.)*.4);}
vec3 fogit(vec3 c,vec3 v,float k){float d=length(v);vec3 n=v/d;float f=1.-exp(-pow(d*u_fog*k,1.35));n.y=max(n.y*.6,-.05);return mix(c,skyc(normalize(n)),f);}
vec3 tone(vec3 c){c=max(c,0.);return mix(1.-exp(-c*1.42),c,.12);}
`;
// ---------- the clay material ----------
const clayV=`
attribute vec4 color,colB;attribute vec3 fx;varying vec4 vC,vB;varying vec3 vN,vW,vF;uniform float uPuff;uniform vec4 uBall;
#include <common>
#include <skinning_pars_vertex>
void main(){vC=color;vB=colB;vF=fx;vec3 transformed=position,objectNormal=normal;
 float k=uPuff*fx.x;if(k>0.){vec3 d=position-uBall.xyz,n=normalize(d);transformed=mix(position,uBall.xyz+n*uBall.w*vec3(1.05,.96,1.),k);objectNormal=normalize(mix(normal,n,min(k*1.2,1.)));vC.a=mix(vC.a,1.,k*.6);}
#ifdef USE_SKINNING
 #include <skinbase_vertex>
 #include <skinnormal_vertex>
 #include <skinning_vertex>
#endif
 mat4 m=modelMatrix;
#ifdef USE_INSTANCING
 m=m*instanceMatrix;
 #ifdef USE_INSTANCING_COLOR
 vC.rgb*=instanceColor;vB.rgb*=instanceColor;
 #endif
#endif
 vec4 w=m*vec4(transformed,1.);vW=w.xyz;mat3 q=mat3(m);vN=q*(objectNormal/vec3(dot(q[0],q[0]),dot(q[1],q[1]),dot(q[2],q[2])));gl_Position=projectionMatrix*viewMatrix*w;}`;
const clayF=`
varying vec4 vC,vB;varying vec3 vN,vW,vF;uniform vec3 uTint,uTrimC,u_key;uniform float uTrim, uBlush,uGlow,uFade,uNoFog;
#ifdef MAP
uniform sampler2D map;
#endif
${GL}
void main(){vec3 N=normalize(vN);vec3 E=vW-cameraPosition,V=-normalize(E);if(!gl_FrontFacing)N=-N;
 float pw=max(fwidth(vB.a),.0001);vec3 pc=mix(vB.rgb,vC.rgb,smoothstep(-pw*.6,pw*.6,vB.a));if(uTrim>0.)pc=mix(pc,uTrimC,smoothstep(-pw*.6,pw*.6,vB.a)*smoothstep(uTrim+pw*.6,uTrim-pw*.6,vB.a));
 vec3 a=pc*uTint;float ao=min(vC.a,1.);
 a=mix(a,a*vec3(1.18,.82,.8)+vec3(.05,0.,.01),uBlush);
 float nl=dot(N,u_key),w=smoothstep(-.38,.95,nl);float up=N.y*.5+.5;
 vec3 amb=mix(u_gnd,u_amb,up)*.62*mix(.35,1.,ao);
 vec3 li=u_sun*u_sunI*w*mix(.72,1.,ao);
 vec3 warm=a*vec3(1.,.55,.45)*smoothstep(-.35,.1,nl)*smoothstep(.55,.05,nl)*.22*u_sunI;
 float fr=1.-max(dot(N,V),0.);vec3 rim=u_rim*pow(fr,3.)*(.14+.75*max(dot(N,u_dir)+.35,0.))*ao;
 vec3 H=normalize(u_key+V);float sp=pow(max(dot(N,H),0.),mix(14.,90.,vF.y))*mix(.07,1.1,vF.y);
 vec3 c=a*(amb+li)+warm+rim*.75+u_sun*sp*ao;
 c+=skyc(reflect(-V,N))*vF.y*(.06+.3*pow(fr,4.));
 c=mix(c,vC.rgb*1.25,vF.z);c+=a*uGlow;
 c=mix(fogit(c,E,1.),c,uNoFog);c+=u_flash;gl_FragColor=vec4(tone(c),uFade);
 #include <colorspace_fragment>
}`;
const base={uPuff:{value:0},uBall:{value:new T.Vector4(0,0,0,1)},uTint:{value:C(0xffffff)},uBlush:{value:0},uGlow:{value:0},uFade:{value:1},uNoFog:{value:0},uTrim:{value:0},uTrimC:{value:C(0xffc233)}};
export function clay(o={}){const u={...G};for(const n in base)u[n]={value:base[n].value.clone?base[n].value.clone():base[n].value};if(o.puff)u.uPuff.value=o.puff;if(o.tint)u.uTint.value.set(o.tint);if(o.glow)u.uGlow.value=o.glow;if(o.trim){u.uTrim.value=o.trim;if(o.trimC)u.uTrimC.value.set(o.trimC)}if(o.near)u.uNoFog.value=1;
 return new T.ShaderMaterial({uniforms:u,vertexShader:clayV,fragmentShader:clayF,side:o.side||T.FrontSide,transparent:!!o.fade,name:'clay'})}

// ---------- clouds ----------
// rounded cumulus tops, tileable, in one small texture
export function cloudTex(){const n=256,d=new Uint8Array(n*n*4),oct=[[5,1],[11,.5],[23,.25],[41,.12]];const pts=oct.map(([g],o)=>Array.from({length:g*g},(_,i)=>{const r=s=>{const h=Math.sin((i+1)*(s*12.9+o*7.7))*43758.5;return h-Math.floor(h)};return[r(1),r(2),.55+r(3)*.45]}));
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){let v=0,w=0;oct.forEach(([g,a],o)=>{const px=x/n*g,py=y/n*g,X=Math.floor(px),Y=Math.floor(py);let m=0;for(let j=-1;j<2;j++)for(let i=-1;i<2;i++){const p=pts[o][((Y+j+g)%g)*g+(X+i+g)%g],dx=X+i+p[0]-px,dy=Y+j+p[1]-py,e=1-(dx*dx+dy*dy)/(1.25*p[2]);if(e>m)m=e}v+=Math.sqrt(Math.max(m,0))*a;w+=a});const q=(y*n+x)*4,z=Math.min(255,v/w*262);d[q]=d[q+1]=d[q+2]=z;d[q+3]=255}
 const t=new T.DataTexture(d,n,n);t.wrapS=t.wrapT=T.RepeatWrapping;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.needsUpdate=true;G.u_h.value=t;return t}
const cloudLight=`vec3 cloudc(vec3 N,float ao,vec3 V){float nl=dot(N,u_dir);float w=smoothstep(-.55,.9,nl);vec3 c=mix(u_cs,u_cl,w*mix(.12,1.,ao));c=mix(c,u_cl*u_sun*1.12,smoothstep(.35,1.,nl)*.55);
 c+=u_sun*pow(max(dot(V,u_dir),0.),4.)*pow(1.-max(dot(N,-V),0.),2.)*.55*u_glow;return mix(c,u_amb,(1.-ao)*.18)*1.14;}`;
export function cloudSea(){const pos=[],idx=[],R=64,S=132;for(let r=0;r<=R;r++){const d=4+Math.pow(r/R,2.5)*620;for(let s=0;s<=S;s++){const a=s/S*Math.PI*2;pos.push(Math.sin(a)*d,0,Math.cos(a)*d)}}
 for(let r=0;r<R;r++)for(let s=0;s<S;s++){const a=r*(S+1)+s,b=a+S+1;idx.push(a,b,a+1,a+1,b,b+1)}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(idx);
 const H=`uniform sampler2D u_h;float hh(vec2 p){vec2 q=p-vec2(0.,u_scroll);return texture2D(u_h,q/210.).r*15.+texture2D(u_h,q/67.+.31).r*5.;}`;
 const m=new T.ShaderMaterial({uniforms:G,vertexShader:`${GL}${H}varying vec3 vW;void main(){vec3 p=position;p.y=u_sea+hh(p.xz)-9.;vW=p;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
  fragmentShader:`${GL}${H}${cloudLight}varying vec3 vW;void main(){vec3 E=vW-cameraPosition;float d=length(E),e=.35+d*.012;vec2 p=vW.xz;float a=hh(p);vec3 N=normalize(vec3(a-hh(p+vec2(e,0.)),e*1.15,a-hh(p+vec2(0.,e))));
  vec2 q=p-vec2(0.,u_scroll);float f=texture2D(u_h,q/17.+vec2(u_t*.004,0.)).r;float near=exp(-d*.02);N=normalize(N+vec3(f-.6,0.,.6-f)*.5*near);
  float ao=smoothstep(4.5,15.5,a)*mix(1.,smoothstep(.2,.9,f),.35*near);gl_FragColor=vec4(tone(fogit(cloudc(N,ao,E/d),E,1.05)+u_flash),1.);
  #include <colorspace_fragment>
  }`});const o=new T.Mesh(g,m);o.frustumCulled=false;o.renderOrder=-1;return o}
export function cloudMat(){return new T.ShaderMaterial({uniforms:G,vertexShader:`${GL}attribute vec4 color;varying vec3 vW,vN;varying float vA;void main(){mat4 m=modelMatrix;
 #ifdef USE_INSTANCING
 m=m*instanceMatrix;
 #endif
 vec4 w=m*vec4(position,1.);vW=w.xyz;vN=mat3(m)*normal;vA=color.a;gl_Position=projectionMatrix*viewMatrix*w;}`,
 fragmentShader:`uniform sampler2D u_h;${GL}${cloudLight}varying vec3 vW,vN;varying float vA;void main(){vec3 E=vW-cameraPosition;float d=length(E);vec3 V=E/d,N=normalize(vN);
 vec3 n2=N;n2.xy+=(texture2D(u_h,vW.xy*.045).r-.6)*.55;n2.z+=(texture2D(u_h,vW.zy*.045+.4).r-.6)*.55;n2=normalize(n2);
 float fr=1.-max(dot(N,-V),0.);vec3 c=cloudc(n2,vA,V);c=mix(c,skyc(V)*1.04,pow(fr,3.)*.6);gl_FragColor=vec4(tone(fogit(c,E,1.)+u_flash),1.);
 #include <colorspace_fragment>
 }`})}
export function skyDome(){const m=new T.ShaderMaterial({uniforms:G,side:T.BackSide,depthWrite:false,depthTest:false,vertexShader:`varying vec3 d;void main(){d=position;vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position*50.,1.);gl_Position=p.xyww;}`,
 fragmentShader:`${GL}varying vec3 d;float hs(vec3 p){return fract(sin(dot(p,vec3(12.9898,78.233,37.719)))*43758.5453);}
 void main(){vec3 v=normalize(d);vec3 c=skyc(v);float s=dot(v,u_dir);
 float night=u_aur;float disc=smoothstep(mix(.9975,.9965,night),mix(.9982,.9969,night),s);vec3 dc=mix(u_sun*2.2,vec3(1.,.98,.9),night);
 if(night>.01&&s>.99){vec3 r=normalize(cross(u_dir,vec3(0.,1.,0.))),t=cross(r,u_dir);vec2 q=vec2(dot(v,r),dot(v,t))/.083;float cr=smoothstep(.34,.26,length(q-vec2(.3,.25)))+smoothstep(.24,.17,length(q-vec2(-.35,-.2)))+smoothstep(.15,.1,length(q-vec2(.1,-.55)))+smoothstep(.12,.08,length(q-vec2(-.4,.45)));dc-=cr*.13*night;}
 c=mix(c,dc,disc);
 if(u_star>.01&&v.y>0.){vec3 p=v*70.,i=floor(p);float h=hs(i);if(h>.965){vec3 f=fract(p)-.5-(vec3(hs(i+1.),hs(i+2.),hs(i+3.))-.5)*.6;float tw=.6+.4*sin(u_t*2.+h*900.);c+=vec3(.9,.95,1.)*smoothstep(.16,.0,length(f))*tw*u_star*smoothstep(0.,.25,v.y)*(h-.96)*32.;}}
 if(u_aur>.01&&v.y>.05){float x=atan(v.x,-v.z);for(int i=0;i<3;i++){float g=float(i);float b=.3+g*.11+.09*sin(x*2.3+u_t*.12+g*2.)+.04*sin(x*6.1-u_t*.2+g);float e=v.y-b;float r=smoothstep(0.,.015,e)*exp(-max(e,0.)*9.)*(.55+.45*sin(x*34.+sin(x*9.+u_t*.5)*3.+g*4.));c+=mix(vec3(.15,.95,.6),vec3(.65,.3,1.),clamp(e*4.+g*.2,0.,1.))*r*.34*u_aur*smoothstep(2.6,.6,abs(x));}}
 gl_FragColor=vec4(tone(c+u_flash),1.);
 #include <colorspace_fragment>
 }`});const o=new T.Mesh(new T.IcosahedronGeometry(1,3),m);o.frustumCulled=false;o.renderOrder=-10;return o}
// soft round glow for lamps, sparks and the lights in the night act
export function glowTex(){const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d'),g=x.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.25,'rgba(255,255,255,.5)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,64,64);return new T.CanvasTexture(c)}
