// A giant: unpacks a baked sculpture, lights it like a show, and makes it DJ.
import * as T from 'three';
export const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),cl=(x,a=0,b=1)=>x<a?a:x>b?b:x,mix=(a,b,t)=>a+(b-a)*t,ss=(a,b,x)=>{x=cl((x-a)/(b-a));return x*x*(3-2*x)};
/* everything the light desk controls, shared by all materials */
export const LX={uA:{value:new T.Color(1,.2,.8)},uB:{value:new T.Color(.1,.6,1)},uC:{value:new T.Color(1,.8,.2)},uBeat:{value:0},uLit:{value:1},uE:{value:.5},uT:{value:0},uBt:{value:0},uKey:{value:.5},uBack:{value:1},uHeart:{value:.5},uSea:{value:0},uSeaY:{value:-20},uTrip:{value:0},uFl:{value:0},uDuck:{value:0},uGoo:{value:new T.Vector4(0,0,14,0)},uGooC:{value:new T.Color(1,.35,.65)},uSky:{value:new T.Color(0,0,0)}};
/* what the whole room can go through, for every surface in it: under water (uSea, up to height uSeaY) or colours sliding about (uTrip) */
export const FX=`uniform float uSea,uSeaY,uTrip;vec3 fx(vec3 c,vec3 w,float t){
 if(uSea>.001){float un=uSea*smoothstep(.3,-.3,w.y-uSeaY);if(un>0.){vec2 p=w.xz*.42+w.y*vec2(.17,-.13);p+=vec2(sin(p.y*1.3+t*.9),cos(p.x*1.2-t*.8))*.8;p+=vec2(sin(p.y*1.9-t*.7),cos(p.x*1.7+t*.6))*.45;float k=abs(sin(p.x*1.5)+sin(p.y*1.5));vec3 s=c*vec3(.42,.95,1.05)+(c+.02)*vec3(.45,1.,.95)*exp(-k*4.5)*2.2;s=mix(vec3(.003,.060,.085),s,exp(-length(w-cameraPosition)*.0085));c=mix(c,s,un);}}
 if(uTrip>.001){float a=w.y*.09+length(w.xz-vec2(0.,-42.))*.065-t*1.3,ca=cos(a),sa=sin(a);vec3 k=vec3(.57735),r=c*ca+cross(k,c)*sa+k*dot(k,c)*(1.-ca);c=mix(c,max(r,0.)*1.3+c*.15,min(1.,uTrip));}
 return c;}`;
async function unzip(b64){const s=atob(b64),u=new Uint8Array(s.length);for(let i=0;i<s.length;i++)u[i]=s.charCodeAt(i);return new Response(new Blob([u]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()}
export async function unpack(m){const b=await unzip(m.data),o=m.map,n=m.n,g=new T.BufferGeometry(),at=(k,A,c,s,norm)=>g.setAttribute(k,new T.BufferAttribute(new A(b,o[s],n*c),c,norm));
 g.setIndex(new T.BufferAttribute(new(m.big?Uint32Array:Uint16Array)(b,o[0],m.i),1));at('position',Int16Array,3,1,true);at('normal',Int8Array,3,2,true);at('aC',Uint8Array,4,3,true);at('aD',Uint8Array,4,4,true);at('aF',Uint8Array,4,5,true);at('skinIndex',Uint8Array,4,6,false);at('skinWeight',Uint8Array,4,7,true);
 g.boundingSphere=new T.Sphere(V(),m.R*2);return{g,m}}
const VERT=`uniform float uR;attribute vec4 aC,aD,aF;varying vec3 vN,vW,vO;varying vec4 vC,vD,vF;
#include <common>
#include <skinning_pars_vertex>
#ifdef USE_INSTANCING
varying float vI;
#endif
void main(){vC=aC;vD=aD;vF=aF;vO=position*uR;
#include <beginnormal_vertex>
#include <skinbase_vertex>
#include <skinnormal_vertex>
vec3 transformed=position*uR;
#include <skinning_vertex>
vec4 w=vec4(transformed,1.);vec3 n=objectNormal;
#ifdef USE_INSTANCING
w=instanceMatrix*w;n=mat3(instanceMatrix)*n;
#endif
w=modelMatrix*w;vW=w.xyz;vN=mat3(modelMatrix)*n;gl_Position=projectionMatrix*viewMatrix*w;}`;
const FRAG=FX+`uniform vec3 uA,uB,uC,uDeck;uniform float uBeat,uLit,uFur,uS,uMarble,uKey,uBack,uHeart,uT;uniform sampler2D uMap;varying vec3 vN,vW,vO;varying vec4 vC,vD,vF;
float h3(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);}
float vn(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
vec3 env(vec3 d){vec2 u=vec2(atan(d.x,-d.z)/6.28318+.5,clamp(asin(clamp(d.y,-1.,1.))/1.92+.18,.002,.998));vec3 c=texture2D(uMap,u).rgb;return c*c;}
void main(){vec3 N=normalize(vN),E=normalize(cameraPosition-vW);if(dot(N,E)<0.&&uFur>.5)N=-N;
 float s=vD.a-.5,w=fwidth(s)+1e-4;vec3 b=mix(vD.rgb,vC.rgb,smoothstep(-w,w,s));b*=b;
 float ao=vC.a;ao*=ao;float gl=vF.b,cr=0.;
 if(uMarble>.5){float pale=smoothstep(.35,.6,min(b.r,b.b))*(1.-gl);if(pale>.01){vec3 q=vO*3.1;q+=(vn(vO*6.5)-.5)*.75;float v=abs(vn(q)-.5),v2=abs(vn(q*2.3+9.)-.5);float px=fwidth(v)*.9;/* veins, some of them split open */float open=smoothstep(.42,.7,vn(vO*1.4+4.));
   cr=max(1.-smoothstep(.002,.006+px,v),(1.-smoothstep(.002,.008+px,v2))*.7)*open*pale;b=mix(b,vec3(.05,.04,.05),cr);b*=.92+.12*vn(vO*30.);}}
 else if(vF.a>.5){float n=vn(vO*vec3(46.,13.,46.));b*=.68+.55*n;N=normalize(N+(n-.5)*.35);}
 else if(uFur<1.5){float n=vn(vO*24.);b*=.86+.26*n;}
 vec3 toD=uDeck-vW;float dd=length(toD)/uS;vec3 L=toD/(dd*uS);
 float up=max(0.,dot(N,L)*.7+.3)/(1.+dd*dd*.7);
 vec3 K=normalize(vec3(.35,.75,.62));float key=max(0.,dot(N,K));
 float bk=pow(max(0.,dot(N,normalize(vec3(.0,.35,-.9)))*.62+.38),2.);
 float r1=pow(max(0.,dot(N,normalize(vec3(-.92,.28,-.22)))),1.6),r2=pow(max(0.,dot(N,normalize(vec3(.92,.22,-.22)))),1.6);
 float fr=pow(1.-max(0.,dot(N,E)),3.);
 vec3 kc=mix(vec3(1.,.97,.94),uB,.38);
 vec3 lt=mix(uB*.02,uB*.07+.010,N.y*.5+.5)*ao+kc*key*uKey*1.5*mix(.35,1.,ao)+uA*up*(.22+.75*uBeat)*mix(.3,1.,ao)+(uB*(r1*1.35+bk*1.5)+uC*r2*1.35)*uBack;
 vec3 c=b*lt+(uB*(r1+bk)+uC*r2)*.10*uBack+uB*fr*.38*ao*uBack;
 if(vF.g>.02){vec3 H=normalize(K+E);float sp=pow(max(0.,dot(N,H)),60.)*uKey*2.2+pow(max(0.,dot(N,normalize(L+E))),26.)*(.25+.5*uBeat);vec3 rf=env(reflect(-E,N));c+=vF.g*(sp*(.45+.55*b)*kc+rf*(.10+1.3*fr+.35*key)*ao*mix(vec3(1.),b*1.6,.35));}
 c*=mix(.02,1.,uLit);
 float hb=uHeart*(.75+.25*sin(uT*2.+vO.y*3.));c+=uA*cr*hb*3.2;
 if(uMarble>.5)c+=uA*b*exp(-length((vO-vec3(0.,1.02,.3))*vec3(1.,.8,1.))*5.5)*hb*.8;
 c=mix(c,b*(.35+.95*uHeart+.5*uBeat),gl);
 c=c/(1.+max(0.,max(c.r,max(c.g,c.b))-.8)*.6);
 gl_FragColor=vec4(fx(c,vW,uT),1.);
 #include <colorspace_fragment>
}`;
export const DECKPOS={value:V()},SKY={value:null};
export function mat(R,S,o={}){return new T.ShaderMaterial({vertexShader:VERT,fragmentShader:FRAG,side:o.two?T.DoubleSide:T.FrontSide,uniforms:{...LX,uDeck:DECKPOS,uMap:SKY,uR:{value:R},uS:{value:S},uMarble:{value:o.marble?1:0},uFur:{value:o.fur?1:0}}})}
export function skin({g,m},S,o){const bones=m.bones.map(b=>{const k=new T.Bone();k.name=b[0];return k});m.bones.forEach((b,i)=>{const p=m.bones[b[1]];bones[i].position.set(b[2]-(p?p[2]:0),b[3]-(p?p[3]:0),b[4]-(p?p[4]:0));if(p)bones[b[1]].add(bones[i])});
 const mesh=new T.SkinnedMesh(g,mat(m.R,S,o));mesh.add(bones[0]);mesh.updateMatrixWorld(true);mesh.bind(new T.Skeleton(bones));mesh.frustumCulled=false;const B={};bones.forEach(b=>{B[b.name]=b;b.userData.p0=b.position.clone()});return{mesh,B}}
/* frame with x along d and y as near n as it can be */
const _m=new T.Matrix4(),_x=V(),_y=V(),_z=V();
function basis(d,n,q){_x.copy(d).normalize();_y.copy(n).addScaledVector(_x,-n.dot(_x)).normalize();_z.crossVectors(_x,_y);return q.setFromRotationMatrix(_m.makeBasis(_x,_y,_z))}
class Arm{constructor(B,j,e){const f=a=>V(a[0]*e,a[1],a[2]);this.e=e;const k=e>0?'L':'R';this.up=B['arm'+k];this.fo=B['fore'+k];this.ha=B['hand'+k];this.fi=B['fing'+k];const S=f(j.sh),E=f(j.el),W=f(j.wr);this.a=E.distanceTo(S);this.b=W.distanceTo(E);
  const d1=E.clone().sub(S).normalize(),d2=W.clone().sub(E).normalize(),mid=W.clone().sub(S).normalize(),pole=E.clone().sub(S);pole.addScaledVector(mid,-pole.dot(mid)).normalize();
  /* the hand's own back, worked out as the sculptor did */const jd=V(...j.wr).sub(V(...j.el)).normalize(),side=V(1,0,0).addScaledVector(jd,-jd.x).normalize(),n=jd.clone().cross(side).normalize();if(n.y<0)n.negate();n.x*=e;
  this.r1=basis(d1,pole,new T.Quaternion()).invert();this.r2=basis(d2,pole,new T.Quaternion()).invert();this.r3=basis(d2,n,new T.Quaternion()).invert();this.fq=V(1,0,0).multiplyScalar(1);
  /* fingers curl about the hand's sideways axis */this.ax=new T.Vector3().crossVectors(d2,n).normalize();
  this.p=V(1.3*e,.9,1.2);this.d=V(0,-.3,1);this.n=V(0,1,0);this.c=.2;this.w=V(1,-.3,-.3)}
 /* T is the chest's matrix undone: target comes in body space */
 solve(inv,rot){const p=this.p.clone().applyMatrix4(inv),d=this.d.clone().transformDirection(inv),n=this.n.clone().transformDirection(inv),S=this.up.position,to=p.clone().sub(S);let L=to.length();const max=(this.a+this.b)*.992;if(L>max){to.multiplyScalar(max/L);L=max}const u=to.clone().normalize();
  const A=cl((this.a**2+L*L-this.b**2)/(2*this.a*L),-1,1),pole=this.w.clone().addScaledVector(u,-this.w.dot(u)).normalize(),E=u.clone().multiplyScalar(A*this.a).addScaledVector(pole,Math.sqrt(1-A*A)*this.a),d2=to.clone().sub(E);
  const q1=basis(E,pole,new T.Quaternion()).multiply(this.r1),q2=basis(d2,pole,new T.Quaternion()).multiply(this.r2),q3=basis(d,n,new T.Quaternion()).multiply(this.r3);
  this.up.quaternion.copy(q1);this.fo.quaternion.copy(q1).invert().multiply(q2);this.ha.quaternion.copy(q2).invert().multiply(q3);this.fi.quaternion.setFromAxisAngle(this.ax,-this.c*1.5)}}
/* ---------- the screen, as something to hit: how deep the dome wall is at a given place ---------- */
export const WALL=(x,y)=>-Math.sqrt(Math.max(400,79*79-x*x-(y-12)*(y-12)));
/* what a hand can be doing, measured in arm lengths from its own shoulder. h: 1 is the giant's left, on your right.
   p place, d finger direction, n back of the hand, c curl, w which way the elbow goes, k how fast to get there */
const POSE={
 hang:(h,c)=>({p:[h*.5,-.74+.03*c.br,.38],d:[h*.15,-.75,.65],n:[h*.75,.45,.3],c:.3,w:[h,.05,-.5],k:1.7}),
 spread:(h,c)=>({p:[h*(.95-.03*c.br),.10+.07*c.br+.05*c.sway*h,.12],d:[h,.18,.2],n:[0,-1,.25],c:.14,w:[0,-1,-.35],k:1.5}),
 gaze:(h,c)=>({p:[h*-.18,.20+.03*c.br,.72],d:[-h*.25,1,.05],n:[h*-.1,0,1],c:.32+.3*Math.sin(c.b*Math.PI*.25),w:[h,-.7,.1],k:1.6}),
 reach:(h,c)=>{const d=c.you.clone().sub(c.sh).normalize();return{p:[d.x*.96+h*.06,d.y*.96+.12,d.z*.9],d:[d.x,d.y+.25,d.z],n:[0,1,-.1],c:.08+.1*c.br,w:[h,-.6,0],k:1.7}},
 rise:(h,c)=>({p:[h*(.62+.05*c.br),.72+.05*c.br,.25],d:[h*.15,1,.2],n:[0,.1,-1],c:.1,w:[h,-.5,-.2],k:1.5}),
 press:(h,c)=>({p:[h*.34,.16+.02*c.br,'glass'],d:[h*.1,1,.05],n:[0,0,-1],c:0,w:[h,-.5,-.2],k:4}),
 /* fists on the glass, one after the other, landing on the beat */
 pound:(h,c)=>{const per=c.st>.5?1:2,ph=((c.b/per+(h>0?0:.5))%1),hit=ph<.12?1:ph<.55?1-ss(.12,.55,ph):ph<.86?0:ss(.86,1,ph)**2;return{p:[h*(.3+.12*(1-hit)),.12+.42*(1-hit),'glass',-.62*(1-hit)],d:[h*.05,.95,.3],n:[0,.35,-1],c:.95,w:[h,-.3,-.4],k:26}},
 coil:(h,c)=>({p:[h*.62,.42,-.12],d:[h*.1,.9,.4],n:[0,.3,-1],c:.95,w:[h,-.1,-.8],k:9}),
 claw:(h,c)=>({p:[h*(.74+.08*c.dn),.30+.22*c.dn,.60],d:[-h*.18,.55,.75],n:[0,.75,-.6],c:.42-.2*c.dn,w:[h,.05,-.2],k:8}),
 roar:(h,c)=>({p:[h*.90,.22+.10*c.dn,.36],d:[h*.45,.75,.45],n:[-h*.2,.3,-1],c:.34,w:[h,-.6,-.4],k:6}),
 slam:(h,c)=>{const ph=(c.b/2)%1,u=ph<.1?0:ph<.5?ss(.1,.5,ph):ph<.86?1:1-ss(.86,1,ph)**2;return{p:[h*(.5-.1*u),-.52+1.32*u,.72-.3*u],d:[0,.2+.8*u,1-.7*u],n:[0,1,-.4],c:.95,w:[h,-.2,-.3],k:24}},
 brace:(h,c)=>({p:[h*.72,-.42,.62],d:[h*.1,-.25,1],n:[0,1,.2],c:.2,w:[h,.2,-.4],k:5}),
 /* ---- for the gags: g is seconds into the gag, no the nose, A the arm's length ---- */
 pick:(h,c)=>{const w=.018*Math.sin(c.g*17);return{p:[(c.no.x+h*.13-c.sh.x)/c.A+w,(c.no.y-.20-c.sh.y)/c.A+w*1.5,(c.no.z+.16-c.sh.z)/c.A],d:[-h*.25,.95,-.25],n:[h*.2,.2,1],c:.12,w:[h,-.25,.1],k:5}},
 flick:(h,c)=>{const d=c.you.clone().sub(c.sh).normalize(),f=((c.g-1.55)%.85)/.85,o=f<.42?0:1;return{p:[d.x*.7+h*.02,d.y*.7+.16,d.z*(.62+.16*o)],d:[d.x,d.y+.35,d.z],n:[0,1,.1],c:o?0:1,w:[h,-.5,0],k:14}},
 lash:(h,c)=>{const u=(c.b/2)%1,a=u<.5?ss(0,.5,u):1-ss(.5,.68,u);return{p:[h*(.5+.2*a),.05+.72*a,.72-.75*a],d:[h*.1,.35+.65*a,.8-1.1*a],n:[0,.6,-.6],c:.95,w:[h,-.15,-.3],k:16}},
 blade:(h,c)=>{const s=c.sl||0;return{p:[-c.sh.x/c.A+h*.05+s*.42,.06+(h>0?.02:.12),.70-.12*Math.abs(s)],d:[s*.5,.2,.9],n:[0,1,0],c:.95,w:[h,-.3,-.1],k:18}},
 weave:(h,c)=>({p:[h*(.30+.16*Math.sin(c.b*Math.PI*.5)),.16+.16*Math.cos(c.b*Math.PI*.5+h),.70],d:[-h*.3*Math.sin(c.b*Math.PI*.5),1,.25],n:[h*.3*Math.cos(c.b*Math.PI*.25),0,-1],c:.25+.25*Math.sin(c.b*Math.PI),w:[h,-.5,-.1],k:6}),
 belly:(h,c)=>({p:[-c.sh.x/c.A*.55,-.62,.58],d:[-h,.0,.25],n:[0,.25,1],c:.35,w:[h,.0,-.3],k:6}),
 point:(h,c)=>{const d=c.you.clone().sub(c.sh).normalize();return{p:[d.x*.92,d.y*.92+.1,d.z*.9],d:[d.x,d.y,d.z],n:[0,1,-.1],c:.05,w:[h,-.5,0],k:8}},
 swipe:(h,c)=>{const s=Math.sin(c.b*Math.PI*.5+(h>0?0:Math.PI));return{p:[h*.25+s*.55,.12+.3*Math.abs(s),.74],d:[s*.4,.35,.9],n:[0,.8,-.4],c:.35,w:[h,-.1,-.3],k:9}},
};
/* the score. Each line: left hand, right hand, how far it comes through the screen (0 to 1), where it looks: u up, y you, h its hand, d down, - anywhere */
const CALM={groove:[['hang','hang',0,'y'],['spread','spread',0,'u'],['gaze','hang',0,'h'],['hang','reach',.05,'y'],['rise','rise',0,'u']],break:[['spread','spread',.02,'u'],['reach','hang',.15,'y']],press:['press','press',.05,'y'],pound:['pound','pound',.08,'y'],coil:['coil','coil',-.06,'y'],smash:['spread','spread',.78,'y'],drop:[['spread','spread',.35,'y'],['rise','rise',.25,'u'],['reach','reach',.6,'y'],['slam','slam',.35,'y']]};
const WILD={groove:[['hang','hang',.0,'y'],['gaze','hang',0,'h'],['hang','reach',.05,'y'],['claw','hang',0,'-']],break:[['hang','hang',.0,'d'],['reach','hang',.2,'y']],press:['press','press',.05,'y'],pound:['pound','pound',.10,'y'],coil:['coil','coil',-.08,'y'],smash:['brace','brace',1,'y'],drop:[['roar','roar',.55,'y'],['claw','claw',.75,'y'],['slam','slam',.45,'y'],['swipe','swipe',.6,'y'],['brace','brace',1,'y']]};
const DANGLE={earL:[1,.9],earR:[1,.9],tongue:[1,.8],hat1:[1,.18],hat2:[1,.3],hat3:[1,.5],beard:[1,.35],charm:[1,.6]};
const damp=T.MathUtils.damp;
export class Giant{
 constructor(src,look){const{mesh,B}=skin(src,look.S,{fur:look.fur,marble:src.m.marble});this.mesh=mesh;this.B=B;this.m=src.m;this.S=look.S;this.look=look;mesh.scale.setScalar(look.S);this.L=new Arm(B,src.m.j,1);this.R=new Arm(B,src.m.j,-1);this.A=this.L.a+this.L.b;this.out=0;this.bl=2;this.lid=1;this.jaw=0;this.hx=0;this.hy=0;this.cx=0;this.sw={};for(const k in DANGLE)if(B[k])this.sw[k]={x:0,v:0,z:0,w:0};this.rise=0;this.riseTo=1;this.pk=1;this.prev=0;this.roar=0}
 step(dt,c,eye,kick,vox){const B=this.B,Q=damp,b=c.beat,e=c.e,W=this.look.wild,drop=c.sec==='drop',SC=W?WILD:CALM;
  this.rise+=(this.riseTo-this.rise)*(1-Math.exp(-dt*(this.riseTo?.62:3)));
  const at=this.mesh.position,S=this.S,you=eye.clone().sub(at).divideScalar(S);
  /* which line of the score */
  let m,key;if(c.sec==='build'){key=c.bar<13?'press':c.bar<15?'pound':'coil';m=SC[key]}else if(drop&&c.bar%8<2){key='smash'+c.bar;m=SC.smash}else{const span=drop?2:4;key=Math.floor(c.bar/span)+c.sec;if(key!==this.key){const l=SC[c.sec];let i=c.sec==='break'?(c.bar%4>1?1:0):Math.floor(Math.random()*l.length);if(l[i]===this.move)i=(i+1)%l.length;m=l[i]}else m=this.move}
  this.key=key;this.move=m;const[ml,mr,out,look]=this.demo||c.mv||this.move;
  const bob=Math.cos(b*Math.PI*2),dn=(.5+.5*bob)**2,br=Math.sin(c.t*.9),sway=Math.sin(b*Math.PI*.5),amp=drop?(W?1:.45):c.sec==='groove'?(W?.35:.16):.06;
  this.out=Q(this.out,out*this.rise,out>this.out?(drop?5.5:1.2):1.6,dt);const o=this.out;
  /* the roar: jaw and head thrown open on the smash, then on every shout */
  const cry=drop&&c.bar%8<2?1:drop?Math.max(vox,W?.35*dn:0):c.sec==='break'?0:vox*.5;this.roar=Q(this.roar,cry,cry>this.roar?16:5,dt);const ro=this.roar*(W?1:.28);
  this.fw=Q(this.fw||0,c.sec==='build'?Math.max(0,(-74-at.z)/S-this.A*.86):0,c.sec==='build'?2:4,dt);const r=B.root,ch=B.chest,hd=B.head;const kn=(c.sec==='build'&&key==='pound')?kick*.05:0;
  r.position.set(.10*sway*amp,r.userData.p0.y+.012*br-.10*dn*amp-o*(this.look.duck||.42),o*(this.look.push||1.0)+kn+this.fw);r.rotation.set(o*.14,.07*sway*amp,-.05*sway*amp);
  const cp=(W?.10:.0)+o*(this.look.bend||.62)+.10*dn*amp-(key==='coil'?.16:0)-(look==='u'?.10:0);this.cx=Q(this.cx,cp,6,dt);ch.rotation.set(this.cx+.012*br,.10*Math.sin(b*Math.PI*.125)*(1-o),.07*sway*amp);const pf=1+.012*br;ch.scale.set(pf,1,pf);
  /* the head finds you, its hand, or the roof */
  const ha=hd.position.clone().applyQuaternion(ch.quaternion).add(ch.position).add(r.position),v=look==='h'?this.L.p.clone().sub(ha):you.clone().sub(ha),yw=Math.atan2(v.x,v.z),dw=Math.atan2(-v.y,Math.hypot(v.x,v.z));
  const tx=look==='u'?-.34:look==='d'?.42:look==='-'?.1:cl(dw-this.cx-o*.14-.06,-.95,.62),ty=look==='y'||look==='h'?cl(yw,-.6,.6)*.85:.30*Math.sin(b*Math.PI*.0625);
  this.hx=Q(this.hx,tx,drop?6:1.8,dt);this.hy=Q(this.hy,ty,drop?5:1.6,dt);const sh=ro*.05*Math.sin(c.t*31);
  hd.rotation.set(this.hx+(W?.22:.12)*dn*amp-ro*(W?.34:.2),this.hy+sh,-.12*sway*amp+(c.sec==='break'?.08*Math.sin(b*.2):0),'YXZ');
  r.updateMatrix();ch.updateMatrix();const cm=new T.Matrix4().multiplyMatrices(r.matrix,ch.matrix),inv=cm.clone().invert(),ctx={g:c.g||0,sl:c.sl||0,A:this.A,no:this.nose?this.nose.clone().sub(at).divideScalar(S):V(0,2,.8),b:c.mv?c.k*4:b,e,st:c.st,you,br,sway:sway*amp,dn:dn*amp};
  for(const[a,k]of[[this.L,ml],[this.R,mr]]){const sp=a.up.position.clone().applyMatrix4(cm);ctx.sh=sp;const q=POSE[k](a.e,ctx),t=V(sp.x+q.p[0]*this.A,sp.y+q.p[1]*this.A,0);
   if(q.p[2]==='glass'){const wx=at.x+t.x*S,wy=at.y+t.y*S;t.z=(WALL(wx,wy)-at.z)/S-.16+(q.p[3]||0)}else t.z=sp.z+q.p[2]*this.A;
   const f=1-Math.exp(-dt*q.k);a.p.lerp(t,f);a.d.lerp(_x.set(...q.d).normalize(),f).normalize();a.n.lerp(_y.set(...q.n).normalize(),f).normalize();a.c=Q(a.c,q.c,8,dt);a.w.lerp(_z.set(...q.w),f);a.solve(inv)}
  /* face */
  this.bl-=dt;if(this.bl<-.16)this.bl=2.5+Math.random()*5;const asleep=1-ss(.72,.9,this.rise),sq=W?.30:.24,wide=Math.max(ro,drop?.4:0);this.lid+=(Math.max(asleep,this.bl<0&&!drop?1:sq*(1-wide)-.1*wide)-this.lid)*Math.min(1,dt*(asleep>.5?4:16));
  hd.updateWorldMatrix(true,false);const le=eye.clone().applyMatrix4(hd.matrixWorld.clone().invert());for(const k of['L','R']){const ey=B['eye'+k],ld=B['lid'+k];if(!ey)continue;const d=le.clone().sub(ey.position),on=look==='y';ey.rotation.x=Q(ey.rotation.x,on?cl(Math.atan2(-d.y,d.z),-.35,.4):look==='u'?-.2:.2,10,dt);ey.rotation.y=Q(ey.rotation.y,on?cl(Math.atan2(d.x,d.z),-.4,.4):.2*Math.sin(b*.3),10,dt);if(ld)ld.rotation.x=this.lid*1.65-(1-this.lid)*.55}
  const fury=W?Math.max(ro,c.sec==='build'?.7:drop?.6:.25):0;for(const[k,s]of[['browL',1],['browR',-1]])if(B[k]){B[k].position.y=B[k].userData.p0.y+.05*ro-.02*fury;B[k].rotation.z=s*.42*fury}
  const say=ro*(this.look.gape||1)+(c.sec==='build'&&W?.18+.1*Math.sin(b*6):0)+.015+.015*br+(c.gape||0)*(this.look.gape||1);this.jaw+=(say-this.jaw)*Math.min(1,dt*18);if(B.jaw)B.jaw.rotation.x=this.jaw;
  /* where things come out of */const hr=this.hr||(this.hr=(()=>{const q=n=>{const b=this.m.bones.find(b=>b[0]===n);return V(b[2],b[3],b[4])};return q('head')})()),put=(o,p)=>(o||V()).set(...p).sub(hr).applyMatrix4(hd.matrixWorld),lk=this.look;this.mouth=put(this.mouth,[0,lk.mouth[0]-.05-.10*Math.min(1.4,this.jaw),lk.mouth[1]]);this.nose=put(this.nose,[0,lk.nose[0],lk.nose[1]]);for(const k of['L','R']){B['hand'+k].updateWorldMatrix(true,false);this['e'+k]=B['eye'+k]?(this['e'+k]||V()).setFromMatrixPosition(B['eye'+k].matrixWorld):this.nose;this['h'+k]=(this['h'+k]||V()).setFromMatrixPosition(B['hand'+k].matrixWorld)}
  if(B.pouch){this.pk=Q(this.pk,1+(c.cheek||0)+.5*Math.max(ro,kick*.5*e)+.05*br,14,dt);B.pouch.scale.setScalar(this.pk)}
  const acc=cl((dn*amp-this.prev)/Math.max(dt,.008),-6,6);this.prev=dn*amp;for(const k in this.sw){const s=this.sw[k],g=DANGLE[k][1];s.v+=(-s.x*70-s.v*5+acc*4.2*g-o*9*g+Math.sin(c.t*1.3)*1.2*g)*dt;s.x+=s.v*dt;s.w+=(-s.z*50-s.w*4+(sway*amp*24+Math.sin(c.t*.8)*2)*g)*dt;s.z+=s.w*dt;const sd=k==='earL'?1:k==='earR'?-1:0;B[k].rotation.x=cl(s.x,-.7,.7);B[k].rotation.z=cl(s.z,-.5,.5)+sd*cl(Math.abs(s.x)*.6,0,.5)}
 }
}
