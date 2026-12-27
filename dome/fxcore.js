// Shared by everything that comes out of the screen: lighting for wet, shiny things, and one bendy tube that can be a tongue, a whip or a string of drool.
import * as T from 'three';import{LX,SKY,FX,V,cl,mix,ss}from'./giant.js';export{LX,SKY,FX,V,cl,mix,ss};
export const LU=`uniform vec3 uA,uB,uC;uniform float uBeat,uLit,uE,uBt,uT,uKey,uBack,uHeart;`;
/* repeatable chance: the same number for the same seed, so every gag plays the same forwards and backwards */
export const rnd=s=>{let x=s;return()=>{x=(x*16807+11)%2147483647;return x/2147483647}},hsh=n=>{const s=Math.sin(n*127.1+3.7)*43758.5453;return s-Math.floor(s)};
export const WET=LU+FX+`uniform sampler2D uMap;
vec3 env(vec3 d){vec2 u=vec2(atan(d.x,-d.z)/6.28318+.5,clamp(asin(clamp(d.y,-1.,1.))/1.92+.18,.002,.998));vec3 c=texture2D(uMap,u).rgb;return c*c;}
vec3 wet(vec3 b,vec3 N,vec3 W,float g){vec3 E=normalize(cameraPosition-W),K=normalize(vec3(.35,.75,.62));if(dot(N,E)<0.)N=-N;float f=dot(N,K)*.5+.5,bk=pow(max(0.,dot(N,vec3(0.,.35,-.93))),1.5),fr=pow(1.-max(0.,dot(N,E)),3.);
 vec3 c=b*(mix(uB,vec3(1.),.7)*f*f*.95+uA*bk*.9+.10*uC+.07);c+=g*(vec3(pow(max(0.,dot(N,normalize(K+E))),80.)*1.5)+env(reflect(-E,N))*(.18+1.3*fr))+mix(b,vec3(1.),.25)*fr*(.25+.35*g);return c*(.8+.3*uBeat)*mix(.2,1.,uLit);}
/* slime comes in sweetshop colours: pink, orange, violet */vec3 candy(float x){float t=fract(x)*3.;vec3 a=vec3(1.,.22,.58),b=vec3(1.,.55,.16),c=vec3(.62,.30,1.);return t<1.?mix(a,b,t):t<2.?mix(b,c,t-1.):mix(c,a,t-2.);}
vec3 hue(float x){return .5+.5*cos(6.2832*(x+vec3(0.,.33,.67)));}
`;
export const OUT='\n#include <colorspace_fragment>\n';
export function sm(vs,fs,u={},o={}){return new T.ShaderMaterial({uniforms:{...LX,uMap:SKY,...u},vertexShader:vs,fragmentShader:WET+fs,...o})}
export const GLOW={transparent:true,depthWrite:false,blending:T.AdditiveBlending};
/* many copies of one shape */
export function many(g,n,at){const b=new T.InstancedBufferGeometry();b.index=g.index;for(const k in g.attributes)b.setAttribute(k,g.attributes[k]);for(const k in at)b.setAttribute(k,new T.InstancedBufferAttribute(at[k],at[k].length/n));b.instanceCount=n;return b}
export function add(S,g,m,order=0){const o=new T.Mesh(g,m);o.frustumCulled=false;o.visible=false;o.renderOrder=order;S.add(o);return o}
export const ball=(d=1)=>{const g=new T.IcosahedronGeometry(1,d);return smooth(g)};
/* icosahedrons come faceted: point every normal straight out */
function smooth(g){const p=g.attributes.position,n=new Float32Array(p.count*3);for(let i=0;i<p.count;i++){const v=V().fromBufferAttribute(p,i).normalize();n.set([v.x,v.y,v.z],i*3)}g.setAttribute('normal',new T.BufferAttribute(n,3));g.deleteAttribute('uv');/* share corners */const M=new Map(),P=[],N=[],I=[];for(let i=0;i<p.count;i++){const k=[p.getX(i),p.getY(i),p.getZ(i)].map(x=>Math.round(x*1e4)).join();if(!M.has(k)){M.set(k,P.length/3);P.push(p.getX(i),p.getY(i),p.getZ(i));N.push(n[i*3],n[i*3+1],n[i*3+2])}I.push(M.get(k))}const o=new T.BufferGeometry();o.setAttribute('position',new T.Float32BufferAttribute(P,3));o.setAttribute('normal',new T.Float32BufferAttribute(N,3));o.setIndex(I);return o}
/* ---------- the tube ---------- its middle runs through NP points (x, y, z, how thick) that the page moves each frame */
export const NP=20;
const TV=`uniform vec4 uP[${NP}];uniform vec3 uUp;uniform vec2 uWd;uniform float uLump,uT,uLen,uBulb;varying vec3 vN,vW;varying vec2 vS;varying float vR;
vec4 P(float s){float f=clamp(s,0.,1.)*float(${NP-1});int i=int(min(floor(f),${NP-2}.));float t=f-float(i);vec4 a=uP[max(i-1,0)],b=uP[i],c=uP[i+1],d=uP[min(i+2,${NP-1})];return .5*(2.*b+(c-a)*t+(2.*a-5.*b+4.*c-d)*t*t+(3.*b-a-3.*c+d)*t*t*t);}
void main(){float s=position.z;vec4 c=P(s);vec3 t=normalize(P(s+.012).xyz-P(s-.012).xyz+vec3(1e-5)),x=normalize(cross(t,uUp)),y=cross(x,t);float r=max(0.,c.w),d=(1.-s)*uLen,k=0.;/* the end is round: a cap as wide as the tube, or a fat drop */if(uBulb>0.){float q=uBulb-d,b=sqrt(max(0.,uBulb*uBulb-q*q));if(d<uBulb){r=b;k=q/uBulb;}else if(b>r){r=b;k=q/uBulb;}}else if(d<r){k=1.-d/r;r=sqrt(max(0.,r*r-(r-d)*(r-d)));}r*=1.+uLump*(.6*sin(s*46.-uT*17.+position.x*2.)+.4*sin(s*83.-uT*23.+position.y*3.));vec3 o=x*position.x*uWd.x+y*position.y*uWd.y;vec3 w=c.xyz+o*r;vN=normalize(normalize(x*position.x/uWd.x+y*position.y/uWd.y)*sqrt(max(0.,1.-k*k))+t*k);vW=w;vS=vec2(position.y,s);vR=position.x;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`;
export class Tube{
 constructor(S,frag,o={}){const n=o.n||10,m=o.seg||54,P=[],I=[];/* rings crowd up at the tip, so it can be round */const at=i=>{const q=i/m,a=o.tail?.6:.78,b=1-(o.tail||.07);return o.sharp?q:q<a?q/a*b:b+(1-b)*Math.sin((q-a)/(1-a)*Math.PI/2)};for(let i=0;i<=m;i++)for(let k=0;k<n;k++){const a=k/n*6.28318;P.push(Math.cos(a),Math.sin(a),at(i))}for(let i=0;i<m;i++)for(let k=0;k<n;k++){const a=i*n+k,b=i*n+(k+1)%n;I.push(a,b,a+n,b,b+n,a+n)}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setIndex(I);this.p=Array.from({length:NP},()=>new T.Vector4());this.u={uP:{value:this.p},uUp:{value:V(0,1,0)},uWd:{value:new T.Vector2(o.w||1,o.h||1)},uLump:{value:o.lump||0},uCol:{value:new T.Color(o.c??0xffffff)},uOn:{value:1},uLen:{value:1},uBulb:{value:0}};
  this.m=add(S,g,sm(TV,'uniform vec3 uCol;uniform float uOn;varying vec3 vN,vW;varying vec2 vS;varying float vR;void main(){vec3 N=normalize(vN);float s=vS.y;vec3 c;'+frag+'}',this.u,{side:T.DoubleSide,...(o.m||{})}),o.order||0)}
 /* f(s) gives [x,y,z,r]; the last stretch rounds off by itself */
 set(f){for(let i=0;i<NP;i++){const s=i/(NP-1),q=f(s);this.p[i].set(q[0],q[1],q[2],q[3])}let L=0;for(let i=1;i<NP;i++)L+=Math.hypot(this.p[i].x-this.p[i-1].x,this.p[i].y-this.p[i-1].y,this.p[i].z-this.p[i-1].z);this.u.uLen.value=L;this.m.visible=true}
 off(){this.m.visible=false}}
export const bez=(a,b,c,d,t)=>{const u=1-t,p=u*u*u,q=3*u*u*t,r=3*u*t*t,s=t*t*t;return[a.x*p+b.x*q+c.x*r+d.x*s,a.y*p+b.y*q+c.y*r+d.y*s,a.z*p+b.z*q+c.z*r+d.z*s]};
export const tip=()=>1;
