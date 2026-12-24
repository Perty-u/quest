/* Builds world.bin and map.png from layout.js.  node tools/bake.mjs   (needs: npm i pngjs) */
import fs from 'fs';import path from 'path';import {createRequire} from 'module';import * as L from '../layout.js';
const require=createRequire(process.env.NODE_LIBS?process.env.NODE_LIBS+'/':import.meta.url);const{PNG}=require('pngjs');
const{X0,Z0,CELL,NX,NZ,X1,Z1,SUN,FLOOR,clamp,lerp,sm,noise,fbm,rng,segD}=L;
const out=path.dirname(new URL(import.meta.url).pathname)+'/..';
const W=NX+1,H=NZ+1,N=W*H,h=new Float32Array(N),px=i=>X0+(i%W)*CELL,pz=i=>Z0+((i/W)|0)*CELL;
const each=f=>{for(let i=0;i<N;i++)f(i,px(i),pz(i))};
const PK=.965,PN=1-Math.sqrt(1-PK*PK),prof=u=>(1-Math.sqrt(1-u*u*PK*PK))/PN;
const ridge=(x,z)=>1-Math.abs(noise(x,z)*2-1);
const wat=new Float32Array(N),sea=new Float32Array(N),gl=new Float32Array(N),rD=new Float32Array(N);
each((i,x,z)=>{wat[i]=L.waterSd0(x,z);sea[i]=L.seaSd(x,z);gl[i]=L.gladeD(x,z)});
function dry(x,z){let y=FLOOR+(fbm(x*.02,z*.02)-.45)*2.4;y=Math.max(y,1.9);
 /* spoil piles: long tips with gullies washed down their sides */
 {let m=0;for(const[qx,qz,r,H]of L.PILES){const dx=x-qx,dz=z-qz,D=Math.hypot(dx,dz);if(D>r*1.3)continue;const d=D/r*(.86+.30*noise(x*.05+qx,z*.05+qz)),t=1-d;if(t<=0)continue;const a=Math.atan2(dz,dx);let v=H*Math.pow(sm(0,.96,t),.92);v*=1+.16*(ridge(a*2.6+qx*.1,D*.03)-.55)*sm(0,.4,t)*sm(1,.6,t);m=Math.pow(m**3+v**3,1/3)}y+=m}
 {const t=L.TRASH,d=Math.hypot(x-t.x,(z-t.z)*1.04)/t.r*(.94+.12*noise(x*.05,z*.05));if(d<1)y=Math.max(y,3+(t.h-3)*Math.pow(sm(1,.10,d),.9))}
 /* the launch pad stands on a mound */
 {const r=L.ROCKET,d=Math.max(Math.abs(x-r.x+4),Math.abs(z-r.z))+(Math.hypot(x-r.x,z-r.z)-Math.max(Math.abs(x-r.x),Math.abs(z-r.z)))*.5;if(d<34)y=Math.max(y,lerp(7,y,sm(17,33,d)))}
 return y}
function height(i,x,z){let y=dry(x,z);
 /* dunes behind the beaches */
 {const s=-sea[i];if(s>9&&s<30&&(x<-436||x>482&&z<190&&z>-392&&Math.abs(z+196)>50))y+=2.0*sm(9,14,s)*sm(30,20,s)*(.35+.9*noise(x*.09,z*.06))}
 const md=L.mudD(x,z);if(md<10){let q=2.6+(fbm(x*.07,z*.07)-.45)*1.7;
  for(const[cx,cz,R,a]of L.PITS){const dx=x-cx,dz=z-cz,u=(dx*Math.cos(a)+dz*Math.sin(a))/R,v=(-dx*Math.sin(a)+dz*Math.cos(a))/(R*.62),e=Math.hypot(u,v)*(.9+.2*noise(x*.15,z*.15));if(e<1.35)q=e<1?lerp(.32,q+.7,sm(.45,1,e)):q+.7*sm(1.35,1,e)}
  for(const[cx,cz,a,l,w,H]of L.JUMPS){const dx=x-cx,dz=z-cz,u=Math.abs(dx*Math.cos(a)+dz*Math.sin(a))/l,v=Math.abs(-dx*Math.sin(a)+dz*Math.cos(a))/w;if(u<1&&v<1.35)q=Math.max(q,2.6+H*sm(1,.30,u)*sm(1.35,.8,v))}
  {const c=L.CRUSH,dx=Math.abs(x-c.x),dz=Math.abs(z-c.z);if(dx<c.n*1.35&&dz<4)q=Math.max(q,2.7+1.5*sm(4,2.4,dz)*sm(c.n*1.35,c.n*1.35-2,dx))}
  y=lerp(y,q,sm(10,-3,md))}
 /* the speedway: flat inside, banked like a saucer, with a grass bank behind the wall */
 {const S=L.SPEED,u=L.speedU(x,z);if(u<S.w+20&&u>-34){const g=z>S.z?1-sm(11,5,Math.abs(x-350)):1,b=S.bank*Math.pow(clamp(u/S.w,0,1),1.7)*g;y=u<=S.w+2?3+b:lerp(3+S.bank*g,y,sm(S.w+2,S.w+18,u));if(u<-26)y=lerp(y,3,.5)}}
 for(const[bx,bz,R,D,fl,gate,sn,gate2]of L.BOWLS){const d=Math.hypot(x-bx,z-bz);if(d>R+24)continue;const lip=fl+D;
  if(d<R)y=fl+D*prof(clamp((d-R*.34)/(R*.66),0,1));else y=lerp(lip,Math.min(y,lip),sm(2.5,16,d-R));
  for(const q of[gate,gate2]){const gx=-Math.sin(q),gz=-Math.cos(q),u=(x-bx)*gx+(z-bz)*gz,v=Math.abs((x-bx)*gz-(z-bz)*gx);if(u>R*.3&&v<9.5)y=lerp(Math.min(y,fl+Math.max(0,u-R)*.10),y,sm(4.8,9.5,v))}}
 if(L.kivaD(x,z)<8)y=lerp(2.4+(noise(x*.09,z*.09)-.5)*.7,y,sm(-2,8,L.kivaD(x,z)));
 if(L.parkD(x,z)<10)y=lerp(3,y,sm(0,10,L.parkD(x,z)));
 for(const q of[L.TARGET,L.TARGET2,L.TARGET3]){const d=Math.hypot(x-q.x,z-q.z);if(d<22)y=lerp(y,3,sm(22,8,d))}
 return y}
each((i,x,z)=>h[i]=height(i,x,z));
const at=(x,z)=>{const u=clamp((x-X0)/CELL,0,NX-.001),v=clamp((z-Z0)/CELL,0,NZ-.001),i=u|0,j=v|0,f=u-i,g=v-j,a=j*W+i;return f+g<1?h[a]+(h[a+1]-h[a])*f+(h[a+W]-h[a])*g:h[a+W+1]+(h[a+W]-h[a+W+1])*(1-f)+(h[a+1]-h[a+W+1])*(1-g)};
/* roads are graded to the height each one wants */
each((i,x,z)=>{const[d,rh]=L.roadAt(x,z,26);rD[i]=d;if(d>=26||L.speedU(x,z)<14&&L.speedU(x,z)>0&&Math.abs(x-350)>9)return;const D=h[i]-rh,w=5+clamp(Math.abs(D)*.72,5,20);h[i]=lerp(rh,h[i],sm(5.2,w,d))});
/* ---- water, and the wet country ---- */
each((i,x,z)=>{const w=wat[i],s=sea[i];let y=h[i];
 if(w<0){const lk=L.lakesSd(x,z),rv=Math.min(L.runSd(x,z),L.hillsSd(x,z));if(s>0&&s>=-Math.min(lk,rv)-.01)y=-(.12+Math.min(s,34)*.075+clamp(s-34,0,60)*.075);else y=Math.max(w*.62,-4.4)-.15}
 else{const bch=(x<-436||x>486)&&-s===w,k=bch?20:9;y=Math.min(y,lerp(.32,Math.max(y,1.2),sm(0,k,w)))}
 /* the Everglades: a sheet of water a hand deep, with channels and hammocks */
 const g=gl[i];if(g<9){const c=L.chanD(x,z),hm=L.hammD(x,z);let q=-.34+(noise(x*.11,z*.11)-.5)*.34;q=lerp(-1.5,q,sm(2.5,6.5,c));if(hm<3)q=lerp(q,1.5+.9*noise(x*.2,z*.2),sm(3,-2.5,hm));if(w>-1||y>-1)y=lerp(q,y,sm(-5,8,g))}
 const e=Math.min(x-X0,X1-x,z-Z0,Z1-z);if(e<30)y=Math.min(y,lerp(-7.6,y,sm(2,30,e)));h[i]=y});
/* trails take a smoothed line of their own, and lean into the bends */
const trD=new Float32Array(N).fill(99);
{const stamp=[];for(const t of L.TRAILS){const p=t.p,n=p.length,H0=p.map(q=>at(q[0],q[1]));let P=H0.slice();for(let k=0;k<(t.flow?26:18);k++){const c=P.slice();for(let i=0;i<n;i++)P[i]=(c[Math.max(0,i-1)]+c[i]*2+c[Math.min(n-1,i+1)])/4}
  for(let i=1;i<n;i++){const a=p[i-1],b=p[i],q=p[Math.max(0,i-3)],s=p[Math.min(n-1,i+2)],t0=Math.atan2(a[1]-q[1],a[0]-q[0]),t1=Math.atan2(s[1]-b[1],s[0]-b[0]),bend=Math.atan2(Math.sin(t1-t0),Math.cos(t1-t0));stamp.push([a,b,P[i-1],P[i],t.flow?clamp(bend*1.5,-1.7,1.7):clamp(bend*.7,-.8,.8),t.flow?1:0])}}
 const acc=new Float32Array(N).fill(99),val=new Float32Array(N),brm=new Float32Array(N);
 for(const[a,b,ha,hb,bend]of stamp){const R=8.5,i0=clamp(((Math.min(a[0],b[0])-R-X0)/CELL)|0,0,NX),i1=clamp(((Math.max(a[0],b[0])+R-X0)/CELL)|0,0,NX),j0=clamp(((Math.min(a[1],b[1])-R-Z0)/CELL)|0,0,NZ),j1=clamp(((Math.max(a[1],b[1])+R-Z0)/CELL)|0,0,NZ),dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz)||1;
  for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){const q=j*W+i,x=X0+i*CELL-a[0],z=Z0+j*CELL-a[1],t=clamp((x*dx+z*dz)/(l*l),0,1),ex=x-dx*t,ez=z-dz*t,d=Math.hypot(ex,ez);if(d<acc[q]){acc[q]=d;val[q]=lerp(ha,hb,t);const side=(dx*ez-dz*ex)/l;brm[q]=side*bend<0?Math.abs(bend)*Math.min(1.8,Math.max(0,d-.6)*.62):0}}}
 each((i,x,z)=>{trD[i]=acc[i];if(acc[i]>=8.4||wat[i]<3.5||L.waveD(x,z)<2||L.bowlD(x,z)<1.5||rD[i]<6||h[i]<.4)return;const D=Math.abs(h[i]-val[i]);const k=sm(2.6,4+Math.min(4.4,D*.9),acc[i]);h[i]=lerp(val[i]+brm[i],h[i]+brm[i]*(1-sm(4.5,7.5,acc[i])),k)})}
/* wave rocks and humps */
function wfl(qx,qz,R){const k=qx+','+qz;wfl.m=wfl.m||new Map();if(!wfl.m.has(k)){let s=0;for(let a=0;a<12;a++)s+=at(qx+Math.cos(a*.5236)*(R+4),qz+Math.sin(a*.5236)*(R+4));wfl.m.set(k,Math.max(1.5,s/12))}return wfl.m.get(k)}
for(const[qx,qz,R]of L.WAVES)wfl(qx,qz,R);
each((i,x,z)=>{let y=h[i];for(const[qx,qz,R,Hh]of L.WAVES){const d=Math.hypot(x-qx,z-qz);if(d>R+7)continue;const fl=wfl(qx,qz,R);y=lerp(y,Math.min(y,fl),sm(R+7,R,d));if(d<R){const u=clamp((R-d)/(R*.72),0,1);y=fl+Hh*prof(u)+sm(R*.3,0,d)*.6}}
 for(const[qx,qz,R,Hh]of L.HUMPS){const d=Math.hypot(x-qx,z-qz)/R;if(d<1)y+=Hh*Math.pow(1-d*d,1.5)}h[i]=y});
/* bridge feet and piers level */
each((i,x,z)=>{for(const d of L.DECKS)for(const e of d.k==='pier'?[d.a]:[d.a,d.b]){const q=Math.hypot(x-e[0],z-e[1]),f=d.k==='pier'?1.2:FLOOR,r=d.k==='road'?13:10;if(q<r&&h[i]<f+4)h[i]=wat[i]>.5||d.k==='road'&&q<8?lerp(f,h[i],sm(5.5,r,q)):h[i]}});
const each2=(cx,cz,R,f)=>{for(let j=clamp(((cz-R-Z0)/CELL)|0,0,NZ);j<=clamp(((cz+R-Z0)/CELL)|0,0,NZ);j++)for(let i=clamp(((cx-R-X0)/CELL)|0,0,NX);i<=clamp(((cx+R-X0)/CELL)|0,0,NX);i++)f(j*W+i,X0+i*CELL,Z0+j*CELL)};
for(const[cx,cz,w,d]of L.BUILD)each2(cx,cz,Math.max(w,d)*.5+7,(i,x,z)=>{const q=Math.max(Math.abs(x-cx)-w/2,Math.abs(z-cz)-d/2);if(q<6&&rD[i]>6&&wat[i]>1)h[i]=lerp(2.6,h[i],sm(1.5,6,q))});
for(const p of L.PADS)each2(p.x,p.z,14,(i,x,z)=>{const q=Math.hypot(x-p.x,z-p.z);if(q<12&&wat[i]>0)h[i]=lerp(2.4,h[i],sm(6,12,q))});
each((i,x,z)=>{h[i]=L.RCP.on(x,z,h[i])});
/* dry land never dips under the sea, except the glades */
each((i,x,z)=>{if(wat[i]>1.5&&gl[i]>4&&h[i]<.4)h[i]=.4});
/* ---------- light: soft occlusion ---------- */
const slope=(x,z)=>Math.hypot(at(x+1.3,z)-at(x-1.3,z),at(x,z+1.3)-at(x,z-1.3))/2.6;
const ao=new Float32Array(N);each((i,x,z)=>{let o=0;for(let a=0;a<12;a++){let m=0;for(const r of[4,9,18,34])m=Math.max(m,(at(x+Math.cos(a*.5236)*r,z+Math.sin(a*.5236)*r)-h[i])/r);o+=Math.atan(m)/1.571}ao[i]=1-o/12});
const SL=Math.hypot(SUN[0],SUN[2]),sunTan=SUN[1]/SL,sx=SUN[0]/SL,sz=SUN[2]/SL;
/* ---------- what grows and lies where ---------- */
const ix=(x,z)=>clamp(Math.round((x-X0)/CELL),0,NX)+W*clamp(Math.round((z-Z0)/CELL),0,NZ);
const deckD=(x,z)=>{let d=99;for(const k of L.DECKS)d=Math.min(d,segD(x,z,k.a,k.b)-k.hw);return d};
const coastD=(x,z)=>{let d=99;for(const c of L.COASTERS)for(let i=0;i<c.N;i+=2){const p=c.P[i];if(p[1]<16)d=Math.min(d,Math.hypot(p[0]-x,p[2]-z))}return d};
const clear=(x,z,m)=>{const i=ix(x,z);return L.RCP.D(x,z)<2||rD[i]<m+3.4||trD[i]<m||deckD(x,z)<m+1.5||L.waveD(x,z)<4||L.humpD(x,z)<3||L.bowlD(x,z)<4||L.mudD(x,z)<3||L.speedU(x,z)<L.SPEED.w+4||L.SPOTS.some(s=>Math.hypot(x-s.x,z-s.z)<7)||L.PADS.some(s=>Math.hypot(x-s.x,z-s.z)<11)||[L.TARGET,L.TARGET2,L.TARGET3].some(s=>Math.hypot(x-s.x,z-s.z)<12)||Math.hypot(x-L.CAMP.x,z-L.CAMP.z)<9||L.kivaD(x,z)<0||Math.hypot(x-L.ROCKET.x,z-L.ROCKET.z)<34||L.BUILD.some(c=>Math.abs(x-c[0])<c[2]/2+2.2&&Math.abs(z-c[1])<c[3]/2+2.2)||x>8&&x<202&&z<-72&&z>-222&&coastD(x,z)<4};
const lists={};const put=(t,x,z,s,r,c=0)=>{(lists[t]=lists[t]||[]).push([x,z,s,r,c])};const R=rng(77);
/* how built up it is */
const town=(x,z)=>Math.max(sm(70,40,Math.hypot((x+36)*.8,z+92)),sm(60,30,Math.hypot((x-440)*.7,(z-255)*.6)),sm(46,24,Math.hypot(x+282,z-4)),sm(8,-4,L.boxD(x,z,488,534,190,362)),sm(6,-4,L.parkD(x,z)));
/* the orange groves, in rows */
for(let x=224;x<336;x+=6.4)for(let z=-206;z<-84;z+=6.4){if(L.boxD(x,z,222,338,-208,-82)>0||clear(x,z,3.6)||wat[ix(x,z)]<6||noise(x*.03,z*.03)<.28)continue;put('citrus',x,z,.92+R()*.2,R())}
/* royal palms in rows: the strip, the causeways, the park gate, the speedway drive */
const row=(x,z,s=1)=>{if(wat[ix(x,z)]>3&&!L.BUILD.some(c=>Math.abs(x-c[0])<c[2]/2+1.4&&Math.abs(z-c[1])<c[3]/2+1.4)&&!L.PADS.some(p=>Math.hypot(x-p.x,z-p.z)<9)&&rD[ix(x,z)]>5.6)put('palm',x,z,s*(.95+R()*.25),R())};
for(let z=208;z<345;z+=9){row(512.6,z,1.1);row(500,z+4,.9)}for(let z=-220;z<16;z+=13){row(-431,z,1);row(-416,z+6,.9)}for(let x=20;x<200;x+=12)row(x,-69,1.15);for(let z=-120;z<120;z+=14){row(482,z,1);}for(let x=60;x<210;x+=15)row(x,-54,1);for(let x=-52;x<0;x+=9)row(x,-32,1);for(let z=-130;z<-60;z+=10){row(-60,z,1);row(-42,z+5,.9)}for(let z=-90;z<20;z+=11)row(-298,z,1);
{const st=4.6;for(let a=X0+7;a<X1-7;a+=st)for(let b=Z0+7;b<Z1-7;b+=st){const x=a+(R()-.5)*st*.95,z=b+(R()-.5)*st*.95,y=at(x,z),q=R(),i=ix(x,z),w=wat[i],g=gl[i];
  /* the river of grass */
  if(g<6){const hm=L.hammD(x,z),c=L.chanD(x,z);if(trD[i]<4||rD[i]<7)continue;if(hm<-1){if(q<.42)put(q<.15?'cypress':q<.32?'palm':'oak',x,z,.7+R()*.4,R());else if(q<.6)put('palmetto',x,z,.8+R()*.6,R())}else if(hm<3){if(q<.16)put('cypress',x,z,.6+R()*.5,R())}else if(z>316&&q<.20&&c>7)put('mangrove',x,z,.8+R()*.5,R());continue}
  if(w<1&&!L.ISLES.some(k=>Math.hypot(x-k[0],z-k[1])<k[2]+3))continue;
  /* mangroves hem the quiet shores */
  const quiet=!(x<-436||x>486)&&!(z<-380);if(w<6&&quiet&&sea[i]>-9&&!clear(x,z,3)&&town(x,z)<.3&&deckD(x,z)>9){if(q<.55&&y>-.6)put('mangrove',x,z,.7+R()*.5,R());continue}
  if(y<1||w<2)continue;const s=slope(x,z);if(s>1.1||clear(x,z,3))continue;const n=fbm(x*.026+4,z*.026),sc=.75+R()*.55,ph=L.phosD(x,z),tw=town(x,z);
  if(L.boxD(x,z,222,338,-208,-82)<0)continue;
  if(L.parkD(x,z)<4){if(q<.05)put('palm',x,z,.9+R()*.3,R());else if(q<.10)put('hib',x,z,.9+R()*.5,R());continue}
  if(tw>.4){if(q<.045)put('palm',x,z,.85+R()*.35,R());else if(q<.075)put('hib',x,z,.8+R()*.5,R());else if(q<.095)put('oak',x,z,.7+R()*.3,R());continue}
  if(x<-436||x>484||L.KEYS.some(k=>Math.hypot(x-k[0],z-k[1])<34)){/* beach country */if(w>8&&q<.20)put('oats',x,z,.8+R()*.6,R());else if(w>12&&q<.245)put('palm',x,z,.8+R()*.45,R());else if(w>12&&q<.29)put('palmetto',x,z,.7+R()*.5,R());continue}
  if(ph<4){if(q<.05)put('pine',x,z,.6+R()*.35,R());else if(q<.12)put('palmetto',x,z,.6+R()*.6,R());else if(q<.16)put('oats',x,z,.8+R()*.5,R());continue}
  if(Math.hypot(x-L.TRASH.x,z-L.TRASH.z)<L.TRASH.r)continue;
  /* springs country: oaks hung with moss. Everywhere else: tall pines over palmetto */
  const wet=z<-270&&x<40,f=lerp(.10,.62,sm(.40,.60,n));if(wet&&q<f*.34)put('oak',x,z,.8+R()*.45,R());else if(q<f*.52)put('pine',x,z,sc,R());else if(q<f*.52+.13)put('palmetto',x,z,.7+R()*.7,R());else if(q<f*.52+.155)put('palm',x,z,.7+R()*.5,R());else if(q>.992)put('hib',x,z,.8,R())}}
/* sawgrass, thick and everywhere but the channels */
{const st=2.6;for(let a=L.GLADE.x0-10;a<L.GLADE.x1+10;a+=st)for(let b=L.GLADE.z0-10;b<L.GLADE.z1+10;b+=st){const x=a+(R()-.5)*st*.9,z=b+(R()-.5)*st*.9,i=ix(x,z);if(gl[i]>3||L.chanD(x,z)<5.2||L.hammD(x,z)<1||trD[i]<4||rD[i]<7||at(x,z)<-.7||noise(x*.045,z*.045)<.17)continue;put('saw',x,z,.75+R()*.55,R())}}
for(let k=0;k<9000;k++){const x=X0+8+R()*(X1-X0-16),z=Z0+8+R()*(Z1-Z0-16),y=at(x,z),i=ix(x,z);if(y<-1.2||clear(x,z,2.8)||gl[i]<8)continue;if(wat[i]<3&&wat[i]>-3&&!(x<-436||x>486)&&R()<.07||L.phosD(x,z)<0&&R()<.03)put('rock',x,z,.4+R()*R()*1.1,R())}
/* ---------- colour ---------- */
const hex=c=>[(c>>16&255)/255,(c>>8&255)/255,(c&255)/255],mix=(a,b,t)=>[lerp(a[0],b[0],t),lerp(a[1],b[1],t),lerp(a[2],b[2],t)];
const K=Object.fromEntries(Object.entries({gr:0x86b84e,gr2:0xa9cc5e,gr3:0x6ba04a,pine:0x9fa75c,pine2:0xb7a870,sand:0xfff0cd,sand2:0xf6dfae,wet:0xd8bd8e,bed:0xd9e6c0,grassbed:0x7fae86,weed:0x5f9a78,peat:0x6d6a3e,peat2:0x8a8a4a,clay:0xe8c9a0,clay2:0xd9a878,clay3:0xf4e2c4,mud:0x7a4e30,mud2:0x9a6a42,walk:0xf0dfcc,walk2:0xe6cfc4,conc:0xd6d2d4,conc2:0xc4c0c8,lawn:0x78bf52,track:0x5a5664,track2:0x676272}).map(([k,v])=>[k,hex(v)]));
const col=new Uint8Array(N*3),typ=new Uint8Array(N),lk=new Uint8Array(N);
each((i,x,z)=>{const y=h[i],s=slope(x,z),n=fbm(x*.055,z*.055),n2=noise(x*.23,z*.23),nb=fbm(x*.021+9,z*.021),w=wat[i];let t=0,g=.9;
 let c=mix(K.gr,K.gr2,sm(.38,.62,n));c=mix(c,mix(K.pine2,K.pine,n2),sm(.44,.60,nb)*.7);
 const tw=town(x,z);if(tw>.05){c=mix(c,K.lawn,tw*.6);const bz=L.BUILD.some(b=>b[6]!=='h'&&Math.abs(x-b[0])<b[2]/2+4&&Math.abs(z-b[1])<b[3]/2+4);if(bz&&w>2){c=mix(K.walk,K.walk2,n2*.6);t=4;g=0}}
 if(L.boxD(x,z,222,338,-208,-82)<0){c=mix(c,K.clay2,.35*sm(.4,.6,Math.abs((x-224)/6.4%1-.5)*2))}
 /* the mine: white sand and orange clay in bands */
 {const d=L.phosD(x,z);if(d<8){const k=sm(8,-6,d+(n-.5)*14+(noise(x*.03,z*.03)-.4)*22),q=mix(mix(K.clay,K.clay3,sm(.4,.6,noise(x*.05+3,z*.05+y*.09))),K.clay2,sm(.55,.75,Math.sin(y*.8+n*5)*.5+.5)*.6);c=mix(c,mix(q,K.gr3,sm(.56,.66,nb)*sm(.8,.3,s)*.75),k);g*=1-k*.7;if(k>.6)t=s>.75?3:8}}
 {const d=Math.hypot(x-L.TRASH.x,z-L.TRASH.z);if(d<L.TRASH.r+4)c=mix(c,mix(K.gr,K.gr2,sm(.4,.6,Math.sin(y*.55)*.5+.5)),sm(L.TRASH.r+4,L.TRASH.r-6,d))}
 if(L.parkD(x,z)<0){const p=sm(.47,.53,noise(x*.045+7,z*.045));c=mix(mix(K.walk,K.walk2,n2*.5),K.lawn,p);t=p<.5?4:0;g=p}
 {const d=L.mudD(x,z);if(d<4){c=mix(c,mix(K.mud,K.mud2,sm(.35,.65,n2*.5+n*.5)),sm(4,-3,d));if(y<.75)c=mix(c,hex(0x4f3322),.75);g*=sm(-3,4,d);if(d<0)t=8}}
 {const u=L.speedU(x,z),S=L.SPEED;if(u>-1&&u<S.w+1.5){c=mix(K.track,K.track2,n2);if(u>S.w-.6)c=hex(0xfbf4ea);else if(Math.abs(u-.8)<1.2)c=mix(c,hex(0xffcf3a),.8);t=5;g=0}else if(u<=-1&&u>-34)c=mix(K.lawn,K.gr2,sm(.4,.6,Math.sin((x+z)*.35)*.5+.5))}
 {const d=Math.max(Math.abs(x-L.ROCKET.x+4),Math.abs(z-L.ROCKET.z));if(d<19){c=mix(K.conc,K.conc2,n2);t=4;g=0}}
 /* beaches: white on the Gulf, gold on the Atlantic */
 const bch=x<-436||x>484||L.KEYS.some(k=>Math.hypot((x-k[0])*.62,z-k[1])<k[2]+3),bw=bch?(x<-436||x>484?lerp(17,26,n):8):3.5;
 if(w<bw+5&&gl[i]>6){const k=1-sm(bw-3,bw+5,w+(n2-.5)*3);c=mix(c,y<.55?K.wet:mix(K.sand,K.sand2,(x>300?.55:.12)+n2*.35),k);g*=1-k;if(k>.5)t=1}
 if(L.kivaD(x,z)<3){c=mix(c,mix(K.sand,K.sand2,n2*.5),sm(3,-1,L.kivaD(x,z)));t=1;g=0}
 if(w<0){const dd=-y,clr=L.LAKES.some(o=>o.clear&&L.lakeD(x,z,o)<2)||L.runSd(x,z)<2;c=mix(mix(K.sand,K.wet,.12),K.bed,sm(.6,3.4,dd));/* turtle grass in patches */if(!clr&&s<.6)c=mix(c,K.weed,sm(.54,.62,fbm(x*.03+3,z*.03))*.65);if(clr)c=mix(hex(0xf4f0d8),hex(0x9fdcd4),sm(1,4,dd));g=0;t=1}
 /* the glades: peat and periphyton under the grass */
 {const d=gl[i];if(d<7){const hm=L.hammD(x,z),k=sm(7,-2,d);c=mix(c,hm<1?mix(K.gr3,K.gr,n2):mix(K.peat,K.peat2,n2),k);if(L.chanD(x,z)<4)c=mix(c,hex(0x4e5a3e),.7*k);g=lerp(g,hm<1?1:.2,k);t=0}}
 for(const[qx,qz,Rr]of L.WAVES){const d=Math.hypot(x-qx,z-qz);if(d<Rr){const q=mix(K.clay3,K.clay2,sm(0,.6,Math.sin(y*1.9+noise(x*.12,z*.12)*3)));c=mix(c,q,sm(Rr,Rr-2.5,d));g*=sm(Rr-3,Rr,d);if(d<Rr-1.2)t=7}}
 for(const b of L.BOWLS){const d=Math.hypot(x-b[0],z-b[1])-b[2];if(d<3){const a=Math.atan2(z-b[1],x-b[0]),q=[0xf46aa0,0x35c4c4,0xffcf3a,0x8a6ad8][((a+3.1416)/6.2832*8|0)%4];c=mix(c,d>-1.2&&d<1?hex(0x35c4c4):mix(mix(K.conc,K.conc2,n2),hex(q),sm(.58,.62,noise(x*.14+b[0],z*.14))*.55),sm(3,1,d));g*=sm(1,3,d);t=5}}
 for(const[qx,qz,Rr]of L.HUMPS){const d=Math.hypot(x-qx,z-qz)/Rr;if(d<1.05){c=mix(c,mix(K.sand2,K.clay,.4),sm(1.05,.55,d)*.8);g*=sm(.7,1.05,d)}}
 if(s>1.15&&t!==5&&t!==7&&w>0)t=3;
 {const q=L.RCP.at(x,z);if(q&&q.e>.4&&q.v>.8){const v=q.v<q.R?sm(.8,2.4,q.v):q.v<q.R+q.q.top?1:sm(q.R+q.q.top+3,q.R+q.q.top,q.v);c=mix(c,q.v<q.R?mix(hex(0xf0c8a0),hex(0xfbdfbc),sm(.4,.6,noise(x*.9,z*.12))):hex(0xe5574a),v*sm(.4,.8,q.e))}}
 const shade=.60+.40*Math.pow(ao[i],1.4);c=c.map((v,k)=>v*lerp(shade,1,.14-.05*k)*(.965+n2*.07));
 for(let k=0;k<3;k++)col[i*3+k]=clamp(Math.round(c[k]*255),0,255);typ[i]=t;lk[i]=Math.round(clamp(g,0,1)*100)});
/* ---------- the map texture: R sun shadow, G road distance, B dashes on roads, trails elsewhere ---------- */
const MW=2048,MH=Math.round(MW*NZ/NX),MU=(X1-X0)/MW,sh=new Float32Array(MW*MH),G=new Uint8Array(MW*MH),B=new Uint8Array(MW*MH);
for(let j=0;j<MH;j++)for(let i=0;i<MW;i++){const x=X0+(i+.5)*MU,z=Z0+(j+.5)*MU,y0=at(x,z);if(y0<-.7)continue;let m=0;for(let d=1.3;d<90;d*=1.13,d+=.4){const q=at(x+sx*d,z+sz*d)-(y0+.3+sunTan*d);if(q>0){m=1;break}const soft=1+q/(d*.045+.5);if(soft>m)m=soft}sh[j*MW+i]=clamp(m,0,1)}
const HT={pine:[12,1.7],palm:[8,1.9],oak:[7,3.6],cypress:[10,1.6],mangrove:[2.4,1.9],palmetto:[.9,.9],citrus:[2.8,1.7],hib:[1.3,1],rock:[.8,.8]};
function cone(x,z,height,r,blunt){const len=Math.min(height/sunTan,46),ex=-sx*len,ez=-sz*len,R=r+1.5,x0=Math.floor((Math.min(x,x+ex)-R-X0)/MU),x1=Math.ceil((Math.max(x,x+ex)+R-X0)/MU),z0=Math.floor((Math.min(z,z+ez)-R-Z0)/MU),z1=Math.ceil((Math.max(z,z+ez)+R-Z0)/MU);
 for(let j=Math.max(0,z0);j<Math.min(MH,z1);j++)for(let i=Math.max(0,x0);i<Math.min(MW,x1);i++){const qx=X0+(i+.5)*MU-x,qz=Z0+(j+.5)*MU-z,t=clamp((qx*ex+qz*ez)/(len*len),0,1),d=Math.hypot(qx-ex*t,qz-ez*t),w=r*(blunt?1:1-t*.86),v=(1-sm(w-.5,w+.5,d))*.92;const k=j*MW+i;if(v>sh[k])sh[k]=v}}
/* a tree with a bare trunk throws a round shadow a little way off */
function blob(x,z,height,r){const l=height/sunTan,cx=x-sx*l,cz=z-sz*l,x0=Math.floor((cx-r-1-X0)/MU),x1=Math.ceil((cx+r+1-X0)/MU),z0=Math.floor((cz-r-1-Z0)/MU),z1=Math.ceil((cz+r+1-Z0)/MU);for(let j=Math.max(0,z0);j<Math.min(MH,z1);j++)for(let i=Math.max(0,x0);i<Math.min(MW,x1);i++){const qx=X0+(i+.5)*MU-cx,qz=Z0+(j+.5)*MU-cz,a=Math.atan2(qz,qx),d=Math.hypot(qx,qz),v=(1-sm(r*(.72+.28*Math.cos(a*7))-.4,r*(.72+.28*Math.cos(a*7))+.4,d))*.9,k=j*MW+i;if(v>sh[k])sh[k]=v}cone(x,z,height,.22,1)}
for(const t in HT)for(const p of lists[t]||[])t==='palm'||t==='pine'?blob(p[0],p[1],HT[t][0]*p[2],HT[t][1]*p[2]*1.2):cone(p[0],p[1],HT[t][0]*p[2],HT[t][1]*p[2],1);
for(const c of L.BUILD)cone(c[0],c[1],c[4]+1,Math.min(c[2],c[3])*.55,1);
for(const c of L.COASTERS)for(let i=0;i<c.N;i++){const p=c.P[i];cone(p[0]-sx*p[1]/sunTan,p[2]-sz*p[1]/sunTan,.6,1.0,1)}
for(const d of L.DECKS){const Ld=Math.hypot(d.b[0]-d.a[0],d.b[1]-d.a[1]);for(let q=0;q<=60;q++){const u=q/60,y=d.H*Math.min(sm(0,d.ramp,u*Ld),d.k==='pier'?1:sm(0,d.ramp,Ld-u*Ld)),l=Math.max(0,y-1)/sunTan;cone(lerp(d.a[0],d.b[0],u)-sx*l,lerp(d.a[1],d.b[1],u)-sz*l,1,d.hw*.8,1)}}
function stroke(p,R,fn){for(let k=1,acc=0;k<p.length;k++){const a=p[k-1],b=p[k],l=Math.hypot(b[0]-a[0],b[1]-a[1])||1e-3,x0=Math.max(0,Math.floor((Math.min(a[0],b[0])-R-X0)/MU)),x1=Math.min(MW-1,Math.ceil((Math.max(a[0],b[0])+R-X0)/MU)),z0=Math.max(0,Math.floor((Math.min(a[1],b[1])-R-Z0)/MU)),z1=Math.min(MH-1,Math.ceil((Math.max(a[1],b[1])+R-Z0)/MU));
 for(let j=z0;j<=z1;j++)for(let i=x0;i<=x1;i++){const x=X0+(i+.5)*MU,z=Z0+(j+.5)*MU,t=clamp(((x-a[0])*(b[0]-a[0])+(z-a[1])*(b[1]-a[1]))/(l*l),0,1),d=Math.hypot(x-a[0]-(b[0]-a[0])*t,z-a[1]-(b[1]-a[1])*t);if(d<R)fn(j*MW+i,d,acc+t*l)}acc+=l}}
for(const r of L.ROADS)stroke(r.p,10,(k,d,u)=>{const v=Math.round((1-d/10)*255);if(v>=G[k]){G[k]=v;if(d<4.7)B[k]=u%9<4.5?255:128}});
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
if(process.env.PREVIEW){const q=new PNG({width:MW,height:MH}),TC={pine:[60,104,66],palm:[70,150,80],oak:[80,110,60],cypress:[120,130,100],mangrove:[50,110,70],palmetto:[120,150,80],citrus:[40,120,50],hib:[240,80,150],oats:[210,200,120],saw:[170,180,80],rock:[150,150,160]};for(let j=0;j<MH;j++)for(let i=0;i<MW;i++){const x=X0+(i+.5)*MU,z=Z0+(j+.5)*MU,k=ix(x,z),y=at(x,z),p=(j*MW+i)*4;let c=[col[k*3],col[k*3+1],col[k*3+2]];
  const nx=at(x-1,z)-at(x+1,z),nz=at(x,z-1)-at(x,z+1),l=Math.hypot(nx,2,nz),d=clamp((nx*SUN[0]+2*SUN[1]+nz*SUN[2])/l,0,1)*(1-.6*sh[j*MW+i]);c=c.map((v,q)=>v*(.42+.06*q+.75*d));
  if(G[j*MW+i]>150)c=[86,80,98];else if(B[j*MW+i]>170&&G[j*MW+i]<110)c=[250,236,200];if(y<0){const t=clamp(-y/5,0,1);c=[lerp(c[0]*.6+40,30,t),lerp(c[1]*.7+60,130,t),lerp(c[2]*.7+80,180,t)]}
  q.data[p]=clamp(c[0],0,255);q.data[p+1]=clamp(c[1],0,255);q.data[p+2]=clamp(c[2],0,255);q.data[p+3]=255}
 for(const t in lists)for(const a of lists[t]){const X=Math.round((a[0]-X0)/MU),Y=Math.round((a[1]-Z0)/MU),r=['rock','oats','saw','palmetto','hib'].includes(t)?1:2;for(let j=-r;j<=r;j++)for(let i=-r;i<=r;i++){const p=((Y+j)*MW+X+i)*4;if(p>0&&p<q.data.length)TC[t].forEach((v,k)=>q.data[p+k]=v)}}
 const dot=(x,z,c,r)=>{const X=Math.round((x-X0)/MU),Y=Math.round((z-Z0)/MU);for(let j=-r;j<=r;j++)for(let i=-r;i<=r;i++){const p=((Y+j)*MW+X+i)*4;if(p>0&&p<q.data.length)c.forEach((v,k)=>q.data[p+k]=v)}};
 for(const c of L.COASTERS)for(const p of c.P)dot(p[0],p[2],c.k==='wood'?[255,255,255]:[230,40,90],1);for(const b of L.BUILD)for(let a=-b[2]/2;a<b[2]/2;a+=1)for(let e=-b[3]/2;e<b[3]/2;e+=1)dot(b[0]+a,b[1]+e,[(b[5]>>16)&255,(b[5]>>8)&255,b[5]&255],0);for(const p of L.PADS)dot(p.x,p.z,[255,200,0],6);
 for(const d of L.DECKS)for(let u=0;u<=1;u+=.004)dot(lerp(d.a[0],d.b[0],u),lerp(d.a[1],d.b[1],u),[60,40,80],6);
 fs.writeFileSync(process.env.PREVIEW,PNG.sync.write(q))}
