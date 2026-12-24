/* Ramblers Yosemite: where everything is. Used by the game and by tools/bake.mjs.
   +x is east (up-valley), -z is north, one unit is about a metre. The real valley, squeezed. */
import{pipes}from'../../shared/pipes.js';
export const X0=-429,Z0=-264,CELL=2.2,NX=390,NZ=240,X1=X0+NX*CELL,Z1=Z0+NZ*CELL;
export const TX=10,TZ=8,TCX=NX/TX,TCZ=NZ/TZ;
export const SUN=(()=>{const v=[-.52,.78,.36],l=Math.hypot(...v);return v.map(a=>a/l)})();   /* late afternoon from the south-west: the north wall glows */
export const clamp=(v,a,b)=>v<a?a:v>b?b:v,lerp=(a,b,t)=>a+(b-a)*t,sm=(a,b,v)=>{const t=clamp((v-a)/(b-a),0,1);return t*t*(3-2*t)};
export const hash=(x,z)=>{let n=(x|0)*374761393+(z|0)*668265263;n=(n^(n>>>13))*1274126177;n=n^(n>>>16);return(n>>>0)/4294967296};
export function noise(x,z){const i=Math.floor(x),j=Math.floor(z),f=x-i,g=z-j,u=f*f*(3-2*f),v=g*g*(3-2*g);return lerp(lerp(hash(i,j),hash(i+1,j),u),lerp(hash(i,j+1),hash(i+1,j+1),u),v)}
export const fbm=(x,z)=>noise(x,z)*.55+noise(x*2.1+7,z*2.1)*.27+noise(x*4.3,z*4.3+3)*.18;
export function rng(a){return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
export const segD=(px,pz,a,b)=>{const dx=b[0]-a[0],dz=b[1]-a[1],t=clamp(((px-a[0])*dx+(pz-a[1])*dz)/(dx*dx+dz*dz),0,1);return Math.hypot(px-a[0]-dx*t,pz-a[1]-dz*t)};
export const lineD=(x,z,p)=>{let d=1e9;for(let i=1;i<p.length;i++)d=Math.min(d,segD(x,z,p[i-1],p[i]));return d};
export function curve(p,step=4){const out=[];for(let i=0;i<p.length-1;i++){const a=p[Math.max(0,i-1)],b=p[i],c=p[i+1],d=p[Math.min(p.length-1,i+2)],n=Math.max(1,Math.ceil(Math.hypot(c[0]-b[0],c[1]-b[1])/step));
  for(let k=0;k<n;k++){const t=k/n,t2=t*t,t3=t2*t,f=q=>.5*(2*b[q]+(c[q]-a[q])*t+(2*a[q]-5*b[q]+4*c[q]-d[q])*t2+(3*b[q]-a[q]-3*c[q]+d[q])*t3);out.push([f(0),f(1)])}}out.push(p[p.length-1].slice());return out}

/* ---- water: the Merced (level 0), Mirror Lake and Tenaya Creek ---- */
export const rz=x=>21*Math.sin(x*.0163+.5)+13*Math.sin(x*.041+2)+5*Math.sin(x*.0067+1.3);   /* long loops with shorter wiggles */
export const RW=14.5;
export const LAKE={x:250,z:-66,r:44};
export const TENAYA=curve([[LAKE.x-30,LAKE.z+24],[205,-32],[186,-6],[178,rz(178)]],5);
export const riverSd=(x,z)=>{const s=(rz(x+1)-rz(x-1))/2;return Math.abs(z-rz(x))/Math.sqrt(1+s*s)-RW};
export const lakeSd=(x,z)=>Math.hypot(x-LAKE.x,(z-LAKE.z)*1.12)-LAKE.r;
export const waterSd=(x,z)=>Math.min(riverSd(x,z),lakeSd(x,z),lineD(x,z,TENAYA)-7)-(noise(x*.08,z*.08)-.5)*4;

/* ---- the walls ---- */
export const northEdge=x=>-120+(noise(x*.016,3.1)-.5)*14;
export const southEdge=x=>122+(noise(x*.016,8.7)-.5)*14;
export const ELCAP={x0:-232,x1:-138,cx:-185,h:126,back:-182};
export const elcapFace=x=>-106+9*Math.max(0,1-((x-ELCAP.cx)/47)**2);
export const HALF={x:352,z:56,r:58,h:136};
export const HN={x:-.622,z:-.783},HT={x:-.783,z:.622};        /* the way the sheer face looks, and "right" when you face it */
export const GLACIER={x0:166,x1:214,face:102,h:106};
/* towers and domes: x, z, radius, height, round(1) or pointed(0) */
export const PEAKS=[[-150,114,13,94,0],[-131,121,11,108,0],[-173,124,14,80,0],[22,118,20,98,0],[-96,-152,32,106,1],[-72,-144,27,122,0],[-49,-137,23,136,0],
 [172,-166,44,114,1],[-318,-146,30,96,1],[262,154,40,104,1],[-340,150,30,82,1],[402,-60,30,110,1],[110,160,34,92,1]];
export const GROVE={x:-345,z:-72,r:46},TUNNELTREE={x:-342,z:-66};
export const VIEW={x:-388,z:96,r:24,y:22},TARGET={x:20,z:52};
export const CAMP={x:-28,z:94};

/* ---- open ground ---- */
export const MEADOWS=[{n:"Cook's Meadow",x0:-6,x1:126,z0:-57,z1:-8},{n:'El Capitan Meadow',x:-188,z:-48,r:25},{n:'Sentinel Meadow',x:-102,z:46,r:25}];
export const meadowD=(q,x,z)=>q.r?Math.hypot(x-q.x,z-q.z)-q.r:Math.max(q.x0-x,x-q.x1,q.z0-z,z-Math.min(q.z1,rz(x)-RW-4));
export const meadowAt=(x,z,m=0)=>MEADOWS.find(q=>meadowD(q,x,z)<m);
export const VILLAGE=[[62,-90],[76,-104],[92,-92],[108,-106],[124,-92],[140,-108],[46,-106]];

/* ---- roads: the one way loop and a cross over ---- */
export const ROADS=[
 {n:'loop',p:curve([[160,-74],[95,-69],[30,-72],[-45,-70],[-110,-80],[-180,-80],[-250,-72],[-302,-56],[-322,-20],[-322,30],[-304,58],[-250,68],[-180,69],[-100,74],[-20,70],[60,73],[130,65],[160,46],[167,12],[167,-40],[160,-74]],5)},
 {n:'cross',p:curve([[-148,-80],[-148,-40],[-148,30],[-148,70]],5)},
];
const arch=(x,n)=>({n,k:'arch',a:[x,rz(x)-31],b:[x,rz(x)+31],hw:3.8,H:12.5,ramp:19});
const road=(x,n)=>({n,k:'road',a:[x,rz(x)-31],b:[x,rz(x)+31],hw:5,H:9,ramp:17});
export const ARCHX=[-236,-61,128];
export const DECKS=[road(-322,'Pohono Bridge'),road(-148,'El Capitan Bridge'),road(167,'Sugar Pine Bridge'),arch(-236,'West Arch'),arch(-61,'Sentinel Arch'),arch(128,'Ahwahnee Arch')];
export const deckU=(d,x,z)=>{const dx=d.b[0]-d.a[0],dz=d.b[1]-d.a[1],L=Math.hypot(dx,dz);return[((x-d.a[0])*dx+(z-d.a[1])*dz)/L,((x-d.a[0])*-dz+(z-d.a[1])*dx)/L,L]};

export const TRAILS=[
 {n:'north',p:curve([[-358,-52],[-318,-90],[-232,-94],[-186,-88],[-136,-96],[-72,-102],[-8,-94],[24,-100],[44,-118],[100,-117],[156,-110],[184,-112],[206,-118],[252,-117],[298,-106],[316,-78],[316,-32],[330,-10]])},
 {n:'south',p:curve([[-356,90],[-314,80],[-280,98],[-220,94],[-160,98],[-100,102],[-52,94],[-28,100],[40,100],[104,92],[152,100],[196,92],[228,72],[234,66],[286,66],[302,30],[322,6]])},
 ...ARCHX.map((x,i)=>({n:'arch'+i,p:curve([[x+(i-1)*4,-98],[x,-60],[x,rz(x)],[x,60],[x-(i-1)*4,96]])})),
 {n:'grove',p:curve([[-318,-90],[-332,-82],[-342,-66],[-354,-50],[-362,-30],[-344,-14],[-322,-12]])},
 {n:'view',p:curve([[-314,80],[-346,86],[-364,100],[-376,108],[-388,96]])},
 {n:'camp',p:curve([[-28,100],[-28,86],[-24,72]])},
];
/* wave rocks: granite whose skirt curls up like a quarter pipe all the way round. Ride up any side, go straight up, come back down the way you came.
   x, z, reach, height. Some stand free, some bulge out of the walls so you land heading back into the valley. */
export const WAVES=[[-259,36,14,8],[94.1,50.1,14,8],[-263,-33.1,14,8],[-41,-38,13,7.5],[244,93,13,10],[274,93,13,10],[-300,-116.6,15,9],[-20,-117.2,15,9],[-228,119.6,15,9],[-118,123.1,15,9],[44,124.4,15,9],[-399.2,22.3,16,10],[340,-52,14,9]];
export const waveD=(x,z)=>{let d=99;for(const w of WAVES)d=Math.min(d,Math.hypot(x-w[0],z-w[1])-w[2]);return d};
/* rock humps and hummocks to jump from any side: x, z, reach, height */
export const HUMPS=[[28,-33.5,7,2.2],[51,-38,8,2.6],[72,-24,8,2.6],[110,-41,8,2.4],[-194,-46,8,2.6],[-100,53,8,2.6],[-224,92.7,10,3.2],[-132,100,9,3],[66,97,10,3.2],[150,100,9,2.8],[-270,-92,10,3.2],[-44,-99,9,2.8],[210,-117,8,2.6],[-288.7,-9.5,10,3.4],[58,46,9,3],[-286.9,-29.4,10,3.4],[-68,44,8,2.6],[-100,0.2,9,3],[40.9,42.6,9,3],[196,24,10,3.4],[297.7,-31.1,10,3.4],[-361,40.9,10,3.4]];
export const humpD=(x,z)=>{let d=99;for(const w of HUMPS)d=Math.min(d,Math.hypot(x-w[0],z-w[1])-w[2]);return d};
const E=-1.5708,We=1.5708;
export const KICKS=[];   /* every jump is part of the land now */
export const SPOTS=[
 {n:'Tunnel View',l:[20,20],s:'Where the trip begins',x:-384,z:96,yaw:-1.5708,k:'top'},
 {n:'Camp',s:'Tent, fire and the pup',x:-28,z:82,yaw:0,k:'camp'},
 {n:'El Capitan',l:[-20,26],s:'Climb, then glide',x:-185,z:-84,yaw:0,k:'cliff'},
 {n:'Merced River',l:[0,8],s:'eFoil under the arches',x:-75,z:rz(-75),yaw:Math.atan2(1,(rz(-74)-rz(-76))/2),k:'river'},
 {n:'Mirror Lake',s:'Carve the long swell',x:232,z:-60,yaw:E,k:'lake'},
 {n:'Yosemite Falls',l:[0,-20],s:'Walk into the spray',x:64,z:-108,yaw:0,k:'falls'},
 {n:"Cook's Meadow",l:[20,0],s:'RC car country',x:10,z:-34,yaw:E,k:'meadow'},
 {n:'Half Dome',s:'The big face',x:300,z:12,yaw:-2.47,k:'cliff'},
 {n:'Glacier Point',s:'Base jump the south side',x:190,z:110,yaw:0,k:'top'},
 {n:'Sequoia Grove',l:[10,-10],s:'Ride through a giant',x:-330,z:-84,yaw:2.3,k:'grove'},
];
export const trailD=(x,z)=>{let d=99;for(const t of TRAILS)d=Math.min(d,lineD(x,z,t.p));return d};
/* wide quarter pipes along the rim of the RC ground */
export const RCP=pipes([{a:[60,-26],b:[2,-26]},{a:[118,-26],b:[84,-26]},{a:[4,-41],b:[38,-41]},{a:[64,-41],b:[98,-41]},{a:[-177,-60],b:[-177,-36],side:-1,R:8,H:4.8,top:5,back:5},{a:[-114,35],b:[-90,35],R:8,H:4.8,top:5,back:5}]);
