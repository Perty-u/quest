/* The land, the water, the forests and everything built on them */
import{GLSL,THREE,U,Geo,Rig,ink,landMat,waterMat,fallMat,sky,waveAt,rgb}from'./engine.js';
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

/* kickers */
const kickCells=new Map();for(const k of L.KICKS){const y=land(k[0]+Math.sin(k[2])*k[3],k[1]+Math.cos(k[2])*k[3]);k.y=y;for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){const c=((k[0]/16|0)+i)+','+((k[1]/16|0)+j);(kickCells.get(c)||kickCells.set(c,[]).get(c)).push(k)}}
function kickH(x,z){const l=kickCells.get((x/16|0)+','+(z/16|0));if(!l)return-99;let h=-99;for(const k of l){const fx=-Math.sin(k[2]),fz=-Math.cos(k[2]),u=(x-k[0])*fx+(z-k[1])*fz,v=(x-k[0])*fz-(z-k[1])*fx;if(u>0||u<-k[3]||Math.abs(v)>k[5])continue;const t=u/k[3]+1;h=Math.max(h,land(x,z)+k[4]*Math.pow(t,1.55)+.10)}return h}
export const ground=(x,z)=>{const h=land(x,z),k=kickH(x,z);return k>h?k:h};
/* bridges */
for(const d of L.DECKS){d.L=Math.hypot(d.b[0]-d.a[0],d.b[1]-d.a[1]);d.ya=land(...d.a);d.ye=land(...d.b);
 d.y=u=>{const b=lerp(d.ya,d.ye,clamp(u/d.L,0,1));return b+(d.H-b)*Math.min(sm(0,d.ramp,u),sm(0,d.ramp,d.L-u))};d.yaw=Math.atan2(-(d.b[0]-d.a[0]),-(d.b[1]-d.a[1]))}
export function deckAt(x,z,y){let best=null;for(const d of L.DECKS){const[u,v]=L.deckU(d,x,z);if(u<0||u>d.L||Math.abs(v)>d.hw)continue;const h=d.y(u);if(y===undefined||y>h-1.4)if(best===null||h>best)best=h}return best}
export function floorAt(x,z,y){const g=ground(x,z),d=deckAt(x,z,y);return d!==null&&d>g?d:g}
export function waterY(x,z){return land(x,z)<0?0:null}
export const waveNow=(x,z,t)=>{const d=-land(x,z);return waveAt(x,z,t)*sm(0,2,d)};
export const slopeAt=(x,z)=>Math.hypot(ground(x+1.3,z)-ground(x-1.3,z),ground(x,z+1.3)-ground(x,z-1.3))/2.6;

/* solid things: round ones and boxes, in a grid */
const solids=new Map(),SG=12,skey=(i,j)=>i*4096+j;
function addSolid(o,x0,x1,z0,z1){for(let i=Math.floor(x0/SG);i<=Math.floor(x1/SG);i++)for(let j=Math.floor(z0/SG);j<=Math.floor(z1/SG);j++){const k=skey(i+500,j+500);(solids.get(k)||solids.set(k,[]).get(k)).push(o)}}
export const post=(x,z,r,top)=>addSolid({x,z,r,top},x-r-2,x+r+2,z-r-2,z+r+2);
export const block=(x0,x1,z0,z1,top)=>addSolid({x0,x1,z0,z1,top,b:1},x0-2,x1+2,z0-2,z1+2);
export function bump(x,z,r,y){const l=solids.get(skey(Math.floor(x/SG)+500,Math.floor(z/SG)+500));let hit=null;if(l)for(const o of l){if(y>o.top)continue;if(o.b){const cx=clamp(x,o.x0,o.x1),cz=clamp(z,o.z0,o.z1);let dx=x-cx,dz=z-cz,d=Math.hypot(dx,dz);if(d>=r)continue;if(d<1e-4){const a=[x-o.x0,o.x1-x,z-o.z0,o.z1-z],m=a.indexOf(Math.min(...a));if(m===0)x=o.x0-r;else if(m===1)x=o.x1+r;else if(m===2)z=o.z0-r;else z=o.z1+r;hit=[m===0?-1:m===1?1:0,m===2?-1:m===3?1:0]}else{x=cx+dx/d*r;z=cz+dz/d*r;hit=[dx/d,dz/d]}}
  else{const dx=x-o.x,dz=z-o.z,d=Math.hypot(dx,dz);if(d<o.r+r&&d>1e-4){x=o.x+dx/d*(o.r+r);z=o.z+dz/d*(o.r+r);hit=[dx/d,dz/d]}}}return[x,z,hit]}

/* ---------- textures from the bake ---------- */
await new Promise((ok,no)=>new THREE.TextureLoader().load(new URL('map.png',import.meta.url).href,t=>{t.flipY=false;t.colorSpace=THREE.NoColorSpace;t.wrapS=t.wrapT=THREE.ClampToEdgeWrapping;t.minFilter=THREE.LinearMipmapLinearFilter;t.anisotropy=4;U.uMap.value=t;ok()},undefined,no));
{const d=new Uint8Array(N*4);for(let i=0;i<N;i++){d[i*4]=clamp((-Hh[i]/12+.3333)*255,0,255);d[i*4+3]=255}
 const t=new THREE.DataTexture(d,W,NZ+1,THREE.RGBAFormat);t.minFilter=t.magFilter=THREE.LinearFilter;t.needsUpdate=true;U.uDepth.value=t}
scene.add(sky());

/* ---------- land in tiles, three levels of detail sharing one set of points ---------- */
export const tiles=[];const lm=landMat();
const LODS=[1,2,4];
{const ixs=LODS.map(s=>{const cs=[],rs=[];for(let i=0;i<TCX;i+=s)cs.push(i);cs.push(TCX);for(let j=0;j<TCZ;j+=s)rs.push(j);rs.push(TCZ);const w=TCX+1,out=[];
  for(let b=0;b<rs.length-1;b++)for(let a=0;a<cs.length-1;a++){const p=rs[b]*w+cs[a],q=rs[b]*w+cs[a+1],r=rs[b+1]*w+cs[a],t=rs[b+1]*w+cs[a+1];out.push(p,r,q,q,r,t)}
  const B=w*(TCZ+1),edge=(l,o,f)=>{for(let k=0;k<l.length-1;k++){const p=l[k][0],q=l[k+1][0],u=B+l[k][1],v=B+l[k+1][1];f?out.push(p,q,u,q,v,u):out.push(p,u,q,q,u,v)}};
  edge(cs.map(c=>[c,c]),0,1);edge(cs.map(c=>[TCZ*w+c,w+c]),0,0);edge(rs.map(r=>[r*w,2*w+r]),0,0);edge(rs.map(r=>[r*w+TCX,2*w+TCZ+1+r]),0,1);return new THREE.BufferAttribute(new Uint16Array(out),1)});
 const at=(i,j)=>Hh[clamp(j,0,NZ)*W+clamp(i,0,NX)];
 for(let tj=0;tj<TZ;tj++)for(let ti=0;ti<TX;ti++){const w=TCX+1,nv=w*(TCZ+1)+2*w+2*(TCZ+1),P=new Float32Array(nv*3),Nn=new Int8Array(nv*4),C=new Uint8Array(nv*4),K=new Uint8Array(nv*4);let top=-99,o=0;
  const vert=(i,j,drop)=>{const gi=ti*TCX+i,gj=tj*TCZ+j,k=gj*W+gi,h=Hh[k];if(!drop)top=Math.max(top,h);P[o*3]=X0+gi*CELL;P[o*3+1]=h-drop;P[o*3+2]=Z0+gj*CELL;
   const nx=at(gi-1,gj)-at(gi+1,gj),nz=at(gi,gj-1)-at(gi,gj+1),l=Math.hypot(nx,2*CELL,nz);Nn[o*4]=nx/l*127;Nn[o*4+1]=2*CELL/l*127;Nn[o*4+2]=nz/l*127;for(let q=0;q<3;q++)C[o*4+q]=cols[k*3+q];C[o*4+3]=255;K[o*4]=typs[k];o++};
  for(let j=0;j<=TCZ;j++)for(let i=0;i<=TCX;i++)vert(i,j,0);for(let i=0;i<=TCX;i++)vert(i,0,5);for(let i=0;i<=TCX;i++)vert(i,TCZ,5);for(let j=0;j<=TCZ;j++)vert(0,j,5);for(let j=0;j<=TCZ;j++)vert(TCX,j,5);
  const cx=X0+(ti+.5)*TCX*CELL,cz=Z0+(tj+.5)*TCZ*CELL,t={i:tiles.length,cx,cz,top,lod:[],props:[],near:false,still:null};tiles.push(t);if(top<-6.5)continue;
  const pa=new THREE.BufferAttribute(P,3),na=new THREE.BufferAttribute(Nn,4,true),ca=new THREE.BufferAttribute(C,4,true),ka=new THREE.BufferAttribute(K,4);let bs=null;
  for(const ix of ixs){const g=new THREE.BufferGeometry();g.setAttribute('position',pa);g.setAttribute('normal',na);g.setAttribute('color',ca);g.setAttribute('kind',ka);g.setIndex(ix);if(!bs){g.computeBoundingSphere();bs=g.boundingSphere}g.boundingSphere=bs;const m=new THREE.Mesh(g,lm);m.visible=false;m.matrixAutoUpdate=false;scene.add(m);t.lod.push(m)}}}
export const tileOf=(x,z)=>tiles[clamp(((x-X0)/(TCX*CELL))|0,0,TX-1)+TX*clamp(((z-Z0)/(TCZ*CELL))|0,0,TZ-1)];
/* the mountains go on past the edge */
{const g=new THREE.BufferGeometry(),P=[],C=[],Nn=[],K=[],ix=[],ext=[0,30,80,160,280,460],c=new THREE.Color();const ring=[];
 for(let i=0;i<=NX;i+=5)ring.push([i,NZ,0,1]);for(let j=NZ;j>=0;j-=5)ring.push([NX,j,1,0]);for(let i=NX;i>=0;i-=5)ring.push([i,0,0,-1]);for(let j=0;j<=NZ;j+=5)ring.push([0,j,-1,0]);
 ring.forEach(([i,j,dx,dz],a)=>{const k=j*W+i,x=X0+i*CELL,z=Z0+j*CELL,h=Hh[k];ext.forEach((e,b)=>{const px=x+dx*e,pz=z+dz*e,y=b===0?h:lerp(h,58+90*fbm(px*.009+dx*3,pz*.009),sm(0,200,e));P.push(px,y,pz);c.setRGB(cols[k*3]/255,cols[k*3+1]/255,cols[k*3+2]/255);if(b>1)c.lerp(new THREE.Color(.82,.80,.77),sm(70,120,y)*.8);C.push(c.r,c.g,c.b);Nn.push(0,1,0);K.push(0);if(a&&b){const n=ext.length,p=a*n+b;ix.push(p-n-1,p-n,p-1,p-1,p-n,p)}})});
 g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('color',new THREE.Float32BufferAttribute(C,3));g.setAttribute('kind',new THREE.Float32BufferAttribute(K,1));g.setIndex(ix);g.computeVertexNormals();const n=g.attributes.normal;let s=0;for(let i=0;i<n.count;i++)s+=n.getY(i);const m=landMat();m.side=THREE.DoubleSide;if(s<0)for(let i=0;i<n.count;i++)n.setXYZ(i,-n.getX(i),-n.getY(i),-n.getZ(i));const q=new THREE.Mesh(g,m);q.frustumCulled=false;scene.add(q)}

/* ---------- water ---------- */
export const sea=(()=>{const n=110,s=2.7,P=[],ix=[],R=n*s/2,g=new THREE.BufferGeometry();for(let j=0;j<=n;j++)for(let i=0;i<=n;i++)P.push(-R+i*s,0,-R+j*s);for(let j=0;j<n;j++)for(let i=0;i<n;i++){const a=j*(n+1)+i;ix.push(a,a+n+1,a+1,a+1,a+n+1,a+n+2)}
 const far=[[R,R+50],[R+50,R+170],[R+170,2400]];for(const[a,b]of far){const o=P.length/3,q=24;for(const r of[a,b])for(let side=0;side<4;side++)for(let k=0;k<q;k++){const t=-1+2*k/q,p=[[t,-1],[1,t],[-t,1],[-1,-t]][side];P.push(p[0]*r,0,p[1]*r)}const m=q*4;for(let k=0;k<m;k++){const u=o+k,v=o+(k+1)%m;ix.push(u,v,u+m,v,v+m,u+m)}}
 g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setIndex(ix);const m=new THREE.Mesh(g,waterMat(false));m.material.side=THREE.DoubleSide;m.frustumCulled=false;m.renderOrder=4;scene.add(m);return m})();
/* ---------- plants and stones ---------- */
/* a ragged skirt of boughs */
function skirt(g,r,y0,y1,n,cTop,cRim,tw=0,ox=0,oz=0,droop=.18,snow){const a=rgb(cTop),b=rgb(cRim),S=snow?rgb(0xf4f6fa):null;for(let i=0;i<n;i++){const f=k=>{const q=(k/n)*6.2832+tw,rr=r*(k%2?.70:1.04);return[Math.cos(q)*rr+ox,y0+(k%2?r*droop:0),Math.sin(q)*rr+oz]};const p=f(i),q=f(i+1),mid=(i+.5)/n*6.2832+tw;
  const nrm=k=>{const w=(k/n)*6.2832+tw,s=r/(y1-y0);return[Math.cos(w)*.86,.5*s+.25,Math.sin(w)*.86]};
  for(const[v,m,c]of[[[ox*.4,y1,oz*.4],nrm(i+.5),a],[q,nrm(i+1),(i+1)%2?b:S||b],[p,nrm(i),i%2?b:S||b]]){const l=Math.hypot(...m),t=new THREE.Vector3(...v).applyMatrix4(g.m);g.p.push(t.x,t.y,t.z);g.n.push(m[0]/l,m[1]/l,m[2]/l);g.c.push(c.r,c.g,c.b);g.b.push(g.k)}}}
const lump=(()=>{const mk=(d,s,a)=>{const g=new THREE.IcosahedronGeometry(1,d),p=g.attributes.position,v=new THREE.Vector3();for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i);const k=1+a*(noise(v.x*2.3+s+9,v.y*2.3+v.z*1.7+9)-.5);p.setXYZ(i,v.x*k,v.y*k,v.z*k)}g.computeVertexNormals();return g};
 const smooth=g=>{const p=g.attributes.position,n=g.attributes.normal,v=new THREE.Vector3();for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i).normalize();n.setXYZ(i,v.x,v.y,v.z)}return g};
 return{leaf:[1,2,3].map(s=>smooth(mk(1,s*7,.55))),leafLo:smooth(mk(0,1,.2)),rock:[1,2].map(s=>mk(1,s*5,1.1)),rockLo:mk(0,3,.7)}})();
const TR0=0x5b4238,GEO={
 fir(g,lo,sn){const n=lo?6:12,k=lo?2:6;if(!lo)g.cyl(.18,.36,5,TR0,0,2.2,0,0,0,6);const A=sn?0x2c5a5a:0x1c4a44,B=sn?0x4b7f79:0x3f7f56,D=sn?0x3a6a68:0x2a6350;for(let i=0;i<k;i++){const t=i/k,r=2.75*Math.pow(1-t,.82)+.35;skirt(g,r,1.7+t*9.6,1.7+t*9.6+(lo?6.6:3.7),n,i%2?A:D,B,i*1.1,0,0,.16,sn)}},
 pine(g,lo){const T=0xb5673f;g.cyl(.2,.42,9,T,0,4.5,0,0,0,lo?4:7);const F=lo?lump.leafLo:null;[[0,10.6,0,2.0],[1.5,8.8,.4,1.6],[-1.4,8.1,.8,1.6],[.3,7.2,-1.5,1.5]].slice(0,lo?2:4).forEach(([x,y,z,r],i)=>g.geo(F||lump.leaf[i%3],i%2?0x3e6b45:0x56834d,x,y,z,r,r*.62,r))},
 fern(g,lo){if(lo)return;for(let i=0;i<8;i++){const a=i*.785,c=Math.cos(a),s=Math.sin(a),w=.17,C=i%2?0x5f9a4a:0x7db455;const P=(r,y,o)=>[c*r-s*o,y,s*r+c*o];g.tri(P(0,.1,0),P(.75,.62,w),P(.75,.62,-w),C);g.tri(P(.75,.62,w),P(1.45,.18,0),P(.75,.62,-w),C)}},
 rock(g,lo){g.geo(lo?lump.rockLo:lump.rock[0],0x857c80,0,.25,0,1,.75,.9)},tuff(g,lo){g.geo(lo?lump.rockLo:lump.rock[1],0xd98a55,0,.25,0,1,.8,.95)},
 cedar(g,lo){const n=lo?6:10,k=lo?2:5;if(!lo)g.cyl(.2,.55,5,0xa4603e,0,2.2,0,0,0,7);for(let i=0;i<k;i++){const t=i/k;skirt(g,2.6*(1-t*.72),1.6+t*7.6,1.6+t*7.6+(lo?5.4:3.0),n,0x3f6f3a,0x6f9a48,i*.8,0,0,.12)}},
 sequoia(g,lo){const B=0xb05c36;g.cyl(.9,1.7,18,B,0,9,0,0,0,lo?5:9);[[0,27,0,4.2],[2.6,22,1,3.1],[-2.8,21,-.8,3.2],[.6,18,-2.8,2.7],[-.8,24,2.4,2.8],[0,31,0,2.4]].slice(0,lo?3:6).forEach(([x,y,z,r],i)=>g.geo(lo?lump.leafLo:lump.leaf[i%3],i%2?0x2f5a45:0x44704c,x,y,z,r,r*.72,r));if(!lo)for(let i=0;i<5;i++){const a=i*1.256;g.rod([0,15+i*2.4,0],[Math.cos(a)*3,18+i*2.4,Math.sin(a)*3],.3,0x8a452c,.12,5)}},
 oak(g,lo){g.cyl(.26,.5,3,0x6b5a45,0,1.5,0,0,0,lo?4:6);if(!lo){g.rod([0,2.4,0],[1.6,4,.4],.22,0x6b5a45,.1,5);g.rod([0,2.2,0],[-1.7,3.8,-.5],.2,0x6b5a45,.1,5)}[[0,5.0,0,2.6],[2.0,4.3,.5,1.8],[-2.0,4.1,-.6,1.9],[.2,4.0,1.9,1.6]].slice(0,lo?1:4).forEach(([x,y,z,r],i)=>g.geo(lo?lump.leafLo:lump.leaf[i%3],i%2?0xd4d9b8:0xf2f2d8,x,y,z,r*(lo?1.35:1),r*.74,r*(lo?1.35:1)))},
 cotton(g,lo){g.cyl(.18,.34,5,0xd8d0bc,0,2.5,0,0,0,lo?4:6);[[0,7.6,0,2.0],[.7,6.0,.5,1.7],[-.8,5.2,-.4,1.6]].slice(0,lo?2:3).forEach(([x,y,z,r],i)=>g.geo(lo?lump.leafLo:lump.leaf[i%3],i%2?0xd8dcc0:0xf4f4dc,x,y,z,r,r*1.25,r))},
 dogwood(g,lo){g.cyl(.08,.15,2.4,0x6b5a45,0,1.2,0,0,0,5);[[0,2.9,0,1.3],[.9,2.4,.4,.9],[-.9,2.2,-.4,1.0]].slice(0,lo?1:3).forEach(([x,y,z,r],i)=>g.geo(lo?lump.leafLo:lump.leaf[i],0x6f9a52,x,y,z,r,r*.5,r));if(!lo){const q=rng(4);for(let i=0;i<22;i++){const a=q()*6.28,d=q()*1.5;g.ball(.17,0xfbf4e6,Math.cos(a)*d,2.6+q()*.9,Math.sin(a)*d,1,.35,1,5)}}},
 flower(g,lo){if(lo)return;const q=rng(6);for(let i=0;i<7;i++){const x=(q()-.5)*2.4,z=(q()-.5)*2.4,h=.35+q()*.35;g.rod([x,0,z],[x,h,z],.025,0x6f8f4a,.025,3);g.cyl(.17,.04,.11,0xffffff,x,h+.04,z,0,0,6)}},
 tuft(g,lo){if(lo)return;for(let i=0;i<9;i++){const a=i*.7,r=.12+(i%3)*.16;g.tri([Math.cos(a)*r-.07,0,Math.sin(a)*r],[Math.cos(a)*r+.07,0,Math.sin(a)*r],[Math.cos(a)*r*2.4,.75+(i%4)*.14,Math.sin(a)*r*2.4],i%2?0xc9b654:0xa8a848,[0,1,0])}},
};
const TINT={oak:[[.42,.62,.28],[.90,.60,.18]],cotton:[[.56,.72,.30],[1,.76,.20]],flower:[[1,.86,.25],[.66,.48,.86],[1,.62,.24]]};
const RAD={fir:.5,pine:.5,cedar:.6,oak:.5,cotton:.35,dogwood:.2,sequoia:1.6,rock:.8},TOP={fir:9,pine:9,cedar:8,oak:5,cotton:8,dogwood:3,sequoia:25,rock:.9};
const BROAD={cotton:1,oak:1,maple:1,street:1,dogwood:1};
const kinds=[];{let o=0;const swayM=ink({sway:1,cut:1}),broadM=ink({sway:1,cut:1,broad:1}),stillM=ink({stone:1});
 for(const[name,count]of meta.kinds){const g=new Geo();GEO[name](g,false);const lo=new Geo();GEO[name](lo,true);const K={name,lo,cap:{fern:420,fir:560,pine:700,flower:420,tuft:200,rock:260}[name]||220,mesh:null};K.mesh=new THREE.InstancedMesh(g.build(),name==='rock'?stillM:BROAD[name]?broadM:swayM,K.cap);K.mesh.frustumCulled=false;K.mesh.count=0;K.mesh.setColorAt(0,new THREE.Color());scene.add(K.mesh);const ki=kinds.push(K)-1;
  for(let i=0;i<count;i++,o+=5){const x=items[o]/50,z=items[o+1]/50,s=items[o+2]/1000,r=items[o+3]/1000*6.2832,y=land(x,z)-(name==='rock'?.1*s:.12),p={k:ki,x,y,z,s,r,c:items[o+4]};tileOf(x,z).props.push(p);if(RAD[name])post(x,z,RAD[name]*(name==='rock'?s:Math.min(1.2,s)),y+TOP[name]*s)}}}
const farMat=ink({cut:1});
/* farm rows always stay; everything wild is shuffled so a headset can draw just the first part */
{const keep={sequoia:1},R=rng(9);for(const t of tiles)t.props=t.props.map(p=>[keep[kinds[p.k].name]?-1:R(),p]).sort((a,b)=>a[0]-b[0]).map((e,i,l)=>{if(e[0]<0)t.fixed=i+1;return e[1]})}
let nearKey='',thinK=1;export function thin(k){thinK=k;nearKey='';for(const t of tiles)t.dk=-1}
for(const t of tiles){let n=0;for(const p of t.props)n+=kinds[p.k].lo.p.length/3;if(!n)continue;const P=new Float32Array(n*3),Nn=new Int8Array(n*4),C=new Uint8Array(n*4);let o=0;t.marks=[0];t.cut=k=>{const f=t.fixed||0;return Math.round(f+(t.props.length-f)*k)};for(const p of t.props){const K=kinds[p.k],lo=K.lo,c=Math.cos(p.r),s=Math.sin(p.r),T=TINT[K.name]?TINT[K.name][p.c]:null,v=.9+.2*((p.r*7)%1);for(let i=0;i<lo.p.length;i+=3,o++){const x=lo.p[i],z=lo.p[i+2];P[o*3]=p.x+(x*c+z*s)*p.s;P[o*3+1]=p.y+lo.p[i+1]*p.s;P[o*3+2]=p.z+(z*c-x*s)*p.s;const a=lo.n[i],b=lo.n[i+2];Nn[o*4]=(a*c+b*s)*127;Nn[o*4+1]=lo.n[i+1]*127;Nn[o*4+2]=(b*c-a*s)*127;for(let q=0;q<3;q++)C[o*4+q]=clamp(lo.c[i+q]*(T?T[q]:v)*255,0,255);C[o*4+3]=BROAD[K.name]&&lo.c[i+1]>.7?0:255}t.marks.push(o)}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(P,3));g.setAttribute('normal',new THREE.BufferAttribute(Nn,4,true));g.setAttribute('color',new THREE.BufferAttribute(C,4,true));g.computeBoundingSphere();t.far=new THREE.Mesh(g,farMat);t.far.visible=false;t.far.matrixAutoUpdate=false;scene.add(t.far)}
/* which tiles are close enough for the good trees */
const TWX=TCX*CELL/2,TWZ=TCZ*CELL/2,rectD=(t,x,z)=>Math.hypot(Math.max(0,Math.abs(x-t.cx)-TWX),Math.max(0,Math.abs(z-t.cz)-TWZ));
const IM=new THREE.Matrix4(),IQ=new THREE.Quaternion(),IY=new THREE.Vector3(0,1,0),IP=new THREE.Vector3(),IS=new THREE.Vector3(),IC=new THREE.Color();
export const lodCfg={near:46,mid:210,far:900};
export function lod(x,z){let key='';for(const t of tiles){const d=rectD(t,x,z),n=d<(t.near?lodCfg.near+10:lodCfg.near),vis=d<lodCfg.far;/* the land itself is always there; only plants stop */if(n!==t.near)t.near=n;if(n)key+=t.i+',';if(t.lod.length){const l=d<34?0:d<lodCfg.mid?(t.top>40&&d<90?0:1):2;for(let k=0;k<3;k++)t.lod[k].visible=k===l}if(t.far){t.far.visible=vis&&!n;const q=thinK*(d<380?1:d<620?.6:.38);if(t.dk!==q&&!n){t.dk=q;t.far.geometry.setDrawRange(0,q>=1?Infinity:t.marks[t.cut(q)])}}if(t.still)t.still.visible=d<lodCfg.far*1.25}
 if(key!==nearKey){nearKey=key;const n=kinds.map(()=>0);for(const t of tiles)if(t.near)for(let q=0,Q=thinK>=1||!t.cut?t.props.length:t.cut(thinK);q<Q;q++){const p=t.props[q],K=kinds[p.k];if(n[p.k]>=K.cap)continue;const i=n[p.k]++;K.mesh.setMatrixAt(i,IM.compose(IP.set(p.x,p.y,p.z),IQ.setFromAxisAngle(IY,p.r),IS.setScalar(p.s)));const T=TINT[K.name]?TINT[K.name][p.c]:null,v=.9+.2*((p.r*7)%1);K.mesh.setColorAt(i,T?IC.setRGB(T[0]*v,T[1]*v,T[2]*v):IC.setRGB(v,v,v*.97))}
  kinds.forEach((K,i)=>{K.mesh.count=n[i];K.mesh.instanceMatrix.needsUpdate=true;K.mesh.instanceColor.needsUpdate=true})}}

/* ---------- things people built, gathered per tile ---------- */
const stillGeo=new Map();export const at=(x,z)=>{const t=tileOf(x,z);let g=stillGeo.get(t);if(!g)stillGeo.set(t,g=new Geo());return g};
/* a building with windows gets its own ink */
const winMat=(()=>{const m=ink({cut:1});m.fragmentShader=m.fragmentShader.replace('vec3 o=lit(c,l,0.);',`vec3 o=lit(c,l,0.);if(abs(n.y)<.4){vec2 q=(abs(n.x)>.6?vW.zy:vW.xy)/vec2(1.45,2.25);vec2 f=fract(q),id=floor(q);float w=fwidth(q.x)+fwidth(q.y);float on=step(.20,f.x)*step(f.x,.80)*step(.26,f.y)*step(f.y,.78)*(1.-smoothstep(.25,.7,w));float r=fract(sin(dot(id,vec2(12.9,78.2))+floor(vC.r*40.))*4375.5);vec3 g=r>.62?vec3(1.,.82,.46):mix(uShade*.9,uSky1,.30);o=mix(o,g,on*.92);}`);return m})();
const winGeo=new Geo();
export function house(x,z,w,d,h,c,o={}){const y=o.y??Math.min(land(x-w/2,z-d/2),land(x+w/2,z+d/2),land(x,z))-.4;const g=o.plain?at(x,z):winGeo;g.box(w,h+.4,d,c,x,y+h/2+.2,z);const a=at(x,z);
 if(o.gable){const r=o.roof||0x5d4a52,R=o.gable,q=w/2+.4,e=d/2+.4,t=y+h+.4;if(d>=w){a.quad([x-q,t-.15,z+e],[x,t+R,z+e],[x,t+R,z-e],[x-q,t-.15,z-e],r);a.quad([x,t+R,z+e],[x+q,t-.15,z+e],[x+q,t-.15,z-e],[x,t+R,z-e],r);a.tri([x-w/2,t,z+d/2],[x+w/2,t,z+d/2],[x,t+R-.2,z+d/2],c);a.tri([x+w/2,t,z-d/2],[x-w/2,t,z-d/2],[x,t+R-.2,z-d/2],c)}
  else{a.quad([x+q,t-.15,z+e],[x+q,t+R,z],[x-q,t+R,z],[x-q,t-.15,z+e],r);a.quad([x+q,t+R,z],[x+q,t-.15,z-e],[x-q,t-.15,z-e],[x-q,t+R,z],r);a.tri([x+w/2,t,z+d/2],[x+w/2,t,z-d/2],[x+w/2,t+R-.2,z],c);a.tri([x-w/2,t,z-d/2],[x-w/2,t,z+d/2],[x-w/2,t+R-.2,z],c)}}
 else{a.box(w+.3,.5,d+.3,o.roof||0x6b5f68,x,y+h+.5,z);if(h>8)a.box(w*.3,1.3,d*.3,0x8b8088,x+w*.15,y+h+1.2,z-d*.1)}
 block(x-w/2,x+w/2,z-d/2,z+d/2,y+h+(o.gable||0)*.5);return y}
/* ---------- signs: all the words on one sheet ---------- */
const signC=document.createElement('canvas');signC.width=1024;signC.height=1024;const sq=signC.getContext('2d');const signList=[];
export function sign(text,x,z,yaw,o={}){signList.push({text,x,z,yaw,...o})}

/* ---------- bridges: three stone road bridges and three natural rock arches ---------- */
export const RAILS=[];
{const pave=0x57526a,line=0xffcf52,cope=0xe6dcc6,stone=[0xb7a48e,0xa8937e,0xc4b39a],rock=[0xd3a579,0xc18e66,0xdcb98c];
 for(const d of L.DECKS){const dx=(d.b[0]-d.a[0])/d.L,dz=(d.b[1]-d.a[1])/d.L,P=(u,v,y)=>[d.a[0]+dx*u-dz*v,y,d.a[1]+dz*u+dx*v],isArch=d.k==='arch',h=d.hw,r=rng(d.a[0]|0);
  const span=isArch?19:17,mid=d.L/2,under=u=>{const t=(u-mid)/span;return Math.abs(t)<1?lerp(-3,d.H-(isArch?2.3:1.7),Math.sqrt(1-t*t)):-3};
  const step=1.8;for(let u=0;u<d.L-.01;u+=step){const e=Math.min(u+step,d.L),y0=d.y(u),y1=d.y(e),g=at(...[P(u,0,0)].map(p=>[p[0],p[2]])[0]);
   if(isArch){const c=rock[(r()*3)|0];g.quad(P(u,h,y0+.03),P(e,h,y1+.03),P(e,-h,y1+.03),P(u,-h,y0+.03),0xd9b58a,[0,1,0])}
   else{g.quad(P(u,h,y0+.03),P(e,h,y1+.03),P(e,-h,y1+.03),P(u,-h,y0+.03),pave,[0,1,0]);if((u/step|0)%2)g.quad(P(u,.14,y0+.07),P(e,.14,y1+.07),P(e,-.14,y1+.07),P(u,-.14,y0+.07),line,[0,1,0])}
   /* solid sides down to the curve of the arch */
   const b0=Math.min(under(u),y0-.8),b1=Math.min(under(e),y1-.8);
   for(const s of[-1,1]){const bulge=isArch?1.0+noise(u*.21,s*3+d.a[0])*.9:0,w=s*(h+bulge),col=isArch?rock[(r()*3)|0]:stone[(r()*3)|0],N=[-dz*s,isArch?.25:0,dx*s];
    const A=P(u,w,b0),B=P(e,w,b1),C=P(e,s*h,y1),D=P(u,s*h,y0),face=(A,B,C,D,col)=>{g.quad(B,A,D,C,col,N);g.quad(A,B,C,D,col,N)};
    if(!isArch)face(A,B,C,D,col);else{const mixP=(p,q,t)=>[lerp(p[0],q[0],t),lerp(p[1],q[1],t),lerp(p[2],q[2],t)],cut=[0,.34+.16*noise(u*.17,s+4),.68+.14*noise(u*.23,s+9),1],bands=[0x96674f,0xbd8a62,0xdfb98c];
     for(let b=0;b<3;b++){const n0=cut[b],m0=cut[b+1],next=[0,.34+.16*noise(e*.17,s+4),.68+.14*noise(e*.23,s+9),1];face(mixP(A,D,n0),mixP(B,C,next[b]),mixP(B,C,next[b+1]),mixP(A,D,m0),bands[(b+(u/7|0))%3])}}
    if(!isArch){const E=P(u,s*(h-.45),y0+.85),F=P(e,s*(h-.45),y1+.85),Q=P(u,s*(h+.05),y0+.85),R2=P(e,s*(h+.05),y1+.85),G=P(u,s*(h-.45),y0),H=P(e,s*(h-.45),y1);
     g.quad(D,C,R2,Q,col,N);g.quad(Q,R2,C,D,col,N);g.quad(E,F,R2,Q,cope,[0,1,0]);g.quad(Q,R2,F,E,cope,[0,1,0]);g.quad(G,H,F,E,col,[-N[0],0,-N[2]]);g.quad(E,F,H,G,col,[-N[0],0,-N[2]])}
    else if((u/step|0)%2){const q=P(u+.9,s*(h-.15),y0);g.geo(lump.rock[(u|0)%2],col,q[0],q[1]+.05,q[2],.75,.45,.75)}}
   g.quad(P(u,-h-.6,b0),P(e,-h-.6,b1),P(e,h+.6,b1),P(u,h+.6,b0),isArch?0x8a654c:0x6f6156,[0,-1,0]);g.quad(P(u,h+.6,b0),P(e,h+.6,b1),P(e,-h-.6,b1),P(u,-h-.6,b0),isArch?0x8a654c:0x6f6156,[0,-1,0]);
   if(under(u)<0&&y0>4)for(const v of[-h+1,0,h-1]){const q=P(u+.9,v,0);post(q[0],q[2],1.2,y0-2)}}}
}
/* ---------- the half pipe: orange coping and a sign ---------- */
/* ---------- the village, the lodge and the chapel ---------- */
{const wood=[0x8a5a3c,0x7a4a34,0x9a6a48,0x6d5a4a],roof=[0x46614f,0x5a3d38,0x3f5566];
 L.VILLAGE.forEach(([x,z],i)=>{if(i===2){/* the big lodge: stone chimneys and green gables */
   house(x,z,13,8,7,0x9a6a48,{gable:4.4,roof:0x3d5b4b});house(x-9.5,z+1,6,9,5,0x8a5a3c,{gable:3.2,roof:0x3d5b4b});house(x+9.5,z+1,6,9,5,0x8a5a3c,{gable:3.2,roof:0x3d5b4b});const g=at(x,z),y=land(x,z);for(const s of[-4.5,4.5])g.box(1.8,13,1.8,0x9d948a,x+s,y+6,z-2.4);return}
  if(i===6){/* the little white chapel */house(x,z,6,9,4.6,0xf4eee0,{gable:4,roof:0x6a3d38});const g=at(x,z),y=land(x,z);g.box(2.2,3,2.2,0xf4eee0,x,y+9.4,z+2.6);g.cyl(0,1.7,4.6,0x6a3d38,x,y+13,z+2.6,0,0,4,.785);g.box(.16,1.2,.16,0x4a2f2a,x,y+15.8,z+2.6);g.box(.6,.14,.14,0x4a2f2a,x,y+16,z+2.6);return}
  house(x,z,7,6,3.8+(i%3)*.5,wood[i%4],{gable:2.6,roof:roof[i%3]})});}
/* ---------- camp: tents, chairs, a fire that flickers ---------- */
export const flames=[];
{const fire=(x,z)=>{const y=land(x,z),g=at(x,z);for(let i=0;i<9;i++){const a=i/9*6.283;g.geo(lump.rock[i%2],0x8b8288,x+Math.cos(a)*1.1,y+.15,z+Math.sin(a)*1.1,.36,.3,.36)}for(let i=0;i<3;i++){const a=i*2.09;g.rod([x+Math.cos(a)*.7,y+.1,z+Math.sin(a)*.7],[x,y+.55,z],.12,0x6b4a3a,.1,5)}
   const q=new Geo();q.cyl(0,.5,1.5,0xf0742c,0,.75,0,0,0,6);q.cyl(0,.3,1.0,0xffd35a,.08,.55,.06,0,0,5);const m=new THREE.Mesh(q.build(),ink({glow:1}));m.position.set(x,y+.2,z);scene.add(m);flames.push(m)},
  tent=(x,z,c,ry)=>{const y=land(x,z),g=at(x,z),fx=Math.cos(ry),fz=-Math.sin(ry),P=(a,b,h)=>[x+fx*a-fz*b,y+h,z+fz*a+fx*b];for(const s of[-1,1]){g.quad(P(-1.8,s*1.6,0),P(1.8,s*1.6,0),P(1.8,0,2.1),P(-1.8,0,2.1),c);g.quad(P(-1.8,0,2.1),P(1.8,0,2.1),P(1.8,s*1.6,0),P(-1.8,s*1.6,0),c)}g.tri(P(-1.8,-1.6,0),P(-1.8,1.6,0),P(-1.8,0,2.1),0x3a3040);g.tri(P(-1.8,0,2.1),P(-1.8,1.6,0),P(-1.8,-1.6,0),c);post(x,z,1.5,y+1.6)};
 const C=L.CAMP;tent(C.x-8,C.z+4,0xe5574a,.4);tent(C.x+1,C.z+7,0xf2b134,-.2);tent(C.x+10,C.z+2,0x3f9c95,-.7);fire(C.x,C.z-3);
 {const g=at(C.x,C.z),y=land(C.x,C.z);for(const s of[-1,1]){g.box(1.1,.1,1,0x5a78a8,C.x+s*3.2,y+.55,C.z-3);g.box(.14,1,1,0x5a78a8,C.x+s*3.8,y+1,C.z-3,0,0,s*-.2)}
  g.box(3.2,.12,1.3,0xb98a5a,C.x+6.5,y+.9,C.z-6);for(const s of[-1,1])g.box(.14,.9,1.1,0x7a5a42,C.x+6.5+s*1.3,y+.45,C.z-6)}
 tent(150,84,0x8a5a9c,.2);tent(160,90,0x4c86c6,-.5);fire(153,82);
 tent(-214,-40,0xf2b134,1.2);fire(-208,-38);}
/* ---------- Tunnel View: wall, tunnel mouth, viewing scope ---------- */
{const v=L.VIEW,y=v.y,x=v.x,z=v.z,g=at(x,z),st=0xb7a48e;for(let a=-1.15;a<1.16;a+=.115){const px=x+Math.cos(a)*(v.r-4),pz=z+Math.sin(a)*(v.r-4);if(Math.abs(a)<.24)continue;g.box(1.2,1,2.6,st,px,land(px,pz)+.5,pz,0,-a);post(px,pz,.8,land(px,pz)+.9)}
 const tx=-413,tz=z,ty=land(tx+4,tz);const m=at(tx+2,tz);m.box(1.2,9,11,0x2a2436,tx,ty+3,tz);for(let i=0;i<=10;i++){const a=i/10*Math.PI;m.box(2.6,1.9,2.1,i%2?0xb7a48e:0xa8937e,tx+1,ty+1.2+Math.sin(a)*6.4,tz+Math.cos(a)*6.4,a-1.5708)}for(const s of[-1,1])m.box(2.6,3,2.4,0xa8937e,tx+1,ty+.8,tz+s*6.4);
 {const q=at(x+8,z-9),qy=land(x+8,z-9);q.cyl(.12,.16,1.3,0x4a4456,x+8,qy+.65,z-9,0,0,6);q.rod([x+7.6,qy+1.45,z-9],[x+8.7,qy+1.6,z-9],.2,0xe5574a,.14,7)}}
/* ---------- Glacier Point: railing at the lip ---------- */
{const G=L.GLACIER;for(let x=G.x0+4;x<=G.x1-4;x+=4){if(Math.abs(x-190)<8)continue;const z=G.face+12,y=land(x,z),g=at(x,z);g.cyl(.12,.14,1.2,0x7a5442,x,y+.6,z,0,0,5);if(x+4<=G.x1-4&&Math.abs(x+4-190)>=8)g.rod([x,y+1.1,z],[x+4,land(x+4,z)+1.1,z],.07,0x7a5442,.07,4)}}
/* ---------- giants of the grove, one with a tunnel to ride through ---------- */
{const T=L.TUNNELTREE,bark=0xa85a38,dk=0x86432c,crown=[0x2f5a45,0x3d6b4a,0x4a7a50];
 const giant=(x,z,s,hole)=>{const y=land(x,z)-.4,g=at(x,z);if(hole){for(const sd of[-1,1]){g.cyl(1.7*s,2.5*s,9,bark,x+sd*4.6*s,y+4.5,z,0,0,9);block(x+sd*4.6*s-1.7,x+sd*4.6*s+1.7,z-2.4,z+2.4,y+9)}g.cyl(4.6*s,6.3*s,6,bark,x,y+11.6,z,0,0,11);for(const sd of[-1,1])g.box(1.1,8.4,5.4*s,dk,x+sd*2.9*s,y+4.2,z);g.box(6.6*s,1,5.6*s,dk,x,y+8.4,z)}
   else{g.cyl(2.3*s,3.6*s,15,bark,x,y+7.5,z,0,0,11);post(x,z,3.2*s,y+40)}
   g.cyl(1.1*s,hole?4.4*s:2.3*s,hole?26*s:22*s,bark,x,y+(hole?27*s+1:26),z,0,0,9);for(let i=0;i<7;i++){const a=i*.9+x,k=i/7,R=(5.6-k*3.4)*s,yy=y+22*s+k*22*s;g.rod([x,yy-1.5,z],[x+Math.cos(a)*R,yy,z+Math.sin(a)*R],.45*s,dk,.2,5);for(const[q,h]of[[1,0],[.55,1.3]])g.geo(lump.leaf[i%3],crown[(i+h|0)%3],x+Math.cos(a)*R*q,yy+h,z+Math.sin(a)*R*q,3.0*s*(1-k*.3),1.6*s,3.0*s*(1-k*.3))}g.geo(lump.leaf[0],crown[1],x,y+45*s,z,2.6*s,3.4*s,2.6*s)};
 giant(T.x,T.z,1,1);giant(L.GROVE.x-24,L.GROVE.z+18,1.15);giant(L.GROVE.x+22,L.GROVE.z-22,.95);giant(L.GROVE.x+26,L.GROVE.z+22,.8)}
/* ---------- kickers ---------- */
for(const k of L.KICKS){const g=at(k[0],k[1]),c={wood:0xc79a63,dirt:0xb98552,rock:0xc9bfae}[k[6]],c2={wood:0x9a7248,dirt:0x96683f,rock:0x9d9488}[k[6]],fx=-Math.sin(k[2]),fz=-Math.cos(k[2]),n=8,P=(t,v,y)=>{const x=k[0]+fx*(t-1)*k[3]+fz*v*k[5],z=k[1]+fz*(t-1)*k[3]-fx*v*k[5];return[x,(y===undefined?land(x,z)+k[4]*Math.pow(t,1.55)+.10:land(x,z)-.8),z]};
 for(let i=0;i<n;i++){const a=i/n,b=(i+1)/n;for(let q=-1;q<1;q+=.25)g.quad(P(b,q),P(b,q+.25),P(a,q+.25),P(a,q),k[6]==='wood'&&i%2?0xb98a55:c,[-fx*.3,1,-fz*.3]);for(const s of[-1,1]){const l=P(a,s),m=P(b,s),q=P(a,s,0),r=P(b,s,0);g.quad(q,r,m,l,c2);g.quad(l,m,r,q,c2)}}const a=P(1,-1),b=P(1,1),A=P(1,-1,0),B=P(1,1,0);g.quad(a,b,B,A,c2);g.quad(A,B,b,a,c2);
 for(const s of[-1,1]){const l=P(.98,s);g.cyl(.07,.07,1.3,0x4a2f2a,l[0],l[1]+.65,l[2],0,0,4);g.tri([l[0],l[1]+1.3,l[2]],[l[0]+fz*s*.0+.8*fx,l[1]+1.05,l[2]+.8*fz],[l[0],l[1]+.8,l[2]],0xd8432b);g.tri([l[0],l[1]+.8,l[2]],[l[0]+.8*fx,l[1]+1.05,l[2]+.8*fz],[l[0],l[1]+1.3,l[2]],0xd8432b)}}
/* ---------- chalk on the big walls, so you can see where people climb ---------- */
{const R=rng(31),chalk=0xfbf6ea;const route=(x,z,ux,uz,n)=>{let px=x,pz=z,py=land(x,z);for(let i=0;i<n;i++){const y0=py;let k=0;while(land(px,pz)<y0+2.2&&k++<60){px+=ux*.12;pz+=uz*.12}py=land(px,pz);if(py-y0<1)break;const s=(R()-.5)*1.6;const X=px-uz*s,Z=pz+ux*s;at(X,Z).geo(lump.leafLo,chalk,X-ux*.12,land(X,Z)+.05,Z-uz*.12,.22,.16,.22)}};
 for(const x of[-206,-185,-162])route(x,L.elcapFace(x)+4,0,-1,58);
 for(const q of[-18,6,26]){const sx=L.HALF.x+L.HN.x*(L.HALF.r+4)+L.HT.x*q,sz=L.HALF.z+L.HN.z*(L.HALF.r+4)+L.HT.z*q;route(sx,sz,-L.HN.x,-L.HN.z,62)}}
/* a painted lip along each quarter pipe of the RC ground */
for(const q of L.RCP.list)for(let u=0,i=0;u<q.L-.1;u+=2.6,i++){const e=Math.min(q.L,u+2.6),X=v=>q.a[0]+q.tx*v+q.nx*q.R,Z=v=>q.a[1]+q.tz*v+q.nz*q.R;at(X(u),Z(u)).rod([X(u),land(X(u),Z(u))+.06,Z(u)],[X(e),land(X(e),Z(e))+.06,Z(e)],.17,i%2?0xfbeee0:0xe5574a,.17,6)}
/* ---------- signs ---------- */
sign("COOK'S MEADOW",72,-8,0);sign('EL CAPITAN',-160,-72,0);sign('YOSEMITE FALLS',52,-96,0);sign('MIRROR LAKE',204,-92,.5);sign('TUNNEL VIEW',L.VIEW.x+2,L.VIEW.z-17,.6);
sign('BRIDALVEIL FALL',-262,82,3.14);sign('CAMP 4',-214,-30,0);sign('YOSEMITE VILLAGE',92,-79,0,{w:6.4});sign('SEQUOIA GROVE',L.GROVE.x+34,L.GROVE.z-6,1.3);sign('GLACIER POINT',176,L.GLACIER.face+22,3.14);
sign('HALF DOME',292,26,-2.3);sign('CURRY VILLAGE',154,74,3.14);sign('PAWS WELCOME',L.CAMP.x-13,L.CAMP.z-8,2.6);

/* ---------- waterfalls ---------- */
/* name, x, the way the water runs across the floor (+1 south from the north wall, -1 north from the south wall), width */
export const FALLS=[{n:'Yosemite Falls',x:70,d:1,w:7},{n:'Ribbon Fall',x:-262,d:1,w:2.8},{n:'Nevada Fall',x:300,d:1,w:4.5},{n:'Bridalveil Fall',x:-256,d:-1,w:5},{n:'Sentinel Fall',x:8,d:-1,w:3.2},{n:'Horsetail Fall',x:-146,d:1,w:3.4,fire:true}];
{const sets=[[],[]].map(()=>({P:[],Uv:[],Le:[],As:[],ix:[]}));
 for(const f of FALLS){const dir=f.d,edge=dir>0?L.northEdge(f.x):L.southEdge(f.x),path=[];let z=edge-dir*34,y,vy=0,air=false,len=0;const flo=q=>{const w=waterY(f.x,q);return w!==null?w+.12:land(f.x,q)+.45};y=flo(z);let pz=z,py=y;path.push([z,y,0]);
  for(let i=0;i<900;i++){if(!air){const n=z+dir*.3,h=flo(n);if((y-h)/.3>1.35){air=true;vy=-1;z=n}else{z=n;y=h}}else{vy-=20*.035;z+=dir*2.4*.035;y+=vy*.035;const h=flo(z);if(y<=h){y=h;air=false}}
   if(Math.hypot(z-pz,y-py)>.9){len+=Math.hypot(z-pz,y-py);path.push([z,y,len]);pz=z;py=y}
   if(!air&&y<6&&(z-edge)*dir>-1){path.push([z+dir*.8,y,len+1]);break}}
  f.end=[f.x,y,z];f.top=path[0][1];const S_=sets[f.fire?1:0],b=S_.P.length/3,T=path[path.length-1][2];path.forEach(([z,y,l],i)=>{const w=f.w*.5*(1+.55*l/T);for(let k=0;k<=4;k++){const q=k/4-.5;S_.P.push(f.x+q*2*w*(1+.25*Math.sin(l*.21+k))+(f.fire?Math.sin(l*.11)*1.5+Math.sin(l*.31)*.5:Math.sin(l*.07)*.5),y,z+dir*.5*(1-4*q*q));S_.Uv.push(k/4,l/T);S_.Le.push(T);S_.As.push(1,0,1)}if(i)for(let k=0;k<4;k++){const a=b+i*5+k;S_.ix.push(a-5,a,a-4,a-4,a,a+1)}})}
 sets.forEach((s,i)=>{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(s.P,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(s.Uv,2));g.setAttribute('len',new THREE.Float32BufferAttribute(s.Le,1));g.setAttribute('aS',new THREE.Float32BufferAttribute(s.As,3));g.setIndex(s.ix);const m=fallMat();
  if(i){const a=m.fragmentShader;m.fragmentShader=a.replace('vec3(.60,.76,.82),vec3(.97,.99,.98)','vec3(.95,.33,.08),vec3(1.,.83,.30)').replace('vec3(.80,.90,.92)','vec3(1.,.55,.12)').replace('mix(vec3(1.),uLight,.5),vW)','vec3(1.08),vW)')}
  const q=new THREE.Mesh(g,m);q.frustumCulled=false;q.renderOrder=5;scene.add(q)})}

/* ---------- round puffs: mist, spray, dust, all in one draw ---------- */
const PN=320,puffA=new Float32Array(PN*4),puffC=new Float32Array(PN*4),puffs=[];
{const g=new THREE.InstancedBufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3));g.setIndex([0,1,2,0,2,3]);g.setAttribute('aP',new THREE.InstancedBufferAttribute(puffA,4).setUsage(THREE.DynamicDrawUsage));g.setAttribute('aC',new THREE.InstancedBufferAttribute(puffC,4).setUsage(THREE.DynamicDrawUsage));
 const m=new THREE.Mesh(g,new THREE.ShaderMaterial({transparent:true,depthWrite:false,vertexShader:'attribute vec4 aP,aC;varying vec4 vC;varying vec2 q;void main(){vC=aC;q=position.xy;vec3 r=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]),u=vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]);r=normalize(r);u=normalize(u);vec4 e=viewMatrix*vec4(aP.xyz,1.);vC.a*=smoothstep(6.,13.,-e.z/length(viewMatrix[0].xyz)-aP.w*2.);gl_Position=projectionMatrix*viewMatrix*vec4(aP.xyz+(r*q.x+u*q.y)*aP.w,1.);}',fragmentShader:'varying vec4 vC;varying vec2 q;void main(){float d=length(q);float e=fwidth(d);float a=1.-smoothstep(1.-e*1.5,1.,d);if(a<.02)discard;gl_FragColor=vec4(vC.rgb*mix(1.,.93,smoothstep(.55,.60,d+q.y*-.3)),vC.a*a);}'}));m.frustumCulled=false;m.renderOrder=7;scene.add(m);puffs.mesh=m}
export function puff(x,y,z,o={}){if(puffs.length>=PN-70)return;const sp=o.v??4;puffs.push({x,y,z,vx:(Math.random()-.5)*sp*2+(o.vx||0),vy:Math.random()*sp*(o.up??1)+(o.vy||0),vz:(Math.random()-.5)*sp*2+(o.vz||0),s:(o.s??.5)*(.7+Math.random()*.7),t:0,l:(o.l??.6)*(.7+Math.random()*.6),c:o.c??0xffffff,a:o.a??.9,g:o.g??9,grow:o.grow??1.2})}
export const burst=(n,x,y,z,o)=>{for(let i=0;i<n;i++)puff(x,y,z,o)};
const MISTS=[];FALLS.forEach((f,k)=>{const n=f.w>10?30:f.n==='Punch Bowl'?10:8;for(let i=0;i<n;i++)MISTS.push([f.end[0]+(hashy(k*31+i)-.5)*f.w*1.3,f.end[1],f.end[2]-hashy(k*17+i)*2.5,hashy(k*7+i*3),f.w>10?.8+hashy(i+k)*.8:1.5+hashy(i+k)*1.3])});
function hashy(n){const s=Math.sin(n*127.1+3.7)*43758.5;return s-Math.floor(s)}
const PCOL=new THREE.Color();
export function puffStep(dt,t,px,pz){let n=0;for(const m of MISTS){if(Math.hypot(m[0]-px,m[2]-pz)>190)continue;const k=(t*.32+m[3])%1;puffA[n*4]=m[0]+Math.sin(m[3]*40+k*3)*1.2;puffA[n*4+1]=m[1]+k*3.6;puffA[n*4+2]=m[2]-k*2.2;puffA[n*4+3]=m[4]*(.45+k*.9);puffC[n*4]=.95;puffC[n*4+1]=.98;puffC[n*4+2]=.98;puffC[n*4+3]=.62*Math.sin(Math.min(1,k*1.05)*Math.PI);n++}
 for(let i=puffs.length-1;i>=0;i--){const p=puffs[i];p.t+=dt;if(p.t>p.l){puffs[i]=puffs[puffs.length-1];puffs.pop();continue}p.vy-=p.g*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;const k=p.t/p.l;puffA[n*4]=p.x;puffA[n*4+1]=p.y;puffA[n*4+2]=p.z;puffA[n*4+3]=p.s*(1+k*p.grow)*(k>.7?(1-k)/.3:1);PCOL.setRGB((p.c>>16&255)/255,(p.c>>8&255)/255,(p.c&255)/255);puffC[n*4]=PCOL.r;puffC[n*4+1]=PCOL.g;puffC[n*4+2]=PCOL.b;puffC[n*4+3]=p.a;n++}
 const g=puffs.mesh.geometry;g.instanceCount=n;g.attributes.aP.needsUpdate=true;g.attributes.aC.needsUpdate=true}
/* ---------- rain and snow, streaks that wrap round you ---------- */
export const rain=(()=>{const n=520,g=new THREE.InstancedBufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute([-1,0,0,1,0,0,1,1,0,-1,1,0],3));g.setIndex([0,1,2,0,2,3]);const s=new Float32Array(n*3);for(let i=0;i<n*3;i++)s[i]=hashy(i*1.7+.3);g.setAttribute('aS',new THREE.InstancedBufferAttribute(s,3));g.instanceCount=n;
 const m=new THREE.Mesh(g,new THREE.ShaderMaterial({uniforms:{...U,uK:{value:0},uSnow:{value:0}},transparent:true,depthWrite:false,vertexShader:`uniform float uT,uK,uSnow;uniform vec3 uP;attribute vec3 aS;varying float vA;void main(){vec3 R=vec3(46.,30.,46.);float sp=mix(34.,3.4,uSnow);vec3 v=vec3(-5.,-sp,2.);vec3 p=aS*R+vec3(v.x*uT*mix(1.,.35,uSnow)+uSnow*sin(uT+aS.x*20.)*1.4,v.y*uT,v.z*uT);p=mod(p-uP,R)-R*.5+uP;p.y+=6.;vec3 r=normalize(vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]));vec3 u=normalize(vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]));vec3 d=mix(normalize(v)*-1.5,u*.24,uSnow);p+=r*position.x*mix(.026,.12,uSnow)+d*(position.y-.5*uSnow);vA=step(aS.y*.999,uK);gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,fragmentShader:'uniform vec3 uSky2;uniform float uSnow;varying float vA;void main(){if(vA<.5)discard;gl_FragColor=vec4(mix(uSky2,vec3(1.),.4+.6*uSnow),mix(.55,.95,uSnow));}'}));m.frustumCulled=false;m.renderOrder=8;m.visible=false;scene.add(m);return m})();
/* ---------- finish: signs, then bake everything that stands still ---------- */
{const cv=signC;sq.fillStyle='#5a3d31';sq.fillRect(0,0,1024,1024);const P=[],Uv=[],ix=[],face='"National Park",Arial,sans-serif';
 signList.forEach((s,i)=>{const c=i%2,r=i>>1,X=c*512,Y=r*102;if(s.neon){sq.fillStyle='#241f38';sq.fillRect(X,Y,512,102);sq.shadowColor='#ff5a6e';sq.shadowBlur=16;sq.fillStyle='#ffd0c4'}else{sq.fillStyle='#5a3d31';sq.fillRect(X,Y,512,102);sq.strokeStyle='#f4d79a';sq.lineWidth=5;sq.strokeRect(X+9,Y+9,494,84);sq.fillStyle='#f9e6b8'}
  sq.textAlign='center';sq.textBaseline='middle';let f=62;do{sq.font=`800 ${f}px ${face}`;f-=3}while(sq.measureText(s.text).width>456);sq.fillText(s.text,X+256,Y+55);sq.shadowBlur=0;
  const w=s.w||5.2,h=s.ht||1.05,y=s.y??land(s.x,s.z)+(s.h||1.5),fx=Math.cos(s.yaw),fz=-Math.sin(s.yaw),nx=Math.sin(s.yaw),nz=Math.cos(s.yaw),b=P.length/3;
  for(const side of[1,-1]){for(const[a,e]of[[-1,0],[1,0],[1,1],[-1,1]]){P.push(s.x+fx*a*w/2*side+nx*.09*side,y+e*h,s.z+fz*a*w/2*side+nz*.09*side);Uv.push((X+(a+1)/2*512)/1024,(Y+(1-e)*102)/1024)}}ix.push(b,b+1,b+2,b,b+2,b+3,b+4,b+5,b+6,b+4,b+6,b+7);
  const g=at(s.x,s.z);g.box(w+.2,h+.2,.12,s.neon?0x3a3444:0x7a5442,s.x,y+h/2,s.z,0,s.yaw);if(!s.free)for(const q of[-1,1])g.box(.2,y-land(s.x,s.z)+.5,.2,0x7a5442,s.x+fx*q*w*.36,(y+land(s.x,s.z))/2,s.z+fz*q*w*.36)});
 const t=new THREE.CanvasTexture(cv);t.colorSpace=THREE.NoColorSpace;t.anisotropy=4;t.flipY=false;const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(Uv,2));g.setIndex(ix);
 const m=new THREE.Mesh(g,new THREE.ShaderMaterial({uniforms:{...U,uS:{value:t}},vertexShader:'varying vec2 vU;varying vec3 vW;void main(){vU=uv;vW=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}',fragmentShader:GLSL+'uniform sampler2D uS;varying vec2 vU;varying vec3 vW;void main(){gl_FragColor=vec4(mist(texture2D(uS,vU).rgb,vW),1.);}'}));m.frustumCulled=false;scene.add(m)}
{const b=winGeo.build(),m=new THREE.Mesh(b,winMat);scene.add(m)}
for(const[t,g]of stillGeo){if(!g.p.length)continue;t.still=new THREE.Mesh(g.build(),farMat);t.still.matrixAutoUpdate=false;scene.add(t.still)}
export const stillTris=[...stillGeo.values()].reduce((a,g)=>a+g.tris,0);
/* tops no bike could reach: walk there */
export const topAt=tops({H:Hh,W,NX,NZ,X0,Z0,CELL,seeds:[...L.ROADS.map(r=>r.p),...L.TRAILS.map(r=>r.p),...L.DECKS.map(d=>[d.a,d.b])],keep:(x,z)=>L.waveD(x,z)<4});
