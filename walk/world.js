/* The Long Walk: the valley. Height, snow you can carve, river ice, trees, sky.
   Game coordinates: x is left/right, s is distance walked down the valley. In three.js, z = -s. */
const $=i=>document.getElementById(i),TAU=Math.PI*2,hyp=Math.hypot,mix=(a,b,t)=>a+(b-a)*t,cl=(v,a,b)=>v<a?a:v>b?b:v;
const sm=(a,b,v)=>{v=cl((v-a)/(b-a),0,1);return v*v*(3-2*v)},pick=a=>a[Math.random()*a.length|0],rr=(a,b)=>a+Math.random()*(b-a);
function mulberry(a){return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const hsh=(i,j)=>{let h=Math.imul(i,374761393)+Math.imul(j,668265263);h=Math.imul(h^h>>>13,1274126177);return((h^h>>>16)>>>0)/4294967296};
function vn(x,y){const i=Math.floor(x),j=Math.floor(y),u=sm(0,1,x-i),v=sm(0,1,y-j);return mix(mix(hsh(i,j),hsh(i+1,j),u),mix(hsh(i,j+1),hsh(i+1,j+1),u),v)}
THREE.ColorManagement.enabled=false;
const W=160,S0=-20,S1=740,NX=321,NS=761;
/* ---------- shape of the valley ---------- */
const cx=s=>26*Math.sin(s/92)+12*Math.sin(s/43+1);
const gs=(s,c,w)=>Math.exp(-(((s-c)/w)**2));
const hw=s=>{let h=82+9*Math.sin(s/61);h=mix(h,36,gs(s,285,22));h=mix(h,40,gs(s,612,28));h=mix(h,18,gs(s,566,15));h=mix(h,30,sm(645,660,s)*(1-sm(688,706,s)));return mix(h,84,sm(700,716,s))};
const YP=[[-20,34],[60,31],[120,27],[200,19],[285,14],[340,7],[370,2.8],[390,1.6],[412,2.8],[450,8],[520,14],[566,18],[588,15],[636,15],[660,19],[700,11],[740,5]];
const y0=s=>{let i=0;while(i<YP.length-2&&s>YP[i+1][0])i++;return mix(YP[i][1],YP[i+1][1],sm(YP[i][0],YP[i+1][0],s))};
/* bumps: s, offset from the middle, radius, height */
const BUMP=[[142,40,46,21],[334,34,26,10],[88,-38,24,6],[186,-34,24,5],[238,30,28,7],[120,66,26,9],[300,-52,24,8],[520,-64,28,10],[350,58,30,9],[466,12,30,8],[498,-46,28,9],[532,28,28,6],[442,-44,24,6],[352,-8,20,3]];
const riverS=x=>391+9*Math.sin(x/36)+4*Math.sin(x/15),RW=14;
const POND={x:cx(612),s:612,r:13,y:14.4};
const P=(s,o)=>({s,x:cx(s)+o});
const SPOT={start:P(20,0),owl:P(56,-7),tor:P(104,-27),slide:P(142,40),bram:P(176,-38),mitten:P(286,-24),girl:P(312,-62),camp:P(252,-56),river:P(456,54),cave:P(188,68),bones:P(140,-66),gate:P(285,0),juno:P(334,34),mabel:P(364,-34),corvin:P(366,14),fen:P(462,-40),giant:P(500,42),gorm:P(612,0),end:P(712,0)};
const SPRINGS=[['Morning Spring',44,24],['Halfway Spring',322,-32],['Pinewater Spring',436,26],['Last Spring',552,-17]].map((a,i)=>Object.assign(P(a[1],a[2]),{n:a[0],i}));
const FLATS=[SPOT.camp,SPOT.river,SPOT.cave].map(p=>({x:p.x,s:p.s}));
const Hg=new Float32Array(NX*NS),Dg=new Float32Array(NX*NS),Tg=new Uint8Array(NX*NS),SPD=new Uint8Array(NX*NS*4);
(function(){for(let j=0;j<NS;j++){const s=S0+j,c=cx(s),w=hw(s),yb=y0(s);for(let i=0;i<NX;i++){const x=i-W,d=Math.abs(x-c),t=Math.max(0,d-w),k=j*NX+i;
 let h=yb+(vn(x/17,s/17)-.5)*3.4+(vn(x/6+40,s/6)-.5)*.9,flat=Math.max(gs(s,612,30)*(1-sm(34,46,d)),0);
 for(const b of BUMP){const r=hyp(x-cx(b[0])-b[1],s-b[0]);if(r<b[2])h+=b[3]*(.5+.5*Math.cos(r/b[2]*Math.PI))}
 h=mix(h,15,flat);
 for(const p of FLATS){const r=hyp(x-p.x,s-p.s);if(r<20){if(p.y==null)p.y=y0(p.s);h=mix(p.y,h,sm(10,20,r))}}
 for(const p of SPRINGS){const r=hyp(x-p.x,s-p.s);if(r<13){if(p.y==null)p.y=y0(p.s)+(vn(p.x/17,p.s/17)-.5)*3.4;h=mix(p.y-1.1*(1-sm(3.5,6,r)),h,sm(6.5,13,r))}}
 const wall=t>0?Math.min(t*1.2,30+t*.28)*(.72+.56*vn(x/21+9,s/21))+(vn(x/8,s/8)-.5)*6*sm(3,18,t):0;h+=wall;
 const rd=Math.abs(s-riverS(x)),rk=1-sm(RW-1,RW+9,rd);h=mix(h,-3,rk);
 const pr=hyp(x-POND.x,s-POND.s);h=mix(h,11,1-sm(POND.r-1.5,POND.r+1.5,pr));
 Hg[k]=h;
 let dp=1.55*(.55+.9*vn(x/13+5,s/13));dp*=mix(1,1.25,1-sm(20,130,s));dp=mix(dp,.8,gs(s,612,26));dp=mix(dp,2.5,sm(642,656,s)*(1-sm(690,700,s)));dp*=1-.75*sm(4,16,t);dp*=1-sm(698,711,s+(vn(x/9,s/9)-.5)*8);
 dp*=sm(RW,RW+5,rd)*sm(POND.r,POND.r+2.5,pr);let moss=0;for(const p of SPRINGS){const r=hyp(x-p.x,s-p.s)+(vn(x/3,s/3)-.5)*3;dp*=sm(6.5,11,r);moss=Math.max(moss,1-sm(6,11.5,r))}
 for(const p of FLATS)dp*=mix(.12,1,sm(9,15,hyp(x-p.x,s-p.s)));Dg[k]=dp;
 const o=k*4;SPD[o]=255*cl(sm(3,10,t)*.5+.5*sm(15,40,t),0,1);SPD[o+1]=255*sm(699,712,s+(vn(x/9,s/9)-.5)*8);SPD[o+2]=255*moss;SPD[o+3]=255}}})();
const samp=(A,x,s)=>{const u=cl(x+W,0,NX-1.001),v=cl(s-S0,0,NS-1.001),i=u|0,j=v|0,a=u-i,b=v-j,k=j*NX+i;return mix(mix(A[k],A[k+1],a),mix(A[k+NX],A[k+NX+1],a),b)};
const packed=(x,s)=>samp(Tg,x,s)/255,snowAt=(x,s)=>samp(Dg,x,s),landY=(x,s)=>samp(Hg,x,s);
const inRiver=(x,s)=>Math.abs(s-riverS(x))<RW+.5,inPond=(x,s)=>hyp(x-POND.x,s-POND.s)<POND.r;
/* where feet go: a third of the way up through fresh snow, on the ground in a trail */
function footY(x,s){const h=landY(x,s)+snowAt(x,s)*.18;if(inRiver(x,s))return Math.max(h,0);if(inPond(x,s))return Math.max(h,POND.y);return h}
function slopeAt(x,s){return[(landY(x+1.5,s)-landY(x-1.5,s))/3,(landY(x,s+1.5)-landY(x,s-1.5))/3]}
/* ---------- renderer ---------- */
const R=new THREE.WebGLRenderer({canvas:$('gl'),antialias:true,powerPreference:'high-performance'});
R.outputColorSpace=THREE.LinearSRGBColorSpace;R.shadowMap.enabled=true;R.shadowMap.type=THREE.PCFSoftShadowMap;R.autoClear=true;
const scene=new THREE.Scene(),cam3=new THREE.PerspectiveCamera(46,1,.5,700);scene.fog=new THREE.Fog(0xffffff,50,150);
const hemi=new THREE.HemisphereLight(0xffffff,0x8899bb,1),sun=new THREE.DirectionalLight(0xffffff,1);
sun.castShadow=true;sun.shadow.mapSize.set(1536,1536);{const c=sun.shadow.camera;c.left=-42;c.right=42;c.top=52;c.bottom=-34;c.near=10;c.far=190}sun.shadow.bias=-.0012;sun.shadow.normalBias=.12;scene.add(hemi,sun,sun.target);
/* ---------- the snow trail: a picture of the valley floor that feet draw into ---------- */
const trailRT=new THREE.WebGLRenderTarget(1024,2048,{depthBuffer:false,minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter,generateMipmaps:false});
const tCam=new THREE.OrthographicCamera(0,1,1,0,-1,1),tScene=new THREE.Scene(),wipe=new THREE.Scene(),NSt=400,stP=new Float32Array(NSt*3),stA=new Float32Array(NSt*2);let stN=0;
const stGeo=new THREE.BufferGeometry();stGeo.setAttribute('position',new THREE.BufferAttribute(stP,3));stGeo.setAttribute('a',new THREE.BufferAttribute(stA,2));
const stamps=new THREE.Points(stGeo,new THREE.ShaderMaterial({depthTest:false,depthWrite:false,transparent:true,blending:THREE.CustomBlending,blendEquation:THREE.MaxEquation,blendSrc:THREE.OneFactor,blendDst:THREE.OneFactor,
 vertexShader:'attribute vec2 a;varying float k;void main(){k=a.y;gl_PointSize=a.x;gl_Position=projectionMatrix*vec4(position.xy,0.,1.);}',
 fragmentShader:'varying float k;void main(){float r=length(gl_PointCoord-.5)*2.;float p=k*(1.-smoothstep(.5,.72,r));float m=k*smoothstep(.5,.74,r)*(1.-smoothstep(.76,1.,r));gl_FragColor=vec4(p,m,0.,1.);}'}));
stamps.frustumCulled=false;tScene.add(stamps);
const wq=new THREE.Mesh(new THREE.PlaneGeometry(1,1),new THREE.MeshBasicMaterial({color:0,depthTest:false,side:2}));wq.frustumCulled=false;wipe.add(wq);let wipes=[];
function stampCPU(x,s,r,k){const v=k*255;for(let j=Math.max(0,Math.ceil(s-r-S0));j<=Math.min(NS-1,s+r-S0);j++)for(let i=Math.max(0,Math.ceil(x-r+W));i<=Math.min(NX-1,x+r+W);i++)if(hyp(i-W-x,j+S0-s)<=r+.35){const q=j*NX+i;if(Tg[q]<v)Tg[q]=v}}
function stamp(x,s,r,k){if(stN<NSt){stP[stN*3]=(x+W)/320;stP[stN*3+1]=(s-S0)/760;stA[stN*2]=r*2/.62*3.05;stA[stN*2+1]=k;stN++}stampCPU(x,s,r,k)}
function wipeStrip(x,s,dx,ds,len,wid){wipes.push([x,s,dx,ds,len,wid]);const n=Math.ceil(len),m=Math.ceil(wid/2);for(let a=0;a<=n*1.4;a++)for(let b=-m*1.4;b<=m*1.4;b++){const i=Math.round(x+dx*a*.7-ds*b*.7+W),j=Math.round(s+ds*a*.7+dx*b*.7-S0);if(i>=0&&j>=0&&i<NX&&j<NS)Tg[j*NX+i]=0}}
function flushTrail(){if(!stN&&!wipes.length)return;const ac=R.autoClear;R.autoClear=false;R.setRenderTarget(trailRT);
 for(const w of wipes){wq.position.set((w[0]+w[2]*w[4]/2+W)/320,(w[1]+w[3]*w[4]/2-S0)/760,0);const g=wq.geometry.attributes.position,c=[[-1,-1],[1,-1],[-1,1],[1,1]];c.forEach(([a,b],i)=>{const l=a*w[4]/2,q=b*w[5]/2;g.setXYZ(i,(w[2]*l-w[3]*q)/320,(w[3]*l+w[2]*q)/760,0)});g.needsUpdate=true;R.render(wipe,tCam)}wipes=[];
 if(stN){stGeo.setDrawRange(0,stN);stGeo.attributes.position.needsUpdate=stGeo.attributes.a.needsUpdate=true;R.render(tScene,tCam);stN=0}
 R.setRenderTarget(null);R.autoClear=ac}
function clearTrail(){Tg.fill(0);stN=0;wipes=[];R.setRenderTarget(trailRT);const c=new THREE.Color();R.getClearColor(c);R.setClearColor(0,1);R.clear();R.setRenderTarget(null)}
function redrawTrail(){for(let j=0;j<NS;j++)for(let i=0;i<NX;i++){const v=Tg[j*NX+i];if(v>20){if(stN>=NSt)flushTrail();stP[stN*3]=i/320;stP[stN*3+1]=j/760;stA[stN*2]=9;stA[stN*2+1]=v/255;stN++}}flushTrail()}
/* ---------- terrain ---------- */
const hf=new Uint16Array(NX*NS*2);for(let i=0;i<NX*NS;i++){hf[i*2]=THREE.DataUtils.toHalfFloat(Hg[i]);hf[i*2+1]=THREE.DataUtils.toHalfFloat(Dg[i])}
const hTex=new THREE.DataTexture(hf,NX,NS,THREE.RGFormat,THREE.HalfFloatType);hTex.minFilter=hTex.magFilter=THREE.LinearFilter;hTex.needsUpdate=true;
const mTex=new THREE.DataTexture(SPD,NX,NS);mTex.minFilter=mTex.magFilter=THREE.LinearFilter;mTex.needsUpdate=true;
const ND=8,dA=[],dB=[],dC=[];for(let i=0;i<ND;i++){dA.push(new THREE.Vector4());dB.push(new THREE.Vector4());dC.push(new THREE.Vector4())}
const U={uO:{value:new THREE.Vector2()},hT:{value:hTex},tT:{value:trailRT.texture},mT:{value:mTex},uT:{value:0},dA:{value:dA},dB:{value:dB},dC:{value:dC},uShade:{value:new THREE.Color(.6,.7,.95)},uGlow:{value:new THREE.Color(1,.8,.6)}};
/* marks painted straight on the ground. A: x,s,radius or half width,kind(0 none 1 ring 2 strip 3 disc) B: dx,ds,length,fill C: colour */
const DECAL=`uniform vec4 dA[${ND}];uniform vec4 dB[${ND}];uniform vec4 dC[${ND}];uniform float uT;
vec3 decals(vec3 c,vec2 p){for(int i=0;i<${ND};i++){vec4 a=dA[i];if(a.w<.5)continue;vec4 b=dB[i];float m=0.;vec2 q=p-a.xy;
 if(a.w<1.5){float r=length(q);float an=atan(q.y,q.x);m=smoothstep(.34,.2,abs(r-a.z))*(b.w>.5?1.:step(.35,fract(an*a.z*.32+uT*.25)));m=max(m,.10*step(r,a.z));}
 else if(a.w<2.5){float l=dot(q,b.xy),w=dot(q,vec2(-b.y,b.x));float in1=step(0.,l)*step(l,b.z)*step(abs(w),a.z);float ed=smoothstep(.5,.3,min(a.z-abs(w),min(l,b.z-l)));float ch=step(.6,fract((l-abs(w)*.7)*.22-uT*1.2));m=in1*max(ed,.16+.3*ch+.35*step(l,b.w*b.z));}
 else{float r=length(q);m=step(r,a.z)*.22+step(r,a.z*b.w)*.3+smoothstep(.3,.15,abs(r-a.z))*.8;}
 c=mix(c,dC[i].rgb,clamp(m,0.,1.)*dC[i].a);}return c;}`;
const HFN=`uniform sampler2D hT;uniform sampler2D tT;
vec2 hu(vec2 p){return vec2((p.x+160.5)/321.,(p.y+20.5)/761.);}vec2 tu(vec2 p){return vec2((p.x+160.)/320.,(p.y+20.)/760.);}
float topY(vec2 p){vec2 h=texture2D(hT,hu(p)).rg;vec4 t=texture2D(tT,tu(p));return h.r+h.g*(1.-.86*t.r)+min(h.g,1.2)*.42*t.g*(1.-t.r);}`;
const axis=(n,f,g,far)=>{const a=[0];let v=0,st=n;while(v<far){v+=st;if(v>f)st=Math.min(6,st*g);if(st>=1)st=Math.round(st*2)/2;a.push(v)}return a};
const tGeo=new THREE.BufferGeometry();{const xs=axis(.5,24,1.09,128),X=[...xs.slice(1).map(v=>-v).reverse(),...xs],za=axis(.5,34,1.07,170),zb=axis(.5,14,1.15,40),Z=[...zb.slice(1).map(v=>-v).reverse(),...za],p=[],ix=[];
 for(const z of Z)for(const x of X)p.push(x,0,z);const n=X.length;for(let j=0;j<Z.length-1;j++)for(let i=0;i<n-1;i++){const a=j*n+i;ix.push(a,a+1,a+n,a+1,a+n+1,a+n)}
 tGeo.setAttribute('position',new THREE.Float32BufferAttribute(p,3));tGeo.setAttribute('normal',new THREE.Float32BufferAttribute(p.map((_,i)=>i%3===1?1:0),3));tGeo.setIndex(ix)}
const tMat=new THREE.MeshLambertMaterial({color:0xffffff});
tMat.onBeforeCompile=q=>{Object.assign(q.uniforms,U);
 q.vertexShader=q.vertexShader.replace('#include <common>','#include <common>\nuniform vec2 uO;varying vec2 vP;'+HFN).replace('#include <begin_vertex>','vP=position.xz+uO;vec3 transformed=vec3(vP.x,topY(vP),-vP.y);');
 q.fragmentShader=q.fragmentShader.replace('#include <common>','#include <common>\nvarying vec2 vP;uniform sampler2D mT;uniform vec3 uShade;uniform vec3 uGlow;'+HFN+DECAL+`
 float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}`)
 .replace('#include <normal_fragment_begin>',`vec2 e=vec2(.55,0.);float hx=topY(vP+e)-topY(vP-e),hs=topY(vP+e.yx)-topY(vP-e.yx);float g0=ns(vP*.9+vec2(ns(vP*.35)*3.,0.));vec3 wn=normalize(vec3(-hx/1.1-(g0-.5)*.16,1.,hs/1.1));
 vec3 normal=normalize((viewMatrix*vec4(wn,0.)).xyz);vec3 nonPerturbedNormal=normal;`)
 .replace('#include <color_fragment>',`vec4 M=texture2D(mT,hu(vP));vec4 T=texture2D(tT,tu(vP));float sd=texture2D(hT,hu(vP)).g;vec2 e0=vec2(1.2,0.);vec2 sl=vec2(texture2D(hT,hu(vP+e0)).r-texture2D(hT,hu(vP-e0)).r,texture2D(hT,hu(vP+e0.yx)).r-texture2D(hT,hu(vP-e0.yx)).r)/2.4;
 float n1=ns(vP*.7),n2=ns(vP*2.3),st=length(sl);vec3 snow=mix(vec3(.88,.92,.98),vec3(.95,.95,.945),n1);
 snow=mix(snow,uShade*1.12,.30*T.r+.12*smoothstep(.2,.7,T.g));
 vec3 rock=mix(vec3(.36,.36,.47),vec3(.55,.51,.56),ns(vec2(dot(vP,vec2(.2,.3)),(vP.x-vP.y)*.06)*2.))*(.82+.3*n2);
 float rk=smoothstep(.95,1.3,st+(n1-.5)*.7)*M.r+smoothstep(1.35,1.6,st)*(1.-M.g);vec3 c=mix(snow,rock,clamp(rk,0.,1.));
 vec3 dirt=mix(vec3(.62,.50,.36),vec3(.78,.62,.36),n2);c=mix(c,dirt,smoothstep(.55,.95,T.r)*(1.-smoothstep(.5,1.,sd))*.55*(1.-M.g)*step(.05,sd));
 vec3 gr=mix(vec3(.38,.60,.24),vec3(.62,.74,.30),n1)*(.88+.22*n2);c=mix(c,gr,smoothstep(.4,.6,M.g+(n2-.5)*.3)*(1.-rk*.8));c=mix(c,mix(vec3(.40,.54,.24),vec3(.60,.66,.30),n2),smoothstep(.35,.6,M.b+(n2-.5)*.3));
 c=decals(c,vP);diffuseColor.rgb=c;`)
 .replace('#include <opaque_fragment>',`float sn=1.-clamp(rk,0.,1.);outgoingLight+=diffuseColor.rgb*uShade*.21*sn;outgoingLight=mix(outgoingLight,1.-exp(-outgoingLight*2.45),smoothstep(.55,1.,max(outgoingLight.r,outgoingLight.b)));
 vec2 cell=floor(vP*3.);float gl=h1(cell);float tw=step(.965,gl)*smoothstep(.13,.03,length(fract(vP*3.)-.5+vec2(gl-.98,.98-gl)*8.))*pow(max(0.,sin(gl*900.+uT*1.7+vViewPosition.x*.5)),12.);outgoingLight+=uGlow*tw*1.2*sn*(1.-M.g)*(1.-smoothstep(20.,60.,length(vViewPosition)));
 #include <opaque_fragment>`)};
const terrain=new THREE.Mesh(tGeo,tMat);terrain.frustumCulled=false;terrain.receiveShadow=true;scene.add(terrain);
/* ---------- ice that holds, groans and breaks ---------- */
class Ice{constructor(x0,s0,nx,ns,y,inside,thick){Object.assign(this,{x0,s0,nx,ns,c:2,y,inside});const n=nx*ns;this.th=new Float32Array(n);this.st=new Float32Array(n);this.br=new Float32Array(n);this.ok=new Uint8Array(n);this.px=new Uint8Array(n*4);
  for(let j=0;j<ns;j++)for(let i=0;i<nx;i++){const x=x0+i*2+1,s=s0+j*2+1,k=j*nx+i;this.ok[k]=inside(x,s)?1:0;this.th[k]=thick(x,s)}
  this.tex=new THREE.DataTexture(this.px,nx,ns);this.tex.minFilter=this.tex.magFilter=THREE.LinearFilter;this.dirty=true;
  const g=new THREE.PlaneGeometry(nx*2,ns*2);g.rotateX(-Math.PI/2);const m=new THREE.MeshLambertMaterial({color:0xffffff});
  m.onBeforeCompile=q=>{Object.assign(q.uniforms,U,{iT:{value:this.tex},iR:{value:new THREE.Vector4(x0,s0,nx*2,ns*2)}});
   q.vertexShader=q.vertexShader.replace('#include <common>','#include <common>\nvarying vec2 vP;').replace('#include <begin_vertex>','#include <begin_vertex>\nvec4 wq0=modelMatrix*vec4(position,1.);vP=vec2(wq0.x,-wq0.z);');
   q.fragmentShader=q.fragmentShader.replace('#include <common>','#include <common>\nvarying vec2 vP;uniform sampler2D iT;uniform vec4 iR;uniform vec3 uShade;uniform vec3 uGlow;'+HFN+DECAL+`
   vec2 h2(vec2 p){p=vec2(dot(p,vec2(127.1,311.7)),dot(p,vec2(269.5,183.3)));return fract(sin(p)*43758.5453);}
   float crk(vec2 p){vec2 n=floor(p),f=fract(p);float a=8.,b=8.;for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){vec2 g=vec2(i,j);vec2 r=g+h2(n+g)-f;float d=dot(r,r);if(d<a){b=a;a=d;}else if(d<b)b=d;}return sqrt(b)-sqrt(a);}
   float vz(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i).x,h2(i+vec2(1,0)).x,f.x),mix(h2(i+vec2(0,1)).x,h2(i+vec2(1,1)).x,f.x),f.y);}`)
   .replace('#include <color_fragment>',`vec4 I=texture2D(iT,(vP-iR.xy)/iR.zw);float v1=vz(vP*.45),v2=vz(vP*1.6);float c1=crk(vP*.33),c2=crk(vP*.9+4.);
   vec3 thin=mix(vec3(.16,.50,.62),vec3(.30,.68,.76),v1),thk=mix(vec3(.72,.90,.96),vec3(.90,.97,1.),v1);vec3 c=mix(thin,thk,smoothstep(.12,.8,I.r+(v2-.5)*.14));
   c=mix(c,vec3(.97,.985,1.),smoothstep(.62,.8,vz(vP*.21+7.)+(v2-.5)*.2)*.8*smoothstep(.2,.7,I.r));
   c+=.10*(1.-smoothstep(.0,.05,c1))*(1.-I.g);
   float w=I.g*.22;float k=max(1.-smoothstep(w*.5,w*.5+.05,c1),(1.-smoothstep(w*.4,w*.4+.06,c2))*step(.42,I.g))*step(.06,I.g);c=mix(c,mix(vec3(1.),vec3(.03,.20,.30),smoothstep(.4,.75,I.g)),k*.92);
   vec4 T=texture2D(tT,tu(vP));c=mix(c,vec3(.93,.97,1.),T.r*.4);
   float b=smoothstep(.42,.5,I.b+(c1-.3)*.35+(v2-.5)*.12);float wv=vz(vP*.8+vec2(uT*.7,uT*.3))+vz(vP*1.7-vec2(uT*.5,uT*.9))*.5;vec3 wat=mix(vec3(.03,.24,.36),vec3(.12,.47,.57),wv*.7);wat+=vec3(.75)*smoothstep(1.06,1.2,wv);c=mix(c,wat,b);c=mix(c,vec3(1.),smoothstep(.34,.44,I.b+(c1-.3)*.35+(v2-.5)*.12)*(1.-b));
   c=decals(c,vP);diffuseColor.rgb=c;`)};
  this.mesh=new THREE.Mesh(g,m);this.mesh.position.set(x0+nx,y,-(s0+ns));this.mesh.receiveShadow=true;scene.add(this.mesh)}
 cell(x,s){const i=(x-this.x0)/2|0,j=(s-this.s0)/2|0;return i<0||j<0||i>=this.nx||j>=this.ns?-1:j*this.nx+i}
 at(x,s){const k=this.cell(x,s);return k>=0&&this.ok[k]?k:-1}
 load(x,s,w,dt){const k=this.at(x,s);if(k<0||this.br[k]>0)return;for(let b=-1;b<=1;b++)for(let a=-1;a<=1;a++){const q=k+a+b*this.nx;if(q>=0&&q<this.th.length&&this.ok[q])this.st[q]+=Math.max(0,w-this.th[q]*3.1)*dt*(a||b?.22:.62)}}
 hit(x,s,r,p){for(let j=0;j<this.ns;j++)for(let i=0;i<this.nx;i++){const d=hyp(this.x0+i*2+1-x,this.s0+j*2+1-s),k=j*this.nx+i;if(d<r&&this.ok[k]&&!this.br[k])this.st[k]+=p*(1-d/r)*(1.25-this.th[k])}}
 step(dt,cb){let any=0;for(let k=0;k<this.th.length;k++){if(this.br[k]>0){this.br[k]-=dt;if(this.br[k]<=0){this.br[k]=0;this.st[k]=0}any=1}else if(this.st[k]>0){if(this.st[k]>=1){this.br[k]=34+Math.random()*8;this.st[k]=1;cb(this.x0+k%this.nx*2+1,this.s0+(k/this.nx|0)*2+1,this)}else this.st[k]=Math.max(0,this.st[k]-dt*.05);any=1}}
  if(any||this.dirty){this.dirty=any>0;const p=this.px;for(let k=0;k<this.th.length;k++){const o=k*4;p[o]=this.th[k]*255;p[o+1]=Math.min(1,this.st[k])*255;p[o+2]=this.br[k]>0?Math.min(1,this.br[k]/4)*255:0;p[o+3]=255}this.tex.needsUpdate=true}}}
const BRIDGE={x:SPOT.mabel.x+8,on:false};
const river=new Ice(-160,356,160,36,0,(x,s)=>Math.abs(s-riverS(x))<RW+1.5,(x,s)=>{const c=cx(391),e=1-sm(5,13,Math.abs(s-riverS(x))),th=.46+.34*vn(x/9,s/9);let t=mix(.95,th,e);t=mix(t,1,gs(x,c+50,8));return t});
const pond=new Ice(POND.x-16,POND.s-16,16,16,POND.y,(x,s)=>hyp(x-POND.x,s-POND.s)<POND.r+1,()=>.74);
const iceAt=(x,s)=>river.at(x,s)>=0?river:pond.at(x,s)>=0?pond:null;
const wet=(x,s)=>{const i=iceAt(x,s);return!!i&&i.br[i.at(x,s)]>.3};
/* ---------- geometry kit: coloured, flat-shaded, one mesh per part ---------- */
class Kit{constructor(){this.p=[];this.c=[]}
 add(g,col,o={}){g=g.index?g.toNonIndexed():g;const a=g.attributes.position,m=new THREE.Matrix4().compose(new THREE.Vector3(...(o.p||[0,0,0])),new THREE.Quaternion().setFromEuler(new THREE.Euler(...(o.r||[0,0,0]))),new THREE.Vector3(...(Array.isArray(o.k)?o.k:[o.k||1,o.k||1,o.k||1]))),v=[0,1,2].map(()=>new THREE.Vector3()),A=new THREE.Vector3(),B=new THREE.Vector3(),C=new THREE.Color();
  for(let i=0;i<a.count;i+=3){for(let j=0;j<3;j++){v[j].fromBufferAttribute(a,i+j);if(o.f)o.f(v[j]);v[j].applyMatrix4(m)}A.subVectors(v[1],v[0]);B.subVectors(v[2],v[0]);const n=A.cross(B).normalize(),y=(v[0].y+v[1].y+v[2].y)/3;C.set(typeof col==='function'?col(n,v[0],y):col);const j=o.j==null?.05:o.j,q=1+(hsh(i,this.p.length)-.5)*2*j;let r=C.r*q,g2=C.g*q,b=C.b*q;if(o.snow&&n.y>o.snow){r=.95;g2=.97;b=1}
   for(const w of v){this.p.push(w.x,w.y,w.z);this.c.push(r,g2,b)}}return this}
 geo(){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(this.p,3));g.setAttribute('color',new THREE.Float32BufferAttribute(this.c,3));g.computeVertexNormals();g.computeBoundingSphere();return g}}
const ICO=d=>new THREE.IcosahedronGeometry(1,d),CONE=(n=7,r=1,h=1)=>new THREE.ConeGeometry(r,h,n),CYL=(a,b,h,n=7)=>new THREE.CylinderGeometry(a,b,h,n),BOX=(a,b,c)=>new THREE.BoxGeometry(a,b,c);
function sweep(pts,rad,n=6){const c=new THREE.CatmullRomCurve3(pts.map(p=>new THREE.Vector3(...p))),m=Math.max(5,pts.length*3),f=c.computeFrenetFrames(m),p=[],ix=[];for(let i=0;i<=m;i++){const t=i/m,q=c.getPoint(t),u=t*(rad.length-1),k=Math.min(rad.length-2,u|0),r=mix(rad[k],rad[k+1],u-k);for(let j=0;j<n;j++){const a=j/n*TAU,x=Math.cos(a)*r,y=Math.sin(a)*r;p.push(q.x+f.normals[i].x*x+f.binormals[i].x*y,q.y+f.normals[i].y*x+f.binormals[i].y*y,q.z+f.normals[i].z*x+f.binormals[i].z*y)}}
 for(let i=0;i<m;i++)for(let j=0;j<n;j++){const a=i*n+j,b=i*n+(j+1)%n;ix.push(a,b,a+n,b,b+n,a+n)}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setIndex(ix);return g}
const MAT=new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide});
MAT.onBeforeCompile=q=>{q.fragmentShader=q.fragmentShader.replace('#include <opaque_fragment>','outgoingLight+=diffuseColor.rgb*.2;\n#include <opaque_fragment>')};
/* ---------- trees and rocks ---------- */
const TG={};{let k=new Kit();k.add(CYL(.22,.34,2,6),0x5b4038,{p:[0,1,0]});[[2.3,2.5,1.9],[1.85,2.3,3.4],[1.3,2,4.8],[.75,1.6,6]].forEach(([r,h,y],i)=>{const f=v=>{if(v.y<0){const a=Math.atan2(v.z,v.x);const q=1+.16*Math.sin(a*4+i*2);v.x*=q;v.z*=q;v.y-=.06*Math.sin(a*4+i*2)}};k.add(CONE(8),(n,p)=>['#1f5a55','#27695c','#30765f','#3a8265'][i],{p:[0,y+h/2-.5,0],k:[r,h,r],f,j:.09});k.add(CONE(8),0xf3f8ff,{p:[.1,y+h/2-.18,.06],k:[r*.74,h*.78,r*.74],f,j:.02})});TG.pine=k.geo();
 k=new Kit();k.add(sweep([[0,0,0],[.12,1.6,.05],[-.05,3.2,0],[.1,4.8,.05]],[.24,.2,.15,.07],6),(n,p,y)=>hsh(y*5|0,3)>.72?'#4a4148':'#f1ece6',{j:.03});for(const[x,y,z,r]of[[0,5,0,1.15],[.95,4.2,.3,.85],[-.9,4.35,-.2,.9],[.2,4.5,-.9,.8],[-.1,4,.95,.75]])k.add(ICO(1),['#f2a63a','#e98a2c','#f6bd4c'][x*9&1?0:y*5%3|0],{p:[x,y,z],k:[r,r*.82,r],j:.1,snow:.86});TG.birch=k.geo();
 k=new Kit();k.add(sweep([[0,0,0],[.1,2,.1],[-.1,4.2,0],[.15,6,.1]],[.36,.3,.2,.06],6),0x6d5a52,{snow:.8});for(let i=0;i<9;i++){const a=i*2.4,y=1.8+i*.42,l=1.5-i*.12;k.add(CYL(.03,.09,l,4),0x76635a,{p:[Math.cos(a)*l*.42,y+.25,Math.sin(a)*l*.42],r:[Math.sin(a)*1.1,0,-Math.cos(a)*1.1]})}k.add(CYL(.4,.4,.35,7),0xff7a2e,{p:[.03,.95,.03],j:.02});TG.dead=k.geo();
 for(let i=0;i<3;i++){k=new Kit();k.add(ICO(1),(n,p)=>n.y<-.2?'#4d4a60':'#77738a',{k:[1.3,.95,1.1],p:[0,.45,0],f:v=>v.multiplyScalar(.8+.45*hsh(Math.round(v.x*9)+i*31,Math.round(v.y*9+v.z*17))),snow:.55,j:.08});TG['rock'+i]=k.geo()}
 k=new Kit();for(let i=0;i<5;i++){const a=i*1.26;k.add(CONE(3),'#d7b45c',{p:[Math.cos(a)*.18,.42,Math.sin(a)*.18],k:[.07,.95+.3*(i%2),.07],r:[Math.sin(a)*.35,0,-Math.cos(a)*.35],j:.14})}TG.grass=k.geo();
 k=new Kit();for(let i=0;i<5;i++){const a=i*1.26,x=Math.cos(a)*.35,z=Math.sin(a)*.35;k.add(CYL(.025,.03,.5,3),'#5f9a3c',{p:[x,.25,z]});k.add(ICO(0),['#ff5d73','#ffd23f','#fff6f0','#b36be0','#ff9a3c'][i],{p:[x,.55,z],k:[.15,.1,.15]})}TG.flower=k.geo()}
const TREES=[],ROCKS=[],hashT=new Map(),HK=(x,s)=>(Math.floor(x/8)+500)*10000+Math.floor(s/8)+500,CHN=55,inst=[];
const addHash=o=>{const k=HK(o.x,o.s);(hashT.get(k)||hashT.set(k,[]).get(k)).push(o)};
function around(x,s,f){for(let b=-1;b<2;b++)for(let a=-1;a<2;a++){const l=hashT.get(HK(x+a*8,s+b*8));if(l)for(const o of l)f(o)}}
const M4=new THREE.Matrix4(),V3=new THREE.Vector3(),Q4=new THREE.Quaternion(),Q5=new THREE.Quaternion(),K3=new THREE.Vector3(),UP=new THREE.Vector3(0,1,0);
function placeTree(t){Q4.setFromAxisAngle(UP,t.rot);if(t.fall>0){V3.set(Math.cos(t.dir),0,Math.sin(t.dir));Q5.setFromAxisAngle(V3,t.fall*1.5);Q4.premultiply(Q5)}K3.setScalar(t.k);M4.compose(V3.set(t.x,t.y-(t.gone||0),-t.s),Q4,K3);t.im.setMatrixAt(t.i,M4);t.im.instanceMatrix.needsUpdate=true}
(function(){const rnd=mulberry(77),keep=[...Object.values(SPOT).map(p=>[p.x,p.s,11]),...SPRINGS.map(p=>[p.x,p.s,14]),[SPOT.gorm.x,612,41],[SPOT.juno.x,334,18]],lists={};
 const clear=(x,s,m)=>keep.every(k=>hyp(x-k[0],s-k[1])>k[2]+m);
 for(let n=0,g=0;n<1350&&g<30000;g++){const s=rnd()*735-14,c=cx(s),w=hw(s),d=(rnd()*2-1)*(w+20),x=c+d,ad=Math.abs(d),wood=sm(424,440,s)*(1-sm(536,552,s));
  if(Math.abs(s-riverS(x))<RW+5||(ad<w&&s>555&&s<700))continue;if(!clear(x,s,2))continue;if(s>138&&s<232&&d>8&&d<58)continue;const edge=sm(w*.5,w*.95,ad);if(rnd()>edge*.85+wood*.55+.045)continue;if(ad<7&&!wood)continue;if(samp(Dg,x,s)<.1&&s<690)continue;
  let ok=true;around(x,s,o=>{if(hyp(o.x-x,o.s-s)<3.1)ok=false});if(!ok)continue;const ty=rnd()<(s>415?.1:s<230?.42:.22)&&ad<w+4?'birch':'pine',t={x,s,y:landY(x,s)-.1,k:(ty==='pine'?.82:.86)+rnd()*.5,rot:rnd()*6,fall:0,ty,r:.7};TREES.push(t);addHash(t);n++}
 for(const[o,q]of[[-17,-9],[-3,-13],[13,-15]]){const x=SPOT.mabel.x+o,s=SPOT.mabel.s+q,t={x,s,y:landY(x,s),k:1.15,rot:o,fall:0,ty:'dead',r:.8,mark:1};TREES.push(t);addHash(t)}
 for(const o of[-1.7,1.7]){const t={x:SPOT.bram.x+o,s:SPOT.bram.s+2.4,y:landY(SPOT.bram.x+o,SPOT.bram.s+2.4),k:1.2,rot:o,fall:0,ty:'birch',r:.7,bram:1};TREES.push(t);addHash(t)}
 for(let n=0,g=0;n<250&&g<6000;g++){const s=rnd()*725-8,w=hw(s),d=(rnd()*2-1)*(w+14),x=cx(s)+d;if(Math.abs(s-riverS(x))<RW+2||!clear(x,s,4)||(Math.abs(d)<9&&s<560)||(s>140&&s<230&&d>8&&d<56)||(s>640&&Math.abs(d)<12))continue;const k=.7+rnd()*rnd()*2.4;let ok=true;around(x,s,o=>{if(hyp(o.x-x,o.s-s)<k+1.6)ok=false});if(!ok)continue;const o={x,s,k,r:k*1.05,rock:1,y:landY(x,s)-.1+snowAt(x,s)*.6,rot:rnd()*6,ty:'rock'+(rnd()*3|0),fall:0};ROCKS.push(o);addHash(o);n++}
 const deco=[];for(let n=0;n<1500;n++){const end=n>760,s=end?704+rnd()*34:rnd()*690,x=cx(s)+(rnd()*2-1)*hw(s);if(Math.abs(s-riverS(x))<RW+2||inPond(x,s)||hyp(x-SPOT.gorm.x,s-612)<16)continue;const dp=snowAt(x,s);if(!end&&dp>1.5)continue;deco.push({x,s,y:landY(x,s)+(end?0:dp*.8),k:.7+rnd()*.8,rot:rnd()*6,fall:0,ty:end&&rnd()<.72?'flower':'grass'})}
 for(const o of[...TREES,...ROCKS,...deco]){const c=o.ty+'|'+Math.floor((o.s+20)/CHN);(lists[c]=lists[c]||[]).push(o)}
 for(const c in lists){const ty=c.split('|')[0],l=lists[c],im=new THREE.InstancedMesh(TG[ty],MAT,l.length);im.castShadow=ty!=='grass'&&ty!=='flower';im.receiveShadow=true;l.forEach((o,i)=>{o.im=im;o.i=i;placeTree(o)});im.computeBoundingSphere();scene.add(im);inst.push(im)}})();
/* ---------- sky ---------- */
const skyU={a:{value:new THREE.Color()},b:{value:new THREE.Color()},sc:{value:new THREE.Color()},sd:{value:new THREE.Vector3(0,.2,-1)},uT:U.uT,au:{value:0}};
const sky=new THREE.Mesh(new THREE.SphereGeometry(500,24,16),new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,fog:false,uniforms:skyU,vertexShader:'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:`varying vec3 d;uniform vec3 a,b,sc,sd;uniform float uT,au;float h(float x){return fract(sin(x*91.7)*4375.5);}float n(float x){float i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(h(i),h(i+1.),f);}
 void main(){vec3 v=normalize(d);float y=v.y;vec3 c=mix(a,b,smoothstep(0.,.5,y));float s=max(0.,dot(v,normalize(sd)));c+=sc*(pow(s,9.)*.38+pow(s,900.)*2.);float an=atan(v.x,-v.z);
 float w=n(an*7.+uT*.05)+.5*n(an*17.-uT*.08);float band=smoothstep(.1,.22,y)*(1.-smoothstep(.3,.75,y));c+=au*band*(.35+.65*n(an*40.+w*3.))*w*mix(vec3(.15,.95,.6),vec3(.6,.35,1.),smoothstep(.2,.6,y))*.62;
 float m1=.05+.11*n(an*5.+3.)+.05*n(an*13.)+.015*n(an*41.);float m2=.02+.08*n(an*8.+20.)+.04*n(an*23.);vec3 mt=mix(a,vec3(.42,.52,.78),.42);c=mix(c,mix(mt,vec3(1.),.35*smoothstep(m1-.05,m1,y)),1.-smoothstep(m1-.004,m1,y));c=mix(c,mix(a,vec3(.35,.45,.7),.25*smoothstep(-.02,.05,y)),1.-smoothstep(m2-.004,m2,y));gl_FragColor=vec4(c,1.);}`}));sky.frustumCulled=false;scene.add(sky);
/* light by place: s, sky low, sky high, sun colour, sun strength, shade colour, ambient, sun direction */
const LIGHT=[[0,'#ffc9b0','#7fa4e8','#ffd0a0',1.02,'#a9b3ee',.72,[-.8,.62,.25],0],[120,'#e9f1ff','#58a2f0','#fff0d2',1.05,'#a7c1f5',.74,[-.65,.8,.35],0],[300,'#dcefff','#3f97ee','#fff6e2',1.08,'#a3c4fa',.76,[-.45,.9,.4],0],[400,'#d8f2ff','#3a9fe8','#fff2d8',1.08,'#9fcbf8',.76,[.5,.85,.35],0],[490,'#ffe2b0','#6fa3dc','#ffce86',1.1,'#b3b2ea',.7,[.85,.6,.3],0],[590,'#c9a8ea','#2f3f9a','#ffb7c4',.84,'#8f98ee',.78,[.75,.7,.25],1],[665,'#a9bfee','#4a62b8','#cfdcff',.78,'#96aef0',.8,[.3,.8,.3],.6],[706,'#ffdf9c','#62b4f2','#ffe0a0',1.16,'#b5c6ee',.74,[-.6,.62,-.35],0],[740,'#ffe6a8','#5cb8f6','#ffe6b0',1.18,'#b9cdf0',.76,[-.6,.62,-.35],0]].map(l=>[l[0],...l.slice(1,4).map(c=>new THREE.Color(c)),l[4],new THREE.Color(l[5]),l[6],new THREE.Vector3(...l[7]).normalize(),l[8]]);
const LC={a:new THREE.Color(),b:new THREE.Color(),c:new THREE.Color(),d:new THREE.Color(),v:new THREE.Vector3()};
function lightAt(s,storm){let i=0;while(i<LIGHT.length-2&&s>LIGHT[i+1][0])i++;const p=LIGHT[i],q=LIGHT[i+1],t=cl((s-p[0])/(q[0]-p[0]),0,1),L=(k,o)=>o.copy(p[k]).lerp(q[k],t);
 L(1,LC.a);L(2,LC.b);L(3,LC.c);L(5,LC.d);LC.v.copy(p[7]).lerp(q[7],t).normalize();LC.a.lerp(new THREE.Color('#dfe8f7'),storm*.8);skyU.a.value.copy(LC.a);skyU.b.value.copy(LC.b).lerp(LC.a,storm*.7);skyU.sc.value.copy(LC.c);skyU.sd.value.copy(LC.v);skyU.au.value=mix(p[8],q[8],t)*(1-storm);
 scene.fog.color.copy(LC.a);sun.color.copy(LC.c);sun.intensity=mix(p[4],q[4],t)*2.2*(1-.35*storm);hemi.color.copy(LC.d).lerp(new THREE.Color(1,1,1),.25);hemi.groundColor.copy(LC.d).multiplyScalar(.85);hemi.intensity=mix(p[6],q[6],t)*1.9;U.uShade.value.copy(LC.d);U.uGlow.value.copy(LC.c)}
/* ---------- particles ---------- */
const PN=700,pp=new Float32Array(PN*3),pc=new Float32Array(PN*4),ps=new Float32Array(PN),PA=[];for(let i=0;i<PN;i++)PA.push({l:0});let pI=0;
const pGeo=new THREE.BufferGeometry();pGeo.setAttribute('position',new THREE.BufferAttribute(pp,3));pGeo.setAttribute('c',new THREE.BufferAttribute(pc,4));pGeo.setAttribute('z',new THREE.BufferAttribute(ps,1));
const pU={h:{value:800}};const pts=new THREE.Points(pGeo,new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:pU,vertexShader:'attribute vec4 c;attribute float z;varying vec4 k;uniform float h;void main(){k=c;vec4 m=modelViewMatrix*vec4(position,1.);gl_PointSize=min(180.,z*h/-m.z);gl_Position=projectionMatrix*m;}',fragmentShader:'varying vec4 k;void main(){float r=length(gl_PointCoord-.5)*2.;float a=k.a*(1.-smoothstep(.55,1.,r));if(a<.01)discard;gl_FragColor=vec4(k.rgb,a);}'}));pts.frustumCulled=false;pts.renderOrder=5;scene.add(pts);
const PCOL=new Map();function puff(x,y,s,o={}){const q=PA[pI=(pI+1)%PN],h=o.c||'#f6faff';let c=PCOL.get(h);if(!c)PCOL.set(h,c=new THREE.Color(h));q.x=x;q.y=y;q.s=s;q.vx=(o.vx||0)+rr(-1,1)*(o.sp||0);q.vy=(o.vy||0)+Math.random()*(o.up||0);q.vs=(o.vs||0)+rr(-1,1)*(o.sp||0);q.g=o.g==null?9:o.g;q.L=q.l=(o.l||.8)*rr(.7,1.3);q.z=(o.z||.5)*rr(.7,1.3);q.gr=o.gr||0;q.a=o.a||.9;q.c=c}
function stepParts(dt){for(let i=0;i<PN;i++){const q=PA[i];if(q.l>0){q.l-=dt;q.vy-=q.g*dt;q.x+=q.vx*dt;q.y+=q.vy*dt;q.s+=q.vs*dt;q.z+=q.gr*dt;const t=Math.max(0,q.l/q.L);pp[i*3]=q.x;pp[i*3+1]=q.y;pp[i*3+2]=-q.s;pc[i*4]=q.c.r;pc[i*4+1]=q.c.g;pc[i*4+2]=q.c.b;pc[i*4+3]=q.a*Math.min(1,t*2);ps[i]=q.z}else{ps[i]=0;pc[i*4+3]=0;pp[i*3+1]=-999}}pGeo.attributes.position.needsUpdate=pGeo.attributes.c.needsUpdate=pGeo.attributes.z.needsUpdate=true}
/* falling snow: wraps round the camera in the shader */
const fN=520,fp=new Float32Array(fN*3);for(let i=0;i<fN*3;i++)fp[i]=Math.random();const fGeo=new THREE.BufferGeometry();fGeo.setAttribute('position',new THREE.BufferAttribute(fp,3));
const fU={uT:{value:0},o:{value:new THREE.Vector3()},w:{value:0},h:pU.h,am:{value:.6}};const flakes=new THREE.Points(fGeo,new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:fU,vertexShader:'uniform vec3 o;uniform float uT,w,h;void main(){vec3 b=vec3(64.,34.,64.);vec3 p=position*b;p.y-=uT*(3.+position.x*3.);p.x+=sin(uT*.7+position.z*20.)*1.2;p.z-=w;p=mod(p-o,b)-b*.5+o;vec4 m=viewMatrix*vec4(p,1.);gl_PointSize=min(14.,(.10+.11*position.y)*h/-m.z);gl_Position=projectionMatrix*m;}',fragmentShader:'uniform float am;void main(){float r=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(1.,1.,1.,am*(1.-smoothstep(.4,1.,r)));}'}));flakes.frustumCulled=false;flakes.renderOrder=6;scene.add(flakes);
/* the storm behind you */
const stU={uT:U.uT,c:{value:new THREE.Color('#e9effa')}};const stormG=new THREE.Group();for(let i=0;i<5;i++){const m=new THREE.Mesh(new THREE.PlaneGeometry(340,70),new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:2,uniforms:{...stU,i:{value:i}},vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:'varying vec2 u;uniform float uT,i;uniform vec3 c;float h(vec2 p){return fract(sin(dot(p,vec2(12.98,78.23)))*43758.5);}float n(vec2 p){vec2 k=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(k),h(k+vec2(1,0)),f.x),mix(h(k+vec2(0,1)),h(k+vec2(1,1)),f.x),f.y);}void main(){vec2 p=u*vec2(16.,4.)+vec2(uT*(.5+i*.13)+i*7.,-uT*.12);float a=n(p)*.55+n(p*2.3)*.3+n(p*5.)*.15;a=smoothstep(.22,.75,a+.35-u.y*.75);gl_FragColor=vec4(mix(c,vec3(.68,.75,.92),(1.-u.y)*.35*n(p*1.7)),a*.62);}'}));m.position.set(0,24,i*5);m.renderOrder=4;stormG.add(m)}scene.add(stormG);
