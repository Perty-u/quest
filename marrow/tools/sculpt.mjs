// Clay sculptor: blends soft shapes together, skins them to bones and paints them, all at load time.
// Every animal, cloud and island in the game is a short recipe of balls and capsules run through here.
import * as T from 'three';
const tmpC=new T.Color();
export const rgb=c=>{if(Array.isArray(c))return c;tmpC.set(c);return[tmpC.r,tmpC.g,tmpC.b]};
const clamp=(x,a,b)=>x<a?a:x>b?b:x;
// a painted pattern: colour a where s>0, colour b where s<0. The edge stays razor sharp because s, not the colour, is blended across the surface.
export const paint=(a,b,s)=>{const o=rgb(a).slice();o.b=rgb(b);o.s=Math.max(-.3,Math.min(.3,s));return o};
export const mix3=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t];

// ---------- a tidy bag of plain shapes that ends up as one mesh ----------
export class Kit{
 constructor(){this.p=[];this.n=[];this.c=[];this.f=[];this.b=[];this.si=[];this.sw=[];this.i=[];this.bone=0}
 add(geo,color,o={}){const g=geo.index?geo:geo,m=o.m||new T.Matrix4();
  if(o.at||o.rot||o.s){const s=o.s===undefined?[1,1,1]:typeof o.s==='number'?[o.s,o.s,o.s]:o.s;
   m.compose(new T.Vector3(...(o.at||[0,0,0])),new T.Quaternion().setFromEuler(new T.Euler(...(o.rot||[0,0,0]))),new T.Vector3(...s))}
  const P=g.attributes.position,N=g.attributes.normal,nm=new T.Matrix3().getNormalMatrix(m),v=new T.Vector3(),b=this.p.length/3,flat=typeof color==='function'?null:rgb(color);
  for(let i=0;i<P.count;i++){v.fromBufferAttribute(P,i);const q=[v.x,v.y,v.z];const uv=g.attributes.uv?[g.attributes.uv.getX(i),g.attributes.uv.getY(i)]:[0,0];v.applyMatrix4(m);this.p.push(v.x,v.y,v.z);
   const col=flat||rgb(color(q[0],q[1],q[2],uv,i));v.fromBufferAttribute(N,i).applyMatrix3(nm).normalize();this.n.push(v.x,v.y,v.z);
   const ao=o.ao?o.ao(q[0],q[1],q[2]):1;this.c.push(col[0],col[1],col[2],ao);const cb=col.b||col;this.b.push(cb[0],cb[1],cb[2],col.b?col.s:.3);this.f.push(0,o.gloss||0,o.glow||0);this.si.push(o.bone??this.bone,0,0,0);this.sw.push(1,0,0,0)}
  const flip=m.determinant()<0;if(g.index){const a=g.index.array;for(let i=0;i<a.length;i+=3)flip?this.i.push(a[i]+b,a[i+2]+b,a[i+1]+b):this.i.push(a[i]+b,a[i+1]+b,a[i+2]+b)}
  else for(let i=0;i<P.count;i+=3)flip?this.i.push(b+i,b+i+2,b+i+1):this.i.push(b+i,b+i+1,b+i+2);return this}
 ball(c,x,y,z,r,o={}){const s=Array.isArray(r)?r:[r,r,r];return this.add(o.lo?LO:o.mid?MID:HI,c,{...o,at:[x,y,z],s})}
 box(c,x,y,z,w,h,d,o={}){return this.add(BOX,c,{...o,at:[x,y,z],s:[w,h,d]})}
 cyl(c,x,y,z,r1,r2,h,o={}){return this.add(new T.CylinderGeometry(r1,r2,h,o.n||18,o.hs||1,!!o.open),c,{...o,at:[x,y,z]})}
 rod(c,a,b,r1,r2=r1,o={}){const A=new T.Vector3(...a),B=new T.Vector3(...b),d=B.clone().sub(A),h=d.length();const m=new T.Matrix4().compose(A.add(B).multiplyScalar(.5),new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),d.normalize()),new T.Vector3(1,1,1));
  return this.add(new T.CylinderGeometry(r2,r1,h,o.n||10),c,{...o,m})}
 tube(c,pts,r,o={}){const cv=new T.CatmullRomCurve3(pts.map(p=>new T.Vector3(...p)),!!o.closed);return this.add(new T.TubeGeometry(cv,o.seg||pts.length*8,r,o.n||8,!!o.closed),c,o)}
 lathe(c,pts,o={}){return this.add(new T.LatheGeometry(pts.map(p=>new T.Vector2(...p)),o.n||32),c,o)}
 geo(){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(this.p,3));g.setAttribute('normal',new T.Float32BufferAttribute(this.n,3));g.setAttribute('color',new T.Float32BufferAttribute(this.c,4));g.setAttribute('fx',new T.Float32BufferAttribute(this.f,3));g.setAttribute('colB',new T.Float32BufferAttribute(this.b,4));
  g.setAttribute('skinIndex',new T.Uint8BufferAttribute(this.si,4));g.setAttribute('skinWeight',new T.Float32BufferAttribute(this.sw,4));g.setIndex(this.i);return g}
}
const HI=new T.SphereGeometry(1,24,16),MID=new T.SphereGeometry(1,13,9),LO=new T.SphereGeometry(1,9,6),BOX=new T.BoxGeometry(1,1,1);

export class Sculpt{
 // h: detail size. k: default softness where shapes meet.
 constructor({h=.06,k=.14,crisp=.05}={}){Object.assign(this,{h,k,crisp});this.P=[];this.bones=[];this.names={};this.sx=1;this.kit=new Kit();this.cur=0;this.noise=null}
 nm(n){return n.replace('$',this.sx>0?'L':'R')}
 bone(n,parent,x,y,z){n=this.nm(n);this.names[n]=this.bones.length;this.cur=this.bones.length;this.bones.push({n,p:parent===null?-1:this.names[this.nm(parent)],at:[x*this.sx,y,z]});return this}
 on(n){this.cur=this.names[this.nm(n)];return this}
 both(f){this.sx=1;f(1);this.sx=-1;f(-1);this.sx=1;return this}
 push(o){o.b=o.bone!==undefined?this.names[this.nm(o.bone)]:this.cur;o.k=o.k??this.k;o.col=typeof o.c==='function'?null:rgb(o.c);o.puff=o.puff||0;this.P.push(o);return this}
 ball(c,x,y,z,rx,ry=rx,rz=rx,o={}){const r=o.r||[0,0,0],sx=this.sx,m=new T.Matrix4().makeRotationFromEuler(new T.Euler(r[0],r[1]*sx,r[2]*sx)).elements;
  return this.push({...o,t:0,c,x:x*sx,y,z,rx,ry,rz,R:Math.max(rx,ry,rz),rot:o.r?[m[0],m[1],m[2],m[4],m[5],m[6],m[8],m[9],m[10]]:null})}
 cap(c,x1,y1,z1,x2,y2,z2,r1,r2=r1,o={}){const s=this.sx;x1*=s;x2*=s;const dx=x2-x1,dy=y2-y1,dz=z2-z1;return this.push({...o,t:1,c,x:(x1+x2)/2,y:(y1+y2)/2,z:(z1+z2)/2,R:Math.hypot(dx,dy,dz)/2+Math.max(r1,r2),x1,y1,z1,dx,dy,dz,L:dx*dx+dy*dy+dz*dz,r1,r2})}
 cut(c,x,y,z,rx,ry,rz,o={}){return this.ball(c,x,y,z,rx,ry,rz,{k:.05,...o,cut:1})}
 d1(q,x,y,z){if(q.t){const ax=x-q.x1,ay=y-q.y1,az=z-q.z1,h=clamp((ax*q.dx+ay*q.dy+az*q.dz)/q.L,0,1),a=ax-q.dx*h,b=ay-q.dy*h,c=az-q.dz*h;return Math.sqrt(a*a+b*b+c*c)-(q.r1+(q.r2-q.r1)*h)}
  let a=x-q.x,b=y-q.y,c=z-q.z;const m=q.rot;if(m){const A=a*m[0]+b*m[1]+c*m[2],B=a*m[3]+b*m[4]+c*m[5];c=a*m[6]+b*m[7]+c*m[8];a=A;b=B}
  if(q.rx===q.ry&&q.ry===q.rz)return Math.sqrt(a*a+b*b+c*c)-q.rx;
  a/=q.rx;b/=q.ry;c/=q.rz;const k0=Math.sqrt(a*a+b*b+c*c);a/=q.rx;b/=q.ry;c/=q.rz;const k1=Math.sqrt(a*a+b*b+c*c);return k1<1e-6?-Math.min(q.rx,q.ry,q.rz):k0*(k0-1)/k1}
 at(x,y,z){let d=1e3;for(const q of this.P){const ex=x-q.x,ey=y-q.y,ez=z-q.z;
   if(q.cut){if(ex*ex+ey*ey+ez*ez>(q.R+q.k+.3)**2)continue;const e=-this.d1(q,x,y,z),h=Math.max(q.k-Math.abs(d-e),0)/q.k;d=Math.max(d,e)+h*h*q.k*.25;continue}
   const far=Math.sqrt(ex*ex+ey*ey+ez*ez)-q.R;if(far>d+q.k)continue;const e=this.d1(q,x,y,z);if(q.k>0){const h=Math.max(q.k-Math.abs(d-e),0)/q.k;d=Math.min(d,e)-h*h*q.k*.25}else d=Math.min(d,e)}
  if(this.noise)d+=this.noise(x,y,z);return d}
 // colour, bones and puff at a surface point, folded in the same order as the shapes
 skin(x,y,z,W){let d=1e3,c=[1,1,1],cb=c,cs=.3,pf=0;const nb=this.bones.length;W.fill(0);const kb=this.kb||this.k*1.2,kc=this.crisp;
  for(const q of this.P){const e=this.d1(q,x,y,z);if(q.cut){const t=clamp(.5+.5*(-e-d)/(kc*.6),0,1);if(t>0){const o=q.col||rgb(q.c(x,y,z));c=mix3(c,o,t);cb=mix3(cb,o,t)}d=Math.max(d,-e);continue}
   const kk=q.kc||kc,t=clamp(.5+.5*(d-e)/kk,0,1);if(t>0){const o=q.col||rgb(q.c(x*Math.sign(q.x||1),y,z,x));c=mix3(c,o,t);cb=mix3(cb,o.b||o,t);cs+=((o.b?o.s:cs<0?-.3:.3)-cs)*t}
   const u=clamp(.5+.5*(d-e)/(q.kb||kb),0,1);if(u>0){for(let i=0;i<nb;i++)W[i]*=1-u;W[q.b]+=u;pf+=(q.puff-pf)*u}
   d=Math.min(d,e)}
  return{c,pf,cb,cs}}
 eye(x,y,z,r,o={}){ // glossy eye with a lid that can blink, looking along +z
  const s=this.sx,k=this.kit,par=o.bone||'head';this.bone('eye$',par,x,y,z);const e=this.cur;this.bone('lid$',par,x,y,z);const l=this.cur,at=[x*s,y,z],yaw=(o.yaw||0)*s,q=new T.Quaternion().setFromEuler(new T.Euler(o.pitch||0,yaw,0));
  const cap=(R,ang,c,g,gl,off=[0,0])=>{const geo=new T.SphereGeometry(R,22,8,0,Math.PI*2,0,ang);geo.rotateX(Math.PI/2);geo.rotateX(off[0]);geo.rotateY(off[1]);k.add(geo,c,{m:new T.Matrix4().compose(new T.Vector3(...at),q,new T.Vector3(1,1,1)),bone:e,gloss:g,glow:gl||0})};
  cap(r,Math.PI,o.white||0xfffdf5,.6);const a=o.size||.95;if(o.iris!==undefined){cap(r*1.012,a,o.iris,1);cap(r*1.02,a*.66,0x120c14,1)}else cap(r*1.015,a*.9,0x120c14,1);
  cap(r*1.035,a*.27,0xffffff,0,1,[-.36,.3]);cap(r*1.035,a*.13,0xffffff,0,.7,[.34,-.3]);
  const lid=new T.SphereGeometry(r*1.1,20,8,0,Math.PI*2,0,Math.PI/2);k.add(lid,o.lid||0x888888,{at,bone:l,rot:[o.lidPitch||0,yaw,0]});return this}
 build(){const h=this.h,b=[1e9,1e9,1e9,-1e9,-1e9,-1e9];for(const q of this.P){if(q.cut)continue;const R=q.R;b[0]=Math.min(b[0],q.x-R);b[1]=Math.min(b[1],q.y-R);b[2]=Math.min(b[2],q.z-R);b[3]=Math.max(b[3],q.x+R);b[4]=Math.max(b[4],q.y+R);b[5]=Math.max(b[5],q.z+R)}
  const pad=h*3+(this.pad||0),X=b[0]-pad,Y=b[1]-pad,Z=b[2]-pad,B=6;const nb=i=>Math.ceil((b[i+3]-b[i]+pad*2)/h/B),bx=nb(0),by=nb(1),bz=nb(2),nx=bx*B+1,ny=by*B+1,nz=bz*B+1,nxy=nx*ny;
  const D=new Float32Array(nx*ny*nz).fill(1),live=[];const hd=B*h*.5*1.75*1.7+this.k*.5;
  for(let k=0;k<bz;k++)for(let j=0;j<by;j++)for(let i=0;i<bx;i++){const d=this.at(X+(i+.5)*B*h,Y+(j+.5)*B*h,Z+(k+.5)*B*h);if(Math.abs(d)<hd)live.push(i,j,k);else if(d<0)for(let c=0;c<=B;c++)for(let e=0;e<=B;e++)for(let a=0;a<=B;a++)D[(i*B+a)+(j*B+e)*nx+(k*B+c)*nxy]=-1}
  const done=new Uint8Array(D.length);
  for(let n=0;n<live.length;n+=3)for(let c=0;c<=B;c++)for(let e=0;e<=B;e++)for(let a=0;a<=B;a++){const i=live[n]*B+a,j=live[n+1]*B+e,k=live[n+2]*B+c,q=i+j*nx+k*nxy;if(done[q])continue;done[q]=1;D[q]=this.at(X+i*h,Y+j*h,Z+k*h)}
  const id=new Int32Array(D.length).fill(-1),P=[],cells=[];const ce=[0,1,nx,nx+1,nxy,nxy+1,nxy+nx,nxy+nx+1],E=[[0,1],[2,3],[4,5],[6,7],[0,2],[1,3],[4,6],[5,7],[0,4],[1,5],[2,6],[3,7]];
  for(let n=0;n<live.length;n+=3)for(let c=0;c<B;c++)for(let e=0;e<B;e++)for(let a=0;a<B;a++){const i=live[n]*B+a,j=live[n+1]*B+e,k=live[n+2]*B+c,q=i+j*nx+k*nxy;let m=0;for(let t=0;t<8;t++)if(D[q+ce[t]]<0)m|=1<<t;if(m===0||m===255)continue;
   let x=0,y=0,z=0,w=0;for(const[u,v]of E){const A=D[q+ce[u]],C=D[q+ce[v]];if(A<0===C<0)continue;const t=A/(A-C);x+=(u&1)+((v&1)-(u&1))*t;y+=(u>>1&1)+((v>>1&1)-(u>>1&1))*t;z+=(u>>2)+((v>>2)-(u>>2))*t;w++}
   id[q]=P.length/3;P.push(X+(i+x/w)*h,Y+(j+y/w)*h,Z+(k+z/w)*h);cells.push(i,j,k)}
  const I=[];const quad=(a,b,c,d,f)=>{if(a<0||b<0||c<0||d<0)return;f?I.push(a,b,c,a,c,d):I.push(a,c,b,a,d,c)};
  for(let n=0;n<cells.length;n+=3){const i=cells[n],j=cells[n+1],k=cells[n+2],q=i+j*nx+k*nxy,s=D[q]<0;
   if(j&&k&&D[q+1]<0!==s)quad(id[q],id[q-nx],id[q-nx-nxy],id[q-nxy],s);if(i&&k&&D[q+nx]<0!==s)quad(id[q],id[q-nxy],id[q-nxy-1],id[q-1],s);if(i&&j&&D[q+nxy]<0!==s)quad(id[q],id[q-1],id[q-1-nx],id[q-nx],s)}
  const n=P.length/3,N=new Float32Array(n*3),C=new Float32Array(n*4),F=new Float32Array(n*3),CB=new Float32Array(n*4),SI=new Uint8Array(n*4),SW=new Float32Array(n*4),W=new Float32Array(Math.max(1,this.bones.length)),e=h*.35,ah=this.ao||h*3.5;
  const g=[0,0,0],grad=(x,y,z)=>{const a=this.at(x+e,y-e,z-e),b=this.at(x-e,y-e,z+e),c=this.at(x-e,y+e,z-e),d=this.at(x+e,y+e,z+e);g[0]=a-b-c+d;g[1]=-a-b+c+d;g[2]=-a+b-c+d;const l=Math.hypot(g[0],g[1],g[2])||1;g[0]/=l;g[1]/=l;g[2]/=l};
  for(let i=0;i<n;i++){let x=P[i*3],y=P[i*3+1],z=P[i*3+2];grad(x,y,z);const d=clamp(this.at(x,y,z),-h*.6,h*.6);x-=g[0]*d;y-=g[1]*d;z-=g[2]*d;P[i*3]=x;P[i*3+1]=y;P[i*3+2]=z;grad(x,y,z);N.set(g,i*3);
   const o=clamp(this.at(x+g[0]*ah,y+g[1]*ah,z+g[2]*ah)/ah,0,1),o2=clamp(this.at(x+g[0]*ah*2.6,y+g[1]*ah*2.6,z+g[2]*ah*2.6)/(ah*2.6),0,1);const s=this.skin(x,y,z,W);C[i*4]=s.c[0];C[i*4+1]=s.c[1];C[i*4+2]=s.c[2];C[i*4+3]=.25+.75*(o*.5+o2*.5);CB[i*4]=s.cb[0];CB[i*4+1]=s.cb[1];CB[i*4+2]=s.cb[2];CB[i*4+3]=s.cs;F[i*3]=s.pf;F[i*3+1]=this.gloss||0;
   let sum=0;for(let t=0;t<4;t++){let bi=0,bw=0;for(let q=0;q<W.length;q++)if(W[q]>bw){bw=W[q];bi=q}SI[i*4+t]=bi;SW[i*4+t]=bw;sum+=bw;W[bi]=0;if(!bw)break}for(let t=0;t<4;t++)SW[i*4+t]=sum?SW[i*4+t]/sum:t?0:1}
  const K=this.kit,base=n,cat=(A,B)=>{const o=new Float32Array(A.length+B.length);o.set(A);o.set(B,A.length);return o};for(const i of K.i)I.push(i+base);
  const G=new T.BufferGeometry();G.setAttribute('position',new T.BufferAttribute(cat(P,K.p),3));G.setAttribute('normal',new T.BufferAttribute(cat(N,K.n),3));G.setAttribute('color',new T.BufferAttribute(cat(C,K.c),4));G.setAttribute('fx',new T.BufferAttribute(cat(F,K.f),3));
  G.setAttribute('colB',new T.BufferAttribute(cat(CB,K.b),4));const si=new Uint8Array(n*4+K.si.length);si.set(SI);si.set(K.si,n*4);G.setAttribute('skinIndex',new T.BufferAttribute(si,4));G.setAttribute('skinWeight',new T.BufferAttribute(cat(SW,K.sw),4));G.setIndex(I);G.computeBoundingSphere();return G}
}
// small repeatable noise for rocks and clouds
export function hash(x,y,z){let h=Math.sin(x*127.1+y*311.7+z*74.7)*43758.5453;return h-Math.floor(h)}
export function vnoise(x,y,z){const X=Math.floor(x),Y=Math.floor(y),Z=Math.floor(z);x-=X;y-=Y;z-=Z;x=x*x*(3-2*x);y=y*y*(3-2*y);z=z*z*(3-2*z);const L=(a,b,t)=>a+(b-a)*t;
 return L(L(L(hash(X,Y,Z),hash(X+1,Y,Z),x),L(hash(X,Y+1,Z),hash(X+1,Y+1,Z),x),y),L(L(hash(X,Y,Z+1),hash(X+1,Y,Z+1),x),L(hash(X,Y+1,Z+1),hash(X+1,Y+1,Z+1),x),y),z)}
