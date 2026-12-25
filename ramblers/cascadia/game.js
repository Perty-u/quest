/* You: riding, tricks, camera, map, sound, headset */
import{swell,THREE,U,Geo,Rig,ink,surf,openAt}from'./engine.js';import{Year}from'../../shared/year.js';import{pop}from'../../shared/surf.js';
import*as L from'./layout.js';import*as W from'./world.js';import*as F from'./life.js';
import{ghost,Rider,SKINS,R0,kiteGeo,wingGeo,canopyGeo}from'./models.js';
const{clamp,lerp,sm,fbm}=L,{scene,puff,burst,waterY,floorAt,ground}=W;
const $=id=>document.getElementById(id),wrap=a=>Math.atan2(Math.sin(a),Math.cos(a)),rand=(a,b)=>a+(b-a)*Math.random();
/* ================= renderer ================= */
const renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:GameShell.power.phone?'default':'high-performance'});
renderer.setPixelRatio(GameShell.power.sharp(1.75));renderer.setSize(innerWidth,innerHeight);renderer.xr.enabled=true;document.body.prepend(renderer.domElement);
const camera=new THREE.PerspectiveCamera(50,innerWidth/innerHeight,.3,3200);
/* ================= the colours of each place ================= */
const H=(...a)=>a.map(h=>[(h>>16&255)/255,(h>>8&255)/255,(h&255)/255]);
/*          sky top, sky mid, horizon, mist near, mist far, shade ink, light, deep water, shallow water, wet, snow, stars of mist */
const PAL={
 river:{c:H(0x2c7fb4,0x86c5d3,0xfbe3ae,0xbfdcd6,0xa5cbd0,0x587ea6,0xfff0c9,0x1f6f8f,0x5fb7b0),wet:0,fog:[90,440]},
 falls:{c:H(0x54858a,0x9cc3b6,0xefe6c4,0xb9d3c3,0x98bcb0,0x5a8a96,0xfff0cc,0x1f6370,0x5aa79a),wet:.62,fog:[55,330]},
 woods:{c:H(0x54707a,0x8fa9a6,0xccd8c8,0xa9bfb5,0x8daaa5,0x5c8090,0xf3efdc,0x255f70,0x5b9b94),wet:1,fog:[45,290]},
 city:{c:H(0x4a62a6,0xe79f8f,0xffd592,0xecc0a4,0xd9a59c,0x6a66a4,0xffe6b8,0x33608c,0x7fa8b0),wet:0,fog:[80,400]},
 coast:{c:H(0x5f93ad,0xb4d2d2,0xfaecd0,0xd0dfd8,0xb3cdd0,0x6289aa,0xfff3d8,0x1f6a80,0x63b8ae),wet:.0,fog:[90,460]},
 valley:{c:H(0x3f8ebb,0x9fd0d2,0xffeab6,0xd3e2c6,0xb4d0c0,0x5c84a2,0xfff1c8,0x1f6f8f,0x5fb7b0),wet:0,fog:[95,440]},
 hood:{c:H(0x2a4f92,0x86aede,0xffcdb8,0xd9dcec,0xbccbe6,0x7e9ad4,0xffeedd,0x2a5f8f,0x7fb7c8),wet:0,snow:.38,fog:[110,470]},
 smith:{c:H(0x2189ba,0x92d2d0,0xffe2a4,0xf6d9ab,0xe9c3a0,0xad7a98,0xfff0c4,0x2f7f74,0x7cc0a0),wet:0,fog:[110,470]},
};
function weights(x,z){const w={valley:.12};const g=(k,v)=>{if(v>.002)w[k]=v};
 g('coast',(1-sm(-362,-322,x))*2);g('woods',Math.exp(-(((x+297)/24)**2))*1.6*sm(-215,-190,z));g('city',L.CITY.reduce((a,c)=>Math.max(a,1-sm(0,34,Math.max(c.x0-x,x-c.x1,c.z0-z,z-c.z1))),0)*1.8+(Math.abs(x+165)<30&&z>-225&&z<40?1.4:0));
 g('falls',sm(36,62,x)*(1-sm(262,292,x))*sm(-214,-196,z)*(1-sm(-110,-70,z))*2.4);g('river',(z<-150?1-sm(-222,-196,z)*.8:0)*1.2*sm(-380,-340,x));g('hood',(1-sm(110,168,Math.hypot(x-L.HOOD.x,z-L.HOOD.z)))*sm(-120,-85,z)*2.4);g('smith',(1-sm(80,130,Math.hypot((x-315)*.95,z-308)))*2.6);return w}
const DUSK=H(0x3f56a4,0xe8968c,0xffd08a,0xecb8a0,0xd49a9e,0x7268a4,0xffdfae,0x2c5c90,0x86a4b4),DARK=H(0x070d2a,0x172250,0x4a4684,0x2b3468,0x1d2650,0x2f3a78,0x8f9fdc,0x0d2246,0x23486c);
/* a day lasts about four minutes, and each new morning is the next season (shared/year.js) */
const YEAR=Year(THREE,U,{key:'casc',dusk:DUSK,dark:DARK,L:[76,1e4,108,34],say:['Rain, then more green', 'Dry at last', 'Big leaf maples turn', 'Snow down the gorge'],round:[[['rain',30],['clear',55],['cloud',30],['rain',22],['clear',50]],[['clear',150],['cloud',26]],[['cloud',30],['rain',34],['clear',55]],[['snow',34],['cloud',30],['rain',26],['clear',50]]],tell:(a,b)=>{toast(a,1.6);banner(a,b)},note:t=>{toast(t,1.4);sfx.swap()}});
const palNow={c:PAL.river.c.map(c=>[...c]),wet:0,snow:0,fog:[90,440]};const PU=['uSky0','uSky1','uSky2','uFogA','uFogB','uShade','uLight','uDeep','uShal'];
let rainK=0;
function palette(x,z,k,S){const w=weights(x,z);let t=0;for(const n in w)t+=w[n];const c=PAL.river.c.map(()=>[0,0,0]);let wet=0,snow=0,f0=0,f1=0;for(const n in w){const p=PAL[n],q=w[n]/t;p.c.forEach((v,i)=>{for(let j=0;j<3;j++)c[i][j]+=v[j]*q});wet+=p.wet*q;snow+=(p.snow||0)*q;f0+=p.fog[0]*q;f1+=p.fog[1]*q}
 f1*=YEAR.paint(c,k);
 palNow.c.forEach((v,i)=>{for(let j=0;j<3;j++)v[j]+=(c[i][j]-v[j])*k});palNow.wet+=(wet-palNow.wet)*k;palNow.snow+=(snow-palNow.snow)*k;palNow.fog[0]+=(f0-palNow.fog[0])*k;palNow.fog[1]+=(f1-palNow.fog[1])*k;
 PU.forEach((n,i)=>U[n].value.setRGB(...palNow.c[i],THREE.LinearSRGBColorSpace));U.uFog.value.set(palNow.fog[0]*1.9,palNow.fog[1]*2.5);
 const dry=S&&W.deckAt(S.x,S.z)===null?1:1;rainK=palNow.wet>.28?palNow.wet*dry:0;U.uWet.value=sm(.2,.9,palNow.wet);U.uBow.value=lerp(U.uBow.value,z<-176&&x>30&&x<290?1:0,k*.5);
 const r=W.rain,m=r.material.uniforms;m.uSnow.value=palNow.snow>.12?1:0;m.uK.value=palNow.snow>.12?palNow.snow*.7:rainK*.95;r.visible=m.uK.value>.05;YEAR.sky(W.rain,k)}
/* ================= you and everything you ride ================= */
const player=new THREE.Group(),pivot=new THREE.Group(),holder=new THREE.Group();scene.add(player);player.add(pivot);pivot.add(holder);
let me=null,skinI=0;const SK=['peter','nana','salt','squatch','astro'],bodies={};
function wear(k){if(me)holder.remove(me.g);me=bodies[k]=bodies[k]||new Rider(k,true);holder.add(me.g);S.skin=k}
const rides={};for(const[k,s]of[['ebike',1.12],['skate',1.2],['solar',1],['sled',1.12],['ski',1.12],['rc',1.25],['kiteboard',1.12],['foil',1.12],['jetski',1.12],['swan',1.1]]){const d=R0[k]();const r=new Rig(d.g,d.bones,{hull:.016,ghost});r.anim=d.anim;r.group.scale.setScalar(s);r.group.visible=false;holder.add(r.group);rides[k]=r}
const RIDE_OF={jetski:'jetski',ebike:'ebike',skate:'skate',solar:'solar',sled:'sled',ski:'ski',rc:'rc',kite:'kiteboard',wing:'foil',swan:'swan',foot:null};
const kite=new Rig(kiteGeo(),1,{hull:.03});kite.set(0,0,0,0);scene.add(kite.group);
const wing=new Rig(wingGeo(),1,{hull:.02});wing.set(0,0,0,0);wing.group.scale.setScalar(1.05);holder.add(wing.group);
const canopy=new Rig(canopyGeo(),1,{hull:.03});canopy.set(0,0,0,0);canopy.group.position.set(0,1.56,.05);holder.add(canopy.group);
const barG=(()=>{const g=new Geo();g.rod([-.36,0,0],[.36,0,0],.028,0x2a2834,.028,7);for(const s of[-1,1])g.ball(.05,s<0?0xe5352f:0xf2b134,s*.36,0,0,1,1,1,6);const r=new Rig(g,1);r.set(0,0,0,0);holder.add(r.group);return r.group})();
const lines=[0,1,2,3].map(()=>{const m=new THREE.Mesh(new THREE.CylinderGeometry(1,1,1,3,1,true),new THREE.MeshBasicMaterial({color:0xfbf4e6}));m.frustumCulled=false;scene.add(m);return m});
/* the person holding the remote */
const pilot=new THREE.Group();scene.add(pilot);const remote=(()=>{const g=new Geo();g.box(.26,.16,.09,0x2a2834,0,0,0);g.rod([.08,.08,0],[.14,.62,-.1],.008,0xd9d5da,.005,4);for(const s of[-1,1])g.rod([s*.07,.02,-.04],[s*.07,.03,-.10],.015,0xf2b134,.015,5);const m=new THREE.Mesh(g.build(),ink());pilot.add(m);m.position.set(0,1.12,-.40);return m})();
/* blob shadow */
const blob=new THREE.Mesh(new THREE.CircleGeometry(1,24),new THREE.ShaderMaterial({uniforms:{...U,uA:{value:.45}},transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-4,vertexShader:'varying vec2 q;void main(){q=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'uniform vec3 uShade;uniform float uA;varying vec2 q;void main(){float d=length(q);gl_FragColor=vec4(uShade*.35,uA*(1.-smoothstep(.82,.90,d)));}'}));blob.renderOrder=5;scene.add(blob);
/* ribbons left behind: wakes, sled tracks */
const TN=90,trail=[],tg=new THREE.BufferGeometry(),tp=new Float32Array(TN*4*3),ta=new Float32Array(TN*4*4);{const ix=[];for(let i=0;i<TN-1;i++)for(const o of[0,2]){const a=i*4+o;ix.push(a,a+1,a+4,a+1,a+5,a+4)}tg.setIndex(ix);tg.setAttribute('position',new THREE.BufferAttribute(tp,3).setUsage(THREE.DynamicDrawUsage));tg.setAttribute('aC',new THREE.BufferAttribute(ta,4).setUsage(THREE.DynamicDrawUsage));
 const m=new THREE.Mesh(tg,new THREE.ShaderMaterial({uniforms:U,transparent:true,depthWrite:false,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3,vertexShader:'attribute vec4 aC;varying vec4 vC;void main(){vC=aC;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}',fragmentShader:'varying vec4 vC;void main(){gl_FragColor=vec4(vC.rgb,step(.04,vC.a)*vC.a);}'}));m.frustumCulled=false;m.renderOrder=5;scene.add(m)}
/* ================= state ================= */
const S={x:372,z:-262,y:0,vy:0,yaw:1.57,speed:0,mode:'kite',air:false,high:0,airT:0,t:0,ph:0,turn:0,bank:0,trick:null,combo:[],cool:0,climb:null,glide:false,grind:null,vert:null,sF:0,sL:0,vg:0,boosting:false,juice:1,crank:0,roll:0,steer:0,skin:'peter',spinout:0,loop:0,dive:0,swim:false,sun:0,edge:0,stoke:0};
wear('peter');
const WATER=m=>m==='jetski'||m==='kite'||m==='wing'||m==='swan';
/* max speed, boost speed, pull, turn rate, pull of the hill, steepest climb, jump, gravity, how hard it sticks to the ground */
const M={
 ebike:{v:16,b:25,a:7,t:3.0,h:.40,l:1.35,j:9.6,g:23,k:8},
 skate:{v:12.5,b:18,a:9,t:3.4,h:.5,l:99,j:8.2,g:21,k:4},
 solar:{v:33,b:52,a:11,t:1.9,h:.12,l:.95,j:9,g:22,k:17},
 sled:{v:26,b:38,a:14,t:2.5,h:.40,l:2.3,j:11,g:19,k:7},
 ski:{v:8,b:11,a:6,t:2.8,h:.8,l:1.9,j:11,g:19,k:5.5},
 rc:{v:16.5,b:25,a:17,t:3.6,h:.3,l:1.4,j:8.6,g:20,k:6},
 kite:{v:19,b:27,a:7,t:2.5,h:0,l:0,j:12.6,g:10.5,k:6},
 wing:{v:19,b:28,a:7,t:2.5,h:0,l:0,j:11,g:12,k:6},
 jetski:{v:23,b:34,a:11,t:2.6,h:0,l:0,j:9.8,g:18,k:6},
 swan:{v:9,b:15,a:5,t:1.9,h:0,l:0,j:7,g:18,k:7},
 foot:{v:7.5,b:12.5,a:30,t:12,h:0,l:1.7,j:8.4,g:22,k:30},
};
const NAME={jetski:'Jet ski',ebike:'City e-bike',skate:'Skateboard',solar:'Solar car',sled:'Snowmobile',ski:'Skis',rc:'RC buggy',kite:'Kiteboard',wing:'Wing foil',swan:'Swan boat',foot:'On foot'};
const segNear=(x,z)=>{let best=99,dx=1,dz=0,st=0,br=null,bi=0;for(const r of L.ROADS){const p=r.p;if(r.bb===undefined){r.bb=[1e9,-1e9,1e9,-1e9];for(const q of p){r.bb[0]=Math.min(r.bb[0],q[0]);r.bb[1]=Math.max(r.bb[1],q[0]);r.bb[2]=Math.min(r.bb[2],q[1]);r.bb[3]=Math.max(r.bb[3],q[1])}}if(x<r.bb[0]-12||x>r.bb[1]+12||z<r.bb[2]-12||z>r.bb[3]+12)continue;for(let i=1;i<p.length;i++){const d=L.segD(x,z,p[i-1],p[i]);if(d<best){best=d;br=r;bi=i;const l=Math.hypot(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1]);dx=(p[i][0]-p[i-1][0])/l;dz=(p[i][1]-p[i-1][1])/l;st=r.st||0}}}return{d:best,dx,dz,st,r:br,i:bi}};
const deckHere=()=>{for(const d of L.DECKS){const[u,v]=L.deckU(d,S.x,S.z);if(u>0&&u<d.L&&Math.abs(v)<d.hw&&S.y>d.y(u)-(d.k==='burn'?.6:2.4)&&d.y(u)>ground(S.x,S.z)+.6)return d}return null};
/* the ground decides what you ride */
/* the ground still says snowmobile; you choose whether that means skis */
function pick(x,z,y){const r=pick0(x,z,y);return r==='sled'&&S.snow==='ski'?'ski':r}
function pick0(x,z,y){const dk=deckHere();if(dk)return dk.k==='plain'||dk.k==='truss'?'solar':S.mode==='solar'?'solar':'ebike';
 const w=waterY(x,z);if(w!==null&&y<w+(w===0&&surf.live()?W.waveNow(x,z,S.t):0)+(WATER(S.mode)?4:1.2)){if(w>0)return Math.abs(w-11)<.6?'swan':'foot';if(x<-366&&!(z<-205&&x>-385)||x<-330&&z>-200)return S.wc||'wing';if(Math.abs(x+165)<30&&z>-218)return'swan';return S.wc||'kite'}
 if(W.topAt(x,z)&&W.kindAt(x,z)!==1)return'foot';if(L.inSkate(x,z,-.2))return'skate';if(L.inDog(x,z,S.mode==='rc'?7:-1)||S.mode==='rc'&&L.RCP.D(x,z)<1)return'rc';
 const near=S.mode==='foot'?2.5:0;for(const p of L.POOLS)if(Math.hypot(x-p.x,z-p.z)<p.r+5+near)return'foot';if(Math.hypot(x-L.BOWL.x,z-L.BOWL.z)<(y>20?40:28)+near||Math.abs(x-L.BOWL.x)<11&&z>-180&&z<-140)return'foot';
 const rd=segNear(x,z),city=L.inCity(x,z,1),al=Math.abs(-Math.sin(S.yaw)*rd.dx-Math.cos(S.yaw)*rd.dz);if(!city&&!rd.st&&(S.mode==='solar'?rd.d<9:rd.d<3.6&&al>.72))return'solar';if(S.mode==='solar'&&rd.d<5&&S.speed>9)return'solar';if(city)return'ebike';
 for(const s of L.SPIRES)if(Math.hypot(x-s[0],z-s[1])<s[2]+7+near)return'foot';if(x>248&&x<330&&z>232&&z<372&&L.lineD(x,z,L.CROOK)<24+near)return'foot';if(Math.hypot(x-L.BEACON.x,z-L.BEACON.z)<L.BEACON.r+5+near)return'foot';if(x<-383)return'foot';if(Math.abs(x-47)<13+near&&Math.abs(z+184)<11)return'foot';
 if(z>-194&&z<-150&&x>56&&x<232&&y>9)return'foot';{const hd=Math.hypot(x-L.HOOD.x,z-L.HOOD.z);if(W.kindAt(x,z)===1||hd<120&&y>58||hd<18)return'sled'}if(SNOW(S.mode)&&Math.hypot(x-L.HOOD.x,z-L.HOOD.z)<150&&W.kindAt(x+3,z)===1)return'sled';if(W.slopeAt(x,z)>1.7)return'foot';return'ebike'}
/* open water: change craft whenever you like */
const CRAFTS=['kite','wing','jetski'],SNOW=m=>m==='sled'||m==='ski',nextCraft=()=>SNOW(S.mode)?S.climb||S.glide?'':S.mode==='sled'?'Skis':'Snowmobile':CRAFTS.includes(S.mode)&&!S.air?NAME[CRAFTS[(CRAFTS.indexOf(S.mode)+1)%3]]:'';
function swapSnow(){S.snow=S.mode==='sled'?'ski':'sled';const v=S.speed,a=S.air,vy=S.vy;setMode(S.snow);S.speed=v;S.air=a;S.vy=vy;if(S.snow==='ski'&&!S.skied){S.skied=1;toast('Point them downhill. Boost to tuck',2)}return true}
function swapCraft(){if(!nextCraft())return false;if(SNOW(S.mode))return swapSnow();S.wc=CRAFTS[(CRAFTS.indexOf(S.mode)+1)%3];S.fy=undefined;S.loop=0;setMode(S.wc);return true}
function setMode(m,quiet){if(S.mode===m&&!quiet)return;const old=S.mode;S.mode=m;S.trick=null;S.turn=0;if(!WATER(m)||!WATER(old))trail.length=0;for(const k in rides)rides[k].group.visible=RIDE_OF[m]===k;S.pop=.28;wing.group.visible=m==='wing';kite.group.visible=m==='kite';barG.visible=m==='kite';for(const l of lines)l.visible=m==='kite';canopy.group.visible=false;
 me.g.visible=m!=='solar';const rc=m==='rc';if(rc&&me.g.parent!==pilot){holder.remove(me.g);pilot.add(me.g);const a=S.yaw,qx=S.x+Math.sin(a)*1+Math.cos(a)*7,qz=S.z+Math.cos(a)*1-Math.sin(a)*7;pilot.position.set(qx,floorAt(qx,qz,S.y+1),qz);F.chaseReset()}else if(!rc&&me.g.parent!==holder){pilot.remove(me.g);holder.add(me.g)}pilot.visible=rc;
 if(m==='skate'&&S.skin!==SK[skinI])wear(SK[skinI]);if(m!=='skate'&&S.skin!=='peter')wear('peter');me.g.visible=m!=='solar';
 if(rc!==(me.g.parent===pilot)){me.g.parent.remove(me.g);(rc?pilot:holder).add(me.g)}
 F.pup.hide=SNOW(m)||m==='jetski'||m==='kite'||m==='wing'||m==='solar'||m==='swan';F.pup.seat=null;F.pup.stay=m==='skate'?[-79,-72.4]:null;
 if(!quiet){toast(NAME[m],1.2);sfx.swap();burst(9,S.x,S.y+.5,S.z,{s:.22,v:4.4,c:0xfff6e0,l:.4})}hudT=0;vrDirty=true}
/* ================= tricks ================= */
const X=[1,0,0],Y=[0,1,0],Z=[0,0,1],CK=[.62,.74,.26],CB=[.84,.32,-.44],DB=[.55,.8,.24],RO=[.5,.5,-.7],MI=[.9,.3,.3];
/* name, points, axis, turns, seconds, pose */
const T={
 ebike:{up:[['Front flip',170,X,-1,.62]],down:[['Backflip',150,X,1,.6]],side:[['Three-sixty',120,Y,1,.52],['Barrel roll',180,Z,1,.6]],any:[['Basket case',160,Y,0,.55,'super'],['No hander',110,Y,0,.5,'nohand'],['Tailwhip',190,Y,0,.55,'whip'],['Corked flip',240,CB,1,.66],['Late fee',210,Y,1,.6,'nohand']]},
 skate:{up:[['Kickflip',120,Y,0,.42,'flip'],['Heelflip',130,Y,0,.42,'heel']],down:[['Pop shuvit',110,Y,0,.42,'shuv'],['Tre flip',260,Y,0,.55,'tre']],side:[['Frontside 360',180,Y,1,.55],['Backside 540',300,Y,1.5,.68],['McTwist',420,CK,1.5,.78]],any:[['Method grab',150,Y,0,.55,'method'],['Indy grab',130,Y,0,.5,'indy'],['Christ air',240,Y,0,.62,'christ'],['Benihana',210,Y,0,.55,'beni'],['Kickflip Indy',320,Y,0,.62,'kindy']]},
 solar:{up:[['Sun salutation',260,X,-1,.8]],down:[['Solar flare',260,X,1,.8]],side:[['Barrel roll',240,Z,1,.72],['Flat spin',180,Y,1,.68]],any:[['Corked eclipse',380,CB,1,.85]]},
 sled:{up:[['Front flip',220,X,-1,.72]],down:[['Backflip',200,X,1,.7]],side:[['Three-sixty',170,Y,1,.62],['Whip',150,Z,.0,.6,'whip']],any:[['Superman seat grab',300,Y,0,.7,'super'],['Heel clicker',220,Y,0,.6,'heel'],['Corked flip',340,CB,1,.8],['Hart attack',360,Y,0,.72,'hart']]},
 ski:{up:[['Front flip',200,X,-1,.68]],down:[['Backflip',190,X,1,.66],['Double backflip',420,X,2,1.0]],side:[['Three-sixty',150,Y,1,.55],['Seven-twenty',330,Y,2,.88]],any:[['Daffy',160,Y,0,.7,'daffy'],['Spread eagle',150,Y,0,.65,'eagle'],['Mute grab',170,Y,0,.65,'mute'],['Corked seven',420,CB,2,.98],['Backscratcher',150,Y,0,.6,'scratch']]},
 rc:{up:[['Front flip',120,X,-1,.46]],down:[['Backflip',110,X,1,.46]],side:[['Barrel roll',130,Z,1,.44],['Flat spin',100,Y,1,.42]],any:[['Double cork',320,DB,2,.72],['Corked flip',190,CB,1,.52]]},
 jetski:{up:[['Submarine',200,X,-1,.8]],down:[['Backflip',190,X,1,.78]],side:[['Barrel roll',180,Z,1,.72],['Spin cycle',150,Y,1,.66]],any:[['Can-can',160,Y,0,.6,'method'],['No hander',130,Y,0,.55,'indy'],['Deep dish',330,DB,1,.9]]},
 kite:{up:[['Front roll',170,Z,-1,.95],['Double front roll',320,Z,-2,1.35]],down:[['Back roll',160,Z,1,.95],['Double back roll',310,Z,2,1.35]],side:[['Raley',220,X,.0,.95,'raley'],['S-bend',290,Y,1,1.05,'raley']],any:[['Board off',300,Y,0,1.1,'boardoff'],['Dark slide',240,Y,0,1,'dark'],['Tail grab',150,Y,0,.8,'indy'],['One foot',180,Y,0,.8,'onefoot'],['KGB',420,DB,2,1.3]]},
 wing:{up:[['Front flip',220,X,-1,.85]],down:[['Backflip',210,X,1,.85]],side:[['Three-sixty',160,Y,1,.72],['Back roll',190,Z,1,.8]],any:[['Method grab',150,Y,0,.7,'method'],['Tweaked air',140,Y,0,.65,'indy'],['Corked wing',330,CB,1,.95]]},
 swan:{up:[['Swan dive',260,X,-1,.8]],down:[['Ugly duckling',260,X,1,.8]],side:[['Pirouette',200,Y,1,.7]],any:[['Swan lake',340,CB,1,.9]]},
 foot:{up:[['Front flip',150,X,-1,.62],['Pike',190,X,-1,.7,'pike']],down:[['Gainer',180,X,1,.66],['Double gainer',340,X,2,.95,'tuck']],side:[['Barrel roll',160,Z,1,.6],['Full twist',200,Y,1,.6]],any:[['Swan dive',160,Y,0,.8,'swan'],['Cannonball',130,X,-1,.8,'tuck'],['Sailor dive',150,Y,0,.7,'sailor'],['Corked gainer',300,CB,1,.8]]},
};
let last='';
function doTrick(){if(S.trick){if(S.trick.t>S.trick.dur*.45)S.queue=1;return}S.queue=0;const l=T[S.mode],ax=input.x+kx(),ay=input.y+ky(),m=Math.hypot(ax,ay);
 /* the stick picks the family: back, sideways, or let the board decide */
 let set=l.any;const r=Math.random();if(m>.35){if(ay>.6)set=l.down;else if(Math.abs(ax)>.62)set=l.side;else if(r<.5)set=l.up}else if(r<.3)set=l.side;else if(r<.45)set=l.down;
 let k,n=0;do{k=set[(Math.random()*set.length)|0]}while(k[0]===last&&++n<4);last=k[0];const sg=set===l.side&&ax>.3?-1:1;S.trick={n:k[0],pts:k[1],ax:new THREE.Vector3(...k[2]).normalize(),turns:k[3]*sg,dur:k[4],pose:k[5],t:0};S.pumped=0;sfx.trick()}
function endTrick(k){S.combo.push([k.n,k.pts]);ev('trick',k);const n=S.combo.length;if(n>1)toast(n+' in a row',.9);sfx.tick(n)}
function payout(base){if(!S.combo.length)return;const n=S.combo.length,p=Math.round(S.combo.reduce((a,c)=>a+c[1],0)*(1+(n-1)*.5)/10)*10;score(p);const nm=n===1?S.combo[0][0]:n===2?S.combo.map(c=>c[0]).join(' + '):`${n}-trick combo`;banner(nm,'+'+p);ev('combo',{n,p,names:S.combo.map(c=>c[0])});S.combo=[];S.stoke=Math.min(1,S.stoke+.2*n);if(S.mode==='skate'&&p>350)F.cheer()}
function launch(vy){S.air=true;S.vy=vy;S.airT=0;S.high=0;S.y+=.05;S.grind=null;S.pumped=0;S.loop=0;S.tk=0}
function land(hard){const k=S.trick;S.trick=null;S.queue=0;S.vert=null;if(k){if(k.t/k.dur>.72)endTrick(k);else{S.speed*=.6;toast('Sketchy',.9);sfx.thud();burst(8,S.x,S.y+.4,S.z,{s:.4,c:dustC()})}}
 if(!S.combo.length&&S.airT>1.7)S.combo.push([S.airT>2.8?'Huge air':'Big air',Math.round(S.airT*60)]);if(S.airT>.5)ev('air',{t:S.airT,h:S.high,mode:S.mode});payout()}
const dustC=()=>WATER(S.mode)||S.swim?0xf6fbf8:SNOW(S.mode)?0xffffff:[0xcfc79a,0xffffff,0xe9d3a2,0xc7b8a8,0xd8d0c4,0x7a5238,0xc7b080][W.kindAt(S.x,S.z)]||0xd8c9a8;
/* ================= input ================= */
const input={x:0,y:0,boost:false},keys={};let joy=null,look=null,camYaw=S.yaw,camPitch=.40,boostHeld=false;
const kx=()=>(keys.KeyD||keys.ArrowRight?1:0)-(keys.KeyA||keys.ArrowLeft?1:0),ky=()=>(keys.KeyS||keys.ArrowDown?1:0)-(keys.KeyW||keys.ArrowUp?1:0);
function doJump(){wake();if(MAP.open||S.lp){return}
 if(S.climb){const c=S.climb;if(!c.leap||c.leap>.12){c.leap=0;c.up=(c.up||0)+6.4;sfx.leap();burst(4,S.x,S.y+.8,S.z,{s:.25,v:2,c:0xe9c9a4})}return}
 if(S.grind){S.combo.push(['Grind',Math.round(60+S.grind.d*22)]);S.grind=null;launch(8.4);return}
 if(S.air){if(S.glide){if(!S.trick){S.trick={n:['Wingover','Helicopter','Asymmetric spiral'][S.gl=((S.gl||0)+1)%3],pts:140,ax:new THREE.Vector3(...(S.gl===1?Y:Z)),turns:S.gl===2?-1:1,dur:1.1,t:0};sfx.trick()}return}doTrick();return}
 if(S.swim){launch(6);sfx.jump();return}
 const m=M[S.mode];let v=m.j+(S.mode==='kite'?S.speed*.22:S.mode==='wing'?S.speed*.16:0)+(S.boosting?1.6:0);if(S.mode==='skate'&&S.sF>1.1&&S.speed>4){/* pop off the wall */S.vertGo=1}launch(Math.max(v,S.vg*.6+v*.85));sfx.jump();if(WATER(S.mode))burst(7,S.x,S.y-.3,S.z,{s:.32,v:4,c:0xf6fbf8,l:.45})}
/* ---- the parachute: a weight on long lines. The wing leans into the turn, you swing out wide and take a moment to settle ---- */
const SW={R:7.16,a:0,b:0,av:0,bv:0,w:0,grow:0,away:0,ly:0,
 open(){this.a=0;this.av=rand(-.5,.5);this.b=.55;this.bv=1.2;this.w=0;this.grow=0;this.away=0;S.gw=0},
 step(dt){const n=Math.max(1,Math.ceil(dt/.012)),q=dt/n,hi=S.y-Math.max(floorAt(S.x,S.z,S.y+1),waterY(S.x,S.z)??-99);S.flare=lerp(S.flare||0,hi<7&&!S.boosting?1:0,Math.min(1,dt*3));this.w=S.gw||0;
  const lv=sm(1,9,hi),ta=clamp(Math.atan(S.speed*this.w/9.8)*.78,-1.0,1.0)*lv,tb=(S.boosting?-.34:0)+(S.flare||0)*.26;for(let i=0;i<n;i++){this.av+=((ta-this.a)*6.2-this.av*1.25)*q;this.a+=this.av*q;this.bv+=((tb-this.b)*5.4-this.bv*1.3)*q;this.b+=this.bv*q}this.a=clamp(this.a,-1.35,1.35);this.b=clamp(this.b,-.8,.8);this.ta=ta},
 rest(dt){const k=Math.exp(-dt*9);this.a*=k;this.b*=k;this.av=this.bv=0;S.flare=0;S.gw=0},
 draw(dt){const g=canopy.group;if(S.glide){this.grow=Math.min(1,this.grow+dt*2.1);this.away=.75;const e=1-Math.pow(1-this.grow,3),p=1+.10*Math.sin(this.grow*Math.PI);g.scale.set((.16+.84*e)*p,.55+.45*e,.35+.65*e);/* the wing always gets there a little before you do */g.rotation.set(clamp(-this.bv*.05,-.1,.1)+Math.sin(S.t*2.1)*.012,0,clamp((this.ta-this.a)*.30,-.24,.24))}else if(this.away>0){this.away-=dt;const k=Math.max(0,this.away/.75);g.scale.set(.5+.5*k,Math.max(.02,k*k),.6+.4*k);g.rotation.set((1-k)*.9,0,0)}}};
const canGlide=()=>S.air&&S.mode==='foot'&&!S.glide&&S.y-floorAt(S.x,S.z,S.y)>7&&S.airT>.25;
function boostTap(){wake();if(S.climb){const c=S.climb;S.climb=null;S.x-=c.ux*1.6;S.z-=c.uz*1.6;S.yaw=Math.atan2(c.ux,c.uz);launch(3.5);S.speed=6;S.cool=1;return true}
 if(S.glide){S.glide=false;S.trick=null;S.cut=1;S.vy=-3;toast('Cut loose',.8);return true}
 if(canGlide()){S.glide=true;S.trick=null;S.vy=Math.max(S.vy,-7);SW.open();sfx.chute();toast('Gliding',.9);return true}
 if(S.air&&S.mode==='kite'&&!S.pumped){S.pumped=1;S.loop=.001;S.vy=Math.max(S.vy,2)+8.5;S.speed=Math.min(S.speed+7,34);S.combo.push(['Megaloop',400]);ev('trick',{n:'Megaloop'});toast('Megaloop!',1);sfx.whoosh();return true}
 if(S.air&&S.mode==='wing'&&!S.pumped){S.pumped=1;S.vy+=4.5;S.speed+=3;sfx.whoosh();return true}return false}
addEventListener('keydown',e=>{keys[e.code]=true;if(e.repeat)return;{if(e.code==='KeyV')FPV.toggle();if(e.code==='KeyC')swapCraft()}if(e.code==='Space'){e.preventDefault();doJump()}if(e.code==='ShiftLeft'||e.code==='KeyE'){if(!boostTap())boostHeld=true}if(e.code==='KeyM')MAP.toggle();if(e.code==='KeyC')swapSkin()});
addEventListener('keyup',e=>{keys[e.code]=false;if(e.code==='ShiftLeft'||e.code==='KeyE')boostHeld=false});
const el=renderer.domElement;
el.addEventListener('pointerdown',e=>{wake();try{el.setPointerCapture(e.pointerId)}catch(_){}if(!joy&&e.clientX<innerWidth*.56){joy={id:e.pointerId,x:e.clientX,y:e.clientY};$('stick').style.cssText=`display:block;left:${joy.x}px;top:${joy.y}px`}else if(!look)look={id:e.pointerId,x:e.clientX,y:e.clientY,t:S.t}});
el.addEventListener('pointermove',e=>{if(joy&&e.pointerId===joy.id){let dx=(e.clientX-joy.x)/48,dy=(e.clientY-joy.y)/48;const l=Math.hypot(dx,dy);if(l>1){dx/=l;dy/=l}input.x=dx;input.y=dy;$('stick').firstChild.style.transform=`translate(${dx*34}px,${dy*34}px)`}else if(look&&e.pointerId===look.id){camYaw-=(e.clientX-look.x)*.007;camPitch=clamp(camPitch+(e.clientY-look.y)*.004,.10,1.25);look.x=e.clientX;look.y=e.clientY;look.t=S.t;S.stick=undefined}});
const lift=e=>{if(joy&&e.pointerId===joy.id){joy=null;input.x=input.y=0;$('stick').style.display='none';$('stick').firstChild.style.transform=''}if(look&&e.pointerId===look.id)look=null};
el.addEventListener('pointerup',lift);el.addEventListener('pointercancel',lift);el.addEventListener('wheel',e=>{zoomF=clamp(zoomF*(1+e.deltaY*.001),.5,5)},{passive:true});
$('bJump').addEventListener('pointerdown',e=>{e.preventDefault();doJump()});
$('bBoost').addEventListener('pointerdown',e=>{e.preventDefault();if(!boostTap())boostHeld=true});for(const n of['pointerup','pointerleave','pointercancel'])$('bBoost').addEventListener(n,()=>boostHeld=false);
function swapSkin(){if(S.mode!=='skate')return;skinI=(skinI+1)%SK.length;wear(SK[skinI]);me.g.visible=true;toast(SKINS[SK[skinI]].n,1.3);sfx.swap();burst(10,S.x,S.y+1,S.z,{s:.5,c:0xfff6e0});vrDirty=true}
$('swap').onclick=swapSkin;
/* ================= movement ================= */
function step(dt){S.t+=dt;S.cool-=dt;const cfg=M[S.mode];let ix=input.x+kx(),iy=input.y+ky(),mag=Math.min(1,Math.hypot(ix,iy)),boost=boostHeld||input.boost;if(MAP.open)mag=ix=iy=0;
 if(keys.KeyQ||keys.KeyR){look0=S.t;camYaw+=(keys.KeyQ?1.8:-1.8)*dt}
 if(S.fpv&&S.glide&&!MAP.open){/* in the harness the stick is a pair of toggles: only left and right count */iy=-.45;mag=1}
 if(mag>.12){const a=Math.atan2(-ix,-iy);if(XR.on||S.stick===undefined||Math.abs(wrap(a-S.stick))>.3){S.stick=a;S.ref=camYaw}}else S.stick=undefined;
 const head=mag>.12?Math.atan2(-ix,-iy)+S.ref:S.yaw;let dh=wrap(head-S.yaw);
 if(S.climb){/* push toward the wall to go up, whichever side you are looking from */
  if(mag>.12){const h=Math.atan2(-ix,-iy)+camYaw,hx=-Math.sin(h),hz=-Math.cos(h),c=S.climb;iy=-(hx*c.ux+hz*c.uz)*mag;ix=(hx*-c.uz+hz*c.ux)*mag}climbStep(dt,ix,iy);return}
 if(S.grind){grindStep(dt);return}
 if(S.lp){loopStep(dt);return}
 if(S.mode==='rc'&&!S.air&&S.cool<=0&&loopIn())return;
 /* sunshine fills the car, rain and boosting drain it; every other ride just boosts */
 if(S.mode==='solar'){const sun=rainK>.25?-.02:.13;S.juice=clamp(S.juice+(boost&&mag>.1&&!S.air?-.20:sun)*dt,0,1);if(S.juice<=.01)S.dry=1;if(S.juice>.2)S.dry=0;S.boosting=boost&&!S.dry}else S.boosting=boost;
 S.stoke=Math.max(0,S.stoke-dt*.05);
 const top=S.boosting?cfg.b:cfg.v;let fx=-Math.sin(S.yaw),fz=-Math.cos(S.yaw);
 /* the car follows the road if you roughly agree with it */
 if(S.mode==='solar'&&!S.air&&mag>.12&&!deckHere()){const q=segNear(S.x,S.z);if(q.r&&!q.st&&q.d<9){const P=q.r.p,k=-Math.sin(head)*q.dx-Math.cos(head)*q.dz>=0?1:-1;let left=5+S.speed*.34,i=k>0?q.i:q.i-1,px=S.x,pz=S.z;while(P[i]&&left>0){const l=Math.hypot(P[i][0]-px,P[i][1]-pz);left-=l;px=P[i][0];pz=P[i][1];i+=k}const want=Math.atan2(-(px-S.x),-(pz-S.z)),off=wrap(want-S.yaw);if(P[i]&&Math.abs(wrap(want-head))<1.5){S.yaw+=clamp(off*4,-3,3)*dt;dh=off*.3;S.speed-=Math.max(0,S.speed-15)*clamp(Math.abs(off)-.12,0,1)*8*dt}}}
 if(S.spinout>0){S.spinout-=dt;S.yaw+=dt*9*S.spinout}
 if(S.air){airStep(dt,mag,dh,top,cfg);return}
 /* ---- on the ground or the water ---- */
 if(WATER(S.mode)){const mx=cfg.t;let tr=mag>.12?clamp(dh*2.6,-mx,mx):0;S.turn=lerp(S.turn,tr,Math.min(1,dt*3.6));S.yaw+=S.turn*dt;const want=(S.mode==='swan'?mag:mag>.12?Math.max(.72,mag):S.speed>3?.45:0)*top;S.speed=lerp(S.speed,want,Math.min(1,dt*(S.speed<want?cfg.a/9:.55)));
  let nx=S.x+fx*S.speed*dt,nz=S.z+fz*S.speed*dt;const w=waterY(nx,nz);if(w===null&&W.land(nx,nz)>(waterY(S.x,S.z)??0)+2.2){S.speed*=-.25;nx=S.x;nz=S.z;S.yaw+=dh>0?.05:-.05}[nx,nz]=W.bump(nx,nz,.8,S.y);S.x=nx;S.z=nz;edge();const wy=waterY(S.x,S.z);if(wy===null){S.y=Math.max(S.y,floorAt(S.x,S.z,S.y+2));auto();return}
  const h=wy===0?W.waveNow(S.x,S.z,S.t):wy,foil=S.mode==='wing';
  if(foil){/* the foil holds one height above the highest swell: the sea moves underneath and never touches the board */
   if(S.fy===undefined){S.fy=S.y-surf.at(S.x,S.z)*openAt(S.x,S.z)*swell.k;S.fv=0}const tg=lerp(.35,1.55,sm(.5,3.5,S.speed)),n=Math.max(1,Math.ceil(dt/.009)),q=dt/n;for(let i=0;i<n;i++){S.fv+=((tg-S.fy)*9-S.fv*6)*q;S.fy+=S.fv*q}S.y=S.fy+surf.at(S.x,S.z)*openAt(S.x,S.z)*swell.k}
  else{const up=S.mode==='swan'?-.32:.02;S.y=lerp(S.y,h+up,1-Math.exp(-dt*(S.mode==='swan'?4:11)))}
  const a=1.6,sl=(W.waveNow(S.x+fx*a,S.z+fz*a,S.t)-W.waveNow(S.x-fx*a,S.z-fz*a,S.t))/(2*a);S.sF=foil?0:lerp(S.sF,wy===0?sl*.8:0,Math.min(1,dt*6));
  /* surf a swell and its lip throws you */
  if(wy===0&&(S.mode==='kite'||S.mode==='jetski'||foil&&surf.k>.3)){S.speed+=clamp(-sl,-.3,.6)*(foil?4:9)*dt;if(S.cool<=0&&(S.boosting&&S.speed>15&&h>1.15||surf.k>.3&&S.speed>8&&h>2)&&S.psl>.10&&sl<=.10){launch(5.5+S.speed*.28+h*1.1);S.cool=.6;sfx.jump();toast(surf.k>.3?'Off the set!':'Wave launch',.9);burst(5,S.x-fx*1.4,S.y-.5,S.z-fz*1.4,{s:.26,v:3.4,c:0xf6fbf8,l:.45})}S.psl=sl}
  S.bank=lerp(S.bank,clamp(S.turn*(S.mode==='swan'?-.08:.24)*Math.min(1,S.speed/8),-.75,.75),Math.min(1,dt*6));S.edge=lerp(S.edge,S.mode==='kite'?.34:0,dt*4);
  S.vg=0;auto();return}
 if(S.swim){S.yaw+=clamp(dh,-3.2*dt,3.2*dt);S.speed=lerp(S.speed,mag*(S.boosting?7:4.6),dt*4);let nx=S.x+fx*S.speed*dt,nz=S.z+fz*S.speed*dt;[nx,nz]=W.bump(nx,nz,.5,S.y);const w=waterY(nx,nz),wy0=waterY(S.x,S.z)??S.y;if(w===null){const g=floorAt(nx,nz,S.y+3);if(g>wy0+1.6){if(!tryClimb(nx,nz,fx,fz,mag)){S.speed*=.6;S.jam=(S.jam||0)+dt;if(S.jam>.3&&S.cool<=0){S.jam=0;const[gx,gz]=grad(nx+fx,nz+fz),s=Math.hypot(gx,gz)||1;S.swim=false;if((gx*fx+gz*fz)/s>.1&&s>.6){S.x+=gx/s*.8;S.z+=gz/s*.8;S.y=Math.max(wy0,Math.min(ground(S.x,S.z),wy0+3));startClimb(gx/s,gz/s,s)}else{S.yaw+=.9;S.stick=undefined}}}return}S.x=nx;S.z=nz;S.y=g;S.swim=false;return}S.x=nx;S.z=nz;S.y=lerp(S.y,(w===0?W.waveNow(nx,nz,S.t):w)-.95,Math.min(1,dt*(surf.k>.2?12:6)));S.ph+=dt*(2+S.speed*1.1);auto();return}
 /* slopes under you, along the way you point and across */
 const e=S.mode==='skate'?.28:S.mode==='rc'?.5:.9,h0=floorAt(S.x,S.z,S.y+.5),hf=floorAt(S.x+fx*e,S.z+fz*e,S.y+1.5),hb=floorAt(S.x-fx*e,S.z-fz*e,S.y+1.5),rx=Math.cos(S.yaw),rz=-Math.sin(S.yaw),hr=floorAt(S.x+rx*e,S.z+rz*e,S.y+1.5),hl=floorAt(S.x-rx*e,S.z-rz*e,S.y+1.5);
 const roll=S.mode==='skate',foot=S.mode==='foot';let sF=(hf-hb)/(2*e),sL=(hr-hl)/(2*e);if(roll){sF=Math.abs(hf-h0)>Math.abs(h0-hb)*3?(h0-hb)/e:sF}S.sF=sF;S.sL=sL;
 const cs=1/Math.sqrt(1+sF*sF);
 if(roll){/* a skateboard: gravity does the work */
  const steep=Math.hypot(sF,sL),out=W.skD(S.x,S.z)<0,flat=out?1:1-sm(.25,.9,steep);if(out)S.speed+=cfg.h*cfg.g*sF*cs*dt*.8;S.yaw+=clamp(dh,-cfg.t*dt,cfg.t*dt)*(mag>.12?1:0)*(1-.55*sm(.8,2.2,steep));S.speed-=cfg.h*cfg.g*sF*cs*dt;S.yaw+=clamp(cfg.h*cfg.g*sL*cs/Math.max(4,Math.abs(S.speed)),-3,3)*dt;
  const push=mag>.12?top:0;if(S.speed<push&&flat>.3)S.speed+=cfg.a*flat*dt*(S.boosting?1.5:1);if(S.speed>push+.5)S.speed-=(S.speed-push)*(mag>.12?.10:.7)*flat*dt;if(S.boosting&&S.speed>0&&steep>.3)S.speed+=6*dt;S.speed=Math.min(S.speed,21);
  if(S.speed<-.4||S.speed<.6&&sF>.6){S.speed=Math.abs(S.speed)+.7;S.yaw=wrap(S.yaw+Math.PI);S.stick=undefined;S.fakie=!S.fakie}}
 else if(S.mode==='ski'){/* gravity does the work. Turning scrubs speed, Boost is a tuck, pulling back is a snowplough */
  const tuck=S.boosting,r_=clamp(dh*3,-cfg.t,cfg.t)*(tuck?.55:1)*Math.min(1,.4+S.speed/8);S.turn=lerp(S.turn,mag>.12?r_:0,Math.min(1,dt*6));S.yaw+=S.turn*dt;S.speed-=11.5*sF*cs*dt;S.speed-=S.speed*((tuck?.10:.20)+Math.abs(S.turn)*.13)*dt;const want=mag>.12?(tuck?cfg.b:cfg.v):0;if(S.speed<want&&sF<.5)S.speed+=cfg.a*dt;if(mag>.12&&Math.abs(dh)>2)S.speed-=S.speed*1.8*dt;if(mag<=.12&&Math.abs(sF)<.12)S.speed-=S.speed*.5*dt;if(sF>.45&&S.speed<1&&mag>.12)S.speed=1.6;S.speed=clamp(S.speed,0,54);S.bank=lerp(S.bank,clamp(S.turn*.26*Math.min(1,S.speed/10),-.75,.75),Math.min(1,dt*8));
  if(S.speed>7&&Math.random()<dt*(10+Math.abs(S.turn)*30))puff(S.x+fx*.3,S.y+.1,S.z+fz*.3,{s:.26+Math.abs(S.turn)*.09,v:1.6,up:1.6,c:0xffffff,l:.6,vx:rx*S.turn*2.6,vz:rz*S.turn*2.6})}
 else if(foot){S.yaw+=clamp(dh,-cfg.t*dt,cfg.t*dt);S.speed=lerp(S.speed,mag*top*(sF>.6?.7:1),Math.min(1,dt*8))}
 else{const lim=cfg.t*(S.mode==='solar'?lerp(1.2,.62,sm(8,48,S.speed)):1);if(mag>.12){const r=clamp(dh*3.4,-lim,lim)*Math.min(1,.35+S.speed/7);S.turn=lerp(S.turn,r,Math.min(1,dt*7));S.yaw+=S.turn*dt}else S.turn=lerp(S.turn,0,dt*8);
  const want=mag*top*(Math.abs(dh)>2.1&&S.speed>6?.35:1);if(S.speed<want)S.speed+=Math.min(want-S.speed,cfg.a*(S.boosting?1.6:1)*dt);else S.speed-=(S.speed-want)*dt*(mag>.12?.55:1.3);S.speed-=cfg.h*cfg.g*sF*cs*dt;if(S.speed<0)S.speed=mag>.1?1.2:0;S.bank=lerp(S.bank,clamp(S.turn*(S.mode==='solar'?-.05:S.mode==='rc'?-.06:.20)*Math.min(1,S.speed/9),-.6,.6),Math.min(1,dt*8))}
 fx=-Math.sin(S.yaw);fz=-Math.cos(S.yaw);const run=S.speed*cs*dt;let nx=S.x+fx*run,nz=S.z+fz*run,hit;if(S.slide){nx+=S.slide[0]*6*dt;nz+=S.slide[1]*6*dt;if((S.slide[2]-=dt)<0)S.slide=null}[nx,nz,hit]=W.bump(nx,nz,S.mode==='solar'?1.2:S.mode==='rc'?.55:.55,S.y+.3);if(hit&&S.speed>7){const b=-(fx*hit[0]+fz*hit[1]);if(b>.5){S.speed*=.35;sfx.thud();F.ev.go('bonk')}}
 if(S.mode==='rc')[nx,nz]=pen(nx,nz,dt);
 let h=floorAt(nx,nz,S.y+(foot?.9:.6));const w=waterY(nx,nz);
 const rcp=S.mode==='rc'&&L.RCP.D(nx,nz)<1;if(rcp&&mag>.3&&S.speed<9)S.speed+=14*dt;
 if(!roll&&!rcp&&run>1e-4){const up=(h-S.y)/run,lim=cfg.l*(S.boosting?1.35:1);if(up>lim&&w===null){if(foot&&S.cool<=0&&tryClimb(nx,nz,fx,fz,mag))return;const hx=(floorAt(nx,S.z,S.y+.6)-S.y)/(Math.abs(nx-S.x)+1e-4),hz=(floorAt(S.x,nz,S.y+.6)-S.y)/(Math.abs(nz-S.z)+1e-4);if(hx<=lim)nz=S.z;else if(hz<=lim)nx=S.x;else{nx=S.x;nz=S.z;S.speed*=.4}h=floorAt(nx,nz,S.y+.6)}}
 const px=S.x,pz=S.z;S.x=nx;S.z=nz;edge();
 if(w!==null&&h<w){const wy=w===0?W.waveNow(nx,nz,S.t):w;if(foot||S.y>wy+1.2){if(S.y>wy+1.4){launch(Math.min(S.vg,8));return}}S.y=wy;const m=pick(nx,nz,wy);if(m==='foot'){S.swim=true;S.y=w-.6;if(S.mode!=='foot')setMode('foot');sfx.splash(.4);burst(10,S.x,w,S.z,{s:.5,v:3.4,c:0xf6fbf8})}else{setMode(m);S.fy=undefined;S.speed=Math.max(S.speed,m==='swan'?6:12);burst(6,S.x-fx*1.6,wy+.1,S.z-fz*1.6,{s:.28,v:3.2,c:0xf6fbf8,l:.4})}return}
 const vg=(h-S.y)/Math.max(dt,.004);
 if(S.mode==='rc'&&S.speed>4){/* the quarter pipes round the rim: straight up, turn, and back in */const q=L.RCP.at(S.x,S.z),ca=q?fx*q.nx+fz*q.nz:0;if(q&&ca>.22&&q.v>q.R*.82&&q.v<q.R+1.4&&q.e>.9){const tx=-q.nz,tz=q.nx,vy=clamp(S.speed*ca*1.02,9,22);S.vert={ux:q.nx,uz:q.nz,tx,tz,vt:clamp(S.speed*(fx*tx+fz*tz)*.8,-9,9),y0:S.y,yaw:S.yaw,T:2*vy/cfg.g,free:1};S.x-=q.nx*.5;S.z-=q.nz*.5;launch(vy);S.vert.t=0;sfx.lip();return}}
 /* does the ground fall away faster than you do */
 if(roll&&S.vg<1.6&&S.y-h<2.6&&S.speed<16){/* drop in: stay on the wall */}
 else if(S.vg-vg>cfg.k&&S.speed>(foot?2:4)||S.y-h>1.1||!roll&&S.speed>2&&(S.y-h)/Math.max(run,.02)>(foot?1.6:2.4)){let vy=clamp(Math.min(S.vg,S.speed*.8),foot?-2:-6,30);const sp=S.psF||0;
  if(roll&&sp>1.0||(S.mode==='sled'||S.mode==='ebike')&&sp>1.35){/* straight up out of a quarter pipe, and back in */
   const q=1.0,gx=floorAt(px+q,pz,S.y+1)-floorAt(px-q,pz,S.y+1),gz=floorAt(px,pz+q,S.y+1)-floorAt(px,pz-q,S.y+1),l=Math.hypot(gx,gz)||1,ux=gx/l,uz=gz/l,ca=clamp(fx*ux+fz*uz,.3,1),tx=-uz,tz=ux,vt=S.speed*(fx*tx+fz*tz);vy=roll?S.speed*ca+3.2:S.speed*ca*.95;S.vert={ux,uz,tx,tz,vt,y0:S.y,yaw:S.yaw,T:2*vy/cfg.g};S.x=px-ux*.35;S.z=pz-uz*.35;launch(vy);S.vert.t=0;sfx.lip();return}
  if(S.mode!=='foot'&&vy>3)sfx.jump();if(L.KICKS.some(k=>Math.hypot(k[0]-px,k[1]-pz)<4))vy=Math.max(vy*1.12,7.5);S.speed=roll?S.speed*cs:S.speed;launch(vy);return}
 if(unjam(dt,mag,head,px,pz,run,hit))return;
 S.vg=vg>0?vg:lerp(S.vg,vg,.5);S.psF=sF;S.y=h;if(foot)S.ph+=S.speed*dt*1.05;S.roll+=S.speed*dt;S.crank+=S.speed*dt*.55;
 if(roll)railCheck(px,pz);
 if(S.speed>(S.mode==='sled'?5:9)&&S.mode!=='foot'&&S.mode!=='ski'&&!roll){const k=W.kindAt(S.x,S.z);if(S.mode==='sled'||k===2||k===5||(S.mode!=='solar'&&k===0&&Math.random()<.3))if(Math.random()<dt*(S.mode==='sled'?34:16))puff(S.x-fx*1,S.y+.15,S.z-fz*1,{s:S.mode==='sled'?.34:.24,v:2.2,c:dustC(),l:.5,vx:-fx*S.speed*.2,vz:-fz*S.speed*.2})}
 auto()}
/* pushing but not moving? hop the ledge, climb the bank, slide round the wall, or as a last resort go back a few metres */
const crumbs=[];
function unjam(dt,mag,head,px,pz,run,hit){const mv=Math.hypot(S.x-px,S.z-pz);if(mag>.3&&mv<Math.max(.012,run*.25)&&S.cool<=0&&S.x>-545&&S.x<L.X1-14&&Math.abs(S.z)<374)S.jam=(S.jam||0)+dt;else{S.jam=Math.max(0,(S.jam||0)-dt*2);if(mv>.03&&!S.jam){const c=crumbs[0];if(!c||Math.hypot(c[0]-S.x,c[1]-S.z)>4){crumbs.unshift([S.x,S.z]);if(crumbs.length>8)crumbs.pop();}}}
 if(S.jam<.28)return false;S.jam=0;const hx=-Math.sin(head),hz=-Math.cos(head);if(S.t-(S.jamT||-99)>5||Math.hypot(S.x-(S.jx||0),S.z-(S.jz||0))>5){S.jams=0;S.jx=S.x;S.jz=S.z}S.jamT=S.t;S.jams++;
 if(S.jams>5){const c=crumbs[Math.min(2,crumbs.length-1)];if(c){S.x=c[0];S.z=c[1];S.y=floorAt(S.x,S.z,S.y+6);S.speed=4;S.jams=0;S.vg=0;crumbs.length=0;toast('Back on track',1);return true}}
 let rise=0;for(const q of[1,2,3.5,5,7])rise=Math.max(rise,ground(S.x+hx*q,S.z+hz*q)-S.y);
 if(rise>3&&S.jams%2){const[gx,gz]=grad(S.x+hx*1.6,S.z+hz*1.6),s=Math.hypot(gx,gz);if(s>.7&&(gx*hx+gz*hz)/s>.15&&!L.inSkate(S.x+hx*3,S.z+hz*3)){startClimb(gx/s,gz/s,s);return true}}
 if(hit&&rise<1.2){const tx=-hit[1],tz=hit[0],k=tx*hx+tz*hz>=0?1:-1;S.yaw=Math.atan2(-tx*k,-tz*k);S.speed=Math.max(S.speed,6);S.slide=[tx*k,tz*k,.45];return true}
 S.yaw=head;S.speed=Math.max(S.speed,7);launch(9.5+Math.min(4,rise*1.4));S.hop=.8;S.cool=.25;sfx.jump();return true}
const edge=()=>W.area.hold(S,wrap);
function auto(){if(S.air||S.climb||S.grind)return;const m=pick(S.x,S.z,S.y);if(m!==S.mode){S.swim=false;setMode(m)}if(S.mode==='foot'){const w=waterY(S.x,S.z);S.swim=w!==null&&S.y<w+.3&&w>0}}
function airStep(dt,mag,dh,top,cfg){S.airT+=dt;const foot=S.mode==='foot';
 if(S.vert){const v=S.vert;v.t+=dt;S.vy-=cfg.g*dt;S.x+=v.tx*v.vt*dt;S.z+=v.tz*v.vt*dt;S.y+=S.vy*dt;const h=floorAt(S.x,S.z,S.y+1);S.high=Math.max(S.high,S.y-v.y0);
  if(S.vy<0)railCheck(S.x,S.z);if(S.grind)return;
  if(S.y<=Math.max(h,v.y0-.6)&&S.vy<0){const sp=Math.hypot(S.vy,v.vt);S.air=false;S.y=Math.min(S.y,floorAt(S.x,S.z,S.y+1));S.y=floorAt(S.x-v.ux*.25,S.z-v.uz*.25,S.y+1);S.x-=v.ux*.25;S.z-=v.uz*.25;S.yaw=Math.atan2(-(-v.ux*-S.vy+v.tx*v.vt),-(-v.uz*-S.vy+v.tz*v.vt));S.speed=sp*.99;S.vg=-8;S.psF=-1;S.stick=undefined;land();sfx.land()}return}
 const rate=foot?2.2:S.mode==='kite'?1.6:1.1;if(S.glide){/* pull a toggle and the turn builds; let go and it winds down */S.gw=lerp(S.gw||0,mag>.12?clamp(dh*1.7,-1.25,1.25):0,1-Math.exp(-dt*2.3));S.yaw+=S.gw*dt}else if(mag>.12)S.yaw+=clamp(dh,-rate*dt,rate*dt);const fx=-Math.sin(S.yaw),fz=-Math.cos(S.yaw);
 if(S.glide)S.speed=lerp(S.speed,S.boosting?22:14.5,dt*1.6);else if(foot)S.speed=lerp(S.speed,Math.max(S.speed*.7,mag*8),dt*1.2);
 let nx=S.x+fx*S.speed*dt,nz=S.z+fz*S.speed*dt;[nx,nz]=W.bump(nx,nz,.6,S.y);if(S.mode==='rc')[nx,nz]=pen(nx,nz,dt);let h=floorAt(nx,nz,S.y+.6);
 S.hop=Math.max(0,(S.hop||0)-dt);if(h>S.y+(S.hop>0?3.6:1.3)){if(foot&&S.cool<=0&&S.airT>.2&&tryClimb(nx,nz,fx,fz,1)){S.glide=false;return}nx=S.x;nz=S.z;h=floorAt(nx,nz,S.y+.6);S.speed*=.55}
 S.x=nx;S.z=nz;edge();
 if(S.glide)S.vy=lerp(S.vy,S.boosting?-7.5:-2.2-3.0*Math.abs(SW.a)+(S.flare||0)*.8,dt*2.6);else{S.vy-=cfg.g*(S.mode==='kite'&&S.vy<0?.72:1)*dt;if(foot)S.vy=Math.max(S.vy,-26)}
 if(S.loop>0){S.loop+=dt/1.15;if(S.loop>=1)S.loop=0}
 S.y+=S.vy*dt;const w=waterY(S.x,S.z),wy=w===null?-99:w===0?S.mode==='wing'?1.15:W.waveNow(S.x,S.z,S.t):w,fl=Math.max(h,wy);S.high=Math.max(S.high,S.y-fl);S.fell=Math.max(S.fell||0,S.y);
 if(S.mode==='skate'&&S.vy<2)railCheck(S.x,S.z);if(S.grind)return;
 if(foot&&!S.glide&&S.vy<-9&&S.y-fl<14&&S.high>18&&w===null&&S.y-fl>4){let safe=false;for(let q=1;q<=3;q++)if(waterY(S.x+fx*S.speed*q*.25,S.z+fz*S.speed*q*.25)!==null)safe=true;if(!safe){S.glide=true;S.trick=null;S.vy=-6;SW.open();sfx.chute();toast('Auto glider',1)}}
 if(S.glide)S.gT=(S.gT||0)+dt;else S.gT=0;
 if(S.y<=fl&&S.vy<=.5){const vy=S.vy;S.y=fl;S.fy=fl;S.fv=clamp(vy*.16,-2,0);S.air=false;S.vy=0;S.vg=0;S.psF=0;
  if(S.glide){S.glide=false;S.trick=null;S.combo.push(['Smooth glide',120+Math.round((S.gT||0)*12)]);ev('glide',S.gT);S.gT=0;S.cool=.6}
  if(wy>=h){const big=S.mode==='wing'?.05:clamp(S.high/22,.15,1.6);if(S.mode!=='wing')burst(14+big*26|0,S.x,wy+.2,S.z,{s:.45+big*.8,v:4+big*7,up:1.6,c:0xf6fbf8,l:.7+big*.4});sfx.splash(big);
   if(foot&&S.high>7){const k=S.trick,clean=!k||k.t/k.dur>.8;if(k&&clean)endTrick(k);S.trick=null;const ht=Math.round(S.high);S.combo.push([(clean?'Clean entry, ':'Splat, ')+ht+' m',clean?ht*14:ht*3]);ev('dive',{h:S.high,x:S.x,z:S.z,clean});payout()}else land();
   const m=pick(S.x,S.z,wy);if(m==='foot'){S.swim=true;S.y=w-1.8}if(m!==S.mode)setMode(m)}
  else{sfx.land();if(!S.air)burst(6,S.x,S.y+.15,S.z,{s:.35,v:3,c:dustC(),l:.5});land();if(vy<-19)S.speed*=.8;auto()}S.fell=0}
}
/* ---- rails and coping ---- */
function railCheck(px,pz){if(S.cool>0)return;for(const[a,b]of W.RAILS){const dx=b[0]-a[0],dz=b[2]-a[2],l=Math.hypot(dx,dz),t=((S.x-a[0])*dx+(S.z-a[2])*dz)/(l*l);if(t<.02||t>.98)continue;const d=Math.hypot(S.x-a[0]-dx*t,S.z-a[2]-dz*t);if(d>.85||Math.abs(S.y-a[1])>.75||!S.air)continue;const k=(-Math.sin(S.yaw)*dx-Math.cos(S.yaw)*dz)/l,s=k>=0?1:-1;if(S.trick){if(S.trick.t/S.trick.dur>.6)endTrick(S.trick);S.trick=null}S.grind={a,b,l,t,s,d:0,v:Math.max(8,S.speed)};S.air=false;S.vert=null;S.vy=0;S.yaw=Math.atan2(-dx/l*s,-dz/l*s);sfx.grind();toast('Grind',.7);return}}
function grindStep(dt){const g=S.grind;g.t+=g.s*g.v*dt/g.l;g.d+=g.v*dt;S.x=lerp(g.a[0],g.b[0],g.t);S.z=lerp(g.a[2],g.b[2],g.t);S.y=g.a[1]+.02;S.speed=g.v;if(Math.random()<dt*40)puff(S.x,S.y+.05,S.z,{s:.1,v:3,c:0xffd76a,l:.25,g:6});if(g.t<=0||g.t>=1){S.combo.push(['Grind',Math.round(60+g.d*22)]);ev('grind',g);S.grind=null;S.cool=.4;launch(3.4)}}
/* ---- the loop in the dog park: carry speed in from either end ---- */
/* the park fence turns the car along it; the gates and the beach are open */
const penD=(x,z)=>Math.min(z<-216?z*-1-216.6:L.dogD(x,Math.max(z,-205)),(q=>q&&q.e>.3&&q.v<q.R+q.q.top-1?-5:99)(L.RCP.at(x,z)));
function pen(nx,nz,dt){if(penD(nx,nz)<-.6||penD(S.x,S.z)>.2||L.GATES.some(g=>Math.hypot(g[0]-nx,g[1]-nz)<5))return[nx,nz];S.jam=0;const fx=-Math.sin(S.yaw),fz=-Math.cos(S.yaw),e=.4,gx=penD(nx+e,nz)-penD(nx-e,nz),gz=penD(nx,nz+e)-penD(nx,nz-e),l=Math.hypot(gx,gz)||1,tx=-gz/l,tz=gx/l,k=tx*fx+tz*fz>=0?1:-1;S.yaw+=clamp(wrap(Math.atan2(-tx*k,-tz*k)-S.yaw),-9*dt,9*dt);S.speed-=S.speed*Math.abs(fx*gx/l+fz*gz/l)*2*dt;const run=Math.hypot(nx-S.x,nz-S.z);let x=S.x+tx*k*run,z=S.z+tz*k*run;if(penD(x,z)>-.45){const o=penD(x,z)+.6;x-=gx/l*Math.min(o,run+.05);z-=gz/l*Math.min(o,run+.05)}return[x,z]}
function loopIn(){const Q=L.LOOP,fz=-Math.cos(S.yaw),k=Math.sign(fz)||1;if(Math.abs(fz)<.8||(S.z-Q.z)*k<-.6||(S.z-Q.z)*k>.9||Math.abs(S.x-Q.x+k*Q.s)>2.1)return false;if(S.speed<9.5){toast('Faster for the loop',1.2);S.cool=1.2;return false}
 S.lp={a:0,k,ox:S.x-Q.x+k*Q.s,y:floorAt(Q.x,Q.z,S.y+1)+.1,v:Math.max(S.speed,13)};S.vert=null;S.vg=0;sfx.lip();return true}
function loopStep(dt){const p=S.lp,Q=L.LOOP,h=Q.R*(1-Math.cos(p.a)),v=Math.sqrt(Math.max(p.v*p.v-14*h,64));p.a+=v/Q.R*dt;const a=Math.min(p.a,6.2832),t=a/6.2832;S.speed=v;S.x=Q.x-p.k*Q.s*(1-2*t)+p.ox*(1-t);S.z=Q.z+p.k*Q.R*Math.sin(a);S.y=p.y+Q.R*(1-Math.cos(a));S.yaw=p.k>0?Math.PI:0;S.roll+=v*dt;S.turn=0;S.bank=0;
 if(p.a>=6.2832){S.lp=null;S.speed=p.v;S.y=floorAt(S.x,S.z,S.y+1);S.cool=.7;S.vg=0;S.psF=0;S.combo.push(['Loop the loop',350]);payout();sfx.trick();stamp('rcloop')}}
/* ---- climbing: any steep wall will do ---- */
function grad(x,z){const q=1.5;return[(ground(x+q,z)-ground(x-q,z))/(2*q),(ground(x,z+q)-ground(x,z-q))/(2*q)]}
function tryClimb(nx,nz,fx,fz,mag){if(mag<.3||L.inSkate(nx,nz,3))return false;const[gx,gz]=grad(nx,nz),s=Math.hypot(gx,gz);if(s<1.5)return false;const ux=gx/s,uz=gz/s;if(fx*ux+fz*uz<.25)return false;let rise=0;for(const q of[2,3.5,5,7])rise=Math.max(rise,ground(nx+ux*q,nz+uz*q)-S.y);if(rise<3.2)return false;
 startClimb(ux,uz,s);return true}
function startClimb(ux,uz,s){S.climb={ux,uz,up:0,y0:S.y,sm:s,t0:S.t};S.jam=0;S.swim=false;S.air=false;S.glide=false;canopy.group.visible=false;S.trick=null;S.combo=[];S.speed=0;S.vy=0;S.high=0;if(S.mode!=='foot')setMode('foot',true);sfx.grab();if(!S.told){S.told=1;toast('Hammer the button to leap up',2.6)}return true}
function climbStep(dt,ix,iy){const c=S.climb;c.leap=(c.leap??1)+dt;c.up=Math.min(c.up||0,14);const v=c.up*3.4;c.up=Math.max(0,c.up-v*dt);const[gx,gz]=grad(S.x,S.z),s=Math.hypot(gx,gz)||1,k=Math.min(1,dt*7);c.ux=lerp(c.ux,gx/s,k);c.uz=lerp(c.uz,gz/s,k);const l=Math.hypot(c.ux,c.uz)||1;c.ux/=l;c.uz/=l;c.sm=lerp(c.sm,s,Math.min(1,dt*5));
 const want=v-iy*(iy>0?6:4.6),dy=want*dt,dl=ix*4.6*dt;/* move until the wall has given you that much height */
 let nx=S.x+c.uz*-dl*-1*1,nz=S.z;const rx=-c.uz,rz=c.ux;nx=S.x+rx*dl;nz=S.z+rz*dl;let run=0;const st=Math.sign(dy)*.03;for(let i=0;i<60&&Math.abs(ground(nx,nz)-(S.y))<Math.abs(dy)&&run<.9;i++){nx+=c.ux*st;nz+=c.uz*st;run+=.03}
 S.x=nx;S.z=nz;const y=ground(nx,nz);S.y=lerp(S.y,y,Math.min(1,dt*22));S.yaw=Math.atan2(-c.ux,-c.uz);S.ph+=dt*(Math.abs(want)+Math.abs(ix)*4)*1.1;S.high=S.y-c.y0;
 const w=waterY(S.x,S.z);if(w!==null&&S.y<w+.2&&dy<0){S.climb=null;S.swim=true;S.cool=.8;return}
 /* wedged under a lip? pop over it */
 if(want>1&&S.y-(c.ly??-99)<.02*want*dt*60*.2){c.st=(c.st||0)+dt;if(c.st>.45){S.x+=c.ux*1.2;S.z+=c.uz*1.2;S.y=Math.max(S.y,ground(S.x,S.z))+.2;c.st=0}}else c.st=0;c.ly=S.y;
 let more=0;for(const q of[1.2,2.4,3.6])more=Math.max(more,ground(S.x+c.ux*q,S.z+c.uz*q)-S.y);if(more<1.5&&c.sm<3.2&&dy>=0||more<.9&&dy>0){S.x+=c.ux*1.5;S.z+=c.uz*1.5;S.y=ground(S.x,S.z);S.climb=null;S.cool=.9;S.speed=2;S.stick=undefined;S.vg=0;ev('top',{h:S.y-c.y0,x:S.x,z:S.z});if(S.y-c.y0>14){const p=Math.round(S.y-c.y0)*6;score(p);banner('On top','+'+p)}sfx.top()}
 else if(dy<0&&c.sm<1.1){S.climb=null;S.cool=.6}}
/* ================= stamps: one good thing to do in each place ================= */
let save={};try{save=JSON.parse(localStorage.getItem('ramblerscascadia')||'{}')}catch(e){}save.st=save.st||{};const store=()=>{try{localStorage.setItem('ramblerscascadia',JSON.stringify(save))}catch(e){}};
const score=p=>{save.score=(save.score||0)+p;store();hudT=0};
const STAMPS=[
 {id:'loop',t:'Land a megaloop',h:'Kite: jump, then tap Boost',x:372,z:-262},{id:'sturg',t:'High five a sturgeon',h:'Ride right over a big one',x:350,z:-268},{id:'boat',t:'Fly over the sternwheeler',h:'Jump high beside her',x:300,z:-255,live:F.ship},
 {id:'bridge',t:'Stand on the falls bridge',h:'Climb the wall, or glide in',x:132,z:-176},{id:'bowl',t:'Dive into the Punch Bowl',h:'Climb the rim and leap',x:250,z:-133},{id:'lap',t:'Lap the RC track in 18 s',h:'Start under the arch, head west',x:-52,z:-152},{id:'rcloop',t:'Loop the loop',h:'RC buggy: hit it fast',x:-57,z:-180},{id:'goal',t:'Score with the big ball',h:'Shove it into either goal',x:-26,z:-186},{id:'dogs',t:'Lead the dog pack for 25 s',h:'RC buggy: keep them running',x:-20,z:-170},
 {id:'city',t:'Ride three city bridges',h:'Orange e-bike over the river',x:-165,z:-96},{id:'kick',t:'Land a 1,000 point combo at Burnside',h:'Chain tricks before you land',x:-96,z:-104},{id:'grind',t:'Grind at Burnside',h:'Come down on a rail or the spine',x:-95,z:-110},
 {id:'whale',t:'Ride beside a gray whale',h:'Stay close for a few seconds',x:-452,z:40,live:F.whales[0]},{id:'puffin',t:'Climb the big sea stack',h:'Land on it, then climb',x:-409,z:34},{id:'fast',t:'Top 110 mph in the solar car',h:'Boost in the sunshine',x:-93,z:150},
 {id:'hood',t:'Snowmobile to the summit',h:'Boost straight up from the lodge',x:300,z:30},{id:'air',t:'2.5 seconds of sled air',h:'Hit a bench jump at full speed',x:260,z:-10},{id:'monkey',t:'Climb Monkey Rock',h:'The lone pillar downstream',x:298,z:340},
 {id:'prow',t:'Dive 35 m off Diver’s Prow',h:'It stands in the river',x:294,z:291},{id:'glide',t:'Glide for 15 seconds',h:'Jump off a summit, tap Glide',x:330,z:300},{id:'squatch',t:'Find Sasquatch',h:'He likes the rainy woods',x:-298,z:60},
];
const has=id=>save.st[id];function stamp(id){if(save.st[id])return;save.st[id]=1;store();const s=STAMPS.find(q=>q.id===id);score(1000);const n=Object.keys(save.st).length;$('stampT').textContent=s.t;$('stampN').textContent=`Stamp ${n} of ${STAMPS.length}`;$('stamp').className='on';clearTimeout(stamp.t);stamp.t=setTimeout(()=>$('stamp').className='',3600);if(XR.on)banner('Stamp earned',s.t);sfx.fan();pin=null;hudT=0}
const crossed=new Set();let whaleT=0;
function ev(k,d){if(k==='combo'){if(d.names.includes('Megaloop'))stamp('loop');if(S.mode==='skate'&&d.p>=1000)stamp('kick')}if(k==='grind')stamp('grind');if(k==='dive'){if(Math.hypot(d.x-L.BOWL.x,d.z-L.BOWL.z)<18&&d.h>12)stamp('bowl');if(d.h>=35&&Math.hypot(d.x-282,d.z-292)<30)stamp('prow')}if(k==='air'&&SNOW(d.mode)&&d.t>=2.5)stamp('air');if(k==='glide'&&d>=15)stamp('glide');
 if(k==='top'){if(Math.hypot(d.x-298,d.z-340)<12)stamp('monkey');if(Math.hypot(d.x+409,d.z-34)<20)stamp('puffin')}}
/* dog park games: a timed lap past eight markers, hoops, hydrants */
const LAP={on:false,next:0,t0:0},CP=[0,1,2,3,4,5,6,7].map(i=>L.TRACK[Math.floor(i*(L.TRACK.length-1)/8)]);let hydT=0,hydI=0;
function park(dt){if(hydT>0){hydT-=dt;const[x,z]=L.HYDRANTS[hydI],y=ground(x,z);for(let i=0;i<2;i++)puff(x,y+1,z,{s:.34,v:1.5,vy:12+Math.random()*5,g:14,c:0xdff1f5,l:1.2,grow:1.6})}
 if(S.mode!=='rc'){LAP.on=false;return}
 const at=i=>Math.hypot(CP[i][0]-S.x,CP[i][1]-S.z)<7.5;
 if(at(0)&&(!LAP.on||LAP.next===1)){LAP.on=true;LAP.next=1;LAP.t0=S.t}
 else if(LAP.on&&at(LAP.next)){if(LAP.next===0){const t=S.t-LAP.t0,best=save.lap;LAP.next=1;LAP.t0=S.t;if(!best||t<best){save.lap=+t.toFixed(2);store()}score(300);banner(!best||t<best?'Best lap':'Lap',t.toFixed(1)+' s');sfx.fan();if(t<=18)stamp('lap')}else{LAP.next=(LAP.next+1)%8;sfx.tick(LAP.next)}}
 if(LAP.on&&S.t-LAP.t0>90)LAP.on=false;
 if(S.air)for(const q of L.HOOPS)if((q[4]||0)<S.t&&Math.hypot(q[0]-S.x,q[1]-S.z)<1.9&&Math.abs(q[3]-S.y-.4)<2.1){q[4]=S.t+2;S.combo.push(['Through the hoop',200]);toast('Through the hoop',1);sfx.tick(4)}
 L.HYDRANTS.forEach(([x,z],i)=>{if(hydT<=0&&!S.air&&Math.hypot(x-S.x,z-S.z)<1.7){hydT=2.4;hydI=i;S.combo.push(['Hydrant geyser',150]);launch(14);sfx.splash(.6)}})}
F.ev.on('goal',()=>{stamp('goal');score(400);banner('Goal!','+400');sfx.fan()});F.ev.on('kick',()=>sfx.thud());
function checks(dt){park(dt);if(S.air&&S.mode==='kite'&&Math.hypot(S.x-F.ship.x,S.z-F.ship.z)<9&&S.y>9)S.over=1;if(!S.air&&S.over){S.over=0;stamp('boat')}
 if(!S.air&&W.FOOT.y&&Math.abs(S.y-W.FOOT.y)<.6&&Math.hypot(S.x-W.FOOT.x,S.z-W.FOOT.z)<9)stamp('bridge');if(F.chase>=25)stamp('dogs');const d=deckHere();if(d&&S.mode==='ebike'&&d.k!=='truss'){const[u]=L.deckU(d,S.x,S.z);if(Math.abs(u/d.L-.5)<.1&&!crossed.has(d.n)){crossed.add(d.n);if(crossed.size<3)toast(`${d.n}: ${crossed.size} of 3`,1.8);else stamp('city')}}
 let nw=0;for(const w of F.whales)if(Math.hypot(w.x-S.x,w.z-S.z)<19)nw=1;whaleT=nw&&S.mode==='wing'?whaleT+dt:0;if(whaleT>3)stamp('whale');if(S.mode==='solar'&&S.speed*2.237>=110)stamp('fast');if(Math.hypot(S.x-L.HOOD.x,S.z-L.HOOD.z)<14&&S.mode==='sled'&&S.y>105)stamp('hood')}
F.ev.on('sturgeon',()=>{stamp('sturg');score(150);banner('Sturgeon high five','+150');sfx.tick(3)});F.ev.on('squatch',()=>{stamp('squatch');toast('He waved first',2)});F.ev.on('bark2',()=>sfx.bark());F.ev.on('overboard',()=>{});F.ev.on('splash',d=>{if(d<110)sfx.splash(clamp(1.2-d/110,.1,1))});F.ev.on('blow',d=>sfx.blow(clamp(1-d/90,.1,1)));F.ev.on('honk',()=>sfx.honk());F.ev.on('bark',()=>sfx.seal());
let pin=null;function goal(){const open=STAMPS.filter(s=>!has(s.id));if(!open.length)return null;if(pin&&!has(pin.id))return pin;let b=null,bd=1e9;for(const s of open){const q=s.live||s,d=Math.hypot(q.x-S.x,q.z-S.z);if(d<bd){bd=d;b=s}}return b}
$('goal').onclick=()=>{const o=STAMPS.filter(s=>!has(s.id)).sort((a,b)=>Math.hypot(a.x-S.x,a.z-S.z)-Math.hypot(b.x-S.x,b.z-S.z));if(o.length){const g=goal();pin=o[(o.indexOf(g)+1)%o.length];hudT=0}};
/* ================= drawing you ================= */
const V=(...a)=>new THREE.Vector3(...a),v1=V(),v2=V(),v3=V(),up3=V(0,1,0),N0=V(0,1,0),F0=V(0,0,-1),Rr=V(),mB=new THREE.Matrix4(),qB=new THREE.Quaternion(),qT=new THREE.Quaternion(),nrm=V(0,1,0);
let grounded=1;
function animate(dt){const m=S.mode,cfg=M[m],fx=-Math.sin(S.yaw),fz=-Math.cos(S.yaw),p=me.p,t=S.t;
 /* which way is up for the thing you ride */
 let e=m==='skate'?.4:1.1;if(S.vert){const v=S.vert,k=clamp(v.t/v.T,0,1);nrm.set(-v.ux*.96,.28,-v.uz*.96);const a=k*Math.PI;F0.set(v.ux*.28*Math.cos(a)+v.tx*Math.sin(a)*(v.vt>=0?1:-1),.96*Math.cos(a),v.uz*.28*Math.cos(a)+v.tz*Math.sin(a)*(v.vt>=0?1:-1))}
 else if(S.lp){const a=S.lp.a,s=Math.sin(a),c=Math.cos(a);nrm.set(-fx*s,c,-fz*s);F0.set(fx*c,s,fz*c)}
 else{let tx=0,tz=0;if(!S.air&&!S.climb&&!WATER(m)&&!S.swim&&m!=='foot'&&!S.grind){tx=(floorAt(S.x+e,S.z,S.y+1)-floorAt(S.x-e,S.z,S.y+1))/(2*e);tz=(floorAt(S.x,S.z+e,S.y+1)-floorAt(S.x,S.z-e,S.y+1))/(2*e);if(m!=='skate'){if(Math.abs(tx)>1.9)tx=0;if(Math.abs(tz)>1.9)tz=0}const l=Math.hypot(tx,tz),mx=m==='skate'?3.4:1.3;if(l>mx){tx*=mx/l;tz*=mx/l}}else if(WATER(m)&&!S.air){tx=fx*S.sF*.8;tz=fz*S.sF*.8}else if(S.air&&m!=='foot'&&!WATER(m)){const q=clamp(S.vy*.028,-.45,.45);tx=fx*q;tz=fz*q}
  v1.set(-tx,1,-tz).normalize();nrm.lerp(v1,1-Math.exp(-dt*(S.air?5:m==='skate'?22:12))).normalize();F0.set(fx,0,fz)}
 F0.addScaledVector(nrm,-F0.dot(nrm)).normalize();Rr.crossVectors(F0,nrm).normalize();mB.makeBasis(Rr,nrm,v1.copy(F0).negate());qB.setFromRotationMatrix(mB);
 player.position.set(S.x,S.y,S.z);if(S.vert)player.quaternion.slerp(qB,Math.min(1,dt*18));else player.quaternion.copy(qB);
 if(S.climb){player.position.x-=S.climb.ux*.42;player.position.z-=S.climb.uz*.42;player.position.y-=.6}
 /* spin round the middle of the body */
 const mid=m==='solar'?.7:m==='rc'?.35:m==='sled'?.85:m==='swan'?.9:.95;pivot.position.set(0,mid,0);holder.position.set(0,-mid,0);if(S.glide){/* the whole rig turns about the wing, so he swings under it */pivot.position.y=SW.R;holder.position.y=-SW.R}S.pop=Math.max(0,(S.pop||0)-dt);const pk=1-S.pop/.28*.35;holder.scale.setScalar(pk);
 let bank=S.bank+(m==='kite'?kiteLean(fx,fz):0),pose=null,k=0;qT.identity();
 if(S.trick){const q=S.trick;q.t+=dt;k=clamp(q.t/q.dur,0,1);const ez=k<.5?2*k*k:1-2*(1-k)*(1-k);qT.setFromAxisAngle(q.ax,q.turns*6.2832*lerp(k,ez,.45));pose=q.pose;if(q.t>=q.dur){if(S.glide){S.combo.push([q.n,q.pts]);S.trick=null}else{endTrick(q);S.trick=null;if(S.queue)doTrick()}}}
 if(S.glide){SW.step(dt);pivot.rotation.set(SW.b,0,SW.a,'YXZ')}else{SW.rest(dt);pivot.rotation.set(0,0,bank)}pivot.quaternion.multiply(qT);if(S.air&&S.mode==='foot'&&!S.glide&&!S.trick&&S.vy<-8){const w=waterY(S.x+fx*3,S.z+fz*3);S.dive=lerp(S.dive,w!==null?1:.35,dt*3)}else S.dive=lerp(S.dive,0,dt*9);if(S.dive>.02){qT.setFromAxisAngle(X3,-S.dive*2.45);pivot.quaternion.multiply(qT)}
 const env=Math.sin(Math.min(1,k*1.15)*Math.PI);
 /* wheels, bars, boards */
 const steer=clamp(S.turn*.22,-.5,.5);for(const r in rides){const R=rides[r];if(!R.group.visible)continue;R.group.position.set(0,0,0);R.group.rotation.set(0,0,0);R.anim(R,r==='ski'?skiPose(dt,p,t,pose,env):{roll:S.roll,steer,crank:S.crank,lean:S.mode==='rc'||S.mode==='solar'?0:0,pitch:0,whip:0})}
 const bd=rides[RIDE_OF[m]]&&rides[RIDE_OF[m]].group;S.ph+=S.air&&m==='foot'?dt*4:0;
 p.twist=0;p.roll=0;p.hp=0;p.hy=0;p.ftl=p.ftr=0;p.kl.set(-.12,0,-1);p.kr.set(.12,0,-1);p.el.set(-.6,-.5,.5);p.er.set(.6,-.5,.5);let rate=16,sq=S.air?-.10:0;if(!S.air&&S.wasAir){S.crouch=1}S.wasAir=S.air;S.crouch=Math.max(0,(S.crouch||0)-dt*4);sq-=S.crouch*.16;me.g.rotation.set(0,0,0);me.g.position.set(0,0,0);
 const st=side=>{me.g.rotation.y=-1.5708;p.hy=side};
 if(m==='ebike'){const c=S.crank,b=1.12,stand=S.air||S.boosting;p.hip.set(0,(stand?1.26:1.165)+sq,stand?.20:.33);p.lean=stand?.62:.36;p.hp=-.1;const hs=Math.sin(steer),hc=Math.cos(steer);for(const s of[-1,1]){const h=s<0?p.hl:p.hr;h.set((s*.31*hc+.18*hs)*b,1.235*b,(-.47+.18*hc-s*.31*hs)*b)}for(const s of[-1,1]){const f=s<0?p.fl:p.fr,a=c+(s<0?Math.PI:0);f.set(s*.15*b,(.33+Math.cos(a)*.17)*b,(.06+Math.sin(a)*-.17)*b)}if(S.air||S.speed<1){p.fl.set(-.17,.40,-.12);p.fr.set(.17,.40,.24)}
  if(pose==='super'){p.hip.lerp(v1.set(0,1.75,.75),env);p.lean=lerp(p.lean,1.45,env);p.fl.lerp(v1.set(-.16,1.85,1.75),env);p.fr.lerp(v1.set(.16,1.85,1.75),env)}if(pose==='nohand'){p.hl.lerp(v1.set(-.95,1.8,.1),env);p.hr.lerp(v1.set(.95,1.8,.1),env);p.lean*=1-env}if(pose==='whip'){bd.rotation.y=6.2832*k;p.fl.lerp(v1.set(-.2,.75,.1),env);p.fr.lerp(v1.set(.2,.75,.1),env)}}
 else if(m==='skate'){st(1.15);const cr=clamp(.12+Math.abs(S.sF)*.10+(S.boosting?.08:0),0,.3);p.hip.set(0,.94-cr+sq,.06);p.lean=.42+cr;p.roll=-S.bank*.3;p.fl.set(-.27,.13,.0);p.fr.set(.27,.13,0);const sw=Math.sin(t*2.1)*.08;p.hl.set(-.62,1.08+sw,-.12);p.hr.set(.60,1.14-sw,.10);const push=!S.air&&S.speed<9&&Math.hypot(S.sF,S.sL)<.3&&(joy||kx()||ky()||XR.on)&&S.speed>.5;if(push){const a=(t*1.5)%1;p.fr.set(.12+Math.sin(a*6.28)*.42,.02+Math.max(0,-Math.cos(a*6.28))*.16,-.20);p.hip.x=-.08}
  if(S.grind){p.hip.y=.80;p.hl.set(-.7,1.2,0);p.hr.set(.7,1.2,0);bd.rotation.y=.12}
  if(S.air){p.hip.y=.82;p.fl.y=.13;p.fr.y=.13}
  if(pose==='flip'||pose==='heel'||pose==='tre'||pose==='kindy'){bd.rotation.z=(pose==='heel'?-1:1)*6.2832*Math.min(1,k*1.1);bd.position.y=-env*.12;if(pose==='tre')bd.rotation.y=6.2832*k;p.fl.y+=env*.30;p.fr.y+=env*.30;p.hip.y+=.06*env}if(pose==='shuv'){bd.rotation.y=Math.PI*k;p.fl.y+=env*.24;p.fr.y+=env*.24}
  if(pose==='method'||pose==='indy'||pose==='kindy'){p.hip.y=lerp(p.hip.y,.55,env);p.lean=lerp(p.lean,.95,env);if(pose==='method'){p.hl.lerp(v1.set(-.12,.16,.16),env);p.hr.lerp(v1.set(.7,1.5,.2),env);p.lean=lerp(.4,.1,env)}else{p.hr.lerp(v1.set(.05,.16,-.18),env);p.hl.lerp(v1.set(-.8,1.2,0),env)}}
  if(pose==='christ'){p.hip.y=lerp(p.hip.y,.98,env);p.lean=lerp(p.lean,0,env);p.hl.lerp(v1.set(-.75,1.4,0),env);p.hr.lerp(v1.set(.75,1.4,0),env);bd.position.set(.0,1.32*env,.0);bd.position.x=.0;bd.position.z=-.75*env*0+.0;bd.rotation.z=1.4*env;bd.position.x=.72*env*0;bd.position.set(0,1.38*env,-.74*env);p.fl.lerp(v1.set(-.08,.02,0),env);p.fr.lerp(v1.set(.08,.02,0),env)}if(pose==='beni'){p.fr.lerp(v1.set(.42,-.05,.35),env);p.hr.lerp(v1.set(.34,.18,0),env);p.hip.y=lerp(p.hip.y,.68,env)}}
 else if(m==='ski')rate=18;/* posed with the skis */
 else if(m==='sled'){p.hip.set(0,(S.boosting||S.air?1.18:1.02)+sq,.42);p.lean=S.boosting?.60:.38;p.fl.set(-.34,.47,.20);p.fr.set(.34,.47,.20);const g=steer*.3;p.hl.set(-.36,1.21,-.18+g);p.hr.set(.36,1.21,-.18-g);if(pose==='super'){p.hip.lerp(v1.set(0,1.8,1.2),env);p.lean=lerp(p.lean,1.5,env);p.fl.lerp(v1.set(-.16,1.95,2.2),env);p.fr.lerp(v1.set(.16,1.95,2.2),env);p.hl.lerp(v1.set(-.12,1.0,.75),env);p.hr.lerp(v1.set(.12,1.0,.75),env)}if(pose==='heel'){p.fl.lerp(v1.set(-.05,1.55,-.55),env);p.fr.lerp(v1.set(.05,1.55,-.55),env)}if(pose==='hart'){p.hip.lerp(v1.set(0,1.75,.7),env);p.lean=lerp(p.lean,1.1,env);p.fl.lerp(v1.set(-.1,2.6,.9),env);p.fr.lerp(v1.set(.1,2.6,.9),env)}if(pose==='whip')pivot.rotateZ(-1.1*env),pivot.rotateY(.7*env)}
 else if(m==='swan'){p.hip.set(0,1.10,.36);p.lean=.12;const a=t*S.speed*.5;p.fl.set(-.15,.98+Math.sin(a)*.09,-.36+Math.cos(a)*.09);p.fr.set(.15,.98-Math.sin(a)*.09,-.36-Math.cos(a)*.09);p.hl.set(-.22,1.2,-.05);p.hr.set(.22,1.2,-.05);if(S.air){p.hl.set(-.5,2.2,0);p.hr.set(.5,2.2,0)}}
 else if(m==='kite'){st(1.0);p.hip.set(0,.80+sq,.14);p.lean=-.28;p.fl.set(-.31,.12,0);p.fr.set(.31,.12,0);p.hl.set(-.22,1.32,-.36);p.hr.set(.22,1.32,-.36);p.hp=.12;if(S.air){p.hip.y=.92;p.lean=-.05;p.hl.y=p.hr.y=1.56}
  if(pose==='raley'){p.hip.lerp(v1.set(0,1.1,.5),env);p.lean=lerp(p.lean,1.1,env);p.fl.lerp(v1.set(-.3,1.35,1.2),env);p.fr.lerp(v1.set(.3,1.35,1.2),env);bd.position.set(1.25*env*0,1.24*env,0);bd.position.set(-1.2*env,1.24*env,0);bd.rotation.z=-.5*env}
  if(pose==='boardoff'){p.hl.lerp(v1.set(-.35,.62,-.55),env);p.fl.lerp(v1.set(-.16,-.06,.1),env);p.fr.lerp(v1.set(.16,-.06,.1),env);bd.position.set(.62*env,.60*env,0);bd.rotation.z=6.2832*k}
  if(pose==='dark'){pivot.rotateZ(-1.25*env)}if(pose==='indy'){p.hr.lerp(v1.set(.45,.2,-.05),env);p.hip.y=lerp(p.hip.y,.58,env)}if(pose==='onefoot'){p.fr.lerp(v1.set(.75,.35,-.35),env)}
  barG.position.set(0,p.hl.y,0);barG.position.set(.36*0+(-p.hl.z),me.cur.hl.y*.5+me.cur.hr.y*.5,0);barG.rotation.set(0,-1.5708,0)}
 else if(m==='foil'&&S.craft===1||m==='jetski'){const up_=S.boosting||S.air;p.hip.set(S.bank*-.22,(up_?1.42:1.06)+sq,up_?.30:.34);p.lean=(up_?.62:.30)-sq*.4;p.hp=-.15;p.roll=-S.bank*.35;p.el.set(-.95,-.2,.4);p.er.set(.95,-.2,.4);p.fl.set(-.42,.44,.20);p.fr.set(.42,.44,.20);const g=clamp(S.turn*.22,-.5,.5)*.3;p.hl.set(-.34,1.24,-.28+g);p.hr.set(.34,1.24,-.28-g);if(pose==='method')p.fr.lerp(v1.set(-.75,1.5,-.2),env);if(pose==='indy'){p.hl.lerp(v1.set(-.95,1.9,.1),env);p.hr.lerp(v1.set(.95,1.9,.1),env)}}
 else if(m==='wing'){st(1.0);const lf=0;p.hip.set(0,.86+sq,.05);p.lean=.12;p.fl.set(-.30,.13,0);p.fr.set(.27,.13,0);p.hl.set(-.13,1.66,-.40);p.hr.set(.30,1.60,-.34);if(pose==='method'){p.hl.lerp(v1.set(-.15,.2,.2),env);p.hip.y=lerp(p.hip.y,.6,env)}if(pose==='indy'){p.hr.lerp(v1.set(.05,.2,-.2),env);p.hip.y=lerp(p.hip.y,.6,env)}wing.group.position.set(.30,2.12+(S.air?.12:0),-.06);wing.group.rotation.set(.22+(S.wb=lerp(S.wb||0,S.boosting?.16:0,Math.min(1,dt*3))),-.42,-.30+S.bank*.3,'YXZ')}
 else if(m==='rc'){p.hip.set(0,1.0,0);p.lean=.06;p.hl.set(-.13,1.12,-.36);p.hr.set(.13,1.12,-.36);p.fl.set(-.16,0,0);p.fr.set(.16,0,0);p.hp=.28;const dx=S.x-pilot.position.x,dz=S.z-pilot.position.z,a=Math.atan2(-dx,-dz);pilot.rotation.y+=wrap(a-pilot.rotation.y)*Math.min(1,dt*6);p.roll=clamp(-S.turn*.06,-.2,.2);if(Math.hypot(dx,dz)>34){const q=Math.min(1,dt*1.2);pilot.position.x+=dx*q*.5;pilot.position.z+=dz*q*.5;pilot.position.y=floorAt(pilot.position.x,pilot.position.z);const f=t*9;p.fl.set(-.12,Math.max(0,Math.cos(f))*.2,-Math.sin(f)*.4);p.fr.set(.12,Math.max(0,-Math.cos(f))*.2,Math.sin(f)*.4)}}
 else if(m==='foot'){const a=S.ph*1.05,v=S.speed,r=sm(1,9,v);if(S.climb){p.hip.set(0,.98,.02);p.lean=.18;const g=Math.sin(S.ph*2.0),u=S.climb.up>1?.25:0;p.hl.set(-.28,1.66+g*.26+u,-.40);p.hr.set(.28,1.66-g*.26+u,-.40);p.fl.set(-.26,.30-g*.22,-.34);p.fr.set(.26,.30+g*.22,-.34);p.kl.set(-1,0,-.6);p.kr.set(1,0,-.6);p.hp=-.4}
  else if(S.glide){/* sitting in the harness, a hand on each toggle: the inside one comes down, and the legs trail behind the swing */const dn=clamp(SW.w*.55,-1,1),tr=clamp(-SW.av*.35,-.5,.5),fw=clamp(-SW.bv*.4,-.4,.4);p.hip.set(0,.96,.10);p.lean=-.10;p.roll=clamp(-SW.a*.12,-.12,.12);p.fl.set(-.13+tr,.40+Math.abs(tr)*.1,-.62+fw);p.fr.set(.13+tr,.40+Math.abs(tr)*.1,-.62+fw);p.hl.set(-.36,2.02-Math.max(0,dn)*.62-(S.flare||0)*.7,-.06);p.hr.set(.36,2.02-Math.max(0,-dn)*.62-(S.flare||0)*.7,-.06);p.hy=clamp(SW.w*.3,-.5,.5)}
  else if(S.swim){pivot.rotation.x=-1.25;pivot.position.y=.95;const q=S.ph*1.4;p.hip.set(0,.95,0);p.hl.set(-.28,1.0+Math.cos(q)*.75+.3,-.2-Math.sin(q)*.4);p.hr.set(.28,1.0-Math.cos(q)*.75+.3,-.2+Math.sin(q)*.4);p.fl.set(-.10,.05,Math.sin(t*11)*.2);p.fr.set(.10,.05,-Math.sin(t*11)*.2);p.hp=-.9}
  else if(S.air){const fl=Math.sin(t*9)*.12;p.hip.set(0,1.0,0);p.lean=.1;p.hl.set(-.65,1.5+fl,0);p.hr.set(.65,1.5-fl,0);p.fl.set(-.16,.15,.12);p.fr.set(.16,.22,-.2);if(S.dive>.3){p.hl.set(-.07,2.05,-.05);p.hr.set(.07,2.05,-.05);p.fl.set(-.07,.02,.03);p.fr.set(.07,.02,.03);p.lean=0}
   if(pose==='tuck'){p.hip.y=1;p.lean=.9;p.fl.set(-.12,.72,-.40);p.fr.set(.12,.72,-.40);p.hl.set(-.2,.85,-.48);p.hr.set(.2,.85,-.48)}if(pose==='pike'){p.lean=1.7*env;p.fl.set(-.09,.1,-.1);p.fr.set(.09,.1,-.1);p.hl.set(-.1,.3,-.3);p.hr.set(.1,.3,-.3)}if(pose==='swan'){p.lean=-.15;p.hl.set(-.95,1.55,0);p.hr.set(.95,1.55,0);p.fl.set(-.06,.02,.05);p.fr.set(.06,.02,.05)}if(pose==='sailor'){p.hl.set(-.25,.75,0);p.hr.set(.25,.75,0);p.fl.set(-.06,.02,0);p.fr.set(.06,.02,0)}}
  else{const s=Math.sin(a*1.5),c=Math.cos(a*1.5),L1=.18+r*.34;p.hip.set(0,.97-r*.06+Math.abs(c)*.05*r,0);p.lean=.05+r*.28;if(v<.4){p.fl.set(-.13,0,0);p.fr.set(.13,0,0);p.hl.set(-.28,.78,-.04);p.hr.set(.28,.78,-.04);p.hip.y=.985+Math.sin(t*2)*.006}else{p.fl.set(-.10,Math.max(0,c)*(.14+r*.30),-s*L1);p.fr.set(.10,Math.max(0,-c)*(.14+r*.30),s*L1);p.hl.set(-.30,.88+r*.16+Math.max(0,s)*.1,s*(.2+r*.25)-.06);p.hr.set(.30,.88+r*.16+Math.max(0,-s)*.1,-s*(.2+r*.25)-.06);rate=30}}}
 me.ease(dt,rate);
 canopy.group.visible=S.glide||SW.away>0;SW.draw(dt);
 if(m==='foot')S.bank=0;
 if(m==='kite'){const u=S.air?1.75:.95;kU=lerp(kU,u,dt*3);player.updateWorldMatrix(true,true);v2.set(0,1.3,-.1).applyMatrix4(holder.matrixWorld);kF[0]=lerp(kF[0],fx,dt*3);kF[1]=lerp(kF[1],fz,dt*3);F.kitePlace(kite.group,v2.x,v2.y,v2.z,kF[0],kF[1],kU,S.loop);kite.group.updateWorldMatrix(true,false);lines.forEach((l,i)=>{const s=i<2?-1:1,tip=i%2;v2.set(0,0,s*(tip?.36:.05)).applyMatrix4(barM());v3.set(s*(tip?2.35:1.3),tip?-1.7:-.4,tip?.1:-.6).applyMatrix4(kite.group.matrixWorld);v1.copy(v3).sub(v2);const L_=v1.length();l.position.copy(v2).add(v3).multiplyScalar(.5);l.quaternion.setFromUnitVectors(up3,v1.normalize());l.scale.set(.018,L_,.018)})}
 F.pup.seat=null;
 /* shadow and trails */
 const fl=floorAt(S.x,S.z,S.y+.3),wy=waterY(S.x,S.z),gy=wy!==null?Math.max(wy===0?W.waveNow(S.x,S.z,S.t):wy,fl):fl,hh=S.y-gy;blob.visible=!S.climb&&!S.swim&&hh<60;if(blob.visible){const q=(m==='solar'?1.9:m==='sled'||m==='swan'?1.2:.75)*(1+clamp(hh*.03,0,1.2));blob.scale.set(q,m==='solar'?q*1.3:q,1);blob.position.set(S.x,gy+.05,S.z);if(S.air||WATER(m))blob.quaternion.setFromAxisAngle(X3,-1.5708);else{blob.quaternion.copy(player.quaternion);blob.rotateX(-1.5708)}blob.material.uniforms.uA.value=.42*(1-clamp(hh/60,0,.6))}
 trails(dt,m,fx,fz);
 if(WATER(m)&&!S.air&&S.speed>6&&m!=='wing'&&Math.random()<dt*(m==='kite'?46:12)*S.speed/18){const s=S.bank>0?1:-1;puff(S.x-fx*.8,S.y+.05,S.z-fz*.8,{s:.32,v:2.2+Math.abs(S.turn)*1.6,up:1.3,c:0xf6fbf8,l:.42,vx:-fx*2,vz:-fz*2})}
 if(m==='solar'&&S.boosting&&S.speed>20&&Math.random()<dt*30)puff(S.x-fx*2.6,S.y+.7,S.z-fz*2.6,{s:.28,v:.8,g:0,c:0xffd76a,l:.35,grow:.5});if(m==='skate'&&S.boosting&&S.speed>10&&Math.random()<dt*10)puff(S.x-fx*.6,S.y+.1,S.z-fz*.6,{s:.14,v:1,c:0xfff6e0,l:.3})}
const X3=V(1,0,0);let kU=1,kF=[-1,0];const kiteLean=(fx,fz)=>{const r=Math.cos(S.yaw);return S.air?r*.12:r*.36*Math.min(1,S.speed/10)};
const bm=new THREE.Matrix4(),bmL=new THREE.Matrix4();const barM=()=>{barG.updateMatrix();return bm.multiplyMatrices(holder.matrixWorld,barG.matrix)};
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
function trails(dt,m,fx,fz){const w=WATER(m)&&!S.air&&!(m==='wing'),s=SNOW(m)&&!S.air;for(const q of trail)q.t+=dt;while(trail.length&&(trail[trail.length-1].t>(trail[trail.length-1].s?9:2.6)||trail.length>=TN))trail.pop();if((w||s)&&S.speed>1.5&&(!trail.length||Math.hypot(trail[0].x-S.x,trail[0].z-S.z)>(s?1.2:.8)))trail.unshift({x:S.x-fx*.6,z:S.z-fz*.6,y:S.y,rx:Math.cos(S.yaw),rz:-Math.sin(S.yaw),t:0,s:s?(m==='ski'?1:2):0,v:S.speed});
 if(!(w||s)&&trail.length&&!trail[0].cut)trail[0].cut=1;for(let i=0;i<TN;i++){const q=trail[Math.min(i,trail.length-1)],o=i*12,c=i*16;if(!q){for(let k=0;k<4;k++)ta[c+k*4+3]=0;continue}const a=q.cut||i>=trail.length?0:q.s?1-q.t/9:(1-q.t/2.6)*Math.min(1,q.v/9),y=q.s?W.ground(q.x,q.z)+.05:(waterY(q.x,q.z)===0?W.waveNow(q.x,q.z,S.t):waterY(q.x,q.z)??q.y)+.05,inn=q.s===1?.13:q.s?.34:.10+q.t*.55,ou=q.s===1?.26:q.s?.62:.34+q.t*1.15;[[-ou],[-inn],[inn],[ou]].forEach(([d],k)=>{tp[o+k*3]=q.x+q.rx*d;tp[o+k*3+1]=y;tp[o+k*3+2]=q.z+q.rz*d;ta[c+k*4]=q.s?.66:.97;ta[c+k*4+1]=q.s?.74:.99;ta[c+k*4+2]=q.s?.90:.97;ta[c+k*4+3]=a*(q.s?.7:.85)})}
 tg.attributes.position.needsUpdate=true;tg.attributes.aC.needsUpdate=true}
/* ================= sound ================= */
let AC=null,out,mute=false;try{mute=localStorage.getItem('cascmute')==='1'}catch(e){}const snd={};
function wake(){if(AC){if(AC.state==='suspended')AC.resume();return}try{AC=new AudioContext()}catch(e){return}out=AC.createGain();out.gain.value=mute?0:.8;out.connect(AC.destination);
 const nb=AC.createBuffer(1,AC.sampleRate*2,AC.sampleRate),d=nb.getChannelData(0);let l=0;for(let i=0;i<d.length;i++){const w=Math.random()*2-1;l=l*.97+w*.03;d[i]=w*.35+l*4*.6}snd.nb=nb;
 const loop=(type,f,q)=>{const s=AC.createBufferSource();s.buffer=nb;s.loop=true;const b=AC.createBiquadFilter();b.type=type;b.frequency.value=f;b.Q.value=q;const g=AC.createGain();g.gain.value=0;s.connect(b).connect(g).connect(out);s.start(0,Math.random());return{b,g}};
 snd.wind=loop('bandpass',500,.6);snd.water=loop('lowpass',900,.3);snd.rain=loop('highpass',2600,.3);
 const o=AC.createOscillator(),o2=AC.createOscillator(),mf=AC.createBiquadFilter(),mg=AC.createGain();o.type='sawtooth';o2.type='triangle';mf.type='lowpass';mf.frequency.value=700;mg.gain.value=0;o.connect(mf);o2.connect(mf);mf.connect(mg).connect(out);o.start();o2.start();snd.m={o,o2,mf,mg};
 /* a slow pad that changes chord with the country */
 const pg=AC.createGain(),pf=AC.createBiquadFilter();pf.type='lowpass';pf.frequency.value=650;pg.gain.value=.045;pf.connect(pg).connect(out);snd.pad=[0,1,2,3].map(i=>{const a=AC.createOscillator(),g=AC.createGain();a.type=i%2?'triangle':'sawtooth';g.gain.value=.25;a.connect(g).connect(pf);a.detune.value=(i-1.5)*5;a.start();return a})}
const CH={river:[110,164.8,220,277.2],falls:[98,146.8,220,293.7],woods:[87.3,130.8,207.7,261.6],city:[116.5,174.6,220,293.7],coast:[98,146.8,196,246.9],valley:[110,165,246.9,277.2],hood:[123.5,185,246.9,311.1],smith:[82.4,123.5,207.7,246.9]};
function note(f,d,v,type='triangle',at=0,f2){if(!AC||mute)return;const t=AC.currentTime+at,o=AC.createOscillator(),g=AC.createGain();o.type=type;o.frequency.setValueAtTime(f,t);if(f2)o.frequency.exponentialRampToValueAtTime(f2,t+d);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(v,t+.012);g.gain.exponentialRampToValueAtTime(.0001,t+d);o.connect(g).connect(out);o.start(t);o.stop(t+d+.05)}
function hiss(d,v,f,f2,q=.8,at=0){if(!AC||mute)return;const t=AC.currentTime+at,s=AC.createBufferSource(),b=AC.createBiquadFilter(),g=AC.createGain();s.buffer=snd.nb;b.type='bandpass';b.Q.value=q;b.frequency.setValueAtTime(f,t);b.frequency.exponentialRampToValueAtTime(f2||f,t+d);g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.0001,t+d);s.connect(b).connect(g).connect(out);s.start(t,Math.random());s.stop(t+d)}
const sfx={swap(){note(392,.12,.10);note(587,.16,.10,'triangle',.07)},jump(){hiss(.16,.18,700,1800);note(180,.16,.10,'sine',0,330)},trick(){hiss(.22,.12,900,2600,2)},tick(n){note([523,587,659,784,880,1047][Math.min(5,n-1)],.18,.10)},land(){hiss(.12,.22,260,120);note(90,.12,.14,'sine',0,55)},thud(){hiss(.25,.3,200,80);note(75,.25,.2,'sine',0,40)},splash(k){hiss(.35+k*.5,.22+k*.3,1400,300,.5);hiss(.5+k*.6,.14+k*.2,500,140,.4)},whoosh(){hiss(.6,.28,400,2200,1.4)},chute(){hiss(.35,.3,300,1100,.9);note(220,.3,.06,'sine')},leap(){note(330,.09,.09,'square',0,440)},grab(){hiss(.08,.2,800)},top(){[392,494,587,784].forEach((f,i)=>note(f,.35,.09,'triangle',i*.09))},lip(){hiss(.12,.2,1600,2600,3)},grind(){hiss(.5,.16,3200,2600,6)},fan(){[523,659,784,1047,1319].forEach((f,i)=>note(f,.45,.11,'triangle',i*.085))},bark(){for(const a of[0,.16,.3])note(330,.1,.14,'sawtooth',a,190)},seal(){note(190,.25,.05,'sawtooth',0,150)},honk(){note(420,.16,.06,'sawtooth',0,360)},blow(k){hiss(.9,.25*k,900,500,.5)}};
let pluck=0;
function sound(dt,zone){if(!AC||!snd.wind)return;const t=AC.currentTime,to=(p,v,k=.15)=>p.setTargetAtTime(v,t,k),v=S.speed,air=S.air?1:0;/* wind only under a canopy or in a long fall, never on wheels */to(snd.wind.g.gain,S.glide?.045:S.mode==='foot'&&air&&S.vy<-10?.06:0,.4);to(snd.wind.b.frequency,380,.4);let near=0;for(const f of W.FALLS)near=Math.max(near,1-Math.hypot(f.end[0]-S.x,f.end[2]-S.z)/70);const wt=WATER(S.mode)||S.swim;to(snd.water.g.gain,Math.max(near*.42,wt?(S.mode==='wing'?.018:.06+Math.min(v,20)*.007)*(1-air):0,S.x<-350?.10:0));to(snd.water.b.frequency,near>.1?1500:S.mode==='wing'?420:700+v*30);to(snd.rain.g.gain,W.rain.material.uniforms.uSnow.value?0:rainK*.07);
 /* [idle Hz, flat-out Hz, loudness, muffle]: flat out is only as busy as an engine cruising in top gear. Pedal bikes, electric or not, have no motor sound */
 const mt={jetski:[36,60,.05,420],solar:[52,78,.012,360],sled:[34,60,.075,420],rc:[80,125,.007,420]}[S.mode];if(mt&&(v>.5||S.mode==='sled')){const f=mt[0]+(mt[1]-mt[0])*Math.pow(clamp(v/(M[S.mode]?.b||30),0,1),.7);to(snd.m.o.frequency,f,.25);to(snd.m.o2.frequency,f*1.5,.25);to(snd.m.mf.frequency,mt[3]);to(snd.m.mg.gain,mt[2]*(.6+.4*Math.min(1,v/20)),.25)}else to(snd.m.mg.gain,0);
 const c=CH[zone]||CH.valley;snd.pad.forEach((o,i)=>to(o.frequency,c[i],1.2));pluck-=dt;if(pluck<0){pluck=rand(.5,2.4);const n=c[(Math.random()*4)|0]*[2,2,4,3][(Math.random()*4)|0];note(n,1.8,.028,'sine');note(n*2,1.2,.009,'sine',.02)}}
/* ================= camera ================= */
const camT=V(),camP=V();let camInit=false,zoomF=1;const ZOOMS=[['Close',1],['Mid',1.6],['Far',2.5],['Sky',4.4]];let zoomI=1;try{const z=localStorage.getItem('casczoom');if(z!==null&&ZOOMS[+z])zoomI=+z}catch(e){}
$('zoom').onclick=()=>{zoomI=(zoomI+1)%4;zoomF=1;try{localStorage.setItem('casczoom',zoomI)}catch(e){}$('zoom').textContent='Zoom: '+ZOOMS[zoomI][0]};$('zoom').textContent='Zoom: '+ZOOMS[zoomI][0];
function lens(){camera.fov=innerWidth<innerHeight?62:48;camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix()}lens();
const DIST={jetski:15,ebike:12,skate:12.5,solar:16,sled:14,ski:11.5,rc:13.5,kite:19,wing:17,swan:14,foot:12};let camD=14,pitchK=0,hillK=0;
/* lazy chase: eases round behind you, holds still on foot, in the air and on walls, and for a while after you move the view yourself */
let chase=true,backT=0,swing=0;try{chase=localStorage.getItem('ramblerscam')!=='free'}catch(e){}
const camLabel=()=>$('cam').textContent='Cam: '+(chase?'Follow':'Free');$('cam').onclick=()=>{chase=!chase;look0=-9;try{localStorage.setItem('ramblerscam',chase?'follow':'free')}catch(e){}camLabel()};camLabel();
function chaseCam(dt){const d=wrap(S.yaw-camYaw),go=S.speed>3&&!S.climb&&!S.vert&&(!S.air||S.glide||S.mode==='kite')&&S.mode!=='skate'&&(S.mode!=='foot'||S.glide||S.speed>6)&&!look&&S.t-look0>3;backT=go&&Math.abs(d)>2.3?backT+dt:0;const turn=go&&(Math.abs(d)<=2.3||backT>1.2);swing=turn?Math.min(1,swing+dt*1.2):0;if(turn)camYaw+=clamp(d*1.5,-1.5,1.5)*swing*dt*(S.mode==='foot'?.5:1)}
function follow(dt){if(S.fpv){FPV.seat(dt);return}const m=S.mode,high=S.y-floorAt(S.x,S.z,S.y+1);if(chase)chaseCam(dt);if(look)look0=S.t;
 if(S.climb)camYaw+=wrap(S.yaw-camYaw)*Math.min(1,dt*2.4);
 camD=lerp(camD,DIST[m]*(S.glide?1.5:S.climb?1.25:1)*(1+(S.air?0:Math.min(.20,S.speed/130))),Math.min(1,dt*2.5));const d=camD*ZOOMS[zoomI][1]*zoomF,cliff=m==='foot'&&(high>10||S.climb);pitchK=lerp(pitchK,S.climb?-.36:cliff?.22:0,Math.min(1,dt*2));/* tip with the hill: look up a climb, look down a descent */
 const cx=Math.sin(camYaw)*13,cz=Math.cos(camYaw)*13,hill=S.climb||S.mode==='skate'||high>14||waterY(S.x,S.z)!==null||S.lp?0:Math.atan((ground(S.x-cx,S.z-cz)-ground(S.x+cx,S.z+cz))/26);hillK=lerp(hillK,clamp(hill,-.8,.9),Math.min(1,dt*1.6));const pt=clamp(camPitch+pitchK-hillK*(hillK>0?.85:.35)+(ZOOMS[zoomI][1]>2?.16:0)-0,S.climb?.08:-.45,1.35);
 const wet=WATER(m)&&!S.air;S.cy=S.cy===undefined||Math.abs(S.cy-S.y)>12?S.y:lerp(S.cy,S.y,1-Math.exp(-dt*(wet?1.6:S.air?16:22)));camT.set(S.x,S.cy+(m==='kite'?2.6:m==='rc'?1.2:1.5),S.z);const cp=Math.cos(pt)*d,ah=S.climb?0:d*.30*(1-sm(.5,1.1,pt)),up=S.climb?1:d*.085;camA.set(S.x-Math.sin(camYaw)*ah,camT.y+up,S.z-Math.cos(camYaw)*ah);camP.set(S.x+Math.sin(camYaw)*cp,camT.y+Math.sin(pt)*d,S.z+Math.cos(camYaw)*cp);
 let y=camP.y;if(!S.climb)for(let i=3;i<=12;i++){const t=i/12,h=ground(lerp(camT.x,camP.x,t),lerp(camT.z,camP.z,t))+1.2;y=Math.max(y,camT.y+(h-camT.y)/t)}camP.y=Math.min(y,camT.y+d*1.5);{const w=waterY(camP.x,camP.z);if(w!==null)camP.y=Math.max(camP.y,w===0?3.6:w+1.5)}
 /* move with the rider first, then ease: an uneven frame can no longer jerk the picture */
 const rig=!(m==='skate'||S.vert||S.climb||S.lp),jx=S.x-(S.pcx??S.x),jz=S.z-(S.pcz??S.z);S.pcx=S.x;S.pcz=S.z;if(rig){const k=1-Math.exp(-dt*2.5);S.lvx=lerp(S.lvx||0,-Math.sin(S.yaw)*S.speed,k);S.lvz=lerp(S.lvz||0,-Math.cos(S.yaw)*S.speed,k);if(Math.hypot(jx,jz)<6){camera.position.x+=jx;camera.position.z+=jz;cL.x+=jx;cL.z+=jz}camP.x-=S.lvx*.15;camP.z-=S.lvz*.15;camA.x-=S.lvx*.06;camA.z-=S.lvz*.06}
 if(!camInit||camera.position.distanceTo(camP)>90){camera.position.copy(camP);cL.copy(camA);camInit=true;hillK=clamp(hill,-.8,.9)}else{camera.position.lerp(camP,1-Math.exp(-dt*6));cL.lerp(camA,1-Math.exp(-dt*14))}camera.lookAt(cL)}
let look0=-9;const cL=V(),camA=V();
/* ================= words on screen ================= */
let toastT=0,bannerT=0,hudT=0,zone='',vrDirty=true;
function toast(m,s=1.6){$('toast').textContent=m;$('toast').style.opacity=1;toastT=s;vrDirty=true}
function banner(a,b){$('banner').innerHTML='';const x=document.createElement('b');x.textContent=a;const y=document.createElement('span');y.textContent=b;$('banner').append(x,y);$('banner').style.opacity=1;bannerT=2.1;vrDirty=true}
const zoneAt=(x,z)=>{if(L.inSkate(x,z,4))return'Burnside';if(L.inDog(x,z,3))return'River Dog Park';if(L.inCity(x,z,4)||Math.abs(x+165)<30&&z>-216&&z<30)return'Portland';if(Math.hypot((x-315)*.95,z-308)<92)return'Smith Rock';if(Math.hypot(x-250,z+133)<34)return'Punch Bowl';if(Math.hypot(x-L.HOOD.x,z-L.HOOD.z)<135&&z>-95)return'Mount Hood';if(x>36&&x<290&&z>-200&&z<-90)return'Waterfall Alley';if(x<-352)return'Oregon Coast';if(z<-205&&x>290)return'Hood River';if(z<-212)return'Columbia River';if(x<-255)return'Coast Range';if(L.inR(L.TULIP,x,z,14))return'Tulip Farm';if(x>390&&z<-60)return'Rowena Hills';return'Back roads'};
function hud(dt){if((toastT-=dt)<=0)$('toast').style.opacity=0;if((bannerT-=dt)<=0)$('banner').style.opacity=0;if((hudT-=dt)>0)return;hudT=.12;MM.draw();
 const z=zoneAt(S.x,S.z);if(z!==zone){zone=z;$('place').textContent=z;$('place').classList.remove('in');void $('place').offsetWidth;$('place').classList.add('in');vrDirty=true}
 const g=goal();if(g){const q=g.live||g,d=Math.hypot(q.x-S.x,q.z-S.z);$('gt').textContent=g.t;$('gs').textContent=`${g.h} · ${Math.round(d)}\u00a0m`;$('arw').setAttribute('transform',`rotate(${(wrap(camYaw-Math.atan2(S.x-q.x,S.z-q.z))*180/Math.PI).toFixed(0)})`)}else{$('gt').textContent='Every stamp earned';$('gs').textContent='The whole map is yours'}
 $('pts').textContent=(save.score||0).toLocaleString();$('bJump').firstChild.textContent=S.climb?'Leap':S.air||S.grind?S.grind?'Pop':'Trick':S.swim?'Hop':'Jump';$('bBoost').firstChild.textContent=S.climb?'Let go':S.glide?'Cut':canGlide()?'Glide':S.mode==='kite'&&S.air&&!S.pumped?'Loop':'Boost';
 $('swap').hidden=S.mode!=='skate';const mt=S.mode==='solar'?['Sun',S.juice]:S.mode==='rc'&&LAP.on?[`Lap ${(S.t-LAP.t0).toFixed(1)} s${save.lap?` · best ${save.lap.toFixed(1)}`:''}`,(LAP.next+7)%8/8]:S.mode==='rc'&&F.chase>1&&!has('dogs')?['Leading the pack',Math.min(1,F.chase/25)]:null;$('meter').hidden=!mt;if(mt){$('mN').textContent=mt[0]+(S.mode==='solar'?` · ${Math.round(S.speed*2.237)} mph`:'');$('mB').style.width=(mt[1]*100).toFixed(0)+'%'}if(XR.on)vrDirty=true}
/* ================= the map ================= */
const MAP={open:false,sel:0,c:document.createElement('canvas'),big:null,toggle(v){this.open=v??!this.open;$('map').hidden=!this.open||XR.on;if(this.open){this.draw();sfx.swap();const m=$('map');m.scrollLeft=(S.x-L.X0)/1118*m.scrollWidth-m.clientWidth/2}vrDirty=true},
 base(){const w=1118,h=780,c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d'),im=x.createImageData(w,h),R=W.colorAt,s=L.SUN;for(let j=0;j<h;j++)for(let i=0;i<w;i++){const X=L.X0+i,Z=L.Z0+j,y=W.land(X,Z),o=(j*w+i)*4;let r,g,b;const wy=waterY(X,Z);if(wy!==null||y<0){const d=clamp(((wy??0)-y)/6,0,1);const q=Math.floor(d*3)/3;r=95-52*q;g=176-62*q;b=178-34*q}else{const c=R(X,Z),dx=W.land(X-2,Z)-W.land(X+2,Z),dz=W.land(X,Z-2)-W.land(X,Z+2),l=Math.hypot(dx,4,dz),n=(dx*s[0]+4*s[1]+dz*s[2])/l,k=n<.18?.62:n<.60?.92:1.12;r=c[0]*k;g=c[1]*k;b=c[2]*k}im.data[o]=r;im.data[o+1]=g;im.data[o+2]=b;im.data[o+3]=255}x.putImageData(im,0,0);
  x.lineCap=x.lineJoin='round';const path=(p,wd,co)=>{x.strokeStyle=co;x.lineWidth=wd;x.beginPath();p.forEach((q,i)=>x[i?'lineTo':'moveTo'](q[0]-L.X0,q[1]-L.Z0));x.stroke()};for(const r of L.ROADS)if(!r.st)path(r.p,7,'#4a4256');for(const r of L.ROADS)if(!r.st)path(r.p,3.6,'#ffd98a');for(const d of L.DECKS)path([d.a,d.b],5,'#4a4256'),path([d.a,d.b],2.4,'#fff3d6');
  for(let i=0;i<620;i++){const q=(i*37)%W.tiles.length,t=W.tiles[q],pr=t.props[(i*13)%Math.max(1,t.props.length)];if(!pr)continue;x.fillStyle='#235347';const a=pr.x-L.X0,b=pr.z-L.Z0;x.beginPath();x.moveTo(a,b-9);x.lineTo(a+4,b+2);x.lineTo(a-4,b+2);x.fill()}return c},
 draw(){this.big=this.big||this.base();const c=this.c,w=c.width=1118,h=c.height=900,x=c.getContext('2d');x.fillStyle='#fbf0d9';x.fillRect(0,0,w,h);x.drawImage(this.big,0,0);const f=(s,wt=800)=>`${wt} ${s}px "National Park",Arial,sans-serif`;
  STAMPS.forEach(s=>{const a=s.x-L.X0,b=s.z-L.Z0;x.fillStyle=has(s.id)?'#d8432b':'rgba(255,248,230,.95)';x.strokeStyle='#4a2f2a';x.lineWidth=2.5;x.beginPath();for(let k=0;k<10;k++){const r=k%2?5:11,t=k*.628-1.57;x.lineTo(a+Math.cos(t)*r,b+Math.sin(t)*r)}x.closePath();x.fill();x.stroke()});
  this.hit=[];L.SPOTS.forEach((s,i)=>{const o=s.l||[0,0],a=clamp(s.x-L.X0+o[0],90,w-120),b=clamp(s.z-L.Z0+o[1],30,h-160);x.font=f(27);const tw=x.measureText(s.n).width+30,sel=(XR.on||this.pad)&&i===this.sel;let by=b-34;x.fillStyle=sel?'#d8432b':'#fff6e0';x.strokeStyle='#4a2f2a';x.lineWidth=3;x.beginPath();x.roundRect(a-tw/2,by-19,tw,38,9);x.fill();x.stroke();x.beginPath();x.moveTo(a-8,by+18);x.lineTo(a,by+32);x.lineTo(a+8,by+18);x.fill();x.stroke();x.fillRect(a-8,by+14,16,5);x.fillStyle=sel?'#fff6e0':'#4a2f2a';x.textAlign='center';x.textBaseline='middle';x.fillText(s.n,a,by+1);this.hit.push([a-tw/2-8,by-26,tw+16,66,i])});
  const a=clamp(S.x,L.X0+16,L.X1-16)-L.X0,b=clamp(S.z,L.Z0+16,L.Z1-16)-L.Z0;x.save();x.translate(a,b);x.rotate(-S.yaw);x.fillStyle='#f0a92b';x.strokeStyle='#2a1f2e';x.lineWidth=4;x.beginPath();x.moveTo(0,-20);x.lineTo(14,14);x.lineTo(0,7);x.lineTo(-14,14);x.closePath();x.stroke();x.fill();x.restore();
  x.fillStyle='#fbf0d9';x.fillRect(0,780,w,120);x.fillStyle='#d8432b';x.fillRect(0,780,w,6);x.fillStyle='#4a2f2a';x.textAlign='left';x.font=f(46);x.fillText('OREGON',30,842);x.font=f(27,500);x.textAlign='right';const s=L.SPOTS[this.sel];x.fillText(XR.on||this.pad?`${s.n}: ${s.s}. A to go, X to close`:`${Object.keys(save.st).length} of ${STAMPS.length} stamps. Tap a sign to go there.`,w-30,842);
  if(this.tex)this.tex.needsUpdate=true;const v=$('mapC');v.width=w;v.height=h;v.getContext('2d').drawImage(c,0,0)}};
const MM=MiniMap({open:W.area.open,base:()=>MAP.big=MAP.big||MAP.base(),x0:L.X0,z0:L.Z0,x1:L.X1,z1:L.Z1,me:()=>S,goal:()=>{const g=goal();return g||null},marks:()=>STAMPS.map(s=>[s.x,s.z,has(s.id)]),span:()=>S.speed>34||S.y>70?210:125,tap:()=>MAP.toggle(true)});$('goal').after(MM.c);
$('mapB').onclick=()=>MAP.toggle();$('mapX').onclick=()=>MAP.toggle(false);
$('mapC').onclick=e=>{const r=e.target.getBoundingClientRect(),k=Math.min(r.width/1118,r.height/900),ox=(r.width-1118*k)/2,oy=(r.height-900*k)/2,x=(e.clientX-r.left-ox)/k,y=(e.clientY-r.top-oy)/k;let b=null,bd=1e9;for(const[a,q,w,h,i]of MAP.hit){const d=Math.hypot(Math.max(0,a-x,x-a-w),Math.max(0,q-y,y-q-h));if(d<bd){bd=d;b=i}}if(bd<26)travel(b)};
function travel(i){const s=L.SPOTS[i];LAP.on=false;Object.assign(S,{x:s.x,z:s.z,yaw:s.yaw,vy:0,speed:0,air:false,climb:null,grind:null,glide:false,vert:null,lp:null,trick:null,combo:[],turn:0,jam:0,jams:0,slide:null,fy:undefined,cy:undefined,bank:0,vg:0,psF:0,swim:false,stick:undefined,high:0,airT:0,cool:.3,juice:1});camYaw=s.yaw;const w=waterY(S.x,S.z);S.y=w!==null?w:floorAt(S.x,S.z);nrm.set(0,1,0);trail.length=0;camInit=false;MAP.toggle(false);S.mode='';setMode(pick(S.x,S.z,S.y));if(WATER(S.mode))S.speed=12;S.swim=false;auto();F.pup.y=0;palette(S.x,S.z,1,S);pin=null;hudT=0;if(XR.on)recentre();W.lod(S.x,S.z)}
/* ================= headset: the world as a table in front of you ================= */
const XR={on:false,U:23,face:0,prev:{},T:V(0,.8,-.9),placed:false,y:0,cx:undefined};
const rig=new THREE.Group();scene.add(rig);const stage=new THREE.Group();rig.add(stage);
const hc=document.createElement('canvas');hc.width=768;hc.height=300;const hx=hc.getContext('2d'),htex=new THREE.CanvasTexture(hc);htex.colorSpace=THREE.SRGBColorSpace;const hudM=new THREE.Mesh(new THREE.PlaneGeometry(.6,.234),new THREE.MeshBasicMaterial({map:htex,transparent:true,fog:false,depthTest:false,toneMapped:false}));hudM.renderOrder=30;stage.add(hudM);MM.card(THREE,hudM);
MAP.c.width=1118;MAP.c.height=900;MAP.tex=new THREE.CanvasTexture(MAP.c);MAP.tex.colorSpace=THREE.SRGBColorSpace;const mapM=new THREE.Mesh(new THREE.PlaneGeometry(1.05,.845),new THREE.MeshBasicMaterial({map:MAP.tex,transparent:true,fog:false,depthTest:false,toneMapped:false}));mapM.renderOrder=40;mapM.visible=false;stage.add(mapM);
const QC=window.QuestControls?QuestControls(THREE,stage,{width:.7,tall:true,cards:false}):null;if(QC){for(const m of[QC.panel,QC.cards.left.mesh,QC.cards.right.mesh])m.material.map.colorSpace=THREE.SRGBColorSpace;QC.set({left:{stick:'Move',trigger:'Boost, loop',upper:'Next stamp, or swap skater',lower:'Menu'},right:{stick:'Turn. Up/down: zoom. Click: behind me',trigger:'Boost, loop',upper:'Glide, cut or let go',lower:'Jump, trick or leap'}})}
const hands=[0,1].map(i=>{const c=renderer.xr.getController(i);c.addEventListener('connected',e=>c.userData.src=e.data);c.add(new THREE.Mesh(new THREE.SphereGeometry(.014,10,8),new THREE.MeshBasicMaterial({color:0xf0a92b,fog:false})));rig.add(c);return c});
const PAD3=window.RidePads?RidePads(THREE,rig,renderer):null;if(PAD3)for(const c of hands)c.children[0].visible=false;
/* what the buttons do changes with what you ride: on the panel, and pinned to the real controllers when you look at them */
let labK='';function labels(){if(!QC)return;const st={name:NAME[S.mode],climb:!!S.climb,glide:!!S.glide,air:!!S.air,fpv:!!S.fpv,fly:FPV.can(),craft:nextCraft()};if(S.mode==='skate')st.left={upper:'Swap skater'};const m=RideMap(S.mode,st),k=JSON.stringify(m);if(k===labK)return;labK=k;QC.set(m);if(PAD3)PAD3.set(m)}
const FPV=FirstPerson(THREE,{S,XR,camera,rig,stage,holder,player,renderer,hudM,mapM,QC,me:()=>me.g,map:()=>MAP.open,can:()=>S.glide?'glide':'',lens,reset:()=>{camInit=false},recentre,getYaw:()=>camYaw,setYaw:v=>{camYaw=v},getPitch:()=>camPitch,setPitch:v=>{camPitch=v},toast,swap:()=>sfx.swap()});
const CRAFT=CraftButton({title:()=>SNOW(S.mode)?'Change ride':'',next:()=>nextCraft(),go:()=>swapCraft()});
function drawVR(){if(!vrDirty)return;vrDirty=false;const x=hx,f=(s,w=800)=>`${w} ${s}px "National Park",Arial,sans-serif`;x.clearRect(0,0,768,300);x.fillStyle='rgba(251,240,217,.96)';x.beginPath();x.roundRect(4,4,760,292,22);x.fill();x.strokeStyle='#4a2f2a';x.lineWidth=5;x.stroke();x.fillStyle='#d8432b';x.fillRect(7,58,754,5);x.textBaseline='middle';x.textAlign='left';x.fillStyle='#4a2f2a';x.font=f(33);x.fillText(zone,28,33);x.textAlign='right';x.fillText((save.score||0).toLocaleString(),740,33);x.textAlign='left';x.font=f(38);const g=goal();x.fillText(g?g.t:'Every stamp earned',28,98,712);x.font=f(29,500);x.fillText($('gs').textContent+(XR.fps?` · ${XR.fps} fps`:''),28,142,712);
 x.fillStyle='#d8432b';x.font=f(38);const a=toastT>0?$('toast').textContent:bannerT>0?$('banner').textContent:S.climb?'A: leap   B: let go':FPV.can()?(S.fpv?'Y: outside view':'Y: first person'):nextCraft()?'Y: change to '+nextCraft().toLowerCase():canGlide()?'B: glide':'';x.fillText(a,28,196,712);const mt=!$('meter').hidden;if(mt){x.fillStyle='#4a2f2a';x.font=f(26,500);x.fillText($('mN').textContent,28,243,340);x.fillStyle='#e6d3ad';x.fillRect(380,230,356,26);x.fillStyle='#f0a92b';x.fillRect(380,230,356*parseFloat($('mB').style.width||0)/100,26)}htex.needsUpdate=true}
function controlsXR(dt,fr){const ses=renderer.xr.getSession();if(!ses)return;GameShell.readHands(renderer,hands,fr,PAD3?PAD3.grips:undefined);for(const h of['left','right'])if(!hands.some(c=>c.userData.side===h))XR.prev[h]=null;input.x=input.y=0;input.boost=false;for(const c of hands){const s=c.userData.src,g=s&&s.gamepad;if(!g)continue;const h=s.handedness,now=g.buttons.map(b=>b.pressed),was=XR.prev[h]||[],hit=i=>now[i]&&!was[i],ax=g.axes[2]||0,ay=g.axes[3]||0;
  if(hit(0)){if(MAP.open)travel(MAP.sel);else boostTap()};if(now[0])input.boost=true;
  if(h==='left'){if(MAP.open){if(Math.hypot(ax,ay)>.6){if(!XR.pick){XR.pick=1;const a=L.SPOTS[MAP.sel];let b=-1,bd=1e9;L.SPOTS.forEach((q,i)=>{if(i===MAP.sel)return;const dx=q.x-a.x,dz=q.z-a.z,d=Math.hypot(dx,dz),k=(dx*ax+dz*ay)/(d*Math.hypot(ax,ay));if(k>.35&&d/(k*k)<bd){bd=d/(k*k);b=i}});if(b>=0){MAP.sel=b;MAP.draw()}}}else XR.pick=0}else if(Math.hypot(ax,ay)>.15){input.x=ax;input.y=ay}if(hit(4))window.__vrm?.toggle();if(hit(5)){if(FPV.toggle()||swapCraft());else if(S.mode==='skate')swapSkin();else $('goal').onclick()}}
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
$('mute').onclick=()=>{mute=!mute;try{localStorage.setItem('cascmute',mute?'1':'0')}catch(e){}wake();if(out)out.gain.value=mute?0:.8;$('mute').textContent=mute?'Sound off':'Sound on'};$('mute').textContent=mute?'Sound off':'Sound on';
addEventListener('resize',()=>{lens();renderer.setSize(innerWidth,innerHeight)});
GameShell.vrMenu(THREE,renderer,{title:'Paused',busy:()=>MAP.open,back:()=>MAP.toggle(false),items(){const on=id=>$(id)&&!$(id).hidden,press=id=>({label:$(id).textContent.trim(),run(){$(id).click()}});return[
 {label:'Map',close:1,run(){MAP.toggle(true)}},{label:'Next stamp',close:1,run(){$('goal').click()}},
 {label:'Zoom in',run(){XR.U=Math.max(15,XR.U*.75)}},{label:'Zoom out',run(){XR.U=Math.min(80,XR.U/.75)}},{label:'Face my way',close:1,run(){camYaw=S.yaw;recentre();S.stick=undefined}},
 ...['tod','sea','fit','swap','mute'].filter(on).map(press)]}});
/* your place, kept for Continue */
const KEEP=GameShell.keep({key:'ramblerscascadia',save,store,spot:()=>S.air||S.climb||S.glide||S.swim||S.vert||S.grind||S.sky>0||MAP.open||['heli','balloon','train','ride','rocket'].includes(S.mode)?null:{x:+S.x.toFixed(1),z:+S.z.toFixed(1),yaw:+S.yaw.toFixed(2),...YEAR.keep()},go(a){YEAR.back(a);L.SPOTS.push({n:'',x:a.x,z:a.z,yaw:a.yaw||0,k:''});travel(L.SPOTS.length-1);L.SPOTS.pop();S.speed=Math.min(S.speed,8)}});
const GM=GameShell.menu({keep:KEEP,title:'Ramblers Oregon',vr:()=>$('vr')});
let lastT=performance.now();
function frame(now,fr){const dt=clamp((now-lastT)/1000,0,.05);lastT=now;pace(now);const wait=GM.frozen();tick(wait?0:dt,fr,wait)}
function tick(dt,fr,wait){if(XR.on)controlsXR(dt,fr);U.uT.value+=wait?.012:dt;if(!wait){const n=dt>.024?2:1;for(let i=0;i<n;i++)step(dt/n);checks(dt);animate(dt)}
 YEAR.step(wait?0:dt);F.lifeStep(wait?.008:dt,U.uT.value,S);S.t=U.uT.value;W.puffStep(dt,U.uT.value,S.x,S.z);for(const[m,a,v]of W.spin)m.rotation[a]+=v*(wait?.008:dt);W.beam.visible=S.x<-250;W.sea.material.uniforms.uC.value.set(Math.round(S.x/2.7)*2.7,Math.round(S.z/2.7)*2.7);const inSk=S.mode==='skate'||L.inSkate(S.x,S.z,3)&&S.y<14;W.burnTop.visible=!inSk;for(const m of W.skateMeshes)m.visible=Math.hypot(S.x+104,S.z+96)<330;
 palette(S.x,S.z,Math.min(1,dt*1.1),S);U.uP.value.set(S.x,S.y,S.z);FPV.step(dt);CRAFT.step();sets(dt);if(XR.on){labels();xrFollow(dt);frameRig(fr,dt);if(PAD3)PAD3.update(renderer.xr.getCamera(),dt,MAP.open);dim(dt);drawVR()}else if(wait)title();else follow(dt);stage.visible=XR.on;for(const h of hands)h.visible=XR.on&&!!h.userData.src&&h.visible;
 if(XR.on){const c=renderer.xr.getCamera();U.uEye.value.setFromMatrixPosition(c.matrixWorld)}else{camera.updateMatrixWorld();U.uEye.value.copy(camera.position)}W.lod(S.x,S.z);if(!wait){hud(dt);const w=weights(S.x,S.z);let b='valley';for(const k in w)if(w[k]>(w[b]||0))b=k;sound(dt,b)}renderer.render(scene,camera)}
/* the title floats slowly past the kites with the mountain behind */
let tt=0;function title(){tt+=.0016;if(S.started)return follow(.016);const a=.55+Math.sin(tt)*.22;const q=innerWidth<innerHeight?1.25:1;camera.position.set(S.x-Math.sin(a+2.3)*24*q,7.5,S.z-Math.cos(a+2.3)*27*q);camera.lookAt(S.x+(q>1?-1:3),q>1?4:7,S.z+(q>1?0:4))}
document.addEventListener('click',()=>{if(!document.querySelector('#gs-over:not([hidden])'))S.started=1},true);
travel(0);S.speed=14;palette(S.x,S.z,1,S);tick(0,null,false);S.started=0;
renderer.setAnimationLoop(frame);$('load').remove();
/* gamepad on phones and computers */
{let padB=false,padD=false,flick=0;
const hold=on=>{if(on){if(!boostTap()){boostHeld=true;padB=true}}else if(padB){boostHeld=false;padB=false}};
Pad.game({help:'Left stick: move · Right stick: look and zoom · A: jump or trick · RT or X: boost or glide · LB: swap board · Y: next stamp · Back: map · Start: pause',
 labels:{'#bJump':0,'#bBoost':7,'#mapB':8,'#goal':3,'#cam':11,'#zoom':'R stick','#fpvB':4,'#craftB':4,'#swap':4},
 release(){hold(false);input.x=input.y=0},
 custom(p){if(!MAP.open||Pad.shown('gs-over')){if(!MAP.open)MAP.pad=false;return false}
  if(!MAP.pad){MAP.pad=true;MAP.draw()}
  const ax=(p.held(15)?1:0)-(p.held(14)?1:0)||p.lx,ay=(p.held(13)?1:0)-(p.held(12)?1:0)||p.ly,m=Math.hypot(ax,ay);
  if(m<.4)flick=0;else if(m>.6&&!flick){flick=1;const a=L.SPOTS[MAP.sel];let b=-1,bd=1e9;L.SPOTS.forEach((q,i)=>{if(i===MAP.sel)return;const dx=q.x-a.x,dz=q.z-a.z,d=Math.hypot(dx,dz),k=(dx*ax+dz*ay)/(d*m);if(k>.35&&d/(k*k)<bd){bd=d/(k*k);b=i}});if(b>=0){MAP.sel=b;MAP.draw()}}
  if(p.hit(0)){MAP.toggle(false);travel(MAP.sel)}else if(p.hit(1)||p.hit(8)||p.hit(9))MAP.toggle(false);return true},
 play(p){Pad.drive(input,p);if(p.used)wake();

  {if(p.rx){look0=S.t;camYaw-=p.rx*2*p.dt}if(p.ry)zoomF=Math.max(.5,Math.min(5,zoomF*(1+p.ry*1.5*p.dt)))}
  if(p.hit(0))doJump();if(p.hit(3))$('goal').click();if(p.hit(8))MAP.toggle();if(p.hit(11))$('cam').click();if(p.hit(4)&&!FPV.toggle()&&!swapCraft()){swapSkin();}
  const on=p.held(7)||p.held(2)||p.held(1);if(on&&p.hit(7)|p.hit(2)|p.hit(1))hold(true);else if(!on)hold(false)}});}
/* now and then a big set builds ahead of you out on the open water */
function deepAt(x,z){return W.area.inside(x,z)&&W.land(x,z)<-2?openAt(x,z):0}function sets(dt){if(surf.step(dt,S.x,S.z,S.yaw,WATER(S.mode)&&!S.glide&&!MAP.open,deepAt,S.speed))toast('Big set coming',1.6)}
window.G={swapCraft,KEEP,YEAR,pick:(x,z,y,m)=>{const o=S.mode,X=S.x,Z=S.z,Y=S.y;S.mode=m;S.x=x;S.z=z;S.y=y;const r=pick(x,z,y);S.mode=o;S.x=X;S.z=Z;S.y=Y;return r},surf,openAt,deepAt,SW,S,L,W,F,U,tick,step,animate,input,travel,doJump,boostTap,renderer,scene,camera,save,STAMPS,stamp,setMode,MAP,XR,PAL,swapSkin,GM,T,follow,cam:(y,p,z)=>{if(y!==undefined)camYaw=y;if(p!==undefined)camPitch=p;if(z!==undefined)zoomF=z;camInit=false},getCam:()=>camYaw,kitesUp:()=>kU,me:()=>me};
