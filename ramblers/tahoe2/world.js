/* The land, the water, the forests and everything built on them */
import{GLSL,THREE,U,Geo,Rig,ink,landMat,waterMat,fallMat,sky,waveAt,snowEdge,rgb}from'./engine.js';
import*as L from'./layout.js';import{tops,bounds}from'../../shared/ground.js';
const{X0,Z0,CELL,NX,NZ,X1,Z1,TX,TZ,TCX,TCZ,clamp,lerp,sm,noise,fbm,rng}=L;
const W=NX+1;
export const scene=new THREE.Scene();
const buf=await(await fetch(new URL('world.bin',import.meta.url))).arrayBuffer();
const jl=new DataView(buf).getUint32(0,true),meta=JSON.parse(new TextDecoder().decode(new Uint8Array(buf,4,jl)));
let off=4+jl;const N=W*(NZ+1),hs=new Int16Array(buf.slice(off,off+=N*2)),tot=meta.kinds.reduce((a,k)=>a+k[1],0),
 items=new Int16Array(buf.slice(off,off+=tot*10)),cols=new Uint8Array(buf,off,N*3),typs=new Uint8Array(buf,off+N*3,N),marks=new Uint8Array(buf,off+N*4,N);
const Hh=new Float32Array(N);for(let i=0;i<N;i++)Hh[i]=hs[i]/100;
/* ---------- heights ---------- */
/* the water carries on past the edge of the map */
export const area=bounds([L.X0+10,L.Z0+10,L.X1-10,L.Z1-10,L.X0,L.Z0,L.X1,L.Z1],[[-295,-1000,415,-370]]);
export function land(x,z){if(area.sea(x,z))return -8;const u=clamp((x-X0)/CELL,0,NX-.001),v=clamp((z-Z0)/CELL,0,NZ-.001),i=u|0,j=v|0,f=u-i,g=v-j,a=j*W+i;return f+g<1?Hh[a]+(Hh[a+1]-Hh[a])*f+(Hh[a+W]-Hh[a])*g:Hh[a+W+1]+(Hh[a+W]-Hh[a+W+1])*(1-f)+(Hh[a+1]-Hh[a+W+1])*(1-g)}
export const colorAt=(x,z)=>{const k=(Math.round(clamp((x-X0)/CELL,0,NX))+W*Math.round(clamp((z-Z0)/CELL,0,NZ)))*3;return[cols[k],cols[k+1],cols[k+2]]};
export const kindAt=(x,z)=>typs[Math.round(clamp((x-X0)/CELL,0,NX))+W*Math.round(clamp((z-Z0)/CELL,0,NZ))];

export const ground=land;
/* snow under you right now? 1 is deep, 0 is bare: the year round fields, or anything above the snow line */
export const permAt=(x,z)=>{const m=marks[Math.round(clamp((x-X0)/CELL,0,NX))+W*Math.round(clamp((z-Z0)/CELL,0,NZ))];return m>100?(m-101)/100:0};
export const snowAt=(x,z)=>{if(land(x,z)<.1&&!permAt(x,z))return 0;const s=slopeAt(x,z);if(s>2.4)return 0;return Math.max(permAt(x,z),kindAt(x,z)===9?1:0,clamp((snowEdge(x,land(x,z),z)+2)/4,0,1))};
/* water: the big lake and everything joined to it at 0, the mountain lakes and the Carson at their own heights */
const LV=new Float32Array(N).fill(-99);{for(let j=0;j<=NZ;j++)for(let i=0;i<=NX;i++){const x=X0+i*CELL,z=Z0+j*CELL,w=L.highWater(x,z);if(w.d<7)LV[j*W+i]=w.y}}
export const levelAt=(x,z)=>{const v=LV[Math.round(clamp((x-X0)/CELL,0,NX))+W*Math.round(clamp((z-Z0)/CELL,0,NZ))];return v>-90?v:0};
/* bridges */
for(const d of L.DECKS){d.L=Math.hypot(d.b[0]-d.a[0],d.b[1]-d.a[1]);d.ya=land(...d.a);d.ye=d.k==='pier'?d.H:land(...d.b);
 d.y=u=>{const b=lerp(d.ya,d.ye,clamp(u/d.L,0,1));return d.k==='pier'?lerp(d.ya,d.H,sm(0,d.ramp,u)):b+(d.H-b)*Math.min(sm(0,d.ramp,u),sm(0,d.ramp,d.L-u))};d.yaw=Math.atan2(-(d.b[0]-d.a[0]),-(d.b[1]-d.a[1]))}
export function deckAt(x,z,y){let best=null;for(const d of L.DECKS){const[u,v]=L.deckU(d,x,z);if(u<0||u>d.L||Math.abs(v)>d.hw)continue;const h=d.y(u);if(y===undefined||y>h-1.4)if(best===null||h>best)best=h}return best}
export function floorAt(x,z,y){const g=ground(x,z),d=deckAt(x,z,y);if(d!==null&&d>g)return d;return g}
/* the dog beach has a wide shelf ankle deep: you drive through that, you do not float on it */
const wade=(x,z)=>x>L.KIVA.x0&&x<L.KIVA.x1&&z<-90&&z>-140&&land(x,z)>-.6;
export function waterY(x,z){const y=levelAt(x,z);return land(x,z)<y-(y?.05:0)&&!(y===0&&wade(x,z))?y:null}
export const waveNow=(x,z,t)=>{const y=levelAt(x,z);if(y)return y;const d=-land(x,z);return waveAt(x,z,t)*sm(0,2,d)};
export const slopeAt=(x,z)=>Math.hypot(ground(x+1.3,z)-ground(x-1.3,z),ground(x,z+1.3)-ground(x,z-1.3))/2.6;

/* solid things: round ones and boxes, in a grid */
const solids=new Map(),SG=12,skey=(i,j)=>i*4096+j;
function addSolid(o,x0,x1,z0,z1){for(let i=Math.floor(x0/SG);i<=Math.floor(x1/SG);i++)for(let j=Math.floor(z0/SG);j<=Math.floor(z1/SG);j++){const k=skey(i+500,j+500);(solids.get(k)||solids.set(k,[]).get(k)).push(o)}}
export const post=(x,z,r,top,c)=>{const q=Math.max(r+2,c?c.r:0);addSolid({x,z,r,top,c},x-q,x+q,z-q,z+q)};
export const block=(x0,x1,z0,z1,top)=>addSolid({x0,x1,z0,z1,top,b:1},x0-2,x1+2,z0-2,z1+2);
export function bump(x,z,r,y){const l=solids.get(skey(Math.floor(x/SG)+500,Math.floor(z/SG)+500));let hit=null;if(l)for(const o of l){if(y>o.top)continue;if(o.b){const cx=clamp(x,o.x0,o.x1),cz=clamp(z,o.z0,o.z1);let dx=x-cx,dz=z-cz,d=Math.hypot(dx,dz);if(d>=r)continue;if(d<1e-4){const a=[x-o.x0,o.x1-x,z-o.z0,o.z1-z],m=a.indexOf(Math.min(...a));if(m===0)x=o.x0-r;else if(m===1)x=o.x1+r;else if(m===2)z=o.z0-r;else z=o.z1+r;hit=[m===0?-1:m===1?1:0,m===2?-1:m===3?1:0]}else{x=cx+dx/d*r;z=cz+dz/d*r;hit=[dx/d,dz/d]}}
  else{const dx=x-o.x,dz=z-o.z,d=Math.hypot(dx,dz);if(d<o.r+r&&d>1e-4){x=o.x+dx/d*(o.r+r);z=o.z+dz/d*(o.r+r);hit=[dx/d,dz/d]}}}return[x,z,hit]}

/* is something really standing between two points: rock, a bridge deck, an arch, a tunnel, a hoodoo */
export const solidAt=(x,y,z)=>{if(land(x,z)>y)return true;for(const d of L.DECKS){const[u,v]=L.deckU(d,x,z);if(u>0&&u<d.L&&Math.abs(v)<d.hw+.5){const h=d.y(u);if(y<h+.1&&y>h-(d.k==='road'?2.2:.7))return true}}
 const l=solids.get(skey(Math.floor(x/SG)+500,Math.floor(z/SG)+500));if(l)for(const o of l){/* boughs hide you too, though they never stop you */if(o.c&&y>o.c.y0&&y<o.c.y1&&Math.hypot(x-o.x,z-o.z)<o.c.r*(o.c.t?1.05-.8*(y-o.c.y0)/(o.c.y1-o.c.y0):.85))return true;if(y>o.top)continue;if(o.b?x>o.x0&&x<o.x1&&z>o.z0&&z<o.z1:o.r>.9&&Math.hypot(x-o.x,z-o.z)<o.r)return true}return false};
export function hides(ax,ay,az,bx,by,bz){const D=Math.hypot(bx-ax,by-ay,bz-az),n=Math.min(60,Math.ceil(D/.7)),e=1-1.1/D;for(let i=1;i<n;i++){const t=i/n;if(t>e)break;if(solidAt(ax+(bx-ax)*t,ay+(by-ay)*t,az+(bz-az)*t))return true}return false}
/* ---------- textures from the bake ---------- */
await new Promise((ok,no)=>new THREE.TextureLoader().load(new URL('map.png',import.meta.url).href,t=>{t.flipY=false;t.colorSpace=THREE.NoColorSpace;t.wrapS=t.wrapT=THREE.ClampToEdgeWrapping;t.minFilter=THREE.LinearMipmapLinearFilter;t.anisotropy=4;U.uMap.value=t;ok()},undefined,no));
{const d=new Uint8Array(N*4);for(let i=0;i<N;i++){d[i*4]=clamp(((LV[i]>-90?LV[i]:0)-Hh[i]) /12*255+.3333*255,0,255);d[i*4+3]=255}
 const t=new THREE.DataTexture(d,W,NZ+1,THREE.RGBAFormat);t.minFilter=t.magFilter=THREE.LinearFilter;t.needsUpdate=true;U.uDepth.value=t}
scene.add(sky());

/* ---------- land in tiles, three levels of detail sharing one set of points ---------- */
export const tiles=[];const lm=landMat();
const LODS=[1];
/* far ground: big flat cells where the land is plain, full detail where it bends, fitted once to about half a metre, measured square to the rock. It never changes as you move, and the exact mesh under your wheels matches it */
function fit(ti,tj){const w=TCX+1,G=(i,j)=>(tj*TCZ+j)*W+ti*TCX+i,use=new Uint8Array(w*(TCZ+1)),leaf=[],nx=(i,j)=>{const a=ti*TCX+i,b=tj*TCZ+j;const x=Hh[b*W+Math.max(0,a-1)]-Hh[b*W+Math.min(NX,a+1)],z=Hh[Math.max(0,b-1)*W+a]-Hh[Math.min(NZ,b+1)*W+a],l=Math.hypot(x,2*CELL,z);return[x/l,z/l,2*CELL/l]};
 const flat=(a,b,c,d)=>{const m=a+c>>1,n=b+d>>1,P=[[a,b],[c,b],[c,d],[a,d]],hm=Hh[G(m,n)],k0=typs[G(m,n)];for(let j=b;j<=d;j++)for(let i=a;i<=c;i++){const g=G(i,j);if(typs[g]!==k0&&(typs[g]>6||k0>6))return false;if(Math.abs((marks[g]>100?marks[g]:0)-(marks[G(a,b)]>100?marks[G(a,b)]:0))>30)return false;const u=(i-a)/(c-a),v=(j-b)/(d-b),bl=f=>lerp(lerp(f(a,b),f(c,b),u),lerp(f(a,d),f(c,d),u),v);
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
   const nx=at(gi-1,gj)-at(gi+1,gj),nz=at(gi,gj-1)-at(gi,gj+1),l=Math.hypot(nx,2*CELL,nz);Nn[o*4]=nx/l*127;Nn[o*4+1]=2*CELL/l*127;Nn[o*4+2]=nz/l*127;for(let q=0;q<3;q++)C[o*4+q]=cols[k*3+q];C[o*4+3]=255;{const q=typs[k],m=marks[k];K[o*4]=q;K[o*4+1]=m<=100?m:0;K[o*4+2]=m>100?m-101:0;K[o*4+3]=q===7?100:q===8?26:0}o++};
  for(let j=0;j<=TCZ;j++)for(let i=0;i<=TCX;i++)vert(i,j,0);for(let i=0;i<=TCX;i++)vert(i,0,5);for(let i=0;i<=TCX;i++)vert(i,TCZ,5);for(let j=0;j<=TCZ;j++)vert(0,j,5);for(let j=0;j<=TCZ;j++)vert(TCX,j,5);
  const cx=X0+(ti+.5)*TCX*CELL,cz=Z0+(tj+.5)*TCZ*CELL,t={i:tiles.length,cx,cz,top,lod:[],props:[],near:false,still:null};tiles.push(t);if(top<-6.5)continue;
  const pa=new THREE.BufferAttribute(P,3),na=new THREE.BufferAttribute(Nn,4,true),ca=new THREE.BufferAttribute(C,4,true),ka=new THREE.BufferAttribute(K,4);let bs=null;
  for(const ix of[exact,new THREE.BufferAttribute(new Uint16Array(fit(ti,tj)),1)]){const g=new THREE.BufferGeometry();g.setAttribute('position',pa);g.setAttribute('normal',na);g.setAttribute('color',ca);g.setAttribute('kind',ka);g.setIndex(ix);if(!bs){g.computeBoundingSphere();bs=g.boundingSphere}g.boundingSphere=bs;const m=new THREE.Mesh(g,lm);m.visible=false;m.matrixAutoUpdate=false;scene.add(m);t.lod.push(m)}}}
export const tileOf=(x,z)=>tiles[clamp(((x-X0)/(TCX*CELL))|0,0,TX-1)+TX*clamp(((z-Z0)/(TCZ*CELL))|0,0,TZ-1)];
/* the mountains go on past the edge */
{const g=new THREE.BufferGeometry(),P=[],C=[],Nn=[],K=[],ix=[],ext=[0,22,55,100,155,220,300,400],c=new THREE.Color();const ring=[];
 for(let i=0;i<=NX;i+=5)ring.push([i,NZ,0,1]);const crn=(i,j,a,b)=>{for(const t of[.25,.5,.75]){const q=lerp(a,b,t)*1.5708;ring.push([i,j,Math.sin(q),Math.cos(q)])}};crn(NX,NZ,0,1);for(let j=NZ;j>=0;j-=5)ring.push([NX,j,1,0]);crn(NX,0,1,2);for(let i=NX;i>=0;i-=5)ring.push([i,0,0,-1]);crn(0,0,2,3);for(let j=0;j<=NZ;j+=5)ring.push([0,j,-1,0]);crn(0,NZ,3,4);ring.push([0,NZ,0,1]);
 ring.forEach(([i,j,dx,dz],a)=>{const k=j*W+i,x=X0+i*CELL,z=Z0+j*CELL,h=Hh[k];ext.forEach((e,b)=>{const px=x+dx*e,pz=z+dz*e,m=noise(px*.012+dx*3,pz*.012),open=pz<Z0-1?Math.max(sm(446,600,px),sm(-326,-480,px)):1,top=40+150*Math.pow(noise(px*.0095+2,pz*.0095+5),1.4)+60*(1-Math.abs(noise(px*.021,pz*.021)*2-1))-20,y=b===0?h:h<0&&dz<0&&e<40?-8:b===ext.length-1?-20:lerp(Math.min(h,open<.1?-8:h),open*top-8*(1-open),sm(0,170,e));P.push(px,y,pz);c.setRGB(cols[k*3]/255,cols[k*3+1]/255,cols[k*3+2]/255);if(b>0)c.lerp(new THREE.Color(...(y>96?[.66,.67,.70]:[.33,.43,.36])),.8);C.push(c.r,c.g,c.b);Nn.push(0,1,0);K.push(12,y>96?0:40,0,0);if(a&&b){const n=ext.length,p=a*n+b;ix.push(p-n-1,p-n,p-1,p-1,p-n,p)}})});
 g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('color',new THREE.Float32BufferAttribute(C,3));g.setAttribute('kind',new THREE.Float32BufferAttribute(K,4));g.setIndex(ix);g.computeVertexNormals();const n=g.attributes.normal;let s=0;for(let i=0;i<n.count;i++)s+=n.getY(i);const m=landMat();m.side=THREE.DoubleSide;const v3=new THREE.Vector3();for(let i=0;i<n.count;i++){v3.fromBufferAttribute(n,i);if(s<0)v3.negate();if(!(v3.length()>.5))v3.set(0,1,0);v3.y+=.55;v3.normalize();n.setXYZ(i,v3.x,v3.y,v3.z)}const q=new THREE.Mesh(g,m);q.frustumCulled=false;scene.add(q)}

/* ---------- water ---------- */
export const sea=(()=>{const n=110,s=2.7,P=[],ix=[],R=n*s/2,g=new THREE.BufferGeometry();for(let j=0;j<=n;j++)for(let i=0;i<=n;i++)P.push(-R+i*s,0,-R+j*s);for(let j=0;j<n;j++)for(let i=0;i<n;i++){const a=j*(n+1)+i;ix.push(a,a+n+1,a+1,a+1,a+n+1,a+n+2)}
 const far=[[R,R+50],[R+50,R+170],[R+170,2400]];for(const[a,b]of far){const o=P.length/3,q=24;for(const r of[a,b])for(let side=0;side<4;side++)for(let k=0;k<q;k++){const t=-1+2*k/q,p=[[t,-1],[1,t],[-t,1],[-1,-t]][side];P.push(p[0]*r,0,p[1]*r)}const m=q*4;for(let k=0;k<m;k++){const u=o+k,v=o+(k+1)%m;ix.push(u,v,u+m,v,v+m,u+m)}}
 /* away from the lake nothing swells, so a hundred squares do the work of twelve thousand */
 const all=ix.length;for(let j=0;j<n;j+=11)for(let i=0;i<n;i+=11){const a=j*(n+1)+i,d=11*(n+1);ix.push(a,a+d,a+11,a+11,a+d,a+d+11)}g.userData={fine:n*n*6,all,end:ix.length};g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setIndex(ix);const m=new THREE.Mesh(g,waterMat(false));m.material.side=THREE.DoubleSide;m.frustumCulled=false;m.renderOrder=4;scene.add(m);return m})();
/* the lakes and the river that lie higher: flat sheets, cut out cell by cell, one mesh to a tile */
{const wm=waterMat(true);for(const t of tiles){const i0=Math.round((t.cx-X0)/CELL-TCX/2),j0=Math.round((t.cz-Z0)/CELL-TCZ/2),P=[],Fl=[],ix=[],ids=new Map();
 const vt=(i,j,y)=>{const k=j*W+i;let v=ids.get(k);if(v===undefined){v=P.length/3;P.push(X0+i*CELL,y,Z0+j*CELL);Fl.push(L.carsonSd(X0+i*CELL,Z0+j*CELL)<4?.55:0);ids.set(k,v)}return v};
 for(let j=j0;j<j0+TCZ;j++)for(let i=i0;i<i0+TCX;i++){const q=[j*W+i,j*W+i+1,(j+1)*W+i,(j+1)*W+i+1],l=Math.max(...q.map(k=>LV[k]));if(l<0||!q.some(k=>LV[k]>-90&&Hh[k]<l))continue;const a=vt(i,j,l),b=vt(i+1,j,l),c=vt(i,j+1,l),d=vt(i+1,j+1,l);ix.push(a,c,b,b,c,d)}
 if(!ix.length)continue;const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('flow',new THREE.Float32BufferAttribute(Fl,1));g.setIndex(ix);const m=new THREE.Mesh(g,wm);m.renderOrder=4;m.matrixAutoUpdate=false;scene.add(m);t.wet=m}}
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
/* one model each, plain enough to draw everywhere, so nothing swaps shape as you come up to it. Most of the forest is fir: a tree in twenty-odd triangles */
const trunk=(g,r,h,c,x=0,z=0)=>{const n=3;for(let i=0;i<n;i++){const a=i/n*6.283,b=(i+1)/n*6.283,m=(a+b)/2;g.quad([x+Math.cos(b)*r,0,z+Math.sin(b)*r],[x+Math.cos(a)*r,0,z+Math.sin(a)*r],[x+Math.cos(a)*r*.6,h,z+Math.sin(a)*r*.6],[x+Math.cos(b)*r*.6,h,z+Math.sin(b)*r*.6],c,[Math.cos(m),0,Math.sin(m)])}};
const LEAFY={aspen:1,willow:1};
const GEO={
 fir(g){trunk(g,.3,2.2,0x6b4a38);[[2.6,1.3,7.2],[1.95,4.3,9.6],[1.2,7.2,12.4]].forEach(([r,a,b],i)=>skirt(g,r,a,b,8,[0x1f4d46,0x2a6152,0x33705a][i],[0x3f7f5c,0x4b8c62,0x5c9a6a][i],i*1.3,0,0,.14))},
 pine(g){trunk(g,.42,9.4,0xb5673f);[[.2,10.3,0,2.15],[-.5,7.9,.2,2.0]].forEach(([x,y,z,r],i)=>g.geo(lump.leafLo,i%2?0x446f48:0x5f8a54,x,y,z,r*1.12,r*.74,r*1.12))},
 aspen(g){for(const[x,z]of[[0,0],[.9,.5]])trunk(g,.17,5,0xe9e4d6,x,z);g.part(1);[[0,6.9,0,1.75],[.9,5.4,.5,1.45],[-.7,5.0,-.4,1.35]].forEach(([x,y,z,r],i)=>g.geo(lump.leafLo,i%2?0xd9dcc4:0xf6f6e4,x,y,z,r,r*1.25,r))},
 willow(g){g.part(1);[[0,.9,0,1.25],[1.0,.7,.4,.95]].forEach(([x,y,z,r],i)=>g.geo(lump.leafLo,i%2?0xc9cfae:0xe6ead0,x,y,z,r,r*.95,r))},
 manz(g){[[0,.42,0,.78],[.6,.32,.25,.55]].forEach(([x,y,z,r],i)=>g.geo(lump.leafLo,i%2?0x5f7d4c:0x7a9560,x,y,z,r,r*.72,r))},
 snag(g){trunk(g,.32,8,0x6a5f5c);g.rod([0,4.6,0],[1.1,6.0,.3],.09,0x6a5f5c,.04,3);g.rod([0,5.8,0],[-.9,6.9,-.3],.08,0x6a5f5c,.03,3)},
 rock(g){g.geo(lump.rockLo,0xc4bfbd,0,.25,0,1.05,.8,.95)},
};
const RAD={fir:.42,pine:.5,aspen:.35,snag:.35,rock:.8},TOP={fir:9,pine:9,aspen:7,snag:7,rock:.9};
export const kinds=[];{let o=0;for(const[name,count]of meta.kinds){const lo=new Geo();GEO[name](lo);const ki=kinds.push({name,lo})-1;
  for(let i=0;i<count;i++,o+=5){const x=items[o]/50,z=items[o+1]/50,s=items[o+2]/1000,r=items[o+3]/1000*6.2832,y=land(x,z)-(name==='rock'?.1*s:.12),p={k:ki,x,y,z,s,r,c:items[o+4]};tileOf(x,z).props.push(p);if(RAD[name])post(x,z,RAD[name]*(name==='rock'?s:Math.min(1.2,s)),y+TOP[name]*s,name==='fir'?{r:2.6*s,y0:y+1.3*s,y1:y+12.4*s,t:1}:name==='pine'?{r:2.7*s,y0:y+6.6*s,y1:y+12*s}:name==='aspen'?{r:1.8*s,y0:y+3.6*s,y1:y+8.6*s}:null)}}}
const builtMat=ink({cut:1,snowy:1});const farMat=ink({cut:1,lens:1,leaf:1,snowy:1});export const kindName=k=>kinds[k].name;
/* farm rows always stay; everything wild is shuffled so a headset can draw just the first part */
{const keep={aspen:1},R=rng(9);for(const t of tiles)t.props=t.props.map(p=>[keep[kinds[p.k].name]?-1:R(),p]).sort((a,b)=>a[0]-b[0]).map((e,i,l)=>{if(e[0]<0)t.fixed=i+1;return e[1]})}
let thinK=1;export function thin(k){thinK=k;for(const t of tiles)t.dk=-1}
for(const t of tiles){let n=0;for(const p of t.props)n+=kinds[p.k].lo.p.length/3;if(!n)continue;const P=new Float32Array(n*3),Nn=new Int8Array(n*4),C=new Uint8Array(n*4);let o=0;t.marks=[0];t.cut=k=>{const f=t.fixed||0;return Math.round(f+(t.props.length-f)*k)};for(const p of t.props){const K=kinds[p.k],lo=K.lo,c=Math.cos(p.r),s=Math.sin(p.r),v=.88+.22*((p.r*7)%1),lf=LEAFY[K.name];for(let i=0;i<lo.p.length;i+=3,o++){const x=lo.p[i],z=lo.p[i+2];P[o*3]=p.x+(x*c+z*s)*p.s;P[o*3+1]=p.y+lo.p[i+1]*p.s;P[o*3+2]=p.z+(z*c-x*s)*p.s;const a=lo.n[i],b=lo.n[i+2];Nn[o*4]=(a*c+b*s)*127;Nn[o*4+1]=lo.n[i+1]*127;Nn[o*4+2]=(b*c-a*s)*127;for(let q=0;q<3;q++)C[o*4+q]=clamp(lo.c[i+q]*v*255,0,255);C[o*4+3]=lf&&lo.b[i/3]===1?p.c*60:255}t.marks.push(o)}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(P,3));g.setAttribute('normal',new THREE.BufferAttribute(Nn,4,true));g.setAttribute('color',new THREE.BufferAttribute(C,4,true));g.computeBoundingSphere();t.far=new THREE.Mesh(g,farMat);t.far.visible=false;t.far.matrixAutoUpdate=false;scene.add(t.far)}
/* which tiles are close enough for the good trees */
const TWX=TCX*CELL/2,TWZ=TCZ*CELL/2,rectD=(t,x,z)=>Math.hypot(Math.max(0,Math.abs(x-t.cx)-TWX),Math.max(0,Math.abs(z-t.cz)-TWZ));
export const lodCfg={near:34,far:640};
let seaK=-1;export function lod(x,z){{const k=L.bigSd(x,z)<150||L.baySd(x,z)<60?1:0;if(k!==seaK){seaK=k;const u=sea.geometry.userData;k?sea.geometry.setDrawRange(0,u.all):sea.geometry.setDrawRange(u.fine,u.end-u.fine)}}for(const t of tiles){const d=rectD(t,x,z);if(t.lod.length){t.near=d<(t.near?lodCfg.near+12:lodCfg.near);t.lod[0].visible=t.near;t.lod[1].visible=!t.near}
 if(t.far){t.far.visible=d<lodCfg.far;if(t.dk!==thinK){t.dk=thinK;t.far.geometry.setDrawRange(0,thinK>=1?Infinity:t.marks[t.cut(thinK)])}}if(t.still)t.still.visible=d<lodCfg.far*1.25;if(t.wet)t.wet.visible=d<lodCfg.far}}


/* ---------- things people built, gathered per tile ---------- */
const stillGeo=new Map();export const at=(x,z)=>{const t=tileOf(x,z);let g=stillGeo.get(t);if(!g)stillGeo.set(t,g=new Geo());return g};
/* a building with windows gets its own ink */
const winMat=(()=>{const m=ink({cut:1,snowy:1});m.fragmentShader=m.fragmentShader.replace('vec3 o=lit(c,l,0.);',`float lw=0.;vec3 lg=vec3(0.);vec3 o=lit(c,l,0.);if(abs(n.y)<.4){vec2 q=(abs(n.x)>.6?vW.zy:vW.xy)/vec2(1.45,2.25);vec2 f=fract(q),id=floor(q);float w=fwidth(q.x)+fwidth(q.y);float on=step(.20,f.x)*step(f.x,.80)*step(.26,f.y)*step(f.y,.78)*(1.-smoothstep(.25,.7,w));float r=fract(sin(dot(id,vec2(12.9,78.2))+floor(vC.r*40.))*4375.5);vec3 g=r>.80-.42*uNight?vec3(1.,.80,.44):mix(uShade*.9,uSky1,.30);lw=on;lg=g;o=mix(o,g,on*.92);}`);return m})();
const winGeo=new Geo();
export function house(x,z,w,d,h,c,o={}){const y=o.y??Math.min(land(x-w/2,z-d/2),land(x+w/2,z+d/2),land(x,z))-.4;const g=o.plain?at(x,z):winGeo;g.box(w,h+.4,d,c,x,y+h/2+.2,z);const a=at(x,z);
 if(o.gable){const r=o.roof||0x5d4a52,R=o.gable,q=w/2+.4,e=d/2+.4,t=y+h+.4;if(d>=w){a.quad([x-q,t-.15,z+e],[x,t+R,z+e],[x,t+R,z-e],[x-q,t-.15,z-e],r);a.quad([x,t+R,z+e],[x+q,t-.15,z+e],[x+q,t-.15,z-e],[x,t+R,z-e],r);a.tri([x-w/2,t,z+d/2],[x+w/2,t,z+d/2],[x,t+R-.2,z+d/2],c);a.tri([x+w/2,t,z-d/2],[x-w/2,t,z-d/2],[x,t+R-.2,z-d/2],c)}
  else{a.quad([x+q,t-.15,z+e],[x+q,t+R,z],[x-q,t+R,z],[x-q,t-.15,z+e],r);a.quad([x+q,t+R,z],[x+q,t-.15,z-e],[x-q,t-.15,z-e],[x-q,t+R,z],r);a.tri([x+w/2,t,z+d/2],[x+w/2,t,z-d/2],[x+w/2,t+R-.2,z],c);a.tri([x-w/2,t,z-d/2],[x-w/2,t,z+d/2],[x-w/2,t+R-.2,z],c)}}
 else{a.box(w+.3,.5,d+.3,o.roof||0x6b5f68,x,y+h+.5,z);if(h>8)a.box(w*.3,1.3,d*.3,0x8b8088,x+w*.15,y+h+1.2,z-d*.1)}
 block(x-w/2,x+w/2,z-d/2,z+d/2,y+h+(o.gable||0)*.5);return y}
/* lamps and fires that light up after dark: x, y, z, kind (0 pier lantern, 1 porch or street light, 2 fire) */
export const POOLS=[];
/* ---------- signs: all the words on one sheet ---------- */
const signC=document.createElement('canvas');signC.width=1024;signC.height=1024;const sq=signC.getContext('2d');const signList=[];
export function sign(text,x,z,yaw,o={}){signList.push({text,x,z,yaw,...o})}

/* ---------- bridges and piers ---------- */
{const pave=0x57526a,line=0xffcf52,cope=0xe9e2d6,stone=[0xa9a4a6,0x98949a,0xb9b3ae],wood=[0xb98a5a,0xa97a4c,0xc79a66],post_=0x7a5a42;
 for(const d of L.DECKS){const dx=(d.b[0]-d.a[0])/d.L,dz=(d.b[1]-d.a[1])/d.L,P=(u,v,y)=>[d.a[0]+dx*u-dz*v,y,d.a[1]+dz*u+dx*v],h=d.hw,r=rng((d.a[0]|0)+900),road=d.k==='road',G=u=>{const p=P(u,0,0);return at(p[0],p[2])};
  if(road){const span=d.span,mid=d.L/2,under=u=>{const t=(u-mid)/span;return Math.abs(t)<1?lerp(-3,d.H-1.5,Math.sqrt(1-t*t)):-3},step=2;
   for(let u=0;u<d.L-.01;u+=step){const e=Math.min(u+step,d.L),y0=d.y(u),y1=d.y(e),g=G(u+.5);g.quad(P(u,h,y0+.03),P(e,h,y1+.03),P(e,-h,y1+.03),P(u,-h,y0+.03),pave,[0,1,0]);if((u/step|0)%2)g.quad(P(u,.14,y0+.07),P(e,.14,y1+.07),P(e,-.14,y1+.07),P(u,-.14,y0+.07),line,[0,1,0]);
    const b0=Math.min(under(u),y0-.8),b1=Math.min(under(e),y1-.8);for(const s of[-1,1]){const col=stone[(r()*3)|0],N=[-dz*s,0,dx*s],A=P(u,s*h,b0),B=P(e,s*h,b1),C=P(e,s*h,y1),D=P(u,s*h,y0),E=P(u,s*(h-.45),y0+.85),F=P(e,s*(h-.45),y1+.85),Q=P(u,s*(h+.05),y0+.85),R2=P(e,s*(h+.05),y1+.85),K=P(u,s*(h-.45),y0),H=P(e,s*(h-.45),y1),two=(a,b,c,q,k,n)=>{g.quad(a,b,c,q,k,n);g.quad(q,c,b,a,k,n)};
     two(B,A,D,C,col,N);two(D,C,R2,Q,col,N);two(E,F,R2,Q,cope,[0,1,0]);two(K,H,F,E,col,[-N[0],0,-N[2]])}
    g.quad(P(u,-h,b0),P(e,-h,b1),P(e,h,b1),P(u,h,b0),0x7a767e,[0,-1,0]);g.quad(P(u,h,b0),P(e,h,b1),P(e,-h,b1),P(u,-h,b0),0x7a767e,[0,-1,0]);if(under(u)<0&&y0>3)for(const v of[-h+1,0,h-1]){const q=P(u+.9,v,0);post(q[0],q[2],1.2,y0-2)}}}
  else{/* planks on posts */const step=1.5,bed=d.y0??0;for(let u=0,i=0;u<d.L-.01;u+=step,i++){const e=Math.min(u+step,d.L),y0=d.y(u),y1=d.y(e),g=G(u+.5),c=wood[(r()*3)|0];g.quad(P(u+.05,h,y0+.05),P(e-.05,h,y1+.05),P(e-.05,-h,y1+.05),P(u+.05,-h,y0+.05),c,[0,1,0]);for(const s of[-1,1]){const A=P(u,s*h,y0-.35),B=P(e,s*h,y1-.35),C=P(e,s*h,y1+.05),D=P(u,s*h,y0+.05),N=[-dz*s,0,dx*s];g.quad(A,B,C,D,0x8a6444,N);g.quad(D,C,B,A,0x8a6444,N);
      if(i%3===0&&(d.k==='pier'||y0>bed+2)){const p=P(u,s*h,0),lo=Math.max(land(p[0],p[2]),bed-5)-.6;if(y0-lo>.8){g.cyl(.17,.19,y0-lo+(d.k==='pier'?1:.9),post_,p[0],(y0+lo)/2+.45,p[2],0,0,6);if(d.k==='pier')POOLS.push([p[0],y0+1.25,p[2],0])}}
      if(d.k==='wood'&&y0>bed+2.2)g.rod(P(u,s*h,y0+.85),P(e,s*h,y1+.85),.05,0x8a6444,.05,4)}
     g.quad(P(u,-h,y0-.35),P(e,-h,y1-.35),P(e,h,y1-.35),P(u,h,y0-.35),0x6b4d38,[0,-1,0])}}}}
/* ---------- cabins: steep green roofs, stone chimneys, a porch light ---------- */
for(const[i,[x,z,w,d,h,c]]of L.CABINS.entries()){const big=d>=w,y=house(x,z,w,d,h,c,{gable:h*.72,roof:[0x3f5a4e,0x5d4a52,0x4a5a66][i%3]}),g=at(x,z);g.cyl(.55,.65,h+4.2,0x9d979a,x-w*.32,y+(h+4.2)/2,z-d*.2,0,0,5);g.box(1.1,2.1,.12,0x5a3a2c,x+(big?0:w*.1),y+1.5,z+d/2+.06);g.box(w*.9,.16,1.8,0xb98a5a,x,y+.55,z+d/2+.9);for(const s of[-1,1])g.cyl(.1,.1,2.6,0x8a5a3c,x+s*w*.4,y+1.8,z+d/2+1.7,0,0,5);g.box(w,.14,2.2,0x4a5a50,x,y+3.15,z+d/2+1.0,.12);POOLS.push([x,y+2.6,z+d/2+.5,1])}
/* ---------- the towers at the state line ---------- */
for(const[x,z,w,d,h,c]of L.TOWERS){house(x,z,w,d,h,c);const y=land(x,z);at(x,z).box(w+3,3.2,d+3,0x8f8378,x,y+1.6,z);at(x,z).box(w+.6,1,d+.6,0xd8432b,x,y+h-1.2,z);POOLS.push([x,y+4,z+d/2+2,1])}
/* ---------- home on Tahoe Mountain: a cabin, a deck, a fire, the camper round the side ---------- */
export const flames=[];
const fire=(x,z)=>{const y=land(x,z),g=at(x,z);for(let i=0;i<9;i++){const a=i/9*6.283;g.geo(lump.rock[i%2],0xa9a4a6,x+Math.cos(a)*1.1,y+.15,z+Math.sin(a)*1.1,.36,.3,.36)}for(let i=0;i<3;i++){const a=i*2.09;g.rod([x+Math.cos(a)*.7,y+.1,z+Math.sin(a)*.7],[x,y+.55,z],.12,0x6b4a3a,.1,5)}
   const q=new Geo();q.cyl(0,.5,1.5,0xf0742c,0,.75,0,0,0,6);q.cyl(0,.3,1.0,0xffd35a,.08,.55,.06,0,0,5);const m=new THREE.Mesh(q.build(),ink({glow:1}));m.position.set(x,y+.2,z);scene.add(m);flames.push(m);POOLS.push([x,y+.6,z,2])},
  chairs=(x,z,n,c)=>{for(let i=0;i<n;i++){const a=i/n*4.4+.6,X=x+Math.sin(a)*3.1,Z=z+Math.cos(a)*3.1,y=land(X,Z),g=at(X,Z);g.at(X,y,Z,a);g.box(1.0,.1,.95,c[i%c.length],0,.5,0);g.box(1.0,1.05,.1,c[i%c.length],0,1.0,.46,.25);for(const s of[-1,1]){g.box(.12,.1,1,c[i%c.length],s*.55,.78,0);g.box(.1,.78,.1,0x5a3d31,s*.5,.39,-.38)}g.pop()}};
{const C=L.HOME;fire(-4,18);chairs(-4,18,4,[0xd8432b,0x1f8f8a,0xf2b134]);sign('TAHOE MOUNTAIN',C.x+11,C.z+4,-1.0,{w:6});
 /* a fat stack of boards and skis against the wall */const x=-32.6,z=20,y=land(x+4,z),g=at(x,z);for(let i=0;i<4;i++)g.box(.34,2.6,.07,[0xe5574a,0x4c86c6,0xf2b134,0xfbf4e6][i],-31+i*.55,y+1.5,20.1,-.12)}
fire(-60,-104);chairs(-60,-104,5,[0x4c86c6,0xf2b134,0xe5574a]);fire(60,-106);chairs(60,-106,4,[0x1f8f8a,0xd8432b]);fire(300,322);fire(-404,186);
/* ---------- Kiva: the dog beach ---------- */
/* a painted lip along each quarter pipe of the RC ground */
for(const q of L.RCP.list)for(let u=0,i=0;u<q.L-.1;u+=2.6,i++){const e=Math.min(q.L,u+2.6),X=v=>q.a[0]+q.tx*v+q.nx*q.R,Z=v=>q.a[1]+q.tz*v+q.nz*q.R;at(X(u),Z(u)).rod([X(u),land(X(u),Z(u))+.06,Z(u)],[X(e),land(X(e),Z(e))+.06,Z(e)],.17,i%2?0xfbeee0:0xe5574a,.17,6)}
{const K=L.KIVA,wood=0x9a734f;/* split-rail fence along the back, open in the middle */for(let x=K.x0+2;x<K.x1-4;x+=6){if(Math.abs(x+44)<12||Math.abs(x+96)<7||Math.abs(x-8)<7)continue;const y=land(x,K.z1-1),e=land(x+6,K.z1-1),g=at(x,K.z1);g.cyl(.12,.14,1.3,wood,x,y+.6,K.z1-1,0,0,5);for(const q of[.55,1.05])g.rod([x,y+q,K.z1-1],[x+6,e+q,K.z1-1],.07,wood,.07,4)}
 /* driftwood logs to hop, hoops, a dog wash */
 for(const[x,z,a,l]of[[-88,-97,.4,5],[-20,-101,-.3,6],[-72,-88,1.1,4],[8,-96,.2,5]]){const y=land(x,z),g=at(x,z),c=Math.cos(a),s=Math.sin(a);g.rod([x-c*l/2,y+.25,z-s*l/2],[x+c*l/2,y+.3,z+s*l/2],.32,0xcbb79d,.2,7);g.rod([x+c,y+.4,z+s],[x+c+.7,y+1.2,z+s-.6],.1,0xbfa98e,.05,5)}
 for(const[x,z]of[[-40,-80],[-84,-74]]){const y=land(x,z),g=at(x,z);g.torus(2.1,.16,0xf2b134,x,y+2.6,z,0,1.5708,0,6.283,22,6);for(const s of[-1,1])g.cyl(.1,.1,2.4,0x7a5a42,x,y+1.0,z+s*1.9,0,0,5)}
 {const x=-108,z=-72,y=land(x,z),g=at(x,z);g.box(3.4,.2,2.4,0x9d979a,x,y+.1,z);g.cyl(.08,.08,2.2,0x5a6a7a,x-1.2,y+1.2,z,0,0,6);g.rod([x-1.2,y+2.2,z],[x-.5,y+2.1,z],.05,0x5a6a7a,.05,5);g.cyl(.9,.75,.5,0x4c86c6,x+.6,y+.4,z,0,0,14);g.cyl(.8,.8,.04,0xbfe3ee,x+.6,y+.62,z,0,0,14)}
 sign('KIVA DOG BEACH',-44,K.z1+3,0,{w:6.6});sign('PAWS WELCOME',K.x0+8,-70,1.2)}
/* beach umbrellas and boats pulled up on the sand */
for(const[i,[x,z]]of[[70,-108],[82,-106],[96,-104],[-190,-132],[-178,-124],[218,-112],[234,-117],[26,-110],[262,-126]].entries()){const y=land(x,z),g=at(x,z);if(y<.3)continue;const C=[0xe5574a,0xf2b134,0x1f8f8a,0x4c86c6][i%4];g.cyl(.05,.05,2.6,0xfbf4e6,x,y+1.2,z,0,0,5);for(let k=0;k<8;k++){const a=k*.785,b=a+.785;g.tri([x,y+2.8,z],[x+Math.cos(b)*1.7,y+2.15,z+Math.sin(b)*1.7],[x+Math.cos(a)*1.7,y+2.15,z+Math.sin(a)*1.7],k%2?C:0xfbf4e6)}g.box(.9,.04,2,[0xf4a6b0,0xbfe3ee,0xffd76a][i%3],x+1.6,y+.08,z+.4,0,.3)}
{const kayak=(x,z,a,c)=>{const y=land(x,z),g=at(x,z);g.at(x,y+.25,z,a);g.loft([[-2,.05,.001,.001],[-1.6,0,.22,.16],[0,-.02,.36,.22],[1.6,0,.22,.16],[2,.05,.001,.001]],c,9);g.ball(.3,0x2a2834,0,.14,.1,.8,.4,1.4,8);g.pop()};for(const[i,q]of[[108,-106],[111,-105.4],[114,-105],[-84,60],[-84,63],[-84,66],[-206,-138]].entries())kayak(q[0],q[1],i*.12+.2,[0xe5574a,0xf2b134,0x3f9c95,0x4c86c6][i%4])}
/* ---------- Emerald Bay: the tea house, and the stone castle at the head ---------- */
{const f=L.FANN,y=land(f.x,f.z)-.3,g=at(f.x,f.z);for(let i=0;i<4;i++){const a=i*1.5708;g.box(4.4,2.6,.6,[0xa9a4a6,0x98949a][i%2],f.x+Math.sin(a)*2,y+1.3,f.z+Math.cos(a)*2,0,a)}for(let i=0;i<10;i++){const a=i*.628;g.geo(lump.rock[i%2],0xaaa5a4,f.x+Math.cos(a)*2.6,y+2.7,f.z+Math.sin(a)*2.6,.5,.4,.5)}post(f.x,f.z,2.6,y+3);
 const x=-416,z=-170,Y=land(x,z);const q=at(x,z);q.cyl(1.9,2.1,8.5,0x9d979a,x+6.5,Y+4,z+2,0,0,12);q.cyl(0,2.4,3.4,0x4a5a50,x+6.5,Y+9.9,z+2,0,0,12);post(x+6.5,z+2,2.1,Y+9)}
/* ---------- Angora: the old lookout, rental rowing boats ---------- */
{const x=-44,z=128,y=land(x,z),g=at(x,z);for(const a of[-1,1])for(const b of[-1,1])g.rod([x+a*2.2,y-.4,z+b*2.2],[x+a*1.6,y+4.6,z+b*1.6],.16,0x7a5a42,.14,5);house(x,z,4.2,4.2,2.6,0xb98a5a,{y:y+4.4,gable:1.5,roof:0x3f5a4e});g.box(6,.16,6,0x9a734f,x,y+4.5,z);sign('ANGORA RIDGE',-29,92,.4);
 for(const[i,q]of[[-31,268],[-28,266]].entries()){const Y=land(q[0],q[1]);const g=at(q[0],q[1]);g.at(q[0],Y+.35,q[1],.5+i*.2);g.loft([[-1.7,.1,.001,.001],[-1.4,.05,.45,.25],[0,0,.7,.34],[1.3,.02,.55,.3],[1.4,.02,.001,.001]],i?0xe5574a:0x4c86c6,10);g.box(1.1,.08,.3,0xb98a5a,0,.3,-.4);g.box(1.1,.08,.3,0xb98a5a,0,.3,.6);g.pop()}}
/* ---------- chalk where people climb ---------- */
{const chalk=0xfbf6ea,R=rng(31),route=(x,z,ux,uz,n)=>{let px=x,pz=z,py=land(x,z);for(let i=0;i<n;i++){const y0=py;let k=0;while(land(px,pz)<y0+2.2&&k++<60){px+=ux*.12;pz+=uz*.12}py=land(px,pz);if(py-y0<1)break;const s=(R()-.5)*1.4,X=px-uz*s,Z=pz+ux*s;at(X,Z).geo(lump.leafLo,chalk,X-ux*.12,land(X,Z)+.05,Z-uz*.12,.22,.16,.22)}};route(L.LEDGE.x+15,L.LEDGE.z-1,0,1,14)}
/* ---------- the snow country: a warming hut, marker poles, flags on the ice ---------- */
{for(let i=0;i<22;i++){const a=i/22*6.283,x=L.ICE.x+Math.cos(a)*(L.ICE.rx+2.5),z=L.ICE.z+Math.sin(a)*(L.ICE.rz+2.5),y=land(x,z),g=at(x,z);g.cyl(.07,.07,2.2,i%2?0xe5574a:0xf2b134,x,y+1,z,0,0,5)}
 for(const t of L.TRAILS)if(t.n==='hope1'||t.n==='hope2'||t.n==='freel')for(let i=6;i<t.p.length;i+=9){const q=t.p[i],p=t.p[i-1],l=Math.hypot(q[0]-p[0],q[1]-p[1])||1,x=q[0]-(q[1]-p[1])/l*4,z=q[1]+(q[0]-p[0])/l*4,y=land(x,z);if(y>20&&L.highWater(x,z).d>3)at(x,z).box(.16,2.0,.16,0xf0742c,x,y+.9,z)}
 sign('HOPE VALLEY',276,328,.5,{w:5.6});sign('BLUE LAKE ICE',L.ICE.x-46,L.ICE.z+10,.5)}
/* ---------- signs ---------- */
sign('CORRAL TRAIL',348,162,.3);sign('RUBICON',-356,-328,-1.57,{w:4.6});sign('CADILLAC HILL',-604,-294,.6,{w:5.6});sign('EMERALD BAY',-292,-154,.2,{w:5.6});sign('FALLEN LEAF',-70,-40,.6);sign('CAMP RICHARDSON',38,-106,-.3,{w:6.4});sign('ZEPHYR COVE',446,-282,-1.2);sign('UPPER TRUCKEE',112,176,.2,{w:5.6});sign('MT TALLAC',-208,-82,.8,{w:4.6});sign('ANGORA LAKES',-24,246,.2,{w:5.6});sign('LAKE ALOHA',-392,192,.8);sign('PADDLE WHEELER',52,-112,.3,{w:5.8});sign('PADDLE WHEELER',446,-296,-1.2,{w:5.8});sign('WASHOE MEADOWS',46,58,.4,{w:6.2});
/* ---------- waterfalls ---------- */
/* name, a point down in the open, the way up into the wall, width */
export const FALLS=[{n:'Eagle Falls',x:-440,z:-192,ux:-1,uz:0,w:5.2},{n:'Glen Alpine Falls',x:-177,z:240,ux:-1,uz:.1,w:4.2},{n:'Cascade Falls',x:-290,z:-72,ux:-.94,uz:.34,w:3.4}];
{const S_={P:[],Uv:[],Le:[],As:[],ix:[]};
 for(const f of FALLS){/* walk up the wall to its rim, then let the water run back down */
  let q=0,top=land(f.x,f.z);for(let i=0;i<120;i++){const h=land(f.x+f.ux*i*.5,f.z+f.uz*i*.5);if(h>top+.02){top=h;q=i*.5}if(i*.5>q+10||i*.5>30)break}
  const dx=-f.ux,dz=-f.uz,pt=s=>[f.x+f.ux*(q-s),f.z+f.uz*(q-s)],flo=s=>{const[x,z]=pt(s),w=waterY(x,z);return w!==null?w+.12:land(x,z)+.45};let s=0,y=flo(0),vy=0,air=false,len=0,ps=0,py=y;const path=[[0,y,0]];
  for(let i=0;i<1500&&s<q+6;i++){if(!air){const n=s+.3,h=flo(n);if((y-h)/.3>1.35){air=true;vy=-1;s=n}else{s=n;y=h}}else{vy-=.7;s+=2.4*.035;y+=vy*.035;const h=flo(s);if(y<=h){y=h;air=false}}if(Math.hypot(s-ps,y-py)>.9){len+=Math.hypot(s-ps,y-py);path.push([s,y,len]);ps=s;py=y}}
  const e=pt(s);f.end=[e[0],y,e[1]];f.dx=dx;f.dz=dz;f.top=path[0][1];const b=S_.P.length/3,T=path[path.length-1][2];path.forEach(([s,y,l],i)=>{const[x,z]=pt(s),w=f.w*.5*(1+.55*l/T);for(let k=0;k<=4;k++){const q=k/4-.5,o=q*2*w*(1+.25*Math.sin(l*.21+k))+Math.sin(l*.07)*.5,d=.5*(1-4*q*q);S_.P.push(x-dz*o+dx*d,y,z+dx*o+dz*d);S_.Uv.push(k/4,l/T);S_.Le.push(T);S_.As.push(1,0,1)}if(i)for(let k=0;k<4;k++){const a=b+i*5+k;S_.ix.push(a-5,a,a-4,a-4,a,a+1)}})}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(S_.P,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(S_.Uv,2));g.setAttribute('len',new THREE.Float32BufferAttribute(S_.Le,1));g.setAttribute('aS',new THREE.Float32BufferAttribute(S_.As,3));g.setIndex(S_.ix);const q=new THREE.Mesh(g,fallMat());q.frustumCulled=false;q.renderOrder=5;scene.add(q);
 }

/* ---------- round puffs: mist, spray, dust, all in one draw ---------- */
const PN=320,puffA=new Float32Array(PN*4),puffC=new Float32Array(PN*4),puffs=[];
{const g=new THREE.InstancedBufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3));g.setIndex([0,1,2,0,2,3]);g.setAttribute('aP',new THREE.InstancedBufferAttribute(puffA,4).setUsage(THREE.DynamicDrawUsage));g.setAttribute('aC',new THREE.InstancedBufferAttribute(puffC,4).setUsage(THREE.DynamicDrawUsage));
 const m=new THREE.Mesh(g,new THREE.ShaderMaterial({transparent:true,depthWrite:false,vertexShader:'attribute vec4 aP,aC;varying vec4 vC;varying vec2 q;void main(){vC=aC;q=position.xy;vec3 r=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]),u=vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]);r=normalize(r);u=normalize(u);vec4 e=viewMatrix*vec4(aP.xyz,1.);vC.a*=smoothstep(6.,13.,-e.z/length(viewMatrix[0].xyz)-aP.w*2.);gl_Position=projectionMatrix*viewMatrix*vec4(aP.xyz+(r*q.x+u*q.y)*aP.w,1.);}',fragmentShader:'varying vec4 vC;varying vec2 q;void main(){float d=length(q);float e=fwidth(d);float a=1.-smoothstep(1.-e*1.5,1.,d);if(a<.02)discard;gl_FragColor=vec4(vC.rgb*mix(1.,.93,smoothstep(.55,.60,d+q.y*-.3)),vC.a*a);}'}));m.frustumCulled=false;m.renderOrder=7;scene.add(m);puffs.mesh=m}
export function puff(x,y,z,o={}){if(puffs.length>=PN-70)return;const sp=o.v??4;puffs.push({x,y,z,vx:(Math.random()-.5)*sp*2+(o.vx||0),vy:Math.random()*sp*(o.up??1)+(o.vy||0),vz:(Math.random()-.5)*sp*2+(o.vz||0),s:(o.s??.5)*(.7+Math.random()*.7),t:0,l:(o.l??.6)*(.7+Math.random()*.6),c:o.c??0xffffff,a:o.a??.9,g:o.g??9,grow:o.grow??1.2,e:o.e})}
export const burst=(n,x,y,z,o)=>{for(let i=0;i<n;i++)puff(x,y,z,o)};
const MISTS=[];FALLS.forEach((f,k)=>{const n=8;for(let i=0;i<n;i++)MISTS.push([f.end[0]-f.dz*(hashy(k*31+i)-.5)*f.w*1.3+f.dx*hashy(k*17+i)*2,f.end[1],f.end[2]+f.dx*(hashy(k*31+i)-.5)*f.w*1.3+f.dz*hashy(k*17+i)*2,hashy(k*7+i*3),f.w>10?.8+hashy(i+k)*.8:1.5+hashy(i+k)*1.3])});
function hashy(n){const s=Math.sin(n*127.1+3.7)*43758.5;return s-Math.floor(s)}
const PCOL=new THREE.Color();
export function puffStep(dt,t,px,pz){let n=0;for(const m of MISTS){if(Math.hypot(m[0]-px,m[2]-pz)>190)continue;const k=(t*.32+m[3])%1;puffA[n*4]=m[0]+Math.sin(m[3]*40+k*3)*1.2;puffA[n*4+1]=m[1]+k*3.6;puffA[n*4+2]=m[2]-k*2.2;puffA[n*4+3]=m[4]*(.45+k*.9);puffC[n*4]=.95;puffC[n*4+1]=.98;puffC[n*4+2]=.98;puffC[n*4+3]=.62*Math.sin(Math.min(1,k*1.05)*Math.PI);n++}
 for(let i=puffs.length-1;i>=0;i--){const p=puffs[i];p.t+=dt;if(p.t>p.l){puffs[i]=puffs[puffs.length-1];puffs.pop();continue}p.vy-=p.g*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;const k=p.t/p.l;puffA[n*4]=p.x;puffA[n*4+1]=p.y;puffA[n*4+2]=p.z;puffA[n*4+3]=p.s*(1+k*p.grow)*(k>.7?(1-k)/.3:1);PCOL.setRGB((p.c>>16&255)/255,(p.c>>8&255)/255,(p.c&255)/255);if(!p.e){const q=1-.52*U.uNight.value;PCOL.r*=q;PCOL.g*=q;PCOL.b*=.12+.88*q}puffC[n*4]=PCOL.r;puffC[n*4+1]=PCOL.g;puffC[n*4+2]=PCOL.b;puffC[n*4+3]=p.a;n++}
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
/* bulbs, and the warm pool each one throws on the ground: two draws for the lot */
export const night=(()=>{const g=new Geo(),P=[],Q=[],K=[],ix=[];for(const[x,y,z,k]of POOLS){if(k<2)g.ball(k?.17:.13,0xffdf9a,x,y,z,1,1.1,1,5);const R=k===2?7:k?5.5:3.4,n=10,b=P.length/3,f=(X,Z)=>{const d=k===0?y-1.18:land(X,Z)+.14,w=waterY(X,Z);return Math.max(d,w===null?-99:w+.1)};P.push(x,f(x,z)+.03,z);Q.push(0);K.push(k);for(const r of[.55,1])for(let i=0;i<n;i++){const a=i/n*6.283,X=x+Math.cos(a)*R*r,Z=z+Math.sin(a)*R*r;P.push(X,k===0?f(x,z)+.03:f(X,Z)+.03,Z);Q.push(r);K.push(k)}
  for(let i=0;i<n;i++){const j=(i+1)%n;ix.push(b,b+1+j,b+1+i,b+1+i,b+1+j,b+1+n+i,b+1+j,b+1+n+j,b+1+n+i)}}
 const o=new THREE.BufferGeometry();o.setAttribute('position',new THREE.Float32BufferAttribute(P,3));o.setAttribute('q',new THREE.Float32BufferAttribute(Q,1));o.setAttribute('k',new THREE.Float32BufferAttribute(K,1));o.setIndex(ix);
 const m=new THREE.Mesh(o,new THREE.ShaderMaterial({uniforms:U,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-4,side:THREE.DoubleSide,vertexShader:'attribute float q,k;varying float vQ,vK;varying vec3 vW;void main(){vQ=q;vK=k;vW=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}',fragmentShader:GLSL+'varying float vQ,vK;varying vec3 vW;void main(){float a=1.-smoothstep(0.,1.,vQ);float fl=vK>1.5?.85+.15*sin(uT*11.+vW.x)*sin(uT*7.3):1.;float f=1.-smoothstep(uFog.x,uFog.y,distance(vW,uEye));gl_FragColor=vec4(vec3(1.,.62,.26)*a*a*.62*fl*uNight*f,1.);}'}));m.frustumCulled=false;m.renderOrder=6;scene.add(m);const b=new THREE.Mesh(g.build(),ink({glow:1}));scene.add(b);return{m,b}})();
for(const[t,g]of stillGeo){if(!g.p.length)continue;t.still=new THREE.Mesh(g.build(),builtMat);t.still.matrixAutoUpdate=false;scene.add(t.still)}
export const stillTris=[...stillGeo.values()].reduce((a,g)=>a+g.tris,0);
/* tops no bike could reach: walk there */
export const topAt=tops({H:Hh,W,NX,NZ,X0,Z0,CELL,seeds:[...L.ROADS.map(r=>r.p),...L.TRAILS.map(r=>r.p),...L.DECKS.map(d=>[d.a,d.b])],keep:(x,z)=>L.pipeD(x,z)<4||L.kivaD(x,z)<4||L.rubD(x,z)<4,steep:1.3});
