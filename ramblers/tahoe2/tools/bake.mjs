/* Builds world.bin and map.png from layout.js.  node tools/bake.mjs   (needs: npm i pngjs) */
import fs from 'fs';import path from 'path';import {createRequire} from 'module';import * as L from '../layout.js';import{settle,plug}from'../../tools/settle.mjs';
const require=createRequire(process.env.NODE_LIBS?process.env.NODE_LIBS+'/':import.meta.url);const{PNG}=require('pngjs');
const{X0,Z0,CELL,NX,NZ,X1,Z1,SUN,FLOOR,clamp,lerp,sm,noise,fbm,rng,segD}=L;
const out=path.dirname(new URL(import.meta.url).pathname)+'/..';
const W=NX+1,H=NZ+1,N=W*H,h=new Float32Array(N),px=i=>X0+(i%W)*CELL,pz=i=>Z0+((i/W)|0)*CELL;
const each=f=>{for(let i=0;i<N;i++)f(i,px(i),pz(i))};
const PK=.965,PN=1-Math.sqrt(1-PK*PK),prof=u=>(1-Math.sqrt(1-u*u*PK*PK))/PN;
const ridge=(x,z)=>1-Math.abs(noise(x,z)*2-1);
const cliff=(u,H,led)=>{if(u<=0)return 0;const a=H*(.40+.24*led),w1=a/5,w2=(H-a)/5.4;return u<w1?u/w1*a:u<w1+6?a+(u-w1)*.3:Math.min(H,a+1.8+(u-w1-6)/w2*(H-a-1.8))};
/* a mountain of old granite: broad shoulders, sharp ribs, a face or two worn sheer by the ice */
function peak(x,z,[qx,qz,r,H,crag]){const dx=x-qx,dz=z-qz,D=Math.hypot(dx,dz);if(D>r*1.25)return 0;const a=Math.atan2(dz,dx),d=D/r*(.88+.26*noise(x*.022+qx,z*.022+qz))+(noise(x*.06+3,z*.06+qx)-.5)*.10;if(d>=1)return 0;
 const wx=dx+(noise(x*.03+qz,z*.03)-.5)*26,wz=dz+(noise(x*.03,z*.03+qx)-.5)*26,rib=ridge(Math.atan2(wz,wx)*1.6+qx*.1,D*.016+qz),t=1-d;let y=H*(.52*Math.pow(t,1.15)+.48*Math.pow(t,2.3));y*=1+crag*(.36*(rib-.55)*sm(0,.35,t)*sm(.92,.60,t)+.20*(ridge(x*.045+qx,z*.045)-.55)*sm(0,.3,t));
 /* the sheer band */const s=H*(.30+.10*noise(a*3+qx,2)),k=crag*sm(.55,.70,noise(a*1.7+qz*.3,7+qx*.1));if(k>0&&y>s)y=lerp(y,s+Math.min((y-s)*2.4,(H*.18)+(y-s)),k);return y}
const edgeIn=(x,z)=>z<-150&&x>-318&&x<436?99:L.rimAt(x,z)[0];
function dry(X,Z){const x=X+(noise(X*.017+3,Z*.017)-.5)*34+(noise(X*.05,Z*.05+9)-.5)*8,z=Z+(noise(X*.017,Z*.017+5)-.5)*34+(noise(X*.05+7,Z*.05)-.5)*8;
 let y=FLOOR+(fbm(x*.02,z*.02)-.45)*4.2;y=Math.max(y,1.7);
 const e=Math.min(X-X0,X1-X,Z1-Z,(X<-318||X>436)?Z-Z0:999);
 /* the high granite country in the west, climbed to by way of Glen Alpine */
 const kd=sm(-196,-368,x+(noise(z*.02,3)-.5)*30)*sm(-138,-98,z+(noise(x*.025,9)-.5)*20+96*sm(-540,-580,x));y=lerp(y,37+(fbm(x*.028,z*.028)-.5)*13+4*sm(.52,.72,noise(x*.05,z*.05+3)),kd);
 /* the hills behind the Rubicon and above the bay */
 {const k=sm(-352,-372,x)*sm(-258,-268,z);y=lerp(y,8+(fbm(x*.03,z*.03)-.5)*6,k)}
 /* the shoulder between the head of the bay and the Rubicon */
 {const k=sm(-450,-474,x)*sm(-168,-188,z);y=Math.max(y,lerp(y,23+(fbm(x*.04,z*.04)-.5)*4,k))}
 {const b=L.baySd(X,Z);if(b<70&&b>0)y=Math.max(y,lerp(2,33,sm(3,30,b+(noise(x*.05,z*.05)-.5)*8))*sm(70,40,b)*sm(-256,-300,x)*(z<-206?.72:1))}
 /* Corral: one long tilted hillside, high in the south east */
 {const u=(x-240)*.52+(z+24)*.85,k=sm(228,268,x)*sm(-58,-24,z)*sm(210,176,z);if(k>0)y=lerp(y,Math.max(5,5+u*.275)+(fbm(x*.03,z*.03)-.5)*7,k)}
 {const k=L.hopeK(x,z);if(k>0)y=lerp(y,L.HOPE.y+1.6+(fbm(x*.03,z*.03)-.45)*6+22*Math.pow(sm(232,196,z),1.4),k)}
 let m=0;for(const p of L.PEAKS){const v=peak(x,z,p);if(v>0)m=Math.pow(m**3+v**3,1/3)}
 if(m>0){const damp=lerp(.30,1,sm(26,84,e));m*=damp*(1-.30*kd);y=Math.max(y,0)+m;const cap=104;if(y>cap)y=cap+(y-cap)*.42}
 /* Tahoe Mountain and Angora Ridge */
 {const t=L.TMTN,d=Math.hypot((X-t.x),(Z-t.z)*1.05)*(.9+.2*noise(x*.04,z*.04));if(d<t.r)y=Math.max(y,lerp(y,FLOOR+t.h-3,Math.pow(sm(t.r,9,d),.92)))}
 {const d=L.near(X,Z,L.ANGORA,48);if(d<46){const west=X<-40?1.0:0,w=lerp(46,38,west),q=d*(.90+.2*noise(x*.05,z*.05));y=Math.max(y,lerp(y,37+(noise(x*.02,z*.04)-.5)*6,Math.pow(sm(w,3,q),.95)))}}
 {const d=Math.hypot(X+46,(Z-282)*.8);if(d<62)y=lerp(y,Math.max(y,37+(fbm(x*.05,z*.05)-.5)*3),sm(62,36,d))}
 /* the wall over the upper lake, with a ledge that sticks out of it */
 {const l=L.LEDGE,dx=X-l.x,v=Z-l.z;if(Math.abs(dx)<34&&v>-2&&v<44){const top=37+l.h,k=sm(34,20,Math.abs(dx)),w=top+sm(12,40,v)*20-sm(6,16,Math.abs(dx))*5;y=lerp(y,Math.max(y,lerp(38,w,sm(-1.5,1.4,v))),k);if(Math.abs(dx)<9&&v>-1&&v<16)y=top}}
 /* loose granite: slabs and knobs in the woods */
 {const t=fbm(x*.021+40,z*.021),k=sm(.60,.70,t)*(1-kd*.5)*(1-L.hopeK(x,z));y+=k*(2.4+3.6*noise(x*.07,z*.07))}
 /* flat valley floors beside the rivers */
 {const d=L.truckeeSd(X,Z);if(d<52){const f=sm(-60,-100,z);y=lerp(lerp(2.2,1.5,f)+.7*noise(x*.05,z*.05),y,sm(16,z>210?34:50,d))}}
 {const d=L.carsonSd(X,Z);if(d<40)y=lerp(L.HOPE.y-.6+.8*noise(x*.05,z*.05),y,sm(10,36,d))}
 return y}
function height(x,z){/* the last stretch before the edge takes its height from just inside, so the curl up is clean whatever mountain it crosses */
 const FT=L.RIM.foot,lk=x>-318&&x<436,qx=clamp(x,X0+FT,X1-FT),qz=clamp(z,lk?-1e9:Z0+FT,Z1-FT),far=Math.max(Math.abs(x-qx),Math.abs(z-qz));let y=dry(qx,qz);if(far<1)y=dry(x,z);
 const ws=L.waterSd(x,z);
 /* the Rubicon */
 {const d=L.rubD(x,z);if(d<12){const k=sm(12,-6,d),B=L.rubBase(x,z),up=B-8;let q=B+(fbm(x*.04,z*.04)-.5)*5.5;
   /* on the hill the granite breaks into ledges along the contours */
   {const t=sm(.44,.56,noise(x*.024+11,z*.024))*sm(6,16,up);if(t>0){const st=2.6,f=q/st,g=Math.floor(f);q=lerp(q,(g+sm(.42,1,f-g))*st,t*.85)}}
   for(const[cx,cz,a,l,w,fh]of L.FINS){const dx=x-cx,dz=z-cz,u=(dx*Math.cos(a)+dz*Math.sin(a))/l,v=(-dx*Math.sin(a)+dz*Math.cos(a))/w,e=u*u*u*u+v*v;if(e<1)q=Math.max(q,B-1+fh*Math.pow(1-e,.6))}
   for(const[rx,rz,s,rh]of L.RUBROCKS){const e=((x-rx)**2+(z-rz)**2)/(s*s);if(e<1)q=Math.max(q,q+rh*Math.pow(1-e,.45))}
   /* Little Sluice: a slot full of boulders between two shoulders */
   {const G=L.SLUICE,u=(G.x-x)/G.L+.5,v=z-G.z;if(u>-.1&&u<1.3&&Math.abs(v)<15){const rise=G.H*.55*sm(0,.95,u)*(1-sm(1.0,1.3,u)),side=Math.min(Math.abs(v),8)*.8*sm(-.1,.15,u)*(1-sm(.85,1.05,u)),bump=1.1*sm(.45,.75,noise(x*.33,z*.33))*sm(6,3,Math.abs(v))*sm(0,.1,u)*sm(1,.9,u);q=lerp(q,B-1+rise+side+bump,(1-sm(9,15,Math.abs(v)))*sm(-.1,.05,u)*sm(1.3,1.1,u))}}
   /* six big steps in a row */
   {const G=L.STEPS,b0=L.rubBase(G.x+G.L*.5,G.z)-1.5,u=(G.x-x)/G.L+.5,v=z-G.z;if(u>0&&u<1.6&&Math.abs(v)<11){const s=clamp(u,0,1)*6,st=(Math.floor(s)+sm(.55,1,s%1))/6;q=Math.max(q,b0+(G.H+3)*st*(1-sm(1.05,1.6,u))*(1-sm(6.5,11,Math.abs(v))))}}
   {const G=L.BOWL4,b0=L.rubBase(G.x,G.z),e=Math.hypot(x-G.x,z-G.z)/G.r;if(e<1.7)q=e<1?lerp(b0-3,b0+4,sm(.3,1,e)):Math.max(q,b0+4-5*sm(1,1.7,e))}
   /* the lookout on top is flat enough to park on */
   {const G=L.CAD,e=Math.hypot(x-G.x,z-G.z);if(e<22)q=lerp(8+22*sm(-396,-548,G.x)+G.h,q,sm(9,22,e))}
   y=lerp(y,q,k)}}
 for(const[bx,bz,R,D,fl,gate,sn,gate2]of L.BOWLS){const d=Math.hypot(x-bx,z-bz);if(d>R+24)continue;const lip=fl+D;
  if(d<R)y=fl+D*prof(clamp((d-R*.34)/(R*.66),0,1));else{const rim=lerp(lip,Math.min(y,lip),sm(3,22,d-R));y=y>lip?lerp(lip,y,sm(2,14,d-R)):rim}
  for(const q of[gate,gate2]){const gx=-Math.sin(q),gz=-Math.cos(q),u=(x-bx)*gx+(z-bz)*gz,v=Math.abs((x-bx)*gz-(z-bz)*gx);if(u>R*.3&&v<9.5)y=lerp(Math.min(y,fl+Math.max(0,u-R)*.10),y,sm(4.8,9.5,v))}}
 /* pads */
 for(const[qx,qz,r,yy]of[[L.HOME.x,L.HOME.z,12,L.HOME.y],[L.TARGET.x,L.TARGET.z,11,6],[L.TARGET2.x,L.TARGET2.z,12,FLOOR],[50,-88,34,FLOOR]]){const d=Math.hypot(x-qx,z-qz);if(d<r+12)y=lerp(y,yy,sm(r+12,r-4,d))}
 for(const[cx,cz,w,d]of L.CABINS)if(Math.abs(x-cx)<w&&Math.abs(z-cz)<d+2){}
 /* the dry edge of the world is one long quarter pipe */
 {const q=edgeIn(x,z)+(noise(x*.03,z*.03)-.5)*5,R=L.RIM;if(q<R.foot+26){const wet=Math.min(ws,L.highWater(x,z).d),k=sm(2,16,wet);y+=k*R.H*prof(clamp((R.foot-q)/(R.foot-R.lip),0,1))}}
 return y}
each((i,x,z)=>h[i]=height(x,z));
const calm=(x,z)=>L.bowlD(x,z)<6||L.waveD(x,z)<4||L.rubD(x,z)<2||L.rimAt(x,z)[0]<40||Math.hypot(x-L.LEDGE.x,z-L.LEDGE.z)<26;
/* rain and ice carve the high ground */
const h0=h.slice();
{const r=rng(5);for(let n=0;n<42000;n++){let x=r()*(NX-3)+1,z=r()*(NZ-3)+1;if(h[((z|0)*W)+(x|0)]<26)continue;let dx=0,dz=0,v=1;for(let k=0;k<30;k++){const i=x|0,j=z|0,f=x-i,q=z-j,a=j*W+i,A=h[a],B=h[a+1],C=h[a+W],D=h[a+W+1];
   const gx=(B-A)*(1-q)+(D-C)*q,gz=(C-A)*(1-f)+(D-B)*f;dx=dx*.3-gx;dz=dz*.3-gz;const l=Math.hypot(dx,dz);if(l<1e-4)break;dx/=l;dz/=l;const nx=x+dx,nz=z+dz;if(nx<1||nz<1||nx>NX-2||nz>NZ-2)break;
   if(!calm(X0+x*CELL,Z0+z*CELL)&&A>26){const take=.15*v*(1-k/30);h[a]-=take*(1-f)*(1-q);h[a+1]-=take*f*(1-q);h[a+W]-=take*(1-f)*q;h[a+W+1]-=take*f*q}x=nx;z=nz;v=Math.min(v+.1,2)}}}
settle(h,h0,W);
const at=(x,z)=>{const u=clamp((x-X0)/CELL,0,NX-.001),v=clamp((z-Z0)/CELL,0,NZ-.001),i=u|0,j=v|0,f=u-i,g=v-j,a=j*W+i;return f+g<1?h[a]+(h[a+1]-h[a])*f+(h[a+W]-h[a])*g:h[a+W+1]+(h[a+W]-h[a+W+1])*(1-f)+(h[a+1]-h[a+W+1])*(1-g)};
/* roads are graded to the height each one wants */
const roadD=new Float32Array(N).fill(99);
each((i,x,z)=>{const[d,rh]=L.roadAt(x,z,26);roadD[i]=d;if(d>=26)return;const D=h[i]-rh,w=5+clamp(Math.abs(D)*.72,5,20);h[i]=lerp(rh,h[i],sm(5.2,w,d))});
/* ---- water ---- */
const wat=new Float32Array(N),lev=new Float32Array(N);
each((i,x,z)=>{const a=L.waterSd(x,z),b=L.highWater(x,z);wat[i]=Math.min(a,b.d);lev[i]=b.d<Math.min(a,24)?b.y:0;let y=h[i];
 if(b.d<26){const l=b.y,d=b.d;if(d<0){const rx=b.t&&b.t.n==='Lake Aloha';y=l+Math.max(d*.62,-4.2)-.15;if(rx){/* stone islands, low and smooth */const q=noise(x*.075+5,z*.075);if(q>.60&&d<-5)y=Math.max(y,l+sm(.60,.70,q)*3.4-.8)}}
   else{y=Math.max(y,l+lerp(.45,-6,sm(9,26,d)));if(!(Math.abs(x-L.LEDGE.x)<16&&z>L.LEDGE.z-4))y=Math.min(y,lerp(l+.4,Math.max(y,l+.5),sm(0,11,d)))}
   h[i]=y}
 else if(a<30){const kv=x>L.KIVA.x0-6&&x<L.KIVA.x1+6&&z<-90,big=L.bigSd(x,z)===a;
   if(a<0){y=Math.max(a*.62,-4.6)-.15;if(kv&&big){const s=L.KIVA.shelf;y=a>-s?-.24-.02*-a:Math.max(-.42+(a+s)*.62,-4.6)}}
   else{const beach=big&&z>-215?26:13,bl=!big&&L.baySd(x,z)===a?1:0;if(bl)y=Math.min(y,Math.max(lerp(.3,30,sm(1,17,a)),0));else y=Math.min(y,lerp(.35,y,sm(0,beach,a)));if(kv)y=Math.min(y,lerp(.12,Math.max(y,2),sm(0,30,a)))}
   h[i]=y}});
/* Fannette Island */
each((i,x,z)=>{const f=L.FANN,d=Math.hypot(x-f.x,(z-f.z)*1.25)/f.r*(.72+.62*noise(x*.16,z*.16));if(d<1.15)h[i]=Math.max(h[i],-1.2+(f.h+1.2)*(.55*sm(1.12,.72,d)+.45*sm(.62,.22,d))+(noise(x*.31,z*.31)-.5)*3*sm(1.0,.7,d)*sm(.1,.4,d))});
/* the two gorges where the falls come down */
each((i,x,z)=>{{const v=Math.abs(z+192);if(v<13&&x>-476&&x<-434&&wat[i]>-1)h[i]=lerp(lerp(2.2,23,sm(-446,-452.5,x)),h[i],sm(6,13,v))}{const v=Math.abs(z-240-(x+180)*-.1);if(v<14&&x>-214&&x<-164)h[i]=lerp(lerp(6,Math.max(20,h[i]),sm(-181,-188,x)),h[i],sm(7,14,v))}});
/* trails take a smoothed line of their own, and lean into the bends */
const trD=new Float32Array(N).fill(99);
{const stamp=[];for(const t of L.TRAILS){const p=t.p,n=p.length,H0=p.map(q=>at(q[0],q[1]));let P=H0.slice();for(let k=0;k<(t.flow?26:18);k++){const c=P.slice();for(let i=0;i<n;i++)P[i]=(c[Math.max(0,i-1)]+c[i]*2+c[Math.min(n-1,i+1)])/4}
  for(let i=1;i<n;i++){const a=p[i-1],b=p[i],q=p[Math.max(0,i-3)],s=p[Math.min(n-1,i+2)],t0=Math.atan2(a[1]-q[1],a[0]-q[0]),t1=Math.atan2(s[1]-b[1],s[0]-b[0]),bend=Math.atan2(Math.sin(t1-t0),Math.cos(t1-t0));stamp.push([a,b,P[i-1],P[i],t.flow?clamp(bend*1.5,-1.7,1.7):clamp(bend*.7,-.8,.8),t.flow?1:0])}}
 const acc=new Float32Array(N).fill(99),val=new Float32Array(N),brm=new Float32Array(N);
 for(const[a,b,ha,hb,bend]of stamp){const R=8.5,i0=clamp(((Math.min(a[0],b[0])-R-X0)/CELL)|0,0,NX),i1=clamp(((Math.max(a[0],b[0])+R-X0)/CELL)|0,0,NX),j0=clamp(((Math.min(a[1],b[1])-R-Z0)/CELL)|0,0,NZ),j1=clamp(((Math.max(a[1],b[1])+R-Z0)/CELL)|0,0,NZ),dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz)||1;
  for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){const q=j*W+i,x=X0+i*CELL-a[0],z=Z0+j*CELL-a[1],t=clamp((x*dx+z*dz)/(l*l),0,1),ex=x-dx*t,ez=z-dz*t,d=Math.hypot(ex,ez);if(d<acc[q]){acc[q]=d;val[q]=lerp(ha,hb,t);const side=(dx*ez-dz*ex)/l;/* outside of the bend */brm[q]=side*bend<0?Math.abs(bend)*Math.min(1.8,Math.max(0,d-.6)*.62):0}}}
 each((i,x,z)=>{trD[i]=acc[i];if(acc[i]>=8.4||wat[i]<3.5||Math.abs(x-L.LEDGE.x)<12&&z<L.LEDGE.z+10&&z>L.LEDGE.z-6||L.waveD(x,z)<2||L.bowlD(x,z)<1.5||roadD[i]<6||L.rimAt(x,z)[0]<L.RIM.foot&&!(z<-150&&x>-318&&x<436))return;const D=Math.abs(h[i]-val[i]);const k=sm(2.6,4+Math.min(4.4,D*.9),acc[i]);h[i]=lerp(val[i]+brm[i],h[i]+brm[i]*(1-sm(4.5,7.5,acc[i])),k)})}
/* the crawl: a smoothed line up the hill, with a ledge every few truck lengths */
const crD=new Float32Array(N).fill(99);
{const acc=new Float32Array(N).fill(99),val=new Float32Array(N);for(const p of L.CRAWL){const n=p.length;let P=p.map(q=>at(q[0],q[1]));for(let k=0;k<22;k++){const c=P.slice();for(let i=1;i<n-1;i++)P[i]=(c[i-1]+c[i]*2+c[i+1])/4}
  let run=0;const S=P.map((v,i)=>{if(i)run+=Math.hypot(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1]);return run});
  each((i,x,z)=>{if(L.rubD(x,z)>4)return;for(let k=1;k<n;k++){const a=p[k-1],b=p[k];if(Math.abs(x-a[0])>12||Math.abs(z-a[1])>12)continue;const dx=b[0]-a[0],dz=b[1]-a[1],t=clamp(((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz||1),0,1),d=Math.hypot(x-a[0]-dx*t,z-a[1]-dz*t);if(d<acc[i]){acc[i]=d;const u=lerp(S[k-1],S[k],t),slot=Math.abs(z-L.SLUICE.z)<9&&Math.abs(x-L.SLUICE.x)<30;let v=lerp(P[k-1],P[k],t);
    /* saw-tooth ledges: up quick, then a short rest */if(!slot&&L.rubBase(x,z)>16){const w=u/15%1;v+=1.15*(sm(.30,.48,w)-w)*sm(.42,.55,noise(u*.02,4))}val[i]=v}}});}
 each((i,x,z)=>{crD[i]=acc[i];if(acc[i]>9||Math.abs(z-L.SLUICE.z)<9&&Math.abs(x-L.SLUICE.x)<30)return;const D=Math.abs(h[i]-val[i]);h[i]=lerp(val[i],h[i],sm(3.2,5+Math.min(4,D),acc[i]))})}
/* rocks that curl like a wave, and humps */
each((i,x,z)=>{let y=h[i];for(const[qx,qz,R,Hh]of L.WAVES){const d=Math.hypot(x-qx,z-qz);if(d>R+7)continue;const fl=wfl(qx,qz,R);y=lerp(y,Math.min(y,fl),sm(R+7,R,d));if(d<R){const u=clamp((R-d)/(R*.72),0,1);y=Math.max(y,fl)*0+fl+Hh*prof(u)+sm(R*.3,0,d)*.6}}
 for(const[qx,qz,R,Hh]of L.HUMPS){const d=Math.hypot(x-qx,z-qz)/R;if(d<1)y+=Hh*Math.pow(1-d*d,1.5)}
 {const d=L.iceD(x,z);if(d<9)y=lerp(L.HOPE.y,y,sm(0,9,d))}
 h[i]=y});
const base0=h.slice();function wfl(qx,qz,R){const k=qx+','+qz;wfl.m=wfl.m||new Map();if(!wfl.m.has(k)){let s=0;for(let a=0;a<12;a++)s+=at(qx+Math.cos(a*.5236)*(R+4),qz+Math.sin(a*.5236)*(R+4));wfl.m.set(k,s/12)}return wfl.m.get(k)}
/* bridge feet level */
each((i,x,z)=>{for(const d of L.DECKS)for(const e of d.k==='pier'?[d.a]:[d.a,d.b]){const q=Math.hypot(x-e[0],z-e[1]),f=d.k==='pier'?1.2:d.y0!==undefined?d.y0+1.4:d.k==='road'?FLOOR:1.9;if(q<10&&h[i]>f-3.5&&wat[i]>.5)h[i]=lerp(f,h[i],sm(5,10,q))}});
/* cabins sit on level ground */
for(const[cx,cz,w,d]of[...L.CABINS,...L.TOWERS]){const f=at(cx,cz);each2(cx,cz,Math.max(w,d)*.5+7,(i,x,z)=>{const q=Math.max(Math.abs(x-cx)-w/2,Math.abs(z-cz)-d/2);if(q<6&&roadD[i]>6&&wat[i]>1)h[i]=lerp(f,h[i],sm(1.5,6,q))})}
function each2(cx,cz,R,f){for(let j=clamp(((cz-R-Z0)/CELL)|0,0,NZ);j<=clamp(((cz+R-Z0)/CELL)|0,0,NZ);j++)for(let i=clamp(((cx-R-X0)/CELL)|0,0,NX);i<=clamp(((cx+R-X0)/CELL)|0,0,NX);i++)f(j*W+i,X0+i*CELL,Z0+j*CELL)}
/* the quarter pipes round the RC ground */
each((i,x,z)=>{h[i]=L.RCP.on(x,z,h[i])});
plug(h,W,i=>wat[i]<5||L.bowlD(px(i),pz(i))<4||L.kivaD(px(i),pz(i))<4||Math.hypot(px(i)-L.BOWL4.x,pz(i)-L.BOWL4.z)<L.BOWL4.r+3,110,1.5);
/* nothing may dip under the lake's level where it is meant to be dry */
each((i,x,z)=>{if(wat[i]>1.5&&h[i]<.45)h[i]=.45});
/* ---------- light: sun shadows and soft occlusion ---------- */
const slope=(x,z)=>Math.hypot(at(x+1.3,z)-at(x-1.3,z),at(x,z+1.3)-at(x,z-1.3))/2.6;
const ao=new Float32Array(N);each((i,x,z)=>{let o=0;for(let a=0;a<12;a++){let m=0;for(const r of[4,9,18,34])m=Math.max(m,(at(x+Math.cos(a*.5236)*r,z+Math.sin(a*.5236)*r)-h[i])/r);o+=Math.atan(m)/1.571}ao[i]=1-o/12});
const SL=Math.hypot(SUN[0],SUN[2]),sunTan=SUN[1]/SL,sx=SUN[0]/SL,sz=SUN[2]/SL;
/* ---------- what grows and lies where ---------- */
const ix=(x,z)=>clamp(Math.round((x-X0)/CELL),0,NX)+W*clamp(Math.round((z-Z0)/CELL),0,NZ);
const deckD=(x,z)=>{let d=99;for(const k of L.DECKS)d=Math.min(d,segD(x,z,k.a,k.b)-k.hw);return d};
const clear=(x,z,m)=>{const i=ix(x,z);return L.RCP.D(x,z)<2||roadD[i]<m+4||trD[i]<m||deckD(x,z)<m+1.5||L.waveD(x,z)<5||L.humpD(x,z)<3||L.bowlD(x,z)<4||L.iceD(x,z)<2||L.SPOTS.some(s=>Math.hypot(x-s.x,z-s.z)<8)||Math.hypot(x-L.HOME.x,z-L.HOME.z)<13||Math.hypot(x-L.TARGET.x,z-L.TARGET.z)<13||Math.hypot(x-L.TARGET2.x,z-L.TARGET2.z)<14||Math.abs(x-L.LEDGE.x)<14&&z>L.LEDGE.z-4&&z<L.LEDGE.z+22||[...L.CABINS,...L.TOWERS].some(c=>Math.abs(x-c[0])<c[2]/2+2.6&&Math.abs(z-c[1])<c[3]/2+2.6)||(L.rimAt(x,z)[0]<L.RIM.foot-2&&L.rimAt(x,z)[0]>L.RIM.lip-3&&edgeIn(x,z)<90)||L.kivaD(x,z)<0&&z<-68};
const lists={};const put=(t,x,z,s,r,c=0)=>{(lists[t]=lists[t]||[]).push([x,z,s,r,c])};const R=rng(77);
/* open country: the wet meadows, the marsh, Hope Valley, the burn on the back of Angora */
const meadow=(x,z)=>{const d=L.truckeeSd(x,z),n=noise(x*.03,z*.03);let m=sm(44,24,d+(n-.5)*22);m=Math.max(m,sm(50,30,Math.hypot((x-108)*.8,z-46)+(n-.5)*18));m=Math.max(m,sm(12,-4,Math.max(104-x,x-222,-112-z,z+58)));m=Math.max(m,L.hopeK(x,z)*sm(210,232,z)*.9);m=Math.max(m,sm(20,6,L.taylorSd(x,z)+(n-.5)*10));m=Math.max(m,sm(8,-6,Math.max(L.KIVA.x0-x,x-L.KIVA.x1,-100-z,z-L.KIVA.z1)));return m};
const burn=(x,z)=>sm(-36,-24,x)*sm(34,18,x)*sm(68,84,z)*sm(236,216,z);
{const st=4.7;for(let a=X0+7;a<X1-7;a+=st)for(let b=Z0+7;b<Z1-7;b+=st){const x=a+(R()-.5)*st*.95,z=b+(R()-.5)*st*.95,y=at(x,z),q=R(),w=wat[ix(x,z)];if(y<1.05||w<2)continue;const s=slope(x,z);if(s>1.25||clear(x,z,3.1))continue;const n=fbm(x*.026+4,z*.026),ra=R(),sc=.72+R()*.62;
  if(L.rubD(x,z)<4){if(crD[ix(x,z)]<5.5)continue;if(q<.035)put(ra<.6?'pine':'fir',x,z,.6+R()*.5,R());else if(q<.09)put('manz',x,z,.7+R()*.7,R());continue}
  const m=meadow(x,z),hp=L.hopeK(x,z),des=sm(-330,-372,x)*sm(-120,-100,z),bu=burn(x,z);
  if(m>.4){/* meadows: aspens at the edges, willows by the water */if(w<14&&q<.12)put('willow',x,z,.7+R()*.7,R(),(R()*3)|0);else if(m<.85&&q<(hp>.5?.34:.22))put('aspen',x,z,.75+R()*.5,R(),(R()*3)|0);else if(q<.012)put('pine',x,z,sc,R());continue}
  if(y>92)continue;const line=1-sm(62,92,y+(n-.5)*30);let f=lerp(.36,1.1,sm(.38,.58,n))*line;if(des>0)f*=lerp(1,.45,des);if(hp>.4)f*=.42;if(bu>.3)f*=.20;if(s>1.05)f*=.5;
  if(w<22&&y<8&&q<.13&&L.bigSd(x,z)>30){put('aspen',x,z,.75+R()*.5,R(),(R()*3)|0);continue}
  if(q<f*.62){if(y<28&&ra<.40&&hp<.4)put('pine',x,z,sc*1.05,R());else put('fir',x,z,(y>50?.55+R()*.4:sc),R(),y>44?1:0)}else if(q<f*.62+(des>.4?.05:.06))put('manz',x,z,.6+R()*.8,R());else if(bu>.3&&q>.93)put('snag',x,z,.7+R()*.5,R())}}
for(const[a,b,q]of[[5,3,.55],[-5,2,.6],[3,-5,.5],[-3,-5,.62],[7,-1,.45],[-6,-3,.5]])put('fir',L.FANN.x+a,L.FANN.z+b,q,R());
/* boulders under the faces, stones along the shore: smooth round granite in clear water */
for(let k=0;k<42000;k++){const x=X0+8+R()*(X1-X0-16),z=Z0+8+R()*(Z1-Z0-16),y=at(x,z),s=slope(x,z),i=ix(x,z);if(y-lev[i]<-1.4||y>84||s>1.1||clear(x,z,2.8))continue;let foot=0;for(let a=0;a<4;a++)foot=Math.max(foot,at(x+[7,-7,0,0][a],z+[0,0,7,-7][a])-y);const shore=wat[i]<4,rocky=x<-240||x>400||L.TARNS.some(t=>L.tarnSd(x,z,t)<6);if(x>-200&&x<240&&z<-90&&z>-140)continue;
 if((foot>9&&R()<.10)||(shore&&rocky&&R()<.20)||(shore&&R()<.02)||(L.rubD(x,z)<0&&R()<.05)||(x<-360&&z>-110&&R()<.030)||R()<.0022)put('rock',x,z,.5+R()*R()*(foot>9?2.8:1.8),R())}
/* ---------- colour ---------- */
const hex=c=>[(c>>16&255)/255,(c>>8&255)/255,(c&255)/255],mix=(a,b,t)=>[lerp(a[0],b[0],t),lerp(a[1],b[1],t),lerp(a[2],b[2],t)];
const K=Object.fromEntries(Object.entries({duff:0xa68a5e,duff2:0x8d7a52,wood:0x74834f,wood2:0x5f7a4c,grass:0x9cc25a,grass2:0xc2cf6c,wet:0x6fa04e,sand:0xf3dcae,sand2:0xe6c48c,wetsand:0xc6a878,bed:0x86b9a4,bedr:0x8f9c96,gran:0xc6c5c6,gran2:0xa6a7b0,gran3:0xdedcd8,warm:0xcfc4b6,dark:0x7d7d8a,rust:0xb8a390,tallac:0x8f8a90,tallac2:0xa89f9c,burn:0xb39a72,snow:0xf7f9fc,ice:0xcfe6ee,ice2:0xe9f5f7,mud:0x8a6a4a}).map(([k,v])=>[k,hex(v)]));
const col=new Uint8Array(N*3),typ=new Uint8Array(N),lk=new Uint8Array(N);
each((i,x,z)=>{const y=h[i],s=slope(x,z),n=fbm(x*.055,z*.055),n2=noise(x*.23,z*.23),nb=fbm(x*.021+9,z*.021);let t=0,g=.34,ps=0;
 let c=mix(K.duff2,K.duff,sm(.34,.62,n));c=mix(c,mix(K.wood2,K.wood,n2),sm(.40,.62,nb)*.75);
 const m=meadow(x,z),hp=L.hopeK(x,z),des=sm(-330,-372,x)*sm(-120,-100,z),bu=burn(x,z);
 if(bu>0){c=mix(c,mix(K.burn,K.wood,sm(.5,.66,n)),bu*.8);g=lerp(g,.8,bu)}
 if(m>.05){c=mix(c,mix(K.grass,K.grass2,sm(.40,.64,fbm(x*.04,z*.04+3))),sm(.1,.7,m));if(L.truckeeSd(x,z)<9)c=mix(c,K.wet,.6);g=lerp(g,1,m);if(m>.5)t=6}
 /* granite. The metamorphic rock on Tallac is darker and redder */
 const tal=sm(150,60,Math.hypot(x+276,z-70)),gr=mix(mix(K.gran2,K.gran,sm(.35,.6,n)),mix(K.gran3,K.warm,sm(.55,.75,nb)),sm(.45,.7,noise(x*.04+y*.03,z*.04))*.7),ro=mix(gr,mix(K.tallac,K.tallac2,n2),tal*.85);
 const kn=sm(.60,.68,fbm(x*.021+40,z*.021))*(1-m);let rk=Math.max(sm(.98,1.40,s),sm(64,100,y)*.8,kn*.75,des*lerp(.45,.95,sm(.42,.56,noise(x*.045,z*.045+3))));
 if(L.rubD(x,z)<4)rk=Math.max(rk,sm(4,-6,L.rubD(x,z))*lerp(.55,1,sm(.35,.55,noise(x*.06,z*.06))));if(hp>.5)rk*=.5;
 c=mix(c,ro,rk);g*=1-rk;if(rk>.55)t=8;if(s>1.15)t=3;
 {const d=wat[i],hi=lev[i]>0,l=lev[i];if(d<9&&y-l<3&&s<.9){const rocky=(x<-240||hi)&&!(hp>.4);c=mix(c,rocky?mix(K.gran,K.warm,n2):y-l<.42?K.wetsand:mix(K.sand,K.sand2,n2*.6),1-sm(3,9,d));g*=sm(3,9,d);if(!rocky)t=1}
  if(!hi&&z<-84&&L.bigSd(x,z)<30&&L.bigSd(x,z)>0&&y<4&&z>-215){const b=1-sm(12,28,L.bigSd(x,z)+(n-.5)*8);c=mix(c,y<.42?K.wetsand:mix(K.sand,K.sand2,n2*.5),b);g*=1-b;if(b>.5)t=1}
  if(d<0){/* clear water: pale sand near the beaches, stones off the rocky shores */const dd=l-y;c=mix(mix(K.sand,K.wetsand,.3),K.bed,sm(.6,3.4,dd));if(x<-240||x>400||hi)c=mix(c,K.bedr,.5*sm(.4,.6,noise(x*.2,z*.2))+.2);g=0;t=1}}
 if(crD[i]<5){c=mix(c,mix(K.mud,K.rust,.35+.4*n2),sm(4.6,2.2,crD[i]+(n2-.5)*2)*.62)}
 if(L.rubD(x,z)<0&&s<.9){const e=Math.hypot(x-L.BOWL4.x,z-L.BOWL4.z);if(e<L.BOWL4.r)c=mix(K.mud,c,sm(L.BOWL4.r*.5,L.BOWL4.r,e));t=8}
 for(const[qx,qz,Rr]of L.WAVES){const d=Math.hypot(x-qx,z-qz);if(d<Rr){const q=mix(K.gran,mix(K.gran3,K.rust,.25),sm(0,.6,Math.sin(y*1.9+noise(x*.12,z*.12)*3)));c=mix(c,q,sm(Rr,Rr-2.5,d));g*=sm(Rr-3,Rr,d);if(d<Rr-1.2)t=7}}
 for(const b of L.BOWLS){const d=Math.hypot(x-b[0],z-b[1])-b[2];if(d<3&&!b[6]){c=mix(c,mix(K.gran,K.gran3,n2),sm(3,-1,d));g*=sm(-1,3,d);t=7}}
 for(const[qx,qz,Rr]of L.HUMPS){const d=Math.hypot(x-qx,z-qz)/Rr;if(d<1.05&&L.rubD(x,z)>0){c=mix(c,mix(K.duff,K.warm,.4),sm(1.05,.75,d)*.8);c=mix(c,mix(K.gran3,K.gran,sm(.45,.65,n)),sm(.62,.38,d+(n2-.5)*.3)*.9);g*=sm(.7,1.05,d)}}
 {const q=edgeIn(x,z),Rm=L.RIM;if(q<Rm.foot-4&&q>Rm.lip-4&&wat[i]>10){const k=sm(Rm.foot-4,Rm.foot-12,q)*sm(Rm.lip-4,Rm.lip-1,q);c=mix(c,mix(K.gran,K.warm,n2),k*.5);g*=1-k*.6;if(k>.6)t=7}}
 /* Hope Valley keeps its snow all year. So do a few high bowls */
 {const v=hp*sm(.30,.55,hp)*(1-sm(1.5,2.2,s))*sm(-1,1.2,wat[i]);ps=Math.max(ps,v);const cr=L.rubD(x,z)<8?0:sm(74,96,y+(noise(x*.05,z*.05)-.5)*34)*(1-sm(.9,1.35,s))*.95;ps=Math.max(ps,cr>.55?cr:0);if(L.iceD(x,z)<1){c=mix(K.ice,K.ice2,sm(.4,.65,n));t=9;ps=0;g=0}}
 {const q=L.RCP.at(x,z);if(q&&q.e>.4&&q.v>.8){const w=q.v<q.R?sm(.8,2.4,q.v):q.v<q.R+q.q.top?1:sm(q.R+q.q.top+3,q.R+q.q.top,q.v);c=mix(c,q.v<q.R?mix(hex(0xd8b48a),hex(0xe9cfa6),sm(.4,.6,noise(x*.9,z*.12))):hex(0xb98a5c),w*sm(.4,.8,q.e))}}
 const shade=.60+.40*Math.pow(ao[i],1.4);c=c.map((v,k)=>v*lerp(shade,1,.14-.05*k)*(.965+n2*.07));
 for(let k=0;k<3;k++)col[i*3+k]=clamp(Math.round(c[k]*255),0,255);typ[i]=t;lk[i]=ps>.05?101+Math.round(clamp(ps,0,1)*100):Math.round(clamp(g,0,1)*100)});
/* ---------- the map texture: R sun shadow, G road distance, B dashes on roads, trails elsewhere ---------- */
const MW=2048,MH=Math.round(MW*NZ/NX),MU=(X1-X0)/MW,sh=new Float32Array(MW*MH),G=new Uint8Array(MW*MH),B=new Uint8Array(MW*MH);
for(let j=0;j<MH;j++)for(let i=0;i<MW;i++){const x=X0+(i+.5)*MU,z=Z0+(j+.5)*MU,y0=at(x,z);if(y0<-.5)continue;let m=0;for(let d=1.3;d<210;d*=1.12,d+=.4){const q=at(x+sx*d,z+sz*d)-(y0+.3+sunTan*d);if(q>0){m=1;break}const soft=1+q/(d*.045+.5);if(soft>m)m=soft}sh[j*MW+i]=clamp(m,0,1)}
const HT={pine:[13,2.1],fir:[11,2.2],aspen:[8,2],willow:[2,1.4],manz:[1,1],snag:[8,.4],rock:[1,.9]};
function cone(x,z,height,r,blunt){const len=Math.min(height/sunTan,34),ex=-sx*len,ez=-sz*len,R=r+1.5,x0=Math.floor((Math.min(x,x+ex)-R-X0)/MU),x1=Math.ceil((Math.max(x,x+ex)+R-X0)/MU),z0=Math.floor((Math.min(z,z+ez)-R-Z0)/MU),z1=Math.ceil((Math.max(z,z+ez)+R-Z0)/MU);
 for(let j=Math.max(0,z0);j<Math.min(MH,z1);j++)for(let i=Math.max(0,x0);i<Math.min(MW,x1);i++){const qx=X0+(i+.5)*MU-x,qz=Z0+(j+.5)*MU-z,t=clamp((qx*ex+qz*ez)/(len*len),0,1),d=Math.hypot(qx-ex*t,qz-ez*t),w=r*(blunt?1:1-t*.86),v=(1-sm(w-.5,w+.5,d))*.92;const k=j*MW+i;if(v>sh[k])sh[k]=v}}
for(const t in HT)for(const p of lists[t]||[])cone(p[0],p[1],HT[t][0]*p[2],HT[t][1]*p[2],t!=='pine'&&t!=='fir');
for(const c of[...L.CABINS,...L.TOWERS])cone(c[0],c[1],c[4]+2,Math.min(c[2],c[3])*.55,1);
for(const d of L.DECKS){const Ld=Math.hypot(d.b[0]-d.a[0],d.b[1]-d.a[1]),f=d.y0??0;for(let q=0;q<=40;q++){const u=q/40,y=(d.H-f)*Math.min(sm(0,d.ramp,u*Ld),d.k==='pier'?1:sm(0,d.ramp,Ld-u*Ld)),l=Math.max(0,y-1)/sunTan;cone(lerp(d.a[0],d.b[0],u)-sx*l,lerp(d.a[1],d.b[1],u)-sz*l,1,d.hw*.8,1)}}
function stroke(p,R,fn){for(let k=1,acc=0;k<p.length;k++){const a=p[k-1],b=p[k],l=Math.hypot(b[0]-a[0],b[1]-a[1])||1e-3,x0=Math.max(0,Math.floor((Math.min(a[0],b[0])-R-X0)/MU)),x1=Math.min(MW-1,Math.ceil((Math.max(a[0],b[0])+R-X0)/MU)),z0=Math.max(0,Math.floor((Math.min(a[1],b[1])-R-Z0)/MU)),z1=Math.min(MH-1,Math.ceil((Math.max(a[1],b[1])+R-Z0)/MU));
 for(let j=z0;j<=z1;j++)for(let i=x0;i<=x1;i++){const x=X0+(i+.5)*MU,z=Z0+(j+.5)*MU,t=clamp(((x-a[0])*(b[0]-a[0])+(z-a[1])*(b[1]-a[1]))/(l*l),0,1),d=Math.hypot(x-a[0]-(b[0]-a[0])*t,z-a[1]-(b[1]-a[1])*t);if(d<R)fn(j*MW+i,d,acc+t*l)}acc+=l}}
for(const r of L.ROADS)stroke(r.p,10,(k,d,u)=>{const v=Math.round((1-d/10)*255);if(v>=G[k]){G[k]=v;if(d<4.7)B[k]=u%9<4.5?255:128}});
for(const p of L.CRAWL)stroke(p,5,(k,d)=>{const v=Math.round((1-d/4)*200);if(v>B[k])B[k]=v});
for(const t of L.TRAILS)stroke(t.p,5,(k,d)=>{if(G[k]<130){const v=Math.round((1-d/(t.flow?5:4.2))*255);if(v>B[k])B[k]=v}});
const png=new PNG({width:MW,height:MH,colorType:2,inputHasAlpha:true});for(let i=0;i<MW*MH;i++){png.data[i*4]=Math.round(sh[i]*255);png.data[i*4+1]=G[i];png.data[i*4+2]=B[i];png.data[i*4+3]=255}
fs.writeFileSync(out+'/map.png',PNG.sync.write(png,{colorType:2,inputHasAlpha:true,deflateLevel:9}));
/* ---------- write ---------- */
const kinds=Object.keys(lists),meta={kinds:kinds.map(k=>[k,lists[k].length])};let tot=0;for(const k of kinds)tot+=lists[k].length;
const hs=new Int16Array(N);for(let i=0;i<N;i++)hs[i]=clamp(Math.round(h[i]*100),-32000,32000);
const items=new Int16Array(tot*5);let o=0;for(const k of kinds)for(const p of lists[k]){items[o++]=Math.round(p[0]*50);items[o++]=Math.round(p[1]*50);items[o++]=Math.round(p[2]*1000);items[o++]=Math.round(p[3]*1000);items[o++]=p[4]}
let mj=JSON.stringify(meta);while((mj.length+4)%4)mj+=' ';const hd=Buffer.alloc(4);hd.writeUInt32LE(mj.length);
fs.writeFileSync(out+'/world.bin',Buffer.concat([hd,Buffer.from(mj),Buffer.from(hs.buffer),Buffer.from(items.buffer),Buffer.from(col.buffer),Buffer.from(typ.buffer),Buffer.from(lk.buffer)]));
console.log('items',meta.kinds.map(k=>k.join(' ')).join(', '),'total',tot,'max h',h.reduce((a,b)=>Math.max(a,b)));
/* a picture of it, for checking */
if(process.env.PREVIEW){const q=new PNG({width:MW,height:MH}),TC={pine:[70,110,70],fir:[48,92,74],aspen:[170,200,80],willow:[150,170,90],manz:[110,130,80],snag:[120,100,90],rock:[150,150,160]};for(let j=0;j<MH;j++)for(let i=0;i<MW;i++){const x=X0+(i+.5)*MU,z=Z0+(j+.5)*MU,k=ix(x,z),y=at(x,z),p=(j*MW+i)*4;let c=[col[k*3],col[k*3+1],col[k*3+2]];
  const nx=at(x-1,z)-at(x+1,z),nz=at(x,z-1)-at(x,z+1),l=Math.hypot(nx,2,nz),d=clamp((nx*SUN[0]+2*SUN[1]+nz*SUN[2])/l,0,1)*(1-.6*sh[j*MW+i]);if(lk[k]>101)c=c.map((v,q)=>lerp(v,250,(lk[k]-101)/100));c=c.map((v,q)=>v*(.42+.06*q+.75*d));
  if(G[j*MW+i]>150)c=[86,80,98];else if(B[j*MW+i]>170&&G[j*MW+i]<110)c=[250,236,200];if(y<lev[k]&&wat[k]<2)c=[60,140,170];
  q.data[p]=clamp(c[0],0,255);q.data[p+1]=clamp(c[1],0,255);q.data[p+2]=clamp(c[2],0,255);q.data[p+3]=255}
 for(const t in lists)for(const a of lists[t]){const X=Math.round((a[0]-X0)/MU),Y=Math.round((a[1]-Z0)/MU),r=t==='rock'||t==='manz'?1:2;for(let j=-r;j<=r;j++)for(let i=-r;i<=r;i++){const p=((Y+j)*MW+X+i)*4;if(p>0&&p<q.data.length)TC[t].forEach((v,k)=>q.data[p+k]=v)}}
 fs.writeFileSync(process.env.PREVIEW,PNG.sync.write(q))}
