/* Shooting, getting shot at, and everything that wants to sink you */
import{PI,TAU,hyp,cos,sin,atan2,abs,min,max,clamp,lerp,smooth,R,pick,angD,calm}from'./util.js';
import{H,ground,push,seaAt,sea,PORTS,EDGE,water}from'./world.js';
import{FOES,ZONE,BOSSES,BELLS,WEAPONS}from'./data.js';
import{G,S,ST,ship,D,dS,addGold,xpNeed,UI,prefs}from'./state.js';
import{sfx}from'./audio.js';import{FX}from'./shade.js';

/* the first two seas are only wood, iron and powder. Anything that glows waits until Meridian */
export const magic=()=>S.run?S.run.sea>=2:G.main.c>=2;
export const COL=['#ff5236','#ffb02e','#3fe0ff','#b06aff','#7dff6a','#ff7ad0','#bfeaff','#ff8a2c'];
/* ===== effects ===== */
export function P(k,x,y,z,vx,vy,vz,life,s0,s1,c,a=1,o){const q=S.parts;if(q.length>640)q.splice(0,24);const p={k,x,y,z,vx,vy,vz,t:0,life,s0,s1,c,a,g:0,drag:1.5,rot:R(0,TAU),seed:Math.random()*3};if(o)Object.assign(p,o);q.push(p);return p}
export function splash(x,z,s=1){P('ring',x,0,z,0,0,0,.8,.8*s,4*s,'#ffffff',.9);for(let i=0;i<6*s+2;i++){const a=R(0,TAU),v=R(1.5,4)*s;P(FX.drop,x,.4,z,cos(a)*v,R(5,9.5)*Math.sqrt(s),sin(a)*v,R(.5,.8),.36*s,.1,'#ffffff',.95,{g:18,drag:.4})}}
export function smoke(x,y,z,vx,vz,s=1,c='#ffffff',n=1,life=.9){for(let i=0;i<n;i++)P(FX.puff,x+R(-.3,.3),y+R(-.2,.3),z+R(-.3,.3),vx*R(.6,1.2)+R(-1,1),R(.6,1.8),vz*R(.6,1.2)+R(-1,1),life*R(.7,1.3),.5*s,1.5*s,c,.85,{drag:2.6})}
export function boom(x,z,s=1,y=1.2){const n=5+5*s|0;for(let i=0;i<n;i++){const a=R(0,TAU),v=R(2,9)*s;P(FX.fire,x,y,z,cos(a)*v,R(2,7)*s,sin(a)*v,R(.28,.6),1.5*s,.3,pick(['#ff7a1c','#ffb02e','#ff5a1c']),1,{drag:3.4})}for(let i=0;i<n*.7;i++){const a=R(0,TAU),v=R(1,5)*s;P(FX.puff,x,y+.5,z,cos(a)*v,R(1.5,4)*s,sin(a)*v,R(.8,1.6),.9*s,2.6*s,i%2?'#5b5560':'#8a8288',.8,{drag:2.2})}
 for(let i=0;i<6*s;i++){const a=R(0,TAU),v=R(5,14)*s;P(FX.plank,x,y,z,cos(a)*v,R(6,13),sin(a)*v,R(.7,1.3),R(.25,.5),.2,pick(['#8a5a34','#5a3a26','#c98a4a']),1,{g:22,drag:.5,spin:R(-14,14)})}P(FX.glow,x,y,z,0,0,0,.35,7*s,2*s,'#ffb04a',1);P('ring',x,0,z,0,0,0,.7,1.5*s,8*s,'#ffffff',.9);if(!calm)S.shake=min(1.4,S.shake+.35*s*clamp(1.4-hyp(x-ship.x,z-ship.z)/40,0,1));flashAt(x,3,z,18*s,'#ff9a4a',2.4)}
export const flashes=[];export const flashAt=(x,y,z,r,c,k)=>{flashes.push({x,y,z,r,c,k,t:0});if(flashes.length>4)flashes.shift()};
export function sparks(x,z,n,c,y=1.4){for(let i=0;i<n;i++){const a=R(0,TAU),v=R(5,15);P(FX.spark,x,y,z,cos(a)*v,R(1,7),sin(a)*v,R(.15,.35),.16,.05,c,1,{line:.05,drag:2})}}
export const num=(x,z,t,c='#ffffff',big)=>{S.nums.push({x,z,t:String(t),c,life:0,big});if(S.nums.length>24)S.nums.shift()};

/* ===== the player ===== */
export function hurt(d,x,z,why){if(S.dead||ship.inv>0||ship.shield>0||S.docked>=0&&S.menu||S.win)return false;d*=D().dm;ship.hp-=d;ship.hit=1;ship.calm=0;ship.inv=.32;S.heat=1;S.hits=(S.hits||0)+1;sfx.hurt();S.rumble=1;if(x!=null)sparks(ship.x,ship.z,7,'#ffd08a');smoke(ship.x+R(-1,1),1.5,ship.z+R(-1,1),0,0,.9,'#8a8288',2);if(!calm)S.shake=min(1.2,S.shake+.4);
 if(ship.hp<=0){ship.hp=0;S.dead=3;S.sunkBy=why||'';boom(ship.x,ship.z,1.7);boom(ship.x+2,ship.z-1,1.2);sfx.boom(1.4);S.orbs.length=0;S.shells.length=0;sea.rollers.length=0;sea.rings.length=0;if(S.boss)G.tries[S.boss.i]=(G.tries[S.boss.i]||0)+1}return true}
export const heal=n=>{ship.hp=min(ST.hp,ship.hp+n)};
export function xp(n){G.xp+=n;while(G.xp>=xpNeed()){G.xp-=xpNeed();G.lvl++;G.pend++;sfx.lev();P('ring',ship.x,0,ship.z,0,0,0,1,2,13,'#ffe39a',1);for(let i=0;i<14;i++){const a=i/14*TAU;P(FX.star,ship.x,1.5,ship.z,cos(a)*7,R(5,9),sin(a)*7,.9,.9,.2,'#ffe39a',1,{g:9})}UI.level?.()}}
export function boost(ix,iz){if(ship.boostCd>0||S.dead)return false;ship.boost=.95;ship.boostCd=6*ST.cool;ship.inv=max(ship.inv,.55);const m=hyp(ix,iz),a=m>.2?atan2(iz,ix):ship.a;ship.vx=cos(a)*ST.spd*2.3;ship.vz=sin(a)*ST.spd*2.3;ship.boostA=a;sfx.boost();for(let i=0;i<10;i++)P(FX.drop,ship.x,.6,ship.z,-cos(a)*R(4,12)+R(-4,4),R(3,8),-sin(a)*R(4,12)+R(-4,4),.6,.35,.1,'#ffffff',.9,{g:16});return true}
export function bell(){if(ship.bellCd>0||S.dead)return false;const b=max(0,G.bell),r=ST.bellR;ship.bellCd=ST.bellCd*ST.cool;sfx.bell(b);S.rumble=1;const c=BELLS[b].c;for(let i=0;i<3;i++)S.queue.push({t:i*.12,f:()=>P('ring',ship.x,0,ship.z,0,0,0,.75,2,r*1.05,b>1||magic()?c:'#ffffff',1)});if(b>1||magic()){P(FX.glow,ship.x,3,ship.z,0,0,0,.6,r*.8,3,c,.9);flashAt(ship.x,4,ship.z,r*1.5,c,2.2)}else for(let i=0;i<26;i++){const a=i/26*TAU;P(FX.drop,ship.x+cos(a)*3,.5,ship.z+sin(a)*3,cos(a)*r*1.3,R(4,8),sin(a)*r*1.3,.7,.45,.1,'#ffffff',.9,{g:15,drag:.8})}
 clearOrbs(r);ship.inv=max(ship.inv,.8);
 for(const f of S.foes){const d=dS(f);if(f.dead||d>r+f.r)continue;if(!f.boss&&!f.land&&!f.part){f.vx+=(f.x-ship.x)/d*26;f.vz+=(f.z-ship.z)/d*26}dmg(f,2*ST.dmg)}S.mines=S.mines.filter(m=>dS(m)>r||(boom(m.x,m.z,.6),0));
 if(G.bell<0)return true;const near=n=>targets().sort((a,b)=>dS(a)-dS(b)).slice(0,n);
 if(b===1)ship.shield=5;if(b===2)S.slow=6;if(b===3){sfx.ice();for(const f of S.foes)if(!f.dead&&dS(f)<r*1.7){f.held=f.boss?1.6:4.2;f.ice=f.held;dmg(f,2*ST.dmg)}}
 if(b===4)for(const f of near(5))if(dS(f)<46){f.held=f.boss?1.2:3.4;f.grab=f.held;S.queue.push({t:.5,f:()=>dmg(f,7*ST.dmg)},{t:1.3,f:()=>dmg(f,7*ST.dmg)})}
 if(b===5)for(let i=0;i<14;i++)S.queue.push({t:.2+i*.13,f:()=>{const f=pick(near(7)),x=f&&dS(f)<60?f.x+R(-3,3):ship.x+R(-22,22),z=f&&dS(f)<60?f.z+R(-3,3):ship.z+R(-22,22);S.shells.push({x,z,r:5,t:0,T:.75,mine:1,d:6*ST.dmg,k:'rock'})}});
 if(b===6)for(let v=0;v<4;v++)S.queue.push({t:.15+v*.28,f:()=>{const n=18;for(let i=0;i<n;i++){const a=i/n*TAU+v*.17,q=R(24,40);lob(ship.x,ship.z,ship.x+cos(a)*q,ship.z+sin(a)*q,1.6*ST.dmg,{p:1})}sfx.gun()}});return true}
export function clearOrbs(r,x=ship.x,z=ship.z){let n=0;S.orbs=S.orbs.filter(o=>{if(hyp(o.x-x,o.z-z)>r)return true;n++;if(n<40)o.iron?P(FX.drop,o.x,.6,o.z,0,R(5,8),0,.5,.4,.1,'#ffffff',.9,{g:18}):P(FX.star,o.x,1.5,o.z,0,3,0,.4,.8,.2,COL[o.c],1);return false});for(const s of S.shells)if(!s.mine&&hyp(s.x-x,s.z-z)<r)s.T=0;S.shells=S.shells.filter(s=>s.T>0);return n}

/* ===== your guns ===== */
export const targets=()=>S.foes.filter(f=>!f.dead&&!f.hid&&!f.shut&&f.hp>0);
/* a cannonball: up, over, and down into the water. u runs 0 to 1 along the flight */
export const arcY=(s,u)=>lerp(s.y0??1.7,.2,u)+4*s.h*u*(1-u);
const flight=D=>.42+D/76;
function lob(x,z,tx,tz,d,o){const D=max(3,hyp(tx-x,tz-z)),T=flight(D)*(o?.q||1),l=Object.assign({x,z,vx:(tx-x)/T,vz:(tz-z)/T,life:9,d,p:0,r:.6,k:0,hit:null,t:0,T,h:(2+D*.17)*(o?.hk||1),y:1.7},o);S.shots.push(l)}
export function shot(x,z,a,sp,d,o){S.shots.push(Object.assign({x,z,vx:cos(a)*sp,vz:sin(a)*sp,life:1,d,p:0,r:.5,k:0,hit:null},o))}
function near(x,z,r,f0){let b=null,bd=r;for(const f of S.foes){if(f.dead||f.hid||f.shut||f===f0)continue;const d=hyp(f.x-x,f.z-z)-f.r*.6;if(d<bd){bd=d;b=f}}return b}
const lead=(f,x,z,sp)=>{const t=hyp(f.x-x,f.z-z)/sp;return atan2(f.z+f.vz*t-z,f.x+f.vx*t-x)};
const wt={};
export function guns(dt){const w=G.wpn,rt=ST.rate,dm=ST.dmg*(S.run?1+S.run.t/600:1),rg=ST.rng,c=cos(ship.a),s=sin(ship.a);for(const k in w)wt[k]=(wt[k]??.4)-dt;if(S.docked>=0&&!S.foes.some(f=>!f.dead&&dS(f)<30))return;
 const muzzle=(x,z,a)=>{P(FX.fire,x,1.5,z,cos(a)*6,0,sin(a)*6,.12,.9,.3,'#ffc24a',1);smoke(x+cos(a),1.6,z+sin(a),cos(a)*8+ship.vx*.4,sin(a)*8+ship.vz*.4,1.15,'#f3f0e8',4,1.7);flashAt(x,2,z,8,'#ffc24a',.8)};
 /* broadside: each side looks after itself. The guns go off one after another, bow to stern */
 if(w.broad){const lv=w.broad,n=ST.guns+(lv>1)+(lv>3),r=30*rg;for(const q of[-1,1]){const k='b'+q;wt[k]=(wt[k]??.3)-dt;if(wt[k]>0)continue;const L=[];for(const f of S.foes){if(f.dead||f.hid||f.shut)continue;const dx=f.x-ship.x,dz=f.z-ship.z,h=hyp(dx,dz)||1,d=h-f.r*.5;if(d>r||(-dx*s+dz*c)*q/h<.36)continue;L.push({f,d})}if(!L.length)continue;L.sort((a,b)=>a.d-b.d);const re=2.05*rt*(lv>3?.85:1),gap=min(.13,re*.62/n);wt[k]=re;
  const fire=(i,o)=>{const cc=cos(ship.a),ss=sin(ship.a),u=lerp(2.4,-2.4,n>1?i/(n-1):.5),x=ship.x+cc*u-ss*q*1.5,z=ship.z+ss*u+cc*q*1.5;let f=L[i%min(L.length,3)].f;if(f.dead||f.hid||f.shut)f=near(x,z,r+6);if(!f)return;const T=flight(hyp(f.x-x,f.z-z)),e=i?1.1:.3;lob(x,z,f.x+(f.vx||0)*T+R(-e,e),f.z+(f.vz||0)*T+R(-e,e),dm*1.12,{p:lv>2?1:0});muzzle(x,z,ship.a+q*PI/2);ship.kick=-q*.55;sfx.gun()};
  for(let i=0;i<n;i++){S.queue.push({t:i*gap+R(0,.03),f:()=>fire(i)});if(lv>4)S.queue.push({t:(n+i)*gap*.8+.1,f:()=>fire(i)})}}}
 if(w.bow&&wt.bow<=0){const lv=w.bow,r=42*rg;let b=null,bd=r;for(const f of S.foes){if(f.dead||f.hid||f.shut)continue;const d=dS(f)-f.r*.5;if(d<bd&&abs(angD(atan2(f.z-ship.z,f.x-ship.x),ship.a))<.5){bd=d;b=f}}if(b){wt.bow=1.15*rt;const n=lv>3?3:lv>1?2:1;for(let i=0;i<n;i++)S.queue.push({t:i*.14,f:()=>{const cc=cos(ship.a),ss=sin(ship.a),o=(i-(n-1)/2)*.8,x=ship.x+cc*4-ss*o,z=ship.z+ss*4+cc*o,f=b.dead?near(x,z,r)||b:b,T=flight(hyp(f.x-x,f.z-z))*.78;lob(x,z,f.x+(f.vx||0)*T+R(-.4,.4),f.z+(f.vz||0)*T+R(-.4,.4),1.35*dm*(lv>2?1.6:1),{q:.78,hk:.6,p:lv>4?9:lv>2?2:1,k:1});muzzle(x,z,ship.a);sfx.gun()}})}}
 if(w.swivel&&wt.swivel<=0){const lv=w.swivel,r=21*rg;wt.swivel=.1;let l=null;for(let q=0;q<(lv>3?2:1);q++){const b=near(ship.x,ship.z,r,l);if(!b)break;l=b;wt.swivel=[.46,.34,.34,.34,.17][lv-1]*rt;const a=atan2(b.z-ship.z,b.x-ship.x),x=ship.x+cos(a)*1.6,z=ship.z+sin(a)*1.6,T=flight(hyp(b.x-x,b.z-z))*.7;lob(x,z,b.x+(b.vx||0)*T+R(-.5,.5),b.z+(b.vz||0)*T+R(-.5,.5),.45*dm*(lv>2?1.5:1),{q:.7,hk:.35,r:.45,k:2});smoke(x,1.9,z,cos(a)*3,sin(a)*3,.35,'#ece8df',1,.6);sfx.small()}}
 if(w.mortar&&wt.mortar<=0){const lv=w.mortar,T=S.foes.filter(f=>!f.dead&&!f.hid&&!f.shut&&dS(f)<44*rg);wt.mortar=.3;if(T.length){wt.mortar=3*rt;for(let i=0;i<(lv>4?3:lv>2?2:1);i++){const f=pick(T);S.queue.push({t:i*.18,f:()=>{S.shells.push({x:f.x+f.vx*.8+R(-1,1),z:f.z+f.vz*.8+R(-1,1),r:lv>1?7:5.2,t:0,T:.85,mine:1,d:3.2*dm*(lv>3?1.8:1),k:'bomb',fx:ship.x,fz:ship.z});sfx.mortar();smoke(ship.x,2.4,ship.z,0,0,1.1,'#f4f1ea',2)}})}}}
 if(w.keg&&wt.keg<=0){const lv=w.keg;if(S.foes.some(f=>!f.dead&&!f.hid&&dS(f)<40)){wt.keg=(lv>3?3:4.2)*rt;const n=lv>3?3:lv>1?2:1;for(let i=0;i<n;i++){const o=(i-(n-1)/2)*2.8;S.kegs.push({x:ship.x-c*4.4-s*o,z:ship.z-s*4.4+c*o,t:0,r:lv>2?8:6,d:4.2*dm,b:lv>4})}}else wt.keg=.4}
 if(w.rocket&&wt.rocket<=0){const lv=w.rocket;if(near(ship.x,ship.z,40*rg)){wt.rocket=4*rt;const n=[4,6,6,9,10][lv-1];for(let i=0;i<n;i++)S.queue.push({t:i*.06,f:()=>{const a=ship.a+(i%2?1:-1)*R(.5,1.5);shot(ship.x,ship.z,a,R(14,20),.95*dm*(lv>2?1.6:1),{life:2.1,home:1,k:3,burn:lv>4?1:0});if(i%2)sfx.whoosh()}})}else wt.rocket=.4}
 if(w.rod&&wt.rod<=0){const lv=w.rod;let f=near(ship.x,ship.z,27*rg);if(f){wt.rod=(lv>3?1.9:2.6)*rt;let x=ship.x,z=ship.z,y=8;const done=[];for(let i=0;i<[3,4,4,5,7][lv-1]&&f;i++){S.zaps.push({x0:x,y0:y,z0:z,x1:f.x,y1:1.6,z1:f.z,t:0,seed:Math.random()*99});done.push(f);dmg(f,1.7*dm*(lv>2?1.6:1));sparks(f.x,f.z,5,'#bfeaff');x=f.x;z=f.z;y=1.6;let n=null,bd=(lv>3?22:16);for(const q of S.foes){if(q.dead||q.hid||q.shut||done.includes(q))continue;const d=hyp(q.x-x,q.z-z)-q.r*.5;if(d<bd){bd=d;n=q}}f=n}sfx.zap()}else wt.rod=.3}
 if(w.mirror){const lv=w.mirror;S.beam+=dt*(lv>3?1.9:1.3);const L=(lv>2?30:23)*rg,pw=dm*[3.4,5,5,8,8][lv-1]*(S.night>.5?.5:1);S.beamL=L;for(let q=0;q<(lv>4?2:1);q++){const a=S.beam+q*PI;for(const f of S.foes){if(f.dead||f.hid||f.shut)continue;const dx=f.x-ship.x,dz=f.z-ship.z,al=dx*cos(a)+dz*sin(a);if(al<0||al>L+f.r)continue;if(abs(-dx*sin(a)+dz*cos(a))<f.r+.8){dmg(f,pw*dt,1);if(Math.random()<dt*14)P(FX.fire,f.x+R(-1,1),1.6,f.z+R(-1,1),0,4,0,.4,.8,.2,'#ffd25e',1)}}}}else S.beamL=0;
 if(w.greek){const lv=w.greek,r=(lv>2?13:10)*(rg*.5+.5),pw=dm*[2.2,3.4,3.4,3.8,6][lv-1];S.greekR=r;let any=0;for(const f of S.foes){if(f.dead||f.hid||f.shut)continue;if(dS(f)<r+f.r){any=1;dmg(f,pw*dt,1);if(lv>3)f.burn=max(f.burn||0,1.5)}}S.greek=lerp(S.greek||0,any,min(1,dt*6));if(S.greek>.1)for(let i=0;i<2;i++)if(Math.random()<dt*40){const a=R(0,TAU),q=r*R(.45,.95);P(FX.fire,ship.x+cos(a)*q,.8,ship.z+sin(a)*q,cos(a)*3,R(1,3),sin(a)*3,.45,1.3,.3,lv>4?'#fff0c8':'#ff9a2c',.9*S.greek)}}else S.greek=0}

export function dmg(f,d,soft){if(f.dead||f.hid)return;if(f.shut){if(!soft)sparks(f.x,f.z,2,'#cfe0ff');return}if(f.hard)d*=.22;f.hp-=d;if(!soft){if(f.flash<.15)f.flash=f.boss?.28:.9;sfx.hit()}else f.flash=max(f.flash,.22);f.seen=3;if(f.boss||f.part)S.heat=1;if(f.hp<=0)kill(f)}
export function coins(x,z,n){n=Math.round(n);const big=min(10,floor0(n/10));for(let i=0;i<big;i++)S.loot.push(L('coin',x,z,10));n-=big*10;const m=min(6,n);for(let i=0;i<m;i++)S.loot.push(L('coin',x,z,n/m))}const floor0=v=>v|0;
const L=(k,x,z,v)=>({k,x,z,v,y:1.5,vx:R(-8,8),vy:R(7,12),vz:R(-8,8),t:0,life:k==='coin'?45:90});export{L as lootAt};
export function kill(f){f.dead=1;f.sink=0;const z=clamp(f.r/3,.6,2.4);boom(f.x,f.z,z);sfx.boom(clamp(f.r/4,.5,1.4));if(!f.beast)splash(f.x,f.z,z);if(f.quiet)return;G.kills+=f.part?0:1;if(S.run)S.run.kills++;const m=(1+(f.sea<8?f.sea:1)*.32)*ST.loot;if(f.gold)coins(f.x,f.z,f.gold*m*(f.elite?3:1));if(f.xp)xp(Math.round(f.xp*(1+(f.sea<8?f.sea:1)*.22)*(f.elite?2.4:1)*(S.run?1.7:1)));if(Math.random()<(S.run?.05:.07)&&!f.part&&!f.beast)S.loot.push(L('crate',f.x,f.z,0));UI.killed?.(f)}

/* ===== enemy shot kit ===== */
const slow=()=>S.slow>0?.36:1;
export function orb(x,z,a,sp,c,d,o){if(S.orbs.length>640)return;S.orbs.push(Object.assign({x,z,vx:cos(a)*sp,vz:sin(a)*sp,t:0,life:6.5,c,d,r:.68},o))}
const cnt=n=>max(1,Math.round(n*D().vol));
const fan=(e,a,n,sp0,sp,c,d,o)=>{n=cnt(n);for(let i=0;i<n;i++)orb(e.x+cos(a)*e.r*.7,e.z+sin(a)*e.r*.7,a+(i-(n-1)/2)*sp0,sp,c,d*e.dm,o)};
const ring=(e,n,a0,sp,c,d,o)=>{n=cnt(n);for(let i=0;i<n;i++){const a=a0+i/n*TAU;orb(e.x+cos(a)*e.r*.7,e.z+sin(a)*e.r*.7,a,sp,c,d*e.dm,o)}};
/* a ring with a door in it, always somewhere you can reach */
const gapRing=(e,n,a0,sp,c,d,gap,at)=>{n=cnt(n);for(let i=0;i<n;i++){const a=a0+i/n*TAU;if(abs(angD(a,at))<gap)continue;orb(e.x+cos(a)*e.r*.7,e.z+sin(a)*e.r*.7,a,sp,c,d*e.dm)}};
export const shell=(e,x,z,r,T,d,k='bomb')=>S.shells.push({x,z,r,t:0,T:T/(.6+.4*D().bs),d:d*e.dm,k,fx:e.x,fz:e.z});
const aim=(e,l=.35)=>atan2(ship.z+ship.vz*l-e.z,ship.x+ship.vx*l-e.x);
const later=(e,t,f)=>S.queue.push({t,e,f});
const pop=(e,a,c='#f4f1ea')=>{const x=e.x+cos(a)*e.r,z=e.z+sin(a)*e.r;P(FX.fire,x,1.6,z,cos(a)*5,0,sin(a)*5,.12,.8,.3,'#ffc24a',1);smoke(x,1.5,z,cos(a)*5,sin(a)*5,.7,c,1,.7);sfx.foe()};
/* men with cannon fire iron, one gun after another. u: where along the hull. L: how far it carries */
function iron(x,z,a,sp,d,L,o){orb(x,z,a,sp,0,d,Object.assign({iron:1,life:L/sp,h:1+L*.07,r:.62},o))}
function cannon(e,a,u,sp,d,o){const c=cos(e.a),s=sin(e.a),x=e.x+c*u+cos(a)*1.6,z=e.z+s*u+sin(a)*1.6;iron(x,z,a,sp,d*e.dm,min(62,(e.d||30)*1.2+2),o);P(FX.fire,x,1.7,z,cos(a)*5,0,sin(a)*5,.11,.75,.3,'#ffc24a',1);smoke(x,1.6,z,cos(a)*7,sin(a)*7,.95,'#f3f0e8',3,1.5);sfx.foe()}
function rip(e,n,sp0,gap,sp,d,o){n=cnt(n);const a=aim(e),q=Math.random()<.5?1:-1;for(let i=0;i<n;i++)later(e,i*gap+R(0,.04),()=>cannon(e,a+q*(i-(n-1)/2)*sp0,n>1?lerp(.7,-.7,i/(n-1))*e.r:0,sp,d,o))}
/* guns all round a hull or a fort, sweeping round. leaves a door at `at` if asked */
function sweep(e,n,a0,sp,d,L,gap,o,door,at){n=cnt(n);for(let i=0;i<n;i++){const a=a0+i/n*TAU;if(door&&abs(angD(a,at))<door)continue;later(e,i*gap,()=>{iron(e.x+cos(a)*e.r*.8,e.z+sin(a)*e.r*.8,a,sp,d*e.dm,L,Object.assign({h:1.8},o));if(i%3===0){smoke(e.x+cos(a)*e.r,1.8,e.z+sin(a)*e.r,cos(a)*4,sin(a)*4,.7,'#ece8df',1,1);sfx.foe()}})}}
const PEARL={h:1.8,pearl:1};
function volley(e){const a=aim(e);switch(e.t){
 case'cutter':rip(e,e.sea?3:2,.14,.17,16.5,6);break;
 case'gunboat':for(let i=0;i<cnt(3);i++)later(e,i*.27,()=>cannon(e,aim(e),0,17.5,5));break;
 case'brig':rip(e,e.sea>2?5:4,.15,.15,16,6);break;
 case'frigate':case'galleass':case'galleon':{const n=cnt(e.t==='galleon'?4:7),q=sin(angD(a,e.a))>0?1:-1,b=e.a+q*PI/2,aa=b+clamp(angD(a,b),-.6,.6);for(let i=0;i<n;i++)later(e,i*.12+R(0,.03),()=>cannon(e,aa+R(-.05,.05),lerp(e.r,-e.r,n>1?i/(n-1):.5),16,6));break}
 case'ghost':fan(e,a,7,.27,12.5,2,6,{wob:1});pop(e,a,'#a5ffe9');break;
 case'xebec':rip(e,4,.13,.12,16.5,5);later(e,.85,()=>rip(e,4,.13,.12,16.5,5));break;
 case'junk':sweep(e,14,R(0,TAU),12.5,6,34,.06);later(e,1,()=>rip(e,3,.12,.14,18,6));break;
 case'turtleship':rip(e,10,.11,.09,15,6);break;
 case'clock':for(let i=0;i<cnt(9);i++)later(e,i*.07,()=>orb(e.x,e.z,a-1.1+i*.27,14.5,1,5*e.dm));pop(e,a,'#ffe9b0');break;
 case'dial':for(let q=0;q<3;q++)later(e,q*.42,()=>ring(e,9,e.ph+q*.23,11,q%2?2:1,5));e.ph+=.31;pop(e,a,'#ffe9b0');break;
 case'serpent':fan(e,a,4,.18,14,4,6,{home:.5});sfx.whoosh();break;
 case'turret':rip(e,e.sea>0?3:1,.17,.22,16,6);break;
 case'pearl':rip(e,5,.15,.11,14,6,{pearl:1});break;
 case'ketch':case'mortar':for(let i=0;i<(e.sea>2?3:2);i++)later(e,i*.3,()=>{shell(e,ship.x+ship.vx*(.6+i*.4)+R(-3,3),ship.z+ship.vz*(.6+i*.4)+R(-3,3),5.6,1.5,13);sfx.mortar();smoke(e.x,2.5,e.z,0,0,1.2,'#ece8df',3,1.4)});break;
 case'layer':S.mines.push({x:e.x-cos(e.a)*3.4,z:e.z-sin(e.a)*3.4,t:0,d:15*e.dm});break}
 if(e.elite)later(e,1.1,()=>rip(e,7,.16,.09,14,6))}

/* ===== spawning ===== */
export function mkFoe(t,x,z,o={}){const F=FOES[t],sea_=o.sea??(S.run?S.run.sea:seaAt(x,z)),zn=ZONE[min(8,sea_)],ez=F.boss||F.part?1-.12*min(5,G.tries[S.boss?.i]||0):1,hp=F.hp*(F.boss||F.part?1:zn.hp)*(o.k||1)*D().hp*ez;
 const f=Object.assign({t,x,z,vx:0,vz:0,a:R(0,TAU),r:F.r,sp:F.sp||0,ai:F.ai,orb:F.orb,rng:F.rng,cdm:F.cd,cd:R(.8,1.2+(F.cd||2)*.6),dir:Math.random()<.5?-1:1,dm:zn.dm,sea:sea_,flash:0,seen:0,roll:0,st:'',stT:0,ph:R(0,TAU),held:0,burn:0,gold:F.gold||0,xp:F.xp||0,boss:F.boss,part:F.part,land:F.land,beast:F.beast,n:F.n,id:++uid,born:0},o,{hp,max:hp});
 if(f.elite){f.sp*=1.1;f.r*=1.12;f.n=o.n||F.n+' captain'}if(t==='serpent')f.seg=Array.from({length:10},(_,i)=>({x:x-i*1.6,z}));S.foes.push(f);return f}let uid=0;

/* ===== brains ===== */
function steer(e,tx,tz,dt,k=1.4,sp=e.sp){const l=hyp(tx,tz)||1,q=min(1,k*dt);e.vx+=(tx/l*sp-e.vx)*q;e.vz+=(tz/l*sp-e.vz)*q}
function avoid(e,tx,tz){const x=e.x+e.vx*.9,z=e.z+e.vz*.9;if(H(x,z)<-1.4)return[tx,tz];ground(x,z,2);const px=push.x,pz=push.z;return[px-pz*e.dir*.8,pz+px*e.dir*.8]}
const safeAt=(x,z)=>S.run?0:PORTS.some(p=>hyp(p.dx-x,p.dz-z)<34);
export function foeTick(e,dt0){e.born+=dt0;e.flash=max(0,e.flash-dt0*5);e.seen-=dt0;if(e.dead){e.sink+=dt0;return}
 const dt=dt0*slow();if(e.burn>0){e.burn-=dt;dmg(e,(1.2+ST.burn)*ST.dmg*dt,1);if(Math.random()<dt*9)P(FX.fire,e.x+R(-e.r,e.r)*.6,1.6,e.z+R(-e.r,e.r)*.4,0,4,0,.45,.8,.2,'#ff8a2c',1);if(e.dead)return}
 const dx=ship.x-e.x,dz=ship.z-e.z,d=hyp(dx,dz)||1,nx=dx/d,nz=dz/d;e.d=d;if(e.ice>0)e.ice-=dt0;if(e.grab>0)e.grab-=dt0;
 if(e.held>0){e.held-=dt0;e.vx*=1-min(1,4*dt);e.vz*=1-min(1,4*dt);if(!e.land){e.x+=e.vx*dt;e.z+=e.vz*dt}return}
 const blind=S.dead>0||S.docked>=0&&d>14||S.win>0;const B=BRAIN[e.ai];
 if(B)B(e,dt,d,nx,nz,blind);else{let t=[0,0];const safe=!e.boss&&!e.land&&safeAt(e.x+e.vx*.5,e.z+e.vz*.5);
  if(e.land){e.a+=angD(atan2(dz,dx),e.a)*min(1,4*dt)}
  else{if(safe){let p=PORTS[0],b=1e9;for(const q of PORTS){const u=hyp(q.dx-e.x,q.dz-e.z);if(u<b){b=u;p=q}}t=[e.x-p.dx,e.z-p.dz]}
   else switch(e.ai){case'circle':{const w=d>e.orb?1:-.35;t=[nx*w-nz*e.dir*.75,nz*w+nx*e.dir*.75];break}case'stalk':case'charge':{const w=d>e.orb+4?1:d<e.orb-4?-1:0;t=[nx*w-nz*e.dir*.4,nz*w+nx*e.dir*.4];break}case'flee':{const w=d<46?-1:d>70?.8:0;t=[nx*w-nz*e.dir*.5,nz*w+nx*e.dir*.5];break}case'drift':t=[-nz*e.dir+nx*.3,nx*e.dir+nz*.3];break;
    case'ram':t=[nx+ship.vx*.02,nz+ship.vz*.02];if(Math.random()<dt*16)P(FX.fire,e.x+R(-1.4,1.4),2,e.z+R(-1,1),0,4,0,.5,.9,.2,'#ff8a2c',.9);if(d<5&&!blind){e.gold=0;kill(e);hurt(15*e.dm,e.x,e.z,'a fire ship');return}break;
    case'bite':e.stT-=dt;if(e.stT>0)t=[-nx-nz*e.dir,-nz+nx*e.dir];else{t=[nx,nz];if(d<3.8&&!blind){hurt(5*e.dm,e.x,e.z,'sharks');e.stT=1.6;splash(e.x,e.z,.6)}}break}
   if(e.ai==='charge'){e.stT-=dt;if(e.st==='go'){t=[cos(e.ga),sin(e.ga)];steer(e,...t,dt,6,34);if(e.stT<0){e.st='';e.stT=R(5,7)}}else if(e.st==='wind'){steer(e,nx,nz,dt,3,1);e.a+=angD(e.ga,e.a)*min(1,6*dt);if(e.stT<0){e.st='go';e.stT=.9;sfx.whoosh()}}else{steer(e,...avoid(e,...t),dt);if(e.stT<0&&d<34&&!blind){e.st='wind';e.stT=1;e.ga=aim(e,.5);S.lanes.push({x:e.x,z:e.z,a:e.ga,len:34,w:e.r,t:0,T:1});sfx.warn()}}}else steer(e,...avoid(e,...t),dt,e.ai==='bite'?2.6:1.4)}
  if(e.ai==='serpent')return serpent(e,dt,d,nx,nz,blind);
  move(e,dt);
  if(e.t==='ghost'){const c=(S.time*.2+e.ph)%1;e.vis=smooth(0,.12,c)*(1-smooth(.7,.84,c));e.hid=e.vis<.22;if(e.hid)return}
  if(e.cdm&&!blind&&d<e.rng&&!safeAt(ship.x,ship.z)){S.heat=max(S.heat,.6);if((e.cd-=dt)<=0){e.cd=e.cdm*R(.85,1.2)*D().cd*(e.elite?.8:1);volley(e)}}}
 if(!e.land&&!e.hid&&d<e.r+2.4&&!blind&&e.ai!=='bite'&&e.ai!=='leap')bump(e,nx,nz,d)}
S.lanes=[];S.beams=[];
function bump(e,nx,nz,d){const sp=hyp(ship.vx,ship.vz),ov=e.r+2.4-d;if(!e.boss){e.x-=nx*ov;e.z-=nz*ov;e.vx-=nx*8;e.vz-=nz*8}else{ship.x+=nx*ov*.6;ship.z+=nz*ov*.6}ship.vx+=nx*9;ship.vz+=nz*9;if((e.bT||0)>S.time)return;e.bT=S.time+.8;if(ST.ram&&(sp>ST.spd*.8||ship.boost>0)){dmg(e,ST.ram*ST.dmg*(ship.boost>0?1.8:1));sfx.boom(.5)}else hurt((e.boss?13:5)*e.dm,ship.x,ship.z,e.n)}
function move(e,dt){e.x+=e.vx*dt;e.z+=e.vz*dt;const h=!e.boss&&ground(e.x,e.z,e.r*.5);if(h){e.x+=push.x*h*.7;e.z+=push.z*h*.7;const q=e.vx*push.x+e.vz*push.z;if(q<0){e.vx-=push.x*q;e.vz-=push.z*q}}e.x=clamp(e.x,-EDGE,EDGE);e.z=clamp(e.z,-EDGE,EDGE);const s=hyp(e.vx,e.vz);if(s>1&&!e.lockA){const da=angD(atan2(e.vz,e.vx),e.a);e.roll+=(clamp(da,-.5,.5)-e.roll)*min(1,6*dt);e.a+=da*min(1,(e.boss?2:5)*dt)}}
function serpent(e,dt,d,nx,nz,blind){e.stT-=dt;if(e.stT<=0){e.st=e.st==='down'?'up':'down';e.stT=e.st==='down'?2.1:R(5,7);splash(e.x,e.z,1.3);if(e.st==='up'){const a=R(0,TAU),x=ship.x+cos(a)*20,z=ship.z+sin(a)*20;if(H(x,z)<-2.4){e.x=x;e.z=z;for(const s of e.seg){s.x=x;s.z=z}splash(x,z,1.6)}}}e.hid=e.st==='down';e.ph+=dt*3.2;const w=sin(e.ph)*.8,k=d>18?1:-.2;steer(e,...avoid(e,nx*k-nz*(e.dir*.8+w),nz*k+nx*(e.dir*.8+w)),dt,2.4);move(e,dt);let px=e.x,pz=e.z;for(const s of e.seg){const q=hyp(s.x-px,s.z-pz)||1;if(q>1.65){s.x=px+(s.x-px)/q*1.65;s.z=pz+(s.z-pz)/q*1.65}px=s.x;pz=s.z}if(!e.hid&&!blind&&d<e.rng&&(e.cd-=dt)<=0){e.cd=e.cdm*R(.9,1.2)*D().cd;volley(e)}}
/* something big jumps, lands, and pushes a ring of water outwards */
export const ringWave=(x,z,H0,mx)=>{if(sea.rings.length<4)sea.rings.push({x,z,r:3,h:H0,H:H0,max:mx||42,hit:0})};
function leaper(e,dt,d,nx,nz,blind,B){e.stT-=dt;if(!e.st){e.st='under';e.stT=B?2:R(1.4,3);e.cn=0}
 if(e.st==='under'){e.hid=true;steer(e,...(B?[nx,nz]:avoid(e,nx,nz)),dt,2,d>26?e.sp*1.25:e.sp*.7);move(e,dt);if(Math.random()<dt*9)P('ring',e.x+R(-2,2),0,e.z+R(-2,2),0,0,0,.9,.6,2.4,'#ffffff',.5);if(e.stT<=0&&d<(B?46:30)&&!blind){let tx=ship.x+ship.vx*.7,tz=ship.z+ship.vz*.7;if(H(tx,tz)>-2){tx=e.x;tz=e.z}e.st='wind';e.stT=B?1.15:1.3;e.sx=e.x;e.sz=e.z;e.tx=tx;e.tz=tz;S.shells.push({x:tx,z:tz,r:B?10:6,t:0,T:e.stT+.75,k:'land',e,d:0});sfx.warn()}else if(e.stT<-5)e.stT=1}
 else if(e.st==='wind'){e.hid=true;if(e.stT<=0){e.st='jump';e.stT=.75;e.hid=false;e.a=atan2(e.tz-e.z,e.tx-e.x);splash(e.x,e.z,B?3.4:2);sfx.roar()}}
 else if(e.st==='jump'){const t=1-e.stT/.75;e.x=lerp(e.sx,e.tx,t);e.z=lerp(e.sz,e.tz,t);e.y=sin(t*PI)*(B?15:8);e.pitch=(.5-t)*1.9;if(e.stT<=0){e.y=0;e.pitch=0;splash(e.x,e.z,B?4:2.3);sfx.boom(1);ringWave(e.x,e.z,B?3.6:2.2,B?52:30);if(d<(B?10:6))hurt((B?24:13)*e.dm,e.x,e.z,e.n);e.cn++;if(!calm)S.shake=min(1.4,S.shake+.6);if(B)B(e,1);if(B?e.cn<e.combo:0){e.st='wind';e.stT=.9;e.sx=e.x;e.sz=e.z;e.tx=ship.x+ship.vx*.7;e.tz=ship.z+ship.vz*.7;S.shells.push({x:e.tx,z:e.tz,r:10,t:0,T:1.65,k:'land',e,d:0});e.hid=true}else{e.st='rest';e.stT=B?5.2:3.4;e.cn=0;e.hid=false}}}
 else{e.hid=false;steer(e,-nz*e.dir,nx*e.dir,dt,1,e.sp*.28);move(e,dt);if(B)B(e,0,dt,d);else if(!blind&&d<5.5&&(e.bT||0)<S.time){e.bT=S.time+1;hurt(6*e.dm,e.x,e.z,e.n)}if(e.stT<=0){e.st='under';e.stT=B?1.6:R(2.5,4);splash(e.x,e.z,B?3:1.5)}}}

const every=(e,k,t,dt)=>{e['_'+k]=(e['_'+k]??t*.6)-dt;if(e['_'+k]>0)return false;e['_'+k]+=t*D().cd;return true};
const hold=(e,dt)=>{e.vx=e.vz=0};
export const BRAIN={
 pearl(e,dt,d,nx,nz,bl){e.a+=angD(atan2(nz,nx),e.a)*min(1,4*dt);if(!bl&&d<e.rng&&(e.cd-=dt)<=0){e.cd=e.cdm*R(.9,1.2)*D().cd;volley(e)}},
 lurk(e,dt,d,nx,nz,bl){e.stT-=dt;if(!e.st){e.st='stalk';e.stT=3.4}if(e.st==='stalk'){e.hid=true;steer(e,...avoid(e,nx,nz),dt,1.5,d>30?21:14);move(e,dt);if(Math.random()<dt*8)P(FX.glow,e.x+cos(e.a)*5+R(-.4,.4),.6,e.z+sin(e.a)*5+R(-.4,.4),0,.4,0,.9,1.7,.4,'#8dffe0',.8);if(e.stT<=0&&d<25&&!bl){e.st='wind';e.stT=1.25;e.tx=ship.x+ship.vx*.5;e.tz=ship.z+ship.vz*.5;S.shells.push({x:e.tx,z:e.tz,r:7.6,t:0,T:1.25,k:'land',e,d:0});sfx.roar()}if(S.night<.3){e.dead=1;e.quiet=1;e.sink=9}}
  else if(e.st==='wind'){const q=1-Math.pow(.02,dt);e.x+=(e.tx-e.x)*q;e.z+=(e.tz-e.z)*q;if(e.stT<=0){e.st='up';e.stT=4;e.hid=false;splash(e.x,e.z,3);ringWave(e.x,e.z,2,26);if(d<7.6)hurt(18*e.dm,e.x,e.z,'a Lurker')}}else{steer(e,nx,nz,dt,1,4.6);move(e,dt);if(every(e,'r',1.7,dt)&&!bl)ring(e,12,R(0,1),10,2,6);if(e.stT<=0){e.st='stalk';e.stT=R(3,4.5);splash(e.x,e.z,2)}}},
 leap(e,dt,d,nx,nz,bl){leaper(e,dt,d,nx,nz,bl)},
 /* 1: a barge that turns, and streams that turn with it */
 toll(e,dt,d,nx,nz,bl){const q=e.hp/e.max;e.a+=dt*(.32+.2*(1-q));const L=BOSSES[0].at;steer(e,L[0]+cos(S.time*.13)*12-e.x,L[1]+sin(S.time*.13)*9-e.z,dt,.6);e.x+=e.vx*dt;e.z+=e.vz*dt;if(bl)return;e.stT-=dt;if(e.stT<=0){e.st=e.st==='spin'?'fan':'spin';e.stT=e.st==='spin'?5:2.6;e.dir=-e.dir}
  if(e.st==='spin'){if(every(e,'s',q<.5?.2:.24,dt)){e.ph+=e.dir*.15;const n=q<.5?4:3;for(let i=0;i<n;i++){const a=e.ph+i/n*TAU;later(e,i*.07,()=>{iron(e.x+cos(a)*7,e.z+sin(a)*7,a,12,5*e.dm,48,{h:1.8});P(FX.puff,e.x+cos(a)*8,1.8,e.z+sin(a)*8,cos(a)*4,1,sin(a)*4,.8,.5,1.3,'#ece8df',.7)})}sfx.foe()}}else if(every(e,'f',.85,dt)){rip(e,q<.5?8:6,.15,.09,15.5,6);if(q<.35)sweep(e,14,R(0,TAU),11,5,42,.05)}},
 nacre(e,dt,d,nx,nz,bl){const g=S.foes.filter(f=>f.t==='pearl'&&!f.dead).length;e.shut=g>0;if(bl)return;const q=e.hp/e.max;if(e.shut){if(every(e,'m',3,dt)){for(let i=0;i<3;i++)shell(e,ship.x+ship.vx*i*.5+R(-3,3),ship.z+ship.vz*i*.5+R(-3,3),5.6,1.5+i*.25,12,'pearl');sfx.mortar()}return}
  if(!e.open){e.open=1;sweep(e,26,0,12,5,48,.03,PEARL);UI.say('The shield is down','Hit the keep!')}if(every(e,'s',.21,dt)){e.ph+=.13;for(let i=0;i<(q<.5?4:3);i++){const a=e.ph+i/(q<.5?4:3)*TAU;iron(e.x+cos(a)*6,e.z+sin(a)*6,a,12,5*e.dm,50,PEARL);if(q<.6)iron(e.x+cos(-a)*6,e.z+sin(-a)*6,-a+1,10.5,5*e.dm,46,PEARL)}}if(every(e,'r',4.4,dt)){const w=aim(e);sweep(e,34,w+PI,14,6,54,.022,PEARL,.38,w+R(-.7,.7));sfx.boom(.6)}},
 orrery(e,dt,d,nx,nz,bl){const pl=S.foes.filter(f=>f.t==='planet'&&!f.dead).length;e.shut=pl>0&&!e.bare;const q=e.hp/e.max;e.a+=dt*.2;if(bl)return;
  if(e.shut){if(every(e,'r',3.6,dt))gapRing(e,22,R(0,1),10.5,1,5,.4,aim(e)+R(-.6,.6));return}
  if(!e.open){e.open=1;UI.say('The sun is open','Hit it while you can!');S.beams.push({e,off:0,w:1.1,len:58,warn:1.6,life:1e9,spin:.34},{e,off:PI,w:1.1,len:58,warn:1.6,life:1e9,spin:.34})}
  if(every(e,'s',.3,dt)){e.ph+=.21;for(let i=0;i<4;i++){const a=e.ph+i/4*TAU;orb(e.x+cos(a)*3,e.z+sin(a)*3,a,11.5,i%2?1:2,5*e.dm)}}if(every(e,'r',3.8,dt))ring(e,20,R(0,1),13.5,1,5);
  if(q<.5&&!e.again){e.again=1;e.bare=1;planets(e,3);UI.say('New planets','Keep hitting the sun')}},
 planet(e,dt,d,nx,nz,bl){const o=e.o;if(!o||o.dead){kill(e);return}e.oa+=dt*e.os;e.x=o.x+cos(e.oa)*e.or;e.z=o.z+sin(e.oa)*e.or;e.a+=dt;if(!bl&&(e.cd-=dt)<=0){e.cd=(3+e.i*.35)*D().cd;e.i%2?ring(e,8+e.i,e.oa,10.5,e.c,5):fan(e,aim(e),4,.16,14,e.c,5);pop(e,aim(e),'#ffe9b0')}},
 rime(e,dt,d,nx,nz,bl){e.combo=e.hp<e.max*.35?3:e.hp<e.max*.7?2:1;leaper(e,dt,d,nx,nz,bl,(f,land,dd,dist)=>{if(land){ring(f,f.hp<f.max*.5?24:18,R(0,1),12,6,6);later(f,.35,()=>ring(f,16,R(0,1),9.5,2,5))}else if(!bl){if(every(f,'i',.95,dd))fan(f,aim(f),7,.17,14.5,6,6);if(f.hp<f.max*.5&&every(f,'q',.3,dd)){f.ph+=.38;for(let i=0;i<2;i++)orb(f.x,f.z,f.ph+i*PI,10.5,2,5*f.dm)}}});if(e.st!=='jump'&&!e.hid&&d<e.r+2)bump(e,nx,nz,d)},
 root(e,dt,d,nx,nz,bl){const arms=S.foes.filter(f=>f.t==='arm'&&!f.dead).length;e.a+=angD(atan2(nz,nx),e.a)*min(1,2*dt);e.x+=nx*e.sp*dt*(d>20&&e.hid);e.z+=nz*e.sp*dt*(d>20&&e.hid);e.stT-=dt;
  if(e.st!=='up'){e.hid=true;if(arms===0&&e.born>1){e.st='up';e.stT=11;e.hid=false;splash(e.x,e.z,4);sfx.roar();ringWave(e.x,e.z,2.8,40);UI.say('She is up','Hit her now!')}if(Math.random()<dt*5)P('ring',e.x+R(-4,4),0,e.z+R(-4,4),0,0,0,1.1,1,4,'#dfffb0',.4)}
  else{if(!bl){if(every(e,'s',.24,dt)){e.ph+=.17;for(let i=0;i<4;i++){const a=e.ph+i/4*TAU;orb(e.x+cos(a)*4,e.z+sin(a)*4,a,11,4,5*e.dm)}}if(every(e,'r',2.7,dt))fan(e,aim(e),6,.3,8.5,3,6,{home:.8,r:.85,life:7})}if(e.stT<=0){e.st='';e.hid=true;e.born=0;splash(e.x,e.z,3);arms_(e,e.hp<e.max*.5?6:5)}}},
 arm(e,dt,d,nx,nz,bl){const o=e.o;if(!o||o.dead){kill(e);return}e.a=atan2(nz,nx);e.slam=max(0,(e.slam||0)-dt);if(!bl&&(e.cd-=dt)<=0){if(d<17){e.cd=R(3,4)*D().cd;e.slam=1.1;S.shells.push({x:ship.x+ship.vx*.5,z:ship.z+ship.vz*.5,r:5,t:0,T:1.1,k:'slam',d:14*e.dm,fx:e.x,fz:e.z,e});}else{e.cd=R(2.4,3.6)*D().cd;fan(e,aim(e),3,.22,12,4,5)}}if(d>34&&every(e,'mv',3,dt)){const a=R(0,TAU);splash(e.x,e.z,1.4);e.x=ship.x+cos(a)*R(13,20);e.z=ship.z+sin(a)*R(13,20);splash(e.x,e.z,1.6)}},
 furnace(e,dt,d,nx,nz,bl){e.stT-=dt;const q=e.hp/e.max;if(!e.st){e.st='walk';e.stT=7}
  if(e.st==='walk'){e.hard=0;steer(e,nx,nz,dt,.8);move(e,dt);if(!bl){if(every(e,'l',1.9,dt)){const n=q<.5?5:4;for(let i=0;i<n;i++)shell(e,ship.x+ship.vx*(.4+i*.3)+R(-6,6),ship.z+ship.vz*(.4+i*.3)+R(-6,6),5.4,1.5+i*.12,13,'lava');sfx.mortar()}if(every(e,'f',1.5,dt)){const a=aim(e);fan({x:e.x+cos(e.a)*12,z:e.z+sin(e.a)*12,r:1,dm:e.dm},a,6,.17,14,7,6)}}if(e.stT<=0){e.st='wind';e.stT=1.5;e.hard=1;e.ga=aim(e,.4);S.lanes.push({x:e.x,z:e.z,a:e.ga,len:62,w:10,t:0,T:1.5});sfx.roar()}}
  else if(e.st==='wind'){e.vx*=.9;e.vz*=.9;e.a+=dt*7;if(e.stT<=0){e.st='spin';e.stT=1.7;e.vx=cos(e.ga)*36;e.vz=sin(e.ga)*36}}
  else if(e.st==='spin'){e.lockA=1;e.a+=dt*15;e.x+=e.vx*dt;e.z+=e.vz*dt;if(every(e,'o',.3,dt))ring(e,9,e.a,11,0,5);if(e.stT<=0){e.lockA=0;e.cn=(e.cn||0)+1;if(q<.55&&e.cn%2){e.st='wind';e.stT=1.1;e.ga=aim(e,.4);S.lanes.push({x:e.x,z:e.z,a:e.ga,len:62,w:10,t:0,T:1.1})}else{e.st='erupt';e.stT=3.2;e.vx=e.vz=0;e.hard=0;UI.say('He is dizzy','Hit him now!')}}}
  else{if(every(e,'e',.62,dt)){e.ph+=.16;gapRing(e,28,e.ph,12.5,7,5,.34,aim(e)+R(-.8,.8));boom(e.x+R(-2,2),e.z+R(-2,2),.8,8)}if(e.stT<=0){e.st='walk';e.stT=R(6,8)}}if(d<e.r+2.2&&!bl)bump(e,nx,nz,d)},
 magpie(e,dt,d,nx,nz,bl){e.stT-=dt;const q=e.hp/e.max;if(!e.st){e.st='circle';e.stT=4}
  if(e.st==='circle'){const w=d>21?1:-.4;steer(e,nx*w-nz*e.dir*.8,nz*w+nx*e.dir*.8,dt,1.8);move(e,dt);if(!bl&&every(e,'b',1.9,dt)){const a=aim(e),n=cnt(9),b=e.a+(sin(angD(a,e.a))>0?1:-1)*PI/2,aa=b+clamp(angD(a,b),-.6,.6);for(let i=0;i<n;i++)later(e,i*.08,()=>cannon(e,aa+(i-(n-1)/2)*.035,lerp(5,-5,i/(n-1||1)),17,6))}if(q<.6&&!bl&&every(e,'r',3.4,dt))sweep(e,18,R(0,TAU),12.5,5,44,.04);if(e.stT<=0){e.st='wind';e.stT=.95;e.cn=q<.35?3:q<.65?2:1;e.ga=aim(e,.5);S.lanes.push({x:e.x,z:e.z,a:e.ga,len:54,w:4.4,t:0,T:.95});sfx.warn()}}
  else if(e.st==='wind'){steer(e,0,0,dt,4,0);move(e,dt);e.a+=angD(e.ga,e.a)*min(1,9*dt);if(e.stT<=0){e.st='dash';e.stT=.78;e.lockA=1;sfx.boost()}}
  else if(e.st==='dash'){e.x+=cos(e.ga)*66*dt;e.z+=sin(e.ga)*66*dt;e.vx=cos(e.ga)*16;e.vz=sin(e.ga)*16;smoke(e.x,1.2,e.z,0,0,1.2,'#fff',1);if(every(e,'t',.13,dt)){iron(e.x,e.z,e.ga+PI/2,9,5*e.dm,24);iron(e.x,e.z,e.ga-PI/2,9,5*e.dm,24)}if(e.stT<=0){e.lockA=0;if(--e.cn>0){e.st='wind';e.stT=.8;e.ga=aim(e,.45);S.lanes.push({x:e.x,z:e.z,a:e.ga,len:54,w:4.4,t:0,T:.8});sfx.warn()}else{e.st='circle';e.stT=R(4.5,6);e.dir=-e.dir}}}
  if(d<e.r+2.4&&!bl)bump(e,nx,nz,d)},
 tide(e,dt,d,nx,nz,bl){e.stT-=dt;const q=e.hp/e.max,ph=q<.34?2:q<.68?1:0;if(!e.st){e.st='broad';e.stT=7}
  if(e.st==='gone'){e.hid=true;if(e.stT<=0){const a=R(0,TAU);e.x=ship.x+cos(a)*26;e.z=ship.z+sin(a)*26;e.hid=false;e.st=pick(['broad','wall','bolts']);e.stT=7;smoke(e.x,2,e.z,0,0,3,'#a5ffe9',8,1.4);sfx.thunder();S.flash=.7;for(let i=0;i<ph;i++)mkFoe('ghost',e.x+R(-14,14),e.z+R(-14,14),{sea:7,gold:0})}return}
  const w=d>27?1:-.3;steer(e,nx*w-nz*e.dir*.7,nz*w+nx*e.dir*.7,dt,1);move(e,dt);if(bl)return;
  if(e.st==='broad'){if(every(e,'b',1.55-.2*ph,dt)){const a=aim(e),n=cnt(12+ph*2),b=e.a+(sin(angD(a,e.a))>0?1:-1)*PI/2,aa=b+clamp(angD(a,b),-.7,.7);const g=R(.2,.8);for(let i=0;i<n;i++){if(abs(i/n-g)<.1)continue;const u=lerp(-9,9,i/(n-1||1));orb(e.x+cos(e.a)*u,e.z+sin(e.a)*u,aa+(i-(n-1)/2)*.02,14,2,6*e.dm)}pop(e,aa,'#a5ffe9');sfx.gun()}}
  else if(e.st==='wall'){if(every(e,'w',1.7-.2*ph,dt)){const a=aim(e,0),n=cnt(24),g=R(-9,9);for(let i=0;i<n;i++){const u=lerp(-32,32,i/(n-1));if(abs(u-g)<5.2)continue;orb(ship.x-cos(a)*46-sin(a)*u,ship.z-sin(a)*46+cos(a)*u,a,13.5,3,6*e.dm,{life:8})}sfx.whoosh()}}
  else{if(every(e,'z',.42-.06*ph,dt))shell(e,ship.x+ship.vx*R(0,1.4)+R(-7,7),ship.z+ship.vz*R(0,1.4)+R(-7,7),4.6,1.15,14,'zap');if(every(e,'f',1.8,dt))fan(e,aim(e),5,.2,13,2,5)}
  if(ph===2&&every(e,'s',.3,dt)){e.ph+=.2;for(let i=0;i<3;i++){const a=e.ph+i/3*TAU;orb(e.x+cos(a)*6,e.z+sin(a)*6,a,11,2,5*e.dm)}}
  if(e.stT<=0){e.st='gone';e.stT=1.5;smoke(e.x,2,e.z,0,0,3,'#a5ffe9',8,1.4);splash(e.x,e.z,3)}}};
function planets(o,n){const c=[1,5,2,0,4];for(let i=0;i<n;i++){const r=13+i*5;const f=mkFoe('planet',o.x+r,o.z,{sea:2,o,or:r,oa:i*2.1,os:.95*Math.pow(13/r,1.5)*(i%2?1:1),i,c:c[i],size:[.8,1,1.1,.9,1.5][i]});f.dm=o.dm}}
function arms_(o,n){for(let i=0;i<n;i++){const a=i/n*TAU+R(0,.6),r=R(12,19),f=mkFoe('arm',ship.x+cos(a)*r,ship.z+sin(a)*r,{sea:4,o});f.dm=o.dm;splash(f.x,f.z,1.6)}}
/* ===== bosses come and go ===== */
export function startBoss(i){const b=BOSSES[i];S.boss={i,t:0};S.foes=S.foes.filter(f=>f.land||f.keep);S.orbs.length=0;const e=S.boss.e=mkFoe(b.k,b.at[0],b.at[1],{sea:[0,1,2,3,4,5,6,7][i]});e.dm=[.9,1.05,1.15,1.3,1.5,1.7,1.9,2.1][i];if(i===1)for(let k=0;k<4;k++){const a=k/4*TAU+PI/4;mkFoe('pearl',e.x+cos(a)*15,e.z+sin(a)*15,{sea:1,o:e}).dm=e.dm}if(i===2)planets(e,5);if(i===4){e.hid=true;arms_(e,5)}sfx.roar();sfx.bell(i);UI.say(FOES[b.k].n,b.tip,6);UI.hud();return e}
export function endBoss(){S.boss=null;S.beams=[];S.lanes=[];S.foes=S.foes.filter(f=>!f.boss&&!f.part);UI.hud()}

/* ===== every shot, shell, mine and mark moves on ===== */
export function shotsTick(dt){
 for(const q of S.queue)q.t-=dt;const go=S.queue.filter(q=>q.t<=0);S.queue=S.queue.filter(q=>q.t>0);for(const q of go)if(!q.e||(!q.e.dead&&!q.e.hid&&q.e.held<=0))q.f();
 for(const s of S.shots){if(s.home){const f=near(s.x,s.z,46);if(f){const a=atan2(s.vz,s.vx),v=min(46,hyp(s.vx,s.vz)+42*dt),b=a+clamp(angD(atan2(f.z-s.z,f.x-s.x),a),-5.5*dt,5.5*dt);s.vx=cos(b)*v;s.vz=sin(b)*v}if(Math.random()<dt*34)P(FX.puff,s.x,1.6,s.z,0,.6,0,.5,.3,.8,'#f0ece4',.6)}
  s.x+=s.vx*dt;s.z+=s.vz*dt;s.life-=dt;let down=0;if(s.T){s.t+=dt;const u=min(1,s.t/s.T);s.y=arcY(s,u);s.vy=(4*s.h*(1-2*u)-1.5)/s.T;down=u>=1}else if(s.life<=0)continue
  for(const f of S.foes){if(f.dead||f.hid||(s.hit&&s.hit.includes(f.id))||s.T&&s.y>(f.boss||f.t==='planet'?9:4.6))continue;const w=f.r+s.r+(down?.8:0);let dx=f.x-s.x,dz=f.z-s.z;if(f.a!==undefined&&!f.boss&&!f.land&&f.r>2.8&&!f.beast){/* ships are long, not round */const c=cos(f.a),n=sin(f.a),u=clamp(-(dx*c+dz*n),-f.r*.8,f.r*.8);dx+=c*u;dz+=n*u}if(dx*dx+dz*dz>w*w*(f.r>2.8&&!f.boss?.5:1))continue;dmg(f,s.d);sparks(s.x,s.z,3,'#ffd08a');if(s.burn)f.burn=max(f.burn||0,2);if(ST.burn)f.burn=max(f.burn||0,1.2);(s.hit||(s.hit=[])).push(f.id);if(s.p--<=0){s.life=0;break}}
  if(s.life<=0)continue;const g=H(s.x,s.z);if(g>(s.T?max(.1,s.y-.6):3.4)){s.life=0;P(FX.puff,s.x,g+.4,s.z,0,1,0,.6,.6,1.6,'#c9b89a',.8)}
  /* a ball with some go left in it skips off the water and flies on */
  else if(down){splash(s.x,s.z,s.k===2?.25:.5);if(s.p>0&&(s.b||0)<2){s.p--;s.b=(s.b||0)+1;s.t=0;s.T*=.5;s.h*=.3;s.y0=.2}else s.life=0}}
 S.shots=S.shots.filter(s=>s.life>0);
 /* enemy shots. near misses fill the bell */
 const k=slow()*D().bs,core=1.5*D().core,gr=core+2.3,alive=!S.dead;for(const o of S.orbs){o.t+=dt*k;if(o.home&&o.t<3){const a=atan2(o.vz,o.vx),v=hyp(o.vx,o.vz),b=a+clamp(angD(atan2(ship.z-o.z,ship.x-o.x),a),-o.home*dt*k,o.home*dt*k);o.vx=cos(b)*v;o.vz=sin(b)*v}const w=o.wob?sin(o.t*4)*3:0,l=o.wob?hyp(o.vx,o.vz):1;o.x+=(o.vx-(o.wob?o.vz/l*w:0))*dt*k;o.z+=(o.vz+(o.wob?o.vx/l*w:0))*dt*k;if(o.t>o.life){o.dead=1;if(o.iron&&H(o.x,o.z)<.2)splash(o.x,o.z,.42);continue}if(o.iron){const u=o.t/o.life;o.y=arcY(o,u);o.vy=(4*o.h*(1-2*u)-1.5)/o.life}
  if(alive&&!(o.y>4.2)){const dx=o.x-ship.x,dz=o.z-ship.z,c=cos(ship.a),n=sin(ship.a),u=clamp(dx*c+dz*n,-1.7,1.7),d=hyp(dx-c*u,dz-n*u);if(d<core*.62+o.r*.7){o.dead=1;if(ship.shield>0)sparks(o.x,o.z,4,'#ffb7c8');else hurt(o.d,o.x,o.z)}else if(d<gr&&!o.gz){o.gz=1;ship.bellCd=max(0,ship.bellCd-.22);S.graze=(S.graze||0)+1;P(o.iron?FX.drop:FX.star,o.x,1.6,o.z,0,2,0,.3,o.iron?.35:.7,.2,'#ffffff',.9)}}
  if(o.t>.3&&((o.i=(o.i||0)+1)&3)===0&&H(o.x,o.z)>4.5)o.dead=1}
 S.orbs=S.orbs.filter(o=>!o.dead);
 for(const s of S.shells){s.t+=dt*(s.mine?1:slow());if(s.t<s.T||s.k==='land'){if(s.k==='land'&&s.t>s.T)s.dead=1;continue}s.dead=1;
  if(s.mine){boom(s.x,s.z,s.r/6);sfx.boom(.6);for(const f of S.foes)if(!f.dead&&!f.hid&&hyp(f.x-s.x,f.z-s.z)<s.r+f.r*.7)dmg(f,s.d)}
  else{if(s.k==='zap'){S.zaps.push({x0:s.x+R(-6,6),y0:40,z0:s.z-14,x1:s.x,y1:0,z1:s.z,t:0,seed:R(0,99),big:1});flashAt(s.x,3,s.z,24,'#bfeaff',3);sparks(s.x,s.z,8,'#bfeaff');sfx.zap();S.flash=max(S.flash,.18)}else if(s.k==='slam'){splash(s.x,s.z,2);sfx.boom(.5)}else{boom(s.x,s.z,s.r/7);splash(s.x,s.z,1);sfx.boom(.5)}if(hyp(s.x-ship.x,s.z-ship.z)<s.r+.6)hurt(s.d,s.x,s.z)}}
 S.shells=S.shells.filter(s=>!s.dead);
 for(const m of S.mines){m.t+=dt;if(m.t>26)m.dead=1;if(m.t>.7&&dS(m)<4.2&&!S.dead){m.dead=1;boom(m.x,m.z,.9);sfx.boom(.7);hurt(m.d,m.x,m.z,'a mine')}}S.mines=S.mines.filter(m=>!m.dead);
 for(const g of S.kegs){g.t+=dt;let hit=g.t>13;if(g.t>.35&&S.foes.some(f=>!f.dead&&!f.hid&&hyp(f.x-g.x,f.z-g.z)<f.r+2.1))hit=true;if(hit){g.dead=1;boom(g.x,g.z,g.r/6);sfx.boom(.7);for(const f of S.foes)if(!f.dead&&!f.hid&&hyp(f.x-g.x,f.z-g.z)<g.r+f.r*.7)dmg(f,g.d);if(g.b)for(let i=0;i<6;i++){const a=i/6*TAU;S.shells.push({x:g.x+cos(a)*8,z:g.z+sin(a)*8,r:4,t:0,T:.4+i*.05,mine:1,d:g.d*.5,k:'bomb',fx:g.x,fz:g.z})}}}S.kegs=S.kegs.filter(m=>!m.dead);
 for(const l of S.lanes)l.t+=dt*slow();S.lanes=S.lanes.filter(l=>l.t<l.T);
 for(const b of S.beams){b.t=(b.t||0)+dt*slow();b.off+=b.spin*dt*slow();if(b.e.dead)b.dead=1;b.x=b.e.x;b.z=b.e.z;b.a=b.off;b.hot=b.t%9>b.warn&&b.t%9<7;if(b.hot&&!S.dead){const dx=ship.x-b.x,dz=ship.z-b.z,al=dx*cos(b.a)+dz*sin(b.a);if(al>0&&al<b.len&&abs(-dx*sin(b.a)+dz*cos(b.a))<b.w+1.1)hurt(8*b.e.dm,ship.x,ship.z,'the Orrery')}}S.beams=S.beams.filter(b=>!b.dead);
 for(const z of S.zaps)z.t+=dt;S.zaps=S.zaps.filter(z=>z.t<.26);for(const n of S.nums)n.life+=dt;S.nums=S.nums.filter(n=>n.life<(n.big?1.8:1));for(const f of flashes)f.t+=dt*5;while(flashes.length&&flashes[0].t>1)flashes.shift();
 for(const p of S.parts){p.t+=dt;const q=Math.exp(-p.drag*dt);p.vx*=q;p.vz*=q;p.vy=p.vy*(p.g?1:q)-p.g*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;if(p.spin)p.rot+=p.spin*dt;if(p.y<0&&p.g)p.t=p.life}S.parts=S.parts.filter(p=>p.t<p.life);
 for(const f of S.foes)if(f.dead&&f.sink>2.6)f.gone=1;S.foes=S.foes.filter(f=>!f.gone)}
