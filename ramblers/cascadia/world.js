/* The land, the water, the forests and everything built on them */
import{GLSL,THREE,U,Geo,Rig,ink,landMat,waterMat,fallMat,sky,waveAt,rgb}from'./engine.js';
import*as L from'./layout.js';import{tops,bounds}from'../../shared/ground.js';
const{X0,Z0,CELL,NX,NZ,X1,Z1,TX,TZ,TCX,TCZ,clamp,lerp,sm,noise,fbm,rng}=L;
const W=NX+1;
export const scene=new THREE.Scene();
const buf=await(await fetch(new URL('world.bin',import.meta.url))).arrayBuffer();
const jl=new DataView(buf).getUint32(0,true),meta=JSON.parse(new TextDecoder().decode(new Uint8Array(buf,4,jl)));
let off=4+jl;const N=W*(NZ+1),hs=new Int16Array(buf.slice(off,off+=N*2)),tot=meta.kinds.reduce((a,k)=>a+k[1],0),
 items=new Int16Array(buf.slice(off,off+=tot*10)),cols=new Uint8Array(buf,off,N*3),typs=new Uint8Array(buf,off+N*3,N),lakes=new Uint8Array(buf,off+N*4,N);
const HhX=0;const Hh=new Float32Array(N);for(let i=0;i<N;i++)Hh[i]=hs[i]/100;
/* ---------- heights ---------- */
/* the water carries on past the edge of the map */
export const area=bounds([L.X0+20,L.Z0+10,L.X1-10,L.Z1-10,L.X0,L.Z0,L.X1,L.Z1],[[-1200,-750,-430,750]]);
export function land(x,z){if(area.sea(x,z))return -8;const u=clamp((x-X0)/CELL,0,NX-.001),v=clamp((z-Z0)/CELL,0,NZ-.001),i=u|0,j=v|0,f=u-i,g=v-j,a=j*W+i;return f+g<1?Hh[a]+(Hh[a+1]-Hh[a])*f+(Hh[a+W]-Hh[a])*g:Hh[a+W+1]+(Hh[a+W]-Hh[a+W+1])*(1-f)+(Hh[a+1]-Hh[a+W+1])*(1-g)}
export const colorAt=(x,z)=>{const k=(Math.round(clamp((x-X0)/CELL,0,NX))+W*Math.round(clamp((z-Z0)/CELL,0,NZ)))*3;return[cols[k],cols[k+1],cols[k+2]]};
export const kindAt=(x,z)=>typs[Math.round(clamp((x-X0)/CELL,0,NX))+W*Math.round(clamp((z-Z0)/CELL,0,NZ))];
/* the skatepark, worked out exactly */
const SKC={x:(L.SK.x0+L.SK.x1)/2,z:(L.SK.z0+L.SK.z1)/2};
const TR=(d,R,H)=>{const m=Math.sqrt(R*R-(R-H)*(R-H));if(d<=0)return H;const s=m-d;return s<=0?0:R-Math.sqrt(R*R-s*s)};
export const PILLARS=[[-30,1.5],[-30,15.5],[-10,1.5],[-10,15.5],[10,1.5],[10,15.5],[31,2.5],[31,15.5]];
export const BOWL2={u:21,v:-8,r:9.6,d:4};
const sdBox=(u,v,a,b,r)=>{const x=Math.abs(u)-a+r,y=Math.abs(v)-b+r;return Math.min(Math.max(x,y),0)+Math.hypot(Math.max(x,0),Math.max(y,0))-r};
export const LIPA=36,LIPB=21,LIPR=9;
const lipD=(u,v)=>-sdBox(u,v,LIPA,LIPB,LIPR);                    /* + inside the walls, - out on the decks */
/* wall height round the edge; the south side and the east side are wide open at street level */
const wallH=(u,v)=>{const qu=Math.abs(u)/LIPA,qv=Math.abs(v)/LIPB;let h=3.4;if(qu>qv){if(u<0)h=lerp(h,4.8,1-sm(8,13,Math.abs(v)));else h=lerp(h,0,1-sm(5,9.5,Math.abs(v+1)))}else if(v<0)h=lerp(h,5.3,1-sm(8,13,Math.abs(u+4)));else h=lerp(h,0,1-sm(12,17,Math.abs(u)));return h};
export const bowlEdge=a=>BOWL2.r*(1+.10*Math.sin(a*2+.6)+.05*Math.sin(a*3));
const bowlD=(u,v)=>bowlEdge(Math.atan2(v-BOWL2.v,u-BOWL2.u))-Math.hypot(u-BOWL2.u,v-BOWL2.v);
function skLocal(u,v){let h=0;const d=lipD(u,v),H=wallH(u,v);
 if(d<=0)return H*clamp(1-(-d-3)/5.4,0,1);                           /* a deck to stand on, then a bank down to the street */
 if(H>.05)h=TR(d,Math.max(H/.9,2),H);
 {const q=Math.max(Math.abs(u+18)/1.3,Math.abs(v+7));h=Math.max(h,clamp((5.8-q)*.60,0,2))}
 {const e=1-sm(5,8,Math.abs(v+8)),k=2.5*e;if(k>.05)h=Math.max(h,TR(Math.abs(u-1)-.22,k/.82,k))}
 for(const[p,q]of PILLARS){const e=Math.hypot(u-p,v-q);if(e<3.6)h=Math.max(h,TR(e-1.4,2.0,1.2))}
 {const e=bowlD(u,v);if(e>0)h=-BOWL2.d+TR(e,BOWL2.d/.9,BOWL2.d)}
 return h}
export const skD=(x,z)=>lipD(x-SKC.x,z-SKC.z);
export const skateH=(x,z)=>L.SK.y+skLocal(x-SKC.x,z-SKC.z);
/* kickers */
const kickCells=new Map();for(const k of L.KICKS){const y=land(k[0]+Math.sin(k[2])*k[3],k[1]+Math.cos(k[2])*k[3]);k.y=y;for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){const c=((k[0]/16|0)+i)+','+((k[1]/16|0)+j);(kickCells.get(c)||kickCells.set(c,[]).get(c)).push(k)}}
function kickH(x,z){const l=kickCells.get((x/16|0)+','+(z/16|0));if(!l)return-99;let h=-99;for(const k of l){const fx=-Math.sin(k[2]),fz=-Math.cos(k[2]),u=(x-k[0])*fx+(z-k[1])*fz,v=(x-k[0])*fz-(z-k[1])*fx;if(u>0||u<-k[3]||Math.abs(v)>k[5])continue;const t=u/k[3]+1;h=Math.max(h,land(x,z)+k[4]*Math.pow(t,1.55)+(k[6]==='snow'?.42:.10))}return h}
export const ground=(x,z)=>{if(L.inSkate(x,z))return skateH(x,z);const h=land(x,z),k=kickH(x,z);return k>h?k:h};
/* bridges */
for(const d of L.DECKS){d.L=Math.hypot(d.b[0]-d.a[0],d.b[1]-d.a[1]);d.ya=land(...d.a);d.ye=land(...d.b);
 d.y=u=>{const b=lerp(d.ya,d.ye,clamp(u/d.L,0,1));return b+(d.H-b)*Math.min(sm(0,d.ramp,u),sm(0,d.ramp,d.L-u))};d.yaw=Math.atan2(-(d.b[0]-d.a[0]),-(d.b[1]-d.a[1]))}
export const FOOT={x:132,z:-176.6,hw:1.4,L:27,y:0};                               /* the footbridge at Multnomah */
export function deckAt(x,z,y){let best=null;for(const d of L.DECKS){const[u,v]=L.deckU(d,x,z);if(u<0||u>d.L||Math.abs(v)>d.hw)continue;if(d.k==='burn'&&y<16.9&&L.inSkate(x,z,3))continue;const h=d.y(u);if(y===undefined||y>h-1.4)if(best===null||h>best)best=h}
 if(FOOT.y&&Math.abs(z-FOOT.z)<FOOT.hw&&Math.abs(x-FOOT.x)<FOOT.L/2+1&&(y===undefined||y>FOOT.y-1.4))best=Math.max(best===null?-99:best,FOOT.y);return best}
export function floorAt(x,z,y){const g=ground(x,z),d=deckAt(x,z,y);return d!==null&&d>g?d:g}
/* water level here, or null */
export function waterY(x,z){if(L.inSkate(x,z,2))return null;const i=Math.round(clamp((x-X0)/CELL,0,NX))+W*Math.round(clamp((z-Z0)/CELL,0,NZ)),l=lakes[i]/10;if(l>0)return land(x,z)<l?l:null;return land(x,z)<0?0:null}
export const waveNow=(x,z,t)=>{const d=-land(x,z);return waveAt(x,z,t)*sm(0,3,d)};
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
{const d=new Uint8Array(N*4);for(let i=0;i<N;i++){const l=lakes[i]/10,dep=l>0?l-Hh[i]:-Hh[i];d[i*4]=clamp((dep/12+.3333)*255,0,255);d[i*4+3]=255}
 for(let j=0;j<=NZ;j++)for(let i=0;i<=NX;i++)if(L.inSkate(X0+i*CELL,Z0+j*CELL,4))d[(j*W+i)*4]=0;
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
/* the country goes on past the edge */
{const g=new THREE.BufferGeometry(),P=[],C=[],Nn=[],K=[],ix=[],ext=[0,30,80,160,280,460],c=new THREE.Color();const ring=[];
 for(let i=0;i<=NX;i+=5)ring.push([i,NZ,0,1]);const south=ring.length;for(let j=NZ;j>=0;j-=5)ring.push([NX,j,1,j===NZ?1:j===0?-1:0]);for(let i=NX;i>=0;i-=5)ring.push([i,0,0,-1]);
 ring.forEach(([i,j,dx,dz],a)=>{const k=j*W+i,x=X0+i*CELL,z=Z0+j*CELL,h=Hh[k];ext.forEach((e,b)=>{const px=x+dx*e*(i===0?0:1)-(i===0?0:0),pz=z+dz*e,wet=h<.5||x<L.shoreX(z)+6,y=wet?-6:lerp(h,(18+46*fbm(px*.011,pz*.011))*(dx?1.2:1),sm(0,170,e))-(b===0?.0:0);P.push(px,y,pz);c.setRGB(cols[k*3]/255,cols[k*3+1]/255,cols[k*3+2]/255);C.push(c.r,c.g,c.b);Nn.push(0,1,0);K.push(0);if(a&&b){const n=ext.length,p=a*n+b;ix.push(p-n-1,p-n,p-1,p-1,p-n,p)}})});
 g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('color',new THREE.Float32BufferAttribute(C,3));g.setAttribute('kind',new THREE.Float32BufferAttribute(K,1));g.setIndex(ix);g.computeVertexNormals();const n=g.attributes.normal;let s=0;for(let i=0;i<n.count;i++)s+=n.getY(i);const m=lm.clone();m.uniforms=U;m.side=THREE.DoubleSide;if(s<0)for(let i=0;i<n.count;i++)n.setXYZ(i,-n.getX(i),-n.getY(i),-n.getZ(i));const q=new THREE.Mesh(g,m);q.frustumCulled=false;scene.add(q)}

/* ---------- water ---------- */
export const sea=(()=>{const n=110,s=2.7,P=[],ix=[],R=n*s/2,g=new THREE.BufferGeometry();for(let j=0;j<=n;j++)for(let i=0;i<=n;i++)P.push(-R+i*s,0,-R+j*s);for(let j=0;j<n;j++)for(let i=0;i<n;i++){const a=j*(n+1)+i;ix.push(a,a+n+1,a+1,a+1,a+n+1,a+n+2)}
 const far=[[R,R+50],[R+50,R+170],[R+170,2400]];for(const[a,b]of far){const o=P.length/3,q=24;for(const r of[a,b])for(let side=0;side<4;side++)for(let k=0;k<q;k++){const t=-1+2*k/q,p=[[t,-1],[1,t],[-t,1],[-1,-t]][side];P.push(p[0]*r,0,p[1]*r)}const m=q*4;for(let k=0;k<m;k++){const u=o+k,v=o+(k+1)%m;ix.push(u,v,u+m,v,v+m,u+m)}}
 g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setIndex(ix);const m=new THREE.Mesh(g,waterMat(false));m.material.side=THREE.DoubleSide;m.frustumCulled=false;m.renderOrder=4;scene.add(m);return m})();
/* small waters sit at their own height */
{const wm=waterMat(true),mk=(cells,y,flow)=>{const P=[],Fl=[],ix=[],ids=new Map(),vt=(i,j)=>{const k=j*W+i;let v=ids.get(k);if(v===undefined){v=P.length/3;P.push(X0+i*CELL,y,Z0+j*CELL);Fl.push(flow);ids.set(k,v)}return v};for(const[i,j]of cells){const a=vt(i,j),b=vt(i+1,j),c=vt(i,j+1),d=vt(i+1,j+1);ix.push(a,c,b,b,c,d)}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('flow',new THREE.Float32BufferAttribute(Fl,1));g.setIndex(ix);const m=new THREE.Mesh(g,wm);m.renderOrder=4;scene.add(m)};
 const by={};for(let j=0;j<NZ;j++)for(let i=0;i<NX;i++){let l=0,low=0;for(const k of[j*W+i,j*W+i+1,(j+1)*W+i,(j+1)*W+i+1])if(lakes[k]){l=lakes[k];if(Hh[k]<l/10+.3)low=1}if(l&&low){const key=l+'_'+(l===140?0:Math.round((X0+i*CELL)/60));(by[key]=by[key]||[]).push([i,j])}}
 for(const k in by)mk(by[k],parseInt(k)/10,k.startsWith('140')?1:0)}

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
 snowfir(g,lo){GEO.fir(g,lo,true)},
 spruce(g,lo){const n=lo?6:10,k=lo?2:5;if(!lo)g.cyl(.16,.34,4,TR0,.2,1.8,0,0,-.12,6);for(let i=0;i<k;i++){const t=i/k;skirt(g,2.5*Math.pow(1-t,.7)+.4,1.5+t*5.6,1.5+t*5.6+(lo?4.4:2.8),n,0x1e4d49,0x477f5c,i*.9,.4+t*1.9,.2,.14)}},
 pine(g,lo){const T=0xb5673f;g.cyl(.2,.42,9,T,0,4.5,0,0,0,lo?4:7);const F=lo?lump.leafLo:null;[[0,10.6,0,2.0],[1.5,8.8,.4,1.6],[-1.4,8.1,.8,1.6],[.3,7.2,-1.5,1.5]].slice(0,lo?2:4).forEach(([x,y,z,r],i)=>g.geo(F||lump.leaf[i%3],i%2?0x3e6b45:0x56834d,x,y,z,r,r*.62,r))},
 maple(g,lo){g.cyl(.2,.42,4,0x6b5a45,0,2,0,0,0,lo?4:6);[[0,5.6,0,2.7],[1.7,4.6,.6,1.9],[-1.6,4.5,-.5,2.0],[.1,4.3,1.7,1.7]].slice(0,lo?1:4).forEach(([x,y,z,r],i)=>g.geo(lo?lump.leafLo:lump.leaf[i%3],i%2?0xd4d9b8:0xf2f2d8,x,y,z,r*(lo?1.25:1),r*.88,r*(lo?1.25:1)))},
 street(g,lo){g.cyl(.14,.22,3.4,0x6b5a45,0,1.7,0,0,0,5);[[0,4.7,0,1.9],[.8,3.9,.4,1.3]].slice(0,lo?1:2).forEach(([x,y,z,r],i)=>g.geo(lo?lump.leafLo:lump.leaf[i],0xeef0d4,x,y,z,r,r*1.05,r))},
 pear(g,lo){g.cyl(.12,.2,2,0x5a463e,0,1,0,0,0,5);[[0,2.9,0,1.5],[.8,2.4,.3,1.0],[-.7,2.3,-.4,1.0]].slice(0,lo?1:3).forEach(([x,y,z,r],i)=>g.geo(lo?lump.leafLo:lump.leaf[i],i%2?0xf6cfd8:0xfdeef0,x,y,z,r,r*.9,r))},
 juniper(g,lo){if(!lo)g.rod([0,0,0],[.2,1.6,.1],.3,0x8a6a55,.16);[[0,2.1,0,1.5],[.7,1.4,.5,1.1],[-.8,1.3,-.2,1.1]].slice(0,lo?1:3).forEach(([x,y,z,r],i)=>g.geo(lo?lump.leafLo:lump.leaf[i],i%2?0x5b7a56:0x6e8f63,x,y,z,r,r*1.15,r))},
 sage(g,lo){[[0,.4,0,.7],[.6,.3,.3,.5],[-.5,.28,.2,.5]].slice(0,lo?1:3).forEach(([x,y,z,r])=>g.geo(lump.leafLo,0xa9b48f,x,y,z,r,r*.8,r))},
 fern(g,lo){if(lo)return;for(let i=0;i<8;i++){const a=i*.785,c=Math.cos(a),s=Math.sin(a),w=.17,C=i%2?0x5f9a4a:0x7db455;const P=(r,y,o)=>[c*r-s*o,y,s*r+c*o];g.tri(P(0,.1,0),P(.75,.62,w),P(.75,.62,-w),C);g.tri(P(.75,.62,w),P(1.45,.18,0),P(.75,.62,-w),C)}},
 rock(g,lo){g.geo(lo?lump.rockLo:lump.rock[0],0x857c80,0,.25,0,1,.75,.9)},tuff(g,lo){g.geo(lo?lump.rockLo:lump.rock[1],0xd98a55,0,.25,0,1,.8,.95)},
 drift(g,lo){if(lo)return;g.rod([-1.8,.2,0],[1.8,.3,.3],.24,0xcbb79d,.14);g.rod([.4,.3,.1],[1.1,.9,-.5],.1,0xbfa98e,.05)},
 tulip(g,lo){if(lo)return;for(const[x,z]of[[-.8,-.6],[0,.2],[.8,-.4],[-.5,.8],[.6,.9],[.1,-1]]){g.rod([x,0,z],[x,.55,z],.05,0x6f8f55,.05,3);g.cyl(.24,.12,.36,0xffffff,x,.72,z,0,0,5)}},
 vine(g,lo){if(!lo)g.cyl(.07,.07,1.5,0x7a5a42,0,.75,0,0,0,4);g.geo(lump.leafLo,0x6f9a48,0,1.25,0,.55,.5,1.9);if(!lo)for(const z of[-1,.1,1.1])g.ball(.14,0x5a2f63,.35,.95,z,1,1.4,1,5)},
};
const TINT={maple:[[.36,.60,.27],[.93,.66,.20]],street:[[.42,.66,.30],[.95,.56,.22]],tulip:[[.93,.20,.22],[1,.78,.22],[.98,.60,.72],[.62,.24,.62],[1,.50,.18],[1,.97,.92]]};
const RAD={fir:.5,spruce:.5,snowfir:.5,pine:.5,maple:.5,street:.3,pear:.35,juniper:.8,rock:.8,tuff:.9,vine:0},TOP={fir:9,spruce:6,snowfir:7,pine:9,maple:6,street:5,pear:3,juniper:3,rock:.9,tuff:1};
const BROAD={cotton:1,oak:1,maple:1,street:1,dogwood:1};
const kinds=[];{let o=0;const swayM=ink({sway:1}),broadM=ink({sway:1,broad:1}),stillM=ink({stone:1});
 for(const[name,count]of meta.kinds){const g=new Geo();GEO[name](g,false);const lo=new Geo();GEO[name](lo,true);const K={name,lo,cap:{tulip:1400,fern:420,fir:620,sage:260}[name]||260,mesh:null};K.mesh=new THREE.InstancedMesh(g.build(),name==='rock'||name==='tuff'||name==='drift'?stillM:BROAD[name]?broadM:swayM,K.cap);K.mesh.frustumCulled=false;K.mesh.count=0;K.mesh.setColorAt(0,new THREE.Color());scene.add(K.mesh);const ki=kinds.push(K)-1;
  for(let i=0;i<count;i++,o+=5){const x=items[o]/50,z=items[o+1]/50,s=items[o+2]/1000,r=items[o+3]/1000*6.2832,y=land(x,z)-(name==='rock'||name==='tuff'?.1*s:.12),p={k:ki,x,y,z,s,r,c:items[o+4]};tileOf(x,z).props.push(p);if(RAD[name])post(x,z,RAD[name]*(name==='rock'||name==='tuff'?s:Math.min(1.2,s)),y+TOP[name]*s)}}}
const farMat=ink();
/* farm rows always stay; everything wild is shuffled so a headset can draw just the first part */
{const keep={tulip:1,vine:1,pear:1,street:1},R=rng(9);for(const t of tiles)t.props=t.props.map(p=>[keep[kinds[p.k].name]?-1:R(),p]).sort((a,b)=>a[0]-b[0]).map((e,i,l)=>{if(e[0]<0)t.fixed=i+1;return e[1]})}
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
const winMat=(()=>{const m=ink();m.fragmentShader=m.fragmentShader.replace('vec3 o=lit(c,l,0.);',`vec3 o=lit(c,l,0.);if(abs(n.y)<.4){vec2 q=(abs(n.x)>.6?vW.zy:vW.xy)/vec2(1.45,2.25);vec2 f=fract(q),id=floor(q);float w=fwidth(q.x)+fwidth(q.y);float on=step(.20,f.x)*step(f.x,.80)*step(.26,f.y)*step(f.y,.78)*(1.-smoothstep(.25,.7,w));float r=fract(sin(dot(id,vec2(12.9,78.2))+floor(vC.r*40.))*4375.5);vec3 g=r>.62?vec3(1.,.82,.46):mix(uShade*.9,uSky1,.30);o=mix(o,g,on*.92);}`);return m})();
const winGeo=new Geo();
export function house(x,z,w,d,h,c,o={}){const y=o.y??Math.min(land(x-w/2,z-d/2),land(x+w/2,z+d/2),land(x,z))-.4;const g=o.plain?at(x,z):winGeo;g.box(w,h+.4,d,c,x,y+h/2+.2,z);const a=at(x,z);
 if(o.gable){const r=o.roof||0x5d4a52,R=o.gable,q=w/2+.4,e=d/2+.4,t=y+h+.4;if(d>=w){a.quad([x-q,t-.15,z+e],[x,t+R,z+e],[x,t+R,z-e],[x-q,t-.15,z-e],r);a.quad([x,t+R,z+e],[x+q,t-.15,z+e],[x+q,t-.15,z-e],[x,t+R,z-e],r);a.tri([x-w/2,t,z+d/2],[x+w/2,t,z+d/2],[x,t+R-.2,z+d/2],c);a.tri([x+w/2,t,z-d/2],[x-w/2,t,z-d/2],[x,t+R-.2,z-d/2],c)}
  else{a.quad([x+q,t-.15,z+e],[x+q,t+R,z],[x-q,t+R,z],[x-q,t-.15,z+e],r);a.quad([x+q,t+R,z],[x+q,t-.15,z-e],[x-q,t-.15,z-e],[x-q,t+R,z],r);a.tri([x+w/2,t,z+d/2],[x+w/2,t,z-d/2],[x+w/2,t+R-.2,z],c);a.tri([x-w/2,t,z-d/2],[x-w/2,t,z+d/2],[x-w/2,t+R-.2,z],c)}}
 else{a.box(w+.3,.5,d+.3,o.roof||0x6b5f68,x,y+h+.5,z);if(h>8)a.box(w*.3,1.3,d*.3,0x8b8088,x+w*.15,y+h+1.2,z-d*.1)}
 block(x-w/2,x+w/2,z-d/2,z+d/2,y+h+(o.gable||0)*.5);return y}
/* ---------- signs: all the words on one sheet ---------- */
const signC=document.createElement('canvas');signC.width=1024;signC.height=1024;const sq=signC.getContext('2d');const signList=[];
export function sign(text,x,z,yaw,o={}){signList.push({text,x,z,yaw,...o})}

/* ---------- the towns ---------- */
let neonRose,MILL;
{const r=rng(21),brick=[0xb5654a,0x9c4f42,0xc98a5e,0xd9b98c,0x8d6a62,0xe3cfae,0x7f7c86,0xb9785a],east=[0x4f8f8c,0xd98a4a,0xe6c06a,0xb5503f,0x6f8f6a,0xe9dcc0,0x5a6f95,0xc77a8a];
 const wx=[-240,-222,-204,-188],wz=[-186,-162,-140,-118,-72,-45,-20,2];
 for(let i=0;i<3;i++)for(let j=0;j<wz.length-1;j++){if(j===3)continue;const x=(wx[i]+wx[i+1])/2,z=(wz[j]+wz[j+1])/2,w=wx[i+1]-wx[i]-11,d=wz[j+1]-wz[j]-12;if(d<4)continue;if(i===0&&j===5){at(x,z);continue}
  const tall=i===0?14+r()*16:i===1?9+r()*9:6+r()*5;if(d>13&&r()<.6){house(x,z-d*.27,w,d*.44,tall,brick[r()*8|0]);house(x,z+d*.27,w,d*.44,tall*(.6+r()*.3),brick[r()*8|0])}else house(x,z,w,d,tall,brick[r()*8|0])}
 /* waterfront side of the bridge block */
 house(-231,-104,7,9,17,0xe3cfae);house(-231,-84,7,8,12,0xb5654a);house(-213,-108,7,6,9,0x9c4f42);house(-213,-82,7,8,11,0xd9b98c);house(-196,-110,5,5,8,0xc98a5e);
 const ex=[-144,-124,-104,-85,-66],ez=[-186,-162,-140],ez2=[-70,-45,-20,2];
 for(let i=0;i<4;i++)for(const[a,b]of[...ez.slice(1).map((v,k)=>[ez[k],v]),...ez2.slice(1).map((v,k)=>[ez2[k],v])]){const x=(ex[i]+ex[i+1])/2,z=(a+b)/2,w=ex[i+1]-ex[i]-11,d=b-a-12;if(d<4||i===2&&a===-70||i&&a<-100)continue;
  if(r()<.5){house(x-w*.0,z,w,d,5+r()*3,east[r()*8|0])}else{const n=2,q=d/n;for(let k=0;k<n;k++)house(x,z-d/2+q*(k+.5),w*.9,q*.82,3.8+r()*1.4,east[r()*8|0],{gable:2.2+r(),roof:[0x4a4552,0x7a4a42,0x4f5f68][r()*3|0]})}}
 /* the brick chimney where the swifts go at dusk */
 {const x=-231,z=-32;const g=at(x,z);house(x,z,8,13,7,0xb5654a);g.cyl(1.2,1.6,15,0xa85a42,x,L.CITYY+12,z,0,0,10);g.cyl(1.45,1.45,.8,0x8d4a3a,x,L.CITYY+19.6,z,0,0,10)}
 /* food carts */
 {const y=L.CITYY,cs=[[-99,-62,0xe5574a,0xfbeee0],[-94,-62,0x3f9c95,0xffd76a],[-90,-57,0xf2b134,0xfbeee0],[-99,-52.5,0x8a5a9c,0xfbeee0],[-94,-52.5,0x4c86c6,0xffffff]];for(const[x,z,a,b]of cs){const g=at(x,z);g.box(3.4,2.2,2,a,x,y+1.5,z);g.box(3.6,.14,2.2,b,x,y+2.7,z);g.box(2.2,.9,.1,0x3a3040,x,y+1.8,z+(z<-55?1.02:-1.02));const s=z<-55?1:-1;for(let k=0;k<5;k++)g.box(.68,.06,1.1,k%2?0xfbf4e6:a,x-1.36+k*.68,y+2.45,z+s*1.5,s*.35);g.cyl(.3,.3,.2,0x2a2630,x-1,y+.3,z+1,1.57,0,8);g.cyl(.3,.3,.2,0x2a2630,x+1,y+.3,z+1,1.57,0,8);block(x-1.7,x+1.7,z-1,z+1,y+3)}
  const g=at(-95,-57);for(const x of[-97,-94])g.box(1.6,.12,.8,0xb98a5a,x,y+.8,-57),g.box(1.6,.1,.3,0xb98a5a,x,y+.45,-56.2),g.box(1.6,.1,.3,0xb98a5a,x,y+.45,-57.8),g.cyl(.1,.1,.8,0x7a5a42,x,y+.4,-57,0,0,5);for(let k=0;k<13;k++)g.ball(.13,0xffe08a,-101+k*1,y+3.6-Math.sin(k/12*3.14)*.7,-57.2,1,1,1,5);sign('FOOD CARTS',-86.8,-52,0,{h:3})}
 /* neon rose over the river */
 {const x=-213,z=-82,y=L.CITYY+11.8;const g=at(x,z);for(const k of[-2.6,0,2.6])g.rod([x+3,y,z+k],[x+3,y+5,z+k],.1,0x3a3444);sign('ROSE CITY',x+3.4,z,-1.5708,{y:y+1.6,w:7.6,ht:1.9,neon:1,free:1});neonRose=[x+3.5,y+4.1,z]}
}
/* Hood River, the beach town, the farms */
{const r=rng(4),C=[0xf2ead8,0xd8674a,0x5f9aa0,0xe9c46a,0x8fae7f,0xc97f9a];
 for(const[x,z]of[[334,-181],[343,-180],[352,-180],[374,-179],[384,-178],[334,-170],[344,-169],[353,-169],[376,-168]])if(land(x,z)>2)house(x,z,6.4,6,4+r()*1.8,C[r()*6|0],{gable:2+r(),roof:0x5d4a52});
 for(const[x,z]of[[-341,-34],[-341,-24],[-340,-14],[-339,14],[-340,26],[-341,38],[-341,48],[-359,-16],[-359,16],[-360,46]])if(land(x,z)>2)house(x,z,5.6,6,3.6+r()*1.4,[0x9fb0ae,0x8a9a9a,0xd9cdb8,0x7f929c][r()*4|0],{gable:2.4+r(),roof:0x4a5560});
 /* barn, windmill and farmhouse by the tulips */
 {const x=-77,z=134;house(x,z,9,13,6,0xb23a32,{gable:4,roof:0x4a4552,plain:1});const g=at(x,z),y=land(x,z);g.box(3.4,4,.2,0xfbf0dc,x,y+2,z+6.6);g.rod([x-1.6,y+.1,z+6.75],[x+1.6,y+3.9,z+6.75],.1,0xb23a32);g.rod([x+1.6,y+.1,z+6.75],[x-1.6,y+3.9,z+6.75],.1,0xb23a32);g.cyl(2,2,10,0xd8cfc0,x+8.5,y+5,z-3,0,0,12);g.ball(2,0x9c4f42,x+8.5,y+10,z-3,1,.7,1,12);post(x+8.5,z-3,2.1,y+12)}
 {const x=-8,z=112,y=land(x,z),g=at(x,z);g.cyl(2.1,3.2,9,0xf1e4cb,x,y+4.5,z,0,0,8);g.cyl(0.01,2.6,2.4,0x7a4038,x,y+10.2,z,0,0,8);g.box(1.4,2.4,.3,0x4f8f8c,x,y+1.3,z+3);post(x,z,3.2,y+11);MILL=[x,y+9.2,z+2.9]}
 house(-134,250,7,9,5,0xe9dcc0,{gable:3,roof:0x7a4038});
 for(let x=L.VINE.x0;x<L.VINE.x1;x+=5){const g=at(x,200);for(let z=L.VINE.z0+4;z<L.VINE.z1-4;z+=8)if(land(x,z)>1.2&&L.lineD(x,z,L.ROADS[8].p)>7)g.rod([x,land(x,z)+1.35,z],[x,land(x,z+8)+1.35,z+8],.03,0x6b6070,.03,3)}
}
/* ---------- bridges ---------- */
export let burnTop;
{const pave=0x57526a,line=0xffcf52,curb=0xd9cdb8;
 for(const d of L.DECKS){const dx=(d.b[0]-d.a[0])/d.L,dz=(d.b[1]-d.a[1])/d.L,P=(u,v,y)=>[d.a[0]+dx*u-dz*v,y,d.a[1]+dz*u+dx*v],top=d.k==='burn'?new Geo():null;
  const steel={gothic:0x4f8a72,arch:0xe9e0cc,burn:0x9d6a5a,cable:0xf6f1e6,plain:0x8f8a96,truss:0xb8b4b6}[d.k];
  const G=u=>{const p=P(u,0,0);return top&&p[0]>-147&&p[0]<-46?top:at(p[0],p[2])};
  for(let u=0;u<d.L;u+=3){const e=Math.min(u+3,d.L),y0=d.y(u),y1=d.y(e),g=G(u+1.5),h=d.hw;
   g.quad(P(u,h,y0+.02),P(e,h,y1+.02),P(e,-h,y1+.02),P(u,-h,y0+.02),pave);
   if((u/3|0)%2)g.quad(P(u,.14,y0+.06),P(e,.14,y1+.06),P(e,-.14,y1+.06),P(u,-.14,y0+.06),line);
   for(const s of[-1,1]){const a=P(u,s*h,y0-.9),b=P(e,s*h,y1-.9),c=P(e,s*h,y1+.75),q=P(u,s*h,y0+.75);if(s<0){g.quad(a,b,c,q,steel);g.quad(q,c,b,a,steel)}else{g.quad(b,a,q,c,steel);g.quad(a,b,c,q,steel)}
    g.quad(...(s<0?[P(u,s*h,y0+.12),P(u,s*(h-.7),y0+.12),P(e,s*(h-.7),y1+.12),P(e,s*h,y1+.12)].reverse():[P(u,s*h,y0+.12),P(u,s*(h-.7),y0+.12),P(e,s*(h-.7),y1+.12),P(e,s*h,y1+.12)]),curb)}
   if(y0>3)g.quad(P(u,-h,y0-.9),P(e,-h,y1-.9),P(e,h,y1-.9),P(u,h,y0-.9),steel)}
  const pier=(u,w,c,gap=0)=>{const p=P(u,0,0),y=d.y(u)-.9,gy=Math.min(land(p[0],p[2]),0)-4,g=at(p[0],p[2]);for(const s of gap?[-1,1]:[0]){const q=P(u,s*gap,0);g.box(w,y-gy,w,c,q[0],(y+gy)/2,q[2]);post(q[0],q[2],w*.7,y-1.5)}};
  const T=(u,v,y,s)=>P(u,v,y);
  if(d.k==='gothic'){const tw=[d.L*.27,d.L*.73],top0=d.H+25;for(const u of tw){for(const s of[-1,1]){const g=at(...[P(u,0,0)].map(p=>[p[0],p[2]])[0]);const a=P(u,s*(d.hw+.5),-6),m=P(u,s*(d.hw+.3),top0-4),t=P(u,s*(d.hw+.3),top0+3);g.rod(a,m,1.15,steel,.8,4);g.rod(m,t,.8,steel,.02,4);post(a[0],a[2],1.2,d.H-2)}
     const g=at(P(u,0,0)[0],P(u,0,0)[2]);for(const[y,h]of[[d.H+6,0],[d.H+14,0],[d.H+20,0]]){g.rod(P(u,-d.hw,y),P(u,0,y+3),.42,steel,.42,4);g.rod(P(u,d.hw,y),P(u,0,y+3),.42,steel,.42,4);g.rod(P(u,-d.hw,y+3.4),P(u,d.hw,y+3.4),.36,steel,.36,4)}}
    const cab=u=>{const a=tw[0],b=tw[1];if(u<a)return lerp(d.y(0)+1,top0-2,Math.pow(u/a,1.6));if(u>b)return lerp(d.y(d.L)+1,top0-2,Math.pow((d.L-u)/(d.L-b),1.6));const t=(u-a)/(b-a)*2-1;return d.H+3+(top0-5-d.H)*t*t};
    for(let u=0;u<d.L-3;u+=4)for(const s of[-1,1]){const p=P(u,s*(d.hw+.3),cab(u)),q=P(u+4,s*(d.hw+.3),cab(u+4)),g=at(p[0],p[2]);g.rod(p,q,.17,0x3f7462,.17,4);if(cab(u)>d.y(u)+1.5)g.rod(p,P(u,s*(d.hw+.3),d.y(u)+.6),.06,0x3f7462,.06,3)}}
  if(d.k==='arch'){const a=d.L*.2,b=d.L*.8,A=u=>d.H-7+30*(1-Math.pow((u-(a+b)/2)/((b-a)/2),2));for(let u=a;u<b-1;u+=4)for(const s of[-1,1]){const e=Math.min(b,u+4),p=P(u,s*(d.hw+.2),A(u)),q=P(e,s*(d.hw+.2),A(e)),g=at(p[0],p[2]);g.rod(p,q,.62,steel,.62,5);if(A(u)>d.H+1)g.rod(p,P(u,s*(d.hw+.2),d.H),.1,steel,.1,4)}for(let u=a+16;u<b-14;u+=8){const g=at(P(u,0,0)[0],P(u,0,0)[2]);if(A(u)>d.H+9)g.rod(P(u,-d.hw,A(u)),P(u,d.hw,A(u)),.24,steel,.24,4)}pier(a,2.4,0xcabfae,2.4);pier(b,2.4,0xcabfae,2.4)}
  if(d.k==='cable'){for(const u of[d.L*.36,d.L*.64]){const g=at(P(u,0,0)[0],P(u,0,0)[2]);pier(u,2.6,steel);for(const s of[-1,1]){g.rod(P(u,s*(d.hw+.6),d.H-1),P(u,s*.8,d.H+22),.6,steel,.3,5);for(let k=1;k<7;k++)for(const w of[-1,1])g.rod(P(u,s*.9,d.H+21-k*1.5),P(u+w*k*2.9,s*d.hw,d.y(u+w*k*2.9)+.5),.045,0xffffff,.045,3)}}}
  if(d.k==='burn'){for(const x of[-190,-176,-154]){const u=(x-d.a[0]);pier(u,3,0xcabfae,3)}for(const x of[-183,-147]){const p=[x,0,d.a[1]],g=at(p[0],p[2]);for(const s of[-1,1]){const z=d.a[1]+s*(d.hw+1.4);g.box(3,9,2.6,0xe3cfae,x,d.H+3.2,z);g.cyl(0,2.1,3,0xb5503f,x,d.H+9.2,z,0,0,4,.785)}}}
  if(d.k==='plain'){pier(d.L*.3,2.6,0xb9b0a6,1.8);pier(d.L*.68,2.6,0xb9b0a6,1.8)}
  if(d.k==='truss'){const g0=u=>at(P(u,0,0)[0],P(u,0,0)[2]),A=u=>{const t=Math.abs(u/d.L-.5)*2;return d.y(u)+5+9*Math.pow(Math.abs(Math.sin(u/d.L*Math.PI*2-1.57)),2)*(t<.92?1:0)};for(let u=12;u<d.L-14;u+=7)for(const s of[-1,1]){const h=s*(d.hw+.2),g=g0(u);g.rod(P(u,h,A(u)),P(u+7,h,A(u+7)),.26,steel,.26,4);g.rod(P(u,h,d.y(u)),P(u,h,A(u)),.17,steel,.17,4);g.rod(P(u,h,(u/7|0)%2?d.y(u):A(u)),P(u+7,h,(u/7|0)%2?A(u+7):d.y(u+7)),.15,steel,.15,4)}for(const u of[d.L*.28,d.L*.72])pier(u,3.2,0xcabfae,2.4)}
  if(top){burnTop=new THREE.Mesh(top.build(),farMat);scene.add(burnTop)}}
}
/* ---------- the skatepark ---------- */
export const RAILS=[];let export_skate;
{const g=new Geo(),S=.62,nx=Math.round((L.SK.x1-L.SK.x0)/S),nz=Math.round((L.SK.z1-L.SK.z0)/S),P=new Float32Array((nx+1)*(nz+1)*3),Nn=new Float32Array(P.length),C=new Float32Array(P.length),ix=[];let o=0;const cx=SKC.x,cz=SKC.z,Y=L.SK.y;
 const conc=rgb(0xd7cfc4),conc2=rgb(0xc2b8b0),deck=rgb(0xb5aaa4),bank=rgb(0xc9b9a2),pal=[0xe5574a,0xf2b134,0x3f9c95,0x355f8c,0xf4a6b0].map(rgb),c=new THREE.Color();
 for(let j=0;j<=nz;j++)for(let i=0;i<=nx;i++,o+=3){let u=(i/nx-.5)*(L.SK.x1-L.SK.x0),v=(j/nz-.5)*(L.SK.z1-L.SK.z0);
  /* pull the nearest points exactly onto each lip, so the edges are clean instead of jagged */
  const edgeOf=f=>{const d=f(u,v);if(Math.abs(d)>.42)return;const e=.05,gu=(f(u+e,v)-f(u-e,v))/(2*e),gv=(f(u,v+e)-f(u,v-e))/(2*e),l=gu*gu+gv*gv||1;u-=gu/l*(d-.004);v-=gv/l*(d-.004)};if(i&&j&&i<nx&&j<nz){if(wallH(u,v)>.4)edgeOf(lipD);edgeOf(bowlD)}
  const x=cx+u,z=cz+v,d=lipD(u,v),bd=bowlD(u,v),h=skateH(x,z),e=.22;P[o]=x;P[o+1]=h;P[o+2]=z;const a=skateH(x-e,z)-skateH(x+e,z),b=skateH(x,z-e)-skateH(x,z+e),l=Math.hypot(a,2*e,b);Nn[o]=a/l;Nn[o+1]=2*e/l;Nn[o+2]=b/l;
  c.copy(conc).lerp(conc2,sm(.45,.62,noise(x*.22,z*.22)));const H=wallH(u,v);
  if(d<=.02&&H>.1)c.copy(d>-3.1?deck:bank);
  else if(d>0&&d<4.6&&H>1.4){if(u<-LIPA+6)c.copy(pal[((Math.floor((v+30)/6)%5)+5)%5]);else if(v<-LIPB+6&&Math.abs(u+4)<12)c.copy(pal[[3,1,0,4,3,2][clamp(Math.floor((u+16)/4),0,5)]])}
  if(bd>.05){const r=Math.hypot(u-BOWL2.u,v-BOWL2.v),q=Math.atan2(v-BOWL2.v,u-BOWL2.u),petal=r/(2.9+2.4*Math.abs(Math.cos(q*2.5)));c.copy(r<1.5?pal[1]:petal<1?pal[0]:r%2.2<.8?pal[3]:pal[2])}
  {const q=Math.max(Math.abs(u+18)/1.3,Math.abs(v+7));if(q<5.7)c.copy(q<2.6?pal[4]:pal[2])}
  C[o]=c.r;C[o+1]=c.g;C[o+2]=c.b}
 for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){const a=j*(nx+1)+i;ix.push(a,a+nx+1,a+1,a+1,a+nx+1,a+nx+2)}
 const q=new THREE.BufferGeometry();q.setAttribute('position',new THREE.BufferAttribute(P,3));q.setAttribute('normal',new THREE.BufferAttribute(Nn,3));q.setAttribute('color',new THREE.BufferAttribute(C,3));q.setIndex(ix);q.computeBoundingSphere();const m=new THREE.Mesh(q,ink());scene.add(m);
 const cop=0xf4efe4;let pr=null;for(let k=0;k<=72;k++){const a=k/72*6.2832,e=bowlEdge(a),p=[cx+BOWL2.u+Math.cos(a)*e,Y+.05,cz+BOWL2.v+Math.sin(a)*e];if(pr)g.rod(pr,p,.10,cop,.10,5);pr=p}
 const rr=LIPR,pts=[];for(const[sx,sz,a0]of[[1,1,0],[-1,1,1.5708],[-1,-1,3.1416],[1,-1,4.7124]])for(let k=0;k<=8;k++){const a=a0+k/8*1.5708;pts.push([sx*(LIPA-rr)+Math.cos(a)*rr,sz*(LIPB-rr)+Math.sin(a)*rr])}pts.push(pts[0]);
 const fine=[];for(let i=1;i<pts.length;i++){const n=Math.max(1,Math.ceil(Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1])/1.2));for(let k=0;k<n;k++)fine.push([lerp(pts[i-1][0],pts[i][0],k/n),lerp(pts[i-1][1],pts[i][1],k/n)])}fine.push(fine[0]);
 for(let i=1;i<fine.length;i++){const a=fine[i-1],b=fine[i],h0=wallH(...a),h1=wallH(...b);if(h0>.5&&h1>.5)g.rod([cx+a[0],Y+h0+.04,cz+a[1]],[cx+b[0],Y+h1+.04,cz+b[1]],.11,cop,.11,5)}
 g.rod([cx+1,Y+2.54,cz-13],[cx+1,Y+2.54,cz-3],.11,cop,.11,5);RAILS.push([[cx+1,Y+2.6,cz-13],[cx+1,Y+2.6,cz-3]]);
 const rail=(a,b,h,col)=>{const A=[cx+a[0],Y+h,cz+a[1]],B=[cx+b[0],Y+h,cz+b[1]];g.rod(A,B,.08,col,.08,6);for(const p of[.08,.5,.92]){const X=lerp(A[0],B[0],p),Z=lerp(A[2],B[2],p);g.rod([X,skateH(X,Z),Z],[X,A[1],Z],.06,col,.06,5)}RAILS.push([A,B])};
 rail([-26,8.5],[-14,8.5],.85,0xf2b134);rail([-4,9],[-4,18],.9,0x3f9c95);rail([20,8],[27,8],.8,0xe5574a);
 g.box(9,.75,1.3,0xb8a99c,cx+20.5,Y+.37,cz+13.2);g.box(9.1,.12,.16,0xf4efe4,cx+20.5,Y+.72,cz+12.6);RAILS.push([[cx+16,Y+.82,cz+12.6],[cx+25,Y+.82,cz+12.6]]);block(cx+16,cx+25,cz+12.6,cz+13.8,Y+.5);
 const pc=[0xe5574a,0xf2b134,0x3f9c95,0x355f8c,0xf4a6b0,0xfbeee0];PILLARS.forEach(([u,v],k)=>{const x=cx+u,z=cz+v,H=15.6-Y;g.cyl(1.05,1.05,H,0xcfc6bb,x,Y+H/2,z,0,0,12);for(let i=0;i<5;i++)g.cyl(1.09,1.09,.95,pc[(k+i)%6],x,Y+2.2+i*1.02,z,0,0,12);for(let i=0;i<4;i++){const a=i*1.5708+k;g.ball(.42,pc[(k+3)%6],x+Math.cos(a)*.86,Y+4.3,z+Math.sin(a)*.86,1,1,1,8);g.ball(.2,0x2a2436,x+Math.cos(a)*1.14,Y+4.3,z+Math.sin(a)*1.14,1,1,1,6)}post(x,z,1.1,99)});
 for(const u of[-30,-10,10,31])g.box(1.8,1.6,17.5,0xbfb5aa,cx+u,15.2,-96);
 const sk=new THREE.Mesh(g.build(),ink());scene.add(sk);
 export_skate=[m,sk]}
export const skateMeshes=export_skate;
/* ---------- landmarks ---------- */
export const LIFT=[];export const spin=[];                                   /* things that turn: [mesh, axis, speed] */
export let beam;
{/* the domed viewpoint on Crown Point */
 {const x=47,z=-184,y=land(x,z)-.5,g=at(x,z),st=0xd9cbb0,cop=0x6fa58c;g.cyl(7,7.4,1.6,0xb9aa92,x,y+.8,z,0,0,16);g.cyl(4.6,4.8,5.4,st,x,y+4.2,z,0,0,8);for(let i=0;i<8;i++){const a=i*.7854+.39;g.box(1.7,3.4,.25,0x4f6f86,x+Math.cos(a)*4.42,y+4.4,z+Math.sin(a)*4.42,0,-a+1.5708);g.cyl(.4,.45,6.6,st,x+Math.cos(a+.3927)*4.7,y+4.6,z+Math.sin(a+.3927)*4.7,0,0,6)}g.cyl(4.9,4.9,.6,st,x,y+7.2,z,0,0,8);g.cyl(3.6,3.8,1.8,st,x,y+8.3,z,0,0,8);g.ball(3.8,cop,x,y+9.1,z,1,.86,1,16);g.cyl(.6,.8,1.2,cop,x,y+12.6,z,0,0,8);g.ball(.7,cop,x,y+13.3,z,1,.8,1,8);post(x,z,5,y+11);sign('CROWN POINT',x-8,z+6,.7)}
 /* footbridge between the tiers at Multnomah */
 {const x=132,z=FOOT.z;FOOT.y=26.2;const y=FOOT.y,g=at(x,z),c=0xe6dcc8,h=FOOT.L/2;g.box(FOOT.L,.5,2.8,c,x,y-.25,z);for(const s of[-1.3,1.3]){g.box(FOOT.L,.16,.16,c,x,y+1.1,z+s);for(let k=-13;k<=13;k++)g.box(.1,1.1,.1,c,x+k,y+.55,z+s)}for(let i=0;i<16;i++){const a=i/16*Math.PI,b=(i+1)/16*Math.PI;for(const s of[-1.05,1.05]){g.rod([x-Math.cos(a)*11.5,y-7+Math.sin(a)*6.3,z+s],[x-Math.cos(b)*11.5,y-7+Math.sin(b)*6.3,z+s],.4,c,.4,5);if(i%2)g.rod([x-Math.cos(a)*11.5,y-7+Math.sin(a)*6.3,z+s],[x-Math.cos(a)*11.5,y-.3,z+s],.16,c,.16,4)}}
  /* stone lodge at the bottom */
  house(114,-197,8,6,4.4,0x8d8078,{gable:3.4,roof:0x4f4650});sign('MULTNOMAH FALLS',122,-200.5,3.14)}
 /* the big timber lodge on Hood */
 {const x=250,z=107,y=land(x,z),g=at(x,z),wd=0x7a5340,sh=0x5c4038;house(x,z,9,9,6,wd,{gable:0,roof:sh,y});g.cyl(0,7.6,9.5,sh,x,y+11,z,0,0,6,.52);g.cyl(1,1.3,14,0x8d8078,x,y+10,z,0,0,6);for(const s of[-1,1]){house(x+s*11,z+1,13,7,5,wd,{gable:4.2,roof:sh,y});for(let k=0;k<3;k++){const a=x+s*(7+k*4);g.box(1.6,1.6,1,wd,a,y+7.2,z+4.2);g.cyl(0,1.5,1.4,0xf4f1ec,a,y+8.6,z+4.2,0,0,4,.785)}g.quad([x+s*11-7,y+5.3,z+4.95],[x+s*11+7,y+5.3,z+4.95],[x+s*11+7,y+7.6,z+2.9],[x+s*11-7,y+7.6,z+2.9],0xf4f1ec)}sign('MOUNT HOOD LODGE',x-9,z+10,3.3)}
 /* lighthouse */
 {const x=-389,z=-118,y=land(x,z)-.3,g=at(x,z);g.cyl(1.5,2.1,11,0xfaf4e8,x,y+5.5,z,0,0,14);g.cyl(2.1,2.1,.4,0x3a3444,x,y+11,z,0,0,14);g.cyl(1.2,1.2,1.8,0xffe49a,x,y+12.1,z,0,0,10);g.cyl(0,1.8,1.6,0xc8412f,x,y+13.8,z,0,0,14);house(x+7,z+2,5,6,3.4,0xfaf4e8,{gable:2.4,roof:0xc8412f});post(x,z,2.1,y+13);
  const b=new Geo();for(const s of[1,-1])b.quad([0,.2,0],[s*34,3.4,2.6],[s*34,-3,2.6],[0,-.2,0],0xfff0c0),b.quad([0,-.2,0],[s*34,-3,2.6],[s*34,3.4,2.6],[0,.2,0],0xfff0c0);beam=new THREE.Mesh(b.build(),new THREE.MeshBasicMaterial({color:0xfff0c0,transparent:true,opacity:.22,depthWrite:false,fog:false}));beam.position.set(x,y+12.1,z);beam.renderOrder=6;scene.add(beam);spin.push([beam,'y',.6])}
 /* wind farm on the golden hills */
 for(const[x,z]of[[418,-108],[440,-96],[464,-104],[486,-92],[500,-112],[474,-80]]){const y=land(x,z)-.5,g=at(x,z);g.cyl(.35,.7,20,0xf7f3ea,x,y+10,z,0,0,8);g.box(1,1,2.4,0xf7f3ea,x,y+20.3,z);post(x,z,.8,y+20);const b=new Geo();b.ball(.55,0xf7f3ea,0,0,0,1,1,1,8);for(let k=0;k<3;k++){const a=k*2.0944;b.quad([Math.cos(a+1.57)*.35,Math.sin(a+1.57)*.35,0],[Math.cos(a)*9,Math.sin(a)*9,.1],[Math.cos(a-.03)*9,Math.sin(a-.03)*9,.1],[Math.cos(a-1.57)*.35,Math.sin(a-1.57)*.35,0],0xf7f3ea);b.quad([Math.cos(a-1.57)*.35,Math.sin(a-1.57)*.35,0],[Math.cos(a-.03)*9,Math.sin(a-.03)*9,.1],[Math.cos(a)*9,Math.sin(a)*9,.1],[Math.cos(a+1.57)*.35,Math.sin(a+1.57)*.35,0],0xf7f3ea)}const m=new THREE.Mesh(b.build(),farMat);m.position.set(x,y+20.3,z+1.4);m.rotation.y=-.9;m.rotation.order='YXZ';scene.add(m);spin.push([m,'z',.9+x%7*.05])}
 {const b=new Geo();for(let k=0;k<4;k++){b.at(0,0,0,0,0,k*1.5708);b.box(.2,6.4,.2,0x6b4a3a,0,3.4,0);b.box(1.5,5,.08,0xf6ead2,.75,3.9,0);b.pop()}const m=new THREE.Mesh(b.build(),farMat);m.position.set(...MILL);scene.add(m);spin.push([m,'z',.5])}
 /* Monkey Rock: a face looking west off the pillar */
 {const[x,z]=[298,340],y=land(x,z),g=at(x,z),c=0xd98249,e=0xb85a37;g.geo(lump.rock[0],c,x,y+2,z,6.6,4.2,6.4);g.geo(lump.rock[1],c,x-4.4,y+1.2,z+.4,3.2,2.4,3);g.geo(lump.rock[0],e,x-3.6,y+4.2,z-.4,3.6,1.3,4);g.ball(.9,0x6a2f2a,x-6,y+2.6,z-1.6,.6,1,1,8);g.ball(.9,0x6a2f2a,x-6,y+2.6,z+2,.6,1,1,8)}
 /* ski lift: towers and cable; the chairs ride in life.js */
 LIFT.push([264,108],[272,90],[281,71],[289,52]);for(const p of LIFT){const y=land(...p);p.push(y+7.5);const g=at(p[0],p[1]);g.cyl(.22,.3,8,0x4f5a72,p[0],y+3.8,p[1],0,0,6);g.box(3.6,.3,.3,0x4f5a72,p[0],y+7.7,p[1],0,.5);post(p[0],p[1],.4,y+7)}for(let i=1;i<LIFT.length;i++)for(const s of[-1.5,1.5]){const a=LIFT[i-1],b=LIFT[i];at(a[0],a[1]).rod([a[0]+s,a[2],a[1]+s*.4],[b[0]+s,b[2],b[1]+s*.4],.05,0x4a4456,.05,3)}
 /* a painted lip along each quarter pipe of the RC ground */
for(const q of L.RCP.list)for(let u=0,i=0;u<q.L-.1;u+=2.6,i++){const e=Math.min(q.L,u+2.6),X=v=>q.a[0]+q.tx*v+q.nx*q.R,Z=v=>q.a[1]+q.tz*v+q.nz*q.R;at(X(u),Z(u)).rod([X(u),land(X(u),Z(u))+.06,Z(u)],[X(e),land(X(e),Z(e))+.06,Z(e)],.17,i%2?0xfbeee0:0xe5574a,.17,6)}
 /* the river dog park: fence, track arch, loop, tunnel, ball field, agility toys */
 {const T=(x,z)=>land(x,z),c=0xc79a63,RD=0xe5574a,TL=0x3f9c95,YL=0xf2b134,CR=0xfbeee0,step=4;
  for(let k=1;k<L.FENCE.length;k++){const[ax,az]=L.FENCE[k-1],[bx,bz]=L.FENCE[k],n=Math.round(Math.hypot(bx-ax,bz-az)/step);for(let i=0;i<n;i++){const x=lerp(ax,bx,i/n),z=lerp(az,bz,i/n),X=lerp(ax,bx,(i+1)/n),Z=lerp(az,bz,(i+1)/n);if(L.GATES.some(q=>Math.hypot((x+X)/2-q[0],(z+Z)/2-q[1])<4)||L.RCP.D((x+X)/2,(z+Z)/2)<0)continue;const y=T(x,z),Y=T(X,Z),g=at(x,z);if(y<.8)continue;g.box(.22,1.4,.22,c,x,y+.7,z);for(const h of[.5,1.1])g.rod([x,y+h,z],[X,Y+h,Z],.07,c,.07,4)}}
  /* start line and arch */
  {const x=-52,z=-152,y=T(x,z),g=at(x,z);for(const s of[-1,1]){g.cyl(.28,.34,5,RD,x,y+2.5,z+s*4.6,0,0,8);g.ball(.42,YL,x,y+5.2,z+s*4.6);post(x,z+s*4.6,.4,y+5)}for(let i=0;i<10;i++)for(let j=0;j<2;j++){g.box(.3,.62,.96,(i+j)%2?0x2a2630:CR,x,y+4.2+j*.62,z-4.3+i*.955);g.box(.8,.04,.7,(i+j)%2?0x2a2630:CR,x-.4+j*.8,Math.max(T(x-.4+j*.8,z-3.15+i*.7),y-.1)+.05,z-3.15+i*.7)}}
  /* tyre stacks on the outside of the corners */
  for(const[x,z]of[[-109,-158],[-110,-163],[-110,-200],[-105,-209],[8,-203],[7.6,-172],[2,-166.4]]){const y=T(x,z),g=at(x,z);for(let i=0;i<3;i++)g.torus(.62,.26,i===1?CR:0x2f2a33,x,y+.3+i*.5,z,1.5708,0,0,6.2832,12,6)}
  /* the loop */
  {const{x,z,R,s}=L.LOOP,y=T(x,z)+.08,g=at(x,z),n=36,q=(a,o)=>{const t=a/6.2832;return[x+s*(1-2*t)+o,y+R*(1-Math.cos(a)),z-R*Math.sin(a)]};for(let i=0;i<n;i++){const a=i/n*6.2832,b=(i+1)/n*6.2832,C=i%6<3?0xf08a3c:CR,p=[q(a,-1.45),q(a,1.45),q(b,1.45),q(b,-1.45)],N=[0,Math.cos((a+b)/2),Math.sin((a+b)/2)];g.quad(p[0],p[1],p[2],p[3],C,N);g.quad(p[3],p[2],p[1],p[0],0xc46a2a,N.map(v=>-v));for(const o of[-1.5,1.5])g.rod(q(a,o),q(b,o),.13,TL,.13,5)}
   for(const o of[-1,1]){const X=x+o*4.6;g.rod([X,y-.2,z-3],[x+o*.3,y+R*2+.3,z],.16,TL,.12,6);g.rod([X,y-.2,z+3],[x+o*.3,y+R*2+.3,z],.16,TL,.12,6);post(X,z-3,.2,y+3);post(X,z+3,.2,y+3)}
   for(const o of[-1,1])for(let i=0;i<4;i++){const X=x+o*s,Z=z+o*(5+i*2.4);g.quad([X-.7,y+.0,Z+o*.7],[X+.7,y,Z+o*.7],[X,y,Z-o*.5],[X,y,Z-o*.5],YL,[0,1,0]);g.quad([X,y,Z-o*.5],[X,y,Z-o*.5],[X+.7,y,Z+o*.7],[X-.7,y,Z+o*.7],YL,[0,1,0])}}
  /* a striped tunnel */
  for(let i=0;i<9;i++){const x=-89+i*2.2,z=-160,y=T(x,z),g=at(x,z);g.torus(2.2,.30,[RD,CR,TL][i%3],x,y,z,0,1.5708,0,3.1416,16,6)}
  /* ball field */
  {const F=L.FIELD,g=at(F.x,F.z),w=0xf6f2e4,ln=(ax,az,bx,bz)=>{const n=Math.ceil(Math.hypot(bx-ax,bz-az)/2.6);for(let i=0;i<n;i++){const a=[lerp(ax,bx,i/n),lerp(az,bz,i/n)],b=[lerp(ax,bx,(i+1)/n),lerp(az,bz,(i+1)/n)];g.rod([a[0],T(...a)+.03,a[1]],[b[0],T(...b)+.03,b[1]],.09,w,.09,4)}};
   ln(F.x0,F.z0,F.x1,F.z0);ln(F.x0,F.z1,F.x1,F.z1);ln(F.x0,F.z0,F.x0,F.z1);ln(F.x1,F.z0,F.x1,F.z1);ln(F.x,F.z0,F.x,F.z1);for(let i=0;i<14;i++){const a=i/14*6.2832,b=(i+1)/14*6.2832;ln(F.x+Math.cos(a)*4,F.z+Math.sin(a)*4,F.x+Math.cos(b)*4,F.z+Math.sin(b)*4)}
   for(const[x,o,C]of[[F.x0,-1,RD],[F.x1,1,TL]]){const y=T(x,F.z);for(const s of[-1,1]){g.cyl(.16,.16,3.4,C,x,y+1.7,F.z+s*4,0,0,8);g.rod([x,y+3.4,F.z+s*4],[x+o*2,y+.1,F.z+s*4],.08,C,.08,5);post(x,F.z+s*4,.25,y+3.4)}g.rod([x,y+3.4,F.z-4],[x,y+3.4,F.z+4],.16,C,.16,8);for(let i=0;i<=8;i++)g.rod([x+o*.06,y+3.3,F.z-4+i],[x+o*2,y+.1,F.z-4+i],.03,CR,.03,4);for(let i=1;i<4;i++)g.rod([x+o*i*.5,y+3.4-i*.82,F.z-4],[x+o*i*.5,y+3.4-i*.82,F.z+4],.03,CR,.03,4)}}
  /* hoops over the jumps */
  L.HOOPS.forEach(([x,z,yaw],i)=>{const kk=L.KICKS.reduce((b,k)=>Math.hypot(k[0]-x,k[1]-z)<Math.hypot(b[0]-x,b[1]-z)?k:b),y=T(kk[0],kk[1])+kk[4]+1.7,g=at(x,z),C=[RD,YL,TL][i%3];L.HOOPS[i][3]=y;g.torus(2.1,.2,C,x,y,z,0,yaw,0,6.2832,22,7);const dx=yaw?0:1.9,dz=yaw?1.9:0;for(const s of[-1,1])g.rod([x+dx*s*1.15,T(x+dx*s,z+dz*s)-.3,z+dz*s*1.15],[x+dx*s*1.15,y,z+dz*s*1.15],.12,c,.10,6)});
  for(const[x,z]of L.HYDRANTS){const y=T(x,z),g=at(x,z);g.cyl(.3,.34,.8,RD,x,y+.4,z,0,0,8);g.ball(.3,RD,x,y+.82,z);g.box(.9,.2,.2,YL,x,y+.55,z);g.box(.2,.2,.7,YL,x,y+.55,z)}
  /* weave poles, seesaw, bench, parasols */
  for(let k=0;k<8;k++){const x=-34+k*1.8,z=-171.4;at(x,z).cyl(.07,.07,1.4,k%2?RD:CR,x,T(x,z)+.7,z,0,0,5)}
  {const g=at(-44,-169);g.box(4,.15,1.2,RD,-46,T(-46,-170)+.8,-170,.0,.3,.24);g.cyl(.3,.4,.9,0x8a6245,-46,T(-46,-170)+.4,-170,0,0,6)}
  for(const[x,z,C]of[[-3,-172,RD],[-29,-158.6,TL],[-54,-158.6,YL],[-99,-170,RD]]){const y=T(x,z),g=at(x,z);g.box(2.6,.12,.7,0xb98a5a,x,y+.6,z);for(const s of[-1,1])g.box(.2,.6,.6,0x7a5a42,x+s,y+.3,z);g.cyl(.05,.05,2.8,0x8a6245,x,y+1.4,z-.7,0,0,5);g.cyl(0,1.9,.7,C,x,y+2.9,z-.7,0,0,8)}
  /* a flag on the hill */
  {const{x,z}=L.MOUND,y=T(x,z),g=at(x,z);g.cyl(.07,.09,5,CR,x,y+2.5,z,0,0,6);g.quad([x,y+4.9,z],[x+2,y+4.3,z],[x,y+3.7,z],[x,y+3.7,z],RD);g.quad([x,y+3.7,z],[x,y+3.7,z],[x+2,y+4.3,z],[x,y+4.9,z],RD)}
  sign('RIVER DOG PARK',-33,-144.6,0);sign('RC TRACK',-56,-157.6,1.2)}
 /* kickers */
 for(const k of L.KICKS){const g=at(k[0],k[1]),c={wood:0xc79a63,dirt:0xb98552,snow:0xf2f5fa,sand:0xe3cb98}[k[6]],c2={wood:0x9a7248,dirt:0x96683f,snow:0xc9d8ee,sand:0xc7ab78}[k[6]],fx=-Math.sin(k[2]),fz=-Math.cos(k[2]),n=8,P=(t,v,y)=>{const x=k[0]+fx*(t-1)*k[3]+fz*v*k[5],z=k[1]+fz*(t-1)*k[3]-fx*v*k[5];return[x,(y===undefined?land(x,z)+k[4]*Math.pow(t,1.55)+(k[6]==='snow'?.42:.10):land(x,z)-.8),z]};
  for(let i=0;i<n;i++){const a=i/n,b=(i+1)/n;for(let q=-1;q<1;q+=.25)g.quad(P(b,q),P(b,q+.25),P(a,q+.25),P(a,q),k[6]==='wood'&&i%2?0xb98a55:c,[-fx*.3,1,-fz*.3]);for(const s of[-1,1]){const l=P(a,s),m=P(b,s),q=P(a,s,0),r=P(b,s,0);g.quad(q,r,m,l,c2);g.quad(l,m,r,q,c2)}}const a=P(1,-1),b=P(1,1);const A=P(1,-1,0),B=P(1,1,0);g.quad(a,b,B,A,c2);g.quad(A,B,b,a,c2)}
 sign('POST CANYON',338,-177,.6);sign('PUNCH BOWL',255,-181,2.6);sign('SMITH ROCK',256,252,-1);sign('HOOD RIVER',324,-188,1.7);sign('BURNSIDE',-74,-73.8,0);sign('TULIPS',-84,126,1.6);sign('THE COAST',-344,12,-2)
 /* tents under the wall */
 for(const[x,z,c]of[[256,276,0x3f9c95],[252,270,0xe5574a],[258,316,0xf2b134]]){const y=land(x,z);at(x,z).cyl(0,2.1,2,c,x,y+1,z,0,0,4,.6)}
 /* launch beach: racks of boards and kites laid out */
 for(let i=0;i<7;i++){const x=356+i*2.4,z=-201.5,y=land(x,z),c=[0xe5574a,0xf2b134,0x3f9c95,0x355f8c][i%4];at(x,z).box(.5,1.8,.1,c,x,y+.9,z,-.25);}
}

/* ---------- waterfalls ---------- */
export const FALLS=[{n:'Multnomah',x:132,w:4.2,z:-146},{n:'Latourell',x:76,w:3,z:-158},{n:'Horsetail',x:188,w:3,z:-158},{n:'Bridal Veil',x:104,w:2,z:-156},{n:'Oneonta',x:220,w:2.2,z:-156},{n:'Punch Bowl',x:250,w:5,z:-106},{n:'Willamette',x:-165,w:33,z:72}];
{const P=[],Uv=[],Le=[],As=[],ix=[];for(const f of FALLS){if(f.n==='Willamette')continue;const path=[];let z=f.z,y=0,vy=0,air=false,len=0;const flo=q=>{const w=waterY(f.x,q);return w!==null?w+.12:land(f.x,q)+.3};y=flo(z);let px=z,py=y;path.push([z,y,0]);
  for(let i=0;i<900;i++){if(!air){const n=z-.3,h=flo(n);if((y-h)/.3>1.35){air=true;vy=-1;z=n}else{z=n;y=h}}else{vy-=20*.035;z-=2.4*.035;y+=vy*.035;const h=flo(z);if(y<=h){y=h;air=false}}
   if(Math.hypot(z-px,y-py)>.9){len+=Math.hypot(z-px,y-py);path.push([z,y,len]);px=z;py=y}
   if(!air&&waterY(f.x,z)!==null&&y<(f.n==='Willamette'?1:9)&&len>5){path.push([z-.8,y,len+1]);f.end=[f.x,y,z];break}if(!air&&y<5&&z<f.z-30&&f.n!=='Willamette'&&f.n!=='Punch Bowl'){f.end=[f.x,y,z];break}}
  f.top=path[0][1];f.end=f.end||[f.x,y,z];const b=P.length/3,T=path[path.length-1][2];path.forEach(([z,y,l],i)=>{const w=f.w*.5*(1+.35*l/T);for(let k=0;k<=4;k++){const q=k/4-.5;P.push(f.x+q*2*w,y,z-.5*(1-4*q*q));Uv.push(k/4,l/T);Le.push(T);As.push(1,0,1)}if(i)for(let k=0;k<4;k++){const a=b+i*5+k;ix.push(a-5,a,a-4,a-4,a,a+1)}})}
 /* Willamette Falls: the whole river steps over a broken basalt ledge in four white sheets */
 {const f=FALLS[FALLS.length-1],cx=f.x=L.WIL.x(62),n1=(u,k)=>noise(u*7+k,k*3.1)-.5,sheets=[[-19,-9.6],[-8.6,1.2],[2.4,10.4],[11.2,19]];f.top=11.2;f.end=[cx,.25,57.5];
  sheets.forEach(([a,b],q)=>{const nu=Math.round((b-a)/1.1);for(let i=0;i<=nu;i++){const e=i/nu,u=lerp(a,b,e),bow=-1.6*Math.cos(u/19*1.5),w=n1(u,q),led=5.6+w*3,z0=62.9+bow*.35+w;
    const path=[[67.4,11.12,1],[z0+1.2,11.14,1],[z0+.2,11.02,1],[z0-.5,10.2,1],[z0-1.0,8.6,1],[z0-1.35,led+.5,1],[z0-1.9,led,1],[z0-2.9,led-.35,1],[z0-3.5,led-1.5,1],[z0-3.95,led*.4,1],[z0-4.3,.55,1],[z0-5.2,.42,1],[z0-7.5,.40,.72],[z0-11-w*4,.38,0]],T=20;let l=0;
    path.forEach(([z,y,al],j)=>{if(j)l+=Math.hypot(z-path[j-1][0],y-path[j-1][1]);const fan=j>10?1+(j-10)*.05:1;P.push(cx+u*fan,y,z);Uv.push(j>10?.5+(e-.5)*.7:e,Math.min(1,l/T));Le.push(T);As.push((b-a)/4.4,q*1.7,al)});
    if(i)for(let j=1;j<path.length;j++){const m=path.length,c=P.length/3-m+j,d=c-m;ix.push(d-1,c-1,d,d,c-1,c)}}});
  /* the ledge itself */
  const R=rng(31),g=at(cx,60);for(let u=-20;u<=20;u+=1.9){const w=n1(u,1);g.geo(lump.rock[(u*10&1)],0x4f4a55,cx+u,2.0+w,61.2+w-.5*Math.cos(u/19*1.5),1.9+R()*.5,3.3+w*2,1.5+R()*.4,0,R()*3)}
  for(const[u,h]of[[-9.1,11.6],[1.8,12.3],[10.8,11.4],[-19.6,11.5],[19.8,11.8]]){g.geo(lump.rock[0],0x6a6068,cx+u,h*.45,61.3,1.5,h*.56,2.1,0,u);g.geo(lump.rock[1],0x7da046,cx+u,h-.4,62,1.2,.7,1.7,0,u)}
  for(const[u,z,k]of[[-13,53.5,1.3],[5.4,54.5,1.6],[8,52,.9],[-4,52.4,.8]]){g.geo(lump.rock[1],0x5d5560,cx+u,.2,z,k*1.4,k,k*1.2,0,u);post(cx+u,z,k*1.2,k+.4)}
  sign('WILLAMETTE FALLS',cx+24,56,-2.4)}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(Uv,2));g.setAttribute('len',new THREE.Float32BufferAttribute(Le,1));g.setAttribute('aS',new THREE.Float32BufferAttribute(As,3));g.setIndex(ix);const m=new THREE.Mesh(g,fallMat());m.renderOrder=5;m.frustumCulled=false;scene.add(m)}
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
 {const[x,y,z]=neonRose,g=at(x,z);const n=new Geo();for(let r=0;r<3;r++)for(let k=0;k<6;k++){const a=k*1.047+r*.5;n.torus(.42+.0*r,.07,[0xff5a6e,0xff8a7a,0xffb39a][r],x+.1,y+Math.sin(a)*(1.15-r*.45),z+Math.cos(a)*(1.15-r*.45),0,1.5708,0,6.28,8,4)}n.rod([x,y-1.4,z],[x,y-2.8,z],.09,0x7fffb0,.09,5);const m=new THREE.Mesh(n.build(),ink({glow:1}));scene.add(m)}
 const t=new THREE.CanvasTexture(cv);t.colorSpace=THREE.NoColorSpace;t.anisotropy=4;t.flipY=false;const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(Uv,2));g.setIndex(ix);
 const m=new THREE.Mesh(g,new THREE.ShaderMaterial({uniforms:{...U,uS:{value:t}},vertexShader:'varying vec2 vU;varying vec3 vW;void main(){vU=uv;vW=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}',fragmentShader:GLSL+'uniform sampler2D uS;varying vec2 vU;varying vec3 vW;void main(){gl_FragColor=vec4(mist(texture2D(uS,vU).rgb,vW),1.);}'}));m.frustumCulled=false;scene.add(m)}
{const b=winGeo.build(),m=new THREE.Mesh(b,winMat);scene.add(m)}
for(const[t,g]of stillGeo){if(!g.p.length)continue;t.still=new THREE.Mesh(g.build(),farMat);t.still.matrixAutoUpdate=false;scene.add(t.still)}
export const stillTris=[...stillGeo.values()].reduce((a,g)=>a+g.tris,0);
/* tops no bike could reach: walk there */
export const topAt=tops({H:Hh,W,NX,NZ,X0,Z0,CELL,seeds:[...L.ROADS.map(r=>r.p),...L.TRAILS.map(r=>r.p),...L.DECKS.map(d=>[d.a,d.b])],keep:(x,z)=>L.inSkate(x,z,2)});
