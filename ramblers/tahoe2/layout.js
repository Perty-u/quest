/* Ramblers Tahoe: where everything is. Used by the game and by tools/bake.mjs.
   +x is east, -z is north, one unit is about a metre. The real south shore, squeezed: Emerald Bay and the Rubicon in the north west,
   Tallac and Fallen Leaf below them, Angora Ridge and Tahoe Mountain in the middle, the Upper Truckee winding up from Christmas Valley,
   Corral on the hill to the east, Hope Valley and its snow in the south east. */
/* the west edge sits past the Sierra crest, to make room for the whole Rubicon */
import{pipes}from'../../shared/pipes.js';
export const X0=-690,Z0=-390,CELL=2.6,NX=480,NZ=300,X1=X0+NX*CELL,Z1=Z0+NZ*CELL;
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
/* a smooth line through points; any extra numbers on a point (a road's height, say) are carried along */
export function curve(p,step=4){const out=[],m=p[0].length;for(let i=0;i<p.length-1;i++){const a=p[Math.max(0,i-1)],b=p[i],c=p[i+1],d=p[Math.min(p.length-1,i+2)],n=Math.max(1,Math.ceil(Math.hypot(c[0]-b[0],c[1]-b[1])/step));
  for(let k=0;k<n;k++){const t=k/n,t2=t*t,t3=t2*t,q=[];for(let j=0;j<m;j++)q.push(j<2?.5*(2*b[j]+(c[j]-a[j])*t+(2*a[j]-5*b[j]+4*c[j]-d[j])*t2+(3*b[j]-a[j]-3*c[j]+d[j])*t3):lerp(b[j],c[j],t*t*(3-2*t)));out.push(q)}}out.push(p[p.length-1].slice());return out}
const box=p=>{let a=1e9,b=-1e9,c=1e9,d=-1e9;for(const q of p){a=Math.min(a,q[0]);b=Math.max(b,q[0]);c=Math.min(c,q[1]);d=Math.max(d,q[1])}return[a,b,c,d]};
/* long lines are cut into short runs with a box each, so only the runs that could matter get measured */
const runs=p=>p.rr||(p.rr=(()=>{const o=[];for(let i=0;i<p.length-1;i+=12){const q=p.slice(i,i+13);q.bb=box(q);o.push(q)}return o})());
const near=(x,z,p,m)=>{let d=1e9;for(const q of runs(p)){const b=q.bb,k=Math.min(m,d);if(x<b[0]-k||x>b[1]+k||z<b[2]-k||z>b[3]+k)continue;d=Math.min(d,lineD(x,z,q))}return d};
export{near};
/* a river the way rivers really bend: the heading swings like a pendulum along the length. base points: x, z, how hard it swings here */
export function meander(base,wave=58,seed=0){const B=curve(base,2),out=[];let u=0,L=0;const acc=[0];for(let i=1;i<B.length;i++)acc.push(acc[i-1]+Math.hypot(B[i][0]-B[i-1][0],B[i][1]-B[i-1][1]));L=acc[acc.length-1];
 /* walk it, steering back to the base line so the bends never drift away */
 let[x,z]=B[0],s=0,i=0,off=0;for(let n=0;n<4000;n++){let best=1e9;for(let k=Math.max(0,i-14);k<Math.min(B.length,i+22);k++){const d=(B[k][0]-x)**2+(B[k][1]-z)**2;if(d<best){best=d;i=k}}if(i>=B.length-3)break;const q=B[Math.min(B.length-1,i+3)],p=B[Math.max(0,i-1)],h=Math.atan2(q[1]-p[1],q[0]-p[0]);off=-(x-B[i][0])*Math.sin(h)+(z-B[i][1])*Math.cos(h);
  const w=B[i][2]*(1+.16*Math.sin(s*.017+seed)),a=h+w*Math.sin(s/wave*6.2832+.35*Math.sin(s*.011+seed)+seed)-clamp(off*(w<.2?.12:.010),-.6,.6);out.push([x,z]);x+=Math.cos(a)*2.4;z+=Math.sin(a)*2.4;s+=2.4}
 out.push(B[B.length-1].slice(0,2));/* a last smoothing pass */for(let k=0;k<3;k++)for(let j=1;j<out.length-1;j++){out[j][0]=(out[j-1][0]+out[j][0]*2+out[j+1][0])/4;out[j][1]=(out[j-1][1]+out[j][1]*2+out[j+1][1])/4}return out}

/* ================= water ================= */
/* the lake lies north of this shore, west to east */
export const SHORE=curve([[-322,-520],[-316,-372],[-302,-332],[-308,-294],[-290,-264],[-281,-240],[-270,-214],[-238,-182],[-206,-152],[-172,-131],[-138,-121],[-100,-117],[-60,-115],[-20,-117],[20,-122],[60,-120],[110,-111],[150,-105],[200,-117],[250,-131],[310,-143],[356,-159],[396,-187],[420,-227],[434,-270],[427,-312],[440,-350],[434,-400],[436,-520]],8);
/* swells grow toward the middle of this oval; the south shore and Emerald Bay stay easy */
export const LAKE={x:86,z:-310,rx:330,rz:176};
export const BAY=curve([[-432,-186],[-404,-194],[-356,-208],[-312,-224],[-262,-240]],5);
export const bayW=x=>x<-300?lerp(25,33,sm(-432,-392,x))-17*sm(-352,-300,x):lerp(16,30,sm(-292,-262,x));
export const FANN={x:-388,z:-201,r:12,h:11};                                               /* Fannette Island and its little stone tea house */
export const FALLEN={x:-130,z:92,rx:42,rz:106};
export const TAYLOR=curve([[-128,-14],[-139,-25],[-127,-37],[-133,-50],[-149,-63],[-134,-76],[-153,-88],[-141,-101],[-151,-114],[-150,-132]],4),TW=6;
/* the Upper Truckee: Christmas Valley, Washoe Meadows, the marsh, the lake */
export const TRUCKEE=meander([[92,400,1.1],[84,350,1.5],[70,300,1.55],[68,250,1.5],[80,206,.8],[86,176,0],[92,150,.7],[104,118,1.5],[114,76,1.55],[128,34,1.55],[148,-6,1.3],[164,-36,.4],[167,-52,0],[166,-70,.6],[156,-92,.5],[152,-122,0]],104,.4),RW=7;
/* the West Fork of the Carson, up in Hope Valley, runs at its own height */
export const HOPE={x0:264,x1:558,z0:206,z1:390,y:24};
export const CARSON=meander([[566,256,.6],[540,258,1.4],[490,252,1.5],[440,256,1.5],[396,266,1.5],[356,280,1.2],[326,288,.3],[306,290,0]],92,1.1),HW=6;
const ell=(x,z,o,w=1)=>(Math.hypot((x-o.x)/o.rx,(z-o.z)/o.rz)/w-1)*Math.min(o.rx,o.rz);
/* lakes that sit above the big one: height of the water, size */
export const TARNS=[
 {n:'Cascade Lake',x:-262,z:-76,rx:30,rz:18,y:12},{n:'Eagle Lake',x:-522,z:-146,rx:18,rz:14,y:30},{n:'Lower Angora Lake',x:-40,z:258,rx:15,rz:11,y:34},{n:'Upper Angora Lake',x:-52,z:300,rx:21,rz:17,y:37},
 {n:'Lake Aloha',x:-458,z:150,rx:60,rz:40,y:36},{n:'Red Lake',x:298,z:290,rx:22,rz:17,y:HOPE.y-2},
 {n:'Rockbound Lake',x:-582,z:28,rx:24,rz:17,y:38}];
const wob=(x,z,o)=>{const a=Math.atan2(z-o.z,x-o.x);return 1+.07*Math.sin(a*3+o.x)+.05*Math.sin(a*5+o.z)};
export const tarnSd=(x,z,t)=>{if(Math.abs(x-t.x)>t.rx*1.3+24||Math.abs(z-t.z)>t.rz*1.3+24)return 1e9;return ell(x,z,t,wob(x,z,t))};
export const fallenSd=(x,z)=>{const o=FALLEN;if(Math.abs(x-o.x)>o.rx+60||Math.abs(z-o.z)>o.rz+60)return 1e9;const cx=o.x-(z-o.z)*.05,a=Math.atan2((z-o.z)/o.rz,(x-cx)/o.rx),w=1+.05*Math.sin(a*3+1)+.04*Math.sin(a*5+.4);return(Math.hypot((x-cx)/o.rx,(z-o.z)/o.rz)/w-1)*o.rx};
export const baySd=(x,z)=>{if(x>-240||x<-480||z>-130||z<-290)return 1e9;const d=near(x,z,BAY,70);return d-bayW(x)-(noise(x*.06,z*.06)-.5)*5};
export const bigSd=(x,z)=>{if(z>-80)return 1e9;const d=near(x,z,SHORE,60);let k=0;for(let i=1;i<SHORE.length;i++){const a=SHORE[i-1],b=SHORE[i];if((a[0]>x)!==(b[0]>x)&&z<a[1]+(x-a[0])/(b[0]-a[0])*(b[1]-a[1]))k^=1}const inn=x>-330&&k&&!(x>440)&&z>-1100;return inn?-Math.min(d,60):Math.min(d,60)};
export const truckeeSd=(x,z)=>x<10||x>210?1e9:near(x,z,TRUCKEE,40)-RW;
export const taylorSd=(x,z)=>x<-190||x>-90||z>0?1e9:near(x,z,TAYLOR,40)-TW;
export const carsonSd=(x,z)=>x<270||z<200?1e9:near(x,z,CARSON,40)-HW;
/* distance to the water that lies at lake level */
export const waterSd=(x,z)=>Math.min(bigSd(x,z),baySd(x,z),fallenSd(x,z),truckeeSd(x,z),taylorSd(x,z));
/* water that lies higher: which one, how far, how high */
export const highWater=(x,z)=>{let d=carsonSd(x,z),y=HOPE.y-2,t=null;for(const q of TARNS){const e=tarnSd(x,z,q);if(e<d){d=e;y=q.y;t=q}}return{d,y,t}};
/* the big swells are only out here */
export const swellK=(x,z)=>1-sm(.62,.96,Math.hypot((x-LAKE.x)/(LAKE.rx+.6*Math.max(LAKE.z-z,0)),Math.max(z-LAKE.z,0)/LAKE.rz));
/* ================= country ================= */
/* the dog beach: sand, shallows a small car can splash through, and the lawn behind */
export const KIVA={x0:-116,x1:24,z1:-62,shelf:9};
export const kivaD=(x,z)=>Math.max(KIVA.x0-x,x-KIVA.x1,z-KIVA.z1,-(z+121+KIVA.shelf)-(noise(x*.03,2)-.5)*0);
/* big trucks: granite, ledges and boulders */
export const RUB={x0:-690,x1:-368,z0:-390,z1:-264,wx1:-500,wz1:-190};
const boxD=(x,z,x0,x1,z0,z1)=>{const a=Math.max(x0-x,x-x1),b=Math.max(z0-z,z-z1);return a>0&&b>0?Math.hypot(a,b):Math.max(a,b)};
export const rubD=(x,z)=>x>RUB.x1+60||z>RUB.wz1+60?99:Math.min(boxD(x,z,RUB.x0-60,RUB.x1,RUB.z0-60,RUB.z1),boxD(x,z,RUB.x0-60,RUB.wx1,RUB.z0-60,RUB.wz1));
/* the lie of the land: lake level at the gate, a long bench of granite, then Cadillac Hill */
export const CAD={x:-612,z:-288,r:122,h:58};
export const rubBase=(x,z)=>8+22*sm(-396,-548,x)+CAD.h*Math.pow(sm(CAD.r,10,Math.hypot(x-CAD.x,(z-CAD.z)*1.12)),.92);
/* the way up: gate, Little Sluice, the bench, one full turn round Cadillac Hill, the top. And the way down the back */
export const CRAWL=[
 curve([[-352,-320],[-380,-326],[-404,-322],[-434,-322],[-462,-320],[-488,-324],[-514,-338],[-546,-356],[-584,-363],[-622,-360],[-652,-340],[-664,-306],[-658,-268],[-636,-240],[-604,-232],[-576,-246],[-562,-274],[-570,-304],[-594,-322],[-620,-318],[-632,-298],[-624,-282],[-612,-288]],3),
 curve([[-612,-288],[-598,-272],[-596,-250],[-588,-226],[-564,-208],[-536,-208],[-520,-226],[-516,-254],[-500,-272],[-486,-288],[-470,-302],[-462,-320]],3)];
export const crawlD=(x,z)=>x>-340||z>-180?99:Math.min(near(x,z,CRAWL[0],40),near(x,z,CRAWL[1],40));
/* whalebacks of polished rock to drive over: centre, heading, half length, half width, height */
export const FINS=[[-520,-352,.5,21,8,7],[-486,-338,.35,24,8,8],[-452,-360,-.2,22,8,7],[-410,-350,.6,20,8,8],[-392,-314,1.3,17,7,6],[-530,-306,1.2,17,8,7],[-470,-300,.1,19,7,6],
 /* up on the hill, bigger */[-560,-330,.5,26,9,9],[-640,-374,.1,28,9,9],[-676,-250,1.5,26,9,9],[-548,-232,.9,26,9,9],[-640,-212,.2,30,10,10],[-590,-344,-.5,20,8,7],[-584,-290,1.1,20,8,7],[-646,-300,1.4,22,7,7],[-526,-280,1.4,20,8,8]];
export const SLUICE={x:-434,z:-322,L:46,H:12},STEPS={x:-500,z:-286,L:36,H:11},BOWL4={x:-420,z:-288,r:12};
export const RUBROCKS=(()=>{const r=rng(91),o=[];for(let k=0;k<4200&&o.length<190;k++){const x=lerp(RUB.x0+18,RUB.x1-12,r()),z=lerp(RUB.z0+16,RUB.wz1-8,r()),s=3.2+r()*3.8;if(rubD(x,z)>-7||noise(x*.03+4,z*.03)<.40||crawlD(x,z)<s+4.2||Math.abs(z-SLUICE.z)<9&&Math.abs(x-SLUICE.x)<34||Math.abs(z-STEPS.z)<8&&Math.abs(x-STEPS.x)<24||Math.hypot(x-BOWL4.x,z-BOWL4.z)<18||Math.hypot(x-CAD.x,z-CAD.z)<17||o.some(q=>Math.hypot(q[0]-x,q[1]-z)<q[2]+s+1.5))continue;o.push([x,z,s,1.3+r()*2])}return o})();
/* mountains: x, z, radius, height, how craggy */
export const PEAKS=[[-272,66,112,134,1],[-318,150,70,86,.9],[-222,8,54,62,.8],[-72,352,78,112,1],[-168,330,84,92,.9],[-262,300,90,84,.8],[506,112,100,156,1],[426,182,62,80,.7],[548,-60,120,122,.8],[214,262,56,70,.7],[184,206,36,40,.6],[232,296,46,58,.7],[-540,-70,80,82,.9],[-520,272,96,104,1],[-398,330,90,96,.9],[-380,-96,46,58,.7],[10,300,44,58,.7],[548,-300,96,84,.6],[-352,54,60,72,.8],
 /* the Crystal Range, along the new west edge */[-640,-60,78,98,.9],[-642,96,78,88,1],[-630,232,88,104,.9],[-616,352,66,66,.7]];
export const TMTN={x:-16,z:8,r:52,h:36};                                                   /* Tahoe Mountain, with home on top */
export const HOME={x:-16,z:10,y:36};
export const ANGORA=curve([[-34,64],[-40,100],[-37,140],[-42,182],[-40,222]],6);              /* the crest of Angora Ridge */
export const LEDGE={x:-52,z:318,h:15};                                                      /* the jump at Upper Angora Lake: straight out, straight down */
/* the frozen lake up in Hope Valley, always solid */
export const ICE={x:462,z:306,rx:40,rz:17};
export const iceD=(x,z)=>ell(x,z,ICE,1+.06*Math.sin(Math.atan2(z-ICE.z,x-ICE.x)*3));
export const hopeK=(x,z)=>sm(HOPE.x0-14,HOPE.x0+22,x)*sm(HOPE.z0-26,HOPE.z0+14,z+(noise(x*.02,5)-.5)*20);
/* bowls ridden from the inside: x, z, radius, depth, floor, way in, snow or stone, way out */
export const BOWLS=[[352,232,24,11,25,1.6,1,-1.4],[520,300,22,10,25,.2,1,2.6],[-400,60,22,10.5,33,2.6,0,-.6],[-440,-30,19,9.5,33,.4,0,3.0]];
export const bowlD=(x,z)=>{let d=99;for(const b of BOWLS)d=Math.min(d,Math.hypot(x-b[0],z-b[1])-b[2]);return d};
/* granite whose skirt curls up like a quarter pipe all the way round. x, z, reach, height */
export const WAVES=[[36,20,13,8],[176,112,12,7.5],[186,18,13,8],[14,250,13,8],[296,-140,12,7.5],[286,-60,14,8.5],[-186,-86,12,7.5],[-196,214,13,8],[-420,102,14,9],[-498,60,14,9],[-352,246,13,8],[398,212,13,8.5],[330,250,13,8.5],[486,216,14,9],[-512,-366,13,8],[-380,-372,13,8],[112,268,12,7.5],[342,-86,12,7.5]];
/* ================= roads: x, z, height. The first is a closed loop ================= */
export const ROADS=[
 {n:'loop',p:curve([[84,-52,3],[120,-53,3],[146,-52,3],[188,-52,3],[230,-66,4],[280,-88,4],[330,-106,4],[372,-118,5],[384,-92,8],[356,-60,9],[318,-28,9],[280,-2,9],[246,28,9],[222,64,8],[200,104,7],[172,142,5],[140,164,3],[106,170,3],[66,170,3],[36,152,4],[26,120,5],[34,84,4],[44,46,3],[52,6,3],[60,-30,3],[84,-52,3]],5)},
 {n:'emerald',p:curve([[84,-52,3],[40,-50,3],[-10,-51,3],[-60,-50,3],[-96,-50,3],[-112,-50,3],[-154,-50,3],[-182,-60,5],[-204,-90,8],[-226,-124,16],[-258,-146,27],[-296,-160,33],[-340,-154,34],[-384,-144,33],[-424,-142,31],[-462,-156,27],[-480,-186,23],[-468,-218,23],[-430,-242,24],[-384,-254,22],[-346,-272,14],[-340,-310,8],[-348,-346,6],[-346,-382,6]],5)},
 {n:'luther',p:curve([[106,170,3],[126,204,4],[134,246,4],[136,290,6],[152,326,14],[188,344,24],[230,346,29],[276,336,27],[330,336,26],[390,344,26],[450,340,26],[506,348,26],[548,350,26]],5)},
 {n:'fallen',p:curve([[-60,-50,3],[-66,-24,4],[-74,14,4],[-78,60,4],[-77,110,4],[-80,160,4],[-88,196,4],[-110,214,5],[-140,220,6]],5)},
 {n:'mountain',p:curve([[44,46,3],[26,44,7],[10,52,13],[-8,50,19],[-20,40,24],[-6,30,28],[8,22,32],[4,8,35],[-8,4,36]],4)},
 {n:'angora',p:curve([[-8,50,19],[-24,58,25],[-34,76,32],[-40,104,38],[-37,140,40],[-42,182,41],[-39,216,40],[-30,240,37]],4)},
 {n:'east',p:curve([[372,-118,5],[398,-142,6],[430,-172,8],[452,-212,9],[462,-256,9],[458,-300,8],[468,-346,9],[464,-382,9]],5)},
 {n:'corral',p:curve([[222,64,8],[252,70,13],[272,92,20],[262,124,29],[284,146,40],[322,146,50],[356,156,58]],4)},
];
/* the height a road wants where it passes: distance, height */
export const roadAt=(x,z,m=24)=>{let d=m,h=0;for(const r of ROADS)for(const q of runs(r.p)){const b=q.bb;if(x<b[0]-d||x>b[1]+d||z<b[2]-d||z>b[3]+d)continue;for(let i=1;i<q.length;i++){const a=q[i-1],c=q[i],dx=c[0]-a[0],dz=c[1]-a[1],t=clamp(((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz||1),0,1),e=Math.hypot(x-a[0]-dx*t,z-a[1]-dz*t);if(e<d){d=e;h=lerp(a[2],c[2],t)}}}return[d,h]};
export const roadDist=(x,z)=>roadAt(x,z,60)[0];
/* bridges and piers */
export const DECKS=[
 {n:'Truckee Bridge',k:'road',a:[146,-52],b:[188,-52],hw:5,H:7.4,ramp:15,span:12},
 {n:'Meyers Bridge',k:'road',a:[106,170],b:[66,170],hw:5,H:7.4,ramp:14,span:12},
 {n:'Taylor Creek Bridge',k:'road',a:[-112,-50],b:[-154,-50],hw:5,H:7.4,ramp:15,span:12},
 {n:'Meadow Bridge',k:'wood',a:[78,76],b:[142,76],hw:2.4,H:7,ramp:20,span:26},
 {n:'Marsh Bridge',k:'wood',a:[128,-84],b:[186,-84],hw:2.4,H:7,ramp:17,span:20},
 {n:'Carson Bridge',k:'wood',a:[420,232],b:[420,284],hw:2.8,H:HOPE.y+7,ramp:14,span:18,y0:HOPE.y-2},
 {n:'Camp Richardson Pier',k:'pier',a:[46,-114],b:[46,-164],hw:3,H:2.3,ramp:9},
 {n:'Vikingsholm Pier',k:'pier',a:[-440,-172],b:[-409,-184],hw:2.6,H:2.3,ramp:7},
 {n:'Zephyr Cove Pier',k:'pier',a:[438,-290],b:[394,-290],hw:3,H:2.3,ramp:9},
];
export const deckU=(d,x,z)=>{const dx=d.b[0]-d.a[0],dz=d.b[1]-d.a[1],L=Math.hypot(dx,dz);return[((x-d.a[0])*dx+(z-d.a[1])*dz)/L,((x-d.a[0])*-dz+(z-d.a[1])*dx)/L,L]};
/* where the paddle wheeler ties up: past the end of each pier, side on to it */
export const DOCKS=DECKS.filter(d=>d.k==='pier').map(d=>{const L=Math.hypot(d.b[0]-d.a[0],d.b[1]-d.a[1]),ux=(d.b[0]-d.a[0])/L,uz=(d.b[1]-d.a[1])/L;return{n:d.n,deck:d,ux,uz,ex:d.b[0],ez:d.b[1],x:d.b[0]+ux*4.4,z:d.b[1]+uz*4.4,yaw:Math.atan2(-uz,ux)+(d.n[0]==='V'?0:0)}});
/* ================= trails ================= */
export const TRAILS=[
 /* Corral: big berms and a jump on every straight */
 {n:'corral',flow:1,p:curve([[356,156],[338,132],[352,112],[384,112],[398,94],[376,78],[338,86],[316,74],[330,54],[368,52],[380,34],[354,20],[318,34],[294,22],[306,2],[338,-6],[332,-24],[300,-22],[262,2],[240,20]],3)},
 {n:'sidewinder',flow:1,p:curve([[356,156],[398,150],[428,130],[424,104],[436,78],[418,58],[424,34],[404,14],[412,-10],[386,-28],[356,-60]],3)},
 {n:'connector',p:curve([[322,146],[300,122],[284,100],[296,74],[280,52],[262,36],[246,28]],3)},
 /* Tahoe Mountain */
 {n:'tm1',flow:1,p:curve([[-8,4],[-30,4],[-46,20],[-40,38],[-54,46],[-60,28],[-52,4],[-58,-16],[-40,-26],[-18,-20],[-4,-32],[20,-30],[36,-16],[52,6]],3)},
 {n:'tm2',flow:1,p:curve([[4,8],[20,2],[30,-10],[18,-18],[2,-12],[-12,-24],[-34,-14],[-44,-34],[-60,-38],[-66,-24]],3)},
 {n:'tm3',p:curve([[-8,50],[8,64],[26,62],[20,80],[4,84],[-6,100],[10,112],[26,120]],3)},
 /* Angora: the crest, and down both sides */
 {n:'ridge',p:curve([[-24,58],[-28,82],[-34,110],[-31,140],[-36,176],[-33,206],[-26,236]],3)},
 {n:'burn',flow:1,p:curve([[-37,140],[-20,148],[-12,134],[2,140],[0,158],[-14,168],[-8,184],[10,180],[18,164],[36,152]],3)},
 {n:'leaf',p:curve([[-42,182],[-54,174],[-60,186],[-70,178],[-80,160]],3)},
 {n:'angoralakes',p:curve([[-30,240],[-24,256],[-26,276],[-28,300],[-30,322],[-40,334],[-52,330]],3)},
 /* Washoe Meadows and the marsh */
 {n:'washoe',p:curve([[44,46],[60,60],[78,76],[142,76],[158,92],[150,116],[128,124],[124,150],[140,164]],3)},
 {n:'washoe2',p:curve([[36,152],[52,136],[70,128],[72,104],[60,84],[60,60]],3)},
 {n:'marsh',p:curve([[84,-52],[96,-74],[128,-84],[186,-84],[212,-94],[230,-66]],3)},
 {n:'christmas',p:curve([[66,170],[44,186],[34,214],[40,250],[32,288],[44,322],[40,356],[52,380]],3)},
 /* round Fallen Leaf and up Glen Alpine to Aloha */
 {n:'fallenwest',p:curve([[-154,-50],[-164,-24],[-180,10],[-184,60],[-186,110],[-184,160],[-176,200],[-140,220]],3)},
 {n:'glen',p:curve([[-140,220],[-176,238],[-212,232],[-250,222],[-290,226],[-330,214],[-362,196],[-388,186],[-398,160],[-392,126],[-410,82],[-436,70]],3)},
 {n:'velma',p:curve([[-462,-156],[-490,-126],[-494,-96],[-470,-66],[-462,-36],[-452,0],[-456,36],[-436,70],[-470,92],[-520,110],[-530,150],[-516,196],[-460,206],[-410,200],[-388,186]],3)},
 {n:'tallac2',p:curve([[-184,160],[-192,142],[-206,126],[-222,120],[-236,106]],3)},
 {n:'tallac',p:curve([[-204,-90],[-214,-56],[-206,-26],[-226,-8],[-236,20],[-262,24],[-292,10],[-306,36],[-300,60],[-280,62]],3)},
 /* the snow country */
 {n:'hope1',p:curve([[276,336],[262,310],[270,270],[300,250],[330,226],[372,222],[420,232],[420,284],[404,312],[390,344]],3)},
 {n:'hope2',p:curve([[420,232],[456,228],[500,224],[530,240],[540,290],[528,330],[506,348]],3)},
 {n:'freel',p:curve([[456,228],[452,204],[474,190],[500,186],[522,170],[508,150]],3)},
 {n:'rockbound',p:curve([[-462,-36],[-496,-26],[-530,-8],[-548,20],[-550,56],[-572,74],[-590,96],[-586,130],[-560,148],[-530,150]],3)},
 {n:'eagle',p:curve([[-462,-156],[-470,-172],[-452,-176],[-440,-172]],3)},
];
export const trailD=(x,z)=>{let d=99;for(const t of TRAILS)d=Math.min(d,near(x,z,t.p,40));return d};
/* natural humps to jump from any side: x, z, reach, height. Some by hand, the rest strung along the trails */
export const HUMPS=[[-82,-95,8,2.2],[-48,-78,8,2.4],[-26,-97,8,2.2],[-12,-104,7,2],[-56,-100,7,1.8],
 [310,316,10,3.4],[352,312,10,3.4],[372,300,9,3],[500,268,9,3],[528,268,10,3.4],[380,206,10,3.6],[300,218,10,3.4],[456,280,9,3],[420,316,10,3.4],
 [-60,-6,9,3],[206,-20,9,3],[100,30,9,2.8],[60,110,9,2.8],[96,240,9,3],[230,-40,9,3],[-300,-120,9,3],[-460,196,9,3],[-420,170,9,3]];
{const r=rng(12);for(const t of TRAILS){if(['eagle','angoralakes','tallac','leaf','marsh'].includes(t.n))continue;const gap=t.flow?26:42;let run=16+r()*12,w=0;for(let i=3;i<t.p.length-3;i++){const a=t.p[i-1],b=t.p[i],c=t.p[i-3],e=t.p[i+3];w+=Math.hypot(b[0]-a[0],b[1]-a[1]);if(w<run)continue;const[x,z]=b;
  /* on the straights, never in a bend */
  const t0=Math.atan2(b[1]-c[1],b[0]-c[0]),t1=Math.atan2(e[1]-b[1],e[0]-b[0]);if(Math.abs(Math.atan2(Math.sin(t1-t0),Math.cos(t1-t0)))>.55)continue;
  if(roadDist(x,z)<17||waterSd(x,z)<16||highWater(x,z).d<16||bowlD(x,z)<12||kivaD(x,z)<6||rubD(x,z)<6||DECKS.some(d=>segD(x,z,d.a,d.b)<14)||WAVES.some(q=>Math.hypot(q[0]-x,q[1]-z)<q[2]+10)||HUMPS.some(q=>Math.hypot(q[0]-x,q[1]-z)<20)||Math.hypot(x-HOME.x,z-HOME.z)<26||TRAILS.some(o=>o!==t&&near(x,z,o.p,14)<9))continue;
  HUMPS.push([+x.toFixed(1),+z.toFixed(1),t.flow?7.5+r():9+r()*1.5,t.flow?2.2+r()*.7:2.6+r()*.9]);w=0;run=gap+r()*14}}}
export const waveD=(x,z)=>{let d=99;for(const w of WAVES)d=Math.min(d,Math.hypot(x-w[0],z-w[1])-w[2]);return d};
export const humpD=(x,z)=>{let d=99;for(const w of HUMPS)d=Math.min(d,Math.hypot(x-w[0],z-w[1])-w[2]);return d};
export const pipeD=(x,z)=>{let d=waveD(x,z);for(const b of BOWLS){const q=Math.hypot(x-b[0],z-b[1]);if(q>b[2]*.5)d=Math.min(d,q-b[2])}return d};
/* the edge of the world curls up into a quarter pipe wherever it is dry: how far in from the edge, and which way is out */
export const RIM={foot:36,lip:13,H:15};
export const rimAt=(x,z)=>{const a=x-X0,b=X1-x,c=z-Z0,d=Z1-z,m=Math.min(a,b,c,d);return m===a?[a,-1,0]:m===b?[b,1,0]:m===d?[d,0,1]:[c,0,-1]};
/* places you get off and walk: x, z, reach */
export const WALKS=[[HOME.x-1,HOME.z-1,8],[LEDGE.x,LEDGE.z+8,16],[-452,-176,13],[-280,62,16],[-168,232,10],[FANN.x,FANN.z,14]];
/* parachute targets */
export const TARGET={x:-196,z:128},TARGET2={x:108,z:44};
/* home, cabins, village: x, z, width, depth, height, colour, roof */
export const CABINS=[[-28,16,8,7,5,0x7a4a35],[30,-90,9,7,5,0x8a5438],[58,-82,8,7,5,0x3f6f5a],[36,-70,8,6,4.6,0x9c4f3a],[70,-98,9,7,5,0xb8713f],
 [-64,152,7,6,4.4,0x7a4a35],[-64,112,7,6,4.4,0x3f6f5a],[-64,30,7,6,4.4,0x8a5438],[-152,232,9,7,5,0x7a4a35],
 [122,186,8,7,5,0xb8713f],[116,214,7,7,4.6,0x3f6f5a],[150,232,8,7,5,0x8a5438],[152,262,7,7,4.6,0x9c4f3a],[20,176,8,7,5,0x3f6f5a],
 [218,-88,9,8,5.4,0xb8713f],[248,-100,8,8,5,0x3f6f8a],[262,-66,9,7,5,0xc98a4a],[238,-40,8,7,5,0x9c4f3a],[296,-112,9,8,5.6,0x7a4a35],[268,-26,8,7,5,0x3f6f5a],[196,-76,8,7,5,0x8a5438],
 [470,-280,9,7,5,0x7a4a35],[476,-310,8,7,5,0x3f6f5a],[-24,274,7,6,4.4,0x7a4a35],[292,356,10,8,5.4,0x7a4a35],[-416,-170,12,8,6,0x5f4a42]];
export const TOWERS=[[408,-112,17,14,44,0xc9b7a4],[430,-134,14,17,56,0x9fb0ba],[414,-82,16,12,34,0xb58a72],[440,-104,12,12,40,0xd8c9ae]];
/* ================= places on the map ================= */
const E=-1.5708,We=1.5708;
export const SPOTS=[
 {n:'Tahoe Mountain',l:[24,-2],s:'Home, and berms off the back porch',x:-12,z:1,yaw:.6,k:'home'},
 {n:'Kiva Beach',l:[-26,4],s:'RC car versus the pup',x:-22,z:-92,yaw:We,k:'kiva'},
 {n:'Paddle Wheeler',l:[34,-4],s:'Camp Richardson pier',x:46,z:-130,yaw:0,k:'pier'},
 {n:'Emerald Bay',l:[0,-2],s:'Foil round the island',x:-346,z:-212,yaw:We,k:'bay'},
 {n:'The Rubicon',l:[36,0],s:'The gate. It climbs 80 metres from here',x:-392,z:-324,yaw:We,k:'rub'},
 {n:'Cadillac Hill',l:[-4,-2],s:'The top of the Rubicon',x:-612,z:-288,yaw:-2.2,k:'rub'},
 {n:'Fallen Leaf Lake',l:[-6,76],s:'Glass, with Tallac over it',x:-128,z:44,yaw:3.14,k:'leaf'},
 {n:'Angora Ridge',l:[74,22],s:'The crest, and down either side',x:-33,z:112,yaw:3.1,k:'ridge'},
 {n:'Angora Lakes',l:[-86,6],s:'Leap off the granite',x:-34,z:326,yaw:We,k:'ang'},
 {n:'Mount Tallac',l:[-60,-30],s:'Climb it, then fly',x:-226,z:116,yaw:.72,k:'tallac'},
 {n:'Lake Aloha',l:[-24,40],s:'A maze of stone and water',x:-404,z:166,yaw:We,k:'aloha'},
 {n:'Upper Truckee',l:[-2,14],s:'Every bend of the river',x:88,z:334,yaw:.1,k:'river'},
 {n:'Corral Trail',l:[-6,-6],s:'Berms and jumps to the bottom',x:352,z:151,yaw:.55,k:'corral'},
 {n:'Hope Valley',l:[0,38],s:'Snowmobiles all year',x:318,z:324,yaw:-.6,k:'hope'},
 {n:'Big Water',l:[0,0],s:'Swells and cross waves',x:120,z:-262,yaw:.6,k:'big'},
 {n:'Zephyr Cove',l:[-6,-4],s:'East shore pier',x:422,z:-290,yaw:We,k:'pier'},
];
/* the RC car's playground, and the pup's */
export const meadowAt=(x,z,m=0)=>kivaD(x,z)<m?KIVA:null;
export const inLake=(x,z)=>z<-100&&bigSd(x,z)<0;
export const inBay=(x,z)=>baySd(x,z)<4;
/* wide quarter pipes along the rim of the RC ground */
export const RCP=pipes([{a:[-66,-81],b:[-114,-81]},{a:[14,-81],b:[-30,-81]},{a:[2,-76],b:[2,-106],side:-1,top:5},{a:[-98,-80],b:[-98,-106],top:5}]);
