/* The voyage: sailing, quests, what floats past, what the sea does to you, and the endless storm run */
import{PI,TAU,hyp,cos,sin,atan2,abs,min,max,clamp,lerp,smooth,R,pick,angD,rng,calm,money}from'./util.js';
import{H,ground,push,seaAt,sea,PORTS,LAMPS,SIGHTS,SEAS,DEEP,RIFT,HALF,EDGE,openNear,waveH,ampAt,weights,ISLES}from'./world.js';
import{FOES,ZONE,BOSSES,BELLS,STORY,SIDE,STORMS,CREW,TREASURE,MERMAIDS,SIGHTINGS,JOBNAMES,CARGO,TIPS,FOLK,WEAPONS,PERKS,YARD,SLOTS,DIFF}from'./data.js';
import{G,setG,S,ST,ship,D,dS,addGold,UI,save,restat,fresh,clearSea,fog,FN,fogIn,prefs,savePrefs,xpNeed}from'./state.js';
import*as C from'./combat.js';import{sfx}from'./audio.js';import{FX}from'./shade.js';
const{P,splash,smoke,boom,num,hurt,heal,xp,mkFoe,ringWave}=C;

/* ===== starting out ===== */
export function begin(g){clearSea();setG(g);fogIn(g.fog);ship.hp=g.hp>0?min(g.hp,ST.hp):ST.hp;Object.assign(ship,{x:g.x,z:g.z,vx:0,vz:0,a:-.6,roll:0,hit:0,inv:2,boost:0,boostCd:0,bellCd:0,shield:0});Object.assign(S,{mode:'story',started:true,dead:0,run:null,win:0,docked:-1,spawnT:4,heat:0,slow:0,ev:null,cloudT:30,rollT:9,spoutT:26,flotT:2,lifeT:3});sea.rollers.length=sea.rings.length=0;S.cam.x=ship.x;S.cam.z=ship.z;S.sea=seaAt(ship.x,ship.z);UI.hud()}
export function beginRun(diff){clearSea();const g=fresh(diff);g.main.c=99;g.bells=[0,1,2,3,4,5,6];g.bell=0;setG(g);fogIn('');Object.assign(ship,{x:206,z:196,vx:0,vz:0,a:-PI/2,inv:2,hp:ST.hp,boostCd:0,bellCd:0,shield:0,boost:0});Object.assign(S,{mode:'run',started:true,dead:0,win:0,docked:-1,heat:0,slow:0,ev:null,cloudT:40,rollT:25,spoutT:50,run:{t:0,kills:0,sea:0,x:206,z:196,w:1,next:1.5,boss:0,bi:0}});sea.rollers.length=sea.rings.length=0;S.cam.x=ship.x;S.cam.z=ship.z;UI.say('Storm run','Hold out as long as you can. The sea gets angrier every minute',5);UI.hud()}

/* ===== sailing ===== */
export function sail(dt,ix,iz){const m=min(1,hyp(ix,iz));for(const k of['boostCd','bellCd','inv','shield'])ship[k]=max(0,ship[k]-dt);S.slow=max(0,S.slow-dt);ship.hit=max(0,ship.hit-dt*3);ship.calm+=dt;ship.kick=(ship.kick||0)*Math.exp(-6*dt);if(S.dead)return;
 const sp=ST.spd*(ship.boost>0?2.25:1);if(ship.boost>0){ship.boost-=dt;const a=m>.2?atan2(iz,ix):ship.boostA;ship.boostA+=angD(a,ship.boostA)*min(1,5*dt);const q=min(1,8*dt);ship.vx+=(cos(ship.boostA)*sp-ship.vx)*q;ship.vz+=(sin(ship.boostA)*sp-ship.vz)*q;if(Math.random()<dt*40)P(FX.drop,ship.x-cos(ship.a)*3,.5,ship.z-sin(ship.a)*3,R(-3,3),R(3,7),R(-3,3),.5,.4,.1,'#ffffff',.9,{g:16})}
 else{const q=min(1,(m>.05?2.7:1.1)*dt);ship.vx+=(ix*sp-ship.vx)*q;ship.vz+=(iz*sp-ship.vz)*q}
 ship.x+=ship.vx*dt;ship.z+=ship.vz*dt;const v=hyp(ship.vx,ship.vz);if(v>1.2){const da=angD(atan2(ship.vz,ship.vx),ship.a);ship.a+=da*min(1,ST.turn*dt);ship.bank=lerp(ship.bank,clamp(da*1.1,-.42,.42),min(1,5*dt))}else ship.bank*=1-min(1,3*dt);
 const g=ground(ship.x,ship.z,1.4);if(g){const into=-(ship.vx*push.x+ship.vz*push.z);ship.x+=push.x*g*.9;ship.z+=push.z*g*.9;if(into>0){ship.vx+=push.x*into*1.25;ship.vz+=push.z*into*1.25;if(into>13&&G.diff!=='easy'&&(S.rockT||0)<S.time){S.rockT=S.time+1.2;hurt(5,ship.x-push.x*2,ship.z-push.z*2,'the rocks')}}}
 const e=EDGE-8;if(abs(ship.x)>e||abs(ship.z)>e){ship.x=clamp(ship.x,-e,e);ship.z=clamp(ship.z,-e,e);if(!S.edge||S.edge<S.time){S.edge=S.time+8;UI.say('The edge of the chart','The wind turns you back')}}
 if(S.run){const dx=ship.x-S.run.x,dz=ship.z-S.run.z,d=hyp(dx,dz);if(d>84){ship.vx-=dx/d*60*dt;ship.vz-=dz/d*60*dt;if(d>90){ship.x=S.run.x+dx/d*90;ship.z=S.run.z+dz/d*90}}}
 if(ship.calm>3.5&&ship.hp<ST.hp)heal(ST.mend*dt*(S.docked>=0?6:1));
 /* tell the chart where you have been */
 if(!S.run){const i=(ship.x+HALF)/(2*HALF)*FN,j=(ship.z+HALF)/(2*HALF)*FN,r=3.2;for(let b=Math.floor(j-r);b<=j+r;b++)for(let a=Math.floor(i-r);a<=i+r;a++)if(a>=0&&b>=0&&a<FN&&b<FN&&hyp(a+.5-i,b+.5-j)<r)fog[b*FN+a]=1}}

/* ===== quests. story chapters, side quests and jobs all use the same kinds of step ===== */
const homeStep=q=>({k:'dock',p:q.p,n:`Go back to ${FOLK[q.who].n} at ${PORTS[q.p].n}`,home:1});
export const sideDef=id=>SIDE.find(q=>q.id===id);
export function active(){const L=[];if(S.run)return L;const m=G.main;if(m.c<STORY.length)L.push({key:'main',kind:'Main quest',t:STORY[m.c].t,steps:STORY[m.c].steps,q:m,sea:STORY[m.c].sea});if(G.main.c===0&&G.main.s<4)return L;for(const id in G.side){const q=sideDef(id);if(!q._s)q._s=[...q.steps,homeStep(q)];L.push({key:'side:'+id,kind:'Side quest',t:q.t,steps:q._s,q:G.side[id],sea:PORTS[q.p].sea,def:q})}if(G.job)L.push({key:'job',kind:'Job',t:G.job.t,steps:G.job.steps,q:G.job,sea:G.job.sea});return L}
const fixed=new Map();const spot=(x,z)=>{const k=x+','+z;let v=fixed.get(k);if(!v)fixed.set(k,v=openNear(x,z,4));return v};export{spot};
const stepOf=a=>a.steps[a.q.s];
export function goal(a){const st=stepOf(a),q=a.q.st||(a.q.st={});if(!st)return null;const o={n:st.n,key:a.key,kind:a.kind,t:a.t};let p=null;switch(st.k){
 case'loot':{const l=S.loot.filter(l=>l.q===a.key).sort((x,y)=>dS(x)-dS(y))[0];p=l?[l.x,l.z]:st.at;o.sub=`${q.n||0} of ${st.num}`;break}
 case'sink':{const L=st.foes.map((f,i)=>({f,i})).filter(e=>!(q.got||[]).includes(e.i)).map(e=>{const live=S.foes.find(f=>f.q===a.key&&f.qi===e.i&&!f.dead);return live?[live.x,live.z]:spot(e.f[1],e.f[2])}).sort((x,y)=>hyp(x[0]-ship.x,x[1]-ship.z)-hyp(y[0]-ship.x,y[1]-ship.z));p=L[0];if(st.foes.length>1)o.sub=`${(q.got||[]).length} of ${st.foes.length}`;break}
 case'hunt':o.sub=`${q.n||0} of ${st.num}`;break;
 case'dock':case'buy':p=[PORTS[st.p].dx,PORTS[st.p].dz];break;
 case'visit':{const L=st.pts.map((c,i)=>({c:spot(c[0],c[1]),i})).filter(e=>!(q.got||[]).includes(e.i)).sort((x,y)=>hyp(x.c[0]-ship.x,x.c[1]-ship.z)-hyp(y.c[0]-ship.x,y.c[1]-ship.z));p=L[0]&&L[0].c;if(st.pts.length>1)o.sub=`${(q.got||[]).length} of ${st.pts.length}`;if(st.time){o.bar=clamp((q.t??st.time)/st.time,0,1);o.sub=Math.ceil(q.t??st.time)+' seconds left'}if(st.hits)o.sub=`${Math.max(0,st.hits-(q.h||0))} knocks left`;break}
 case'race':p=spot(...st.pts[min(st.pts.length-1,q.n||0)]);if(q.n){o.bar=clamp(q.t/st.time,0,1);o.sub=`Buoy ${q.n+1} of ${st.pts.length}, ${Math.ceil(q.t)} seconds`}else o.sub='Sail to the first buoy to start';break;
 case'storm':p=st.at;if(S.ev&&S.ev.key===a.key){o.bar=clamp(1-S.ev.t/S.ev.T,0,1);o.sub='Hold out';p=null}break;
 case'boss':p=BOSSES[st.i].at;if(S.boss)p=null;break;
 case'whale':{const w=whaleAt();p=[w.x,w.z];o.bar=clamp((q.n||0)/st.need,0,1);o.sub='Stay close';break}}
 if(p){o.x=p[0];o.z=p[1]}return o}
/* what the gold arrow points at */
export function tracked(){if(S.run)return null;if(G.way)return{n:G.way.n,x:G.way.x,z:G.way.z,key:'way',kind:'Your heading',t:''};if(G.track.startsWith('map:')){const i=+G.track.slice(4);if(G.maps.includes(i)&&!G.dug.includes(i)){const c=spot(...TREASURE[i]);return{n:'Dig up the treasure',x:c[0],z:c[1],key:G.track,kind:'Treasure map',t:'Treasure'}}G.track='main'}
 const L=active();let a=L.find(q=>q.key===G.track)||L[0];if(!a)return leftover();if(a.key!==G.track)G.track=a.key;return goal(a)}
export const follow=k=>{G.way=null;G.track=k;UI.hud()};
export function heading(n,x,z){G.way={n,x,z};UI.hud()}
/* after the story: the nearest thing left to do */
export function leftover(){const L=[],add=(n,x,z,p=0)=>{const c=spot(x,z);L.push({n,x:c[0],z:c[1],p,key:'left',kind:'Still to do',t:''})};for(const q of SIDE)if(!G.sided.includes(q.id)&&!G.side[q.id])add(`${FOLK[q.who].n} needs help at ${PORTS[q.p].n}`,PORTS[q.p].dx,PORTS[q.p].dz,3);CREW.forEach((c,i)=>{if(!G.crew.includes(i))add('Someone waving from a raft',c[1],c[2],2)});STORMS.forEach((s,i)=>{if(!G.storms[i])add('Ring the storm bell in '+SEAS[s[2]].n,s[0],s[1],1)});SIGHTS.forEach((s,i)=>{if(!G.sights.includes(i))add('Find '+s.n.replace(/^The /,'the '),s.x,s.z+(s.r||0)+12)});return L.sort((a,b)=>hyp(a.x-ship.x,a.z-ship.z)-hyp(b.x-ship.x,b.z-ship.z))[0]||null}
export const sidesAt=p=>SIDE.filter(q=>q.p===p&&!G.side[q.id]&&!G.sided.includes(q.id));
export function takeSide(id){G.side[id]={s:0,st:{}};G.track='side:'+id;G.way=null;sfx.pick();save();UI.hud()}
const talk=l=>{for(const[w,t]of l||[]){UI.talk(w,t);G.log.push([w,t]);if(G.log.length>60)G.log.shift()}};
function next(a){const st=stepOf(a);a.q.s++;a.q.st={};S.circle=null;S.fill=0;talk(st.done);if(st.xp)xp(xpNeed()-G.xp);if(st.cameo)cameo();if(a.q.s>=a.steps.length)finish(a);else{sfx.pick();const n=stepOf(a);if(n&&!st.done)UI.say(a.t,n.n,3)}save();UI.hud()}
function finish(a){sfx.fan();if(a.key==='main'){G.main={c:G.main.c+1,s:0,st:{}};if(G.track==='main')G.way=null;if(G.main.c>=STORY.length)win();else UI.say('Next chapter',STORY[G.main.c].t,4)}
 else if(a.key==='job'){const g=Math.round(G.job.pay*ST.loot);addGold(g);xp(14);UI.say('Job done','You are paid '+money(g),4);G.job=null;G.jobN++;if(G.track==='job')G.track='main'}
 else{const q=a.def;delete G.side[q.id];G.sided.push(q.id);const g=Math.round(q.pay*ST.loot);addGold(g);restat();xp(26);UI.say(FOLK[q.who].n+' pays you '+money(g),`You keep: ${q.keep[0]} (${q.keep[1]})`,6);if(q.lore)UI.talk(q.who,q.lore);if(G.track===a.key)G.track='main'}}
function fail(a,t){a.q.st={};const st=stepOf(a);UI.say('Not this time',t||st.cold||'Have another go',4);sfx.no();/* a timed errand starts again from where you pick the thing up */if(a.key==='main'&&st.time)a.q.s=max(0,a.q.s-1);else if(a.def){delete G.side[a.def.id];if(G.track===a.key)G.track='main'}UI.hud()}
export function questEvent(k,v){for(const a of active()){const st=stepOf(a);if(!st)continue;const q=a.q.st||(a.q.st={});if(k==='dock'&&st.k==='dock'&&st.p===v){next(a);return questEvent('dock',v)}if(k==='buy'&&st.k==='buy')next(a);if(k==='boss'&&st.k==='boss'&&st.i===v)next(a);if(k==='storm'&&st.k==='storm'&&v===a.key)next(a);
 if(k==='kill'){if(st.k==='hunt'&&v.t===st.t){q.n=(q.n||0)+1;if(q.n>=st.num)next(a)}if(v.q===a.key&&st.k==='sink'){(q.got||(q.got=[])).push(v.qi);if(q.got.length>=st.foes.length)next(a)}}if(k==='loot'&&st.k==='loot'&&v===a.key){q.n=(q.n||0)+1;if(q.n>=st.num)next(a)}}}
UI.killed=f=>questEvent('kill',f);
function cameo(){const e=mkFoe('magpie',86,-60,{keep:1,ai:'leave',hid:0,shut:1,sea:0});e.boss=0;e.a=-1.6;S.friends.push({k:'vane',f:e,t:0})}
C.BRAIN.leave=(e,dt)=>{e.vx+=(-3-e.vx)*dt;e.vz+=(-24-e.vz)*dt;e.x+=e.vx*dt;e.z+=e.vz*dt;e.a=atan2(e.vz,e.vx);if(e.born>7){e.dead=1;e.quiet=1;e.sink=9}};
const whaleAt=()=>{const t=S.time*.11;return{x:-60+cos(t)*34,z:250+sin(t*2)*17,a:atan2(cos(t*2)*34,-sin(t)*34)}};export{whaleAt};
function quests(dt){for(const a of active()){const st=stepOf(a);if(!st)continue;const q=a.q.st||(a.q.st={});if(!q.i){q.i=1;if(st.say){talk(st.say);save()}}
 if(st.k==='loot'){if(!S.loot.some(l=>l.q===a.key)&&dS({x:st.at[0],z:st.at[1]})<90)for(let i=q.n||0;i<st.num;i++){const c=spot(st.at[0]+i*7-6,st.at[1]+sin(i*2)*7);S.loot.push({k:'barrel',x:c[0],z:c[1],y:0,vx:0,vy:0,vz:0,t:9,life:1e9,v:8,q:a.key})}}
 if(st.k==='sink')st.foes.forEach((f,i)=>{if((q.got||[]).includes(i)||S.foes.some(e=>e.q===a.key&&e.qi===i))return;const c=st.land?[f[1],f[2]]:spot(f[1],f[2]);if(hyp(c[0]-ship.x,c[1]-ship.z)<78)mkFoe(f[0],c[0],c[1],{q:a.key,qi:i,k:st.k2||1,keep:1,sea:a.sea===8?undefined:a.sea,n:st.name||FOES[f[0]].n,elite:st.elite,land:st.land?1:FOES[f[0]].land})});
 if(st.k==='visit'&&st.time){q.t=(q.t??st.time)-dt;if(q.t<=0){fail(a);continue}if(Math.random()<dt*20)P(FX.fire,ship.x+R(-.6,.6),2.4,ship.z+R(-.6,.6),0,4,0,.5,.8,.2,'#ff8a2c',.9)}
 if(st.k==='visit'&&st.hits){if(q.h0==null)q.h0=S.hits||0;q.h=(S.hits||0)-q.h0;if(q.h>=st.hits){fail(a);continue}}
 if(st.k==='visit'&&st.guard)st.pts.forEach((c,i)=>{const p=spot(...c);if(!(q.g||(q.g=[])).includes(i)&&hyp(p[0]-ship.x,p[1]-ship.z)<46){q.g.push(i);for(let n=0;n<st.guard[1];n++)mkFoe(st.guard[0],p[0]+R(-12,12),p[1]+R(-12,12),{sea:a.sea})}});
 if(st.k==='race'){const i=q.n||0,c=spot(...st.pts[i]);if(i){q.t-=dt;if(q.t<=0){q.n=0;UI.say('Too slow','Back to the first buoy',3);sfx.no()}}if(hyp(c[0]-ship.x,c[1]-ship.z)<9){if(!i)q.t=st.time*({easy:1.4,normal:1.1,hard:1}[G.diff]);q.n=i+1;sfx.pick();num(c[0],c[1],q.n+' of '+st.pts.length,'#ffe39a',1);if(q.n>=st.pts.length)next(a)}}
 if(st.k==='boss'&&!S.boss&&!S.dead){const b=BOSSES[st.i].at;if(hyp(b[0]-ship.x,b[1]-ship.z)<46)C.startBoss(st.i)}
 if(st.k==='storm'&&!S.ev&&hyp(st.at[0]-ship.x,st.at[1]-ship.z)<13)startStorm(st.at[0],st.at[1],st.T,7,a.key)
 if(st.k==='whale'){const w=whaleAt();if(hyp(w.x-ship.x,w.z-ship.z)<21){q.n=(q.n||0)+dt;if(q.n>=st.need)next(a)}}}}

/* ===== circles you wait in ===== */
export function circles(){const L=[];if(S.run||S.boss||S.ev)return L;const add=(o)=>{if(hyp(o.x-ship.x,o.z-ship.z)<150)L.push(o)};
 for(const a of active()){const st=stepOf(a);if(st&&st.k==='visit')st.pts.forEach((c,i)=>{if((a.q.st.got||[]).includes(i))return;const p=spot(...c);add({id:a.key+a.q.s+i,x:p[0],z:p[1],r:9.5,t:st.t??1,n:st.act,tag:st.act,c:'#8dffb0',prop:st.prop,quest:1,go(){const q=a.q.st;(q.got||(q.got=[])).push(i);if(st.lamp!=null){G.lamps.push(st.lamp)}if(st.pts.length>1)num(p[0],p[1],q.got.length+' of '+st.pts.length,'#d8ffe0',1);sfx.pick();if(q.got.length>=st.pts.length)next(a);else save()}})})
  if(st&&st.k==='race'){const i=a.q.st.n||0;st.pts.forEach((c,j)=>{if(j<i)return;const p=spot(...c);add({id:'buoy'+j,x:p[0],z:p[1],r:9,t:99,n:'',tag:j===i?'Buoy '+(j+1):'',c:j===i?'#ffd25e':'#ffffff',prop:'buoy',dim:j!==i,race:1})})}}
 CREW.forEach((c,i)=>{if(G.crew.includes(i)||(G.main.c===0&&G.main.s<4))return;const p=spot(c[1],c[2]);add({id:'crew'+i,x:p[0],z:p[1],r:9,t:1,n:'Hauling them aboard',tag:'Castaway',tip:'raft',c:'#ffe39a',prop:'raft',who:c[0],go(){G.crew.push(i);restat();xp(16);sfx.fan();UI.say(`${FOLK[c[0]].n} joins the crew`,c[4],5);talk([[c[0],c[5]]]);save();UI.hud()}})});
 for(const i of G.maps)if(!G.dug.includes(i)){const p=spot(...TREASURE[i]);add({id:'dig'+i,x:p[0],z:p[1],r:9,t:1.6,n:'Hauling up treasure',tag:'Treasure',c:'#ffd25e',cross:1,go(){G.dug.push(i);const g=Math.round((90+G.main.c*70)*ST.loot);C.coins(p[0],p[1],g*.5);addGold(Math.round(g*.5));xp(18);sfx.fan();const v=G.dug.length;const un=v%2===1&&(v+1)/2<=6?(v+1)/2:0;UI.say('Treasure! '+money(g),un?'New sail colours under the coins. See Ship in the menu':'The chest was heavier than it looked',5);if(un)G.livs=max(G.livs||0,un);if(G.track==='map:'+i)G.track='main';save();UI.hud()}})}
 MERMAIDS.forEach((m,i)=>{if((G.mer[i]||0)>G.time)return;const p=spot(...m);add({id:'mer'+i,x:p[0],z:p[1],r:9,t:1.1,n:'Listening',tag:'Mermaid',tip:'mermaid',c:'#8dffe0',prop:'mermaid',go(){G.mer[i]=G.time+260;heal(ST.hp);ship.bellCd=0;ship.boostCd=0;for(let q=0;q<16;q++){const a=q/16*TAU;P(FX.star,p[0],1,p[1],cos(a)*6,7,sin(a)*6,1,.9,.2,'#8dffe0',1,{g:8})}sfx.ice();UI.say('She sings the planks back together','Hull mended. Boost and bell are ready',4)}})});
 if(G.main.c>0)STORMS.forEach((s,i)=>{if(G.storms[i]&&G.storms[i]>G.time)return;const p=spot(s[0],s[1]);add({id:'storm'+i,x:p[0],z:p[1],r:8,t:1.2,n:'Ringing the storm bell',tag:'Storm bell',tip:'bell',c:'#8dd8ff',prop:'stormbell',go(){sfx.bell(3);startStorm(p[0],p[1],40,s[2],'bell:'+i)}})});
 return L}
function linger(dt){const L=S.circles=circles();let c=null;if(!S.dead)for(const o of L){if(o.race||o.t===99)continue;const d=hyp(o.x-ship.x,o.z-ship.z),keep=S.circle&&S.circle.id===o.id;if(d<o.r*(keep?1.45:1.12)&&(!c||d<c.d)){c=o;o.d=d}if(d<34&&o.tip)tip(o.tip)}if(!c){S.circle=null;S.fill=max(0,S.fill-dt*2);return}if(!S.circle||S.circle.id!==c.id)S.fill=0;S.circle=c;S.fill+=dt/max(.05,c.t);if(S.fill>=1){S.fill=0;S.circle=null;c.go()}}
export function tip(k){if(G.tips[k]||S.win)return;G.tips[k]=1;const t=TIPS[k];if(t)UI.say(t[0],t[1],4)}

/* ===== bullet storms: ring a storm bell and hold out ===== */
export function startStorm(x,z,T,sea_,key){S.ev={x,z,T,t:0,sea:sea_,key,wave:0,next:.6,out:0};S.foes=S.foes.filter(f=>f.land||f.keep);S.orbs.length=0;sfx.thunder();UI.say('Bullet storm',`Hold out for ${T} seconds. Near misses recharge your bell`,4);UI.hud()}
function storm(dt){const e=S.ev;e.t+=dt;S.heat=1;S.storm=min(1,S.storm+dt);const dm={dm:ZONE[e.sea].dm,r:0};if((e.next-=dt)<=0&&e.t<e.T-3){e.wave++;e.next=(5.2-min(1.4,e.wave*.2))*D().cd/ (.7+.3*D().num);const n=Math.round((2+e.wave*.7)*D().num),tab=ZONE[e.sea].tab,a0=R(0,TAU);for(let i=0;i<n;i++){const a=a0+(e.wave%2?i*.22:i/n*TAU),x=e.x+cos(a)*52,z=e.z+sin(a)*52;if(H(x,z)>-2)continue;mkFoe(pick(tab.filter(t=>!FOES[t[0]].beast))[0],x,z,{sea:e.sea,k:.62,gold:1})}}
 /* the storm itself throws curtains of shot, always with a door in them */
 if(e.t>4&&(e.cur=(e.cur??2)-dt)<=0){e.cur=R(3.4,4.6)*D().cd;const k=pick([0,1,2]),n=Math.round(26*D().vol);if(k===0){const a=R(0,TAU),g=R(-14,14);for(let i=0;i<n;i++){const u=lerp(-42,42,i/(n-1));if(abs(u-g)<5.6)continue;C.orb(ship.x-cos(a)*46-sin(a)*u,ship.z-sin(a)*46+cos(a)*u,a,12.5,3,5*dm.dm,{life:8})}}else if(k===1){const g=R(0,TAU);for(let i=0;i<n*1.2;i++){const a=i/(n*1.2)*TAU;if(abs(angD(a,g))<.36)continue;C.orb(ship.x+cos(a)*40,ship.z+sin(a)*40,a+PI,8.5,2,5*dm.dm,{life:4.2})}}else for(let i=0;i<7;i++)S.queue.push({t:i*.22,f:()=>C.shell({x:ship.x,z:ship.z,dm:dm.dm},ship.x+ship.vx*R(0,1.4)+R(-9,9),ship.z+ship.vz*R(0,1.4)+R(-9,9),4.6,1.15,11,'zap')})}
 const d=hyp(ship.x-e.x,ship.z-e.z);e.out=d>58?e.out+dt:max(0,e.out-dt);if(e.out>.4&&!e.warn){e.warn=1;UI.say('Stay inside the storm','Turn back or it will pass you by',3)}if(e.out>5||S.dead){endStorm(false);return}if(d<50)e.warn=0;if(e.t>=e.T)endStorm(true)}
function endStorm(ok){const e=S.ev;S.ev=null;C.clearOrbs(400);S.shells=S.shells.filter(s=>s.mine);for(const f of S.foes)if(!f.land&&!f.keep&&!f.dead){f.quiet=1;ok?C.kill(f):(f.dead=1,f.sink=2.5)}UI.hud();if(!ok){if(!S.dead)UI.say('The storm moved on','Ring the bell again when you are ready',3);return}sfx.fan();const g=Math.round((70+e.sea*55)*ST.loot);if(e.key.startsWith('bell:')){const i=+e.key.slice(5),first=!G.storms[i];G.storms[i]=G.time+400;C.coins(ship.x,ship.z,g);if(first)G.pend++;xp(20);UI.say('You outlasted it',first?`${money(g)} and a free upgrade`:money(g),5)}else{xp(24);questEvent('storm',e.key)}save()}

/* ===== who turns up ===== */
function openSea(r0,r1){for(let k=0;k<26;k++){const a=Math.random()<.6&&hyp(ship.vx,ship.vz)>6?atan2(ship.vz,ship.vx)+R(-1.3,1.3):R(0,TAU),r=R(r0,r1),x=ship.x+cos(a)*r,z=ship.z+sin(a)*r;if(abs(x)>EDGE-14||abs(z)>EDGE-14||H(x,z)>-2.4||PORTS.some(p=>hyp(p.dx-x,p.dz-z)<46))continue;return[x,z]}return null}
/* just past the edge of what you can see, whichever way that is. box: half width, up, down */
function offScreen(){const v=S.view||{w:34,u:92,d:48};for(let k=0;k<26;k++){const a=Math.random()<.5&&hyp(ship.vx,ship.vz)>6?atan2(ship.vz,ship.vx)+R(-1.4,1.4):R(0,TAU),c=cos(a),s=sin(a),e=v.r?v.r:min(v.w/max(.01,abs(c)),(s<0?v.u:v.d)/max(.01,abs(s))),d=e+R(5,24),x=S.cam.x+c*d,z=S.cam.z+s*d;if(abs(x)>EDGE-14||abs(z)>EDGE-14||H(x,z)>-2.4||PORTS.some(p=>hyp(p.dx-x,p.dz-z)<46))continue;return[x,z]}return null}
function spawner(dt){if((S.spawnT-=dt)>0)return;S.spawnT=R(.8,1.7)/D().num;if(S.boss||S.ev||S.dead||S.win||(G.main.c===0&&G.main.s<2))return;const safe=PORTS.some(p=>dS({x:p.dx,z:p.dz})<40);if(safe)return;const zi=S.sea===RIFT&&G.won?7:S.sea,zn=ZONE[zi],dark=S.night>.5,live=S.foes.filter(f=>!f.land&&!f.dead&&!f.keep).length,cap=Math.round((zn.cap+(dark?2:0))*D().num);
 if(zi===DEEP){zn.hp=1.5+G.main.c*.62;zn.dm=1.2+G.main.c*.16}
 if(dark&&zi===DEEP&&!S.foes.some(f=>f.t==='lurker')&&G.time>(G.lurk||0)){const p=openSea(48,60);if(p&&H(...p)<-9){mkFoe('lurker',...p);G.lurk=G.time+R(240,320);tip('lurker');return}}
 if(live>=cap)return;const p=offScreen();if(!p)return;
 if(G.time>(G.gal||200)&&G.main.c>0){G.gal=G.time+R(320,520);mkFoe('galleon',...p);mkFoe(zi?'brig':'cutter',p[0]+6,p[1],{});UI.say('Treasure galleon','Loaded with gold and running. Catch her!',4);return}
 let s=0;for(const t of zn.tab)s+=t[1];s*=Math.random();let k=zn.tab[0][0];for(const t of zn.tab){s-=t[1];if(s<=0){k=t[0];break}}
 if(!FOES[k].beast&&G.lvl>3&&Math.random()<.10&&!S.foes.some(f=>f.elite&&!f.dead)){mkFoe(k,...p,{elite:1,k:2.4});return}
 const n=k==='shark'?3:/cutter|gunboat|fireship|clock/.test(k)?1+(Math.random()<.55)+(Math.random()<.25+G.main.c*.05):Math.random()<.15+G.main.c*.04?2:1;for(let i=0;i<min(n,cap-live+1);i++){const x=p[0]+i*5,z=p[1]+(i%2)*5;if(H(x,z)<-2)mkFoe(k,x,z)}}
/* the endless run: one long climb */
function runTick(dt){const r=S.run;r.t+=dt;r.sea=min(7,Math.floor(r.t/52));S.sea=8;S.heat=max(S.heat,.5);if(S.boss){if((r.bt=(r.bt||0)+dt)>75)r.bt=0;return}
 if(r.t>r.boss+120&&r.t>100){r.boss=r.t;const i=[0,6,3,5,7][r.bi%5];r.bi++;const b=BOSSES[i];const at=b.at;b.at=[r.x+(ship.x>r.x?-38:38),r.z];const e=C.startBoss(i);b.at=at;e.hp=e.max=(90+r.t*2.1)*D().hp;e.dm=1+r.t/260;e.run=1;return}
 if((r.next-=dt)>0)return;const live=S.foes.filter(f=>!f.dead).length;if(live>16*D().num){r.next=1;return}r.w++;r.next=max(1.6,3.9-r.t/80)*D().cd;const tab=ZONE[r.sea].tab.filter(t=>FOES[t[0]].ai!=='serpent'),n=Math.round((2.6+min(6,r.t/45))*D().num),a0=R(0,TAU),k=pick(tab)[0],form=r.w%4;for(let i=0;i<n;i++){const a=form===0?a0+i/n*TAU:a0+(i-(n-1)/2)*.14,d=form===2?56+i*4:58;const x=ship.x+cos(a)*d,z=ship.z+sin(a)*d;if(hyp(x-r.x,z-r.z)<118&&H(x,z)<-2)mkFoe(form===3?pick(tab)[0]:k,x,z,{sea:r.sea,k:.7+r.t/900,gold:1,elite:r.w%9===0&&i===0?1:0})}
 if(r.w%5===0){const a=R(0,TAU),g=R(-14,14),m=Math.round(26*D().vol);for(let i=0;i<m;i++){const u=lerp(-42,42,i/(m-1));if(abs(u-g)<6)continue;C.orb(ship.x-cos(a)*48-sin(a)*u,ship.z-sin(a)*48+cos(a)*u,a,12.5,3,5*(1+r.t/300),{life:8})}}
 if(r.w%7===0)S.loot.push(C.lootAt('crate',ship.x+R(-24,24),ship.z+R(-24,24),0))}

/* ===== the sea's own tricks ===== */
const deepish=()=>ampAt(ship.x,ship.z)>.48;
function addRoll(b,off,v,H0,len,side=0){const dx=cos(b),dz=sin(b);sea.rollers.push({x:ship.x-dx*(96+off)+ship.vx*2-dz*side,z:ship.z-dz*(96+off)+ship.vz*2+dx*side,dx,dz,v,H:H0,h:0,len,t:0,life:11+off/v})}
function hazards(dt){
 if((S.rollT-=dt)<=0){S.rollT=R(13,20);if(deepish()&&!sea.rollers.length&&S.docked<0&&(G.main.c>0||S.run)){const b=atan2(ship.vz,ship.vx)+(Math.random()<.5?PI/2:PI)+R(-.5,.5),v=R(16,20),u=Math.random(),H0=G.diff==='easy'?2.6:3.4;tip('roll');sfx.warn();if(u<.45)addRoll(b,0,v,H0,48);else if(u<.75){addRoll(b,0,v,H0*.8,48);addRoll(b,26,v,H0*1.1,48)}else{addRoll(b,0,v,H0,48);addRoll(b+1.3,18,v,H0,48)}S.roll=2.6}}
 S.roll=max(0,(S.roll||0)-dt);
 for(const r of sea.rollers){r.t+=dt;r.x+=r.dx*r.v*dt;r.z+=r.dz*r.v*dt;if(H(r.x,r.z)>-4.6)r.out=(r.out||0)+dt;r.h=r.H*smooth(0,2,r.t)*(1-smooth(r.life-2.5,r.life,r.t))*(1-smooth(0,1.5,r.out||0));const s=(ship.x-r.x)*r.dx+(ship.z-r.z)*r.dz,l=abs(-(ship.x-r.x)*r.dz+(ship.z-r.z)*r.dx);
  if(!r.hit&&abs(s)<3.6&&l<r.len*.8&&r.h>1.7&&!S.dead){r.hit=1;const k=cos(ship.a)*r.dx+sin(ship.a)*r.dz;splash(ship.x,ship.z,1.8);if(k>.55){ship.boost=max(ship.boost,.8);ship.boostA=ship.a;xp(3);num(ship.x,ship.z,'Surfed it!','#bff5e6',1);sfx.boost()}else if(k<-.55||ship.boost>0){ship.vx*=.75;ship.vz*=.75;num(ship.x,ship.z,'Over the top','#e8fff6',1);sfx.whoosh()}else{hurt(9*ZONE[8].dm*(G.sided.includes('comb')?.5:1),ship.x,ship.z,'a big wave');ship.vx+=r.dx*26;ship.vz+=r.dz*26}}
  for(const f of S.foes)if(!f.land&&!f.boss&&!f.hid){const q=(f.x-r.x)*r.dx+(f.z-r.z)*r.dz;if(abs(q)<3){f.vx+=r.dx*50*dt;f.vz+=r.dz*50*dt}}}
 sea.rollers=sea.rollers.filter(r=>r.t<r.life&&(r.out||0)<1.6);
 for(const q of sea.rings){q.r+=21*dt;q.h=q.H*(1-smooth(q.max*.45,q.max,q.r));const dx=ship.x-q.x,dz=ship.z-q.z,d=hyp(dx,dz)||1;if(!q.hit&&!S.dead&&q.h>.9&&abs(d-q.r)<3){q.hit=1;const k=abs(cos(ship.a)*dx/d+sin(ship.a)*dz/d);if(k<.55&&ship.boost<=0&&q.h>1.6)hurt(6*ZONE[max(0,min(8,S.sea))].dm,ship.x,ship.z,'a wave');ship.vx+=dx/d*q.h*5;ship.vz+=dz/d*q.h*5;splash(ship.x,ship.z,1.1)}}sea.rings=sea.rings.filter(q=>q.r<q.max);
 /* waterspouts */
 if((S.spoutT-=dt)<=0){S.spoutT=R(24,38);if((deepish()||S.sea===6)&&(G.main.c>1||S.run)&&S.spouts.length<2&&!S.boss){const p=openSea(44,60);if(p){S.spouts.push({x:p[0],z:p[1],a:atan2(ship.z-p[1],ship.x-p[0]),t:0,life:20});tip('spout')}}}
 for(const w of S.spouts){w.t+=dt;w.a+=sin(w.t*.7)*dt*.6;w.x+=cos(w.a)*5.4*dt;w.z+=sin(w.a)*5.4*dt;w.k=smooth(0,2,w.t)*(1-smooth(w.life-2,w.life,w.t));if(H(w.x,w.z)>-1.4)w.t=max(w.t,w.life-2);const dx=w.x-ship.x,dz=w.z-ship.z,d=hyp(dx,dz)||1;if(d<17&&!S.dead){const f=(1-d/17)*w.k*34*dt;ship.vx+=(dx/d-dz/d*.7)*f;ship.vz+=(dz/d+dx/d*.7)*f;if(d<3.2&&(w.hT||0)<S.time){w.hT=S.time+1.3;hurt(9*ZONE[8].dm,w.x,w.z,'a waterspout');ship.vx-=dx/d*38;ship.vz-=dz/d*38}}}S.spouts=S.spouts.filter(w=>w.t<w.life);
 /* a thunderhead that drifts over */
 if(!S.cloud){if((S.cloudT-=dt)<=0&&!S.boss&&!S.ev&&(G.main.c>1||S.run)&&!PORTS.some(p=>dS({x:p.dx,z:p.dz})<60)){const a=(hyp(ship.vx,ship.vz)>3?atan2(ship.vz,ship.vx):ship.a)+R(-.9,.9);S.cloud={x:ship.x+cos(a)*48,z:ship.z+sin(a)*48,t:0,T:R(20,27),k:0,b:3,w:3};tip('cloud')}}
 else{const c=S.cloud;c.t+=dt;c.k=smooth(0,3,c.t)*(1-smooth(c.T-3,c.T,c.t));const dx=ship.x-c.x,dz=ship.z-c.z,d=hyp(dx,dz)||1;c.x+=dx/d*6.5*dt;c.z+=dz/d*6.5*dt;if(d<34&&!S.dead){if((c.b-=dt)<=0){c.b=R(1.1,2)*D().cd;C.shell({x:c.x,z:c.z,dm:G.sided.includes('kites')?0:ZONE[8].dm},ship.x+ship.vx*R(.3,1.2)+R(-6,6),ship.z+ship.vz*R(.3,1.2)+R(-6,6),4.4,1.25,9,'zap')}if((c.w-=dt)<=0){c.w=R(3,4.4);ringWave(c.x+R(-7,7),c.z+R(-7,7),2,30)}}if(c.t>c.T){S.cloud=null;S.cloudT=R(70,120)}}
 /* the maelstrom */
 {const m=SIGHTS[12],dx=m.x-ship.x,dz=m.z-ship.z,d=hyp(dx,dz)||1;if(d<30&&!S.dead&&S.mode==='story'){tip('whirl');const f=(1-d/30)*46*dt;ship.vx+=(dx/d*.55-dz/d)*f;ship.vz+=(dz/d*.55+dx/d)*f;if(d<4){hurt(7*ZONE[8].dm,m.x,m.z,'the Maelstrom');const a=R(0,TAU);ship.vx=cos(a)*70;ship.vz=sin(a)*70;ship.boost=.5;ship.boostA=a;splash(ship.x,ship.z,2.4)}}}
 const want=max(S.ev?1:0,S.cloud?S.cloud.k*smooth(46,20,0)+S.cloud.k*(1-smooth(20,46,dS(S.cloud))):0,S.sea===RIFT&&!G.won?.75:0,S.boss&&S.boss.i===7?1:0,S.run?.35+.3*sin(S.run.t*.05):0);S.storm+=(want-S.storm)*min(1,dt*.8);S.flash=max(0,S.flash-dt*2.6)}

/* ===== things that float ===== */
function loot(dt){const mg=ST.mag;for(const l of S.loot){l.t+=dt;l.life-=dt;if(l.y>0||l.vy>0){l.vy-=26*dt;l.y=max(0,l.y+l.vy*dt);if(l.y===0&&abs(l.vy)>4){l.vy=-l.vy*.4;if(l.k!=='coin')splash(l.x,l.z,.5)}}l.x+=l.vx*dt;l.z+=l.vz*dt;const q=Math.exp(-(l.y>0?.6:2.6)*dt);l.vx*=q;l.vz*=q;if(H(l.x,l.z)>-1){ground(l.x,l.z);l.x+=push.x*dt*7;l.z+=push.z*dt*7}
  if(S.dead)continue;const d=dS(l),m=l.k==='coin'?mg*1.25:mg*.7;if(d<m&&l.t>.35){const f=70*dt*(1.2-d/m);l.vx+=(ship.x-l.x)/d*f*2.4;l.vz+=(ship.z-l.z)/d*f*2.4}if(l.k!=='coin'&&d<30)tip(l.k);
  if(d<3.6&&l.t>.25){l.life=0;if(l.k==='coin'){const v=max(1,Math.round(l.v));addGold(v);sfx.coin();P(FX.star,l.x,2,l.z,0,6,0,.45,1.1,.2,'#ffe39a',1);num(ship.x,ship.z,'+'+v,'#ffe39a')}
   else if(l.k==='barrel'){if(l.q)questEvent('loot',l.q);const v=Math.round((l.v||R(8,18)*(1+G.main.c*.5))*ST.loot);C.coins(l.x,l.z,v);xp(1);sfx.pick();splash(l.x,l.z,.8)}
   else if(l.k==='crate'){const h=Math.round(ST.hp*.28);heal(h);num(ship.x,ship.z,'+'+h+' hull','#9bf08a',1);sfx.pick();splash(l.x,l.z,.8);for(let i=0;i<8;i++)P(FX.star,ship.x+R(-2,2),1,ship.z+R(-2,2),0,6,0,.7,.7,.2,'#9bf08a',1)}
   else if(l.k==='bottle'){const f=TREASURE.map((t,i)=>i).filter(i=>!G.maps.includes(i));if(f.length){const i=f.sort((a,b)=>hyp(TREASURE[a][0]-ship.x,TREASURE[a][1]-ship.z)-hyp(TREASURE[b][0]-ship.x,TREASURE[b][1]-ship.z))[Math.random()*min(3,f.length)|0];G.maps.push(i);UI.say('A treasure map','The X is on your chart, in '+SEAS[seaAt(...TREASURE[i])].n.replace(/^The/,'the'),4);if(G.main.c>0&&G.track==='main'&&!S.boss)G.track='map:'+i;sfx.fan();UI.hud()}else C.coins(l.x,l.z,60)}}}
 S.loot=S.loot.filter(l=>l.life>0&&(l.q||dS(l)<190));
 if((S.flotT-=dt)<=0&&!S.run){S.flotT=R(5,9);if(S.loot.filter(l=>l.k!=='coin').length<6){const p=openSea(40,90);if(p){const q=Math.random();S.loot.push({k:q<.56?'barrel':q<.88||G.maps.length>G.dug.length+1||G.main.c===0?'crate':'bottle',x:p[0],z:p[1],y:0,vx:0,vy:0,vz:0,t:9,life:120})}}}}
/* ships that wave, and places worth finding */
function sights(dt){for(const f of S.friends)f.t+=dt;S.friends=S.friends.filter(f=>!(f.k==='vane'&&f.f.dead));SIGHTINGS.forEach((s,i)=>{const near=dS({x:s.c[0],z:s.c[1]})<150;let f=S.friends.find(f=>f.i===i);if(near&&!f){f={i,k:s.k,t:R(0,60),x:0,z:0,a:0};S.friends.push(f)}else if(!near&&f)S.friends.splice(S.friends.indexOf(f),1);if(f){const w=2.6/s.r,t=f.t*w,ox=f.x,oz=f.z;let x=s.c[0]+cos(t)*s.r,z=s.c[1]+sin(t)*s.r*.7;if(H(x,z)>-2)[x,z]=spot(Math.round(x),Math.round(z));f.x=ox?lerp(ox,x,min(1,dt*2)):x;f.z=ox?lerp(oz,z,min(1,dt*2)):z;f.a+=angD(atan2(cos(t)*.7,-sin(t)),f.a)*min(1,dt*2);if(dS(f)<15&&!G.ships.includes(i)&&!S.boss&&!S.ev){G.ships.push(i);const g=40+G.main.c*20;addGold(g);xp(8);sfx.pick();UI.say(`${s.n}  +${money(g)}`,s.t,7);save()}}});
 SIGHTS.forEach((s,i)=>{if(G.sights.includes(i)||S.boss||S.ev)return;if(hyp(s.x-ship.x,s.z-ship.z)<(s.r||0)+17){G.sights.push(i);const g=30+G.main.c*15;addGold(g);xp(8);sfx.pick();UI.say(`${s.n}  +${money(g)}`,s.t,6);save()}});
 /* a wave of the hand from the mountain */
 const v=SIGHTS[8];if(hyp(v.x-ship.x,v.z-ship.z)<260&&Math.random()<dt*4)P(FX.puff,v.x+R(-4,4),32,v.z+R(-4,4),R(.5,2.5),4,0,4.5,3,9,Math.random()<.3?'#8a7f86':'#a89ea2',.55,{drag:.2})}

/* ===== docks ===== */
export function dockTick(){let k=-1;if(!S.dead&&!S.run&&!S.boss&&!S.ev)PORTS.forEach((p,i)=>{if(hyp(p.dx-ship.x,p.dz-ship.z)<10.5)k=i});if(k!==S.docked){S.docked=k;UI.hud()}}
export function enterPort(i){G.port=i;if(!G.ports.includes(i))G.ports.push(i);ship.hp=ST.hp;ship.vx=ship.vz=0;S.orbs.length=0;sfx.fan();questEvent('dock',i);save()}
export function travel(i){const p=PORTS[i];clearSea();ship.x=p.dx;ship.z=p.dz;ship.vx=ship.vz=0;ship.a=p.a;S.cam.x=ship.x;S.cam.z=ship.z;S.sea=p.sea;S.docked=i;G.time+=20;G.day=(G.day+.12)%1;G.way=null;sfx.fan();UI.hud()}
export function offers(p){const r=rng(G.jobN*97+p*13+5),z=PORTS[p].sea,o=[],to=(p+1+Math.floor(r()*(PORTS.length-1)))%PORTS.length,d=hyp(PORTS[to].x-PORTS[p].x,PORTS[to].z-PORTS[p].z),c=CARGO[r()*CARGO.length|0];o.push({t:`Deliver ${c}`,d:`To ${PORTS[to].n}`,i:'crate',pay:Math.round(45+d/4+G.main.c*22),steps:[{k:'dock',p:to,n:`Deliver ${c} to ${PORTS[to].n}`}],sea:z});
 const w=JOBNAMES[r()*JOBNAMES.length|0],t=['brig','xebec','clock','frigate','ghost','junk','galleass'][z],a=r()*TAU,q=openNear(PORTS[p].dx+cos(a)*90,PORTS[p].dz+sin(a)*90,6);o.push({t:`Sink ${w}`,d:`A ${FOES[t].n.toLowerCase()} captain nearby`,i:'skull',pay:80+z*85,steps:[{k:'sink',n:`Sink ${w}`,foes:[[t,Math.round(q[0]),Math.round(q[1])]],k2:2.6,elite:1,name:w}],sea:z});
 const h=ZONE[z].tab[Math.floor(r()*3)][0],n=h==='shark'?8:FOES[h].hp>12?3:5;o.push({t:`Sink ${n} ${FOES[h].n.toLowerCase()}s`,d:`Common in ${SEAS[z].n.replace(/^The/,'the')}`,i:'cannon',pay:Math.round(n*FOES[h].gold*2.2+40+z*34),steps:[{k:'hunt',t:h,num:n,n:`Sink ${FOES[h].n.toLowerCase()}s`}],sea:z});return o}
export function takeJob(o){G.job=Object.assign({s:0,st:{}},JSON.parse(JSON.stringify(o)));G.track='job';G.way=null;sfx.pick();save();UI.hud()}
export function buyYard(k){const y=YARD[k],l=G.yard[k];if(l>=y.max||G.gold<y.c[l]){sfx.no();return false}G.gold-=y.c[l];G.yard[k]++;restat();if(k==='hull')ship.hp=ST.hp;sfx.buy();questEvent('buy',k);save();UI.hud();return true}

/* ===== level-ups ===== */
export function offerCards(){if(S.cards)return S.cards;const L=[],w=Object.keys(G.wpn),full=w.length>=SLOTS;for(const k in WEAPONS){const l=G.wpn[k]||0;if(l>=5||(!l&&full))continue;L.push({k,w:1,l,wt:l?2.4:w.length<3?3.4:2})}for(const k in PERKS){const l=G.perks[k]||0;if(l<PERKS[k].max)L.push({k,l,wt:l?1.2:1})}const o=[];while(o.length<3&&L.length){let s=L.reduce((a,c)=>a+c.wt,0)*Math.random(),i=0;while((s-=L[i].wt)>0&&i<L.length-1)i++;o.push(L.splice(i,1)[0])}return S.cards=o}
export function takeCard(c){if(!c)return;if(c.w)G.wpn[c.k]=(G.wpn[c.k]||0)+1;else G.perks[c.k]=(G.perks[c.k]||0)+1;restat();if(c.k==='oak')heal(45);G.pend=max(0,G.pend-1);S.cards=null;sfx.lev();save();UI.hud()}
export function reroll(){const p=15+G.lvl*3;if(G.gold<p){sfx.no();return false}G.gold-=p;S.cards=null;offerCards();sfx.buy();return true}
export const rerollCost=()=>15+G.lvl*3;

/* ===== winning a bell, winning it all, and sinking ===== */
function bossTick(dt){const b=S.boss;if(!b)return;b.t+=dt;S.heat=1;if(b.e.dead){const i=b.i,e=b.e;S.queue=S.queue.filter(q=>!q.e);C.clearOrbs(400);S.shells=S.shells.filter(s=>s.mine);S.lanes=[];S.beams=[];for(let k=0;k<7;k++)S.queue.push({t:k*.22,f:()=>{boom(e.x+R(-5,5),e.z+R(-5,5),R(1,2),R(1,5));sfx.boom(1)}});for(const f of S.foes)if(!f.dead&&(f.part||(!f.land&&!f.keep))){f.quiet=1;f.dead=1;f.sink=0;boom(f.x,f.z,.8)}S.boss=null;ship.inv=3;S.flash=.8;
  if(S.run&&!STORY[G.main.c]){xp(30);C.coins(e.x,e.z,60);S.loot.push(C.lootAt('crate',e.x,e.z,0));UI.hud();return}C.coins(e.x,e.z,(80+i*75)*ST.loot);xp(26+i*12);G.pend++;if(i<7){if(!G.bells.includes(i))G.bells.push(i);G.bell=i;ship.bellCd=0;S.queue.push({t:1.2,f:()=>{sfx.bell(i);sfx.fan();UI.big?.(BELLS[i].n,BELLS[i].p+': '+BELLS[i].d.toLowerCase(),i)}})}questEvent('boss',i);save();return}
 if(dS(b.e)>(b.i===7?150:118)){C.endBoss();if(!S.dead)UI.say('You got away','Come back when you are ready',3)}}
function win(){G.won=1;S.win=.01;G.day=.2;S.storm=0;S.foes=[];S.orbs=[];S.friends=[];S.fleet=Array.from({length:11},(_,i)=>({x:ship.x-70-(i%4)*17-R(0,8),z:ship.z+[-44,-32,-21,-12,13,24,-38,-26,-15,18,-50][i]+R(-1.5,1.5),v:R(7.5,9.5),k:i===0?'blacktide':'ghost'}));sfx.fan();[0,1,2,3,4,5,6].forEach(i=>S.queue.push({t:1+i*1.15,f:()=>{sfx.bell(i);S.rung=i+1}}));UI.big?.('Seven bells','The drowned fleet is going home',7)}
function winTick(dt){S.win+=dt;G.day=min(.36,G.day+dt*.022);for(const f of S.fleet||[])f.x+=f.v*dt;if(Math.random()<dt*2.6&&S.win<16){const x=ship.x+R(-26,26),z=ship.z+R(-34,-6),y=R(14,24),c=pick(['#ffd25e','#ff6a5a','#8dfff0','#b06aff','#9bf08a']);for(let i=0;i<34;i++){const a=R(0,TAU),b=R(-1,1),v=R(8,13),q=Math.sqrt(1-b*b);P(FX.spark,x,y,z,cos(a)*q*v,b*v,sin(a)*q*v,R(.7,1.3),.3,.08,c,1,{line:.07,drag:1.3,g:4})}P(FX.glow,x,y,z,0,0,0,.4,9,3,c,1);sfx.boom(.4)}if(S.win>12&&!S.winCard){S.winCard=1;UI.card('won')}if(S.winDone){S.win=0;S.fleet=null;S.winCard=S.winDone=0;save();UI.hud()}}
function deadTick(dt){S.dead-=dt;if(S.dead>0)return;S.dead=0;if(S.run){const r=S.run,t=Math.round(r.t);r.best=t>(prefs.best||0);if(r.best){prefs.best=t;savePrefs()}UI.card('run');S.dead=1e9;return}
 const loss=Math.round(G.gold*D().loss);G.gold-=loss;G.sunk++;const p=PORTS[G.port];C.endBoss();clearSea();S.ev=null;S.cloud=null;for(const a of active()){const st=stepOf(a);if(st&&(st.time||st.k==='race'))a.q.st={};}
 Object.assign(ship,{x:p.dx,z:p.dz,vx:0,vz:0,a:p.a,hp:ST.hp,inv:3,boostCd:0,bellCd:0});S.cam.x=ship.x;S.cam.z=ship.z;UI.say('Fished out at '+p.n,loss?`Your ship is patched up. You lost ${money(loss)}`:'Your ship is patched up and nothing is lost',5);save();UI.hud()}

/* ===== one tick of everything ===== */
export function tick(dt,ix,iz){S.time+=dt;sea.t+=dt;S.heat=max(0,S.heat-dt*.25);S.shake*=Math.exp(-5*dt);
 if(!S.run){G.time+=dt;if(!S.win)G.day=(G.day+dt/330)%1}else G.day=.36+.3*Math.sin(S.run.t/200);
 if(!S.run){const k=seaAt(ship.x,ship.z);if(k!==S.sea){S.sea=k;if((S.seaT||0)<S.time&&!S.boss){S.seaT=S.time+25;UI.region?.(SEAS[k].n,SEAS[k].sub)}}}
 sail(dt,ix,iz);if(!S.dead&&!S.win)C.guns(dt);for(const f of S.foes)C.foeTick(f,dt);C.shotsTick(dt);S.foes=S.foes.filter(f=>f.boss||f.part||f.keep||dS(f)<(f.land?200:150));
 hazards(dt);loot(dt);if(S.win)winTick(dt);else if(S.run){runTick(dt);if(!S.dead)bossTick(dt)}else{bossTick(dt);if(!S.dead){quests(dt);linger(dt)}else S.circles=[];spawner(dt);sights(dt);if(S.ev)storm(dt)}dockTick();if(S.dead)deadTick(dt);
 const la=S.boss&&S.boss.e&&!S.boss.e.hid?.24:0,tx=ship.x+ship.vx*.34+(la?(S.boss.e.x-ship.x)*la:0),tz=ship.z+ship.vz*.34+(la?(S.boss.e.z-ship.z)*la:0),q=1-Math.exp(-3.4*dt);S.cam.x+=(tx-S.cam.x)*q;S.cam.z+=(tz-S.cam.z)*q;if((S.saveT=(S.saveT||8)-dt)<0){S.saveT=8;save()}}
