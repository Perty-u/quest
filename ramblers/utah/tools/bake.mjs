/* Builds world.bin and map.png from layout.js.  node tools/bake.mjs   (needs: npm i pngjs) */
import fs from 'fs';import path from 'path';import {createRequire} from 'module';import * as L from '../layout.js';import{settle,plug}from'../../tools/settle.mjs';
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
function height(x,z){const y=height0(x,z);if(x>-380||x<-462||z>-86||z<L.NTOP-13||L.virginSd(x,z)>2.4)return y;return lerp(y,Math.min(L.slotY(x,z),Math.max(y,L.slotY(x,z))),sm(-88,-97,z)*sm(2.4,.2,L.virginSd(x,z)))}
function height0(x,z){
 const ws=L.waterSd(x,z);
 /* the desert floor: long swells, low sandstone waves, sudden little ledges */
 let y=FLOOR+(fbm(x*.017,z*.017)-.42)*7;{const t=fbm(x*.012+40,z*.012);const k=sm(.56,.68,t);y+=k*(3+4*noise(x*.05,z*.05));const led=y/2.6,f=led-Math.floor(led);y=lerp(y,(Math.floor(led)+sm(.55,.95,f))*2.6,.5*k)}
 y=Math.max(y,1.6);
 /* mesas close the world in, broken where the river and the roads go through */
 {const e=Math.min(x-X0,X1-x,z-Z0,Z1-z),k=noise(x*.013+3,z*.013+8);if(e<34){const gap=Math.min(1,sm(16,34,ws)),low=1-.80*Math.max(sm(380,440,x)*sm(150,200,z),sm(-240,-290,x)*sm(-230,-262,z));y+=cliff(24+(k-.5)*22-e,(34+k*46)*low,noise(x*.02,z*.02))*gap}}
 for(const b of L.BUTTES)if(Math.abs(x-b[0])<b[2]*1.2&&Math.abs(z-b[1])<b[2]*1.2)y=Math.max(y,butte(x,z,b));
 /* the rock with the sombrero: a cone with a neck; the hat itself is built in the game */
 {const d=Math.hypot(x-L.HAT.x,z-L.HAT.z);if(d<16)y=Math.max(y,22*Math.pow(sm(16,2.5,d),1.3))}
 /* fins and slots round the arches */
 {const k=sm(110,126,x)*sm(356,338,x)*sm(-246,-236,z)*sm(-120,-130,z);if(k>0){y=lerp(y,FLOOR+2+(fbm(x*.03,z*.03)-.5)*5,k);const u=(x*.94+z*.34),v=(z*.94-x*.34),id=Math.floor(u/19),f=(u/19-id)-.5,on=noise(id*3.7,v*.022+id);if(on>.52&&L.trailD(x,z)>7)y+=k*sm(.52,.60,on)*(15+16*noise(id*1.3,v*.05))*sm(.31,.20,Math.abs(f))}}
 /* the long wall above the river */
 {const s=L.WSTREET;if(x>s.x0-10&&x<s.x1+10&&z<-60&&z>-160){const d=L.coloSd(x,z),north=z<-70||x>400;if(north&&d>0&&d<70){const e=17+(noise(x*.03,4)-.5)*9,H=44+16*noise(x*.02,6),k=sm(s.x0-10,s.x0+8,x)*sm(s.x1+10,s.x1-14,x)*(1-gauss(x-388,17))*(1-gauss(x-430,8));y=Math.max(y,y*(1-k)+k*(FLOOR+cliff(d-e,H,noise(x*.02,2))*sm(e+42+(noise(x*.05,9)-.5)*10,e+34+(noise(x*.05,9)-.5)*10,d)))}}}
 /* red benches beside the rest of the river */
 {const d=L.coloSd(x,z);if(d>14&&d<60&&x>150&&z>58&&z<200){const k=sm(58,74,z)*sm(16,20,d)*sm(56,40,d)*sm(.42,.52,noise(x*.04,z*.03));y=Math.max(y,lerp(y,15+6*noise(x*.05,z*.05),k))}}
 /* slickrock */
 {const d=L.slickD(x,z);if(d<10){const k=sm(10,-4,d);let q=FLOOR+2.4+(fbm(x*.045,z*.045)-.5)*4.4;
   for(const[cx,cz,a,l,w,fh]of L.FINS){const dx=x-cx,dz=z-cz,u=(dx*Math.cos(a)+dz*Math.sin(a))/l,v=(-dx*Math.sin(a)+dz*Math.cos(a))/w,e=u*u*u*u+v*v;if(e<1)q=Math.max(q,FLOOR+1.5+fh*Math.pow(1-e,.6))}
   {const G=L.GATE4,u=(x-G.x)/G.L+.5,v=z-G.z;if(u>0&&u<1.45&&Math.abs(v)<12){const rise=G.H*sm(0,.95,u)*(1-sm(1.05,1.45,u));q=Math.max(q,FLOOR+1+(rise+Math.min(Math.abs(v),7)*.62*sm(0,.25,u)*(1-sm(.8,1,u)))*(1-sm(7,12,Math.abs(v))))}}
   {const G=L.STAIR,u=(x-G.x)/G.L+.5,v=z-G.z;if(u>0&&u<1.5&&Math.abs(v)<9){const s=clamp(u,0,1)*6,st=(Math.floor(s)+sm(.5,1,s%1))/6;q=Math.max(q,FLOOR+1+G.H*st*(1-sm(1.05,1.5,u))*(1-sm(5.5,9,Math.abs(v))))}}
   {const e=Math.hypot(x-L.TUB.x,z-L.TUB.z)/L.TUB.r;if(e<1.7)q=e<1?lerp(FLOOR-1.6,FLOOR+5,sm(.3,1,e)):Math.max(q,FLOOR+5*(1-sm(1,1.7,e)))}
   y=lerp(y,q,k)}}
 /* Factory Butte: grey skirts cut by gullies, a cliff on top, and ridges all round it */
 {const d=L.factD(x,z);if(d<8){const k=sm(8,-10,d),a=Math.atan2(z-L.FACT.z,x-L.FACT.x),q=Math.hypot(x-L.FACT.x,z-L.FACT.z);const r1=1-Math.abs(noise(x*.055+3,z*.055)*2-1),r2=1-Math.abs(noise(x*.11+9,z*.11+4)*2-1);
   let v=FLOOR+1+r1*r1*6.5*sm(.3,.7,noise(x*.02,z*.02+7))+r2*1.4;v*=1;
   const gul=.72+.28*Math.abs(Math.sin(a*11+noise(q*.06,a*3)*3)),sk=46*Math.pow(sm(L.FACT.r+26,L.FACT.r*.42,q),1.15);v=Math.max(v,sk*lerp(gul,1,sm(30,14,q)));const cr=15+(noise(a*3+7,3)-.5)*6;if(q<cr+4)v=Math.max(v,L.FACT.h*sm(cr+4,cr-.5,q)*(.98+.04*noise(x*.2,z*.2)));y=lerp(y,v,k)}}
 /* painted hills in dinosaur country */
 {const d=L.dinoD(x,z);if(d<10){const k=sm(10,-8,d),r=1-Math.abs(noise(x*.034+5,z*.034+1)*2-1);let v=FLOOR+.4+Math.pow(r,2.4)*17*sm(.36,.62,noise(x*.018+2,z*.018));const t=L.trailD(x,z);v=lerp(FLOOR+.5,v,sm(5,17,t));v=lerp(FLOOR+.3,v,sm(16,24,Math.hypot((x-L.RIBS.x)*.7,z-L.RIBS.z)));y=lerp(y,v,k)}
  /* the wall of bones: one great tilted slab */
  {const q=L.QUARRY,u=(x-q.x)/q.w;if(Math.abs(u)<1.6&&z<q.z+16&&z>q.z-24){const t=sm(q.z+13,q.z-3,z);y=Math.max(y,lerp(y,FLOOR+21*t,sm(1.6,.95,Math.abs(u))*sm(q.z-24,q.z-12,z)))}}}
 /* goblins stand on a flat clay floor in a shallow valley */
 {const d=L.gobD(x,z);if(d<16){const k=sm(16,0,d);y=lerp(y,FLOOR+.2+(fbm(x*.05,z*.05)-.5)*1.1,k)}const r=L.gobR(x,z),G=L.GRIM;if(r>-G.in&&r<34){const open=sm(4.5,10,L.trailD(x,z))*sm(15,24,L.roadDist(x,z)),up=G.H*prof(clamp((r+G.in)/G.in,0,1)),dn=sm(G.top+15,G.top,r+(noise(x*.06,z*.06)-.5)*5);const v=FLOOR+.2+up*dn;y=r<G.top?lerp(Math.min(y,FLOOR+1),v,open):Math.max(y,lerp(FLOOR,v,open))}}
 /* the Wave and the other bowls */
 {const k=L.waveK(x,z);if(k>0)y=lerp(y,14.6+(noise(x*.045,z*.045)-.5)*3.4+1.2*Math.sin(x*.10+z*.16+noise(x*.03,z*.03)*5),k)}
 for(const[bx,bz,R,D,fl,gate,sand,gate2]of L.BOWLS){const d=Math.hypot(x-bx,z-bz);if(d>R+24)continue;const lip=fl+D;
  if(d<R){y=fl+D*prof(clamp((d-R*.34)/(R*.66),0,1));if(sand&&d<7)y=Math.max(y,fl+7.5*Math.pow(sm(7,1.5,d),.8))}else{const rim=lerp(lip,Math.min(y,lip),sm(3,22,d-R));y=y>lip?lerp(lip,y,sm(2,12,d-R)):rim}
  for(const q of[gate,gate2]){const gx=-Math.sin(q),gz=-Math.cos(q),u=(x-bx)*gx+(z-bz)*gz,v=Math.abs((x-bx)*gz-(z-bz)*gx);if(u>R*.3&&v<9.5)y=lerp(Math.min(y,fl+Math.max(0,u-R)*.10),y,sm(4.8,9.5,v))}}
 /* Bryce: a high rim round the west, falling away in fluted pink cliffs */
 {const B=L.BRYCE,a=Math.atan2(z-B.z,x-B.x),d=L.bryD(x,z);if(d<130){const R=B.r-4+8*noise(a*7+20,2)+5*Math.abs(Math.sin(a*13)),west=sm(18,-34,x-B.x)*sm(108,88,d);if(west>0){const w=FLOOR+4+cliff((d-R)*.72,B.h-6,.35+.3*noise(a*5,8));y=Math.max(y,lerp(y,w,west))}if(d<R)y=lerp(y,FLOOR+3+(fbm(x*.06,z*.06)-.5)*4+9*sm(20,-60,x-B.x),sm(R,R-14,d)*sm(80,50,x-B.x))}}
 /* Zion */
 if(x<-236&&z>-262){const nar=sm(-66,-104,z),w=L.zW(z),e=L.zE(z),top=sm(-262,-236,z);let v=null;
  const Hw=lerp(102+noise(z*.013,1.7)*30+(noise(x*.03,z*.09)-.5)*10,74+noise(z*.03,x*.03)*16,nar),He=lerp(lerp(90+noise(z*.013,5.2)*26+(noise(x*.03,z*.09)-.5)*9,44,L.ztun(z)),70+noise(z*.03,x*.03)*16,nar);
  const steep=(u,H,l)=>lerp(cliff(u,H,l),Math.min(H,u*9),nar);
  if(x<w)v=steep(w-x,Hw,noise(z*.02,4.4));else if(x>e){const xo=x+(noise(z*.05,3)-.5)*12+(noise(z*.017,7)-.5)*46*sm(16,40,Math.abs(z+30)),o=sm(-254,-276,xo);v=steep(x-e,He,noise(z*.02,9.9))*lerp(o,1,0)}
  if(z<L.NTOP-10)v=Math.max(v??0,Math.min(Hw,(L.NTOP-10-z)*9));
  const flo=FLOOR+(fbm(x*.03,z*.03)-.5)*2+2.6*Math.max(sm(16,0,x-w),sm(16,0,e-x))*(1-nar);
  if(v!==null){y=x<e?(v+flo)*top+y*(1-top):Math.max(y*sm(-300,-262,x),(v+flo)*top+y*(1-top))}else y=lerp(y,flo,top);
  /* the trench for the tunnel road */
  if(x>-352&&x<-262&&Math.abs(z+30)<9)y=lerp(FLOOR,y,sm(5.6,8.2,Math.abs(z+30)));
  /* Angels Landing */
  {const d=L.angD(x,z),A=L.ANGEL;if(d<3&&z>0&&z<120){const spine=A.h*(.9+.1*sm(-470,-440,x))*(.985+.03*noise(x*.2,z*.2));y=Math.max(y,lerp(y,spine-Math.abs(z-A.z)*.5,sm(3,-2.4,d)))}}}
 /* Checkerboard Mesa */
 {const c=L.CHECK,d=Math.hypot(x-c.x,(z-c.z)*1.1)/c.r;if(d<1)y=Math.max(y,c.h*Math.pow(1-Math.pow(d,2.6),.62))}
 /* the salt is as flat as anything on earth */
 {const d=L.saltD(x,z);if(d<14)y=lerp(2.2,y,sm(1,14,d))}
 /* pads */
 for(const[qx,qz,r,yy]of[[L.CAMP.x,L.CAMP.z,15,FLOOR],[L.TARGET.x,L.TARGET.z,11,FLOOR],[L.TARGET2.x,L.TARGET2.z,12,FLOOR]]){const d=Math.hypot(x-qx,z-qz);if(d<r+10)y=lerp(y,yy,sm(r+10,r-4,d))}
 /* the ledge over the river: walk up the back, dive off the front */
 {const j=L.JUMP,dx=Math.abs(x-j.x),v=j.z-z;if(dx<10&&v>-6&&v<34){const top=j.h*sm(-5.5,-3.2,v)*(1-sm(5,32,v))*(1-sm(5,10,dx));y=Math.max(y*sm(6,10,dx)+top*0,top,v>5?FLOOR:0)}}
 /* rocks that curl like a wave: rubble is cleared off the skirt first */
 for(const[qx,qz,R,Hh]of L.WAVES){const d=Math.hypot(x-qx,z-qz);if(d>R+7)continue;const fl=wfl(qx,qz);y=lerp(y,Math.min(y,fl),sm(R+7,R,d));if(d<R){const u=clamp((R-d)/(R*.72),0,1);y=Math.max(y,fl+Hh*prof(u)+sm(R*.3,0,d)*.6)}}
 for(const[qx,qz,R,Hh]of L.HUMPS){const d=Math.hypot(x-qx,z-qz)/R;if(d<1)y+=Hh*Math.pow(1-d*d,1.5)}
 /* the end of the salt: one huge curl, the full width of the flats */
 {const P=L.SPIPE;if(x<P.x0+34&&z>P.z0-14&&z<P.z1+12){const m=sm(P.z0-14,P.z0-2,z)*sm(P.z1+12,P.z1,z),u=clamp((P.x0-x)/(P.x0-P.x1),0,1),v=2.2+P.H*prof(u);y=lerp(y,x<P.x1-14?Math.max(y,v):v,m*sm(P.x0+34,P.x0+16,x))}}
 /* water: beaches in places, bare rock dropping straight in elsewhere */
 if(ws<16&&y<200){const nar=x<-350&&z<-92;if(ws<0)y=Math.max(ws*(nar?.9:.62),nar?-2.6:-4.6)-.15;else if(!nar&&!(Math.abs(x-L.JUMP.x)<10&&z<L.JUMP.z+6)){const lake=x>60&&z>140,bl=lake?sm(.50,.60,noise(x*.028+2,z*.028)):0;y=lerp(Math.min(y,lerp(.35,y,sm(0,13,ws))),Math.min(y,Math.max(lerp(.3,18,sm(1,6,ws)),0)),bl)}}
 /* the lake's own islands stand up out of it */
 for(const b of L.BUTTES)if(ws<4&&Math.hypot(x-b[0],z-b[1])<b[2]*1.2&&b[0]>150&&b[0]<310&&b[1]>240){const v=butte(x,z,[b[0],b[1],b[3]+5,b[3],b[4]]);if(v>.5)y=Math.max(y,v)}
 return y}
const wfl=(()=>{const m=new Map();return(x,z)=>{const k=x+','+z;if(!m.has(k))m.set(k,L.slickD(x,z)<4?FLOOR+2:L.factD(x,z)<0?FLOOR+1:FLOOR);return m.get(k)}})();
each((i,x,z)=>h[i]=height(x,z));
const calm=(X,Z)=>L.spipeD(X,Z)<6||L.gobR(X,Z)<32&&L.gobR(X,Z)>-14||L.angD(X,Z)<8||L.bowlD(X,Z)<6||L.waveD(X,Z)<4||(X<-352&&Z<-60)||L.slickD(X,Z)<2||Math.abs(Z+30)<14&&X<-256&&X>-356;
/* rain carves the high ground a little so the rims are not flat */
const h0=h.slice();
{const r=rng(5);for(let n=0;n<30000;n++){let x=r()*(NX-3)+1,z=r()*(NZ-3)+1;if(h[((z|0)*W)+(x|0)]<34)continue;let dx=0,dz=0,v=1;for(let k=0;k<24;k++){const i=x|0,j=z|0,f=x-i,q=z-j,a=j*W+i,A=h[a],B=h[a+1],C=h[a+W],D=h[a+W+1];
   const gx=(B-A)*(1-q)+(D-C)*q,gz=(C-A)*(1-f)+(D-B)*f;dx=dx*.3-gx;dz=dz*.3-gz;const l=Math.hypot(dx,dz);if(l<1e-4)break;dx/=l;dz/=l;const nx=x+dx,nz=z+dz;if(nx<1||nz<1||nx>NX-2||nz>NZ-2)break;
   if(!calm(X0+x*CELL,Z0+z*CELL)&&A>34){const take=.13*v*(1-k/24);h[a]-=take*(1-f)*(1-q);h[a+1]-=take*f*(1-q);h[a+W]-=take*(1-f)*q;h[a+W+1]-=take*f*q}x=nx;z=nz;v=Math.min(v+.1,2)}}}
settle(h,h0,W);
const at=(x,z)=>{const u=clamp((x-X0)/CELL,0,NX-.001),v=clamp((z-Z0)/CELL,0,NZ-.001),i=u|0,j=v|0,f=u-i,g=v-j,a=j*W+i;return f+g<1?h[a]+(h[a+1]-h[a])*f+(h[a+W]-h[a])*g:h[a+W+1]+(h[a+W]-h[a+W+1])*(1-f)+(h[a+1]-h[a+W+1])*(1-g)};
/* roads are graded; trails smoothed underfoot; bridge feet level */
const roadD=new Float32Array(N).fill(99);
for(const r of L.ROADS)for(let k=1;k<r.p.length;k++){const a=r.p[k-1],b=r.p[k],R=20,i0=clamp(((Math.min(a[0],b[0])-R-X0)/CELL)|0,0,NX),i1=clamp(((Math.max(a[0],b[0])+R-X0)/CELL)|0,0,NX),j0=clamp(((Math.min(a[1],b[1])-R-Z0)/CELL)|0,0,NZ),j1=clamp(((Math.max(a[1],b[1])+R-Z0)/CELL)|0,0,NZ);
  for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){const q=j*W+i,d=segD(X0+i*CELL,Z0+j*CELL,a,b);if(d<roadD[q])roadD[q]=d}}
each((i,x,z)=>{const tun=Math.abs(z+30)<14&&x<-256&&x>-356;if(roadD[i]<(tun?6:17)&&h[i]>.3)h[i]=lerp(FLOOR,h[i],tun?sm(5.2,6,roadD[i]):sm(5,h[i]>14?17:12,roadD[i]))});
for(let k=0;k<4;k++){const c=h.slice();each((i,x,z)=>{if(x<X0+6||x>X1-6||z<Z0+6||z>Z1-6||h[i]<.3||h[i]>42)return;const d=L.trailD(x,z);if(d<5.5&&L.waveD(x,z)>2&&L.humpD(x,z)>1&&L.bowlD(x,z)>1.5&&L.slickD(x,z)>0){const a=(c[i-1]+c[i+1]+c[i-W]+c[i+W]+c[i]*2)/6;h[i]=lerp(a,h[i],sm(2.6,5.5,d))}})}
each((i,x,z)=>{for(const d of L.DECKS)for(const e of[d.a,d.b]){const q=Math.hypot(x-e[0],z-e[1]);if(q<10&&h[i]>.3)h[i]=lerp(d.k==='road'?FLOOR:Math.min(9,at(e[0],e[1])),h[i],sm(5,10,q))}});
/* holes too narrow to be anything but a mistake */
plug(h,W,i=>L.waterSd(px(i),pz(i))<6||L.bowlD(px(i),pz(i))<4||h[i]<.6,110,1.5);
/* ---------- light: sun shadows and soft occlusion ---------- */
const slope=(x,z)=>Math.hypot(at(x+1.3,z)-at(x-1.3,z),at(x,z+1.3)-at(x,z-1.3))/2.6;
/* the quarter pipes in the RC valley */
each((i,x,z)=>{h[i]=L.RCP.on(x,z,h[i])});
const ao=new Float32Array(N);each((i,x,z)=>{let o=0;for(let a=0;a<12;a++){let m=0;for(const r of[4,9,18,34])m=Math.max(m,(at(x+Math.cos(a*.5236)*r,z+Math.sin(a*.5236)*r)-h[i])/r);o+=Math.atan(m)/1.571}ao[i]=1-o/12});
const SL=Math.hypot(SUN[0],SUN[2]),sunTan=SUN[1]/SL,sx=SUN[0]/SL,sz=SUN[2]/SL;
/* ---------- what grows and lies where ---------- */
const nearRoad=(x,z)=>roadD[clamp(Math.round((x-X0)/CELL),0,NX)+W*clamp(Math.round((z-Z0)/CELL),0,NZ)];
const deckD=(x,z)=>{let d=99;for(const k of L.DECKS)d=Math.min(d,segD(x,z,k.a,k.b)-k.hw);return d};
const clear=(x,z,m)=>L.RCP.D(x,z)<2||L.spipeD(x,z)<14||Math.abs(L.gobR(x,z)+2)<13||L.inSlot(x,z)||L.TUNNELS.some(t=>Math.hypot(t[0]-x,t[1]-z)<20)||nearRoad(x,z)<m+4||L.trailD(x,z)<m||deckD(x,z)<m+1||L.waveD(x,z)<5||L.humpD(x,z)<3||L.bowlD(x,z)<4||L.saltD(x,z)<4||L.SPOTS.some(s=>Math.hypot(x-s.x,z-s.z)<8)||Math.hypot(x-L.CAMP.x,z-L.CAMP.z)<16||Math.hypot(x-L.TARGET.x,z-L.TARGET.z)<13||Math.hypot(x-L.TARGET2.x,z-L.TARGET2.z)<14||L.ARCHES.some(a=>Math.hypot(x-a.x,z-a.z)<a.w+6)||(Math.abs(x-L.RIBS.x)<34&&Math.abs(z-L.RIBS.z)<11)||Math.hypot(x-L.JUMP.x,z-L.JUMP.z)<13||L.angD(x,z)<(x>-436?22:4)||L.BONES.some(b=>Math.hypot(x-b[0],z-b[1])<5)||Math.hypot(x-L.WAKE.x,z-L.WAKE.z)<9;
const lists={};const put=(t,x,z,s,r,c=0)=>{(lists[t]=lists[t]||[]).push([x,z,s,r,c])};const R=rng(77);
const zionIn=(x,z)=>x<-340&&z>-90&&x>L.zW(z)&&x<L.zE(z);
/* hoodoos: ranks of them following the curve of the bowl */
for(let k=0,n=0;k<9000&&n<215;k++){const a=R()*6.283,d=Math.sqrt(R())*(L.BRYCE.r+8),x=L.BRYCE.x+Math.cos(a)*d,z=L.BRYCE.z+Math.sin(a)*d*1.08,y=at(x,z);if(clear(x,z,3.7)||L.TUNNELS.some(t=>Math.hypot(t[0]-x,t[1]-z)<19)||y>34||slope(x,z)>1.6||L.waterSd(x,z)<10)continue;const row=Math.abs(((d+noise(a*4,3)*9)/12)%1-.5);if(row>.27)continue;const s=.62+R()*R()*.75+sm(24,-50,x-L.BRYCE.x)*.7;const m=2.3*s;if((lists.hoodoo||[]).some(p=>Math.hypot(p[0]-x,p[1]-z)<m+p[2]*1.0))continue;put('hoodoo',x,z,s,R(),(R()*3)|0);n++}
/* a few strays by the red tunnels and round the goblins' back wall */
for(let k=0,n=0;k<4000&&n<55;k++){const x=lerp(-190,-116,R()),z=lerp(-24,66,R()),y=at(x,z);if(y>24||clear(x,z,4.5)||nearRoad(x,z)<8||nearRoad(x,z)>34||(lists.hoodoo||[]).some(p=>Math.hypot(p[0]-x,p[1]-z)<4))continue;put('hoodoo',x,z,.55+R()*.6,R(),(R()*3)|0);n++}
/* goblins, in gangs with lanes between them for a small car */
{const G=L.GOB;for(let k=0,n=0;k<9000&&n<120;k++){const x=lerp(G.x0,G.x1,R()),z=lerp(G.z0,G.z1,R());if(L.gobD(x,z)>-2||L.RCP.list.some(q=>{const X=x-q.a[0],Z=z-q.a[1],u=X*q.tx+Z*q.tz,v=X*q.nx+Z*q.nz;return u>-2&&u<q.L+2&&v>-10&&v<2})||clear(x,z,3))continue;const g=noise(x*.075+3,z*.075);if(g<.22)continue;const s=.55+R()*R()*1.5;if((lists.goblin||[]).some(p=>Math.hypot(p[0]-x,p[1]-z)<(s+p[2])*1.5+1.1))continue;put('goblin',x,z,s,R(),(R()*3)|0);n++}}
{const st=5.2;for(let a=X0+7;a<X1-7;a+=st)for(let b=Z0+7;b<Z1-7;b+=st){const x=a+(R()-.5)*st*.95,z=b+(R()-.5)*st*.95,y=at(x,z),q=R();if(y<1.2)continue;const s=slope(x,z);if(s>1.0||clear(x,z,3.2))continue;const ws=L.waterSd(x,z),n=fbm(x*.03+4,z*.03);
  if(L.factD(x,z)<4||L.waveK(x,z)>.5&&q>.02||L.dinoD(x,z)<0&&q>.05||L.gobD(x,z)<8&&q>.02||L.slickD(x,z)<0&&q>.05)continue;
  if(zionIn(x,z)){if(ws<26&&q<.62)put('cotton',x,z,.8+R()*.55,R(),R()<.62?1:0);else if(q<.42)put(R()<.3?'pine':R()<.5?'cotton':'juniper',x,z,.7+R()*.5,R(),R()<.5?1:0);else if(q<.7)put('tuft',x,z,.8+R()*.6,R());continue}
  if(y>30){if(q<.40)put(x<-230?'pine':'juniper',x,z,.55+R()*.5,R());continue}
  if(ws<20&&q<.34){put('cotton',x,z,.7+R()*.5,R(),R()<.7?1:0);continue}
  const f=sm(.44,.66,n);if(q<.03+f*.20)put('juniper',x,z,.65+R()*.6,R());else if(q<.20+f*.26)put('sage',x,z,.7+R()*.8,R());else if(q<.27+f*.2)put('tuft',x,z,.7+R()*.7,R());else if(q>.975)put('cactus',x,z,.8+R()*.7,R());else if(q>.955)put('yucca',x,z,.8+R()*.6,R());else if(q>.93)put('flower',x,z,.8+R()*.6,R(),(R()*3)|0)}}
/* boulders under every cliff, stones along the water */
for(let k=0;k<30000;k++){const x=X0+8+R()*(X1-X0-16),z=Z0+8+R()*(Z1-Z0-16),y=at(x,z),s=slope(x,z);if(y<-1||y>30||s>1.1||clear(x,z,2.8)||L.factD(x,z)<0||L.waveK(x,z)>.3||L.gobD(x,z)<4||L.slickD(x,z)<0||L.bryD(x,z)<60)continue;let foot=0;for(let a=0;a<4;a++)foot=Math.max(foot,at(x+[7,-7,0,0][a],z+[0,0,7,-7][a])-y);const shore=y<1.2;
 if((foot>9&&R()<.24)||(shore&&R()<.09)||R()<.004)put('rock',x,z,.5+R()*R()*(foot>9?3.2:1.6),R())}
/* ---------- colour ---------- */
const hex=c=>[(c>>16&255)/255,(c>>8&255)/255,(c&255)/255],mix=(a,b,t)=>[lerp(a[0],b[0],t),lerp(a[1],b[1],t),lerp(a[2],b[2],t)];
const K=Object.fromEntries(Object.entries({sand:0xe2a066,sand2:0xd68a50,dust:0xeab884,sage:0xb9a873,red:0xb9502e,red2:0xcf6c3c,dark:0x93412c,rose:0xdd8a5c,cream:0xf1cf9f,white:0xf6e6cc,beach:0xf0cd98,wet:0xb9835a,bed:0x5f8f86,slick:0xe39a66,slick2:0xd9804f,salt:0xf8f4ee,salt2:0xeae6ea,grey:0x9298a6,grey2:0xb4b2b4,ochre:0xc9ab7c,green:0x8aa253,green2:0xb3b35c,bryce:0xf08d52,bryce2:0xf9bd92,bryce3:0xfde3cb,clay:0xcf6d42,clay2:0xe08e5c}).map(([k,v])=>[k,hex(v)]));
/* rock laid down in layers: which colour the cliff is at this height, by country */
const band=(set,y,x,z)=>{const t=(y+noise(x*.03,z*.03)*7+noise(x*.09,z*.09)*1.6)/7.2,i=Math.floor(t),f=sm(.78,1,t-i),c=k=>set[Math.floor(L.hash(k*31+7,set.length*13)*set.length)%set.length];return mix(c(i),c(i+1),f)};
const RED=[K.red,K.red2,K.red,K.dark,K.red2,K.rose,K.red2],ZION=[K.red,K.dark,K.red2,K.red,K.red2],GREY=[K.grey,K.grey2,hex(0x868da0),K.grey2,K.ochre],PAINT=[hex(0xa9637a),hex(0xf0d8be),hex(0xd4694c),hex(0x8f9f8a),hex(0xe9b48e),hex(0xb7506a),hex(0xf3e3cc)],BRY=[K.bryce,K.bryce2,K.bryce,K.bryce3,K.bryce2],MV=[hex(0xb4441f),hex(0xc9572c),hex(0x9d3b1f),hex(0xd56a38)];
const col=new Uint8Array(N*3),typ=new Uint8Array(N);
each((i,x,z)=>{const y=h[i],s=slope(x,z),n=fbm(x*.055,z*.055),n2=noise(x*.23,z*.23);let t=0,c=mix(K.sand2,K.sand,sm(.34,.60,n));c=mix(c,K.dust,sm(.58,.74,fbm(x*.03+9,z*.03))*.8);c=mix(c,K.sage,sm(.52,.70,fbm(x*.02+4,z*.02+7))*.55);
 const mv=sm(396,424,x)*sm(150,190,z),zi=x<-236&&z>-262,west=sm(-300,-350,x);c=mix(c,hex(0xd2683a),mv*.7);
 if(zionIn(x,z)){c=mix(mix(K.green2,K.sand,sm(.45,.7,n)),K.green,sm(30,8,L.waterSd(x,z))*.8);t=6}
 const set=mv>.5?MV:zi?ZION:RED;let r=band(set,y,x,z);
 if(zi)r=mix(r,K.white,sm(68,92,y+(noise(x*.03,z*.03)-.5)*22)*.92);else r=mix(r,K.cream,sm(.62,.72,noise(x*.011+3,y*.05))*.6);
 r=mix(r,hex(0x5a3330),sm(.66,.80,noise(x*.20+z*.09,y*.012))*.42);                      /* desert varnish */
 c=mix(c,r,Math.max(sm(.70,1.15,s),y>16?.35:0));if(s>.95)t=3;if(y>26&&s<.8)c=mix(c,zi?K.cream:mix(K.rose,K.sage,sm(.4,.6,n)),.6);
 {const d=L.waterSd(x,z);if(d<7&&s<.8&&y<2){c=mix(c,y<.4?K.wet:K.beach,1-sm(3,7,d));t=2}else if(x>60&&z>190&&d<30&&y<7&&y>.4&&s>.5){c=mix(c,K.white,sm(7,5,y)*.75)}}
 {const d=L.slickD(x,z);if(d<6){const k=sm(6,-3,d);c=mix(c,mix(mix(K.slick,K.slick2,sm(.4,.6,noise(x*.06,z*.06))),K.cream,sm(.62,.76,noise(x*.05+z*.03,y*.22))*.55),k);if(d<2)t=8}}
 {const k=L.waveK(x,z),b=L.bowlD(x,z);if(k>.02){c=mix(c,mix(hex(0xe9925a),hex(0xf3b57e),n2),k);if(k>.4)t=7}else if(b<14){c=mix(c,hex(0xe9a06c),sm(14,4,b));if(b<9)t=7}const a=L.BOWLS[5],q=Math.hypot(x-a[0],z-a[1]);if(q<13&&q>6){c=mix(c,hex(0xe8742f),sm(13,10,q));t=2}}
 {const d=L.factD(x,z);if(d<4){c=mix(c,mix(band(GREY,y*1.4,x,z),K.grey,.35),sm(4,-8,d));if(d<-4)t=s>1.3&&y>40?3:5}}
 {const d=L.dinoD(x,z);if(d<4){const w=sm(4,-8,d),q=band(PAINT,y*3.0,x,z);c=mix(c,y<5?mix(K.dust,hex(0xe6b99a),n2):q,w);if(d<-2&&y>4.6)t=10}
  const q=L.QUARRY;if(Math.abs(x-q.x)<q.w*1.2&&z<q.z+14&&z>q.z-22&&y>5){c=mix(c,hex(0xd8bd94),.85);t=3}}
 {const d=L.gobD(x,z);if(d<34&&y<20){c=mix(c,mix(K.clay2,K.clay,sm(.35,.6,n)),sm(34,16,d));if(d<4)t=1}}
 {const d=L.bryD(x,z);if(d<104&&x>-300&&y<54){const k=sm(104,84,d)*sm(-292,-268,x);c=mix(c,s>.6||y>12?band(BRY,y*1.6,x,z):mix(K.bryce2,K.bryce,n),k);if(k>.5&&y>44&&s<.6)c=mix(c,K.sage,.5)}}
 {const q=L.CHECK,d=Math.hypot(x-q.x,(z-q.z)*1.1)/q.r;if(d<1){c=mix(c,mix(K.white,K.cream,n2),sm(1,.9,d));t=11}}
 {const d=L.saltD(x,z);if(d<5){c=mix(c,mix(K.salt,K.salt2,sm(.45,.6,n)),sm(5,0,d));if(d<1)t=9}}
 for(const[qx,qz,R,H]of L.WAVES){const d=Math.hypot(x-qx,z-qz);if(d<R&&y<FLOOR+H+5){const g=L.factD(x,z)<0;let q=mix(g?hex(0xa7a4a8):K.slick2,g?K.ochre:K.cream,sm(0,.5,Math.sin(y*2.1+noise(x*.12,z*.12)*3))*.8);c=mix(c,q,sm(R,R-2.5,d));t=7}}
 for(const[qx,qz,R]of L.HUMPS){const d=Math.hypot(x-qx,z-qz)/R;if(d<1.1){const g=L.factD(x,z)<2;c=mix(c,g?hex(0xa39a92):hex(0xd98a50),sm(1.1,.8,d)*.8);c=mix(c,g?K.grey2:mix(K.cream,K.slick,sm(.45,.65,n)),sm(.66,.40,d+(n2-.5)*.3));if(d<.95&&t!==5)t=2}}
 {const d=L.spipeD(x,z),u=clamp((L.SPIPE.x0-x)/40,0,1);if(d<4){c=mix(c,mix(K.salt,mix(hex(0xf6c596),hex(0xe88a52),sm(.35,.95,u)),sm(.02,.22,u)),sm(4,0,d));t=u>.05?7:9}}
 {const r=L.gobR(x,z);if(r>-L.GRIM.in+1.5&&r<1.5&&y>FLOOR+.6){c=mix(c,hex(0xe2905e),.7);t=7}}
 {const q=L.RCP.at(x,z);if(q&&q.e>.4&&q.v>.8){const w=q.v<q.R?sm(.8,2.4,q.v):q.v<q.R+q.q.top?1:sm(q.R+q.q.top+3,q.R+q.q.top,q.v);c=mix(c,q.v<q.R?mix(hex(0xd8b48a),hex(0xe9cfa6),sm(.4,.6,noise(x*.9,z*.12))):hex(0xb98a5c),w*sm(.4,.8,q.e))}}
 if(y<0)c=mix(K.wet,K.bed,sm(0,2.6,-y));
 const shade=.62+.38*Math.pow(ao[i],1.4);c=c.map((v,k)=>v*lerp(shade,1,.14-.05*k)*(.965+n2*.07));
 for(let k=0;k<3;k++)col[i*3+k]=clamp(Math.round(c[k]*255),0,255);typ[i]=t});
/* ---------- the map texture: R sun shadow, G road distance, B dashes on roads, trails elsewhere ---------- */
const MW=2048,MH=Math.round(MW*NZ/NX),MU=(X1-X0)/MW,sh=new Float32Array(MW*MH),G=new Uint8Array(MW*MH),B=new Uint8Array(MW*MH);
for(let j=0;j<MH;j++)for(let i=0;i<MW;i++){const x=X0+(i+.5)*MU,z=Z0+(j+.5)*MU,y0=at(x,z);if(y0<-.5)continue;let m=0;for(let d=1.3;d<210;d*=1.12,d+=.4){const q=at(x+sx*d,z+sz*d)-(y0+.3+sunTan*d);if(q>0){m=1;break}const soft=1+q/(d*.045+.5);if(soft>m)m=soft}sh[j*MW+i]=clamp(m,0,1)}
{const R2=rng(41),keep={pine:.60,cotton:.62,juniper:.46,sage:.40};for(const k of['tuft','flower','yucca','cactus'])delete lists[k];for(const k in keep)lists[k]=lists[k].filter(()=>R2()<keep[k])}
const HT={pine:[13,2.3],juniper:[4,2],cotton:[9,2.4],sage:[1,.8],yucca:[1.2,.6],cactus:[.8,.6],hoodoo:[13,1.7],goblin:[3.2,1.5],rock:[1,.9]};
function cone(x,z,height,r,blunt){const len=Math.min(height/sunTan,34),ex=-sx*len,ez=-sz*len,R=r+1.5,x0=Math.floor((Math.min(x,x+ex)-R-X0)/MU),x1=Math.ceil((Math.max(x,x+ex)+R-X0)/MU),z0=Math.floor((Math.min(z,z+ez)-R-Z0)/MU),z1=Math.ceil((Math.max(z,z+ez)+R-Z0)/MU);
 for(let j=Math.max(0,z0);j<Math.min(MH,z1);j++)for(let i=Math.max(0,x0);i<Math.min(MW,x1);i++){const qx=X0+(i+.5)*MU-x,qz=Z0+(j+.5)*MU-z,t=clamp((qx*ex+qz*ez)/(len*len),0,1),d=Math.hypot(qx-ex*t,qz-ez*t),w=r*(blunt?1:1-t*.86),v=(1-sm(w-.5,w+.5,d))*.92;const k=j*MW+i;if(v>sh[k])sh[k]=v}}
for(const t in HT)for(const p of lists[t]||[])cone(p[0],p[1],HT[t][0]*p[2],HT[t][1]*p[2],t==='hoodoo'||t==='goblin'||t==='juniper');
/* arches, bridges and tunnels throw shade too */
for(const a of L.ARCHES){const c=Math.cos(a.yaw),s=-Math.sin(a.yaw);for(let q=0;q<=16;q++){const t=q/16*Math.PI,u=Math.cos(t)*a.w,y=Math.sin(t)*a.h,l=y/sunTan;cone(a.x+c*u-sx*l,a.z+s*u-sz*l,1,a.t*.8,1)}}
for(const d of L.DECKS){const Ld=Math.hypot(d.b[0]-d.a[0],d.b[1]-d.a[1]);for(let q=0;q<=40;q++){const u=q/40,y=FLOOR+(d.H-FLOOR)*Math.min(sm(0,d.ramp,u*Ld),sm(0,d.ramp,Ld-u*Ld)),l=Math.max(0,y-2)/sunTan;cone(lerp(d.a[0],d.b[0],u)-sx*l,lerp(d.a[1],d.b[1],u)-sz*l,1,d.hw,1)}}
for(const[x,z,len]of L.TUNNELS)for(let q=-len/2;q<=len/2;q+=1.5)cone(x+q,z,1,6,1);
function stroke(p,R,fn){for(let k=1,acc=0;k<p.length;k++){const a=p[k-1],b=p[k],l=Math.hypot(b[0]-a[0],b[1]-a[1]),x0=Math.max(0,Math.floor((Math.min(a[0],b[0])-R-X0)/MU)),x1=Math.min(MW-1,Math.ceil((Math.max(a[0],b[0])+R-X0)/MU)),z0=Math.max(0,Math.floor((Math.min(a[1],b[1])-R-Z0)/MU)),z1=Math.min(MH-1,Math.ceil((Math.max(a[1],b[1])+R-Z0)/MU));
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
console.log('items',meta.kinds.map(k=>k.join(' ')).join(', '),'total',tot,'max h',h.reduce((a,b)=>Math.max(a,b)));
/* a picture of it, for checking */
if(process.env.PREVIEW){const q=new PNG({width:MW,height:MH});for(let j=0;j<MH;j++)for(let i=0;i<MW;i++){const x=X0+(i+.5)*MU,z=Z0+(j+.5)*MU,k=clamp(Math.round((x-X0)/CELL),0,NX)+W*clamp(Math.round((z-Z0)/CELL),0,NZ),y=at(x,z),p=(j*MW+i)*4;let c=[col[k*3],col[k*3+1],col[k*3+2]];
  const nx=at(x-1,z)-at(x+1,z),nz=at(x,z-1)-at(x,z+1),l=Math.hypot(nx,2,nz),d=clamp((nx*SUN[0]+2*SUN[1]+nz*SUN[2])/l,0,1)*(1-.6*sh[j*MW+i]);c=c.map((v,q)=>v*(.42+.06*q+.75*d));
  if(G[j*MW+i]>150)c=[86,80,98];else if(B[j*MW+i]>170&&G[j*MW+i]<110)c=[250,236,200];if(y<0)c=[60,140,170];
  q.data[p]=clamp(c[0],0,255);q.data[p+1]=clamp(c[1],0,255);q.data[p+2]=clamp(c[2],0,255);q.data[p+3]=255}
 fs.writeFileSync(process.env.PREVIEW,PNG.sync.write(q))}
