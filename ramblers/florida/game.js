/* You: riding, climbing, jumping, camera, map, sound, headset */
import{swell,THREE,U,Geo,Rig,ink,surf,openAt,BK}from'./engine.js';import{pop}from'../../shared/surf.js';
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
 land:{c:H(0x1f86d8,0x7fd0ee,0xfff0d0,0xd8ecdc,0xb4dce4,0x5a64a8,0xfff2d2,0x0d6f9c,0x4fd6cc),fog:[110,400]},
 gulf:{c:H(0x1684dc,0x72cdf0,0xfff4da,0xd6f0ec,0xace0ea,0x5668b0,0xfff6de,0x0a7fae,0x5fe6d4),fog:[130,440]},
 atl:{c:H(0x1478d4,0x6ac4ee,0xfff2d4,0xcfeaec,0xa0d6e8,0x5264ac,0xfff4da,0x0660a0,0x48d8d0),fog:[130,440]},
 city:{c:H(0x2a84d6,0x92d0ea,0xffe6cc,0xf0dcd8,0xd8cce0,0x6a5cae,0xfff0d4,0x0f6c98,0x58ccc8),fog:[120,430]},
 glade:{c:H(0x3490cc,0xa2d8dc,0xfff2c4,0xe2eac4,0xc4dcc4,0x5c6c98,0xfff2c8,0x3f6a5c,0x8a9a62),fog:[90,350]},
 park:{c:H(0x2a80dc,0x8ed0f0,0xffe8d8,0xf0e4e0,0xd2d4ea,0x6c5cb0,0xfff4dc,0x0f74a4,0x5cd8d2),fog:[120,420]},
 spring:{c:H(0x2c86c8,0x94d2de,0xfff0c8,0xcce8d0,0xa8d4cc,0x4c6a94,0xfff2cc,0x0f7f9a,0x7af0e0),fog:[90,350]},
 mine:{c:H(0x2f8ed6,0xa0d6ea,0xfff0d4,0xf0e6d2,0xdcd6d2,0x7a64a8,0xfff4d8,0x14789a,0x62e0d4),fog:[120,420]},
 keys:{c:H(0x0f86e0,0x66d0f2,0xfff6de,0xccf4ec,0x9ce6ea,0x5270b8,0xfff8e2,0x0a93bc,0x7cf4de),fog:[140,460]},
};
const DUSK=H(0x4636a4,0xff6c9c,0xffc46c,0xf4a6a4,0xee86a0,0x7c4aa4,0xffd2a0,0x2c4c98,0xf09aa8),DARK=H(0x080a30,0x241a5c,0x7c3c92,0x2e2a6a,0x35246c,0x37327e,0xa49cec,0x0a1a46,0x1f4c80);
/* ---- the day. It lasts five minutes, and a good deal of that is sunset, because this is Florida ---- */
const store0=(k,n,d)=>{try{const q=localStorage.getItem(k);if(q!==null&&+q>=0&&+q<n)return+q}catch(e){}return d},keep0=(k,v)=>{try{localStorage.setItem(k,v)}catch(e){}};
const TOD=[['Day',.18],['Sunset',.462],['Night',.70],['Time: Auto']],AUTO=3;let tod=store0('fltod',4,AUTO);
/* how big the waves are: by itself it wanders, and a storm always brings swell */
const SWELL=[['Flat',.16],['Fun',.62],['Big',1.0],['Hurricane',1.42],['Surf: Auto']];let sea=store0('flsea',5,4);
const DAYLEN=300,WX={clear:{wet:0,cloud:0},cloud:{wet:0,cloud:.55},rain:{wet:1,cloud:.95}},ROUND=[['clear',95],['cloud',26],['rain',30],['clear',120],['cloud',20]];
const SKY={c:.425,wx:'clear',left:60,n:0,w:{wet:0,snow:0,cloud:0},bow:0,fl:0,nx:6},goalT=[0,0],todNow=[0,0];
function skyStep(dt,snap){if(tod===AUTO)SKY.c=(SKY.c+dt/DAYLEN)%1;
 if((SKY.left-=dt)<0){const was=SKY.wx;SKY.n=(SKY.n+1)%ROUND.length;[SKY.wx,SKY.left]=ROUND[SKY.n];if(was==='rain'&&SKY.wx!=='rain')SKY.bow=1;if(SKY.wx==='rain')toast('Four o’clock storm',1.6)}SKY.bow=Math.max(0,SKY.bow-dt/40);
 const t=WX[SKY.wx],k=snap?1:Math.min(1,dt/6);for(const q in t)SKY.w[q]+=(t[q]-SKY.w[q])*k;
 /* lightning far off: one soft bloom low in the clouds, never a strobe */
 SKY.fl=Math.max(0,SKY.fl-dt*1.5);if(SKY.w.wet>.5&&(SKY.nx-=dt)<0){SKY.nx=rand(8,15);SKY.fl=1;sfx.thunder()}U.uFlash.value=SKY.fl*SKY.fl*.55;
 {const g=sea<4?SWELL[sea][1]:.92+.24*Math.sin(U.uT.value*.021+.6)+.22*SKY.w.wet,q=U.uSurfK;q.value=snap?g:q.value+clamp(g-q.value,-.06*dt,.06*dt)}
 const c=tod===AUTO?SKY.c:TOD[tod][1],day=c>.93||c<.49,p=day?((c+.07)%1)/.56:(c-.49)/.44,h=Math.sin(p*Math.PI)*(day?1.20:1.05)-.10,az=lerp(1.45,-1.45,p);U.uSunV.value.set(Math.sin(az)*Math.cos(h),Math.sin(h),-Math.cos(az)*Math.cos(h));
 const bump=(a,b,m)=>sm(a,m,c)*(1-sm(m,b,c));goalT[0]=Math.max(1.0*bump(.32,.60,.468),.70*bump(.86,1,.94));goalT[1]=sm(.45,.60,c)*(1-sm(.84,.95,c));if(snap){todNow[0]=goalT[0];todNow[1]=goalT[1]}}
const todL=()=>$('tod').textContent=TOD[tod][0],seaL=()=>$('sea').textContent=sea===4?'Surf: Auto':'Surf: '+SWELL[sea][0];todL();seaL();
$('tod').onclick=()=>{tod=(tod+1)%4;if(tod===AUTO)SKY.c=TOD[2][1];keep0('fltod',tod);todL();toast(tod===AUTO?'Day turns to night by itself':TOD[tod][0],1.4);sfx.swap()};
$('sea').onclick=()=>{sea=(sea+1)%5;keep0('flsea',sea);seaL();toast(sea===4?'The swell comes and goes':['Like a lake','Waist high and peeling','Overhead','Board shorts and a helmet'][sea],1.6);sfx.swap()};
function weights(x,z){const w={land:.4},g=(k,v)=>{if(v>.002)w[k]=v};g('gulf',sm(-396,-440,x)*(1-sm(140,250,z))*2+sm(40,-60,x)*sm(230,300,z)*1.4);g('atl',sm(478,512,x)*(1-sm(150,210,z))*2);g('city',Math.max(sm(120,60,Math.hypot(x+40,z+84)),sm(130,70,Math.hypot((x-470)*.9,z-262)),sm(70,40,Math.hypot(x+280,z-4)))*2);
 g('glade',sm(16,-8,L.gladeD(x,z))*2.6);g('park',sm(24,-6,L.parkD(x,z))*2.2);g('spring',sm(90,40,Math.hypot(x+92,z+312))*2.4+(z<-280&&x<-120?sm(30,10,L.runSd(x,z))*2:0));g('mine',sm(20,-10,L.phosD(x,z))*1.8+sm(16,-6,L.mudD(x,z))*1.6);g('keys',sm(346,366,z)*sm(120,170,x)*2.4);return w}
const palNow={c:PAL.land.c.map(c=>[...c]),fog:[110,400],n:0};const PU=['uSky0','uSky1','uSky2','uFogA','uFogB','uShade','uLight','uDeep','uShal'];
let farK=430;function palette(x,z,k,S){const w=weights(x,z);let t=0;for(const n in w)t+=w[n];const c=PAL.land.c.map(()=>[0,0,0]);let f0=0,f1=0;for(const n in w){const p=PAL[n],q=w[n]/t;p.c.forEach((v,i)=>{for(let j=0;j<3;j++)c[i][j]+=v[j]*q});f0+=p.fog[0]*q;f1+=p.fog[1]*q}
 const lp=Math.min(1,k*1.6);for(let i=0;i<2;i++)todNow[i]+=(goalT[i]-todNow[i])*lp;const[du,dk]=todNow,dk2=sm(.35,1,dk),Wx=SKY.w;f1*=1-.14*Wx.wet;c.forEach((v,i)=>{if(Wx.cloud>.01){const y=v[0]*.3+v[1]*.55+v[2]*.15,q=(i===6?.55:i===5?.45:i>6?.40:.62)*Wx.cloud*.85,m=i<3?.86:i===5?1.12:i===6?.92:.94;v[0]=lerp(v[0],y*.95*m,q);v[1]=lerp(v[1],y*m,q);v[2]=lerp(v[2],y*1.09*m,q)}for(let j=0;j<3;j++){v[j]=lerp(v[j],DUSK[i][j],du*(i===8?.42:i===7?.6:.95));v[j]=lerp(v[j],DARK[i][j],dk2*.95)}});palNow.n+=(dk-palNow.n)*k;U.uNight.value=palNow.n;
 /* so much light comes back up off sand and sea that shade is never very dark here */{const v=c[5],q=.30*(1-dk2)*(1-du*.6);v[0]=lerp(v[0],.60,q);v[1]=lerp(v[1],.62,q);v[2]=lerp(v[2],.78,q)}
 palNow.c.forEach((v,i)=>{for(let j=0;j<3;j++)v[j]+=(c[i][j]-v[j])*k});palNow.fog[0]+=(f0-palNow.fog[0])*k;palNow.fog[1]+=(f1-palNow.fog[1])*k;
 /* sea haze closes the view in, for speed and so the map keeps a few secrets. Climb and it lifts */
 const up=S?sm(26,150,S.y):0;farK=lerp(palNow.fog[1],1150,up*up);U.uFog.value.set(lerp(palNow.fog[0],320,up),farK*.97);W.lodCfg.far=Math.min(XR.on?QUAL[XR.q<0?0:XR.q][2]+up*700:9e9,farK);
 PU.forEach((n,i)=>U[n].value.setRGB(...palNow.c[i],THREE.LinearSRGBColorSpace));U.uWet.value=sm(.2,.9,SKY.w.wet);U.uBow.value=lerp(U.uBow.value,SKY.bow*(1-sm(.1,.4,dk))*(1-SKY.w.cloud),k*.5);
 const R=W.rain,m=R.material.uniforms;m.uSnow.value=0;m.uK.value=SKY.w.wet>.3?SKY.w.wet*.6:0;R.visible=m.uK.value>.05}
/* ================= you and everything you ride ================= */
const player=new THREE.Group(),pivot=new THREE.Group(),holder=new THREE.Group();scene.add(player);player.add(pivot);pivot.add(holder);
/* two leads. Tap Rider and the other one takes over, whatever you are in the middle of */
const LEADS=['peter','rosa'],cast=[];let who=store0('flwho',2,0);const lead=i=>cast[i]||(cast[i]=new Rider(LEADS[i],true));let me=lead(who);holder.add(me.g);
const whoL=()=>$('who').textContent='Rider: '+(who?'Her':'Him');whoL();$('who').onclick=()=>{who^=1;keep0('flwho',who);const o=me,p=o.g.parent,n=lead(who);n.g.position.copy(o.g.position);n.g.rotation.copy(o.g.rotation);n.g.visible=o.g.visible;for(const k in o.p)n.p[k]&&n.p[k].isVector3?n.p[k].copy(o.p[k]):n.p[k]=o.p[k];n.snap();p.remove(o.g);p.add(n.g);me=n;S.pop=.28;whoL();sfx.swap()};
const FSC=1.12,rides={};for(const[k,s]of[['ebike',1.12],['moto',1.12],['drop',1.12],['muscle',1.12],['donk',1.12],['cart',1.12],['rav4',1.12],['truck',1.25],['ferry',FSC],['rc',1.25],['foil',1.12],['jetski',1.12],['speed',1.12],['airboat',1.12],['heli',1.15]]){const d=k==='truck'?R0.rig4(0xff5f9a,0x35c4c4):R0[k]();const r=new Rig(d.g,d.bones,{hull:['ebike','moto','rc','foil','jetski'].includes(k)?.016:.024,ghost});r.anim=d.anim;r.seat=d.seat;r.group.scale.setScalar(s);r.group.visible=false;holder.add(r.group);rides[k]=r;if(k==='heli')r.group.add(bubble(U))}
/* on any road: change car whenever you like. They only differ in how they feel */
const CARS=[{n:'Convertible',k:'drop',v:24,b:35,a:10,t:2.0},{n:'Muscle car',k:'muscle',v:26,b:40,a:12,t:1.8},{n:'Land yacht',k:'donk',v:19,b:29,a:8,t:1.8},{n:'Golf cart',k:'cart',v:14,b:23,a:9,t:2.6},{n:'RAV4 and El Macho',k:'rav4',v:22,b:32,a:9,t:1.9}];
/* open water: change craft whenever you like. It is all one ride to the rest of the game, only the shape and the handling differ */
const CRAFTS=[{n:'eFoil',v:17,b:25,a:7,t:2.5,j:11.5,k:6},{n:'Jet ski',v:23,b:33,a:11,t:2.6,j:9.8,k:6},{n:'Wing foil',v:15,b:22,a:5.5,t:2.3,j:12.5,k:6},{n:'Speedboat',v:27,b:42,a:9,t:1.7,j:10.5,k:6}],CK_=['foil','jetski','foil','speed'];
const rideOf=m=>m==='foil'?CK_[S.craft||0]:m==='car'?CARS[S.car||0].k:rides[m]?m:null,open_=()=>rideOf(S.mode)==='drop'||rideOf(S.mode)==='cart';
const wing=new Rig(wingGeo(),1,{hull:.02});wing.set(0,0,0,0);wing.group.scale.setScalar(1.05);wing.group.visible=false;holder.add(wing.group);
const openWater=()=>WATER(S.mode)&&L.waterSd(S.x,S.z)<-6&&L.gladeD(S.x,S.z)>6,nextSea=()=>{const i=S.mode==='airboat'?4:S.mode==='ferry'?5:S.craft||0,n=(i+1)%6;return n===5&&L.waterSd(S.x,S.z)>-16?0:n},nextCraft=()=>S.air?'':S.mode==='car'?CARS[((S.car||0)+1)%5].n:openWater()?(n=>n<4?CRAFTS[n].n:n===4?'Airboat':'Pirate ship')(nextSea()):'';
function setCar(i){const c=CARS[S.car=i];NAME.car=c.n;for(const k of['v','b','a','t'])M.car[k]=c[k]}
function swapCraft(){if(!nextCraft())return false;if(S.mode==='car'){setCar(((S.car||0)+1)%5);setMode('car',true);S.pop=.28;TOW.on=0;toast(NAME.car,1.4);sfx.swap();burst(12,S.x,S.y+.5,S.z,{s:.3,v:4.4,c:0xffe0ec,l:.5});save.cars=save.cars||{};save.cars[S.car]=1;store();if(Object.keys(save.cars).length>4)stamp('cars');return true}
 const n=nextSea();if(n>3){const m=n===4?'airboat':'ferry';S.vx=S.vz=undefined;S.from_=null;setMode(m,true);S.pop=.28;toast(NAME[m],1.4);sfx.swap();burst(16,S.x,S.y+.5,S.z,{s:.4,v:5,c:0xf6fbf8,l:.5});return true}
 if(S.mode==='ferry')S.offB=1;const c=CRAFTS[S.craft=n];NAME.foil=c.n;for(const k of['v','b','a','t','j','k'])M.foil[k]=c[k];setMode('foil',true);S.pop=.28;toast(c.n,1.4);sfx.swap();burst(12,S.x,S.y+.5,S.z,{s:.3,v:4.4,c:0xf6fbf8,l:.5});return true}
/* El Macho: parked at the old fort, or hitched up behind the RAV4 */
const tow=new THREE.Group(),towP=new THREE.Group(),macho=(()=>{const d=R0.macho(),r=new Rig(d.g,d.bones,{hull:.022});r.anim=d.anim;r.group.scale.setScalar(1.12);return r})();scene.add(tow);tow.add(towP);towP.position.y=1.3;macho.group.position.y=-1.3;towP.add(macho.group);tow.rotation.order='YXZ';
const TOW={x:0,z:0,y:0,p:0,roll:0,on:0},HITCH=2.98,DRAW=2.9,PARK=[L.CAMP.x,L.CAMP.z,1.1];
/* off the ground, car and camper turn as one: the camper sits exactly where the hitch holds it */
const tq=new THREE.Quaternion(),tv=new THREE.Vector3();const towing=()=>S.mode==='car'&&S.car===4;function towAir(dt){if(!towing()){TOW.k=0;return}TOW.k=S.air?Math.min(1,(TOW.k||0)+dt*9):Math.max(0,(TOW.k||0)-dt*7);if(TOW.k<=0)return;
 tq.copy(player.quaternion).multiply(pivot.quaternion);tv.set(0,0,HITCH+DRAW).add(holder.position).applyQuaternion(pivot.quaternion).add(pivot.position).applyQuaternion(player.quaternion).add(player.position);const k=TOW.k*TOW.k*(3-2*TOW.k);tow.position.lerp(tv,k);tow.quaternion.slerp(tq,k);
 if(S.air&&!S.trick&&TOW.k>=1){TOW.x=tv.x;TOW.z=tv.z;TOW.y=tv.y}}
function towStep(dt){const on=towing();if(!on){if(TOW.on!==0||!TOW.init){TOW.on=0;TOW.init=1;tow.position.set(PARK[0],W.land(PARK[0],PARK[1]),PARK[1]);tow.rotation.set(0,PARK[2],0);towP.quaternion.identity();macho.anim(macho,{roll:0})}return}
 const hx=S.x+Math.sin(S.yaw)*HITCH,hz=S.z+Math.cos(S.yaw)*HITCH,fx=hx-TOW.x,fz=hz-TOW.z,fresh=!TOW.on||Math.hypot(fx,fz)>DRAW*2.4;TOW.on=1;let yaw=fresh?S.yaw:Math.atan2(-fx,-fz);const off=wrap(yaw-S.yaw);if(Math.abs(off)>1.1)yaw=S.yaw+Math.sign(off)*1.1;
 TOW.x=hx+Math.sin(yaw)*DRAW;TOW.z=hz+Math.cos(yaw)*DRAW;const gy=floorAt(TOW.x,TOW.z,S.y+1),want=S.air?Math.max(gy,S.y):gy;TOW.y=fresh?want:lerp(TOW.y,want,Math.min(1,dt*(S.air?9:20)));if(!S.air)TOW.y=Math.max(TOW.y,gy);const pt=S.air?clamp(S.vy*.02,-.3,.3):Math.atan2(S.y-TOW.y,DRAW+HITCH-1);TOW.p=fresh?pt:lerp(TOW.p,pt,Math.min(1,dt*10));TOW.roll+=S.speed*dt;
 tow.position.set(TOW.x,TOW.y,TOW.z);tow.rotation.set(TOW.p,yaw,0);macho.anim(macho,{roll:TOW.roll})}
/* the pirate ship, waiting at a pier or wherever you left her */
const idle=(()=>{const d=R0.ferry(),r=new Rig(d.g,d.bones,{hull:.024});r.anim=d.anim;r.group.scale.setScalar(FSC);r.group.rotation.order='YXZ';scene.add(r.group);return r})(),FP={...L.DOCKS[0]};
const parked=W.PADS.map(p=>{const d=R0.heli(),r=new Rig(d.g,d.bones,{hull:.024});r.anim=d.anim;r.p=p;r.group.scale.setScalar(1.15);r.group.position.set(p.x,p.y,p.z);r.group.rotation.y=Math.atan2(p.x,p.z);scene.add(r.group);return r});
function idleStep(t){for(const r of parked){const p=r.p,d=Math.hypot(S.x-p.x,S.z-p.z);r.group.visible=d<260&&!(S.mode==='heli'&&(S.pad===p||d<8))&&S.padOut!==p;if(r.group.visible)r.anim(r,{t,spin:1.5})}
 const on=S.mode==='ferry';if(!on){const d=Math.hypot(S.x-FP.x,S.z-FP.z);if(d>170){let b=null,bd=1e9;for(const q of L.DOCKS){const e=Math.hypot(S.x-q.x,S.z-q.z);if(e<bd){bd=e;b=q}}if(b&&(bd>105||S.fresh)&&(b.x!==FP.x||b.z!==FP.z))Object.assign(FP,{x:b.x,z:b.z,yaw:b.yaw})}}
 const g=idle.group;g.visible=!on&&Math.hypot(S.x-FP.x,S.z-FP.z)<400;if(!g.visible)return;g.position.set(FP.x,W.waveNow(FP.x,FP.z,t)-.2,FP.z);g.rotation.set(Math.sin(t*.7)*.008,FP.yaw,Math.sin(t*.9)*.012);idle.anim(idle,{roll:t*.5})}
const canopy=new Rig(canopyGeo(),1,{hull:.03});canopy.set(0,0,0,0);canopy.group.position.set(0,1.56,.05);holder.add(canopy.group);
/* the person holding the remote */
const pilot=new THREE.Group();scene.add(pilot);const remote=(()=>{const g=new Geo();g.box(.26,.16,.09,0x2a2834,0,0,0);g.rod([.08,.08,0],[.14,.62,-.1],.008,0xd9d5da,.005,4);for(const s of[-1,1])g.rod([s*.07,.02,-.04],[s*.07,.03,-.10],.015,0xf2b134,.015,5);const m=new THREE.Mesh(g.build(),ink());pilot.add(m);m.position.set(0,1.12,-.40);return m})();
/* blob shadow */
const blob=new THREE.Mesh(new THREE.CircleGeometry(1,24),new THREE.ShaderMaterial({uniforms:{...U,uA:{value:.45}},transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-4,vertexShader:'varying vec2 q;void main(){q=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'uniform vec3 uShade;uniform float uA;varying vec2 q;void main(){float d=length(q);gl_FragColor=vec4(uShade*.35,uA*(1.-smoothstep(.82,.90,d)));}'}));blob.renderOrder=5;scene.add(blob);
/* ribbons left behind: wakes, sled tracks */
const TN=90,trail=[],tg=new THREE.BufferGeometry(),tp=new Float32Array(TN*4*3),ta=new Float32Array(TN*4*4);{const ix=[];for(let i=0;i<TN-1;i++)for(const o of[0,2]){const a=i*4+o;ix.push(a,a+1,a+4,a+1,a+5,a+4)}tg.setIndex(ix);tg.setAttribute('position',new THREE.BufferAttribute(tp,3).setUsage(THREE.DynamicDrawUsage));tg.setAttribute('aC',new THREE.BufferAttribute(ta,4).setUsage(THREE.DynamicDrawUsage));
 const m=new THREE.Mesh(tg,new THREE.ShaderMaterial({uniforms:U,transparent:true,depthWrite:false,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3,vertexShader:'attribute vec4 aC;varying vec4 vC;void main(){vC=aC;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}',fragmentShader:'varying vec4 vC;void main(){gl_FragColor=vec4(vC.rgb,step(.04,vC.a)*vC.a);}'}));m.frustumCulled=false;m.renderOrder=5;scene.add(m)}
/* ================= state ================= */
const S={x:L.HOME.x,z:L.HOME.z,y:0,car:0,craft:0,fame:0,vy:0,yaw:0,speed:0,mode:'foot',air:false,high:0,airT:0,t:0,ph:0,turn:0,bank:0,trick:null,combo:[],cool:0,climb:null,glide:false,vert:null,sF:0,sL:0,vg:0,boosting:false,crank:0,roll:0,dive:0,stoke:0};
const WATER=m=>m==='foil'||m==='ferry'||m==='airboat',FLY=m=>m==='heli',HELD=m=>m==='ride'||m==='rocket'||m==='heli';
/* max speed, boost speed, pull, turn rate, pull of the hill, steepest climb, jump, gravity, how hard it sticks to the ground */
const M={
 ebike:{v:20,b:28,a:8,t:3.0,h:.36,l:1.4,j:11.5,g:23,k:8},
 car:{v:24,b:35,a:10,t:2.0,h:.12,l:1.0,j:13,g:17,k:17},
 truck:{v:19,b:29,a:12,t:2.3,h:.16,l:2.6,j:12,g:19,k:9},
 moto:{v:23,b:33,a:14,t:2.8,h:.28,l:1.8,j:12,g:21,k:6},
 airboat:{v:24,b:38,a:11,t:2.3,h:0,l:0,j:10.5,g:18,k:6},
 heli:{v:32,b:32,a:4,t:1.8,h:0,l:0,j:0,g:20,k:9},
 ride:{v:30,b:36,a:0,t:0,h:0,l:0,j:0,g:20,k:9},
 rocket:{v:30,b:36,a:0,t:0,h:0,l:0,j:0,g:20,k:9},
 ferry:{v:13,b:25,a:5,t:1.0,h:0,l:0,j:9.5,g:12.5,k:6},
 rc:{v:11,b:17,a:11,t:3.6,h:.3,l:1.4,j:11,g:22,k:6},
 foil:{v:17,b:25,a:7,t:2.5,h:0,l:0,j:11.5,g:19,k:6},
 foot:{v:9,b:14,a:30,t:12,h:0,l:1.7,j:11,g:23,k:30},
};
const NAME={ebike:'eMTB',moto:'Dirt bike',car:'Convertible',truck:'Mud truck',ferry:'Pirate ship',rc:'RC car',foil:'eFoil',airboat:'Airboat',heli:'Helicopter',ride:'Roller coaster',rocket:'Rocket',foot:'On foot'};
const segNear=(x,z)=>{let best=99,dx=1,dz=0,st=0,br=null,bi=0;for(const r of L.ROADS){const p=r.p;if(r.bb===undefined){r.bb=[1e9,-1e9,1e9,-1e9];for(const q of p){r.bb[0]=Math.min(r.bb[0],q[0]);r.bb[1]=Math.max(r.bb[1],q[0]);r.bb[2]=Math.min(r.bb[2],q[1]);r.bb[3]=Math.max(r.bb[3],q[1])}}if(x<r.bb[0]-12||x>r.bb[1]+12||z<r.bb[2]-12||z>r.bb[3]+12)continue;for(let i=1;i<p.length;i++){const d=L.segD(x,z,p[i-1],p[i]);if(d<best){best=d;br=r;bi=i;const l=Math.hypot(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1]);dx=(p[i][0]-p[i-1][0])/l;dz=(p[i][1]-p[i-1][1])/l;st=r.st||0}}}return{d:best,dx,dz,st,r:br,i:bi}};
const deckHere=()=>{for(const d of W.DECKS_){const[u,v]=L.deckU(d,S.x,S.z);if(u>0&&u<d.L&&Math.abs(v)<d.hw&&S.y>d.y(u)-1.6&&d.y(u)>ground(S.x,S.z)+.5)return d}return null};
/* the ground decides what you ride */
const rimIn=()=>false;
/* on or beside a clay wave, or in a painted bowl */
const inPipe=(x,z,m=0)=>L.pipeD(x,z)<m;
/* country that rides like a skatepark: nothing is too steep, lips throw you up, and every slope is a landing */
const parkAt=m=>m==='rc';
const onSand=(x,z,m=0)=>(x<-436+m&&z<44||x>485-m&&z<186&&Math.abs(z+196)>44||x>523-m&&z>188)&&!L.beachDrive(x,z)||L.beachDrive(x,z)&&x>482-m;
/* seven metres up with water below: you are on foot, and ready to jump */
function ledge(x,z,y){if(y<7||W.slopeAt(x,z)>1.3)return false;for(const r of S.mode==='foot'?[4,7,10]:[4,7])for(let a=0;a<8;a++){const w=waterY(x+Math.sin(a*.7854)*r,z+Math.cos(a*.7854)*r);if(w!==null&&y-w>6.5)return true}return false}
function pick(x,z,y){const w=waterY(x,z),g=L.gladeD(x,z);if(S.mode==='ferry'&&w!==null)return'ferry';
 const dk=deckHere();if(dk)return dk.k==='dive'?'foot':dk.k==='road'&&(S.mode==='car'||!S.mode)?'car':S.mode==='truck'||S.mode==='foot'?S.mode:'ebike';
 if(S.mode==='airboat'&&w!==null)return'airboat';
 if(g<(S.mode==='airboat'?6:0)&&y<4&&segNear(x,z).d>5)return'airboat';
 if(w!==null&&(S.mode==='foil'||y<w+1.2))return'foil';
 const rd=segNear(x,z),al=Math.abs(-Math.sin(S.yaw)*rd.dx-Math.cos(S.yaw)*rd.dz);
 if((W.topAt(x,z)||ledge(x,z,y))&&rd.d>5.5)return'foot';
 if((L.kivaD(x,z)<(S.mode==='rc'?1.5:-2)||S.mode==='rc'&&L.RCP.D(x,z)<1)&&y<13)return'rc';
 const sl=W.slopeAt(x,z),foot=S.mode==='foot';
 if(L.mudD(x,z)<(S.mode==='truck'?4:-3)&&!(S.mode==='car'&&rd.d<7))return(foot?sl<1.6:sl<4)?'truck':'foot';
 {const u=L.speedU(x,z);if(u>(S.mode==='car'?-40:0)&&u<L.SPEED.w+(S.mode==='car'?3:.5))return'car';if(S.mode==='car'&&L.beachDrive(x,z)&&y<9)return'car'}
 {const td=rd.d<9?L.trailD(x,z):99;if(S.mode==='car'?rd.d<(td<2.5?4.4:8):rd.d<3.4&&al>.75&&td>rd.d+.4)return'car'}
 for(const q of L.WALKS)if(Math.hypot(x-q[0],z-q[1])<q[2]+(foot?2:0)&&rd.d>4.5)return'foot';
 const wh=onSand(x,z,S.mode==='moto'?4:0)?'moto':'ebike';if(inPipe(x,z,3))return wh;
 if(sl>(foot?.85:1.4))return'foot';
 if(foot)for(const q of[2.5,4.5])if(ground(x-Math.sin(S.yaw)*q,z-Math.cos(S.yaw)*q)>y+q*1.5)return'foot';
 return wh}
/* ---- the pirate ship: ride off the end of a pier and you are aboard ---- */
const dockNear=()=>{for(const d of L.DOCKS)if(Math.hypot(S.x-d.x,S.z-d.z)<19)return d;return null};
function boardable(){if(S.mode==='ferry')return false;const f=Math.hypot(S.x-FP.x,S.z-FP.z);if(S.offB){if(f>9.5)S.offB=0;return false}const d=deckHere();if(d&&d.k==='pier'){const[u]=L.deckU(d,S.x,S.z),q=L.DOCKS.find(o=>o.deck===d);if(Math.hypot(FP.x-q.x,FP.z-q.z)>4){Object.assign(FP,{x:q.x,z:q.z,yaw:q.yaw});sfx.whistle()}if(!S.pierT&&u<d.L*.8){S.pierT=1;toast('Ride off the end to climb aboard',1.8)}return u>d.L-2.6}S.pierT=0;return S.mode==='foil'&&f<6.5}
function castOff(){Object.assign(S,{x:FP.x,z:FP.z,yaw:FP.yaw,y:W.waveNow(FP.x,FP.z,S.t),speed:3,vg:0,stick:undefined,turn:0,bank:0,wl:0,offB:0,grd:0});{const q=L.DOCKS.find(o=>Math.hypot(o.x-S.x,o.z-S.z)<6);if(q)S.from_=q.n}setMode('ferry');toast('Your ship now. Boost for full sail',2)}
function dock(d){Object.assign(FP,{x:d.x,z:d.z,yaw:d.yaw});Object.assign(S,{x:d.ex-d.ux*3.4,z:d.ez-d.uz*3.4,yaw:Math.atan2(d.ux,d.uz),speed:5,vg:0,vy:0,air:false,stick:undefined,turn:0,bank:0,offB:1});S.y=W.deckAt(S.x,S.z)??2.3;setMode('ebike');sfx.whistle();toast(d.n.replace(' Pier',''),1.6);if(S.from_&&S.from_!==d.n)stamp('ship');S.from_=d.n}
/* nose her onto a beach and the gangplank goes down */
function beach(){for(let q=0;q<26;q++)for(const o of[0,.5,-.5,1,-1,1.6,-1.6,2.4,-2.4,3.1]){const a=S.yaw+o,x=S.x-Math.sin(a)*q,z=S.z-Math.cos(a)*q;if(waterY(x,z)!==null||W.land(x,z)<.5||W.land(x,z)>9||W.slopeAt(x,z)>1.2)continue;const x2=x-Math.sin(a)*2,z2=z-Math.cos(a)*2,g=W.land(x2,z2)<9&&waterY(x2,z2)===null;let bx=S.x,bz=S.z;for(let k=0;k<40&&W.land(bx,bz)>-1.4;k++){bx+=Math.sin(a);bz+=Math.cos(a)}Object.assign(FP,{x:bx,z:bz,yaw:S.yaw});Object.assign(S,{x:g?x2:x,z:g?z2:z,yaw:a,speed:6,vg:0,air:false,vy:0,stick:undefined,offB:1,grd:0,trick:null});S.y=floorAt(S.x,S.z,S.y+6);S.mode='';setMode(pick(S.x,S.z,S.y));toast('Gangplank down',1.4);return true}return false}
/* ---- the parachute: a weight on long lines. The wing leans into the turn, you swing out wide and take a moment to settle ---- */
const SW={R:7.16,a:0,b:0,av:0,bv:0,w:0,grow:0,away:0,ly:0,
 open(){this.a=0;this.av=rand(-.5,.5);this.b=.55;this.bv=1.2;this.w=0;this.grow=0;this.away=0;S.gw=0},
 step(dt){const n=Math.max(1,Math.ceil(dt/.012)),q=dt/n,hi=S.y-Math.max(floorAt(S.x,S.z,S.y+1),waterY(S.x,S.z)??-99);S.flare=lerp(S.flare||0,hi<7&&!S.boosting?1:0,Math.min(1,dt*3));this.w=S.gw||0;
  const lv=sm(1,9,hi),ta=clamp(Math.atan(S.speed*this.w/9.8)*.78,-1.0,1.0)*lv,tb=(S.boosting?-.34:0)+(S.flare||0)*.26;for(let i=0;i<n;i++){this.av+=((ta-this.a)*6.2-this.av*1.25)*q;this.a+=this.av*q;this.bv+=((tb-this.b)*5.4-this.bv*1.3)*q;this.b+=this.bv*q}this.a=clamp(this.a,-1.35,1.35);this.b=clamp(this.b,-.8,.8);this.ta=ta},
 rest(dt){const k=Math.exp(-dt*9);this.a*=k;this.b*=k;this.av=this.bv=0;S.flare=0;S.gw=0},
 draw(dt){const g=canopy.group;if(S.glide){this.grow=Math.min(1,this.grow+dt*2.1);this.away=.75;const e=1-Math.pow(1-this.grow,3),p=1+.10*Math.sin(this.grow*Math.PI);g.scale.set((.16+.84*e)*p,.55+.45*e,.35+.65*e);/* the wing always gets there a little before you do */g.rotation.set(clamp(-this.bv*.05,-.1,.1)+Math.sin(S.t*2.1)*.012,0,clamp((this.ta-this.a)*.30,-.24,.24))}else if(this.away>0){this.away-=dt;const k=Math.max(0,this.away/.75);g.scale.set(.5+.5*k,Math.max(.02,k*k),.6+.4*k);g.rotation.set((1-k)*.9,0,0)}}};
function setMode(m,quiet){if(S.mode===m&&!quiet)return;const old=S.mode;S.mode=m;S.trick=null;S.turn=0;if(!(WATER(m)&&WATER(old)))trail.length=0;for(const k in rides)rides[k].group.visible=rideOf(m)===k;S.pop=.28;canopy.group.visible=false;wing.group.visible=m==='foil'&&S.craft===2;
 const rc=m==='rc';if(rc!==(me.g.parent===pilot)){me.g.parent.remove(me.g);(rc?pilot:holder).add(me.g)}
 if(rc){const a=S.yaw,qx=S.x+Math.sin(a)*1+Math.cos(a)*6,qz=S.z+Math.cos(a)*1-Math.sin(a)*6;pilot.position.set(qx,floorAt(qx,qz,S.y+1),qz)}pilot.visible=rc;me.g.visible=m!=='car'||open_();if(m!=='airboat')S.vx=S.vz=undefined;if(m!=='foot')S.sky=0;if(!FLY(m))downHeld=false;/* whatever you were doing, you keep doing it at the same speed */if(m==='ferry'&&!quiet)sfx.whistle();
 if(!quiet){toast(NAME[m],1.2);sfx.swap();burst(9,S.x,S.y+.5,S.z,{s:.22,v:4.4,c:0xfff6e0,l:.4})}hudT=0;vrDirty=true}
/* ================= tricks ================= */
const X=[1,0,0],Y=[0,1,0],Z=[0,0,1],CK=[.62,.74,.26],CB=[.84,.32,-.44],DB=[.55,.8,.24];
/* name, points, axis, turns, seconds, pose */
const T={
 ebike:{up:[['Front flip',170,X,-1,.62]],down:[['Backflip',150,X,1,.6]],side:[['Three-sixty',120,Y,1,.52],['Barrel roll',180,Z,1,.6]],any:[['Superman',160,Y,0,.55,'super'],['No hander',110,Y,0,.5,'nohand'],['Tailwhip',190,Y,0,.55,'whip'],['Corked flip',240,CB,1,.66],['Late no hander',210,Y,1,.6,'nohand']]},
 car:{up:[['Hood ornament flip',300,X,-1,.7]],down:[['Backflip',300,X,1,.68]],side:[['Parking lot 360',180,Y,1,.55],['Barrel roll',220,Z,1,.62]],any:[['Corked sedan',360,CB,1,.72],['Double cork, no insurance',520,DB,2,.88]]},
 truck:{up:[['Bumper over bumper',280,X,-1,.85]],down:[['Mud backflip',280,X,1,.82]],side:[['Barrel roll',240,Z,1,.75],['Flat 360',180,Y,1,.7]],any:[['Hog wild cork',380,CB,1,.9]]},
 airboat:{up:[['Swamp front flip',320,X,-1,.85]],down:[['Gator back flip',320,X,1,.82]],side:[['Propeller 360',200,Y,1,.62],['Barrel roll',280,Z,1,.72]],any:[['Corked airboat',420,CB,1,.9],['Sawgrass 720',460,Y,2,1.0]]},
 heli:{up:[],down:[],side:[],any:[]},ride:{up:[],down:[],side:[],any:[]},rocket:{up:[],down:[],side:[],any:[]},
 moto:{up:[['Front flip',220,X,-1,.72]],down:[['Backflip',200,X,1,.7],['Double backflip',420,X,2,1.05]],side:[['Three-sixty',170,Y,1,.62],['Whip',150,Z,.0,.6,'whip']],any:[['Superman seat grab',300,Y,0,.7,'super'],['Heel clicker',220,Y,0,.6,'heel'],['Corked flip',340,CB,1,.8],['Hart attack',360,Y,0,.72,'hart']]},
 ferry:{up:[['Walk the plank front flip',520,X,-1,1.15]],down:[['Full sail backflip',520,X,1,1.15]],side:[['Keel over',560,Z,1,1.1],['Crow’s nest spin',380,Y,1,1.0]],any:[['Corked galleon',680,CB,1,1.25],['Keel over',560,Z,1,1.1]]},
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
function payout(base){if(!S.combo.length)return;const n=S.combo.length,p=Math.round(S.combo.reduce((a,c)=>a+c[1],0)*(1+(n-1)*.5)/10)*10;score(p);const nm=n===1?S.combo[0][0]:n===2?S.combo.map(c=>c[0]).join(' + '):`${n}-trick combo`;banner(nm,'+'+p);ev('combo',{n,p,names:S.combo.map(c=>c[0])});S.combo=[];S.stoke=Math.min(1,S.stoke+.2*n);F.cheer.k=Math.min(1,F.cheer.k+p/900);fame(clamp(p/(620*(1+(S.fame||0)*.55)),.04,1.1)*(F.cheer.n?1.7:1))}
function launch(vy){S.fell=S.y;S.air=true;S.vy=vy;S.airT=0;S.high=0;S.y+=.05;S.grind=null;S.pumped=0;S.loop=0;S.tk=0}
function land(hard){const k=S.trick;S.trick=null;S.queue=0;S.vert=null;if(k){if(k.t/k.dur>.72)endTrick(k);else{S.speed*=.6;toast('Sketchy',.9);sfx.thud();burst(8,S.x,S.y+.4,S.z,{s:.4,c:dustC()})}}
 if(!S.combo.length&&S.airT>1.7)S.combo.push([S.airT>2.8?'Huge air':'Big air',Math.round(S.airT*60)]);if(S.airT>.5)ev('air',{t:S.airT,h:S.high,mode:S.mode});payout()}
const dustC=()=>S.mode==='airboat'?0xeef8f0:WATER(S.mode)?0xf6fbf8:L.mudD(S.x,S.z)<0?0x7a5236:S.y<-.05?0xe6f6f4:({1:0xfff0cc,3:0xe8cfae,4:0xe6d8d0,5:0xc8c4ce,7:0xf0d8b4,8:0xe8cfae})[W.kindAt(S.x,S.z)]||0xd8cc94;
/* ================= input ================= */
const input={x:0,y:0,boost:false},keys={};let joy=null,look=null,camYaw=S.yaw,camPitch=.40,boostHeld=false;
const kx=()=>(keys.KeyD||keys.ArrowRight?1:0)-(keys.KeyA||keys.ArrowLeft?1:0),ky=()=>(keys.KeyS||keys.ArrowDown?1:0)-(keys.KeyW||keys.ArrowUp?1:0);
function doJump(){wake();if(MAP.open){return}if(S.mode==='heli'){bail();return}if(S.mode==='ride'){leaveCoaster();return}if(S.mode==='rocket'){leaveRocket();return}
 if(S.climb){const c=S.climb;if(!c.leap||c.leap>.12){c.leap=0;c.up=(c.up||0)+12;sfx.leap();burst(4,S.x,S.y+.8,S.z,{s:.25,v:2,c:0xe9c9a4})}return}
 if(S.air){if(S.glide){if(!S.trick){S.trick={n:['Canopy spin','Pendulum swing','Corkscrew'][S.gl=((S.gl||0)+1)%3],pts:60,ax:new THREE.Vector3(...(S.gl===1?Y:S.gl===2?X:Z)),turns:S.gl===2?-1:1,dur:1.1,t:0};sfx.trick()}return}doTrick();return}
 const m=M[S.mode];let v=m.j+(S.mode==='foil'?S.speed*.10+clamp((S.wvv||0)*1.1,0,5)+clamp((S.wv||0)-1.4,0,3)*1.6:0)+(S.boosting?2:0);S.jw=S.mode==='foil'?S.wv:0;if(S.mode==='foil'&&S.wv>2.2)toast('Off the top!',.9);launch(Math.max(v,S.vg*.6+v*.85));S.mode==='ferry'?sfx.whistle():sfx.jump();if(WATER(S.mode))burst(S.mode==='ferry'?26:7,S.x,S.y-.3,S.z,{s:.32,v:4,c:0xf6fbf8,l:.45})}
/* a parachute opens from any real height: on foot, or bailing off the bike or the RC car */
const canGlide=()=>S.air&&!S.glide&&!['car','foil','truck','ferry','airboat','heli','ride','rocket'].includes(S.mode)&&!S.vert&&S.y-floorAt(S.x,S.z,S.y)>(S.mode==='foot'?7:14)&&S.airT>.25;
let downHeld=false;function boostTap(){wake();if(HELD(S.mode))return false;if(S.mode==='ferry'&&!S.air&&dockNear()){dock(dockNear());return true}if(S.climb){const c=S.climb;S.climb=null;S.x-=c.ux*1.6;S.z-=c.uz*1.6;S.yaw=Math.atan2(c.ux,c.uz);launch(3.5);S.speed=6;S.cool=1;return true}
 if(S.glide){S.glide=false;S.trick=null;S.vy=-3;toast('Cut away. Tap again for the reserve',1.4);return true}
 if(canGlide()){if(S.mode!=='foot')setMode('foot',true);S.glide=true;S.trick=null;S.vy=Math.max(S.vy,-7);S.speed=Math.max(S.speed,10);SW.open();sfx.chute();toast('Chute open. Boost to dive',1.4);return true}
 return false}
addEventListener('keydown',e=>{keys[e.code]=true;if(e.repeat)return;{if(e.code==='KeyV')FPV.toggle();if(e.code==='KeyC')swapCraft()}if(e.code==='ControlLeft'||e.code==='KeyX')downHeld=true;if(e.code==='Space'){e.preventDefault();doJump()}if(e.code==='ShiftLeft'||e.code==='KeyE'){if(!boostTap())boostHeld=true}if(e.code==='KeyM')MAP.toggle()});
addEventListener('keyup',e=>{keys[e.code]=false;if(e.code==='ControlLeft'||e.code==='KeyX')downHeld=false;if(e.code==='ShiftLeft'||e.code==='KeyE')boostHeld=false});
const el=renderer.domElement;
el.addEventListener('pointerdown',e=>{wake();try{el.setPointerCapture(e.pointerId)}catch(_){}if(!joy&&e.clientX<innerWidth*.56){joy={id:e.pointerId,x:e.clientX,y:e.clientY};$('stick').style.cssText=`display:block;left:${joy.x}px;top:${joy.y}px`}else if(!look)look={id:e.pointerId,x:e.clientX,y:e.clientY,t:S.t}});
el.addEventListener('pointermove',e=>{if(joy&&e.pointerId===joy.id){let dx=(e.clientX-joy.x)/48,dy=(e.clientY-joy.y)/48;const l=Math.hypot(dx,dy);if(l>1){dx/=l;dy/=l}input.x=dx;input.y=dy;$('stick').firstChild.style.transform=`translate(${dx*34}px,${dy*34}px)`}else if(look&&e.pointerId===look.id){camYaw-=(e.clientX-look.x)*.007;camPitch=clamp(camPitch+(e.clientY-look.y)*.004,.10,1.25);look.x=e.clientX;look.y=e.clientY;look.t=S.t;S.stick=undefined}});
const lift=e=>{if(joy&&e.pointerId===joy.id){joy=null;input.x=input.y=0;$('stick').style.display='none';$('stick').firstChild.style.transform=''}if(look&&e.pointerId===look.id)look=null};
el.addEventListener('pointerup',lift);el.addEventListener('pointercancel',lift);el.addEventListener('wheel',e=>{zoomF=clamp(zoomF*(1+e.deltaY*.001),.5,5)},{passive:true});
$('bDown').addEventListener('pointerdown',e=>{e.preventDefault();wake();downHeld=true});for(const n of['pointerup','pointerleave','pointercancel'])$('bDown').addEventListener(n,()=>downHeld=false);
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
 
 S.boosting=boost;if(S.mode==='heli'){heliStep(dt,mag,dh);return}if(S.mode==='ride'){coastStep(dt);return}if(S.mode==='rocket'){rocketMode(dt);return}
 S.stoke=Math.max(0,S.stoke-dt*.05);
 const top=S.boosting?cfg.b:cfg.v;let fx=-Math.sin(S.yaw),fz=-Math.cos(S.yaw);
 /* the car follows the road if you roughly agree with it */
 if(S.mode==='car'&&!S.air&&mag>.12&&!deckHere()){const q=segNear(S.x,S.z);if(q.r&&!q.st&&q.d<9){const P=q.r.p,k=-Math.sin(head)*q.dx-Math.cos(head)*q.dz>=0?1:-1;let left=5+S.speed*.34,i=k>0?q.i:q.i-1,px=S.x,pz=S.z;while(P[i]&&left>0){const l=Math.hypot(P[i][0]-px,P[i][1]-pz);left-=l;px=P[i][0];pz=P[i][1];i+=k}const want=Math.atan2(-(px-S.x),-(pz-S.z)),off=wrap(want-S.yaw);if(P[i]&&Math.abs(wrap(want-head))<1.5){S.yaw+=clamp(off*4,-3,3)*dt;dh=off*.3;S.speed-=Math.max(0,S.speed-15)*clamp(Math.abs(off)-.12,0,1)*8*dt}}}
  if(S.air){airStep(dt,mag,dh,top,cfg);return}
 if(S.mode==='airboat'){swampStep(dt,mag,dh,cfg);return}
 /* ---- on the ground or the water ---- */
 if(WATER(S.mode)){const mx=cfg.t;
  let tr=mag>.12?clamp(dh*2.6,-mx,mx):0;S.turn=lerp(S.turn,tr,Math.min(1,dt*(S.mode==='ferry'?1.6:3.6)));S.yaw+=S.turn*dt*(S.mode==='ferry'?Math.min(1,.35+S.speed/9):1);const ferry=S.mode==='ferry',want=(mag>.12?Math.max(.5,mag):S.speed>3?(ferry?.25:.4):0)*top;S.speed=lerp(S.speed,want,Math.min(1,dt*(S.speed<want?(ferry?.55:cfg.a/9):S.speed>cfg.b*1.05?.2:.6)));
  /* out at the north edge the wind just brings you round */
  let nx=S.x+fx*S.speed*dt,nz=S.z+fz*S.speed*dt;const lv0=waterY(S.x,S.z)??S.wl??0;
  if(ferry){/* she draws a metre and is twenty five long: feel ahead of the bow */const bx=nx+fx*11,bz=nz+fz*11,dry=waterY(bx,bz)===null||W.land(bx,bz)>-.7||waterY(nx+fx*5,nz+fz*5)===null;
   if(dry){S.grd=(S.grd||0)+dt*(mag>.3?1:0);S.speed=Math.min(S.speed,2.2);const l=waterY(nx+Math.cos(S.yaw)*-9+fx*8,nz+Math.sin(S.yaw)*9+fz*8)!==null;if(mag>.3&&S.grd<.9)S.yaw+=(l?.5:-.5)*dt;if(waterY(nx+fx*7,nz+fz*7)===null){nx=S.x;nz=S.z;S.speed=0}if(S.grd>1.15){S.grd=0;if(beach())return}}else S.grd=Math.max(0,(S.grd||0)-dt*2)}
  else if(waterY(nx,nz)===null&&W.land(nx,nz)>lv0+2.2){S.speed*=-.25;nx=S.x;nz=S.z;S.yaw+=dh>0?.05:-.05}
  [nx,nz]=W.bump(nx,nz,ferry?2.6:.8,S.y);S.x=nx;S.z=nz;edge();const wy=waterY(S.x,S.z);if(wy===null){if(ferry){S.x-=fx*2;S.z-=fz*2;if(waterY(S.x,S.z)===null)beach();return}S.y=Math.max(S.y,floorAt(S.x,S.z,S.y+2));auto();return}S.wl=wy;S.roll+=S.speed*dt;
  if(ferry){const A=(x,z)=>W.waveNow(x,z,S.t),h=(A(S.x,S.z)*2+A(S.x+fx*7,S.z+fz*7)+A(S.x-fx*7,S.z-fz*7))/4,sl=(A(S.x+fx*8,S.z+fz*8)-A(S.x-fx*3,S.z-fz*3))/11;S.wv=h;S.y=lerp(S.y,h-.2,1-Math.exp(-dt*6));
   /* full steam up the back of a swell and even a steamboat leaves the water */
   if(S.cool<=0&&S.speed>14&&h>1.7&&S.psl>.05&&sl<=.05){launch(4.5+S.speed*.24+h*.8);S.cool=.8;sfx.whistle();sfx.splash(1);toast('Off the swell!',.9);burst(18,S.x+fx*9,S.y+.3,S.z+fz*9,{s:.9,v:7,c:0xf6fbf8,l:.8})}S.psl=sl;S.bank=lerp(S.bank,clamp(S.turn*-.07,-.10,.10),Math.min(1,dt*2));S.vg=0;return}
  /* the foil holds its height and the water moves underneath */
  if(waveRide(dt))return;if(S.fy===undefined){S.fy=S.y-wy;S.fv=0}const tg=S.craft===1||S.craft===3?.03+.10*sm(4,16,S.speed):lerp(.30,1.25,sm(.5,3.5,S.speed)),n=Math.max(1,Math.ceil(dt/.009)),q=dt/n;for(let i=0;i<n;i++){S.fv+=((tg-S.fy)*9-S.fv*6)*q;S.fy+=S.fv*q}{const wv=W.waveNow(S.x,S.z,S.t);if(S.wv===undefined)S.wv=wv;const o=S.wv;S.wv=lerp(S.wv,wv,Math.min(1,dt*(S.craft===3?6:12)));S.wvv=lerp(S.wvv||0,(S.wv-o)/Math.max(dt,.004),Math.min(1,dt*12))}S.y=wy+S.fy+S.wv;
  {surf.at(S.x,S.z);const v=pop(S,dt,surf.k,S.wvv,S.wv,surf.H*.45*swell.k);if(v){launch(v);S.cool=.6;sfx.jump();sfx.splash(.4);toast('Off the set!',.9);burst(12,S.x-fx*1.4,S.y-.4,S.z-fz*1.4,{s:.4,v:5,c:0xf6fbf8,l:.6});return}}
  S.bank=lerp(S.bank,clamp(S.turn*.26*Math.min(1,S.speed/8),-.75,.75),Math.min(1,dt*6));S.vg=0;auto();return}
 /* slopes under you, along the way you point and across */
 const e=S.mode==='rc'?.5:S.mode==='car'?1.8:S.mode==='truck'?1.5:.9,hf=floorAt(S.x+fx*e,S.z+fz*e,S.y+1.5),hb=floorAt(S.x-fx*e,S.z-fz*e,S.y+1.5),rx=Math.cos(S.yaw),rz=-Math.sin(S.yaw),hr=floorAt(S.x+rx*e,S.z+rz*e,S.y+1.5),hl=floorAt(S.x-rx*e,S.z-rz*e,S.y+1.5);
 const foot=S.mode==='foot',pipe=inPipe(S.x,S.z,2),pk=parkAt(S.mode,S.x,S.z);let sF=(hf-hb)/(2*e),sL=(hr-hl)/(2*e);S.sF=sF;S.sL=sL;
 const cs=1/Math.sqrt(1+sF*sF);
 if(foot){S.yaw+=clamp(dh,-cfg.t*dt,cfg.t*dt);S.speed=lerp(S.speed,mag*top*(sF>.6?.7:1),Math.min(1,dt*8))}
 else{const lim=cfg.t*(S.mode==='car'?lerp(1.2,.7,sm(8,30,S.speed)):1);if(mag>.12){const r=clamp(dh*3.4,-lim,lim)*Math.min(1,.35+S.speed/7);S.turn=lerp(S.turn,r,Math.min(1,dt*7));S.yaw+=S.turn*dt}else S.turn=lerp(S.turn,0,dt*8);
  const want=mag*top*(Math.abs(dh)>2.1&&S.speed>6?.35:1);if(S.speed<want)S.speed+=Math.min(want-S.speed,cfg.a*(S.boosting?1.6:1)*dt);else S.speed-=(S.speed-want)*dt*(mag>.12?(S.speed>cfg.b*1.03?.13:.55):S.speed>cfg.b*1.03?.3:1.3);S.speed-=(pipe||pk?.12:cfg.h)*cfg.g*sF*cs*dt;if(S.speed<0)S.speed=mag>.1?1.2:0;if((pipe||pk&&Math.abs(sF)>.3)&&mag>.3&&S.speed<9)S.speed+=(S.mode==='rc'?22:16)*dt;if(pk&&mag<=.3&&S.speed<1.5&&sF>.7){S.yaw+=Math.PI;S.speed=4}S.bank=lerp(S.bank,clamp(S.turn*(S.mode==='car'||S.mode==='truck'?-.05:S.mode==='rc'?-.06:.20)*Math.min(1,S.speed/9),-.6,.6),Math.min(1,dt*8))}
 fx=-Math.sin(S.yaw);fz=-Math.cos(S.yaw);const run=S.speed*(S.mode==='truck'?Math.max(cs,.62):cs)*dt;let nx=S.x+fx*run,nz=S.z+fz*run,hit;if(S.slide){nx+=S.slide[0]*6*dt;nz+=S.slide[1]*6*dt;if((S.slide[2]-=dt)<0)S.slide=null}[nx,nz,hit]=W.bump(nx,nz,S.mode==='car'||S.mode==='truck'?1.5:.55,S.y+.3);if(hit&&S.mode==='rc'&&S.speed>4&&-(fx*hit[0]+fz*hit[1])>.35){launch(15);S.hop=.6;S.over=.8;sfx.jump();return}if(hit&&S.speed>7){const b=-(fx*hit[0]+fz*hit[1]);if(b>.5){S.speed*=.35;sfx.thud();F.ev.go('bonk')}}
 let h=floorAt(nx,nz,S.y+(foot?.9:.6));const w=waterY(nx,nz);
 if(!pipe&&!pk&&run>1e-4){const up=(h-S.y)/run,lim=cfg.l*(S.boosting?1.35:1);if(up>lim&&w===null){if(foot&&S.cool<=0&&tryClimb(nx,nz,fx,fz,mag))return;const hx=(floorAt(nx,S.z,S.y+.6)-S.y)/(Math.abs(nx-S.x)+1e-4),hz=(floorAt(S.x,nz,S.y+.6)-S.y)/(Math.abs(nz-S.z)+1e-4);if(hx<=lim)nz=S.z;else if(hz<=lim)nx=S.x;else{nx=S.x;nz=S.z;S.speed*=.4}h=floorAt(nx,nz,S.y+.6)}}
 const px=S.x,pz=S.z;S.x=nx;S.z=nz;edge();
 if(w!==null&&h<w){const wy=W.waveNow(nx,nz,S.t);if(S.y>wy+1.4){launch(Math.min(S.vg,8));return}S.y=wy;setMode('foil');S.fy=S.wv=undefined;S.speed=Math.max(S.speed,11);burst(6,S.x-fx*1.6,wy+.1,S.z-fz*1.6,{s:.28,v:3.2,c:0xf6fbf8,l:.4});return}
 const vg=(h-S.y)/Math.max(dt,.004);
 /* any lip in the skateparks */
 if(S.mode==='rc'&&S.speed>4){/* the quarter pipes round the rim: straight up, turn, and back in */const q=L.RCP.at(S.x,S.z),ca=q?fx*q.nx+fz*q.nz:0;if(q&&ca>.22&&q.v>q.R*.82&&q.v<q.R+1.4&&q.e>.9){const tx=-q.nz,tz=q.nx,vy=clamp(S.speed*ca*1.02,9,22);S.vert={ux:q.nx,uz:q.nz,tx,tz,vt:clamp(S.speed*(fx*tx+fz*tz)*.8,-9,9),y0:S.y,yaw:S.yaw,T:2*vy/cfg.g,free:1};S.x-=q.nx*.5;S.z-=q.nz*.5;launch(vy);S.vert.t=0;sfx.lip();return}}
 if(pk&&S.speed>5&&S.psF>.75&&S.vg-vg>cfg.k*.6){const c=1/Math.sqrt(1+S.psF*S.psF),up=S.speed*S.psF*c,[gx,gz]=gradB(px,pz,fx,fz),s=Math.hypot(gx,gz)||1,ux=gx/s,uz=gz/s,ca=fx*ux+fz*uz;let deck=0;for(const q of[2.5,5])if(Math.abs(floorAt(S.x+ux*q,S.z+uz*q,h+2)-h)<2)deck++;
  const vy=clamp(up*(S.mode==='rc'?1.45:1.12),S.mode==='rc'?9:10,26);
  /* a flat deck behind the lip: go up, turn, and drop back in. Boost carries you onto the deck instead. A ridge: sail over and land down the far side */
  if(deck===2&&!S.boosting&&ca>.35&&S.psF>1.2){S.x=px;S.z=pz;S.vert={ux,uz,tx:-uz,tz:ux,vt:clamp(S.speed*(fx*-uz+fz*ux)*.8,-9,9),y0:S.y,yaw:S.yaw,T:2*vy/cfg.g,free:1};S.x-=ux*.6;S.z-=uz*.6;launch(vy);S.vert.t=0;S.pipeK='park';sfx.lip();return}
  S.y=Math.max(S.y,h);S.speed=Math.max(S.speed*c,S.boosting?9:4.5);launch(vy);sfx.lip();return}
 /* does the ground fall away faster than you do */
 /* wave rock: at the lip you go straight up, swing round the curve and come back down it, facing the way you came */
 if(S.mode!=='foot'&&S.mode!=='foil'&&S.speed>5)for(const b of L.BOWLS){const dx=S.x-b[0],dz=S.z-b[1],d=Math.hypot(dx,dz);if(d<b[2]*.70||d>b[2]+1.5||S.y<b[4]+b[3]*.50)continue;const ux=dx/d,uz=dz/d,ca=fx*ux+fz*uz;const oh=Math.atan2(-ux,-uz);if(ca<.3||Math.abs(wrap(oh-b[5]))<9/b[2]||Math.abs(wrap(oh-b[7]))<9/b[2])continue;
  /* boost clears the rim. So does asking for the same way out three times */
  S.outN=S.t-(S.outT||-99)<7&&Math.abs(wrap(oh-S.outH))<.9?S.outN+1:0;S.outT=S.t;S.outH=oh;if(S.boosting||S.outN>=2){S.outN=0;S.speed=Math.max(11,S.speed*.7);launch(13.5);S.hop=1;S.cool=.4;sfx.lip();toast('Over the rim',.9);return}
  /* a bowl is the same thing inside out: up over the lip, round, and back down the stripes */
  const tx=-uz,tz=ux,vt=clamp(S.speed*(fx*tx+fz*tz)*.5,-7,7),vy=clamp(S.speed*ca*.95,10,23);S.vert={ux,uz,tx,tz,vt,y0:S.y,yaw:S.yaw,T:2*vy/cfg.g,c:b,sg:-1,r:Math.min(d-.5,b[2]-1.2)};S.x-=ux*.5;S.z-=uz*.5;launch(vy);S.vert.t=0;S.pipeK='bowl';sfx.lip();return}
 if(S.mode!=='foot'&&S.mode!=='foil'&&S.speed>5)for(const q of L.WAVES){const dx=q[0]-S.x,dz=q[1]-S.z,d=Math.hypot(dx,dz);q.top=q.top??W.land(q[0],q[1]);if(d>q[2]*.35||d<.3||S.y<q.top-q[3]*.6||S.y>q.top+6)continue;const ux=dx/d,uz=dz/d,ca=fx*ux+fz*uz;if(ca<.3)continue;
  const tx=-uz,tz=ux,vt=clamp(S.speed*(fx*tx+fz*tz)*.5,-7,7),vy=clamp(S.speed*ca*.95,10,24);S.vert={ux,uz,tx,tz,vt,y0:S.y,yaw:S.yaw,T:2*vy/cfg.g,c:q,r:d+.5};S.x-=ux*.5;S.z-=uz*.5;launch(vy);S.vert.t=0;S.pipeK='rock';sfx.lip();return}
 /* humps: cross the top from any side and you fly */
 if(S.mode!=='foot'&&S.mode!=='foil'&&S.mode!=='car'&&S.speed>6)for(const q of L.HUMPS){if(Math.hypot(q[0]-S.x,q[1]-S.z)>q[2]*.6)continue;if((q[0]-px)*fx+(q[1]-pz)*fz>0&&(q[0]-S.x)*fx+(q[1]-S.z)*fz<=0){const vy=clamp(S.speed*(S.mode==='rc'?.56:S.mode==='truck'?.52:S.mode==='moto'?.52:.48),5,S.mode==='moto'?15:13);if(vy>6)sfx.jump();launch(vy);return}}
 if(S.vg-vg>cfg.k&&S.speed>(foot?2:4)||(!(pk||pipe)||S.vg>-3)&&(S.y-h>1.1||S.speed>2&&(S.y-h)/Math.max(run,.02)>(foot?1.6:2.4))){let vy=clamp(Math.min(S.vg,S.speed*.8),foot?-2:-6,30);
  if(S.mode!=='foot'&&vy>3)sfx.jump();launch(vy);return}
 if(unjam(dt,mag,head,px,pz,run,hit))return;
 S.vg=vg>0?vg:lerp(S.vg,vg,.5);S.psF=sF;S.y=h;if(foot)S.ph+=S.speed*dt*1.05;S.roll+=S.speed*dt;S.crank+=S.speed*dt*.55;S.stride=(S.stride||0)+S.speed*dt*.62;
 
 if(S.mode==='truck'&&S.speed>3&&Math.random()<dt*(3+S.speed*.5))puff(S.x-fx*1.8+rand(-1,1),S.y+.2,S.z-fz*1.8+rand(-1,1),{s:.42,v:1.4,up:1,c:dustC(),l:.8,vx:-fx*2,vz:-fz*2});
 if(S.mode==='truck'&&L.mudD(S.x,S.z)<0&&S.y<2.2&&S.speed>4&&Math.random()<dt*30)puff(S.x-fx*2+rand(-1.2,1.2),S.y+.3,S.z-fz*2+rand(-1.2,1.2),{s:.42,v:3.6,up:1.7,c:0x5f3f28,l:.8,vx:-fx*4,vz:-fz*4});if(S.mode==='moto'&&S.speed>6&&Math.random()<dt*26)puff(S.x-fx,S.y+.15,S.z-fz,{s:.3,v:2,up:1.3,c:dustC(),l:.6,vx:-fx*S.speed*.25,vz:-fz*S.speed*.25});
 if(S.y<-.04&&S.speed>2&&Math.random()<dt*S.speed*3)puff(S.x+rand(-.4,.4),.05,S.z+rand(-.4,.4),{s:.2,v:1.8,up:1.6,c:0xf2faf8,l:.4,vx:fx*2,vz:fz*2});
 if(S.speed>9&&!['foot','car','truck','moto'].includes(S.mode)&&S.y>0){const k=W.kindAt(S.x,S.z);if(k!==7&&k!==3)if(Math.random()<dt*15)puff(S.x-fx,S.y+.15,S.z-fz,{s:.24,v:2.2,c:dustC(),l:.5,vx:-fx*S.speed*.2,vz:-fz*S.speed*.2})}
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
const edge=()=>W.area.hold(S,wrap);
function auto(){if(S.air||S.climb||S.grind||HELD(S.mode))return;if(boardable()){castOff();return}
 if(!WATER(S.mode)&&S.mode!=='rc')for(const p of W.PADS){const d=Math.hypot(p.x-S.x,p.z-S.z);if(S.padOut===p){if(d>8)S.padOut=null}else if(d<3.8&&Math.abs(S.y-p.y)<2){board(p);return}}
 if(S.mode==='foot'&&!((S.coT||0)>S.t)){for(let i=0;i<F.trains.length;i++){const c=F.trains[i].c;if(Math.abs(c.st[0]-S.x)<8.5&&Math.abs(c.st[1]-S.z)<5.4&&S.y<7){boardCoaster(i);return}}if(F.rocket.st==='pad'&&Math.hypot(L.ROCKET.x-11-S.x,L.ROCKET.z-S.z)<4.2){boardRocket();return}}
const m=pick(S.x,S.z,S.y);if(m!==S.mode){if(m==='foil')S.fy=S.wv=undefined;setMode(m)}}
/* ---- the airboat: it slides. The stick points the nose, the propeller pushes, and the hull goes where it was already going ---- */
function swampStep(dt,mag,dh,cfg){if(S.vx===undefined||S.airW){S.vx=-Math.sin(S.yaw)*S.speed;S.vz=-Math.cos(S.yaw)*S.speed;S.airW=0}
 S.turn=lerp(S.turn,mag>.12?clamp(dh*2.8,-cfg.t,cfg.t):0,Math.min(1,dt*4));S.yaw+=S.turn*dt;const fx=-Math.sin(S.yaw),fz=-Math.cos(S.yaw),thr=mag>.12?Math.max(.35,mag):0;S.thr=lerp(S.thr||0,thr*(S.boosting?1:.7),Math.min(1,dt*4));
 let f=S.vx*fx+S.vz*fz,l=S.vx*-fz+S.vz*fx;const top=S.boosting?cfg.b:cfg.v,dry=W.land(S.x,S.z)>.35;f+=thr*cfg.a*(S.boosting?1.5:1)*Math.max(0,1-f/top)*dt*1.9;f*=Math.exp(-dt*(thr?.10:.55)*(dry?2.6:1));l*=Math.exp(-dt*(dry?3.4:1.35));S.vx=fx*f-fz*l;S.vz=fz*f+fx*l;S.speed=Math.hypot(S.vx,S.vz);S.slip=l;
 let nx=S.x+S.vx*dt,nz=S.z+S.vz*dt,hit;[nx,nz,hit]=W.bump(nx,nz,1.3,S.y+.2);if(hit){const b=S.vx*hit[0]+S.vz*hit[1];if(b<0){S.vx-=1.5*b*hit[0];S.vz-=1.5*b*hit[1];if(b<-7){sfx.thud();burst(8,S.x,S.y+1,S.z,{s:.3,v:4,c:0x8fae5a})}}}
 const h=floorAt(nx,nz,S.y+1.6),wn=waterY(nx,nz),rh=L.rampH(nx,nz),sf=(rh>0?Math.max(rh,h,0):wn!==null&&h<wn+.01?W.waveNow(nx,nz,S.t):Math.max(h,0))+.03,run=Math.max(.02,S.speed*dt);if(sf-S.y>1.6*run+.5){S.vx*=-.35;S.vz*=-.35;return}
 S.x=nx;S.z=nz;edge();const vg=(sf-S.y)/Math.max(dt,.004);if((S.vg||0)-vg>5.5&&S.speed>13){const v=clamp(Math.max(S.vg,S.speed*.30),5,15);S.airW=1;S.vx=undefined;launch(v);sfx.jump();burst(12,S.x,S.y+.3,S.z,{s:.4,v:5,c:0xeef8f0});return}S.vg=vg>0?Math.max(vg,(S.vg||0)-dt*40):lerp(S.vg||0,vg,.5);S.y=lerp(S.y,sf,1-Math.exp(-dt*18));if(S.y<sf-.25)S.y=sf-.25;
 S.bank=lerp(S.bank,clamp(l*-.022+S.turn*.05,-.35,.35),Math.min(1,dt*5));S.roll+=S.speed*dt;
 if(S.speed>5&&h<0){if(Math.random()<dt*(10+Math.abs(l)*3))puff(S.x-fx*2.2-fz*Math.sign(l||1)*-1.1,.2,S.z-fz*2.2+fx*Math.sign(l||1)*-1.1,{s:.4,v:2+Math.abs(l)*.3,up:1.4,c:0xeef8f0,l:.6,vx:-S.vx*.1,vz:-S.vz*.1})}else if(S.speed>5&&Math.random()<dt*14)puff(S.x-fx*2.4,S.y+.3,S.z-fz*2.4,{s:.35,v:2.4,c:0x9cab50,l:.6});
 const m=pick(S.x,S.z,S.y);if(m!=='airboat'){S.vx=S.vz=undefined;S.yaw=Math.atan2(-(fx*f-fz*l),-(fz*f+fx*l));if(m==='foil')S.fy=S.wv=undefined;setMode(m)}else auto()}
/* ---- what a breaking wave does to a board ---- */
function waveRide(dt){const w=W.breaker(S.x,S.z,S.t);S.pocket=0;if(!w||S.mode!=='foil'){tubeOut();S.ws=undefined;return false}
 const s=w.s,A=w.A,b=w.b,e=w.e;
 /* on the face it carries you in with it; you only have to steer along the line */
 if(A>.9&&s>-9&&s<2.2&&b>-1){const k=sm(-9,-2.5,s)*sm(2.2,.4,s)*sm(-1,-.2,b);S.x-=e*BK.C*k*.94*dt;S.pocket=k;S.speed+=k*A*.55*dt*(S.speed<30?1:0)}
 const Rx=1.36*A,p=sm(.02,.5,b)*(1-sm(.9,1.15,b)),y=S.y-(S.fy||0);if(A>1.7&&b>.10&&b<.95&&s<-.35&&s>-Rx*p*1.02){if(!(S.tube>0)){S.tube=0;S.tb=0}S.tube+=dt;S.tout=.5;S.speed=Math.max(S.speed,13);if(Math.random()<dt*16)puff(S.x+e*rand(1,3),rand(.6,A),S.z+rand(-2,2),{s:.3,v:1.5,up:.4,c:0xf6fbf8,l:.5,vx:-e*7});if(S.tube>.55&&!S.tb){S.tb=1;toast('In the barrel',1);sfx.whoosh()}}
 else if((S.tout=(S.tout||0)-dt)<0)tubeOut();
 /* caught by the white water: it only bounces you toward the beach */
 if(b>.72&&s>-3.4&&s<4&&A>.7){S.x-=e*BK.C*.9*dt;S.fv=Math.max(S.fv||0,1.2);if(Math.random()<dt*30)puff(S.x+rand(-1.5,1.5),S.y+rand(0,1),S.z+rand(-1.5,1.5),{s:.6,v:3,up:1.6,c:0xf8fcfa,l:.6});if(s>-2.6&&s<1.5&&(S.wk||0)<S.t&&A>1.2){S.wk=S.t+2.5;sfx.splash(.8);toast(['Worked','Soup','Rag doll'][Math.random()*3|0],.8);S.speed*=.75}}
 /* up the face and out over the top */
 const go=S.ws!==undefined&&S.ws<-.1&&s>=-.1&&s<3&&S.wn===w.n;S.ws=s;S.wn=w.n;const sea_=(-Math.sin(S.yaw))*e;if(go&&A>1.5&&S.speed>8&&sea_>.05&&S.cool<=0){tubeOut();launch(clamp(4.5+A*1.7+S.speed*.13+(S.boosting?2:0),7,18));S.cool=.6;S.lip=1;sfx.lip();sfx.splash(.5);toast('Off the lip!',.9);burst(16,S.x,S.y,S.z,{s:.4,v:6,up:1.4,c:0xf6fbf8,l:.7});return true}return false}
function tubeOut(){if(S.tube>.55){const T=S.tube;S.combo.push([T>2.5?'Deep barrel':'Barrel',Math.round(200+T*260)]);payout();sfx.top();stamp('barrel');F.cheer.k=Math.min(1,F.cheer.k+.5);fame(.5);if(T>1)toast(T.toFixed(1)+' seconds in there',1.6)}S.tube=0}
/* ---- the helicopter ---- */
function board(p){S.pad=p;S.trick=null;S.combo=[];S.glide=false;S.x=p.x;S.z=p.z;setMode('heli');S.y=p.y;S.speed=0;S.vy=0;S.lift=0;S.sky=0;S.hAlt=0;if(!S.flew){S.flew=1;toast(XR.on?'Trigger up, grip down, A jumps out':'Up climbs, Down sinks',3.4)}sfx.chute()}
const under=()=>Math.max(floorAt(S.x,S.z,S.y+1),waterY(S.x,S.z)??-99);
function heliStep(dt,mag,dh){S.lift=Math.min(1,(S.lift||0)+dt*.8);const up=boostHeld||input.boost,dn=downHeld||input.down,w0=waterY(S.x,S.z),fl=Math.max(floorAt(S.x,S.z,S.y+1),w0===null?-99:w0+1.2),h=S.y-fl,grounded=h<.12&&!up;
 S.boosting=up;const vyT=up?17*S.lift:dn?-19:h<4&&mag<.12?-3.5:0;S.vy=lerp(S.vy,vyT,Math.min(1,dt*2.6));
 if(S.fpv){/* from the seat: left and right turn her, up flies forward */const sx=clamp(input.x+kx(),-1,1),sy=clamp(input.y+ky(),-1,1);S.turn=lerp(S.turn,grounded?0:-sx*1.35,Math.min(1,dt*3));S.yaw+=S.turn*dt;S.speed=lerp(S.speed,grounded?0:clamp(-sy,-.4,1)*M.heli.v,Math.min(1,dt*1.1))}
 else if(mag>.12&&!grounded){const q=clamp(dh*2.2,-1.8,1.8);S.turn=lerp(S.turn,q,Math.min(1,dt*3));S.yaw+=S.turn*dt}else S.turn=lerp(S.turn,0,dt*3);if(!S.fpv)S.speed=lerp(S.speed,grounded?0:mag*M.heli.v*(Math.abs(dh)>1.8?.4:1),Math.min(1,dt*1.1));
 const fx=-Math.sin(S.yaw),fz=-Math.cos(S.yaw);let nx=S.x+fx*S.speed*dt,nz=S.z+fz*S.speed*dt,hit;[nx,nz,hit]=W.bump(nx,nz,2.4,S.y+.4);if(hit)S.speed*=.9;const g=Math.max(floorAt(nx,nz,S.y+1),waterY(nx,nz)??-99);if(g>S.y+1.6){nx=S.x;nz=S.z;S.speed*=.7;S.vy=Math.max(S.vy,6)}
 S.x=nx;S.z=nz;edge();S.y=clamp(S.y+S.vy*dt,Math.max(floorAt(S.x,S.z,S.y+1),(waterY(S.x,S.z)??-99)+1),270);if(S.y>=269&&up)toast('That is as high as she goes',1);S.bank=lerp(S.bank,clamp(S.turn*.22*Math.min(1,S.speed/14),-.4,.4),dt*4);S.vg=0;S.high=0;S.hAlt=h;
 for(const p of W.PADS)if(p!==S.pad&&h<.5&&Math.hypot(p.x-S.x,p.z-S.z)<6){S.pad=p;ev('pad',p)}
 if(h<9&&h>.3&&Math.random()<dt*26){const a=Math.random()*6.283,q=3+Math.random()*2;puff(S.x+Math.cos(a)*q,fl+.2,S.z+Math.sin(a)*q,{s:.3,v:.6,vx:Math.cos(a)*6,vz:Math.sin(a)*6,c:w0!==null?0xf6fbf8:dustC(),l:.6})}}
function bail(){const h=S.y-under();let near_=null;for(const p of W.PADS)if(Math.hypot(p.x-S.x,p.z-S.z)<7)near_=p;S.padOut=near_;const v=S.speed,vy=S.vy;
 if(h<1.6){S.pad=null;S.x+=Math.cos(S.yaw)*5.2;S.z-=Math.sin(S.yaw)*5.2;edge();S.y=floorAt(S.x,S.z,S.y+1);S.speed=0;S.mode='foot';setMode(pick(S.x,S.z,S.y));return}
 S.pad=null;fling(S.y-1.2,Math.min(0,vy)-1,Math.max(3,v*.8),h>24?'Freefall! Tap Chute when you like':'')}
function fling(y,vy,v,say){setMode('foot',true);S.stick=undefined;S.y=y;S.vx=undefined;launch(vy);S.speed=v;S.cool=.4;if(say){S.sky=1;toast(say,1.8);sfx.whoosh()}}
/* ---- on the rails ---- */
function boardCoaster(i){const T=F.trains[i];T.taken=1;S.co=i;S.cs=T.st;S.cv=6;S.cgo=0;S.cup=0;S.trick=null;S.combo=[];S.glide=false;S.air=false;S.vert=null;setMode('ride');toast('Boost for more. Jump gets you out',2.4);sfx.chute();S.stick=undefined;camYaw=S.yaw;camInit=false}
function coastStep(dt){const T=F.trains[S.co],c=T.c;S.boosting=boostHeld||input.boost;S.cv=F.coastV(c,S.cs,S.cv,dt,S.boosting);const o=S.cs;S.cs+=S.cv*dt;S.cgo+=S.cv*dt;const q=L.coastAt(c,S.cs);S.cq=q;T.s=S.cs%c.L;S.x=q.p[0];S.y=q.p[1];S.z=q.p[2];S.speed=S.cv;S.vy=S.cv*q.t[1];if(Math.hypot(q.t[0],q.t[2])>.35&&q.u[1]>0)S.yaw+=wrap(Math.atan2(-q.t[0],-q.t[2])-S.yaw)*Math.min(1,dt*7);S.turn=0;S.bank=0;S.high=0;
 if(q.u[1]<-.35&&!S.cup){S.cup=1;S.combo.push(['Upside down',250]);sfx.tick(S.combo.length);toast('Upside down',.8)}else if(q.u[1]>.4)S.cup=0;
 if(c.gi){const i=q.i,a=Math.min(...c.gi),b=Math.max(...c.gi),in_=i>=a&&i<b;if(in_&&!S.cgap){S.cgap=1;toast('Hold on!',1);sfx.whoosh();F.cheer.k=1}else if(!in_&&S.cgap){S.cgap=0;S.combo.push(['Jumped the gap',600]);sfx.land();burst(12,S.x,S.y,S.z,{s:.2,v:5,c:0xffd76a,l:.4,e:1})}}
 if(q.t[1]<-.45&&!S.cdr){S.cdr=1;if(S.cv>9)F.ev.go('scream')}else if(q.t[1]>0)S.cdr=0;
 if((S.ck=(S.ck||0)-S.cv*dt)<0){S.ck=q.t[1]>.1&&S.cv<15?1.1:3.2;sfx.clack(q.t[1]>.1&&S.cv<15?1:.5)}
 if(S.cgo>=c.L-2){S.combo.push([c.n,700]);T.taken=0;T.s=T.st;T.wait=12;T.v=0;S.coT=S.t+3;setMode('foot',true);S.x=c.st[0];S.z=c.st[1]+7.4;S.y=floorAt(S.x,S.z,9);S.yaw=3.14;S.speed=0;S.vy=0;S.stick=undefined;payout();stamp(S.co?'steel':'wood');F.cheer.k=1;camInit=false}}
function leaveCoaster(){const T=F.trains[S.co],q=S.cq;T.taken=0;T.v=S.cv;T.wait=0;S.coT=S.t+4;const h=S.y-under();S.offC=1;fling(S.y+q.u[1]*1.2,Math.max(0,S.vy)*.7+7.5,Math.min(24,S.cv*.9),h>12?'Out you go. Tap Chute':'')}
/* ---- the rocket ---- */
function boardRocket(){F.rocket.ride=1;F.countdown();S.trick=null;S.combo=[];S.glide=false;S.air=false;S.speed=0;S.yaw=3.1416;setMode('rocket');toast('Hold on tight',2);camInit=false;S.stick=undefined}
function rocketMode(dt){const r=F.rocket;S.x=r.x;S.z=r.z+1.55;S.y=r.y+13.2;S.vy=r.st==='fly'?r.v:0;S.speed=0;S.turn=0;S.bank=0;if(S.y>150&&!S.rk){S.rk=1;toast('Whenever you like: jump',2.4)}if(S.y>330)leaveRocket()}
function leaveRocket(){const r=F.rocket,h=S.y;r.ride=0;S.rk=0;S.coT=S.t+6;if(r.st!=='fly'){S.x=L.ROCKET.x-13;S.z=L.ROCKET.z;S.y=floorAt(S.x,S.z,20);setMode('foot',true);S.yaw=1.57;S.speed=0;toast('Launch goes on without you',1.4);return}S.z+=3;S.yaw=1.5708;S.rock=h>120?1:0;fling(S.y,12,6,'That is a long way down. Tap Chute')}
function airStep(dt,mag,dh,top,cfg){S.airT+=dt;const foot=S.mode==='foot';
 if(S.vert){const v=S.vert;v.t+=dt;S.vy-=cfg.g*dt;if(v.c){const q=v.sg||1,dx=(v.c[0]-S.x)*q,dz=(v.c[1]-S.z)*q,d=Math.hypot(dx,dz)||1;v.ux=dx/d;v.uz=dz/d;v.tx=-v.uz;v.tz=v.ux}S.x+=v.tx*v.vt*dt;S.z+=v.tz*v.vt*dt;if(v.c){const dx=S.x-v.c[0],dz=S.z-v.c[1],d=Math.hypot(dx,dz)||1;S.x=v.c[0]+dx/d*v.r;S.z=v.c[1]+dz/d*v.r}S.y+=S.vy*dt;const h=floorAt(S.x,S.z,S.y+1);S.high=Math.max(S.high,S.y-v.y0);
    if(S.y<=(v.free?h:Math.max(h,v.y0-.6))&&S.vy<0){const sp=Math.hypot(S.vy,v.vt);S.air=false;S.y=Math.min(S.y,floorAt(S.x,S.z,S.y+1));S.y=floorAt(S.x-v.ux*.25,S.z-v.uz*.25,S.y+1);S.x-=v.ux*.25;S.z-=v.uz*.25;S.yaw=Math.atan2(-(-v.ux*-S.vy+v.tx*v.vt),-(-v.uz*-S.vy+v.tz*v.vt));S.speed=sp*.99;S.vg=-S.speed*.97;S.psF=-1;S.stick=undefined;land();sfx.land()}return}
 const rate=foot?2.2:1.2;if(S.glide){/* pull a toggle and the turn builds; let go and it winds down */S.gw=lerp(S.gw||0,mag>.12?clamp(dh*1.7,-1.25,1.25):0,1-Math.exp(-dt*2.3));S.yaw+=S.gw*dt}else if(mag>.12)S.yaw+=clamp(dh,-rate*dt,rate*dt);const fx=-Math.sin(S.yaw),fz=-Math.cos(S.yaw);
 if(S.glide)S.speed=lerp(S.speed,S.boosting?24:14.5,dt*1.6);else if(foot)S.speed=lerp(S.speed,Math.max(S.speed*.7,mag*8),dt*1.2);
 let nx=S.x+fx*S.speed*dt,nz=S.z+fz*S.speed*dt;S.over=Math.max(0,(S.over||0)-dt);if(!(S.over>0))[nx,nz]=W.bump(nx,nz,.6,S.y);let h=floorAt(nx,nz,S.y+.6);const wheels=!foot&&!WATER(S.mode)&&!S.glide,pk=parkAt(S.mode,nx,nz)||rimIn(nx,nz)&&wheels;
 /* skatepark country: whatever you meet, you land on it and roll */
 if(pk&&h>S.y&&h<S.y+6&&S.airT>.12){S.x=nx;S.z=nz;S.y=h;roll();return}
 S.hop=Math.max(0,(S.hop||0)-dt);if(h>S.y+(S.hop>0?3.6:1.3)){if(foot&&S.cool<=0&&S.airT>.2&&tryClimb(nx,nz,fx,fz,1)){S.glide=false;return}nx=S.x;nz=S.z;h=floorAt(nx,nz,S.y+.6);S.speed*=.55}
 S.x=nx;S.z=nz;edge();
 if(S.glide)S.vy=lerp(S.vy,S.boosting?-9:-2.4-3.4*Math.abs(SW.a)+(S.flare||0)*.9,dt*2.6);else{S.vy-=cfg.g*dt;if(foot)S.vy=Math.max(S.vy,-28)}
 S.y+=S.vy*dt;if(S.hop>0&&S.vy>0&&S.y<h)S.y=Math.min(h,S.y+dt*34);const w=waterY(S.x,S.z),wy=w===null?-99:(S.mode==='foil'&&S.craft!==1&&S.craft!==3?.9:0)+W.waveNow(S.x,S.z,S.t),fl=Math.max(h,wy);S.high=Math.max(S.high,S.y-fl);S.fell=Math.max(S.fell||0,S.y);
 if((foot||S.mode==='ebike'||S.mode==='rc'||S.mode==='moto')&&!S.glide&&!S.vert&&S.vy<-9&&S.y-fl<16&&S.high>18&&w===null&&S.y-fl>4){let safe=false;for(let q=1;q<=3;q++)if(waterY(S.x+fx*S.speed*q*.25,S.z+fz*S.speed*q*.25)!==null)safe=true;if(!safe&&!parkAt(S.mode,S.x,S.z)){if(!foot)setMode('foot',true);S.glide=true;S.trick=null;S.vy=-6;SW.open();sfx.chute();toast('Chute opened itself',1)}}
 if(S.glide)S.gT=(S.gT||0)+dt;else S.gT=0;
 if(S.y<=fl&&S.vy<=.5){const vy=S.vy;if(foot&&!S.glide&&w!==null&&wy>=h&&Math.max(S.high,S.fell-wy)>8)ev('dive',Math.max(S.high,S.fell-wy));S.y=fl;S.wv=W.waveNow(S.x,S.z,S.t);S.fy=fl-S.wv-(w||0);S.fv=clamp(vy*.16,-2,0);S.air=false;S.vy=0;S.vg=0;S.psF=0;const chute=S.glide;
  if(chute){S.glide=false;S.trick=null;S.combo.push(['Smooth landing',120+Math.round((S.gT||0)*12)]);S.cool=.6}
  if(wheels&&wy<h){S.vy=vy;roll();return}
  if(wy>=h){const big=clamp(S.high/30,.05,1.4);burst(8+big*24|0,S.x,wy+.2,S.z,{s:.35+big*.7,v:4+big*6,up:1.6,c:0xf6fbf8,l:.6+big*.4});sfx.splash(big);land();if(S.mode==='ferry'){S.speed=Math.max(S.speed,8);burst(30,S.x,wy+.3,S.z,{s:1.1,v:9,up:1.4,c:0xf6fbf8,l:.9})}else{if(S.mode!=='foil'&&S.mode!=='airboat'){S.fy=S.wv=undefined;setMode(L.gladeD(S.x,S.z)<0?'airboat':'foil')}S.speed=Math.max(S.speed,11)}}
  else{sfx.land();burst(6,S.x,S.y+.15,S.z,{s:.35,v:3,c:dustC(),l:.5});land();if(vy<-19)S.speed*=.8;if(S.mode==='ferry'){beach();return}auto()}
  if(chute){ev('glide',S.gT);S.gT=0}}
}
/* touching down on wheels: the fall turns into speed if the slope runs your way. Land facing uphill and you simply roll back down it */
function gradB(x,z,fx,fz){const q=.9;return[(floorAt(x+q,z,S.y+3)-floorAt(x-q,z,S.y+3))/(2*q),(floorAt(x,z+q,S.y+3)-floorAt(x,z-q,S.y+3))/(2*q)]}
function roll(){const fx=-Math.sin(S.yaw),fz=-Math.cos(S.yaw),[gx,gz]=gradB(S.x,S.z),pk=parkAt(S.mode,S.x,S.z)||rimIn(S.x,S.z),lim=pk||inPipe(S.x,S.z,2)?5:1.2,sF=clamp(gx*fx+gz*fz,-lim,lim),c=1/Math.sqrt(1+sF*sF),v=S.speed*c+S.vy*sF*c,was=S.speed;S.air=false;S.high=Math.max(S.high,0);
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
/* ================= stamps: the good things to do ================= */
let save={};try{save=JSON.parse(localStorage.getItem('ramblersflorida')||'{}')}catch(e){}save.st=save.st||{};save.got=save.got||{};const store=()=>{try{localStorage.setItem('ramblersflorida',JSON.stringify(save))}catch(e){}};
const score=p=>{save.score=(save.score||0)+p;store();hudT=0};
const onRoad=(x,z)=>{let b=1e9,o=[x,z];for(const r of L.ROADS)for(const p of r.p){const d=Math.hypot(p[0]-x,p[1]-z);if(d<b){b=d;o=p}}return[o[0],o[1]]};
const along=(n,u)=>{const p=L.TRAILS.find(t=>t.n===n).p,q=p[Math.round(u*(p.length-1))];return[q[0],q[1]]},onRiver=(R,u)=>{const p=R[Math.round(u*(R.length-1))];return[p[0],p[1]]},fallPt=n=>{const f=W.FALLS.find(q=>q.n===n);return[f.end[0]+f.dx*1.5,f.end[2]+f.dz*1.5]};
/* pts: [x, z, height above the floor] ; kind: what you collect ; need: the ride that counts */
const STAMPS=[
 {id:'barrel',t:'Get barreled',h:'The Pipeline. Ride just ahead of where it breaks',x:560,z:30},
 {id:'lip',t:'Launch off the lip',h:'Any breaking wave, from below, at speed',x:555,z:80},
 {id:'glade',t:'Airboat the river of grass',h:'Two loops through the sawgrass',need:'airboat',kind:'gem',r:8,pts:[[158,248],[84,284],[134,320],[196,282],[322,240],[386,280],[334,322],[268,284]]},
 {id:'fly',t:'Fly an airboat over an island',h:'Hit a hammock flat out and hold on',x:152,z:280},
 {id:'wood',t:'Ride Old Splinter',h:'Somebody took out a piece of the track',x:56,z:-88},
 {id:'steel',t:'Ride the Hurricane Hunter',h:'One loop, two corkscrews, no refunds',x:146,z:-88},
 {id:'bail',t:'Parachute off a roller coaster',h:'Jump at the top of the first hill',x:20,z:-168},
 {id:'rocket',t:'Ride a rocket, then get off',h:'Climb on at the pad. Jump when it says so',x:499,z:-196},
 {id:'target',t:'Land your chute on a target',h:'Gulf Beach, the park, or south of the lake',x:L.TARGET.x,z:L.TARGET.z},
 {id:'skyway',t:'Dive off the Skyway',h:'Turn in at a platform near the top',x:-243,z:106},
 {id:'lap',t:'Lap the Sunshine Speedway',h:'High on the banking, under 13 seconds',x:352,z:-292},
 {id:'sand',t:'60 mph on the beach',h:'Drive the car down onto the sand by the speedway',x:476,z:-330},
 {id:'cars',t:'Drive all five cars',h:'Tap Change craft on any road',x:-20,z:-46},
 {id:'mud',t:'Mud park: hit every jump',h:'It will not stay clean',need:'truck',kind:'gem',r:6,pts:L.JUMPS.slice(0,6).map(j=>[j[0],j[1]])},
 {id:'crush',t:'Flatten six parked cars',h:'They were like that when you found them',x:L.CRUSH.x,z:L.CRUSH.z},
 {id:'bone',t:'Ride Moonscape, top to bottom',h:'White sand and spoil piles',kind:'gem',r:5,pts:[.06,.24,.42,.60,.78,.95].map(u=>along('moonscape',u))},
 {id:'gback',t:'Ride Gator Back',h:'Berms all the way down',kind:'gem',r:5,pts:[.08,.3,.5,.7,.92].map(u=>along('gatorback',u))},
 {id:'kiva',t:'RC car: gems at the dog beach',h:'The pup gives chase',need:'rc',kind:'gem',r:3.4,pts:[[-404,122],[-388,136],[-360,110],[-342,122],[-352,138],[-416,108]]},
 {id:'ship',t:'Sail the pirate ship across the bay',h:'Off the end of one pier, dock at another',x:-150,z:-64},
 {id:'roll',t:'Flip a pirate ship',h:'Jump, then Trick. The crew sing through it',x:-180,z:-10},
 {id:'sky5',t:'Trashmore: the top',h:'The highest natural point is not natural',x:L.TRASH.x,z:L.TRASH.z},
 {id:'mermaid',t:'Find the mermaid',h:'Crystal Springs, where the water is glass',x:W.MERMAID.x,z:W.MERMAID.z+4},
 {id:'manatee',t:'Say hello to a manatee',h:'Slowly, please',x:-92,z:-316},
 {id:'pool',t:'Find a gator in a swimming pool',h:'Check behind the houses',x:-262,z:-76},
 {id:'strip',t:'Cruise the strip after dark',h:'Any car, Flamingo Beach, neon on',x:506,z:270},
 {id:'glow',t:'Light up the lagoon',h:'Banana River glows at night when you foil it',x:426,z:-200},
 {id:'keys',t:'Drive to the last key',h:'Pull up at all five flags',need:'car',kind:'flag',r:8,pts:[[424,300],[418,374],[366,391],[310,399],[196,404]].map(p=>onRoad(...p))},
 {id:'heli',t:'Fly a helicopter to Last Key',h:'Set it down on the pad',x:176,z:402},
 {id:'bowl',t:'Land a trick in a painted bowl',h:'St Pete, Tampa or the surf coast',x:-318,z:-150},
 {id:'fame',t:'Go five-star viral',h:'Big tricks near people. The news will come',x:505,z:240},
];
for(const s of STAMPS)if(s.pts&&s.x===undefined){s.x=s.pts[0][0];s.z=s.pts[0][1]}
/* the things to collect */
const gemG=(()=>{const g=new Geo(),a=0x35e0c8,b=0x1fb6a8,P=[[1,0,0],[0,0,1],[-1,0,0],[0,0,-1]];for(let i=0;i<4;i++){const p=P[i],q=P[(i+1)%4],c=i%2?a:b;g.tri([0,1.45,0],[q[0],0,q[2]],[p[0],0,p[2]],c);g.tri([0,-1.45,0],[p[0],0,p[2]],[q[0],0,q[2]],c)}return g.build()})();
const flagG=(()=>{const g=new Geo();g.cyl(.1,.1,4,0x4a2f2a,0,2,0,0,0,6);g.tri([0,4,0],[1.8,3.45,0],[0,2.9,0],0xffcf52);g.tri([0,2.9,0],[1.8,3.45,0],[0,4,0],0xffcf52);g.box(1.6,.2,1.6,0xd8432b,0,.1,0);return g.build()})();
const ringG=(()=>{const g=new Geo();g.torus(7,.6,0xffcf2a,0,0,0,0,0,0,6.2832,36,8);for(let i=0;i<8;i++){const a=i*.785;g.ball(.95,0xd8432b,Math.cos(a)*7,Math.sin(a)*7,0,1,1,1,8)}return g.build()})();
const glowM=ink({glow:1});
for(const s of STAMPS)if(s.pts)s.m=s.pts.map((p,i)=>{const m=new THREE.Mesh(s.kind==='flag'?flagG:s.kind==='ring'?ringG:gemG,glowM);const x=p[0],z=p[1];let y;if(p[2]==='deck')y=(W.deckAt(x,z)??ground(x,z))+2.2;else if(s.air)y=p[2];else{const w=waterY(x,z);y=s.kind==='flag'?W.floorAt(x,z):(w!==null?w+1.8:(W.deckAt(x,z)??ground(x,z))+(s.need==='rc'?1.3:2.4))}m.position.set(x,y,z);if(s.air){const q=s.pts[Math.min(i+1,s.pts.length-1)],o=s.pts[Math.max(i-1,0)];m.rotation.y=Math.atan2(q[0]-o[0],q[1]-o[1])}m.visible=false;scene.add(m);return m});
/* a bullseye on the meadow for parachutes */
for(const T_ of[L.TARGET,L.TARGET2,L.TARGET3]){const g=new Geo(),x=T_.x,z=T_.z,C=[0xd8432b,0xfbf0d9,0xd8432b,0xfbf0d9];[[9,7],[6.6,4.8],[4.4,2.6],[2.2,0]].forEach(([b,a],k)=>{for(let i=0;i<40;i++){const t=i/40*6.2832,u=(i+1)/40*6.2832,P=(r,q)=>[x+Math.cos(q)*r,ground(x+Math.cos(q)*r,z+Math.sin(q)*r)+.12,z+Math.sin(q)*r];g.quad(P(b,u),P(a,u),P(a,t),P(b,t),C[k],[0,1,0]);g.quad(P(b,t),P(a,t),P(a,u),P(b,u),C[k],[0,1,0])}});scene.add(new THREE.Mesh(g.build(),ink({double:true})))}
const has=id=>save.st[id];const gotN=s=>Object.keys(save.got[s.id]||{}).length;
function stamp(id){if(save.st[id])return;save.st[id]=1;store();const s=STAMPS.find(q=>q.id===id);score(1000);const n=Object.keys(save.st).length;$('stampT').textContent=s.t;$('stampN').textContent=`Stamp ${n} of ${STAMPS.length}`;$('stamp').className='on';clearTimeout(stamp.t);stamp.t=setTimeout(()=>$('stamp').className='',3600);if(XR.on)banner('Stamp earned',s.t);sfx.fan();pin=null;hudT=0;}
function collect(s,i){save.got[s.id]=save.got[s.id]||{};if(save.got[s.id][i])return;save.got[s.id][i]=1;store();score(100);const m=s.m[i];burst(14,m.position.x,m.position.y,m.position.z,{s:.4,v:6,c:0xfff0a0,l:.6});const n=gotN(s);sfx.tick(n);if(n>=s.pts.length)stamp(s.id);else toast(`${n} of ${s.pts.length}`,1.3);hudT=0}
const near=(x,z,r)=>Math.hypot(S.x-x,S.z-z)<r;
function ev(k,d){if(k==='combo'){if(S.pipeT>0&&S.pipeK==='bowl')stamp('bowl');if(S.mode==='ferry')stamp('roll')}
 if(k==='dive'){score(Math.round(d*8));banner(d>20?'High dive':'Cannonball run',`${Math.round(d)} m`);F.cheer.k=Math.min(1,F.cheer.k+d/40);fame(clamp(d/50,.05,.8));if(d>18&&S.x<-150&&S.x>-330&&S.z>30&&S.z<190)stamp('skyway')}
 if(k==='air'){if(d.mode==='foil'&&S.lip)stamp('lip');S.lip=0;if(d.mode==='airboat'&&d.t>=1)stamp('fly')}
 if(k==='pad'){score(200);toast('Landed at '+d.n,1.8);if(d.n==='Last Key')stamp('heli')}
 if(k==='glide'){if(S.offC)stamp('bail');if(S.rock)stamp('rocket');S.offC=S.rock=0;const q=Math.min(...[L.TARGET,L.TARGET2,L.TARGET3].map(t=>Math.hypot(S.x-t.x,S.z-t.z)));if(q<10){stamp('target');const p=q<2.5?500:q<6?300:150;score(p);banner(q<2.5?'Bullseye!':'On target','+'+p)}}}
/* places you have to get to yourself: arriving by map does not count */
function checks(dt){S.gone=(S.gone||0)+Math.min(30,S.speed||0)*dt;S.pipeT=Math.max(0,(S.pipeT||0)-dt);if(S.vert)S.pipeT=.6;
 if(!S.waveTip&&S.started&&S.mode!=='foot'&&L.waveD(S.x,S.z)<1){S.waveTip=1;toast('Ride straight up it',2)}
 for(const s of STAMPS){if(!s.pts||has(s.id))continue;const got=save.got[s.id]||{};for(let i=0;i<s.pts.length;i++){if(got[i])continue;const p=s.m[i].position,d=Math.hypot(p.x-S.x,p.z-S.z);if(d>s.r)continue;const dy=Math.abs(p.y-S.y-1);if(dy>(s.air?s.r:s.kind==='flag'?6:9))continue;
   if(s.air&&!S.glide)continue;if(s.need&&S.mode!==s.need){if(toastT<=0)toast({rc:'The RC car gets these',car:'Bring a car',truck:'Bring the big truck',airboat:'Bring the airboat',foil:'Get these on the water'}[s.need],1.4);continue}collect(s,i)}}
 const night=palNow.n>.6,road=S.mode==='car';
 if(road&&S.speed*2.237>=60&&L.beachDrive(S.x,S.z)&&W.kindAt(S.x,S.z)===1)stamp('sand');if(road&&night&&S.x>498&&S.z>205&&S.z<345&&(S.strT=(S.strT||0)+dt)>5)stamp('strip');
 if(S.mode==='foil'&&night&&S.speed>6&&L.lakeD(S.x,S.z,L.LAKES.find(l=>l.n==='Banana River'))<0){stamp('glow')}
 if(!S.air&&near(L.TRASH.x,L.TRASH.z,9)&&S.y>34)stamp('sky5');if(near(W.MERMAID.x,W.MERMAID.z,11))stamp('mermaid');
 if(S.mode==='truck'&&!S.air&&Math.abs(S.x-L.CRUSH.x)<L.CRUSH.n*1.3&&Math.abs(S.z-L.CRUSH.z)<3){const i=Math.round((S.x-L.CRUSH.x+(L.CRUSH.n-1)*1.25)/2.5);S.cr=S.cr||{};if(i>=0&&i<L.CRUSH.n&&!S.cr[i]){S.cr[i]=1;sfx.crunch();score(80);burst(9,S.x,S.y+.4,S.z,{s:.25,v:5,c:0xdfe6ee,l:.5});if(Object.keys(S.cr).length>=5)stamp('crush')}}
 /* laps: how far round the infield you have been */
 if(road&&L.speedU(S.x,S.z)>-3&&L.speedU(S.x,S.z)<L.SPEED.w+3){const a=Math.atan2(S.z-L.SPEED.z,(S.x-L.SPEED.x)*.5);if(S.la!==undefined){S.lapA=(S.lapA||0)+wrap(a-S.la);S.lapT=(S.lapT||0)+dt;if(Math.abs(S.lapA)>=6.2832){const T=S.lapT;S.lapA=S.lapT=0;score(200);banner(T.toFixed(1)+' seconds',T<13?'That will do':'Boost, and stay high');if(T<13)stamp('lap');fame(.35)}}S.la=a}else S.la=S.lapA=S.lapT=undefined;
 if((S.lookT=(S.lookT||0)-dt)<0){S.lookT=.35;for(const b of F.beasts){if(b.k==='manatee'&&near(b.x,b.z,6)){if(!has('manatee'))toast('A manatee. Hello',1.6);stamp('manatee')}if(b.b==='lounge'&&near(b.x,b.z,11)&&S.y<b.py+6){if(!has('pool'))toast('That is not a pool toy',1.8);stamp('pool')}if(b.k==='panther'&&near(b.x,b.z,28)&&!S.pan){S.pan=1;toast('A panther! Fewer than 250 left',2.2);score(500)}}}
 if(S.mode==='rc'&&F.pup.chasing)S.chaseT=(S.chaseT||0)+dt;else S.chaseT=0;if(S.chaseT>15){S.chaseT=0;score(150);sfx.bark();banner('The pup never gave up','+150')}
 /* stars fade when you go quiet */
 if((S.famT=(S.famT||0)-dt)<0&&S.fame>0){S.fame=Math.max(0,S.fame-dt*.13);if(S.fame<.02)S.fame=0}if((S.postT=(S.postT||9)-dt)<0){S.postT=rand(9,16);if(S.fame>=1)post()}
 if(S.fame>=2&&F.cheer.near&&F.cheer.near.length&&Math.random()<dt*S.fame*.9){const p=F.cheer.near[(Math.random()*F.cheer.near.length)|0][1];puff(p.x,p.y+1.7,p.z,{s:.34,v:0,g:0,c:0xffffff,l:.16,e:1,grow:.4})}}
/* ---- being famous. Five stars, and nobody is after you: they just want a picture ---- */
const POSTS={any:['@swampthing_dad: is this allowed','@sub_sandwich_stan: dropped my sandwich','@tampa_tina: only in Florida','@heatindex109: ok that was sick','@gatorgran: my grandson could do that','@mosquito_no1: 10/10','@hoa_president: there will be a letter','@sunburnt_kyle: do it again','@floridaperson: that is MY move'],
 foil:['@sandbar_sam: did that surfboard just take off','@lifeguard_lu: sir. SIR.'],car:['@valet_vic: I parked that once','@turnpike_tom: used no signal, respect'],airboat:['@airboat_earl: teach me','@sawgrass_sue: the gators are clapping'],truck:['@mudmom: somebody hose him down','@bigtire_bo: needs bigger tires'],ferry:['@bayshore_ben: THE BOAT FLIPPED','@parrot_pam: arr, 10 out of 10'],ride:['@ridewarrior: that seat is not assigned'],rocket:['@space_coast_uncle: he is not on the manifest'],heli:['@channel9: hey, that is our airspace'],rc:['@dogbeach_deb: the pup is winning'],moto:['@dune_dave: the turtles approve']};
let lastP='',feedT=0;function post(){const l=Math.random()<.5&&POSTS[S.mode]?POSTS[S.mode]:POSTS.any;let p,n=0;do{p=l[(Math.random()*l.length)|0]}while(p===lastP&&++n<5);lastP=p;const i=p.indexOf(':');$('feed').firstChild.textContent=p.slice(0,i);$('feed').lastChild.textContent=p.slice(i+1);$('feed').classList.add('on');feedT=3.6}
function fame(k){const o=Math.floor(S.fame||0);S.fame=Math.min(5.4,(S.fame||0)+k);S.famT=13;const n=Math.min(5,Math.floor(S.fame));if(n>o){sfx.star(n);post();S.postT=rand(7,12);if(n===4&&o<4)toast('Channel 9 is on the way',1.8);if(n===5){stamp('fame');banner('Florida famous','Five stars');F.cheer.k=1;save.score=(save.score||0)+500}}hudT=0}
function drawGoals(t){const g=pin&&!has(pin.id)?pin:null;for(const s of STAMPS){if(!s.pts)continue;const got=save.got[s.id]||{};for(let i=0;i<s.m.length;i++){const m=s.m[i],d=Math.hypot(m.position.x-S.x,m.position.z-S.z);const v=!has(s.id)&&!got[i]&&(d<(s.air?260:110)||g===s&&d<400);m.visible=v;if(!v)continue;if(s.kind==='gem'){m.rotation.y=t*1.7+i;m.scale.setScalar((s.need==='rc'?.62:.9)*(1+.08*Math.sin(t*4+i)))}else if(s.kind==='ring')m.scale.setScalar(1+.04*Math.sin(t*3+i))}}}
F.ev.on('honk',()=>sfx.honk());F.ev.on('caw',()=>sfx.caw());F.ev.on('bonk',()=>{});F.ev.on('plop',()=>sfx.splash(.12));F.ev.on('scream',()=>sfx.whee());F.ev.on('count',n=>{sfx.tick(1);if(S.mode==='rocket')toast(n+'',.8)});F.ev.on('liftoff',d=>{sfx.rocket(d);if(S.mode==='rocket')toast('Liftoff',1.4)});F.ev.on('boom',()=>sfx.boom());
let pin=null;const next=s=>{if(!s.pts)return s;const got=save.got[s.id]||{};let b=null,bd=1e9;s.pts.forEach((p,i)=>{if(got[i])return;const d=Math.hypot(p[0]-S.x,p[1]-S.z);if(d<bd){bd=d;b=p}});if(s.air&&!S.glide)return s;return b?{x:b[0],z:b[1]}:s};
const byNear=()=>STAMPS.filter(s=>!has(s.id)).sort((a,b)=>{const p=next(a),q=next(b);return Math.hypot(p.x-S.x,p.z-S.z)-Math.hypot(q.x-S.x,q.z-S.z)});
function goal(){if(pin&&!has(pin.id))return pin;return byNear()[0]||null}
$('goal').onclick=()=>{const o=byNear();if(o.length){const g=goal();pin=o[(o.indexOf(g)+1)%o.length];hudT=0;vrDirty=true}};
/* ================= drawing you ================= */
const V=(...a)=>new THREE.Vector3(...a),v1=V(),v2=V(),F0=V(0,0,-1),Rr=V(),mB=new THREE.Matrix4(),qB=new THREE.Quaternion(),qT=new THREE.Quaternion(),nrm=V(0,1,0),X3=V(1,0,0);
function animate(dt){const m=S.mode,held=m==='ride'||m==='rocket',fx=-Math.sin(S.yaw),fz=-Math.cos(S.yaw),p=me.p,t=S.t;
 /* which way is up for the thing you ride */
 const e=m==='car'||m==='truck'?1.6:1.1;if(S.vert){const v=S.vert,k=clamp(v.t/v.T,0,1);nrm.set(-v.ux*.96,.28,-v.uz*.96);const a=k*Math.PI;F0.set(v.ux*.28*Math.cos(a)+v.tx*Math.sin(a)*(v.vt>=0?1:-1),.96*Math.cos(a),v.uz*.28*Math.cos(a)+v.tz*Math.sin(a)*(v.vt>=0?1:-1))}
 else{let tx=0,tz=0;const cr=1;if(m==='ferry'&&!S.air){tx=(W.waveNow(S.x+7,S.z,t)-W.waveNow(S.x-7,S.z,t))/16;tz=(W.waveNow(S.x,S.z+7,t)-W.waveNow(S.x,S.z-7,t))/16}else if(!S.air&&!S.climb&&!WATER(m)&&m!=='foot'&&!HELD(m)){tx=(floorAt(S.x+e,S.z,S.y+1)-floorAt(S.x-e,S.z,S.y+1))/(2*e);tz=(floorAt(S.x,S.z+e,S.y+1)-floorAt(S.x,S.z-e,S.y+1))/(2*e);if(!inPipe(S.x,S.z,2)){const q=m==='truck'?3.2:1.9;if(Math.abs(tx)>q)tx=0;if(Math.abs(tz)>q)tz=0}const l=Math.hypot(tx,tz),mx=inPipe(S.x,S.z,2)?4:m==='truck'?2.2:1.3;if(l>mx){tx*=mx/l;tz*=mx/l}}else if(S.air&&m!=='foot'&&!WATER(m)){const q=clamp(S.vy*.028,-.45,.45);tx=fx*q;tz=fz*q}
  v1.set(-tx*cr,1,-tz*cr).normalize();nrm.lerp(v1,1-Math.exp(-dt*(S.air?5:inPipe(S.x,S.z,2)?20:12))).normalize();F0.set(fx,0,fz)}
 if(m==='ride'&&S.cq){nrm.set(...S.cq.u).normalize();F0.set(...S.cq.t)}else if(m==='rocket'){nrm.set(0,1,0)}else if(m==='heli'){const q=-clamp(S.speed*.011,-.12,.34)*(S.hAlt>.4?1:0);nrm.set(-fx*q,1,-fz*q).normalize()}
 F0.addScaledVector(nrm,-F0.dot(nrm)).normalize();Rr.crossVectors(F0,nrm).normalize();mB.makeBasis(Rr,nrm,v1.copy(F0).negate());qB.setFromRotationMatrix(mB);
 player.position.set(S.x,S.y,S.z);if(S.vert)player.quaternion.slerp(qB,Math.min(1,dt*18));else player.quaternion.copy(qB);
 if(S.climb){player.position.x-=S.climb.ux*.42;player.position.z-=S.climb.uz*.42;player.position.y-=.6}
 /* spin round the middle of the body */
 const mid=held?0:m==='heli'?2:m==='car'?(towing()?1.4:.9):m==='truck'?1.6:m==='ferry'?3.6:m==='airboat'?1.0:m==='rc'?.35:.95;{const tr=towing()&&S.trick,q=tr?clamp(S.trick.t/S.trick.dur,0,1):0;pivot.position.set(0,mid+(tr&&Math.abs(S.trick.ax.y)<.8?Math.sin(q*Math.PI)*2.4:0),tr?2.9:0);holder.position.set(0,-mid,tr?-2.9:0)}if(S.glide){/* the whole rig turns about the wing, so he swings under it */pivot.position.y=SW.R;holder.position.y=-SW.R}S.pop=Math.max(0,(S.pop||0)-dt);holder.scale.setScalar(1-S.pop/.28*.35);
 let pose=null,k=0;qT.identity();
 if(S.trick){const q=S.trick;q.t+=dt;k=clamp(q.t/q.dur,0,1);const ez=k<.5?2*k*k:1-2*(1-k)*(1-k);qT.setFromAxisAngle(q.ax,q.turns*6.2832*lerp(k,ez,.45));pose=q.pose;if(q.t>=q.dur){if(S.glide){S.combo.push([q.n,q.pts]);S.trick=null}else{endTrick(q);S.trick=null;if(S.queue)doTrick()}}}
 if(S.glide){SW.step(dt);pivot.rotation.set(SW.b,0,SW.a,'YXZ')}else{SW.rest(dt);pivot.rotation.set(0,0,S.bank)}pivot.quaternion.multiply(qT);const hi=S.air&&m==='foot'&&!S.glide&&(S.airT>.5||S.sky)&&S.y-under()>(S.ff>.5?13:18);S.ff=lerp(S.ff||0,hi?1:0,Math.min(1,dt*(hi?2.5:5)));if(S.ff>.01){qT.setFromAxisAngle(X3,-S.ff*1.4);pivot.quaternion.multiply(qT)}if(S.air&&m==='foot'&&!S.glide&&!S.trick&&!hi&&S.vy<-8){const w=waterY(S.x+fx*3,S.z+fz*3);S.dive=lerp(S.dive,w!==null?1:.35,dt*3)}else S.dive=lerp(S.dive,0,dt*9);if(S.dive>.02){qT.setFromAxisAngle(X3,-S.dive*2.45);pivot.quaternion.multiply(qT)}
 const env=Math.sin(Math.min(1,k*1.15)*Math.PI);
 const steer=clamp(S.turn*.22,-.5,.5);for(const r in rides){const R=rides[r];if(!R.group.visible)continue;R.group.position.set(0,0,0);R.group.rotation.set(0,0,0);R.anim(R,r==='truck'?crawl(dt,steer,t):r==='heli'?{t,spin:lerp(9,26,S.lift||0)}:{t,thr:S.thr||0,roll:S.roll,steer,crank:S.crank,lean:0,pitch:r==='ferry'?0:r==='speed'&&!S.air?clamp(S.speed*.004,0,.14):0,whip:0,hop:r==='donk'&&!S.air&&S.speed<2.5?Math.max(0,Math.sin(t*5.5)):0})}
 const bd=rides[rideOf(m)]&&rides[rideOf(m)].group;S.ph+=S.air&&m==='foot'?dt*4:0;
 p.twist=0;p.roll=0;p.hp=0;p.hy=0;p.ftl=p.ftr=0;p.kl.set(-.12,0,-1);p.kr.set(.12,0,-1);p.el.set(-.6,-.5,.5);p.er.set(.6,-.5,.5);let rate=16,sq=S.air?-.10:0;if(!S.air&&S.wasAir)S.crouch=1;S.wasAir=S.air;S.crouch=Math.max(0,(S.crouch||0)-dt*4);sq-=S.crouch*.16;me.g.rotation.set(0,0,0);me.g.position.set(0,0,0);
 if(m==='ebike'){const c=S.crank,b=1.12,stand=S.air||S.boosting;p.hip.set(0,(stand?1.26:1.165)+sq,stand?.20:.33);p.lean=stand?.62:.36;p.hp=-.1;const hs=Math.sin(steer),hc=Math.cos(steer);for(const s of[-1,1]){const h=s<0?p.hl:p.hr;h.set((s*.31*hc+.18*hs)*b,1.235*b,(-.47+.18*hc-s*.31*hs)*b)}for(const s of[-1,1]){const f=s<0?p.fl:p.fr,a=c+(s<0?Math.PI:0);f.set(s*.15*b,(.33+Math.cos(a)*.17)*b,(.06+Math.sin(a)*-.17)*b)}if(S.air||S.speed<1){p.fl.set(-.17,.40,-.12);p.fr.set(.17,.40,.24)}
  if(pose==='super'){p.hip.lerp(v1.set(0,1.75,.75),env);p.lean=lerp(p.lean,1.45,env);p.fl.lerp(v1.set(-.16,1.85,1.75),env);p.fr.lerp(v1.set(.16,1.85,1.75),env)}if(pose==='nohand'){p.hl.lerp(v1.set(-.95,1.8,.1),env);p.hr.lerp(v1.set(.95,1.8,.1),env);p.lean*=1-env}if(pose==='whip'){bd.rotation.y=6.2832*k;p.fl.lerp(v1.set(-.2,.75,.1),env);p.fr.lerp(v1.set(.2,.75,.1),env)}
 }
 else if(m==='car'||m==='airboat'||m==='foil'&&S.craft===3){const R_=rides[rideOf(m)],q=R_.seat||[0,.4,0],k=1.12,st=steer,wh=m!=='airboat';me.g.position.set(q[0]*k,q[1]*k+(m==='airboat'?.08:0),q[2]*k);if(m==='foil')me.g.rotation.x=clamp(S.speed*.004,0,.14);p.hip.set(0,.60,.10);p.lean=-.08+(S.boosting?-.06:0);p.roll=clamp(S.turn*.05,-.2,.2);p.fl.set(-.13,.22,-.56);p.fr.set(.13,.22,-.56);if(wh){p.hl.set(-.17*Math.cos(st*2),1.0-Math.sin(st*2)*.13,-.38);p.hr.set(.17*Math.cos(st*2),1.0+Math.sin(st*2)*.13,-.38);p.hy=st*.6;if(S.air){p.hl.set(-.45,1.9,-.1);p.hr.set(.45,1.9,-.1)}else if(S.fame>=3)p.hr.set(.62,1.35+Math.sin(t*6)*.12,-.1)}else{p.hl.set(-.44,.95,-.36+st*.5);p.hr.set(.34,.70,-.30);if(S.air)p.hr.set(.5,1.9,0)}}
 else if(m==='ride'){const q=[0,.42,.36];me.g.position.set(...q);p.hip.set(0,.58,.1);p.lean=-.05;p.fl.set(-.13,.2,-.5);p.fr.set(.13,.2,-.5);const up=S.vy<-4||S.cgap?1:0;p.hl.set(-.34,up?1.95:.9,up?-.1:-.4);p.hr.set(.34,up?1.95+Math.sin(t*9)*.05:.9,up?-.1:-.4)}
 else if(m==='rocket'){me.g.rotation.y=0;p.hip.set(0,.60,.05);p.lean=.1;p.fl.set(-.2,.1,-.42);p.fr.set(.2,.1,-.42);const sh=F.rocket.st==='fly'?Math.sin(t*47)*.02:0;p.hl.set(-.4,1.35+sh,-.42);p.hr.set(.4,F.rocket.st==='fly'&&S.y>60?1.95:1.35-sh,-.42);p.hy=sh}
 else if(m==='heli'){me.g.position.set(0,1.05,-.42);p.hip.set(0,.60,0);p.lean=.02;p.fl.set(-.13,.05,-.66);p.fr.set(.13,.05,-.66);p.hr.set(.02,.84-S.turn*.03,-.46);p.hl.set(-.30,.62,-.12);p.hy=clamp(S.turn*.4,-.6,.6)}
 else if(m==='truck'){const q=steer;me.g.position.set(-.50,1.40+CR.b,.22);me.g.rotation.set(CR.p,0,CR.l);p.hip.set(0,.72,.10);p.lean=-.02;p.roll=clamp(-CR.l*3,-.3,.3);p.fl.set(-.13,.30,-.58);p.fr.set(.13,.30,-.58);p.hl.set(-.19*Math.cos(q*2),1.12-Math.sin(q*2)*.13,-.46);p.hr.set(.19*Math.cos(q*2),1.12+Math.sin(q*2)*.13,-.46);p.hy=q*.5;if(S.air&&S.trick)p.hr.lerp(v1.set(.4,1.95,-.1),env)}
 else if(m==='moto'){p.hip.set(0,(S.boosting||S.air?1.42:1.24)+sq,.34);p.lean=S.boosting||S.air?.62:.36;p.fl.set(-.24,.44,.10);p.fr.set(.24,.44,.10);const g=steer*.3;p.hl.set(-.42,1.36,-.36+g);p.hr.set(.42,1.36,-.36-g);p.el.set(-.95,-.1,.4);p.er.set(.95,-.1,.4);if(pose==='super'){p.hip.lerp(v1.set(0,1.8,1.2),env);p.lean=lerp(p.lean,1.5,env);p.fl.lerp(v1.set(-.16,1.95,2.2),env);p.fr.lerp(v1.set(.16,1.95,2.2),env);p.hl.lerp(v1.set(-.12,1.0,.75),env);p.hr.lerp(v1.set(.12,1.0,.75),env)}if(pose==='heel'){p.fl.lerp(v1.set(-.05,1.55,-.55),env);p.fr.lerp(v1.set(.05,1.55,-.55),env)}if(pose==='hart'){p.hip.lerp(v1.set(0,1.75,.7),env);p.lean=lerp(p.lean,2.4,env);p.fl.lerp(v1.set(-.12,2.9,.6),env);p.fr.lerp(v1.set(.12,2.9,.6),env);p.hl.lerp(v1.set(-.12,1.0,.7),env);p.hr.lerp(v1.set(.12,1.0,.7),env)}if(pose==='whip')pivot.rotateZ(-.9*env),pivot.rotateY(.5*env)}
 else if(m==='ferry'){/* on the bridge, at the big wheel */me.g.position.set(0,4.49*FSC,6.15*FSC);p.hip.set(0,.98,0);p.lean=.06;const q=steer*2.2;p.hl.set(-.42*Math.cos(q),1.18-Math.sin(q)*.4,-.50);p.hr.set(.42*Math.cos(q),1.18+Math.sin(q)*.4,-.50);p.fl.set(-.18,0,0);p.fr.set(.18,0,0);if(S.air){p.hr.set(.5,2.1,0);p.hl.set(-.5,2.1,0)}else if(S.boosting)p.hr.set(.32,2.05,-.1)}
 else if(m==='foil'&&S.craft===1||m==='jetski'){const up_=S.boosting||S.air;p.hip.set(S.bank*-.22,(up_?1.42:1.06)+sq,up_?.30:.34);p.lean=(up_?.62:.30)-sq*.4;p.hp=-.15;p.roll=-S.bank*.35;p.el.set(-.95,-.2,.4);p.er.set(.95,-.2,.4);p.fl.set(-.42,.44,.20);p.fr.set(.42,.44,.20);const g=clamp(S.turn*.22,-.5,.5)*.3;p.hl.set(-.34,1.24,-.28+g);p.hr.set(.34,1.24,-.28-g);if(pose==='method')p.fr.lerp(v1.set(-.75,1.5,-.2),env);if(pose==='indy'){p.hl.lerp(v1.set(-.95,1.9,.1),env);p.hr.lerp(v1.set(.95,1.9,.1),env)}}
 else if(m==='foil'){/* side on, soft knees, the little remote in the back hand */me.g.rotation.y=-1.5708;p.hy=1;const carve=clamp(S.turn*.35,-.4,.4);p.hip.set(0,.88+sq-Math.abs(carve)*.12,.05+carve*.18);p.lean=.14+Math.abs(carve)*.3;p.fl.set(-.30,.14,0);p.fr.set(.27,.14,0);const sw=Math.sin(t*1.7)*.05;p.hl.set(-.62,1.12+sw-carve*.3,-.14);p.hr.set(.40,.98-sw,-.22);if(S.boosting){p.hip.y-=.08;p.lean+=.1}if(pose==='method'){p.hl.lerp(v1.set(-.15,.2,.2),env);p.hip.y=lerp(p.hip.y,.6,env)}if(S.craft===2){p.hl.set(-.13,1.66,-.40);p.hr.set(.30,1.60,-.34);wing.group.position.set(.30,2.12+(S.air?.12:0),-.06);wing.group.rotation.set(.22+(S.wb=lerp(S.wb||0,S.boosting?.16:0,Math.min(1,dt*3))),-.42,-.30+S.bank*.3,'YXZ')}if(pose==='indy'){p.hr.lerp(v1.set(.05,.2,-.2),env);p.hip.y=lerp(p.hip.y,.6,env)}}
 else if(m==='rc'){p.hip.set(0,1.0,0);p.lean=.06;p.hl.set(-.13,1.12,-.36);p.hr.set(.13,1.12,-.36);p.fl.set(-.16,0,0);p.fr.set(.16,0,0);p.hp=.28;const dx=S.x-pilot.position.x,dz=S.z-pilot.position.z,a=Math.atan2(-dx,-dz);pilot.rotation.y+=wrap(a-pilot.rotation.y)*Math.min(1,dt*6);p.roll=clamp(-S.turn*.06,-.2,.2);if(Math.hypot(dx,dz)>30){const q=Math.min(1,dt*1.2);pilot.position.x+=dx*q*.5;pilot.position.z+=dz*q*.5;pilot.position.y=floorAt(pilot.position.x,pilot.position.z);const f=t*9;p.fl.set(-.12,Math.max(0,Math.cos(f))*.2,-Math.sin(f)*.4);p.fr.set(.12,Math.max(0,-Math.cos(f))*.2,Math.sin(f)*.4)}}
 else if(m==='foot'){const a=S.ph*1.05,v=S.speed,r=sm(1,9,v);if(S.climb){p.hip.set(0,.98,.02);p.lean=.18;const g=Math.sin(S.ph*2.0),u=S.climb.up>1?.25:0;p.hl.set(-.28,1.66+g*.26+u,-.40);p.hr.set(.28,1.66-g*.26+u,-.40);p.fl.set(-.26,.30-g*.22,-.34);p.fr.set(.26,.30+g*.22,-.34);p.kl.set(-1,0,-.6);p.kr.set(1,0,-.6);p.hp=-.4}
  else if(S.glide){/* sitting in the harness, a hand on each toggle: the inside one comes down, and the legs trail behind the swing */const dn=clamp(SW.w*.55,-1,1),tr=clamp(-SW.av*.35,-.5,.5),fw=clamp(-SW.bv*.4,-.4,.4);p.hip.set(0,.96,.10);p.lean=-.10;p.roll=clamp(-SW.a*.12,-.12,.12);p.fl.set(-.13+tr,.40+Math.abs(tr)*.1,-.62+fw);p.fr.set(.13+tr,.40+Math.abs(tr)*.1,-.62+fw);p.hl.set(-.36,2.02-Math.max(0,dn)*.62-(S.flare||0)*.7,-.06);p.hr.set(.36,2.02-Math.max(0,-dn)*.62-(S.flare||0)*.7,-.06);p.hy=clamp(SW.w*.3,-.5,.5)}
  else if(S.air){const fl=Math.sin(t*9)*.12;p.hip.set(0,1.0,0);p.lean=.1;p.hl.set(-.65,1.5+fl,0);p.hr.set(.65,1.5-fl,0);p.fl.set(-.16,.15,.12);p.fr.set(.16,.22,-.2);if(S.dive>.3){p.hl.set(-.07,2.05,-.05);p.hr.set(.07,2.05,-.05);p.fl.set(-.07,.02,.03);p.fr.set(.07,.02,.03);p.lean=0}
   if(S.ff>.3&&S.dive<=.3){const w=Math.sin(t*13)*.025;p.hip.set(0,1,.08);p.lean=-.16;p.hp=-.55;p.hl.set(-.50,1.78+w,.04);p.hr.set(.50,1.78-w,.04);p.el.set(-1,-.45,.25);p.er.set(1,-.45,.25);p.fl.set(-.27,.40-w,.50);p.fr.set(.27,.40+w,.50);p.kl.set(-.35,0,-1);p.kr.set(.35,0,-1);rate=10}
   if(pose==='tuck'){p.hip.y=1;p.lean=.9;p.fl.set(-.12,.72,-.40);p.fr.set(.12,.72,-.40);p.hl.set(-.2,.85,-.48);p.hr.set(.2,.85,-.48)}if(pose==='pike'){p.lean=1.7*env;p.fl.set(-.09,.1,-.1);p.fr.set(.09,.1,-.1);p.hl.set(-.1,.3,-.3);p.hr.set(.1,.3,-.3)}if(pose==='swan'){p.lean=-.15;p.hl.set(-.95,1.55,0);p.hr.set(.95,1.55,0);p.fl.set(-.06,.02,.05);p.fr.set(.06,.02,.05)}}
  else{const s=Math.sin(a*1.5),c=Math.cos(a*1.5),L1=.18+r*.34;p.hip.set(0,.97-r*.06+Math.abs(c)*.05*r,0);p.lean=.05+r*.28;if(v<.4){p.fl.set(-.13,0,0);p.fr.set(.13,0,0);p.hl.set(-.28,.78,-.04);p.hr.set(.28,.78,-.04);p.hip.y=.985+Math.sin(t*2)*.006}else{p.fl.set(-.10,Math.max(0,c)*(.14+r*.30),-s*L1);p.fr.set(.10,Math.max(0,-c)*(.14+r*.30),s*L1);p.hl.set(-.30,.88+r*.16+Math.max(0,s)*.1,s*(.2+r*.25)-.06);p.hr.set(.30,.88+r*.16+Math.max(0,-s)*.1,-s*(.2+r*.25)-.06);rate=30}}}
 me.ease(dt,rate);F.deckhand(m==='foil'&&S.craft===1&&!S.climb&&!S.glide,holder,t,S);
 canopy.group.visible=S.glide||SW.away>0;SW.draw(dt);
 if(m==='foot')S.bank=0;
 /* shadow and wake */
 const fl=floorAt(S.x,S.z,S.y+.3),wy=waterY(S.x,S.z),gy=wy!==null?Math.max(W.waveNow(S.x,S.z,S.t),fl):fl,hh=S.y-gy;blob.visible=!S.climb&&hh<(S.glide||S.sky||m==='heli'?320:140)&&!(m==='ferry'&&!S.air)&&!held;if(blob.visible){const q=(m==='car'?1.7:m==='truck'?2.2:m==='ferry'?4.2:m==='airboat'||m==='foil'&&S.craft===3?1.7:m==='heli'?2.6:.75)*(1+clamp(hh*.03,0,1.6));blob.scale.set(q,m==='car'?q*1.6:m==='ferry'?q*2.6:m==='truck'?q*1.2:m==='airboat'||m==='foil'&&S.craft===3?q*1.7:q,1);blob.position.set(S.x,gy+.06,S.z);if(S.air||WATER(m)||m==='heli')blob.quaternion.setFromAxisAngle(X3,-1.5708);else{blob.quaternion.copy(player.quaternion);blob.rotateX(-1.5708)}blob.material.uniforms.uA.value=.45*(1-clamp(hh/90,0,.6))}
 trails(dt,m,fx,fz);towStep(dt);towAir(dt);idleStep(t);
 if(m==='foil'&&!S.air&&S.speed>7&&Math.random()<dt*14*S.speed/18)puff(S.x-fx*.7,(S.wv||0)+(S.wl||0)+.1,S.z-fz*.7,{s:.2,v:1.2+Math.abs(S.turn)*1.6,up:1.3,c:0xf6fbf8,l:.4,vx:-fx*2,vz:-fz*2});
 if(m==='car'&&S.boosting&&S.speed>18&&Math.random()<dt*24)puff(S.x-fx*3.6,S.y+.7,S.z-fz*3.6,{s:.3,v:.8,g:0,c:0xffd76a,l:.35,grow:.5});
 if(m==='foil'&&S.craft===3&&!S.air&&S.speed>6)for(const o of[-1,1])if(Math.random()<dt*(6+S.speed))puff(S.x+fx*1.5+fz*o*-1.2,(S.wv||0)+.3,S.z+fz*1.5+fx*o*1.2,{s:.42,v:1.4,up:1.6,c:0xf6fbf8,l:.6,vx:fz*-o*5,vz:fx*o*5});
 if(m==='ferry'){/* a broadside of confetti whenever she is under full sail */if(S.boosting&&(S.gunT=(S.gunT||0)-dt)<0){S.gunT=.75;const o=(S.gun=!S.gun)?1:-1,c=Math.cos(S.yaw),q=-Math.sin(S.yaw),u=rand(-5,5),X=S.x+c*o*3.8+fx*u,Z=S.z+q*o*3.8+fz*u;sfx.boom();for(let i=0;i<22;i++)puff(X,S.y+1.4,Z,{s:.20,v:2.4,vy:5,vx:c*o*rand(8,17),vz:q*o*rand(8,17),g:6,c:[0xff4f8a,0x35c4c4,0xffcf3a,0xa86aff,0xfbf4e6][i%5],l:1.7,grow:0,a:1})}
  if(!S.air&&S.speed>1.5&&Math.random()<dt*(6+S.speed*1.4)){const o=rand(-1.6,1.6);puff(S.x+fx*9.5-fz*o,W.waveNow(S.x+fx*9,S.z+fz*9,t)+.3,S.z+fz*9.5+fx*o,{s:.5,v:2,up:1.5,c:0xf8fcfa,l:.6})}}
 /* the lagoon glows where you touch it, once it is dark */
 if((WATER(m))&&palNow.n>.45&&S.x>404&&S.x<448&&S.z<-130&&S.z>-272&&S.speed>4&&!S.air)for(let i=0;i<2;i++)if(Math.random()<dt*26)puff(S.x-fx*rand(0,5)+rand(-1.4,1.4),.12,S.z-fz*rand(0,5)+rand(-1.4,1.4),{s:.32,v:.9,up:.8,g:2,c:0x3af6ff,l:1.3,e:1,a:.85});
 lamp(m,fx,fz);drawGoals(t)}
const LAMP={ride:[1,3,0],rocket:[1,1,0],airboat:[2.2,2,1.3],heli:[.5,1,.8],moto:[1.3,.8,1.1],ebike:[1.3,.5,1],car:[1.1,2.4,1.25],truck:[1.7,2.2,1.35],ferry:[8,9,1.6],rc:[.6,.5,.6],foil:[1.4,.5,.5],foot:[1.6,.2,.45]};
function lamp(m,fx,fz){const l=LAMP[m],k=S.climb||S.glide?0:l[2]*sm(.25,.8,palNow.n);U.uLampK.value=k;U.uLampP.value.set(S.x+fx*l[1],S.y+l[0],S.z+fz*l[1]);U.uLampD.value.set(F0.x,F0.y-(m==='ferry'?.34:.16),F0.z).normalize()}

/* the crawler's axles find the rock on their own while the body lags behind and leans */
const CR={f:0,r:0,l:0,p:0,b:0};function crawl(dt,steer,t){const c=Math.cos(S.yaw),s=Math.sin(S.yaw),h=(u,v)=>floorAt(S.x+c*v+s*u,S.z-s*v+c*u,S.y+1.6),k=1-Math.exp(-dt*14);let f=0,r=0;if(!S.air&&!S.vert){const a=h(-1.5,-1.18),b=h(-1.5,1.18),d=h(1.5,-1.18),e=h(1.5,1.18),lean=((b-a)+(e-d))/4.72;f=clamp((b-a)/2.36-lean,-.42,.42);r=clamp((e-d)/2.36-lean,-.42,.42)}CR.f=lerp(CR.f,f,k);CR.r=lerp(CR.r,r,k);const al=clamp(S.turn*.05*Math.min(1,S.speed/8)+Math.sin(t*23)*.004*Math.min(1,S.speed/4),-.14,.14);CR.l=lerp(CR.l,al,dt*7);CR.p=lerp(CR.p,clamp((S.speed-(CR.v??S.speed))*-.08/Math.max(dt,.01)*.1,-.10,.10),dt*5);CR.v=S.speed;CR.b=lerp(CR.b,S.air?.16:0,dt*8);return{t,roll:S.roll,steer,artF:CR.f,artR:CR.r,lean:CR.l,pitch:CR.p,bob:CR.b}}
function trails(dt,m,fx,fz){const w=WATER(m)&&!S.air,big=m==='ferry'?3.4:1;for(const q of trail)q.t+=dt;while(trail.length&&(trail[trail.length-1].t>2.6||trail.length>=TN))trail.pop();if(w&&S.speed>1.5&&(!trail.length||Math.hypot(trail[0].x+fx*(big>1?12:.6)-S.x,trail[0].z+fz*(big>1?12:.6)-S.z)>.8*big))trail.unshift({b:big,x:S.x-fx*(big>1?12:.6),z:S.z-fz*(big>1?12:.6),rx:Math.cos(S.yaw),rz:-Math.sin(S.yaw),t:0,v:S.speed});
 if(!w&&trail.length&&!trail[0].cut)trail[0].cut=1;for(let i=0;i<TN;i++){const q=trail[Math.min(i,trail.length-1)],o=i*12,c=i*16;if(!q){for(let k=0;k<4;k++)ta[c+k*4+3]=0;continue}const a=q.cut||i>=trail.length?0:(1-q.t/2.6)*Math.min(1,q.v/9),y=W.waveNow(q.x,q.z,S.t)+.06,inn=(.08+q.t*.45)*(q.b||1),ou=(.24+q.t*1.0)*(q.b||1);[[-ou],[-inn],[inn],[ou]].forEach(([d],k)=>{tp[o+k*3]=q.x+q.rx*d;tp[o+k*3+1]=y;tp[o+k*3+2]=q.z+q.rz*d;ta[c+k*4]=.97;ta[c+k*4+1]=.99;ta[c+k*4+2]=.97;ta[c+k*4+3]=a*.8})}
 tg.attributes.position.needsUpdate=true;tg.attributes.aC.needsUpdate=true}
/* ================= sound ================= */
let AC=null,out,mute=false;try{mute=localStorage.getItem('flmute')==='1'}catch(e){}const snd={};
function wake(){if(AC){if(AC.state==='suspended')AC.resume();return}try{AC=new AudioContext()}catch(e){return}out=AC.createGain();out.gain.value=mute?0:.8;out.connect(AC.destination);
 const nb=AC.createBuffer(1,AC.sampleRate*2,AC.sampleRate),d=nb.getChannelData(0);let l=0;for(let i=0;i<d.length;i++){const w=Math.random()*2-1;l=l*.97+w*.03;d[i]=w*.35+l*4*.6}snd.nb=nb;
 const loop=(type,f,q)=>{const s=AC.createBufferSource();s.buffer=nb;s.loop=true;const b=AC.createBiquadFilter();b.type=type;b.frequency.value=f;b.Q.value=q;const g=AC.createGain();g.gain.value=0;s.connect(b).connect(g).connect(out);s.start(0,Math.random());return{b,g}};
 snd.wind=loop('bandpass',500,.6);snd.water=loop('lowpass',900,.3);
 const o=AC.createOscillator(),o2=AC.createOscillator(),mf=AC.createBiquadFilter(),mg=AC.createGain();o.type='sawtooth';o2.type='triangle';mf.type='lowpass';mf.frequency.value=700;mg.gain.value=0;o.connect(mf);o2.connect(mf);mf.connect(mg).connect(out);o.start();o2.start();snd.m={o,o2,mf,mg};
 /* a slow pad that changes chord with the country */
 const pg=AC.createGain(),pf=AC.createBiquadFilter();pf.type='lowpass';pf.frequency.value=650;pg.gain.value=.045;pf.connect(pg).connect(out);snd.pad=[0,1,2,3].map(i=>{const a=AC.createOscillator(),g=AC.createGain();a.type=i%2?'triangle':'sawtooth';g.gain.value=.25;a.connect(g).connect(pf);a.detune.value=(i-1.5)*5;a.start();return a})}
const CH={land:[110,164.8,220,277.2],gulf:[98,146.8,220,293.7],atl:[116.5,174.6,220,293.7],city:[87.3,130.8,207.7,261.6],glade:[82.4,123.5,164.8,196],park:[130.8,164.8,196,261.6],spring:[123.5,185,246.9,311.1],mine:[98,146.8,196,246.9],keys:[116.5,174.6,233.1,293.7]};
function note(f,d,v,type='triangle',at=0,f2){if(!AC||mute)return;f=Math.max(1,f||1);v=Math.max(.0002,v||0);const t=AC.currentTime+at,o=AC.createOscillator(),g=AC.createGain();o.type=type;o.frequency.setValueAtTime(f,t);if(f2)o.frequency.exponentialRampToValueAtTime(f2,t+d);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(v,t+.012);g.gain.exponentialRampToValueAtTime(.0001,t+d);o.connect(g).connect(out);o.start(t);o.stop(t+d+.05)}
function hiss(d,v,f,f2,q=.8,at=0){if(!AC||mute)return;v=Math.max(.0002,v||0);const t=AC.currentTime+at,s=AC.createBufferSource(),b=AC.createBiquadFilter(),g=AC.createGain();s.buffer=snd.nb;b.type='bandpass';b.Q.value=q;b.frequency.setValueAtTime(f,t);b.frequency.exponentialRampToValueAtTime(f2||f,t+d);g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.0001,t+d);s.connect(b).connect(g).connect(out);s.start(t,Math.random());s.stop(t+d)}
const sfx={swap(){note(392,.12,.10);note(587,.16,.10,'triangle',.07)},jump(){hiss(.16,.18,700,1800);note(180,.16,.10,'sine',0,330)},trick(){hiss(.22,.12,900,2600,2)},tick(n){note([523,587,659,784,880,1047][Math.min(5,n-1)],.18,.10)},land(){hiss(.12,.22,260,120);note(90,.12,.14,'sine',0,55)},thud(){hiss(.25,.3,200,80);note(75,.25,.2,'sine',0,40)},splash(k){hiss(.35+k*.5,.22+k*.3,1400,300,.5);hiss(.5+k*.6,.14+k*.2,500,140,.4)},whoosh(){hiss(.6,.28,400,2200,1.4)},chute(){hiss(.35,.3,300,1100,.9);note(220,.3,.06,'sine')},leap(){note(330,.09,.09,'square',0,440)},grab(){hiss(.08,.2,800)},top(){[392,494,587,784].forEach((f,i)=>note(f,.35,.09,'triangle',i*.09))},lip(){hiss(.12,.2,1600,2600,3)},grind(){hiss(.5,.16,3200,2600,6)},fan(){[523,659,784,1047,1319].forEach((f,i)=>note(f,.45,.11,'triangle',i*.085))},bark(){for(const a of[0,.16,.3])note(330,.1,.14,'sawtooth',a,190)},seal(){note(190,.25,.05,'sawtooth',0,150)},thunder(){hiss(2.4,.16,180,60,.5,.9);note(52,1.8,.07,'sine',1.0,32)},whee(){for(let i=0;i<3;i++)note(620+i*130,.7,.022,'triangle',i*.05,430+i*90)},clack(k){hiss(.05,.10*k,1500,700,2)},crunch(){hiss(.22,.26,900,220,1);note(110,.18,.12,'square',0,50)},star(n){[0,1,2].forEach(i=>note([659,784,988,1175,1319][n-1]*(1+i*.25),.4,.08,'triangle',i*.07))},rocket(d){const k=clamp(1-d/520,0,1);hiss(6,.34*k,260,90,.4);note(46,5,.16*k,'sine',0,34)},whistle(){for(const[f,a]of[[311,.05],[392,.045],[466,.035]]){note(f*.97,.9,a,'triangle',0,f);note(f,.5,a*.8,'triangle',.95)}hiss(1.1,.05,1800,2200,2)},boom(){hiss(.5,.05,160,60,.8);note(62,.4,.05,'sine',.1,38);hiss(.5,.018,3200,5000,2,.35)},caw(){note(520,.16,.03,'sawtooth',0,380);note(500,.16,.03,'sawtooth',.24,360)},honk(){note(420,.16,.06,'sawtooth',0,360)},blow(k){hiss(.9,.25*k,900,500,.5)}};
/* ---- the car radio: three small stations, made up on the spot. Only one tune at a time ---- */
const STN=['Neon 88','Cafecito FM','Swamp Rock','Radio off'];let stn=store0('flradio',4,0);
const RAD={n:0,at:0,on:0,ch:0};const stnL=()=>$('radio').textContent=stn===3?'Radio off':'Radio: '+['Neon','Latin','Swamp'][stn];stnL();$('radio').onclick=()=>{stn=(stn+1)%4;keep0('flradio',stn);stnL();toast(STN[stn],1.3);sfx.swap()};
const SONG=[{b:.128,root:[110,87.31,130.81,98],arp:[1,1.5,2,3,2,1.5,2.378,2],bass:[1,0,1,1,0,1,1,0],k:[0,4,8,12],s:[4,12],h:2},{b:.150,root:[98,130.81,146.83,130.81],arp:[2,0,2.52,3,0,2.52,4,0],bass:[1,0,0,1,0,0,1.5,0],k:[0,3,6,8,11,14],s:[3,6,10,12],h:1},{b:.145,root:[82.41,82.41,110,123.47],arp:[2,0,2.378,0,2.67,3,2.378,0],bass:[1,0,1,0,1.5,0,1.78,0],k:[0,8,10],s:[4,12],h:2}];
function radioStep(dt){if(!AC||!out)return;const ride=(S.mode==='car'||S.mode==='truck'||S.mode==='foil'&&S.craft===3)&&stn<3&&!mute;RAD.on=lerp(RAD.on,ride?1:0,Math.min(1,dt*3));if(RAD.on<.05||!ride){RAD.at=0;return}
 if(!RAD.g){RAD.g=AC.createGain();RAD.g.connect(out);const f=RAD.f=AC.createBiquadFilter();f.type='lowpass';f.frequency.value=3200;f.connect(RAD.g)}RAD.g.gain.value=.50*RAD.on;const q=SONG[stn],now=AC.currentTime;if(!RAD.at||RAD.at<now-.4){RAD.at=now+.05;RAD.n=0}
 const v=(f,d,a,ty,t,cut)=>{const o=AC.createOscillator(),g=AC.createGain();o.type=ty;o.frequency.setValueAtTime(f,t);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(a,t+.008);g.gain.exponentialRampToValueAtTime(.0001,t+d);let n=o;if(cut){const b=AC.createBiquadFilter();b.type='lowpass';b.frequency.setValueAtTime(cut,t);b.frequency.exponentialRampToValueAtTime(cut*.4,t+d);n=o.connect(b)}n.connect(g).connect(RAD.f);o.start(t);o.stop(t+d+.03);return o};
 const nz=(d,a,f,t)=>{const s=AC.createBufferSource(),b=AC.createBiquadFilter(),g=AC.createGain();s.buffer=snd.nb;b.type='highpass';b.frequency.value=f;g.gain.setValueAtTime(a,t);g.gain.exponentialRampToValueAtTime(.0001,t+d);s.connect(b).connect(g).connect(RAD.f);s.start(t,Math.random());s.stop(t+d+.02)};
 while(RAD.at<now+.16){const i=RAD.n%16,bar=(RAD.n/16|0)%4,r=q.root[bar],t=RAD.at,bs=q.bass[i%8],ar=q.arp[(i+(bar===3?3:0))%8];if(q.k.includes(i)){const o=v(120,.16,.22,'sine',t);o.frequency.exponentialRampToValueAtTime(42,t+.10)}if(q.s.includes(i))nz(.11,.09,stn===1?2400:1300,t);if(i%q.h===0)nz(.03,.028,6500,t);if(bs)v(r*bs/2,.18,.13,'sawtooth',t,420);if(ar)v(r*ar*(stn===2?1:2),stn===0?.16:.24,.038,stn===1?'triangle':'square',t,stn===0?1900:1300);if(i===0)for(const m of[1,1.189*(bar%2?1.06:1),1.498])v(r*m*2,q.b*15,.018,'sawtooth',t,900);RAD.n++;RAD.at+=q.b}}
let pluck=0;
function sound(dt,zone){if(!AC||!snd.wind)return;const t=AC.currentTime,to=(p,v,k=.15)=>p.setTargetAtTime(v,t,k),v=S.speed,air=S.air?1:0;/* wind only under a canopy or in a long fall, never on wheels */to(snd.wind.g.gain,S.glide?.045:S.mode==='foot'&&air&&S.vy<-10?.06:0,.4);to(snd.wind.b.frequency,380,.4);let near=0;for(const f of W.FALLS)near=Math.max(near,1-Math.hypot(f.end[0]-S.x,f.end[2]-S.z)/70);to(snd.water.g.gain,Math.max(near*.42,L.waterSd(S.x,S.z)<30&&(S.x<-430||S.x>480)?.075:S.mode==='foil'?.018+Math.min(v,20)*.001:S.mode==='ferry'?.03+Math.min(v,20)*.004:0));to(snd.water.b.frequency,near>.1?1500:420+v*14);
 /* [idle Hz, flat-out Hz, loudness, muffle]: flat out is only as busy as an engine cruising in top gear. Pedal bikes, electric or not, have no motor sound */
 const mt={car:[30,55,.075,380],truck:[26,48,.09,340],moto:[44,74,.05,420],airboat:[38,66,.08,420],heli:[36,46,.07,300],ferry:[22,34,0,260],rc:[80,125,.007,420],foil:S.craft===1?[36,60,.05,420]:S.craft===3?[28,52,.085,360]:[58,78,S.craft===2?0:.006,260]}[S.mode];if(mt&&(v>.5||S.mode==='heli')){const f=mt[0]+(mt[1]-mt[0])*Math.pow(clamp(v/(M[S.mode]?.b||30),0,1),.7);to(snd.m.o.frequency,f,.25);to(snd.m.o2.frequency,f*1.5,.25);to(snd.m.mf.frequency,mt[3]);to(snd.m.mg.gain,mt[2]*(.6+.4*Math.min(1,v/20)),.25)}else to(snd.m.mg.gain,0);
 const c=CH[zone]||CH.land;snd.pad.forEach((o,i)=>to(o.frequency,c[i],1.2));pluck-=dt;if(pluck<0){pluck=rand(.5,2.4);const n=c[(Math.random()*4)|0]*[2,2,4,3][(Math.random()*4)|0];note(n,1.8,.028,'sine');note(n*2,1.2,.009,'sine',.02)}}
/* ================= camera ================= */
const camT=V(),camP=V();let camInit=false,zoomF=1;const ZOOMS=[['Close',1],['Mid',1.6],['Far',2.5],['Sky',4.4]];let zoomI=1;try{const z=localStorage.getItem('flzoom');if(z!==null&&ZOOMS[+z])zoomI=+z}catch(e){}
$('zoom').onclick=()=>{zoomI=(zoomI+1)%4;zoomF=1;try{localStorage.setItem('flzoom',zoomI)}catch(e){}$('zoom').textContent='Zoom: '+ZOOMS[zoomI][0]};$('zoom').textContent='Zoom: '+ZOOMS[zoomI][0];
function lens(){camera.fov=innerWidth<innerHeight?62:48;camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix()}lens();
const DIST={ebike:10.5,moto:11.5,car:13.5,truck:16,airboat:14.5,ferry:32,rc:9,foil:12.5,foot:10,heli:21,ride:17,rocket:24};let camD=14,pitchK=0,hillK=0;
/* lazy chase: eases round behind you, holds still on foot, in the air and on walls, and for a while after you move the view yourself */
let chase=true,backT=0,swing=0;try{chase=localStorage.getItem('ramblerscam')!=='free'}catch(e){}
const camLabel=()=>$('cam').textContent='Cam: '+(chase?'Follow':'Free');$('cam').onclick=()=>{chase=!chase;look0=-9;try{localStorage.setItem('ramblerscam',chase?'follow':'free')}catch(e){}camLabel()};camLabel();
function chaseCam(dt){const d=wrap(S.yaw-camYaw),go=S.speed>3&&!S.climb&&!S.vert&&(!S.air||S.glide)&&(S.mode!=='foot'||S.glide||S.speed>6)&&S.mode!=='rocket'&&!look&&S.t-look0>(S.mode==='ride'?1.2:3)&&!inPipe(S.x,S.z,4);backT=go&&Math.abs(d)>2.3?backT+dt:0;const turn=go&&(Math.abs(d)<=2.3||backT>1.2);swing=turn?Math.min(1,swing+dt*1.2):0;if(turn)camYaw+=clamp(d*1.5,-1.5,1.5)*swing*dt*(S.mode==='foot'?.5:1)}
function follow(dt){if(S.fpv){FPV.seat(dt);return}const m=S.mode,high=S.y-floorAt(S.x,S.z,S.y+1);if(chase)chaseCam(dt);if(look)look0=S.t;
 if(S.climb)camYaw+=wrap(S.yaw-camYaw)*Math.min(1,dt*2.4);
 camD=lerp(camD,(DIST[m]+(towing()?4.5:0)+(m==='foil'&&S.craft===3?4:0)-(S.tube>.2?3:0))*(S.glide?1.6:S.climb?1.4:1)*(1+(S.air?0:Math.min(.20,S.speed/130))),Math.min(1,dt*2.5));const d=camD*ZOOMS[zoomI][1]*zoomF,cliff=m==='foot'&&(high>10||S.climb);pitchK=lerp(pitchK,S.climb?-.22:cliff?.22:S.tube>.2?-.24:S.pocket>.4?-.10:0,Math.min(1,dt*2));/* tip with the hill: look up a climb, look down a descent */
 const cx=Math.sin(camYaw)*13,cz=Math.cos(camYaw)*13,hill=S.climb||HELD(m)||high>14||waterY(S.x,S.z)!==null||inPipe(S.x,S.z,4)?0:Math.atan((ground(S.x-cx,S.z-cz)-ground(S.x+cx,S.z+cz))/26);hillK=lerp(hillK,clamp(hill,-.5,.5),Math.min(1,dt*1.6));const pt=clamp(camPitch+pitchK-hillK*(hillK>0?.85:.35)+(ZOOMS[zoomI][1]>2?.16:0),S.climb?.08:-.2,1.35);
 const wet=WATER(m)&&!S.air;S.cy=S.cy===undefined||Math.abs(S.cy-S.y)>12?S.y:lerp(S.cy,S.y,1-Math.exp(-dt*(wet?1.6:S.air?16:22)));camT.set(S.x,S.cy+(m==='rc'?1.2:m==='car'?1.7:m==='truck'||m==='heli'?2.4:m==='ferry'?6:m==='rocket'?0:1.5),S.z);const cp=Math.cos(pt)*d,ah=S.climb?0:d*.30*(1-sm(.5,1.1,pt)),up=S.climb?1:d*.085;camA.set(S.x-Math.sin(camYaw)*ah,camT.y+up,S.z-Math.cos(camYaw)*ah);camP.set(S.x+Math.sin(camYaw)*cp,camT.y+Math.sin(pt)*d,S.z+Math.cos(camYaw)*cp);
 /* rise over banks and hummocks; a cliff is not worth climbing for, the window through it does that */
 let y=camP.y;if(!S.climb)for(let i=3;i<=12;i++){const t=i/12,h=ground(lerp(camT.x,camP.x,t),lerp(camT.z,camP.z,t))+1.2;if(h<camT.y+9)y=Math.max(y,camT.y+(h-camT.y)/t)}camP.y=Math.min(y,camT.y+d*1.1);{const h=ground(camP.x,camP.z);if(h<camT.y+14)camP.y=Math.max(camP.y,h+1.4);if(waterY(camP.x,camP.z)!==null)camP.y=Math.max(camP.y,2.6+W.waveNow(camP.x,camP.z,S.t))}
 /* under an arch come in a little. If that would put the camera on your back, stay out and let the slot through the rock open instead */
 {let k=1;if(!S.climb){const n=20;for(let i=3;i<=n;i++){const t=i/n;if(W.solidAt(lerp(camT.x,camP.x,t),lerp(camT.y+.5,camP.y,t)-.3,lerp(camT.z,camP.z,t))){k=Math.max(Math.min(1,7/d),(i-1.6)/n);break}}}if(k<.62)k=1;pullK=k<pullK?lerp(pullK,k,1-Math.exp(-dt*11)):lerp(pullK,k,1-Math.exp(-dt*1.6));if(pullK<.995){camP.x=lerp(camT.x,camP.x,pullK);camP.z=lerp(camT.z,camP.z,pullK);camP.y=lerp(camT.y+1.1*(1-pullK),camP.y,pullK);camA.x=lerp(S.x,camA.x,pullK);camA.z=lerp(S.z,camA.z,pullK)}}
 /* move with the rider first, then ease: an uneven frame can no longer jerk the picture */
 const rig=!(S.vert||S.climb),jx=S.x-(S.pcx??S.x),jz=S.z-(S.pcz??S.z);S.pcx=S.x;S.pcz=S.z;if(rig){const k=1-Math.exp(-dt*2.5);S.lvx=lerp(S.lvx||0,-Math.sin(S.yaw)*S.speed,k);S.lvz=lerp(S.lvz||0,-Math.cos(S.yaw)*S.speed,k);if(Math.hypot(jx,jz)<6){camera.position.x+=jx;camera.position.z+=jz;cL.x+=jx;cL.z+=jz}camP.x-=S.lvx*.15;camP.z-=S.lvz*.15;camA.x-=S.lvx*.06;camA.z-=S.lvz*.06}
 if(!camInit||camera.position.distanceTo(camP)>90){camera.position.copy(camP);cL.copy(camA);camInit=true;hillK=clamp(hill,-.8,.9)}else{camera.position.lerp(camP,1-Math.exp(-dt*6));cL.lerp(camA,1-Math.exp(-dt*14))}camera.lookAt(cL)}
let look0=-9,pullK=1;const cL=V(),camA=V();
/* are you really hidden? Check a few times a second, wait a moment, and open along the whole route: about 15 m behind and 26 m ahead */
const CUTR={rc:6,foot:6.5,car:8.5,truck:9,ferry:14,airboat:8,heli:9,ride:6};let cutT=0,cutN=0,cutHid=0;
/* the way you came and the way you can go: feel along the ground a few metres at a time, bending round corners */
const routeV=V();function route(sign,n,to,snap){let x=S.x,z=S.z,y=S.y,h=S.yaw+(sign<0?Math.PI:0);const fly=S.air&&S.y-floorAt(x,z,y+1)>12;for(let i=0;i<n;i++){let ok=false;for(const o of fly?[0]:[0,.3,-.3,.6,-.6,.95,-.95]){const a=x-Math.sin(h+o)*4.4,b=z-Math.cos(h+o)*4.4,w=waterY(a,b),f=Math.max(floorAt(a,b,y+1.6),w===null?-99:w);if(!fly&&f-y>2.8)continue;x=a;z=b;if(!fly)y=lerp(y,Math.max(f,y-4),.8);h+=o*.8;ok=true;break}if(!ok)break}routeV.set(x,y+1,z);if(to.distanceTo(routeV)>45)to.copy(routeV);else to.lerp(routeV,snap)}
function porthole(dt){if(cutHid>0||cutN>.02){const k=cutN<.05?1:1-Math.exp(-dt*5);route(1,6,U.uPb.value,k);route(-1,4,U.uPa.value,k)}if((cutT-=dt)<0){cutT=.09;const e=U.uEye.value,h=S.mode==='ferry'?5:1.3;let hid=false;if(!S.climb&&S.started!==0){const c=(y,s)=>W.hides(e.x,e.y,e.z,S.x+Math.cos(camYaw)*s,S.y+y,S.z-Math.sin(camYaw)*s);hid=c(h,0)&&(c(h*.5,.5)||c(h*.5,-.5))}if(S.tube>.1)hid=true;cutHid=hid?Math.min(4,cutHid+1):Math.max(0,cutHid-1)}
 const v=cutHid>0||XR.on;for(const k in rides)if(rides[k].ghost)rides[k].ghost.visible=v;if(me.rig.ghost)me.rig.ghost.visible=v;
 if(S.fpv)cutHid=0;const on=cutHid>=3?1:cutHid===0?0:cutN>.5?1:0;cutN=lerp(cutN,on,1-Math.exp(-dt*(on?7:9)));U.uCut.value=S.fpv?0:cutN*(CUTR[S.mode]||7);const e=U.uEye.value;U.uDark.value=cutN>.05&&ground(e.x,e.z)>e.y?Math.min(1,cutN*1.5):0}
/* ================= words on screen ================= */
let toastT=0,bannerT=0,hudT=0,zone='',vrDirty=true;
function toast(m,s=1.6){$('toast').textContent=m;$('toast').style.opacity=1;toastT=s;vrDirty=true}
function banner(a,b){$('banner').innerHTML='';const x=document.createElement('b');x.textContent=a;const y=document.createElement('span');y.textContent=b;$('banner').append(x,y);$('banner').style.opacity=1;bannerT=2.1;vrDirty=true}
const PLACES=[['Ybor',14,-140,30],['Tampa Riverfront',-56,-90,52],['The Pipeline',548,30,66],['Mermaid Rock',W.MERMAID.x,W.MERMAID.z,9],['Crystal Springs',-92,-312,44],['Launch Pad',L.ROCKET.x,L.ROCKET.z,30],['Ponce Light',520,-240,18],['Mount Trashmore',L.TRASH.x,L.TRASH.z,46],['Airboat Alley',222,216,18],['Last Key',192,404,30],['Lake Okeechobee',262,146,64],['The Giant Orange',232,-78,18],['St Pete',-280,2,40]];
const zoneAt=(x,z)=>{for(const[n,a,b,q]of PLACES)if(Math.hypot(x-a,z-b)<q)return n;const w=L.waterSd(x,z);if(L.kivaD(x,z)<6)return'Dog Beach';if(L.gladeD(x,z)<2)return'The Everglades';if(L.mudD(x,z)<4)return'Bog Standard Mud Park';if(L.phosD(x,z)<4)return'The Boneyard';if(L.parkD(x,z)<4)return'Gator Gulch Park';if(L.speedU(x,z)<18)return'Sunshine Speedway';if(S.y>9&&deckHere()&&x<-150&&z>30)return'Skyway Bridge';if(z<-270&&L.runSd(x,z)<6)return'Spring Run';if(L.hillsSd(x,z)<4)return'Hillsborough River';if(L.boxD(x,z,404,450,-276,-130)<0)return'Banana River';
 if(w<0){if(x<-400&&z<60)return'The Gulf';if(x<-352&&z<60)return'Intracoastal';if(x<-100&&z>-140&&z<200)return'Tampa Bay';if(z>345&&x>120)return'Florida Bay';if(z>240&&x<120)return'Ten Thousand Islands';if(x>470)return z>190?'Flamingo Beach':'The Atlantic';return'The Gulf'}
 if(x<-396)return z<60?'Gulf Beach':'Fort Beach';if(x>484&&z>186)return'Flamingo Beach';if(L.beachDrive(x,z))return'Speedway Beach';if(x>468)return z<-120?'Space Coast':'Surf Coast';if(z>352)return'The Keys';if(L.boxD(x,z,222,338,-208,-82)<0)return'Orange Groves';if(x>396&&z>196)return'Downtown Flamingo';if(z<-230)return'Pine Flatwoods';if(x<-256)return'Pinellas';return z>180?'Alligator Alley':'The Prairie'};
function hud(dt){if((toastT-=dt)<=0)$('toast').style.opacity=0;if((bannerT-=dt)<=0)$('banner').style.opacity=0;if((feedT-=dt)<=0)$('feed').classList.remove('on');if((hudT-=dt)>0)return;hudT=XR.on?.22:.12;MM.draw();
 const z=zoneAt(S.x,S.z);if(z!==zone){zone=z;$('place').textContent=z;$('place').classList.remove('in');void $('place').offsetWidth;$('place').classList.add('in');vrDirty=true}
 const g=goal();if(g){const q=next(g),d=Math.hypot(q.x-S.x,q.z-S.z);$('gt').textContent=g.t;$('gs').textContent=`${g.pts?gotN(g)+' of '+g.pts.length:g.h} · ${Math.round(d)}\u00a0m`;$('arw').setAttribute('transform',`rotate(${(wrap(camYaw-Math.atan2(S.x-q.x,S.z-q.z))*180/Math.PI).toFixed(0)})`)}else{$('gt').textContent='Every stamp earned';$('gs').textContent='The whole state is yours'}
 $('pts').textContent=(save.score||0).toLocaleString();{const n=Math.min(5,Math.floor(S.fame||0)),f=$('fame');if(f.dataset.n!==n+''){f.dataset.n=n;f.textContent='★★★★★';f.innerHTML='<b>'+'★'.repeat(n)+'</b>'+'★'.repeat(5-n)}f.style.opacity=S.fame>.05?1:.0}$('bDown').hidden=S.mode!=='heli';$('bJump').firstChild.style.fontSize=HELD(S.mode)?'16px':'';$('bJump').firstChild.textContent=S.mode==='heli'?(S.hAlt<1.6?'Hop out':'Jump out'):S.mode==='ride'||S.mode==='rocket'?'Jump out':S.climb?'Leap':S.air?'Trick':'Jump';$('bBoost').firstChild.textContent=S.mode==='heli'?'Up':S.climb?'Let go':S.glide?'Cut':canGlide()?'Chute':S.mode==='ferry'&&!S.air&&dockNear()?'Dock':'Boost';
 const mt=S.glide?['Height',clamp((S.y-floorAt(S.x,S.z,S.y))/130,0,1)]:S.climb?['Climbing',clamp(S.y/125,0,1)]:S.tube>.2?['In the barrel',clamp(S.tube/4,0,1)]:S.mode==='rocket'?['Altitude',clamp(S.y/330,0,1)]:S.mode==='foil'&&(S.pocket>.15||openAt(S.x,S.z)>.3)?[S.pocket>.15?'On the face':'Swell',clamp((S.wv||0)/4.5,0,1)]:null;$('meter').hidden=!mt;if(mt){$('mN').textContent=S.tube>.2?mt[0]+' · '+S.tube.toFixed(1)+' s':WATER(S.mode)?mt[0]:mt[0]+` · ${Math.round(Math.max(0,S.y-(S.glide?floorAt(S.x,S.z,S.y):0)))} m`;$('mB').style.width=(mt[1]*100).toFixed(0)+'%'}if(XR.on)vrDirty=true}
/* ================= the map ================= */
const MAP={open:false,sel:0,c:document.createElement('canvas'),big:null,toggle(v){this.open=v??!this.open;$('map').hidden=!this.open||XR.on;if(this.open){this.draw();sfx.swap();const m=$('map');m.scrollLeft=(S.x-L.X0)/1118*m.scrollWidth-m.clientWidth/2}vrDirty=true},
 base(){const w=1118,h=Math.round(1118*(L.Z1-L.Z0)/(L.X1-L.X0)),k=(L.X1-L.X0)/1118,c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d'),im=x.createImageData(w,h),R=W.colorAt,s=L.SUN;for(let j=0;j<h;j++)for(let i=0;i<w;i++){const X=L.X0+i*k,Z=L.Z0+j*k,y=W.land(X,Z),o=(j*w+i)*4;let r,g,b;const wy=waterY(X,Z);if(wy!==null||y<0){const d=clamp(((wy||0)-y)/3,0,1);const q=Math.floor(d*3)/3;r=95-62*q;g=186-66*q;b=190-30*q}else{const c=R(X,Z),dx=W.land(X-2,Z)-W.land(X+2,Z),dz=W.land(X,Z-2)-W.land(X,Z+2),l=Math.hypot(dx,4,dz),n=(dx*s[0]+4*s[1]+dz*s[2])/l,k=n<.18?.62:n<.60?.92:1.12;r=c[0]*k;g=c[1]*k;b=c[2]*k}im.data[o]=r;im.data[o+1]=g;im.data[o+2]=b;im.data[o+3]=255}x.putImageData(im,0,0);
  x.lineCap=x.lineJoin='round';const path=(p,wd,co)=>{x.strokeStyle=co;x.lineWidth=wd;x.beginPath();p.forEach((q,i)=>x[i?'lineTo':'moveTo']((q[0]-L.X0)/k,(q[1]-L.Z0)/k));x.stroke()};for(const r of L.ROADS)path(r.p,8,'#4a4256');for(const r of L.ROADS)path(r.p,4,'#ffd98a');for(const t of L.TRAILS)path(t.p,1.8,'rgba(255,246,220,.85)');for(const c of L.COASTERS)path([...c.P,c.P[0]].map(p=>[p[0],p[2]]),2.6,c.k==='wood'?'#fff6e0':'#ff4f8a');for(const b of L.BUILD){x.fillStyle='#'+b[5].toString(16).padStart(6,'0');x.strokeStyle='#4a3a6a';x.lineWidth=1.2;x.beginPath();x.rect((b[0]-b[2]/2-L.X0)/k,(b[1]-b[3]/2-L.Z0)/k,b[2]/k,b[3]/k);x.fill();x.stroke()}for(const d of L.DECKS)path([d.a,d.b],5,'#4a4256'),path([d.a,d.b],2.4,'#fff3d6');
  for(let i=0;i<620;i++){const q=(i*37)%W.tiles.length,t=W.tiles[q],pr=t.props[(i*13)%Math.max(1,t.props.length)];if(!pr)continue;x.fillStyle=['saw','oats','palmetto'].includes(W.kindName(pr.k))?'#b8b04a':'#3f8a55';const a=(pr.x-L.X0)/k,b=(pr.z-L.Z0)/k;x.beginPath();x.moveTo(a,b-9);x.lineTo(a+4,b+2);x.lineTo(a-4,b+2);x.fill()}return c},
 draw(){this.big=this.big||this.base();const c=this.c,w=c.width=1118,h=c.height=this.big.height+120,x=c.getContext('2d'),H0=this.big.height,k=(L.X1-L.X0)/1118,px=X=>(X-L.X0)/k,pz=Z=>(Z-L.Z0)/k;x.fillStyle='#fff3e2';x.fillRect(0,0,w,h);x.drawImage(this.big,0,0);const f=(s,wt=800)=>`${wt} ${s}px "National Park",Arial,sans-serif`;
  STAMPS.forEach(s=>{const a=px(s.x),b=pz(s.z);x.fillStyle=has(s.id)?'#f0447f':'rgba(255,248,230,.95)';x.strokeStyle='#3a2360';x.lineWidth=2.5;x.beginPath();for(let k=0;k<10;k++){const r=k%2?5:11,t=k*.628-1.57;x.lineTo(a+Math.cos(t)*r,b+Math.sin(t)*r)}x.closePath();x.fill();x.stroke()});
  this.hit=[];L.SPOTS.forEach((s,i)=>{const o=s.l||[0,0],a=clamp(px(s.x)+o[0],96,w-112),b=clamp(pz(s.z)+o[1],60,H0-10);x.font=f(25);const tw=x.measureText(s.n).width+28,sel=(XR.on||this.pad)&&i===this.sel;let by=b-32;x.fillStyle=sel?'#f0447f':'#fff6e0';x.strokeStyle='#3a2360';x.lineWidth=3;x.beginPath();x.roundRect(a-tw/2,by-18,tw,36,9);x.fill();x.stroke();x.beginPath();x.moveTo(a-8,by+17);x.lineTo(a,by+30);x.lineTo(a+8,by+17);x.fill();x.stroke();x.fillRect(a-8,by+13,16,5);x.fillStyle=sel?'#fff6e0':'#3a2360';x.textAlign='center';x.textBaseline='middle';x.fillText(s.n,a,by+1);this.hit.push([a-tw/2-8,by-25,tw+16,62,i])});
  x.save();x.translate(px(clamp(S.x,L.X0+16,L.X1-16)),pz(clamp(S.z,L.Z0+16,L.Z1-16)));x.rotate(-S.yaw);x.fillStyle='#f0a92b';x.strokeStyle='#2a1f2e';x.lineWidth=4;x.beginPath();x.moveTo(0,-20);x.lineTo(14,14);x.lineTo(0,7);x.lineTo(-14,14);x.closePath();x.stroke();x.fill();x.restore();
  x.fillStyle='#fff3e2';x.fillRect(0,H0,w,120);x.fillStyle='#f0447f';x.fillRect(0,H0,w,6);x.fillStyle='#3a2360';x.textAlign='left';x.textBaseline='middle';x.font=f(46);x.fillText('FLORIDA',30,H0+62);x.font=f(25,500);x.textAlign='right';const s=L.SPOTS[this.sel];x.fillText(XR.on||this.pad?`${s.n}. A to go, X to close`:`${Object.keys(save.st).length} of ${STAMPS.length} stamps. Tap a sign to go there.`,w-30,H0+62);
  if(this.tex)this.tex.needsUpdate=true;const v=$('mapC');v.width=w;v.height=h;v.getContext('2d').drawImage(c,0,0)}};
const MM=MiniMap({open:W.area.open,ink:"#3a2360",off:"#7fb8c8",base:()=>MAP.big=MAP.big||MAP.base(),x0:L.X0,z0:L.Z0,x1:L.X1,z1:L.Z1,me:()=>S,goal:()=>{const g=goal();return g?next(g):null},marks:()=>STAMPS.map(s=>[s.x,s.z,has(s.id)]),span:()=>S.speed>34||S.y>70?210:125,tap:()=>MAP.toggle(true)});$('goal').after(MM.c);
$('mapB').onclick=()=>MAP.toggle();$('mapX').onclick=()=>MAP.toggle(false);
$('mapC').onclick=e=>{const r=e.target.getBoundingClientRect(),H=e.target.height,k=Math.min(r.width/1118,r.height/H),ox=(r.width-1118*k)/2,oy=(r.height-H*k)/2,x=(e.clientX-r.left-ox)/k,y=(e.clientY-r.top-oy)/k;let b=null,bd=1e9;for(const[a,q,w,h,i]of MAP.hit){const d=Math.hypot(Math.max(0,a-x,x-a-w),Math.max(0,q-y,y-q-h));if(d<bd){bd=d;b=i}}if(bd<26)travel(b)};
function releaseAll(){for(const T of F.trains)if(T.taken){T.taken=0;T.s=T.st;T.v=0;T.wait=6}F.rocket.ride=0;S.rk=S.offC=S.rock=S.sky=0;S.tube=0;S.ws=undefined;S.vx=S.vz=undefined;S.coT=S.t+1.5;S.padOut=null}
function travel(i){const s=L.SPOTS[i];Object.assign(S,{x:s.x,z:s.z,yaw:s.yaw,vy:0,speed:0,air:false,climb:null,glide:false,vert:null,trick:null,combo:[],turn:0,jam:0,jams:0,slide:null,fy:undefined,wv:undefined,wvv:0,cy:undefined,bank:0,vg:0,psF:0,stick:undefined,high:0,airT:0,cool:.3});camYaw=s.yaw;releaseAll();const w=waterY(S.x,S.z);S.y=w!==null?0:floorAt(S.x,S.z,99);nrm.set(0,1,0);trail.length=0;camInit=false;MAP.toggle(false);S.mode='';setMode(pick(S.x,S.z,S.y));S.fresh=1;if(WATER(S.mode))S.speed=10;idleStep(S.t);S.fresh=0;S.offB=s.k==='pier'?0:1;auto();palette(S.x,S.z,1,S);pin=null;hudT=0;S.gone=0;if(S.mode==='car')TOW.on=0;if(XR.on)recentre();W.lod(S.x,S.z)}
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
const FPV=FirstPerson(THREE,{S,XR,camera,rig,stage,holder,player,renderer,hudM,mapM,QC,me:()=>me.g,map:()=>MAP.open,eye:{ride:[0,1.75,.1],rocket:[0,1.7,.2]},can:()=>S.glide?'glide':HELD(S.mode)?S.mode:'',lens,reset:()=>{camInit=false},recentre,getYaw:()=>camYaw,setYaw:v=>{camYaw=v},getPitch:()=>camPitch,setPitch:v=>{camPitch=v},toast,swap:()=>sfx.swap()});
const CRAFT=CraftButton({next:()=>nextCraft(),go:()=>swapCraft()});
function drawVR(){if(!vrDirty)return;vrDirty=false;const x=hx,f=(s,w=800)=>`${w} ${s}px "National Park",Arial,sans-serif`;x.clearRect(0,0,768,300);x.fillStyle='rgba(251,240,217,.96)';x.beginPath();x.roundRect(4,4,760,292,22);x.fill();x.strokeStyle='#3a2360';x.lineWidth=5;x.stroke();x.fillStyle='#f0447f';x.fillRect(7,58,754,5);x.textBaseline='middle';x.textAlign='left';x.fillStyle='#3a2360';x.font=f(33);x.fillText(zone,28,33);x.textAlign='right';x.fillText((save.score||0).toLocaleString(),740,33);x.textAlign='left';x.font=f(38);const g=goal();x.fillText(g?g.t:'Every stamp earned',28,98,712);x.font=f(29,500);x.fillText($('gs').textContent+(XR.fps?` · ${XR.fps} fps`:''),28,142,712);
 x.fillStyle='#f0447f';x.font=f(38);const a=toastT>0?$('toast').textContent:bannerT>0?$('banner').textContent:S.climb?'A: leap   B: let go':FPV.can()?(S.fpv?'Y: outside view':'Y: first person'):nextCraft()?'Y: change to '+nextCraft().toLowerCase():canGlide()?'B: open the chute':'';x.fillText(a,28,196,712);const mt=!$('meter').hidden;if(mt){x.fillStyle='#3a2360';x.font=f(26,500);x.fillText($('mN').textContent,28,243,340);x.fillStyle='#e6d3ad';x.fillRect(380,230,356,26);x.fillStyle='#f0a92b';x.fillRect(380,230,356*parseFloat($('mB').style.width||0)/100,26)}htex.needsUpdate=true}
function controlsXR(dt,fr){const ses=renderer.xr.getSession();if(!ses)return;GameShell.readHands(renderer,hands,fr,PAD3?PAD3.grips:undefined);for(const h of['left','right'])if(!hands.some(c=>c.userData.side===h))XR.prev[h]=null;input.x=input.y=0;input.boost=false;input.down=false;for(const c of hands){const s=c.userData.src,g=s&&s.gamepad;if(!g)continue;const h=s.handedness,now=g.buttons.map(b=>b.pressed),was=XR.prev[h]||[],hit=i=>now[i]&&!was[i],ax=g.axes[2]||0,ay=g.axes[3]||0;
  if(hit(0)){if(MAP.open)travel(MAP.sel);else boostTap()};if(now[0])input.boost=true;if(now[1])input.down=true;
  if(h==='left'){if(MAP.open){if(Math.hypot(ax,ay)>.6){if(!XR.pick){XR.pick=1;const a=L.SPOTS[MAP.sel];let b=-1,bd=1e9;L.SPOTS.forEach((q,i)=>{if(i===MAP.sel)return;const dx=q.x-a.x,dz=q.z-a.z,d=Math.hypot(dx,dz),k=(dx*ax+dz*ay)/(d*Math.hypot(ax,ay));if(k>.35&&d/(k*k)<bd){bd=d/(k*k);b=i}});if(b>=0){MAP.sel=b;MAP.draw()}}}else XR.pick=0}else if(Math.hypot(ax,ay)>.15){input.x=ax;input.y=ay}if(hit(4))window.__vrm?.toggle();if(hit(5)&&!FPV.toggle()&&!swapCraft())$('goal').onclick()}
  else{if(Math.abs(ax)<.3)XR.flick=false;else if(Math.abs(ax)>.7&&!XR.flick){XR.flick=true;camYaw-=Math.sign(ax)*Math.PI/4;S.stick=undefined;recentre()}if(Math.abs(ay)>.6&&Math.abs(ax)<.5)XR.U=clamp(XR.U*(1+ay*dt),15,80);if(hit(3)){camYaw=S.yaw;recentre();S.stick=undefined}if(hit(4)){if(MAP.open)travel(MAP.sel);else doJump()}if(hit(5))boostTap()}XR.prev[h]=now}}
const LEASH=9;function recentre(){XR.cx=S.x;XR.cz=S.z;XR.y=S.y}
function xrFollow(dt){if(S.climb&&!XR.cl)camYaw=Math.round((S.yaw-camYaw)/(Math.PI/4))*Math.PI/4+camYaw;XR.cl=!!S.climb;if(XR.cx===undefined||Math.hypot(S.x-XR.cx,S.z-XR.cz)>70)recentre();const dx=S.x-XR.cx,dz=S.z-XR.cz,d=Math.hypot(dx,dz);if(d>LEASH){const k=Math.min(1,dt*6)*(d-LEASH)/d;XR.cx+=dx*k;XR.cz+=dz*k}XR.y=lerp(XR.y,S.y,Math.min(1,dt*(S.vert&&S.high>14?6:S.air?(S.glide?2:S.vy<-8?2.8:.7):2)))}
const eyeV=V(),meV=V();function clearOf(mesh,hw,hh,dt){mesh.updateWorldMatrix(true,false);eyeV.setFromMatrixPosition(renderer.xr.getCamera().matrixWorld);mesh.worldToLocal(eyeV);let c=1;for(const u of[.5,2.2,3.6]){mesh.worldToLocal(meV.set(S.x,S.y+u,S.z));const k=eyeV.z/(eyeV.z-meV.z);if(k>0&&k<3){const x=eyeV.x+(meV.x-eyeV.x)*k,y=eyeV.y+(meV.y-eyeV.y)*k;if(Math.abs(x)<hw+.1&&Math.abs(y)<hh+.1)c=0}}const m=mesh.material;m.transparent=true;m.opacity=lerp(m.opacity,c,Math.min(1,dt*14));mesh.visible=m.opacity>.03}
function frameRig(fr,dt){if(FPV.rig(fr,dt))return;if(!XR.placed&&fr){const p=fr.getViewerPose(renderer.xr.getReferenceSpace());if(p){const m=p.transform.matrix;let fx=-m[8],fz=-m[10];const l=Math.hypot(fx,fz)||1;fx/=l;fz/=l;XR.face=Math.atan2(-fx,-fz);XR.T.set(m[12]+fx*.74,clamp(m[13]-.86,.25,1),m[14]+fz*.74);XR.placed=true;recentre()}}
 const yaw=camYaw-XR.face,c=Math.cos(yaw),s=Math.sin(yaw),q=XR.U,T=XR.T;rig.scale.setScalar(q);rig.rotation.y=yaw;rig.position.set(XR.cx-q*(T.x*c+T.z*s),XR.y-q*T.y,XR.cz-q*(-T.x*s+T.z*c));stage.position.copy(T);stage.rotation.y=XR.face;hudM.position.set(-.76,.98,-.3);hudM.scale.setScalar(.8);hudM.rotation.set(.18,.82,0,'YXZ');mapM.visible=MAP.open;mapM.position.set(0,.80,-.32);mapM.rotation.x=-.12;
 if(QC){QC.panel.position.set(-.76,.79,-.3);QC.panel.scale.setScalar(.7);QC.panel.rotation.set(.04,.82,0,'YXZ');QC.update(renderer.xr.getCamera(),hands.filter(h=>h.userData.src).map(h=>({hand:h.userData.src.handedness,obj:h})));clearOf(QC.panel,.35,.1,dt)}clearOf(hudM,.3,.12,dt);const far=1700/q;if(Math.abs(camera.far-far)>1){camera.near=.05;camera.far=far;camera.updateProjectionMatrix()}}
const dim=Comfort(THREE,{camera,rig,XR,busy:()=>MAP.open});
$('vr').onclick=async()=>{wake();try{const ses=await navigator.xr.requestSession('immersive-vr',{optionalFeatures:['local-floor']});XR.on=true;S.started=1;XR.placed=false;XR.prev={};MAP.toggle(false);rig.add(camera);camera.position.set(0,0,0);camera.quaternion.identity();renderer.xr.setFramebufferScaleFactor(1);XR.q=-1;quality(0);await renderer.xr.setSession(ses);if(ses.updateTargetFrameRate&&ses.supportedFrameRates&&Array.from(ses.supportedFrameRates).includes(72))ses.updateTargetFrameRate(72).catch(()=>{});U.uCalm.value=1;U.uSea.value=swell.k=.72;ses.addEventListener('end',()=>{XR.on=false;U.uCalm.value=0;U.uSea.value=swell.k=1;dim.off();MAP.toggle(false);scene.add(camera);camera.near=.3;camera.far=3200;lens();W.lodCfg.near=34;W.thin([1,.7,.5][FLAT.q]);F.crowd.k=[1,.7,.4][FLAT.q];camInit=false;rig.position.set(0,0,0);rig.rotation.set(0,0,0);rig.scale.setScalar(1)})}catch(e){toast('VR could not start')}};
/* headset detail: starts lush, and trims itself a step at a time if the frame rate sags */
const QUAL=[[34,0,430,1,1,.5],[34,0,360,.7,.6,.75],[30,0,300,.45,.3,1]];
function quality(q){if(XR.q===q)return;XR.q=q;const a=QUAL[q];W.lodCfg.near=a[0];renderer.xr.setFoveation(a[5]);W.thin(a[3]);F.crowd.k=a[4];XR.low=0}
function pace(now){XR.n=(XR.n||0)+1;if(!XR.t0){XR.t0=now;return}if(now-XR.t0<1000)return;XR.fps=Math.round(XR.n*1000/(now-XR.t0));XR.n=0;XR.t0=now;XR.age=(XR.age||0)+1;XR.low=XR.fps<65&&XR.age>4?(XR.low||0)+1:0;if(XR.on){if(XR.low>=3&&XR.q<2){quality(XR.q+1);XR.age=1}}else{FLAT.bad=XR.fps<(GameShell.power.rate||60)*.66&&XR.age>4&&!document.hidden&&S.started&&!wait0()?FLAT.bad+1:0;if(FLAT.bad>=4&&FLAT.q<2){trim(FLAT.q+1)}}
 $('fps').textContent=`${XR.fps} fps${(XR.on?XR.q:FLAT.q)?(XR.on?' · trimmed '+XR.q:GameShell.power.saver?' · saver':FLAT.q>GameShell.power.q?' · trimmed '+FLAT.q:''):''}\n${S.x|0}, ${S.z|0}`}
const FLAT={q:0,bad:0},wait0=()=>!!document.querySelector('#gs-over:not([hidden]),#map:not([hidden])');
/* how much to draw on a flat screen: 0 all of it, 1 mobile, 2 battery saver (shared/shell.js) */
function trim(q){FLAT.q=q;FLAT.bad=0;XR.age=1;renderer.setPixelRatio(Math.min(devicePixelRatio,[1.75,1.4,1.05][q]));W.thin([1,.7,.5][q]);F.crowd.k=[1,.7,.4][q]}
trim(GameShell.power.q);GameShell.power.on(q=>{if(!XR.on)trim(q)});
/* ================= every frame ================= */
$('mute').onclick=()=>{mute=!mute;try{localStorage.setItem('flmute',mute?'1':'0')}catch(e){}wake();if(out)out.gain.value=mute?0:.8;$('mute').textContent=mute?'Sound off':'Sound on'};$('mute').textContent=mute?'Sound off':'Sound on';
addEventListener('resize',()=>{lens();renderer.setSize(innerWidth,innerHeight)});
GameShell.vrMenu(THREE,renderer,{title:'Paused',busy:()=>MAP.open,back:()=>MAP.toggle(false),items(){const on=id=>$(id)&&!$(id).hidden,press=id=>({label:$(id).textContent.trim(),run(){$(id).click()}});return[
 {label:'Map',close:1,run(){MAP.toggle(true)}},{label:'Next stamp',close:1,run(){$('goal').click()}},
 {label:'Zoom in',run(){XR.U=Math.max(15,XR.U*.75)}},{label:'Zoom out',run(){XR.U=Math.min(80,XR.U/.75)}},{label:'Face my way',close:1,run(){camYaw=S.yaw;recentre();S.stick=undefined}},
 ...['tod','sea','radio','who','mute'].filter(on).map(press)]}});
/* your place, kept for Continue */
const KEEP=GameShell.keep({key:'ramblersflorida',save,store,spot:()=>S.air||S.climb||S.glide||S.swim||S.vert||S.grind||S.sky>0||MAP.open||['heli','balloon','train','ride','rocket'].includes(S.mode)?null:{x:+S.x.toFixed(1),z:+S.z.toFixed(1),yaw:+S.yaw.toFixed(2),c:+SKY.c.toFixed(3)},go(a){SKY.c=a.c||0;skyStep(0,1);L.SPOTS.push({n:'',x:a.x,z:a.z,yaw:a.yaw||0,k:''});travel(L.SPOTS.length-1);L.SPOTS.pop();S.speed=Math.min(S.speed,8)}});
const GM=GameShell.menu({keep:KEEP,title:'Ramblers Florida',vr:()=>$('vr')});
let lastT=performance.now();
function frame(now,fr){const dt=clamp((now-lastT)/1000,0,.05);lastT=now;pace(now);const wait=GM.frozen();tick(wait?0:dt,fr,wait)}
function tick(dt,fr,wait){if(XR.on)controlsXR(dt,fr);U.uT.value+=wait?.012:dt;if(!wait){const n=dt>.024?2:1;for(let i=0;i<n;i++)step(dt/n);checks(dt);animate(dt)}
 skyStep(wait?dt*0:dt);W.tubeStep(S.x,S.z,U.uT.value);radioStep(dt);F.lifeStep(wait?.008:dt,U.uT.value,S);if(!wait)F.fireworks(dt,S,palNow.n);S.t=U.uT.value;W.puffStep(dt,U.uT.value,S.x,S.z);W.sea.material.uniforms.uC.value.set(Math.round(S.x/2.7)*2.7,Math.round(S.z/2.7)*2.7);
 palette(S.x,S.z,Math.min(1,dt*1.1),S);U.uP.value.set(S.x,S.y,S.z);FPV.step(dt);CRAFT.step();sets(dt);if(XR.on){labels();xrFollow(dt);frameRig(fr,dt);if(PAD3)PAD3.update(renderer.xr.getCamera(),dt,MAP.open);dim(dt);drawVR()}else if(wait)title();else follow(dt);stage.visible=XR.on;for(const h of hands)h.visible=XR.on&&!!h.userData.src&&h.visible;
 if(XR.on){const c=renderer.xr.getCamera();U.uEye.value.setFromMatrixPosition(c.matrixWorld)}else{camera.updateMatrixWorld();U.uEye.value.copy(camera.position)}W.lod(S.x,S.z);porthole(wait?0:dt);if(!wait){hud(dt);const w=weights(S.x,S.z);let b='land';for(const k in w)if(w[k]>(w[b]||0))b=k;sound(dt,b)}renderer.render(scene,camera)}
/* the title: the strip at sundown, from out over the water */
let tt=0;function title(){tt+=.0016;if(S.started)return follow(.016);const q=innerWidth<innerHeight,a=Math.sin(tt)*.5;camera.position.set((q?507:508)+a*3,q?8.4:6.4,(q?208:211)+a*3);camera.lookAt(q?503:500,q?2.6:7.2,q?262:262);U.uCut.value=0}
document.addEventListener('click',()=>{if(!document.querySelector('#gs-over:not([hidden])'))S.started=1},true);
setCar(0);travel(15);skyStep(0,1);palette(S.x,S.z,1,S);tick(0,null,false);S.started=0;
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
  if(p.hit(0))doJump();if(p.hit(3))$('goal').click();if(p.hit(8))MAP.toggle();if(p.hit(11))$('cam').click();downHeld=p.held(5)||p.held(6);if(p.hit(4)&&!FPV.toggle()&&!swapCraft()){}
  const on=p.held(7)||p.held(2)||p.held(1);if(on&&p.hit(7)|p.hit(2)|p.hit(1))hold(true);else if(!on)hold(false)}});}
/* now and then a big set builds ahead of you out on the open water */
function deepAt(x,z){return W.area.inside(x,z)&&W.land(x,z)<-2?openAt(x,z):0}function sets(dt){if(surf.step(dt,S.x,S.z,S.yaw,WATER(S.mode)&&!S.glide&&!MAP.open,deepAt,S.speed))toast('Big set coming',1.6)}
window.G={KEEP,pick:(x,z,y,m)=>{const o=S.mode,X=S.x,Z=S.z,Y=S.y;S.mode=m;S.x=x;S.z=z;S.y=y;const r=pick(x,z,y);S.mode=o;S.x=X;S.z=Z;S.y=Y;return r},surf,openAt,deepAt,TOW,tow,SW,FP,dock,castOff,post,fame,setCar,swapCraft,boardCoaster,boardRocket,board,bail,down:v=>downHeld=!!v,feet:()=>under(),SKY,stn:i=>stn=i,tod:i=>{tod=i;skyStep(0,1);todNow[0]=goalT[0];todNow[1]=goalT[1];palNow.n=goalT[1];palette(S.x,S.z,1,S)},surfSet:i=>{sea=i;skyStep(0,1)},boost:v=>boostHeld=!!v,cut:()=>[cutHid,U.uCut.value],pull:()=>pullK,collect,S,L,W,F,U,tick,step,animate,checks,input,travel,doJump,boostTap,renderer,scene,camera,save,STAMPS,stamp,setMode,MAP,XR,PAL,GM,T,follow,pick,title,cam:(y,p,z)=>{if(y!==undefined)camYaw=y;if(p!==undefined)camPitch=p;if(z!==undefined)zoomF=z;camInit=false},getCam:()=>camYaw,me:()=>me};