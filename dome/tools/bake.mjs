import * as T from 'three';import zlib from 'zlib';import fs from 'fs';
import {CAST,PROPS} from './cast.mjs';import {Kit,Sculpt} from '../sculpt.js';
let seed=7;const rnd=()=>{seed=(seed*16807)%2147483647;return seed/2147483647};
function tufts(g,nS,f){const P=g.attributes.position.array,N=g.attributes.normal.array,C=g.attributes.color.array,CB=g.attributes.colB.array,SI=g.attributes.skinIndex.array,SW=g.attributes.skinWeight.array;
 const ok=[];for(let i=0;i<nS;i++)if(f.mask(P[i*3],P[i*3+1],P[i*3+2],[C[i*4],C[i*4+1],C[i*4+2]]))ok.push(i);
 const o={p:[],n:[],c:[],b:[],f:[],si:[],sw:[],i:[]};const n=Math.min(f.n,ok.length);
 for(let q=0;q<n;q++){const v=ok[Math.floor(rnd()*ok.length)],p=new T.Vector3(P[v*3],P[v*3+1],P[v*3+2]),N0=new T.Vector3(N[v*3],N[v*3+1],N[v*3+2]);
  const g0=new T.Vector3((rnd()-.5)*.5,-f.g,(rnd()-.5)*.5);const tang=g0.clone().addScaledVector(N0,-g0.dot(N0)).normalize(),side=tang.clone().cross(N0);const L=f.l*(.6+rnd()*.8),R=f.r*(.7+rnd()*.6);
  const add=(a,b,c,t,ao)=>{const w=p.clone().addScaledVector(N0,a).addScaledVector(tang,b).addScaledVector(side,c);o.p.push(w.x,w.y,w.z);const m=N0.clone().multiplyScalar(1).addScaledVector(side,c*3).addScaledVector(tang,-.15).normalize();o.n.push(m.x,m.y,m.z);const j=1+t*.18+(rnd()-.5)*.1;for(let k=0;k<3;k++){o.c.push(Math.min(1,C[v*4+k]*j));o.b.push(Math.min(1,CB[v*4+k]*j))}o.c.push(Math.min(1,C[v*4+3]*ao));o.b.push(CB[v*4+3]);o.f.push(0,0,0,1);for(let k=0;k<4;k++){o.si.push(SI[v*4+k]);o.sw.push(SW[v*4+k])}return o.p.length/3-1};
  if(f.curl){/* a soft round curl */const R2=f.r*(.75+rnd()*.6),nx=7,ny=3,j=1+(rnd()-.5)*.3,base=o.p.length/3,c0=p.clone().addScaledVector(N0,R2*.25);
   for(let a=0;a<=ny;a++)for(let b=0;b<nx;b++){const th=a/ny*Math.PI*.62,ph=b/nx*6.2832+a*.4;const d=N0.clone().multiplyScalar(Math.cos(th)).addScaledVector(tang,Math.sin(th)*Math.cos(ph)).addScaledVector(side,Math.sin(th)*Math.sin(ph));const w=c0.clone().addScaledVector(d,R2);o.p.push(w.x,w.y,w.z);const m=d.clone().addScaledVector(N0,.35).normalize();o.n.push(m.x,m.y,m.z);const ao=[1,.95,.72,.42][a];for(let k=0;k<3;k++){o.c.push(Math.min(1,C[v*4+k]*j));o.b.push(Math.min(1,CB[v*4+k]*j))}o.c.push(Math.min(1,C[v*4+3]*ao));o.b.push(CB[v*4+3]);o.f.push(0,0,0,1);for(let k=0;k<4;k++){o.si.push(SI[v*4+k]);o.sw.push(SW[v*4+k])}}
   for(let a=0;a<ny;a++)for(let b=0;b<nx;b++){const A=base+a*nx+b,B=base+a*nx+(b+1)%nx,D=A+nx,E=B+nx;if(a)o.i.push(A,B,D);o.i.push(B,E,D)}}
  else{const a=add(-.01,-.02,-R,0,.6),b=add(-.01,-.02,R,0,.6),m=add(R*.9,L*.25,0,.4,.85),c=add(L*.34,L*.5,-R*.7,.5,.95),d=add(L*.34,L*.5,R*.7,.5,.95),e=add(L*.42,L*1.05,0,1,1.1);o.i.push(a,m,c,m,b,d,m,e,c,m,d,e,a,b,m)}}
 return o}
const RATE={};
function pack(name,g,extra){const n=g.attributes.position.count,A=g.attributes;const P=A.position.array;let R=0;for(let i=0;i<n*3;i++)R=Math.max(R,Math.abs(P[i]));
 const pos=new Int16Array(n*3),nor=new Int8Array(n*3),col=new Uint8Array(n*4),cb=new Uint8Array(n*4),fx=new Uint8Array(n*4),si=new Uint8Array(n*4),sw=new Uint8Array(n*4),q=v=>Math.round(Math.sqrt(Math.max(0,Math.min(1,v)))*255),u=v=>Math.round(Math.max(0,Math.min(1,v))*255);
 const fs3=A.fx.itemSize;for(let i=0;i<n;i++){for(let k=0;k<3;k++){pos[i*3+k]=Math.round(P[i*3+k]/R*32767);nor[i*3+k]=Math.round(A.normal.array[i*3+k]*127);col[i*4+k]=q(A.color.array[i*4+k]);cb[i*4+k]=q(A.colB.array[i*4+k]);fx[i*4+k]=u(A.fx.array[i*fs3+k])}
  col[i*4+3]=u(A.color.array[i*4+3]);cb[i*4+3]=u((A.colB.array[i*4+3]+.3)/.6);fx[i*4+3]=fs3>3?u(A.fx.array[i*4+3]):0;let sum=0,mx=0;for(let k=0;k<4;k++){si[i*4+k]=A.skinIndex.array[i*4+k];sw[i*4+k]=u(A.skinWeight.array[i*4+k]);sum+=sw[i*4+k]}sw[i*4]+=255-sum}
 const I=g.index.array,ix=n>65535?new Uint32Array(I):new Uint16Array(I);const parts=[ix,pos,nor,col,cb,fx,si,sw],bufs=[];let off=0;const map=[];for(const a of parts){while(off%4){bufs.push(Buffer.from([0]));off++}map.push(off);bufs.push(Buffer.from(a.buffer,a.byteOffset,a.byteLength));off+=a.byteLength}
 const z=zlib.gzipSync(Buffer.concat(bufs),{level:9});const head={n,i:I.length,big:n>65535,R,map,...extra};
 fs.writeFileSync('../m-'+name+'.js','export default '+JSON.stringify(head).slice(0,-1)+',\ndata:"'+z.toString('base64')+'"};\n');console.log(name,'verts',n,'tris',I.length/3,'kB',Math.round(z.length*4/3/1024))}
const only=process.argv[2]&&process.argv[2].split(',');
for(const[name,f]of Object.entries(CAST)){if(only&&!only.includes(name))continue;const t=Date.now(),r=f(),s=r.s;let g;
 if(r.kitOnly){g=s.kit.geo()}else{g=s.build()}
 const nK=s.kit.p.length/3,nS=r.kitOnly?0:g.attributes.position.count-nK;
 if(r.fur){const o=tufts(g,nS,r.fur);const cat=(a,b)=>{const c=new Float32Array(a.length+b.length);c.set(a);c.set(b,a.length);return c};const A=g.attributes,n=A.position.count,G=new T.BufferGeometry(),fx4=new Float32Array(n*4);for(let i=0;i<n;i++){for(let k=0;k<3;k++)fx4[i*4+k]=A.fx.array[i*3+k];fx4[i*4+3]=i<nS&&r.fur.mask(A.position.array[i*3],A.position.array[i*3+1],A.position.array[i*3+2],[A.color.array[i*4],A.color.array[i*4+1],A.color.array[i*4+2]])?1:0}
  G.setAttribute('position',new T.BufferAttribute(cat(A.position.array,o.p),3));G.setAttribute('normal',new T.BufferAttribute(cat(A.normal.array,o.n),3));G.setAttribute('color',new T.BufferAttribute(cat(A.color.array,o.c),4));G.setAttribute('colB',new T.BufferAttribute(cat(A.colB.array,o.b),4));G.setAttribute('fx',new T.BufferAttribute(cat(fx4,o.f),4));G.setAttribute('skinIndex',new T.BufferAttribute(cat(A.skinIndex.array,o.si),4));G.setAttribute('skinWeight',new T.BufferAttribute(cat(A.skinWeight.array,o.sw),4));G.setIndex([...g.index.array,...o.i.map(i=>i+n)]);g=G}
 pack(name,g,{marble:r.marble||0,bones:s.bones.map(b=>[b.n,b.p,...b.at.map(v=>+v.toFixed(4))]),j:r.j,face:r.face});console.log('  ',Date.now()-t,'ms')}
if(!only||only.includes('props')){const out={};let js='';for(const[name,f]of Object.entries(PROPS)){const k=new Kit();f(k);pack('p-'+name,k.geo(),{bones:[]})}}
