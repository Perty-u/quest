/* The other players: each is a rider and whatever they are on, drawn from the few numbers they send, under a coloured marker */
import{THREE,Rig}from'./engine.js';import{Rider,SKINS,R0}from'./models.js';import*as W from'./world.js';
const SIZE={ebike:1.12,mtb:1.12,moto:1.12,solar:1.05,truck:1.12,rc:1.08,tech:1.14,jetski:1.12,yacht:1.25,pontoon:1.2,heli:1.15,efoil:1.12,kiteboard:1.12,foil:1.12,swan:1.1,sled:1.12,ski:1.12,board:1.12,kayak:1.1,plane_cub:1,plane_bip:1,plane_kit:1,plane_war:1,plane_jet:1};
const RIDE={tech:'tech',ebike:'ebike',mtb:'mtb',moto:'moto',jetski:'jetski',yacht:'yacht',pontoon:'pontoon',heli:'heli',efoil:'efoil',solar:'solar',truck:'truck',rc:'rc',kite:'kiteboard',wing:'foil',swan:'swan',sled:'sled',ski:'ski',board:'board',kayak:'kayak',plane_cub:'plane_cub',plane_bip:'plane_bip',plane_kit:'plane_kit',plane_war:'plane_war',plane_jet:'plane_jet'};
const MODES=new Set(['foot','train',...Object.keys(RIDE)]);
const NAMES=['Pink','Blue','Yellow','Green','Purple','Orange','Teal','Red'];
export const nameOf=id=>NAMES[COLORS.indexOf(colorOf(id))];
export const COLORS=['#ff4f8b','#35c4ff','#ffd23f','#7ee04a','#b77bff','#ff8a2a','#2fe0c0','#ff5a4a'];
const colorOf=id=>COLORS[[...id].reduce((a,c)=>a*31+c.charCodeAt(0)>>>0,7)%COLORS.length];
/* where the body sits and where hands and feet go, for each way of getting about. null: tucked out of sight */
const POSE={
 ebike:{hip:[0,1.165,.33],lean:.36,hl:[-.35,1.38,-.33],hr:[.35,1.38,-.33],fl:[-.17,.45,-.1],fr:[.17,.3,.22]},
 moto:{hip:[0,1.30,.32],lean:.36,hl:[-.44,1.39,-.36],hr:[.44,1.39,-.36],fl:[-.22,.50,.08],fr:[.22,.50,.08]},
 kayak:{hip:[0,.36,.34],lean:.12,hl:[-.36,.9,-.38],hr:[.36,.9,-.38],fl:[-.12,.24,-.62],fr:[.12,.24,-.62]},
 sled:{hip:[0,1.02,.42],lean:.38,hl:[-.36,1.21,-.18],hr:[.36,1.21,-.18],fl:[-.34,.47,.2],fr:[.34,.47,.2]},
 ski:{hip:[0,.88,.1],lean:.42,hl:[-.44,.98,-.46],hr:[.44,.98,-.46],fl:[-.16,.1,0],fr:[.16,.1,0]},
 board:{hip:[0,.84,.04],lean:.2,hl:[-.68,.98,-.16],hr:[.62,1.02,-.1],fl:[-.3,.1,0],fr:[.3,.1,0]},
 jetski:{hip:[0,1.06,.34],lean:.3,hl:[-.34,1.24,-.28],hr:[.34,1.24,-.28],fl:[-.42,.44,.2],fr:[.42,.44,.2]},
 yacht:{at:[0,6.6,-.55],hip:[0,.97,.1],lean:.06,hl:[-.2,1.15,-.42],hr:[.34,1.15,-.3],fl:[-.16,0,.05],fr:[.16,0,.05]},
 pontoon:{at:[.74,.88,.28],hip:[0,.95,.08],lean:.1,hl:[-.17,1.12,-.5],hr:[.17,1.12,-.5],fl:[-.16,0,.08],fr:[.16,0,.08]},
 heli:{at:[0,1.05,-.42],hip:[0,.6,0],lean:.02,hl:[-.3,.62,-.12],hr:[.02,.84,-.46],fl:[-.13,.05,-.66],fr:[.13,.05,-.66]},
 tech:{at:[.69,.14,.55],turn:1.35,hip:[0,.68,.06],lean:-.3,hl:[-.22,.92,-.42],hr:[.24,.8,-.36],fl:[-.13,.47,-.5],fr:[.13,.47,-.5]},
 truck:{at:[-.47,.98,.2],hip:[0,.6,0],lean:-.04,hl:[-.17,1.1,-.46],hr:[.17,1.1,-.46],fl:[-.13,.12,-.6],fr:[.13,.12,-.6]},
 efoil:{turn:-1.5708,hip:[0,.88,.05],lean:.14,hl:[-.62,1.1,-.1],hr:[.58,1.02,-.18],fl:[-.3,.13,0],fr:[.27,.13,0]},
 kite:{turn:-1.5708,hip:[0,.8,.14],lean:-.28,hl:[-.22,1.32,-.36],hr:[.22,1.32,-.36],fl:[-.31,.12,0],fr:[.31,.12,0]},
 wing:{turn:-1.5708,hip:[0,.86,.05],lean:.12,hl:[-.13,1.66,-.4],hr:[.3,1.6,-.34],fl:[-.3,.13,0],fr:[.27,.13,0]},
 foot:{hip:[0,1.02,0],lean:.02,hl:[-.27,.9,-.03],hr:[.27,.9,-.03],fl:[-.12,0,0],fr:[.12,0,0]},
 solar:null,rc:null,swan:null,train:null};
POSE.mtb=POSE.ebike;
const fin=(v,a)=>Number.isFinite(v)&&Math.abs(v)<=a;
/* what arrives is from a stranger: keep only sane numbers and names we know */
export const clean=q=>MODES.has(q.m)&&Object.hasOwn(SKINS,q.k)&&fin(q.x,2000)&&fin(q.y,800)&&fin(q.z,2000)&&fin(q.a,1e4)&&fin(q.v,200);
export function Peers(scene){
 const all=new Map(),cone=new THREE.ConeGeometry(.7,1.5,4);cone.rotateX(Math.PI);
 function make(id){const color=colorOf(id),g=new THREE.Group(),pin=new THREE.Mesh(cone,new THREE.MeshBasicMaterial({color,fog:false}));scene.add(g,pin);
  return{id,color,g,pin,riders:{},rides:{},me:null,ride:null,ph:0,roll:0,x:0,y:0,z:0,a:0,fresh:true}}
 function drop(p){scene.remove(p.g,p.pin);p.pin.material.dispose();const free=o=>o.traverse(m=>{if(m.geometry)m.geometry.dispose()});free(p.g)}
 function dress(p,q){const rider=p.riders[q.k]=p.riders[q.k]||new Rider(q.k,false);if(p.me!==rider){if(p.me)p.g.remove(p.me.g);p.me=rider;p.g.add(rider.g);p.fresh=true}
  const k=RIDE[q.m];let r=null;if(k){r=p.rides[k];if(!r){const d=R0[k]();r=p.rides[k]=new Rig(d.g,d.bones,{hull:0});r.anim=d.anim;r.set(0,0,0,0);r.group.scale.setScalar(SIZE[k]);p.g.add(r.group)}}
  if(p.ride!==r){if(p.ride)p.ride.group.visible=false;p.ride=r;if(r)r.group.visible=true}}
 return{all,
  step(dt,t,peers,eye){
   for(const[id,p]of all)if(!peers.has(id)){drop(p);all.delete(id)}
   for(const[id,q]of peers){if(q.gone||!clean(q)){const p=all.get(id);if(p){drop(p);all.delete(id)}continue}
    let p=all.get(id);if(!p){p=make(id);all.set(id,p)}dress(p,q);
    /* run on from the last word of them, and ease toward it */
    const age=Math.min(.4,(performance.now()-q.at)/1000),tx=q.x-Math.sin(q.a)*q.v*age,tz=q.z-Math.cos(q.a)*q.v*age;
    if(p.fresh||Math.hypot(tx-p.x,tz-p.z)>30){p.x=tx;p.y=q.y;p.z=tz;p.a=q.a}else{const k=1-Math.exp(-dt*9);p.x+=(tx-p.x)*k;p.y+=(q.y-p.y)*k;p.z+=(tz-p.z)*k;p.a+=Math.atan2(Math.sin(q.a-p.a),Math.cos(q.a-p.a))*k}
    p.g.position.set(p.x,p.y,p.z);p.g.rotation.y=p.a;
    const far=Math.hypot(p.x-eye.x,p.z-eye.z),near=far<320;p.g.visible=near;
    p.pin.position.set(p.x,p.y+(q.m==='yacht'?11:q.m==='train'||q.m==='heli'?6.5:4)+Math.sin(t*3)*.15,p.z);p.pin.scale.setScalar(Math.min(7,Math.max(1,far/38)));p.pin.rotation.y=t*1.5;
    if(!near)continue;
    p.ph+=q.v*dt;p.roll+=q.v*dt/.34;
    if(p.ride)p.ride.anim(p.ride,{roll:p.roll,steer:0,crank:p.ph*1.7,lean:0,pitch:0,rear:0,mon:0,bob:0,whip:0,t,guests:0,beat:t*2,boom:1,spin:q.m==='heli'?24:0});
    const me=p.me,s=POSE[q.m];me.g.visible=!!s;if(!s)continue;
    me.g.position.set(...(s.at||[0,0,0]));me.g.rotation.y=s.turn||0;const w=me.p;w.hip.set(...s.hip);w.lean=s.lean;w.hl.set(...s.hl);w.hr.set(...s.hr);w.fl.set(...s.fl);w.fr.set(...s.fr);
    if(q.m==='foot'&&q.v>.4){const c=p.ph*2.6,a=Math.min(.5,q.v*.09);w.fl.set(-.12,Math.max(0,Math.sin(c))*.2,Math.cos(c)*a);w.fr.set(.12,Math.max(0,-Math.sin(c))*.2,-Math.cos(c)*a);w.hl.z=-Math.cos(c)*a*.7;w.hr.z=Math.cos(c)*a*.7}
    if(p.fresh){me.snap();p.fresh=false}else me.ease(dt,14)}},
  clear(){for(const p of all.values())drop(p);all.clear()}}}
