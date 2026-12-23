/* Renderer, light, and every shader: painted solids, water, seabed, sky, marks on the water, and effects */
import*as T from'./three.module.min.js';
import{PI,TAU,clamp,lerp,smooth,rng,hyp,cos,sin}from'./util.js';
import{HALF,N,HG,TN,AMP,SEAS,WAVES,sea,weights}from'./world.js';
export{T};

export const canvas=document.getElementById('gl');
/* with no 3D graphics there is no game, so say so instead of loading forever */
export const R3=(()=>{try{return new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'})}catch(e){window.noStart?.('This browser has 3D graphics turned off, so the sea can\u2019t be drawn. Try another browser, or turn on hardware acceleration in its settings.');throw e}})();
R3.toneMapping=T.NeutralToneMapping;R3.toneMappingExposure=1.04;R3.shadowMap.enabled=true;R3.shadowMap.type=T.PCFSoftShadowMap;
export const scene=new T.Scene(),camera=new T.PerspectiveCamera(36,1,1,1600);
export const sun=new T.DirectionalLight(0xffffff,3),hemi=new T.HemisphereLight(0xffffff,0x336677,2);
sun.castShadow=true;sun.shadow.mapSize.set(1536,1536);sun.shadow.bias=-.0012;sun.shadow.normalBias=.35;scene.add(sun,sun.target,hemi);
const col=c=>new T.Color(c);

/* ---- shared numbers ---- */
const v4=n=>Array.from({length:n},()=>new T.Vector4()),v3=n=>Array.from({length:n},()=>new T.Vector3());
export const U={uT:{value:0},uClip:{value:new T.Vector3(0,0,1e6)},uSunDir:{value:new T.Vector3(.5,.7,.3)},uSunCol:{value:col('#fff')},uHor:{value:col('#cfe9ee')},uTop:{value:col('#4fa3d8')},
 uFog:{value:col('#cfe9ee')},uFogR:{value:new T.Vector2(150,420)},uNight:{value:0},uWL:{value:col('#fff')},uFlash:{value:0},uTable:{value:0},
 uH:{value:null},uShal:{value:null},uDeepT:{value:null},uNoise:{value:null},uLampP:{value:v4(4)},uLampC:{value:v3(4)},uRol:{value:v4(3)},uRolH:{value:v4(3)},uRing:{value:v4(4)}};
const COMMON=`
uniform float uT,uNight,uFlash,uTable;uniform vec3 uClip,uSunDir,uSunCol,uHor,uTop,uFog,uWL;uniform vec2 uFogR;
uniform sampler2D uH,uShal,uDeepT,uNoise;uniform vec4 uLampP[4];uniform vec3 uLampC[4];
vec2 uvW(vec2 p){return p/${(HALF*2).toFixed(1)}+.5;}
vec3 lampsAt(vec3 w){vec3 s=vec3(0.);for(int i=0;i<4;i++){float a=max(0.,1.-distance(uLampP[i].xyz,w)/max(.01,uLampP[i].w));s+=uLampC[i]*a*a;}return s;}
vec3 fogged(vec3 c,vec3 w){if(uTable>.5)return c;float d=distance(cameraPosition,w);return mix(c,uFog,smoothstep(uFogR.x,uFogR.y,d)*.96);}
float cloudAt(vec2 p){return smoothstep(.47,.60,texture2D(uNoise,p*.0021+vec2(uT*.0016,uT*.0007)).g)*(1.-uNight);}
void clipTable(vec3 w){if(distance(w.xz,uClip.xy)>uClip.z)discard;}`;
const WAVEG=`
uniform vec4 uRol[3];uniform vec4 uRolH[3];uniform vec4 uRing[4];
float bigW(vec2 p){float h=0.;for(int i=0;i<3;i++){if(uRolH[i].x<=0.)continue;vec2 d=p-uRol[i].xy;float s=dot(d,uRol[i].zw),l=abs(-d.x*uRol[i].w+d.y*uRol[i].z);h+=uRolH[i].x*exp(-pow(abs(s)/(s>0.?4.6:9.),2.))*(1.-smoothstep(uRolH[i].y*.6,uRolH[i].y,l));}
 for(int i=0;i<4;i++){if(uRing[i].w<=0.)continue;float d=distance(p,uRing[i].xy)-uRing[i].z;h+=uRing[i].w*exp(-pow(d/4.2,2.));}return h;}
vec3 waveAt(vec2 p,float amp){vec3 o=vec3(0.);${WAVES.map(w=>`{float a=p.x*${w[0].toFixed(5)}+p.y*${w[1].toFixed(5)}+uT*${w[2].toFixed(5)};o+=vec3(sin(a),cos(a)*${w[0].toFixed(5)},cos(a)*${w[1].toFixed(5)})*${w[3].toFixed(4)};}`).join('')}
 o*=amp*1.7;float b=bigW(p);if(b>.02){o.x+=b;o.y+=(bigW(p+vec2(.8,0.))-b)/.8;o.z+=(bigW(p+vec2(0.,.8))-b)/.8;}return o;}`;

/* ---- textures: the height map, water colours, and one tiling noise ---- */
export function textures(){
 const h=new Uint16Array(N*N);for(let i=0;i<h.length;i++)h[i]=T.DataUtils.toHalfFloat(HG[i]);
 const ht=new T.DataTexture(h,N,N,T.RedFormat,T.HalfFloatType);ht.minFilter=ht.magFilter=T.LinearFilter;ht.needsUpdate=true;U.uH.value=ht;
 const a=new Uint8Array(TN*TN*4),b=new Uint8Array(TN*TN*4),w=new Float32Array(9),hx=c=>{const n=parseInt(c.slice(1),16);return[n>>16,n>>8&255,n&255]},S=SEAS.map(s=>[hx(s.shal),hx(s.deep),s.clear]);
 for(let j=0;j<TN;j++)for(let i=0;i<TN;i++){weights((i+.5)/TN*2*HALF-HALF,(j+.5)/TN*2*HALF-HALF,w);const o=(j*TN+i)*4;let c=0;for(let q=0;q<3;q++){let s=0,d=0;for(let k=0;k<9;k++){s+=S[k][0][q]*w[k];d+=S[k][1][q]*w[k]}a[o+q]=s;b[o+q]=d}for(let k=0;k<9;k++)c+=S[k][2]*w[k];a[o+3]=c*255;b[o+3]=clamp(AMP[j*TN+i]/1.5,0,1)*255}
 const tx=d=>{const t=new T.DataTexture(d,TN,TN,T.RGBAFormat);t.colorSpace=T.SRGBColorSpace;t.minFilter=t.magFilter=T.LinearFilter;t.needsUpdate=true;return t};U.uShal.value=tx(a);U.uDeepT.value=tx(b);
 /* r: cell edges (foam lace, caustics)  g: soft noise  b,a: ripple slope */
 const M=256,G=9,r=rng(77),P=[];for(let i=0;i<G*G;i++)P.push([r(),r()]);const d=new Uint8Array(M*M*4),f=new Float32Array(M*M),L=[3,6,12,24].map(n=>{const g=new Float32Array(n*n);for(let i=0;i<g.length;i++)g[i]=r();return[n,g]});
 for(let y=0;y<M;y++)for(let x=0;x<M;x++){let s=0,am=.5;for(const[n,g]of L){const u=x/M*n,v=y/M*n,i=u|0,j=v|0,fu=u-i,fv=v-j,su=fu*fu*(3-2*fu),sv=fv*fv*(3-2*fv),q=(p,o)=>g[(o%n)*n+p%n];s+=am*lerp(lerp(q(i,j),q(i+1,j),su),lerp(q(i,j+1),q(i+1,j+1),su),sv);am*=.55}f[y*M+x]=s/1.1}
 for(let y=0;y<M;y++)for(let x=0;x<M;x++){const u=x/M*G,v=y/M*G,i=u|0,j=v|0;let a1=9,a2=9;for(let q=-1;q<2;q++)for(let p=-1;p<2;p++){const c=P[((j+q+G)%G)*G+(i+p+G)%G],e=hyp(i+p+c[0]-u,j+q+c[1]-v);if(e<a1){a2=a1;a1=e}else if(e<a2)a2=e}
  const o=(y*M+x)*4,X=(f[y*M+(x+1)%M]-f[y*M+(x+M-1)%M])*9,Y=(f[((y+1)%M)*M+x]-f[((y+M-1)%M)*M+x])*9;d[o]=clamp((a2-a1)*1.5,0,1)*255;d[o+1]=clamp(f[y*M+x],0,1)*255;d[o+2]=clamp(X*.5+.5,0,1)*255;d[o+3]=clamp(Y*.5+.5,0,1)*255}
 const n=new T.DataTexture(d,M,M,T.RGBAFormat);n.wrapS=n.wrapT=T.RepeatWrapping;n.magFilter=T.LinearFilter;n.minFilter=T.LinearMipmapLinearFilter;n.generateMipmaps=true;n.anisotropy=4;n.needsUpdate=true;U.uNoise.value=n}

/* ---- painted solids. attribute fx: x glows at night (over 1: always), y sways ---- */
const PV=`attribute vec2 fx;varying vec3 vW;varying vec2 vFx;varying vec3 vNW;uniform float uT;`,PF=COMMON+`varying vec3 vW;varying vec2 vFx;varying vec3 vNW;uniform float uRim,uFade;

vec3 bedCol(vec3 w,vec3 n){vec2 uv=uvW(w.xz);vec3 s=mix(texture2D(uShal,uv).rgb,vec3(1.,.86,.62),.72);float a=texture2D(uNoise,w.xz*.016).g,b=texture2D(uNoise,w.xz*.07+a*.3).g;s=mix(s,mix(s*.35,vec3(.12,.36,.26),.6),smoothstep(.55,.60,a*.75+b*.25)*.62);return s*(.88+.22*smoothstep(.40,.46,b));}
float caust(vec2 p){p+=(texture2D(uNoise,p*.02).ba-.5)*5.;float a=texture2D(uNoise,p*.045+vec2(uT*.012,uT*.008)).r,b=texture2D(uNoise,p*.05-vec2(uT*.01,uT*-.011)).r;return pow(1.-min(1.,min(a,b)*2.6),3.);}
vec3 drown(vec3 c,vec3 w){if(w.y>.0)return c;float dep=-w.y;vec2 uv=uvW(w.xz);vec4 s=texture2D(uShal,uv);vec3 dp=texture2D(uDeepT,uv).rgb;c+=c*caust(w.xz)*uSunCol*.38*exp(-dep*.42);c*=mix(vec3(1.),s.rgb*1.15,min(1.,dep*.22));return mix(c,mix(s.rgb,dp,1.-exp(-dep*.13))*uWL,1.-exp(-dep*mix(.3,.075,s.a)));}`;
export function paint(o={}){const m=new T.MeshLambertMaterial({vertexColors:true,side:o.side??T.FrontSide,transparent:!!o.alpha,depthWrite:!o.alpha||!!o.dw});m.uRim={value:o.rim??.35};m.uFade={value:o.alpha??1};
 m.onBeforeCompile=s=>{Object.assign(s.uniforms,U,{uRim:m.uRim,uFade:m.uFade});
  s.vertexShader=PV+"\n"+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
   vec2 fq=fx*4.;if(fq.y>0.)transformed+=objectNormal*sin(uT*2.6+position.y*1.1+position.x*.9)*fq.y*.16;else if(fq.y<0.)transformed.xz+=vec2(sin(uT*1.3+position.x*.3),cos(uT*1.1+position.z*.3))*fq.y*-.12;`)
   .replace('#include <project_vertex>',`#include <project_vertex>
   {vec4 w=vec4(transformed,1.);vec3 nn=objectNormal;
   #ifdef USE_INSTANCING
    w=instanceMatrix*w;nn=mat3(instanceMatrix)*nn;
   #endif
   vW=(modelMatrix*w).xyz;vNW=normalize(mat3(modelMatrix)*nn);vFx=fq;}`);
  s.fragmentShader=PF+"\n"+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   clipTable(vW);`+(o.terrain?`{float n=texture2D(uNoise,vW.xz*.021).g,q=texture2D(uNoise,vec2(vW.x+vW.z,vW.y*3.)*.03).g,m=texture2D(uNoise,vW.xz*.075+n*.2).g;diffuseColor.rgb*=.86+.30*mix(n,q,clamp(1.6-vNW.y*2.,0.,1.));if(vFx.x<-.5){diffuseColor.rgb*=1.-.13*smoothstep(.50,.54,m)+.10*(1.-smoothstep(.36,.40,m));diffuseColor.rgb=mix(diffuseColor.rgb,bedCol(vW,vNW),1.-smoothstep(-1.3,-.1,vW.y));}}
   if(!gl_FrontFacing)diffuseColor.rgb=mix(vec3(.21,.13,.08),vec3(.34,.24,.15),step(.5,fract(vW.y*.35)));`:''))
  .replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
   reflectedLight.directDiffuse*=1.-.42*cloudAt(vW.xz);reflectedLight.directDiffuse+=diffuseColor.rgb*lampsAt(vW)*(.55+.45*vNW.y);`)
  .replace('#include <opaque_fragment>',`
   {vec3 V=normalize(cameraPosition-vW);float r=pow(1.-abs(dot(normalize(vNW),V)),3.);outgoingLight+=mix(uHor,uSunCol,.4)*r*uRim*(.25+.75*max(0.,vNW.y*.5+.5))*.5;}
   outgoingLight+=diffuseColor.rgb*(vFx.x>1.?vFx.x*.52+.1:max(0.,vFx.x)*(.25+2.6*uNight));outgoingLight+=diffuseColor.rgb*uFlash*.8;
   outgoingLight+=diffuseColor.rgb*uSunCol*(.42*step(.05,vFx.y)*(1.-uNight*.5));outgoingLight=drown(outgoingLight,vW);diffuseColor.a*=uFade;
   #include <opaque_fragment>`)
  .replace('#include <fog_fragment>','').replace('#include <tonemapping_fragment>',`gl_FragColor.rgb=fogged(gl_FragColor.rgb,vW);
   #include <tonemapping_fragment>`)};
 m.customProgramCacheKey=()=>'paint'+(o.terrain?1:0);return m}
export const MAT=paint(),MAT2=paint({side:T.DoubleSide}),LAND=paint({terrain:1,side:T.DoubleSide,rim:.12});

/* ---- seabed: a grid that takes its height from the map ---- */
const own=o=>Object.assign({},U,o);
function patch(n,ext,pw){const g=new T.BufferGeometry(),p=[],ix=[],f=u=>Math.sign(u)*Math.pow(Math.abs(u),pw)*ext;for(let j=0;j<=n;j++)for(let i=0;i<=n;i++)p.push(f(i/n*2-1),0,f(j/n*2-1));for(let j=0;j<n;j++)for(let i=0;i<n;i++){const a=j*(n+1)+i,b=a+1,c=a+n+1,d=c+1;(i+j)%2?ix.push(a,c,b,b,c,d):ix.push(a,c,d,a,d,b)}g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(ix);return g}
export const bed=new T.Mesh(patch(110,300,1.5),new T.ShaderMaterial({uniforms:own({}),vertexShader:`uniform sampler2D uH;varying vec3 vW;void main(){vec3 w=(modelMatrix*vec4(position,1.)).xyz;w.y=texture2D(uH,w.xz/${(HALF*2).toFixed(1)}+.5).r-.3;w.y=min(w.y,-.95);vW=w;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`,
 fragmentShader:COMMON+PF.replace(COMMON,'')+`void main(){clipTable(vW);vec3 n=normalize(cross(dFdx(vW),dFdy(vW)));if(n.y<0.)n=-n;vec3 s=bedCol(vW,n);s*=uWL*(.45+.6*max(0.,dot(n,normalize(uSunDir+vec3(0.,.6,0.)))));s+=s*lampsAt(vW);gl_FragColor=vec4(fogged(drown(s,vW),vW),1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
 }`}));bed.material.uniforms.uRim={value:0};bed.material.uniforms.uFade={value:1};bed.frustumCulled=false;scene.add(bed);

/* ---- water ---- */
const waterU=Object.assign(T.UniformsUtils.clone(T.UniformsLib.lights),U);
export const waterM=new T.ShaderMaterial({uniforms:waterU,lights:true,transparent:true,depthWrite:true,
 vertexShader:`#include <common>
 #include <shadowmap_pars_vertex>
 uniform sampler2D uDeepT;uniform float uT;varying vec3 vW;varying vec3 vS;${WAVEG}
 void main(){vec2 q=(modelMatrix*vec4(position,1.)).xz;float am=texture2D(uDeepT,q/${(HALF*2).toFixed(1)}+.5).a*1.5;vec3 w=waveAt(q,am);vW=vec3(q.x,w.x,q.y);vS=vec3(w.yz,am);
  vec3 transformedNormal=normalMatrix*vec3(0.,1.,0.);vec4 worldPosition=vec4(vW,1.);
  #include <shadowmap_vertex>
  gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.);}`,
 fragmentShader:`#include <common>
 #include <packing>
 #include <lights_pars_begin>
 #include <shadowmap_pars_fragment>
 ${COMMON}
 varying vec3 vW;varying vec3 vS;
 void main(){clipTable(vW);vec2 p=vW.xz,uv=uvW(p);float dep=max(0.,vW.y-texture2D(uH,uv).r);vec4 S=texture2D(uShal,uv);vec3 D=texture2D(uDeepT,uv).rgb;
  vec4 a=texture2D(uNoise,p*.018+vec2(uT*.010,uT*.006)),b=texture2D(uNoise,p*.047-vec2(uT*.014,uT*-.009));vec2 rip=(a.ba-.5)*.55+(b.ba-.5)*.5;
  vec3 n=normalize(vec3(-vS.x*1.9-rip.x*(.42+.45*vS.z),1.,-vS.y*1.9-rip.y*(.42+.45*vS.z))),V=normalize(cameraPosition-vW);
  float cs=cloudAt(p),sh=1.;
  #if NUM_DIR_LIGHT_SHADOWS > 0
   DirectionalLightShadow ds=directionalLightShadows[0];sh=getShadow(directionalShadowMap[0],ds.shadowMapSize,ds.shadowIntensity,ds.shadowBias,ds.shadowRadius,vDirectionalShadowCoord[0]);
  #endif
  float mixd=1.-exp(-dep*.17);vec3 body=mix(S.rgb,D,mixd)*uWL;float face=dot(n,normalize(uSunDir+vec3(0.,.35,0.)));body*=.72+.42*smoothstep(.45,1.02,face);body*=(.78+.22*sh)*(1.-.17*cs);sh*=1.-.8*cs;
  float crest=smoothstep(.35,1.5,vW.y);body+=S.rgb*uWL*crest*.34;
  /* broad painted patches so open water never looks flat */
  body*=.90+.20*smoothstep(.40,.56,texture2D(uNoise,p*.0052+uT*.0012).g);{float pt=texture2D(uNoise,p*vec2(.017,.030)+rip*.05+vec2(uT*.004,uT*.002)).g;body*=1.+.085*smoothstep(.50,.53,pt)-.07*(1.-smoothstep(.39,.42,pt));}
  float fr=.03+.97*pow(1.-max(dot(n,V),0.),4.);vec3 rf=reflect(-V,n);vec3 sky=mix(uHor,uTop,clamp(rf.y*1.1,0.,1.));vec3 c=mix(body,sky,clamp(fr*.75,0.,.8));
  vec2 hf=texture2D(uNoise,p*.19+vec2(-uT*.03,uT*.02)).ba-.5;vec3 n2=normalize(n+vec3(-hf.x,0.,-hf.y)*.55);float sp=pow(max(dot(n2,normalize(V+uSunDir)),0.),420.);c+=uSunCol*smoothstep(.34,.7,sp)*sh*.72*smoothstep(.34,.52,a.g*.6+b.g*.4);c+=uSunCol*pow(max(dot(n,normalize(V+uSunDir)),0.),26.)*.07*sh;
  /* foam: a lace of cell edges on the crests, and bands that lap the shore */
  float lace=1.-smoothstep(.02,.16,min(texture2D(uNoise,p*.030+rip*.22+vec2(uT*.010,0.)).r,texture2D(uNoise,p*.021-rip*.25-vec2(0.,uT*.008)).r*1.35));
  vec2 sd=vec2(p.x*.825+p.y*.565,p.y*.825-p.x*.565);float st=texture2D(uNoise,vec2(sd.x*.105-uT*.03,sd.y*.024)).g*.6+texture2D(uNoise,vec2(sd.x*.23-uT*.05,sd.y*.055)+.4).g*.4;float open=smoothstep(.0,.035,st-.70+min(1.7,max(0.,vW.y+.1))*.082+vS.z*.03)*(.34+.4*smoothstep(.2,1.3,vW.y));
  float wob=b.g*.9+a.g*.6,edge=1.-smoothstep(.10,.20,dep*.55-wob*.26+.10+.07*sin(uT*.9+p.x*.12+p.y*.1));float lap=sin(dep*2.1-uT*1.1+wob*5.);float band=smoothstep(.80,.93,lap)*(1.-smoothstep(.8,3.4,dep))*smoothstep(.38,.46,a.g*.5+b.g*.5);
  float foam=clamp(edge+band*.7+open,0.,1.);foam+=smoothstep(1.6,3.2,vW.y)*lace*.9;foam=clamp(foam,0.,1.);
  c+=S.rgb*lampsAt(vW)*.55;c=mix(c,(uWL*1.02+lampsAt(vW)*.5)*(.86+.14*sh),foam*.92);c+=c*uFlash;
  float al=mix(.26,.93,smoothstep(.3,mix(5.,19.,S.a),dep));al=max(al,max(foam,fr*.7));al=mix(al,1.,smoothstep(60.,240.,distance(cameraPosition,vW))*(1.-uTable)*.6);
  gl_FragColor=vec4(fogged(c,vW),al);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
 }`});
export const waterMesh=new T.Mesh(patch(150,460,1.75),waterM);waterMesh.frustumCulled=false;waterMesh.receiveShadow=true;waterMesh.renderOrder=2;scene.add(waterMesh);
export const waterVR=new T.Mesh(patch(96,1,1),waterM);waterVR.frustumCulled=false;waterVR.receiveShadow=true;waterVR.renderOrder=2;waterVR.visible=false;scene.add(waterVR);

/* the cut edge of the tabletop sea: glass-blue, with the wave line along the top */
export const skirt=new T.Mesh(new T.CylinderGeometry(1,1,1,128,1,true),new T.ShaderMaterial({uniforms:own({}),side:T.DoubleSide,transparent:true,depthWrite:false,vertexShader:`uniform sampler2D uDeepT,uH;uniform float uT;uniform vec3 uClip;varying float vY,vB;varying vec2 vP;${WAVEG}
 void main(){vec2 q=uClip.xy+position.xz*uClip.z*.999;float h=waveAt(q,texture2D(uDeepT,q/${(HALF*2).toFixed(1)}+.5).a*1.5).x,b=texture2D(uH,q/${(HALF*2).toFixed(1)}+.5).r;float t=position.y+.5;vB=b;vY=mix(-10.,h,t);vP=q;gl_Position=projectionMatrix*viewMatrix*vec4(q.x,vY,q.y,1.);}`,
 fragmentShader:COMMON+`varying float vY,vB;varying vec2 vP;void main(){vec2 uv=uvW(vP);vec4 S=texture2D(uShal,uv);vec3 D=texture2D(uDeepT,uv).rgb;if(vY<vB)discard;vec3 c=mix(S.rgb*1.05,D,(1.-smoothstep(-8.,0.,vY)))*uWL;c+=vec3(.5)*smoothstep(-.35,-.05,vY-0.)*0.;gl_FragColor=vec4(c,.8);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`}));skirt.frustumCulled=false;skirt.renderOrder=1;skirt.visible=false;scene.add(skirt);

/* ---- sky, seen on the title screen and in the headset ---- */
export const sky=new T.Mesh(new T.SphereGeometry(1,40,24),new T.ShaderMaterial({uniforms:own({}),side:T.BackSide,depthWrite:false,vertexShader:'varying vec3 d;void main(){d=position;vec4 p=projectionMatrix*viewMatrix*vec4(position*900.+cameraPosition,1.);gl_Position=p.xyww;}',
 fragmentShader:COMMON+`varying vec3 d;void main(){vec3 v=normalize(d);float y=max(v.y,0.);vec3 c=mix(uHor,uTop,pow(smoothstep(0.,.7,y),.75));float s=max(dot(v,uSunDir),0.);c+=uSunCol*(pow(s,900.)*3.+pow(s,24.)*.28+pow(s,4.)*.10)*(1.-uNight*.7);
  vec2 q=v.xz/(v.y+.22);float n=texture2D(uNoise,q*.09+uT*.0012).g*.62+texture2D(uNoise,q*.27+uT*.002).g*.38;float cl=smoothstep(.52,.66,n)*smoothstep(.02,.2,v.y);vec3 cc=mix(uHor*1.05,vec3(1.)*max(uWL.r,.42),smoothstep(.52,.8,n)*.8);cc+=uSunCol*pow(s,6.)*.25;c=mix(c,cc,cl*.85);
  vec2 gq=v.xz/(v.y+.35)*70.,g=floor(gq);float st=fract(sin(dot(g,vec2(12.98,78.23)))*43758.5);c+=vec3(.9,.95,1.)*step(.9935,st)*(1.-smoothstep(.12,.42,length(fract(gq)-.5)))*smoothstep(.45,1.,uNight)*(1.-cl)*smoothstep(.05,.3,v.y);
  float au=texture2D(uNoise,vec2(q.x*.16+uT*.004,.3)).g;c+=uFlash*.5;if(v.y<0.)c=mix(uHor,uHor*.8,min(1.,-v.y*3.));gl_FragColor=vec4(c,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
 }`}));sky.frustumCulled=false;sky.renderOrder=-5;scene.add(sky);

/* ---- marks that lie on the water: wakes, warnings, dock rings ---- */
export const MK={blob:0,wake:1,ring:2,warn:3,dash:4,fill:5,arcs:6,chev:7,glow:8,lane:9,cross:10};
function inst(geo,n,names,mat,order){const g=new T.InstancedBufferGeometry();g.index=geo.index;g.setAttribute('position',geo.attributes.position);const A={};for(const[k,s]of names){const a=new T.InstancedBufferAttribute(new Float32Array(n*s),s);a.setUsage(T.DynamicDrawUsage);g.setAttribute(k,a);A[k]=a}g.instanceCount=0;const m=new T.Mesh(g,mat);m.frustumCulled=false;m.renderOrder=order;scene.add(m);return{m,A,g,n:0,max:n,done(){g.instanceCount=this.n;for(const k in A){A[k].clearUpdateRanges();A[k].addUpdateRange(0,this.n*A[k].itemSize);A[k].needsUpdate=true}}}}
const blend={transparent:true,depthWrite:false,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,blendEquation:T.AddEquation};
const flatG=patch(9,1,1);
const marks=inst(flatG,220,[['iA',4],['iB',4],['iC',4]],new T.ShaderMaterial(Object.assign({uniforms:own({}),polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-4,vertexShader:`attribute vec4 iA,iB,iC;uniform sampler2D uDeepT;uniform float uT;varying vec2 vU;varying vec3 vW;varying vec4 vB,vC;${WAVEG}
 void main(){float c=cos(iA.z),s=sin(iA.z);vec2 l=vec2(position.x*iA.w,position.z*iB.x),q=iA.xy+vec2(l.x*c-l.y*s,l.x*s+l.y*c);vU=position.xz;vB=vec4(iB.yzw,iA.w);vC=iC;float h=waveAt(q,texture2D(uDeepT,q/${(HALF*2).toFixed(1)}+.5).a*1.5).x;vW=vec3(q.x,h+.14,q.y);gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.);}`,
 fragmentShader:COMMON+`varying vec2 vU;varying vec3 vW;varying vec4 vB,vC;
 float ln(float d,float w){float f=fwidth(d);return 1.-smoothstep(w-f,w+f,abs(d));}
 void main(){clipTable(vW);float k=vB.x,p=vB.y,q=vB.z,sz=vB.w,r=length(vU),an=atan(vU.y,vU.x),a=0.,add=0.;vec3 c=vC.rgb;
  if(k<.5){a=(1.-smoothstep(.15,1.,r));}
  else if(k<1.5){/* wake: two arms and a churned middle, trailing behind */
   float t=(1.-vU.x)*.5,w=abs(vU.y);float n=texture2D(uNoise,vW.xz*.07+uT*.01).r,arm=1.-smoothstep(.0,.16+.12*t,abs(w-(.13+t*.78)));float mid=(1.-smoothstep(.05,.2+.1*t,w))*smoothstep(.04,.14,t);float l=(1.-smoothstep(.12,.55,n+t*.45));a=(arm*.9*smoothstep(.0,.06,t)+mid*.75)*l*(1.-smoothstep(.35,1.,t))*p;a+=(1.-smoothstep(.0,.13,abs(length(vU-vec2(.93,0.)*vec2(1.,1.))-.1)))*p*.0;}
  else if(k<2.5){float n=texture2D(uNoise,vW.xz*.09).r;a=(1.-smoothstep(0.,p+.02,abs(r-(1.-p-.02))))*(1.-smoothstep(.05,.7,n));}
  else if(k<3.5){float e=ln(r-.965,.03)*1.;float f=step(r,p)*.34+(1.-smoothstep(0.,.12,abs(r-p)))*.5;float s=.13*step(.5,fract((vU.x+vU.y)*sz*.16+uT*.6));a=r>1.?0.:max(e,f+s);}
  else if(k<4.5){float d=ln(r-1.+.55/sz,.30/sz)*step(.42,fract(an/6.2832*max(10.,floor(sz*2.3))+uT*.05));float f=smoothstep(.6,.97,r)*.16*step(r,1.-.5/sz)*step(sz,24.);a=r>1.?0.:d+f*(1.+p);}
  else if(k<5.5){float t=fract(.75-an/6.2832+1.);float d=ln(r-.9,.055);a=r>1.?0.:d*(t<p?1.:.28)+step(r,.86)*.12;}
  else if(k<6.5){float o=abs(abs(an)-1.5708);a=ln(r-.985,.010)*(1.-smoothstep(.5,.62,o))*(o<.62?1.:0.);a+=smoothstep(.75,.985,r)*step(r,.985)*(1.-smoothstep(.3,.62,o))*.10;}
  else if(k<7.5){float x=vU.x,y=abs(vU.y);float t=step(y,(1.-x)*.62)*step(-.75+y*.55,x);float i=step(y,(.8-x)*.5)*step(-.5+y*.55,x);a=t;c=mix(vec3(.12,.07,.02),c,i);}
  else if(k<8.5){float g=pow(max(0.,1.-r),2.);a=g*.0;add=g;}
  else if(k<9.5){float e=max(ln(abs(vU.y)-.95,.05),0.),s=step(.5,fract(vU.x*sz*.14-uT*2.2+abs(vU.y)*.35));a=max(e,s*.42)*(1.-smoothstep(.8,1.,abs(vU.x)))+.08;}
  else{vec2 u=vec2(vU.x+vU.y,vU.x-vU.y)*.7071;float n=texture2D(uNoise,vW.xz*.12).g*.12;a=max(step(abs(u.x),.16+n)*step(abs(u.y),.92),step(abs(u.y),.16+n)*step(abs(u.x),.92));}
  a*=vC.a;add*=vC.a;if(a+add<.004)discard;c=k<2.5?c*uWL:c;c=fogged(c,vW);gl_FragColor=vec4(c,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  gl_FragColor=vec4(gl_FragColor.rgb*(a+add),a);}`},blend)),3);
const C0=new T.Color();const cc={};export const lin=c=>cc[c]||(cc[c]=(C0.set(c),[C0.r,C0.g,C0.b]));
export function mark(kind,x,z,sx,sz,rot,c,a=1,p=0,q=0){if(marks.n>=marks.max)return;const i=marks.n++,A=marks.A.iA.array,B=marks.A.iB.array,C=marks.A.iC.array,o=i*4,l=lin(c);A[o]=x;A[o+1]=z;A[o+2]=rot;A[o+3]=sx;B[o]=sz;B[o+1]=kind;B[o+2]=p;B[o+3]=q;C[o]=l[0];C[o+1]=l[1];C[o+2]=l[2];C[o+3]=a}

/* ---- effects that face you: smoke, fire, bullets, sparks, rain ---- */
export const FX={puff:0,fire:1,glow:2,spark:3,orb:4,iron:5,drop:6,star:7,plank:8,streak:9,dart:10,flake:11,gear:12,leaf:13,bar:14};
const quad=new T.PlaneGeometry(2,2);
const fxs=inst(quad,1700,[['iP',4],['iC',4],['iD',4],['iV',4]],new T.ShaderMaterial(Object.assign({uniforms:own({}),vertexShader:`attribute vec4 iP,iC,iD,iV;varying vec2 vU;varying vec4 vC,vD;varying vec3 vW;
 void main(){vec4 v=viewMatrix*vec4(iP.xyz,1.);float vs=length(viewMatrix[0].xyz);vec2 l=position.xy;vU=l;vC=iC;vD=iD;vW=iP.xyz;
  if(iV.w>0.){vec3 d=mat3(viewMatrix)*iV.xyz;vec2 u=normalize(d.xy+vec2(1e-5,0.));vec2 w=vec2(-u.y,u.x);v.xyz+=d*l.x*iV.w;v.xy+=w*l.y*iP.w*vs;}
  else{float c=cos(iD.y),s=sin(iD.y);v.xy+=vec2(l.x*c-l.y*s,l.x*s+l.y*c)*iP.w*vs;}gl_Position=projectionMatrix*v;}`,
 fragmentShader:COMMON+`varying vec2 vU;varying vec4 vC,vD;varying vec3 vW;
 void main(){clipTable(vW);float k=vD.x,s=vD.z,q=vD.w,r=length(vU),a=0.,add=0.;vec3 c=vC.rgb;bool lit=false;
  if(k<.5){float n=texture2D(uNoise,vU*.16+s).g;float e=r+(n-.5)*.75;a=(1.-smoothstep(.70,.82,e));float l=smoothstep(-.5,.7,vU.y*.8-vU.x*.35+(n-.5));c*=mix(vec3(.62,.66,.74),vec3(1.1),smoothstep(.4,.6,l));lit=true;}
  else if(k<1.5){float n=texture2D(uNoise,vU*.18+vec2(s,s-uT*.4)).g;float e=r+(n-.5)*.8;a=(1.-smoothstep(.66,.8,e));c=mix(c,vec3(1.,.93,.6),(1.-smoothstep(.2,.55,e)));add=a*.34;a*=.72;}
  else if(k<2.5){add=pow(max(0.,1.-r),2.2);}
  else if(k<3.5){float d=abs(vU.y)*(1.2+abs(vU.x));add=(1.-smoothstep(.0,.9,d))*(1.-abs(vU.x));a=add*.25;c=mix(c,vec3(1.),(1.-smoothstep(.0,.45,d))*.8);}
  else if(k<4.5){/* enemy shot: dark rim, bright shell, white heart. Reads on any water */
   float rim=(1.-smoothstep(.74,.80,r)),sh=(1.-smoothstep(.58,.66,r)),co=(1.-smoothstep(.26,.40,r));a=rim;c=mix(c*.18,c,sh);c=mix(c,vec3(1.),co*.92);add=pow(max(0.,1.-r),2.)*.55;if(r>.8)c=vC.rgb;}
  else if(k<5.5){a=(1.-smoothstep(.72,.8,r));float l=dot(normalize(vec3(vU,sqrt(max(.0,.64-r*r)))),normalize(vec3(-.4,.7,.6)));c*=.35+.8*max(0.,l);c+=pow(max(0.,l),18.)*.8;lit=true;}
  else if(k<6.5){a=(1.-smoothstep(.6,.85,r));lit=true;}
  else if(k<7.5){float an=atan(vU.y,vU.x);float d=r*(1.+.75*abs(cos(an*2.)));float st=pow(max(0.,1.-min(abs(vU.x),abs(vU.y))*7.),2.)*max(0.,1.-r);add=st+(1.-smoothstep(.0,.28,r))*.8;}
  else if(k<8.5){a=step(abs(vU.x),.95)*step(abs(vU.y),.32);c*=.8+.3*step(0.,vU.y);lit=true;}
  else if(k<9.5){a=(1.-abs(vU.x))*step(abs(vU.y),.8)*.8;}
  else if(k<10.5){float b=step(abs(vU.y),.35)*step(-.7,vU.x)*step(vU.x,.6)+step(abs(vU.y),(1.-vU.x)*.9)*step(.5,vU.x);a=min(1.,b);c=mix(c,vec3(1.),step(.5,vU.x)*.6);add=smoothstep(.6,0.,length((vU-vec2(-.8,0.))*vec2(1.,1.3)))*1.2;}
  else if(k<11.5){a=(1.-smoothstep(.2,.8,r))*.95;}
  else if(k<12.5){float an=atan(vU.y,vU.x),t=.80+.16*step(0.,sin(an*8.));a=(1.-smoothstep(t-.06,t,r))*smoothstep(.22,.28,r);c*=.55+.6*smoothstep(-.6,.8,vU.y-vU.x*.4);c=mix(c*.2,c,1.-smoothstep(t-.16,t-.04,r));add=pow(max(0.,1.-r),2.)*.4;}
  else if(k<13.5){a=step(r*(1.+.9*abs(vU.y)),.8);lit=true;}
  else{vec2 u=vec2(vU.x,vU.y*7.);float o=step(abs(u.y),1.)*step(abs(u.x),1.);float i=step(abs(u.y),.62)*step(abs(u.x),.965);a=o*.95;c=mix(vec3(.03,.07,.09),mix(vec3(.13,.2,.22),c,step(u.x*.5+.5,s)),i);}
  a*=vC.a;add*=vC.a;if(a+add<.004)discard;if(lit)c*=uWL*.86+.12+lampsAt(vW)*.6;c=fogged(c,vW);gl_FragColor=vec4(c,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  gl_FragColor=vec4(gl_FragColor.rgb*(a+add),a);}`},blend)),6);
export function fx(kind,x,y,z,size,c,a=1,rot=0,seed=0,vx=0,vy=0,vz=0,len=0){if(fxs.n>=fxs.max)return;const i=fxs.n++,o=i*4,P=fxs.A.iP.array,C=fxs.A.iC.array,D=fxs.A.iD.array,V=fxs.A.iV.array,l=typeof c==='string'?lin(c):c;P[o]=x;P[o+1]=y;P[o+2]=z;P[o+3]=size;C[o]=l[0];C[o+1]=l[1];C[o+2]=l[2];C[o+3]=a;D[o]=kind;D[o+1]=rot;D[o+2]=seed;D[o+3]=0;V[o]=vx;V[o+1]=vy;V[o+2]=vz;V[o+3]=len}
export const beginFx=()=>{marks.n=0;fxs.n=0},endFx=()=>{marks.done();fxs.done()},fxRoom=()=>fxs.max-fxs.n;

/* ---- time of day: [time, sun, sun strength, sky light, ground light, strength, horizon, top, water light, night] ---- */
const K=[
 [0,'#a9c6ff',1.6,'#8fade8','#355a80',2.7,'#7898cc','#22386e','#7d9ccc',1],
 [.14,'#a9c6ff',1.6,'#8fade8','#355a80',2.7,'#7f9ccc','#263c74','#80a0cc',1],
 [.22,'#ffb27c',2.4,'#c9b6d8','#5a6a88',2.1,'#ffcfa8','#6f8fc8','#d8c0c0',.35],
 [.3,'#ffe2b0',3.7,'#d6ecff','#6b9a96',2.2,'#e9f0e2','#58a9de','#f6f1e2',0],
 [.5,'#fff3d8',4.1,'#d9f0ff','#6fa8a0',2.35,'#d5eef2','#469fdc','#ffffff',0],
 [.7,'#ffe6b4',3.8,'#dcecff','#769a92',2.2,'#eeeeda','#59a4d8','#fbf3e0',0],
 [.8,'#ff9d5c',3,'#dcb8c8','#6a6484',2.05,'#ffbf8c','#7a80c0','#eec4a6',.15],
 [.88,'#b09ae0',1.5,'#9296d8','#3b4f7c',2.1,'#a58fc8','#364a88','#9a92c8',.75],
 [1,'#a9c6ff',1.6,'#8fade8','#355a80',2.7,'#7898cc','#22386e','#7d9ccc',1]].map(k=>k.map(v=>typeof v==='string'?col(v):v));
const fogC=SEAS.map(s=>col(s.fog)),tmp=col('#fff');
export function light(tod,w,storm=0){let i=0;while(K[i+1][0]<tod)i++;const A=K[i],B=K[i+1],t=(tod-A[0])/(B[0]-A[0]),mixc=(o,k)=>o.copy(A[k]).lerp(B[k],t);
 const a=tod*TAU-PI/2,night=lerp(A[9],B[9],t),el=night>.6?.75:Math.max(.36,Math.sin(a)*.9),d=U.uSunDir.value;d.set(-Math.cos(a)*(night>.6?-.35:.62)-.16,el,-.34).normalize();
 mixc(sun.color,1);sun.intensity=lerp(A[2],B[2],t)*(1-.5*storm)*.86;mixc(hemi.color,3);mixc(hemi.groundColor,4);hemi.intensity=lerp(A[5],B[5],t)*.70;
 mixc(U.uHor.value,6);mixc(U.uTop.value,7);mixc(U.uWL.value,8);U.uNight.value=night;U.uSunCol.value.copy(sun.color).multiplyScalar(1-.6*storm);
 tmp.setRGB(0,0,0);if(w)for(let k=0;k<9;k++){tmp.r+=fogC[k].r*w[k];tmp.g+=fogC[k].g*w[k];tmp.b+=fogC[k].b*w[k]}U.uFog.value.copy(U.uHor.value).lerp(tmp.multiply(U.uWL.value),.6);
 if(storm){tmp.set('#6d8296');U.uFog.value.lerp(tmp,storm*.6);U.uHor.value.lerp(tmp,storm*.5);tmp.set('#a9bccc');U.uWL.value.lerp(tmp,storm*.45)}return night}
export function aimSun(x,z,r){const d=U.uSunDir.value;sun.target.position.set(x,0,z);sun.position.set(x+d.x*160,d.y*160,z+d.z*160);const c=sun.shadow.camera;if(c.right!==r){c.left=c.bottom=-r;c.right=c.top=r;c.near=20;c.far=320;c.updateProjectionMatrix()}}
let lampN=0;export const lampReset=()=>{lampN=0;for(let i=0;i<4;i++){U.uLampP.value[i].w=.01;U.uLampC.value[i].set(0,0,0)}};
export function lamp(x,y,z,r,c,k){if(lampN>=4)return;const l=lin(c);U.uLampP.value[lampN].set(x,y,z,r);U.uLampC.value[lampN].set(l[0]*k,l[1]*k,l[2]*k);lampN++}
export function pushWaves(){for(let i=0;i<3;i++){const r=sea.rollers[i];if(r){U.uRol.value[i].set(r.x,r.z,r.dx,r.dz);U.uRolH.value[i].set(r.h,r.len,0,0)}else U.uRolH.value[i].x=0}for(let i=0;i<4;i++){const r=sea.rings[i];r?U.uRing.value[i].set(r.x,r.z,r.r,r.h):U.uRing.value[i].w=0}}
