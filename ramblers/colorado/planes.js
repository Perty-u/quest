/* The airport: three airliners at the gate. Banked turns, barrel rolls, loops, a boost, and a runway to come home to. Take off is to the west, at the mountains. */
import{THREE,Rig}from'./engine.js';
import{R0}from'./models.js';
import*as L from'./layout.js';
const{clamp,lerp,AIR}=L,rnd=Math.random,hyp=Math.hypot,TAU=6.28319,wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
/* cruise and boost in metres a second; turn: how hard the bank pulls you round; quick: how fast it rolls in */
const KIND={liner:{v:44,b:76,turn:.80,quick:2.6,acc:.62,gear:0,smoke:0,d:27},jumbo:{v:40,b:68,turn:.62,quick:2,acc:.5,gear:0,smoke:0,d:36},puddle:{v:32,b:52,turn:1.15,quick:3.8,acc:.95,gear:0,smoke:0,d:15}};
const CEIL=290;
export function Planes(O){ /* O: scene, sfx(name), pop(text,sub), puff(x,y,z,o), floor(x,z,y), water(x,z), solid(x,y,z), hold(s), stamp(id) */
const make=k=>{const d=R0[k](),r=new Rig(d.g,d.bones,{hull:.02});r.anim=d.anim;r.set(0,0,0,0);r.group.rotation.order='YXZ';r.group.visible=false;O.scene.add(r.group);return r};
let parked=null,fly=null,G=null,T=0;
const rest=()=>{if(parked)return;parked=L.PLANES.map(p=>{const r=make(p.k);r.group.position.set(p.x,AIR.y,p.z-6);r.group.rotation.set(0,Math.PI,0);r.anim(r,{t:0});return{p,r}})};
function craft(k){fly=fly||{};if(!fly[k])fly[k]=make(k);for(const n in fly)fly[n].group.visible=n===k;return fly[k]}
function start(k){rest();G={k,x:AIR.rx1-14,y:AIR.y,z:AIR.rz,yaw:1.5708,pitch:0,bank:0,roll:0,rdir:0,loop:0,v:0,st:'run',t:0,cam:1.5708,cy:AIR.y+5,away:0,air:0,smoke:0};craft(k);draw()}
function stop(){if(!G)return null;const s={air:G.st==='fly'&&G.y-ground()>5,x:G.x,y:G.y,z:G.z,yaw:G.yaw,speed:G.v,k:G.k};G=null;if(fly)for(const n in fly)fly[n].group.visible=false;return s}
const ground=()=>O.floor(G.x,G.z,G.y);
function swap(k){if(!G)return;G.k=k;craft(k);draw()}
function draw(){const r=fly[G.k],c=KIND[G.k],roll=G.roll+G.bank;r.group.position.set(G.x,G.y+c.gear,G.z);r.group.rotation.set(G.pitch+G.loop,G.yaw,roll,'YXZ');r.anim(r,{t:T,boost:G.boost})}
/* the one button: a barrel roll the way you are leaning; with the stick hard up, a loop */
function press(){if(!G||G.st!=='fly'||G.rt>0||G.lt>0)return;
 if(G.iy<-.8&&Math.abs(G.ix)<.35&&G.y-ground()>10&&G.y<CEIL-45){G.lt=2.6;G.loop=0;O.sfx('whoosh');O.pop('Loop','')}
 else{G.rt=KIND[G.k].quick>5?.75:1.05;G.rdir=G.ix<-.2?1:-1;O.sfx('whoosh');O.pop('Barrel roll','');O.stamp('roll')}}
function step(dt,ix,iy,boost){if(!G)return null;const c=KIND[G.k];G.t+=dt;G.ix=ix;G.iy=iy;G.boost=boost;const mag=Math.min(1,hyp(ix,iy));
 if(G.st==='run'){/* takeoff: it pulls away by itself */
  G.v=Math.min(c.v,G.v+dt*(boost?19:11)*c.acc);G.yaw=1.5708;G.bank=0;if(G.v>c.v*.72){G.pitch=lerp(G.pitch,.22,1-Math.exp(-dt*2.5));G.y+=Math.sin(G.pitch)*G.v*dt;if(G.y>AIR.y+4){G.st='fly';G.air=0;O.pop('Airborne','')}}}
 else if(G.st==='ground'){/* rolling on your wheels */
  const want=boost?c.v:iy<-.5?c.v*.8:iy>.5?0:9*mag;G.v=lerp(G.v,want,1-Math.exp(-dt*(want<G.v?.8:.9)));G.yaw-=ix*1.3*dt*Math.min(1,G.v/6);G.bank=0;G.pitch=lerp(G.pitch,0,1-Math.exp(-dt*5));G.y=ground();
  if(G.v>c.v*.72&&(boost||iy<-.5)){G.st='fly';G.air=0;G.pitch=.24;G.y+=.6;O.pop('Airborne','')}}
 else{G.air+=dt;const nim=1-Math.exp(-dt*c.quick);
  G.bank=lerp(G.bank,-ix*1.15,nim);G.yaw+=Math.sin(G.bank)*c.turn*dt;                                  /* a banked turn */
  let want=-iy*.72;const alt=G.y-ground();if(G.y>CEIL-12)want=Math.min(want,(CEIL-G.y)*.04);
  G.pitch=lerp(G.pitch,want,1-Math.exp(-dt*2.6));
  if(G.rt>0){G.rt-=dt;const n=c.quick>5?.75:1.05,k=clamp(1-G.rt/n,0,1);G.roll=G.rdir*TAU*k*k*(3-2*k);if(G.rt<=0)G.roll=0}
  if(G.lt>0){G.lt-=dt;const k=clamp(1-G.lt/2.6,0,1);G.loop=TAU*k;G.pitch=lerp(G.pitch,0,nim);if(G.lt<=0){G.loop=0;O.pop('Round she goes','')}}
  G.v=lerp(G.v,boost?c.b:c.v,1-Math.exp(-dt*c.acc*(boost?1.1:.6)));
  const p=G.pitch+G.loop,cp=Math.cos(p);G.x-=Math.sin(G.yaw)*cp*G.v*dt;G.z-=Math.cos(G.yaw)*cp*G.v*dt;G.y+=Math.sin(p)*G.v*dt;
  /* what is in the way */
  const fx=-Math.sin(G.yaw),fz=-Math.cos(G.yaw),g=ground(),wet=O.water(G.x,G.z),low=Math.max(g,wet??-99);
  if(O.solid(G.x+fx*6,G.y+.5,G.z+fz*6)){G.y+=G.v*.9*dt;G.pitch=Math.max(G.pitch,.5)}
  if(G.y<=low+.3){const soft=wet===null&&G.pitch>-.45&&G.lt<=0&&Math.abs(O.floor(G.x+fx*5,G.z+fz*5,G.y+3)-g)<2;
   if(soft&&G.air>2.5){G.st='ground';G.y=g;G.roll=0;G.rt=0;G.bank=0;G.v=Math.min(G.v,c.v*.8);O.sfx('land');O.pop('Touchdown!',L.onRunway(G.x,G.z)?'Right on the numbers':'Boost to go again');if(L.onRunway(G.x,G.z)&&G.away>200)O.stamp('land')}
   else{G.y=low+1.2;G.pitch=.42;G.lt=0;G.loop=0;if(G.t-(G.upT||0)>1.5){G.upT=G.t;O.pop('Pull up!','')}}}
  G.away=Math.max(G.away,hyp(G.x-AIR.tx,G.z-AIR.rz));}
 {const s={x:G.x,z:G.z,yaw:G.yaw};O.hold(s);if(s.x!==G.x||s.z!==G.z){/* the edge of the map: it brings itself round */G.yaw+=wrap(Math.atan2(G.x,G.z)-G.yaw)*Math.min(1,dt*2.2);G.x=s.x;G.z=s.z}}
 /* a trail behind the show planes while the boost is in */
 if(c.smoke&&boost&&G.st==='fly'&&(G.smoke-=dt)<0){G.smoke=.045;const fx=-Math.sin(G.yaw),fz=-Math.cos(G.yaw);O.puff(G.x-fx*5,G.y+1.4,G.z-fz*5,{s:.55,v:.3,g:0,c:c.smoke,l:1.4,grow:1.1})}
 draw();return{x:G.x,y:G.y,z:G.z,yaw:G.yaw,speed:G.v}}
/* every frame: the flight line, and now and then three jets come over in formation */
function update(dt,px,pz){T+=dt;const d=hyp(px-AIR.tx,pz-AIR.rz),near=d<360;if(near)rest();
 if(parked)for(const{p,r}of parked)r.group.visible=near&&!(G&&G.k===p.k);
}
return{start,stop,step,press,swap,update,KIND,get on(){return!!G},get state(){return G},get kind(){return G&&G.k},
 label(){return G&&G.st==='fly'?'Roll':'...'},
 meter(){if(!G)return['',0];const c=KIND[G.k];return[`${Math.round(G.v*2.237)} mph · ${Math.max(0,Math.round((G.y-AIR.y)*3.28))} ft`,clamp(G.v/c.b,0,1)]},
 /* behind and a little above, following your heading but not your rolls, which is easier on the stomach */
 camera(dt,pos,look){if(!G)return;const k=1-Math.exp(-dt*5);G.cam+=wrap(G.yaw-G.cam)*k;G.cy=lerp(G.cy,G.y+KIND[G.k].d*.30-Math.sin(G.pitch)*9,1-Math.exp(-dt*6));const fx=-Math.sin(G.cam),fz=-Math.cos(G.cam),d=KIND[G.k].d+G.v*.06;
  pos.set(G.x-fx*d,G.cy,G.z-fz*d);look.set(G.x+fx*10,G.y+3+Math.sin(G.pitch)*8,G.z+fz*10)}}}
