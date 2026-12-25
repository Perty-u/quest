/* You: riding, climbing, jumping, camera, map, sound, headset */
import{swell,rapidAt,THREE,U,Geo,Rig,ink,surf,openAt}from'./engine.js';import{Year}from'../../shared/year.js';import{pop}from'../../shared/surf.js';
import*as L from'./layout.js';import*as W from'./world.js';import*as F from'./life.js';
import{ghost,Rider,R0,wingGeo,canopyGeo,bubble}from'./models.js';
const{clamp,lerp,sm,fbm}=L,{scene,puff,burst,waterY,floorAt,ground}=W;
const $=id=>document.getElementById(id),wrap=a=>Math.atan2(Math.sin(a),Math.cos(a)),rand=(a,b)=>a+(b-a)*Math.random();
/* ================= renderer ================= */
const renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:GameShell.power.phone?'default':'high-performance'});
renderer.setPixelRatio(GameShell.power.sharp(1.75));renderer.setSize(innerWidth,innerHeight);renderer.xr.enabled=true;document.body.prepend(renderer.domElement);
const camera=new THREE.PerspectiveCamera(50,innerWidth/innerHeight,.3,3200);
/* ================= the colours of each place ================= */
const H=(...a)=>a.map(h=>[(h>>16&255)/255,(h>>8&255)/255,(h&255)/255]);
/*          sky top, sky mid, horizon, mist near, mist far, shade ink, light, deep water, shallow water */
const PAL={
 desert:{c:H(0x2a80c8,0x8ccbe0,0xffe2ae,0xf3d3b0,0xdcb4a4,0x7c5f94,0xfff0cc,0x1c6f86,0x62b5a4),fog:[140,600]},
 river:{c:H(0x2a80c2,0x8accdc,0xffe6b4,0xe6d6b4,0xc4bab0,0x66689a,0xfff0ca,0x1b7480,0x6fbf9e),fog:[130,560]},
 canyon:{c:H(0x2c74bc,0x93c4dc,0xffdcae,0xe9c3a6,0xb9a0b4,0x6f5c96,0xffeec6,0x1f7a72,0x74bf9c),fog:[120,560]},
 forest:{c:H(0x2473bc,0x8cc4e0,0xf6f0cc,0xd6dcc4,0xaebfcc,0x5a6596,0xfff4d6,0x1f6b74,0x6fb59a),fog:[150,620]},
 snow:{c:H(0x2566b8,0x86b8e6,0xe9f2f6,0xdfe8f4,0xb8cbe8,0x7088c8,0xfff8ec,0x2a6f8f,0x6fb0bc),fog:[160,680]},
 crater:{c:H(0x2b6fb0,0x9ec4d8,0xffecc4,0xeedabc,0xcdb8b0,0x7a688c,0xfff2d0,0x2a6f8f,0x6fb0bc),fog:[150,640]},
 paint:{c:H(0x4a72b8,0xc0b4d4,0xffd9b4,0xf3c8bc,0xd6a4b4,0x85649c,0xffeed0,0x2a6f8f,0x6fb0bc),fog:[130,580]},
 dells:{c:H(0x2a86cc,0x8ad0e2,0xfff0c8,0xe6e0cc,0xbccdd0,0x6a74a4,0xfff4d6,0x0d6a96,0x46bfc0),fog:[140,600]},
 sonora:{c:H(0x3a86c4,0xb0d0cc,0xffdc9c,0xf6d2a0,0xe0b094,0x80659a,0xffecbc,0x2a6f8f,0x6fb0bc),fog:[150,640]},
 cat:{c:H(0x3a7fc0,0xa6cbd6,0xffe4a8,0xeccfa4,0xcdaea4,0x745f98,0xfff0c4,0x2a6f8f,0x6fb0bc),fog:[140,620]},
};
const DUSK=H(0x3f56a4,0xe8968c,0xffd08a,0xecb8a0,0xd49a9e,0x7268a4,0xffdfae,0x2c5c90,0x86a4b4),DARK=H(0x070d2a,0x172250,0x4a4684,0x2b3468,0x1d2650,0x2f3a78,0x8f9fdc,0x0d2246,0x23486c);
/* a day lasts about four minutes, and each new morning is the next season (shared/year.js) */
const YEAR=Year(THREE,U,{key:'az',dusk:DUSK,dark:DARK,L:[128,1e4,150,58],say:['The desert blooms', 'Monsoon season', 'Gold in Oak Creek', 'Snow on the high country'],round:[[['clear',110],['cloud',22]],[['clear',80],['cloud',22],['rain',28],['clear',60]],[['clear',120],['cloud',24]],[['clear',50],['snow',32],['clear',70],['cloud',20]]],tell:(a,b)=>{toast(a,1.6);banner(a,b)},note:t=>{toast(t,1.4);sfx.swap()}});
function weights(x,z){const w={desert:.35};const g=(k,v)=>{if(v>.002)w[k]=v},n=L.rimZ(x)-z;
 g('forest',sm(-4,26,n)*(1-sm(330,372,x))*1.6);g('canyon',(1-sm(56,104,L.rivSd(L.GC,x,z,130)))*4);g('river',(1-sm(8,34,L.rivSd(L.OAK,x,z,60)))*1.1);
 g('snow',(1-sm(70,L.PEAKS.r+8,L.peakD(x,z)))*5);g('crater',(1-sm(0,60,L.cratD(x,z)))*3);g('paint',(1-sm(0,40,L.paintD(x,z)))*3);g('dells',(1-sm(0,46,L.lakeSd(x,z)))*2.4);
 g('sonora',sm(150,215,z)*(1-sm(280,330,x))*1.8);g('cat',(1-sm(.9,1.25,L.catK(x,z)))*3);return w}
const palNow={c:PAL.desert.c.map(c=>[...c]),fog:[140,600],n:0};const PU=['uSky0','uSky1','uSky2','uFogA','uFogB','uShade','uLight','uDeep','uShal'];
function palette(x,z,k,S){const w=weights(x,z);let t=0;for(const n in w)t+=w[n];const c=PAL.desert.c.map(()=>[0,0,0]);let f0=0,f1=0;for(const n in w){const p=PAL[n],q=w[n]/t;p.c.forEach((v,i)=>{for(let j=0;j<3;j++)c[i][j]+=v[j]*q});f0+=p.fog[0]*q;f1+=p.fog[1]*q}
 f1*=YEAR.paint(c,k);
 /* climb high and the haze clears */
 const up=S?sm(70,170,S.y):0;f0*=1+.5*up;f1*=1+.35*up;
 palNow.c.forEach((v,i)=>{for(let j=0;j<3;j++)v[j]+=(c[i][j]-v[j])*k});palNow.fog[0]+=(f0-palNow.fog[0])*k;palNow.fog[1]+=(f1-palNow.fog[1])*k;
 PU.forEach((n,i)=>U[n].value.setRGB(...palNow.c[i],THREE.LinearSRGBColorSpace));U.uFog.value.set(palNow.fog[0]*1.9,palNow.fog[1]*2.5);U.uWet.value=0;U.uBow.value=lerp(U.uBow.value,W.FALLS.some(q=>Math.hypot(q.end[0]-x,q.end[2]-z)<34)&&YEAR.light()?1:0,k*.5);{const c=sm(.9,2.4,w.snow||0),m=W.rain.material.uniforms;m.uSnow.value=1;m.uK.value=c*.30;W.rain.visible=c>.1};YEAR.sky(W.rain,k)}
/* ================= you and everything you ride ================= */
const player=new THREE.Group(),pivot=new THREE.Group(),holder=new THREE.Group();scene.add(player);player.add(pivot);pivot.add(holder);
const me=new Rider('peter',true);holder.add(me.g);
const rides={};for(const[k,s]of[['ebike',1.12],['car',1.12],['truck',1.05],['moto',1.12],['rc',1.25],['foil',1.12],['jetski',1.12],['raft',1.15],['jet',1.12],['sled',1.12],['ski',1.12],['rover',1.12],['heli',1.15],['balloon',1.12]]){const d=k==='truck'?R0.rig4(0x23a39b,0xf2b134):R0[k==='car'?'car':k]();const r=new Rig(d.g,d.bones,{hull:['car','truck','heli','raft','rover'].includes(k)?.024:k==='balloon'?.04:.016,ghost});r.anim=d.anim;r.group.scale.setScalar(s);r.group.visible=false;holder.add(r.group);rides[k]=r;if(k==='heli')r.group.add(bubble(U))}
/* somebody else drives the moon buggy */
const moon=new Rider('astro',true);moon.g.visible=false;holder.add(moon.g);
const RIDE_OF={ebike:'ebike',car:'car',truck:'truck',moto:'moto',rc:'rc',foil:'foil',raft:'raft',jet:'jet',sled:'sled',ski:'ski',rover:'rover',heli:'heli',balloon:'balloon',foot:null};
/* open water: change craft whenever you like. It is all one ride to the rest of the game, only the shape and the handling differ */
const CRAFTS=[{n:'eFoil',v:17,b:25,a:7,t:2.5,j:11.5,k:6},{n:'Jet ski',v:23,b:33,a:11,t:2.6,j:9.8,k:6},{n:'Wing foil',v:15,b:22,a:5.5,t:2.3,j:12.5,k:6}],rideOf=m=>m==='foil'?(S.craft===1?'jetski':'foil'):RIDE_OF[m];
const wing=new Rig(wingGeo(),1,{hull:.02});wing.set(0,0,0,0);wing.group.scale.setScalar(1.05);wing.group.visible=false;holder.add(wing.group);
const openWater=()=>S.mode==='foil'&&(L.inLake(S.x,S.z)),nextCraft=()=>openWater()&&!S.air?CRAFTS[((S.craft||0)+1)%3].n:'';
function swapCraft(){if(!nextCraft())return false;const c=CRAFTS[S.craft=((S.craft||0)+1)%3];NAME.foil=c.n;for(const k of['v','b','a','t','j','k'])M.foil[k]=c[k];setMode('foil',true);S.pop=.28;toast(c.n,1.4);sfx.swap();burst(12,S.x,S.y+.5,S.z,{s:.3,v:4.4,c:0xf6fbf8,l:.5});return true}
/* El Macho: parked at Red Rock Camp, or hitched up and following whenever you take the road */
const tow=new THREE.Group(),towP=new THREE.Group(),macho=(()=>{const d=R0.macho(),r=new Rig(d.g,d.bones,{hull:.022});r.anim=d.anim;r.group.scale.setScalar(1.12);return r})();scene.add(tow);tow.add(towP);towP.position.y=1.3;macho.group.position.y=-1.3;towP.add(macho.group);tow.rotation.order='YXZ';
const TOW={x:0,z:0,y:0,p:0,roll:0,on:0},HITCH=2.55,DRAW=2.9,PARK=[-4,62,2.3];
/* off the ground, car and camper turn as one: the camper sits exactly where the hitch holds it */
const tq=new THREE.Quaternion(),tv=new THREE.Vector3();function towAir(dt){if(!TOWS||S.mode!=='car'){TOW.k=0;return}TOW.k=S.air?Math.min(1,(TOW.k||0)+dt*9):Math.max(0,(TOW.k||0)-dt*7);if(TOW.k<=0)return;
 tq.copy(player.quaternion).multiply(pivot.quaternion);tv.set(0,0,HITCH+DRAW).add(holder.position).applyQuaternion(pivot.quaternion).add(pivot.position).applyQuaternion(player.quaternion).add(player.position);const k=TOW.k*TOW.k*(3-2*TOW.k);tow.position.lerp(tv,k);tow.quaternion.slerp(tq,k);
 if(S.air&&!S.trick&&TOW.k>=1){TOW.x=tv.x;TOW.z=tv.z;TOW.y=tv.y}}
/* only the RAV4 tows (Tahoe). The sports cars here leave El Macho parked at camp */
const TOWS=false;
function towStep(dt){const on=TOWS&&S.mode==='car';if(!on){if(TOW.on!==0||!TOW.init){TOW.on=0;TOW.init=1;tow.position.set(PARK[0],W.land(PARK[0],PARK[1]),PARK[1]);tow.rotation.set(0,PARK[2],0);towP.quaternion.identity();macho.anim(macho,{roll:0})}return}
 const hx=S.x+Math.sin(S.yaw)*HITCH,hz=S.z+Math.cos(S.yaw)*HITCH,fx=hx-TOW.x,fz=hz-TOW.z,fresh=!TOW.on||Math.hypot(fx,fz)>DRAW*2.4;TOW.on=1;let yaw=fresh?S.yaw:Math.atan2(-fx,-fz);const off=wrap(yaw-S.yaw);if(Math.abs(off)>1.1)yaw=S.yaw+Math.sign(off)*1.1;
 TOW.x=hx+Math.sin(yaw)*DRAW;TOW.z=hz+Math.cos(yaw)*DRAW;const gy=floorAt(TOW.x,TOW.z,S.y+1),want=S.air?Math.max(gy,S.y):gy;TOW.y=fresh?want:lerp(TOW.y,want,Math.min(1,dt*(S.air?9:20)));if(!S.air)TOW.y=Math.max(TOW.y,gy);const pt=S.air?clamp(S.vy*.02,-.3,.3):Math.atan2(S.y-TOW.y,DRAW+HITCH-1);TOW.p=fresh?pt:lerp(TOW.p,pt,Math.min(1,dt*10));TOW.roll+=S.speed*dt;
 tow.position.set(TOW.x,TOW.y,TOW.z);tow.rotation.set(TOW.p,yaw,0);macho.anim(macho,{roll:TOW.roll})}
const canopy=new Rig(canopyGeo(),1,{hull:.03});canopy.set(0,0,0,0);canopy.group.position.set(0,1.56,.05);holder.add(canopy.group);
/* ---- the parachute: a weight on long lines. The wing leans into the turn, you swing out wide and take a moment to settle ---- */
const SW={R:7.16,a:0,b:0,av:0,bv:0,w:0,grow:0,away:0,ly:0,
 open(){this.a=0;this.av=rand(-.5,.5);this.b=.55;this.bv=1.2;this.w=0;this.grow=0;this.away=0;S.gw=0},
 step(dt){const n=Math.max(1,Math.ceil(dt/.012)),q=dt/n,hi=S.y-Math.max(floorAt(S.x,S.z,S.y+1),waterY(S.x,S.z)??-99);S.flare=lerp(S.flare||0,hi<7&&!S.boosting?1:0,Math.min(1,dt*3));this.w=S.gw||0;
  const lv=sm(1,9,hi),ta=clamp(Math.atan(S.speed*this.w/9.8)*.78,-1.0,1.0)*lv,tb=(S.boosting?-.34:0)+(S.flare||0)*.26;for(let i=0;i<n;i++){this.av+=((ta-this.a)*6.2-this.av*1.25)*q;this.a+=this.av*q;this.bv+=((tb-this.b)*5.4-this.bv*1.3)*q;this.b+=this.bv*q}this.a=clamp(this.a,-1.35,1.35);this.b=clamp(this.b,-.8,.8);this.ta=ta},
 rest(dt){const k=Math.exp(-dt*9);this.a*=k;this.b*=k;this.av=this.bv=0;S.flare=0;S.gw=0},
 draw(dt){const g=canopy.group;if(S.glide){this.grow=Math.min(1,this.grow+dt*2.1);this.away=.75;const e=1-Math.pow(1-this.grow,3),p=1+.10*Math.sin(this.grow*Math.PI);g.scale.set((.16+.84*e)*p,.55+.45*e,.35+.65*e);/* the wing always gets there a little before you do */g.rotation.set(clamp(-this.bv*.05,-.1,.1)+Math.sin(S.t*2.1)*.012,0,clamp((this.ta-this.a)*.30,-.24,.24))}else if(this.away>0){this.away-=dt;const k=Math.max(0,this.away/.75);g.scale.set(.5+.5*k,Math.max(.02,k*k),.6+.4*k);g.rotation.set((1-k)*.9,0,0)}}};
/* the person holding the remote */
const pilot=new THREE.Group();scene.add(pilot);const remote=(()=>{const g=new Geo();g.box(.26,.16,.09,0x2a2834,0,0,0);g.rod([.08,.08,0],[.14,.62,-.1],.008,0xd9d5da,.005,4);for(const s of[-1,1])g.rod([s*.07,.02,-.04],[s*.07,.03,-.10],.015,0xf2b134,.015,5);const m=new THREE.Mesh(g.build(),ink());pilot.add(m);m.position.set(0,1.12,-.40);return m})();
/* blob shadow */
const blob=new THREE.Mesh(new THREE.CircleGeometry(1,24),new THREE.ShaderMaterial({uniforms:{...U,uA:{value:.45}},transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-4,vertexShader:'varying vec2 q;void main(){q=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'uniform vec3 uShade;uniform float uA;varying vec2 q;void main(){float d=length(q);gl_FragColor=vec4(uShade*.35,uA*(1.-smoothstep(.82,.90,d)));}'}));blob.renderOrder=5;scene.add(blob);
/* ribbons left behind: wakes, sled and ski tracks */
const TN=90,trail=[],tg=new THREE.BufferGeometry(),tp=new Float32Array(TN*4*3),ta=new Float32Array(TN*4*4);{const ix=[];for(let i=0;i<TN-1;i++)for(const o of[0,2]){const a=i*4+o;ix.push(a,a+1,a+4,a+1,a+5,a+4)}tg.setIndex(ix);tg.setAttribute('position',new THREE.BufferAttribute(tp,3).setUsage(THREE.DynamicDrawUsage));tg.setAttribute('aC',new THREE.BufferAttribute(ta,4).setUsage(THREE.DynamicDrawUsage));
 const m=new THREE.Mesh(tg,new THREE.ShaderMaterial({uniforms:U,transparent:true,depthWrite:false,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3,vertexShader:'attribute vec4 aC;varying vec4 vC;void main(){vC=aC;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}',fragmentShader:'varying vec4 vC;void main(){gl_FragColor=vec4(vC.rgb,step(.04,vC.a)*vC.a);}'}));m.frustumCulled=false;m.renderOrder=5;scene.add(m)}
/* ================= state ================= */
const S={snow:'sled',sky:0,pad:null,padOut:null,hAlt:0,x:L.CAMP.x,z:L.CAMP.z,y:0,vy:0,yaw:0,speed:0,mode:'foot',air:false,high:0,airT:0,t:0,ph:0,turn:0,bank:0,trick:null,combo:[],cool:0,climb:null,glide:false,vert:null,sF:0,sL:0,vg:0,boosting:false,crank:0,roll:0,dive:0,stoke:0};
const WATER=m=>m==='foil'||m==='raft'||m==='jet',FLY=m=>m==='heli'||m==='balloon',SNOW=m=>m==='sled'||m==='ski';
/* each water has its own craft */
const wmode=(x,z)=>L.lakeSd(x,z)<14?'foil':L.rivSd(L.GC,x,z,60)<20?'raft':'jet';
/* max speed, boost speed, pull, turn rate, pull of the hill, steepest climb, jump, gravity, how hard it sticks to the ground */
const M={
 ebike:{v:20,b:28,a:8,t:3.0,h:.36,l:1.4,j:11.5,g:23,k:8},
 car:{v:30,b:46,a:14,t:2.1,h:.11,l:1.0,j:13,g:17,k:20},
 truck:{v:19,b:29,a:12,t:2.3,h:.16,l:2.6,j:12,g:19,k:9},
 moto:{v:25,b:37,a:15,t:2.7,h:.3,l:2.2,j:11.5,g:19,k:7},
 raft:{v:6,b:11,a:7,t:1.9,h:0,l:0,j:7.5,g:17,k:7},
 jet:{v:17,b:26,a:9,t:3.1,h:0,l:0,j:9.5,g:19,k:6},
 sled:{v:27,b:40,a:15,t:2.5,h:.20,l:2.6,j:11,g:19,k:7},
 ski:{v:8,b:11,a:6,t:2.8,h:.8,l:1.9,j:11,g:19,k:5.5},
 rover:{v:17,b:27,a:10,t:2.3,h:.22,l:2.6,j:10,g:7.5,k:6},
 heli:{v:32,b:32,a:4,t:1.8,h:0,l:0,j:0,g:20,k:9},
 balloon:{v:13,b:13,a:4,t:1,h:0,l:0,j:0,g:20,k:9},
 rc:{v:11,b:17,a:11,t:3.6,h:.3,l:1.4,j:11,g:22,k:6},
 foil:{v:17,b:25,a:7,t:2.5,h:0,l:0,j:11.5,g:19,k:6},
 foot:{v:9,b:14,a:30,t:12,h:0,l:1.7,j:11,g:23,k:30},
};
const NAME={ebike:'eMTB',car:'Roadster',truck:'Jeep',moto:'E-moto',rc:'RC car',foil:'eFoil',raft:'River raft',jet:'RC jet boat',sled:'Snowmobile',ski:'Skis',rover:'Moon buggy',heli:'Helicopter',balloon:'Hot air balloon',foot:'On foot'};
const segNear=(x,z)=>{let best=99,dx=1,dz=0,st=0,br=null,bi=0;for(const r of L.ROADS){const p=r.p;if(r.bb===undefined){r.bb=[1e9,-1e9,1e9,-1e9];for(const q of p){r.bb[0]=Math.min(r.bb[0],q[0]);r.bb[1]=Math.max(r.bb[1],q[0]);r.bb[2]=Math.min(r.bb[2],q[1]);r.bb[3]=Math.max(r.bb[3],q[1])}}if(x<r.bb[0]-12||x>r.bb[1]+12||z<r.bb[2]-12||z>r.bb[3]+12)continue;for(let i=1;i<p.length;i++){const d=L.segD(x,z,p[i-1],p[i]);if(d<best){best=d;br=r;bi=i;const l=Math.hypot(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1]);dx=(p[i][0]-p[i-1][0])/l;dz=(p[i][1]-p[i-1][1])/l;st=r.st||0}}}return{d:best,dx,dz,st,r:br,i:bi}};
/* the platforms come first, so stepping off the road onto one counts */
const DECKS_=[...L.DECKS].sort((a,b)=>(b.k==='dive')-(a.k==='dive'));
const deckHere=()=>{for(const d of DECKS_){const[u,v]=L.deckU(d,S.x,S.z);if(u>0&&u<d.L&&Math.abs(v)<d.hw&&S.y>d.y(u)-2.4&&d.y(u)>ground(S.x,S.z)+.6)return d}return null};
/* the ground decides what you ride */
/* on or beside a wave rock */
const inPipe=(x,z,m=0)=>L.pipeD(x,z)<m;
/* country that rides like a skatepark: nothing is too steep, lips throw you up, and every slope is a landing */
const parkAt=(m,x,z)=>m==='rc'?L.gobR(x,z)<32:(m==='moto'||m==='ebike')?L.paintP(x,z)<4:m==='rover'?L.cratD(x,z)<4:false;
const snowAt=(x,z)=>L.peakD(x,z)<L.PEAKS.r+4&&(W.kindAt(x,z)===9||SNOW(S.mode)&&(S.y>L.SNOWY+14||W.kindAt(x+3,z)===9||W.kindAt(x-3,z)===9));
/* some country has its own ride */
function zoneRide(x,z){const m=S.mode;if(L.jeepD(x,z)<(m==='truck'?4:-2))return'truck';if(L.cratD(x,z)<(m==='rover'?13:5))return'rover';if(L.paintD(x,z)<(m==='moto'?7:-4))return'moto';if(L.gobD(x,z)<(m==='rc'?2.5:-2))return'rc';return'ebike'}
const nearCamp=(x,z,m=0)=>Math.hypot(x-L.CAMP.x,z-L.CAMP.z+3)<11+m;
/* the edge of a drop into water: you are on your feet, ready to dive. A little wider once you are, so it does not flicker */
function ledge(x,z,y){if(y<7||W.slopeAt(x,z)>1.3)return false;for(const r of S.mode==='foot'?[4,7,10]:[4,7])for(let a=0;a<8;a++){const w=waterY(x+Math.sin(a*.7854)*r,z+Math.cos(a*.7854)*r);if(w!==null&&y-w>6.5)return true}return false}
function pick(x,z,y){const dk=deckHere();/* stone arches and diving platforms are for walking out on and jumping off; road bridges are for driving */if(dk)return dk.k!=='road'?'foot':S.mode==='foot'?'car':S.mode==='car'||S.mode==='moto'||S.mode==='truck'?S.mode:'ebike';
 /* on the tarmac you stay in the car, however steep it gets */
 if(S.mode==='car'&&segNear(x,z).d<6.5&&W.waterY(x,z)===null)return'car';
 const w=waterY(x,z);if(w!==null&&y<w+(WATER(S.mode)?4:1.2))return wmode(x,z);
 /* the granite round Watson Lake is all walking, climbing and diving */
 if(L.dellD(x,z)<(S.mode==='foot'?11:9)&&(L.dellD(x,z)<0||L.lakeSd(x,z)<30)&&segNear(x,z).d>5.5||ledge(x,z,y))return'foot';
 const sl=W.slopeAt(x,z);if(snowAt(x,z))return sl>(S.mode==='foot'?1.3:2.5)?'foot':S.snow;
 if(W.topAt(x,z)&&(y>38||zoneRide(x,z)!=='truck'))return'foot';
 if(L.gobR(x,z)<(S.mode==='rc'?30:-3))return'rc';if(L.paintP(x,z)<(S.mode==='moto'?6:-2)&&!(S.mode==='car'&&segNear(x,z).d<8))return'moto';
 {const T=L.TWIN;if(y>15&&y<36&&Math.hypot(x-T.x,z-T.z)<T.r+10&&sl<2)return S.mode==='foot'||sl>1.4?'foot':'ebike'}
 const zr=zoneRide(x,z);if(zr==='rover')return'rover';if(inPipe(x,z,3))return zr==='rc'?'ebike':zr;
 if(zr==='truck'){const rd=segNear(x,z);if(S.mode==='car'?rd.d<8:rd.d<3.2&&Math.abs(-Math.sin(S.yaw)*rd.dx-Math.cos(S.yaw)*rd.dz)>.8)return'car';return S.mode==='foot'?(sl<1.3?'truck':'foot'):sl<3.2?'truck':'foot'}
 /* walk at the foot of the walls, up on the rocks and round the campfire */
 if(L.inSab(x,z)&&z<346)return'foot';if(sl>(S.mode==='foot'?.8:1.3))return'foot';if(nearCamp(x,z,S.mode==='foot'?3:0)||Math.hypot(x-L.DANCE.x,z-L.DANCE.z)<(S.mode==='foot'?13:10))return'foot';
 if(S.mode==='foot')for(const q of[2.5,4.5])if(ground(x-Math.sin(S.yaw)*q,z-Math.cos(S.yaw)*q)>y+q*1.4)return'foot';
 const rd=segNear(x,z),al=Math.abs(-Math.sin(S.yaw)*rd.dx-Math.cos(S.yaw)*rd.dz);if(S.mode==='car'?rd.d<8:rd.d<3.2&&al>.75)return'car';return zr}
/* one tap on the snow: skis or snowmobile, at whatever speed you were going */
const canSwap=()=>SNOW(S.mode)&&!S.climb;
function swapSnow(){wake();if(!canSwap())return;S.snow=S.snow==='sled'?'ski':'sled';const v=S.speed,a=S.air,vy=S.vy;setMode(S.snow);S.speed=v;S.air=a;S.vy=vy;if(S.snow==='ski'&&S.y>125){S.top=S.t;toast('Point them downhill. Boost to tuck',2)}}
function setMode(m,quiet){if(S.mode===m&&!quiet)return;const old=S.mode;S.mode=m;S.trick=null;S.turn=0;if(!(WATER(m)&&WATER(old)||SNOW(m)&&SNOW(old)))trail.length=0;S.fvx=S.fvz=0;if(m!=='foot')S.sky=0;if(!FLY(m))downHeld=false;for(const k in rides)rides[k].group.visible=rideOf(m)===k;S.pop=.28;canopy.group.visible=false;wing.group.visible=m==='foil'&&S.craft===2;
 const rc=m==='rc';if(rc!==(me.g.parent===pilot)){me.g.parent.remove(me.g);(rc?pilot:holder).add(me.g)}
 if(rc){const a=S.yaw,qx=S.x+Math.sin(a)*1+Math.cos(a)*6,qz=S.z+Math.cos(a)*1-Math.sin(a)*6;pilot.position.set(qx,floorAt(qx,qz,S.y+1),qz)}pilot.visible=rc;me.g.visible=m!=='rover';moon.g.visible=m==='rover';/* whatever you were doing, you keep doing it at the same speed */
 if(!quiet){toast(NAME[m],1.2);sfx.swap();burst(9,S.x,S.y+.5,S.z,{s:.22,v:4.4,c:0xfff6e0,l:.4})}hudT=0;vrDirty=true}
/* ================= tricks ================= */
const X=[1,0,0],Y=[0,1,0],Z=[0,0,1],CK=[.62,.74,.26],CB=[.84,.32,-.44],DB=[.55,.8,.24];
/* name, points, axis, turns, seconds, pose */
const T={
 ebike:{up:[['Front flip',170,X,-1,.62]],down:[['Backflip',150,X,1,.6]],side:[['Three-sixty',120,Y,1,.52],['Barrel roll',180,Z,1,.6]],any:[['Superman',160,Y,0,.55,'super'],['No hander',110,Y,0,.5,'nohand'],['Tailwhip',190,Y,0,.55,'whip'],['Corked flip',240,CB,1,.66],['Late no hander',210,Y,1,.6,'nohand']]},
 car:{up:[['Front flip',300,X,-1,.7]],down:[['Road trip backflip',300,X,1,.68]],side:[['Flat 360',180,Y,1,.55],['Barrel roll',220,Z,1,.62]],any:[['Corked flip',360,CB,1,.72],['Double cork road trip',520,DB,2,.88]]},
 truck:{up:[['Bumper over bumper',280,X,-1,.85]],down:[['Rock rig backflip',280,X,1,.82]],side:[['Barrel roll',240,Z,1,.75],['Flat 360',180,Y,1,.7]],any:[['Corkscrew crawler',380,CB,1,.9]]},
 moto:{up:[['Front flip',220,X,-1,.72]],down:[['Backflip',200,X,1,.7],['Double backflip',420,X,2,1.05]],side:[['Three-sixty',170,Y,1,.62],['Big whip',160,Z,0,.6,'lay']],any:[['Superman seat grab',300,Y,0,.7,'super'],['Heel clicker',220,Y,0,.6,'heel'],['Cordova',260,Y,0,.7,'cord'],['Corked flip',340,CB,1,.8],['Beach towel',240,Y,0,.7,'nohand']]},
 raft:{up:[['Whole crew front flip',420,X,-1,.95]],down:[['Raft backflip',420,X,1,.95]],side:[['Lazy Susan',220,Y,1,.7],['Barrel roll, everyone hold on',400,Z,1,.95]],any:[['Pancake spin',260,Y,1,.7],['Corked crew',520,CB,1,1]]},
 jet:{up:[['Front flip',150,X,-1,.52]],down:[['Backflip',140,X,1,.52]],side:[['Barrel roll',150,Z,1,.48],['Flat spin',120,Y,1,.46]],any:[['Salmon cork',240,CB,1,.58],['Double barrel',320,Z,2,.78]]},
 sled:{up:[['Front flip',220,X,-1,.72]],down:[['Backflip',200,X,1,.7]],side:[['Three-sixty',170,Y,1,.62],['Barrel roll',240,Z,1,.72]],any:[['Superman seat grab',300,Y,0,.7,'super'],['Heel clicker',220,Y,0,.6,'heel'],['Corked flip',340,CB,1,.8]]},
 ski:{up:[['Front flip',200,X,-1,.68]],down:[['Backflip',190,X,1,.66],['Double backflip',420,X,2,1.0]],side:[['Three-sixty',150,Y,1,.55],['Seven-twenty',330,Y,2,.88]],any:[['Daffy',160,Y,0,.7,'daffy'],['Spread eagle',150,Y,0,.65,'eagle'],['Mute grab',170,Y,0,.65,'mute'],['Corked seven',420,CB,2,.98],['Backscratcher',150,Y,0,.6,'scratch']]},
 rover:{up:[['One giant front flip',300,X,-1,1.25]],down:[['Lunar backflip',300,X,1,1.2]],side:[['Orbit',240,Y,1,1.05],['Barrel roll',280,Z,1,1.1]],any:[['Zero-g cork',420,CB,1,1.3],['Double orbit',480,Y,2,1.6]]},
 rc:{up:[['Front flip',120,X,-1,.46]],down:[['Backflip',110,X,1,.46]],side:[['Barrel roll',130,Z,1,.44],['Flat spin',100,Y,1,.42]],any:[['Double cork',320,DB,2,.72],['Corked flip',190,CB,1,.52]]},
 foil:{up:[['Front flip',220,X,-1,.85]],down:[['Backflip',210,X,1,.85]],side:[['Three-sixty',160,Y,1,.72],['Back roll',190,Z,1,.8]],any:[['Method grab',150,Y,0,.7,'method'],['Tweaked air',140,Y,0,.65,'indy'],['Corked foil',330,CB,1,.95]]},
 foot:{up:[['Front flip',150,X,-1,.62],['Pike',190,X,-1,.7,'pike']],down:[['Gainer',180,X,1,.66],['Double gainer',340,X,2,.95,'tuck']],side:[['Barrel roll',160,Z,1,.6],['Full twist',200,Y,1,.6]],any:[['Swan dive',160,Y,0,.8,'swan'],['Cannonball',130,X,-1,.8,'tuck'],['Corked gainer',300,CB,1,.8]]},
};
let last='';
function doTrick(){if(!T[S.mode])return;if(S.trick){if(S.trick.t>S.trick.dur*.45)S.queue=1;return}S.queue=0;const l=T[S.mode],ax=input.x+kx(),ay=input.y+ky(),m=Math.hypot(ax,ay);
 /* the stick picks the family: back, sideways, or let the board decide */
 let set=l.any;const r=Math.random();if(m>.35){if(ay>.6)set=l.down;else if(Math.abs(ax)>.62)set=l.side;else if(r<.5)set=l.up}else if(r<.3)set=l.side;else if(r<.45)set=l.down;
 let k,n=0;do{k=set[(Math.random()*set.length)|0]}while(k[0]===last&&++n<4);last=k[0];const sg=set===l.side&&ax>.3?-1:1;S.trick={n:k[0],pts:k[1],ax:new THREE.Vector3(...k[2]).normalize(),turns:k[3]*sg,dur:k[4],pose:k[5],t:0};S.pumped=0;sfx.trick()}
function endTrick(k){S.combo.push([k.n,k.pts]);ev('trick',k);const n=S.combo.length;if(n>1)toast(n+' in a row',.9);sfx.tick(n)}
function payout(base){if(!S.combo.length)return;const n=S.combo.length,p=Math.round(S.combo.reduce((a,c)=>a+c[1],0)*(1+(n-1)*.5)/10)*10;score(p);const nm=n===1?S.combo[0][0]:n===2?S.combo.map(c=>c[0]).join(' + '):`${n}-trick combo`;banner(nm,'+'+p);ev('combo',{n,p,names:S.combo.map(c=>c[0])});S.combo=[];S.stoke=Math.min(1,S.stoke+.2*n);}
function launch(vy){S.air=true;S.vy=vy;S.airT=0;S.high=0;S.y+=.05;S.grind=null;S.pumped=0;S.loop=0;S.tk=0}
function land(hard){const k=S.trick;S.trick=null;S.queue=0;S.vert=null;if(k){if(k.t/k.dur>.72)endTrick(k);else{S.speed*=.6;toast('Sketchy',.9);sfx.thud();burst(8,S.x,S.y+.4,S.z,{s:.4,c:dustC()})}}
 if(!S.combo.length&&S.airT>1.7)S.combo.push([S.airT>2.8?'Huge air':'Big air',Math.round(S.airT*60)]);if(S.airT>.5)ev('air',{t:S.airT,h:S.high,mode:S.mode});payout()}
const dustC=()=>WATER(S.mode)?0xf6fbf8:SNOW(S.mode)?0xffffff:({1:0xe2ab72,2:0xeec08a,3:0xd98a5c,5:0xc9b0a0,6:0xd0be88,7:0xf0bb8a,8:0xeaa07c,9:0xffffff,10:0xe6c4b8})[W.kindAt(S.x,S.z)]||(S.z>200?0xe4c08a:0xe59a68);
/* ================= input ================= */
const input={x:0,y:0,boost:false,down:false},keys={};let joy=null,look=null,camYaw=S.yaw,camPitch=.40,boostHeld=false;
const kx=()=>(keys.KeyD||keys.ArrowRight?1:0)-(keys.KeyA||keys.ArrowLeft?1:0),ky=()=>(keys.KeyS||keys.ArrowDown?1:0)-(keys.KeyW||keys.ArrowUp?1:0);
function doJump(){wake();if(MAP.open){return}
 if(FLY(S.mode)){bail();return}
 if(S.climb){const c=S.climb;if(!c.leap||c.leap>.12){c.leap=0;c.up=(c.up||0)+12;sfx.leap();burst(4,S.x,S.y+.8,S.z,{s:.25,v:2,c:0xe9c9a4})}return}
 if(S.air){if(S.glide){if(!S.trick){S.trick={n:['Canopy spin','Pendulum swing','Corkscrew'][S.gl=((S.gl||0)+1)%3],pts:60,ax:new THREE.Vector3(...(S.gl===1?Y:S.gl===2?X:Z)),turns:S.gl===2?-1:1,dur:1.1,t:0};sfx.trick()}return}doTrick();return}
 const m=M[S.mode];let v=m.j+(S.mode==='foil'?S.speed*.10+clamp((S.wvv||0)*1.1,0,5)+clamp((S.wv||0)-.8,0,3)*1.6:0)+(S.boosting&&S.mode!=='raft'?2:0);S.jw=S.mode==='foil'?S.wv:0;if(S.mode==='foil'&&S.wv>1.4)toast('Off the top!',.9);if(S.mode==='raft'||S.mode==='jet')drifting();launch(Math.max(v,S.vg*.6+v*.85));sfx.jump();if(WATER(S.mode))burst(7,S.x,S.y-.3,S.z,{s:.32,v:4,c:0xf6fbf8,l:.45})}
/* in the air a boat keeps the push the river gave it */
const drifting=()=>{const q=W.riverInfo(S.x,S.z);if(q){const v=flowOf(q,S.mode);S.fvx=q.fx*v;S.fvz=q.fz*v}};
/* a parachute opens from any real height: on foot, or bailing off the bike or the RC car */
const canGlide=()=>S.air&&!S.glide&&!['car','foil','truck','raft','jet','rover'].includes(S.mode)&&!FLY(S.mode)&&!S.vert&&S.y-floorAt(S.x,S.z,S.y)>(S.mode==='foot'?7:14)&&S.airT>.25;
let downHeld=false;
function boostTap(){wake();if(FLY(S.mode))return false;if(S.climb){const c=S.climb;S.climb=null;S.x-=c.ux*1.6;S.z-=c.uz*1.6;S.yaw=Math.atan2(c.ux,c.uz);launch(3.5);S.speed=6;S.cool=1;return true}
 if(S.glide){S.glide=false;S.trick=null;S.vy=-3;toast('Cut away. Tap again for the reserve',1.4);return true}
 if(canGlide()){if(S.mode!=='foot')setMode('foot',true);S.glide=true;S.trick=null;S.vy=Math.max(S.vy,-7);S.speed=Math.max(S.speed,10);S.sky=0;SW.open();sfx.chute();toast('Chute open. Boost to dive',1.4);return true}
 return false}
addEventListener('keydown',e=>{keys[e.code]=true;if(e.repeat)return;{if(e.code==='KeyV')FPV.toggle();if(e.code==='KeyC')swapCraft()}if(e.code==='Space'){e.preventDefault();doJump()}if(e.code==='ShiftLeft'||e.code==='KeyE'){if(!boostTap())boostHeld=true}if(e.code==='KeyM')MAP.toggle();if(e.code==='KeyC'||e.code==='ControlLeft')downHeld=true;if(e.code==='KeyF')swapSnow()});
addEventListener('keyup',e=>{keys[e.code]=false;if(e.code==='ShiftLeft'||e.code==='KeyE')boostHeld=false;if(e.code==='KeyC'||e.code==='ControlLeft')downHeld=false});
const el=renderer.domElement;
el.addEventListener('pointerdown',e=>{wake();try{el.setPointerCapture(e.pointerId)}catch(_){}if(!joy&&e.clientX<innerWidth*.56){joy={id:e.pointerId,x:e.clientX,y:e.clientY};$('stick').style.cssText=`display:block;left:${joy.x}px;top:${joy.y}px`}else if(!look)look={id:e.pointerId,x:e.clientX,y:e.clientY,t:S.t}});
el.addEventListener('pointermove',e=>{if(joy&&e.pointerId===joy.id){let dx=(e.clientX-joy.x)/48,dy=(e.clientY-joy.y)/48;const l=Math.hypot(dx,dy);if(l>1){dx/=l;dy/=l}input.x=dx;input.y=dy;$('stick').firstChild.style.transform=`translate(${dx*34}px,${dy*34}px)`}else if(look&&e.pointerId===look.id){camYaw-=(e.clientX-look.x)*.007;camPitch=clamp(camPitch+(e.clientY-look.y)*.004,.10,1.25);look.x=e.clientX;look.y=e.clientY;look.t=S.t;S.stick=undefined}});
const lift=e=>{if(joy&&e.pointerId===joy.id){joy=null;input.x=input.y=0;$('stick').style.display='none';$('stick').firstChild.style.transform=''}if(look&&e.pointerId===look.id)look=null};
el.addEventListener('pointerup',lift);el.addEventListener('pointercancel',lift);el.addEventListener('wheel',e=>{zoomF=clamp(zoomF*(1+e.deltaY*.001),.5,5)},{passive:true});
$('bJump').addEventListener('pointerdown',e=>{e.preventDefault();doJump()});
$('bBoost').addEventListener('pointerdown',e=>{e.preventDefault();if(!boostTap())boostHeld=true});for(const n of['pointerup','pointerleave','pointercancel'])$('bBoost').addEventListener(n,()=>boostHeld=false);
$('bDown').addEventListener('pointerdown',e=>{e.preventDefault();wake();downHeld=true});for(const n of['pointerup','pointerleave','pointercancel'])$('bDown').addEventListener(n,()=>downHeld=false);$('swap').onclick=swapSnow;
/* ================= movement ================= */
/* the road reads itself to you: of every road here, take the one that goes where the stick points and does not run out, aim down it, and brake for what is coming */
const DR={};function roadAhead(head,v){/* turn in at a diving platform and the car lets you go there */for(const d of L.DECKS)if(d.k==='dive'){const[u,q]=L.deckU(d,S.x,S.z);if(u>-11&&u<3&&Math.abs(q)<5&&S.y>d.H-3&&Math.cos(head-d.yaw)>.6)return null}let best=null,bs=1e9;for(const R of L.ROADS){const P=R.p||R,N=P.length;let bi=-1,bd=10,bt=0;for(let i=0;i<N-1;i++){const ax=P[i][0],az=P[i][1],ux=P[i+1][0]-ax,uz=P[i+1][1]-az,l2=ux*ux+uz*uz||1;if(Math.abs(ax-S.x)>30||Math.abs(az-S.z)>30)continue;const t=clamp(((S.x-ax)*ux+(S.z-az)*uz)/l2,0,1),d=Math.hypot(ax+ux*t-S.x,az+uz*t-S.z);if(d<bd){bd=d;bi=i;bt=t}}
  if(bi<0)continue;const loop=Math.hypot(P[0][0]-P[N-1][0],P[0][1]-P[N-1][1])<4;
  for(const k of[1,-1]){let i=k>0?bi+1:bi,left=6+v*.34,px=P[bi][0]+(P[bi+1][0]-P[bi][0])*bt,pz=P[bi][1]+(P[bi+1][1]-P[bi][1])*bt,run=0,aim=null,dir=null,cap=99;const far=16+v*v/44,hist=[];
   for(let n=0;n<80&&run<far;n++){if(loop)i=(i+N)%N;const q=P[i];if(!q)break;const l=Math.hypot(q[0]-px,q[1]-pz);if(l>.05){const a=Math.atan2(-(q[0]-px),-(q[1]-pz));run+=l;if(!aim&&run>=left){const f=(run-left)/l;aim=[q[0]-(q[0]-px)*f,q[1]-(q[1]-pz)*f]}hist.push([run,a]);while(hist.length>2&&run-hist[0][0]>13)hist.shift();const w=Math.max(9,run-hist[0][0]),th=Math.abs(wrap(a-hist[0][1]));if(th>.12)cap=Math.min(cap,Math.sqrt(Math.max(70,38*w/th)+2*20*Math.max(0,run-w-3)));px=q[0];pz=q[1]}i+=k}
   if(!aim){if(run<8)continue;aim=[px,pz]}const want=Math.atan2(-(aim[0]-S.x),-(aim[1]-S.z)),e=Math.abs(wrap(want-head)),s=e+bd*.05+(run<left?1:0);if(e<1.5&&s<bs){bs=s;best=DR;DR.want=want;DR.cap=cap}}}return best}
function step(dt){S.t+=dt;S.cool-=dt;const cfg=M[S.mode];let ix=input.x+kx(),iy=input.y+ky(),mag=Math.min(1,Math.hypot(ix,iy)),boost=boostHeld||input.boost;if(MAP.open)mag=ix=iy=0;
 if(keys.KeyQ||keys.KeyR){look0=S.t;camYaw+=(keys.KeyQ?1.8:-1.8)*dt}
 if(S.fpv&&S.glide&&!MAP.open){/* in the harness the stick is a pair of toggles: only left and right count */iy=-.45;mag=1}
 if(mag>.12){const a=Math.atan2(-ix,-iy);if(XR.on||S.stick===undefined||Math.abs(wrap(a-S.stick))>.3){S.stick=a;S.ref=camYaw}}else S.stick=undefined;
 const head=mag>.12?Math.atan2(-ix,-iy)+S.ref:S.yaw;let dh=wrap(head-S.yaw);
 if(S.climb){/* push toward the wall to go up, whichever side you are looking from */
  if(mag>.12){const h=Math.atan2(-ix,-iy)+camYaw,hx=-Math.sin(h),hz=-Math.cos(h),c=S.climb;iy=-(hx*c.ux+hz*c.uz)*mag;ix=(hx*-c.uz+hz*c.ux)*mag}climbStep(dt,ix,iy);return}
 
 S.boosting=boost;
 S.stoke=Math.max(0,S.stoke-dt*.05);
 const top=S.boosting?cfg.b:cfg.v;let fx=-Math.sin(S.yaw),fz=-Math.cos(S.yaw);
 /* the car follows the road if you roughly agree with it */
 if(S.mode==='car'&&!S.air&&mag>.12){const q=roadAhead(head,S.speed);if(q){const off=wrap(q.want-S.yaw),y0=S.yaw;S.yaw+=clamp(off*Math.max(4,S.speed*.13),-3.2,3.2)*dt;dh=0;/* on a road, holding the stick forward keeps meaning forward */if(S.stick!==undefined)S.ref+=wrap(S.yaw-y0);if(S.speed>q.cap)S.speed=Math.max(q.cap,S.speed-42*dt)}}
  if(FLY(S.mode)){(S.mode==='heli'?heliStep:balStep)(dt,mag,dh,head);return}
  if(S.air){airStep(dt,mag,dh,top,cfg);return}
 /* a vortex lifts anyone on foot or on a bike */
 if((S.mode==='foot'||S.mode==='ebike')&&S.cool<=0)for(const v of L.VORTEX)if(Math.hypot(S.x-v.x,S.z-v.z)<2.8){launch(30);S.vort=v;S.cool=7;toast(v.n+' vortex. Tap for tricks',2.2);for(const[i,f]of[392,523,659,784].entries())note(f,.6,.07,'sine',i*.12);ev('vortex',v);return}
 if(S.mode==='raft'||S.mode==='jet'){boatStep(dt,mag,dh,head,cfg);return}
 /* ---- on the ground or the water ---- */
 if(WATER(S.mode)){const mx=cfg.t;
  let tr=mag>.12?clamp(dh*2.6,-mx,mx):0;S.turn=lerp(S.turn,tr,Math.min(1,dt*3.6));S.yaw+=S.turn*dt;const want=(mag>.12?Math.max(.5,mag):S.speed>3?.4:0)*top;S.speed=lerp(S.speed,want,Math.min(1,dt*(S.speed<want?cfg.a/9:S.speed>cfg.b*1.05?.2:.6)));
  let nx=S.x+fx*S.speed*dt,nz=S.z+fz*S.speed*dt;if(waterY(nx,nz)===null&&W.land(nx,nz)>2.4){S.speed*=-.25;nx=S.x;nz=S.z;S.yaw+=dh>0?.05:-.05}[nx,nz]=W.bump(nx,nz,.8,S.y);S.x=nx;S.z=nz;edge();const wy=waterY(S.x,S.z);if(wy===null){S.y=Math.max(S.y,floorAt(S.x,S.z,S.y+2));auto();return}
  /* the foil holds its height and the water moves underneath */
  if(S.fy===undefined){S.fy=S.y;S.fv=0}const tg=S.craft===1?.03+.10*sm(4,16,S.speed):lerp(.30,1.25,sm(.5,3.5,S.speed)),n=Math.max(1,Math.ceil(dt/.009)),q=dt/n;for(let i=0;i<n;i++){S.fv+=((tg-S.fy)*9-S.fv*6)*q;S.fy+=S.fv*q}{const wv=L.inLake(S.x,S.z)?W.waveNow(S.x,S.z,S.t):0;if(S.wv===undefined)S.wv=wv;const o=S.wv;S.wv=lerp(S.wv,wv,Math.min(1,dt*10));S.wvv=lerp(S.wvv||0,(S.wv-o)/Math.max(dt,.004),Math.min(1,dt*12))}S.y=S.fy+S.wv;
  {surf.at(S.x,S.z);const v=pop(S,dt,surf.k,S.wvv,S.wv,surf.H*.45*swell.k);if(v){launch(v);S.cool=.6;sfx.jump();sfx.splash(.4);toast('Off the set!',.9);burst(12,S.x-fx*1.4,S.y-.4,S.z-fz*1.4,{s:.4,v:5,c:0xf6fbf8,l:.6});return}}
  S.bank=lerp(S.bank,clamp(S.turn*.26*Math.min(1,S.speed/8),-.75,.75),Math.min(1,dt*6));S.vg=0;auto();return}
 /* slopes under you, along the way you point and across */
 const e=S.mode==='rc'?.5:S.mode==='car'?1.8:S.mode==='truck'||S.mode==='rover'?1.5:.9,hf=floorAt(S.x+fx*e,S.z+fz*e,S.y+1.5),hb=floorAt(S.x-fx*e,S.z-fz*e,S.y+1.5),rx=Math.cos(S.yaw),rz=-Math.sin(S.yaw),hr=floorAt(S.x+rx*e,S.z+rz*e,S.y+1.5),hl=floorAt(S.x-rx*e,S.z-rz*e,S.y+1.5);
 const foot=S.mode==='foot',pipe=inPipe(S.x,S.z,2),pk=parkAt(S.mode,S.x,S.z);let sF=(hf-hb)/(2*e),sL=(hr-hl)/(2*e);S.sF=sF;S.sL=sL;
 const cs=1/Math.sqrt(1+sF*sF);
 if(S.mode==='ski'){/* gravity does the work. Turning scrubs speed, Boost is a tuck, pulling back is a snowplough */
  const tuck=S.boosting,r_=clamp(dh*3,-cfg.t,cfg.t)*(tuck?.55:1)*Math.min(1,.4+S.speed/8);S.turn=lerp(S.turn,mag>.12?r_:0,Math.min(1,dt*6));S.yaw+=S.turn*dt;S.speed-=11.5*sF*cs*dt;S.speed-=S.speed*((tuck?.10:.20)+Math.abs(S.turn)*.13)*dt;const want=mag>.12?(tuck?cfg.b:cfg.v):0;if(S.speed<want&&sF<.5)S.speed+=cfg.a*dt;if(mag>.12&&Math.abs(dh)>2)S.speed-=S.speed*1.8*dt;if(mag<=.12&&Math.abs(sF)<.12)S.speed-=S.speed*.5*dt;if(sF>.45&&S.speed<1&&mag>.12)S.speed=1.6;S.speed=clamp(S.speed,0,54);S.bank=lerp(S.bank,clamp(S.turn*.26*Math.min(1,S.speed/10),-.75,.75),Math.min(1,dt*8));
  if(S.speed>7&&Math.random()<dt*(10+Math.abs(S.turn)*30))puff(S.x+fx*.3,S.y+.1,S.z+fz*.3,{s:.26+Math.abs(S.turn)*.09,v:1.6,up:1.6,c:0xffffff,l:.6,vx:rx*S.turn*2.6,vz:rz*S.turn*2.6})}
 else if(foot){S.yaw+=clamp(dh,-cfg.t*dt,cfg.t*dt);S.speed=lerp(S.speed,mag*top*(sF>.6?.7:1),Math.min(1,dt*8))}
 else{const lim=cfg.t*(S.mode==='car'?lerp(1.2,.7,sm(8,30,S.speed)):1);if(mag>.12){const r=clamp(dh*3.4,-lim,lim)*Math.min(1,.35+S.speed/7);S.turn=lerp(S.turn,r,Math.min(1,dt*7));S.yaw+=S.turn*dt}else S.turn=lerp(S.turn,0,dt*8);
  const want=mag*top*(Math.abs(dh)>2.1&&S.speed>6?.35:1);if(S.speed<want)S.speed+=Math.min(want-S.speed,cfg.a*(S.boosting?1.6:1)*dt);else S.speed-=(S.speed-want)*dt*(mag>.12?(S.speed>cfg.b*1.03?.13:.55):S.speed>cfg.b*1.03?.3:1.3);S.speed-=(pipe||pk?.12:cfg.h)*cfg.g*sF*cs*dt;if(S.speed<0)S.speed=mag>.1?1.2:0;if((pipe||pk&&Math.abs(sF)>.3)&&mag>.3&&S.speed<9)S.speed+=(S.mode==='rc'?22:16)*dt;if(pk&&mag<=.3&&S.speed<1.5&&sF>.7){S.yaw+=Math.PI;S.speed=4}S.bank=lerp(S.bank,clamp(S.turn*(S.mode==='car'||S.mode==='truck'||S.mode==='rover'?-.05:S.mode==='rc'?-.06:.20)*Math.min(1,S.speed/9),-.6,.6),Math.min(1,dt*8))}
 fx=-Math.sin(S.yaw);fz=-Math.cos(S.yaw);const run=S.speed*(S.mode==='truck'?Math.max(cs,.62):cs)*dt;let nx=S.x+fx*run,nz=S.z+fz*run,hit;if(S.slide){nx+=S.slide[0]*6*dt;nz+=S.slide[1]*6*dt;if((S.slide[2]-=dt)<0)S.slide=null}[nx,nz,hit]=W.bump(nx,nz,S.mode==='car'||S.mode==='truck'||S.mode==='rover'?1.5:.55,S.y+.3);if(hit&&S.mode==='rc'&&S.speed>4&&-(fx*hit[0]+fz*hit[1])>.35){launch(15);S.hop=.6;S.over=.8;sfx.jump();return}if(hit&&S.speed>7){const b=-(fx*hit[0]+fz*hit[1]);if(b>.5){S.speed*=.35;sfx.thud();F.ev.go('bonk')}}
 let h=floorAt(nx,nz,S.y+(foot?.9:.6));const w=waterY(nx,nz);
 if(!pipe&&!pk&&run>1e-4){const up=(h-S.y)/run,lim=(S.mode==='car'&&segNear(S.x,S.z).d<6?2.6:cfg.l)*(S.boosting?1.35:1);if(up>lim&&w===null){if(foot&&S.cool<=0&&tryClimb(nx,nz,fx,fz,mag))return;const hx=(floorAt(nx,S.z,S.y+.6)-S.y)/(Math.abs(nx-S.x)+1e-4),hz=(floorAt(S.x,nz,S.y+.6)-S.y)/(Math.abs(nz-S.z)+1e-4);if(hx<=lim)nz=S.z;else if(hz<=lim)nx=S.x;else{nx=S.x;nz=S.z;S.speed*=.4}h=floorAt(nx,nz,S.y+.6)}}
 const px=S.x,pz=S.z;S.x=nx;S.z=nz;edge();
 if(w!==null&&h<w){const wy=W.waveNow(nx,nz,S.t);if(S.y>wy+1.4){launch(Math.min(S.vg,8));return}S.y=wy;setMode(wmode(nx,nz));S.fy=S.wv=S.lwy=undefined;if(S.mode!=='raft')S.speed=Math.max(S.speed,11);burst(6,S.x-fx*1.6,wy+.1,S.z-fz*1.6,{s:.28,v:3.2,c:0xf6fbf8,l:.4});return}
 const vg=(h-S.y)/Math.max(dt,.004);
 /* any lip in the skateparks */
 if(pk&&S.speed>5&&S.psF>.75&&S.vg-vg>cfg.k*.6){const c=1/Math.sqrt(1+S.psF*S.psF),up=S.speed*S.psF*c,[gx,gz]=gradB(px,pz,fx,fz),s=Math.hypot(gx,gz)||1,ux=gx/s,uz=gz/s,ca=fx*ux+fz*uz;let deck=0;for(const q of[2.5,5])if(Math.abs(floorAt(S.x+ux*q,S.z+uz*q,h+2)-h)<2)deck++;
  const vy=clamp(up*(S.mode==='rc'?1.45:S.mode==='rover'?.8:1.12),S.mode==='rc'?11:S.mode==='rover'?6:10,26);
  /* a flat deck behind the lip: go up, turn, and drop back in. Boost carries you onto the deck instead. A ridge: sail over and land down the far side */
  if(deck===2&&!S.boosting&&ca>.35&&S.psF>1.2){S.x=px;S.z=pz;S.vert={ux,uz,tx:-uz,tz:ux,vt:clamp(S.speed*(fx*-uz+fz*ux)*.8,-9,9),y0:S.y,yaw:S.yaw,T:2*vy/cfg.g,free:1};S.x-=ux*.6;S.z-=uz*.6;launch(vy);S.vert.t=0;S.pipeK='park';sfx.lip();return}
  S.y=Math.max(S.y,h);S.speed=Math.max(S.speed*c,S.boosting?9:4.5);launch(vy);sfx.lip();return}
 /* does the ground fall away faster than you do */
 /* wave rock: at the lip you go straight up, swing round the curve and come back down it, facing the way you came */
 if(S.mode==='rc'&&S.speed>4){/* the quarter pipes round the rim: straight up, turn, and back in */const q=L.RCP.at(S.x,S.z),ca=q?fx*q.nx+fz*q.nz:0;if(q&&ca>.22&&q.v>q.R*.82&&q.v<q.R+1.4&&q.e>.9){const tx=-q.nz,tz=q.nx,vy=clamp(S.speed*ca*1.02,9,22);S.vert={ux:q.nx,uz:q.nz,tx,tz,vt:clamp(S.speed*(fx*tx+fz*tz)*.8,-9,9),y0:S.y,yaw:S.yaw,T:2*vy/cfg.g,free:1};S.x-=q.nx*.5;S.z-=q.nz*.5;launch(vy);S.vert.t=0;sfx.lip();return}}
 if(S.mode==='rc'&&S.speed>4){/* and the big rim round the outside does the same */const e=.6,r=L.gobR(S.x,S.z);if(r>-2.4&&r<1&&S.y>L.GRIM.H*.62){let ux=L.gobR(S.x+e,S.z)-L.gobR(S.x-e,S.z),uz=L.gobR(S.x,S.z+e)-L.gobR(S.x,S.z-e);const n=Math.hypot(ux,uz)||1;ux/=n;uz/=n;const ca=fx*ux+fz*uz;if(ca>.22){const tx=-uz,tz=ux,vy=clamp(S.speed*ca*1.02,9,22);S.vert={ux,uz,tx,tz,vt:clamp(S.speed*(fx*tx+fz*tz)*.8,-9,9),y0:S.y,yaw:S.yaw,T:2*vy/cfg.g,free:1};S.x-=ux*.5;S.z-=uz*.5;launch(vy);S.vert.t=0;sfx.lip();return}}}
 if(S.mode!=='foot'&&!WATER(S.mode)&&S.speed>5)for(const b of L.BOWLS){const dx=S.x-b[0],dz=S.z-b[1],d=Math.hypot(dx,dz);if(d<b[2]*.70||d>b[2]+1.5||S.y<b[4]+b[3]*.50)continue;const ux=dx/d,uz=dz/d,ca=fx*ux+fz*uz;const oh=Math.atan2(-ux,-uz);if(b[2]>40){/* the crater is so big you fly out over the rim, hang there, and come back down the wall */if(ca<.3||Math.abs(wrap(oh-b[5]))<.16||Math.abs(wrap(oh-b[7]))<.16)continue;S.outN=S.t-(S.outT||-99)<9&&Math.abs(wrap(oh-S.outH))<.6?S.outN+1:0;S.outT=S.t;S.outH=oh;if(S.boosting&&S.outN>=1||S.outN>=2){S.outN=0;S.speed=Math.max(13,S.speed*.7);launch(11);S.hop=1;S.cool=.4;sfx.lip();toast('Out over the rim',.9);return}const tx=-uz,tz=ux,vt=clamp(S.speed*(fx*tx+fz*tz)*.7,-12,12),vy=clamp(S.speed*ca*.62,8,17);S.vert={ux,uz,tx,tz,vt,y0:S.y,yaw:S.yaw,T:2*vy/cfg.g,c:b,sg:-1,r:Math.min(d-.5,b[2]-1.2)};S.x-=ux*.5;S.z-=uz*.5;launch(vy);S.vert.t=0;S.pipeK='crater';sfx.lip();return}
  if(ca<.3||Math.abs(wrap(oh-b[5]))<9/b[2]||Math.abs(wrap(oh-b[7]))<9/b[2])continue;
  /* boost clears the rim. So does asking for the same way out three times */
  S.outN=S.t-(S.outT||-99)<7&&Math.abs(wrap(oh-S.outH))<.9?S.outN+1:0;S.outT=S.t;S.outH=oh;if(S.boosting||S.outN>=2){S.outN=0;S.speed=Math.max(11,S.speed*.7);launch(13.5);S.hop=1;S.cool=.4;sfx.lip();toast('Over the rim',.9);return}
  /* a bowl is the same thing inside out: up over the lip, round, and back down the stripes */
  const tx=-uz,tz=ux,vt=clamp(S.speed*(fx*tx+fz*tz)*.5,-7,7),vy=clamp(S.speed*ca*.95,10,23);S.vert={ux,uz,tx,tz,vt,y0:S.y,yaw:S.yaw,T:2*vy/cfg.g,c:b,sg:-1,r:Math.min(d-.5,b[2]-1.2)};S.x-=ux*.5;S.z-=uz*.5;launch(vy);S.vert.t=0;S.pipeK='bowl';sfx.lip();return}
 if(S.mode!=='foot'&&!WATER(S.mode)&&S.speed>5)for(const q of L.WAVES){const dx=q[0]-S.x,dz=q[1]-S.z,d=Math.hypot(dx,dz);if(d>q[2]*.35||d<.3||S.y<q[4]+q[3]*.45||S.y>q[4]+q[3]+6)continue;const ux=dx/d,uz=dz/d,ca=fx*ux+fz*uz;if(ca<.3)continue;
  const tx=-uz,tz=ux,vt=clamp(S.speed*(fx*tx+fz*tz)*.5,-7,7),vy=clamp(S.speed*ca*.95,10,24);S.vert={ux,uz,tx,tz,vt,y0:S.y,yaw:S.yaw,T:2*vy/cfg.g,c:q,r:d+.5};S.x-=ux*.5;S.z-=uz*.5;launch(vy);S.vert.t=0;S.pipeK='rock';sfx.lip();return}
 /* humps: cross the top from any side and you fly */
 if(S.mode!=='foot'&&S.mode!=='car'&&S.speed>6)for(const q of L.HUMPS){if(Math.hypot(q[0]-S.x,q[1]-S.z)>q[2]*.6)continue;if((q[0]-px)*fx+(q[1]-pz)*fz>0&&(q[0]-S.x)*fx+(q[1]-S.z)*fz<=0){const vy=clamp(S.speed*(S.mode==='rc'?.56:S.mode==='truck'?.52:S.mode==='ski'?.40:S.mode==='rover'?.34:.48),5,S.mode==='moto'||SNOW(S.mode)?16:13);if(vy>6)sfx.jump();launch(vy);return}}
 if(S.vg-vg>cfg.k&&S.speed>(foot?2:4)||(!(pk||pipe)||S.vg>-3)&&(S.y-h>1.1||S.speed>2&&(S.y-h)/Math.max(run,.02)>(foot?1.6:2.4))){let vy=clamp(Math.min(S.vg,S.speed*.8),foot?-2:-6,30);
  if(S.mode!=='foot'&&vy>3)sfx.jump();launch(vy);return}
 if(unjam(dt,mag,head,px,pz,run,hit))return;
 S.vg=vg>0?vg:lerp(S.vg,vg,.5);S.psF=sF;S.y=h;if(foot)S.ph+=S.speed*dt*1.05;S.roll+=S.speed*dt;S.crank+=S.speed*dt*.55;S.stride=(S.stride||0)+S.speed*dt*.62;
 
 if(S.mode==='truck'&&S.speed>3&&Math.random()<dt*(3+S.speed*.5))puff(S.x-fx*1.8+rand(-1,1),S.y+.2,S.z-fz*1.8+rand(-1,1),{s:.42,v:1.4,up:1,c:dustC(),l:.8,vx:-fx*2,vz:-fz*2});
 if(S.speed>9&&!['foot','car','truck','ski'].includes(S.mode)){const k=W.kindAt(S.x,S.z);if(k!==7&&k!==3&&k!==8)if(Math.random()<dt*(S.mode==='moto'||S.mode==='sled'?38:S.mode==='rover'?26:15))puff(S.x-fx,S.y+.15,S.z-fz,{s:S.mode==='sled'?.36:.24,v:2.2,c:dustC(),l:.5,vx:-fx*S.speed*.2,vz:-fz*S.speed*.2})}
 auto()}
/* pushing but not moving? hop the ledge, climb the bank, slide round the wall, or as a last resort go back a few metres */
const crumbs=[];
function unjam(dt,mag,head,px,pz,run,hit){const mv=Math.hypot(S.x-px,S.z-pz);if(mag>.3&&mv<Math.max(.012,run*.25)&&S.cool<=0&&S.x>L.X0+14&&S.x<L.X1-14&&S.z>L.Z0+14&&S.z<L.Z1-14)S.jam=(S.jam||0)+dt;else{S.jam=Math.max(0,(S.jam||0)-dt*2);if(mv>.03&&!S.jam){const c=crumbs[0];if(!c||Math.hypot(c[0]-S.x,c[1]-S.z)>4){crumbs.unshift([S.x,S.z]);if(crumbs.length>8)crumbs.pop();}}}
 if(S.jam<.28)return false;S.jam=0;const hx=-Math.sin(head),hz=-Math.cos(head);if(S.t-(S.jamT||-99)>5||Math.hypot(S.x-(S.jx||0),S.z-(S.jz||0))>5){S.jams=0;S.jx=S.x;S.jz=S.z}S.jamT=S.t;S.jams++;
 if(S.jams>5){const c=crumbs[Math.min(2,crumbs.length-1)];if(c){S.x=c[0];S.z=c[1];S.y=floorAt(S.x,S.z,S.y+6);S.speed=4;S.jams=0;S.vg=0;crumbs.length=0;toast('Back on track',1);return true}}
 if(parkAt(S.mode,S.x,S.z)){/* no climbing here: roll back down and go again */const[gx,gz]=gradB(S.x,S.z,hx,hz),s=Math.hypot(gx,gz);S.yaw=s>.3?Math.atan2(gx,gz):S.yaw+2.2;S.speed=8;S.stick=undefined;S.vg=0;if(s<=.3){launch(9);S.hop=.6}return true}
 let rise=0;for(const q of[1,2,3.5,5,7])rise=Math.max(rise,ground(S.x+hx*q,S.z+hz*q)-S.y);
 if(rise>3&&S.jams%2){const[gx,gz]=grad(S.x+hx*1.6,S.z+hz*1.6),s=Math.hypot(gx,gz);if(s>.7&&(gx*hx+gz*hz)/s>.15&&!inPipe(S.x+hx*3,S.z+hz*3)){startClimb(gx/s,gz/s,s);return true}}
 if(hit&&rise<1.2){const tx=-hit[1],tz=hit[0],k=tx*hx+tz*hz>=0?1:-1;S.yaw=Math.atan2(-tx*k,-tz*k);S.speed=Math.max(S.speed,6);S.slide=[tx*k,tz*k,.45];return true}
 S.yaw=head;S.speed=Math.max(S.speed,7);launch(9.5+Math.min(4,rise*1.4));S.hop=.8;S.cool=.25;sfx.jump();return true}
const edge=()=>{S.x=clamp(S.x,L.X0+10,L.X1-10);S.z=clamp(S.z,L.Z0+10,L.Z1-10)};
function auto(){if(S.air||S.climb||S.grind||FLY(S.mode))return;
 for(const p of W.PADS){const d=Math.hypot(p.x-S.x,p.z-S.z);if(S.padOut===p){if(d>8)S.padOut=null}else if(d<(p.k==='heli'?3.8:4.2)&&Math.abs(S.y-p.y)<2&&S.mode!=='rc'&&!WATER(S.mode)){board(p);return}}
 const m=pick(S.x,S.z,S.y);if(m!==S.mode){if(WATER(m))S.fy=S.wv=S.lwy=undefined;setMode(m);if(m==='foot'&&deckHere()?.k==='dive')S.speed=Math.min(S.speed,5)}}
/* ---- the rivers. The current carries you; the stick only leans on it ---- */
const flowOf=(q,m)=>m==='raft'?5.6+24*Math.max(0,q.sl)+1.8*q.a:1.1+7*Math.max(0,q.sl);
function boatStep(dt,mag,dh,head,cfg){const raft=S.mode==='raft',q=W.riverInfo(S.x,S.z);if(!q){auto();return}
 const top=S.boosting?cfg.b:cfg.v,fl=flowOf(q,S.mode),down=Math.atan2(-q.fx,-q.fz);
 const tr=mag>.12?clamp(dh*2.6,-cfg.t,cfg.t):raft?clamp(wrap(down-S.yaw)*.8,-.7,.7):0;S.spin=(S.spin||0)*Math.exp(-dt*1.6);S.turn=lerp(S.turn,tr,Math.min(1,dt*(raft?2.4:5)));S.yaw+=(S.turn+S.spin)*dt;
 const want=(mag>.12?Math.max(.4,mag):0)*top;S.speed=lerp(S.speed,want,Math.min(1,dt*(S.speed<want?cfg.a/7:raft?.8:S.speed>cfg.b*1.05?.3:.9)));S.row=(S.row||0)+dt*(raft?mag*(S.boosting?1.7:1):0);S.pull=lerp(S.pull||0,raft?mag:0,Math.min(1,dt*4));
 const fx=-Math.sin(S.yaw),fz=-Math.cos(S.yaw);if(!raft){const u=fx*q.fx+fz*q.fz;S.speed=Math.max(0,S.speed+11*q.sl*u*dt*(u<0?1:.5))}
 let vx=fx*S.speed+q.fx*fl,vz=fz*S.speed+q.fz*fl,nx=S.x+vx*dt,nz=S.z+vz*dt,hit;[nx,nz,hit]=W.bump(nx,nz,raft?1.5:.7,S.y);
 if(hit){const b=-(vx*hit[0]+vz*hit[1])/(Math.hypot(vx,vz)||1);if(b>.4&&(S.bmpT||0)<S.t){S.bmpT=S.t+.6;S.spin=(Math.random()<.5?-1:1)*(raft?3.2:2);S.speed*=.6;sfx.thud();burst(16,S.x,S.y+.6,S.z,{s:.45,v:6,up:1.6,c:0xf6fbf8,l:.6});if(raft)toast(['Bumper boats','High side!','Rock on the left'][Math.random()*3|0],.9)}}
 /* the bank: it holds you in the river unless you really mean to get out */
 const n=W.riverInfo(nx,nz),e=q.o.w-(raft?1.7:.7);if(n&&(n.d>e||waterY(nx,nz)===null)){const s=Math.sign(n.u)||1,rx=-n.fz*s,rz=n.fx*s,push=mag>.3?-Math.sin(head)*rx-Math.cos(head)*rz:0;S.out=push>.55?(S.out||0)+dt:0;if(S.out>(raft?.45:.16)){const X=S.x+rx*4.2,Z=S.z+rz*4.2,h=floorAt(X,Z,S.y+3);if(h<S.y+3.6){S.x=X;S.z=Z;S.y=h;S.out=0;S.speed=6;S.yaw=Math.atan2(-rx,-rz);S.vg=0;setMode(pick(X,Z,h));return}}
   const over=Math.max(0,n.d-e);nx-=rx*over;nz-=rz*over;if(over>.02&&!raft)S.speed*=1-Math.min(1,dt*1.2);if(raft&&over>.02)S.spin+=clamp(s*.4,-.4,.4)*dt*4}else S.out=0;
 S.x=nx;S.z=nz;edge();if(S.x<L.X0+13&&raft){travel(L.SPOTS.findIndex(s=>s.n==='Grand Canyon'));toast('Shuttle back to the put-in',2);return}
 const wy=W.waveNow(S.x,S.z,S.t),vw=S.lwy===undefined?0:(wy-S.lwy)/Math.max(dt,.004);S.lwy=wy;const vs=lerp(S.vws||0,vw,Math.min(1,dt*16));S.vws=vs;
 const go=Math.hypot(vx,vz);if((S.vwp||0)-vs>cfg.k&&go>7){const up=clamp((S.vwp||0)*(raft?.95:1.05),0,raft?8:11);S.vwp=0;S.fvx=q.fx*fl;S.fvz=q.fz*fl;S.wet=1;launch(up);burst(raft?14:8,S.x,wy+.2,S.z,{s:.4,v:4.5,up:1.4,c:0xf6fbf8,l:.5});if(up>3)sfx.jump();return}
 S.vwp=Math.max(vs,(S.vwp||0)-dt*26);S.y=lerp(S.y,wy,1-Math.exp(-dt*22));S.bank=lerp(S.bank,clamp(S.turn*(raft?.05:.20)*Math.min(1,S.speed/8),-.5,.5),Math.min(1,dt*6));S.vg=0;
 const wild=q.a>.4||q.sl>.12;if(wild&&Math.random()<dt*26)puff(S.x+fx*(raft?2.4:1)+rand(-1.2,1.2),wy+.4,S.z+fz*(raft?2.4:1)+rand(-1.2,1.2),{s:.34,v:3.2,up:1.7,c:0xf6fbf8,l:.5});else if(!raft&&S.speed>6&&Math.random()<dt*20)puff(S.x-fx*1.1,wy+.2,S.z-fz*1.1,{s:.2,v:1.4,up:1.8,c:0xf6fbf8,l:.4,vx:-fx*3,vz:-fz*3});
 S.rapid=lerp(S.rapid||0,wild?1:0,dt*3);const nm=q.o.d.find(d=>q.s>d.s-16&&q.s<d.s+10);if(nm&&S.rapidN!==nm){S.rapidN=nm;banner(nm.n,raft?(nm.h>3?'Hold on':'Paddle forward'):'')}else if(!nm)S.rapidN=null;auto()}
/* ---- the helicopter and the balloon ---- */
function board(p){S.pad=p;S.trick=null;S.combo=[];S.glide=false;S.x=p.x;S.z=p.z;setMode(p.k==='heli'?'heli':'balloon');S.y=p.y;S.speed=0;S.vy=0;S.lift=0;S.bx=S.bz=0;S.sky=0;S.hAlt=0;const k=p.k;if(!S['flew'+k]){S['flew'+k]=1;toast(k==='heli'?(XR.on?'Trigger up, grip down, A jumps out':'Up climbs, Down sinks'):(XR.on?'Trigger: burner. Grip: sink. Stick: puff yourself along':'Hold Burner to rise. The stick blows you along'),3.4)}sfx.chute()}
const under=()=>Math.max(floorAt(S.x,S.z,S.y+1),waterY(S.x,S.z)??-99);
function heliStep(dt,mag,dh){S.lift=Math.min(1,(S.lift||0)+dt*.8);const up=boostHeld||input.boost,dn=downHeld||input.down,w0=waterY(S.x,S.z),fl=Math.max(floorAt(S.x,S.z,S.y+1),w0===null?-99:w0+1.2),h=S.y-fl,grounded=h<.12&&!up;
 S.boosting=up;const vyT=up?17*S.lift:dn?-19:h<4&&mag<.12?-3.5:0;S.vy=lerp(S.vy,vyT,Math.min(1,dt*2.6));
 if(S.fpv){/* from the seat: left and right turn her, up flies forward */const sx=clamp(input.x+kx(),-1,1),sy=clamp(input.y+ky(),-1,1);S.turn=lerp(S.turn,grounded?0:-sx*1.35,Math.min(1,dt*3));S.yaw+=S.turn*dt;S.speed=lerp(S.speed,grounded?0:clamp(-sy,-.4,1)*M.heli.v,Math.min(1,dt*1.1))}
 else if(mag>.12&&!grounded){const q=clamp(dh*2.2,-1.8,1.8);S.turn=lerp(S.turn,q,Math.min(1,dt*3));S.yaw+=S.turn*dt}else S.turn=lerp(S.turn,0,dt*3);if(!S.fpv)S.speed=lerp(S.speed,grounded?0:mag*M.heli.v*(Math.abs(dh)>1.8?.4:1),Math.min(1,dt*1.1));
 const fx=-Math.sin(S.yaw),fz=-Math.cos(S.yaw);let nx=S.x+fx*S.speed*dt,nz=S.z+fz*S.speed*dt,hit;[nx,nz,hit]=W.bump(nx,nz,2.4,S.y+.4);if(hit)S.speed*=.9;const g=Math.max(floorAt(nx,nz,S.y+1),waterY(nx,nz)??-99);if(g>S.y+1.6){nx=S.x;nz=S.z;S.speed*=.7;S.vy=Math.max(S.vy,6)}
 S.x=nx;S.z=nz;edge();S.y=clamp(S.y+S.vy*dt,Math.max(floorAt(S.x,S.z,S.y+1),(waterY(S.x,S.z)??-99)+1),270);if(S.y>=269&&up)toast('That is as high as she goes',1);S.bank=lerp(S.bank,clamp(S.turn*.22*Math.min(1,S.speed/14),-.4,.4),dt*4);S.vg=0;S.high=0;S.hAlt=h;
 for(const p of W.PADS)if(p.k==='heli'&&p!==S.pad&&h<.5&&Math.hypot(p.x-S.x,p.z-S.z)<6){S.pad=p;ev('pad',p)}
 if(h<9&&h>.3&&Math.random()<dt*26){const a=Math.random()*6.283,q=3+Math.random()*2;puff(S.x+Math.cos(a)*q,fl+.2,S.z+Math.sin(a)*q,{s:.3,v:.6,vx:Math.cos(a)*6,vz:Math.sin(a)*6,c:w0!==null?0xf6fbf8:dustC(),l:.6})}}
/* the balloon: heat lifts it slowly, the wind changes with height, and the stick blows it wherever you like */
const windAt=y=>{const a=y*.016+.4,v=1.2+Math.min(3,y*.018);return[Math.cos(a)*v,Math.sin(a)*v]};
function balStep(dt,mag,dh,head){const up=boostHeld||input.boost,dn=downHeld||input.down,w0=waterY(S.x,S.z),fl=Math.max(floorAt(S.x,S.z,S.y+1),w0===null?-99:w0),h=S.y-fl;S.boosting=up;S.fire=up?1:0;
 const vyT=up?10.5:dn?-9:h>1?-.5:0;S.vy=lerp(S.vy,vyT,Math.min(1,dt*(up?1.1:.9)));const[wx,wz]=windAt(S.y),k=sm(1,14,h),off=h>.25;const tx=off?wx*k+(mag>.12?-Math.sin(head)*mag*M.balloon.v:0):0,tz=off?wz*k+(mag>.12?-Math.cos(head)*mag*M.balloon.v:0):0,e=Math.min(1,dt*(mag>.12?.9:.45)*(off?1:6));S.bx=lerp(S.bx||0,tx,e);S.bz=lerp(S.bz||0,tz,e);
 let nx=S.x+S.bx*dt,nz=S.z+S.bz*dt;const g=Math.max(floorAt(nx,nz,S.y+1),waterY(nx,nz)??-99);if(g>S.y+.4){S.vy=Math.max(S.vy,Math.min(8,2+(g-S.y)*2));if(g>S.y+1.6){nx=S.x;nz=S.z;S.bx*=-.3;S.bz*=-.3}}
 S.x=nx;S.z=nz;edge();S.y=clamp(S.y+S.vy*dt,under(),250);S.speed=Math.hypot(S.bx,S.bz);if(S.speed>2&&off)S.yaw+=clamp(wrap(Math.atan2(-S.bx,-S.bz)-S.yaw),-.35*dt,.35*dt);S.bank=lerp(S.bank,0,dt*2);S.vg=0;S.high=0;S.hAlt=h;S.turn=0;if(up&&(S.burnT=(S.burnT||0)-dt)<0){S.burnT=.42;sfx.burn()}if(!up)S.burnT=0;if(S.y>=249&&up)toast('The air is thin up here',1);
 for(const p of W.PADS)if(p.k==='bal'&&p!==S.pad&&h<.5&&Math.hypot(p.x-S.x,p.z-S.z)<7){S.pad=p;ev('pad',p)}}
function bail(){const h=S.y-under(),bal=S.mode==='balloon';let near=null;for(const p of W.PADS)if(Math.hypot(p.x-S.x,p.z-S.z)<7)near=p;S.padOut=near;const v=S.speed,vy=S.vy,a=bal&&v>1?Math.atan2(-S.bx,-S.bz):S.yaw;
 if(h<1.6){S.pad=null;S.x+=Math.cos(S.yaw)*5.2;S.z-=Math.sin(S.yaw)*5.2;edge();S.y=floorAt(S.x,S.z,S.y+1);S.speed=0;S.mode='foot';setMode(pick(S.x,S.z,S.y));return}
 if(bal)F.abandon(S.x,S.y,S.z);S.pad=null;const y=S.y;setMode('foot');S.yaw=a;S.stick=undefined;S.y=y-(bal?0:1.2);if(bal){S.x-=Math.sin(a)*2.2;S.z-=Math.cos(a)*2.2}launch(bal?5:Math.min(0,vy)-1);S.speed=Math.max(3,v*.8);S.cool=.4;if(h>24){S.sky=1;S.from=bal?'balloon':'heli';toast('Freefall! Tap Chute when you like',1.8);sfx.whoosh()}}
function airStep(dt,mag,dh,top,cfg){S.airT+=dt;const foot=S.mode==='foot';
 if(S.vert){const v=S.vert;v.t+=dt;S.vy-=cfg.g*dt;if(v.c){const q=v.sg||1,dx=(v.c[0]-S.x)*q,dz=(v.c[1]-S.z)*q,d=Math.hypot(dx,dz)||1;v.ux=dx/d;v.uz=dz/d;v.tx=-v.uz;v.tz=v.ux}S.x+=v.tx*v.vt*dt;S.z+=v.tz*v.vt*dt;if(v.c){const dx=S.x-v.c[0],dz=S.z-v.c[1],d=Math.hypot(dx,dz)||1;S.x=v.c[0]+dx/d*v.r;S.z=v.c[1]+dz/d*v.r}S.y+=S.vy*dt;const h=floorAt(S.x,S.z,S.y+1);S.high=Math.max(S.high,S.y-v.y0);
    if(S.y<=(v.free?h:Math.max(h,v.y0-.6))&&S.vy<0){const sp=Math.hypot(S.vy,v.vt);S.air=false;S.y=Math.min(S.y,floorAt(S.x,S.z,S.y+1));S.y=floorAt(S.x-v.ux*.25,S.z-v.uz*.25,S.y+1);S.x-=v.ux*.25;S.z-=v.uz*.25;S.yaw=Math.atan2(-(-v.ux*-S.vy+v.tx*v.vt),-(-v.uz*-S.vy+v.tz*v.vt));S.speed=sp*.99;S.vg=-S.speed*.97;S.psF=-1;S.stick=undefined;land();sfx.land()}return}
 const rate=foot?2.2:1.2;if(S.glide){/* pull a toggle and the turn builds; let go and it winds down */S.gw=lerp(S.gw||0,mag>.12?clamp(dh*1.7,-1.25,1.25):0,1-Math.exp(-dt*2.3));S.yaw+=S.gw*dt}else if(mag>.12)S.yaw+=clamp(dh,-rate*dt,rate*dt);const fx=-Math.sin(S.yaw),fz=-Math.cos(S.yaw);
 if(S.glide)S.speed=lerp(S.speed,S.boosting?24:14.5,dt*1.6);else if(foot)S.speed=lerp(S.speed,S.sky?mag*15:Math.max(S.speed*.7,mag*8),dt*1.2);
 let nx=S.x+(fx*S.speed+(S.fvx||0))*dt,nz=S.z+(fz*S.speed+(S.fvz||0))*dt;S.over=Math.max(0,(S.over||0)-dt);if(!(S.over>0))[nx,nz]=W.bump(nx,nz,.6,S.y);let h=floorAt(nx,nz,S.y+.6);const wheels=!foot&&!WATER(S.mode)&&!S.glide,pk=parkAt(S.mode,nx,nz);
 /* skatepark country: whatever you meet, you land on it and roll */
 if(pk&&h>S.y&&h<S.y+6&&S.airT>.12){S.x=nx;S.z=nz;S.y=h;roll();return}
 S.hop=Math.max(0,(S.hop||0)-dt);if(h>S.y+(S.hop>0?3.6:1.3)){if(foot&&S.cool<=0&&S.airT>.2&&tryClimb(nx,nz,fx,fz,1)){S.glide=false;return}nx=S.x;nz=S.z;h=floorAt(nx,nz,S.y+.6);S.speed*=.55}
 S.x=nx;S.z=nz;edge();
 if(S.glide)S.vy=lerp(S.vy,S.boosting?-9:-2.4-3.4*Math.abs(SW.a)+(S.flare||0)*.9,dt*2.6);else{S.vy-=cfg.g*dt;if(foot)S.vy=Math.max(S.vy,S.sky?-36:-28)}
 S.y+=S.vy*dt;if(S.hop>0&&S.vy>0&&S.y<h)S.y=Math.min(h,S.y+dt*34);const w=waterY(S.x,S.z),wy=w===null?-99:(S.mode==='foil'&&S.craft!==1?.9:0)+W.waveNow(S.x,S.z,S.t),fl=Math.max(h,wy);
 /* balloons are springy */
 if(foot&&S.vy<-2&&S.y>60){const b=F.bounceAt(S.x,S.y,S.z);if(b!==null){S.y=b;launch(clamp(-S.vy*.8,17,27));S.high=0;S.sky=1;S.glide=false;sfx.boing();ev('bounce');return}}
 S.high=Math.max(S.high,S.y-fl);S.fell=Math.max(S.fell||0,S.y);
 if((foot||S.mode==='ebike'||S.mode==='rc'||S.mode==='moto')&&!S.glide&&!S.vert&&S.vy<-9&&S.y-fl<(S.sky?34:16)&&S.high>18&&(w===null||S.sky)&&S.y-fl>4){let safe=false;if(!S.sky)for(let q=1;q<=3;q++)if(waterY(S.x+fx*S.speed*q*.25,S.z+fz*S.speed*q*.25)!==null)safe=true;if(!safe&&!parkAt(S.mode,S.x,S.z)){if(!foot)setMode('foot',true);S.glide=true;S.sky=0;S.trick=null;S.vy=-6;SW.open();sfx.chute();toast('Auto canopy',1)}}
 if(S.glide)S.gT=(S.gT||0)+dt;else S.gT=0;
 if(S.y<=fl&&S.vy<=.5){const vy=S.vy;if(foot&&!S.glide&&w!==null&&wy>=h&&S.high>12)ev('dive',S.high);S.y=fl;S.wv=L.inLake(S.x,S.z)?W.waveNow(S.x,S.z,S.t):0;S.fy=fl-S.wv;S.lwy=S.vws=S.vwp=undefined;S.fvx=S.fvz=0;S.sky=0;S.fv=clamp(vy*.16,-2,0);S.air=false;S.vy=0;S.vg=0;S.psF=0;const chute=S.glide;
  if(chute){S.glide=false;S.trick=null;S.combo.push(['Smooth landing',120+Math.round((S.gT||0)*12)]);S.cool=.6}
  if(wheels&&wy<h){S.vy=vy;roll();return}
  if(wy>=h){const big=clamp(S.high/30,.05,1.4);burst(8+big*24|0,S.x,wy+.2,S.z,{s:.35+big*.7,v:4+big*6,up:1.6,c:0xf6fbf8,l:.6+big*.4});sfx.splash(big);land();const wm=wmode(S.x,S.z);if(S.mode!==wm){S.fy=S.wv=undefined;setMode(wm);S.speed=Math.max(S.speed,wm==='raft'?3:11)}else if(wm==='foil')S.speed=Math.max(S.speed,11);S.high=0;return}
  else{sfx.land();burst(6,S.x,S.y+.15,S.z,{s:.35,v:3,c:dustC(),l:.5});land();if(vy<-19)S.speed*=.8;auto()}
  if(chute){ev('glide',S.gT);S.gT=0}}
}
/* touching down on wheels: the fall turns into speed if the slope runs your way. Land facing uphill and you simply roll back down it */
function gradB(x,z,fx,fz){const q=.9;return[(floorAt(x+q,z,S.y+3)-floorAt(x-q,z,S.y+3))/(2*q),(floorAt(x,z+q,S.y+3)-floorAt(x,z-q,S.y+3))/(2*q)]}
function roll(){const fx=-Math.sin(S.yaw),fz=-Math.cos(S.yaw),[gx,gz]=gradB(S.x,S.z),pk=parkAt(S.mode,S.x,S.z),lim=pk||inPipe(S.x,S.z,2)?5:1.2,sF=clamp(gx*fx+gz*fz,-lim,lim),c=1/Math.sqrt(1+sF*sF),v=S.speed*c+S.vy*sF*c,was=S.speed;S.air=false;S.high=Math.max(S.high,0);
 if(v<-1.5&&pk){S.yaw+=Math.PI;S.speed=Math.max(-v,5);S.stick=undefined}else S.speed=clamp(Math.max(v,was*(pk?.8:.94)),0,Math.max(was,M[S.mode].b*1.25));
 S.vg=S.speed*(v<-1.5&&pk?-sF:sF)*c;S.psF=v<-1.5&&pk?-sF:sF;S.vy=0;S.fell=0;sfx.land();burst(6,S.x,S.y+.15,S.z,{s:.35,v:3,c:dustC(),l:.5});land();auto()}
/* ---- climbing: any steep wall will do ---- */
function grad(x,z){const q=1.5;return[(ground(x+q,z)-ground(x-q,z))/(2*q),(ground(x,z+q)-ground(x,z-q))/(2*q)]}
function tryClimb(nx,nz,fx,fz,mag){if(mag<.3||inPipe(nx,nz,3))return false;const[gx,gz]=grad(nx,nz),s=Math.hypot(gx,gz);if(s<1.5)return false;const ux=gx/s,uz=gz/s;if(fx*ux+fz*uz<.25)return false;let rise=0;for(const q of[2,3.5,5,7])rise=Math.max(rise,ground(nx+ux*q,nz+uz*q)-S.y);if(rise<3.2)return false;
 startClimb(ux,uz,s);return true}
function startClimb(ux,uz,s){S.climb={ux,uz,up:0,y0:S.y,sm:s,t0:S.t};S.jam=0;S.swim=false;S.air=false;S.glide=false;canopy.group.visible=false;S.trick=null;S.combo=[];S.speed=0;S.vy=0;S.high=0;if(S.mode!=='foot')setMode('foot',true);sfx.grab();if(!S.told){S.told=1;toast('Hammer the button to leap up',2.6)}return true}
function climbStep(dt,ix,iy){const c=S.climb;c.leap=(c.leap??1)+dt;c.up=Math.min(c.up||0,30);const v=c.up*3.4;c.up=Math.max(0,c.up-v*dt);const[gx,gz]=grad(S.x,S.z),s=Math.hypot(gx,gz)||1,k=Math.min(1,dt*7);c.ux=lerp(c.ux,gx/s,k);c.uz=lerp(c.uz,gz/s,k);const l=Math.hypot(c.ux,c.uz)||1;c.ux/=l;c.uz/=l;c.sm=lerp(c.sm,s,Math.min(1,dt*5));
 const want=v-iy*(iy>0?6:4.6),dy=want*dt,dl=ix*4.6*dt;/* move until the wall has given you that much height */
 let nx=S.x+c.uz*-dl*-1*1,nz=S.z;const rx=-c.uz,rz=c.ux;nx=S.x+rx*dl;nz=S.z+rz*dl;let run=0;const st=Math.sign(dy)*.03;for(let i=0;i<60&&Math.abs(ground(nx,nz)-(S.y))<Math.abs(dy)&&run<.9;i++){nx+=c.ux*st;nz+=c.uz*st;run+=.03}
 S.x=nx;S.z=nz;const y=ground(nx,nz);S.y=lerp(S.y,y,Math.min(1,dt*22));S.yaw=Math.atan2(-c.ux,-c.uz);S.ph+=dt*(Math.abs(want)+Math.abs(ix)*4)*1.1;S.high=S.y-c.y0;
 const w=waterY(S.x,S.z);if(w!==null&&S.y<w+.2&&dy<0){S.climb=null;S.cool=.8;return}
 /* wedged under a lip? pop over it */
 if(want>1&&S.y-(c.ly??-99)<.02*want*dt*60*.2){c.st=(c.st||0)+dt;if(c.st>.45){S.x+=c.ux*1.2;S.z+=c.uz*1.2;S.y=Math.max(S.y,ground(S.x,S.z))+.2;c.st=0}}else c.st=0;c.ly=S.y;
 let more=0;for(const q of[1.2,2.4,3.6])more=Math.max(more,ground(S.x+c.ux*q,S.z+c.uz*q)-S.y);if(more<1.5&&c.sm<3.2&&dy>=0||more<.9&&dy>0){S.x+=c.ux*1.5;S.z+=c.uz*1.5;S.y=ground(S.x,S.z);S.climb=null;S.cool=.9;S.speed=2;S.stick=undefined;S.vg=0;ev('top',{h:S.y-c.y0,x:S.x,z:S.z});if(S.y-c.y0>14){const p=Math.round(S.y-c.y0)*6;score(p);banner('On top','+'+p)}sfx.top()}
 else if(dy<0&&c.sm<1.1){S.climb=null;S.cool=.6}}
/* ================= stamps: the good things to do in the valley ================= */
let save={};try{save=JSON.parse(localStorage.getItem('ramblersarizona')||'{}')}catch(e){}save.st=save.st||{};save.got=save.got||{};const store=()=>{try{localStorage.setItem('ramblersarizona',JSON.stringify(save))}catch(e){}};
const score=p=>{save.score=(save.score||0)+p;store();hudT=0};
const onRoad=(x,z)=>{let b=1e9,o=[x,z];for(const r of L.ROADS)for(const p of r.p){const d=Math.hypot(p[0]-x,p[1]-z);if(d<b){b=d;o=p}}return[o[0],o[1]]};
const onRiv=(o,s,u=0)=>{let i=1;while(i<o.S.length-1&&o.S[i]<s)i++;const a=o.p[i-1],b=o.p[i],l=Math.hypot(b[0]-a[0],b[1]-a[1]),t=clamp((s-o.S[i-1])/l,0,1);return[lerp(a[0],b[0],t)-(b[1]-a[1])/l*u,lerp(a[1],b[1],t)+(b[0]-a[0])/l*u]},lavaP=onRiv(L.GC,L.GC.d[5].s+16);
/* pts: [x, z, height above the floor] ; kind: what you collect ; need: the ride that counts */
const STAMPS=[
 {id:'raft',t:'Raft the Grand Canyon',h:'Six rapids, one river, everybody paddle',need:'raft',kind:'gem',r:9,pts:L.GC.d.map((d,i)=>onRiv(L.GC,d.s+20,(i%2?1:-1)*2.5))},
 {id:'crew',t:'Flip the whole raft crew',h:'Jump off a wave, then Trick',x:lavaP[0],z:lavaP[1]},
 {id:'jeep',t:'Jeep: five Broken Arrow classics',h:"Circle, Submarine Rock, Chicken Point, the Slide, Devil's Staircase",need:'truck',kind:'gem',r:5.5,pts:[[L.CIRCLE.x,L.CIRCLE.z],[L.SUB.x+4,L.SUB.z],[L.CHICK.x,L.CHICK.z],[L.SLIDE.x,L.SLIDE.z+12],[L.STAIR.x+16,L.STAIR.z]]},
 {id:'schneb',t:'Drive Schnebly Hill to the rim',h:'The old wagon road, straight up the red wall',x:214,z:-138},
 {id:'white',t:'Ride the White Line',h:'A pale ledge halfway up a sheer wall',x:L.TWIN.x-14,z:L.TWIN.z+12},
 {id:'devil',t:"Cross Devil's Bridge",h:'Walk out along the top. Leap off the middle if you dare',x:-109,z:-65},
 {id:'vortex',t:'Feel all four vortexes',h:'Walk or bike into the spiral',kind:'gem',r:3.6,pts:L.VORTEX.map(v=>[v.x,v.z])},
 {id:'dance',t:'Join the ecstatic dance',h:'Shoes off, on foot, no plan',x:L.DANCE.x,z:L.DANCE.z},
 {id:'creek',t:'Jet boat Oak Creek',h:'From the upper falls down past Cathedral Rock',need:'jet',kind:'gem',r:6,pts:[.10,.26,.44,.60,.80].map(u=>onRiv(L.OAK,L.OAK.L*u))},
 {id:'slide',t:'Jump up Slide Rock',h:'Boat up the falls flat out and leave the top',x:4,z:-134},
 {id:'bell',t:'Stand on top of Bell Rock',h:'Walk up the terraces, then climb',x:L.BELL.x,z:L.BELL.z+26},
 {id:'court',t:'Climb Courthouse Butte',h:'Walk into the wall, then hammer Leap',x:L.COURT.x-L.COURT.r-8,z:L.COURT.z},
 {id:'rings',t:'Base jump Courthouse through the rings',h:'Leap off the south side, tap Chute',kind:'ring',r:10,air:true,x:L.COURT.x-10,z:L.COURT.z+16,pts:[[78,162,64],[50,182,55],[18,194,46],[-10,198,37]]},
 {id:'ruins',t:'Find the cliff dwellings',h:'Homes in the alcoves, eight hundred years old',kind:'gem',r:5.5,pts:W.RUINAT.map(q=>[q[3],q[4]])},
 {id:'bowl',t:"Land a trick in Devil's Kitchen",h:'The big sinkhole. Straight up, over the lip, back in',x:-46,z:-74},
 {id:'rock',t:'Land a trick off a curling rock',h:'Ride straight up the stripes, from any side',x:L.WAVES[0][0],z:L.WAVES[0][1]},
 {id:'bridge',t:'BASE jump Midgley Bridge',h:'Walk out on the red-tipped platform and leap, then Chute',x:0,z:-150},
 {id:'bright',t:'Walk the Bright Angel Trail',h:'Rim to river, on the zigzags',x:-212,z:-236},
 {id:'summit',t:'Snowmobile to the top of Arizona',h:'Humphreys Peak, straight up the bowl',x:L.HUMPH.x,z:L.HUMPH.z},
 {id:'ski',t:'Ski it, summit to lodge',h:'Tap Skis up top and point them down',x:L.HUMPH.x,z:L.HUMPH.z},
 {id:'slalom',t:'Ski the slalom gates',h:'Below the Upper Bowl',need:'ski',kind:'gem',r:5,pts:[[186,-280],[174,-272],[160,-280],[146,-270],[132,-276]]},
 {id:'moon',t:'Moon buggy: five moon rocks',h:'The astronauts trained here',need:'rover',kind:'gem',r:5.5,pts:[[428,-172],[474,-190],[446,-162],[408,-206],[452,-230]]},
 {id:'lunar',t:'Land a trick over the crater rim',h:'Up the wall in the moon buggy, low gravity',x:L.CRATER.x+44,z:L.CRATER.z+14},
 {id:'paint',t:'Backflip the e-moto in the Painted Desert',h:'Hold the stick back as you trick',x:446,z:-326},
 {id:'dells',t:'Climb a granite dome',h:'Over Watson Lake',x:-346,z:22},
 {id:'splash',t:'Cliff dive into Watson Lake',h:'Off any dome, no chute',x:-430,z:52},
 {id:'lake',t:'eFoil round the granite islands',h:'Jump where the swells cross',need:'foil',kind:'gem',r:6,pts:[[-450,48],[-414,68],[-384,64],[-368,84],[-424,96]]},
 {id:'cactus',t:'Bike the saguaro forest',h:'Do not hug them',need:'ebike',kind:'gem',r:5,pts:[[62,272],[124,300],[104,332],[34,330],[14,304]]},
 {id:'lemmon',t:'Drive up Mount Lemmon',h:'Cactus at the bottom, pines at the top',x:440,z:262},
 {id:'falls',t:'Hike the seven falls of Sabino',h:'Splash up the creek',x:346,z:282},
 {id:'rc',t:'RC car: gems on the flats',h:'The javelinas object',need:'rc',kind:'gem',r:3.4,pts:[[-187,240],[-140,250],[-104,240],[-116,286],[-150,284],[-184,288]]},
 {id:'herd',t:'Outrun the javelinas for 15 s',h:'RC car, on the flats',x:-140,z:265},
 {id:'loon',t:'Take a balloon up to 200 m',h:'Any striped circle. Hold the burner',x:-150,z:24},
 {id:'jump',t:'Jump out of a balloon and stick the target',h:'Freefall, chute, bullseye',x:78,z:44},
 {id:'boing',t:'Bounce on somebody else\'s balloon',h:'Jump from higher up and aim for the top',x:-40,z:60},
 {id:'heli',t:'Fly a helicopter to Lava Falls',h:'Set it down on the pad by the river',x:-498,z:-236},
 {id:'stars',t:'See the stars at the Pluto dome',h:'Tap the time of day until it says Stars',x:L.LOWELL.x,z:L.LOWELL.z+7},
 {id:'pup',t:'Say hello to the camp pup',h:'It is minding the tents',x:L.CAMP.x,z:L.CAMP.z-4},
];
for(const s of STAMPS)if(s.pts&&s.x===undefined){s.x=s.pts[0][0];s.z=s.pts[0][1]}
/* the things to collect */
const gemG=(()=>{const g=new Geo(),a=0x35e0c8,b=0x1fb6a8,P=[[1,0,0],[0,0,1],[-1,0,0],[0,0,-1]];for(let i=0;i<4;i++){const p=P[i],q=P[(i+1)%4],c=i%2?a:b;g.tri([0,1.45,0],[q[0],0,q[2]],[p[0],0,p[2]],c);g.tri([0,-1.45,0],[p[0],0,p[2]],[q[0],0,q[2]],c)}return g.build()})();
const flagG=(()=>{const g=new Geo();g.cyl(.1,.1,4,0x4a2f2a,0,2,0,0,0,6);g.tri([0,4,0],[1.8,3.45,0],[0,2.9,0],0xffcf52);g.tri([0,2.9,0],[1.8,3.45,0],[0,4,0],0xffcf52);g.box(1.6,.2,1.6,0xd8432b,0,.1,0);return g.build()})();
const ringG=(()=>{const g=new Geo();g.torus(7,.6,0xffcf2a,0,0,0,0,0,0,6.2832,36,8);for(let i=0;i<8;i++){const a=i*.785;g.ball(.95,0xd8432b,Math.cos(a)*7,Math.sin(a)*7,0,1,1,1,8)}return g.build()})();
const boneG=(()=>{const g=new Geo(),B=0xfff4d8;g.rod([-.75,-.5,0],[.75,.5,0],.17,B,.17,8);for(const s of[-1,1])for(const q of[-1,1])g.ball(.28,B,s*.80+q*s*.10,s*.54-q*s*.16,0,1,1,1,8);g.torus(1.5,.10,0x35e0c8,0,0,0,0,0,0,6.283,26,6);return g.build()})();
const glowM=ink({glow:1});
for(const s of STAMPS)if(s.pts)s.m=s.pts.map((p,i)=>{const m=new THREE.Mesh(s.kind==='flag'?flagG:s.kind==='ring'?ringG:s.kind==='bone'?boneG:gemG,glowM);const x=p[0],z=p[1];let y;if(p[2]==='deck')y=(W.deckAt(x,z)??ground(x,z))+2.2;else if(s.air)y=p[2];else{const w=waterY(x,z);y=s.kind==='flag'?W.floorAt(x,z):(w!==null?w+1.8:W.floorAt(x,z,300)+(s.need==='rc'?1.3:2.4))}m.position.set(x,y,z);if(s.air){const q=s.pts[Math.min(i+1,s.pts.length-1)],o=s.pts[Math.max(i-1,0)];m.rotation.y=Math.atan2(q[0]-o[0],q[1]-o[1])}m.visible=false;scene.add(m);return m});
/* bullseyes for parachutes */
for(const T_ of[L.TARGET,L.TARGET2,L.TARGET3]){const g=new Geo(),x=T_.x,z=T_.z,C=[0xd8432b,0xfbf0d9,0xd8432b,0xfbf0d9];[[9,7],[6.6,4.8],[4.4,2.6],[2.2,0]].forEach(([b,a],k)=>{for(let i=0;i<40;i++){const t=i/40*6.2832,u=(i+1)/40*6.2832,P=(r,q)=>[x+Math.cos(q)*r,ground(x+Math.cos(q)*r,z+Math.sin(q)*r)+.12,z+Math.sin(q)*r];g.quad(P(b,u),P(a,u),P(a,t),P(b,t),C[k],[0,1,0]);g.quad(P(b,t),P(a,t),P(a,u),P(b,u),C[k],[0,1,0])}});scene.add(new THREE.Mesh(g.build(),ink({double:true})))}
const has=id=>save.st[id];const gotN=s=>Object.keys(save.got[s.id]||{}).length;
function stamp(id){if(save.st[id])return;save.st[id]=1;store();const s=STAMPS.find(q=>q.id===id);score(1000);const n=Object.keys(save.st).length;$('stampT').textContent=s.t;$('stampN').textContent=`Stamp ${n} of ${STAMPS.length}`;$('stamp').className='on';clearTimeout(stamp.t);stamp.t=setTimeout(()=>$('stamp').className='',3600);if(XR.on)banner('Stamp earned',s.t);sfx.fan();pin=null;hudT=0;}
function collect(s,i){save.got[s.id]=save.got[s.id]||{};if(save.got[s.id][i])return;save.got[s.id][i]=1;store();score(100);const m=s.m[i];burst(14,m.position.x,m.position.y,m.position.z,{s:.4,v:6,c:0xfff0a0,l:.6});const n=gotN(s);sfx.tick(n);if(n>=s.pts.length)stamp(s.id);else toast(`${n} of ${s.pts.length}`,1.3);hudT=0}
const near=(x,z,r)=>Math.hypot(S.x-x,S.z-z)<r;
const jet0=()=>L.riverAt(L.OAK,S.x,S.z);
function ev(k,d){if(k==='combo'){if(S.pipeT>0){if(S.pipeK==='crater')stamp('lunar');else stamp(S.pipeK)}if(S.mode==='moto'&&d.names.some(n=>/backflip/i.test(n))&&L.paintD(S.x,S.z)<14)stamp('paint');if(S.mode==='raft'&&d.names.some(n=>/flip|roll|cork/i.test(n)))stamp('crew')}
 if(k==='top'){if(near(L.COURT.x,L.COURT.z,L.COURT.r+7)&&S.y>L.COURT.h*.8)stamp('court');if(L.dellD(d.x,d.z)<0&&d.h>8)stamp('dells')}
 if(k==='dive'){score(Math.round(d*8));banner('Cliff dive',`${Math.round(d)} m`);if(L.lakeSd(S.x,S.z)<3)stamp('splash')}
 if(k==='air'&&d.mode==='jet'){const q=jet0(),up=-(-Math.sin(S.yaw)*q[3]-Math.cos(S.yaw)*q[4]);if(d.t>.5&&up>.3&&Math.hypot(S.x-1,S.z+150)<20)stamp('slide')}
 if(k==='bounce'){stamp('boing');score(500);banner('Boing!','+500')}
 if(k==='pad'){score(200);toast('Landed at '+d.n,1.8);if(d.k==='heli'&&d.low)stamp('heli')}
 if(k==='glide'){if(S.baseB&&S.t-S.baseB<40)stamp('bridge');const q=Math.min(...[L.TARGET,L.TARGET2,L.TARGET3].map(t=>Math.hypot(S.x-t.x,S.z-t.z)));if(q<10){if(S.from==='balloon')stamp('jump');const p=q<2.5?500:q<6?300:150;score(p);banner(q<2.5?'Bullseye!':'On target','+'+p)}S.from=null}}
/* places you have to get to yourself: arriving by map does not count */
function checks(dt){S.gone=(S.gone||0)+Math.min(30,S.speed||0)*dt;S.pipeT=Math.max(0,(S.pipeT||0)-dt);if(S.vert&&inPipe(S.x,S.z,4))S.pipeT=.6;const m=S.mode,gnd=!S.air&&!FLY(m);
 if(!S.waveTip&&S.started&&m!=='foot'&&!FLY(m)&&inPipe(S.x,S.z,1)){S.waveTip=1;toast('Stripes: ride straight up them',2.2)}
 if(m==='sled'&&S.y>136&&!S.tipSki){S.tipSki=1;toast('Top of the world. Tap Skis',2.4)}
 for(const s of STAMPS){if(!s.pts||has(s.id))continue;const got=save.got[s.id]||{};for(let i=0;i<s.pts.length;i++){if(got[i])continue;const p=s.m[i].position,d=Math.hypot(p.x-S.x,p.z-S.z);if(d>s.r)continue;const dy=Math.abs(p.y-S.y-1);if(dy>(s.air?s.r:s.kind==='flag'?6:7)||FLY(m))continue;
   if(s.air&&!S.glide)continue;if(s.need&&m!==s.need){if(toastT<=0)toast({rc:'The RC car gets these',truck:'Bring the jeep',ski:'Get these on skis',jet:'Get these in the jet boat',raft:'Get these in the raft',rover:'Bring the moon buggy',ebike:'Get these on the bike'}[s.need]||'Get these on the water',1.4);continue}collect(s,i)}}
 if(gnd){if(near(-109,-65,7)&&S.y>17&&S.gone>5)stamp('devil');if(m==='truck'&&near(212,-138,16)&&S.y>40)stamp('schneb');{const T=L.TWIN,d=Math.hypot(S.x-T.x,S.z-T.z);if(d<T.r+9&&S.y>21&&S.y<34&&m!=='truck')stamp('white')}
  if(near(L.BELL.x,L.BELL.z,8)&&S.y>L.BELL.h*.8)stamp('bell');if(m==='foot'&&F.dance.d<9){S.dT=(S.dT||0)+dt;if(S.dT>3)stamp('dance')}else S.dT=0;
  if(near(L.HUMPH.x,L.HUMPH.z,13)&&S.y>138){if(m==='sled')stamp('summit');S.runK=S.t}if(m!=='ski'&&S.t-(S.runK||-99)>14)S.runK=null;if(m==='ski'&&S.y>132)S.runK=S.runK??S.t;if(m==='ski'&&S.runK!=null&&Math.hypot(S.x-L.LODGE.x,S.z-L.LODGE.z)<34)stamp('ski');if(m!=='ski'&&m!=='sled')S.runK=null;
  if(m==='foot'&&near(-216,-230,22)&&S.y>48)S.rimT=1;if(S.rimT&&L.rivSd(L.GC,S.x,S.z,60)<9&&S.y<24){stamp('bright');S.rimT=0}if(m==='car'&&near(440,262,24)&&S.y>74)stamp('lemmon');if(m==='foot'&&near(350,284,10)&&S.gone>20)stamp('falls')}
 else if(S.air&&deckHere()&&deckHere().of===L.DECKS[0])S.baseB=S.t;
 if(S.glide&&S.x>-48&&S.x<50&&Math.abs(S.z+150)<30&&S.y<54&&!S.from)S.baseB=S.t;
 if(FLY(m)&&S.y>=200&&m==='balloon')stamp('loon');
 if(m==='rc'&&F.jav.chasing)S.chaseT=(S.chaseT||0)+dt;else S.chaseT=Math.max(0,(S.chaseT||0)-dt*.5);if(S.chaseT>15){S.chaseT=0;stamp('herd');score(150);banner('Faster than a javelina','+150')}
 if(YEAR.now[1]>.8&&near(L.LOWELL.x,L.LOWELL.z,26))stamp('stars');
 if(m==='foot'&&!S.air&&Math.hypot(S.x-F.pup.x,S.z-F.pup.z)<4.5){if(!S.met){S.met=1;sfx.bark();toast('The pup says hi',1.6);stamp('pup')}}else if(Math.hypot(S.x-F.pup.x,S.z-F.pup.z)>15)S.met=0}
function drawGoals(t){const g=pin&&!has(pin.id)?pin:null;for(const s of STAMPS){if(!s.pts)continue;const got=save.got[s.id]||{};for(let i=0;i<s.m.length;i++){const m=s.m[i],d=Math.hypot(m.position.x-S.x,m.position.z-S.z);const v=!has(s.id)&&!got[i]&&(d<(s.air?260:s.need==='raft'?170:110)||g===s&&d<400);m.visible=v;if(!v)continue;if(s.kind==='gem'||s.kind==='bone'){m.rotation.y=t*1.7+i;m.scale.setScalar((s.need==='rc'?.62:.9)*(1+.08*Math.sin(t*4+i)))}else if(s.kind==='ring')m.scale.setScalar(1+.04*Math.sin(t*3+i))}}}
F.ev.on('honk',()=>sfx.honk());F.ev.on('snort',()=>sfx.snort());F.ev.on('caw',()=>sfx.caw());F.ev.on('bonk',()=>{});
let pin=null;const next=s=>{if(!s.pts)return s;const got=save.got[s.id]||{};let b=null,bd=1e9;s.pts.forEach((p,i)=>{if(got[i])return;const d=Math.hypot(p[0]-S.x,p[1]-S.z);if(d<bd){bd=d;b=p}});if(s.air&&!S.glide)return s;return b?{x:b[0],z:b[1]}:s};
const byNear=()=>STAMPS.filter(s=>!has(s.id)).sort((a,b)=>{const p=next(a),q=next(b);return Math.hypot(p.x-S.x,p.z-S.z)-Math.hypot(q.x-S.x,q.z-S.z)});
function goal(){if(pin&&!has(pin.id))return pin;return byNear()[0]||null}
$('goal').onclick=()=>{const o=byNear();if(o.length){const g=goal();pin=o[(o.indexOf(g)+1)%o.length];hudT=0;vrDirty=true}};
/* ================= drawing you ================= */
const V=(...a)=>new THREE.Vector3(...a),v1=V(),v2=V(),F0=V(0,0,-1),Rr=V(),mB=new THREE.Matrix4(),qB=new THREE.Quaternion(),qT=new THREE.Quaternion(),nrm=V(0,1,0),X3=V(1,0,0);
function animate(dt){const m=S.mode,fx=-Math.sin(S.yaw),fz=-Math.cos(S.yaw),p=me.p,t=S.t;
 /* which way is up for the thing you ride */
 const e=m==='car'||m==='truck'||m==='rover'?1.6:1.1;if(S.vert){const v=S.vert,k=clamp(v.t/v.T,0,1);nrm.set(-v.ux*.96,.28,-v.uz*.96);const a=k*Math.PI;F0.set(v.ux*.28*Math.cos(a)+v.tx*Math.sin(a)*(v.vt>=0?1:-1),.96*Math.cos(a),v.uz*.28*Math.cos(a)+v.tz*Math.sin(a)*(v.vt>=0?1:-1))}
 else{let tx=0,tz=0;const cr=1;if((m==='raft'||m==='jet')&&!S.air){const u=m==='raft'?2.1:.9,a=W.waveNow(S.x+fx*u,S.z+fz*u,S.t),b=W.waveNow(S.x-fx*u,S.z-fz*u,S.t),q=clamp((a-b)/(2*u),-.8,.8),c=W.waveNow(S.x-fz*u*.6,S.z+fx*u*.6,S.t),d=W.waveNow(S.x+fz*u*.6,S.z-fx*u*.6,S.t),l=clamp((c-d)/(1.2*u),-.4,.4);tx=fx*q-fz*l;tz=fz*q+fx*l}else if(FLY(m)){if(m==='heli'){const q=-clamp(S.speed*.011,-.12,.34)*(S.hAlt>.4?1:0);tx=fx*q;tz=fz*q}else{tx=clamp((S.bx||0)*-.008,-.12,.12);tz=clamp((S.bz||0)*-.008,-.12,.12)}}else if(!S.air&&!S.climb&&!WATER(m)&&m!=='foot'){tx=(floorAt(S.x+e,S.z,S.y+1)-floorAt(S.x-e,S.z,S.y+1))/(2*e);tz=(floorAt(S.x,S.z+e,S.y+1)-floorAt(S.x,S.z-e,S.y+1))/(2*e);if(!inPipe(S.x,S.z,2)&&!SNOW(m)){const q=m==='truck'?3.2:1.9;if(Math.abs(tx)>q)tx=0;if(Math.abs(tz)>q)tz=0}const l=Math.hypot(tx,tz),mx=inPipe(S.x,S.z,2)?4:m==='truck'||SNOW(m)?2.2:1.3;if(l>mx){tx*=mx/l;tz*=mx/l}}else if(S.air&&m!=='foot'&&!WATER(m)){const q=clamp(S.vy*.028,-.45,.45);tx=fx*q;tz=fz*q}
  v1.set(-tx*cr,1,-tz*cr).normalize();nrm.lerp(v1,1-Math.exp(-dt*(S.air?5:inPipe(S.x,S.z,2)?20:12))).normalize();F0.set(fx,0,fz)}
 F0.addScaledVector(nrm,-F0.dot(nrm)).normalize();Rr.crossVectors(F0,nrm).normalize();mB.makeBasis(Rr,nrm,v1.copy(F0).negate());qB.setFromRotationMatrix(mB);
 player.position.set(S.x,S.y,S.z);if(S.vert)player.quaternion.slerp(qB,Math.min(1,dt*18));else player.quaternion.copy(qB);
 if(S.climb){player.position.x-=S.climb.ux*.42;player.position.z-=S.climb.uz*.42;player.position.y-=.6}
 /* spin round the middle of the body */
 const mid=m==='car'?.85:m==='truck'?1.4:m==='rover'?1.1:m==='raft'?.9:m==='jet'||m==='rc'?.4:m==='heli'?2:m==='balloon'?0:.95;{const tr=m==='car'&&S.trick,q=tr?clamp(S.trick.t/S.trick.dur,0,1):0;pivot.position.set(0,mid+(tr&&Math.abs(S.trick.ax.y)<.8?Math.sin(q*Math.PI)*.9:0),0);holder.position.set(0,-mid,0)}if(S.glide){/* the whole rig turns about the wing, so he swings under it */pivot.position.y=SW.R;holder.position.y=-SW.R}S.pop=Math.max(0,(S.pop||0)-dt);holder.scale.setScalar(1-S.pop/.28*.35);
 let pose=null,k=0;qT.identity();
 if(S.trick){const q=S.trick;q.t+=dt;k=clamp(q.t/q.dur,0,1);const ez=k<.5?2*k*k:1-2*(1-k)*(1-k);qT.setFromAxisAngle(q.ax,q.turns*6.2832*lerp(k,ez,.45));pose=q.pose;if(q.t>=q.dur){if(S.glide){S.combo.push([q.n,q.pts]);S.trick=null}else{endTrick(q);S.trick=null;if(S.queue)doTrick()}}}
 if(S.glide){SW.step(dt);pivot.rotation.set(SW.b,0,SW.a,'YXZ')}else{SW.rest(dt);pivot.rotation.set(0,0,S.bank)}pivot.quaternion.multiply(qT);{const a=S.sky&&S.air&&!S.glide&&m==='foot'?1:0;S.arch=lerp(S.arch||0,a,dt*4);if(S.arch>.02&&!S.trick){qT.setFromAxisAngle(X3,-S.arch*1.42);pivot.quaternion.multiply(qT)}}
 if(S.air&&m==='foot'&&!S.sky&&!S.glide&&!S.trick&&S.vy<-8){const w=waterY(S.x+fx*3,S.z+fz*3);S.dive=lerp(S.dive,w!==null?1:.35,dt*3)}else S.dive=lerp(S.dive,0,dt*9);if(S.dive>.02){qT.setFromAxisAngle(X3,-S.dive*2.45);pivot.quaternion.multiply(qT)}
 const env=Math.sin(Math.min(1,k*1.15)*Math.PI);
 const steer=clamp(S.turn*.22,-.5,.5);for(const r in rides){const R=rides[r];if(!R.group.visible)continue;R.group.position.set(0,0,0);R.group.rotation.set(0,0,0);R.anim(R,r==='truck'?crawl(dt,steer,t):r==='raft'?{t,row:S.row||0,pull:S.pull||0,bob:S.rapid||0,air:S.air}:r==='jet'?{thr:S.air?0:clamp(S.speed/18,0,1)}:r==='ski'?skiPose(dt,p,t,pose,env0(k)):r==='heli'?{t,spin:lerp(9,26,S.lift||0)}:r==='balloon'?{t,fire:S.fire}:{roll:S.roll,steer,crank:S.crank,lean:0,pitch:0,whip:0,t,bob:0})}
 const bd=rides[RIDE_OF[m]]&&rides[RIDE_OF[m]].group;S.ph+=S.air&&m==='foot'?dt*4:0;
 p.twist=0;p.roll=0;p.hp=0;p.hy=0;p.ftl=p.ftr=0;p.kl.set(-.12,0,-1);p.kr.set(.12,0,-1);p.el.set(-.6,-.5,.5);p.er.set(.6,-.5,.5);let rate=16,sq=S.air?-.10:0;if(!S.air&&S.wasAir)S.crouch=1;S.wasAir=S.air;S.crouch=Math.max(0,(S.crouch||0)-dt*4);sq-=S.crouch*.16;me.g.rotation.set(0,0,0);me.g.position.set(0,0,0);
 if(m==='ski'){/* posed with the skis */rate=18}
 else if(m==='ebike'||m==='moto'){const c=S.crank,b=1.12,stand=S.air||S.boosting;p.hip.set(0,(stand?1.26:1.165)+sq,stand?.20:.33);p.lean=stand?.62:.36;p.hp=-.1;const hs=Math.sin(steer),hc=Math.cos(steer);for(const s of[-1,1]){const h=s<0?p.hl:p.hr;h.set((s*.31*hc+.18*hs)*b,1.235*b,(-.47+.18*hc-s*.31*hs)*b)}for(const s of[-1,1]){const f=s<0?p.fl:p.fr,a=c+(s<0?Math.PI:0);f.set(s*.15*b,(.33+Math.cos(a)*.17)*b,(.06+Math.sin(a)*-.17)*b)}if(S.air||S.speed<1){p.fl.set(-.17,.40,-.12);p.fr.set(.17,.40,.24)}
  if(pose==='super'){p.hip.lerp(v1.set(0,1.75,.75),env);p.lean=lerp(p.lean,1.45,env);p.fl.lerp(v1.set(-.16,1.85,1.75),env);p.fr.lerp(v1.set(.16,1.85,1.75),env)}if(pose==='nohand'){p.hl.lerp(v1.set(-.95,1.8,.1),env);p.hr.lerp(v1.set(.95,1.8,.1),env);p.lean*=1-env}if(pose==='whip'){bd.rotation.y=6.2832*k;p.fl.lerp(v1.set(-.2,.75,.1),env);p.fr.lerp(v1.set(.2,.75,.1),env)}
  if(m==='moto'){p.hip.set(0,(stand?1.52:1.30)+sq,stand?.22:.32);p.fl.set(-.22,.50,.08);p.fr.set(.22,.50,.08);const g=steer*.35;p.hl.set(-.44,1.39,-.36+g);p.hr.set(.44,1.39,-.36-g);if(pose==='super'){p.hip.lerp(v1.set(0,2,.95),env);p.lean=lerp(p.lean,1.5,env);p.fl.lerp(v1.set(-.16,2.1,1.95),env);p.fr.lerp(v1.set(.16,2.1,1.95),env)}if(pose==='heel'){p.fl.lerp(v1.set(-.05,1.75,-.6),env);p.fr.lerp(v1.set(.05,1.75,-.6),env)}if(pose==='nohand'){p.hl.lerp(v1.set(-.95,2.1,.1),env);p.hr.lerp(v1.set(.95,2.1,.1),env)}if(pose==='cord'){p.lean=lerp(p.lean,-.9,env);p.hip.y+=.25*env;p.fl.lerp(v1.set(-.15,1.35,-.35),env);p.fr.lerp(v1.set(.15,1.35,-.35),env);p.hl.lerp(v1.set(-.25,1.05,.75),env);p.hr.lerp(v1.set(.25,1.05,.75),env)}if(pose==='lay')pivot.rotateZ(-1.2*env),pivot.rotateY(.6*env)}}
 else if(m==='car'){/* low in the seat, both hands on the wheel, head out in the air */const q=steer*2.4,hx=.17*Math.cos(q),hy=.17*Math.sin(q);me.g.position.set(-.37,-.11,.33);p.hip.set(0,1.06,.08);p.lean=-.16;p.roll=clamp(-S.turn*.10,-.18,.18);p.fl.set(-.13,.62,-.62);p.fr.set(.13,.62,-.62);p.hl.set(-hx,1.26-hy,-.52);p.hr.set(hx,1.26+hy,-.52);p.hy=clamp(S.turn*.3,-.5,.5);if(S.air&&S.trick){p.hl.lerp(v1.set(-.45,2.0,-.05),env);p.hr.lerp(v1.set(.45,2.0,-.05),env)}}
 else if(m==='truck'){const q=steer;me.g.position.set(-.40,1.12+CR.b,.18);me.g.rotation.set(CR.p,0,CR.l);p.hip.set(0,.72,.10);p.lean=-.02;p.roll=clamp(-CR.l*3,-.3,.3);p.fl.set(-.13,.30,-.58);p.fr.set(.13,.30,-.58);p.hl.set(-.19*Math.cos(q*2),1.12-Math.sin(q*2)*.13,-.46);p.hr.set(.19*Math.cos(q*2),1.12+Math.sin(q*2)*.13,-.46);p.hy=q*.5;if(S.air&&S.trick)p.hr.lerp(v1.set(.4,1.95,-.1),env)}
 else if(m==='sled'){p.hip.set(0,(S.boosting||S.air?1.18:1.02)+sq,.42);p.lean=S.boosting?.60:.38;p.fl.set(-.34,.47,.20);p.fr.set(.34,.47,.20);const g=steer*.3;p.hl.set(-.36,1.21,-.18+g);p.hr.set(.36,1.21,-.18-g);if(pose==='super'){p.hip.lerp(v1.set(0,1.8,1.2),env);p.lean=lerp(p.lean,1.5,env);p.fl.lerp(v1.set(-.16,1.95,2.2),env);p.fr.lerp(v1.set(.16,1.95,2.2),env)}if(pose==='heel'){p.fl.lerp(v1.set(-.05,1.55,-.55),env);p.fr.lerp(v1.set(.05,1.55,-.55),env)}}
 else if(m==='raft'){/* you are on the oars in the middle, leaning into every stroke */const w=(S.row||0)*3,u=S.pull||0;me.g.position.set(0,.40+(S.air?.22:0),.25);p.hip.set(0,.42,.30);p.lean=.15+Math.cos(w)*.42*u;p.fl.set(-.20,.10,-.42);p.fr.set(.20,.10,-.42);const hz=-.28+Math.cos(w)*-.30*u,hy=.72+Math.sin(w)*-.12*u;p.hl.set(-.34,hy,hz);p.hr.set(.34,hy,hz);if(S.air){p.hr.set(.5,1.6,-.1);p.hl.set(-.5,1.6,-.1)}}
 else if(m==='jet'){/* the RC jet boat goes alone, so you jog along with it */me.g.visible=false}
 else if(m==='rover'){const q=moon.p;moon.g.position.set(-.45,.62,.12);q.hip.set(0,.72,.10);q.lean=-.02;q.fl.set(-.13,.42,-.62);q.fr.set(.13,.42,-.62);q.hl.set(-.2,1.0,-.5);q.hr.set(.34,1.0,-.52);if(S.air){q.hl.set(-.6,1.75,-.1);q.hr.set(.6,1.75,-.1)}moon.ease(dt,12)}
 else if(m==='heli'){me.g.position.set(0,1.05,-.42);p.hip.set(0,.60,0);p.lean=.02;p.fl.set(-.13,.05,-.66);p.fr.set(.13,.05,-.66);p.hr.set(.02,.84-S.turn*.03,-.46);p.hl.set(-.30,.62,-.12);p.hy=clamp(S.turn*.4,-.6,.6)}
 else if(m==='balloon'){me.g.position.set(0,.18,0);p.hip.set(0,.97,.05);p.lean=.05;p.fl.set(-.14,0,0);p.fr.set(.14,0,.05);if(S.fire){p.hr.set(.22,1.98,-.05);p.hp=.5}else p.hr.set(.62,.98,-.3);p.hl.set(-.62,.98,-.3);p.hy=Math.sin(t*.3)*.7}
 else if(m==='foil'&&S.craft===1||m==='jetski'){const up_=S.boosting||S.air;p.hip.set(S.bank*-.22,(up_?1.42:1.06)+sq,up_?.30:.34);p.lean=(up_?.62:.30)-sq*.4;p.hp=-.15;p.roll=-S.bank*.35;p.el.set(-.95,-.2,.4);p.er.set(.95,-.2,.4);p.fl.set(-.42,.44,.20);p.fr.set(.42,.44,.20);const g=clamp(S.turn*.22,-.5,.5)*.3;p.hl.set(-.34,1.24,-.28+g);p.hr.set(.34,1.24,-.28-g);if(pose==='method')p.fr.lerp(v1.set(-.75,1.5,-.2),env);if(pose==='indy'){p.hl.lerp(v1.set(-.95,1.9,.1),env);p.hr.lerp(v1.set(.95,1.9,.1),env)}}
 else if(m==='foil'){/* side on, soft knees, the little remote in the back hand */me.g.rotation.y=-1.5708;p.hy=1;const carve=clamp(S.turn*.35,-.4,.4);p.hip.set(0,.88+sq-Math.abs(carve)*.12,.05+carve*.18);p.lean=.14+Math.abs(carve)*.3;p.fl.set(-.30,.14,0);p.fr.set(.27,.14,0);const sw=Math.sin(t*1.7)*.05;p.hl.set(-.62,1.12+sw-carve*.3,-.14);p.hr.set(.40,.98-sw,-.22);if(S.boosting){p.hip.y-=.08;p.lean+=.1}if(pose==='method'){p.hl.lerp(v1.set(-.15,.2,.2),env);p.hip.y=lerp(p.hip.y,.6,env)}if(S.craft===2){p.hl.set(-.13,1.66,-.40);p.hr.set(.30,1.60,-.34);wing.group.position.set(.30,2.12+(S.air?.12:0),-.06);wing.group.rotation.set(.22+(S.wb=lerp(S.wb||0,S.boosting?.16:0,Math.min(1,dt*3))),-.42,-.30+S.bank*.3,'YXZ')}if(pose==='indy'){p.hr.lerp(v1.set(.05,.2,-.2),env);p.hip.y=lerp(p.hip.y,.6,env)}}
 else if(m==='rc'){p.hip.set(0,1.0,0);p.lean=.06;p.hl.set(-.13,1.12,-.36);p.hr.set(.13,1.12,-.36);p.fl.set(-.16,0,0);p.fr.set(.16,0,0);p.hp=.28;const dx=S.x-pilot.position.x,dz=S.z-pilot.position.z,a=Math.atan2(-dx,-dz);pilot.rotation.y+=wrap(a-pilot.rotation.y)*Math.min(1,dt*6);p.roll=clamp(-S.turn*.06,-.2,.2);if(Math.hypot(dx,dz)>30){const q=Math.min(1,dt*1.2);pilot.position.x+=dx*q*.5;pilot.position.z+=dz*q*.5;pilot.position.y=floorAt(pilot.position.x,pilot.position.z);const f=t*9;p.fl.set(-.12,Math.max(0,Math.cos(f))*.2,-Math.sin(f)*.4);p.fr.set(.12,Math.max(0,-Math.cos(f))*.2,Math.sin(f)*.4)}}
 else if(m==='foot'){const a=S.ph*1.05,v=S.speed,r=sm(1,9,v);if(S.climb){p.hip.set(0,.98,.02);p.lean=.18;const g=Math.sin(S.ph*2.0),u=S.climb.up>1?.25:0;p.hl.set(-.28,1.66+g*.26+u,-.40);p.hr.set(.28,1.66-g*.26+u,-.40);p.fl.set(-.26,.30-g*.22,-.34);p.fr.set(.26,.30+g*.22,-.34);p.kl.set(-1,0,-.6);p.kr.set(1,0,-.6);p.hp=-.4}
  else if(S.glide){/* sitting in the harness, a hand on each toggle: the inside one comes down, and the legs trail behind the swing */const dn=clamp(SW.w*.55,-1,1),tr=clamp(-SW.av*.35,-.5,.5),fw=clamp(-SW.bv*.4,-.4,.4);p.hip.set(0,.96,.10);p.lean=-.10;p.roll=clamp(-SW.a*.12,-.12,.12);p.fl.set(-.13+tr,.40+Math.abs(tr)*.1,-.62+fw);p.fr.set(.13+tr,.40+Math.abs(tr)*.1,-.62+fw);p.hl.set(-.36,2.02-Math.max(0,dn)*.62-(S.flare||0)*.7,-.06);p.hr.set(.36,2.02-Math.max(0,-dn)*.62-(S.flare||0)*.7,-.06);p.hy=clamp(SW.w*.3,-.5,.5)}
  else if(S.air&&S.sky){const fl=Math.sin(t*11)*.05;p.hip.set(0,1,0);p.lean=-.25;p.hp=-.5;p.hl.set(-.62,1.72+fl,.18);p.hr.set(.62,1.72-fl,.18);p.fl.set(-.30,.34,.50);p.fr.set(.30,.34,.50)}
  else if(S.air){const fl=Math.sin(t*9)*.12;p.hip.set(0,1.0,0);p.lean=.1;p.hl.set(-.65,1.5+fl,0);p.hr.set(.65,1.5-fl,0);p.fl.set(-.16,.15,.12);p.fr.set(.16,.22,-.2);if(S.dive>.3){p.hl.set(-.07,2.05,-.05);p.hr.set(.07,2.05,-.05);p.fl.set(-.07,.02,.03);p.fr.set(.07,.02,.03);p.lean=0}
   if(pose==='tuck'){p.hip.y=1;p.lean=.9;p.fl.set(-.12,.72,-.40);p.fr.set(.12,.72,-.40);p.hl.set(-.2,.85,-.48);p.hr.set(.2,.85,-.48)}if(pose==='pike'){p.lean=1.7*env;p.fl.set(-.09,.1,-.1);p.fr.set(.09,.1,-.1);p.hl.set(-.1,.3,-.3);p.hr.set(.1,.3,-.3)}if(pose==='swan'){p.lean=-.15;p.hl.set(-.95,1.55,0);p.hr.set(.95,1.55,0);p.fl.set(-.06,.02,.05);p.fr.set(.06,.02,.05)}}
  else{const s=Math.sin(a*1.5),c=Math.cos(a*1.5),L1=.18+r*.34;p.hip.set(0,.97-r*.06+Math.abs(c)*.05*r,0);p.lean=.05+r*.28;if(v<.4&&F.dance.d<11){const b=t*Math.PI*118/120,m_=Math.sin(b),n_=Math.abs(m_);p.hip.set(m_*.10,.90+n_*.05,0);p.roll=m_*.14;p.fl.set(-.16,Math.max(0,m_)*.22,-.06);p.fr.set(.16,Math.max(0,-m_)*.22,.04);p.hl.set(-.45,1.75+m_*.2,-.1);p.hr.set(.45,1.75-m_*.2,-.1);p.hy=Math.sin(b/2)*.4}
  else if(v<.4){p.fl.set(-.13,0,0);p.fr.set(.13,0,0);p.hl.set(-.28,.78,-.04);p.hr.set(.28,.78,-.04);p.hip.y=.985+Math.sin(t*2)*.006}else{p.fl.set(-.10,Math.max(0,c)*(.14+r*.30),-s*L1);p.fr.set(.10,Math.max(0,-c)*(.14+r*.30),s*L1);p.hl.set(-.30,.88+r*.16+Math.max(0,s)*.1,s*(.2+r*.25)-.06);p.hr.set(.30,.88+r*.16+Math.max(0,-s)*.1,-s*(.2+r*.25)-.06);rate=30}}}
 me.ease(dt,rate);
 canopy.group.visible=S.glide||SW.away>0;SW.draw(dt);
 if(m==='foot'&&S.glide)S.bank=lerp(S.bank,clamp(wrap((S.stick===undefined?S.yaw:S.stick+S.ref)-S.yaw),-1,1)*.5,dt*3);else if(m==='foot')S.bank=0;
 /* shadow and wake */
 const fl=floorAt(S.x,S.z,S.y+.3),wy=waterY(S.x,S.z),gy=wy!==null?Math.max(W.waveNow(S.x,S.z,S.t),fl):fl,hh=S.y-gy;blob.visible=!S.climb&&hh<(FLY(m)||S.sky||S.glide?260:90);if(blob.visible){const q=(m==='car'?1.7:m==='truck'||m==='rover'?1.8:m==='raft'?2.1:m==='heli'?2.6:m==='balloon'?2.4:m==='sled'?1.1:.75)*(1+clamp(hh*.03,0,1.6));blob.scale.set(q,m==='car'?q*1.6:m==='truck'||m==='raft'?q*1.2:q,1);blob.position.set(S.x,gy+.06,S.z);if(S.air||WATER(m)||FLY(m))blob.quaternion.setFromAxisAngle(X3,-1.5708);else{blob.quaternion.copy(player.quaternion);blob.rotateX(-1.5708)}blob.material.uniforms.uA.value=.45*(1-clamp(hh/90,0,.6))}
 trails(dt,m,fx,fz);towStep(dt);towAir(dt);
 if(m==='foil'&&!S.air&&S.speed>7&&Math.random()<dt*14*S.speed/18)puff(S.x-fx*.7,(S.wv||0)+.1,S.z-fz*.7,{s:.2,v:1.2+Math.abs(S.turn)*1.6,up:1.3,c:0xf6fbf8,l:.4,vx:-fx*2,vz:-fz*2});
 if(m==='car'&&S.boosting&&S.speed>18&&Math.random()<dt*24)puff(S.x-fx*2.7,S.y+.5,S.z-fz*2.7,{s:.3,v:.8,g:0,c:0xffd76a,l:.35,grow:.5});
 drawGoals(t)}
/* skis: knees and hips do the turning, poles touch on each turn */
const env0=k=>Math.sin(Math.min(1,k*1.15)*Math.PI),SKH=[new THREE.Vector3(),new THREE.Vector3()];
function skiPose(dt,p,t,pose,env){const c=clamp(S.turn*.42,-1,1),tuck=S.boosting&&!S.air?1:0;S.tk_=lerp(S.tk_||0,tuck,Math.min(1,dt*6));S.cv=lerp(S.cv||0,c,Math.min(1,dt*7));const T_=S.tk_,sq=S.air?-.05:Math.abs(S.cv)*-.10,o={wide:.16,edge:0,pizza:0,stag:-S.cv*.10,hands:SKH,plant:.75+T_*.5,spread:0,off:0,tip:0};
 p.hip.set(-S.cv*.10,lerp(.88,.66,T_)+sq,lerp(.10,.24,T_));p.lean=lerp(.42,1.02,T_);p.roll=-S.cv*.22;p.fl.set(-o.wide,.10,-o.stag);p.fr.set(o.wide,.10,o.stag);p.kl.set(-.05,0,-1);p.kr.set(.05,0,-1);p.hp=-.2-T_*.4;p.hl.set(-.44,lerp(.98,.74,T_)+S.cv*.10,-.46);p.hr.set(.44,lerp(.98,.74,T_)-S.cv*.10,-.46);
 if(S.air){p.hl.set(-.62,1.25,-.20);p.hr.set(.62,1.25,-.20)}
 if(pose==='daffy'){o.stag=.55*env;o.tip=0;p.fl.set(-.16,.12+.1*env,-.6*env);p.fr.set(.16,.12+.1*env,.55*env);p.hl.set(-.7,1.4,0);p.hr.set(.7,1.4,0)}
 if(pose==='eagle'){o.wide=.16+.42*env;o.spread=.35*env;p.fl.set(-o.wide,.12,0);p.fr.set(o.wide,.12,0);p.hl.set(-.95,1.5,0);p.hr.set(.95,1.5,0)}
 if(pose==='mute'){p.hip.y=lerp(p.hip.y,.62,env);p.hl.lerp(v1.set(.12,.25,-.30),env);o.edge=.35*env}
 if(pose==='scratch'){o.tip=-1.0*env;p.lean=-.1;p.fl.set(-.16,.35*env+.1,.35*env);p.fr.set(.16,.35*env+.1,.35*env);p.hl.set(-.6,1.6,.1);p.hr.set(.6,1.6,.1)}
 if(!S.air&&S.speed<6&&S.stick!==undefined&&!T_){const q=Math.sin(t*5.5);p.hl.z-=.12*q;p.hr.z-=.12*q;p.hl.y+=.10*q;p.hr.y+=.10*q;o.plant=.5-.5*q}
 for(const[i,h]of[[0,p.hl],[1,p.hr]])SKH[i].copy(h).divideScalar(1.12);o.wide/=1.12;return o}
/* the crawler's axles find the rock on their own while the body lags behind and leans */
const CR={f:0,r:0,l:0,p:0,b:0};function crawl(dt,steer,t){const c=Math.cos(S.yaw),s=Math.sin(S.yaw),h=(u,v)=>floorAt(S.x+c*v+s*u,S.z-s*v+c*u,S.y+1.6),k=1-Math.exp(-dt*14);let f=0,r=0;if(!S.air&&!S.vert){const a=h(-1.5,-1.18),b=h(-1.5,1.18),d=h(1.5,-1.18),e=h(1.5,1.18),lean=((b-a)+(e-d))/4.72;f=clamp((b-a)/2.36-lean,-.42,.42);r=clamp((e-d)/2.36-lean,-.42,.42)}CR.f=lerp(CR.f,f,k);CR.r=lerp(CR.r,r,k);const al=clamp(S.turn*.05*Math.min(1,S.speed/8)+Math.sin(t*23)*.004*Math.min(1,S.speed/4),-.14,.14);CR.l=lerp(CR.l,al,dt*7);CR.p=lerp(CR.p,clamp((S.speed-(CR.v??S.speed))*-.08/Math.max(dt,.01)*.1,-.10,.10),dt*5);CR.v=S.speed;CR.b=lerp(CR.b,S.air?.16:0,dt*8);return{t,roll:S.roll,steer,artF:CR.f,artR:CR.r,lean:CR.l,pitch:CR.p,bob:CR.b}}
function trails(dt,m,fx,fz){const w=(m==='foil'||m==='jet')&&!S.air,s=SNOW(m)&&!S.air,life=q=>q.s?8:2.6;for(const q of trail)q.t+=dt;while(trail.length&&(trail[trail.length-1].t>life(trail[trail.length-1])||trail.length>=TN))trail.pop();if((w||s)&&S.speed>1.5&&(!trail.length||Math.hypot(trail[0].x-S.x,trail[0].z-S.z)>(s?1.3:.8)))trail.unshift({x:S.x-fx*.6,z:S.z-fz*.6,rx:Math.cos(S.yaw),rz:-Math.sin(S.yaw),t:0,v:S.speed,s:s?(m==='ski'?1:2):0,ri:w?W.riverInfo(S.x,S.z):null});
 if(!w&&!s&&trail.length&&!trail[0].cut)trail[0].cut=1;for(let i=0;i<TN;i++){const q=trail[Math.min(i,trail.length-1)],o=i*12,c=i*16;if(!q){for(let k=0;k<4;k++)ta[c+k*4+3]=0;continue}const a=q.cut||i>=trail.length?0:(1-q.t/life(q))*Math.min(1,q.v/9)*(q.s?.62:.8),D_=q.s===1?[-.26,-.13,.13,.26]:q.s?[-.56,-.18,.18,.56]:[-(.24+q.t),-(.08+q.t*.45),.08+q.t*.45,.24+q.t];for(let k=0;k<4;k++){const X_=q.x+q.rx*D_[k],Z_=q.z+q.rz*D_[k];tp[o+k*3]=X_;tp[o+k*3+1]=(q.s?floorAt(X_,Z_):q.ri?q.ri.lv+rapidAt(q.ri.s,q.ri.u,q.ri.a,S.t):W.waveNow(X_,Z_,S.t))+.07;tp[o+k*3+2]=Z_;ta[c+k*4]=q.s?.70:.97;ta[c+k*4+1]=q.s?.79:.99;ta[c+k*4+2]=q.s?.93:.97;ta[c+k*4+3]=a}}
 tg.attributes.position.needsUpdate=true;tg.attributes.aC.needsUpdate=true}
/* ================= sound ================= */
let AC=null,out,mute=false;try{mute=localStorage.getItem('azmute')==='1'}catch(e){}const snd={};
function wake(){if(AC){if(AC.state==='suspended')AC.resume();return}try{AC=new AudioContext()}catch(e){return}out=AC.createGain();out.gain.value=mute?0:.8;out.connect(AC.destination);
 const nb=AC.createBuffer(1,AC.sampleRate*2,AC.sampleRate),d=nb.getChannelData(0);let l=0;for(let i=0;i<d.length;i++){const w=Math.random()*2-1;l=l*.97+w*.03;d[i]=w*.35+l*4*.6}snd.nb=nb;
 const loop=(type,f,q)=>{const s=AC.createBufferSource();s.buffer=nb;s.loop=true;const b=AC.createBiquadFilter();b.type=type;b.frequency.value=f;b.Q.value=q;const g=AC.createGain();g.gain.value=0;s.connect(b).connect(g).connect(out);s.start(0,Math.random());return{b,g}};
 snd.wind=loop('bandpass',500,.6);snd.water=loop('lowpass',900,.3);
 const o=AC.createOscillator(),o2=AC.createOscillator(),mf=AC.createBiquadFilter(),mg=AC.createGain();o.type='sawtooth';o2.type='triangle';mf.type='lowpass';mf.frequency.value=700;mg.gain.value=0;o.connect(mf);o2.connect(mf);mf.connect(mg).connect(out);o.start();o2.start();snd.m={o,o2,mf,mg};
 /* a slow pad that changes chord with the country */
 const pg=AC.createGain(),pf=AC.createBiquadFilter();pf.type='lowpass';pf.frequency.value=650;pg.gain.value=.045;pf.connect(pg).connect(out);snd.pad=[0,1,2,3].map(i=>{const a=AC.createOscillator(),g=AC.createGain();a.type=i%2?'triangle':'sawtooth';g.gain.value=.25;a.connect(g).connect(pf);a.detune.value=(i-1.5)*5;a.start();return a})}
const CH={desert:[110,164.8,220,277.2],river:[98,146.8,220,246.9],canyon:[82.4,123.5,185,246.9],forest:[98,146.8,196,246.9],snow:[130.8,196,293.7,329.6],crater:[92.5,138.6,207.7,277.2],paint:[116.5,174.6,220,293.7],dells:[98,146.8,220,293.7],sonora:[110,164.8,246.9,277.2],cat:[87.3,130.8,196,261.6]};
function note(f,d,v,type='triangle',at=0,f2){if(!AC||mute)return;const t=AC.currentTime+at,o=AC.createOscillator(),g=AC.createGain();o.type=type;o.frequency.setValueAtTime(f,t);if(f2)o.frequency.exponentialRampToValueAtTime(f2,t+d);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(v,t+.012);g.gain.exponentialRampToValueAtTime(.0001,t+d);o.connect(g).connect(out);o.start(t);o.stop(t+d+.05)}
function hiss(d,v,f,f2,q=.8,at=0){if(!AC||mute)return;const t=AC.currentTime+at,s=AC.createBufferSource(),b=AC.createBiquadFilter(),g=AC.createGain();s.buffer=snd.nb;b.type='bandpass';b.Q.value=q;b.frequency.setValueAtTime(f,t);b.frequency.exponentialRampToValueAtTime(f2||f,t+d);g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.0001,t+d);s.connect(b).connect(g).connect(out);s.start(t,Math.random());s.stop(t+d)}
const sfx={swap(){note(392,.12,.10);note(587,.16,.10,'triangle',.07)},jump(){hiss(.16,.18,700,1800);note(180,.16,.10,'sine',0,330)},trick(){hiss(.22,.12,900,2600,2)},tick(n){note([523,587,659,784,880,1047][Math.min(5,n-1)],.18,.10)},land(){hiss(.12,.22,260,120);note(90,.12,.14,'sine',0,55)},thud(){hiss(.25,.3,200,80);note(75,.25,.2,'sine',0,40)},splash(k){hiss(.35+k*.5,.22+k*.3,1400,300,.5);hiss(.5+k*.6,.14+k*.2,500,140,.4)},whoosh(){hiss(.6,.28,400,2200,1.4)},chute(){hiss(.35,.3,300,1100,.9);note(220,.3,.06,'sine')},leap(){note(330,.09,.09,'square',0,440)},grab(){hiss(.08,.2,800)},top(){[392,494,587,784].forEach((f,i)=>note(f,.35,.09,'triangle',i*.09))},lip(){hiss(.12,.2,1600,2600,3)},grind(){hiss(.5,.16,3200,2600,6)},fan(){[523,659,784,1047,1319].forEach((f,i)=>note(f,.45,.11,'triangle',i*.085))},bark(){for(const a of[0,.16,.3])note(330,.1,.14,'sawtooth',a,190)},seal(){note(190,.25,.05,'sawtooth',0,150)},roar(){S.roar=1;note(92,1.1,.24,'sawtooth',0,58);note(139,.9,.12,'square',.03,80);hiss(1.0,.26,300,900,.7);note(61,1.2,.2,'sawtooth',.05,42)},stomp(v){note(58,.16,.10+Math.min(.1,v*.004),'sine',0,38)},burn(){hiss(.55,.13,240,420,.5)},boing(){note(150,.5,.2,'sine',0,520);note(300,.4,.1,'triangle',.05,760)},snort(){hiss(.09,.10,520,260,2);hiss(.12,.12,420,200,2,.13);note(120,.12,.05,'sawtooth',.05,80)},caw(){note(520,.16,.03,'sawtooth',0,380);note(500,.16,.03,'sawtooth',.24,360)},honk(){note(420,.16,.06,'sawtooth',0,360)},blow(k){hiss(.9,.25*k,900,500,.5)}};
let pluck=0;
function sound(dt,zone){if(!AC||!snd.wind)return;const t=AC.currentTime,to=(p,v,k=.15)=>p.setTargetAtTime(v,t,k),v=S.speed,air=S.air?1:0;/* wind only under a canopy or in a long fall, never on wheels */to(snd.wind.g.gain,S.glide?.045:S.mode==='foot'&&air&&S.vy<-10?.06:0,.4);to(snd.wind.b.frequency,380,.4);let near=0;for(const f of W.FALLS)near=Math.max(near,1-Math.hypot(f.end[0]-S.x,f.end[2]-S.z)/70);near=Math.max(near,(S.rapid||0)*(WATER(S.mode)?.42:0));S.rapid=WATER(S.mode)?S.rapid:0;to(snd.water.g.gain,Math.max(near*.42,WATER(S.mode)?.018+Math.min(v,20)*.001:0));to(snd.water.b.frequency,near>.1?1500:420+v*14);
 /* [idle Hz, flat-out Hz, loudness, muffle]: flat out is only as busy as an engine cruising in top gear. Pedal bikes, electric or not, have no motor sound */
 const mt={car:[33,58,.07,430],truck:[26,48,.09,340],sled:[30,52,.06,380],rover:[70,100,.008,340],heli:[36,46,.07,300],jet:[70,105,.008,380],moto:[62,92,.008,320],rc:[80,125,.007,420],foil:S.craft===1?[36,60,.05,420]:[58,78,S.craft===2?0:.006,260]}[S.mode];if(mt&&(v>.5||S.mode==='heli')){const f=mt[0]+(mt[1]-mt[0])*Math.pow(clamp(v/(M[S.mode]?.b||30),0,1),.7);to(snd.m.o.frequency,f,.25);to(snd.m.o2.frequency,f*1.5,.25);to(snd.m.mf.frequency,mt[3]);to(snd.m.mg.gain,mt[2]*(.6+.4*Math.min(1,v/20)),.25)}else to(snd.m.mg.gain,0);
 const c=CH[zone]||CH.desert;snd.pad.forEach((o,i)=>to(o.frequency,c[i],1.2));pluck-=dt;if(pluck<0){pluck=rand(.5,2.4);const n=c[(Math.random()*4)|0]*[2,2,4,3][(Math.random()*4)|0];note(n,1.8,.028,'sine');note(n*2,1.2,.009,'sine',.02)}
 /* hand drums, louder as you walk up to the dance */
 if(F.dance.d<80&&!mute){const q=60/118/2,k=Math.floor(S.t/q);if(k!==S.dk){S.dk=k;const l=(1-F.dance.d/80)**1.6*.5,s=k%8;if(s===0||s===3||s===6)note(86,.22,l*.55,'sine',0,52);if(s===2||s===4||s===7)note(212,.09,l*.22,'triangle',0,170);if(s%2)hiss(.04,l*.16,5200,4200,1.5);if(k%32===0)note([220,246.9,293.7,329.6][(k/32|0)%4],1.9,l*.12,'triangle')}}}
/* ================= camera ================= */
const camT=V(),camP=V();let camInit=false,zoomF=1;const ZOOMS=[['Close',1],['Mid',1.6],['Far',2.5],['Sky',4.4]];let zoomI=1;try{const z=localStorage.getItem('azzoom');if(z!==null&&ZOOMS[+z])zoomI=+z}catch(e){}
$('zoom').onclick=()=>{zoomI=(zoomI+1)%4;zoomF=1;try{localStorage.setItem('azzoom',zoomI)}catch(e){}$('zoom').textContent='Zoom: '+ZOOMS[zoomI][0]};$('zoom').textContent='Zoom: '+ZOOMS[zoomI][0];
function lens(){camera.fov=innerWidth<innerHeight?62:48;camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix()}lens();
const DIST={ebike:10.5,car:13.5,truck:14.5,moto:12.5,rc:9,foil:12.5,raft:16,jet:9.5,sled:13.5,ski:11.5,rover:15,heli:21,balloon:34,foot:10};let camD=14,carK=0,pitchK=0,hillK=0;
/* lazy chase: eases round behind you, holds still on foot, in the air and on walls, and for a while after you move the view yourself */
let chase=true,backT=0,swing=0;try{chase=localStorage.getItem('ramblerscam')!=='free'}catch(e){}
const camLabel=()=>$('cam').textContent='Cam: '+(chase?'Follow':'Free');$('cam').onclick=()=>{chase=!chase;look0=-9;try{localStorage.setItem('ramblerscam',chase?'follow':'free')}catch(e){}camLabel()};camLabel();
function chaseCam(dt){const d=wrap(S.yaw-camYaw),go=S.speed>3&&!S.climb&&!S.vert&&(!S.air||S.glide)&&S.mode!=='balloon'&&(S.mode!=='foot'||S.glide||S.speed>6)&&!look&&S.t-look0>3&&!inPipe(S.x,S.z,4);backT=go&&Math.abs(d)>2.3?backT+dt:0;const turn=go&&(Math.abs(d)<=2.3||backT>1.2);swing=turn?Math.min(1,swing+dt*1.2):0;if(turn)camYaw+=clamp(d*1.5,-1.5,1.5)*swing*dt*(S.mode==='foot'?.5:1)}
function follow(dt){if(S.fpv){FPV.seat(dt);return}const m=S.mode,high=S.y-floorAt(S.x,S.z,S.y+1);if(chase)chaseCam(dt);if(look)look0=S.t;
 if(S.climb)camYaw+=wrap(S.yaw-camYaw)*Math.min(1,dt*2.4);
 if(S.sky&&S.air)pitchK+=(.35-pitchK)*dt*2;camD=lerp(camD,DIST[m]*(S.sky&&S.air?1.5:1)*(S.glide?1.6:S.climb?1.4:1)*(1+(S.air?0:Math.min(.20,S.speed/130))),Math.min(1,dt*2.5));const d=camD*ZOOMS[zoomI][1]*zoomF,cliff=m==='foot'&&(high>10||S.climb);pitchK=lerp(pitchK,S.climb?-.22:cliff?.22:0,Math.min(1,dt*2));/* tip with the hill: look up a climb, look down a descent */
 const cx=Math.sin(camYaw)*13,cz=Math.cos(camYaw)*13,hill=S.climb||high>14||FLY(m)||waterY(S.x,S.z)!==null||inPipe(S.x,S.z,4)?0:Math.atan((ground(S.x-cx,S.z-cz)-ground(S.x+cx,S.z+cz))/26);hillK=lerp(hillK,clamp(hill,-.5,.5),Math.min(1,dt*1.6));const pt=clamp(camPitch+pitchK+(carK=lerp(carK,m==='car'?.05:0,Math.min(1,dt*2)))-hillK*(hillK>0?.85:.35)+(ZOOMS[zoomI][1]>2?.16:0),S.climb?.08:-.2,1.35);
 const wet=WATER(m)&&!S.air;S.cy=S.cy===undefined||Math.abs(S.cy-S.y)>12?S.y:lerp(S.cy,S.y,1-Math.exp(-dt*(wet?1.6:S.air?16:22)));camT.set(S.x,S.cy+(m==='rc'?1.2:m==='car'||m==='truck'?2.2:m==='heli'||m==='rover'?2.2:m==='balloon'?8:1.5),S.z);const cp=Math.cos(pt)*d,ah=S.climb?0:d*.30*(1-sm(.5,1.1,pt)),up=S.climb?1:d*.085;camA.set(S.x-Math.sin(camYaw)*ah,camT.y+up,S.z-Math.cos(camYaw)*ah);camP.set(S.x+Math.sin(camYaw)*cp,camT.y+Math.sin(pt)*d,S.z+Math.cos(camYaw)*cp);
 /* rise over banks and hummocks; a cliff is not worth climbing for, the window through it does that */
 let y=camP.y;if(!S.climb)for(let i=3;i<=12;i++){const t=i/12,h=ground(lerp(camT.x,camP.x,t),lerp(camT.z,camP.z,t))+1.2;if(h<camT.y+9)y=Math.max(y,camT.y+(h-camT.y)/t)}camP.y=Math.min(y,camT.y+d*1.1);{const h=ground(camP.x,camP.z);if(h<camT.y+14)camP.y=Math.max(camP.y,h+1.4);if(waterY(camP.x,camP.z)!==null)camP.y=Math.max(camP.y,2.4+W.waveNow(camP.x,camP.z,S.t))}
 /* under an arch come in a little. If that would put the camera on your back, stay out and let the slot through the rock open instead */
 {let k=1;if(!S.climb){const n=20;for(let i=3;i<=n;i++){const t=i/n;if(W.solidAt(lerp(camT.x,camP.x,t),lerp(camT.y+.5,camP.y,t)-.3,lerp(camT.z,camP.z,t))){k=Math.max(Math.min(1,7/d),(i-1.6)/n);break}}}if(k<.62)k=1;pullK=k<pullK?lerp(pullK,k,1-Math.exp(-dt*11)):lerp(pullK,k,1-Math.exp(-dt*1.6));if(pullK<.995){camP.x=lerp(camT.x,camP.x,pullK);camP.z=lerp(camT.z,camP.z,pullK);camP.y=lerp(camT.y+1.1*(1-pullK),camP.y,pullK);camA.x=lerp(S.x,camA.x,pullK);camA.z=lerp(S.z,camA.z,pullK)}}
 /* move with the rider first, then ease: an uneven frame can no longer jerk the picture */
 const rig=!(S.vert||S.climb),jx=S.x-(S.pcx??S.x),jz=S.z-(S.pcz??S.z);S.pcx=S.x;S.pcz=S.z;if(rig){const k=1-Math.exp(-dt*2.5);S.lvx=lerp(S.lvx||0,-Math.sin(S.yaw)*S.speed,k);S.lvz=lerp(S.lvz||0,-Math.cos(S.yaw)*S.speed,k);if(Math.hypot(jx,jz)<6){camera.position.x+=jx;camera.position.z+=jz;cL.x+=jx;cL.z+=jz}camP.x-=S.lvx*.15;camP.z-=S.lvz*.15;camA.x-=S.lvx*.06;camA.z-=S.lvz*.06}
 if(!camInit||camera.position.distanceTo(camP)>90){camera.position.copy(camP);cL.copy(camA);camInit=true;hillK=clamp(hill,-.8,.9)}else{camera.position.lerp(camP,1-Math.exp(-dt*6));cL.lerp(camA,1-Math.exp(-dt*14))}camera.lookAt(cL)}
let look0=-9,pullK=1;const cL=V(),camA=V();
/* are you really hidden? Check a few times a second, wait a moment, and open along the whole route: about 15 m behind and 26 m ahead */
const CUTR={rc:6,foot:6.5,car:8.5,truck:8.5,rover:8.5,raft:9,heli:10,balloon:14};let cutT=0,cutN=0,cutHid=0;
/* the way you came and the way you can go: feel along the ground a few metres at a time, bending round corners */
const routeV=V();function route(sign,n,to,snap){let x=S.x,z=S.z,y=S.y,h=S.yaw+(sign<0?Math.PI:0);const fly=S.air&&S.y-floorAt(x,z,y+1)>12;for(let i=0;i<n;i++){let ok=false;for(const o of fly?[0]:[0,.3,-.3,.6,-.6,.95,-.95]){const a=x-Math.sin(h+o)*4.4,b=z-Math.cos(h+o)*4.4,w=waterY(a,b),f=Math.max(floorAt(a,b,y+1.6),w===null?-99:w);if(!fly&&f-y>2.8)continue;x=a;z=b;if(!fly)y=lerp(y,Math.max(f,y-4),.8);h+=o*.8;ok=true;break}if(!ok)break}routeV.set(x,y+1,z);if(to.distanceTo(routeV)>45)to.copy(routeV);else to.lerp(routeV,snap)}
function porthole(dt){if(cutHid>0||cutN>.02){const k=cutN<.05?1:1-Math.exp(-dt*5);route(1,6,U.uPb.value,k);route(-1,4,U.uPa.value,k)}if((cutT-=dt)<0){cutT=.09;const e=U.uEye.value,h=S.mode==='heli'?2:1.3;let hid=false;if(!S.climb&&S.started!==0){const c=(y,s)=>W.hides(e.x,e.y,e.z,S.x+Math.cos(camYaw)*s,S.y+y,S.z-Math.sin(camYaw)*s);hid=c(h,0)&&(c(h*.5,.5)||c(h*.5,-.5))}cutHid=hid?Math.min(4,cutHid+1):Math.max(0,cutHid-1)}
 const v=cutHid>0||XR.on;for(const k in rides)if(rides[k].ghost)rides[k].ghost.visible=v;if(me.rig.ghost)me.rig.ghost.visible=v;
 if(S.fpv)cutHid=0;const on=cutHid>=3?1:cutHid===0?0:cutN>.5?1:0;cutN=lerp(cutN,on,1-Math.exp(-dt*(on?7:9)));U.uCut.value=S.fpv?0:cutN*(CUTR[S.mode]||7);const e=U.uEye.value;U.uDark.value=cutN>.05&&ground(e.x,e.z)>e.y?Math.min(1,cutN*1.5):0}
/* ================= words on screen ================= */
let toastT=0,bannerT=0,hudT=0,zone='',vrDirty=true;
function toast(m,s=1.6){$('toast').textContent=m;$('toast').style.opacity=1;toastT=s;vrDirty=true}
function banner(a,b){$('banner').innerHTML='';const x=document.createElement('b');x.textContent=a;const y=document.createElement('span');y.textContent=b;$('banner').append(x,y);$('banner').style.opacity=1;bannerT=2.1;vrDirty=true}
const PLACES=[['Submarine Rock',L.SUB.x,L.SUB.z,20],['Chicken Point',L.CHICK.x,L.CHICK.z,20],["Devil's Staircase",L.STAIR.x,L.STAIR.z,18],['The Slide',L.SLIDE.x,L.SLIDE.z,13],['Mushroom Rock',L.SHROOM.x,L.SHROOM.z,10],['The White Line',L.TWIN.x,L.TWIN.z,25],["Devil's Dining Room",150,96,13],["Devil's Kitchen",-46,-74,17],["Devil's Bridge",-109,-65,26],['Bell Rock',L.BELL.x,L.BELL.z,34],['Courthouse Butte',L.COURT.x,L.COURT.z,42],['Cathedral Rock',L.CATH.x,L.CATH.z,46],['Red Rock Crossing',-106,60,20],['Slide Rock',2,-146,18],['Grasshopper Point',21,-46,14],['Airport Mesa',L.AIR.x,L.AIR.z,32],['Boynton Canyon',L.BOYN.x,-104,32],['Schnebly Hill',200,-88,44],['Red Rock Camp',L.CAMP.x,L.CAMP.z,16],['Ecstatic Dance',L.DANCE.x,L.DANCE.z,16],['Midgley Bridge',0,-150,30],['Snowbowl',L.LODGE.x,L.LODGE.z,32],['Humphreys Peak',L.HUMPH.x,L.HUMPH.z,24],['Lowell Dome',L.LOWELL.x,L.LOWELL.z,18],['Flagstaff',L.TOWN.x,L.TOWN.z,34],['Canyon Village',-250,-222,30],['Havasu Falls',-396,-230,26],['Lava Falls',-440,-275,26],['Catalina State Park',250,250,40]];
const zoneAt=(x,z)=>{for(const[n,a,b,r]of PLACES)if(Math.hypot(x-a,z-b)<r)return n;if(L.peakD(x,z)<L.PEAKS.r)return S.y>120?'Upper Bowl':'San Francisco Peaks';if(L.cratD(x,z)<14)return'Meteor Crater';if(L.paintD(x,z)<8)return'Painted Desert';if(L.gobD(x,z)<8)return'Javelina Flats';if(L.lakeSd(x,z)<4)return'Watson Lake';if(L.dellD(x,z)<0)return'Granite Dells';if(L.rivSd(L.GC,x,z,130)<72)return'Grand Canyon';if(L.rivSd(L.OAK,x,z,60)<(z<-96?26:7))return z<-96?'Oak Creek Canyon':'Oak Creek';if(L.baD(x,z)<4)return'Broken Arrow';if(L.catK(x,z)<1.05)return S.y>76?'Mount Lemmon':L.rivSd(L.SAB,x,z,40)<22?'Sabino Canyon':'Santa Catalinas';if(x<330&&z<L.rimZ(x))return'Mogollon Rim';if(z>176)return x>-110?'Saguaro Country':'Sonoran Desert';if(x>330)return'High Desert';return x<-250?'Prescott Valley':'Red Rock Country'};
function hud(dt){if((toastT-=dt)<=0)$('toast').style.opacity=0;if((bannerT-=dt)<=0)$('banner').style.opacity=0;if((hudT-=dt)>0)return;hudT=XR.on?.22:.12;MM.draw();
 const z=zoneAt(S.x,S.z);if(z!==zone){zone=z;$('place').textContent=z;$('place').classList.remove('in');void $('place').offsetWidth;$('place').classList.add('in');vrDirty=true}
 const g=goal();if(g){const q=next(g),d=Math.hypot(q.x-S.x,q.z-S.z);$('gt').textContent=g.t;$('gs').textContent=`${g.pts?gotN(g)+' of '+g.pts.length:g.h} · ${Math.round(d)}\u00a0m`;$('arw').setAttribute('transform',`rotate(${(wrap(camYaw-Math.atan2(S.x-q.x,S.z-q.z))*180/Math.PI).toFixed(0)})`)}else{$('gt').textContent='Every stamp earned';$('gs').textContent='All of Arizona is yours'}
 $('pts').textContent=(save.score||0).toLocaleString();$('bJump').firstChild.textContent=FLY(S.mode)?(S.hAlt<1.6?'Hop out':'Jump out'):S.climb?'Leap':S.air?'Trick':'Jump';$('bJump').firstChild.style.fontSize=FLY(S.mode)?'16px':'';$('bDown').hidden=!FLY(S.mode);$('swap').hidden=!canSwap();if(canSwap())$('swap').textContent=S.mode==='sled'?'Skis':'Snowmobile';$('bBoost').firstChild.textContent=S.mode==='heli'?'Up':S.mode==='balloon'?'Burner':S.climb?'Let go':S.glide?'Cut':canGlide()?'Chute':S.mode==='raft'?'Paddle':S.mode==='ski'?'Tuck':'Boost';$('bBoost').firstChild.style.fontSize=S.mode==='balloon'?'15px':'';
 const mt=S.glide||S.sky&&S.air||FLY(S.mode)?['Height',clamp((S.y-under())/200,0,1)]:S.climb?['Climbing',clamp((S.y-S.climb.y0)/80,0,1)]:SNOW(S.mode)?['Speed',clamp(S.speed/48,0,1)]:S.mode==='foil'&&L.inLake(S.x,S.z)?[(S.wv||0)>1.4?'Doubled up':'Swell',clamp((S.wv||0)/2.2,0,1)]:null;$('meter').hidden=!mt;if(mt){$('mN').textContent=mt[0]==='Speed'?`${Math.round(S.speed*2.237)} mph`:S.mode==='foil'&&!S.glide?mt[0]:mt[0]+` · ${Math.round(Math.max(0,S.climb?S.y-S.climb.y0:S.y-under()))} m`;$('mB').style.width=(mt[1]*100).toFixed(0)+'%'}if(XR.on)vrDirty=true}
/* ================= the map ================= */
const MAP={open:false,sel:0,c:document.createElement('canvas'),big:null,toggle(v){this.open=v??!this.open;$('map').hidden=!this.open||XR.on;if(this.open){this.draw();sfx.swap();const m=$('map');m.scrollLeft=(S.x-L.X0)/1118*m.scrollWidth-m.clientWidth/2}vrDirty=true},
 base(){const w=1118,h=Math.round(1118*(L.Z1-L.Z0)/(L.X1-L.X0)),k=(L.X1-L.X0)/1118,c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d'),im=x.createImageData(w,h),R=W.colorAt,s=L.SUN;for(let j=0;j<h;j++)for(let i=0;i<w;i++){const X=L.X0+i*k,Z=L.Z0+j*k,y=W.land(X,Z),o=(j*w+i)*4;let r,g,b;const wy=waterY(X,Z);if(wy!==null){const d=clamp((wy-y)/3,0,1);const q=Math.floor(d*3)/3;r=95-52*q;g=176-62*q;b=178-34*q}else{const c=R(X,Z),dx=W.land(X-2,Z)-W.land(X+2,Z),dz=W.land(X,Z-2)-W.land(X,Z+2),l=Math.hypot(dx,4,dz),n=(dx*s[0]+4*s[1]+dz*s[2])/l,k=n<.18?.62:n<.60?.92:1.12;r=c[0]*k;g=c[1]*k;b=c[2]*k}im.data[o]=r;im.data[o+1]=g;im.data[o+2]=b;im.data[o+3]=255}x.putImageData(im,0,0);
  x.lineCap=x.lineJoin='round';const path=(p,wd,co)=>{x.strokeStyle=co;x.lineWidth=wd;x.beginPath();p.forEach((q,i)=>x[i?'lineTo':'moveTo']((q[0]-L.X0)/k,(q[1]-L.Z0)/k));x.stroke()};for(const r of L.ROADS)path(r.p,8,'#4a4256');for(const r of L.ROADS)path(r.p,4,'#ffd98a');for(const d of L.DECKS.filter(d=>d.k!=='dive'))path([d.a,d.b],5,'#4a4256'),path([d.a,d.b],2.4,'#fff3d6');
  for(let i=0;i<620;i++){const q=(i*37)%W.tiles.length,t=W.tiles[q],pr=t.props[(i*13)%Math.max(1,t.props.length)];if(!pr)continue;const kn=W.kindName(pr.k);if(kn==='rock'||kn==='sage')continue;x.fillStyle=kn==='saguaro'?'#4f8a4a':kn==='pine'||kn==='snowfir'?'#3f6a4a':'#6f8a52';const a=(pr.x-L.X0)/k,b=(pr.z-L.Z0)/k;x.beginPath();x.moveTo(a,b-9);x.lineTo(a+4,b+2);x.lineTo(a-4,b+2);x.fill()}return c},
 draw(){this.big=this.big||this.base();const c=this.c,w=c.width=1118,h=c.height=this.big.height+120,x=c.getContext('2d'),H0=this.big.height,k=(L.X1-L.X0)/1118,px=X=>(X-L.X0)/k,pz=Z=>(Z-L.Z0)/k;x.fillStyle='#fbf0d9';x.fillRect(0,0,w,h);x.drawImage(this.big,0,0);const f=(s,wt=800)=>`${wt} ${s}px "National Park",Arial,sans-serif`;
  STAMPS.forEach(s=>{const a=px(s.x),b=pz(s.z);x.fillStyle=has(s.id)?'#d8432b':'rgba(255,248,230,.95)';x.strokeStyle='#4a2f2a';x.lineWidth=2.5;x.beginPath();for(let k=0;k<10;k++){const r=k%2?5:11,t=k*.628-1.57;x.lineTo(a+Math.cos(t)*r,b+Math.sin(t)*r)}x.closePath();x.fill();x.stroke()});
  this.hit=[];L.SPOTS.forEach((s,i)=>{const o=s.l||[0,0],a=clamp(px(s.x)+o[0],90,w-120),b=clamp(pz(s.z)+o[1],60,H0-10);x.font=f(25);const tw=x.measureText(s.n).width+28,sel=(XR.on||this.pad)&&i===this.sel;let by=b-32;x.fillStyle=sel?'#d8432b':'#fff6e0';x.strokeStyle='#4a2f2a';x.lineWidth=3;x.beginPath();x.roundRect(a-tw/2,by-18,tw,36,9);x.fill();x.stroke();x.beginPath();x.moveTo(a-8,by+17);x.lineTo(a,by+30);x.lineTo(a+8,by+17);x.fill();x.stroke();x.fillRect(a-8,by+13,16,5);x.fillStyle=sel?'#fff6e0':'#4a2f2a';x.textAlign='center';x.textBaseline='middle';x.fillText(s.n,a,by+1);this.hit.push([a-tw/2-8,by-25,tw+16,62,i])});
  x.save();x.translate(px(S.x),pz(S.z));x.rotate(-S.yaw);x.fillStyle='#f0a92b';x.strokeStyle='#2a1f2e';x.lineWidth=4;x.beginPath();x.moveTo(0,-20);x.lineTo(14,14);x.lineTo(0,7);x.lineTo(-14,14);x.closePath();x.stroke();x.fill();x.restore();
  x.fillStyle='#fbf0d9';x.fillRect(0,H0,w,120);x.fillStyle='#d8432b';x.fillRect(0,H0,w,6);x.fillStyle='#4a2f2a';x.textAlign='left';x.textBaseline='middle';x.font=f(46);x.fillText('ARIZONA',30,H0+62);x.font=f(25,500);x.textAlign='right';const s=L.SPOTS[this.sel];x.fillText(XR.on||this.pad?`${s.n}. A to go, X to close`:`${Object.keys(save.st).length} of ${STAMPS.length} stamps. Tap a sign to go there.`,w-30,H0+62);
  if(this.tex)this.tex.needsUpdate=true;const v=$('mapC');v.width=w;v.height=h;v.getContext('2d').drawImage(c,0,0)}};
const MM=MiniMap({base:()=>MAP.big=MAP.big||MAP.base(),x0:L.X0,z0:L.Z0,x1:L.X1,z1:L.Z1,me:()=>S,goal:()=>{const g=goal();return g?next(g):null},marks:()=>STAMPS.map(s=>[s.x,s.z,has(s.id)]),span:()=>S.speed>34||S.y>70?210:125,tap:()=>MAP.toggle(true)});$('goal').after(MM.c);
$('mapB').onclick=()=>MAP.toggle();$('mapX').onclick=()=>MAP.toggle(false);
$('mapC').onclick=e=>{const r=e.target.getBoundingClientRect(),H=e.target.height,k=Math.min(r.width/1118,r.height/H),ox=(r.width-1118*k)/2,oy=(r.height-H*k)/2,x=(e.clientX-r.left-ox)/k,y=(e.clientY-r.top-oy)/k;let b=null,bd=1e9;for(const[a,q,w,h,i]of MAP.hit){const d=Math.hypot(Math.max(0,a-x,x-a-w),Math.max(0,q-y,y-q-h));if(d<bd){bd=d;b=i}}if(bd<26)travel(b)};
function travel(i){const s=L.SPOTS[i];Object.assign(S,{x:s.x,z:s.z,yaw:s.yaw,vy:0,speed:0,air:false,climb:null,glide:false,vert:null,trick:null,combo:[],turn:0,jam:0,jams:0,slide:null,fy:undefined,wv:undefined,wvv:0,lwy:undefined,vws:0,vwp:0,fvx:0,fvz:0,spin:0,out:0,sky:0,pad:null,padOut:null,from:null,rapidN:null,runK:null,cy:undefined,bank:0,vg:0,psF:0,stick:undefined,high:0,airT:0,cool:.3});camYaw=s.yaw;const w=waterY(S.x,S.z);S.y=w!==null?w:floorAt(S.x,S.z);nrm.set(0,1,0);trail.length=0;camInit=false;MAP.toggle(false);S.mode='';setMode(pick(S.x,S.z,S.y));if(WATER(S.mode))S.speed=S.mode==='foil'?10:3;for(const p of W.PADS)if(Math.hypot(p.x-S.x,p.z-S.z)<8)S.padOut=p;auto();palette(S.x,S.z,1,S);pin=null;hudT=0;S.gone=0;S.lx=S.x;if(S.mode==='car')TOW.on=0;if(XR.on)recentre();W.lod(S.x,S.z)}
/* ================= headset: the world as a table in front of you ================= */
const XR={on:false,U:23,face:0,prev:{},T:V(0,.8,-.9),placed:false,y:0,cx:undefined};
const rig=new THREE.Group();scene.add(rig);const stage=new THREE.Group();rig.add(stage);
const hc=document.createElement('canvas');hc.width=768;hc.height=300;const hx=hc.getContext('2d'),htex=new THREE.CanvasTexture(hc);htex.colorSpace=THREE.SRGBColorSpace;const hudM=new THREE.Mesh(new THREE.PlaneGeometry(.6,.234),new THREE.MeshBasicMaterial({map:htex,transparent:true,fog:false,depthTest:false,toneMapped:false}));hudM.renderOrder=30;stage.add(hudM);MM.card(THREE,hudM);
MAP.c.width=1118;MAP.c.height=Math.round(1118*(L.Z1-L.Z0)/(L.X1-L.X0))+120;MAP.tex=new THREE.CanvasTexture(MAP.c);MAP.tex.colorSpace=THREE.SRGBColorSpace;const mapM=new THREE.Mesh(new THREE.PlaneGeometry(1.05,1.05*MAP.c.height/1118),new THREE.MeshBasicMaterial({map:MAP.tex,transparent:true,fog:false,depthTest:false,toneMapped:false}));mapM.renderOrder=40;mapM.visible=false;stage.add(mapM);
const QC=window.QuestControls?QuestControls(THREE,stage,{width:.7,tall:true,cards:false}):null;if(QC){for(const m of[QC.panel,QC.cards.left.mesh,QC.cards.right.mesh])m.material.map.colorSpace=THREE.SRGBColorSpace;}

const hands=[0,1].map(i=>{const c=renderer.xr.getController(i);c.addEventListener('connected',e=>c.userData.src=e.data);c.add(new THREE.Mesh(new THREE.SphereGeometry(.014,10,8),new THREE.MeshBasicMaterial({color:0xf0a92b,fog:false})));rig.add(c);return c});
const PAD3=window.RidePads?RidePads(THREE,rig,renderer):null;if(PAD3)for(const c of hands)c.children[0].visible=false;
/* what the buttons do changes with what you ride: on the panel, and pinned to the real controllers when you look at them */
let labK='';function labels(){if(!QC)return;const st={name:NAME[S.mode],climb:!!S.climb,glide:!!S.glide,air:!!S.air,fpv:!!S.fpv,fly:FPV.can(),craft:nextCraft()};if(canSwap()){st.left={upper:S.mode==='sled'?'Change to skis':'Change to snowmobile'}}const m=RideMap(S.mode,st),k=JSON.stringify(m);if(k===labK)return;labK=k;QC.set(m);if(PAD3)PAD3.set(m)}
const FPV=FirstPerson(THREE,{S,XR,camera,rig,stage,holder,player,renderer,hudM,mapM,QC,me:()=>me.g,map:()=>MAP.open,can:()=>FLY(S.mode)?S.mode:S.glide?'glide':'',lens,reset:()=>{camInit=false},recentre,getYaw:()=>camYaw,setYaw:v=>{camYaw=v},getPitch:()=>camPitch,setPitch:v=>{camPitch=v},toast,swap:()=>sfx.swap()});
const CRAFT=CraftButton({next:()=>nextCraft(),go:()=>swapCraft()});
function drawVR(){if(!vrDirty)return;vrDirty=false;const x=hx,f=(s,w=800)=>`${w} ${s}px "National Park",Arial,sans-serif`;x.clearRect(0,0,768,300);x.fillStyle='rgba(251,240,217,.96)';x.beginPath();x.roundRect(4,4,760,292,22);x.fill();x.strokeStyle='#4a2f2a';x.lineWidth=5;x.stroke();x.fillStyle='#d8432b';x.fillRect(7,58,754,5);x.textBaseline='middle';x.textAlign='left';x.fillStyle='#4a2f2a';x.font=f(33);x.fillText(zone,28,33);x.textAlign='right';x.fillText((save.score||0).toLocaleString(),740,33);x.textAlign='left';x.font=f(38);const g=goal();x.fillText(g?g.t:'Every stamp earned',28,98,712);x.font=f(29,500);x.fillText($('gs').textContent+(XR.fps?` · ${XR.fps} fps`:''),28,142,712);
 x.fillStyle='#d8432b';x.font=f(38);const a=toastT>0?$('toast').textContent:bannerT>0?$('banner').textContent:S.climb?'A: leap   B: let go':FLY(S.mode)?(S.mode==='heli'?'Trigger: up':'Trigger: burner')+'  Grip: down  A: out  Y: '+(S.fpv?'outside':'first person'):canSwap()?(S.mode==='sled'?'Y: skis':'Y: snowmobile'):FPV.can()?(S.fpv?'Y: outside view':'Y: first person'):nextCraft()?'Y: change to '+nextCraft().toLowerCase():canGlide()?'B: open the chute':'';x.fillText(a,28,196,712);const mt=!$('meter').hidden;if(mt){x.fillStyle='#4a2f2a';x.font=f(26,500);x.fillText($('mN').textContent,28,243,340);x.fillStyle='#e6d3ad';x.fillRect(380,230,356,26);x.fillStyle='#f0a92b';x.fillRect(380,230,356*parseFloat($('mB').style.width||0)/100,26)}htex.needsUpdate=true}
function controlsXR(dt,fr){const ses=renderer.xr.getSession();if(!ses)return;GameShell.readHands(renderer,hands,fr,PAD3?PAD3.grips:undefined);for(const h of['left','right'])if(!hands.some(c=>c.userData.side===h))XR.prev[h]=null;input.x=input.y=0;input.boost=input.down=false;for(const c of hands){const s=c.userData.src,g=s&&s.gamepad;if(!g)continue;const h=s.handedness,now=g.buttons.map(b=>b.pressed),was=XR.prev[h]||[],hit=i=>now[i]&&!was[i],ax=g.axes[2]||0,ay=g.axes[3]||0;
  if(hit(0)){if(MAP.open)travel(MAP.sel);else boostTap()};if(now[0])input.boost=true;if(now[1])input.down=true;
  if(h==='left'){if(MAP.open){if(Math.hypot(ax,ay)>.6){if(!XR.pick){XR.pick=1;const a=L.SPOTS[MAP.sel];let b=-1,bd=1e9;L.SPOTS.forEach((q,i)=>{if(i===MAP.sel)return;const dx=q.x-a.x,dz=q.z-a.z,d=Math.hypot(dx,dz),k=(dx*ax+dz*ay)/(d*Math.hypot(ax,ay));if(k>.35&&d/(k*k)<bd){bd=d/(k*k);b=i}});if(b>=0){MAP.sel=b;MAP.draw()}}}else XR.pick=0}else if(Math.hypot(ax,ay)>.15){input.x=ax;input.y=ay}if(hit(4))window.__vrm?.toggle();if(hit(5)){if(FPV.toggle()||swapCraft());else if(canSwap())swapSnow();else $('goal').onclick()}}
  else{if(Math.abs(ax)<.3)XR.flick=false;else if(Math.abs(ax)>.7&&!XR.flick){XR.flick=true;camYaw-=Math.sign(ax)*Math.PI/4;S.stick=undefined;recentre()}if(Math.abs(ay)>.6&&Math.abs(ax)<.5)XR.U=clamp(XR.U*(1+ay*dt),15,80);if(hit(3)){camYaw=S.yaw;recentre();S.stick=undefined}if(hit(4)){if(MAP.open)travel(MAP.sel);else doJump()}if(hit(5))boostTap()}XR.prev[h]=now}}
const LEASH=9;function recentre(){XR.cx=S.x;XR.cz=S.z;XR.y=S.y}
function xrFollow(dt){if(S.climb&&!XR.cl)camYaw=Math.round((S.yaw-camYaw)/(Math.PI/4))*Math.PI/4+camYaw;XR.cl=!!S.climb;if(XR.cx===undefined||Math.hypot(S.x-XR.cx,S.z-XR.cz)>70)recentre();const dx=S.x-XR.cx,dz=S.z-XR.cz,d=Math.hypot(dx,dz);if(d>LEASH){const k=Math.min(1,dt*6)*(d-LEASH)/d;XR.cx+=dx*k;XR.cz+=dz*k}XR.y=lerp(XR.y,S.y,Math.min(1,dt*(S.vert&&S.high>14?6:S.air?(S.glide?2:S.vy<-8?2.8:.7):2)))}
const eyeV=V(),meV=V();function clearOf(mesh,hw,hh,dt){mesh.updateWorldMatrix(true,false);eyeV.setFromMatrixPosition(renderer.xr.getCamera().matrixWorld);mesh.worldToLocal(eyeV);let c=1;for(const u of[.5,2.2,3.6]){mesh.worldToLocal(meV.set(S.x,S.y+u,S.z));const k=eyeV.z/(eyeV.z-meV.z);if(k>0&&k<3){const x=eyeV.x+(meV.x-eyeV.x)*k,y=eyeV.y+(meV.y-eyeV.y)*k;if(Math.abs(x)<hw+.1&&Math.abs(y)<hh+.1)c=0}}const m=mesh.material;m.transparent=true;m.opacity=lerp(m.opacity,c,Math.min(1,dt*14));mesh.visible=m.opacity>.03}
function frameRig(fr,dt){if(FPV.rig(fr,dt))return;if(!XR.placed&&fr){const p=fr.getViewerPose(renderer.xr.getReferenceSpace());if(p){const m=p.transform.matrix;let fx=-m[8],fz=-m[10];const l=Math.hypot(fx,fz)||1;fx/=l;fz/=l;XR.face=Math.atan2(-fx,-fz);XR.T.set(m[12]+fx*.74,clamp(m[13]-.86,.25,1),m[14]+fz*.74);XR.placed=true;recentre()}}
 const yaw=camYaw-XR.face,c=Math.cos(yaw),s=Math.sin(yaw),q=XR.U,T=XR.T;rig.scale.setScalar(q);rig.rotation.y=yaw;rig.position.set(XR.cx-q*(T.x*c+T.z*s),XR.y-q*T.y,XR.cz-q*(-T.x*s+T.z*c));stage.position.copy(T);stage.rotation.y=XR.face;hudM.position.set(-.76,.98,-.3);hudM.scale.setScalar(.8);hudM.rotation.set(.18,.82,0,'YXZ');mapM.visible=MAP.open;mapM.position.set(0,.80,-.32);mapM.rotation.x=-.12;
 if(QC){QC.panel.position.set(-.76,.79,-.3);QC.panel.scale.setScalar(.7);QC.panel.rotation.set(.04,.82,0,'YXZ');QC.update(renderer.xr.getCamera(),hands.filter(h=>h.userData.src).map(h=>({hand:h.userData.src.handedness,obj:h})));clearOf(QC.panel,.35,.1,dt)}clearOf(hudM,.3,.12,dt);const far=1700/q;if(Math.abs(camera.far-far)>1){camera.near=.05;camera.far=far;camera.updateProjectionMatrix()}}
const dim=Comfort(THREE,{camera,rig,XR,busy:()=>MAP.open});
$('vr').onclick=async()=>{wake();try{const ses=await navigator.xr.requestSession('immersive-vr',{optionalFeatures:['local-floor']});XR.on=true;S.started=1;XR.placed=false;XR.prev={};MAP.toggle(false);rig.add(camera);camera.position.set(0,0,0);camera.quaternion.identity();renderer.xr.setFramebufferScaleFactor(1);XR.q=-1;quality(0);await renderer.xr.setSession(ses);if(ses.updateTargetFrameRate&&ses.supportedFrameRates&&Array.from(ses.supportedFrameRates).includes(72))ses.updateTargetFrameRate(72).catch(()=>{});U.uCalm.value=1;U.uSea.value=swell.k=.7;ses.addEventListener('end',()=>{XR.on=false;U.uCalm.value=0;U.uSea.value=swell.k=1;dim.off();MAP.toggle(false);scene.add(camera);camera.near=.3;camera.far=3200;lens();W.lodCfg.near=34;W.lodCfg.far=640;W.thin([1,.7,.5][FLAT.q]);F.crowd.k=[1,.7,.4][FLAT.q];camInit=false;rig.position.set(0,0,0);rig.rotation.set(0,0,0);rig.scale.setScalar(1)})}catch(e){toast('VR could not start')}};
/* headset detail: starts lush, and trims itself a step at a time if the frame rate sags */
const QUAL=[[34,0,600,.8,1,.5],[34,0,640,.7,.6,.75],[30,0,560,.45,.3,1]];
function quality(q){if(XR.q===q)return;XR.q=q;const a=QUAL[q];W.lodCfg.near=a[0];renderer.xr.setFoveation(a[5]);W.lodCfg.far=a[2];W.thin(a[3]);F.crowd.k=a[4];XR.low=0}
function pace(now){XR.n=(XR.n||0)+1;if(!XR.t0){XR.t0=now;return}if(now-XR.t0<1000)return;XR.fps=Math.round(XR.n*1000/(now-XR.t0));XR.n=0;XR.t0=now;XR.age=(XR.age||0)+1;XR.low=XR.fps<65&&XR.age>4?(XR.low||0)+1:0;if(XR.on){if(XR.low>=3&&XR.q<2){quality(XR.q+1);XR.age=1}}else{FLAT.bad=XR.fps<(GameShell.power.rate||60)*.66&&XR.age>4&&!document.hidden&&S.started&&!wait0()?FLAT.bad+1:0;if(FLAT.bad>=4&&FLAT.q<2){trim(FLAT.q+1)}}
 $('fps').textContent=`${XR.fps} fps${(XR.on?XR.q:FLAT.q)?(XR.on?' · trimmed '+XR.q:GameShell.power.saver?' · saver':FLAT.q>GameShell.power.q?' · trimmed '+FLAT.q:''):''}\n${S.x|0}, ${S.z|0}`}
const FLAT={q:0,bad:0,far:W.lodCfg.far},wait0=()=>!!document.querySelector('#gs-over:not([hidden]),#map:not([hidden])');
/* how much to draw on a flat screen: 0 all of it, 1 mobile, 2 battery saver. Starts where shared/shell.js says and steps up if the frame rate can't keep up */
function trim(q){FLAT.q=q;FLAT.bad=0;XR.age=1;renderer.setPixelRatio(Math.min(devicePixelRatio,[1.75,1.4,1.05][q]));W.thin([1,.7,.5][q]);F.crowd.k=[1,.7,.4][q];W.lodCfg.far=FLAT.far*[1,1,.7][q]}
trim(GameShell.power.q);GameShell.power.on(q=>{if(!XR.on)trim(q)});
/* ================= every frame ================= */
$('mute').onclick=()=>{mute=!mute;try{localStorage.setItem('azmute',mute?'1':'0')}catch(e){}wake();if(out)out.gain.value=mute?0:.8;$('mute').textContent=mute?'Sound off':'Sound on'};$('mute').textContent=mute?'Sound off':'Sound on';
addEventListener('resize',()=>{lens();renderer.setSize(innerWidth,innerHeight)});
GameShell.vrMenu(THREE,renderer,{title:'Paused',busy:()=>MAP.open,back:()=>MAP.toggle(false),items(){const on=id=>$(id)&&!$(id).hidden,press=id=>({label:$(id).textContent.trim(),run(){$(id).click()}});return[
 {label:'Map',close:1,run(){MAP.toggle(true)}},{label:'Next stamp',close:1,run(){$('goal').click()}},
 {label:'Zoom in',run(){XR.U=Math.max(15,XR.U*.75)}},{label:'Zoom out',run(){XR.U=Math.min(80,XR.U/.75)}},{label:'Face my way',close:1,run(){camYaw=S.yaw;recentre();S.stick=undefined}},
 ...['swap','tod','sea','mute'].filter(on).map(press)]}});
/* your place, kept for Continue */
const KEEP=GameShell.keep({key:'ramblersarizona',save,store,spot:()=>S.air||S.climb||S.glide||S.swim||S.vert||S.grind||S.sky>0||MAP.open||['heli','balloon','train','ride','rocket'].includes(S.mode)?null:{x:+S.x.toFixed(1),z:+S.z.toFixed(1),yaw:+S.yaw.toFixed(2),...YEAR.keep()},go(a){YEAR.back(a);L.SPOTS.push({n:'',x:a.x,z:a.z,yaw:a.yaw||0,k:''});travel(L.SPOTS.length-1);L.SPOTS.pop();S.speed=Math.min(S.speed,8)}});
const GM=GameShell.menu({keep:KEEP,title:'Ramblers Arizona',vr:()=>$('vr')});
let lastT=performance.now();
function frame(now,fr){const dt=clamp((now-lastT)/1000,0,.05);lastT=now;pace(now);const wait=GM.frozen();tick(wait?0:dt,fr,wait)}
function tick(dt,fr,wait){if(XR.on)controlsXR(dt,fr);U.uT.value+=wait?.012:dt;if(!wait){const n=dt>.024?2:1;for(let i=0;i<n;i++)step(dt/n);checks(dt);animate(dt)}
 YEAR.step(wait?0:dt);F.lifeStep(wait?.008:dt,U.uT.value,S);S.t=U.uT.value;W.puffStep(dt,U.uT.value,S.x,S.z);
 palette(S.x,S.z,Math.min(1,dt*1.1),S);U.uP.value.set(S.x,S.y,S.z);FPV.step(dt);rides.balloon.hull.material.uniforms.uHull.value=S.fpv==='balloon'?.007:.04;CRAFT.step();sets(dt);if(XR.on){labels();xrFollow(dt);frameRig(fr,dt);if(PAD3)PAD3.update(renderer.xr.getCamera(),dt,MAP.open);dim(dt);drawVR()}else if(wait)title();else follow(dt);stage.visible=XR.on;for(const h of hands)h.visible=XR.on&&!!h.userData.src&&h.visible;
 if(XR.on){const c=renderer.xr.getCamera();U.uEye.value.setFromMatrixPosition(c.matrixWorld)}else{camera.updateMatrixWorld();U.uEye.value.copy(camera.position)}W.lod(S.x,S.z);porthole(wait?0:dt);if(!wait){hud(dt);const w=weights(S.x,S.z);let b='desert';for(const k in w)if(w[k]>(w[b]||0))b=k;sound(dt,b)}renderer.render(scene,camera)}
/* the title drifts past Cathedral Rock */
let tt=0;function title(){tt+=.0016;if(S.started)return follow(.016);const q=innerWidth<innerHeight,a=Math.sin(tt)*.35+2.2,d=q?82:92;camera.position.set(L.CATH.x+Math.sin(a)*-d,q?26:24,L.CATH.z+Math.cos(a)*d-8);camera.position.y=Math.max(camera.position.y,ground(camera.position.x,camera.position.z)+6);camera.lookAt(L.CATH.x,q?34:32,L.CATH.z)}
document.addEventListener('click',()=>{if(!document.querySelector('#gs-over:not([hidden])'))S.started=1},true);
travel(0);palette(S.x,S.z,1,S);tick(0,null,false);S.started=0;
renderer.setAnimationLoop(frame);$('load').remove();
/* gamepad on phones and computers */
{let padB=false,padD=false,flick=0;
const hold=on=>{if(on){if(!boostTap()){boostHeld=true;padB=true}}else if(padB){boostHeld=false;padB=false}};
Pad.game({help:'Left stick: move · Right stick: look and zoom · A: jump or trick · RT or X: boost or glide · Y: next stamp · Back: map · Start: pause',
 labels:{'#bJump':0,'#bBoost':7,'#mapB':8,'#goal':3,'#cam':11,'#zoom':'R stick','#fpvB':4,'#craftB':4,'#swap':4,'#bDown':6},
 release(){hold(false);input.x=input.y=0},
 custom(p){if(!MAP.open||Pad.shown('gs-over')){if(!MAP.open)MAP.pad=false;return false}
  if(!MAP.pad){MAP.pad=true;MAP.draw()}
  const ax=(p.held(15)?1:0)-(p.held(14)?1:0)||p.lx,ay=(p.held(13)?1:0)-(p.held(12)?1:0)||p.ly,m=Math.hypot(ax,ay);
  if(m<.4)flick=0;else if(m>.6&&!flick){flick=1;const a=L.SPOTS[MAP.sel];let b=-1,bd=1e9;L.SPOTS.forEach((q,i)=>{if(i===MAP.sel)return;const dx=q.x-a.x,dz=q.z-a.z,d=Math.hypot(dx,dz),k=(dx*ax+dz*ay)/(d*m);if(k>.35&&d/(k*k)<bd){bd=d/(k*k);b=i}});if(b>=0){MAP.sel=b;MAP.draw()}}
  if(p.hit(0)){MAP.toggle(false);travel(MAP.sel)}else if(p.hit(1)||p.hit(8)||p.hit(9))MAP.toggle(false);return true},
 play(p){Pad.drive(input,p);if(p.used)wake();

  {if(p.rx){look0=S.t;camYaw-=p.rx*2*p.dt}if(p.ry)zoomF=Math.max(.5,Math.min(5,zoomF*(1+p.ry*1.5*p.dt)))}
  if(p.hit(0))doJump();if(p.hit(3))$('goal').click();if(p.hit(8))MAP.toggle();if(p.hit(11))$('cam').click();if(p.hit(4)&&!FPV.toggle()&&!swapCraft())swapSnow();downHeld=p.held(5)||p.held(6);
  const on=p.held(7)||p.held(2)||p.held(1);if(on&&p.hit(7)|p.hit(2)|p.hit(1))hold(true);else if(!on)hold(false)}});}
/* now and then a big set builds ahead of you out on the open water */
function deepAt(x,z){return x>L.X0+14&&x<L.X1-14&&z>L.Z0+14&&z<L.Z1-14&&W.land(x,z)<-2?openAt(x,z):0}function sets(dt){if(surf.step(dt,S.x,S.z,S.yaw,WATER(S.mode)&&!S.glide&&!MAP.open,deepAt,S.speed))toast('Big set coming',1.6)}
window.G={KEEP,pick:(x,z,y,m)=>{const o=S.mode,X=S.x,Z=S.z,Y=S.y;S.mode=m;S.x=x;S.z=z;S.y=y;const r=pick(x,z,y);S.mode=o;S.x=X;S.z=Z;S.y=Y;return r},surf,openAt,deepAt,SW,board,bail,swapSnow,down:v=>downHeld=!!v,TOW,tow,YEAR,tod:i=>{YEAR.hold(i);palette(S.x,S.z,1,S)},boost:v=>boostHeld=!!v,cut:()=>[cutHid,U.uCut.value],pull:()=>pullK,collect,S,L,W,F,U,tick,step,animate,checks,input,travel,doJump,boostTap,renderer,scene,camera,save,STAMPS,stamp,setMode,MAP,XR,PAL,GM,T,follow,pick,title,cam:(y,p,z)=>{if(y!==undefined)camYaw=y;if(p!==undefined)camPitch=p;if(z!==undefined)zoomF=z;camInit=false},getCam:()=>camYaw,me:()=>me};