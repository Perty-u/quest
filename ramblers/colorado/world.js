/* The land, the water, the forests and everything built on them */
import{GLSL,THREE,U,Geo,Rig,ink,landMat,waterMat,fallMat,sky,waveAt,rapidAt,rgb}from'./engine.js';
import*as L from'./layout.js';import{tops}from'../../shared/ground.js';
const{X0,Z0,CELL,NX,NZ,X1,Z1,TX,TZ,TCX,TCZ,clamp,lerp,sm,noise,fbm,rng}=L;
const W=NX+1;
export const scene=new THREE.Scene();
const buf=await(await fetch(new URL('world.bin',import.meta.url))).arrayBuffer();
const jl=new DataView(buf).getUint32(0,true),meta=JSON.parse(new TextDecoder().decode(new Uint8Array(buf,4,jl)));
let off=4+jl;const N=W*(NZ+1),hs=new Int16Array(buf.slice(off,off+=N*2)),tot=meta.kinds.reduce((a,k)=>a+k[1],0),
 items=new Int16Array(buf.slice(off,off+=tot*10)),cols=new Uint8Array(buf,off,N*3),typs=new Uint8Array(buf,off+N*3,N),lakes=new Uint8Array(buf,off+N*4,N);
const Hh=new Float32Array(N);for(let i=0;i<N;i++)Hh[i]=hs[i]/100;
/* ---------- heights ---------- */
export function land(x,z){const u=clamp((x-X0)/CELL,0,NX-.001),v=clamp((z-Z0)/CELL,0,NZ-.001),i=u|0,j=v|0,f=u-i,g=v-j,a=j*W+i;return f+g<1?Hh[a]+(Hh[a+1]-Hh[a])*f+(Hh[a+W]-Hh[a])*g:Hh[a+W+1]+(Hh[a+W]-Hh[a+W+1])*(1-f)+(Hh[a+1]-Hh[a+W+1])*(1-g)}
export const colorAt=(x,z)=>{const k=(Math.round(clamp((x-X0)/CELL,0,NX))+W*Math.round(clamp((z-Z0)/CELL,0,NZ)))*3;return[cols[k],cols[k+1],cols[k+2]]};
export const kindAt=(x,z)=>typs[Math.round(clamp((x-X0)/CELL,0,NX))+W*Math.round(clamp((z-Z0)/CELL,0,NZ))];

export const ground=land;
/* ---------- water heights: rivers step down through their rapids, the lake lies flat ---------- */
const LV=new Float32Array(N).fill(-999);
{const mark=(x0,x1,z0,z1,f)=>{const i0=clamp(((x0-X0)/CELL)|0,0,NX),i1=clamp(((x1-X0)/CELL+1)|0,0,NX),j0=clamp(((z0-Z0)/CELL)|0,0,NZ),j1=clamp(((z1-Z0)/CELL+1)|0,0,NZ);for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){const v=f(X0+i*CELL,Z0+j*CELL);if(v!==null)LV[j*W+i]=v}};
 for(const o of L.RIVERS){const p=o.p;for(let k=0;k<p.length;k+=6){const q=p.slice(k,k+8),R=o.w+11;mark(Math.min(...q.map(a=>a[0]))-R,Math.max(...q.map(a=>a[0]))+R,Math.min(...q.map(a=>a[1]))-R,Math.max(...q.map(a=>a[1]))+R,(x,z)=>{const r=L.riverAt(o,x,z);return r[0]<o.w+10?L.levelAt(o,r[1]):null})}}
 for(const K of[L.LAKE,...L.TARNS]){const f=K===L.LAKE?L.lakeSd:(x,z)=>(Math.hypot((x-K.x)/K.rx,(z-K.z)/K.rz)-1)*K.rz;mark(K.x-K.rx*1.35-12,K.x+K.rx*1.35+12,K.z-K.rz*1.35-12,K.z+K.rz*1.35+12,(x,z)=>f(x,z)<15?K.y:null)}}
export function levelHere(x,z){const u=clamp((x-X0)/CELL,0,NX-.001),v=clamp((z-Z0)/CELL,0,NZ-.001),i=u|0,j=v|0,f=u-i,g=v-j,a=j*W+i,A=LV[a],B=LV[a+1],C=LV[a+W],D=LV[a+W+1];if(A<-900||B<-900||C<-900||D<-900){const m=Math.max(A,B,C,D);return m<-900?null:m}return(A*(1-f)+B*f)*(1-g)+(C*(1-f)+D*f)*g}
/* rock tunnels: each sits on the road and points along it */
const roadAt=(x,z)=>{let b=1e9,o=null;for(const r of L.ROADS)for(let i=1;i<r.p.length;i++){const d=L.segD(x,z,r.p[i-1],r.p[i]);if(d<b){b=d;const p=r.p[i-1],q=r.p[i],l=Math.hypot(q[0]-p[0],q[1]-p[1]),dx=(q[0]-p[0])/l,dz=(q[1]-p[1])/l,t=(x-p[0])*dx+(z-p[1])*dz;o=[p[0]+dx*t,p[1]+dz*t,dx,dz]}}return o};
/* the hill over each tunnel is a surface of its own: the big one carries the mesa across the cut, the small ones are humps of red rock */
export const TUN=L.TUNNELS.map(([x,z,len,h,big])=>{const[a,b,dx,dz]=big?[x,z,1,0]:roadAt(x,z);return{x:a,z:b,dx,dz,len:big?len:len+7,h,big,y:land(a,b),w:5.9,W:big?12:15}});
const tunUV=(t,x,z)=>[(x-t.x)*t.dx+(z-t.z)*t.dz,-(x-t.x)*t.dz+(z-t.z)*t.dx];
function hill(t,u,v){const x=t.x+t.dx*u-t.dz*v,z=t.z+t.dz*u+t.dx*v,a=Math.abs(v)/t.W,low=t.y+t.h+2.2;
 if(t.big){const S=s=>{const q=s*t.W;return land(t.x+t.dx*u-t.dz*q,t.z+t.dz*u+t.dx*q)},n=S(-1),s=S(1),k=v/t.W*.5+.5,mid=sm(0,.35,k)*sm(1,.65,k);return Math.max(lerp(n,s,k*k*(3-2*k))+mid*((fbm(x*.06,z*.06)-.45)*9+(noise(x*.21,z*.21)-.5)*1.8),low*mid+(1-mid)*Math.min(low,Math.min(n,s)+20))}
 const e=Math.min(1,Math.abs(u)/(t.len/2)),lump=.82+.42*noise(x*.13+5,z*.13)-.13*e*e,top=(t.h+4.6)*lump*Math.pow(Math.max(0,1-Math.pow(a,2.5)),.72);return Math.max(land(x,z)-.4+top,a<.5?low+(noise(x*.3,z*.3)-.5)*.8:-99)}
export const inTun=(x,z)=>TUN.find(t=>{const[u,v]=tunUV(t,x,z);return Math.abs(u)<t.len/2+3&&Math.abs(v)<t.w+3});
const lid=(x,z,y)=>{for(const t of TUN){if(Math.abs(x-t.x)>46||Math.abs(z-t.z)>46)continue;const[u,v]=tunUV(t,x,z),a=Math.abs(v);if(Math.abs(u)<t.len/2&&a<t.W&&(y>t.y+t.h+1.2||!t.big&&a>t.w+.2))return hill(t,u,v)}return null};
/* bridges, and the flat roofs of Denver, which are bridges to nowhere */
for(const[x,z,w,d,h]of L.TOWERS)L.DECKS.push({n:'rooftop',k:'roof',a:[x-w/2,z],b:[x+w/2,z],hw:d/2,H:Math.min(land(x-w/2,z-d/2),land(x+w/2,z+d/2),land(x,z))-.4+h+.75});
for(const d of L.DECKS){d.L=Math.hypot(d.b[0]-d.a[0],d.b[1]-d.a[1]);d.ya=land(...d.a);d.ye=land(...d.b);
 if(d.k==='roof'){d.y=()=>d.H;d.yaw=0;continue}
 d.y=u=>{const b=lerp(d.ya,d.ye,clamp(u/d.L,0,1));return b+(d.H-b)*Math.min(sm(0,d.ramp,u),sm(0,d.ramp,d.L-u))};d.yaw=Math.atan2(-(d.b[0]-d.a[0]),-(d.b[1]-d.a[1]))}
/* a diving platform off each side of every road bridge: planks, walked on, never driven */
for(const d of L.DECKS.filter(d=>d.k==='road'))for(const s of[-1,1]){const dx=(d.b[0]-d.a[0])/d.L,dz=(d.b[1]-d.a[1])/d.L,wet=u=>[7,10,14].every(v=>L.waterSd(d.a[0]+dx*u-dz*(d.hw+v)*s,d.a[1]+dz*u+dx*(d.hw+v)*s)<-1.5);/* out over the water, as near the middle as it can be */let m=d.L/2;for(let k=0;k<d.L*.28;k++){const u=d.L/2+(k%2?1:-1)*k*.5;if(wet(u)){m=u;break}}if(!wet(m)&&!d.thin)continue;const P=v=>[d.a[0]+dx*m-dz*v*s,d.a[1]+dz*m+dx*v*s],y=d.y(m),e={n:d.n+' platform',k:'dive',of:d,s,m,a:P(d.hw-.1),b:P(d.hw+8),hw:2.5,H:y};e.L=8.1;e.y=()=>y;e.yaw=Math.atan2(-(e.b[0]-e.a[0]),-(e.b[1]-e.a[1]));L.DECKS.push(e)}
export function deckAt(x,z,y){let best=null;for(const d of L.DECKS){const[u,v]=L.deckU(d,x,z);if(u<0||u>d.L||Math.abs(v)>d.hw)continue;const h=d.y(u);if(y===undefined||y>h-1.4)if(best===null||h>best)best=h}return best}
export function floorAt(x,z,y){const g=ground(x,z),d=deckAt(x,z,y);if(d!==null&&d>g)return d;if(y!==undefined){const l=lid(x,z,y);if(l!==null)return Math.max(l,g)}return g}
/* you wade the Narrows, so they do not count as water to float on */
export function waterY(x,z){const l=levelHere(x,z);return l!==null&&land(x,z)<l&&!L.nearMed(x,z)?l:null}
/* which river, how far along, how far across, how rough, which way it runs */
export function riverInfo(x,z){for(const o of L.BOATED){const q=L.riverAt(o,x,z,o.w+9);if(q&&q[0]<o.w+9){const a=L.rapAt(o,q[1])*sm(o.w+1,o.w*.55,q[0]);return{o,d:q[0],s:q[1],u:q[2],fx:q[3],fz:q[4],a,lv:L.levelAt(o,q[1]),sl:(L.levelAt(o,q[1]-1.5)-L.levelAt(o,q[1]+1.5))/3}}}return null}
/* the actual height of the water, waves and all */
export const waveNow=(x,z,t)=>{if(L.lakeSd(x,z)<12)return L.LAKE.y+waveAt(x,z,t)*sm(0,2,L.LAKE.y-land(x,z));const r=riverInfo(x,z);return r?r.lv+rapidAt(r.s,r.u,r.a,t):levelHere(x,z)??0};
export const slopeAt=(x,z)=>Math.hypot(ground(x+1.3,z)-ground(x-1.3,z),ground(x,z+1.3)-ground(x,z-1.3))/2.6;

/* solid things: round ones and boxes, in a grid */
const solids=new Map(),SG=12,skey=(i,j)=>i*4096+j;
function addSolid(o,x0,x1,z0,z1){for(let i=Math.floor(x0/SG);i<=Math.floor(x1/SG);i++)for(let j=Math.floor(z0/SG);j<=Math.floor(z1/SG);j++){const k=skey(i+500,j+500);(solids.get(k)||solids.set(k,[]).get(k)).push(o)}}
export const post=(x,z,r,top)=>addSolid({x,z,r,top},x-r-2,x+r+2,z-r-2,z+r+2);
export const block=(x0,x1,z0,z1,top)=>addSolid({x0,x1,z0,z1,top,b:1},x0-2,x1+2,z0-2,z1+2);
export function bump(x,z,r,y){const l=solids.get(skey(Math.floor(x/SG)+500,Math.floor(z/SG)+500));let hit=null;if(l)for(const o of l){if(y>o.top)continue;if(o.b){const cx=clamp(x,o.x0,o.x1),cz=clamp(z,o.z0,o.z1);let dx=x-cx,dz=z-cz,d=Math.hypot(dx,dz);if(d>=r)continue;if(d<1e-4){const a=[x-o.x0,o.x1-x,z-o.z0,o.z1-z],m=a.indexOf(Math.min(...a));if(m===0)x=o.x0-r;else if(m===1)x=o.x1+r;else if(m===2)z=o.z0-r;else z=o.z1+r;hit=[m===0?-1:m===1?1:0,m===2?-1:m===3?1:0]}else{x=cx+dx/d*r;z=cz+dz/d*r;hit=[dx/d,dz/d]}}
  else{const dx=x-o.x,dz=z-o.z,d=Math.hypot(dx,dz);if(d<o.r+r&&d>1e-4){x=o.x+dx/d*(o.r+r);z=o.z+dz/d*(o.r+r);hit=[dx/d,dz/d]}}}return[x,z,hit]}

/* is something really standing between two points: rock, a bridge deck, an arch, a tunnel, a hoodoo */
export const solidAt=(x,y,z)=>{if(land(x,z)>y)return true;for(const d of L.DECKS){const[u,v]=L.deckU(d,x,z);if(u>0&&u<d.L&&Math.abs(v)<d.hw+.5){const h=d.y(u);if(y<h+.1&&y>h-2.2)return true}}
 for(const t of TUN){const[u,v]=tunUV(t,x,z),a=Math.abs(v);if(Math.abs(u)<t.len/2&&a<t.W&&(a>t.w||y>t.y+t.h*Math.sqrt(1-(a/t.w)**2*.7))&&y<hill(t,u,v))return true}
 const l=solids.get(skey(Math.floor(x/SG)+500,Math.floor(z/SG)+500));if(l)for(const o of l){if(y>o.top)continue;if(o.b?x>o.x0&&x<o.x1&&z>o.z0&&z<o.z1:o.r>.5&&Math.hypot(x-o.x,z-o.z)<o.r)return true}return false};
export function hides(ax,ay,az,bx,by,bz){const D=Math.hypot(bx-ax,by-ay,bz-az),n=Math.min(60,Math.ceil(D/.7)),e=1-1.1/D;for(let i=1;i<n;i++){const t=i/n;if(t>e)break;if(solidAt(ax+(bx-ax)*t,ay+(by-ay)*t,az+(bz-az)*t))return true}return false}
/* ---------- textures from the bake ---------- */
await new Promise((ok,no)=>new THREE.TextureLoader().load(new URL('map.png',import.meta.url).href,t=>{t.flipY=false;t.colorSpace=THREE.NoColorSpace;t.wrapS=t.wrapT=THREE.ClampToEdgeWrapping;t.minFilter=THREE.LinearMipmapLinearFilter;t.anisotropy=4;U.uMap.value=t;ok()},undefined,no));
{const d=new Uint8Array(N*4);for(let i=0;i<N;i++){d[i*4]=LV[i]<-900?0:clamp(((LV[i]-Hh[i])/12+.3333)*255,0,255);d[i*4+3]=255}
 const t=new THREE.DataTexture(d,W,NZ+1,THREE.RGBAFormat);t.minFilter=t.magFilter=THREE.LinearFilter;t.needsUpdate=true;U.uDepth.value=t}
export const skyM=sky();scene.add(skyM);

/* ---------- land in tiles, three levels of detail sharing one set of points ---------- */
export const tiles=[];const lm=landMat();
const LODS=[1];
/* far ground: big flat cells where the land is plain, full detail where it bends, fitted once to about half a metre, measured square to the rock. It never changes as you move, and the exact mesh under your wheels matches it */
function fit(ti,tj){const w=TCX+1,G=(i,j)=>(tj*TCZ+j)*W+ti*TCX+i,use=new Uint8Array(w*(TCZ+1)),leaf=[],nx=(i,j)=>{const a=ti*TCX+i,b=tj*TCZ+j;const x=Hh[b*W+Math.max(0,a-1)]-Hh[b*W+Math.min(NX,a+1)],z=Hh[Math.max(0,b-1)*W+a]-Hh[Math.min(NZ,b+1)*W+a],l=Math.hypot(x,2*CELL,z);return[x/l,z/l,2*CELL/l]};
 const flat=(a,b,c,d)=>{const m=a+c>>1,n=b+d>>1,P=[[a,b],[c,b],[c,d],[a,d]],hm=Hh[G(m,n)],k0=typs[G(m,n)];for(let j=b;j<=d;j++)for(let i=a;i<=c;i++){const g=G(i,j);if(typs[g]!==k0&&(typs[g]>6||k0>6))return false;const u=(i-a)/(c-a),v=(j-b)/(d-b),bl=f=>lerp(lerp(f(a,b),f(c,b),u),lerp(f(a,d),f(c,d),u),v);
   /* height on the four-triangle fan */let y=0;for(let q=0;q<4;q++){const A=P[q],B=P[(q+1)%4],D=(A[0]-m)*(B[1]-n)-(B[0]-m)*(A[1]-n),s=((i-m)*(B[1]-n)-(B[0]-m)*(j-n))/D,t=((A[0]-m)*(j-n)-(i-m)*(A[1]-n))/D;if(s>-1e-6&&t>-1e-6){y=hm+(Hh[G(...A)]-hm)*s+(Hh[G(...B)]-hm)*t;break}}const N0=nx(i,j);/* measured square to the rock, so a cliff is judged by its face, not by its drop */if(Math.abs(y-Hh[g])*N0[2]>.5)return false;
   for(let q=0;q<3;q++)if(Math.abs(bl((I,J)=>cols[G(I,J)*3+q])-cols[g*3+q])>84)return false;if(Math.abs(bl((I,J)=>nx(I,J)[0])-N0[0])>.55||Math.abs(bl((I,J)=>nx(I,J)[1])-N0[1])>.55)return false}return true};
 const split=(a,b,c,d)=>{const x=c-a,z=d-b;if(x===1&&z===1||x>1&&z>1&&x<=9&&z<=9&&flat(a,b,c,d)){leaf.push([a,b,c,d]);for(const[i,j]of[[a,b],[c,b],[c,d],[a,d]])use[j*w+i]=1;return}const m=x>1?a+(x>>1):c,n=z>1?b+(z>>1):d;split(a,b,m,n);if(m<c)split(m,b,c,n);if(n<d)split(a,n,m,d);if(m<c&&n<d)split(m,n,c,d)};
 for(let i=0;i<=TCX;i++)use[i]=use[TCZ*w+i]=1;for(let j=0;j<=TCZ;j++)use[j*w]=use[j*w+TCX]=1;split(0,0,TCX,TCZ);const out=[];for(const[a,b,c,d]of leaf){if(c-a===1){const p=b*w+a,q=p+1,r=d*w+a,t=r+1;out.push(p,r,q,q,r,t);continue}
  const R=[];for(let j=b;j<d;j++)if(use[j*w+a])R.push(j*w+a);for(let i=a;i<c;i++)if(use[d*w+i])R.push(d*w+i);for(let j=d;j>b;j--)if(use[j*w+c])R.push(j*w+c);for(let i=c;i>a;i--)if(use[b*w+i])R.push(b*w+i);const m=(b+d>>1)*w+(a+c>>1);for(let k=0;k<R.length;k++)out.push(m,R[k],R[(k+1)%R.length])}return out}
/* every tile keeps all its edge points, so neighbours always meet and need no skirts */
let exact;
{const ixs=LODS.map(s=>{const cs=[],rs=[];for(let i=0;i<TCX;i+=s)cs.push(i);cs.push(TCX);for(let j=0;j<TCZ;j+=s)rs.push(j);rs.push(TCZ);const w=TCX+1,out=[];
  for(let b=0;b<rs.length-1;b++)for(let a=0;a<cs.length-1;a++){const p=rs[b]*w+cs[a],q=rs[b]*w+cs[a+1],r=rs[b+1]*w+cs[a],t=rs[b+1]*w+cs[a+1];out.push(p,r,q,q,r,t)}
  const B=w*(TCZ+1),edge=(l,o,f)=>{for(let k=0;k<l.length-1;k++){const p=l[k][0],q=l[k+1][0],u=B+l[k][1],v=B+l[k+1][1];f?out.push(p,q,u,q,v,u):out.push(p,u,q,q,u,v)}};
  edge(cs.map(c=>[c,c]),0,1);edge(cs.map(c=>[TCZ*w+c,w+c]),0,0);edge(rs.map(r=>[r*w,2*w+r]),0,0);edge(rs.map(r=>[r*w+TCX,2*w+TCZ+1+r]),0,1);exact=new THREE.BufferAttribute(new Uint16Array(out.slice(0,TCX*TCZ*6)),1);return new THREE.BufferAttribute(new Uint16Array(out),1)});
 const at=(i,j)=>Hh[clamp(j,0,NZ)*W+clamp(i,0,NX)];
 for(let tj=0;tj<TZ;tj++)for(let ti=0;ti<TX;ti++){const w=TCX+1,nv=w*(TCZ+1)+2*w+2*(TCZ+1),P=new Float32Array(nv*3),Nn=new Int8Array(nv*4),C=new Uint8Array(nv*4),K=new Uint8Array(nv*4);let top=-99,o=0;
  const vert=(i,j,drop)=>{const gi=ti*TCX+i,gj=tj*TCZ+j,k=gj*W+gi,h=Hh[k];if(!drop)top=Math.max(top,h);P[o*3]=X0+gi*CELL;P[o*3+1]=h-drop;P[o*3+2]=Z0+gj*CELL;
   const nx=at(gi-1,gj)-at(gi+1,gj),nz=at(gi,gj-1)-at(gi,gj+1),l=Math.hypot(nx,2*CELL,nz);Nn[o*4]=nx/l*127;Nn[o*4+1]=2*CELL/l*127;Nn[o*4+2]=nz/l*127;for(let q=0;q<3;q++)C[o*4+q]=cols[k*3+q];C[o*4+3]=255;{const q=typs[k];K[o*4]=q;K[o*4+1]=q===7?100:q===8?34:q===10?55:0;K[o*4+2]=q===9?100:0;K[o*4+3]=q===11?100:0}o++};
  for(let j=0;j<=TCZ;j++)for(let i=0;i<=TCX;i++)vert(i,j,0);for(let i=0;i<=TCX;i++)vert(i,0,5);for(let i=0;i<=TCX;i++)vert(i,TCZ,5);for(let j=0;j<=TCZ;j++)vert(0,j,5);for(let j=0;j<=TCZ;j++)vert(TCX,j,5);
  const cx=X0+(ti+.5)*TCX*CELL,cz=Z0+(tj+.5)*TCZ*CELL,t={i:tiles.length,cx,cz,top,lod:[],props:[],near:false,still:null};tiles.push(t);if(top<-6.5)continue;
  const pa=new THREE.BufferAttribute(P,3),na=new THREE.BufferAttribute(Nn,4,true),ca=new THREE.BufferAttribute(C,4,true),ka=new THREE.BufferAttribute(K,4);let bs=null;
  for(const ix of[exact,new THREE.BufferAttribute(new Uint16Array(fit(ti,tj)),1)]){const g=new THREE.BufferGeometry();g.setAttribute('position',pa);g.setAttribute('normal',na);g.setAttribute('color',ca);g.setAttribute('kind',ka);g.setIndex(ix);if(!bs){g.computeBoundingSphere();bs=g.boundingSphere}g.boundingSphere=bs;const m=new THREE.Mesh(g,lm);m.visible=false;m.matrixAutoUpdate=false;scene.add(m);t.lod.push(m)}}}
export const tileOf=(x,z)=>tiles[clamp(((x-X0)/(TCX*CELL))|0,0,TX-1)+TX*clamp(((z-Z0)/(TCZ*CELL))|0,0,TZ-1)];
/* the country goes on past the edge */
{const g=new THREE.BufferGeometry(),P=[],C=[],Nn=[],K=[],ix=[],ext=[0,30,80,160,280,460],c=new THREE.Color();const ring=[];
 for(let i=0;i<=NX;i+=5)ring.push([i,NZ,0,1]);for(let j=NZ;j>=0;j-=5)ring.push([NX,j,1,0]);for(let i=NX;i>=0;i-=5)ring.push([i,0,0,-1]);for(let j=0;j<=NZ;j+=5)ring.push([0,j,-1,0]);
 ring.forEach(([i,j,dx,dz],a)=>{const k=j*W+i,x=X0+i*CELL,z=Z0+j*CELL,h=Hh[k];ext.forEach((e,b)=>{const px=x+dx*e,pz=z+dz*e,m=noise(px*.012+dx*3,pz*.012),y=b===0?h:lerp(h,(px>390?10:px<-480&&pz<60?22+(m>.6?22:0):46+(m>.42?(m-.42)*170:0)*sm(40,200,e))+9*fbm(px*.03,pz*.03),sm(0,90,e));P.push(px,y,pz);c.setRGB(cols[k*3]/255,cols[k*3+1]/255,cols[k*3+2]/255);if(b>0)c.lerp(new THREE.Color(...(px>390?[.80,.70,.42]:px<-480&&pz<60?[.80,.52,.36]:y>82?[.66,.66,.72]:[.50,.60,.36])),.8);C.push(c.r,c.g,c.b);Nn.push(0,1,0);K.push(0,0,0,0);if(a&&b){const n=ext.length,p=a*n+b;ix.push(p-n-1,p-n,p-1,p-1,p-n,p)}})});
 g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('color',new THREE.Float32BufferAttribute(C,3));g.setAttribute('kind',new THREE.Float32BufferAttribute(K,4));g.setIndex(ix);g.computeVertexNormals();const n=g.attributes.normal;let s=0;for(let i=0;i<n.count;i++)s+=n.getY(i);const m=landMat();m.side=THREE.DoubleSide;if(s<0)for(let i=0;i<n.count;i++)n.setXYZ(i,-n.getX(i),-n.getY(i),-n.getZ(i));const q=new THREE.Mesh(g,m);q.frustumCulled=false;scene.add(q)}

/* ---------- water: ribbons laid along each river, and a sheet for the lake. None of it moves with you ---------- */
{const rm=waterMat(true),step=2.5;
 for(const o of L.RIVERS){const nl=o===L.MED?6:Math.ceil((o.w+8)/2.2),wd=o===L.MED?o.w+2:o.w+8,rows=Math.floor(o.L/step),P_=s=>{let i=1;while(i<o.S.length-1&&o.S[i]<s)i++;const t=clamp((s-o.S[i-1])/(o.S[i]-o.S[i-1]||1),0,1),a=o.p[i-1],b=o.p[i];return[lerp(a[0],b[0],t),lerp(a[1],b[1],t)]};
  /* smooth normals so the ribbon does not crease */
  const D_=s=>{const a=P_(Math.max(0,s-4)),b=P_(Math.min(o.L,s+4)),l=Math.hypot(b[0]-a[0],b[1]-a[1])||1;return[(b[0]-a[0])/l,(b[1]-a[1])/l]};
  for(let c=0;c<rows;c+=50){const n=Math.min(50,rows-c),P=[],R_=[],Fl=[],ix=[],w=2*nl+1;for(let k=0;k<=n;k++){const s=(c+k)*step,[x,z]=P_(s),[fx,fz]=D_(s);for(let q=-nl;q<=nl;q++){const u=q/nl*wd,X=x-fz*u,Z=z+fx*u,r=L.riverAt(o,X,Z),lv=L.levelAt(o,r[1]);P.push(X,lv,Z);R_.push(r[1],r[2],L.rapAt(o,r[1])*sm(o.w+1,o.w*.55,r[0]),(L.levelAt(o,r[1]-1.5)-L.levelAt(o,r[1]+1.5))/3);Fl.push(r[3],r[4])}
    if(k)for(let q=0;q<w-1;q++){const a=(k-1)*w+q;ix.push(a,a+1,a+w,a+1,a+w+1,a+w)}}
   const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('aR',new THREE.Float32BufferAttribute(R_,4));g.setAttribute('aF',new THREE.Float32BufferAttribute(Fl,2));g.setIndex(ix);g.computeBoundingSphere();g.boundingSphere.radius+=3;const m=new THREE.Mesh(g,rm);m.renderOrder=4;m.matrixAutoUpdate=false;scene.add(m)}}
 const sheet=(K,sd,mat)=>{const st=K===L.LAKE?2.9:2.4,nx=Math.ceil(K.rx*2.6/st),nz=Math.ceil(K.rz*2.8/st),x0=K.x-nx*st/2,z0=K.z-nz*st/2,P=[],ix=[],id=new Map(),v=(i,j)=>{const k=j*(nx+1)+i;if(!id.has(k)){id.set(k,P.length/3);P.push(x0+i*st,K.y,z0+j*st)}return id.get(k)};
 for(let j=0;j<nz;j++)for(let i=0;i<nx;i++)if(sd(x0+(i+.5)*st,z0+(j+.5)*st)<7)ix.push(v(i,j),v(i,j+1),v(i+1,j),v(i+1,j),v(i,j+1),v(i+1,j+1));
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setIndex(ix);g.computeBoundingSphere();const m=new THREE.Mesh(g,mat);m.renderOrder=4;m.matrixAutoUpdate=false;scene.add(m)},wm=waterMat(false);
 sheet(L.LAKE,L.lakeSd,wm);for(const t of L.TARNS)sheet(t,(x,z)=>(Math.hypot((x-t.x)/t.rx,(z-t.z)/t.rz)-1)*t.rz,wm)}
/* where each bowl's floor really lies, and each wave rock's foot */
for(const b of L.BOWLS)b[4]=land(b[0],b[1]);
for(const q of L.WAVES){let f=1e9;for(let a=0;a<12;a++)f=Math.min(f,land(q[0]+Math.cos(a*.524)*q[2]*.97,q[1]+Math.sin(a*.524)*q[2]*.97));q[4]=f}
/* ---------- plants and stones ---------- */
/* a ragged skirt of boughs */
function skirt(g,r,y0,y1,n,cTop,cRim,tw=0,ox=0,oz=0,droop=.18,snow){const a=rgb(cTop),b=rgb(cRim),S=snow?rgb(0xf4f6fa):null;for(let i=0;i<n;i++){const f=k=>{const q=(k/n)*6.2832+tw,rr=r*(k%2?.70:1.04);return[Math.cos(q)*rr+ox,y0+(k%2?r*droop:0),Math.sin(q)*rr+oz]};const p=f(i),q=f(i+1),mid=(i+.5)/n*6.2832+tw;
  const nrm=k=>{const w=(k/n)*6.2832+tw,s=r/(y1-y0);return[Math.cos(w)*.86,.5*s+.25,Math.sin(w)*.86]};
  for(const[v,m,c]of[[[ox*.4,y1,oz*.4],nrm(i+.5),a],[q,nrm(i+1),(i+1)%2?b:S||b],[p,nrm(i),i%2?b:S||b]]){const l=Math.hypot(...m),t=new THREE.Vector3(...v).applyMatrix4(g.m);g.p.push(t.x,t.y,t.z);g.n.push(m[0]/l,m[1]/l,m[2]/l);g.c.push(c.r,c.g,c.b);g.b.push(g.k)}}}
const lump=(()=>{const mk=(d,s,a)=>{const g=new THREE.IcosahedronGeometry(1,d),p=g.attributes.position,v=new THREE.Vector3();for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i);const k=1+a*(noise(v.x*2.3+s+9,v.y*2.3+v.z*1.7+9)-.5);p.setXYZ(i,v.x*k,v.y*k,v.z*k)}g.computeVertexNormals();return g};
 const smooth=g=>{const p=g.attributes.position,n=g.attributes.normal,v=new THREE.Vector3();for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i).normalize();n.setXYZ(i,v.x,v.y,v.z)}return g};
 return{leaf:[1,2,3].map(s=>smooth(mk(1,s*7,.55))),leafLo:smooth(mk(0,1,.2)),rock:[1,2].map(s=>mk(1,s*5,1.1)),rockLo:mk(0,3,.7)}})();
/* rock turned on a wheel: a wandering stack of rings, coloured by height */
export function turned(g,path,cols,o={}){const q=o.q||9,seed=o.seed||0,C=cols.map(rgb),rings=path.map((p,i)=>{const a=path[Math.max(0,i-1)],b=path[Math.min(path.length-1,i+1)],T=new THREE.Vector3(b[0]-a[0],b[1]-a[1],b[2]-a[2]).normalize(),U_=Math.abs(T.y)>.8?new THREE.Vector3(1,0,0):new THREE.Vector3(0,1,0),A=new THREE.Vector3().crossVectors(U_,T).normalize(),B=new THREE.Vector3().crossVectors(T,A).normalize(),out=[];
  for(let k=0;k<q;k++){const t=k/q*6.2832,n=1+(o.rough??.34)*(noise(Math.cos(t)*1.4+seed+9,p[1]*(o.fr||.45)+Math.sin(t)*1.4+seed)-.5),c=Math.cos(t)*n*p[3],s=Math.sin(t)*n*p[3]*(p[4]||1);out.push(new THREE.Vector3(p[0]+A.x*c+B.x*s,p[1]+A.y*c+B.y*s,p[2]+A.z*c+B.z*s))}return out});
 const put=(v,n,c)=>{const t=v.clone().applyMatrix4(g.m),m=n.clone().transformDirection(g.m);g.p.push(t.x,t.y,t.z);g.n.push(m.x,m.y,m.z);g.c.push(c.r,c.g,c.b);g.b.push(g.k)},e1=new THREE.Vector3(),e2=new THREE.Vector3();
 const L_=rings.length-1,Nn=rings.map((R_,i)=>R_.map((v,k)=>{const n=new THREE.Vector3().crossVectors(e1.subVectors(R_[(k+1)%q],R_[(k+q-1)%q]),e2.subVectors(rings[Math.min(L_,i+1)][k],rings[Math.max(0,i-1)][k])).normalize();if(n.x*(v.x-path[i][0])+n.y*(v.y-path[i][1])+n.z*(v.z-path[i][2])<0)n.negate();return n}));
 for(let i=0;i<L_;i++){const y0=path[i][1],c=C[((Math.floor(o.band?((path[i][1]+seed)/o.band):i)%C.length)+C.length)%C.length];for(let k=0;k<q;k++){const k2=(k+1)%q,a=rings[i][k],b=rings[i][k2],d=rings[i+1][k2],e=rings[i+1][k],na=Nn[i][k],nb=Nn[i][k2],nd=Nn[i+1][k2],ne=Nn[i+1][k],out=e1.subVectors(b,a).cross(e2.subVectors(e,a)).dot(na)>0;
  for(const[v,n]of out?[[a,na],[b,nb],[d,nd],[a,na],[d,nd],[e,ne]]:[[a,na],[d,nd],[b,nb],[a,na],[e,ne],[d,nd]])put(v,n,c)}}
 if(o.capTop){const r_=rings[rings.length-1],c=C[(rings.length-1)%C.length],p=path[path.length-1],m=new THREE.Vector3(p[0],p[1]+p[3]*.35,p[2]),up=new THREE.Vector3(0,1,0);for(let k=0;k<q;k++){const a=r_[k],b=r_[(k+1)%q],n=e1.subVectors(b,a).cross(e2.subVectors(m,a));for(const v of n.y>0?[a,b,m]:[b,a,m])put(v,up,c)}}return g}
/* one model each, plain enough to draw everywhere, so nothing swaps shape as you come up to it */
const GEO={
pine(g){g.cyl(.2,.42,9,0xb5673f,0,4.5,0,0,0,5);[[0,10.4,0,1.9],[1.3,8.7,.4,1.6],[-1.3,8.0,.5,1.6]].forEach(([x,y,z,r],i)=>g.geo(lump.leafLo,i%2?0x3e6b45:0x56834d,x,y,z,r*1.12,r*.72,r*1.12))},
 /* Engelmann spruce: a dark narrow spire. Some of them are the blue kind */
 spruce(g){g.cyl(.14,.3,3,0x6b4a3a,0,1.2,0,0,0,4);[[1.55,1.6,5.0],[1.2,4.2,7.6],[.8,6.8,10.8]].forEach(([q,a,b],i)=>skirt(g,q,a,b,8,i%2?0x3f7a5e:0x35694f,0x2c5644,i*.4,0,0,.2))},
 snowfir(g){g.cyl(.14,.3,3,0x6b4a3a,0,1.2,0,0,0,4);[[1.6,2.3,4.6],[1.25,4.6,6.8],[.85,6.7,9.6]].forEach(([q,a,b],i)=>skirt(g,q,a,b,8,i>1?0xf4f8fd:0x3f6b52,0x2f5a48,i*.4,0,0,.18,true))},
 /* quaking aspen: white bark, black eyes, a coin-bright crown that turns with the season */
 aspen(g){g.cyl(.10,.17,6,0xf4efe2,0,3,0,0,0,5);for(const[y,a]of[[1.4,.4],[2.6,2.4],[3.6,4.4]])g.box(.14,.10,.05,0x3a3438,Math.cos(a)*.13,y,Math.sin(a)*.13,0,-a+1.57,0);[[0,7.3,0,1.45],[.2,5.5,.15,1.5]].forEach(([x,y,z,q],i)=>g.geo(lump.leafLo,i%2?0xf0b832:0xffd04e,x,y,z,q,q*1.25,q))},
 juniper(g){const T=0x9a8472;g.rod([0,0,0],[.4,1.7,.1],.28,T,.16,4);[[.2,2.9,.1,1.35],[-1.0,2.3,.3,1.05],[1.2,2.3,-.3,1.05]].forEach(([x,y,z,r],i)=>g.geo(lump.leafLo,i%2?0x5f7f5a:0x76946a,x,y,z,r*1.1,r*.85,r*1.1))},
 cotton(g){g.cyl(.2,.42,5,0x8f7a66,0,2.5,0,0,0,5);[[0,7.5,0,2.2],[1.3,6.2,.6,1.8],[-1.4,5.8,-.5,1.8]].forEach(([x,y,z,r],i)=>g.geo(lump.leafLo,i%2?0xd8dcc0:0xf4f4dc,x,y,z,r*1.12,r,r*1.12))},
 willow(g){for(const[a,l]of[[.3,1],[2.4,1.1],[4.4,.9]])g.rod([0,0,0],[Math.cos(a)*l*.8,1.4,Math.sin(a)*l*.8],.07,0xa0603a,.04,3);[[.2,1.7,.1,1.1],[-.8,1.4,-.3,.85],[.8,1.3,.5,.8]].forEach(([x,y,z,q],i)=>g.geo(lump.leafLo,i%2?0xd0b43c:0xe0c84a,x,y,z,q,q*.85,q))},
 sage(g){g.geo(lump.leafLo,0xb4bfa4,0,.40,0,.72,.58,.72)},
 yucca(g){for(let k=0;k<9;k++){const a=k*.698,c=Math.cos(a),s=Math.sin(a),h=k%2?.95:.6,l=k%2?.45:.8;g.tri([-s*.07,.04,c*.07],[s*.07,.04,-c*.07],[c*l,h,s*l],k%2?0x8fa870:0x7a955f,[c*.4,.85,s*.4]);g.tri([s*.07,.04,-c*.07],[-s*.07,.04,c*.07],[c*l,h,s*l],0x6a8452,[-c*.3,.6,-s*.3])}g.rod([0,.1,0],[0,1.5,0],.04,0x9aa86a,.03,3);g.geo(lump.leafLo,0xf6f0dc,0,1.6,0,.16,.42,.16)},
 /* a patch of wildflowers: columbine blue, paintbrush red, sunflower yellow */
 bloom(g){for(let k=0;k<11;k++){const a=k*2.4,q=.15+.12*(k%8),x=Math.cos(a)*q*1.1,z=Math.sin(a)*q*1.1,h=.35+.12*(k%3),c=Math.cos(a+1)*.15,s=Math.sin(a+1)*.15;g.tri([x-c,h,z-s],[x+c,h,z+s],[x,h+.04,z+.2],0xffffff,[0,1,0]);g.tri([x+c,h,z+s],[x-c,h,z-s],[x,h+.04,z-.2],0xffffff,[0,1,0]);if(k<5)g.tri([x*.6-.05,0,z*.6],[x*.6+.05,0,z*.6],[x,h,z],0x9ac27a,[0,.6,.6])}},
 rock(g){g.geo(lump.rockLo,0xa8a2a6,0,.25,0,1.05,.8,.95)},
};
const TINT={bloom:[[.55,.52,.98],[.98,.38,.28],[1,.80,.22]],rock:[[1,1,1],[.92,.56,.60],[1.20,.78,.62]]};
const RAD={pine:.5,spruce:.4,snowfir:.4,aspen:.3,juniper:.35,cotton:.4,rock:.8},TOP={pine:9,spruce:8,snowfir:7,aspen:6,juniper:3,cotton:8,rock:.9};
export const BROAD={cotton:1,aspen:1,willow:1};
const kinds=[];{let o=0;for(const[name,count]of meta.kinds){const lo=new Geo();GEO[name](lo);const ki=kinds.push({name,lo})-1;
  for(let i=0;i<count;i++,o+=5){const x=items[o]/50,z=items[o+1]/50,s=items[o+2]/1000,r=items[o+3]/1000*6.2832,y=land(x,z)-(name==='rock'?.1*s:.12),p={k:ki,x,y,z,s,r,c:items[o+4]};tileOf(x,z).props.push(p);if(RAD[name])post(x,z,RAD[name]*(name==='rock'||name==='log'?s:Math.min(1.2,s)),y+TOP[name]*s)}}}
const builtMat=ink({cut:1});const farMat=ink({cut:1,lens:1});export const kindName=k=>kinds[k].name;
/* farm rows always stay; everything wild is shuffled so a headset can draw just the first part */
{const keep={},R=rng(9);for(const t of tiles)t.props=t.props.map(p=>[keep[kinds[p.k].name]?-1:R(),p]).sort((a,b)=>a[0]-b[0]).map((e,i,l)=>{if(e[0]<0)t.fixed=i+1;return e[1]})}
let thinK=1;export function thin(k){thinK=k;for(const t of tiles)t.dk=-1}
for(const t of tiles){let n=0;for(const p of t.props)n+=kinds[p.k].lo.p.length/3;if(!n)continue;const P=new Float32Array(n*3),Nn=new Int8Array(n*4),C=new Uint8Array(n*4);let o=0;t.marks=[0];t.cut=k=>{const f=t.fixed||0;return Math.round(f+(t.props.length-f)*k)};for(const p of t.props){const K=kinds[p.k],lo=K.lo,c=Math.cos(p.r),s=Math.sin(p.r),T=TINT[K.name]?TINT[K.name][p.c]:null,v=.9+.2*((p.r*7)%1);for(let i=0;i<lo.p.length;i+=3,o++){const x=lo.p[i],z=lo.p[i+2];P[o*3]=p.x+(x*c+z*s)*p.s;P[o*3+1]=p.y+lo.p[i+1]*p.s;P[o*3+2]=p.z+(z*c-x*s)*p.s;const a=lo.n[i],b=lo.n[i+2];Nn[o*4]=(a*c+b*s)*127;Nn[o*4+1]=lo.n[i+1]*127;Nn[o*4+2]=(b*c-a*s)*127;for(let q=0;q<3;q++)C[o*4+q]=clamp(lo.c[i+q]*(T?T[q]:v)*255,0,255);C[o*4+3]=BROAD[K.name]&&lo.c[i]>.72&&lo.c[i+1]>.66&&!(lo.c[i+2]>.86&&K.name==='aspen')?0:255}t.marks.push(o)}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(P,3));g.setAttribute('normal',new THREE.BufferAttribute(Nn,4,true));g.setAttribute('color',new THREE.BufferAttribute(C,4,true));g.computeBoundingSphere();t.far=new THREE.Mesh(g,farMat);t.far.visible=false;t.far.matrixAutoUpdate=false;scene.add(t.far)}
/* which tiles are close enough for the good trees */
const TWX=TCX*CELL/2,TWZ=TCZ*CELL/2,rectD=(t,x,z)=>Math.hypot(Math.max(0,Math.abs(x-t.cx)-TWX),Math.max(0,Math.abs(z-t.cz)-TWZ));
export const lodCfg={near:34,far:560,land:9e9};
export function lod(x,z){for(const t of tiles){const d=rectD(t,x,z);if(t.lod.length){t.near=d<(t.near?lodCfg.near+12:lodCfg.near);const v=d<lodCfg.land||t.top>96&&d<lodCfg.land*2.2;t.lod[0].visible=t.near;t.lod[1].visible=!t.near&&v}
 if(t.far){t.far.visible=d<Math.min(lodCfg.far,lodCfg.land*.8);if(t.dk!==thinK){t.dk=thinK;t.far.geometry.setDrawRange(0,thinK>=1?Infinity:t.marks[t.cut(thinK)])}}if(t.still)t.still.visible=d<Math.min(lodCfg.far*1.25,lodCfg.land)}}


/* ---------- things people built, gathered per tile ---------- */
const stillGeo=new Map();export const at=(x,z)=>{const t=tileOf(x,z);let g=stillGeo.get(t);if(!g)stillGeo.set(t,g=new Geo());return g};
for(const q of L.RCP.list)for(let u=0,i=0;u<q.L-.1;u+=2.6,i++){const e=Math.min(q.L,u+2.6),X=v=>q.a[0]+q.tx*v+q.nx*q.R,Z=v=>q.a[1]+q.tz*v+q.nz*q.R;at(X(u),Z(u)).rod([X(u),land(X(u),Z(u))+.06,Z(u)],[X(e),land(X(e),Z(e))+.06,Z(e)],.17,i%2?0xfbeee0:0xe5574a,.17,6)}
/* the same painted lip right round the rim, except where the trails come through */
{const c=k=>{const a=k/150*6.2832,G=L.GOB,x0=(G.x0+G.x1)/2,z0=(G.z0+G.z1)/2,s=Math.sin(a),o=Math.cos(a);let lo=0,hi=90;for(let i=0;i<18;i++){const m=(lo+hi)/2;L.gobR(x0+s*m,z0+o*m)<0?lo=m:hi=m}const x=x0+s*lo,z=z0+o*lo;return[x,land(x,z)+.06,z]};for(let k=0;k<150;k++){const a=c(k),b=c(k+1);if(Math.min(a[1],b[1])>L.GRIM.H*.8&&Math.abs(a[1]-b[1])<.8)at(a[0],a[2]).rod(a,b,.17,k%2?0xfbeee0:0xe5574a,.17,6)}}
/* a building with windows gets its own ink */
const winMat=(()=>{const m=ink({cut:1});m.fragmentShader=m.fragmentShader.replace('vec3 o=lit(c,l,0.);',`vec3 o=lit(c,l,0.);if(abs(n.y)<.4){vec2 q=(abs(n.x)>.6?vW.zy:vW.xy)/vec2(1.45,2.25);vec2 f=fract(q),id=floor(q);float w=fwidth(q.x)+fwidth(q.y);float on=step(.20,f.x)*step(f.x,.80)*step(.26,f.y)*step(f.y,.78)*(1.-smoothstep(.25,.7,w));float r=fract(sin(dot(id,vec2(12.9,78.2))+floor(vC.r*40.))*4375.5);vec3 g=r>.62?vec3(1.,.82,.46):mix(uShade*.9,uSky1,.30);o=mix(o,g,on*.92);}`);return m})();
const winGeo=new Geo();
export function house(x,z,w,d,h,c,o={}){const y=o.y??Math.min(land(x-w/2,z-d/2),land(x+w/2,z+d/2),land(x,z))-.4;const g=o.plain?at(x,z):winGeo;g.box(w,h+.4,d,c,x,y+h/2+.2,z);const a=at(x,z);
 if(o.gable){const r=o.roof||0x5d4a52,R=o.gable,q=w/2+.4,e=d/2+.4,t=y+h+.4;if(d>=w){a.quad([x-q,t-.15,z+e],[x,t+R,z+e],[x,t+R,z-e],[x-q,t-.15,z-e],r);a.quad([x,t+R,z+e],[x+q,t-.15,z+e],[x+q,t-.15,z-e],[x,t+R,z-e],r);a.tri([x-w/2,t,z+d/2],[x+w/2,t,z+d/2],[x,t+R-.2,z+d/2],c);a.tri([x+w/2,t,z-d/2],[x-w/2,t,z-d/2],[x,t+R-.2,z-d/2],c)}
  else{a.quad([x+q,t-.15,z+e],[x+q,t+R,z],[x-q,t+R,z],[x-q,t-.15,z+e],r);a.quad([x+q,t+R,z],[x+q,t-.15,z-e],[x-q,t-.15,z-e],[x-q,t+R,z],r);a.tri([x+w/2,t,z+d/2],[x+w/2,t,z-d/2],[x+w/2,t+R-.2,z],c);a.tri([x-w/2,t,z-d/2],[x-w/2,t,z+d/2],[x-w/2,t+R-.2,z],c)}}
 else{a.box(w+.3,.5,d+.3,o.roof||0x6b5f68,x,y+h+.5,z);if(h>8)a.box(w*.3,1.3,d*.3,0x8b8088,x+w*.15,y+h+1.2,z-d*.1)}
 block(x-w/2,x+w/2,z-d/2,z+d/2,y+h+(o.gable||0)*.5);return y}
/* ---------- signs: all the words on one sheet ---------- */
const signC=document.createElement('canvas');signC.width=1024;signC.height=4096;const sq=signC.getContext('2d');const signList=[];
export function sign(text,x,z,yaw,o={}){signList.push({text,x,z,yaw,...o})}

/* ---------- bridges: three stone road bridges and three natural rock arches ---------- */
/* bare rock that is built rather than baked wears the same paint as the cliffs */
const wallG=new Geo();
{const pave=0x57526a,line=0xffcf52,cope=0xf0dcc0,stone=[0xc98a62,0xb87750,0xd69c74],rock=[0xd9804f,0xc4683c,0xe39a66];
 for(const d of L.DECKS){if(d.k==='dive'||d.sus||d.k==='roof')continue;const dx=(d.b[0]-d.a[0])/d.L,dz=(d.b[1]-d.a[1])/d.L,P=(u,v,y)=>[d.a[0]+dx*u-dz*v,y,d.a[1]+dz*u+dx*v],isArch=d.k==='arch',h=d.hw,r=rng(d.a[0]|0);
  const span=d.span,mid=d.L/2,under=u=>{const t=(u-mid)/span;if(d.thin)return Math.abs(t)<1?d.H-2.2-15*t*t:d.y(u)-3;return Math.abs(t)<1?lerp(-3,d.H-(isArch?2.3:1.7),Math.sqrt(1-t*t)):-3};
  const step=1.8;for(let u=0;u<d.L-.01;u+=step){const e=Math.min(u+step,d.L),y0=d.y(u),y1=d.y(e),g=at(...[P(u,0,0)].map(p=>[p[0],p[2]])[0]);
   if(isArch){const c=rock[(r()*3)|0];g.quad(P(u,h,y0+.03),P(e,h,y1+.03),P(e,-h,y1+.03),P(u,-h,y0+.03),0xe8a878,[0,1,0])}
   else{g.quad(P(u,h,y0+.03),P(e,h,y1+.03),P(e,-h,y1+.03),P(u,-h,y0+.03),pave,[0,1,0]);if((u/step|0)%2)g.quad(P(u,.14,y0+.07),P(e,.14,y1+.07),P(e,-.14,y1+.07),P(u,-.14,y0+.07),line,[0,1,0])}
   /* solid sides down to the curve of the arch */
   const b0=Math.min(under(u),y0-.8),b1=Math.min(under(e),y1-.8);
   for(const s of[-1,1]){const bulge=isArch?.9+noise(u*.21,s*3+d.a[0])*1.4:0,w=s*(h+bulge),col=isArch?rock[(r()*3)|0]:stone[(r()*3)|0],N=[-dz*s,isArch?.25:0,dx*s];
    const A=P(u,w,b0),B=P(e,w,b1),C=P(e,s*h,y1),D=P(u,s*h,y0),face=(A,B,C,D,col)=>{g.quad(B,A,D,C,col,N);g.quad(A,B,C,D,col,N)};
    if(!isArch)face(A,B,C,D,col);else{const mixP=(p,q,t)=>[lerp(p[0],q[0],t),lerp(p[1],q[1],t),lerp(p[2],q[2],t)],cut=[0,.34+.16*noise(u*.17,s+4),.68+.14*noise(u*.23,s+9),1],bands=[0x9c4a30,0xc4683c,0xe39a66];
     for(let b=0;b<3;b++){const g=wallG,face=(A,B,C,D)=>{g.quad(B,A,D,C,0xc8663c,N);g.quad(A,B,C,D,0xc8663c,N)},n0=cut[b],m0=cut[b+1],next=[0,.34+.16*noise(e*.17,s+4),.68+.14*noise(e*.23,s+9),1];face(mixP(A,D,n0),mixP(B,C,next[b]),mixP(B,C,next[b+1]),mixP(A,D,m0),bands[(b+(u/7|0))%3])}}
    if(!isArch&&L.DECKS.some(q=>q.of===d&&q.s===s&&Math.abs((u+e)/2-q.m)<2.8)){/* the gap in the wall by the platform */}else if(!isArch){const E=P(u,s*(h-.45),y0+.85),F=P(e,s*(h-.45),y1+.85),Q=P(u,s*(h+.05),y0+.85),R2=P(e,s*(h+.05),y1+.85),G=P(u,s*(h-.45),y0),H=P(e,s*(h-.45),y1);
     g.quad(D,C,R2,Q,col,N);g.quad(Q,R2,C,D,col,N);g.quad(E,F,R2,Q,cope,[0,1,0]);g.quad(Q,R2,F,E,cope,[0,1,0]);g.quad(G,H,F,E,col,[-N[0],0,-N[2]]);g.quad(E,F,H,G,col,[-N[0],0,-N[2]])}
    else if((u/step|0)%2){const q=P(u+.9,s*(h-.15),y0);g.geo(lump.rock[(u|0)%2],col,q[0],q[1]+.05,q[2],.75,.45,.75)}}
   g.quad(P(u,-h-.6,b0),P(e,-h-.6,b1),P(e,h+.6,b1),P(u,h+.6,b0),isArch?0x8a4a34:0x7a5040,[0,-1,0]);g.quad(P(u,h+.6,b0),P(e,h+.6,b1),P(e,-h-.6,b1),P(u,-h-.6,b0),isArch?0x8a4a34:0x7a5040,[0,-1,0]);
   if(under(u)<0&&y0>4&&!d.thin)for(const v of[-h+1,0,h-1]){const q=P(u+.9,v,0);post(q[0],q[2],1.2,y0-2)}}}
}
for(const d of L.DECKS){if(d.k!=='dive')continue;const dx=(d.b[0]-d.a[0])/d.L,dz=(d.b[1]-d.a[1])/d.L,P=(u,v,y)=>[d.a[0]+dx*u-dz*v,d.H+y,d.a[1]+dz*u+dx*v],g=at(P(4,0,0)[0],P(4,0,0)[2]),W1=[0xd9a86a,0xc9925a,0xe2b87c],N=[0,1,0];
 for(let i=0;i<9;i++){const u=i*.9,e=u+.84,c=i>7?0xd8432b:W1[i%3],q=(A,B,C,D,n)=>{g.quad(A,B,C,D,c,n);g.quad(D,C,B,A,c,n)};g.quad(P(u,2.5,.04),P(e,2.5,.04),P(e,-2.5,.04),P(u,-2.5,.04),c,N);g.quad(P(u,-2.5,.04),P(e,-2.5,.04),P(e,2.5,.04),P(u,2.5,.04),c,N);q(P(u,2.5,-.2),P(e,2.5,-.2),P(e,2.5,.04),P(u,2.5,.04),[-dz,0,dx]);q(P(u,-2.5,-.2),P(e,-2.5,-.2),P(e,-2.5,.04),P(u,-2.5,.04),[dz,0,-dx]);if(i===8)q(P(e,2.5,-.2),P(e,-2.5,-.2),P(e,-2.5,.04),P(e,2.5,.04),[dx,0,dz])}
 for(const v of[-1.9,1.9]){g.rod(P(-.4,v,-.35),P(8,v,-.35),.16,0x7a4a30,.16,4);g.rod(P(-.4,v,-2.6),P(6.4,v,-.4),.14,0x7a4a30,.14,4)}
 for(const v of[-2.4,2.4]){for(const u of[.6,3.4,6.2])g.rod(P(u,v,0),P(u,v,1.05),.07,0x7a4a30,.07,5);g.rod(P(.6,v,1.05),P(6.2,v,1.05),.06,0xe8c48c,.06,5)}}
/* ---------- free-standing arches ---------- */
const REDS=[0xc4603a,0xd97c4c,0xb9532f,0xe39a66,0xcf6c42];
const DEL=[[-5.2,-2,2.1],[-5.0,1,1.75],[-4.8,4,1.35],[-4.8,7.2,1.38],[-4.6,10,1.52],[-3.7,12.8,1.62],[-1.9,14.9,1.55],[.2,15.7,1.42],[2.1,15.2,1.35],[3.7,13.5,1.26],[4.5,11.2,1.05],[4.8,9.0,.70],[4.9,7.0,.85],[5.1,4.2,1.05],[5.5,1,1.45],[5.7,-2,1.9]];
for(const a of L.ARCHES){const g=at(a.x,a.z),c=Math.cos(a.yaw),s=-Math.sin(a.yaw),y0=land(a.x,a.z),del=a.k==='del';let p=[];
 if(del){for(let i=0;i<DEL.length-1;i++)for(let k=0;k<3;k++){const q=[-1,0,1,2].map(j=>DEL[clamp(i+j,0,DEL.length-1)]),t=k/3,t2=t*t,t3=t2*t,f=n=>.5*(2*q[1][n]+(q[2][n]-q[0][n])*t+(2*q[0][n]-5*q[1][n]+4*q[2][n]-q[3][n])*t2+(3*q[1][n]-q[0][n]-3*q[2][n]+q[3][n])*t3);p.push([a.x+c*f(0),y0+f(1),a.z+s*f(0),f(2),1.2])}}
 else for(let i=0,n=34;i<=n;i++){const t=Math.PI*(i/n),u=-Math.cos(t)*a.w,v=Math.pow(Math.sin(t),.72)*a.h,x=a.x+c*u,z=a.z+s*u,foot=Math.pow(Math.abs(Math.cos(t)),6);p.push([x,(foot>.3?Math.min(land(x,z),y0):y0)+v-(i===0||i===n?2:0),z,a.t*(.78+foot*.9+.3*(noise(i*.42,a.x)-.5)),1.2])}
 turned(wallG,p,[del?0xe0935c:0xc8623a],{q:14,seed:a.x,rough:.30});for(const q of[-1,1]){const x=a.x+c*a.w*q,z=a.z+s*a.w*q;post(x,z,a.t*(del?.95:1.4),y0+a.h*.6);g.geo(lump.rock[0],REDS[1],x+1.5*q,land(x,z)+.2,z+1.2,1.3,.9,1.2)}}
/* a rock toadstool in the truck park */
{const{x,z}=L.SHROOM,y=land(x,z);turned(wallG,[[x,y-1,z,2.6],[x,y+1.6,z,1.7],[x+.1,y+3.2,z,1.35]],[0xc4603a],{q:10,seed:7});turned(wallG,[[x+.1,y+3.1,z,1.5],[x,y+3.7,z,4.3],[x-.1,y+4.9,z,4.7],[x,y+5.9,z,3.4],[x,y+6.4,z,1.2]],[0xd97c4c],{q:13,seed:9,capTop:1,rough:.3});post(x,z,1.8,y+3)}
/* steel arches under the high road bridges */
for(const d of L.DECKS)if(d.thin){const S=0x5a7a86,mid=d.L/2,dx=(d.b[0]-d.a[0])/d.L,dz=(d.b[1]-d.a[1])/d.L,P=(u,v,y)=>[d.a[0]+dx*u-dz*v,y,d.a[1]+dz*u+dx*v],Y=u=>d.H-4-22*((u-mid)/d.span)**2;for(const v of[-3.4,3.4]){for(let u=mid-d.span;u<mid+d.span-.1;u+=4){const g=at(P(u,0,0)[0],P(u,0,0)[2]);g.rod(P(u,v,Y(u)),P(u+4,v,Y(u+4)),.42,S,.42,5);g.rod(P(u,v,Y(u)),P(u,v,d.y(u)-1),.22,S,.22,4);g.rod(P(u,v,d.y(u)-1.2),P(u+4,v,Y(u+4)),.13,S,.13,4)}}}
/* the gorge bridge: a plank deck slung from two steel towers, nothing under it but air */
for(const d of L.DECKS)if(d.sus){const S=0xb9c2c8,R_=0xd8432b,W=[0xc9925a,0xb87f4a,0xd9a56c],dx=(d.b[0]-d.a[0])/d.L,dz=(d.b[1]-d.a[1])/d.L,P=(u,v,y)=>[d.a[0]+dx*u-dz*v,y,d.a[1]+dz*u+dx*v],A=13,B=d.L-13,H_=17,cab=u=>{const t=clamp((u-A)/(B-A),0,1);return u<A?lerp(1.2,H_,u/A):u>B?lerp(H_,1.2,(u-B)/(d.L-B)):H_-15.4*4*t*(1-t)};
 for(let u=0,i=0;u<d.L-.01;u+=1,i++){const e=Math.min(u+.9,d.L),y=d.y(u),y1=d.y(e),g=at(P(u,0,0)[0],P(u,0,0)[2]),c=W[(i*7)%3];g.quad(P(u,d.hw,y+.03),P(e,d.hw,y1+.03),P(e,-d.hw,y1+.03),P(u,-d.hw,y+.03),c,[0,1,0]);g.quad(P(u,-d.hw,y-.15),P(e,-d.hw,y1-.15),P(e,d.hw,y1-.15),P(u,d.hw,y-.15),0x7a5a42,[0,-1,0]);
  for(const s of[-1,1]){if(i%3===0){const n=Math.min(u+3,d.L);g.rod(P(u,s*d.hw,y+cab(u)),P(n,s*d.hw,d.y(n)+cab(n)),.13,S,.13,4);g.rod(P(u,s*d.hw,y-.2),P(u,s*d.hw,y+Math.max(1.15,cab(u))),.05,S,.05,3);g.rod(P(u,s*d.hw,y+1.1),P(n,s*d.hw,d.y(n)+1.1),.05,R_,.05,4);g.rod(P(u,s*d.hw,y-.3),P(n,s*d.hw,d.y(n)-.3),.16,0x6a7680,.16,4)}}}
 for(const u of[A,B])for(const s of[-1,1]){const g=at(P(u,0,0)[0],P(u,0,0)[2]),q=P(u,s*(d.hw+.3),0);g.rod([q[0],Math.min(land(q[0],q[2]),d.H)-3,q[2]],[q[0],d.H+H_+1,q[2]],.55,S,.38,6);if(s>0)for(const y of[H_,H_*.55])g.rod(P(u,-d.hw,d.H+y),P(u,d.hw,d.H+y),.32,S,.32,5)}}
/* ---------- the tunnels ---------- */
for(const t of TUN){const n=Math.max(4,Math.round(t.len/(t.big?6:2.2))),q=14,P=(u,v,y)=>[t.x+t.dx*u-t.dz*v,y,t.z+t.dz*u+t.dx*v],D=0x7a3f2e,L2=t.len/2;
 const inn=k=>{const a=k/q*Math.PI;return[Math.cos(a)*t.w,t.y-.6+Math.pow(Math.sin(a),.62)*(t.h+.6)]};
 /* the bore */
 for(let i=0;i<n;i++){const u0=(i/n-.5)*t.len,u1=((i+1)/n-.5)*t.len,p0=P((u0+u1)/2,0,0),g=at(p0[0],p0[2]);for(let k=0;k<q;k++){const a=inn(k),b=inn(k+1),m=(k+.5)/q*Math.PI,In=[t.dz*Math.cos(m),-Math.sin(m),-t.dx*Math.cos(m)],A=P(u0,...a),B1=P(u1,...a),C1=P(u1,...b),D1=P(u0,...b),c=(i+k)%3?D:0x6d3628;g.quad(A,B1,C1,D1,c,In);g.quad(D1,C1,B1,A,c,In)}
  if(t.big&&i%2===1){const p=P(u0,0,t.y+t.h-.35);g.box(1.6,.18,.7,0xffe2a0,p[0],p[1],p[2])}}
 /* the land on top: a fine mesh with its own slopes, so it shades and bands like the rock beside it */
 const st=t.big?1.5:1.1,nu=Math.ceil(t.len/st),nv=Math.ceil(2*t.W/st),U_=i=>-L2+i/nu*t.len,V_=j=>-t.W+j/nv*2*t.W,nrm=(u,v)=>{const e=.7,cu=x=>clamp(x,-L2,L2),cv=x=>clamp(x,-t.W,t.W),a=(hill(t,cu(u-e),v)-hill(t,cu(u+e),v))/(2*e),b=(hill(t,u,cv(v-e))-hill(t,u,cv(v+e)))/(2*e),x=t.dx*a-t.dz*b,z=t.dz*a+t.dx*b,l=Math.hypot(x,1,z);return[x/l,1/l,z/l]};
 const top=(i,j)=>{const u=U_(i),v=V_(j);return P(u,v,hill(t,u,v))};
 for(let i=0;i<nu;i++)for(let j=0;j<nv;j++){const N=nrm((U_(i)+U_(i+1))/2,(V_(j)+V_(j+1))/2),a=top(i,j),b=top(i+1,j),c=top(i+1,j+1),d=top(i,j+1);wallG.quad(a,d,c,b,0xc4603a,N);wallG.quad(b,c,d,a,0xc4603a,N)}
 /* skirts down the long sides, then the two faces from the arch up to the skyline, bulging like the wall they sit in */
 for(const s of[-1,1])for(let i=0;i<nu;i++){const j=s<0?0:nv,a=top(i,j),b=top(i+1,j),N=[-t.dz*s,0,t.dx*s];wallG.quad([a[0],t.y-2,a[2]],a,b,[b[0],t.y-2,b[2]],0xc4603a,N);wallG.quad([b[0],t.y-2,b[2]],b,a,[a[0],t.y-2,a[2]],0xc4603a,N)}
 for(const s of[-1,1]){const uu=s*L2,m=t.big?14:7,Q=28,I=k=>{const a=k/Q*Math.PI;return[Math.cos(a)*t.w,t.y-.6+Math.pow(Math.sin(a),.62)*(t.h+.6)]},O=k=>{const f=k/Q,v=t.W*(f<.1?1:f>.9?-1:Math.cos((f-.1)/.8*Math.PI)),h=hill(t,uu,v);return[v,f<.1?lerp(t.y-1,h,f/.1):f>.9?lerp(t.y-1,h,(1-f)/.1):h]};
  const pt=(k,w)=>{const a=I(k),o=O(k),f=w/m,v=lerp(a[0],o[0],f),y=lerp(a[1],o[1],f),bl=(noise(v*.16+t.x,y*.13)-.35)*(t.big?4.5:1.8)*Math.sin(f*Math.PI);return P(uu+s*bl,v,y)};
  for(let k=0;k<Q;k++)for(let w=0;w<m;w++){const a=pt(k,w),b=pt(k,w+1),c=pt(k+1,w+1),d=pt(k+1,w),nn=new THREE.Vector3(b[0]-a[0],b[1]-a[1],b[2]-a[2]).cross(new THREE.Vector3(d[0]-a[0],d[1]-a[1],d[2]-a[2]));if((nn.x*t.dx+nn.z*t.dz)*s<0)nn.negate();nn.x+=t.dx*s*.6;nn.z+=t.dz*s*.6;nn.normalize();const N=[nn.x,nn.y,nn.z];wallG.quad(a,b,c,d,0xc4603a,N);wallG.quad(d,c,b,a,0xc4603a,N)}}}
/* boulders in the rapids: something to steer round, or bounce off */
export const BOULDERS=[];
{const R=rng(17);for(const o of L.BOATED)for(const q of o.d){const n=o!==L.ANI?5:3;for(let k=0;k<n;k++){const s=q.s+q.len*.5+4+k*(o!==L.ANI?6.5:4.5)+R()*2,side=(k%2?1:-1)*(.38+.42*R()),rr=(o!==L.ANI?1.5:.85)*(.8+R()*.6);let i=1;while(i<o.S.length-1&&o.S[i]<s)i++;const a=o.p[i-1],b=o.p[i],t=clamp((s-o.S[i-1])/(o.S[i]-o.S[i-1]),0,1),l=Math.hypot(b[0]-a[0],b[1]-a[1]),fx=(b[0]-a[0])/l,fz=(b[1]-a[1])/l,x=lerp(a[0],b[0],t)-fz*side*o.w,z=lerp(a[1],b[1],t)+fx*side*o.w,y=L.levelAt(o,s);
  turned(wallG,[[x,y-2.5,z,rr*1.1],[x,y-.4,z,rr*1.15],[x+.1,y+rr*.45,z,rr*.95],[x,y+rr*.85,z+.1,rr*.4]],[o===L.GUN?0x4d4452:0x9a8a8c],{q:8,seed:k*7+(z&15),rough:.4,capTop:1});post(x,z,rr,y+rr*.7);BOULDERS.push([x,z,rr])}}}
{const g=wallG.build(),n=g.attributes.position.count,k=new Uint8Array(n*4);for(let i=0;i<n;i++)k[i*4]=12;g.setAttribute('kind',new THREE.BufferAttribute(k,4));const m=new THREE.Mesh(g,landMat());m.frustumCulled=false;scene.add(m)}
/* ---------- camp: tents, chairs, a fire that flickers ---------- */
export const flames=[];
const fire=(x,z)=>{const y=land(x,z),g=at(x,z);for(let i=0;i<9;i++){const a=i/9*6.283;g.geo(lump.rock[i%2],0xb9785a,x+Math.cos(a)*1.1,y+.15,z+Math.sin(a)*1.1,.36,.3,.36)}for(let i=0;i<3;i++){const a=i*2.09;g.rod([x+Math.cos(a)*.7,y+.1,z+Math.sin(a)*.7],[x,y+.55,z],.12,0x6b4a3a,.1,5)}
   const q=new Geo();q.cyl(0,.5,1.5,0xf0742c,0,.75,0,0,0,6);q.cyl(0,.3,1.0,0xffd35a,.08,.55,.06,0,0,5);const m=new THREE.Mesh(q.build(),ink({glow:1}));m.position.set(x,y+.2,z);scene.add(m);flames.push(m)},
  tent=(x,z,c,ry)=>{const y=land(x,z),g=at(x,z),fx=Math.cos(ry),fz=-Math.sin(ry),P=(a,b,h)=>[x+fx*a-fz*b,y+h,z+fz*a+fx*b];for(const s of[-1,1]){g.quad(P(-1.8,s*1.6,0),P(1.8,s*1.6,0),P(1.8,0,2.1),P(-1.8,0,2.1),c);g.quad(P(-1.8,0,2.1),P(1.8,0,2.1),P(1.8,s*1.6,0),P(-1.8,s*1.6,0),c)}g.tri(P(-1.8,-1.6,0),P(-1.8,1.6,0),P(-1.8,0,2.1),0x3a3040);g.tri(P(-1.8,0,2.1),P(-1.8,1.6,0),P(-1.8,-1.6,0),c);post(x,z,1.5,y+1.6)};
const LIGHT=[];
const W_=0xf7f3e8,Dk=0x2a2834;
{const C=L.CAMP;tent(C.x-8,C.z+3,0xe5574a,.4);tent(C.x-2,C.z+9,0xf2b134,-.2);fire(C.x,C.z-3);const g=at(C.x,C.z),y=land(C.x,C.z);for(const s of[-1,1]){g.box(1.1,.1,1,0x3f9c95,C.x+s*3.2,y+.55,C.z-3);g.box(.14,1,1,0x3f9c95,C.x+s*3.8,y+1,C.z-3,0,0,s*-.2)}
 g.box(3.2,.12,1.3,0xb98a5a,C.x+6.5,y+.9,C.z-6);for(const s of[-1,1])g.box(.14,.9,1.1,0x7a5a42,C.x+6.5+s*1.3,y+.45,C.z-6);
 fire(L.UFO.x-8,L.UFO.z+9);tent(L.UFO.x-14,L.UFO.z+7,0x4c86c6,.6);tent(L.DUNE.x-74,L.DUNE.z-62,0x8a5a9c,.8)}
/* ---------- places to take off from ---------- */
export const PADS=L.PADS;
for(const p of PADS){const y=p.roof?L.DECKS.find(d=>d.k==='roof'&&Math.abs(d.a[1]-p.z)<.1&&Math.abs((d.a[0]+d.b[0])/2-p.x)<.1).H:land(p.x,p.z);p.y=y+.12;const g=at(p.x,p.z);if(p.k==='heli'){g.cyl(4.8,4.9,.3,0x4a4658,p.x,y+.06,p.z,0,0,22);g.torus(4,.13,0xffcf3a,p.x,y+.22,p.z,1.5708,0,0,6.283,26,4);for(const s of[-1,1])g.box(.55,.05,3.4,0xfbf4e6,p.x+s,y+.24,p.z);g.box(1.6,.05,.55,0xfbf4e6,p.x,y+.24,p.z);p.y=y+.24}
 else{const C=[0xe5574a,0xf2b134,0x3f9c95,0xfbf0d9];for(let i=0;i<24;i++){const a=i/24*6.2832,b=(i+1)/24*6.2832,Q=(t,q)=>[p.x+Math.cos(t)*q,land(p.x+Math.cos(t)*q,p.z+Math.sin(t)*q)+.10,p.z+Math.sin(t)*q];g.quad(Q(b,5.6),Q(a,5.6),Q(a,4.5),Q(b,4.5),C[i%4],[0,1,0]);g.quad(Q(b,4.5),Q(a,4.5),Q(a,5.6),Q(b,5.6),C[i%4],[0,1,0])}}
 if(p.roof)continue;const fx=p.x+7.2,fz=p.z-5,fy=land(fx,fz);g.rod([fx,fy-1,fz],[fx,fy+5,fz],.08,0xf7f3ea,.06,5);g.cyl(.14,.46,1.9,0xf26a1b,fx+.95,fy+4.8,fz,0,1.4,8)}

/* ---------- cliff dwellings tucked into dark alcoves ---------- */
export const RUINAT=[];
for(const[x0,z0,ux,uz,up]of L.RUINS){const l=Math.hypot(ux,uz),dx=ux/l,dz=uz/l;let x=x0,z=z0,y0=land(x,z),i=0;while(land(x,z)<y0+up&&i++<400){x+=dx*.15;z+=dz*.15}if(i>=400)continue;const y=y0+up*.62,ry=Math.atan2(-dx,-dz),g=at(x,z);let bx=x,bz=z;for(let k=0;k<200&&land(bx,bz)>y;k++){bx-=dx*.15;bz-=dz*.15}g.at(bx-dx*.9,y,bz-dz*.9,ry);RUINAT.push([bx,y,bz,x0,z0]);
 g.ball(1,0x4a2418,0,1.7,-.7,6.6,3.8,1.6,12);g.torus(1,.13,0xd98a58,0,1.7,.4,0,0,0,3.1416,16,5);g.st;{const n=g.p.length;}
 for(let k=0;k<12;k++){const a=k/11*3.14159;g.geo(lump.rock[k%2],0xd08355,Math.cos(a)*6.5,1.5+Math.sin(a)*3.7,.6,1.1,.8,1.3)}
 g.box(13.5,.7,3.4,0xb5633f,0,-.35,.9);[[-4.4,2.4,2.2,0xd8a56e],[-2,2.4,3.5,0xc88f5a],[.7,2.8,2.7,0xdcae7a],[3.7,2.6,1.8,0xc4875a]].forEach(([b,w,h,c])=>{g.box(w,h,1.7,c,b,h/2,.5);g.box(w+.2,.16,1.9,0x8a5a3a,b,h,.5);for(let k=0;k<(h>2.5?2:1);k++){g.box(.5,.75,.1,0x1d120c,b-.5+k*.95,.6+(k?1.5:0),1.38)}for(const s of[-.7,.2,.9])g.rod([b+s,h-.35,1.2],[b+s,h-.35,1.75],.07,0x5a3a24,.07,4)});
 for(const s of[-.22,.22])g.rod([2.1+s,-3.4,2.8],[2.1+s,2.6,1.5],.06,0x8a6a42,.06,4);for(let k=0;k<9;k++)g.rod([1.88,-3+k*.62,2.72-k*.135],[2.32,-3+k*.62,2.72-k*.135],.045,0x8a6a42,.045,3);g.pop()}
/* ---------- rock art: old stories pecked into dark slabs ---------- */
for(const[i,[x,z,yaw]]of L.ART.entries()){const y=land(x,z),g=at(x,z),K_=0xf4dcc0;g.at(x,y,z,yaw);g.geo(lump.rock[i%2],0x9a4a30,0,1.5,.9,3.6,2.4,1.1);g.box(5.2,3.4,.5,0x86402a,0,1.7,0,-.10);const Z=-.33,seg=(a,b,q=.05)=>g.rod([-a[0],a[1],Z+(a[1]-1.7)*.10],[-b[0],b[1],Z+(b[1]-1.7)*.10],q,K_,q,4);
 const man=(X,Y,s)=>{seg([X,Y+.55*s],[X,Y],.07*s);for(const q of[-1,1]){seg([X,Y],[X+q*.2*s,Y-.4*s],.05*s);seg([X,Y+.45*s],[X+q*.32*s,Y+.3*s],.045*s);seg([X+q*.32*s,Y+.3*s],[X+q*.36*s,Y+.65*s],.045*s)}g.ball(.12*s,K_,-X,Y+.75*s,Z+(Y+.75*s-1.7)*.1,1,1,.4,6)},sheep=(X,Y)=>{seg([X-.35,Y],[X+.3,Y],.08);for(const q of[-.3,-.15,.12,.26])seg([X+q,Y],[X+q,Y-.3],.03);seg([X+.3,Y],[X+.44,Y+.22],.045);seg([X+.44,Y+.22],[X+.22,Y+.42],.03);seg([X+.22,Y+.42],[X+.10,Y+.26],.03)},spi=(X,Y,n)=>{let p=[X,Y];for(let k=1;k<n;k++){const a=k*.6,d=k*.032,q=[X+Math.cos(a)*d,Y+Math.sin(a)*d];seg(p,q,.035);p=q}};
 spi(-1.6,2.4,24);man(.1,1.5,1.1+.2*(i%2));man(1.0,1.6,.8);sheep(-1.3,1.1);sheep(1.7,2.5);sheep(.5,2.75);spi(1.9,1.2,15);g.pop();post(x,z,2,y+3)}
/* ---------- ski country: at every hill a lodge, a chairlift to the top, and gates down the first run ---------- */
export const CHAIRS=[];
for(const[i,s]of L.SKI.entries()){const[x,z]=s.lodge,top=s.runs[0][0],dx=top[0]-x,dz=top[1]-z,l=Math.hypot(dx,dz),ux=dx/l,uz=dz/l,sx=-uz,sz=ux,wide=Math.abs(sx)>.7,lx=x-ux*3+sx*15,lz=z-uz*3+sz*15,C=[0x8a5a3a,0x7a4a34,0xa8703f,0x6e4a3a][i%4];
 if(L.roadDist(lx,lz)>13&&L.waterSd(lx,lz)>9){house(lx,lz,wide?13:8,wide?8:13,4.8,C,{gable:3.4,roof:0xf4f7fc,plain:1});const g=at(lx,lz),y=land(lx,lz);for(const q of[-3.6,0,3.6])g.box(wide?1.6:.1,1.7,wide?.1:1.6,0xffd98a,lx+(wide?q:-ux*0+4.06*Math.sign(ux||1)),y+2.3,lz+(wide?4.06*Math.sign(uz||1):q))}
 sign(s.n.toUpperCase(),x+sx*-7-ux*3,z+sz*-7-uz*3,Math.atan2(ux,uz)+.35,{w:6});
 const n=Math.max(6,Math.round(l/13)),A=[x+sx*2+ux*4,z+sz*2+uz*4],B=[top[0]-ux*5+sx*3,top[1]-uz*5+sz*3];const cab=[];CHAIRS.push({n:s.n,p:cab,top:s.runs[0]});let pr=null;for(let k=0;k<=n;k++){const t=k/n,X=lerp(A[0],B[0],t),Z=lerp(A[1],B[1],t),Y=Math.max(land(X,Z),waterY(X,Z)??-99),g=at(X,Z);cab.push([X+sx*1.8,Y+8.6,Z+sz*1.8]);if(k&&k<n&&L.runD(X,Z)<6.5){/* no towers in the middle of a run: the cable just carries on over */}else{g.cyl(.22,.3,9.4,0x5a6a72,X,Y+4,Z,0,0,6);g.rod([X-sx*1.9,Y+8.6,Z-sz*1.9],[X+sx*1.9,Y+8.6,Z+sz*1.9],.14,0x5a6a72,.14,5);post(X,Z,.3,Y+8)}
  if(pr)for(const e of[-1,1]){const P=t=>[lerp(pr[0],X,t)+sx*1.8*e,lerp(pr[1],Y,t)+8.6-Math.sin(t*3.14)*.8,lerp(pr[2],Z,t)+sz*1.8*e];g.rod(P(0),P(.5),.045,Dk,.045,3);g.rod(P(.5),P(1),.045,Dk,.045,3);const c=P(e>0?.3:.75),a=Math.atan2(sx,sz),K=[0xe5574a,0x3f9c95,0xf2b134][i%3];g.rod(c,[c[0],c[1]-2,c[2]],.04,Dk,.04,3);g.box(1.7,.1,.5,K,c[0],c[1]-2.1,c[2],0,a);g.box(1.7,.6,.08,K,c[0]-ux*.25,c[1]-1.75,c[2]-uz*.25,0,a)}pr=[X,Y,Z]}
 const r=s.runs[0];for(let k=7,o=0;k<r.length-5;k+=5,o++){const a=r[k-1],b=r[k],q=Math.hypot(b[0]-a[0],b[1]-a[1])||1,nx=-(b[1]-a[1])/q,nz=(b[0]-a[0])/q,e=(o%2?1:-1)*4.6,X=b[0]+nx*e,Z=b[1]+nz*e,Y=land(X,Z),g=at(X,Z),c=o%2?0xe5352f:0x2f6fd0;for(const p of[-1.1,1.1])g.rod([X+nx*p,Y-.3,Z+nz*p],[X+nx*p,Y+1.7,Z+nz*p],.05,c,.05,4);const Q=(p,h)=>[X+nx*p,Y+h,Z+nz*p];g.quad(Q(-1.1,.9),Q(1.1,.9),Q(1.1,1.6),Q(-1.1,1.6),c);g.quad(Q(-1.1,1.6),Q(1.1,1.6),Q(1.1,.9),Q(-1.1,.9),c)}}
/* ---------- mountain towns: false fronts and painted ladies ---------- */
{const PAL_=[0xd9705a,0x6f9a8c,0xe3b45c,0x7a8fb8,0xc98aa0,0xa9b46a,0xb8654a,0xe8d0a8],R=rng(41);for(const[ti,t]of L.TOWNS.entries()){let n=0;for(let k=0;k<10;k++){const a=k%5,row=k<5?-1:1,x=t.x-15+a*7.4+(R()-.5),z=t.z+row*7.5,w=5.6+R()*1.2,d=6+R()*1.5,h=4+R()*2.6,c=PAL_[(k+ti*3)%8];if(L.roadDist(x,z)<w/2+6.5||L.waterSd(x,z)<6||L.railD(x,z)<8)continue;const y=house(x,z,w,d,h,c,k%3===1?{gable:2.6,roof:0x5d4a52}:{roof:0x6b5a5c}),g=at(x,z);n++;
   /* the false front, a porch, a lamp */if(k%3!==1)g.box(w+.3,1.7,.25,c,x,y+h+1.1,z-row*(d/2));g.box(w+.2,.18,1.6,0x7a5a42,x,y+3.1,z-row*(d/2+.8));for(const s of[-1,1])g.rod([x+s*(w/2-.2),y,z-row*(d/2+1.5)],[x+s*(w/2-.2),y+3.1,z-row*(d/2+1.5)],.08,W_,.08,4)}
  if(!L.SKI.some(q=>q.n===t.n&&Math.hypot(q.lodge[0]-t.x,q.lodge[1]-t.z)<30))sign(t.n.toUpperCase(),t.x+20,t.z,1.2,{w:Math.min(7,3.4+t.n.length*.22)})}}
/* ---------- the hotel over Estes Park. Every window faces you ---------- */
export const HOTEL={x:L.HOTEL.x,z:L.HOTEL.z,y:0};
{const{x,z}=L.HOTEL,y=land(x,z);HOTEL.y=y;house(x,z,30,9,11,0xfaf6ea,{gable:3.6,roof:0xb8402f,y:y-.3});for(const s of[-1,1])house(x+s*13,z+3,7,12,12.6,0xfaf6ea,{gable:3.4,roof:0xb8402f,y:y-.3});const g=at(x,z);g.box(5,3.4,5,0xfaf6ea,x,y+15.8,z);g.cyl(0,3.6,3.4,0xb8402f,x,y+19.2,z,0,.785,4);g.rod([x,y+20.6,z],[x,y+24,z],.06,Dk,.04,4);
 g.box(26,.3,3.4,0xd9d2c4,x,y+.6,z+6.2);for(let i=0;i<9;i++)g.rod([x-12+i*3,y+.6,z+7.6],[x-12+i*3,y+4.2,z+7.6],.14,0xffffff,.14,6);g.box(26,.25,3.6,0xb8402f,x,y+4.3,z+6.2);sign('THE CREAKING PINES HOTEL',x,z+15,0,{w:7})}
/* ---------- Boulder: the brick mall, and the festival in the park ---------- */
export const SCREEN={x:L.FEST.x,z:L.FEST.z-15,y:0,w:17,h:8.6};
{const T=L.TOWNB,C=[0xb8654a,0xc98a62,0x9a5540,0xd9a98a,0xa9745a];for(let k=0;k<10;k++){const s=k%2?1:-1,x=T.x+2+s*13.5,z=T.z-21+(k>>1)*10.4;if(L.roadDist(x,z)<10||Math.hypot(x-L.FEST.x,z-L.FEST.z)<17)continue;house(x,z,8,9.4,5+((k*7)%4)*1.3,C[k%5],{roof:0x5d4a52});const g=at(x,z),y=land(x,z);g.box(1.4,.12,8.6,[0xe5574a,0x3f9c95,0xf2b134][k%3],x-s*4.6,y+3.1,z,0,0,s*.22)}
 for(let k=0;k<5;k++){const z=T.z-20+k*9.6,x=T.x+2,y=land(x,z),g=at(x,z);for(const s of[-1,1])g.rod([x+s*7,y,z],[x+s*7,y+4.6,z],.07,Dk,.06,4);for(let i=0;i<8;i++){const t=i/7,X=x-7+t*14;LIGHT.push([X,y+4.5-Math.sin(t*3.14)*.8,z,0xffe2a0])}}sign('BOULDER',T.x+2,T.z+28,.2);
 const F=L.FEST,y=land(F.x,F.z);SCREEN.y=y+2.2;const g=at(F.x,F.z-15);for(const s of[-1,1]){g.rod([F.x+s*9.2,y-1,F.z-15.4],[F.x+s*9.2,y+12.4,F.z-15.4],.28,Dk,.22,6);g.rod([F.x+s*9.2,y+9,F.z-15.4],[F.x+s*9.2,y,F.z-21],.12,Dk,.12,5);post(F.x+s*9.2,F.z-15.4,.4,y+12)}g.box(18.6,9.8,.3,Dk,F.x,y+6.6,F.z-15.5);block(F.x-9.3,F.x+9.3,F.z-15.9,F.z-15.1,y+11);
 /* the red carpet, velvet ropes, a wall for having your picture taken */
 for(let i=0;i<9;i++){const z=F.z+18-i*3.2,h=land(F.x,z)+.07,h2=land(F.x,z-3.2)+.07;at(F.x,z).quad([F.x-1.5,h,z],[F.x+1.5,h,z],[F.x+1.5,h2,z-3.2],[F.x-1.5,h2,z-3.2],0xc8202f,[0,1,0]);for(const s of[-1,1]){const q=at(F.x,z);q.cyl(.05,.05,1,0xf2c94a,F.x+s*2,h+.5,z,0,0,6);q.ball(.1,0xf2c94a,F.x+s*2,h+1.05,z,1,1,1,6);if(i<8){q.rod([F.x+s*2,h+.95,z],[F.x+s*2,h+.7,z-1.6],.045,0x8a1f3a,.045,4);q.rod([F.x+s*2,h+.7,z-1.6],[F.x+s*2,h2+.95,z-3.2],.045,0x8a1f3a,.045,4)}}}
 for(let r=0;r<4;r++)for(let k=0;k<8;k++){const s=k<4?-1:1,x=F.x+s*(3.6+(k%4)*1.5),z=F.z+6-r*3.1;if(Math.hypot(x-F.x,z-F.z)>18)continue;const h=land(x,z);at(x,z).box(.8,.08,.7,[0x3f6fae,0xe5574a,0xf2b134,0x3f9c95][(k+r)%4],x,h+.4,z).box(.8,.6,.08,[0x3f6fae,0xe5574a,0xf2b134,0x3f9c95][(k+r)%4],x,h+.72,z+.36,.15)}
 {const x=F.x+15,z=F.z+8,h=land(x,z),q=at(x,z);q.box(3,2.2,2.2,0xe5352f,x,h+1.1,z);for(let i=0;i<6;i++)q.box(.52,.1,2.7,i%2?0xffffff:0xe5352f,x-1.3+i*.52,h+3.1,z,.12);q.ball(.8,0xfff2c0,x,h+3.9,z,1.2,.9,1,8);post(x,z,1.8,h+3)}
 sign('BOULDER FILM FESTIVAL',F.x,F.z+20.4,0,{w:8,ht:1.5,h:4.2});for(let i=0;i<13;i++)LIGHT.push([F.x-4.3+i*.72,land(F.x,F.z+20.4)+5.95,F.z+20.5,[0xffe2a0,0xff9a5a][i%2]])}
/* ---------- the red rock amphitheatre: benches, a stage, a wall of light ---------- */
export const STAGE={x:L.ROCKS.x+17,z:L.ROCKS.z,y:0};
{const R_=L.ROCKS,y=land(STAGE.x,STAGE.z);STAGE.y=y;const g=at(STAGE.x,STAGE.z);g.box(8,1.3,17,0x4a4250,STAGE.x+1,y+.65,STAGE.z);for(const s of[-1,1]){for(const x of[-2.4,4.4])g.rod([STAGE.x+x,y+1,STAGE.z+s*8.2],[STAGE.x+x,y+9.4,STAGE.z+s*8.2],.2,0x8a8794,.2,5);g.box(2,5,1.8,Dk,STAGE.x-2.6,y+3.7,STAGE.z+s*6.4);for(let i=0;i<3;i++)g.cyl(.55,.55,.1,0x5a5666,STAGE.x-3.65,y+2.2+i*1.5,STAGE.z+s*6.4,0,1.5708,10)}
 for(const x of[-2.4,4.4])g.rod([STAGE.x+x,y+9.3,STAGE.z-8.2],[STAGE.x+x,y+9.3,STAGE.z+8.2],.22,0x8a8794,.22,5);g.box(8.2,.25,17,0x3a3444,STAGE.x+1,y+9.8,STAGE.z,0,0,.05);block(STAGE.x-1,STAGE.x+5,STAGE.z-8.5,STAGE.z+8.5,y+1.2);for(let i=0;i<14;i++)LIGHT.push([STAGE.x-2.5,y+9.0,STAGE.z-7.6+i*1.17,[0xff5a8a,0x5ad8ff,0xffd25a,0x9a7aff][i%4]]);
 for(let i=0;i<8;i++){const x=R_.x-4-i*4,h=land(x,R_.z)+.18;if(L.waterSd(x,R_.z)<2)continue;for(let k=-3;k<=3;k++){const Z=R_.z+k*3.4,q=land(x,Z)+.2;at(x,Z).box(.7,.36,3.2,0xc9a07a,x,q,Z)}}sign('RED ROCKS',R_.x+20,R_.z+18,1.2)}
/* ---------- Denver ---------- */
for(const[x,z,w,d,h,c,roof]of L.TOWERS){const y=house(x,z,w,d,h,c,{roof:0x5a5464}),g=at(x,z);if(!roof){g.box(w*.5,3,d*.5,c,x,y+h+1.9,z);if(h>40)g.rod([x,y+h+3,z],[x,y+h+12,z],.14,W_,.06,4)}g.box(w+.5,.5,d+.5,0xf2ead8,x,y+h*.62,z)}
{const x=L.CITY.x+98,z=L.CITY.z+60,y=land(x,z),g=at(x,z);house(x,z,20,9,6,0xe8e2d6,{plain:1,roof:0xd0c8ba,y:y-.3});g.cyl(3.6,3.8,3,0xe8e2d6,x,y+8,z,0,0,14);g.ball(3.8,0xf2b92f,x,y+9.4,z,1,1.25,1,16);g.cyl(.5,.6,1.6,0xf2b92f,x,y+14.7,z,0,0,8);for(let i=0;i<6;i++)g.rod([x-4+i*1.6,y,z+5.4],[x-4+i*1.6,y+5.6,z+5.4],.3,W_,.3,7);g.box(11,.6,2.4,W_,x,y+5.9,z+5);for(let i=0;i<5;i++)g.box(9-i,.3,3.6-i*.6,0xd9d2c4,x,y+.15+i*.3,z+7.4);sign('ONE MILE UP, EXACTLY',x+13,z+9,.3,{w:6})}
sign('DENVER',L.CITY.x-22,L.CITY.z+22,-.6);
/* ---------- the airport: a tent city, a tower, two miles of runway, and nobody will say who ordered the horse ---------- */
{const A=L.AIR,x=A.tx,z=A.tz+4,y=land(x,z);house(x,z,96,11,6,0xdfe6ea,{y:y-.3,roof:0xe8ecee});const g=at(x,z),K=0xfdfdfb;for(let i=0;i<14;i++)for(const s of[-1,1]){const X=x-45.5+i*7,Z=z+s*3.2,q=at(X,Z),h=(i%4===1?11:8.4),n=8;for(let k=0;k<n;k++){const a=k/n*6.2832,b=(k+1)/n*6.2832,e=(t,r,H)=>[X+Math.cos(t)*r*1.1,y+6.4+H,Z+Math.sin(t)*r];q.quad(e(b,3.7,0),e(a,3.7,0),e(a,1.2,h*.30),e(b,1.2,h*.30),K,[Math.cos((a+b)/2),.8,Math.sin((a+b)/2)]);q.tri(e(b,1.2,h*.30),e(a,1.2,h*.30),[X,y+6.4+h*.82,Z],0xf0f2f4,[Math.cos((a+b)/2),.4,Math.sin((a+b)/2)])}}
 {const X=x-64,Z=z+2,q=at(X,Z);q.cyl(1.5,2.2,19,0xd6dce0,X,y+9.5,Z,0,0,10);q.cyl(3.6,2.4,2.6,0x5f86a0,X,y+20,Z,0,0,10);q.cyl(3.9,3.9,.5,W_,X,y+21.5,Z,0,0,10);q.rod([X,y+21.5,Z],[X,y+27,Z],.1,0xe5352f,.05,4);post(X,Z,2.2,y+20)}
 sign('MILE HIGH INTERNATIONAL',x,z+15,0,{w:9,ht:1.5,h:2.4});sign('PLEASE DO NOT LOOK AT THE HORSE',L.HORSE.x+13,L.HORSE.z+8,.5,{w:7});
 /* paint on the runway, and its lights */
 for(let X=A.rx0+14;X<A.rx1-10;X+=10)at(X,A.rz).box(5,.04,.5,0xffffff,X,land(X,A.rz)+.06,A.rz);for(const e of[A.rx0-2,A.rx1+2])for(let k=-4;k<=4;k++)at(e,A.rz).box(7,.04,.9,0xffffff,e,land(e,A.rz)+.06,A.rz+k*2.1);for(let X=A.rx0-6;X<=A.rx1+6;X+=11)for(const s of[-1,1])LIGHT.push([X,land(X,A.rz+s*12.4)+.35,A.rz+s*12.4,0xfff0b0]);
 for(const p of L.PLANES){const h=land(p.x,p.z)+.07;for(let k=0;k<18;k++)at(p.x,p.z+k).box(.3,.04,.7,0xf2b134,p.x,h,p.z+10-k*1.1)}}
/* ---------- mines: a timbered mouth in the hill, a headframe over the shaft, carts waiting on the rails ---------- */
export const cartGeo=(g,c=0x8a6a4a)=>{g.box(1.15,.12,1.7,0x3a3438,0,.42,0);const q=[[-.62,1.3],[.62,1.3],[.46,.5],[-.46,.5]];for(const s of[-1,1]){const n=[s,.1,0],A=[s*.48,.5,-.75],B=[s*.48,.5,.75],C=[s*.70,1.32,.95],D=[s*.70,1.32,-.95];g.quad(A,B,C,D,c,n);g.quad(D,C,B,A,c,n);const E=[-.48,.5,s*.75],F=[.48,.5,s*.75],G=[.70,1.32,s*.95],H=[-.70,1.32,s*.95];g.quad(E,F,G,H,c,[0,.1,s]);g.quad(H,G,F,E,c,[0,.1,s])}g.box(1.0,.06,1.5,0x4a3a34,0,.52,0);for(const s of[-1,1]){g.rod([s*.72,1.33,-.97],[s*.72,1.33,.97],.05,0x5a5058,.05,4);g.rod([-.72,1.33,s*.97],[.72,1.33,s*.97],.05,0x5a5058,.05,4);for(const z of[-.5,.5])g.cyl(.24,.24,.12,0x2a2630,s*.5,.24,z,0,1.5708,10)}return g};
for(const m of L.MINES){const fx=-Math.sin(m.yaw),fz=-Math.cos(m.yaw),rx=-fz,rz=fx,y=land(m.x,m.z);let d=4;while(d<24&&land(m.x+fx*d,m.z+fz*d)<y+3.2)d+=.25;m.y=y;const px=m.x+fx*(d-1.6),pz=m.z+fz*(d-1.6),W=(u,v,h)=>[px+fx*u+rx*v,y+h,pz+fz*u+rz*v],g=at(px,pz),T=0x9a6a42,T2=0x7a5234;m.px=px;m.pz=pz;
 g.quad(W(.1,-2.1,-.2),W(.1,2.1,-.2),W(.1,2.1,3.7),W(.1,-2.1,3.7),0x120c10,[-fx,0,-fz]);g.quad(W(.1,-2.1,3.7),W(.1,2.1,3.7),W(.1,2.1,-.2),W(.1,-2.1,-.2),0x120c10,[-fx,0,-fz]);
 for(const u of[0,-1.4])for(const s of[-1,1])g.rod(W(u,s*2.4,-.4),W(u,s*2.1,3.9),.28,s>0?T:T2,.26,6);for(const u of[0,-1.4])g.rod(W(u,-2.8,3.9),W(u,2.8,3.9),.3,T,.3,6);for(let k=0;k<7;k++)g.rod(W(-1.7,-2.4+k*.8,4.25),W(.6,-2.4+k*.8,4.6),.24,k%2?T:T2,.24,5);for(let k=0;k<12;k++){const a=k/11*3.1416;g.geo(lump.rock[k%2],[0x9a8a86,0xb09c94][k%2],...W(.5,Math.cos(a)*3.9,Math.sin(a)*5.4-.2),1.1,1,1.1)}
 for(const s of[-.55,.55])g.rod(W(.2,s,.12),W(-14,s,.12),.07,0x6a5a5a,.07,4);for(let k=0;k<13;k++)g.rod(W(-k*1.1,-.95,.03),W(-k*1.1,.95,.03),.11,T2,.11,4);
 g.at(...W(-10.4,0,.05),m.yaw);cartGeo(g);for(let k=0;k<7;k++)g.ball(.24,k%2?0xf2c03a:0xb98a3a,-.35+(k%3)*.35,1.2,-.5+(k*.37%1),1,.8,1,6);g.pop();
 /* the headframe and its shed */
 const hx=m.x+rx*13-fx*2,hz=m.z+rz*13-fz*2,hy=land(hx,hz),q=at(hx,hz);if(L.roadDist(hx,hz)>7&&L.waterSd(hx,hz)>4){for(const a of[-1,1])for(const b of[-1,1])q.rod([hx+a*2.4,hy-1,hz+b*2.4],[hx+a*.8,hy+13,hz+b*.8],.24,T2,.2,5);for(const h of[4,8,12]){const w=2.4-1.6*h/13;for(const s of[-1,1]){q.rod([hx-w,hy+h,hz+s*w],[hx+w,hy+h,hz+s*w],.14,T,.14,4);q.rod([hx+s*w,hy+h,hz-w],[hx+s*w,hy+h,hz+w],.14,T,.14,4)}}q.torus(1.25,.12,0x4a4048,hx,hy+14,hz,0,.6,0,6.283,18,5);for(let k=0;k<4;k++){const a=k*.785;q.rod([hx-Math.cos(a)*1.2*.8,hy+14+Math.sin(a)*1.2,hz+Math.cos(a)*1.2*.56],[hx+Math.cos(a)*1.2*.8,hy+14-Math.sin(a)*1.2,hz-Math.cos(a)*1.2*.56],.05,0x4a4048,.05,3)}post(hx,hz,2.4,hy+12);house(hx+rx*7,hz+rz*7,6,7,4,0x8a6a52,{gable:2.4,roof:0x9a5a3a,plain:1})}
 sign(m.n.toUpperCase(),...(q=>[q[0],q[2]])(W(-6,-5.4,0)),m.yaw+Math.PI+.4,{w:6})}
/* old workings on the red mountains, long since quiet */
for(const[a,b]of[[-300,170],[-268,200],[-246,196],[74,-96],[30,-100],[312,-214]]){const x=L.k(a),z=L.k(b);if(L.roadDist(x,z)<10||L.trailD(x,z)<7||L.waterSd(x,z)<5)continue;const y=land(x,z),g=at(x,z);g.at(x,y,z,a);g.box(5,4,4,0x7a6256,0,1.6,0,0,0,.09);g.box(5.6,.2,2.8,0x9a5a3a,0,4.1,-1.1,.5,0,.09);g.box(5.6,.2,2.8,0x9a5a3a,0,4.1,1.1,-.5,0,.09);for(let k=0;k<3;k++)g.rod([4+k*2.4,3.4-k*1.2,-.8],[4+k*2.4,-1.5,-.8],.14,0x6b5246,.14,4);g.box(8,.16,1.6,0x8a7060,6,2.0,0,0,0,-.42);g.pop();post(x,z,2.8,y+4)}
/* ---------- the narrow gauge ---------- */
{const R_=L.RAIL,Y=i=>land(...R_[i])+.22;for(let i=1;i<R_.length;i++){const a=R_[i-1],b=R_[i],l=Math.hypot(b[0]-a[0],b[1]-a[1]),nx=-(b[1]-a[1])/l,nz=(b[0]-a[0])/l,g=at(a[0],a[1]),y0=Y(i-1),y1=Y(i);for(const s of[-.5,.5])g.rod([a[0]+nx*s,y0,a[1]+nz*s],[b[0]+nx*s,y1,b[1]+nz*s],.07,0x8a8088,.07,4);const n=Math.max(1,Math.round(l/1.4));for(let k=0;k<n;k++){const t=k/n,x=lerp(a[0],b[0],t),z=lerp(a[1],b[1],t),y=lerp(y0,y1,t)-.12;g.rod([x-nx*1,y,z-nz*1],[x+nx*1,y,z+nz*1],.12,0x6b4a3a,.12,4)}}
 for(const s of L.STATIONS){const x=s.x+(s.n==='Durango'?-9:-9),z=s.z;house(x,z,7,12,4,0xf2c95a,{gable:2.4,roof:0x7a3a34});const g=at(x,z),y=land(x,z);g.box(3.4,.3,13,0xb98a5a,x+5.2,y+.25,z);sign(s.n.toUpperCase(),x+3.8,z,1.5708,{y:y+3.4,free:1,w:4.4,ht:.9});post(x,z,4,y+5)}}
/* ---------- hot springs: turquoise pools with stone lips, stepping down to the river, and a bathhouse ---------- */
{const g=new Geo();for(const[x,z,r,h]of L.POOLS){const y=L.SPA.y+h,n=22;for(let i=0;i<n;i++){const a=i/n*6.2832,b=(i+1)/n*6.2832,q=t=>[x+Math.cos(t)*(r+.1)*(1+.06*Math.sin(t*3+x)),y,z+Math.sin(t)*(r+.1)*(1+.06*Math.sin(t*3+x))];g.tri([x,y,z],q(b),q(a),0x3fc8c4,[0,1,0])}for(let i=0;i<Math.round(r*3.2);i++){const a=i/Math.round(r*3.2)*6.2832,q=(r+.55)*(1+.06*Math.sin(a*3+x)),X=x+Math.cos(a)*q,Z=z+Math.sin(a)*q;at(X,Z).geo(lump.rock[i%2],[0xe8d0b0,0xd9a874,0xc98f62][i%3],X,Math.max(y+.12,land(X,Z)),Z,.75,.42,.75)}}
 const m=new THREE.Mesh(g.build(),new THREE.ShaderMaterial({uniforms:U,transparent:true,vertexShader:'varying vec3 vW;void main(){vW=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}',fragmentShader:GLSL+'varying vec3 vW;void main(){float a=texture2D(uNoise,vW.xz*.06+vec2(sin(uT*.2)*.02,0.)).r,b=texture2D(uNoise,vW.xz*.21+uT*.004).r;vec3 c=mix(vec3(.16,.62,.68),vec3(.42,.86,.80),smoothstep(.44,.56,a*.6+b*.4));c=mix(c,vec3(.95,1.,.98),smoothstep(.66,.70,b)*.5);gl_FragColor=vec4(mist(c*mix(vec3(1.),uLight,.4)*mix(1.,.62,uNight),vW),.90);}'}));m.renderOrder=4;scene.add(m);
 house(L.SPA.x+27,L.SPA.z-2,8,11,4.4,0xd9a874,{gable:2.6,roof:0x4f7a72});sign('HOT SPRINGS',L.SPA.x+18,L.SPA.z+9,.5,{w:5.4});for(const s of[-1,1]){const x=L.SPA.x-12+s*3,z=L.SPA.z+10,g=at(x,z),y=land(x,z);g.box(1,.12,2.4,0xf2b134,x,y+.5,z);g.box(1,.1,1.1,0xf2b134,x,y+.85,z+1.4,-.7)}}
/* ---------- the watchtower: some people wait here every night ---------- */
{const{x,z}=L.UFO,X=x-19,Z=z-6,y=land(X,Z),g=at(X,Z);for(const a of[-1,1])for(const b of[-1,1])g.rod([X+a*2.2,y-1,Z+b*2.2],[X+a*1.8,y+5,Z+b*1.8],.16,0x8a8794,.16,5);g.box(5,.25,5,0xb98a5a,X,y+5,Z);for(const s of[-1,1]){g.rod([X-2.4,y+6,Z+s*2.4],[X+2.4,y+6,Z+s*2.4],.06,W_,.06,4);g.rod([X+s*2.4,y+6,Z-2.4],[X+s*2.4,y+6,Z+2.4],.06,W_,.06,4)}for(let k=0;k<9;k++)g.box(1.3,.12,.5,0xb98a5a,X+3.4+k*.1*0,y+.3+k*.55,Z+4.6-k*.42);post(X,Z,2.4,y+5);const h=at(X-9,Z);h.ball(3.4,0xe8ecee,X-9,land(X-9,Z)+.6,Z,1,.8,1,14);h.torus(3.45,.2,0x5fd8a0,X-9,land(X-9,Z)+1,Z,1.5708,0,0,6.283,20,5);post(X-9,Z,3.2,y+3);sign('UFO WATCHTOWER',X+6,Z+9,.5,{w:6});
 for(let k=0;k<30;k++){const a=k*.2094;for(const q of[6.4,4.2]){const px=x+Math.cos(a)*q,pz=z+Math.sin(a)*q;at(px,pz).geo(lump.rock[k%2],k%3?0xd9c8a0:0x8fe0b8,px,land(px,pz)+.05,pz,.3,.2,.3)}}}
/* geysers steam in a ring of white stone */
for(const v of L.LIFTS)if(v.k==='gey')for(let k=0;k<16;k++){const a=k*.3927,x=v.x+Math.cos(a)*2,z=v.z+Math.sin(a)*2;at(x,z).geo(lump.rock[k%2],k%2?0xf0dcc0:0xdc9a5c,x,land(x,z)+.05,z,.6,.35,.6)}
/* ---------- the marina ---------- */
{const K=L.LAKE,sh=(dx,dz)=>{let q=0;while(L.lakeSd(K.x+dx*q,K.z+dz*q)<-1&&q<200)q+=.5;return[K.x+dx*q,K.z+dz*q]},[x,z]=sh(.35,-.94),y=K.y+1;for(let i=0;i<16;i++){const X=x-.35*i*1.5,Z=z+.94*i*1.5,g=at(X,Z);g.box(3,.16,1.42,[0xc9925a,0xb87f4a][i%2],X,y,Z,0,.36);if(i%3===0)for(const s of[-1,1])g.rod([X+s*1.3,y-3,Z+s*.5],[X+s*1.3,y+.8,Z+s*.5],.13,0x7a5a42,.13,5)}house(x+9,z-6,8,6,3.6,0x3f6f9c,{gable:2.2,roof:0xf2ead8});sign('SUMMIT MARINA',x-8,z-7,.2,{w:5.4})}
/* ---------- wind farm on the plains ---------- */
export const MILLS=[[534,-34],[560,-62],[540,-92],[576,-108],[588,-22],[566,4],[540,30]].map(p=>[L.k(p[0]),L.k(p[1])]).map(([x,z])=>{const y=land(x,z),g=at(x,z);g.cyl(.55,1.1,26,0xf4f6f8,x,y+13,z,0,0,9);g.box(1.5,1.5,3.4,0xe8ecf0,x,y+26.4,z+.3);post(x,z,1.1,y+26);return[x,y+26.4,z-1.7]});
/* ---------- the top of Pikes Peak: a summit house with famous doughnuts ---------- */
{const p=L.mtn('Pikes Peak'),x=p.x+4,z=p.z-7,y=land(x,z);if(L.roadDist(x,z)>5){house(x,z,7,5,3.4,0xb8a090,{roof:0x6b5a5c,y:y-.6})}sign('PIKES PEAK 14,115 FT',p.x-6,p.z+6,.4,{w:6});sign('BIGFOOT XING',L.BIGFOOT.x+9,L.BIGFOOT.z+4,.6,{w:4.6})}
/* a cairn and a flag on every fourteener */
export const TOPS=L.MTS.filter(m=>m.h>=132&&m.n!=='Pikes Peak').map(m=>{let bx=m.x,bz=m.z,b=-9;for(let i=-4;i<=4;i++)for(let j=-4;j<=4;j++){const h=land(m.x+i*2,m.z+j*2);if(h>b){b=h;bx=m.x+i*2;bz=m.z+j*2}}const g=at(bx,bz);for(let k=0;k<6;k++)g.geo(lump.rock[k%2],[0xb9b4b6,0x9a969e][k%2],bx+(k%2-.5)*.4*(1-k*.14),b+.2+k*.34,bz+((k>>1)%2-.5)*.4*(1-k*.14),.75-k*.09,.36,.7-k*.09);g.rod([bx,b+1.8,bz],[bx,b+4,bz],.04,Dk,.04,4);const c=[0xe5574a,0xf2b134,0x3f9c95,0x3f6fae][Math.abs(m.x|0)%4];g.tri([bx,b+4,bz],[bx+1.3,b+3.65,bz],[bx,b+3.3,bz],c);g.tri([bx,b+3.3,bz],[bx+1.3,b+3.65,bz],[bx,b+4,bz],c);return{n:m.n,x:bx,z:bz,y:b}});
/* ---------- where you turn wild: two carved posts and a paw print ---------- */
for(const w of L.WILD){const a=w.k==='moose'?.6:w.k==='elk'?1.2:w.k==='lion'?-.4:.3,x=w.x+Math.sin(a)*(w.r-3),z=w.z+Math.cos(a)*(w.r-3);sign({ram:'BE A RAM',elk:'BE AN ELK',moose:'BE A MOOSE',lion:'BE A LION'}[w.k],x,z,a,{w:4.4})}
/* ---------- names for the good bits ---------- */
{const S_=(t,x,z,a,w)=>sign(t,L.k(x),L.k(z),a,{w});sign('TRUCK PARK',L.BA.x0+4,L.BA.z0-3,-.4,{w:5.4});sign('THE WHALEBACK',L.SUB.x-24,L.SUB.z-9,.9,{w:5});sign('STAIRCASE',L.STAIR.x+24,L.STAIR.z-14,.6,{w:4.4});sign('THE SLAB',L.SLIDE.x+10,L.SLIDE.z-20,-.5,{w:4});sign('CRUSH THESE',L.CRUSH[0][0]-7,L.CRUSH[0][1]-4,.2,{w:4.6});
 S_('MILLION DOLLAR HWY',-342,150,1.4,6);S_('CONTINENTAL DIVIDE',262,-198,0,6.2);S_('BLACK CANYON',-284,2,-.6,5.4);S_('ROYAL GORGE',288,101,.3,5.4);S_('GREAT SAND DUNES',162,206,-1.2,6.2);S_('GARDEN OF THE GODS',470,-80,1.3,6.4);S_('MESA VERDE',-506,392,.6,5.2);S_('CRESTED BUTTE',-200,-2,.8,5.4);S_('FRUITA',-466,-78,.4,4);S_('PRAIRIE DOG TOWN',452,120,.4,6);S_('MAROON LAKE',-122,-74,1.1,5);S_('MOOSE XING',146,-300,1.5,4.4);S_('WELCOME TO COLORFUL COLORADO',560,-222,.6,7)}
{const g=new Geo();for(const[x,y,z,c]of LIGHT)g.ball(.17,c,x,y,z,1,1.2,1,6);if(g.p.length){const m=new THREE.Mesh(g.build(),ink({glow:1}));scene.add(m)}}
/* ---------- waterfalls ---------- */
/* name, a point down in the open, the way up into the wall, how far to go, width */
export const FALLS=L.FALLS;
{const S_={P:[],Uv:[],Le:[],As:[],ix:[]};
 for(const f of FALLS){/* walk up the wall to its rim, then let the water run back down */
  let q=0,top=land(f.x,f.z);for(let i=0;i<120;i++){const h=land(f.x+f.ux*i*.5,f.z+f.uz*i*.5);if(h>top+.02){top=h;q=i*.5}if(i*.5>16&&i*.5>q+3)break}
  const dx=-f.ux,dz=-f.uz,pt=s=>[f.x+f.ux*(q-s),f.z+f.uz*(q-s)],flo=s=>{const[x,z]=pt(s),w=waterY(x,z);return w!==null?w+.12:land(x,z)+.45};let s=0,y=flo(0),vy=0,air=false,len=0,ps=0,py=y;const path=[[0,y,0]];
  for(let i=0;i<1500&&s<q+6;i++){if(!air){const n=s+.3,h=flo(n);if((y-h)/.3>1.35){air=true;vy=-1;s=n}else{s=n;y=h}}else{vy-=.7;s+=2.4*.035;y+=vy*.035;const h=flo(s);if(y<=h){y=h;air=false}}if(Math.hypot(s-ps,y-py)>.9){len+=Math.hypot(s-ps,y-py);path.push([s,y,len]);ps=s;py=y}}
  const e=pt(s);f.end=[e[0],y,e[1]];f.dx=dx;f.dz=dz;f.top=path[0][1];const b=S_.P.length/3,T=path[path.length-1][2];path.forEach(([s,y,l],i)=>{const[x,z]=pt(s),w=f.w*.5*(1+.55*l/T);for(let k=0;k<=4;k++){const q=k/4-.5,o=q*2*w*(1+.25*Math.sin(l*.21+k))+Math.sin(l*.07)*.5,d=.5*(1-4*q*q);S_.P.push(x-dz*o+dx*d,y,z+dx*o+dz*d);S_.Uv.push(k/4,l/T);S_.Le.push(T);S_.As.push(1,0,1)}if(i)for(let k=0;k<4;k++){const a=b+i*5+k;S_.ix.push(a-5,a,a-4,a-4,a,a+1)}})}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(S_.P,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(S_.Uv,2));g.setAttribute('len',new THREE.Float32BufferAttribute(S_.Le,1));g.setAttribute('aS',new THREE.Float32BufferAttribute(S_.As,3));g.setIndex(S_.ix);const q=new THREE.Mesh(g,fallMat());q.frustumCulled=false;q.renderOrder=5;scene.add(q);
 /* hanging gardens: ferns and flowers where the rock drips */
 const R=rng(4);for(const f of FALLS)for(let i=0;i<26;i++){const o=(R()-.5)*16,u=R()*9,x=f.end[0]-f.dz*o+f.ux*u,z=f.end[2]+f.dx*o+f.uz*u,y=land(x,z);if(y<.4)continue;at(x,z).geo(lump.leaf[i%3],[0x5f9a4a,0x7db455,0x4f8a48][i%3],x,y+.2,z,.5+R()*.6,.3+R()*.3,.5+R()*.6)}}

/* ---------- round puffs: mist, spray, dust, all in one draw ---------- */
const PN=320,puffA=new Float32Array(PN*4),puffC=new Float32Array(PN*4),puffs=[];
{const g=new THREE.InstancedBufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3));g.setIndex([0,1,2,0,2,3]);g.setAttribute('aP',new THREE.InstancedBufferAttribute(puffA,4).setUsage(THREE.DynamicDrawUsage));g.setAttribute('aC',new THREE.InstancedBufferAttribute(puffC,4).setUsage(THREE.DynamicDrawUsage));
 const m=new THREE.Mesh(g,new THREE.ShaderMaterial({transparent:true,depthWrite:false,vertexShader:'attribute vec4 aP,aC;varying vec4 vC;varying vec2 q;void main(){vC=aC;q=position.xy;vec3 r=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]),u=vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]);r=normalize(r);u=normalize(u);vec4 e=viewMatrix*vec4(aP.xyz,1.);vC.a*=smoothstep(6.,13.,-e.z/length(viewMatrix[0].xyz)-aP.w*2.);gl_Position=projectionMatrix*viewMatrix*vec4(aP.xyz+(r*q.x+u*q.y)*aP.w,1.);}',fragmentShader:'varying vec4 vC;varying vec2 q;void main(){float d=length(q);float e=fwidth(d);float a=1.-smoothstep(1.-e*1.5,1.,d);if(a<.02)discard;gl_FragColor=vec4(vC.rgb*mix(1.,.93,smoothstep(.55,.60,d+q.y*-.3)),vC.a*a);}'}));m.frustumCulled=false;m.renderOrder=7;scene.add(m);puffs.mesh=m}
export function puff(x,y,z,o={}){if(puffs.length>=PN-70)return;const sp=o.v??4;puffs.push({x,y,z,vx:(Math.random()-.5)*sp*2+(o.vx||0),vy:Math.random()*sp*(o.up??1)+(o.vy||0),vz:(Math.random()-.5)*sp*2+(o.vz||0),s:(o.s??.5)*(.7+Math.random()*.7),t:0,l:(o.l??.6)*(.7+Math.random()*.6),c:o.c??0xffffff,a:o.a??.9,g:o.g??9,grow:o.grow??1.2})}
export const burst=(n,x,y,z,o)=>{for(let i=0;i<n;i++)puff(x,y,z,o)};
const MISTS=[];FALLS.forEach((f,k)=>{const n=f.w>10?30:f.w>4?12:8;for(let i=0;i<n;i++)MISTS.push([f.end[0]-f.dz*(hashy(k*31+i)-.5)*f.w*1.3+f.dx*hashy(k*17+i)*2,f.end[1],f.end[2]+f.dx*(hashy(k*31+i)-.5)*f.w*1.3+f.dz*hashy(k*17+i)*2,hashy(k*7+i*3),f.w>10?.8+hashy(i+k)*.8:1.5+hashy(i+k)*1.3])});
for(const[k,p]of L.POOLS.entries())for(let i=0;i<4;i++)MISTS.push([p[0]+(hashy(k*13+i)-.5)*p[2]*1.4,L.SPA.y+p[3]+.2,p[1]+(hashy(k*29+i)-.5)*p[2]*1.4,hashy(k*5+i*3),1.2+hashy(i+k)]);
for(const v of L.LIFTS)if(v.k==='gey')for(let i=0;i<5;i++)MISTS.push([v.x+(hashy(i+v.x)-.5)*2,land(v.x,v.z)+.2+i*.8,v.z+(hashy(i*3+v.z)-.5)*2,hashy(i*7),1.3]);
function hashy(n){const s=Math.sin(n*127.1+3.7)*43758.5;return s-Math.floor(s)}
const PCOL=new THREE.Color();
export function puffStep(dt,t,px,pz){let n=0;for(const m of MISTS){if(Math.hypot(m[0]-px,m[2]-pz)>190)continue;const k=(t*.32+m[3])%1;puffA[n*4]=m[0]+Math.sin(m[3]*40+k*3)*1.2;puffA[n*4+1]=m[1]+k*3.6;puffA[n*4+2]=m[2]-k*2.2;puffA[n*4+3]=m[4]*(.45+k*.9);puffC[n*4]=.95;puffC[n*4+1]=.98;puffC[n*4+2]=.98;puffC[n*4+3]=.62*Math.sin(Math.min(1,k*1.05)*Math.PI);n++}
 for(let i=puffs.length-1;i>=0;i--){const p=puffs[i];p.t+=dt;if(p.t>p.l){puffs[i]=puffs[puffs.length-1];puffs.pop();continue}p.vy-=p.g*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;const k=p.t/p.l;puffA[n*4]=p.x;puffA[n*4+1]=p.y;puffA[n*4+2]=p.z;puffA[n*4+3]=p.s*(1+k*p.grow)*(k>.7?(1-k)/.3:1);PCOL.setRGB((p.c>>16&255)/255,(p.c>>8&255)/255,(p.c&255)/255);puffC[n*4]=PCOL.r;puffC[n*4+1]=PCOL.g;puffC[n*4+2]=PCOL.b;puffC[n*4+3]=p.a;n++}
 const g=puffs.mesh.geometry;g.instanceCount=n;g.attributes.aP.needsUpdate=true;g.attributes.aC.needsUpdate=true}
/* ---------- rain and snow, streaks that wrap round you ---------- */
export const rain=(()=>{const n=520,g=new THREE.InstancedBufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute([-1,0,0,1,0,0,1,1,0,-1,1,0],3));g.setIndex([0,1,2,0,2,3]);const s=new Float32Array(n*3);for(let i=0;i<n*3;i++)s[i]=hashy(i*1.7+.3);g.setAttribute('aS',new THREE.InstancedBufferAttribute(s,3));g.instanceCount=n;
 const m=new THREE.Mesh(g,new THREE.ShaderMaterial({uniforms:{...U,uK:{value:0},uSnow:{value:0}},transparent:true,depthWrite:false,vertexShader:`uniform float uT,uK,uSnow;uniform vec3 uP;attribute vec3 aS;varying float vA;void main(){vec3 R=vec3(46.,30.,46.);float sp=mix(34.,3.4,uSnow);vec3 v=vec3(-5.,-sp,2.);vec3 p=aS*R+vec3(v.x*uT*mix(1.,.35,uSnow)+uSnow*sin(uT+aS.x*20.)*1.4,v.y*uT,v.z*uT);p=mod(p-uP,R)-R*.5+uP;p.y+=6.;vec3 r=normalize(vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]));vec3 u=normalize(vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]));vec3 d=mix(normalize(v)*-1.5,u*.24,uSnow);p+=r*position.x*mix(.026,.12,uSnow)+d*(position.y-.5*uSnow);vA=step(aS.y*.999,uK);gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,fragmentShader:'uniform vec3 uSky2;uniform float uSnow;varying float vA;void main(){if(vA<.5)discard;gl_FragColor=vec4(mix(uSky2,vec3(1.),.4+.6*uSnow),mix(.55,.95,uSnow));}'}));m.frustumCulled=false;m.renderOrder=8;m.visible=false;scene.add(m);return m})();
/* ---------- finish: signs, then bake everything that stands still ---------- */
{const cv=signC;sq.fillStyle='#5a3d31';sq.fillRect(0,0,1024,4096);const P=[],Uv=[],ix=[],face='"National Park",Arial,sans-serif';
 signList.forEach((s,i)=>{const c=i%2,r=i>>1,X=c*512,Y=r*102;if(s.neon){sq.fillStyle='#241f38';sq.fillRect(X,Y,512,102);sq.shadowColor='#ff5a6e';sq.shadowBlur=16;sq.fillStyle='#ffd0c4'}else{sq.fillStyle='#5a3d31';sq.fillRect(X,Y,512,102);sq.strokeStyle='#f4d79a';sq.lineWidth=5;sq.strokeRect(X+9,Y+9,494,84);sq.fillStyle='#f9e6b8'}
  sq.textAlign='center';sq.textBaseline='middle';let f=62;do{sq.font=`800 ${f}px ${face}`;f-=3}while(sq.measureText(s.text).width>456);sq.fillText(s.text,X+256,Y+55);sq.shadowBlur=0;
  const w=s.w||5.2,h=s.ht||1.05,y=s.y??land(s.x,s.z)+(s.h||1.5),fx=Math.cos(s.yaw),fz=-Math.sin(s.yaw),nx=Math.sin(s.yaw),nz=Math.cos(s.yaw),b=P.length/3;
  for(const side of[1,-1]){for(const[a,e]of[[-1,0],[1,0],[1,1],[-1,1]]){P.push(s.x+fx*a*w/2*side+nx*.09*side,y+e*h,s.z+fz*a*w/2*side+nz*.09*side);Uv.push((X+(a+1)/2*512)/1024,(Y+(1-e)*102)/4096)}}ix.push(b,b+1,b+2,b,b+2,b+3,b+4,b+5,b+6,b+4,b+6,b+7);
  const g=at(s.x,s.z);g.box(w+.2,h+.2,.12,s.neon?0x3a3444:0x7a5442,s.x,y+h/2,s.z,0,s.yaw);if(!s.free)for(const q of[-1,1])g.box(.2,y-land(s.x,s.z)+.5,.2,0x7a5442,s.x+fx*q*w*.36,(y+land(s.x,s.z))/2,s.z+fz*q*w*.36)});
 const t=new THREE.CanvasTexture(cv);t.colorSpace=THREE.NoColorSpace;t.anisotropy=4;t.flipY=false;const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(Uv,2));g.setIndex(ix);
 const m=new THREE.Mesh(g,new THREE.ShaderMaterial({uniforms:{...U,uS:{value:t}},vertexShader:'varying vec2 vU;varying vec3 vW;void main(){vU=uv;vW=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}',fragmentShader:GLSL+'uniform sampler2D uS;varying vec2 vU;varying vec3 vW;void main(){gl_FragColor=vec4(mist(texture2D(uS,vU).rgb,vW),1.);}'}));m.frustumCulled=false;scene.add(m)}
{const b=winGeo.build(),m=new THREE.Mesh(b,winMat);scene.add(m)}
for(const[t,g]of stillGeo){if(!g.p.length)continue;t.still=new THREE.Mesh(g.build(),builtMat);t.still.matrixAutoUpdate=false;scene.add(t.still)}
export const stillTris=[...stillGeo.values()].reduce((a,g)=>a+g.tris,0);
/* tops no bike could reach: walk there */
export const topAt=tops({H:Hh,W,NX,NZ,X0,Z0,CELL,seeds:[...L.ROADS.map(r=>r.p),...L.TRAILS.map(r=>r.p),...L.DECKS.filter(d=>d.k==='road'||d.k==='arch').map(d=>[d.a,d.b])],keep:(x,z)=>L.pipeD(x,z)<4||L.gobR(x,z)<30||L.duneD(x,z)<6||L.runD(x,z)<16});
