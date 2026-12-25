/* The look: a mid-century park poster. Flat bands of light, cool ink shadows, printed texture, layered mist. */
import{YEARU,YEARGL}from'../../shared/year.js';
import{SURF,Surf}from'../../shared/surf.js';
import * as THREE from 'three';
import {X0,Z0,X1,Z1,CELL,NX,NZ,SUN,clamp,lerp} from './layout.js';
export{THREE};
const F=v=>{const s=v.toFixed(4);return s.indexOf('.')<0?s+'.':s};
/* everything every material shares */
export const U={...YEARU(THREE),uNight:{value:0},
 uT:{value:0},uSun:{value:new THREE.Vector3(...SUN)},uEye:{value:new THREE.Vector3()},
 uSky0:{value:new THREE.Color()},uSky1:{value:new THREE.Color()},uSky2:{value:new THREE.Color()},
 uFogA:{value:new THREE.Color()},uFogB:{value:new THREE.Color()},uShade:{value:new THREE.Color()},uLight:{value:new THREE.Color()},
 uDeep:{value:new THREE.Color()},uShal:{value:new THREE.Color()},
 uFog:{value:new THREE.Vector2(70,430)},uMap:{value:null},uDepth:{value:null},uNoise:{value:null},uWet:{value:0},uBow:{value:0},uP:{value:new THREE.Vector3()},uSea:{value:1},uCalm:{value:0},uStar:{value:0},
};
/* a small tiling texture: R soft blotches, G vertical strokes, B fine grain */
{const S=256,d=new Uint8Array(S*S*4),h=(x,y,p,s)=>{x=((x%p)+p)%p;y=((y%p)+p)%p;let n=x*374761393+y*668265263+s*144269;n=(n^(n>>>13))*1274126177;n=n^(n>>>16);return(n>>>0)/4294967296};
 const vn=(x,y,p,s)=>{const i=Math.floor(x),j=Math.floor(y),f=x-i,g=y-j,u=f*f*(3-2*f),v=g*g*(3-2*g);return lerp(lerp(h(i,j,p,s),h(i+1,j,p,s),u),lerp(h(i,j+1,p,s),h(i+1,j+1,p,s),u),v)};
 for(let y=0;y<S;y++)for(let x=0;x<S;x++){const u=x/S,v=y/S,k=(y*S+x)*4;
  const a=vn(u*8,v*8,8,1)*.55+vn(u*16,v*16,16,2)*.28+vn(u*32,v*32,32,3)*.17;
  const w=u+.018*Math.sin(v*6.283*2+1)+.01*Math.sin(v*6.283*5),b=vn(w*26+260,v*2,26,4)*.65+vn(w*52+520,v*5,52,5)*.35;
  d[k]=clamp((a-.5)*1.7+.5,0,1)*255;d[k+1]=clamp((b-.5)*1.7+.5,0,1)*255;d[k+2]=h(x,y,S,6)*255;d[k+3]=255}
 const t=new THREE.DataTexture(d,S,S,THREE.RGBAFormat);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter;t.generateMipmaps=true;t.anisotropy=2;t.needsUpdate=true;U.uNoise.value=t}

const GU=`
uniform float uSea,uCalm,uT,uWet,uBow,uStar;uniform vec3 uSun,uSky0,uSky1,uSky2,uFogA,uFogB,uShade,uLight,uEye,uP;uniform vec2 uFog;uniform sampler2D uNoise;uniform float uNight;${YEARGL()}
`;
export const GLSL=GU+`/* haze: long and smooth, a little thicker in the valleys, thin around high ground so peaks stand clear. No steps: rings that crawl over the land with you are hard on the stomach */
vec3 mist(vec3 c,vec3 w){float d=distance(w,uEye);float f=smoothstep(uFog.x,uFog.y,d);
 float hi=smoothstep(26.,120.,w.y);f*=1.-.42*hi;f+=(1.-f)*.13*smoothstep(260.,900.,d)*(1.-smoothstep(0.,22.,w.y));
 return mix(c,mix(uFogA,uFogB,clamp(d/uFog.y,0.,1.)*(1.-.5*hi)),clamp(f,0.,1.));}
/* light in three flat bands; shade is a wash of cool ink */
vec3 lit(vec3 c,float ndl,float sh){float l=ndl*(1.-sh);float w=.03+fwidth(l)*.7;
 float a=smoothstep(.10-w,.10+w,l),b=smoothstep(.52-w,.52+w,l);
 vec3 s=c*uShade*1.18+uShade*.035,m=c*.90*mix(vec3(1.),uLight,.55),h=c*uLight*1.10+vec3(.012);
 return mix(mix(s,m,a),h,b);}
`;
const defs=o=>Object.assign({},o);
const VERT=`
${GU}
attribute vec4 color;varying vec3 vC,vW,vN;varying float vLf;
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
#ifdef BROAD
 vLf=step(.7,color.g);
#else
 vLf=1.-color.a;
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
 vW=w.xyz;vN=normalize(mat3(modelMatrix)*n);gl_Position=projectionMatrix*viewMatrix*w;}`;
const FRAG=`
${GLSL}
varying float vLf;
varying vec3 vC,vW,vN;
#ifdef SWAY
 varying float vS;
#endif
uniform float uGlow;uniform vec3 uTint;
void main(){vec3 n=normalize(vN);
 #ifdef HULL
  gl_FragColor=vec4(mist(uShade*.30,vW),1.);
 #else
 vec3 c=vC*uTint;float l=dot(n,uSun);
 #ifndef RIG
  c=yearLeaf(c,vW,vLf);{float sk=snowK(vW)*smoothstep(.12,.42,n.y)*(1.-uGlow);c=mix(c,vec3(.89,.92,.97)*mix(1.,.74,uNight),sk);}
 #endif
 #ifdef STONE
  float st=texture2D(uNoise,vec2((vW.x+vW.z)*.09,vW.y*.05)).g;c*=mix(.93,1.05,smoothstep(.45,.55,st));
 #endif
 vec3 o=lit(c,l,0.);
 #ifdef RIG
  vec3 v=normalize(uEye-vW);float r=1.-max(dot(n,v),0.);o+=uLight*.16*smoothstep(.62,.72,r)*step(0.,l+.35);
 #endif
 o=mix(o,vC*1.05,uGlow);
 gl_FragColor=vec4(mist(o,vW),1.);
 #endif
}`;
export function ink(o={}){const u=Object.assign({},U,{uGlow:{value:o.glow||0},uTint:{value:new THREE.Color(1,1,1)}}),d={};
 if(o.rig){d.RIG=1;u.uB={value:o.rig}}if(o.hull){d.HULL=1;u.uHull={value:o.hull}}if(o.sway)d.SWAY=1;if(o.broad)d.BROAD=1;if(o.stone)d.STONE=1;
 return new THREE.ShaderMaterial({uniforms:u,defines:d,vertexShader:VERT,fragmentShader:FRAG,side:o.hull?THREE.BackSide:o.double?THREE.DoubleSide:THREE.FrontSide})}

/* ---------- the land ---------- */
export const landMat=()=>new THREE.ShaderMaterial({uniforms:U,vertexShader:`${GU}
attribute vec3 color;attribute float kind;varying vec3 vC,vW,vN;varying float vK;
void main(){vC=color;vK=kind;vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vN=normal;gl_Position=projectionMatrix*viewMatrix*w;}`,fragmentShader:`${GLSL}
uniform sampler2D uMap;varying vec3 vC,vW,vN;varying float vK;
void main(){vec3 n=normalize(vN);vec3 c=vC;vec3 m=texture2D(uMap,(vW.xz-vec2(${F(X0)},${F(Z0)}))/vec2(${F(X1-X0)},${F(Z1-Z0)})).rgb;
 float d=distance(vW,uEye),near=1.-smoothstep(120.,260.,d);
 float steep=1.-smoothstep(.52,.70,n.y),snow=smoothstep(.66,.76,min(c.r,min(c.g,c.b)));
 {float sy=snowK(vW)*smoothstep(.40,.62,n.y+(texture2D(uNoise,vW.xz*.09).r-.5)*.2);c=mix(yearLand(c,vW),mix(vec3(.80,.86,.95),vec3(.885,.91,.955),smoothstep(.40,.60,texture2D(uNoise,vW.xz*vec2(.012,.021)).r))*mix(1.,.74,uNight),sy);snow=max(snow,sy);}
 /* printed ground: two tones of the same ink */
 float a=texture2D(uNoise,vW.xz*.021).r,b=texture2D(uNoise,vW.xz*.093).r,e=.02+fwidth(a)*1.2;
 float pat=smoothstep(.50-e,.50+e,a*.55+b*.45);
 c*=mix(mix(.90,1.045,pat),mix(.985,1.01,pat),snow);
 float tuft=texture2D(uNoise,vW.xz*vec2(.23,.31)).g;c*=1.-.10*near*(1.-snow)*(1.-steep)*smoothstep(.62,.68,tuft);
 /* rock faces: columns and ledges */
 if(steep>.01){vec2 uv=abs(n.x)>abs(n.z)?vec2(vW.z,vW.y):vec2(vW.x,vW.y);
  float col=texture2D(uNoise,vec2(uv.x*.032,uv.y*.011)).g,led=texture2D(uNoise,vec2(uv.x*.006,uv.y*.045+.3)).r;
  vec3 r=c*mix(.72,1.12,smoothstep(.44,.52,col));r*=mix(1.,.80,smoothstep(.60,.64,led));r=mix(r,r*1.18+.03,smoothstep(.74,.78,col)*.7);c=mix(c,r,steep*(1.-snow));}
 /* roads and trails, drawn from the map */
 float rd=(1.-m.g)*10.,w=.10+fwidth(rd);float road=(1.-smoothstep(4.1-w,4.1+w,rd))*(1.-steep*.8);
 float path=(1.-road)*smoothstep(.56,.66,m.b)*(1.-smoothstep(.30,.42,m.g))*1.;
 c=mix(c,mix(vec3(.80,.62,.42),vec3(.90,.88,.88),snow)*mix(.93,1.05,pat),path*.9);
 if(road>0.){vec3 t=mix(vec3(.335,.315,.39),vec3(.385,.36,.43),pat);
  float hw=smoothstep(.30,.42,m.b);t=mix(t,vec3(.95,.90,.78),hw*(1.-smoothstep(.10,.10+w,abs(rd-3.55))));
  t=mix(t,vec3(1.,.77,.27),smoothstep(.72,.80,m.b)*(1.-smoothstep(.16,.16+w,rd)));c=mix(c,t,road);}
 else if(vK>3.9&&vK<4.1){vec2 g=abs(fract(vW.xz*.5)-.5);float jn=smoothstep(.47-fwidth(vW.x)*.5,.49,max(g.x,g.y));c*=1.-.10*jn*near;}
 float puddle=uWet*smoothstep(.62,.66,b)*smoothstep(.93,.97,n.y)*(1.-snow);
 float sh=smoothstep(.34,.60,m.r);vec3 o=lit(c,dot(n,uSun),sh);
 o=mix(o,uSky1*.92,puddle*.55);
 gl_FragColor=vec4(mist(o,vW),1.);}`});

/* ---------- water: cut-paper waves, foam rings along the shore ---------- */
export const surf=Surf(THREE,U,{H:5.2,gap:42,wide:85,way:[1,0]});
export const WAVE=SURF+`
float ampO(float x){return 1.-smoothstep(-452.,-384.,x);}
float ampR(float x){return .22+.78*smoothstep(180.,340.,x);}
float pk(float s){s=.5+.5*s;return s*s*s;}
float wv0(vec2 p,float t){float o=ampO(p.x),r=(1.-o)*ampR(p.x);
 float set=.72+.28*sin(t*.21),cr=smoothstep(.55,.95,sin(t*.105));
 float a=.60*set*pk(sin(p.x*.075+sin(p.y*.021)*1.1-t*.95))+.12*pk(sin(p.x*.17+p.y*.10-t*1.3))+.40*cr*pk(sin(p.x*.05+p.y*.07-t*.85));
 float b=1.05*pk(sin(p.x*.30+sin(p.y*.09)*1.2-t*2.2))+.35*pk(sin(p.x*.17-p.y*.33-t*1.9));
 vec2 q=surf(p);a=a*(1.-.8*q.y)+q.x;return o*a+r*b;}
float wv(vec2 p,float t){return wv0(p,t)*uSea;}`;
export const pk=s=>{s=.5+.5*s;return s*s*s};
/* a headset gets gentler water: the game sets this and the shader together */
export const swell={k:1};export const waveAt=(x,z,t)=>wave0(x,z,t)*swell.k;
/* 1 out on the ocean, 0 at the beach */
export const openAt=(x,z)=>{const f=clamp((x+452)/68,0,1);return 1-f*f*(3-2*f)};
function wave0(x,z,t){const f=clamp((x+452)/68,0,1),o=1-f*f*(3-2*f),q=clamp((x-180)/160,0,1),r=(1-o)*(.22+.78*q*q*(3-2*q)),c=clamp((Math.sin(t*.105)-.55)/.4,0,1);
 let a=0,b=0;if(o>.001)a=.60*(.72+.28*Math.sin(t*.21))*pk(Math.sin(x*.075+Math.sin(z*.021)*1.1-t*.95))+.12*pk(Math.sin(x*.17+z*.10-t*1.3))+.40*c*c*(3-2*c)*pk(Math.sin(x*.05+z*.07-t*.85));
 if(o>.001){const q=surf.at(x,z);a=a*(1-.8*surf.k)+q}
 if(r>.001)b=1.05*pk(Math.sin(x*.30+Math.sin(z*.09)*1.2-t*2.2))+.35*pk(Math.sin(x*.17-z*.33-t*1.9));return o*a+r*b}
export const waterMat=(still)=>new THREE.ShaderMaterial({uniforms:Object.assign({},U,{uC:{value:new THREE.Vector2()}}),transparent:true,depthWrite:true,vertexShader:`${GU}${WAVE}
uniform sampler2D uDepth;uniform vec2 uC;varying vec3 vW;varying float vH,vFl;varying vec3 vN;attribute float flow;
float dep(vec2 p){return (texture2D(uDepth,((p-vec2(${F(X0)},${F(Z0)}))/${F(CELL)}+.5)/vec2(${F(NX+1)},${F(NZ+1)})).r-.3333)*12.;}
void main(){vec4 w=modelMatrix*vec4(position,1.);float h=0.;vN=vec3(0.,1.,0.);
 ${still?'vFl=flow;':`vFl=0.;w.xz+=uC;float k=smoothstep(0.,3.,dep(w.xz))*(1.-smoothstep(118.,150.,distance(w.xz,uC)));
 if(k>0.){h=wv(w.xz,uT)*k;float e=1.2;vN=normalize(vec3((wv(w.xz-vec2(e,0.),uT)-wv(w.xz+vec2(e,0.),uT))*k,2.*e,(wv(w.xz-vec2(0.,e),uT)-wv(w.xz+vec2(0.,e),uT))*k));}`}
 vH=h;w.y+=h;vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,fragmentShader:`${GLSL}
uniform vec4 uSetB;uniform vec3 uDeep,uShal;uniform sampler2D uDepth;varying vec3 vW;varying float vH,vFl;varying vec3 vN;
void main(){vec2 uv=(vW.xz-vec2(${F(X0)},${F(Z0)}))/vec2(${F(X1-X0)},${F(Z1-Z0)});float d=8.;if(uv.x>0.&&uv.x<1.&&uv.y>0.&&uv.y<1.)d=(texture2D(uDepth,((vW.xz-vec2(${F(X0)},${F(Z0)}))/${F(CELL)}+.5)/vec2(${F(NX+1)},${F(NZ+1)})).r-.3333)*12.;
 float dist=distance(vW,uEye),near=1.-smoothstep(90.,240.,dist);
 /* one broad, quiet pattern that belongs to the place: everything in it drifts together, very slowly, and in a headset it does not drift at all.
    Layers sliding over each other look lively on a screen and make people queasy up close */
 vec2 wp=vW.xz-vec2(uT*.22,uT*.08)*(1.-uCalm)${still?'+vec2(0.,uT*vFl*2.2)*(1.-uCalm*.7)':''};
 float a=texture2D(uNoise,wp*vec2(.0075,.0150)).r,b=texture2D(uNoise,wp*vec2(.019,.036)).r;
 float t=clamp(d/6.,0.,1.);vec3 c=mix(uShal,uDeep,smoothstep(.0,1.,t));
 /* tone follows the waves in soft steps */
 float s=dot(normalize(vN),uSun)-uSun.y;float q=s*mix(1.7,1.1,uCalm)+(a*.65+b*.35-.5)*1.25+vH*.10;float e=fwidth(q)*1.5+mix(.035,.09,uCalm);
 c=mix(c,c*mix(.88,.93,uCalm),smoothstep(.16-e,.16+e,-q));c=mix(c,mix(c,uSky1,mix(.26,.15,uCalm)),smoothstep(.14-e,.14+e,q));
 vec3 v=normalize(uEye-vW);float fr=pow(1.-max(v.y,0.),4.);c=mix(c,uSky2,fr*.55);
 /* sun path: little cut-out dashes */
 float g=texture2D(uNoise,wp*vec2(.045,.17)).r;vec3 hv=normalize(v+uSun);float sp=smoothstep(.80,.97,hv.y);c=mix(c,vec3(1.,.97,.86),smoothstep(.80-.12*sp,.84-.12*sp,g)*(.03+.15*sp)*(1.-uCalm)*(1.-smoothstep(200.,420.,dist)));
 /* foam */
 float ring=sin(d*2.6-uT*.30*(1.-uCalm)+a*3.)*.5+.5;float fo=smoothstep(.72,.80,ring)*(1.-smoothstep(1.2,2.6,d));fo=max(fo,1.-smoothstep(.10,.30,d));
 float cr=smoothstep(1.22,1.42,vH-uSetB.w*(uSetB.x*uSea*.76-1.22)+(b-.5)*1.5)*step(.8,d);fo=max(fo,cr*mix(.7,.45,uCalm));
 ${still?'float st=texture2D(uNoise,vec2(vW.x*.10,vW.z*.05-uT*vFl*.35*(1.-uCalm*.7))).g;fo=max(fo,smoothstep(.60,.66,st)*clamp(vFl,0.,1.)*.55);':''}
 c=mix(c,vec3(.98,.98,.95)*mix(vec3(1.),uLight,.4),fo*.92);
 float al=mix(.60,.97,smoothstep(.0,4.5,d));al=mix(al,1.,max(fo,smoothstep(80.,160.,dist)));
 if(d<-.6)discard;
 gl_FragColor=vec4(mist(c,vW),al);}`});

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
  if(uNight>.2){vec2 sp=vec2(a*38.,y*46.),si=floor(sp);float sr=fract(sin(dot(si,vec2(41.3,289.1)))*4583.5);c=mix(c,vec3(1.,.97,.88),(uNight-.2)*1.25*step(.90,sr)*(1.-smoothstep(.03+.06*fract(sr*91.),.05+.08*fract(sr*91.),length(fract(sp)-.5)))*smoothstep(.06,.25,y));float mw=abs(dot(n,normalize(vec3(.45,.35,-.82)))),mn=texture2D(uNoise,n.xy*.9+n.z*.4).r;c+=vec3(.30,.27,.40)*uNight*smoothstep(.30,.0,mw+(mn-.5)*.34)*smoothstep(.02,.3,y);}
  /* cloud bars */
  vec2 p=vec2(a*.95,y*3.1);float w=texture2D(uNoise,p*vec2(.32,.95)+vec2(uT*.0011,.13)).r*.62+texture2D(uNoise,p*vec2(.9,2.6)+vec2(uT*.0018,.4)).r*.38;
  float band=smoothstep(.02,.16,y)*(1.-smoothstep(.50,.80,y));float th=mix(.60,.44,uWet);float f=fwidth(w)+.012;
  vec3 lo=mix(uSky1,uSky2,.55)*mix(1.,.93,uWet),hi=mix(uSky2,vec3(1.),.55);
  c=mix(c,lo,smoothstep(th-f,th+f,w)*band*(1.-uNight*.9));c=mix(c,hi,smoothstep(th+.055-f,th+.055+f,w)*band*(1.-uNight*.9)*(1.-uWet*.75));
  /* far ridges */
  for(int i=0;i<3;i++){float k=float(i);float r=.082-.026*k+(.030-.005*k)*sin(a*(4.+k*3.)+k*2.1)+.012*sin(a*(13.+k*7.)+k)+.004*sin(a*(41.+k*9.));float ef=fwidth(y)+.0008;
   c=mix(c,mix(mix(uSky2,uFogB,.6),uFogA*vec3(.80,.86,.92),.34+.30*k),smoothstep(r+ef,r-ef,y)*.9);}
  if(uBow>0.){float o=dot(n,normalize(vec3(-uSun.x,-.30,-uSun.z)));float b=(o-.735)/.040;if(b>0.&&b<1.&&y>-.02){vec3 rc=clamp(vec3(1.6-abs(b-.02)*3.6,1.5-abs(b-.45)*4.2,1.6-abs(b-.92)*3.6),0.,1.);c=mix(c,rc*.55+c*.62,uBow*.55*smoothstep(0.,.12,b)*smoothstep(1.,.88,b));}}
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
