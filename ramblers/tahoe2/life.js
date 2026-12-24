/* Everything that moves by itself: the wildlife, the shuttles, the climbers, and the pup */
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
/* who is about depends on the time of year: 0 spring, 1 summer, 2 fall, 3 winter */
export const season={i:1};const WARM=[0,1,2];
herd('deer',60,226,4,12);herd('fawn',64,232,2,6,{se:[0,1]});herd('deer',196,-20,3,12);herd('deer',12,100,3,8);herd('deer',-176,214,3,8);herd('deer',330,350,3,10);herd('deer',236,20,2,8);
herd('bear',-164,-34,1,10,{se:WARM,sc:1.15});herd('bear',-60,240,1,9,{se:WARM});herd('bear',146,206,1,9,{se:WARM});herd('bear',30,-74,1,8,{se:WARM,sc:.8});
herd('coyote',120,120,1,14);herd('coyote',310,318,2,16);herd('coyote',220,-70,1,10);
for(const[x,z]of[[-404,124],[-500,20],[-296,40],[-30,150],[430,176],[-36,322],[-470,-60]])herd('marmot',x,z,3,6,{se:WARM,sc:1.2});
for(const[x,z]of[[-146,-70],[146,-94],[96,130],[78,300]])new Beast('beaver',x,z,{b:'graze',r:5,se:WARM});
for(const[x,z,n]of[[150,-90,6],[108,60,6],[-128,20,5],[84,250,5],[-190,-128,4]])herd('goose',x,z,n,7,{b:'peck',se:WARM});
for(const[x,z]of[[168,-88],[-150,-100],[74,190],[330,284],[-404,150]])new Beast('heron',x,z,{b:'wade',se:WARM});
for(const[x,z]of[[-8,16],[340,140],[-392,-300],[50,-96],[-250,-140],[296,330],[-440,190]])herd('raven',x,z,2,5,{b:'peck'});
for(const[x,z,y,q]of[[-388,-205,44,30],[-130,70,46,34],[-60,-150,40,36],[-458,150,66,30]])new Beast('osprey',x,z,{b:'soar',y,r:q});
for(const[x,z,y,q]of[[-272,60,160,40],[150,-90,54,30],[440,250,72,38],[-330,-210,70,26]])new Beast('eagle',x,z,{b:'soar',y,r:q});
const walk=(b,dt,sp,yaw,lim=1.1)=>{b.yaw+=clamp(wrap(yaw-b.yaw),-3*dt,3*dt);const nx=b.x-Math.sin(b.yaw)*sp*dt,nz=b.z-Math.cos(b.yaw)*sp*dt,h=W.ground(nx,nz);if(W.waterY(nx,nz)!==null&&b.k!=='otter'&&b.k!=='beaver'||(h-W.ground(b.x,b.z))/Math.max(.001,sp*dt)>lim){b.yaw+=1.2*dt*8;return}b.x=nx;b.z=nz};
const BEH={
 graze(b,dt,t,S,d,o){const flee=d<(b.k==='bear'?0:11)&&(S.speed>4||d<4);if(flee){b.st=1;b.next=b.t+2.2;b.fy=Math.atan2(-(b.x-S.x),-(b.z-S.z))+Math.sin(b.hx)*.5}if(b.t>b.next){b.st=b.st===0?2:0;b.next=b.t+rnd(2,6);b.fy=Math.atan2(-(b.hx+rnd(-b.r,b.r)-b.x),-(b.hz+rnd(-b.r,b.r)-b.z))}
  const sp=b.st===1?(b.m.h>.5?11:5):b.st===2?(b.m.h>.5?1.6:1.1):0;b.sp=lerp(b.sp,sp,dt*4);if(b.sp>.2)walk(b,dt,b.sp,b.fy,b.high?3:1.2);const go=b.sp>4?2:b.sp>.3?1:0;b.ph+=dt*(b.sp>4?13:b.sp>.3?6:0)*(b.m.h<.4?1.5:1);b.y=lerp(b.y||W.ground(b.x,b.z),W.ground(b.x,b.z),Math.min(1,dt*14));
  if(b.k==='bear'&&d<11){b.yaw+=clamp(wrap(Math.atan2(-(S.x-b.x),-(S.z-b.z))-b.yaw),-2*dt,2*dt);o.hd=.1}else if(b.st===0)o.hd=(b.k==='bear'||b.k==='marmot'||b.k==='beaver'?-.25:-.95)*sm(0,1,Math.sin(b.t*.4)+.6);o.go=go;o.ph=b.ph},
 peck(b,dt,t,S,d,o){if(d<8&&S.speed>3&&b.st!==3){b.st=3;b.vy=7;b.fy=Math.atan2(-(b.x-S.x),-(b.z-S.z));b.air=0;ev.go(b.k==='raven'?'caw':'honk')}
  if(b.st===3){b.air+=dt;b.yaw=b.fy;b.x-=Math.sin(b.yaw)*9*dt;b.z-=Math.cos(b.yaw)*9*dt;b.vy-=5*dt;b.y+=b.vy*dt;o.flap=Math.sin(b.t*17);o.fold=0;const h=Math.max(W.land(b.x,b.z),W.waterY(b.x,b.z)!==null?wv(b.x,b.z,t):-99);if(b.y<h&&b.vy<0){b.st=0;b.y=h}}
  else{b.y=Math.max(W.land(b.x,b.z),W.waterY(b.x,b.z)!==null?wv(b.x,b.z,t)-.25:-99);b.yaw+=Math.sin(b.t*.6+b.hx)*dt*.6;o.fold=1;o.flap=0;o.pitch=-.25*Math.max(0,Math.sin(b.t*1.3+b.hx))}},
 wade(b,dt,t,S,d,o){if(d<12&&S.speed>4&&b.st!==3){b.st=3;b.vy=5;b.fy=Math.atan2(-(b.x-S.x),-(b.z-S.z))}if(b.st===3){b.yaw=lerp(b.yaw,b.fy,dt*3);b.x-=Math.sin(b.yaw)*8*dt;b.z-=Math.cos(b.yaw)*8*dt;b.vy=lerp(b.vy,1.4,dt);b.y+=b.vy*dt;o.flap=Math.sin(b.t*6.5);if(d>95){b.st=0;b.x=b.hx;b.z=b.hz}}else{b.y=Math.max(W.land(b.x,b.z),-.3);o.fold=1;o.flap=0;o.pitch=Math.sin(b.t*.35+b.hx)>.8?-.5:0}},
 soar(b,dt,t,S,d,o){const a=b.t*(b.k==='eagle'?.20:.30)+b.hx;b.x=b.hx+Math.cos(a)*b.r;b.z=b.hz+Math.sin(a)*b.r;b.yy=b.yy||b.y;b.y=b.yy+Math.sin(b.t*.3)*3;b.yaw=Math.atan2(Math.sin(a),-Math.cos(a));o.flap=Math.sin(b.t*.5+b.hx)>(b.k==='eagle'?.80:.55)?Math.sin(b.t*(b.k==='eagle'?6:9))*.7:.18;o.roll=-.35},
 leap(b,dt,t,S,d,o){if(b.br===undefined){b.y=-3;if(b.t>b.next){b.br=0;b.next=b.t+rnd(2,8);b.x=b.hx+rnd(-3,3);b.z=b.hz;b.yaw=-1.5708+rnd(-.3,.3);b.bv=rnd(7,9.5);b.by=0;burst(5,b.x,.2,b.z,{s:.35,v:3})}else return}b.br+=dt;b.bv-=14*dt;b.by+=b.bv*dt;b.x+=2.4*dt;b.y=b.by;o.ph=b.t*26;o.pitch=clamp(b.bv*.12,-1.2,1.2);if(b.by<-.5){b.br=undefined;burst(6,b.x,.2,b.z,{s:.35,v:3})}},
};
/* ---------- white throated swifts at the falls and a skein of geese, one draw call ---------- */
const FN=200,fg=(()=>{const g=new Geo();g.loft([[-.30,0,.001,.001],[-.2,0,.07,.07],[.1,0,.06,.05],[.36,0,.001,.001]],0xffffff,5);for(const s of[-1,1]){g.tri([0,.02,-.12],[s*.95,.02,.12],[0,.02,.14],0xf0f0f0);g.tri([0,.02,.14],[s*.95,.02,.12],[0,.02,-.12],0xf0f0f0)}const m=new THREE.InstancedMesh(g.build(),ink(),FN);m.setColorAt(0,new THREE.Color());m.frustumCulled=false;scene.add(m);return m})();
{fg.material.vertexShader=fg.material.vertexShader.replace('vec4 p=vec4(position,1.);','vec4 p=vec4(position,1.);{float id=float(gl_InstanceID);p.y+=abs(p.x)*sin(uT*(9.+mod(id,5.))+id)*.65;}')}
const FM=new THREE.Matrix4(),FP=new THREE.Vector3(),FQ=new THREE.Quaternion(),FE=new THREE.Euler(),FS=new THREE.Vector3(),FC=new THREE.Color();
const SWIFTS=[[-452,-192,26],[-182,240,24],[-60,310,60],[409,-110,46]];
function flocks(dt,t,S){let n=0;const put=(x,y,z,yaw,roll,s,c)=>{if(n>=FN)return;fg.setMatrixAt(n,FM.compose(FP.set(x,y,z),FQ.setFromEuler(FE.set(0,yaw,roll,'YXZ')),FS.setScalar(s)));fg.setColorAt(n,FC.setHex(c,THREE.LinearSRGBColorSpace));n++};
 for(const[cx,cz,y]of SWIFTS)if(Math.hypot(cx-S.x,cz-S.z)<190)for(let i=0;i<22;i++){const a=t*(.5+.05*(i%5))*(i%2?1:-1)+i*1.7+cx,r=5+(i*7%17);put(cx+Math.cos(a)*r,y+Math.sin(t*.8+i*2)*6+(i%7)*1.6,cz+Math.sin(a)*r*.6,Math.atan2(Math.sin(a),-Math.cos(a))+(i%2?0:Math.PI),(i%2?-1:1)*.5,.55,0x352d3c)}
 {const u=(t*.012)%1,gx=lerp(440,-440,u),gz=lerp(-60,-130,u),gy=54;if(Math.hypot(gx-S.x,gz-S.z)<260){const yaw=Math.atan2(880,-70),fx=-Math.sin(yaw),fz=-Math.cos(yaw);for(let i=0;i<15;i++){const s=i?((i%2)*2-1):0,k=(i+1)>>1;put(gx-fx*k*2.6+fz*s*k*1.9,gy+Math.sin(t+i)*.4,gz-fz*k*2.6-fx*s*k*1.9,yaw,0,1.3,0x6a5a4c)}}}
 fg.count=n;fg.instanceMatrix.needsUpdate=true;if(fg.instanceColor)fg.instanceColor.needsUpdate=true}
/* ---------- two more shuttles working the loop ---------- */
const LOOP=L.ROADS[0].p;const LEN=[0];for(let i=1;i<LOOP.length;i++)LEN.push(LEN[i-1]+Math.hypot(LOOP[i][0]-LOOP[i-1][0],LOOP[i][1]-LOOP[i-1][1]));
const TOTAL=LEN[LEN.length-1];const along=s=>{s=((s%TOTAL)+TOTAL)%TOTAL;let a=0,b=LEN.length-1;while(b-a>1){const m=(a+b)>>1;if(LEN[m]<s)a=m;else b=m}const f=(s-LEN[a])/(LEN[b]-LEN[a]||1);return[lerp(LOOP[a][0],LOOP[b][0],f),lerp(LOOP[a][1],LOOP[b][1],f)]};
export const buses=[];
function shuttles(dt,t,S){if(!buses.length)for(const[paint,trim,s]of[[0x4f8a5a,0xfbf4e6,TOTAL*.12],[0xd8432b,0x2a2834,TOTAL*.45],[0x4c86c6,0xf2b134,TOTAL*.78]]){const d=R0.rig4(paint,trim),rig=new Rig(d.g,d.bones,{hull:.02}),dr=new Rider(['river','plum','salt'][buses.length%3]);dr.g.position.set(-.40,1.12,.18);{const p=dr.p;p.hip.set(0,.72,.1);p.lean=-.02;p.fl.set(-.13,.3,-.58);p.fr.set(.13,.3,-.58);p.hl.set(-.19,1.12,-.46);p.hr.set(.19,1.12,-.46);dr.snap()}rig.group.add(dr.g);rig.group.rotation.order='YXZ';scene.add(rig.group);buses.push({d,rig,g:rig.group,s,x:0,z:0,y:0,yaw:0,sp:9,roll:0,wait:0})}
 for(const b of buses){const[px,pz]=along(b.s),dp=Math.hypot(px-S.x,pz-S.z);
  /* a shuttle stops for anyone in the road ahead of it */
  const[ax,az]=along(b.s+7),block=Math.hypot(ax-S.x,az-S.z)<5.5&&Math.abs(S.y-b.y)<4;b.sp=lerp(b.sp,block?0:9,Math.min(1,dt*3));b.s+=b.sp*dt;b.roll+=b.sp*dt;
  const[x,z]=along(b.s),[x2,z2]=along(b.s+3),[x0,z0]=along(b.s-3);b.x=x;b.z=z;b.yaw=Math.atan2(-(x2-x0),-(z2-z0));b.y=W.floorAt(x,z,b.y+2.5);const pit=Math.atan2(W.floorAt(x2,z2,b.y+2.5)-W.floorAt(x0,z0,b.y+2.5),6);
  b.g.visible=Math.hypot(x-S.x,z-S.z)<230;if(!b.g.visible)continue;b.g.position.set(x,b.y,z);b.g.rotation.set(pit,b.yaw,0,'YXZ');b.d.anim(b.rig,{roll:b.roll,steer:wrap(Math.atan2(-(along(b.s+5)[0]-x),-(along(b.s+5)[1]-z))-b.yaw)});
  if(dp<3.4&&true&&Math.abs(S.y-b.y)<3){const dx=S.x-x,dz=S.z-z,q=Math.hypot(dx,dz)||1;S.x=x+dx/q*3.4;S.z=z+dz/q*3.4}}}
/* ---------- other people out for the day: riders on the trails, sleds in the snow, paddlers, sailboats ---------- */
const lenOf=p=>{const a=[0];for(let i=1;i<p.length;i++)a.push(a[i-1]+Math.hypot(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1]));return a};
const TR=n=>L.TRAILS.find(t=>t.n===n).p,oval=(x,z,a,b,n=60)=>Array.from({length:n+1},(_,i)=>{const t=i/n*6.2832;return[x+Math.cos(t)*a,z+Math.sin(t)*b]});
const FOLK=[
 {k:'bike',p:TR('corral'),v:11,s:0,skin:'river',se:[0,1,2]},{k:'bike',p:TR('corral'),v:11,s:46,skin:'plum',se:[0,1,2]},{k:'bike',p:TR('tm1'),v:9,s:10,skin:'plum',se:[0,1,2]},{k:'bike',p:TR('burn'),v:9,s:0,skin:'river',se:[0,1,2]},{k:'bike',p:TR('ridge'),v:7,s:20,skin:'plum',se:[0,1,2],back:1},{k:'bike',p:TR('washoe'),v:8,s:30,skin:'river',se:[0,1,2],back:1},
 {k:'sled',p:TR('hope1'),v:13,s:0,skin:'salt',back:1},{k:'sled',p:TR('hope2'),v:14,s:30,skin:'plum',back:1},{k:'sled',p:oval(L.ICE.x,L.ICE.z,24,8),v:15,s:0,skin:'river',loop:1},
 {k:'kayak',p:oval(-376,-203,34,17),v:1.7,s:0,skin:'river',c:0xe5574a,loop:1,se:[0,1,2]},{k:'kayak',p:oval(-376,-203,30,14),v:1.5,s:9,skin:'plum',c:0xf2b134,loop:1,se:[0,1,2]},{k:'kayak',p:oval(-132,110,20,60),v:1.8,s:40,skin:'nana',c:0x3f9c95,loop:1,se:[0,1,2]},{k:'kayak',p:oval(-462,152,30,16),v:1.5,s:10,skin:'river',c:0x4c86c6,loop:1,se:[1,2]},
 {k:'sail',p:oval(180,-215,70,34),v:3.4,s:0,c:0xe5574a,loop:1,se:[0,1,2]},{k:'sail',p:oval(-90,-190,54,26),v:3.0,s:80,c:0x1f8f8a,loop:1,se:[0,1,2]},{k:'sail',p:oval(320,-240,40,40),v:3.2,s:20,c:0xf2b134,loop:1,se:[0,1,2]},
];
const kayakG=c=>{const g=new Geo();g.loft([[-2,.18,.001,.001],[-1.6,.12,.22,.16],[0,.10,.36,.22],[1.6,.12,.22,.16],[2,.18,.001,.001]],c,10,0xfbf4e6);g.ball(.3,0x2a2834,0,.27,.1,.8,.35,1.5,8);return g},sailG=c=>{const g=new Geo(),two=(a,b,d,k)=>{g.tri(a,b,d,k);g.tri(d,b,a,k)};g.loft([[-3.4,.7,.001,.001],[-3.2,.6,.18,.3],[-1.5,.35,.85,.5],[1.2,.35,1.0,.5],[2.6,.42,.8,.42],[2.65,.45,.001,.001]],0xfbf6ea,12,c);g.box(1.2,.35,1.5,0xb98a5a,0,.9,.2);g.rod([0,.7,-.6],[0,8.4,-.6],.07,0xe9e4d8,.04,6);g.rod([0,1.7,-.6],[.3,1.7,2.5],.05,0xe9e4d8,.04,5);two([0,8.2,-.55],[0,1.85,-.55],[.55,1.85,2.4],0xfdfaf2);two([0,7.2,-.65],[0,1.4,-3.1],[.4,1.6,-.7],c);g.cap([.4,.9,1.2],[.4,1.5,1.2],.2,c,7);g.ball(.15,0xd9a07a,.4,1.85,1.2,1,1,1,7);return g};
const tq=new THREE.Quaternion(),tm=new THREE.Matrix4(),tf=new THREE.Vector3(),tn=new THREE.Vector3(),tr=new THREE.Vector3();
function moving(dt,t,S){for(const f of FOLK){if(!f.len){f.len=lenOf(f.p);f.L=f.len[f.len.length-1];f.dir=1;f.x=f.p[0][0];f.z=f.p[0][1]}
  f.s+=f.v*f.dir*dt*(f.stop?.0:1);if(f.loop)f.s=((f.s%f.L)+f.L)%f.L;else if(f.s>f.L-1){if(f.back){f.dir=-1;f.s=f.L-1}else f.s=1}else if(f.s<1){f.dir=1;f.s=1}
  let a=0,b=f.len.length-1;while(b-a>1){const m=(a+b)>>1;if(f.len[m]<f.s)a=m;else b=m}const u=(f.s-f.len[a])/(f.len[b]-f.len[a]||1);f.x=lerp(f.p[a][0],f.p[b][0],u);f.z=lerp(f.p[a][1],f.p[b][1],u);
  const off=(f.k==='bike'||f.k==='sled')?1.1:0,hd=Math.atan2(-(f.p[b][0]-f.p[a][0])*f.dir,-(f.p[b][1]-f.p[a][1])*f.dir);if(f.yaw===undefined)f.yaw=hd;f.yaw+=clamp(wrap(hd-f.yaw)*6,-3,3)*dt;
  const x=f.x+Math.cos(f.yaw)*off,z=f.z-Math.sin(f.yaw)*off,d=Math.hypot(x-S.x,z-S.z),ok=(!f.se||f.se.includes(season.i))&&!(f.k==='bike'&&W.snowAt(x,z)>.5)&&!(f.k==='sled'&&W.snowAt(x,z)<.2&&W.kindAt(x,z)!==9);
  const vis=ok&&d<(f.k==='sail'?420:150);if(!vis){if(f.g)f.g.visible=false;continue}
  if(!f.g){f.g=new THREE.Group();scene.add(f.g);if(f.k==='bike'||f.k==='sled'){const m=R0[f.k==='bike'?'ebike':'sled']();f.r=new Rig(m.g,m.bones);f.r.anim=m.anim;f.r.group.scale.setScalar(1.12);f.g.add(f.r.group)}else f.g.add(new THREE.Mesh((f.k==='sail'?sailG:kayakG)(f.c).build(),ink()));if(f.skin){f.m=new Rider(f.skin);f.g.add(f.m.g)}}
  f.g.visible=true;f.roll=(f.roll||0)+f.v*dt;const w=W.waterY(x,z),wet=f.k==='kayak'||f.k==='sail';let y=wet?wv(x,z,t):W.floorAt(x,z,(f.y??99)+3);
  /* a little hop over every bump */
  if(!wet){f.vy=(f.vy||0);if(f.y===undefined)f.y=y;const dy=(y-f.y)/Math.max(dt,.004);if(f.air){f.vy-=20*dt;f.y+=f.vy*dt;if(f.y<=y){f.y=y;f.air=0}}else if(f.lv-dy>5&&f.lv>1.5){f.air=1;f.vy=Math.min(8,f.lv);f.y+=.05}else f.y=y;if(!f.air)f.lv=clamp(dy,-9,9)}else f.y=y;
  const e=1.0;if(wet)tn.set(-(wv(x+2,z,t)-wv(x-2,z,t))/4+(f.k==='sail'?.10*Math.cos(f.yaw):0),1,-(wv(x,z+2,t)-wv(x,z-2,t))/4-(f.k==='sail'?.10*Math.sin(f.yaw):0));else tn.set(-(W.ground(x+e,z)-W.ground(x-e,z))/(2*e),1,-(W.ground(x,z+e)-W.ground(x,z-e))/(2*e));tn.normalize();tf.set(-Math.sin(f.yaw),0,-Math.cos(f.yaw));tf.addScaledVector(tn,-tf.dot(tn)).normalize();tr.crossVectors(tf,tn).normalize();tm.makeBasis(tr,tn,tf.negate());tq.setFromRotationMatrix(tm);f.g.position.set(x,f.y,z);f.g.quaternion.slerp(tq,Math.min(1,dt*10));
  if(f.m){const p=f.m.p;if(f.k==='bike'){const c=f.roll*.55,q=1.12;p.hip.set(0,f.air?1.26:1.165,.3);p.lean=.4;for(const s of[-1,1]){(s<0?p.hl:p.hr).set(s*.31*q,1.235*q,-.29*q);const a=c+(s<0?Math.PI:0);(s<0?p.fl:p.fr).set(s*.15*q,(.33+Math.cos(a)*.17)*q,(.06-Math.sin(a)*.17)*q)}}
   else if(f.k==='sled'){p.hip.set(0,f.air?1.18:1.02,.42);p.lean=.38;p.fl.set(-.34,.47,.2);p.fr.set(.34,.47,.2);p.hl.set(-.36,1.21,-.18);p.hr.set(.36,1.21,-.18);if(Math.random()<dt*12)puff(x+Math.sin(f.yaw),f.y+.15,z+Math.cos(f.yaw),{s:.3,v:1.8,c:0xffffff,l:.5})}
   else{const q=Math.sin(t*1.9+f.L);p.hip.set(0,.34,.12);p.lean=.05;p.fl.set(-.16,.24,-.75);p.fr.set(.16,.24,-.75);p.kl.set(-.5,1,-.2);p.kr.set(.5,1,-.2);p.hl.set(-.42,.72+q*.18,-.34-q*.12);p.hr.set(.42,.72-q*.18,-.34+q*.12)}
   if(f.r)f.r.anim(f.r,{roll:f.roll,crank:f.roll*.55,steer:0,pitch:0,lean:0});f.m.ease(dt,14)}}}
/* ---------- kokanee: every fall the creek turns red with them ---------- */
let kok=null;const KP=[];function kokanee(dt,t,S){const near=season.i===2&&Math.hypot(-138-S.x,-70-S.z)<130;if(!near){if(kok)kok.visible=false;return}
 if(!kok){const m=ANIMALS.salmon();kok=new THREE.InstancedMesh(m.g.build(),ink(),70);kok.frustumCulled=false;kok.material.vertexShader=kok.material.vertexShader.replace('vec4 p=vec4(position,1.);','vec4 p=vec4(position,1.);{float id=float(gl_InstanceID);p.x+=sin(uT*9.+id*1.7+p.z*3.)*.13*(p.z+.6);}');scene.add(kok);const C=L.TAYLOR;for(let i=0;i<70;i++){const q=C[4+((i*7)%(C.length-10))],p=C[3+((i*7)%(C.length-10))],a=Math.atan2(-(p[0]-q[0]),-(p[1]-q[1]));KP.push([q[0]+rnd(-3.6,3.6),q[1]+rnd(-2,2),a,rnd(.8,1.25),rnd(0,6)])}}
 kok.visible=true;let n=0;for(const k of KP){const x=k[0]+Math.sin(t*.5+k[4])*.8,z=k[1]+Math.cos(t*.4+k[4])*.8,g=W.land(x,z);if(g>-.35)continue;const jump=Math.max(0,Math.sin(t*.35+k[4]*3)-.985)*70;kok.setMatrixAt(n++,FM.compose(FP.set(x,Math.max(g+.25,-.42)+jump,z),FQ.setFromEuler(FE.set(jump>.02?.5:0,k[2],0,'YXZ')),FS.setScalar(k[3])))}kok.count=n;kok.instanceMatrix.needsUpdate=true}
/* ---------- fireworks over the lake on summer nights ---------- */
let fwT=3;const FW=[0xff6a5a,0xffd76a,0x8fe6dc,0xff9ad0,0xfff6dc,0x9ab8ff];
export function fireworks(dt,S,dark){if(season.i!==1||dark<.7||S.z>120||S.x<-330)return;if((fwT-=dt)>0)return;fwT=rnd(1.4,4.2);const x=clamp(S.x,-120,330)+rnd(-60,60),z=-218+rnd(-26,26),y=rnd(46,74),n=44,c=FW[(R()*6)|0],c2=FW[(R()*6)|0],sp=rnd(13,19);for(let i=0;i<n;i++){const a=R()*6.283,u=R()*2-1,q=Math.sqrt(1-u*u);puff(x,y,z,{s:.85,v:0,vx:Math.cos(a)*q*sp,vy:u*sp+3,vz:Math.sin(a)*q*sp,c:i%3?c:c2,l:1.7,g:7,grow:-.5,a:1,e:1})}ev.go('boom')}
/* ---------- the pup: Kiva is his beach. He never leaves it, and nobody brings him along. ---------- */
export const pup={x:-50,z:-92,y:0,yaw:0,ph:0,sp:0,st:0,t:0,hop:0,g:null,chasing:false,gap:99};
function dogRun(b,dt,tx,tz,want){const dx=tx-b.x,dz=tz-b.z,d=Math.hypot(dx,dz);b.sp=lerp(b.sp,d<1.2?0:Math.min(want,d*2.2),Math.min(1,dt*4));if(b.sp>.3){b.yaw+=clamp(wrap(Math.atan2(-dx,-dz)-b.yaw),-7*dt,7*dt);b.x-=Math.sin(b.yaw)*b.sp*dt;b.z-=Math.cos(b.yaw)*b.sp*dt;[b.x,b.z]=W.bump(b.x,b.z,.4,b.y+.5)}
 b.ph+=dt*(b.sp>4?15:b.sp>.4?8:0);const g=W.floorAt(b.x,b.z,b.y+1.5);if(b.hop){b.hv-=22*dt;b.y+=b.hv*dt;if(b.y<=g){b.y=g;b.hop=0}}else b.y=lerp(b.y,g,Math.min(1,dt*16))}
const GAP=8,inK=(x,z)=>x>L.KIVA.x0&&x<L.KIVA.x1&&z<L.KIVA.z1&&W.waterY(x,z)===null;
function pupStep(dt,t,S){const b=pup;if(!b.g){const m=kit('pup');b.m=m;b.rig=new Rig(m.buf,m.bones);b.g=b.rig.group;b.g.rotation.order='YXZ';scene.add(b.g);b.y=W.ground(b.x,b.z)}b.t+=dt;
 const meadow=S.mode==='rc'?L.meadowAt(S.x,S.z,4):null;const o={t,wag:meadow?16:7};
 if(meadow){/* the game: the car runs, the pup chases, and never quite gets it */
  const mx=meadow.x0+3,Mx=meadow.x1-3;if(Math.hypot(b.x-S.x,b.z-S.z)>70){b.x=clamp(S.x+18,mx,Mx);b.z=clamp(S.z+10,-108,-66);b.y=W.ground(b.x,b.z)}
  const f=[-Math.sin(S.yaw),-Math.cos(S.yaw)];let dx=b.x-S.x,dz=b.z-S.z;const d=Math.hypot(dx,dz)||1;let tx=S.x-f[0]*(GAP+2),tz=S.z-f[1]*(GAP+2);if(d<GAP){tx=S.x+dx/d*(GAP+4);tz=S.z+dz/d*(GAP+4)}dogRun(b,dt,tx,tz,Math.min(19,S.speed*.95+2));
  dx=b.x-S.x;dz=b.z-S.z;const e=Math.hypot(dx,dz)||1;if(e<GAP-2){const k=GAP-2-e;b.x+=dx/e*k;b.z+=dz/e*k}b.gap=e;b.chasing=S.speed>4&&e<26;if(b.sp>6&&!b.hop&&R()<dt*.3){b.hop=1;b.hv=5.5}}
 else{b.chasing=false;if(!inK(b.x,b.z)){b.x=-50;b.z=-92;b.y=W.ground(b.x,b.z);b.sp=0}
  if(b.t>4){b.t=0;b.wx=rnd(-90,0);b.wz=rnd(-108,-76);b.lie=R()<.35}if(b.wx!==undefined&&!b.lie)dogRun(b,dt,b.wx,b.wz,6);else b.sp=0;o.hd=b.lie?-.5:0}
 o.ph=b.ph;o.go=b.sp>4?2:b.sp>.4?1:0;const far=Math.hypot(b.x-S.x,b.z-S.z);b.g.visible=far<140;if(b.g.visible){b.g.position.set(b.x,b.y,b.z);b.g.rotation.set(0,b.yaw,0,'YXZ');b.m.pose(b.rig,o)}}
/* the regulars: they mind their own business by the water */
const pals=[['lab',-86,-106],['corgi',-14,-104],['poodle',-70,-78]].map(([k,x,z])=>({k,x,z,y:0,yaw:rnd(-3,3),ph:0,sp:0,t:rnd(0,4),hop:0,hx:x,hz:z}));
function palStep(dt,t,S){const near=Math.hypot(-50-S.x,-92-S.z)<130;for(const b of pals){if(!near){if(b.g)b.g.visible=false;continue}if(!b.g){const m=kit(b.k);b.m=m;b.rig=new Rig(m.buf,m.bones);b.g=b.rig.group;b.g.rotation.order='YXZ';scene.add(b.g);b.y=W.ground(b.x,b.z)}b.t+=dt;if(b.t>5){b.t=rnd(0,2);b.wx=b.hx+rnd(-12,12);b.wz=b.hz+rnd(-7,7);b.lie=R()<.5}
  if(b.wx!==undefined&&!b.lie&&inK(b.wx,b.wz))dogRun(b,dt,b.wx,b.wz,5);else b.sp=0;b.g.visible=true;b.g.position.set(b.x,b.y,b.z);b.g.rotation.set(0,b.yaw,0,'YXZ');b.m.pose(b.rig,{ph:b.ph,go:b.sp>4?2:b.sp>.4?1:0,t:t+b.hx,wag:8,hd:b.lie?-.4:0})}}
/* ---------- */
const FAR=130;export const crowd={k:1};
export function lifeStep(dt,t,S){
 for(let bi=0;bi<beasts.length;bi++){const b=beasts[bi];if(b.se&&!b.se.includes(season.i)){if(b.g)b.g.visible=false;continue}if(crowd.k<1&&(bi*7%10)/10>=crowd.k){if(b.g)b.g.visible=false;continue}const d=Math.hypot(b.x-S.x,b.z-S.z),lim=b.b==='soar'?230:FAR;
  if(d>lim){if(b.g)b.g.visible=false;if(b.b==='soar')b.t+=dt;continue}if(!b.g)b.make();b.g.visible=true;b.t+=dt;const o={ph:b.ph,go:0,t:b.t};BEH[b.b](b,dt,t,S,d,o);b.g.position.set(b.x,b.y,b.z);b.g.rotation.y=b.yaw;b.m.pose(b.rig,o)}
 flocks(dt,t,S);shuttles(dt,t,S);moving(dt,t,S);kokanee(dt,t,S);pupStep(dt,t,S);palStep(dt,t,S);
 for(let i=0;i<W.flames.length;i++){const f=W.flames[i];f.scale.set(1+.15*Math.sin(t*13+i),1+.25*Math.sin(t*9+i*2),1+.15*Math.cos(t*11+i))}}
