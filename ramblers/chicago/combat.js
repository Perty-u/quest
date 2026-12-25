/* Multiplayer tag with cartoon blasters. Only people who have armed themselves can be hit; crowds, animals and everyone else are left alone.
   No server decides anything: each shot is sent along with your position, every screen flies it, and the one being aimed at says whether it landed.
   Combat(O) -> {state(), step(dt), toggle(), fire(down), toss(), bonk(), swap(), armed, label, ...} */
import{THREE,Geo,ink}from'./engine.js';
export const GUNS=[
 {n:'Snowball blaster',c:0xf6fbff,c2:0x45b8e8,dmg:22,rate:.3,v:58,g:9,r:.26,range:70,ammo:Infinity},
 {n:'Water soaker',c:0x6fd2ff,c2:0x7ee04a,dmg:9,rate:.1,v:50,g:11,r:.17,range:48,ammo:90},
 {n:'Confetti popper',c:0xff4f8b,c2:0xffd23f,dmg:16,rate:.8,v:44,g:4,r:.14,range:17,ammo:18,n2:8,spread:.11},
 {n:'Pie cannon',c:0xfbe3a2,c2:0xd8432b,dmg:130,rate:1.2,v:36,g:6,r:.55,range:80,ammo:6,splash:6},
 {n:'Zap wand',c:0xb77bff,c2:0xffd23f,dmg:85,rate:1.1,v:240,g:0,r:.22,range:160,ammo:8}];
const BALLOON=8,BONK=9,SHOT={[BALLOON]:{c:0xff5a4a,dmg:110,v:26,g:22,r:.5,range:90,splash:6.5},[BONK]:{dmg:120}};
const num=(v,a=5000)=>Number.isFinite(v)&&Math.abs(v)<=a;
export function Combat(O){ /* O: scene, S, net, peers (drawn), nameOf, spots, floor(x,z,y), view() -> {yaw, mode, foot, fly, busy}, toast(t,s), sfx(kind), respawn(spot), xr() */
 const S=O.S,me={armed:false,gun:0,ammo:GUNS.map(g=>g.ammo),have:GUNS.map((g,i)=>i===0),shield:100,hurt:0,cool:0,k:0,d:0,kb:'',safe:0,down:0,nades:3,nadeT:0,seq:0,out:[],trigger:false,flash:0};
 const seen=new Map(),shots=[],lock={id:null};
 const mat=c=>new THREE.MeshBasicMaterial({color:c}),ball=new THREE.SphereGeometry(1,8,6),mats=new Map(),M=c=>mats.get(c)||mats.set(c,mat(c)).get(c);
 /* the blasters: fat and bright, so nobody mistakes them for anything else */
 const gunGeo=i=>{const G=GUNS[i],g=new Geo(),D=0x2a2834,a=G.c,b=G.c2;g.box(.2,.34,.24,D,0,-.2,.14,.3);
  if(i===0){g.cyl(.2,.2,.62,b,0,0,-.1,1.5708,0,12);g.torus(.21,.05,D,0,0,-.42,0,0,0,6.283,14,5);g.ball(.2,a,0,.24,.06,1,1,1,10)}
  else if(i===1){g.box(.22,.24,.66,b,0,0,-.05);g.ball(.24,a,0,.24,.1,1,.9,1.2,10);g.cyl(.06,.09,.4,D,0,0,-.55,1.5708,0,8)}
  else if(i===2){g.cyl(.3,.12,.55,a,0,0,-.22,-1.5708,0,14);g.torus(.3,.05,b,0,0,-.5,0,0,0,6.283,16,5)}
  else if(i===3){g.cyl(.24,.24,1.0,D,0,.04,-.1,1.5708,0,14);g.cyl(.34,.34,.14,a,0,.04,-.66,1.5708,0,16);g.ball(.12,b,0,.04,-.74,1,1,1,8)}
  else{g.cyl(.05,.07,1.0,D,0,0,-.2,1.5708,0,8);g.ball(.17,a,0,0,-.76,1,1,1,10);for(let k=0;k<4;k++){const t=k*1.5708;g.cyl(0,.05,.22,b,Math.cos(t)*.2,Math.sin(t)*.2,-.76,0,t-1.5708,4)}}
  return g.build()};
 const geos=[],held=new Map();
 const gunMesh=i=>{const m=new THREE.Mesh(geos[i]=geos[i]||gunGeo(i),ink());return m};
 function hold(key,show,i,x,y,z,yaw,big){let h=held.get(key);if(!show){if(h)h.m.visible=false;return}if(!h||h.i!==i){if(h)O.scene.remove(h.m);h={i,m:gunMesh(i)};held.set(key,h);O.scene.add(h.m)}
  const s=Math.sin(yaw),c=Math.cos(yaw),rx=big?1:.46,fz=big?.3:.3;h.m.visible=true;h.m.scale.setScalar(big?2.3:1.15);h.m.position.set(x+c*rx-s*fz,y,z-s*rx-c*fz);h.m.rotation.y=yaw}
 const up={foot:1.15,heli:.5,plane:1.6,yacht:8.2,train:4.6,ride:2.45},lift=m=>m==='foot'?up.foot:m==='heli'?up.heli:m.startsWith('plane')?up.plane:m==='yacht'?up.yacht:m==='train'?up.train:up.ride;
 const size=m=>m==='foot'?1.15:m==='yacht'||m==='train'?4.2:m.startsWith('plane')||m==='heli'?3.2:2;
 /* pickups: a spinning blaster over a ring */
 let picks=null;const PICKS=O.spots.map((s,i)=>[s.x+9,s.z-5,1+i%4]);
 const buildPicks=()=>{if(picks)return;picks=PICKS.map(([x,z,i])=>{const g=new THREE.Group(),y=O.floor(x,z,8),m=gunMesh(i);m.scale.setScalar(2.1);m.position.y=1.9;const ring=new THREE.Mesh(new THREE.TorusGeometry(1.5,.14,6,22),M(GUNS[i].c2));ring.rotation.x=1.5708;ring.position.y=.2;g.add(m,ring);g.position.set(x,y,z);O.scene.add(g);return{g,m,x,z,y,i,back:0}})};
 const mark=new THREE.Mesh(new THREE.TorusGeometry(1,.09,6,4),new THREE.MeshBasicMaterial({color:0xff3b30,depthTest:false,fog:false,transparent:true}));mark.renderOrder=30;mark.visible=false;O.scene.add(mark);
 const bits=[],cube=new THREE.BoxGeometry(.22,.22,.06);
 function burst(x,y,z,c,n){for(let i=0;i<n&&bits.length<120;i++){const m=new THREE.Mesh(cube,M(c));m.position.set(x,y,z);O.scene.add(m);bits.push({m,vx:(Math.random()-.5)*9,vy:Math.random()*7,vz:(Math.random()-.5)*9,t:.5+Math.random()*.5})}}
 function flutter(dt){for(let i=bits.length-1;i>=0;i--){const b=bits[i];b.vy-=14*dt;b.m.position.x+=b.vx*dt;b.m.position.y+=b.vy*dt;b.m.position.z+=b.vz*dt;b.m.rotation.x+=dt*9;b.m.rotation.y+=dt*7;if((b.t-=dt)<=0){O.scene.remove(b.m);bits.splice(i,1)}}}
 const foes=()=>{const out=[];for(const[id,p]of O.peers){const q=O.net.peers.get(id);if(q&&!q.gone&&q.w>0)out.push({id,p,q})}return out};
 const canAct=()=>{const v=O.view();return me.armed&&me.down<=0&&!v.busy};
 /* the nearest armed player roughly where you are looking: shots bend to them, which is what makes it playable on a phone */
 function aim(range){const v=O.view(),fx=-Math.sin(v.yaw),fz=-Math.cos(v.yaw),cone=v.fly?.75:v.foot?.55:.7;let best=null,bs=1e9;
  for(const f of foes()){const dx=f.p.x-S.x,dz=f.p.z-S.z,d=Math.hypot(dx,dz);if(d>range||d<.1)continue;const a=Math.acos(Math.max(-1,Math.min(1,(dx*fx+dz*fz)/d)));if(a>cone)continue;const s=a*40+d*.2;if(s<bs){bs=s;best=f}}
  return best}
 function spawn(kind,x,y,z,dx,dy,dz,by,extra=0){const G=SHOT[kind]||GUNS[kind];if(!G||kind===BONK)return;const n=G.n2||1;
  for(let i=0;i<n;i++){const m=new THREE.Mesh(ball,M(n>1?[0xff4f8b,0xffd23f,0x35c4ff,0x7ee04a][i%4]:G.c));m.scale.setScalar(G.r);if(kind===4)m.scale.set(G.r,G.r,3.2);m.position.set(x,y,z);
   let vx=dx,vy=dy,vz=dz;if(n>1){const a=(i/n)*6.283,k=G.spread*(i?1:0);vx+=Math.cos(a)*k*(1-Math.abs(dx));vy+=Math.sin(a)*k*.7;vz+=Math.cos(a)*k*(1-Math.abs(dz))}
   if(kind===4)m.lookAt(x+vx,y+vy,z+vz);O.scene.add(m);shots.push({m,kind,G,vx:vx*(G.v+extra),vy:vy*(G.v+extra),vz:vz*(G.v+extra),left:G.range+extra,by})}}
 function send(kind,x,y,z,dx,dy,dz,extra=0){const r=v=>+v.toFixed(2);me.out.push({t:performance.now(),a:[++me.seq,kind,r(x),r(y),r(z),r(dx),r(dy),r(dz),r(extra)]});if(me.out.length>12)me.out.shift()}
 function solve(kind){const G=SHOT[kind]||GUNS[kind],v=O.view(),x=S.x-Math.sin(v.yaw)*1.2,y=S.y+lift(v.mode),z=S.z-Math.cos(v.yaw)*1.2,extra=v.foot?0:Math.min(70,Math.abs(S.speed||0));
  let dx=-Math.sin(v.yaw),dy=kind===BALLOON?.38:.04,dz=-Math.cos(v.yaw);const f=aim(G.range*1.1);
  if(f){const t=Math.hypot(f.p.x-x,f.p.z-z)/(G.v+extra),px=f.p.x-Math.sin(f.p.a)*f.q.v*t,pz=f.p.z-Math.cos(f.p.a)*f.q.v*t,py=f.p.y+1+(G.g*t*t)/2;dx=px-x;dy=py-y;dz=pz-z}
  const l=Math.hypot(dx,dy,dz)||1;return{G,x,y,z,dx:dx/l,dy:dy/l,dz:dz/l,extra,f}}
 function launch(kind){const{x,y,z,dx,dy,dz,extra}=solve(kind);send(kind,x,y,z,dx,dy,dz,extra);spawn(kind,x,y,z,dx,dy,dz,null,extra);O.sfx(kind)}
 /* aim aids: beads along the path a shot would take (red once it has someone), and a cross where yours lands */
 const DOTS=14,dotG=new THREE.SphereGeometry(1,8,6),lineM=c=>new THREE.MeshBasicMaterial({color:c,fog:false,transparent:true,opacity:.85,depthWrite:false}),free=lineM(0xffffff),locked=lineM(0xff3b30);
 const dots=Array.from({length:DOTS},()=>{const m=new THREE.Mesh(dotG,free);m.visible=false;O.scene.add(m);return m});
 const cross=new THREE.Group(),crossM=new THREE.MeshBasicMaterial({color:0xffffff,fog:false,depthTest:false,transparent:true});for(const r of[.785,-.785]){const m=new THREE.Mesh(new THREE.BoxGeometry(2,.28,.02),crossM);m.rotation.z=r;m.renderOrder=31;cross.add(m)}cross.visible=false;O.scene.add(cross);let crossT=0;
 function marker(x,y,z){cross.position.set(x,y,z);crossT=.28;O.sfx('hit')}
 function guide(dt){const on=canAct(),cam=O.camera,far=p=>p.distanceTo(cam.position)/(cam.parent?cam.parent.scale.x||1:1);
  if((crossT-=dt)>0){cross.visible=true;cross.quaternion.copy(cam.quaternion);cross.scale.setScalar(Math.max(.5,far(cross.position)/40)*(1+crossT))}else cross.visible=false;
  if(!on){for(const d of dots)d.visible=false;return}
  const a=solve(me.gun),v=a.G.v+a.extra,T=Math.min(a.G.range,a.f?Math.hypot(a.f.p.x-a.x,a.f.p.z-a.z):45)/v;let hid=false;
  dots.forEach((d,i)=>{const t=T*(i+1.5)/(DOTS+1.5),x=a.x+a.dx*v*t,y=a.y+a.dy*v*t-a.G.g*t*t/2,z=a.z+a.dz*v*t;hid=hid||y<O.floor(x,z,y+.6);d.visible=!hid;d.material=a.f?locked:free;d.position.set(x,y,z);d.scale.setScalar(Math.max(.07,Math.min(.5,far(d.position)/260)))})}
 function swap(){if(!canAct())return;let i=me.gun;do i=(i+1)%GUNS.length;while(!me.have[i]||me.ammo[i]<=0);if(i===me.gun){O.toast('Find more blasters in the glowing rings',1.6);return}me.gun=i;me.cool=.25;O.toast(GUNS[i].n,1);O.sfx('swap')}
 function shoot(){const G=GUNS[me.gun];if(me.cool>0||!canAct())return;
  const f=aim(3.6);if(f&&O.view().foot&&Math.abs(f.p.y-S.y)<2.5){bonk();return}
  me.cool=G.rate;launch(me.gun);me.ammo[me.gun]--;if(me.ammo[me.gun]<=0){me.have[me.gun]=false;me.gun=0;O.toast('Empty. Back to snowballs',1.4)}}
 function bonk(){if(me.cool>0||!canAct())return;me.cool=.6;const v=O.view(),x=S.x,y=S.y+1,z=S.z;send(BONK,x,y,z,-Math.sin(v.yaw),0,-Math.cos(v.yaw));burst(x-Math.sin(v.yaw)*1.8,y,z-Math.cos(v.yaw)*1.8,0xffd23f,8);O.sfx(BONK)}
 function toss(){if(!canAct()||me.nades<=0||me.cool>0)return;me.nades--;me.cool=.45;launch(BALLOON)}
 function arm(on){if(on===me.armed)return;if(on&&!O.net.on)return;me.armed=on;me.trigger=false;if(on){me.shield=100;me.safe=2;me.nades=3;buildPicks();O.toast('Armed. Other armed players can tag you',2.4)}else O.toast('Blaster away. Nobody can tag you',1.8);O.sfx('swap')}
 function hurt(dmg,by){if(!me.armed||me.down>0||me.safe>0||dmg<=0)return;me.shield-=dmg;me.hurt=4;me.flash=.35;O.sfx('ouch');
  if(me.shield<=0){me.shield=0;me.d++;me.kb=by;me.down=2.2;burst(S.x,S.y+1.2,S.z,0xff4f8b,26);burst(S.x,S.y+1.6,S.z,0x35c4ff,18);O.toast(`${O.nameOf(by)} tagged you`,2);O.sfx('out')}}
 /* back in, well away from whoever got you */
 function respawn(){const foe=O.peers.get(me.kb),far=PICKS.map(([x,z])=>({x,z,d:Math.hypot(x-S.x,z-S.z),e:foe?Math.hypot(x-foe.x,z-foe.z):99})).filter(p=>p.e>45).sort((a,b)=>a.d-b.d),p=far[Math.floor(Math.random()*Math.min(3,far.length))]||far[0];
  if(p)O.respawn({x:p.x+3,z:p.z+3,yaw:Math.random()*6.283});me.shield=100;me.safe=3;me.nades=3;me.gun=0;me.have=GUNS.map((g,i)=>i===0);me.ammo=GUNS.map(g=>g.ammo)}
 /* what other people have fired and whom they say tagged them */
 function hear(){for(const[id,q]of O.net.peers){if(q.gone)continue;let w=seen.get(id);const list=Array.isArray(q.s)?q.s.slice(-12):[];
   if(!w){w={seq:list.reduce((a,s)=>Math.max(a,+s?.[0]||0),0),d:num(q.d)?q.d:0};seen.set(id,w);continue}
   if(num(q.d,1e6)&&q.d>w.d){if(q.kb===O.net.id){me.k++;O.toast(`You tagged ${O.nameOf(id)}`,1.8);O.sfx('score')}w.d=q.d}
   for(const s of list){if(!Array.isArray(s)||s.length<9||!s.every(v=>num(v,1e7))||s[0]<=w.seq)continue;w.seq=s[0];const[,kind,x,y,z,dx,dy,dz,ex]=s;if(!(q.w>0)||Math.hypot(dx,dy,dz)>1.5)continue;
    if(kind===BONK){const hx=x+dx*1.8,hz=z+dz*1.8;if(Math.hypot(S.x-hx,S.z-hz)<2.6&&Math.abs(S.y+1-y)<2.6)hurt(SHOT[BONK].dmg,id);burst(hx,y,hz,0xffd23f,8)}else spawn(kind,x,y,z,dx,dy,dz,id,Math.max(0,Math.min(70,ex)))}}
  for(const id of seen.keys())if(!O.net.peers.has(id))seen.delete(id)}
 function fly(dt){const v=O.view();for(let i=shots.length-1;i>=0;i--){const b=shots[i],p=b.m.position,G=b.G,speed=Math.hypot(b.vx,b.vy,b.vz),n=Math.max(1,Math.ceil(speed*dt/.8));let done=false;
   for(let k=0;k<n&&!done;k++){const h=dt/n;b.vy-=G.g*h;p.x+=b.vx*h;p.y+=b.vy*h;p.z+=b.vz*h;b.left-=speed*h;
    if(b.by){const cy=S.y+(v.mode==='foot'?1:1.8);if(me.armed&&!v.busy&&Math.hypot(p.x-S.x,p.y-cy,p.z-S.z)<size(v.mode)+G.r){done=true;if(!G.splash)hurt(G.dmg,b.by)}}
    else for(const f of foes()){const m=f.q.m;if(Math.hypot(p.x-f.p.x,p.y-f.p.y-(m==='foot'?1:1.8),p.z-f.p.z)<size(m)+G.r){done=true;marker(p.x,p.y,p.z);break}}
    if(!done&&(b.left<=0||p.y<O.floor(p.x,p.z,p.y+.6)+.05||p.y<-.4))done=true}
   if(done){if(G.splash){const d=Math.hypot(p.x-S.x,p.y-S.y-1,p.z-S.z);if(b.by&&d<G.splash)hurt(G.dmg*(1-d/G.splash*.7),b.by);burst(p.x,p.y+.4,p.z,G.c,22)}else burst(p.x,p.y,p.z,G.c||0xffffff,b.kind===1?2:5);O.scene.remove(b.m);shots.splice(i,1)}
   else if(shots.length>90){O.scene.remove(b.m);shots.splice(i,1)}}}
 function step(dt){if(!O.net.on){if(me.armed)arm(false);for(const b of shots)O.scene.remove(b.m);shots.length=0;seen.clear()}else hear();
  const v=O.view(),t=performance.now()/1000;me.out=me.out.filter(s=>performance.now()-s.t<1300);me.cool=Math.max(0,me.cool-dt);me.safe=Math.max(0,me.safe-dt);me.flash=Math.max(0,me.flash-dt);
  if(me.down>0){me.down-=dt;me.trigger=false;S.speed=0;if(me.down<=0)respawn()}
  if(me.hurt>0)me.hurt-=dt;else me.shield=Math.min(100,me.shield+dt*45);
  if(me.nades<3&&(me.nadeT+=dt)>6){me.nades++;me.nadeT=0}
  if(me.trigger)shoot();fly(dt);flutter(dt);guide(dt);
  if(picks)for(const p of picks){p.back=Math.max(0,p.back-dt);p.g.visible=me.armed&&p.back<=0&&Math.hypot(p.x-S.x,p.z-S.z)<320;if(!p.g.visible)continue;p.m.rotation.y=t*1.7;p.m.position.y=1.9+Math.sin(t*2.4+p.x)*.2;
    if(canAct()&&Math.hypot(S.x-p.x,S.z-p.z)<3.4&&Math.abs(S.y-p.y)<9){p.back=25;me.have[p.i]=true;me.ammo[p.i]=GUNS[p.i].ammo;me.gun=p.i;me.nades=3;O.toast('Picked up: '+GUNS[p.i].n,1.6);O.sfx('pick')}}
  hold('me',me.armed&&me.down<=0&&!v.busy&&!O.hideGun(),me.gun,S.x,S.y+lift(v.mode),S.z,v.yaw,!v.foot);
  const here=new Set(['me']);for(const[id,p]of O.peers){const q=O.net.peers.get(id);here.add(id);const i=q?q.w-1:-1,m=q?q.m:'foot';hold(id,!!GUNS[i]&&p.g.visible,i,p.x,p.y+lift(m),p.z,p.a,m!=='foot')}
  for(const[k,h]of held)if(!here.has(k)){O.scene.remove(h.m);held.delete(k)}
  const f=canAct()?aim(GUNS[me.gun].range*1.1):null;mark.visible=!!f;if(f){const d=Math.hypot(f.p.x-S.x,f.p.z-S.z),cam=O.camera;mark.position.set(f.p.x,f.p.y+1.2,f.p.z);mark.quaternion.copy(cam.quaternion);mark.rotateZ(t*2);mark.scale.setScalar(Math.max(1.4,d/28))}}
 const scores=()=>{const rows=[{n:'You',k:me.k,d:me.d}];for(const[id,q]of O.net.peers)if(!q.gone&&(q.w>0||q.k>0||q.d>0)&&num(q.kl,1e5)&&num(q.d,1e6))rows.push({n:O.nameOf(id),k:q.kl,d:q.d});return rows.sort((a,b)=>b.k-a.k||a.d-b.d).slice(0,6)};
 const nearest=()=>{let best=null,d=1e9;for(const f of foes()){const l=Math.hypot(f.p.x-S.x,f.p.z-S.z);if(l<d){d=l;best=f}}return best&&{x:best.p.x,y:best.p.y+1.2,z:best.p.z,d,name:O.nameOf(best.id)}};
 return{nearest,me,GUNS,step,swap,toss,bonk,arm,toggle:()=>arm(!me.armed),
  fire(down){me.trigger=!!down&&me.armed;if(me.trigger)shoot()},
  get armed(){return me.armed},get down(){return me.down>0},
  state:()=>({w:me.armed?me.gun+1:0,kl:me.k,d:me.d,kb:me.kb,s:me.out.map(s=>s.a)}),
  line:()=>`${GUNS[me.gun].n} ${me.ammo[me.gun]===Infinity?'∞':me.ammo[me.gun]} · balloons ${me.nades} · shield ${Math.round(me.shield)} · K ${me.k} / D ${me.d}`,
  scores}}

/* the buttons and the score card on a flat screen */
export function CombatUI(C,o){ /* o: net, key(), free() */
 const css=document.createElement('style');css.textContent=`#fight{position:fixed;right:max(12px,env(safe-area-inset-right));bottom:calc(214px + env(safe-area-inset-bottom));display:flex;flex-direction:column;align-items:flex-end;gap:8px;z-index:6}
#fight button{font-family:inherit;font-weight:800;border:3px solid var(--ink);color:var(--paper);touch-action:none;-webkit-user-select:none;user-select:none}
#armB{border-radius:999px;background:#7a3fa0;padding:8px 16px;font-size:15px;min-height:42px}#armB.on{background:#4a2f2a;padding:5px 12px;font-size:13px;min-height:34px}
#fightRow{display:flex;gap:8px;align-items:flex-end}#swapW,#nadeB{width:62px;height:62px;border-radius:50%;font-size:12px;line-height:1.1;background:#3f7f9c}#nadeB{background:#e5574a}#fireB{width:84px;height:84px;border-radius:50%;font-size:18px;background:#d8432b}#fireB:active,#swapW:active,#nadeB:active{filter:brightness(1.15);transform:translateY(2px)}
#fhud{position:fixed;left:max(10px,env(safe-area-inset-left));top:calc(232px + env(safe-area-inset-top));width:156px;background:rgba(251,240,217,.9);border:2px solid var(--ink);border-radius:12px;padding:6px 9px;font-weight:800;font-size:12px;color:var(--ink);pointer-events:none;z-index:5}
#fhud b{display:block;font-size:13px}#fhud .sh{height:8px;background:#e6d3ad;border-radius:5px;margin:3px 0;overflow:hidden}#fhud .sh u{display:block;height:100%;background:#35c4ff}#fhud table{width:100%;border-collapse:collapse;margin-top:3px}#fhud td{padding:0}#fhud td+td{text-align:right;width:26px}
#fptr{position:fixed;left:0;top:0;width:0;height:0;pointer-events:none;z-index:5;font-weight:800;color:#fff;text-shadow:0 0 3px #000,0 1px 3px #000}#fptr i{position:absolute;left:-14px;top:-16px;width:28px;text-align:center;font-style:normal;font-size:26px;color:#ff5a4a}#fptr span{position:absolute;left:-60px;width:120px;text-align:center;top:12px;font-size:12px;white-space:nowrap}
#fhit{position:fixed;inset:0;pointer-events:none;z-index:4;box-shadow:inset 0 0 90px 30px rgba(216,67,43,.75);opacity:0}
@media (max-height:480px){#fight{bottom:calc(104px + env(safe-area-inset-bottom))}#fireB{width:70px;height:70px}#swapW,#nadeB{width:52px;height:52px}#fight{flex-direction:column}#fhud{top:64px;left:132px;width:150px;font-size:11px}}
@media (orientation:portrait){body.armed #toast,body.armed #derby:not(.leave){bottom:calc(372px + env(safe-area-inset-bottom))!important}}
body:has(#gs-over:not([hidden])) :is(#fight,#fhud,#fhit,#fptr),body:has(#map:not([hidden])) :is(#fight,#fhud,#fhit,#fptr){display:none!important}`;
 document.head.appendChild(css);
 const el=(tag,id,html,into=document.body)=>{const e=document.createElement(tag);e.id=id;if(html)e.innerHTML=html;if(tag==='button')e.type='button';into.appendChild(e);return e};
 const box=el('div','fight'),ptr=el('div','fptr','<i>\u25B2</i><span></span>'),P3=new THREE.Vector3(),arm=el('button','armB','Arm',box),row=el('div','fightRow','',box),nade=el('button','nadeB','',row),sw=el('button','swapW','Switch<br>weapon',row),fire=el('button','fireB','Fire',row),hud=el('div','fhud'),hit=el('div','fhit');
 const press=(b,fn)=>b.addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();o.wake();fn(e)});
 press(arm,()=>C.toggle());press(sw,()=>C.swap());press(nade,()=>C.toss());
 /* hold to keep firing; drag from the button to turn while you do */
 let drag=null;press(fire,e=>{try{fire.setPointerCapture(e.pointerId)}catch(_){}drag={id:e.pointerId,x:e.clientX};C.fire(true)});
 fire.addEventListener('pointermove',e=>{if(drag&&e.pointerId===drag.id){o.turn((e.clientX-drag.x)*.008);drag.x=e.clientX}});
 for(const n of['pointerup','pointercancel','lostpointercapture'])fire.addEventListener(n,()=>{drag=null;C.fire(false)});
 let last='',lastN='';const set=(e,h)=>{if(e.hidden===h)return;e.hidden=h};
 box.hidden=hud.hidden=ptr.hidden=true;
 function point(a){const f=a&&C.nearest();if(!f)return set(ptr,true);const cam=o.camera;P3.set(f.x,f.y,f.z).applyMatrix4(cam.matrixWorldInverse);const behind=P3.z>0;P3.applyMatrix4(cam.projectionMatrix);let x=behind?-P3.x:P3.x,y=behind?-P3.y:P3.y;
  if(!behind&&Math.abs(x)<.92&&Math.abs(y)<.92)return set(ptr,true);const k=1/Math.max(Math.abs(x),Math.abs(y),1e-4);x*=k;y*=k;if(behind&&Math.abs(y)<.3)y=-.6;
  const W=innerWidth,H=innerHeight,px=Math.max(34,Math.min(W-34,(x+1)/2*W)),py=Math.max(110,Math.min(H-150,(1-y)/2*H));set(ptr,false);ptr.style.transform=`translate(${px}px,${py}px)`;ptr.firstChild.style.transform=`rotate(${Math.atan2(x*W,y*H)}rad)`;ptr.lastChild.textContent=`${f.name} ${Math.round(f.d)} m`}
 return{step(){const on=o.net.on&&!o.busy(),a=on&&C.armed;document.body.classList.toggle('armed',a);set(box,!on);set(row,!a);point(a);hit.style.opacity=a?Math.min(1,C.me.flash*3+(C.me.shield<35?.45:0)):0;
  const label=C.armed?'Put it away':'Arm yourself';if(arm.textContent!==label){arm.textContent=label;arm.className=C.armed?'on':''}
  const n='Water<br>balloon '+C.me.nades;if(n!==lastN){lastN=n;nade.innerHTML=n}
  const rows=o.net.on?C.scores():[],show=on&&(a||rows.length>1);set(hud,!show);if(!show)return;const g=C.GUNS[C.me.gun],am=C.me.ammo[C.me.gun];
  const h=(a?`<b>${g.n}</b>Ammo ${am===Infinity?'∞':am}<div class="sh"><u style="width:${Math.round(C.me.shield)}%"></u></div>`:'')+`<table><tr><td>Tag score</td><td>K</td><td>D</td></tr>${rows.map(r=>`<tr><td>${r.n}</td><td>${+r.k|0}</td><td>${+r.d|0}</td></tr>`).join('')}</table>`;
  if(h!==last){last=h;hud.innerHTML=h}}}}
