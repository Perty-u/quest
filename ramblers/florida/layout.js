/* Ramblers Florida: where everything is. Used by the game and by tools/bake.mjs.
   +x is east, -z is north, one unit is about a metre. The real state squeezed hard: the Gulf beaches and Tampa Bay in the west, the
   theme parks in the middle, the Space Coast and its surf in the east, the Everglades in the south, a neon strip in the south east, the Keys off the bottom.
   All water lies at 0. The sea runs on past every edge of the map. */
import{pipes}from'../../shared/pipes.js';
export const X0=-585,Z0=-429,CELL=2.6,NX=450,NZ=330,X1=X0+NX*CELL,Z1=Z0+NZ*CELL;
export const TX=10,TZ=10,TCX=NX/TX,TCZ=NZ/TZ;
export const SUN=(()=>{const v=[.50,.76,.44],l=Math.hypot(...v);return v.map(a=>a/l)})();
export const FLOOR=3;
export const clamp=(v,a,b)=>v<a?a:v>b?b:v,lerp=(a,b,t)=>a+(b-a)*t,sm=(a,b,v)=>{const t=clamp((v-a)/(b-a),0,1);return t*t*(3-2*t)};
export const hash=(x,z)=>{let n=(x|0)*374761393+(z|0)*668265263;n=(n^(n>>>13))*1274126177;n=n^(n>>>16);return(n>>>0)/4294967296};
export function noise(x,z){const i=Math.floor(x),j=Math.floor(z),f=x-i,g=z-j,u=f*f*(3-2*f),v=g*g*(3-2*g);return lerp(lerp(hash(i,j),hash(i+1,j),u),lerp(hash(i,j+1),hash(i+1,j+1),u),v)}
export const fbm=(x,z)=>noise(x,z)*.55+noise(x*2.1+7,z*2.1)*.27+noise(x*4.3,z*4.3+3)*.18;
export function rng(a){return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
export const segD=(px,pz,a,b)=>{const dx=b[0]-a[0],dz=b[1]-a[1],t=clamp(((px-a[0])*dx+(pz-a[1])*dz)/(dx*dx+dz*dz||1),0,1);return Math.hypot(px-a[0]-dx*t,pz-a[1]-dz*t)};
export const lineD=(x,z,p)=>{let d=1e9;for(let i=1;i<p.length;i++)d=Math.min(d,segD(x,z,p[i-1],p[i]));return d};
export function curve(p,step=4){const out=[],m=p[0].length;for(let i=0;i<p.length-1;i++){const a=p[Math.max(0,i-1)],b=p[i],c=p[i+1],d=p[Math.min(p.length-1,i+2)],n=Math.max(1,Math.ceil(Math.hypot(c[0]-b[0],c[1]-b[1])/step));
  for(let k=0;k<n;k++){const t=k/n,t2=t*t,t3=t2*t,q=[];for(let j=0;j<m;j++)q.push(j<2?.5*(2*b[j]+(c[j]-a[j])*t+(2*a[j]-5*b[j]+4*c[j]-d[j])*t2+(3*b[j]-a[j]-3*c[j]+d[j])*t3):lerp(b[j],c[j],t*t*(3-2*t)));out.push(q)}}out.push(p[p.length-1].slice());return out}
const box=p=>{let a=1e9,b=-1e9,c=1e9,d=-1e9;for(const q of p){a=Math.min(a,q[0]);b=Math.max(b,q[0]);c=Math.min(c,q[1]);d=Math.max(d,q[1])}return[a,b,c,d]};
const runs=p=>p.rr||(p.rr=(()=>{const o=[];for(let i=0;i<p.length-1;i+=12){const q=p.slice(i,i+13);q.bb=box(q);o.push(q)}return o})());
export const near=(x,z,p,m)=>{let d=1e9;for(const q of runs(p)){const b=q.bb,k=Math.min(m,d);if(x<b[0]-k||x>b[1]+k||z<b[2]-k||z>b[3]+k)continue;d=Math.min(d,lineD(x,z,q))}return d};
const boxD=(x,z,x0,x1,z0,z1)=>{const a=Math.max(x0-x,x-x1),b=Math.max(z0-z,z-z1);return a>0&&b>0?Math.hypot(a,b):Math.max(a,b)};
export{boxD};

/* ================= the shape of the land ================= */
/* the mainland, clockwise from the north west */
export const COAST=curve([[-432,-392],[-300,-398],[-100,-396],[100,-398],[300,-396],[440,-396],[484,-388],[494,-350],[492,-290],[508,-250],[536,-214],[546,-186],[526,-156],[504,-128],[500,-90],[500,-40],[500,20],[500,80],[498,130],[486,166],[466,196],[462,240],[462,290],[446,326],[410,344],[340,350],[270,356],[200,346],[130,354],[70,346],[24,322],[-6,290],[-36,256],[-74,232],[-120,212],[-168,196],[-204,184],[-222,166],[-212,142],[-186,112],[-166,80],[-148,40],[-126,4],[-108,-24],[-106,-60],[-122,-88],[-146,-104],[-168,-128],[-198,-136],[-226,-122],[-246,-92],[-254,-50],[-252,-6],[-262,34],[-284,62],[-312,66],[-334,44],[-346,0],[-350,-60],[-352,-120],[-360,-180],[-376,-240],[-398,-300],[-424,-350],[-432,-392]],14);
/* barrier islands, as fat lines: points, half width */
export const STRIPS=[
 {n:'gulf',w:26,p:[[-428,-236],[-430,-160],[-431,-90],[-430,-20],[-422,34]]},
 {n:'fort',w:33,p:[[-408,124],[-326,122]]},
 {n:'strip',w:25,p:[[510,206],[512,260],[511,340]]},
];
/* the Keys: x, z, radius */
export const KEYS=[[418,374,15],[366,391,17],[310,399,16],[254,405,17],[192,404,21]];
/* small green islands: the Ten Thousand Islands, a few in the bay */
export const ISLES=[[-172,22,9],[-196,58,8],[-66,276,10],[-40,304,12],[-14,338,11],[20,366,12],[62,376,10],[102,380,9],[-86,262,8],[438,282,0],[-196,-66,8],[-366,-60,0]].filter(q=>q[2]);
/* lakes, springs and old mine pits: x, z, rx, rz */
export const LAKES=[
 {n:'Lake Okeechobee',x:262,z:146,rx:66,rz:36},{n:'Crystal Springs',x:-92,z:-312,rx:27,rz:19,clear:1},{n:'Park Lake',x:112,z:-122,rx:17,rz:12},
 {n:'Mine Pit',x:-34,z:112,rx:19,rz:12,clear:1},{n:'Blue Sink',x:32,z:158,rx:13,rz:10,clear:1},{n:'Lake Eola',x:200,z:-22,rx:13,rz:9},{n:'Banana River',x:426,z:-202,rx:15,rz:66},
 {n:'Alligator Hole',x:268,z:-100,rx:12,rz:9}];
/* the spring run down to the Gulf, the Hillsborough through Tampa */
export const RUN=curve([[-92,-312],[-126,-318],[-150,-334],[-180,-330],[-204,-312],[-232,-316],[-252,-338],[-282,-344],[-306,-326],[-332,-326],[-352,-344],[-384,-346],[-430,-338]],4),RUNW=6.5;
export const HILLS=curve([[-112,-82],[-90,-92],[-76,-112],[-78,-136],[-60,-156],[-36,-160],[-20,-178],[-28,-202],[-48,-216],[-52,-236]],4),HW=6.5;
const ell=(x,z,o,w=1)=>(Math.hypot((x-o.x)/o.rx,(z-o.z)/o.rz)/w-1)*Math.min(o.rx,o.rz);
const wob=(x,z,o)=>{const a=Math.atan2(z-o.z,x-o.x);return 1+.07*Math.sin(a*3+o.x)+.05*Math.sin(a*5+o.z)};
export const lakeD=(x,z,o)=>Math.abs(x-o.x)>o.rx*1.3+60||Math.abs(z-o.z)>o.rz*1.3+60?1e9:ell(x,z,o,wob(x,z,o));
export const lakesSd=(x,z)=>{let d=1e9;for(const o of LAKES)d=Math.min(d,lakeD(x,z,o));return d};
export const runSd=(x,z)=>z>-270?1e9:near(x,z,RUN,50)-RUNW;
export const hillsSd=(x,z)=>near(x,z,HILLS,50)-HW;

const inPoly=(x,z,P)=>{let k=0;for(let i=1;i<P.length;i++){const a=P[i-1],b=P[i];if((a[1]>z)!==(b[1]>z)&&x<a[0]+(z-a[1])/(b[1]-a[1])*(b[0]-a[0]))k^=1}return k};
/* how far out to sea: positive offshore, negative inland */
export function seaSd(x,z){let d=near(x,z,COAST,90);d=Math.min(d,90);let l=inPoly(x,z,COAST)?-d:d;for(const s of STRIPS)l=Math.min(l,lineD(x,z,s.p)-s.w);for(const k of KEYS)l=Math.min(l,(Math.hypot((x-k[0])*.62,z-k[1])-k[2])*1);for(const k of ISLES)l=Math.min(l,Math.hypot(x-k[0],z-k[1])-k[2]);
 /* the coast is ragged, except along the surf beaches */
 const calm=x<-440||x>488&&z>-130&&z<190;return l+(calm?0:(noise(x*.06,z*.06)-.5)*7)}
/* negative in the water, positive on land, any water */
export const waterSd0=(x,z)=>Math.min(-seaSd(x,z),lakesSd(x,z),runSd(x,z),hillsSd(x,z));
/* the same from a grid worked out once, quick enough to ask any time */
let WG=null;const GC=5.2,GW=Math.round((X1-X0)/GC)+1,GH=Math.round((Z1-Z0)/GC)+1;
export function waterSd(x,z){if(!WG){WG=new Float32Array(GW*GH);for(let j=0;j<GH;j++)for(let i=0;i<GW;i++)WG[j*GW+i]=clamp(waterSd0(X0+i*GC,Z0+j*GC),-90,90)}
 if(x<X0||x>X1||z<Z0||z>Z1)return -90;const u=clamp((x-X0)/GC,0,GW-1.001),v=clamp((z-Z0)/GC,0,GH-1.001),i=u|0,j=v|0,f=u-i,g=v-j,a=j*GW+i;return lerp(lerp(WG[a],WG[a+1],f),lerp(WG[a+GW],WG[a+GW+1],f),g)}
/* ================= the surf ================= */
/* two breaks: which way is out (+1 east), where the sand starts, how far up and down the coast, how big */
export const BREAKS={east:{dir:1,x:500,z0:-96,z1:138,k:1},gulf:{dir:-1,x:-455,z0:-214,z1:18,k:.66}};
/* 1 where the open sea swells, 0 in the bays and rivers */
export const openK=(x,z)=>Math.max(sm(-478,-540,x),sm(528,575,x)*(1-sm(180,230,z)*.7),sm(414,440,z)*.6,sm(-404,-424,z)*.5,.16*sm(-20,-60,seaIn(x,z)));
const seaIn=(x,z)=>x>-256&&x<-110&&z>-130&&z<170?waterSd(x,z):0;
export const inLake=()=>true;
/* ================= country ================= */
/* the river of grass: airboats only */
export const GLADE={x0:44,x1:418,z0:222,z1:336};
export const gladeD=(x,z)=>x<0||x>460||z<180?99:boxD(x,z,GLADE.x0+46,GLADE.x1-40,GLADE.z0+44,GLADE.z1-34)-38+(noise(x*.022,z*.022)-.5)*22+(noise(x*.06,z*.06)-.5)*9;
/* open channels through the sawgrass */
export const RAMPW=3.2,RAMPL=8,RAMPY=3,RAMPS=[[190,262,1.35],[292,262,1.45],[352,296,1.57],[132,306,2.3],[232,318,1.57],[64,296,.2],
 [110,424,1.57],[210,446,1.57],[322,452,1.57],[-545,-60,0],[-545,70,0],[-534,190,.6]];
export const rampH=(x,z)=>{for(const[a,b,y]of RAMPS){const dx=x-a,dz=z-b;if(Math.abs(dx)>12||Math.abs(dz)>12)continue;const u=-Math.sin(y)*dx-Math.cos(y)*dz,v=Math.cos(y)*dx-Math.sin(y)*dz;if(Math.abs(u)<RAMPL&&Math.abs(v)<RAMPW)return RAMPY*(1-Math.abs(u)/RAMPL)}return 0};
export const CHAN=[
 curve([[226,226],[214,246],[178,254],[140,246],[104,254],[82,280],[96,308],[134,320],[170,306],[196,282],[214,246]],5),
 curve([[214,246],[246,262],[286,252],[322,240],[362,250],[388,276],[374,310],[334,322],[296,308],[268,284],[246,262]],5),
 curve([[170,306],[206,326],[250,322],[296,308]],5),curve([[96,308],[84,330],[70,352]],5),curve([[334,322],[340,344],[340,360]],5)];
export const chanD=(x,z)=>{let d=99;for(const c of CHAN)d=Math.min(d,near(x,z,c,40));return d};
/* hammocks: islands of trees standing a metre or two above the wet */
export const HAMM=(()=>{const r=rng(17),o=[[152,280,17],[318,282,18],[250,292,13],[122,280,11]];for(let k=0;k<900&&o.length<22;k++){const x=lerp(52,412,r()),z=lerp(230,334,r()),q=6+r()*8;if(chanD(x,z)<q+5||RAMPS.some(p=>Math.hypot(p[0]-x,p[1]-z)<q+16)||o.some(h=>Math.hypot(h[0]-x,h[1]-z)<h[2]+q+7))continue;o.push([+x.toFixed(1),+z.toFixed(1),+q.toFixed(1)])}return o})();
export const hammD=(x,z)=>{let d=99;for(const h of HAMM)d=Math.min(d,Math.hypot(x-h[0],z-h[1])*(.86+.3*noise(x*.12,z*.12))-h[2]);return d};
/* the old phosphate mine east of the bay: spoil piles, which is as close to mountains as it gets */
export const PHOS={x0:-94,x1:66,z0:44,z1:190};
export const phosD=(x,z)=>boxD(x,z,PHOS.x0,PHOS.x1,PHOS.z0,PHOS.z1);
export const PILES=[[-62,78,26,24],[-14,70,28,31],[34,86,28,27],[-66,140,30,30],[-10,150,27,24],[44,126,24,22],[-36,176,22,18],[12,112,19,20]];
/* Mount Trashmore: an old landfill, grassed over, and the best view in the south */
export const TRASH={x:372,z:148,r:44,h:38};
/* the mud park */
export const MUD={x0:262,x1:398,z0:-62,z1:52};
export const mudD=(x,z)=>boxD(x,z,MUD.x0+26,MUD.x1-26,MUD.z0+26,MUD.z1-26)-25+(noise(x*.035,z*.035)-.5)*14;
export const PITS=[[300,-22,17,.5],[352,14,19,1.5],[366,-36,13,.2],[292,26,12,1.0]];                /* wallows: x, z, reach, turn */
export const JUMPS=[[328,-40,.2,13,6,5],[326,-6,1.3,14,6,6],[378,-10,0,12,6,5],[318,34,-.4,15,6,6],[280,2,1.4,13,6,5],[346,-56,1.5,10,5,4],[386,36,.7,12,6,5]];   /* dirt tabletops: x, z, heading, half length, half width, height */
export const CRUSH={x:338,z:36,n:6};
/* the theme park */
export const PARK={x0:12,x1:198,z0:-218,z1:-76};
export const parkD=(x,z)=>boxD(x,z,PARK.x0,PARK.x1,PARK.z0,PARK.z1);
/* the launch pad, and the speedway up by the beach that lets you drive on it */
export const ROCKET={x:512,z:-196};
export const SPEED={x:352,z:-328,L:44,r:27,w:13,bank:7.5};
export const speedU=(x,z)=>{const s=SPEED,qx=x-s.x,u=clamp(qx,-s.L,s.L);return Math.hypot(qx-u,z-s.z)-s.r};          /* 0 at the inside line, w at the wall */
export const beachDrive=(x,z)=>x>462&&z<-268&&z>-392;
/* the dog beach at the old fort: RC cars, and the only pups */
export const KIVA={x0:-424,x1:-312,z0:99,z1:148};
export const kivaD=(x,z)=>boxD(x,z,KIVA.x0,KIVA.x1,KIVA.z0,KIVA.z1);
export const meadowAt=(x,z,m=0)=>kivaD(x,z)<m?KIVA:null;
export const RCP=pipes([{a:[-352,108],b:[-392,108],side:-1,R:8,H:4.6,top:3,back:4},{a:[-392,136],b:[-352,136],side:-1,R:8,H:4.6,top:3,back:4},{a:[-326,132],b:[-326,112],side:-1,R:7,H:4.2,top:3,back:3}].map(q=>({...q})));
/* concrete bowls, ridden from the inside: x, z, radius, depth, floor, way in, sandy, way out */
export const BOWLS=[[-318,-150,17,8.5,3,0,0,3.1],[-40,-22,15,8,3,.9,0,-2.2],[454,24,15,8,3,1.57,0,-1.57]];
export const bowlD=(x,z)=>{let d=99;for(const b of BOWLS)d=Math.min(d,Math.hypot(x-b[0],z-b[1])-b[2]);return d};
/* packed sand and clay that curls up like a quarter pipe all the way round: x, z, reach, height */
export const WAVES=[[-78,108,12,7.5],[56,60,12,7.5],[6,184,12,7],[-441,-116,9,6],[-441,-58,9,6],[454,-76,12,7],[454,88,12,7],[-190,-222,13,7.5],[-250,-218,12,7],[60,-300,13,8],[180,-310,13,8],[250,-330,12,7.5],[-12,-330,12,7],[250,60,13,8],[160,40,13,8],[190,110,13,8],[110,120,12,7.5],[-100,150,11,7],[326,96,12,7.5],[452,150,12,7],[-300,-300,13,7.5]];
export const waveD=(x,z)=>{let d=99;for(const w of WAVES)d=Math.min(d,Math.hypot(x-w[0],z-w[1])-w[2]);return d};
/* ================= roads: x, z, height. The first is a closed loop round the state ================= */
export const ROADS=[
 {n:'loop',p:curve([[-280,-46,3],[-262,-41,3],[-244,-40,3],[-168,-40,3],[-90,-40,3],[-62,-40,3],[-24,-46,3],[0,-58,3],[30,-62,3],[70,-62,3],[120,-61,3],[170,-62,3],[202,-70,3],[214,-96,3],[214,-140,3],[214,-190,3],[222,-228,3],[250,-248,3],[300,-256,3],[350,-256,3],[388,-246,3],[402,-236,3],[426,-236,3],[454,-236,3],[474,-228,3],[482,-204,3],[480,-160,3],[476,-118,3],[474,-60,3],[474,0,3],[474,60,3],[474,112,3],[462,150,3],[440,180,3],[404,194,4],[340,198,3],[280,202,3],[222,200,3],[160,202,3],[100,206,3],[40,208,3],[-10,208,3],[-60,204,3],[-104,190,3],[-148,176,3],[-180,167,3],[-243,106,3],[-306,45,3],[-316,14,3],[-306,-22,3],[-280,-46,3]],5)},
 {n:'gulf',p:curve([[-306,-22,3],[-326,-30,3],[-342,-32,3],[-380,-32,3],[-416,-32,3],[-428,-46,3],[-424,-90,3],[-422,-150,3],[-420,-200,3],[-426,-228,3]],5)},
 {n:'north',p:curve([[-280,-46,3],[-282,-90,3],[-296,-130,3],[-316,-180,3],[-318,-226,3],[-280,-254,3],[-210,-262,3],[-130,-262,3],[-50,-262,3],[30,-258,3],[110,-254,3],[180,-248,3],[222,-228,3]],5)},
 {n:'tampa',p:curve([[-62,-40,3],[-56,-66,3],[-52,-100,3],[-48,-128,3],[-14,-138,3],[0,-112,3],[0,-84,3],[0,-58,3]],5)},
 {n:'us41',p:curve([[-62,-40,3],[-80,-10,3],[-102,34,3],[-116,80,3],[-130,124,3],[-148,176,3]],5)},
 {n:'daytona',p:curve([[350,-256,3],[368,-272,3],[404,-284,3],[440,-296,3],[468,-316,2.6]],5)},
 {n:'pits',p:curve([[350,-256,3],[346,-276,3],[350,-292,3]],5)},
 {n:'mud',p:curve([[474,0,3],[440,-6,3],[412,-4,3]],5)},
 {n:'mud2',p:curve([[214,-96,3],[226,-66,3],[244,-20,3],[256,-6,3]],5)},
 {n:'glades',p:curve([[222,200,3],[224,210,2.6],[225,217,1.6]],4)},
 {n:'beach',p:curve([[440,180,3],[434,206,3],[436,232,3],[448,258,3],[458,262,3],[478,262,3],[500,262,3],[506,268,3],[506,300,3],[506,336,3]],5)},
 {n:'beach2',p:curve([[506,268,3],[505,240,3],[504,212,3]],5)},
 {n:'keys',p:curve([[436,232,3],[424,262,3],[424,300,3],[424,328,3],[420,352,3],[418,374,3],[392,384,3],[366,391,3],[338,396,3],[310,399,3],[282,403,3],[254,405,3],[224,405,3],[192,404,3]],5)},
 {n:'trash',p:curve([[340,198,3],[334,176,4],[342,152,12],[362,126,19],[392,132,25],[398,156,30],[382,170,34],[366,158,37],[370,148,38]],4)},
];
export const roadAt=(x,z,m=24)=>{let d=m,h=0;for(const r of ROADS)for(const q of runs(r.p)){const b=q.bb;if(x<b[0]-d||x>b[1]+d||z<b[2]-d||z>b[3]+d)continue;for(let i=1;i<q.length;i++){const a=q[i-1],c=q[i],dx=c[0]-a[0],dz=c[1]-a[1],t=clamp(((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz||1),0,1),e=Math.hypot(x-a[0]-dx*t,z-a[1]-dz*t);if(e<d){d=e;h=lerp(a[2],c[2],t)}}}return[d,h]};
export const roadDist=(x,z)=>roadAt(x,z,60)[0];
/* bridges and piers. H deck height, ramp how long it takes to get there */
export const DECKS=[
 {n:'Skyway Bridge',k:'road',a:[-180,167],b:[-306,45],hw:5.4,H:36,ramp:82,cable:1},
 {n:'Bay Causeway',k:'road',a:[-262,-41],b:[-92,-40],hw:5,H:8,ramp:26},
 {n:'Gulf Boulevard Bridge',k:'road',a:[-340,-32],b:[-414,-32],hw:5,H:10,ramp:28},
 {n:'Cape Causeway',k:'road',a:[402,-236],b:[454,-236],hw:5,H:7,ramp:18},
 {n:'Flamingo Causeway',k:'road',a:[456,262],b:[500,262],hw:5,H:7,ramp:16},
 {n:'Overseas Highway',k:'road',a:[421,340],b:[418,364],hw:5,H:6,ramp:9},
 {n:'Channel Two Bridge',k:'road',a:[402,380],b:[380,387],hw:5,H:6,ramp:9},
 {n:'Long Key Bridge',k:'road',a:[348,394],b:[326,397],hw:5,H:6,ramp:9},
 {n:'Seven Mile Bridge',k:'road',a:[292,402],b:[272,404],hw:5,H:6,ramp:9},
 {n:'Last Key Bridge',k:'road',a:[236,405],b:[212,405],hw:5,H:6,ramp:9},
 {n:'Springs Boardwalk',k:'wood',a:[-132,-296],b:[-132,-340],hw:2.4,H:6,ramp:12},
 {n:'Tampa Pier',k:'pier',a:[-104,-18],b:[-140,-18],hw:3,H:2.4,ramp:9},
 {n:'St Pete Pier',k:'pier',a:[-250,-8],b:[-206,-8],hw:3.4,H:2.4,ramp:9},
 {n:'Last Key Pier',k:'pier',a:[184,392],b:[184,362],hw:3,H:2.4,ramp:9},
];
export const deckU=(d,x,z)=>{const dx=d.b[0]-d.a[0],dz=d.b[1]-d.a[1],L=Math.hypot(dx,dz);return[((x-d.a[0])*dx+(z-d.a[1])*dz)/L,((x-d.a[0])*-dz+(z-d.a[1])*dx)/L,L]};
/* where the pirate ship ties up */
export const DOCKS=DECKS.filter(d=>d.k==='pier').map(d=>{const L=Math.hypot(d.b[0]-d.a[0],d.b[1]-d.a[1]),ux=(d.b[0]-d.a[0])/L,uz=(d.b[1]-d.a[1])/L;return{n:d.n,deck:d,ux,uz,ex:d.b[0],ez:d.b[1],x:d.b[0]+ux*4.4,z:d.b[1]+uz*4.4,yaw:Math.atan2(-uz,ux)}});
/* ================= trails ================= */
export const TRAILS=[
 {n:'moonscape',flow:1,p:curve([[-14,70],[-26,62],[-44,68],[-52,84],[-66,86],[-76,72],[-62,60],[-40,54],[-18,54],[4,58],[20,72],[16,88],[0,92],[-10,100],[8,108],[24,104],[40,96],[50,82],[38,70],[26,58]],3)},
 {n:'gatorback',flow:1,p:curve([[-66,140],[-52,132],[-54,120],[-72,124],[-84,140],[-76,158],[-56,160],[-44,148],[-28,140],[-8,142],[4,154],[-6,166],[-22,168],[-34,180]],3)},
 {n:'sandpine',flow:1,p:curve([[34,86],[46,100],[36,114],[46,130],[58,142],[52,160],[50,176],[30,180],[14,172],[14,160],[4,150]],3)},
 {n:'rim',p:curve([[-116,80],[-96,84],[-84,104],[-62,106],[-62,118],[-40,130],[-14,130],[0,124],[16,132],[34,142],[60,122],[72,96],[70,66],[50,44],[14,40],[-24,40],[-60,44],[-90,56],[-102,34]],3)},
 {n:'dunes',p:curve([[-436,-226],[-442,-190],[-440,-150],[-443,-110],[-440,-70],[-436,-20],[-430,20]],3)},
 {n:'springs',p:curve([[-130,-262],[-122,-280],[-132,-296],[-132,-340],[-116,-352],[-84,-346],[-56,-330],[-52,-304],[-70,-284],[-100,-282],[-122,-280]],3)},
 {n:'woods',p:curve([[-210,-262],[-226,-284],[-210,-296],[-176,-300],[-160,-284],[-168,-240],[-196,-206],[-232,-196],[-262,-210],[-280,-254]],3)},
 {n:'woods2',p:curve([[-50,-262],[-30,-290],[10,-300],[34,-326],[74,-332],[110,-310],[150,-300],[180,-330],[220,-342],[256,-312],[262,-280],[250,-248]],3)},
 {n:'groves',p:curve([[214,-190],[240,-196],[262,-176],[296,-184],[330,-168],[340,-134],[316,-112],[290,-122],[260,-126],[236,-112],[214,-96]],3)},
 {n:'savanna',p:curve([[72,96],[100,86],[130,96],[150,70],[176,60],[196,82],[186,124],[160,140],[126,150],[96,170],[66,168],[52,160]],3)},
 {n:'savanna2',p:curve([[176,60],[186,30],[210,14],[226,-10],[244,-20]],3)},
 {n:'south',p:curve([[-60,204],[-84,214],[-60,222],[-28,236],[2,232],[30,230],[40,208]],3)},
 {n:'cape',p:curve([[480,-160],[496,-150],[506,-170],[498,-186],[498,-206],[510,-222],[494,-236],[474,-228]],3)},
];
export const trailD=(x,z)=>{let d=99;for(const t of TRAILS)d=Math.min(d,near(x,z,t.p,40));return d};
/* natural humps to jump from any side: x, z, reach, height. Dunes first */
export const HUMPS=[[-440,-172,8,2.4],[-441,-136,8,2.6],[-441,-92,8,2.4],[-438,-40,8,2.6],[484,-330,9,2.4],[486,-60,8,2.4],[487,-20,8,2.6],[486,40,8,2.4],[486,92,8,2.6],[480,-366,9,2.6],
 [-404,122,7,1.9],[-372,122,7,2.2],[-342,122,7,2.0],[-416,136,7,1.8],
 [506,-146,9,2.8],[-300,-196,9,2.8],[120,70,9,3],[140,120,9,3],[210,60,9,3],[230,92,9,2.8]];
{const r=rng(12);for(const t of TRAILS){if(['springs','cape'].includes(t.n))continue;const gap=t.flow?25:40;let run=16+r()*12,w=0;for(let i=3;i<t.p.length-3;i++){const a=t.p[i-1],b=t.p[i],c=t.p[i-3],e=t.p[i+3];w+=Math.hypot(b[0]-a[0],b[1]-a[1]);if(w<run)continue;const[x,z]=b;
  const t0=Math.atan2(b[1]-c[1],b[0]-c[0]),t1=Math.atan2(e[1]-b[1],e[0]-b[0]);if(Math.abs(Math.atan2(Math.sin(t1-t0),Math.cos(t1-t0)))>.55)continue;
  if(roadDist(x,z)<17||waterSd0(x,z)<13||bowlD(x,z)<12||kivaD(x,z)<4||mudD(x,z)<6||DECKS.some(d=>segD(x,z,d.a,d.b)<14)||WAVES.some(q=>Math.hypot(q[0]-x,q[1]-z)<q[2]+10)||HUMPS.some(q=>Math.hypot(q[0]-x,q[1]-z)<20)||TRAILS.some(o=>o!==t&&near(x,z,o.p,14)<9))continue;
  HUMPS.push([+x.toFixed(1),+z.toFixed(1),t.flow?7.5+r():9+r()*1.5,t.flow?2.2+r()*.7:2.6+r()*.9]);w=0;run=gap+r()*14}}}
export const humpD=(x,z)=>{let d=99;for(const w of HUMPS)d=Math.min(d,Math.hypot(x-w[0],z-w[1])-w[2]);return d};
export const pipeD=(x,z)=>{let d=waveD(x,z);for(const b of BOWLS){const q=Math.hypot(x-b[0],z-b[1]);if(q>b[2]*.5)d=Math.min(d,q-b[2])}return d};
/* ================= buildings: x, z, width, depth, height, colour, kind =================
   t tower, d deco hotel, b brick, h house, m motel */
export const BUILD=[
 /* Tampa */[-78,-60,13,11,38,0xf0d9c4,'t'],[-36,-68,14,13,54,0x8fc7cf,'t'],[-34,-92,12,14,44,0xf4b8b0,'t'],[-70,-84,11,12,30,0xe9e2d6,'t'],[-20,-112,13,12,48,0xa9b7d8,'t'],[-32,-118,9,9,26,0xf2cf8f,'t'],[-18,-76,11,14,34,0xd9c0dd,'t'],
 /* Ybor */[16,-92,0,0,0,0,'x'],[-4,-162,13,9,8,0xb8604a,'b'],[12,-164,12,9,7,0xc97a56,'b'],[26,-150,10,12,8,0xa85444,'b'],[20,-130,10,14,9,0xc06a4c,'b'],[18,-108,10,12,7,0xb8604a,'b'],
 /* St Pete */[-272,-14,11,12,26,0xf6e3c0,'t'],[-270,8,10,11,18,0xf2b8a8,'t'],[-290,-2,11,11,32,0x9fd0cc,'t'],[-292,18,10,10,14,0xe7d4ea,'t'],
 /* Gulf beach motels */[-410,-66,9,15,8,0xf7a8b8,'d'],[-410,-96,9,16,10,0x9fe0d4,'d'],[-410,-124,9,14,8,0xffe0a0,'d'],[-410,-152,9,15,11,0xf4b8d8,'d'],[-410,-180,9,14,8,0xb8dcf4,'d'],
 /* the neon strip */[519,214,10,13,11,0xf7a8c0,'d'],[520,232,10,14,14,0x9fe0d4,'d'],[520,250,10,13,10,0xffe3a8,'d'],[521,282,10,14,15,0xc8b4f0,'d'],[521,300,10,13,11,0xffb8a0,'d'],[521,318,10,14,13,0xa8dcf4,'d'],[520,336,10,12,10,0xf7a8c0,'d'],[497,222,8,12,8,0xbfe8c8,'d'],[497,290,8,13,9,0xffd0dc,'d'],[497,318,8,13,8,0xffe3a8,'d'],
 /* the towers across the water */[450,204,12,12,62,0xb8e0ea,'t'],[414,212,12,13,50,0xf4c8d0,'t'],[452,284,11,14,70,0xe8e4f0,'t'],[438,300,12,11,56,0x9fcfe0,'t'],[410,262,12,14,46,0xf6dcb8,'t'],[408,288,13,12,60,0xc9b8e4,'t'],[438,256,9,9,38,0xf2b4a4,'t'],[450,246,8,8,44,0xd8ecd8,'t'],
 /* suburbs */...[[-330,-120],[-332,-96],[-330,-72],[-330,-52],[-276,-116],[-272,-140],[-276,-160],[-296,-160],[-336,-160],[-262,-76],[-270,-200],[-346,-210]].map(([x,z],i)=>[x,z,9,8,4.4,[0xfbe8c8,0xf4c4b4,0xc8e4d8,0xf0d8ec][i%4],'h']),
 ...[[230,-216],[246,-222],[-68,12],[-100,-14],[-140,196],[-110,206],[-70,190],[90,214],[130,212],[380,206],[300,212],[-190,-250],[-150,-250],[-86,-250],[-10,-248],[70,-246],[150,-242],[460,-110],[458,-84],[458,120],[456,60],[434,378],[366,382],[312,390],[256,396],[206,416]].map(([x,z],i)=>[x,z,8,7,4.2,[0xf4c4b4,0xfbe8c8,0xb8dcec,0xd8e8b8,0xf7a8b8][i%5],'h']),
].filter(b=>b[2]);
/* ================= roller coasters ================= */
/* points: x, y, z, then for upside-down parts the way your head points. gap: no rails here, the train really flies */
const loopP=(x,y,z,yaw,R,sh)=>{const fx=-Math.sin(yaw),fz=-Math.cos(yaw),o=[];for(let i=1;i<12;i++){const a=i/12*6.2832,s=(i/12-.5)*sh;o.push([x+fx*R*Math.sin(a)+Math.cos(yaw)*s,y+R*(1-Math.cos(a)),z+fz*R*Math.sin(a)-Math.sin(yaw)*s,-fx*Math.sin(a),Math.cos(a),-fz*Math.sin(a)])}return o};
const corkP=(a,b,n,r)=>{const o=[],dx=b[0]-a[0],dz=b[2]-a[2],l=Math.hypot(dx,dz),sx=-dz/l,sz=dx/l;for(let i=0;i<=n*8;i++){const t=i/(n*8),q=t*n*6.2832;o.push([lerp(a[0],b[0],t)-sx*Math.sin(q)*r,lerp(a[1],b[1],t)+r*(1-Math.cos(q)),lerp(a[2],b[2],t)-sz*Math.sin(q)*r,sx*Math.sin(q),Math.cos(q),sz*Math.sin(q)])}return o};
export const COASTERS=[
 {n:'Old Splinter',k:'wood',st:[56,-88],yaw:1.5708,lift:[.05,.17],gap:[[128,16.5,-158],[98,15.5,-157]],
  pts:[[56,4.5,-88],[40,4.5,-88],[25,5,-94],[20,9,-110],[20,22,-140],[20,33,-168],[24,35,-184],[36,33,-196],[50,20,-203],[64,7,-206],[82,20,-207],[92,23,-207],[104,14,-207],[116,6,-206],[132,15,-205],[142,17,-204],[156,10,-200],[172,6,-190],[176,8,-174],[166,8,-161],[152,6,-158],[140,11,-158],[128,16.5,-158],[113,20.5,-157.5],[98,15.5,-157],[86,8,-156.5],[74,5.5,-154],[62,12,-150],[50,15,-142],[42,9,-128],[46,5.5,-112],[60,8,-104],[78,8,-104],[88,5,-97],[80,4.5,-88],[68,4.5,-88]]},
 {n:'Hurricane Hunter',k:'steel',st:[146,-88],yaw:-1.5708,lift:[.04,.15],
  pts:[[146,4.5,-88],[162,4.5,-88],[180,6,-92],[188,14,-106],[190,32,-128],[189,50,-148],[184,54,-158],[174,48,-162],[166,28,-158],[160,10,-148],[157,5,-136],
   ...loopP(153,5,-122,3.1416,10.5,7),[150,5.5,-108],[143,9,-99],[130,14,-98],[118,16,-104],[108,12,-112],...corkP([100,9,-120],[72,9,-132],1.5,4).slice(0,8),...corkP([100,9,-120],[72,9,-132],2,4).slice(8),[60,10,-138],[50,13,-134],[52,12,-122],[66,8,-116],[84,6,-110],[100,8,-98],[114,6,-90],[130,4.5,-88]]},
];
{for(const c of COASTERS){/* a smooth closed line, a head-up for every step, and how far along each one is */
 const P=c.pts,n=P.length,out=[],cr=(a,b,q,d,t)=>.5*(2*b+(q-a)*t+(2*a-5*b+4*q-d)*t*t+(3*b-a-3*q+d)*t*t*t);
 for(let i=0;i<n;i++){const a=P[(i+n-1)%n],b=P[i],q=P[(i+1)%n],d=P[(i+2)%n],m=Math.max(2,Math.ceil(Math.hypot(q[0]-b[0],q[1]-b[1],q[2]-b[2])/1.4));
  for(let k=0;k<m;k++){const t=k/m,p=[0,1,2].map(j=>cr(a[j],b[j],q[j],d[j],t)),fu=b.length>3,gu=q.length>3,w=(fu?1-t:0)+(gu?t:0),u=[0,1,2].map(j=>(fu?b[3+j]*(1-t):0)+(gu?q[3+j]*t:0));out.push({p,w,u})}}
 const N=out.length,S=[0];for(let i=1;i<=N;i++){const a=out[i-1].p,b=out[i%N].p;S.push(S[i-1]+Math.hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2]))}c.L=S[N];c.S=S;
 const U=out.map((o,i)=>{const a=out[(i+N-4)%N].p,b=o.p,d=out[(i+4)%N].p,l1=Math.hypot(b[0]-a[0],b[2]-a[2])||1,l2=Math.hypot(d[0]-b[0],d[2]-b[2])||1,kx=((d[0]-b[0])/l2-(b[0]-a[0])/l1)/((l1+l2)/2),kz=((d[2]-b[2])/l2-(b[2]-a[2])/l1)/((l1+l2)/2),v=[clamp(kx*15,-1.1,1.1)*(1-o.w)+o.u[0],(1-o.w)+o.u[1],clamp(kz*15,-1.1,1.1)*(1-o.w)+o.u[2]];return v});
 for(let r=0;r<3;r++){const c0=U.map(u=>[...u]);for(let i=0;i<N;i++)for(let j=0;j<3;j++)U[i][j]=(c0[(i+N-1)%N][j]+c0[i][j]*2+c0[(i+1)%N][j])/4}
 c.P=out.map(o=>o.p);c.U=U.map((u,i)=>{const a=c.P[(i+N-1)%N],b=c.P[(i+1)%N],t=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],l=Math.hypot(...t);t.forEach((v,j)=>t[j]/=l);const k=u[0]*t[0]+u[1]*t[1]+u[2]*t[2],q=u.map((v,j)=>v-t[j]*k),m=Math.hypot(...q)||1;return q.map(v=>v/m)});c.N=N;
 if(c.gap){const nr=g=>{let b=0,bd=1e9;c.P.forEach((p,i)=>{const d=Math.hypot(p[0]-g[0],p[1]-g[1],p[2]-g[2]);if(d<bd){bd=d;b=i}});return b};c.gi=[nr(c.gap[0]),nr(c.gap[1])]}}}
/* a point on a coaster: position, forward, up */
export function coastAt(c,s){s=((s%c.L)+c.L)%c.L;let a=0,b=c.N;while(b-a>1){const m=(a+b)>>1;if(c.S[m]<=s)a=m;else b=m}const f=(s-c.S[a])/(c.S[a+1]-c.S[a]||1),p=c.P[a],q=c.P[(a+1)%c.N],u=c.U[a],v=c.U[(a+1)%c.N],r=c.P[(a+2)%c.N],o=c.P[(a+c.N-1)%c.N];
 const t=[0,1,2].map(j=>lerp(q[j]-o[j],r[j]-p[j],f)),l=Math.hypot(...t)||1;return{p:p.map((k,j)=>lerp(k,q[j],f)),t:t.map(k=>k/l),u:u.map((k,j)=>lerp(k,v[j],f)),i:a}}
/* ================= places ================= */
/* helipads */
export const PADS=[{x:-14,z:-22,n:'Tampa Riverfront',k:'heli'},{x:-284,z:36,n:'St Pete',k:'heli'},{x:510,z:195,n:'Flamingo Beach',k:'heli'},{x:204,z:-72,n:'the park',k:'heli',off:1},{x:462,z:-150,n:'the Cape',k:'heli'},{x:206,z:212,n:'Airboat Alley',k:'heli'},{x:176,z:402,n:'Last Key',k:'heli'},{x:-416,z:20,n:'Gulf Beach',k:'heli'}].filter(p=>!p.off).concat([{x:16,z:-74,n:'the park gate',k:'heli'}]);
export const TARGET={x:-436,z:-6},TARGET2={x:232,z:-52},TARGET3={x:-20,z:-190};
export const CAMP={x:-334,z:142};                                                          /* El Macho, parked at the fort */
export const HOME={x:-420,z:-8,y:3};
/* places you get off and walk: x, z, reach */
export const WALKS=[[ROCKET.x-13,ROCKET.z,9],[56,-88,10],[146,-88,10],[-92,-291,9],[222,214,6]];
export const CABINS=[],TOWERS=[],CRAWL=[],TARNS=[];
const E=-1.5708,We=1.5708;
export const SPOTS=[
 {n:'Gulf Beach',l:[-30,-8],s:'Dirt bikes, dunes and eFoil surf',x:-438,z:-24,yaw:.2,k:'gulf'},
 {n:'Sunset Break',l:[-24,-46],s:'Waves on the Gulf side',x:-520,z:-120,yaw:E,k:'gulf'},
 {n:'Tampa',l:[-34,-30],s:'The river, the towers, the pirate ship',x:-54,z:-52,yaw:0,k:'city'},
 {n:'Pirate Ship',l:[-34,18],s:'Ride off the end of the pier',x:-105,z:-18,yaw:We,k:'pier'},
 {n:'Skyway Bridge',l:[-4,-4],s:'36 metres up, with diving platforms',x:-196,z:152,yaw:.80,k:'bridge'},
 {n:'Dog Beach',l:[-8,34],s:'RC car versus the pup',x:-372,z:122,yaw:We,k:'kiva'},
 {n:'The Boneyard',l:[0,0],s:'Mountain biking, in Florida, honest',x:-14,z:68,yaw:1.2,k:'phos'},
 {n:'Gator Gulch Park',l:[-10,-20],s:'Two coasters you can really ride',x:100,z:-82,yaw:0,k:'park'},
 {n:'Crystal Springs',l:[0,-6],s:'Clear water, manatees, a mermaid',x:-92,z:-286,yaw:.1,k:'spring'},
 {n:'Speedway',l:[0,0],s:'Banked, and then the beach',x:352,z:-296,yaw:E,k:'speed'},
 {n:'Space Coast',l:[-26,-4],s:'Climb on the rocket. Bring a chute',x:492,z:-196,yaw:E,k:'space'},
 {n:'The Pipeline',l:[30,0],s:'Real barrels, on an eFoil',x:566,z:30,yaw:We,k:'surf'},
 {n:'Mud Park',l:[0,-4],s:'Big trucks, big pits',x:276,z:-6,yaw:E,k:'mud'},
 {n:'The Everglades',l:[-34,34],s:'Airboats across the sawgrass',x:224,z:247,yaw:3.1,k:'glade'},
 {n:'Mount Trashmore',l:[-6,-10],s:'The highest point for miles',x:372,z:150,yaw:2.2,k:'trash'},
 {n:'Flamingo Beach',l:[4,24],s:'Neon, all night',x:505,z:226,yaw:3.14,k:'strip'},
 {n:'The Keys',l:[6,14],s:'Turquoise, and the last road',x:300,z:384,yaw:We,k:'keys'},
 {n:'Helipad',l:[22,-18],s:'Walk onto it and take off',x:-14,z:-34,yaw:3.1416,k:'city'},
];
