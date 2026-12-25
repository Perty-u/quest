/* Builds world.bin and map.png from layout.js.  node tools/bake.mjs   (needs: npm i pngjs) */
import fs from 'fs';import path from 'path';import {createRequire} from 'module';import * as L from '../layout.js';
const require=createRequire(process.env.NODE_LIBS?process.env.NODE_LIBS+'/':import.meta.url);const{PNG}=require('pngjs');
const{X0,Z0,CELL,NX,NZ,X1,Z1,SUN,clamp,lerp,sm,noise,fbm,rng,lineD,segD,DL,CITYY}=L;
const out=path.dirname(new URL(import.meta.url).pathname)+'/..';
const W=NX+1,H=NZ+1,N=W*H,h=new Float32Array(N),px=i=>X0+(i%W)*CELL,pz=i=>Z0+((i/W)|0)*CELL;
const each=f=>{for(let i=0;i<N;i++)f(i,px(i),pz(i))};
const ridge=(x,z)=>{let a=0,q=1,s=0;for(let k=0;k<4;k++){const n=1-Math.abs(noise(x*q+k*9.1,z*q)*2-1);a+=n*n/q;s+=1/q;q*=2.05}return a/s};
/* ---------- 1. the big shapes ---------- */
const rd=(q,x,z)=>Math.max(q.x0-x,x-q.x1,q.z0-z,z-q.z1);
const cityD=(x,z)=>Math.min(...L.CITY.map(c=>rd(c,x,z)));
const parkD=(x,z)=>Math.min(...L.PARKS.map(c=>rd(c,x,z)));
const SD=new Float32Array(N),RD=new Float32Array(N);each((i,x,z)=>{SD[i]=L.shoreSd(x,z);RD[i]=L.riverSd(x,z)});
const sdAt=(x,z)=>SD[clamp(Math.round((x-X0)/CELL),0,NX)+W*clamp(Math.round((z-Z0)/CELL),0,NZ)],rdAt=(x,z)=>RD[clamp(Math.round((x-X0)/CELL),0,NX)+W*clamp(Math.round((z-Z0)/CELL),0,NZ)];
const north=(x,z)=>sm(-20,-120,z)*sm(-60,-180,x);                 /* how far into Wisconsin */
const duneK=L.duneK,LSD=L.ROADS[0].p;
each((i,x,z)=>{const n=north(x,z);
 let y=7.5+(fbm(x*.018,z*.018)-.4)*7+n*7;
 /* drumlins and the driftless hills */
 y+=n*16*sm(-300,-420,x)*Math.pow(ridge(x*.012+3,z*.012),1.4)*sm(60,-60,z);
 y+=6*sm(150,230,z)*sm(-60,-160,x)*Math.max(0,fbm(x*.02+8,z*.02)-.35)*2;
 /* the bluffs round Devil's Lake */
 {const q=L.dlU(x,z);if(q.d<96){const w=sm(.34,.62,q.c)*(1-sm(-234,-262,z)),nb=(noise(x*.07,z*.07)-.5)*7,d=q.d+nb*sm(3,12,q.d),top=DL.y+DL.h*(q.e>0?1:.94)+(fbm(x*.04,z*.04)-.5)*9;
   const prow=1-sm(9,20,Math.abs(z-L.PROW[1])),steep=q.e<0?prow:0;
   let c=lerp(DL.y+.9,DL.y+13,sm(1,15,d));                                   /* the talus of pink boulders */
   c=lerp(c,DL.y+34,sm(14,18,d));c=lerp(c,top,sm(21,26,d));
   if(steep>0)c=lerp(c,lerp(DL.y+.8,top,sm(0,5.5,q.d)),steep);
   const out=DL.y+3+4*fbm(x*.03,z*.03);c=lerp(c,out,sm(52,92,d));
   const flat=DL.y+1+2.2*sm(0,22,q.d);y=lerp(lerp(flat,c,w),y,sm(76,96,q.d))}}
 /* the two ski mountains */
 for(const s of L.SKI){const[a,b,r,H]=s.pk,e=Math.hypot(x-a,z-b)/r*(1+(noise(x*.03+a,z*.03)-.5)*.3);if(e<1){const f=1-e,rg=(ridge(x*.022+a,z*.022)-.42)*18*sm(0,.25,f)*sm(0,.12,e);y=Math.max(y,lerp(y,17+(H-17)*Math.pow(f,1.12)+rg,sm(0,.16,f)))}}
 /* flat, wet, wooded country round the chain */
 {const d=L.chainSd(x,z);if(d<40)y=lerp(L.CHAINY+1.1+2.4*sm(0,14,d)+2.5*(fbm(x*.05,z*.05)-.4)*sm(3,12,d),y,sm(18,40,d))}
 /* the isthmus: low, level ground round Lake Mendota */
 {const d=Math.min(L.mendD(x,z),Math.max(-540-x,x+414,58-z,z-122));if(d<44)y=lerp(L.MEND.y+1.15+1.6*(fbm(x*.045,z*.045)-.45)*sm(4,20,d)*(L.inMadison(x,z,6)?0:1),y,sm(18,44,d))}
 /* Lake Superior: the woods climb to a lip above the water; one cove comes down to a beach */
 {const d=z-L.supZ(x);if(d<75&&x<268){const cv=1-sm(14,40,Math.abs(x-L.COVE.x)),top=6+L.cliffH(x)+1.8*(fbm(x*.06,z*.06)-.5)*sm(4,14,d);
   const rock=d<0?-9:lerp(top,y,sm(24,75,d)),beach=lerp(-7,lerp(7,y,sm(30,75,d)),sm(-16,16,d));y=lerp(rock,beach,cv)}}
 /* the sand sea: long transverse dunes, each a gentle concave climb to a sharp crest, then a steep slip face */
 {const k=duneK(x,z);if(k>0){const s=x>150?sdAt(x,z):60;if(s>0){const rdD=lineD(x,z,LSD),calm=sm(9,44,rdD)*sm(4,44,s),wob=24*Math.sin(z*.026+x*.004+1)+20*(noise(x*.016,z*.016)-.5),
   q=(((x+wob+300)/118)%1+1)%1,up=q<.60?Math.pow(q/.60,1.55):Math.pow(1-(q-.60)/.40,1.45),amp=(20+26*noise(x*.013+5,z*.019+2))*lerp(.55,1,sm(-60,60,x)),
   q2=(((x*.8+z*.55+10*noise(x*.03+9,z*.03))/41)%1+1)%1,u2=q2<.6?Math.pow(q2/.6,1.4):Math.pow(1-(q2-.6)/.4,1.4);
   let d=5+4*sm(10,60,s)+calm*(up*amp+u2*(2.5+5*noise(x*.02,z*.02+7)));
   const b=L.BALDY,e=Math.hypot((x-b.x)/b.r,(z-b.z)/(z<b.z?66:72));if(e<1.1)d=lerp(d,6+b.h*Math.pow(clamp(1.02-e,0,1),1.18),sm(1.1,.72,e));
   y=lerp(y,d,k)}}}
 h[i]=y});
/* wind smooths sand */
for(let k=0;k<3;k++){const c=h.slice();each((i,x,z)=>{if(x<X1-6&&z<Z1-6&&duneK(x,z)>.02)h[i]=(c[i-1]+c[i+1]+c[i-W]+c[i+W]+c[i]*4)/8})}
/* ---------- 4. water ---------- */
const lakeY=new Float32Array(N);
each((i,x,z)=>{let y=h[i];const s=SD[i],r=RD[i];
 const cd=cityD(x,z);
 if(cd<16){const lvl=L.inDog(x,z,3)?5.2+(fbm(x*.07,z*.07)-.5)*3:parkD(x,z)<0&&z<-160?5.2+(fbm(x*.05,z*.05)-.45)*2.2:CITYY;y=lerp(lvl,y,sm(2,16,cd))}
 /* the lakefront: beaches up north and round the dunes, stone steps downtown */
 const beach=Math.max(sm(-134,-142,z)*sm(-300,-280,z)*(L.inMke(x,z)?0:1),x>138&&z>180?1:0);
 if(L.inMke(x,z)){const d=L.bpD(x,z),y0=y;y=lerp(5.6,6+1.6*(fbm(x*.03,z*.03)-.4),sm(26,60,d));y=lerp(6,y,sm(18,40,d));y=lerp(y0,y,sm(0,16,L.mkeE(x,z)))}
 if(s<26&&!(z<-500&&x<262&&z<L.supZ(x)+3)){const b=s>0?lerp(.5+s*.10,Math.max(y,2.6),sm(14,25,s)):Math.max(s*.13,-9),c=s>0?lerp(.7,Math.max(y,3.4),sm(.4,3.4,s)):Math.max(s*.30,-9);y=lerp(c,b,beach)}
 /* the river, with its promenade */
 if(r<9&&z>-300){const town=1-sm(4,14,cd),b=r>0?lerp(1.2,Math.max(y,CITYY-1.4),lerp(sm(.4,3.2,r),sm(.2,1.9,r),town)):Math.max(r*.62,-6.5);if(s>0||Math.abs(z)<18&&x<138)y=Math.min(r<3?b:y,r<0?b:99)}
 if(L.inR(L.WALK,x,z,.2))y=L.WALK.y;
 if(L.inR(L.CONC,x,z,.5))y=x>L.CONC.x1-1.4?-.6:L.concH(clamp(x,L.CONC.x0+.1,L.CONC.x1-.1),clamp(z,L.CONC.z0+.1,L.CONC.z1-.1))-1.1;
 if(x>L.CONC.x1-1.4&&x<L.CONC.x1+6&&z>L.CONC.z0-1&&z<L.CONC.z1+1)y=Math.min(y,x<L.CONC.x1?-.6:-2.4);
 /* Navy Pier, the lakefront island, a breakwater and its light */
 if(L.inR(L.PIER,x,z,1.4))y=L.PIER.y;
 {const d=lineD(x,z,L.ISLE)-9-3*noise(x*.08,z*.08);if(d<4)y=Math.max(y,lerp(4.6,-2,sm(-2,4,d)))}
 {const d=segD(x,z,[124,169],[152,184])-5;if(d<3)y=Math.max(y,lerp(4.4,-3,sm(-1,3,d)))}
 {const d=Math.hypot(x-190,z-172)-8.5;if(d<4)y=Math.max(y,lerp(5,-3,sm(-1,4,d)));const e=segD(x,z,[158,190],[190,172])-5;if(e<3)y=Math.max(y,lerp(4.6,-3,sm(-1,3,e)))}
 {const d=Math.hypot(x-262,z+58)-5.5;if(d<5)y=Math.max(y,lerp(2.6,-5,sm(-1,5,d)));for(const[a,b]of L.BREAK){const e=segD(x,z,a,b)-2;if(e<4)y=Math.max(y,lerp(1.5,-6,sm(-1,4,e)))}}
 {const q=L.LAGOON,d=(Math.hypot((x-q.x)/q.rx,(z-q.z)/q.rz)-1)*q.rx;if(d<9){y=d<0?q.y+.4-3.4*sm(0,-5,d):lerp(q.y+.5,y,sm(0,8,d));if(d<3)lakeY[i]=q.y}}
 /* lakes that sit higher than Michigan */
 {const q=L.dlU(x,z);if(q.d<6){if(q.d<0)y=DL.y+.4-(Math.abs(z-L.PROW[1])<22&&q.e<0?11*sm(0,-5,q.d):9*sm(0,-22,q.d));if(q.d<4)lakeY[i]=DL.y}}
 {const d=L.chainSd(x,z);if(d<8){y=d<0?L.CHAINY+.4-5*sm(0,-7,d):lerp(L.CHAINY+.6,y,sm(0,8,d));if(d<4)lakeY[i]=L.CHAINY;for(const[a,b,q]of L.ISLETS){const e=Math.hypot(x-a,z-b)-q;if(e<3)y=Math.max(y,lerp(L.CHAINY+1.6,L.CHAINY-3,sm(-1.5,3,e)))}}}
 {const d=L.mendD(x,z);if(d<8){y=d<0?L.MEND.y+.4-6*sm(0,-9,d):lerp(L.MEND.y+.6,y,sm(0,8,d));if(d<4)lakeY[i]=L.MEND.y}}
 {const d=L.eclD(x,z);if(d<3){if(d<0)y=L.ECL.y+.4-3.4*sm(0,-7,d);lakeY[i]=L.ECL.y}}
 h[i]=y});
/* ---------- 5. roads are graded, town is flat ---------- */
const at=(x,z)=>{const u=clamp((x-X0)/CELL,0,NX-.001),v=clamp((z-Z0)/CELL,0,NZ-.001),i=u|0,j=v|0,f=u-i,g=v-j,a=j*W+i;return f+g<1?h[a]+(h[a+1]-h[a])*f+(h[a+W]-h[a])*g:h[a+W+1]+(h[a+W]-h[a+W+1])*(1-f)+(h[a+1]-h[a+W+1])*(1-g)};
const roadD=new Float32Array(N).fill(99),profs=[];
for(const r of L.ROADS){if(r.st)continue;const p=r.p;let y=p.map(q=>at(q[0],q[1]));const n=p.length;
 for(let k=0;k<70;k++){const c=y.slice();for(let i=1;i<n-1;i++)y[i]=(c[i-1]+c[i]*2+c[i+1])/4}
 y=y.map(v=>Math.max(v,3.4));for(let i=0;i<n;i++)if(L.inCity(...p[i],1)||p[i][0]>84&&p[i][1]>-170&&p[i][1]<240)y[i]=CITYY;if(r.n==='lsd')for(let k=0;k<6;k++){const c=y.slice();for(let i=1;i<n-1;i++)if(!(L.inCity(...p[i],1)||p[i][0]>84&&p[i][1]>-170&&p[i][1]<240))y[i]=(c[i-1]+c[i]*2+c[i+1])/4}profs.push({p,y})}
/* roads that meet share a height */
for(let k=0;k<3;k++)for(const a of profs)for(const e of[0,a.p.length-1]){for(const b of profs){if(a===b)continue;let bi=-1,bd=7;b.p.forEach((q,i)=>{const d=Math.hypot(q[0]-a.p[e][0],q[1]-a.p[e][1]);if(d<bd){bd=d;bi=i}});if(bi>=0){const d=b.y[bi]-a.y[e];for(let i=0;i<14&&i<a.p.length;i++){const j=e?a.p.length-1-i:i;a.y[j]+=d*(1-i/14)}}}}
for(const a of profs)for(const e of[0,a.p.length-1])if(L.inCity(...a.p[e],4))for(let i=0;i<8;i++){const j=e?a.p.length-1-i:i;a.y[j]=lerp(L.CITYY,a.y[j],i/8)}
{const best=new Float32Array(N).fill(99),ry=new Float32Array(N);
 for(const{p,y}of profs)for(let k=1;k<p.length;k++){const a=p[k-1],b=p[k],R=22,i0=clamp(((Math.min(a[0],b[0])-R-X0)/CELL)|0,0,NX),i1=clamp(((Math.max(a[0],b[0])+R-X0)/CELL)|0,0,NX),j0=clamp(((Math.min(a[1],b[1])-R-Z0)/CELL)|0,0,NZ),j1=clamp(((Math.max(a[1],b[1])+R-Z0)/CELL)|0,0,NZ);
  for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){const x=X0+i*CELL,z=Z0+j*CELL,dx=b[0]-a[0],dz=b[1]-a[1],t=clamp(((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz),0,1),d=Math.hypot(x-a[0]-dx*t,z-a[1]-dz*t),q=j*W+i;if(d<best[q]){best[q]=d;ry[q]=lerp(y[k-1],y[k],t)}}}
 for(let i=0;i<N;i++){roadD[i]=best[i];if(best[i]<20&&h[i]>.3&&RD[i]>1.5&&SD[i]>1.5){const steep=Math.abs(h[i]-ry[i]),w=6+clamp(steep*1.3,3,13);h[i]=lerp(ry[i],h[i],sm(5.6,w,best[i]))}
  /* a road beside the water keeps its full width and both shoulders: the bank is built out under it rather than bitten out of it */
  if(best[i]<9&&RD[i]>1.5&&ry[i]>.3){const k=sm(6.2,9,best[i]);if(k<1)h[i]=lerp(ry[i],h[i],k)}}}
/* trails are smoothed underfoot */
for(let k=0;k<3;k++){const c=h.slice();each((i,x,z)=>{for(const t of L.TRAILS){if(t.n==='lake')continue;const d=lineD(x,z,t.p);if(d<4&&x>X0+9&&x<X1-9&&z>Z0+9&&z<Z1-9&&h[i]>.6&&!lakeY[i]){const a=(c[i-1]+c[i+1]+c[i-W]+c[i+W]+c[i]*2)/6;h[i]=lerp(a,h[i],sm(1.5,4,d))}}})}
/* groomed runs: one smooth line from the top to the lodge, cut and filled into the mountain. The way across is level */
{const cut=(p,mono,w0)=>{let y=p.map(q=>at(q[0],q[1]));const n=p.length;for(let k=0;k<24;k++){const c=y.slice();for(let i=1;i<n-1;i++)y[i]=(c[i-1]+c[i]*2+c[i+1])/4}if(mono)for(let i=1;i<n;i++)y[i]=Math.min(y[i],y[i-1]);
  const best=new Map();for(let k=1;k<n;k++){const a=p[k-1],b=p[k],R=26,i0=clamp(((Math.min(a[0],b[0])-R-X0)/CELL)|0,0,NX),i1=clamp(((Math.max(a[0],b[0])+R-X0)/CELL)|0,0,NX),j0=clamp(((Math.min(a[1],b[1])-R-Z0)/CELL)|0,0,NZ),j1=clamp(((Math.max(a[1],b[1])+R-Z0)/CELL)|0,0,NZ);
   for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){const q=j*W+i,x=X0+i*CELL,z=Z0+j*CELL,dx=b[0]-a[0],dz=b[1]-a[1],t=clamp(((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz||1),0,1),d=Math.hypot(x-a[0]-dx*t,z-a[1]-dz*t),e=best.get(q);if(!e||d<e[0])best.set(q,[d,lerp(y[k-1],y[k],t)])}}
  for(const[q,[d,v]]of best){if(lakeY[q])continue;const w=clamp(3+Math.abs(h[q]-v)*.5,4,15);if(d<w0+w)h[q]=lerp(v,h[q],sm(w0,w0+w,d))}};
 const flat=(a,b,r)=>{let s=0,n=0;each((i,x,z)=>{if(Math.hypot(x-a,z-b)<r*.6){s+=h[i];n++}});s/=n;each((i,x,z)=>{const d=Math.hypot(x-a,z-b);if(d<r+9&&!lakeY[i])h[i]=lerp(s,h[i],sm(r,r+9,d))})};
 for(const t of L.TRAILS)if(t.n==='eastb'||t.n==='westb')for(let k=0;k<3;k++)cut(t.p.filter(q=>q[1]<-206),0,2.6);
 for(const s of L.SKI)for(const r of[...s.runs].reverse())cut(r,1,7.5);for(const s of L.SKI)flat(...s.lodge,11);cut(L.LINK,0,6.5);
 for(const[a,b,r,H]of L.HUMPS)each((i,x,z)=>{const e=Math.hypot(x-a,z-b)/r;if(e<1)h[i]+=H*Math.pow(1-e*e,1.5)})}
/* the promenade, the stadium floor and the pads stay level */
const lotY=Math.round(at(L.HOOPS.x,L.HOOPS.z)*10)/10;
each((i,x,z)=>{const d=L.stadD(x,z);if(d>-3)h[i]=d>0?L.STAD.y-.25:lerp(L.STAD.y,h[i],sm(0,3,-d));
 if(L.inR(L.WALK,x,z,.2))h[i]=L.WALK.y;
 {const e=rd(L.AIR,x,z);if(e<26)h[i]=lerp(L.AIR.y,h[i],sm(0,26,e))}
 {const e=rd(L.DELLS,x,z);if(e<30&&z>L.supZ(x)+9)h[i]=lerp(L.DELLS.y,h[i],sm(0,30,e))}
 {const H=L.HOTR,e=rd({x0:H.x-34,x1:H.x+20,z0:H.z-20,z1:H.z+54},x,z);if(e<14)h[i]=lerp(H.base,h[i],sm(0,14,e));const q=rd(H.valley,x,z);if(q<20)h[i]=lerp(8,h[i],sm(0,20,q))}
 {const e=rd({x0:-512,x1:-478,z0:110,z1:156},x,z);if(e<14)h[i]=lerp(L.ECL.y+1.4,h[i],sm(0,14,e));const d=L.eclD(x,z);if(d<16)h[i]=d<0?L.ECL.y+.4-3.4*sm(0,-7,d):lerp(L.ECL.y+.7,h[i],sm(3,16,d))}
 {const e=L.gbD(x,z);if(e>-9)h[i]=e>0?L.GB.y-.25:lerp(L.GB.y,h[i],sm(1,9,-e))}
 {const e=rd(L.HOOPS.lot,x,z);if(e<12)h[i]=lerp(lotY,h[i],sm(1,12,e))}
 if(x>84&&z<-230&&z>-388){const d=L.bpD(x,z),D=L.bpDep(x,z);if(d<D+3)h[i]=d<D?L.BP.y-.3:L.BP.y}
 {const q=L.HOUSE,d=Math.hypot(x-q.x,z-q.z);if(d<20)h[i]=lerp(q.y??(q.y=at(q.x,q.z)),h[i],sm(10,20,d))}
 for(const p of L.PADS)if(!p.roof){const q=Math.hypot(x-p.x,z-p.z);if(q<(z>250&&x>0?22:13)&&!L.inR(L.PIER,x,z,4))h[i]=lerp(p.h??(p.h=at(p.x,p.z)),h[i],sm(6.5,z>250&&x>0?22:13,q))}
 {const q=rd(L.MAZE,x,z);if(q<8)h[i]=lerp(9,h[i],sm(0,8,q))}
 /* the truck track: flat dirt inside a bank, with a gap at the gate */
 {const A=L.ARENA,e=L.arenaE(x,z);if(e<1.5){const gate=x>A.x?sm(8,15,Math.abs(z-A.z)):1;h[i]=lerp(A.y+3.2*sm(.84,1.0,e)*(1-sm(1.03,1.2,e))*gate,h[i],sm(1.18,1.5,e))}}});
/* the quarter pipes round the RC ground */
each((i,x,z)=>{h[i]=L.RCP.on(x,z,h[i])});
/* ---------- 6. light: sun shadows and soft occlusion ---------- */
const slope=(x,z)=>Math.hypot(at(x+1.3,z)-at(x-1.3,z),at(x,z+1.3)-at(x,z-1.3))/2.6;
const ao=new Float32Array(N);each((i,x,z)=>{let o=0;for(let a=0;a<12;a++){let m=0;for(const r of[4,9,18,34])m=Math.max(m,(at(x+Math.cos(a*.5236)*r,z+Math.sin(a*.5236)*r)-h[i])/r);o+=Math.atan(m)/1.571}ao[i]=1-o/12});
const sunTan=SUN[1]/Math.hypot(SUN[0],SUN[2]),sx=SUN[0]/Math.hypot(SUN[0],SUN[2]),sz=SUN[2]/Math.hypot(SUN[0],SUN[2]);
/* ---------- 7. what grows and lies where ---------- */
const nearRoad=(x,z)=>roadD[Math.round((x-X0)/CELL)+W*Math.round((z-Z0)/CELL)];
const trailD=(x,z)=>{let d=99;for(const t of L.TRAILS)d=Math.min(d,lineD(x,z,t.p));return d};
const deckD=(x,z)=>{let d=99;for(const k of L.DECKS)d=Math.min(d,segD(x,z,k.a,k.b)-k.hw);return d};
const lakeAt=(x,z)=>lakeY[clamp(Math.round((x-X0)/CELL),0,NX)+W*clamp(Math.round((z-Z0)/CELL),0,NZ)];
const isDune=(x,z)=>duneK(x+14*(noise(x*.05,z*.05)-.5),z+10*(noise(x*.05+4,z*.05)-.5));
const cornIn=(x,z,m=0)=>L.CORN.some(c=>L.inR(c,x,z,m));
/* a maze cut into the corn: a grid walked by a drunk farmer */
const MZ=(()=>{const c=5.2,q=L.MAZE,w=((q.x1-q.x0)/c|0)|1,hh=((q.z1-q.z0)/c|0)|1,g=new Uint8Array(w*hh),r=rng(12),st=[[1,1]];g[w+1]=1;while(st.length){const[a,b]=st[st.length-1],o=[[2,0],[-2,0],[0,2],[0,-2]].filter(([d,e])=>a+d>0&&b+e>0&&a+d<w-1&&b+e<hh-1&&!g[(b+e)*w+a+d]);if(!o.length){st.pop();continue}const[d,e]=o[r()*o.length|0];g[(b+e/2)*w+a+d/2]=1;g[(b+e)*w+a+d]=1;st.push([a+d,b+e])}g[1]=1;g[(hh-1)*w+w-2]=1;for(let k=0;k<14;k++)g[(1+(r()*(hh-2)|0))*w+1+(r()*(w-2)|0)]=1;return(x,z)=>{const a=(x-q.x0)/c|0,b=(z-q.z0)/c|0;return a>=0&&b>=0&&a<w&&b<hh&&g[b*w+a]}})();
const snowy=(x,z,y)=>{const r=Math.min(L.runD(x,z),L.linkD(x,z)-7),n=(noise(x*.09,z*.09)-.5)*12;if(r>60&&y<84||x<-514&&z<-277)return 0;return Math.max(z<-168&&x<-280&&z>-300?sm(82,94,y+(fbm(x*.055,z*.055)-.5)*14):0,sm(27,19,r+n),sm(25,19,L.lodgeD(x,z)))};
function forest(x,z,y){const n=fbm(x*.03+4,z*.03),nn=north(x,z);let f=0;
 if(z<-486&&x<260&&z-L.supZ(x)>4)f=.30+.62*sm(.34,.62,n);
 {const q=L.dlU(x,z);if(q.d<100&&q.d>2){const cl=sm(8,20,q.d);f=Math.max(f,(.45+n*.7)*lerp(.35,1,cl)*(q.c>.4?1:.35))}}
 {const d=L.chainSd(x,z);if(d>1.5&&d<60)f=Math.max(f,(.35+n*.8)*sm(60,25,d))}
 f=Math.max(f,nn*sm(.42,.62,n)*.9,sm(.55,.68,n)*.75*(1-nn)*sm(-156,-190,x));
 {const d=isDune(x,z);if(d>0)f*=1-sm(0,.5,d);else if(x>-150&&z>262)f=Math.max(f,.5*n)}
 /* room to swing a truck in the south-west: a few clumps, mostly grass */
 if(x<-160&&z>132)f*=lerp(1,noise(x*.018+9,z*.018)>.60?.55:.10,sm(132,150,z)*sm(-160,-176,x));
 return clamp(f,0,.92)}
const clear=(x,z,m)=>L.runD(x,z)<8.5||L.linkD(x,z)<8||L.lodgeD(x,z)<20||L.inECL(x,z,m)||x<-540&&Math.abs(z-L.ECL.z)<30||L.xcD(x,z)<L.XC.w+m||L.inAIR(x,z,m+2)||x>-372&&x<-336&&Math.abs(z-L.AIR.rz)<14||x>-40&&x<-6&&Math.abs(z-L.AIR.rz)<14||z<-500&&Math.abs(x-L.COVE.x)<24&&z-L.supZ(x)<38||L.inR(L.DELLS,x,z,m)||L.inHOTR(x,z,m)||L.inLot(x,z,m)||L.gbD(x,z)>-m-9||L.mendD(x,z)>-1&&L.mendD(x,z)<1.5||L.inMadison(x,z,m)||segD(x,z,[-455,30],[-455,66])<8||L.RCP.D(x,z)<2||L.arenaE(x,z)<1.55||nearRoad(x,z)<m+4||trailD(x,z)<m||deckD(x,z)<m+1||L.stadD(x,z)>-m-4||cornIn(x,z,3)||L.PASTURES.some(c=>L.inR(c,x,z,2))||L.KICKS.some(k=>Math.hypot(x-k[0],z-k[1])<9||segD(x,z,[k[0]+Math.sin(k[2])*(k[6]==='sand'?34:0),k[1]+Math.cos(k[2])*(k[6]==='sand'?34:0)],[k[0]-Math.sin(k[2])*(k[6]==='sand'?50:30),k[1]-Math.cos(k[2])*(k[6]==='sand'?50:30)])<(k[6]==='sand'?9:5))||L.SPOTS.some(s=>Math.hypot(x-s.x,z-s.z)<9)||L.PADS.some(s=>!s.roof&&Math.hypot(x-s.x,z-s.z)<11);
const lists={};const put=(t,x,z,s,r,c=0)=>{(lists[t]=lists[t]||[]).push([x,z,s,r,c])};
const R=rng(77);
{const st=6.4;for(let a=X0+9;a<X1-9;a+=st)for(let b=Z0+9;b<Z1-9;b+=st){const x=a+(R()-.5)*st*.95,z=b+(R()-.5)*st*.95,y=at(x,z),q=R();if(y<1.4||sdAt(x,z)<12||rdAt(x,z)<3)continue;const wl=lakeAt(x,z);if(wl&&y<wl+.6)continue;
  const s=slope(x,z);if(s>1.25)continue;const c=L.inCity(x,z,1),park=parkD(x,z)<-1;if(c&&!park||L.inR(L.PIER,x,z,4)||L.inR(L.CONC,x,z,3)||Math.hypot(x-L.HOUSE.x,z-L.HOUSE.z)<15)continue;if(clear(x,z,4))continue;
  if(L.inMke(x,z)){const d=L.bpD(x,z);if(d>34&&(x<104||z>-262)&&R()<.45)put(R()<.5?'oak':'fir',x,z,.5+R()*.4,R(),R()*4|0);continue}
  if(park||x>16&&x<112&&z<-160&&z>-262){if(L.inDog(x,z,-3)||x>62&&z>42&&z<86)continue;if(z>62&&z<150?R()<.34&&Math.hypot(x-88,z-112)>19&&x>70&&z>82:R()<.42)put('oak',x,z,.55+R()*.45,R(),R()*4|0);continue}
  if(snowy(x,z,y)>.4){if(y<112&&R()<.34)put('snowfir',x,z,.7+R()*.7,R());continue}
  const f=forest(x,z,y),pn=noise(x*.03+30,z*.03),d=isDune(x,z);
  if(q<f){if(R()<(L.dlU(x,z).d<100?.35:L.chainSd(x,z)<60?.62:.12)+(pn>.62?.3:0))put('fir',x,z,.6+R()*.7,R());else if(L.chainSd(x,z)<40&&R()<.25)put('birch',x,z,.7+R()*.5,R());else put('oak',x,z,.65+R()*.65,R(),R()*4|0)}
  else if(d>.5&&sdAt(x,z)>14){if(R()<(sdAt(x,z)<44||nearRoad(x,z)<20?.42:.05))put('marram',x,z,.7+R()*.7,R())}
  if(d<.4&&f>.35&&R()<.4)put('fern',x+(R()-.5)*5,z+(R()-.5)*5,.7+R()*.8,R())}}
/* rocks: the great quartzite talus, and stones on every shore */
for(let k=0;k<30000;k++){const x=X0+10+R()*(X1-X0-20),z=Z0+10+R()*(Z1-Z0-20),y=at(x,z),s=slope(x,z);if(y<-1.5||clear(x,z,2.5))continue;const q=L.dlU(x,z);
 if(q.d<100){if(Math.abs(z-L.PROW[1])<12&&q.e<0&&q.d<8)continue;if(q.d>-2&&q.d<17&&q.c>.42?R()<.95:s>.6&&s<1.2&&R()<.25)put('quartz',x,z,.7+R()*R()*2.8,R())}
 else if(!L.inCity(x,z,3)&&x<210&&y>.4&&y<2&&sdAt(x,z)>0&&sdAt(x,z)<8&&R()<.3)put('rock',x,z,.5+R()*1.2,R())}
for(let k=0;k<160;k++){const x=140+R()*370,z=200+R()*84,s=sdAt(x,z);if(s>7&&s<16&&!clear(x,z,2))put('drift',x,z,.7+R()*.8,R())}
/* lily pads and cattails */
for(let k=0;k<12000;k++){const x=-330+R()*340,z=-378+R()*90,d=L.chainSd(x,z);if(L.WRAMPS.some(w=>Math.hypot(x-w[0],z-w[1])<16))continue;if(d<-.6&&d>-4.6&&noise(x*.09,z*.09)>.56&&R()<.4)put('lily',x,z,.7+R()*.7,R(),R()<.3?1:0);else if(d>-.4&&d<1.4&&noise(x*.07+9,z*.07)>.5&&R()<.5)put('cattail',x,z,.8+R()*.5,R())}
for(let k=0;k<260;k++){const a=R()*6.283,q=L.LAGOON,x=q.x+Math.cos(a)*(q.rx-.6),z=q.z+Math.sin(a)*(q.rz-1);if(noise(x*.1,z*.1)>.5)put('cattail',x,z,.7+R()*.4,R())}
/* cattails round the quiet side of Mendota */
for(let k=0;k<900;k++){const a=R()*6.283,x=L.MEND.x+Math.cos(a)*(L.MEND.rx+2)*(.94+R()*.1),z=L.MEND.z+Math.sin(a)*(L.MEND.rz+2)*(.94+R()*.1),d=L.mendD(x,z);if(z<44&&d>-.4&&d<1.4&&noise(x*.09,z*.09)>.55&&R()<.4)put('cattail',x,z,.7+R()*.4,R())}
/* corn, with a maze in it */
for(const c of L.CORN)for(let x=c.x0+1.2;x<c.x1;x+=2.5)for(let z=c.z0+1;z<c.z1;z+=2.5){if(nearRoad(x,z)<6.5||L.inR(L.MAZE,x,z)&&MZ(x,z)||L.PADS.some(p=>Math.hypot(x-p.x,z-p.z)<10))continue;put('corn',x+(R()-.5)*.4,z+(R()-.5)*.4,.85+R()*.3,R(),L.inR(L.MAZE,x,z,2)?1:0)}
/* street trees */
for(const x of[52.6,63.2])for(let z=-150;z<148;z+=9.5)if(Math.abs(z)>25&&nearRoad(x,z)>4.4&&deckD(x,z)>1.4&&!L.KICKS.some(k=>Math.hypot(x-k[0],z-k[1])<8))put('street',x,z,.62+R()*.25,R(),R()<.4?1:0);
for(const x of L.SX)if(x<50)for(let z=-250;z<236;z+=13){if(Math.abs(z)<30||x===-48&&z>-226&&z<116||x===30&&z>40&&z<116||z>38&&z<50||z>106&&z<118||L.duneK(x,z)>.1)continue;const X=x+4.7;if(nearRoad(X,z)>4.4&&L.inCity(X,z)&&R()<.55&&!L.KICKS.some(k=>segD(X,z,k,[k[0]-Math.sin(k[2])*26,k[1]-Math.cos(k[2])*26])<3.2)&&deckD(X,z)>2&&RD[Math.round((X-X0)/CELL)+W*Math.round((z-Z0)/CELL)]>4)put('street',X,z,.55+R()*.3,R(),R()<.4?1:0)}
/* ---------- 8. colour ---------- */
const hex=c=>[(c>>16&255)/255,(c>>8&255)/255,(c&255)/255],mix=(a,b,t)=>[lerp(a[0],b[0],t),lerp(a[1],b[1],t),lerp(a[2],b[2],t)];
const K=Object.fromEntries(Object.entries({floor:0x4b7440,floor2:0x6b9446,meadow:0xa9ba58,prairie:0xcdb863,sand:0xf0dcae,sand2:0xe0c088,wetsand:0xc3a783,quartz:0xb9748a,quartz2:0xd9a3a0,quartz3:0x8a5a78,lichen:0x9aa66a,city:0xc4b8ac,city2:0xb3a8a4,lawn:0x86b04e,lawn2:0x9cc05c,walk:0xd9cbb4,mud:0x8a6245,bed:0x3f7d84,soil:0x9b7a4e,corn:0x8c9440,stone:0xb0a79c,bark:0xb98a5c,turf:0x57824a}).map(([k,v])=>[k,hex(v)]));
const col=new Uint8Array(N*3),typ=new Uint8Array(N);
each((i,x,z)=>{const y=h[i],s=slope(x,z),n=fbm(x*.055,z*.055),n2=noise(x*.23,z*.23);let c,t=0;const f=forest(x,z,y),dn=isDune(x,z),cs=SD[i],q=L.dlU(x,z);
 c=mix(K.floor2,K.meadow,sm(.35,.65,n));c=mix(c,K.prairie,sm(.45,.7,fbm(x*.02+3,z*.02))*.55*(1-f));c=mix(c,K.floor,clamp(f*1.25,0,1)*.8);
 /* a patchwork of fields */
 if(x<-156&&z>-70&&z<300&&f<.3){const a=Math.floor((x+noise(x*.02,z*.02)*8)/34),b=Math.floor(z/30),k=L.hash(a,b);c=mix(c,k<.3?K.prairie:k<.55?K.meadow:k<.8?K.lawn2:K.soil,.5)}
 if(dn>0&&cs>0){c=mix(c,mix(K.sand,K.sand2,n2*.6+(s>.45?.3:0)),dn*(1-clamp(f*1.1,0,.8)));if(dn>.5)t=2}
 if(q.d<100&&s>.85){const k=sm(.8,1.25,s);let r=mix(K.quartz,K.quartz2,sm(.35,.7,noise((x+z)*.12,y*.12)));if(noise(x*.1,y*.09+z*.1)>.62)r=mix(r,K.quartz3,.6);if(noise(x*.2,z*.2)>.66)r=mix(r,K.lichen,.5);c=mix(c,r,k);t=3}
 else if(q.d<18&&q.d>1&&q.c>.42){c=mix(c,K.quartz2,.6);t=3}
 if(q.d<7&&q.c<.4&&s<.5){c=mix(K.sand,K.wetsand,.2);t=2}
 if(cs<17&&cs>-4&&s<.8&&y<3.4&&(x>138&&z>180||z<-134&&!L.inMke(x,z))){c=mix(c,mix(K.wetsand,K.sand,sm(.3,1.3,y)),1-sm(12,17,cs));t=2}
 if(L.inCity(x,z,2)&&y>3){c=mix(K.city,K.city2,n2);t=4}
 if(RD[i]<5&&RD[i]>-3&&z>-262&&z<240&&(L.inCity(x,z,9)||x>100)||cs<9&&cs>-3&&z>-134&&z<250&&x<140){c=mix(K.stone,K.walk,n2*.5+.2);t=4}
 if((parkD(x,z)<0||x>16&&x<112&&z<-160&&z>-262)&&y>2.5&&cs>3&&t!==2){c=mix(K.lawn,K.lawn2,sm(.42,.55,n));t=0}
 if(x>62&&x<110&&z>46&&z<82){c=mix(K.walk,K.city,n2*.5);if(z>46&&z<60&&x>70&&x<106)c=K.lawn2;t=z>46&&z<60&&x>70&&x<106?0:4}
 if(z>151&&z<171&&x>60&&x<128&&n2>.5){c=mix(c,K.walk,.4)}
 if(x>=112&&z>171&&z<244&&x<128){c=mix(K.lawn,K.walk,n2*.4)}
 if(L.inR(L.WALK,x,z,1)&&y<3){c=K.walk;t=4}if(L.inR(L.PIER,x,z,2)&&y>1){c=mix(K.walk,K.stone,.4);t=4}
 {const d=L.stadD(x,z);if(d>0){c=d>16.5?(Math.floor((z-L.STAD.z+60)/5)%2?K.turf:mix(K.turf,K.lawn,.4)):K.city2;t=d>16.5?0:4}else if(d>-9&&y>3){c=mix(K.walk,K.city,.5);t=4}}
 if(cs<0&&y>-1&&(Math.hypot(x-262,z+58)<9||L.BREAK.some(([a,b])=>segD(x,z,a,b)<5))){c=mix(K.stone,K.city2,n2);t=3}
 if(L.inR(L.CONC,x,z,2)){c=mix(K.stone,K.walk,.6);t=4}
 if(L.inMke(x,z)&&y>1){const d=L.bpD(x,z);c=mix(K.lawn,K.lawn2,sm(.42,.55,n));t=0;if(cs<9){c=mix(K.stone,K.walk,n2*.5);t=4}if(d<L.bpDep(x,z)+9||z>-268&&Math.abs(x-L.BP.x)<16){c=mix(K.walk,K.city,.5);t=4}else if(z>-392&&(x>206&&z<-282||x<104&&z<-334&&x>66)){c=K.city2.map(v=>v*.72);t=4}}
 if(L.inDog(x,z,0)){const m=fbm(x*.09+2,z*.09);c=mix(mix(K.meadow,K.lawn,n2),K.mud,sm(.5,.62,m));if(m>.56)t=5}
 if(cornIn(x,z)){c=L.inR(L.MAZE,x,z)&&MZ(x,z)?K.soil:mix(K.corn,K.soil,.35);t=6;}
 if(L.PASTURES.some(q=>L.inR(q,x,z))){c=mix(K.lawn,K.lawn2,sm(.4,.65,n));if(n2>.72)c=mix(c,K.soil,.3);t=0}
 {const e=L.arenaE(x,z);if(e<1.1){const lane=Math.abs(e-.62)<.13?1:0;c=mix(mix(K.soil,K.mud,.35+n2*.45+lane*.2),c,sm(1.0,1.1,e));if(e<1.04)t=5}}
 for(const p of L.PADS)if(!p.roof&&Math.hypot(x-p.x,z-p.z)<8){c=K.city2;t=4}
 {const e=L.gbD(x,z);if(e>0){const q=L.gbE(x,z);if(q<.3){const gz=z-L.GB.z;c=Math.abs(gz)>27&&Math.abs(x-L.GB.x)<16?hex(0x1f4d2f):Math.floor((gz+60)/5.4)%2?K.turf:mix(K.turf,K.lawn,.35);t=0}else{c=K.city2;t=4}}else if(e>-12&&y>3){c=mix(K.walk,K.city,.5);t=4}}
 if(z<-500&&x<268){const d=z-L.supZ(x);if(d<7&&d>-6){const cv=Math.abs(x-L.COVE.x)<30;c=cv?mix(K.sand,K.wetsand,sm(2.4,0,y)):mix(mix(K.stone,K.sand2,n2),c,sm(3,7,d));t=cv?2:3}}
 {const d=L.xcD(x,z);if(d<L.XC.w+1){c=mix(c,mix(hex(0xc9a36a),hex(0xb8915c),n2),1-sm(L.XC.w-.8,L.XC.w+1,d));t=0}}
 if(L.inECL(x,z)&&L.eclD(x,z)>0){c=x>-512&&x<-478&&z>110&&z<156?mix(K.stone,K.walk,n2*.5+.2):mix(K.lawn,K.lawn2,sm(.4,.65,n))}
 if(L.inAIR(x,z,1)){const run=L.onRunway(x,z),apron=x>-262&&x<-126&&z>-462&&z<-436,taxi=Math.abs(z+466)<4&&x>-320&&x<-60||Math.abs(z+455)<8&&Math.abs(x+196)<5;c=run?hex(0x57565e):apron||taxi?hex(0x8d8a90):mix(K.lawn,K.lawn2,sm(.4,.65,n));t=run||apron||taxi?4:0}
 if(L.inR(L.DELLS,x,z,2)){let k=1e9;const P=L.KART.pts;for(let q=0;q<P.length;q++)k=Math.min(k,segD(x,z,P[q],P[(q+1)%P.length]));c=k<L.KART.w?hex(0x5c5a63):k<L.KART.w+2.6?mix(K.sand2,K.soil,n2*.5):mix(K.lawn,K.lawn2,sm(.4,.65,n));t=k<L.KART.w?4:0}
 {const e=rd(L.HOOPS.lot,x,z);if(e<1){c=mix(K.lawn,K.lawn2,sm(.4,.65,n));t=0}}
 if(L.inMadison(x,z)&&L.mendD(x,z)>0){c=L.inR(L.TERRACE,x,z,2)||Math.hypot(x-L.CAPITOL.x,z-L.CAPITOL.z)<20?mix(K.stone,K.walk,n2*.5+.3):mix(K.lawn,K.lawn2,sm(.4,.65,n));t=t===4?4:0}
 {const sn=snowy(x,z,y)*(1-sm(1.6,2.2,s));if(sn>0&&!lakeY[i]){c=mix(c,mix(hex(0xe6edf9),hex(0xf8faff),sm(.3,.55,n)),sn);if(sn>.5)t=9}}
 const lv=lakeY[i];if(lv&&y<lv+.5)c=mix(q.d<20?K.quartz2:K.wetsand,K.bed,sm(0,3,lv-y));
 if(y<0)c=mix(K.wetsand,K.bed,sm(0,4,-y));
 {const q=L.RCP.at(x,z);if(q&&q.e>.4&&q.v>.8){const w=q.v<q.R?sm(.8,2.4,q.v):q.v<q.R+q.q.top?1:sm(q.R+q.q.top+3,q.R+q.q.top,q.v);c=mix(c,q.v<q.R?mix(hex(0xd8b48a),hex(0xe9cfa6),sm(.4,.6,noise(x*.9,z*.12))):hex(0xb98a5c),w*sm(.4,.8,q.e))}}
 const shade=.62+.38*Math.pow(ao[i],1.4)*1.0;c=c.map((v,k)=>v*lerp(shade,1,k*.12)*(.965+n2*.07));
 for(let k=0;k<3;k++)col[i*3+k]=clamp(Math.round(c[k]*255),0,255);typ[i]=t});
/* ---------- 9. the map: R sun shadow, G road distance, B dashes on roads, trails elsewhere ---------- */
const MW=2048,MH=Math.round(MW*NZ/NX),MU=(X1-X0)/MW,sh=new Float32Array(MW*MH),G=new Uint8Array(MW*MH),B=new Uint8Array(MW*MH);
for(let j=0;j<MH;j++)for(let i=0;i<MW;i++){const x=X0+(i+.5)*MU,z=Z0+(j+.5)*MU,y0=at(x,z);if(y0<-.5)continue;let m=0;for(let d=1.6;d<230;d*=1.13,d+=.5){const q=at(x+sx*d,z+sz*d)-(y0+.25+sunTan*d);if(q>0){m=1;break}const soft=1+q/(d*.045+.5);if(soft>m)m=soft}sh[j*MW+i]=clamp(m,0,1)}
/* a cone of shade for every tree */
const HT={fir:[13,2.5],oak:[8,3.4],birch:[9,2],street:[7,2.4],rock:[1,.9],quartz:[1.2,1],corn:[2,.8]};
function cone(x,z,height,r){const len=Math.min(height/sunTan,40),ex=-sx*len,ez=-sz*len,R=r+1.5,x0=Math.floor((Math.min(x,x+ex)-R-X0)/MU),x1=Math.ceil((Math.max(x,x+ex)+R-X0)/MU),z0=Math.floor((Math.min(z,z+ez)-R-Z0)/MU),z1=Math.ceil((Math.max(z,z+ez)+R-Z0)/MU);
 for(let j=Math.max(0,z0);j<Math.min(MH,z1);j++)for(let i=Math.max(0,x0);i<Math.min(MW,x1);i++){const qx=X0+(i+.5)*MU-x,qz=Z0+(j+.5)*MU-z,t=clamp((qx*ex+qz*ez)/(len*len),0,1),d=Math.hypot(qx-ex*t,qz-ez*t),w=r*(1-t*.86),v=1-sm(w-.5,w+.5,d);const k=j*MW+i;if(v>sh[k])sh[k]=v}}
for(const t in HT)for(const p of lists[t]||[])cone(p[0],p[1],HT[t][0]*p[2],HT[t][1]*p[2]);
/* buildings and bridges throw long shadows across the streets */
{const B=JSON.parse(fs.readFileSync(out+'/tools/towers.json','utf8'));for(const[x0,x1,z0,z1,top]of B){const cx=(x0+x1)/2,cz=(z0+z1)/2,g=Math.max(0,at(cx,cz)),len=Math.min((top-g)/sunTan,150),ex=-sx*len,ez=-sz*len,a0=Math.floor((Math.min(x0,x0+ex)-X0)/MU),a1=Math.ceil((Math.max(x1,x1+ex)-X0)/MU),b0=Math.floor((Math.min(z0,z0+ez)-Z0)/MU),b1=Math.ceil((Math.max(z1,z1+ez)-Z0)/MU);
  for(let j=Math.max(0,b0);j<Math.min(MH,b1);j++)for(let i=Math.max(0,a0);i<Math.min(MW,a1);i++){const x=X0+(i+.5)*MU,z=Z0+(j+.5)*MU;/* walk toward the sun and see whether we meet the box */let lo=0,hi=len;for(const[p,d,q0,q1]of[[x,sx,x0,x1],[z,sz,z0,z1]]){const u=(q0-p)/d,v=(q1-p)/d;lo=Math.max(lo,Math.min(u,v));hi=Math.min(hi,Math.max(u,v))}if(hi>=lo){const y=Math.max(at(x,z),0);if(y+lo*sunTan<top)sh[j*MW+i]=1}}}}
for(const p of[L.TRACK])for(let k=1;k<p.length;k++){const a=p[k-1],b=p[k],l=Math.hypot(b[0]-a[0],b[1]-a[1]);for(let u=0;u<l;u+=.5){const x=lerp(a[0],b[0],u/l),z=lerp(a[1],b[1],u/l),len=(L.TY-CITYY)/sunTan,cx=x-sx*len,cz=z-sz*len;for(let q=-1.6;q<=1.6;q+=.4)for(let r=-1.6;r<=1.6;r+=.4)if(((q*3+99|0)%3)!==0){const i=Math.round((cx+q-X0)/MU),j=Math.round((cz+r-Z0)/MU);sh[j*MW+i]=Math.max(sh[j*MW+i],.8)}}}
for(const d of L.DECKS){const Ln=Math.hypot(d.b[0]-d.a[0],d.b[1]-d.a[1]);for(let u=0;u<Ln;u+=1){const ra=d.k==='ramp',e=ra?1:Math.min(sm(0,d.ramp,u),sm(0,d.ramp,Ln-u)),yy=ra?lerp(CITYY,L.TY,u/Ln):lerp(CITYY,d.H,e),x=lerp(d.a[0],d.b[0],u/Ln),z=lerp(d.a[1],d.b[1],u/Ln);const g=Math.max(0,at(x,z)),len=(yy-1-g)/sunTan;if(len<1)continue;
  const cx=x-sx*len,cz=z-sz*len;for(let j=-24;j<=24;j++)for(let i=-3;i<=3;i++){const al=d.a[1]===d.b[1]?[i*.4,j*d.hw/24]:[j*d.hw/24,i*.4],a=Math.round((cx+al[0]-X0)/MU),b=Math.round((cz+al[1]-Z0)/MU);if(a>=0&&b>=0&&a<MW&&b<MH)sh[b*MW+a]=1}}}
function stroke(p,R,fn){for(let k=1,acc=0;k<p.length;k++){const a=p[k-1],b=p[k],l=Math.hypot(b[0]-a[0],b[1]-a[1]),x0=Math.max(0,Math.floor((Math.min(a[0],b[0])-R-X0)/MU)),x1=Math.min(MW-1,Math.ceil((Math.max(a[0],b[0])+R-X0)/MU)),z0=Math.max(0,Math.floor((Math.min(a[1],b[1])-R-Z0)/MU)),z1=Math.min(MH-1,Math.ceil((Math.max(a[1],b[1])+R-Z0)/MU));
 for(let j=z0;j<=z1;j++)for(let i=x0;i<=x1;i++){const x=X0+(i+.5)*MU,z=Z0+(j+.5)*MU,t=clamp(((x-a[0])*(b[0]-a[0])+(z-a[1])*(b[1]-a[1]))/(l*l),0,1),d=Math.hypot(x-a[0]-(b[0]-a[0])*t,z-a[1]-(b[1]-a[1])*t);if(d<R)fn(j*MW+i,d,acc+t*l)}acc+=l}}
for(const r of L.ROADS)if(r.st)stroke(r.p,10,(k,d)=>{const v=Math.round((1-d/10)*255);if(v>G[k])G[k]=v});
for(const r of L.ROADS)if(!r.st)stroke(r.p,10,(k,d,u)=>{const v=Math.round((1-d/10)*255);if(v>=G[k]){G[k]=v;if(d<4.7)B[k]=u%9<4.5?255:128}});
for(const t of L.TRAILS)stroke(t.p,5,(k,d)=>{if(G[k]<130){const v=Math.round((1-d/5)*255);if(v>B[k])B[k]=v}});
const png=new PNG({width:MW,height:MH,colorType:2,inputHasAlpha:true});for(let i=0;i<MW*MH;i++){png.data[i*4]=Math.round(sh[i]*255);png.data[i*4+1]=G[i];png.data[i*4+2]=B[i];png.data[i*4+3]=255}
fs.writeFileSync(out+'/map.png',PNG.sync.write(png,{colorType:2,inputHasAlpha:true,deflateLevel:9}));
/* ---------- 10. write ---------- */
const kinds=Object.keys(lists),meta={kinds:kinds.map(k=>[k,lists[k].length])};let tot=0;for(const k of kinds)tot+=lists[k].length;
const hs=new Int16Array(N),lk=new Uint8Array(N);for(let i=0;i<N;i++){hs[i]=clamp(Math.round(h[i]*100),-32000,32000);lk[i]=Math.round(lakeY[i]*10)}
const items=new Int16Array(tot*5);let o=0;for(const k of kinds)for(const p of lists[k]){items[o++]=Math.round(p[0]*50);items[o++]=Math.round(p[1]*50);items[o++]=Math.round(p[2]*1000);items[o++]=Math.round(p[3]*1000);items[o++]=p[4]}
let mj=JSON.stringify(meta);while((mj.length+4)%4)mj+=' ';const hd=Buffer.alloc(4);hd.writeUInt32LE(mj.length);
fs.writeFileSync(out+'/world.bin',Buffer.concat([hd,Buffer.from(mj),Buffer.from(hs.buffer),Buffer.from(items.buffer),Buffer.from(col.buffer),Buffer.from(typ.buffer),Buffer.from(lk.buffer)]));
console.log('items',meta.kinds.map(k=>k.join(' ')).join(', '),'total',tot,'max h',h.reduce((a,b)=>Math.max(a,b)));
/* a picture of it, for checking */
if(process.env.PREVIEW){const q=new PNG({width:MW,height:MH});for(let j=0;j<MH;j++)for(let i=0;i<MW;i++){const x=X0+(i+.5)*MU,z=Z0+(j+.5)*MU,k=clamp(Math.round((x-X0)/CELL),0,NX)+W*clamp(Math.round((z-Z0)/CELL),0,NZ),y=at(x,z),p=(j*MW+i)*4;let c=[col[k*3],col[k*3+1],col[k*3+2]];
  const nx=at(x-1,z)-at(x+1,z),nz=at(x,z-1)-at(x,z+1),l=Math.hypot(nx,2,nz),d=clamp((nx*SUN[0]+2*SUN[1]+nz*SUN[2])/l,0,1)*(1-.6*sh[j*MW+i]);c=c.map((v,q)=>v*(.42+.12*q*.5+.75*d));
  if(G[j*MW+i]>150)c=[86,80,98];else if(B[j*MW+i]>170&&G[j*MW+i]<110)c=[200,150,100];const wl=lakeY[k];if(y<0||wl&&y<wl)c=[70-y*-3,140,170];
  q.data[p]=clamp(c[0],0,255);q.data[p+1]=clamp(c[1],0,255);q.data[p+2]=clamp(c[2],0,255);q.data[p+3]=255}
 fs.writeFileSync(process.env.PREVIEW,PNG.sync.write(q))}
