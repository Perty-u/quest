/* Builds world.bin and map.png from layout.js.  node tools/bake.mjs   (needs: npm i pngjs) */
import fs from 'fs';import path from 'path';import {createRequire} from 'module';import * as L from '../layout.js';
const require=createRequire(process.env.NODE_LIBS?process.env.NODE_LIBS+'/':import.meta.url);const{PNG}=require('pngjs');
const{X0,Z0,CELL,NX,NZ,X1,Z1,SUN,FLOOR,clamp,lerp,sm,noise,fbm,rng,segD}=L;
const out=path.dirname(new URL(import.meta.url).pathname)+'/..';
const W=NX+1,H=NZ+1,N=W*H,h=new Float32Array(N),px=i=>X0+(i%W)*CELL,pz=i=>Z0+((i/W)|0)*CELL;
const each=f=>{for(let i=0;i<N;i++)f(i,px(i),pz(i))};
/* a cliff with a ledge part way up: u is how far past its foot you are */
const cliff=(u,H,led)=>{if(u<=0)return 0;const a=H*(.40+.24*led),w1=a/6,w2=(H-a)/6.4;return u<w1?u/w1*a:u<w1+6?a+(u-w1)*.3:Math.min(H,a+1.8+(u-w1-6)/w2*(H-a-1.8))};
const PK=.965,PN=1-Math.sqrt(1-PK*PK),prof=u=>(1-Math.sqrt(1-u*u*PK*PK))/PN;
const gauss=(d,w)=>Math.exp(-((d/w)**2));
/* a butte: a skirt of rubble, then a sheer tower with a flat top */
function butte(x,z,[bx,bz,foot,r,H]){const q=.9+.2*noise(x*.11+bx,z*.11),d=Math.hypot(x-bx,z-bz)*q;if(d>foot)return 0;const skirt=H*(bx>440&&bz>200?.44:.34)*Math.pow(sm(foot,r*.9,d),1.25);const flute=(noise(Math.atan2(z-bz,x-bx)*5+9,bx)-.5)*r*.22;return Math.max(skirt,d<r+flute+3?H*(.985+.03*noise(x*.2,z*.2))*sm(r+flute+3,r+flute-1.2,d):0)}
const{GC,OAK,SAB,riverAt,levelAt}=L;
const riv=(o,x,z,m)=>{const q=riverAt(o,x,z,m);return q?{d:q[0],s:q[1],u:q[2],y:levelAt(o,q[1])}:null};
/* cliffs that go down in steps, like the canyon does. d: how far from the river, top: the rim */
const canyon=(d,lv,top,n)=>{const w=GC.w,b=lv+22;let y;
 if(d<w+4)y=lv+1.1*sm(w-1,w+4,d);else if(d<w+15)y=lv+1.1+sm(w+4,w+15,d)*18;else if(d<44)y=lv+19+(d-w-15)/(44-w-15)*4.5;
 else{const H=top-b-1.5,u=(d-44)/34,st=(p,q)=>sm(p,q,u);y=b+1.5+H*(.30*st(0,.14)+.05*st(.14,.30)+.28*st(.30,.44)+.06*st(.44,.62)+.31*st(.64,.80))}
 return y};
function height(x,z){
 const rz=L.rimZ(x),up=rz-z,pl=L.platY(x,z),inS=sm(-215,-130,x)*sm(330,250,x);
 /* the low country: red desert round Sedona, falling away south into the Sonoran */
 let lo=3.4+5.4*sm(-250,-150,x)*sm(215,110,z)*sm(400,320,x);lo+=5*sm(320,430,x)*sm(170,60,z);
 let y=lo+(fbm(x*.017,z*.017)-.42)*7;{const t=fbm(x*.012+40,z*.012),k=sm(.56,.68,t);y+=k*(3+4*noise(x*.05,z*.05));const led=y/2.6,f=led-Math.floor(led);y=lerp(y,(Math.floor(led)+sm(.55,.95,f))*2.6,.45*k)}
 y=Math.max(y,lo-1.6);
 /* red benches at the foot of the rim */
 {const d=-up;if(d>0&&d<46&&inS>0){const k=inS*sm(46,30,d)*sm(.40,.55,noise(x*.028,z*.02+3));y=Math.max(y,lo+k*(8+7*noise(x*.05,z*.05)))}}
 /* the plateau, and the rim it ends in */
 if(up>-4){const p=pl+(fbm(x*.02+9,z*.02)-.45)*5,east=sm(330,372,x),v=lo+lerp(cliff(up+(noise(x*.07,z*.07)-.5)*8,p-lo,noise(x*.02,z*.02)),(p-lo)*sm(0,62,up),east);y=Math.max(y,v)}
 /* mesas close the world in, lower along the top */
 {const e=Math.min(x-X0,X1-x,z-Z0,Z1-z),k=noise(x*.013+3,z*.013+8);if(e<34){const g=riv(GC,x,z,70),o=riv(OAK,x,z,60),gap=Math.min(g?sm(18,60,g.d):1,o?sm(12,40,o.d):1),h=up>0?(x>330?20:13):34+k*36;y+=cliff(24+(k-.5)*22-e,h,noise(x*.02,z*.02))*gap}}
 /* the San Francisco Peaks: an old volcano with the top blown off, a high bowl scooped out of the west side */
 {const P=L.PEAKS,dx=x-P.x,dz=z-P.z,D=Math.hypot(dx,dz*1.02);if(D<P.r+16){const a=Math.atan2(dz,dx),t=D/P.r,rib=1-.10*Math.abs(Math.sin(a*7+noise(D*.03,a*2)*2))*sm(.25,.5,t)*sm(1.1,.8,t);
   let v=50+90*Math.pow(clamp(1-t*(1.0-.05*Math.sin(a*3+1)),0,1),1.10)*rib;
   for(const q of[L.HUMPH,L.AGAS]){const d=Math.hypot(x-q.x,z-q.z);v=Math.max(v,q.h-d*.92-Math.max(0,d-26)*.30)}
   /* Upper Bowl, and the Inner Basin on the far side */
   {const d=Math.hypot(x-182,(z+272)*.9);v-=12*Math.pow(sm(48,0,d),1.1)}{const d=Math.hypot(x-262,z+252);v-=22*sm(40,0,d)}
   /* two groomed runs, smooth and wide */
   v=Math.max(v,40);y=Math.max(y,lerp(y,v,sm(P.r+16,P.r-14,D)))}}
 /* the crater: a raised rim thrown up all round */
 {const c=L.CRATER,d=Math.hypot(x-c.x,z-c.z);if(d<c.R+46)y=Math.max(y,lerp(y,23+9*sm(c.R+44,c.R+2,d)+(noise(x*.09,z*.09)-.5)*2.4*sm(c.R+4,c.R+14,d),sm(c.R+46,c.R+30,d)))}
 /* Painted Desert: soft striped hills */
 {const d=L.paintD(x,z);if(d<14){const k=sm(14,-8,d),r=1-Math.abs(noise(x*.034+5,z*.034+1)*2-1);let v=21+Math.pow(r,2.2)*17*sm(.34,.6,noise(x*.018+2,z*.018));v=lerp(21,v,sm(4,15,L.trailD(x,z)));y=lerp(y,v,k)}}
 for(const b of L.BUTTES)if(b[1]>-150&&Math.abs(x-b[0])<b[2]*1.2&&Math.abs(z-b[1])<b[2]*1.2)y=Math.max(y,butte(x,z,b)+lo*sm(b[2],b[2]*.4,Math.hypot(x-b[0],z-b[1])));
 /* Bell Rock: terraces stacked into a bell, with a knob on top */
 {const b=L.BELL,d=Math.hypot(x-b.x,z-b.z)*(.93+.14*noise(Math.atan2(z-b.z,x-b.x)*2+5,3));if(d<b.r){const t=1-d/b.r,raw=b.h*(.16*sm(0,.12,t)+.16*sm(.18,.32,t)+.20*sm(.38,.50,t)+.24*sm(.56,.70,t)+.24*sm(.78,.92,t));y=Math.max(y,lo+raw)}}
 /* Cathedral Rock: a broad shoulder, then spires */
 {const c=L.CATH,d=Math.hypot(x-c.x,(z-c.z)*1.15);if(d<c.r)y=Math.max(y,lo+c.h*(.5*sm(c.r,c.r*.62,d)+.5*sm(c.r*.56,c.r*.34,d)));for(const[sx_,sz_,r,h]of L.SPIRES){const q=Math.hypot(x-sx_,z-sz_);if(q<r+4)y=Math.max(y,h*(.96+.05*noise(x*.3,z*.3))*sm(r+3.4,r-1,q))}}
 /* Airport Mesa */
 {const a=L.AIR,d=Math.hypot(x-a.x,z-a.z)+(noise(x*.06,z*.06)-.5)*7;if(d<a.r+16)y=Math.max(y,lo-1+cliff((a.r+14-d)*1.3,a.h-lo+1,.5))}
 /* Broken Arrow: rolling slickrock with the famous bits on it */
 {const d=L.baD(x,z);if(d<10){const k=sm(10,-4,d),F=lo+1;let q=F+(fbm(x*.045,z*.045)-.5)*4;
   for(const[cx,cz,a,l,w,fh]of L.FINS){const dx=x-cx,dz=z-cz,u=(dx*Math.cos(a)+dz*Math.sin(a))/l,v=(-dx*Math.sin(a)+dz*Math.cos(a))/w,e=u*u*u*u+v*v;if(e<1)q=Math.max(q,F-1+fh*Math.pow(1-e,.6))}
   {const s=L.SUB,dx=x-s.x,dz=z-s.z,u=(dx*Math.cos(s.a)+dz*Math.sin(s.a)),v=(-dx*Math.sin(s.a)+dz*Math.cos(s.a)),e=(u/s.l)**4+(v/s.w)**2;if(e<1)q=Math.max(q,F-1+s.h*Math.pow(1-e,.55));const c=Math.hypot((u+6)/5,v/3.6);if(c<1)q=Math.max(q,F+s.h-1+3.2*Math.pow(1-c*c,.5))}
   {const c=L.CHICK,d2=Math.hypot(x-c.x,z-c.z)/c.r;if(d2<1.5)q=Math.max(q,F+c.h*(1-sm(.52,1.5,d2))+(noise(x*.1,z*.1)-.5)*.8)}
   {const c=L.CIRCLE,d2=Math.hypot(x-c.x,z-c.z);if(d2<c.r+8){q=lerp(q,F-.2,sm(c.r+8,c.r+1,d2)*.8);if(d2<6.5)q=Math.max(q,F+5*Math.pow(1-(d2/6.5)**2,.6))}}
   /* the staircase drops west: six ledges */
   {const G=L.STAIR,u=(x-G.x)/G.L+.5,v=z-G.z;if(u>-.02&&u<1.6&&Math.abs(v)<11){const s=clamp(u,0,1)*6,st=(Math.floor(s)+sm(.42,1,s%1))/6,edge=1-sm(6,11,Math.abs(v));q=Math.max(q,F+G.H*st*(1-sm(1.15,1.6,u))*edge)}}
   /* the Slide: one long smooth ramp */
   {const G=L.SLIDE,u=(z-G.z)/G.L+.5,v=x-G.x;if(u>-.02&&u<1.5&&Math.abs(v)<12)q=Math.max(q,F+G.H*sm(0,.9,u)*(1-sm(1.0,1.5,u))*(1-sm(6,12,Math.abs(v))))}
   /* the White Line: a shelf that climbs across a sheer wall */
   {const T=L.TWIN,dx=x-T.x,dz=z-T.z,d2=Math.hypot(dx,dz),a=Math.atan2(dz,dx);/* starts on the south side, runs round the west to the north */let t=(a-1.35)/3.6;if(a<-2.2)t=(a+6.283-1.35)/3.6;if(t>-.05&&t<1&&d2>T.r-2&&d2<T.r+13){const ly=lerp(F+c0(x,z),T.ly+6,sm(0,.55,t));if(d2<T.r+8.5)q=Math.max(q<ly?ly:Math.min(q,ly),0);else q=Math.min(Math.max(q,lerp(ly,F,sm(T.r+8.5,T.r+12,d2))),ly);y=Math.min(y,d2<T.r+3?y:q);if(d2<T.r+8.5&&d2>T.r+1.5){return ly}}}
   y=Math.max(lerp(y,q,k),y>q+9?y:-99)}}
 /* the granite dells: heaps of rounded rock */
 for(const[cx,cz,r,h]of L.DELLS){const d=Math.hypot(x-cx,z-cz);if(d<r){const e=d/r,l=.86+.28*noise(x*.16+cx,z*.16);y=Math.max(y,lo-1+(h+1)*Math.pow(1-Math.pow(e,2.5),.62)*l)}}
 /* the Santa Catalinas: ribs of gold rock with forest on top */
 {const t=L.catK(x,z);if(t<1.12){const C=L.CAT,a=Math.atan2(z-C.z,x-C.x),r1=1-Math.abs(noise(x*.032+3,z*.032)*2-1),r2=1-Math.abs(noise(x*.07+9,z*.07+4)*2-1),v=C.h*Math.pow(clamp(1.06-t,0,1),.92)*(.66+.40*r1*sm(1.05,.6,t)*sm(.12,.42,t)+.22*sm(.42,.12,t))+r2*13*sm(1.05,.8,t)*sm(.15,.4,t);y=Math.max(y,lo-1+Math.min(v,92+(v-92)*.22))}}
 for(const[cx,cz,r,h]of L.TMTN){const d=Math.hypot(x-cx,z-cz)/r;if(d<1)y=Math.max(y,lo-1+h*Math.pow(1-d,1.1)*(.8+.4*noise(x*.09,z*.09)))}
 /* the RC flats, with a skatepark rim */
 {const d=L.gobD(x,z);if(d<16){const k=sm(16,0,d);y=lerp(y,3.2+(fbm(x*.05,z*.05)-.5)*1.1,k)}const r=L.gobR(x,z),G=L.GRIM;if(r>-G.in&&r<34){const open=sm(4.5,10,L.trailD(x,z))*sm(15,24,L.roadDist(x,z)),up_=G.H*prof(clamp((r+G.in)/G.in,0,1)),dn=sm(G.top+15,G.top,r+(noise(x*.06,z*.06)-.5)*5),v=3.2+up_*dn;y=r<G.top?lerp(Math.min(y,4),v,open):Math.max(y,lerp(3,v,open))}}
 /* Oak Creek Canyon, cut back into the plateau */
 {const o=riv(OAK,x,z,80);if(o&&o.d<60){const n=(noise(x*.05,z*.05)-.5)*12+(noise(x*.016+3,z*.016)-.5)*16,fl=o.y+1.5+Math.max(0,o.d-14)*.12;if(z<-96||x>-60&&z<-70){const w=25+n*.6+10*sm(-150,-100,z),v=fl+cliff(o.d-w,Math.max(8,pl-fl+3),noise(x*.03,z*.03));y=Math.min(y,v)}
   /* elsewhere the banks sit just above the water */
   if(o.d<34){const k=sm(34,13,o.d);y=lerp(y,Math.max(Math.min(y,o.y+7),o.y+1.4+.05*o.d),k*(y<40||z<-96?1:0))}}}
 /* the Grand Canyon */
 {const g=riv(GC,x,z,130);if(g&&g.d<92){const n=(noise(x*.022,z*.022)-.5)*46+(noise(x*.06+7,z*.06)-.5)*17,d=g.d<GC.w+6?g.d:Math.max(GC.w+6,g.d+n*sm(GC.w+6,46,g.d)*(g.d<44?.35:1)),v=canyon(d,g.y,pl+1);y=Math.min(y,v)}}
 for(const b of L.BUTTES)if(b[1]<=-200&&Math.abs(x-b[0])<b[2]*1.2&&Math.abs(z-b[1])<b[2]*1.2){const g=riv(GC,x,z,130);if(g&&g.d>GC.w+7){const v=22+butte(x,z,[...b.slice(0,4),b[4]-20]);if(v>22.5)y=Math.max(y,v)}}
 /* Sabino Canyon */
 {const s=riv(SAB,x,z,40);if(s&&s.d<34){const v=s.y+1.0+Math.max(0,s.d-9)*1.15;y=s.d<10?lerp(s.y+1,Math.min(y,v),sm(4,10,s.d)):Math.min(y,v);y=Math.max(y,s.y+.6)}}
 /* pads and targets */
 return y}
const c0=()=>9;
/* a quick grid of the raw land */
each((i,x,z)=>h[i]=height(x,z));
const at=(x,z)=>{const u=clamp((x-X0)/CELL,0,NX-.001),v=clamp((z-Z0)/CELL,0,NZ-.001),i=u|0,j=v|0,f=u-i,g=v-j,a=j*W+i;return f+g<1?h[a]+(h[a+1]-h[a])*f+(h[a+W]-h[a])*g:h[a+W+1]+(h[a+W]-h[a+W+1])*(1-f)+(h[a+1]-h[a+W+1])*(1-g)};
const disc=(x,z,r,f)=>{const i0=clamp(((x-r-X0)/CELL)|0,0,NX),i1=clamp(((x+r-X0)/CELL+1)|0,0,NX),j0=clamp(((z-r-Z0)/CELL)|0,0,NZ),j1=clamp(((z+r-Z0)/CELL+1)|0,0,NZ);for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){const X=X0+i*CELL,Z=Z0+j*CELL;f(j*W+i,Math.hypot(X-x,Z-z),X,Z)}};
const calm=(X,Z)=>{if(L.baD(X,Z)<2||L.bowlD(X,Z)<8||L.cratD(X,Z)<8||L.peakD(X,Z)<L.PEAKS.r&&at(X,Z)>70||Math.abs(L.gobR(X,Z))<30&&L.gobD(X,Z)<30||Math.hypot(X-L.TWIN.x,Z-L.TWIN.z)<34)return true;const g=riverAt(GC,X,Z,26),o=riverAt(OAK,X,Z,18);return!!(g&&g[0]<22||o&&o[0]<14)};
/* rain carves the high ground a little so the rims are not flat */
const dry=h.slice();
{const r=rng(5);for(let n=0;n<30000;n++){let x=r()*(NX-3)+1,z=r()*(NZ-3)+1;if(h[((z|0)*W)+(x|0)]<30)continue;let dx=0,dz=0,v=1;for(let k=0;k<24;k++){const i=x|0,j=z|0,f=x-i,q=z-j,a=j*W+i,A=h[a],B=h[a+1],C=h[a+W],D=h[a+W+1];
   const gx=(B-A)*(1-q)+(D-C)*q,gz=(C-A)*(1-f)+(D-B)*f;dx=dx*.3-gx;dz=dz*.3-gz;const l=Math.hypot(dx,dz);if(l<1e-4)break;dx/=l;dz/=l;const nx=x+dx,nz=z+dz;if(nx<1||nz<1||nx>NX-2||nz>NZ-2)break;
   if(!calm(X0+x*CELL,Z0+z*CELL)&&A>30){const take=.13*v*(1-k/24);h[a]-=take*(1-f)*(1-q);h[a+1]-=take*f*(1-q);h[a+W]-=take*(1-f)*q;h[a+W+1]-=take*f*q}x=nx;z=nz;v=Math.min(v+.1,2)}}}
/* the rain only digs, so drops that meet drill deep cones. Fill every hollow it made up to where water would spill out, but never above the land it started from: bowls, the crater and the lake stay */
function flood(){const f=new Float32Array(N).fill(1e9),q=[];
 const push=(v,a)=>{let k=q.push([v,a])-1;while(k){const p=(k-1)>>1;if(q[p][0]<=q[k][0])break;const t=q[p];q[p]=q[k];q[k]=t;k=p}};
 const pop=()=>{const r=q[0],e=q.pop();if(q.length){q[0]=e;let k=0;for(;;){let c=2*k+1;if(c>=q.length)break;if(c+1<q.length&&q[c+1][0]<q[c][0])c++;if(q[k][0]<=q[c][0])break;const t=q[c];q[c]=q[k];q[k]=t;k=c}}return r};
 for(let j=0;j<=NZ;j++)for(let i=0;i<=NX;i++)if(!i||!j||i===NX||j===NZ){const a=j*W+i;f[a]=h[a];push(h[a],a)}
 while(q.length){const[v,a]=pop(),i=a%W,j=(a/W)|0;for(const[x,y]of[[1,0],[-1,0],[0,1],[0,-1]]){const I=i+x,J=j+y;if(I<0||J<0||I>NX||J>NZ)continue;const n=J*W+I;if(f[n]<1e8)continue;f[n]=Math.max(v,h[n]);push(f[n],n)}}
 return f}
{const f=flood();for(let a=0;a<N;a++)h[a]=Math.max(h[a],Math.min(dry[a],f[a]))}
/* roads and the cut trails: work out a smooth grade along each one, then cut and fill the land to it */
const roadD=new Float32Array(N).fill(99);
const onDeck=(x,z)=>L.DECKS.some(d=>{const[u,v,l]=L.deckU(d,x,z);return d.k==='road'&&u>1&&u<l-1&&Math.abs(v)<7});
const pin=[[50,-150],[-50,-150]];
function grade(p,o){const n=p.length,closed=Math.hypot(p[0][0]-p[n-1][0],p[0][1]-p[n-1][1])<8,raw=p.map(q=>Math.max(at(q[0],q[1]),1.2)),dk=p.map(q=>onDeck(q[0],q[1])),wt=p.map(()=>1);let y=raw.slice();const l=i=>Math.hypot(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1])||1;
 /* over a bridge the grade carries straight across */
 for(let i=0;i<n;i++)if(dk[i]){let a=i;while(a>0&&dk[a])a--;let b=i;while(b<n-1&&dk[b])b++;y[i]=raw[i]=lerp(raw[a],raw[b],(i-a)/(b-a||1))}
 const lim=(dir)=>{const e=y.slice();for(let r=0;r<(closed?2:1);r++){for(let i=1;i<n;i++)e[i]=dir>0?Math.min(e[i],e[i-1]+o.g*l(i)):Math.max(e[i],e[i-1]-o.g*l(i));for(let i=n-2;i>=0;i--)e[i]=dir>0?Math.min(e[i],e[i+1]+o.g*l(i+1)):Math.max(e[i],e[i+1]-o.g*l(i+1));if(closed)e[0]=e[n-1]=dir>0?Math.min(e[0],e[n-1]):Math.max(e[0],e[n-1])}return e};
 const lo=lim(1),hi=lim(-1);y=lo.map((v,i)=>lerp(v,hi[i],o.fill??.35));
 for(let k=0;k<o.sm;k++){const c=y.slice();for(let i=0;i<n;i++){const a=i?i-1:closed?n-2:0,b=i<n-1?i+1:closed?1:n-1;if(i===0&&!closed||i===n-1&&!closed)continue;y[i]=(c[a]+c[b]+c[i]*2)/4}}
 return y}
function carve(p,y,o){const best=new Map();for(let k=1;k<p.length;k++){const a=p[k-1],b=p[k];if(o.road&&onDeck((a[0]+b[0])/2,(a[1]+b[1])/2))continue;const R=o.w+o.max+3,i0=clamp(((Math.min(a[0],b[0])-R-X0)/CELL)|0,0,NX),i1=clamp(((Math.max(a[0],b[0])+R-X0)/CELL)|0,0,NX),j0=clamp(((Math.min(a[1],b[1])-R-Z0)/CELL)|0,0,NZ),j1=clamp(((Math.max(a[1],b[1])+R-Z0)/CELL)|0,0,NZ);
  for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){const q=j*W+i,x=X0+i*CELL,z=Z0+j*CELL,dx=b[0]-a[0],dz=b[1]-a[1],t=clamp(((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz),0,1),d=Math.hypot(x-a[0]-dx*t,z-a[1]-dz*t),e=best.get(q);if(!e||d<e[0])best.set(q,[d,lerp(y[k-1],y[k],t)])}}
 for(const[q,[d,v]]of best){if(o.road&&d<roadD[q])roadD[q]=d;const cut=Math.abs(h[q]-v),w=clamp(3+cut*o.sl,4,o.max),ws=L.waterSd(px(q),pz(q));if(ws<1&&!o.over)continue;if(d<o.w+w)h[q]=lerp(v,h[q],sm(o.w,o.w+w,d))}}
for(const r of L.ROADS){const y=grade(r.p,{g:.20,sm:26,fill:.4});r.y=y;carve(r.p,y,r.n==='lemmon'?{w:5.2,sl:.30,max:8,road:1}:{w:5.4,sl:.62,max:27,road:1})}
for(const t of L.TRAILS)if(t.g){const y=grade(t.p,{g:t.jeep?.24:t.n==='bright'?.42:.30,sm:10,fill:.25});carve(t.p,y,{w:t.w,sl:.42,max:9})}
for(let k=0;k<4;k++){const c=h.slice();each((i,x,z)=>{if(x<X0+6||x>X1-6||z<Z0+6||z>Z1-6)return;const d=L.trailD(x,z);if(d<5.5&&L.waveD(x,z)>2&&L.humpD(x,z)>1&&L.bowlD(x,z)>1.5&&L.baD(x,z)>0&&L.waterSd(x,z)>2){const a=(c[i-1]+c[i+1]+c[i-W]+c[i+W]+c[i]*2)/6;h[i]=lerp(a,h[i],sm(2.6,5.5,d))}})}
/* level ground for pads, camp and targets */
const pads=[[L.CAMP.x,L.CAMP.z,13],[L.TARGET.x,L.TARGET.z,11],[L.TARGET2.x,L.TARGET2.z,11],[L.TARGET3.x,L.TARGET3.z,11],[L.DANCE.x,L.DANCE.z,13],[L.LODGE.x,L.LODGE.z,14],[L.LOWELL.x,L.LOWELL.z,8],...L.PADS.map(p=>[p.x,p.z,p.k==='bal'?9:7])];
for(const[x,z,r]of pads){let a=0,n=0;disc(x,z,r*.6,(i,d)=>{if(d<r*.6){a+=h[i];n++}});a/=n||1;const w=L.waterSd(x,z);disc(x,z,r+9,(i,d,X,Z)=>{if(L.waterSd(X,Z)>1&&roadD[i]>5)h[i]=lerp(a,h[i],sm(r,r+9,d))})}
/* bowls: the lip meets the land, or stands a little above it */
for(const b of L.BOWLS){const[bx,bz,R,D,,gate,,gate2,off]=b;let a=0,n=0;disc(bx,bz,R+7,(i,d)=>{if(d>R+1&&d<R+7){a+=h[i];n++}});a/=n;const crat=R>40,lip=crat?a+1:a+off,fl=Math.max(lip-D,1.2);b[4]=fl;disc(bx,bz,R+24,(i,d,x,z)=>{let y=h[i];if(d<R)y=fl+(lip-fl)*prof(clamp((d-R*(crat?.40:.34))/(R*(crat?.60:.66)),0,1));else y=lerp(lip,y,sm(0,crat?14:9,d-R));
  for(const q of[gate,gate2]){const gx=-Math.sin(q),gz=-Math.cos(q),u=(x-bx)*gx+(z-bz)*gz,v=Math.abs((x-bx)*gz-(z-bz)*gx);if(u>R*.3&&v<9.5&&d<R+20){const ramp=crat?lerp(fl,h[i],sm(R*.45,R+16,u)):fl+Math.max(0,u-R*.5)*.30;y=lerp(Math.min(y,Math.max(fl,ramp)),y,sm(4.8,9.5,v))}}h[i]=y})}
/* rocks that curl like a wave, and humps */
for(const[qx,qz,R,Hh]of L.WAVES){let fl=1e9;disc(qx,qz,R,(i,d)=>{if(d<R)fl=Math.min(fl,h[i])});fl=Math.min(fl+1,at(qx,qz));disc(qx,qz,R+7,(i,d)=>{let y=lerp(h[i],Math.min(h[i],fl),sm(R+7,R,d));if(d<R){const u=clamp((R-d)/(R*.72),0,1);y=Math.max(y,fl+Hh*prof(u)+sm(R*.3,0,d)*.6)}h[i]=y})}
for(const[qx,qz,R,Hh]of L.HUMPS)disc(qx,qz,R,(i,d)=>{const e=d/R;if(e<1)h[i]+=Hh*Math.pow(1-e*e,1.5)});
/* last of all the water: beds dug below it, banks kept above it */
each((i,x,z)=>{for(const o of L.RIVERS){const q=riverAt(o,x,z,34);if(!q)continue;const lv=levelAt(o,q[1]),sd=L.rivSd(o,x,z,34);if(sd<0)h[i]=lv+Math.max(sd*.62,o===SAB?-.5:-4.2)-.15;else if(sd<9){const near=lv+(o===GC?.5:.35)+sd*.10;if(h[i]<near)h[i]=lerp(near,h[i],sm(6,9,sd));else if(o!==SAB)h[i]=lerp(Math.min(h[i],near+1.2),h[i],sm(0,4.5,sd))}else if(o!==SAB&&sd<15&&h[i]<lv+.4)h[i]=lv+.4}
 {const sd=L.lakeSd(x,z)-(noise(x*.08,z*.08)-.5)*3;if(sd<18){let isl=0;for(const[cx,cz,r]of L.DELLS)if(Math.hypot(x-cx,z-cz)<r*.97)isl=1;if(sd<0){if(!isl)h[i]=Math.max(sd*.55,-5)-.15}else if(!isl)h[i]=lerp(Math.min(h[i],.35),h[i],sm(0,15,sd))}}});
each((i,x,z)=>{for(const d of L.DECKS)for(const e of[d.a,d.b]){const q=Math.hypot(x-e[0],z-e[1]);if(q<9&&d.k!=='road'&&L.waterSd(x,z)>1)h[i]=lerp(at(e[0],e[1]),h[i],sm(4,9,q))}});
/* and any narrow hole left between a cutting and a cliff is filled to its rim. Wide hollows, bowls and water are meant to be there */
{const f=flood(),seen=new Uint8Array(N);for(let a=0;a<N;a++)if(!seen[a]&&f[a]-h[a]>.6){const S=[a];seen[a]=1;for(let k=0;k<S.length;k++)for(const e of[S[k]+1,S[k]-1,S[k]+W,S[k]-W])if(e>=0&&e<N&&!seen[e]&&f[e]-h[e]>.6){seen[e]=1;S.push(e)}
 if(S.length*CELL*CELL>200)continue;if(S.some(e=>{const x=X0+(e%W)*CELL,z=Z0+((e/W)|0)*CELL;return L.waterSd(x,z)<3||L.bowlD(x,z)<2||L.cratD(x,z)<2||L.waveD(x,z)<1||L.baD(x,z)<0}))continue;for(const e of S)h[e]=f[e]}}
/* ---------- light: sun shadows and soft occlusion ---------- */
const slope=(x,z)=>Math.hypot(at(x+1.3,z)-at(x-1.3,z),at(x,z+1.3)-at(x,z-1.3))/2.6;
/* the quarter pipes in the RC valley */
each((i,x,z)=>{h[i]=L.RCP.on(x,z,h[i])});
const ao=new Float32Array(N);each((i,x,z)=>{let o=0;for(let a=0;a<12;a++){let m=0;for(const r of[4,9,18,34])m=Math.max(m,(at(x+Math.cos(a*.5236)*r,z+Math.sin(a*.5236)*r)-h[i])/r);o+=Math.atan(m)/1.571}ao[i]=1-o/12});
const SL=Math.hypot(SUN[0],SUN[2]),sunTan=SUN[1]/SL,sx=SUN[0]/SL,sz=SUN[2]/SL;
/* ---------- what grows and lies where ---------- */
const nearRoad=(x,z)=>roadD[clamp(Math.round((x-X0)/CELL),0,NX)+W*clamp(Math.round((z-Z0)/CELL),0,NZ)];
const deckD=(x,z)=>{let d=99;for(const k of L.DECKS)d=Math.min(d,segD(x,z,k.a,k.b)-k.hw);return d};
const runs=(x,z)=>{/* open ski runs: a fan of three down the west side */const P=L.PEAKS;for(const[a,b]of[[[196,-262],[122,-236]],[[200,-284],[130,-278]],[[190,-240],[134,-208]]])if(segD(x,z,a,b)<13)return true;return Math.hypot(x-182,(z+272)*.9)<40};
const clear=(x,z,m)=>L.RCP.D(x,z)<2||Math.abs(L.gobR(x,z)+2)<13||nearRoad(x,z)<m+4||L.trailD(x,z)<m||deckD(x,z)<m+1||L.waveD(x,z)<5||L.humpD(x,z)<3||L.bowlD(x,z)<4||L.SPOTS.some(s=>Math.hypot(x-s.x,z-s.z)<(s.n==='South Rim'?17:8))||Math.hypot(x-L.CAMP.x,z-L.CAMP.z)<15||[L.TARGET,L.TARGET2,L.TARGET3].some(t=>Math.hypot(x-t.x,z-t.z)<14)||L.PADS.some(p=>Math.hypot(x-p.x,z-p.z)<12)||Math.hypot(x-L.DANCE.x,z-L.DANCE.z)<15||Math.hypot(x-L.LODGE.x,z-L.LODGE.z)<20||Math.hypot(x-L.LOWELL.x,z-L.LOWELL.z)<11||Math.abs(x-L.TOWN.x)<30&&Math.abs(z-L.TOWN.z)<26&&x>74||L.ARCHES.some(a=>Math.hypot(x-a.x,z-a.z)<a.w+6)||L.VORTEX.some(v=>Math.hypot(x-v.x,z-v.z)<5)||L.ART.some(a=>Math.hypot(x-a[0],z-a[1])<6)||L.peakD(x,z)<L.PEAKS.r+6&&runs(x,z)||Math.hypot(x-206,z+24)<0;
const lists={};const put=(t,x,z,s,r,c=0)=>{(lists[t]=lists[t]||[]).push([x,z,s,r,c])};const R=rng(77);
const cells=new Map();const room=(x,z,r)=>{const a=Math.floor(x/8),b=Math.floor(z/8);for(let i=-1;i<2;i++)for(let j=-1;j<2;j++)for(const q of cells.get((a+i)+','+(b+j))||[])if(Math.hypot(q[0]-x,q[1]-z)<r+q[2])return false;const k=a+','+b;(cells.get(k)||cells.set(k,[]).get(k)).push([x,z,r]);return true};
{const st=5.0;for(let a=X0+7;a<X1-7;a+=st)for(let b=Z0+7;b<Z1-7;b+=st){const x=a+(R()-.5)*st*.95,z=b+(R()-.5)*st*.95,y=at(x,z),q=R(),s=slope(x,z);const ws=L.waterSd(x,z);if(ws<1.5||s>(L.peakD(x,z)<100?1.6:1.25)||clear(x,z,3.2))continue;const n=fbm(x*.03+4,z*.03),north=L.rimZ(x)-z,pk=L.peakD(x,z)<L.PEAKS.r+10,cat=L.catK(x,z),f=sm(.42,.62,n);
  const go=(t,s,r,c)=>{if(room(x,z,r))put(t,x,z,s,R(),c)};
  if(L.paintD(x,z)<4||L.cratD(x,z)<22){if(L.paintD(x,z)<0&&q<.11&&s<.7)go('log',.8+R()*.7,2);else if(q<.05)go('sage',.7+R()*.5,.8);continue}
  if(L.baD(x,z)<0){if(q<.05)go('juniper',.6+R()*.5,2);else if(q<.09)go('agave',.7+R()*.5,.8);continue}
  if(L.dellD(x,z)<0){if(q<.10&&s<.8)go('pine',.5+R()*.35,2);else if(q<.24&&s<.8)go('juniper',.6+R()*.5,1.8);else if(q<.30)go('sage',.7+R()*.5,.8);continue}
  if(pk){if(y>128||s>1.55)continue;const asp=n>.56&&y<96;if(q<(y>84?.30:.42))go(asp?'aspen':y>78?'snowfir':'pine',.62+R()*.45,1.7);continue}
  if(cat<1.06){if(y>76){if(q<.55)go('pine',.6+R()*.42,1.7)}else if(y>44){if(q<.24)go('juniper',.7+R()*.5,1.8)}else if(q<.24)go('saguaro',.7+R()*.55,1.5,(R()*3)|0);else if(q<.32)go('ocotillo',.8+R()*.5,1);else if(q<.42)go('pear',.8+R()*.5,.9);continue}
  if(north>0&&x<330){const g=L.rivSd(GC,x,z,130);if(y<pl_(x,z)-7){/* down in a canyon */if(L.rivSd(OAK,x,z,60)<26&&q<.42)go(R()<.45?'pine':'cotton',.75+R()*.5,2,R()<.75?1:0);else if(g<60&&q<.06)go(R()<.5?'agave':'sage',.8+R()*.6,.9);continue}
   if(q<.12+f*.33)go(x<-190&&R()<.5?'juniper':R()<.10&&x>-60?'aspen':'pine',.62+R()*.5,1.9);else if(q>.94)go('sage',.7+R()*.6,.8);continue}
  if(x>330&&z<130){if(q<.03+f*.05)go('juniper',.6+R()*.5,2);else if(q<.12+f*.14)go('sage',.7+R()*.7,.8);continue}
  if(L.rivSd(OAK,x,z,60)<17){if(q<.30)go('cotton',.75+R()*.5,2.1,R()<.7?1:0);continue}
  const son=sm(150,205,z+ (noise(x*.02,z*.02)-.5)*40);
  if(son>.5){/* the Sonoran Desert */
   if(L.gobD(x,z)<8){if(q<.02)go('pear',.8+R()*.5,.9);continue}
   const thick=x>-130&&x<310?1:.42;
   if(q<(.10+f*.22)*thick)go('saguaro',.72+R()*R()*.75,1.5,(R()*3)|0);else if(q<.12*thick+f*.22*thick+.06)go('palo',.75+R()*.5,1.7);else if(q<.12*thick+f*.22*thick+.115)go('pear',.8+R()*.6,.9);else if(q<.12*thick+f*.22*thick+.18)go('ocotillo',.8+R()*.5,1);else if(q>.95)go('sage',.7+R()*.5,.8);continue}
  /* Sedona: junipers, agave, prickly pear */
  if(q<.035+f*.16)go('juniper',.62+R()*.62,1.9);else if(q<.07+f*.18)go('sage',.7+R()*.6,.8);else if(q>.95)go('agave',.8+R()*.5,.8);else if(q>.88)go('pear',.8+R()*.5,.9)}}
function pl_(x,z){return L.platY(x,z)}
/* rubble under the cliffs, boulders in the dells, stones along the water */
for(let k=0;k<26000;k++){const x=X0+8+R()*(X1-X0-16),z=Z0+8+R()*(Z1-Z0-16),y=at(x,z),s=slope(x,z),ws=L.waterSd(x,z);if(ws<.5||s>1.1||clear(x,z,2.8)||L.paintD(x,z)<0||L.cratD(x,z)<4||y>120)continue;let foot=0;for(let a=0;a<4;a++)foot=Math.max(foot,at(x+[7,-7,0,0][a],z+[0,0,7,-7][a])-y);const shore=ws<4;
 if((foot>9&&R()<.34)||(shore&&R()<.20)||R()<.006){const q=.5+R()*R()*(foot>9?2.8:1.4);if(room(x,z,q))put('rock',x,z,q,R(),L.dellD(x,z)<0?1:L.catK(x,z)<1.1?2:L.peakD(x,z)<L.PEAKS.r+10?3:0)}}
/* ---------- colour ---------- */
const hex=c=>[(c>>16&255)/255,(c>>8&255)/255,(c&255)/255],mix=(a,b,t)=>[lerp(a[0],b[0],t),lerp(a[1],b[1],t),lerp(a[2],b[2],t)];
const K=Object.fromEntries(Object.entries({sand:0xe0935c,sand2:0xcf7646,dust:0xe8ab78,sage:0xa9a56c,red:0xb9482a,red2:0xcf6438,dark:0x93391f,rose:0xdd825a,cream:0xf3d6a6,white:0xf7ead0,beach:0xeac694,wet:0xa9785a,bed:0x4f8a86,slick:0xdf8b5a,slick2:0xcf6c42,snow:0xf8faff,snow2:0xe6edf9,forest:0xa8a066,forest2:0xc7a86c,cinder:0x6a5a5c,gran:0xe3ad86,gran2:0xd1906c,gran3:0xf4cfa8,gold:0xd8b078,gold2:0xb98f5f,moss:0x8b9a58,son:0xe4bf86,son2:0xd1a468,son3:0xb7ab68}).map(([k,v])=>[k,hex(v)]));
/* rock laid down in layers: which colour the cliff is at this height, by country */
const band=(set,y,x,z)=>{const t=(y+noise(x*.03,z*.03)*7+noise(x*.09,z*.09)*1.6)/7.2,i=Math.floor(t),f=sm(.78,1,t-i),c=k=>set[Math.floor(L.hash(k*31+7,set.length*13)*set.length)%set.length];return mix(c(i),c(i+1),f)};
const SED=[K.red,K.red2,K.red,K.dark,K.red2,K.rose,K.red2],PAINT=[hex(0xa9637a),hex(0xf0d8be),hex(0xd4694c),hex(0x8f8fa8),hex(0xe9b48e),hex(0xb7506a),hex(0xf3e3cc),hex(0x9a7ba0)],GOLD=[K.gold,K.gold2,K.gold,hex(0xe6c896),hex(0xa8845c)];
/* the canyon's own layers from the rim down: Kaibab, Coconino, Hermit, Supai, Redwall, Muav, Bright Angel shale, Tapeats, and black Vishnu schist by the river */
const GCB=[[.93,hex(0xf0e0bd)],[.84,hex(0xf8ecd2)],[.74,hex(0xc4553a)],[.60,hex(0xd8835a)],[.42,hex(0xb8452c)],[.35,hex(0xd9b78a)],[.27,hex(0x9fae86)],[.22,hex(0xb98a62)],[-9,hex(0x6d5560)]];
const layer=(t)=>{for(let i=0;i<GCB.length;i++)if(t>GCB[i][0]){const f=i?sm(GCB[i-1][0]-.025,GCB[i-1][0],t):0;return i?mix(GCB[i][1],GCB[i-1][1],f):GCB[i][1]}return GCB[8][1]};
const col=new Uint8Array(N*3),typ=new Uint8Array(N);
each((i,x,z)=>{const y=h[i],s=slope(x,z),n=fbm(x*.055,z*.055),n2=noise(x*.23,z*.23),north=L.rimZ(x)-z,pl=L.platY(x,z),up=sm(-6,10,north)*(x<350?1:0);let t=0;
 let c=mix(K.sand2,K.sand,sm(.34,.60,n));c=mix(c,K.dust,sm(.58,.74,fbm(x*.03+9,z*.03))*.7);c=mix(c,K.sage,sm(.50,.70,fbm(x*.02+4,z*.02+7))*.55);
 /* the Sonoran: paler, greener */
 {const q=sm(130,205,z+(noise(x*.02,z*.02)-.5)*44);if(q>0){let v=mix(K.son2,K.son,sm(.34,.62,n));v=mix(v,K.son3,sm(.48,.68,fbm(x*.024+4,z*.024+7))*.75);c=mix(c,v,q)}}
 {const q=sm(-250,-300,x)*sm(170,130,z)*sm(-60,-30,z);if(q>0)c=mix(c,mix(K.gold,K.moss,sm(.4,.65,n)),q*.8)}
 if(x>330&&z<150){const q=sm(320,366,x)*sm(170,110,z);c=mix(c,mix(hex(0xe3b78a),hex(0xc99a6e),n),q*.85)}
 /* pine needles and dry grass on the plateau */
 if(up>0&&y>pl-9){c=mix(c,mix(K.forest2,K.forest,sm(.38,.62,n)),up*.92);t=6}
 let r=band(SED,y,x,z);{const top=lerp(40,PLATTOP(x,z),up);r=mix(r,K.cream,sm(top-15,top-10,y+(noise(x*.05,z*.05)-.5)*5)*(north>-30?1:0)*.95);if(north<-20){const hi=sm(52,64,y);r=mix(r,K.cream,hi*.55)}}
 r=mix(r,hex(0x5a3330),sm(.66,.80,noise(x*.20+z*.09,y*.012))*.30);
 const steep=Math.max(sm(.70,1.15,s),(y>14+pl*0&&north<-14&&s>.35?.45:0));
 {const g=riverAt(GC,x,z,118);if(g&&up>.3&&y<pl-3){const lv=levelAt(GC,g[1]),q=clamp((y-lv)/(pl+1-lv),0,1),v=layer(q+(noise(x*.06,z*.06)-.5)*.03);r=mix(v,mix(v,hex(0x4a3038),.4),sm(.68,.82,noise(x*.2+z*.09,y*.012))*.5);c=s>.55?r:mix(r,q<.36?mix(hex(0xb9a27c),K.moss,sm(.45,.65,n)*.7):K.dust,.55);t=s>.95?3:0;if(q<.1&&s<.5){c=mix(K.beach,c,sm(2,9,g[0]-GC.w));t=2}}else c=mix(c,r,steep)}
 if(s>.95&&t!==3)t=3;
 {const o=riverAt(OAK,x,z,46);if(o&&o[0]<30&&s<.7&&(up>0||o[0]<20)){c=mix(c,mix(K.moss,hex(0xa8a45c),n),sm(30,12,o[0])*.75);t=6}}
 {const d=L.waterSd(x,z);if(d<4.5&&s<.9){c=mix(c,mix(K.beach,K.slick,L.baD(x,z)<30?.5:0),1-sm(1.5,4.5,d));t=2}}
 /* cinders, forest and snow on the Peaks */
 {const D=L.peakD(x,z);if(D<L.PEAKS.r+14&&y>50){const k=sm(L.PEAKS.r+14,L.PEAKS.r-4,D);c=mix(c,s>1.25?mix(K.cinder,hex(0x8a767a),sm(.4,.6,noise(x*.1,y*.09))):mix(K.forest,K.forest2,n),k);const sn=sm(L.SNOWY-9,L.SNOWY+3,y+(n-.5)*16)*(1-sm(1.6,2.1,s));if(sn>0){c=mix(c,mix(K.snow2,K.snow,sm(.3,.55,n)),sn);if(sn>.5)t=9}}}
 {const d=L.baD(x,z);if(d<6){const k=sm(6,-3,d);c=mix(c,mix(mix(K.slick,K.slick2,sm(.4,.6,noise(x*.06,z*.06))),K.cream,sm(.62,.76,noise(x*.05+z*.03,y*.22))*.45),k*(s>1.5?.5:1));if(d<2&&s<1.7)t=8;
   /* the White Line itself, and black rubber where the jeeps go */
   const T=L.TWIN,q=Math.hypot(x-T.x,z-T.z);if(q<T.r+9&&q>T.r-1&&y>15&&y<33&&s<1.6){c=mix(c,K.white,.9);t=2}const j=L.near(x,z,L.TRAILS[1].p,9);if(j<2.6)c=mix(c,hex(0x7a4a3c),.45*sm(2.6,.8,j))}}
 {const d=L.cratD(x,z);if(d<40){c=mix(c,mix(hex(0xe6cfa6),hex(0xc9a678),sm(.4,.62,n)),sm(40,6,d));if(d<1){const rr=(d+L.CRATER.R)/L.CRATER.R;c=mix(hex(0xe9dcc2),mix(hex(0xd9b98a),hex(0xb98a62),sm(.4,.6,noise(x*.08,z*.08))),sm(.35,.8,rr));t=rr>.4?7:2}}}
 {const d=L.paintD(x,z);if(d<6){const w=sm(6,-6,d),q=band(PAINT,(y-21)*3.0,x,z);c=mix(c,y<23?mix(hex(0xe9c9a8),hex(0xd9a9a0),n2):q,w);if(d<-2&&y>22.5)t=10}}
 if(L.dellD(x,z)<0){let in_=0;for(const[cx,cz,q]of L.DELLS)if(Math.hypot(x-cx,z-cz)<q*.98)in_=1;if(in_&&y>.5){c=mix(mix(K.gran,K.gran2,sm(.36,.62,n)),K.gran3,sm(.6,.75,n2)*.6);c=mix(c,hex(0x8a6558),sm(.68,.82,noise(x*.22+z*.1,y*.02))*.45);t=8}}
 {const k=L.catK(x,z);if(k<1.08&&y>7){const w=sm(1.08,.98,k);let v=s>.75?band(GOLD,y,x,z):mix(K.gold,K.moss,sm(.46,.68,n)*.6);if(y>70)v=mix(v,s>1.1?band(GOLD,y,x,z):mix(K.forest2,K.moss,n*.6),sm(70,84,y));c=mix(c,v,w);t=s>1?3:6}}
 for(const[cx,cz,q]of L.TMTN)if(Math.hypot(x-cx,z-cz)<q)c=mix(c,mix(hex(0xb98a62),K.son3,n),sm(q,q*.5,Math.hypot(x-cx,z-cz))*.6);
 for(const b of L.BOWLS){if(b[2]>40)continue;const d=Math.hypot(x-b[0],z-b[1])-b[2];if(d<3){c=mix(c,hex(0xe9a06c),sm(5,0,d));if(d<.5)t=7}}
 for(const[qx,qz,R]of L.WAVES){const d=Math.hypot(x-qx,z-qz);if(d<R){c=mix(c,mix(K.slick2,K.cream,sm(0,.5,Math.sin(y*2.1+noise(x*.12,z*.12)*3))*.8),sm(R,R-2.5,d));t=7}}
 for(const[qx,qz,R]of L.HUMPS){const d=Math.hypot(x-qx,z-qz)/R;if(d<1.1&&t!==9&&t!==8){c=mix(c,hex(0xd98a50),sm(1.1,.8,d)*.8);c=mix(c,mix(K.cream,K.slick,sm(.45,.65,n)),sm(.66,.40,d+(n2-.5)*.3));if(d<.95)t=2}}
 {const r=L.gobR(x,z);if(r>-L.GRIM.in+1.5&&r<1.5&&y>4){c=mix(c,hex(0xe2905e),.7);t=7}else if(L.gobD(x,z)<4){c=mix(c,mix(hex(0xe2ab72),hex(0xcf8d58),sm(.35,.6,n)),.8);t=1}}
 {const q=L.RCP.at(x,z);if(q&&q.e>.4&&q.v>.8){const w=q.v<q.R?sm(.8,2.4,q.v):q.v<q.R+q.q.top?1:sm(q.R+q.q.top+3,q.R+q.q.top,q.v);c=mix(c,q.v<q.R?mix(hex(0xd8b48a),hex(0xe9cfa6),sm(.4,.6,noise(x*.9,z*.12))):hex(0xb98a5c),w*sm(.4,.8,q.e))}}
 /* under water, and at a distance the bed is all you see: paint it like water */
 {const d=L.waterSd(x,z);let lv=0;for(const o of L.RIVERS){const q=riverAt(o,x,z,30);if(q)lv=levelAt(o,q[1])}if(d<-.6&&y<lv+.2)c=mix(K.wet,K.bed,sm(-.6,-2.4,d))}
 const shade=.62+.38*Math.pow(ao[i],1.4);c=c.map((v,k)=>v*lerp(shade,1,.14-.05*k)*(.965+n2*.07));
 for(let k=0;k<3;k++)col[i*3+k]=clamp(Math.round(c[k]*255),0,255);typ[i]=t});
function PLATTOP(x,z){return L.platY(x,z)}
/* ---------- the map texture: R sun shadow, G road distance, B dashes on roads, trails elsewhere ---------- */
const MW=2048,MH=Math.round(MW*NZ/NX),MU=(X1-X0)/MW,sh=new Float32Array(MW*MH),G=new Uint8Array(MW*MH),B=new Uint8Array(MW*MH);
for(let j=0;j<MH;j++)for(let i=0;i<MW;i++){const x=X0+(i+.5)*MU,z=Z0+(j+.5)*MU,y0=at(x,z);if(L.waterSd(x,z)<-1)continue;let m=0;for(let d=1.3;d<210;d*=1.12,d+=.4){const q=at(x+sx*d,z+sz*d)-(y0+.3+sunTan*d);if(q>0){m=1;break}const soft=1+q/(d*.045+.5);if(soft>m)m=soft}sh[j*MW+i]=clamp(m,0,1)}
const HT={pine:[13,2.3],snowfir:[10,1.9],aspen:[9,1.6],juniper:[4,2],cotton:[9,2.4],sage:[1,.8],saguaro:[7,.75],palo:[4.4,2.2],ocotillo:[4,.8],pear:[1.1,.9],agave:[.8,.8],log:[.8,2],rock:[1,.9]};
function cone(x,z,height,r,blunt){const len=Math.min(height/sunTan,34),ex=-sx*len,ez=-sz*len,R=r+1.5,x0=Math.floor((Math.min(x,x+ex)-R-X0)/MU),x1=Math.ceil((Math.max(x,x+ex)+R-X0)/MU),z0=Math.floor((Math.min(z,z+ez)-R-Z0)/MU),z1=Math.ceil((Math.max(z,z+ez)+R-Z0)/MU);
 for(let j=Math.max(0,z0);j<Math.min(MH,z1);j++)for(let i=Math.max(0,x0);i<Math.min(MW,x1);i++){const qx=X0+(i+.5)*MU-x,qz=Z0+(j+.5)*MU-z,t=clamp((qx*ex+qz*ez)/(len*len),0,1),d=Math.hypot(qx-ex*t,qz-ez*t),w=r*(blunt?1:1-t*.86),v=(1-sm(w-.5,w+.5,d))*.92;const k=j*MW+i;if(v>sh[k])sh[k]=v}}
for(const t in HT)for(const p of lists[t]||[])cone(p[0],p[1],HT[t][0]*p[2],HT[t][1]*p[2],t!=='pine'&&t!=='snowfir');
/* arches, bridges and tunnels throw shade too */
for(const a of L.ARCHES){const c=Math.cos(a.yaw),s=-Math.sin(a.yaw);for(let q=0;q<=16;q++){const t=q/16*Math.PI,u=Math.cos(t)*a.w,y=Math.sin(t)*a.h,l=y/sunTan;cone(a.x+c*u-sx*l,a.z+s*u-sz*l,1,a.t*.8,1)}}
for(const d of L.DECKS){const Ld=Math.hypot(d.b[0]-d.a[0],d.b[1]-d.a[1]);for(let q=0;q<=40;q++){const u=q/40,y=lerp(at(d.a[0],d.a[1]),at(d.b[0],d.b[1]),u)+3,gx=lerp(d.a[0],d.b[0],u),gz=lerp(d.a[1],d.b[1],u);let l=0;for(let q=0;q<90;q+=1.5)if(at(gx-sx*q,gz-sz*q)>=y-sunTan*q){l=q;break}cone(lerp(d.a[0],d.b[0],u)-sx*l,lerp(d.a[1],d.b[1],u)-sz*l,1,d.hw,1)}}
function stroke(p,R,fn){for(let k=1,acc=0;k<p.length;k++){const a=p[k-1],b=p[k];if(R>9&&onDeck((a[0]+b[0])/2,(a[1]+b[1])/2))continue;const l=Math.hypot(b[0]-a[0],b[1]-a[1]),x0=Math.max(0,Math.floor((Math.min(a[0],b[0])-R-X0)/MU)),x1=Math.min(MW-1,Math.ceil((Math.max(a[0],b[0])+R-X0)/MU)),z0=Math.max(0,Math.floor((Math.min(a[1],b[1])-R-Z0)/MU)),z1=Math.min(MH-1,Math.ceil((Math.max(a[1],b[1])+R-Z0)/MU));
 for(let j=z0;j<=z1;j++)for(let i=x0;i<=x1;i++){const x=X0+(i+.5)*MU,z=Z0+(j+.5)*MU,t=clamp(((x-a[0])*(b[0]-a[0])+(z-a[1])*(b[1]-a[1]))/(l*l),0,1),d=Math.hypot(x-a[0]-(b[0]-a[0])*t,z-a[1]-(b[1]-a[1])*t);if(d<R)fn(j*MW+i,d,acc+t*l)}acc+=l}}
for(const r of L.ROADS)stroke(r.p,10,(k,d,u)=>{const v=Math.round((1-d/10)*255);if(v>=G[k]){G[k]=v;if(d<4.7)B[k]=u%9<4.5?255:128}});
for(const t of L.TRAILS)stroke(t.p,5,(k,d)=>{if(G[k]<130){const v=Math.round((1-d/5)*255);if(v>B[k])B[k]=v}});
const png=new PNG({width:MW,height:MH,colorType:2,inputHasAlpha:true});for(let i=0;i<MW*MH;i++){png.data[i*4]=Math.round(sh[i]*255);png.data[i*4+1]=G[i];png.data[i*4+2]=B[i];png.data[i*4+3]=255}
fs.writeFileSync(out+'/map.png',PNG.sync.write(png,{colorType:2,inputHasAlpha:true,deflateLevel:9}));
/* ---------- write ---------- */
const kinds=Object.keys(lists),meta={kinds:kinds.map(k=>[k,lists[k].length])};let tot=0;for(const k of kinds)tot+=lists[k].length;
const hs=new Int16Array(N),lk=new Uint8Array(N);for(let i=0;i<N;i++)hs[i]=clamp(Math.round(h[i]*100),-32000,32000);
const items=new Int16Array(tot*5);let o=0;for(const k of kinds)for(const p of lists[k]){items[o++]=Math.round(p[0]*50);items[o++]=Math.round(p[1]*50);items[o++]=Math.round(p[2]*1000);items[o++]=Math.round(p[3]*1000);items[o++]=p[4]}
let mj=JSON.stringify(meta);while((mj.length+4)%4)mj+=' ';const hd=Buffer.alloc(4);hd.writeUInt32LE(mj.length);
fs.writeFileSync(out+'/world.bin',Buffer.concat([hd,Buffer.from(mj),Buffer.from(hs.buffer),Buffer.from(items.buffer),Buffer.from(col.buffer),Buffer.from(typ.buffer),Buffer.from(lk.buffer)]));
{const bad=[];for(const p of L.SPOTS)bad.push(p.n+' '+at(p.x,p.z).toFixed(1));console.log(bad.join(' | '));for(const r of L.ROADS){let g=0,w='';for(let i=1;i<r.p.length;i++){const l=Math.hypot(r.p[i][0]-r.p[i-1][0],r.p[i][1]-r.p[i-1][1])||1,q=Math.abs(r.y[i]-r.y[i-1])/l;if(q>g){g=q;w=r.p[i].map(v=>v|0).join(',')}}console.log(r.n,'steepest',g.toFixed(2),w,'max y',Math.max(...r.y).toFixed(0))}}
console.log('items',meta.kinds.map(k=>k.join(' ')).join(', '),'total',tot,'max h',h.reduce((a,b)=>Math.max(a,b)));
/* a picture of it, for checking */
if(process.env.PREVIEW){const q=new PNG({width:MW,height:MH});for(let j=0;j<MH;j++)for(let i=0;i<MW;i++){const x=X0+(i+.5)*MU,z=Z0+(j+.5)*MU,k=clamp(Math.round((x-X0)/CELL),0,NX)+W*clamp(Math.round((z-Z0)/CELL),0,NZ),y=at(x,z),p=(j*MW+i)*4;let c=[col[k*3],col[k*3+1],col[k*3+2]];
  const nx=at(x-1,z)-at(x+1,z),nz=at(x,z-1)-at(x,z+1),l=Math.hypot(nx,2,nz),d=clamp((nx*SUN[0]+2*SUN[1]+nz*SUN[2])/l,0,1)*(1-.6*sh[j*MW+i]);c=c.map((v,q)=>v*(.42+.06*q+.75*d));
  if(G[j*MW+i]>150)c=[86,80,98];else if(B[j*MW+i]>170&&G[j*MW+i]<110)c=[250,236,200];if(L.waterSd(x,z)<0)c=[60,140,170];
  q.data[p]=clamp(c[0],0,255);q.data[p+1]=clamp(c[1],0,255);q.data[p+2]=clamp(c[2],0,255);q.data[p+3]=255}
 fs.writeFileSync(process.env.PREVIEW,PNG.sync.write(q))}
