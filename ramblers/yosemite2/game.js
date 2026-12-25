/* You: riding, climbing, jumping, camera, map, sound, headset */
import{swell,THREE,U,Geo,Rig,ink}from'./engine.js';import{Year}from'../../shared/year.js';
import*as L from'./layout.js';import*as W from'./world.js';import*as F from'./life.js';
import{ghost,Rider,R0,canopyGeo}from'./models.js';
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
 valley:{c:H(0x3f8ebb,0x9fd0d2,0xffeab6,0xd3e2c6,0xb4d0c0,0x7391b0,0xfff1c8,0x1f6f8f,0x5fb7b0),fog:[120,520]},
 river:{c:H(0x2c7fb4,0x86c5d3,0xfbe3ae,0xbfdcd6,0xa5cbd0,0x6b8fb4,0xfff0c9,0x1f6f8f,0x5fb7b0),fog:[120,520]},
 falls:{c:H(0x4f8aa6,0x9ccbcc,0xf2eccc,0xc6ded4,0xa9c8c4,0x6c93ac,0xfff2d4,0x1f6370,0x5aa79a),fog:[90,440]},
 grove:{c:H(0x54808a,0x99bfb4,0xf4e2b0,0xd2d8b4,0xaec4ac,0x66898e,0xffeec0,0x255f70,0x5b9b94),fog:[80,420]},
 walls:{c:H(0x4a6fb0,0xe0a58c,0xffd08c,0xeec4a4,0xd7aca6,0x78719f,0xffe2b0,0x2a5f8f,0x6fb0bc),fog:[150,620]},
 tunnel:{c:H(0x55679f,0xeb9d86,0xffd694,0xf0c8a6,0xd9ada4,0x7a729e,0xffe6b8,0x33608c,0x7fa8b0),fog:[130,600]},
};
function weights(x,z){const w={valley:.3};const g=(k,v)=>{if(v>.002)w[k]=v};
 g('river',(1-sm(14,40,Math.abs(z-L.rz(x))))*.8);g('falls',Math.max(1-sm(10,70,Math.hypot(x-70,z+104)),1-sm(10,60,Math.hypot(x+256,z-106)))*1.8);g('grove',(1-sm(40,90,Math.hypot(x-L.GROVE.x,z-L.GROVE.z)))*2);
 g('walls',Math.max((1-sm(70,130,Math.hypot(x-L.HALF.x,z-L.HALF.z)))*.9,1-sm(50,120,Math.hypot(x-L.ELCAP.cx,z+128)))*1.5);g('tunnel',(1-sm(40,100,Math.hypot(x-L.VIEW.x,z-L.VIEW.z)))*2.4);return w}
const DUSK=H(0x3f56a4,0xe8968c,0xffd08a,0xecb8a0,0xd49a9e,0x7268a4,0xffdfae,0x2c5c90,0x86a4b4),DARK=H(0x070d2a,0x172250,0x4a4684,0x2b3468,0x1d2650,0x2f3a78,0x8f9fdc,0x0d2246,0x23486c);
/* a day lasts about four minutes, and each new morning is the next season (shared/year.js) */
const YEAR=Year(THREE,U,{key:'yos',dusk:DUSK,dark:DARK,L:[86,1e4,136,16],say:['The falls are roaring', 'Long warm evenings', 'Oaks and dogwoods turn', 'Snow in the valley'],round:[[['clear',60],['rain',24],['clear',60],['cloud',26]],[['clear',160],['cloud',20]],[['clear',90],['cloud',26],['rain',18]],[['snow',42],['clear',66],['snow',30],['clear',60]]],tell:(a,b)=>{toast(a,1.6);banner(a,b)},note:t=>{toast(t,1.4);sfx.swap()}});
const palNow={c:PAL.valley.c.map(c=>[...c]),fog:[120,520]};const PU=['uSky0','uSky1','uSky2','uFogA','uFogB','uShade','uLight','uDeep','uShal'];
function palette(x,z,k,S){const w=weights(x,z);let t=0;for(const n in w)t+=w[n];const c=PAL.valley.c.map(()=>[0,0,0]);let f0=0,f1=0;for(const n in w){const p=PAL[n],q=w[n]/t;p.c.forEach((v,i)=>{for(let j=0;j<3;j++)c[i][j]+=v[j]*q});f0+=p.fog[0]*q;f1+=p.fog[1]*q}
 /* climb high and the haze clears */
 const up=S?sm(20,100,S.y):0;f0*=1+.5*up;f1*=1+.35*up;
 f1*=YEAR.paint(c,k);
 palNow.c.forEach((v,i)=>{for(let j=0;j<3;j++)v[j]+=(c[i][j]-v[j])*k});palNow.fog[0]+=(f0-palNow.fog[0])*k;palNow.fog[1]+=(f1-palNow.fog[1])*k;
 PU.forEach((n,i)=>U[n].value.setRGB(...palNow.c[i],THREE.LinearSRGBColorSpace));U.uFog.value.set(palNow.fog[0]*1.9,palNow.fog[1]*2.5);U.uWet.value=0;U.uBow.value=lerp(U.uBow.value,Math.hypot(x+256,z-90)<70?1:0,k*.5);W.rain.visible=false;YEAR.sky(W.rain,k)}
/* ================= you and everything you ride ================= */
const player=new THREE.Group(),pivot=new THREE.Group(),holder=new THREE.Group();scene.add(player);player.add(pivot);pivot.add(holder);
const me=new Rider('peter',true);holder.add(me.g);
const rides={};for(const[k,s]of[['ebike',1.12],['bus',1],['rc',1.25],['foil',1.12]]){const d=R0[k]();const r=new Rig(d.g,d.bones,{hull:k==='bus'?.03:.016,ghost});r.anim=d.anim;r.group.scale.setScalar(s);r.group.visible=false;holder.add(r.group);rides[k]=r}
const RIDE_OF={ebike:'ebike',bus:'bus',rc:'rc',foil:'foil',foot:null};
const canopy=new Rig(canopyGeo(),1,{hull:.03});canopy.set(0,0,0,0);canopy.group.position.set(0,1.56,.05);holder.add(canopy.group);
/* the person holding the remote */
const pilot=new THREE.Group();scene.add(pilot);const remote=(()=>{const g=new Geo();g.box(.26,.16,.09,0x2a2834,0,0,0);g.rod([.08,.08,0],[.14,.62,-.1],.008,0xd9d5da,.005,4);for(const s of[-1,1])g.rod([s*.07,.02,-.04],[s*.07,.03,-.10],.015,0xf2b134,.015,5);const m=new THREE.Mesh(g.build(),ink());pilot.add(m);m.position.set(0,1.12,-.40);return m})();
/* blob shadow */
const blob=new THREE.Mesh(new THREE.CircleGeometry(1,24),new THREE.ShaderMaterial({uniforms:{...U,uA:{value:.45}},transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-4,vertexShader:'varying vec2 q;void main(){q=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'uniform vec3 uShade;uniform float uA;varying vec2 q;void main(){float d=length(q);gl_FragColor=vec4(uShade*.35,uA*(1.-smoothstep(.82,.90,d)));}'}));blob.renderOrder=5;scene.add(blob);
/* ribbons left behind: wakes, sled tracks */
const TN=90,trail=[],tg=new THREE.BufferGeometry(),tp=new Float32Array(TN*4*3),ta=new Float32Array(TN*4*4);{const ix=[];for(let i=0;i<TN-1;i++)for(const o of[0,2]){const a=i*4+o;ix.push(a,a+1,a+4,a+1,a+5,a+4)}tg.setIndex(ix);tg.setAttribute('position',new THREE.BufferAttribute(tp,3).setUsage(THREE.DynamicDrawUsage));tg.setAttribute('aC',new THREE.BufferAttribute(ta,4).setUsage(THREE.DynamicDrawUsage));
 const m=new THREE.Mesh(tg,new THREE.ShaderMaterial({uniforms:U,transparent:true,depthWrite:false,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3,vertexShader:'attribute vec4 aC;varying vec4 vC;void main(){vC=aC;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}',fragmentShader:'varying vec4 vC;void main(){gl_FragColor=vec4(vC.rgb,step(.04,vC.a)*vC.a);}'}));m.frustumCulled=false;m.renderOrder=5;scene.add(m)}
/* ================= state ================= */
const S={x:L.CAMP.x,z:L.CAMP.z-12,y:0,vy:0,yaw:0,speed:0,mode:'foot',air:false,high:0,airT:0,t:0,ph:0,turn:0,bank:0,trick:null,combo:[],cool:0,climb:null,glide:false,vert:null,sF:0,sL:0,vg:0,boosting:false,crank:0,roll:0,dive:0,stoke:0};
const WATER=m=>m==='foil';
/* max speed, boost speed, pull, turn rate, pull of the hill, steepest climb, jump, gravity, how hard it sticks to the ground */
const M={
 ebike:{v:20,b:28,a:8,t:3.0,h:.36,l:1.4,j:11.5,g:23,k:8},
 bus:{v:21,b:31,a:9,t:1.9,h:.12,l:.95,j:14,g:17,k:17},
 rc:{v:11,b:17,a:11,t:3.6,h:.3,l:1.4,j:11,g:22,k:6},
 foil:{v:17,b:25,a:7,t:2.5,h:0,l:0,j:11.5,g:19,k:6},
 foot:{v:9,b:14,a:30,t:12,h:0,l:1.7,j:11,g:23,k:30},
};
const NAME={ebike:'eMTB',bus:'Shuttle bus',rc:'RC car',foil:'eFoil',foot:'On foot'};
const segNear=(x,z)=>{let best=99,dx=1,dz=0,st=0,br=null,bi=0;for(const r of L.ROADS){const p=r.p;if(r.bb===undefined){r.bb=[1e9,-1e9,1e9,-1e9];for(const q of p){r.bb[0]=Math.min(r.bb[0],q[0]);r.bb[1]=Math.max(r.bb[1],q[0]);r.bb[2]=Math.min(r.bb[2],q[1]);r.bb[3]=Math.max(r.bb[3],q[1])}}if(x<r.bb[0]-12||x>r.bb[1]+12||z<r.bb[2]-12||z>r.bb[3]+12)continue;for(let i=1;i<p.length;i++){const d=L.segD(x,z,p[i-1],p[i]);if(d<best){best=d;br=r;bi=i;const l=Math.hypot(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1]);dx=(p[i][0]-p[i-1][0])/l;dz=(p[i][1]-p[i-1][1])/l;st=r.st||0}}}return{d:best,dx,dz,st,r:br,i:bi}};
const deckHere=()=>{for(const d of L.DECKS){const[u,v]=L.deckU(d,S.x,S.z);if(u>0&&u<d.L&&Math.abs(v)<d.hw&&S.y>d.y(u)-2.4&&d.y(u)>ground(S.x,S.z)+.6)return d}return null};
/* the ground decides what you ride */
/* on or beside a wave rock */
const inPipe=(x,z,m=0)=>L.waveD(x,z)<m,inRcp=(x,z)=>S.mode==='rc'&&L.RCP.D(x,z)<1;
const nearCamp=(x,z,m=0)=>Math.hypot(x-L.CAMP.x,z-L.CAMP.z+3)<12+m;
function pick(x,z,y){const dk=deckHere();if(dk)return dk.k==='road'&&S.mode==='bus'?'bus':'ebike';
 const w=waterY(x,z);if(w!==null&&y<w+(S.mode==='foil'?4:1.2))return'foil';
 if(W.topAt(x,z))return'foot';
 if(inPipe(x,z,3))return'ebike';
 /* walk up on the heights, at the foot of the walls and round the campfire; the pup likes that */
 if(y>30)return'foot';if(W.slopeAt(x,z)>(S.mode==='foot'?.8:1.25))return'foot';if(nearCamp(x,z,S.mode==='foot'?3:0))return'foot';
 if(S.mode==='foot')for(const q of[2.5,4.5])if(ground(x-Math.sin(S.yaw)*q,z-Math.cos(S.yaw)*q)>y+q*1.4)return'foot';
 const rd=segNear(x,z),al=Math.abs(-Math.sin(S.yaw)*rd.dx-Math.cos(S.yaw)*rd.dz);if(S.mode==='bus'?rd.d<7:rd.d<3.2&&al>.75)return'bus';
 if(L.lineD(x,z,L.TENAYA)<3.4&&Math.abs(z-L.rz(x))>L.RW)return'foot';
 if(L.meadowAt(x,z,S.mode==='rc'?2.5:-1.5)||S.mode==='rc'&&L.RCP.D(x,z)<1)return'rc';return'ebike'}
/* no open water in the valley, so nothing to change to */
const nextCraft=()=>'',swapCraft=()=>false;
function setMode(m,quiet){if(S.mode===m&&!quiet)return;const old=S.mode;S.mode=m;S.trick=null;S.turn=0;if(!(WATER(m)&&WATER(old)))trail.length=0;for(const k in rides)rides[k].group.visible=RIDE_OF[m]===k;S.pop=.28;canopy.group.visible=false;
 const rc=m==='rc';if(rc!==(me.g.parent===pilot)){me.g.parent.remove(me.g);(rc?pilot:holder).add(me.g)}
 if(rc){const a=S.yaw,qx=S.x+Math.sin(a)*1+Math.cos(a)*6,qz=S.z+Math.cos(a)*1-Math.sin(a)*6;pilot.position.set(qx,floorAt(qx,qz,S.y+1),qz)}pilot.visible=rc;me.g.visible=m!=='bus';
 if(!quiet){toast(NAME[m],1.2);sfx.swap();burst(9,S.x,S.y+.5,S.z,{s:.22,v:4.4,c:0xfff6e0,l:.4})}hudT=0;vrDirty=true}
/* ================= tricks ================= */
const X=[1,0,0],Y=[0,1,0],Z=[0,0,1],CK=[.62,.74,.26],CB=[.84,.32,-.44],DB=[.55,.8,.24];
/* name, points, axis, turns, seconds, pose */
const T={
 ebike:{up:[['Front flip',170,X,-1,.62]],down:[['Backflip',150,X,1,.6]],side:[['Three-sixty',120,Y,1,.52],['Barrel roll',180,Z,1,.6]],any:[['Superman',160,Y,0,.55,'super'],['No hander',110,Y,0,.5,'nohand'],['Tailwhip',190,Y,0,.55,'whip'],['Corked flip',240,CB,1,.66],['Late no hander',210,Y,1,.6,'nohand']]},
 bus:{up:[['Bus front flip',300,X,-1,.7]],down:[['Bus backflip',300,X,1,.68]],side:[['Bus 360',180,Y,1,.55],['Barrel roll',220,Z,1,.62]],any:[['Corked bus flip',360,CB,1,.72],['Double cork shuttle',520,DB,2,.88]]},
 rc:{up:[['Front flip',120,X,-1,.46]],down:[['Backflip',110,X,1,.46]],side:[['Barrel roll',130,Z,1,.44],['Flat spin',100,Y,1,.42]],any:[['Double cork',320,DB,2,.72],['Corked flip',190,CB,1,.52]]},
 foil:{up:[['Front flip',220,X,-1,.85]],down:[['Backflip',210,X,1,.85]],side:[['Three-sixty',160,Y,1,.72],['Back roll',190,Z,1,.8]],any:[['Method grab',150,Y,0,.7,'method'],['Tweaked air',140,Y,0,.65,'indy'],['Corked foil',330,CB,1,.95]]},
 foot:{up:[['Front flip',150,X,-1,.62],['Pike',190,X,-1,.7,'pike']],down:[['Gainer',180,X,1,.66],['Double gainer',340,X,2,.95,'tuck']],side:[['Barrel roll',160,Z,1,.6],['Full twist',200,Y,1,.6]],any:[['Swan dive',160,Y,0,.8,'swan'],['Cannonball',130,X,-1,.8,'tuck'],['Corked gainer',300,CB,1,.8]]},
};
let last='';
function doTrick(){if(S.trick){if(S.trick.t>S.trick.dur*.45)S.queue=1;return}S.queue=0;const l=T[S.mode],ax=input.x+kx(),ay=input.y+ky(),m=Math.hypot(ax,ay);
 /* the stick picks the family: back, sideways, or let the board decide */
 let set=l.any;const r=Math.random();if(m>.35){if(ay>.6)set=l.down;else if(Math.abs(ax)>.62)set=l.side;else if(r<.5)set=l.up}else if(r<.3)set=l.side;else if(r<.45)set=l.down;
 let k,n=0;do{k=set[(Math.random()*set.length)|0]}while(k[0]===last&&++n<4);last=k[0];const sg=set===l.side&&ax>.3?-1:1;S.trick={n:k[0],pts:k[1],ax:new THREE.Vector3(...k[2]).normalize(),turns:k[3]*sg,dur:k[4],pose:k[5],t:0};S.pumped=0;sfx.trick()}
function endTrick(k){S.combo.push([k.n,k.pts]);ev('trick',k);const n=S.combo.length;if(n>1)toast(n+' in a row',.9);sfx.tick(n)}
function payout(base){if(!S.combo.length)return;const n=S.combo.length,p=Math.round(S.combo.reduce((a,c)=>a+c[1],0)*(1+(n-1)*.5)/10)*10;score(p);const nm=n===1?S.combo[0][0]:n===2?S.combo.map(c=>c[0]).join(' + '):`${n}-trick combo`;banner(nm,'+'+p);ev('combo',{n,p,names:S.combo.map(c=>c[0])});S.combo=[];S.stoke=Math.min(1,S.stoke+.2*n);}
function launch(vy){S.air=true;S.vy=vy;S.airT=0;S.high=0;S.y+=.05;S.grind=null;S.pumped=0;S.loop=0;S.tk=0}
function land(hard){const k=S.trick;S.trick=null;S.queue=0;S.vert=null;if(k){if(k.t/k.dur>.72)endTrick(k);else{S.speed*=.6;toast('Sketchy',.9);sfx.thud();burst(8,S.x,S.y+.4,S.z,{s:.4,c:dustC()})}}
 if(!S.combo.length&&S.airT>1.7)S.combo.push([S.airT>2.8?'Huge air':'Big air',Math.round(S.airT*60)]);if(S.airT>.5)ev('air',{t:S.airT,h:S.high,mode:S.mode});payout()}
const dustC=()=>WATER(S.mode)?0xf6fbf8:[0xcfc79a,0xd8c9a8,0xe9d3a2,0xc7b8a8,0xd8d0c4,0x9a6a48,0xc7b080][W.kindAt(S.x,S.z)]||0xd8c9a8;
/* ================= input ================= */
const input={x:0,y:0,boost:false},keys={};let joy=null,look=null,camYaw=S.yaw,camPitch=.40,boostHeld=false;
const kx=()=>(keys.KeyD||keys.ArrowRight?1:0)-(keys.KeyA||keys.ArrowLeft?1:0),ky=()=>(keys.KeyS||keys.ArrowDown?1:0)-(keys.KeyW||keys.ArrowUp?1:0);
function doJump(){wake();if(MAP.open){return}
 if(S.climb){const c=S.climb;if(!c.leap||c.leap>.12){c.leap=0;c.up=(c.up||0)+6.4;sfx.leap();burst(4,S.x,S.y+.8,S.z,{s:.25,v:2,c:0xe9c9a4})}return}
 if(S.air){if(S.glide){if(!S.trick){S.trick={n:['Canopy spin','Pendulum swing','Corkscrew'][S.gl=((S.gl||0)+1)%3],pts:60,ax:new THREE.Vector3(...(S.gl===1?Y:S.gl===2?X:Z)),turns:S.gl===2?-1:1,dur:1.1,t:0};sfx.trick()}return}doTrick();return}
 const m=M[S.mode];let v=m.j+(S.mode==='foil'?S.speed*.10:0)+(S.boosting?2:0);launch(Math.max(v,S.vg*.6+v*.85));sfx.jump();if(WATER(S.mode))burst(7,S.x,S.y-.3,S.z,{s:.32,v:4,c:0xf6fbf8,l:.45})}
/* a parachute opens from any real height: on foot, or bailing off the bike or the RC car */
/* ---- the parachute: a weight on long lines. The wing leans into the turn, you swing out wide and take a moment to settle ---- */
const SW={R:7.16,a:0,b:0,av:0,bv:0,w:0,grow:0,away:0,ly:0,
 open(){this.a=0;this.av=rand(-.5,.5);this.b=.55;this.bv=1.2;this.w=0;this.grow=0;this.away=0;S.gw=0},
 step(dt){const n=Math.max(1,Math.ceil(dt/.012)),q=dt/n,hi=S.y-Math.max(floorAt(S.x,S.z,S.y+1),waterY(S.x,S.z)??-99);S.flare=lerp(S.flare||0,hi<7&&!S.boosting?1:0,Math.min(1,dt*3));this.w=S.gw||0;
  const lv=sm(1,9,hi),ta=clamp(Math.atan(S.speed*this.w/9.8)*.78,-1.0,1.0)*lv,tb=(S.boosting?-.34:0)+(S.flare||0)*.26;for(let i=0;i<n;i++){this.av+=((ta-this.a)*6.2-this.av*1.25)*q;this.a+=this.av*q;this.bv+=((tb-this.b)*5.4-this.bv*1.3)*q;this.b+=this.bv*q}this.a=clamp(this.a,-1.35,1.35);this.b=clamp(this.b,-.8,.8);this.ta=ta},
 rest(dt){const k=Math.exp(-dt*9);this.a*=k;this.b*=k;this.av=this.bv=0;S.flare=0;S.gw=0},
 draw(dt){const g=canopy.group;if(S.glide){this.grow=Math.min(1,this.grow+dt*2.1);this.away=.75;const e=1-Math.pow(1-this.grow,3),p=1+.10*Math.sin(this.grow*Math.PI);g.scale.set((.16+.84*e)*p,.55+.45*e,.35+.65*e);/* the wing always gets there a little before you do */g.rotation.set(clamp(-this.bv*.05,-.1,.1)+Math.sin(S.t*2.1)*.012,0,clamp((this.ta-this.a)*.30,-.24,.24))}else if(this.away>0){this.away-=dt;const k=Math.max(0,this.away/.75);g.scale.set(.5+.5*k,Math.max(.02,k*k),.6+.4*k);g.rotation.set((1-k)*.9,0,0)}}};
const canGlide=()=>S.air&&!S.glide&&S.mode!=='bus'&&S.mode!=='foil'&&!S.vert&&S.y-floorAt(S.x,S.z,S.y)>(S.mode==='foot'?7:14)&&S.airT>.25;
function boostTap(){wake();if(S.climb){const c=S.climb;S.climb=null;S.x-=c.ux*1.6;S.z-=c.uz*1.6;S.yaw=Math.atan2(c.ux,c.uz);launch(3.5);S.speed=6;S.cool=1;return true}
 if(S.glide){S.glide=false;S.trick=null;S.vy=-3;toast('Cut away. Tap again for the reserve',1.4);return true}
 if(canGlide()){if(S.mode!=='foot')setMode('foot',true);S.glide=true;S.trick=null;S.vy=Math.max(S.vy,-7);S.speed=Math.max(S.speed,10);SW.open();sfx.chute();toast('Chute open. Boost to dive',1.4);return true}
 return false}
addEventListener('keydown',e=>{keys[e.code]=true;if(e.repeat)return;{if(e.code==='KeyV')FPV.toggle();if(e.code==='KeyC')swapCraft()}if(e.code==='Space'){e.preventDefault();doJump()}if(e.code==='ShiftLeft'||e.code==='KeyE'){if(!boostTap())boostHeld=true}if(e.code==='KeyM')MAP.toggle()});
addEventListener('keyup',e=>{keys[e.code]=false;if(e.code==='ShiftLeft'||e.code==='KeyE')boostHeld=false});
const el=renderer.domElement;
el.addEventListener('pointerdown',e=>{wake();try{el.setPointerCapture(e.pointerId)}catch(_){}if(!joy&&e.clientX<innerWidth*.56){joy={id:e.pointerId,x:e.clientX,y:e.clientY};$('stick').style.cssText=`display:block;left:${joy.x}px;top:${joy.y}px`}else if(!look)look={id:e.pointerId,x:e.clientX,y:e.clientY,t:S.t}});
el.addEventListener('pointermove',e=>{if(joy&&e.pointerId===joy.id){let dx=(e.clientX-joy.x)/48,dy=(e.clientY-joy.y)/48;const l=Math.hypot(dx,dy);if(l>1){dx/=l;dy/=l}input.x=dx;input.y=dy;$('stick').firstChild.style.transform=`translate(${dx*34}px,${dy*34}px)`}else if(look&&e.pointerId===look.id){camYaw-=(e.clientX-look.x)*.007;camPitch=clamp(camPitch+(e.clientY-look.y)*.004,.10,1.25);look.x=e.clientX;look.y=e.clientY;look.t=S.t;S.stick=undefined}});
const lift=e=>{if(joy&&e.pointerId===joy.id){joy=null;input.x=input.y=0;$('stick').style.display='none';$('stick').firstChild.style.transform=''}if(look&&e.pointerId===look.id)look=null};
el.addEventListener('pointerup',lift);el.addEventListener('pointercancel',lift);el.addEventListener('wheel',e=>{zoomF=clamp(zoomF*(1+e.deltaY*.001),.5,5)},{passive:true});
$('bJump').addEventListener('pointerdown',e=>{e.preventDefault();doJump()});
$('bBoost').addEventListener('pointerdown',e=>{e.preventDefault();if(!boostTap())boostHeld=true});for(const n of['pointerup','pointerleave','pointercancel'])$('bBoost').addEventListener(n,()=>boostHeld=false);
/* ================= movement ================= */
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
 if(S.mode==='bus'&&!S.air&&mag>.12&&!deckHere()){const q=segNear(S.x,S.z);if(q.r&&!q.st&&q.d<9){const P=q.r.p,k=-Math.sin(head)*q.dx-Math.cos(head)*q.dz>=0?1:-1;let left=5+S.speed*.34,i=k>0?q.i:q.i-1,px=S.x,pz=S.z;while(P[i]&&left>0){const l=Math.hypot(P[i][0]-px,P[i][1]-pz);left-=l;px=P[i][0];pz=P[i][1];i+=k}const want=Math.atan2(-(px-S.x),-(pz-S.z)),off=wrap(want-S.yaw);if(P[i]&&Math.abs(wrap(want-head))<1.5){S.yaw+=clamp(off*4,-3,3)*dt;dh=off*.3;S.speed-=Math.max(0,S.speed-15)*clamp(Math.abs(off)-.12,0,1)*8*dt}}}
  if(S.air){airStep(dt,mag,dh,top,cfg);return}
 /* ---- on the ground or the water ---- */
 if(WATER(S.mode)){const mx=cfg.t;let tr=mag>.12?clamp(dh*2.6,-mx,mx):0;S.turn=lerp(S.turn,tr,Math.min(1,dt*3.6));S.yaw+=S.turn*dt;const want=(mag>.12?Math.max(.5,mag):S.speed>3?.4:0)*top;S.speed=lerp(S.speed,want,Math.min(1,dt*(S.speed<want?cfg.a/9:.6)));
  let nx=S.x+fx*S.speed*dt,nz=S.z+fz*S.speed*dt;if(waterY(nx,nz)===null&&W.land(nx,nz)>2.2){S.speed*=-.25;nx=S.x;nz=S.z;S.yaw+=dh>0?.05:-.05}[nx,nz]=W.bump(nx,nz,.8,S.y);S.x=nx;S.z=nz;edge();const wy=waterY(S.x,S.z);if(wy===null){S.y=Math.max(S.y,floorAt(S.x,S.z,S.y+2));auto();return}
  /* the foil holds its height and the water moves underneath */
  if(S.fy===undefined){S.fy=S.y;S.fv=0}const tg=lerp(.30,1.25,sm(.5,3.5,S.speed)),n=Math.max(1,Math.ceil(dt/.009)),q=dt/n;for(let i=0;i<n;i++){S.fv+=((tg-S.fy)*9-S.fv*6)*q;S.fy+=S.fv*q}S.y=S.fy;
  S.bank=lerp(S.bank,clamp(S.turn*.26*Math.min(1,S.speed/8),-.75,.75),Math.min(1,dt*6));S.vg=0;auto();return}
 /* slopes under you, along the way you point and across */
 const e=S.mode==='rc'?.5:S.mode==='bus'?1.8:.9,hf=floorAt(S.x+fx*e,S.z+fz*e,S.y+1.5),hb=floorAt(S.x-fx*e,S.z-fz*e,S.y+1.5),rx=Math.cos(S.yaw),rz=-Math.sin(S.yaw),hr=floorAt(S.x+rx*e,S.z+rz*e,S.y+1.5),hl=floorAt(S.x-rx*e,S.z-rz*e,S.y+1.5);
 const foot=S.mode==='foot',pipe=inPipe(S.x,S.z,2)||inRcp(S.x,S.z);let sF=(hf-hb)/(2*e),sL=(hr-hl)/(2*e);S.sF=sF;S.sL=sL;
 const cs=1/Math.sqrt(1+sF*sF);
 if(foot){S.yaw+=clamp(dh,-cfg.t*dt,cfg.t*dt);S.speed=lerp(S.speed,mag*top*(sF>.6?.7:1),Math.min(1,dt*8))}
 else{const lim=cfg.t*(S.mode==='bus'?lerp(1.2,.7,sm(8,30,S.speed)):1);if(mag>.12){const r=clamp(dh*3.4,-lim,lim)*Math.min(1,.35+S.speed/7);S.turn=lerp(S.turn,r,Math.min(1,dt*7));S.yaw+=S.turn*dt}else S.turn=lerp(S.turn,0,dt*8);
  const want=mag*top*(Math.abs(dh)>2.1&&S.speed>6?.35:1);if(S.speed<want)S.speed+=Math.min(want-S.speed,cfg.a*(S.boosting?1.6:1)*dt);else S.speed-=(S.speed-want)*dt*(mag>.12?.55:1.3);S.speed-=(pipe?.12:cfg.h)*cfg.g*sF*cs*dt;if(S.speed<0)S.speed=mag>.1?1.2:0;if(pipe&&mag>.3&&S.speed<9)S.speed+=12*dt;S.bank=lerp(S.bank,clamp(S.turn*(S.mode==='bus'?-.05:S.mode==='rc'?-.06:.20)*Math.min(1,S.speed/9),-.6,.6),Math.min(1,dt*8))}
 fx=-Math.sin(S.yaw);fz=-Math.cos(S.yaw);const run=S.speed*cs*dt;let nx=S.x+fx*run,nz=S.z+fz*run,hit;if(S.slide){nx+=S.slide[0]*6*dt;nz+=S.slide[1]*6*dt;if((S.slide[2]-=dt)<0)S.slide=null}[nx,nz,hit]=W.bump(nx,nz,S.mode==='bus'?1.6:.55,S.y+.3);if(hit&&S.speed>7){const b=-(fx*hit[0]+fz*hit[1]);if(b>.5){S.speed*=.35;sfx.thud();F.ev.go('bonk')}}
 let h=floorAt(nx,nz,S.y+(foot?.9:.6));const w=waterY(nx,nz);
 if(!pipe&&run>1e-4){const up=(h-S.y)/run,lim=cfg.l*(S.boosting?1.35:1);if(up>lim&&w===null){if(foot&&S.cool<=0&&tryClimb(nx,nz,fx,fz,mag))return;const hx=(floorAt(nx,S.z,S.y+.6)-S.y)/(Math.abs(nx-S.x)+1e-4),hz=(floorAt(S.x,nz,S.y+.6)-S.y)/(Math.abs(nz-S.z)+1e-4);if(hx<=lim)nz=S.z;else if(hz<=lim)nx=S.x;else{nx=S.x;nz=S.z;S.speed*=.4}h=floorAt(nx,nz,S.y+.6)}}
 const px=S.x,pz=S.z;S.x=nx;S.z=nz;edge();
 if(w!==null&&h<w){const wy=W.waveNow(nx,nz,S.t);if(S.y>wy+1.4){launch(Math.min(S.vg,8));return}S.y=wy;setMode('foil');S.fy=undefined;S.speed=Math.max(S.speed,11);burst(6,S.x-fx*1.6,wy+.1,S.z-fz*1.6,{s:.28,v:3.2,c:0xf6fbf8,l:.4});return}
 const vg=(h-S.y)/Math.max(dt,.004);
 /* does the ground fall away faster than you do */
 /* wave rock: at the lip you go straight up, swing round the curve and come back down it, facing the way you came */
 if(S.mode!=='foot'&&S.mode!=='foil'&&S.speed>5)for(const q of L.WAVES){const dx=q[0]-S.x,dz=q[1]-S.z,d=Math.hypot(dx,dz);if(d>q[2]*.35||d<.3||S.y<3+q[3]*.45||S.y>q[3]+7)continue;const ux=dx/d,uz=dz/d,ca=fx*ux+fz*uz;if(ca<.3)continue;
  const tx=-uz,tz=ux,vt=clamp(S.speed*(fx*tx+fz*tz)*.5,-7,7),vy=clamp(S.speed*ca*.95,10,24);S.vert={ux,uz,tx,tz,vt,y0:S.y,yaw:S.yaw,T:2*vy/cfg.g,c:q,r:d+.5};S.x-=ux*.5;S.z-=uz*.5;launch(vy);S.vert.t=0;sfx.lip();return}
 if(S.mode==='rc'&&S.speed>4){/* the quarter pipes round the rim: straight up, turn, and back in */const q=L.RCP.at(S.x,S.z),ca=q?fx*q.nx+fz*q.nz:0;if(q&&ca>.22&&q.v>q.R*.82&&q.v<q.R+1.4&&q.e>.9){const tx=-q.nz,tz=q.nx,vy=clamp(S.speed*ca*1.02,9,22);S.vert={ux:q.nx,uz:q.nz,tx,tz,vt:clamp(S.speed*(fx*tx+fz*tz)*.8,-9,9),y0:S.y,yaw:S.yaw,T:2*vy/cfg.g,free:1};S.x-=q.nx*.5;S.z-=q.nz*.5;launch(vy);S.vert.t=0;sfx.lip();return}}
 /* humps: cross the top from any side and you fly */
 if(S.mode!=='foot'&&S.mode!=='foil'&&S.speed>6)for(const q of L.HUMPS){if(Math.hypot(q[0]-S.x,q[1]-S.z)>q[2]*.6)continue;if((q[0]-px)*fx+(q[1]-pz)*fz>0&&(q[0]-S.x)*fx+(q[1]-S.z)*fz<=0){const vy=clamp(S.speed*(S.mode==='rc'?.56:.48),5,13);if(vy>6)sfx.jump();launch(vy);return}}
 if(S.vg-vg>cfg.k&&S.speed>(foot?2:4)||S.y-h>1.1||S.speed>2&&(S.y-h)/Math.max(run,.02)>(foot?1.6:2.4)){let vy=clamp(Math.min(S.vg,S.speed*.8),foot?-2:-6,30);
  if(S.mode!=='foot'&&vy>3)sfx.jump();launch(vy);return}
 if(unjam(dt,mag,head,px,pz,run,hit))return;
 S.vg=vg>0?vg:lerp(S.vg,vg,.5);S.psF=sF;S.y=h;if(foot)S.ph+=S.speed*dt*1.05;S.roll+=S.speed*dt;S.crank+=S.speed*dt*.55;
 
 if(S.speed>9&&S.mode!=='foot'&&S.mode!=='bus'){const k=W.kindAt(S.x,S.z);if(k===2||k===5||k===0&&Math.random()<.3)if(Math.random()<dt*16)puff(S.x-fx,S.y+.15,S.z-fz,{s:.24,v:2.2,c:dustC(),l:.5,vx:-fx*S.speed*.2,vz:-fz*S.speed*.2})}
 auto()}
/* pushing but not moving? hop the ledge, climb the bank, slide round the wall, or as a last resort go back a few metres */
const crumbs=[];
function unjam(dt,mag,head,px,pz,run,hit){const mv=Math.hypot(S.x-px,S.z-pz);if(mag>.3&&mv<Math.max(.012,run*.25)&&S.cool<=0&&S.x>L.X0+14&&S.x<L.X1-14&&S.z>L.Z0+14&&S.z<L.Z1-14)S.jam=(S.jam||0)+dt;else{S.jam=Math.max(0,(S.jam||0)-dt*2);if(mv>.03&&!S.jam){const c=crumbs[0];if(!c||Math.hypot(c[0]-S.x,c[1]-S.z)>4){crumbs.unshift([S.x,S.z]);if(crumbs.length>8)crumbs.pop();}}}
 if(S.jam<.28)return false;S.jam=0;const hx=-Math.sin(head),hz=-Math.cos(head);if(S.t-(S.jamT||-99)>5||Math.hypot(S.x-(S.jx||0),S.z-(S.jz||0))>5){S.jams=0;S.jx=S.x;S.jz=S.z}S.jamT=S.t;S.jams++;
 if(S.jams>5){const c=crumbs[Math.min(2,crumbs.length-1)];if(c){S.x=c[0];S.z=c[1];S.y=floorAt(S.x,S.z,S.y+6);S.speed=4;S.jams=0;S.vg=0;crumbs.length=0;toast('Back on track',1);return true}}
 let rise=0;for(const q of[1,2,3.5,5,7])rise=Math.max(rise,ground(S.x+hx*q,S.z+hz*q)-S.y);
 if(rise>3&&S.jams%2){const[gx,gz]=grad(S.x+hx*1.6,S.z+hz*1.6),s=Math.hypot(gx,gz);if(s>.7&&(gx*hx+gz*hz)/s>.15&&!inPipe(S.x+hx*3,S.z+hz*3)){startClimb(gx/s,gz/s,s);return true}}
 if(hit&&rise<1.2){const tx=-hit[1],tz=hit[0],k=tx*hx+tz*hz>=0?1:-1;S.yaw=Math.atan2(-tx*k,-tz*k);S.speed=Math.max(S.speed,6);S.slide=[tx*k,tz*k,.45];return true}
 S.yaw=head;S.speed=Math.max(S.speed,7);launch(9.5+Math.min(4,rise*1.4));S.hop=.8;S.cool=.25;sfx.jump();return true}
const edge=()=>{S.x=clamp(S.x,L.X0+10,L.X1-10);S.z=clamp(S.z,L.Z0+10,L.Z1-10)};
function auto(){if(S.air||S.climb||S.grind)return;const m=pick(S.x,S.z,S.y);if(m!==S.mode){if(m==='foil')S.fy=undefined;setMode(m)}}
function airStep(dt,mag,dh,top,cfg){S.airT+=dt;const foot=S.mode==='foot';
 if(S.vert){const v=S.vert;v.t+=dt;S.vy-=cfg.g*dt;if(v.c){const dx=v.c[0]-S.x,dz=v.c[1]-S.z,d=Math.hypot(dx,dz)||1;v.ux=dx/d;v.uz=dz/d;v.tx=-v.uz;v.tz=v.ux}S.x+=v.tx*v.vt*dt;S.z+=v.tz*v.vt*dt;if(v.c){const dx=S.x-v.c[0],dz=S.z-v.c[1],d=Math.hypot(dx,dz)||1;S.x=v.c[0]+dx/d*v.r;S.z=v.c[1]+dz/d*v.r}S.y+=S.vy*dt;const h=floorAt(S.x,S.z,S.y+1);S.high=Math.max(S.high,S.y-v.y0);
    if(S.y<=Math.max(h,v.y0-.6)&&S.vy<0){const sp=Math.hypot(S.vy,v.vt);S.air=false;S.y=Math.min(S.y,floorAt(S.x,S.z,S.y+1));S.y=floorAt(S.x-v.ux*.25,S.z-v.uz*.25,S.y+1);S.x-=v.ux*.25;S.z-=v.uz*.25;S.yaw=Math.atan2(-(-v.ux*-S.vy+v.tx*v.vt),-(-v.uz*-S.vy+v.tz*v.vt));S.speed=sp*.99;S.vg=-8;S.psF=-1;S.stick=undefined;land();sfx.land()}return}
 const rate=foot?2.2:1.2;if(S.glide){/* pull a toggle and the turn builds; let go and it winds down */S.gw=lerp(S.gw||0,mag>.12?clamp(dh*1.7,-1.25,1.25):0,1-Math.exp(-dt*2.3));S.yaw+=S.gw*dt}else if(mag>.12)S.yaw+=clamp(dh,-rate*dt,rate*dt);const fx=-Math.sin(S.yaw),fz=-Math.cos(S.yaw);
 if(S.glide)S.speed=lerp(S.speed,S.boosting?24:14.5,dt*1.6);else if(foot)S.speed=lerp(S.speed,Math.max(S.speed*.7,mag*8),dt*1.2);
 let nx=S.x+fx*S.speed*dt,nz=S.z+fz*S.speed*dt;[nx,nz]=W.bump(nx,nz,.6,S.y);let h=floorAt(nx,nz,S.y+.6);
 S.hop=Math.max(0,(S.hop||0)-dt);if(h>S.y+(S.hop>0?3.6:1.3)){if(foot&&S.cool<=0&&S.airT>.2&&tryClimb(nx,nz,fx,fz,1)){S.glide=false;return}nx=S.x;nz=S.z;h=floorAt(nx,nz,S.y+.6);S.speed*=.55}
 S.x=nx;S.z=nz;edge();
 if(S.glide)S.vy=lerp(S.vy,S.boosting?-9:-2.4-3.4*Math.abs(SW.a)+(S.flare||0)*.9,dt*2.6);else{S.vy-=cfg.g*dt;if(foot)S.vy=Math.max(S.vy,-28)}
 S.y+=S.vy*dt;const w=waterY(S.x,S.z),wy=w===null?-99:S.mode==='foil'?.9:W.waveNow(S.x,S.z,S.t),fl=Math.max(h,wy);S.high=Math.max(S.high,S.y-fl);S.fell=Math.max(S.fell||0,S.y);
 if((foot||S.mode==='ebike'||S.mode==='rc')&&!S.glide&&!S.vert&&S.vy<-9&&S.y-fl<16&&S.high>18&&w===null&&S.y-fl>4){let safe=false;for(let q=1;q<=3;q++)if(waterY(S.x+fx*S.speed*q*.25,S.z+fz*S.speed*q*.25)!==null)safe=true;if(!safe){if(!foot)setMode('foot',true);S.glide=true;S.trick=null;S.vy=-6;SW.open();sfx.chute();toast('Auto glider',1)}}
 if(S.glide)S.gT=(S.gT||0)+dt;else S.gT=0;
 if(S.y<=fl&&S.vy<=.5){const vy=S.vy;S.y=fl;S.fy=fl;S.fv=clamp(vy*.16,-2,0);S.air=false;S.vy=0;S.vg=0;S.psF=0;const chute=S.glide;
  if(chute){S.glide=false;S.trick=null;S.combo.push(['Smooth landing',120+Math.round((S.gT||0)*12)]);S.cool=.6}
  if(wy>=h){const big=clamp(S.high/30,.05,1.4);burst(8+big*24|0,S.x,wy+.2,S.z,{s:.35+big*.7,v:4+big*6,up:1.6,c:0xf6fbf8,l:.6+big*.4});sfx.splash(big);land();if(S.mode!=='foil'){S.fy=undefined;setMode('foil')}S.speed=Math.max(S.speed,11)}
  else{sfx.land();burst(6,S.x,S.y+.15,S.z,{s:.35,v:3,c:dustC(),l:.5});land();if(vy<-19)S.speed*=.8;auto()}
  if(chute){ev('glide',S.gT);S.gT=0}}
}
/* ---- climbing: any steep wall will do ---- */
function grad(x,z){const q=1.5;return[(ground(x+q,z)-ground(x-q,z))/(2*q),(ground(x,z+q)-ground(x,z-q))/(2*q)]}
function tryClimb(nx,nz,fx,fz,mag){if(mag<.3||inPipe(nx,nz,3))return false;const[gx,gz]=grad(nx,nz),s=Math.hypot(gx,gz);if(s<1.5)return false;const ux=gx/s,uz=gz/s;if(fx*ux+fz*uz<.25)return false;let rise=0;for(const q of[2,3.5,5,7])rise=Math.max(rise,ground(nx+ux*q,nz+uz*q)-S.y);if(rise<3.2)return false;
 startClimb(ux,uz,s);return true}
function startClimb(ux,uz,s){S.climb={ux,uz,up:0,y0:S.y,sm:s,t0:S.t};S.jam=0;S.swim=false;S.air=false;S.glide=false;canopy.group.visible=false;S.trick=null;S.combo=[];S.speed=0;S.vy=0;S.high=0;if(S.mode!=='foot')setMode('foot',true);sfx.grab();if(!S.told){S.told=1;toast('Hammer the button to leap up',2.6)}return true}
function climbStep(dt,ix,iy){const c=S.climb;c.leap=(c.leap??1)+dt;c.up=Math.min(c.up||0,14);const v=c.up*3.4;c.up=Math.max(0,c.up-v*dt);const[gx,gz]=grad(S.x,S.z),s=Math.hypot(gx,gz)||1,k=Math.min(1,dt*7);c.ux=lerp(c.ux,gx/s,k);c.uz=lerp(c.uz,gz/s,k);const l=Math.hypot(c.ux,c.uz)||1;c.ux/=l;c.uz/=l;c.sm=lerp(c.sm,s,Math.min(1,dt*5));
 const want=v-iy*(iy>0?6:4.6),dy=want*dt,dl=ix*4.6*dt;/* move until the wall has given you that much height */
 let nx=S.x+c.uz*-dl*-1*1,nz=S.z;const rx=-c.uz,rz=c.ux;nx=S.x+rx*dl;nz=S.z+rz*dl;let run=0;const st=Math.sign(dy)*.03;for(let i=0;i<60&&Math.abs(ground(nx,nz)-(S.y))<Math.abs(dy)&&run<.9;i++){nx+=c.ux*st;nz+=c.uz*st;run+=.03}
 S.x=nx;S.z=nz;const y=ground(nx,nz);S.y=lerp(S.y,y,Math.min(1,dt*22));S.yaw=Math.atan2(-c.ux,-c.uz);S.ph+=dt*(Math.abs(want)+Math.abs(ix)*4)*1.1;S.high=S.y-c.y0;
 const w=waterY(S.x,S.z);if(w!==null&&S.y<w+.2&&dy<0){S.climb=null;S.cool=.8;return}
 /* wedged under a lip? pop over it */
 if(want>1&&S.y-(c.ly??-99)<.02*want*dt*60*.2){c.st=(c.st||0)+dt;if(c.st>.45){S.x+=c.ux*1.2;S.z+=c.uz*1.2;S.y=Math.max(S.y,ground(S.x,S.z))+.2;c.st=0}}else c.st=0;c.ly=S.y;
 let more=0;for(const q of[1.2,2.4,3.6])more=Math.max(more,ground(S.x+c.ux*q,S.z+c.uz*q)-S.y);if(more<1.5&&c.sm<3.2&&dy>=0||more<.9&&dy>0){S.x+=c.ux*1.5;S.z+=c.uz*1.5;S.y=ground(S.x,S.z);S.climb=null;S.cool=.9;S.speed=2;S.stick=undefined;S.vg=0;ev('top',{h:S.y-c.y0,x:S.x,z:S.z});if(S.y-c.y0>14){const p=Math.round(S.y-c.y0)*6;score(p);banner('On top','+'+p)}sfx.top()}
 else if(dy<0&&c.sm<1.1){S.climb=null;S.cool=.6}}
/* ================= stamps: the good things to do in the valley ================= */
let save={};try{save=JSON.parse(localStorage.getItem('ramblersyosemite2')||'{}')}catch(e){}save.st=save.st||{};save.got=save.got||{};const store=()=>{try{localStorage.setItem('ramblersyosemite2',JSON.stringify(save))}catch(e){}};
const score=p=>{save.score=(save.score||0)+p;store();hudT=0};
const rz=L.rz,onDeck=(x,z)=>[x,z];
/* pts: [x, z, height above the floor] ; kind: what you collect ; need: the ride that counts */
const STAMPS=[
 {id:'gems',t:'RC car: grab the meadow gems',h:'The pup gives chase',need:'rc',kind:'gem',r:3.4,pts:[[8,-20],[28,-44],[52,-18],[74,-46],[98,-22],[116,-48]]},
 {id:'shuttle',t:'Drive the shuttle round the loop',h:'Pull up at all six stops',need:'bus',kind:'flag',r:8,pts:[[68,-71],[-78,-74],[-214,-76],[-214,70],[-60,72],[96,70]]},
 {id:'merced',t:'eFoil under the three rock arches',h:'Stay on the Merced',need:'foil',kind:'gem',r:6.5,pts:L.ARCHX.map(x=>[x,rz(x)])},
 {id:'lake',t:'eFoil Mirror Lake',h:'Carve the swell under Half Dome',need:'foil',kind:'gem',r:5,pts:[0,1,2,3,4].map(i=>[L.LAKE.x+Math.cos(i*1.2566)*27,L.LAKE.z+Math.sin(i*1.2566)*27])},
 {id:'arches',t:'Ride over all three rock arches',h:'Up and over, on foot or wheels',kind:'gem',r:5,pts:L.ARCHX.map(x=>[x,rz(x),'deck'])},
 {id:'falls',t:'Feel the spray at four falls',h:'Walk or ride to the bottom',kind:'gem',r:6,pts:['Yosemite Falls','Bridalveil Fall','Sentinel Fall','Ribbon Fall'].map(n=>{const f=W.FALLS.find(q=>q.n===n);return[f.end[0],f.end[2]-f.d*1.5]})},
 {id:'elcap',t:'Climb El Capitan',h:'Walk into the wall, then hammer Leap',x:-185,z:-112},
 {id:'rings',t:'Base jump El Cap through the rings',h:'Leap off the top, tap Glide',kind:'ring',r:10,air:true,x:-185,z:-150,pts:[[-176,-92,108],[-160,-62,92],[-134,-34,74],[-102,-8,54],[-66,20,34]]},
 {id:'target',t:'Land your chute on the meadow target',h:'Aim for the painted rings',x:L.TARGET.x,z:L.TARGET.z},
 {id:'halfdome',t:'Climb Half Dome',h:'The sheer face looks north west',x:310,z:22},
 {id:'pipe',t:'Land a trick off a wave rock',h:'Ride straight up the curled granite, from any side',x:L.WAVES[0][0],z:L.WAVES[0][1]},
 {id:'sequoia',t:'Ride through the giant sequoia',h:'Find the grove in the west',x:L.TUNNELTREE.x,z:L.TUNNELTREE.z},
 {id:'tunnel',t:'Make it up to Tunnel View',h:'Go down to the valley, then climb back to where you began',x:L.VIEW.x,z:L.VIEW.z},
 {id:'pup',t:'Say hello to the camp pup',h:'It is minding the tents',x:L.CAMP.x,z:L.CAMP.z-4},
];
for(const s of STAMPS)if(s.pts&&s.x===undefined){s.x=s.pts[0][0];s.z=s.pts[0][1]}
/* the things to collect */
const gemG=(()=>{const g=new Geo(),a=0x35e0c8,b=0x1fb6a8,P=[[1,0,0],[0,0,1],[-1,0,0],[0,0,-1]];for(let i=0;i<4;i++){const p=P[i],q=P[(i+1)%4],c=i%2?a:b;g.tri([0,1.45,0],[q[0],0,q[2]],[p[0],0,p[2]],c);g.tri([0,-1.45,0],[p[0],0,p[2]],[q[0],0,q[2]],c)}return g.build()})();
const flagG=(()=>{const g=new Geo();g.cyl(.1,.1,4,0x4a2f2a,0,2,0,0,0,6);g.tri([0,4,0],[1.8,3.45,0],[0,2.9,0],0xffcf52);g.tri([0,2.9,0],[1.8,3.45,0],[0,4,0],0xffcf52);g.box(1.6,.2,1.6,0xd8432b,0,.1,0);return g.build()})();
const ringG=(()=>{const g=new Geo();g.torus(7,.6,0xffcf2a,0,0,0,0,0,0,6.2832,36,8);for(let i=0;i<8;i++){const a=i*.785;g.ball(.95,0xd8432b,Math.cos(a)*7,Math.sin(a)*7,0,1,1,1,8)}return g.build()})();
const glowM=ink({glow:1});
for(const s of STAMPS)if(s.pts)s.m=s.pts.map((p,i)=>{const m=new THREE.Mesh(s.kind==='flag'?flagG:s.kind==='ring'?ringG:gemG,glowM);const x=p[0],z=p[1];let y;if(p[2]==='deck')y=(W.deckAt(x,z)??ground(x,z))+2.2;else if(s.air)y=p[2];else{const w=waterY(x,z);y=s.kind==='flag'?W.floorAt(x,z):(w!==null?w+1.8:ground(x,z)+(s.need==='rc'?1.3:2.4))}m.position.set(x,y,z);if(s.air){const q=s.pts[Math.min(i+1,s.pts.length-1)],o=s.pts[Math.max(i-1,0)];m.rotation.y=Math.atan2(q[0]-o[0],q[1]-o[1])}m.visible=false;scene.add(m);return m});
/* a bullseye on the meadow for parachutes */
{const g=new Geo(),x=L.TARGET.x,z=L.TARGET.z,C=[0xd8432b,0xfbf0d9,0xd8432b,0xfbf0d9];[[9,7],[6.6,4.8],[4.4,2.6],[2.2,0]].forEach(([b,a],k)=>{for(let i=0;i<40;i++){const t=i/40*6.2832,u=(i+1)/40*6.2832,P=(r,q)=>[x+Math.cos(q)*r,ground(x+Math.cos(q)*r,z+Math.sin(q)*r)+.12,z+Math.sin(q)*r];g.quad(P(b,u),P(a,u),P(a,t),P(b,t),C[k],[0,1,0]);g.quad(P(b,t),P(a,t),P(a,u),P(b,u),C[k],[0,1,0])}});scene.add(new THREE.Mesh(g.build(),ink({double:true})))}
const has=id=>save.st[id];const gotN=s=>Object.keys(save.got[s.id]||{}).length;
function stamp(id){if(save.st[id])return;save.st[id]=1;store();const s=STAMPS.find(q=>q.id===id);score(1000);const n=Object.keys(save.st).length;$('stampT').textContent=s.t;$('stampN').textContent=`Stamp ${n} of ${STAMPS.length}`;$('stamp').className='on';clearTimeout(stamp.t);stamp.t=setTimeout(()=>$('stamp').className='',3600);if(XR.on)banner('Stamp earned',s.t);sfx.fan();pin=null;hudT=0}
function collect(s,i){save.got[s.id]=save.got[s.id]||{};if(save.got[s.id][i])return;save.got[s.id][i]=1;store();score(100);const m=s.m[i];burst(14,m.position.x,m.position.y,m.position.z,{s:.4,v:6,c:0xfff0a0,l:.6});const n=gotN(s);sfx.tick(n);if(n>=s.pts.length)stamp(s.id);else toast(`${n} of ${s.pts.length}`,1.1);hudT=0}
function ev(k,d){if(k==='combo'){if(S.pipeT>0)stamp('pipe')}if(k==='top'){if(d.x>L.ELCAP.x0-14&&d.x<L.ELCAP.x1+14&&d.z<-100&&S.y>L.ELCAP.h-22)stamp('elcap');if(Math.hypot(d.x-L.HALF.x,d.z-L.HALF.z)<L.HALF.r+8&&S.y>L.HALF.h-24)stamp('halfdome')}if(k==='glide'){const q=Math.hypot(S.x-L.TARGET.x,S.z-L.TARGET.z);if(q<10){stamp('target');const p=q<2.5?500:q<6?300:150;score(p);banner(q<2.5?'Bullseye!':'On target','+'+p)}}}
/* places you have to get to yourself: arriving by map does not count */
function checks(dt){S.gone=(S.gone||0)+Math.min(30,S.speed||0)*dt;S.pipeT=Math.max(0,(S.pipeT||0)-dt);if(S.vert&&inPipe(S.x,S.z,4))S.pipeT=.6;
 if(S.y<8)S.wasLow=1;if(!S.waveTip&&S.started&&S.mode!=='foot'&&inPipe(S.x,S.z,1)){S.waveTip=1;toast('Wave rock: ride straight up it',2.2)}
 for(const s of STAMPS){if(!s.pts||has(s.id))continue;const got=save.got[s.id]||{};for(let i=0;i<s.pts.length;i++){if(got[i])continue;const p=s.m[i].position,d=Math.hypot(p.x-S.x,p.z-S.z);if(d>s.r)continue;const dy=Math.abs(p.y-S.y-1);if(dy>(s.air?s.r:s.kind==='flag'?6:7))continue;
   if(s.air&&!S.glide)continue;if(s.need&&S.mode!==s.need){if(toastT<=0)toast(s.need==='rc'?'The RC car gets these':s.need==='bus'?'Bring a shuttle':'Get these on the eFoil',1.4);continue}collect(s,i)}}
 if(Math.hypot(S.x-L.TUNNELTREE.x,S.z-L.TUNNELTREE.z)<3.5&&S.y<ground(S.x,S.z)+3&&S.gone>6)stamp('sequoia');
 if(Math.hypot(S.x-L.VIEW.x,S.z-L.VIEW.z)<L.VIEW.r-4&&!S.air&&Math.abs(S.y-L.VIEW.y)<4&&S.gone>45&&S.wasLow)stamp('tunnel');
 if(S.mode==='foot'&&!S.air&&Math.hypot(S.x-F.pup.x,S.z-F.pup.z)<4.5){if(!S.met){S.met=1;sfx.bark();toast('The pup says hi',1.6);stamp('pup')}}else if(Math.hypot(S.x-F.pup.x,S.z-F.pup.z)>15)S.met=0;
 if(!S.air&&S.y>L.ELCAP.h-10&&S.x>L.ELCAP.x0-6&&S.x<L.ELCAP.x1+6&&S.z<-112&&!has('elcap'))stamp('elcap');
 if(S.mode==='rc'&&F.pup.chasing)S.chaseT=(S.chaseT||0)+dt;else S.chaseT=0;if(S.chaseT>15){S.chaseT=0;score(150);banner('The pup never gave up','+150')}}
function drawGoals(t){const g=pin&&!has(pin.id)?pin:null;for(const s of STAMPS){if(!s.pts)continue;const got=save.got[s.id]||{};for(let i=0;i<s.m.length;i++){const m=s.m[i],d=Math.hypot(m.position.x-S.x,m.position.z-S.z);const v=!has(s.id)&&!got[i]&&(d<(s.air?260:110)||g===s&&d<400);m.visible=v;if(!v)continue;if(s.kind==='gem'){m.rotation.y=t*1.7+i;m.scale.setScalar((s.need==='rc'?.62:.9)*(1+.08*Math.sin(t*4+i)))}else if(s.kind==='ring')m.scale.setScalar(1+.04*Math.sin(t*3+i))}}}
F.ev.on('honk',()=>sfx.honk());F.ev.on('bonk',()=>{});
let pin=null;const next=s=>{if(!s.pts)return s;const got=save.got[s.id]||{};let b=null,bd=1e9;s.pts.forEach((p,i)=>{if(got[i])return;const d=Math.hypot(p[0]-S.x,p[1]-S.z);if(d<bd){bd=d;b=p}});if(s.air&&!S.glide)return s;return b?{x:b[0],z:b[1]}:s};
const byNear=()=>STAMPS.filter(s=>!has(s.id)).sort((a,b)=>{const p=next(a),q=next(b);return Math.hypot(p.x-S.x,p.z-S.z)-Math.hypot(q.x-S.x,q.z-S.z)});
function goal(){if(pin&&!has(pin.id))return pin;return byNear()[0]||null}
$('goal').onclick=()=>{const o=byNear();if(o.length){const g=goal();pin=o[(o.indexOf(g)+1)%o.length];hudT=0;vrDirty=true}};
/* ================= drawing you ================= */
const V=(...a)=>new THREE.Vector3(...a),v1=V(),v2=V(),F0=V(0,0,-1),Rr=V(),mB=new THREE.Matrix4(),qB=new THREE.Quaternion(),qT=new THREE.Quaternion(),nrm=V(0,1,0),X3=V(1,0,0);
function animate(dt){const m=S.mode,fx=-Math.sin(S.yaw),fz=-Math.cos(S.yaw),p=me.p,t=S.t;
 /* which way is up for the thing you ride */
 const e=m==='bus'?1.8:1.1;if(S.vert){const v=S.vert,k=clamp(v.t/v.T,0,1);nrm.set(-v.ux*.96,.28,-v.uz*.96);const a=k*Math.PI;F0.set(v.ux*.28*Math.cos(a)+v.tx*Math.sin(a)*(v.vt>=0?1:-1),.96*Math.cos(a),v.uz*.28*Math.cos(a)+v.tz*Math.sin(a)*(v.vt>=0?1:-1))}
 else{let tx=0,tz=0;if(!S.air&&!S.climb&&!WATER(m)&&m!=='foot'){tx=(floorAt(S.x+e,S.z,S.y+1)-floorAt(S.x-e,S.z,S.y+1))/(2*e);tz=(floorAt(S.x,S.z+e,S.y+1)-floorAt(S.x,S.z-e,S.y+1))/(2*e);if(!inPipe(S.x,S.z,2)){if(Math.abs(tx)>1.9)tx=0;if(Math.abs(tz)>1.9)tz=0}const l=Math.hypot(tx,tz),mx=inPipe(S.x,S.z,2)?4:1.3;if(l>mx){tx*=mx/l;tz*=mx/l}}else if(S.air&&m!=='foot'&&!WATER(m)){const q=clamp(S.vy*.028,-.45,.45);tx=fx*q;tz=fz*q}
  v1.set(-tx,1,-tz).normalize();nrm.lerp(v1,1-Math.exp(-dt*(S.air?5:inPipe(S.x,S.z,2)?20:12))).normalize();F0.set(fx,0,fz)}
 F0.addScaledVector(nrm,-F0.dot(nrm)).normalize();Rr.crossVectors(F0,nrm).normalize();mB.makeBasis(Rr,nrm,v1.copy(F0).negate());qB.setFromRotationMatrix(mB);
 player.position.set(S.x,S.y,S.z);if(S.vert)player.quaternion.slerp(qB,Math.min(1,dt*18));else player.quaternion.copy(qB);
 if(S.climb){player.position.x-=S.climb.ux*.42;player.position.z-=S.climb.uz*.42;player.position.y-=.6}
 /* spin round the middle of the body */
 const mid=m==='bus'?1.7:m==='rc'?.35:.95;pivot.position.set(0,mid,0);holder.position.set(0,-mid,0);if(S.glide){/* the whole rig turns about the wing, so he swings under it */pivot.position.y=SW.R;holder.position.y=-SW.R}S.pop=Math.max(0,(S.pop||0)-dt);holder.scale.setScalar(1-S.pop/.28*.35);
 let pose=null,k=0;qT.identity();
 if(S.trick){const q=S.trick;q.t+=dt;k=clamp(q.t/q.dur,0,1);const ez=k<.5?2*k*k:1-2*(1-k)*(1-k);qT.setFromAxisAngle(q.ax,q.turns*6.2832*lerp(k,ez,.45));pose=q.pose;if(q.t>=q.dur){if(S.glide){S.combo.push([q.n,q.pts]);S.trick=null}else{endTrick(q);S.trick=null;if(S.queue)doTrick()}}}
 if(S.glide){SW.step(dt);pivot.rotation.set(SW.b,0,SW.a,'YXZ')}else{SW.rest(dt);pivot.rotation.set(0,0,S.bank)}pivot.quaternion.multiply(qT);if(S.air&&m==='foot'&&!S.glide&&!S.trick&&S.vy<-8){const w=waterY(S.x+fx*3,S.z+fz*3);S.dive=lerp(S.dive,w!==null?1:.35,dt*3)}else S.dive=lerp(S.dive,0,dt*9);if(S.dive>.02){qT.setFromAxisAngle(X3,-S.dive*2.45);pivot.quaternion.multiply(qT)}
 const env=Math.sin(Math.min(1,k*1.15)*Math.PI);
 const steer=clamp(S.turn*.22,-.5,.5);for(const r in rides){const R=rides[r];if(!R.group.visible)continue;R.group.position.set(0,0,0);R.group.rotation.set(0,0,0);R.anim(R,{roll:S.roll,steer,crank:S.crank,lean:0,pitch:0,whip:0})}
 const bd=rides[RIDE_OF[m]]&&rides[RIDE_OF[m]].group;S.ph+=S.air&&m==='foot'?dt*4:0;
 p.twist=0;p.roll=0;p.hp=0;p.hy=0;p.ftl=p.ftr=0;p.kl.set(-.12,0,-1);p.kr.set(.12,0,-1);p.el.set(-.6,-.5,.5);p.er.set(.6,-.5,.5);let rate=16,sq=S.air?-.10:0;if(!S.air&&S.wasAir)S.crouch=1;S.wasAir=S.air;S.crouch=Math.max(0,(S.crouch||0)-dt*4);sq-=S.crouch*.16;me.g.rotation.set(0,0,0);me.g.position.set(0,0,0);
 if(m==='ebike'){const c=S.crank,b=1.12,stand=S.air||S.boosting;p.hip.set(0,(stand?1.26:1.165)+sq,stand?.20:.33);p.lean=stand?.62:.36;p.hp=-.1;const hs=Math.sin(steer),hc=Math.cos(steer);for(const s of[-1,1]){const h=s<0?p.hl:p.hr;h.set((s*.31*hc+.18*hs)*b,1.235*b,(-.47+.18*hc-s*.31*hs)*b)}for(const s of[-1,1]){const f=s<0?p.fl:p.fr,a=c+(s<0?Math.PI:0);f.set(s*.15*b,(.33+Math.cos(a)*.17)*b,(.06+Math.sin(a)*-.17)*b)}if(S.air||S.speed<1){p.fl.set(-.17,.40,-.12);p.fr.set(.17,.40,.24)}
  if(pose==='super'){p.hip.lerp(v1.set(0,1.75,.75),env);p.lean=lerp(p.lean,1.45,env);p.fl.lerp(v1.set(-.16,1.85,1.75),env);p.fr.lerp(v1.set(.16,1.85,1.75),env)}if(pose==='nohand'){p.hl.lerp(v1.set(-.95,1.8,.1),env);p.hr.lerp(v1.set(.95,1.8,.1),env);p.lean*=1-env}if(pose==='whip'){bd.rotation.y=6.2832*k;p.fl.lerp(v1.set(-.2,.75,.1),env);p.fr.lerp(v1.set(.2,.75,.1),env)}}
 else if(m==='foil'){/* side on, soft knees, the little remote in the back hand */me.g.rotation.y=-1.5708;p.hy=1;const carve=clamp(S.turn*.35,-.4,.4);p.hip.set(0,.88+sq-Math.abs(carve)*.12,.05+carve*.18);p.lean=.14+Math.abs(carve)*.3;p.fl.set(-.30,.14,0);p.fr.set(.27,.14,0);const sw=Math.sin(t*1.7)*.05;p.hl.set(-.62,1.12+sw-carve*.3,-.14);p.hr.set(.40,.98-sw,-.22);if(S.boosting){p.hip.y-=.08;p.lean+=.1}if(pose==='method'){p.hl.lerp(v1.set(-.15,.2,.2),env);p.hip.y=lerp(p.hip.y,.6,env)}if(pose==='indy'){p.hr.lerp(v1.set(.05,.2,-.2),env);p.hip.y=lerp(p.hip.y,.6,env)}}
 else if(m==='rc'){p.hip.set(0,1.0,0);p.lean=.06;p.hl.set(-.13,1.12,-.36);p.hr.set(.13,1.12,-.36);p.fl.set(-.16,0,0);p.fr.set(.16,0,0);p.hp=.28;const dx=S.x-pilot.position.x,dz=S.z-pilot.position.z,a=Math.atan2(-dx,-dz);pilot.rotation.y+=wrap(a-pilot.rotation.y)*Math.min(1,dt*6);p.roll=clamp(-S.turn*.06,-.2,.2);if(Math.hypot(dx,dz)>30){const q=Math.min(1,dt*1.2);pilot.position.x+=dx*q*.5;pilot.position.z+=dz*q*.5;pilot.position.y=floorAt(pilot.position.x,pilot.position.z);const f=t*9;p.fl.set(-.12,Math.max(0,Math.cos(f))*.2,-Math.sin(f)*.4);p.fr.set(.12,Math.max(0,-Math.cos(f))*.2,Math.sin(f)*.4)}}
 else if(m==='foot'){const a=S.ph*1.05,v=S.speed,r=sm(1,9,v);if(S.climb){p.hip.set(0,.98,.02);p.lean=.18;const g=Math.sin(S.ph*2.0),u=S.climb.up>1?.25:0;p.hl.set(-.28,1.66+g*.26+u,-.40);p.hr.set(.28,1.66-g*.26+u,-.40);p.fl.set(-.26,.30-g*.22,-.34);p.fr.set(.26,.30+g*.22,-.34);p.kl.set(-1,0,-.6);p.kr.set(1,0,-.6);p.hp=-.4}
  else if(S.glide){/* sitting in the harness, a hand on each toggle: the inside one comes down, and the legs trail behind the swing */const dn=clamp(SW.w*.55,-1,1),tr=clamp(-SW.av*.35,-.5,.5),fw=clamp(-SW.bv*.4,-.4,.4);p.hip.set(0,.96,.10);p.lean=-.10;p.roll=clamp(-SW.a*.12,-.12,.12);p.fl.set(-.13+tr,.40+Math.abs(tr)*.1,-.62+fw);p.fr.set(.13+tr,.40+Math.abs(tr)*.1,-.62+fw);p.hl.set(-.36,2.02-Math.max(0,dn)*.62-(S.flare||0)*.7,-.06);p.hr.set(.36,2.02-Math.max(0,-dn)*.62-(S.flare||0)*.7,-.06);p.hy=clamp(SW.w*.3,-.5,.5)}
  else if(S.air){const fl=Math.sin(t*9)*.12;p.hip.set(0,1.0,0);p.lean=.1;p.hl.set(-.65,1.5+fl,0);p.hr.set(.65,1.5-fl,0);p.fl.set(-.16,.15,.12);p.fr.set(.16,.22,-.2);if(S.dive>.3){p.hl.set(-.07,2.05,-.05);p.hr.set(.07,2.05,-.05);p.fl.set(-.07,.02,.03);p.fr.set(.07,.02,.03);p.lean=0}
   if(pose==='tuck'){p.hip.y=1;p.lean=.9;p.fl.set(-.12,.72,-.40);p.fr.set(.12,.72,-.40);p.hl.set(-.2,.85,-.48);p.hr.set(.2,.85,-.48)}if(pose==='pike'){p.lean=1.7*env;p.fl.set(-.09,.1,-.1);p.fr.set(.09,.1,-.1);p.hl.set(-.1,.3,-.3);p.hr.set(.1,.3,-.3)}if(pose==='swan'){p.lean=-.15;p.hl.set(-.95,1.55,0);p.hr.set(.95,1.55,0);p.fl.set(-.06,.02,.05);p.fr.set(.06,.02,.05)}}
  else{const s=Math.sin(a*1.5),c=Math.cos(a*1.5),L1=.18+r*.34;p.hip.set(0,.97-r*.06+Math.abs(c)*.05*r,0);p.lean=.05+r*.28;if(v<.4){p.fl.set(-.13,0,0);p.fr.set(.13,0,0);p.hl.set(-.28,.78,-.04);p.hr.set(.28,.78,-.04);p.hip.y=.985+Math.sin(t*2)*.006}else{p.fl.set(-.10,Math.max(0,c)*(.14+r*.30),-s*L1);p.fr.set(.10,Math.max(0,-c)*(.14+r*.30),s*L1);p.hl.set(-.30,.88+r*.16+Math.max(0,s)*.1,s*(.2+r*.25)-.06);p.hr.set(.30,.88+r*.16+Math.max(0,-s)*.1,-s*(.2+r*.25)-.06);rate=30}}}
 me.ease(dt,rate);
 canopy.group.visible=S.glide||SW.away>0;SW.draw(dt);
 if(m==='foot'&&S.glide)S.bank=lerp(S.bank,clamp(wrap((S.stick===undefined?S.yaw:S.stick+S.ref)-S.yaw),-1,1)*.5,dt*3);else if(m==='foot')S.bank=0;
 /* shadow and wake */
 const fl=floorAt(S.x,S.z,S.y+.3),wy=waterY(S.x,S.z),gy=wy!==null?Math.max(wy===0?W.waveNow(S.x,S.z,S.t):wy,fl):fl,hh=S.y-gy;blob.visible=!S.climb&&hh<90;if(blob.visible){const q=(m==='bus'?1.9:.75)*(1+clamp(hh*.03,0,1.6));blob.scale.set(q,m==='bus'?q*1.7:q,1);blob.position.set(S.x,gy+.06,S.z);if(S.air||WATER(m))blob.quaternion.setFromAxisAngle(X3,-1.5708);else{blob.quaternion.copy(player.quaternion);blob.rotateX(-1.5708)}blob.material.uniforms.uA.value=.45*(1-clamp(hh/90,0,.6))}
 trails(dt,m,fx,fz);
 if(m==='foil'&&!S.air&&S.speed>7&&Math.random()<dt*14*S.speed/18)puff(S.x-fx*.7,.1,S.z-fz*.7,{s:.2,v:1.2+Math.abs(S.turn)*1.6,up:1.3,c:0xf6fbf8,l:.4,vx:-fx*2,vz:-fz*2});
 if(m==='bus'&&S.boosting&&S.speed>18&&Math.random()<dt*24)puff(S.x-fx*3.6,S.y+.7,S.z-fz*3.6,{s:.3,v:.8,g:0,c:0xffd76a,l:.35,grow:.5});
 drawGoals(t)}
function trails(dt,m,fx,fz){const w=WATER(m)&&!S.air;for(const q of trail)q.t+=dt;while(trail.length&&(trail[trail.length-1].t>2.6||trail.length>=TN))trail.pop();if(w&&S.speed>1.5&&(!trail.length||Math.hypot(trail[0].x-S.x,trail[0].z-S.z)>.8))trail.unshift({x:S.x-fx*.6,z:S.z-fz*.6,rx:Math.cos(S.yaw),rz:-Math.sin(S.yaw),t:0,v:S.speed});
 if(!w&&trail.length&&!trail[0].cut)trail[0].cut=1;for(let i=0;i<TN;i++){const q=trail[Math.min(i,trail.length-1)],o=i*12,c=i*16;if(!q){for(let k=0;k<4;k++)ta[c+k*4+3]=0;continue}const a=q.cut||i>=trail.length?0:(1-q.t/2.6)*Math.min(1,q.v/9),y=W.waveNow(q.x,q.z,S.t)+.06,inn=.08+q.t*.45,ou=.24+q.t*1.0;[[-ou],[-inn],[inn],[ou]].forEach(([d],k)=>{tp[o+k*3]=q.x+q.rx*d;tp[o+k*3+1]=y;tp[o+k*3+2]=q.z+q.rz*d;ta[c+k*4]=.97;ta[c+k*4+1]=.99;ta[c+k*4+2]=.97;ta[c+k*4+3]=a*.8})}
 tg.attributes.position.needsUpdate=true;tg.attributes.aC.needsUpdate=true}
/* ================= sound ================= */
let AC=null,out,mute=false;try{mute=localStorage.getItem('yosmute')==='1'}catch(e){}const snd={};
function wake(){if(AC){if(AC.state==='suspended')AC.resume();return}try{AC=new AudioContext()}catch(e){return}out=AC.createGain();out.gain.value=mute?0:.8;out.connect(AC.destination);
 const nb=AC.createBuffer(1,AC.sampleRate*2,AC.sampleRate),d=nb.getChannelData(0);let l=0;for(let i=0;i<d.length;i++){const w=Math.random()*2-1;l=l*.97+w*.03;d[i]=w*.35+l*4*.6}snd.nb=nb;
 const loop=(type,f,q)=>{const s=AC.createBufferSource();s.buffer=nb;s.loop=true;const b=AC.createBiquadFilter();b.type=type;b.frequency.value=f;b.Q.value=q;const g=AC.createGain();g.gain.value=0;s.connect(b).connect(g).connect(out);s.start(0,Math.random());return{b,g}};
 snd.wind=loop('bandpass',500,.6);snd.water=loop('lowpass',900,.3);
 const o=AC.createOscillator(),o2=AC.createOscillator(),mf=AC.createBiquadFilter(),mg=AC.createGain();o.type='sawtooth';o2.type='triangle';mf.type='lowpass';mf.frequency.value=700;mg.gain.value=0;o.connect(mf);o2.connect(mf);mf.connect(mg).connect(out);o.start();o2.start();snd.m={o,o2,mf,mg};
 /* a slow pad that changes chord with the country */
 const pg=AC.createGain(),pf=AC.createBiquadFilter();pf.type='lowpass';pf.frequency.value=650;pg.gain.value=.045;pf.connect(pg).connect(out);snd.pad=[0,1,2,3].map(i=>{const a=AC.createOscillator(),g=AC.createGain();a.type=i%2?'triangle':'sawtooth';g.gain.value=.25;a.connect(g).connect(pf);a.detune.value=(i-1.5)*5;a.start();return a})}
const CH={valley:[110,165,246.9,277.2],river:[110,164.8,220,277.2],falls:[98,146.8,220,293.7],grove:[87.3,130.8,207.7,261.6],walls:[123.5,185,246.9,311.1],tunnel:[116.5,174.6,220,293.7]};
function note(f,d,v,type='triangle',at=0,f2){if(!AC||mute)return;const t=AC.currentTime+at,o=AC.createOscillator(),g=AC.createGain();o.type=type;o.frequency.setValueAtTime(f,t);if(f2)o.frequency.exponentialRampToValueAtTime(f2,t+d);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(v,t+.012);g.gain.exponentialRampToValueAtTime(.0001,t+d);o.connect(g).connect(out);o.start(t);o.stop(t+d+.05)}
function hiss(d,v,f,f2,q=.8,at=0){if(!AC||mute)return;const t=AC.currentTime+at,s=AC.createBufferSource(),b=AC.createBiquadFilter(),g=AC.createGain();s.buffer=snd.nb;b.type='bandpass';b.Q.value=q;b.frequency.setValueAtTime(f,t);b.frequency.exponentialRampToValueAtTime(f2||f,t+d);g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.0001,t+d);s.connect(b).connect(g).connect(out);s.start(t,Math.random());s.stop(t+d)}
const sfx={swap(){note(392,.12,.10);note(587,.16,.10,'triangle',.07)},jump(){hiss(.16,.18,700,1800);note(180,.16,.10,'sine',0,330)},trick(){hiss(.22,.12,900,2600,2)},tick(n){note([523,587,659,784,880,1047][Math.min(5,n-1)],.18,.10)},land(){hiss(.12,.22,260,120);note(90,.12,.14,'sine',0,55)},thud(){hiss(.25,.3,200,80);note(75,.25,.2,'sine',0,40)},splash(k){hiss(.35+k*.5,.22+k*.3,1400,300,.5);hiss(.5+k*.6,.14+k*.2,500,140,.4)},whoosh(){hiss(.6,.28,400,2200,1.4)},chute(){hiss(.35,.3,300,1100,.9);note(220,.3,.06,'sine')},leap(){note(330,.09,.09,'square',0,440)},grab(){hiss(.08,.2,800)},top(){[392,494,587,784].forEach((f,i)=>note(f,.35,.09,'triangle',i*.09))},lip(){hiss(.12,.2,1600,2600,3)},grind(){hiss(.5,.16,3200,2600,6)},fan(){[523,659,784,1047,1319].forEach((f,i)=>note(f,.45,.11,'triangle',i*.085))},bark(){for(const a of[0,.16,.3])note(330,.1,.14,'sawtooth',a,190)},seal(){note(190,.25,.05,'sawtooth',0,150)},honk(){note(420,.16,.06,'sawtooth',0,360)},blow(k){hiss(.9,.25*k,900,500,.5)}};
let pluck=0;
function sound(dt,zone){if(!AC||!snd.wind)return;const t=AC.currentTime,to=(p,v,k=.15)=>p.setTargetAtTime(v,t,k),v=S.speed,air=S.air?1:0;/* wind only under a canopy or in a long fall, never on wheels */to(snd.wind.g.gain,S.glide?.045:S.mode==='foot'&&air&&S.vy<-10?.06:0,.4);to(snd.wind.b.frequency,380,.4);let near=0;for(const f of W.FALLS)near=Math.max(near,1-Math.hypot(f.end[0]-S.x,f.end[2]-S.z)/70);to(snd.water.g.gain,Math.max(near*.42,S.mode==='foil'?.018+Math.min(v,20)*.001:0));to(snd.water.b.frequency,near>.1?1500:420+v*14);
 /* [idle Hz, flat-out Hz, loudness, muffle]: flat out is only as busy as an engine cruising in top gear. Pedal bikes, electric or not, have no motor sound */
 const mt={bus:[27,46,.075,340],rc:[80,125,.007,420],foil:[58,78,.006,260]}[S.mode];if(mt&&(v>.5)){const f=mt[0]+(mt[1]-mt[0])*Math.pow(clamp(v/(M[S.mode]?.b||30),0,1),.7);to(snd.m.o.frequency,f,.25);to(snd.m.o2.frequency,f*1.5,.25);to(snd.m.mf.frequency,mt[3]);to(snd.m.mg.gain,mt[2]*(.6+.4*Math.min(1,v/20)),.25)}else to(snd.m.mg.gain,0);
 const c=CH[zone]||CH.valley;snd.pad.forEach((o,i)=>to(o.frequency,c[i],1.2));pluck-=dt;if(pluck<0){pluck=rand(.5,2.4);const n=c[(Math.random()*4)|0]*[2,2,4,3][(Math.random()*4)|0];note(n,1.8,.028,'sine');note(n*2,1.2,.009,'sine',.02)}}
/* ================= camera ================= */
const camT=V(),camP=V();let camInit=false,zoomF=1;const ZOOMS=[['Close',1],['Mid',1.6],['Far',2.5],['Sky',4.4]];let zoomI=1;try{const z=localStorage.getItem('yoszoom');if(z!==null&&ZOOMS[+z])zoomI=+z}catch(e){}
$('zoom').onclick=()=>{zoomI=(zoomI+1)%4;zoomF=1;try{localStorage.setItem('yoszoom',zoomI)}catch(e){}$('zoom').textContent='Zoom: '+ZOOMS[zoomI][0]};$('zoom').textContent='Zoom: '+ZOOMS[zoomI][0];
function lens(){camera.fov=innerWidth<innerHeight?62:48;camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix()}lens();
const DIST={ebike:10.5,bus:17,rc:9,foil:12.5,foot:10};let camD=14,pitchK=0,hillK=0;
/* lazy chase: eases round behind you, holds still on foot, in the air and on walls, and for a while after you move the view yourself */
let chase=true,backT=0,swing=0;try{chase=localStorage.getItem('ramblerscam')!=='free'}catch(e){}
const camLabel=()=>$('cam').textContent='Cam: '+(chase?'Follow':'Free');$('cam').onclick=()=>{chase=!chase;look0=-9;try{localStorage.setItem('ramblerscam',chase?'follow':'free')}catch(e){}camLabel()};camLabel();
function chaseCam(dt){const d=wrap(S.yaw-camYaw),go=S.speed>3&&!S.climb&&!S.vert&&(!S.air||S.glide)&&(S.mode!=='foot'||S.glide||S.speed>6)&&!look&&S.t-look0>3&&!inPipe(S.x,S.z,4);backT=go&&Math.abs(d)>2.3?backT+dt:0;const turn=go&&(Math.abs(d)<=2.3||backT>1.2);swing=turn?Math.min(1,swing+dt*1.2):0;if(turn)camYaw+=clamp(d*1.5,-1.5,1.5)*swing*dt*(S.mode==='foot'?.5:1)}
/* the way you came and the way you can go: feel along the ground a few metres at a time, bending round corners */
const routeV=V();function route(sign,n,to,snap){let x=S.x,z=S.z,y=S.y,h=S.yaw+(sign<0?Math.PI:0);const fly=S.air&&S.y-floorAt(x,z,y+1)>12;for(let i=0;i<n;i++){let ok=false;for(const o of fly?[0]:[0,.3,-.3,.6,-.6,.95,-.95]){const a=x-Math.sin(h+o)*4.4,b=z-Math.cos(h+o)*4.4,w=waterY(a,b),f=Math.max(floorAt(a,b,y+1.6),w===null?-99:w);if(!fly&&f-y>2.8)continue;x=a;z=b;if(!fly)y=lerp(y,Math.max(f,y-4),.8);h+=o*.8;ok=true;break}if(!ok)break}routeV.set(x,y+1,z);if(to.distanceTo(routeV)>45)to.copy(routeV);else to.lerp(routeV,snap)}
let routeT=0;
function follow(dt){if(S.fpv){FPV.seat(dt);return}const m=S.mode,high=S.y-floorAt(S.x,S.z,S.y+1);if(chase)chaseCam(dt);if(look)look0=S.t;
 if(S.climb)camYaw+=wrap(S.yaw-camYaw)*Math.min(1,dt*2.4);
 camD=lerp(camD,DIST[m]*(S.glide?1.6:S.climb?1.4:1)*(1+(S.air?0:Math.min(.20,S.speed/130))),Math.min(1,dt*2.5));const d=camD*ZOOMS[zoomI][1]*zoomF,cliff=m==='foot'&&(high>10||S.climb);pitchK=lerp(pitchK,S.climb?-.22:cliff?.22:0,Math.min(1,dt*2));/* tip with the hill: look up a climb, look down a descent */
 const cx=Math.sin(camYaw)*13,cz=Math.cos(camYaw)*13,hill=S.climb||high>14||S.y>30||waterY(S.x,S.z)!==null||inPipe(S.x,S.z,4)?0:Math.atan((ground(S.x-cx,S.z-cz)-ground(S.x+cx,S.z+cz))/26);hillK=lerp(hillK,clamp(hill,-.5,.5),Math.min(1,dt*1.6));const pt=clamp(camPitch+pitchK-hillK*(hillK>0?.85:.35)+(ZOOMS[zoomI][1]>2?.16:0),S.climb?.08:-.2,1.35);
 const wet=WATER(m)&&!S.air;S.cy=S.cy===undefined||Math.abs(S.cy-S.y)>12?S.y:lerp(S.cy,S.y,1-Math.exp(-dt*(wet?1.6:S.air?16:22)));camT.set(S.x,S.cy+(m==='rc'?1.2:m==='bus'?3:1.5),S.z);const cp=Math.cos(pt)*d,ah=S.climb?0:d*.30*(1-sm(.5,1.1,pt)),up=S.climb?1:d*.085;camA.set(S.x-Math.sin(camYaw)*ah,camT.y+up,S.z-Math.cos(camYaw)*ah);camP.set(S.x+Math.sin(camYaw)*cp,camT.y+Math.sin(pt)*d,S.z+Math.cos(camYaw)*cp);
 /* rise over banks and hummocks; a cliff is not worth climbing for, the window through it does that */
 let y=camP.y;if(!S.climb)for(let i=3;i<=12;i++){const t=i/12,h=ground(lerp(camT.x,camP.x,t),lerp(camT.z,camP.z,t))+1.2;if(h<camT.y+9)y=Math.max(y,camT.y+(h-camT.y)/t)}camP.y=Math.min(y,camT.y+d*1.1);{const h=ground(camP.x,camP.z);if(h<camT.y+14)camP.y=Math.max(camP.y,h+1.4);if(waterY(camP.x,camP.z)!==null)camP.y=Math.max(camP.y,2.6)}
 /* move with the rider first, then ease: an uneven frame can no longer jerk the picture */
 const rig=!(S.vert||S.climb),jx=S.x-(S.pcx??S.x),jz=S.z-(S.pcz??S.z);S.pcx=S.x;S.pcz=S.z;if(rig){const k=1-Math.exp(-dt*2.5);S.lvx=lerp(S.lvx||0,-Math.sin(S.yaw)*S.speed,k);S.lvz=lerp(S.lvz||0,-Math.cos(S.yaw)*S.speed,k);if(Math.hypot(jx,jz)<6){camera.position.x+=jx;camera.position.z+=jz;cL.x+=jx;cL.z+=jz}camP.x-=S.lvx*.15;camP.z-=S.lvz*.15;camA.x-=S.lvx*.06;camA.z-=S.lvz*.06}
 if(!camInit||camera.position.distanceTo(camP)>90){camera.position.copy(camP);cL.copy(camA);camInit=true;hillK=clamp(hill,-.8,.9)}else{camera.position.lerp(camP,1-Math.exp(-dt*6));cL.lerp(camA,1-Math.exp(-dt*14))}camera.lookAt(cL)}
let look0=-9;const cL=V(),camA=V();
/* ================= words on screen ================= */
let toastT=0,bannerT=0,hudT=0,zone='',vrDirty=true;
function toast(m,s=1.6){$('toast').textContent=m;$('toast').style.opacity=1;toastT=s;vrDirty=true}
function banner(a,b){$('banner').innerHTML='';const x=document.createElement('b');x.textContent=a;const y=document.createElement('span');y.textContent=b;$('banner').append(x,y);$('banner').style.opacity=1;bannerT=2.1;vrDirty=true}
const PLACES=[['Yosemite Falls',70,-106,34],['Bridalveil Fall',-256,106,34],['Half Dome',352,56,80],['Mirror Lake',250,-66,58],['El Capitan',-185,-122,60],['Tunnel View',-388,96,40],['Sequoia Grove',-345,-72,52],['Glacier Point',190,116,36],['Twin Waves',259,93,34],['Camp',-28,92,22],['Curry Village',154,86,22],['Yosemite Village',94,-99,52],["Cook's Meadow",60,-32,56],['El Capitan Meadow',-188,-48,28],['Sentinel Meadow',-102,46,28]];
const zoneAt=(x,z)=>{for(const[n,a,b,r]of PLACES)if(Math.hypot(x-a,z-b)<r)return n;return Math.abs(z-L.rz(x))<L.RW+5?'Merced River':'Yosemite Valley'};
function hud(dt){if((toastT-=dt)<=0)$('toast').style.opacity=0;if((bannerT-=dt)<=0)$('banner').style.opacity=0;if((hudT-=dt)>0)return;hudT=.12;MM.draw();
 const z=zoneAt(S.x,S.z);if(z!==zone){zone=z;$('place').textContent=z;$('place').classList.remove('in');void $('place').offsetWidth;$('place').classList.add('in');vrDirty=true}
 const g=goal();if(g){const q=next(g),d=Math.hypot(q.x-S.x,q.z-S.z);$('gt').textContent=g.t;$('gs').textContent=`${g.pts?gotN(g)+' of '+g.pts.length:g.h} · ${Math.round(d)}\u00a0m`;$('arw').setAttribute('transform',`rotate(${(wrap(camYaw-Math.atan2(S.x-q.x,S.z-q.z))*180/Math.PI).toFixed(0)})`)}else{$('gt').textContent='Every stamp earned';$('gs').textContent='The whole valley is yours'}
 $('pts').textContent=(save.score||0).toLocaleString();$('bJump').firstChild.textContent=S.climb?'Leap':S.air?'Trick':'Jump';$('bBoost').firstChild.textContent=S.climb?'Let go':S.glide?'Cut':canGlide()?'Chute':'Boost';
 const mt=S.glide?['Height',clamp((S.y-floorAt(S.x,S.z,S.y))/130,0,1)]:S.climb?['Climbing',clamp(S.y/L.ELCAP.h,0,1)]:null;$('meter').hidden=!mt;if(mt){$('mN').textContent=mt[0]+` · ${Math.round(Math.max(0,S.y-(S.glide?floorAt(S.x,S.z,S.y):0)))} m`;$('mB').style.width=(mt[1]*100).toFixed(0)+'%'}if(XR.on)vrDirty=true}
/* ================= the map ================= */
const MAP={open:false,sel:0,c:document.createElement('canvas'),big:null,toggle(v){this.open=v??!this.open;$('map').hidden=!this.open||XR.on;if(this.open){this.draw();sfx.swap();const m=$('map');m.scrollLeft=(S.x-L.X0)/1118*m.scrollWidth-m.clientWidth/2}vrDirty=true},
 base(){const w=1118,h=Math.round(1118*(L.Z1-L.Z0)/(L.X1-L.X0)),k=(L.X1-L.X0)/1118,c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d'),im=x.createImageData(w,h),R=W.colorAt,s=L.SUN;for(let j=0;j<h;j++)for(let i=0;i<w;i++){const X=L.X0+i*k,Z=L.Z0+j*k,y=W.land(X,Z),o=(j*w+i)*4;let r,g,b;const wy=waterY(X,Z);if(wy!==null||y<0){const d=clamp((-y)/3,0,1);const q=Math.floor(d*3)/3;r=95-52*q;g=176-62*q;b=178-34*q}else{const c=R(X,Z),dx=W.land(X-2,Z)-W.land(X+2,Z),dz=W.land(X,Z-2)-W.land(X,Z+2),l=Math.hypot(dx,4,dz),n=(dx*s[0]+4*s[1]+dz*s[2])/l,k=n<.18?.62:n<.60?.92:1.12;r=c[0]*k;g=c[1]*k;b=c[2]*k}im.data[o]=r;im.data[o+1]=g;im.data[o+2]=b;im.data[o+3]=255}x.putImageData(im,0,0);
  x.lineCap=x.lineJoin='round';const path=(p,wd,co)=>{x.strokeStyle=co;x.lineWidth=wd;x.beginPath();p.forEach((q,i)=>x[i?'lineTo':'moveTo']((q[0]-L.X0)/k,(q[1]-L.Z0)/k));x.stroke()};for(const r of L.ROADS)path(r.p,8,'#4a4256');for(const r of L.ROADS)path(r.p,4,'#ffd98a');for(const d of L.DECKS)path([d.a,d.b],5,'#4a4256'),path([d.a,d.b],2.4,'#fff3d6');
  for(let i=0;i<620;i++){const q=(i*37)%W.tiles.length,t=W.tiles[q],pr=t.props[(i*13)%Math.max(1,t.props.length)];if(!pr)continue;x.fillStyle='#235347';const a=(pr.x-L.X0)/k,b=(pr.z-L.Z0)/k;x.beginPath();x.moveTo(a,b-9);x.lineTo(a+4,b+2);x.lineTo(a-4,b+2);x.fill()}return c},
 draw(){this.big=this.big||this.base();const c=this.c,w=c.width=1118,h=c.height=this.big.height+120,x=c.getContext('2d'),H0=this.big.height,k=(L.X1-L.X0)/1118,px=X=>(X-L.X0)/k,pz=Z=>(Z-L.Z0)/k;x.fillStyle='#fbf0d9';x.fillRect(0,0,w,h);x.drawImage(this.big,0,0);const f=(s,wt=800)=>`${wt} ${s}px "National Park",Arial,sans-serif`;
  STAMPS.forEach(s=>{const a=px(s.x),b=pz(s.z);x.fillStyle=has(s.id)?'#d8432b':'rgba(255,248,230,.95)';x.strokeStyle='#4a2f2a';x.lineWidth=2.5;x.beginPath();for(let k=0;k<10;k++){const r=k%2?5:11,t=k*.628-1.57;x.lineTo(a+Math.cos(t)*r,b+Math.sin(t)*r)}x.closePath();x.fill();x.stroke()});
  this.hit=[];L.SPOTS.forEach((s,i)=>{const o=s.l||[0,0],a=clamp(px(s.x)+o[0],90,w-120),b=clamp(pz(s.z)+o[1],60,H0-10);x.font=f(25);const tw=x.measureText(s.n).width+28,sel=(XR.on||this.pad)&&i===this.sel;let by=b-32;x.fillStyle=sel?'#d8432b':'#fff6e0';x.strokeStyle='#4a2f2a';x.lineWidth=3;x.beginPath();x.roundRect(a-tw/2,by-18,tw,36,9);x.fill();x.stroke();x.beginPath();x.moveTo(a-8,by+17);x.lineTo(a,by+30);x.lineTo(a+8,by+17);x.fill();x.stroke();x.fillRect(a-8,by+13,16,5);x.fillStyle=sel?'#fff6e0':'#4a2f2a';x.textAlign='center';x.textBaseline='middle';x.fillText(s.n,a,by+1);this.hit.push([a-tw/2-8,by-25,tw+16,62,i])});
  x.save();x.translate(px(S.x),pz(S.z));x.rotate(-S.yaw);x.fillStyle='#f0a92b';x.strokeStyle='#2a1f2e';x.lineWidth=4;x.beginPath();x.moveTo(0,-20);x.lineTo(14,14);x.lineTo(0,7);x.lineTo(-14,14);x.closePath();x.stroke();x.fill();x.restore();
  x.fillStyle='#fbf0d9';x.fillRect(0,H0,w,120);x.fillStyle='#d8432b';x.fillRect(0,H0,w,6);x.fillStyle='#4a2f2a';x.textAlign='left';x.textBaseline='middle';x.font=f(46);x.fillText('YOSEMITE',30,H0+62);x.font=f(25,500);x.textAlign='right';const s=L.SPOTS[this.sel];x.fillText(XR.on||this.pad?`${s.n}. A to go, X to close`:`${Object.keys(save.st).length} of ${STAMPS.length} stamps. Tap a sign to go there.`,w-30,H0+62);
  if(this.tex)this.tex.needsUpdate=true;const v=$('mapC');v.width=w;v.height=h;v.getContext('2d').drawImage(c,0,0)}};
const MM=MiniMap({base:()=>MAP.big=MAP.big||MAP.base(),x0:L.X0,z0:L.Z0,x1:L.X1,z1:L.Z1,me:()=>S,goal:()=>{const g=goal();return g?next(g):null},marks:()=>STAMPS.map(s=>[s.x,s.z,has(s.id)]),span:()=>S.speed>34||S.y>70?210:125,tap:()=>MAP.toggle(true)});$('goal').after(MM.c);
$('mapB').onclick=()=>MAP.toggle();$('mapX').onclick=()=>MAP.toggle(false);
$('mapC').onclick=e=>{const r=e.target.getBoundingClientRect(),H=e.target.height,k=Math.min(r.width/1118,r.height/H),ox=(r.width-1118*k)/2,oy=(r.height-H*k)/2,x=(e.clientX-r.left-ox)/k,y=(e.clientY-r.top-oy)/k;let b=null,bd=1e9;for(const[a,q,w,h,i]of MAP.hit){const d=Math.hypot(Math.max(0,a-x,x-a-w),Math.max(0,q-y,y-q-h));if(d<bd){bd=d;b=i}}if(bd<26)travel(b)};
function travel(i){const s=L.SPOTS[i];Object.assign(S,{x:s.x,z:s.z,yaw:s.yaw,vy:0,speed:0,air:false,climb:null,glide:false,vert:null,trick:null,combo:[],turn:0,jam:0,jams:0,slide:null,fy:undefined,cy:undefined,bank:0,vg:0,psF:0,stick:undefined,high:0,airT:0,cool:.3});camYaw=s.yaw;const w=waterY(S.x,S.z);S.y=w!==null?w:floorAt(S.x,S.z);nrm.set(0,1,0);trail.length=0;camInit=false;MAP.toggle(false);S.mode='';setMode(pick(S.x,S.z,S.y));if(WATER(S.mode))S.speed=10;auto();palette(S.x,S.z,1,S);pin=null;hudT=0;S.gone=S.wasLow=0;if(XR.on)recentre();W.lod(S.x,S.z)}
/* ================= headset: the world as a table in front of you ================= */
const XR={on:false,U:23,face:0,prev:{},T:V(0,.8,-.9),placed:false,y:0,cx:undefined};
const rig=new THREE.Group();scene.add(rig);const stage=new THREE.Group();rig.add(stage);
const hc=document.createElement('canvas');hc.width=768;hc.height=300;const hx=hc.getContext('2d'),htex=new THREE.CanvasTexture(hc);htex.colorSpace=THREE.SRGBColorSpace;const hudM=new THREE.Mesh(new THREE.PlaneGeometry(.6,.234),new THREE.MeshBasicMaterial({map:htex,transparent:true,fog:false,depthTest:false,toneMapped:false}));hudM.renderOrder=30;stage.add(hudM);MM.card(THREE,hudM);
MAP.c.width=1118;MAP.c.height=Math.round(1118*(L.Z1-L.Z0)/(L.X1-L.X0))+120;MAP.tex=new THREE.CanvasTexture(MAP.c);MAP.tex.colorSpace=THREE.SRGBColorSpace;const mapM=new THREE.Mesh(new THREE.PlaneGeometry(1.05,1.05*MAP.c.height/1118),new THREE.MeshBasicMaterial({map:MAP.tex,transparent:true,fog:false,depthTest:false,toneMapped:false}));mapM.renderOrder=40;mapM.visible=false;stage.add(mapM);
const QC=window.QuestControls?QuestControls(THREE,stage,{width:.7,tall:true,cards:false}):null;if(QC){for(const m of[QC.panel,QC.cards.left.mesh,QC.cards.right.mesh])m.material.map.colorSpace=THREE.SRGBColorSpace;QC.set({left:{stick:'Move',trigger:'Boost',upper:'Next stamp',lower:'Menu'},right:{stick:'Turn. Up/down: zoom. Click: behind me',trigger:'Boost',upper:'Chute, cut or let go',lower:'Jump, trick or leap'}})}
const hands=[0,1].map(i=>{const c=renderer.xr.getController(i);c.addEventListener('connected',e=>c.userData.src=e.data);c.add(new THREE.Mesh(new THREE.SphereGeometry(.014,10,8),new THREE.MeshBasicMaterial({color:0xf0a92b,fog:false})));rig.add(c);return c});
const PAD3=window.RidePads?RidePads(THREE,rig,renderer):null;if(PAD3)for(const c of hands)c.children[0].visible=false;
/* what the buttons do changes with what you ride: on the panel, and pinned to the real controllers when you look at them */
let labK='';function labels(){if(!QC)return;const st={name:NAME[S.mode],climb:!!S.climb,glide:!!S.glide,air:!!S.air,fpv:!!S.fpv,fly:FPV.can(),craft:nextCraft()};const m=RideMap(S.mode,st),k=JSON.stringify(m);if(k===labK)return;labK=k;QC.set(m);if(PAD3)PAD3.set(m)}
const FPV=FirstPerson(THREE,{S,XR,camera,rig,stage,holder,player,renderer,hudM,mapM,QC,me:()=>me.g,map:()=>MAP.open,can:()=>S.glide?'glide':'',lens,reset:()=>{camInit=false},recentre,getYaw:()=>camYaw,setYaw:v=>{camYaw=v},getPitch:()=>camPitch,setPitch:v=>{camPitch=v},toast,swap:()=>sfx.swap()});
const CRAFT=CraftButton({next:()=>nextCraft(),go:()=>swapCraft()});
function drawVR(){if(!vrDirty)return;vrDirty=false;const x=hx,f=(s,w=800)=>`${w} ${s}px "National Park",Arial,sans-serif`;x.clearRect(0,0,768,300);x.fillStyle='rgba(251,240,217,.96)';x.beginPath();x.roundRect(4,4,760,292,22);x.fill();x.strokeStyle='#4a2f2a';x.lineWidth=5;x.stroke();x.fillStyle='#d8432b';x.fillRect(7,58,754,5);x.textBaseline='middle';x.textAlign='left';x.fillStyle='#4a2f2a';x.font=f(33);x.fillText(zone,28,33);x.textAlign='right';x.fillText((save.score||0).toLocaleString(),740,33);x.textAlign='left';x.font=f(38);const g=goal();x.fillText(g?g.t:'Every stamp earned',28,98,712);x.font=f(29,500);x.fillText($('gs').textContent+(XR.fps?` · ${XR.fps} fps`:''),28,142,712);
 x.fillStyle='#d8432b';x.font=f(38);const a=toastT>0?$('toast').textContent:bannerT>0?$('banner').textContent:S.climb?'A: leap   B: let go':FPV.can()?(S.fpv?'Y: outside view':'Y: first person'):nextCraft()?'Y: change to '+nextCraft().toLowerCase():canGlide()?'B: open the chute':'';x.fillText(a,28,196,712);const mt=!$('meter').hidden;if(mt){x.fillStyle='#4a2f2a';x.font=f(26,500);x.fillText($('mN').textContent,28,243,340);x.fillStyle='#e6d3ad';x.fillRect(380,230,356,26);x.fillStyle='#f0a92b';x.fillRect(380,230,356*parseFloat($('mB').style.width||0)/100,26)}htex.needsUpdate=true}
function controlsXR(dt,fr){const ses=renderer.xr.getSession();if(!ses)return;GameShell.readHands(renderer,hands,fr,PAD3?PAD3.grips:undefined);for(const h of['left','right'])if(!hands.some(c=>c.userData.side===h))XR.prev[h]=null;input.x=input.y=0;input.boost=false;for(const c of hands){const s=c.userData.src,g=s&&s.gamepad;if(!g)continue;const h=s.handedness,now=g.buttons.map(b=>b.pressed),was=XR.prev[h]||[],hit=i=>now[i]&&!was[i],ax=g.axes[2]||0,ay=g.axes[3]||0;
  if(hit(0)){if(MAP.open)travel(MAP.sel);else boostTap()};if(now[0])input.boost=true;
  if(h==='left'){if(MAP.open){if(Math.hypot(ax,ay)>.6){if(!XR.pick){XR.pick=1;const a=L.SPOTS[MAP.sel];let b=-1,bd=1e9;L.SPOTS.forEach((q,i)=>{if(i===MAP.sel)return;const dx=q.x-a.x,dz=q.z-a.z,d=Math.hypot(dx,dz),k=(dx*ax+dz*ay)/(d*Math.hypot(ax,ay));if(k>.35&&d/(k*k)<bd){bd=d/(k*k);b=i}});if(b>=0){MAP.sel=b;MAP.draw()}}}else XR.pick=0}else if(Math.hypot(ax,ay)>.15){input.x=ax;input.y=ay}if(hit(4))window.__vrm?.toggle();if(hit(5)&&!FPV.toggle()&&!swapCraft())$('goal').onclick()}
  else{if(Math.abs(ax)<.3)XR.flick=false;else if(Math.abs(ax)>.7&&!XR.flick){XR.flick=true;camYaw-=Math.sign(ax)*Math.PI/4;S.stick=undefined;recentre()}if(Math.abs(ay)>.6&&Math.abs(ax)<.5)XR.U=clamp(XR.U*(1+ay*dt),15,80);if(hit(3)){camYaw=S.yaw;recentre();S.stick=undefined}if(hit(4)){if(MAP.open)travel(MAP.sel);else doJump()}if(hit(5))boostTap()}XR.prev[h]=now}}
const LEASH=9;function recentre(){XR.cx=S.x;XR.cz=S.z;XR.y=S.y}
function xrFollow(dt){if(S.climb&&!XR.cl)camYaw=Math.round((S.yaw-camYaw)/(Math.PI/4))*Math.PI/4+camYaw;XR.cl=!!S.climb;if(XR.cx===undefined||Math.hypot(S.x-XR.cx,S.z-XR.cz)>70)recentre();const dx=S.x-XR.cx,dz=S.z-XR.cz,d=Math.hypot(dx,dz);if(d>LEASH){const k=Math.min(1,dt*6)*(d-LEASH)/d;XR.cx+=dx*k;XR.cz+=dz*k}XR.y=lerp(XR.y,S.y,Math.min(1,dt*(S.air?(S.glide?2:S.vy<-8?2.8:.7):2)))}
const eyeV=V(),meV=V();function clearOf(mesh,hw,hh,dt){mesh.updateWorldMatrix(true,false);eyeV.setFromMatrixPosition(renderer.xr.getCamera().matrixWorld);mesh.worldToLocal(eyeV);let c=1;for(const u of[.5,2.2,3.6]){mesh.worldToLocal(meV.set(S.x,S.y+u,S.z));const k=eyeV.z/(eyeV.z-meV.z);if(k>0&&k<3){const x=eyeV.x+(meV.x-eyeV.x)*k,y=eyeV.y+(meV.y-eyeV.y)*k;if(Math.abs(x)<hw+.1&&Math.abs(y)<hh+.1)c=0}}const m=mesh.material;m.transparent=true;m.opacity=lerp(m.opacity,c,Math.min(1,dt*14));mesh.visible=m.opacity>.03}
function frameRig(fr,dt){if(FPV.rig(fr,dt))return;if(!XR.placed&&fr){const p=fr.getViewerPose(renderer.xr.getReferenceSpace());if(p){const m=p.transform.matrix;let fx=-m[8],fz=-m[10];const l=Math.hypot(fx,fz)||1;fx/=l;fz/=l;XR.face=Math.atan2(-fx,-fz);XR.T.set(m[12]+fx*.74,clamp(m[13]-.86,.25,1),m[14]+fz*.74);XR.placed=true;recentre()}}
 const yaw=camYaw-XR.face,c=Math.cos(yaw),s=Math.sin(yaw),q=XR.U,T=XR.T;rig.scale.setScalar(q);rig.rotation.y=yaw;rig.position.set(XR.cx-q*(T.x*c+T.z*s),XR.y-q*T.y,XR.cz-q*(-T.x*s+T.z*c));stage.position.copy(T);stage.rotation.y=XR.face;hudM.position.set(-.76,.98,-.3);hudM.scale.setScalar(.8);hudM.rotation.set(.18,.82,0,'YXZ');mapM.visible=MAP.open;mapM.position.set(0,.80,-.32);mapM.rotation.x=-.12;
 if(QC){QC.panel.position.set(-.76,.79,-.3);QC.panel.scale.setScalar(.7);QC.panel.rotation.set(.04,.82,0,'YXZ');QC.update(renderer.xr.getCamera(),hands.filter(h=>h.userData.src).map(h=>({hand:h.userData.src.handedness,obj:h})));clearOf(QC.panel,.35,.1,dt)}clearOf(hudM,.3,.12,dt);const far=1700/q;if(Math.abs(camera.far-far)>1){camera.near=.05;camera.far=far;camera.updateProjectionMatrix()}}
const dim=Comfort(THREE,{camera,rig,XR,busy:()=>MAP.open});
$('vr').onclick=async()=>{wake();try{const ses=await navigator.xr.requestSession('immersive-vr',{optionalFeatures:['local-floor']});XR.on=true;S.started=1;XR.placed=false;XR.prev={};MAP.toggle(false);rig.add(camera);camera.position.set(0,0,0);camera.quaternion.identity();renderer.xr.setFramebufferScaleFactor(1);renderer.xr.setFoveation(.2);XR.q=-1;quality(0);await renderer.xr.setSession(ses);if(ses.updateTargetFrameRate&&ses.supportedFrameRates&&Array.from(ses.supportedFrameRates).includes(72))ses.updateTargetFrameRate(72).catch(()=>{});U.uCalm.value=1;U.uSea.value=swell.k=.7;ses.addEventListener('end',()=>{XR.on=false;U.uCalm.value=0;U.uSea.value=swell.k=1;dim.off();MAP.toggle(false);scene.add(camera);camera.near=.3;camera.far=3200;lens();W.lodCfg.near=46;W.lodCfg.mid=210;W.lodCfg.far=900;W.thin([1,.7,.5][FLAT.q]);F.crowd.k=[1,.7,.4][FLAT.q];camInit=false;rig.position.set(0,0,0);rig.rotation.set(0,0,0);rig.scale.setScalar(1)})}catch(e){toast('VR could not start')}};
/* headset detail: starts lush, and trims itself a step at a time if the frame rate sags */
const QUAL=[[30,130,640,1,1],[22,95,480,.6,.5],[14,70,340,.38,.25]];
function quality(q){if(XR.q===q)return;XR.q=q;const a=QUAL[q];W.lodCfg.near=a[0];W.lodCfg.mid=a[1];W.lodCfg.far=a[2];W.thin(a[3]);F.crowd.k=a[4];XR.low=0}
function pace(now){XR.n=(XR.n||0)+1;if(!XR.t0){XR.t0=now;return}if(now-XR.t0<1000)return;XR.fps=Math.round(XR.n*1000/(now-XR.t0));XR.n=0;XR.t0=now;XR.age=(XR.age||0)+1;XR.low=XR.fps<65&&XR.age>4?(XR.low||0)+1:0;if(XR.on){if(XR.low>=3&&XR.q<2){quality(XR.q+1);XR.age=1}}else{FLAT.bad=XR.fps<(GameShell.power.rate||60)*.66&&XR.age>4&&!document.hidden&&S.started&&!wait0()?FLAT.bad+1:0;if(FLAT.bad>=4&&FLAT.q<2){trim(FLAT.q+1)}}
 $('fps').textContent=`${XR.fps} fps${(XR.on?XR.q:FLAT.q)?(XR.on?' · trimmed '+XR.q:GameShell.power.saver?' · saver':FLAT.q>GameShell.power.q?' · trimmed '+FLAT.q:''):''}\n${S.x|0}, ${S.z|0}`}
const FLAT={q:0,bad:0,far:W.lodCfg.far},wait0=()=>!!document.querySelector('#gs-over:not([hidden]),#map:not([hidden])');
/* how much to draw on a flat screen: 0 all of it, 1 mobile, 2 battery saver. Starts where shared/shell.js says and steps up if the frame rate can't keep up */
function trim(q){FLAT.q=q;FLAT.bad=0;XR.age=1;renderer.setPixelRatio(Math.min(devicePixelRatio,[1.75,1.4,1.05][q]));W.thin([1,.7,.5][q]);F.crowd.k=[1,.7,.4][q];W.lodCfg.far=FLAT.far*[1,1,.7][q]}
trim(GameShell.power.q);GameShell.power.on(q=>{if(!XR.on)trim(q)});
/* ================= every frame ================= */
$('mute').onclick=()=>{mute=!mute;try{localStorage.setItem('yosmute',mute?'1':'0')}catch(e){}wake();if(out)out.gain.value=mute?0:.8;$('mute').textContent=mute?'Sound off':'Sound on'};$('mute').textContent=mute?'Sound off':'Sound on';
addEventListener('resize',()=>{lens();renderer.setSize(innerWidth,innerHeight)});
GameShell.vrMenu(THREE,renderer,{title:'Paused',busy:()=>MAP.open,back:()=>MAP.toggle(false),items(){const on=id=>$(id)&&!$(id).hidden,press=id=>({label:$(id).textContent.trim(),run(){$(id).click()}});return[
 {label:'Map',close:1,run(){MAP.toggle(true)}},{label:'Next stamp',close:1,run(){$('goal').click()}},
 {label:'Zoom in',run(){XR.U=Math.max(15,XR.U*.75)}},{label:'Zoom out',run(){XR.U=Math.min(80,XR.U/.75)}},{label:'Face my way',close:1,run(){camYaw=S.yaw;recentre();S.stick=undefined}},
 ...['tod','sea','fit','swap','mute'].filter(on).map(press)]}});
/* your place, kept for Continue */
const KEEP=GameShell.keep({key:'ramblersyosemite2',save,store,spot:()=>S.air||S.climb||S.glide||S.swim||S.vert||S.grind||S.sky>0||MAP.open||['heli','balloon','train','ride','rocket'].includes(S.mode)?null:{x:+S.x.toFixed(1),z:+S.z.toFixed(1),yaw:+S.yaw.toFixed(2),...YEAR.keep()},go(a){YEAR.back(a);L.SPOTS.push({n:'',x:a.x,z:a.z,yaw:a.yaw||0,k:''});travel(L.SPOTS.length-1);L.SPOTS.pop();S.speed=Math.min(S.speed,8)}});
const GM=GameShell.menu({keep:KEEP,title:'Ramblers Yosemite',vr:()=>$('vr')});
let lastT=performance.now();
function frame(now,fr){const dt=clamp((now-lastT)/1000,0,.05);lastT=now;pace(now);const wait=GM.frozen();tick(wait?0:dt,fr,wait)}
function tick(dt,fr,wait){if(XR.on)controlsXR(dt,fr);U.uT.value+=wait?.012:dt;if(!wait){const n=dt>.024?2:1;for(let i=0;i<n;i++)step(dt/n);checks(dt);animate(dt)}
 YEAR.step(wait?0:dt);F.lifeStep(wait?.008:dt,U.uT.value,S);S.t=U.uT.value;W.puffStep(dt,U.uT.value,S.x,S.z);W.sea.material.uniforms.uC.value.set(Math.round(S.x/2.7)*2.7,Math.round(S.z/2.7)*2.7);
 palette(S.x,S.z,Math.min(1,dt*1.1),S);U.uP.value.set(S.x,S.y,S.z);FPV.step(dt);CRAFT.step();if(XR.on){labels();xrFollow(dt);frameRig(fr,dt);if(PAD3)PAD3.update(renderer.xr.getCamera(),dt,MAP.open);dim(dt);drawVR()}else if(wait)title();else follow(dt);stage.visible=XR.on;for(const h of hands)h.visible=XR.on&&!!h.userData.src&&h.visible;
 if(XR.on){const c=renderer.xr.getCamera();U.uEye.value.setFromMatrixPosition(c.matrixWorld)}else{camera.updateMatrixWorld();U.uEye.value.copy(camera.position)}W.lod(S.x,S.z);{const k=1-Math.exp(-dt*5);route(1,6,U.uPb.value,k);route(-1,4,U.uPa.value,k)}if(!wait){hud(dt);const w=weights(S.x,S.z);let b='valley';for(const k in w)if(w[k]>(w[b]||0))b=k;sound(dt,b)}renderer.render(scene,camera)}
/* the title looks up the valley from the meadow toward Half Dome */
let tt=0;function title(){tt+=.0016;if(S.started)return follow(.016);const a=Math.sin(tt)*.10;camera.position.set(-64,15+a*10,30+a*30);camera.lookAt(120,innerWidth<innerHeight?30:24,-18)}
document.addEventListener('click',()=>{if(!document.querySelector('#gs-over:not([hidden])'))S.started=1},true);
travel(0);palette(S.x,S.z,1,S);tick(0,null,false);S.started=0;
renderer.setAnimationLoop(frame);$('load').remove();
/* gamepad on phones and computers */
{let padB=false,padD=false,flick=0;
const hold=on=>{if(on){if(!boostTap()){boostHeld=true;padB=true}}else if(padB){boostHeld=false;padB=false}};
Pad.game({help:'Left stick: move · Right stick: look and zoom · A: jump or trick · RT or X: boost or glide · Y: next stamp · Back: map · Start: pause',
 labels:{'#bJump':0,'#bBoost':7,'#mapB':8,'#goal':3,'#cam':11,'#zoom':'R stick','#fpvB':4,'#craftB':4},
 release(){hold(false);input.x=input.y=0},
 custom(p){if(!MAP.open||Pad.shown('gs-over')){if(!MAP.open)MAP.pad=false;return false}
  if(!MAP.pad){MAP.pad=true;MAP.draw()}
  const ax=(p.held(15)?1:0)-(p.held(14)?1:0)||p.lx,ay=(p.held(13)?1:0)-(p.held(12)?1:0)||p.ly,m=Math.hypot(ax,ay);
  if(m<.4)flick=0;else if(m>.6&&!flick){flick=1;const a=L.SPOTS[MAP.sel];let b=-1,bd=1e9;L.SPOTS.forEach((q,i)=>{if(i===MAP.sel)return;const dx=q.x-a.x,dz=q.z-a.z,d=Math.hypot(dx,dz),k=(dx*ax+dz*ay)/(d*m);if(k>.35&&d/(k*k)<bd){bd=d/(k*k);b=i}});if(b>=0){MAP.sel=b;MAP.draw()}}
  if(p.hit(0)){MAP.toggle(false);travel(MAP.sel)}else if(p.hit(1)||p.hit(8)||p.hit(9))MAP.toggle(false);return true},
 play(p){Pad.drive(input,p);if(p.used)wake();

  {if(p.rx){look0=S.t;camYaw-=p.rx*2*p.dt}if(p.ry)zoomF=Math.max(.5,Math.min(5,zoomF*(1+p.ry*1.5*p.dt)))}
  if(p.hit(0))doJump();if(p.hit(3))$('goal').click();if(p.hit(8))MAP.toggle();if(p.hit(11))$('cam').click();if(p.hit(4)&&!FPV.toggle()&&!swapCraft()){}
  const on=p.held(7)||p.held(2)||p.held(1);if(on&&p.hit(7)|p.hit(2)|p.hit(1))hold(true);else if(!on)hold(false)}});}
window.G={KEEP,YEAR,pick:(x,z,y,m)=>{const o=S.mode,X=S.x,Z=S.z,Y=S.y;S.mode=m;S.x=x;S.z=z;S.y=y;const r=pick(x,z,y);S.mode=o;S.x=X;S.z=Z;S.y=Y;return r},SW,S,L,W,F,U,tick,step,animate,checks,input,travel,doJump,boostTap,renderer,scene,camera,save,STAMPS,stamp,setMode,MAP,XR,PAL,GM,T,follow,pick,title,cam:(y,p,z)=>{if(y!==undefined)camYaw=y;if(p!==undefined)camPitch=p;if(z!==undefined)zoomF=z;camInit=false},getCam:()=>camYaw,me:()=>me};