/* The look: a park poster left in the sun. Flat bands of light, violet shadows, printed texture, sea haze, neon after dark. */
import{SURF,Surf}from'../../shared/surf.js';
import * as THREE from 'three';
import {X0,Z0,X1,Z1,CELL,NX,NZ,SUN,BREAKS,clamp,lerp} from './layout.js';
export{THREE};
const F=v=>{const s=v.toFixed(4);return s.indexOf('.')<0?s+'.':s};
/* everything every material shares */
export const U={
 uT:{value:0},uSun:{value:new THREE.Vector3(...SUN)},uEye:{value:new THREE.Vector3()},
 uSky0:{value:new THREE.Color()},uSky1:{value:new THREE.Color()},uSky2:{value:new THREE.Color()},
 uFogA:{value:new THREE.Color()},uFogB:{value:new THREE.Color()},uShade:{value:new THREE.Color()},uLight:{value:new THREE.Color()},
 uDeep:{value:new THREE.Color()},uShal:{value:new THREE.Color()},
 uFog:{value:new THREE.Vector2(70,430)},uMap:{value:null},uDepth:{value:null},uNoise:{value:null},uWet:{value:0},uBow:{value:0},uP:{value:new THREE.Vector3()},uCut:{value:0},uDark:{value:0},uPa:{value:new THREE.Vector3()},uPb:{value:new THREE.Vector3()},uSea:{value:1},uCalm:{value:0},uStar:{value:0},uNight:{value:0},
 uSunV:{value:new THREE.Vector3(...SUN)},uSnowL:{value:9e3},uSurfK:{value:1},uTz:{value:0},uTn:{value:0},uTon:{value:0},uFlash:{value:0},uExpo:{value:null},uGrass:{value:new THREE.Color(1,1,1)},uLeaf0:{value:new THREE.Color()},uLeaf1:{value:new THREE.Color()},uBloom:{value:0},uLampP:{value:new THREE.Vector3()},uLampD:{value:new THREE.Vector3(0,0,-1)},uLampK:{value:0},
};
/* the red channel of that texture, read the way the graphics card reads it, so the game knows exactly where the snow is drawn */
export function noiseR(u,v){const S=256,d=noiseR.d,x=u*S-.5,y=v*S-.5,i=Math.floor(x),j=Math.floor(y),f=x-i,g=y-j,q=(a,b)=>d[((b&255)*256+(a&255))*4]/255;return lerp(lerp(q(i,j),q(i+1,j),f),lerp(q(i,j+1),q(i+1,j+1),f),g)}
export const snowEdge=(x,y,z)=>y+(noiseR(x*.013,z*.013)*.62+noiseR(x*.05,z*.05)*.38-.5)*26-U.uSnowL.value;
/* a small tiling texture: R soft blotches, G vertical strokes, B fine grain */
{const S=256,d=new Uint8Array(S*S*4),h=(x,y,p,s)=>{x=((x%p)+p)%p;y=((y%p)+p)%p;let n=x*374761393+y*668265263+s*144269;n=(n^(n>>>13))*1274126177;n=n^(n>>>16);return(n>>>0)/4294967296};
 const vn=(x,y,p,s)=>{const i=Math.floor(x),j=Math.floor(y),f=x-i,g=y-j,u=f*f*(3-2*f),v=g*g*(3-2*g);return lerp(lerp(h(i,j,p,s),h(i+1,j,p,s),u),lerp(h(i,j+1,p,s),h(i+1,j+1,p,s),u),v)};
 for(let y=0;y<S;y++)for(let x=0;x<S;x++){const u=x/S,v=y/S,k=(y*S+x)*4;
  const a=vn(u*8,v*8,8,1)*.55+vn(u*16,v*16,16,2)*.28+vn(u*32,v*32,32,3)*.17;
  const w=u+.018*Math.sin(v*6.283*2+1)+.01*Math.sin(v*6.283*5),b=vn(w*26+260,v*2,26,4)*.65+vn(w*52+520,v*5,52,5)*.35;
  d[k]=clamp((a-.5)*1.7+.5,0,1)*255;d[k+1]=clamp((b-.5)*1.7+.5,0,1)*255;d[k+2]=h(x,y,S,6)*255;d[k+3]=255}
 noiseR.d=d;const t=new THREE.DataTexture(d,S,S,THREE.RGBAFormat);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter;t.generateMipmaps=true;t.anisotropy=2;t.needsUpdate=true;U.uNoise.value=t}

const GU=`
uniform float uFlash,uDark,uSea,uCalm,uCut,uT,uWet,uBow,uStar,uNight,uSnowL,uBloom,uLampK;uniform vec3 uSunV,uGrass,uLeaf0,uLeaf1,uLampP,uLampD;uniform vec3 uSun,uSky0,uSky1,uSky2,uFogA,uFogB,uShade,uLight,uEye,uP;uniform vec2 uFog;uniform sampler2D uNoise;
`;
export const GLSL=GU+`/* haze: long and smooth, a little thicker in the valleys, thin around high ground so peaks stand clear. No steps: rings that crawl over the land with you are hard on the stomach */
vec3 mist(vec3 c,vec3 w){float d=distance(w,uEye);float f=smoothstep(uFog.x,uFog.y,d);
 float hi=smoothstep(26.,120.,w.y);f*=1.-.42*hi;f+=(1.-f)*.13*smoothstep(260.,900.,d)*(1.-smoothstep(0.,22.,w.y));
 return mix(c,mix(uFogA,uFogB,clamp(d/uFog.y,0.,1.)*(1.-.5*hi)),clamp(f,0.,1.));}
/* only when something really hides you (uCut, worked out in the game): it opens a wide slot along your route, behind and ahead, not a hole round you */
uniform vec3 uPa,uPb;
/* how far a point sits from the way you came and the way you can go, as seen from the eye; 99 if it hides none of it */
float along(vec3 A,vec3 B,vec3 d,float L,float y,float lift){vec3 u=B-A,r=uEye-A,up=u-d*dot(u,d),rp=r-d*dot(r,d);float s=clamp(dot(rp,up)/max(dot(up,up),1e-4),0.,1.);vec3 Q=A+u*s;return L<dot(Q-uEye,d)-1.2&&y>Q.y+lift?length(rp-up*s):99.;}
float way(vec3 w,float lift){vec3 d=w-uEye;float L=length(d);d/=L;return min(along(uP+vec3(0.,1.,0.),uPa,d,L,w.y,lift),along(uP+vec3(0.,1.,0.),uPb,d,L,w.y,lift));}
void peek(vec3 w){if(uCut>.05){float q=way(w,.45)/uCut;if(q<1.&&q<.80+.20*fract(52.98*fract(dot(floor(gl_FragCoord.xy*.5),vec2(.0671,.00584)))))discard;}}
/* the snow line: everything above it is white, along a ragged edge. It slides up and down the mountains with the seasons */
float snowK(vec3 w){if(w.y<uSnowL-20.)return 0.;return smoothstep(-2.,2.,w.y+(textureLod(uNoise,w.xz*.013,0.).r*.62+textureLod(uNoise,w.xz*.05,0.).r*.38-.5)*26.-uSnowL);}
/* headlights after dark: a warm pool on the ground ahead */
vec3 torch(vec3 c,vec3 w,vec3 n){if(uLampK<.02)return vec3(0.);vec3 d=w-uLampP;float L=length(d);if(L>64.)return vec3(0.);d/=max(L,.01);float k=smoothstep(.80,.93,dot(d,uLampD))*(1.-smoothstep(16.,62.,L))*smoothstep(1.,4.,L)*(.35+.65*max(0.,dot(n,-d)*2.));return min(c,vec3(.62))*vec3(1.30,1.10,.76)*k*uLampK;}
/* light in three flat bands; shade is a wash of cool ink */
vec3 lit(vec3 c,float ndl,float sh){float l=ndl*(1.-sh);float w=.03+fwidth(l)*.7;
 float a=smoothstep(.10-w,.10+w,l),b=smoothstep(.52-w,.52+w,l);
 vec3 s=c*uShade*1.18+uShade*.035,m=c*.90*mix(vec3(1.),uLight,.55),h=c*uLight*1.10+vec3(.012);
 return mix(mix(s,m,a),h,b);}
`;
const defs=o=>Object.assign({},o);
const VERT=`
${GU}
#ifdef LEAF
attribute vec4 color;varying float vL;
#else
attribute vec3 color;
#endif
varying vec3 vC,vW,vN;
#ifdef RIG
 attribute float part;uniform mat4 uB[16];
#endif
#ifdef HULL
 uniform float uHull;
#endif
#ifdef SWAY
 varying float vS;
#endif
void main(){vC=color.rgb;
#ifdef LEAF
 vL=color.a;
#endif
vec4 p=vec4(position,1.);vec3 n=normal;
 #ifdef RIG
  mat4 b=uB[int(part+.5)];p=b*p;n=mat3(b)*n;
 #endif
 #ifdef USE_INSTANCING
  mat4 im=instanceMatrix;p=im*p;n=mat3(im)*n;
  #ifdef USE_INSTANCING_COLOR
   vC*=instanceColor;
  #endif
 #endif
 #ifdef HULL
  p.xyz+=normalize(n)*uHull;
 #endif
 vec4 w=modelMatrix*p;
 #ifdef SWAY
  float hh=max(0.,position.y);w.xz+=vec2(sin(uT*1.3+w.x*.21+w.z*.13),cos(uT*1.1+w.z*.19))*hh*hh*.0011*(1.+uWet*1.4);vS=0.;
 #endif
 #ifdef LEAF
  /* alpha marks the tips: sawgrass leans away as you come through, palms nod in the breeze */
  if(vL<.6&&vL>.02){vec2 dd=w.xz-uP.xz;float q=length(dd),k=(1.-smoothstep(1.2,4.6,q))*step(uP.y,w.y+1.5);w.xz+=dd/max(q,.1)*k*2.1;w.y-=k*1.25;w.xz+=vec2(sin(uT*1.4+w.x*.18+w.z*.11),cos(uT*1.1+w.z*.16))*.16;}
  else if(vL>.6&&vL<.9)w.xyz+=vec3(sin(uT*1.1+w.x*.09+w.z*.07),.35*sin(uT*1.7+w.x*.3),cos(uT*.9+w.z*.08))*.13;
 #endif
 vW=w.xyz;vN=normalize(mat3(modelMatrix)*n);gl_Position=projectionMatrix*viewMatrix*w;}`;
const FRAG=`
${GLSL}
varying vec3 vC,vW,vN;
#ifdef SWAY
 varying float vS;
#endif
#ifdef LEAF
 varying float vL;
#endif
uniform float uGlow;uniform vec3 uTint;
void main(){vec3 n=normalize(vN);
 #ifdef CUT
  peek(vW);
  #ifdef LENS
  /* a branch right on the lens is dropped */
  if(vW.y>uP.y+1.&&distance(vW,uEye)<min(6.5,distance(uP,uEye)*.42))discard;
  #endif
 #endif
 #ifdef HULL
  gl_FragColor=vec4(mist(uShade*.30,vW),1.);
 #else
 vec3 c=vC*uTint;float l=dot(n,uSun);
 #ifdef LEAF
  
 #endif
 #ifdef SNOWY
  {float sk=snowK(vW);if(sk>0.){
  #ifdef LEAF
   sk*=smoothstep(.50,.56,n.y*.55+texture2D(uNoise,vec2(vW.x+vW.z,vW.y*1.6)*.045).r*.62);
  #else
   sk*=smoothstep(.12,.42,n.y);
  #endif
  c=mix(c,vec3(.89,.92,.97)*mix(1.,.74,uNight),sk);}}
 #endif
 #ifdef STONE
  float st=texture2D(uNoise,vec2((vW.x+vW.z)*.006,vW.y*.11)).r;c*=mix(.90,1.05,smoothstep(.46,.52,st));
 #endif
 vec3 o=lit(c,l,0.);
 #ifdef RIG
  vec3 v=normalize(uEye-vW);float r=1.-max(dot(n,v),0.);o+=uLight*.16*smoothstep(.62,.72,r)*step(0.,l+.35);
 #endif
 o+=torch(c,vW,n);
 o=mix(o,vC*1.05,uGlow);
 gl_FragColor=vec4(mist(o,vW),1.);
 #endif
}`;
export function ink(o={}){const u=Object.assign({},U,{uGlow:{value:o.glow||0},uTint:{value:new THREE.Color(1,1,1)}}),d={};
 if(o.rig){d.RIG=1;u.uB={value:o.rig}}if(o.hull){d.HULL=1;u.uHull={value:o.hull}}if(o.sway)d.SWAY=1;if(o.stone)d.STONE=1;if(o.cut)d.CUT=1;if(o.lens)d.LENS=1;if(o.leaf)d.LEAF=1;if(o.snowy)d.SNOWY=1;
 return new THREE.ShaderMaterial({uniforms:u,defines:d,vertexShader:VERT,fragmentShader:FRAG,side:o.hull?THREE.BackSide:o.double?THREE.DoubleSide:THREE.FrontSide})}

/* ---------- the land ---------- */
export const landMat=()=>new THREE.ShaderMaterial({uniforms:U,vertexShader:`${GU}
attribute vec3 color;attribute vec4 kind;varying vec3 vC,vW,vN,vQ;varying float vK;
void main(){vC=color;vK=kind.x;vQ=kind.yzw*.01;vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vN=normal;gl_Position=projectionMatrix*viewMatrix*w;}`,fragmentShader:`${GLSL}
uniform sampler2D uMap;varying vec3 vC,vW,vN,vQ;varying float vK;
float h21(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
/* broken, tapering cracks: one every so many metres across, in lengths up the face */
float seam(float x,float y,float gap,float len,float many,float fw){float p=x/gap,id=floor(p+.5),dx=abs(p-id)*gap,q=(y+h21(vec2(id,1.7))*len*3.)/len,f=fract(q),on=step(many,h21(vec2(id,floor(q))));
 float w=(.14+.26*h21(vec2(id,floor(q)+9.)))*smoothstep(0.,.3,f)*(1.-smoothstep(.7,1.,f));return on*(1.-smoothstep(w,w+fw*1.2+.02,dx))*step(.01,w);}
void main(){peek(vW);vec3 n=normalize(vN);vec3 c=vC;vec3 m=texture2D(uMap,(vW.xz-vec2(${F(X0)},${F(Z0)}))/vec2(${F(X1-X0)},${F(Z1-Z0)})).rgb;
 float d=distance(vW,uEye),near=1.-smoothstep(120.,260.,d);
 float steep=1.-smoothstep(.52,.70,n.y),sm0=smoothstep(.36,.58,n.y+(texture2D(uNoise,vW.xz*.09).r-.5)*.2),snow=max(vQ.y,snowK(vW))*sm0;snow=smoothstep(.35,.62,snow);
 c*=mix(vec3(1.),uGrass,vQ.x);c=mix(c,mix(vec3(.80,.86,.95),vec3(.885,.91,.955),smoothstep(.40,.60,texture2D(uNoise,vW.xz*vec2(.012,.021)).r))*mix(1.,.74,uNight),snow);
 /* printed ground: two tones of the same ink */
 float a=texture2D(uNoise,vW.xz*.021).r,b=texture2D(uNoise,vW.xz*.093).r,e=.02+fwidth(a)*1.2;
 float pat=smoothstep(.50-e,.50+e,a*.55+b*.45);
 c*=mix(mix(.90,1.045,pat),mix(.985,1.01,pat),snow);
 float tuft=texture2D(uNoise,vW.xz*vec2(.23,.31)).g;c*=1.-.10*near*(1.-snow)*(1.-steep)*smoothstep(.62,.68,tuft);
 /* wildflowers, in drifts, for as long as they last */
 if(uBloom>.02&&vQ.x>.8&&d<90.){vec2 q=vW.xz*1.35,iq=floor(q);float r1=h21(iq),dr=smoothstep(.46,.60,texture2D(uNoise,vW.xz*.017+.3).r);vec2 o=vec2(h21(iq+3.1),h21(iq+7.7))*.6+.2;float fl=step(1.-.42*uBloom*dr,r1)*(1.-smoothstep(.13,.17+fwidth(q.x),length(fract(q)-o)))*(1.-smoothstep(40.,90.,d));float kd=fract(r1*37.);c=mix(c,kd<.45?vec3(1.,.83,.24):kd<.8?vec3(.52,.42,.86):vec3(.98,.98,.94),fl*(1.-snow)*step(.8,n.y));}
 /* rock faces: columns and ledges */
 if(steep>.01){bool sd=abs(n.x)>abs(n.z);vec2 uv=sd?vW.zy:vW.xy,gx=sd?dFdx(vW).zy:dFdx(vW).xy,gy=sd?dFdy(vW).zy:dFdy(vW).xy;float fx=abs(gx.x)+abs(gy.x);
  float wob=textureGrad(uNoise,uv*.011,gx*.011,gy*.011).r,col=textureGrad(uNoise,vec2(uv.x*.019+wob*.10,uv.y*.0065),gx*vec2(.019,.0065),gy*vec2(.019,.0065)).g,led=textureGrad(uNoise,vec2(uv.x*.005,uv.y*.030+.3+wob*.06),gx*vec2(.005,.030),gy*vec2(.005,.030)).r,pat2=textureGrad(uNoise,uv*.0052+.37,gx*.0052,gy*.0052).r,fw=.02+fx*.12;
  vec3 r=c*mix(.87,1.07,smoothstep(.48-fw,.48+fw,col));r=mix(r,r*vec3(1.04,1.0,.95),smoothstep(.50,.56,pat2));r=mix(r,r*vec3(.90,.95,1.06),1.-smoothstep(.40,.46,pat2));r*=mix(1.,.90,smoothstep(.62,.66,led));r=mix(r,r*1.10+.025,smoothstep(.73,.78,col)*.6);
  /* black water streaks, cracks to jam a hand in, broken ledges and grain you only see up close */
  float fine=1.-smoothstep(mix(130.,60.,uCalm),mix(260.,130.,uCalm),d),kn=textureGrad(uNoise,uv*.063,gx*.063,gy*.063).g;
  float st=textureGrad(uNoise,vec2(uv.x*.050+wob*.03,uv.y*.0021+.2),gx*vec2(.050,.0021),gy*vec2(.050,.0021)).g;r*=1.-.17*smoothstep(.64,.72,st)*smoothstep(12.,70.,vW.y);
  if(fine>.01){
  float jag=(kn-.5)*1.5+(textureGrad(uNoise,uv*.11,gx*.11,gy*.11).g-.5)*.5;
  float crack=max(seam(uv.x+jag+uv.y*.07,uv.y,5.2,13.,.40,fx),seam(uv.x*.62+uv.y*.78+jag*.6,uv.y-uv.x*.5,12.,17.,.68,fx)*.8)*fine;r=mix(r,r*vec3(.52,.51,.63),crack);
  float ly=(uv.y+wob*4.+kn*.9)/8.5,f=fract(ly),lw=(abs(gx.y)+abs(gy.y))/8.5+.008,on=smoothstep(.47,.55,textureGrad(uNoise,vec2(uv.x*.021,floor(ly)*.137),vec2(gx.x*.021,0.),vec2(gy.x*.021,0.)).r)*fine;
  r=mix(r,r*1.16+.035,on*(1.-smoothstep(.085-lw,.085+lw,f)));r=mix(r,r*vec3(.66,.65,.80),on*smoothstep(.80-lw,.80+lw,f)*.85);
  }
  /* snow holds on the ledges */
  {float sk=max(snowK(vW),vQ.y);r=mix(r,vec3(.93,.95,1.),sk*smoothstep(.56,.62,led+(kn-.5)*.3+n.y*.35)*.85);}
  c=mix(c,r,steep*(1.-snow)*(1.-vQ.z*.7));}
 /* polished granite: grey and cream ribbons that follow the curve, so a wave rock reads as something to ride */
 if(vQ.z>.02&&snow<.98){float w0=texture2D(uNoise,vW.xz*.011).r,w1=texture2D(uNoise,vW.xz*.037).r,sy=vW.y+(w0-.5)*8.+(w1-.5)*1.5+vW.x*.045-vW.z*.03,q=sy*1.25,e=fwidth(q);float id=floor(q),tn=fract(sin(id*12.9)*437.5),ft=smoothstep(.5-e,.5+e,abs(fract(q)-.5)*2.);
  vec3 k=mix(c*vec3(1.10,1.09,1.07)+.02,c*vec3(.88,.89,.93),step(.50,tn));k=mix(k,c*vec3(.97,.89,.82),step(.84,tn));k=mix(k,min(k*1.07+.03,vec3(1.)),ft*.5);c=mix(c,mix(k,c,smoothstep(.35,1.1,e)),vQ.z*(1.-snow));}
 /* the frozen lake: black cracks under blowing snow */
 if(vK>8.6&&vK<9.4){float wn=texture2D(uNoise,vW.xz*.03).r*1.6,cr=max(seam(vW.x+wn*9.,vW.z,7.,26.,.25,fwidth(vW.x)),seam(vW.z+wn*8.,vW.x,9.,30.,.35,fwidth(vW.z)));c=mix(c,vec3(.50,.70,.80),cr*.75);c=mix(c,vec3(.96,.98,1.),smoothstep(.56,.64,texture2D(uNoise,vW.xz*vec2(.02,.05)).r)*.8);}
 /* roads and trails, drawn from the map */
 float rd=(1.-m.g)*10.,w=.10+fwidth(rd);float road=(1.-smoothstep(4.1-w,4.1+w,rd))*(1.-steep*.8)*(1.-step(11.5,vK));
 float path=(1.-step(11.5,vK))*(1.-road)*smoothstep(.56,.66,m.b)*(1.-smoothstep(.30,.42,m.g))*1.;
 c=mix(c,mix(vec3(.98,.86,.66),vec3(.86,.89,.95),snow)*mix(.93,1.05,pat),path*.9*(1.-vQ.z*.75)*(1.-steep));
 if(road>0.){vec3 t=mix(vec3(.335,.315,.39),vec3(.385,.36,.43),pat);
  {float bk=max(snowK(vW),vQ.y);t=mix(t,vec3(.92,.94,.98),bk*smoothstep(3.7,4.0,rd+(b-.5)*.8));t=mix(t,t*1.25+.05,bk*.5*pat);}
  float hw=smoothstep(.30,.42,m.b);t=mix(t,vec3(.95,.90,.78),hw*(1.-smoothstep(.10,.10+w,abs(rd-3.55))));
  t=mix(t,vec3(1.,.77,.27),smoothstep(.72,.80,m.b)*(1.-smoothstep(.16,.16+w,rd)));c=mix(c,t,road);}
 else if(vK>3.9&&vK<4.1){vec2 g=abs(fract(vW.xz*.5)-.5);float jn=smoothstep(.47-fwidth(vW.x)*.5,.49,max(g.x,g.y));c*=1.-.10*jn*near;}
 float puddle=uWet*smoothstep(.62,.66,b)*smoothstep(.93,.97,n.y)*(1.-snow);
 float sh=smoothstep(.34,.60,m.r)*(1.-step(11.5,vK));vec3 o=lit(c,dot(n,uSun),sh)+torch(c,vW,n);
 o=mix(o,uSky1*.92,puddle*.55);
 gl_FragColor=vec4(mist(o,vW),1.);}`});

/* ---------- water: cut-paper waves, foam rings along the shore ---------- */
/* Three kinds of water. The bays, rivers and glades lie nearly flat. The open sea gets long swells in sets, and big sets on top (surf).
   And along two beaches the swell stands up on the sand and breaks: crests march in, steepen, throw a lip that peels along the coast, and crumble to white water.
   brk() and brkAt() are the same sum in GLSL and in the game, so you always ride the wave you see. Change them together. */
export const surf=Surf(THREE,U,{H:4.6});
export const BK={L:60,C:8.2,H:5.2};
const E_=BREAKS.east,G_=BREAKS.gulf;
export const WAVE=SURF+`
uniform float uSurfK,uTz,uTn,uTon;uniform sampler2D uDepth;
float dep(vec2 p){if(p.x<${F(X0)}||p.x>${F(X1)}||p.y<${F(Z0)}||p.y>${F(Z1)})return 8.;return (texture2D(uDepth,((p-vec2(${F(X0)},${F(Z0)}))/${F(CELL)}+.5)/vec2(${F(NX+1)},${F(NZ+1)})).r-.3333)*12.;}
float expo(vec2 p){return texture2D(uDepth,((p-vec2(${F(X0)},${F(Z0)}))/${F(CELL)}+.5)/vec2(${F(NX+1)},${F(NZ+1)})).g;}
float pk(float s){s=.5+.5*s;return s*s;}
/* what the last call found: metres behind the crest, how far broken (0 pitching, 1 all white), height, which crest, how far out that crest is */
float bS,bB,bA,bN,bD,bZ,bWf,bWb;
float brkZ(float x,float z){return x>0.?smoothstep(${F(E_.z0-40)},${F(E_.z0+8)},z)*(1.-smoothstep(${F(E_.z1-18)},${F(E_.z1+30)},z))*${F(E_.k)}:smoothstep(${F(G_.z0-36)},${F(G_.z0+10)},z)*(1.-smoothstep(${F(G_.z1-14)},${F(G_.z1+32)},z))*${F(G_.k)};}
void brkC(float n,float dn,float z,float zk){bN=n;bD=dn;bZ=zk;float H=${F(BK.H)}*zk*uSurfK*uSea*(.66+.34*sin(n*1.7)*sin(n*.61+1.));
 float db=58.+22.*sin(z*.026+n*2.4)+7.*sin(z*.061+n);bB=(db-dn)/34.;bA=H*mix(.28,1.,smoothstep(200.,85.,dn))*(1.-.62*smoothstep(.6,1.35,bB))*smoothstep(1.,22.,dn);
 bWf=mix(mix(11.,2.2,smoothstep(-1.3,.1,bB)),3.8,smoothstep(.6,1.1,bB));bWb=mix(13.,8.,smoothstep(-1.,.5,bB));}
float brkY(float s){float w=s<0.?bWf:bWb,q=s/w,u=(s+bWf*2.2)/(bWf*1.2);return bA*(exp(-q*q)-.10*exp(-u*u));}
float brk(vec2 p,float t){bZ=0.;bA=0.;bB=-9.;bS=99.;float d=p.x>0.?p.x-${F(E_.x)}:${F(G_.x)}-p.x;if(d<0.||d>235.)return 0.;float zk=brkZ(p.x,p.y);if(zk*uSurfK<.02)return 0.;
 float q=(d+${F(BK.C)}*t)/${F(BK.L)},n=floor(q+.5);bS=(q-n)*${F(BK.L)};brkC(n,d-bS,p.y,zk);return brkY(bS);}
float wv0(vec2 p,float t){float l=expo(p);
 float r=.030*sin(p.x*.62+sin(p.y*.21)*1.3-t*1.25)+.018*sin(p.x*.27-p.y*.55+t*.9);if(l<.004)return r;
 float set=.45+.85*pk(sin(t*.19+p.x*.006)),cr=smoothstep(.35,.9,sin(t*.13));
 float s=1.35*set*pk(sin(p.x*.125+sin(p.y*.035)*.8+t*1.15))+1.45*cr*pk(sin(p.x*.055+p.y*.115-t*1.0))+.10*sin(p.x*.5-p.y*.3-t*1.7);s*=mix(1.,uSurfK,.6);
 vec2 q=surf(p);float dq=p.x>0.?p.x-${F(E_.x)}:${F(G_.x)}-p.x;s=s*(1.-.8*q.y)*(1.-.85*min(1.,brkZ(p.x,p.y)*2.)*(1.-smoothstep(150.,260.,dq)))+q.x;return mix(r,s,l);}
float wv(vec2 p,float t){return wv0(p,t)*uSea;}
/* everything together, as drawn */
float seaH(vec2 p,float t,float far){float e=dep(p);return (wv(p,t)*smoothstep(0.,3.,e)+brk(p,t)*smoothstep(0.,.7,e))*far;}`;
const pk=s=>{s=.5+.5*s;return s*s},ss=(a,b,v)=>{const t=clamp((v-a)/(b-a),0,1);return t*t*(3-2*t)};
export const crossNow=t=>ss(.35,.9,Math.sin(t*.13));
/* a headset gets gentler water: the game sets this and the shader together */
export const swell={k:1};
const EX={v:null};export const setExpo=(v)=>EX.v=v;
export const openAt=(x,z)=>{const d=EX.v,W=NX+1;if(!d)return 0;const u=clamp((x-X0)/CELL,0,NX-.001),v=clamp((z-Z0)/CELL,0,NZ-.001),i=u|0,j=v|0,f=u-i,g=v-j,a=j*W+i;return lerp(lerp(d[a],d[a+1],f),lerp(d[a+W],d[a+W+1],f),g)};
const brkZ=(x,z)=>x>0?ss(E_.z0-40,E_.z0+8,z)*(1-ss(E_.z1-18,E_.z1+30,z))*E_.k:ss(G_.z0-36,G_.z0+10,z)*(1-ss(G_.z1-14,G_.z1+32,z))*G_.k;
/* the breaking wave at a point, or null: y height, s metres behind the crest (minus is in front), b how far broken, A its height, n which one */
const BO={};export function brkAt(x,z,t){const d=x>0?x-E_.x:G_.x-x;if(d<0||d>235)return null;const zk=brkZ(x,z),K=U.uSurfK.value;if(zk*K<.02)return null;
 const q=(d+BK.C*t)/BK.L,n=Math.floor(q+.5),s=(q-n)*BK.L,dn=d-s,H=BK.H*zk*K*swell.k*(.66+.34*Math.sin(n*1.7)*Math.sin(n*.61+1)),db=58+22*Math.sin(z*.026+n*2.4)+7*Math.sin(z*.061+n),b=(db-dn)/34,A=H*lerp(.28,1,ss(200,85,dn))*(1-.62*ss(.6,1.35,b))*ss(1,22,dn);
 const wf=lerp(lerp(11,2.2,ss(-1.3,.1,b)),3.8,ss(.6,1.1,b)),wb=lerp(13,8,ss(-1,.5,b)),u=s/(s<0?wf:wb),w=(s+wf*2.2)/(wf*1.2);BO.y=A*(Math.exp(-u*u)-.10*Math.exp(-w*w));BO.s=s;BO.b=b;BO.A=A;BO.n=n;BO.d=d;BO.dn=dn;BO.e=x>0?1:-1;BO.wf=wf;return BO}
/* dep: metres of water here */
export const waveAt=(x,z,t,dep=8)=>{const b=brkAt(x,z,t);return wave0(x,z,t)*swell.k*ss(0,3,dep)+(b?b.y*ss(0,.7,dep):0)};
function wave0(x,z,t){const l=openAt(x,z),r=.030*Math.sin(x*.62+Math.sin(z*.21)*1.3-t*1.25)+.018*Math.sin(x*.27-z*.55+t*.9);if(l<.004)return r;
 const set=.45+.85*pk(Math.sin(t*.19+x*.006));let s=1.35*set*pk(Math.sin(x*.125+Math.sin(z*.035)*.8+t*1.15))+1.45*crossNow(t)*pk(Math.sin(x*.055+z*.115-t*1.0))+.10*Math.sin(x*.5-z*.3-t*1.7);s*=lerp(1,U.uSurfK.value,.6);const q=surf.at(x,z),dq=x>0?x-E_.x:G_.x-x;s=s*(1-.8*surf.k)*(1-.85*Math.min(1,brkZ(x,z)*2)*(1-ss(150,260,dq)))+q;return r+(s-r)*l}
export const waterMat=(still)=>new THREE.ShaderMaterial({uniforms:Object.assign({},U,{uC:{value:new THREE.Vector2()}}),transparent:true,depthWrite:true,vertexShader:`${GU}${WAVE}
uniform vec2 uC;varying vec3 vW;varying float vH,vFl;varying vec3 vN;attribute float flow;
void main(){vec4 w=modelMatrix*vec4(position,1.);float h=0.;vN=vec3(0.,1.,0.);
 ${still?'vFl=flow;':`vFl=0.;w.xz+=uC;float k=1.-smoothstep(118.,150.,distance(w.xz,uC));
 if(k>0.){h=seaH(w.xz,uT,k);float e=1.2;vN=normalize(vec3(seaH(w.xz-vec2(e,0.),uT,k)-seaH(w.xz+vec2(e,0.),uT,k),2.*e,seaH(w.xz-vec2(0.,e),uT,k)-seaH(w.xz+vec2(0.,e),uT,k)));}`}
 vH=h;w.y+=h;vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,fragmentShader:`${GLSL}
${WAVE}
uniform vec3 uDeep,uShal;varying vec3 vW;varying float vH,vFl;varying vec3 vN;
void main(){vec2 uv=(vW.xz-vec2(${F(X0)},${F(Z0)}))/vec2(${F(X1-X0)},${F(Z1-Z0)});float d=8.;if(uv.x>0.&&uv.x<1.&&uv.y>0.&&uv.y<1.)d=(texture2D(uDepth,((vW.xz-vec2(${F(X0)},${F(Z0)}))/${F(CELL)}+.5)/vec2(${F(NX+1)},${F(NZ+1)})).r-.3333)*12.;
 brk(vW.xz,uT);/* the ribbon draws the pitching part of the nearest waves, sharper than this mesh can */if(uTon>.5&&bZ>0.&&bB>.02&&bB<1.15&&bS>-8.2&&bS<4.2&&abs(vW.z-uTz)<106.&&abs(bN-uTn)<1.5&&bD>14.&&bA>.5)discard;
 float dist=distance(vW,uEye),near=1.-smoothstep(90.,240.,dist);
 /* one broad, quiet pattern that belongs to the place: everything in it drifts together, very slowly, and in a headset it does not drift at all.
    Layers sliding over each other look lively on a screen and make people queasy up close */
 vec2 wp=vW.xz-vec2(uT*.22,uT*.08)*(1.-uCalm)${still?'+vec2(0.,uT*vFl*2.2)*(1.-uCalm*.7)':''};
 float a=texture2D(uNoise,wp*vec2(.0075,.0150)).r,b=texture2D(uNoise,wp*vec2(.019,.036)).r;
 float t=clamp(d/6.,0.,1.);vec3 c=mix(uShal,uDeep,smoothstep(.0,1.,t));
 /* tone follows the waves in soft steps */
 float s=dot(normalize(vN),uSun)-uSun.y;float q=s*mix(1.7,1.1,uCalm)+(a*.65+b*.35-.5)*1.25+min(vH,2.)*.05;float e=fwidth(q)*1.5+mix(.035,.09,uCalm);
 c=mix(c,c*mix(.88,.93,uCalm),smoothstep(.16-e,.16+e,-q));c=mix(c,mix(c,uSky1,mix(.26,.15,uCalm)),smoothstep(.14-e,.14+e,q));
 vec3 v=normalize(uEye-vW);float fr=pow(1.-max(v.y,0.),4.);c=mix(c,uSky2,fr*.55);
 /* sun path: little cut-out dashes */
 float g=texture2D(uNoise,wp*vec2(.045,.17)).r;vec3 hv=normalize(v+uSun);float sp=smoothstep(.80,.97,hv.y);c=mix(c,vec3(1.,.97,.86),smoothstep(.80-.12*sp,.84-.12*sp,g)*(.03+.15*sp)*(1.-uCalm)*(1.-smoothstep(200.,420.,dist)));
 /* foam */
 float ring=sin(d*2.6-uT*.30*(1.-uCalm)+a*3.)*.5+.5;float fo=smoothstep(.72,.80,ring)*(1.-smoothstep(1.2,2.6,d));fo=fo*.55;fo=max(fo,(1.-smoothstep(.05,.16,d))*.8);
 float cr=smoothstep(2.8,3.1,vH-brkY(bS)*step(.01,bA)-uSetB.w*(uSetB.x*uSea*.76-2.8)+(b-.5)*1.7)*step(.8,d);fo=max(fo,cr*mix(.7,.45,uCalm));
 /* white water: thick right behind the broken front, then trailing away in torn lace */
 if(bA>.12){float w1=smoothstep(.30,.75,bB)*smoothstep(-bWf*1.5,-bWf*.7,bS)*(1.-smoothstep(3.,24.,bS)),n1=texture2D(uNoise,vW.xz*vec2(.055,.05)+vec2(0.,bN*.37)).r,n2=texture2D(uNoise,vW.xz*vec2(.16,.13)).r;fo=max(fo,smoothstep(.64-.36*w1*smoothstep(26.,2.,bS),.70-.34*w1*smoothstep(26.,2.,bS),n1*.55+n2*.45)*step(.02,w1));
  fo=max(fo,smoothstep(-.5,-.05,bB)*(1.-smoothstep(.5,1.6,abs(bS)))*.8*step(.8,bA));/* light comes through a wall of water standing up */c=mix(c,uShal*1.12,clamp(brkY(bS)/4.5,0.,1.)*smoothstep(-1.2,-.1,bB)*.65);}
 ${still?'float st=texture2D(uNoise,vec2(vW.x*.10,vW.z*.05-uT*vFl*.35*(1.-uCalm*.7))).g;fo=max(fo,smoothstep(.60,.66,st)*clamp(vFl,0.,1.)*.55);':''}
 /* moonlight, and snow light, come up off it */
 c=mix(c,vec3(.98,.98,.95)*mix(vec3(1.),uLight,.4),fo*.92);
 float al=mix(.42,.96,smoothstep(.0,4.6,d));al=mix(al,1.,max(fo,smoothstep(80.,160.,dist)));
 if(d<-.6)discard;
 c+=torch(c,vW,vec3(0.,1.,0.))*.5;gl_FragColor=vec4(mist(c,vW),al);}`});

/* ---------- the lip: a fine-grained strip laid along the nearest breaking crests. Half of it is the face, half the sheet that throws out over it ---------- */
export const tubeMat=()=>new THREE.ShaderMaterial({uniforms:U,transparent:true,depthWrite:true,side:THREE.DoubleSide,vertexShader:`${GU}${WAVE}
attribute vec4 aQ;varying float vOn;varying vec3 vW,vN;varying vec4 vQ;
void main(){float e=uP.x>0.?1.:-1.,z=uTz+aQ.x*106.,n=uTn+aQ.z,dn=n*${F(BK.L)}-${F(BK.C)}*uT,x0=e>0.?${F(E_.x)}:${F(G_.x)},zk=brkZ(e,z);brkC(n,dn,z,zk);float B=bB,A=bA;
 vec3 w;vec3 nn;vOn=uTon>.5&&B>.02&&B<1.15&&dn>14.&&A>.5?1.:0.;
 float p=smoothstep(.02,.5,B)*(1.-smoothstep(.9,1.15,B));
 if(aQ.w<.5){float s=aQ.y;vec2 q=vec2(x0+e*(dn+s),z);w=vec3(q.x,seaH(q,uT,1.)+.02,z);float h=.35;nn=normalize(vec3(seaH(q-vec2(h,0.),uT,1.)-seaH(q+vec2(h,0.),uT,1.),2.*h,seaH(q-vec2(0.,h),uT,1.)-seaH(q+vec2(0.,h),uT,1.)));vQ=vec4(clamp(w.y/max(A,.1),0.,1.),B,0.,s);}
 else{float th=aQ.y*p,s=-1.36*A*th;vec2 q=vec2(x0+e*(dn+s),z);float y=A*(1.+.30*th-1.24*th*th);w=vec3(q.x,y+.04+wv(vec2(x0+e*dn,z),uT)*.9,z);vec2 t2=vec2(-1.36,.30-2.48*th);t2=normalize(t2);nn=vec3(t2.y*e,-t2.x,0.);vQ=vec4(th,B,1.,aQ.y);w.x+=sin(z*1.7+n)*.12*aQ.y*e;w.y+=sin(z*2.9+uT*5.)*.10*aQ.y*p;}
 vW=w;vN=nn;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`,fragmentShader:`${GLSL}
${WAVE}
uniform vec3 uDeep,uShal;varying float vOn;varying vec3 vW,vN;varying vec4 vQ;
void main(){if(vOn<.5)discard;peek(vW);float d=distance(vW,uEye);vec3 n=normalize(vN);if(!gl_FrontFacing)n=-n;
 vec3 glow=mix(uShal*1.10,vec3(.80,1.,.86),.28);float lift=vQ.z>.5?1.:vQ.x;vec3 c=mix(mix(uDeep,uShal,.35),glow,smoothstep(.05,.95,lift));
 /* the foot of the face and the back of the wave melt into the sea around them */
 {float t=clamp(dep(vW.xz)/6.,0.,1.);vec3 sc=mix(uShal,uDeep,smoothstep(0.,1.,t));float ed=vQ.z>.5?0.:max(smoothstep(-3.6,-7.4,vQ.w),smoothstep(1.2,4.2,vQ.w));c=mix(c,sc,ed);lift=mix(lift,.0,ed);}
 float a=texture2D(uNoise,vec2(vW.z*.10,vQ.w*(vQ.z>.5?.16:.045)+uT*.10)).g,b=texture2D(uNoise,vec2(vW.z*.31+uT*.02,vQ.w*(vQ.z>.5?.35:.09)+uT*.22)).r;c*=mix(1.,mix(.86,1.08,smoothstep(.44,.56,a)),smoothstep(.0,.25,lift));
 float l=dot(n,uSun);c*=mix(.84,1.08,smoothstep(-.1,.5,l));c=mix(c,c*uLight,.35);
 float fo=vQ.z>.5?smoothstep(.72,.98,vQ.w+(b-.5)*.55)+smoothstep(.75,1.05,vQ.y)*smoothstep(.3,.6,b+vQ.w*.4):smoothstep(.62,.72,b)*.35*smoothstep(.1,.5,lift)+smoothstep(.45,.9,vQ.y)*smoothstep(.40,.60,b)+smoothstep(.9,.0,abs(vQ.w))*.6;
 c=mix(c,vec3(.98,.99,.96)*mix(vec3(1.),uLight,.4),clamp(fo,0.,1.)*.93);
 vec3 v=normalize(uEye-vW);c+=uLight*.20*smoothstep(.90,.97,dot(reflect(-v,n),uSun))*(1.-uNight);
 gl_FragColor=vec4(mist(c,vW),vQ.z>.5?mix(.80,.96,clamp(fo,0.,1.)):.97);}`});
/* ---------- waterfalls ---------- */
export const fallMat=()=>new THREE.ShaderMaterial({uniforms:U,transparent:true,depthWrite:false,side:THREE.DoubleSide,vertexShader:`${GU}
varying vec2 vU;varying vec3 vW;attribute float len;attribute vec3 aS;varying vec3 vS;varying float vL;void main(){vU=uv;vL=len;vS=aS;vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,fragmentShader:`${GLSL}
varying vec2 vU;varying vec3 vW,vS;varying float vL;
void main(){float x=abs(vU.x-.5)*2.;float y=vU.y*vL;float nx=vU.x*vS.x+vS.y,a=texture2D(uNoise,vec2(nx*.55,y*.010-uT*.32)).g,b=texture2D(uNoise,vec2(nx*1.3+.4,y*.022-uT*.55)).g;
 float k=a*.6+b*.4;float edge=smoothstep(1.,.72,x+(b-.5)*.7);
 vec3 c=mix(vec3(.60,.76,.82),vec3(.97,.99,.98),smoothstep(.40,.50,k));c=mix(c,vec3(.80,.90,.92),smoothstep(.60,.56,k)*.35);
 gl_FragColor=vec4(mist(c*mix(vec3(1.),uLight,.5),vW),edge*mix(.96,.80,vU.y)*smoothstep(.02,.55,vS.z+(k-.5)*.8*step(vS.z,.98)));}`});

/* ---------- sky: a poured gradient, flat cloud bars, paper ridges on the horizon ---------- */
export const sky=()=>{const m=new THREE.Mesh(new THREE.SphereGeometry(1,40,28),new THREE.ShaderMaterial({uniforms:U,side:THREE.BackSide,depthWrite:false,
 vertexShader:'varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.);gl_Position.z=gl_Position.w*.99999;}',
 fragmentShader:`${GLSL}varying vec3 v;
 void main(){vec3 n=normalize(v);float y=n.y;float a=atan(n.z,n.x);
  float g=clamp(y*1.55,0.,1.);float q=g*11.,e=fwidth(q)+.10;g=mix(g,(floor(q)+smoothstep(.5-e,.5+e,fract(q)))/11.,.75);
  vec3 c=mix(uSky2,uSky1,smoothstep(0.,.36,g));c=mix(c,uSky0,smoothstep(.30,.95,g));
  float s=dot(n,uSunV);c=mix(c,mix(uSky2,vec3(1.,.95,.80),.55),smoothstep(.930,.935,s)*.40*(1.-uWet)*(1.-uNight*.9));c=mix(c,mix(vec3(1.,.96,.84),vec3(.95,.96,1.),uNight),smoothstep(.9850,.9858,s)*(1.-uWet*.9));
  /* cloud bars */
  vec2 p=vec2(a/6.28319,y*3.1);float w=textureGrad(uNoise,p*vec2(2.,.95)+vec2(uT*.0011,.13),vec2(.002),vec2(.002)).r*.62+textureGrad(uNoise,p*vec2(5.,2.6)+vec2(uT*.0018,.4),vec2(.002),vec2(.002)).r*.38;
  float band=smoothstep(.02,.16,y)*(1.-smoothstep(.50,.80,y));float th=mix(.60,.44,uWet);float f=min(fwidth(w),.03)+.012;
  if(uNight>.2){vec2 sp=vec2(a*38.,y*46.),si=floor(sp);float sr=fract(sin(dot(si,vec2(41.3,289.1)))*4583.5);c=mix(c,vec3(1.,.97,.88),(uNight-.2)*1.25*step(.90,sr)*(1.-smoothstep(.03+.06*fract(sr*91.),.05+.08*fract(sr*91.),length(fract(sp)-.5)))*smoothstep(.06,.25,y));float mw=abs(dot(n,normalize(vec3(.45,.35,-.82)))),mn=texture2D(uNoise,n.xy*.9+n.z*.4).r;c+=vec3(.30,.27,.40)*uNight*smoothstep(.30,.0,mw+(mn-.5)*.34)*smoothstep(.02,.3,y);}
  vec3 lo=mix(uSky1,uSky2,.55)*mix(1.,.93,uWet),hi=mix(uSky2,vec3(1.),.55);
  band*=1.-uNight*.9;c=mix(c,lo,smoothstep(th-f,th+f,w)*band);c=mix(c,hi,smoothstep(th+.055-f,th+.055+f,w)*band*(1.-uWet*.75));
  /* the sea haze, then cumulus piled up out over the Gulf Stream */
  c=mix(c,uFogB,smoothstep(.11,.0,y));
  for(int i=0;i<2;i++){float k=float(i),q=a*(7.+k*5.)+k*2.3+uT*.0009*(1.+k),big=.5+.5*sin(a*3.+k*1.7)*sin(a*2.+2.+k),h0=.012+(.17-.07*k)*big*big,dm=abs(sin(q))*.6+abs(sin(q*2.+1.))*.28+abs(sin(q*5.+k))*.12;float top=h0*(.62+.5*dm),ef=.0025;
   float in_=smoothstep(top+ef,top-ef,y)*smoothstep(-.02,.012,y);vec2 cp=vec2(n.x*1.9-n.z*1.3,y*5.+n.z*.9);float sh=textureLod(uNoise,cp*.30+k*.3,1.).r*.6+(top-y)/max(h0,.02)*.25;
   vec3 cc=mix(mix(uSky2,vec3(1.),.45),mix(uFogA,uShade*1.7,.30),smoothstep(.42,.50,sh));cc=mix(cc,mix(uSky2,vec3(1.),.72),smoothstep(top-.010,top-.004,y)*.7);cc*=mix(1.,.42,uNight);c=mix(c,mix(cc,uFogB,smoothstep(.07,.004,y)),in_*.92*step(.03,h0));}
  c+=vec3(.75,.72,.95)*uFlash*smoothstep(.55,.0,y)*(.55+.45*sin(a*2.));
  if(uBow>0.){float o=dot(n,normalize(vec3(-uSun.x,-.30,-uSun.z)));float b=(o-.735)/.040;if(b>0.&&b<1.&&y>-.02){vec3 rc=clamp(vec3(1.6-abs(b-.02)*3.6,1.5-abs(b-.45)*4.2,1.6-abs(b-.92)*3.6),0.,1.);c=mix(c,rc*.55+c*.62,uBow*.55*smoothstep(0.,.12,b)*smoothstep(1.,.88,b));}}
  
  /* looking through a cut, what lies under the land is dark rock, not open sky */
  c=mix(c,uShade*vec3(.42,.26,.24),smoothstep(.01,-.05,n.y)*uDark);
  gl_FragColor=vec4(c,1.);}`}));m.frustumCulled=false;m.renderOrder=-10;return m};

/* ---------- building shapes ---------- */
const V=new THREE.Vector3(),NM=new THREE.Matrix3(),COL=new THREE.Color();
const cache={};const base=(k,f)=>cache[k]||(cache[k]=(()=>{const g=f();return g.index?g.toNonIndexed():g})());
export const rgb=c=>c instanceof THREE.Color?c:COL.setRGB((c>>16&255)/255,(c>>8&255)/255,(c&255)/255).clone();
/* Geo collects triangles with colours, all in one buffer. part() says which bone the next shapes hang on */
export class Geo{
 constructor(){this.p=[];this.n=[];this.c=[];this.b=[];this.k=0;this.m=new THREE.Matrix4();this.st=[]}
 part(k){this.k=k;return this}
 push(m){this.st.push(this.m.clone());this.m.multiply(m);return this}
 at(x,y,z,ry=0,rx=0,rz=0,s=1){return this.push(new THREE.Matrix4().compose(new THREE.Vector3(x,y,z),new THREE.Quaternion().setFromEuler(new THREE.Euler(rx,ry,rz,'YXZ')),typeof s==='number'?new THREE.Vector3(s,s,s):new THREE.Vector3(...s)))}
 pop(){this.m=this.st.pop();return this}
 add(g,color,m,flat){const c=rgb(color),M=m?this.m.clone().multiply(m):this.m,P=g.attributes.position,Q=g.attributes.normal;NM.getNormalMatrix(M);const flip=M.determinant()<0;
  for(let i=0;i<P.count;i+=3)for(let j=0;j<3;j++){const q=i+(flip?[0,2,1][j]:j);V.fromBufferAttribute(P,q).applyMatrix4(M);this.p.push(V.x,V.y,V.z);V.fromBufferAttribute(Q,q).applyMatrix3(NM).normalize();this.n.push(V.x,V.y,V.z);this.c.push(c.r,c.g,c.b);this.b.push(this.k)}return this}
 _t(x,y,z,sx,sy,sz,rx=0,ry=0,rz=0){return new THREE.Matrix4().compose(new THREE.Vector3(x,y,z),new THREE.Quaternion().setFromEuler(new THREE.Euler(rx,ry,rz,'YXZ')),new THREE.Vector3(sx,sy,sz))}
 box(w,h,d,c,x=0,y=0,z=0,rx=0,ry=0,rz=0){return this.add(base('box',()=>new THREE.BoxGeometry(1,1,1)),c,this._t(x,y,z,w,h,d,rx,ry,rz))}
 ball(r,c,x=0,y=0,z=0,sx=1,sy=1,sz=1,q=10){return this.add(base('s'+q,()=>new THREE.SphereGeometry(1,q,Math.max(6,q*.7|0))),c,this._t(x,y,z,r*sx,r*sy,r*sz))}
 cyl(rt,rb,h,c,x=0,y=0,z=0,rx=0,rz=0,q=8,ry=0){const k=Math.round(rt/Math.max(rb,1e-4)*50)/50;if(rb===0)return this.add(base('cu'+q,()=>new THREE.CylinderGeometry(1,0,1,q)),c,this._t(x,y,z,rt,h,rt,rx,ry,rz));return this.add(base('c'+k+q,()=>new THREE.CylinderGeometry(k,1,1,q)),c,this._t(x,y,z,rb,h,rb,rx,ry,rz))}
 /* a rod between two points, tapering if r2 is given */
 rod(a,b,r,c,r2=r,q=7){const A=new THREE.Vector3(...a),B=new THREE.Vector3(...b),d=B.clone().sub(A),l=d.length();const k=Math.round(r2/r*50)/50;return this.add(base('r'+k+q,()=>new THREE.CylinderGeometry(k,1,1,q)),c,new THREE.Matrix4().compose(A.add(B).multiplyScalar(.5),new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize()),new THREE.Vector3(r,l,r)))}
 cap(a,b,r,c,q=8){this.rod(a,b,r,c,r,q);this.ball(r,c,...a,1,1,1,q);return this.ball(r,c,...b,1,1,1,q)}
 torus(R,r,c,x=0,y=0,z=0,rx=0,ry=0,rz=0,a=6.2832,q=18,s=6){return this.add(base('t'+(r/R).toFixed(3)+a+q+s,()=>new THREE.TorusGeometry(1,r/R,s,q,a)),c,this._t(x,y,z,R,R,R,rx,ry,rz))}
 geo(g,c,x=0,y=0,z=0,sx=1,sy=sx,sz=sx,rx=0,ry=0,rz=0){const t=g.index?g.toNonIndexed():g;if(!t.attributes.normal)t.computeVertexNormals();return this.add(t,c,this._t(x,y,z,sx,sy,sz,rx,ry,rz))}
 tri(a,b,c,col,N){V.set(b[0]-a[0],b[1]-a[1],b[2]-a[2]);const e=new THREE.Vector3(c[0]-a[0],c[1]-a[1],c[2]-a[2]),n=N?new THREE.Vector3(...N).normalize():V.clone().cross(e).normalize(),C=rgb(col);const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute([...a,...b,...c],3));g.setAttribute('normal',new THREE.Float32BufferAttribute([n.x,n.y,n.z,n.x,n.y,n.z,n.x,n.y,n.z],3));return this.add(g,C)}
 quad(a,b,c,d,col,N){this.tri(a,b,c,col,N);return this.tri(a,c,d,col,N)}
 /* a smooth body through rings: [z,y,halfwidth,halfheight] sections along -z */
 loft(secs,c,q=12,c2=null){const g=new THREE.BufferGeometry(),p=[],ix=[];secs.forEach(([z,y,w,h,pw=2])=>{for(let i=0;i<q;i++){const a=i/q*6.2832,ca=Math.cos(a),sa=Math.sin(a),e=2/pw;p.push(Math.sign(ca)*Math.pow(Math.abs(ca),e)*w,y+Math.sign(sa)*Math.pow(Math.abs(sa),e)*h,z)}});
  for(let s=0;s<secs.length-1;s++)for(let i=0;i<q;i++){const a=s*q+i,b=s*q+(i+1)%q;ix.push(a,a+q,b,b,a+q,b+q)}
  g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setIndex(ix);g.computeVertexNormals();const t=g.toNonIndexed(),P=t.attributes.position,Q=t.attributes.normal,n0=this.c.length;
  /* wind outward whichever way the sections run */
  let o=0;for(let i=0;i<P.count;i+=7)o+=Q.getX(i)*P.getX(i);if(o<0){for(let i=0;i<P.count;i+=3)for(const at of[P,Q]){const u=[at.getX(i+1),at.getY(i+1),at.getZ(i+1)];at.setXYZ(i+1,at.getX(i+2),at.getY(i+2),at.getZ(i+2));at.setXYZ(i+2,...u)}for(let i=0;i<Q.count;i++)Q.setXYZ(i,-Q.getX(i),-Q.getY(i),-Q.getZ(i))}
  this.add(t,c);if(c2){const C=rgb(c2),nn=this.n.length;for(let i=n0;i<this.c.length;i+=3)if(this.n[i+1]<-.25){this.c[i]=C.r;this.c[i+1]=C.g;this.c[i+2]=C.b}}return this}
 get tris(){return this.p.length/9}
 build(rig){const g=new THREE.BufferGeometry(),n=this.p.length,N=new Int8Array(n),C=new Uint8Array(n);for(let i=0;i<n;i++){N[i]=Math.round(this.n[i]*127);C[i]=Math.round(clamp(this.c[i],0,1)*255)}
  g.setAttribute('position',new THREE.Float32BufferAttribute(this.p,3));g.setAttribute('normal',new THREE.BufferAttribute(N,3,true));g.setAttribute('color',new THREE.BufferAttribute(C,3,true));
  if(rig)g.setAttribute('part',new THREE.Float32BufferAttribute(this.b,1));g.computeBoundingSphere();g.computeBoundingBox();return g}
}
/* a jointed model drawn in one call: bones are plain matrices */
export class Rig{
 constructor(geo,bones,o={}){this.bones=Array.from({length:16},()=>new THREE.Matrix4());this.geo=geo.isBufferGeometry?geo:geo.build(true);this.group=new THREE.Group();this.mat=ink({rig:this.bones,glow:o.glow});
  this.mesh=new THREE.Mesh(this.geo,this.mat);this.mesh.frustumCulled=false;this.mesh.renderOrder=2;this.group.add(this.mesh);
  if(o.hull){this.hull=new THREE.Mesh(this.geo,ink({rig:this.bones,hull:o.hull}));this.hull.frustumCulled=false;this.hull.renderOrder=2;this.group.add(this.hull)}
  if(o.ghost){this.ghost=new THREE.Mesh(this.geo,new THREE.ShaderMaterial({uniforms:{uB:{value:this.bones},uG:o.ghost},depthFunc:THREE.GreaterDepth,depthWrite:false,vertexShader:'attribute float part;uniform mat4 uB[16];void main(){gl_Position=projectionMatrix*modelViewMatrix*uB[int(part+.5)]*vec4(position,1.);}',fragmentShader:'uniform vec3 uG;void main(){gl_FragColor=vec4(uG,1.);}'}));this.ghost.frustumCulled=false;this.ghost.renderOrder=1;this.group.add(this.ghost)}}
 /* bone k: position, then rotation (YXZ), optional parent */
 set(k,x,y,z,rx=0,ry=0,rz=0,par=-1){const b=this.bones[k];b.compose(PV.set(x,y,z),PQ.setFromEuler(PE.set(rx,ry,rz,'YXZ')),ONE);if(par>=0)b.premultiply(this.bones[par]);return this}
 /* bone k drawn along a to b (modelled hanging down -y from the origin) */
 aim(k,a,b,fwd){const y=PY.copy(a).sub(b).normalize(),x=PX.crossVectors(y,fwd).normalize(),z=PZ.crossVectors(x,y);this.bones[k].makeBasis(x,y,z).setPosition(a);return this}
}
const PV=new THREE.Vector3(),PQ=new THREE.Quaternion(),PE=new THREE.Euler(),ONE=new THREE.Vector3(1,1,1),PX=PV.clone(),PY=PV.clone(),PZ=PV.clone();
/* knees and elbows: where the joint goes between a and b, bending toward pole */
const JD=PV.clone();
export function joint(out,a,b,l1,l2,pole){const d=JD.copy(b).sub(a);let L=d.length();const m=(l1+l2)*.999;if(L>m){d.multiplyScalar(m/L);b.copy(a).add(d);L=m}d.normalize();const c=clamp((l1*l1+L*L-l2*l2)/(2*l1*L),-1,1),s=Math.sqrt(1-c*c);
 const p=PV.copy(pole).addScaledVector(d,-pole.dot(d)).normalize();return out.copy(a).addScaledVector(d,c*l1).addScaledVector(p,s*l1)}
