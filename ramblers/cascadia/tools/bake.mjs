/* Builds world.bin and map.png from layout.js.  node tools/bake.mjs   (needs: npm i pngjs) */
import fs from 'fs';import path from 'path';import {createRequire} from 'module';import * as L from '../layout.js';import{plug}from'../../tools/settle.mjs';
const require=createRequire(process.env.NODE_LIBS?process.env.NODE_LIBS+'/':import.meta.url);const{PNG}=require('pngjs');
const{X0,Z0,CELL,NX,NZ,X1,Z1,SUN,clamp,lerp,sm,noise,fbm,rng,lineD,segD,HOOD}=L;
const out=path.dirname(new URL(import.meta.url).pathname)+'/..';
const W=NX+1,H=NZ+1,N=W*H,h=new Float32Array(N),px=i=>X0+(i%W)*CELL,pz=i=>Z0+((i/W)|0)*CELL;
const each=f=>{for(let i=0;i<N;i++)f(i,px(i),pz(i))};
const ridge=(x,z)=>{let a=0,q=1,s=0;for(let k=0;k<4;k++){const n=1-Math.abs(noise(x*q+k*9.1,z*q)*2-1);a+=n*n/q;s+=1/q;q*=2.05}return a/s};
/* ---------- 1. the big shapes ---------- */
const riverSd=(x,z)=>Math.abs(z-L.colZ(x))-L.colW(x)+(noise(x*.05,z*.05)-.5)*5;
const coastSd=(x,z)=>x-L.shoreX(z);                      /* + on land */
const wilSd=(x,z)=>z>L.WIL.z1?Math.max(Math.abs(x-L.WIL.x(z))-L.WIL.w*(1+.5*sm(60,90,z)),0,z>105?Math.hypot(x-L.WIL.x(105),(z-105)*.8)-25-6*noise(x*.09,z*.09):-99):Math.abs(x-L.WIL.x(z))-L.WIL.w;
const inland=(x,z)=>3.6+20*sm(-60,150,x)*sm(-175,-60,z)+4*sm(40,200,z)*sm(-300,-200,x);
const escTop=x=>66*sm(26,40,x)*(1-.62*sm(312,372,x))*(1-.2*sm(400,480,x));
const hoodD=(x,z)=>Math.hypot(x-HOOD.x,z-HOOD.z);
each((i,x,z)=>{
 let y=inland(x,z)+(fbm(x*.02,z*.02)-.5)*5;
 /* coast range and the west hills */
 {const mx=x+298+11*Math.sin(z*.026)+22*(noise(z*.03,5)-.5),b=Math.exp(-((mx/25)**2))*sm(-212,-180,z);y+=b*(15+42*ridge(x*.014+3,z*.014))}
 {const b=Math.exp(-(((x+262)/13)**2))*sm(-205,-180,z)*(1-sm(20,60,z));y+=b*13}
 /* rolling valley */
 y+=8*sm(60,140,z)*(1-sm(140,230,x))*sm(-300,-240,x)*Math.max(0,fbm(x*.014+9,z*.014)-.38)*2;
 /* Mount Hood */
 {const d=hoodD(x,z),t=1-d/HOOD.r;if(t>0){const a=Math.atan2(z-HOOD.z,x-HOOD.x),r=ridge(Math.cos(a)*2.2+5,Math.sin(a)*2.2+d*.006);
   y+=HOOD.h*(.30*t+.70*Math.pow(t,2.5))+(r-.45)*34*Math.pow(t*(1-t)*4,1.3)*(t>.5?1:sm(0,.5,t))}}
 /* foothills between */
 y+=14*sm(150,200,hoodD(x,z))*(1-sm(205,250,hoodD(x,z)))*fbm(x*.03,z*.03)*sm(60,120,x);
 /* golden hills in the dry east */
 y+=sm(395,440,x)*(1-sm(-90,-30,z))*sm(-200,-168,z)*(14+34*fbm(x*.016,z*.016+4));
 /* Smith Rock country */
 {const k=1-sm(80,130,Math.hypot((x-320)*.95,z-312));y=lerp(y,28+(fbm(x*.03,z*.03)-.5)*4,k)}
 h[i]=y});
/* ---------- 2. rain falls on it ---------- */
{const r=rng(5),g=(i)=>h[i];const drops=110000;
 for(let n=0;n<drops;n++){let x,z;do{x=r()*(NX-3)+1;z=r()*(NZ-3)+1}while(h[((z|0)*W)+(x|0)]<16&&r()<.92);
  let dx=0,dz=0,v=1,w=1,s=0;for(let k=0;k<46;k++){const i=x|0,j=z|0,f=x-i,q=z-j,a=j*W+i;const A=g(a),B=g(a+1),C=g(a+W),D=g(a+W+1);
   const gx=(B-A)*(1-q)+(D-C)*q,gz=(C-A)*(1-f)+(D-B)*f,y=A*(1-f)*(1-q)+B*f*(1-q)+C*(1-f)*q+D*f*q;
   dx=dx*.25-gx*.75;dz=dz*.25-gz*.75;const l=Math.hypot(dx,dz);if(l<1e-4)break;dx/=l;dz/=l;const nx=x+dx,nz=z+dz;if(nx<1||nz<1||nx>NX-2||nz>NZ-2)break;
   const i2=nx|0,j2=nz|0,f2=nx-i2,q2=nz-j2,b=j2*W+i2,y2=g(b)*(1-f2)*(1-q2)+g(b+1)*f2*(1-q2)+g(b+W)*(1-f2)*q2+g(b+W+1)*f2*q2,dh=y2-y;
   const cap=Math.max(-dh,.02)*v*w*3;
   if(s>cap||dh>0){const d=dh>0?Math.min(dh,s):(s-cap)*.25;s-=d;h[a]+=d*(1-f)*(1-q);h[a+1]+=d*f*(1-q);h[a+W]+=d*(1-f)*q;h[a+W+1]+=d*f*q}
   else{const d=Math.min((cap-s)*.22,-dh);s+=d;for(let o=-1;o<=1;o++)for(let p=-1;p<=1;p++)h[a+o*W+p]-=d*(o||p?.085:.32)}
   v=Math.sqrt(Math.max(.05,v*v-dh*.4));w*=.975;x=nx;z=nz}}}
/* the mountain keeps its ribs but loses the ruts, so snow rides smoothly */
for(let k=0;k<7;k++){const c=h.slice();each((i,x,z)=>{const d=Math.hypot(x-HOOD.x,z-HOOD.z);if(d<170&&x>X0+9&&x<X1-9)h[i]=lerp(h[i],(c[i-1]+c[i+1]+c[i-W]+c[i+W]+c[i]*2+(c[i-1-W]+c[i+1-W]+c[i-1+W]+c[i+1+W])*.5)/8,.85*sm(170,140,d))})}
/* ---------- 3. cliffs, gullies, canyons ---------- */
each((i,x,z)=>{let y=h[i];
 /* the south wall of the gorge: lava flows stacked in tiers */
 const T=escTop(x);if(T>1&&z>-205){let foot=L.escFoot(x);
  /* side canyon to the Punch Bowl */
  const cd=Math.min(Math.hypot(x-L.BOWL.x,z-L.BOWL.z)-L.BOWL.r-2.5,z<L.BOWL.z?Math.abs(x-L.BOWL.x-3*Math.sin(z*.09))-7-3*sm(-170,-186,z):99);
  /* alcoves the falls have cut */
  for(const p of L.POOLS)if(p.n!=='Punch Bowl')foot=Math.max(foot,p.z+Math.sqrt(Math.max(0,(p.r+3.5)**2-(x-p.x)**2))*(Math.abs(x-p.x)<p.r+3.5?1:0)-(Math.abs(x-p.x)<p.r+3.5?0:999));
  const s=Math.min(z-foot,cd<99?cd*1.0:99),single=Math.abs(x-76)<13?1:0,f=lerp(.38,.40,noise(x*.08,1)),shelf=(Math.abs(x-132)<12?6:3.2)*(1-single);
  const rim=T*(.96+.1*noise(x*.05,z*.05));
  let c=3.9+3.2*sm(-7,0,s);c=lerp(c,rim*f,sm(0,3.4,s));if(s>3.4+shelf||single)c=lerp(rim*f,rim,single?sm(.6,5,s):sm(3.4+shelf,7.2+shelf,s));if(single&&s<.6)c=3.9+3.2*sm(-7,0,s);
  const back=sm(-8,-132,z+16*(noise(x*.03,z*.03)-.5));           /* falls away gently to the south */
  c=s<0?c:Math.max(y,Math.min(c,rim)*back);
  const k=sm(26,34,x)*(1-sm(330,380,x));
  y=lerp(y,c,k*sm(-205,-198,z));
  if(s<0&&k>0)y=lerp(y,c,k)}
 /* Bowl rim: a ring of rock to dive from */
 {const d=Math.hypot(x-L.BOWL.x,z-L.BOWL.z);if(d<L.BOWL.r+16){const gap=z<L.BOWL.z&&Math.abs(x-L.BOWL.x)<8;const w=8+22*sm(L.BOWL.r-.6,L.BOWL.r+3.4,d);if(!gap)y=lerp(w,y,sm(L.BOWL.r+7,L.BOWL.r+16,d));else if(d<L.BOWL.r+2)y=8}}
 /* Washington shore */
 {const s=(L.colZ(x)-L.colW(x))-z;if(s>-4&&x>-330){const wet=1-sm(330,430,x),top=lerp(24,46,fbm(x*.017,2))*sm(-330,-250,x);y=3.4+sm(4,10,s)*top*.45*(.6+wet*.4)+sm(13,20,s)*top*.55+sm(20,70,s)*18*fbm(x*.03,z*.03)}
  const d=Math.hypot(x-L.BEACON.x,z-L.BEACON.z)/L.BEACON.r;if(d<1.05)y=Math.max(y,4+L.BEACON.h*(1-sm(.62,1,d+(noise(x*.3,z*.3)-.5)*.12))*(.86+.2*noise(x*.16,z*.16)))}
 {const d=hoodD(x,z);if(d<190){const t=lerp(L.hoodY(x,z)+(fbm(x*.045,z*.045)-.5)*4.5*sm(16,40,d),y,sm(142,188,d));y=t;const q=Math.hypot(x-HOOD.x-Math.cos(5.55)*23,z-HOOD.z-Math.sin(5.55)*23);if(q<9)y+=17*(1-sm(2,9,q+(noise(x*.4,z*.4)-.5)*3))}}
 /* Hood: steep half-pipe gullies cut by melt */
 for(const g of L.GULLIES){const d=lineD(x,z,g);if(d<17){const e=Math.min(1,Math.hypot(x-g[0][0],z-g[0][1])/22,Math.hypot(x-g[g.length-1][0],z-g[g.length-1][1])/26);y+=e*(-5.5*(1-sm(0,10.5,d))+2.4*Math.exp(-(((d-12.5)/2.4)**2)))}}
 /* the Crooked River canyon and the spires */
 {const d=lineD(x,z,L.CROOK),nb=(noise(x*.09,z*.09)-.5)*4;if(d<34){const e=d+nb;y=lerp(16.2,y,sm(16,21,e))+(e<21&&e>16?0:0)}
  let sp=0;for(const[sx,sz,r,t]of L.SPIRES){const a=Math.atan2(z-sz,x-sx),rr=r*(.9+.16*Math.sin(a*5+sx)+.1*Math.sin(a*9+sz)),q=Math.hypot(x-sx,z-sz)/rr;if(q<1.02)sp=Math.max(sp,t*(1-sm(.62,1,q))*(.90+.10*(1-sm(0,.62,q))+.06*noise(x*.4,z*.4)*sm(.5,.75,q)))}
  if(sp>0)y=Math.max(y,20+sp);
  /* scree below the wall */
  let ds=99;for(const s of L.SPIRES)if(!s[4]||s[4][0]!=='M')ds=Math.min(ds,Math.hypot(x-s[0],z-s[1])-s[2]);if(ds>0&&ds<16&&d>10)y=Math.max(y,24+8*(1-ds/16))}
 /* sea stacks and the lighthouse head */
 {let sp=-99;for(const[sx,sz,r,t]of L.HAYSTACK){const a=Math.atan2(z-sz,x-sx),q=Math.hypot(x-sx,z-sz)/(r*(.92+.14*Math.sin(a*3+sx)));if(q<1.3)sp=Math.max(sp,-3+(t+3)*Math.pow(1-sm(.12,1.18,q),.8))}
  h[i]=y;if(sp>-50)h[i]=Math.max(y,sp);y=h[i]}
});
/* ---------- 4. water ---------- */
const lakeY=new Float32Array(N);
each((i,x,z)=>{let y=h[i];const cs=coastSd(x,z);
 /* beach and sea bed */
 const head=Math.exp(-(((z+118)/17)**2))+Math.exp(-(((z-215)/18)**2));
 if(cs<34){const bluff=lerp(sm(16,30,cs),sm(1,7,cs)*1.0,clamp(head*1.4,0,1)),land=Math.max(y,3.2)+head*17*sm(0,8,cs)*(1-sm(26,34,cs)),beach=.5+cs*.095;y=cs>0?lerp(beach,land,bluff):Math.max(cs*.14,-9)}
 if(cs<4)for(const[sx,sz,r,t]of L.HAYSTACK){const a=Math.atan2(z-sz,x-sx),q=Math.hypot(x-sx,z-sz)/(r*(.92+.14*Math.sin(a*3+sx)));if(q<1.3)y=Math.max(y,-4+(t+4)*Math.pow(1-sm(.12,1.18,q),.8))}
 {const d=riverSd(x,z);if(d<9&&!(z<L.colZ(x)&&Math.hypot(x-L.BEACON.x,z-L.BEACON.z)<L.BEACON.r)){const b=d>0?lerp(.45,y,sm(1.5,9,d)):Math.max(d*.32,-8);y=cs>0?b:Math.min(y,b)}}
 /* the kite sandbar at Hood River */
 {const q=Math.hypot((x-352)/20,(z+214)/8);if(q<1.4)y=Math.max(y,lerp(1.1,-3,sm(.55,1.4,q)))}
 {const d=wilSd(x,z);if(z>-226&&z<150&&d<10){const up=z>L.WIL.z1+2;const lvl=up?11:0;if(up){y=d>0?lerp(12.4,Math.max(y,12.4),sm(0,10,d)):8.5}else{const b=d>0?lerp(1.2,Math.max(y,3.6),sm(0,3.5,d)):Math.max(d*.6,-7);y=b}if(up&&d<2)lakeY[i]=11}}
 {const d=lineD(x,z,L.CROOK),nb=(noise(x*.09,z*.09)-.5)*3;let w=9;const dive=Math.hypot(x-279,z-292);if(dive<20)w=12;
  if(d+nb<w+4&&!L.SPIRES.some(s=>Math.hypot(x-s[0],z-s[1])<s[2]*1.0)){y=lerp(dive<18?5:9.5,Math.max(15.3,Math.min(y,16.6)),sm(w-5,w+3,d+nb))}if(d+nb<w+4)lakeY[i]=L.CROOKY}
 for(const p of L.POOLS){const d=Math.hypot(x-p.x,z-p.z);if(d>p.r+9)continue;if(d<p.r+2.4)lakeY[i]=p.y;const deep=p.n==='Punch Bowl'?9:4.5;if(d<p.r)y=Math.min(y,p.y+.5-deep*(1-sm(p.r*.45,p.r,d)));else if(p.n!=='Punch Bowl')y=Math.max(y,lerp(p.y+.55,y,sm(p.r+4,p.r+9,d)))}
 h[i]=y});
/* the bowl drains to the river */
/* ---------- 5. roads are graded, town is flat ---------- */
const at=(x,z)=>{const u=clamp((x-X0)/CELL,0,NX-.001),v=clamp((z-Z0)/CELL,0,NZ-.001),i=u|0,j=v|0,f=u-i,g=v-j,a=j*W+i;return f+g<1?h[a]+(h[a+1]-h[a])*f+(h[a+W]-h[a])*g:h[a+W+1]+(h[a+W]-h[a+W+1])*(1-f)+(h[a+1]-h[a+W+1])*(1-g)};
each((i,x,z)=>{for(const c of[...L.CITY,{x0:L.SK.x0-3,x1:L.SK.x1+5,z0:L.SK.z0-3,z1:L.SK.z1+7}]){const d=Math.max(c.x0-x,x-c.x1,c.z0-z,z-c.z1);if(d<14&&wilSd(x,z)>1.5&&riverSd(x,z)>2)h[i]=lerp(L.CITYY,h[i],sm(2,14,d))}
 {const d=L.dogD(x,z);if(d<9&&riverSd(x,z)>2)h[i]=lerp(L.parkY(x,z),h[i],sm(0,9,d))}
 {const q=L.TULIP,d=Math.max(q.x0-x,x-q.x1,q.z0-z,z-q.z1);if(d<20)h[i]=lerp(12+3*Math.sin(x*.03)*Math.cos(z*.04),h[i],sm(0,20,d))}
});
const roadD=new Float32Array(N).fill(99),profs=[];
for(const r of L.ROADS){if(r.st)continue;const p=r.p;let y=p.map(q=>at(q[0],q[1]));const n=p.length;
 for(let k=0;k<70;k++){const c=y.slice();for(let i=1;i<n-1;i++)y[i]=(c[i-1]+c[i]*2+c[i+1])/4}
 y=y.map(v=>Math.max(v,3.4));profs.push({p,y})}
/* roads that meet share a height */
for(let k=0;k<3;k++)for(const a of profs)for(const e of[0,a.p.length-1]){for(const b of profs){if(a===b)continue;let bi=-1,bd=7;b.p.forEach((q,i)=>{const d=Math.hypot(q[0]-a.p[e][0],q[1]-a.p[e][1]);if(d<bd){bd=d;bi=i}});if(bi>=0){const d=b.y[bi]-a.y[e];for(let i=0;i<14&&i<a.p.length;i++){const j=e?a.p.length-1-i:i;a.y[j]+=d*(1-i/14)}}}}
for(const a of profs)for(const e of[0,a.p.length-1])if(L.inCity(...a.p[e],3)||Math.hypot(a.p[e][0]+20,a.p[e][1]+96)<6)for(let i=0;i<8;i++){const j=e?a.p.length-1-i:i;a.y[j]=lerp(L.CITYY,a.y[j],i/8)}
{const best=new Float32Array(N).fill(99),ry=new Float32Array(N);
 for(const{p,y}of profs)for(let k=1;k<p.length;k++){const a=p[k-1],b=p[k],R=22,i0=clamp(((Math.min(a[0],b[0])-R-X0)/CELL)|0,0,NX),i1=clamp(((Math.max(a[0],b[0])+R-X0)/CELL)|0,0,NX),j0=clamp(((Math.min(a[1],b[1])-R-Z0)/CELL)|0,0,NZ),j1=clamp(((Math.max(a[1],b[1])+R-Z0)/CELL)|0,0,NZ);
  for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){const x=X0+i*CELL,z=Z0+j*CELL,dx=b[0]-a[0],dz=b[1]-a[1],t=clamp(((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz),0,1),d=Math.hypot(x-a[0]-dx*t,z-a[1]-dz*t),q=j*W+i;if(d<best[q]){best[q]=d;ry[q]=lerp(y[k-1],y[k],t)}}}
 for(let i=0;i<N;i++){roadD[i]=best[i];if(best[i]<20&&h[i]>.3){const steep=Math.abs(h[i]-ry[i]),w=6+clamp(steep*1.3,3,13);h[i]=lerp(ry[i],h[i],sm(5.6,w,best[i]))}}}
/* trails are smoothed underfoot */
for(let k=0;k<3;k++){const c=h.slice();each((i,x,z)=>{for(const t of L.TRAILS){const d=lineD(x,z,t.p);if(d<4&&x>X0+9&&x<X1-9&&z>Z0+9&&z<Z1-9&&h[i]>.6&&!lakeY[i]){const a=(c[i-1]+c[i+1]+c[i-W]+c[i+W]+c[i]*2)/6;h[i]=lerp(a,h[i],sm(1.5,4,d))}}})}
/* the skatepark sits in a pit so its own concrete shows; bridge feet stay level */
each((i,x,z)=>{if(L.inSkate(x,z,-3))h[i]=1.2;else if(L.inSkate(x,z,1.5))h[i]=L.CITYY-.06;
 for(const d of L.DECKS)for(const e of[d.a,d.b]){const q=Math.hypot(x-e[0],z-e[1]);if(q<9&&d.k==='truss')h[i]=lerp(e===d.a?5:(d.yb||5),h[i],sm(4,9,q))}
 if(x<X0+8||x>X1-8||z>Z1-8||z<Z0+8){/* edges */}});
/* a lodge terrace */
{const y=at(250,112);each((i,x,z)=>{const d=Math.hypot((x-250)/1.4,z-108);if(d<18)h[i]=lerp(y,h[i],sm(9,18,d))})}
/* the quarter pipes round the RC ground */
each((i,x,z)=>{h[i]=L.RCP.on(x,z,h[i])});
/* holes too narrow to be anything but a mistake */
plug(h,W,i=>Math.hypot(px(i)-320,pz(i)-312)>130&&(h[i]<10||px(i)>50&&px(i)<270&&pz(i)>-200&&pz(i)<-95),260,1.5);
/* ---------- 6. light: sun shadows and soft occlusion ---------- */
const slope=(x,z)=>Math.hypot(at(x+1.3,z)-at(x-1.3,z),at(x,z+1.3)-at(x,z-1.3))/2.6;
const ao=new Float32Array(N);each((i,x,z)=>{let o=0;for(let a=0;a<12;a++){let m=0;for(const r of[4,9,18,34])m=Math.max(m,(at(x+Math.cos(a*.5236)*r,z+Math.sin(a*.5236)*r)-h[i])/r);o+=Math.atan(m)/1.571}ao[i]=1-o/12});
const sunTan=SUN[1]/Math.hypot(SUN[0],SUN[2]),sx=SUN[0]/Math.hypot(SUN[0],SUN[2]),sz=SUN[2]/Math.hypot(SUN[0],SUN[2]);
/* ---------- 7. what grows and lies where ---------- */
const nearRoad=(x,z)=>{const i=Math.round((x-X0)/CELL)+W*Math.round((z-Z0)/CELL);return roadD[i]};
const trailD=(x,z)=>{let d=99;for(const t of L.TRAILS)d=Math.min(d,lineD(x,z,t.p));return d};
const deckD=(x,z)=>{let d=99;for(const k of L.DECKS)d=Math.min(d,segD(x,z,k.a,k.b)-k.hw);return d};
const wet=(x,z)=>clamp(1-sm(290,400,x),0,1)*(1-sm(150,260,Math.max(0,z))*.35);
const isSmith=(x,z)=>Math.hypot((x-320)*.95,z-312)<120;
const snowLine=(x,z)=>46+10*(noise(x*.05,z*.05)-.5)-8;
const snowy=(x,z,y)=>{const d=hoodD(x,z);return d<HOOD.r?sm(-3,3,y-snowLine(x,z))*sm(-104,-88,z+10*(noise(x*.07,z*.07)-.5)):0};
function forest(x,z,y){
 if(isSmith(x,z))return 0;const n=fbm(x*.03+4,z*.03);let f=0;
 f=Math.max(f,Math.exp(-(((x+296)/34)**2))*(.75+.3*n));                       /* coast range */
 if(z<L.colZ(x))f=Math.max(f,wet(x,z)*(.35+n*.8));                             /* Washington */
 f=Math.max(f,wet(x,z)*(.45+n*.7)*sm(20,44,x+n*20-10)*sm(-10,-60,z+n*50-25));                             /* gorge */
 {const d=hoodD(x,z);if(d<215)f=Math.max(f,(.35+n*.75)*(1-snowy(x,z,y))*sm(215,190,d))}
 f=Math.max(f,sm(.56,.7,n)*.75*sm(-320,-250,x));                               /* valley groves */
 if(x>-262-14&&x<-246&&z<20)f=.8;
 f*=1-.82*sm(322,340,x+n*20-10)*sm(-40,-80,z);if(x>400)f*=.25;
 {const d=hoodD(x,z)*L.hoodK(Math.atan2(z-HOOD.z,x-HOOD.x));f*=1-.97*(1-sm(128,150,d))}
 return clamp(f,0,.95)}
const clear=(x,z,m)=>L.RCP.D(x,z)<2||L.inSkate(x,z,6)||diveTop(x,z)||nearRoad(x,z)<m+4||trailD(x,z)<m||deckD(x,z)<m+1||L.inCity(x,z,2)||L.inDog(x,z,2)||L.inR(L.TULIP,x,z,3)||L.inR(L.VINE,x,z,3)||L.inR(L.ORCH,x,z,2)||L.KICKS.some(k=>Math.hypot(x-k[0],z-k[1])<9||segD(x,z,[k[0]+Math.sin(k[2])*(k[6]==='snow'?26:0),k[1]+Math.cos(k[2])*(k[6]==='snow'?26:0)],[k[0]-Math.sin(k[2])*(k[6]==='snow'?52:30),k[1]-Math.cos(k[2])*(k[6]==='snow'?52:30)])<(k[6]==='snow'?11:5))||L.GULLIES.some(g=>lineD(x,z,g)<15)||L.SPOTS.some(s=>Math.hypot(x-s.x,z-s.z)<9)||Math.hypot((x-250)/1.5,z-104)<20||Math.hypot(x+388,z+118)<14;
/* open ground all round the rim of the high dive, so you can see to run and jump */
function diveTop(x,z){const d=Math.hypot(x-L.BOWL.x,z-L.BOWL.z);return d<54&&at(x,z)>17}
const lists={};const put=(t,x,z,s,r,c=0)=>{(lists[t]=lists[t]||[]).push([x,z,s,r,c])};
const R=rng(77);
{const st=6.4;for(let a=X0+9;a<X1-9;a+=st)for(let b=Z0+9;b<Z1-9;b+=st){const x=a+(R()-.5)*st*.95,z=b+(R()-.5)*st*.95,y=at(x,z),q=R();if(y<1.4||coastSd(x,z)<14)continue;const wl=lakeY[Math.round((x-X0)/CELL)+W*Math.round((z-Z0)/CELL)];if(wl&&y<wl+.6)continue;
  const s=slope(x,z);if(s>1.25)continue;if(clear(x,z,4))continue;const f=forest(x,z,y),sn=snowy(x,z,y);
  if(q<f){if(sn>.25)put('snowfir',x,z,.75+R()*.6,R());else if(x<-250&&coastSd(x,z)<46)put('spruce',x,z,.7+R()*.5,R());else if(x>385)put('pine',x,z,.8+R()*.5,R());
   else if(R()<(y<14?.30:.10))put('maple',x,z,.7+R()*.6,R(),R()<.3?1:0);else put('fir',x,z,.72+R()*.85,R())}
  else if(sn>.8&&y<92&&R()<.018)put('snowfir',x,z,.6+R()*.5,R());
  else if(isSmith(x,z)&&R()<.17)put(R()<.62?'juniper':'pine',x,z,.65+R()*.55,R());
  else if(isSmith(x,z)&&R()<.4)put('sage',x,z,.7+R()*.7,R());
  else if(x>375&&z<-40&&R()<.10)put(R()<.75?'sage':'pine',x,z,.7+R()*.6,R());
  if(sn<.2&&!isSmith(x,z)&&x<390&&f>.35&&R()<.55)put('fern',x+(R()-.5)*5,z+(R()-.5)*5,.7+R()*.8,R())}}
/* rocks: talus, river boulders, snow rocks */
for(let k=0;k<26000;k++){const x=X0+10+R()*(X1-X0-20),z=Z0+10+R()*(Z1-Z0-20),y=at(x,z),s=slope(x,z);if(y<-1.5||clear(x,z,3))continue;
 const smth=isSmith(x,z),nearEsc=x>30&&x<330&&Math.abs(z-L.escFoot(x)+4)<5,shore=y<1.4&&y>-1&&x>-340;
 if((smth&&s<1&&R()<.35)||(nearEsc&&R()<.5)||(shore&&R()<.2)||(hoodD(x,z)<60&&s>.55&&s<1&&R()<.05)||(coastSd(x,z)<12&&coastSd(x,z)>-8&&Math.abs(z+118)<26&&R()<.6))put(smth?'tuff':'rock',x,z,.5+R()*R()*2.2,R())}
for(let k=0;k<70;k++){const z=-190+R()*560,x=L.shoreX(z)+15+R()*7;if(!clear(x,z,2))put('drift',x,z,.7+R()*.8,R())}
/* farms */
for(let x=L.TULIP.x0+1.3;x<L.TULIP.x1;x+=2.6)for(let z=L.TULIP.z0+1;z<L.TULIP.z1;z+=2.5){if(nearRoad(x,z)<5.5)continue;put('tulip',x,z,.9+R()*.3,R(),Math.floor((x-L.TULIP.x0)/7.8)%6)}
for(let x=L.VINE.x0;x<L.VINE.x1;x+=5)for(let z=L.VINE.z0;z<L.VINE.z1;z+=4)if(nearRoad(x,z)>7&&at(x,z)>1.2&&wilSd(x,z)>4)put('vine',x,z,1,.25);
for(let x=L.ORCH.x0;x<L.ORCH.x1;x+=7.5)for(let z=L.ORCH.z0;z<L.ORCH.z1;z+=7)if(nearRoad(x,z)>7&&trailD(x,z)>4)put('pear',x+(R()-.5),z+(R()-.5),.8+R()*.3,R());
/* street trees */
for(const[x0,x1]of[[-246,-186],[-146,-66]])for(let z=-176;z<8;z+=12)for(const x of x0<-200?[-231,-213,-196]:[-114,-95,-75]){if(L.inSkate(x,z,7)||L.inDog(x+4.6,z,3)||deckD(x,z)<3||L.KICKS.some(k=>segD(x,z,k,[k[0]-Math.sin(k[2])*30,k[1]-Math.cos(k[2])*30])<3.5))continue;if(R()<.62)put('street',x+4.6,z,.8+R()*.35,R(),R()<.35?1:0)}
/* ---------- 8. colour ---------- */
const hex=c=>[(c>>16&255)/255,(c>>8&255)/255,(c&255)/255],mix=(a,b,t)=>[lerp(a[0],b[0],t),lerp(a[1],b[1],t),lerp(a[2],b[2],t)];
const K=Object.fromEntries(Object.entries({floor:0x47713f,floor2:0x5f8a43,moss:0x7da046,meadow:0xa5b955,wheat:0xdcb65c,wheat2:0xc99a4c,sand:0xe9d3a2,wetsand:0xc3a783,snow:0xf5f2ee,snow2:0xe4ebf4,basalt:0x5d5560,basalt2:0x7a6d6b,mossrock:0x6f8741,tuff:0xd8743f,tuff2:0xeda768,tuff3:0xb9503a,volc:0x7a6a72,volc2:0x9c7f78,city:0xc9bba6,mud:0x8a6245,bed:0x3f7d84,coast:0x6c6a5e,rim:0x6a4f4c,dry:0xd3b071,soil:0x9b7a4e}).map(([k,v])=>[k,hex(v)]));
const TUL=[0xe5383b,0xffc53d,0xf28ab2,0x8a3a8f,0xff7f32,0xfbeee0].map(hex);
const col=new Uint8Array(N*3),typ=new Uint8Array(N);
each((i,x,z)=>{const y=h[i],s=slope(x,z),n=fbm(x*.055,z*.055),n2=noise(x*.23,z*.23),w=wet(x,z);let c,t=0;
 const f=forest(x,z,y);
 c=mix(K.floor2,K.meadow,sm(.35,.65,n));c=mix(c,K.floor,clamp(f*1.3,0,1)*.85);
 const dry=clamp(sm(372,425,x)*(1-sm(-70,0,z))+(isSmith(x,z)?1-sm(95,120,Math.hypot((x-320)*.95,z-312)):0)+sm(200,300,z)*sm(120,210,x)*.7,0,1);
 c=mix(c,mix(K.wheat,K.wheat2,n2*.7),dry);
 const sm_=isSmith(x,z);
 if(s>1){const k=sm(.95,1.35,s);let r;if(sm_){const spire=y>31||L.SPIRES.some(q=>Math.hypot(x-q[0],z-q[1])<q[2]*1.15);r=spire?mix(K.tuff,K.tuff2,sm(.35,.7,noise((x+z)*.14,y*.03))):K.rim;if(spire&&noise(x*.13+z*.09,y*.10)>.66)r=mix(r,K.tuff3,.7);if(spire)r=mix(r,K.tuff2,sm(70,95,y)*.5)}
  else if(hoodD(x,z)<HOOD.r&&y>44)r=mix(K.volc,K.volc2,n2);
  else if(coastSd(x,z)<40||x<-385)r=mix(K.coast,K.basalt2,n2);
  else r=mix(mix(K.basalt,K.basalt2,n2),K.mossrock,w*sm(.42,.62,noise(x*.11,y*.07+z*.02)));
  c=mix(c,r,k);t=3}
 {const sn=snowy(x,z,y);if(sn>0){const k=sn*(1-sm(1.5,2.2,s)*.85);c=mix(c,mix(K.snow,K.snow2,n2*.7),k);if(k>.5)t=1}}
 {const cs=coastSd(x,z);if(cs<17&&s<.8&&y<4){c=mix(c,mix(K.wetsand,K.sand,sm(.3,1.3,y)),1-sm(12,17,cs));t=2}
  for(const q of L.HAYSTACK){const d=Math.hypot(x-q[0],z-q[1]);if(d<q[2]*1.2&&y>.5){c=mix(K.coast,K.basalt2,n2);if(y>q[3]*.62&&s<2.2)c=mix(c,K.moss,.75);if(y<2.5)c=mix(c,K.basalt,.6);t=3}}}
 {const d=riverSd(x,z);if(d<8&&s<.7&&y<2.2&&x>-360){c=mix(c,K.sand,1-sm(3,8,d));t=2}}
 if(Math.hypot((x-352)/20,(z+214)/8)<1.2&&y<2){c=K.sand;t=2}
 if((L.inCity(x,z,1)||L.inSkate(x,z,5))&&y>4){c=mix(K.city,hex(0xbdb0a4),n2*.6);t=4}
 if(L.inDog(x,z,2)){c=mix(mix(K.meadow,K.floor2,n2),K.mud,sm(.5,.62,fbm(x*.09+2,z*.09)));if(fbm(x*.09+2,z*.09)>.56)t=5}
 if(L.inR(L.TULIP,x,z)){c=mix(TUL[Math.floor((x-L.TULIP.x0)/7.8)%6],K.floor2,.18);t=6}
 if(L.inR(L.VINE,x,z)&&y>4){c=mix(K.soil,K.meadow,.45);t=6}
 if(L.inR(L.ORCH,x,z)){c=mix(K.meadow,K.floor2,.3);t=6}
 const lv=lakeY[i];if(lv&&y<lv+.5){c=mix(sm_?K.wheat2:K.basalt2,K.bed,sm(0,3,lv-y))}
 if(y<0)c=mix(K.wetsand,K.bed,sm(0,4,-y));
 {const q=L.RCP.at(x,z);if(q&&q.e>.4&&q.v>.8){const w=q.v<q.R?sm(.8,2.4,q.v):q.v<q.R+q.q.top?1:sm(q.R+q.q.top+3,q.R+q.q.top,q.v);c=mix(c,q.v<q.R?mix(hex(0xd8b48a),hex(0xe9cfa6),sm(.4,.6,noise(x*.9,z*.12))):hex(0xb98a5c),w*sm(.4,.8,q.e))}}
 const shade=.62+.38*Math.pow(ao[i],1.4)*1.0;c=c.map((v,k)=>v*lerp(shade,1,k*.12)*(.965+n2*.07));
 for(let k=0;k<3;k++)col[i*3+k]=clamp(Math.round(c[k]*255),0,255);typ[i]=t});
/* ---------- 9. the map: R sun shadow, G road distance, B dashes on roads, trails elsewhere ---------- */
const MW=2048,MH=Math.round(MW*NZ/NX),MU=(X1-X0)/MW,sh=new Float32Array(MW*MH),G=new Uint8Array(MW*MH),B=new Uint8Array(MW*MH);
for(let j=0;j<MH;j++)for(let i=0;i<MW;i++){const x=X0+(i+.5)*MU,z=Z0+(j+.5)*MU,y0=at(x,z);if(y0<-.5)continue;let m=0;for(let d=1.6;d<230;d*=1.13,d+=.5){const q=at(x+sx*d,z+sz*d)-(y0+.25+sunTan*d);if(q>0){m=1;break}const soft=1+q/(d*.045+.5);if(soft>m)m=soft}sh[j*MW+i]=clamp(m,0,1)}
/* a cone of shade for every tree */
const HT={fir:[13,2.5],spruce:[8,2.4],snowfir:[9,2.2],pine:[12,2.5],maple:[8,3.4],juniper:[4,1.6],pear:[4,1.9],street:[7,2.4],rock:[1,.9],tuff:[1,1],vine:[1.5,1.2]};
function cone(x,z,height,r){const len=Math.min(height/sunTan,40),ex=-sx*len,ez=-sz*len,R=r+1.5,x0=Math.floor((Math.min(x,x+ex)-R-X0)/MU),x1=Math.ceil((Math.max(x,x+ex)+R-X0)/MU),z0=Math.floor((Math.min(z,z+ez)-R-Z0)/MU),z1=Math.ceil((Math.max(z,z+ez)+R-Z0)/MU);
 for(let j=Math.max(0,z0);j<Math.min(MH,z1);j++)for(let i=Math.max(0,x0);i<Math.min(MW,x1);i++){const qx=X0+(i+.5)*MU-x,qz=Z0+(j+.5)*MU-z,t=clamp((qx*ex+qz*ez)/(len*len),0,1),d=Math.hypot(qx-ex*t,qz-ez*t),w=r*(1-t*.86),v=1-sm(w-.5,w+.5,d);const k=j*MW+i;if(v>sh[k])sh[k]=v}}
for(const t in HT)for(const p of lists[t]||[])cone(p[0],p[1],HT[t][0]*p[2],HT[t][1]*p[2]);
/* bridges throw long shadows */
for(const d of L.DECKS){const Ln=Math.hypot(d.b[0]-d.a[0],d.b[1]-d.a[1]);for(let u=0;u<Ln;u+=1){const e=Math.min(sm(0,d.ramp,u),sm(0,d.ramp,Ln-u)),yy=d.H*e,x=lerp(d.a[0],d.b[0],u/Ln),z=lerp(d.a[1],d.b[1],u/Ln);const g=Math.max(0,at(x,z)),len=(yy-1-g)/sunTan;if(len<1)continue;
  if(d.k==='burn'&&x>-150)continue;const cx=x-sx*len,cz=z-sz*len;for(let j=-24;j<=24;j++)for(let i=-3;i<=3;i++){const al=d.a[1]===d.b[1]?[i*.4,j*d.hw/24]:[j*d.hw/24,i*.4],a=Math.round((cx+al[0]-X0)/MU),b=Math.round((cz+al[1]-Z0)/MU);if(a>=0&&b>=0&&a<MW&&b<MH)sh[b*MW+a]=1}}}
function stroke(p,R,fn){for(let k=1,acc=0;k<p.length;k++){const a=p[k-1],b=p[k],l=Math.hypot(b[0]-a[0],b[1]-a[1]),x0=Math.max(0,Math.floor((Math.min(a[0],b[0])-R-X0)/MU)),x1=Math.min(MW-1,Math.ceil((Math.max(a[0],b[0])+R-X0)/MU)),z0=Math.max(0,Math.floor((Math.min(a[1],b[1])-R-Z0)/MU)),z1=Math.min(MH-1,Math.ceil((Math.max(a[1],b[1])+R-Z0)/MU));
 for(let j=z0;j<=z1;j++)for(let i=x0;i<=x1;i++){const x=X0+(i+.5)*MU,z=Z0+(j+.5)*MU,t=clamp(((x-a[0])*(b[0]-a[0])+(z-a[1])*(b[1]-a[1]))/(l*l),0,1),d=Math.hypot(x-a[0]-(b[0]-a[0])*t,z-a[1]-(b[1]-a[1])*t);if(d<R)fn(j*MW+i,d,acc+t*l)}acc+=l}}
for(const r of L.ROADS)if(r.st)stroke(r.p,10,(k,d)=>{const v=Math.round((1-d/10)*255);if(v>G[k])G[k]=v});
for(const r of L.ROADS)if(!r.st)stroke(r.p,10,(k,d,u)=>{const v=Math.round((1-d/10)*255);if(v>=G[k]){G[k]=v;if(d<4.7)B[k]=u%9<4.5?255:128}});
stroke(L.TRACK,9,(k,d)=>{if(G[k]<130){const v=Math.round((1-d/9)*255);if(v>B[k])B[k]=v}});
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
