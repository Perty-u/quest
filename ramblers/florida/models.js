/* People, rides and animals. Every model is one jointed mesh, nose toward -z, feet at y 0 */
import{THREE,Geo,Rig,joint,rgb}from'./engine.js';
import{clamp,lerp,sm,noise,rng}from'./layout.js';
const v3=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
export const ghost={value:new THREE.Color(0xffe27a)};
/* ================= people ================= */
export const SKINS={
 peter:{n:'You',coat:0x1fa8a0,coat2:0xf7f0e0,pants:0xf2e2c0,skin:0xe0a882,hair:0x5a3d2e,shoe:0xf4ead6,sole:0xf46a8a,beard:1,shades:1,shorts:1,floral:[0xff7fa8,0xffd25a,0xfbf4e6],short:1},
 rosa:{n:'You',coat:0xff6f9a,coat2:0xfbf4e6,pants:0x3f6f9f,skin:0xb87850,hair:0x2a1c1c,shoe:0xfbf4e6,sole:0x35c4c4,shades:1,shorts:1,tail:1,tank:1,slim:1},
 cap:{n:'',coat:0x6f7f4a,coat2:0x4f5c34,pants:0x5a5340,skin:0xc98a62,hair:0x8a8078,shoe:0x4a3a2c,sole:0x2a2430,hat:'straw',hatc:0xe6cf96,beard:2,shades:1},
 granny:{n:'',coat:0xffb0c8,coat2:0xfbf4e6,pants:0xbfe8e0,skin:0xe8b797,hair:0xf4f0f6,shoe:0xfbf4e6,sole:0xf46a8a,hat:'bun',pearls:1,shades:1},
 cutoff:{n:'',coat:0xfbf4e6,coat2:0xc8242b,pants:0x4f6f9f,skin:0xd99a72,hair:0xb8683a,shoe:0x8a5a38,sole:0x3a2a24,hat:'cap',hatc:0xc8242b,beard:2,shorts:1,tank:1},
 neon:{n:'',coat:0x8a5ad8,coat2:0x35e0d0,pants:0xff5aa0,skin:0x8a5a3f,hair:0x1f1a1e,shoe:0xfbf4e6,sole:0x35e0d0,shorts:1,tail:1,shades:1,slim:1},
 surfer:{n:'',coat:0xd9a07a,coat2:0xc98a62,pants:0xff8a3a,skin:0xd9a07a,hair:0xe8c878,shoe:0xd9a07a,sole:0xc98a62,shorts:1,tail:1,tank:1},
 guard:{n:'',coat:0xe5352f,coat2:0xfbf4e6,pants:0xe5352f,skin:0x9a6a4a,hair:0x1f1a1e,shoe:0xfbf4e6,sole:0xe5352f,shorts:1,tank:1,shades:1,hat:'cap',hatc:0xe5352f},
 pilot:{n:'',coat:0xf4f0e6,coat2:0x2c5f9c,pants:0x2c3f5c,skin:0x8a5a3f,hair:0x1f1a1e,shoe:0x2a2430,sole:0x2a2430,shades:1},
 squatch:{n:'Sasquatch',coat:0x7a4f35,coat2:0x67412c,pants:0x6d4630,skin:0xb98a6a,hair:0x5a3826,shoe:0x5a3826,sole:0xb98a6a,fur:1,big:1.28},
 nana:{n:'Nana Rose',coat:0x8a4a8f,coat2:0x74397a,pants:0xf0c3cf,skin:0xe8b797,hair:0xeeeaf0,shoe:0xfbf6ee,sole:0xe5574a,hat:'bun',skirt:0xd9607a,pearls:1},
 salt:{n:'Old Salt',coat:0xffcf3a,coat2:0xe8b422,pants:0xffcf3a,skin:0xd79b78,hair:0xf5f2ec,shoe:0x2f3a44,sole:0x1f2830,hat:'sou',hatc:0xffcf3a,beard:2},
 astro:{n:'Lost Astronaut',coat:0xf6f4ef,coat2:0xe0dfe4,pants:0xf6f4ef,skin:0xe0a882,hair:0x4a4452,shoe:0xd9d5da,sole:0xe5574a,hat:'dome',pack:1},
 river:{n:'',coat:0x3f9c95,coat2:0x2f7f7a,pants:0x2a2f3f,skin:0xc78a63,hair:0x2a2226,shoe:0xf4ead6,sole:0x4a4650},
 plum:{n:'',coat:0x9c4f7a,coat2:0x7f3f63,pants:0x3f4a5f,skin:0x8a5a3f,hair:0x1f1a1e,shoe:0xf4ead6,sole:0x4a4650},
};
const LT=.47,LS=.47,LU=.31,LF=.30;
function riderGeo(s){const g=new Geo(),fat=s.fur?1.3:s.slim?.88:1,dk=s.coat2;
 /* torso: hips to shoulders, a jacket with a hem and collar */
 g.part(0);g.push(new THREE.Matrix4().makeRotationX(Math.PI/2));
 g.loft([[.10,0,.001,.001],[.09,0,.155*fat,.115*fat],[-.02,0,.185*fat,.135*fat],[-.20,.0,.165*fat,.125*fat],[-.38,.008,.205*fat,.14*fat],[-.50,.006,.20*fat,.12*fat],[-.565,0,.10*fat,.085*fat],[-.60,0,.07,.065],[-.605,0,.001,.001]].map(([z,y,w,h])=>[z,y,w,h]),s.coat,12);g.pop();
 if(!s.fur){g.box(.018,.44,.02,dk,0,.29,-.138);g.torus(.092,.026,dk,0,.575,0,1.57,0,0,6.283,12,5);g.torus(.168,.022,dk,0,-.055,0,1.57,0,0,6.283,14,5)}
 else for(let i=0;i<14;i++){const a=i*2.4;g.cyl(0,.05,.16,i%2?s.coat2:s.coat,Math.cos(a)*.2,.05+i*.036,Math.sin(a)*.15,Math.PI,0,4)}
 if(s.floral){const r=rng(5);for(let i=0;i<26;i++){const a=r()*6.283,y=.02+r()*.44,w=.2-.02*Math.abs(y-.25);g.ball(.026+r()*.014,s.floral[i%3],Math.cos(a)*(w-.012),y,Math.sin(a)*.138,1,1,.45,5)}}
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
  if(s.hat==='cap'||s.hat==='straw'){const b=s.hat==='straw';g.ball(.122,s.hatc,0,.262,.014,1,.86,1.04,11);if(b){g.cyl(.20,.21,.022,s.hatc,0,.262,.01,.06,0,16);g.torus(.118,.016,0x8a4a34,0,.272,.012,1.62,0,0,6.283,14,4)}else g.box(.17,.016,.13,s.hatc,0,.262,-.155,.12)}
  if(s.tail){g.ball(.120,s.hair,0,.225,.034,1.02,.98,.98,10);g.rod([0,.26,.13],[0,.05,.20],.045,s.hair,.03,7);g.rod([0,.05,.20],[0,-.10,.17],.03,s.hair,.008,6);g.torus(.04,.014,s.coat2,0,.25,.135,.6,0,0,6.283,8,4)}
  if(s.hat==='sou'){g.ball(.118,s.hatc,0,.265,.012,1,.8,1.05,10);g.cyl(.115,.20,.045,s.coat2,0,.248,.04,.18,0,14)}}
 else{g.ball(.175,0xbfe3ee,0,.2,0,1,1,1,14);g.torus(.12,.03,0xd9d5da,0,.045,0,1.57,0,0,6.283,14,5);g.ball(.05,0xffffff,-.08,.27,-.13,1,.6,.4,6)}
 if(s.shades){for(const q of[-1,1])g.ball(.034,0x1d1a26,q*.040,.210,-.108,1.05,.82,.35,8);g.box(.05,.010,.010,0xd9b44a,0,.218,-.122);for(const q of[-1,1])g.rod([q*.072,.215,-.095],[q*.103,.21,-.005],.006,0xd9b44a,.006,3)}
 if(s.beard)g.push(new THREE.Matrix4().makeRotationX(Math.PI/2)).loft([[s.beard>1?.05:-.04,-.045,.02,.02],[-.075,-.034,.068,.076],[-.125,-.018,.089,.104],[-.156,-.012,.090,.105],[-.160,-.012,.001,.001]],s.hair,10).pop();
 /* limbs hang down from their joints */
 const arm=(k)=>{g.part(k);g.cap([0,0,0],[0,-LU,0],(s.tank?.052:.062)*fat,s.tank?s.skin:s.coat,8)},fore=k=>{g.part(k);g.rod([0,0,0],[0,-LF+.05,0],(s.tank||s.short?.048:.056)*fat,s.tank||s.short?s.skin:s.coat,(s.tank||s.short?.038:.046)*fat,8);if(!s.tank&&!s.short)g.torus(.045*fat,.012,dk,0,-LF+.05,0,1.57,0,0,6.283,8,4);g.ball(.047*(s.fur?1.3:1),s.skin,0,-LF-.01,0,.8,1.15,1,7)};
 const thigh=k=>{g.part(k);g.rod([0,.02,0],[0,-LT,0],.092*fat,s.pants,.068*fat,9);g.ball(.068*fat,s.pants,0,-LT,0,1,1,1,8)},shin=k=>{g.part(k);g.rod([0,0,0],[0,-LS+.07,0],.067*fat,s.skirt||s.shorts?s.skin:s.pants,.05*fat,9);const w=s.fur?1.55:1;g.box(.095*w,.05,.27*w,s.sole,0,-LS-.0,-.055*w);g.ball(.055*w,s.shoe,0,-LS+.045,-.10*w,.88,.8,1.7,8);g.ball(.052*w,s.shoe,0,-LS+.06,.02,.9,1,1,7)};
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
 /* a grey 2008 RAV4 with a spare on the back door */
 rav4(){const g=new Geo(),C=0x9aa0a6,D=0x2a2834,Gl=0x2b3a48,S=0xd6d9de;g.part(0);
  g.loft([[-2.30,.86,.001,.001],[-2.28,.86,.86,.30],[-2.12,.90,1.02,.40],[-1.0,.96,1.06,.46],[1.9,.98,1.06,.48],[2.12,.98,1.0,.44],[2.16,.98,.001,.001]].map(q=>[...q,6]),C,20);
  g.loft([[-1.08,1.44,.001,.001],[-1.0,1.46,.86,.06],[-.30,1.72,.88,.32],[.3,1.76,.90,.36],[1.5,1.74,.89,.34],[1.95,1.62,.84,.22],[2.02,1.5,.001,.001]].map(q=>[...q,5]),Gl,18);
  g.loft([[-.36,2.05,.001,.001],[-.30,2.06,.78,.05],[.4,2.12,.82,.06],[1.5,2.09,.80,.06],[1.86,2.0,.74,.05],[1.9,2,.001,.001]].map(q=>[...q,5]),C,16);
  for(const s of[-1,1]){g.rod([s*.90,1.46,-.98],[s*.80,2.03,-.28],.05,C,.05,6);for(const z of[.42,1.22])g.rod([s*.93,1.40,z],[s*.84,2.06,z],.05,C,.05,6);g.rod([s*.90,1.42,1.96],[s*.78,2.02,1.72],.07,C,.07,6);g.rod([s*.70,2.24,-.1],[s*.70,2.22,1.6],.03,D,.03,5);g.box(.05,.16,3.0,D,s*1.05,.66,.0);
   g.box(.16,.16,.12,C,s*1.12,1.56,-.72);for(const z of[-1.42,1.36]){g.torus(.47,.075,D,s*1.03,.44,z,0,1.5708,0,3.1416,12,6);g.box(.05,.5,.86,D,s*.99,.50,z)}g.box(.28,.17,.06,0xfff3c8,s*.72,1.08,-2.20,0,s*-.25);g.box(.14,.44,.06,0xe5352f,s*.90,1.42,2.10)}
  g.box(1.2,.22,.06,D,0,.98,-2.29);g.box(.24,.10,.03,S,0,1.0,-2.33);g.box(1.5,.18,.08,D,0,.68,-2.24);g.box(2.0,.18,.10,D,0,.62,2.14);g.rod([0,.50,2.1],[0,.52,2.62],.05,D,.05,6);g.ball(.09,S,0,.58,2.62,1,1,1,7);
  g.cyl(.40,.40,.22,D,.08,1.18,2.26,1.5708,0,16);g.cyl(.30,.30,.24,C,.08,1.18,2.27,1.5708,0,14);
  /* roof box and a rack with the bike boards */
  g.loft([[-.1,2.42,.001,.001],[0,2.42,.36,.12],[1.3,2.42,.36,.14],[1.5,2.42,.001,.001]].map(q=>[q[0],q[1],q[2],q[3],4]),0xe5574a,12);for(const z of[.1,1.2])g.box(1.5,.05,.08,D,0,2.28,z);
  const w=()=>{g.cyl(.41,.41,.26,0x221f28,0,0,0,0,1.5708,18);g.cyl(.27,.27,.27,S,0,0,0,0,1.5708,10);for(let i=0;i<5;i++)g.box(.285,.05,.40,0x9a9aa4,0,0,0,i*1.257);g.cyl(.07,.07,.29,D,0,0,0,0,1.5708,8)};for(let k=1;k<5;k++){g.part(k);w()}
  const Q=[[1,-.94,-1.42],[2,.94,-1.42],[3,-.94,1.36],[4,.94,1.36]];return{g,bones:5,anim(R,s){R.set(0,0,0,0,s.pitch||0,0,s.lean||0);for(const[k,x,z]of Q)R.set(k,x,.41,z,-(s.roll||0)/.41,k<3?(s.steer||0):0,0)}}},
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
 /* the crawler: an open 4x4 on enormous tyres. The axles hang on arms and tip on their own */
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
 /* ---- things to drive along the strip ---- */
 /* a low wedge of a convertible, pastel, white leather, pop-up lamps */
 drop(){const g=new Geo(),C=0xff8fb4,C2=0xe86c98,D=0x24222b,S=0xe2e4ea,I=0xfbf0e2,L_=0xfff3c8,T=0x35c4c4;g.part(0);
  g.loft([[-2.22,.50,.001,.001],[-2.20,.50,.78,.10],[-1.9,.54,.90,.17],[-1.2,.60,.95,.22],[-.5,.65,.97,.25],[.6,.68,.97,.27],[1.5,.72,.95,.27],[2.05,.74,.90,.24],[2.12,.74,.001,.001]].map(q=>[...q,5]),C,22);
  g.box(1.98,.07,3.3,T,0,.60,.05);g.box(1.90,.16,.10,D,0,.42,-2.16);g.box(1.86,.18,.10,D,0,.46,2.08);
  for(const s of[-1,1]){g.box(.36,.12,.26,C2,s*.60,.80,-1.62,-.12);g.box(.30,.10,.04,L_,s*.60,.82,-1.76);g.box(.34,.05,.05,0xffb03a,s*.62,.55,-2.19);g.rod([s*.80,.90,-.72],[s*.66,1.38,-.24],.035,S,.035,6);g.box(.05,.12,.17,C,s*1.03,.98,-.50);for(const z of[-1.36,1.34])g.torus(.41,.05,C2,s*.93,.38,z,0,1.5708,0,3.1416,14,6);
   for(let i=0;i<5;i++)g.box(.03,.13,.10,D,s*.975,.74,.92+i*.13)}
  g.quad([-.80,.90,-.72],[.80,.90,-.72],[.66,1.38,-.24],[-.66,1.38,-.24],0x9fd4e0);g.quad([-.66,1.38,-.24],[.66,1.38,-.24],[.80,.90,-.72],[-.80,.90,-.72],0x5f8ea6);g.rod([-.67,1.39,-.24],[.67,1.39,-.24],.035,S,.035,6);
  g.box(1.46,.05,1.7,D,0,.92,.34);g.box(1.5,.14,.28,I,0,.96,-.50,.2);for(const x of[-.38,.38]){g.box(.50,.14,.50,I,x,.97,.18);g.box(.50,.50,.13,I,x,1.18,.48,.16)}g.box(1.40,.14,.40,I,0,.98,.86);g.box(1.44,.42,.12,I,0,1.12,1.12,.2);
  g.loft([[1.20,1.02,.001,.001],[1.22,1.02,.72,.07],[1.42,1.03,.74,.09],[1.56,1.0,.68,.05],[1.58,1.0,.001,.001]].map(q=>[...q,3]),0xfbf4e6,14);
  /* a wing, three slats, a bar of red lamps */
  for(const s of[-1,1])g.box(.08,.26,.30,C,s*.78,1.08,1.90);g.box(1.84,.05,.36,C,0,1.22,1.92,-.08);g.box(1.7,.10,.04,0xff3a4a,0,.80,2.11);g.box(.42,.13,.03,0xfbf4e6,0,.60,2.13);
  const w=()=>{g.cyl(.37,.37,.26,0x221f28,0,0,0,0,1.5708,18);g.cyl(.26,.26,.27,0xfbf4e6,0,0,0,0,1.5708,14);for(let i=0;i<5;i++)g.box(.28,.07,.42,S,0,0,0,i*1.257);g.cyl(.07,.07,.29,T,0,0,0,0,1.5708,8)};for(let k=1;k<5;k++){g.part(k);w()}
  g.part(5);g.torus(.17,.022,D,0,0,0,0,0,0,6.283,16,6);g.box(.32,.03,.02,S,0,0,0);
  const Q=[[1,-.86,-1.36],[2,.86,-1.36],[3,-.86,1.34],[4,.86,1.34]];return{g,bones:6,seat:[-.38,.40,.10],anim(R,s){R.set(0,0,0,0,s.pitch||0,0,s.lean||0);for(const[k,x,z]of Q)R.set(k,x,.37,z,-(s.roll||0)/.37,k<3?(s.steer||0):0,0);R.set(5,-.38,1.10,-.20,-.45,0,(s.steer||0)*2.4,0)}}},
 /* long nose, short tail, two stripes, a scoop */
 muscle(P=0xf26a2a,W_=0xfbf4e6){const g=new Geo(),D=0x24222b,S=0xd6d9de,Gl=0x27303c;g.part(0);
  g.loft([[-2.40,.70,.001,.001],[-2.38,.70,.90,.22],[-2.2,.72,.97,.27],[-1.0,.76,1.0,.29],[.6,.78,1.0,.30],[1.7,.80,1.0,.30],[2.16,.80,.94,.26],[2.20,.80,.001,.001]].map(q=>[...q,5]),P,20);
  g.loft([[-.62,1.04,.001,.001],[-.55,1.06,.80,.05],[.10,1.36,.72,.24],[.9,1.36,.70,.24],[1.62,1.12,.74,.08],[1.72,1.06,.001,.001]].map(q=>[...q,4]),Gl,16);g.loft([[.0,1.60,.001,.001],[.06,1.60,.62,.03],[.5,1.63,.66,.04],[.95,1.59,.62,.03],[1.0,1.59,.001,.001]].map(q=>[...q,4]),P,14);
  for(const s of[-1,1]){g.box(.26,.03,1.62,W_,s*.24,1.05,-1.45,.02);g.box(.26,.03,.95,W_,s*.24,1.665,.5);g.box(.26,.03,.55,W_,s*.24,1.10,1.86);g.rod([s*.76,1.10,-.52],[s*.62,1.58,.06],.045,P,.045,6);g.rod([s*.72,1.12,1.60],[s*.60,1.57,.95],.07,P,.07,6);g.cyl(.13,.13,.06,0xfff3c8,s*.72,.80,-2.39,1.5708,0,12);g.torus(.14,.025,S,s*.72,.80,-2.41,0,0,0,6.283,14,5);for(let i=0;i<3;i++)g.box(.16,.13,.04,0xe5352f,s*(.36+i*.20),.86,2.20);
   g.rod([s*.98,.44,-.7],[s*.98,.44,.8],.055,S,.055,7);for(const z of[-1.45,1.35])g.torus(.44,.06,P,s*.96,.44,z,0,1.5708,0,3.1416,14,6);g.box(.05,.12,.17,P,s*1.06,1.16,-.34)}
  g.box(1.7,.22,.05,D,0,.80,-2.38);g.box(1.9,.10,.12,S,0,.52,-2.38);g.box(1.9,.10,.12,S,0,.54,2.18);g.box(.50,.16,.60,P,0,1.12,-1.30);g.box(.42,.10,.04,D,0,1.13,-1.61);g.box(1.6,.05,.28,P,0,1.22,2.05,-.1);
  const w=()=>{g.cyl(.43,.43,.32,0x221f28,0,0,0,0,1.5708,18);g.cyl(.27,.27,.33,S,0,0,0,0,1.5708,14);for(let i=0;i<5;i++)g.box(.34,.07,.42,0x4a4854,0,0,0,i*1.257)};for(let k=1;k<5;k++){g.part(k);w()}
  const Q=[[1,-.92,-1.45],[2,.92,-1.45],[3,-.92,1.35],[4,.92,1.35]];return{g,bones:5,anim(R,s){R.set(0,0,0,0,s.pitch||0,0,s.lean||0);for(const[k,x,z]of Q)R.set(k,x,.43,z,-(s.roll||0)/.43,k<3?(s.steer||0):0,0)}}},
 /* a seventies land yacht on enormous chrome wheels */
 donk(P=0x7a4fd0,W_=0x35e0d0){const g=new Geo(),D=0x24222b,S=0xeef0f6,Gl=0x27303c;g.part(0);const Y=.42;
  g.loft([[-2.75,.78+Y,.001,.001],[-2.72,.78+Y,.96,.24],[-2.5,.80+Y,1.02,.28],[-.8,.82+Y,1.05,.29],[1.0,.82+Y,1.05,.29],[2.5,.80+Y,1.02,.27],[2.72,.78+Y,.94,.22],[2.75,.78+Y,.001,.001]].map(q=>[...q,6]),P,20);
  g.loft([[-.86,1.12+Y,.001,.001],[-.8,1.13+Y,.84,.05],[-.25,1.42+Y,.78,.26],[.95,1.42+Y,.76,.26],[1.42,1.14+Y,.80,.06],[1.48,1.12+Y,.001,.001]].map(q=>[...q,5]),Gl,16);g.loft([[-.32,1.70+Y,.001,.001],[-.28,1.70+Y,.70,.03],[.4,1.73+Y,.74,.04],[1.0,1.69+Y,.70,.03],[1.04,1.69+Y,.001,.001]].map(q=>[...q,5]),W_,14);
  g.box(2.12,.08,5.0,W_,0,.72+Y,0);g.box(2.04,.16,.14,S,0,.62+Y,-2.76);g.box(2.04,.16,.14,S,0,.62+Y,2.76);for(let i=-5;i<=5;i++)g.box(.05,.26,.05,S,i*.09,.82+Y,-2.75);g.ball(.05,S,0,1.18+Y,-2.62,1,1.6,1,6);
  for(const s of[-1,1]){for(const x of[.62,.82])g.cyl(.10,.10,.06,0xfff3c8,s*x,.84+Y,-2.73,1.5708,0,10);g.box(.40,.12,.04,0xff3a4a,s*.72,.86+Y,2.74);g.rod([s*.80,1.16+Y,-.78],[s*.68,1.68+Y,-.26],.045,P,.045,6);g.rod([s*.78,1.16+Y,1.40],[s*.66,1.68+Y,.98],.07,W_,.07,6);g.box(.05,.6,.05,P,s*.77,1.42+Y,.34)}
  const w=()=>{g.cyl(.66,.66,.26,0x221f28,0,0,0,0,1.5708,22);g.cyl(.57,.57,.27,S,0,0,0,0,1.5708,22);for(let i=0;i<8;i++)g.box(.285,.10,1.08,i%2?0xc9ccd6:W_,0,0,0,i*.3927);g.cyl(.12,.12,.30,W_,0,0,0,0,1.5708,10)};for(let k=1;k<5;k++){g.part(k);w()}
  const Q=[[1,-.98,-1.72],[2,.98,-1.72],[3,-.98,1.62],[4,.98,1.62]];return{g,bones:5,anim(R,s){const b=Math.max(0,s.hop||0);R.set(0,0,b*.35,0,(s.pitch||0)+b*.12,0,s.lean||0);for(const[k,x,z]of Q)R.set(k,x,.66,z,-(s.roll||0)/.66,k<3?(s.steer||0):0,0)}}},
 /* street legal in half the state */
 cart(){const g=new Geo(),C=0xfbf4e6,T=0x37c2b8,D=0x24222b,S=0xd6d9de,I=0xf0d2a0;g.part(0);
  g.loft([[-1.30,.62,.001,.001],[-1.27,.62,.50,.18],[-1.05,.70,.58,.28],[-.70,.72,.60,.26],[-.62,.72,.001,.001]].map(q=>[...q,4]),T,16);g.box(1.22,.10,2.3,D,0,.42,.10);g.box(1.24,.34,.80,T,0,.62,.72);g.box(1.16,.16,.58,I,0,.86,.52);g.box(1.16,.48,.12,I,0,1.16,.86,.12);
  for(const s of[-1,1]){g.rod([s*.54,.78,-.74],[s*.52,2.0,-.40],.03,S,.03,6);g.rod([s*.54,.82,1.06],[s*.52,2.0,.92],.03,S,.03,6);g.cyl(.10,.10,.05,0xfff3c8,s*.36,.74,-1.30,1.5708,0,10)}g.loft([[-.62,2.02,.001,.001],[-.58,2.03,.62,.04],[.2,2.07,.66,.06],[1.02,2.03,.62,.04],[1.06,2.02,.001,.001]].map(q=>[...q,5]),C,14);
  for(let i=0;i<9;i++)for(const z of[-.60,1.04])g.cyl(.06,0,.13,i%2?T:0xff7fa8,-.56+i*.14,1.95,z,0,0,4);g.rod([-.30,.95,1.20],[-.30,1.5,1.26],.09,0xe5574a,.07,7);g.rod([-.10,.95,1.20],[-.06,1.72,1.24],.02,S,.015,4);g.rod([.06,.95,1.20],[.10,1.66,1.26],.02,S,.015,4);g.ball(.05,D,-.06,1.74,1.24,1.4,.7,1,5);g.quad([.36,1.0,1.14],[.36,2.7,1.14],[.36,2.7,1.15],[.36,1.0,1.15],S);g.rod([.36,.9,1.14],[.36,2.8,1.14],.018,S,.012,4);g.tri([.36,2.8,1.14],[.36,2.36,1.14],[.36,2.58,1.80],0xffcf3a);g.tri([.36,2.58,1.80],[.36,2.36,1.14],[.36,2.8,1.14],0xffcf3a);
  const w=()=>{g.cyl(.24,.24,.18,0x221f28,0,0,0,0,1.5708,14);g.cyl(.14,.14,.19,C,0,0,0,0,1.5708,10);g.box(.195,.05,.2,T,0,0,0)};for(let k=1;k<5;k++){g.part(k);w()}g.part(5);g.torus(.16,.02,D,0,0,0,0,0,0,6.283,14,5);
  const Q=[[1,-.52,-.88],[2,.52,-.88],[3,-.52,.86],[4,.52,.86]];return{g,bones:6,seat:[-.28,.32,.50],anim(R,s){R.set(0,0,0,0,s.pitch||0,0,s.lean||0);for(const[k,x,z]of Q)R.set(k,x,.24,z,-(s.roll||0)/.24,k<3?(s.steer||0):0,0);R.set(5,-.28,1.12,-.20,-.7,0,(s.steer||0)*2.4,0)}}},
 /* the airboat: a flat tin hull, a high seat, and an aeroplane propeller in a cage */
 airboat(){const g=new Geo(),C=0x2fae9e,D=0x26242b,S=0xc9ccd2,Y=0xffcf3a,R_=0xf0568c;g.part(0);
  g.loft([[-2.75,.62,.001,.001],[-2.70,.60,.86,.06],[-2.2,.36,1.10,.18],[-1.5,.24,1.18,.22],[2.1,.22,1.18,.22],[2.2,.24,1.14,.20],[2.22,.24,.001,.001]].map(q=>[...q,8]),C,16,0x8a94a0);g.box(2.1,.03,3.9,0x9aa4ac,0,.45,.2);for(const s of[-1,1]){g.box(.10,.12,4.2,Y,s*1.16,.50,.1);g.rod([s*1.10,.5,-1.9],[s*1.10,.95,-1.7],.03,S,.03,5);g.rod([s*1.10,.95,-1.7],[s*1.10,.95,-.6],.03,S,.03,5);g.rod([s*1.10,.95,-.6],[s*1.10,.5,-.5],.03,S,.03,5)}
  /* a bench up front for passengers, the pilot's perch behind */
  g.box(1.7,.12,.46,0xd9a860,0,.80,-.95);g.box(1.7,.42,.10,0xd9a860,0,1.04,-.70,.12);for(const s of[-1,1]){g.rod([s*.7,.45,-.95],[s*.7,.8,-.95],.04,S,.04,5);g.rod([s*.42,.45,-.02],[s*.30,1.55,.22],.045,S,.045,6);g.rod([s*.42,.45,.62],[s*.30,1.55,.50],.045,S,.045,6)}g.box(.66,.12,.52,D,0,1.60,.36);g.box(.66,.56,.12,D,0,1.90,.60,.12);g.box(.70,.05,.30,S,0,.98,-.02);g.rod([-.46,1.1,.05],[-.46,1.98,-.06],.025,Y,.025,5);g.ball(.05,D,-.46,2.0,-.06,1,1,1,6);
  /* engine and cage */
  g.box(.72,.52,.90,D,0,1.36,1.20);for(const s of[-1,1])for(let i=0;i<3;i++)g.cyl(.10,.10,.24,S,s*.46,1.46,.92+i*.26,0,1.1*s,8);for(const s of[-1,1]){g.rod([s*.5,.45,.9],[s*.36,1.12,1.0],.05,S,.05,5);g.rod([s*.5,.45,1.7],[s*.36,1.12,1.5],.05,S,.05,5)}
  for(const z of[1.62,2.10])g.torus(1.22,.028,S,0,1.62,z,0,0,0,6.283,30,4);for(let i=0;i<12;i++){const a=i/12*6.283,c=Math.cos(a)*1.22,q=Math.sin(a)*1.22;g.rod([c,1.62+q,1.62],[c,1.62+q,2.10],.018,S,.018,3);if(i<6)g.rod([c,1.62+q,1.62],[-c,1.62-q,1.62],.012,S,.012,3)}for(const r of[.45,.85])g.torus(r,.012,S,0,1.62,1.62,0,0,0,6.283,20,3);
  g.rod([.98,.5,2.0],[1.0,4.1,2.12],.022,S,.012,4);
  g.part(1);for(let i=0;i<3;i++){const a=i*2.094;g.add(new THREE.BoxGeometry(.18,1.08,.05).toNonIndexed(),i?0xf4ead6:R_,new THREE.Matrix4().makeRotationZ(a).multiply(new THREE.Matrix4().makeTranslation(0,.56,0)).multiply(new THREE.Matrix4().makeRotationY(.5)))}g.ball(.12,Y,0,0,0,1,1,1.3,8);
  g.part(2);g.box(.05,1.72,.62,R_,0,0,.32);g.box(.055,.26,.63,0xfbf4e6,0,.35,.32);g.part(3);g.box(.05,1.72,.62,R_,0,0,.32);g.box(.055,.26,.63,0xfbf4e6,0,.35,.32);
  g.part(4);g.tri([0,.0,0],[0,-.62,0],[0,-.31,1.15],Y);g.tri([0,-.31,1.15],[0,-.62,0],[0,0,0],Y);
  return{g,bones:5,seat:[0,.92,.30],anim(R,s){R.set(0,0,s.bob||0,0,s.pitch||0,0,s.lean||0);R.set(1,0,1.62,1.86,0,0,(s.t||0)*lerp(9,34,s.thr||0),0);for(const k of[0,1])R.set(2+k,k?.44:-.44,1.60,2.14,0,-(s.steer||0)*1.5,0,0);R.set(4,1.0,4.08,2.12,0,Math.sin((s.t||0)*6)*.3,0,0)}}},
 /* forty feet of offshore hull, three outboards, more stripe than sense */
 speed(){const g=new Geo(),W_=0xfdf8ee,P=0xff5f9a,T=0x24c0c4,D=0x24222b,S=0xc9ccd2,Y=0xffcf3a;g.part(0);
  g.loft([[-4.6,1.00,.001,.001],[-4.4,.95,.10,.14],[-3.4,.80,.46,.36],[-2.0,.64,.84,.52],[-.4,.55,1.05,.56],[1.6,.52,1.12,.54],[2.9,.52,1.10,.52],[2.95,.52,.001,.001]].map(q=>[...q,2.7]),W_,18,T);
  g.loft([[-4.2,1.06,.001,.001],[-4.0,1.05,.10,.06],[-2.6,1.02,.50,.14],[-1.2,1.02,.78,.16],[-.7,1.0,.80,.12],[-.66,1.0,.001,.001]].map(q=>[...q,3]),P,14);for(const s of[-1,1]){g.box(.10,.16,2.9,P,s*1.02,.90,1.0);g.box(.08,.06,3.4,Y,s*1.06,.74,.8)}
  g.box(1.76,.06,3.1,0xd9b48a,0,.84,1.2);g.quad([-.80,1.06,-.72],[.80,1.06,-.72],[.62,1.50,-.30],[-.62,1.50,-.30],0x9fd4e0);g.quad([-.62,1.50,-.30],[.62,1.50,-.30],[.80,1.06,-.72],[-.80,1.06,-.72],0x5f8ea6);g.box(1.5,.34,.30,D,0,1.08,-.36);
  for(const x of[-.44,.44]){g.box(.60,.62,.16,W_,x,1.30,.62,.1);g.box(.60,.14,.48,W_,x,1.06,.36);g.box(.10,.60,.17,P,x,1.31,.615,.1)}g.box(1.7,.40,.60,W_,0,1.04,2.0);g.box(1.7,.08,.62,T,0,1.26,2.0);
  for(const s of[-1,1])g.rod([s*.92,.9,1.50],[s*.62,2.06,1.86],.05,S,.05,6);g.rod([-.62,2.06,1.86],[.62,2.06,1.86],.05,S,.05,6);g.ball(.09,0x4de06a,.5,2.14,1.86,1,1,1,5);
  for(const x of[-.62,0,.62]){g.box(.14,1.1,.24,D,x,.52,3.28);g.box(.16,.10,.42,S,x,-.02,3.30);g.push(new THREE.Matrix4().makeTranslation(x,0,0));g.loft([[3.0,1.22,.001,.001],[3.02,1.22,.18,.22],[3.3,1.26,.22,.26],[3.62,1.22,.20,.22],[3.66,1.2,.001,.001]].map(q=>[...q,4]),0x33313c,10);g.box(.40,.05,.5,P,0,1.30,3.32);g.pop()}
  return{g,bones:1,seat:[-.44,.52,.34],anim(R,s){R.set(0,0,0,0,s.pitch||0,0,0)}}},
 /* the pirate ship. The whole city lends her out once a year; today she is yours. Waterline at y 0, bow toward -z */
 ferry(){const g=new Geo(),Wd=0xa8703f,Wd2=0x8a5630,W_=0xfbf4e6,R_=0xd8383a,D=0x2a2430,Au=0xf2b134,T=0x1f9c98;g.part(0);
  g.loft([[-10.4,3.1,.001,.001],[-10.2,2.9,.30,.7],[-8.6,1.9,1.5,1.5],[-6,1.3,2.5,1.85],[-2,1.1,3.0,1.85],[3,1.1,3.0,1.85],[7,1.6,2.8,2.1],[9.4,2.4,2.4,2.3],[9.6,2.5,.001,.001]].map(s=>[...s,3]),Wd,18,Wd2);
  for(const s of[-1,1]){g.box(.10,.34,13.5,Au,s*2.96,2.0,.4);g.box(.09,.22,13.5,T,s*2.97,1.55,.4);for(let i=0;i<6;i++){const z=-4.4+i*1.9;g.box(.12,.62,.70,R_,s*3.0,1.02,z);g.cyl(.17,.20,.8,Au,s*3.25,1.02,z,0,1.5708,9)}for(let i=0;i<9;i++)g.box(.10,.72,.10,Wd2,s*2.75,3.2,-5.6+i*1.45);g.box(.16,.14,12.4,Au,s*2.75,3.6,.2)}
  g.box(5.4,.14,12.6,0xd9ab6c,0,2.86,.2);g.box(4.9,1.5,4.2,Wd,0,3.6,7.2);g.box(5.1,.14,4.4,0xd9ab6c,0,4.42,7.2);for(const s of[-1,1])g.box(.12,.8,4.3,Au,s*2.45,4.85,7.2);g.box(4.9,.8,.12,Au,0,4.85,9.3);for(let i=0;i<4;i++)g.box(.78,.66,.08,0xffc766,-1.65+i*1.1,3.7,9.42);g.box(4.4,.9,.08,0xffc766,0,2.6,9.62);
  /* the wheel, masts, spars, and fat striped sails */
  g.torus(.55,.06,Wd2,0,5.45,5.6,0,0,0,6.283,18,6);for(let i=0;i<8;i++){const a=i*.785;g.rod([0,5.45,5.6],[Math.cos(a)*.74,5.45+Math.sin(a)*.74,5.6],.035,Wd2,.03,4)}g.box(.3,1.0,.3,Wd2,0,4.9,5.75);
  const sail=(y,z,w,h,b)=>{const n=8,m=4;for(let i=0;i<n;i++)for(let j=0;j<m;j++){const P=(u,v)=>[(u-.5)*w*(1-.10*v),y+v*h,z-Math.sin(u*3.1416)*Math.sin((v*.8+.15)*3.1416)*b],a=P(i/n,j/m),c=P((i+1)/n,j/m),d=P((i+1)/n,(j+1)/m),e=P(i/n,(j+1)/m),k=i%2?R_:W_;g.quad(a,c,d,e,k);const bk=p=>[p[0],p[1],p[2]-.3];g.quad(bk(e),bk(d),bk(c),bk(a),k)}g.rod([-w*.54,y+h,z],[w*.54,y+h,z],.10,Wd2,.10,6);g.rod([-w*.54,y,z],[w*.54,y,z],.08,Wd2,.08,6)};
  for(const[z,h,w]of[[-4.6,13.5,6.4],[1.2,16.5,7.6],[6.6,12.5,5.2]]){g.cyl(.12,.24,h,Wd2,0,2.8+h/2,z,0,0,9);sail(z>5?7.0:5.6,z-.2,w,h*.36,1.5);sail((z>5?7.0:5.6)+h*.40,z-.2,w*.74,h*.26,1.1);g.cyl(.55,.40,.7,Wd,0,2.8+h*.86,z,0,0,10);for(const s of[-1,1])g.rod([s*2.7,3.5,z+.6],[0,2.8+h*.84,z],.025,D,.025,3)}
  g.rod([0,3.4,-9.6],[0,5.6,-13.6],.16,Wd2,.08,7);for(const[a,b]of[[[0,5.4,-13.2],[0,13.4,-4.8]]]){g.rod(a,b,.025,D,.025,3);const k=0xfbf4e6;g.tri([0,5.5,-13],[0,12.2,-5.6],[.9,5.0,-6.6],k);g.tri([.9,5.0,-6.6],[0,12.2,-5.6],[0,5.5,-13],k)}
  /* the flag: crossed oranges, not bones. This is Florida */
  g.quad([0,19.0,1.2],[0,17.4,1.2],[0,17.4,3.8],[0,19.0,3.8],D);g.quad([0,19.0,3.8],[0,17.4,3.8],[0,17.4,1.2],[0,19.0,1.2],D);for(const s of[-1,1]){g.ball(.42,0xff9a2a,s*.03,18.25,2.5,.12,1,1,10);g.rod([s*.06,17.75,2.0],[s*.06,18.75,3.0],.05,W_,.05,4);g.rod([s*.06,18.75,2.0],[s*.06,17.75,3.0],.05,W_,.05,4)}
  g.ball(.5,Au,0,3.2,-10.4,.8,1.5,.8,9);g.ball(.34,0xe0a882,0,4.0,-10.6,1,1,1,8);
  const pal=[R_,T,Au,0xff7fa8,W_,0x8a5ad8];[[2.2,2.93,-4.6],[-2.2,2.93,-2.0],[2.1,2.93,2.4],[-2.1,2.93,3.4],[1.7,4.49,8.2],[-1.6,4.49,7.6],[0,2.93,-6.6]].forEach(([x,y,z],i)=>{const c=pal[i%6];g.cap([x,y+.9,z],[x,y+1.35,z],.2,c,8);g.ball(.15,[0xd9a07a,0x8a5a3f,0xe8b797][i%3],x,y+1.75,z,1,1.1,1,8);g.box(.46,.07,.16,D,x,y+1.90,z);g.box(.26,.16,.14,D,x,y+1.96,z);for(const s of[-1,1]){g.cap([x+s*.09,y+.08,z],[x+s*.09,y+.8,z],.08,0x4a3a3a,5);g.cap([x+s*.24,y+1.35,z],[x+s*.4,y+(i%2?1.9:1.85),z],.06,c,5)}});
  return{g,bones:1,anim(R,s){R.set(0,0,0,0,s.pitch||0,0,s.lean||0)}}},
 /* a roller coaster train: a grinning gator up front, two cars behind */
 train(){const g=new Geo(),G_=0x4fae4a,G2=0xb8d86a,Y=0xffcf3a,D=0x26242b,P=0xff6f9a,W_=0xfbf4e6;const car=(k,c)=>{g.part(k);g.loft([[-1.05,.55,.001,.001],[-1.03,.55,.58,.26],[-.6,.58,.70,.34],[.8,.58,.70,.34],[1.03,.55,.60,.26],[1.05,.55,.001,.001]].map(q=>[...q,5]),c,16);g.box(1.16,.10,1.6,D,0,.90,.05);for(const z of[-.30,.55]){g.box(1.08,.54,.14,P,0,1.14,z+.32,.1);g.rod([-.48,1.16,z-.22],[.48,1.16,z-.22],.035,Y,.035,6)}for(const s of[-1,1]){g.box(.06,.10,1.9,Y,s*.71,.70,0);for(const z of[-.7,.7])g.cyl(.16,.16,.10,D,s*.55,.14,z,0,1.5708,10)}};
  car(1,0x35c4c4);car(2,Y);car(0,G_);
  g.part(0);g.loft([[-2.35,.72,.001,.001],[-2.3,.72,.30,.10],[-1.7,.78,.42,.16],[-1.0,.90,.56,.28],[-.9,.9,.001,.001]].map(q=>[...q,4]),G_,14);g.loft([[-2.2,.48,.001,.001],[-2.15,.48,.28,.08],[-1.0,.46,.5,.12],[-.98,.46,.001,.001]].map(q=>[...q,4]),G2,12);for(const s of[-1,1]){for(let i=0;i<7;i++)g.cyl(.055,0,.13,W_,s*(.28+i*.03),.60,-2.18+i*.18,0,0,4);g.ball(.17,G_,s*.30,1.16,-1.02,1,1,1,9);g.ball(.12,W_,s*.31,1.22,-1.12,1,1,.8,8);g.ball(.06,D,s*.31,1.23,-1.21,1,1.4,.6,6);g.ball(.05,D,s*.12,.86,-2.28,1,.7,1,5)}
  const pal=[0xff7fa8,0x8a5ad8,0xf2b134,0xe5574a];[[1,-.28,.48],[1,.28,.48],[1,-.28,-.35],[2,.28,-.35],[2,-.28,.48],[2,.28,.48]].forEach(([k,x,z],i)=>{g.part(k);g.cap([x,1.02,z],[x,1.34,z],.16,pal[i%4],7);g.ball(.13,[0xe0a882,0x8a5a3f,0xc98a62][i%3],x,1.64,z,1,1.1,1,7);g.ball(.135,[0x3a2a26,0xd9a04a,0x1f1a1e][i%3],x,1.69,z+.03,1,.9,1,6);for(const s of[-1,1])g.cap([x+s*.16,1.34,z],[x+s*.20,1.92,z-.06],.045,[0xe0a882,0x8a5a3f,0xc98a62][i%3],4)});
  return{g,bones:3,seat:[0,.42,.36],anim(){}}},
 /* a stubby retro rocket. The seat is on the outside, naturally */
 rocket(){const g=new Geo(),W_=0xfdf8ee,O=0xf07a3a,D=0x2a2834,T=0x24b8b4;g.part(0);g.cyl(1.25,1.45,13,W_,0,8.5,0,0,0,18);g.cyl(.05,1.25,4.4,O,0,17.2,0,0,0,18);g.torus(1.36,.10,T,0,6,0,1.5708,0,0,6.283,20,5);g.torus(1.29,.10,O,0,12.6,0,1.5708,0,0,6.283,20,5);for(let i=0;i<4;i++){const a=i*1.5708,c=Math.cos(a),q=Math.sin(a);g.tri([c*1.3,7.0,q*1.3],[c*3.2,1.2,q*3.2],[c*1.4,2.2,q*1.4],O);g.tri([c*1.4,2.2,q*1.4],[c*3.2,1.2,q*3.2],[c*1.3,7.0,q*1.3],O);if(i%2){g.cyl(.62,.70,7.5,W_,c*1.95,5.8,q*1.95,0,0,12);g.cyl(.02,.62,1.8,T,c*1.95,10.4,q*1.95,0,0,12);g.cyl(.40,.62,.9,D,c*1.95,1.7,q*1.95,0,0,12)}}g.cyl(.7,1.15,1.4,D,0,1.4,0,0,0,14);for(let i=0;i<8;i++)for(let j=0;j<2;j++)if((i+j)%2)g.box(.95,.5,.06,D,Math.sin(i*.785)*1.40,9.2+j*.5,Math.cos(i*.785)*1.40,0,i*.785);g.cyl(.42,.42,.12,0x35506a,0,11.2,-1.30,1.5708,0,14);g.torus(.44,.07,O,0,11.2,-1.34,0,0,0,6.283,16,5);
  g.box(1.0,.14,.8,O,0,13.2,1.55);g.rod([-.4,13.2,1.4],[-.4,14.6,1.2],.05,D,.05,5);g.rod([.4,13.2,1.4],[.4,14.6,1.2],.05,D,.05,5);g.rod([-.4,14.6,1.2],[.4,14.6,1.2],.05,D,.05,5);return{g,bones:1,anim(R){R.set(0,0,0,0)}}},
 heli(){const g=new Geo(),R_=0xf0568c,W_=0x37c2c0,K=0x2a2834,S=0xd6d9de;g.part(0);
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

 moto(){const g=new Geo(),C=0x1fb8b0,W_=0xfbf4e6,K=0x26242b,S=0xc9c6c4,zr=.68,zf=-.74,wr=.40;g.part(0);
  g.ball(.20,0x4a4650,0,.50,.02,.8,1,1.1,9);g.cyl(.10,.12,.26,S,0,.70,-.06,.25,0,9);for(let i=0;i<4;i++)g.box(.26,.02,.22,S,0,.62+i*.05,-.07,.25);
  g.rod([0,1.02,-.46],[0,.40,-.20],.038,S,.034,7);g.rod([0,.98,-.42],[0,.94,.40],.030,S,.026,7);g.rod([0,.36,.16],[0,.92,.24],.034,S,.03,7);
  g.loft([[-.40,1.02,.001,.001],[-.34,1.02,.10,.09],[-.10,1.05,.15,.12],[.08,1.02,.11,.08],[.12,1.02,.001,.001]],C,12);g.loft([[.02,1.06,.09,.04],[.40,1.09,.10,.045],[.78,1.14,.08,.035],[.80,1.14,.001,.001]],K,10);
  for(const s of[-1,1]){g.quad(...(s>0?[[.14,.74,-.42],[.17,1.08,-.38],[.15,1.02,-.02],[.13,.66,-.10]]:[[-.13,.66,-.10],[-.15,1.02,-.02],[-.17,1.08,-.38],[-.14,.74,-.42]]),C);g.quad(...(s>0?[[.10,.80,.30],[.11,1.06,.32],[.09,1.12,.80],[.08,.98,.78]]:[[-.08,.98,.78],[-.09,1.12,.80],[-.11,1.06,.32],[-.10,.80,.30]]),W_);g.rod([s*.06,.46,.18],[s*.10,wr,zr],.034,S,.028,6)}
  g.box(.16,.02,.46,C,0,1.10,.92,-.24);g.rod([.12,.56,.0],[.17,.62,.52],.03,S,.05,7);
  g.part(3);for(const s of[-1,1]){g.rod([s*.10,.10,.05],[s*.10,-.26,-.10],.036,0xf2b134,.034,7);g.rod([s*.10,-.26,-.10],[s*.10,wr-1.02,zf+.46],.026,K,.026,7)}g.box(.24,.04,.09,S,0,.10,.05);g.box(.15,.02,.62,C,0,-.06,-.30,-.12);g.loft([[-.10,.02,.09,.10],[-.06,.04,.10,.12],[-.02,.04,.001,.001]],W_,8);
  g.rod([-.40,.22,.12],[.40,.22,.12],.018,S,.018,6);for(const s of[-1,1])g.rod([s*.28,.22,.12],[s*.41,.22,.13],.026,K,.026,7);
  const w=pad=>{g.torus(wr-.06,.075,0x201e25,0,0,0,0,1.5708,0,6.283,20,6);g.torus(wr-.14,.016,S,0,0,0,0,1.5708,0,6.283,18,4);for(let i=0;i<8;i++){const a=i*.7854;g.rod([0,0,0],[0,Math.cos(a)*(wr-.12),Math.sin(a)*(wr-.12)],.008,S,.008,3)}g.cyl(.06,.06,.14,K,0,0,0,0,1.5708,8);for(let i=0;i<(pad?10:16);i++){const a=i/(pad?10:16)*6.283;g.box(pad?.17:.13,.05,pad?.03:.05,0x14131a,0,Math.cos(a)*wr,Math.sin(a)*wr,a)}};g.part(1);w(0);g.part(2);w(1);
  return{g,bones:4,anim(R,s){R.set(0,0,0,0);R.set(3,0,1.02,-.46,0,s.steer||0,0);R.set(1,0,wr-1.02,zf+.46,-s.roll/wr,0,0,3);R.set(2,0,wr,zr,-s.roll/wr)}}},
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
export function bubble(U){const m=new THREE.Mesh(new THREE.SphereGeometry(1.48,36,26),new THREE.ShaderMaterial({uniforms:U,transparent:true,depthWrite:false,vertexShader:'varying vec3 vN,vW;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vN=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*w;}',fragmentShader:'uniform vec3 uEye,uSun,uSky1,uSky2;varying vec3 vN,vW;void main(){vec3 n=normalize(vN),v=normalize(uEye-vW);float d=dot(n,v);float f=pow(1.-max(d,0.),2.6);vec3 r=reflect(-v,n);float w=smoothstep(.60,.64,r.y)*(1.-smoothstep(.80,.84,r.y))*step(r.x,-.05);float s=smoothstep(.975,.985,dot(r,uSun));gl_FragColor=vec4(mix(mix(uSky1,uSky2,.5),vec3(1.),max(w*.6,s)),clamp(.07+f*.62+w*.22+s*.8,0.,.92));}'}));m.position.set(0,1.72,-.72);m.scale.set(1,.99,1.02);m.renderOrder=6;return m}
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
/* a long low lizard. Gator, crocodile's cheerful cousin; the iguana is the same thing on legs that work */
function lizard(o){const g=new Geo(),l=o.l,w=o.w,c=o.c,b=o.b;g.part(0);g.loft([[-l*.30,0,.001,.001],[-l*.28,0,w*.7,w*.42],[-l*.1,0,w,w*.55],[l*.14,0,w*.92,w*.5],[l*.27,0,w*.5,w*.36],[l*.29,0,.001,.001]],c,12,b);for(let i=0;i<9;i++)for(const s of[-1,1])g.cyl(0,w*.12,w*.24,o.d,s*w*.34,w*.52*(1-Math.abs(i-4)*.03),-l*.24+i*l*.058,0,0,4);
 g.part(1);g.loft([[-l*.30,-w*.02,.001,.001],[-l*.295,0,w*(o.sn||.34),w*.12],[-l*.16,w*.02,w*(o.sn||.34)*1.02,w*.14],[-l*.07,w*.08,w*.58,w*.26],[l*.02,w*.04,w*.6,w*.34],[l*.04,0,.001,.001]],c,10,b);for(const s of[-1,1]){g.ball(w*.17,c,s*w*.30,w*.34,-l*.065,1,1,1.1,7);g.ball(w*.09,0xf2d23a,s*w*.38,w*.38,-l*.08,1,1,1,6);g.ball(w*.05,0x1a1618,s*w*.44,w*.39,-l*.085,.6,1.5,.8,5)}g.ball(w*.09,o.d,0,w*.13,-l*.285,1.6,.7,1,6);if(o.teeth)for(let i=0;i<6;i++)for(const s of[-1,1])g.cyl(w*.05,0,w*.12,0xfbf4e6,s*w*.33,-w*.10,-l*.28+i*l*.026,0,0,3);
 g.part(2);g.loft([[-l*.28,-w*.02,.001,.001],[-l*.275,-w*.02,w*(o.sn||.34)*.95,w*.07],[-l*.06,-w*.02,w*.5,w*.12],[l*.0,0,.001,.001]],b,9);
 g.part(3);g.loft([[-.01,0,.001,.001],[0,0,w*.46,w*.34],[l*.16,0,w*.28,w*.26],[l*.32,.01,w*.10,w*.12],[l*.36,.01,.001,.001]],c,8,b);for(let i=0;i<7;i++)g.cyl(0,w*.10,w*.24,o.d,0,w*(.34-i*.03),l*(.02+i*.045),0,0,4);
 for(let k=0;k<4;k++){const s=k%2?1:-1;g.part(4+k);g.rod([0,0,0],[s*w*.5,-w*.12,-w*.1],w*.17,c,w*.13,6);g.rod([s*w*.5,-w*.12,-w*.1],[s*w*.62,-o.h,-w*.2],w*.13,c,w*.10,6);g.box(w*.34,w*.08,w*.36,o.d,s*w*.66,-o.h,-w*.32)}
 return{g,bones:8,h:o.h,o,pose(R,s){const p=s.ph||0,a=s.go||0,y=s.swim?0:o.h;R.set(0,0,y,0,s.pitch||0,Math.sin(p)*.06*a,s.roll||0);R.set(1,0,w*.06,-l*.27,s.hd||0,(s.hy||0)-Math.sin(p)*.10*a,0,0);R.set(2,0,-w*.12,-l*.28,-(s.jaw||0)*.75+(s.hd||0),(s.hy||0)-Math.sin(p)*.10*a,0,0);R.bones[1].multiply(LZ.makeRotationX((s.jaw||0)*.5));R.set(3,0,0,l*.26,0,Math.sin((s.swim?s.t*3.2:p)+1)*(s.swim?.34:.12+.12*a),0,0);for(let k=0;k<4;k++){const f=k<2,q=k%2?1:-1;R.set(4+k,q*w*.62,-w*.05,f?-l*.17:l*.18,s.swim?-.7:Math.sin(p+(k===0||k===3?0:3.14))*.5*Math.min(a,1),s.swim?q*-.8:0,0,0)}}}}
const LZ=new THREE.Matrix4();
/* sea animals: a body, a tail that beats */
function swimmer(secs,c,b,extra,tail,tz,amp=.4){const g=new Geo();g.part(0);g.loft(secs,c,14,b);extra(g);g.part(1);tail(g);return{g,bones:2,pose(R,s){R.set(0,0,0,0,s.pitch||0,0,s.roll||0);R.set(1,0,0,tz,Math.sin(s.ph||0)*amp,0,0,0)}}}
const fl2=(g,a,b,c,k)=>{g.tri(a,b,c,k);g.tri(c,b,a,k)};
export const ANIMALS={
 gator:()=>lizard({l:3.4,w:.46,h:.30,c:0x4f6a3f,b:0xc9cc8f,d:0x3c5230,teeth:1}),
 biggator:()=>lizard({l:3.4,w:.50,h:.32,c:0x5a6a3a,b:0xd6d49a,d:0x44522e,teeth:1}),
 iguana:()=>lizard({l:1.5,w:.13,h:.16,c:0x7fc04a,b:0xc8e08a,d:0xf08a3a,sn:.5}),
 flamingo:()=>bird({s:.86,w:1.0,c:0xff8fae,b:0xffb0c4,neck:.86,hd:0xff8fae,bill:.24,bw:.06,bc:0x3a2a34,tip:0x3a2a34,leg:1.05,lc:0xff7a9a}),
 spoonbill:()=>bird({s:.8,w:1.0,c:0xffb6cc,b:0xfbf4f2,neck:.5,hd:0xfbf4f2,bill:.42,bw:.05,bc:0xb8b48a,wc:0xff7f9f,leg:.6,lc:0xc84a5a}),
 pelican:()=>{const m=bird({s:1.15,w:1.55,c:0x9a8878,b:0x6f6058,neck:.40,hd:0xfbf4e6,bill:.62,bw:.07,bc:0xe0a85a,tip:0x4a3f3c,leg:.20,lc:0x4a4650});m.g.part(0);m.g.loft([[-1.42,.42,.001,.001],[-1.36,.40,.03,.05],[-1.0,.36,.07,.11],[-.82,.38,.05,.06],[-.8,.38,.001,.001]],0xd98a4a,8);return m},
 egret:()=>bird({s:.95,w:1.2,c:0xfdfaf4,b:0xfdfaf4,neck:.66,hd:0xfdfaf4,bill:.34,bw:.03,bc:0xf2b134,leg:.72,lc:0x2a2834}),
 vulture:()=>bird({s:1.0,w:1.55,c:0x2f2a30,b:0x3a343a,hd:0xc85a5a,bill:.18,tip:0x8a8490,leg:.22,lc:0xb8a8a0}),
 gull:()=>bird({s:.55,w:.9,c:0xfbf8f4,b:0xfbf8f4,wc:0xb9c0cc,hd:0xfbf8f4,bill:.16,tip:0x2a2834,leg:.14,lc:0xf2a03a}),
 rooster:()=>{const m=bird({s:.62,w:.5,c:0xc8522a,b:0x3a2a34,neck:.22,hd:0xf0a030,bill:.10,t:0x1f5a5a,leg:.22,lc:0xf2b134});m.g.part(0);for(let i=0;i<4;i++)m.g.rod([0,.06,.20],[(i-1.5)*.07,.52-Math.abs(i-1.5)*.05,.50+i*.02],.045,[0x1f6a66,0x2a4a8a,0x1f6a66,0xc8522a][i],.015,5);for(let i=0;i<3;i++)m.g.ball(.045,0xe5352f,0,.36+Math.sin(i)*.02,-.46+i*.055,.5,1.3,1,5);return m},
 panther:()=>quad({l:1.3,w:.24,h:.58,c:0xc9a070,b:0xefe0c4,neck:[.26,.20],head:.17,muz:[1.0,.6],ear:'round',nosec:0xf4ead8,tail:.8}),
 armadillo:()=>quad({l:.55,w:.19,h:.13,c:0xb5a596,b:0xd9ccb8,neck:[.16,.02],head:.09,muz:[1.9,.35],earl:1.4,tail:.36}),
 raccoon:()=>quad({l:.6,w:.17,h:.24,c:0x8a8482,b:0x5f5a5c,neck:[.18,.12],head:.13,muz:[1.3,.42],nosec:0xe9e4de,ear:'round',tail:.42}),
 cow:()=>quad({l:1.8,w:.48,h:.78,c:0xd9c0a0,b:0xf0e2cc,neck:[.42,.28],head:.26,muz:[1.5,.62],nosec:0x6a5a54,horn:1,ear:'flop',hump:1,tail:.2}),
 crane:()=>bird({s:1.2,w:1.6,c:0xb5aca4,b:0xc6bdb2,neck:.62,hd:0xd84a3f,bill:.36,bw:.03,bc:0x4a4650,tip:0x5a5660,leg:.85,lc:0x3a3640}),
 manatee:()=>swimmer([[-1.55,-.10,.001,.001],[-1.5,-.12,.20,.20],[-1.15,-.03,.34,.34],[-.6,.02,.58,.52],[.1,.02,.66,.58],[.8,0,.44,.38],[1.15,0,.26,.18]],0x8f8a88,0xa8a29c,g=>{g.ball(.24,0x9f9894,0,-.18,-1.46,1.1,.8,.8,9);for(const s of[-1,1]){g.ball(.035,0x1f1a1e,s*.24,.10,-1.32,1,1,1,5);g.ball(.04,0x4a4444,s*.07,-.08,-1.64,1,.7,1,5);g.push(new THREE.Matrix4().makeTranslation(s*.55,-.22,-.75));g.ball(.30,0x857f7c,s*.16,-.12,.10,.9,.3,1.4,8);g.pop()}for(let i=0;i<3;i++)g.ball(.12,0x6f8a5a,(i-1)*.26,.50-Math.abs(i-1)*.04,-.1+i*.3,1.4,.3,1.6,6)},g=>g.ball(.52,0x857f7c,0,0,.42,1,.12,1,12),1.05,.22),
 dolphin:()=>swimmer([[-1.45,-.06,.001,.001],[-1.42,-.06,.05,.05],[-1.12,-.05,.08,.07],[-1.0,.02,.20,.20],[-.5,.03,.32,.34],[.1,.02,.32,.33],[.8,0,.15,.17],[1.1,0,.07,.09]],0x6f8aa4,0xe6eaec,g=>{fl2(g,[0,.30,-.12],[0,.72,.32],[0,.28,.36],0x5f7a94);for(const s of[-1,1]){g.ball(.028,0x1f1a1e,s*.18,.06,-.98,1,1,1,5);fl2(g,[s*.26,-.08,-.55],[s*.74,-.34,-.12],[s*.28,-.14,-.25],0x5f7a94)}},g=>{for(const s of[-1,1])fl2(g,[0,0,-.06],[s*.52,0,.42],[0,0,.24],0x5f7a94)},1.06,.5),
 turtle:()=>{const g=new Geo();g.part(0);g.loft([[-.62,0,.001,.001],[-.55,.02,.30,.12],[-.1,.06,.52,.24],[.4,.03,.36,.16],[.66,0,.001,.001]],0x7a6a3a,14,0xe8dca8);for(let i=0;i<9;i++)g.ball(.12,[0x9a8444,0x5f5a34][i%2],((i%3)-1)*.24,.21-Math.abs((i%3)-1)*.05,-.32+((i/3)|0)*.28,1,.35,1.1,6);g.ball(.15,0x8a9a5a,0,.04,-.78,.9,.85,1.2,8);for(const s of[-1,1])g.ball(.025,0x1f1a1e,s*.10,.09,-.86,1,1,1,5);g.part(1);fl2(g,[0,0,-.10],[-.72,0,.22],[0,0,.16],0x7a8a4e);g.part(2);fl2(g,[0,0,-.10],[.72,0,.22],[0,0,.16],0x7a8a4e);g.part(3);for(const s of[-1,1])fl2(g,[s*.2,0,.40],[s*.42,0,.72],[s*.12,0,.58],0x7a8a4e);return{g,bones:4,pose(R,s){const f=Math.sin((s.t||0)*1.7)*.5;R.set(0,0,0,0,s.pitch||0,0,s.roll||0);R.set(1,-.36,0,-.32,0,0,-f,0);R.set(2,.36,0,-.32,0,0,f,0);R.set(3,0,0,0,0,0,0,0)}}},

 lab:()=>quad({l:.98,w:.22,h:.54,c:0xe6c07a,b:0xd8ac60,neck:[.26,.28],head:.16,muz:[1.5,.58],ear:'flop',collar:0x355f8c,tail:.40}),
 corgi:()=>quad({l:.72,w:.19,h:.24,c:0xd98242,b:0xfbf4e6,neck:[.2,.22],head:.16,muz:[1.4,.48],nosec:0xfbf4e6,earl:1.3,collar:0x3f9c95,tail:.08}),
 poodle:()=>quad({l:.8,w:.19,h:.52,c:0x4a3a38,b:0x4a3a38,neck:[.2,.32],head:.14,muz:[1.6,.5],ear:'flop',curl:0x5f4b47,collar:0xf4a6b0,tail:.3}),
 osprey:()=>bird({s:.95,w:1.5,c:0x5f4a40,b:0xfbf4e6,hd:0xfbf4e6,t:0xb9a48c,wc:0x6a5548,bc:0x3a3236,tip:0x4a3a34}),
 raven:()=>bird({s:.7,w:.95,c:0x23222c,b:0x2a2934,hd:0x1f1e28,bill:.24,bw:.06,bc:0x23222c,leg:.14,lc:0x23222c}),
 deer:()=>quad({l:1.35,w:.27,h:.88,c:0xb5794a,b:0xe0c39a,neck:[.36,.55],head:.15,muz:[1.7,.5],earl:1.5,ant:.42,rump:0xfbf4e6,tail:.16}),
 fawn:()=>quad({l:1.2,w:.24,h:.82,c:0xc08650,b:0xe8cfa8,neck:[.34,.5],head:.14,muz:[1.7,.5],earl:1.6,rump:0xfbf4e6,tail:.15}),
 pup:()=>quad({l:1.0,w:.22,h:.62,c:0xcfc8be,b:0xb5ada3,neck:[.26,.36],head:.17,muz:[1.35,.62],ear:'flop',earc:0xb5ada3,curl:0xe2dcd2,collar:0xe5574a,tail:.34}),
 heron:()=>bird({s:1.15,w:1.45,c:0x7f98b0,b:0xc3ced6,neck:.55,hd:0xf2f0ea,bill:.45,bw:.035,bc:0xe8a33a,tip:0x3f4f66,leg:.75,lc:0x8a7a55}),
 otter(){return quad({l:.95,w:.17,h:.18,c:0x6b4a38,b:0xb08a6a,neck:[.22,.06],head:.14,muz:[1.15,.6],ear:'round',tail:.6})},
};
