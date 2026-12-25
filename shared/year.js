/* Day, night, weather and the seasons, running by themselves. Utah, Yosemite, Arizona and Oregon use this; Tahoe has its own copy of the idea in game.js, Chicago and Florida their own skies.
   A day lasts DAY seconds and each new morning is the next season. The Time and Season buttons can hold either one still.
   YEARGL goes after the shared uniforms in engine.js: snowK (how much snow lies here), yearLand and yearLeaf (what the season does to grass and to broad leaves). */
export const YEARU=THREE=>({uSunV:{value:new THREE.Vector3(0,.6,-.8)},uSnowL:{value:1e4},uGrass:{value:new THREE.Color(1,1,1)},uLeaf0:{value:new THREE.Color(.5,.7,.3)},uLeaf1:{value:new THREE.Color(.5,.7,.3)}});
/* where: GLSL for how much of the year a place gets, 0 to 1, from the world position w (the Sonoran desert never turns) */
export const YEARGL=(where='1.')=>`
uniform vec3 uSunV,uGrass,uLeaf0,uLeaf1;uniform float uSnowL;
float yearAt(vec3 w){return ${where};}
float snowK(vec3 w){if(w.y<uSnowL-20.)return 0.;return yearAt(w)*smoothstep(-2.,2.,w.y+(texture2D(uNoise,w.xz*.013).r*.62+texture2D(uNoise,w.xz*.05).r*.38-.5)*26.-uSnowL);}
float greenK(vec3 c){return smoothstep(.03,.11,c.g-c.b)*smoothstep(-.03,.04,c.g-c.r);}
vec3 yearLand(vec3 c,vec3 w){return c*mix(vec3(1.),uGrass,greenK(c)*yearAt(w));}
/* broad leaves take the colour of the season; pines never do. lf: 1 on a leaf that turns */
vec3 yearLeaf(vec3 c,vec3 w,float lf){float n=texture2D(uNoise,w.xz*.021+.4).r;return mix(c,mix(uLeaf0,uLeaf1,smoothstep(.46,.54,n))*(.90+.2*fract(n*7.)),lf*yearAt(w));}
`;
const cl=(v,a,b)=>v<a?a:v>b?b:v,sm=(a,b,v)=>{const t=cl((v-a)/(b-a),0,1);return t*t*(3-2*t)},mix=(a,b,k)=>a+(b-a)*k;
export const LOOK=[{n:'Spring',g:[.94,1.06,.88],a:[.70,.90,.36],b:[.60,.82,.36]},{n:'Summer',g:[1,1,1],a:[.50,.72,.32],b:[.42,.64,.34]},{n:'Fall',g:[1.22,.95,.60],a:[1.04,.76,.14],b:[1.04,.50,.14]},{n:'Winter',g:[1.12,.96,.78],a:[.70,.63,.60],b:[.62,.56,.56]}];
const TOD=[['Day',.18],['Sunset',.462],['Night',.70],['Time: Auto']],AUTO=3,WX={clear:{wet:0,snow:0,cloud:0},cloud:{wet:0,snow:0,cloud:.7},rain:{wet:1,snow:0,cloud:1},snow:{wet:0,snow:1,cloud:.7}};
/* o: key (for remembering the buttons), dusk and dark (nine colours each), L (snow line in each season), say (a line for each), round (the weather in each), start, tell(title,line), note(text) */
export function Year(THREE,U,o){const DAY=o.day||240,$=i=>document.getElementById(i);
 const get=(k,n,d)=>{try{const q=localStorage.getItem(o.key+k);if(q!==null&&+q>=0&&+q<n)return+q}catch(e){}return d},put=(k,v)=>{try{localStorage.setItem(o.key+k,v)}catch(e){}};
 let tod=get('time',4,AUTO),sea=get('year',5,4);const Y={i:sea===4?o.start??1:sea,c:.10,wx:'clear',left:40,n:0,w:{wet:0,snow:0,cloud:0},bow:0,now:[0,0],goal:[0,0]};
 const v={L:o.L[Y.i],g:[...LOOK[Y.i].g],a:[...LOOK[Y.i].a],b:[...LOOK[Y.i].b]};
 const label=()=>{if($('tod'))$('tod').textContent=TOD[tod][0];if($('sea'))$('sea').textContent=sea===4?'Season: Auto':LOOK[sea].n};
 const turn=(i,say)=>{Y.i=i;Y.n=0;[Y.wx,Y.left]=o.round[i][0];if(say)o.tell(LOOK[i].n,o.say[i])};
 if($('tod'))$('tod').onclick=()=>{tod=(tod+1)%4;if(tod===AUTO)Y.c=TOD[2][1];put('time',tod);label();o.note(tod===AUTO?'Day turns to night by itself':TOD[tod][0])};
 if($('sea'))$('sea').onclick=()=>{sea=(sea+1)%5;put('year',sea);if(sea<4)turn(sea,1);else o.note('A new season every morning');label()};label();
 return Object.assign(Y,{light:()=>Y.now[1]<.4,
  step(dt,snap){if(tod===AUTO){const was=Y.c;Y.c=(Y.c+dt/DAY)%1;if(sea===4&&was<.93&&Y.c>=.93)turn((Y.i+1)%4,1)}
   if((Y.left-=dt)<0){const R=o.round[Y.i],was=Y.wx;Y.n=(Y.n+1)%R.length;[Y.wx,Y.left]=R[Y.n];if(was==='rain'&&Y.wx!=='rain')Y.bow=1}Y.bow=Math.max(0,Y.bow-dt/40);
   const t=WX[Y.wx],k=snap?1:Math.min(1,dt/6);for(const q in Y.w)Y.w[q]+=(t[q]-Y.w[q])*k;
   const q=LOOK[Y.i],L=o.L[Y.i],e=snap?1:Math.min(1,dt/5);if(snap)v.L=L;else v.L+=cl(L-v.L,-9*dt,9*dt);for(let i=0;i<3;i++){v.g[i]+=(q.g[i]-v.g[i])*e;v.a[i]+=(q.a[i]-v.a[i])*e;v.b[i]+=(q.b[i]-v.b[i])*e}
   U.uSnowL.value=v.L;U.uGrass.value.setRGB(...v.g,THREE.LinearSRGBColorSpace);U.uLeaf0.value.setRGB(...v.a,THREE.LinearSRGBColorSpace);U.uLeaf1.value.setRGB(...v.b,THREE.LinearSRGBColorSpace);
   const c=tod===AUTO?Y.c:TOD[tod][1],day=c>.93||c<.49,p=day?((c+.07)%1)/.56:(c-.49)/.44,h=Math.sin(p*Math.PI)*(day?1.20:1.05)-.10,az=mix(1.45,-1.45,p);U.uSunV.value.set(Math.sin(az)*Math.cos(h),Math.sin(h),-Math.cos(az)*Math.cos(h));
   const bump=(a,b,m)=>sm(a,m,c)*(1-sm(m,b,c));Y.goal[0]=Math.max(.95*bump(.36,.58,.468),.70*bump(.86,1,.94));Y.goal[1]=sm(.44,.58,c)*(1-sm(.84,.95,c));if(snap){Y.now[0]=Y.goal[0];Y.now[1]=Y.goal[1]}},
  /* tint this moment's nine colours: cloud, then dusk, then dark. Returns how much of the view distance is left */
  paint(c,k){const lp=Math.min(1,k*1.6),W=Y.w,win=cl((60-v.L)/90,0,1);for(let i=0;i<2;i++)Y.now[i]+=(Y.goal[i]-Y.now[i])*lp;const[du,dk]=Y.now,d2=sm(.35,1,dk);
   c.forEach((q,i)=>{if(W.cloud>.01){const y=q[0]*.3+q[1]*.55+q[2]*.15,a=(i===6?.55:i===5?.45:i>6?.45:.62)*W.cloud*.85,m=i<3?.90:i===5?1.18:i===6?.93:.96;q[0]=mix(q[0],y*.95*m,a);q[1]=mix(q[1],y*m,a);q[2]=mix(q[2],y*1.07*m,a)}
    if(i===5&&win>.01){q[0]=mix(q[0],.50,win*.4);q[1]=mix(q[1],.60,win*.4);q[2]=mix(q[2],.88,win*.4)}for(let j=0;j<3;j++){q[j]=mix(q[j],o.dusk[i][j],du);q[j]=mix(q[j],o.dark[i][j],d2*.95)}});
   U.uNight.value+=(dk-U.uNight.value)*Math.min(1,k);return 1-.24*W.snow-.16*W.wet},
  /* rain, snow, wet roads and the bow after a shower, on top of whatever the place already has */
  sky(rain,k){const W=Y.w,m=rain.material.uniforms,here=rain.visible?m.uK.value:0,sn=W.snow>.12,want=sn?W.snow*.55:W.wet>.3?W.wet*.6:0;if(want>here){m.uSnow.value=sn?1:0;m.uK.value=want;rain.visible=want>.05}
   U.uWet.value=Math.max(U.uWet.value,sm(.2,.9,W.wet));const lit=(1-sm(.1,.4,Y.now[1]))*(1-W.cloud);U.uBow.value=lit<.5?U.uBow.value*Math.max(0,1-k):mix(U.uBow.value,Math.max(U.uBow.value,Y.bow),Math.min(1,k*.5))},
  /* for Continue, and for tests */
  keep:()=>({sea:Y.i,c:+Y.c.toFixed(3)}),back(a){if(!a)return;if(sea===4&&a.sea>=0)turn(a.sea);if(a.c>=0)Y.c=a.c;Y.step(0,1)},hold(t,s){if(t>=0)tod=t;if(s>=0){sea=s;turn(s)}label();Y.step(0,1)},force(w){Y.wx=w;Y.left=999;Y.step(0,1)}})}
