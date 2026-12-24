/* Two questions every level asks about its ground: could you have ridden here, and how far does the water go.

   tops: the summits, spires and mesa tops no wheel could reach. Everything a bike can roll to is flooded outward from the roads and trails, never over anything steeper than steep.
   What is left high and cut off, with most of its edge falling away, is a top: you walk there, and jump off. Returns (x,z)=>true on one.
   o: {H heights, W per row, NX,NZ,X0,Z0,CELL, seeds [[x,z]...] lines too, keep(x,z)=>true to leave a place as it is} */
export function tops({H,W,NX,NZ,X0,Z0,CELL,seeds,keep,steep=1}){const N=W*(NZ+1),up=steep*CELL,m=new Uint8Array(N),q=new Int32Array(N),D=[1,-1,W,-W];let n=0;
 const ix=(x,z)=>{const i=Math.round((x-X0)/CELL),j=Math.round((z-Z0)/CELL);return i<0||j<0||i>NX||j>NZ?-1:j*W+i};
 const side=(a,d)=>{const i=a%W;return d===1&&i===NX||d===-1&&i===0||a+d<0||a+d>=N};
 /* how steep the ground is right at a cell, so a thread of easy corners up a cliff does not count as a way up */
 const grade=a=>{const i=a%W,e=H[i<NX?a+1:a]-H[i?a-1:a],f=H[a+W<N?a+W:a]-H[a>=W?a-W:a];return Math.hypot(e,f)/2};
 const flood=(from,tag)=>{for(let k=from;k<n;k++){const a=q[k];for(const d of D){if(side(a,d))continue;const b=a+d;if(!m[b]&&Math.abs(H[b]-H[a])<up&&(tag>1||grade(b)<up)){m[b]=tag;q[n++]=b}}}};
 const add=(x,z)=>{const a=ix(x,z);if(a>=0&&!m[a]){m[a]=1;q[n++]=a}};
 for(const p of seeds)for(let k=0;k<p.length;k++){add(p[k][0],p[k][1]);if(k){const a=p[k-1],b=p[k],l=Math.hypot(b[0]-a[0],b[1]-a[1]);for(let t=CELL;t<l;t+=CELL)add(a[0]+(b[0]-a[0])*t/l,a[1]+(b[1]-a[1])*t/l)}}
 flood(0,1);
 /* m: 1 rideable, 2 seen, 3 a top */
 for(let s=0;s<N;s++){if(m[s]||H[s]<2)continue;const from=n;m[s]=2;q[n++]=s;flood(from,2);let dn=0,all=0,y=0;for(let k=from;k<n;k++)y+=H[q[k]];if(y/(n-from)<13)continue;/* low ground is never a top */
  for(let k=from;k<n;k++)for(const d of D){if(side(q[k],d))continue;const h=H[q[k]+d]-H[q[k]];if(Math.abs(h)>=up){all++;if(h<0)dn++}}
  if(all&&dn/all>.4)for(let k=from;k<n;k++)m[q[k]]=3}
 return(x,z)=>{const a=ix(x,z);return a>=0&&m[a]===3&&!(keep&&keep(x,z))}}

/* The map, plus open: rectangles [x0,z0,x1,z1] of deep water beyond its edge, with no land to load.
   sea(x,z): out past the map on that water. inside(x,z,m): somewhere you may be. hold(S): keep S there. */
export function bounds(box,open){const M=[box,...open],inn=(b,x,z,m)=>x>=b[0]+m&&x<=b[2]-m&&z>=b[1]+m&&z<=b[3]-m;
 return{open,sea:(x,z)=>(x<box[4]||x>box[6]||z<box[5]||z>box[7])&&open.some(b=>inn(b,x,z,-60)),inside:(x,z,m=0)=>M.some(b=>inn(b,x,z,m)),
  hold(S,wrap){let best=1e9,X=S.x,Z=S.z;for(const b of M){const x=Math.min(b[2],Math.max(b[0],S.x)),z=Math.min(b[3],Math.max(b[1],S.z)),d=(x-S.x)**2+(z-S.z)**2;if(d<best){best=d;X=x;Z=z;if(!d)return}}/* out at sea, turn you gently along the edge rather than leave you leaning on it */
   if(wrap&&(X-S.x||Z-S.z)&&(X<box[0]||X>box[2]||Z<box[1]||Z>box[3])){const a=wrap(Math.atan2(-(X-S.x),-(Z-S.z))-S.yaw);if(Math.abs(a)>1.4){S.yaw+=.05*Math.sign(a);S.stick=undefined}}
   S.x=X;S.z=Z}}}
