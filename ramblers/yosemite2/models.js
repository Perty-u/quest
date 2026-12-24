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
/* a fat knobby tyre on a black rim */
const mtbWheel=(g,r,hub)=>{const T=0x222127,K2=0x34323b,S=0xc9c6c4;g.torus(r-.056,.047,T,0,0,0,0,1.5708,0,6.2832,30,8);
 for(let i=0;i<30;i++){const a=i/30*6.2832,side=i%2?1:-1;g.box(.040,.030,.044,T,side*.026,Math.cos(a)*(r-.014),Math.sin(a)*(r-.014),a);g.box(.022,.022,.030,T,-side*.043,Math.cos(a)*(r-.040),Math.sin(a)*(r-.040),a)}
 g.torus(r-.110,.017,K2,0,0,0,0,1.5708,0,6.2832,26,5);g.torus(r-.089,.007,0xf2b42a,0,0,0,0,1.5708,0,6.2832,26,4);
 for(let i=0;i<8;i++){const a=i/8*3.1416;g.rod([0,Math.cos(a)*(r-.113),Math.sin(a)*(r-.113)],[0,-Math.cos(a)*(r-.113),-Math.sin(a)*(r-.113)],.006,S,.006,3)}g.cyl(.045,.045,hub*2,K2,0,0,0,0,1.5708,10)};
const wheel=(g,r,w,tyre,rim,sp=8,hub=.05)=>{g.torus(r-.035,.036,tyre,0,0,0,0,1.5708,0,6.2832,22,6);g.torus(r-.075,.013,rim,0,0,0,0,1.5708,0,6.2832,20,4);for(let i=0;i<sp;i++){const a=i/sp*3.1416;g.rod([0,Math.cos(a)*(r-.07),Math.sin(a)*(r-.07)],[0,-Math.cos(a)*(r-.07),-Math.sin(a)*(r-.07)],.006,rim,.006,3)}g.cyl(hub,hub,w,0x3a3a42,0,0,0,0,1.5708,10)};
const tyre=(g,r,w,col=0x2a2730,rim=0xd8d4cf)=>{g.cyl(r,r,w,col,0,0,0,0,1.5708,16);g.cyl(r*.62,r*.62,w+.02,rim,0,0,0,0,1.5708,12);g.cyl(r*.2,r*.2,w+.05,col,0,0,0,0,1.5708,8)};
export const R0={
 /* the orange city e-bike: low step-through hydroformed frame, battery on the down tube, skirt guard, big front basket */
 bus(P=0x2f6b45,T=0xf2ead2){const g=new Geo(),K=0x2a2830,Gl=0x2b4150,Y=0xffcf52;g.part(0);
  g.box(2.7,.95,6.6,P,0,1.12,0);g.box(2.6,.22,6.45,T,0,1.70,0);g.box(2.52,.82,6.3,Gl,0,2.18,.02);
  for(const s of[-1,1])for(let z=-3.12;z<=3.13;z+=1.04)g.box(.12,.86,.14,T,s*1.25,2.18,z);for(const s of[-1,1])g.box(2.56,.86,.12,T,0,2.18,s*3.12);g.box(2.2,.6,.14,Gl,0,2.18,-3.14);
  g.box(2.7,.28,6.6,T,0,2.73,0);g.box(2.3,.2,6.1,T,0,2.96,.1);g.box(1.5,.26,2.0,P,0,3.14,.9);g.box(1.5,.34,.16,K,0,2.95,-3.22);g.box(1.2,.2,.04,Y,0,2.95,-3.32);
  g.box(2.74,.16,6.62,T,0,.74,0);g.box(2.82,.34,.3,K,0,.62,-3.36);g.box(2.82,.34,.3,K,0,.62,3.36);
  for(const s of[-1,1]){g.ball(.2,0xfff2c0,s*.92,1.12,-3.33,1,1,.45,10);g.box(.34,.2,.06,0xd8323a,s*.95,1.15,3.33);g.box(.12,.4,.2,K,s*1.52,2.05,-2.9);g.rod([s*1.34,1.9,-3.1],[s*1.52,2.0,-2.9],.03,K,.03,4)}
  g.box(.9,1.45,.04,Gl,1.37,1.45,-2.05,0,1.5708);for(let i=-1;i<=1;i++)g.box(1.0,.09,.05,K,0,1.02+i*.2,-3.34);
  for(const[k,x,z]of[[1,-1.27,-2.15],[2,1.27,-2.15],[3,-1.27,2.05],[4,1.27,2.05]]){g.part(k);g.cyl(.62,.62,.46,K,0,0,0,0,1.5708,16);g.cyl(.34,.34,.5,0xd8d4cf,0,0,0,0,1.5708,10);g.box(.52,.1,.5,0x8f8a96,0,0,0)}
  return{g,bones:5,anim(R,s){R.set(0,0,0,0);for(const[k,x,z]of[[1,-1.27,-2.15],[2,1.27,-2.15],[3,-1.27,2.05],[4,1.27,2.05]])R.set(k,x,.62,z,-(s.roll||0)/.62,k<3?(s.steer||0):0,0)}}},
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
 skate(){const g=new Geo();g.part(0);const D=0xf2b134;g.quad([-.105,.105,.29],[.105,.105,.29],[.105,.105,-.29],[-.105,.105,-.29],0x2a2730);for(const s of[-1,1]){const z=s*.29,e=s*.42;g.quad(...(s<0?[[-.105,.105,z],[.105,.105,z],[.075,.165,e],[-.075,.165,e]]:[[-.075,.165,e],[.075,.165,e],[.105,.105,z],[-.105,.105,z]]),0x2a2730);g.quad(...(s<0?[[-.075,.15,e],[.075,.15,e],[.105,.088,z],[-.105,.088,z]]:[[-.105,.088,z],[.105,.088,z],[.075,.15,e],[-.075,.15,e]]),D)}g.box(.212,.018,.58,D,0,.093,0);g.box(.10,.004,.40,0xe5574a,0,.083,0);
  for(const z of[-.2,.2]){g.box(.05,.04,.06,0xb8b4b8,0,.07,z);g.rod([-.10,.045,z],[.10,.045,z],.012,0xb8b4b8,.012,5);for(const s of[-1,1])g.cyl(.036,.036,.036,0xfbf4e6,s*.10,.036,z,0,1.5708,10)}return{g,bones:1,anim(R){R.set(0,0,0,0)}}},
 /* a three-wheeled teardrop wearing solar cells */
 solar(){const g=new Geo(),Wt=0xf7f3ea,Gl=0x2b3550,So=0x24406e,So2=0x3f66a0;g.part(0);
  const sec=[[-1.95,.44,.001,.001],[-1.93,.44,.30,.12],[-1.7,.47,.62,.22],[-1.2,.56,.86,.34],[-.5,.66,.92,.43],[.3,.70,.84,.46],[1.1,.70,.62,.42],[1.8,.68,.36,.30],[2.35,.66,.14,.16],[2.5,.66,.001,.001]];
  g.loft(sec.map(s=>[...s,2.4]),Wt,18,0xd9d3c8);
  g.loft([[-1.22,.90,.001,.001],[-1.1,.93,.50,.10],[-.7,1.03,.68,.24],[-.1,1.12,.68,.32],[.5,1.10,.56,.29],[.95,1.03,.40,.18],[1.15,.98,.001,.001]].map(s=>[...s,2.3]),Gl,16);
  /* roof strip and tail panels */
  for(let i=0;i<6;i++){const z=.60+i*.27,w=.40-i*.055,y=1.415-i*.058-.0*(i*i);g.box(w*1.5,.02,.235,i%2?So:So2,0,y-(i>1?.02*i:0),z,.24)}
  for(let i=0;i<4;i++)g.box(.78-i*.08,.02,.21,i%2?So2:So,0,.905-.062*i-(i*i*.008),-1.24-i*.17,-.33-.04*i);
  g.box(.30,.05,.03,0xfff6d0,-.42,.52,-1.80,0,.35);g.box(.30,.05,.03,0xfff6d0,.42,.52,-1.80,0,-.35);g.box(.34,.05,.04,0xe5352f,0,.80,2.16);
  for(const s of[-1,1]){g.rod([s*.80,.42,-1.0],[s*1.16,.40,-1.0],.05,0xd9d3c8,.05,6);g.loft([[-1.52,.40,.001,.001],[-1.44,.40,.09,.17],[-1.05,.42,.14,.33],[-.6,.42,.11,.27],[-.22,.42,.001,.001]].map(q=>[q[0],q[1],q[2],q[3]]),Wt,10).c.length;const n=g.p.length;for(let i=n-3*3*2*10*4;i<n;i+=3)g.p[i]+=s*1.22;g.box(.02,.05,.5,0xf4511e,s*.905,.58,-.3)}
  g.part(1);tyre(g,.30,.13);g.part(2);tyre(g,.31,.16);g.part(3);tyre(g,.30,.13);
  return{g,bones:4,anim(R,s){R.set(0,0,0,0,s.pitch||0,0,s.lean||0);R.set(1,-1.22,.30,-1.0,-s.roll/.3,(s.steer||0));R.set(3,1.22,.30,-1.0,-s.roll/.3,(s.steer||0));R.set(2,0,.31,1.5,-s.roll/.31)}}},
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
 /* RC buggy: long-travel arms, fat pins, a wing */
 rc(){const g=new Geo(),R_=0xe5352f,D=0x2a2834,Y=0xffcf3a;g.part(0);g.box(.34,.05,1.05,D,0,.26,0);g.loft([[-.62,.32,.05,.03],[-.5,.33,.12,.05],[-.15,.42,.16,.12],[.1,.46,.16,.14],[.4,.38,.13,.09],[.55,.36,.05,.04]].map(s=>[...s,2.8]),R_,10);g.box(.2,.09,.22,0x2b3550,0,.52,-.04);g.box(.06,.012,.9,Y,0,.505,0,.05);g.box(.62,.03,.20,Y,0,.70,.60,-.2);for(const s of[-1,1]){g.box(.02,.16,.24,D,s*.31,.68,.60);g.rod([s*.12,.42,.5],[s*.15,.68,.58],.014,D,.014,4)}g.rod([.1,.5,.3],[.16,1.1,.42],.008,D,.004,4);g.ball(.03,Y,.16,1.1,.42,1,1,1,6);
  for(const z of[-.42,.44])for(const s of[-1,1]){g.rod([s*.12,.26,z],[s*.40,.21,z],.025,D,.02,5);g.rod([s*.14,.44,z],[s*.32,.23,z],.03,Y,.022,6)}
  const w=()=>{g.cyl(.21,.21,.19,0x221f28,0,0,0,0,1.5708,12);for(let i=0;i<12;i++){const a=i*.5236;g.box(.18,.035,.05,0x3a3642,0,Math.cos(a)*.215,Math.sin(a)*.215,a)}g.cyl(.11,.11,.20,Y,0,0,0,0,1.5708,8)};for(let k=1;k<5;k++){g.part(k);w()}
  return{g,bones:5,anim(R,s){R.set(0,0,(s.sus||0),0,s.pitch||0,0,s.lean||0);const r=-s.roll/.21;R.set(1,-.47,.21,-.42,r,s.steer||0);R.set(2,.47,.21,-.42,r,s.steer||0);R.set(3,-.47,.21,.44,r);R.set(4,.47,.21,.44,r)}}},
 kiteboard(){const g=new Geo();g.part(0);const c=0xe5574a,n=8;for(let i=0;i<n;i++){const f=t=>{const z=-.72+t*1.44,q=Math.abs(t-.5)*2;return[z,.21*(1-.30*q*q*q*q),.02+.10*q*q*q]},a=f(i/n),b=f((i+1)/n),C=[0xe5574a,0xf2b134,0xfbeee0,0x3f9c95][(i>>1)%4];g.quad([-a[1],a[2]+.03,a[0]],[-b[1],b[2]+.03,b[0]],[b[1],b[2]+.03,b[0]],[a[1],a[2]+.03,a[0]],C);g.quad([a[1],a[2],a[0]],[b[1],b[2],b[0]],[-b[1],b[2],b[0]],[-a[1],a[2],a[0]],0x355f8c)}for(const z of[-.27,.27]){g.box(.17,.03,.26,0x2a2834,0,.07,z);g.torus(.075,.022,0x2a2834,0,.08,z-.02,0,0,0,3.14,8,4)}for(const z of[-.62,.62])for(const s of[-1,1])g.box(.012,.07,.09,0x2a2834,s*.12,.01,z);return{g,bones:1,anim(R){R.set(0,0,0,0)}}},
 foil(){const g=new Geo();g.part(0);const Bd=0xfbf4e6,St=0xe5574a;g.loft([[-.95,.10,.001,.001],[-.9,.09,.14,.03],[-.55,.055,.31,.055],[0,.05,.34,.06],[.5,.05,.31,.055],[.82,.055,.20,.04],[.86,.055,.001,.001]].map(s=>[...s,3]),Bd,14,0xd7cfc4);g.box(.5,.006,.9,0x3a4a5f,0,.112,.05);g.box(.08,.006,1.4,St,0,.114,-.05);
  g.loft([[-.1,0,.02,.02],[-.1,0,.02,.02]],St,4);g.box(.035,1.0,.13,0x2a2834,0,-.46,.18);g.rod([0,-.96,-.22],[0,-.96,.62],.035,0x2a2834,.022,7);
  for(let s of[-1,1])for(let i=0;i<4;i++){const f=t=>[s*t*.62,-.95-.10*t*t,-.14+.16*t*t,.16*(1-t*.62)],a=f(i/4),b=f((i+1)/4),q=[[a[0],a[1]+.012,a[2]-a[3]/2],[b[0],b[1]+.012,b[2]-b[3]/2],[b[0],b[1],b[2]+b[3]/2],[a[0],a[1],a[2]+a[3]/2]];g.quad(...(s>0?q:[...q].reverse()),St);g.quad(...(s>0?[...q].reverse():q),0xb8432f)}g.box(.44,.014,.08,0x2a2834,0,-.95,.58);return{g,bones:1,anim(R){R.set(0,0,0,0)}}},
 swan(){const g=new Geo(),S=0xfcf8f0;g.part(0);g.loft([[-1.25,.42,.001,.001],[-1.15,.40,.35,.22],[-.6,.42,.72,.42],[.2,.44,.80,.46],[.9,.50,.55,.40],[1.35,.72,.25,.22],[1.6,.95,.001,.001]],S,16,0xd9d2c6);
  g.box(.9,.5,.9,0x3f9c95,0,.78,.15);g.box(.8,.12,.5,0xe5574a,0,.92,.30);g.box(.8,.5,.10,0xe5574a,0,1.15,.55,-.2);
  for(const s of[-1,1])g.loft([[-.5,.72,.001,.001],[-.35,.76,.10,.22],[.3,.86,.13,.34],[.95,1.0,.09,.24],[1.35,1.18,.001,.001]].map(q=>q),0xf3ede1,10);
  const n=g.p.length/9,per=10*4*2;for(let k=0;k<2;k++){const s=k?1:-1,a=(n-per*(2-k))*9;for(let i=a;i<a+per*9;i+=3)g.p[i]+=s*.74}
  const nk=[[0,.55,-1.0],[0,.95,-1.32],[0,1.4,-1.30],[0,1.8,-1.08],[0,2.1,-1.12],[0,2.22,-1.34]];for(let i=1;i<nk.length;i++)g.cap(nk[i-1],nk[i],.15-.012*i,S,9);g.ball(.17,S,0,2.22,-1.38,.9,.95,1.2,10);g.rod([0,2.18,-1.52],[0,2.10,-1.78],.075,0xf4801e,.03,7);g.ball(.06,0x2a2430,0,2.25,-1.54,1.2,.8,.7,6);for(const s of[-1,1])g.ball(.024,0x2a2430,s*.135,2.28,-1.44,1,1,1,6);
  return{g,bones:1,anim(R){R.set(0,0,0,0)}}},
};
/* the big soft wings */
export function kiteGeo(cols=[0xe5574a,0xf2b134,0xfbeee0,0x3f9c95]){const g=new Geo();g.part(0);const n=12,span=5.2,f=t=>{const a=(t-.5)*2.5;return{x:Math.sin(a)*span/1.9,y:Math.cos(a)*span/1.9-span/1.9,ch:1.75*(1-Math.pow(Math.abs(t-.5)*2,2.4)*.72)}};for(let i=0;i<n;i++){const a=f(i/n),b=f((i+1)/n),C=cols[Math.min(i,n-1-i)%cols.length|0],q=[[a.x,a.y,-a.ch*.45],[b.x,b.y,-b.ch*.45],[b.x*.985,b.y-.14*b.ch,b.ch*.55],[a.x*.985,a.y-.14*a.ch,a.ch*.55]];const m=[q[0].map((v,k)=>(v+q[3][k])/2),q[1].map((v,k)=>(v+q[2][k])/2)];m[0][1]+=.16*a.ch;m[1][1]+=.16*b.ch;g.quad(q[0],m[0],m[1],q[1],C);g.quad(m[0],q[3],q[2],m[1],C);g.quad(q[1],m[1],m[0],q[0],C);g.quad(m[1],q[2],q[3],m[0],C);g.rod(q[0],q[1],.11,0x2b3550,.11,7);if(i%3===1)g.rod(q[1],q[2],.055,0x2b3550,.03,5)}return g}
export function wingGeo(){const g=new Geo();g.part(0);const n=10,span=3.9,f=t=>{const s=(t-.5)*2;return{x:s*span/2,y:-.42*s*s,z:.75*s*s-.5,ch:1.35*(1-Math.pow(Math.abs(s),2.2)*.85)}};for(let i=0;i<n;i++){const a=f(i/n),b=f((i+1)/n),C=[0x3f9c95,0xfbeee0,0xf2b134,0xe5574a,0xe5574a][Math.min(i,n-1-i)],q=[[a.x,a.y,a.z],[b.x,b.y,b.z],[b.x*.93,b.y-.04,b.z+b.ch],[a.x*.93,a.y-.04,a.z+a.ch]],m=[q[0].map((v,k)=>(v+q[3][k])/2),q[1].map((v,k)=>(v+q[2][k])/2)];m[0][1]+=.14*a.ch;m[1][1]+=.14*b.ch;g.quad(q[0],m[0],m[1],q[1],C);g.quad(m[0],q[3],q[2],m[1],C);g.quad(q[1],m[1],m[0],q[0],C);g.quad(m[1],q[2],q[3],m[0],C);g.rod(q[0],q[1],.10,0x2b3550,.10,7)}g.rod([0,0,-.5],[0,-.10,.95],.07,0x2b3550,.05,7);g.rod([0,-.16,-.12],[0,-.20,.55],.02,0x1f1d25,.02,5);return g}
/* the parachute. The origin is where it clips to your harness, so however it swings the lines stay on you */
export const LINES=5.6;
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
 elk:()=>quad({l:2.1,w:.42,h:1.25,c:0xb98a5a,b:0x9c6f45,neck:[.62,.62],head:.21,muz:[1.7,.55],neckc:0x6b4530,ant:1.35,rump:0xecd9b4,legc:0x6b4530,earl:1.2,tail:.12}),
 deer:()=>quad({l:1.35,w:.27,h:.88,c:0xb5794a,b:0xe0c39a,neck:[.36,.55],head:.15,muz:[1.7,.5],earl:1.5,ant:.42,rump:0xfbf4e6,tail:.16}),
 fawn:()=>quad({l:1.2,w:.24,h:.82,c:0xc08650,b:0xe8cfa8,neck:[.34,.5],head:.14,muz:[1.7,.5],earl:1.6,rump:0xfbf4e6,tail:.15}),
 bear:()=>quad({l:1.7,w:.52,h:.72,c:0x2f2830,b:0x2a232b,neck:[.42,.12],head:.32,muz:[1.35,.5],ear:'round',nosec:0xa9785a,tail:.08,hump:1}),
 goat:()=>quad({l:1.25,w:.38,h:.72,c:0xf8f4ea,b:0xe6ddcc,neck:[.34,.32],head:.18,muz:[1.6,.5],horn:1,earl:1,tail:.12,legc:0xefe8da,hoof:0x3a3236}),
 marmot:()=>quad({l:.62,w:.19,h:.18,c:0xa9794f,b:0xc79a63,neck:[.14,.06],head:.13,muz:[1.1,.6],ear:'round',tail:.26}),
 beaver:()=>quad({l:.85,w:.27,h:.18,c:0x7a4f35,b:0x8d6343,neck:[.2,.06],head:.18,muz:[1.05,.62],ear:'round',tail:.5}),
 pup:()=>quad({l:1.0,w:.22,h:.62,c:0xcfc8be,b:0xb5ada3,neck:[.26,.36],head:.17,muz:[1.35,.62],ear:'flop',earc:0xb5ada3,curl:0xe2dcd2,collar:0xe5574a,tail:.34}),
 lab:()=>quad({l:.98,w:.22,h:.54,c:0xe6c07a,b:0xd8ac60,neck:[.26,.28],head:.16,muz:[1.5,.58],ear:'flop',collar:0x355f8c,tail:.40,mud:1}),
 husky:()=>quad({l:.98,w:.22,h:.56,c:0x5f6a7c,b:0xf4efe6,neck:[.26,.30],head:.17,muz:[1.4,.5],nosec:0xf4efe6,earl:1,collar:0xf2b134,tail:.36,mud:1}),
 corgi:()=>quad({l:.72,w:.19,h:.24,c:0xd98242,b:0xfbf4e6,neck:[.2,.22],head:.16,muz:[1.4,.48],nosec:0xfbf4e6,earl:1.3,collar:0x3f9c95,tail:.08,mud:1}),
 poodle:()=>quad({l:.8,w:.19,h:.52,c:0x4a3a38,b:0x4a3a38,neck:[.2,.32],head:.14,muz:[1.6,.5],ear:'flop',curl:0x5f4b47,collar:0xf4a6b0,tail:.3,mud:1}),
 eagle:()=>bird({s:1.15,w:1.7,c:0x4a3830,b:0x3f2f29,hd:0xfbf7ee,t:0xfbf7ee,bill:.24,bw:.055,tip:0x3a2b26}),
 osprey:()=>bird({s:.95,w:1.5,c:0x5f4a40,b:0xfbf4e6,hd:0xfbf4e6,t:0xb9a48c,wc:0x6a5548,bc:0x3a3236,tip:0x4a3a34}),
 heron:()=>bird({s:1.15,w:1.45,c:0x7f98b0,b:0xc3ced6,neck:.55,hd:0xf2f0ea,bill:.45,bw:.035,bc:0xe8a33a,tip:0x3f4f66,leg:.75,lc:0x8a7a55}),
 puffin:()=>bird({s:.55,w:.55,c:0x2a2834,b:0x3a3642,hd:0xfbf4e6,bill:.28,bw:.09,bc:0xf4601e,leg:.14,lc:0xf4801e}),
 goose:()=>bird({s:.95,w:1.05,c:0x9a8468,b:0xe6dac4,neck:.42,hd:0x2a2630,bc:0x2a2630,t:0x3a3236,leg:.26,lc:0x3a3236}),
 /* white sturgeon: a living fossil, armoured with bony plates */
 sturgeon(){const g=new Geo(),c=0x7f8a8c,b=0xe6e1d4;g.part(0);g.loft([[-2.6,-.05,.001,.001],[-2.55,-.05,.07,.04],[-2.1,.0,.22,.13],[-1.6,.04,.40,.30],[-.8,.06,.50,.42],[.2,.05,.46,.40]].concat([[.9,.04,.34,.31]]),c,14,b);for(let i=0;i<8;i++){const z=-1.4+i*.31;g.cyl(0,.12,.18,0xb9bdb6,0,.38+.08*Math.sin((i+1)*.4),z,-.2,0,4)}for(const s of[-1,1])for(let i=0;i<9;i++)g.ball(.085,0xc9ccc2,s*(.42+.07*Math.sin(i*.4)),.05,-1.4+i*.27,.35,.8,1.2,5);
  for(const s of[-1,1]){g.rod([s*.07,-.06,-2.1],[s*.09,-.30,-2.2],.014,b,.008,4);g.quad([s*.36,-.12,-1.3],[s*1.0,-.26,-.75],[s*.9,-.24,-.65],[s*.38,-.12,-.8],0x6f7a7c);g.quad([s*.38,-.12,-.8],[s*.9,-.24,-.65],[s*1.0,-.26,-.75],[s*.36,-.12,-1.3],0x6f7a7c);g.ball(.03,0x1f181c,s*.24,.10,-1.95,1,1,1,5)}
  g.part(1);g.loft([[0,.03,.34,.31],[.7,.05,.20,.20],[1.4,.10,.09,.10]],c,12,b);g.quad([0,.18,.35],[0,.62,.85],[0,.55,1.0],[0,.18,.9],0x6f7a7c);g.quad([0,.18,.9],[0,.55,1.0],[0,.62,.85],[0,.18,.35],0x6f7a7c);g.part(2);const T=(a,b_,e)=>{g.tri(a,b_,e,0x6f7a7c);g.tri(e,b_,a,0x6f7a7c)};g.rod([0,0,0],[0,.75,.95],.09,c,.02,6);T([0,0,-.05],[0,.8,1.0],[0,.1,.4]);T([0,.05,0],[0,-.42,.42],[0,.12,.35]);
  return{g,bones:3,pose(R,s){const w=Math.sin(s.ph);R.set(0,0,0,0,s.pitch||0,w*.06,s.roll||0);R.set(1,0,0,.88,0,Math.sin(s.ph-.9)*.24,0,0);R.set(2,0,.1,1.35,0,Math.sin(s.ph-1.7)*.38,0,1)}}},
 salmon(){const g=new Geo(),c=0xd9604a;g.part(0);g.loft([[-.55,0,.001,.001],[-.5,0,.05,.07],[-.25,0,.10,.17],[.15,0,.09,.15],[.4,0,.04,.07]],c,9,0xf3c9b0);g.ball(.09,0x5f7a5a,0,0,-.45,.7,.9,1.2,7);g.tri([0,.12,-.1],[0,.30,.05],[0,.12,.12],0x8a3f35);g.tri([0,.12,.12],[0,.30,.05],[0,.12,-.1],0x8a3f35);g.part(1);g.quad([0,.05,0],[0,.20,.26],[0,-.20,.26],[0,-.05,0],0x8a3f35);g.quad([0,-.05,0],[0,-.20,.26],[0,.20,.26],[0,.05,0],0x8a3f35);return{g,bones:2,pose(R,s){R.set(0,0,0,0,s.pitch||0,Math.sin(s.ph)*.2,s.roll||0);R.set(1,0,0,.38,0,Math.sin(s.ph-1)*.6,0,0)}}},
 whale(){const g=new Geo(),c=0x6f7f8c,b=0x9aa7ae;g.part(0);g.loft([[-6.2,-.2,.001,.001],[-6.0,-.2,.55,.45],[-5,-.05,1.15,.95],[-3.4,.1,1.65,1.45],[-1.2,.15,1.85,1.65],[1.2,.15,1.5,1.35],[2.8,.1,.95,.90]],c,16,b);const r=rng(6);for(let i=0;i<46;i++){const z=-5.4+r()*7.6,a=.3+r()*2.5,w=lerp(1.75,1.0,Math.abs(z+1)/5);g.ball(.10+r()*.15,r()<.6?0xd9ddd6:0xb9c0bd,Math.cos(a)*w,.1+Math.sin(a)*w*.9,z,1,.4,1,5)}for(let i=0;i<6;i++)g.ball(.22,c,0,1.55-i*.14,1.2+i*.35,.5,.6,1,6);
  for(const s of[-1,1]){g.quad([s*1.3,-.5,-3.6],[s*2.9,-1.2,-2.2],[s*2.5,-1.2,-1.8],[s*1.4,-.5,-2.7],c);g.quad([s*1.4,-.5,-2.7],[s*2.5,-1.2,-1.8],[s*2.9,-1.2,-2.2],[s*1.3,-.5,-3.6],c);g.ball(.09,0x1f1a20,s*1.35,-.15,-4.6,1,1,1,6);g.rod([s*.5,-.35,-6.0],[s*1.45,-.25,-4.4],.06,0x4a5a68,.05,5)}
  g.part(1);g.loft([[0,.1,.95,.90],[1.6,.1,.45,.42],[2.6,.1,.22,.20]],c,12,b);g.part(2);for(const s of[-1,1]){g.quad([0,0,-.3],[s*2.0,.1,.55],[s*1.5,.1,1.0],[0,0,.55],c);g.quad([0,0,.55],[s*1.5,.1,1.0],[s*2.0,.1,.55],[0,0,-.3],c)}
  return{g,bones:3,pose(R,s){R.set(0,0,0,0,(s.pitch||0)+Math.sin(s.ph)*.05,0,s.roll||0);R.set(1,0,0,2.75,Math.sin(s.ph-.8)*.2,0,0,0);R.set(2,0,.1,2.6,Math.sin(s.ph-1.6)*.35,0,0,1)}}},
 orca(){const g=new Geo(),c=0x23222c,b=0xfbf7ee;g.part(0);g.loft([[-2.9,0,.001,.001],[-2.8,0,.30,.28],[-2,.05,.72,.66],[-.6,.08,.92,.85],[.8,.06,.70,.66],[1.7,.04,.40,.40]],c,14,b);for(const s of[-1,1]){g.ball(.24,b,s*.60,.28,-1.95,.35,.6,1.5,7);g.quad([s*.7,-.35,-1.4],[s*1.6,-.75,-.7],[s*1.2,-.75,-.4],[s*.7,-.35,-.7],c);g.quad([s*.7,-.35,-.7],[s*1.2,-.75,-.4],[s*1.6,-.75,-.7],[s*.7,-.35,-1.4],c)}g.quad([0,.85,-.5],[0,2.2,.25],[0,2.1,.45],[0,.85,.5],c);g.quad([0,.85,.5],[0,2.1,.45],[0,2.2,.25],[0,.85,-.5],c);g.part(1);g.loft([[0,.04,.40,.40],[1.2,.04,.14,.14]],c,10,b);g.part(2);for(const s of[-1,1]){g.quad([0,0,-.2],[s*.95,0,.35],[s*.7,0,.6],[0,0,.3],c);g.quad([0,0,.3],[s*.7,0,.6],[s*.95,0,.35],[0,0,-.2],c)}return{g,bones:3,pose(R,s){R.set(0,0,0,0,(s.pitch||0)+Math.sin(s.ph)*.06,0,s.roll||0);R.set(1,0,0,1.68,Math.sin(s.ph-.8)*.22,0,0,0);R.set(2,0,.04,1.15,Math.sin(s.ph-1.6)*.4,0,0,1)}}},
 sealion(){const g=new Geo(),c=0x7a5540;g.part(0);g.loft([[-.9,.55,.30,.32],[-.4,.40,.42,.40],[.3,.26,.36,.27],[.9,.14,.18,.13],[1.3,.10,.05,.05]],c,12,0x9a7255);for(const s of[-1,1]){g.quad([s*.30,.35,-.7],[s*.85,.03,-.6],[s*.75,.03,-.2],[s*.3,.3,-.35],0x5f4030);g.quad([s*.3,.3,-.35],[s*.75,.03,-.2],[s*.85,.03,-.6],[s*.30,.35,-.7],0x5f4030);g.quad([0,.1,1.2],[s*.32,.05,1.55],[s*.12,.05,1.65],[0,.1,1.3],0x5f4030)}g.part(1);g.rod([0,-.1,.12],[0,.55,-.18],.28,c,.17,9);g.ball(.18,c,0,.62,-.22,.9,.9,1.1,9);g.rod([0,.60,-.3],[0,.57,-.50],.11,c,.08,7);g.ball(.03,0x1f181c,0,.60,-.57,1.3,1,1,5);for(const s of[-1,1])g.ball(.025,0x1f181c,s*.13,.68,-.32,1,1,1,5);return{g,bones:2,pose(R,s){R.set(0,0,0,0);R.set(1,0,.62,-.85,(s.hd||0),s.hy||0,0,0)}}},
 slug(){const g=new Geo();g.part(0);g.loft([[-.55,.10,.001,.001],[-.5,.11,.07,.07],[-.2,.13,.13,.13],[.2,.12,.12,.12],[.55,.07,.05,.05],[.62,.05,.001,.001]],0xf0cc3a,10,0xd9ad25);for(let i=0;i<7;i++)g.ball(.035,0x5a4a22,(i%2-.5)*.12,.23-Math.abs(i-3)*.012,-.3+i*.11,1,.4,1.2,5);for(const s of[-1,1]){g.rod([s*.04,.15,-.46],[s*.08,.30,-.56],.014,0xf0cc3a,.01,4);g.ball(.022,0x3a3020,s*.08,.31,-.56,1,1,1,5)}return{g,bones:1,pose(R,s){R.set(0,0,0,0);R.bones[0].scale(v3(1,1,1+.12*Math.sin(s.ph)))}}},
 otter(){return quad({l:.95,w:.17,h:.18,c:0x6b4a38,b:0xb08a6a,neck:[.22,.06],head:.14,muz:[1.15,.6],ear:'round',tail:.6})},
};
