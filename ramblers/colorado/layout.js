/* Ramblers Colorado: where everything is. Used by the game and by tools/bake.mjs.
   +x is east, -z is north, one unit is about a metre. The real state, squeezed hard, and lying the way it really does:
   the plains, Denver and the airport in the east, Boulder and Estes Park up the Front Range, Summit County and Winter Park over the Divide,
   Aspen and the Bells in the middle, the San Juans, Durango and the hot springs in the south west, the sand dunes under the Sangre de Cristo.
   Places are written in plan units and scaled by Q (P for a list, k for one number); sizes are in metres. */
import{pipes}from'../../shared/pipes.js';
export const Q=1.16,k=v=>+(v*Q).toFixed(1),P=a=>a.map(p=>[k(p[0]),k(p[1]),...p.slice(2)]);
export const X0=-696,Z0=-487,CELL=2.9,NX=480,NZ=340,X1=X0+NX*CELL,Z1=Z0+NZ*CELL;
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
const river=(o)=>{o.p=curve(P(o.pts),5);const S=[0];for(let i=1;i<o.p.length;i++)S.push(S[i-1]+Math.hypot(o.p[i][0]-o.p[i-1][0],o.p[i][1]-o.p[i-1][1]));o.S=S;o.L=S[S.length-1];o.d=o.drops.map(q=>{const s=q[0]*o.L,[x,z]=o.p[S.findIndex(v=>v>=s)];return{s,h:q[1],len:q[2],a:q[3],n:q[4],x,z}});o.end=o.top-o.d.reduce((a,q)=>a+q.h,0);return o};
/* nearest point of a river: distance, how far along, which side (+ right of the flow), flow direction */
export function riverAt(o,x,z,m=1e9){const p=o.p,b=o.bb||(o.bb=box(p));if(m<1e9&&(x<b[0]-m||x>b[1]+m||z<b[2]-m||z>b[3]+m))return null;let best=1e9,s=0,u=0,fx=1,fz=0;for(let i=1;i<p.length;i++){const a=p[i-1],dx=p[i][0]-a[0],dz=p[i][1]-a[1],l=Math.hypot(dx,dz)||1,t=clamp(((x-a[0])*dx+(z-a[1])*dz)/(l*l),0,1),qx=x-a[0]-dx*t,qz=z-a[1]-dz*t,d=qx*qx+qz*qz;if(d<best){best=d;s=o.S[i-1]+l*t;fx=dx/l;fz=dz/l;u=qx*-fz+qz*fx}}return[Math.sqrt(best),s,u,fx,fz]}
export const levelAt=(o,s)=>{let y=o.top;for(const q of o.d)y-=q.h*sm(q.s-q.len/2,q.s+q.len/2,s);return y};
/* standing waves: they build at the foot of each drop and die away downstream */
export const rapAt=(o,s)=>{let a=o.ripple||0;for(const q of o.d)a=Math.max(a,q.a*sm(q.s-q.len*.5-4,q.s+q.len*.5+3,s)*(1-sm(q.s+16+q.a*9,q.s+34+q.a*22,s)));return a};

export const ARK=river({n:'Arkansas River',ride:'raft',w:9.5,top:57,ripple:.10,pts:[[44,-118],[52,-90],[62,-52],[70,-12],[92,28],[128,52],[168,62],[212,58],[256,66],[300,68],[346,62],[392,64],[440,78],[500,86],[560,80],[640,84]],
 drops:[[.10,4.6,12,.85,'The Numbers'],[.17,3.6,10,.9,'Pine Creek'],[.24,3.8,11,.8,'Zoom Flume'],[.32,4.2,11,1.0,'Seven Stairs'],[.40,3.8,10,.85,'Big Bend'],[.47,4.4,11,1.05,'Sunshine Falls'],[.525,4.4,11,1.15,'Sledgehammer'],[.58,4.6,11,1.25,'Boat Eater'],[.65,4,11,.9,'Parkdale'],[.73,3.2,11,.7,'Last Chance']]});
export const GUN=river({n:'Gunnison River',ride:'raft',w:8.5,top:41,ripple:.08,pts:[[-190,70],[-214,64],[-248,46],[-282,34],[-316,36],[-350,24],[-392,14],[-430,-4],[-480,-16],[-540,-34],[-640,-42]],
 drops:[[.16,4,11,.9,'S.O.B. Rapid'],[.28,4.4,11,1.1,'The Narrows'],[.38,3.6,10,.9,'Painted Wall'],[.52,3.6,11,.9,'Chukar'],[.68,3.2,11,.75,'Dominguez']]});
export const ANI=river({n:'Animas River',ride:'jet',w:6.2,top:66,ripple:.05,pts:[[-334,212],[-344,238],[-354,262],[-356,286],[-370,310],[-392,330],[-406,352],[-402,380],[-412,440]],
 drops:[[.13,4,8,.5,'No Name Rapid'],[.24,4.4,8,.55,'Ten Mile'],[.36,4.6,9,.5,'Broken Bridge'],[.47,4.6,8,.55,'Rockwood Falls'],[.58,4.2,8,.5,'Smelter Rapid'],[.72,3.6,8,.4,'Santa Rita']]});
/* Medano Creek: a shallow sheet of water at the foot of the dunes. You splash through it */
export const MED=river({n:'Medano Creek',ride:null,w:4.2,top:36,pts:[[310,170],[298,186],[291,210],[288,238],[284,264],[270,288],[246,302],[214,310],[184,318]],
 drops:[[.12,2,8,.12],[.26,2,8,.12],[.42,2,8,.12],[.58,1.6,8,.12],[.76,1.4,8,.12]]});
export const RIVERS=[ARK,GUN,ANI,MED],BOATED=[ARK,GUN,ANI];
/* the big reservoir in Summit County */
export const LAKE={x:k(106),z:k(-160),rx:86,rz:47,y:50};
export const lakeSd=(x,z)=>{const dx=(x-LAKE.x)/LAKE.rx,dz=(z-LAKE.z)/LAKE.rz;if(Math.abs(dx)>1.6||Math.abs(dz)>1.7)return 1e9;const a=Math.atan2(dz,dx),w=1+.09*Math.sin(a*3+1)+.07*Math.sin(a*5+.4)+.04*Math.sin(a*9);return(Math.hypot(dx,dz)/w-1)*LAKE.rz};
/* small high lakes, each at its own height */
export const TARNS=[{n:'Maroon Lake',x:k(-140),z:k(-78),rx:27,rz:17,y:58},{n:'Grand Lake',x:k(118),z:k(-338),rx:30,rz:20,y:47},{n:'Lake Estes',x:k(306),z:k(-346),rx:24,rz:14,y:43},{n:'Trout Lake',x:k(-452),z:k(236),rx:19,rz:13,y:57}];
export const tarnAt=(x,z,m=0)=>{for(const t of TARNS){const d=(Math.hypot((x-t.x)/t.rx,(z-t.z)/t.rz)-1)*t.rz;if(d<m)return t}return null};
export const tarnSd=(x,z)=>{let d=1e9;for(const t of TARNS)d=Math.min(d,(Math.hypot((x-t.x)/t.rx,(z-t.z)/t.rz)-1)*t.rz);return d};
export const wob=(x,z)=>(noise(x*.08,z*.08)-.5)*3;
export const rivSd=(o,x,z,m=90)=>{const q=riverAt(o,x,z,m);return q?q[0]-o.w-(o===MED?0:wob(x,z)):1e9};
export const waterSd=(x,z)=>Math.min(rivSd(ARK,x,z),rivSd(GUN,x,z),rivSd(ANI,x,z),rivSd(MED,x,z),lakeSd(x,z)-wob(x,z),tarnSd(x,z)-wob(x,z));
export const inLake=(x,z)=>lakeSd(x,z)<4;
export const nearMed=(x,z)=>x>200&&x<370&&z>185&&z<380&&rivSd(MED,x,z,20)<11;
/* ================= the lie of the land ================= */
export const hogX=z=>k(338)+(noise(z*.012,3.3)-.5)*26+14*sm(-20,20,z)-48*Math.exp(-(((z-k(-290))/56)**2));                              /* where the mountains stop and the plains begin */
export const slvD=(x,z)=>(Math.hypot((x-k(168))/k(118),(z-k(252))/k(118))-1)*k(118);           /* the San Luis Valley: flat, dry and high */
/* how high the country lies before the mountains are put on it */
export const baseY=(x,z)=>{const p=sm(hogX(z)+34,hogX(z)-26,x);let hi=48;hi=lerp(hi,34,sm(k(-190),k(-330),x)*sm(k(120),k(20),z));hi=lerp(hi,20,sm(k(-400),k(-520),x));hi=lerp(hi,60,Math.exp(-(((x-k(-330))/150)**2+((z-k(205))/95)**2)));hi=lerp(hi,30,sm(k(300),k(372),z)*sm(k(-60),k(-140),x));hi=lerp(hi,52,Math.exp(-(((x-k(20))/170)**2+((z-k(-120))/110)**2)));hi=lerp(hi,26,sm(30,-40,slvD(x,z)));hi=lerp(hi,36,sm(k(60),k(130),x)*sm(k(-10),k(60),z)*sm(k(160),k(100),z));
 return lerp(11,hi,p)};
/* mountains: x, z, radius, height, kind. kind: 0 grey granite, 1 maroon, 2 red and orange, 3 dark, 4 tawny */
export const MTS=[
 ['North Maroon',-160,-22,62,150,1],['South Maroon',-178,-34,66,156,1],['Pyramid',-122,-14,58,138,1],
 ['Ajax',-62,-42,74,120,0],['Elbert',-2,-46,66,150,0],['Massive',-14,-150,42,132,0],['Collegiates',4,26,58,142,0],['Princeton',26,82,50,134,0],
 ['Breckenridge',120,-44,72,138,0],['Arapahoe',246,-144,70,140,0],['Grays',300,-150,50,142,0],['Vail',14,-272,70,122,0],
 ['Winter Park',234,-276,68,132,0],['Indian Peaks',286,-272,46,128,0],['Longs',248,-326,46,156,0],['Trail Ridge',200,-392,74,122,0],
 ['Steamboat',-84,-330,66,116,0],['Mount Zirkel',-36,-388,56,112,0],['Crested Butte',-152,42,36,104,4],
 ['Sneffels',-388,146,52,148,3],['Red Mountain',-286,184,48,140,2],['Uncompahgre',-232,132,50,146,3],['Handies',-238,214,48,140,2],['Needles',-292,268,44,140,3],['Weminuche',-248,308,44,134,3],
 ['Lizard Head',-404,264,62,136,3],['La Plata',-470,316,56,132,3],['Wolf Creek',-128,290,46,128,0],
 ['Rito Alto',332,154,46,136,4],['Crestone',326,200,46,144,4],['Cleveland',324,248,48,142,4],['Blanca',334,302,50,150,4],['Culebra',322,352,46,134,4],
 ['Pikes Peak',392,-8,78,146,4],
 ['Gore',62,-296,56,104,0],['Never Summer',150,-404,44,116,0],['Holy Cross',-44,-160,46,108,0],['Sopris',-138,-176+30,30,84,0],['West Elk',-222,-34+70,40,96,4],['Fossil Ridge',-90,86,50,104,0],['Tarryall',214,-60,58,112,0],['Lost Creek',290,-66,56,104,4],['Buffalo Peaks',150,-2,50,110,0],['Rampart',352,-96,38,86,4],['Twin Sisters',300,-318+8,34,92,0],['Hermosa',-430,366,30,74,3],['South Fork',-46,350,54,106,0],['Conejos',30,356,56,102,0],['Tierra Amarilla',120,372,52,88,0],['La Garita',-190,250,44,112,3],['Hesperus',-500,286,40,112,3],['White River',-150,-270,48,98,4],['Rabbit Ears',-40,-250-120,50,104,0]].map(m=>({n:m[0],x:k(m[1]),z:k(m[2]),r:m[3],h:m[4],c:m[5]}));
export const mtn=n=>MTS.find(m=>m.n===n);
/* flat topped country: x, z, radius, height */
export const MESAS=[['Grand Mesa',-392,-92,64,74],['Flat Tops',-240,-300,86,82],['Mesa Verde',-548,342,62,66],['Monument Mesa',-566,-232,54,62]].map(m=>({n:m[0],x:k(m[1]),z:k(m[2]),r:m[3],h:m[4]}));
/* ================= snow ================= */
export const SNOWY=92;                                                                        /* the snow line up high; the runs carry it down to each lodge */
export const RAMZ={x:k(168),z:k(-398),r:46};
/* the first run on every hill is the long way down: wide sweeping turns back and forth across the whole face. The second goes more or less straight */
const wind=(a,b)=>{const dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz),A=Math.min(31,l*.34),o=[];for(let i=0;i<=26;i++){const t=i/26,e=A*Math.sin(t*Math.PI*3.5)*sm(0,.12,t)*sm(1,.86,t);o.push([a[0]+dx*t-dz/l*e,a[1]+dz*t+dx/l*e])}return curve(o,4)};
/* n, lodge, and the runs: from the top down */
export const SKI=[
 {n:'Maroon Bells',lodge:[-172,-98],runs:[[[-160,-22],[-172,-98]],[[-178,-34],[-190,-54],[-184,-76],[-174,-94]]]},
 {n:'Aspen',lodge:[-84,-108],runs:[[[-62,-42],[-70,-58],[-64,-76],[-76,-92],[-84,-104]],[[-62,-42],[-86,-54],[-92,-74],[-88,-94],[-86,-104]]]},
 {n:'Breckenridge',lodge:[104,-106],runs:[[[120,-44],[112,-60],[120,-76],[110,-92],[104,-104]],[[120,-44],[136,-62],[134,-82],[120,-98],[106,-105]]]},
 {n:'A-Basin',lodge:[186,-152],runs:[[[246,-144],[230,-150],[216,-140],[202,-150],[188,-152]],[[246,-144],[234,-166],[216,-170],[200,-162],[188,-154]]]},
 {n:'Winter Park',lodge:[176,-290],runs:[[[234,-276],[218,-284],[206,-274],[192,-284],[178,-290]],[[234,-276],[222,-298],[204,-304],[188,-298],[178,-291]]]},
 {n:'Estes Park',lodge:[258,-378],runs:[[[200,-392],[216,-398],[230,-388],[244,-388],[256,-379]]]},
 {n:'Vail',lodge:[8,-214],runs:[[[14,-272],[24,-256],[14,-242],[18,-228],[9,-216]],[[14,-272],[-8,-258],[-8,-240],[0,-226],[8,-216]]]},
 {n:'Steamboat',lodge:[-140,-326],runs:[[[-84,-330],[-98,-338],[-112,-328],[-126,-332],[-138,-327]],[[-84,-330],[-96,-316],[-112,-312],[-128,-318],[-138,-325]]]},
 {n:'Telluride',lodge:[-428,212],runs:[[[-404,264],[-414,250],[-408,238],[-420,226],[-427,214]],[[-404,264],[-428,254],[-436,238],[-432,222],[-428,214]]]},
].map(s=>{const lodge=P([s.lodge])[0];return{...s,lodge,runs:s.runs.map((r,i)=>i?curve(P(r),4):wind(P([r[0]])[0],lodge))}});
export const runD=(x,z)=>{let d=99;for(const s of SKI)for(const r of s.runs)d=Math.min(d,near(x,z,r,40));return d};
export const lodgeD=(x,z)=>{let d=1e9;for(const s of SKI)d=Math.min(d,Math.hypot(x-s.lodge[0],z-s.lodge[1]));return d};
/* a superpipe below the Aspen runs: two walls facing each other, tipped gently downhill */
export const SPP=pipes([{a:[k(-110),k(-66)],b:[k(-104),k(-98)],R:8,H:6,top:3,back:6},{a:[k(-120),k(-100)],b:[k(-126),k(-68)],R:8,H:6,top:3,back:6}].slice(0,0));
/* ================= the great sand dunes ================= */
export const DUNE={x:k(222),z:k(238),rx:80,rz:84,y:30};
export const duneD=(x,z)=>{const a=Math.atan2(z-DUNE.z,x-DUNE.x);return(Math.hypot((x-DUNE.x)/DUNE.rx,(z-DUNE.z)/DUNE.rz)-1-.07*Math.sin(a*3+.6))*DUNE.rx};
/* one long sharp crest after another, bent by a wind that cannot make up its mind; the tallest stand in the middle */
export function duneY(x,z){const u=x*.80+z*.60,v=-x*.60+z*.80,b=u+13*Math.sin(v*.031+1.1)+7*Math.sin(v*.074),e=Math.max(0,-duneD(x,z)),big=sm(0,34,e);
 const saw=(t,f)=>{t=t-Math.floor(t);return t<f?Math.pow(t/f,1.25):Math.pow((1-t)/(1-f),1.15)};
 const h1=25*saw(b/36+.15*noise(v*.02,4),.64)*(.62+.6*noise(v*.018+3,b*.006)),h2=6.5*saw((v+10*Math.sin(u*.04))/25,.6)*(.4+.8*noise(u*.03,7));return sm(0,18,e)*4+big*(h1+h2)+sm(26,58,e)*7}
/* ================= the truck park: slickrock and dirt, off the road between Gunnison and the valley ================= */
const TD=[-266,132];
export const BA={x0:118+TD[0],x1:330+TD[0],z0:6+TD[1],z1:142+TD[1],y:40};
export const baD=(x,z)=>{const a=Math.max(BA.x0-x,x-BA.x1),b=Math.max(BA.z0-z,z-BA.z1);return a>0&&b>0?Math.hypot(a,b):Math.max(a,b)};
const T_=o=>({...o,x:o.x+TD[0],z:o.z+TD[1]});
export const SUB=T_({x:176,z:112,a:.10,l:30,w:10,h:9.5}),CHICK=T_({x:262,z:112,r:25,h:11}),SHROOM=T_({x:226,z:80}),STAIR=T_({x:212,z:44,L:42,H:12}),SLIDE=T_({x:262,z:62,L:30,H:12}),CIRCLE=T_({x:160,z:58,r:13});
export const FINS=[[140,34,.4,15,6,5],[182,26,-.2,17,7,6],[190,74,.7,15,6,6],[232,22,.1,20,6,5.5],[282,32,.8,16,7,7],[306,20,.1,14,6,6],[146,122,-.5,14,7,6],[210,118,.2,13,6,6],[232,132,-.1,18,5,5],[300,128,.4,16,7,7],[142,86,1.2,10,5,4.5]].map(f=>[f[0]+TD[0],f[1]+TD[1],...f.slice(2)]);
export const TWIN=T_({x:304,z:82,r:15,h:42,ly:21});
/* a row of tired old cars, there to be driven over */
export const CRUSH=Array.from({length:9},(_,i)=>[k(-36)-22+i*5.4,k(182)+30+(i%2)*.8,(i%3-1)*.07]);
/* ================= Boulder, Red Rocks, the Garden of the Gods ================= */
export const TOWNB={x:k(346),z:k(-292)};
export const IRONS=[0,1,2,3,4].map(i=>({x:k(314)+[0,3,1,-2,-4][i],z:k(-322)+i*17.5,w:[7,8.2,8.6,7.4,6][i],h:[36,44,47,38,28][i]}));
export const ROCKS={x:k(346),z:k(-176)};                                                       /* the red rock amphitheatre: seats run up west from the stage */
export const FINSR=[[440,-104,.5,17,5.5,30],[424,-94,.35,15,5,24],[452,-88,.7,14,5,34],[434,-78,.5,12,4.6,20],[416,-112,.2,13,5,18],[458,-112,.5,10,4.5,22]].map(f=>[k(f[0]),k(f[1]),...f.slice(2)]);
/* red rock and canyon country towers: x, z, foot radius, tower radius, height */
export const BUTTES=[[-512,-206,24,6,48],[-486,-236,20,7,38],[-462,-186,20,6,34],[-528,-150,22,9,36],[-204,338,20,6,34],[-216,346,16,3.6,38],[-566,-160,22,8,40]].map(b=>[k(b[0]),k(b[1]),...b.slice(2)]);
/* bowls you ride from the inside: x, z, radius, depth, floor (filled in from the land), way in (heading), sandy, way out, how far the lip stands above the country */
export const BOWLS=[[-540,-108,17,9,0,2.6,0,-.6,0],[-474,-120,15,8.5,0,1.5,0,-1.7,0],[-596,-96,20,10,0,-2.2,0,.9,0],[-176,96,14,7.5,0,1.5,0,-1.7,0],[404,150,20,10,0,.3,0,-2.6,0]].map(b=>[k(b[0]),k(b[1]),...b.slice(2)]);
export const bowlD=(x,z)=>{let d=99;for(const b of BOWLS)d=Math.min(d,Math.hypot(x-b[0],z-b[1])-b[2]);return d};
/* ================= the RC car's playground, out on the plains, and the prairie dogs' ================= */
const GD=[697,-68];
export const RCP=pipes([{a:[-178,241],b:[-142,241],top:4,back:4},{a:[-128,289],b:[-170,289],top:4,back:4},{a:[-109,252],b:[-109,278],top:4,back:4},{a:[-148.5,258],b:[-148.5,272],R:7,H:4.2,top:3,back:.4},{a:[-131.5,272],b:[-131.5,258],R:7,H:4.2,top:3,back:.4}].map(p=>({...p,a:[p.a[0]+GD[0],p.a[1]+GD[1]],b:[p.b[0]+GD[0],p.b[1]+GD[1]]})));
export const GOB={x0:-203+GD[0],x1:-77+GD[0],z0:210+GD[1],z1:320+GD[1],x:-140+GD[0],z:265+GD[1],y:9};
export const gobD=(x,z)=>{const x0=Math.max(GOB.x0-x,x-GOB.x1),z0=Math.max(GOB.z0-z,z-GOB.z1);return x0>0&&z0>0?Math.hypot(x0,z0):Math.max(x0,z0)};
export const gobR=(x,z)=>{const qx=Math.abs(x-GOB.x)-37,qz=Math.abs(z-GOB.z)-29;return Math.hypot(Math.max(qx,0),Math.max(qz,0))+Math.min(Math.max(qx,qz),0)-26},GRIM={H:8,in:11,top:13};
/* ================= where you turn into something wilder ================= */
export const WILD=[{k:'ram',n:'Bighorn Crags',...RAMZ},{k:'elk',n:'Elk Meadow',x:k(284),z:k(-362),r:32},{k:'moose',n:'Moose Willows',x:k(112),z:k(-312),r:36},{k:'lion',n:'Lumpy Ridge',x:k(306),z:k(-398),r:36},{k:'ram',n:'Georgetown Cliffs',x:k(-452),z:k(186),r:30}];
export const LUMPS=[[292,-404,15,24],[312,-408,17,31],[324,-396,13,22],[300,-390,10,14],[284,-394,9,13],[318,-384,8,11]].map(d=>[k(d[0]),k(d[1]),d[2],d[3]]);
export const wildAt=(x,z,m=0)=>{for(const w of WILD)if(Math.hypot(x-w.x,z-w.z)<w.r+m)return w;return null};
/* ================= roads: the first is a closed loop round the state ================= */
const spiral=(()=>{const c=mtn('Pikes Peak'),o=[];for(let i=0;i<=74;i++){const t=i/74,a=.35+t*2.45*6.2832,r=lerp(76,5,Math.pow(t,.94));o.push([c.x+Math.cos(a)*r,c.z+Math.sin(a)*r])}return o})();
export const ROADS=[
 {n:'loop',p:curve(P([[404,-196],[380,-200],[352,-206],[322,-204],[296,-206],[268,-204],[240,-202],[206,-214],[164,-216],[126,-214],[84,-214],[52,-206],[20,-200],[-24,-202],[-62,-204],[-104,-208],[-146,-200],[-164,-176],[-168,-152],[-190,-128],[-222,-104],[-252,-74],[-276,-40],[-290,-8],[-294,10],[-305,60],[-318,84],[-330,112],[-336,140],[-334,162],[-330,182],[-320,196],[-332,206],[-318,220],[-316,240],[-322,262],[-330,282],[-338,304],[-350,322],[-362,338],[-360,356],[-340,366],[-300,364],[-256,358],[-214,362],[-176,358],[-140,346],[-104,338],[-70,322],[-30,308],[14,302],[66,304],[112,298],[146,270],[156,232],[152,186],[158,146],[178,112],[214,102],[262,104],[300,106],[346,102],[392,104],[430,106],[456,104],[474,60],[478,24],[474,-14],[466,-52],[472,-90],[460,-126],[440,-160],[424,-186],[404,-196]]),5)},
 {n:'trail',p:curve(P([[404,-196],[396,-222],[402,-250],[404,-276],[392,-302],[368,-324],[340,-342],[312,-360],[292,-372],[270,-366],[252,-364],[236,-374],[220,-380],[200,-374],[180,-376],[158,-368],[146,-350],[144,-326],[150,-304],[156,-280],[160,-256],[176,-236],[194,-222],[206,-214]]),5)},
 {n:'indy',p:curve(P([[20,-200],[30,-178],[34,-152],[26,-128],[16,-106],[-6,-100],[-28,-108],[-54,-120],[-86,-124],[-114,-118],[-136,-128],[-152,-142],[-168,-152]]),5)},
 {n:'peak',p:curve([...P([[474,-14],[462,-4]]),...spiral],5)},
 {n:'air',p:curve(P([[396,-222],[420,-230],[446,-228],[470,-232],[494,-240],[524,-238],[544,-216],[540,-180],[526,-140],[522,-100],[516,-60],[504,-30],[478,24]]),5)},
 {n:'tell',p:curve(P([[-336,140],[-352,176],[-372,196],[-400,204],[-426,200],[-446,212],[-468,234],[-478,262],[-462,292],[-440,314],[-420,327],[-403,334.5],[-384,342],[-374,344],[-361,345]]),5)},
];
/* bridges: k road or a natural arch you can ride over. H deck height */
export const DECKS=[
 {n:'Black Canyon Bridge',k:'road',a:P([[-294,8]])[0],b:P([[-305,62]])[0],hw:5,H:58,ramp:14,span:26,thin:1},
 {n:'Arkansas Bridge',k:'road',a:P([[456,104]])[0],b:P([[474,60]])[0],hw:5,H:17,ramp:14,span:18},
 {n:'Animas Bridge',k:'road',a:P([[-404,334]])[0],b:P([[-383,342.4]])[0],hw:5,H:51,ramp:7,span:10},
 {n:'Royal Gorge Bridge',k:'arch',a:P([[300,98]])[0],b:P([[300,34]])[0],hw:3,H:54,ramp:7,span:26,sus:1},
];
export const deckU=(d,x,z)=>{const dx=d.b[0]-d.a[0],dz=d.b[1]-d.a[1],L=Math.hypot(dx,dz);return[((x-d.a[0])*dx+(z-d.a[1])*dz)/L,((x-d.a[0])*-dz+(z-d.a[1])*dx)/L,L]};
export const TUNNELS=[];
export const ARCHES=[{n:'Rattlesnake Arch',x:k(-548),z:k(-178),yaw:.4,w:6.5,h:9,t:2.2},{n:'Window Rock',x:k(430),z:k(-126),yaw:.6,w:5,h:8,t:2.4}];
/* trails. g: cut into the slope and graded like a road, w: how wide, jeep: a dirt road for trucks */
const at_=p=>p.map(q=>[q[0]+TD[0],q[1]+TD[1]]);
export const TRAILS=[
 {n:'alpine',g:1,w:4.4,jeep:1,p:curve(P([[-316,240],[-298,232],[-276,224],[-262,206],[-262,186],[-258,166],[-262,146],[-280,140],[-300,138],[-318,132],[-330,112]]))},
 {n:'arrow',jeep:1,p:curve(at_([[60,8],[96,24],[122,40],[148,40],[160,42],[174,50],[176,66],[162,74],[150,74],[158,92],[176,96],[204,104],[232,106],[262,112],[284,104],[280,80],[272,66],[262,50],[244,38],[232,44],[212,44],[192,44],[174,40],[148,40]]))},
 {n:'park',g:1,w:4.4,jeep:1,p:curve([[k(14),k(302)],[k(6),k(284)],[k(-4),k(262)],[k(-20),k(244)],[-30,270],[-36,244],[-44,226]])},
 {n:'cinnamon',g:1,w:4.4,jeep:1,p:curve([...P([[-262,186],[-216,176],[-196,150],[-176,136]]),[-174,150],[-148,156],[-122,162],[-106,172]])},
 {n:'mosquito',g:1,w:4.4,jeep:1,p:curve(P([[16,-106],[36,-96],[40,-70],[30,-40],[44,-14],[52,14],[60,44],[78,76],[110,92],[146,96],[178,112]]))},
 {n:'medano',g:1,w:4.4,jeep:1,p:curve(P([[214,102],[250,122],[284,128],[294,150],[298,172],[284,182],[262,176],[238,170]]))},
 {n:'hog',p:curve(at_([[118,60],[128,84],[134,110],[150,132],[180,138],[214,140],[250,146],[280,138],[292,118],[290,104]]))},
 {n:'fruita',p:curve(P([[-452,-84],[-478,-94],[-502,-104],[-520,-122],[-546,-132],[-574,-126],[-584,-108],[-568,-88],[-542,-78],[-516,-78],[-490,-74],[-468,-66]]))},
 {n:'ribbon',p:curve(P([[-478,-94],[-470,-126],[-478,-154],[-500,-176],[-530,-182],[-552,-186],[-574,-196],[-586,-176],[-580,-146],[-574,-126]]))},
 {n:'grandmesa',p:curve(P([[-252,-74],[-290,-88],[-330,-96],[-344,-112],[-360,-130],[-400,-150],[-430,-128],[-446,-104],[-452,-84]]))},
 {n:'crested',p:curve(P([[-190,-128],[-206,-96],[-222,-60],[-216,-26],[-204,-4],[-204,24],[-192,52],[-164,72],[-130,72],[-110,50],[-112,24],[-94,18]]))},
 {n:'crested2',p:curve(P([[-204,24],[-226,30],[-246,12],[-244,-14],[-226,-30],[-216,-26]]))},
 {n:'maroon',p:curve(P([[-114,-118],[-122,-108],[-128,-100],[-124,-88],[-122,-74],[-134,-62],[-152,-64]]))},
 {n:'hunter',p:curve(P([[-86,-124],[-92,-140],[-110,-156],[-134,-162],[-150,-172],[-164,-176]]))},
 {n:'summit',p:curve(P([[52,-206],[34,-196],[34,-176],[36,-152],[48,-134],[74,-116],[98,-110],[128,-110],[158,-116],[178,-132],[184,-150],[182,-176],[176,-194],[164,-216]]))},
 {n:'monarch',p:curve(P([[52,14],[48,40],[60,66],[62,96],[52,120],[44,150],[60,176],[86,192],[116,192],[152,186]]))},
 {n:'winter',p:curve(P([[156,-280],[166,-300],[180,-312],[196,-322],[204,-338],[194,-352],[180,-352],[168,-338],[158,-322],[150,-304]]))},
 {n:'estes',p:curve(P([[292,-372],[284,-380],[274,-392],[268,-404],[286,-412],[304,-414],[330,-408],[334,-390],[326,-374],[312,-360]]))},
 {n:'mesa',p:curve(P([[340,-342],[334,-324],[334,-300],[334,-284],[333,-268],[332,-250],[336,-232],[340,-218],[352,-206]]))},
 {n:'gardens',p:curve(P([[466,-52],[446,-62],[424,-78],[408,-96],[404,-118],[422,-128],[446,-124],[460,-126]]))},
 {n:'colorado',p:curve(P([[-406,398],[-424,376],[-430,350],[-422,326],[-420,318]]))},
 {n:'chimney',p:curve(P([[-256,358],[-240,344],[-224,332],[-210,326],[-192,330],[-188,344],[-176,358]]))},
 {n:'verde',p:curve(P([[-400,332],[-432,352],[-462,366],[-486,360],[-498,340],[-506,318],[-532,298],[-566,298]]))},
 {n:'plains',p:curve(P([[526,-140],[552,-120],[570,-84],[562,-44],[540,-18],[504,-30]]))},
 {n:'plains2',p:curve(P([[456,104],[448,126],[446,150],[448,178],[462,216],[492,232],[530,228],[552,200],[556,160],[544,124],[520,108],[478,110],[456,104]]))},
 {n:'dogs',p:curve(P([[-140,-326],[-172,-316],[-200,-340],[-236,-372],[-290,-370],[-330,-344],[-344,-306],[-326,-270],[-290,-236],[-240,-218],[-190,-214],[-146,-200]]))},
];
export const trailD=(x,z)=>{let d=99;for(const t of TRAILS)d=Math.min(d,near(x,z,t.p,40));return d};
const JEEPS=TRAILS.filter(t=>t.jeep&&t.g);
export const jeepD=(x,z)=>{let d=baD(x,z);for(const t of JEEPS)d=Math.min(d,near(x,z,t.p,30)-7);return d};
export const roadDist=(x,z)=>{let d=99;for(const t of ROADS)d=Math.min(d,near(x,z,t.p,60));return d};
/* ================= the narrow gauge: Durango to Silverton, up the west bank of the Animas ================= */
export const RAIL=curve(P([[-426,366],[-422,350],[-412,335],[-400,317],[-388,300],[-377,280],[-371,258],[-364,238],[-353,220],[-347,206]]),4);
export const railD=(x,z)=>near(x,z,RAIL,40);
export const STATIONS=[{n:'Durango',x:RAIL[2][0],z:RAIL[2][1]},{n:'Silverton',x:RAIL[RAIL.length-3][0],z:RAIL[RAIL.length-3][1]}];
/* ================= hot springs: a stack of pools. x, z, radius, how far above the bottom one ================= */
export const SPA={x:k(-166),z:k(372),y:33};
export const POOLS=[[0,0,8.5,0],[13,-7,7,1.5],[-13,-5,7,1.3],[2,-16,7,3],[16,-21,6,4.4],[-9,-24,5.6,4.6]].map(p=>[SPA.x+p[0],SPA.z+p[1],p[2],p[3]]);
export const poolAt=(x,z,m=0)=>{for(const p of POOLS)if(Math.hypot(x-p[0],z-p[1])<p[2]+m)return p;return null};
/* ================= mines ================= */
/* x, z of the open ground before the portal, the heading that looks into the hill, and which shaft you ride */
export const MINES=[{n:'Silver Lining Mine',t:'Silverton',x:k(-296),z:k(246),yaw:2.7,s:0},{n:'Wide Awake Mine',t:'Leadville',x:k(6),z:k(-84),yaw:3.1,s:1},{n:'Gold Dust Mine',t:'Idaho Springs',x:k(300),z:k(-190),yaw:3.0,s:2}];
/* ================= the airport, Denver ================= */
export const AIR={rx0:k(392),rx1:k(586),rz:k(-322),y:12,tx:k(500),tz:k(-276)};
export const onRunway=(x,z)=>x>AIR.rx0-10&&x<AIR.rx1+10&&Math.abs(z-AIR.rz)<13;
export const airD=(x,z)=>{const a=Math.max(AIR.rx0-16-x,x-AIR.rx1-10),b=Math.max(AIR.rz-24-z,z-AIR.tz-16);return a>0&&b>0?Math.hypot(a,b):Math.max(a,b)};
export const PLANES=[{k:'liner',n:'The big jet',x:AIR.tx-62,z:AIR.tz-24},{k:'jumbo',n:'The very big jet',x:AIR.tx,z:AIR.tz-24},{k:'puddle',n:'The puddle jumper',x:AIR.tx+62,z:AIR.tz-24}];
export const HORSE={x:k(462),z:k(-246)};
export const CITY={x:k(420),z:k(-206)};
/* towers: x, z, width, depth, height, colour. roof: a helipad on top */
export const TOWERS=[[-6,-7,12,11,50,0xc9b49a,1],[11,-8,13,12,66,0x8fb0bc],[28,-8,12,13,42,0xb8654a],[45,-8,13,12,58,0x7f9ab0,1],[62,-7,11,11,30,0xa9745a],[40,14,12,12,38,0xd9b98a],[57,14,13,13,72,0x6f86a0,1],[74,13,12,12,34,0x9fb4b0],[56,34,12,11,28,0xb98a6a],[73,33,12,12,46,0x8b9a88],[90,16,10,10,22,0xd0a878],[90,34,10,10,20,0xc9a07a]].map(t=>[CITY.x+t[0],CITY.z+t[1],...t.slice(2)]);
/* ================= places to take off from ================= */
export const PADS=[...P([[-112,-134],[-444,188],[166,-186],[318,-342],[140,240],[340,-196],[512,-214]]).map((p,i)=>({x:p[0],z:p[1],n:['Aspen','Telluride','the reservoir','Estes Park','the dunes','Red Rocks','the airport'][i],k:'heli'})),
 ...TOWERS.filter(t=>t[6]).map((t,i)=>({x:t[0],z:t[1],n:['Denver, tower one','Denver, the tall one','Denver, tower three'][i],k:'heli',roof:t[4]})),
 ...P([[344,-320],[366,-246],[444,-140],[504,8],[424,30],[-206,374],[-120,-112],[104,-226]]).map((p,i)=>({x:p[0],z:p[1],n:['Boulder','Golden','Castle Rock','Colorado Springs','Pikes Peak','Pagosa Springs','the Bells','the reservoir'][i],k:'bal'}))];
/* balloons that other people are flying: bounce off the top of them */
export const FLOAT=P([[372,-270,92,40,.05],[420,-120,112,60,-.04],[470,-20,104,46,.045],[390,-340,128,40,.035],[-190,340,96,44,-.05],[440,-250,136,60,-.03]]);
export const TARGET={x:k(382),z:k(-164)},TARGET2={x:k(-114),z:k(-90)},TARGET3={x:k(494),z:k(-8)};
export const CAMP={x:k(-118),z:k(-96)};
/* cliff dwellings: a point in the open, the way to the wall, how high up */
export const RUINS=P([[-548,410,0,-1,22],[-522,404,-.3,-1,20],[-576,402,.3,-1,20],[-488,356,-1,-.2,20]]);
export const ART=P([[-546,-108,.5],[-566,-140,2.2]]);
/* things that throw you in the air: hot geysers, and a beam of light */
export const LIFTS=[{n:'Geyser',k:'gey',x:SPA.x-22,z:SPA.z-6,v:33},{n:'Cold Water Geyser',k:'gey',x:k(-466),z:k(-52),v:30},{n:'The beam',k:'ufo',x:k(120),z:k(240),v:74}];
export const UFO={x:k(120),z:k(240)};
export const DANCE={x:ROCKS.x+4,z:ROCKS.z};                                                     /* the concert floor */
export const FEST={x:TOWNB.x+35,z:TOWNB.z+4};                                                  /* the film festival: the big screen in the park */
export const HOTEL={x:k(272),z:k(-346)};
export const BIGFOOT={x:mtn('Pikes Peak').x-40,z:mtn('Pikes Peak').z+34};
export const TOWNS=[
 {n:'Aspen',x:k(-100),z:k(-140)},{n:'Breckenridge',x:k(77),z:k(-99)},{n:'Estes Park',x:k(300),z:k(-364)},{n:'Durango',x:k(-338),z:k(346)},{n:'Silverton',x:k(-322),z:k(230)},{n:'Telluride',x:k(-410),z:k(184)},{n:'Leadville',x:k(22),z:k(-112)},{n:'Colorado Springs',x:k(490),z:k(12)},{n:'Pagosa Springs',x:k(-160),z:k(352)}];
/* rocks whose skirt curls up like a quarter pipe all the way round. x, z, reach, height */
export const WAVES=P([[-500,-134,13,7.5],[-556,-108,14,8.5],[-520,-98,12,7],[-452,-104,13,8],[-492,-60,13,8],[-588,-70,14,9],[-448,-152,13,8],[-236,-6,12,7],[-140,62,12,7],[84,152,13,8],[70,204,13,8],[-452,352,13,8],[552,-150,13,8]]);
/* natural humps to jump from any side: x, z, reach, height. The rest are strung along the trails and down the ski runs */
export const HUMPS=[...[[-164,258],[-126,246],[-108,292],[-112,230],[-181,272]].map(q=>[q[0]+GD[0],q[1]+GD[1],8,2.4]),...[[130,20,10,3.2],[200,92,10,3.4],[246,92,10,3.4],[296,46,10,3.4],[186,122,10,3.2],[286,122,10,3.4]].map(q=>[q[0]+TD[0],q[1]+TD[1],q[2],q[3]])];
const clearOf=(x,z)=>roadDist(x,z)>20&&waterSd(x,z)>16&&bowlD(x,z)>12&&railD(x,z)>12&&!DECKS.some(d=>segD(x,z,d.a,d.b)<18)&&!WAVES.some(q=>Math.hypot(q[0]-x,q[1]-z)<q[2]+11)&&!HUMPS.some(q=>Math.hypot(q[0]-x,q[1]-z)<26)&&!ARCHES.some(q=>Math.hypot(q.x-x,q.z-z)<18)&&!BUTTES.some(q=>Math.hypot(q[0]-x,q[1]-z)<q[2]+9)&&!PADS.some(q=>!q.roof&&Math.hypot(q.x-x,q.z-z)<18)&&baD(x,z)>4&&duneD(x,z)>10&&!LUMPS.some(q=>Math.hypot(q[0]-x,q[1]-z)<q[2]+9)&&!TOWNS.some(t=>Math.hypot(t.x-x,t.z-z)<26)&&Math.hypot(SPA.x-x,SPA.z-z)>40&&!MINES.some(m=>Math.hypot(m.x-x,m.z-z)<16)&&Math.hypot(CAMP.x-x,CAMP.z-z)>20&&!FINSR.some(q=>Math.hypot(q[0]-x,q[1]-z)<q[3]+9)&&!IRONS.some(q=>Math.hypot(q.x-x,q.z-z)<34);
{const r=rng(12);for(const t of TRAILS){if(t.jeep||t.g)continue;let run=18+r()*14,w=0;for(let i=1;i<t.p.length;i++){const a=t.p[i-1],b=t.p[i];w+=Math.hypot(b[0]-a[0],b[1]-a[1]);if(w<run)continue;const[x,z]=b;if(!clearOf(x,z)||lodgeD(x,z)<24)continue;HUMPS.push([+x.toFixed(1),+z.toFixed(1),9+r()*1.5,2.7+r()*.9]);w=0;run=34+r()*22}}
 /* kickers beside each ski run */
 for(const s of SKI)for(const q of s.runs)for(let i=9,o=0;i<q.length-6;i+=8+(r()*3|0),o++){const a=q[i-1],b=q[i],l=Math.hypot(b[0]-a[0],b[1]-a[1])||1,e=(o%2?1:-1)*4,x=b[0]-(b[1]-a[1])/l*e,z=b[1]+(b[0]-a[0])/l*e;if(HUMPS.some(h=>Math.hypot(h[0]-x,h[1]-z)<22)||lodgeD(x,z)<26||tarnSd(x,z)<12||roadDist(x,z)<14)continue;HUMPS.push([+x.toFixed(1),+z.toFixed(1),8.5,2.8+r()*.8])}}
export const waveD=(x,z)=>{let d=99;for(const w of WAVES)d=Math.min(d,Math.hypot(x-w[0],z-w[1])-w[2]);return d};
export const humpD=(x,z)=>{let d=99;for(const w of HUMPS)d=Math.min(d,Math.hypot(x-w[0],z-w[1])-w[2]);return d};
/* only the curling part of a rock or a bowl counts as pipe */
export const pipeD=(x,z)=>{let d=waveD(x,z);for(const b of BOWLS){const q=Math.hypot(x-b[0],z-b[1]);if(q>b[2]*.5)d=Math.min(d,q-b[2])}return d};
/* waterfalls: a point in the open, the way into the wall, width, height of the cliff they come over */
export const FALLS=[{n:'Bear Creek Falls',x:k(-344),z:k(158),ux:-1,uz:.1,w:4,H:26},{n:'Bridal Veil Falls',x:k(-392),z:k(190),ux:.72,uz:-.7,w:5,H:34},{n:'Treasure Falls',x:k(-108),z:k(326),ux:-.4,uz:-.92,w:4,H:26},{n:'Hanging Lake Falls',x:k(-116),z:k(-222),ux:.1,uz:-1,w:4.4,H:24}];
const E=-1.5708,We=1.5708,S_=(n,l,s,x,z,yaw,kd)=>({n,l,s,x:k(x),z:k(z),yaw,k:kd});
/* on the snow by the lodge, looking up the hill */
const SKS=(n,l,s,kd='high')=>{const q=SKI.find(v=>v.n===n),t=q.runs[0][0],a=q.lodge,d=Math.hypot(t[0]-a[0],t[1]-a[1]),ux=(t[0]-a[0])/d,uz=(t[1]-a[1])/d;return{n,l,s,x:a[0]+ux*7-uz*-3,z:a[1]+uz*7+ux*-3,yaw:Math.atan2(-ux,-uz),k:kd}};
export const SPOTS=[
 S_('Maroon Bells',[-8,-6],'Ski or board the famous pair',-124,-100,.75,'high'),
 SKS('Aspen',[44,8],'Runs, gold aspens, a heliport'),
 {n:'Sand Dunes',l:[36,0],s:'Dirt bike the tallest dunes in the country',x:DUNE.x-30,z:DUNE.z-66,yaw:-2.6,k:'dune'},
 S_('Summit Reservoir',[0,0],'Pontoon, eFoil, sail and kite',118,-172,1.2,'high'),
 SKS('Breckenridge',[34,30],'Sled up, ski or board down'),
 SKS('Winter Park',[10,-6],'Snow, and trails through the trees'),
 {n:'Moose Willows',l:[-50,-4],s:'Be a moose',x:WILD[2].x,z:WILD[2].z,yaw:.4,k:'high'},
 {n:'Estes Park',l:[-14,14],s:'Be an elk',x:WILD[1].x+2,z:WILD[1].z+2,yaw:.95,k:'rocky'},
 {n:'Lumpy Ridge',l:[60,4],s:'Be a mountain lion',x:WILD[3].x+8,z:WILD[3].z+4,yaw:.2,k:'rocky'},
 {n:'Bighorn Crags',l:[-60,-8],s:'Be a ram. Cliffs do not matter',x:RAMZ.x+4,z:RAMZ.z+10,yaw:.3,k:'rocky'},
 {n:'Boulder',l:[36,4],s:'Film festival and the Flatirons',x:FEST.x-4,z:FEST.z+24,yaw:.1,k:'front'},
 {n:'Red Rocks',l:[-24,20],s:'There is a show on',x:ROCKS.x+20,z:ROCKS.z+4,yaw:1.4,k:'front'},
 S_('Denver',[50,14],'Towers with helipads',404,-198,-1.2,'front'),
 {n:'Airport',l:[36,-10],s:'Fly an airliner. Mind the horse',x:AIR.tx-30,z:AIR.tz-54,yaw:2.75,k:'front'},
 S_('Pikes Peak',[20,16],'Drive the spiral to the top',472,-10,1.5,'front'),
 S_('Royal Gorge',[10,30],'Raft it, or walk the bridge',300,102,0,'gorge'),
 S_('Leadville',[-26,34],'Wide Awake Mine and the raft put-in',9,-88,2.6,'high'),
 {n:'Truck Park',l:[0,10],s:'Big trucks, slickrock, cars to crush',x:SUB.x-34,z:SUB.z-34,yaw:-1.9,k:'truck'},
 S_('Black Canyon',[-10,4],'A dark, deep slot. Raft it',-204,64,1.2,'gorge'),
 S_('Fruita',[14,20],'Red rock trails',-478,-90,1.4,'red'),
 SKS('Telluride',[-26,-10],'A box canyon, a fall, a run','juan'),
 S_('Million Dollar Highway',[10,-8],'Ouray to Silverton, no guardrails',-334,158,3.1,'juan'),
 S_('Silverton',[56,20],'Silver Lining Mine and the alpine loop',-299,239,2.7,'juan'),
 {n:'Durango',l:[26,-4],s:'The steam train leaves from here',x:STATIONS[0].x+9,z:STATIONS[0].z+4,yaw:.6,k:'south'},
 {n:'Pagosa Springs',l:[20,14],s:'Soak in the hot springs',x:SPA.x+4,z:SPA.z+16,yaw:0,k:'south'},
 S_('Mesa Verde',[2,20],'Homes in the cliffs',-546,414,0,'south'),
 {n:'UFO Watchtower',l:[-60,16],s:'Stand in the light',x:UFO.x-14,z:UFO.z+14,yaw:-.8,k:'dune'},
 {n:'Prairie Dog Town',l:[-20,20],s:'RC car versus the locals',x:GOB.x-20,z:GOB.z+15,yaw:-.4,k:'front'},
];
