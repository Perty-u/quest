/* You: riding, climbing, jumping, camera, map, sound, headset */
import{swell,THREE,U,Geo,Rig,ink,surf,openAt}from'./engine.js';import{pop}from'../../shared/surf.js';
import*as L from'./layout.js';import*as W from'./world.js';import*as F from'./life.js';
import{ghost,Rider,R0,wingGeo,canopyGeo,ferryLights,ferryWindows}from'./models.js';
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
 pines:{c:H(0x2c80c8,0x8fcbe2,0xfff0cc,0xcfe0d4,0xa9c8d2,0x56719f,0xfff3d2,0x0f5f86,0x5cc0bd),fog:[130,560]},
 lake:{c:H(0x1b7fce,0x76c6e6,0xfff2d2,0xcfe6e4,0xa2cbdc,0x4c70a8,0xfff6de,0x07578e,0x3fc8c4),fog:[150,640]},
 bay:{c:H(0x1f86c8,0x80cedf,0xfff0c6,0xc6e2d2,0x9ccac6,0x46709a,0xfff4d2,0x066a86,0x45d2b8),fog:[130,560]},
 leaf:{c:H(0x2a7cc0,0x92cade,0xffeec6,0xcadccf,0xa5c2cc,0x54699c,0xfff1ce,0x0d5474,0x58b8ae),fog:[125,540]},
 high:{c:H(0x2272c4,0x8cc2e4,0xf6f0e2,0xd4dde2,0xaebfd4,0x5c6ba4,0xfff6e2,0x0f5c8c,0x55c0cc),fog:[160,680]},
 meadow:{c:H(0x3088ca,0x9ad2de,0xfff0bc,0xdde6c4,0xb8d0bc,0x56799a,0xfff2c6,0x1a6a86,0x6cc0aa),fog:[125,540]},
 rub:{c:H(0x2f7cc0,0xa0cbe0,0xfff0d2,0xdadcda,0xb6c2cf,0x666f9e,0xfff4da,0x1a6a86,0x6cc0b0),fog:[125,540]},
 snow:{c:H(0x2f78cc,0xa4cdec,0xfaf2f0,0xe6ecf4,0xc2d2e8,0x7088c6,0xfff9ee,0x1c4f7c,0x5f9fb8),fog:[150,620]},
};
const DUSK=H(0x3f56a4,0xe8968c,0xffd08a,0xecb8a0,0xd49a9e,0x7268a4,0xffdfae,0x2c5c90,0x86a4b4),DARK=H(0x070d2a,0x172250,0x4a4684,0x2b3468,0x1d2650,0x2f3a78,0x8f9fdc,0x0d2246,0x23486c);
/* ---- the day and the year. A day lasts about four minutes, and each new morning is the next season. Either button holds one still ---- */
const store0=(k,n,d)=>{try{const q=localStorage.getItem(k);if(q!==null&&+q>=0&&+q<n)return+q}catch(e){}return d},keep0=(k,v)=>{try{localStorage.setItem(k,v)}catch(e){}};
const TOD=[['Day',.18],['Sunset',.462],['Night',.70],['Time: Auto']],AUTO=3;let tod=store0('th2tod',4,AUTO);
/* L: how high the snow line sits. g: what the season does to the grass. a, b: the two aspen colours. f: flowers. w: snow about */
const SEASONS=[{n:'Spring',L:50,g:[.92,1.06,.86],a:[.70,.90,.36],b:[.60,.82,.36],f:1,w:.12},{n:'Summer',L:106,g:[1,1,1],a:[.50,.72,.32],b:[.42,.64,.34],f:.5,w:0},{n:'Fall',L:90,g:[1.24,.93,.56],a:[1.04,.76,.14],b:[1.04,.54,.14],f:0,w:0},{n:'Winter',L:-36,g:[1.1,.94,.74],a:[.70,.63,.66],b:[.62,.56,.61],f:0,w:1}];
let sea=store0('th2sea',5,4);const SEA={i:sea===4?1:sea,v:null};{const q=SEASONS[SEA.i];SEA.v={L:q.L,g:[...q.g],a:[...q.a],b:[...q.b],f:q.f,w:q.w}}
const DAYLEN=240,WX={clear:{wet:0,snow:0,cloud:0},cloud:{wet:0,snow:0,cloud:.7},rain:{wet:1,snow:0,cloud:1},snow:{wet:0,snow:1,cloud:.7}};
const ROUND=[[['clear',55],['rain',26],['clear',60],['cloud',30]],[['clear',200]],[['clear',80],['cloud',30],['clear',50],['rain',18]],[['snow',42],['clear',60],['snow',34],['clear',70]]];
const SKY={c:.10,wx:'clear',left:30,n:0,w:{wet:0,snow:0,cloud:0},bow:0},goalT=[0,0],todNow=[0,0];
function setSeason(i,say){SEA.i=i;F.season.i=i;SKY.n=0;[SKY.wx,SKY.left]=ROUND[i][0];if(say){toast(SEASONS[i].n,1.6);banner(SEASONS[i].n,['The creeks are up','Warm lake, late light','Aspens turn, salmon run','Snow to the shore'][i])}}
function skyStep(dt,snap){if(tod===AUTO){const o=SKY.c;SKY.c=(SKY.c+dt/DAYLEN)%1;if(sea===4&&o<.93&&SKY.c>=.93)setSeason((SEA.i+1)%4,1)}
 if((SKY.left-=dt)<0){const R_=ROUND[SEA.i],was=SKY.wx;SKY.n=(SKY.n+1)%R_.length;[SKY.wx,SKY.left]=R_[SKY.n];if(was==='rain'&&SKY.wx==='clear')SKY.bow=1}SKY.bow=Math.max(0,SKY.bow-dt/40);
 const t=WX[SKY.wx],k=snap?1:Math.min(1,dt/6);for(const q in SKY.w)SKY.w[q]+=(t[q]-SKY.w[q])*k;
 /* the season slides in: snow creeps down the mountains, aspens turn */
 const q=SEASONS[SEA.i],v=SEA.v,e=snap?1:Math.min(1,dt/5);if(snap)v.L=q.L;else v.L+=clamp(q.L-v.L,-9*dt,9*dt);v.f+=(q.f-v.f)*e;v.w=clamp((60-v.L)/90,0,1);for(let i=0;i<3;i++){v.g[i]+=(q.g[i]-v.g[i])*e;v.a[i]+=(q.a[i]-v.a[i])*e;v.b[i]+=(q.b[i]-v.b[i])*e}
 F.season.i=SEA.i;U.uSnowL.value=v.L;U.uGrass.value.setRGB(...v.g,THREE.LinearSRGBColorSpace);U.uLeaf0.value.setRGB(...v.a,THREE.LinearSRGBColorSpace);U.uLeaf1.value.setRGB(...v.b,THREE.LinearSRGBColorSpace);U.uBloom.value=v.f;
 /* sun up over Nevada, down behind Tallac, then the moon does the same */
 const c=tod===AUTO?SKY.c:TOD[tod][1],day=c>.93||c<.49,p=day?((c+.07)%1)/.56:(c-.49)/.44,h=Math.sin(p*Math.PI)*(day?1.20:1.05)-.10,az=lerp(1.45,-1.45,p);U.uSunV.value.set(Math.sin(az)*Math.cos(h),Math.sin(h),-Math.cos(az)*Math.cos(h));
 const bump=(a,b,m)=>sm(a,m,c)*(1-sm(m,b,c));goalT[0]=Math.max(.95*bump(.36,.58,.468),.70*bump(.86,1,.94));goalT[1]=sm(.44,.58,c)*(1-sm(.84,.95,c));if(snap){todNow[0]=goalT[0];todNow[1]=goalT[1]}}
const todL=()=>$('tod').textContent=TOD[tod][0],seaL=()=>$('sea').textContent=sea===4?'Season: Auto':SEASONS[sea].n;todL();seaL();
$('tod').onclick=()=>{tod=(tod+1)%4;if(tod===AUTO)SKY.c=TOD[2][1];keep0('th2tod',tod);todL();toast(tod===AUTO?'Day turns to night by itself':TOD[tod][0],1.4);sfx.swap()};
$('sea').onclick=()=>{sea=(sea+1)%5;keep0('th2sea',sea);if(sea<4)setSeason(sea,1);else toast('A new season every morning',1.6);seaL();sfx.swap()};
function weights(x,z){const w={pines:.4};const g=(k,v)=>{if(v>.002)w[k]=v},b=z<-90?L.bigSd(x,z):60;
 g('lake',(1-sm(-14,14,b))*1.6);if(x<-250&&z<-120)g('bay',(1-sm(0,44,L.baySd(x,z)))*2.4);if(x<-60&&x>-210)g('leaf',(1-sm(0,34,L.fallenSd(x,z)))*2);g('high',sm(-330,-380,x)*sm(-130,-90,z)*1.8);
 if(x>0&&x<210)g('meadow',(1-sm(20,60,L.truckeeSd(x,z)))*1.4);if(x<-340&&z<-150)g('rub',(1-sm(0,40,L.rubD(x,z)))*2.2);g('snow',L.hopeK(x,z)*2.4+SEA.v.w*1.2);return w}
const palNow={c:PAL.pines.c.map(c=>[...c]),fog:[130,560],n:0};const PU=['uSky0','uSky1','uSky2','uFogA','uFogB','uShade','uLight','uDeep','uShal'];
function palette(x,z,k,S){const w=weights(x,z);let t=0;for(const n in w)t+=w[n];const c=PAL.pines.c.map(()=>[0,0,0]);let f0=0,f1=0;for(const n in w){const p=PAL[n],q=w[n]/t;p.c.forEach((v,i)=>{for(let j=0;j<3;j++)c[i][j]+=v[j]*q});f0+=p.fog[0]*q;f1+=p.fog[1]*q}
 const lp=Math.min(1,k*1.6);for(let i=0;i<2;i++)todNow[i]+=(goalT[i]-todNow[i])*lp;const[du,dk]=todNow,dk2=sm(.35,1,dk),Wx=SKY.w;f1*=1-.24*Wx.snow-.16*Wx.wet;c.forEach((v,i)=>{/* clouds take the colour out and flatten the light */if(Wx.cloud>.01){const y=v[0]*.3+v[1]*.55+v[2]*.15,q=(i===6?.55:i===5?.45:i>6?.45:.62)*Wx.cloud*.85,m=i<3?.90:i===5?1.18:i===6?.93:.96;v[0]=lerp(v[0],y*.95*m,q);v[1]=lerp(v[1],y*m,q);v[2]=lerp(v[2],y*1.07*m,q)}/* snow on the ground throws blue light back up into the shade */if(i===5&&SEA.v.w>.01){v[0]=lerp(v[0],.50,SEA.v.w*.5);v[1]=lerp(v[1],.60,SEA.v.w*.5);v[2]=lerp(v[2],.88,SEA.v.w*.5)}for(let j=0;j<3;j++){v[j]=lerp(v[j],DUSK[i][j],du);v[j]=lerp(v[j],DARK[i][j],dk2*.95)}});palNow.n+=(dk-palNow.n)*k;U.uNight.value=palNow.n;
 /* climb high and the haze clears */
 const up=S?sm(20,100,S.y):0;f0*=1+.5*up;f1*=1+.35*up;
 palNow.c.forEach((v,i)=>{for(let j=0;j<3;j++)v[j]+=(c[i][j]-v[j])*k});palNow.fog[0]+=(f0-palNow.fog[0])*k;palNow.fog[1]+=(f1-palNow.fog[1])*k;
 PU.forEach((n,i)=>U[n].value.setRGB(...palNow.c[i],THREE.LinearSRGBColorSpace));U.uFog.value.set(palNow.fog[0]*1.9,palNow.fog[1]*2.5);U.uWet.value=sm(.2,.9,SKY.w.wet);U.uBow.value=lerp(U.uBow.value,Math.max(SKY.bow,W.FALLS.some(q=>Math.hypot(q.end[0]-x,q.end[2]-z)<30)?1:0)*(1-sm(.1,.4,dk))*(1-SKY.w.cloud),k*.5);
 const R=W.rain,m=R.material.uniforms,sn=SKY.w.snow>.12;m.uSnow.value=sn?1:0;m.uK.value=sn?SKY.w.snow*.55:SKY.w.wet>.3?SKY.w.wet*.6:0;R.visible=m.uK.value>.05}
/* ================= you and everything you ride ================= */
const player=new THREE.Group(),pivot=new THREE.Group(),holder=new THREE.Group();scene.add(player);player.add(pivot);pivot.add(holder);
const me=new Rider('peter',true);holder.add(me.g);
const FSC=1.12,ferryGlow=ink({glow:1}),bulbs=ferryLights(),winG=ferryWindows(),winM=ink({glow:1}),dress=g=>{g.add(new THREE.Mesh(bulbs,ferryGlow));const w=new THREE.Mesh(winG,winM);w.onBeforeRender=()=>{};winL.push(w);g.add(w)},winL=[];const rides={};for(const[k,s]of[['ebike',1.12],['car',1.12],['truck',1.05],['sled',1.12],['ski',1.12],['ferry',FSC],['rc',1.25],['foil',1.12],['jetski',1.12]]){const d=R0[k==='car'?'rav4':k==='truck'?'rig4':k]();const r=new Rig(d.g,d.bones,{hull:['car','truck','ferry'].includes(k)?.024:.016,ghost});r.anim=d.anim;r.group.scale.setScalar(s);r.group.visible=false;holder.add(r.group);rides[k]=r;if(k==='ferry')dress(r.group)}
const RIDE_OF={ebike:'ebike',car:'car',truck:'truck',sled:'sled',ski:'ski',ferry:'ferry',rc:'rc',foil:'foil',foot:null};
/* open water: change craft whenever you like. It is all one ride to the rest of the game, only the shape and the handling differ */
const CRAFTS=[{n:'eFoil',v:17,b:25,a:7,t:2.5,j:11.5,k:6},{n:'Jet ski',v:23,b:33,a:11,t:2.6,j:9.8,k:6},{n:'Wing foil',v:15,b:22,a:5.5,t:2.3,j:12.5,k:6}],rideOf=m=>m==='foil'?(S.craft===1?'jetski':'foil'):RIDE_OF[m];
const wing=new Rig(wingGeo(),1,{hull:.02});wing.set(0,0,0,0);wing.group.scale.setScalar(1.05);wing.group.visible=false;holder.add(wing.group);
const openWater=()=>S.mode==='foil'&&(L.inLake(S.x,S.z)||L.baySd(S.x,S.z)<0||L.fallenSd(S.x,S.z)<0||L.tarnSd(S.x,S.z,L.TARNS[4])<0),SNOW=m=>m==='sled'||m==='ski',nextCraft=()=>SNOW(S.mode)?S.climb||S.glide?'':S.mode==='sled'?'Skis':'Snowmobile':openWater()&&!S.air?CRAFTS[((S.craft||0)+1)%3].n:'';
function swapSnow(){S.snow=S.mode==='sled'?'ski':'sled';const v=S.speed,a=S.air,vy=S.vy;setMode(S.snow);S.speed=v;S.air=a;S.vy=vy;if(S.snow==='ski'&&!S.skied){S.skied=1;toast('Point them downhill. Boost to tuck',2)}return true}
function swapCraft(){if(!nextCraft())return false;if(SNOW(S.mode))return swapSnow();const c=CRAFTS[S.craft=((S.craft||0)+1)%3];NAME.foil=c.n;for(const k of['v','b','a','t','j','k'])M.foil[k]=c[k];setMode('foil',true);S.pop=.28;toast(c.n,1.4);sfx.swap();burst(12,S.x,S.y+.5,S.z,{s:.3,v:4.4,c:0xf6fbf8,l:.5});return true}
/* El Macho: parked at home on Tahoe Mountain, or hitched up and following whenever you take the road */
const tow=new THREE.Group(),towP=new THREE.Group(),macho=(()=>{const d=R0.macho(),r=new Rig(d.g,d.bones,{hull:.022});r.anim=d.anim;r.group.scale.setScalar(1.12);return r})();scene.add(tow);tow.add(towP);towP.position.y=1.3;macho.group.position.y=-1.3;towP.add(macho.group);tow.rotation.order='YXZ';
const TOW={x:0,z:0,y:0,p:0,roll:0,on:0},HITCH=2.98,DRAW=2.9,PARK=[-15,20,1.1];
/* off the ground, car and camper turn as one: the camper sits exactly where the hitch holds it */
const tq=new THREE.Quaternion(),tv=new THREE.Vector3();function towAir(dt){if(S.mode!=='car'){TOW.k=0;return}TOW.k=S.air?Math.min(1,(TOW.k||0)+dt*9):Math.max(0,(TOW.k||0)-dt*7);if(TOW.k<=0)return;
 tq.copy(player.quaternion).multiply(pivot.quaternion);tv.set(0,0,HITCH+DRAW).add(holder.position).applyQuaternion(pivot.quaternion).add(pivot.position).applyQuaternion(player.quaternion).add(player.position);const k=TOW.k*TOW.k*(3-2*TOW.k);tow.position.lerp(tv,k);tow.quaternion.slerp(tq,k);
 if(S.air&&!S.trick&&TOW.k>=1){TOW.x=tv.x;TOW.z=tv.z;TOW.y=tv.y}}
function towStep(dt){const on=S.mode==='car';if(!on){if(TOW.on!==0||!TOW.init){TOW.on=0;TOW.init=1;tow.position.set(PARK[0],W.land(PARK[0],PARK[1]),PARK[1]);tow.rotation.set(0,PARK[2],0);towP.quaternion.identity();macho.anim(macho,{roll:0})}return}
 const hx=S.x+Math.sin(S.yaw)*HITCH,hz=S.z+Math.cos(S.yaw)*HITCH,fx=hx-TOW.x,fz=hz-TOW.z,fresh=!TOW.on||Math.hypot(fx,fz)>DRAW*2.4;TOW.on=1;let yaw=fresh?S.yaw:Math.atan2(-fx,-fz);const off=wrap(yaw-S.yaw);if(Math.abs(off)>1.1)yaw=S.yaw+Math.sign(off)*1.1;
 TOW.x=hx+Math.sin(yaw)*DRAW;TOW.z=hz+Math.cos(yaw)*DRAW;const gy=floorAt(TOW.x,TOW.z,S.y+1),want=S.air?Math.max(gy,S.y):gy;TOW.y=fresh?want:lerp(TOW.y,want,Math.min(1,dt*(S.air?9:20)));if(!S.air)TOW.y=Math.max(TOW.y,gy);const pt=S.air?clamp(S.vy*.02,-.3,.3):Math.atan2(S.y-TOW.y,DRAW+HITCH-1);TOW.p=fresh?pt:lerp(TOW.p,pt,Math.min(1,dt*10));TOW.roll+=S.speed*dt;
 tow.position.set(TOW.x,TOW.y,TOW.z);tow.rotation.set(TOW.p,yaw,0);macho.anim(macho,{roll:TOW.roll})}
/* the paddle wheeler, waiting at a pier or wherever you left it */
const idle=(()=>{const d=R0.ferry(),r=new Rig(d.g,d.bones,{hull:.024});r.anim=d.anim;r.group.scale.setScalar(FSC);r.group.rotation.order='YXZ';dress(r.group);scene.add(r.group);return r})(),FP={...L.DOCKS[0]};
function idleStep(t){for(const w of winL)w.visible=palNow.n>.4;const on=S.mode==='ferry';if(!on){const d=Math.hypot(S.x-FP.x,S.z-FP.z);if(d>170){let b=null,bd=1e9;for(const q of L.DOCKS){const e=Math.hypot(S.x-q.x,S.z-q.z);if(e<bd){bd=e;b=q}}if(b&&(bd>105||S.fresh)&&(b.x!==FP.x||b.z!==FP.z))Object.assign(FP,{x:b.x,z:b.z,yaw:b.yaw})}}
 const g=idle.group;g.visible=!on&&Math.hypot(S.x-FP.x,S.z-FP.z)<460;if(!g.visible)return;g.position.set(FP.x,W.waveNow(FP.x,FP.z,t)-.2,FP.z);g.rotation.set(Math.sin(t*.7)*.008,FP.yaw,Math.sin(t*.9)*.012);idle.anim(idle,{roll:t*.5})}
const canopy=new Rig(canopyGeo(),1,{hull:.03});canopy.set(0,0,0,0);canopy.group.position.set(0,1.56,.05);holder.add(canopy.group);
/* the person holding the remote */
const pilot=new THREE.Group();scene.add(pilot);const remote=(()=>{const g=new Geo();g.box(.26,.16,.09,0x2a2834,0,0,0);g.rod([.08,.08,0],[.14,.62,-.1],.008,0xd9d5da,.005,4);for(const s of[-1,1])g.rod([s*.07,.02,-.04],[s*.07,.03,-.10],.015,0xf2b134,.015,5);const m=new THREE.Mesh(g.build(),ink());pilot.add(m);m.position.set(0,1.12,-.40);return m})();
/* blob shadow */
const blob=new THREE.Mesh(new THREE.CircleGeometry(1,24),new THREE.ShaderMaterial({uniforms:{...U,uA:{value:.45}},transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-4,vertexShader:'varying vec2 q;void main(){q=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'uniform vec3 uShade;uniform float uA;varying vec2 q;void main(){float d=length(q);gl_FragColor=vec4(uShade*.35,uA*(1.-smoothstep(.82,.90,d)));}'}));blob.renderOrder=5;scene.add(blob);
/* ribbons left behind: wakes, sled tracks */
const TN=90,trail=[],tg=new THREE.BufferGeometry(),tp=new Float32Array(TN*4*3),ta=new Float32Array(TN*4*4);{const ix=[];for(let i=0;i<TN-1;i++)for(const o of[0,2]){const a=i*4+o;ix.push(a,a+1,a+4,a+1,a+5,a+4)}tg.setIndex(ix);tg.setAttribute('position',new THREE.BufferAttribute(tp,3).setUsage(THREE.DynamicDrawUsage));tg.setAttribute('aC',new THREE.BufferAttribute(ta,4).setUsage(THREE.DynamicDrawUsage));
 const m=new THREE.Mesh(tg,new THREE.ShaderMaterial({uniforms:U,transparent:true,depthWrite:false,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3,vertexShader:'attribute vec4 aC;varying vec4 vC;void main(){vC=aC;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}',fragmentShader:'varying vec4 vC;void main(){gl_FragColor=vec4(vC.rgb,step(.04,vC.a)*vC.a);}'}));m.frustumCulled=false;m.renderOrder=5;scene.add(m)}
/* ================= state ================= */
const S={x:L.HOME.x,z:L.HOME.z,y:0,vy:0,yaw:0,speed:0,mode:'foot',air:false,high:0,airT:0,t:0,ph:0,turn:0,bank:0,trick:null,combo:[],cool:0,climb:null,glide:false,vert:null,sF:0,sL:0,vg:0,boosting:false,crank:0,roll:0,dive:0,stoke:0};
const WATER=m=>m==='foil'||m==='ferry';
/* max speed, boost speed, pull, turn rate, pull of the hill, steepest climb, jump, gravity, how hard it sticks to the ground */
const M={
 ebike:{v:20,b:28,a:8,t:3.0,h:.36,l:1.4,j:11.5,g:23,k:8},
 car:{v:22,b:32,a:9,t:1.9,h:.12,l:1.0,j:13,g:17,k:17},
 truck:{v:19,b:29,a:12,t:2.3,h:.16,l:2.6,j:12,g:19,k:9},
 sled:{v:26,b:39,a:14,t:2.5,h:.34,l:2.4,j:11,g:19,k:7},
 ski:{v:8,b:11,a:6,t:2.8,h:.8,l:1.9,j:11,g:19,k:5.5},
 ferry:{v:13,b:25,a:5,t:1.0,h:0,l:0,j:9.5,g:12.5,k:6},
 rc:{v:11,b:17,a:11,t:3.6,h:.3,l:1.4,j:11,g:22,k:6},
 foil:{v:17,b:25,a:7,t:2.5,h:0,l:0,j:11.5,g:19,k:6},
 foot:{v:9,b:14,a:30,t:12,h:0,l:1.7,j:11,g:23,k:30},
};
const NAME={ebike:'eMTB',car:'RAV4 and El Macho',truck:'Rock crawler',sled:'Snowmobile',ski:'Skis',ferry:'Paddle wheeler',rc:'RC car',foil:'eFoil',foot:'On foot'};
const segNear=(x,z)=>{let best=99,dx=1,dz=0,st=0,br=null,bi=0;for(const r of L.ROADS){const p=r.p;if(r.bb===undefined){r.bb=[1e9,-1e9,1e9,-1e9];for(const q of p){r.bb[0]=Math.min(r.bb[0],q[0]);r.bb[1]=Math.max(r.bb[1],q[0]);r.bb[2]=Math.min(r.bb[2],q[1]);r.bb[3]=Math.max(r.bb[3],q[1])}}if(x<r.bb[0]-12||x>r.bb[1]+12||z<r.bb[2]-12||z>r.bb[3]+12)continue;for(let i=1;i<p.length;i++){const d=L.segD(x,z,p[i-1],p[i]);if(d<best){best=d;br=r;bi=i;const l=Math.hypot(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1]);dx=(p[i][0]-p[i-1][0])/l;dz=(p[i][1]-p[i-1][1])/l;st=r.st||0}}}return{d:best,dx,dz,st,r:br,i:bi}};
const deckHere=()=>{for(const d of L.DECKS){const[u,v]=L.deckU(d,S.x,S.z);if(u>0&&u<d.L&&Math.abs(v)<d.hw&&S.y>d.y(u)-1.6&&d.y(u)>ground(S.x,S.z)+.5)return d}return null};
/* the ground decides what you ride */
/* the lake runs off the north edge; every other side is a quarter pipe */
const lakeEdge=(x,z)=>x>-318&&x<436&&L.rimAt(x,z)[2]===-1;
const rimIn=(x,z)=>{const e=L.rimAt(x,z)[0];return e<L.RIM.foot-3&&!lakeEdge(x,z)&&W.waterY(x,z)===null&&L.roadDist(x,z)>8};
/* on or beside a wave rock, in a bowl, or on the rim */
const inPipe=(x,z,m=0)=>L.pipeD(x,z)<m||rimIn(x,z);
/* country that rides like a skatepark: nothing is too steep, lips throw you up, and every slope is a landing */
const parkAt=(m,x,z)=>m==='rc'||SNOW(m);
/* deep enough to swap to the sled? It takes real snow to get on it, and real dirt to get off */
const snowy=(x,z)=>{const a=W.snowAt(x,z),fx=-Math.sin(S.yaw)*5,fz=-Math.cos(S.yaw)*5,b=W.snowAt(x+fx,z+fz);return SNOW(S.mode)?Math.max(a,b)>.22:a>.5&&b>.4};
/* the ground still says snowmobile; you choose whether that means skis */
function pick(x,z,y){const r=pick0(x,z,y);return r==='sled'&&S.snow==='ski'?'ski':r}
function pick0(x,z,y){const w=waterY(x,z);if(S.mode==='ferry'&&w!==null)return'ferry';
 const dk=deckHere();if(dk)return dk.k==='road'&&S.mode==='car'?'car':S.mode==='truck'||SNOW(S.mode)||S.mode==='foot'?S.mode:'ebike';
 if(w!==null&&(S.mode==='foil'||y<w+1.2))return'foil';
  if(W.topAt(x,z)&&!snowy(x,z))return'foot';
 if((L.kivaD(x,z)<(S.mode==='rc'?1.5:-2)||S.mode==='rc'&&L.RCP.D(x,z)<1)&&y<13)return'rc';
 const sl=W.slopeAt(x,z),foot=S.mode==='foot',rd=segNear(x,z),al=Math.abs(-Math.sin(S.yaw)*rd.dx-Math.cos(S.yaw)*rd.dz);
 if(L.rubD(x,z)<(S.mode==='truck'?5:-3)&&!(S.mode==='car'&&rd.d<8))return(foot?sl<1.6:sl<4)?'truck':'foot';
 {const td=rd.d<9?L.trailD(x,z):99;if(S.mode==='car'?rd.d<(td<2.5?4.4:8):rd.d<3.2&&al>.75&&td>rd.d+.4)return'car'}
 /* places to get off and walk */
 for(const q of L.WALKS)if(Math.hypot(x-q[0],z-q[1])<q[2]+(foot?2:0)&&rd.d>4.5)return'foot';
 const sn=snowy(x,z);if(inPipe(x,z,3))return sn?'sled':'ebike';
 if(sl>(foot?.85:sn?2.6:1.4))return'foot';
 if(foot)for(const q of[2.5,4.5])if(ground(x-Math.sin(S.yaw)*q,z-Math.cos(S.yaw)*q)>y+q*1.5)return'foot';
 return sn?'sled':'ebike'}
/* ---- the paddle wheeler: ride off the end of a pier and you are aboard ---- */
const dockNear=()=>{for(const d of L.DOCKS)if(Math.hypot(S.x-d.x,S.z-d.z)<19)return d;return null};
function boardable(){if(S.mode==='ferry')return false;const f=Math.hypot(S.x-FP.x,S.z-FP.z);if(S.offB){if(f>9.5)S.offB=0;return false}const d=deckHere();if(d&&d.k==='pier'){const[u]=L.deckU(d,S.x,S.z),q=L.DOCKS.find(o=>o.deck===d);if(Math.hypot(FP.x-q.x,FP.z-q.z)>4){Object.assign(FP,{x:q.x,z:q.z,yaw:q.yaw});sfx.whistle()}if(!S.pierT&&u<d.L*.8){S.pierT=1;toast('Ride off the end to climb aboard',1.8)}return u>d.L-2.6}S.pierT=0;return S.mode==='foil'&&f<6.5}
function castOff(){Object.assign(S,{x:FP.x,z:FP.z,yaw:FP.yaw,y:W.waveNow(FP.x,FP.z,S.t),speed:3,vg:0,stick:undefined,turn:0,bank:0,wl:0,offB:0,grd:0});setMode('ferry');toast('All aboard. Boost for full steam',2)}
function dock(d){Object.assign(FP,{x:d.x,z:d.z,yaw:d.yaw});Object.assign(S,{x:d.ex-d.ux*3.4,z:d.ez-d.uz*3.4,yaw:Math.atan2(d.ux,d.uz),speed:5,vg:0,vy:0,air:false,stick:undefined,turn:0,bank:0,offB:1});S.y=W.deckAt(S.x,S.z)??2.3;setMode('ebike');sfx.whistle();toast(d.n.replace(' Pier',''),1.6);if(d.n[0]==='V')stamp('ferry')}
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
 if(rc){const a=S.yaw,qx=S.x+Math.sin(a)*1+Math.cos(a)*6,qz=S.z+Math.cos(a)*1-Math.sin(a)*6;pilot.position.set(qx,floorAt(qx,qz,S.y+1),qz)}pilot.visible=rc;me.g.visible=m!=='car';/* whatever you were doing, you keep doing it at the same speed */if(m==='ferry'&&!quiet)sfx.whistle();
 if(!quiet){toast(NAME[m],1.2);sfx.swap();burst(9,S.x,S.y+.5,S.z,{s:.22,v:4.4,c:0xfff6e0,l:.4})}hudT=0;vrDirty=true}
/* ================= tricks ================= */
const X=[1,0,0],Y=[0,1,0],Z=[0,0,1],CK=[.62,.74,.26],CB=[.84,.32,-.44],DB=[.55,.8,.24];
/* name, points, axis, turns, seconds, pose */
const T={
 ebike:{up:[['Front flip',170,X,-1,.62]],down:[['Backflip',150,X,1,.6]],side:[['Three-sixty',120,Y,1,.52],['Barrel roll',180,Z,1,.6]],any:[['Superman',160,Y,0,.55,'super'],['No hander',110,Y,0,.5,'nohand'],['Tailwhip',190,Y,0,.55,'whip'],['Corked flip',240,CB,1,.66],['Late no hander',210,Y,1,.6,'nohand']]},
 car:{up:[['Camper front flip',300,X,-1,.7]],down:[['Road trip backflip',300,X,1,.68]],side:[['Trailer 360',180,Y,1,.55],['Barrel roll',220,Z,1,.62]],any:[['Corked camper flip',360,CB,1,.72],['Double cork road trip',520,DB,2,.88]]},
 truck:{up:[['Bumper over bumper',280,X,-1,.85]],down:[['Rock rig backflip',280,X,1,.82]],side:[['Barrel roll',240,Z,1,.75],['Flat 360',180,Y,1,.7]],any:[['Corkscrew crawler',380,CB,1,.9]]},
 sled:{up:[['Front flip',220,X,-1,.72]],down:[['Backflip',200,X,1,.7],['Double backflip',420,X,2,1.05]],side:[['Three-sixty',170,Y,1,.62],['Whip',150,Z,.0,.6,'whip']],any:[['Superman seat grab',300,Y,0,.7,'super'],['Heel clicker',220,Y,0,.6,'heel'],['Corked flip',340,CB,1,.8],['Hart attack',360,Y,0,.72,'hart']]},
 ski:{up:[['Front flip',200,X,-1,.68]],down:[['Backflip',190,X,1,.66],['Double backflip',420,X,2,1.0]],side:[['Three-sixty',150,Y,1,.55],['Seven-twenty',330,Y,2,.88]],any:[['Daffy',160,Y,0,.7,'daffy'],['Spread eagle',150,Y,0,.65,'eagle'],['Mute grab',170,Y,0,.65,'mute'],['Corked seven',420,CB,2,.98],['Backscratcher',150,Y,0,.6,'scratch']]},
 ferry:{up:[['Bow over paddle wheel',520,X,-1,1.15]],down:[['Full steam backflip',520,X,1,1.15]],side:[['Riverboat roll',560,Z,1,1.1],['Steamboat pirouette',380,Y,1,1.0]],any:[['Corked steamboat',680,CB,1,1.25],['Riverboat roll',560,Z,1,1.1]]},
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
function launch(vy){S.fell=S.y;S.air=true;S.vy=vy;S.airT=0;S.high=0;S.y+=.05;S.grind=null;S.pumped=0;S.loop=0;S.tk=0}
function land(hard){const k=S.trick;S.trick=null;S.queue=0;S.vert=null;if(k){if(k.t/k.dur>.72)endTrick(k);else{S.speed*=.6;toast('Sketchy',.9);sfx.thud();burst(8,S.x,S.y+.4,S.z,{s:.4,c:dustC()})}}
 if(!S.combo.length&&S.airT>1.7)S.combo.push([S.airT>2.8?'Huge air':'Big air',Math.round(S.airT*60)]);if(S.airT>.5)ev('air',{t:S.airT,h:S.high,mode:S.mode});payout()}
const dustC=()=>WATER(S.mode)?0xf6fbf8:SNOW(S.mode)||W.snowAt(S.x,S.z)>.4?0xffffff:S.y<-.05?0xe6f6f4:({1:0xf0dcb0,3:0xd4d0cc,6:0xc6cc88,7:0xe2ddd6,8:0xd9d4ce,9:0xffffff})[W.kindAt(S.x,S.z)]||0xcdb58a;
/* ================= input ================= */
const input={x:0,y:0,boost:false},keys={};let joy=null,look=null,camYaw=S.yaw,camPitch=.40,boostHeld=false;
const kx=()=>(keys.KeyD||keys.ArrowRight?1:0)-(keys.KeyA||keys.ArrowLeft?1:0),ky=()=>(keys.KeyS||keys.ArrowDown?1:0)-(keys.KeyW||keys.ArrowUp?1:0);
function doJump(){wake();if(MAP.open){return}
 if(S.climb){const c=S.climb;if(!c.leap||c.leap>.12){c.leap=0;c.up=(c.up||0)+12;sfx.leap();burst(4,S.x,S.y+.8,S.z,{s:.25,v:2,c:0xe9c9a4})}return}
 if(S.air){if(S.glide){if(!S.trick){S.trick={n:['Canopy spin','Pendulum swing','Corkscrew'][S.gl=((S.gl||0)+1)%3],pts:60,ax:new THREE.Vector3(...(S.gl===1?Y:S.gl===2?X:Z)),turns:S.gl===2?-1:1,dur:1.1,t:0};sfx.trick()}return}doTrick();return}
 const m=M[S.mode];let v=m.j+(S.mode==='foil'?S.speed*.10+clamp((S.wvv||0)*1.1,0,5)+clamp((S.wv||0)-1.4,0,3)*1.6:0)+(S.boosting?2:0);S.jw=S.mode==='foil'?S.wv:0;if(S.mode==='foil'&&S.wv>2.2)toast('Off the top!',.9);launch(Math.max(v,S.vg*.6+v*.85));S.mode==='ferry'?sfx.whistle():sfx.jump();if(WATER(S.mode))burst(S.mode==='ferry'?26:7,S.x,S.y-.3,S.z,{s:.32,v:4,c:0xf6fbf8,l:.45})}
/* a parachute opens from any real height: on foot, or bailing off the bike or the RC car */
const canGlide=()=>S.air&&!S.glide&&!['car','foil','truck','ferry'].includes(S.mode)&&!S.vert&&S.y-floorAt(S.x,S.z,S.y)>(S.mode==='foot'?7:14)&&S.airT>.25;
function boostTap(){wake();if(S.mode==='ferry'&&!S.air&&dockNear()){dock(dockNear());return true}if(S.climb){const c=S.climb;S.climb=null;S.x-=c.ux*1.6;S.z-=c.uz*1.6;S.yaw=Math.atan2(c.ux,c.uz);launch(3.5);S.speed=6;S.cool=1;return true}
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
 if(S.mode==='car'&&!S.air&&mag>.12&&!deckHere()){const q=segNear(S.x,S.z);if(q.r&&!q.st&&q.d<9){const P=q.r.p,k=-Math.sin(head)*q.dx-Math.cos(head)*q.dz>=0?1:-1;let left=5+S.speed*.34,i=k>0?q.i:q.i-1,px=S.x,pz=S.z;while(P[i]&&left>0){const l=Math.hypot(P[i][0]-px,P[i][1]-pz);left-=l;px=P[i][0];pz=P[i][1];i+=k}const want=Math.atan2(-(px-S.x),-(pz-S.z)),off=wrap(want-S.yaw);if(P[i]&&Math.abs(wrap(want-head))<1.5){S.yaw+=clamp(off*4,-3,3)*dt;dh=off*.3;S.speed-=Math.max(0,S.speed-15)*clamp(Math.abs(off)-.12,0,1)*8*dt}}}
  if(S.air){airStep(dt,mag,dh,top,cfg);return}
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
  if(S.fy===undefined){S.fy=S.y-wy;S.fv=0}const tg=S.craft===1?.03+.10*sm(4,16,S.speed):lerp(.30,1.25,sm(.5,3.5,S.speed)),n=Math.max(1,Math.ceil(dt/.009)),q=dt/n;for(let i=0;i<n;i++){S.fv+=((tg-S.fy)*9-S.fv*6)*q;S.fy+=S.fv*q}{const wv=L.inLake(S.x,S.z)?W.waveNow(S.x,S.z,S.t):0;if(S.wv===undefined)S.wv=wv;const o=S.wv;S.wv=lerp(S.wv,wv,Math.min(1,dt*10));S.wvv=lerp(S.wvv||0,(S.wv-o)/Math.max(dt,.004),Math.min(1,dt*12))}S.y=wy+S.fy+S.wv;
  {surf.at(S.x,S.z);const v=pop(S,dt,surf.k,S.wvv,S.wv,surf.H*.45*swell.k);if(v){launch(v);S.cool=.6;sfx.jump();sfx.splash(.4);toast('Off the set!',.9);burst(12,S.x-fx*1.4,S.y-.4,S.z-fz*1.4,{s:.4,v:5,c:0xf6fbf8,l:.6});return}}
  S.bank=lerp(S.bank,clamp(S.turn*.26*Math.min(1,S.speed/8),-.75,.75),Math.min(1,dt*6));S.vg=0;auto();return}
 /* slopes under you, along the way you point and across */
 const e=S.mode==='rc'?.5:S.mode==='car'?1.8:S.mode==='truck'?1.5:.9,hf=floorAt(S.x+fx*e,S.z+fz*e,S.y+1.5),hb=floorAt(S.x-fx*e,S.z-fz*e,S.y+1.5),rx=Math.cos(S.yaw),rz=-Math.sin(S.yaw),hr=floorAt(S.x+rx*e,S.z+rz*e,S.y+1.5),hl=floorAt(S.x-rx*e,S.z-rz*e,S.y+1.5);
 const foot=S.mode==='foot',pipe=inPipe(S.x,S.z,2),pk=parkAt(S.mode,S.x,S.z);let sF=(hf-hb)/(2*e),sL=(hr-hl)/(2*e);S.sF=sF;S.sL=sL;
 const cs=1/Math.sqrt(1+sF*sF);
 if(S.mode==='ski'){/* gravity does the work. Turning scrubs speed, Boost is a tuck, pulling back is a snowplough */
  const tuck=S.boosting,r_=clamp(dh*3,-cfg.t,cfg.t)*(tuck?.55:1)*Math.min(1,.4+S.speed/8);S.turn=lerp(S.turn,mag>.12?r_:0,Math.min(1,dt*6));S.yaw+=S.turn*dt;S.speed-=11.5*sF*cs*dt;S.speed-=S.speed*((tuck?.10:.20)+Math.abs(S.turn)*.13)*dt;const want=mag>.12?(tuck?cfg.b:cfg.v):0;if(S.speed<want&&sF<.5)S.speed+=cfg.a*dt;if(mag>.12&&Math.abs(dh)>2)S.speed-=S.speed*1.8*dt;if(mag<=.12&&Math.abs(sF)<.12)S.speed-=S.speed*.5*dt;if(sF>.45&&S.speed<1&&mag>.12)S.speed=1.6;S.speed=clamp(S.speed,0,54);S.bank=lerp(S.bank,clamp(S.turn*.26*Math.min(1,S.speed/10),-.75,.75),Math.min(1,dt*8));
  if(S.speed>7&&Math.random()<dt*(10+Math.abs(S.turn)*30))puff(S.x+fx*.3,S.y+.1,S.z+fz*.3,{s:.26+Math.abs(S.turn)*.09,v:1.6,up:1.6,c:0xffffff,l:.6,vx:rx*S.turn*2.6,vz:rz*S.turn*2.6})}
 else if(foot){S.yaw+=clamp(dh,-cfg.t*dt,cfg.t*dt);S.speed=lerp(S.speed,mag*top*(sF>.6?.7:1),Math.min(1,dt*8))}
 else{const lim=cfg.t*(S.mode==='car'?lerp(1.2,.7,sm(8,30,S.speed)):1);if(mag>.12){const r=clamp(dh*3.4,-lim,lim)*Math.min(1,.35+S.speed/7);S.turn=lerp(S.turn,r,Math.min(1,dt*7));S.yaw+=S.turn*dt}else S.turn=lerp(S.turn,0,dt*8);
  const want=mag*top*(Math.abs(dh)>2.1&&S.speed>6?.35:1);if(S.speed<want)S.speed+=Math.min(want-S.speed,cfg.a*(S.boosting?1.6:1)*dt);else S.speed-=(S.speed-want)*dt*(mag>.12?(S.speed>cfg.b*1.03?.13:.55):S.speed>cfg.b*1.03?.3:1.3);S.speed-=(pipe||pk?.12:cfg.h)*cfg.g*sF*cs*dt;if(S.speed<0)S.speed=mag>.1?1.2:0;if((pipe||pk&&Math.abs(sF)>.3)&&mag>.3&&S.speed<9)S.speed+=(S.mode==='rc'?22:16)*dt;if(pk&&mag<=.3&&S.speed<1.5&&sF>.7){S.yaw+=Math.PI;S.speed=4}S.bank=lerp(S.bank,clamp(S.turn*(S.mode==='car'||S.mode==='truck'?-.05:S.mode==='rc'?-.06:S.mode==='sled'?.12:.20)*Math.min(1,S.speed/9),-.6,.6),Math.min(1,dt*8))}
 fx=-Math.sin(S.yaw);fz=-Math.cos(S.yaw);const run=S.speed*(S.mode==='truck'?Math.max(cs,.62):cs)*dt;let nx=S.x+fx*run,nz=S.z+fz*run,hit;if(S.slide){nx+=S.slide[0]*6*dt;nz+=S.slide[1]*6*dt;if((S.slide[2]-=dt)<0)S.slide=null}[nx,nz,hit]=W.bump(nx,nz,S.mode==='car'||S.mode==='truck'?1.5:.55,S.y+.3);if(hit&&S.mode==='rc'&&S.speed>4&&-(fx*hit[0]+fz*hit[1])>.35){launch(15);S.hop=.6;S.over=.8;sfx.jump();return}if(hit&&S.speed>7){const b=-(fx*hit[0]+fz*hit[1]);if(b>.5){S.speed*=.35;sfx.thud();F.ev.go('bonk')}}
 let h=floorAt(nx,nz,S.y+(foot?.9:.6));const w=waterY(nx,nz);
 if(!pipe&&!pk&&run>1e-4){const up=(h-S.y)/run,lim=cfg.l*(S.boosting?1.35:1);if(up>lim&&w===null){if(foot&&S.cool<=0&&tryClimb(nx,nz,fx,fz,mag))return;const hx=(floorAt(nx,S.z,S.y+.6)-S.y)/(Math.abs(nx-S.x)+1e-4),hz=(floorAt(S.x,nz,S.y+.6)-S.y)/(Math.abs(nz-S.z)+1e-4);if(hx<=lim)nz=S.z;else if(hz<=lim)nx=S.x;else{nx=S.x;nz=S.z;S.speed*=.4}h=floorAt(nx,nz,S.y+.6)}}
 const px=S.x,pz=S.z;S.x=nx;S.z=nz;edge();
 if(w!==null&&h<w){const wy=W.waveNow(nx,nz,S.t);if(S.y>wy+1.4){launch(Math.min(S.vg,8));return}S.y=wy;setMode('foil');S.fy=S.wv=undefined;S.speed=Math.max(S.speed,11);burst(6,S.x-fx*1.6,wy+.1,S.z-fz*1.6,{s:.28,v:3.2,c:0xf6fbf8,l:.4});return}
 const vg=(h-S.y)/Math.max(dt,.004);
 /* the edge of the world: straight up, turn round, and back down the way you came */
 {const[e,ux,uz]=L.rimAt(S.x,S.z);if(e<L.RIM.lip+2.4&&!foot&&!lakeEdge(S.x,S.z)&&fx*ux+fz*uz>.25&&S.speed>3){const ca=fx*ux+fz*uz,tx=-uz,tz=ux;if(S.mode==='car'||h-floorAt(S.x-ux*6,S.z-uz*6,S.y+2)<2){/* where a road runs out, a U-turn */S.yaw=Math.atan2(ux,uz);S.speed=Math.max(6,S.speed*.6);S.stick=undefined;S.x-=ux*3;S.z-=uz*3;toast('That way lies Nevada',1);return}
   const vy=clamp(S.speed*ca*1.0,10,30);S.vert={ux,uz,tx,tz,vt:clamp(S.speed*(fx*tx+fz*tz)*.7,-10,10),y0:S.y,yaw:S.yaw,T:2*vy/cfg.g,free:1};S.x-=ux*.6;S.z-=uz*.6;launch(vy);S.vert.t=0;S.pipeK='rim';sfx.lip();return}}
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
 if(S.mode!=='foot'&&S.mode!=='foil'&&S.mode!=='car'&&S.speed>6)for(const q of L.HUMPS){if(Math.hypot(q[0]-S.x,q[1]-S.z)>q[2]*.6)continue;if((q[0]-px)*fx+(q[1]-pz)*fz>0&&(q[0]-S.x)*fx+(q[1]-S.z)*fz<=0){const vy=clamp(S.speed*(S.mode==='rc'?.56:S.mode==='truck'?.52:S.mode==='sled'?.50:S.mode==='ski'?.40:.48),5,SNOW(S.mode)?17:13);if(vy>6)sfx.jump();launch(vy);return}}
 if(S.vg-vg>cfg.k&&S.speed>(foot?2:4)||(!(pk||pipe)||S.vg>-3)&&(S.y-h>1.1||S.speed>2&&(S.y-h)/Math.max(run,.02)>(foot?1.6:2.4))){let vy=clamp(Math.min(S.vg,S.speed*.8),foot?-2:-6,30);
  if(S.mode!=='foot'&&vy>3)sfx.jump();launch(vy);return}
 if(unjam(dt,mag,head,px,pz,run,hit))return;
 S.vg=vg>0?vg:lerp(S.vg,vg,.5);S.psF=sF;S.y=h;if(foot)S.ph+=S.speed*dt*1.05;S.roll+=S.speed*dt;S.crank+=S.speed*dt*.55;S.stride=(S.stride||0)+S.speed*dt*.62;
 
 if(S.mode==='truck'&&S.speed>3&&Math.random()<dt*(3+S.speed*.5))puff(S.x-fx*1.8+rand(-1,1),S.y+.2,S.z-fz*1.8+rand(-1,1),{s:.42,v:1.4,up:1,c:dustC(),l:.8,vx:-fx*2,vz:-fz*2});
 if(S.mode==='sled'&&S.speed>4&&Math.random()<dt*34)puff(S.x-fx*1.1,S.y+.15,S.z-fz*1.1,{s:.34,v:2.2,c:0xffffff,l:.55,vx:-fx*S.speed*.2,vz:-fz*S.speed*.2});
 if(S.y<-.04&&S.speed>2&&Math.random()<dt*S.speed*3)puff(S.x+rand(-.4,.4),.05,S.z+rand(-.4,.4),{s:.2,v:1.8,up:1.6,c:0xf2faf8,l:.4,vx:fx*2,vz:fz*2});
 if(S.speed>9&&!['foot','car','truck','sled','ski'].includes(S.mode)&&S.y>0){const k=W.kindAt(S.x,S.z);if(k!==7&&k!==3)if(Math.random()<dt*15)puff(S.x-fx,S.y+.15,S.z-fz,{s:.24,v:2.2,c:dustC(),l:.5,vx:-fx*S.speed*.2,vz:-fz*S.speed*.2})}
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
function auto(){if(S.air||S.climb||S.grind)return;if(boardable()){castOff();return}const m=pick(S.x,S.z,S.y);if(m!==S.mode){if(m==='foil')S.fy=S.wv=undefined;setMode(m)}}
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
 S.y+=S.vy*dt;if(S.hop>0&&S.vy>0&&S.y<h)S.y=Math.min(h,S.y+dt*34);const w=waterY(S.x,S.z),wy=w===null?-99:(S.mode==='foil'&&S.craft!==1?.9:0)+(S.mode==='foil'&&!L.inLake(S.x,S.z)?w:W.waveNow(S.x,S.z,S.t)),fl=Math.max(h,wy);S.high=Math.max(S.high,S.y-fl);S.fell=Math.max(S.fell||0,S.y);
 if((foot||S.mode==='ebike'||S.mode==='rc'||SNOW(S.mode))&&!S.glide&&!S.vert&&S.vy<-9&&S.y-fl<16&&S.high>18&&w===null&&S.y-fl>4){let safe=false;for(let q=1;q<=3;q++)if(waterY(S.x+fx*S.speed*q*.25,S.z+fz*S.speed*q*.25)!==null)safe=true;if(!safe&&!parkAt(S.mode,S.x,S.z)){if(!foot)setMode('foot',true);S.glide=true;S.trick=null;S.vy=-6;SW.open();sfx.chute();toast('Auto glider',1)}}
 if(S.glide)S.gT=(S.gT||0)+dt;else S.gT=0;
 if(S.y<=fl&&S.vy<=.5){const vy=S.vy;if(foot&&!S.glide&&w!==null&&wy>=h&&Math.max(S.high,S.fell-wy)>8)ev('dive',Math.max(S.high,S.fell-wy));S.y=fl;S.wv=L.inLake(S.x,S.z)?W.waveNow(S.x,S.z,S.t):0;S.fy=fl-S.wv-(w||0);S.fv=clamp(vy*.16,-2,0);S.air=false;S.vy=0;S.vg=0;S.psF=0;const chute=S.glide;
  if(chute){S.glide=false;S.trick=null;S.combo.push(['Smooth landing',120+Math.round((S.gT||0)*12)]);S.cool=.6}
  if(wheels&&wy<h){S.vy=vy;roll();return}
  if(wy>=h){const big=clamp(S.high/30,.05,1.4);burst(8+big*24|0,S.x,wy+.2,S.z,{s:.35+big*.7,v:4+big*6,up:1.6,c:0xf6fbf8,l:.6+big*.4});sfx.splash(big);land();if(S.mode==='ferry'){S.speed=Math.max(S.speed,8);burst(30,S.x,wy+.3,S.z,{s:1.1,v:9,up:1.4,c:0xf6fbf8,l:.9})}else{if(S.mode!=='foil'){S.fy=S.wv=undefined;setMode('foil')}S.speed=Math.max(S.speed,11)}}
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
/* ================= stamps: the good things to do round the lake ================= */
let save={};try{save=JSON.parse(localStorage.getItem('ramblerstahoe2')||'{}')}catch(e){}save.st=save.st||{};save.got=save.got||{};const store=()=>{try{localStorage.setItem('ramblerstahoe2',JSON.stringify(save))}catch(e){}};
const score=p=>{save.score=(save.score||0)+p;store();hudT=0};
const onRoad=(x,z)=>{let b=1e9,o=[x,z];for(const r of L.ROADS)for(const p of r.p){const d=Math.hypot(p[0]-x,p[1]-z);if(d<b){b=d;o=p}}return[o[0],o[1]]};
const along=(n,u)=>{const p=L.TRAILS.find(t=>t.n===n).p,q=p[Math.round(u*(p.length-1))];return[q[0],q[1]]},onRiver=(R,u)=>{const p=R[Math.round(u*(R.length-1))];return[p[0],p[1]]},fallPt=n=>{const f=W.FALLS.find(q=>q.n===n);return[f.end[0]+f.dx*1.5,f.end[2]+f.dz*1.5]};
/* pts: [x, z, height above the floor] ; kind: what you collect ; need: the ride that counts */
const STAMPS=[
 {id:'ferry',t:'Steam to Vikingsholm',h:'Paddle wheeler from any pier, then Dock',x:46,z:-160},
 {id:'bay',t:'eFoil round Fannette Island',h:'The only island in the lake',need:'foil',kind:'gem',r:6.5,pts:[[-352,-214],[-372,-219],[-402,-214],[-412,-196],[-392,-182],[-366,-190]]},
 {id:'kiva',t:'RC car: gems along Kiva Beach',h:'The pup gives chase',need:'rc',kind:'gem',r:3.4,pts:[[-40,-80],[-88,-104],[-104,-84],[-10,-92],[8,-106],[-62,-112]]},
 {id:'corral',t:'Corral Trail, top to bottom',h:'Berms, tables, trees',kind:'gem',r:5,pts:[.05,.22,.40,.58,.76,.95].map(u=>along('corral',u))},
 {id:'tm',t:'Lap Tahoe Mountain',h:'It starts at the porch',kind:'gem',r:5,pts:[.12,.34,.55,.75,.94].map(u=>along('tm1',u))},
 {id:'ridge',t:'Ride the crest of Angora Ridge',h:'Fallen Leaf on one side, the burn on the other',kind:'gem',r:5,pts:[.10,.36,.62,.9].map(u=>along('ridge',u))},
 {id:'leap',t:'Leap into Upper Angora Lake',h:'Run off the granite ledge, no chute',x:L.LEDGE.x,z:L.LEDGE.z},
 {id:'tallac',t:'Climb Mount Tallac',h:'Walk into the rock, then hammer Leap',x:-272,z:66},
 {id:'rings',t:'Fly the rings off Tallac',h:'Jump off the top, tap Chute',kind:'ring',r:11,air:true,x:-272,z:66,pts:[[-240,78,112],[-214,94,86],[-190,112,60],[-166,124,40]]},
 {id:'target',t:'Land your chute on a target',h:'West shore of Fallen Leaf, or Washoe Meadows',x:L.TARGET.x,z:L.TARGET.z},
 {id:'river',t:'Foil the Upper Truckee',h:'Every bend from Christmas Valley to the marsh',need:'foil',kind:'gem',r:6,pts:[.08,.24,.42,.60,.76,.92].map(u=>onRiver(L.TRUCKEE,u))},
 {id:'aloha',t:'Thread the islands of Lake Aloha',h:'High in Desolation',need:'foil',kind:'gem',r:6,pts:[[-498,150],[-476,172],[-452,150],[-430,166],[-440,132]]},
 {id:'rub',t:'Rubicon: crawl five classics',h:'Little Sluice, the Steps, the Soup Bowl, two whalebacks',need:'truck',kind:'gem',r:5.5,pts:[[L.SLUICE.x-20,L.SLUICE.z],[L.STEPS.x-15,L.STEPS.z],[L.BOWL4.x,L.BOWL4.z],[-520,-352],[-410,-350]]},
 {id:'cad',t:'Drive to the top of the Rubicon',h:'One full turn round Cadillac Hill, 80 m up',need:'truck',x:L.CAD.x,z:L.CAD.z},
 {id:'snow',t:'Sled the Hope Valley bowls',h:'Snow up here all year',need:'sled',kind:'gem',r:5.5,pts:[[352,232],[500,224],[520,300],[380,206],[310,316]]},
 {id:'ice',t:'60 mph on the frozen lake',h:'Hold Boost end to end',x:L.ICE.x,z:L.ICE.z},
 {id:'air',t:'2.5 seconds of sled air',h:'Any lip in Hope Valley, flat out',x:380,z:206},
 {id:'tow',t:'Tow El Macho round the lake',h:'Pull up at all seven flags',need:'car',kind:'flag',r:8,pts:[[-296,-160],[-340,-310],[330,-106],[458,-300],[-78,60],[-37,140],[330,336]].map(p=>onRoad(...p))},
 {id:'double',t:'Boost off a doubled-up swell',h:'eFoil, out where the cross waves meet',x:110,z:-290},
 {id:'roll',t:'Flip the paddle wheeler',h:'Jump, then Trick. The passengers are fine',x:120,z:-230},
 {id:'rock',t:'Land a trick off a wave rock',h:'Ride straight up the granite, from any side',x:L.WAVES[1][0],z:L.WAVES[1][1]},
 {id:'rim',t:'Drop in off the edge of the world',h:'It curls up all the way round',x:-60,z:372},
 {id:'falls',t:'Find three waterfalls',h:'Eagle, Cascade and Glen Alpine',kind:'gem',r:7,pts:['Eagle Falls','Cascade Falls','Glen Alpine Falls'].map(fallPt)},
 {id:'salmon',t:'See the salmon run',h:'Taylor Creek, but only in fall',x:-134,z:-76},
 {id:'stars',t:'Milky Way from Angora Ridge',h:'Come back after dark',x:-44,z:128},
 {id:'bear',t:'Meet a bear',h:'Not in winter. They are asleep',x:-164,z:-34},
 {id:'year',t:'Ride in all four seasons',h:'A new one every morning, or tap Season',x:L.HOME.x,z:L.HOME.z},
];
for(const s of STAMPS)if(s.pts&&s.x===undefined){s.x=s.pts[0][0];s.z=s.pts[0][1]}
/* the things to collect */
const gemG=(()=>{const g=new Geo(),a=0x35e0c8,b=0x1fb6a8,P=[[1,0,0],[0,0,1],[-1,0,0],[0,0,-1]];for(let i=0;i<4;i++){const p=P[i],q=P[(i+1)%4],c=i%2?a:b;g.tri([0,1.45,0],[q[0],0,q[2]],[p[0],0,p[2]],c);g.tri([0,-1.45,0],[p[0],0,p[2]],[q[0],0,q[2]],c)}return g.build()})();
const flagG=(()=>{const g=new Geo();g.cyl(.1,.1,4,0x4a2f2a,0,2,0,0,0,6);g.tri([0,4,0],[1.8,3.45,0],[0,2.9,0],0xffcf52);g.tri([0,2.9,0],[1.8,3.45,0],[0,4,0],0xffcf52);g.box(1.6,.2,1.6,0xd8432b,0,.1,0);return g.build()})();
const ringG=(()=>{const g=new Geo();g.torus(7,.6,0xffcf2a,0,0,0,0,0,0,6.2832,36,8);for(let i=0;i<8;i++){const a=i*.785;g.ball(.95,0xd8432b,Math.cos(a)*7,Math.sin(a)*7,0,1,1,1,8)}return g.build()})();
const glowM=ink({glow:1});
for(const s of STAMPS)if(s.pts)s.m=s.pts.map((p,i)=>{const m=new THREE.Mesh(s.kind==='flag'?flagG:s.kind==='ring'?ringG:gemG,glowM);const x=p[0],z=p[1];let y;if(p[2]==='deck')y=(W.deckAt(x,z)??ground(x,z))+2.2;else if(s.air)y=p[2];else{const w=waterY(x,z);y=s.kind==='flag'?W.floorAt(x,z):(w!==null?w+1.8:(W.deckAt(x,z)??ground(x,z))+(s.need==='rc'?1.3:2.4))}m.position.set(x,y,z);if(s.air){const q=s.pts[Math.min(i+1,s.pts.length-1)],o=s.pts[Math.max(i-1,0)];m.rotation.y=Math.atan2(q[0]-o[0],q[1]-o[1])}m.visible=false;scene.add(m);return m});
/* a bullseye on the meadow for parachutes */
for(const T_ of[L.TARGET,L.TARGET2]){const g=new Geo(),x=T_.x,z=T_.z,C=[0xd8432b,0xfbf0d9,0xd8432b,0xfbf0d9];[[9,7],[6.6,4.8],[4.4,2.6],[2.2,0]].forEach(([b,a],k)=>{for(let i=0;i<40;i++){const t=i/40*6.2832,u=(i+1)/40*6.2832,P=(r,q)=>[x+Math.cos(q)*r,ground(x+Math.cos(q)*r,z+Math.sin(q)*r)+.12,z+Math.sin(q)*r];g.quad(P(b,u),P(a,u),P(a,t),P(b,t),C[k],[0,1,0]);g.quad(P(b,t),P(a,t),P(a,u),P(b,u),C[k],[0,1,0])}});scene.add(new THREE.Mesh(g.build(),ink({double:true})))}
const has=id=>save.st[id];const gotN=s=>Object.keys(save.got[s.id]||{}).length;
function stamp(id){if(save.st[id])return;save.st[id]=1;store();const s=STAMPS.find(q=>q.id===id);score(1000);const n=Object.keys(save.st).length;$('stampT').textContent=s.t;$('stampN').textContent=`Stamp ${n} of ${STAMPS.length}`;$('stamp').className='on';clearTimeout(stamp.t);stamp.t=setTimeout(()=>$('stamp').className='',3600);if(XR.on)banner('Stamp earned',s.t);sfx.fan();pin=null;hudT=0;}
function collect(s,i){save.got[s.id]=save.got[s.id]||{};if(save.got[s.id][i])return;save.got[s.id][i]=1;store();score(100);const m=s.m[i];burst(14,m.position.x,m.position.y,m.position.z,{s:.4,v:6,c:0xfff0a0,l:.6});const n=gotN(s);sfx.tick(n);if(n>=s.pts.length)stamp(s.id);else toast(`${n} of ${s.pts.length}`,1.3);hudT=0}
const near=(x,z,r)=>Math.hypot(S.x-x,S.z-z)<r;
function ev(k,d){if(k==='combo'){if(S.pipeT>0&&(S.pipeK==='rock'||S.pipeK==='rim'))stamp(S.pipeK);if(S.mode==='ferry')stamp('roll')}
 if(k==='top'&&Math.hypot(d.x+272,d.z-66)<34&&S.y>92)stamp('tallac');
 if(k==='dive'){score(Math.round(d*8));banner('Cliff dive',`${Math.round(d)} m`);if(L.tarnSd(S.x,S.z,L.TARNS[3])<3)stamp('leap')}
 if(k==='air'){if(d.mode==='foil'&&d.h>7&&S.jw>2.2)stamp('double');if(SNOW(d.mode)&&d.t>=2.5)stamp('air')}
 if(k==='glide'){const q=Math.min(...[L.TARGET,L.TARGET2].map(t=>Math.hypot(S.x-t.x,S.z-t.z)));if(q<10){stamp('target');const p=q<2.5?500:q<6?300:150;score(p);banner(q<2.5?'Bullseye!':'On target','+'+p)}}}
/* places you have to get to yourself: arriving by map does not count */
function checks(dt){S.gone=(S.gone||0)+Math.min(30,S.speed||0)*dt;S.pipeT=Math.max(0,(S.pipeT||0)-dt);if(S.vert)S.pipeT=.6;
 if(!S.waveTip&&S.started&&S.mode!=='foot'&&L.waveD(S.x,S.z)<1){S.waveTip=1;toast('Wave rock: ride straight up it',2.2)}
 for(const s of STAMPS){if(!s.pts||has(s.id))continue;const got=save.got[s.id]||{};for(let i=0;i<s.pts.length;i++){if(got[i])continue;const p=s.m[i].position,d=Math.hypot(p.x-S.x,p.z-S.z);if(d>s.r)continue;const dy=Math.abs(p.y-S.y-1);if(dy>(s.air?s.r:s.kind==='flag'?6:8))continue;
   if(s.air&&!S.glide)continue;if(s.need&&(S.mode==='ski'?'sled':S.mode)!==s.need){if(toastT<=0)toast({rc:'The RC car gets these',car:'Bring the camper',truck:'Bring the 4x4',sled:'Get these on the sled',foil:'Get these on the water'}[s.need],1.4);continue}collect(s,i)}}
 if(S.mode==='foot'&&!S.air&&S.y>102&&near(-272,66,26))stamp('tallac');if(SNOW(S.mode)&&L.iceD(S.x,S.z)<0&&S.speed*2.237>=60)stamp('ice');if(S.mode==='truck'&&!S.air&&near(L.CAD.x,L.CAD.z,16))stamp('cad');
 if(SEA.i===2&&L.taylorSd(S.x,S.z)<5)stamp('salmon');if(palNow.n>.75&&L.near(S.x,S.z,L.ANGORA,20)<16)stamp('stars');
 if(S.gone>25){save.sea=save.sea||{};if(!save.sea[SEA.i]){save.sea[SEA.i]=1;store()}if(Object.keys(save.sea).length>3)stamp('year')}
 if((S.bearT=(S.bearT||0)-dt)<0){S.bearT=.4;if(SEA.i!==3)for(const b of F.beasts)if(b.k==='bear'&&near(b.x,b.z,13)){if(!has('bear'))toast('Hello, bear',1.6);stamp('bear')}}
 if(S.mode==='rc'&&F.pup.chasing)S.chaseT=(S.chaseT||0)+dt;else S.chaseT=0;if(S.chaseT>15){S.chaseT=0;score(150);sfx.bark();banner('The pup never gave up','+150')}}
function drawGoals(t){const g=pin&&!has(pin.id)?pin:null;for(const s of STAMPS){if(!s.pts)continue;const got=save.got[s.id]||{};for(let i=0;i<s.m.length;i++){const m=s.m[i],d=Math.hypot(m.position.x-S.x,m.position.z-S.z);const v=!has(s.id)&&!got[i]&&(d<(s.air?260:110)||g===s&&d<400);m.visible=v;if(!v)continue;if(s.kind==='gem'){m.rotation.y=t*1.7+i;m.scale.setScalar((s.need==='rc'?.62:.9)*(1+.08*Math.sin(t*4+i)))}else if(s.kind==='ring')m.scale.setScalar(1+.04*Math.sin(t*3+i))}}}
F.ev.on('honk',()=>sfx.honk());F.ev.on('caw',()=>sfx.caw());F.ev.on('bonk',()=>{});F.ev.on('boom',()=>sfx.boom());
let pin=null;const next=s=>{if(!s.pts)return s;const got=save.got[s.id]||{};let b=null,bd=1e9;s.pts.forEach((p,i)=>{if(got[i])return;const d=Math.hypot(p[0]-S.x,p[1]-S.z);if(d<bd){bd=d;b=p}});if(s.air&&!S.glide)return s;return b?{x:b[0],z:b[1]}:s};
const byNear=()=>STAMPS.filter(s=>!has(s.id)).sort((a,b)=>{const p=next(a),q=next(b);return Math.hypot(p.x-S.x,p.z-S.z)-Math.hypot(q.x-S.x,q.z-S.z)});
function goal(){if(pin&&!has(pin.id))return pin;return byNear()[0]||null}
$('goal').onclick=()=>{const o=byNear();if(o.length){const g=goal();pin=o[(o.indexOf(g)+1)%o.length];hudT=0;vrDirty=true}};
/* ================= drawing you ================= */
const V=(...a)=>new THREE.Vector3(...a),v1=V(),v2=V(),F0=V(0,0,-1),Rr=V(),mB=new THREE.Matrix4(),qB=new THREE.Quaternion(),qT=new THREE.Quaternion(),nrm=V(0,1,0),X3=V(1,0,0);
function animate(dt){const m=S.mode,fx=-Math.sin(S.yaw),fz=-Math.cos(S.yaw),p=me.p,t=S.t;
 /* which way is up for the thing you ride */
 const e=m==='car'||m==='truck'?1.6:1.1;if(S.vert){const v=S.vert,k=clamp(v.t/v.T,0,1);nrm.set(-v.ux*.96,.28,-v.uz*.96);const a=k*Math.PI;F0.set(v.ux*.28*Math.cos(a)+v.tx*Math.sin(a)*(v.vt>=0?1:-1),.96*Math.cos(a),v.uz*.28*Math.cos(a)+v.tz*Math.sin(a)*(v.vt>=0?1:-1))}
 else{let tx=0,tz=0;const cr=1;if(m==='ferry'&&!S.air){tx=(W.waveNow(S.x+7,S.z,t)-W.waveNow(S.x-7,S.z,t))/16;tz=(W.waveNow(S.x,S.z+7,t)-W.waveNow(S.x,S.z-7,t))/16}else if(!S.air&&!S.climb&&!WATER(m)&&m!=='foot'){tx=(floorAt(S.x+e,S.z,S.y+1)-floorAt(S.x-e,S.z,S.y+1))/(2*e);tz=(floorAt(S.x,S.z+e,S.y+1)-floorAt(S.x,S.z-e,S.y+1))/(2*e);if(!inPipe(S.x,S.z,2)){const q=m==='truck'?3.2:1.9;if(Math.abs(tx)>q)tx=0;if(Math.abs(tz)>q)tz=0}const l=Math.hypot(tx,tz),mx=inPipe(S.x,S.z,2)?4:m==='truck'?2.2:1.3;if(l>mx){tx*=mx/l;tz*=mx/l}}else if(S.air&&m!=='foot'&&!WATER(m)){const q=clamp(S.vy*.028,-.45,.45);tx=fx*q;tz=fz*q}
  v1.set(-tx*cr,1,-tz*cr).normalize();nrm.lerp(v1,1-Math.exp(-dt*(S.air?5:inPipe(S.x,S.z,2)?20:12))).normalize();F0.set(fx,0,fz)}
 F0.addScaledVector(nrm,-F0.dot(nrm)).normalize();Rr.crossVectors(F0,nrm).normalize();mB.makeBasis(Rr,nrm,v1.copy(F0).negate());qB.setFromRotationMatrix(mB);
 player.position.set(S.x,S.y,S.z);if(S.vert)player.quaternion.slerp(qB,Math.min(1,dt*18));else player.quaternion.copy(qB);
 if(S.climb){player.position.x-=S.climb.ux*.42;player.position.z-=S.climb.uz*.42;player.position.y-=.6}
 /* spin round the middle of the body */
 const mid=m==='car'||m==='truck'?1.4:m==='ferry'?3.6:m==='sled'?.85:m==='rc'?.35:.95;{const tr=m==='car'&&S.trick,q=tr?clamp(S.trick.t/S.trick.dur,0,1):0;pivot.position.set(0,mid+(tr&&Math.abs(S.trick.ax.y)<.8?Math.sin(q*Math.PI)*2.4:0),tr?2.9:0);holder.position.set(0,-mid,tr?-2.9:0)}if(S.glide){/* the whole rig turns about the wing, so he swings under it */pivot.position.y=SW.R;holder.position.y=-SW.R}S.pop=Math.max(0,(S.pop||0)-dt);holder.scale.setScalar(1-S.pop/.28*.35);
 let pose=null,k=0;qT.identity();
 if(S.trick){const q=S.trick;q.t+=dt;k=clamp(q.t/q.dur,0,1);const ez=k<.5?2*k*k:1-2*(1-k)*(1-k);qT.setFromAxisAngle(q.ax,q.turns*6.2832*lerp(k,ez,.45));pose=q.pose;if(q.t>=q.dur){if(S.glide){S.combo.push([q.n,q.pts]);S.trick=null}else{endTrick(q);S.trick=null;if(S.queue)doTrick()}}}
 if(S.glide){SW.step(dt);pivot.rotation.set(SW.b,0,SW.a,'YXZ')}else{SW.rest(dt);pivot.rotation.set(0,0,S.bank)}pivot.quaternion.multiply(qT);if(S.air&&m==='foot'&&!S.glide&&!S.trick&&S.vy<-8){const w=waterY(S.x+fx*3,S.z+fz*3);S.dive=lerp(S.dive,w!==null?1:.35,dt*3)}else S.dive=lerp(S.dive,0,dt*9);if(S.dive>.02){qT.setFromAxisAngle(X3,-S.dive*2.45);pivot.quaternion.multiply(qT)}
 const env=Math.sin(Math.min(1,k*1.15)*Math.PI);
 const steer=clamp(S.turn*.22,-.5,.5);for(const r in rides){const R=rides[r];if(!R.group.visible)continue;R.group.position.set(0,0,0);R.group.rotation.set(0,0,0);R.anim(R,r==='truck'?crawl(dt,steer,t):r==='ski'?skiPose(dt,p,t,pose,env0(k)):r==='ferry'?{roll:S.roll,pitch:S.air?0:clamp(S.boosting?.03:0,0,.05)}:{roll:S.roll,steer,crank:S.crank,lean:0,pitch:0,whip:0})}
 const bd=rides[RIDE_OF[m]]&&rides[RIDE_OF[m]].group;S.ph+=S.air&&m==='foot'?dt*4:0;
 p.twist=0;p.roll=0;p.hp=0;p.hy=0;p.ftl=p.ftr=0;p.kl.set(-.12,0,-1);p.kr.set(.12,0,-1);p.el.set(-.6,-.5,.5);p.er.set(.6,-.5,.5);let rate=16,sq=S.air?-.10:0;if(!S.air&&S.wasAir)S.crouch=1;S.wasAir=S.air;S.crouch=Math.max(0,(S.crouch||0)-dt*4);sq-=S.crouch*.16;me.g.rotation.set(0,0,0);me.g.position.set(0,0,0);
 if(m==='ebike'){const c=S.crank,b=1.12,stand=S.air||S.boosting;p.hip.set(0,(stand?1.26:1.165)+sq,stand?.20:.33);p.lean=stand?.62:.36;p.hp=-.1;const hs=Math.sin(steer),hc=Math.cos(steer);for(const s of[-1,1]){const h=s<0?p.hl:p.hr;h.set((s*.31*hc+.18*hs)*b,1.235*b,(-.47+.18*hc-s*.31*hs)*b)}for(const s of[-1,1]){const f=s<0?p.fl:p.fr,a=c+(s<0?Math.PI:0);f.set(s*.15*b,(.33+Math.cos(a)*.17)*b,(.06+Math.sin(a)*-.17)*b)}if(S.air||S.speed<1){p.fl.set(-.17,.40,-.12);p.fr.set(.17,.40,.24)}
  if(pose==='super'){p.hip.lerp(v1.set(0,1.75,.75),env);p.lean=lerp(p.lean,1.45,env);p.fl.lerp(v1.set(-.16,1.85,1.75),env);p.fr.lerp(v1.set(.16,1.85,1.75),env)}if(pose==='nohand'){p.hl.lerp(v1.set(-.95,1.8,.1),env);p.hr.lerp(v1.set(.95,1.8,.1),env);p.lean*=1-env}if(pose==='whip'){bd.rotation.y=6.2832*k;p.fl.lerp(v1.set(-.2,.75,.1),env);p.fr.lerp(v1.set(.2,.75,.1),env)}
 }
 else if(m==='truck'){const q=steer;me.g.position.set(-.40,1.12+CR.b,.18);me.g.rotation.set(CR.p,0,CR.l);p.hip.set(0,.72,.10);p.lean=-.02;p.roll=clamp(-CR.l*3,-.3,.3);p.fl.set(-.13,.30,-.58);p.fr.set(.13,.30,-.58);p.hl.set(-.19*Math.cos(q*2),1.12-Math.sin(q*2)*.13,-.46);p.hr.set(.19*Math.cos(q*2),1.12+Math.sin(q*2)*.13,-.46);p.hy=q*.5;if(S.air&&S.trick)p.hr.lerp(v1.set(.4,1.95,-.1),env)}
 else if(m==='ski')rate=18;/* posed with the skis */
 else if(m==='sled'){p.hip.set(0,(S.boosting||S.air?1.18:1.02)+sq,.42);p.lean=S.boosting?.60:.38;p.fl.set(-.34,.47,.20);p.fr.set(.34,.47,.20);const g=steer*.3;p.hl.set(-.36,1.21,-.18+g);p.hr.set(.36,1.21,-.18-g);if(pose==='super'){p.hip.lerp(v1.set(0,1.8,1.2),env);p.lean=lerp(p.lean,1.5,env);p.fl.lerp(v1.set(-.16,1.95,2.2),env);p.fr.lerp(v1.set(.16,1.95,2.2),env);p.hl.lerp(v1.set(-.12,1.0,.75),env);p.hr.lerp(v1.set(.12,1.0,.75),env)}if(pose==='heel'){p.fl.lerp(v1.set(-.05,1.55,-.55),env);p.fr.lerp(v1.set(.05,1.55,-.55),env)}if(pose==='hart'){p.hip.lerp(v1.set(0,1.75,.7),env);p.lean=lerp(p.lean,2.4,env);p.fl.lerp(v1.set(-.12,2.9,.6),env);p.fr.lerp(v1.set(.12,2.9,.6),env);p.hl.lerp(v1.set(-.12,1.0,.7),env);p.hr.lerp(v1.set(.12,1.0,.7),env)}if(pose==='whip')pivot.rotateZ(-.9*env),pivot.rotateY(.5*env)}
 else if(m==='ferry'){/* on the bridge, at the big wheel */me.g.position.set(0,6.05*FSC,-3.35*FSC);p.hip.set(0,.98,0);p.lean=.06;const q=steer*2.2;p.hl.set(-.42*Math.cos(q),1.18-Math.sin(q)*.4,-.50);p.hr.set(.42*Math.cos(q),1.18+Math.sin(q)*.4,-.50);p.fl.set(-.18,0,0);p.fr.set(.18,0,0);if(S.air){p.hr.set(.5,2.1,0);p.hl.set(-.5,2.1,0)}else if(S.boosting)p.hr.set(.32,2.05,-.1)}
 else if(m==='foil'&&S.craft===1||m==='jetski'){const up_=S.boosting||S.air;p.hip.set(S.bank*-.22,(up_?1.42:1.06)+sq,up_?.30:.34);p.lean=(up_?.62:.30)-sq*.4;p.hp=-.15;p.roll=-S.bank*.35;p.el.set(-.95,-.2,.4);p.er.set(.95,-.2,.4);p.fl.set(-.42,.44,.20);p.fr.set(.42,.44,.20);const g=clamp(S.turn*.22,-.5,.5)*.3;p.hl.set(-.34,1.24,-.28+g);p.hr.set(.34,1.24,-.28-g);if(pose==='method')p.fr.lerp(v1.set(-.75,1.5,-.2),env);if(pose==='indy'){p.hl.lerp(v1.set(-.95,1.9,.1),env);p.hr.lerp(v1.set(.95,1.9,.1),env)}}
 else if(m==='foil'){/* side on, soft knees, the little remote in the back hand */me.g.rotation.y=-1.5708;p.hy=1;const carve=clamp(S.turn*.35,-.4,.4);p.hip.set(0,.88+sq-Math.abs(carve)*.12,.05+carve*.18);p.lean=.14+Math.abs(carve)*.3;p.fl.set(-.30,.14,0);p.fr.set(.27,.14,0);const sw=Math.sin(t*1.7)*.05;p.hl.set(-.62,1.12+sw-carve*.3,-.14);p.hr.set(.40,.98-sw,-.22);if(S.boosting){p.hip.y-=.08;p.lean+=.1}if(pose==='method'){p.hl.lerp(v1.set(-.15,.2,.2),env);p.hip.y=lerp(p.hip.y,.6,env)}if(S.craft===2){p.hl.set(-.13,1.66,-.40);p.hr.set(.30,1.60,-.34);wing.group.position.set(.30,2.12+(S.air?.12:0),-.06);wing.group.rotation.set(.22+(S.wb=lerp(S.wb||0,S.boosting?.16:0,Math.min(1,dt*3))),-.42,-.30+S.bank*.3,'YXZ')}if(pose==='indy'){p.hr.lerp(v1.set(.05,.2,-.2),env);p.hip.y=lerp(p.hip.y,.6,env)}}
 else if(m==='rc'){p.hip.set(0,1.0,0);p.lean=.06;p.hl.set(-.13,1.12,-.36);p.hr.set(.13,1.12,-.36);p.fl.set(-.16,0,0);p.fr.set(.16,0,0);p.hp=.28;const dx=S.x-pilot.position.x,dz=S.z-pilot.position.z,a=Math.atan2(-dx,-dz);pilot.rotation.y+=wrap(a-pilot.rotation.y)*Math.min(1,dt*6);p.roll=clamp(-S.turn*.06,-.2,.2);if(Math.hypot(dx,dz)>30){const q=Math.min(1,dt*1.2);pilot.position.x+=dx*q*.5;pilot.position.z+=dz*q*.5;pilot.position.y=floorAt(pilot.position.x,pilot.position.z);const f=t*9;p.fl.set(-.12,Math.max(0,Math.cos(f))*.2,-Math.sin(f)*.4);p.fr.set(.12,Math.max(0,-Math.cos(f))*.2,Math.sin(f)*.4)}}
 else if(m==='foot'){const a=S.ph*1.05,v=S.speed,r=sm(1,9,v);if(S.climb){p.hip.set(0,.98,.02);p.lean=.18;const g=Math.sin(S.ph*2.0),u=S.climb.up>1?.25:0;p.hl.set(-.28,1.66+g*.26+u,-.40);p.hr.set(.28,1.66-g*.26+u,-.40);p.fl.set(-.26,.30-g*.22,-.34);p.fr.set(.26,.30+g*.22,-.34);p.kl.set(-1,0,-.6);p.kr.set(1,0,-.6);p.hp=-.4}
  else if(S.glide){/* sitting in the harness, a hand on each toggle: the inside one comes down, and the legs trail behind the swing */const dn=clamp(SW.w*.55,-1,1),tr=clamp(-SW.av*.35,-.5,.5),fw=clamp(-SW.bv*.4,-.4,.4);p.hip.set(0,.96,.10);p.lean=-.10;p.roll=clamp(-SW.a*.12,-.12,.12);p.fl.set(-.13+tr,.40+Math.abs(tr)*.1,-.62+fw);p.fr.set(.13+tr,.40+Math.abs(tr)*.1,-.62+fw);p.hl.set(-.36,2.02-Math.max(0,dn)*.62-(S.flare||0)*.7,-.06);p.hr.set(.36,2.02-Math.max(0,-dn)*.62-(S.flare||0)*.7,-.06);p.hy=clamp(SW.w*.3,-.5,.5)}
  else if(S.air){const fl=Math.sin(t*9)*.12;p.hip.set(0,1.0,0);p.lean=.1;p.hl.set(-.65,1.5+fl,0);p.hr.set(.65,1.5-fl,0);p.fl.set(-.16,.15,.12);p.fr.set(.16,.22,-.2);if(S.dive>.3){p.hl.set(-.07,2.05,-.05);p.hr.set(.07,2.05,-.05);p.fl.set(-.07,.02,.03);p.fr.set(.07,.02,.03);p.lean=0}
   if(pose==='tuck'){p.hip.y=1;p.lean=.9;p.fl.set(-.12,.72,-.40);p.fr.set(.12,.72,-.40);p.hl.set(-.2,.85,-.48);p.hr.set(.2,.85,-.48)}if(pose==='pike'){p.lean=1.7*env;p.fl.set(-.09,.1,-.1);p.fr.set(.09,.1,-.1);p.hl.set(-.1,.3,-.3);p.hr.set(.1,.3,-.3)}if(pose==='swan'){p.lean=-.15;p.hl.set(-.95,1.55,0);p.hr.set(.95,1.55,0);p.fl.set(-.06,.02,.05);p.fr.set(.06,.02,.05)}}
  else{const s=Math.sin(a*1.5),c=Math.cos(a*1.5),L1=.18+r*.34;p.hip.set(0,.97-r*.06+Math.abs(c)*.05*r,0);p.lean=.05+r*.28;if(v<.4){p.fl.set(-.13,0,0);p.fr.set(.13,0,0);p.hl.set(-.28,.78,-.04);p.hr.set(.28,.78,-.04);p.hip.y=.985+Math.sin(t*2)*.006}else{p.fl.set(-.10,Math.max(0,c)*(.14+r*.30),-s*L1);p.fr.set(.10,Math.max(0,-c)*(.14+r*.30),s*L1);p.hl.set(-.30,.88+r*.16+Math.max(0,s)*.1,s*(.2+r*.25)-.06);p.hr.set(.30,.88+r*.16+Math.max(0,-s)*.1,-s*(.2+r*.25)-.06);rate=30}}}
 me.ease(dt,rate);friend(m==='sled'&&!S.climb&&!S.glide,dt,t);
 canopy.group.visible=S.glide||SW.away>0;SW.draw(dt);
 if(m==='foot')S.bank=0;
 /* shadow and wake */
 const fl=floorAt(S.x,S.z,S.y+.3),wy=waterY(S.x,S.z),gy=wy!==null?Math.max(wy===0?W.waveNow(S.x,S.z,S.t):wy,fl):fl,hh=S.y-gy;blob.visible=!S.climb&&hh<140&&!(m==='ferry'&&!S.air);if(blob.visible){const q=(m==='car'?1.7:m==='truck'?1.8:m==='ferry'?4.2:m==='sled'?1.1:.75)*(1+clamp(hh*.03,0,1.6));blob.scale.set(q,m==='car'?q*1.6:m==='ferry'?q*2.6:m==='truck'?q*1.2:q,1);blob.position.set(S.x,gy+.06,S.z);if(S.air||WATER(m))blob.quaternion.setFromAxisAngle(X3,-1.5708);else{blob.quaternion.copy(player.quaternion);blob.rotateX(-1.5708)}blob.material.uniforms.uA.value=.45*(1-clamp(hh/90,0,.6))}
 trails(dt,m,fx,fz);towStep(dt);towAir(dt);idleStep(t);
 if(m==='foil'&&!S.air&&S.speed>7&&Math.random()<dt*14*S.speed/18)puff(S.x-fx*.7,(S.wv||0)+(S.wl||0)+.1,S.z-fz*.7,{s:.2,v:1.2+Math.abs(S.turn)*1.6,up:1.3,c:0xf6fbf8,l:.4,vx:-fx*2,vz:-fz*2});
 if(m==='car'&&S.boosting&&S.speed>18&&Math.random()<dt*24)puff(S.x-fx*3.6,S.y+.7,S.z-fz*3.6,{s:.3,v:.8,g:0,c:0xffd76a,l:.35,grow:.5});
 if(m==='ferry'){/* steam from the stacks, white water off the wheel */const c=Math.cos(S.yaw),q=-Math.sin(S.yaw),k=1+S.speed*.05;if(!S.air&&Math.random()<dt*3.2*k)for(const o of[-1.5,1.5]){v2.set(o,12.6,-2.8);holder.localToWorld(v2.divideScalar(1));puff(v2.x,v2.y,v2.z,{s:.55,v:.4,vy:2.6,g:-.8,c:0xf4f0ea,a:.42,l:1.5,grow:1.6,vx:fx*S.speed*.3,vz:fz*S.speed*.3})}
  if(!S.air&&S.speed>1.5)for(let i=0;i<2;i++)if(Math.random()<dt*(6+S.speed*1.3)){const o=rand(-2.4,2.4);puff(S.x-fx*13+c*o,W.waveNow(S.x-fx*13,S.z-fz*13,t)+.3,S.z-fz*13+q*o,{s:.5,v:1.5,vy:2.2,c:0xf8fcfa,l:.6,vx:-fx*2,vz:-fz*2})}}
 lamp(m,fx,fz);drawGoals(t)}
const LAMP={ebike:[1.3,.5,1],car:[1.1,2.4,1.25],truck:[1.7,2.2,1.35],sled:[.9,1.2,1.1],ski:[1.2,.4,.6],ferry:[8,9,1.6],rc:[.6,.5,.6],foil:[1.4,.5,.5],foot:[1.6,.2,.45]};
function lamp(m,fx,fz){const l=LAMP[m],k=S.climb||S.glide?0:l[2]*sm(.25,.8,palNow.n);U.uLampK.value=k;U.uLampP.value.set(S.x+fx*l[1],S.y+l[0],S.z+fz*l[1]);U.uLampD.value.set(F0.x,F0.y-(m==='ferry'?.34:.16),F0.z).normalize()}

/* the crawler's axles find the rock on their own while the body lags behind and leans */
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
/* a friend on skis, on a rope behind the snowmobile. He carves from side to side, and goes off every lip a moment after you do */
const FR={g:null,x:0,z:0,y:0,vy:0,yaw:0,p:0,air:false,bank:0,on:0,h0:new THREE.Vector3(),h1:new THREE.Vector3()},ROPE=6.6;
function friend(on,dt,t){if(!on||dt<=0){if(FR.g&&!on){FR.g.visible=FR.rope.visible=false;FR.on=0}return}
 if(!FR.g){FR.g=new THREE.Group();FR.r=new Rider('plum');const d=R0.ski();FR.s=new Rig(d.g,d.bones,{hull:.016});FR.s.anim=d.anim;FR.s.group.scale.setScalar(1.12);FR.g.add(FR.r.g,FR.s.group);FR.g.rotation.order='YXZ';const g=new Geo();g.rod([0,0,0],[0,0,1],.022,0xf4ead6,.022,5);FR.rope=new THREE.Mesh(g.build(),ink());FR.rope.frustumCulled=false;scene.add(FR.g,FR.rope);FR.off=[new THREE.Vector3(0,-90,0),new THREE.Vector3(0,-90,0)]}
 const fx=-Math.sin(S.yaw),fz=-Math.cos(S.yaw),hx=S.x-fx*1.5,hz=S.z-fz*1.5;if(!FR.on||Math.hypot(FR.x-hx,FR.z-hz)>26){FR.x=hx-fx*ROPE;FR.z=hz-fz*ROPE;FR.y=floorAt(FR.x,FR.z,S.y+3);FR.vy=0;FR.on=1}
 let dx=hx-FR.x,dz=hz-FR.z,d=Math.hypot(dx,dz)||1;if(d>ROPE){const k=(d-ROPE)/d;FR.x+=dx*k;FR.z+=dz*k;dx=hx-FR.x;dz=hz-FR.z;d=ROPE}
 /* swing wide on the edges */
 const fast=clamp(S.speed/16,0,1),w=Math.sin(t*.95)*fast*2.6*dt;if(!FR.air){FR.x-=dz/d*w;FR.z+=dx/d*w}
 const gy=floorAt(FR.x,FR.z,FR.y+2.5),was=FR.y;if(FR.air||gy<FR.y+FR.vy*dt-19*dt*dt-.03){FR.vy-=19*dt;FR.y+=FR.vy*dt;FR.air=true;if(FR.y<=gy){FR.y=gy;FR.vy=0;FR.air=false;if(S.speed>5)burst(7,FR.x,FR.y+.1,FR.z,{s:.3,v:2.6,c:0xffffff,l:.5})}}else{FR.y=gy;FR.vy=clamp((gy-was)/dt,-14,14)}
 FR.yaw+=wrap(Math.atan2(-dx,-dz)-FR.yaw)*Math.min(1,dt*9);FR.bank=lerp(FR.bank,FR.air?0:Math.cos(t*.95)*.42*fast,Math.min(1,dt*6));
 const ax=-Math.sin(FR.yaw),az=-Math.cos(FR.yaw),sl=FR.air?clamp(FR.vy*.03,-.3,.3):Math.atan((floorAt(FR.x+ax,FR.z+az,FR.y+1.5)-floorAt(FR.x-ax,FR.z-az,FR.y+1.5))/2);FR.p=lerp(FR.p,clamp(sl,-.9,.9),Math.min(1,dt*10));
 FR.g.visible=FR.rope.visible=true;FR.g.position.set(FR.x,FR.y,FR.z);FR.g.rotation.set(FR.p,FR.yaw,FR.bank*.7);const q=FR.r.p,up=FR.air?.10:0;q.hip.set(-FR.bank*.10,.80+up,.26);q.lean=.06;q.roll=-FR.bank*.3;q.hp=.05;q.fl.set(-.16,.10,-.10);q.fr.set(.16,.10,-.10);q.kl.set(-.05,0,-1);q.kr.set(.05,0,-1);q.hl.set(-.10,1.06,-.56);q.hr.set(.10,1.06,-.56);FR.r.ease(dt,14);FR.s.anim(FR.s,{wide:.143,edge:FR.bank*.8,hands:FR.off,stag:.09,tip:FR.air?-.2:0});
 if(!FR.air&&S.speed>6&&Math.random()<dt*22)puff(FR.x,FR.y+.1,FR.z,{s:.28,v:1.8,up:1.4,c:0xffffff,l:.55,vx:-ax*2,vz:-az*2});
 FR.g.updateMatrixWorld(true);FR.h0.set(0,1.06,-.60).applyMatrix4(FR.g.matrixWorld);player.updateWorldMatrix(true,true);FR.h1.set(0,.55,1.75).applyMatrix4(holder.matrixWorld);FR.rope.position.copy(FR.h0);FR.rope.lookAt(FR.h1);FR.rope.scale.set(1,1,FR.h0.distanceTo(FR.h1))}
const CR={f:0,r:0,l:0,p:0,b:0};function crawl(dt,steer,t){const c=Math.cos(S.yaw),s=Math.sin(S.yaw),h=(u,v)=>floorAt(S.x+c*v+s*u,S.z-s*v+c*u,S.y+1.6),k=1-Math.exp(-dt*14);let f=0,r=0;if(!S.air&&!S.vert){const a=h(-1.5,-1.18),b=h(-1.5,1.18),d=h(1.5,-1.18),e=h(1.5,1.18),lean=((b-a)+(e-d))/4.72;f=clamp((b-a)/2.36-lean,-.42,.42);r=clamp((e-d)/2.36-lean,-.42,.42)}CR.f=lerp(CR.f,f,k);CR.r=lerp(CR.r,r,k);const al=clamp(S.turn*.05*Math.min(1,S.speed/8)+Math.sin(t*23)*.004*Math.min(1,S.speed/4),-.14,.14);CR.l=lerp(CR.l,al,dt*7);CR.p=lerp(CR.p,clamp((S.speed-(CR.v??S.speed))*-.08/Math.max(dt,.01)*.1,-.10,.10),dt*5);CR.v=S.speed;CR.b=lerp(CR.b,S.air?.16:0,dt*8);return{t,roll:S.roll,steer,artF:CR.f,artR:CR.r,lean:CR.l,pitch:CR.p,bob:CR.b}}
function trails(dt,m,fx,fz){const w=WATER(m)&&!S.air,big=m==='ferry'?3.4:1;for(const q of trail)q.t+=dt;while(trail.length&&(trail[trail.length-1].t>2.6||trail.length>=TN))trail.pop();if(w&&S.speed>1.5&&(!trail.length||Math.hypot(trail[0].x+fx*(big>1?12:.6)-S.x,trail[0].z+fz*(big>1?12:.6)-S.z)>.8*big))trail.unshift({b:big,x:S.x-fx*(big>1?12:.6),z:S.z-fz*(big>1?12:.6),rx:Math.cos(S.yaw),rz:-Math.sin(S.yaw),t:0,v:S.speed});
 if(!w&&trail.length&&!trail[0].cut)trail[0].cut=1;for(let i=0;i<TN;i++){const q=trail[Math.min(i,trail.length-1)],o=i*12,c=i*16;if(!q){for(let k=0;k<4;k++)ta[c+k*4+3]=0;continue}const a=q.cut||i>=trail.length?0:(1-q.t/2.6)*Math.min(1,q.v/9),y=W.waveNow(q.x,q.z,S.t)+.06,inn=(.08+q.t*.45)*(q.b||1),ou=(.24+q.t*1.0)*(q.b||1);[[-ou],[-inn],[inn],[ou]].forEach(([d],k)=>{tp[o+k*3]=q.x+q.rx*d;tp[o+k*3+1]=y;tp[o+k*3+2]=q.z+q.rz*d;ta[c+k*4]=.97;ta[c+k*4+1]=.99;ta[c+k*4+2]=.97;ta[c+k*4+3]=a*.8})}
 tg.attributes.position.needsUpdate=true;tg.attributes.aC.needsUpdate=true}
/* ================= sound ================= */
let AC=null,out,mute=false;try{mute=localStorage.getItem('th2mute')==='1'}catch(e){}const snd={};
function wake(){if(AC){if(AC.state==='suspended')AC.resume();return}try{AC=new AudioContext()}catch(e){return}out=AC.createGain();out.gain.value=mute?0:.8;out.connect(AC.destination);
 const nb=AC.createBuffer(1,AC.sampleRate*2,AC.sampleRate),d=nb.getChannelData(0);let l=0;for(let i=0;i<d.length;i++){const w=Math.random()*2-1;l=l*.97+w*.03;d[i]=w*.35+l*4*.6}snd.nb=nb;
 const loop=(type,f,q)=>{const s=AC.createBufferSource();s.buffer=nb;s.loop=true;const b=AC.createBiquadFilter();b.type=type;b.frequency.value=f;b.Q.value=q;const g=AC.createGain();g.gain.value=0;s.connect(b).connect(g).connect(out);s.start(0,Math.random());return{b,g}};
 snd.wind=loop('bandpass',500,.6);snd.water=loop('lowpass',900,.3);
 const o=AC.createOscillator(),o2=AC.createOscillator(),mf=AC.createBiquadFilter(),mg=AC.createGain();o.type='sawtooth';o2.type='triangle';mf.type='lowpass';mf.frequency.value=700;mg.gain.value=0;o.connect(mf);o2.connect(mf);mf.connect(mg).connect(out);o.start();o2.start();snd.m={o,o2,mf,mg};
 /* a slow pad that changes chord with the country */
 const pg=AC.createGain(),pf=AC.createBiquadFilter();pf.type='lowpass';pf.frequency.value=650;pg.gain.value=.045;pf.connect(pg).connect(out);snd.pad=[0,1,2,3].map(i=>{const a=AC.createOscillator(),g=AC.createGain();a.type=i%2?'triangle':'sawtooth';g.gain.value=.25;a.connect(g).connect(pf);a.detune.value=(i-1.5)*5;a.start();return a})}
const CH={pines:[110,164.8,220,277.2],lake:[98,146.8,220,293.7],bay:[116.5,174.6,220,293.7],leaf:[87.3,130.8,196,261.6],high:[123.5,185,246.9,311.1],meadow:[98,146.8,196,246.9],rub:[82.4,123.5,164.8,207.7],snow:[130.8,196,293.7,329.6]};
function note(f,d,v,type='triangle',at=0,f2){if(!AC||mute)return;const t=AC.currentTime+at,o=AC.createOscillator(),g=AC.createGain();o.type=type;o.frequency.setValueAtTime(f,t);if(f2)o.frequency.exponentialRampToValueAtTime(f2,t+d);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(v,t+.012);g.gain.exponentialRampToValueAtTime(.0001,t+d);o.connect(g).connect(out);o.start(t);o.stop(t+d+.05)}
function hiss(d,v,f,f2,q=.8,at=0){if(!AC||mute)return;const t=AC.currentTime+at,s=AC.createBufferSource(),b=AC.createBiquadFilter(),g=AC.createGain();s.buffer=snd.nb;b.type='bandpass';b.Q.value=q;b.frequency.setValueAtTime(f,t);b.frequency.exponentialRampToValueAtTime(f2||f,t+d);g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.0001,t+d);s.connect(b).connect(g).connect(out);s.start(t,Math.random());s.stop(t+d)}
const sfx={swap(){note(392,.12,.10);note(587,.16,.10,'triangle',.07)},jump(){hiss(.16,.18,700,1800);note(180,.16,.10,'sine',0,330)},trick(){hiss(.22,.12,900,2600,2)},tick(n){note([523,587,659,784,880,1047][Math.min(5,n-1)],.18,.10)},land(){hiss(.12,.22,260,120);note(90,.12,.14,'sine',0,55)},thud(){hiss(.25,.3,200,80);note(75,.25,.2,'sine',0,40)},splash(k){hiss(.35+k*.5,.22+k*.3,1400,300,.5);hiss(.5+k*.6,.14+k*.2,500,140,.4)},whoosh(){hiss(.6,.28,400,2200,1.4)},chute(){hiss(.35,.3,300,1100,.9);note(220,.3,.06,'sine')},leap(){note(330,.09,.09,'square',0,440)},grab(){hiss(.08,.2,800)},top(){[392,494,587,784].forEach((f,i)=>note(f,.35,.09,'triangle',i*.09))},lip(){hiss(.12,.2,1600,2600,3)},grind(){hiss(.5,.16,3200,2600,6)},fan(){[523,659,784,1047,1319].forEach((f,i)=>note(f,.45,.11,'triangle',i*.085))},bark(){for(const a of[0,.16,.3])note(330,.1,.14,'sawtooth',a,190)},seal(){note(190,.25,.05,'sawtooth',0,150)},whistle(){for(const[f,a]of[[311,.05],[392,.045],[466,.035]]){note(f*.97,.9,a,'triangle',0,f);note(f,.5,a*.8,'triangle',.95)}hiss(1.1,.05,1800,2200,2)},boom(){hiss(.5,.05,160,60,.8);note(62,.4,.05,'sine',.1,38);hiss(.5,.018,3200,5000,2,.35)},caw(){note(520,.16,.03,'sawtooth',0,380);note(500,.16,.03,'sawtooth',.24,360)},honk(){note(420,.16,.06,'sawtooth',0,360)},blow(k){hiss(.9,.25*k,900,500,.5)}};
let pluck=0;
function sound(dt,zone){if(!AC||!snd.wind)return;const t=AC.currentTime,to=(p,v,k=.15)=>p.setTargetAtTime(v,t,k),v=S.speed,air=S.air?1:0;/* wind only under a canopy or in a long fall, never on wheels */to(snd.wind.g.gain,S.glide?.045:S.mode==='foot'&&air&&S.vy<-10?.06:0,.4);to(snd.wind.b.frequency,380,.4);let near=0;for(const f of W.FALLS)near=Math.max(near,1-Math.hypot(f.end[0]-S.x,f.end[2]-S.z)/70);to(snd.water.g.gain,Math.max(near*.42,S.mode==='foil'?.018+Math.min(v,20)*.001:S.mode==='ferry'?.03+Math.min(v,20)*.004:0));to(snd.water.b.frequency,near>.1?1500:420+v*14);
 /* [idle Hz, flat-out Hz, loudness, muffle]: flat out is only as busy as an engine cruising in top gear. Pedal bikes, electric or not, have no motor sound */
 const mt={car:[30,55,.075,380],truck:[26,48,.09,340],sled:[34,60,.06,400],ferry:[22,34,.06,260],rc:[80,125,.007,420],foil:S.craft===1?[36,60,.05,420]:[58,78,S.craft===2?0:.006,260]}[S.mode];if(mt&&(v>.5)){const f=mt[0]+(mt[1]-mt[0])*Math.pow(clamp(v/(M[S.mode]?.b||30),0,1),.7);to(snd.m.o.frequency,f,.25);to(snd.m.o2.frequency,f*1.5,.25);to(snd.m.mf.frequency,mt[3]);to(snd.m.mg.gain,mt[2]*(.6+.4*Math.min(1,v/20)),.25)}else to(snd.m.mg.gain,0);
 const c=CH[zone]||CH.pines;snd.pad.forEach((o,i)=>to(o.frequency,c[i],1.2));pluck-=dt;if(pluck<0){pluck=rand(.5,2.4);const n=c[(Math.random()*4)|0]*[2,2,4,3][(Math.random()*4)|0];note(n,1.8,.028,'sine');note(n*2,1.2,.009,'sine',.02)}}
/* ================= camera ================= */
const camT=V(),camP=V();let camInit=false,zoomF=1;const ZOOMS=[['Close',1],['Mid',1.6],['Far',2.5],['Sky',4.4]];let zoomI=1;try{const z=localStorage.getItem('th2zoom');if(z!==null&&ZOOMS[+z])zoomI=+z}catch(e){}
$('zoom').onclick=()=>{zoomI=(zoomI+1)%4;zoomF=1;try{localStorage.setItem('th2zoom',zoomI)}catch(e){}$('zoom').textContent='Zoom: '+ZOOMS[zoomI][0]};$('zoom').textContent='Zoom: '+ZOOMS[zoomI][0];
function lens(){camera.fov=innerWidth<innerHeight?62:48;camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix()}lens();
const DIST={ebike:10.5,car:18,truck:14.5,sled:13.5,ski:11.5,ferry:34,rc:9,foil:12.5,foot:10};let camD=14,pitchK=0,hillK=0;
/* lazy chase: eases round behind you, holds still on foot, in the air and on walls, and for a while after you move the view yourself */
let chase=true,backT=0,swing=0;try{chase=localStorage.getItem('ramblerscam')!=='free'}catch(e){}
const camLabel=()=>$('cam').textContent='Cam: '+(chase?'Follow':'Free');$('cam').onclick=()=>{chase=!chase;look0=-9;try{localStorage.setItem('ramblerscam',chase?'follow':'free')}catch(e){}camLabel()};camLabel();
function chaseCam(dt){const d=wrap(S.yaw-camYaw),go=S.speed>3&&!S.climb&&!S.vert&&(!S.air||S.glide)&&(S.mode!=='foot'||S.glide||S.speed>6)&&!look&&S.t-look0>3&&!inPipe(S.x,S.z,4);backT=go&&Math.abs(d)>2.3?backT+dt:0;const turn=go&&(Math.abs(d)<=2.3||backT>1.2);swing=turn?Math.min(1,swing+dt*1.2):0;if(turn)camYaw+=clamp(d*1.5,-1.5,1.5)*swing*dt*(S.mode==='foot'?.5:1)}
function follow(dt){if(S.fpv){FPV.seat(dt);return}const m=S.mode,high=S.y-floorAt(S.x,S.z,S.y+1);if(chase)chaseCam(dt);if(look)look0=S.t;
 if(S.climb)camYaw+=wrap(S.yaw-camYaw)*Math.min(1,dt*2.4);
 camD=lerp(camD,DIST[m]*(S.glide?1.6:S.climb?1.4:1)*(1+(S.air?0:Math.min(.20,S.speed/130))),Math.min(1,dt*2.5));const d=camD*ZOOMS[zoomI][1]*zoomF,cliff=m==='foot'&&(high>10||S.climb);pitchK=lerp(pitchK,S.climb?-.22:cliff?.22:0,Math.min(1,dt*2));/* tip with the hill: look up a climb, look down a descent */
 const cx=Math.sin(camYaw)*13,cz=Math.cos(camYaw)*13,hill=S.climb||high>14||waterY(S.x,S.z)!==null||inPipe(S.x,S.z,4)?0:Math.atan((ground(S.x-cx,S.z-cz)-ground(S.x+cx,S.z+cz))/26);hillK=lerp(hillK,clamp(hill,-.5,.5),Math.min(1,dt*1.6));const pt=clamp(camPitch+pitchK-hillK*(hillK>0?.85:.35)+(ZOOMS[zoomI][1]>2?.16:0),S.climb?.08:-.2,1.35);
 const wet=WATER(m)&&!S.air;S.cy=S.cy===undefined||Math.abs(S.cy-S.y)>12?S.y:lerp(S.cy,S.y,1-Math.exp(-dt*(wet?1.6:S.air?16:22)));camT.set(S.x,S.cy+(m==='rc'?1.2:m==='car'||m==='truck'?2.2:m==='ferry'?5.5:1.5),S.z);const cp=Math.cos(pt)*d,ah=S.climb?0:d*.30*(1-sm(.5,1.1,pt)),up=S.climb?1:d*.085;camA.set(S.x-Math.sin(camYaw)*ah,camT.y+up,S.z-Math.cos(camYaw)*ah);camP.set(S.x+Math.sin(camYaw)*cp,camT.y+Math.sin(pt)*d,S.z+Math.cos(camYaw)*cp);
 /* rise over banks and hummocks; a cliff is not worth climbing for, the window through it does that */
 let y=camP.y;if(!S.climb)for(let i=3;i<=12;i++){const t=i/12,h=ground(lerp(camT.x,camP.x,t),lerp(camT.z,camP.z,t))+1.2;if(h<camT.y+9)y=Math.max(y,camT.y+(h-camT.y)/t)}camP.y=Math.min(y,camT.y+d*1.1);{const h=ground(camP.x,camP.z);if(h<camT.y+14)camP.y=Math.max(camP.y,h+1.4);if(waterY(camP.x,camP.z)!==null)camP.y=Math.max(camP.y,2.6+W.waveNow(camP.x,camP.z,S.t))}
 /* under an arch come in a little. If that would put the camera on your back, stay out and let the slot through the rock open instead */
 {let k=1;if(!S.climb){const n=20;for(let i=3;i<=n;i++){const t=i/n;if(W.solidAt(lerp(camT.x,camP.x,t),lerp(camT.y+.5,camP.y,t)-.3,lerp(camT.z,camP.z,t))){k=Math.max(Math.min(1,7/d),(i-1.6)/n);break}}}if(k<.62)k=1;pullK=k<pullK?lerp(pullK,k,1-Math.exp(-dt*11)):lerp(pullK,k,1-Math.exp(-dt*1.6));if(pullK<.995){camP.x=lerp(camT.x,camP.x,pullK);camP.z=lerp(camT.z,camP.z,pullK);camP.y=lerp(camT.y+1.1*(1-pullK),camP.y,pullK);camA.x=lerp(S.x,camA.x,pullK);camA.z=lerp(S.z,camA.z,pullK)}}
 /* move with the rider first, then ease: an uneven frame can no longer jerk the picture */
 const rig=!(S.vert||S.climb),jx=S.x-(S.pcx??S.x),jz=S.z-(S.pcz??S.z);S.pcx=S.x;S.pcz=S.z;if(rig){const k=1-Math.exp(-dt*2.5);S.lvx=lerp(S.lvx||0,-Math.sin(S.yaw)*S.speed,k);S.lvz=lerp(S.lvz||0,-Math.cos(S.yaw)*S.speed,k);if(Math.hypot(jx,jz)<6){camera.position.x+=jx;camera.position.z+=jz;cL.x+=jx;cL.z+=jz}camP.x-=S.lvx*.15;camP.z-=S.lvz*.15;camA.x-=S.lvx*.06;camA.z-=S.lvz*.06}
 if(!camInit||camera.position.distanceTo(camP)>90){camera.position.copy(camP);cL.copy(camA);camInit=true;hillK=clamp(hill,-.8,.9)}else{camera.position.lerp(camP,1-Math.exp(-dt*6));cL.lerp(camA,1-Math.exp(-dt*14))}camera.lookAt(cL)}
let look0=-9,pullK=1;const cL=V(),camA=V();
/* are you really hidden? Check a few times a second, wait a moment, and open along the whole route: about 15 m behind and 26 m ahead */
const CUTR={rc:6,foot:6.5,car:8.5,truck:8.5,ferry:14};let cutT=0,cutN=0,cutHid=0;
/* the way you came and the way you can go: feel along the ground a few metres at a time, bending round corners */
const routeV=V();function route(sign,n,to,snap){let x=S.x,z=S.z,y=S.y,h=S.yaw+(sign<0?Math.PI:0);const fly=S.air&&S.y-floorAt(x,z,y+1)>12;for(let i=0;i<n;i++){let ok=false;for(const o of fly?[0]:[0,.3,-.3,.6,-.6,.95,-.95]){const a=x-Math.sin(h+o)*4.4,b=z-Math.cos(h+o)*4.4,w=waterY(a,b),f=Math.max(floorAt(a,b,y+1.6),w===null?-99:w);if(!fly&&f-y>2.8)continue;x=a;z=b;if(!fly)y=lerp(y,Math.max(f,y-4),.8);h+=o*.8;ok=true;break}if(!ok)break}routeV.set(x,y+1,z);if(to.distanceTo(routeV)>45)to.copy(routeV);else to.lerp(routeV,snap)}
function porthole(dt){if(cutHid>0||cutN>.02){const k=cutN<.05?1:1-Math.exp(-dt*5);route(1,6,U.uPb.value,k);route(-1,4,U.uPa.value,k)}if((cutT-=dt)<0){cutT=.09;const e=U.uEye.value,h=S.mode==='ferry'?5:1.3;let hid=false;if(!S.climb&&S.started!==0){const c=(y,s)=>W.hides(e.x,e.y,e.z,S.x+Math.cos(camYaw)*s,S.y+y,S.z-Math.sin(camYaw)*s);hid=c(h,0)&&(c(h*.5,.5)||c(h*.5,-.5))}cutHid=hid?Math.min(4,cutHid+1):Math.max(0,cutHid-1)}
 const v=cutHid>0||XR.on;for(const k in rides)if(rides[k].ghost)rides[k].ghost.visible=v;if(me.rig.ghost)me.rig.ghost.visible=v;
 if(S.fpv)cutHid=0;const on=cutHid>=3?1:cutHid===0?0:cutN>.5?1:0;cutN=lerp(cutN,on,1-Math.exp(-dt*(on?7:9)));U.uCut.value=S.fpv?0:cutN*(CUTR[S.mode]||7);const e=U.uEye.value;U.uDark.value=cutN>.05&&ground(e.x,e.z)>e.y?Math.min(1,cutN*1.5):0}
/* ================= words on screen ================= */
let toastT=0,bannerT=0,hudT=0,zone='',vrDirty=true;
function toast(m,s=1.6){$('toast').textContent=m;$('toast').style.opacity=1;toastT=s;vrDirty=true}
function banner(a,b){$('banner').innerHTML='';const x=document.createElement('b');x.textContent=a;const y=document.createElement('span');y.textContent=b;$('banner').append(x,y);$('banner').style.opacity=1;bannerT=2.1;vrDirty=true}
const PLACES=[['Tahoe Mountain',-16,10,48],['Fannette Island',L.FANN.x,L.FANN.z,15],['Vikingsholm',-428,-174,22],['Eagle Falls',-452,-192,16],['Glen Alpine Falls',-184,240,18],['Camp Richardson',48,-96,34],['Zephyr Cove',440,-290,34],['Stateline',418,-108,42],['Upper Angora Lake',-52,304,32],['Lower Angora Lake',-40,258,20],['Angora Lookout',-44,128,20],['Mount Tallac',-272,66,72],['Cascade Lake',-262,-76,34],['Eagle Lake',-522,-146,26],['Cadillac Hill',L.CAD.x,L.CAD.z,34],['Rockbound Lake',-582,28,34],['Red Lake',298,290,26],['Meyers',100,176,28],['Freel Peak',498,116,60],['Blue Lake Ice',L.ICE.x,L.ICE.z,42]];
const zoneAt=(x,z)=>{for(const[n,a,b,q]of PLACES)if(Math.hypot(x-a,z-b)<q)return n;if(L.kivaD(x,z)<4)return'Kiva Beach';if(L.rubD(x,z)<8)return'The Rubicon';if(L.baySd(x,z)<8)return'Emerald Bay';if(L.fallenSd(x,z)<6)return'Fallen Leaf Lake';if(L.taylorSd(x,z)<7)return'Taylor Creek';if(L.truckeeSd(x,z)<5)return'Upper Truckee River';if(L.bigSd(x,z)<2)return'Lake Tahoe';if(L.bigSd(x,z)<26&&z>-140&&x<200)return x<-155?'Baldwin Beach':'Pope Beach';if(L.tarnSd(x,z,L.TARNS[4])<30)return'Lake Aloha';if(L.hopeK(x,z)>.5)return'Hope Valley';if(L.near(x,z,L.ANGORA,30)<26)return'Angora Ridge';if(x>226&&x<446&&z>-50&&z<176)return'Corral';if(x<-330)return x<-575?'Crystal Range':'Desolation';if(x>20&&x<200&&z>-60&&z<170)return'Washoe Meadows';if(x>0&&x<190&&z>=170)return'Christmas Valley';return z>210?'Echo Peaks':x>200?'East Shore':'The Pines'};
function hud(dt){if((toastT-=dt)<=0)$('toast').style.opacity=0;if((bannerT-=dt)<=0)$('banner').style.opacity=0;if((hudT-=dt)>0)return;hudT=XR.on?.22:.12;MM.draw();
 const z=zoneAt(S.x,S.z);if(z!==zone){zone=z;$('place').textContent=z;$('place').classList.remove('in');void $('place').offsetWidth;$('place').classList.add('in');vrDirty=true}
 const g=goal();if(g){const q=next(g),d=Math.hypot(q.x-S.x,q.z-S.z);$('gt').textContent=g.t;$('gs').textContent=`${g.pts?gotN(g)+' of '+g.pts.length:g.h} · ${Math.round(d)}\u00a0m`;$('arw').setAttribute('transform',`rotate(${(wrap(camYaw-Math.atan2(S.x-q.x,S.z-q.z))*180/Math.PI).toFixed(0)})`)}else{$('gt').textContent='Every stamp earned';$('gs').textContent='The whole lake is yours'}
 $('pts').textContent=(save.score||0).toLocaleString();$('bJump').firstChild.textContent=S.climb?'Leap':S.air?'Trick':'Jump';$('bBoost').firstChild.textContent=S.climb?'Let go':S.glide?'Cut':canGlide()?'Chute':S.mode==='ferry'&&!S.air&&dockNear()?'Dock':'Boost';
 const mt=S.glide?['Height',clamp((S.y-floorAt(S.x,S.z,S.y))/130,0,1)]:S.climb?['Climbing',clamp(S.y/125,0,1)]:WATER(S.mode)&&L.swellK(S.x,S.z)>.2?[(S.wv||0)>2.6?'Doubled up':'Swell',clamp((S.wv||0)/4,0,1)]:null;$('meter').hidden=!mt;if(mt){$('mN').textContent=WATER(S.mode)?mt[0]:mt[0]+` · ${Math.round(Math.max(0,S.y-(S.glide?floorAt(S.x,S.z,S.y):0)))} m`;$('mB').style.width=(mt[1]*100).toFixed(0)+'%'}if(XR.on)vrDirty=true}
/* ================= the map ================= */
const MAP={open:false,sel:0,c:document.createElement('canvas'),big:null,toggle(v){this.open=v??!this.open;$('map').hidden=!this.open||XR.on;if(this.open){this.draw();sfx.swap();const m=$('map');m.scrollLeft=(S.x-L.X0)/1118*m.scrollWidth-m.clientWidth/2}vrDirty=true},
 base(){const w=1118,h=Math.round(1118*(L.Z1-L.Z0)/(L.X1-L.X0)),k=(L.X1-L.X0)/1118,c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d'),im=x.createImageData(w,h),R=W.colorAt,s=L.SUN;for(let j=0;j<h;j++)for(let i=0;i<w;i++){const X=L.X0+i*k,Z=L.Z0+j*k,y=W.land(X,Z),o=(j*w+i)*4;let r,g,b;const wy=waterY(X,Z);if(wy!==null||y<0){const d=clamp(((wy||0)-y)/3,0,1);const q=Math.floor(d*3)/3;r=95-62*q;g=186-66*q;b=190-30*q}else{const pm=W.permAt(X,Z),c0=R(X,Z),c=c0.map(v=>v+(244-v)*pm),dx=W.land(X-2,Z)-W.land(X+2,Z),dz=W.land(X,Z-2)-W.land(X,Z+2),l=Math.hypot(dx,4,dz),n=(dx*s[0]+4*s[1]+dz*s[2])/l,k=n<.18?.62:n<.60?.92:1.12;r=c[0]*k;g=c[1]*k;b=c[2]*k}im.data[o]=r;im.data[o+1]=g;im.data[o+2]=b;im.data[o+3]=255}x.putImageData(im,0,0);
  x.lineCap=x.lineJoin='round';const path=(p,wd,co)=>{x.strokeStyle=co;x.lineWidth=wd;x.beginPath();p.forEach((q,i)=>x[i?'lineTo':'moveTo']((q[0]-L.X0)/k,(q[1]-L.Z0)/k));x.stroke()};for(const r of L.ROADS)path(r.p,8,'#4a4256');for(const r of L.ROADS)path(r.p,4,'#ffd98a');for(const t of L.TRAILS)path(t.p,1.8,'rgba(255,246,220,.85)');for(const p of L.CRAWL)path(p,3,'#8a5a3a');for(const d of L.DECKS)path([d.a,d.b],5,'#4a4256'),path([d.a,d.b],2.4,'#fff3d6');
  for(let i=0;i<620;i++){const q=(i*37)%W.tiles.length,t=W.tiles[q],pr=t.props[(i*13)%Math.max(1,t.props.length)];if(!pr)continue;x.fillStyle=['aspen','willow'].includes(W.kindName(pr.k))?'#a8b84a':'#3f7058';const a=(pr.x-L.X0)/k,b=(pr.z-L.Z0)/k;x.beginPath();x.moveTo(a,b-9);x.lineTo(a+4,b+2);x.lineTo(a-4,b+2);x.fill()}return c},
 draw(){this.big=this.big||this.base();const c=this.c,w=c.width=1118,h=c.height=this.big.height+120,x=c.getContext('2d'),H0=this.big.height,k=(L.X1-L.X0)/1118,px=X=>(X-L.X0)/k,pz=Z=>(Z-L.Z0)/k;x.fillStyle='#fbf0d9';x.fillRect(0,0,w,h);x.drawImage(this.big,0,0);const f=(s,wt=800)=>`${wt} ${s}px "National Park",Arial,sans-serif`;
  STAMPS.forEach(s=>{const a=px(s.x),b=pz(s.z);x.fillStyle=has(s.id)?'#d8432b':'rgba(255,248,230,.95)';x.strokeStyle='#17384a';x.lineWidth=2.5;x.beginPath();for(let k=0;k<10;k++){const r=k%2?5:11,t=k*.628-1.57;x.lineTo(a+Math.cos(t)*r,b+Math.sin(t)*r)}x.closePath();x.fill();x.stroke()});
  this.hit=[];L.SPOTS.forEach((s,i)=>{const o=s.l||[0,0],a=clamp(px(s.x)+o[0],90,w-120),b=clamp(pz(s.z)+o[1],60,H0-10);x.font=f(25);const tw=x.measureText(s.n).width+28,sel=(XR.on||this.pad)&&i===this.sel;let by=b-32;x.fillStyle=sel?'#d8432b':'#fff6e0';x.strokeStyle='#17384a';x.lineWidth=3;x.beginPath();x.roundRect(a-tw/2,by-18,tw,36,9);x.fill();x.stroke();x.beginPath();x.moveTo(a-8,by+17);x.lineTo(a,by+30);x.lineTo(a+8,by+17);x.fill();x.stroke();x.fillRect(a-8,by+13,16,5);x.fillStyle=sel?'#fff6e0':'#17384a';x.textAlign='center';x.textBaseline='middle';x.fillText(s.n,a,by+1);this.hit.push([a-tw/2-8,by-25,tw+16,62,i])});
  x.save();x.translate(px(clamp(S.x,L.X0+16,L.X1-16)),pz(clamp(S.z,L.Z0+16,L.Z1-16)));x.rotate(-S.yaw);x.fillStyle='#f0a92b';x.strokeStyle='#2a1f2e';x.lineWidth=4;x.beginPath();x.moveTo(0,-20);x.lineTo(14,14);x.lineTo(0,7);x.lineTo(-14,14);x.closePath();x.stroke();x.fill();x.restore();
  x.fillStyle='#fbf0d9';x.fillRect(0,H0,w,120);x.fillStyle='#d8432b';x.fillRect(0,H0,w,6);x.fillStyle='#17384a';x.textAlign='left';x.textBaseline='middle';x.font=f(46);x.fillText('TAHOE',30,H0+62);x.font=f(25,500);x.textAlign='right';const s=L.SPOTS[this.sel];x.fillText(XR.on||this.pad?`${s.n}. A to go, X to close`:`${Object.keys(save.st).length} of ${STAMPS.length} stamps. Tap a sign to go there.`,w-30,H0+62);
  if(this.tex)this.tex.needsUpdate=true;const v=$('mapC');v.width=w;v.height=h;v.getContext('2d').drawImage(c,0,0)}};
const MM=MiniMap({open:W.area.open,ink:"#17384a",off:"#7fb8c8",base:()=>MAP.big=MAP.big||MAP.base(),x0:L.X0,z0:L.Z0,x1:L.X1,z1:L.Z1,me:()=>S,goal:()=>{const g=goal();return g?next(g):null},marks:()=>STAMPS.map(s=>[s.x,s.z,has(s.id)]),span:()=>S.speed>34||S.y>70?210:125,tap:()=>MAP.toggle(true)});$('goal').after(MM.c);
$('mapB').onclick=()=>MAP.toggle();$('mapX').onclick=()=>MAP.toggle(false);
$('mapC').onclick=e=>{const r=e.target.getBoundingClientRect(),H=e.target.height,k=Math.min(r.width/1118,r.height/H),ox=(r.width-1118*k)/2,oy=(r.height-H*k)/2,x=(e.clientX-r.left-ox)/k,y=(e.clientY-r.top-oy)/k;let b=null,bd=1e9;for(const[a,q,w,h,i]of MAP.hit){const d=Math.hypot(Math.max(0,a-x,x-a-w),Math.max(0,q-y,y-q-h));if(d<bd){bd=d;b=i}}if(bd<26)travel(b)};
function travel(i){const s=L.SPOTS[i];Object.assign(S,{x:s.x,z:s.z,yaw:s.yaw,vy:0,speed:0,air:false,climb:null,glide:false,vert:null,trick:null,combo:[],turn:0,jam:0,jams:0,slide:null,fy:undefined,wv:undefined,wvv:0,cy:undefined,bank:0,vg:0,psF:0,stick:undefined,high:0,airT:0,cool:.3});camYaw=s.yaw;const w=waterY(S.x,S.z);S.y=w!==null?w:floorAt(S.x,S.z);nrm.set(0,1,0);trail.length=0;camInit=false;MAP.toggle(false);S.mode='';setMode(pick(S.x,S.z,S.y));S.fresh=1;if(WATER(S.mode))S.speed=10;idleStep(S.t);S.fresh=0;S.offB=s.k==='pier'?0:1;auto();palette(S.x,S.z,1,S);pin=null;hudT=0;S.gone=0;if(S.mode==='car')TOW.on=0;if(XR.on)recentre();W.lod(S.x,S.z)}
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
const CRAFT=CraftButton({title:()=>SNOW(S.mode)?'Change ride':'',next:()=>nextCraft(),go:()=>swapCraft()});
function drawVR(){if(!vrDirty)return;vrDirty=false;const x=hx,f=(s,w=800)=>`${w} ${s}px "National Park",Arial,sans-serif`;x.clearRect(0,0,768,300);x.fillStyle='rgba(251,240,217,.96)';x.beginPath();x.roundRect(4,4,760,292,22);x.fill();x.strokeStyle='#17384a';x.lineWidth=5;x.stroke();x.fillStyle='#d8432b';x.fillRect(7,58,754,5);x.textBaseline='middle';x.textAlign='left';x.fillStyle='#17384a';x.font=f(33);x.fillText(zone,28,33);x.textAlign='right';x.fillText((save.score||0).toLocaleString(),740,33);x.textAlign='left';x.font=f(38);const g=goal();x.fillText(g?g.t:'Every stamp earned',28,98,712);x.font=f(29,500);x.fillText($('gs').textContent+(XR.fps?` · ${XR.fps} fps`:''),28,142,712);
 x.fillStyle='#d8432b';x.font=f(38);const a=toastT>0?$('toast').textContent:bannerT>0?$('banner').textContent:S.climb?'A: leap   B: let go':FPV.can()?(S.fpv?'Y: outside view':'Y: first person'):nextCraft()?'Y: change to '+nextCraft().toLowerCase():canGlide()?'B: open the chute':'';x.fillText(a,28,196,712);const mt=!$('meter').hidden;if(mt){x.fillStyle='#17384a';x.font=f(26,500);x.fillText($('mN').textContent,28,243,340);x.fillStyle='#e6d3ad';x.fillRect(380,230,356,26);x.fillStyle='#f0a92b';x.fillRect(380,230,356*parseFloat($('mB').style.width||0)/100,26)}htex.needsUpdate=true}
function controlsXR(dt,fr){const ses=renderer.xr.getSession();if(!ses)return;GameShell.readHands(renderer,hands,fr,PAD3?PAD3.grips:undefined);for(const h of['left','right'])if(!hands.some(c=>c.userData.side===h))XR.prev[h]=null;input.x=input.y=0;input.boost=false;for(const c of hands){const s=c.userData.src,g=s&&s.gamepad;if(!g)continue;const h=s.handedness,now=g.buttons.map(b=>b.pressed),was=XR.prev[h]||[],hit=i=>now[i]&&!was[i],ax=g.axes[2]||0,ay=g.axes[3]||0;
  if(hit(0)){if(MAP.open)travel(MAP.sel);else boostTap()};if(now[0])input.boost=true;
  if(h==='left'){if(MAP.open){if(Math.hypot(ax,ay)>.6){if(!XR.pick){XR.pick=1;const a=L.SPOTS[MAP.sel];let b=-1,bd=1e9;L.SPOTS.forEach((q,i)=>{if(i===MAP.sel)return;const dx=q.x-a.x,dz=q.z-a.z,d=Math.hypot(dx,dz),k=(dx*ax+dz*ay)/(d*Math.hypot(ax,ay));if(k>.35&&d/(k*k)<bd){bd=d/(k*k);b=i}});if(b>=0){MAP.sel=b;MAP.draw()}}}else XR.pick=0}else if(Math.hypot(ax,ay)>.15){input.x=ax;input.y=ay}if(hit(4))window.__vrm?.toggle();if(hit(5)&&!FPV.toggle()&&!swapCraft())$('goal').onclick()}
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
const QUAL=[[34,0,640,1,1,.5],[34,0,640,.7,.6,.75],[30,0,560,.45,.3,1]];
function quality(q){if(XR.q===q)return;XR.q=q;const a=QUAL[q];W.lodCfg.near=a[0];renderer.xr.setFoveation(a[5]);W.lodCfg.far=a[2];W.thin(a[3]);F.crowd.k=a[4];XR.low=0}
function pace(now){XR.n=(XR.n||0)+1;if(!XR.t0){XR.t0=now;return}if(now-XR.t0<1000)return;XR.fps=Math.round(XR.n*1000/(now-XR.t0));XR.n=0;XR.t0=now;XR.age=(XR.age||0)+1;XR.low=XR.fps<65&&XR.age>4?(XR.low||0)+1:0;if(XR.on){if(XR.low>=3&&XR.q<2){quality(XR.q+1);XR.age=1}}else{FLAT.bad=XR.fps<(GameShell.power.rate||60)*.66&&XR.age>4&&!document.hidden&&S.started&&!wait0()?FLAT.bad+1:0;if(FLAT.bad>=4&&FLAT.q<2){trim(FLAT.q+1)}}
 $('fps').textContent=`${XR.fps} fps${(XR.on?XR.q:FLAT.q)?(XR.on?' · trimmed '+XR.q:GameShell.power.saver?' · saver':FLAT.q>GameShell.power.q?' · trimmed '+FLAT.q:''):''}\n${S.x|0}, ${S.z|0}`}
const FLAT={q:0,bad:0,far:W.lodCfg.far},wait0=()=>!!document.querySelector('#gs-over:not([hidden]),#map:not([hidden])');
/* how much to draw on a flat screen: 0 all of it, 1 mobile, 2 battery saver. Starts where shared/shell.js says and steps up if the frame rate can't keep up */
function trim(q){FLAT.q=q;FLAT.bad=0;XR.age=1;renderer.setPixelRatio(Math.min(devicePixelRatio,[1.75,1.4,1.05][q]));W.thin([1,.7,.5][q]);F.crowd.k=[1,.7,.4][q];W.lodCfg.far=FLAT.far*[1,1,.7][q]}
trim(GameShell.power.q);GameShell.power.on(q=>{if(!XR.on)trim(q)});
/* ================= every frame ================= */
$('mute').onclick=()=>{mute=!mute;try{localStorage.setItem('th2mute',mute?'1':'0')}catch(e){}wake();if(out)out.gain.value=mute?0:.8;$('mute').textContent=mute?'Sound off':'Sound on'};$('mute').textContent=mute?'Sound off':'Sound on';
addEventListener('resize',()=>{lens();renderer.setSize(innerWidth,innerHeight)});
GameShell.vrMenu(THREE,renderer,{title:'Paused',busy:()=>MAP.open,back:()=>MAP.toggle(false),items(){const on=id=>$(id)&&!$(id).hidden,press=id=>({label:$(id).textContent.trim(),run(){$(id).click()}});return[
 {label:'Map',close:1,run(){MAP.toggle(true)}},{label:'Next stamp',close:1,run(){$('goal').click()}},
 {label:'Zoom in',run(){XR.U=Math.max(15,XR.U*.75)}},{label:'Zoom out',run(){XR.U=Math.min(80,XR.U/.75)}},{label:'Face my way',close:1,run(){camYaw=S.yaw;recentre();S.stick=undefined}},
 ...['tod','sea','mute'].filter(on).map(press)]}});
/* your place, kept for Continue */
const KEEP=GameShell.keep({key:'ramblerstahoe2',save,store,spot:()=>S.air||S.climb||S.glide||S.swim||S.vert||S.grind||S.sky>0||MAP.open||['heli','balloon','train','ride','rocket'].includes(S.mode)?null:{x:+S.x.toFixed(1),z:+S.z.toFixed(1),yaw:+S.yaw.toFixed(2),sea:SEA.i,c:+SKY.c.toFixed(3)},go(a){if(sea===4&&a.sea>=0)setSeason(a.sea);SKY.c=a.c||0;skyStep(0,1);L.SPOTS.push({n:'',x:a.x,z:a.z,yaw:a.yaw||0,k:''});travel(L.SPOTS.length-1);L.SPOTS.pop();S.speed=Math.min(S.speed,8)}});
const GM=GameShell.menu({keep:KEEP,title:'Ramblers Tahoe',vr:()=>$('vr')});
let lastT=performance.now();
function frame(now,fr){const dt=clamp((now-lastT)/1000,0,.05);lastT=now;pace(now);const wait=GM.frozen();tick(wait?0:dt,fr,wait)}
function tick(dt,fr,wait){if(XR.on)controlsXR(dt,fr);U.uT.value+=wait?.012:dt;if(!wait){const n=dt>.024?2:1;for(let i=0;i<n;i++)step(dt/n);checks(dt);animate(dt)}
 skyStep(wait?dt*0:dt);F.lifeStep(wait?.008:dt,U.uT.value,S);if(!wait)F.fireworks(dt,S,palNow.n);S.t=U.uT.value;W.puffStep(dt,U.uT.value,S.x,S.z);W.sea.material.uniforms.uC.value.set(Math.round(S.x/2.7)*2.7,Math.round(S.z/2.7)*2.7);
 palette(S.x,S.z,Math.min(1,dt*1.1),S);U.uP.value.set(S.x,S.y,S.z);FPV.step(dt);CRAFT.step();sets(dt);if(XR.on){labels();xrFollow(dt);frameRig(fr,dt);if(PAD3)PAD3.update(renderer.xr.getCamera(),dt,MAP.open);dim(dt);drawVR()}else if(wait)title();else follow(dt);stage.visible=XR.on;for(const h of hands)h.visible=XR.on&&!!h.userData.src&&h.visible;
 if(XR.on){const c=renderer.xr.getCamera();U.uEye.value.setFromMatrixPosition(c.matrixWorld)}else{camera.updateMatrixWorld();U.uEye.value.copy(camera.position)}W.lod(S.x,S.z);porthole(wait?0:dt);if(!wait){hud(dt);const w=weights(S.x,S.z);let b='pines';for(const k in w)if(w[k]>(w[b]||0))b=k;sound(dt,b)}renderer.render(scene,camera)}
/* the title looks down over Emerald Bay */
let tt=0;function title(){tt+=.0016;if(S.started)return follow(.016);const q=innerWidth<innerHeight,a=Math.sin(tt)*.5;camera.position.set((q?-300:-318)+a*12,q?58:46,-186+a*6);camera.lookAt(q?-424:-412,q?4:4,q?-204:-206);U.uCut.value=0}
document.addEventListener('click',()=>{if(!document.querySelector('#gs-over:not([hidden])'))S.started=1},true);
travel(0);skyStep(0,1);palette(S.x,S.z,1,S);tick(0,null,false);S.started=0;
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
/* now and then a big set builds ahead of you out on the open water */
function deepAt(x,z){return W.area.inside(x,z)&&W.land(x,z)<-2?openAt(x,z):0}function sets(dt){if(surf.step(dt,S.x,S.z,S.yaw,WATER(S.mode)&&!S.glide&&!MAP.open,deepAt,S.speed))toast('Big set coming',1.6)}
window.G={FR,swapCraft,KEEP,pick:(x,z,y,m)=>{const o=S.mode,X=S.x,Z=S.z,Y=S.y;S.mode=m;S.x=x;S.z=z;S.y=y;const r=pick(x,z,y);S.mode=o;S.x=X;S.z=Z;S.y=Y;return r},surf,openAt,deepAt,TOW,tow,SKY,SEA,SW,FP,dock,castOff,tod:i=>{tod=i;skyStep(0,1);todNow[0]=goalT[0];todNow[1]=goalT[1];palNow.n=goalT[1];palette(S.x,S.z,1,S)},season:i=>{sea=i;SEA.i=i===4?1:i;skyStep(0,1);palette(S.x,S.z,1,S)},boost:v=>boostHeld=!!v,cut:()=>[cutHid,U.uCut.value],pull:()=>pullK,collect,S,L,W,F,U,tick,step,animate,checks,input,travel,doJump,boostTap,renderer,scene,camera,save,STAMPS,stamp,setMode,MAP,XR,PAL,GM,T,follow,pick,title,cam:(y,p,z)=>{if(y!==undefined)camYaw=y;if(p!==undefined)camPitch=p;if(z!==undefined)zoomF=z;camInit=false},getCam:()=>camYaw,me:()=>me};