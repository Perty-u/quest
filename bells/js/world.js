/* The map: seven seas around a home sea, the Deep between them, the Rift in the north.
   Units: the ship is about 8 long. x is east, z is south, y is up, water is y=0. */
import{PI,TAU,hyp,cos,sin,atan2,abs,min,max,floor,clamp,lerp,smooth,rng,noise,fbm}from'./util.js';

export const HALF=640,EDGE=606;                       /* map half-size, and where the wind turns you back */
export const SEAS=[
 {n:'The Lantern Isles',sub:'Home water. Mostly friendly',c:[0,0],r:158,bed:-7,amp:.34,clear:.72,shal:'#58d8c6',deep:'#12809c',sand:'#f0dca6',grass:['#86b94f','#6aa045','#9cc65a'],rock:['#b9a78a','#a08e74','#cbbd9f'],fog:'#bfe6e2'},
 {n:'Glass Atoll',sub:'Clear to the bottom. Look down',c:[390,90],r:158,bed:-4.4,amp:.2,clear:1,shal:'#8df5df',deep:'#16a9bd',sand:'#fff0cf',grass:['#9ed25f','#7fbf55','#b7dd6d'],rock:['#f0b9a6','#e79f94','#f7d3bd'],fog:'#d6f7ef'},
 {n:'Meridian',sub:'The drowned city. Everything runs on noon',c:[175,360],r:150,bed:-5.6,amp:.24,clear:.9,shal:'#a4ecc4',deep:'#1f9088',sand:'#f2e4c4',grass:['#79b98a','#5fa27a','#93c99a'],rock:['#f3e7cf','#dfceae','#fff6e2'],fog:'#f0e8c8'},
 {n:'The Frostwater',sub:'Ice, snow, and something that jumps',c:[-175,360],r:150,bed:-12,amp:.62,clear:.7,shal:'#b5ecf4',deep:'#2f86b8',sand:'#e8f2f6',grass:['#f7fbfd','#e6f1f6','#ffffff'],rock:['#a9c6d6','#8fb0c6','#c9e2ec'],fog:'#e2f1f6'},
 {n:'The Tangle',sub:'Roots, fog and lost boats',c:[-390,90],r:158,bed:-4.8,amp:.14,clear:.42,shal:'#93cf84',deep:'#35776a',sand:'#b3a06c',grass:['#6f9c50','#567f48','#87ad58'],rock:['#8c8570','#746d5e','#a39a7e'],fog:'#c3d8b4'},
 {n:'Cinderspine',sub:'The rock is still warm',c:[-311,-252],r:158,bed:-9,amp:.4,clear:.6,shal:'#86cdb8',deep:'#33637a',sand:'#8b7a78',grass:['#7d6a68','#6a5a5c','#927b72'],rock:['#5d5058','#4b414a','#75646a'],fog:'#f0c0a0'},
 {n:'The Shear',sub:'Tall cliffs, narrow water',c:[311,-252],r:158,bed:-14,amp:.58,clear:.66,shal:'#7edbe0',deep:'#1f68a4',sand:'#ecd6ab',grass:['#9dbd62','#84a852','#b3cc72'],rock:['#e0b98a','#c99a6e','#f0d3a6'],fog:'#cfe4ee'},
 {n:'The Rift',sub:'Where the fleet went down',c:[0,-400],r:120,bed:-32,amp:1,clear:.3,shal:'#56829a',deep:'#22405f',sand:'#56606a',grass:['#5f6f6a','#4f5e5c','#6f7f78'],rock:['#4c5866','#3d4855','#5f6d7c'],fog:'#8fa8ba'},
 {n:'The Deep',sub:'Big waves. Point your bow at them',c:null,r:0,bed:-27,amp:1.15,clear:.5,shal:'#4cbcc8',deep:'#11608e',sand:'#8fa6a0',grass:['#7fa060','#6a8c54','#93b06c'],rock:['#8f8f8a','#7a7b78','#a5a59d'],fog:'#b8dbe2'}];
export const DEEP=8,RIFT=7;

/* named places. port: a dock you can use. a: which way the dock faces */
export const PORTS=[
 {n:'Greywick',sea:0,x:-18,z:36,r:25,a:.75},{n:'Hob\'s Landing',sea:0,x:-82,z:-66,r:20,a:.4},
 {n:'Shellhaven',sea:1,x:326,z:104,r:21,a:2.5},{n:'Noon Street',sea:2,x:128,z:306,r:22,a:-1.5},
 {n:'Icehollow',sea:3,x:-128,z:304,r:21,a:-1.6},{n:'Mirehold',sea:4,x:-336,z:58,r:20,a:-.4},
 {n:'Ashlamp',sea:5,x:-252,z:-212,r:20,a:.7},{n:'Gannet Stair',sea:6,x:252,z:-206,r:21,a:2.3}];
export const LAMPS=[{n:'the Old Lamp',x:62,z:-24,r:12,sea:0},{n:'the Pearl Light',x:368,z:172,r:10,sea:1},{n:'the Frost Lamp',x:-224,z:318,r:12,sea:3},{n:'the Cinder Lamp',x:-240,z:-300,r:11,sea:5},{n:'the High Lamp',x:380,z:-220,r:13,sea:6}];
export const SIGHTS=[
 {k:'mill',n:'The Last Windmill',x:-96,z:38,r:16,sea:0,t:'Still grinding. Nobody has brought it grain in forty years.'},
 {k:'stones',n:'The Listening Stones',x:92,z:78,r:14,sea:0,t:'Nine stones in a ring. At noon they hum a low note.'},
 {k:'temple',n:'The Sunken Temple',x:438,z:52,r:0,sea:1,t:'You can see the floor from here. Somebody swept it recently.'},
 {k:'hand',n:'The Drowned Colossus',x:250,z:30,r:0,sea:8,t:'Only the hand is left above water. It is holding a lamp.'},
 {k:'tower',n:'The Noon Clock',x:176,z:352,r:15,sea:2,t:'It has one hand and one opinion.'},
 {k:'tide',n:'The Tide Machine',x:246,z:372,r:13,sea:2,t:'Brass wheels that add up the moon and the sun, and print the sea.'},
 {k:'fleet',n:'The Frozen Fleet',x:-104,z:416,r:0,sea:3,t:'Eleven ships, sails still set, waiting for a thaw.'},
 {k:'bones',n:'Leviathan\'s Rest',x:-410,z:10,r:0,sea:4,t:'Ribs tall enough to sail between. Something picked them clean.'},
 {k:'volcano',n:'The Smoking Mountain',x:-326,z:-262,r:46,sea:5,t:'It has been about to erupt for three hundred years.'},
 {k:'gate',n:'The Obsidian Gate',x:-400,z:-196,r:0,sea:5,t:'Two glass-black pillars. Compasses spin between them.'},
 {k:'arch',n:'The Keyhole',x:322,z:-312,r:0,sea:6,t:'A door in the cliff, three ships high. Nobody remembers cutting it.'},
 {k:'wrecks',n:'The Ship Graveyard',x:178,z:-140,r:0,sea:8,t:'Thirty masts, and every flag is from a different war.'},
 {k:'whirl',n:'The Maelstrom',x:-150,z:-112,r:0,sea:8,t:'A hole in the sea, patient and very old.'}];
/* open water that must stay clear: boss arenas, quest marks */
export const LAIRS=[[18,-112],[446,164],[214,414],[-206,424],[-446,150],[-392,-320],[392,-326],[0,-400]];
const CLEAR=[...LAIRS.map(p=>[p[0],p[1],52]),[30,60,24],[96,392,16],[186,444,16],[268,318,16],[-172,340,14],[-240,380,14],[-150,384,14],[-330,140,14],[-430,70,14],[-380,196,14],[-300,-180,14],[0,-300,40]];

/* ===== islands ===== */
export const ISLES=[];
const isle=(o)=>{ISLES.push(Object.assign({id:ISLES.length,seed:101+ISLES.length*37,kind:'hill',h:7},o));return ISLES[ISLES.length-1]};
const KIND=['hill','sand','city','ice','bog','ash','mesa','ash','hill'];
{const r=rng(4242);
 for(const p of PORTS)p.isle=isle({x:p.x,z:p.z,r:p.r,sea:p.sea,port:p,kind:KIND[p.sea],h:[8,3.6,3,4.5,2.6,9,15][p.sea],a:p.a});
 for(const l of LAMPS)l.isle=isle({x:l.x,z:l.z,r:l.r,sea:l.sea,lamp:l,kind:KIND[l.sea],h:[6,3,3,5,3,9,15][l.sea]});
 for(const s of SIGHTS)if(s.r)s.isle=isle({x:s.x,z:s.z,r:s.r,sea:s.sea,sight:s,kind:s.k==='volcano'?'volcano':KIND[s.sea],h:s.k==='volcano'?42:s.k==='tower'||s.k==='tide'?3.4:5});
 isle({x:438,z:52,r:44,sea:1,kind:'ring',h:2.6});
 const n=[10,10,17,15,16,11,15,0,8],rr=[[10,21],[9,18],[8,16],[8,19],[9,18],[10,21],[11,24],[0,0],[9,15]];
 SEAS.forEach((S,k)=>{let made=0;for(let t=0;t<600&&made<n[k];t++){let x,z;if(k===DEEP){x=(r()*2-1)*560;z=(r()*2-1)*560;if(SEAS.some((q,j)=>q.c&&hyp(x-q.c[0],z-q.c[1])<q.r+24))continue}else{const a=r()*TAU,d=Math.sqrt(r())*S.r*.93;x=S.c[0]+cos(a)*d;z=S.c[1]+sin(a)*d}
   const s=lerp(rr[k][0],rr[k][1],r());if(ISLES.some(i=>hyp(i.x-x,i.z-z)<i.r+s+(k===2?9:k===6?11:17))||CLEAR.some(c=>hyp(c[0]-x,c[1]-z)<c[2]+s)||SIGHTS.some(q=>!q.r&&hyp(q.x-x,q.z-z)<s+(q.k==='temple'?52:28)))continue;
   if(PORTS.some(p=>hyp(p.x+cos(p.a)*(p.r+22)-x,p.z+sin(p.a)*(p.r+22)-z)<s+24)||hyp(x-30,z-60)<s+26)continue;
   isle({x,z,r:s,sea:k,kind:KIND[k],h:[4+r()*7,1.6+r()*2,1.6,1.8+r()*4,1.2+r()*2,4+r()*9,9+r()*14,0,4+r()*5][k],a:r()*TAU});made++}});
 /* teeth around the Rift, with a gap to the south */
 for(let i=0;i<15;i++){const a=PI/2+(i+1.5)/18*TAU,d=112+r()*12;isle({x:cos(a)*d,z:-400+sin(a)*d,r:7+r()*6,sea:7,kind:'spike',h:16+r()*16})}}
/* where a ship lies at the dock */
for(const p of PORTS){p.dx=p.x+cos(p.a)*(p.r+11);p.dz=p.z+sin(p.a)*(p.r+11)}

export function profile(i,x,z){let dx=x-i.x,dz=z-i.z,d=hyp(dx,dz),r=i.r;const s=i.seed;
 if(i.kind==='ring'){const a=atan2(dz,dx),w=6.5+3*noise(a*2+9,s),gap=smooth(.16,.42,abs(((a/TAU*3+.2)%1+1)%1-.5)*2);const q=abs(d-r-4*(noise(a*1.7+4,3)-.5))/w;return q<1?(i.h*(1-q*q)*gap-(1-gap)*3.4):-(q-1)*3-(1-gap)*2}
 if(i.kind==='city'){const c=cos(i.a||0),n=sin(i.a||0),u=abs(dx*c+dz*n),v=abs(-dx*n+dz*c),k=max(u,v)/(r*.86),e=k-1;return e<0?(k<.62?i.h+.9:1.35):-(e*r*1.4+Math.pow(e*r*.13,2)*2)}
 const n=fbm(x*.052+s,z*.052-s,4),rr=r*(.55+.95*n),k=d/rr,e=1-k;
 if(e<0){const q=(k-1)*rr;return-q*(i.kind==='mesa'||i.kind==='spike'?1.5:i.kind==='ice'?1.1:.3)-Math.pow(q*.115,2)*3}
 const f=fbm(x*.11+s*2,z*.11,3);
 switch(i.kind){
 case'mesa':{const t=smooth(.02,.16,e)*.42+smooth(.2,.34,e)*.33+smooth(.42,.6,e)*.25;return .3+i.h*t*(.8+.4*f)}
 case'spike':return .3+i.h*Math.pow(e,1.25)*(.7+.6*f);
 case'volcano':{const c=smooth(.16,.05,k);return .3+i.h*Math.pow(e,1.55)*(.86+.3*f)-c*11}
 case'ice':return .2+smooth(0,.07,e)*1.5+smooth(.25,.7,e)*i.h*(.4+f);
 case'bog':return .1+smooth(0,.3,e)*.7+smooth(.2,.9,e)*i.h*f*1.2;
 case'ash':return .15+smooth(0,.2,e)*.7+Math.pow(smooth(.08,1,e),1.1)*i.h*(.4+1.1*f);
 case'sand':return .1+smooth(0,.45,e)*.9+smooth(.35,1,e)*i.h*(.4+f*.9);
 default:return .12+smooth(0,.24,e)*.95+Math.pow(smooth(.16,1,e),1.05)*i.h*(.45+1.05*f)}}

/* how much each sea has a say at a point; the Deep takes what is left */
const wv=new Float32Array(9);
export function weights(x,z,o=wv){let s=0;for(let i=0;i<8;i++){const c=SEAS[i].c,dx=x-c[0],dz=z-c[1],d=hyp(dx,dz),a=atan2(dz,dx),w=1-smooth(.8,1.12,d/(SEAS[i].r*(1+.07*sin(a*3+i)+.05*sin(a*5+i*2))));o[i]=w;s+=w}if(s>1)for(let i=0;i<8;i++)o[i]/=s;o[8]=max(0,1-s);return o}
export function seaAt(x,z){const w=weights(x,z);let b=8;for(let i=0;i<8;i++)if(w[i]>w[b])b=i;return b}

/* ===== the height map: 2 units a cell. Everything (collision, foam, seabed) reads this one ===== */
export const N=640,CELL=HALF*2/N,HG=new Float32Array(N*N);
export const TN=160,AMP=new Float32Array(TN*TN);
const at=(x,z,G,n)=>{const k=n/(HALF*2),u=clamp((x+HALF)*k-.5,0,n-1.001),v=clamp((z+HALF)*k-.5,0,n-1.001),i=u|0,j=v|0,f=u-i,g=v-j,o=j*n+i;return lerp(lerp(G[o],G[o+1],f),lerp(G[o+n],G[o+n+1],f),g)};
export const H=(x,z)=>at(x,z,HG,N);
export const ampAt=(x,z)=>at(x,z,AMP,TN);
/* takes a callback so the title screen can show real progress */
export function* bake(){
 const lowN=160,low=new Float32Array(lowN*lowN),w=new Float32Array(9);
 for(let j=0;j<lowN;j++)for(let i=0;i<lowN;i++){const x=(i+.5)/lowN*2*HALF-HALF,z=(j+.5)/lowN*2*HALF-HALF;weights(x,z,w);let b=0,a=0;for(let k=0;k<9;k++){b+=w[k]*SEAS[k].bed;a+=w[k]*SEAS[k].amp}low[j*lowN+i]=b;AMP[j*lowN+i]=a}
 yield .1;
 for(let j=0;j<N;j++){for(let i=0;i<N;i++){const x=(i+.5)*CELL-HALF,z=(j+.5)*CELL-HALF,b=at(x,z,low,lowN);HG[j*N+i]=b+(fbm(x*.045,z*.045,3)-.5)*min(5,-b*.75)}if(j%64===63)yield .1+.5*j/N}
 for(const o of ISLES){const e=o.r*1.5+34,i0=max(0,floor((o.x-e+HALF)/CELL)),i1=min(N-1,floor((o.x+e+HALF)/CELL)),j0=max(0,floor((o.z-e+HALF)/CELL)),j1=min(N-1,floor((o.z+e+HALF)/CELL));
  for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){const h=profile(o,(i+.5)*CELL-HALF,(j+.5)*CELL-HALF),q=j*N+i;if(h>HG[q])HG[q]=h}}
 /* a channel to every dock, so nobody grounds while mooring */
 for(const p of PORTS)for(let t=0;t<34;t+=1){const x=p.x+cos(p.a)*(p.r+3+t),z=p.z+sin(p.a)*(p.r+3+t);for(let a=-9;a<=9;a+=1.5){const X=x-sin(p.a)*a,Z=z+cos(p.a)*a,q=clamp(floor((Z+HALF)/CELL),0,N-1)*N+clamp(floor((X+HALF)/CELL),0,N-1);HG[q]=min(HG[q],-2.6)}}
 /* calm the water beside land */
 for(let j=0;j<TN;j++)for(let i=0;i<TN;i++){const x=(i+.5)/TN*2*HALF-HALF,z=(j+.5)/TN*2*HALF-HALF;AMP[j*TN+i]*=.45+.55*smooth(-1,-9,H(x,z)+(AMP[j*TN+i]<.3?-6:0))}
 yield .75}
/* land under or near a point. Returns 0, or how deep into the shore, and leaves the way out in nx,nz */
export const push={x:0,z:0};
export function ground(x,z,r=0){const lim=-1.05;let h=H(x,z);if(r&&h<lim){h=max(h,H(x+r,z),H(x-r,z),H(x,z+r),H(x,z-r))}if(h<lim)return 0;const e=2.4,gx=H(x+e,z)-H(x-e,z),gz=H(x,z+e)-H(x,z-e),l=hyp(gx,gz)||1;push.x=-gx/l;push.z=-gz/l;return min(3,h-lim+.02)}
export const water=(x,z,d=3)=>H(x,z)<-d&&abs(x)<EDGE-12&&abs(z)<EDGE-12;
/* nearest open water to a wished-for spot */
export function openNear(x,z,pad=7){for(let k=0;k<90;k++){const a=k*2.4,d=k*1.9,X=x+cos(a)*d,Z=z+sin(a)*d;if(abs(X)<EDGE-20&&abs(Z)<EDGE-20&&H(X,Z)<-2&&H(X+pad,Z)<-1.6&&H(X-pad,Z)<-1.6&&H(X,Z+pad)<-1.6&&H(X,Z-pad)<-1.6)return[X,Z]}return[x,z]}

/* ===== waves: the same sum is written out again in the water shader ===== */
const g=(lam,dir,amp)=>{const k=TAU/lam;return[cos(dir)*k,sin(dir)*k,Math.sqrt(9.8*k)*.62,amp]};
export const WAVES=[g(52,.6,.52),g(33,1.35,.3),g(21,-.35,.17),g(12.5,2.3,.075)];
export const sea={t:0,rollers:[],rings:[]};              /* big travelling waves, and rings from splashes */
export function rollAt(x,z){let h=0;for(const r of sea.rollers){const s=(x-r.x)*r.dx+(z-r.z)*r.dz,l=abs(-(x-r.x)*r.dz+(z-r.z)*r.dx);h+=r.h*Math.exp(-Math.pow(s/(s>0?4.6:9),2))*(1-smooth(r.len*.6,r.len,l))}for(const r of sea.rings){const d=hyp(x-r.x,z-r.z)-r.r;h+=r.h*Math.exp(-Math.pow(d/4.2,2))}return h}
export function waveH(x,z){let h=0;for(const w of WAVES)h+=sin(x*w[0]+z*w[1]+sea.t*w[2])*w[3];return h*ampAt(x,z)*1.7+(sea.rollers.length||sea.rings.length?rollAt(x,z):0)}
