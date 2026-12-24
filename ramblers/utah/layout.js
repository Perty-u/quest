/* Ramblers Utah: where everything is. Used by the game and by tools/bake.mjs.
   +x is east, -z is north, one unit is about a metre. The real state, squeezed hard: Zion in the south west, the salt in the north west,
   dinosaurs in the north east, Moab in the east, Monument Valley in the south east corner. */
import{pipes}from'../../shared/pipes.js';
export const X0=-560,Z0=-390,CELL=2.6,NX=430,NZ=300,X1=X0+NX*CELL,Z1=Z0+NZ*CELL;
export const TX=10,TZ=10,TCX=NX/TX,TCZ=NZ/TZ;
export const SUN=(()=>{const v=[.50,.76,.44],l=Math.hypot(...v);return v.map(a=>a/l)})();
export const FLOOR=3;
export const clamp=(v,a,b)=>v<a?a:v>b?b:v,lerp=(a,b,t)=>a+(b-a)*t,sm=(a,b,v)=>{const t=clamp((v-a)/(b-a),0,1);return t*t*(3-2*t)};
export const hash=(x,z)=>{let n=(x|0)*374761393+(z|0)*668265263;n=(n^(n>>>13))*1274126177;n=n^(n>>>16);return(n>>>0)/4294967296};
export function noise(x,z){const i=Math.floor(x),j=Math.floor(z),f=x-i,g=z-j,u=f*f*(3-2*f),v=g*g*(3-2*g);return lerp(lerp(hash(i,j),hash(i+1,j),u),lerp(hash(i,j+1),hash(i+1,j+1),u),v)}
export const fbm=(x,z)=>noise(x,z)*.55+noise(x*2.1+7,z*2.1)*.27+noise(x*4.3,z*4.3+3)*.18;
export function rng(a){return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
export const segD=(px,pz,a,b)=>{const dx=b[0]-a[0],dz=b[1]-a[1],t=clamp(((px-a[0])*dx+(pz-a[1])*dz)/(dx*dx+dz*dz),0,1);return Math.hypot(px-a[0]-dx*t,pz-a[1]-dz*t)};
export const lineD=(x,z,p)=>{let d=1e9;for(let i=1;i<p.length;i++)d=Math.min(d,segD(x,z,p[i-1],p[i]));return d};
export function curve(p,step=4){const out=[];for(let i=0;i<p.length-1;i++){const a=p[Math.max(0,i-1)],b=p[i],c=p[i+1],d=p[Math.min(p.length-1,i+2)],n=Math.max(1,Math.ceil(Math.hypot(c[0]-b[0],c[1]-b[1])/step));
  for(let k=0;k<n;k++){const t=k/n,t2=t*t,t3=t2*t,f=q=>.5*(2*b[q]+(c[q]-a[q])*t+(2*a[q]-5*b[q]+4*c[q]-d[q])*t2+(3*b[q]-a[q]-3*c[q]+d[q])*t3);out.push([f(0),f(1)])}}out.push(p[p.length-1].slice());return out}
const box=p=>{let a=1e9,b=-1e9,c=1e9,d=-1e9;for(const q of p){a=Math.min(a,q[0]);b=Math.max(b,q[0]);c=Math.min(c,q[1]);d=Math.max(d,q[1])}return[a,b,c,d]};
/* distance to a line, but only worked out when it could matter */
const near=(x,z,p,m)=>{const b=p.bb||(p.bb=box(p));return x<b[0]-m||x>b[1]+m||z<b[2]-m||z>b[3]+m?1e9:lineD(x,z,p)};

/* ---- water, all of it at level 0 ---- */
export const COLO=curve([[620,-150],[545,-142],[482,-112],[420,-74],[360,-62],[300,-78],[248,-58],[216,-12],[200,40],[180,86],[188,132],[208,172],[218,206]],6),CW=15;
export const LAKE={x:240,z:280,rx:132,rz:70};
export const FINGER=curve([[136,250],[116,212],[100,182],[94,150]],5),FW=9;                /* the side canyon under Rainbow Bridge */
/* the Virgin River: a slot in the north, a wide green canyon in the south. x for each z */
const VP=[[-206,-420],[-184,-428],[-160,-412],[-136,-428],[-112,-414],[-86,-424],[-45,-432],[0,-414],[55,-394],[112,-412],[165,-432],[225,-416],[285,-436],[345,-428],[400,-424]];
export const vx=z=>{if(z<=VP[0][0])return VP[0][1];let i=0;while(i<VP.length-2&&VP[i+1][0]<z)i++;const t=clamp((z-VP[i][0])/(VP[i+1][0]-VP[i][0]),0,1);return lerp(VP[i][1],VP[i+1][1],t*t*(3-2*t))};
export const NTOP=-208;                                                                     /* the grotto at the head of the Narrows */
export const vw=z=>lerp(5.6,10.5,sm(-104,-74,z))+4.5*sm(-196,-204,z);
export const virginSd=(x,z)=>{if(x<-470||x>-360||z<NTOP-14)return 1e9;const s=(vx(z+1)-vx(z-1))/2,d=Math.abs(x-vx(z))/Math.sqrt(1+s*s)-vw(z);return z<NTOP?Math.hypot(x-vx(NTOP),z-NTOP)-10:d};
/* the Narrows are a walk: ankle-deep water, with a gravel bar on the inside of each bend */
export const inSlot=(x,z)=>z<-93&&z>NTOP-13&&x<-380&&x>-462&&virginSd(x,z)<2.6;
export const nearSlot=(x,z)=>z<-91&&z>NTOP-13&&x<-380&&x>-462&&virginSd(x,z)<8;
export const slotY=(x,z)=>{const o=(x-vx(z))/vw(z),bend=Math.sin(z*.118+.6),side=Math.sign(bend)*o,bar=sm(-.05,.62,side)*sm(.12,.5,Math.abs(bend));return lerp(-.42+.12*noise(x*.5,z*.5),.34+.22*noise(x*.3,z*.3),bar)};
/* boulders to weave between: x, z, size */
export const SLOTROCKS=[-101,-113,-122,-131,-141,-152,-163,-173,-183,-194].map((z,i)=>[vx(z)+(i%2?1:-1)*vw(z)*(.30+.42*noise(z,4)),z,.75+.75*noise(z*.7,9)]);
export const lakeSd=(x,z)=>{const a=Math.atan2((z-LAKE.z)/LAKE.rz,(x-LAKE.x)/LAKE.rx),w=1+.055*Math.sin(a*3+1)+.05*Math.sin(a*5+.4)+.03*Math.sin(a*9);return Math.min((Math.hypot((x-LAKE.x)/LAKE.rx,(z-LAKE.z)/LAKE.rz)/w-1)*LAKE.rz,near(x,z,FINGER,40)-FW)};
export const coloSd=(x,z)=>near(x,z,COLO,60)-CW;
export const waterSd=(x,z)=>Math.min(coloSd(x,z),virginSd(x,z),x>50?lakeSd(x,z):1e9)-(noise(x*.08,z*.08)-.5)*(x<-350&&z<-90?1:4);

/* ---- Zion ---- */
export const zW=z=>lerp(-488+(noise(z*.016,3.1)-.5)*20+(noise(z*.06,6.2)-.5)*13,vx(z)-vw(z)-2.4,sm(-62,-100,z));
export const zE=z=>lerp(-346+(noise(z*.016,8.7)-.5)*14+(noise(z*.055,2.9)-.5)*11,vx(z)+vw(z)+2.4,sm(-62,-100,z));
export const ANGEL={x0:-500,x1:-434,z:58,hw:9,h:112};                                        /* a fin standing out into the canyon */
export const angD=(x,z)=>Math.max(ANGEL.x0-x,x-(ANGEL.x1-6*((z-ANGEL.z)/ANGEL.hw)**2),Math.abs(z-ANGEL.z)-ANGEL.hw);
export const CHECK={x:-226,z:-76,r:30,h:40};                                                 /* Checkerboard Mesa */
export const ztun=z=>Math.exp(-(((z+30)/24)**2));
/* ---- Bryce ---- */
export const BRYCE={x:-206,z:124,r:66,h:46};
export const bryD=(x,z)=>Math.hypot(x-BRYCE.x,(z-BRYCE.z)/1.08);
/* ---- the salt, the grey badlands, the goblins, the slickrock, the bone beds ---- */
export const SALT={x0:-548,x1:-256,z0:-380,z1:-268};
export const saltD=(x,z)=>{const dx=Math.max(SALT.x0-x,x-SALT.x1),dz=Math.max(SALT.z0-z,z-SALT.z1);return Math.max(dx,dz)+(noise(x*.03,z*.03)-.5)*12+(noise(x*.012+4,z*.012)-.5)*22+6};
export const FACT={x:-168,z:-142,r:34,h:96,rx:78,rz:74};
export const factD=(x,z)=>(Math.hypot((x-FACT.x)/FACT.rx,(z-FACT.z)/FACT.rz)-1)*FACT.rz;
/* RC skate park: three wide quarter pipes facing in, and a spine in the middle */
export const RCP=pipes([{a:[-5,-111],b:[41,-111],top:4,back:4},{a:[22,-63],b:[-14,-63],top:4,back:4},{a:[42,-100],b:[42,-74],top:4,back:4},{a:[2.5,-94],b:[2.5,-80],R:7,H:4.2,top:3,back:.4},{a:[19.5,-80],b:[19.5,-94],R:7,H:4.2,top:3,back:.4}]);
export const GOB={x0:-52,x1:74,z0:-142,z1:-32};
export const gobD=(x,z)=>{const x0=Math.max(GOB.x0-x,x-GOB.x1),z0=Math.max(GOB.z0-z,z-GOB.z1);return x0>0&&z0>0?Math.hypot(x0,z0):Math.max(x0,z0)};
/* the RC valley has a rounded rim all the way round, curled like a skatepark wall inside, flat on top */
export const gobR=(x,z)=>{const qx=Math.abs(x-11)-37,qz=Math.abs(z+87)-29;return Math.hypot(Math.max(qx,0),Math.max(qz,0))+Math.min(Math.max(qx,qz),0)-26},GRIM={H:9,in:11,top:13};
/* the salt runs out into a quarter pipe as wide as the flats: x0 where it starts to curl, x1 the lip */
export const SPIPE={x0:-486,x1:-526,z0:-372,z1:-274,H:36};
export const spipeD=(x,z)=>Math.max(x-SPIPE.x0,SPIPE.x1-14-x,SPIPE.z0-z,z-SPIPE.z1);
export const SLICK={x0:266,x1:432,z0:-14,z1:122};
export const slickD=(x,z)=>{const a=Math.max(SLICK.x0-x,x-SLICK.x1),b=Math.max(SLICK.z0-z,z-SLICK.z1);return a>0&&b>0?Math.hypot(a,b):Math.max(a,b)};
export const DINO={x:392,z:-318,rx:128,rz:54};
export const dinoD=(x,z)=>(Math.hypot((x-DINO.x)/DINO.rx,(z-DINO.z)/DINO.rz)-1)*DINO.rz;
/* the same country, out to the cliffs behind it */
export const dinoP=(x,z)=>x>280&&x<512&&z<-340?-2:dinoD(x,z);
export const RIBS={x:352,z:-306,yaw:-1.5708,L:26};                                           /* the great long-neck, half out of the ground */
export const QUARRY={x:446,z:-352,w:34};                                                     /* the wall of bones */
/* the Wave: a raised sea of striped sandstone */
export const WAVE_={x:-58,z:272,rx:78,rz:62};
export const waveK=(x,z)=>sm(1.02,.70,Math.hypot((x-WAVE_.x)/WAVE_.rx,(z-WAVE_.z)/WAVE_.rz)+(noise(x*.04,z*.04)-.5)*.16);
/* bowls you ride from the inside: x, z, radius, depth, floor, way in (heading), sandy, way out */
export const BOWLS=[[-60,274,23,11.5,3.2,2.9,0,.1],[-98,256,16,8.5,3.6,1.9,0,-1.2],[-24,296,17,9,3.4,-1.2,0,2.0],[-22,250,15,8,3.8,.6,0,-2.2],[166,-170,28,13,3.4,-1.9,0,1.2],[72,104,27,13,3.2,.2,1,2.4],[428,-290,21,10.5,3.3,1.2,0,-2.2]];
export const bowlD=(x,z)=>{let d=99;for(const b of BOWLS)d=Math.min(d,Math.hypot(x-b[0],z-b[1])-b[2]);return d};
/* ---- towers and buttes: x, z, foot radius, tower radius, height, kind (r red, w white cap) ---- */
export const TOWER={x:496,z:30,r:13,h:122};                                                  /* Castleton */
export const BUTTES=[[TOWER.x,TOWER.z,38,TOWER.r,TOWER.h],[510,78,20,7,84],
 [470,236,36,19,64],[446.5,240,11,3.4,46],[524,262,34,18,60],[545,258,9,3,43],[490,318,30,15,54],[534,342,14,6,66],               /* Monument Valley */
 [236,262,19,14,42],[296,300,15,11,36],[186,300,15,10,34],                                 /* standing in Lake Powell */
 [-20,-10,20,9,34],[128,72,22,11,40],[20,176,30,17,46],[-150,268,16,8,30],[330,196,30,15,44],[110,-90,26,12,44],[-20,-200,34,19,52],[96,-196,22,8,46],[170,-330,34,18,50],[30,-352,30,15,48],[-150,-300,26,13,40],[526,178,20,6,34]];
export const HAT={x:424,z:176};                                                              /* the rock with the sombrero */
/* fins on the slickrock: centre, heading, half length, half width, height */
export const FINS=[[300,22,.5,20,7,6],[322,36,.5,18,6,7],[346,50,.5,22,7,6.5],[392,18,-.15,34,9,13],[414,64,1.2,17,7,7],[372,104,.1,16,15,11],[288,72,-.6,18,8,8],[318,96,.7,18,8,8],[352,6,.0,16,7,6]];
export const GATE4={x:348,z:78,L:32,H:11},STAIR={x:302,z:52,L:32,H:9.5},TUB={x:392,z:72,r:11};
export const JUMP={x:344,z:-84,h:19};                                                        /* a ledge right over the river */
export const WSTREET={x0:236,x1:470};                                                        /* the long wall on the north bank */
export const CAMP={x:252,z:18},TARGET={x:-462,z:334},TARGET2={x:455,z:96};

/* ---- roads: the first one is a closed loop round the state ---- */
export const ROADS=[
 {n:'loop',p:curve([[506,-160],[506,-126],[506,-88],[526,-46],[545,0],[548,60],[528,108],[486,142],[446,176],[424,216],[414,262],[426,306],[448,350],[424,372],[370,368],[300,369],[220,371],[130,364],[60,352],[-10,346],[-80,350],[-142,336],[-178,298],[-178,250],[-150,214],[-112,186],[-98,140],[-104,86],[-110,40],[-88,-10],[-80,-70],[-86,-140],[-108,-212],[-170,-240],[-232,-262],[-244,-300],[-190,-344],[-100,-330],[0,-300],[90,-284],[180,-288],[250,-268],[320,-248],[400,-244],[462,-234],[498,-200],[506,-160]],5)},
 {n:'river',p:curve([[506,-88],[486,-62],[440,-40],[370,-30],[310,-42],[262,-22],[242,26],[240,84],[262,134],[330,144],[410,146],[486,142]],5)},
 {n:'reef',p:curve([[242,24],[206,24],[168,24],[110,14],[40,10],[-30,22],[-110,40]],5)},
 {n:'zion',p:curve([[-110,40],[-150,14],[-200,-12],[-262,-30],[-300,-30],[-352,-30],[-374,-30]],5)},
 {n:'scenic',p:curve([[-394,-82],[-390,-60],[-374,-30],[-374,8],[-364,48],[-376,100],[-398,156],[-384,220],[-404,282],[-396,340],[-394,372]],5)},
];
/* bridges: k road or a natural arch you can ride over. H deck height */
export const DECKS=[
 {n:'Dewey Bridge',k:'road',a:[506,-160],b:[506,-88],hw:5,H:9,ramp:20,span:22},
 {n:'Moab Bridge',k:'road',a:[238,24],b:[168,24],hw:5,H:9,ramp:19,span:22},
 {n:'Rainbow Bridge',k:'arch',a:[74,199],b:[133,170],hw:3.4,H:25,ramp:24,span:21},
 {n:'Landscape Arch',k:'arch',a:[258,-206],b:[326,-206],hw:2.9,H:19,ramp:23,span:27},
 {n:'Corona Arch',k:'arch',a:[388,-150],b:[388,-98],hw:3.2,H:20,ramp:18,span:17},
];
export const deckU=(d,x,z)=>{const dx=d.b[0]-d.a[0],dz=d.b[1]-d.a[1],L=Math.hypot(dx,dz);return[((x-d.a[0])*dx+(z-d.a[1])*dz)/L,((x-d.a[0])*-dz+(z-d.a[1])*dx)/L,L]};
/* rock tunnels over the road: x, z, length, height inside */
export const TUNNELS=[[-311,-30,76,8.5,1],[-176,0,9,7],[-140,20.5,9,7]];
/* free-standing arches: x, z, heading of the opening, half width, height, thickness */
export const ARCHES=[{n:'Delicate Arch',x:166,z:-203,yaw:0,w:6.2,h:14.5,t:2.0,k:'del'},{n:'Double Arch',x:302,z:-162,yaw:.3,w:11,h:15,t:3},{n:'Double Arch',x:305,z:-155,yaw:-.35,w:8,h:11,t:2.6},{n:'Mesa Arch',x:470,z:-172,yaw:.2,w:9,h:7,t:2.4},{n:'Turret Arch',x:216,z:-232,yaw:1.2,w:6,h:9,t:3},{n:'Kolob Arch',x:-372,z:186,yaw:1.4,w:7,h:11,t:3}];

export const TRAILS=[
 {n:'arches',p:curve([[236,-262],[222,-246],[206,-226],[186,-206],[166,-206],[136,-198],[122,-170],[136,-140],[166,-134],[200,-140],[232,-150],[252,-172],[250,-206],[290,-206],[334,-206],[346,-180],[324,-158],[300,-158],[272,-142],[244,-130]])},
 {n:'wall',p:curve([[346,-180],[388,-156],[388,-120],[388,-92]])},
 {n:'reef',p:curve([[168,40],[146,96],[104,136],[70,146],[30,130],[8,92],[-20,60],[-60,40],[-98,40]])},
 {n:'rainbow',p:curve([[104,136],[70,160],[62,188],[78,197],[103,184],[133,170],[156,150],[150,110]])},
 {n:'wave',p:curve([[30,130],[0,170],[-20,206],[-30,232],[-56,246],[-62,262],[-56,284],[-60,306],[-70,330],[-100,344]])},
 {n:'wave2',p:curve([[-160,228],[-134,246],[-112,262],[-90,262],[-62,272],[-32,290],[-6,304],[20,320],[46,342]])},
 {n:'queens',p:curve([[-104,120],[-134,118],[-156,106],[-176,116],[-190,104],[-208,112],[-222,100],[-236,112],[-226,128],[-206,132],[-190,146],[-172,138],[-154,146],[-136,136],[-104,140]])},
 {n:'navajo',p:curve([[-206,132],[-214,148],[-202,162],[-182,160],[-164,170],[-142,160],[-120,178]])},
 {n:'angels',p:curve([[-378,96],[-398,84],[-420,84],[-440,82],[-452,92],[-466,104],[-470,130],[-458,160],[-452,200]])},
 {n:'riverwalk',p:curve([[-392,-70],[-404,-78],[-409,-88]])},
 {n:'zsouth',p:curve([[-452,200],[-462,240],[-452,300],[-456,360]])},
 {n:'bones',p:curve([[318,-252],[312,-274],[322,-300],[352,-306],[384,-306],[404,-322],[430,-334],[448,-336],[470,-318],[474,-286],[466,-256],[462,-240]])},
 {n:'goblin',p:curve([[-80,-70],[-60,-78],[-46,-86]])},
 {n:'fact',p:curve([[-86,-140],[-104,-142],[-116,-132]])},
 {n:'butte',p:curve([[418,262],[440,272],[470,280],[496,276],[512,300],[524,330],[490,356],[448,350]])},
 {n:'tower',p:curve([[430,66],[452,82],[466,60],[472,30],[480,-20],[486,-56]])},
 {n:'north',p:curve([[90,-280],[70,-240],[50,-210],[20,-170],[10,-148]])},
 {n:'north2',p:curve([[122,-170],[96,-150],[84,-120],[90,-80],[70,-40],[60,6]])},
];
export const trailD=(x,z)=>{let d=99;for(const t of TRAILS)d=Math.min(d,near(x,z,t.p,40));return d};
export const roadDist=(x,z)=>{let d=99;for(const t of ROADS)d=Math.min(d,near(x,z,t.p,60));return d};
/* rocks whose skirt curls up like a quarter pipe all the way round. x, z, reach, height */
export const WAVES=[[334,64,13,7.5],[408,100,15,9],[284,108,13,8],[418,-2,13,8],[368,38,12,7],[-122,-172,14,8.5],[-214,-104,14,9],[-196,-196,14,9],[-20,-110,11,6],[42,-62,11,6],[222,-184,13,8],[456,286,14,9],[-140,300,13,8],[132,-136,13,8],[-456,250,13,8],[330,-340,13,8]];
/* natural humps to jump from any side: x, z, reach, height. Some by hand, the rest strung along the trails */
export const HUMPS=[[312,4,9,2.8],[336,112,9,3],[276,40,9,2.8],[424,40,9,3],[360,88,8,2.4],
 [-126,-108,10,3.6],[-138,-84,10,3.4],[-190,-84,10,3.6],[-222,-140,10,3.6],[-228,-172,10,3.4],[-166,-206,10,3.6],[-110,-160,9,3.2],[-206,-168,9,3],
 [-34,-84,8,2.4],[-14,-84,8,2.4],[54,-116,8,2.4],[-26,-68,8,2.4],[438,268,9,3],[500,196,10,3.2],[538,304,10,3.2],[-462,140,9,3],[-452,128,9,3]];
{const r=rng(12);for(const t of TRAILS){if(['queens','navajo','angels','riverwalk'].includes(t.n))continue;let run=18+r()*14,w=0;for(let i=1;i<t.p.length;i++){const a=t.p[i-1],b=t.p[i];w+=Math.hypot(b[0]-a[0],b[1]-a[1]);if(w<run)continue;const[x,z]=b;
  if(roadDist(x,z)<20||waterSd(x,z)<20||bowlD(x,z)<12||DECKS.some(d=>segD(x,z,d.a,d.b)<18)||WAVES.some(q=>Math.hypot(q[0]-x,q[1]-z)<q[2]+11)||HUMPS.some(q=>Math.hypot(q[0]-x,q[1]-z)<26)||ARCHES.some(q=>Math.hypot(q.x-x,q.z-z)<18)||BUTTES.some(q=>Math.hypot(q[0]-x,q[1]-z)<q[2]+9)||Math.abs(x-RIBS.x)<30&&Math.abs(z-RIBS.z)<12||waveK(x,z)>.1||x<-345&&(x<zW(z)+14||x>zE(z)-14))continue;
  HUMPS.push([+x.toFixed(1),+z.toFixed(1),9+r()*1.5,2.7+r()*.9]);w=0;run=34+r()*22}}}
export const waveD=(x,z)=>{let d=99;for(const w of WAVES)d=Math.min(d,Math.hypot(x-w[0],z-w[1])-w[2]);return d};
export const humpD=(x,z)=>{let d=99;for(const w of HUMPS)d=Math.min(d,Math.hypot(x-w[0],z-w[1])-w[2]);return d};
/* fossils to dig up */
export const BONES=[[322,-292,'Skull'],[384,-296,'Claw'],[420,-316,'Rib'],[452,-330,'Thigh bone'],[474,-300,'Tail'],[297,-286,'Jaw']];
export const WAKE={x:374,z:-330};                                                            /* where the allosaurus gets up */
const E=-1.5708,We=1.5708;
export const SPOTS=[
 {n:'Slickrock 4x4',l:[8,20],s:'Fins, ledges and steep stone',x:278,z:92,yaw:-1.05,k:'slick'},
 {n:'Delicate Arch',l:[-16,-6],s:'Carve the bowl underneath',x:166,z:-166,yaw:0,k:'arch'},
 {n:'Colorado River',l:[6,44],s:'eFoil the canyon',x:472,z:-107,yaw:2.14,k:'river'},
 {n:'Dinosaur Quarry',l:[0,-4],s:'Dig up the bones',x:324,z:-290,yaw:-1.05,k:'dino'},
 {n:'Castleton Tower',l:[30,4],s:'Climb it, then jump it',x:484,z:80,yaw:-.24,k:'tower'},
 {n:'Monument Valley',l:[-4,30],s:'Mittens and wild horses',x:419,z:226,yaw:3.0,k:'mv'},
 {n:'Lake Powell',l:[0,34],s:'Big swells and cross waves',x:166,z:324,yaw:E,k:'lake'},
 {n:'The Wave',l:[0,24],s:'A bowl made of stripes',x:-60,z:276,yaw:.4,k:'wave'},
 {n:'Bryce Canyon',l:[26,-6],s:'Hoodoos by the hundred',x:-128,z:120,yaw:We,k:'bryce'},
 {n:'Zion',l:[-6,44],s:'Angels Landing',x:-414,z:62,yaw:We,k:'zion'},
 {n:'The Narrows',l:[0,-10],s:'Hike up the slot',x:vx(-96),z:-96,yaw:-.1,k:'zion'},
 {n:'Salt Flats',l:[0,0],s:'Flat out into a giant quarter pipe',x:-274,z:-326,yaw:We,k:'salt'},
 {n:'Factory Butte',l:[4,2],s:'E-moto on the moon',x:-112,z:-124,yaw:We,k:'fact'},
 {n:'Goblin Valley',l:[0,-4],s:'RC car versus the pup',x:-40,z:-52,yaw:-.8,k:'gob'},
 {n:'River Camp',l:[-66,34],s:'Tents, fire and the pup',x:262,z:30,yaw:.9,k:'camp'},
];
/* the RC car's playground, and the pup's */
export const meadowAt=(x,z,m=0)=>gobD(x,z)<m?GOB:null;
/* only the curling part of a rock or a bowl counts as pipe */
export const pipeD=(x,z)=>{let d=waveD(x,z);for(const b of BOWLS){const q=Math.hypot(x-b[0],z-b[1]);if(q>b[2]*.5)d=Math.min(d,q-b[2])}return Math.min(d,spipeD(x,z))};
export const inLake=(x,z)=>x>90&&z>196&&lakeSd(x,z)<0;
