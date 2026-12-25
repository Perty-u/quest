/* Touchdown run at Lambeau: six plays, your blockers, their tacklers, one juke button and the leap into the seats. */
import{THREE,Geo,ink}from'./engine.js';
import{Rider}from'./models.js';
import*as L from'./layout.js';
const{clamp,lerp,sm,GB}=L,rnd=Math.random,hyp=Math.hypot;
const GOAL=-27,YD=.54,START=13.5,PLAYS=6;                     /* field places are measured from the middle of the grass; up field is -z */
export function Football(O){ /* O: scene, sfx(name), pop(text,sub), board(a,b), cheer(), over(tds,best) */
let riders=null,ball=null,G=null;
const make=(skin,role)=>{const r=new Rider(skin);r.g.visible=false;O.scene.add(r.g);return{r,role,u:0,v:0,vx:0,vz:0,yaw:0,ph:rnd()*6,stun:0,dive:0,down:0,wait:0,t:0}};
function build(){if(riders)return;riders={me:make('gbk','me'),us:['gbk2','gbk','gbk3','gbk2','gbk'].map(s=>make(s,'us')),them:['opp','opp2','opp','opp3','opp2','opp','opp3'].map(s=>make(s,'them'))};
 const g=new Geo();g.ball(.17,0x7a3f22,0,0,0,.85,.85,1.55,12);for(const s of[-.06,0,.06])g.box(.09,.012,.016,0xfbfbf4,0,.147,s);g.box(.014,.012,.17,0xfbfbf4,0,.15,0);ball=new THREE.Mesh(g.build(),ink({glow:.25}));ball.frustumCulled=false;ball.visible=false;O.scene.add(ball)}
const all=()=>[riders.me,...riders.us,...riders.them];
/* line them up where the ball lies */
function huddle(){const v=G.spot,at=(p,u,dv,face)=>Object.assign(p,{u,v:clamp(v+dv,-33,33),vx:0,vz:0,yaw:face,stun:0,dive:0,down:0,wait:.15+rnd()*.35,t:0});
 at(riders.me,0,1.6,0);[[-2.6,-.4],[0,-.5],[2.6,-.4],[-8.5,-.4],[8.5,-.4]].forEach(([u,d],i)=>at(riders.us[i],u,d,0));
 [[-2.8,-2.6],[.3,-2.6],[3,-2.6],[-6,-7],[6,-7],[-10,-11],[2,-16]].forEach(([u,d],i)=>at(riders.them[i],u+(rnd()-.5)*1.6,d,Math.PI));
 G.st='ready';G.t=0;G.juke=0;G.cool=0;G.juice=1;O.board(G.play>=PLAYS?'FINAL':`PLAY ${G.play+1} OF ${PLAYS}`,`${G.tds*7}`)}
function start(){build();G={st:'ready',t:0,play:0,tds:0,spot:START,best:0,juke:0,cool:0,jx:0,juice:1,yards:0};for(const p of all())p.r.g.visible=true;ball.visible=true;huddle();for(const p of all()){p.r.p.hip.set(0,.9,0);pose(p,0,0);p.r.snap()}}
function stop(){G=null;if(riders){for(const p of all())p.r.g.visible=false;ball.visible=false}}
/* the one button: snap, then juke (or dive for the line when it is close) */
function press(){if(!G)return;const me=riders.me;if(G.st==='ready'){snap();return}if(G.st!=='run'||G.cool>0)return;
 G.cool=1.05;G.juke=.45;if(me.v<GOAL+3.6){G.dive=.45;O.sfx('jump');O.pop('Dive!');return}
 let s=Math.abs(G.ix)>.25?Math.sign(G.ix):0;if(!s){let best=null,d=9;for(const q of riders.them){const e=hyp(q.u-me.u,q.v-me.v);if(e<d&&q.v<me.v+1){d=e;best=q}}s=best?(best.u>me.u?-1:1):(rnd()<.5?-1:1)}G.jx=s;O.sfx('whoosh')}
function snap(){G.st='run';G.t=0;G.dive=0;O.sfx('hike')}
function deadBall(why){const me=riders.me,gain=Math.round((G.spot-me.v)/YD);G.best=Math.max(G.best,gain);G.st='down';G.t=0;G.spot=clamp(me.v,GOAL+1,START+8);G.play++;O.sfx('thud');O.pop(why,gain>0?`Gain of ${gain}`:gain<0?`Loss of ${-gain}`:'No gain')}
function score(){const gain=Math.round((G.spot-GOAL)/YD);G.best=Math.max(G.best,gain);G.tds++;G.play++;G.st='leap';G.t=0;G.spot=START;G.jumped=false;O.sfx('fan');O.pop('Touchdown!',`${gain} yards. Now leap`);O.board('TOUCHDOWN',`${G.tds*7}`);O.cheer()}
/* one player, one frame: where the legs and arms go */
function pose(p,v,dt,o={}){const q=p.r.p,r=sm(.5,7,v),a=(p.ph+=dt*v*1.25),s=Math.sin(a),c=Math.cos(a);
 q.twist=0;q.roll=0;q.hy=0;q.hp=0;q.kl.set(-.12,0,-1);q.kr.set(.12,0,-1);q.el.set(-.7,-.5,.5);q.er.set(.7,-.5,.5);
 q.hip.set(0,.93-.04*r+Math.abs(c)*.06*r,0);q.lean=.1+.3*r;q.fl.set(-.13,Math.max(0,c)*.34*r,-s*.48*r);q.fr.set(.13,Math.max(0,-c)*.34*r,s*.48*r);q.hl.set(-.34,.95+.2*r,s*.34*r-.06);q.hr.set(.34,.95+.2*r,-s*.34*r-.06);
 if(o.set){q.hip.set(0,.74,.08);q.lean=.62;q.fl.set(-.24,0,-.16);q.fr.set(.24,0,.22);q.hl.set(-.2,.52,-.42);q.hr.set(.26,.82,-.3)}
 if(o.carry)q.hr.set(.2,1.12,-.24);
 if(o.fend){q.hl.set(-.3,1.3,-.55);q.hr.set(.3,1.3,-.55);q.lean=.4}
 if(o.up){q.hl.set(-.55,2.0,-.05);q.hr.set(.55,2.0,-.05);q.lean=-.05}
 if(o.fly){q.hl.set(-.4,1.7,-.5);q.hr.set(.4,1.7,-.5);q.lean=.9;q.fl.set(-.14,.3,.4);q.fr.set(.14,.45,.3)}}
const move=(p,tu,tv,spd,dt,k=5)=>{const dx=tu-p.u,dz=tv-p.v,l=hyp(dx,dz),m=l>.3?spd*Math.min(1,l):0,e=1-Math.exp(-dt*k);p.vx+=((l?dx/l*m:0)-p.vx)*e;p.vz+=((l?dz/l*m:0)-p.vz)*e;p.u+=p.vx*dt;p.v+=p.vz*dt;if(hyp(p.vx,p.vz)>.6)p.yaw=Math.atan2(-p.vx,-p.vz)};
function step(dt,ix,iy,boost){if(!G)return null;const me=riders.me,us=riders.us,them=riders.them;G.t+=dt;G.ix=ix;G.cool-=dt;G.juke-=dt;const mag=Math.min(1,hyp(ix,iy));
 let lift=0,myY=0;
 if(G.st==='ready'){if(G.t>.7&&mag>.55)snap()}
 else if(G.st==='run'){const spr=boost&&G.juice>.02&&mag>.2;G.juice=clamp(G.juice+dt*(spr?-.45:.16),0,1);const spd=(spr?11.4:8.6)*mag,e=1-Math.exp(-dt*9);
  let tx=mag>.1?ix/mag*spd:0,tz=mag>.1?iy/mag*spd:0;if(G.dive>0){G.dive-=dt;tx=me.vx*.4;tz=-12.5}
  me.vx+=(tx-me.vx)*e;me.vz+=(tz-me.vz)*e;me.u+=(me.vx+(G.juke>.2&&!(G.dive>0)?G.jx*12:0))*dt;me.v+=me.vz*dt;me.v=Math.min(me.v,34);if(hyp(me.vx,me.vz)>.6)me.yaw=Math.atan2(-me.vx,-me.vz);
  /* your blockers find a man and lock him up */
  const taken=new Set();for(const b of us){if(b.stun>0){b.stun-=dt;b.vx=b.vz=0;continue}let best=null,bd=1e9;for(const q of them){if(q.stun>0||q.down>0||taken.has(q))continue;const d=hyp(q.u-b.u,q.v-b.v)+hyp(q.u-me.u,q.v-me.v)*.9+(q.v>me.v+1?30:0);if(d<bd){bd=d;best=q}}
   if(best){taken.add(best);move(b,lerp(best.u,me.u,.18),lerp(best.v,me.v,.18),8.2,dt,6);if(hyp(best.u-b.u,best.v-b.v)<1.25){b.stun=best.stun=.85+rnd()*.8;b.yaw=Math.atan2(-(best.u-b.u),-(best.v-b.v));best.yaw=b.yaw+Math.PI;O.sfx('pad')}}else move(b,me.u+(b.u>me.u?3:-3),me.v-5,7,dt)}
  /* their side reads where you are going */
  for(const q of them){const d=hyp(q.u-me.u,q.v-me.v),fast=6.7+Math.min(1.7,G.tds*.45)+(q.v<me.v-6?.5:0);
   if(q.down>0){q.down-=dt;q.vx*=Math.exp(-dt*7);q.vz*=Math.exp(-dt*7);q.u+=q.vx*dt;q.v+=q.vz*dt}
   else if(q.dive>0){q.dive-=dt;q.u+=q.vx*dt;q.v+=q.vz*dt;if(q.dive<=0)q.down=1.0}
   else if(q.stun>0){q.stun-=dt;q.vx=q.vz=0}
   else if((q.wait-=dt)<=0){const lead=clamp(d/fast,0,1)*.75;move(q,me.u+me.vx*lead,me.v+me.vz*lead,fast,dt,4.2);
    if(d<3&&d>1.5&&G.t>.6&&rnd()<dt*1.6){const l=d||1,a=.16;q.vx=((me.u+me.vx*a-q.u)/l)*11.5;q.vz=((me.v+me.vz*a-q.v)/l)*11.5;q.dive=.28;q.yaw=Math.atan2(-q.vx,-q.vz)}}
   if(G.st==='run'&&G.juke<=0&&!(G.dive>0)&&q.down<=0&&q.stun<=0&&d<(q.dive>0?1.35:1.1)&&G.t>.25){deadBall('Tackled!');q.u=lerp(q.u,me.u,.5);q.v=lerp(q.v,me.v,.5)}
   for(const o of them)if(o!==q){const l=hyp(q.u-o.u,q.v-o.v);if(l<1.1&&l>.01){q.u+=(q.u-o.u)/l*(1.1-l)*.4;q.v+=(q.v-o.v)/l*(1.1-l)*.4}}}
  if(G.st==='run'){if(me.v<=GOAL)score();else if(Math.abs(me.u)>15.8)deadBall('Out of bounds')}}
 else if(G.st==='down'){if(G.t>2.1){if(G.play>=PLAYS){const t=G.tds,b=G.best;O.board('FINAL',`${t*7}`);stop();O.over(t,b);return null}huddle()}}
 else if(G.st==='leap'){/* run at the wall, up and over into the front rows */
  const tu=clamp(me.u,-13,13),wall=-GB.fb+.9;
  if(!G.jumped){move(me,tu,wall-2,9.5,dt,7);if(me.v<=wall){G.jumped=true;G.t=0;me.u0=me.u;me.v0=me.v;O.sfx('jump');O.cheer()}}
  else{const k=clamp(G.t/.8,0,1),end=-GB.fb-2.6,seat=(L.gbH(GB.x+me.u0,GB.z+end)??GB.y)-GB.y;me.u=me.u0;me.v=lerp(me.v0,end,k);lift=seat*k+Math.sin(k*3.1416)*1.9;me.yaw=k<1?0:Math.PI;me.vx=me.vz=0;
   if(G.t>.8&&!G.called){G.called=true;O.pop('Lambeau Leap!','');O.cheer()}
   if(G.t>3.6){G.called=false;if(G.play>=PLAYS){const t=G.tds,b=G.best;O.board('FINAL',`${t*7}`);stop();O.over(t,b);return null}huddle()}}
  for(const b of us)move(b,me.u+(b.u>me.u?2.5:-2.5),Math.max(-33,me.v+2),7,dt);for(const q of them){q.vx=q.vz=0}}
 /* draw them all */
 for(const p of all()){const v=hyp(p.vx,p.vz),o={};let y=GB.y,tilt=0,yaw=p.yaw;
  if(G.st==='ready')o.set=p!==me;
  if(p===me){o.carry=true;y+=lift;if(G.st==='leap'&&G.jumped){o.carry=false;o[G.t<.8?'fly':'up']=true}if(G.juke>0&&G.st==='run'){if(G.dive>0){o.fly=true;y+=Math.sin(clamp(1-G.dive/.45,0,1)*3.1416)*.9}else yaw+=G.jx*(1-G.juke/.45)*6.2832}if(G.st==='down')tilt=-Math.min(1.45,G.t*7)}
  else if(p.role==='them'){if(p.dive>0){o.fly=true;tilt=-.9}else if(p.down>0){tilt=-1.45}else if(p.stun>0)o.fend=true}
  else{if(p.stun>0)o.fend=true;if(G.st==='leap'&&G.jumped&&G.t>.8)o.up=true}
  pose(p,tilt<-1?0:v,dt,o);p.r.g.position.set(GB.x+p.u,y+(tilt<-1?.25:0),GB.z+p.v);p.r.g.rotation.set(tilt,yaw,0,'YXZ');p.r.ease(dt,o.set?10:18)}
 /* the ball rides in the right arm */
 {const g=me.r.g;g.updateMatrixWorld(true);ball.position.set(.24,1.12,-.24).applyMatrix4(g.matrixWorld);ball.quaternion.copy(g.quaternion);if(G.st==='ready'){ball.position.set(GB.x+riders.us[1].u,GB.y+.25,GB.z+riders.us[1].v+.55);ball.quaternion.identity()}}
 myY=GB.y+lift;return{x:GB.x+me.u,y:myY,z:GB.z+me.v,yaw:me.yaw}}
return{start,stop,press,step,get on(){return!!G},get state(){return G},get riders(){return riders},
 label(){return!G?'':G.st==='ready'?'Snap':G.st==='run'?(riders.me.v<GOAL+3.6?'Dive':'Juke'):'...'},
 meter(){return G?[`${G.tds*7} points · ${PLAYS-G.play} play${PLAYS-G.play===1?'':'s'} left · ${Math.max(0,Math.round((riders.me.v-GOAL)/YD))} yards to go`,G.juice]:['',0]},
 camera(dt,pos,look){const me=riders.me,x=GB.x+me.u,z=GB.z+me.v;
  if(G&&G.st==='leap'&&G.jumped){pos.set(x+7,GB.y+5.5,GB.z-GB.fb+10);look.set(x,GB.y+2.6,GB.z-GB.fb-1)}
  else{pos.set(lerp(GB.x,x,.65),GB.y+10.5,z+13.5);look.set(lerp(GB.x,x,.85),GB.y+.6,z-6)}}}}
