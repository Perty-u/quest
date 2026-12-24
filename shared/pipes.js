/* Quarter pipes along the rim of the RC areas. Each one is a straight run: a and b are the ends of the foot of the curve,
   R how far it runs in, H how high, top how wide the deck is behind the lip, back how far the bank behind takes to come down.
   Walking from a to b, the wall rises on your left, or on your right with side:-1. Used by the layouts, so by the games and the bakes. */
const PK=.965,PN=1-Math.sqrt(1-PK*PK),clamp=(v,a,b)=>v<a?a:v>b?b:v,sm=(a,b,v)=>{const t=clamp((v-a)/(b-a),0,1);return t*t*(3-2*t)};
const END=5;
export function pipes(list){const P=list.map(q=>{const dx=q.b[0]-q.a[0],dz=q.b[1]-q.a[1],L=Math.hypot(dx,dz),s=q.side||1;return{R:9,H:5.5,top:6,back:6,...q,L,tx:dx/L,tz:dz/L,nx:dz/L*s,nz:-dx/L*s}});
 const one=(q,x,z)=>{const X=x-q.a[0],Z=z-q.a[1],u=X*q.tx+Z*q.tz,v=X*q.nx+Z*q.nz,W=q.R+q.top+q.back;if(u<-END||u>q.L+END||v<0||v>W)return null;const e=sm(END,0,Math.max(-u,u-q.L,0)),k=v<q.R?(1-Math.sqrt(1-(v/q.R*PK)**2))/PN:v<q.R+q.top?1:sm(W,q.R+q.top,v);return{q,u,v,e,k,h:q.H*k*e,nx:q.nx,nz:q.nz,R:q.R}};
 return{list:P,
  /* the tallest one here, or null */
  at(x,z){let b=null;for(const q of P){const o=one(q,x,z);if(o&&(!b||o.h>b.h))b=o}return b},
  h(x,z){const o=this.at(x,z);return o?o.h:0},
  /* the ground with the pipe on it. Where the land falls away behind, lvl keeps the wall standing on the height of its foot */
  on(x,z,y){const o=this.at(x,z);if(!o)return y;const l=o.q.lvl;return l===undefined?y+o.h:Math.max(y,y+(l+o.q.H*o.k-y)*o.e*(o.v>o.R+o.q.top?o.k:1))},
  /* how far outside the nearest one, negative inside */
  D(x,z){let d=99;for(const q of P){const X=x-q.a[0],Z=z-q.a[1],u=X*q.tx+Z*q.tz,v=X*q.nx+Z*q.nz;d=Math.min(d,Math.max(-END-u,u-q.L-END,-v,v-q.R-q.top-q.back))}return d}}}
