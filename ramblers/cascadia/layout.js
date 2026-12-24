/* Ramblers Cascadia: where everything is. Used by the game and by tools/bake.mjs.
   +x is east, -z is north, one unit is about a metre. The real map, squeezed. */
import{pipes}from'../../shared/pipes.js';
export const X0=-598,Z0=-390,CELL=2.6,NX=430,NZ=300,X1=X0+NX*CELL,Z1=Z0+NZ*CELL;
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

/* ---- water ---- */
export const colZ=x=>-268+9*Math.sin(x*.0125+.6),colW=x=>46+20*Math.exp(-(((x-372)/95)**2))+34*sm(-300,-400,x);
export const shoreX=z=>-377+9*Math.sin(z*.021)+5*Math.sin(z*.05+1)-26*Math.exp(-(((z+118)/20)**2))-15*Math.exp(-(((z-215)/24)**2));
export const WIL={x:z=>-165+5*Math.sin(z*.03),w:17,z1:62};      /* the Willamette, up to its falls */
export const CROOK=curve([[372,212],[344,226],[312,238],[286,262],[277,292],[286,322],[312,346],[348,356],[384,368],[424,392]],5),CROOKY=14;
export const POOLS=[{n:'Multnomah',x:132,z:-190,r:9,y:3.7},{n:'Latourell',x:76,z:-187,r:7.5,y:3.6},{n:'Horsetail',x:188,z:-188,r:7.5,y:3.6},{n:'Punch Bowl',x:250,z:-133,r:15,y:7}];
export const BOWL={x:250,z:-133,r:15,rim:20,h:30};
/* ---- mountains and cliffs ---- */
export const HOOD={x:300,z:30,r:192,h:166};
export const GULLIES=[[[296,42],[284,70],[268,98],[262,122]],[[282,24],[252,30],[222,46],[196,52]],[[318,20],[352,8],[386,14],[412,30]],[[300,12],[292,-20],[300,-52],[312,-80]],[[316,44],[336,74],[362,96],[372,122]]].map(p=>curve(p,4));
export const escFoot=x=>-181-14*Math.exp(-(((x-47)/12)**2))+6*(noise(x*.045,3.3)-.5);
export const SPIRES=[[296,291,13,56,'Diver’s Prow'],[307,274,12,62],[318,262,11,52],[310,303,13,72],[322,316,13,66],[336,324,11,58],[331,296,15,76],[322,280,12,70],[349,316,10,48],[309,322,9,46],[346,298,12,54],[334,276,10,50],[298,340,7.5,62,'Monkey Rock']];
export const HAYSTACK=[[-409,34,17,40],[-398,52,6,17],[-421,17,5,13],[-436,-62,9,24],[-446,-50,6,15],[-430,150,11,26],[-419,163,6,14],[-443,236,8,22],[-428,-150,7,18]];
export const BEACON={x:214,z:-338,r:23,h:62};
/* ---- town ---- */
export const CITYY=6;
export const CITY=[{x0:-246,x1:-186,z0:-196,z1:14},{x0:-146,x1:-115,z0:-190,z1:-136},{x0:-146,x1:-66,z0:-136,z1:14}];
export const inCity=(x,z,m=0)=>CITY.some(c=>x>c.x0-m&&x<c.x1+m&&z>c.z0-m&&z<c.z1+m);
export const SK={x0:-143,x1:-49,z0:-134,z1:-75,y:CITYY};
export const inSkate=(x,z,m=0)=>x>SK.x0-m&&x<SK.x1+m&&z>SK.z0-m&&z<SK.z1+m;
/* the river dog park: an L of old city blocks with an RC track, a loop, a ball field and a hill */
export const DOG={x0:-112,x1:10,z0:-212,z1:-146};
const DP=[{x0:-112,x1:-14,z0:-212,z1:-146},{x0:-52,x1:10,z0:-208,z1:-164}];
export const inDog=(x,z,m=0)=>DP.some(q=>x>q.x0-m&&x<q.x1+m&&z>q.z0-m&&z<q.z1+m);
export const dogD=(x,z)=>Math.min(...DP.map(q=>Math.max(q.x0-x,x-q.x1,q.z0-z,z-q.z1)));
export const FENCE=[[-112,-208],[-112,-146],[-14,-146],[-14,-164],[10,-164],[10,-204]],GATES=[[-40,-146],[-112,-162],[-2,-164]];
export const TRACK=curve([[-52,-152],[-70,-152],[-88,-152],[-101,-155],[-106,-166],[-105,-182],[-106,-196],[-99,-205],[-84,-206],[-66,-203],[-48,-206],[-28,-204],[-8,-205],[3,-200],[4,-188],[3,-176],[-4,-169],[-16,-167],[-22,-160],[-29,-153],[-40,-152],[-52,-152]],3);
export const MOUND={x:-82,z:-180,h:6},FIELD={x0:-47,x1:-6,z0:-197,z1:-175,x:-26.5,z:-186},LOOP={x:-57,z:-180,R:4.2,s:1.7};
export const HOOPS=[[-70.4,-180,1.5708],[-93.6,-180,1.5708],[-82,-191.6,0],[-82,-168.4,0],[-72.5,-204.6,1.5708]];   /* to jump through */
export const HYDRANTS=[[-51,-166],[-63,-195],[-95,-161]];
const trackAt=(x,z)=>{let b=99,k=0;for(let i=1;i<TRACK.length;i++){const d=segD(x,z,TRACK[i-1],TRACK[i]);if(d<b){b=d;k=i}}const n=TRACK.length,a=TRACK[(k-3+n)%n],m=TRACK[k],c=TRACK[(k+3)%n],ux=m[0]-a[0],uz=m[1]-a[1],vx=c[0]-m[0],vz=c[1]-m[1],bend=(ux*vz-uz*vx)/(Math.hypot(ux,uz)*Math.hypot(vx,vz)+1e-6),q=TRACK[k-1],side=(m[0]-q[0])*(z-q[1])-(m[1]-q[1])*(x-q[0]);return[b,bend*side<0?Math.abs(bend):0]};
export const parkY=(x,z)=>{const flat=Math.max(lerp(3.7,5.8,sm(-174,-149,z)),lerp(3.7,5.8,sm(-101,-111,x)));let y=flat+(fbm(x*.07,z*.07)-.5)*1.8;
 y=lerp(flat,y,sm(0,6,Math.max(FIELD.x0-3-x,x-FIELD.x1-3,FIELD.z0-3-z,z-FIELD.z1-3)));y=lerp(flat,y,sm(3,7,Math.max(Math.abs(x-LOOP.x)-3,Math.abs(z-LOOP.z)-13)));
 y+=MOUND.h*(1-sm(7,16,Math.hypot(x-MOUND.x,z-MOUND.z)));const[d,b]=trackAt(x,z);y=lerp(flat,y,sm(3,6.5,d));
 y+=1.9*sm(.12,.5,b)*Math.exp(-(((d-5.4)/1.9)**2));                                                    /* banked corners */
 if(x<-60&&x>-91.2&&z>-160)y+=.55*(1-Math.cos((x+60)/10.4*6.2832))*(1-sm(3.6,6,d));return y};        /* whoops */
export const TULIP={x0:-66,x1:52,z0:120,z1:196},VINE={x0:-190,x1:-112,z0:162,z1:236},ORCH={x0:330,x1:386,z0:-158,z1:-104};
const inR=(q,x,z,m=0)=>x>q.x0-m&&x<q.x1+m&&z>q.z0-m&&z<q.z1+m;export{inR};
/* ---- roads: kind 0 highway, 1 street ---- */
export const ROADS=[
 {n:'gorge',p:curve([[-20,-96],[-20,-122],[-6,-147],[21,-166],[34,-203],[60,-211],[100,-207],[150,-205],[205,-205],[250,-204],[300,-199],[345,-190],[392,-188],[430,-183],[455,-188],[473,-174],[465,-158],[442,-158],[436,-143],[456,-132],[480,-128],[512,-130]])},
 {n:'hwy35',p:curve([[362,-188],[374,-160],[384,-124],[402,-92],[430,-58],[448,-10],[450,50],[438,110],[410,162],[376,194],[345,203]])},
 {n:'us97',p:curve([[250,207],[290,212],[345,203]]).concat([])},
 {n:'smith',p:curve([[290,212],[258,232],[246,262],[246,300],[238,334],[200,346],[120,332],[40,302],[-40,285],[-120,272],[-200,264],[-270,240],[-342,216]])},
 {n:'us26',p:curve([[-66,2],[-24,28],[50,60],[110,96],[165,142],[212,182],[250,207]])},
 {n:'lodge',p:curve([[212,182],[230,158],[214,136],[236,122],[250,118]])},
 {n:'sunset',p:curve([[-246,2],[-276,-8],[-308,-2],[-350,4]])},
 {n:'coast',p:curve([[-346,-206],[-350,-150],[-344,-90],[-350,-40],[-350,4],[-352,60],[-346,130],[-342,216],[-348,300],[-344,389]])},
 {n:'valley',p:curve([[-104,14],[-97,80],[-90,160],[-86,240],[-84,279]])},
];
for(const z of[-186,-162,-140,-118,-72,-45,-20,2])ROADS.push({n:'st',st:1,p:[[-240,z],[-188,z]]});
for(const x of[-240,-222,-204,-188])ROADS.push({n:'st',st:1,p:[[x,-186],[x,2]]});
for(const z of[-70,-45,-20,2])ROADS.push({n:'st',st:1,p:[[-144,z],[-66,z]]});
for(const x of[-144,-124,-104,-85,-66])ROADS.push({n:'st',st:1,p:[[x,-70],[x,2]]});
for(const z of[-186,-162])ROADS.push({n:'st',st:1,p:[[-144,z],[-121,z]]});for(const x of[-144,-121])ROADS.push({n:'st',st:1,p:[[x,-186],[x,-140]]});
ROADS.push({n:'st',st:1,p:[[-144,-140],[-16,-140]]});
export const TRAILS=[
 {n:'falls',p:curve([[56,-196],[76,-196.5],[104,-191],[132,-200],[160,-191],[188,-197],[220,-190],[250,-184]])},
 {n:'bowl',p:curve([[250,-190],[246,-172],[252,-158],[250,-148]])},
 {n:'syncline',p:curve([[402,-128],[404,-144],[414,-150],[416,-160],[404,-164],[398,-172],[410,-178]])},
 {n:'post',p:curve([[300,-118],[312,-130],[308,-146],[322,-156],[318,-170],[336,-180]])},
 {n:'smith',p:curve([[252,250],[262,262],[262,284],[264,304],[276,336],[300,360]])},
 {n:'smith2',p:curve([[252,300],[262,304]])},
 {n:'forest',p:curve([[-262,-190],[-256,-150],[-266,-110],[-256,-70],[-262,-30],[-262,-8]])},
 {n:'beach',p:curve([[-350,30],[-362,34],[-372,34]])},
 {n:'light',p:curve([[-350,-120],[-372,-120],[-388,-118]])},
];
/* bridges you can ride: from a to b, H deck height, ramp length in from each end */
export const DECKS=[
 {n:'St. Johns Bridge',k:'gothic',a:[-216,-162],b:[-120,-162],hw:4,H:19,ramp:30},
 {n:'Fremont arch',k:'arch',a:[-214,-140],b:[-122,-140],hw:4,H:15,ramp:26},
 {n:'Burnside Bridge',k:'burn',a:[-222,-96],b:[-20,-96],hw:6,H:16.5,ramp:28},
 {n:'Tilikum',k:'cable',a:[-204,-45],b:[-126,-45],hw:3.6,H:13,ramp:20},
 {n:'Ross Island',k:'plain',a:[-206,2],b:[-124,2],hw:4.4,H:12,ramp:20},
 {n:'Bridge of the Gods',k:'truss',a:[214,-205],b:[214,-326],hw:4.4,H:17,ramp:22,yb:12},
];
export const deckU=(d,x,z)=>{const dx=d.b[0]-d.a[0],dz=d.b[1]-d.a[1],L=Math.hypot(dx,dz);return[((x-d.a[0])*dx+(z-d.a[1])*dz)/L,((x-d.a[0])*-dz+(z-d.a[1])*dx)/L,L]};
/* wooden, dirt and snow kickers: x, z, heading the rider travels (0 = north, + turns left like yaw), length, height, half width, kind */
export const KICKS=[
 [312,-131,2.95,6,2.1,2.4,'dirt'],[310,-147,3.6,6,2.4,2.4,'dirt'],[320,-160,3.0,7,2.8,2.6,'dirt'],
 [403,-140,3.3,6,2,2.4,'dirt'],[415,-156,3.1,6,2.2,2.4,'dirt'],
 [-215,-118,-1.5708,6,2,2.4,'wood'],[-204,-60,3.1416,6,2,2.4,'wood'],[-124,-30,3.1416,6,2,2.4,'wood'],[-85,-34,0,6,2.2,2.4,'wood'],
 [-75.5,-180,-1.5708,4.4,1.5,2,'wood'],[-88.5,-180,1.5708,4.4,1.5,2,'wood'],[-82,-186.5,0,4.4,1.5,2,'wood'],[-82,-173.5,3.1416,4.4,1.5,2,'wood'],
 [-77.6,-205,-1.5708,7,2,3,'dirt'],[-31,-204.3,-1.5708,6,1.5,3,'dirt'],[4,-191,3.1416,5,1.2,2.8,'dirt'],[-36,-170,1.5708,4.4,1.5,2,'wood'],
 [-364,60,0,6,2,2.6,'sand'],[-364,-30,3.14,6,2,2.6,'sand'],
];
/* Mount Hood is a snow park: a round top, then two wide benches with easy slopes between.
   Every bench ends in groomed jumps that point downhill onto a landing slope */
export const hoodK=a=>1+.09*Math.sin(a*3+1)+.05*Math.sin(a*5);
const HP=[[0,120],[13,119],[45,97],[62,93.5],[94,74],[111,70.5],[150,50],[200,30]];
const hp=d=>{for(let i=1;i<HP.length;i++)if(d<=HP[i][0])return lerp(HP[i-1][1],HP[i][1],(d-HP[i-1][0])/(HP[i][0]-HP[i-1][0]));return 30};
export const hoodY=(x,z)=>{const a=Math.atan2(z-HOOD.z,x-HOOD.x),d=Math.hypot(x-HOOD.x,z-HOOD.z)*hoodK(a);let s=0;for(const e of[-5,-2.5,0,2.5,5])s+=hp(Math.abs(d+e));return s/5};
for(const deg of[25,80,145,197,225,300,335])for(const r of[60,109]){const a=deg*Math.PI/180,q=r/hoodK(a),up=r<80;KICKS.push([HOOD.x+Math.cos(a)*q,HOOD.z+Math.sin(a)*q,Math.atan2(-Math.cos(a),-Math.sin(a)),11,up?3.8:4.4,4.8,'snow'])}
/* travel map */
export const SPOTS=[
 {n:'Hood River',s:'Kite the Columbia',x:372,z:-262,yaw:1.57,k:'river'},
 {n:'Multnomah Falls',l:[0,-6],s:'Falls trail and rain',x:132,z:-203,yaw:3.14,k:'falls'},
 {n:'Punch Bowl',l:[34,40],s:'Cliff dive',x:250,z:-153,yaw:3.14,k:'falls'},
 {n:'Dog Park',l:[-8,-26],s:'RC track, loop and ball',x:-44,z:-152,yaw:1.5708,k:'dog'},
 {n:'Portland',l:[-34,28],s:'Orange e-bike',x:-204,z:-72,yaw:3.14,k:'city'},
 {n:'Burnside',l:[46,0],s:'Skate under the bridge',x:-96,z:-80,yaw:0,k:'skate'},
 {n:'Oregon Coast',s:'Wing foil with whales',x:-410,z:84,yaw:1.57,k:'coast'},
 {n:'Tulip Farm',s:'Solar car country',x:-93,z:120,yaw:3.14,k:'road'},
 {n:'Mount Hood',s:'Snowmobile anywhere',x:277,z:7,yaw:.785,k:'hood'},
 {n:'Smith Rock',s:'Climb, dive, glide',x:254,z:289,yaw:-1.57,k:'smith'},
];
/* wide quarter pipes along the rim of the RC ground */
export const RCP=pipes([{a:[-104,-208],b:[-56,-208],R:7,H:4.5,top:3.5,back:4},{a:[7.4,-196],b:[7.4,-178],R:7,H:4.5,top:3.5,back:4}]);
