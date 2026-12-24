/* Big sets on open water. Every half minute or so three tall crests build ahead of whoever is out there, roll through and die away. Hit one at speed and it throws you.
   One set at a time, kept here, so the shader and the game always agree on where the water is: engine.js adds surf() to its waves, twice over, in GLSL and in at(). */
export const SURF=`
uniform vec4 uSet,uSetB;
/* height, and how much of the ordinary swell it replaces. uSet: middle x, z, way it travels. uSetB: height, gap between crests, half width, strength */
vec2 surf(vec2 p){if(uSetB.w<.001)return vec2(0.);vec2 d=p-uSet.xy;float u=dot(d,vec2(-uSet.w,uSet.z)),y=abs(dot(d,uSet.zw)+u*u*.0011)/uSetB.y;
 float k=uSetB.w*(1.-smoothstep(1.05,1.5,y))*(1.-smoothstep(.5,1.,abs(u)/uSetB.z));if(k<.001)return vec2(0.);
 return vec2(uSetB.x*k*pow(.5+.5*cos(6.28319*y),1.8)*(1.-.2*y),k);}
`;
const cl=(v,a,b)=>v<a?a:v>b?b:v,sm=(a,b,v)=>{const t=cl((v-a)/(b-a),0,1);return t*t*(3-2*t)};
/* H height, gap metres between crests, wide half the length of a crest, way: the direction swell has to run (toward the beach) on a sea; a lake takes any */
export function Surf(THREE,U,{H=5,gap=40,wide=75,speed=9,reach=1,way=null,every=[16,30]}={}){
 U.uSet={value:new THREE.Vector4(0,0,1,0)};U.uSetB={value:new THREE.Vector4(H,gap,wide,0)};
 const A=U.uSet.value,B=U.uSetB.value;let wait=9,life=0,age=0;
 return{H,k:0,
  /* height here; k is how much of a set is under you */
  at(x,z){this.k=0;if(B.w<.001)return 0;const dx=x-A.x,dz=z-A.y,u=-dx*A.w+dz*A.z,y=Math.abs(dx*A.z+dz*A.w+u*u*.0011)/gap;if(y>1.5||Math.abs(u)>wide)return 0;
   const k=B.w*(1-sm(1.05,1.5,y))*(1-sm(.5,1,Math.abs(u)/wide));this.k=k;return H*k*Math.pow(.5+.5*Math.cos(6.28319*y),1.8)*(1-.2*y)},
  live:()=>life>0,
  /* on: someone is riding open water. open(x,z): 1 out in the middle, 0 at the shore. Returns true the moment a set starts */
  step(dt,x,z,yaw,on,open,v=14){v=Math.max(9,v);if(life>0){age+=dt;A.x+=A.z*speed*dt;A.y+=A.w*speed*dt;B.w=sm(0,3.2,age)*(1-sm(life-3.5,life,age));if(age>=life){life=0;B.w=0;wait=every[0]+Math.random()*(every[1]-every[0])}return false}
   if(!on||open(x,z)<.5)return false;if((wait-=dt)>0)return false;
   /* set it off so that you and it meet a few seconds from now */
   for(const f of[1,.72,.5])for(const a of[0,.45,-.45,1,-1,1.8,-1.8,3.1]){const h=yaw+a,fx=-Math.sin(h),fz=-Math.cos(h);let dx=-fx,dz=-fz;const r=(Math.random()-.5)*.5;if(way){dx=way[0];dz=way[1]}
    const c=Math.cos(r),s=Math.sin(r),X=dx*c-dz*s,Z=dx*s+dz*c,T=(5+3*Math.max(0,X*fx+Z*fz))*f*reach,mx=x+fx*v*T,mz=z+fz*v*T,cx=mx-X*speed*T,cz=mz-Z*speed*T;
    if(open(mx,mz)<.6||!way&&open(cx,cz)<.35)continue;/* a sea goes on past the edge of the map, so there it may build out of bounds */A.set(cx,cz,X,Z);age=0;life=15*Math.max(.7,reach);B.w=0;return true}
   wait=3;return false},
  /* for tests: a set right now */
  now(){wait=0;life=0;B.w=0}}}
/* The throw at the top. rise is how fast the water lifts you; it peaks on the face and is spent at the crest. Returns the speed to leave with, or 0 */
export function pop(S,dt,k,rise,h,min){if(k<.3){S.setR=0;return 0}S.setR=Math.max((S.setR||0)*(1-dt*.8),rise);
 if(!(S.cool<=0)||S.speed<8||h<min||S.setR<2.6||rise>S.setR*.5||rise<-S.setR*.6)return 0;S.setR=0;return Math.min(22,6+S.speed*.30+h+(S.boosting?2.5:0))}
