/* Ramblers Arizona: where everything is. Used by the game and by tools/bake.mjs.
   +x is east, -z is north, one unit is about a metre. The real state, squeezed hard, and lying the way it really does:
   the Grand Canyon in the north west, Flagstaff and the San Francisco Peaks up on the plateau, the crater out east,
   Sedona in the middle under the Mogollon Rim, Prescott's granite in the west, Tucson and the sky islands in the south. */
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
export const near=(x,z,p,m)=>{const b=p.bb||(p.bb=box(p));return x<b[0]-m||x>b[1]+m||z<b[2]-m||z>b[3]+m?1e9:lineD(x,z,p)};


/* ================= water: every river steps down through its own rapids ================= */
/* p line, w half width, top: water height at the head. drops: x, z, how far it falls, over what length, how big the waves below it stand */
const river=(o)=>{o.p=curve(o.pts,5);const S=[0];for(let i=1;i<o.p.length;i++)S.push(S[i-1]+Math.hypot(o.p[i][0]-o.p[i-1][0],o.p[i][1]-o.p[i-1][1]));o.S=S;o.L=S[S.length-1];o.d=o.drops.map(q=>({s:riverAt(o,q[0],q[1])[1],h:q[2],len:q[3],a:q[4],n:q[5],x:q[0],z:q[1]}));o.end=o.top-o.d.reduce((a,q)=>a+q.h,0);return o};
/* nearest point of a river: distance, how far along, which side (+ right of the flow), flow direction */
export function riverAt(o,x,z,m=1e9){const p=o.p,b=o.bb||(o.bb=box(p));if(m<1e9&&(x<b[0]-m||x>b[1]+m||z<b[2]-m||z>b[3]+m))return null;let best=1e9,s=0,u=0,fx=1,fz=0;for(let i=1;i<p.length;i++){const a=p[i-1],dx=p[i][0]-a[0],dz=p[i][1]-a[1],l=Math.hypot(dx,dz)||1,t=clamp(((x-a[0])*dx+(z-a[1])*dz)/(l*l),0,1),qx=x-a[0]-dx*t,qz=z-a[1]-dz*t,d=qx*qx+qz*qz;if(d<best){best=d;s=o.S[i-1]+l*t;fx=dx/l;fz=dz/l;u=qx*-fz+qz*fx}}return[Math.sqrt(best),s,u,fx,fz]}
export const levelAt=(o,s)=>{let y=o.top;for(const q of o.d)y-=q.h*sm(q.s-q.len/2,q.s+q.len/2,s);return y};
/* standing waves: they build at the foot of each drop and die away downstream */
export const rapAt=(o,s)=>{let a=o.ripple||0;for(const q of o.d)a=Math.max(a,q.a*sm(q.s-q.len*.5-4,q.s+q.len*.5+3,s)*(1-sm(q.s+16+q.a*9,q.s+34+q.a*22,s)));return a};
export const GC=river({n:'Colorado River',ride:'raft',w:10.5,top:15,ripple:.10,pts:[[92,-420],[80,-376],[38,-348],[-14,-350],[-58,-326],[-92,-292],[-146,-286],[-190,-312],[-240,-326],[-288,-302],[-314,-258],[-362,-236],[-412,-258],[-458,-284],[-508,-266],[-580,-268]],
 drops:[[20,-349,2.2,9,.75,'Hance Rapid'],[-58,-326,2.0,8,.95,'Sockdolager'],[-140,-286,2.2,9,.8,'Horn Creek'],[-236,-326,1.8,9,1.05,'Hermit Rapid'],[-312,-262,2.6,9,1.1,'Crystal Rapid'],[-440,-275,4.2,11,1.25,'Lava Falls']]});
export const OAK=river({n:'Oak Creek',ride:'jet',w:6.2,top:18,ripple:.05,pts:[[-24,-232],[-18,-206],[-8,-178],[4,-150],[-8,-120],[6,-92],[22,-62],[18,-30],[-6,0],[-34,26],[-72,42],[-106,60],[-142,86],[-178,100],[-216,130],[-246,172],[-262,216],[-274,262],[-312,304],[-360,340],[-420,410]],
 drops:[[-13,-192,3,7,.45,'Upper falls'],[2,-146,3.4,8,.5,'Slide Rock'],[0,-104,3,7,.45,'Encinoso falls'],[21,-46,2.2,6,.45,'Grasshopper Point'],[-34,26,1.4,6,.35,'Indian Gardens'],[-106,60,2,6,.45,'Red Rock Crossing'],[-216,130,1.6,6,.35,'Verde Riffle'],[-274,262,1.4,6,.35,'Beaver drop']]});
/* Sabino Creek: ankle deep, so you splash through it */
export const SAB=river({n:'Sabino Creek',ride:null,w:2.6,top:58,pts:[[372,268],[356,280],[350,300],[334,312],[330,332],[312,344],[306,362],[290,376],[284,410]],
 drops:[[366,272,9,5,.2],[354,286,9,5,.2],[348,302,8,5,.2],[334,313,8,5,.2],[331,328,7,5,.2],[316,342,6,5,.2],[307,358,5,6,.15]]});
export const RIVERS=[GC,OAK,SAB];
export const LAKE={x:-408,z:64,rx:92,rz:58,y:0};                                            /* Watson Lake, in the Granite Dells */
export const lakeSd=(x,z)=>{if(x>-280||z<-30||z>150)return 1e9;const a=Math.atan2((z-LAKE.z)/LAKE.rz,(x-LAKE.x)/LAKE.rx),w=1+.09*Math.sin(a*3+1)+.07*Math.sin(a*5+.4)+.05*Math.sin(a*9);return(Math.hypot((x-LAKE.x)/LAKE.rx,(z-LAKE.z)/LAKE.rz)/w-1)*LAKE.rz};
const wob=(x,z)=>(noise(x*.08,z*.08)-.5)*3;
export const rivSd=(o,x,z,m=90)=>{const q=riverAt(o,x,z,m);return q?q[0]-o.w-(o===SAB?0:wob(x,z)):1e9};
export const waterSd=(x,z)=>Math.min(rivSd(GC,x,z),rivSd(OAK,x,z),rivSd(SAB,x,z),lakeSd(x,z)-wob(x,z));
export const inLake=(x,z)=>lakeSd(x,z)<4;
export const nearSab=(x,z)=>x>268&&x<392&&z>256&&rivSd(SAB,x,z,20)<11;
export const inSab=(x,z)=>x>276&&x<380&&z>262&&rivSd(SAB,x,z,12)<2.5;
/* ================= the high country ================= */
export const PLAT=52;                                                                        /* how high the plateau stands */
export const rimZ=x=>-112+(noise(x*.012,2.2)-.5)*34+(noise(x*.045,7.1)-.5)*15-14*sm(-250,-330,x)-16*Math.exp(-(((x+196)/26)**2))*1.6;  /* the Mogollon Rim, with Boynton Canyon bitten out of it */
export const platY=(x,z)=>lerp(lerp(PLAT,66,sm(-40,-190,x)),23,sm(322,386,x+(noise(z*.02,5)-.5)*20));
/* the San Francisco Peaks and the Snowbowl on their west side */
export const PEAKS={x:214,z:-268,r:122},HUMPH={x:226,z:-290,h:152},AGAS={x:210,z:-244,h:142},LODGE={x:112,z:-232};
export const peakD=(x,z)=>Math.hypot(x-PEAKS.x,z-PEAKS.z);
export const SNOWY=60;                                                                       /* the snow line */
/* the crater: ridden from the inside like a bowl two hundred metres round */
export const CRATER={x:440,z:-196,R:60,D:30};
export const cratD=(x,z)=>Math.hypot(x-CRATER.x,z-CRATER.z)-CRATER.R;
/* the Painted Desert and its stone logs */
export const PAINT_={x:446,z:-326,rx:98,rz:46};
export const paintD=(x,z)=>(Math.hypot((x-PAINT_.x)/PAINT_.rx,(z-PAINT_.z)/PAINT_.rz)-1)*PAINT_.rz;
export const paintP=(x,z)=>x>340&&x<548&&z<-330?-2:paintD(x,z);
/* ================= Sedona ================= */
export const BA={x0:118,x1:330,z0:6,z1:142};                                                 /* Broken Arrow: jeep country */
export const baD=(x,z)=>{const a=Math.max(BA.x0-x,x-BA.x1),b=Math.max(BA.z0-z,z-BA.z1);return a>0&&b>0?Math.hypot(a,b):Math.max(a,b)};
export const SUB={x:176,z:112,a:.10,l:30,w:10,h:9.5},CHICK={x:262,z:112,r:25,h:11},SHROOM={x:226,z:80},STAIR={x:212,z:44,L:42,H:12},SLIDE={x:262,z:62,L:30,H:12},CIRCLE={x:160,z:58,r:13};
/* humps of bare slickrock in between: centre, heading, half length, half width, height */
export const FINS=[[140,34,.4,15,6,5],[182,26,-.2,17,7,6],[190,74,.7,15,6,6],[232,22,.1,20,6,5.5],[282,32,.8,16,7,7],[306,20,.1,14,6,6],[146,122,-.5,14,7,6],[210,118,.2,13,6,6],[232,132,-.1,18,5,5],[300,128,.4,16,7,7],[142,86,1.2,10,5,4.5]];
export const TWIN={x:304,z:82,r:15,h:58,ly:21};                                              /* the wall the White Line runs across */
export const BELL={x:-2,z:112,r:32,h:46},COURT={x:92,z:116,foot:40,r:23,h:74};
export const CATH={x:-74,z:114,r:44,h:26};
export const SPIRES=[[-92,108,5.5,66],[-80,112,7,76],[-66,115,6,72],[-54,121,6.5,60]];
export const AIR={x:-70,z:-20,r:27,h:27};                                                    /* Airport Mesa: flat on top */
export const BOYN={x:-196,z:-112};
/* bowls you ride from the inside: x, z, radius, depth, floor (filled in from the land), way in (heading), sandy, way out, how far the lip stands above the country */
export const BOWLS=[[CRATER.x,CRATER.z,CRATER.R,CRATER.D,0,1.9,0,-1.0,9],[-46,-74,14,9,0,2.6,0,-.6,0],[150,96,11,7.5,0,1.5,0,-1.7,0],[-168,52,17,8.5,0,-2.2,0,.9,0],[60,240,20,10,0,.3,0,-2.6,0],[388,-318,20,10,0,1.4,0,-2.2,0]];
export const bowlD=(x,z)=>{let d=99;for(const b of BOWLS)d=Math.min(d,Math.hypot(x-b[0],z-b[1])-b[2]);return d};
/* towers and buttes: x, z, foot radius, tower radius, height, kind */
export const BUTTES=[[COURT.x,COURT.z,COURT.foot,COURT.r,COURT.h],[-14,-72,17,7,42],[112,-62,22,10,46],[-118,-22,16,6,36],[-150,-92,18,9,44],[-196,74,20,8,38],[TWIN.x,TWIN.z,30,TWIN.r,TWIN.h],[20,60,12,4.5,20],
 [-176,-346,30,11,62],[-122,-322,22,8,52],[-262,-268,26,9,58],[-352,-282,26,10,60],[-420,-222,22,8,54],[-30,-310,20,7,46],[-486,-318,26,10,60]];   /* the temples in the canyon */
/* ================= the granite dells ================= */
export const DELLS=[];{const r=rng(21);const add=(x,z,q,h)=>DELLS.push([+x.toFixed(1),+z.toFixed(1),+q.toFixed(1),+h.toFixed(1)]);
 add(-338,12,24,34);add(-468,18,22,31);add(-424,126,24,30);add(-352,112,20,27);add(-500,86,22,29);
 for(const[x,z,q,h]of[[-430,52,9,13],[-396,82,11,17],[-372,48,8,11],[-446,84,7,9],[-408,38,7,10]])add(x,z,q,h);                       /* islands */
 for(let k=0;k<900&&DELLS.length<58;k++){const a=r()*6.283,e=1.16+r()*.55,x=LAKE.x+Math.cos(a)*LAKE.rx*e,z=LAKE.z+Math.sin(a)*LAKE.rz*e,q=6+r()*9;if(x>-306||x<-545||z<-40||z>158||lakeSd(x,z)<q*.35)continue;if(DELLS.some(d=>Math.hypot(d[0]-x,d[1]-z)<(d[2]+q)*.62))continue;add(x,z,q,q*(.8+r()*.75))}}
export const dellD=(x,z)=>x>-292||z<-50||z>170?99:Math.max(-548-x,x+300,-44-z,z-160);
/* ================= Tucson and the sky islands ================= */
export const CAT={x:428,z:262,rx:128,rz:104,h:118};
export const catK=(x,z)=>Math.hypot((x-CAT.x)/CAT.rx,(z-CAT.z)/CAT.rz);
export const TMTN=[[54,300,42,30],[10,282,32,22],[98,312,28,18]];                              /* the Tucson Mountains, all saguaros */
/* the RC car's playground, and the javelinas' */
/* RC skate park: three wide quarter pipes facing in, and a spine in the middle */
export const RCP=pipes([{a:[-178,241],b:[-142,241],top:4,back:4},{a:[-128,289],b:[-170,289],top:4,back:4},{a:[-109,252],b:[-109,278],top:4,back:4},{a:[-148.5,258],b:[-148.5,272],R:7,H:4.2,top:3,back:.4},{a:[-131.5,272],b:[-131.5,258],R:7,H:4.2,top:3,back:.4}]);
export const GOB={x0:-203,x1:-77,z0:210,z1:320};
export const gobD=(x,z)=>{const x0=Math.max(GOB.x0-x,x-GOB.x1),z0=Math.max(GOB.z0-z,z-GOB.z1);return x0>0&&z0>0?Math.hypot(x0,z0):Math.max(x0,z0)};
export const gobR=(x,z)=>{const qx=Math.abs(x+140)-37,qz=Math.abs(z-265)-29;return Math.hypot(Math.max(qx,0),Math.max(qz,0))+Math.min(Math.max(qx,qz),0)-26},GRIM={H:8,in:11,top:13};
export const meadowAt=(x,z,m=0)=>gobD(x,z)<m?GOB:null;
/* ================= roads: the first is a closed loop round the state ================= */
export const ROADS=[
 {n:'loop',p:curve([[60,-34],[52,-62],[40,-92],[22,-122],[28,-152],[14,-184],[4,-212],[-4,-240],[14,-266],[44,-268],[72,-246],[88,-212],[84,-178],[62,-158],[46,-150],[-46,-150],[-74,-156],[-112,-182],[-160,-206],[-206,-226],[-242,-226],[-262,-196],[-300,-172],[-352,-164],[-404,-158],[-446,-136],[-452,-102],[-416,-80],[-366,-68],[-318,-50],[-290,-14],[-284,40],[-284,96],[-296,150],[-330,196],[-362,236],[-350,276],[-318,282],[-262,286],[-234,306],[-216,334],[-176,346],[-110,344],[-60,342],[20,348],[100,346],[180,350],[238,346],[262,322],[236,288],[186,266],[140,246],[104,214],[62,190],[36,160],[42,122],[44,84],[40,46],[60,12],[60,-34]],5)},
 {n:'crater',p:curve([[88,-206],[112,-168],[160,-138],[230,-130],[306,-136],[344,-158],[358,-196],[368,-240],[408,-272],[472,-272],[516,-242],[528,-194],[518,-142],[504,-90],[520,-30],[534,40],[522,110],[480,146],[420,152],[350,160],[270,172],[190,186],[130,196],[92,206]],5)},
 {n:'lemmon',p:curve([[262,322],[284,300],[300,268],[316,232],[352,196],[404,178],[460,184],[506,210],[524,256],[508,302],[466,322],[420,318],[392,296],[388,266],[404,238],[436,230],[454,250],[440,268]],5)},
];
/* bridges: k road or a natural arch you can ride over. H deck height */
export const DECKS=[
 {n:'Midgley Bridge',k:'road',a:[50,-150],b:[-50,-150],hw:5,H:54,ramp:16,span:36,thin:1},
 {n:'Creek Bridge',k:'road',a:[-318,282],b:[-250,286],hw:5,H:8,ramp:20,span:16},
 {n:"Devil's Bridge",k:'arch',a:[-134,-50],b:[-84,-80],hw:3.1,H:25,ramp:19,span:17},
 {n:'Silver Bridge',k:'arch',a:[-168,-250],b:[-150,-322],hw:3,H:33,ramp:16,span:20},
];
export const deckU=(d,x,z)=>{const dx=d.b[0]-d.a[0],dz=d.b[1]-d.a[1],L=Math.hypot(dx,dz);return[((x-d.a[0])*dx+(z-d.a[1])*dz)/L,((x-d.a[0])*-dz+(z-d.a[1])*dx)/L,L]};
export const TUNNELS=[];
/* free-standing arches: x, z, heading of the opening, half width, height, thickness */
export const ARCHES=[{n:'Vultee Arch',x:-92,z:4,yaw:.4,w:6.5,h:9,t:2.2},{n:'Window Rock',x:372,z:-60,yaw:.3,w:7,h:11,t:3.4},{n:'Angels Window',x:-96,z:-212,yaw:1.0,w:6,h:9,t:2.6}];
/* trails. g: cut into the slope and graded like a road, w: how wide */
export const TRAILS=[
 {n:'schnebly',g:1,w:4,jeep:1,p:curve([[60,-2],[92,-10],[126,-22],[160,-44],[196,-46],[226,-62],[222,-84],[190,-88],[168,-104],[182,-128],[214,-140]])},
 {n:'arrow',jeep:1,p:curve([[60,8],[96,24],[122,40],[148,40],[160,42],[174,50],[176,66],[162,74],[150,74],[158,92],[176,96],[204,104],[232,106],[262,112],[284,104],[280,80],[272,66],[262,50],[244,38],[232,44],[212,44],[192,44],[174,40],[148,40]])},
 {n:'hog',p:curve([[118,60],[128,84],[134,110],[150,132],[180,138],[214,140],[250,146],[280,138],[292,118],[290,104]])},
 {n:'bell',p:curve([[44,84],[28,78],[4,72],[-22,82],[-38,104],[-34,132],[-8,148],[20,142],[34,122],[60,154],[92,166],[128,156],[138,128],[118,60]])},
 {n:'templeton',p:curve([[-38,104],[-44,86],[-70,72],[-98,82],[-122,106],[-118,134],[-90,156],[-56,156],[-34,132]])},
 {n:'airport',g:1,w:2.6,p:curve([[22,14],[-12,-18],[-34,-32],[-42,-10],[-52,8],[-76,14],[-100,2],[-104,-22],[-92,-40],[-80,-32],[-70,-20]])},
 {n:'chuck',p:curve([[-52,8],[-104,22],[-130,2],[-148,-24],[-142,-44],[-134,-50],[-109,-65],[-84,-80],[-62,-88],[-34,-84],[-30,-62],[-6,-50],[2,-30]])},
 {n:'boynton',p:curve([[-148,-24],[-172,-44],[-186,-74],[-196,-102],[-198,-128]])},
 {n:'dancer',p:curve([[-130,2],[-162,10],[-186,28],[-168,52],[-148,64],[-124,52],[-104,22]])},
 {n:'hangover',p:curve([[196,-46],[170,-58],[146,-62],[134,-50],[140,-30],[126,-22]])},
 {n:'bright',g:1,w:2.4,p:curve([[-226,-222],[-212,-240],[-190,-246],[-176,-236],[-160,-230],[-140,-240],[-150,-252],[-172,-256],[-190,-266],[-176,-278],[-156,-272]])},
 {n:'rim',p:curve([[-206,-226],[-170,-222],[-130,-222],[-100,-218],[-72,-238],[-46,-262],[-6,-280],[30,-284],[62,-300]])},
 {n:'dells',p:curve([[-284,40],[-306,36],[-316,60],[-320,90],[-330,128],[-370,140],[-392,146],[-430,152],[-470,140],[-512,120],[-524,70],[-506,30],[-470,-10],[-420,-24],[-372,-18],[-330,-20],[-306,4]])},
 {n:'sweet',p:curve([[20,348],[2,326],[14,304],[36,290],[62,272],[94,286],[124,300],[130,322],[104,332],[70,328],[34,330],[2,326]])},
 {n:'sweet2',p:curve([[62,190],[62,222],[66,250],[36,262],[4,256],[-28,252],[-48,272],[-52,306],[-60,342]])},
 {n:'fifty',p:curve([[186,266],[210,240],[244,226],[276,238],[296,250],[282,274],[252,270],[228,256],[210,240]])},
 {n:'sabino',g:1,w:2.6,p:curve([[262,344],[286,356],[298,344],[318,322],[322,300],[340,290],[348,272]])},
 {n:'milagrosa',g:1,w:2.4,p:curve([[448,268],[478,262],[494,240],[484,214],[452,206],[430,190],[424,164],[410,152]])},
 {n:'logs',p:curve([[420,-268],[410,-290],[388,-296],[376,-318],[400,-338],[434,-340],[462,-322],[492,-330],[514,-308],[500,-280],[470,-266]])},
 {n:'east',p:curve([[330,40],[356,10],[372,-24],[372,-60],[380,-98],[420,-116],[440,-128]])},
 {n:'east2',p:curve([[372,-24],[420,-20],[462,0],[480,44],[450,84],[400,96],[360,84],[330,70]])},
 {n:'south',p:curve([[-34,132],[-60,174],[-96,184],[-130,186],[-160,182],[-190,164],[-196,130],[-168,52]])},
];
export const trailD=(x,z)=>{let d=99;for(const t of TRAILS)d=Math.min(d,near(x,z,t.p,40));return d};
export const jeepD=(x,z)=>Math.min(baD(x,z),near(x,z,TRAILS[0].p,30)-7);
export const roadDist=(x,z)=>{let d=99;for(const t of ROADS)d=Math.min(d,near(x,z,t.p,60));return d};
/* ================= places to take off from ================= */
export const PADS=[{x:-62,z:-14,n:'Airport Mesa',k:'heli'},{x:-256,z:-240,n:'Canyon Village',k:'heli'},{x:122,z:-196,n:'Snowbowl',k:'heli'},{x:232,z:264,n:'Tucson',k:'heli'},{x:-306,z:116,n:'Prescott',k:'heli'},{x:338,z:-216,n:'the crater',k:'heli'},{x:-498,z:-236,n:'Lava Falls',k:'heli',low:1},
 {x:-150,z:24,n:'West Sedona',k:'bal'},{x:78,z:44,n:'Bell Rock',k:'bal'},{x:-128,z:-206,n:'the South Rim',k:'bal'},{x:168,z:308,n:'the saguaros',k:'bal'},{x:-300,z:-8,n:'the dells',k:'bal'},{x:336,z:-108,n:'the high desert',k:'bal'},{x:150,z:-166,n:'Flagstaff',k:'bal'}];
/* balloons that other people are flying: bounce off the top of them */
export const FLOAT=[[-40,60,92,40,.05],[120,40,112,60,-.04],[-150,-20,104,46,.045],[-200,-290,128,60,.035],[90,290,86,54,-.05]];
export const TARGET={x:-34,z:196},TARGET2={x:-206,z:-24},TARGET3={x:206,z:232};
export const CAMP={x:-18,z:52};
/* cliff dwellings: a point in the open, the way to the wall, how high up */
export const RUINS=[[-196,-96,0,-1,20],[-164,-66,.3,-1,18],[-24,-88,-.2,-1,19],[76,-84,0,-1,22],[146,-76,.2,-1,19],[-236,-86,-.2,-1,20]];
export const ART=[[-186,-60,.5],[-96,-52,2.2],[-206,88,1.2],[36,52,-2.4],[-66,-50,2.8]];
export const VORTEX=[{n:'Airport Mesa',x:-80,z:-10},{n:'Cathedral Rock',x:-104,z:88},{n:'Bell Rock',x:-34,z:92},{n:'Boynton Canyon',x:-180,z:-86}];
export const DANCE={x:-190,z:14};
export const LOWELL={x:132,z:-158};                                                           /* the observatory on Mars Hill */
export const TOWN={x:90,z:-190};
/* rocks whose skirt curls up like a quarter pipe all the way round. x, z, reach, height */
export const WAVES=[[-118,-46,13,7.5],[4,28,12,7],[-6,176,14,8.5],[-116,172,14,9],[68,76,12,7],[136,176,13,8],[-222,34,13,8],[24,-14,10,5.5],[352,40,14,9],[420,44,13,8],[440,-50,14,9],[200,216,13,8],[-28,232,14,8.5],[24,214,12,7],[472,-316,13,8],[-240,-40,14,8.5],[-170,130,13,8],[300,206,13,8],[416,116,13,8]];
/* natural humps to jump from any side: x, z, reach, height. Snow ones first, then strung along the trails */
export const HUMPS=[[146,-246,10,3.4],[158,-226,10,3.6],[138,-270,10,3.4],[164,-286,9,3.2],[172,-206,9,3.2],[150,-206,10,3.6],[128,-250,9,3],
 [-164,258,8,2.4],[-126,246,8,2.4],[-108,292,8,2.4],[-112,230,8,2.4],[-181,272,8,2.4],
 [420,-352,10,3.4],[446,-318,10,3.6],[486,-344,10,3.4],[520,-330,9,3.2],
 [130,20,9,2.6],[200,92,9,3],[246,92,9,2.8],[296,46,9,3]];
{const r=rng(12);const skip=['airport','bright','sabino','arrow','schnebly','boynton','milagrosa','rim'];for(const t of TRAILS){if(skip.includes(t.n))continue;let run=18+r()*14,w=0;for(let i=1;i<t.p.length;i++){const a=t.p[i-1],b=t.p[i];w+=Math.hypot(b[0]-a[0],b[1]-a[1]);if(w<run)continue;const[x,z]=b;
  if(roadDist(x,z)<20||waterSd(x,z)<16||bowlD(x,z)<12||DECKS.some(d=>segD(x,z,d.a,d.b)<18)||WAVES.some(q=>Math.hypot(q[0]-x,q[1]-z)<q[2]+11)||HUMPS.some(q=>Math.hypot(q[0]-x,q[1]-z)<26)||ARCHES.some(q=>Math.hypot(q.x-x,q.z-z)<18)||BUTTES.some(q=>Math.hypot(q[0]-x,q[1]-z)<q[2]+9)||PADS.some(q=>Math.hypot(q.x-x,q.z-z)<18)||DELLS.some(q=>Math.hypot(q[0]-x,q[1]-z)<q[2]+9)||Math.hypot(x-CATH.x,z-CATH.z)<CATH.r+10||Math.hypot(x-BELL.x,z-BELL.z)<BELL.r+8||baD(x,z)<4||catK(x,z)<.95||z<rimZ(x)+16&&x<330)continue;
  HUMPS.push([+x.toFixed(1),+z.toFixed(1),9+r()*1.5,2.7+r()*.9]);w=0;run=34+r()*22}}}
export const waveD=(x,z)=>{let d=99;for(const w of WAVES)d=Math.min(d,Math.hypot(x-w[0],z-w[1])-w[2]);return d};
export const humpD=(x,z)=>{let d=99;for(const w of HUMPS)d=Math.min(d,Math.hypot(x-w[0],z-w[1])-w[2]);return d};
/* only the curling part of a rock or a bowl counts as pipe */
export const pipeD=(x,z)=>{let d=waveD(x,z);for(const b of BOWLS){const q=Math.hypot(x-b[0],z-b[1]);if(q>b[2]*.5)d=Math.min(d,q-b[2])}return d};
const E=-1.5708,We=1.5708;
export const SPOTS=[
 {n:'Cathedral Rock',l:[-34,50],s:'Trails at Red Rock Crossing',x:-96,z:74,yaw:-2.6,k:'sedona'},
 {n:'Broken Arrow',l:[40,8],s:'Jeep the slickrock',x:124,z:40,yaw:-1.5,k:'jeep'},
 {n:'Oak Creek',l:[-4,-4],s:'Jet boat, falls and Slide Rock',x:-10,z:-172,yaw:3.0,k:'creek'},
 {n:'Airport Mesa',l:[-40,-16],s:'Helicopter pad and a vortex',x:-70,z:-24,yaw:-2.4,k:'sedona'},
 {n:'Balloon Field',l:[-34,2],s:'Hot air balloons',x:-150,z:33,yaw:0,k:'sedona'},
 {n:'Grand Canyon',l:[40,10],s:'Raft it, rapids and all',x:58,z:-358,yaw:1.4,k:'canyon'},
 {n:'South Rim',l:[-10,16],s:'Bright Angel Trail starts here',x:-198,z:-236,yaw:.25,k:'canyon'},
 {n:'Snowbowl',l:[0,18],s:'Snowmobile up, ski down',x:128,z:-232,yaw:E,k:'snow'},
 {n:'Meteor Crater',l:[0,0],s:'Moon buggy, low gravity',x:440,z:-196,yaw:1.2,k:'crater'},
 {n:'Painted Desert',l:[-38,12],s:'E-moto over the stripes',x:404,z:-300,yaw:-.8,k:'paint'},
 {n:'Granite Dells',l:[0,-8],s:'Climb, dive and eFoil',x:-362,z:84,yaw:1.0,k:'dells'},
 {n:'Saguaro Country',l:[0,16],s:'Bike among the giants',x:26,z:238,yaw:2.6,k:'sonora'},
 {n:'Sabino Canyon',l:[-44,30],s:'Hike the seven falls',x:300,z:350,yaw:-.6,k:'cat'},
 {n:'Mount Lemmon',l:[36,0],s:'Pines on a sky island',x:446,z:262,yaw:-1.2,k:'cat'},
 {n:'Javelina Flats',l:[-20,16],s:'RC car versus the herd',x:-160,z:280,yaw:-.4,k:'sonora'},
];
