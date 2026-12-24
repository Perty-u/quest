/* People, rides and animals. Every model is one jointed mesh, nose toward -z, feet at y 0 */
import{THREE,Geo,Rig,joint,rgb}from'./engine.js';
import{clamp,lerp,sm,noise,rng}from'./layout.js';
const v3=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
export const ghost={value:new THREE.Color(0xffe27a)};
/* ================= people ================= */
export const SKINS={
 peter:{n:'You',coat:0xf0a92b,coat2:0xd98a1e,pants:0x2f3e5c,skin:0xe0a882,hair:0x5a3d2e,shoe:0xf4ead6,sole:0xc8412f,hat:'beanie',hatc:0xc8412f,beard:1},
 squatch:{n:'Sasquatch',coat:0x7a4f35,coat2:0x67412c,pants:0x6d4630,skin:0xb98a6a,hair:0x5a3826,shoe:0x5a3826,sole:0xb98a6a,fur:1,big:1.28},
 nana:{n:'Nana Rose',coat:0x8a4a8f,coat2:0x74397a,pants:0xf0c3cf,skin:0xe8b797,hair:0xeeeaf0,shoe:0xfbf6ee,sole:0xe5574a,hat:'bun',skirt:0xd9607a,pearls:1},
 salt:{n:'Old Salt',coat:0xffcf3a,coat2:0xe8b422,pants:0xffcf3a,skin:0xd79b78,hair:0xf5f2ec,shoe:0x2f3a44,sole:0x1f2830,hat:'sou',hatc:0xffcf3a,beard:2},
 astro:{n:'Lost Astronaut',coat:0xf6f4ef,coat2:0xe0dfe4,pants:0xf6f4ef,skin:0xe0a882,hair:0x4a4452,shoe:0xd9d5da,sole:0xe5574a,hat:'dome',pack:1},
 river:{n:'',coat:0x3f9c95,coat2:0x2f7f7a,pants:0x2a2f3f,skin:0xc78a63,hair:0x2a2226,shoe:0xf4ead6,sole:0x4a4650},
 plum:{n:'',coat:0x9c4f7a,coat2:0x7f3f63,pants:0x3f4a5f,skin:0x8a5a3f,hair:0x1f1a1e,shoe:0xf4ead6,sole:0x4a4650},
};
const LT=.47,LS=.47,LU=.31,LF=.30;
function riderGeo(s){const g=new Geo(),fat=s.fur?1.3:1,dk=s.coat2;
 /* torso: hips to shoulders, a jacket with a hem and collar */
 g.part(0);g.push(new THREE.Matrix4().makeRotationX(Math.PI/2));
 g.loft([[.10,0,.001,.001],[.09,0,.155*fat,.115*fat],[-.02,0,.185*fat,.135*fat],[-.20,.0,.165*fat,.125*fat],[-.38,.008,.205*fat,.14*fat],[-.50,.006,.20*fat,.12*fat],[-.565,0,.10*fat,.085*fat],[-.60,0,.07,.065],[-.605,0,.001,.001]].map(([z,y,w,h])=>[z,y,w,h]),s.coat,12);g.pop();
 if(!s.fur){g.box(.018,.44,.02,dk,0,.29,-.138);g.torus(.092,.026,dk,0,.575,0,1.57,0,0,6.283,12,5);g.torus(.168,.022,dk,0,-.055,0,1.57,0,0,6.283,14,5)}
 else for(let i=0;i<14;i++){const a=i*2.4;g.cyl(0,.05,.16,i%2?s.coat2:s.coat,Math.cos(a)*.2,.05+i*.036,Math.sin(a)*.15,Math.PI,0,4)}
 if(s.skirt){g.cyl(.17,.34,.34,s.skirt,0,-.12,0,0,0,14)}
 if(s.pearls)for(let i=0;i<9;i++){const a=i/8*3.14;g.ball(.02,0xffffff,-Math.cos(a)*.11,.545-Math.sin(a)*.05,-.10-Math.sin(a)*.03,1,1,1,5)}
 if(s.pack){g.box(.30,.42,.17,0xe0dfe4,0,.32,.20);g.box(.18,.10,.04,0xe5574a,0,.40,.295);g.box(.14,.09,.03,0x355f8c,0,.33,-.15)}
 /* head */
 g.part(1);g.cyl(.052,.058,.11,s.skin,0,.03,0,0,0,8);
 g.push(new THREE.Matrix4().makeRotationX(Math.PI/2));g.loft([[-.055,-.02,.02,.03],[-.075,-.028,.062,.075],[-.13,-.012,.092,.108],[-.20,0,.101,.118],[-.27,.004,.092,.108],[-.315,.006,.055,.07],[-.33,.006,.001,.001]],s.skin,12);g.pop();
 g.rod([0,.205,-.112],[0,.172,-.142],.014,s.skin,.022,5);
 for(const q of[-1,1]){g.ball(.010,0x2a1f1f,q*.036,.208,-.110,1,1.3,.7,6);g.box(.036,.009,.012,s.hair,q*.037,.232,-.110,0,0,q*-.08);g.ball(.022,s.skin,q*.101,.195,.004,.6,1.3,1,6)}
 if(s.hat!=='dome'){const back=(y0)=>{g.ball(.114,s.hair,0,.235,.026,.97,.92,.98,10)};if(s.hat==='bun'){g.ball(.118,s.hair,0,.245,.018,1,.86,1.02,10);g.ball(.062,s.hair,0,.345,.045,1,1,1,8)}
  else if(s.fur){g.ball(.125,s.hair,0,.26,.02,1,1.05,1.05,9);for(let i=0;i<10;i++){const a=i*.628;g.cyl(0,.035,.14,s.hair,Math.cos(a)*.10,.11,Math.sin(a)*.10+.02,Math.PI,0,4)}g.ball(.05,s.skin,0,.165,-.105,1.2,.8,.6,7)}
  else back();
  if(s.hat==='beanie'){g.push(new THREE.Matrix4().makeRotationX(Math.PI/2));g.loft([[-.225,.012,.112,.126],[-.262,.012,.115,.128],[-.265,.012,.108,.121],[-.33,.014,.085,.097],[-.365,.016,.04,.05],[-.372,.016,.001,.001]],s.hatc,12);g.pop();g.ball(.030,0xfbeee0,0,.385,.016,1,1,1,7)}
  if(s.hat==='sou'){g.ball(.118,s.hatc,0,.265,.012,1,.8,1.05,10);g.cyl(.115,.20,.045,s.coat2,0,.248,.04,.18,0,14)}}
 else{g.ball(.175,0xbfe3ee,0,.2,0,1,1,1,14);g.torus(.12,.03,0xd9d5da,0,.045,0,1.57,0,0,6.283,14,5);g.ball(.05,0xffffff,-.08,.27,-.13,1,.6,.4,6)}
 if(s.beard)g.push(new THREE.Matrix4().makeRotationX(Math.PI/2)).loft([[s.beard>1?.05:-.04,-.045,.02,.02],[-.075,-.034,.068,.076],[-.125,-.018,.089,.104],[-.156,-.012,.090,.105],[-.160,-.012,.001,.001]],s.hair,10).pop();
 /* limbs hang down from their joints */
 const arm=(k)=>{g.part(k);g.cap([0,0,0],[0,-LU,0],.062*fat,s.coat,8)},fore=k=>{g.part(k);g.rod([0,0,0],[0,-LF+.05,0],.056*fat,s.coat,.046*fat,8);g.torus(.045*fat,.012,dk,0,-LF+.05,0,1.57,0,0,6.283,8,4);g.ball(.047*(s.fur?1.3:1),s.skin,0,-LF-.01,0,.8,1.15,1,7)};
 const thigh=k=>{g.part(k);g.rod([0,.02,0],[0,-LT,0],.092*fat,s.pants,.068*fat,9);g.ball(.068*fat,s.pants,0,-LT,0,1,1,1,8)},shin=k=>{g.part(k);g.rod([0,0,0],[0,-LS+.07,0],.067*fat,s.skirt?s.skin:s.pants,.05*fat,9);const w=s.fur?1.55:1;g.box(.095*w,.05,.27*w,s.sole,0,-LS-.0,-.055*w);g.ball(.055*w,s.shoe,0,-LS+.045,-.10*w,.88,.8,1.7,8);g.ball(.052*w,s.shoe,0,-LS+.06,.02,.9,1,1,7)};
 arm(2);arm(3);fore(4);fore(5);thigh(6);thigh(7);shin(8);shin(9);return g}
const A=v3(),B=v3(),J=v3(),P=v3(),FW=v3(0,0,-1),BK=v3(0,0,1),UP=v3(0,1,0),M=new THREE.Matrix4();
export class Rider{constructor(skin,main){const s=SKINS[skin];this.s=s;this.rig=new Rig(riderGeo(s),10,{hull:main?.016:.0,ghost:main?ghost:null});this.g=new THREE.Group();this.g.add(this.rig.group);this.big=s.big||1;this.rig.group.scale.setScalar(1.12*this.big);
  this.p={hip:v3(0,.92,0),lean:0,roll:0,twist:0,hy:0,hp:0,hl:v3(-.25,.6,-.1),hr:v3(.25,.6,-.1),fl:v3(-.11,0,0),fr:v3(.11,0,0),kl:v3(0,0,-1),kr:v3(0,0,-1),el:v3(-.5,-.3,.6),er:v3(.5,-.3,.6),ftl:0,ftr:0};this.q=JSON.parse(JSON.stringify(this.p,(k,v)=>v&&v.isVector3?[v.x,v.y,v.z]:v));this.cur={};for(const k in this.p){const w=this.p[k];this.cur[k]=w.isVector3?w.clone():w}}
 /* ease from the last pose to the wanted one */
 ease(dt,rate=14){const k=1-Math.exp(-rate*dt);for(const n in this.p){const w=this.p[n];if(w.isVector3)this.cur[n].lerp(w,k);else this.cur[n]+=(w-this.cur[n])*k}this.apply()}
 snap(){for(const n in this.p){const w=this.p[n];if(w.isVector3)this.cur[n].copy(w);else this.cur[n]=w}this.apply()}
 apply(){const c=this.cur,b=this.rig.bones,k=1/(1.12*this.big),R=this.rig;const H=P.copy(c.hip).multiplyScalar(k*1);H.y=c.hip.y*k;
  const hip=new THREE.Vector3().copy(H);R.set(0,hip.x,hip.y,hip.z,-c.lean,c.twist,c.roll);R.set(1,0,.60,0,c.lean*.75+c.hp,c.hy-c.twist*.6,0,0);
  for(const s of[0,1]){const sg=s?1:-1;
   A.set(sg*.215*(this.s.fur?1.2:1),.515,0).applyMatrix4(b[0]);B.copy(s?c.hr:c.hl).multiplyScalar(k);joint(J,A,B,LU,LF,s?c.er:c.el);R.aim(2+s,A,J,FW);R.aim(4+s,J,B,FW);
   A.set(sg*.095,-.02,0).applyMatrix4(b[0]);B.copy(s?c.fr:c.fl).multiplyScalar(k);B.y+=LS*0+.03;joint(J,A,B,LT,LS,s?c.kr:c.kl);R.aim(6+s,A,J,FW);M.identity();R.aim(8+s,J,B,FW);const f=s?c.ftr:c.ftl;if(f)b[8+s].multiply(M.makeRotationY(f))}}
}
/* ================= rides ================= */
const bone_=(g,a,b,r,c)=>{g.rod(a,b,r*.62,c,r*.55,7);for(const p of[a,b])for(const s of[-1,1])g.ball(r*.95,c,p[0]+s*r*.4,p[1],p[2],1,.9,1,7)};
/* a fat knobby tyre on a black rim */
const mtbWheel=(g,r,hub)=>{const T=0x222127,K2=0x34323b,S=0xc9c6c4;g.torus(r-.056,.047,T,0,0,0,0,1.5708,0,6.2832,30,8);
 for(let i=0;i<30;i++){const a=i/30*6.2832,side=i%2?1:-1;g.box(.040,.030,.044,T,side*.026,Math.cos(a)*(r-.014),Math.sin(a)*(r-.014),a);g.box(.022,.022,.030,T,-side*.043,Math.cos(a)*(r-.040),Math.sin(a)*(r-.040),a)}
 g.torus(r-.110,.017,K2,0,0,0,0,1.5708,0,6.2832,26,5);g.torus(r-.089,.007,0xf2b42a,0,0,0,0,1.5708,0,6.2832,26,4);
 for(let i=0;i<8;i++){const a=i/8*3.1416;g.rod([0,Math.cos(a)*(r-.113),Math.sin(a)*(r-.113)],[0,-Math.cos(a)*(r-.113),-Math.sin(a)*(r-.113)],.006,S,.006,3)}g.cyl(.045,.045,hub*2,K2,0,0,0,0,1.5708,10)};
const wheel=(g,r,w,tyre,rim,sp=8,hub=.05)=>{g.torus(r-.035,.036,tyre,0,0,0,0,1.5708,0,6.2832,22,6);g.torus(r-.075,.013,rim,0,0,0,0,1.5708,0,6.2832,20,4);for(let i=0;i<sp;i++){const a=i/sp*3.1416;g.rod([0,Math.cos(a)*(r-.07),Math.sin(a)*(r-.07)],[0,-Math.cos(a)*(r-.07),-Math.sin(a)*(r-.07)],.006,rim,.006,3)}g.cyl(hub,hub,w,0x3a3a42,0,0,0,0,1.5708,10)};
const tyre=(g,r,w,col=0x2a2730,rim=0xd8d4cf)=>{g.cyl(r,r,w,col,0,0,0,0,1.5708,16);g.cyl(r*.62,r*.62,w+.02,rim,0,0,0,0,1.5708,12);g.cyl(r*.2,r*.2,w+.05,col,0,0,0,0,1.5708,8)};
export const R0={
 /* a little two-seat roadster, roof folded, headlights up, off to nowhere in particular. Our own shape, no badges */
 car(){const g=new Geo(),C=0xe23a30,D=0x24222b,S=0xd6d9de,I=0xc98d55,L_=0xfff3c8;g.part(0);
  g.loft([[-1.98,.56,.001,.001],[-1.96,.56,.52,.13],[-1.80,.58,.70,.20],[-1.35,.61,.80,.25],[-.6,.63,.80,.26],[.3,.63,.80,.25],[1.1,.65,.81,.26],[1.6,.66,.76,.23],[1.88,.64,.58,.17],[1.92,.64,.001,.001]].map(q=>[...q,3.2]),C,22);
  for(const s of[-1,1]){g.ball(.46,C,s*.60,.58,-1.22,.56,.72,1.35,14);g.ball(.46,C,s*.61,.62,1.20,.56,.70,1.30,14);for(const z of[-1.22,1.20])g.torus(.38,.045,D,s*.84,.34,z,0,1.5708,0,3.1416,14,6);
   g.box(.30,.17,.24,C,s*.48,.95,-1.44);g.box(.24,.12,.04,L_,s*.48,.955,-1.575);g.box(.05,.05,.13,D,s*.815,.74,.42);g.ball(.12,0xe5352f,s*.52,.70,1.83,1.35,.72,.5,10);g.box(.16,.07,.05,0xffb03a,s*.56,.56,-1.90,0,s*-.45);g.box(.05,.11,.15,C,s*.88,.98,-.36);g.box(.05,.09,1.7,0xb52a24,s*.79,.38,0);
   g.rod([s*.66,.88,-.52],[s*.58,1.32,-.22],.035,D,.035,6);for(const x of[.20,.50])g.rod([s*x,.86,.72],[s*x,1.22,.68],.03,S,.03,6);g.rod([s*.20,1.22,.68],[s*.50,1.22,.68],.03,S,.03,6)}
  /* a small round smile */
  g.ball(.22,D,0,.47,-1.90,1.5,.42,.4,12);g.rod([-.58,1.32,-.22],[.58,1.32,-.22],.035,D,.035,6);
  g.box(1.24,.04,1.18,D,0,.88,.12);g.box(1.26,.11,.26,D,0,.92,-.42,.25);for(const x of[-.33,.33]){g.box(.42,.10,.44,I,x,.90,.24);g.box(.40,.42,.11,I,x,1.06,.52,.14);g.box(.24,.12,.09,I,x,1.31,.57,.1)}g.box(.11,.09,.62,D,0,.93,.14);g.rod([0,.95,.02],[0,1.05,-.01],.018,S,.018,5);g.ball(.03,D,0,1.06,-.01,1,1,1,6);g.box(.28,.05,.04,D,0,1.24,-.20);
  /* the folded roof, and a suitcase and a rolled blanket on the trunk rack */
  g.loft([[.74,.92,.001,.001],[.76,.92,.60,.07],[.98,.93,.62,.09],[1.16,.90,.56,.05],[1.18,.90,.001,.001]].map(q=>[...q,3]),0x3a3037,16);
  for(const z of[1.30,1.58])g.rod([-.42,.94,z],[.42,.94,z],.02,S,.02,5);g.box(.62,.20,.32,0x9a6238,-.06,1.05,1.44);for(const x of[-.24,.12])g.box(.05,.21,.33,0xe8cfa0,x,1.05,1.44);g.rod([.34,1.03,1.28],[.34,1.03,1.60],.085,0x2f9c95,.085,9);
  g.box(.42,.13,.03,L_,0,.56,1.90);g.cyl(.04,.04,.12,S,.42,.36,1.86,1.5708,0,9);g.rod([0,.44,1.75],[0,.47,2.24],.045,D,.045,6);g.ball(.085,S,0,.53,2.24,1,1,1,7);
  const w=()=>{g.cyl(.34,.34,.22,0x221f28,0,0,0,0,1.5708,18);g.cyl(.23,.23,.23,S,0,0,0,0,1.5708,12);for(let i=0;i<7;i++)g.box(.24,.045,.38,0x9a9aa4,0,0,0,i*.898);g.cyl(.055,.055,.25,D,0,0,0,0,1.5708,8)};for(let k=1;k<5;k++){g.part(k);w()}
  g.part(5);g.torus(.16,.020,D,0,0,0,0,0,0,6.283,16,6);g.box(.30,.03,.02,S,0,0,0);
  const Q=[[1,-.77,-1.22],[2,.77,-1.22],[3,-.77,1.20],[4,.77,1.20]];return{g,bones:6,anim(R,s){R.set(0,0,0,0,s.pitch||0,0,s.lean||0);for(const[k,x,z]of Q)R.set(k,x,.34,z,-(s.roll||0)/.34,k<3?(s.steer||0):0,0);R.set(5,-.33,1.07,-.16,-.45,0,(s.steer||0)*2.4)}}},
 /* El Macho: a little 1970s fibreglass egg, teal below, white on top. The origin is its axle */
 macho(){const g=new Geo(),T=0x1fa596,W_=0xf7f3e8,Gl=0x2b3a48,D=0x2a2834;g.part(0);
  const sh=[[-1.80,1.30,.001,.001],[-1.72,1.30,.62,.55],[-1.45,1.33,.92,.88],[-.7,1.36,1.03,1.0],[.7,1.36,1.03,1.0],[1.45,1.33,.92,.88],[1.72,1.30,.62,.55],[1.80,1.30,.001,.001]].map(q=>[...q,3.2]);const n0=g.p.length;g.loft(sh,W_,22);const c=rgb(T);for(let i=n0;i<g.p.length;i+=9){const y=(g.p[i+1]+g.p[i+4]+g.p[i+7])/3;if(y<1.30)for(let k=0;k<9;k+=3){g.c[i+k]=c.r;g.c[i+k+1]=c.g;g.c[i+k+2]=c.b}}
  g.box(2.09,.07,2.6,0xd9d5cc,0,1.31,0);for(const s of[-1,1])g.box(.04,.44,.80,Gl,s*1.02,1.72,s>0?.62:-.1);g.box(.05,1.42,.66,0xe9e5da,1.02,1.16,-.42);g.box(.05,.36,.42,Gl,1.045,1.66,-.42);g.box(.05,.05,.12,D,1.06,1.16,-.18);
  g.box(1.1,.42,.05,Gl,0,1.74,-1.62,.28);g.box(1.1,.40,.05,Gl,0,1.72,1.63,-.28);g.box(.6,.12,.6,W_,0,2.38,0);for(const s of[-1,1]){g.box(.26,.14,.05,0xe5352f,s*.56,.86,1.62);g.rod([s*.5,.52,-1.3],[0,.52,-2.52],.05,D,.05,6);g.torus(.42,.07,T,s*.98,.36,.06,0,1.5708,0,3.1416,12,6)}
  g.box(.12,.14,.24,D,0,.56,-2.55);g.rod([0,.1,-2.1],[0,.62,-2.1],.05,0xd6d9de,.05,6);g.cyl(.15,.15,.4,W_,0,.78,-1.95,0,0,10);g.box(1.7,.1,.2,D,0,.52,1.6);
  /* awning rolled up on the door side, a string of bunting */
  g.rod([1.06,2.05,-1.1],[1.06,2.05,1.1],.07,0xf2b134,.07,7);for(let i=0;i<7;i++)g.tri([1.08,2.0,-.9+i*.3],[1.08,2.0,-.72+i*.3],[1.1,1.84,-.81+i*.3],[0xe5574a,0xf2b134,0x3f9c95][i%3],[1,0,0]);
  for(let k=1;k<3;k++){g.part(k);g.cyl(.33,.33,.2,0x221f28,0,0,0,0,1.5708,16);g.cyl(.2,.2,.21,W_,0,0,0,0,1.5708,10);g.box(.215,.05,.3,T,0,0,0)}
  return{g,bones:3,anim(R,s){R.set(0,0,0,0);R.set(1,-.96,.33,.06,-(s.roll||0)/.33);R.set(2,.96,.33,.06,-(s.roll||0)/.33)}}},
 /* the jeep: an open 4x4 on enormous tyres. The axles hang on arms and tip on their own */
 rig4(P=0xf2a126,T=0x2f9c95){const g=new Geo(),D=0x26242b,S=0xc9c6cc,W_=0xfbf4e6;g.part(0);
  g.box(1.1,.16,3.7,D,0,1.18,0);g.loft([[-2.02,1.62,.001,.001],[-2.0,1.62,.70,.30],[-1.85,1.64,.78,.34],[-.75,1.68,.84,.38],[-.68,1.68,.001,.001]].map(q=>[...q,7]),P,18);g.box(1.3,.05,1.1,T,0,2.05,-1.3,.03);
  g.box(1.72,.60,1.5,P,0,1.62,.06);g.box(1.52,.5,1.36,D,0,1.80,.06);g.box(1.74,.12,1.52,T,0,1.62,.06);g.box(1.70,.62,.9,P,0,1.62,1.2);g.box(1.42,.2,.8,D,0,1.88,1.2);
  for(const s of[-1,1]){g.box(.44,.10,1.05,D,s*.98,1.96,-1.38);g.box(.10,.24,.10,D,s*.98,1.84,-1.92);g.box(.44,.10,1.05,D,s*.98,1.96,1.42);g.rod([s*.76,1.95,-.62],[s*.68,2.86,-.40],.055,D,.055,7);g.rod([s*.68,2.86,-.40],[s*.68,2.90,.72],.055,D,.055,7);g.rod([s*.68,2.90,.72],[s*.76,1.95,1.05],.055,D,.055,7);g.rod([s*.68,2.90,.72],[s*.72,1.95,.62],.05,D,.05,6);g.cyl(.14,.14,.08,0xfff3c8,s*.50,1.66,-2.03,1.5708,0,12);g.torus(.15,.025,S,s*.50,1.66,-2.06,0,0,0,6.283,14,5);g.box(.08,.10,.05,0xe5352f,s*.74,1.72,1.68)}
  for(const z of[-.40,.72])g.rod([-.68,2.88,z],[.68,2.88,z],.055,D,.055,7);g.rod([-.72,2.0,-.62],[.72,2.0,-.62],.04,D,.04,6);for(const x of[-.48,-.16,.16,.48]){g.cyl(.12,.10,.12,D,x,3.02,-.42,1.5708,0,10);g.cyl(.10,.10,.02,0xfff3c8,x,3.02,-.49,1.5708,0,10)}
  for(let i=-3;i<=3;i++)g.box(.05,.34,.05,W_,i*.10,1.66,-2.03);g.box(1.7,.16,.2,D,0,1.24,-2.12);g.rod([-.2,1.30,-2.26],[.2,1.30,-2.26],.09,S,.09,8);g.rod([.05,1.24,-2.3],[.05,1.1,-2.34],.04,0xe5352f,.03,5);
  for(const s of[-1,1]){g.box(.44,.12,.46,0x8a4a34,s*.38,1.72,.30);g.box(.44,.62,.12,0x8a4a34,s*.38,2.02,.56,-.12)}g.cyl(.52,.52,.34,D,0,1.95,1.88,1.5708,0,16);g.cyl(.26,.26,.36,W_,0,1.95,1.89,1.5708,0,12);g.box(.34,.5,.2,0xe5352f,-.55,2.1,1.30);g.box(.5,.3,.5,0x4c86c6,.4,2.1,1.25);
  g.rod([.72,1.95,1.62],[.74,4.0,1.72],.015,D,.008,4);
  /* axles: 1 front, 2 rear; wheels 3 to 6 */
  for(const k of[1,2]){g.part(k);g.rod([-1.0,0,0],[1.0,0,0],.10,D,.10,8);g.ball(.25,D,.18,0,0,1.1,1,1,9);for(const s of[-1,1]){g.rod([s*.62,.05,.05],[s*.50,.78,.1],.05,0xffcf3a,.05,6);for(let i=0;i<5;i++)g.torus(.10,.022,0xe5352f,s*(.60-i*.022),.18+i*.12,.06,1.5708,0,0,6.283,10,4)}}
  const mud=()=>{g.cyl(.80,.80,.62,0x24212a,0,0,0,0,1.5708,20);for(let i=0;i<18;i++){const a=i*.349;for(const s of[-1,1])g.box(.32,.10,.13,0x3a3642,s*.16,Math.cos(a+s*.09)*.82,Math.sin(a+s*.09)*.82,a+s*.09)}g.cyl(.42,.42,.64,T,0,0,0,0,1.5708,14);g.cyl(.30,.30,.66,W_,0,0,0,0,1.5708,8);g.cyl(.10,.10,.70,S,0,0,0,0,1.5708,8)};for(let k=3;k<7;k++){g.part(k);mud()}
  g.part(7);g.torus(.21,.024,D,0,0,0,0,0,0,6.283,16,6);g.box(.40,.03,.02,D,0,0,0);
  g.part(8);g.box(.03,.30,.5,0xd8432b,0,-.15,.26);
  return{g,bones:9,anim(R,s){R.set(0,0,(s.bob||0),0,s.pitch||0,0,s.lean||0);const f=s.artF||0,b=s.artR||0;R.set(1,0,.80,-1.42,0,0,f);R.set(2,0,.80,1.42,0,0,b);const r=-(s.roll||0)/.8;for(const[k,x,p]of[[3,-1.12,1],[4,1.12,1],[5,-1.12,2],[6,1.12,2]])R.set(k,x,0,0,r,p===1?(s.steer||0):-(s.steer||0)*.45,0,p);R.set(7,-.38,2.06,-.42,-.45,0,(s.steer||0)*2.4,0);R.set(8,.74,3.98,1.71,0,Math.sin((s.t||0)*7)*.35,0,0)}}},
 sled(){const g=new Geo(),T=0x17a398,D=0x2a2834,Y=0xffcf3a;g.part(0);
  g.loft([[-1.22,.50,.001,.001],[-1.18,.50,.20,.08],[-.95,.56,.36,.17],[-.6,.66,.40,.26],[-.2,.68,.34,.24],[.05,.62,.22,.14],[.08,.62,.001,.001]].map(s=>[...s,2.6]),T,14,0x127a72);
  g.loft([[-.2,.62,.20,.12],[.2,.72,.19,.12],[.7,.78,.18,.11],[1.15,.80,.15,.09],[1.2,.80,.001,.001]],D,12);g.box(.30,.05,.40,T,0,.73,1.28);
  g.loft([[-.25,.32,.26,.16],[1.25,.32,.26,.17],[1.42,.34,.24,.10]].map(s=>[...s,4]),D,12);for(let i=0;i<8;i++)g.box(.54,.03,.05,0x46424f,0,.14,-.2+i*.2);
  g.quad([-.30,.90,-.62],[.30,.90,-.62],[.22,1.28,-.36],[-.22,1.28,-.36],0xbfe3ee);g.quad([-.22,1.28,-.36],[.22,1.28,-.36],[.30,.90,-.62],[-.30,.90,-.62],0xbfe3ee);
  g.box(.5,.03,.6,Y,0,.55,-1.0,.25);g.box(.10,.05,.03,0xfff6d0,-.16,.70,-1.06);g.box(.10,.05,.03,0xfff6d0,.16,.70,-1.06);
  for(const s of[-1,1]){g.box(.13,.04,.9,D,s*.32,.36,.35)}g.box(.62,.05,.95,0x46424f,0,.72,1.72);for(const s of[-1,1])g.rod([s*.26,.45,1.35],[s*.28,.72,2.1],.03,0x8a8794,.03,5);
  g.part(1);for(const s of[-1,1]){g.rod([s*.2,.45,.05],[s*.52,.14,0],.03,0x8a8794,.03,5);g.rod([s*.52,.14,0],[s*.52,.50,.05],.035,Y,.035,6);g.box(.16,.03,1.05,Y,s*.52,.06,.0);g.quad(...[[s*.52-.08,.075,-.52],[s*.52+.08,.075,-.52],[s*.52+.05,.24,-.80],[s*.52-.05,.24,-.80]],Y);g.quad(...[[s*.52-.05,.24,-.80],[s*.52+.05,.24,-.80],[s*.52+.08,.05,-.52],[s*.52-.08,.05,-.52]],Y)}
  g.part(2);g.rod([0,0,0],[0,.18,.05],.025,D,.025,6);g.rod([-.34,.20,.10],[.34,.20,.10],.018,D,.018,6);for(const s of[-1,1])g.rod([s*.22,.20,.10],[s*.36,.20,.12],.03,0x46424f,.03,6);
  return{g,bones:3,anim(R,s){R.set(0,0,0,0);R.set(1,0,0,-.85,0,(s.steer||0)*.6);R.set(2,0,.88,-.28,0,(s.steer||0))}}},
 /* helicopter: a soap bubble, a bench seat, an open lattice tail, one seat in the middle */
 heli(){const g=new Geo(),R_=0xd8322b,W_=0xfbf4e6,K=0x2a2834,S=0xd6d9de;g.part(0);
  g.box(1.9,.10,2.2,W_,0,.86,-.75);g.box(1.94,.05,2.24,R_,0,.80,-.75);g.box(.22,.34,.2,K,0,1.06,-1.6,-.15);g.box(.74,.24,.12,K,0,1.32,-1.66,-.42);for(let i=0;i<3;i++)g.cyl(.085,.085,.03,0xfbf4e6,-.23+i*.23,1.35,-1.585,1.15,0,12);
  g.box(.86,.16,.66,R_,0,1.29,-.36);g.box(.82,.86,.14,R_,0,1.74,-.01,.12);for(const s of[-1,1]){g.box(.05,.88,.15,W_,s*.25,1.74,-.02,.12);g.box(.09,.09,.5,K,s*.47,1.56,-.34);g.box(.34,.3,.5,W_,s*.72,1.06,-.3)}
  g.box(1.8,1.55,.08,K,0,1.6,.18);g.box(.92,.95,1.0,0x5a5f6a,0,1.45,.78);for(const s of[-1,1])for(let i=0;i<3;i++)g.cyl(.16,.16,.34,S,s*.58,1.25,.45+i*.32,0,1.5708,9);g.cyl(.52,.52,.22,K,0,1.55,1.36,1.5708,0,14);g.cyl(.07,.07,1.3,S,.38,1.0,1.5,1.4,0,7);
  for(const s of[-1,1]){g.rod([s*.74,2.42,.35],[s*.74,2.42,1.5],.34,R_,.34,12);g.ball(.34,R_,s*.74,2.42,.35,1,1,.8,10);g.ball(.34,W_,s*.74,2.42,1.5,1,1,.8,10)}
  for(const s of[-1,1])for(const z of[.35,1.25])g.rod([s*.42,.95,z],[s*.12,3.0,.72],.045,S,.045,5);g.cyl(.09,.12,1.7,K,0,2.75,.72,0,0,9);
  /* the lattice tail */
  const A=t=>[[-.5*(1-t)-.06,2.0+t*.42,1.1+t*5.1],[.5*(1-t)+.06,2.0+t*.42,1.1+t*5.1],[0,1.05+t*1.18,1.1+t*5.1]],n=9;for(let i=0;i<n;i++){const a=A(i/n),b=A((i+1)/n);for(let k=0;k<3;k++){g.rod(a[k],b[k],.05,W_,.05,5);const m=(k+1)%3;g.rod(a[k],a[m],.03,S,.03,4);g.rod(i%2?a[k]:a[m],i%2?b[m]:b[k],.028,S,.028,4)}}
  g.box(1.7,.05,.42,R_,0,2.18,4.5);for(const s of[-1,1])g.box(.05,.34,.44,W_,s*.85,2.2,4.5);g.torus(.85,.04,R_,0,2.3,6.15,0,1.5708,0,3.1416,12,5);g.box(.05,.9,.4,R_,0,1.95,6.0,-.2);
  for(const s of[-1,1]){g.rod([s*1.12,.10,-1.9],[s*1.12,.10,1.8],.06,K,.06,7);g.rod([s*1.12,.10,-1.9],[s*1.12,.42,-2.35],.06,K,.05,6);for(const z of[-1.1,.9]){g.rod([s*1.12,.12,z],[s*.62,.78,z],.05,K,.05,6)}}
  /* two thin hoops hold the glass */
  for(const s of[-1,1])g.torus(1.31,.02,S,s*.68,1.72,-.72,0,1.5708,0,6.283,30,4);
  g.part(1);g.cyl(.16,.16,.18,K,0,0,0,0,0,8);for(const s of[-1,1]){g.box(.34,.035,4.9,0x4a4854,0,0,s*2.55);g.box(.35,.04,.5,0xffcf3a,0,0,s*4.85);g.rod([s*.1,-.12,0],[s*1.35,-.12,0],.03,S,.03,5);g.ball(.1,K,s*1.4,-.12,0,1.4,.8,.8,6)}
  g.part(2);for(let i=0;i<2;i++)g.box(.03,1.5,.12,K,0,0,0,i*1.5708);
  return{g,bones:3,anim(R,s){R.set(0,0,0,0);R.set(1,0,3.62,.72,0,(s.t||0)*(s.spin??26));R.set(2,.18,2.3,6.2,(s.t||0)*34)}}},
 /* a self-bailing river raft: fat grey tubes, two in front, two behind, and you at the oars */
 raft(){const g=new Geo(),Y=0xf2a126,Y2=0xd98416,D=0x3a4650,W_=0xfbf4e6;g.part(0);
  for(const s of[-1,1]){let p=null;for(let i=0;i<=12;i++){const t=i/12,z=lerp(2.55,-2.55,t),k=Math.pow(Math.abs(t-.5)*2,3.2),q=[s*lerp(1.12,.62,k),.38+k*.62,z];if(p)g.rod(p,q,.33,i%4===2?W_:Y,.33,9);p=q}g.ball(.33,Y2,...p,1,1,1,9)}
  for(const[z,y]of[[2.55,1.0],[-2.55,1.0]])g.cap([-.62,y,z],[.62,y,z],.33,Y,9);for(const z of[-1.15,.15,1.35])g.cap([-1.0,.52,z],[1.0,.52,z],.22,Y2,8);g.box(1.7,.10,3.5,D,0,.24,0);
  for(const s of[-1,1]){g.torus(.10,.03,D,s*1.12,.80,.55,0,1.5708,0,6.283,8,4);for(const z of[-1.6,-.4,1.1])g.rod([s*1.36,.62,z],[s*1.36,.62,z+.8],.03,W_,.03,4)}
  g.box(.9,.34,.5,0x4c86c6,0,.72,1.85);g.box(.92,.06,.52,W_,0,.91,1.85);
  /* the crew: life jackets, helmets and wide open mouths */
  const crew=(k,x,z,coat,hat,sk)=>{g.part(k);g.loft([[-.02,.0,.17,.13],[.3,.0,.20,.14],[.46,0,.09,.08]].map(q=>q),coat,8);g.cyl(.17,.20,.50,coat,0,.28,0,0,0,9);g.box(.40,.34,.30,0xe5432b,0,.32,0);g.ball(.125,sk,0,.70,0,1,1.1,1,9);g.ball(.15,hat,0,.75,.01,1,.8,1.05,9);g.ball(.035,0x3a1f1a,0,.655,-.115,1.1,1.2,.5,6);for(const s of[-1,1]){g.ball(.016,0x1f181c,s*.045,.72,-.115,1,1,1,4);g.rod([s*.10,.06,-.05],[s*.15,.02,-.42],.075,0x2f3e5c,.065,6);g.rod([s*.15,.02,-.42],[s*.15,-.32,-.45],.06,sk,.05,5)}
   const o=x<0?-1:1;g.rod([o*.18,.48,0],[o*.40,.30,-.25],.05,sk,.045,5);g.rod([-o*.18,.48,0],[o*.10,.42,-.32],.05,sk,.045,5);g.rod([o*.06,.62,-.34],[o*.66,-.35,-.22],.026,W_,.026,5);g.box(.05,.46,.20,Y,o*.74,-.50,-.20,0,0,o*.5)};
  crew(1,-.86,-1.2,0x3f9c95,0xf2b134,0xe0a882);crew(2,.86,-1.2,0x9c4f7a,0xe5574a,0x8a5a3f);crew(3,-.86,1.3,0xf2b134,0x3f9c95,0xc78a63);crew(4,.86,1.3,0x4c86c6,0xfbf4e6,0xe8b797);
  for(const k of[5,6]){const s=k===5?-1:1;g.part(k);g.rod([s*-.75,.10,0],[s*2.3,-.42,0],.035,0xb98a5a,.03,6);g.box(.5,.03,.20,Y,s*2.45,-.44,0,0,0,s*-.17)}
  return{g,bones:7,anim(R,s){const t=s.t||0,b=s.bob||0;R.set(0,0,0,0,0,0,0);const hop=s.air?.22:0;for(const[k,x,z,p]of[[1,-.86,-1.2,0],[2,.86,-1.2,.3],[3,-.86,1.3,1.1],[4,.86,1.3,1.5]]){const w=(s.row||0)*5+p;R.set(k,x,.72+hop+Math.abs(Math.sin(t*3+p*2))*.03*b,z,Math.sin(w)*.28*(s.pull||0)-(s.air?.35:0),0,(x<0?1:-1)*.06)}
   for(const k of[5,6]){const q=k===5?-1:1,w=(s.row||0)*3;R.set(k,q*1.12,.86,.55,0,q*Math.cos(w)*.45*(.25+(s.pull||0)),q*(-.06+Math.sin(w)*.16*(s.pull||0)))}}}},
 /* the RC jet boat: a little red and white river runner */
 jet(){const g=new Geo(),R_=0xd8322b,W_=0xfbf4e6,D=0x2a2834,S=0xc9c6c4;g.part(0);
  g.loft([[-1.30,.36,.001,.001],[-1.15,.33,.16,.13],[-.7,.27,.40,.20],[0,.25,.50,.22],[.85,.25,.50,.22],[1.0,.25,.46,.20],[1.02,.25,.001,.001]].map(q=>[...q,3]),W_,14,R_);
  g.loft([[-1.08,.44,.001,.001],[-.8,.46,.26,.07],[-.3,.50,.36,.10],[.0,.50,.36,.08],[.05,.5,.001,.001]].map(q=>[...q,3]),R_,12);g.quad([-.30,.56,-.18],[.30,.56,-.18],[.24,.82,.05],[-.24,.82,.05],0x9fd0de);g.quad([-.24,.82,.05],[.24,.82,.05],[.30,.56,-.18],[-.30,.56,-.18],0x9fd0de);
  g.box(.70,.16,.72,D,0,.50,.50);for(const s of[-1,1]){g.cyl(.07,.07,.34,S,s*.2,.66,.55,1.2,0,8);g.box(.05,.10,1.5,R_,s*.49,.34,.2)}g.cyl(.13,.10,.22,S,0,.22,1.08,1.5708,0,10);g.box(.86,.04,.22,R_,0,.98,.72,-.16);for(const s of[-1,1])g.rod([s*.36,.5,.68],[s*.38,.97,.72],.022,D,.022,5);g.rod([.3,.5,.3],[.36,1.35,.42],.010,D,.005,4);g.ball(.035,0xffcf3a,.36,1.35,.42,1,1,1,6);
  g.part(1);g.cyl(.10,.13,.6,0xf6fbf8,0,0,.32,1.5708,0,7);
  return{g,bones:2,anim(R,s){R.set(0,0,-.05,0);const k=s.thr||0;R.bones[1].makeScale(.6+k*.5,.6+k*.5,.05+k*1.3).setPosition(0,.20,1.1)}}},
 /* skis. The poles go in your hands */
 ski(){const g=new Geo(),C=0xe5432b,W_=0xfbf4e6,D=0x2a2834;for(const k of[0,1]){g.part(k);g.box(.115,.026,1.62,k?C:C,0,.02,-.02);g.box(.07,.028,.5,W_,0,.022,.1);g.loft([[-1.12,.20,.03,.008],[-1.0,.10,.052,.012],[-.84,.03,.057,.013],[-.80,.02,.057,.013]].map(q=>[...q,4]),C,8);g.box(.13,.10,.34,D,0,.09,.02);g.box(.12,.22,.24,0x3f9c95,0,.20,.04,.12)}
  for(const k of[2,3]){g.part(k);g.rod([0,.06,0],[0,-1.02,0],.012,0xd6d9de,.009,5);g.torus(.05,.010,D,0,-.94,0,1.5708,0,0,6.283,8,4);g.rod([0,.10,0],[0,-.06,0],.022,D,.022,6)}
  return{g,bones:4,anim(R,s){const w=s.wide||.17,e=s.edge||0,tw=s.pizza||0;for(const k of[0,1]){const q=k?1:-1;R.set(k,q*w+(s.off||0),(s.lift&&k===s.liftK?s.lift:0),q*(s.stag||0),s.tip||0,q*tw+(s.spread||0)*q,-e)}const h=s.hands;if(h)for(const k of[0,1]){const q=k?h[1]:h[0];R.set(2+k,q.x,q.y,q.z,s.plant??.7,0,k?.12:-.12)}}}},
 /* the moon buggy: mesh wheels, a gold blanket, and an umbrella for calling Houston */
 rover(){const g=new Geo(),G=0xe2b04a,S=0xd6d9de,D=0x34323b,W_=0xfbf4e6;g.part(0);g.box(1.5,.14,2.9,S,0,.86,0);g.box(1.3,.08,2.6,G,0,.96,0);for(const s of[-1,1]){g.rod([s*.72,.86,-1.45],[s*.72,.86,1.45],.06,D,.06,6);g.box(.62,.10,.62,0xe07a3a,s*.40,1.20,.25);g.box(.62,.66,.09,0xe07a3a,s*.40,1.52,.56,-.14);for(const z of[-.05,.5])g.rod([s*.40+.22,.95,z],[s*.40+.22,1.2,z],.025,S,.025,5);for(const z of[-1.18,1.18]){g.rod([s*.55,.86,z],[s*.98,.60,z],.05,S,.05,6);g.box(.36,.05,.95,G,s*1.05,1.14,z)}}
  g.box(1.1,.42,.7,G,0,1.20,1.12);g.box(.5,.30,.4,W_,.3,1.56,1.12);g.box(.34,.42,.3,D,0,1.24,-.62,.3);g.rod([0,1.35,-.5],[0,1.62,-.3],.03,D,.03,5);
  g.rod([-.45,.95,-1.3],[-.45,2.6,-1.3],.03,S,.03,5);g.rod([.5,.95,-1.3],[.5,1.8,-1.3],.03,S,.03,5);g.box(.26,.20,.32,W_,.5,1.86,-1.32);g.cyl(.06,.06,.1,D,.5,1.86,-1.52,1.5708,0,8);
  g.part(5);for(let k=0;k<10;k++){const a=k*.6283,b=(k+1)*.6283,P=(t,q,y)=>[Math.cos(t)*q,y,Math.sin(t)*q];g.quad(P(a,.62,.26),P(b,.62,.26),P(b,.02,0),P(a,.02,0),k%2?G:0xf0cf80);g.quad(P(a,.02,0),P(b,.02,0),P(b,.62,.26),P(a,.62,.26),k%2?G:0xf0cf80)}g.rod([0,0,0],[0,.42,0],.018,S,.018,4);
  const w=()=>{g.torus(.38,.10,0x8a8794,0,0,0,0,1.5708,0,6.283,18,6);for(let i=0;i<12;i++){const a=i*.5236;g.box(.24,.04,.12,0x55525e,0,Math.cos(a)*.47,Math.sin(a)*.47,a)}g.cyl(.28,.28,.16,S,0,0,0,0,1.5708,12);g.cyl(.10,.10,.22,G,0,0,0,0,1.5708,8)};for(let k=1;k<5;k++){g.part(k);w()}
  return{g,bones:6,anim(R,s){R.set(0,0,s.bob||0,0,s.pitch||0,0,s.lean||0);const r=-(s.roll||0)/.5;for(const[k,x,z]of[[1,-1.08,-1.18],[2,1.08,-1.18],[3,-1.08,1.18],[4,1.08,1.18]])R.set(k,x,.50,z,r,(z<0?1:-1)*(s.steer||0)*.7);R.set(5,-.45,2.62,-1.3,-.5,Math.sin((s.t||0)*.4)*.4)}}},
 /* a hot air balloon. 1 flame. The basket sits at the origin */
 balloon(P=[0xd8432b,0xf2a126,0xfbf0d9,0x2f9c95,0xfbf0d9,0xf2a126]){const g=new Geo(),B=0xb07a45,B2=0x8a5a34,D=0x2a2834;g.part(0);const n=24,H=[[4.2,.75],[5.4,1.9],[7.2,3.5],[9.4,4.7],[11.8,5.25],[14.2,4.95],[16.2,3.95],[17.7,2.4],[18.4,.9],[18.55,.02]];
  for(let i=0;i<H.length-1;i++)for(let k=0;k<n;k++){const a=k/n*6.2832,b=(k+1)/n*6.2832,m=(a+b)/2,q=(t,j)=>{const bulge=1;return[Math.cos(t)*H[j][1]*bulge,H[j][0],Math.sin(t)*H[j][1]*bulge]},sl=(H[i][1]-H[i+1][1])/(H[i+1][0]-H[i][0]),N=[Math.cos(m),clamp(sl,-1.2,6),Math.sin(m)],c=i===4||i===3?P[(((k+i*2)>>1)+3)%P.length]:P[(k>>1)%P.length];g.quad(q(b,i),q(a,i),q(a,i+1),q(b,i+1),c,N);if(i<2)g.quad(q(b,i+1),q(a,i+1),q(a,i),q(b,i),0x8a4a34,[-N[0],0,-N[2]])}
  for(let k=0;k<8;k++){const a=k*.7854+.39,c=Math.cos(a),s=Math.sin(a);g.rod([Math.sign(c)*.68,1.15,Math.sign(s)*.68],[c*.75,4.25,s*.75],.018,D,.018,3)}
  g.box(1.5,.12,1.5,B2,0,.10,0);for(const s of[-1,1]){g.box(1.5,.95,.12,B,0,.58,s*.70);g.box(.12,.95,1.5,B,s*.70,.58,0);g.box(1.62,.13,.2,0x6b3a2a,0,1.10,s*.70);g.box(.2,.13,1.62,0x6b3a2a,s*.70,1.10,0);for(let k=0;k<3;k++){g.box(1.52,.035,.13,B2,0,.30+k*.26,s*.705);g.box(.13,.035,1.52,B2,s*.705,.30+k*.26,0)}for(const q of[-1,1])g.rod([s*.68,1.1,q*.68],[s*.5,2.75,q*.5],.035,D,.035,5)}
  g.box(1.1,.06,1.1,D,0,2.76,0);for(const s of[-1,1])g.cyl(.16,.12,.4,0xd6d9de,s*.22,2.95,0,0,0,10);for(const[x,z]of[[-.86,.3],[.86,-.3]]){g.cyl(.10,.14,.28,0xc9a878,x,.62,z,0,0,7)}
  g.part(1);for(const s of[-1,1]){g.cyl(0,.20,1.9,0xf0742c,s*.22,.95,0,0,0,7);g.cyl(0,.11,1.3,0xffe07a,s*.22,.65,.06,0,0,6)}
  return{g,bones:2,anim(R,s){R.set(0,0,0,0,s.pitch||0,0,s.lean||0);const f=s.fire||0;R.bones[1].makeScale(f?1:.001,f*(.8+.25*Math.sin((s.t||0)*31)),f?1:.001).setPosition(0,3.15,0)}}},
 moto(){const g=new Geo(),C=0xd8432b,W_=0xfbf4e6,K=0x26242b,S=0xc9c6c4,zr=.68,zf=-.74,wr=.40;g.part(0);
  g.box(.26,.44,.44,0x34323b,0,.66,-.05,.12);g.box(.27,.08,.45,0x35e0c8,0,.74,-.05,.12);g.cyl(.15,.15,.24,S,0,.44,.14,0,1.5708,12);
  g.rod([0,1.02,-.46],[0,.40,-.20],.038,S,.034,7);g.rod([0,.98,-.42],[0,.94,.40],.030,S,.026,7);g.rod([0,.36,.16],[0,.92,.24],.034,S,.03,7);
  g.loft([[-.40,1.02,.001,.001],[-.34,1.02,.10,.09],[-.10,1.05,.15,.12],[.08,1.02,.11,.08],[.12,1.02,.001,.001]],C,12);g.loft([[.02,1.06,.09,.04],[.40,1.09,.10,.045],[.78,1.14,.08,.035],[.80,1.14,.001,.001]],K,10);
  for(const s of[-1,1]){g.quad(...(s>0?[[.14,.74,-.42],[.17,1.08,-.38],[.15,1.02,-.02],[.13,.66,-.10]]:[[-.13,.66,-.10],[-.15,1.02,-.02],[-.17,1.08,-.38],[-.14,.74,-.42]]),C);g.quad(...(s>0?[[.10,.80,.30],[.11,1.06,.32],[.09,1.12,.80],[.08,.98,.78]]:[[-.08,.98,.78],[-.09,1.12,.80],[-.11,1.06,.32],[-.10,.80,.30]]),W_);g.rod([s*.06,.46,.18],[s*.10,wr,zr],.034,S,.028,6)}
  g.box(.16,.02,.46,C,0,1.10,.92,-.24);
  g.part(3);for(const s of[-1,1]){g.rod([s*.10,.10,.05],[s*.10,-.26,-.10],.036,0xf2b134,.034,7);g.rod([s*.10,-.26,-.10],[s*.10,wr-1.02,zf+.46],.026,K,.026,7)}g.box(.24,.04,.09,S,0,.10,.05);g.box(.15,.02,.62,C,0,-.06,-.30,-.12);g.loft([[-.10,.02,.09,.10],[-.06,.04,.10,.12],[-.02,.04,.001,.001]],W_,8);
  g.rod([-.40,.22,.12],[.40,.22,.12],.018,S,.018,6);for(const s of[-1,1])g.rod([s*.28,.22,.12],[s*.41,.22,.13],.026,K,.026,7);
  const w=pad=>{g.torus(wr-.06,.075,0x201e25,0,0,0,0,1.5708,0,6.283,20,6);g.torus(wr-.14,.016,S,0,0,0,0,1.5708,0,6.283,18,4);for(let i=0;i<8;i++){const a=i*.7854;g.rod([0,0,0],[0,Math.cos(a)*(wr-.12),Math.sin(a)*(wr-.12)],.008,S,.008,3)}g.cyl(.06,.06,.14,K,0,0,0,0,1.5708,8);for(let i=0;i<(pad?10:16);i++){const a=i/(pad?10:16)*6.283;g.box(pad?.17:.13,.05,pad?.03:.05,0x14131a,0,Math.cos(a)*wr,Math.sin(a)*wr,a)}};g.part(1);w(0);g.part(2);w(1);
  return{g,bones:4,anim(R,s){R.set(0,0,0,0);R.set(3,0,1.02,-.46,0,s.steer||0,0);R.set(1,0,wr-1.02,zf+.46,-s.roll/wr,0,0,3);R.set(2,0,wr,zr,-s.roll/wr)}}},
 /* a full-suspension e-mountain bike: slack fork, coil shock, fat battery tube, knobby tyres */
 ebike(){const g=new Geo(),R_=0xd8432b,R2=0xb32f1d,K=0x1d1c22,K2=0x383640,S=0xc9c6c4,Au=0xd39b3f,Sp=0xf2b42a;
  const wr=.40,zr=.64,zf=-.66,bb=[0,.33,.06],HB=[0,.79,-.47],HT=[0,.96,-.415];
  g.part(0);
  /* head tube, then the fat downtube that hides the battery */
  g.rod(HB,HT,.052,R_,.048,10);
  g.loft([[-.455,.79,.040,.050],[-.38,.70,.066,.082],[-.14,.50,.072,.092],[.0,.375,.068,.080],[.07,.34,.050,.058]].map(q=>[...q,3.4]),R_,12,R2);
  for(const s of[-1,1])g.rod([s*.070,.69,-.355],[s*.074,.47,-.105],.030,K,.030,4);        /* battery cover */
  g.rod([0,.91,-.425],[0,.70,.20],.036,R_,.028,8);                                         /* sloping top tube */
  g.rod([0,.34,.09],[0,.74,.23],.038,R_,.034,9);g.rod([0,.74,.23],[0,.88,.28],.024,K,.024,8);g.rod([0,.88,.28],[0,.985,.32],.017,S,.017,8);  /* seat tube and dropper */
  g.loft([[.19,.99,.004,.004],[.215,.995,.022,.020],[.30,1.0,.036,.024],[.38,1.01,.075,.030],[.45,1.02,.070,.026],[.47,1.03,.004,.004]],K,10);
  /* back end: chainstays, seatstays, rocker link */
  for(const s of[-1,1]){g.rod([s*.060,.36,.14],[s*.085,wr,zr],.028,R_,.019,7);g.rod([s*.046,.65,.29],[s*.085,wr,zr],.019,R_,.015,6);
   g.rod([s*.046,.68,.19],[s*.046,.65,.29],.022,K,.022,6);g.rod([s*.046,.68,.19],[s*.046,.60,.20],.018,K,.018,6);g.cyl(.020,.020,.016,S,s*.068,.68,.20,0,1.5708,10)}
  /* the shock: yellow coil from the link down to the downtube */
  {const A=[0,.655,.20],B=[0,.55,-.10];g.rod(A,B,.020,S,.020,8);g.rod([0,.655,.20],[0,.615,.085],.034,K2,.034,9);const d=new THREE.Vector3(B[0]-A[0],B[1]-A[1],B[2]-A[2]).normalize();
   for(let i=0;i<6;i++){const t=.34+i*.095;g.torus(.038,.011,Sp,0,A[1]+(B[1]-A[1])*t,A[2]+(B[2]-A[2])*t,Math.atan2(-d.y,d.z),0,0,6.2832,14,5)}g.rod([0,.55,-.10],[0,.47,-.07],.018,R_,.022,6)}
  /* mid-drive motor, chainring, chain and cassette */
  g.loft([[-.075,.35,.010,.030],[-.05,.34,.072,.078],[.05,.325,.080,.090],[.14,.335,.064,.066],[.17,.34,.010,.020]].map(q=>[...q,3.2]),K,12);
  g.cyl(.066,.066,.176,S,bb[0],bb[1],bb[2],0,1.5708,14);g.torus(.092,.011,K2,.098,bb[1],bb[2],0,1.5708,0,6.2832,22,5);
  g.rod([.098,.422,.06],[.098,wr+.062,zr],.007,K2,.007,4);g.rod([.098,.238,.06],[.098,wr-.12,zr-.02],.007,K2,.007,4);
  for(let i=0;i<4;i++)g.cyl(.076-i*.012,.076-i*.012,.012,i%2?K2:S,.072+i*.013,wr,zr,0,1.5708,16);
  g.rod([.09,wr,zr],[.105,wr-.10,zr+.02],.016,K,.016,5);g.cyl(.028,.028,.016,K2,.103,wr-.125,zr,0,1.5708,10);
  g.part(3);                                                                               /* steering: pivots at the top of the head tube */
  {const P=HT,L_=p=>[p[0]-P[0],p[1]-P[1],p[2]-P[2]];
   g.box(.19,.055,.075,K,...L_([0,.765,-.480]),-.32);
   for(const s of[-1,1]){const top=L_([s*.078,.99,-.405]),mid=L_([s*.078,.60,-.540]),end=L_([s*.078,wr,-.66]);
    g.rod(L_([s*.078,.775,-.478]),mid,.022,Au,.022,9);g.rod(mid,end,.034,K,.030,9);g.cyl(.028,.028,.035,S,end[0],end[1],end[2],0,1.5708,8)}
   for(const s of[-1,1])g.rod(L_([s*.078,.765,-.480]),L_([0,.765,-.480]),.024,K,.024,7);
   g.rod(L_([0,.96,-.415]),L_([0,1.06,-.385]),.026,K,.026,8);                             /* steerer */
   g.rod(L_([0,1.06,-.385]),L_([0,1.11,-.43]),.032,K,.030,8);                             /* short stem */
   for(const s of[-1,1]){g.rod(L_([0,1.11,-.43]),L_([s*.10,1.125,-.42]),.019,K,.019,8);g.rod(L_([s*.10,1.125,-.42]),L_([s*.21,1.21,-.32]),.018,K,.016,8);
    g.rod(L_([s*.21,1.21,-.32]),L_([s*.28,1.22,-.28]),.017,K,.017,8);g.rod(L_([s*.28,1.22,-.28]),L_([s*.37,1.22,-.27]),.026,K2,.026,9);
    g.rod(L_([s*.23,1.215,-.33]),L_([s*.30,1.19,-.37]),.008,S,.008,5)}
   g.box(.075,.018,.055,K2,...L_([0,1.145,-.43]),-.3);g.box(.052,.004,.036,0x7fd3c4,...L_([0,1.156,-.433]),-.3)}
  g.part(1);mtbWheel(g,wr,.085);g.cyl(.092,.092,.006,S,-.052,0,0,0,1.5708,18);
  g.part(2);mtbWheel(g,wr,.070);g.cyl(.085,.085,.006,S,-.052,0,0,0,1.5708,18);
  g.part(4);for(const s of[-1,1]){g.rod([s*.095,0,0],[s*.115,s*.17,0],.017,K,.014,6);g.box(.085,.024,.095,K2,s*.160,s*.17,0)}
  return{g,bones:5,anim(R,s){R.set(0,0,0,0);R.set(1,0,wr-HT[1],zf-HT[2],-s.roll/wr,0,0);R.set(2,0,wr,zr,-s.roll/wr,0,0);R.set(3,0,HT[1],HT[2],0,s.steer||0,s.whip||0);R.bones[1].premultiply(R.bones[3]);R.set(4,0,.33,.06,-s.crank)}}},
 /* RC buggy: long-travel arms, fat pins, a wing */
 rc(){const g=new Geo(),R_=0xe5352f,D=0x2a2834,Y=0xffcf3a;g.part(0);g.box(.34,.05,1.05,D,0,.26,0);g.loft([[-.62,.32,.05,.03],[-.5,.33,.12,.05],[-.15,.42,.16,.12],[.1,.46,.16,.14],[.4,.38,.13,.09],[.55,.36,.05,.04]].map(s=>[...s,2.8]),R_,10);g.box(.2,.09,.22,0x2b3550,0,.52,-.04);g.box(.06,.012,.9,Y,0,.505,0,.05);g.box(.62,.03,.20,Y,0,.70,.60,-.2);for(const s of[-1,1]){g.box(.02,.16,.24,D,s*.31,.68,.60);g.rod([s*.12,.42,.5],[s*.15,.68,.58],.014,D,.014,4)}g.rod([.1,.5,.3],[.16,1.1,.42],.008,D,.004,4);g.ball(.03,Y,.16,1.1,.42,1,1,1,6);
  for(const z of[-.42,.44])for(const s of[-1,1]){g.rod([s*.12,.26,z],[s*.40,.21,z],.025,D,.02,5);g.rod([s*.14,.44,z],[s*.32,.23,z],.03,Y,.022,6)}
  const w=()=>{g.cyl(.21,.21,.19,0x221f28,0,0,0,0,1.5708,12);for(let i=0;i<12;i++){const a=i*.5236;g.box(.18,.035,.05,0x3a3642,0,Math.cos(a)*.215,Math.sin(a)*.215,a)}g.cyl(.11,.11,.20,Y,0,0,0,0,1.5708,8)};for(let k=1;k<5;k++){g.part(k);w()}
  return{g,bones:5,anim(R,s){R.set(0,0,(s.sus||0),0,s.pitch||0,0,s.lean||0);const r=-s.roll/.21;R.set(1,-.47,.21,-.42,r,s.steer||0);R.set(2,.47,.21,-.42,r,s.steer||0);R.set(3,-.47,.21,.44,r);R.set(4,.47,.21,.44,r)}}},
 jetski(){const g=new Geo(),A=0xe5352f,W_=0xfbf4e6,K=0x26242b,Y=0xffcf3a;g.part(0);
  g.loft([[-1.55,.42,.001,.001],[-1.48,.40,.12,.10],[-1.1,.30,.36,.24],[-.5,.22,.52,.30],[.4,.20,.56,.28],[1.15,.22,.52,.26],[1.2,.22,.001,.001]].map(s=>[...s,2.6]),W_,14,0x2c6fb0);g.box(1.10,.05,2.0,A,0,.34,.15);
  g.loft([[-1.35,.52,.001,.001],[-1.25,.54,.14,.10],[-.85,.66,.30,.20],[-.45,.80,.26,.16],[-.25,.86,.12,.08],[-.2,.86,.001,.001]].map(s=>[...s,2.6]),A,12);g.loft([[-.25,.62,.16,.16],[.1,.68,.17,.14],[.6,.74,.18,.14],[1.0,.78,.17,.10],[1.05,.78,.001,.001]],K,12);
  g.quad([-.20,.92,-.62],[.20,.92,-.62],[.14,1.16,-.46],[-.14,1.16,-.46],0xbfe3ee);g.quad([-.14,1.16,-.46],[.14,1.16,-.46],[.20,.92,-.62],[-.20,.92,-.62],0x5f86a0);for(const s of[-1,1]){g.box(.14,.03,1.3,K,s*.38,.38,.35);g.box(.02,.10,1.2,Y,s*.545,.30,-.05)}
  g.part(1);g.rod([0,0,0],[0,.16,.05],.03,K,.03,6);g.rod([-.34,.17,.09],[.34,.17,.09],.018,K,.018,6);for(const s of[-1,1])g.rod([s*.22,.17,.09],[s*.36,.17,.10],.028,Y,.028,6);return{g,bones:2,anim(R,s){R.set(0,0,0,0);R.set(1,0,.92,-.34,0,(s.steer||0)*1.3)}}},
 foil(){const g=new Geo();g.part(0);const Bd=0xfbf4e6,St=0xe5574a;g.loft([[-.95,.10,.001,.001],[-.9,.09,.14,.03],[-.55,.055,.31,.055],[0,.05,.34,.06],[.5,.05,.31,.055],[.82,.055,.20,.04],[.86,.055,.001,.001]].map(s=>[...s,3]),Bd,14,0xd7cfc4);g.box(.5,.006,.9,0x3a4a5f,0,.112,.05);g.box(.08,.006,1.4,St,0,.114,-.05);
  g.loft([[-.1,0,.02,.02],[-.1,0,.02,.02]],St,4);g.box(.035,1.0,.13,0x2a2834,0,-.46,.18);g.rod([0,-.96,-.22],[0,-.96,.62],.035,0x2a2834,.022,7);
  for(let s of[-1,1])for(let i=0;i<4;i++){const f=t=>[s*t*.62,-.95-.10*t*t,-.14+.16*t*t,.16*(1-t*.62)],a=f(i/4),b=f((i+1)/4),q=[[a[0],a[1]+.012,a[2]-a[3]/2],[b[0],b[1]+.012,b[2]-b[3]/2],[b[0],b[1],b[2]+b[3]/2],[a[0],a[1],a[2]+a[3]/2]];g.quad(...(s>0?q:[...q].reverse()),St);g.quad(...(s>0?[...q].reverse():q),0xb8432f)}g.box(.44,.014,.08,0x2a2834,0,-.95,.58);return{g,bones:1,anim(R){R.set(0,0,0,0)}}},
};
/* the helicopter's glass: almost nothing, except where it curves away from you */
export function bubble(U){const m=new THREE.Mesh(new THREE.SphereGeometry(1.48,36,26),new THREE.ShaderMaterial({uniforms:U,transparent:true,depthWrite:false,vertexShader:'varying vec3 vN,vW;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vN=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*w;}',fragmentShader:'uniform vec3 uEye,uSun,uSky1,uSky2;varying vec3 vN,vW;void main(){vec3 n=normalize(vN),v=normalize(uEye-vW);float d=dot(n,v);float f=pow(1.-max(d,0.),2.6);vec3 r=reflect(-v,n);float w=smoothstep(.60,.64,r.y)*(1.-smoothstep(.80,.84,r.y))*step(r.x,-.05);float s=smoothstep(.975,.985,dot(r,uSun));gl_FragColor=vec4(mix(mix(uSky1,uSky2,.5),vec3(1.),max(w*.6,s)),clamp(.07+f*.62+w*.22+s*.8,0.,.92));}'}));m.position.set(0,1.72,-.72);m.scale.set(1,.99,1.02);m.renderOrder=6;return m}
/* the big soft wings */
/* the parachute. The origin is where it clips to your harness, so however it swings the lines stay on you */
export const LINES=5.6;
export function wingGeo(){const g=new Geo();g.part(0);const n=10,span=3.9,f=t=>{const s=(t-.5)*2;return{x:s*span/2,y:-.42*s*s,z:.75*s*s-.5,ch:1.35*(1-Math.pow(Math.abs(s),2.2)*.85)}};for(let i=0;i<n;i++){const a=f(i/n),b=f((i+1)/n),C=[0x3f9c95,0xfbeee0,0xf2b134,0xe5574a,0xe5574a][Math.min(i,n-1-i)],q=[[a.x,a.y,a.z],[b.x,b.y,b.z],[b.x*.93,b.y-.04,b.z+b.ch],[a.x*.93,a.y-.04,a.z+a.ch]],m=[q[0].map((v,k)=>(v+q[3][k])/2),q[1].map((v,k)=>(v+q[2][k])/2)];m[0][1]+=.14*a.ch;m[1][1]+=.14*b.ch;g.quad(q[0],m[0],m[1],q[1],C);g.quad(m[0],q[3],q[2],m[1],C);g.quad(q[1],m[1],m[0],q[0],C);g.quad(m[1],q[2],q[3],m[0],C);g.rod(q[0],q[1],.10,0x2b3550,.10,7)}g.rod([0,0,-.5],[0,-.10,.95],.07,0x2b3550,.05,7);g.rod([0,-.16,-.12],[0,-.20,.55],.02,0x1f1d25,.02,5);return g}
export function canopyGeo(){const g=new Geo();g.part(0);const n=18,H=LINES,f=t=>{const a=(t-.5)*1.72;return{x:Math.sin(a)*4.9,y:H+Math.cos(a)*4.9-4.9,a,ch:2.15*(1-Math.pow(Math.abs(t-.5)*2,3)*.5)}},cs=[0xe5574a,0xf2b134,0xfbeee0,0x1f8f8a,0x355f8c];
 for(let i=0;i<n;i++){const a=f(i/n),b=f((i+1)/n),C=cs[(i>>1)%5],m=f((i+.5)/n);/* cells puff up between the ribs */const P=(q,u,k)=>[q.x+Math.sin(q.a)*k,q.y+Math.cos(q.a)*k,u*q.ch];
  const T=[[-.5,.02],[-.42,.30],[-.12,.40],[.22,.26],[.5,.03]];for(let k=0;k<4;k++){const[u0,h0]=T[k],[u1,h1]=T[k+1],A0=P(a,u0,h0),A1=P(a,u1,h1),B0=P(b,u0,h0),B1=P(b,u1,h1),M0=P(m,u0,h0+(k?.09:0)),M1=P(m,u1,h1+(k<3?.09:0));g.quad(A0,A1,M1,M0,C);g.quad(M0,M1,B1,B0,C)}
  g.quad(P(b,-.5,.02),P(b,.5,.03),P(a,.5,.03),P(a,-.5,.02),0xd9d2c6);g.quad(P(a,-.5,.02),P(a,-.42,.30),P(b,-.42,.30),P(b,-.5,.02),0x3a3444)}
 for(const s of[-1,1]){const R_=[s*.30,.42,0];for(let i=0;i<4;i++){const q=f(.5+s*(.07+i*.135)),u=[s*.30,.42,-.05],w=[s*.30,.42,.09],e=(z)=>[q.x,q.y+.02,z*q.ch];g.rod(e(-.34),u,.013,0x4a4456,.013,3);g.rod(e(.05),u,.013,0x4a4456,.013,3);g.rod(e(.42),w,.013,0x4a4456,.013,3)}
  /* wide straps from the shoulders up to the lines */g.rod([s*.20,-.06,0],[s*.30,.42,0],.032,0xf2b134,.026,5);g.ball(.05,0x2a2834,s*.30,.42,0,1,1,1,6)}return g}
/* ================= animals ================= */
const AN={};
/* four legs: o.l body length, o.h leg length, o.w girth */
function quad(o){const g=new Geo(),l=o.l,w=o.w,h=o.h,c=o.c,b=o.b||c;g.part(0);g.loft([[-l*.56,0,.001,.001],[-l*.52,w*.10,w*.55,w*.62],[-l*.30,w*.08,w*.92,w*1.05],[0,0,w*.95,w*1.02],[l*.30,w*.10,w*.90,w*.95],[l*.48,w*.12,w*.62,w*.70],[l*.56,w*.12,.001,.001]],c,12,b);
 if(o.hump)g.ball(w*.8,c,0,w*.62,-l*.28,.85,.8,1.2,10);if(o.rump)g.ball(w*.55,o.rump,0,w*.30,l*.46,1,1,.6,8);if(o.curl){const r=rng(3);for(let i=0;i<30;i++){const a=r()*6.28,z=(r()-.5)*l*.98;g.ball(w*.52,r()<.5?c:o.curl,Math.cos(a)*w*.60,Math.sin(a)*w*.62+w*.08,z,1,.9,1.1,7)}}
 if(o.mud){for(let i=0;i<g.p.length;i+=3)if(g.p[i+1]<w*(-.1+.5*noise(g.p[i]*9+5,g.p[i+2]*9+5))){const m=rgb(0x7a5238);g.c[i]=m.r;g.c[i+1]=m.g;g.c[i+2]=m.b}}
 g.part(1);const nk=o.neck||[.0,.3],hd=o.head||.5*w,H=[0,nk[1],-nk[0]],cc=o.neckc||c;g.rod([0,-w*.25,w*.45],H,w*.62,cc,hd*.72,9);g.ball(hd,cc,...H,.86,.92,1.0,9);const mz=o.muz||[1.5,.5];g.rod([H[0],H[1]-hd*.08,H[2]-hd*.4],[H[0],H[1]-hd*.32,H[2]-hd*mz[0]],hd*.62,cc,hd*mz[1],8);g.ball(hd*mz[1]*1.02,o.nosec||cc,H[0],H[1]-hd*.32,H[2]-hd*mz[0],1,.9,.8,7);g.ball(hd*.16,0x231c20,H[0],H[1]-hd*.2,H[2]-hd*(mz[0]+mz[1]*.72),1.3,.9,.7,6);
 for(const s of[-1,1]){g.ball(hd*.10,0x1f181c,H[0]+s*hd*.62,H[1]+hd*.18,H[2]-hd*.55,1,1,1,6);if(o.ear==='flop'){g.ball(hd*.42,o.earc||cc,H[0]+s*hd*.92,H[1]-hd*.05,H[2]+hd*.05,.35,1.35,.85,7)}else if(o.ear==='round')g.ball(hd*.32,o.earc||cc,H[0]+s*hd*.62,H[1]+hd*.82,H[2]+hd*.2,1,1,.5,7);else g.cyl(0,hd*.30,hd*(o.earl||.9),o.earc||cc,H[0]+s*hd*.62,H[1]+hd*1.05,H[2]+hd*.25,.1,s*-.4,5)}
 if(o.curl){const r=rng(8);for(let i=0;i<12;i++)g.ball(hd*.36,r()<.5?c:o.curl,H[0]+(r()-.5)*hd*1.4,H[1]+hd*(.45+r()*.4),H[2]+(r()-.6)*hd*1.1,1,1,1,6);g.ball(hd*.42,o.curl,H[0],H[1]-hd*.6,H[2]-hd*1.1,1,1,1,7)}
 if(o.collar)g.torus(hd*.78,hd*.12,o.collar,0,H[1]*.45,H[2]*.45+w*.1,.9,0,0,6.283,12,5);
 if(o.ant){const t=0xd8c19a;for(const s of[-1,1]){const p=k=>[s*(hd*.4+k*o.ant*.30),H[1]+hd*.8+k*o.ant*.62,H[2]+k*k*o.ant*.42];for(let i=0;i<4;i++){g.rod(p(i/4*1.6),p((i+1)/4*1.6),.035*o.ant+.012,t,.028*o.ant+.008,5);const q=p((i+.6)/4*1.6);g.rod(q,[q[0]+s*o.ant*.06,q[1]+o.ant*.26,q[2]-o.ant*.32],.02*o.ant+.008,t,.008,4)}}}
 if(o.horn)for(const s of[-1,1])g.rod([s*hd*.35,H[1]+hd*.8,H[2]+hd*.1],[s*hd*.45,H[1]+hd*1.9,H[2]+hd*.8],hd*.13,0x3a3236,hd*.03,5);
 const L_=o.legc||c;for(let k=0;k<4;k++){g.part(2+k);g.rod([0,w*.15,0],[0,-h*.52,(k>1?.10:-.02)*h],w*.36,k>1||!o.legc?c:L_,w*.19,7);g.rod([0,-h*.5,(k>1?.10:-.02)*h],[0,-h+.02,0],w*.19,o.mud?0x7a5238:L_,w*.14,7);g.ball(w*.19,o.hoof||(o.mud?0x7a5238:L_),0,-h+w*.10,-w*.06,1,.6,1.3,6)}
 g.part(6);if(o.tail)g.rod([0,0,0],[0,o.tail*.35,o.tail],w*.15,c,w*.07,6);if(o.curl)g.ball(w*.30,o.curl,0,(o.tail||.3)*.4,(o.tail||.3),1,1,1,7);
 return{g,bones:7,h,o,pose(R,s){const p=s.ph,a=s.go,gal=s.go>1.3;const bob=Math.abs(Math.sin(p))*.05*h*Math.min(a,2);R.set(0,0,h+bob,0,gal?Math.sin(p)*.09:0,0,0);R.set(1,0,w*.35,-l*.46,(s.hd||0)-(gal?Math.sin(p)*.12:0),s.hy||0,0,0);const am=Math.min(.85,.45*a);for(let k=0;k<4;k++){const f=k<2,q=gal?p+(f?0:2.4)+(k%2?.35:0):p+(k===0||k===3?0:Math.PI);R.set(2+k,(k%2?1:-1)*w*.55,0,f?-l*.33:l*.36,Math.sin(q)*am,0,0,0)}R.set(6,0,w*.35,l*.50,-.2,Math.sin((s.t||0)*(s.wag||2))*(s.wag?.55:.1),0,0)}}}
function bird(o){const g=new Geo(),b=o.s;g.part(0);g.loft([[-b*.42,b*.05,.001,.001],[-b*.36,b*.05,b*.09,b*.09],[-b*.1,0,b*.15,b*.15],[b*.2,-b*.01,b*.12,b*.11],[b*.42,.02,b*.04,b*.035],[b*.45,.02,.001,.001]],o.c,9,o.b||o.c);g.quad([-b*.05,.0,b*.36],[-b*.14,.0,b*.66],[b*.14,.0,b*.66],[b*.05,.0,b*.36],o.t||o.c);g.quad([b*.05,-.0,b*.36],[b*.14,-.0,b*.66],[-b*.14,-.0,b*.66],[-b*.05,-.0,b*.36],o.t||o.c);
 const n=o.neck||0;if(n)g.rod([0,b*.05,-b*.32],[0,b*.05+n*.8,-b*.36-n*.45],b*.07,o.hd||o.c,b*.05,6);const hx=[0,b*.10+n*.85,-b*.46-n*.5];g.ball(b*.10,o.hd||o.c,...hx,.9,.95,1.15,8);g.rod([hx[0],hx[1]-.01,hx[2]-b*.08],[hx[0],hx[1]-b*.04,hx[2]-b*(o.bill||.22)],b*(o.bw||.045),o.bc||0xf2b134,b*.012,6);for(const s of[-1,1])g.ball(b*.018,0x1f181c,s*b*.075,hx[1]+b*.02,hx[2]-b*.05,1,1,1,5);
 if(o.leg)for(const s of[-1,1])g.rod([s*b*.05,-b*.08,b*.08],[s*b*.05,-b*.08-o.leg,b*.05],b*.016,o.lc||0xf2b134,b*.014,4);
 for(const s of[-1,1]){const w=o.w||b*1.1,c=o.wc||o.c,q=(a,d,e,f,k)=>{g.quad(a,d,e,f,k);g.quad(f,e,d,a,k)};g.part(s<0?1:2);q([0,0,-b*.14],[s*w*.5,0,-b*.16],[s*w*.5,0,b*.12],[0,0,b*.18],c);g.part(s<0?3:4);q([0,0,-b*.16],[s*w*.42,0,-b*.10],[s*w*.55,0,b*.10],[0,0,b*.12],o.tip||c)}
 return{g,bones:5,o,pose(R,s){const f=s.flap,w=o.w||b*1.1,fold=s.fold||0;R.set(0,0,o.leg&&fold?o.leg+b*.08:0,0,s.pitch||0,0,s.roll||0);for(const k of[0,1]){const q=k?1:-1;R.set(1+k,q*b*.12,b*.05,-b*.04,0,q*-fold*1.35,q*(f*.75+.08)*(1-fold),0);R.set(3+k,q*w*.5,0,0,0,q*-fold*.9,q*(f*.6-.12)*(1-fold),1+k)}}}}
export const ANIMALS={
 bighorn(){const m=quad({l:1.4,w:.38,h:.86,c:0xa9825c,b:0xe9d9bf,neck:[.36,.44],head:.19,muz:[1.6,.52],nosec:0xf1e6d2,earl:.8,rump:0xfbf4e6,tail:.1,legc:0x7a5a42,hoof:0x3a3236}),g=m.g;g.part(1);for(const s of[-1,1]){let p=[s*.08,.62,-.30];for(let i=1;i<=9;i++){const a=i*.62,q=[s*(.10+i*.030),.62+Math.sin(a+.3)*.26-.02*i,-.16-Math.cos(a+.3)*.26+.05];g.rod(p,q,.085-.006*i,i%2?0xc9a878:0xb08f62,.08-.006*i,7);p=q}}return m},
 /* a javelina: all shoulders and bristles, small feet, big opinions */
 javelina(){const m=quad({l:.95,w:.25,h:.40,c:0x6b615c,b:0x7d726a,neck:[.24,.06],head:.21,muz:[1.75,.52],nosec:0xc99a8a,ear:'round',earc:0x4a4342,legc:0x3f3a3a,hoof:0x2a2626,tail:.04}),g=m.g;g.part(0);g.torus(.24,.045,0xcfc4b0,0,.03,-.33,0,0,0,6.283,14,5);for(let i=0;i<11;i++)g.cyl(0,.035,.17-.008*Math.abs(i-3),0x2e2a2c,0,.31-.004*i*i*.4,-.40+i*.075,-.5,0,4);g.part(1);for(const s of[-1,1])g.cyl(0,.022,.12,0xfff6dc,s*.085,-.09,-.48,0,s*.3,5);for(let i=0;i<4;i++)g.cyl(0,.03,.14,0x2e2a2c,0,.24,-.12+i*.08,-.4,0,4);return m},
 elk:()=>quad({l:1.7,w:.36,h:1.1,c:0xa8794f,b:0xc79a6c,neck:[.42,.70],head:.18,muz:[1.8,.5],neckc:0x5f4030,earl:1.3,ant:.72,rump:0xf0dcb8,tail:.1,legc:0x5f4030}),
 squirrel:()=>quad({l:.42,w:.11,h:.15,c:0x6f6a72,b:0xf3eee6,neck:[.10,.10],head:.09,muz:[1.1,.6],earl:2.0,tail:.42}),
 quail:()=>bird({s:.42,w:.34,c:0x8a90a0,b:0xd9c4a0,hd:0x3a2a28,neck:.06,bill:.14,bw:.05,bc:0x2a2630,leg:.10,lc:0x8a7a55}),
 horse:()=>quad({l:2.0,w:.42,h:1.25,c:0xa85f38,b:0x8a4c2e,neck:[.72,.78],head:.22,muz:[2.0,.52],earl:.8,tail:.5,legc:0x5a3a2c,hoof:0x2a2430}),
 pinto:()=>quad({l:2.0,w:.42,h:1.25,c:0xf3e8d6,b:0xd9c4a6,neck:[.72,.78],head:.22,muz:[2.0,.52],neckc:0x9a5f3c,earl:.8,tail:.5,rump:0x9a5f3c,legc:0xf3e8d6,hoof:0x2a2430}),
 bison:()=>quad({l:2.1,w:.62,h:.95,c:0x5a3a2a,b:0x3f2a22,neck:[.5,.05],head:.42,muz:[1.2,.6],neckc:0x3a2620,horn:1,ear:'round',tail:.3,hump:1}),
 coyote:()=>quad({l:.92,w:.19,h:.54,c:0xb59a78,b:0xe0d0b4,neck:[.26,.26],head:.14,muz:[1.8,.42],nosec:0xe0d0b4,earl:1.5,tail:.44}),
 hare:()=>quad({l:.5,w:.15,h:.26,c:0xc0a684,b:0xe9dcc4,neck:[.12,.16],head:.11,muz:[1.1,.6],earl:3.2,tail:.1}),
 pdog:()=>quad({l:.46,w:.15,h:.14,c:0xd2a873,b:0xe8cfa2,neck:[.10,.10],head:.11,muz:[1.05,.6],ear:'round',tail:.16}),
 lizard(){const g=new Geo(),G=0xe8743a,Y=0xe8743a,K=0x2a2028;g.part(0);g.loft([[-.34,.10,.001,.001],[-.32,.10,.05,.035],[-.20,.11,.085,.06],[.0,.10,.10,.06],[.18,.09,.07,.045],[.22,.09,.001,.001]],G,10,0xe8e0b0);for(const z of[-.21,-.165])g.torus(.075,.014,K,0,.11,z,0,0,0,6.283,10,4);g.ball(.075,Y,0,.12,-.32,1,.7,1.3,8);for(const s of[-1,1]){g.ball(.014,K,s*.05,.15,-.35,1,1,1,5);for(const z of[-.12,.12]){g.rod([s*.07,.10,z],[s*.17,.08,z-.04],.018,G,.014,4);g.rod([s*.17,.08,z-.04],[s*.20,0,z-.08],.014,G,.012,4)}}g.part(1);g.loft([[0,0,.055,.04],[.35,0,.025,.02],[.62,0,.001,.001]],G,7);return{g,bones:2,pose(R,s){R.set(0,0,0,0,0,Math.sin(s.ph)*.12,0);R.set(1,0,.09,.2,0,Math.sin(s.ph-1)*.3,0,0)}}},
 condor:()=>bird({s:1.5,w:2.5,c:0x24222b,b:0xf3ede2,hd:0xe8743a,t:0x24222b,wc:0x2a2832,bill:.2,bw:.05,bc:0xf0e0c0,tip:0x1c1a22}),
 raven:()=>bird({s:.7,w:.95,c:0x23222c,b:0x2a2934,hd:0x1f1e28,bill:.24,bw:.06,bc:0x23222c,leg:.14,lc:0x23222c}),
 runner:()=>bird({s:.62,w:.45,c:0x8a7358,b:0xe9dcc4,hd:0x6a5444,neck:.2,bill:.34,bw:.035,bc:0x4a4038,leg:.28,lc:0x7f9ab0,t:0x4a3c34}),
 deer:()=>quad({l:1.35,w:.27,h:.88,c:0xb5794a,b:0xe0c39a,neck:[.36,.55],head:.15,muz:[1.7,.5],earl:1.5,ant:.42,rump:0xfbf4e6,tail:.16}),
 fawn:()=>quad({l:1.2,w:.24,h:.82,c:0xc08650,b:0xe8cfa8,neck:[.34,.5],head:.14,muz:[1.7,.5],earl:1.6,rump:0xfbf4e6,tail:.15}),
 goat:()=>quad({l:1.25,w:.38,h:.72,c:0xf8f4ea,b:0xe6ddcc,neck:[.34,.32],head:.18,muz:[1.6,.5],horn:1,earl:1,tail:.12,legc:0xefe8da,hoof:0x3a3236}),
 pup:()=>quad({l:1.0,w:.22,h:.62,c:0xcfc8be,b:0xb5ada3,neck:[.26,.36],head:.17,muz:[1.35,.62],ear:'flop',earc:0xb5ada3,curl:0xe2dcd2,collar:0xe5574a,tail:.34}),
 eagle:()=>bird({s:1.15,w:1.7,c:0x4a3830,b:0x3f2f29,hd:0xfbf7ee,t:0xfbf7ee,bill:.24,bw:.055,tip:0x3a2b26}),
 heron:()=>bird({s:1.15,w:1.45,c:0x7f98b0,b:0xc3ced6,neck:.55,hd:0xf2f0ea,bill:.45,bw:.035,bc:0xe8a33a,tip:0x3f4f66,leg:.75,lc:0x8a7a55}),
 goose:()=>bird({s:.95,w:1.05,c:0x9a8468,b:0xe6dac4,neck:.42,hd:0x2a2630,bc:0x2a2630,t:0x3a3236,leg:.26,lc:0x3a3236}),
 salmon(){const g=new Geo(),c=0xd9604a;g.part(0);g.loft([[-.55,0,.001,.001],[-.5,0,.05,.07],[-.25,0,.10,.17],[.15,0,.09,.15],[.4,0,.04,.07]],c,9,0xf3c9b0);g.ball(.09,0x5f7a5a,0,0,-.45,.7,.9,1.2,7);g.tri([0,.12,-.1],[0,.30,.05],[0,.12,.12],0x8a3f35);g.tri([0,.12,.12],[0,.30,.05],[0,.12,-.1],0x8a3f35);g.part(1);g.quad([0,.05,0],[0,.20,.26],[0,-.20,.26],[0,-.05,0],0x8a3f35);g.quad([0,-.05,0],[0,-.20,.26],[0,.20,.26],[0,.05,0],0x8a3f35);return{g,bones:2,pose(R,s){R.set(0,0,0,0,s.pitch||0,Math.sin(s.ph)*.2,s.roll||0);R.set(1,0,0,.38,0,Math.sin(s.ph-1)*.6,0,0)}}},
 otter(){return quad({l:.95,w:.17,h:.18,c:0x6b4a38,b:0xb08a6a,neck:[.22,.06],head:.14,muz:[1.15,.6],ear:'round',tail:.6})},
};
