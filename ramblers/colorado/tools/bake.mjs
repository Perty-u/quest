/* Builds world.bin and map.png from layout.js.  node tools/bake.mjs   (needs: npm i pngjs) */
import fs from 'fs';import path from 'path';import {createRequire} from 'module';import * as L from '../layout.js';
const require=createRequire(process.env.NODE_LIBS?process.env.NODE_LIBS+'/':import.meta.url);const{PNG}=require('pngjs');
const{X0,Z0,CELL,NX,NZ,X1,Z1,SUN,FLOOR,clamp,lerp,sm,noise,fbm,rng,segD,k:kq}=L;
const out=path.dirname(new URL(import.meta.url).pathname)+'/..';
const W=NX+1,H=NZ+1,N=W*H,h=new Float32Array(N),px=i=>X0+(i%W)*CELL,pz=i=>Z0+((i/W)|0)*CELL;
const each=f=>{for(let i=0;i<N;i++)f(i,px(i),pz(i))};
/* a cliff with a ledge part way up: u is how far past its foot you are */
const cliff=(u,H,led)=>{if(u<=0)return 0;const a=H*(.40+.24*led),w1=a/6,w2=(H-a)/6.4;return u<w1?u/w1*a:u<w1+6?a+(u-w1)*.3:Math.min(H,a+1.8+(u-w1-6)/w2*(H-a-1.8))};
const PK=.965,PN=1-Math.sqrt(1-PK*PK),prof=u=>(1-Math.sqrt(1-u*u*PK*PK))/PN;
const gauss=(d,w)=>Math.exp(-((d/w)**2));
/* a butte: a skirt of rubble, then a sheer tower with a flat top */
function butte(x,z,[bx,bz,foot,r,H]){const q=.9+.2*noise(x*.11+bx,z*.11),d=Math.hypot(x-bx,z-bz)*q;if(d>foot)return 0;const skirt=H*.34*Math.pow(sm(foot,r*.9,d),1.25);const flute=(noise(Math.atan2(z-bz,x-bx)*5+9,bx)-.5)*r*.22;return Math.max(skirt,d<r+flute+3?H*(.985+.03*noise(x*.2,z*.2))*sm(r+flute+3,r+flute-1.2,d):0)}
const{ARK,GUN,ANI,MED,riverAt,levelAt}=L;
const riv=(o,x,z,m)=>{const q=riverAt(o,x,z,m);return q?{d:q[0],s:q[1],u:q[2],y:levelAt(o,q[1])}:null};
/* a mountain: a skirt that steepens, ribs and gullies running down it, a sharp top */
function peak(x,z,m,b){const dx=x-m.x,dz=z-m.z,D=Math.hypot(dx,dz);if(D>m.r*1.75)return-99;/* a wide forested skirt, so the peaks grow out of country and not out of a lawn */const sk=b-1+22*Math.pow(clamp(1-D/(m.r*1.75),0,1),1.25)*(.7+.6*noise(x*.03+m.x,z*.03)),a=Math.atan2(dz,dx),w=1+.10*Math.sin(a*3+m.x*.1)+.07*Math.sin(a*5+m.z*.1),t=D/(m.r*w);if(t>=1.15)return sk;
 const gul=Math.abs(Math.sin(a*4.5+m.x*.07+noise(D*.045+m.z,a*1.7)*2.6)),rib=1-(m.c===1?.05:.15)*(1-gul)*sm(.10,.35,t)*sm(1.12,.75,t),p=Math.pow(clamp(1-t,0,1),m.c===1?1.0:1.14);
 let v=b-3+(m.h-b+3)*p*rib+(noise(x*.06,z*.06)-.5)*6*sm(1.05,.6,t)*sm(.08,.3,t);
 if(m.c===1){/* the Bells: red ledges stacked like plates */const l=v/8.5,f=l-Math.floor(l);v=lerp(v,(Math.floor(l)+sm(.30,.95,f))*8.5,.72*sm(1,.8,t))}
 return Math.max(v,sk)}
/* a cliff with a gap in the rim, for water to come over */
const FY=new Map();
function height(x,z){
 const b=L.baseY(x,z),west=sm(kq(-400),kq(-470),x)*sm(kq(40),kq(-20),z),plain=sm(L.hogX(z)+30,L.hogX(z)-10,x);
 let y=b+(fbm(x*.016,z*.016)-.45)*lerp(4,17,plain)*(1-sm(30,-20,L.slvD(x,z))*.85);
 /* rolling forested country between the peaks */
 {const h=Math.pow(1-Math.abs(noise(x*.014+7,z*.014)*2-1),2)*20*plain*sm(14,60,L.roadDist(x,z))*(1-west)*sm(-10,60,L.slvD(x,z));y+=h}
 /* the hogback: a red ridge where the plains stop */
 {const u=x-L.hogX(z)+6,g=noise(z*.03,5);if(u>-26&&u<20&&z>kq(-340)&&z<kq(80)&&Math.abs(z-kq(-288))>58)y=Math.max(y,b+(u<0?13*sm(-24,0,u):13*sm(11,0,u))*sm(.30,.5,g))}
 /* the big wall of the Front Range foothills */
 for(const m of L.MTS){const v=peak(x,z,m,b);if(v>y)y=v}
 for(const m of L.MESAS){const d=Math.hypot(x-m.x,z-m.z)+(noise(x*.03,z*.03)-.5)*30+(noise(x*.09,z*.09)-.5)*9;if(d<m.r+22)y=Math.max(y,b-1+cliff((m.r+16-d)*1.15,m.h-b,noise(x*.02,z*.02)))}
 for(const q of L.BUTTES)if(Math.abs(x-q[0])<q[2]*1.2&&Math.abs(z-q[1])<q[2]*1.2)y=Math.max(y,b+butte(x,z,q));
 /* red desert out west rolls in low ledges */
 if(west>0){const l=y/2.8,f=l-Math.floor(l);y=lerp(y,(Math.floor(l)+sm(.5,.95,f))*2.8,.55*west)}
 /* the Flatirons: slabs tipped up against the mountain, smooth to the east, broken off to the west */
 for(const s of L.IRONS){const u=s.x+17-x,v=Math.abs(z-s.z)/(s.w*(1-.35*clamp(u/34,0,1)));if(u>-2&&u<34&&v<1.25){const e=sm(1.25,.92,v),top=s.h/1.75,v1=u<top?u*1.75:s.h-Math.max(0,u-top)*3.6;y=Math.max(y,lerp(y,b+v1,e))}}
 /* Red Rocks: two ships of stone with the seats between them */
 {const R_=L.ROCKS,dx=x-R_.x,dz=z-R_.z;if(Math.abs(dx)<46&&Math.abs(dz)<44){const seat=clamp((-dx+2)*.42,0,15)*sm(-44,-34,dx);if(Math.abs(dz)<16&&dx<14)y=lerp(b+1+seat,y,sm(11,16,Math.abs(dz))*0+sm(-34,-44,dx));if(dx>=-2&&dx<30&&Math.abs(dz)<18)y=lerp(b+1,y,Math.max(sm(20,30,dx),sm(14,18,Math.abs(dz))));
   for(const s of[-1,1]){const u=(dx+8)/30,v=(dz-s*21)/(6.5*(1-.4*u*u)),e=u*u*u*u+v*v;if(e<1)y=Math.max(y,b+(s<0?31:27)*Math.pow(1-e,.34)*(1-.35*u))}}}
 /* the Garden of the Gods: fins stood on edge */
 for(const[cx,cz,a,l,w,h]of L.FINSR){const dx=x-cx,dz=z-cz,u=(dx*Math.cos(a)+dz*Math.sin(a))/l,v=(-dx*Math.sin(a)+dz*Math.cos(a))/w,e=u*u*u*u+v*v;if(e<1)y=Math.max(y,b-1+h*Math.pow(1-e,.30)*(.72+.42*noise(u*2.6+cx,cz)))}
 for(const[cx,cz,r,h]of L.LUMPS){const d=Math.hypot(x-cx,z-cz);if(d<r){const e=d/r;y=Math.max(y,b-1+(h+1)*Math.pow(1-Math.pow(e,2.5),.62)*(.86+.28*noise(x*.16+cx,z*.16)))}}
 /* the San Luis Valley, and the dunes */
 {const d=L.duneD(x,z);if(d<26){const g=26+(fbm(x*.02,z*.02)-.45)*2;y=lerp(g+L.duneY(x,z),y,sm(2,26,d))}}
 /* the truck park: rolling slickrock with the good bits on it */
 {const d=L.baD(x,z)+(noise(x*.05,z*.05)-.5)*18;if(d<14){const k=sm(14,-4,d),F=L.BA.y;let q=F+(fbm(x*.045,z*.045)-.5)*4;
   for(const[cx,cz,a,l,w,fh]of L.FINS){const dx=x-cx,dz=z-cz,u=(dx*Math.cos(a)+dz*Math.sin(a))/l,v=(-dx*Math.sin(a)+dz*Math.cos(a))/w,e=u*u*u*u+v*v;if(e<1)q=Math.max(q,F-1+fh*Math.pow(1-e,.6))}
   {const s=L.SUB,dx=x-s.x,dz=z-s.z,u=(dx*Math.cos(s.a)+dz*Math.sin(s.a)),v=(-dx*Math.sin(s.a)+dz*Math.cos(s.a)),e=(u/s.l)**4+(v/s.w)**2;if(e<1)q=Math.max(q,F-1+s.h*Math.pow(1-e,.55));const c=Math.hypot((u+6)/5,v/3.6);if(c<1)q=Math.max(q,F+s.h-1+3.2*Math.pow(1-c*c,.5))}
   {const c=L.CHICK,d2=Math.hypot(x-c.x,z-c.z)/c.r;if(d2<1.5)q=Math.max(q,F+c.h*(1-sm(.52,1.5,d2))+(noise(x*.1,z*.1)-.5)*.8)}
   {const c=L.CIRCLE,d2=Math.hypot(x-c.x,z-c.z);if(d2<c.r+8){q=lerp(q,F-.2,sm(c.r+8,c.r+1,d2)*.8);if(d2<6.5)q=Math.max(q,F+5*Math.pow(1-(d2/6.5)**2,.6))}}
   {const G=L.STAIR,u=(x-G.x)/G.L+.5,v=z-G.z;if(u>-.02&&u<1.6&&Math.abs(v)<11){const s=clamp(u,0,1)*6,st=(Math.floor(s)+sm(.42,1,s%1))/6,edge=1-sm(6,11,Math.abs(v));q=Math.max(q,F+G.H*st*(1-sm(1.15,1.6,u))*edge)}}
   {const G=L.SLIDE,u=(z-G.z)/G.L+.5,v=x-G.x;if(u>-.02&&u<1.5&&Math.abs(v)<12)q=Math.max(q,F+G.H*sm(0,.9,u)*(1-sm(1.0,1.5,u))*(1-sm(6,12,Math.abs(v))))}
   {const T=L.TWIN,d2=Math.hypot(x-T.x,z-T.z);q=Math.max(q,F-1+T.h*(.30*sm(T.r+9,T.r,d2)+.70*sm(T.r+1.5,T.r-4,d2+(noise(x*.2,z*.2)-.5)*3)))}
   y=lerp(y,q,k)}}
 /* the RC flats, with a skatepark rim */
 {const Y=L.GOB.y,d=L.gobD(x,z);if(d<16){const k=sm(16,0,d);y=lerp(y,Y+(fbm(x*.05,z*.05)-.5)*1.1,k)}const r=L.gobR(x,z),G=L.GRIM;if(r>-G.in&&r<34){const open=sm(4.5,10,L.trailD(x,z))*sm(15,24,L.roadDist(x,z)),up_=G.H*prof(clamp((r+G.in)/G.in,0,1)),dn=sm(G.top+15,G.top,r+(noise(x*.06,z*.06)-.5)*5),v=Y+up_*dn;y=r<G.top?lerp(Math.min(y,Y+1),v,open):Math.max(y,lerp(Y,v,open))}}
 /* the airport lies dead flat */
 {const d=L.airD(x,z);if(d<40)y=lerp(L.AIR.y,y,sm(2,40,d))}
 /* rivers. The Arkansas and the Gunnison each cut one sheer gorge; elsewhere they run in open valleys */
 for(const[o,x0,x1,rim]of[[ARK,kq(258),kq(340),53],[GUN,kq(-352),kq(-246),57]]){const g=riv(o,x,z,130);if(!g||g.d>=100)continue;const n=(noise(x*.03,z*.03)-.5)*18+(noise(x*.09+7,z*.09)-.5)*8,go=sm(x0-34,x0,x)*sm(x1+34,x1,x);
   if(go>0){/* bring the land up to a level rim, then drop straight down */const top=rim+(noise(x*.02,z*.02)-.5)*5,up_=lerp(y,Math.max(y,top),sm(100,46,g.d)*go),d=g.d+n*sm(o.w+6,30,g.d),w=o.w+5,wall=g.y+1.2+cliff((d-w)*1.0,Math.max(6,up_-g.y-1.2),noise(x*.05,z*.05));y=lerp(y,Math.min(up_,wall),go)}
   if(go<1&&g.d<60){const v=g.y+1.6+Math.max(0,g.d-o.w-4)*.42+Math.abs(n)*.25;y=lerp(Math.min(y,v),y,Math.max(go,sm(34,60,g.d)));y=lerp(Math.max(y,g.y+1.2),y,sm(20,34,g.d))}}
 {const o=riv(ANI,x,z,70);if(o&&o.d<48){const v=o.y+1.5+Math.max(0,o.d-13)*.72+(noise(x*.06,z*.06)-.5)*5*sm(10,24,o.d);y=lerp(Math.min(y,v),y,sm(30,48,o.d));y=lerp(Math.max(y,o.y+1.2),y,sm(16,28,o.d))}}
 {const s=riv(MED,x,z,40);if(s&&s.d<26){const v=s.y+.8+Math.max(0,s.d-8)*.5;y=lerp(Math.min(y,v),y,sm(12,26,s.d));y=Math.max(y,s.y+.5)}}
 /* the reservoir and the little lakes sit in level basins */
 {const d=L.lakeSd(x,z);if(d<52){const Y=L.LAKE.y;y=lerp(Y+1.4+Math.max(0,d)*.10,y,sm(4,52,d))}for(const t of L.TARNS){const e=(Math.hypot((x-t.x)/t.rx,(z-t.z)/t.rz)-1)*t.rz;if(e<30)y=lerp(t.y+1.2+Math.max(0,e)*.09,y,sm(3,30,e))}}
 /* falls: a head wall with a level lip */
 for(const f of L.FALLS){const u=(x-f.x)*f.ux+(z-f.z)*f.uz,v=Math.abs((x-f.x)*f.uz-(z-f.z)*f.ux);if(u>-14&&u<40&&v<26){let Y=FY.get(f);if(Y===undefined){FY.set(f,-1);Y=height(f.x,f.z);FY.set(f,Y)}if(Y<0)continue;const e=sm(26,12,v)*sm(40,24,u)*sm(-14,-4,u),c=Y+f.H*sm(7.5,11.5,u+(noise(v*.2,f.x)-.5)*2);y=lerp(y,u<8?Math.min(y,Y+1):Math.max(c,Math.min(y,c+8)),e)}}
 /* mines: a bench, and a wall behind it to dig into */
 for(const m of L.MINES){const fx=-Math.sin(m.yaw),fz=-Math.cos(m.yaw),u=(x-m.x)*fx+(z-m.z)*fz,v=Math.abs((x-m.x)*fz-(z-m.z)*fx);if(u>-36&&u<34&&v<30){let Y=FY.get(m);if(Y===undefined){FY.set(m,-1);Y=height(m.x,m.z);FY.set(m,Y)}if(Y<0)continue;const e=sm(30,14,v)*sm(34,20,u)*sm(-36,-12,u);y=lerp(y,u<9?Y:Math.max(Y+16*sm(9,14,u),y),e)}}
 /* the hot springs step down the slope */
 {const d=Math.hypot(x-L.SPA.x,z-L.SPA.z+10);if(d<54){let q=L.SPA.y+clamp(-(z-L.SPA.z)*.13,-1,5.5)+.6;for(const p of L.POOLS){const e=Math.hypot(x-p[0],z-p[1]);if(e<p[2]+3.4)q=e<p[2]-1?L.SPA.y+p[3]-1.1:lerp(L.SPA.y+p[3]+.5,q,sm(p[2]+.6,p[2]+3.4,e))}y=lerp(q,y,sm(34,54,d))}}
 return y}
/* a quick grid of the raw land */
each((i,x,z)=>h[i]=height(x,z));
const at=(x,z)=>{const u=clamp((x-X0)/CELL,0,NX-.001),v=clamp((z-Z0)/CELL,0,NZ-.001),i=u|0,j=v|0,f=u-i,g=v-j,a=j*W+i;return f+g<1?h[a]+(h[a+1]-h[a])*f+(h[a+W]-h[a])*g:h[a+W+1]+(h[a+W]-h[a+W+1])*(1-f)+(h[a+1]-h[a+W+1])*(1-g)};
const disc=(x,z,r,f)=>{const i0=clamp(((x-r-X0)/CELL)|0,0,NX),i1=clamp(((x+r-X0)/CELL+1)|0,0,NX),j0=clamp(((z-r-Z0)/CELL)|0,0,NZ),j1=clamp(((z+r-Z0)/CELL+1)|0,0,NZ);for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){const X=X0+i*CELL,Z=Z0+j*CELL;f(j*W+i,Math.hypot(X-x,Z-z),X,Z)}};
const calm=(X,Z)=>{if(L.baD(X,Z)<4||L.bowlD(X,Z)<8||L.duneD(X,Z)<12||L.runD(X,Z)<14||L.lodgeD(X,Z)<22||L.airD(X,Z)<8||L.gobD(X,Z)<34||Math.hypot(X-L.SPA.x,Z-L.SPA.z)<46||L.waterSd(X,Z)<10||L.IRONS.some(q=>Math.hypot(X-q.x,Z-q.z)<24)||Math.hypot(X-L.ROCKS.x,Z-L.ROCKS.z)<46)return true;return false};
/* rain carves the high ground a little so the rims are not flat */
const dry=h.slice();
{const r=rng(5);for(let n=0;n<52000;n++){let x=r()*(NX-3)+1,z=r()*(NZ-3)+1;if(h[((z|0)*W)+(x|0)]<34)continue;let dx=0,dz=0,v=1;for(let k=0;k<24;k++){const i=x|0,j=z|0,f=x-i,q=z-j,a=j*W+i,A=h[a],B=h[a+1],C=h[a+W],D=h[a+W+1];
   const gx=(B-A)*(1-q)+(D-C)*q,gz=(C-A)*(1-f)+(D-B)*f;dx=dx*.3-gx;dz=dz*.3-gz;const l=Math.hypot(dx,dz);if(l<1e-4)break;dx/=l;dz/=l;const nx=x+dx,nz=z+dz;if(nx<1||nz<1||nx>NX-2||nz>NZ-2)break;
   if(!calm(X0+x*CELL,Z0+z*CELL)&&A>30){const take=.12*v*(1-k/24);h[a]-=take*(1-f)*(1-q);h[a+1]-=take*f*(1-q);h[a+W]-=take*(1-f)*q;h[a+W+1]-=take*f*q}x=nx;z=nz;v=Math.min(v+.1,2)}}}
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
for(const r of L.ROADS){const o={loop:{g:.19,sm:26,fill:.4},peak:{g:.27,sm:6,fill:.5}}[r.n]||{g:.2,sm:22,fill:.4},y=grade(r.p,o);r.y=y;carve(r.p,y,r.n==='peak'?{w:5.2,sl:.30,max:9,road:1}:{w:5.4,sl:.62,max:27,road:1})}
/* where two roads meet, the second one has just been cut through the first: settle the first back in near the joins */
{const y=L.RAIL.map(()=>0),g=grade(L.RAIL,{g:.075,sm:30,fill:.5});L.RAIL.y=g;carve(L.RAIL,g,{w:3.4,sl:.6,max:20})}
for(const t of L.TRAILS)if(t.g){const y=grade(t.p,{g:t.jeep?.25:.30,sm:10,fill:.25});carve(t.p,y,{w:t.w,sl:.42,max:12})}
/* groomed runs: one smooth line from the top to the lodge */
for(const s_ of L.SKI)for(const r of s_.runs){const y=grade(r,{g:1.05,sm:22,fill:.4});for(let i=1;i<y.length;i++)y[i]=Math.min(y[i],y[i-1]);carve(r,y,{w:8.5,sl:.5,max:15})}
for(let k=0;k<4;k++){const c=h.slice();each((i,x,z)=>{if(x<X0+6||x>X1-6||z<Z0+6||z>Z1-6)return;const d=L.trailD(x,z);if(d<5.5&&L.waveD(x,z)>2&&L.humpD(x,z)>1&&L.bowlD(x,z)>1.5&&L.baD(x,z)>0&&L.waterSd(x,z)>2&&roadD[i]>6){const a=(c[i-1]+c[i+1]+c[i-W]+c[i+W]+c[i]*2)/6;h[i]=lerp(a,h[i],sm(2.6,5.5,d))}})}
/* level ground for pads, camp and targets */
const pads=[[L.CAMP.x,L.CAMP.z,13],[L.TARGET.x,L.TARGET.z,11],[L.TARGET2.x,L.TARGET2.z,9],[L.TARGET3.x,L.TARGET3.z,11],[L.FEST.x,L.FEST.z,20],[L.TOWNB.x+2,L.TOWNB.z,16],[L.UFO.x,L.UFO.z,14],[L.HOTEL.x,L.HOTEL.z,17],[L.HORSE.x,L.HORSE.z,9],...L.SKI.map(q=>[...q.lodge,12]),...L.TOWNS.map(t=>[t.x,t.z,15]),...L.LIFTS.map(t=>[t.x,t.z,6]),...L.STATIONS.map(t=>[t.x+7,t.z,8]),...L.TOWERS.map(t=>[t[0],t[1],10]),...L.PADS.filter(p=>!p.roof).map(p=>[p.x,p.z,p.k==='bal'?9:7])];
for(const[x,z,r]of pads){let a=0,n=0;disc(x,z,r*.6,(i,d)=>{if(d<r*.6){a+=h[i];n++}});a/=n||1;const w=L.waterSd(x,z);disc(x,z,r+9,(i,d,X,Z)=>{if(L.waterSd(X,Z)>1&&roadD[i]>5&&L.railD(X,Z)>4)h[i]=lerp(a,h[i],sm(r,r+9,d))})}
/* bowls: the lip meets the land, or stands a little above it */
for(const b of L.BOWLS){const[bx,bz,R,D,,gate,,gate2,off]=b;let a=0,n=0;disc(bx,bz,R+7,(i,d)=>{if(d>R+1&&d<R+7){a+=h[i];n++}});a/=n;const crat=false,lip=crat?a+1:a+off,fl=Math.max(lip-D,1.2);b[4]=fl;disc(bx,bz,R+24,(i,d,x,z)=>{let y=h[i];if(d<R)y=fl+(lip-fl)*prof(clamp((d-R*(crat?.40:.34))/(R*(crat?.60:.66)),0,1));else y=lerp(lip,y,sm(0,crat?14:9,d-R));
  for(const q of[gate,gate2]){const gx=-Math.sin(q),gz=-Math.cos(q),u=(x-bx)*gx+(z-bz)*gz,v=Math.abs((x-bx)*gz-(z-bz)*gx);if(u>R*.3&&v<9.5&&d<R+20){const ramp=crat?lerp(fl,h[i],sm(R*.45,R+16,u)):fl+Math.max(0,u-R*.5)*.30;y=lerp(Math.min(y,Math.max(fl,ramp)),y,sm(4.8,9.5,v))}}h[i]=y})}
/* rocks that curl like a wave, and humps */
for(const[qx,qz,R,Hh]of L.WAVES){let fl=1e9;disc(qx,qz,R,(i,d)=>{if(d<R)fl=Math.min(fl,h[i])});fl=Math.min(fl+1,at(qx,qz));disc(qx,qz,R+7,(i,d)=>{let y=lerp(h[i],Math.min(h[i],fl),sm(R+7,R,d));if(d<R){const u=clamp((R-d)/(R*.72),0,1);y=Math.max(y,fl+Hh*prof(u)+sm(R*.3,0,d)*.6)}h[i]=y})}
for(const[qx,qz,R,Hh]of L.HUMPS)disc(qx,qz,R,(i,d)=>{const e=d/R;if(e<1)h[i]+=Hh*Math.pow(1-e*e,1.5)});
/* last of all the water: beds dug below it, banks kept above it */
each((i,x,z)=>{for(const o of L.RIVERS){const q=riverAt(o,x,z,34);if(!q)continue;const lv=levelAt(o,q[1]),sd=L.rivSd(o,x,z,34);if(sd<0)h[i]=lv+Math.max(sd*.62,o===MED?-.45:-4.2)-.15;else if(sd<9){const near=lv+.4+sd*.10;if(h[i]<near)h[i]=lerp(near,h[i],sm(6,9,sd));else if(o!==MED)h[i]=lerp(Math.min(h[i],near+1.2),h[i],sm(0,4.5,sd))}else if(o!==MED&&sd<15&&h[i]<lv+.4)h[i]=lv+.4}
 for(const[t,sd]of[[L.LAKE,L.lakeSd(x,z)-L.wob(x,z)],...L.TARNS.map(t=>[t,(Math.hypot((x-t.x)/t.rx,(z-t.z)/t.rz)-1)*t.rz-L.wob(x,z)])])if(sd<18){if(sd<0)h[i]=t.y+Math.max(sd*.55,-5)-.15;else h[i]=lerp(Math.max(t.y+.35,Math.min(h[i],t.y+.35)),Math.max(h[i],t.y+.35),sm(0,15,sd))}});
each((i,x,z)=>{for(const d of L.DECKS)for(const e of[d.a,d.b]){const q=Math.hypot(x-e[0],z-e[1]);if(q<10&&d.k!=='road'&&L.waterSd(x,z)>1)h[i]=lerp(d.sus?d.H-.2:at(e[0],e[1]),h[i],sm(5,10,q))}});
/* and any narrow hole left between a cutting and a cliff is filled to its rim. Wide hollows, bowls and water are meant to be there */
{const f=flood(),seen=new Uint8Array(N);for(let a=0;a<N;a++)if(!seen[a]&&f[a]-h[a]>.6){const S=[a];seen[a]=1;for(let k=0;k<S.length;k++)for(const e of[S[k]+1,S[k]-1,S[k]+W,S[k]-W])if(e>=0&&e<N&&!seen[e]&&f[e]-h[e]>.6){seen[e]=1;S.push(e)}
 if(S.length*CELL*CELL>200)continue;if(S.some(e=>{const x=X0+(e%W)*CELL,z=Z0+((e/W)|0)*CELL;return L.waterSd(x,z)<3||L.bowlD(x,z)<2||L.duneD(x,z)<4||L.waveD(x,z)<1||L.baD(x,z)<0||Math.hypot(x-L.SPA.x,z-L.SPA.z)<40}))continue;for(const e of S)h[e]=f[e]}}
/* ---------- light: sun shadows and soft occlusion ---------- */
const slope=(x,z)=>Math.hypot(at(x+1.3,z)-at(x-1.3,z),at(x,z+1.3)-at(x,z-1.3))/2.6;
/* the quarter pipes in the RC valley */
each((i,x,z)=>{h[i]=L.RCP.on(x,z,h[i])});
const ao=new Float32Array(N);each((i,x,z)=>{let o=0;for(let a=0;a<12;a++){let m=0;for(const r of[4,9,18,34])m=Math.max(m,(at(x+Math.cos(a*.5236)*r,z+Math.sin(a*.5236)*r)-h[i])/r);o+=Math.atan(m)/1.571}ao[i]=1-o/12});
const SL=Math.hypot(SUN[0],SUN[2]),sunTan=SUN[1]/SL,sx=SUN[0]/SL,sz=SUN[2]/SL;
/* ---------- what grows and lies where ---------- */
const nearRoad=(x,z)=>roadD[clamp(Math.round((x-X0)/CELL),0,NX)+W*clamp(Math.round((z-Z0)/CELL),0,NZ)];
const deckD=(x,z)=>{let d=99;for(const k of L.DECKS)d=Math.min(d,segD(x,z,k.a,k.b)-k.hw);return d};
const clear=(x,z,m)=>L.runD(x,z)<8.5||L.RCP.D(x,z)<2||Math.abs(L.gobR(x,z)+2)<13||nearRoad(x,z)<m+4||L.trailD(x,z)<m||L.railD(x,z)<m+2||deckD(x,z)<m+1||L.waveD(x,z)<5||L.humpD(x,z)<3||L.bowlD(x,z)<4||L.airD(x,z)<4||L.SPOTS.some(s=>Math.hypot(x-s.x,z-s.z)<8)||pads.some(p=>Math.hypot(x-p[0],z-p[1])<p[2]+2)||L.ARCHES.some(a=>Math.hypot(x-a.x,z-a.z)<a.w+6)||L.ART.some(a=>Math.hypot(x-a[0],z-a[1])<6)||L.MINES.some(q=>Math.hypot(x-q.x,z-q.z)<15)||L.POOLS.some(p=>Math.hypot(x-p[0],z-p[1])<p[2]+3)||Math.abs(x-L.CITY.x-41)<62&&Math.abs(z-L.CITY.z-15)<38||Math.abs(x-L.ROCKS.x)<40&&Math.abs(z-L.ROCKS.z)<30||L.SKI.some(q=>Math.hypot(x-q.lodge[0],z-q.lodge[1])<21);
const lists={};const put=(t,x,z,s,r,c=0)=>{(lists[t]=lists[t]||[]).push([x,z,s,r,c])};const R=rng(77);
const cells=new Map();const room=(x,z,r)=>{const a=Math.floor(x/8),b=Math.floor(z/8);for(let i=-1;i<2;i++)for(let j=-1;j<2;j++)for(const q of cells.get((a+i)+','+(b+j))||[])if(Math.hypot(q[0]-x,q[1]-z)<r+q[2])return false;const k=a+','+b;(cells.get(k)||cells.set(k,[]).get(k)).push([x,z,r]);return true};
const snowy=(x,z,y)=>Math.hypot(x-L.RAMZ.x,z-L.RAMZ.z)<L.RAMZ.r+3?0:Math.max(sm(L.SNOWY-9,L.SNOWY+3,y+(fbm(x*.055,z*.055)-.5)*16)*(x>L.hogX(z)?0:1)*(L.wildAt(x,z,4)?0:1),L.lodgeD(x,z)<190?Math.max(sm(31,23,L.runD(x,z)+(noise(x*.09,z*.09)-.5)*12),sm(26,20,L.lodgeD(x,z))):0);
{const st=5.4;for(let a=X0+7;a<X1-7;a+=st)for(let b=Z0+7;b<Z1-7;b+=st){const x=a+(R()-.5)*st*.95,z=b+(R()-.5)*st*.95,y=at(x,z),q=R(),s=slope(x,z);const ws=L.waterSd(x,z);if(ws<1.5||s>(y>70?1.75:1.45)||clear(x,z,3.2))continue;const n=fbm(x*.03+4,z*.03),f=sm(.42,.62,n),pl=x-L.hogX(z);
  const go=(t,s,r,c)=>{if(room(x,z,r))put(t,x,z,s,R(),c)};
  if(L.duneD(x,z)<2)continue;
  if(L.baD(x,z)<0){if(q<.04)go('juniper',.6+R()*.5,2);else if(q<.07)go('sage',.7+R()*.5,.8);continue}
  if(L.gobD(x,z)<8){if(q<.02)go('yucca',.8+R()*.5,.9);continue}
  const wd=L.wildAt(x,z);if(wd&&wd.k==='moose'){if(q<.42)go('willow',.7+R()*.6,1.2);else if(q<.47)go('spruce',.6+R()*.5,1.7);continue}
  if(wd&&wd.k==='elk'){if(q<.05)go('spruce',.6+R()*.5,1.7);else if(q<.16)go('bloom',.8+R()*.5,.8,(R()*3)|0);continue}
  if(wd&&wd.k==='ram'){if(q<.05)go('bloom',.7+R()*.4,.8,(R()*3)|0);continue}
  if(pl>14){/* the plains: grass, yucca, cottonwoods where there is water */
   if(ws<17&&q<.34)go('cotton',.75+R()*.5,2.1);else if(q<.02+f*.02)go('cotton',.6+R()*.4,2.1);else if(q>.95)go('yucca',.8+R()*.6,.8);else if(q>.90)go('sage',.7+R()*.5,.8);continue}
  if(pl>-26){if(q<.18+f*.2)go('pine',.55+R()*.4,1.9);else if(q>.94)go('yucca',.8+R()*.6,.8);continue}
  if(L.slvD(x,z)<-14&&y<40){if(ws<14&&q<.3)go('cotton',.7+R()*.5,2);else if(q<.14)go('sage',.7+R()*.7,.8);continue}
  const west=sm(kq(-390),kq(-440),x)*sm(kq(60),kq(0),z)*sm(60,46,y);if(west>.5){if(q<.03+f*.10)go('juniper',.6+R()*.55,1.9);else if(q<.12+f*.16)go('sage',.7+R()*.6,.8);else if(q>.97)go('yucca',.8+R()*.5,.8);continue}
  if(ws<15&&y<62&&q<.30){go(R()<.55?'cotton':'willow',.7+R()*.5,1.9);continue}
  const sn=snowy(x,z,y);if(y>112||y>98&&s>1)continue;                       /* above the trees */
  if(sn>.4){if(q<(y>104?.12:.40))go('snowfir',.6+R()*.45,1.7);continue}
  /* aspens stand together in groves; spruce takes the rest, and the open parks fill with flowers */
  const gr=fbm(x*.022+40,z*.022+9),bells=Math.hypot(x-L.CAMP.x,z-L.CAMP.z)<120,cb=Math.hypot(x-kq(-190),z-kq(10))<90;
  if(gr>(bells?.40:cb?.46:.54)&&y<96){if(q<.46)go('aspen',.72+R()*.5,1.6)}
  else if(cb&&n<.52){if(q<.34)go('bloom',.8+R()*.6,.8,(R()*3)|0)}
  else if(z>kq(180)&&y<58&&q<.10+f*.26)go('pine',.62+R()*.5,1.9);
  else if(q<.08+f*.34)go('spruce',.62+R()*.5,1.7);else if(q>.93)go('bloom',.7+R()*.5,.8,(R()*3)|0)}}
/* whose rock is this: the nearest mountain decides */
function rockAt(x,z){let b=1.5,c=0;for(const m of L.MTS){const d=Math.hypot(x-m.x,z-m.z)/m.r;if(d<b){b=d;c=m.c}}return c}
/* rubble under the cliffs, boulders in the dells, stones along the water */
for(let k=0;k<34000;k++){const x=X0+8+R()*(X1-X0-16),z=Z0+8+R()*(Z1-Z0-16),y=at(x,z),s=slope(x,z),ws=L.waterSd(x,z);if(ws<.5||s>1.1||clear(x,z,2.8)||L.duneD(x,z)<2||y>126)continue;let foot=0;for(let a=0;a<4;a++)foot=Math.max(foot,at(x+[7,-7,0,0][a],z+[0,0,7,-7][a])-y);const shore=ws<4;
 if((foot>9&&R()<.34)||(shore&&R()<.20)||R()<.006){const q=.5+R()*R()*(foot>9?2.8:1.4);if(room(x,z,q))put('rock',x,z,q,R(),rockAt(x,z)===1?1:x<kq(-400)&&z<kq(60)||L.baD(x,z)<0||x>L.hogX(z)-40?2:0)}}
/* ---------- colour ---------- */
const hex=c=>[(c>>16&255)/255,(c>>8&255)/255,(c&255)/255],mix=(a,b,t)=>[lerp(a[0],b[0],t),lerp(a[1],b[1],t),lerp(a[2],b[2],t)];
const K=Object.fromEntries(Object.entries({grass:0x9db45c,grass2:0xb9bf6a,mead:0x86ad55,straw:0xdcc07a,straw2:0xc9a862,floor:0x7f8f56,floor2:0x9a9a62,sage:0xb3ad7c,tan:0xd9b98a,sand:0xe0935c,dune:0xecc68c,dune2:0xd9a86c,dust:0xd9b183,red:0xb9482a,red2:0xcf6438,cream:0xf3d6a6,beach:0xd9c49a,wet:0xa9785a,bed:0x4f8a86,slick:0xd99a68,slick2:0xc47a4c,snow:0xf8faff,snow2:0xe6edf9,tundra:0xa9a865,tundra2:0xc2a869}).map(([k,v])=>[k,hex(v)]));
/* rock laid down in layers: which colour the cliff is at this height, by country */
const band=(set,y,x,z,th=7.2)=>{const t=(y+noise(x*.03,z*.03)*7+noise(x*.09,z*.09)*1.6)/th,i=Math.floor(t),f=sm(.78,1,t-i),c=k=>set[Math.floor(L.hash(k*31+7,set.length*13)*set.length)%set.length];return mix(c(i),c(i+1),f)};
const H_=a=>a.map(hex),ROCK=[H_([0x9a98a4,0xb4b0b4,0x86859a,0xa5a0a6,0xc4bdb8]),H_([0x8c4450,0xa65a5c,0x7a3a4a,0xb9716a,0x94495a,0xc98f82]),H_([0xc8502e,0xe08a3c,0xa93e2e,0xe8b45c,0xb8663e]),H_([0x6f7088,0x8a8898,0x5d5f7a,0x9b8f94,0x7a748a]),H_([0xb98a78,0xd0a68a,0xa27a72,0xc4957c,0x937080])],SED=[K.red,K.red2,K.red,hex(0x93391f),K.red2,hex(0xdd825a)],MESAC=H_([0xcfa26c,0xe0bd88,0xb98a58,0xd8b07a,0xa87a56]),GORGE=H_([0x6a5a62,0x57505f,0x7d6a6c,0x4d4858,0x8a6f6c]),PINK=H_([0xc98a78,0xb0705f,0xd9a288,0x9f6256]);
const col=new Uint8Array(N*3),typ=new Uint8Array(N);
each((i,x,z)=>{const y=h[i],s=slope(x,z),n=fbm(x*.055,z*.055),n2=noise(x*.23,z*.23),n3=fbm(x*.02+4,z*.02+7);let t=0;const pl=sm(L.hogX(z)-22,L.hogX(z)+6,x+(n-.5)*22),west=sm(kq(-390),kq(-440),x+(n-.5)*30)*sm(kq(60),kq(0),z)*sm(62,44,y),slv=sm(6,-20,L.slvD(x,z)+(n-.5)*20)*sm(48,38,y);
 /* mountain country: meadow and forest floor */
 let c=mix(K.grass,K.mead,sm(.36,.60,n));c=mix(c,mix(K.floor,K.floor2,n2),sm(.44,.60,n3)*.75);if(z>kq(150))c=mix(c,K.straw,.28);t=6;
 c=mix(c,mix(K.straw,K.straw2,sm(.35,.62,n)),pl);c=mix(c,K.grass2,pl*sm(.56,.70,n3)*.7);if(pl>.5)t=0;
 c=mix(c,mix(K.sage,K.tan,sm(.38,.62,n)),slv);
 c=mix(c,mix(mix(K.sand,hex(0xe3ab78),sm(.36,.62,n)),K.sage,sm(.52,.70,n3)*.5),west);if(west>.5||slv>.5)t=0;
 /* above the trees: tundra, gold and green, all summer */
 {const q=sm(92,106,y+(n-.5)*14)*(1-pl);c=mix(c,mix(K.tundra,K.tundra2,n),q)}
 /* rock */
 const rk=rockAt(x,z);let r=x>L.hogX(z)-40&&z<kq(90)&&z>kq(-350)&&y<60&&Math.hypot(x-kq(392),z-kq(-8))>86?band([K.red2,hex(0xdd825a),K.red,hex(0xe39a66)],y,x,z,5):west>.3?band(SED,y,x,z):band(ROCK[rk],y,x,z,rk===1?3.4:7.2);
 for(const m of L.MESAS)if(Math.hypot(x-m.x,z-m.z)<m.r+24)r=band(m.n==='Monument Mesa'?SED:MESAC,y,x,z,5.4);
 for(const q of L.BUTTES)if(Math.hypot(x-q[0],z-q[1])<q[2]+2)r=band(q[0]<kq(-400)?SED:MESAC,y,x,z,5);
 const steep=sm(.72,1.16,s+(n2-.5)*.25);c=mix(c,r,steep);
 /* scree on the high ground */
 if(!pl)c=mix(c,mix(r,hex(0xc9c0b4),.35),sm(104,122,y)*(1-steep)*.8);
 if(s>.98)t=3;
 {const g=L.near(x,z,ARK.p,60)<60?riverAt(ARK,x,z,50):null,go=g&&x>kq(236)&&x<kq(362);if(go&&s>.6){c=mix(band(PINK,y,x,z,6),band(GORGE,y,x,z,6),.35);t=3}}
 {const g=riverAt(GUN,x,z,52);if(g&&x>kq(-376)&&x<kq(-224)&&s>.6){/* black rock shot through with pale pink dikes */c=mix(band(GORGE,y,x,z,6),hex(0xe0a89a),sm(.60,.66,noise((x+y*.8)*.05,(z-y*.6)*.05))*.75);t=3}}
 {const d=L.waterSd(x,z);if(d<4.5&&s<.9){c=mix(c,K.beach,1-sm(1.5,4.5,d));t=2}}
 for(const q of L.IRONS)if(Math.abs(z-q.z)<q.w*1.05&&x<q.x+17&&x>q.x-19&&y>L.baseY(x,z)+4){c=mix(band(H_([0xc4705a,0xd48a6c,0xb0604e,0xdba085]),y,x,z,9),hex(0x7a5a5a),sm(.66,.8,noise(x*.1,z*.35))*.4);t=3}
 {const d=Math.abs(x-L.ROCKS.x)<44&&Math.abs(Math.abs(z-L.ROCKS.z)-21)<9&&y>L.baseY(x,z)+5;if(d){c=band([K.red2,hex(0xdd825a),K.red,hex(0xe39a66)],y,x,z,4);t=3}}
 for(const[cx,cz,,l]of L.FINSR)if(Math.hypot(x-cx,z-cz)<l+3&&y>L.baseY(x,z)+4){c=band([K.red2,hex(0xdd825a),K.red,hex(0xe39a66),hex(0xf0c8a4)],y,x,z,9);t=3}
 for(const[cx,cz,q]of L.LUMPS)if(Math.hypot(x-cx,z-cz)<q&&y>L.baseY(x,z)+3){c=mix(mix(hex(0xc9b8ac),hex(0xb09c98),sm(.36,.62,n)),hex(0x8a7a7c),sm(.66,.82,noise(x*.22+z*.1,y*.02))*.5);t=3}
 /* the dunes: pale crests, warm hollows */
 {const d=L.duneD(x,z);if(d<9){const w=sm(9,-3,d+(n-.5)*7);c=mix(c,mix(K.dune2,K.dune,sm(.32,.62,n*.5+sm(28,62,y)*.5)),w);if(w>.55)t=5}}
 /* snow */
 {const sn=snowy(x,z,y)*(1-sm(1.55,2.1,s));if(sn>0){c=mix(c,mix(K.snow2,K.snow,sm(.3,.55,n)),sn);if(sn>.5)t=9}else if(rk===1&&y>96&&s<1.5&&(y/8.5+noise(x*.03,z*.03))%1>.55)c=mix(c,K.snow,.8)}
 /* the truck park, black rubber where the trucks go */
 {const d=L.baD(x,z)+(noise(x*.05,z*.05)-.5)*18;if(d<6){const w=sm(6,-3,d);c=mix(c,mix(mix(K.slick,K.slick2,sm(.4,.6,noise(x*.06,z*.06))),K.cream,sm(.62,.76,noise(x*.05+z*.03,y*.22))*.45),w*(s>1.5?.5:1));if(d<2&&s<1.7)t=8;const j=L.near(x,z,L.TRAILS[1].p,9);if(j<2.6)c=mix(c,hex(0x7a4a3c),.45*sm(2.6,.8,j))}}
 /* the airport: dark runway, pale apron. Boulder's mall and the festival green */
 {const X=L.AIR,rw=Math.abs(z-X.rz)<12&&x>X.rx0-8&&x<X.rx1+8,ap=x>X.tx-96&&x<X.tx+96&&z>X.tz-42&&z<X.tz+12,tw=Math.abs(Math.abs(x-X.tx)-88)<6&&z>X.rz&&z<X.tz-30;if(rw||tw){c=hex(0x6a6676);t=4}else if(ap){c=hex(0xcfc8c0);t=4}}
 if(Math.abs(x-L.TOWNB.x-2)<9&&Math.abs(z-L.TOWNB.z)<26){c=hex(0xd9a98a);t=4}if(Math.hypot(x-L.FEST.x,z-L.FEST.z)<20){c=mix(hex(0x8fc05a),hex(0x7db04e),n2);t=6}
 if(Math.abs(x-L.CITY.x-41)<58&&Math.abs(z-L.CITY.z-15)<33){c=mix(hex(0xc9c0b8),hex(0xb8b0ac),sm(.4,.6,n));t=4}
 if(Math.abs(x-L.ROCKS.x+12)<18&&Math.abs(z-L.ROCKS.z)<13){c=mix(hex(0xc98a66),hex(0xb0735a),((x*.42)%1+1)%1>.5?1:0);t=2}
 /* mine tailings: yellow and rust down the hill from the portal */
 for(const m of L.MINES){const d=Math.hypot(x-m.x,z-m.z);if(d<24&&s<.95){c=mix(c,mix(hex(0xd9b05c),hex(0xb9703c),sm(.4,.6,n2)),sm(24,12,d+(n-.5)*8)*.8);if(d<14)t=2}}
 /* minerals from the springs */
 {const d=Math.hypot(x-L.SPA.x,z-L.SPA.z+10);if(d<38){let e=99;for(const p of L.POOLS)e=Math.min(e,Math.hypot(x-p[0],z-p[1])-p[2]);if(e<4){c=mix(mix(hex(0xf0dcc0),hex(0xdc9a5c),sm(.4,.6,n2)),c,sm(1.5,4,e));t=2}}}
 for(const b of L.BOWLS){const d=Math.hypot(x-b[0],z-b[1])-b[2];if(d<3){c=mix(c,hex(0xe9a06c),sm(5,0,d));if(d<.5)t=7}}
 for(const[qx,qz,R]of L.WAVES){const d=Math.hypot(x-qx,z-qz);if(d<R){c=mix(c,mix(K.slick2,K.cream,sm(0,.5,Math.sin(y*2.1+noise(x*.12,z*.12)*3))*.8),sm(R,R-2.5,d));t=7}}
 for(const[qx,qz,R]of L.HUMPS){const d=Math.hypot(x-qx,z-qz)/R;if(d<1.1&&t!==9&&t!==8&&t!==5){c=mix(c,hex(0xc98a58),sm(1.1,.8,d)*.8);c=mix(c,mix(K.cream,K.slick,sm(.45,.65,n)),sm(.66,.40,d+(n2-.5)*.3));if(d<.95)t=2}}
 {const r=L.gobR(x,z);if(r>-L.GRIM.in+1.5&&r<1.5&&y>L.GOB.y+1){c=mix(c,hex(0xe2905e),.7);t=7}else if(L.gobD(x,z)<4){c=mix(c,mix(hex(0xe2ab72),hex(0xcf8d58),sm(.35,.6,n)),.8);t=1}}
 {const q=L.RCP.at(x,z);if(q&&q.e>.4&&q.v>.8){const w=q.v<q.R?sm(.8,2.4,q.v):q.v<q.R+q.q.top?1:sm(q.R+q.q.top+3,q.R+q.q.top,q.v);c=mix(c,q.v<q.R?mix(hex(0xd8b48a),hex(0xe9cfa6),sm(.4,.6,noise(x*.9,z*.12))):hex(0xb98a5c),w*sm(.4,.8,q.e))}}
 /* under water, and at a distance the bed is all you see: paint it like water */
 {const d=L.waterSd(x,z);let lv=0;for(const o of L.RIVERS){const q=riverAt(o,x,z,30);if(q)lv=levelAt(o,q[1])}if(L.lakeSd(x,z)<9)lv=L.LAKE.y;{const q=L.tarnAt(x,z,9);if(q)lv=q.y}if(d<-.6&&y<lv+.2)c=mix(K.wet,K.bed,sm(-.6,-2.4,d))}
 const shade=.62+.38*Math.pow(ao[i],1.4);c=c.map((v,k)=>v*lerp(shade,1,.14-.05*k)*(.965+n2*.07));
 for(let k=0;k<3;k++)col[i*3+k]=clamp(Math.round(c[k]*255),0,255);typ[i]=t});
/* ---------- the map texture: R sun shadow, G road distance, B dashes on roads, trails elsewhere ---------- */
const MW=2048,MH=Math.round(MW*NZ/NX),MU=(X1-X0)/MW,sh=new Float32Array(MW*MH),G=new Uint8Array(MW*MH),B=new Uint8Array(MW*MH);
for(let j=0;j<MH;j++)for(let i=0;i<MW;i++){const x=X0+(i+.5)*MU,z=Z0+(j+.5)*MU,y0=at(x,z);if(L.waterSd(x,z)<-1)continue;let m=0;for(let d=1.3;d<210;d*=1.12,d+=.4){const q=at(x+sx*d,z+sz*d)-(y0+.3+sunTan*d);if(q>0){m=1;break}const soft=1+q/(d*.045+.5);if(soft>m)m=soft}sh[j*MW+i]=clamp(m,0,1)}
const HT={pine:[13,2.3],spruce:[11,1.6],snowfir:[10,1.9],aspen:[9,1.6],juniper:[4,2],cotton:[9,2.4],sage:[1,.8],willow:[2.4,1.5],yucca:[1,.7],bloom:[.4,.4],rock:[1,.9]};
function cone(x,z,height,r,blunt){const len=Math.min(height/sunTan,34),ex=-sx*len,ez=-sz*len,R=r+1.5,x0=Math.floor((Math.min(x,x+ex)-R-X0)/MU),x1=Math.ceil((Math.max(x,x+ex)+R-X0)/MU),z0=Math.floor((Math.min(z,z+ez)-R-Z0)/MU),z1=Math.ceil((Math.max(z,z+ez)+R-Z0)/MU);
 for(let j=Math.max(0,z0);j<Math.min(MH,z1);j++)for(let i=Math.max(0,x0);i<Math.min(MW,x1);i++){const qx=X0+(i+.5)*MU-x,qz=Z0+(j+.5)*MU-z,t=clamp((qx*ex+qz*ez)/(len*len),0,1),d=Math.hypot(qx-ex*t,qz-ez*t),w=r*(blunt?1:1-t*.86),v=(1-sm(w-.5,w+.5,d))*.92;const k=j*MW+i;if(v>sh[k])sh[k]=v}}
for(const t in HT)for(const p of lists[t]||[])cone(p[0],p[1],HT[t][0]*p[2],HT[t][1]*p[2],t!=='spruce'&&t!=='snowfir');
/* arches, bridges and tunnels throw shade too */
for(const a of L.ARCHES){const c=Math.cos(a.yaw),s=-Math.sin(a.yaw);for(let q=0;q<=16;q++){const t=q/16*Math.PI,u=Math.cos(t)*a.w,y=Math.sin(t)*a.h,l=y/sunTan;cone(a.x+c*u-sx*l,a.z+s*u-sz*l,1,a.t*.8,1)}}
for(const d of L.DECKS){const Ld=Math.hypot(d.b[0]-d.a[0],d.b[1]-d.a[1]);for(let q=0;q<=40;q++){const u=q/40,y=lerp(at(d.a[0],d.a[1]),at(d.b[0],d.b[1]),u)+3,gx=lerp(d.a[0],d.b[0],u),gz=lerp(d.a[1],d.b[1],u);let l=0;for(let q=0;q<90;q+=1.5)if(at(gx-sx*q,gz-sz*q)>=y-sunTan*q){l=q;break}cone(lerp(d.a[0],d.b[0],u)-sx*l,lerp(d.a[1],d.b[1],u)-sz*l,1,d.hw,1)}}
function stroke(p,R,fn){for(let k=1,acc=0;k<p.length;k++){const a=p[k-1],b=p[k];if(R>9&&onDeck((a[0]+b[0])/2,(a[1]+b[1])/2))continue;const l=Math.hypot(b[0]-a[0],b[1]-a[1]),x0=Math.max(0,Math.floor((Math.min(a[0],b[0])-R-X0)/MU)),x1=Math.min(MW-1,Math.ceil((Math.max(a[0],b[0])+R-X0)/MU)),z0=Math.max(0,Math.floor((Math.min(a[1],b[1])-R-Z0)/MU)),z1=Math.min(MH-1,Math.ceil((Math.max(a[1],b[1])+R-Z0)/MU));
 for(let j=z0;j<=z1;j++)for(let i=x0;i<=x1;i++){const x=X0+(i+.5)*MU,z=Z0+(j+.5)*MU,t=clamp(((x-a[0])*(b[0]-a[0])+(z-a[1])*(b[1]-a[1]))/(l*l),0,1),d=Math.hypot(x-a[0]-(b[0]-a[0])*t,z-a[1]-(b[1]-a[1])*t);if(d<R)fn(j*MW+i,d,acc+t*l)}acc+=l}}
for(const r of L.ROADS)stroke(r.p,10,(k,d,u)=>{const v=Math.round((1-d/10)*255);if(v>=G[k]){G[k]=v;if(d<4.7)B[k]=u%9<4.5?255:128}});
for(const t of L.TRAILS)stroke(t.p,5,(k,d)=>{if(G[k]<130){const v=Math.round((1-d/5)*255);if(v>B[k])B[k]=v}});
stroke(L.RAIL,4,(k,d)=>{if(G[k]<130){const v=Math.round((1-d/4)*255);if(v>B[k])B[k]=v}});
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
