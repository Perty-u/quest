// Recipes for the six giants, the console and the floating props. Baked to giants/*.js by bake.mjs.
// Everyone faces +z, waist at y=0, about 3 units tall. Hand rests at the end of a loose A-pose.
import * as T from 'three';
import {Sculpt,Kit,mix3,rgb,paint,vnoise} from '../sculpt.js';
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),cl=(x,a,b)=>x<a?a:x>b?b:x,ss=(a,b,x)=>{x=cl((x-a)/(b-a),0,1);return x*x*(3-2*x)};
const GUM=0x8a1f35,DEEP=0x2a0510,TONGUE=0xff6d85,IVORY=0xfff3dc,GOLD=0xffb52e,INK=0x15121c;
const throat=(z0,z1)=>(x,y,z)=>mix3(rgb(DEEP),rgb(GUM),ss(z0,z1,z));
export const JOINT={sh:[.98,1.22,0],el:[1.56,.72,.28],wr:[1.88,.2,.86]};
/* both arms and hands. o: j joints, up/fore/hand colours, radii, fingers */
function arms(s,o){const J=o.j||JOINT,A=V(...J.sh),B=V(...J.el),C=V(...J.wr),d=C.clone().sub(B).normalize(),side=V(1,0,0).addScaledVector(d,-d.x).normalize(),n=d.clone().cross(side).normalize();/* n points out of the back of the hand */
 if(n.y<0)n.negate();const q=o.hs||1,K=o.k||1,r=o.r||[.3,.24,.2],nf=o.fingers||4,w=o.w||.3,L=o.L||.34,fr=o.fr||.095;const at=(a,b,c)=>C.clone().addScaledVector(d,a*q).addScaledVector(side,b).addScaledVector(n,c).toArray();
 s.both(()=>{s.bone('arm$','chest',...J.sh);s.ball(o.up,...J.sh,r[0]*1.18,r[0]*1.12,r[0]*1.15,{k:.2*K,kb:.4*K});s.cap(o.up,...J.sh,...J.el,r[0],r[1],{k:.2*K,kb:.36*K});
  s.bone('fore$','arm$',...J.el);s.cap(o.fore||o.up,...J.el,...at(-.06,0,0),r[1],r[2],{k:.12*K,kb:.3*K});if(o.cuff)s.cap(o.cuff,...at(-.2,0,0),...at(-.08,0,0),r[2]*1.32,r[2]*1.36,{k:.02});
  s.bone('hand$','fore$',...J.wr);const H=o.hand||o.up;s.cap(H,...at(.12,-w*.32,0),...at(.12,w*.32,0),r[2]*1.0,r[2]*1.0,{k:.1*K,kb:.14*K});s.cap(H,...at(.26,-w*.36,0),...at(.26,w*.36,0),r[2]*.86,r[2]*.86,{k:.08*K,kb:.08*K});
  s.cap(H,...at(.1,-w*.55,-.02),...at(.3,-w*1.05,-.06),fr*1.15,fr*1.0,{k:.06*K,kb:.06*K});s.cap(o.tip||H,...at(.3,-w*1.05,-.06),...at(.42,-w*1.08,-.09),fr*1.0,fr*.85,{k:.02,kb:.06});
  s.bone('fing$','hand$',...at(.33,0,0));for(let i=0;i<nf;i++){const u=nf>1?(i/(nf-1)-.5)*2:0,l=L*(1-.18*Math.abs(u-.1)**1.5);const a=at(.3,u*w*.62,0),b=at(.3+l*.55/q,u*w*.84,.03),c=at(.3+l/q,u*w*.98,-.03);
   s.cap(H,...a,...b,fr*1.05,fr,{k:.045*K,kb:.06*K});s.cap(o.tip||H,...b,...c,fr,fr*.88,{k:.02,kb:.05});if(o.nail){const m=at(.3+l*1.02/q,u*w*1.0,.06);s.ball(o.nail,...m,fr*.6,fr*.5,fr*.72,{k:.012})}}})}

/* a lit eye: dark ball, burning iris, slit or no pupil. Same bones as the friendly one */
function lampEye(s,x,y,z,r,o){const e=s.sx,k=s.kit;s.bone('eye$',o.bone||'head',x,y,z);const b=s.cur;s.bone('lid$',o.bone||'head',x,y,z);const l=s.cur,at=[x*e,y,z],q=new T.Quaternion().setFromEuler(new T.Euler(o.pitch||0,(o.yaw||0)*e,0));
 const cap=(R,ang,c,gl,sc=[1,1,1])=>{const g=new T.SphereGeometry(R,22,8,0,Math.PI*2,0,ang);g.rotateX(Math.PI/2);k.add(g,c,{m:new T.Matrix4().compose(V(...at),q,V(...sc)),bone:b,gloss:.8,glow:gl})};
 cap(r,Math.PI,o.ball||0x160507,o.ballGlow||0);cap(r*1.015,o.size||.8,o.iris,1);cap(r*1.03,(o.size||.8)*.45,o.core||0xfff2c0,1);if(o.slit)cap(r*1.045,.42,0x050203,0,[.3,1.25,1]);
 k.add(new T.SphereGeometry(r*1.1,22,9,0,Math.PI*2,0,Math.PI/2),o.lid||0x222222,{at,bone:l,rot:[0,(o.yaw||0)*e,0]});return s}
/* a crooked row of teeth along an arc. up: +1 grow up (lower jaw), -1 hang down */
function teeth(s,bone,o){const k=s.kit;k.bone=s.names[bone];const n=o.n;for(let i=0;i<n;i++){const u=n>1?i/(n-1)*2-1:0,a=u*o.a,x=Math.sin(a)*o.w,z=o.z+Math.cos(a)*o.d-o.d,j=((i*7919)%13)/13,big=o.fang&&o.fang.includes(i)?o.fk||1.7:1,h=o.h*(.75+.5*j)*big,r=o.r*(.9+.3*((i*31)%7)/7);const y=o.y+(o.arc||0)*u*u;
 if(o.flat)k.add(new T.SphereGeometry(1,9,7),j>.8?0xe0c890:0xf3e6c4,{at:[x,y+o.up*h*.4,z],s:[r*1.05,h*.62,r*.75],rot:[0,a,(j-.5)*.25],gloss:.7});else k.add(new T.ConeGeometry(r,h*1.5,8),0xf3e6c4,{at:[x,y+o.up*h*.6,z],rot:[o.up<0?Math.PI:0,0,(j-.5)*.3*o.up],gloss:.7})}}
/* over-ear cans on the head bone: centre height y, half width x, radius r */
function cans(s,o){const k=s.kit;k.bone=s.names[o.bone||'head'];const{x,y,z,r,c,c2,top}=o;const pts=[];for(let i=0;i<=16;i++){const a=Math.PI*i/16;pts.push([Math.cos(a)*x,y+Math.sin(a)*top,z-Math.sin(a)*(o.back||0)])}
 k.tube(c,pts,r*.17,{seg:40,n:10,gloss:.5});const p2=pts.slice(3,14);k.tube(c2,p2,r*.25,{seg:30,n:10});
 for(const e of[1,-1]){const m=[x*e,y-r*.1,z];k.cyl(c2,m[0]-.02*e,m[1],m[2],r*1.02,r*1.02,r*.35,{rot:[0,0,Math.PI/2],n:28});k.cyl(c,m[0]+r*.28*e,m[1],m[2],r*.92,r*1.0,r*.36,{rot:[0,0,e*-Math.PI/2],n:28,gloss:.5});k.cyl(o.glow||0xffffff,m[0]+r*.47*e,m[1],m[2],r*.5,r*.5,r*.05,{rot:[0,0,Math.PI/2],n:24,glow:1});k.cyl(c,m[0]+r*.5*e,m[1],m[2],r*.36,r*.36,r*.05,{rot:[0,0,Math.PI/2],n:24})}}
const mouthCut=(s,y,z,w,h,d,o={})=>s.cut(throat(z-.3,z+.08),0,y,z,w,h,d,o);

export const CAST={
 /* ---- Vesper: a porcelain colossus with light leaking out of the cracks ---- */
 vesper(){const s=new Sculpt({h:.024,k:.1,crisp:.012}),W=0xe9e6e0,S=0xbfc3cc,D=0x17181f,G=0xffb648;s.gloss=.55;
  const J={sh:[.64,1.5,-.02],el:[1.13,.95,.06],wr:[1.5,.44,.38]};
  /* hips and waist */s.bone('root',null,0,0,0).ball(W,0,-.12,0,.5,.34,.36,{k:.14}).cap(D,0,.05,-.02,0,.62,-.03,.3,.27,{k:.06});s.both(()=>s.ball(W,.33,-.08,.04,.22,.36,.28,{k:.14}).ball(W,.21,.42,.06,.115,.27,.16,{k:.05,r:[0,.3,-.22]}));for(const y of[.24,.37,.5])s.ball(W,0,y,.17,.105,.05,.12,{k:.02});
  /* breastplate, split down the middle */s.bone('chest','root',0,.6,0).ball(W,0,1.12,-.02,.5,.5,.33,{k:.05,kb:.3}).ball(W,0,1.42,-.06,.6,.24,.27,{k:.12});s.both(()=>s.ball(W,.23,1.32,.15,.27,.2,.17,{k:.08}).cap(W,.12,1.5,.16,.56,1.56,.02,.05,.06,{k:.05}));
  s.cut(D,0,1.02,.32,.17,.17,.16,{k:.02}).cut(D,0,.76,.33,.035,.22,.12,{k:.02}).cut(D,0,1.4,.33,.022,.2,.1,{k:.02});s.both(()=>s.cut(D,.3,.86,.3,.17,.018,.14,{k:.015,r:[0,.4,-.35]}).cut(D,.31,.98,.3,.16,.018,.14,{k:.015,r:[0,.4,-.25]}));
  /* neck */s.bone('head','chest',0,1.72,-.02).cap(D,0,1.56,-.05,0,1.95,-.03,.13,.125,{k:.03,kb:.12});
  /* the face */s.ball(W,0,2.36,-.07,.27,.32,.33,{k:.02,kb:.08}).ball(W,0,2.18,.07,.2,.25,.19,{k:.12});s.both(()=>s.ball(W,.13,2.19,.15,.085,.065,.075,{k:.08}).cap(W,.05,2.345,.245,.18,2.345,.18,.028,.03,{k:.05}));
  s.cap(W,0,2.33,.235,0,2.185,.315,.024,.038,{k:.045});s.both(()=>s.ball(W,.03,2.172,.285,.024,.02,.026,{k:.02}).cut(S,.1,2.275,.275,.066,.04,.05,{k:.045}));
  s.bone('jaw','head',0,2.16,.0).ball(W,0,1.965,.13,.125,.085,.12,{k:.10,kb:.07}).ball(W,0,2.058,.222,.062,.022,.04,{k:.03,kb:.02});s.on('head').ball(W,0,2.094,.232,.068,.018,.038,{k:.03,kb:.02}).cut(0x5a3a28,0,2.077,.262,.07,.004,.03,{k:.006});
  s.both(()=>lampEye(s,.1,2.272,.2,.062,{ball:0x2a1204,iris:0xffc860,core:0xfff6d8,size:.9,lid:W,yaw:.12}));
  s.both(()=>s.bone('brow$','head',.1,2.345,.22));
  arms(s,{j:J,up:W,fore:W,hand:W,tip:S,cuff:G,r:[.155,.12,.085],hs:.62,k:.5,fingers:4,w:.155,L:.27,fr:.034});
  s.both(()=>{const e=s.sx,k=s.kit;s.on('fore$');s.ball(D,...J.el,.13,.13,.13,{k:.01});k.bone=s.cur;k.ball(G,J.el[0]*e,J.el[1],J.el[2],.137,{gloss:1,m:undefined});s.on('arm$').ball(W,.67,1.55,-.02,.21,.17,.2,{k:.03});});
  const k=s.kit;k.bone=s.names.head;/* sunburst crown */for(let i=0;i<17;i++){const a=(i/16-.5)*3.5,l=.34+.2*(i%2)+.16*Math.cos(a),x=Math.sin(a),y=Math.cos(a),r0=.35;k.add(new T.ConeGeometry(.034,l,5),i%2?0xe9e6e0:G,{at:[x*(r0+l/2),2.36+y*(r0+l/2),-.16],rot:[0,0,-a],s:[1,1,.45],gloss:1})}
  k.add(new T.TorusGeometry(.36,.026,8,56,Math.PI*1.25),G,{at:[0,2.36,-.15],rot:[0,0,-Math.PI*.125],gloss:1});for(let i=0;i<5;i++)k.add(new T.TorusGeometry(.135,.011,6,30),G,{at:[0,1.62+i*.065,-.045],rot:[Math.PI/2,0,0],gloss:1});
  /* the heart */k.bone=s.names.chest;k.ball(0xffd27a,0,1.02,.2,.085,{glow:1});for(const[R,q]of[[.13,.0],[.165,.5]])k.add(new T.TorusGeometry(R,.012,6,34),G,{at:[0,1.02,.235],rot:[q*.3,q*.4,0],gloss:1});for(const e of[1,-1])k.tube(0xffb648,[[.03*e,.86,.26],[.02*e,.7,.25],[.05*e,.5,.23],[.12*e,.25,.27],[.2*e,-.1,.33]],.012,{seg:20,n:5,glow:1});
  return{s,j:J,face:[0,2.2,.3],marble:1}},

 /* ---- Hex: a black machine hung on cables ---- */
 hex(){const s=new Sculpt({h:.028,k:.03,crisp:.012}),K=0x1b1e27,M=0x474c5c,L=0x8b93a6,R=0xff3a1a;s.gloss=.9;
  const J={sh:[.78,1.5,-.04],el:[1.34,.88,.08],wr:[1.72,.28,.52]};
  s.bone('root',null,0,0,0).cap(K,-.34,-.05,0,.34,-.05,0,.24,.24,{k:.05}).ball(M,0,-.02,.1,.26,.2,.24,{k:.03});for(let i=0;i<6;i++)s.ball(i%2?K:M,0,.18+i*.1,-.06,.16-.005*i,.062,.17,{k:.01});s.both(()=>s.cap(L,.2,.02,.05,.13,.7,.0,.035,.03,{k:.01}));
  s.bone('chest','root',0,.62,0).cap(K,0,.75,-.22,0,1.6,-.2,.15,.13,{kb:.2}).cap(M,-.62,1.55,-.06,.62,1.55,-.06,.15,.15,{k:.05}).ball(K,0,1.5,.05,.3,.17,.24,{k:.05});s.both(()=>s.ball(K,.78,1.56,-.04,.29,.23,.27,{k:.02}).ball(M,.8,1.64,-.02,.22,.17,.2,{k:.01}).cap(L,.3,1.42,.2,.64,1.6,.1,.035,.04,{k:.01}));
  s.bone('head','chest',0,1.78,0).cap(M,0,1.6,-.1,0,1.98,.0,.085,.09,{kb:.1}).ball(K,0,2.3,-.1,.27,.3,.4,{k:.05}).ball(M,0,2.38,.1,.235,.17,.24,{k:.03}).cap(K,0,2.5,.2,0,2.5,-.5,.05,.04,{k:.02});s.both(()=>s.cap(L,.2,2.42,.22,.3,2.2,-.3,.04,.05,{k:.015}).cap(K,.16,2.22,.24,.2,2.1,.02,.06,.07,{k:.03}).cut(0x050507,.2,2.27,.2,.07,.03,.1,{k:.01}));
  s.cut(0x050507,0,2.29,.35,.135,.135,.12,{k:.015});
  /* split mandible */s.bone('jaw','head',0,2.12,-.05);s.both(()=>s.cap(M,.18,2.1,.0,.1,1.94,.3,.055,.045,{k:.02,kb:.03}).ball(K,.07,1.94,.31,.07,.05,.06,{k:.02}));teeth(s,'jaw',{n:6,a:.8,w:.11,d:.06,z:.36,y:1.97,h:.075,r:.018,up:1});teeth(s,'head',{n:7,a:.9,w:.14,d:.08,z:.36,y:2.14,h:.08,r:.019,up:-1});
  s.both(()=>{s.bone('eye$','head',.0001,2.29,.3)});s.both(()=>s.bone('brow$','head',.1,2.45,.3));
  arms(s,{j:J,up:K,fore:M,hand:K,tip:L,cuff:L,r:[.12,.13,.1],hs:.8,k:.4,fingers:4,w:.21,L:.38,fr:.036});
  const k=s.kit;s.both(()=>{const e=s.sx;k.bone=s.names['arm'+(e>0?'L':'R')];const a=V(J.sh[0]*e,J.sh[1],J.sh[2]),b=V(J.el[0]*e,J.el[1],J.el[2]),c=V(J.wr[0]*e,J.wr[1],J.wr[2]);for(const o of[[.12,.1],[.1,-.12]])k.rod(L,a.clone().add(V(0,o[0],o[1])).toArray(),b.clone().add(V(0,o[0]*.8,o[1])).toArray(),.034,.022,{gloss:1});k.ball(L,...b.toArray(),.15,{gloss:1});k.ball(R,b.x,b.y,b.z+.1,.07,{glow:1});k.bone=s.names['fore'+(e>0?'L':'R')];for(const o of[[.12,.06],[-.05,.14]])k.rod(L,b.clone().add(V(0,o[0],o[1])).toArray(),c.clone().add(V(0,o[0]*.7,o[1]*.7)).toArray(),.02,.034,{gloss:1})});
  /* lens */k.bone=s.names.eyeL;k.ball(0x2a0402,0,2.29,.3,[.12,.12,.09],{gloss:1});k.add(new T.TorusGeometry(.125,.02,8,34),L,{at:[0,2.29,.36],gloss:1});k.ball(R,0,2.29,.355,[.07,.07,.05],{glow:1}).ball(0xffe0b0,0,2.29,.385,[.03,.03,.03],{glow:1});k.bone=s.names.head;for(const e of[1,-1])for(let i=0;i<3;i++)k.ball(R,e*(.17+i*.045),2.42-i*.05,.27-i*.07,.024,{mid:1,glow:1});for(let i=0;i<9;i++)k.rod(M,[0,2.5-.02*i,-.1-i*.05],[0,2.74-.05*i,-.3-i*.09],.03,.006,{n:5,gloss:1});
  /* ribs round a burning heart */k.bone=s.names.chest;for(let i=0;i<6;i++)for(const e of[1,-1]){const y=1.38-i*.115,w=.44-.03*Math.abs(i-1.5);k.tube(i%2?L:M,[[.05*e,y+.06,-.24],[w*.8*e,y+.05,-.17],[w*e,y-.02,.03],[w*.72*e,y-.08,.24],[.13*e,y-.11,.32]],.03,{seg:16,n:6,gloss:1})}k.ball(0xff5a20,0,1.1,.04,[.15,.19,.13],{glow:1}).ball(0xffd090,0,1.12,.1,[.08,.1,.08],{glow:1});for(let i=0;i<7;i++){const a=i/7*6.283;k.tube(K,[[Math.cos(a)*.12,1.1+Math.sin(a)*.15,.02],[Math.cos(a)*.24,1.12+Math.sin(a)*.28,.02],[Math.cos(a)*.2,1.2+Math.sin(a)*.4,-.18]],.022,{seg:10,n:5,gloss:.6})}
  /* cables up into the dark */const cb=(x,y,z,X,Z,r,c)=>k.tube(c,[[x,y,z],[x*1.25,y+.5,z-.25],[(x+X)/2,y+1.7,z-.5],[X,y+3.6,Z],[X*1.15,y+6.5,Z-.4]],r,{seg:26,n:7,gloss:.8});for(const e of[1,-1]){cb(.72*e,1.7,-.18,1.9*e,-1.1,.075,K);cb(.5*e,1.66,-.24,1.0*e,-1.5,.05,M);cb(.9*e,1.6,-.2,2.9*e,-.9,.045,K);cb(.22*e,1.6,-.3,.35*e,-1.7,.06,K)}k.bone=s.names.head;
  return{s,j:J,face:[0,2.25,.35]}},

 /* ---- a wide warty swamp toad with mushrooms on his shoulders ---- */
 toad(){const s=new Sculpt({h:.042,k:.18}),G=0x2f9c8f,D=0x1c6a70,B=0xffc27a,O=0xe8683c;
  const skin=(x,y,z)=>{const m=vnoise(x*2.6+5,y*2.6,z*2.6);const base=mix3(rgb(D),rgb(G),ss(.2,1.9,y));return paint(O,base,(m-.7)*.35)};
  const belly=(x,y,z)=>paint(B,G,.72-Math.hypot(x*.86,(y-.55)*.72)+(z<.2?-1:0));
  s.bone('root',null,0,0,0).ball(belly,0,.1,.0,1.2,.95,.95,{puff:1});s.bone('chest','root',0,.55,0).ball(skin,0,1.0,-.02,1.12,.75,.82,{kb:.5});
  s.bone('head','chest',0,1.45,.05).ball(skin,0,1.98,.12,1.2,.56,.9,{kb:.35}).ball(skin,0,2.12,.55,.78,.36,.6);
  s.bone('jaw','head',0,1.75,.0).ball((x,y,z)=>paint(B,G,.02+(1.72-y)*1),0,1.68,.22,1.13,.32,.86,{k:.05,kb:.09});
  s.on('head').cut(throat(.4,.95),0,1.835,.58,1.0,.075,.66,{k:.03});s.on('jaw').ball(TONGUE,0,1.72,.5,.5,.09,.46,{k:.02});
  s.bone('pouch','chest',0,1.42,.5).ball((x,y,z)=>mix3(rgb(0xffe0a0),rgb(0xff9a6a),ss(.5,1.1,z)*.7),0,1.28,.62,.6,.42,.4,{k:.12,kb:.16,puff:1});
  s.both(()=>{s.on('head').ball(skin,.62,2.42,.28,.38,.36,.36,{k:.14});s.cut(0x0c2a30,.17,2.3,1.12,.05,.035,.09,{k:.03})});
  s.both(()=>lampEye(s,.64,2.5,.4,.3,{iris:0xff9a1f,core:0xffe27a,ball:0x1c1206,lid:D,yaw:.3,size:.95,slit:1}));teeth(s,'head',{n:15,a:1.25,w:.88,d:.6,z:.9,y:1.87,h:.17,r:.055,up:-1,fang:[3,11],fk:1.9});teeth(s,'jaw',{n:14,a:1.2,w:.9,d:.6,z:.98,y:1.78,h:.15,r:.055,up:1,fang:[2,11],fk:1.8});
  s.on('chest');for(const[x,y,z,r]of[[-.6,1.5,.5,.09],[.75,1.45,.42,.12],[-.95,1.2,.35,.11],[.35,1.35,-.72,.14],[-.4,1.2,-.78,.12],[-.8,1.55,-.35,.13]])s.ball(O,x,y,z,r,r,r,{k:.06});
  s.on('head');for(const[x,y,z,r]of[[.2,2.5,.2,.09],[-.12,2.48,.55,.07],[-.3,2.52,-.1,.12],[1.02,2.1,.42,.1],[-1.0,2.18,.3,.12],[-1.05,1.98,.55,.07],[.95,2.25,-.2,.12],[.1,2.5,-.35,.1]])s.ball(O,x,y,z,r,r,r,{k:.05});
  arms(s,{up:skin,fore:skin,hand:G,tip:O,r:[.3,.23,.18],fingers:4,w:.36,L:.42,fr:.078});
  s.both(()=>s.kit);const k=s.kit;k.bone=s.names.chest;const chain=[];for(let i=0;i<=26;i++){const a=Math.PI*2*i/26;chain.push([Math.sin(a)*1.02,1.24-.34*Math.cos(a)*(Math.cos(a)>0?1:.35)+(Math.cos(a)>0?-.0:.12),Math.cos(a)*(Math.cos(a)>0?1.0:.8)])}
  for(let i=0;i<60;i++){const t=i/60*26,a=Math.floor(t),f=t-a,p=chain[a],q=chain[a+1]||chain[1];k.ball(GOLD,p[0]+(q[0]-p[0])*f,p[1]+(q[1]-p[1])*f,p[2]+(q[2]-p[2])*f,.052,{lo:1,gloss:1})}
  s.bone('charm','chest',0,.9,1.02);k.bone=s.cur;k.cyl(GOLD,0,.66,1.1,.24,.24,.07,{rot:[Math.PI/2-.08,0,0],n:28,gloss:1}).cyl(0xff4f8b,0,.66,1.14,.17,.17,.04,{rot:[Math.PI/2-.08,0,0],n:6,gloss:.4,glow:.5});
  const shroom=(b,x,y,z,h,r,c,rx,rz)=>{k.bone=s.names[b];const q=new T.Quaternion().setFromEuler(new T.Euler(rx,0,rz)),u=V(0,1,0).applyQuaternion(q),e=[x+u.x*h,y+u.y*h,z+u.z*h];k.rod(0xffeccb,[x,y,z],e,r*.34,r*.24);const m=new T.Matrix4().compose(V(...e),q,V(r,r*.62,r));k.add(new T.SphereGeometry(1,22,10,0,6.2832,0,1.62),c,{m,gloss:.3});k.add(new T.CylinderGeometry(.99,.3,.18,22,1),0xffd7b0,{m:m.clone().multiply(new T.Matrix4().makeTranslation(0,-.1,0))});
   for(const[a,t,p]of[[.5,.55,.17],[2.2,.7,.2],[3.9,.45,.15],[5.2,.95,.14],[1.3,1.1,.12]]){const w=V(Math.sin(t)*Math.cos(a),Math.cos(t),Math.sin(t)*Math.sin(a));k.add(new T.SphereGeometry(p,8,6),0xfff6e0,{m:m.clone().multiply(new T.Matrix4().makeTranslation(w.x*.98,w.y*.98,w.z*.98))})}};
  shroom('chest',-.95,1.62,-.12,.36,.34,0xff3d6e,-.1,.35);shroom('chest',-.68,1.72,-.3,.22,.2,0xff8a3d,-.2,.1);shroom('chest',1.0,1.58,-.2,.26,.26,0xb14dff,-.1,-.4);shroom('head',.12,2.5,-.2,.24,.25,0xff3d6e,-.15,-.12);
  return{s,j:JOINT,face:[0,2.1,.9]}},

 /* ---- grandmother yeti in curlers, specs and pearls ---- */
 yeti(){const s=new Sculpt({h:.042,k:.2}),W=0xdff1ff,S=0x8fb4e8,F=0x7a86d8,P=0xff5fa8;
  s.noise=(x,y,z)=>{const f=Math.max(0,1-Math.hypot(x*1.25,(y-2.02)*1.15)/.62)*(z>.3?1:0);return(1-Math.min(1,f*2.2))*.035*Math.sin(y*9+vnoise(x*3,y*3,z*3)*9)*(1-Math.min(1,Math.max(0,(z-.7)*0)))};
  const fur=(x,y,z)=>mix3(rgb(S),rgb(W),ss(-.3,1.6,y+vnoise(x*3,y*3,z*3)*.5));
  s.bone('root',null,0,0,0).ball(fur,0,.1,-.02,1.08,.95,.86,{puff:1});
  const knit=(x,y,z)=>{const st=Math.sin((y-.3*Math.abs(x))*13);return paint(0xffd23f,0xe8326e,st*.05)};
  s.bone('chest','root',0,.55,0).ball(knit,0,1.0,-.02,1.1,.72,.8,{kb:.5});
  s.bone('head','chest',0,1.5,.05).ball(fur,0,2.08,.08,.88,.8,.74,{kb:.3}).ball(fur,0,2.62,-.02,.5,.36,.46);s.both(()=>s.ball(fur,.62,1.74,.12,.36,.4,.36));
  s.ball(F,0,2.08,.44,.64,.56,.42,{k:.06}).ball(F,0,1.92,.68,.46,.27,.3,{k:.12}).ball(0x4a4ea8,0,2.06,.98,.15,.11,.11,{k:.05});
  s.both(()=>s.ball(0xff9ac0,.4,1.9,.78,.15,.12,.1,{k:.09}));
  s.bone('jaw','head',0,1.82,.4).ball(F,0,1.73,.6,.38,.17,.28,{k:.05,kb:.07}).ball(fur,0,1.58,.48,.42,.2,.28,{k:.08});
  s.on('head').cut(throat(.55,.95),0,1.815,.84,.4,.07,.34,{k:.03});s.both(()=>s.cut(throat(.55,.95),.3,1.85,.8,.09,.035,.2,{k:.03,r:[0,0,.5]}));s.on('jaw').ball(TONGUE,0,1.775,.72,.2,.05,.2,{k:.02});
  s.both(()=>lampEye(s,.25,2.24,.75,.165,{iris:0x6fe8ff,core:0xffffff,ball:0x07131c,lid:0x6a3f9a,yaw:.12,size:.62}));teeth(s,'head',{n:9,a:.9,w:.32,d:.2,z:.92,y:1.85,h:.1,r:.036,up:-1,fang:[1,7],fk:2.1});teeth(s,'jaw',{n:8,a:.9,w:.31,d:.2,z:.95,y:1.78,h:.085,r:.036,up:1});
  s.both(()=>{s.bone('brow$','head',.25,2.47,.82);s.cap(W,.1,2.46,.9,.42,2.5,.8,.055,.04,{k:.02})});
  arms(s,{up:knit,fore:knit,hand:F,cuff:0xffd23f,r:[.32,.27,.2],fingers:4,w:.32,L:.34,fr:.09,nail:P});
  const k=s.kit;k.bone=s.names.head;
  /* curlers */for(const[x,y,z,r]of[[0,2.98,.12,0],[0,2.86,.42,0],[-.36,2.86,.2,.35],[.36,2.86,.2,-.35],[-.34,2.9,-.12,.3],[.34,2.9,-.12,-.3],[0,2.98,-.2,0],[-.62,2.62,.12,.9],[.62,2.62,.12,-.9]]){k.cyl(P,x,y,z,.125,.125,.36,{rot:[0,0,Math.PI/2+r],n:16,hs:1});for(const e of[-.15,-.05,.05,.15]){const u=[Math.cos(r)*e,Math.sin(r)*e];k.cyl(0xffa6d0,x+u[0],y+u[1],z,.14,.14,.035,{rot:[0,0,Math.PI/2+r],n:16})}k.ball(W,x,y,z,[.15,.11,.11],{mid:1})}
  /* cat-eye glasses */for(const e of[1,-1]){const p=[];for(let i=0;i<22;i++){const a=i/22*Math.PI*2;let X=Math.cos(a)*.27,Y=Math.sin(a)*.215;if(X>0&&Y>0){X+=X*.32;Y+=X*.42}p.push([e*(.285+X),2.22+Y,.97-Math.abs(.285+X)*.22])}k.tube(0x20d6c7,p,.036,{closed:true,seg:60,n:8,gloss:.9});k.ball(0xffffff,e*.62,2.5,.82,.04,{mid:1,glow:.7});k.rod(0x20d6c7,[e*.6,2.35,.82],[e*.88,2.3,.1],.03)}
  k.tube(0x20d6c7,[[-.05,2.27,.985],[0,2.31,1.0],[.05,2.27,.985]],.032,{seg:10});
  k.bone=s.names.chest;for(let i=0;i<30;i++){const a=i/30*Math.PI*2,c=Math.cos(a);k.ball(0xfff7ee,Math.sin(a)*.78,1.45-.2*Math.max(0,c),c*(c>0?.86:.6)+.02,.072,{mid:1,gloss:1})}
  for(const y of[1.05,.78])k.cyl(0x20d6c7,0,y,.86+.02*(1-y),.075,.075,.05,{rot:[Math.PI/2,0,0],n:18,gloss:.6});
  return{s,j:JOINT,face:[0,2.1,.9],fur:{n:2600,l:.2,r:.05,g:.8,mask:(x,y,z,c)=>Math.abs(x)<1.4&&c[2]>c[0]*1.02&&c[0]>.24&&!(z>.35&&Math.hypot(x,(y-2.05)*1.05)<.66)}}},

 /* ---- a very large curly dog ---- */
 doodle(){const s=new Sculpt({h:.042,k:.18}),A=0xe9b173,L=0xffdca8,D=0xb9743c;
  const nose=(x,y,z)=>Math.hypot(x*1.1,y-2.16,(z-1.4))<.3;
  s.noise=(x,y,z)=>nose(x,y,z)||(y<1.92&&y>1.6&&z>.5&&Math.abs(x)<.3)?0:(Math.sin(x*15+Math.sin(y*11)*1.4)*Math.sin(y*15+Math.sin(z*11)*1.4)*Math.sin(z*15+Math.sin(x*11)*1.4))*.05;
  const coat=(x,y,z)=>mix3(rgb(D),mix3(rgb(A),rgb(L),ss(.35,.7,vnoise(x*2+9,y*2,z*2))),ss(-.4,.9,y));
  s.bone('root',null,0,0,0).ball(coat,0,.1,0,1.0,.95,.82,{puff:1});s.bone('chest','root',0,.55,0).ball(coat,0,1.02,0,1.06,.74,.8,{kb:.5}).ball(L,0,1.05,.42,.62,.52,.48,{k:.1});
  s.bone('head','chest',0,1.5,.05).ball(coat,0,2.22,.1,.74,.66,.66,{kb:.3}).ball(coat,0,2.68,.08,.5,.34,.44,{k:.16}).ball(L,0,2.04,.78,.4,.3,.52,{k:.12});s.both(()=>s.ball(L,.2,1.96,1.06,.26,.22,.3,{k:.06}));
  s.ball(0x1d1620,0,2.2,1.33,.18,.135,.13,{k:.03});
  s.bone('jaw','head',0,1.9,.45).ball(L,0,1.75,.78,.35,.13,.44,{k:.05,kb:.07}).ball(coat,0,1.62,.72,.24,.16,.3,{k:.08});
  s.on('head').cut(throat(.7,1.2),0,1.845,.95,.4,.06,.46,{k:.03});s.both(()=>s.cut(throat(.7,1.2),.37,1.89,.9,.1,.045,.3,{k:.03,r:[0,0,.5]}));s.bone('tongue','jaw',0,1.8,1.0).ball(TONGUE,.03,1.8,1.05,.17,.05,.24,{k:.02}).ball(TONGUE,.07,1.7,1.25,.15,.15,.06,{k:.06,r:[-.25,0,.08]});
  s.both(()=>{s.bone('ear$','head',.6,2.5,.05);s.ball(D,.78,2.36,.08,.22,.3,.24,{k:.1,kb:.12}).cap(D,.84,2.3,.1,1.0,1.74,.16,.22,.27,{k:.08,kb:.08})});
  s.both(()=>s.eye(.27,2.37,.72,.165,{iris:0xffa52e,lid:D,yaw:.16,lidPitch:-.3}));teeth(s,'head',{n:11,a:1.3,w:.33,d:.44,z:1.2,y:1.885,h:.07,r:.03,up:-1,fang:[2,8],fk:2});teeth(s,'jaw',{n:10,a:1.25,w:.29,d:.38,z:1.12,y:1.82,h:.065,r:.03,up:1,fang:[2,7],fk:2});
  s.both(()=>{s.bone('brow$','head',.26,2.56,.72);s.ball(L,.26,2.57,.76,.17,.08,.1,{k:.03})});
  arms(s,{up:coat,fore:coat,hand:L,tip:L,r:[.32,.27,.23],fingers:4,w:.3,L:.2,fr:.12});
  const k=s.kit;k.bone=s.names.chest;const p=[];for(let i=0;i<24;i++){const a=i/24*Math.PI*2;p.push([Math.sin(a)*.74,1.55-.1*Math.cos(a),Math.cos(a)*.72+.04])}k.tube(0xe0283f,p,.085,{closed:true,seg:60,n:10});for(let i=0;i<16;i++){const a=(i+.5)/16*Math.PI*2;k.ball(GOLD,Math.sin(a)*.825,1.55-.1*Math.cos(a),Math.cos(a)*.8+.04,.04,{lo:1,gloss:1})}
  s.bone('charm','chest',0,1.4,.88);k.bone=s.cur;k.cyl(GOLD,0,1.2,.95,.2,.2,.05,{rot:[Math.PI/2-.1,0,0],n:26,gloss:1}).cyl(0xfff2c2,0,1.2,.98,.13,.13,.03,{rot:[Math.PI/2-.1,0,0],n:26,glow:.4});
  return{s,j:JOINT,face:[0,2.15,1.1],fur:{n:1050,curl:1,l:.11,r:.105,g:.3,mask:(x,y,z,c)=>!nose(x,y,z)&&c[0]>.3&&c[2]<c[0]*.75&&c[1]>c[0]*.35&&!(y>1.55&&y<2.32&&z>.62&&Math.abs(x)<.52)&&Math.hypot(Math.abs(x)-.27,y-2.36,z-.68)>.27&&Math.abs(x)<1.78}}},

 /* ---- a walrus skipper ---- */
 walrus(){const s=new Sculpt({h:.042,k:.2}),B=0x9a6a5c,L=0xd09a80,D=0x6a4350;
  const skin=(x,y,z)=>mix3(rgb(D),rgb(B),ss(-.1,1.8,y+.3*vnoise(x*3,y*3,z*3)));
  const tee=(x,y,z)=>paint(0x1f3f9e,0xfff6e6,Math.sin(y*17)/17);
  s.bone('root',null,0,0,0).ball(tee,0,.08,.02,1.28,1.0,1.0,{puff:1});s.bone('chest','root',0,.55,0).ball(tee,0,1.0,-.02,1.14,.78,.86,{kb:.5}).ball(skin,0,1.58,.02,.82,.34,.7,{k:.08});
  s.bone('head','chest',0,1.55,.05).ball(skin,0,2.12,.06,.88,.78,.8,{kb:.3});s.both(()=>s.ball(L,.27,1.96,.82,.35,.27,.3,{k:.07}));s.ball(0x2c1c2a,0,2.2,1.02,.16,.1,.09,{k:.04});
  s.bone('jaw','head',0,1.78,.3).ball(L,0,1.66,.6,.42,.18,.34,{k:.05,kb:.08});s.on('head').cut(throat(.5,.95),0,1.77,.84,.4,.07,.38,{k:.03});s.both(()=>s.cut(throat(.5,.95),.33,1.81,.78,.1,.04,.2,{k:.03,r:[0,0,.5]}));s.on('jaw').ball(TONGUE,0,1.73,.68,.22,.06,.22,{k:.02});
  s.both(()=>s.on('head').cap(IVORY,.27,1.82,.98,.36,1.0,1.2,.105,.035,{k:.02}));
  s.both(()=>lampEye(s,.36,2.36,.68,.155,{iris:0x5ce6ff,core:0xffffff,ball:0x06121a,lid:D,yaw:.28,size:.62}));teeth(s,'head',{n:7,a:.8,w:.3,d:.2,z:1.06,y:1.8,h:.09,r:.042,up:-1,flat:1});teeth(s,'jaw',{n:8,a:.9,w:.32,d:.22,z:.95,y:1.74,h:.1,r:.042,up:1,flat:1});
  s.both(()=>{s.bone('brow$','head',.36,2.57,.72);s.cap(0xf6efe4,.2,2.62,.8,.58,2.57,.64,.075,.05,{k:.03})});
  arms(s,{up:tee,fore:skin,hand:skin,tip:D,r:[.34,.27,.24],fingers:4,w:.38,L:.3,fr:.12});
  const k=s.kit;k.bone=s.names.head;
  /* whiskers */for(const e of[1,-1])for(let i=0;i<9;i++){const a=i/8,x=e*(.2+.34*(i%3)/2),y=2.06-.09*Math.floor(i/3),z=1.1-.22*(i%3)/2;k.tube(0xfff3e2,[[x,y,z],[x+e*.22,y-.02-.05*a,z+.12],[x+e*(.42+.1*(i%2)),y-.14-.1*a,z+.1]],.013,{seg:8,n:5})}
  k.cyl(GOLD,-.33,1.14,1.165,.07,.052,.22,{rot:[.24,0,.11],n:16,gloss:1});
  /* skipper cap */k.cyl(0x18244e,0,2.86,.0,.62,.66,.2,{rot:[-.1,0,.06],n:34}).cyl(GOLD,0,2.8,.008,.672,.675,.055,{rot:[-.1,0,.06],n:34,gloss:1}).cyl(0xfffaf0,-.01,3.06,-.03,.84,.62,.24,{rot:[-.1,0,.06],n:34}).ball(0xfffaf0,-.02,3.17,-.04,[.84,.14,.84],{rot:[-.1,0,.06]});
  k.add(new T.CylinderGeometry(.68,.8,.05,26,1,false,-1.05,2.1),0x0d1226,{at:[0,2.76,.1],rot:[.18,0,.02],gloss:1});
  const anchor=(x,y,z,q)=>{k.rod(GOLD,[x,y-.12*q,z],[x,y+.1*q,z],.022*q);k.rod(GOLD,[x-.07*q,y+.06*q,z],[x+.07*q,y+.06*q,z],.018*q);k.tube(GOLD,[[x-.11*q,y-.04*q,z],[x-.07*q,y-.12*q,z],[x,y-.145*q,z],[x+.07*q,y-.12*q,z],[x+.11*q,y-.04*q,z]],.02*q,{seg:14,n:6,gloss:1})};anchor(0,2.97,.68,1.3);
  k.bone=s.names.chest;k.tube(0xe0283f,[[-.8,1.6,.1],[-.5,1.42,.7],[0,1.3,.9],[.5,1.42,.7],[.8,1.6,.1],[.4,1.62,-.6],[-.4,1.62,-.6]],.1,{closed:true,seg:60,n:10});s.bone('charm','chest',0,1.3,.95);k.bone=s.cur;k.ball(0xe0283f,0,1.26,.98,.12).add(new T.ConeGeometry(.15,.42,10),0xe0283f,{at:[-.12,1.02,1.04],rot:[-.1,0,-.35]}).add(new T.ConeGeometry(.15,.42,10),0xc71f36,{at:[.13,1.03,1.03],rot:[-.1,0,.4]});
  return{s,j:JOINT,face:[0,2.05,1]}},

 /* ---- a garden gnome who takes it seriously ---- */
 gnome(){const s=new Sculpt({h:.042,k:.18}),F=0xf2a98a,FD=0xe07c68,W=0xf7f2ff,C=0x4b2fa8,H=0xff5a1f;
  s.noise=(x,y,z)=>{const b=(z>.35&&y<1.95&&y>.3&&Math.abs(x)<.9)?ss(1.95,1.6,y):0;return b*.03*Math.sin(x*22+Math.sin(y*5)*2.2)};
  const coat=(x,y,z)=>paint(C,mix3(rgb(C),rgb(0x7a4fe0),.6),Math.sin(y*1.3+x*.2)*.1+.2);
  s.bone('root',null,0,0,0).ball(coat,0,.08,0,1.12,.96,.94,{puff:1});s.bone('chest','root',0,.55,0).ball(coat,0,1.02,-.04,1.08,.72,.78,{kb:.5});
  s.bone('head','chest',0,1.5,.05).ball(F,0,2.1,.06,.78,.66,.68,{kb:.3});s.both(()=>s.ball(F,.8,2.08,.02,.18,.24,.12,{k:.08}).ball(FD,.4,1.98,.6,.2,.16,.14,{k:.12}));s.ball(FD,0,2.06,.84,.24,.21,.24,{k:.06});
  s.bone('jaw','head',0,1.85,.25).ball(FD,0,1.62,.44,.5,.13,.36,{k:.04,kb:.08});s.on('head').cut(throat(.35,.8),0,1.74,.62,.5,.10,.42,{k:.03});s.both(()=>s.cut(throat(.35,.8),.46,1.82,.5,.12,.07,.3,{k:.03,r:[0,0,.6]}));teeth(s,'head',{n:11,a:1.2,w:.46,d:.34,z:.8,y:1.8,arc:.07,h:.14,r:.052,up:-1,flat:1});teeth(s,'jaw',{n:10,a:1.15,w:.44,d:.32,z:.78,y:1.68,arc:.07,h:.14,r:.054,up:1,flat:1});
  s.bone('beard','jaw',0,1.65,.5).ball(W,0,1.32,.46,.66,.26,.36,{k:.1,kb:.14}).ball(W,0,1.12,.72,.5,.38,.28,{k:.14}).cap(W,0,1.0,.82,.05,.45,1.02,.36,.1,{k:.14});s.both(()=>s.cap(W,.55,1.95,.36,.5,1.55,.46,.18,.22,{k:.1}));
  s.on('head');s.both(()=>s.cap(W,.08,1.93,.84,.5,1.97,.7,.075,.06,{k:.03}).cap(W,.5,1.97,.7,.8,2.14,.6,.06,.025,{k:.04}));
  s.both(()=>lampEye(s,.27,2.28,.6,.15,{iris:0xff2a12,core:0xffc060,ball:0x1a0404,lid:FD,yaw:.14,size:.62}));
  s.both(()=>{s.bone('brow$','head',.27,2.44,.66);s.cap(W,.1,2.41,.78,.5,2.52,.6,.09,.055,{k:.03})});
  const hat=(x,y,z)=>paint(0xffd23f,H,Math.sin(y*7.5+Math.atan2(x,z)*1)*.12-.06);
  s.on('head').cap(0xffe9c8,-.01,2.62,.02,.01,2.62,.02,.0,.0);s.ball(hat,0,2.72,0,.78,.34,.74,{k:.06});s.bone('hat1','head',0,2.85,-.02).cap(hat,0,2.8,0,.06,3.35,-.1,.62,.36,{k:.1,kb:.3});s.bone('hat2','hat1',.06,3.35,-.1).cap(hat,.06,3.35,-.1,.42,3.85,-.12,.36,.16,{k:.1,kb:.25});s.bone('hat3','hat2',.42,3.85,-.12).cap(hat,.42,3.85,-.12,.9,3.82,.02,.16,.06,{k:.08,kb:.12}).ball(0xfff2c2,.98,3.78,.05,.17,.17,.17,{k:.02});
  arms(s,{up:coat,fore:coat,hand:F,cuff:0xffd23f,r:[.31,.27,.2],fingers:4,w:.3,L:.32,fr:.092});
  const k=s.kit;k.bone=s.names.head;const p=[];for(let i=0;i<30;i++){const a=i/30*Math.PI*2;p.push([Math.sin(a)*.8,2.55-.03*Math.cos(a),Math.cos(a)*.76])}k.tube(0xfff2c2,p,.09,{closed:true,seg:60,n:10});
  k.bone=s.names.root;const q=[];for(let i=0;i<30;i++){const a=i/30*Math.PI*2;q.push([Math.sin(a)*1.13,.18,Math.cos(a)*.95])}k.tube(0x2c1c2a,q,.12,{closed:true,seg:60,n:8});k.box(GOLD,0,.18,1.02,.42,.34,.1,{gloss:1}).box(0x2c1c2a,0,.18,1.075,.26,.18,.02);
  k.bone=s.names.head;for(const[a,y,c]of[[.55,2.78,0xff4f8b],[.9,2.72,0xffffff],[.2,2.75,0x5ac8ff]]){const x=Math.sin(a)*.8,z=Math.cos(a)*.78;for(let i=0;i<6;i++){const t=i/6*6.283;k.ball(c,x+Math.cos(t)*.075*Math.cos(a),y+Math.sin(t)*.075,z-Math.cos(t)*.075*Math.sin(a),.052,{lo:1})}k.ball(0xffd23f,x*1.04,y,z*1.04,.045,{lo:1,glow:.3})}
  return{s,j:JOINT,face:[0,2.1,.8]}},

};
export const PROPS={};
