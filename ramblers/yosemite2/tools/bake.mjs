/* Builds world.bin and map.png from layout.js.  node tools/bake.mjs   (needs: npm i pngjs) */
import fs from 'fs';import path from 'path';import {createRequire} from 'module';import * as L from '../layout.js';import{settle,plug}from'../../tools/settle.mjs';
const require=createRequire(process.env.NODE_LIBS?process.env.NODE_LIBS+'/':import.meta.url);const{PNG}=require('pngjs');
const{X0,Z0,CELL,NX,NZ,X1,Z1,SUN,clamp,lerp,sm,noise,fbm,rng,lineD,segD}=L;
const out=path.dirname(new URL(import.meta.url).pathname)+'/..';
const W=NX+1,H=NZ+1,N=W*H,h=new Float32Array(N),px=i=>X0+(i%W)*CELL,pz=i=>Z0+((i/W)|0)*CELL;
const each=f=>{for(let i=0;i<N;i++)f(i,px(i),pz(i))};
const FLOOR=3;
/* a cliff with a ledge part way up: u is how far past its foot you are */
const cliff=(u,H,led)=>{if(u<=0)return 0;const a=H*(.34+.26*led),w1=a/5.2,w2=(H-a)/6.2;return u<w1?u/w1*a:u<w1+5?a+(u-w1)*.25:Math.min(H,a+1.25+(u-w1-5)/w2*(H-a-1.25))};
const PK=.965,PN=1-Math.sqrt(1-PK*PK);
function height(x,z){
 let y=FLOOR+(fbm(x*.022,z*.022)-.5)*2.2;
 const zn=L.northEdge(x),zs=L.southEdge(x);
 /* broken rock at the foot */
 {const t=Math.max(sm(14,0,z-zn),sm(14,0,zs-z));y+=t*t*6*(.55+noise(x*.12,z*.12))}
 /* north wall, with the two tiers where Yosemite Falls comes down */
 if(z<zn){const u=zn-z,Hn=76+noise(x*.013,1.7)*30+(noise(x*.09,z*.03)-.5)*9;let v=cliff(u,Hn,noise(x*.02,4.4));
  const k=Math.exp(-(((x-70)/22)**2));if(k>.02){const two=u<8?42*u/8:u<22?42+(u-8)*.22:u<31?45+(u-22)*6.2:101;v=lerp(v,two,k)}
  y+=v+sm(24,80,u)*(fbm(x*.025,z*.025)*30-8)}
 if(z>zs){const u=z-zs,Hs=52+noise(x*.013,5.2)*28+(noise(x*.09,z*.03)-.5)*8;y+=cliff(u,Hs,noise(x*.02,9.9))+sm(24,80,u)*(fbm(x*.025+5,z*.025)*30-8)}
 /* the two ends */
 y+=sm(392,424,x)*62*(1-.3*noise(z*.03,2))+sm(-396,-428,x)*46*(1-.3*noise(z*.03,7));
 for(const[qx,qz,r,ph,round]of L.PEAKS){const d=Math.hypot(x-qx,z-qz)/r*(.92+.16*noise(x*.07+qx,z*.07));if(d<1)y=Math.max(y,round?ph*Math.pow(1-d*d*d*d,.5):ph*sm(0,.62,1-d)+(1-d)*12)}
 /* El Capitan: a great smooth prow standing out from the wall */
 {const c=L.ELCAP,f=L.elcapFace(x);if(x>c.x0-5&&x<c.x1+5&&z<f&&z>c.back-20){const side=sm(c.x0-4,c.x0+3,x)*(1-sm(c.x1-3,c.x1+4,x)),back=sm(c.back-18,c.back,z),u=f-z,top=c.h*sm(0,10,u)*(.985+.03*noise(x*.05,z*.05))+Math.max(0,sm(10,40,u)-.0)*4;
   y=Math.max(y,lerp(y,top,side*back))}}
 /* Glacier Point: a flat shelf hung out over the valley */
 {const g=L.GLACIER;if(x>g.x0-5&&x<g.x1+5&&z>g.face&&z<176){const side=sm(g.x0-4,g.x0+4,x)*(1-sm(g.x1-4,g.x1+4,x)),top=g.h*sm(g.face,g.face+9,z+(noise(x*.09,3)-.5)*3)*(1-sm(146,176,z)*.4);y=Math.max(y,lerp(y,top+FLOOR,side))}}
 /* Half Dome: round at the back, sliced clean on the north west */
 {const d=Math.hypot(x-L.HALF.x,z-L.HALF.z)/L.HALF.r;if(d<1){const cut=(x-L.HALF.x)*L.HN.x+(z-L.HALF.z)*L.HN.z,dome=L.HALF.h*Math.pow(1-Math.pow(d,3.6),.5);const k=1-sm(4,12,cut);y=Math.max(y,lerp(y,dome,k))}}
 /* meadows are flat */
 {const m=L.meadowAt(x,z,12);if(m)y=lerp(y,FLOOR-.3,sm(12,-2,L.meadowD(m,x,z)))}
 /* flat pads: camp, village, the grove, the landing target */
 for(const[qx,qz,r,yy]of[[L.CAMP.x,L.CAMP.z,16,FLOOR],[L.TARGET.x,L.TARGET.z,12,FLOOR],[L.GROVE.x,L.GROVE.z,L.GROVE.r,FLOOR+.5],[94,-100,44,FLOOR]]){const d=Math.hypot(x-qx,z-qz);if(d<r+10)y=lerp(y,yy,sm(r+10,r-4,d))}
 /* Tunnel View */
 {const v=L.VIEW,d=Math.hypot(x-v.x,z-v.z);if(d<70)y=lerp(y,v.y,sm(56,v.r,d))}
 /* wave rocks: a quarter pipe turned all the way round. Broken rock at a wall foot is cleared off the skirt first */
 for(const[qx,qz,R,H]of L.WAVES){const d=Math.hypot(x-qx,z-qz);if(d>R+6)continue;if(y<FLOOR+12)y=lerp(y,Math.min(y,FLOOR),sm(R+6,R,d));if(d<R){const u=clamp((R-d)/(R*.72),0,1);y=Math.max(y,FLOOR+H*(1-Math.sqrt(1-u*u*PK*PK))/PN+sm(R*.3,0,d)*.6)}}
 /* humps to jump from any side */
 for(const[qx,qz,R,H]of L.HUMPS){const d=Math.hypot(x-qx,z-qz)/R;if(d<1)y+=H*Math.pow(1-d*d,1.5)}
 /* water */
 {const d=L.waterSd(x,z);if(d<14&&y<14){if(d<0)y=Math.max(d*.62,-4.6)-.15;else y=Math.min(y,lerp(.35,y,sm(0,13,d)))}}
 return y}
each((i,x,z)=>h[i]=height(x,z));
/* rain carves the high ground a little so the rim is not flat */
const h0=h.slice();
{const r=rng(5);for(let n=0;n<26000;n++){let x=r()*(NX-3)+1,z=r()*(NZ-3)+1;if(h[((z|0)*W)+(x|0)]<40)continue;
  let dx=0,dz=0,v=1;for(let k=0;k<26;k++){const i=x|0,j=z|0,f=x-i,q=z-j,a=j*W+i,A=h[a],B=h[a+1],C=h[a+W],D=h[a+W+1];
   const gx=(B-A)*(1-q)+(D-C)*q,gz=(C-A)*(1-f)+(D-B)*f;dx=dx*.3-gx;dz=dz*.3-gz;const l=Math.hypot(dx,dz);if(l<1e-4)break;dx/=l;dz/=l;const nx=x+dx,nz=z+dz;if(nx<1||nz<1||nx>NX-2||nz>NZ-2)break;
   const X=X0+x*CELL,Z=Z0+z*CELL,sheer=(X>L.ELCAP.x0-6&&X<L.ELCAP.x1+6&&Z<-90)||Math.hypot(X-L.HALF.x,Z-L.HALF.z)<L.HALF.r+6||(X>L.GLACIER.x0-6&&X<L.GLACIER.x1+6&&Z>96);
   if(!sheer&&A>40){const take=.16*v*(1-k/26);h[a]-=take*(1-f)*(1-q);h[a+1]-=take*f*(1-q);h[a+W]-=take*(1-f)*q;h[a+W+1]-=take*f*q}x=nx;z=nz;v=Math.min(v+.1,2)}}}
settle(h,h0,W);
const at=(x,z)=>{const u=clamp((x-X0)/CELL,0,NX-.001),v=clamp((z-Z0)/CELL,0,NZ-.001),i=u|0,j=v|0,f=u-i,g=v-j,a=j*W+i;return f+g<1?h[a]+(h[a+1]-h[a])*f+(h[a+W]-h[a])*g:h[a+W+1]+(h[a+W]-h[a+W+1])*(1-f)+(h[a+1]-h[a+W+1])*(1-g)};
/* roads are graded; trails smoothed underfoot; bridge feet level */
const roadD=new Float32Array(N).fill(99);
for(const r of L.ROADS){for(let k=1;k<r.p.length;k++){const a=r.p[k-1],b=r.p[k],R=14,i0=clamp(((Math.min(a[0],b[0])-R-X0)/CELL)|0,0,NX),i1=clamp(((Math.max(a[0],b[0])+R-X0)/CELL)|0,0,NX),j0=clamp(((Math.min(a[1],b[1])-R-Z0)/CELL)|0,0,NZ),j1=clamp(((Math.max(a[1],b[1])+R-Z0)/CELL)|0,0,NZ);
  for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){const q=j*W+i,d=segD(X0+i*CELL,Z0+j*CELL,a,b);if(d<roadD[q])roadD[q]=d}}}
each((i,x,z)=>{if(roadD[i]<10&&h[i]>.3&&h[i]<12)h[i]=lerp(FLOOR,h[i],sm(4.6,10,roadD[i]))});
for(let k=0;k<3;k++){const c=h.slice();each((i,x,z)=>{if(x<X0+6||x>X1-6||z<Z0+6||z>Z1-6)return;const d=L.trailD(x,z);if(d<4.5&&h[i]>.3&&h[i]<30&&L.waveD(x,z)>2&&L.humpD(x,z)>1){const a=(c[i-1]+c[i+1]+c[i-W]+c[i+W]+c[i]*2)/6;h[i]=lerp(a,h[i],sm(2,4.5,d))}})}
each((i,x,z)=>{for(const d of L.DECKS)for(const e of[d.a,d.b]){const q=Math.hypot(x-e[0],z-e[1]);if(q<9&&h[i]>.3)h[i]=lerp(FLOOR,h[i],sm(5,9,q))}});
/* the quarter pipes round the RC ground */
each((i,x,z)=>{h[i]=L.RCP.on(x,z,h[i])});
/* holes too narrow to be anything but a mistake */
plug(h,W,i=>L.waterSd(px(i),pz(i))<6||h[i]<3.4,1500,1.2);
/* ---------- light: sun shadows and soft occlusion ---------- */
const slope=(x,z)=>Math.hypot(at(x+1.3,z)-at(x-1.3,z),at(x,z+1.3)-at(x,z-1.3))/2.6;
const ao=new Float32Array(N);each((i,x,z)=>{let o=0;for(let a=0;a<12;a++){let m=0;for(const r of[4,9,18,34])m=Math.max(m,(at(x+Math.cos(a*.5236)*r,z+Math.sin(a*.5236)*r)-h[i])/r);o+=Math.atan(m)/1.571}ao[i]=1-o/12});
const sunTan=SUN[1]/Math.hypot(SUN[0],SUN[2]),sx=SUN[0]/Math.hypot(SUN[0],SUN[2]),sz=SUN[2]/Math.hypot(SUN[0],SUN[2]);
/* ---------- what grows and lies where ---------- */
const nearRoad=(x,z)=>roadD[Math.round((x-X0)/CELL)+W*Math.round((z-Z0)/CELL)];
const deckD=(x,z)=>{let d=99;for(const k of L.DECKS)d=Math.min(d,segD(x,z,k.a,k.b)-k.hw);return d};
const clear=(x,z,m)=>L.RCP.D(x,z)<2||nearRoad(x,z)<m+4||L.trailD(x,z)<m||deckD(x,z)<m+1||L.waveD(x,z)<4||L.humpD(x,z)<2.5||L.SPOTS.some(s=>Math.hypot(x-s.x,z-s.z)<9)||Math.hypot(x-L.CAMP.x,z-L.CAMP.z)<15||Math.hypot(x-L.TARGET.x,z-L.TARGET.z)<13||L.VILLAGE.some(v=>Math.hypot(x-v[0],z-v[1])<8)||Math.hypot(x-L.TUNNELTREE.x,z-L.TUNNELTREE.z)<10||Math.hypot(x-L.VIEW.x,z-L.VIEW.z)<L.VIEW.r+2;
const lists={};const put=(t,x,z,s,r,c=0)=>{(lists[t]=lists[t]||[]).push([x,z,s,r,c])};
const R=rng(77);
function forest(x,z,y){const n=fbm(x*.03+4,z*.03);let f=0;
 const zn=L.northEdge(x),zs=L.southEdge(x),wallD=Math.min(z-zn,zs-z);
 if(y<14){f=sm(.50,.72,n)*.85;f=Math.max(f,sm(30,8,wallD)*(.34+n*.5));                /* thick along the foot of the walls */
  if(L.waterSd(x,z)<16)f=Math.max(f*.6,sm(.45,.65,noise(x*.06,z*.06))*.55);if(L.meadowAt(x,z,6))f=0}
 else f=sm(.40,.66,n)*.62;
 return f}
{const st=5.4;for(let a=X0+7;a<X1-7;a+=st)for(let b=Z0+7;b<Z1-7;b+=st){const x=a+(R()-.5)*st*.95,z=b+(R()-.5)*st*.95,y=at(x,z),q=R();if(y<1.4)continue;const s=slope(x,z);if(s>1.2||clear(x,z,3.4))continue;const f=forest(x,z,y),grove=Math.hypot(x-L.GROVE.x,z-L.GROVE.z)<L.GROVE.r;
  if(grove){if(q<.07)put('sequoia',x,z,.8+R()*.45,R());else if(q<.34)put('fern',x,z,.8+R()*.8,R());else if(q<.42)put('cedar',x,z,.7+R()*.4,R());continue}
  if(q<f){const nearRiver=L.waterSd(x,z)<20,shelf=y>30;
   if(shelf)put(R()<.6?'pine':'fir',x,z,.55+R()*.55,R());
   else if(nearRiver)put(R()<.45?'cotton':R()<.6?'oak':'cedar',x,z,.75+R()*.45,R(),R()<.45?1:0);
   else if(R()<.14)put('oak',x,z,.8+R()*.5,R(),R()<.3?1:0);else if(R()<.10)put('dogwood',x,z,.8+R()*.4,R());else put(R()<.42?'pine':R()<.6?'cedar':'fir',x,z,.75+R()*.75,R())}
  if(y<14&&f>.3&&R()<.35)put('fern',x+(R()-.5)*4,z+(R()-.5)*4,.6+R()*.8,R())}}
/* wildflowers and grass tufts in the meadows */
for(const m of L.MEADOWS){const x0=m.r?m.x-m.r:m.x0,x1=m.r?m.x+m.r:m.x1,z0=m.r?m.z-m.r:m.z0,z1=m.r?m.z+m.r:m.z1;for(let x=x0;x<x1;x+=3.3)for(let z=z0;z<z1;z+=3.3){const X=x+(R()-.5)*3,Z=z+(R()-.5)*3;if(L.meadowD(m,X,Z)>-1||L.trailD(X,Z)<2.5||nearRoad(X,Z)<6)continue;const n=noise(X*.11,Z*.11);if(R()<.4)put('flower',X,Z,.7+R()*.6,R(),n>.55?1:n>.4?2:0);else if(R()<.25)put('tuft',X,Z,.7+R()*.7,R())}}
/* boulders: talus under the walls, river stones */
for(let k=0;k<20000;k++){const x=X0+8+R()*(X1-X0-16),z=Z0+8+R()*(Z1-Z0-16),y=at(x,z),s=slope(x,z);if(y<-1.2||y>34||clear(x,z,2.6))continue;
 const foot=Math.min(Math.abs(z-L.northEdge(x)-4),Math.abs(z-L.southEdge(x)+4))<7,shore=y<1.2&&y>-.8;
 if((foot&&s<1.3&&R()<.34)||(shore&&R()<.13)||(y<14&&R()<.006))put('rock',x,z,.45+R()*R()*(foot?3:1.6),R())}
/* ---------- colour ---------- */
const hex=c=>[(c>>16&255)/255,(c>>8&255)/255,(c&255)/255],mix=(a,b,t)=>[lerp(a[0],b[0],t),lerp(a[1],b[1],t),lerp(a[2],b[2],t)];
const K=Object.fromEntries(Object.entries({floor:0x4a7a40,floor2:0x6b9446,meadow:0xb9b455,meadow2:0xd9c264,sand:0xe6d2a4,wetsand:0xbfa47e,granite:0xd9d2c4,granite2:0xc2bdb6,warm:0xd9b58a,streak:0x6f6a70,moss:0x7f9a50,duff:0x9a6a46,duff2:0x84583c,bed:0x4f8a84,snow:0xf5f2ee,pipe:0xcfc6b8}).map(([k,v])=>[k,hex(v)]));
const col=new Uint8Array(N*3),typ=new Uint8Array(N);
each((i,x,z)=>{const y=h[i],s=slope(x,z),n=fbm(x*.055,z*.055),n2=noise(x*.23,z*.23);let t=0;
 const f=forest(x,z,y);let c=mix(K.floor2,K.meadow,sm(.36,.62,n));c=mix(c,K.floor,clamp(f*1.3,0,1)*.8);
 {const m=L.meadowAt(x,z,3);if(m){c=mix(c,mix(K.meadow,K.meadow2,sm(.42,.62,fbm(x*.08+3,z*.08))),sm(3,-4,L.meadowD(m,x,z)));t=6}}
 if(y>24){c=mix(c,mix(K.granite,K.granite2,n2),sm(.50,.36,fbm(x*.03+9,z*.03))*.9)}
 if(s>.95){const k=sm(.95,1.4,s);let r=mix(K.granite,K.granite2,sm(.35,.65,noise(x*.05+y*.01,y*.04)));
   r=mix(r,K.warm,sm(.55,.72,noise(x*.04+11,y*.05+z*.01))*.85);                  /* rusty patches */
   r=mix(r,K.streak,sm(.66,.78,noise(x*.22+z*.08,y*.012))*.62);                    /* black water streaks */
   if(noise(x*.02,y*.16)>.70)r=mix(r,K.streak,.22);
   c=mix(c,r,k);t=3}
 {const d=L.waterSd(x,z);if(d<7&&s<.8&&y<2){c=mix(c,y<.4?K.wetsand:K.sand,1-sm(3,7,d));t=2}}
 if(Math.hypot(x-L.GROVE.x,z-L.GROVE.z)<L.GROVE.r+4){c=mix(c,mix(K.duff,K.duff2,n2),sm(L.GROVE.r+4,L.GROVE.r-10,Math.hypot(x-L.GROVE.x,z-L.GROVE.z))*sm(.34,.5,n));t=5}
 /* wave rock is banded granite; humps are bare rock on top, earth round the skirt */
 for(const[qx,qz,R,H]of L.WAVES){const d=Math.hypot(x-qx,z-qz);if(d<R&&y<FLOOR+H+3){const band=sm(.0,.5,Math.sin(y*2.1+noise(x*.12,z*.12)*3));let r=mix(K.granite,K.warm,band*.8);r=mix(r,K.streak,sm(.62,.74,noise(x*.3,z*.3))*.3);r=mix(r,hex(0xe0924e),sm(FLOOR+H*.72,FLOOR+H*.95,y)*.55);c=mix(c,r,sm(R,R-2.5,d));t=3}}
 for(const[qx,qz,R,H]of L.HUMPS){const d=Math.hypot(x-qx,z-qz)/R;if(d<1.1){c=mix(c,hex(0xc08a55),sm(1.1,.8,d)*.75);const rock=sm(.68,.42,d+(n2-.5)*.3);c=mix(c,mix(K.granite,K.warm,sm(.45,.65,n)),rock);if(d<.95)t=2}}
 if(y<0)c=mix(K.wetsand,K.bed,sm(0,2.6,-y));
 {const q=L.RCP.at(x,z);if(q&&q.e>.4&&q.v>.8){const w=q.v<q.R?sm(.8,2.4,q.v):q.v<q.R+q.q.top?1:sm(q.R+q.q.top+3,q.R+q.q.top,q.v);c=mix(c,q.v<q.R?mix(hex(0xd8b48a),hex(0xe9cfa6),sm(.4,.6,noise(x*.9,z*.12))):hex(0xb98a5c),w*sm(.4,.8,q.e))}}
 const shade=.64+.36*Math.pow(ao[i],1.4);c=c.map((v,k)=>v*lerp(shade,1,k*.12)*(.965+n2*.07));
 for(let k=0;k<3;k++)col[i*3+k]=clamp(Math.round(c[k]*255),0,255);typ[i]=t});
/* ---------- the map texture: R sun shadow, G road distance, B dashes on roads, trails elsewhere ---------- */
const MW=2048,MH=Math.round(MW*NZ/NX),MU=(X1-X0)/MW,sh=new Float32Array(MW*MH),G=new Uint8Array(MW*MH),B=new Uint8Array(MW*MH);
for(let j=0;j<MH;j++)for(let i=0;i<MW;i++){const x=X0+(i+.5)*MU,z=Z0+(j+.5)*MU,y0=at(x,z);if(y0<-.5)continue;let m=0;for(let d=1.3;d<230;d*=1.12,d+=.4){const q=at(x+sx*d,z+sz*d)-(y0+.3+sunTan*d);if(q>0){m=1;break}const soft=1+q/(d*.045+.5);if(soft>m)m=soft}sh[j*MW+i]=clamp(m,0,1)}
const HT={fir:[13,2.4],pine:[15,2.5],cedar:[11,2.3],oak:[7,3.4],cotton:[9,2.4],dogwood:[4,2],sequoia:[30,4.6],rock:[1,.9]};
function cone(x,z,height,r){const len=Math.min(height/sunTan,34),ex=-sx*len,ez=-sz*len,R=r+1.5,x0=Math.floor((Math.min(x,x+ex)-R-X0)/MU),x1=Math.ceil((Math.max(x,x+ex)+R-X0)/MU),z0=Math.floor((Math.min(z,z+ez)-R-Z0)/MU),z1=Math.ceil((Math.max(z,z+ez)+R-Z0)/MU);
 for(let j=Math.max(0,z0);j<Math.min(MH,z1);j++)for(let i=Math.max(0,x0);i<Math.min(MW,x1);i++){const qx=X0+(i+.5)*MU-x,qz=Z0+(j+.5)*MU-z,t=clamp((qx*ex+qz*ez)/(len*len),0,1),d=Math.hypot(qx-ex*t,qz-ez*t),w=r*(1-t*.86),v=(1-sm(w-.5,w+.5,d))*.92;const k=j*MW+i;if(v>sh[k])sh[k]=v}}
for(const t in HT)for(const p of lists[t]||[])cone(p[0],p[1],HT[t][0]*p[2],HT[t][1]*p[2]);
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
  if(G[j*MW+i]>150)c=[86,80,98];else if(B[j*MW+i]>170&&G[j*MW+i]<110)c=[200,150,100];if(y<0)c=[60,140,170];
  q.data[p]=clamp(c[0],0,255);q.data[p+1]=clamp(c[1],0,255);q.data[p+2]=clamp(c[2],0,255);q.data[p+3]=255}
 fs.writeFileSync(process.env.PREVIEW,PNG.sync.write(q))}
