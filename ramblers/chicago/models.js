/* People, rides and animals. Every model is one jointed mesh, nose toward -z, feet at y 0 */
import{THREE,Geo,Rig,joint,rgb}from'./engine.js';
import{clamp,lerp,sm,noise,rng}from'./layout.js';
const v3=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
export const ghost={value:new THREE.Color(0xffe9b0)};
/* ================= people ================= */
export const SKINS={
 city:{n:'City',coat:0x3f5f8f,coat2:0x2a4166,pants:0x4a4a52,skin:0xe0a882,hair:0x5a3d2e,shoe:0xf4ead6,sole:0xb98a5a,beard:1,shades:0},
 trail:{n:'Trail',coat:0x2f8f86,coat2:0xf2b134,pants:0x3a3f4a,skin:0xe0a882,hair:0x5a3d2e,shoe:0x3a3f4a,sole:0xf2b134,hat:'lid',hatc:0xf4f0e4,beard:1,shades:1},
 sand:{n:'Sand',coat:0xf4efe2,coat2:0x2f6f9c,pants:0x2f6f9c,skin:0xe0a882,hair:0x5a3d2e,shoe:0x2a2834,sole:0xf4efe2,hat:'full',hatc:0xf4efe2,beard:1},
 lake:{n:'Lake',coat:0x24405c,coat2:0x58c4c4,pants:0x24405c,skin:0xe0a882,hair:0x5a3d2e,shoe:0x24405c,sole:0x58c4c4,beard:1,pfd:0xf28a5a,shades:1},
 captain:{n:'Captain',coat:0xfbf6ea,coat2:0x24324f,pants:0x24324f,skin:0xe0a882,hair:0x5a3d2e,shoe:0xc79a63,sole:0xfbf6ea,hat:'captain',hatc:0xfdfaf0,beard:1,shades:1},
 cabin:{n:'Cabin',coat:0x3f7a52,coat2:0x24402f,pants:0x4f5f7a,skin:0xe0a882,hair:0x5a3d2e,shoe:0xb98a5a,sole:0x5a4030,hat:'bucket',hatc:0xe6d6ae,beard:1},
 flyer:{n:'Flyer',coat:0x7a4a2c,coat2:0x57331d,pants:0x3f4a3c,skin:0xe0a882,hair:0x5a3d2e,shoe:0x5a3826,sole:0x2a2430,hat:'cans',beard:1,shades:1},
 show:{n:'Show',coat:0xf0e6cc,coat2:0x7f9a5a,pants:0x34507a,skin:0xe0a882,hair:0x5a3d2e,shoe:0xf4ead6,sole:0x7f9a5a,beard:1,tee:1},
 slugger:{n:'Slugger',coat:0xfbf6e8,coat2:0x1f3358,pants:0xfbf6e8,skin:0xe0a882,hair:0x5a3d2e,shoe:0x1f1d26,sole:0xfbf6e8,hat:'cap',hatc:0x1f3358,beard:1},
 snow:{n:'Snow',coat:0xd99a2b,coat2:0x2f5a46,pants:0x3a4152,skin:0xe0a882,hair:0x5a3d2e,shoe:0x8a5a38,sole:0x3a2a24,hat:'flap',hatc:0x2f5a46,beard:1,puff:1},
 peter:{n:'You',coat:0xf0a92b,coat2:0xd98a1e,pants:0x2f3e5c,skin:0xe0a882,hair:0x5a3d2e,shoe:0xf4ead6,sole:0xc8412f,hat:'beanie',hatc:0xc8412f,beard:1},
 squatch:{n:'Sasquatch',coat:0x7a4f35,coat2:0x67412c,pants:0x6d4630,skin:0xb98a6a,hair:0x5a3826,shoe:0x5a3826,sole:0xb98a6a,fur:1,big:1.28},
 nana:{n:'Nana Rose',coat:0x8a4a8f,coat2:0x74397a,pants:0xf0c3cf,skin:0xe8b797,hair:0xeeeaf0,shoe:0xfbf6ee,sole:0xe5574a,hat:'bun',skirt:0xd9607a,pearls:1},
 salt:{n:'Old Salt',coat:0xffcf3a,coat2:0xe8b422,pants:0xffcf3a,skin:0xd79b78,hair:0xf5f2ec,shoe:0x2f3a44,sole:0x1f2830,hat:'sou',hatc:0xffcf3a,beard:2},
 astro:{n:'Lost Astronaut',coat:0xf6f4ef,coat2:0xe0dfe4,pants:0xf6f4ef,skin:0xe0a882,hair:0x4a4452,shoe:0xd9d5da,sole:0xe5574a,hat:'dome',pack:1},
 santa:{n:'Santa',coat:0xc8242b,coat2:0xfbf6ee,pants:0xc8242b,skin:0xe8b797,hair:0xf7f4ee,shoe:0x2a2430,sole:0x1f1a22,hat:'beanie',hatc:0xc8242b,beard:2},
 star0:{n:'',coat:0x5f8a3a,coat2:0xd9c27a,pants:0xe8b797,skin:0xe8b797,hair:0xb8683a,shoe:0x7a5a3a,sole:0x5a4030,gown:[0x6f9a48,0x86ad58,0x557a38]},
 star1:{n:'',coat:0x3f7a4a,coat2:0xbfe0a0,pants:0xe8b797,skin:0xe8b797,hair:0xb8683a,shoe:0x7a5a3a,sole:0x5a4030,gown:[0x4b8a56,0x6aa66a,0x35683f]},
 star2:{n:'',coat:0x8fa67a,coat2:0xf4efdc,pants:0xe8b797,skin:0xe8b797,hair:0xb8683a,shoe:0x7a5a3a,sole:0x5a4030,gown:[0xa3b98a,0xc3d2a8,0x7f9668]},
 star3:{n:'',coat:0x2f6a4c,coat2:0xffe08a,pants:0xe8b797,skin:0xe8b797,hair:0xb8683a,shoe:0x7a5a3a,sole:0x5a4030,gown:[0x2f7a56,0x58a070,0x255a42]},
 star4:{n:'',coat:0x4f8a80,coat2:0xdcefe0,pants:0xe8b797,skin:0xe8b797,hair:0xb8683a,shoe:0x7a5a3a,sole:0x5a4030,gown:[0x5f9c8c,0x84b8a4,0x43786e]},
 dance:{n:'',coat:0x6b5a3a,coat2:0xc9b47a,pants:0x4a4030,skin:0x9a6a4a,hair:0x1f1a1e,shoe:0x5a4030,sole:0x3a2c22,gown:[0x7d7a4a,0x99935c,0x5f5f3a],slim:1},
 gbk:{n:'',coat:0x1f4d36,coat2:0xf2b632,pants:0xf2b632,skin:0xe0a882,hair:0x2a2226,shoe:0x1f1d26,sole:0xfbf6ee,hat:'full',hatc:0xf2b632},
 gbk2:{n:'',coat:0x1f4d36,coat2:0xf2b632,pants:0xf2b632,skin:0x8a5a3f,hair:0x2a2226,shoe:0x1f1d26,sole:0xfbf6ee,hat:'full',hatc:0xf2b632},
 gbk3:{n:'',coat:0x1f4d36,coat2:0xf2b632,pants:0xf2b632,skin:0xc78a63,hair:0x2a2226,shoe:0x1f1d26,sole:0xfbf6ee,hat:'full',hatc:0xf2b632},
 opp:{n:'',coat:0xf4f1ea,coat2:0x2a3a6a,pants:0x2a3a6a,skin:0xe8b797,hair:0x2a2226,shoe:0x1f1d26,sole:0xfbf6ee,hat:'full',hatc:0x2a3a6a},
 opp2:{n:'',coat:0xf4f1ea,coat2:0x2a3a6a,pants:0x2a3a6a,skin:0x9a6a4a,hair:0x2a2226,shoe:0x1f1d26,sole:0xfbf6ee,hat:'full',hatc:0x2a3a6a},
 opp3:{n:'',coat:0xf4f1ea,coat2:0x2a3a6a,pants:0x2a3a6a,skin:0xc78a63,hair:0x2a2226,shoe:0x1f1d26,sole:0xfbf6ee,hat:'full',hatc:0x2a3a6a},
 xclions:{n:'',coat:0x17171a,coat2:0xd0262c,pants:0x17171a,skin:0xe0a882,hair:0x3a2519,shoe:0x8c8a84,sole:0xd8d4c8,kit:'LIONS'},
 xchawks:{n:'',coat:0x2f63b5,coat2:0xfbf6ea,pants:0x1d2743,skin:0x8a5a3f,hair:0x2a2226,shoe:0xfbf6ee,sole:0xd8d4c8,kit:'HAWKS'},
 xcowls:{n:'',coat:0x6b3fa0,coat2:0xf2b632,pants:0x2a2438,skin:0xe8b797,hair:0x8d6b48,shoe:0xfbf6ee,sole:0xd8d4c8,kit:'OWLS'},
 xcelks:{n:'',coat:0x2f7a4a,coat2:0xfbf6ea,pants:0xfbf6ea,skin:0xc78a63,hair:0x2a2226,shoe:0x2a2834,sole:0xd8d4c8,kit:'ELKS'},
 xcrams:{n:'',coat:0xf4f1ea,coat2:0x8c2430,pants:0x8c2430,skin:0xe0a882,hair:0xb98d5f,shoe:0x8c2430,sole:0xd8d4c8,kit:'RAMS'},
 xcwolves:{n:'',coat:0x8a8f98,coat2:0x1f1d26,pants:0x1f1d26,skin:0x9a6a4a,hair:0x191513,shoe:0xf28a3a,sole:0xd8d4c8,kit:'WOLVES'},
 xcotters:{n:'',coat:0xf28a3a,coat2:0x17405c,pants:0x17405c,skin:0xe8b08c,hair:0xc8643a,shoe:0xfbf6ee,sole:0xd8d4c8,kit:'OTTERS'},
 xctoads:{n:'',coat:0xf2d23a,coat2:0x2f5a46,pants:0x2f5a46,skin:0xe0a882,hair:0x231815,shoe:0x2f5a46,sole:0xd8d4c8,kit:'TOADS'},
 louie:{n:'',coat:0xf2b632,coat2:0x1f3358,pants:0x1f3358,skin:0xe8b08c,hair:0xc8643a,shoe:0xfbf6ee,sole:0xe5352f,hat:'bucket',hatc:0xfbf6ee,beard:2},
 pitch:{n:'',coat:0xfbf6e8,coat2:0x1f3358,pants:0xfbf6e8,skin:0xc78a63,hair:0x2a2226,shoe:0x1f1d26,sole:0x2a2834,hat:'beanie',hatc:0x1f3358},
 cond:{n:'',coat:0x24222b,coat2:0xfbf6ee,pants:0x24222b,skin:0xd79b78,hair:0xe9e6ee,shoe:0x1f1d26,sole:0x2a2834},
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
 /* a long skirt of leaves on its own bone, so it can swing, and a garland */
 if(s.gown){const G=s.gown,n=18,rows=7,wd=s.slim?.72:1;g.part(10);for(let j=0;j<rows;j++){const t0=j/rows,t1=(j+1)/rows,R_=t=>(.165+.36*Math.pow(t,1.25))*wd,Yy=t=>.06-t*.93;for(let i=0;i<n;i++){const f=(k,t)=>{const a=k/n*6.2832,w=1+.10*t*Math.sin(k*2.09);return[Math.cos(a)*R_(t)*w,Yy(t)-(t>=1?.05*(k%2):0),Math.sin(a)*R_(t)*w]};const p=f(i,t0),q=f(i+1,t0),u=f(i+1,t1),v=f(i,t1),N=[Math.cos((i+.5)/n*6.2832),.35,Math.sin((i+.5)/n*6.2832)],c=G[(i+j*2)%3];g.quad(p,q,u,v,c,N);g.quad(v,u,q,p,G[2],[-N[0],.1,-N[2]]);if((i+j)%2===0&&j){const m=[(p[0]+q[0])/2,(p[1]+q[1])/2,(p[2]+q[2])/2],e=.16,o=1.12+.05*t0;g.tri([m[0]*1.02,m[1]+.02,m[2]*1.02],[q[0]*o,p[1]-.09,q[2]*o],[m[0]*o*1.03,p[1]-e-.06,m[2]*o*1.03],G[(i+j)%2?0:1],N);g.tri([m[0]*1.02,m[1]+.02,m[2]*1.02],[m[0]*o*1.03,p[1]-e-.06,m[2]*o*1.03],[p[0]*o,p[1]-.09,p[2]*o],G[1],N)}}}
  g.part(0);for(let i=0;i<12;i++){const a=i*.5236;g.ball(.036,[G[1],s.coat2,G[0]][i%3],Math.cos(a)*.185,.02+.02*Math.sin(a*3),Math.sin(a)*.14,1.3,.8,1.3,5)}for(let i=0;i<7;i++)g.ball(.034,[G[0],s.coat2,G[1]][i%3],-.14+i*.045,.50-i*.065,-.135-.01*Math.sin(i),1.2,.9,.8,5)}
 if(s.pfd){g.push(new THREE.Matrix4().makeRotationX(Math.PI/2));g.loft([[-.06,0,.001,.001],[-.07,0,.20,.15],[-.30,.0,.205,.162],[-.47,.0,.185,.15],[-.50,0,.001,.001]].map(q=>[...q,2.8]),s.pfd,14);g.pop();for(const y of[.15,.30])g.box(.42,.022,.33,0x2a2834,0,y,0);g.box(.012,.38,.33,0x2a2834,0,.27,0)}
 if(s.puff)for(let i=0;i<4;i++)g.torus(.178+.01*(i%2),.042,s.coat,0,.05+i*.125,0,1.5708,0,0,6.283,16,7);
 if(s.pearls)for(let i=0;i<9;i++){const a=i/8*3.14;g.ball(.02,0xffffff,-Math.cos(a)*.11,.545-Math.sin(a)*.05,-.10-Math.sin(a)*.03,1,1,1,5)}
 if(s.pack){g.box(.30,.42,.17,0xe0dfe4,0,.32,.20);g.box(.18,.10,.04,0xe5574a,0,.40,.295);g.box(.14,.09,.03,0x355f8c,0,.33,-.15)}
  if(s.kit){const F={L:'100100100100111',I:'111010010010111',O:'111101101101111',N:'110101101101101',S:'111100111001111',H:'101101111101101',A:'010101111101101',W:'101101111111101',K:'101101110101101',E:'111100110100111',R:'110101110101101',M:'101111111101101',T:'111010010010010',D:'110101101101110',V:'101101101101010'};
  g.push(new THREE.Matrix4().makeRotationX(Math.PI/2));g.loft([[-.29,0,.001,.001],[-.291,0,.19,.138],[-.38,.008,.212,.147],[-.43,.008,.210,.141],[-.431,.008,.001,.001]],s.coat2,12);g.pop();
  const w=s.kit,u=w.length>5?.0115:.0135,W=w.length*4*u-u,ink=s.coat2===0xfbf6ea||s.coat2===0xf2b632?0x1f1d26:0xfbf6ea;
  for(const side of[-1,1])[...w].forEach((c,n)=>{for(let k=0;k<15;k++)if(F[c][k]==='1'){const x=-W/2+n*4*u+(k%3)*u+u/2,y=.395-(k/3|0)*u,X=side>0?x:-x;g.box(u,u,.012,ink,X,y,side*(.149*Math.sqrt(1-(X/.214)**2)+.003))}})}
 /* head */
 g.part(1);g.cyl(.052,.058,.11,s.skin,0,.03,0,0,0,8);
 g.push(new THREE.Matrix4().makeRotationX(Math.PI/2));g.loft([[-.055,-.02,.02,.03],[-.075,-.028,.062,.075],[-.13,-.012,.092,.108],[-.20,0,.101,.118],[-.27,.004,.092,.108],[-.315,.006,.055,.07],[-.33,.006,.001,.001]],s.skin,12);g.pop();
 g.rod([0,.205,-.112],[0,.172,-.142],.014,s.skin,.022,5);
 for(const q of[-1,1]){g.ball(.010,0x2a1f1f,q*.036,.208,-.110,1,1.3,.7,6);g.box(.036,.009,.012,s.hair,q*.037,.232,-.110,0,0,q*-.08);g.ball(.022,s.skin,q*.101,.195,.004,.6,1.3,1,6)}
 if(s.hat!=='dome'){const back=(y0)=>{g.ball(.114,s.hair,0,.235,.026,.97,.92,.98,10)};if(s.hat==='bun'){g.ball(.118,s.hair,0,.245,.018,1,.86,1.02,10);g.ball(.062,s.hair,0,.345,.045,1,1,1,8)}
  else if(s.fur){g.ball(.125,s.hair,0,.26,.02,1,1.05,1.05,9);for(let i=0;i<10;i++){const a=i*.628;g.cyl(0,.035,.14,s.hair,Math.cos(a)*.10,.11,Math.sin(a)*.10+.02,Math.PI,0,4)}g.ball(.05,s.skin,0,.165,-.105,1.2,.8,.6,7)}
  else back();
  if(!s.hat&&!s.gown&&!s.fur&&s.beard){/* a proper head of hair, swept back */g.ball(.116,s.hair,0,.262,.004,1.0,.80,1.03,12);for(const[x,y,z,R_]of[[-.055,.318,-.070,.045],[0,.330,-.078,.052],[.052,.320,-.072,.046],[-.03,.345,-.02,.058],[.035,.346,-.015,.060],[0,.335,.05,.062]])g.ball(R_,s.hair,x,y,z,1.15,.72,1.25,7);for(const q of[-1,1])g.box(.014,.07,.05,s.hair,q*.100,.215,-.018)}
  if(s.gown){/* a leaf crown and a long loose braid */for(let i=0;i<14;i++){const a=i*.4488;g.ball(.026,[s.gown[1],s.coat2,s.gown[0]][i%3],Math.cos(a)*.112,.295+.008*(i%2),.018+Math.sin(a)*.116,1.4,.7,1.1,5)}if(!s.slim){for(let i=0;i<7;i++)g.ball(.056-.004*i,s.hair,.05+.016*i,.13-.075*i,.115+.006*i,1,1,.85,7);g.ball(.03,s.coat2,.165,-.39,.155,1,1,1,5);for(const q of[-1,1])for(let i=0;i<4;i++)g.ball(.036,s.hair,q*(.098-.002*i),.22-.055*i,-.01,.7,1.1,1,6)}}
  if(s.hat==='beanie'){g.push(new THREE.Matrix4().makeRotationX(Math.PI/2));g.loft([[-.225,.012,.112,.126],[-.262,.012,.115,.128],[-.265,.012,.108,.121],[-.33,.014,.085,.097],[-.365,.016,.04,.05],[-.372,.016,.001,.001]],s.hatc,12);g.pop();g.ball(.030,0xfbeee0,0,.385,.016,1,1,1,7)}
  if(s.hat==='lid'||s.hat==='full'){const F_=s.hat==='full',R_=F_?.158:.138;g.ball(R_,s.hatc,0,F_?.222:.258,.016,1,F_?1.02:.80,F_?1.10:1.20,14);if(F_){g.ball(.09,s.hatc,0,.125,-.115,1.1,.62,1,10);g.box(.225,.085,.03,0x2a2834,0,.222,-.135);g.box(.19,.06,.02,0x6fc0d0,0,.222,-.153);g.box(.19,.02,.15,s.coat2,0,.335,-.17,-.18);g.box(.06,.02,.26,s.coat2,0,.386,.02)}else{for(const q of[-1,0,1])g.box(.022,.03,.19,0x2a2834,q*.052,.358-Math.abs(q)*.012,.0);g.box(.17,.014,.07,0x2a2834,0,.298,-.150,-.12);for(const q of[-1,1])g.rod([q*.118,.25,.0],[q*.06,.085,-.06],.007,0x2a2834,.007,4)}}
  if(s.hat==='cap'){g.ball(.122,s.hatc,0,.262,.016,1,.82,1.05,12);g.cyl(.098,.098,.014,s.hatc,0,.262,-.128,.16,0,16);g.ball(.014,s.hatc,0,.363,.016,1,1,1,6);g.box(.05,.045,.01,0xf2b632,0,.300,-.104,-.28)}
  if(s.hat==='captain'){g.cyl(.118,.118,.05,s.coat2,0,.285,.012,0,0,16);g.cyl(.158,.12,.055,s.hatc,0,.335,.006,-.10,0,18);g.ball(.15,s.hatc,0,.352,.004,1,.22,1,14);g.cyl(.095,.095,.012,0x1f1d26,0,.262,-.105,.30,0,16);g.ball(.022,0xe6b84a,0,.295,-.112,1.2,1,.6,7)}
  if(s.hat==='bucket'){g.cyl(.095,.122,.10,s.hatc,0,.312,.014,0,0,16);g.cyl(.122,.19,.05,s.hatc,0,.250,.014,0,0,16);g.cyl(.124,.126,.022,s.coat2,0,.276,.014,0,0,16)}
  if(s.hat==='cans'){g.torus(.128,.013,0x2a2834,0,.20,.012,0,0,0,3.1416,16,6);for(const q of[-1,1])g.cyl(.045,.045,.04,0x2a2834,q*.122,.195,.008,0,1.5708,12);g.rod([-.12,.18,-.01],[-.05,.13,-.135],.006,0x2a2834,.006,4)}
  if(s.hat==='flap'){g.ball(.124,s.hatc,0,.272,.016,1,.86,1.04,12);for(let i=0;i<11;i++){const a=i*.314;g.ball(.03,0xf2ead8,Math.cos(a)*.108,.262,.010-Math.sin(a)*.112,1,1.1,1,6)}for(const q of[-1,1])g.box(.022,.13,.09,s.hatc,q*.116,.185,.02,0,0,q*.06);g.ball(.032,0xf2ead8,0,.385,.016,1,1,1,7)}
  if(s.shades){for(const q of[-1,1])g.box(.056,.036,.012,0x1f1d26,q*.036,.210,-.118,0,q*-.16);g.box(.03,.008,.01,0x1f1d26,0,.218,-.121);for(const q of[-1,1])g.rod([q*.066,.214,-.108],[q*.100,.208,-.005],.005,0x1f1d26,.005,4)}
  if(s.hat==='sou'){g.ball(.118,s.hatc,0,.265,.012,1,.8,1.05,10);g.cyl(.115,.20,.045,s.coat2,0,.248,.04,.18,0,14)}}
 else{g.ball(.175,0xbfe3ee,0,.2,0,1,1,1,14);g.torus(.12,.03,0xd9d5da,0,.045,0,1.57,0,0,6.283,14,5);g.ball(.05,0xffffff,-.08,.27,-.13,1,.6,.4,6)}
 if(s.beard)g.push(new THREE.Matrix4().makeRotationX(Math.PI/2)).loft([[s.beard>1?.05:-.04,-.045,.02,.02],[-.075,-.034,.068,.076],[-.125,-.018,.089,.104],[-.156,-.012,.090,.105],[-.160,-.012,.001,.001]],s.hair,10).pop();
 /* limbs hang down from their joints */
 const arm=(k)=>{g.part(k);g.cap([0,0,0],[0,-LU,0],.062*fat,s.kit?s.skin:s.coat,8);if(s.puff)g.ball(.085,s.coat,0,-.1,0,1,1.5,1,8)},fore=k=>{g.part(k);g.rod([0,0,0],[0,-LF+.05,0],s.tee||s.kit?.046:.056*fat,s.tee||s.kit?s.skin:s.coat,s.tee||s.kit?.036:.046*fat,8);if(!s.tee&&!s.kit)g.torus(.045*fat,.012,dk,0,-LF+.05,0,1.57,0,0,6.283,8,4);g.ball(.047*(s.fur?1.3:1),s.skin,0,-LF-.01,0,.8,1.15,1,7)};
 const thigh=k=>{g.part(k);if(s.kit){g.rod([0,.02,0],[0,-LT*.62,0],.094,s.pants,.084,9);g.rod([0,-LT*.6,0],[0,-LT,0],.074,s.skin,.062,9)}else g.rod([0,.02,0],[0,-LT,0],.092*fat,s.pants,.068*fat,9);g.ball(.068*fat,s.kit?s.skin:s.pants,0,-LT,0,1,1,1,8)},shin=k=>{g.part(k);g.rod([0,0,0],[0,-LS+.07,0],.067*fat,s.skirt||s.kit?s.skin:s.pants,.05*fat,9);if(s.kit)g.rod([0,-LS+.2,0],[0,-LS+.06,0],.058,0xfbf6ea,.054,9);const w=s.fur?1.55:1;g.box(.095*w,.05,.27*w,s.sole,0,-LS-.0,-.055*w);g.ball(.055*w,s.shoe,0,-LS+.045,-.10*w,.88,.8,1.7,8);g.ball(.052*w,s.shoe,0,-LS+.06,.02,.9,1,1,7)};
 arm(2);arm(3);fore(4);fore(5);if(s.gown){for(const k of[8,9]){g.part(k);g.box(.095,.05,.27,s.sole,0,-LS,-.055);g.ball(.055,s.shoe,0,-LS+.045,-.10,.88,.8,1.7,8)}return g}thigh(6);thigh(7);shin(8);shin(9);return g}
const A=v3(),B=v3(),J=v3(),P=v3(),FW=v3(0,0,-1),BK=v3(0,0,1),UP=v3(0,1,0),M=new THREE.Matrix4();
export class Rider{constructor(skin,main){const s=SKINS[skin];this.s=s;this.rig=new Rig(riderGeo(s),s.gown?11:10,{hull:main?.016:.0,ghost:main?ghost:null});this.g=new THREE.Group();this.g.add(this.rig.group);this.big=s.big||1;this.rig.group.scale.setScalar(1.12*this.big);
  this.p={hip:v3(0,.92,0),lean:0,roll:0,twist:0,hy:0,hp:0,hl:v3(-.25,.6,-.1),hr:v3(.25,.6,-.1),fl:v3(-.11,0,0),fr:v3(.11,0,0),kl:v3(0,0,-1),kr:v3(0,0,-1),el:v3(-.5,-.3,.6),er:v3(.5,-.3,.6),ftl:0,ftr:0};this.q=JSON.parse(JSON.stringify(this.p,(k,v)=>v&&v.isVector3?[v.x,v.y,v.z]:v));this.cur={};for(const k in this.p){const w=this.p[k];this.cur[k]=w.isVector3?w.clone():w}}
 /* ease from the last pose to the wanted one */
 ease(dt,rate=14){const k=1-Math.exp(-rate*dt);for(const n in this.p){const w=this.p[n];if(w.isVector3)this.cur[n].lerp(w,k);else this.cur[n]+=(w-this.cur[n])*k}this.apply()}
 snap(){for(const n in this.p){const w=this.p[n];if(w.isVector3)this.cur[n].copy(w);else this.cur[n]=w}this.apply()}
 apply(){const c=this.cur,b=this.rig.bones,k=1/(1.12*this.big),R=this.rig;const H=P.copy(c.hip).multiplyScalar(k*1);H.y=c.hip.y*k;
  const hip=new THREE.Vector3().copy(H);R.set(0,hip.x,hip.y,hip.z,-c.lean,c.twist,c.roll);R.set(1,0,.60,0,c.lean*.75+c.hp,c.hy-c.twist*.6,0,0);if(this.s.gown){const q=this.sw=this.sw||{x:0,z:0,px:0,pz:0};R.set(10,hip.x,hip.y,hip.z,-c.lean*.3+this.swayX||0,c.twist,(this.swayZ||0)-c.roll*.2)}
  for(const s of[0,1]){const sg=s?1:-1;
   A.set(sg*.215*(this.s.fur?1.2:1),.515,0).applyMatrix4(b[0]);B.copy(s?c.hr:c.hl).multiplyScalar(k);joint(J,A,B,LU,LF,s?c.er:c.el);R.aim(2+s,A,J,FW);R.aim(4+s,J,B,FW);
   A.set(sg*.095,-.02,0).applyMatrix4(b[0]);B.copy(s?c.fr:c.fl).multiplyScalar(k);B.y+=LS*0+.03;joint(J,A,B,LT,LS,s?c.kr:c.kl);R.aim(6+s,A,J,FW);M.identity();R.aim(8+s,J,B,FW);const f=s?c.ftr:c.ftl;if(f)b[8+s].multiply(M.makeRotationY(f))}}
}
/* ================= rides ================= */
const wheel=(g,r,w,tyre,rim,sp=8,hub=.05)=>{g.torus(r-.035,.036,tyre,0,0,0,0,1.5708,0,6.2832,22,6);g.torus(r-.075,.013,rim,0,0,0,0,1.5708,0,6.2832,20,4);for(let i=0;i<sp;i++){const a=i/sp*3.1416;g.rod([0,Math.cos(a)*(r-.07),Math.sin(a)*(r-.07)],[0,-Math.cos(a)*(r-.07),-Math.sin(a)*(r-.07)],.006,rim,.006,3)}g.cyl(hub,hub,w,0x3a3a42,0,0,0,0,1.5708,10)};
const tyre=(g,r,w,col=0x2a2730,rim=0xd8d4cf)=>{g.cyl(r,r,w,col,0,0,0,0,1.5708,16);g.cyl(r*.62,r*.62,w+.02,rim,0,0,0,0,1.5708,12);g.cyl(r*.2,r*.2,w+.05,col,0,0,0,0,1.5708,8)};
const Y3=0xffcf3a;
export const R0={
 /* the sky-blue city e-bike: low step-through hydroformed frame, battery on the down tube, skirt guard, big front basket */
 ebike(){const g=new Geo(),O=0x45b8e8,O2=0x2c95c9,K=0x26242b,K2=0x3a3841,S=0xc9c6c4;
  const zr=.56,zf=-.60,wr=.355;
  g.part(0);
  /* the one big bent tube: head tube, down past the battery, along the floor, to the crank */
  const bend=[[0,.98,-.47],[0,.80,-.405],[0,.62,-.33],[0,.45,-.25],[0,.34,-.15],[0,.295,-.02],[0,.30,.10]];
  g.loft(bend.map(([x,y,z],i)=>[z,y,.045+.012*Math.sin(i/6*3.14),.062]),O,10,O2);
  for(let i=1;i<bend.length;i++)g.rod(bend[i-1],bend[i],.052,O,.054,9);
  g.rod([0,.30,.09],[0,.72,.24],.036,O,.031,8);                                        /* seat tube */
  g.rod([0,.38,.12],[0,.72,.24],.034,O2,.03,6);
  for(const s of[-1,1]){g.rod([s*.035,.30,.10],[s*.075,wr,zr],.021,O,.017,6);g.rod([s*.03,.70,.24],[s*.07,wr,zr],.018,O,.015,6)}
  g.rod([0,.70,.24],[0,.95,.325],.018,S,.018,6);                                       /* post and saddle */
  g.loft([[.47,1.0,.085,.028],[.42,1.005,.10,.036],[.33,1.0,.075,.034],[.24,.995,.032,.026],[.17,.99,.02,.018],[.155,.99,.001,.001]],K,10);
  g.push(new THREE.Matrix4().compose(v3(0,.665,-.285),new THREE.Quaternion().setFromEuler(new THREE.Euler(-.38,0,0)),v3(1,1,1)));g.loft([[-.055,0,.001,.001],[-.05,0,.042,.185],[.04,0,.046,.19],[.05,0,.001,.001]].map(([z,y,w,h])=>[z,y,w,h,4]),K,12);g.box(.012,.26,.004,O,.048,.0,0);g.box(.012,.26,.004,O,-.048,0,0);g.pop();
  /* rear skirt guard: a dark quarter disc each side, and mudguards */
  const sk=new THREE.CircleGeometry(1,18,-.10,2.62);for(const s of[-1,1]){g.geo(sk,K,s*.055,wr,zr,.40,.40,.40,0,s*1.5708,0);g.geo(sk,K,s*.052,wr,zr,.40,.40,.40,0,s*-1.5708,0).c.length}
  g.torus(wr+.045,.022,K,0,wr,zr,0,1.5708,0,3.3,18,5);
  g.box(.09,.05,.03,0xd8323a,0,.60,zr+.36);g.cyl(.05,.05,.13,K2,0,.30,.06,0,1.5708,12);
  g.rod([-.075,.275,.13],[-.095,.31,.40],.012,S,.012,5);g.box(.05,.018,.06,K2,-.1,.312,.41);   /* kickstand, folded up along the stay */
  g.part(3);                                                                            /* steering: pivots at the head tube */
  g.rod([0,.10,.02],[0,-.18,-.055],.030,O,.034,8);for(const s of[-1,1])g.rod([s*.052,-.16,-.05],[s*.06,wr-.98,zf+.47],.022,O,.018,7);g.box(.13,.05,.07,O,0,-.17,-.05);
  g.rod([0,.10,.02],[0,.20,.045],.022,K,.022,7);g.rod([-.10,.215,.03],[.10,.215,.03],.017,K,.017,7);for(const s of[-1,1]){g.rod([s*.10,.215,.03],[s*.25,.245,.10],.016,K,.016,7);g.rod([s*.25,.245,.10],[s*.33,.24,.20],.022,K2,.022,7);g.rod([s*.24,.225,.06],[s*.33,.215,.13],.007,S,.007,4)}
  g.box(.12,.05,.07,K2,0,.245,.0,-.5);
  /* basket */
  {const y=.02,z=-.235,w=.21,d=.15,h=.20,c=K;g.quad([-w*.82,y,z+d*.8],[w*.82,y,z+d*.8],[w*.82,y,z-d*.8],[-w*.82,y,z-d*.8],c);const T=y+h,q=(a,b,e,f)=>{g.quad(a,b,e,f,c);g.quad(f,e,b,a,K2)};q([-w*.82,y,z-d*.8],[w*.82,y,z-d*.8],[w,T,z-d],[-w,T,z-d]);q([w*.82,y,z+d*.8],[-w*.82,y,z+d*.8],[-w,T+.03,z+d],[w,T+.03,z+d]);for(const s of[-1,1])q(...(s>0?[[w*.82,y,z-d*.8],[w*.82,y,z+d*.8],[w,T+.03,z+d],[w,T,z-d]]:[[-w*.82,y,z+d*.8],[-w*.82,y,z-d*.8],[-w,T,z-d],[-w,T+.03,z+d]]));g.rod([-w,T,z-d],[w,T,z-d],.012,K2,.012,5);g.ball(.045,0xfff2c0,0,y-.02,z-d*.9,1,1,.6,8)}
  g.torus(wr+.04,.020,K,0,wr-.98,zf+.47,0,1.5708,0,1.9,14,5);
  g.part(1);wheel(g,wr,.11,0x201e25,S,10,.085);g.cyl(.075,.075,.10,K,0,0,0,0,1.5708,12);g.part(2);wheel(g,wr,.11,0x201e25,S,10,.045);g.cyl(.08,.08,.006,S,.045,0,0,0,1.5708,14);
  g.part(4);for(const s of[-1,1]){g.rod([s*.075,0,0],[s*.095,s*.17,0],.012,S,.012,5);g.box(.09,.022,.075,K,s*.145,s*.17,0)}
  return{g,bones:5,anim(R,s){R.set(0,0,0,0);R.set(1,0,wr-.98,zf+.47,-s.roll/wr,0,0);R.set(2,0,wr,zr,-s.roll/wr,0,0);R.set(3,0,.98,-.47,0,s.steer||0,s.whip||0);R.bones[1].premultiply(R.bones[3]);R.set(4,0,.30,.06,-s.crank)}}},
 skate(){const g=new Geo();g.part(0);const D=0xf2b134;g.quad([-.105,.105,.29],[.105,.105,.29],[.105,.105,-.29],[-.105,.105,-.29],0x2a2730);for(const s of[-1,1]){const z=s*.29,e=s*.42;g.quad(...(s<0?[[-.105,.105,z],[.105,.105,z],[.075,.165,e],[-.075,.165,e]]:[[-.075,.165,e],[.075,.165,e],[.105,.105,z],[-.105,.105,z]]),0x2a2730);g.quad(...(s<0?[[-.075,.15,e],[.075,.15,e],[.105,.088,z],[-.105,.088,z]]:[[-.105,.088,z],[.105,.088,z],[.075,.15,e],[-.075,.15,e]]),D)}g.box(.212,.018,.58,D,0,.093,0);g.box(.10,.004,.40,0xe5574a,0,.083,0);
  for(const z of[-.2,.2]){g.box(.05,.04,.06,0xb8b4b8,0,.07,z);g.rod([-.10,.045,z],[.10,.045,z],.012,0xb8b4b8,.012,5);for(const s of[-1,1])g.cyl(.036,.036,.036,0xfbf4e6,s*.10,.036,z,0,1.5708,10)}return{g,bones:1,anim(R){R.set(0,0,0,0)}}},
 /* full-suspension trail e-bike: same contact points as the city bike, so the rider fits both */
 mtb(){const g=new Geo(),O=0x2f8f7a,O2=0x24705f,K=0x24222a,S=0xb9b6ba,zr=.60,zf=-.64,wr=.37;g.part(0);
  g.loft([[-.46,.92,.030,.055],[-.30,.72,.050,.085],[-.10,.48,.058,.10],[.08,.34,.060,.085],[.12,.33,.001,.001]],O,10,O2);g.rod([0,.98,-.44],[0,.74,.18],.032,O,.030,7);g.rod([0,.36,.08],[0,.80,.21],.034,O,.028,7);g.rod([0,.80,.21],[0,1.02,.30],.017,S,.017,6);
  g.ball(.10,K,0,.33,.06,.8,1,1,9);g.rod([0,.70,.02],[0,.44,.14],.032,0xf2b134,.024,7);
  for(const s of[-1,1]){g.rod([s*.045,.36,.12],[s*.07,wr,zr],.024,O2,.018,6);g.rod([s*.045,.66,.20],[s*.07,wr,zr],.018,O2,.014,6)}
  g.loft([[.46,1.05,.07,.024],[.36,1.055,.075,.030],[.24,1.045,.03,.022],[.17,1.04,.001,.001]],K,10);
  g.part(3);g.rod([0,.06,.02],[0,-.12,-.04],.034,O,.036,8);for(const s of[-1,1]){g.rod([s*.075,-.10,-.04],[s*.085,-.36,-.10],.032,K,.030,7);g.rod([s*.085,-.34,-.10],[s*.085,wr-.98,zf+.47],.022,S,.022,7)}g.box(.19,.05,.07,K,0,-.10,-.04);g.rod([0,.06,.02],[0,.18,.03],.022,K,.022,7);g.rod([-.38,.235,.10],[.38,.235,.10],.016,K,.016,7);for(const s of[-1,1])g.rod([s*.27,.235,.10],[s*.38,.235,.10],.022,0xf2b134,.022,7);
  g.part(1);wheel(g,wr,.14,0x201e25,S,10,.06);g.torus(wr-.03,.055,0x201e25,0,0,0,0,1.5708,0,6.283,20,6);g.part(2);wheel(g,wr,.14,0x201e25,S,10,.06);g.torus(wr-.03,.055,0x201e25,0,0,0,0,1.5708,0,6.283,20,6);
  g.part(4);for(const s of[-1,1]){g.rod([s*.075,0,0],[s*.095,s*.17,0],.014,K,.014,5);g.box(.10,.022,.09,0xf2b134,s*.145,s*.17,0)}
  return{g,bones:5,anim(R,s){R.set(0,0,0,0);R.set(1,0,wr-.98,zf+.47,-s.roll/wr,0,0);R.set(2,0,wr,zr,-s.roll/wr,0,0);R.set(3,0,.98,-.47,0,s.steer||0,0);R.bones[1].premultiply(R.bones[3]);R.set(4,0,.30,.06,-s.crank)}}},
 /* sand dirt bike: tall, knobbly, paddle tyre at the back */
 moto(){const g=new Geo(),C=0xf26a1b,W_=0xfbf4e6,K=0x26242b,S=0xc9c6c4,zr=.68,zf=-.74,wr=.40;g.part(0);
  g.ball(.20,0x4a4650,0,.50,.02,.8,1,1.1,9);g.cyl(.10,.12,.26,S,0,.70,-.06,.25,0,9);for(let i=0;i<4;i++)g.box(.26,.02,.22,S,0,.62+i*.05,-.07,.25);
  g.rod([0,1.02,-.46],[0,.40,-.20],.038,S,.034,7);g.rod([0,.98,-.42],[0,.94,.40],.030,S,.026,7);g.rod([0,.36,.16],[0,.92,.24],.034,S,.03,7);
  g.loft([[-.40,1.02,.001,.001],[-.34,1.02,.10,.09],[-.10,1.05,.15,.12],[.08,1.02,.11,.08],[.12,1.02,.001,.001]],C,12);g.loft([[.02,1.06,.09,.04],[.40,1.09,.10,.045],[.78,1.14,.08,.035],[.80,1.14,.001,.001]],K,10);
  for(const s of[-1,1]){g.quad(...(s>0?[[.14,.74,-.42],[.17,1.08,-.38],[.15,1.02,-.02],[.13,.66,-.10]]:[[-.13,.66,-.10],[-.15,1.02,-.02],[-.17,1.08,-.38],[-.14,.74,-.42]]),C);g.quad(...(s>0?[[.10,.80,.30],[.11,1.06,.32],[.09,1.12,.80],[.08,.98,.78]]:[[-.08,.98,.78],[-.09,1.12,.80],[-.11,1.06,.32],[-.10,.80,.30]]),W_);g.rod([s*.06,.46,.18],[s*.10,wr,zr],.034,S,.028,6)}
  g.box(.16,.02,.46,C,0,1.10,.92,-.24);g.rod([.12,.56,.0],[.17,.62,.52],.03,S,.05,7);
  g.part(3);for(const s of[-1,1]){g.rod([s*.10,.10,.05],[s*.10,-.26,-.10],.036,0xf2b134,.034,7);g.rod([s*.10,-.26,-.10],[s*.10,wr-1.02,zf+.46],.026,K,.026,7)}g.box(.24,.04,.09,S,0,.10,.05);g.box(.15,.02,.62,C,0,-.06,-.30,-.12);g.loft([[-.10,.02,.09,.10],[-.06,.04,.10,.12],[-.02,.04,.001,.001]],W_,8);
  g.rod([-.40,.22,.12],[.40,.22,.12],.018,S,.018,6);for(const s of[-1,1])g.rod([s*.28,.22,.12],[s*.41,.22,.13],.026,K,.026,7);
  const w=pad=>{g.torus(wr-.06,.075,0x201e25,0,0,0,0,1.5708,0,6.283,20,6);g.torus(wr-.14,.016,S,0,0,0,0,1.5708,0,6.283,18,4);for(let i=0;i<8;i++){const a=i*.7854;g.rod([0,0,0],[0,Math.cos(a)*(wr-.12),Math.sin(a)*(wr-.12)],.008,S,.008,3)}g.cyl(.06,.06,.14,K,0,0,0,0,1.5708,8);for(let i=0;i<(pad?10:16);i++){const a=i/(pad?10:16)*6.283;g.box(pad?.17:.13,.05,pad?.03:.05,0x14131a,0,Math.cos(a)*wr,Math.sin(a)*wr,a)}};g.part(1);w(0);g.part(2);w(1);
  return{g,bones:4,anim(R,s){R.set(0,0,0,0);R.set(3,0,1.02,-.46,0,s.steer||0,0);R.set(1,0,wr-1.02,zf+.46,-s.roll/wr,0,0,3);R.set(2,0,wr,zr,-s.roll/wr)}}},
 jetski(){const g=new Geo(),A=0xe5352f,W_=0xfbf4e6,K=0x26242b,Y=0xffcf3a;g.part(0);
  g.loft([[-1.55,.42,.001,.001],[-1.48,.40,.12,.10],[-1.1,.30,.36,.24],[-.5,.22,.52,.30],[.4,.20,.56,.28],[1.15,.22,.52,.26],[1.2,.22,.001,.001]].map(s=>[...s,2.6]),W_,14,0x2c6fb0);g.box(1.10,.05,2.0,A,0,.34,.15);
  g.loft([[-1.35,.52,.001,.001],[-1.25,.54,.14,.10],[-.85,.66,.30,.20],[-.45,.80,.26,.16],[-.25,.86,.12,.08],[-.2,.86,.001,.001]].map(s=>[...s,2.6]),A,12);g.loft([[-.25,.62,.16,.16],[.1,.68,.17,.14],[.6,.74,.18,.14],[1.0,.78,.17,.10],[1.05,.78,.001,.001]],K,12);
  g.quad([-.20,.92,-.62],[.20,.92,-.62],[.14,1.16,-.46],[-.14,1.16,-.46],0xbfe3ee);g.quad([-.14,1.16,-.46],[.14,1.16,-.46],[.20,.92,-.62],[-.20,.92,-.62],0x5f86a0);for(const s of[-1,1]){g.box(.14,.03,1.3,K,s*.38,.38,.35);g.box(.02,.10,1.2,Y,s*.545,.30,-.05)}
  g.part(1);g.rod([0,0,0],[0,.16,.05],.03,K,.03,6);g.rod([-.34,.17,.09],[.34,.17,.09],.018,K,.018,6);for(const s of[-1,1])g.rod([s*.22,.17,.09],[s*.36,.17,.10],.028,Y,.028,6);return{g,bones:2,anim(R,s){R.set(0,0,0,0);R.set(1,0,.92,-.34,0,(s.steer||0)*1.3)}}},
 /* pontoon party barge: two silver logs, a fringe top, lawn chairs, a grill and a slide */
 pontoon(){const g=new Geo(),S=0xcfd3d8,W_=0xfbf4e6,B=0x2f6f9c,R_=0xe5574a,K=0x2a2834;g.part(0);
  for(const s of[-1,1]){g.rod([s*1.05,.28,-2.5],[s*1.05,.28,2.6],.34,S,.34,12);g.cyl(0,.34,.8,S,s*1.05,.28,-2.88,-1.5708,0,12);g.ball(.34,S,s*1.05,.28,2.6,1,1,.4,10)}
  g.box(2.9,.10,5.4,0xb98a5a,0,.68,0);for(const s of[-1,1]){g.box(.07,.55,4.5,W_,s*1.42,1.02,.25);g.box(.08,.16,4.52,B,s*1.43,1.05,.25);g.rod([s*1.42,1.34,-2],[s*1.42,1.34,2.5],.025,S,.025,5)}g.box(2.0,.55,.07,W_,-.4,1.02,-2.45);g.box(2.0,.16,.09,B,-.4,1.05,-2.45);g.box(2.86,.55,.07,W_,0,1.02,2.55);
  for(const s of[-1,1])for(const z of[-1.4,1.9])g.rod([s*1.35,.7,z],[s*1.3,2.75,z],.03,S,.03,5);for(let i=0;i<8;i++)g.box(2.95/8+.005,.05,3.9,i%2?W_:R_,-1.29+i*.369,2.80+.10*Math.sin((i+.5)/8*3.14),.25);for(let i=0;i<14;i++)for(const z of[-1.72,2.22])g.cyl(.10,0,.16,i%2?R_:W_,-1.36+i*.21,2.70,z,0,0,4);
  g.box(.62,.7,.42,B,.62,1.08,-.72);g.box(.64,.05,.44,K,.62,1.44,-.72,.3);g.box(.62,.18,.6,W_,.62,.98,.15);g.box(.62,.5,.12,W_,.62,1.3,.45);g.box(1.0,.26,.55,B,-.85,.88,1.9);g.box(1.0,.26,.55,B,.85,.88,1.9);
  g.cyl(.24,.18,.18,K,-.95,1.25,-1.7,0,0,10);g.ball(.25,R_,-.95,1.36,-1.7,1,.6,1,10);for(const a of[0,2.1,4.2])g.rod([-.95+Math.cos(a)*.2,.72,-1.7+Math.sin(a)*.2],[-.95,1.2,-1.7],.015,K,.015,4);g.box(.5,.34,.34,R_,-1.0,.92,.2);g.box(.52,.07,.36,W_,-1.0,1.12,.2);
  g.box(.7,1.0,.7,K,0,.9,2.95);g.box(.62,.3,.6,R_,0,1.45,2.95);
  g.part(1);g.torus(.17,.02,K,0,0,0,.6,0,0,6.283,12,4);g.part(2);g.box(.12,.44,.02,W_,0,.22,0);g.box(.5,.30,.02,0x2f6f9c,.28,.30,0);g.ball(.05,Y3,.28,.30,.02,1,1,.4,6);g.rod([0,-.3,0],[0,.5,0],.015,S,.015,4);
  return{g,bones:3,anim(R,s){R.set(0,0,0,0);R.set(1,.62,1.55,-.46,0,0,(s.steer||0)*3);R.set(2,-1.35,3.15,2.2,0,-1.2+Math.sin((s.roll||0)*.3)*.3)}}},
 /* the party yacht: three decks, a hot tub, a DJ, and room for ten new friends (bones 3 to 6) */
 yacht(){const g=new Geo(),W_=0xfdf8ee,G=0x24324f,T=0xc79a63,P=0xf46aa0,Y=0xffcf3a,K=0x2a2834,A=0x3fb7c4;g.part(0);
  g.loft([[-7.6,2.0,.001,.001],[-7.4,1.9,.20,.55],[-6.2,1.55,1.05,.95],[-4.2,1.25,1.95,1.12],[-1.5,1.1,2.35,1.15],[2.5,1.05,2.35,1.10],[5.6,1.05,2.15,1.05],[6.2,1.1,2.0,.95],[6.25,1.1,.001,.001]].map(s=>[...s,3]),W_,16,0x2c5f9c);
  for(const s of[-1,1])for(let i=0;i<6;i++)g.box(.05,.24,.66,G,s*2.28,1.35,-2.4+i*1.25);g.box(4.3,.10,11,T,0,2.18,.4);
  g.loft([[-4.2,2.2,.001,.001],[-3.9,2.4,1.1,.4],[-2.6,3.0,1.6,.85],[-1.0,3.05,1.7,.9],[2.0,3.05,1.65,.88],[2.2,3.05,.001,.001]].map(s=>[...s,4]),W_,14);g.box(3.5,.62,4.3,G,0,3.2,-.4);g.box(3.7,.12,6.0,W_,0,3.98,.2);
  g.loft([[-2.0,4.0,.001,.001],[-1.8,4.2,.9,.3],[-.9,4.6,1.1,.6],[.6,4.6,1.05,.6],[.7,4.6,.001,.001]].map(s=>[...s,4]),G,12);g.box(2.5,.10,3.0,W_,0,5.2,-.2);g.box(2.3,.05,2.6,P,0,5.27,-.2);
  g.rod([0,5.2,.9],[0,6.7,1.3],.09,W_,.05,6);g.rod([-.8,6.2,1.15],[.8,6.2,1.15],.05,W_,.05,5);g.ball(.28,W_,0,6.75,1.3,1,.6,1,8);
  g.cyl(.95,.95,.55,W_,0,2.45,4.7,0,0,14);g.cyl(.82,.82,.06,A,0,2.74,4.7,0,0,14);g.box(1.7,.8,.5,K,0,2.6,2.7);for(const s of[-1,1]){g.cyl(.24,.24,.04,Y,s*.42,3.03,2.7,0,0,12);g.box(.6,1.4,.5,K,s*1.6,2.9,2.6);g.cyl(.2,.2,.04,P,s*1.6,2.7,2.87,1.5708,0,10);g.cyl(.2,.2,.04,P,s*1.6,3.2,2.87,1.5708,0,10)}
  for(let i=0;i<9;i++)for(const s of[-1,1])g.rod([s*(2.15-Math.max(0,3-i)*.36),2.2,-5.6+i*1.4],[s*(2.15-Math.max(0,3-i)*.36),2.95,-5.6+i*1.4],.025,0xc9c6c4,.025,4);for(const s of[-1,1])g.rod([s*2.15,2.95,-1.4],[s*2.15,2.95,5.6],.03,0xc9c6c4,.03,4);
  g.quad([-.7,1.2,6.2],[.7,1.2,6.2],[.7,.25,8.2],[-.7,.25,8.2],Y,[0,1,.3]);g.quad([-.7,.25,8.2],[.7,.25,8.2],[.7,1.2,6.2],[-.7,1.2,6.2],0xd8a92a);
  for(let i=0;i<22;i++){const t=i/21;g.ball(.09,[Y,P,A,W_][i%4],0,lerp(6.7,2.9,t)-Math.sin(t*3.14)*.7,lerp(1.3,-6.6,t),1,1,1,5);if(i<14){const u=i/13;g.ball(.09,[P,Y,A][i%3],0,lerp(6.7,3.0,u)-Math.sin(u*3.14)*.5,lerp(1.3,5.8,u),1,1,1,5)}}
  g.part(1);{const N_=10;for(let i=0;i<N_;i++)for(let j=0;j<6;j++){const a=i/N_*6.283,b=(j+.5)/6*3.1416;g.box(.15,.15,.03,(i+j)%3?0xe9edf4:(i%2?P:A),Math.sin(b)*Math.sin(a)*.36,Math.cos(b)*.36,Math.sin(b)*Math.cos(a)*.36,b-1.5708,a)}}
  const guest=(x,y,z,c,h,sk)=>{g.cyl(.13,.17,.62,c,x,y+.62,z,0,0,7);g.rod([x-.07,y+.36,z],[x-.08,y,z],.06,0x3a4a6a,.05,5);g.rod([x+.07,y+.36,z],[x+.08,y,z],.06,0x3a4a6a,.05,5);g.ball(.14,sk,x,y+1.12,z,1,1.1,1,8);g.ball(.15,h,x,y+1.18,z+.03,1,.95,1,7);for(const s of[-1,1])g.rod([x+s*.14,y+.86,z],[x+s*.30,y+1.32,z-.04],.045,sk,.04,5)};
  const C=[P,Y,A,0xe5574a,0x8a5ad0,0x5fbf6a],H_=[0x3a2a26,0xd9a04a,0x1f1a1e,0x8a4a2f],Sk=[0xe8b797,0x9a6a4a,0xc78a63,0x6b4630];const pos=[[-.9,2.2,3.7],[1.0,2.2,3.6],[.1,2.2,3.9],[-1.3,2.2,-4.6],[.4,2.2,-5.2],[.9,2.2,-4.3],[-.7,5.28,.4],[.7,5.28,-.6],[-.4,5.28,-1.0],[.3,2.2,5.4]];pos.forEach((p,i)=>{g.part(3+i%4);guest(p[0],p[1],p[2],C[i%6],H_[i%4],Sk[(i*3)%4])});
  return{g,bones:7,anim(R,s){R.set(0,0,0,0);R.set(1,0,6.35,1.15,0,(s.t||0)*2);const n=s.guests??0;for(let k=0;k<4;k++){const on=n>k*2.4;R.set(3+k,0,on?Math.abs(Math.sin((s.beat||0)*3.1416+k*1.57))*.22:-30,0,0,0,0)}}}},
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
  g.part(1);g.cyl(.16,.16,.18,K,0,0,0,0,0,8);for(const s of[-1,1]){g.box(.34,.035,4.9,0x4a4854,0,0,s*2.55);g.box(.35,.04,.5,Y3,0,0,s*4.85);g.rod([s*.1,-.12,0],[s*1.35,-.12,0],.03,S,.03,5);g.ball(.1,K,s*1.4,-.12,0,1.4,.8,.8,6)}
  g.part(2);for(let i=0;i<2;i++)g.box(.03,1.5,.12,K,0,0,0,i*1.5708);
  return{g,bones:3,anim(R,s){R.set(0,0,0,0);R.set(1,0,3.62,.72,0,(s.t||0)*(s.spin??26));R.set(2,.18,2.3,6.2,(s.t||0)*34)}}},
 /* eFoil: a fat board on a mast, and no sail at all */
 efoil(){const f=R0.foil(),g=f.g;g.part(0);g.box(.30,.05,.34,0x2a2834,0,.13,.42);g.cyl(.07,.05,.34,0x2a2834,0,-.96,.30,1.5708,0,8);g.torus(.11,.02,0xf2b134,0,-.96,.50,0,0,0,6.283,12,4);return f},
 /* a step van whose middle is an accordion. It breathes in time with the band in the back */
 solar(){const g=new Geo(),C=0xfaf0d8,R_=0xc8322b,D=0x2a2834,Gl=0x2b3a52,BR=0xe0ac3a,Wd=0x9a6a42;
  const body=(z0,z1,y0,y1,w,c)=>g.loft([[z0,(y0+y1)/2,.001,.001],[z0+.02,(y0+y1)/2,w*.94,(y1-y0)/2*.96],[z0+.12,(y0+y1)/2,w,(y1-y0)/2],[z1-.05,(y0+y1)/2,w,(y1-y0)/2],[z1,(y0+y1)/2,.001,.001]].map(s=>[...s,7]),c,20);
  g.part(0);g.box(1.7,.16,1.9,D,0,.42,-1.95);body(-2.35,-1.15,.5,2.72,1.02,C);g.loft([[-2.86,.92,.001,.001],[-2.84,.92,.80,.38],[-2.6,.98,.98,.48],[-2.2,1.0,1.02,.5],[-2.15,1,.001,.001]].map(s=>[...s,5]),R_,18);g.box(2.09,.12,1.1,R_,0,1.42,-1.76);
  g.box(1.62,.78,.06,Gl,0,2.05,-2.37,-.06);g.box(.05,.8,.09,C,0,2.05,-2.40,-.06);for(const s of[-1,1]){g.box(.04,.72,.72,Gl,s*1.025,2.05,-1.8);g.cyl(.17,.17,.08,0xfff3c8,s*.62,1.0,-2.86,1.5708,0,12);g.torus(.18,.03,BR,s*.62,1.0,-2.88,0,0,0,6.283,14,5);g.box(.06,.3,.2,D,s*1.16,2.0,-2.3)}for(let i=0;i<5;i++)g.box(.66,.035,.05,BR,0,.78+i*.09,-2.87);g.box(1.96,.14,.12,0xd6d9de,0,.58,-2.9);
  /* driver in a small green hat, and the pup with his head out of the window */
  g.ball(.17,0xe0a882,-.45,2.0,-1.98,1,1.1,1,9);g.cyl(.12,.17,.2,0x2f6f4c,-.45,2.22,-1.98,0,0,10);g.cyl(.24,.24,.03,0x2f6f4c,-.45,2.13,-1.98,0,0,12);g.rod([-.3,2.2,-1.94],[-.22,2.44,-1.9],.02,0xfbf4e6,.01,4);
  /* a wreath on the grille, one on each door, snow on the cab, a scarf on the driver */
  const wreath=(x,y,z,ry,R_)=>{for(let i=0;i<14;i++){const a=i*.4488;g.ball(R_*.36,i%2?0x2f7a3a:0x3f9250,x+Math.cos(a)*R_*(ry?0:1),y+Math.sin(a)*R_,z+Math.cos(a)*R_*(ry?1:0),1,1,1,6);if(i%3===0)g.ball(R_*.15,0xe5352f,x+Math.cos(a)*R_*(ry?0:1)+(ry?Math.sign(x)*.09:0),y+Math.sin(a)*R_,z+Math.cos(a)*R_*(ry?1:0)-(ry?0:.09),1,1,1,5)}for(const s of[-1,1])g.box(ry?.06:R_*.55,R_*.34,ry?R_*.55:.06,0xe5352f,x+(ry?Math.sign(x)*.07:s*R_*.3),y-R_,z+(ry?s*R_*.3:-.07),ry?s*.4:0,0,ry?0:s*.4)};
  wreath(0,1.02,-2.92,0,.34);for(const s of[-1,1])wreath(s*1.07,1.12,-1.75,1,.24);g.torus(.15,.05,0xe5352f,-.45,1.86,-1.98,1.5708,0,0,6.283,10,5);
  g.loft([[-2.36,2.70,.001,.001],[-2.3,2.72,.92,.10],[-1.8,2.76,1.0,.14],[-1.22,2.73,.96,.10],[-1.16,2.70,.001,.001]].map(s=>[...s,4]),0xfcfbf8,14);for(let i=0;i<9;i++)g.rod([-.86+i*.215,2.66,-2.38],[-.86+i*.215,2.50-(i%3)*.07,-2.39],.035,0xdff0f8,.004,5);
  /* bellows: six pleats */
  for(let k=0;k<6;k++){g.part(1+k);const w=1.0,h=1.02,y=1.62;for(const[a,b,c]of[[-.5,0,k%2?R_:0xa8261f],[0,.5,0x8d1f1a]]){const S_=(t)=>t===0?[w,h]:[w*.86,h*.88],p=S_(a),q=S_(b),z0=a*.2,z1=b*.2,cr=(s)=>[[-s[0],y-s[1]],[s[0],y-s[1]],[s[0],y+s[1]],[-s[0],y+s[1]]],A=cr(p),B=cr(q);for(let i=0;i<4;i++){const j=(i+1)%4;g.quad([...A[i],z0],[...B[i],z1],[...B[j],z1],[...A[j],z0],c);g.quad([...A[j],z0],[...B[j],z1],[...B[i],z1],[...A[i],z0],c)}}for(const s of[-1,1])for(const t of[-1,1])g.box(.1,.1,.06,BR,s*w*.99,y+t*h*.99,0)}
  /* the bandstand in the back */
  g.part(7);g.box(1.7,.16,2.2,D,0,.42,1.35);g.box(2.04,.1,2.35,Wd,0,.56,1.4);for(const s of[-1,1]){g.box(.08,1.0,2.35,C,s*1.0,1.1,1.4);g.box(.09,.12,2.36,R_,s*1.0,1.42,1.4);for(let i=0;i<9;i++)g.box(.03,.34,.17,i%2?D:0xfffdf4,s*1.05,1.12,.52+i*.21);for(const z of[.3,2.5])g.box(.1,1.4,.1,C,s*1.0,2.05,z)}g.box(2.06,.95,.08,C,0,2.2,.24);g.box(2.2,.12,2.55,C,0,2.76,1.4);for(let i=0;i<11;i++)for(const s of[-1,1])g.cyl(.12,0,.2,i%2?R_:0xfffdf4,s*1.1,2.62,.25+i*.23,0,0,4);g.box(2.06,.42,.06,R_,0,.86,2.56);
  /* fresh snow and a tree tied on, because where else would it go */
  g.loft([[.16,2.86,.001,.001],[.24,2.88,1.04,.10],[1.4,2.92,1.1,.15],[2.6,2.88,1.04,.10],[2.7,2.86,.001,.001]].map(s=>[...s,4]),0xfcfbf8,14);for(let k=0;k<4;k++)g.cyl(0,.62-k*.13,.62,k%2?0x2f7a46:0x256a3c,-.42,3.18+k*.36,2.05,0,0,10);g.cyl(.08,.1,.3,0x6b4a34,-.42,2.98,2.05,0,0,7);
  /* garlands along both sides, and candy-cane posts at the back */
  for(const s of[-1,1]){for(let i=0;i<20;i++)g.ball(.085,i%2?0x2f7a3a:0x3f9250,s*1.09,2.52-.13*Math.abs(Math.sin(i*.4)),.26+i*.123,1,1,1,5);for(let k=0;k<7;k++)g.cyl(.075,.075,.2,k%2?R_:0xfffdf4,s*1.0,1.46+k*.2,2.56,0,0,8);g.box(.07,.40,2.36,0x1f5a38,s*1.11,3.02,1.4)}
  /* a tuba on the roof, wearing a bow */
  g.box(.5,.2,.08,R_,.5,3.9,1.18,0,0,.3);g.box(.5,.2,.08,R_,.5,3.9,1.18,0,0,-.3);
  g.torus(.46,.15,BR,0,3.22,1.0,0,0,0,6.283,20,9);g.torus(.30,.08,0xc8922a,.02,3.22,1.02,0,0,0,6.283,16,7);g.rod([.44,3.2,1.0],[.5,4.0,1.0],.15,BR,.2,10);g.cyl(.62,.2,.55,BR,.52,4.2,1.0,0,-.12,16);g.torus(.62,.045,0xf4cf70,.55,4.47,1.0,1.5708,.0,0,6.283,20,5);for(let i=0;i<3;i++)g.rod([-.16+i*.14,3.4,1.12],[-.16+i*.14,3.7,1.12],.035,0xf4e2a8,.035,5);g.rod([-.46,3.2,1.0],[-.8,3.55,.8],.05,BR,.05,6);
  const man=(x,z,yw,c,hat)=>{g.at(x,.62,z,yw);g.cyl(.17,.22,.66,c,0,.74,0,0,0,8);g.box(.36,.4,.2,0x3a4660,0,.24,0);g.ball(.16,0xe2b08c,0,1.24,-.02,1,1.1,1,9);g.ball(.05,0xc78a63,0,1.2,-.17,1.8,.5,.6,5);g.cyl(.11,.16,.18,hat,0,1.44,0,0,0,9);g.cyl(.23,.23,.03,hat,0,1.36,0,0,0,11);if(hat===0xc8322b){g.torus(.15,.055,0xfbf6ee,0,1.36,0,1.5708,0,0,6.283,10,5);g.ball(.06,0xfbf6ee,.07,1.56,.05,1,1,1,6)}else g.rod([.12,1.42,.05],[.2,1.64,.1],.02,0xfbf4e6,.01,4);g.torus(.14,.05,0x2f7a46,0,1.07,0,1.5708,0,0,6.283,10,5);for(const s of[-1,1])g.rod([s*.09,.95,-.17],[s*.12,.6,-.2],.03,0xc8322b,.03,4)};
  /* two of the band face backwards at whoever is following */
  g.part(8);man(-.48,1.75,Math.PI,0xfbf4e6,0xc8322b);for(let i=0;i<7;i++)g.box(.04,.42,.26,i%2?R_:0x8d1f1a,-.17+i*.055,.86,-.30);g.box(.12,.46,.3,D,-.26,.86,-.3);g.box(.12,.46,.3,D,.22,.86,-.3);for(let i=0;i<6;i++)g.box(.02,.05,.1,0xfffdf4,.29,.70+i*.065,-.34);g.pop();
  g.part(9);man(.5,1.85,Math.PI,0xf2d7a0,0x8a4a2f);g.rod([0,1.14,-.18],[0,.62,-.52],.04,D,.055,7);g.cyl(.09,.05,.1,D,0,.58,-.55,.6,0,9);g.pop();
  g.part(10);man(.02,.85,Math.PI,0xfbf4e6,0xc8322b);g.pop();g.cyl(.26,.26,.24,R_,.02,1.5,1.28,0,0,14);g.cyl(.265,.265,.04,0xfffdf4,.02,1.63,1.28,0,0,14);g.cyl(.32,.32,.02,BR,.42,1.85,1.2,.15,0,14);
  for(let k=11;k<15;k++){g.part(k);tyre(g,.42,.24)}
  return{g,bones:15,anim(R,s){const b=s.beat||0,q=.5+.5*Math.sin(b*3.1416),l=.86+.34*q,z0=-1.15,dz=l/6,back=z0+l-.24;if(R.trim)R.trim.position.z=back;R.set(0,0,0,0);for(let k=0;k<6;k++)R.set(1+k,0,.03*Math.sin(b*3.1416+k),z0+dz*(k+.5));R.set(7,0,.03*q,back);R.set(8,0,.03*q+.05*Math.abs(Math.sin(b*3.1416)),back,0,0,Math.sin(b*3.1416)*.06);R.set(9,0,.03*q+.05*Math.abs(Math.cos(b*3.1416)),back,0,0,Math.cos(b*3.1416)*.06);R.set(10,0,.03*q,back);const r=-s.roll/.42;R.set(11,-.92,.42,-2.0,r,s.steer||0);R.set(12,.92,.42,-2.0,r,s.steer||0);R.set(13,-.92,.42,1.6+back,r);R.set(14,.92,.42,1.6+back,r)}}},
 /* an early-90s white sedan. Bones: 0 body, 1-4 wheels */
 tempo(){const g=new Geo(),C=0xf6f7f4,K=0x2a2830,Gl=0x2b3a52;g.part(0);
  g.loft([[-2.32,.74,.001,.001],[-2.28,.74,.80,.22],[-2.0,.78,.97,.30],[-1.1,.84,1.0,.36],[1.5,.90,1.0,.36],[2.15,.88,.95,.32],[2.22,.86,.001,.001]].map(s=>[...s,6]),C,18);
  g.loft([[-1.08,1.18,.001,.001],[-1.05,1.19,.88,.02],[-.45,1.46,.82,.28],[-.1,1.52,.81,.33],[.85,1.52,.81,.33],[1.45,1.36,.85,.17],[1.6,1.22,.001,.001]].map(s=>[...s,5]),Gl,16);
  g.loft([[-.42,1.76,.001,.001],[-.3,1.80,.72,.05],[.3,1.83,.80,.07],[.92,1.80,.74,.06],[1.02,1.76,.001,.001]].map(s=>[...s,4]),C,14);
  for(const s of[-1,1]){for(const z of[.28,.98])g.box(.04,.44,.07,C,s*.80,1.52,z);g.box(.05,.09,3.3,K,s*1.005,.80,0);g.box(.24,.14,.2,C,s*.98,1.22,-.82);for(const z of[-.02,.72])g.box(.03,.05,.18,K,s*1.012,1.03,z);
   g.box(.46,.17,.06,0xfff3c8,s*.55,.86,-2.27);g.box(.14,.15,.06,0xf2a23a,s*.86,.86,-2.22);g.box(.56,.22,.06,0xc8322b,s*.56,.98,2.19)}
  g.box(1.9,.24,.22,K,0,.60,-2.2);g.box(1.9,.24,.22,K,0,.62,2.13);g.box(.54,.08,.04,K,0,.88,-2.29);g.box(.5,.2,.03,0xf4f0d8,0,.92,2.22);
  for(let k=1;k<5;k++){g.part(k);tyre(g,.36,.24)}
  return{g,bones:5,anim(R,s){R.set(0,0,0,0);const r=-s.roll/.36;R.set(1,-.93,.36,-1.45,r,s.steer||0);R.set(2,.93,.36,-1.45,r,s.steer||0);R.set(3,-.93,.36,1.4,r);R.set(4,.93,.36,1.4,r)}}},
 /* a big old farm pickup on mud tyres. Bones: 0 body, 1-4 wheels, 5 steering wheel, 6 flag on the whip */
 truck(){const g=new Geo(),T=0x2a9d96,T2=0x1f7a78,C=0xfaf0d8,D=0x2a2834,S=0xd6d9de,Y=0xffcf3a,W_=0x9a6a42;g.part(0);
  g.box(1.0,.16,4.7,D,0,.84,.05);for(const z of[-1.6,1.62]){g.rod([-.8,.60,z],[.8,.60,z],.09,D,.09,7);g.ball(.2,D,z<0?-.2:.0,.60,z,1.1,1,1,8);for(const s of[-1,1]){g.rod([s*.62,.62,z+.12],[s*.56,1.15,z+.22],.055,Y,.055,6)}}
  /* nose, bonnet, cab floor and doors */
  g.loft([[-2.62,1.36,.001,.001],[-2.60,1.36,.92,.35],[-2.45,1.37,.99,.39],[-1.0,1.40,1.02,.41],[-.86,1.40,1.02,.41],[-.84,1.4,.001,.001]].map(s=>[...s,7]),T,20);g.loft([[-2.52,1.74,.001,.001],[-2.46,1.76,.70,.05],[-1.0,1.83,.78,.06],[-.86,1.83,.001,.001]].map(s=>[...s,4]),C,14);
  g.box(1.96,.34,1.55,D,0,1.12,-.10);for(const s of[-1,1]){g.box(.09,.80,1.56,T,s*.985,1.42,-.10);g.box(.10,.16,1.57,C,s*.988,1.44,-.10);g.box(.04,.05,.18,S,s*1.045,1.62,.38);g.box(.10,.05,1.56,T2,s*.985,1.835,-.10)}
  g.box(1.90,.82,.10,T,0,1.42,.66);g.box(1.90,.10,.34,D,0,1.86,-.78);g.box(.72,.16,.16,0x46424f,-.42,1.80,-.66);g.box(1.6,.20,.50,0x9a5a3a,0,1.36,.22);g.box(1.6,.62,.16,0x9a5a3a,0,1.66,.52);
  /* pillars, roof, drip rail */
  for(const s of[-1,1]){g.rod([s*.93,1.84,-.84],[s*.80,2.52,-.46],.05,T,.045,6);g.rod([s*.93,1.84,.64],[s*.82,2.52,.52],.07,T,.06,6);g.box(.05,.04,1.05,S,s*.86,2.53,.03)}g.rod([-.94,1.86,-.84],[.94,1.86,-.84],.04,T,.04,6);
  g.loft([[-.60,2.56,.001,.001],[-.56,2.56,.80,.06],[-.3,2.59,.87,.09],[.45,2.59,.87,.09],[.62,2.56,.80,.05],[.66,2.56,.001,.001]].map(s=>[...s,5]),C,16);
  /* bed with a plank floor, bales, a pumpkin and a spare */
  g.box(1.9,.10,2.0,W_,0,1.10,1.68);for(let i=-3;i<4;i++)g.box(.02,.02,2.0,0x7a5236,i*.26,1.155,1.68);for(const s of[-1,1]){g.box(.10,.74,2.02,T,s*.97,1.39,1.69);g.box(.115,.16,2.03,C,s*.97,1.44,1.69);g.box(.16,.06,2.04,T2,s*.96,1.78,1.69)}g.box(1.96,.72,.10,T,0,1.38,2.68);g.box(1.5,.22,.03,C,0,1.42,2.745);
  g.box(.80,.44,.52,0xd9b85a,-.44,1.38,1.10);g.box(.80,.44,.52,0xcfae50,.42,1.38,1.12);g.box(.80,.42,.52,0xe0c26a,-.02,1.81,1.10,0,.12);for(const x of[-.66,-.22,.20,.64])g.box(.03,.46,.54,0x9a5a3a,x,1.38,1.11);g.ball(.22,0xe8772e,.50,1.34,2.2,1.15,.85,1.15,9);g.rod([.5,1.5,2.2],[.54,1.62,2.18],.03,0x5f7a3a,.02,5);g.cyl(.46,.46,.26,D,-.36,1.30,2.10,0,0,16);g.cyl(.27,.27,.28,S,-.36,1.30,2.10,0,0,12);
  /* a roll bar with lamps on it */
  for(const s of[-1,1]){g.rod([s*.80,1.15,.84],[s*.74,2.66,.84],.05,D,.05,7);g.rod([s*.74,2.6,.84],[s*.80,1.75,1.9],.04,D,.04,6)}g.rod([-.76,2.68,.84],[.76,2.68,.84],.05,D,.05,7);for(const x of[-.54,-.18,.18,.54]){g.cyl(.12,.10,.10,D,x,2.82,.80,1.5708,0,10);g.cyl(.10,.10,.02,0xfff3c8,x,2.82,.74,1.5708,0,10)}
  /* face, bumpers, mirrors, lights, corn stuck in the grille */
  g.box(1.62,.36,.05,D,0,1.38,-2.63);for(let i=0;i<4;i++)g.box(1.06,.035,.06,S,0,1.25+i*.085,-2.65);for(const s of[-1,1]){g.cyl(.15,.15,.08,0xfff3c8,s*.68,1.38,-2.66,1.5708,0,12);g.torus(.16,.025,S,s*.68,1.38,-2.69,0,0,0,6.283,14,5);g.box(.12,.07,.04,0xf2a03a,s*.68,1.10,-2.64);g.box(.09,.26,.05,0xe5352f,s*.90,1.40,2.74);g.rod([s*1.0,1.86,-.62],[s*1.24,1.98,-.66],.02,S,.02,5);g.box(.22,.28,.05,D,s*1.28,2.02,-.66);g.box(.18,.24,.02,0xa8d0dc,s*1.28,2.02,-.63);
   for(const z of[-1.6,1.62]){for(let i=0;i<8;i++){const a=-.1+i*.478,b=a+.478,R_=.74,p=(q,x)=>[s*x,.66+Math.sin(q)*R_,z+Math.cos(q)*R_];g.quad(...(s>0?[p(a,.94),p(a,1.24),p(b,1.24),p(b,.94)]:[p(b,.94),p(b,1.24),p(a,1.24),p(a,.94)]),D);g.quad(...(s>0?[p(b,.94),p(b,1.24),p(a,1.24),p(a,.94)]:[p(a,.94),p(a,1.24),p(b,1.24),p(b,.94)]),D)}g.box(.34,.36,.03,D,s*1.08,.62,z+.82)}}
  g.box(2.0,.20,.16,S,0,.96,-2.76);g.box(1.9,.18,.16,S,0,.96,2.82);g.rod([-.62,.90,-2.86],[-.62,1.30,-2.90],.04,D,.04,6);g.rod([.62,.90,-2.86],[.62,1.30,-2.90],.04,D,.04,6);g.rod([-.64,1.30,-2.90],[.64,1.30,-2.90],.045,D,.045,6);
  for(let i=0;i<5;i++)g.tri([-.42+i*.2,1.2,-2.70],[-.36+i*.2,1.2,-2.70],[-.5+i*.24,1.62+(i%2)*.14,-2.86],i%2?0x98ad4f:0xc3bd72,[0,.5,-1]);
  g.rod([.98,.88,-.9],[.98,.88,.75],.05,S,.05,6);g.rod([-.98,.88,-.9],[-.98,.88,.75],.05,S,.05,6);g.rod([.90,1.75,2.5],[.92,3.3,2.7],.014,D,.008,4);
  const mud=()=>{g.cyl(.60,.60,.44,0x26232c,0,0,0,0,1.5708,18);for(let i=0;i<16;i++){const a=i*.3927;for(const s of[-1,1])g.box(.24,.07,.10,0x3a3642,s*.11,Math.cos(a+s*.1)*.61,Math.sin(a+s*.1)*.61,a+s*.1)}g.cyl(.34,.34,.46,C,0,0,0,0,1.5708,14);g.cyl(.20,.20,.48,T,0,0,0,0,1.5708,10);g.cyl(.08,.08,.51,S,0,0,0,0,1.5708,8)};for(let k=1;k<5;k++){g.part(k);mud()}
  g.part(5);g.torus(.21,.024,D,0,0,0,0,0,0,6.283,16,6);g.box(.40,.03,.02,D,0,0,0);g.rod([0,0,0],[0,0,-.3],.03,D,.03,5);
  g.part(6);g.box(.03,.28,.46,0xff7a26,0,-.15,.24);
  return{g,bones:7,anim(R,s){const mo=s.mon||0,P=s.pitch||0,L_=s.lean||0,bob=(s.bob||0)+mo*.78,at=(x,y,z)=>[x*Math.cos(L_)-(y-.8)*Math.sin(L_),.8+(y-.8)*Math.cos(L_)+x*Math.sin(L_)-z*Math.sin(P)+bob,z*Math.cos(P)+(y-.8)*Math.sin(P)],o=at(0,0,0);R.set(0,o[0],o[1],o[2],P,0,L_);const r=-s.roll/.6,q=-(s.rear??s.roll)/.6;R.set(1,-.98,.60,-1.6,r,s.steer||0);R.set(2,.98,.60,-1.6,r,s.steer||0);R.set(3,-.98,.60,1.62,q);R.set(4,.98,.60,1.62,q);R.set(5,...at(-.42,1.92,-.50),-.45+P,0,(s.steer||0)*2.4);R.set(6,...at(.92,3.28,2.69),0,Math.sin((s.t||0)*7)*.35+(s.steer||0)*.6);if(mo>.01)for(let k=1;k<5;k++){const b=R.bones[k],e=b.elements,w=1+mo*.78;for(const j of[0,1,2,4,5,6,8,9,10])e[j]*=w;e[12]*=1+mo*.30;e[13]=.60*w;e[14]*=1+mo*.10}}}},
 /* the club dinghy: one sail, one rudder, one big idea. Bones: 1 boom and sail, 2 the same sail bellied the other way, 3 rudder */
 tech(){const g=new Geo(),W_=0xfbf6ea,R_=0xc5232c,K=0x2a2834,T=0xc79a63,S=0xd6d9de;g.part(0);
  g.loft([[-2.0,.42,.001,.001],[-1.95,.42,.16,.20],[-1.5,.36,.46,.28],[-.7,.31,.70,.31],[.4,.30,.76,.30],[1.4,.32,.68,.28],[1.9,.36,.58,.22],[1.92,.36,.001,.001]].map(s=>[...s,2.7]),W_,16,R_);
  g.box(.06,.05,3.2,R_,-.69,.60,.25);g.box(.06,.05,3.2,R_,.69,.60,.25);g.loft([[-1.98,.56,.001,.001],[-1.9,.57,.14,.05],[-1.45,.60,.44,.05],[-.85,.62,.64,.05],[-.80,.62,.001,.001]].map(s=>[...s,3]),R_,12);g.box(1.18,.04,2.3,0x9fb7c4,0,.42,.45);for(const s of[-1,1])g.box(.30,.08,2.4,T,s*.54,.62,.45);g.box(1.2,.07,.2,T,0,.62,.05);g.box(1.1,.10,.22,R_,0,.62,1.78);
  g.rod([0,.5,-1.05],[0,6.1,-1.05],.055,S,.03,7);g.box(.05,.9,.42,T,0,-.10,-.1);for(const s of[-1,1])g.rod([0,4.6,-1.05],[s*.66,.6,-.85],.012,S,.012,3);g.tri([0,6.1,-1.05],[0,5.95,-1.05],[.02,6.03,-.55],0xffcf3a,[1,0,0]);g.tri([.02,6.03,-.55],[0,5.95,-1.05],[0,6.1,-1.05],0xffcf3a,[-1,0,0]);
  for(const d of[1,-1]){g.part(d>0?1:2);g.rod([0,1.15,0],[0,1.12,2.75],.042,S,.036,6);const n=9,m=5,F=(i,j)=>{const v=i/n,u=j/m,w=2.65*(1-v)*(1+.10*Math.sin(v*3.14)),y=1.22+v*4.62,z=.05+u*w;return[d*Math.sin(u*3.1416)*.34*(1-v*.55),y,z]};for(let i=0;i<n;i++)for(let j=0;j<m;j++){const a=F(i,j),b=F(i,j+1),c=F(i+1,j+1),e=F(i+1,j),col=i===2?R_:i===3?0xffcf3a:(i+j)%2?0xfffdf6:0xf6f1e4;g.quad(a,b,c,e,col);g.quad(e,c,b,a,col)}for(const i of[2.5,4.6,6.6]){const a=F(i,2.4),b=F(i,5);g.rod(a,b,.014,0xcfc7b8,.014,3)}}
  g.part(3);g.box(.04,.78,.30,T,0,-.18,.12);g.rod([0,.24,.05],[0,.34,-1.0],.03,T,.025,6);
  return{g,bones:4,anim(R,s){R.set(0,0,0,0);const on=(s.boom||0)>=0;R.set(1,0,on?0:-40,-1.05,0,s.boom||0);R.set(2,0,on?-40:0,-1.05,0,s.boom||0);R.set(3,0,.40,1.92,0,(s.steer||0)*1.4)}}},
 ski(){const g=new Geo(),C=0xe5432b,W_=0xfbf4e6,D=0x2a2834;for(const k of[0,1]){g.part(k);g.box(.115,.026,1.62,k?C:C,0,.02,-.02);g.box(.07,.028,.5,W_,0,.022,.1);g.loft([[-1.12,.20,.03,.008],[-1.0,.10,.052,.012],[-.84,.03,.057,.013],[-.80,.02,.057,.013]].map(q=>[...q,4]),C,8);g.box(.13,.10,.34,D,0,.09,.02);g.box(.12,.22,.24,0x3f9c95,0,.20,.04,.12)}
  for(const k of[2,3]){g.part(k);g.rod([0,.06,0],[0,-1.02,0],.012,0xd6d9de,.009,5);g.torus(.05,.010,D,0,-.94,0,1.5708,0,0,6.283,8,4);g.rod([0,.10,0],[0,-.06,0],.022,D,.022,6)}
  return{g,bones:4,anim(R,s){const w=s.wide||.17,e=s.edge||0,tw=s.pizza||0;for(const k of[0,1]){const q=k?1:-1;R.set(k,q*w+(s.off||0),(s.lift&&k===s.liftK?s.lift:0),q*(s.stag||0),s.tip||0,q*tw+(s.spread||0)*q,-e)}const h=s.hands;if(h)for(const k of[0,1]){const q=k?h[1]:h[0];R.set(2+k,q.x,q.y,q.z,s.plant??.7,0,k?.12:-.12)}}}},
 board(){const g=new Geo(),A=0x2f6fb0,B=0xf2b134,D=0x2a2834;g.part(0);const n=12,f=t=>{const z=-.86+t*1.72,q=Math.abs(t-.5)*2,e=Math.max(0,q-.72)/.28;return[z,.155*(1-.13*Math.cos(t*6.283)*0-.18*(1-q*q)*(q<.7?1:0))*(e>0?Math.sqrt(Math.max(.02,1-e*e)):1),.02+.13*e*e]};
  for(let i=0;i<n;i++){const a=f(i/n),b=f((i+1)/n),c=i<4?A:i<8?0xfbf4e6:B;g.quad([-a[1],a[2]+.022,a[0]],[-b[1],b[2]+.022,b[0]],[b[1],b[2]+.022,b[0]],[a[1],a[2]+.022,a[0]],c,[0,1,0]);g.quad([a[1],a[2],a[0]],[b[1],b[2],b[0]],[-b[1],b[2],b[0]],[-a[1],a[2],a[0]],0xe5574a,[0,-1,0])}
  for(const z of[-.27,.27]){g.box(.26,.035,.17,D,0,.055,z,0,z<0?.25:-.12,0);g.box(.05,.20,.16,D,.14,.15,z);g.box(.20,.13,.13,0x4a4650,.0,.12,z)}
  return{g,bones:1,anim(R,s){R.set(0,0,0,0,s.tip||0,0,-(s.edge||0))}}},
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
 /* a touring kayak and its two-bladed paddle */
 kayak(){const g=new Geo(),O=0xf28a2a,W=0xfbf6ea,K=0x26242b;g.part(0);g.loft([[-1.95,.24,.001,.001],[-1.75,.23,.08,.06],[-1.1,.22,.30,.14],[-.2,.22,.42,.18],[.8,.22,.40,.18],[1.55,.22,.22,.12],[1.9,.25,.001,.001]],O,14,W);
  g.torus(.3,.045,K,0,.39,.22,1.5708,0,0,6.283,16,5);g.box(.44,.03,.66,K,0,.37,.22);for(const z of[-.8,1.1]){g.box(.46,.03,.05,K,0,.41,z,0,.5);g.box(.46,.03,.05,K,0,.41,z,0,-.5)}g.cyl(.14,.14,.04,0x3fb6c8,0,.39,1.25,0,0,12);
  g.part(1);g.rod([-1.15,0,0],[1.15,0,0],.028,K,.028,6);for(const s of[-1,1])g.box(.42,.2,.035,W,s*1.3,0,0,s*.5);
  return{g,bones:2,anim(R,o){const a=(o.crank||0)*2.6;R.set(0,0,0,0);R.set(1,0,.82,-.35,0,Math.cos(a)*.45,Math.sin(a)*.55)}}},
 /* ---- the fly-in: five aircraft, nose toward -z, wheels on y=0. Part 1 is the propeller, or the jet's flame ---- */
 plane_cub(){const g=new Geo(),Y=0xffc629,K=0x26242b,W=0xfbf6ea,GL=0x7fb8d8;g.part(0);g.loft([[-2.3,1.25,.001,.001],[-2.15,1.25,.42,.40],[-.9,1.3,.55,.62],[.6,1.28,.46,.55],[2.2,1.35,.2,.24],[3.0,1.4,.05,.07]],Y,12);
  g.box(9.4,.16,1.5,Y,0,2.35,-.45);for(const s of[-1,1]){g.rod([s*.5,.85,-.5],[s*2.6,2.3,-.5],.06,K,.06,5);g.rod([s*.3,.9,-.6],[s*1.05,.32,-.7],.07,K,.07,5);g.cyl(.34,.34,.22,K,s*1.1,.34,-.7,0,1.5708,12)}
  g.box(.9,.5,1.1,GL,0,1.92,-.45);g.ball(.2,0xe0a882,0,1.95,-.3,1,1,1,8);g.box(3.4,.1,.8,Y,0,1.45,2.7);g.box(.1,1.2,.8,Y,0,2.0,2.8,-.25);g.cyl(.14,.14,.12,K,0,.9,2.75,0,1.5708,8);
  g.part(1);g.ball(.16,K,0,0,0,1,1,1.4,8);g.box(2.1,.18,.05,0x8a5a38,0,0,-.05);return{g,bones:2,anim(R,o){R.set(0,0,0,0);R.set(1,0,1.25,-2.42,0,0,(o.t||0)*31)}}},
 plane_bip(){const g=new Geo(),RD=0xd8322b,W=0xfbf6ea,K=0x26242b;g.part(0);g.loft([[-2.0,1.25,.001,.001],[-1.9,1.25,.55,.52],[-.8,1.28,.6,.62],[.5,1.3,.5,.55],[1.9,1.36,.2,.26],[2.6,1.4,.05,.07]],RD,12,W);
  for(const[y,z,w]of[[2.45,-.75,7],[.95,-.45,6.4]]){g.box(w,.14,1.15,RD,0,y,z);for(const s of[-1,1])for(let k=0;k<4;k++)g.box(.34,.02,1.2,W,s*(1+k*.62),y+.075,z,0,s*.35)}for(const s of[-1,1]){g.rod([s*2.3,.95,-.45],[s*2.45,2.45,-.75],.07,K,.07,5);g.rod([s*.35,1.7,-.7],[s*.5,2.45,-.8],.05,K,.05,5);g.rod([s*.3,.9,-.9],[s*.9,.3,-1],.08,K,.08,5);g.ball(.34,RD,s*.92,.34,-1,.6,1,1.4,8)}
  g.ball(.21,0xe0a882,0,2.0,.25,1,1,1,8);g.ball(.23,K,0,2.08,.27,1,.7,1,8);g.box(2.8,.1,.7,RD,0,1.45,2.35);g.box(.1,1.15,.75,W,0,2.0,2.45,-.3);
  g.part(1);g.ball(.2,W,0,0,0,1,1,1.5,8);g.box(2.3,.2,.05,0x8a5a38,0,0,-.05);return{g,bones:2,anim(R,o){R.set(0,0,0,0);R.set(1,0,1.25,-2.12,0,0,(o.t||0)*37)}}},
 plane_kit(){const g=new Geo(),W=0xfbf8f0,BL=0x2f6fd0,K=0x26242b,GL=0x6fa8cc;g.part(0);g.loft([[-2.4,1.2,.001,.001],[-2.2,1.2,.34,.34],[-1,1.25,.55,.56],[.4,1.28,.52,.56],[2.0,1.35,.24,.3],[3.0,1.45,.04,.06]],W,14,BL);
  g.loft([[-1.1,1.75,.02,.02],[-.6,1.9,.38,.34],[.3,1.95,.4,.36],[1.3,1.72,.05,.05]],GL,12);g.ball(.19,0xe0a882,0,1.98,-.1,1,1,1,8);
  for(const s of[-1,1]){g.box(3.9,.12,1.25,W,s*2.3,1.0,-.35,0,s*.04,s*.07);g.box(.7,.14,1.0,BL,s*4.45,1.16,-.28,0,0,s*.07);g.rod([s*.35,.9,-.3],[s*1.1,.32,-.35],.07,W,.07,5);g.ball(.3,BL,s*1.12,.32,-.35,.7,.9,1.5,8);g.box(1.5,.09,.7,W,s*.85,1.45,2.6)}
  g.box(.1,1.25,.8,BL,0,2.05,2.7,-.45);g.rod([0,.9,-1.6],[0,.32,-1.75],.06,W,.06,5);g.cyl(.22,.22,.16,K,0,.24,-1.75,0,1.5708,10);
  g.part(1);g.cyl(0,.24,.5,BL,0,0,-.18,-1.5708,0,10);g.box(1.9,.15,.05,K,0,0,0);return{g,bones:2,anim(R,o){R.set(0,0,0,0);R.set(1,0,1.2,-2.45,0,0,(o.t||0)*41)}}},
 plane_war(){const g=new Geo(),S=0xc9ced4,D=0x8a929c,RD=0xd8322b,YE=0xffc629,K=0x26242b,GL=0x6fa8cc;g.part(0);g.loft([[-3.0,1.45,.001,.001],[-2.85,1.45,.38,.4],[-1.4,1.45,.55,.66],[.4,1.45,.52,.66],[2.4,1.55,.24,.34],[3.6,1.65,.04,.08]],S,14,D);
  g.loft([[-.7,2.05,.02,.02],[-.2,2.3,.32,.28],[.6,2.3,.32,.26],[1.4,2.05,.04,.04]],GL,10);g.ball(.18,0xe0a882,0,2.3,.1,1,1,1,8);g.loft([[-1.0,.9,.02,.02],[-.2,.82,.3,.24],[.9,.86,.26,.2],[1.4,1.0,.02,.02]],D,10);
  for(const s of[-1,1]){g.box(4.6,.14,1.55,S,s*2.6,1.15,-.5,0,s*.1,s*.09);g.box(.5,.16,1.0,YE,s*5.0,1.38,-.26,0,s*.1,s*.09);g.box(1.0,.02,1.5,K,s*3.4,1.3,-.44,0,s*.1,s*.09);g.box(1.7,.1,.85,S,s*.95,1.7,3.0,0,s*.12);g.rod([s*1.2,1.1,-.6],[s*1.35,.42,-.7],.08,D,.08,5);g.cyl(.42,.42,.26,K,s*1.4,.42,-.7,0,1.5708,12)}
  g.box(.12,1.5,1.0,RD,0,2.45,3.15,-.4);g.cyl(.16,.16,.12,K,0,.6,2.9,0,1.5708,8);
  g.part(1);g.cyl(0,.4,.8,RD,0,0,-.3,-1.5708,0,12);for(let i=0;i<4;i++){const a=i*1.5708;g.box(.16,1.5,.05,K,Math.sin(a)*.72,Math.cos(a)*.72,0,0,0,-a)}return{g,bones:2,anim(R,o){R.set(0,0,0,0);R.set(1,0,1.45,-3.02,0,0,(o.t||0)*29)}}},
 plane_jet(){const g=new Geo(),G1=0x9aa4b0,G2=0x78828e,K=0x26242b,GL=0xd9a83c,FL=0xff8a2a,FL2=0xfff0b0;g.part(0);g.loft([[-5.0,1.5,.001,.001],[-3.6,1.5,.34,.34],[-2,1.55,.58,.58],[.5,1.5,.85,.6],[2.8,1.5,.7,.55],[3.9,1.5,.46,.46]],G1,14,G2);
  g.loft([[-3.1,1.95,.02,.02],[-2.5,2.22,.3,.28],[-1.4,2.22,.32,.28],[-.4,2.0,.05,.05]],GL,10);g.cyl(.52,.44,.5,K,0,1.5,4.05,1.5708,0,14);g.box(.9,.45,1.8,G2,0,.95,-.9);
  for(const s of[-1,1]){g.tri([s*.7,1.45,-1.2],[s*4.4,1.45,2.0],[s*.7,1.45,2.3],G1,[0,1,0]);g.tri([s*.7,1.4,2.3],[s*4.4,1.4,2.0],[s*.7,1.4,-1.2],G2,[0,-1,0]);g.box(.14,.14,1.5,0xfbf6ea,s*4.4,1.45,1.8);g.tri([s*.6,1.5,2.6],[s*2.4,1.5,4.3],[s*.5,1.5,3.9],G1,[0,1,0]);g.tri([s*.5,1.45,3.9],[s*2.4,1.45,4.3],[s*.6,1.45,2.6],G2,[0,-1,0]);
   g.tri([s*.55,1.9,2.0],[s*1.05,3.5,3.9],[s*.55,1.9,3.7],G1,[s,0,0]);g.tri([s*.55,1.9,3.7],[s*1.05,3.5,3.9],[s*.55,1.9,2.0],G2,[-s,0,0]);g.rod([s*.7,1.0,.6],[s*1.1,.35,.7],.09,G2,.09,5);g.cyl(.34,.34,.24,K,s*1.15,.34,.7,0,1.5708,10)}
  g.rod([0,1.0,-2.6],[0,.3,-2.7],.08,G2,.08,5);g.cyl(.26,.26,.18,K,0,.26,-2.7,0,1.5708,10);
  g.part(1);g.cyl(.02,.4,2.6,FL,0,0,1.3,1.5708,0,10);g.cyl(.02,.22,1.6,FL2,0,0,.8,1.5708,0,8);return{g,bones:2,anim(R,o){R.set(0,0,0,0);R.set(1,0,1.5,o.boost?4.3+Math.sin((o.t||0)*60)*.12:.6,0,0,0)}}},
 swan(){const g=new Geo(),S=0xfcf8f0;g.part(0);g.loft([[-1.25,.42,.001,.001],[-1.15,.40,.35,.22],[-.6,.42,.72,.42],[.2,.44,.80,.46],[.9,.50,.55,.40],[1.35,.72,.25,.22],[1.6,.95,.001,.001]],S,16,0xd9d2c6);
  g.box(.9,.5,.9,0x3f9c95,0,.78,.15);g.box(.8,.12,.5,0xe5574a,0,.92,.30);g.box(.8,.5,.10,0xe5574a,0,1.15,.55,-.2);
  for(const s of[-1,1])g.loft([[-.5,.72,.001,.001],[-.35,.76,.10,.22],[.3,.86,.13,.34],[.95,1.0,.09,.24],[1.35,1.18,.001,.001]].map(q=>q),0xf3ede1,10);
  const n=g.p.length/9,per=10*4*2;for(let k=0;k<2;k++){const s=k?1:-1,a=(n-per*(2-k))*9;for(let i=a;i<a+per*9;i+=3)g.p[i]+=s*.74}
  const nk=[[0,.55,-1.0],[0,.95,-1.32],[0,1.4,-1.30],[0,1.8,-1.08],[0,2.1,-1.12],[0,2.22,-1.34]];for(let i=1;i<nk.length;i++)g.cap(nk[i-1],nk[i],.15-.012*i,S,9);g.ball(.17,S,0,2.22,-1.38,.9,.95,1.2,10);g.rod([0,2.18,-1.52],[0,2.10,-1.78],.075,0xf4801e,.03,7);g.ball(.06,0x2a2430,0,2.25,-1.54,1.2,.8,.7,6);for(const s of[-1,1])g.ball(.024,0x2a2430,s*.135,2.28,-1.44,1,1,1,6);
  return{g,bones:1,anim(R){R.set(0,0,0,0)}}},
};
/* what glows on the van: strings of bulbs, lit tree, and the band's name on both sides */
export function vanTrim(R,ink){const LT=[0xff4a3a,0x5fe07a,0xffd94a,0x6fc4ff,0xff8ae0],g=new Geo(),f=new Geo(),T=new THREE.Group();for(const s of[-1,1]){for(let i=0;i<17;i++)g.ball(.062,LT[i%5],s*1.17,2.72-.07*Math.abs(Math.sin(i*.8)),.24+i*.148,1,1,1,5);for(let i=0;i<9;i++)f.ball(.058,LT[(i+2)%5],s*1.05,2.60,-2.3+i*.14,1,1,1,5)}for(let i=0;i<13;i++)g.ball(.062,LT[(i+1)%5],-1.02+i*.17,2.66,2.72,1,1,1,5);for(let i=0;i<9;i++)f.ball(.058,LT[i%5],-.84+i*.21,2.58,-2.44,1,1,1,5);
 for(let i=0;i<16;i++){const a=i*2.4,h=i/16;g.ball(.052,LT[i%5],-.42+Math.cos(a)*(.56-h*.46),3.02+h*1.28,2.05+Math.sin(a)*(.56-h*.46),1,1,1,5)}for(let i=0;i<5;i++)g.rod([-.42,4.62,2.05],[-.42+Math.sin(i*1.257)*.17,4.62+Math.cos(i*1.257)*.17,2.05],.035,0xffe27a,.01,4);
 const m=ink({glow:1}),A=new THREE.Mesh(g.build(),m),B=new THREE.Mesh(f.build(),m);for(const q of[A,B]){q.frustumCulled=false;q.renderOrder=2}T.add(A);R.group.add(T,B);R.trim=T;
 const c=document.createElement('canvas');c.width=768;c.height=128;const x=c.getContext('2d');x.fillStyle='#1f5a38';x.fillRect(0,0,768,128);x.strokeStyle='#f4d79a';x.lineWidth=6;x.strokeRect(6,6,756,116);x.textAlign='center';x.textBaseline='middle';x.fillStyle='#fdf6e2';x.font='800 60px "National Park",Arial,sans-serif';x.fillText('THE BUTTERKÄSE BOYS',384,48,710);x.fillStyle='#ffd257';x.font='800 32px "National Park",Arial,sans-serif';x.fillText('HOLIDAY POLKA  ·  WEDDINGS  ·  RIDES HOME',384,99,710);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.NoColorSpace;t.anisotropy=4;for(const s of[-1,1]){const p=new THREE.Mesh(new THREE.PlaneGeometry(2.3,.383),new THREE.MeshBasicMaterial({map:t,fog:false}));p.position.set(s*1.152,3.02,1.4);p.rotation.y=s*1.5708;p.renderOrder=3;T.add(p)}return R}
/* the glass round the pilot: almost nothing, except where it curves away from you */
export function bubble(U){const m=new THREE.Mesh(new THREE.SphereGeometry(1.48,36,26),new THREE.ShaderMaterial({uniforms:U,transparent:true,depthWrite:false,vertexShader:'varying vec3 vN,vW;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vN=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*w;}',fragmentShader:'uniform vec3 uEye,uSun,uSky1,uSky2;varying vec3 vN,vW;void main(){vec3 n=normalize(vN),v=normalize(uEye-vW);float d=dot(n,v);float f=pow(1.-max(d,0.),2.6);vec3 r=reflect(-v,n);float w=smoothstep(.60,.64,r.y)*(1.-smoothstep(.80,.84,r.y))*step(r.x,-.05);float s=smoothstep(.975,.985,dot(r,uSun));gl_FragColor=vec4(mix(mix(uSky1,uSky2,.5),vec3(1.),max(w*.6,s)),clamp(.07+f*.62+w*.22+s*.8,0.,.92));}'}));m.position.set(0,1.72,-.72);m.scale.set(1,.99,1.02);m.renderOrder=6;return m}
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
 if(o.spots){const S=rgb(o.spots===1?0x2a262e:0xa8642c),q=o.spots===1?4.2:6;for(let i=0;i<g.p.length;i+=9){const k=(j)=>(g.p[i+j]+g.p[i+3+j]+g.p[i+6+j])/3;if(noise(k(0)*q+9,k(2)*q+k(1)*q+9)>(o.spots===1?.56:.5))for(let j=0;j<9;j+=3){g.c[i+j]=S.r;g.c[i+j+1]=S.g;g.c[i+j+2]=S.b}}}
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
 cow:()=>quad({l:1.75,w:.46,h:.78,c:0xfbf6ec,b:0xf0d8d0,neck:[.45,.22],head:.24,muz:[1.55,.62],nosec:0xe9b8b0,earl:.8,tail:.2,hump:0,spots:1}),
 coyote:()=>quad({l:.92,w:.19,h:.54,c:0xb59a78,b:0xe0d0b4,neck:[.26,.26],head:.14,muz:[1.8,.42],nosec:0xe0d0b4,earl:1.5,tail:.44}),
 giraffe:()=>quad({l:1.6,w:.42,h:1.9,c:0xe2a94e,b:0xf2dcae,neck:[.75,2.0],head:.22,muz:[1.7,.55],earl:.9,tail:.4,spots:2}),
 lion:()=>quad({l:1.35,w:.34,h:.72,c:0xd9a552,b:0xe8c484,neck:[.34,.26],head:.24,muz:[1.3,.55],ear:'round',neckc:0xa8642c,nosec:0xe8c484,tail:.55}),
 crane:()=>bird({s:1.2,w:1.6,c:0xa9a4a2,b:0xb9b0a8,neck:.62,hd:0xc8382f,bill:.42,bw:.03,bc:0x4a4650,tip:0x4a4650,leg:.85,lc:0x3a3640}),
 loon:()=>bird({s:.8,w:.8,c:0x24242e,b:0xf4f1ea,neck:.16,hd:0x1f2a2c,bill:.26,bw:.04,bc:0x24242e}),
 pigeon:()=>bird({s:.42,w:.5,c:0x8a93a6,b:0xa9afbd,hd:0x5f7a80,bill:.14,leg:.10,lc:0xd98a8a}),
 falcon:()=>bird({s:.75,w:1.2,c:0x4f5a6e,b:0xeae3d4,hd:0x343a4a,bill:.18,bw:.05,tip:0x343a4a}),
 plover:()=>bird({s:.34,w:.4,c:0xd8c8a8,b:0xfbf6ee,hd:0xe6dac0,bill:.14,bc:0xf4801e,leg:.14,lc:0xf4801e}),
 musky(){const g=new Geo(),c=0x8a8f5a;g.part(0);g.loft([[-1.0,0,.001,.001],[-.95,0,.08,.05],[-.6,.01,.14,.12],[.1,0,.17,.17],[.7,0,.10,.11]],c,10,0xe9e2c4);for(let i=0;i<9;i++)for(const s of[-1,1])g.ball(.035,0x5a5f3a,s*.15,.04-(i%3)*.04,-.5+i*.13,.4,1.6,.6,5);g.tri([0,.12,.4],[0,.30,.62],[0,.10,.66],0xa8562f);g.tri([0,.10,.66],[0,.30,.62],[0,.12,.4],0xa8562f);g.part(1);g.quad([0,.06,0],[0,.26,.34],[0,-.26,.34],[0,-.06,0],0xa8562f);g.quad([0,-.06,0],[0,-.26,.34],[0,.26,.34],[0,.06,0],0xa8562f);return{g,bones:2,pose(R,s){R.set(0,0,0,0,s.pitch||0,Math.sin(s.ph)*.2,s.roll||0);R.set(1,0,0,.68,0,Math.sin(s.ph-1)*.6)}}},
 /* the enormous old snapping turtle who lives on the North Branch */
 snapper(){const g=new Geo(),c=0x5a5f42,sh=0x4a4a38;g.part(0);g.loft([[-1.0,.55,.001,.001],[-.9,.55,.55,.22],[-.4,.62,.92,.46],[.3,.62,.95,.48],[.9,.55,.6,.28],[1.05,.5,.001,.001]],sh,14,0xb0a070);for(let i=0;i<3;i++)for(let j=0;j<4;j++)g.cyl(0,.17,.16,0x5f5d45,(i-1)*.45,1.03-Math.abs(i-1)*.12-(j===3?.12:0),-.55+j*.38,0,0,5);for(const s of[-1,1])for(const z of[-.6,.65]){g.cap([s*.6,.42,z],[s*1.15,.14,z+(z<0?-.25:.25)],.19,c,8);for(let k=0;k<3;k++)g.rod([s*1.2,.08,z+(z<0?-.3:.3)+(k-1)*.1],[s*1.38,.04,z+(z<0?-.38:.38)+(k-1)*.12],.03,0xd8cba0,.008,4)}g.rod([0,.45,.9],[.2,.12,1.9],.16,c,.03,7);g.part(1);g.rod([0,-.1,.2],[0,.05,-.45],.27,c,.24,9);g.ball(.31,c,0,.08,-.62,1,.85,1.15,10);g.cyl(0,.14,.2,0xc8b98a,0,.04,-.98,-1.9,0,6);for(const s of[-1,1])g.ball(.05,0xffcf3a,s*.2,.2,-.76,1,1,1,6),g.ball(.026,0x1f181c,s*.225,.21,-.80,1,1,1,5);return{g,bones:2,pose(R,s){R.set(0,0,0,0);R.set(1,0,.62,-.88,(s.hd||0),s.hy||0,0,0)}}},
 otter(){return quad({l:.95,w:.17,h:.18,c:0x6b4a38,b:0xb08a6a,neck:[.22,.06],head:.14,muz:[1.15,.6],ear:'round',tail:.6})},
};
