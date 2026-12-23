/* small maths helpers shared by every file */
export const PI=Math.PI,TAU=PI*2,hyp=Math.hypot,cos=Math.cos,sin=Math.sin,atan2=Math.atan2,abs=Math.abs,min=Math.min,max=Math.max,floor=Math.floor;
export const clamp=(v,a,b)=>v<a?a:v>b?b:v,lerp=(a,b,t)=>a+(b-a)*t,smooth=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)};
export const R=(a,b)=>a+Math.random()*(b-a),pick=a=>a[Math.random()*a.length|0],ease=(a,b,k)=>a+(b-a)*(1-Math.exp(-k));
export const angD=(a,b)=>{let d=(a-b)%TAU;if(d>PI)d-=TAU;else if(d<-PI)d+=TAU;return d};
export function rng(a){return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
function hash(x,y){let h=Math.imul(x,374761393)+Math.imul(y,668265263)|0;h=Math.imul(h^(h>>>13),1274126177);return((h^(h>>>16))>>>0)/4294967296}
export function noise(x,y){const i=floor(x),j=floor(y),f=x-i,g=y-j,u=f*f*(3-2*f),v=g*g*(3-2*g);return lerp(lerp(hash(i,j),hash(i+1,j),u),lerp(hash(i,j+1),hash(i+1,j+1),u),v)}
export function fbm(x,y,n=4){let s=0,a=.5,t=0;for(let i=0;i<n;i++){s+=noise(x,y)*a;t+=a;a*=.5;x=x*2.03+17.1;y=y*2.03+9.7}return s/t}
export const $=id=>document.getElementById(id);
export const money=n=>'$'+Math.floor(n).toLocaleString('en-US');
export const calm=!!(globalThis.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches);
