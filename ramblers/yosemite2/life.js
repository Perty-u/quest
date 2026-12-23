/* Everything that moves by itself: the wildlife, the shuttles, the climbers, and Buster */
import{THREE,U,Geo,Rig,ink}from'./engine.js';
import*as L from'./layout.js';import*as W from'./world.js';import{ANIMALS,Rider,R0}from'./models.js';
const{clamp,lerp,sm,rng}=L,{scene,puff,burst}=W;const R=Math.random,rnd=(a,b)=>a+(b-a)*R(),wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
const wv=(x,z,t)=>{const w=W.waterY(x,z);return w===0?W.waveNow(x,z,t):w??0};
export const ev={h:{},on(k,f){this.h[k]=f},go(k,d){this.h[k]&&this.h[k](d)}};
const lib={};const kit=k=>lib[k]||(lib[k]=(()=>{const m=ANIMALS[k]();return{...m,buf:m.g.build(true)}})());
/* ---------- wildlife ---------- */
export const beasts=[];
class Beast{constructor(k,x,z,o={}){Object.assign(this,{k,x,z,hx:x,hz:z,y:0,yaw:rnd(-3,3),ph:rnd(0,6),t:rnd(0,9),go:0,sp:0,r:14,sc:1,st:0,next:rnd(0,4)},o);beasts.push(this)}
 make(){const m=kit(this.k);this.m=m;this.rig=new Rig(m.buf,m.bones);this.g=this.rig.group;this.g.scale.setScalar(this.sc);this.g.rotation.order='YXZ';scene.add(this.g)}}
const herd=(k,x,z,n,r,o)=>{for(let i=0;i<n;i++){let px=x,pz=z;for(let q=0;q<9;q++){px=x+rnd(-r,r);pz=z+rnd(-r,r);if(W.waterY(px,pz)===null)break}new Beast(k,px,pz,{b:'graze',r,...o,sc:(o&&o.sc||1)*rnd(.9,1.1)})}};
herd('deer',-190,-46,4,14);herd('fawn',-186,-42,2,8);herd('deer',-104,48,4,14);herd('deer',-330,-96,3,10);herd('deer',-280,66,3,10);herd('deer',196,40,2,8);herd('fawn',198,42,1,4);
herd('bear',-300,-70,1,8);herd('bear',96,88,1,6);herd('bear',290,-30,2,8);
herd('goat',190,126,4,9,{high:1});herd('goat',206,134,2,6,{high:1});herd('marmot',232,100,4,7);herd('marmot',292,96,3,6);
for(const x of[-280,-190,-12,186])herd('beaver',x,L.rz(x)+L.RW+1.5,1,3);for(const x of[-110,96])herd('otter',x,L.rz(x)-L.RW-1.5,2,4);
for(const x of[-300,-168,-20,84,196])herd('goose',x,L.rz(x),4,6,{b:'peck'});herd('goose',L.LAKE.x-12,L.LAKE.z+8,5,8,{b:'peck'});
for(const[x,z]of[[L.LAKE.x-L.LAKE.r*.9,L.LAKE.z+8],[L.LAKE.x+L.LAKE.r*.8,L.LAKE.z-18],[-216,L.rz(-216)+L.RW-1],[20,L.rz(20)-L.RW+1]])new Beast('heron',x,z,{b:'wade'});
for(const[x,z,y,r]of[[-190,-100,150,30],[-150,-60,112,24],[330,30,168,34],[190,90,138,22],[-290,20,70,30]])new Beast('eagle',x,z,{b:'soar',y,r});
for(const[x,z,y,r]of[[250,-66,26,26],[40,L.rz(40),30,22]])new Beast('osprey',x,z,{b:'soar',y,r});
for(const x of[-262,-106,-4,70,188])for(let i=0;i<3;i++)new Beast('salmon',x+rnd(-8,8),L.rz(x)+rnd(-5,5),{b:'leap',sc:1.5,next:rnd(0,6)});
const walk=(b,dt,sp,yaw,lim=1.1)=>{b.yaw+=clamp(wrap(yaw-b.yaw),-3*dt,3*dt);const nx=b.x-Math.sin(b.yaw)*sp*dt,nz=b.z-Math.cos(b.yaw)*sp*dt,h=W.ground(nx,nz);if(W.waterY(nx,nz)!==null&&b.k!=='otter'&&b.k!=='beaver'||(h-W.ground(b.x,b.z))/Math.max(.001,sp*dt)>lim){b.yaw+=1.2*dt*8;return}b.x=nx;b.z=nz};
const BEH={
 graze(b,dt,t,S,d,o){const flee=d<(b.k==='bear'?0:11)&&(S.speed>4||d<4);if(flee){b.st=1;b.next=b.t+2.2;b.fy=Math.atan2(-(b.x-S.x),-(b.z-S.z))+Math.sin(b.hx)*.5}if(b.t>b.next){b.st=b.st===0?2:0;b.next=b.t+rnd(2,6);b.fy=Math.atan2(-(b.hx+rnd(-b.r,b.r)-b.x),-(b.hz+rnd(-b.r,b.r)-b.z))}
  const sp=b.st===1?(b.m.h>.5?11:5):b.st===2?(b.m.h>.5?1.6:1.1):0;b.sp=lerp(b.sp,sp,dt*4);if(b.sp>.2)walk(b,dt,b.sp,b.fy,b.high?3:1.2);const go=b.sp>4?2:b.sp>.3?1:0;b.ph+=dt*(b.sp>4?13:b.sp>.3?6:0)*(b.m.h<.4?1.5:1);b.y=lerp(b.y||W.ground(b.x,b.z),W.ground(b.x,b.z),Math.min(1,dt*14));
  if(b.k==='bear'&&d<11){b.yaw+=clamp(wrap(Math.atan2(-(S.x-b.x),-(S.z-b.z))-b.yaw),-2*dt,2*dt);o.hd=.1}else if(b.st===0)o.hd=(b.k==='bear'?-.4:-.95)*sm(0,1,Math.sin(b.t*.4)+.6);o.go=go;o.ph=b.ph},
 peck(b,dt,t,S,d,o){if(d<8&&S.speed>3&&b.st!==3){b.st=3;b.vy=7;b.fy=Math.atan2(-(b.x-S.x),-(b.z-S.z));b.air=0;ev.go('honk')}
  if(b.st===3){b.air+=dt;b.yaw=b.fy;b.x-=Math.sin(b.yaw)*9*dt;b.z-=Math.cos(b.yaw)*9*dt;b.vy-=5*dt;b.y+=b.vy*dt;o.flap=Math.sin(b.t*17);o.fold=0;const h=Math.max(W.land(b.x,b.z),W.waterY(b.x,b.z)!==null?wv(b.x,b.z,t):-99);if(b.y<h&&b.vy<0){b.st=0;b.y=h}}
  else{b.y=Math.max(W.land(b.x,b.z),W.waterY(b.x,b.z)!==null?wv(b.x,b.z,t)-.25:-99);b.yaw+=Math.sin(b.t*.6+b.hx)*dt*.6;o.fold=1;o.flap=0;o.pitch=-.25*Math.max(0,Math.sin(b.t*1.3+b.hx))}},
 wade(b,dt,t,S,d,o){if(d<12&&S.speed>4&&b.st!==3){b.st=3;b.vy=5;b.fy=Math.atan2(-(b.x-S.x),-(b.z-S.z))}if(b.st===3){b.yaw=lerp(b.yaw,b.fy,dt*3);b.x-=Math.sin(b.yaw)*8*dt;b.z-=Math.cos(b.yaw)*8*dt;b.vy=lerp(b.vy,1.4,dt);b.y+=b.vy*dt;o.flap=Math.sin(b.t*6.5);if(d>95){b.st=0;b.x=b.hx;b.z=b.hz}}else{b.y=Math.max(W.land(b.x,b.z),-.3);o.fold=1;o.flap=0;o.pitch=Math.sin(b.t*.35+b.hx)>.8?-.5:0}},
 soar(b,dt,t,S,d,o){const a=b.t*(b.k==='eagle'?.24:.36)+b.hx;b.x=b.hx+Math.cos(a)*b.r;b.z=b.hz+Math.sin(a)*b.r;b.yy=b.yy||b.y;b.y=b.yy+Math.sin(b.t*.3)*3;b.yaw=Math.atan2(Math.sin(a),-Math.cos(a));o.flap=Math.sin(b.t*.5+b.hx)>.55?Math.sin(b.t*9)*.7:.18;o.roll=-.35},
 leap(b,dt,t,S,d,o){if(b.br===undefined){b.y=-3;if(b.t>b.next){b.br=0;b.next=b.t+rnd(2,8);b.x=b.hx+rnd(-3,3);b.z=b.hz;b.yaw=-1.5708+rnd(-.3,.3);b.bv=rnd(7,9.5);b.by=0;burst(5,b.x,.2,b.z,{s:.35,v:3})}else return}b.br+=dt;b.bv-=14*dt;b.by+=b.bv*dt;b.x+=2.4*dt;b.y=b.by;o.ph=b.t*26;o.pitch=clamp(b.bv*.12,-1.2,1.2);if(b.by<-.5){b.br=undefined;burst(6,b.x,.2,b.z,{s:.35,v:3})}},
};
/* ---------- white throated swifts at the falls and a skein of geese, one draw call ---------- */
const FN=200,fg=(()=>{const g=new Geo();g.loft([[-.30,0,.001,.001],[-.2,0,.07,.07],[.1,0,.06,.05],[.36,0,.001,.001]],0xffffff,5);for(const s of[-1,1]){g.tri([0,.02,-.12],[s*.95,.02,.12],[0,.02,.14],0xf0f0f0);g.tri([0,.02,.14],[s*.95,.02,.12],[0,.02,-.12],0xf0f0f0)}const m=new THREE.InstancedMesh(g.build(),ink(),FN);m.setColorAt(0,new THREE.Color());m.frustumCulled=false;scene.add(m);return m})();
{fg.material.vertexShader=fg.material.vertexShader.replace('vec4 p=vec4(position,1.);','vec4 p=vec4(position,1.);{float id=float(gl_InstanceID);p.y+=abs(p.x)*sin(uT*(9.+mod(id,5.))+id)*.65;}')}
const FM=new THREE.Matrix4(),FP=new THREE.Vector3(),FQ=new THREE.Quaternion(),FE=new THREE.Euler(),FS=new THREE.Vector3(),FC=new THREE.Color();
const SWIFTS=[[70,-106,46],[-256,106,34],[-160,-100,88],[345,20,128]];
function flocks(dt,t,S){let n=0;const put=(x,y,z,yaw,roll,s,c)=>{if(n>=FN)return;fg.setMatrixAt(n,FM.compose(FP.set(x,y,z),FQ.setFromEuler(FE.set(0,yaw,roll,'YXZ')),FS.setScalar(s)));fg.setColorAt(n,FC.setHex(c,THREE.LinearSRGBColorSpace));n++};
 for(const[cx,cz,y]of SWIFTS)if(Math.hypot(cx-S.x,cz-S.z)<190)for(let i=0;i<22;i++){const a=t*(.5+.05*(i%5))*(i%2?1:-1)+i*1.7+cx,r=5+(i*7%17);put(cx+Math.cos(a)*r,y+Math.sin(t*.8+i*2)*6+(i%7)*1.6,cz+Math.sin(a)*r*.6,Math.atan2(Math.sin(a),-Math.cos(a))+(i%2?0:Math.PI),(i%2?-1:1)*.5,.55,0x352d3c)}
 {const u=(t*.012)%1,gx=lerp(440,-440,u),gz=lerp(40,-30,u),gy=60;if(Math.hypot(gx-S.x,gz-S.z)<260){const yaw=Math.atan2(880,-70),fx=-Math.sin(yaw),fz=-Math.cos(yaw);for(let i=0;i<15;i++){const s=i?((i%2)*2-1):0,k=(i+1)>>1;put(gx-fx*k*2.6+fz*s*k*1.9,gy+Math.sin(t+i)*.4,gz-fz*k*2.6-fx*s*k*1.9,yaw,0,1.3,0x6a5a4c)}}}
 fg.count=n;fg.instanceMatrix.needsUpdate=true;if(fg.instanceColor)fg.instanceColor.needsUpdate=true}
/* ---------- two more shuttles working the loop ---------- */
const LOOP=L.ROADS[0].p;const LEN=[0];for(let i=1;i<LOOP.length;i++)LEN.push(LEN[i-1]+Math.hypot(LOOP[i][0]-LOOP[i-1][0],LOOP[i][1]-LOOP[i-1][1]));
const TOTAL=LEN[LEN.length-1];const along=s=>{s=((s%TOTAL)+TOTAL)%TOTAL;let a=0,b=LEN.length-1;while(b-a>1){const m=(a+b)>>1;if(LEN[m]<s)a=m;else b=m}const f=(s-LEN[a])/(LEN[b]-LEN[a]||1);return[lerp(LOOP[a][0],LOOP[b][0],f),lerp(LOOP[a][1],LOOP[b][1],f)]};
export const buses=[];
function shuttles(dt,t,S){if(!buses.length)for(const[paint,trim,s]of[[0x2f7fd0,0xf2ead2,TOTAL*.30],[0xf2ead2,0x2f6b45,TOTAL*.72]]){const d=R0.bus(paint,trim),rig=new Rig(d.g,d.bones,{hull:.02});rig.group.rotation.order='YXZ';scene.add(rig.group);buses.push({d,rig,g:rig.group,s,x:0,z:0,y:0,yaw:0,sp:9,roll:0,wait:0})}
 for(const b of buses){const[px,pz]=along(b.s),dp=Math.hypot(px-S.x,pz-S.z);
  /* a shuttle stops for anyone in the road ahead of it */
  const[ax,az]=along(b.s+7),block=Math.hypot(ax-S.x,az-S.z)<5.5&&Math.abs(S.y-b.y)<4;b.sp=lerp(b.sp,block?0:9,Math.min(1,dt*3));b.s+=b.sp*dt;b.roll+=b.sp*dt;
  const[x,z]=along(b.s),[x2,z2]=along(b.s+3),[x0,z0]=along(b.s-3);b.x=x;b.z=z;b.yaw=Math.atan2(-(x2-x0),-(z2-z0));b.y=W.floorAt(x,z,b.y+2.5);const pit=Math.atan2(W.floorAt(x2,z2,b.y+2.5)-W.floorAt(x0,z0,b.y+2.5),6);
  b.g.visible=Math.hypot(x-S.x,z-S.z)<230;if(!b.g.visible)continue;b.g.position.set(x,b.y,z);b.g.rotation.set(pit,b.yaw,0,'YXZ');b.d.anim(b.rig,{roll:b.roll,steer:wrap(Math.atan2(-(along(b.s+5)[0]-x),-(along(b.s+5)[1]-z))-b.yaw)});
  if(dp<3.4&&S.mode!=='bus'&&Math.abs(S.y-b.y)<3){const dx=S.x-x,dz=S.z-z,q=Math.hypot(dx,dz)||1;S.x=x+dx/q*3.4;S.z=z+dz/q*3.4}}}
/* ---------- climbers on the big walls: camped on porta-ledges, or working up the ropes ---------- */
const wallAt=(x,z,ux,uz,y)=>{for(let i=0;i<700;i++){if(W.land(x,z)>=y)return[x,z];x+=ux*.15;z+=uz*.15}return[x,z]};
export const climbers=[];
function hangers(){const faces=[];/* El Capitan looks south, Half Dome looks north west */
 for(const[u,y,c,sit]of[[-222,46,0x56a63a,1],[-196,88,0xf2b134,1],[-160,62,0xe5574a,0],[-178,30,0x2f9be0,0]])faces.push({x:u,z:L.elcapFace(u)+9,ux:0,uz:-1,y,c,sit,yaw:0});
 const H=L.HALF;for(const[q,y,c,sit]of[[-24,52,0x9a45c4,1],[16,96,0xe8632c,1],[30,40,0x3f9c95,0]])faces.push({x:H.x+L.HN.x*(H.r+9)+L.HT.x*q,z:H.z+L.HN.z*(H.r+9)+L.HT.z*q,ux:-L.HN.x,uz:-L.HN.z,y,c,sit,yaw:Math.atan2(-L.HN.x,-L.HN.z)});
 faces.forEach((f,i)=>{const rider=new Rider(i%2?'river':'plum'),g=new THREE.Group();const[wx,wz]=wallAt(f.x,f.z,f.ux,f.uz,f.y);const nx=-f.ux,nz=-f.uz;/* out from the rock */
  const geo=new Geo();if(f.sit){geo.box(2.6,.14,1.5,f.c,0,0,0);for(const s of[-1,1]){geo.rod([s*1.25,0,.7],[0,3.4,-.6],.03,0x2a2634,.03,3);geo.rod([s*1.25,0,-.7],[0,3.4,-.6],.03,0x2a2634,.03,3)}geo.quad([-1.25,.07,-.65],[0,.07,-.65],[0,1.1,-.65],[-1.25,.8,-.65],0xfbf4e6);geo.quad([-1.25,.8,-.65],[0,1.1,-.65],[0,.07,-.65],[-1.25,.07,-.65],0xfbf4e6)}
  else geo.rod([0,.9,0],[0,34,-.5],.035,0xf2b134,.035,4);
  const m=new THREE.Mesh(geo.build(),ink());g.add(m);g.add(rider.g);const p=rider.p;if(f.sit){rider.g.position.set(.6,.1,.25);p.hip.set(0,.2,0);p.fl.set(-.14,-.42,-.55);p.fr.set(.14,-.45,-.52);p.hl.set(-.3,.15,-.1);p.hr.set(.3,.9,-.3);p.lean=.1}else{p.hip.set(0,.75,.1);p.lean=-.15;p.fl.set(-.2,.25,-.5);p.fr.set(.22,-.05,-.5);p.hl.set(-.25,1.65,-.35);p.hr.set(.25,1.25,-.4)}rider.snap();
  g.position.set(wx+nx*(f.sit?.9:.45),f.y,wz+nz*(f.sit?.9:.45));g.rotation.y=Math.atan2(nx,nz);if(!f.sit)rider.g.rotation.y=0;else rider.g.rotation.y=Math.PI;rider.g.rotation.y+=f.sit?0:0;scene.add(g);climbers.push({...f,g,rider,wx,wz,nx,nz,p:i*1.7})})}
function climbing(dt,t,S){for(const c of climbers){const d=Math.hypot(c.g.position.x-S.x,c.g.position.z-S.z);c.g.visible=d<210;if(!c.g.visible)continue;if(c.sit){c.rider.p.hy=Math.sin(t*.5+c.p)*.7;c.rider.p.hr.set(.34+Math.sin(t*3+c.p)*.12,d<30?1.5:.6,-.2);c.rider.ease(dt,8)}
  else{const y=c.y+Math.sin(t*.09+c.p)*6,[wx,wz]=wallAt(c.wx+c.nx*4,c.wz+c.nz*4,-c.nx,-c.nz,y);c.g.position.set(wx+c.nx*.45,y+Math.abs(Math.sin(t*1.8+c.p))*.2,wz+c.nz*.45);const k=Math.sin(t*1.8+c.p);c.rider.p.hl.set(-.25,1.45+k*.3,-.35);c.rider.p.hr.set(.25,1.45-k*.3,-.35);c.rider.ease(dt,8)}}}
/* ---------- Buster: he has a camp to guard and a meadow to tear around. He does not follow you about. ---------- */
export const buster={x:L.CAMP.x+2,z:L.CAMP.z-6,y:0,yaw:0,ph:0,sp:0,st:0,t:0,hop:0,g:null,chasing:false,gap:99};
function dogRun(b,dt,tx,tz,want){const dx=tx-b.x,dz=tz-b.z,d=Math.hypot(dx,dz);b.sp=lerp(b.sp,d<1.2?0:Math.min(want,d*2.2),Math.min(1,dt*4));if(b.sp>.3){b.yaw+=clamp(wrap(Math.atan2(-dx,-dz)-b.yaw),-7*dt,7*dt);b.x-=Math.sin(b.yaw)*b.sp*dt;b.z-=Math.cos(b.yaw)*b.sp*dt;[b.x,b.z]=W.bump(b.x,b.z,.4,b.y+.5)}
 b.ph+=dt*(b.sp>4?15:b.sp>.4?8:0);const g=W.floorAt(b.x,b.z,b.y+1.5);if(b.hop){b.hv-=22*dt;b.y+=b.hv*dt;if(b.y<=g){b.y=g;b.hop=0}}else b.y=lerp(b.y,g,Math.min(1,dt*16))}
const GAP=8;
function busterStep(dt,t,S){const b=buster;if(!b.g){const m=kit('buster');b.m=m;b.rig=new Rig(m.buf,m.bones);b.g=b.rig.group;b.g.rotation.order='YXZ';scene.add(b.g);b.y=W.ground(b.x,b.z)}b.t+=dt;
 const meadow=S.mode==='rc'?L.meadowAt(S.x,S.z,4):null;const o={t,wag:meadow?16:7};
 if(meadow){/* the game: the car runs, Buster chases, and never quite gets it */
  const mx=(meadow.x0??meadow.x-meadow.r),Mx=(meadow.x1??meadow.x+meadow.r);if(Math.hypot(b.x-S.x,b.z-S.z)>70){b.x=clamp(S.x+18,mx,Mx);b.z=S.z+10;b.y=W.ground(b.x,b.z)}
  const f=[-Math.sin(S.yaw),-Math.cos(S.yaw)];let dx=b.x-S.x,dz=b.z-S.z;const d=Math.hypot(dx,dz)||1;let tx=S.x-f[0]*(GAP+2),tz=S.z-f[1]*(GAP+2);if(d<GAP){tx=S.x+dx/d*(GAP+4);tz=S.z+dz/d*(GAP+4)}dogRun(b,dt,tx,tz,Math.min(19,S.speed*.95+2));
  dx=b.x-S.x;dz=b.z-S.z;const e=Math.hypot(dx,dz)||1;if(e<GAP-2){const k=GAP-2-e;b.x+=dx/e*k;b.z+=dz/e*k}b.gap=e;b.chasing=S.speed>4&&e<26;if(b.sp>6&&!b.hop&&R()<dt*.3){b.hop=1;b.hv=5.5}}
 else{b.chasing=false;const C=L.CAMP;if(Math.hypot(b.x-C.x,b.z-C.z)>24){b.x=C.x+2;b.z=C.z-6;b.y=W.ground(b.x,b.z);b.sp=0}
  const dp=Math.hypot(S.x-C.x,S.z-C.z);if(dp<13&&S.mode==='hike'){/* say hello, then give you some room */const dx=b.x-S.x,dz=b.z-S.z,d=Math.hypot(dx,dz)||1;dogRun(b,dt,S.x+dx/d*3.2,S.z+dz/d*3.2,6);if(b.sp<.5)b.yaw+=clamp(wrap(Math.atan2(dx,dz)-b.yaw),-4*dt,4*dt)}
  else{if(b.t>5){b.t=0;b.wx=C.x+rnd(-9,9);b.wz=C.z-6+rnd(-4,3);b.lie=R()<.45}if(b.wx!==undefined&&!b.lie)dogRun(b,dt,b.wx,b.wz,3);else b.sp=0;o.hd=b.lie?-.5:0}}
 o.ph=b.ph;o.go=b.sp>4?2:b.sp>.4?1:0;const far=Math.hypot(b.x-S.x,b.z-S.z);b.g.visible=far<140;if(b.g.visible){b.g.position.set(b.x,b.y,b.z);b.g.rotation.set(0,b.yaw,0,'YXZ');b.m.pose(b.rig,o)}}
/* ---------- */
const FAR=130;export const crowd={k:1};
export function lifeStep(dt,t,S){
 if(!climbers.length)hangers();
 for(let bi=0;bi<beasts.length;bi++){const b=beasts[bi];if(crowd.k<1&&(bi*7%10)/10>=crowd.k){if(b.g)b.g.visible=false;continue}const d=Math.hypot(b.x-S.x,b.z-S.z),lim=b.b==='soar'?230:FAR;
  if(d>lim){if(b.g)b.g.visible=false;if(b.b==='soar')b.t+=dt;continue}if(!b.g)b.make();b.g.visible=true;b.t+=dt;const o={ph:b.ph,go:0,t:b.t};BEH[b.b](b,dt,t,S,d,o);b.g.position.set(b.x,b.y,b.z);b.g.rotation.y=b.yaw;b.m.pose(b.rig,o)}
 flocks(dt,t,S);shuttles(dt,t,S);climbing(dt,t,S);busterStep(dt,t,S);
 for(let i=0;i<W.flames.length;i++){const f=W.flames[i];f.scale.set(1+.15*Math.sin(t*13+i),1+.25*Math.sin(t*9+i*2),1+.15*Math.cos(t*11+i))}}
