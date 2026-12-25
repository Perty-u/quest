/* The land, the water, the forests and everything built on them */
import{GLSL,THREE,U,Geo,Rig,ink,landMat,waterMat,sky,waveAt,rgb,fallMat,mirrorMat}from'./engine.js';
import*as L from'./layout.js';import{tops,bounds}from'../../shared/ground.js';
const{X0,Z0,CELL,NX,NZ,X1,Z1,TX,TZ,TCX,TCZ,clamp,lerp,sm,noise,fbm,rng}=L;const WOODc=0xb98a5a;
const W=NX+1;
export const scene=new THREE.Scene();
const buf=await(await fetch(new URL('world.bin',import.meta.url))).arrayBuffer();
const jl=new DataView(buf).getUint32(0,true),meta=JSON.parse(new TextDecoder().decode(new Uint8Array(buf,4,jl)));
let off=4+jl;const N=W*(NZ+1),hs=new Int16Array(buf.slice(off,off+=N*2)),tot=meta.kinds.reduce((a,k)=>a+k[1],0),
 items=new Int16Array(buf.slice(off,off+=tot*10)),cols=new Uint8Array(buf,off,N*3),typs=new Uint8Array(buf,off+N*3,N),lakes=new Uint8Array(buf,off+N*4,N);
const HhX=0;const Hh=new Float32Array(N);for(let i=0;i<N;i++)Hh[i]=hs[i]/100;
/* ---------- heights ---------- */
/* the water carries on past the edge of the map */
export const area=bounds([L.X0+14,L.Z0+10,L.X1-10,L.Z1-10,L.X0,L.Z0,L.X1,L.Z1],[[300,-850,1150,-370],[500,-850,1150,150],[-700,-1100,330,L.Z0+40]]);
export function land(x,z){if(area.sea(x,z))return -8;const u=clamp((x-X0)/CELL,0,NX-.001),v=clamp((z-Z0)/CELL,0,NZ-.001),i=u|0,j=v|0,f=u-i,g=v-j,a=j*W+i;return f+g<1?Hh[a]+(Hh[a+1]-Hh[a])*f+(Hh[a+W]-Hh[a])*g:Hh[a+W+1]+(Hh[a+W]-Hh[a+W+1])*(1-f)+(Hh[a+1]-Hh[a+W+1])*(1-g)}
export const colorAt=(x,z)=>{const k=(Math.round(clamp((x-X0)/CELL,0,NX))+W*Math.round(clamp((z-Z0)/CELL,0,NZ)))*3;return[cols[k],cols[k+1],cols[k+2]]};
export const kindAt=(x,z)=>typs[Math.round(clamp((x-X0)/CELL,0,NX))+W*Math.round(clamp((z-Z0)/CELL,0,NZ))];
/* the stadium bowl, the stages and the chrome hot dog, worked out exactly */
const ST=L.STAD,SG_=L.STAGE;
const star6=(u,v,r)=>{const a=Math.atan2(v,u),k=((a/1.0472)%1+1)%1,t=Math.abs(k-.5)*2;return Math.hypot(u,v)<r*lerp(.56,1,Math.pow(t,1.25))};
function stageH(x,z){const u=x-SG_.x;if(Math.abs(u)<12&&z>SG_.main[0]&&z<SG_.main[1])return SG_.y+.3;if(Math.abs(u)<1.6&&z>=SG_.main[1]&&z<SG_.z)return SG_.y;return star6(u,z-SG_.z,5.6)?SG_.y:-99}
const DG=L.LADLE,DGL=9.5;
export function dogH(x,z){const u=x-DG.x,v=z-DG.z;if(Math.abs(u)>3||Math.abs(v)>DGL)return-99;const a=Math.abs(u)/2.75,t=Math.abs(v)/DGL;return CY+4.5*Math.sqrt(Math.max(0,1-Math.pow(a,2.3)))*Math.pow(Math.max(0,1-Math.pow(t,2.1)),.72)}
const CY=L.CITYY;
export const skD=()=>1;
/* kickers */
const kickCells=new Map();for(const k of L.KICKS){const y=land(k[0]+Math.sin(k[2])*k[3],k[1]+Math.cos(k[2])*k[3]);k.y=k[6]==='pier'?1.2:y;k.two=L.twoWay(k);k.nat=L.natural(k);for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){const c=((k[0]/16|0)+i)+','+((k[1]/16|0)+j);(kickCells.get(c)||kickCells.set(c,[]).get(c)).push(k)}}
function kickH(x,z){const l=kickCells.get((x/16|0)+','+(z/16|0));if(!l)return-99;let h=-99;for(const k of l){if(k.nat){const q=L.moundH(k,x,z);if(q>.02)h=Math.max(h,land(x,z)+q);continue}const fx=-Math.sin(k[2]),fz=-Math.cos(k[2]),v=(x-k[0])*fz-(z-k[1])*fx;let u=(x-k[0])*fx+(z-k[1])*fz;if(Math.abs(v)>k[5])continue;if(k.two)u=-Math.abs(u);if(u>0||u<-k[3])continue;const t=u/k[3]+1;h=Math.max(h,(k[6]==='pier'?k.y:land(x,z))+k[4]*Math.pow(t,1.55)+.10)}return h}
/* cars you can drive up on, until they give */
function wreckH(x,z,y0){let y=y0;const g=land(x,z);for(const c of L.WRECKS){const dx=x-c.x,dz=z-c.z;if(Math.abs(dx)>6.4||Math.abs(dz)>6.4)continue;const s=Math.sin(c.yaw),k=Math.cos(c.yaw),a=Math.abs(s*dx+k*dz),b=Math.abs(k*dx-s*dz),e=clamp(Math.min(c.hl+1-a,c.hw+1-b),0,1);if(e>0)y=Math.max(y,g+c.h*c.s*e)}return y}
export function crush(x,z,r){let n=0;for(const c of L.WRECKS){if(c.to<1)continue;const dx=x-c.x,dz=z-c.z,s=Math.sin(c.yaw),k=Math.cos(c.yaw);if(Math.abs(s*dx+k*dz)<c.hl+r&&Math.abs(k*dx-s*dz)<c.hw+r*.6){c.to=c.bus?.34:.40;n++}}return n}
export const ground=(x,z)=>{const s=x>44&&x<112&&z>168&&z<262?L.stadH(x,z):null;if(s!==null)return Math.max(s,stageH(x,z));if(x>84&&z<-240&&x<222){const b=L.bpH(x,z);if(b!==null)return b;if(z<-390){const q=L.gbH(x,z);if(q!==null)return q}}let h=land(x,z);if(x<-440&&z<64&&L.inR(L.MDOCK,x,z,.1))h=Math.max(h,L.MDOCK.y);const k=kickH(x,z);if(x>117&&x<138&&z>-115&&z<-69)h=Math.max(h,L.concH(x,z));let y=k>h?k:h;if(x>68&&x<80&&z>50&&z<74)y=Math.max(y,dogH(x,z));if(x<-340&&z>228&&z<340&&L.inArena(x,z))y=Math.max(y,wreckH(x,z,y));return y};
/* bridges */
for(const d of L.DECKS){d.L=Math.hypot(d.b[0]-d.a[0],d.b[1]-d.a[1]);d.ya=L.CITYY;d.ye=d.k==='ramp'?L.TY:L.CITYY;
 d.y=d.k==='ramp'?u=>lerp(d.ya,d.ye,sm(-.02,1.02,u/d.L)*.5+clamp(u/d.L,0,1)*.5):u=>d.ya+(d.H-d.ya)*Math.min(sm(0,d.ramp,u),sm(0,d.ramp,d.L-u));d.yaw=Math.atan2(-(d.b[0]-d.a[0]),-(d.b[1]-d.a[1]))}
export const FOOT={y:0};
/* the corn cob spiral: which turn are you on */
export function helix(x,z,y){for(const[a,b]of L.COBS){const r=Math.hypot(x-a,z-b);if(r<L.COB.r0-.4||r>L.COB.r1)continue;let t=Math.atan2(z-b,x-a)/6.28319+.25;if(t<0)t+=1;let best=null;for(let k=0;t+k<L.COB.n;k++){const h=CY+(t+k)*L.COB.P;if(y>h-1.5)best={h,a,b,r,t:t+k}}return best}return null}
/* things that carry you: train cars and boats */
export const carts=[];
export function deckAt(x,z,y){let best=null;const up=h=>{if(best===null||h>best)best=h};
 for(const d of L.DECKS){const[u,v]=L.deckU(d,x,z);if(u<0||u>d.L||Math.abs(v)>L.deckHw(d,u))continue;const h=d.y(u);if(y===undefined||y>h-1.4)up(h)}
 {const h=L.hotrH(x,z);if(h!==null&&(y===undefined||y>h-1.5))up(h)}
 if(y===undefined)return best;
 if(y>L.TY-1.4&&L.trackD(x,z)<1.75)up(L.TY);
 if(z<-12&&z>-36&&x>-18&&x<23){const h=helix(x,z,y);if(h)up(h.h)}
 for(const c of carts){const dx=x-c.x,dz=z-c.z;if(dx*dx+dz*dz>c.r*c.r)continue;const s=Math.sin(c.yaw),k=Math.cos(c.yaw),u=-s*dx-k*dz,v=k*dx-s*dz;if(Math.abs(u)<c.hl&&Math.abs(v)<c.hw&&y>c.top-1.4)up(c.top)}
 const l=solids.get(skey(Math.floor(x/SG)+500,Math.floor(z/SG)+500));if(l)for(const o of l)if(o.roof&&y>o.roof-1.4&&(o.b?x>o.x0&&x<o.x1&&z>o.z0&&z<o.z1:Math.hypot(x-o.x,z-o.z)<o.r))up(o.roof);
 return best}
export function cartAt(x,z,y){for(const c of carts){const dx=x-c.x,dz=z-c.z;if(dx*dx+dz*dz>c.r*c.r)continue;const s=Math.sin(c.yaw),k=Math.cos(c.yaw),u=-s*dx-k*dz,v=k*dx-s*dz;if(Math.abs(u)<c.hl&&Math.abs(v)<c.hw&&Math.abs(y-c.top)<.7)return c}return null}
export function floorAt(x,z,y){const g=ground(x,z),d=deckAt(x,z,y);return d!==null&&d>g?d:g}
/* water level here, or null */
export function waterY(x,z){const i=Math.round(clamp((x-X0)/CELL,0,NX))+W*Math.round(clamp((z-Z0)/CELL,0,NZ)),l=lakes[i]/10;if(l>0)return land(x,z)<l?l:null;return land(x,z)<0?0:null}
export const waveNow=(x,z,t)=>{const d=-land(x,z);return waveAt(x,z,t)*sm(0,3,d)};
/* floating ramps */
export function rampH(x,z){let best=null;for(const k of L.WRAMPS){if(Math.abs(x-k[0])>20||Math.abs(z-k[1])>20)continue;const a=-Math.sin(k[2]),b=-Math.cos(k[2]),u=(x-k[0])*a+(z-k[1])*b,v=(x-k[0])*b-(z-k[1])*a,w=Math.abs(u);if(w>k[3]||Math.abs(v)>k[5])continue;const t=1-w/k[3],h=k[4]*Math.pow(t,1.5),side=u<0?1:-1;if(best===null||h>best.h)best={h,k,t,side,slope:k[4]*1.5*Math.pow(t,.5)/k[3],fx:a*side,fz:b*side}}return best}
export const slopeAt=(x,z)=>Math.hypot(ground(x+1.3,z)-ground(x-1.3,z),ground(x,z+1.3)-ground(x,z-1.3))/2.6;
/* solid things: round ones and boxes, in a grid */
const solids=new Map(),SG=12,skey=(i,j)=>i*4096+j;
function addSolid(o,x0,x1,z0,z1){for(let i=Math.floor(x0/SG);i<=Math.floor(x1/SG);i++)for(let j=Math.floor(z0/SG);j<=Math.floor(z1/SG);j++){const k=skey(i+500,j+500);(solids.get(k)||solids.set(k,[]).get(k)).push(o)}}
export const post=(x,z,r,top,o)=>addSolid({x,z,r,top,bot:-99,...o},x-r-2,x+r+2,z-r-2,z+r+2);
export const blocks=[];
export const block=(x0,x1,z0,z1,top,roof)=>{blocks.push([x0,x1,z0,z1,top].map(v=>+v.toFixed(1)));addSolid({x0,x1,z0,z1,top:roof?roof-.9:top,bot:-99,roof,b:1},x0-2,x1+2,z0-2,z1+2)};
export function bump(x,z,r,y){const l=solids.get(skey(Math.floor(x/SG)+500,Math.floor(z/SG)+500));let hit=null;if(l)for(const o of l){if(y>o.top||y<o.bot)continue;if(o.b){const cx=clamp(x,o.x0,o.x1),cz=clamp(z,o.z0,o.z1);let dx=x-cx,dz=z-cz,d=Math.hypot(dx,dz);if(d>=r)continue;if(d<1e-4){const a=[x-o.x0,o.x1-x,z-o.z0,o.z1-z],m=a.indexOf(Math.min(...a));if(m===0)x=o.x0-r;else if(m===1)x=o.x1+r;else if(m===2)z=o.z0-r;else z=o.z1+r;hit=[m===0?-1:m===1?1:0,m===2?-1:m===3?1:0]}else{x=cx+dx/d*r;z=cz+dz/d*r;hit=[dx/d,dz/d]}}
  else{const dx=x-o.x,dz=z-o.z,d=Math.hypot(dx,dz);if(d<o.r+r&&d>1e-4){x=o.x+dx/d*(o.r+r);z=o.z+dz/d*(o.r+r);hit=[dx/d,dz/d]}}}return[x,z,hit]}

/* is this point inside something solid (for the camera) */
export function inside(x,y,z){if(ground(x,z)>y-.4)return true;const l=solids.get(skey(Math.floor(x/SG)+500,Math.floor(z/SG)+500));if(l)for(const o of l){if(y>o.top+.5||y<o.bot)continue;if(o.b){if(o.x1-o.x0>2.5&&x>o.x0-.5&&x<o.x1+.5&&z>o.z0-.5&&z<o.z1+.5)return true}else if(o.r>2&&Math.hypot(x-o.x,z-o.z)<o.r+.4)return true}return false}
/* is something really standing between these two points: hills, walls, bridge decks, the L, or the leaves of a tree */
const solidAt=(x,y,z)=>{if(ground(x,z)>y)return true;for(const d of L.DECKS){const[u,v]=L.deckU(d,x,z);if(u>0&&u<d.L&&Math.abs(v)<d.hw+.3){const h=d.y(u);if(y<h+.1&&y>h-1.3)return true}}if(y<L.TY+.1&&y>L.TY-1.3&&L.trackD(x,z)<2.1)return true;
 const l=solids.get(skey(Math.floor(x/SG)+500,Math.floor(z/SG)+500));if(l)for(const o of l){if(y>o.top||y<o.bot)continue;if(o.b?x>o.x0&&x<o.x1&&z>o.z0&&z<o.z1:o.r>.6&&Math.hypot(x-o.x,z-o.z)<o.r)return true}return false};
const LEAF={oak:[5,2.7],maple:[5,2.7],street:[4.4,1.9],birch:[6.4,1.9],fir:[5,1.9],spruce:[4,1.8],pine:[9.4,2.6]};
export function hides(ax,ay,az,bx,by,bz,trees=true){const D=Math.hypot(bx-ax,by-ay,bz-az),n=Math.min(60,Math.ceil(D/.7)),e=1-1.1/D;for(let i=1;i<n;i++){const t=i/n;if(t>e)break;if(solidAt(ax+(bx-ax)*t,ay+(by-ay)*t,az+(bz-az)*t))return true}
 if(trees)for(const T of new Set([0,.33,.66,1].map(t=>tileOf(ax+(bx-ax)*t,az+(bz-az)*t))))for(const p of T.props){const l=LEAF[kinds[p.k].name];if(!l)continue;const cx=p.x-ax,cy=p.y+l[0]*p.s-ay,cz=p.z-az,t=(cx*(bx-ax)+cy*(by-ay)+cz*(bz-az))/(D*D);if(t<.03||t>.95)continue;if(Math.hypot(cx-(bx-ax)*t,cy-(by-ay)*t,cz-(bz-az)*t)<l[1]*p.s*.9)return true}
 return false}
export const slab=(x,y,z)=>{for(const d of L.DECKS){const[u,v]=L.deckU(d,x,z);if(u>0&&u<d.L&&Math.abs(v)<d.hw+.8){const h=d.y(u);if(y<h+.5&&y>h-1.8)return true}}return y<L.TY+.5&&y>L.TY-1.8&&L.trackD(x,z)<2.6};
/* ---------- textures from the bake ---------- */
await new Promise((ok,no)=>new THREE.TextureLoader().load(new URL('map.png',import.meta.url).href,t=>{t.flipY=false;t.colorSpace=THREE.NoColorSpace;t.wrapS=t.wrapT=THREE.ClampToEdgeWrapping;t.minFilter=THREE.LinearMipmapLinearFilter;t.anisotropy=4;U.uMap.value=t;ok()},undefined,no));
{const d=new Uint8Array(N*4);for(let i=0;i<N;i++){const l=lakes[i]/10,dep=l>0?l-Hh[i]:-Hh[i];d[i*4]=clamp((dep/12+.3333)*255,0,255);d[i*4+3]=255}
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
 ring.forEach(([i,j,dx,dz],a)=>{const k=j*W+i,x=X0+i*CELL,z=Z0+j*CELL,h=Hh[k];ext.forEach((e,b)=>{const px=x+dx*e*(i===0?0:1)-(i===0?0:0),pz=z+dz*e,wet=h<.5||!L.onLand(x,z),y=wet?-6:lerp(h,(9+9*fbm(px*.011,pz*.011)),sm(0,170,e))-(b===0?.0:0);P.push(px,y,pz);c.setRGB(cols[k*3]/255,cols[k*3+1]/255,cols[k*3+2]/255);C.push(c.r,c.g,c.b);Nn.push(0,1,0);K.push(0);if(a&&b){const n=ext.length,p=a*n+b;ix.push(p-n-1,p-n,p-1,p-1,p-n,p)}})});
 g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('color',new THREE.Float32BufferAttribute(C,3));g.setAttribute('kind',new THREE.Float32BufferAttribute(K,1));g.setIndex(ix);g.computeVertexNormals();const n=g.attributes.normal;let s=0;for(let i=0;i<n.count;i++)s+=n.getY(i);const m=lm.clone();m.uniforms=U;m.side=THREE.DoubleSide;if(s<0)for(let i=0;i<n.count;i++)n.setXYZ(i,-n.getX(i),-n.getY(i),-n.getZ(i));const q=new THREE.Mesh(g,m);q.frustumCulled=false;scene.add(q)}

/* ---------- water ---------- */
export const sea=(()=>{const n=110,s=2.7,P=[],ix=[],R=n*s/2,g=new THREE.BufferGeometry();for(let j=0;j<=n;j++)for(let i=0;i<=n;i++)P.push(-R+i*s,0,-R+j*s);for(let j=0;j<n;j++)for(let i=0;i<n;i++){const a=j*(n+1)+i;ix.push(a,a+n+1,a+1,a+1,a+n+1,a+n+2)}
 const far=[[R,R+50],[R+50,R+170],[R+170,2400]];for(const[a,b]of far){const o=P.length/3,q=24;for(const r of[a,b])for(let side=0;side<4;side++)for(let k=0;k<q;k++){const t=-1+2*k/q,p=[[t,-1],[1,t],[-t,1],[-1,-t]][side];P.push(p[0]*r,0,p[1]*r)}const m=q*4;for(let k=0;k<m;k++){const u=o+k,v=o+(k+1)%m;ix.push(u,v,u+m,v,v+m,u+m)}}
 g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setIndex(ix);const m=new THREE.Mesh(g,waterMat(false));m.material.side=THREE.DoubleSide;m.frustumCulled=false;m.renderOrder=4;scene.add(m);return m})();
/* small waters sit at their own height */
{const wm=waterMat(true),mk=(cells,y,flow)=>{const P=[],Fl=[],ix=[],ids=new Map(),vt=(i,j)=>{const k=j*W+i;let v=ids.get(k);if(v===undefined){v=P.length/3;P.push(X0+i*CELL,y,Z0+j*CELL);Fl.push(flow);ids.set(k,v)}return v};for(const[i,j]of cells){const a=vt(i,j),b=vt(i+1,j),c=vt(i,j+1),d=vt(i+1,j+1);ix.push(a,c,b,b,c,d)}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('flow',new THREE.Float32BufferAttribute(Fl,1));g.setIndex(ix);const m=new THREE.Mesh(g,wm);m.renderOrder=4;scene.add(m)};
 const by={};for(let j=0;j<NZ;j++)for(let i=0;i<NX;i++){let l=0,low=0;for(const k of[j*W+i,j*W+i+1,(j+1)*W+i,(j+1)*W+i+1])if(lakes[k]){l=lakes[k];if(Hh[k]<l/10+.3)low=1}if(l&&low){const key=l+'_';(by[key]=by[key]||[]).push([i,j])}}
 for(const k in by)mk(by[k],parseInt(k)/10,0)}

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
 oak(g,lo){g.cyl(.22,.46,3.6,0x5e4a3e,0,1.8,0,0,0,lo?4:6);[[0,5.4,0,2.7],[1.8,4.5,.6,1.9],[-1.7,4.4,-.5,2.0],[.1,4.2,1.8,1.8],[-.3,6.6,-.4,1.7]].slice(0,lo?1:5).forEach(([x,y,z,r],i)=>g.geo(lo?lump.leafLo:lump.leaf[i%3],i%2?0xd4d9b8:0xf2f2d8,x,y,z,r*(lo?1.3:1),r*(lo?1.05:.88),r*(lo?1.3:1)))},
 birch(g,lo){for(const[x,z,a]of[[0,0,.05],[.5,.3,-.12]]){g.rod([x,0,z],[x-a*8,7.4,z],.17,0xf4efe6,.09,6);if(!lo)for(let i=0;i<5;i++)g.box(.2,.07,.36,0x3a3640,x-a*(1+i*1.3),1+i*1.2,z)}[[0,7.2,0,1.6],[.8,5.8,.5,1.3],[-.7,5.6,-.2,1.2]].slice(0,lo?1:3).forEach(([x,y,z,r],i)=>g.geo(lo?lump.leafLo:lump.leaf[i],i%2?0xb9c95f:0xd6d873,x,y,z,r,r*1.2,r))},
 marram(g,lo){if(lo)return;for(let i=0;i<11;i++){const a=i*2.4,r=.12+(i%4)*.12,c=Math.cos(a),q=Math.sin(a);g.tri([c*r-.05,0,q*r],[c*r+.05,0,q*r+.04],[c*(r+.35),.85+(i%3)*.2,q*(r+.35)],i%2?0x9fae62:0xc3bd72,[c*.4,.8,q*.4])}},
 quartz(g,lo){g.geo(lo?lump.rockLo:lump.rock[1],0xc07f92,0,.22,0,1,.8,.95)},
 lily(g,lo){if(lo)return;for(let i=0;i<6;i++){const a=i*1.05+.4,r=.5+(i%3)*.5;const x=Math.cos(a)*r,z=Math.sin(a)*r;g.cyl(.36,.36,.03,i%2?0x5f9a4a:0x7db455,x,.42,z,0,0,9)}for(const[x,z]of[[.3,.2],[-.6,.5]]){for(let k=0;k<5;k++)g.cyl(0,.09,.24,0xfbeef2,x+Math.cos(k*1.257)*.12,.56,z+Math.sin(k*1.257)*.12,Math.sin(k*1.257)*.5,-Math.cos(k*1.257)*.5,4);g.ball(.06,0xffcf3a,x,.56,z,1,1,1,5)}},
 cattail(g,lo){if(lo)return;for(let i=0;i<7;i++){const a=i*2.4,r=.1+(i%3)*.22,x=Math.cos(a)*r,z=Math.sin(a)*r,h=1.5+(i%4)*.25;g.rod([x,0,z],[x*1.3,h,z*1.3],.03,0x8f9a52,.02,3);if(i%2)g.rod([x*1.3,h-.1,z*1.3],[x*1.32,h+.28,z*1.32],.075,0x6b4630,.07,5);else g.tri([x-.05,0,z],[x+.05,0,z],[x*2.2,h*1.05,z*2.2],0x9fae62,[x,.6,z])}},
 corn(g,lo){/* a fat clump that joins its neighbours into a row: green below, straw gold on two ridges. A handful of faces each. */
  const H=1.28,Q=[[-.6,0],[-.7,1.2],[0,lo?2.05:1.6],[.7,1.2],[.6,0]],C=[0x5f8a34,0x9aa63e,0x9aa63e,0x5f8a34];
  for(let i=0;i<Q.length-1;i++){const[x0,y0]=Q[i],[x1,y1]=Q[i+1];g.quad([x0,y0,-H],[x0,y0,H],[x1,y1,H],[x1,y1,-H],C[i],[y0-y1,x1-x0,0])}
  for(const s of[-1,1])for(let i=1;i<Q.length-1;i++){const a=[Q[0][0],0,s*H],b=[Q[i][0],Q[i][1],s*H],c=[Q[i+1][0],Q[i+1][1],s*H];g.tri(a,s>0?c:b,s>0?b:c,0x4f7a2e,[0,0,s])}
  if(!lo){for(const s of[-1,1])for(const z of[-.8,.15,.95]){const a=[s*.72,.35,z-.28],b=[s*.86,1.45,z+.12],c=[s*.72,.55,z+.2];g.tri(a,s>0?b:c,s>0?c:b,0x3f6d28,[s,.3,0])}/* leaves and tassels stand proud of the top, so the row has a ragged golden edge */[[-.24,-1.05,2.35,0xf0cf5a],[.3,-.55,2.05,0x7f9a3a],[-.12,0,2.6,0xf4d668],[.26,.52,2.15,0x93ab44],[-.26,1.02,2.4,0xe9c552]].forEach(([x,z,y,c])=>{for(const[dx,dz]of[[.2,0],[0,.2]]){const a=[x-dx,1.3,z-dz],b=[x+dx,1.3,z+dz],t=[x*1.25,y,z];g.tri(a,b,t,c,[dz,.7,dx]);g.tri(b,a,t,c,[-dz,.7,-dx])}})}},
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
const TINT={oak:[[.33,.55,.25],[.42,.62,.27],[.86,.50,.18],[.74,.30,.20]],lily:[[1,1,1],[1,1,1]],corn:[[1,1,1],[1.06,1.02,.8]],maple:[[.36,.60,.27],[.93,.66,.20]],street:[[.42,.66,.30],[.95,.56,.22]],tulip:[[.93,.20,.22],[1,.78,.22],[.98,.60,.72],[.62,.24,.62],[1,.50,.18],[1,.97,.92]]};
const RAD={oak:.5,birch:.35,quartz:.8,corn:0,lily:0,cattail:0,fir:.5,spruce:.5,snowfir:.5,pine:.5,maple:.5,street:.3,pear:.35,juniper:.8,rock:.8,tuff:.9,vine:0},TOP={oak:6,birch:6,quartz:1,fir:9,spruce:6,snowfir:7,pine:9,maple:6,street:5,pear:3,juniper:3,rock:.9,tuff:1};
const BROAD={oak:1,maple:1,street:1};
export const kinds=[];{let o=0;const swayM=ink({sway:1,cut:1}),broadM=ink({sway:1,cut:1,broad:1}),stillM=ink({stone:1});
 for(const[name,count]of meta.kinds){const g=new Geo();GEO[name](g,false);const lo=new Geo();GEO[name](lo,true);const K={name,lo,cap:{corn:1500,fern:420,fir:620,oak:520,quartz:420,marram:420,cattail:320,lily:260}[name]||260,mesh:null};K.mesh=new THREE.InstancedMesh(g.build(),name==='rock'||name==='quartz'||name==='drift'?stillM:BROAD[name]?broadM:swayM,K.cap);K.mesh.frustumCulled=false;K.mesh.count=0;K.mesh.setColorAt(0,new THREE.Color());scene.add(K.mesh);const ki=kinds.push(K)-1;
  for(let i=0;i<count;i++,o+=5){const x=items[o]/50,z=items[o+1]/50,s=items[o+2]/1000,r=name==='corn'?(items[o+3]%7-3)*.012:items[o+3]/1000*6.2832,y=name==='lily'?L.CHAINY-.38:name==='cattail'?Math.max(land(x,z),(waterY(x,z)??-9)-.4)-.1:land(x,z)-(name==='rock'||name==='quartz'?.1*s:.12),p={k:ki,x,y,z,s,r,c:items[o+4]};tileOf(x,z).props.push(p);if(RAD[name])post(x,z,RAD[name]*(name==='rock'||name==='quartz'?s:Math.min(1.2,s)),y+TOP[name]*s)}}}
const farMat=ink({cut:1});
/* farm rows always stay; everything wild is shuffled so a headset can draw just the first part */
{const keep={corn:1,street:1},R=rng(9);for(const t of tiles)t.props=t.props.map(p=>[keep[kinds[p.k].name]?-1:R(),p]).sort((a,b)=>a[0]-b[0]).map((e,i,l)=>{if(e[0]<0)t.fixed=i+1;return e[1]})}
let nearKey='',thinK=1;
/* corn lies down where the pickup has been. Near plants are moved one at a time; the distant copy is brought up to date when a tile goes far */
const flat=[],CORNK=kinds.findIndex(k=>k.name==='corn');
const setCorn=p=>{const K=kinds[CORNK];if(p.i===undefined||p.i<0||p.key!==nearKey)return;K.mesh.setMatrixAt(p.i,cornM(p));K.mesh.instanceMatrix.needsUpdate=true};
const cornM=p=>IM.compose(IP.set(p.x,p.y+(p.f?.05:0),p.z),IQ.setFromAxisAngle(IY,p.f?p.fa:p.r),p.f?IS.set(1.2,p.s*.13,1):IS.set(1,p.s,1));
export function mow(x,z,r,yaw){let n=0;const T=new Set();for(const a of[-r,r])for(const b of[-r,r])T.add(tileOf(x+a,z+b));for(const t of T)for(const p of t.props){if(p.k!==CORNK||p.f||Math.abs(p.x-x)>r||Math.abs(p.z-z)>r||Math.hypot(p.x-x,p.z-z)>r)continue;p.f=1;p.fa=yaw+((p.x*7+p.z*3)%1)*.5-.25;p.t=t;t.worn=1;flat.push(p);setCorn(p);n++}return n}
export function regrow(){for(const p of flat){p.f=0;p.t.worn=1;setCorn(p)}flat.length=0}
function wearFar(t){t.worn=0;const a=t.far.geometry.attributes.position,lo=kinds[CORNK].lo;t.props.forEach((p,q)=>{if(p.k===CORNK)for(let i=0,o=t.marks[q];o<t.marks[q+1];i++,o++)a.setY(o,p.y+lo.p[i*3+1]*p.s*(p.f?.14:1))});a.needsUpdate=true}export function thin(k){thinK=k;nearKey='';for(const t of tiles)t.dk=-1}
for(const t of tiles){let n=0;for(const p of t.props)n+=kinds[p.k].lo.p.length/3;if(!n)continue;const P=new Float32Array(n*3),Nn=new Int8Array(n*4),C=new Uint8Array(n*4);let o=0;t.marks=[0];t.cut=k=>{const f=t.fixed||0;return Math.round(f+(t.props.length-f)*k)};for(const p of t.props){const K=kinds[p.k],lo=K.lo,c=Math.cos(p.r),s=Math.sin(p.r),T=TINT[K.name]?TINT[K.name][p.c]:null,v=.9+.2*((p.r*7)%1);const w_=K.name==='corn'?1:p.s;for(let i=0;i<lo.p.length;i+=3,o++){const x=lo.p[i],z=lo.p[i+2];P[o*3]=p.x+(x*c+z*s)*w_;P[o*3+1]=p.y+lo.p[i+1]*p.s;P[o*3+2]=p.z+(z*c-x*s)*w_;const a=lo.n[i],b=lo.n[i+2];Nn[o*4]=(a*c+b*s)*127;Nn[o*4+1]=lo.n[i+1]*127;Nn[o*4+2]=(b*c-a*s)*127;for(let q=0;q<3;q++)C[o*4+q]=clamp(lo.c[i+q]*(T?T[q]:v)*255,0,255);C[o*4+3]=BROAD[K.name]&&lo.c[i+1]>.7?0:255}t.marks.push(o)}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(P,3));g.setAttribute('normal',new THREE.BufferAttribute(Nn,4,true));g.setAttribute('color',new THREE.BufferAttribute(C,4,true));g.computeBoundingSphere();t.far=new THREE.Mesh(g,farMat);t.far.visible=false;t.far.matrixAutoUpdate=false;scene.add(t.far)}
/* which tiles are close enough for the good trees */
const TWX=TCX*CELL/2,TWZ=TCZ*CELL/2,rectD=(t,x,z)=>Math.hypot(Math.max(0,Math.abs(x-t.cx)-TWX),Math.max(0,Math.abs(z-t.cz)-TWZ));
const IM=new THREE.Matrix4(),IQ=new THREE.Quaternion(),IY=new THREE.Vector3(0,1,0),IP=new THREE.Vector3(),IS=new THREE.Vector3(),IC=new THREE.Color();
export const lodCfg={near:46,mid:210,far:1500};
export function lod(x,z){let key='';for(const t of tiles){const d=rectD(t,x,z),n=d<(t.near?lodCfg.near+10:lodCfg.near),vis=d<lodCfg.far;/* the land itself is always there; only plants stop */if(n!==t.near){t.near=n;if(!n&&t.worn&&t.far)wearFar(t)}if(n)key+=t.i+',';if(t.lod.length){const l=d<34?0:d<lodCfg.mid?(t.top>40&&d<90?0:1):2;for(let k=0;k<3;k++)t.lod[k].visible=k===l}if(t.far){t.far.visible=vis&&!n;const q=thinK*(d<520?1:d<850?.65:.45);if(t.dk!==q&&!n){t.dk=q;t.far.geometry.setDrawRange(0,q>=1?Infinity:t.marks[t.cut(q)])}}if(t.still)t.still.visible=d<lodCfg.far*1.25}
 if(key!==nearKey){nearKey=key;const n=kinds.map(()=>0);for(const t of tiles)if(t.near)for(let q=0,Q=thinK>=1||!t.cut?t.props.length:t.cut(thinK);q<Q;q++){const p=t.props[q],K=kinds[p.k];if(n[p.k]>=K.cap)continue;const i=n[p.k]++;p.i=i;p.key=key;K.mesh.setMatrixAt(i,p.k===CORNK?cornM(p):IM.compose(IP.set(p.x,p.y,p.z),IQ.setFromAxisAngle(IY,p.r),IS.setScalar(p.s)));const T=TINT[K.name]?TINT[K.name][p.c]:null,v=.9+.2*((p.r*7)%1);K.mesh.setColorAt(i,T?IC.setRGB(T[0]*v,T[1]*v,T[2]*v):IC.setRGB(v,v,v*.97))}
  kinds.forEach((K,i)=>{K.mesh.count=n[i];K.mesh.instanceMatrix.needsUpdate=true;K.mesh.instanceColor.needsUpdate=true})}}

/* ---------- things people built, gathered per tile ---------- */
const stillGeo=new Map();export const at=(x,z)=>{const t=tileOf(x,z);let g=stillGeo.get(t);if(!g)stillGeo.set(t,g=new Geo());return g};
/* buildings with windows get their own ink. part() picks the kind: 0 brick, 1 black steel, 2 glass, 3 stone piers, 9 none */
const winMat=ink({cut:1,win:1}),winGeo=new Geo();
const glowGeo=new Geo();                                            /* anything that shines by itself */
export function house(x,z,w,d,h,c,o={}){const y=o.y??Math.min(land(x-w/2,z-d/2),land(x+w/2,z+d/2),land(x,z))-.4;const g=o.plain?at(x,z):winGeo.part(o.st||0);g.box(w,h+.4,d,c,x,y+h/2+.2,z);const a=at(x,z);
 if(o.gable){const r=o.roof||0x5d4a52,R=o.gable,q=w/2+.4,e=d/2+.4,t=y+h+.4;if(d>=w){a.quad([x-q,t-.15,z+e],[x,t+R,z+e],[x,t+R,z-e],[x-q,t-.15,z-e],r);a.quad([x,t+R,z+e],[x+q,t-.15,z+e],[x+q,t-.15,z-e],[x,t+R,z-e],r);a.tri([x-w/2,t,z+d/2],[x+w/2,t,z+d/2],[x,t+R-.2,z+d/2],c);a.tri([x+w/2,t,z-d/2],[x-w/2,t,z-d/2],[x,t+R-.2,z-d/2],c)}
  else{a.quad([x+q,t-.15,z+e],[x+q,t+R,z],[x-q,t+R,z],[x-q,t-.15,z+e],r);a.quad([x+q,t+R,z],[x+q,t-.15,z-e],[x-q,t-.15,z-e],[x-q,t+R,z],r);a.tri([x+w/2,t,z+d/2],[x+w/2,t,z-d/2],[x+w/2,t+R-.2,z],c);a.tri([x-w/2,t,z-d/2],[x-w/2,t,z+d/2],[x-w/2,t+R-.2,z],c)}
  block(x-w/2,x+w/2,z-d/2,z+d/2,y+h+o.gable*.5)}
 else{const r=o.st===2?c:o.roof||0x6b5f68;winGeo.part(9).box(w+.3,.5,d+.3,r,x,y+h+.5,z);if(h>8&&!o.bare){winGeo.box(w*.3,1.3,d*.3,0x8b8088,x+w*.15,y+h+1.2,z-d*.1);if(o.tank){for(const s of[-1,1])for(const q of[-1,1])winGeo.box(.12,1.8,.12,0x3a3444,x-w*.2+s*.6,y+h+1.6,z+d*.2+q*.6);winGeo.cyl(.95,.95,1.7,0x9a6a48,x-w*.2,y+h+3.2,z+d*.2,0,0,9);winGeo.cyl(0,1.1,.8,0x7a5040,x-w*.2,y+h+4.4,z+d*.2,0,0,9)}}
  block(x-w/2,x+w/2,z-d/2,z+d/2,y+h,y+h+.75)}return y}
/* one stacked piece of a tower */
const T=(x,z,w,d,y0,y1,c,st=0,solid=1)=>{winGeo.part(st).box(w,y1-y0,d,c,x,(y0+y1)/2,z);if(solid)block(x-w/2,x+w/2,z-d/2,z+d/2,y1,y1+.02)};
/* a tower whose top is smaller (or bigger) than its foot */
const taper=(x,z,w0,d0,w1,d1,y0,y1,c,st)=>{const g=winGeo.part(st),a=[[-1,1],[1,1],[1,-1],[-1,-1]],P=(k,t)=>[x+a[k][0]*(t?w1:w0)/2,t?y1:y0,z+a[k][1]*(t?d1:d0)/2];for(let k=0;k<4;k++){const n=(k+1)%4;g.quad(P(k,0),P(n,0),P(n,1),P(k,1),c)}g.part(9).quad(P(0,1),P(1,1),P(2,1),P(3,1),c)};
/* ---------- signs: all the words on one sheet ---------- */
const signC=document.createElement('canvas');signC.width=1024;signC.height=4096;const sq=signC.getContext('2d');const signList=[];
export function sign(text,x,z,yaw,o={}){signList.push({text,x,z,yaw,...o})}
/* ================= the city ================= */
let export_wheel,beam_;
export const spin=[];export const RAILS=[];export const JETS=[];export const SCREENS=[];
const Y=L.CITYY,GOLD=0xe6b84a,LIME=0xe4d6b8,TERRA=0xfaf5e9;
const taken=[];const own=(x0,x1,z0,z1)=>taken.push([x0,x1,z0,z1]);const isFree=(x,z,w,d)=>!taken.some(q=>x+w/2>q[0]&&x-w/2<q[1]&&z+d/2>q[2]&&z-d/2<q[3]);
const jet=(x,y,z,n,h,dx=0,dz=0)=>{for(let i=0;i<n;i++)JETS.push([x,y,z,i/n+x*.13%1,h,dx,dz])};
/* ---- Willis Tower: nine tubes, each stopping at its own height ---- */
{const X=-35,Z=100,w=4.9,d=4.3,c=0x3b3742;own(-43,-27,93,107);const H=[[70,122,96],[150,150,122],[96,122,70]];
 for(let j=0;j<3;j++)for(let i=0;i<3;i++){const x=X+(i-1)*w,z=Z+(j-1)*d,h=j===1&&i===0?157:H[j][i]+(j===1&&i===1?7:0);T(x,z,w,d,Y,h,c,1);for(const q of[66,92,118])if(q<h-6)winGeo.part(9).box(w+.12,3,d+.12,0x1f1c26,x,q,z);winGeo.part(9).box(w+.2,2.4,d+.2,0x1f1c26,x,h-1.2,z)}
 winGeo.part(9).box(16.4,3,14.4,0x2a2730,X,Y+1.6,Z);for(const s of[-1,1]){winGeo.cyl(.18,.5,34,0xf7f3ea,-38.6,174,Z+s*1.6,0,0,6);for(let k=0;k<4;k++)winGeo.cyl(.55,.55,.7,k%2?0xd8322b:0xf7f3ea,-38.6,162+k*5,Z+s*1.6,0,0,7)}
 winGeo.box(1.2,1.6,1.6,0xbfe3ee,-42.9,146,99);winGeo.box(1.2,1.6,1.6,0xbfe3ee,-42.9,146,102)}
/* ---- 875 North Michigan: a black taper braced with crosses ---- */
{const x=44,z=-120,c=0x2f2c36,b=0x5a5664;own(36,52,-128,-112);const W=t=>lerp(13.5,8.6,t),D=t=>lerp(12,7.4,t),h=118;taper(x,z,13.5,12,8.6,7.4,Y,h,c,1);for(let k=0;k<6;k++){const t0=k/6,t1=(k+1)/6,y0=lerp(Y,h,t0),y1=lerp(Y,h,t1);block(x-W(t0)/2,x+W(t0)/2,z-D(t0)/2,z+D(t0)/2,y1);if(k<5||1){const g=winGeo.part(9);for(const s of[-1,1]){const a=[x-W(t0)/2,y0,z+s*(D(t0)/2+.05)],e=[x+W(t0)/2,y0,z+s*(D(t0)/2+.05)],f=[x-W(t1)/2,y1,z+s*(D(t1)/2+.05)],q=[x+W(t1)/2,y1,z+s*(D(t1)/2+.05)];g.rod(a,q,.32,b,.32,4);g.rod(e,f,.32,b,.32,4);const a2=[x+s*(W(t0)/2+.05),y0,z-D(t0)/2],e2=[x+s*(W(t0)/2+.05),y0,z+D(t0)/2],f2=[x+s*(W(t1)/2+.05),y1,z-D(t1)/2],q2=[x+s*(W(t1)/2+.05),y1,z+D(t1)/2];g.rod(a2,q2,.32,b,.32,4);g.rod(e2,f2,.32,b,.32,4)}g.box(W(t1)+.3,.6,D(t1)+.3,b,x,y1,z)}}
 T(x,z,9.4,8.2,h,h+4,0x24222b,9);glowGeo.box(9.6,.7,8.4,0xfff2cf,x,h+2.6,z);for(const s of[-1,1]){winGeo.part(9).cyl(.16,.42,30,0xf7f3ea,x+s*3.9,h+19,z-3.2,0,0,6);for(let k=0;k<3;k++)winGeo.cyl(.5,.5,.8,0xd8322b,x+s*3.9,h+10+k*7,z-3.2,0,0,7)}}
/* ---- lakefront east: Two Prudential, the Aon, the wavy one, and three blue-green stems ---- */
own(63,108,27.5,42.5);
{const x=68.4,z=34,c=0xa9a2b0;T(x,z,7,8.5,Y,72,c,3);T(x,z,5.4,6.8,72,80,c,3);winGeo.part(9).cyl(0,4.2,15,0x8f889a,x,87.5,z,0,0,4,.785);winGeo.cyl(.05,.25,12,0xf7f3ea,x,100,z,0,0,5);for(let k=0;k<4;k++)for(const s of[-1,1])winGeo.tri([x-2.6,70+k*2.6,z+s*4.3],[x+2.6,70+k*2.6,z+s*4.3],[x,74+k*2.6,z+s*4.3],0xf1ece2,[0,0,s])}
T(78.5,34,8.6,9,Y,120,0xf6f1e8,3);winGeo.part(9).box(8.9,2.2,9.3,0xe3dccf,78.5,119.6,34);winGeo.box(5,2,5,0xcfc8bc,78.5,122,34);
{const x=88.8,z=34;T(x,z,7,8,Y,86,0x4f8fa8,2);const g=winGeo.part(9);for(let y=8;y<86;y+=1.9){const n=20,P=k=>{const a=k/n*6.2832,r=1+.055*Math.sin(a*3+y*.13)+.05*Math.sin(a*2-y*.21+1),e=.62,cx=Math.sign(Math.cos(a))*Math.pow(Math.abs(Math.cos(a)),e)*4.15*r,cz=Math.sign(Math.sin(a))*Math.pow(Math.abs(Math.sin(a)),e)*4.7*r;return[x+cx,z+cz]};for(let k=0;k<n;k++){const a=P(k),b=P(k+1);g.quad([b[0],y,b[1]],[a[0],y,a[1]],[a[0],y+.34,a[1]],[b[0],y+.34,b[1]],0xfbf7ee);g.quad([a[0],y+.34,a[1]],[x,y+.34,z],[x,y+.34,z],[b[0],y+.34,b[1]],0xe9e2d6,[0,1,0])}}}
for(const[i,x,h]of[[0,97.2,96],[1,101.6,116],[2,106,136]]){const z=34.5,n=Math.round((h-Y)/13);for(let k=0;k<n;k++){const y0=Y+(h-Y)*k/n,y1=Y+(h-Y)*(k+1)/n,a=(k+i)%2,c=[0x2f7f94,0x3c98a6,0x55b3b4,0x74c8c0,0x93d8cc][Math.min(4,(k*5/n)|0)];taper(x,z,a?5:4,a?8:6.6,a?4:5,a?6.6:8,y0,y1,c,2)}block(x-2.4,x+2.4,z-4,z+4,h,h+.1)}
/* ---- the carbide tower in green and gold ---- */
{const x=17,z=33,c=0x24423a;own(9,25,27,39);T(x,z,12,9.5,Y,34,c,3);T(x,z,7.6,7.2,34,50,c,3);T(x,z,4.6,4.6,50,58,c,3);const g=winGeo.part(9);g.box(8.1,.8,7.7,GOLD,x,50,z);g.box(12.4,.7,9.9,GOLD,x,34,z);g.box(5,.8,5,GOLD,x,58,z);g.cyl(.9,2.1,4,GOLD,x,60.4,z,0,0,8);g.cyl(0,.8,6,GOLD,x,65,z,0,0,8);for(let k=0;k<5;k++)g.box(.35,14,.2,GOLD,x-3+k*1.5,42,z+3.68)}
/* ---- curved green glass where the river forks ---- */
{const cx=-29,cz=40.4,R=14,c=0x4fae92;own(-44,-27,27,41);const n=16,P=(k,r=R)=>{const a=Math.PI+k/n*1.5708;return[cx+Math.cos(a)*r,cz+Math.sin(a)*r]};for(let k=0;k<n;k++){const a=P(k),b=P(k+1);winGeo.part(2).quad([a[0],10,a[1]],[b[0],10,b[1]],[b[0],42,b[1]],[a[0],42,a[1]],c);winGeo.part(9).quad([a[0],Y,a[1]],[b[0],Y,b[1]],[b[0],10,b[1]],[a[0],10,a[1]],k%2?0x4a5f58:0xb9b4a6);winGeo.quad([a[0],42,a[1]],[b[0],42,b[1]],[cx,42,cz],[cx,42,cz],0x6f8f86,[0,1,0])}
 const e=P(0),f=P(n);winGeo.part(2).quad([cx,Y,cz],[e[0],Y,e[1]],[e[0],42,e[1]],[cx,42,cz],c,[0,0,1]);winGeo.quad([f[0],Y,f[1]],[cx,Y,cz],[cx,42,cz],[f[0],42,f[1]],c,[1,0,0]);block(-41,-29,31,40.4,42,42.1);block(-38,-29,28,40.4,42,42.1)}
/* ---- the diamond-topped tower ---- */
{const x=44,z=55,w=12,d=9,c=0xf3efe6;own(37,51,49,61);for(const s of[-1,1])T(x+s*3.1,z,5.8,d,Y,50+(s>0?0:3),c,2);const g=winGeo.part(9);const y=50;g.quad([x-6,y,z+4.5],[x,y,z+4.5],[x,y+17,z-4.5],[x-6,y+17,z-4.5],0xfaf6ee);g.quad([x+.4,y,z+4.5],[x+6,y,z+4.5],[x+6,y+13,z-4.5],[x+.4,y+13,z-4.5],0xe6f0f2);g.quad([x,y,z-4.5],[x-6,y,z-4.5],[x-6,y+17,z-4.5],[x,y+17,z-4.5],c);g.quad([x+6,y,z-4.5],[x+.4,y,z-4.5],[x+.4,y+13,z-4.5],[x+6,y+13,z-4.5],c);g.tri([x-6,y,z+4.5],[x-6,y+17,z-4.5],[x-6,y,z-4.5],c,[-1,0,0]);g.tri([x+6,y,z+4.5],[x+6,y,z-4.5],[x+6,y+13,z-4.5],c,[1,0,0])}
/* ---- LaSalle Street canyon: the Board of Trade at the end of it ---- */
{const x=-9,z=124,c=0xcfc4b0;own(-17,-1,117,131);T(x,z,14,11,Y,26,c,3);T(x-5,z,3.4,10,26,36,c,3);T(x+5,z,3.4,10,26,36,c,3);T(x,z,7,8.4,26,48,c,3);const g=winGeo.part(9);g.cyl(0,5,9,0x7f8f86,x,52.5,z,0,0,4,.785);g.cyl(.3,.55,3,0xd9dde0,x,58,z,0,0,7);g.ball(.4,0xd9dde0,x,59.9,z,1,1,1,7);g.rod([x-.4,59,z],[x-1.1,58.2,z],.14,0xd9dde0,.1,5);g.cyl(1.5,1.5,.3,0xfbf4e6,x,31,z-5.6,1.5708,0,14);g.box(.16,1.1,.1,0x2a2430,x,31.4,z-5.8);g.box(.7,.16,.1,0x2a2430,x+.3,31,z-5.8)}
/* City Hall with a prairie on its roof */
{const x=-9,z=77;own(-17,-1,71,83);T(x,z,15,10.6,Y,21,0xd8cdb6,3);const g=winGeo.part(9);g.box(14.6,.3,10.2,0x86b04e,x,21.2,z);for(let k=0;k<26;k++)g.ball(.3+(k%4)*.13,[0x5f8a3a,0xc3bd72,0x8a5ad0,0xe6b84a][k%4],x-6.6+(k*37%132)/10,21.4,z-4.4+(k*53%88)/10,1,.8,1,5);for(let k=0;k<7;k++)g.cyl(.55,.6,12,0xe6dcc6,x-6.3+k*2.1,Y+7,z+5.5,0,0,8)}
/* the rust-brown court tower and its big plaza */
{const x=17,z=80,c=0x7d4c38;own(9,25,71,84);T(x,z,14,5.6,Y,56,c,1);winGeo.part(9).box(14.3,1.2,5.9,0x5f3a2c,x,56.2,z);sign('DALEY PLAZA',17,73.6,0,{h:.6})}
/* a glass drum full of colour */
{const x=-9,z=55,c=0x6fa9b8;own(-17,-1,49,61);const n=14;for(let q=0;q<4;q++){const y0=Y+q*6,y1=y0+6,P=(k,o)=>{const a=k/n*3.1416;return[x-6.5+Math.cos(a)*(13.5-o),z-4.9+Math.sin(a)*(10-o*.8)]};for(let k=0;k<n;k++){const a=P(k,q*1.4),b=P(k+1,q*1.4);winGeo.part(2).quad([b[0],y0,b[1]],[a[0],y0,a[1]],[a[0],y1,a[1]],[b[0],y1,b[1]],[0x6fa9b8,0x86b8c4,0xd98a7a,0xa9d0d6][q]);winGeo.part(9).quad([a[0],y1,a[1]],[x-6.5,y1,z-4.9],[x-6.5,y1,z-4.9],[b[0],y1,b[1]],0xd98a7a,[0,1,0])}}winGeo.part(2).box(15,26,1,c,x,Y+13,z-5.2);block(-16,-2,49.6,58,30,30.1)}
/* Big Red, the owl library, the brown brick giant, the swoop */
T(44,124,13,11,Y,62,0xc8322c,1);winGeo.part(9).box(13.3,1.6,11.3,0x9c241f,44,62,124);own(37,51,117,131);
{const x=17,z=124,c=0xa84a3a,g8=0x4f8f7a;own(9,25,117,131);T(x,z,15,11,Y,22,c,3);const g=winGeo.part(9);for(const s of[-1,1]){g.tri([x-7.6,22,z+s*5.7],[x+7.6,22,z+s*5.7],[x,28.5,z+s*5.7],g8,[0,0,s]);g.quad(...(s>0?[[x-7.8,22,z+5.9],[x-7.8,22,z-5.9],[x,28.7,z-5.9],[x,28.7,z+5.9]]:[[x+7.8,22,z-5.9],[x+7.8,22,z+5.9],[x,28.7,z+5.9],[x,28.7,z-5.9]]),g8);g.quad(...(s>0?[[x,28.7,z+5.9],[x,28.7,z-5.9],[x-7.8,22,z-5.9],[x-7.8,22,z+5.9]]:[[x,28.7,z-5.9],[x,28.7,z+5.9],[x+7.8,22,z+5.9],[x+7.8,22,z-5.9]]),g8)}for(const[a,b]of[[-7,-5],[7,-5],[-7,5],[7,5],[0,5.6]]){const y=a?23.4:29.6;g.ball(1,g8,x+a,y,z+b,1,1.3,.9,8);g.ball(.6,g8,x+a,y+1.4,z+b,1,.9,.9,7);for(const s of[-1,1])g.cyl(0,.25,.7,g8,x+a+s*.35,y+2.1,z+b,0,s*-.3,4)}}
T(-9,100,10,10,Y,34,0x6e4436,0);taper(-9,100,11.4,11.4,10,10,Y,11,0x6e4436,9);own(-17,-1,94,106);
{const x=17,z=100,c=0xcfc9c4;own(9,25,94,106);const n=9,D=t=>lerp(6,2.6,Math.pow(t,.45));for(let k=0;k<n;k++){const a=k/n,b=(k+1)/n,y0=lerp(Y,64,a),y1=lerp(Y,64,b);const g=winGeo.part(3);for(const s of[-1,1]){const A=[x-6.4,y0,z+s*D(a)],B_=[x+6.4,y0,z+s*D(a)],C_=[x+6.4,y1,z+s*D(b)],E_=[x-6.4,y1,z+s*D(b)];s>0?g.quad(A,B_,C_,E_,c):g.quad(B_,A,E_,C_,c);const q=winGeo.part(9);s>0?q.quad([x+6.4,y0,z+D(a)],[x+6.4,y0,z-D(a)],[x+6.4,y1,z-D(b)],[x+6.4,y1,z+D(b)],0xb0aab0):q.quad([x-6.4,y0,z-D(a)],[x-6.4,y0,z+D(a)],[x-6.4,y1,z+D(b)],[x-6.4,y1,z-D(b)],0xb0aab0);winGeo.part(3)}block(x-6.4,x+6.4,z-D(a),z+D(a),y1)}T(x,z,12.8,5.2,64,64.4,0x8f8a94,9);sign('CLARK & ADAMS',-12.5,92.8,0,{h:.6})}
/* the auditorium with its square tower */
own(37,51,94,106);T(44,100,13,10.6,Y,24,0xb3a590,3);T(41,97.5,5,5,24,38,0xb3a590,3);
/* ---- Marina City: two corn cobs with a spiral car ramp you can really ride ---- */
own(-18,24,-35,-12);
L.COBS.forEach(([x,z],ci)=>{const g=winGeo.part(9),cc=0xe6dccb,cs=0xc9bdaa,{r0,r1,P,n,top}=L.COB,rampTop=Y+n*P;
 g.cyl(r0,r0,rampTop-Y,0xb8ad9d,x,(Y+rampTop)/2,z,0,0,14);post(x,z,r0-.3,top);
 const seg=40;for(let k=0;k<Math.round(n*seg);k++){const a=k/seg*6.2832,b=(k+1)/seg*6.2832,ya=Y+k/seg*P,yb=Y+(k+1)/seg*P,q=(t,r,y)=>[x+Math.sin(t)*r,y,z-Math.cos(t)*r];g.quad(q(b,r0,yb),q(b,r1,yb),q(a,r1,ya),q(a,r0,ya),k%4===0?0xffcf52:0x8b8592,[0,1,0]);g.quad(q(a,r0,ya-.35),q(a,r1,ya-.35),q(b,r1,yb-.35),q(b,r0,yb-.35),0x9a9088,[0,-1,0]);const o=r1+.02;g.quad(q(b,o,yb-.4),q(a,o,ya-.4),q(a,o,ya+.45),q(b,o,yb+.45),cc);
  if(k%5===2&&k>seg){const m=(a+b)/2-1.5708,yc=Y+(k+.5)/seg*P+.45,cx=x+Math.cos(m)*(r1-.9),cz=z+Math.sin(m)*(r1-.9);g.box(1.5,.5,.75,[0xe5352f,0x45b8e8,0xffcf3a,0xfbf4e6,0x3f9c95,0x8a5ad0][(k/5|0)%6],cx,yc+.05,cz,0,-m);g.box(.7,.35,.66,0x2a3444,cx-Math.cos(m)*.1,yc+.42,cz-Math.sin(m)*.1,0,-m)}}
 for(let k=0;k<16;k++){const a=k/16*6.2832+.196;g.box(.45,rampTop-Y+2,.45,cs,x+Math.cos(a)*(r1+.15),(Y+rampTop+2)/2,z+Math.sin(a)*(r1+.15),0,-a)}
 g.cyl(r1-1,r1-1,1.6,0x6a6470,x,rampTop+1,z,0,0,24);
 winGeo.part(0).cyl(6.9,6.9,top-rampTop-2,0x4a4654,x,(top+rampTop+2)/2,z,0,0,16);winGeo.part(9);
 for(let y=rampTop+2.4;y<top-1;y+=2.15){const N=48,at_=(i,yy,r)=>{const a=i/N*6.2832,q=r??7+1.55*Math.pow(Math.abs(Math.sin(a*8)),.55);return[x+Math.cos(a)*q,yy,z+Math.sin(a)*q]};for(let i=0;i<N;i++){const j=i+1,am=(i+.5)/N*6.2832,out=[Math.cos(am),0,Math.sin(am)];g.quad(at_(i,y-.17),at_(j,y-.17),at_(j,y+.17),at_(i,y+.17),cc,out);g.quad(at_(i,y+.17,6.8),at_(i,y+.17),at_(j,y+.17),at_(j,y+.17,6.8),cc,[0,1,0]);g.quad(at_(i,y-.17,6.8),at_(j,y-.17,6.8),at_(j,y-.17),at_(i,y-.17),cs,[0,-1,0]);g.quad(at_(i,y+.78),at_(j,y+.78),at_(j,y+.94),at_(i,y+.94),cs,out)}for(let k=0;k<16;k++)if((k*7+(y*3|0))%11===0){const a=k/16*6.2832;glowGeo.ball(.18,0xffd98a,x+Math.cos(a)*8.3,y+.6,z+Math.sin(a)*8.3,1,1,1,4)}}
 g.cyl(8.5,8.5,.6,cs,x,top-.3,z,0,0,24);post(x,z,8.7,top-.9,{bot:rampTop-.6,roof:top});if(!ci){g.cyl(3.2,3.2,5,cc,x,top+2.5,z,0,0,14);g.cyl(3.5,3.5,.5,cs,x,top+5,z,0,0,14);post(x,z,3.2,top+5,{bot:top-1})}});
sign('MARINA CITY',2.5,-15,0,{y:6.7,w:6});
/* ---- the Merchandise Mart ---- */
{const x=-35,z=-23,c=0xd9cbb0;own(-43,-27,-32,-12);T(x,z,16,15,Y,22,c,3);T(x,z+3,6,6,22,31,c,3);const g=winGeo.part(9);for(const[a,b]of[[-8,-7.5],[8,-7.5],[-8,7.5],[8,7.5]])g.cyl(1.5,1.5,18,c,x+a,Y+9,z+b,0,0,8);g.cyl(0,4.2,2.6,0x6f8f84,x,32.4,z+3,0,0,4,.785)}
/* ---- the white clock tower and the gothic one, either side of the bridge ---- */
{const x=45.5,z=-22.5;own(35,54,-32,-12);T(x-4.6,z,7,14,Y,28,TERRA,3);T(x+2.6,z+1,7,12,Y,32,TERRA,3);T(x+2.6,z+2,5,5,32,46,TERRA,3);const g=winGeo.part(9);g.box(5.6,.8,5.6,0xe8e0cf,x+2.6,46,z+2);for(const[a,b,r]of[[0,2.85,0],[0,-2.85,0],[2.85,0,1],[-2.85,0,1]]){g.cyl(1.7,1.7,.2,0xfffdf4,x+2.6+a,41,z+2+b,r?0:1.5708,r?1.5708:0,18);const m=.14;g.box(r?m:.22,1.3,r?.22:m,0x24222b,x+2.6+a*1.05,41.5,z+2+b*1.05);g.box(r?m:.9,.2,r?.9:m,0x24222b,x+2.6+a*1.05+(r?0:.35),41,z+2+b*1.05+(r?.35:0))}T(x+2.6,z+2,3.4,3.4,46.4,51,TERRA,9);g.cyl(1.5,1.6,3,TERRA,x+2.6,52.5,z+2,0,0,10);g.cyl(0,1.5,4,0xe8e0cf,x+2.6,56,z+2,0,0,10)}
{const x=71.5,z=-23.5,c=0xcabfa9;own(63,80,-32,-13);T(x,z,14,13,Y,22,c,3);T(x,z,9,9,22,46,c,3);const g=winGeo.part(9);g.cyl(2.9,2.9,11,c,x,51,z,0,0,8);g.cyl(1.6,2.8,3.5,c,x,58,z,0,0,8);g.cyl(0,.4,4,c,x,61.5,z,0,0,6);for(let k=0;k<8;k++){const a=k*.7854,X=Math.cos(a),Q=Math.sin(a);g.rod([x+X*4.3,46,z+Q*4.3],[x+X*4.3,53,z+Q*4.3],.42,c,.18,5);g.rod([x+X*4.2,52,z+Q*4.2],[x+X*2.6,55.6,z+Q*2.6],.28,c,.28,5);g.cyl(0,.34,1.8,c,x+X*4.3,54,z+Q*4.3,0,0,5)}}
/* ---- three black glass petals by the lake ---- */
{const x=100,z=-50,c=0x3a3a4c;own(90,109,-58,-42);for(let k=0;k<3;k++){const a=k*2.0944+.5,px=x+Math.cos(a)*3.8,pz=z+Math.sin(a)*3.8;winGeo.part(1).cyl(3.6,3.6,60,c,px,Y+30,pz,0,0,18);post(px,pz,3.6,Y+59,{roof:Y+60})}winGeo.part(1).cyl(3.6,3.6,60,c,x,Y+30,z,0,0,12);winGeo.part(9).cyl(3.4,3.4,2,0x24222b,x,Y+61,z,0,0,14)}
/* ---- the old Water Tower: a little sandcastle that outlived the fire ---- */
{const x=44,z=-96,c=0xe4d0a0,g=winGeo.part(9);own(36,52,-105,-87);T(x,z,6,6,Y,11,c,9);g.cyl(1.35,1.7,14,c,x,18,z,0,0,8);g.cyl(1.9,1.5,1,c,x,25,z,0,0,8);g.cyl(1.2,1.3,2.4,c,x,26.6,z,0,0,8);g.cyl(0,1.3,2.6,0x6f8f84,x,29,z,0,0,8);for(const[a,b]of[[-3,-3],[3,-3],[-3,3],[3,3]]){g.cyl(.55,.6,8,c,x+a,Y+4,z+b,0,0,8);g.cyl(0,.6,1.6,c,x+a,14.8,z+b,0,0,8)}for(let k=0;k<5;k++)for(const s of[-1,1])g.box(.6,.7,.5,c,x-2.4+k*1.2,11.3,z+s*2.9);post(x,z,1.7,25);sign('OLD WATER TOWER',44,-91.6,0,{h:.5})}
/* the hotel on the curve */
own(70,98,-151,-137);T(77,-144,13,11,Y,26,0xd8cbb2,3);T(77,-144,9,8,26,33,0xd8cbb2,3);sign('THE DRAKE STREET HOTEL',77,-138.3,0,{y:33.4,w:9,ht:1.6,neon:1,free:1});
/* ---- everything else that fills a grid ---- */
{const r=rng(21),brick=[0xb5654a,0x9c4f42,0xc98a5e,0xd9b98c,0x8d6a62,0xe3cfae,0x7f7c86,0xb9785a],stone=[0xd9cdb6,0xc9bca6,0xe6dcc8,0xb8ab98,0xcfc4b4],glass=[0x4a7f98,0x6fa0b0,0x3f6f8a,0x7fb0a8,0x5a86a8],blk=[0x35323e,0x4a4654,0x2f3440,0x5a4a48];
 const ok=(x,z,w,d)=>{if(!isFree(x,z,w,d))return false;for(const a of[-1,0,1])for(const b of[-1,0,1]){const X=x+a*w/2,Z=z+b*d/2;if(L.riverSd(X,Z)<2.6||L.trackD(X,Z)<2.6||!L.onLand(X,Z)||L.shoreSd(X,Z)<8||L.stadD(X,Z)>-9)return false;for(const k of L.DECKS){const[u,v]=L.deckU(k,X,Z);if(u>-1&&u<k.L+1&&Math.abs(v)<k.hw+1)return false}for(const k of L.KICKS)if(Math.hypot(X-k[0],Z-k[1])<4)return false;for(const q of L.ROADS)if(!q.st&&L.lineD(X,Z,q.p)<6)return false}return true};
 const put=(x,z,w,d,h)=>{if(w<4||d<4||!ok(x,z,w,d))return;const q=r();if(h>30){const st=q<.38?2:q<.62?1:3,c=(st===2?glass:st===1?blk:stone)[r()*(st===2?5:st===1?4:5)|0];if(r()<.5){T(x,z,w,d,Y,h*.6,c,st);T(x,z,w*.72,d*.76,h*.6,h,c,st);winGeo.part(9).box(w*.3,1.6,d*.3,0x8b8088,x,h+.8,z)}else{T(x,z,w,d,Y,h,c,st);winGeo.part(9).box(w+.2,.7,d+.2,st===3?0xb8ab98:0x4a4654,x,h,z);winGeo.box(w*.4,1.8,d*.4,0x8b8088,x+w*.1,h+1.1,z)}}
  else if(h>17){const st=q<.7?3:0;house(x,z,w,d,h-Y+4,q<.7?stone[r()*5|0]:brick[r()*8|0],{st,y:Y-.4,tank:r()<.6})}else house(x,z,w,d,h,brick[r()*8|0],{y:Y-.4,tank:h>8&&r()<.35})};
 const cols=(a,ex)=>a.slice(1).map((v,i)=>[(a[i]+v)/2,v-a[i]-ex]);const near=(x,z)=>Math.exp(-Math.hypot(x+5,z-85)/75)+.55*Math.exp(-Math.hypot(x-60,z+70)/45);
 for(const[x,w]of cols([-48,-22,4,30,58],10.6)){for(const[z,d]of cols([24,44,66,88,112,136],10.8)){const h=26+near(x,z)*52*(.6+r()*.7);put(x,z,w,d,h)}
  for(const[z,d]of cols([-154,-132,-108,-84,-60,-39],10.6))put(x,z,w,d,12+near(x,z)*56*(.35+r()*.95))}
 for(const[x,w]of[[71,12],[86,12],[100,10]])for(const[z,d]of cols([-154,-132,-108,-84,-60,-39],10.6))put(x,z,w,d,16+near(x,z)*58*(.4+r()*.95));
 put(-35,144,14,8,30);put(-9,146,14,8,24);put(17,146,14,8,26);put(44,146,12,6,34);
 /* south side */
 for(const[x,w]of cols([-48,-22,4,30],10.6))for(const[z,d]of cols([160,184,208,234],11))if(r()<.55)put(x,z,w,d,10+r()*12);else{put(x,z-d*.27,w,d*.44,8+r()*6);put(x,z+d*.27,w,d*.44,7+r()*5)}
 /* old town and the north side: brick two-flats with stoops and gables */
 for(const[x,w]of cols([-74,-48,-22,4],10.6))for(const[z,d]of cols([-258,-236,-210,-186,-160],11)){if(!ok(x,z,w,d)&&!(x<-50))continue;const n=2;for(let k=0;k<n;k++){const q=w/n,X=x-w/2+q*(k+.5);if(!ok(X,z,q*.86,d))continue;house(X,z,q*.84,d*(.8+r()*.2),5+r()*2.4,[...brick,0x6f8f6a,0xe9dcc0,0x5a6f95][r()*11|0],r()<.6?{gable:2+r(),roof:[0x4a4552,0x7a4a42,0x4f5f68][r()*3|0],y:Y-.4}:{y:Y-.4})}}
 for(const[x,w]of[[16.5,9]])for(const z of[-150,-140])put(x,z,w,7,9+r()*6);
 /* the west loop: lofts, water tanks, one tall chimney */
 for(const[x,w]of cols([-146,-120,-94],10.6))for(const[z,d]of cols([-36,-12,12,44,66,88,112,136,158],11))if(z===28){if(x<-110){put(x,z-6.5,w,10,14+r()*6);put(x,z+6.5,w,8,10+r()*6)}else{house(-107,27,14,20,18,0xb5654a,{y:Y-.4,bare:1})}}else put(x,z,w,d,9+r()*13);
 {const x=-133,z=77,g=at(x,z);g.cyl(1.1,1.6,20,0xa85a42,x,Y+24,z,0,0,10);g.cyl(1.35,1.35,.8,0x8d4a3a,x,Y+34,z,0,0,10)}
}
export const WROOF=Y+18.35;
/* ---- Chicago street things: signs, hot dog stands, bike docks ---- */
sign('CHICAGO',9.3,55,1.5708,{y:14,w:9,ht:2.6,neon:1,free:1});sign('STATE STREET',9.3,55,1.5708,{y:11.6,w:7,ht:1.2,free:1});sign('LAKE STREET',-34,42,0,{h:9.8,free:1});
{const stand=(x,z,yw)=>{const g=at(x,z).at(x,Y,z,yw);g.box(3.6,2.4,2.2,0xffcf3a,0,1.3,0);g.box(3.8,.2,2.5,0xe5352f,0,2.6,0);g.box(2.6,.9,.1,0x3a3040,0,1.7,1.12);for(let k=0;k<6;k++)g.box(.6,.06,1.1,k%2?0xfbf4e6:0xe5352f,-1.5+k*.6,2.35,1.55,.35);g.cap([-1,3.5,0],[1,3.5,0],.42,0xe0a45c,9);g.cap([-1.25,3.75,0],[1.25,3.75,0],.24,0xb8432f,8);for(let i=0;i<6;i++)g.rod([-1.1+i*.4,3.98,(i%2?-.12:.12)],[-.7+i*.4,3.98,(i%2?.12:-.12)],.05,0xffcf3a,.05,4);g.pop();block(x-1.6,x+1.6,z-1.4,z+1.4,Y+3)};stand(63.5,90,-1.57);stand(-15,84,0);stand(52,-66,1.57);stand(128,-22,3.14)}
{const dock=(x,z,n,yw)=>{const g=at(x,z).at(x,(L.inR(L.PIER,x,z)?4.2:land(x,z)),z,yw);g.box(.5,1.9,.16,0x45b8e8,-1,.95,0);g.box(.44,.7,.02,0xfbf4e6,-1,1.3,.09);for(let i=0;i<n;i++){g.box(.16,.8,.3,0x4a4654,i*.9,.4,0);g.torus(.34,.035,0x201e25,i*.9,.36,.9,0,1.5708,0,6.283,12,4);g.torus(.34,.035,0x201e25,i*.9,.36,2.0,0,1.5708,0,6.283,12,4);g.rod([i*.9,.4,.95],[i*.9,.75,1.5],.05,0x45b8e8,.05,5);g.rod([i*.9,.75,1.5],[i*.9,.38,2],.05,0x45b8e8,.05,5);g.box(.1,.26,.42,0x2a2834,i*.9,.55,2.0);g.rod([i*.9,.4,.95],[i*.9,1.0,1.1],.035,0x45b8e8,.035,5);g.box(.5,.05,.08,0x2a2834,i*.9,1.02,1.1);g.box(.14,.06,.3,0x2a2834,i*.9,.95,1.75)}g.pop()};
 dock(62,70,6,-1.5708);dock(-17,-42.6,5,0);dock(52,-43,5,1.5708);dock(-51.6,-140,4,1.5708);dock(122,-31,5,0);dock(63,140,5,-1.5708)}
/* ================= the river ================= */
{const pave=0x57526a,line=0xffcf52,red=0x8f3234,red2=0x6f2428,cream=0xe3cfae;
 for(const d of L.DECKS){const dx=(d.b[0]-d.a[0])/d.L,dz=(d.b[1]-d.a[1])/d.L,P=(u,v,y)=>[d.a[0]+dx*u-dz*v,y,d.a[1]+dz*u+dx*v],G=u=>{const p=P(u,0,0);return at(p[0],p[2])},ra=d.k==='ramp',steel=ra?0x1f7a46:d.k==='plain'?0xb8b0a8:red,st=ra?2:2;let h=d.hw;
  if(ra){/* candy stripes, a big arrow at the foot, and a string of bulbs up both sides */
   const H=u=>L.deckHw(d,u);for(let u=0,i=0;u<d.L-.01;u+=2,i++){const e=Math.min(u+2,d.L),y0=d.y(u),y1=d.y(e),g=G(u+1),a=H(u),b=H(e),c=i%2?0xe6dccb:0xd9cdb9;g.quad(P(u,a,y0+.02),P(e,b,y1+.02),P(e,-b,y1+.02),P(u,-a,y0+.02),c,[0,1,0]);g.quad(P(u,-a,y0-.4),P(e,-b,y1-.4),P(e,b,y1-.4),P(u,a,y0-.4),0x4a4658,[0,-1,0]);
    for(const s of[-1,1]){const w=i%2?0xc8242b:0xfbf6ee,A=P(u,s*a,y0-.4),B=P(e,s*b,y1-.4),C=P(e,s*b,y1+.32),D=P(u,s*a,y0+.32);g.quad(A,B,C,D,w,[-dz*s,0,dx*s]);g.quad(D,C,B,A,w,[dz*s,0,-dx*s]);const q=P(u+1,s*(H(u+1)),(y0+y1)/2+.42);glowGeo.ball(.13,[0xff4a3a,0x5fe07a,0xffd94a,0x6fc4ff,0xff8ae0][i%5],q[0],q[1],q[2],1,1,1,5)}}
   for(const u0 of[2,d.L*.42,d.L*.74]){const y=u=>d.y(u)+.07,g=G(u0);g.quad(P(u0,.32,y(u0)),P(u0+2,.32,y(u0+2)),P(u0+2,-.32,y(u0+2)),P(u0,-.32,y(u0)),0x1f7a46,[0,1,0]);g.tri(P(u0+1.9,1.1,y(u0+1.9)),P(u0+3.7,0,y(u0+3.7)),P(u0+1.9,-1.1,y(u0+1.9)),0x1f7a46,[0,1,0])}
   for(let u=8;u<d.L-1;u+=6){const p=P(u,0,0),y=d.y(u);G(u).rod([p[0],Y,p[2]],[p[0],y-.3,p[2]],.18,0x5f6472,.18,6)}const q=P(-.5,-d.hw-3.2,0);sign('TO THE L',q[0],q[2],d.yaw,{w:3.6,h:2.1});continue}
  for(let u=0;u<d.L;u+=st){const e=Math.min(u+st,d.L),y0=d.y(u),y1=d.y(e),g=G(u+st/2);g.quad(P(u,h,y0+.02),P(e,h,y1+.02),P(e,-h,y1+.02),P(u,-h,y0+.02),pave,[0,1,0]);if((u/st|0)%2)g.quad(P(u,.12,y0+.06),P(e,.12,y1+.06),P(e,-.12,y1+.06),P(u,-.12,y0+.06),line,[0,1,0]);
   for(const s of[-1,1]){const lo=ra?.4:.9,a=P(u,s*h,y0-lo),b=P(e,s*h,y1-lo),c=P(e,s*h,y1+(ra?.35:.55)),q=P(u,s*h,y0+(ra?.35:.55));g.quad(a,b,c,q,steel,[-dz*s,0,dx*s]);g.quad(q,c,b,a,steel,[dz*s,0,-dx*s])}
   if(!ra)g.quad(P(u,-h,y0-.9),P(e,-h,y1-.9),P(e,h,y1-.9),P(u,h,y0-.9),steel,[0,-1,0])}
  if(d.k==='basc'){/* arched trusses that shrink to the middle, where the leaves meet, and four little tender houses */
   const n=12,A=t=>.9+2.6*Math.pow(Math.abs(t-.5)*2,1.6);for(const s of[-1,1])for(let k=0;k<n;k++){const a=k/n,b=(k+1)/n,ua=d.L*(.1+.8*a),ub=d.L*(.1+.8*b),v=s*(h+.15),g=G((ua+ub)/2);g.rod(P(ua,v,d.y(ua)-A(a)),P(ub,v,d.y(ub)-A(b)),.2,red,.2,4);g.rod(P(ua,v,d.y(ua)+.6),P(ua,v,d.y(ua)-A(a)),.13,red2,.13,4);g.rod(P(ua,v,(k%2?d.y(ua)+.4:d.y(ua)-A(a))),P(ub,v,(k%2?d.y(ub)-A(b):d.y(ub)+.4)),.12,red2,.12,4)}
   for(const u of[d.L*.11,d.L*.89])for(const s of[-1,1]){const p=P(u,s*(h+1.35),0),g=at(p[0],p[2]);if(L.trackD(p[0],p[2])<2.8&&0)continue;const y=5.4;g.box(2,y+4,2,cream,p[0],y/2+1.4,p[2]);g.box(2.3,.3,2.3,0xb8a888,p[0],y+3.4,p[2]);g.box(1.7,1,2.06,0x4f6f86,p[0],y+2.2,p[2]);g.box(2.06,1,1.7,0x4f6f86,p[0],y+2.2,p[2]);g.cyl(0,1.75,1.7,0x6f8f84,p[0],y+4.4,p[2],0,0,d.grand?8:4,.785);block(p[0]-1,p[0]+1,p[2]-1,p[2]+1,y+4.6)}
   {const m=d.L/2;G(m).box(.3,.08,h*2,0xf1e4cb,...P(m,0,d.y(m)+.06),0,d.yaw+1.5708)}}
  else for(const u of[d.L*.24,d.L*.76]){const p=P(u,0,0);for(const s of[-1,1]){const q=P(u,s*3,0);at(p[0],p[2]).box(2,13,2,0xcabfae,q[0],3,q[2]);post(q[0],q[2],1.4,8)}}}
 /* the promenade: trees in tubs, steps, umbrellas, string lights */
 const W_=L.WALK;for(let x=-46;x<104;x+=7.4){if(L.DECKS.some(d=>Math.abs(d.a[0]-x)<6.6&&Math.abs(d.a[0]-d.b[0])<1)||L.KICKS.some(k=>k[1]<19&&k[1]>14&&Math.abs(k[0]-x)<9))continue;const g=at(x,18),i=Math.round(x);if(i%3){g.box(1.5,.7,1.2,0xb8ad9d,x,W_.y+.35,18.3);g.geo(lump.leaf[0],0x6b9446,x,W_.y+2.3,18.3,1.2,1.3,1.2);g.cyl(.1,.1,1.4,0x5e4a3e,x,W_.y+1.2,18.3,0,0,5)}else{g.cyl(.05,.05,2.3,0xf7f3ea,x,W_.y+1.15,18,0,0,5);g.cyl(0,1.6,.7,[0xe5574a,0x45b8e8,0xffcf3a][Math.abs(i)%3],x,W_.y+2.5,18,0,0,8);g.cyl(.6,.6,.08,0xfbf4e6,x,W_.y+.8,18,0,0,9)}}
 for(let x=-50;x<106;x+=1.6)if(!L.DECKS.some(d=>Math.abs(d.a[0]-x)<5.4&&Math.abs(d.a[0]-d.b[0])<1))glowGeo.ball(.11,0xffe0a0,x,W_.y+3.7-.5*Math.sin(((x+50)%9.6)/9.6*3.14),19.1,1,1,1,4);
 sign('RIVERWALK',-37,19,0,{h:3.2});sign('CHICAGO RIVER',92,19,0,{h:3.2})
 /* stone quay walls stand straight up out of the water */
 {const st=2.2,wall=(P,Q,y0,y1,n,c)=>{const g=at((P[0]+Q[0])/2,(P[1]+Q[1])/2);g.quad([P[0],y0,P[1]],[Q[0],y0,Q[1]],[Q[0],y1,Q[1]],[P[0],y1,P[1]],c,n);g.quad([P[0],y1,P[1]],[Q[0],y1,Q[1]],[Q[0],y0,Q[1]],[P[0],y0,P[1]],c,n);
   /* a coping, so the wall top meets the street */
   const a=[P[0]-n[0]*2.4,y1+.03,P[1]-n[2]*2.4],b=[Q[0]-n[0]*2.4,y1+.03,Q[1]-n[2]*2.4],p=[P[0],y1+.03,P[1]],q=[Q[0],y1+.03,Q[1]];g.quad(p,q,b,a,0xd2c7b8,[0,1,0]);g.quad(a,b,q,p,0xd2c7b8,[0,1,0])};
  for(const R of L.RIVER){let acc=0;for(let i=1;i<R.p.length;i++){const a=R.p[i-1],b=R.p[i],l=Math.hypot(b[0]-a[0],b[1]-a[1]),dx=(b[0]-a[0])/l,dz=(b[1]-a[1])/l,n=Math.max(1,Math.round(l/st));
   const off=(j,s)=>{const q=R.p[Math.max(0,j-1)],w=R.p[Math.min(R.p.length-1,j+1)],m=Math.hypot(w[0]-q[0],w[1]-q[1]);return[R.p[j][0]-(w[1]-q[1])/m*s*(R.w+.25),R.p[j][1]+(w[0]-q[0])/m*s*(R.w+.25)]};
   for(const s of[-1,1]){const A=off(i-1,s),B=off(i,s);for(let k=0;k<n;k++){const P=[lerp(A[0],B[0],k/n),lerp(A[1],B[1],k/n)],Q=[lerp(A[0],B[0],(k+1)/n),lerp(A[1],B[1],(k+1)/n)],mx=(P[0]+Q[0])/2,mz=(P[1]+Q[1])/2;if(L.riverSd(mx,mz)<.12||!L.inCity(mx,mz,5)||mx>117)continue;const walk=L.inR(L.WALK,mx,mz,.6);acc++;
    wall(P,Q,-1.2,walk?W_.y+.05:Y,[dz*s,0,-dx*s],acc%4?0xb0a698:0xa3998c)}}}}
  /* and one more behind the promenade */
  for(let x=W_.x0;x<W_.x1;x+=2.6){if(L.DECKS.some(d=>Math.abs(d.a[0]-x-1.3)<1&&Math.abs(d.a[0]-d.b[0])<1&&0))continue;wall([x,W_.z1+.1],[Math.min(x+2.6,W_.x1),W_.z1+.1],W_.y-.6,Y,[0,0,-1],(x/2.6|0)%3?0xb0a698:0xa3998c)}}
 /* floating ramps */
 for(const k of L.WRAMPS){const g=at(k[0],k[1]),big=k[4]>3.5,fx=-Math.sin(k[2]),fz=-Math.cos(k[2]),y0=(waterY(k[0],k[1])??0),c=big?0xe5352f:0xf26a1b,n=8,P0=(D,t,v,y)=>[k[0]+D*fx*(t-1)*k[3]+D*fz*v*k[5],y0+(y??k[4]*Math.pow(t,1.5)+.06),k[1]+D*fz*(t-1)*k[3]-D*fx*v*k[5]];for(const D of[1,-1]){const P=(t,v,y)=>P0(D,t,v,y);for(let i=0;i<n;i++){const a=i/n,b=(i+1)/n;for(let q=0;q<6;q++)g.quad(P(b,-1+q/3),P(b,-1+(q+1)/3),P(a,-1+(q+1)/3),P(a,-1+q/3),(i+q)%2?c:0xfbf4e6,[-fx*.3*D,1,-fz*.3*D]);for(const s of[-1,1]){g.quad(P(a,s,-.5),P(b,s,-.5),P(b,s),P(a,s),0x3a4a5f,[fz*s*D,0,-fx*s*D]);g.quad(P(a,s),P(b,s),P(b,s,-.5),P(a,s,-.5),0x3a4a5f,[fz*s*D,0,-fx*s*D])}}for(const s of[-1,1]){const p=P(0,s,.5);glowGeo.ball(.28,0xffcf3a,...p,1,1,1,6);const q=P(1,s,k[4]+.5);if(D>0)glowGeo.ball(.28,0xff5a4a,...q,1,1,1,6)}}}}
/* ================= the L ================= */
{const S1=0x565c6a,S2=0x6f7684,tie=0x7a5a48,rail=0xc9c6c4,TY=L.TY,p=L.TRACK;let acc=0;
 for(let i=1;i<p.length;i++){const a=p[i-1],b=p[i],l=Math.hypot(b[0]-a[0],b[1]-a[1]),fx=(b[0]-a[0])/l,fz=(b[1]-a[1])/l,rx=-fz,rz=fx,g=at((a[0]+b[0])/2,(a[1]+b[1])/2),Q=(e,v,y)=>[e[0]+rx*v,y,e[1]+rz*v];
  g.quad(Q(a,1.6,TY-.28),Q(b,1.6,TY-.28),Q(b,-1.6,TY-.28),Q(a,-1.6,TY-.28),0x4a4652,[0,1,0]);g.quad(Q(a,-1.6,TY-.3),Q(b,-1.6,TY-.3),Q(b,1.6,TY-.3),Q(a,1.6,TY-.3),S1,[0,-1,0]);
  for(const s of[-1,1]){g.quad(Q(a,s*1.6,TY-1.25),Q(b,s*1.6,TY-1.25),Q(b,s*1.6,TY-.1),Q(a,s*1.6,TY-.1),S2,[rx*s,0,rz*s]);g.quad(Q(a,s*1.6,TY-.1),Q(b,s*1.6,TY-.1),Q(b,s*1.6,TY-1.25),Q(a,s*1.6,TY-1.25),S1,[-rx*s,0,-rz*s]);g.rod(Q(a,s*.62,TY+.04),Q(b,s*.62,TY+.04),.07,rail,.07,4)}
  const n=Math.max(1,Math.round(l/1.2));for(let k=0;k<n;k++){const t=(k+.5)/n;g.box(2.9,.14,.36,tie,lerp(a[0],b[0],t),TY-.14,lerp(a[1],b[1],t),0,Math.atan2(rx,rz)+1.5708)}
  acc+=l;if(acc>9){acc=0;const x=b[0],z=b[1];if(L.riverSd(x,z)>2&&Math.abs(z)>18.5)for(const s of[-1,1]){if(x<-44&&z<36&&z>-208&&s*rx*(x<-48?-1:1)<0)continue;const q=Q(b,s*1.45,0);g.rod([q[0],Y-.2,q[2]],[q[0],TY-1.2,q[2]],.26,S1,.2,6);g.rod([q[0],TY-3,q[2]],[q[0]+fx*2,TY-1.2,q[2]+fz*2],.12,S1,.12,4);g.rod([q[0],TY-3,q[2]],[q[0]-fx*2,TY-1.2,q[2]-fz*2],.12,S1,.12,4);post(q[0],q[2],.35,TY-1.5)}}
  for(const s of[-1,1])RAILS.push([Q(a,s*.62,TY+.10),Q(b,s*.62,TY+.10)])}
 /* two stations */
 for(const[x,z,l,nm]of[[-48,-196,24,'ADDISON'],[-6,47.8,18,'CLARK / LAKE']]){const g=at(x,z),v=nm==='ADDISON';if(v){for(const s of[-1]){g.box(3.4,.3,l,0xb98a5a,x+s*5.4,TY-.15,z);block(x+s*5.4-1.7,x+s*5.4+1.7,z-l/2,z+l/2,TY-1.2,TY);for(let k=-1;k<=1;k++){g.cyl(.12,.12,3,S1,x+s*6.6,TY+1.5,z+k*8,0,0,5);g.cyl(.2,.25,TY-Y,S1,x+s*6.2,(TY+Y)/2,z+k*8,0,0,6)}g.box(3.4,.16,l,0x6f8f84,x+s*5.6,TY+3.1,z,0,0,s*-.12)}sign(nm,x-6.8,z,1.5708,{y:TY+1.2,w:5,ht:1,free:1,bg:'#2a3a5f'});sign(nm,x-6.8,z-8,1.5708,{y:TY+1.2,w:4,ht:.8,free:1,bg:'#2a3a5f'})}}}
/* ================= Millennium Park ================= */
{/* the band shell: great curls of steel ribbon, and a trellis of pipes over the lawn */
 const x=92,z=51,g=winGeo.part(9),S=0xd9dce2,S2=0xb4bac6;own(80,108,44,60);T(x,z-1.6,18,3.4,Y,14,0xb8794a,9);g.box(17,8,.3,0xe0a262,x,Y+4.4,z+.2);for(let k=0;k<9;k++)g.box(1.6,7.6,.4,k%2?0xd08f50:0xe6ae70,x-8+k*2,Y+4.2,z+.35);
 /* ribbons of steel peel away from the stage like the petals of something enormous */
 for(let k=0;k<9;k++){const c=-1.45+k*2.9/8,w=[.10,.13,.12,.15,.12,.15,.12,.13,.10][k],n=8,out=[.7,1.15,.8,1.3,.95,1.2,.85,1.2,.7][k],P=(i,j)=>{const t=i/n,a=c+(j-.5)*2*w*(1+t*1.0-t*t*.6)+Math.sin(k*2.1)*t*t*.16,R=6.6+t*7.6*out-t*t*2.0,X=Math.sin(a)*R*1.42,yy=Y+2.2+Math.cos(a*.98)*R*.93+t*t*1.4,zz=z+1.2+Math.sin(t*2.5)*3.4*(k%2?1:.7)-t*t*2.4;return[x+X,Math.max(Y+.6,yy),zz]};for(let i=0;i<n;i++)for(let j=0;j<3;j++){const q=[P(i,j/3),P(i,(j+1)/3),P(i+1,(j+1)/3),P(i+1,j/3)],col=k%2?0xe6e9ee:0xcdd2da;g.quad(q[0],q[1],q[2],q[3],col);g.quad(q[3],q[2],q[1],q[0],0xa4abb9)}}
 const t=at(92,66),A=(u,v)=>[x+u*13.5,Y+.2+8.4*(1-Math.pow(Math.abs(u),2.4)),z+4+v*19];for(let k=0;k<=4;k++)for(let i=0;i<10;i++){t.rod(A(-1+i/5,k/4),A(-1+(i+1)/5,k/4),.13,S,.13,5)}for(let i=1;i<10;i++)for(let k=0;k<4;k++)t.rod(A(-1+i/5,k/4),A(-1+(i+1)/5>1?1:-1+(i+1)/5,(k+1)/4),.08,S2,.08,4);
 for(let k=0;k<5;k++){for(const u of[-1,1])post(A(u,k/4)[0],A(u,k/4)[2],.2,Y+1.6)}sign('MILLENNIUM PARK',63.6,56,1.5708,{h:.7,w:6})}
/* two glass-block towers that glow and spit water at each other */
for(const[z,s]of[[75.5,1],[83,-1]]){winGeo.part(9);T(68,z,3.6,1.5,Y,18,0x9aa6b4,9);SCREENS.push([68,12,z+s*.8,s>0?0:Math.PI,3.2,11.4,'glass']);jet(68,9.5,z+s*.9,6,.2,0,s*2.2)}
/* the lions, wreaths on for the season, in front of the art museum */
{const x=68.5,z=98;own(62,76,90,106);T(x,z,10,15,Y,15,LIME,3);const g=winGeo.part(9);g.box(3,.5,8,LIME,x-6,Y+.3,z);for(let k=0;k<5;k++)g.cyl(.4,.45,6.4,LIME,x-5.6,Y+3.7,z-3+k*1.5,0,0,8);g.tri([x-5.9,14,z+4],[x-5.9,14,z-4],[x-5.9,17.2,z],LIME,[-1,0,0]);g.box(1.4,1,8,LIME,x-5.5,13.5,z);
 for(const s of[-1,1]){const q=at(62.2,z+s*6),X=62.2,Z=z+s*6,c=0x4f8f7a;q.box(2.8,1.4,1.4,LIME,X,Y+.7,Z);q.push(new THREE.Matrix4().makeTranslation(X,Y+1.4,Z));q.push(new THREE.Matrix4().makeRotationY(1.5708));q.loft([[-.9,1.1,.001,.001],[-.8,1.1,.30,.34],[0,.98,.34,.36],[.8,.95,.28,.30],[.9,.95,.001,.001]],c,9);q.ball(.44,c,0,1.4,-.9,1,1.05,.9,8);q.ball(.27,c,0,1.32,-1.25,1,.9,1,7);for(const a of[-.22,.22])for(const b of[-.6,.65])q.rod([a,.8,b],[a,0,b],.12,c,.10,5);q.rod([0,1,.85],[.1,.4,1.3],.06,c,.05,5);q.torus(.42,.13,0x2f7a3a,0,1.12,-1.12,0,0,0,6.283,12,5);q.ball(.12,0xe5352f,0,.72,-1.22,1.4,.8,.6,5);q.pop();q.pop();post(X,Z,1.1,Y+2.6)}sign('ART MUSEUM',63.6,105.5,1.5708,{h:.6})}
/* the big pink fountain */
{const x=88,z=112,g=winGeo.part(9),P_=0xe9b9a8,P2=0xd69c8c;own(74,102,98,126);const w=(r,y)=>{g.cyl(r,r,.12,0x63b7c8,x,y,z,0,0,28)};g.cyl(11,11.3,1.3,P_,x,Y+.4,z,0,0,28);w(10.4,Y+1.08);g.cyl(5.4,3.4,1.5,P_,x,Y+2.2,z,0,0,24);w(5,Y+2.98);g.cyl(3.3,1.8,1.3,P2,x,Y+4.2,z,0,0,20);w(3,Y+4.88);g.cyl(1.8,.9,1.1,P_,x,Y+5.8,z,0,0,16);g.cyl(.5,.8,1.4,P2,x,Y+6.8,z,0,0,10);post(x,z,10.9,Y+1.2);for(let k=0;k<4;k++){const a=k*1.5708+.785;g.cap([x+Math.cos(a)*7.6,Y+1,z+Math.sin(a)*7.6],[x+Math.cos(a)*8.6,Y+2.6,z+Math.sin(a)*8.6],.4,0x5f9a8c,7);g.ball(.45,0x5f9a8c,x+Math.cos(a)*9.1,Y+2.8,z+Math.sin(a)*9.1,1.2,.8,1,7)}
 for(let i=0;i<14;i++)jet(x,Y+7,z,1,3.4+(i%4)*.7,Math.cos(i*2.4)*.7,Math.sin(i*2.4)*.7);for(let k=0;k<12;k++){const a=k*.5236;jet(x+Math.cos(a)*9.6,Y+1.2,z+Math.sin(a)*9.6,2,1.3,-Math.cos(a)*4.6,-Math.sin(a)*4.6)}sign('GRANT PARK',74,128,.3)}
/* ================= the museums on the point ================= */
{own(62,98,154,168);const x=80,z=161;T(x,z,28,7.6,Y,15,TERRA,3);const g=winGeo.part(9);for(const s of[-1,1]){g.box(11,.5,2.4,TERRA,x,Y+.3,z+s*5);for(let k=0;k<6;k++)g.cyl(.5,.55,7.4,TERRA,x-4.6+k*1.84,Y+4.2,z+s*5,0,0,8);g.box(11,1.1,2.6,TERRA,x,Y+8.4,z+s*5);g.tri([x-5.6,Y+8.9,z+s*6.3],[x+5.6,Y+8.9,z+s*6.3],[x,Y+12,z+s*6.3],TERRA,[0,0,s]);for(let k=0;k<6;k++)for(const q of[-1,1])g.cyl(.3,.34,6,TERRA,x+q*(7+k*1.2),Y+4,z+s*4.1,0,0,6)}g.box(12,2.6,7,TERRA,x,16.2,z);sign('FIELD MUSEUM',80,167.8,0,{h:.5})}
{const x=112,z=160,g=winGeo.part(9);own(102,122,150,170);g.cyl(7.6,7.8,6,TERRA,x,Y+3,z,0,0,8,.39);g.cyl(5,5.2,3,TERRA,x,Y+7.4,z,0,0,8,.39);g.cyl(1.2,5,3.4,0x6fa58c,x,Y+10.6,z,0,0,8,.39);g.cyl(0,1.3,1.6,0x6fa58c,x,Y+13,z,0,0,8);post(x,z,7,Y+8);for(let k=0;k<4;k++)g.cyl(.4,.45,5.6,TERRA,x-2.4+k*1.6,Y+2.9,z-7.9,0,0,7);sign('AQUARIUM',112,151,3.14,{h:.4})}
{const x=190,z=172,y=5,g=winGeo.part(9),c=0xc98f7a;g.cyl(6,6.3,2.4,c,x,y+1.2,z,0,0,12);g.cyl(4.6,4.8,3,c,x,y+3.8,z,0,0,12);g.cyl(3.8,4,1.6,c,x,y+6,z,0,0,12);g.ball(3.6,0x6fa58c,x,y+6.8,z,1,.92,1,16);post(x,z,6.1,y+8);sign('PLANETARIUM',183,178,-.8,{h:.6})}
/* the airfield that vanished one night in 2003 */
{const g=at(158,226);for(let z=200;z<252;z+=6)g.box(.5,.08,3,0xfbf4e6,157,land(157,z)+.06,z);house(168,240,5,7,3.4,0xe9dcc0,{gable:0,roof:0x5d6a72});sign('MEIGS FIELD',160,212,.4)}
/* ================= the stadium ================= */
{const S=1.15,x0=ST.x-ST.a-2,x1=ST.x+ST.a+2,z0=ST.z-ST.b-2,z1=ST.z+ST.b+2,nx=Math.round((x1-x0)/S),nz=Math.round((z1-z0)/S),P=[],C=[],ix=[],id=new Int32Array((nx+1)*(nz+1)).fill(-1),c=new THREE.Color(),seat=[0x3a4f7c,0x46608f].map(rgb),conc=rgb(0xc9c2b8),glassA=rgb(0x3f6f8a),glassB=rgb(0xffd98a),field=rgb(0x5f8f55),field2=rgb(0x6d9c5c);
 for(let j=0;j<=nz;j++)for(let i=0;i<=nx;i++){let x=lerp(x0,x1,i/nx),z=lerp(z0,z1,j/nz);let d=L.stadD(x,z);if(d<-1)continue;if(d<.75){const e=.1,gx=(L.stadD(x+e,z)-L.stadD(x-e,z))/(2*e),gz=(L.stadD(x,z+e)-L.stadD(x,z-e))/(2*e);x+=gx*(.02-d);z+=gz*(.02-d);d=.02}
  id[j*(nx+1)+i]=P.length/3;P.push(x,L.stadH(x,z),z);const u=x-ST.x,east=u>0&&Math.abs(z-ST.z)<27;if(d>17)c.copy(Math.floor((z-ST.z+60)/5)%2?field:field2);else if(east&&d<8.6)c.copy(d<.9?conc:(Math.floor(d/2.1)%2?glassA:(Math.sin(z*2.2)>.2?glassB:conc)));else c.copy((Math.floor(d/5.4)!==Math.floor((d+.7)/5.4))||Math.abs(((z-ST.z)/7.3)%1)<.09?conc:seat[(Math.floor(d/1.1))%2]);if(Math.abs(u)<L.GATE+.4&&d<18)c.copy(conc);C.push(c.r,c.g,c.b)}
 for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){const a=id[j*(nx+1)+i],b=id[j*(nx+1)+i+1],q=id[(j+1)*(nx+1)+i],r=id[(j+1)*(nx+1)+i+1];if(a>=0&&b>=0&&q>=0)ix.push(a,q,b);if(b>=0&&q>=0&&r>=0)ix.push(b,q,r)}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('color',new THREE.Float32BufferAttribute(C,3));g.setIndex(ix);g.computeVertexNormals();const m=new THREE.Mesh(g,ink({cut:1}));scene.add(m);
 /* the skin: steel and glass leaning out over the old walls */
 const w=winGeo.part(9),n=120,ring=k=>{/* walk the outline by angle */const a=k/n*6.2832;let lo=0,hi=70;for(let q=0;q<22;q++){const m=(lo+hi)/2;L.stadD(ST.x+Math.cos(a)*m,ST.z+Math.sin(a)*m)>0?lo=m:hi=m}return[ST.x+Math.cos(a)*lo,ST.z+Math.sin(a)*lo,Math.cos(a),Math.sin(a)]};
 for(let k=0;k<n;k++){const a=ring(k),b=ring(k+1);if(Math.abs((a[0]+b[0])/2-ST.x)<L.GATE+.6)continue;const ha=ST.y+L.stadRim(a[0],a[1]),hb=ST.y+L.stadRim(b[0],b[1]),I=(p,o,y)=>[p[0]-p[2]*o,y,p[1]-p[3]*o],tall=(ha+hb)/2>ST.y+12;
  const base=11.5;if(tall){winGeo.part(2).quad(I(b,4.2,base),I(a,4.2,base),I(a,-.6,ha+.8),I(b,-.6,hb+.8),k%4?0x9fb4c2:0xc3ccd4);w.part(9).quad(I(b,4.4,ST.y-.4),I(a,4.4,ST.y-.4),I(a,4.2,base),I(b,4.2,base),0xb9b0a4)}else w.part(9).quad(I(b,.6,ST.y-.4),I(a,.6,ST.y-.4),I(a,-.3,ha+.6),I(b,-.3,hb+.6),0xcfc6ba);
  w.part(9).rod(I(a,-.4,ha+.75),I(b,-.4,hb+.75),.28,0xe9edf0,.28,5);if(k%6===0&&tall)glowGeo.box(1.7,.6,.3,0xfff6da,...I(a,-.2,ha+1.7),0,-k/n*6.2832+1.5708)}
 /* the colonnades: two rows of Doric columns each side */
 for(const s of[-1,1]){const X=ST.x+s*(ST.a+1.7);for(let k=0;k<16;k++)for(const r of[0,1.6]){const z=ST.z-25+k*3.34,g=winGeo.part(9);g.cyl(.40,.52,7.2,TERRA,X+s*r,Y+4.4,z,0,0,9);g.box(1.15,.3,1.15,TERRA,X+s*r,Y+8.1,z);g.box(1.2,.7,1.2,TERRA,X+s*r,Y+.4,z)}winGeo.part(9).box(3.4,1.5,53.5,TERRA,X+s*.8,Y+9,ST.z);winGeo.box(3.8,.4,54,0xe8dfcc,X+s*.8,Y+9.9,ST.z);for(const e of[-1,1]){T(X+s*.8,ST.z+e*28.4,4.4,4.6,Y,Y+11,TERRA,9)}}
 /* the show: main stage, runway, a six-pointed star, and screens that fill the north end */
 const s=winGeo.part(9),y=SG_.y,[m0,m1]=SG_.main,mz=(m0+m1)/2;s.box(24,y+.3-ST.y+.4,m1-m0,0x4a3a2c,ST.x,(y+.3+ST.y-.4)/2,mz);s.box(23.6,.06,m1-m0-.4,0x4f7d3a,ST.x,y+.34,mz);s.box(3.2,y-ST.y+.3,SG_.z-m1,0x4a3a2c,ST.x,(y+ST.y-.3)/2,(SG_.z+m1)/2);s.box(3,.05,SG_.z-m1,0x6b9446,ST.x,y+.03,(SG_.z+m1)/2);
 {const K=48,E=k=>{const a=k/K*6.2832,t=Math.abs((((a/1.0472)%1+1)%1)-.5)*2,r=5.6*lerp(.56,1,Math.pow(t,1.25));return[SG_.x+Math.cos(a)*r,SG_.z+Math.sin(a)*r]};for(let k=0;k<K;k++){const a=E(k),b=E(k+1);s.tri([SG_.x,y+.05,SG_.z],[b[0],y+.05,b[1]],[a[0],y+.05,a[1]],k%8<4?0x7fa850:0x6b9446,[0,1,0]);s.quad([b[0],ST.y-.2,b[1]],[a[0],ST.y-.2,a[1]],[a[0],y+.05,a[1]],[b[0],y+.05,b[1]],0x4a3a2c);glowGeo.rod([a[0],y+.08,a[1]],[b[0],y+.08,b[1]],.09,0xffe0a0,.09,4)}}
 for(const q of[-1,1])glowGeo.rod([SG_.x+q*1.6,y+.08,m1],[SG_.x+q*1.6,y+.08,SG_.z-3.4],.08,0xffe0a0,.08,4);
 SCREENS.push([ST.x,17.4,m0+.4,0,15,12,'show'],[ST.x-13.2,15.6,m0+1.6,.35,7,9,'side'],[ST.x+13.2,15.6,m0+1.6,-.35,7,9,'side']);s.box(15.6,12.8,.6,0x24202e,ST.x,17.4,m0);for(const q of[-1,1])s.box(7.5,9.7,.5,0x24202e,ST.x+q*13.2,15.6,m0+1.3,0,-q*.35);
 for(const q of[-1,1]){for(const X of[8.4,17.4])s.rod([ST.x+q*X,ST.y,m0+.4],[ST.x+q*X,26,m0+.4],.34,0x4a4654,.34,4);s.box(18.6,.7,.9,0x4a4654,ST.x+q*9.2,26,m0+.6);for(let k=0;k<6;k++)s.box(1.1,.85,.8,0x24222b,ST.x+q*18.6,23-k*.9,m0+1.6+k*k*.05)}
 for(let k=0;k<11;k++)glowGeo.ball(.34,[0xffe7a8,0xbfe88a,0xffc76a][k%3],ST.x-15+k*3,25.3,m0+1.2,1,1,1,6);
 /* tonight the main stage is a wood: mossy trunks, stones, ferns, toadstools and hanging lanterns */
 {const q=winGeo.part(9),Y1=y+.35,BK=[0x5e4a3a,0x6b5442,0x4f3f34],MS=[0x5f8a3a,0x77a04a,0x4b7440],r=rng(17),lf=(x,yy,z,s,c)=>q.geo(lump.leaf[(r()*3)|0],c,x,yy,z,s,s*.8,s);
  for(const[u,v,h,w]of[[-11.4,2.2,13,.62],[-9.4,1.0,10,.45],[11.4,2.2,13,.62],[9.6,1.0,10.6,.45],[-11.4,7,7.4,.42],[11.4,6.8,7.8,.42]]){const X=ST.x+u,Z=m0+v,l=(r()-.5)*1.4;q.rod([X,Y1-.3,Z],[X+l*.5,Y1+h*.55,Z],w,BK[(r()*3)|0],w*.75,8);q.rod([X+l*.5,Y1+h*.55,Z],[X+l,Y1+h,Z+.3],w*.75,BK[1],w*.4,7);for(let k=0;k<5;k++){const a=k*1.257+u;q.rod([X,Y1+.5,Z],[X+Math.cos(a)*w*2.6,Y1-.1,Z+Math.sin(a)*w*2.2],w*.42,BK[2],w*.16,5)}for(let k=0;k<4;k++){const t=.3+k*.2,a=r()*6.28;q.rod([X+l*t,Y1+h*t,Z],[X+l*t+Math.cos(a)*2.2,Y1+h*t+1.3,Z+Math.abs(Math.sin(a))*1.4],w*.24,BK[0],.05,5)}for(let k=0;k<7;k++)lf(X+l+(r()-.3)*3.6*Math.sign(u),Y1+h*(.72+r()*.42),Z+(r()-.3)*2.6,.9+r()*1.1,MS[(r()*3)|0]);for(let k=0;k<4;k++)q.ball(w*.8,MS[k%3],X+l*k*.14+Math.cos(k*2)*w*.55,Y1+.8+k*h*.13,Z+w*.5,1,1.5,.5,6)}
  for(let k=0;k<16;k++){const a=k/16*6.283,u=(r()-.5)*21,v=.8+r()*2.8;q.ball(.7+r()*.9,MS[k%3],ST.x+u,Y1-.1,m0+v,1.3,.55,1,8)}
  /* stones round the star, moss on their heads */
  for(let k=0;k<7;k++){const a=.55+k*.86,X=SG_.x+Math.cos(a)*7.3,Z=SG_.z+Math.sin(a)*7.3,h=.9+r()*.8;q.geo(lump.rock[k%2],0x8f8a86,X,ST.y+h*.45,Z,.75,h,.6,0,a);q.ball(.55,MS[k%3],X,ST.y+h*1.2,Z,1.1,.4,.9,7)}
  for(let k=0;k<54;k++){const run=k<26,u=run?(k%2?1:-1)*(1.42+r()*.2):(r()-.5)*22,v=run?m1+r()*(SG_.z-m1-4):m0+3.4+r()*6;const X=ST.x+u,Z=v,b=run?y+.05:Y1;if(k%3===0){q.cyl(.06,.09,.34,0xf4ead2,X,b+.17,Z,0,0,6);q.ball(.2,k%2?0xd8432b:0xe08a3a,X,b+.36,Z,1,.6,1,8);glowGeo.ball(.05,0xfff2cf,X+.08,b+.46,Z+.06,1,.6,1,4)}else for(let i=0;i<6;i++){const a=i*1.047+k,c=Math.cos(a),s_=Math.sin(a),L_=.45+r()*.25;q.tri([X-s_*.05,b,Z+c*.05],[X+s_*.05,b,Z-c*.05],[X+c*L_,b+.42,Z+s_*L_],i%2?0x6fa04a:0x8fbe5c,[0,1,0])}}
  for(let k=0;k<13;k++){const X=ST.x-15+k*2.5,l=1.6+(k*7%5)*.7,Z=m0+2;q.rod([X,25.6,Z],[X,25.6-l,Z],.03,0x5f8a3a,.03,3);for(let i=0;i<l*2;i++)q.tri([X,25.4-i*.5,Z],[X+.32*(i%2?1:-1),25.15-i*.5,Z+.05],[X,24.95-i*.5,Z],MS[i%3],[0,0,1]);if(k%2){q.cyl(.24,.24,.06,0x3a2f2a,X,25.6-l+.26,Z,0,0,8);glowGeo.cyl(.18,.2,.46,0xffd27a,X,25.6-l,Z,0,0,8)}}
  for(let k=0;k<22;k++)q.geo(lump.leaf[k%3],MS[k%3],ST.x-19+k*1.8,26.4+Math.sin(k)*.2,m0+.7,1.2,.7,.9)}
 sign('SOLDIER FIELD',ST.x,ST.z+ST.b+2.6,0,{y:13.4,w:11,ht:1.7,free:1,bg:'#3a4f7c'});sign('THE AGES TOUR',ST.x,ST.z+ST.b+2.7,0,{y:11.2,w:9,ht:1.5,neon:1,free:1})}
/* ================= the pier ================= */
{const y=4.2,x0=118,br=0xb5654a,g=winGeo.part(9);for(const s of[-1,1])T(122,-27+s*5.8,4.6,3.6,y,y+15,br,0),g.cyl(0,3.2,3.4,0x6fa58c,122,y+16.6,-27+s*5.8,0,0,4,.785);T(140,-32.4,30,3.6,y,y+5.4,br,0);T(182,-32.4,34,3.6,y,y+5.4,0xd9cbb0,0);for(let k=0;k<13;k++)g.box(1.8,.1,1.6,[0xe5574a,0xfbf4e6,0x45b8e8][k%3],127+k*2.2,y+3.4,-30,.35);
 /* the domed ballroom near the end */
 {const x=203,z=-32;g.cyl(4.6,4.7,6,br,x,y+3,z,0,0,16);g.ball(4.7,0x8fa8a0,x,y+6,z,1,.8,1,16);post(x,z,4.7,y+8)}
 for(let x=122;x<230;x+=2.6)for(const z of[-19.6,-34.6]){g.box(.12,1,.12,0xf7f3ea,x,y+.5,z);if((x*10|0)%4===0)glowGeo.ball(.12,0xffe0a0,x,y+1.3,z,1,1,1,4)}
 /* the big wheel */
 const wx=158,wz=-28.5,R=13,wy=y+R+2.6;for(const s of[-1,1])for(const q of[-1,1])g.rod([wx+q*6.5,y,wz+s*3],[wx,wy,wz+s*1.3],.42,0xf7f3ea,.3,6);g.cyl(1,1,3.4,0x3a4f7c,wx,wy,wz,1.5708,0,12);const w=new Geo();for(const s of[-1,1]){w.torus(R,.18,0xf7f3ea,0,0,s*.95,0,0,0,6.283,48,5);w.torus(R*.72,.1,0xc9d2dc,0,0,s*.95,0,0,0,6.283,36,4)}for(let k=0;k<20;k++){const a=k/20*6.283;for(const s of[-1,1])w.rod([0,0,s*.8],[Math.cos(a)*R,Math.sin(a)*R,s*.95],.06,0xf7f3ea,.06,4);w.rod([Math.cos(a)*R,Math.sin(a)*R,-.95],[Math.cos(a)*R,Math.sin(a)*R,.95],.08,0xf7f3ea,.08,4)}const m=new THREE.Mesh(w.build(),farMat);m.position.set(wx,wy,wz);scene.add(m);spin.push([m,'z',.09]);export_wheel=[wx,wy,wz,R];
 sign('NAVY PIER',122,-24.6,0,{y:y+7,w:5,ht:1.1,neon:1,free:1});post(wx-6.5,wz-3,.5,8);post(wx-6.5,wz+3,.5,8);post(wx+6.5,wz-3,.5,8);post(wx+6.5,wz+3,.5,8)}
export const WHEEL=export_wheel;
/* the harbour light on its breakwater */
{const x=262,z=-58,y=land(x,z)-.3,g=at(x,z);g.cyl(1.5,2.1,9,0xfaf4e8,x,y+6.5,z,0,0,14);g.cyl(3.6,3.8,2.4,0xd8322b,x,y+1.2,z,0,0,12);g.cyl(2.1,2.1,.4,0x3a3444,x,y+11,z,0,0,14);glowGeo.cyl(1.1,1.1,1.6,0xffe49a,x,y+12.1,z,0,0,10);g.cyl(0,1.8,1.6,0xc8412f,x,y+13.7,z,0,0,14);post(x,z,3.6,y+12)}
{const b=new Geo();for(const s of[1,-1])b.quad([0,.2,0],[s*34,3.4,2.6],[s*34,-3,2.6],[0,-.2,0],0xfff0c0),b.quad([0,-.2,0],[s*34,-3,2.6],[s*34,3.4,2.6],[0,.2,0],0xfff0c0);beam_=new THREE.Mesh(b.build(),new THREE.MeshBasicMaterial({color:0xfff0c0,transparent:true,opacity:.22,depthWrite:false,fog:false}));beam_.position.set(262,land(262,-58)+11.8,-58);beam_.renderOrder=6;scene.add(beam_);spin.push([beam_,'y',.6])}
export const beam=beam_;
/* beaches: umbrellas, lifeguard chairs, volleyball */
for(const[x0,z0,dx,dz,n]of[[111,-142,-2.4,-9,10],[150,262,12,-2,28]])for(let k=0;k<n;k++){let x=x0+dx*k*.35,z=z0+dz*k;let s=L.shoreSd(x,z);for(let q=0;q<40&&(s<7||s>13);q++){x-=s<7?1.2*(dz?1:0):-1.2*(dz?1:0);z+=(s<7?1:-1)*(dz?0:1);s=L.shoreSd(x,z)}if(s<5||land(x,z)<.7||L.lineD(x,z,L.ROADS[0].p)<6)continue;const y=land(x,z),g=at(x,z),c=[0xe5574a,0x45b8e8,0xffcf3a,0x3f9c95,0xf4a6b0][k%5];if(k%5===4){for(const s of[-1,1])g.rod([x+s*.5,y,z],[x+s*.35,y+2.2,z],.06,0xfbf4e6,.06,4);g.box(1,.1,.8,0xfbf4e6,x,y+2,z);g.box(1,.8,.1,0xe5352f,x,y+2.5,z+.35)}else{g.cyl(.05,.05,2.2,0xf7f3ea,x,y+1.1,z,0,.12,5);g.cyl(0,1.5,.6,c,x-.2,y+2.3,z,0,.12,8);g.box(.8,.06,1.8,k%2?0xfbf4e6:c,x+1.3,y+.1,z)}}
sign('OAK STREET BEACH',104,-140,1.2);
/* ================= Lincoln Park ================= */
{/* glass houses and small zoo yards */
 const cons=(x,z,w,d,h)=>{const g=winGeo.part(2),y=land(x,z)-.2;const n=8;for(let k=0;k<n;k++){const a=k/n*3.1416,b=(k+1)/n*3.1416,q=(t,e)=>[x-Math.cos(t)*w/2,y+1.4+Math.sin(t)*h,z+e*d/2];g.quad(q(a,1),q(b,1),q(b,-1),q(a,-1),k%2?0xbfe0dc:0xa9d2d0);for(const e of[-1,1])winGeo.part(9).tri([x,y+1.4,z+e*d/2],q(e>0?b:a,e),q(e>0?a:b,e),0xb4d8d6,[0,0,e]);winGeo.part(2)}winGeo.part(9).box(w,1.6,d,0xf7f3ea,x,y+.7,z);block(x-w/2,x+w/2,z-d/2,z+d/2,y+h)};cons(44,-176,9,13,5);cons(35,-176,6,9,3.4);sign('CONSERVATORY',44,-168.6,0,{h:.5});
 const pen=(x,z,w,d,c)=>{const y=(a,b)=>land(a,b),n=4;for(const[a0,b0,a1,b1]of[[x-w/2,z-d/2,x+w/2,z-d/2],[x-w/2,z+d/2,x+w/2,z+d/2],[x-w/2,z-d/2,x-w/2,z+d/2],[x+w/2,z-d/2,x+w/2,z+d/2]])for(let k=0;k<n;k++){const p=lerp(a0,a1,k/n),q=lerp(b0,b1,k/n),p2=lerp(a0,a1,(k+1)/n),q2=lerp(b0,b1,(k+1)/n),g=at(p,q);g.box(.2,1.3,.2,c,p,y(p,q)+.6,q);for(const h of[.5,1.1])g.rod([p,y(p,q)+h,q],[p2,y(p2,q2)+h,q2],.06,c,.06,4)}};pen(30,-196,18,14,0xc79a63);pen(52,-198,14,14,0xc79a63);sign('ZOO',41,-187.4,0,{h:.7,w:3});
 /* a honeycomb arch beside the lagoon */
 {const x=62,z=-206,y=land(x,z),g=at(x,z),c=0xc79a63;for(let r=0;r<5;r++)for(let k=0;k<10;k++){const f=(q,s)=>{const a=q/10*3.1416;return[x+(s-2.5)*1.3,y+Math.sin(a)*4.6,z-Math.cos(a)*4.2]};g.rod(f(k,r+(k%2?.5:0)),f(k+1,r+(k%2?0:.5)),.15,c,.15,5);g.rod(f(k,r+(k%2?.5:1)),f(k+1,r+(k%2?1:.5)),.15,c,.15,5)}}
 /* dog park toys */
 /* a painted lip along each quarter pipe of the RC ground */
for(const q of L.RCP.list)for(let u=0,i=0;u<q.L-.1;u+=2.6,i++){const e=Math.min(q.L,u+2.6),X=v=>q.a[0]+q.tx*v+q.nx*q.R,Z=v=>q.a[1]+q.tz*v+q.nz*q.R;at(X(u),Z(u)).rod([X(u),land(X(u),Z(u))+.06,Z(u)],[X(e),land(X(e),Z(e))+.06,Z(e)],.17,i%2?0xfbeee0:0xe5574a,.17,6)}
 {const q=L.DOG,c=0xc79a63,step=4;const seg=(ax,az,bx,bz)=>{const n=Math.round(Math.hypot(bx-ax,bz-az)/step);for(let i=0;i<n;i++){const x=lerp(ax,bx,i/n),z=lerp(az,bz,i/n),X=lerp(ax,bx,(i+1)/n),Z=lerp(az,bz,(i+1)/n);if(L.lineD((x+X)/2,(z+Z)/2,L.TRAILS[1].p)<3||Z>q.z1-1&&Math.abs((x+X)/2-20)<5)continue;const y=land(x,z),E_=land(X,Z),g=at(x,z);g.box(.22,1.4,.22,c,x,y+.7,z);for(const h of[.5,1.1])g.rod([x,y+h,z],[X,E_+h,Z],.07,c,.07,4)}};seg(q.x0,q.z1,q.x1,q.z1);seg(q.x0,q.z0,q.x1,q.z0);seg(q.x0,q.z0,q.x0,q.z1);seg(q.x1,q.z0,q.x1,q.z1);
  const T_=(x,z)=>land(x,z),g=at(36,-240);for(let k=0;k<3;k++)g.torus(1.5,.4,0x3f9c95,30-k*.4,T_(30,-244)+.9,-245+k,0,.4);for(let k=0;k<6;k++){const x=42+k*1.5,z=-250-k*.3;g.cyl(.07,.07,1.4,k%2?0xe5574a:0xfbeee0,x,T_(x,z)+.7,z,0,0,5)}g.box(4,.15,1.2,0xe5574a,22,T_(22,-232)+.8,-232,0,.3,.24);g.cyl(.3,.4,.9,0x8a6245,22,T_(22,-232)+.4,-232,0,0,6);g.cyl(.3,.34,1.3,0xe5352f,56,T_(56,-244)+.65,-244,0,0,9);g.ball(.32,0xe5352f,56,T_(56,-244)+1.4,-244,1,.7,1,8);for(const s of[-1,1])g.cyl(.14,.14,.2,0xffcf3a,56+s*.36,T_(56,-244)+1,-244,0,1.5708,7);sign('DOG PARK',27,-197,.1)}
 /* the corner ballpark: brick, ivy and a hand-turned scoreboard */
 {const x=-9,z=-249,y=Y,g=winGeo.part(9);for(let k=0;k<30;k++){const a=k/30*6.283,b=(k+1)/30*6.283,out=k>3&&k<13;const P=(t,r,h)=>[x+Math.cos(t)*r,y+h,z+Math.sin(t)*r*.9];if(k===22||k===23)continue;const h=out?2.6:5.4,ri=out?9.3:6.8,c=out?0x5f8a3a:0x46608f;g.quad(P(b,9.8,0),P(a,9.8,0),P(a,9.8,h),P(b,9.8,h),0xa84a3a);g.quad(P(a,ri,out?0:.8),P(b,ri,out?0:.8),P(b,9.6,h),P(a,9.6,h),out?0x4f7d3a:c)}g.cyl(8.6,8.6,.1,0x6d9c5c,x,y+.12,z,0,0,24);g.box(4.6,.06,4.6,0xc98f5e,x,y+.2,z-3,0,.785);g.box(3.2,.08,3.2,0x6d9c5c,x,y+.22,z-3,0,.785);g.box(7,3.4,.5,0x2f5f4a,x,y+5,z+9);glowGeo.box(5.6,.3,.1,0xfbf4e6,x,y+5.8,z+8.7);glowGeo.box(5.6,.3,.1,0xfbf4e6,x,y+4.8,z+8.7);sign('CLARK STREET BALLPARK',x,z-10.4,3.14,{y:y+5.6,w:8,ht:1.4,neon:1,free:1})}}
/* ================= farms and Route 66 ================= */
{const r=rng(4),barn=(x,z,yw=0)=>{const w=9,d=13;house(x,z,w,d,6,0xb23a32,{gable:4,roof:0x4a4552,plain:1});const g=at(x,z),y=land(x,z);g.box(3.4,4,.2,0xfbf0dc,x,y+2,z+6.6);g.rod([x-1.6,y+.1,z+6.75],[x+1.6,y+3.9,z+6.75],.1,0xb23a32);g.rod([x+1.6,y+.1,z+6.75],[x-1.6,y+3.9,z+6.75],.1,0xb23a32);for(const s of[0,1]){g.cyl(2,2,12+s*3,s?0x3a5f8a:0xd8cfc0,x+8.5+s*4.6,y+6+s*1.5,z-3,0,0,12);g.ball(2,s?0xc9d2dc:0x9c4f42,x+8.5+s*4.6,y+12+s*3,z-3,1,.7,1,12);post(x+8.5+s*4.6,z-3,2.1,y+13)}};
 barn(-352,-34);barn(-360,110);barn(-196,200);barn(-350,196);barn(-240,-150);house(-338,-28,6,7,4.6,0xf7f3ea,{gable:2.6,roof:0x5d4a52});house(-198,222,6,7,4.6,0xf7f3ea,{gable:2.6,roof:0x5d4a52});
 /* the cheese stop: you knew there would be one */
 {const x=-300,z=-104,y=land(x,z),g=at(x,z);house(x,z,8,7,4,0xfbf4e6,{gable:2.4,roof:0xe5352f});const q=[[-3,0,1.6],[3.4,0,2.2],[3.4,0,-2.2]].map(([a,b,c])=>[x+a,y+7.6,z+c]);const q2=q.map(p=>[p[0],p[1]+2.2,p[2]]);const c=0xffcf3a;g.quad(q[0],q[1],q2[1],q2[0],c);g.quad(q[1],q[2],q2[2],q2[1],c);g.quad(q[2],q[0],q2[0],q2[2],c);g.tri(q2[0],q2[1],q2[2],0xffe07a,[0,1,0]);for(const[a,b]of[[1,8.4],[2.2,9.2],[0,9]])g.ball(.36,0xd99a1e,x+a,y+b,z+2.05,1,1,.4,7);sign('CHEESE',x,z+4.4,0,{h:4.2,w:4.4,free:1,bg:'#a8322a'})}
 /* diner */
 {const x=-240,z=134,y=land(x,z);house(x,z,13,6,3.6,0xc9d2dc,{plain:1,roof:0xe5352f});const g=at(x,z);g.box(13.2,.4,6.2,0xe5352f,x,y+1.4,z);for(const s of[-1,1])g.box(11,1.1,.1,0x2f5f7a,x,y+2.4,z+s*3.05);for(let k=0;k<5;k++){g.cyl(.3,.3,.7,0xe5352f,x-5+k*2.4,y+.4,z-4.4,0,0,8)}sign('ROUTE 66 DINER',x,z-3.2,3.14,{y:y+4.6,w:8,ht:1.7,neon:1,free:1})}
 sign('BEGIN ROUTE 66',52.8,95.4,1.5708,{h:.9,w:3.6});sign('CORN MAZE',-212.4,32,-1.2);sign('THE BACK FORTY',-341,96,0,{w:6});sign('WELCOME TO WISCONSIN',-262,-117,2.6,{w:7});sign('DEVIL’S LAKE',-420,-88,2.4);sign('INDIANA',196,356,-2.2);sign('SAND NEXT 20 BLOCKS',52,276,2.6,{w:6.4})}
/* ================= Devil's Lake ================= */
{/* the doorway and the balanced rock, on the south end of the east bluff */
 const Q=0xc07f92,Q2=0xa3667f,Q3=0xd9a3a0,box=(g,w,h,d,c,x,y,z,a,b)=>g.box(w,h,d,c,x,y,z,a,b||0);
 {const x=-399,z=-148,y=land(x,z)-1,g=at(x,z);for(const s of[-1,1])for(let k=0;k<4;k++)box(g,2.4-k*.2,2.6,2.6-k*.1,k%2?Q:Q3,x+s*(2.2-k*.10),y+1.4+k*2.4,z,k*.06*s,k*.5);box(g,5.4,1.7,2.8,Q2,x+.3,y+11.2,z,0,.12);box(g,3,1.3,2.2,Q3,x-1,y+12.6,z,.06,.4);for(const s of[-1,1])post(x+s*2.2,z,1.3,y+10);sign('DEVIL’S DOORWAY',x+6,z+5,.8)}
 {const x=-400,z=-122,y=land(x,z)-.8,g=at(x,z);g.cyl(1.5,2,2.6,Q2,x,y+1.3,z,0,0,6);g.cyl(2.1,.55,5,Q,x,y+5,z,.06,.04,6);g.cyl(1.4,2.1,1.6,Q3,x+.1,y+8.2,z,.06,.04,6);post(x,z,1.4,y+8);sign('BALANCED ROCK',x+4,z+5,.6)}
 /* the dive prow */
 {const[x,z]=L.PROW,y=land(x-4,z);const g=at(x,z);sign('LOOK BEFORE YOU LEAP',x-8,z-7,1.2,{w:6})}
 /* north shore: a log-and-stone shelter, docks, a swim raft, tents */
 {const x=-446,z=-104,y=land(x,z);house(x,z,14,7,4,0x8a6248,{gable:3.4,roof:0x4f5f4a});const g=at(x,z);g.box(2,9,2,0xb9748a,x+5,y+4,z)}
 const dock=(x,z,yw,l,wy)=>{const g=at(x,z).at(x,wy,z,yw);g.box(2,.2,l,0xb98a5a,0,.55,-l/2);for(let k=0;k<=l/3;k++)for(const s of[-1,1])g.cyl(.1,.1,1.8,0x7a5a42,s*.95,0,-k*3,0,0,5);g.pop()};
 dock(-448,-124,0,14,L.DL.y);dock(-466,-276,3.14,12,L.DL.y);{const g=at(-452,-248);g.box(3.4,.3,3.4,0xb98a5a,-452,14.3,-248);g.box(.1,1.6,.1,0xc9c6c4,-450.5,15.2,-248)}
 for(const[x,z,c]of[[-420,-100,0x3f9c95],[-424,-94,0xe5574a],[-434,-102,0xffcf3a],[-478,-290,0x45b8e8],[-470,-294,0xe5574a]]){const y=land(x,z);at(x,z).cyl(0,2.1,2,c,x,y+1,z,0,0,4,.6)}
 /* ================= the Chain ================= */
 const r=rng(31),CW=[0xf2ead8,0xc8412f,0x5f9aa0,0x8fae7f,0x7a5340,0xd9b98c];
 L.CHAIN.forEach(([cx,cz,rx,rz,nm],i)=>{for(let k=0;k<12;k++){const a=k*.524+i*1.3;let R=Math.max(rx,rz)*.8;while(L.chainSd(cx+Math.cos(a)*R,cz+Math.sin(a)*R)<9&&R<64)R+=1;const x=cx+Math.cos(a)*R,z=cz+Math.sin(a)*R;if(R>60||L.lineD(x,z,L.ROADS[2].p)<10||L.PADS.some(p=>Math.hypot(p.x-x,p.z-z)<11)||!isFree(x,z,9,9)||L.chainSd(x,z)<7||L.inCity(x,z,2)||z<Z0+12)continue;own(x-5,x+5,z-5,z+5);house(x,z,5.6,6,3.4+r()*1.4,CW[r()*6|0],{gable:2.4+r(),roof:[0x4a5560,0x4f5f4a,0x7a4038][r()*3|0]});let q=R;while(L.chainSd(cx+Math.cos(a)*q,cz+Math.sin(a)*q)>.5)q-=.5;if(r()<.8)dock(cx+Math.cos(a)*q,cz+Math.sin(a)*q,Math.atan2(Math.cos(a),Math.sin(a)),8,L.CHAINY)}});
 {const x=-84,z=-311,y=land(x,z);house(x,z,11,7,4,0x7a5340,{gable:3,roof:0x4f5f4a});sign('SUPPER CLUB',x+5.7,z,1.5708,{y:y+3.2,w:5.6,ht:1.3,neon:1,free:1});sign('CHAIN O’ LAKES',-100,-272,.3)}
 for(const[a,b,q]of L.ISLETS){const g=at(a,b),y=land(a,b);g.geo(lump.rock[0],0x857c80,a+1.4,y+.2,b,1.3,.8,1.1)}}
/* ================= the dunes ================= */
{const x=484,z=336,y=Math.min(...[0,1,2,3,4,5,6,7].map(k=>land(484+Math.cos(k*.785)*12,336+Math.sin(k*.785)*12)))-.6,g=winGeo.part(9),c=0xcfc6bc,n=14;/* the great cooling tower that everyone mistakes for something worse */
 const R=t=>12.5*(1-.42*Math.sin(Math.min(1,t*1.18)*1.9)*(t<.95?1:.98))+(t>.8?(t-.8)*7:0);for(let k=0;k<n;k++){const a=k/n,b=(k+1)/n,m=24;for(let i=0;i<m;i++){const p=i/m*6.283,q=(i+1)/m*6.283,V_=(t,u)=>[x+Math.cos(u)*R(t),y+t*50,z+Math.sin(u)*R(t)];g.quad(V_(a,q),V_(a,p),V_(b,p),V_(b,q),i%3?c:0xbdb3aa);if(k>n-3)g.quad(V_(b,q),V_(b,p),V_(a,p),V_(a,q),0x8f867f)}}post(x,z,12.5,y+50);
 for(let k=0;k<7;k++)JETS.push([x+(k%3-1)*3,y+50,z+((k*5)%3-1)*3,k/7,3,5,-2]);
 /* the glass House of Tomorrow, twelve-sided, left over from the 1933 fair */
 {const X=252,Z=346,Q=land(X,Z)-.5;for(const[r,y0,h]of[[4.8,0,2.6],[4,2.6,2.8],[2.7,5.4,2.4]]){winGeo.part(r===4.8?9:2).cyl(r,r,h,r===4.8?0xf7f3ea:0x8fc0cc,X,Q+y0+h/2,Z,0,0,12);winGeo.part(9).cyl(r+.5,r+.5,.25,0xf7f3ea,X,Q+y0+h,Z,0,0,12)}winGeo.cyl(.4,.4,9.6,0xc9c2b8,X,Q+4.6,Z,0,0,8);winGeo.part(9).cyl(4.7,5.4,9,0xe6dfd2,X,Q-4.4,Z,0,0,12);post(X,Z,4.8,Q+7);sign('HOUSE OF TOMORROW 1933',X+3,Z+8,.4,{w:7})}
 sign('MOUNT BALDY',412,352,-.2);sign('INDIANA DUNES',306,356,.2);
 for(let k=0;k<16;k++){const x=334+k*3,z=355+Math.sin(k*.5)*1.4,y=land(x,z);at(x,z).box(.12,1.5,.12,0xb9785a,x,y+.6,z);if(k<15){const X=x+3,Z=355+Math.sin((k+1)*.5)*1.4,q=land(X,Z);for(const h of[.4,.8,1.2])at(x,z).rod([x,y+h,z],[X,q+h,Z],.05,0xb9785a,.05,3)}}
 for(const[x,z,c]of[[232,352,0x9fb0ae],[372,380,0xf4c8b0],[214,376,0xd9cdb8]]){if(land(x,z)>2)house(x,z,6,6,4.4,c,{gable:0,roof:0x4a5560})}}
/* ================= skiing: two lodges, two lifts, marker poles on the way across ================= */
export const CHAIRS=[];
for(const[i,s]of L.SKI.entries()){const[x,z]=s.lodge,top=s.pk,dx=top[0]-x,dz=top[1]-z,l=Math.hypot(dx,dz),ux=dx/l,uz=dz/l,sx=-uz,sz=ux,wide=Math.abs(sx)>.7,lx=x-ux*3+sx*15,lz=z-uz*3+sz*15,C=[0x8a5a3a,0x7a4a34][i];
 {house(lx,lz,wide?13:8,wide?8:13,4.8,C,{gable:3.4,roof:0xf4f7fc,plain:1});const g=at(lx,lz),y=land(lx,lz);for(const q of[-3.6,0,3.6])g.box(wide?1.6:.1,1.7,wide?.1:1.6,0xffd98a,lx+(wide?q:-ux*0+4.06*Math.sign(ux||1)),y+2.3,lz+(wide?4.06*Math.sign(uz||1):q))}
 sign(s.n.toUpperCase(),x+sx*-7-ux*3,z+sz*-7-uz*3,Math.atan2(ux,uz)+.35,{w:6});
 const n=Math.max(6,Math.round(l/13)),A=[x+sx*2+ux*4,z+sz*2+uz*4],B=[top[0]-ux*5+sx*3,top[1]-uz*5+sz*3];const cab=[];CHAIRS.push({n:s.n,p:cab,top:s.runs[0]});let pr=null;for(let k=0;k<=n;k++){const t=k/n,X=lerp(A[0],B[0],t),Z=lerp(A[1],B[1],t),Y=Math.max(land(X,Z),waterY(X,Z)??-99),g=at(X,Z);cab.push([X+sx*1.8,Y+8.6,Z+sz*1.8]);if(k&&k<n&&L.runD(X,Z)<6.5){/* no towers in the middle of a run: the cable just carries on over */}else{g.cyl(.22,.3,9.4,0x5a6a72,X,Y+4,Z,0,0,6);g.rod([X-sx*1.9,Y+8.6,Z-sz*1.9],[X+sx*1.9,Y+8.6,Z+sz*1.9],.14,0x5a6a72,.14,5);post(X,Z,.3,Y+8)}
  if(pr)for(const e of[-1,1]){const P=t=>[lerp(pr[0],X,t)+sx*1.8*e,lerp(pr[1],Y,t)+8.6-Math.sin(t*3.14)*.8,lerp(pr[2],Z,t)+sz*1.8*e];g.rod(P(0),P(.5),.045,0x2a2834,.045,3);g.rod(P(.5),P(1),.045,0x2a2834,.045,3);const c=P(e>0?.3:.75),a=Math.atan2(sx,sz),K=[0xe5352f,0xffcf3a][i];g.rod(c,[c[0],c[1]-2,c[2]],.04,0x2a2834,.04,3);g.box(1.7,.1,.5,K,c[0],c[1]-2.1,c[2],0,a);g.box(1.7,.6,.08,K,c[0]-ux*.25,c[1]-1.75,c[2]-uz*.25,0,a)}pr=[X,Y,Z]}
 const r=s.runs[0];for(let k=7,o=0;k<r.length-5;k+=5,o++){const a=r[k-1],b=r[k],q=Math.hypot(b[0]-a[0],b[1]-a[1])||1,nx=-(b[1]-a[1])/q,nz=(b[0]-a[0])/q,e=(o%2?1:-1)*4.6,X=b[0]+nx*e,Z=b[1]+nz*e,Y=land(X,Z),g=at(X,Z),c=o%2?0xe5352f:0x2f6fd0;for(const p of[-1.1,1.1])g.rod([X+nx*p,Y-.3,Z+nz*p],[X+nx*p,Y+1.7,Z+nz*p],.05,c,.05,4);const Q=(p,h)=>[X+nx*p,Y+h,Z+nz*p];g.quad(Q(-1.1,.9),Q(1.1,.9),Q(1.1,1.6),Q(-1.1,1.6),c);g.quad(Q(-1.1,1.6),Q(1.1,1.6),Q(1.1,.9),Q(-1.1,.9),c)}}
{const g=at(-457,-290);for(const[x,t,s]of[[-476,'SNOWMOBILES TO SUNBURST',1],[-438,'SNOWMOBILES TO CASCADE',-1]])sign(t,x,-284,s*.5,{w:6});
 for(let k=2;k<L.LINK.length-2;k+=3){const a=L.LINK[k-1],b=L.LINK[k],q=Math.hypot(b[0]-a[0],b[1]-a[1])||1,nx=-(b[1]-a[1])/q,nz=(b[0]-a[0])/q;for(const e of[-6.4,6.4]){const x=b[0]+nx*e,z=b[1]+nz*e,y=land(x,z);if(waterY(x,z)!==null)continue;at(x,z).rod([x,y-.3,z],[x,y+1.5,z],.05,0xf28a2a,.05,4).box(.34,.34,.05,0xf28a2a,x,y+1.5,z)}}}
/* ================= helipads, kickers, stars ================= */
for(const p of L.PADS){let y=floorAt(p.x,p.z,p.roof?400:20);p.y=y+.12;const g=winGeo.part(9);g.cyl(4.6,4.6,.24,0x4a4658,p.x,y+.1,p.z,0,0,24);g.torus(3.9,.12,0xffcf3a,p.x,y+.24,p.z,1.5708,0,0,6.283,28,4);g.box(.5,.05,3.4,0xfbf4e6,p.x-1,y+.25,p.z);g.box(.5,.05,3.4,0xfbf4e6,p.x+1,y+.25,p.z);g.box(1.6,.05,.5,0xfbf4e6,p.x,y+.25,p.z);for(let k=0;k<8;k++){const a=k*.7854;glowGeo.ball(.16,k%2?0x7fffb0:0xffd76a,p.x+Math.cos(a)*4.5,y+.3,p.z+Math.sin(a)*4.5,1,1,1,5)}if(!p.roof){g.rod([p.x+6,y-1,p.z-5],[p.x+6,y+4.4,p.z-5],.07,0xf7f3ea,.05,5);g.cyl(.12,.42,1.8,0xf26a1b,p.x+6.9,y+4.2,p.z-5,0,1.4,8)}}
/* earth and sand jumps: a fine patch of the same ground, drawn with the same ink as the land around it, then stones, roots and grass */
{const P=[],Nn=[],C=[],Kd=[],ix=[],DI=[.60,.44,.29],DD=[.47,.33,.22];for(const k of L.KICKS){if(!k.nat)continue;const kd=k[6],sand=kd==='sand',st=sand?.8:.5,hw=k[5]*1.45,B=k[3]*(sand?1:.62)+1.2,fx=-Math.sin(k[2]),fz=-Math.cos(k[2]),nu=Math.ceil((k[3]+B+1)/st),nv=Math.ceil(hw*2/st),b0=P.length/3,Q=(u,v)=>[k[0]+fx*u+fz*v,k[1]+fz*u-fx*v],Y=(x,z)=>land(x,z)+L.moundH(k,x,z);
  for(let i=0;i<=nu;i++)for(let j=0;j<=nv;j++){const u=-k[3]-1+i*(k[3]+B+1)/nu,v=-hw+j*2*hw/nv,[x,z]=Q(u,v),h=L.moundH(k,x,z),e=.35,a=Y(x-e,z)-Y(x+e,z),b=Y(x,z-e)-Y(x,z+e),l=Math.hypot(a,2*e,b),c=colorAt(x,z).map(q=>q/255);P.push(x,land(x,z)+(h>.03?h+.05:-.4),z);Nn.push(a/l,2*e/l,b/l);
   const m=noise(x*.7,z*.7),lane=(1-sm(.30,.62,Math.abs(v)/k[5]+(m-.5)*.35))*sm(.03,.3,h),face=u>-.1?sm(.2,.8,h)*(1-sm(.6,1.1,Math.abs(v)/k[5])):0,w=sand?0:kd==='tour'?Math.max(.8*sm(.03,.25,h),face):kd==='berm'?Math.max(.55*sm(.05,.4,h),lane,face):Math.max(lane,face),d=face>lane?DD:DI,s=.9+.2*m;C.push(...c.map((q,n)=>lerp(q,d[n]*s,w)*(sand&&u>0?.95:1)));Kd.push(sand?2:w>.5?5:0)}
  const w=nv+1;for(let i=0;i<nu;i++)for(let j=0;j<nv;j++){const a=b0+i*w+j;ix.push(a,a+1,a+w,a+1,a+w+1,a+w)}
  const g=at(k[0],k[1]),R=rng(Math.abs(k[0]*7+k[1])|0),on=(u,v,o=0)=>{const[x,z]=Q(u,v);return[x,Y(x,z)+o,z]};
  if(sand){for(let q=0;q<9;q++){const s=q%2?1:-1,[x,y,z]=on(-k[3]*.5+R()*k[3]*1.2,s*k[5]*(1+R()*.35));for(let i=0;i<8;i++){const a=i*2.4,c=Math.cos(a),e=Math.sin(a),h=.7+R()*.5;g.tri([x+c*.12-.05,y-.1,z+e*.12],[x+c*.12+.05,y-.1,z+e*.12+.04],[x+c*.5,y+h,z+e*.5],i%2?0x9fae62:0xc3bd72,[c*.4,.8,e*.4])}}continue}
  if(kd==='tour'){/* tyres mark the edges of the big ones */for(const s of[-1,1])for(let u=-k[3]*.8;u<1;u+=k[3]*.45){const[x,y,z]=on(u,s*k[5]*1.12,.28);g.cyl(.62,.62,.42,0x26232c,x,y,z,0,0,14);g.cyl(.34,.34,.44,s>0?0xfbf6ee:0xe5352f,x,y,z,0,0,12)}continue}
  /* boulders shoulder the lip and the drop; the riding line stays clean */
  const QZ=kd==='dirt'?[0xb9748a,0xd9a3a0,0x9a6480]:[0x9a8a70,0xb0a080,0x857560];for(let q=0;q<(kd==='dirt'?11:5);q++){const s=q%2?1:-1,u=q<4?-.2+R()*1.6:-k[3]*.85+R()*(k[3]+B*.9),v=s*k[5]*(q<4?.78+R()*.25:.95+R()*.45),z_=.38+R()*(q<4?.75:.45),[x,y,z]=on(u,v,-.12);g.geo(lump.rock[q%2],QZ[q%3],x,y+z_*.12,z,z_*(1+R()*.5),z_*(.7+R()*.3),z_,R()*.5,R()*6.28,R()*.4)}
  if(kd==='dirt'){/* roots run across the drop, an old log holds one side, ferns fill in the rest */
   for(let q=0;q<4;q++){let p=on(.35+q*.5,-k[5]*.8,.02);for(let i=1;i<=7;i++){const n=on(.35+q*.5+Math.sin(i*1.3+q*2)*.28,-k[5]*.8+i*k[5]*1.6/7,i%3?.03:-.05);g.rod(p,n,.075-.006*i,0x6b4a36,.07-.006*i,5);p=n}}
   const s=R()<.5?-1:1,a=on(-k[3]*.75,s*k[5]*1.12,.12),b=on(.2,s*k[5]*.98,.10);g.rod(a,b,.30,0x6e5442,.24,8);g.cyl(.25,.25,.05,0xc9a679,a[0],a[1],a[2],1.5708,k[2],8);g.rod(on(-k[3]*.4,s*k[5]*1.05,.2),on(-k[3]*.3,s*k[5]*1.3,.9),.08,0x6e5442,.03,5);
   for(let q=0;q<9;q++){const s2=q%2?1:-1,[x,y,z]=on(-k[3]*.9+R()*(k[3]+B),s2*k[5]*(1.05+R()*.4)),c0=q%3?0x5f9a4a:0x7db455;for(let i=0;i<7;i++){const a=i*.9+q,c=Math.cos(a),e=Math.sin(a);g.tri([x-e*.07,y,z+c*.07],[x+e*.07,y,z-c*.07],[x+c*.62,y+.42+R()*.2,z+e*.62],c0,[c*.3,.9,e*.3]);g.tri([x+e*.07,y,z-c*.07],[x-e*.07,y,z+c*.07],[x+c*.62,y+.42,z+e*.62],c0,[c*.3,.9,e*.3])}}}
  else for(let q=0;q<14;q++){const s2=q%2?1:-1,[x,y,z]=on(-k[3]+R()*(k[3]+B),s2*k[5]*(.95+R()*.4));for(let i=0;i<5;i++){const a=i*1.26+q,c=Math.cos(a),e=Math.sin(a);g.tri([x-.06,y-.05,z],[x+.06,y-.05,z],[x+c*.3,y+.5+R()*.3,z+e*.3],q%3?0xb0a552:0x8c9440,[c*.3,.9,e*.3])}}}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(Nn,3));g.setAttribute('color',new THREE.Float32BufferAttribute(C,3));g.setAttribute('kind',new THREE.Float32BufferAttribute(Kd,1));g.setIndex(ix);const m=lm.clone();m.uniforms=U;m.side=THREE.DoubleSide;const q=new THREE.Mesh(g,m);q.frustumCulled=false;scene.add(q)}
for(const k of L.KICKS){if(k.nat)continue;const kd=k[6]==='pier'?'wood':k[6],g=at(k[0],k[1]),sg=k.two?[1,-1]:[1],n=8;
 if(kd==='diy'){/* two sheets of ply leaned on whatever was on the corner */
  const fx=-Math.sin(k[2]),fz=-Math.cos(k[2]),y0=land(k[0],k[1]),hw=k[5];for(const D of sg){const P=(t,v,o=0)=>{const x=k[0]+D*fx*(t-1)*k[3]+D*fz*v*hw,z=k[1]+D*fz*(t-1)*k[3]-D*fx*v*hw;return[x,land(x,z)+k[4]*Math.pow(t,1.55)+.10+o,z]};
   for(let i=0;i<n;i++){const a=i/n,b=(i+1)/n;for(let q=0;q<2;q++){const v0=-1+q+.015,v1=q-.015,c=[[0xd2a871,0xc4985f],[0xc99d64,0xd8b07c]][q][D>0?0:1];g.quad(P(b,v0),P(b,v1),P(a,v1),P(a,v0),c,[-fx*.3*D,1,-fz*.3*D]);g.quad(P(a,v0,-.09),P(a,v1,-.09),P(b,v1,-.09),P(b,v0,-.09),0x9a7248,[0,-1,0])}for(const s of[-1,1]){g.quad(P(a,s,-.09),P(b,s,-.09),P(b,s),P(a,s),0x8a6440,[fz*s*D,0,-fx*s*D]);g.quad(P(a,s),P(b,s),P(b,s,-.09),P(a,s,-.09),0x8a6440,[-fz*s*D,0,fx*s*D])}}
   /* a spray-painted arrow, and duct tape */
   const ar=[[.34,-.10],[.34,.10],[.62,.10],[.62,-.10]].map(q=>P(q[0],q[1],.03));g.quad(ar[3],ar[2],ar[1],ar[0],0xf26a1b,[-fx*.3*D,1,-fz*.3*D]);g.tri(P(.78,0,.03),P(.60,.24,.03),P(.60,-.24,.03),0xf26a1b,[-fx*.3*D,1,-fz*.3*D]);g.quad(P(.99,-1,.02),P(.99,1,.02),P(.93,1,.02),P(.93,-1,.02),0xb9bec6,[0,1,0]);
   /* bricks and a milk crate hold up the middle */
   for(const s of[-.7,.7]){const p=P(.52,s,-.1),h=p[1]-land(p[0],p[2]);if(h>.15)g.box(.5,h,.5,s>0?0xb5654a:0x2f6f9c,p[0],p[1]-h/2,p[2],0,k[2])}}
  const i0=Math.abs(Math.round(k[0]*3+k[1]))%3,S=v=>[k[0]+fz*v,k[1]-fx*v];for(const v of[-hw*.62,0,hw*.62]){const[x,z]=S(v),H=k[4]-.08,mail=(i0+(v>0?1:v<0?2:0))%2;g.at(x,y0,z,k[2]);
   if(mail){const b=0x2c5fae;for(const a of[-.32,.32])for(const c of[-.3,.3])g.box(.1,.22,.1,0x24407a,a,.11,c);g.box(.86,H*.66,.8,b,0,.2+H*.33,0);g.cyl(.4,.4,.86,b,0,.2+H*.66,0,0,1.5708,14);g.box(.62,.12,.06,0x1c2c50,0,.2+H*.74,-.40,.3);g.box(.88,.16,.82,0xfbf6ee,0,.2+H*.42,0);g.box(.89,.06,.83,0xd8322b,0,.2+H*.30,0);g.box(.3,Math.max(.02,H-(.6+H*.66)),.3,0x8a6440,0,(H+.6+H*.66)/2,0)}
   else{const c=v===0?0x5f7f6a:0x7f8790;g.cyl(.46,.36,H*.80,c,0,H*.40,0,0,0,12);for(let q=1;q<4;q++)g.torus(.40+q*.02,.025,0x4a5058,0,H*.2*q,0,1.5708,0,0,6.283,14,4);g.cyl(.2,.52,.16,0x5a626a,0,H*.84,0,0,0,12);g.box(.16,Math.max(.03,H*.12),.16,0x4a5058,0,H*.95,0)}g.pop()}
  continue}
 const c={wood:0xc79a63,dirt:0xb98552,sand:0xecd3a0}[kd],c2={wood:0x9a7248,dirt:0x96683f,sand:0xcdb07c}[kd],fx=-Math.sin(k[2]),fz=-Math.cos(k[2]),LY=k[6]==='pier'?()=>k.y:land;for(const D of sg){const P=(t,v,y)=>{const x=k[0]+D*fx*(t-1)*k[3]+D*fz*v*k[5],z=k[1]+D*fz*(t-1)*k[3]-D*fx*v*k[5];return[x,(y===undefined?LY(x,z)+k[4]*Math.pow(t,1.55)+.10:LY(x,z)-(kd==='sand'?7:.8)),z]};
 for(let i=0;i<n;i++){const a=i/n,b=(i+1)/n;for(let q=-1;q<1;q+=.25)g.quad(P(b,q),P(b,q+.25),P(a,q+.25),P(a,q),i%2?{wood:0xb98a55,dirt:0xa87446,sand:0xe0c48c}[kd]:c,[-fx*.3*D,1,-fz*.3*D]);for(const s of[-1,1]){const l=P(a,s),m=P(b,s),q=P(a,s,0),w=P(b,s,0);g.quad(q,w,m,l,c2);g.quad(l,m,w,q,c2)}}if(!k.two){const a=P(1,-1),b=P(1,1),A_=P(1,-1,0),B_=P(1,1,0);g.quad(a,b,B_,A_,c2);g.quad(A_,B_,b,a,c2)}}}
/* ================= Thunder Acres ================= */
{const A=L.ARENA,NV=0x24324f,OR=0xf26a1b,W_=0xfbf6ee,wood=0x9a6a42;
 /* bleachers down both long sides */
 for(const s of[-1,1])for(let k=0;k<7;k++){const z=A.z+s*(A.rz+9+k*1.5),y=A.y+1.6+k*.85,g=at(A.x-20,z),h=at(A.x+20,z);for(const[q,x]of[[g,A.x-18.5],[h,A.x+18.5]]){q.box(36,.22,1.3,k%2?0xb8bcc6:0xd6d9de,x,y,z);q.box(36,y-A.y+3,.12,k%3?0x3a4660:0x2f3a52,x,(y+A.y-3)/2,z-s*.6)}}
 for(const s of[-1,1]){const z=A.z+s*(A.rz+19.6);for(let i=0;i<=8;i++){const x=A.x-36+i*9,g=at(x,z);g.rod([x,A.y-1,z],[x,A.y+11,z],.12,0xb8bcc6,.1,6);const c=[OR,0xffcf3a,0x45b8e8,W_][i%4];g.quad([x,A.y+10.9,z],[x+2.8,A.y+10.4,z],[x+2.8,A.y+8.9,z],[x,A.y+9.1,z],c);g.quad([x,A.y+9.1,z],[x+2.8,A.y+8.9,z],[x+2.8,A.y+10.4,z],[x,A.y+10.9,z],c)}}
 /* floodlights */
 for(const a of[.62,2.52,-.62,-2.52]){const x=A.x+Math.sin(a+1.5708)*(A.rx+8),z=A.z-Math.cos(a+1.5708)*(A.rz+7)*1.0,g=at(x,z),y=A.y;g.rod([x,y-2,z],[x,y+19,z],.34,0x7f8790,.22,8);const yw=Math.atan2(A.x-x,A.z-z);g.box(5.2,2.6,.4,0x2a2834,x,y+20,z,0,yw);for(let i=0;i<8;i++){const u=(i%4-1.5)*1.2,v=(i>>2)*1.15-.55;glowGeo.ball(.46,0xfff6d8,x+Math.cos(yw)*u+Math.sin(yw)*.3,y+20+v,z-Math.sin(yw)*u+Math.cos(yw)*.3,1,1,.5,7)}post(x,z,.6,y+19)}
 /* the gate: two tractor tyres, a sign you can read from the road */
 {const x=A.x+A.rx+1,g=at(x,A.z);for(const s of[-1,1]){const z=A.z+s*9.5;g.cyl(2.5,2.5,1.7,0x26232c,x,A.y+1.5,z,0,1.5708,20);for(let i=0;i<20;i++){const a=i*.314;g.box(1.75,.3,.42,0x3a3642,x,A.y+1.5+Math.cos(a)*2.52,z+Math.sin(a)*2.52,a)}g.cyl(1.35,1.35,1.74,OR,x,A.y+1.5,z,0,1.5708,16);g.rod([x,A.y,z],[x,A.y+11,z],.32,wood,.26,7);post(x,z,2.2,A.y+4)}g.box(.5,.5,19.4,wood,x,A.y+10.8,A.z);sign('THUNDER ACRES',x,A.z,1.5708,{y:A.y+7.6,w:14.5,ht:3,free:1,bg:'#c8441c'});sign('TRUCKS THIS WAY',-377,131,.3,{w:5.4,h:1.6})}
 /* announcer's box and stacks of tyres round the inside */
 {const x=A.x,z=A.z-A.rz-21,g=at(x,z);g.box(9,3.4,4,0xb5432f,x,A.y+12,z);g.box(7.6,1.7,.2,0x2b3a52,x,A.y+12.3,z+2.05);g.box(10,.4,5,W_,x,A.y+13.9,z);for(const s of[-1,1])g.rod([x+s*3.8,A.y-2,z],[x+s*3.8,A.y+10.4,z],.24,0x7f8790,.24,6)}
 for(let i=0;i<30;i++){const a=i/30*6.2832+.1,x=A.x+Math.cos(a)*A.rx*.83,z=A.z+Math.sin(a)*A.rz*.83;if(x>A.x&&Math.abs(z-A.z)<13)continue;const y=land(x,z),g=at(x,z);for(let k=0;k<(i%3?1:2);k++)g.cyl(.62,.62,.42,k?0xe5352f:0x26232c,x,y+.2+k*.42,z,0,0,12)}}
/* the cars themselves */
const wreckMesh=(()=>{const mk=bus=>{const g=new Geo(),K=0x26232c,G_=0x2a3444;if(bus){g.box(2.4,2.0,9.2,0xffffff,0,1.3,0);g.box(2.44,.62,7.6,G_,0,1.72,.3);g.box(2.2,.9,.1,G_,0,1.7,-4.62);g.box(2.46,.14,9.25,K,0,1.1,0);g.box(2.3,.18,8.6,0xe9e2d2,0,2.34,0);for(const z of[-3,2.9])for(const s of[-1,1])g.cyl(.48,.48,.24,K,s*1.14,.46,z,0,1.5708,11)}else{g.loft([[-2.1,.62,.001,.001],[-2.05,.62,.82,.27],[-1.1,.70,.92,.32],[1.3,.70,.92,.33],[2.1,.66,.84,.27],[2.12,.66,.001,.001]].map(q=>[...q,4]),0xffffff,14);g.loft([[-1.05,1.04,.001,.001],[-.62,1.14,.72,.28],[.7,1.16,.72,.30],[1.35,1.0,.001,.001]].map(q=>[...q,3]),G_,12);g.box(1.2,.05,1.1,0xffffff,0,1.45,.05);for(const z of[-1.3,1.35])for(const s of[-1,1]){g.cyl(.36,.36,.2,K,s*.84,.36,z,0,1.5708,11);g.cyl(.18,.18,.22,0xd6d9de,s*.84,.36,z,0,1.5708,9)}}return g.build()};
 return[0,1].map(b=>{const l=L.WRECKS.filter(c=>+c.bus===b),m=new THREE.InstancedMesh(mk(b),ink({cut:1}),l.length);l.forEach((c,i)=>{c.i=i;m.setColorAt(i,new THREE.Color().setHex(b?0xf2b134:[0x5f8fd0,0xe5574a,0x7fae6a,0xd9c7a0,0x8f6fb0,0x45a8a8,0xc9803f,0xb8bcc6][i%8],THREE.LinearSRGBColorSpace))});m.frustumCulled=false;m.list=l;scene.add(m);return m})})();
const WM=new THREE.Matrix4(),WQ=new THREE.Quaternion(),WY=new THREE.Vector3(0,1,0),WP=new THREE.Vector3(),WS=new THREE.Vector3();
export function wreckStep(dt,x,z){const d=Math.hypot(x-L.ARENA.x,z-L.ARENA.z),on=d<420;for(const m of wreckMesh){m.visible=on;if(!on)continue;let ch=!m.done;m.done=1;for(const c of m.list){if(d>150&&c.to<1)c.to=1;if(Math.abs(c.s-c.to)>.002){c.s+=(c.to-c.s)*(1-Math.exp(-dt*11));ch=true}m.setMatrixAt(c.i,WM.compose(WP.set(c.x,land(c.x,c.z)-.02,c.z),WQ.setFromAxisAngle(WY,c.yaw+(1-c.s)*.12*(c.i%2?1:-1)),WS.set(1+(1-c.s)*.24,c.s,1+(1-c.s)*.10)))}if(ch)m.instanceMatrix.needsUpdate=true}}
/* ================= the slide in left field ================= */
export const SLIDE=(()=>{const B=L.BP,a=-.44,d=[Math.sin(a),-Math.cos(a)],e=[Math.cos(a),Math.sin(a)],Q=(r,l,h)=>new THREE.Vector3(B.x+d[0]*r+e[0]*l,B.y+h,B.z+d[1]*r+e[1]*l),
  c=new THREE.CatmullRomCurve3([[75,-1,25.2],[74.6,3,24.2],[73.4,7,21.6],[71.6,6.6,18.8],[70.4,1,16.6],[69.4,-5.6,14.2],[67.6,-7,11.8],[65.8,-2,9.6],[64.4,3.4,7.9],[62.6,3.6,6.8],[61,1,5.9]].map(p=>Q(...p))),n=84,P=c.getSpacedPoints(n),tub=Q(58.4,-1.4,0),g=at(P[40].x,P[40].z),SL=new Geo(),R=1.55,UPV=new THREE.Vector3(0,1,0);
  let prev=null;for(let i=0;i<=n;i++){const t=c.getTangentAt(i/n),s=new THREE.Vector3().crossVectors(t,UPV).normalize(),u=new THREE.Vector3().crossVectors(s,t).normalize(),ring=[];for(let k=0;k<=8;k++){const q=(-.5+k/8)*3.5;ring.push(P[i].clone().addScaledVector(s,Math.sin(q)*R).addScaledVector(u,-Math.cos(q)*R+R*.98).toArray())}
   if(prev){const col=(i/4|0)%2?0xffd23f:0xfff3c4;for(let k=0;k<8;k++){SL.quad(prev[k],prev[k+1],ring[k+1],ring[k],col);SL.quad(ring[k],ring[k+1],prev[k+1],prev[k],(i/4|0)%2?0xf2b632:0xffd23f)}for(const k of[0,8])SL.rod(prev[k],ring[k],.13,0xe5352f,.13,5)}prev=ring;
   if(i%14===7){const p=P[i];g.rod([p.x,B.y+1,p.z],[p.x,p.y-.2,p.z],.24,0x2f6f5f,.2,6)}}
  {const m=new THREE.Mesh(SL.build(),ink({glow:.68}));m.matrixAutoUpdate=false;scene.add(m)}
  /* his perch: a striped popcorn stand on legs */
  {const p=Q(77.6,-2.2,0),x=p.x,z=p.z,y=B.y+24.4;g.cyl(4.1,4.1,.5,0x1f3358,x,y,z,0,0,18);for(let i=0;i<6;i++){const q=i*1.047;g.rod([x+Math.cos(q)*3.4,B.y-1,z+Math.sin(q)*3.4],[x+Math.cos(q)*3.4,y,z+Math.sin(q)*3.4],.3,0x2f6f5f,.26,6)}
   const bx=x+d[0]*1.6,bz=z+d[1]*1.6;for(let i=0;i<14;i++){const q=i/14*6.2832;g.at(bx+Math.cos(q)*2.1,y+.2,bz+Math.sin(q)*2.1,-q);g.box(.16,2.6,.98,i%2?0xe5352f:0xfbf6ee,0,1.3,0);g.pop()}g.cyl(0,3.1,1.9,0xe5352f,bx,y+3.9,bz,0,0,14);g.cyl(2.7,2.7,.4,0xfbf6ee,bx,y+2.9,bz,0,0,14);for(let i=0;i<16;i++)g.ball(.42,i%2?0xfff6d8:0xffe9a0,bx+Math.cos(i*2.4)*.35*Math.sqrt(i),y+4.9+(16-i)*.03,bz+Math.sin(i*2.4)*.35*Math.sqrt(i),1,.8,1,6);
   for(let i=0;i<10;i++){const q=i/10*6.2832;if(Math.cos(q)*-d[0]+Math.sin(q)*-d[1]>.55)continue;g.rod([x+Math.cos(q)*3.9,y,z+Math.sin(q)*3.9],[x+Math.cos(q)*3.9,y+1.2,z+Math.sin(q)*3.9],.09,0xffd23f,.09,5)}}
  /* and what he lands in */
  {const x=tub.x,z=tub.z,y=B.y+2.2;for(let i=0;i<20;i++){const q=i/20*6.2832,q2=(i+1)/20*6.2832,f=(a,r,h)=>[x+Math.cos(a)*r,y+h,z+Math.sin(a)*r];const cl=i%2?0xe5352f:0xfbf6ee;g.quad(f(q,2.5,0),f(q2,2.5,0),f(q2,3.2,3.3),f(q,3.2,3.3),cl,[Math.cos(q),0,Math.sin(q)]);g.quad(f(q,3.2,3.3),f(q2,3.2,3.3),f(q2,2.5,0),f(q,2.5,0),cl,[-Math.cos(q),0,-Math.sin(q)])}g.cyl(2.5,2.5,.3,0x2f6f5f,x,y-.1,z,0,0,18);g.rod([x,B.y,z],[x,y,z],1.4,0x2f6f5f,1.8,10);for(let i=0;i<46;i++){const r=Math.sqrt(i/46)*2.75;g.ball(.46,[0xfff8e0,0xffeeb0,0xfffdf4][i%3],x+Math.cos(i*2.4)*r,y+3.0+.3*Math.sin(i*1.7),z+Math.sin(i*2.4)*r,1,.85,1,6)}}
  return{c,P,tub:[tub.x,B.y+5.0,tub.z],top:Q(76,-1.6,24.7).toArray(),a}})();
/* the pastures: weathered posts for a wire fence, wide gaps mid-side, and a water trough */
for(const q of L.PASTURES){const post=(x,z)=>{const y=land(x,z);at(x,z).box(.22,1.15,.22,0x8a6a48,x,y+.55,z)};
 for(let x=q.x0;x<=q.x1;x+=4)if(Math.abs(x-(q.x0+q.x1)/2)>9)for(const z of[q.z0,q.z1])post(x,z);for(let z=q.z0+4;z<q.z1;z+=4)if(Math.abs(z-(q.z0+q.z1)/2)>9)for(const x of[q.x0,q.x1])post(x,z);
 const x=q.x0+9,z=q.z0+8,y=land(x,z),g=at(x,z);g.box(3.4,.6,1.3,0x8a6a48,x,y+.45,z);g.box(3,.08,1,0x6fb4cc,x,y+.77,z)}
/* round bales at the edge of the pickup's fields */
for(const[x,z,a]of[[-335,88,.4],[-332.5,84,.9],[-424,60,1.2],[-424.5,30,.2],[-208,182,.3],[-207,186,1.1],[-208,232,.7]]){const y=land(x,z),g=at(x,z);g.cyl(.95,.95,1.5,0xd9b85a,x,y+.9,z,1.5708,a,14);for(const s of[-1,1]){const q=s*.765;g.cyl(.72,.72,.03,0xc09a42,x-Math.sin(a)*q,y+.9,z+Math.cos(a)*q,1.5708,a,14);g.cyl(.36,.36,.04,0xe6cc7a,x-Math.sin(a)*q,y+.9,z+Math.cos(a)*q,1.5708,a,12)}post(x,z,.95,y+1.9)}
export const stars=L.STARS.map(([x,y,z],i)=>{const g=new Geo(),n=12,R=7.2,p=(k,o)=>{const a=k/n*6.2832+.2618*0,r=(k%2?R*.58:R)*o;return[Math.sin(a)*r,Math.cos(a)*r]};for(let k=0;k<n;k++){const a=p(k,1),b=p(k+1,1),c=p(k+1,.74),d=p(k,.74);for(const s of[-1,1])g.quad([a[0],a[1],s*.35],[b[0],b[1],s*.35],[c[0],c[1],s*.35],[d[0],d[1],s*.35],0xe5262f,[0,0,s]);g.quad([a[0],a[1],.35],[a[0],a[1],-.35],[b[0],b[1],-.35],[b[0],b[1],.35],0xff6a5f);g.quad([b[0],b[1],.35],[b[0],b[1],-.35],[a[0],a[1],-.35],[a[0],a[1],.35],0xff6a5f)}const m=new THREE.Mesh(g.build(),ink({glow:.7,double:1}));m.position.set(x,y,z);m.rotation.set(-.75,.35,0);scene.add(m);return m});
/* ================= the Silver Cob: a mirror-polished ear of corn ================= */
{const x=DG.x,z=DG.z,n=56,m=30,P=[],ix=[],Ku=[];for(let j=0;j<=n;j++)for(let i=0;i<=m;i++){const v=(j/n-.5)*2*(DGL-.01),h=dogH(x,z+v)-CY,th=(i/m-.5)*Math.PI,u=2.74*Math.sign(Math.sin(th))*Math.pow(Math.abs(Math.sin(th)),.92),y=dogH(x+u,z+v);P.push(x+u*Math.pow(Math.max(.001,h/4.5),.35),Math.max(CY-.1,y),z+v);Ku.push(th/Math.PI*11,v*1.28)}for(let j=0;j<n;j++)for(let i=0;i<m;i++){const a=j*(m+1)+i;ix.push(a,a+m+1,a+1,a+1,a+m+1,a+m+2)}const q=new THREE.BufferGeometry();q.setAttribute('position',new THREE.Float32BufferAttribute(P,3));q.setAttribute('kn',new THREE.Float32BufferAttribute(Ku,2));q.setIndex(ix);q.computeVertexNormals();
 const chrome=k=>new THREE.ShaderMaterial({uniforms:U,side:THREE.DoubleSide,vertexShader:'attribute vec2 kn;varying vec2 vK;varying vec3 vW,vN;void main(){vK=kn;vW=position;vN=normal;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}',fragmentShader:GLSL+`varying vec2 vK;varying vec3 vW,vN;
 /* every kernel is its own small mirror, and each has memorised the skyline */
 void main(){vec3 n=normalize(vN);float gr=1.;${k?`vec2 c=vec2(vK.x,vK.y+.5*step(.5,fract(floor(vK.x)*.5)));vec2 f=fract(c)-.5;vec3 ta=normalize(cross(vec3(0.,0.,1.),n)),ax=normalize(cross(n,ta));n=normalize(n+ta*f.x*-1.05+ax*f.y*-1.05);vec2 w=fwidth(c);float fade=1.-smoothstep(.3,.8,max(w.x,w.y));float e=max(abs(f.x),abs(f.y))+.18*length(f);gr=mix(.86,1.-smoothstep(.46,.56,e)*.72,fade);n=normalize(mix(normalize(vN),n,fade));`:'float rib=abs(fract(vK.x)-.5);gr=mix(.7,1.,smoothstep(.02,.12,rib));'}
  vec3 v=normalize(vW-uEye),r=reflect(v,n);float a=atan(r.z,r.x),y=r.y;vec3 c0=mix(uSky2,uSky1,smoothstep(0.,.35,y));c0=mix(c0,uSky0,smoothstep(.35,1.,y));
  float id=floor(a*9.),hh=.10+.42*fract(sin(id*12.9)*4375.5);hh*=step(.05,abs(sin(a*.5+.6)));float sk=1.-smoothstep(hh-.012,hh+.012,y);vec3 b=mix(uShade*.75,uShade*1.2,fract(sin(id*7.7)*93.1));c0=mix(c0,b,sk*.85);c0=mix(c0,uFogA*.72,1.-smoothstep(-.16,-.05,y));
  c0=mix(c0,vec3(dot(c0,vec3(.33)))*vec3(.98,1.,1.05),.42)*1.08;c0*=gr${k?'':'*vec3(.90,1.,.90)'};c0+=vec3(1.)*smoothstep(.985,.992,dot(r,uSun))*(1.-uNight*.7);gl_FragColor=vec4(mist(c0,vW),1.);}`});
 scene.add(new THREE.Mesh(q,chrome(1)));
 /* peeled husks curl away at the stem end */
 {const p=[],ku=[],id=[];const leaf=(a,len,w,lift)=>{const N_=10,b0=p.length/3;for(let i=0;i<=N_;i++){const t=i/N_,r=1.6+t*len,ww=w*Math.sin(Math.PI*Math.pow(t,.7)*.96+.12),X=Math.sin(a),Z=Math.cos(a),y=CY+.5+lift*Math.sin(t*2.5)*(1-t*.35);for(const s of[-1,0,1]){p.push(x+X*r+Z*s*ww,y+(s?0:-.28*Math.sin(t*3.1))+Math.abs(s)*.18,z+7.4+Z*r-X*s*ww);ku.push(s*2.5+2.7,t*3)}}for(let i=0;i<N_;i++)for(let s=0;s<2;s++){const c=b0+i*3+s;id.push(c,c+3,c+1,c+1,c+3,c+4)}};leaf(1.25,5.4,1.25,2.5);leaf(-1.25,5.4,1.25,2.5);leaf(.62,4.4,1.1,1.5);leaf(-.62,4.4,1.1,1.5);leaf(1.95,4.6,1,1.8);leaf(-1.95,4.6,1,1.8);
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('kn',new THREE.Float32BufferAttribute(ku,2));g.setIndex(id);g.computeVertexNormals();scene.add(new THREE.Mesh(g,chrome(0)))}
 sign('THE SILVER COB',63.6,64.5,1.5708,{h:.6,w:4.4})}
/* ================= the concrete beach ================= */
{const Q=L.CONC,z=(Q.z0+Q.z1)/2,d=Q.z1-Q.z0,C1=0xd8cfc0,C2=0xc6bcac,g=at(127,z-8),PC=[0xe5574a,0x45b8e8,0xffcf3a,0x3f9c95,0xf4a6b0,0xf26a1b];
 g.box(5,2.4,d,C1,120.5,3.2,z);for(let i=0;i<8;i++){const y=4.4-(i+.5)*.4;g.box(.84,2.6,d,i%2?C1:C2,123.42+i*.8375,y-1.3,z);for(let k=0;k<11;k++)if((k*3+i*5)%4===0)g.box(.03,.36,3.6,PC[(k+i)%6],123.86+i*.8375,y-.2,Q.z0+2.2+k*4)}
 g.box(7.4,3.6,d,C1,133.3,-.6,z);for(let k=1;k<9;k++)g.box(7.36,.03,.07,0xa89e90,133.3,1.205,Q.z0+k*d/9);
 /* a mural you can only read from the air: a sun, a fish and some waves */
 {const F=(x,z,r,c,sx=1,sz=1,y=1.24)=>g.cyl(r,r,.03,c,x,y,z,0,0,20).c.length;for(let k=0;k<12;k++){const a=k*.5236;g.tri([133.3+Math.cos(a-.16)*2.1,1.25,-79+Math.sin(a-.16)*2.1],[133.3+Math.cos(a)*3.1,1.25,-79+Math.sin(a)*3.1],[133.3+Math.cos(a+.16)*2.1,1.25,-79+Math.sin(a+.16)*2.1],0xf26a1b,[0,1,0]);g.tri([133.3+Math.cos(a+.16)*2.1,1.25,-79+Math.sin(a+.16)*2.1],[133.3+Math.cos(a)*3.1,1.25,-79+Math.sin(a)*3.1],[133.3+Math.cos(a-.16)*2.1,1.25,-79+Math.sin(a-.16)*2.1],0xf26a1b,[0,1,0])}F(133.3,-79,1.9,0xffcf3a);
  for(let i=0;i<3;i++)for(let k=0;k<10;k++){const u=-110.5+k*1.1,x=131.4+i*1.8+Math.sin(k*1.2+i)*.35;g.box(.55,.03,1.15,[0x45b8e8,0x2f6f9c,0x3f9c95][i],x,1.24,u)}}
 for(const u of[-108,-98,-86,-75]){for(const s of[-.35,.35])g.rod([137.05,-1,u+s],[137.05,2.1,u+s],.05,0xd9dde0,.05,5);for(let k=0;k<5;k++)g.rod([137.05,-.8+k*.45,u-.35],[137.05,-.8+k*.45,u+.35],.04,0xd9dde0,.04,4)}
 /* chess tables up top */
 for(let k=0;k<3;k++){const u=-80-k*8;g.box(1.1,.12,1.1,0xf2ead8,120,5.2,u);g.cyl(.2,.3,.8,C2,120,4.8,u,0,0,8);for(let i=0;i<16;i++)if((i+(i>>2))%2)g.box(.25,.02,.25,0x4a4654,119.62+(i%4)*.25,5.28,u-.38+(i>>2)*.25);for(const s of[-1,1])g.cyl(.28,.28,.5,0xe5574a,120,4.65,u+s*1.1,0,0,9)}
 /* everybody is lying down */
 const r=rng(44),SK=[0xe8b797,0x9a6a4a,0xc78a63,0x6b4630,0xd79b78],H=at(127,z+14);for(let k=0;k<30;k++){const lo=k<17,x=lo?130.6+r()*5.4:123.3+((r()*7|0)+.5)*.8375,u=Q.z0+2+r()*(d-4);if(Math.abs(u+92)<4||lo&&(u>-83&&u<-75))continue;const y=lo?1.22:4.4-((x-123)/.8375|0)*.4-.4+.02,sk=SK[r()*5|0],c=PC[r()*6|0],yw=lo?r()*.6-.3:1.5708;H.at(x,y,u,yw);if(lo){H.box(.95,.03,2.1,c,0,.02,0);H.box(.95,.032,.2,0xfbf4e6,0,.022,.7)}
  if(lo){H.cap([0,.17,-.1],[0,.17,.42],.17,PC[(k+2)%6],7);H.ball(.15,sk,0,.2,.78,1,1,1,8);H.ball(.155,[0x3a2a26,0xd9a04a,0x1f1a1e,0x8a4a2f][k%4],0,.2,.84,1,.95,.9,7);for(const s of[-1,1]){H.cap([s*.09,.14,-.25],[s*.11,.12,-.98],.075,sk,6);H.cap([s*.2,.16,.4],[s*.34,.12,-.02],.055,sk,5)}}
  else{H.cap([0,.2,0],[0,.62,.06],.16,PC[(k+3)%6],7);H.ball(.15,sk,0,.95,.02,1,1.08,1,8);H.ball(.155,[0x3a2a26,0xd9a04a,0x1f1a1e,0x8a4a2f][k%4],0,1,.06,1,.9,.95,7);for(const s of[-1,1]){H.cap([s*.1,.18,-.05],[s*.12,.16,-.5],.08,sk,6);H.cap([s*.12,.16,-.5],[s*.12,-.2,-.6],.07,sk,6);H.cap([s*.18,.56,.04],[s*.3,.1,.22],.05,sk,5)}}H.pop()}
 sign('CONCRETE BEACH',119.4,-69.4,0,{h:1.6});sign('NO RUNNING, MOSTLY',119.4,-114.6,0,{h:1.6})}
/* the sailing club's dock */
{const Q=L.DOCK,g=at(146,-76),n=16;for(let i=0;i<n;i++)g.box((Q.x1-Q.x0)/n-.05,.14,Q.z1-Q.z0,i%2?0xc79a63:0xb98a55,Q.x0+(i+.5)*(Q.x1-Q.x0)/n,Q.y-.07,-76);for(const s of[-1,1]){g.box(Q.x1-Q.x0,.22,.12,0x8a6440,(Q.x0+Q.x1)/2,Q.y-.22,-76+s*1.2);for(let k=0;k<4;k++)g.cyl(.16,.16,6,0x7a5a42,Q.x0+2+k*4.4,Q.y-2.2,-76+s*1.35,0,0,8)}block(Q.x0,Q.x1,Q.z0,Q.z1,Q.y,Q.y);
 for(let i=0;i<3;i++){const x=Q.x0+1.6;g.box(1.1,.05,.16,[0xe5352f,0xffcf3a,0x45b8e8][i],x,Q.y+.9,-74.95+i*.0-(i*.24));}for(const s of[-1,1])g.box(.08,1.1,.08,0x8a6440,Q.x0+1.6+s*.6,Q.y+.5,-75.2);
 g.torus(.34,.09,0xf26a1b,Q.x1-.5,Q.y+1.1,-74.9,0,0,0,6.283,14,6);g.box(.1,1.5,.1,0xfbf4e6,Q.x1-.5,Q.y+.7,-74.8);sign('LEARN TO SAIL',134.6,-72.6,0,{h:1.5,w:4.6})}
/* ================= the rehearsal platform under the great steel ribbons ================= */
{const{x,z}=L.SHELL,g=at(x,z);g.box(20,1,7.6,0xb8794a,x,Y+.4,z);g.box(20.3,.16,7.9,0xd9a062,x,Y+.92,z);g.box(16,.5,3.2,0xc98a50,x,Y+1.2,z-2);g.box(12,.5,1.8,0xb8794a,x,Y+1.7,z-2.8);block(x-10,x+10,z-3.8,z+3.8,Y+1,Y+1);
 for(let k=0;k<9;k++)glowGeo.ball(.13,0xfff2cf,x-8.8+k*2.2,Y+1,z+3.9,1,1,1,5);sign('OPEN REHEARSAL TODAY',x-14.5,z+7,.5,{h:1.2,w:5})}
/* ================= somebody is definitely home ================= */
{const x=L.HOUSE.x,z=L.HOUSE.z,y=land(x,z)-.2,g=winGeo.part(9),b=0xb5714f,cr=0xf1e4cb,rf=0x5a4a4c;
 const hip=(cx,cz,w,d,yy,h)=>{const a=[[-w/2,d/2],[w/2,d/2],[w/2,-d/2],[-w/2,-d/2]].map(q=>[cx+q[0],yy,cz+q[1]]),r=Math.max(0,d/2-w/2*.9),t=[[cx,yy+h,cz+r],[cx,yy+h,cz-r]];g.box(w,.32,d,cr,cx,yy-.16,cz);g.tri(a[0],a[1],t[0],rf);g.quad(a[1],a[2],t[1],t[0],rf);g.tri(a[2],a[3],t[1],rf);g.quad(a[3],a[0],t[0],t[1],rf)};
 g.box(8,3.6,15,b,x,y+1.8,z);g.box(8.2,.3,15.2,cr,x,y+.7,z);g.box(8.16,.24,15.16,cr,x,y+3.3,z);hip(x,z,12,19.5,y+4,1.1);g.box(5.6,2.6,9,b,x-.6,y+6,z);g.box(5.76,.22,9.16,cr,x-.6,y+4.95,z);hip(x-.6,z,9.6,13,y+7.7,1.3);
 g.box(1.6,10.4,2.6,0x9c5f42,x-2.6,y+5.2,z-3);g.box(1.9,.35,2.9,cr,x-2.6,y+10.4,z-3);
 g.box(3.2,.5,5,0xd8cfc0,x+5.4,y+.2,z+5.4);for(const s of[-1,1])g.box(.6,2.2,.6,b,x+6.6,y+1.1,z+5.4+s*2.2),g.cyl(.75,.3,.4,cr,x+6.6,y+2.4,z+5.4+s*2.2,0,0,10);
 g.box(.12,2.3,1.2,0x7a3a2a,x+4.05,y+1.35,z+5.6);g.torus(.36,.11,0x2f7a3a,x+4.18,y+1.8,z+5.6,0,1.5708,0,6.283,12,5);g.ball(.1,0xe5352f,x+4.25,y+1.45,z+5.6,1,1,1.4,5);
 for(const w of[[x+4.03,y+2.1,z-1.6,.12,2.5,9.1],[x+2.22,y+6.2,z,.12,1.9,7.1]])g.box(w[3],w[4],w[5],0x3a2f34,w[0],w[1],w[2]);g.box(5.9,2.5,.12,0x3a2f34,x,y+2.1,z+7.53);
 SCREENS.push([x+4.14,y+2.1,z-1.6,1.5708,8.8,2.25,'shadow'],[x+2.32,y+6.2,z,1.5708,6.8,1.65,'shadow'],[x,y+2.1,z+7.63,0,5.6,2.25,'shadow']);
 const LT=[0xff4a3a,0x5fe07a,0xffd94a,0x6fc4ff,0xff8ae0];for(let k=0;k<32;k++){glowGeo.ball(.13,LT[k%5],x+6,y+3.7-.12*Math.abs(Math.sin(k*1.2)),z-9.6+k*.62,1,1,1,5);if(k<20){glowGeo.ball(.13,LT[(k+2)%5],x-6+k*.62,y+3.7,z+9.75,1,1,1,5);glowGeo.ball(.12,LT[(k+1)%5],x+4.15,y+7.4,z-6.3+k*.66,1,1,1,5)}}
 /* a snowman who has seen things */
 {const X=x+9,Z=z-6,h=land(X,Z);g.ball(.85,0xfbf8f2,X,h+.7,Z,1,.95,1,12);g.ball(.6,0xfbf8f2,X,h+1.85,Z,1,.95,1,12);g.ball(.42,0xfbf8f2,X,h+2.7,Z,1,1,1,12);g.cyl(.3,.32,.5,0x2a2430,X,h+3.2,Z,0,0,10);g.cyl(.5,.5,.06,0x2a2430,X,h+2.98,Z,0,0,12);g.cyl(0,.08,.5,0xf26a1b,X+.6,h+2.7,Z,0,-1.5708,6);for(const s of[-1,1])g.ball(.05,0x2a2430,X+.38,h+2.84,Z+s*.14,1,1,1,5);g.torus(.42,.1,0xe5352f,X,h+2.32,Z,1.5708,0,0,6.283,12,5);for(const s of[-1,1])g.rod([X,h+2,Z+s*.5],[X+.1,h+2.6,Z+s*1.3],.05,0x5e4a3e,.03,4);post(X,Z,.8,h+3)}
 block(x-4,x+4,z-7.5,z+7.5,y+4.4);sign('DEFINITELY HOME',x+8.6,z+8.6,.9,{h:.9,w:4.4})}
/* ================= the ballpark in Milwaukee, the year they won it all ================= */
export const BPARK=(()=>{const B=L.BP,Y0=B.y,g=winGeo.part(9),P=(u,v,h=0)=>[B.x+u,Y0+h,B.z+v],GR=0x5f9a4a,GR2=0x74ad56,DT=0xb9794a,NV=0x1f3358,GO=0xf2b632,BR=0xa4553f,BR2=0x8f4735,LS=0xe8dcc4,UP=[0,1,0];
 /* where the field ends and where the stands end, by angle round the middle of the grass */
 const C=[B.x,B.z-24],n=144,R=(k,off)=>{const a=k/n*6.2832,X=Math.sin(a),Z=-Math.cos(a);let lo=0,hi=90;for(let q=0;q<20;q++){const m=(lo+hi)/2,x=C[0]+X*m,z=C[1]+Z*m;L.bpD(x,z)<(off?L.bpDep(x,z)+off-1:0)?lo=m:hi=m}return[C[0]+X*lo,C[1]+Z*lo,X,Z]};
 const inn=[],outr=[];for(let k=0;k<=n;k++){inn.push(R(k%n,0));outr.push(R(k%n,1))}
 for(let k=0;k<n;k++){const a=inn[k],b=inn[k+1],c=outr[k],d=outr[k+1],mx=(a[0]+b[0])/2,mz=(a[1]+b[1])/2,gate=(x,z)=>L.bpGate(x,z),of=mz<B.z-26;
  g.tri([C[0],Y0+.02,C[1]],[b[0],Y0+.02,b[1]],[a[0],Y0+.02,a[1]],of?DT:0x568c44,UP);
  const G1=gate(mx,mz),wh=of?2.6:1.4;if(!G1){g.quad([b[0],Y0,b[1]],[a[0],Y0,a[1]],[a[0],Y0+wh,a[1]],[b[0],Y0+wh,b[1]],of?NV:0x2f5f4f,[-a[2],0,-a[3]]);if(of){g.quad([a[0],Y0,a[1]],[b[0],Y0,b[1]],[b[0],Y0+wh,b[1]],[a[0],Y0+wh,a[1]],NV,[a[2],0,a[3]]);glowGeo.rod([a[0],Y0+wh,a[1]],[b[0],Y0+wh,b[1]],.09,0xffd84a,.09,4)}
    else if(k%3)for(const q of[a]){g.tri([a[0]-a[2]*.05,Y0+1.35,a[1]-a[3]*.05],[(a[0]+b[0])/2-a[2]*.08,Y0+.55,(a[1]+b[1])/2-a[3]*.08],[b[0]-b[2]*.05,Y0+1.35,b[1]-b[3]*.05],k%2?GO:0xfbf6e8,[-a[2],0,-a[3]])}}
  /* the seats, raked */
  const m=7;for(let i=0;i<m;i++){const f=(p,q,t)=>{const x=lerp(p[0],q[0],t),z=lerp(p[1],q[1],t);return[x,Y0+1.4+Math.max(0,L.bpD(x,z))*.62,z]},A=f(a,c,i/m),B_=f(b,d,i/m),C_=f(b,d,(i+1)/m),D=f(a,c,(i+1)/m);if(gate((A[0]+C_[0])/2,(A[2]+C_[2])/2))continue;g.quad(A,B_,C_,D,k%9===0||i===3?0xc9c2b8:(i+k)%2?NV:0x2a4472,UP)}
  /* brick outside, with tall arched windows */
  const ox=(c[0]+d[0])/2,oz=(c[1]+d[1])/2,G2=gate(ox,oz)&&Math.abs(ox-B.x)<4.4,top=Y0+1.4+L.bpDep(ox,oz)*.62+3.2,E=(q,o,h)=>[q[0]+q[2]*o,h,q[1]+q[3]*o];if(!G2){const N=[c[2],0,c[3]];g.quad(E(d,.7,Y0-.6),E(c,.7,Y0-.6),E(c,.7,top),E(d,.7,top),k%2?BR:BR2,N);g.quad(E(c,0,Y0),E(d,0,Y0),E(d,0,top),E(c,0,top),BR,[-N[0],0,-N[2]]);g.quad(E(c,0,top),E(d,0,top),E(d,.8,top),E(c,.8,top),LS,UP);g.quad(E(c,.8,top),E(d,.8,top),E(d,0,top),E(c,0,top),LS,UP);g.quad(E(d,.8,top-1),E(c,.8,top-1),E(c,.8,top),E(d,.8,top),LS,N);g.quad(E(d,.78,Y0+4.4),E(c,.78,Y0+4.4),E(c,.78,Y0+5),E(d,.78,Y0+5),LS,N);
   if(k%2){const w=(k%4===1)?.36:.3,hh=top-Y0-3.4,mid=(t)=>E([lerp(c[0],d[0],t),lerp(c[1],d[1],t),lerp(c[2],d[2],t),lerp(c[3],d[3],t)],.8,0),q=glowGeo,s0=mid(.5-w),s1=mid(.5+w),v=(p,h)=>[p[0],Y0+h,p[2]];q.quad(v(s1,5.6),v(s0,5.6),v(s0,hh-1),v(s1,hh-1),0xffd98a,N);const ar=5;for(let j=0;j<ar;j++){const e=t=>{const p=mid(.5-w*Math.cos(t*3.1416));return v(p,hh-1+Math.sin(t*3.1416)*1.3)};q.tri(v(mid(.5),hh-1),e(j/ar),e((j+1)/ar),0xffd98a,N)}g.rod(v(mid(.5),5.6),v(mid(.5),hh+.2),.09,BR2,.09,4);for(const u of[.33,.66])g.rod(v(s0,lerp(5.6,hh-1,u)),v(s1,lerp(5.6,hh-1,u)),.08,BR2,.08,4)}}}
 /* the grass, mown in a checkerboard, and the dirt */
 const fan=(pts,c,h,o)=>{for(let i=0;i<pts.length;i++){const a=pts[i],b=pts[(i+1)%pts.length];g.tri(P(o[0],o[1],h),P(b[0],b[1],h),P(a[0],a[1],h),c,UP)}};
 const pol=(a,r)=>[Math.sin(a)*r,-Math.cos(a)*r];for(let i=0;i<16;i++){const a0=-.785+i*.0982,a1=a0+.0982;for(let j=0;j<12;j++){const r0=j*5,r1=Math.min((j+1)*5,L.bpFence((a0+a1)/2)-3.2);if(r1<=r0)continue;g.quad(P(...pol(a0,r0),.06),P(...pol(a1,r0),.06),P(...pol(a1,r1),.06),P(...pol(a0,r1),.06),(i+j)%2?GR:GR2,UP);g.quad(P(...pol(a0,r1),.06),P(...pol(a1,r1),.06),P(...pol(a1,r0),.06),P(...pol(a0,r0),.06),(i+j)%2?GR:GR2,UP)}}
 {const p=[];for(let i=0;i<40;i++){const a=i/40*6.2832,X=Math.sin(a),Z=-Math.cos(a);let r=17.5;/* stop just past the foul lines */for(const s of[-1,1]){const nn=[s*.7071,.7071],k=X*nn[0]+Z*nn[1];if(k>1e-3){const dd=(12*.7071+1.2)/k;if(dd<r)r=dd}}p.push([X*r,-12+Z*r])}fan(p,DT,.10,[0,-12]);fan([[0,-2.8],[9.4,-12],[0,-21.2],[-9.4,-12]].reverse(),GR2,.14,[0,-12]);const ci=(u,v,r,c,h)=>fan(Array.from({length:20},(_,i)=>[u+Math.cos(-i*.31416)*r,v+Math.sin(-i*.31416)*r]),c,h,[u,v]);ci(0,0,3.6,DT,.17);ci(0,-15.4,2.5,DT,.17);for(const[u,v]of[[12,-12],[0,-24],[-12,-12]]){ci(u,v,1.9,DT,.18);g.box(.75,.12,.75,0xfbfbf6,...P(u,v,.24),0,.785)}g.box(.6,.06,.6,0xfbfbf6,...P(0,0,.22));g.box(1,.1,.24,0xfbfbf6,...P(0,-15.4,.26));
  for(const s of[-1,1]){const l=50,q=P(s*l*.3536,-l*.3536,.2);g.box(.14,.04,l,0xfbfbf6,...q,0,-s*.785);for(const w of[-1,1])g.box(.08,.04,2.4,0xfbfbf6,...P(s*(1.15+w*.55),.1,.22));for(const e of[-1,1])g.box(1.15,.04,.08,0xfbfbf6,...P(s*1.15,.1+e*1.2,.22));const F=P(...pol(s*.785,L.bpFence(.785)+.2));g.rod(F,[F[0],F[1]+13,F[2]],.16,0xffd84a,.12,6)}}
  for(const s of[-1,1]){const q=[P(s*4.5,8.6,0),P(s*4.5,31,0),P(s*4.5,31,15.2),P(s*4.5,8.6,1.4)];g.quad(...q,BR,[-s,0,0]);g.quad(...q.reverse(),BR,[-s,0,0])}
 /* dugouts, the net behind the plate */
 for(const s of[-1,1]){const p=P(s*16.5,2.4,1);g.box(9,2,2.6,0x2f5f4f,p[0],p[1],p[2],0,s*.86);g.box(9.4,.2,3,NV,p[0],p[1]+1.1,p[2],0,s*.86)}
 for(let i=0;i<=12;i++)g.rod(P(-8+i*1.33,9.1,1.4),P(-8+i*1.33,9.1,7),.02,0xe9edf0,.02,3);for(let i=0;i<6;i++)g.rod(P(-8,9.1,2+i),P(8,9.1,2+i),.02,0xe9edf0,.02,3);
 /* the fan-shaped roof, folded back over the stands: every panel stands on the outer wall, and two arches span wall to wall */
 {const rim=k=>{const q=outr[k],h=Y0+1.4+L.bpDep(q[0],q[1])*.62+3.2;return[q[0],h,q[1]]},tip=(k,f,up)=>{const q=outr[k],i=inn[k],p=rim(k);return[lerp(q[0],i[0],f),p[1]+up,lerp(q[1],i[1],f)]};
  for(let k=0;k<n;k+=3){const k2=Math.min(n,k+3),off=Math.abs(k-n/2)/n;if(outr[k][1]<B.z-30||off<.035)continue;const leaf=Math.floor(off*14)%3,up=2.6+leaf*.8,c=[0xe9eef0,0xd6dee2,0xc3ced4][leaf],A=rim(k),C2=rim(k2),D=tip(k2,.5,up),E=tip(k,.5,up);g.quad(A,C2,D,E,c,UP);g.quad(E,D,C2,A,0x8f9ca4,[0,-1,0]);g.rod(A,E,.22,0x2f6f5f,.22,4);g.rod(E,D,.18,0x2f6f5f,.18,4)}
  for(const[f,h]of[[.34,13],[.42,17]]){const i=Math.round(n*f),A=rim(i),Z=rim(n-i),m=16,pt=(t,dy)=>[lerp(A[0],Z[0],t),lerp(A[1],Z[1],t)+Math.sin(t*3.1416)*h+dy,lerp(A[2],Z[2],t)];for(let j=0;j<m;j++){const a=j/m,b2=(j+1)/m;g.rod(pt(a,0),pt(b2,0),.42,0x2f6f5f,.42,5);g.rod(pt(a,-1.8*Math.sin(a*3.1416)),pt(b2,-1.8*Math.sin(b2*3.1416)),.22,0x2f6f5f,.22,4);g.rod(pt(a,0),pt(b2,-1.8*Math.sin(b2*3.1416)),.13,0x2f6f5f,.13,3);if(j%2)glowGeo.ball(.3,0xfff6da,...pt(a,-2.2*Math.sin(a*3.1416)-.4),1,1,1,4)}for(const E of[A,Z])g.rod([E[0],Y0,E[2]],E,.7,0x2f6f5f,.55,6)}}
 /* the way in, and a clock tower */
 {const v=30.5;for(const s of[-1,1])g.box(2,10,3,BR,...P(s*5.6,v,5));for(let i=0;i<10;i++){const e=t=>P(-4.7*Math.cos(t*3.1416),v+1.55,10+Math.sin(t*3.1416)*3.2);g.rod(e(i/10),e((i+1)/10),.45,LS,.45,5)}g.box(13.4,3.4,3,BR2,...P(0,v,15.4));g.box(14,.5,3.4,LS,...P(0,v,17.3));sign('MILWAUKEE BALLPARK',B.x,B.z+v+1.66,0,{y:Y0+14.3,w:12,ht:2.2,neon:1,free:1});
  for(const s of[-1,1])block(B.x+s*5.6-1,B.x+s*5.6+1,B.z+v-1.5,B.z+v+1.5,Y0+17);
  const T0=P(15,33.4),h=31;g.box(6,h,6,BR,T0[0],Y0+h/2,T0[2]);for(const y of[8,16,24,h])g.box(6.5,.5,6.5,LS,T0[0],Y0+y,T0[2]);for(let k=0;k<4;k++){const a=k*1.5708,X=Math.sin(a),Z=Math.cos(a),c=[T0[0]+X*3.1,Y0+27.6,T0[2]+Z*3.1];glowGeo.cyl(2,2,.2,0xfff6dc,...c,k%2?0:1.5708,k%2?1.5708:0,20);g.torus(2.05,.18,GO,c[0]+X*.1,c[1],c[2]+Z*.1,0,k%2?1.5708:0,0,6.283,20,5);g.box(k%2?.12:.2,1.5,k%2?.2:.12,0x24222b,c[0]+X*.2,c[1]+.6,c[2]+Z*.2);g.box(k%2?.12:1.1,.2,k%2?1.1:.12,0x24222b,c[0]+X*.2+(k%2?0:.45),c[1],c[2]+Z*.2+(k%2?.45:0));for(const y of[4,12,20])glowGeo.box(k%2?.1:1.6,3.6,k%2?1.6:.1,0xffd98a,T0[0]+X*3.02,Y0+y,T0[2]+Z*3.02)}g.cyl(0,4.8,6.5,0x3f7f6c,T0[0],Y0+h+3.4,T0[2],0,0,4,.785);g.rod([T0[0],Y0+h+6,T0[2]],[T0[0],Y0+h+11,T0[2]],.08,LS,.05,5);g.quad([T0[0],Y0+h+10.8,T0[2]],[T0[0]+3.4,Y0+h+10.6,T0[2]],[T0[0]+3.4,Y0+h+8.8,T0[2]],[T0[0],Y0+h+9,T0[2]],GO);g.quad([T0[0],Y0+h+9,T0[2]],[T0[0]+3.4,Y0+h+8.8,T0[2]],[T0[0]+3.4,Y0+h+10.6,T0[2]],[T0[0],Y0+h+10.8,T0[2]],GO);block(T0[0]-3,T0[0]+3,T0[2]-3,T0[2]+3,Y0+h)}
 /* the big board over centre field */
 {const p=P(0,-77);g.box(31,15,1.2,NV,p[0],Y0+22,p[2]);for(const s of[-1,1])g.box(1.6,24,1.6,0x2f6f5f,p[0]+s*11,Y0+10,p[2]-.4);SCREENS.push([p[0],Y0+22,p[2]+.7,0,29,13.4,'bp']);sign('2026 WORLD CHAMPIONS',p[0],p[2]+.6,0,{y:Y0+30,w:24,ht:3.6,neon:1,free:1})}
 for(const[u,h]of[[-50,9],[50,9]]){const F=P(u,-60);g.rod([F[0],Y0+8,F[2]],[F[0],Y0+26,F[2]],.16,LS,.1,6);g.quad([F[0],Y0+25.8,F[2]],[F[0]+5,Y0+25.4,F[2]],[F[0]+5,Y0+22.4,F[2]],[F[0],Y0+22.8,F[2]],u<0?GO:NV);g.quad([F[0],Y0+22.8,F[2]],[F[0]+5,Y0+22.4,F[2]],[F[0]+5,Y0+25.4,F[2]],[F[0],Y0+25.8,F[2]],u<0?GO:NV)}
 /* tailgates, brick blocks and a water tower */
 {const r=rng(71);for(let k=0;k<22;k++){const x=212+r()*34,z=-346+r()*62;if(L.bpD(x,z)<L.bpDep(x,z)+5||L.shoreSd(x,z)<12)continue;const y=land(x,z),q=at(x,z);if(k%2){for(const a of[-1,1])for(const b of[-1,1])q.box(.07,2.1,.07,0xd9d5da,x+a*1.2,y+1,z+b*1.2);q.cyl(0,2,1,k%4===1?NV:GO,x,y+2.5,z,0,0,4,.785);q.box(1.8,.7,.8,0xfbf4e6,x,y+.4,z)}else{q.box(1.9,.7,4,[0xe5352f,0x45b8e8,0xf4f1ea,0x3a4660,0xffc93a][k%5],x,y+.75,z);q.box(1.6,.6,2,0x2a3444,x,y+1.35,z+.2);for(const a of[-1,1])for(const b of[-1.2,1.2])q.cyl(.34,.34,.2,0x221f28,x+a*.86,y+.34,z+b,0,1.5708,9);post(x,z,1.5,y+1.7)}}
  for(const[x,z,w,d,h]of[[84,-374,13,12,13],[100,-376,12,9,17],[82,-356,11,12,10],[222,-374,13,11,14],[238,-370,12,12,10]])house(x,z,w,d,h,[0xa4553f,0xc98a5e,0x8d6a62][h%3],{tank:h>12,y:land(x,z)-.4});
  const x=202,z=-262,y=land(x,z),q=at(x,z);for(let k=0;k<4;k++){const a=k*1.5708+.785;q.rod([x+Math.cos(a)*2.6,y,z+Math.sin(a)*2.6],[x+Math.cos(a)*1.9,y+13,z+Math.sin(a)*1.9],.2,0xd9d5da,.18,5)}q.cyl(3,3,4,0xf4efe2,x,y+15,z,0,0,16);q.cyl(0,3.3,2,NV,x,y+18,z,0,0,16);q.cyl(3.05,3.05,.8,GO,x,y+15,z,0,0,16);post(x,z,2,y+13);sign('WELCOME TO MILWAUKEE',106,-240,.2,{h:1.4,w:7});sign('FROZEN CUSTARD',97,-280,1.2,{h:3,w:5})}
 return{inn,outr}})();
/* ================= Lambeau Field, Green Bay ================= */
export const GBSB={a:'GREEN BAY',b:'GO!'};
{const G=L.GB,Y0=G.y,g=winGeo.part(9),GR=0x1f4d36,GR2=0x2a5f43,GO=0xf2b632,BR=0x9a4a38,BR2=0x84402f,LS=0xe8dcc4,ST=0xb9bec4,WH=0xfbfbf4,UP=[0,1,0];
 /* a point round a rounded rectangle, k of n, with the way out */
 const ring=(a,b,r,k,n)=>{const w=2*(a-r),d=2*(b-r),q=1.5708*r,P=2*w+2*d+4*q;let s=((k/n)%1)*P;
  for(const[len,f]of[[d,u=>[a,-(b-r)+u,1,0]],[q,u=>{const t=u/r;return[a-r+Math.cos(t)*r,b-r+Math.sin(t)*r,Math.cos(t),Math.sin(t)]}],[w,u=>[a-r-u,b,0,1]],[q,u=>{const t=1.5708+u/r;return[-(a-r)+Math.cos(t)*r,b-r+Math.sin(t)*r,Math.cos(t),Math.sin(t)]}],[d,u=>[-a,b-r-u,-1,0]],[q,u=>{const t=3.1416+u/r;return[-(a-r)+Math.cos(t)*r,-(b-r)+Math.sin(t)*r,Math.cos(t),Math.sin(t)]}],[w,u=>[-(a-r)+u,-b,0,-1]],[q,u=>{const t=4.7124+u/r;return[a-r+Math.cos(t)*r,-(b-r)+Math.sin(t)*r,Math.cos(t),Math.sin(t)]}]]){if(s<=len)return f(s);s-=len}return[a,0,1,0]};
 const n=120,inn=[],out=[];for(let k=0;k<=n;k++){inn.push(ring(G.fa,G.fb,8,k%n,n));out.push(ring(G.a,G.b,G.r,k%n,n))}
 const gap=(x,z)=>Math.abs(x)<G.gate+.6&&z>0;
 for(let k=0;k<n;k++){const a=inn[k],b=inn[k+1],c=out[k],d=out[k+1],mx=(c[0]+d[0])/2,mz=(c[1]+d[1])/2,G1=gap(mx,mz);
  const P=(p,q,t)=>{const x=G.x+lerp(p[0],q[0],t),z=G.z+lerp(p[1],q[1],t);return[x,Y0+1.5+Math.min(9.5,L.gbE(x,z)*.5),z]};
  if(!G1){/* the wall you leap: green padding with a gold lip */const A=[G.x+a[0],Y0,G.z+a[1]],B_=[G.x+b[0],Y0,G.z+b[1]],h=1.55;g.quad(B_,A,[A[0],Y0+h,A[2]],[B_[0],Y0+h,B_[2]],GR,[-a[2],0,-a[3]]);glowGeo.rod([A[0],Y0+h,A[2]],[B_[0],Y0+h,B_[2]],.1,0xffd84a,.1,4);
   const m=8;for(let i=0;i<m;i++){g.quad(P(a,c,i/m),P(b,d,i/m),P(b,d,(i+1)/m),P(a,c,(i+1)/m),k%8===0?0xc9c2b8:i===4?ST:(i+k)%2?GR:GR2,UP)}
   /* brick outside, tall windows, a green steel crown */
   const top=Y0+13.5,E=(q,o,h)=>[G.x+q[0]+q[2]*o,h,G.z+q[1]+q[3]*o],N=[c[2],0,c[3]];
   g.quad(E(d,0,Y0-.6),E(c,0,Y0-.6),E(c,0,top),E(d,0,top),k%2?BR:BR2,N);g.quad(E(c,-.6,Y0+10),E(d,-.6,Y0+10),E(d,-.6,top),E(c,-.6,top),BR,[-c[2],0,-c[3]]);g.quad(E(c,-.6,top),E(d,-.6,top),E(d,.3,top),E(c,.3,top),LS,UP);
   g.rod(E(c,.15,top+1),E(d,.15,top+1),.22,GR,.22,4);if(k%2===0)g.rod(E(c,.15,top),E(c,.15,top+1),.18,GR,.18,4);
   if(k%2){const A2=E(c,.06,0),B2=E(d,.06,0),v=(t,h)=>[lerp(A2[0],B2[0],t),Y0+h,lerp(A2[2],B2[2],t)];glowGeo.quad(v(.78,4),v(.22,4),v(.22,10),v(.78,10),0xffd98a,N);g.rod(v(.5,4),v(.5,10),.07,BR2,.07,4)}
   else g.rod(E(c,.2,Y0),E(c,.2,top),.3,BR2,.3,5)}}
 /* the gate: two pylons, a green beam and the name */
 {const v=G.b;for(const s of[-1,1]){const x=G.x+s*(G.gate+1.6),z=G.z+v;g.box(3.2,19,3.4,BR,x,Y0+9.5,z);g.box(3.6,.6,3.8,LS,x,Y0+19.2,z);block(x-1.6,x+1.6,z-1.7,z+1.7,Y0+19)}
  g.box(G.gate*2+.2,3.4,1.6,GR,G.x,Y0+14.6,G.z+v);g.box(G.gate*2+.4,.4,1.8,GO,G.x,Y0+16.5,G.z+v);sign('LAMBEAU FIELD',G.x,G.z+v+.85,0,{y:Y0+14.7,w:11,ht:2.4,neon:1,free:1});sign('GREEN BAY',G.x,G.z+v+.85,0,{y:Y0+18.4,w:8,ht:1.8,neon:1,free:1})}
 /* the field: yard lines, hash marks, goal posts */
 for(let i=0;i<=10;i++){const z=G.z-27+i*5.4;g.box(32,.05,i===0||i===10?.34:.14,WH,G.x,Y0+.06,z);if(i<10)for(let q=1;q<5;q++)for(const s of[-1,1])g.box(.6,.05,.08,WH,G.x+s*3.4,Y0+.06,z+q*1.08)}
 for(const s of[-1,1]){g.box(.2,.05,68,WH,G.x+s*16,Y0+.06,G.z);g.box(32,.05,.2,WH,G.x,Y0+.06,G.z+s*34);
  const z=G.z+s*34.4;g.rod([G.x,Y0,z+s*1.2],[G.x,Y0+3,z],.2,0xffd84a,.2,6);g.rod([G.x-3,Y0+3,z],[G.x+3,Y0+3,z],.16,0xffd84a,.16,6);for(const q of[-3,3])g.rod([G.x+q,Y0+3,z],[G.x+q,Y0+9,z],.13,0xffd84a,.1,6)}
 /* scoreboards at both ends, light banks on four corners */
 for(const s of[-1,1]){const z=G.z+s*(G.b-4);g.box(22,9,1,GR,G.x,Y0+19,z);g.box(22.6,.5,1.2,GO,G.x,Y0+23.7,z);for(const q of[-1,1])g.box(1,16,1,ST,G.x+q*8,Y0+8,z+s*1.6);SCREENS.push([G.x,Y0+19,z-s*.6,s>0?3.1416:0,20,7.6,'gb'])}
 for(const[u,v]of[[-1,-1],[1,-1],[1,1],[-1,1]]){const x=G.x+u*(G.a-6),z=G.z+v*(G.b-6);g.rod([x,Y0+10,z],[x,Y0+27,z],.4,ST,.25,6);g.box(6,2.4,.6,0x3a3f4a,x,Y0+28,z,0,u*v*.78);for(let i=-2;i<=2;i++)for(const h of[-.6,.6])glowGeo.ball(.34,0xfff6da,x+i*1.05*Math.cos(u*v*.78)-v*.35*Math.sin(u*v*.78),Y0+28+h,z-i*1.05*Math.sin(u*v*.78)-v*.35,1,1,1,4)}
 /* tailgates in the lot: trucks, smoking grills and canopies */
 {const r=rng(92);for(let k=0;k<26;k++){const x=G.x+(r()<.5?-1:1)*(G.a+7+r()*16),z=G.z-30+r()*76;if(L.shoreSd(x,z)<10)continue;const y=land(x,z),q=at(x,z);if(k%3===0){for(const a of[-1,1])for(const b of[-1,1])q.box(.07,2.1,.07,0xd9d5da,x+a*1.2,y+1,z+b*1.2);q.cyl(0,2,1,k%2?GR:GO,x,y+2.5,z,0,0,4,.785);q.cyl(.35,.35,.5,0x2a2830,x,y+.8,z,0,0,8)}else{q.box(1.9,.7,4,[0x1f4d36,0xf2b632,0xfbf6ea,0x2f3e5c,0xa4553f][k%5],x,y+.75,z);q.box(1.6,.7,1.6,0x2a3444,x,y+1.35,z-.5);for(const a of[-1,1])for(const b of[-1.3,1.3])q.cyl(.38,.38,.3,0x201e25,x+a*.95,y+.38,z+b,0,1.5708,8)}}
  sign('BRATS',G.x-G.a-8,G.z+G.b-4,0,{h:2.6,w:4})}}
/* ================= Madison: the Terrace, the sail school and the Capitol ================= */
{const T_=L.TERRACE,MY=L.MEND.y,SS=0xd8c29a,SS2=0xc4ab82,ROOF=0xb5523a,WH=0xf6f1e4,WOOD=0xb98a5a,WOOD2=0x8a6a48,CH=[0xf2b132,0xe06a2c,0x4f8a4a],UP=[0,1,0],r=rng(53);
 const gy=(x,z)=>land(x,z);
 /* flagstones, the low stone wall at the water, steps down */
 {const g=at(-500,70);for(let x=T_.x0;x<T_.x1;x+=3)for(let z=T_.z0;z<T_.z1;z+=3)g.box(2.92,.16,2.92,(x/3+z/3)%2?SS:SS2,x+1.5,gy(x+1.5,z+1.5)+.04,z+1.5);
  for(let x=T_.x0;x<T_.x1;x+=3){const z=T_.z0,y=gy(x+1.5,z+1);g.box(2.9,1.6,.7,SS2,x+1.5,y-.62,z-.2);for(let k=1;k<3;k++)if((x-T_.x0)%12<6)g.box(2.9,.3,.6,SS,x+1.5,y-k*.34,z-.3-k*.55)}}
 /* the sunburst chairs round little tables, in the three colours, and striped umbrellas */
 const chair=(x,z,yaw,c)=>{const g=at(x,z).at(x,gy(x,z)+.1,z,yaw);g.cyl(.34,.34,.07,c,0,.46,0,0,0,10);for(const a of[-1,1]){g.rod([a*.26,0,.2],[a*.2,.46,.1],.035,c,.035,4);g.rod([a*.26,0,-.2],[a*.2,.46,-.1],.035,c,.035,4);g.rod([a*.33,.66,.02],[a*.3,.66,-.28],.04,c,.04,4)}for(let i=-3;i<=3;i++){const a=i*.3;g.rod([0,.5,-.3],[Math.sin(a)*.46,.5+Math.cos(a)*.52,-.36],.032,c,.05,4)}g.torus(.5,.035,c,0,.52,-.355,0,0,0,3.1416,14,4);g.pop()};
 for(let i=0;i<14;i++){const x=T_.x0+4+(i%7)*4.7+(i>6?2:0),z=T_.z0+4+(i/7|0)*8+r()*1.6,g=at(x,z),y=gy(x,z),c=CH[i%3];g.cyl(.6,.6,.07,c,x,y+.85,z,0,0,12);g.cyl(.05,.05,.75,0x3a3f4a,x,y+.45,z,0,0,5);if(i%4===1){g.cyl(.05,.05,2,0xd9d5da,x,y+1.8,z,0,0,5);g.cyl(0,1.7,.75,i%8===1?0xc8242b:0xf6f1e4,x,y+2.9,z,0,0,10)}for(const a of[0,2.1,4.2]){const q=a+r()*.6,X=x+Math.sin(q)*1.25,Z=z+Math.cos(q)*1.25;chair(X,Z,q+3.1416,c)}}
 /* the lakeside stage */
 {const x=-512,z=74,y=gy(x,z),g=at(x,z);g.box(7,.8,5,WOOD2,x,y+.4,z);for(const a of[-1,1])g.box(.2,3.6,.2,WH,x+a*3.3,y+2.6,z+2.3);g.box(7.4,.25,5.4,ROOF,x,y+4.5,z);g.box(6.6,.5,.12,0x2f3e5c,x,y+4,z+2.5);block(x-3.5,x+3.5,z-2.5,z+2.5,y+.8)}
 /* the Union: sandstone, round arches, red tile */
 {const{x,z}=L.UNION,y=gy(x,z);house(x,z,30,11,9,SS,{gable:3.2,roof:ROOF,y:y-.3,plain:1});const g=at(x,z);
  for(let i=-5;i<=5;i++){const X=x+i*2.6,Z=z-5.56;glowGeo.quad([X+.7,y+.8,Z],[X-.7,y+.8,Z],[X-.7,y+2.6,Z],[X+.7,y+2.6,Z],0xffd98a,[0,0,-1]);g.torus(.78,.14,WH,X,y+2.6,Z,0,0,0,3.1416,12,4);glowGeo.cyl(.68,.68,.05,0xffd98a,X,y+2.6,Z+.02,1.5708,0,14);g.box(1,1.6,.1,0x3a4660,X,y+6,Z)}
  g.box(30.4,.4,.5,WH,x,y+4.4,z-5.5);for(const s of[-1,1]){g.box(5,12,5,SS2,x+s*15,y+5.7,z);g.cyl(0,4,3,ROOF,x+s*15,y+13.2,z,0,0,4,.785);block(x+s*15-2.5,x+s*15+2.5,z-2.5,z+2.5,y+12)}
  sign('MEMORIAL UNION TERRACE',x,z-5.9,3.1416,{y:y+10.2,w:13,ht:1.5,free:1})}
 /* the sail school: boathouse, the long pier and the club dinghies on their moorings */
 {const x=-455,z=68,y=gy(x,z),g=at(x,z);house(x,z,9,7,4,0xf2ead8,{gable:2,roof:0x2f5f8f,y:y-.3,plain:1});for(const a of[-2.6,0,2.6])g.box(2,2.4,.1,0x2f5f8f,x+a,y+1.2,z-3.56);for(const a of[0,1,2])g.rod([x+6.2,y+.5+a*.55,z-2],[x+6.2,y+.5+a*.55,z+2.4],.16,a%2?0xfbf6ea:0x3f9c95,.16,6);for(const s of[-2,2.4])g.box(.14,2,.14,WOOD2,x+6.2,y+1,z+s);
  sign('SAIL SCHOOL',x,z-3.8,3.1416,{y:y+5.2,w:6,ht:1.2,free:1});
  const D=L.MDOCK,n=18,dg=at(-455,48);for(let i=0;i<n;i++){const Z=D.z0+(i+.5)*(D.z1-D.z0)/n;dg.box(D.x1-D.x0,.14,(D.z1-D.z0)/n-.07,i%2?0xc79a63:0xb98a55,x,D.y-.07,Z);if(i%3===0)for(const s of[-1,1])dg.cyl(.14,.14,3.4,WOOD2,x+s*1.6,D.y-1.6,Z,0,0,5)}
  dg.box(11,.16,3,0xb98a55,x,D.y-.08,D.z0-1.4);
  for(const[X,Z,yw,c]of[[-460.5,38,.2,0xe5574a],[-449.5,38,-.3,0x45b8e8],[-461,46,-.15,0xffcf3a],[-449,47,.3,0x4f8a4a],[-460.6,54,.1,0xf2ead8],[-449.6,55,-.2,0xc8412f],[-464,31,.5,0x45b8e8],[-446,31,-.5,0xffcf3a]]){const b=at(X,Z).at(X,MY,Z,yw);b.loft([[-1.9,.28,.05,.05],[-1.2,.22,.5,.24],[0,.2,.72,.26],[1.5,.24,.6,.24],[1.75,.28,.45,.18]],0xfbf6ea,10,c);b.box(.9,.06,1.6,WOOD,0,.43,.3);b.rod([0,.4,-.45],[0,4.6,-.45],.045,0xd9d5da,.035,5);b.rod([0,1.1,-.45],[0,1.05,1.35],.04,0xd9d5da,.04,4);b.tri([0,4.5,-.42],[0,1.15,-.42],[0,1.1,1.25],0xfffdf4,[1,0,0]);b.tri([0,4.5,-.42],[0,1.1,1.25],[0,1.15,-.42],0xfffdf4,[-1,0,0]);b.tri([.01,2.6,-.4],[.01,2,-.4],[.01,2.2,.5],c,[1,0,0]);b.tri([-.01,2.6,-.4],[-.01,2.2,.5],[-.01,2,-.4],c,[-1,0,0]);b.pop()}}
 /* the Wisconsin State Capitol: four wings, the white dome and the gold figure on top */
 {const{x,z}=L.CAPITOL,y=gy(x,z),g=at(x,z),W1=0xf2ede0,W2=0xded6c4,DK=0x6a7484;
  g.box(28,.6,9.4,W2,x,y+.3,z);g.box(9.4,.6,28,W2,x,y+.3,z);
  for(const[ax,az]of[[1,0],[-1,0],[0,1],[0,-1]]){const X=x+ax*9.5,Z=z+az*9.5,w=ax?9:8,d=ax?8:9;g.box(w,8,d,W1,X,y+4,Z);g.box(w+.5,.5,d+.5,W2,X,y+8.2,Z);block(X-w/2,X+w/2,Z-d/2,Z+d/2,y+8.4);
   const ex=x+ax*14.1,ez=z+az*14.1,sx=-az,sz=ax;for(let i=-2;i<=2;i++)g.cyl(.3,.34,5.4,W1,ex+ax*.5+sx*i*1.5,y+4,ez+az*.5+sz*i*1.5,0,0,8);g.box(ax?1.4:7.4,.6,ax?7.4:1.4,W2,ex+ax*.3,y+7,ez+az*.3);
   g.tri([ex+ax*.5+sx*3.7,y+7.3,ez+az*.5+sz*3.7],[ex+ax*.5-sx*3.7,y+7.3,ez+az*.5-sz*3.7],[ex+ax*.5,y+9.6,ez+az*.5],W1,[ax,0,az]);
   for(let i=-2;i<=2;i++)for(const h of[2.2,4.8])g.box(ax?.1:.7,1.4,ax?.7:.1,DK,x+ax*14.06+sx*i*1.5,y+h,z+az*14.06+sz*i*1.5)}
  g.box(11,11,11,W1,x,y+5.5,z);block(x-5.5,x+5.5,z-5.5,z+5.5,y+11);
  g.cyl(5.4,5.6,1.2,W2,x,y+11.6,z,0,0,24);g.cyl(3.9,3.9,5,W1,x,y+14.6,z,0,0,24);for(let i=0;i<20;i++){const a=i*.31416;g.cyl(.24,.27,4.4,W1,x+Math.cos(a)*4.7,y+14.4,z+Math.sin(a)*4.7,0,0,6)}
  g.cyl(5.1,5.1,.6,W2,x,y+17,z,0,0,24);g.cyl(3.8,4.1,2,W1,x,y+18.2,z,0,0,24);g.ball(3.9,W1,x,y+19.1,z,1,1.18,1,22);for(let i=0;i<10;i++){const a=i*.628;for(let k=0;k<6;k++){const p=q=>[x+Math.cos(a)*3.94*Math.cos(q),y+19.1+Math.sin(q)*4.64,z+Math.sin(a)*3.94*Math.cos(q)];g.rod(p(k*.23),p((k+1)*.23),.09,W2,.09,4)}}
  g.cyl(1.2,1.3,2.2,W1,x,y+24.3,z,0,0,12);g.cyl(.2,1.35,1,W2,x,y+25.9,z,0,0,12);glowGeo.cyl(.18,.32,1.5,0xffd45a,x,y+27.1,z,0,0,8);glowGeo.ball(.28,0xffd45a,x,y+28.1,z,1,1,1,8);glowGeo.rod([x,y+27.4,z],[x-.7,y+28.4,z-.3],.07,0xffd45a,.07,4);block(x-4.5,x+4.5,z-4.5,z+4.5,y+22);
  /* trees and a flag on the square */
  for(let i=0;i<16;i++){const a=i*.3927+.2,X=x+Math.cos(a)*19,Z=z+Math.sin(a)*19;if(X>-421||Z>121)continue;const Y=gy(X,Z);g.cyl(.2,.3,2,0x6b4c38,X,Y+1,Z,0,0,5);g.ball(1.7,i%2?0x5f9a4a:0x74ad56,X,Y+3.2,Z,1,.9,1,7)}}}
/* ================= Lake Superior: painted cliffs, sea arches, a sea stack and a waterfall ================= */
{const BAND=[0xd9b183,0xc98a52,0xe6cfa4,0xb8603a,0xd9a05a,0x8f4a35,0xe9ddc2],h2=(a,b)=>L.hash(a*7+3,b*13+1);
 /* the colour at a place on the face: flat beds of sandstone, then long stains run down from the lip: iron, copper, black, white */
 const paint=(x,y,top)=>{const bed=BAND[Math.floor((y+2.2*noise(x*.05,3)+40)/3.1)%BAND.length],n=noise(x*.21,5),m=noise(x*.13+40,9),run=(top-y)/Math.max(top,1),len=.35+noise(x*.3,2)*.75;
  if(run<len){if(n>.66)return 0xa8462c;if(n<.27)return 0x3f342f;if(m>.68)return 0x6f9c86;if(m<.25)return 0xf2ead8}return bed};
 const face=(x,y)=>L.supZ(x)-1.5-2.6*noise(x*.11,y*.19)-1.1*noise(x*.37,y*.5+7)+(y<2?-1.2:0);
 const step=2.7,rows=9;
 for(let x=-592;x<250;x+=step){const top=x2=>{const d=L.cliffH(x2);return d<9?0:Math.max(2,land(x2,L.supZ(x2)+4.5)+.25)};const ta=top(x),tb=top(x+step);if(!ta&&!tb)continue;const g=at(x,L.supZ(x));
  for(let j=0;j<rows;j++){const u=j/rows,v=(j+1)/rows,ya=lerp(-3,ta,u),yb=lerp(-3,tb,u),yc=lerp(-3,tb,v),yd=lerp(-3,ta,v);g.quad([x,ya,face(x,ya)],[x+step,yb,face(x+step,yb)],[x+step,yc,face(x+step,yc)],[x,yd,face(x,yd)],paint(x+step/2,(ya+yc)/2,(ta+tb)/2),[0,0,-1])}
  g.quad([x,ta,face(x,ta)],[x+step,tb,face(x+step,tb)],[x+step,tb-.2,L.supZ(x+step)+4.6],[x,ta-.2,L.supZ(x)+4.6],0xb99a72,[0,1,0]);
  if(Math.min(ta,tb)>9)block(x,x+step,L.supZ(x+step/2)-3,L.supZ(x+step/2)+.6,Math.min(ta,tb)-1.6)}
 /* a lump of bedded stone, for the arches and stacks */
 const lumpAt=(g,x,y,z,sx,sy,sz,k)=>g.box(sx,sy,sz,BAND[(Math.floor(y/3.1)+40)%BAND.length],x+(h2(k,1)-.5)*.5,y,z+(h2(k,2)-.5)*.5,(h2(k,3)-.5)*.12,(h2(k,4)-.5)*.3,(h2(k,5)-.5)*.12);
 const pine=(g,x,y,z,s)=>{g.cyl(.16*s,.24*s,1.6*s,0x6b4c38,x,y+.8*s,z,0,0,5);for(let i=0;i<3;i++)g.cyl(0,(1.5-i*.35)*s,(1.9-i*.3)*s,0x2f5a40,x,y+(1.9+i*1.05)*s,z,0,0,7)};
 /* sea arches: one weathered rib of stone from the foot of the cliff to a foot out in the lake, so you paddle through along the shore */
 const rib=(g,pts,rad,seed)=>{const m=9,rings=pts.map((p,i)=>{const a=pts[Math.max(0,i-1)],b=pts[Math.min(pts.length-1,i+1)],ty=b[1]-a[1],tz=b[2]-a[2],l=Math.hypot(ty,tz)||1;return Array.from({length:m},(_,k)=>{const q=k/m*6.2832,r=rad[i]*(.82+.36*L.hash(seed+i*13,k*7)),u=Math.cos(q)*r*1.05,v=Math.sin(q)*r;return[p[0]+u,p[1]+tz/l*v,p[2]-ty/l*v]})});
  for(let i=0;i+1<rings.length;i++)for(let k=0;k<m;k++){const a=rings[i][k],b=rings[i][(k+1)%m],c=rings[i+1][(k+1)%m],d=rings[i+1][k],y=(a[1]+b[1]+c[1]+d[1])/4,col=BAND[(Math.floor((y+noise(a[0]*.3,a[2]*.3)*1.6+40)/2.3))%BAND.length],mid=[(a[0]+c[0])/2,(a[1]+c[1])/2,(a[2]+c[2])/2],o=[mid[0]-(pts[i][0]+pts[i+1][0])/2,mid[1]-(pts[i][1]+pts[i+1][1])/2,mid[2]-(pts[i][2]+pts[i+1][2])/2];g.quad(a,b,c,d,col,o);g.quad(d,c,b,a,col,o)}};
 for(const[i,A]of L.ARCHES.entries()){const z0=L.supZ(A.x)-2.5,z1=z0-A.out,zm=(z0+z1)/2,r=A.out/2,g=at(A.x,zm),H=A.h,pts=[],rad=[];
  for(let k=0;k<=4;k++){pts.push([A.x,lerp(-3,H*.45,k/5),z0]);rad.push(3.9-k*.22)}
  for(let k=0;k<=14;k++){const a=k/14*3.1416;pts.push([A.x,H*.45+Math.sin(a)*H*.55,zm+Math.cos(a)*r]);rad.push(3-Math.sin(a)*1.05)}
  for(let k=4;k>=0;k--){pts.push([A.x,lerp(-3,H*.45,k/5),z1]);rad.push(3.9-k*.22)}
  rib(g,pts,rad,i*101+7);for(const z of[z0,z1])post(A.x,z,2.9,H*.55)
  for(const[dx,dz]of[[-.6,-.2],[.7,.18],[.1,.02]])pine(g,A.x+dx,H+.9,zm+dz*r,.7+h2(i,dx*9|0)*.3)}
 /* Chapel Rock: a stack with one stubborn pine */
 {const{x,out}=L.CHAPEL,z=L.supZ(x)-out,g=at(x,z);for(let y=-3,k=0;y<17;y+=2.3,k++){const w=9-k*.45+(k>5?1.4:0);lumpAt(g,x,y+1.1,z,w,2.5,w*.85,900+k)}pine(g,x+1,17.6,z,1.7);post(x,z,4.2,17.5)}
 /* the falls */
 {const x=L.FALLS.x,z=L.supZ(x),top=land(x,z+4.5)+.4,P=[],Uv=[],Len=[],ix=[],n=10;for(let k=0;k<=n;k++){const t=k/n,y=lerp(top,.1,t),zz=face(x,y)-.5-Math.sin(t*1.57)*2.2;for(const s of[0,1]){P.push(x+(s-.5)*(3.2+t*2.4),y,zz);Uv.push(s,t);Len.push(top)}if(k){const a=(k-1)*2;ix.push(a,a+2,a+1,a+1,a+2,a+3)}}
  const q=new THREE.BufferGeometry();q.setAttribute('position',new THREE.Float32BufferAttribute(P,3));q.setAttribute('uv',new THREE.Float32BufferAttribute(Uv,2));q.setAttribute('len',new THREE.Float32BufferAttribute(Len,1));q.setIndex(ix);const m=new THREE.Mesh(q,fallMat());m.renderOrder=6;scene.add(m);jet(x,.4,face(x,0)-3,7,2.6,0,-1.5)}
 /* the cove: a boardwalk, a rack of kayaks and a sign */
 {const x=L.COVE.x,z=L.supZ(x)+13,y=land(x+9,z),g=at(x+9,z);for(const s of[-1,1])g.box(.2,1.8,.2,0x7a5a42,x+9+s*2,y+.8,z);for(let k=0;k<3;k++){g.box(4.4,.14,.2,0x7a5a42,x+9,y+.45+k*.6,z);g.ball(1,[0xf28a2a,0xffd23f,0x3fb6c8][k],x+9,y+.68+k*.6,z+.45,2.1,.22,.34,10)}
  sign('MINERS BEACH KAYAKS',x+9,z+1.4,3.1416,{h:2.6,w:7,ht:1.2})}
 sign('LAKE SUPERIOR',-20,-530,0,{h:2.4,w:7,ht:1.3})}
/* ================= the fly-in at Oshkosh ================= */
{const A=L.AIR,Y0=A.y,WH=0xfbf6ea,K=0x26242b,RD=0xd8432b,BL=0x2f5f8f,YE=0xffc93a,BR=0x7a4a2c,r=rng(64);
 /* the runway: centre dashes, piano keys, the numbers, edge lamps */
 {const g=at((A.rx0+A.rx1)/2,A.rz);for(let x=A.rx0+26;x<A.rx1-22;x+=12){const q=at(x,A.rz);q.box(6,.05,.5,WH,x,Y0+.07,A.rz)}for(const s of[-1,1]){const x=s<0?A.rx0+7:A.rx1-7;for(let i=-3;i<=3;i++)if(i)at(x,A.rz).box(8,.05,1,WH,x,Y0+.07,A.rz+i*2.1)}
  for(let x=A.rx0;x<=A.rx1;x+=17)for(const s of[-1,1])glowGeo.ball(.3,0xffd98a,x,Y0+.4,A.rz+s*(A.hw+.6),1,1,1,4)}
 sign('27',A.rx1-17,A.rz-A.hw-3,0,{y:Y0+.4,w:4,ht:1.6});sign('09',A.rx0+17,A.rz-A.hw-3,0,{y:Y0+.4,w:4,ht:1.6});
 /* the tower */
 {const x=-96,z=-430,g=at(x,z);g.cyl(2.2,3,16,0xe2dbd0,x,Y0+8,z,0,0,10);g.cyl(4.2,3.2,.8,BL,x,Y0+16.2,z,0,0,10);g.cyl(3.6,3.2,3.2,0x2a3444,x,Y0+18.2,z,0,0,10);for(let i=0;i<10;i++){const a=i*.628;glowGeo.box(1.2,1.6,.1,0x9ad8ff,x+Math.sin(a)*3.45,Y0+18.3,z+Math.cos(a)*3.45,0,a)}g.cyl(0,4.4,1.6,RD,x,Y0+20.6,z,0,0,10);g.cyl(.08,.08,4,K,x,Y0+23,z,0,0,4);glowGeo.ball(.35,0xff5a4a,x,Y0+25.2,z,1,1,1,6);block(x-3,x+3,z-3,z+3,Y0+20);sign('OSHKOSH TOWER',x,z+3.6,0,{y:Y0+9,w:6,ht:1,free:1})}
 /* striped tents and exhibit halls along the south side */
 for(let i=0;i<7;i++){const x=-318+i*19+(i>2?104:0),z=-409,g=at(x,z),c=[RD,BL,YE,0x3f9c95][i%4];for(const a of[-1,1])for(const b of[-1,1])g.cyl(.12,.12,2.6,WH,x+a*4,Y0+1.3,z+b*3,0,0,5);g.cyl(0,5.8,2.6,c,x,Y0+3.9,z,0,0,4,.785);g.cyl(0,2.6,1.2,WH,x,Y0+5,z,0,0,4,.785);for(let k=-1;k<=1;k++)g.box(1.6,.9,.9,WOODc,x+k*2.4,Y0+.45,z+2)}
 /* the great brown arch over the way in */
 {const x=-196,z=-401,g=at(x,z),R=9;for(let i=0;i<16;i++){const a=i/16*3.1416,b=(i+1)/16*3.1416;g.rod([x+Math.cos(a)*R,Y0+Math.sin(a)*R*.95,z],[x+Math.cos(b)*R,Y0+Math.sin(b)*R*.95,z],.75,BR,.75,6)}post(x-R,z,1,Y0+4);post(x+R,z,1,Y0+4);sign('EAA FLY-IN  OSHKOSH',x,z+.9,0,{y:Y0+9.4,w:13,ht:1.8,free:1})}
 sign('WALK UP TO A PLANE TO FLY IT',-196,-428,0,{h:1.8,w:11,ht:1.2});
 /* windsock, fuel truck, camping planes' little tents and lawn chairs behind a rope */
 {const g=at(-280,-448);g.cyl(.1,.1,6,WH,-280,Y0+3,-448,0,0,5);for(let i=0;i<4;i++)g.cyl(.55-i*.1,.45-i*.1,.9,i%2?WH:0xff7a2a,-279.4+i*.85,Y0+5.8-i*.1,-448,0,1.5708,8);post(-280,-448,.3,Y0+6)}
 {const x=-108,z=-446,g=at(x,z);g.box(5,1.4,2.2,0xf2f0e8,x,Y0+1.3,z);g.cyl(1.1,1.1,3.6,BL,x-.6,Y0+2.5,z,0,1.5708,10);g.box(1.6,1.6,2.2,RD,x+2.6,Y0+1.8,z);for(const a of[-1.8,2])for(const b of[-1.1,1.1])g.cyl(.55,.55,.35,K,x+a,Y0+.55,z+b,1.5708,0,8);block(x-3,x+3.6,z-1.4,z+1.4,Y0+3)}
 for(let x=-316;x<-270;x+=7)for(const z of[-432,-422]){const g=at(x,z),X=x+r()*3,Z=z+r()*3;g.cyl(0,1.7,1.5,[RD,BL,YE,0x3f9c95,0xf4a6c8][(r()*5)|0],X,Y0+.75,Z,0,0,4,r());g.box(.7,.5,.7,0x45b8e8,X+2.2,Y0+.25,Z+1)}
 for(let x=-262;x<=-126;x+=6){const g=at(x,-435);g.cyl(.08,.08,1,WH,x,Y0+.5,-435,0,0,4);if(x<-126&&Math.abs(x+196)>8)g.rod([x,Y0+.9,-435],[x+6,Y0+.9,-435],.03,RD,.03,3)}}
/* ================= the eclipse simulator, on its own still lake ================= */
{const E=L.ECL,Y=E.y+1.4,S=0xd8cdb8,S2=0xc4b8a2,WH=0xf2f0ea,K=0x26242b,WOOD=0xb98a5a,NV=0x1f2a4a,GO=0xe6b84a;
 /* the terrace at the water's edge: flagstones, a low lip, chairs and two telescopes, all facing west */
 for(let x=-511.5;x<-480;x+=3)for(let z=112;z<153;z+=3)at(x,z).box(2.92,.2,2.92,((x/3|0)+(z/3|0))%2?S:S2,x+1.5,Y-.02,z+1.5);
 for(let z=112;z<153;z+=3)at(-511.5,z).box(.6,1.6,2.9,S2,-511.5,Y-.7,z+1.5);
 for(const z of[124,127,137,140]){const g=at(-505,z);g.box(1,.14,.9,NV,-505,Y+.55,z);g.box(.14,.9,.9,NV,-504.4,Y+.95,z,0,0,-.35);for(const s of[-.4,.4]){g.box(.9,.1,.1,WOOD,-504.9,Y+.3,z+s);g.box(.1,.55,.1,WOOD,-505.3,Y+.28,z+s)}}
 for(const z of[118,147]){const g=at(-506,z);for(let i=0;i<3;i++){const a=i*2.09;g.rod([-506+Math.cos(a)*.7,Y,z+Math.sin(a)*.7],[-506,Y+1.6,z],.06,K,.06,4)}g.rod([-505.2,Y+1.4,z],[-507.4,Y+2.5,z],.22,WH,.3,8);g.cyl(.32,.32,.2,GO,-507.4,Y+2.5,z,0,1.107,10)}
 /* the way in: an arch with a black sun and its gold corona */
 {const x=-486,z=149,g=at(x,z);for(const s of[-1,1]){g.box(1,6.4,1,NV,x,Y+3.2,z+s*4.4);post(x,z+s*4.4,.8,Y+6)}g.box(1.1,.8,10,NV,x,Y+6.6,z);g.torus(1.5,.16,GO,x,Y+8.7,z,0,1.5708,0,6.283,24,6);for(let i=0;i<14;i++){const a=i*.449;g.rod([x,Y+8.7+Math.sin(a)*1.7,z+Math.cos(a)*1.7],[x,Y+8.7+Math.sin(a)*(2.4+(i%2)*.7),z+Math.cos(a)*(2.4+(i%2)*.7)],.08,GO,.02,4)}g.cyl(1.4,1.4,.2,0x0b0a14,x,Y+8.7,z,0,1.5708,24);sign('ECLIPSE SIMULATOR',x+.6,z,1.5708,{y:Y+5,w:8,ht:1.1,free:1})}
 /* the observatory behind, with its slit open to the west */
 {const x=-481,z=118,g=at(x,z);g.cyl(5,5,4.4,WH,x,Y+2.2,z,0,0,18);g.ball(5,0xc9ced6,x,Y+4.4,z,1,.9,1,18);g.box(3,3.8,1.1,0x14121f,x-3.4,Y+6.6,z,0,0,.72);g.rod([x-2,Y+6,z],[x-6.2,Y+9,z],.45,WH,.6,8);g.box(.3,2.6,1.8,NV,x-5,Y+1.3,z);block(x-5,x+5,z-5,z+5,Y+7)}}
/* ================= the cross country course ================= */
{const P=L.XC.pts,n=P.length,w=L.XC.w,RD=0xd8432b,WH=0xfbf6ea,GR=0x2f8a4a,K=0x6b4c38;
 /* flags down both sides, red to your right and white to your left, the whole way round */
 let run=0;for(let i=0;i<n;i++){const a=P[i],b=P[(i+1)%n],dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz)||1,nx=-dz/l,nz=dx/l;run+=l;if(run<9)continue;run=0;for(const s of[-1,1]){const x=a[0]+nx*s*(w+.4),z=a[1]+nz*s*(w+.4),y=land(x,z),g=at(x,z);g.cyl(.08,.08,1.5,K,x,y+.75,z,0,0,4);g.box(.5,.34,.06,s>0?RD:WH,x+dx/l*.26,y+1.32,z+dz/l*.26,0,Math.atan2(-dz,dx))}}
 /* the start and finish gate, lit up like the house */
 {const a=P[0],b=P[1],dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz),nx=-dz/l,nz=dx/l,y=land(a[0],a[1]),g=at(a[0],a[1]),H=4.6,p=(s,h)=>[a[0]+nx*s*(w+.5),y+h,a[1]+nz*s*(w+.5)];
  for(const s of[-1,1]){g.rod(p(s,-.3),p(s,H),.28,GR,.24,6);post(p(s,0)[0],p(s,0)[2],.4,y+H)}g.rod(p(-1,H),p(1,H),.28,GR,.28,6);
  const C=[0xff3b30,0x2ecc55,0x3a8bff,0xffd23f,0xfff4d6];let k=0;for(const s of[-1,1])for(let h=.4;h<H;h+=.55){const q=p(s,h);glowGeo.ball(.16,C[k++%5],q[0]+dx/l*.3,q[1],q[2]+dz/l*.3,1,1,1,4)}for(let t=-.95;t<=.96;t+=.1){const q=p(t,H-.35);glowGeo.ball(.16,C[k++%5],q[0],q[1],q[2],1,1,1,4)}
  sign('CROSS COUNTRY',a[0],a[1],Math.atan2(-dx,-dz),{y:y+H+.3,w:7,ht:1.2,free:1})}}
/* ================= the Dells ================= */
{const Y0=L.DELLS.y,WH=0xfbf6ea,RD=0xd8432b,WOOD=0xd9b88a,WOOD2=0xb98a5a,BL=0x2f5f8f,YE=0xffc93a,K=L.KART,c=L.COASTER;
 /* the kart track: striped kerbs, tyre stacks on the outside of the bends, a start gantry and a little stand */
 {const P=K.pts,n=P.length;for(let i=0;i<n;i++){const a=P[i],b=P[(i+1)%n],dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz)||1,nx=-dz/l,nz=dx/l,g=at(a[0],a[1]),yaw=Math.atan2(dx,dz);
   for(const s of[-1,1]){g.box(.55,.1,l+.15,i%2?RD:WH,(a[0]+b[0])/2+nx*s*K.w,Y0+.08,(a[1]+b[1])/2+nz*s*K.w,0,yaw);
    if(i%3===0){const x=a[0]+nx*s*(K.w+1.5),z=a[1]+nz*s*(K.w+1.5);if(!P.some(p=>Math.hypot(p[0]-x,p[1]-z)<K.w+1.1))for(let k=0;k<2;k++)g.torus(.42,.2,k?0x26242b:[RD,YE,BL][(i/3|0)%3],x,Y0+.2+k*.34,z,1.5708,0,0,6.283,10,5)}}}
  const[sx,sz]=P[0],g=at(sx,sz-4);for(const s of[-1,1])g.box(.5,6,.5,BL,sx+s*(K.w+1),Y0+3,sz-4);g.box(K.w*2+2.6,1.1,.6,BL,sx,Y0+6,sz-4);for(let i=-6;i<=6;i++)for(const k of[0,1])g.box(.55,.45,.66,(i+k)&1?0x26242b:WH,sx+i*.6,Y0+5.8+k*.45,sz-4);sign('DELLS GRAND PRIX',sx,sz-4.4,0,{y:Y0+7,w:11,ht:1.4,free:1});
  for(let i=0;i<5;i++)g.box(2,.5+i*.5,16,i%2?0xc9c2b8:0xe2dbd0,sx-K.w-8-i*2,Y0+.25+i*.25,sz-14);block(sx-K.w-18,sx-K.w-7,sz-22,sz-6,Y0+2.6)}
 /* The Lumberjack: red rails on a white wooden trestle */
 {const N=c.N,R3=i=>{i=(i+N)%N;const p=c.P[i],u=c.U[i],a=c.P[(i+N-1)%N],b=c.P[(i+1)%N],t=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],l=Math.hypot(...t),T=t.map(v=>v/l),r=[T[1]*u[2]-T[2]*u[1],T[2]*u[0]-T[0]*u[2],T[0]*u[1]-T[1]*u[0]];return{p,u,r}},o=(q,x,y)=>[0,1,2].map(j=>q.p[j]+q.r[j]*x+q.u[j]*y);
  for(let i=0;i<N;i+=2){const A=R3(i),B=R3(i+2),g=at(A.p[0],A.p[2]);for(const s of[-1,1]){g.rod(o(A,s*.55,0),o(B,s*.55,0),.09,RD,.09,4);g.rod(o(A,s*.95,-.18),o(B,s*.95,-.18),.1,0xf6ead2,.1,4)}g.rod(o(A,-.95,-.14),o(A,.95,-.14),.08,WOOD,.08,4);
   if(i%4===0){const gy=land(A.p[0],A.p[2]),h=A.p[1]-gy;if(h>1){const P0=o(A,-.95,-.2),Q=o(A,.95,-.2),k=.02*h,fl=[P0[0]+(P0[0]-Q[0])*k,gy-.2,P0[2]+(P0[2]-Q[2])*k],fr=[Q[0]+(Q[0]-P0[0])*k,gy-.2,Q[2]+(Q[2]-P0[2])*k];g.rod(fl,P0,.13,0xf6ead2,.12,4);g.rod(fr,Q,.13,0xf6ead2,.12,4);const M=t=>[0,1,2].map(j=>lerp(fl[j],P0[j],t)),V=t=>[0,1,2].map(j=>lerp(fr[j],Q[j],t)),m=Math.max(1,Math.round(h/4.5));for(let q=0;q<m;q++){g.rod(M(q/m),V((q+1)/m),.07,WOOD,.07,3);if(q)g.rod(M(q/m),V(q/m),.07,WOOD,.07,3)}post(A.p[0],A.p[2],.5,A.p[1]-3.2)}}}
  const{x,z}=c.station,g=at(x,z);for(const s of[-1,1]){g.box(14,1,2.4,0xf0dfcc,x,Y0+.5,z+s*2.7);for(const e of[-1,0,1])g.cyl(.16,.16,4.4,0x7a4a2c,x+e*6,Y0+3,z+s*3.7,0,0,6)}for(let i=0;i<11;i++)g.box(1.4,.2,9,i%2?0x2f5f3a:0x3f7a52,x-7+i*1.4,Y0+5.4,z);sign('THE LUMBERJACK',x,z+4.8,0,{w:9,ht:1.6,y:Y0+5.8,free:1,neon:1})}
 /* water slides off a tall tower, each ending in a pool */
 for(const[x,z,h,col]of[[-398,-524,17,0x45b8e8],[-548,-533,14,0xffc93a]]){const g=at(x,z);for(const s of[-1,1])for(const q of[-1,1])g.box(.35,h,.35,WOOD2,x+s*1.6,Y0+h/2,z+q*1.6);g.box(4,.3,4,WOOD2,x,Y0+h,z);g.cyl(0,3.2,2.4,RD,x,Y0+h+3,z,0,0,4,.785);for(const s of[-1,1])g.box(.14,2,.14,WOOD2,x+s*1.7,Y0+h+1,z+1.7);
  for(const[k,C]of[[0,col],[1,RD]]){const m=30,p=i=>{const t=i/m,a=t*9+k*3.14,r=3+t*4.5;return[x+Math.cos(a)*r,Y0+h*(1-t)*.98+.5,z+Math.sin(a)*r]};for(let i=0;i<m;i++){g.rod(p(i),p(i+1),.55,C,.55,7);if(i%5===2){const q=p(i);g.cyl(.1,.1,q[1]-Y0,0xc9c6c4,q[0],(q[1]+Y0)/2,q[2],0,0,4)}}const e=p(m);g.cyl(2,2,.3,0x7fd4ea,e[0],Y0+.15,e[2],0,0,14);g.torus(2,.2,WH,e[0],Y0+.3,e[2],1.5708,0,0,6.283,18,5)}block(x-2,x+2,z-2,z+2,Y0+h-1)}
 /* the strip: bright fronts and a big arch over the way in */
 for(const[i,[x,z,w,h,col,name]]of[[-520,-394,9,5,0xe5574a,'FUDGE'],[-508,-394,8,6,0x45b8e8,'MINI GOLF'],[-496,-394,9,5,0xffc93a,'CHEESE CURDS'],[-398,-392,9,5.5,0x3f9c95,'ARCADE']].entries()){const y=house(x,z,w,7,h,col,{gable:1.8,roof:i%2?0x5d4a52:0xa4553f,y:land(x,z)-.4,plain:1});const g=at(x,z);for(const s of[-1,1])g.box(2.2,1.8,.1,0x2a3444,x+s*2.2,y+1.6,z+3.56);for(let k=0;k<6;k++)g.box(w/6,.14,1.4,k%2?WH:RD,x-w/2+w/12+k*w/6,y+3.1,z+4,.35);sign(name,x,z+3.7,0,{y:y+h-1,w:w-1.6,ht:1.1,free:1})}
 {const x=-440,z=-378,y=land(x,z),g=at(x,z);for(const s of[-1,1]){g.box(1.2,9,1.2,0x7a4a2c,x+s*7,y+4.5,z);post(x+s*7,z,.9,y+9)}g.box(15.4,.5,.9,0x7a4a2c,x,y+9,z);sign('WISCONSIN DELLS',x,z+.55,0,{y:y+6.4,w:12,ht:2.3,neon:1,free:1})}}
/* ================= House on the Rock ================= */
{const H=L.HOTR,Y1=H.y,B=H.base,ST=[0x8d8478,0xa39a8c,0x7b746a,0xb0a590],DK=0x3a2f2a,WOOD=0x7a5340,ROOF=0x3f4a3c,WH=0xf2ead8,x=H.x,z=H.z,g=at(x,z),h2=k=>L.hash(k*31+5,k*7+2);
 /* the chimney: a stack of great weathered blocks, wider where it meets the house */
 for(let y=land(x,z)-1.5,k=0;y<Y1-.6;y+=2.4,k++){const t=(y-B)/(Y1-B),r=8.6-3.4*Math.sin(Math.min(1,Math.max(0,t))*3.14)+(t>.82?2.2:0);for(let i=0;i<5;i++){const a=i*1.257+k*.7,d=r*.52;g.box(r*.95,2.9,r*.8,ST[(i+k)%4],x+Math.cos(a)*d,y+1.3,z+Math.sin(a)*d*.8,(h2(k*5+i)-.5)*.16,a+(h2(i+k)-.5),(h2(k+i*3)-.5)*.16)}}
 block(x-7,x+7,z-6,z+6,Y1-2);for(let i=0;i<14;i++){const a=i*.449,d=9+h2(i)*4;g.ball(1.4+h2(i+40)*1.6,ST[i%4],x+Math.cos(a)*d,land(x+Math.cos(a)*d,z+Math.sin(a)*d*.8)+.5,z+Math.sin(a)*d*.8,1.1,.7,1,6)}
 /* the deck on top, and the low house: dark timber, paper-warm windows, wide hipped roofs one above another */
 g.box(25,.6,21,WOOD,x,Y1-.32,z);
 const roof=(cx,cz,y,w,d,hh)=>{const a=[cx-w/2,y,cz-d/2],b=[cx+w/2,y,cz-d/2],c=[cx+w/2,y,cz+d/2],e=[cx-w/2,y,cz+d/2],r0=[cx-w*.22,y+hh,cz],r1=[cx+w*.22,y+hh,cz];g.quad(e,c,r1,r0,ROOF);g.quad(b,a,r0,r1,ROOF);g.tri(c,b,r1,ROOF);g.tri(a,e,r0,ROOF);g.quad(a,b,c,e,DK,[0,-1,0]);g.rod(r0,r1,.18,DK,.18,4);for(const p of[a,b,c,e])g.rod(p,[p[0]+(p[0]-cx)*.09,p[1]+.55,p[2]+(p[2]-cz)*.09],.16,DK,.08,4)};
 for(const[dx,dz,w,d,hh]of[[-4.5,-3.5,11,9,3.4],[3,4.5,8,7,3],[-6,5,6,6,2.8]]){const cx=x+dx,cz=z+dz;g.box(w-1.6,hh,d-1.6,WOOD,cx,Y1+hh/2,cz);for(let i=0;i<Math.floor((w-2)/1.5);i++){for(const s of[-1,1])glowGeo.box(.9,1.5,.06,0xffd27a,cx-w/2+1.7+i*1.5,Y1+1.5,cz+s*(d/2-.78))}roof(cx,cz,Y1+hh,w+1.6,d+1.6,1.9);block(cx-w/2+.8,cx+w/2-.8,cz-d/2+.8,cz+d/2-.8,Y1+hh)}
 g.box(4,2.4,4,WOOD,x-4.5,Y1+6,z-3.5);roof(x-4.5,z-3.5,Y1+7.2,7,7,1.8);
 sign('THE HOUSE ON THE ROCK',x,z+10.8,0,{y:Y1-3.2,w:13,ht:1.7,free:1});
 /* rails you can vault: round the deck (open at the stairs and at the long room) and both walls of the Infinity Room */
 const rail=(ax,az,bx,bz,ya,yb,gap)=>{const l=Math.hypot(bx-ax,bz-az),n=Math.max(1,Math.round(l/1.1));for(let i=0;i<=n;i++){const t=i/n,px=lerp(ax,bx,t),pz=lerp(az,bz,t),py=lerp(ya,yb,t);if(gap&&gap(px,pz))continue;g.box(.12,1.1,.12,DK,px,py+.55,pz);post(px,pz,.3,py+1.1,{bot:py-.6});if(i<n){const t2=(i+1)/n,qx=lerp(ax,bx,t2),qz=lerp(az,bz,t2);if(!(gap&&gap(qx,qz)))g.rod([px,py+1.05,pz],[qx,lerp(ya,yb,t2)+1.05,qz],.07,WOOD,.07,4)}}};
 const gap=(px,pz)=>Math.hypot(px-H.b[0],pz-H.b[1])<4.2||px>x+11&&Math.abs(pz-z)<3.2;
 rail(x-12.4,z-10.4,x+12.4,z-10.4,Y1,Y1,gap);rail(x-12.4,z+10.4,x+12.4,z+10.4,Y1,Y1,gap);rail(x-12.4,z-10.4,x-12.4,z+10.4,Y1,Y1,gap);rail(x+12.4,z-10.4,x+12.4,z+10.4,Y1,Y1,gap);
 /* the Infinity Room: a long needle of glass with nothing under it */
 {const x0=x+12,R=H.reach,hw=u=>3.1*(1-u/R*.86),n=24;for(let i=0;i<n;i++){const a=i/n*R,b=(i+1)/n*R,wa=hw(a),wb=hw(b);g.quad([x0+a,Y1+.02,z+wa],[x0+b,Y1+.02,z+wb],[x0+b,Y1+.02,z-wb],[x0+a,Y1+.02,z-wa],i%2?0x9a5a44:0x8a4a38,[0,1,0]);g.quad([x0+a,Y1-.4,z-wa],[x0+b,Y1-.4,z-wb],[x0+b,Y1-.4,z+wb],[x0+a,Y1-.4,z+wa],DK,[0,-1,0]);
   for(const s of[-1,1]){g.quad([x0+a,Y1-.4,z+s*wa],[x0+b,Y1-.4,z+s*wb],[x0+b,Y1+.15,z+s*wb],[x0+a,Y1+.15,z+s*wa],DK,[0,0,s]);g.rod([x0+a,Y1,z+s*wa],[x0+a,Y1+3,z+s*wa],.07,WH,.07,4);g.rod([x0+a,Y1+3,z+s*wa],[x0+b,Y1+3,z+s*wb],.09,DK,.09,4);g.rod([x0+a,Y1+1.1,z+s*wa],[x0+b,Y1+1.1,z+s*wb],.06,WOOD,.06,4);post(x0+a,z+s*wa,.3,Y1+1.1,{bot:Y1-1});post(x0+(a+b)/2,z+s*(wa+wb)/2,.3,Y1+1.1,{bot:Y1-1})}
   if(i%2===0){g.rod([x0+a,Y1+3,z-wa],[x0+a,Y1+3.9,z],.07,DK,.07,4);g.rod([x0+a,Y1+3,z+wa],[x0+a,Y1+3.9,z],.07,DK,.07,4)}g.rod([x0+a,Y1+3.9,z],[x0+b,Y1+3.9,z],.1,DK,.1,4)}
  for(let k=0;k<3;k++){const u=R*(.12+k*.14);g.rod([x0+u,Y1-.4,z],[x0-1,Y1-5-k*2.4,z],.22,DK,.28,5)}}
 /* the long stair up, on timber legs, from a little gatehouse */
 {const[ax,az]=H.a,[bx,bz]=H.b,dx=bx-ax,dz=bz-az,l=Math.hypot(dx,dz),nx=-dz/l,nz=dx/l,n=34,yaw=Math.atan2(dx,dz);for(let i=0;i<n;i++){const t=(i+.5)/n,px=ax+dx*t,pz=az+dz*t,py=lerp(B,Y1,t);g.box(4.4,.3,l/n+.1,i%2?WOOD:0x8a6148,px,py-.16,pz,0,yaw);if(i%5===2)for(const s of[-1,1]){const gy=land(px+nx*s*2,pz+nz*s*2);if(py-gy>1.5)g.rod([px+nx*s*2,gy-.3,pz+nz*s*2],[px+nx*s*2,py-.3,pz+nz*s*2],.2,DK,.18,5)}}
  for(const s of[-1,1])rail(ax+nx*s*2.3,az+nz*s*2.3,bx+nx*s*2.3,bz+nz*s*2.3,B,Y1,(px,pz)=>Math.abs(px-x)<12&&Math.abs(pz-z)<10);
  for(const s of[-1,1])g.box(.5,4,.5,DK,ax+nx*s*2.8,B+2,az+nz*s*2.8);roof(ax,az,B+4,8,6,1.6)}
 /* the carousel house: the biggest one indoors, red and gold under a tent of a roof */
 {const cx=x-22,cz=z-18,y=land(cx,cz),q=at(cx,cz);q.cyl(8,8,.4,0x8f3234,cx,y+.2,cz,0,0,28);for(let i=0;i<14;i++){const a=i*.4488;q.cyl(.2,.2,6,0xe6b84a,cx+Math.cos(a)*7.6,y+3.2,cz+Math.sin(a)*7.6,0,0,6)}q.cyl(8.6,8.6,.8,0x8f3234,cx,y+6.4,cz,0,0,28);q.cyl(0,8.8,4.4,0xb8433a,cx,y+9,cz,0,0,14);q.ball(.5,0xe6b84a,cx,y+11.5,cz,1,1,1,8);for(let i=0;i<28;i++){const a=i*.2244;glowGeo.ball(.18,0xffd98a,cx+Math.cos(a)*8.5,y+6.1,cz+Math.sin(a)*8.5,1,1,1,4)}
  const c=new Geo();c.cyl(1.2,1.2,5,0xe6b84a,0,2.8,0,0,0,10);c.cyl(6.4,6.4,.25,0xe6b84a,0,.55,0,0,0,24);for(let i=0;i<12;i++){const a=i*.5236,r=i%2?5.2:3.6,col=[0xfbf6ea,0xe5574a,0x45b8e8,0xffc93a,0x6aa66a,0xb86ac8][i%6];c.at(Math.cos(a)*r,.7,Math.sin(a)*r,-a);c.rod([0,0,0],[0,4.4,0],.06,0xe6b84a,.06,4);c.ball(.5,col,0,1.6,0,.7,.75,1.5,7);c.rod([0,1.8,-.6],[0,2.5,-.95],.2,col,.14,5);c.ball(.2,col,0,2.55,-1.1,.8,.8,1.5,6);for(const s of[-1,1])for(const w of[-.45,.45])c.rod([s*.2,1.4,w],[s*.28,.7,w-.15],.08,col,.05,4);c.pop()}
  const m=new THREE.Mesh(c.build(),ink());m.position.set(cx,y,cz);scene.add(m);spin.push([m,'y',.5]);post(cx,cz,6.6,y+2)}}
{const E=L.ECL.lake,g=new THREE.CircleGeometry(1,72);g.rotateX(-Math.PI/2);const p=g.attributes.position;for(let i=0;i<p.count;i++){p.setXYZ(i,p.getX(i)*(E.rx+1.5),0,p.getZ(i)*(E.rz+1.5))}const m=new THREE.Mesh(g,mirrorMat());m.position.set(E.x,L.ECL.y+.07,E.z);m.renderOrder=5;scene.add(m)}
/* ---------- round puffs: mist, spray, dust, all in one draw ---------- */
const PN=520,puffA=new Float32Array(PN*4),puffC=new Float32Array(PN*4),puffs=[];
{const g=new THREE.InstancedBufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3));g.setIndex([0,1,2,0,2,3]);g.setAttribute('aP',new THREE.InstancedBufferAttribute(puffA,4).setUsage(THREE.DynamicDrawUsage));g.setAttribute('aC',new THREE.InstancedBufferAttribute(puffC,4).setUsage(THREE.DynamicDrawUsage));
 const m=new THREE.Mesh(g,new THREE.ShaderMaterial({transparent:true,depthWrite:false,vertexShader:'attribute vec4 aP,aC;varying vec4 vC;varying vec2 q;void main(){vC=aC;q=position.xy;vec3 r=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]),u=vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]);r=normalize(r);u=normalize(u);vec4 e=viewMatrix*vec4(aP.xyz,1.);vC.a*=smoothstep(6.,13.,-e.z/length(viewMatrix[0].xyz)-aP.w*2.);gl_Position=projectionMatrix*viewMatrix*vec4(aP.xyz+(r*q.x+u*q.y)*aP.w,1.);}',fragmentShader:'varying vec4 vC;varying vec2 q;void main(){float d=length(q);float e=fwidth(d);float a=1.-smoothstep(1.-e*1.5,1.,d);if(a<.02)discard;gl_FragColor=vec4(vC.rgb*mix(1.,.93,smoothstep(.55,.60,d+q.y*-.3)),vC.a*a);}'}));m.frustumCulled=false;m.renderOrder=7;scene.add(m);puffs.mesh=m}
export function puff(x,y,z,o={}){if(puffs.length>=PN-70)return;const sp=o.v??4;puffs.push({x,y,z,vx:(Math.random()-.5)*sp*2+(o.vx||0),vy:Math.random()*sp*(o.up??1)+(o.vy||0),vz:(Math.random()-.5)*sp*2+(o.vz||0),s:(o.s??.5)*(.7+Math.random()*.7),t:0,l:(o.l??.6)*(.7+Math.random()*.6),c:o.c??0xffffff,a:o.a??.9,g:o.g??9,grow:o.grow??1.2})}
export const burst=(n,x,y,z,o)=>{for(let i=0;i<n;i++)puff(x,y,z,o)};
/* fountain jets: x, y, z, phase, height, drift x, drift z */
const MISTS=JETS;
function hashy(n){const s=Math.sin(n*127.1+3.7)*43758.5;return s-Math.floor(s)}
const PCOL=new THREE.Color();
export function puffStep(dt,t,px,pz){let n=0;for(const m of MISTS){if(Math.hypot(m[0]-px,m[2]-pz)>170||n>150)continue;const k=(t*.62+m[3])%1;puffA[n*4]=m[0]+m[5]*k;puffA[n*4+1]=m[1]+m[4]*4*k*(1-k);puffA[n*4+2]=m[2]+m[6]*k;puffA[n*4+3]=.22+k*.55;puffC[n*4]=.95;puffC[n*4+1]=.98;puffC[n*4+2]=.98;puffC[n*4+3]=.8*Math.sin(Math.min(1,k*1.05)*Math.PI);n++}
 for(let i=puffs.length-1;i>=0;i--){const p=puffs[i];p.t+=dt;if(p.t>p.l){puffs[i]=puffs[puffs.length-1];puffs.pop();continue}p.vy-=p.g*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;const k=p.t/p.l;puffA[n*4]=p.x;puffA[n*4+1]=p.y;puffA[n*4+2]=p.z;puffA[n*4+3]=p.s*(1+k*p.grow)*(k>.7?(1-k)/.3:1);PCOL.setRGB((p.c>>16&255)/255,(p.c>>8&255)/255,(p.c&255)/255);puffC[n*4]=PCOL.r;puffC[n*4+1]=PCOL.g;puffC[n*4+2]=PCOL.b;puffC[n*4+3]=p.a;n++}
 const g=puffs.mesh.geometry;g.instanceCount=n;g.attributes.aP.needsUpdate=true;g.attributes.aC.needsUpdate=true}
/* ---------- rain and snow, streaks that wrap round you ---------- */
export const rain=(()=>{const n=520,g=new THREE.InstancedBufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute([-1,0,0,1,0,0,1,1,0,-1,1,0],3));g.setIndex([0,1,2,0,2,3]);const s=new Float32Array(n*3);for(let i=0;i<n*3;i++)s[i]=hashy(i*1.7+.3);g.setAttribute('aS',new THREE.InstancedBufferAttribute(s,3));g.instanceCount=n;
 const m=new THREE.Mesh(g,new THREE.ShaderMaterial({uniforms:{...U,uK:{value:0},uSnow:{value:0}},transparent:true,depthWrite:false,vertexShader:`uniform float uT,uK,uSnow;uniform vec3 uP,uEye;attribute vec3 aS;varying float vA;varying vec2 vQ;void main(){vQ=vec2(position.x,position.y*2.-1.);vec3 R=vec3(46.,30.,46.);float sp=mix(34.,3.4,uSnow);vec3 v=vec3(-5.,-sp,2.);vec3 p=aS*R+vec3(v.x*uT*mix(1.,.35,uSnow)+uSnow*sin(uT+aS.x*20.)*1.4,v.y*uT,v.z*uT);p=mod(p-uP,R)-R*.5+uP;p.y+=6.;vec3 r=normalize(vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]));vec3 u=normalize(vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]));vec3 d=mix(normalize(v)*-1.5,u*.24,uSnow);float z_=mix(1.,.55+aS.z*.6,uSnow)*mix(1.,smoothstep(1.5,9.,distance(p,uEye)),uSnow);p+=r*position.x*mix(.026,.085,uSnow)*z_+d*(position.y-.5*uSnow)*mix(1.,.71,uSnow)*z_;vA=step(aS.y*.999,uK);gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,fragmentShader:'uniform vec3 uSky2;uniform float uSnow;varying float vA;varying vec2 vQ;void main(){if(vA<.5||uSnow>.5&&dot(vQ,vQ)>1.)discard;gl_FragColor=vec4(mix(uSky2,vec3(1.),.4+.6*uSnow),mix(.55,.95,uSnow));}'}));m.frustumCulled=false;m.renderOrder=8;m.visible=false;scene.add(m);return m})();
/* ---------- finish: signs, then bake everything that stands still ---------- */
{const cv=signC;sq.fillStyle='#5a3d31';sq.fillRect(0,0,1024,3072);const P=[],Uv=[],ix=[],face='"National Park",Arial,sans-serif';
 signList.forEach((s,i)=>{const c=i%2,r=i>>1,X=c*512,Y=r*102;if(s.neon){sq.fillStyle='#241f38';sq.fillRect(X,Y,512,102);sq.shadowColor='#ff5a6e';sq.shadowBlur=16;sq.fillStyle='#ffd0c4'}else{sq.fillStyle=s.bg||'#5a3d31';sq.fillRect(X,Y,512,102);sq.strokeStyle='#f4d79a';sq.lineWidth=5;sq.strokeRect(X+9,Y+9,494,84);sq.fillStyle='#f9e6b8'}
  sq.textAlign='center';sq.textBaseline='middle';let f=62;do{sq.font=`800 ${f}px ${face}`;f-=3}while(sq.measureText(s.text).width>456);sq.fillText(s.text,X+256,Y+55);sq.shadowBlur=0;
  const w=s.w||5.2,h=s.ht||1.05,y=s.y??land(s.x,s.z)+(s.h||1.5),fx=Math.cos(s.yaw),fz=-Math.sin(s.yaw),nx=Math.sin(s.yaw),nz=Math.cos(s.yaw),b=P.length/3;
  for(const side of[1,-1]){for(const[a,e]of[[-1,0],[1,0],[1,1],[-1,1]]){P.push(s.x+fx*a*w/2*side+nx*.09*side,y+e*h,s.z+fz*a*w/2*side+nz*.09*side);Uv.push((X+(a+1)/2*512)/1024,(Y+(1-e)*102)/4096)}}ix.push(b,b+1,b+2,b,b+2,b+3,b+4,b+5,b+6,b+4,b+6,b+7);
  const g=at(s.x,s.z);g.box(w+.2,h+.2,.12,s.neon?0x3a3444:0x7a5442,s.x,y+h/2,s.z,0,s.yaw);if(!s.free)for(const q of[-1,1])g.box(.2,y-land(s.x,s.z)+.5,.2,0x7a5442,s.x+fx*q*w*.36,(y+land(s.x,s.z))/2,s.z+fz*q*w*.36)});
 const t=new THREE.CanvasTexture(cv);t.colorSpace=THREE.NoColorSpace;t.anisotropy=4;t.flipY=false;const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(Uv,2));g.setIndex(ix);
 const m=new THREE.Mesh(g,new THREE.ShaderMaterial({uniforms:{...U,uS:{value:t}},vertexShader:'varying vec2 vU;varying vec3 vW;void main(){vU=uv;vW=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}',fragmentShader:GLSL+'uniform sampler2D uS;varying vec2 vU;varying vec3 vW;void main(){gl_FragColor=vec4(mist(texture2D(uS,vU).rgb*mix(1.,.72,uNight),vW),1.);}'}));m.frustumCulled=false;scene.add(m)}
const blocksOf=(src,mat,rig)=>{const cut=new Map(),P=src.p;for(let i=0;i<P.length;i+=9){const k=Math.floor((P[i]+P[i+3]+P[i+6])/390)+','+Math.floor((P[i+2]+P[i+5]+P[i+8])/390);let g=cut.get(k);if(!g)cut.set(k,g=new Geo());for(let j=0;j<9;j++){g.p.push(P[i+j]);g.n.push(src.n[i+j]);g.c.push(src.c[i+j])}for(let j=0;j<3;j++)g.b.push(src.b[i/3+j])}for(const g of cut.values()){const m=new THREE.Mesh(g.build(rig),mat);m.matrixAutoUpdate=false;scene.add(m)}};
blocksOf(winGeo,winMat,true);blocksOf(glowGeo,ink({glow:.85}));
export const winTris=winGeo.tris;
for(const[t,g]of stillGeo){if(!g.p.length)continue;t.still=new THREE.Mesh(g.build(),farMat);t.still.matrixAutoUpdate=false;scene.add(t.still)}
export const stillTris=[...stillGeo.values()].reduce((a,g)=>a+g.tris,0);
/* tops no bike could reach: walk there */
export const topAt=tops({H:Hh,W,NX,NZ,X0,Z0,CELL,seeds:[...L.ROADS.map(r=>r.p),...L.TRAILS.map(r=>r.p),...L.DECKS.map(d=>[d.a,d.b])],steep:1.3});
