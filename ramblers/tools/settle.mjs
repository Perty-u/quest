/* Rain may groove a mountain, never drill it. The carving step in every bake.mjs only takes ground away, so drops
   that met in a hollow used to bore cones tens of metres deep. settle() runs straight after it.
   h: carved heights, h0: heights before the rain (Float32Array, W wide), cap: deepest groove allowed. */
export function flood(h,W){/* the level water would stand at everywhere */
 const N=h.length,H=N/W,f=new Float32Array(N).fill(1e9),done=new Uint8Array(N),hv=[],hi=[];
 const push=(v,i)=>{let k=hv.length;hv.push(v);hi.push(i);while(k){const p=(k-1)>>1;if(hv[p]<=v)break;hv[k]=hv[p];hi[k]=hi[p];k=p}hv[k]=v;hi[k]=i};
 const pop=()=>{const v=hv[0],i=hi[0],lv=hv.pop(),li=hi.pop(),n=hv.length;if(n){let k=0;for(;;){let a=2*k+1;if(a>=n)break;if(a+1<n&&hv[a+1]<hv[a])a++;if(hv[a]>=lv)break;hv[k]=hv[a];hi[k]=hi[a];k=a}hv[k]=lv;hi[k]=li}return[v,i]};
 for(let i=0;i<N;i++){const x=i%W,z=(i/W)|0;if(!x||!z||x===W-1||z===H-1){f[i]=h[i];done[i]=1;push(h[i],i)}}
 while(hv.length){const[v,i]=pop(),x=i%W,z=(i/W)|0;for(let b=-1;b<2;b++)for(let a=-1;a<2;a++){const X=x+a,Z=z+b;if(X<0||Z<0||X>=W||Z>=H)continue;const k=Z*W+X;if(done[k])continue;done[k]=1;f[k]=Math.max(h[k],v);push(f[k],k)}}
 return f}
export function settle(h,h0,W,cap=4){const N=h.length,d=new Float32Array(N);
 for(let i=0;i<N;i++)d[i]=Math.max(h[i]-h0[i],-cap);
 for(let k=0;k<2;k++){const c=d.slice();for(let i=W+1;i<N-W-1;i++)d[i]=(c[i]*4+(c[i-1]+c[i+1]+c[i-W]+c[i+W])*2+c[i-1-W]+c[i+1-W]+c[i-1+W]+c[i+1+W])/16}
 for(let i=0;i<N;i++)h[i]=h0[i]+d[i];const f=flood(h,W);for(let i=0;i<N;i++)if(f[i]>h[i])h[i]=Math.max(h[i],Math.min(f[i],h0[i]))}
/* narrow holes left by anything else: fill those under `wide` cells and deeper than `deep`, except where keep(i) */
export function plug(h,W,keep,wide=60,deep=1.5){const f=flood(h,W),N=h.length,seen=new Uint8Array(N);let n=0;for(let i=0;i<N;i++){if(seen[i]||f[i]-h[i]<.3)continue;const q=[i],all=[];seen[i]=1;let m=0,k0=false;while(q.length){const k=q.pop();all.push(k);m=Math.max(m,f[k]-h[k]);if(keep(k))k0=true;for(const a of[1,-1,W,-W]){const e=k+a;if(e>=0&&e<N&&!seen[e]&&f[e]-h[e]>=.3){seen[e]=1;q.push(e)}}}if(k0||all.length>wide||m<deep)continue;n++;for(const k of all)h[k]=f[k]}return n}
