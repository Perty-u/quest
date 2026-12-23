/* Everything that moves by itself */
import{THREE,U,Geo,Rig,ink}from'./engine.js';
import*as L from'./layout.js';import*as W from'./world.js';import{ANIMALS,Rider,SKINS,kiteGeo,R0}from'./models.js';
const{clamp,lerp,sm,rng}=L,{scene,puff,burst}=W;const R=Math.random,rnd=(a,b)=>a+(b-a)*R(),wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
const wv=(x,z,t)=>{const w=W.waterY(x,z);return w===0?W.waveNow(x,z,t):w??0};
const lib={};const kit=k=>lib[k]||(lib[k]=(()=>{const m=ANIMALS[k]();return{...m,buf:m.g.build(true)}})());
export const beasts=[];
class Beast{constructor(k,x,z,o={}){Object.assign(this,{k,x,z,hx:x,hz:z,y:0,yaw:rnd(-3,3),ph:rnd(0,6),t:rnd(0,9),go:0,sp:0,r:14,sc:1,st:0,next:rnd(0,4)},o);beasts.push(this)}
 make(){const m=kit(this.k);this.m=m;this.rig=new Rig(m.buf,m.bones);this.g=this.rig.group;this.g.scale.setScalar(this.sc);this.g.rotation.order='YXZ';scene.add(this.g)}}
/* grazers and prowlers */
const herd=(k,x,z,n,r,o)=>{for(let i=0;i<n;i++)new Beast(k,x+rnd(-r,r),z+rnd(-r,r),{b:'graze',r,...o,sc:(o&&o.sc||1)*rnd(.9,1.1)})};
herd('elk',-329,96,5,9,{});herd('elk',-331,-66,4,8,{});herd('deer',28,62,3,10);herd('deer',236,272,4,10);herd('fawn',232,276,2,6);herd('deer',-120,120,3,12);herd('bear',-292,150,1,6);herd('bear',176,-70,1,8,{});herd('bear',300,-352,2,8);
herd('goat',284,46,4,8,{high:1});herd('goat',338,16,3,8,{high:1});herd('marmot',262,118,4,6,{});herd('marmot',240,96,3,5);herd('beaver',-138,108,2,5);herd('otter',88,-198,2,5);herd('otter',-352,-196,3,5);herd('goose',-20,-212,6,7,{b:'peck'});herd('goose',330,-206,5,7,{b:'peck'});herd('deer',148,-196,2,6);herd('elk',420,100,4,9);
for(const[x,z]of[[66,-196.5],[120,-197],[160,-192],[238,-188],[252,-158],[-262,-60]])new Beast('slug',x,z,{b:'slug',sc:1.5});
for(const[x,z]of[[-378,70],[-380,73],[-377,76],[-381,66],[-383,-96],[-381,-93]])new Beast('sealion',x,z,{b:'lounge',yaw:rnd(1,2.4)});
for(const[x,z]of[[-40,-216],[110,-214],[262,-211],[300,-210],[-300,-211],[-179,-190],[270,268]])new Beast('heron',x,z,{b:'wade'});
for(let i=0;i<9;i++){const a=i*.7;new Beast('puffin',-409+Math.cos(a)*7,34+Math.sin(a)*7,{b:'perch',sc:1.3})}
for(const[x,z,y,r]of[[330,-250,34,22],[120,-235,40,26],[300,300,104,24],[-60,-230,30,18],[210,-320,72,16]])new Beast('eagle',x,z,{b:'soar',y,r});
for(const[x,z,y,r]of[[380,-245,24,16],[-390,20,48,24],[40,-240,26,16]])new Beast('osprey',x,z,{b:'soar',y,r});
/* the river's giants */
for(const[x,z]of[[350,-262],[384,-268],[330,-282],[405,-255],[300,-262],[250,-268],[-20,-244],[30,-250],[120,-262],[372,-285]])new Beast('sturgeon',x,z,{b:'cruise',r:26,sc:rnd(1.1,1.7),dep:rnd(.75,1.2)});
for(const[x,z,n]of[[-165,52,4],[132,-191,2],[250,-138,3],[-172,56,3]])for(let i=0;i<n;i++)new Beast('salmon',x+rnd(-9,9)*(n>2?1:.4),z,{b:'leap',sc:1.7,next:rnd(0,5)});
export const whales=[new Beast('whale',-452,60,{b:'whale',r:46,sc:1.5}),new Beast('whale',-446,-30,{b:'whale',r:40,sc:1.35}),new Beast('whale',-470,190,{b:'whale',r:44,sc:1.55})];
new Beast('orca',-480,20,{b:'orca',r:60,sc:1.2});new Beast('orca',-486,26,{b:'orca',r:60,sc:1.0,lag:.9});
/* Sasquatch is in here somewhere */
export const squatch={x:-296,z:88,st:0,t:0};

export const ev={h:{},on(k,f){this.h[k]=f},go(k,d){this.h[k]&&this.h[k](d)}};
const FAR=125;export const crowd={k:1};
export function lifeStep(dt,t,S){
 for(let bi=0;bi<beasts.length;bi++){const b=beasts[bi];if(crowd.k<1&&b.b!=='whale'&&b.b!=='cruise'&&(bi*7%10)/10>=crowd.k){if(b.g)b.g.visible=false;continue}const dx=b.x-S.x,dz=b.z-S.z,d=Math.hypot(dx,dz),lim=b.k==='whale'||b.k==='orca'?230:b.b==='soar'?200:FAR;
  if(d>lim){if(b.g)b.g.visible=false;if(b.b==='cruise'||b.b==='whale'||b.b==='orca'||b.b==='soar')b.t+=dt;continue}if(!b.g)b.make();b.g.visible=true;b.t+=dt;const o={ph:b.ph,go:b.go,t:b.t};BEH[b.b](b,dt,t,S,d,o);
  b.g.position.set(b.x,b.y,b.z);b.g.rotation.y=b.yaw;b.m.pose(b.rig,o)}
 flocks(dt,t,S);boat(dt,t,S);kiters(dt,t,S);dogs(dt,t,S);ballStep(dt,S);squatchStep(dt,t,S);skaters(dt,t,S);chairs(t,S);busterStep(dt,t,S)}
const walk=(b,dt,sp,yaw,lim=1.1)=>{b.yaw+=clamp(wrap(yaw-b.yaw),-3*dt,3*dt);const nx=b.x-Math.sin(b.yaw)*sp*dt,nz=b.z-Math.cos(b.yaw)*sp*dt,h=W.ground(nx,nz);if(W.waterY(nx,nz)!==null&&b.k!=='otter'&&b.k!=='beaver'||(h-W.ground(b.x,b.z))/Math.max(.001,sp*dt)>lim){b.tgt=null;b.yaw+=1.2*dt*8;return}b.x=nx;b.z=nz};
const BEH={
 graze(b,dt,t,S,d,o){const flee=d<(b.k==='bear'?0:13)&&(S.speed>4||d<5);if(flee){b.st=1;b.next=b.t+2.2;b.fy=Math.atan2(-(b.x-S.x),-(b.z-S.z))+Math.sin(b.hx)*.5}if(b.t>b.next){b.st=b.st===0?2:0;b.next=b.t+rnd(2,6);b.fy=Math.atan2(-(b.hx+rnd(-b.r,b.r)-b.x),-(b.hz+rnd(-b.r,b.r)-b.z))}
  const sp=b.st===1?(b.m.h>.5?11:5):b.st===2?(b.m.h>.5?1.6:1.1):0;b.sp=lerp(b.sp,sp,dt*4);if(b.sp>.2)walk(b,dt,b.sp,b.fy,b.high?3:1.2);b.go=b.sp>4?2:b.sp>.3?1:0;b.ph+=dt*(b.sp>4?13:b.sp>.3?6:0)*(b.m.h<.4?1.5:1);b.y=lerp(b.y||W.ground(b.x,b.z),W.ground(b.x,b.z),Math.min(1,dt*14));
  if(b.k==='bear'&&d<11){b.yaw+=clamp(wrap(Math.atan2(dxz(b,S,0),dxz(b,S,1))-b.yaw),-2*dt,2*dt);o.hd=.1}else if(b.st===0)o.hd=(b.k==='bear'?-.4:-.95)*sm(0,1,Math.sin(b.t*.4)+.6);o.go=b.go;o.ph=b.ph},
 peck(b,dt,t,S,d,o){if(d<8&&S.speed>3&&b.st!==3){b.st=3;b.vy=7;b.fy=Math.atan2(-(b.x-S.x),-(b.z-S.z));b.air=0;ev.go('honk')}if(b.st===3){b.air+=dt;b.yaw=b.fy;const s=9;b.x-=Math.sin(b.yaw)*s*dt;b.z-=Math.cos(b.yaw)*s*dt;b.vy-=5*dt;b.y+=b.vy*dt;o.flap=Math.sin(b.t*17);o.fold=0;const g=wv(b.x,b.z,t),h=Math.max(W.land(b.x,b.z),W.waterY(b.x,b.z)!==null?g:-99);if(b.y<h&&b.vy<0){b.st=0;b.y=h}}else{b.y=Math.max(W.land(b.x,b.z),W.waterY(b.x,b.z)!==null?wv(b.x,b.z,t)-.25:-99);b.yaw+=Math.sin(b.t*.6+b.hx)*dt*.6;o.fold=1;o.flap=0;o.pitch=-.25*Math.max(0,Math.sin(b.t*1.3+b.hx))}},
 slug(b,dt,t,S,d,o){b.yaw+=Math.sin(b.t*.3)*dt*.2;b.x-=Math.sin(b.yaw)*.05*dt;b.z-=Math.cos(b.yaw)*.05*dt;b.y=W.ground(b.x,b.z);o.ph=b.t*2},
 lounge(b,dt,t,S,d,o){b.y=W.land(b.x,b.z)-.05;const near=d<16;o.hy=near?clamp(wrap(Math.atan2(-(S.x-b.x),-(S.z-b.z))-b.yaw),-1,1):Math.sin(b.t*.5+b.hx)*.5;o.hd=near?Math.abs(Math.sin(b.t*7))*.35:Math.sin(b.t*.7)*.12;if(near&&R()<dt*.5)ev.go('bark')},
 wade(b,dt,t,S,d,o){if(d<12&&S.speed>4&&b.st!==3){b.st=3;b.vy=5;b.fy=Math.atan2(-(b.x-S.x),-(b.z-S.z))}if(b.st===3){b.yaw=lerp(b.yaw,b.fy,dt*3);b.x-=Math.sin(b.yaw)*8*dt;b.z-=Math.cos(b.yaw)*8*dt;b.vy=lerp(b.vy,1.4,dt);b.y+=b.vy*dt;o.flap=Math.sin(b.t*6.5);if(d>95){b.st=0;b.x=b.hx;b.z=b.hz}}else{b.y=Math.max(W.land(b.x,b.z),-.3);o.fold=1;o.flap=0;o.pitch=Math.sin(b.t*.35+b.hx)>.8?-.5:0}},
 perch(b,dt,t,S,d,o){if(!b.py){b.py=1;b.y=W.land(b.x,b.z)}if(b.t>b.next){b.st=b.st?0:3;b.next=b.t+(b.st?5:rnd(3,12));b.a=Math.atan2(b.z-34,b.x+409)}if(b.st){const k=1-(b.next-b.t)/5,a=b.a+k*6.283,r=lerp(7,26,Math.sin(k*Math.PI));const nx=-409+Math.cos(a)*r,nz=34+Math.sin(a)*r;b.yaw=Math.atan2(-(nx-b.x),-(nz-b.z));b.x=nx;b.z=nz;b.y=lerp(W.land(-409+Math.cos(b.a)*7,34+Math.sin(b.a)*7),W.land(-409,34)*.8,Math.sin(k*Math.PI))+0;o.flap=Math.sin(b.t*30);o.roll=.4}else{o.fold=1;o.flap=0;b.yaw+=Math.sin(b.t+b.hx)*dt}},
 soar(b,dt,t,S,d,o){const a=b.t*(b.k==='eagle'?.24:.36)+b.hx;b.x=b.hx+Math.cos(a)*b.r;b.z=b.hz+Math.sin(a)*b.r;b.yy=b.yy||b.y;b.y=b.yy+Math.sin(b.t*.3)*3;b.yaw=Math.atan2(Math.sin(a),-Math.cos(a));o.flap=Math.sin(b.t*.5+b.hx)>.55?Math.sin(b.t*9)*.7:.18;o.roll=-.35},
 cruise(b,dt,t,S,d,o){b.a=(b.a??b.hx)+dt*.10*(b.fast||1);const nx=b.hx+Math.cos(b.a)*b.r,nz=b.hz+Math.sin(b.a)*b.r*.45,wy=wv(nx,nz,t);
  if(b.br===undefined&&(b.t>b.next)&&d<70){b.br=0;b.next=b.t+rnd(9,22);b.by=0;b.bv=11;burst(12,nx,.4,nz,{s:.8,v:6,up:1.4,c:0xf6fbf8});ev.go('splash',d)}
  const ty=Math.atan2(-(nx-b.x),-(nz-b.z));b.yaw+=clamp(wrap(ty-b.yaw),-2*dt,2*dt);b.x=lerp(b.x,nx,Math.min(1,dt*3));b.z=lerp(b.z,nz,Math.min(1,dt*3));
  if(b.br!==undefined){b.br+=dt;b.bv-=13*dt;b.by+=b.bv*dt;b.y=-.6+b.by;o.pitch=clamp(b.bv*.09,-1.1,1.1);o.roll=b.br*1.4;if(b.by<-.8&&b.bv<0){b.br=undefined;burst(22,b.x,.3,b.z,{s:1,v:7,up:1.5,c:0xf6fbf8});ev.go('splash',d)}}
  else b.y=lerp(b.y,wy-b.dep,dt*3);o.ph=b.t*2.6;
  if(d<4.2&&!b.hi&&S.mode==='kite'&&Math.abs(S.y-b.y)<5){b.hi=1;ev.go('sturgeon',b)}if(d>20)b.hi=0},
 leap(b,dt,t,S,d,o){if(b.br===undefined){b.y=-3;if(b.t>b.next){b.br=0;b.next=b.t+rnd(1.6,5);b.x=b.hx+rnd(-3,3);b.z=b.hz;b.yaw=Math.PI+rnd(-.3,.3);b.wy=W.waterY(b.x,b.z)??0;b.bv=rnd(8,10.5);b.by=0;burst(5,b.x,b.wy+.2,b.z,{s:.35,v:3})}else return}b.br+=dt;b.bv-=14*dt;b.by+=b.bv*dt;b.z+=2.4*dt;b.y=b.wy+b.by;o.ph=b.t*26;o.pitch=clamp(b.bv*.12,-1.2,1.2);if(b.by<-.5){b.br=undefined;burst(6,b.x,b.wy+.2,b.z,{s:.35,v:3})}},
 whale(b,dt,t,S,d,o){b.a=(b.a??b.hx)+dt*.055;const nx=b.hx+Math.cos(b.a)*b.r*.42,nz=b.hz+Math.sin(b.a)*b.r;const ty=Math.atan2(-(nx-b.x),-(nz-b.z));b.yaw+=clamp(wrap(ty-b.yaw),-dt,dt);b.x=lerp(b.x,nx,Math.min(1,dt*2));b.z=lerp(b.z,nz,Math.min(1,dt*2));const c=(b.t*.13+b.hz)%1;
  if(b.br===undefined&&b.t>b.next+8&&d<130&&d>13){b.br=0;b.next=b.t+rnd(12,24);b.bv=17;b.by=0;burst(26,b.x,.5,b.z,{s:2,v:10,up:1.5,c:0xf6fbf8,l:1});ev.go('splash',d*.4)}
  if(b.br!==undefined){b.br+=dt;b.bv-=12*dt;b.by+=b.bv*dt;b.y=-3.4+b.by;o.pitch=clamp(b.bv*.075+.15,-.5,1.15);o.roll=b.br*.75;if(b.by<-.5&&b.bv<0){b.br=undefined;burst(48,b.x,.6,b.z,{s:2.6,v:13,up:1.3,c:0xf6fbf8,l:1.2});ev.go('splash',d*.25);ev.go('whalesplash',b)}}
  else{b.y=lerp(b.y,wv(b.x,b.z,t)-1.0-1.6*sm(.45,.7,c)*(1-sm(.9,1,c)),dt*1.5);if(c<.3&&!b.bl){b.bl=1;const s=b.sc,hx=b.x-Math.sin(b.yaw)*4.2*s,hz=b.z-Math.cos(b.yaw)*4.2*s;for(let i=0;i<14;i++)puff(hx,b.y+1.7*s,hz,{s:.7,v:1.4,vy:11,g:9,c:0xf6fbf8,l:1.1,grow:2.4,a:.75});if(d<90)ev.go('blow',d)}if(c>.5)b.bl=0}o.ph=b.t*1.3},
 orca(b,dt,t,S,d,o){const T=b.t-(b.lag||0);const a=T*.10;const nx=b.hx+Math.cos(a)*b.r*.3+(b.lag?4:0),nz=b.hz+Math.sin(a)*b.r;b.yaw+=clamp(wrap(Math.atan2(-(nx-b.x),-(nz-b.z))-b.yaw),-2*dt,2*dt);b.x=lerp(b.x,nx,Math.min(1,dt*3));b.z=lerp(b.z,nz,Math.min(1,dt*3));const w=Math.sin(T*1.1);b.y=wv(b.x,b.z,t)-.9+w*.9;o.pitch=Math.cos(T*1.1)*.28;o.ph=T*3},
};
const dxz=(b,S,k)=>k?-(S.z-b.z):-(S.x-b.x);
/* ---------- small birds: gulls, swifts and geese, one draw call ---------- */
const FN=340,fg=(()=>{const g=new Geo();g.loft([[-.30,0,.001,.001],[-.2,0,.07,.07],[.1,0,.06,.05],[.36,0,.001,.001]],0xffffff,5);for(const s of[-1,1]){g.tri([0,.02,-.12],[s*.95,.02,.12],[0,.02,.14],0xf0f0f0);g.tri([0,.02,.14],[s*.95,.02,.12],[0,.02,-.12],0xf0f0f0)}const m=new THREE.InstancedMesh(g.build(),ink(),FN);m.setColorAt(0,new THREE.Color());m.frustumCulled=false;scene.add(m);return m})();
{const p=fg.geometry.attributes.position;fg.material.vertexShader=fg.material.vertexShader.replace('vec4 p=vec4(position,1.);','vec4 p=vec4(position,1.);{float id=float(gl_InstanceID);p.y+=abs(p.x)*sin(uT*(9.+mod(id,5.))+id)*.65;}')}
const FM=new THREE.Matrix4(),FP=new THREE.Vector3(),FQ=new THREE.Quaternion(),FE=new THREE.Euler(),FS=new THREE.Vector3(),FC=new THREE.Color();
const GULLS=[[-384,20,16],[-380,-90,18],[-388,120,14],[-370,200,16],[-165,-120,26],[350,-228,16]];
function flocks(dt,t,S){let n=0;const put=(x,y,z,yaw,roll,s,c)=>{if(n>=FN)return;fg.setMatrixAt(n,FM.compose(FP.set(x,y,z),FQ.setFromEuler(FE.set(0,yaw,roll,'YXZ')),FS.setScalar(s)));fg.setColorAt(n,FC.setHex(c,THREE.LinearSRGBColorSpace));n++};
 for(const[cx,cz,y]of GULLS)if(Math.hypot(cx-S.x,cz-S.z)<150)for(let i=0;i<11;i++){const a=t*(.24+.03*(i%4))*(i%2?1:-1)+i*1.7+cx,r=9+(i*7%13);put(cx+Math.cos(a)*r,y+Math.sin(t*.5+i*2)*4+(i%5),cz+Math.sin(a)*r,Math.atan2(Math.sin(a),-Math.cos(a))+(i%2?0:Math.PI),(i%2?-1:1)*.4,1.1,0xfbf8f0)}
 /* swifts funnel into the brick chimney */
 {const cx=-231,cz=-32;if(Math.hypot(cx-S.x,cz-S.z)<170)for(let i=0;i<190*crowd.k;i++){const k=(t*.045+i/190)%1,q=1-k,r=1.0+17*Math.pow(q,1.3)*(1+.25*Math.sin(i*3.1)),a=t*1.0+k*15+i*.33,y=L.CITYY+20.5+22*Math.pow(q,.8)+Math.sin(i*1.9)*2*q;put(cx+Math.cos(a)*r+Math.sin(t*.3)*5*q,y,cz+Math.sin(a)*r,Math.atan2(Math.sin(a),-Math.cos(a)),-.5,.42,0x352d3c)}}
 /* a skein of geese over the valley */
 {const u=(t*.012)%1,gx=lerp(420,-420,u),gz=lerp(-140,260,u),gy=54;if(Math.hypot(gx-S.x,gz-S.z)<240){const yaw=Math.atan2(840,-400);const fx=-Math.sin(yaw),fz=-Math.cos(yaw);for(let i=0;i<15;i++){const s=i?((i%2)*2-1):0,k=(i+1)>>1;put(gx-fx*k*2.6+fz*s*k*1.9,gy+Math.sin(t+i)*.4,gz-fz*k*2.6-fx*s*k*1.9,yaw,0,1.3,0x6a5a4c)}}}
 fg.count=n;fg.instanceMatrix.needsUpdate=true;if(fg.instanceColor)fg.instanceColor.needsUpdate=true}
/* ---------- the sternwheeler ---------- */
export const ship={x:300,z:-250,yaw:0,L:11,g:null};
{const g=new Geo(),Wt=0xfbf4e6,Rd=0xc8412f,Bl=0x2f3e5c;g.part(0);g.loft([[-12,1.1,.001,.001],[-11.5,1.0,.8,.9],[-9,.8,2.2,1.1],[-5,.7,3.1,1.1],[8,.7,3.1,1.1],[9.5,.8,2.9,1.0],[9.6,.8,.001,.001]].map(s=>[...s,3]),Bl,14);g.box(5.8,.2,18,0xc79a63,0,1.8,-.4);
 for(let d=0;d<3;d++){const w=5-d*.9,l=14-d*3.2,y=1.9+d*2.3;g.box(w,2,l,Wt,0,y+1,.6);g.box(w+1.1,.18,l+1.4,d===2?Bl:0xe9dcc0,0,y+2.12,.6);for(let i=0;i<l/1.5-1;i++)for(const s of[-1,1])g.box(.05,.9,.8,0x5f86a0,s*(w/2+.02),y+1.15,.6-l/2+1.1+i*1.5);for(let i=0;i<=l/2;i++)for(const s of[-1,1])g.box(.09,2.1,.09,Wt,s*(w/2+.45),y+1,.6-l/2+i*2);for(const s of[-1,1])g.box(.06,.08,l,Rd,s*(w/2+.47),y+.95,.6)}
 g.box(2.2,1.7,2.2,Wt,0,9.7,-1.5);g.cyl(0,1.9,.9,Bl,0,11,-1.5,0,0,4,.785);for(const s of[-1,1]){g.cyl(.32,.36,7,0x2a2834,s*1.1,11.5,-3.6,0,0,9);g.cyl(.48,.34,.7,Rd,s*1.1,15.2,-3.6,0,0,9)}g.box(4.8,.3,3,Bl,0,2.6,10.6);
 g.part(1);for(const s of[-1,0,1])g.torus(2.2,.12,Rd,s*2,0,0,0,1.5708,0,6.283,16,5);for(let i=0;i<10;i++){const a=i*.6283;g.box(4.3,.9,.12,Rd,0,Math.sin(a)*1.95,Math.cos(a)*1.95,-a+1.5708)}g.cyl(.14,.14,4.6,0x2a2834,0,0,0,0,1.5708,8);
 ship.rig=new Rig(g,2);ship.g=ship.rig.group;scene.add(ship.g)}
function boat(dt,t,S){const p=(t*.0062)%2,u=p<1?p:2-p,dir=p<1?1:-1;ship.x=lerp(120,430,u);ship.z=L.colZ(ship.x)-13;ship.yaw=lerp(ship.yaw,dir>0?-1.5708:1.5708,Math.min(1,dt*.5));const d=Math.hypot(ship.x-S.x,ship.z-S.z);ship.g.visible=d<330;if(!ship.g.visible)return;ship.g.position.set(ship.x,-.3+Math.sin(t*.8)*.08,ship.z);ship.g.rotation.y=ship.yaw;ship.rig.set(0,0,0,0);ship.rig.set(1,0,1.9,11.2,-t*2.2);
 if(d<120&&R()<dt*9){const f=[-Math.sin(ship.yaw),-Math.cos(ship.yaw)];puff(ship.x-f[0]*12,.6,ship.z-f[1]*12,{s:.8,v:2,up:2,c:0xf6fbf8});if(R()<.35)puff(ship.x+f[0]*3.6,15.6,ship.z+f[1]*3.6,{s:.9,v:.6,vy:2,g:-1,l:2.4,grow:2.6,c:0xe6e0da,a:.7})}
 /* she is solid */
 const f=[-Math.sin(ship.yaw),-Math.cos(ship.yaw)],a=(S.x-ship.x)*f[0]+(S.z-ship.z)*f[1],b=(S.x-ship.x)*f[1]-(S.z-ship.z)*f[0];if(Math.abs(a)<13&&Math.abs(b)<4.2){if(S.y>9){ev.go('overboat')}else{const s=b<0?-1:1;S.x+=f[1]*s*(4.3-Math.abs(b));S.z-=f[0]*s*(4.3-Math.abs(b));S.speed*=.96}}}
/* ---------- other kiters working the wind ---------- */
const KITERS=[];const KC=[[0x355f8c,0xfbeee0,0xf2b134],[0x8a4a8f,0xf4a6b0,0xfbeee0],[0xf2b134,0xe5574a],[0x3f9c95,0xfbeee0,0x355f8c],[0xe5574a,0xfbeee0]];
function kiters(dt,t,S){const near=Math.hypot(365-S.x,-262-S.z)<170;if(!near){for(const k of KITERS)k.g.visible=k.kite.group.visible=false;return}
 if(!KITERS.length)for(let i=0;i<5;i++){const r=new Rider(i%2?'river':'plum');const g=new THREE.Group();g.add(r.g);r.g.rotation.y=-1.5708;const bd=new Rig(R0.kiteboard().g,1);g.add(bd.group);bd.set(0,0,0,0);scene.add(g);const kite=new Rig(kiteGeo(KC[i]),1);scene.add(kite.group);kite.set(0,0,0,0);Object.assign(r.p,{lean:-.35});r.p.hip.set(0,.82,.12);r.p.fl.set(-.30,.1,0);r.p.fr.set(.30,.1,0);r.p.hl.set(-.2,1.2,-.45);r.p.hr.set(.2,1.2,-.45);r.p.hy=1;r.snap();KITERS.push({g,r,kite,i,air:0,vy:0,y:0})}
 for(const k of KITERS){const i=k.i;if(i>=5*crowd.k){k.g.visible=k.kite.group.visible=false;continue}const T=t*(.19+.02*i)+i*1.9,x=365+Math.sin(T)*(46-i*4),z=-268+i*9+Math.sin(T*2)*7-(i>2?20:0),dx=Math.cos(T),dz=Math.cos(T*2)*.35;const yaw=Math.atan2(-dx,-dz);k.g.visible=k.kite.group.visible=true;const w=wv(x,z,t);if(!k.air&&R()<dt*.16){k.air=1;k.vy=12+R()*4;k.y=w}if(k.air){k.vy-=9*dt;k.y+=k.vy*dt;if(k.y<w){k.air=0;burst(8,x,w+.2,z,{s:.6,v:4})}}else k.y=w+.05;
  k.g.position.set(x,k.y,z);k.g.rotation.set(0,yaw,-dx*.28,'YXZ');if(!k.air&&R()<dt*14)puff(x,w+.1,z,{s:.35,v:2.4,l:.4});kitePlace(k.kite.group,x,k.y+1.3,z,dx,dz,k.air?1.6:.8,0)}}
const KD=new THREE.Vector3(),KX=new THREE.Vector3(),KZ=new THREE.Vector3(),KM=new THREE.Matrix4();
/* hang a kite in the west wind, belly toward its rider */
export function kitePlace(g,x,y,z,fx,fz,up,loop){KD.set(.62+fx*.35,up,fz*.45+.12).normalize();KZ.set(-fx,.25,-fz);const len=13.5;const px=x+KD.x*len,py=y+KD.y*len,pz=z+KD.z*len;if(loop){KX.crossVectors(KD,KZ).normalize();const a=loop*6.283;g.position.set(px+KX.x*Math.sin(a)*4.5,py-(1-Math.cos(a))*4.4,pz+KX.z*Math.sin(a)*4.5);KX.crossVectors(KD,KZ).normalize();KZ.crossVectors(KX,KD).normalize();KM.makeBasis(KX,KD,KZ);g.quaternion.setFromRotationMatrix(KM);g.rotateY(a)}else{g.position.set(px,py,pz);KX.crossVectors(KD,KZ).normalize();KZ.crossVectors(KX,KD).normalize();KM.makeBasis(KX,KD,KZ);g.quaternion.setFromRotationMatrix(KM)}}
/* ---------- the muddy pack ---------- */
export const pack=[];for(const[k,x,z,sp]of[['lab',-24,-180,13.4],['husky',-34,-190,14.2],['corgi',-8,-186,11.2],['poodle',-2,-194,13.8],['lab',-40,-172,12.6],['corgi',6,-176,10.8]]){pack.push({k,x,z,y:0,yaw:rnd(-3,3),ph:rnd(0,6),sp:0,top:sp,st:0,t:0,hop:0,off:rnd(-1.2,1.2)})}
export const buster={k:'buster',x:0,z:0,y:0,yaw:0,ph:0,sp:0,top:14,st:0,t:0,hop:0,off:.6,main:1};
function dogDraw(b,o){if(!b.g){const m=kit(b.k);b.m=m;b.rig=new Rig(m.buf,m.bones);b.g=b.rig.group;scene.add(b.g);b.g.rotation.order='YXZ'}b.g.visible=true;b.g.position.set(b.x,b.y,b.z);b.g.rotation.y=b.yaw;b.m.pose(b.rig,o)}
export let chase=0;
function dogRun(b,dt,tx,tz,want,far){const dx=tx-b.x,dz=tz-b.z,d=Math.hypot(dx,dz);b.sp=lerp(b.sp,d<1.4?0:Math.min(want,d*2.4),Math.min(1,dt*4));if(b.sp>.3){b.yaw+=clamp(wrap(Math.atan2(-dx,-dz)-b.yaw),-7*dt,7*dt);b.x-=Math.sin(b.yaw)*b.sp*dt;b.z-=Math.cos(b.yaw)*b.sp*dt;[b.x,b.z]=W.bump(b.x,b.z,.4,b.y+.5)}
 b.ph+=dt*(b.sp>4?15:b.sp>.4?8:0);const wy=W.waterY(b.x,b.z),g=wy!==null?wy-.35:W.floorAt(b.x,b.z,b.y+1.5);if(b.hop){b.hv-=22*dt;b.y+=b.hv*dt;if(b.y<=g){b.y=g;b.hop=0}}else b.y=lerp(b.y,g,Math.min(1,dt*16));return d}
/* the pack loves the chase but keeps a polite distance: nobody ever grabs the car */
const GAP=6.5;
function trail(b,i,dt,S,extra=0){const f=[-Math.sin(S.yaw),-Math.cos(S.yaw)],side=(i%2?1:-1)*(1.6+(i>>1)*2.1),back=GAP+1.2+i*1.15+extra;let tx=S.x-f[0]*back+Math.cos(S.yaw)*side,tz=S.z-f[1]*back-Math.sin(S.yaw)*side;const dx=b.x-S.x,dz=b.z-S.z,d=Math.hypot(dx,dz)||1;
 if(d<GAP){tx=S.x+dx/d*(GAP+3)+dz/d*side;tz=S.z+dz/d*(GAP+3)-dx/d*side}dogRun(b,dt,tx,tz,Math.max(b.top+2,Math.min(24,S.speed*1.05)));
 /* never closer than this, whatever the car does */
 const ex=b.x-S.x,ez=b.z-S.z,e=Math.hypot(ex,ez);if(e<GAP-1.6&&e>.01){const k=Math.min(1,dt*9)*(GAP-1.6-e)/e;b.x+=ex*k;b.z+=ez*k}return e}
function dogs(dt,t,S){const near=Math.hypot(-50-S.x,-180-S.z)<150;if(!near){for(const b of pack)if(b.g)b.g.visible=false;return}const rc=S.mode==='rc';let close=99;
 pack.forEach((b,i)=>{b.t+=dt;const o={ph:b.ph,go:b.sp>4?2:b.sp>.4?1:0,t:t+b.off*9,wag:rc?16:7};
  if(rc){close=Math.min(close,trail(b,i,dt,S));if(b.sp>5&&!b.hop&&R()<dt*.35){b.hop=1;b.hv=5.5}if(b.sp>5&&W.kindAt(b.x,b.z)===5&&R()<dt*10)puff(b.x,b.y+.12,b.z,{s:.13,v:2.2,c:0x7a5238,l:.4});if(b.sp<.6&&R()<dt*.25)ev.go('bark2')}
  else{if(b.t>4+b.off){b.t=0;b.wx=clamp(b.x+rnd(-14,14),L.DOG.x0+4,L.DOG.x1-4);b.wz=clamp(b.z+rnd(-12,12),L.DOG.z0+10,L.DOG.z1-4);if(!L.inDog(b.wx,b.wz,-2)){b.wx=b.x;b.wz=b.z}}dogRun(b,dt,b.wx??b.x,b.wz??b.z,b.st%2?3:9)}
  dogDraw(b,o)});
 if(rc&&S.speed>4&&close<20)chase+=dt}
export const chaseReset=()=>chase=0;
/* the big ball: shove it with the car, or a shin, into either goal */
export const ball={x:L.FIELD.x,z:L.FIELD.z,y:9,vx:0,vy:0,vz:0,idle:0,wait:0,m:null,r:1.35};
const BQ=new THREE.Quaternion(),BA=new THREE.Vector3();
function ballStep(dt,S){const b=ball,F=L.FIELD,d0=Math.hypot(b.x-S.x,b.z-S.z);if(d0>170){if(b.m)b.m.visible=false;return}
 if(!b.m){const g=new Geo();g.part(0);const C=[0xe5574a,0xfbf4e6,0xf2b134,0xfbf4e6,0x3f9c95,0xfbf4e6],n=12,m=8,P=(i,j)=>{const a=i/n*6.2832,e=j/m*Math.PI;return[Math.sin(e)*Math.cos(a)*b.r,Math.cos(e)*b.r,Math.sin(e)*Math.sin(a)*b.r]};for(let i=0;i<n;i++)for(let j=0;j<m;j++)g.quad(P(i+1,j),P(i+1,j+1),P(i,j+1),P(i,j),C[(i>>1)%6]);b.m=new THREE.Mesh(g.build(),ink());scene.add(b.m)}
 b.m.visible=true;const home=()=>{b.x=F.x;b.z=F.z;b.y=W.land(F.x,F.z)+9;b.vx=b.vy=b.vz=0;b.idle=0};if(b.wait>0&&(b.wait-=dt)<=0)home();
 const rr=b.r+(S.mode==='rc'?.75:.6),dx=b.x-S.x,dz=b.z-S.z,d=Math.hypot(dx,dz)||1;b.idle+=dt;
 if(d<rr&&Math.abs(b.y-S.y-.6)<1.9&&!S.lp){let ux=dx/d,uz=dz/d;const fx=-Math.sin(S.yaw),fz=-Math.cos(S.yaw);/* a little help toward the goal you are facing */
  const gx=(fx>0?F.x1:F.x0)-b.x,gz=F.z-b.z,gl=Math.hypot(gx,gz)||1;if(L.inR(F,b.x,b.z,2)&&(gx*fx+gz*fz)/gl>.5){ux=lerp(ux,gx/gl,.45);uz=lerp(uz,gz/gl,.45);const l=Math.hypot(ux,uz)||1;ux/=l;uz/=l}
  const hit=S.speed*Math.max(0,fx*dx/d+fz*dz/d)*1.25+1.5,al=b.vx*ux+b.vz*uz;if(al<hit){b.vx+=ux*(hit-al);b.vz+=uz*(hit-al);if(hit>7){b.vy=Math.max(b.vy,hit*.30);ev.go('kick',hit)}}b.x=S.x+dx/d*rr;b.z=S.z+dz/d*rr;b.idle=0}
 const px=b.x,pz=b.z;b.vy-=18*dt;b.x+=b.vx*dt;b.z+=b.vz*dt;b.y+=b.vy*dt;
 for(const p of pack){const ex=b.x-p.x,ez=b.z-p.z,e=Math.hypot(ex,ez);if(e<b.r+.5&&e>.01&&b.y<p.y+2.4){b.vx+=ex/e*3;b.vz+=ez/e*3;b.x=p.x+ex/e*(b.r+.5);b.z=p.z+ez/e*(b.r+.5)}}
 const r=W.bump(b.x,b.z,b.r*.9,b.y-.6);if(r[2]){const k=b.vx*r[2][0]+b.vz*r[2][1];b.x=r[0];b.z=r[1];if(k<0){b.vx-=1.6*k*r[2][0];b.vz-=1.6*k*r[2][1]}}
 if(!L.inDog(b.x,b.z,-1.6)){if(L.inDog(px,b.z,-1.6)){b.x=px;b.vx*=-.7}else if(L.inDog(b.x,pz,-1.6)){b.z=pz;b.vz*=-.7}else{b.x=px;b.z=pz;b.vx*=-.7;b.vz*=-.7}}
 const h=W.land(b.x,b.z)+b.r;if(b.y<h){b.y=h;if(b.vy<-3)b.vy*=-.55;else b.vy=0;const q=1.2;b.vx-=(W.land(b.x+q,b.z)-W.land(b.x-q,b.z))/(2*q)*9*dt;b.vz-=(W.land(b.x,b.z+q)-W.land(b.x,b.z-q))/(2*q)*9*dt;const f=Math.exp(-dt*.55);b.vx*=f;b.vz*=f}
 const v=Math.hypot(b.vx,b.vz);if(v>.05){BA.set(b.vz/v,0,-b.vx/v);BQ.setFromAxisAngle(BA,v*dt/b.r);b.m.quaternion.premultiply(BQ)}b.m.position.set(b.x,b.y,b.z);
 if(!b.wait||b.wait<=0){if((px>F.x0&&b.x<=F.x0||px<F.x1&&b.x>=F.x1)&&Math.abs(b.z-F.z)<3.9&&b.y<W.land(b.x,b.z)+3.6){b.wait=1.8;b.vx*=.15;b.vz*=.15;ev.go('goal',b);cheerT=1.6}else if(b.idle>15&&!L.inR(F,b.x,b.z,1))home()}}
/* Buster: beside you on land, along for the ride in the car, the swan and the sled */
function busterStep(dt,t,S){const b=buster,o={ph:b.ph,go:b.sp>4?2:b.sp>.4?1:0,t,wag:9};if(Math.hypot(b.x-S.x,b.z-S.z)>40||b.y===0){b.x=S.x+2;b.z=S.z+2;b.y=W.floorAt(b.x,b.z,S.y+2)}
 if(b.seat){b.go=0;o.go=0;o.ph=0;o.hd=Math.sin(t*1.7)*.12;o.hy=Math.sin(t*.8)*.4;b.x=b.seat.x;b.z=b.seat.z;if(!b.g)dogDraw(b,o);b.g.visible=true;b.g.position.copy(b.seat);b.g.quaternion.copy(b.sq);b.m.pose(b.rig,o);return}
 if(b.g)b.g.rotation.set(0,b.yaw,0,'YXZ');if(b.hide){if(b.g)b.g.visible=false;b.x=S.x;b.z=S.z;b.y=S.y;return}
 if(S.mode==='rc'){trail(b,5,dt,S,1);dogDraw(b,o);return}
 const r=S.mode==='rc'?-Math.sin(S.yaw)*S.speed*.3:Math.cos(S.yaw)*2.3-Math.sin(S.yaw)*-1,q=S.mode==='rc'?-Math.cos(S.yaw)*S.speed*.3:-Math.sin(S.yaw)*2.3-Math.cos(S.yaw)*-1;if(S.climb||S.air&&S.high>9){b.sp=0;o.go=0;o.hd=.5;b.yaw+=clamp(wrap(Math.atan2(-(S.x-b.x),-(S.z-b.z))-b.yaw),-3*dt,3*dt)}else{const tx=b.stay?b.stay[0]:S.x+r,tz=b.stay?b.stay[1]:S.z+q;dogRun(b,dt,tx,tz,Math.max(15,S.speed*1.15))}dogDraw(b,o)}
/* ---------- Sasquatch: look for him in the wet woods ---------- */
let sq=null;function squatchStep(dt,t,S){const d=Math.hypot(squatch.x-S.x,squatch.z-S.z);if(d>110){if(sq)sq.g.visible=false;if(squatch.st===2){squatch.st=0;squatch.x=-296;squatch.z=88}return}if(!sq){sq=new Rider('squatch');scene.add(sq.g)}sq.g.visible=true;const p=sq.p;squatch.t+=dt;
 if(squatch.st===0){p.hip.set(0,1.18,0);p.lean=.1;p.hl.set(-.42,.75,-.1);p.hr.set(.42,.75,-.1);if(d<15){squatch.st=1;squatch.t=0;ev.go('squatch')}}else if(squatch.st===1){p.hr.set(.6,2.3+Math.sin(t*12)*.12,-.1);if(squatch.t>2.4)squatch.st=2}
 else{const a=t*8;squatch.x-=6.5*dt;squatch.z+=2*dt;p.fl.set(-.16,Math.max(0,Math.cos(a))*.3,-Math.sin(a)*.5);p.fr.set(.16,Math.max(0,-Math.cos(a))*.3,Math.sin(a)*.5);p.hl.set(-.45,.9,Math.sin(a)*.5);p.hr.set(.45,.9,-Math.sin(a)*.5);p.lean=.3}
 sq.g.position.set(squatch.x,W.floorAt(squatch.x,squatch.z),squatch.z);sq.g.rotation.y=squatch.st===2?1.27:Math.atan2(-(S.x-squatch.x),-(S.z-squatch.z));sq.ease(dt,10)}
/* ---------- the regulars at the skatepark, and people watching ---------- */
const SKC={x:(L.SK.x0+L.SK.x1)/2,z:(L.SK.z0+L.SK.z1)/2},crew=[];
function skaters(dt,t,S){const near=Math.hypot(SKC.x-S.x,SKC.z-S.z)<95;if(!near){for(const c of crew)c.g.visible=false;return}
 if(!crew.length){for(const[sk,k]of[['nana',0],['salt',1],['squatch',2],['astro',3]]){const r=new Rider(sk),g=new THREE.Group();g.add(r.g);r.g.rotation.y=-1.5708;const b=new Rig(R0.skate().g,1);b.set(0,0,0,0);b.group.scale.setScalar(1.15);g.add(b.group);scene.add(g);crew.push({g,r,b,k,sk,v:0})}
  for(const[sk,u,v,y,yaw]of[['river',-36.35,8,0,-1.57],['plum',-36.35,-3,0,-1.57],['river',12,-21.35,0,3.14],['plum',25,21.35,0,0]]){const r=new Rider(sk),g=r.g;r.p.hip.set(0,.18,0);r.p.fl.set(-.13,-.38,-.42);r.p.fr.set(.13,-.38,-.42);r.p.hl.set(-.3,.1,-.05);r.p.hr.set(.3,.1,-.05);r.p.lean=.15;r.snap();g.position.set(SKC.x+u,W.skateH(SKC.x+u,SKC.z+v),SKC.z+v);g.rotation.y=yaw+3.1416*0;scene.add(g);crew.push({g,r,sit:1,k:u})}}
 for(const c of crew){c.g.visible=true;if(c.sit){c.r.p.hy=Math.sin(t*.5+c.k)*.7;if(cheerT>0){c.r.p.hl.set(-.35,1.5+Math.sin(t*20)*.1,-.1);c.r.p.hr.set(.35,1.5-Math.sin(t*20)*.1,-.1)}else{c.r.p.hl.set(-.3,.1,-.05);c.r.p.hr.set(.3,.1,-.05)}c.r.ease(dt,9);continue}
  c.g.visible=c.sk!==S.skin;const T=t*(.50+.04*c.k)+c.k*1.7,f=q=>{const P=[[Math.sin(q)*33.5,Math.sin(q*2+c.k)*3-13.5],[Math.sin(q)*33,8.6+Math.cos(q*2)*2],[21+Math.cos(q*1.6)*9.0,-8+Math.sin(q*1.6)*8.8],[-20+Math.cos(q)*13.5,-5+Math.sin(q)*13.6]][c.k];return P},[u,v]=f(T),[u2,v2]=f(T+.03);let x=SKC.x+u,z=SKC.z+v;const h=W.skateH(x,z);const a=W.skateH(x-.4,z)-W.skateH(x+.4,z),b=W.skateH(x,z-.4)-W.skateH(x,z+.4);pose3(c.g,x,h,z,u2-u,v2-v,a,.8,b,dt);
  const p=c.r.p;p.hip.set(0,.80*c.r.big**.6,.05);p.lean=.45;p.fl.set(-.27,.13,0);p.fr.set(.27,.13,0);p.hl.set(-.6,.95+Math.sin(T*3)*.2,-.2);p.hr.set(.6,1.05-Math.sin(T*3)*.2,.05);p.hy=1;c.r.ease(dt)}
 cheerT-=dt}
let cheerT=0;export const cheer=()=>{cheerT=1.6};
const Q1=new THREE.Quaternion(),PM=new THREE.Matrix4(),PF=new THREE.Vector3(),PN=new THREE.Vector3(),PR=new THREE.Vector3();
export function pose3(g,x,y,z,fx,fz,nx,ny,nz,dt,rate=16){PN.set(nx,ny,nz).normalize();PF.set(fx,0,fz);PF.addScaledVector(PN,-PF.dot(PN)).normalize();PR.crossVectors(PF,PN).normalize();PF.crossVectors(PN,PR).normalize();PM.makeBasis(PR,PN,PF.negate());Q1.setFromRotationMatrix(PM);g.position.set(x,y,z);g.quaternion.slerp(Q1,Math.min(1,dt*rate))}
/* ---------- chairlift ---------- */
const chair=(()=>{const g=new Geo();g.rod([0,0,0],[0,-2.1,0],.04,0x4a4456,.04,4);g.box(1.7,.08,.5,0xe5574a,0,-2.15,0);g.box(1.7,.55,.08,0xe5574a,0,-1.85,.24);const m=new THREE.InstancedMesh(g.build(),ink(),16);m.frustumCulled=false;scene.add(m);return m})();
function chairs(t,S){chair.visible=Math.hypot(275-S.x,88-S.z)<200;if(!chair.visible)return;const P=W.LIFT,n=P.length-1;for(let i=0;i<16;i++){let k=((t*.018+i/16)%1)*2;const up=k<1,u=(up?k:2-k)*n,a=Math.min(n-1,u|0),f=u-a,s=up?1.5:-1.5;FM.compose(FP.set(lerp(P[a][0],P[a+1][0],f)+s,lerp(P[a][2],P[a+1][2],f)-.05,lerp(P[a][1],P[a+1][1],f)+s*.4),FQ.setFromEuler(FE.set(Math.sin(t*1.5+i)*.05,up?-.35:2.8,0)),FS.setScalar(1));chair.setMatrixAt(i,FM)}chair.instanceMatrix.needsUpdate=true}
