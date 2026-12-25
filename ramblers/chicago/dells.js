/* The Dells: a three-lap go-kart race, and The Lumberjack, a wooden coaster you can really ride. */
import{THREE,Geo,Rig,ink}from'./engine.js';
import{Rider}from'./models.js';
import*as L from'./layout.js';
const{clamp,lerp,KART,COASTER:C,DELLS}=L,rnd=Math.random,hyp=Math.hypot,wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
const ORD=['1st','2nd','3rd','4th','5th','6th','7th','8th'];

/* ================= racing: go-karts here, and runners on the cross country course ================= */
export const Karts=O=>Race(O,kartRace()),Runners=O=>Race(O,footRace(O));
function Race(O,R){ /* O: scene, sfx(name,v), pop(text,sub), over(place,seconds) */
const P=R.pts,N=P.length,LAPS=R.laps;let karts=null,G=null;
const build=()=>{if(!karts)karts=Array.from({length:R.n||4},(_,i)=>i).map(i=>{const m=R.make(i);m.g.visible=false;O.scene.add(m.g);return Object.assign(m,{i,x:0,z:0,yaw:0,v:0,at:0,lap:0,done:0,side:(R.side||[0,-1.8,1.8,-.8])[i]*R.spread})})};
/* where a point sits against the track: nearest step (searching near the last one) and how far off it */
const locate=(x,z,at)=>{let bi=at,bd=1e9,qx=0,qz=0,bt=0;for(let k=-8;k<=8;k++){const i=(at+k+N)%N,a=P[i],b=P[(i+1)%N],dx=b[0]-a[0],dz=b[1]-a[1],t=clamp(((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz||1),0,1),px=a[0]+dx*t,pz=a[1]+dz*t,d=hyp(x-px,z-pz);if(d<bd){bd=d;bi=i;qx=px;qz=pz;bt=t}}return{i:bi,d:bd,x:qx,z:qz,t:bt}};
const head=i=>{const a=P[(i+N)%N],b=P[(i+1)%N];return Math.atan2(-(b[0]-a[0]),-(b[1]-a[1]))};
function start(){build();G={st:'grid',t:0,juice:1,place:1,ix:0,count:4,cam:null};
 karts.forEach((k,i)=>{const back=R.grid[i],at=(N-back+N)%N,side=(i%2?-1.5:1.5)*R.spread,h=head(at);Object.assign(k,{x:P[at][0]+Math.cos(h)*side,z:P[at][1]-Math.sin(h)*side,yaw:h,v:0,at,lap:-1,done:0});k.g.visible=true});
 draw(0)}
function stop(){G=null;if(karts)for(const k of karts)k.g.visible=false}
const draw=dt=>{for(const k of karts){k.g.position.set(k.x,R.y(k.x,k.z),k.z);k.g.rotation.y=k.yaw;if(k.tick)k.tick(k.v,dt)}};
const prog=k=>k.lap*N+k.at;
function step(dt,ix,iy,boost){if(!G)return null;const me=karts[0];G.t+=dt;G.ix=ix;
 if(G.st==='grid'){const n=3-Math.floor(G.t/.9);if(n!==G.count){G.count=n;if(n>0){O.pop(''+n,'');O.sfx('beep',0)}else{G.st='race';G.t=0;O.pop('Go!','');O.sfx('beep',1)}}draw(dt)}
 else{for(const k of karts){const mine=k===me;let want,turn;
    if(mine&&!k.done){const b=boost&&G.juice>.02;G.juice=clamp(G.juice+dt*(b?-.4:.13),0,1);want=iy>.45?R.slow:b?R.fast:R.base;turn=-clamp(ix,-1,1)*R.turn*Math.min(1,k.v/R.grip);/* a touch of help to stay on: with the stick at rest it follows the bends */if(R.assist){const ah=(k.at+3)%N,a=P[ah],aim=Math.atan2(-(a[0]-k.x),-(a[1]-k.z));turn+=clamp(wrap(aim-k.yaw)*3,-2.4,2.4)*(1-Math.min(1,Math.abs(ix)*1.4))}}
    else{const ahead=(k.at+4)%N,a=P[ahead],h=head(ahead),side=k.side+Math.sin(G.t*.7+k.i*2)*.6,tx=a[0]+Math.cos(h)*side,tz=a[1]-Math.sin(h)*side,aim=Math.atan2(-(tx-k.x),-(tz-k.z));turn=clamp(wrap(aim-k.yaw)*4,-2.8,2.8);
     const gap=prog(k)-prog(me);want=(R.paces?R.paces[k.i]:R.ai+k.i*R.step)+(gap<-6?R.base*.1:gap>8?-R.base*.075:0)-Math.min(R.base*.22,Math.abs(wrap(head((k.at+6)%N)-k.yaw))*R.base*.18);if(k.done)want=R.base*.45}
    k.v=lerp(k.v,want,1-Math.exp(-dt*(want<k.v?3:1.5)));k.yaw+=turn*dt;k.x-=Math.sin(k.yaw)*k.v*dt;k.z-=Math.cos(k.yaw)*k.v*dt;
    let q=locate(k.x,k.z,k.at);const lim=R.w-.65;if(q.d>lim){k.x=q.x+(k.x-q.x)/q.d*lim;k.z=q.z+(k.z-q.z)/q.d*lim;k.v*=1-Math.min(.6,dt*2.2);const h=head(q.i);k.yaw+=wrap(h-k.yaw)*Math.min(1,dt*2.5);if(mine&&R.bump&&k.v>9&&!G.bumped){O.sfx('bump');G.bumped=.5}}
    if(k.at>N*.75&&q.i<N*.25){k.lap++;if(mine&&k.lap>0&&k.lap<LAPS){O.pop(k.lap===LAPS-1?'Last lap':`Lap ${k.lap+1}`,'');O.sfx('lap')}if(k.lap>=LAPS&&!k.done){k.done=G.t}}else if(k.at<N*.25&&q.i>N*.75)k.lap--;k.at=q.i}
  G.bumped=Math.max(0,(G.bumped||0)-dt);
  for(let i=0;i<karts.length;i++)for(let j=i+1;j<karts.length;j++){const a=karts[i],b=karts[j],dx=b.x-a.x,dz=b.z-a.z,d=hyp(dx,dz);if(d<R.body&&d>.01){const w=(R.body-d)/d*.5;a.x-=dx*w;a.z-=dz*w;b.x+=dx*w;b.z+=dz*w;a.v*=1-dt;b.v*=1-dt}}
  G.place=1+karts.slice(1).filter(k=>me.done?k.done&&k.done<me.done:k.done||prog(k)>prog(me)).length;draw(dt);
  if(me.done&&G.t>me.done+1.6){const pl=G.place,t=me.done;stop();O.over(pl,t);return null}}
 return{x:me.x,y:R.y(me.x,me.z),z:me.z,yaw:me.yaw}}
return{start,stop,step,press(){},get on(){return!!G},get state(){return G},get karts(){return karts},
 label(){return G&&G.st==='grid'?'Ready':'Go'},
 meter(){return G?[LAPS>1?`Lap ${clamp(karts[0].lap+1,1,LAPS)} of ${LAPS} · ${ORD[G.place-1]} place`:`${ORD[G.place-1]} place · ${Math.floor(G.st==='race'?G.t:0)} s`,G.juice]:['',0]},
 camera(dt,pos,look){const k=karts[0];if(G.cam===null)G.cam=k.yaw;G.cam+=wrap(k.yaw-G.cam)*Math.min(1,dt*4);const fx=-Math.sin(G.cam),fz=-Math.cos(G.cam);const y=R.y(k.x,k.z);G.cy=G.cy===undefined?y:lerp(G.cy,y,1-Math.exp(-dt*5));pos.set(k.x-fx*R.back,G.cy+R.up,k.z-fz*R.back);look.set(k.x+fx*4,G.cy+R.look,k.z+fz*4)}}}
/* ---- what you race in ---- */
function kartRace(){const kartGeo=col=>{const g=new Geo(),K=0x26242b,S=0xc9c6c4;g.box(1.05,.12,1.9,K,0,.26,0);g.box(1.18,.2,.55,col,0,.42,-.78);g.box(.5,.16,.5,col,0,.56,-.58,-.35);g.box(.24,.26,.9,col,-.5,.4,.2);g.box(.24,.26,.9,col,.5,.4,.2);g.box(.55,.5,.14,col,0,.66,.62,.18);g.box(.55,.1,.5,K,0,.42,.38);
 g.box(.5,.4,.45,0x4a4852,0,.5,.92);g.cyl(.06,.06,.5,S,.3,.62,1.05,1.2,0,6);g.rod([0,.5,-.5],[0,.82,-.2],.03,S,.03,5);g.torus(.19,.03,K,0,.83,-.18,-.9,0,0,6.283,12,4);
 for(const[x,z,r]of[[-.66,-.68,.24],[.66,-.68,.24],[-.7,.72,.3],[.7,.72,.3]]){g.cyl(r,r,.3,K,x,r,z,0,1.5708,14);g.cyl(r*.5,r*.5,.32,0xf2ead8,x,r,z,0,1.5708,8)}return g};
return{pts:KART.pts,w:KART.w,laps:3,grid:[6,4,6,8],spread:1,slow:5,base:16.2,fast:21.5,ai:14.6,step:.45,turn:2.5,grip:7,assist:false,bump:true,body:1.5,back:7.5,up:4.6,look:.7,y:()=>DELLS.y+.02,
 make(i){const[col,skin]=[[0xd8432b,'city'],[0x2f6fd0,'river'],[0xf2b632,'plum'],[0x3f9c55,'louie']][i],g=new THREE.Group(),r=new Rider(skin),m=new THREE.Mesh(kartGeo(col).build(),ink());g.add(m,r.g);const p=r.p;p.hip.set(0,.56,.3);p.lean=-.08;p.fl.set(-.2,.32,-.68);p.fr.set(.2,.32,-.68);p.kl.set(-.3,1,-.4);p.kr.set(.3,1,-.4);p.hl.set(-.17,.86,-.18);p.hr.set(.17,.86,-.18);r.snap();return{g}}}}
function footRace(O){return{n:8,paces:[0,8.8,8.3,7.8,7.3,6.8,6.4,6],side:[0,-1.8,1.8,-.8,.9,-1.4,1.4,0],pts:L.XC.pts,w:L.XC.w,laps:1,grid:[4,4,5,5,3,3,2,2],spread:1.2,slow:4,base:9.4,fast:13,ai:8.6,step:.35,turn:2.6,grip:4,assist:true,bump:false,body:1,back:6.5,up:3.6,look:1.1,y:(x,z)=>O.ground(x,z),
 make(i){const r=new Rider(['xclions','xchawks','xcowls','xcelks','xcrams','xcwolves','xcotters','xctoads'][i]),g=new THREE.Group();g.add(r.g);let ph=i*1.7;return{g,tick(v,dt){const q=r.p,k=clamp((v-.5)/6,0,1),a=(ph+=dt*v*1.2),s=Math.sin(a),c=Math.cos(a);q.hip.set(0,.93-.04*k+Math.abs(c)*.07*k,0);q.lean=.1+.26*k;q.fl.set(-.13,Math.max(0,c)*.34*k,-s*.48*k);q.fr.set(.13,Math.max(0,-c)*.34*k,s*.48*k);q.hl.set(-.34,.95+.2*k,s*.34*k-.06);q.hr.set(.34,.95+.2*k,-s*.34*k-.06);q.el.set(-.7,-.5,.5);q.er.set(.7,-.5,.5);r.ease(dt||.016,16)}}}}}


/* ================= The Lumberjack ================= */
export function Coaster(O){ /* O: scene, sfx(name,v), pop(text,sub), over(), bail(x,y,z,yaw,speed,vy) */
let train=null,rider=null,G=null,s=C.st,v=0,wait=5,go=0,seat=false;
const VX=new THREE.Vector3(),VU=new THREE.Vector3(),VR=new THREE.Vector3(),at=[0,0,0];
function build(){if(train)return;const g=new Geo(),K=0x26242b,RD=0xd8432b,YE=0xffc93a,WH=0xfbf6ea;
 for(let k=0;k<3;k++){g.part(k);g.box(1.25,.55,1.9,k?RD:YE,0,.55,0);g.box(1.3,.12,1.95,WH,0,.86,0);g.box(1.1,.7,.18,k?YE:RD,0,1.05,.82,.1);g.box(1.05,.45,.2,k?YE:RD,0,.95,-.86,-.3);for(const x of[-.55,.55])for(const z of[-.65,.65])g.cyl(.17,.17,.14,K,x,.17,z,0,1.5708,8);g.rod([-.5,1.05,-.45],[.5,1.05,-.45],.05,K,.05,5);
  if(k)for(const x of[-.3,.3]){g.cap([x,.9,.35],[x,1.28,.4],.17,[0x45b8e8,0xf4a6c8,0x6aa66a,0x8a6ad0][k*2-2+(x>0)],8);g.ball(.17,0xe0a882,x,1.6,.38,1,1,1,8);for(const q of[-1,1])g.rod([x+q*.14,1.2,.36],[x+q*.3,1.75,.2],.05,0xe0a882,.05,4)}}
 g.part(0);g.ball(.14,YE,0,.75,-1.02,1,1,1,8);
 train=new Rig(g,3,{hull:.018});train.group.visible=false;O.scene.add(train.group);
 rider=new Rider('city');const p=rider.p;p.hip.set(0,.62,.2);p.lean=-.04;p.fl.set(-.14,.2,-.45);p.fr.set(.14,.2,-.45);p.kl.set(-.2,1,-.5);p.kr.set(.2,1,-.5);p.hl.set(-.3,1.05,-.42);p.hr.set(.3,1.05,-.42);rider.snap();rider.g.matrixAutoUpdate=false;rider.g.visible=false;O.scene.add(rider.g)}
/* gravity, a chain up the first hill, a little friction, never quite stopping */
function speed(u,v,dt,push){const q=L.coastAt(C,u),d=((u%C.L)+C.L)%C.L,lift=d>C.lift[0]&&d<C.lift[1]+2&&q.t[1]>.05;v-=q.t[1]*9.8*dt;v-=v*(v>19?.04:.012)*dt;if(push)v+=(lift?8:4)*dt;if(lift)v=Math.max(v,push?12:7);return clamp(v,6,push?32:28)}
function place(u){const gap=[0,2.2,4.4];for(let k=0;k<3;k++){const q=L.coastAt(C,u-gap[k]),T=q.t;VX.set(-T[0],-T[1],-T[2]);VU.set(...q.u);VR.crossVectors(VU,VX).normalize();VU.crossVectors(VX,VR);train.bones[k].makeBasis(VR,VU,VX).setPosition(q.p[0]+VU.x*.02,q.p[1]+VU.y*.02,q.p[2]+VU.z*.02)}
 if(rider.g.visible){rider.g.matrix.copy(train.bones[0]);rider.g.matrixWorldNeedsUpdate=true}}
/* every frame: the train goes round on its own when nobody is aboard */
function update(dt,px,pz){const d=hyp(px-(DELLS.x0+DELLS.x1)/2,pz-(DELLS.z0+DELLS.z1)/2),near=d<300||!!G;if(!near){if(train)train.group.visible=false;return}build();train.group.visible=true;
 if(!G){if(wait>0){wait-=dt;v=0}else{v=speed(s,v||6,dt,false);const o=s;s+=v*dt;go+=v*dt;if(go>=C.L){s=C.st;go=0;wait=8;v=0}}place(s)}}
function start(){build();s=C.st;v=0;go=0;G={t:0,clack:0,hill:0,cam:new THREE.Vector3()};rider.g.visible=!seat;train.group.visible=true;place(s)}
function stop(){G=null;if(rider)rider.g.visible=false;s=C.st;v=0;go=0;wait=6}
function step(dt,ix,iy,boost){if(!G)return null;G.t+=dt;if(G.t>1.2){v=speed(s,v||5,dt,boost);s+=v*dt;go+=v*dt}
 const q=L.coastAt(C,s);place(s);
 if((G.clack-=v*dt)<0){G.clack=q.t[1]>.1&&v<13?1.1:3;if(G.t>1.2)O.sfx('clack',q.t[1]>.1&&v<13?1:.5)}
 if(q.t[1]<-.4&&!G.hill){G.hill=1;if(v>9){O.sfx('whoo');O.pop('Hands up!','')}}else if(q.t[1]>0)G.hill=0;
 if(go>=C.L-.5){stop();O.over();return null}
 return{x:q.p[0],y:q.p[1]+.5,z:q.p[2],yaw:Math.atan2(-q.t[0],-q.t[2]),speed:v,vy:v*q.t[1]}}
/* out you go: over the side with a parachute */
function press(){if(!G||G.t<1.5)return;const q=L.coastAt(C,s),sp=v;stop();O.bail(q.p[0],q.p[1]+1.6,q.p[2],Math.atan2(-q.t[0],-q.t[2]),sp,sp*q.t[1])}
return{start,stop,step,press,update,get on(){return!!G},get state(){return G},get s(){return s},get seat(){return seat},toggle(){seat=!seat;if(rider&&G)rider.g.visible=!seat},
 label(){return'Jump out'},
 meter(){return G?[`${Math.round(v*2.237)} mph · ${Math.max(0,Math.round(C.L-go))} m of track left`,clamp(go/C.L,0,1)]:['',0]},
 camera(dt,pos,look){const q=L.coastAt(C,s),T=q.t,U=q.u;
  if(seat){pos.set(q.p[0]+U[0]*1.95-T[0]*.1,q.p[1]+U[1]*1.95-T[1]*.1,q.p[2]+U[2]*1.95-T[2]*.1);look.set(q.p[0]+T[0]*9+U[0]*1.2,q.p[1]+T[1]*9+U[1]*1.2,q.p[2]+T[2]*9+U[2]*1.2)}
  else{const b=L.coastAt(C,s-8);pos.set(b.p[0]+b.u[0]*4.6,b.p[1]+b.u[1]*4.6,b.p[2]+b.u[2]*4.6);look.set(q.p[0]+T[0]*3,q.p[1]+T[1]*3+.8,q.p[2]+T[2]*3)}}}}
