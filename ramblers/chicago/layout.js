/* Ramblers Chicago: where everything is. Used by the game and by tools/bake.mjs.
   +x is east, -z is north, one unit is about a metre. The real map, squeezed hard: Wisconsin to the north west, Indiana to the south east. */
import{pipes}from'../../shared/pipes.js';
export const X0=-598,Z0=-650,CELL=2.6,NX=430,NZ=400,X1=X0+NX*CELL,Z1=Z0+NZ*CELL;
export const TX=10,TZ=10,TCX=NX/TX,TCZ=NZ/TZ;                 /* tiles, and grid cells per tile */
export const SUN=(()=>{const v=[-.60,.60,-.45],l=Math.hypot(...v);return v.map(a=>a/l)})();
export const clamp=(v,a,b)=>v<a?a:v>b?b:v,lerp=(a,b,t)=>a+(b-a)*t,sm=(a,b,v)=>{const t=clamp((v-a)/(b-a),0,1);return t*t*(3-2*t)};
export const hash=(x,z)=>{let n=(x|0)*374761393+(z|0)*668265263;n=(n^(n>>>13))*1274126177;n=n^(n>>>16);return(n>>>0)/4294967296};
export function noise(x,z){const i=Math.floor(x),j=Math.floor(z),f=x-i,g=z-j,u=f*f*(3-2*f),v=g*g*(3-2*g);return lerp(lerp(hash(i,j),hash(i+1,j),u),lerp(hash(i,j+1),hash(i+1,j+1),u),v)}
export const fbm=(x,z)=>noise(x,z)*.55+noise(x*2.1+7,z*2.1)*.27+noise(x*4.3,z*4.3+3)*.18;
export function rng(a){return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
export const segD=(px,pz,a,b)=>{const dx=b[0]-a[0],dz=b[1]-a[1],t=clamp(((px-a[0])*dx+(pz-a[1])*dz)/(dx*dx+dz*dz),0,1);return Math.hypot(px-a[0]-dx*t,pz-a[1]-dz*t)};
export const lineD=(x,z,p)=>{let d=1e9;for(let i=1;i<p.length;i++)d=Math.min(d,segD(x,z,p[i-1],p[i]));return d};
/* round off a hand-drawn polyline */
export function curve(p,step=4){const out=[];for(let i=0;i<p.length-1;i++){const a=p[Math.max(0,i-1)],b=p[i],c=p[i+1],d=p[Math.min(p.length-1,i+2)],n=Math.max(1,Math.ceil(Math.hypot(c[0]-b[0],c[1]-b[1])/step));
  for(let k=0;k<n;k++){const t=k/n,t2=t*t,t3=t2*t,f=q=>.5*(2*b[q]+(c[q]-a[q])*t+(2*a[q]-5*b[q]+4*c[q]-d[q])*t2+(3*b[q]-a[q]-3*c[q]+d[q])*t3);out.push([f(0),f(1)])}}out.push(p[p.length-1].slice());return out}

const inR=(q,x,z,m=0)=>x>q.x0-m&&x<q.x1+m&&z>q.z0-m&&z<q.z1+m;export{inR};
/* ---- Lake Michigan: land is west and south of this line ---- */
export const SHORE=curve([[266,-540],[265,-462],[262,-396],[259,-360],[250,-318],[234,-276],[208,-244],[172,-231],[134,-227],[113,-217],[105,-200],[112,-160],[116,-134],[122,-122],[135,-117],[138,-105],[138,-79],[135,-67],[122,-62],[120,-48],[120,0],[120,60],[121,130],[127,165],[128,215],[134,248],[158,272],[194,274],[232,256],[280,233],[335,216],[400,207],[470,202],[522,200]],8);
const POLY=[...SHORE,[1200,200],[1200,1200],[-1200,1200],[-1200,-1200],[262,-1200]];
const inP=(P,x,z)=>{let c=false;for(let i=0,j=P.length-1;i<P.length;j=i++){const a=P[i],b=P[j];if((a[1]>z)!==(b[1]>z)&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])c=!c}return c};
/* ---- Lake Superior: the whole north edge. Painted cliffs along most of it, one sand cove to launch from ---- */
export const supZ=x=>-576+13*Math.sin(x*.014+1)+7*Math.sin(x*.043);          /* the water's edge; engine.js repeats this in its shader */
export const COVE={x:-60};
export const cliffH=x=>{const a=Math.min(1,Math.max(0,(Math.abs(x-COVE.x)-14)/26)),e=1-Math.min(1,Math.max(0,(x-196)/54));return 1.2+(22+5*Math.sin(x*.031)+4*Math.sin(x*.087+2))*a*a*(3-2*a)*e};
/* sea arches standing off the cliffs: where along the shore, how far out, how tall */
export const ARCHES=[{x:-318,out:26,h:14},{x:-176,out:32,h:19},{x:62,out:24,h:13}];
export const CHAPEL={x:-440,out:20},FALLS={x:128};
export const onLand=(x,z)=>z>supZ(x)&&inP(POLY,x,z);
/* Milwaukee: a headland up the same shore, just past the lakefront road. mkeE is how far inside its western edge you are */
export const mkeE=(x,z)=>Math.min(x-104-(z+232)*.5,-222-z);
export const inMke=(x,z)=>z<-222&&x<280&&mkeE(x,z)>0&&onLand(x,z);
export const shoreSd=(x,z)=>(onLand(x,z)?1:-1)*lineD(x,z,SHORE);
/* the harbour stops at the breakwaters; past them it is open lake */
export const BREAK=[[[262,-58],[262,60]],[[257,-92],[232,-184]],[[257,92],[238,156]]];
export const harborX=z=>z<-58?lerp(262,230,clamp((-58-z)/128,0,1)):z>60?lerp(262,236,clamp((z-60)/98,0,1)):262;
/* the river: main stem, north branch, south branch */
export const FORK=[-60,.25];
export const RIVER=[{p:[[136,.25],[-60,.25]],w:14.75},{p:curve([[-60,.25],[-74,-28],[-87,-70],[-94,-120],[-111,-170],[-122,-215],[-124,-255]],6),w:14.5},{p:curve([[-60,.25],[-67.5,30],[-68.5,80],[-68,140],[-73,190],[-99,230],[-142,262],[-182,285]],6),w:14.5}];
export const riverSd=(x,z)=>{let d=1e9;for(const r of RIVER)d=Math.min(d,lineD(x,z,r.p)-r.w);return d};
export const PIER={x0:114,x1:232,z0:-35,z1:-19,y:4.2};                 /* Navy Pier */
export const ISLE=[[150,186],[158,200],[163,222],[162,246],[156,262]];  /* Northerly Island, once an airport */
export const LAGOON={x:80,z:-206,rx:11,rz:25,y:3.6};
/* ---- the city ---- */
export const CITYY=6;
export const CITY=[{x0:-53,x1:36,z0:19,z1:240},{x0:36,x1:118,z0:19,z1:264},{x0:-90,x1:116,z0:-262,z1:-14},{x0:-152,x1:-83,z0:-60,z1:166}];
export const inCity=(x,z,m=0)=>CITY.some(c=>x>c.x0-m&&x<c.x1+m&&z>c.z0-m&&z<c.z1+m)&&!(x>20&&z<-160);
export const DOG={x0:12,x1:64,z0:-276,z1:-199};export const inDog=(x,z,m=0)=>inR(DOG,x,z,m);
export const PARKS=[{x0:63,x1:119,z0:46,z1:150},{x0:16,x1:110,z0:-262,z1:-162},{x0:62,x1:126,z0:151,z1:171},{x0:112,x1:128,z0:171,z1:250}];
export const WALK={x0:-50,x1:106,z0:14.6,z1:19.2,y:1.5};
/* the concrete beach: a wide promenade, broad steps and a slab at the water */
export const CONC={x0:118,x1:137,z0:-114,z1:-70};
export const concH=(x,z)=>inR(CONC,x,z)?4.4-3.2*clamp((x-123)/6.7,0,1):-99;                 /* the Riverwalk */
/* streets, spaced so a block is about fifteen metres of building */
export const SX=[-48,-22,4,30,58],SZS=[24,44,66,88,112,136],SZN=[-39,-60,-84,-108,-132,-154];
/* ---- the stadium: a tilted bowl dropped inside old colonnades ---- */
export const STAD={x:78,z:215,a:31,b:43,r:21,y:5.4};
export const sdBox=(u,v,a,b,r)=>{const x=Math.abs(u)-a+r,y=Math.abs(v)-b+r;return Math.min(Math.max(x,y),0)+Math.hypot(Math.max(x,0),Math.max(y,0))-r};
export const stadD=(x,z)=>-sdBox(x-STAD.x,z-STAD.z,STAD.a,STAD.b,STAD.r);          /* + inside */
/* suites pile up on the east, the open grandstand leans out on the west, and the ends stay low */
export const stadRim=(x,z)=>{const u=(x-STAD.x)/STAD.a,v=(z-STAD.z)/STAD.b,side=1-sm(.50,.86,Math.abs(v));return lerp(7.5,u>0?27:22,side*sm(.25,.62,Math.abs(u)))};
export const GATE=5;
export function stadH(x,z){const d=stadD(x,z);if(d<0)return null;const u=x-STAD.x;const k=Math.abs(u)<GATE&&d<18?0:1;return STAD.y+k*stadRim(x,z)*Math.pow(clamp(1-(d-1.6)/16,0,1),1.12)}
export const STAGE={x:78,z:218,y:7.4,main:[186,196]};                                  /* star stage in the middle of the field, main stage by the north goal */
/* ---- Marina City: two corn cobs, with a spiral you can ride ---- */
export const COBS=[[-7.5,-24.5],[12.5,-24.5]],COB={r0:3.6,r1:8.4,P:3.7,n:6.5,top:76};
/* ---- the L ---- */
export const TY=14.4;
export const TRACK=(()=>{const p=[[-46.4,-214]];for(let z=-190;z<=30;z+=20)p.push([-46.4,z]);p.push([-46.4,38],[-45,42.6],[-40,44]);for(let x=-24;x<=22;x+=15)p.push([x,44]);p.push([28.4,45.4],[30,51]);for(let z=62;z<=104;z+=14)p.push([30,z]);p.push([28.6,110.4],[23,112]);for(let x=10;x>=-40;x-=16)p.push([x,112]);p.push([-48,110.6],[-49.6,105]);for(let z=90;z>=-210;z-=20)p.push([-49.6,z]);p.push([-51.8,-220],[-48,-227],[-44.2,-220],[-46.4,-214]);return curve(p,5)})();
{let l=0;TRACK.s=TRACK.map((q,i)=>i?l+=Math.hypot(q[0]-TRACK[i-1][0],q[1]-TRACK[i-1][1]):0);TRACK.L=l}
export const trackAt=s=>{s=((s%TRACK.L)+TRACK.L)%TRACK.L;let a=0,b=TRACK.length-1;while(b-a>1){const m=a+b>>1;TRACK.s[m]<=s?a=m:b=m}const t=(s-TRACK.s[a])/(TRACK.s[b]-TRACK.s[a]||1),p=TRACK[a],q=TRACK[b];return[lerp(p[0],q[0],t),lerp(p[1],q[1],t)]};
/* nearest place on the loop, as a distance along it */
export const trackS=(x,z)=>{let b=1e9,s=0;for(let i=1;i<TRACK.length;i++){const p=TRACK[i-1],q=TRACK[i],dx=q[0]-p[0],dz=q[1]-p[1],l=dx*dx+dz*dz||1,t=clamp(((x-p[0])*dx+(z-p[1])*dz)/l,0,1),d=Math.hypot(x-p[0]-dx*t,z-p[1]-dz*t);if(d<b){b=d;s=lerp(TRACK.s[i-1],TRACK.s[i],t)}}return s};
export const trackD=(x,z)=>x<-58||x>38||z>120||z<-234?99:(x>-52&&x<-44&&z<36&&z>-208)?Math.min(Math.abs(x+46.4),Math.abs(x+49.6)):lineD(x,z,TRACK);
/* ---- Devil's Lake: a glacial lake between two walls of pink quartzite ---- */
export const DL={x:-458,z:-200,rx:44,rz:74,y:14,h:60};
export const dlU=(x,z)=>{const a=(x-DL.x)/DL.rx,b=(z-DL.z)/DL.rz,q=Math.hypot(a,b)||1e-4;return{d:(q-1)*Math.hypot(DL.rx*a/q,DL.rz*b/q),c:Math.abs(a/q),e:a>0?1:-1,b:b/q}};
/* the bluffs at the north end of the lake grow into two ski mountains. They face each other over the north shore, with a groomed snowmobile run between the lodges */
const wind=(a,b,A)=>{const dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz),o=[];for(let i=0;i<=26;i++){const t=i/26,e=A*Math.sin(t*Math.PI*3.5)*sm(0,.12,t)*sm(1,.86,t);o.push([a[0]+dx*t-dz/l*e,a[1]+dz*t+dx/l*e])}return curve(o,4)};
/* n, lodge, peak: x, z, reach, height. The first run winds all over the face, the second goes round the side */
export const SKI=[
 {n:'Cascade',lodge:[-490,-276],pk:[-552,-212,82,124],A:19,b:[[-552,-212],[-572,-232],[-562,-256],[-536,-266],[-510,-268],[-494,-274]]},
 {n:'Sunburst',lodge:[-424,-276],pk:[-342,-220,86,118],A:-23,b:[[-342,-220],[-322,-244],[-338,-268],[-368,-280],[-398,-284],[-420,-278]]},
].map(s=>({...s,runs:[wind(s.pk,s.lodge,s.A),curve(s.b,4)]}));
export const LINK=curve([[-490,-276],[-478,-270],[-466,-276],[-457,-280],[-448,-276],[-436,-270],[-424,-276]],3);
const farSki=(x,z)=>x>-285||z<-312||z>-165;
export const runD=(x,z)=>{if(farSki(x,z))return 99;let d=99;for(const s of SKI)for(const r of s.runs)d=Math.min(d,lineD(x,z,r));return d};
export const linkD=(x,z)=>farSki(x,z)?99:lineD(x,z,LINK);
export const lodgeD=(x,z)=>Math.min(...SKI.map(s=>Math.hypot(x-s.lodge[0],z-s.lodge[1])));
/* rollers to jump: x, z, reach, height. Down both sides of every run, and three in a row on the way across */
export const HUMPS=(()=>{const o=[[-471,-273,7.5,2.6],[-457,-280,7.5,2.8],[-443,-273,7.5,2.6]],r=rng(9);for(const s of SKI)for(const q of s.runs)for(let i=8,k=0;i<q.length-6;i+=7+(r()*3|0),k++){const a=q[i-1],b=q[i],l=Math.hypot(b[0]-a[0],b[1]-a[1])||1,e=(k%2?1:-1)*3.6,x=b[0]-(b[1]-a[1])/l*e,z=b[1]+(b[0]-a[0])/l*e;if(o.some(h=>Math.hypot(h[0]-x,h[1]-z)<20)||lodgeD(x,z)<24)continue;o.push([+x.toFixed(1),+z.toFixed(1),8,2.6+r()*.8])}return o})();
export const PROW=[-503,-196];                                             /* a clean dive from the west bluff */
/* ---- the Chain O' Lakes ---- */
export const CHAINY=9;
export const CHAIN=[[-40,-336,40,35,'Long Lake'],[-128,-338,38,34,'Columbia Lake'],[-212,-346,36,32,'Rainbow Lake'],[-290,-336,33,36,'Round Lake']];
export const LINKS=[[0,1],[1,2],[2,3]];
export const chainSd=(x,z)=>{let d=1e9;CHAIN.forEach(([a,b,rx,rz],i)=>{const t=Math.atan2(z-b,x-a),w=1+.07*Math.sin(t*3+i*2)+.04*Math.sin(t*5+i);d=Math.min(d,(Math.hypot((x-a)/rx,(z-b)/rz)/w-1)*Math.min(rx,rz))});for(const[i,j]of LINKS)d=Math.min(d,segD(x,z,CHAIN[i],CHAIN[j])-7);return d};
export const ISLETS=[[-128,-348,5.4],[-226,-360,4.4],[-30,-318,4.4]];
/* ---- Indiana Dunes ---- */
export const BALDY={x:424,z:288,r:82,h:63};
/* how much this spot is sand sea: 0 none, 1 all. It has crept west into the South Side */
export const duneK=(x,z)=>{if(z<196&&x<440||z<180)return 0;const z0=lerp(244,270,sm(16,38,x)*(1-sm(124,150,x)));return Math.max(sm(-92,-40,x)*sm(z0,z0+22,z),sm(176,212,x))};
/* ---- the ballpark in Milwaukee: home plate at (x,z), centre field to the north ---- */
export const BP={x:152,z:-286,y:6};
const BPP=(()=>{const p=[];for(let i=0;i<=12;i++){const a=(45-i*7.5)*Math.PI/180,R=50+12*Math.pow(Math.cos(a*2),1);p.push([Math.sin(a)*R,-Math.cos(a)*R])}return[...p,[-39,-31],[-13,3],[-7,9],[7,9],[13,3],[39,-31]].map(q=>[q[0]+BP.x,q[1]+BP.z])})();
export const bpFence=a=>50+12*Math.cos(clamp(a,-.785,.785)*2);
/* distance outside the playing field, negative on the grass */
export const bpD=(x,z)=>(inP(BPP,x,z)?-1:1)*lineD(x,z,[...BPP,BPP[0]]);
export const bpDep=(x,z)=>lerp(22,12,sm(-18,-44,z-BP.z));
export const bpGate=(x,z)=>Math.abs(x-BP.x)<4.5&&z>BP.z+6;
export const inBP=(x,z,m=0)=>Math.abs(x-BP.x)<66&&z>-372&&z<-246&&bpD(x,z)<bpDep(x,z)+m;
export function bpH(x,z){if(Math.abs(x-BP.x)>66||z<-372||z>-246)return null;const d=bpD(x,z);if(d<0)return BP.y+.02;if(d>bpDep(x,z))return null;return bpGate(x,z)?BP.y+.02:BP.y+1.4+d*.62}
export const CORN=[{x0:-300,x1:-206,z0:-8,z1:78}];
export const PASTURES=[{x0:-420,x1:-336,z0:14,z1:92},{x0:-300,x1:-212,z0:168,z1:240}];
export const MAZE={x0:-292,x1:-216,z0:0,z1:70};
/* how far outside the corn you are */
export const cornD=(x,z)=>Math.min(...CORN.map(c=>Math.max(c.x0-x,x-c.x1,c.z0-z,z-c.z1)));
/* Thunder Acres: a banked dirt oval out in the sticks, for the pickup in its big shoes */
export const ARENA={x:-412,z:283,rx:66,rz:50,y:8};
export const arenaE=(x,z)=>Math.hypot((x-ARENA.x)/ARENA.rx,(z-ARENA.z)/ARENA.rz);
export const inArena=(x,z,m=1.04)=>arenaE(x,z)<m;
/* cars to flatten: across, down, heading, bus? */
export const WRECKS=[[-2.7,0,0],[0,0,0],[2.7,0,0],[-6.2,29,0],[-3.1,29,0],[0,29,0],[3.1,29,0],[6.2,29,0],[-13,-28,1.5708,1],[1,-28,0],[4,-28,0],[7,-28,0],[20,-28,1.5708,1]].map(([u,v,yaw,bus])=>({x:ARENA.x+u,z:ARENA.z+v,yaw,bus:!!bus,hl:bus?4.7:2.15,hw:bus?1.25:.95,h:bus?2.2:1.25,s:1,to:1}));
/* ---- the house from the drone shot, just below the Chain: the hoop faces south onto its cul-de-sac ----
   (x,z) is the middle of the garage door line, k turns the game's feet into map units */
export const HOOPS={x:-196,z:-248,k:.3,start:{x:-196,z:-238.4},lot:{x0:-212,x1:-178,z0:-262,z1:-212}};
export const inLot=(x,z,m=0)=>inR(HOOPS.lot,x,z,m);
/* ---- Lambeau Field in Green Bay, north of the ballpark: a long bowl, goal posts north and south, the gate at the south end ---- */
export const GB={x:150,z:-450,a:40,b:52,r:18,y:6,fa:19,fb:35,gate:5.5};
export const gbD=(x,z)=>-sdBox(x-GB.x,z-GB.z,GB.a,GB.b,GB.r);                     /* + inside */
/* how far up into the seats: 0 on the grass */
export const gbE=(x,z)=>Math.max(0,sdBox(x-GB.x,z-GB.z,GB.fa,GB.fb,8));
export function gbH(x,z){if(gbD(x,z)<0)return null;const e=gbE(x,z);if(e<.3||Math.abs(x-GB.x)<GB.gate&&z>GB.z)return GB.y+.02;return GB.y+1.5+Math.min(9.5,e*.5)}
/* ---- Lake Mendota, south of Devil's Lake: the sail school, the Terrace and the Capitol on its south shore ---- */
export const MEND={x:-482,z:14,rx:54,rz:46,y:7};
export const mendD=(x,z)=>{const t=Math.atan2(z-MEND.z,x-MEND.x),w=1+.05*Math.sin(t*3+1)+.03*Math.sin(t*5);return(Math.hypot((x-MEND.x)/MEND.rx,(z-MEND.z)/MEND.rz)/w-1)*Math.min(MEND.rx,MEND.rz)};
export const TERRACE={x0:-518,x1:-482,z0:62,z1:80};
export const UNION={x:-500,z:92};
export const CAPITOL={x:-438,z:102};
export const MDOCK={x0:-456.6,x1:-453.4,z0:34,z1:61,y:8};
export const inMadison=(x,z,m=0)=>x>-540-m&&x<-414+m&&z>58-m&&z<122+m;
/* ---- Wisconsin Dells, north of Devil's Lake: a kart track and a wooden coaster on level ground ---- */
export const DELLS={x0:-566,x1:-376,z0:-538,z1:-382,y:17};
const DZ=-46;
export const KART={w:4.4,start:{x:-535,z:-404+DZ},pts:curve([[-545,-404],[-545,-440],[-536,-464],[-515,-470],[-500,-452],[-503,-430],[-521,-420],[-522,-402],[-505,-393],[-488,-402],[-478,-388],[-488,-373],[-515,-369],[-538,-372],[-545,-385],[-545,-404]].map(p=>[p[0],p[1]+DZ]),3).slice(0,-1)};
export const COASTER=(()=>{const Y=DELLS.y,src=[[-455,1.6,-352],[-432,1.6,-352],[-408,2.5,-353],[-394,7,-364],[-389,15,-386],[-389,25,-412],[-391,28,-426],[-397,23,-442],[-407,6,-456],[-423,3,-468],[-440,14,-470],[-457,16,-462],[-464,6,-446],[-455,3,-431],[-438,12,-421],[-423,14,-406],[-421,5,-390],[-433,4,-378],[-450,10,-381],[-466,9,-373],[-471,3,-359],[-466,1.6,-353]].map(p=>[p[0],p[1],p[2]+DZ]),
  P=[],n=src.length,cr=(a,b,q,d,t)=>.5*(2*b+(q-a)*t+(2*a-5*b+4*q-d)*t*t+(3*b-a-3*q+d)*t*t*t);
 for(let i=0;i<n;i++){const a=src[(i+n-1)%n],b=src[i],q=src[(i+1)%n],d=src[(i+2)%n],m=Math.max(2,Math.ceil(Math.hypot(q[0]-b[0],q[1]-b[1],q[2]-b[2])/1.4));for(let k=0;k<m;k++){const p=[0,1,2].map(j=>cr(a[j],b[j],q[j],d[j],k/m));p[1]+=Y;P.push(p)}}
 const N=P.length,S=[0];for(let i=1;i<=N;i++){const a=P[i-1],b=P[i%N];S.push(S[i-1]+Math.hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2]))}
 /* which way is up: lean into the turns */
 let U=P.map((b,i)=>{const a=P[(i+N-4)%N],d=P[(i+4)%N],l1=Math.hypot(b[0]-a[0],b[2]-a[2])||1,l2=Math.hypot(d[0]-b[0],d[2]-b[2])||1,k=2/(l1+l2);return[clamp(((d[0]-b[0])/l2-(b[0]-a[0])/l1)*k*13,-.9,.9),1,clamp(((d[2]-b[2])/l2-(b[2]-a[2])/l1)*k*13,-.9,.9)]});
 for(let r=0;r<4;r++){const c=U;U=c.map((u,i)=>u.map((v,j)=>(c[(i+N-1)%N][j]+v*2+c[(i+1)%N][j])/4))}
 U=U.map((u,i)=>{const a=P[(i+N-1)%N],b=P[(i+1)%N],t=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],l=Math.hypot(...t);t.forEach((v,j)=>t[j]=v/l);const k=u[0]*t[0]+u[1]*t[1]+u[2]*t[2],q=u.map((v,j)=>v-t[j]*k),m=Math.hypot(...q)||1;return q.map(v=>v/m)});
 const near=p=>{let b=0,bd=1e9;P.forEach((q,i)=>{const d=Math.hypot(q[0]-p[0],q[1]-Y-p[1],q[2]-p[2]);if(d<bd){bd=d;b=i}});return S[b]};
 return{n:'The Lumberjack',P,U,S,N,L:S[N],st:near([-448,1.6,-352+DZ]),lift:[near([-408,2.5,-353+DZ]),near([-390,25,-416+DZ])],station:{x:-448,z:-352+DZ}}})();
export function coastAt(c,s){s=((s%c.L)+c.L)%c.L;let a=0,b=c.N;while(b-a>1){const m=(a+b)>>1;if(c.S[m]<=s)a=m;else b=m}const f=(s-c.S[a])/(c.S[a+1]-c.S[a]||1),n=c.N,p=c.P[a],q=c.P[(a+1)%n],u=c.U[a],v=c.U[(a+1)%n],r=c.P[(a+2)%n],o=c.P[(a+n-1)%n];
 const t=[0,1,2].map(j=>lerp(q[j]-o[j],r[j]-p[j],f)),l=Math.hypot(...t)||1;return{p:p.map((k,j)=>lerp(k,q[j],f)),t:t.map(k=>k/l),u:u.map((k,j)=>lerp(k,v[j],f))}}
/* ---- House on the Rock: a house up a stone chimney, and the Infinity Room reaching out over the valley ---- */
export const HOTR=(()=>{const x=-512,z=-340,base=17;return{x,z,base,y:base+24,a:[x-28,z+50],b:[x-8,z+9],reach:48,valley:{x0:x+14,x1:x+58,z0:z-24,z1:z+24}}})();
export const inHOTR=(x,z,m=0)=>x>HOTR.x-36-m&&x<HOTR.x+62+m&&z>HOTR.z-28-m&&z<HOTR.z+56+m;
export function hotrH(x,z){const H=HOTR;if(x<H.x-32||x>H.x+64||z<H.z-14||z>H.z+54)return null;
 if(Math.abs(x-H.x)<12.5&&Math.abs(z-H.z)<10.5)return H.y;
 {const u=x-(H.x+12);if(u>=0&&u<=H.reach&&Math.abs(z-H.z)<3.1*(1-u/H.reach*.86))return H.y}
 {const dx=H.b[0]-H.a[0],dz=H.b[1]-H.a[1],l=Math.hypot(dx,dz),u=((x-H.a[0])*dx+(z-H.a[1])*dz)/l,v=((x-H.a[0])*-dz+(z-H.a[1])*dx)/l;if(u>-1&&u<l+1&&Math.abs(v)<2.3)return lerp(H.base,H.y,clamp(u/l,0,1))}
 return null}
/* ---- where the Rock used to be: the eclipse simulator, on a still lake that doubles it ---- */
export const ECL={x:-502,z:132,y:8,lake:{x:-546,z:132,rx:35,rz:27},seat:{x:-503,z:132},elev:.29};
export const eclD=(x,z)=>(Math.hypot((x-ECL.lake.x)/ECL.lake.rx,(z-ECL.lake.z)/ECL.lake.rz)-1)*Math.min(ECL.lake.rx,ECL.lake.rz);
export const inECL=(x,z,m=0)=>x>-598&&x<-474+m&&z>100-m&&z<164+m;
/* ---- cross country: a wide loop through the woods, out from the driveway and home again ---- */
export const XC={w:4.8,pts:curve([[-196,-204],[-176,-202],[-158,-212],[-150,-232],[-156,-254],[-172,-268],[-196,-272],[-220,-268],[-244,-258],[-260,-240],[-266,-214],[-258,-188],[-240,-176],[-218,-180],[-208,-196],[-196,-204]],4).slice(0,-1)};
export const xcD=(x,z)=>{if(x<-274||x>-142||z<-280||z>-168)return 99;const P=XC.pts;let d=99;for(let i=0;i<P.length;i++)d=Math.min(d,segD(x,z,P[i],P[(i+1)%P.length]));return d};
/* ---- the fly-in at Oshkosh, between the Chain and Superior: one long runway, a flight line, tents and a tower ---- */
export const AIR={x0:-336,x1:-40,z0:-524,z1:-398,y:8,rz:-484,rx0:-326,rx1:-54,hw:9};
export const inAIR=(x,z,m=0)=>inR(AIR,x,z,m);
export const onRunway=(x,z)=>x>AIR.rx0-2&&x<AIR.rx1+2&&Math.abs(z-AIR.rz)<AIR.hw;
/* what you can fly, parked nose to the runway: where each one waits */
export const PLANES=[{k:'cub',n:'Yellow taildragger',x:-246,z:-446},{k:'bip',n:'Stunt biplane',x:-222,z:-446},{k:'kit',n:'Kit plane',x:-198,z:-446},{k:'war',n:'Warbird',x:-172,z:-446},{k:'jet',n:'Fighter jet',x:-144,z:-446}];
export const FLIGHTLINE={x:-196,z:-432};
/* open country where the pickup can go anywhere it likes */
export const openLand=(x,z)=>x<-62&&!inCity(x,z,3)&&dlU(x,z).d>104&&chainSd(x,z)>12&&duneK(x,z)<.4&&!inLot(x,z,2)&&mendD(x,z)>9&&!inMadison(x,z)&&!inR(DELLS,x,z,6)&&!inHOTR(x,z,4)&&!inAIR(x,z,2)&&!inECL(x,z)&&xcD(x,z)>7&&z>-520;
export const PARKED={x:-203,z:44,yaw:.5};
/* ---- roads: kind 0 highway, 1 street ---- */
export const ROADS=[
 {n:'lsd',p:curve([[40,-352],[58,-322],[76,-278],[91,-234],[101,-210],[105,-182],[107,-150],[111,-100],[111,-50],[111,0],[111,50],[111,92],[108,118],[99,137],[84,146],[66,151.5],[52,164],[43,178],[40,194],[38,220],[37,240],[41,260],[44,268],[62,306],[104,344],[170,362],[250,366],[330,368],[410,368],[470,366],[514,362]])},
 {n:'i90',p:curve([[-150,-36],[-184,-52],[-232,-96],[-286,-122],[-330,-116],[-362,-106],[-396,-95],[-428,-86],[-458,-84]])},
 {n:'north',p:curve([[40,-352],[24,-296],[-30,-263],[-66,-270],[-96,-274],[-128,-278],[-160,-283],[-214,-290],[-262,-276],[-280,-210],[-286,-122]])},
 {n:'r66',p:curve([[-150,88],[-190,96],[-232,116],[-300,128],[-368,122],[-430,140],[-490,186],[-540,248]])},
 {n:'farm',p:curve([[-330,-116],[-318,-60],[-322,10],[-314,70],[-300,128]])},
 {n:'mke',p:curve([[91,-234],[108,-235],[128,-242],[150,-244],[158,-244.4]])},
 {n:'south',p:curve([[-300,128],[-296,200],[-260,262],[-200,318],[-116,320],[-40,300],[4,272],[44,268]])},
];
for(const x of SX){ROADS.push({n:'st',st:1,p:[[x,22],[x,148]]});ROADS.push({n:'st',st:1,p:[[x,-154],[x,x===4?-39:-21]]});if(x<20)ROADS.push({n:'st',st:1,p:[[x,-262],[x,-154]]})}
for(const x of[-48,-22,4])ROADS.push({n:'st',st:1,p:[[x,148],[x,238]]});
for(const z of SZS)ROADS.push({n:'st',st:1,p:[[-50,z],[z===24||z===136?110:58,z]]});
for(const z of SZN)ROADS.push({n:'st',st:1,p:[[z>-80?-56:-70,z],[108,z]]});
for(const z of[-186,-210,-236])ROADS.push({n:'st',st:1,p:[[-84,z],[12,z]]});
for(const z of[160,184,208,234])ROADS.push({n:'st',st:1,p:[[-54,z],[36,z]]});
for(const x of[-146,-120])ROADS.push({n:'st',st:1,p:[[x,-52],[x,160]]});ROADS.push({n:'st',st:1,p:[[-94,8],[-94,160]]});
for(const z of[-36,-12,12,44,66,88,112,136,158])ROADS.push({n:'st',st:1,p:[[-148,z],[z===-36?-96:z===-12?-88:-87,z]]});
ROADS.push({n:'sup',p:curve([[40,-352],[30,-392],[34,-440],[10,-496],[-30,-530],[-58,-552]])});
ROADS.push({n:'dells',p:curve([[-262,-276],[-296,-291],[-336,-300],[-374,-322],[-398,-354],[-420,-378],[-446,-388]])});
ROADS.push({n:'air',p:curve([[34,-440],[8,-424],[-20,-410],[-60,-408]])});
export const TRAILS=[
 {n:'xc',p:[...XC.pts,XC.pts[0]]},
 {n:'lake',p:curve([[60,-300],[84,-252],[98,-206],[106,-160],[113,-130],[119.5,-112],[120.5,-92],[119.5,-70],[116,-50]],5)},
 {n:'dog',p:curve([[18,-212],[24,-224],[40,-232],[52,-248],[30,-250],[20,-238],[24,-224]])},
 {n:'park',p:curve([[66,-170],[64,-190],[64,-214],[72,-236],[90,-226],[94,-200],[88,-176],[66,-170]])},
 {n:'grant',p:curve([[62,50],[76,58],[90,70],[90,90],[88,98]])},{n:'grant2',p:curve([[88,126],[88,140],[84,151]])},{n:'grant3',p:[[60,112],[72,112]]},
 {n:'eastb',p:curve([[-430,-108],[-408,-116],[-392,-130],[-386,-152],[-392,-172],[-390,-196],[-384,-220],[-390,-244],[-396,-268],[-412,-294],[-434,-300],[-446,-300]])},
 {n:'westb',p:curve([[-470,-108],[-500,-116],[-520,-136],[-527,-162],[-524,-184],[-522,-208],[-515,-234],[-507,-256],[-500,-288],[-480,-300],[-458,-300]])},
 {n:'northb',p:curve([[-446,-300],[-458,-303],[-480,-300]])},
 {n:'acres',p:curve([[-386,125],[-364,158],[-330,204],[-320,248],[-330,276],[-350,283]])},
 {n:'dune',p:curve([[288,350],[300,334],[322,322],[346,318]])},
];
/* bridges you can ride: from a to b, H deck height, ramp length in from each end */
export const DECKS=[
 {n:'Lake Shore Drive',k:'plain',a:[111,-38],b:[111,38],hw:5,H:9.8,ramp:24},
 {n:'DuSable Bridge',k:'basc',a:[58,-21.5],b:[58,22],hw:5.4,H:8.6,ramp:7,grand:1},
 {n:'State Street',k:'basc',a:[30,-21.5],b:[30,22],hw:4.4,H:8.4,ramp:7},
 {n:'Clark Street',k:'basc',a:[-22,-21.5],b:[-22,22],hw:4.4,H:8.4,ramp:7},
 {n:'Wells Street',k:'basc',a:[-48,-21.5],b:[-48,22],hw:4.6,H:8.4,ramp:7},
 {n:'Lake Street',k:'basc',a:[-87,44],b:[-50,44],hw:4.2,H:8.4,ramp:6},
 {n:'Adams Street',k:'basc',a:[-87,88],b:[-50,88],hw:4.2,H:8.4,ramp:6},
 {n:'Harrison Street',k:'basc',a:[-87,136],b:[-50,136],hw:4.2,H:8.4,ramp:6},
 {n:'Kinzie Street',k:'basc',a:[-96,-36],b:[-57,-36],hw:4.2,H:8.4,ramp:6},
 {n:'Chicago Avenue',k:'basc',a:[-110,-108],b:[-72,-108],hw:4.2,H:8.4,ramp:6},
 {n:'Fullerton',k:'basc',a:[-135,-186],b:[-95,-186],hw:4.2,H:8.4,ramp:6},
 {n:'Station ramp',k:'ramp',a:[-34,47.9],b:[16,47.9],hw:2.1},
 {n:'Addison ramp',k:'ramp',a:[-53.6,-130],b:[-53.6,-183],hw:2.1},
 {n:'Irving ramp',k:'ramp',a:[-88,-190],b:[-52,-190],hw:2.1},
 {n:'Fullerton ramp',k:'ramp',a:[0,-160],b:[-44,-160],hw:2.1},
 {n:'Merchandise ramp',k:'ramp',a:[0,-34],b:[-44,-34],hw:2.1},
 {n:'Quincy ramp',k:'ramp',a:[-4,61.8],b:[-47.4,61.8],hw:2.1},
 {n:'Wabash ramp',k:'ramp',a:[34.3,132],b:[34.3,95],hw:2.1},
 {n:'Harrison ramp',k:'ramp',a:[67,115.8],b:[23,115.8],hw:1.9},
];
/* the ramps up to the L open out at the bottom so they are easy to find with a front wheel */
export const deckHw=(d,u)=>d.k==='ramp'&&u<9?d.hw+1.7*Math.pow(1-clamp(u/9,0,1),1.3):d.hw;
export const deckU=(d,x,z)=>{const dx=d.b[0]-d.a[0],dz=d.b[1]-d.a[1],L=Math.hypot(dx,dz);return[((x-d.a[0])*dx+(z-d.a[1])*dz)/L,((x-d.a[0])*-dz+(z-d.a[1])*dx)/L,L]};
/* kickers: x, z, heading the rider travels (0 = north, + turns left like yaw), length, height, half width, kind */
export const KICKS=[
 [58,-92,0,6,2,2.4,'diy'],[4,78,3.1416,6,2,2.4,'diy'],[-22,-72,0,6,2,2.4,'diy'],[44,24,1.5708,6,2,2.2,'diy'],[-9,88,1.5708,6,2.1,2.4,'diy'],[30,-70,3.1416,6,2,2.4,'diy'],[58,64,0,6,2,2.4,'diy'],[4,-112,0,6,2.1,2.4,'diy'],[30,126,0,6,2,2.4,'diy'],[84,-84,1.5708,6,2,2.4,'diy'],
 [-10,16.6,1.5708,5,1.7,1.8,'diy'],[76,16.6,-1.5708,5,1.7,1.8,'diy'],[-120,70,0,6,2.2,2.4,'diy'],[-134,112,1.5708,6,2.1,2.4,'diy'],[4,196,3.1416,6,2.2,2.4,'diy'],[-9,208,1.5708,6,2.1,2.4,'diy'],[82,142,.2,5,1.7,2.2,'diy'],[136.2,-92,-1.5708,8,2.4,2.8,'pier'],
 [26,-246,-1.4,3,.9,1.3,'wood'],[46,-224,1.6,3,.9,1.3,'wood'],[36,-240,2.6,2.6,.8,1.2,'wood'],[54,-236,.3,3,1,1.3,'wood'],[22,-240,.2,2.4,.7,1.2,'wood'],[44,-246,1.2,2.6,.8,1.2,'wood'],[32,-228,-.6,2.6,.8,1.2,'wood'],
 [-389,-160,.1,7.5,2.4,3.2,'dirt'],[-391,-190,-.1,7.5,2.6,3.2,'dirt'],[-386,-226,.2,7.5,2.8,3.2,'dirt'],[-398,-259,.5,7.5,2.8,3.2,'dirt'],[-525.5,-172,-.12,7.5,2.6,3.2,'dirt'],[-522.5,-201,-.1,7.5,2.8,3.2,'dirt'],[-522,-139.2,.54,7.5,2.8,3.2,'dirt'],
 [-398,283,1.5708,15,4.3,7,'tour'],[-426,283,-1.5708,15,4.3,7,'tour'],[-446,309,-.9,9,2.4,5,'tour'],[-378,257,2.2,9,2.4,5,'tour'],[-430,312,1.5708,5,1.1,5,'tour'],[-394,254,1.5708,5,1.1,5,'tour'],
 [-350,53,0,10,2.4,4.6,'berm'],[-406,53,3.1416,10,2.4,4.6,'berm'],[-224,204,0,10,2.4,4.6,'berm'],
 [150,340,-1.5,15,6,5.5,'sand'],[212,346,-1.57,16,6.4,5.5,'sand'],[330,348,-1.57,16,6.4,5.5,'sand'],[392,346,-1.57,17,7,6,'sand'],[262,262,-1.95,14,5.4,5,'sand'],[348,234,-1.8,14,5.4,5,'sand'],[60,344,-2.4,13,5,5,'sand'],
];
/* which of them can be hit from either end */
export const twoWay=k=>k[6]!=='dirt'&&k[6]!=='pier'&&k[6]!=='berm'&&k[6]!=='tour';
/* the ones out in the country are heaped earth or blown sand: they rise, break at a wandering lip and melt into the ground at the sides */
export const natural=k=>k[6]==='dirt'||k[6]==='sand'||k[6]==='berm'||k[6]==='tour';
export function moundH(k,x,z){const fx=-Math.sin(k[2]),fz=-Math.cos(k[2]),v=(x-k[0])*fz-(z-k[1])*fx,s=k[0]*1.7+k[1],B=k[3]*(k[6]==='sand'?1:.62),u=(x-k[0])*fx+(z-k[1])*fz+Math.sin(v*.9+s)*.22+v*v*.03;if(u<-k[3]||u>B)return 0;const c=Math.abs(v+Math.sin(u*.55+s)*.35)/k[5];if(c>1.4)return 0;const a=u<0?Math.pow(1+u/k[3],1.5):Math.pow(1-u/B,1.35);return k[4]*a*(1-sm(.42,1.4,c))*(1+(noise(x*.55+7,z*.55)-.5)*.5*sm(.3,.9,c))}
/* floating ramps, two back to back: x, z of the ridge, heading, length of each side, height, half width */
export const WRAMPS=[
 [84,1,1.5708,9,2.9,3.6],[4,-2,1.5708,9,2.9,3.6],[-34,3,-1.5708,9,2.9,3.6],[-68,62,3.1416,9,2.9,3.4],[-68,112,0,9,2.9,3.4],[-82,-54,.27,9,2.9,3.4],[-92.5,-90,3.24,9,2.9,3.4],[-117,-204,.2,9,2.9,3.4],
 [222,-86,1.57,10,3.3,4.4],[176,40,0,10,3.3,4.4],[206,-128,2.4,10,3.3,4.4],[226,72,1.1,10,3.3,4.4],[196,-52,-.6,10,3.3,4.4],
 [312,-128,-1.2,14,4.2,6.4],[318,72,-1.57,14,4.2,6.4],[330,-196,.5,14,4.2,6.4],[470,96,.9,14,4.2,6.4],
 [-52,-346,1.57,11,3.4,4.6],[-28,-342,.2,11,3.4,4.6],[-112,-324,1.4,11,3.4,4.6],[-146,-352,.7,11,3.4,4.6],[-206,-336,1.5,11,3.4,4.6],[-200,-362,-.8,10,3.3,4.4],[-292,-318,.1,11,3.4,4.6],[-296,-352,1.4,11,3.4,4.6],
 [-446,-166,.1,10,3.2,4.2],[-468,-232,3.0,10,3.2,4.2],
];
export const PADS=[{x:218,z:-27,n:'Navy Pier'},{x:12.5,z:-24.5,n:'Marina City',roof:1},{x:-35,z:100,n:'Willis Tower',roof:1},{x:98,z:139,n:'Grant Park'},{x:163,z:226,n:'Meigs Field'},{x:119,z:192,n:'Soldier Field'},{x:86,z:-166,n:'Lincoln Park'},{x:-107,z:26,n:'West Loop',roof:1},{x:-430,z:-96,n:'Devil’s Lake'},{x:-66,z:-290,n:'Chain O’ Lakes'},{x:288,z:350,n:'Indiana Dunes'},{x:106,z:-258,n:'Milwaukee'},{x:20,z:262,n:'South Side'},{x:-226,z:134,n:'Route 66'},{x:44,z:-120,n:'875 North Michigan',roof:1}];
/* four red stars hang in the sky, a flag to fly through */
export const STARS=[[-6,212,92],[8,168,112],[24,124,130],[42,82,146]];
export const LADLE={x:74,z:62};
/* thirteen friendship bracelets */
export const BANDS=[[-9,-32,'cob'],[88,112,0],[92,45,0],[150,-27,0],[190,170,0],[-49.6,-120,'L'],[-20,16,0],[34,-206,0],[-9,-249,0],[-503,-196,0],[-128,-348,0],[424,288,0],[-254,34,0]];
/* the sailing club's dock, off the end of the concrete beach */
export const DOCK={x0:136.5,x1:152,z0:-77.3,z1:-74.7,y:1.2};
/* a house on the North Shore where somebody is definitely home */
export const HOUSE={x:47,z:-306};
export const SHELL={x:92,z:55.6};
/* travel map */
export const SPOTS=[
 {n:'Chicago River',s:'Jet ski the canyon',l:[52,30],x:96,z:0,yaw:1.5708,k:'river'},
 {n:'Marina City',s:'Ride the corn cob spiral',l:[-64,-22],x:-5.6,z:-41,yaw:3.1416,k:'city'},
 {n:'Millennium Park',s:'The symphony is rehearsing',l:[94,46],x:60,z:47,yaw:-1.9,k:'city'},
 {n:'The Ages Tour',s:'Soldier Field, sold out',l:[-66,8],x:78,z:246,yaw:0,k:'stad'},
 {n:'Navy Pier',s:'Stroll out to the helicopter',l:[34,20],x:196,z:-24,yaw:-1.5708,k:'pier'},
 {n:'Concrete Beach',s:'Sun, steps, big ramp',l:[40,-46],x:121,z:-92,yaw:-1.5708,k:'city'},
 {n:'Sailing Dock',s:'Club dinghies off the beach',l:[96,-4],x:158,z:-76,yaw:-1.35,k:'lake',boat:'tech'},
 {n:'Party Yacht',s:'Big swells past the harbor',l:[96,30],x:296,z:-60,yaw:-1.5708,k:'lake'},
 {n:'Milwaukee',s:'Champions, and a home run derby',l:[30,20],x:152,z:-296,yaw:0,k:'mke'},
 {n:'Lincoln Park',s:'RC car versus dogs',l:[-22,-4],x:40,z:-226,yaw:.4,k:'park'},
 {n:'The L',s:'Up the ramp at Addison',l:[-76,0],x:-53.4,z:-126,yaw:0,k:'city'},
 {n:'Devil’s Lake',s:'Learn to sail, then cliff dive',l:[0,84],x:-458,z:-140,yaw:0,k:'devil'},
 {n:'Cascade',s:'Ski, board or sled down to the lake',l:[-16,-6],x:-497,z:-268,yaw:.76,k:'devil'},
 {n:'Sunburst',s:'The mountain across the water',l:[40,-10],x:-416,z:-269,yaw:-.98,k:'devil'},
 {n:'Chain O’ Lakes',s:'Pontoon boat stunts',l:[-20,-4],x:-14,z:-344,yaw:1.6,k:'chain'},
 {n:'The Dunes',s:'Sand dirt bike',x:240,z:352,yaw:-1.35,k:'dunes'},
 {n:'Thunder Acres',s:'Monster truck stunt track',l:[-32,30],x:-370,z:283,yaw:1.5708,k:'farm'},
 {n:'The Driveway',s:'Pickup hoops with the neighbors',l:[-40,26],x:-196,z:-226,yaw:0,k:'farm'},
 {n:'Green Bay',s:'Run one back at Lambeau Field',l:[52,8],x:150,z:-386,yaw:0,k:'mke'},
 {n:'Lake Mendota',s:'Sail school, the Terrace, the Capitol',l:[24,34],x:-470,z:22,yaw:-1.6,k:'devil',boat:'tech'},
 {n:'Lake Superior',s:'Kayak the painted cliffs and arches',l:[-30,44],x:-72,z:-592,yaw:1.5708,k:'lake'},
 {n:'Wisconsin Dells',s:'Go-karts and a wooden coaster',l:[10,-6],x:-462,z:-386,yaw:0,k:'farm'},
 {n:'House on the Rock',s:'Walk out on the Infinity Room',l:[52,30],x:-536,z:-286,yaw:-.45,k:'farm'},
 {n:'Eclipse Lake',s:'Watch a total eclipse, twice over',l:[46,26],x:-489,z:146,yaw:1.2,k:'farm'},
 {n:'Oshkosh Fly-In',s:'Planes and jets to fly',l:[-46,4],x:-196,z:-420,yaw:0,k:'farm'},
 {n:'Back Forty',s:'Farm pickup by the corn maze',l:[-14,-6],x:-195,z:44,yaw:1.5708,k:'farm'},
 {n:'Route 66',s:'Holiday polka van to Wisconsin',l:[0,16],x:-236,z:117,yaw:1.35,k:'road'},
];
/* wide quarter pipes along the rim of the RC ground */
export const RCP=pipes([{a:[22,-254],b:[58,-254],R:8,H:5,top:5},{a:[60,-220],b:[32,-220],R:8,H:5,top:5}]);
