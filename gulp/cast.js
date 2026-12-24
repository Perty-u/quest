// The cast. Each animal is a recipe for the sculptor plus an Actor that brings it to life.
// They all face +z (toward you). Body about one metre in radius; the game scales them.
import * as T from 'three';
import {Sculpt,mix3,rgb,paint} from './sculpt.js';
import {clay} from './look.js';
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),cl=(x,a,b)=>x<a?a:x>b?b:x,ss=(a,b,x)=>{x=cl((x-a)/(b-a),0,1);return x*x*(3-2*x)};
const GUM=0x8a1f35,DEEP=0x3a0714,TONGUE=0xff6d85,IVORY=0xfff3dc,GOLD=0xffc233;
// inside of a mouth: deeper is darker
const throat=(z0,z1)=>(x,y,z)=>mix3(rgb(DEEP),rgb(GUM),ss(z0,z1,z));

const RECIPES={
 elephant(){const s=new Sculpt({h:.076,k:.17}),G=0x98a4cf,L=0xb9c1e4,P=0xffa3b5;
  const coat=(x,y,z)=>{return paint(0xe0283f,mix3(rgb(L),rgb(G),ss(-.8,-.1,y)),Math.min(.6-Math.abs(z+.12),(y+.15-.1*Math.cos(x*9))*.8))};
  s.bone('body',null,0,0,0).ball(coat,0,0,-.05,.98,.9,1.05,{puff:1,crisp:1});
  s.both(()=>{for(const[n,z]of[['f',.45],['b',-.6]]){s.bone(n+'leg$','body',.5,-.5,z).cap(G,.5,-.45,z,.54,-1.12,z,.31,.29,{k:.2}).ball(G,.54,-1.22,z+.03,.34,.17,.36,{k:.1});for(const t of[-.17,0,.17])s.ball(IVORY,.54+t,-1.25,z+.35-Math.abs(t)*.35,.085,.085,.05,{k:.01})}});
  s.bone('tail','body',0,.2,-1).cap(G,0,.25,-1,0,-.25,-1.35,.08,.05).ball(0x5a5f86,0,-.35,-1.4,.09,.14,.09,{k:.04});
  s.bone('head','body',0,.5,.6).ball(G,0,.72,.92,.66,.62,.58).ball(G,0,1.02,.95,.5,.42,.45);s.both(()=>s.ball(G,.34,.45,1.12,.32,.3,.36));
  s.bone('jaw','head',0,.32,.9).ball(L,0,.12,1.22,.34,.17,.42,{k:.12});
  s.cut(throat(1,1.45),0,.35,1.48,.36,.23,.46);s.on('jaw').ball(TONGUE,0,.21,1.3,.22,.09,.34,{k:.02});
  s.both(()=>s.on('head').cap(IVORY,.36,.46,1.3,.46,.3,1.78,.085,.03,{k:.02}));
  const tr=[[0,.8,1.42],[0,.84,1.8],[0,1.08,2.05],[0,1.42,2.1],[0,1.72,1.98],[0,1.92,1.78]],r=[.27,.225,.185,.155,.135,.15];
  for(let i=0;i<5;i++){s.bone('t'+i,i?'t'+(i-1):'head',...tr[i]);s.cap((x,y,z)=>mix3(rgb(G),rgb(0x7f8abb),.5+.5*Math.sin(Math.hypot(y-.8,z-1.4)*34)>.86?1:0),...tr[i],...tr[i+1],r[i],r[i+1],{k:.12,kb:.3})}
  s.cut(0x6a4a70,0,1.98,1.7,.07,.06,.09,{k:.03});
  s.both(()=>{s.bone('ear$','head',.5,.95,.72);s.ball((x,y,z,X)=>{return z>.55+(x-1.12)*.36?paint(P,G,(1-Math.hypot((x-1.15)/.47,(y-.84)/.54))*.5):rgb(G)},1.12,.86,.55,.66,.72,.1,{r:[0,-.35,0],k:.1,kb:.12});s.ball(G,1.05,.42,.5,.36,.4,.08,{r:[0,-.35,0],k:.12})});
  s.both(()=>s.eye(.33,.95,1.36,.15,{iris:0x6b3f1d,lid:0x7f8abb,yaw:.28,lidPitch:-.35}));
  const k=s.kit;k.bone=s.names.head;k.cyl(0xe0283f,0,1.5,.86,.2,.3,.22,{rot:[-.18,0,0]}).cyl(GOLD,0,1.41,.875,.31,.32,.08,{rot:[-.18,0,0]}).ball(GOLD,0,1.63,.835,.07);k.tube(0x36c9b4,[[0,1.6,.83],[0,1.95,.78],[0,2.05,.55],[0,1.9,.4]],.055).ball(0x36c9b4,0,1.87,.38,.1);
  return{s,ball:[0,0,-.05,1.32],mouth:[0,.33,1.5],mr:.5,jaw:[.42,-.34],foot:-1.4}},

 hippo(){const s=new Sculpt({h:.076,k:.18}),G=0xb58ac0,L=0xf0b6c4,D=0x8f669e;
  const suit=(x,y,z)=>{return y<.46-.25*Math.max(0,z)?paint(0xe8384f,0xfff4e4,Math.sin(y*15+.4)/15):paint(G,0xfff4e4,.3)};
  s.bone('body',null,0,0,0).ball(suit,0,-.05,-.05,1.05,.94,1.1,{puff:1});
  s.both(()=>{for(const[n,z]of[['f',.5],['b',-.6]])s.bone(n+'leg$','body',.55,-.6,z).cap(G,.55,-.6,z,.58,-1.08,z+.02,.3,.3,{k:.18}).ball(D,.58,-1.2,z+.08,.33,.14,.36,{k:.08})});
  s.bone('tail','body',0,.2,-1.05).cap(G,0,.2,-1.05,0,.3,-1.4,.07,.05);
  s.bone('head','body',0,.4,.6).ball(G,0,.72,.85,.6,.52,.55).ball(G,0,.72,1.42,.66,.34,.46,{k:.25});s.both(()=>{s.ball(G,.34,.95,1.6,.2,.15,.18,{k:.14});s.ball(G,.3,1.12,.82,.2,.2,.2,{k:.12})});
  s.bone('jaw','head',0,.4,.8).ball(L,0,.12,1.36,.62,.22,.54,{k:.1}).ball(G,0,.2,.95,.5,.3,.3,{k:.2});
  s.cut(throat(1.05,1.65),0,.43,1.72,.52,.22,.72,{k:.06});s.on('jaw').ball(TONGUE,0,.3,1.42,.34,.09,.44,{k:.02});
  s.both(()=>{s.on('jaw').cap(IVORY,.4,.25,1.66,.41,.48,1.68,.085,.06,{k:.015});s.on('jaw').cap(IVORY,.16,.25,1.76,.16,.38,1.79,.055,.045,{k:.015});s.on('head').cap(IVORY,.3,.6,1.68,.3,.48,1.7,.06,.05,{k:.015});s.cut(0x5a2d50,.3,.98,1.76,.06,.075,.06,{k:.03})});
  s.both(()=>s.bone('ear$','head',.42,1.2,.6).ball((x,y,z)=>z>.6?rgb(L):rgb(D),.5,1.3,.56,.14,.17,.08,{k:.06,r:[0,0,-.4]}));
  s.both(()=>s.eye(.31,1.17,.98,.155,{iris:0x3d6b4a,lid:D,yaw:.16,lidPitch:-.4}));
  const k=s.kit;k.bone=s.names.head;for(const[x,y]of[[0,1.28]]){k.ball(GOLD,x+.02,y,.93,.07);for(let i=0;i<6;i++){const a=i/6*6.283;k.ball(0xfff2f6,x+Math.cos(a)*.13,y+Math.sin(a)*.13,.9,[.085,.085,.04])}}
  return{s,ball:[0,-.03,-.05,1.36],mouth:[0,.42,1.7],mr:.62,jaw:[.5,-.24],foot:-1.34}},

 lion(){const s=new Sculpt({h:.07,k:.15}),G=0xf3b04a,L=0xffe2ae,M=0xc4541c,M2=0xe07a24;
  s.bone('body',null,0,0,0).ball((x,y,z)=>mix3(rgb(G),rgb(L),ss(.35,.75,z)*ss(.5,-.1,y)*ss(.6,.3,Math.abs(x))),0,-.1,-.1,.82,.82,.95,{puff:1});
  s.both(()=>{for(const[n,z]of[['f',.45],['b',-.6]]){s.bone(n+'leg$','body',.42,-.5,z).cap(G,.42,-.5,z,.46,-1.05,z,.23,.2,{k:.16}).ball(L,.46,-1.15,z+.12,.24,.15,.3,{k:.1})}});
  s.bone('tail','body',0,.1,-1).cap(G,0,0,-.95,0,.5,-1.45,.08,.06).cap(G,0,.5,-1.45,.05,.95,-1.4,.06,.05).ball(M,.05,1.08,-1.36,.16,.22,.16,{k:.06});
  s.bone('head','body',0,.35,.45);
  for(let r=0;r<2;r++){const n=r?13:15;for(let i=0;i<n;i++){const a=(i+r*.5)/n*6.283,R=r?.62:.8,c=r?M2:M;s.ball(c,Math.cos(a)*R,.62+Math.sin(a)*R*1.02,.52+r*.2,.22,.22,.3-r*.05,{k:.07,r:[0,0,a]})}}
  s.ball(M,0,.6,.42,.72,.74,.36,{k:.1});
  s.ball(G,0,.65,.92,.56,.54,.46,{k:.1}).ball(G,0,.72,1.2,.24,.26,.3);s.both(()=>s.ball(L,.17,.52,1.36,.24,.19,.22,{k:.1}));
  s.bone('jaw','head',0,.38,.9).ball(L,0,.16,1.12,.3,.16,.32,{k:.1});s.cut(throat(.95,1.35),0,.33,1.32,.34,.2,.44,{k:.05});s.on('jaw').ball(TONGUE,0,.24,1.18,.2,.07,.26,{k:.02});
  s.both(()=>{s.on('head').cap(IVORY,.17,.44,1.42,.17,.3,1.42,.05,.015,{k:.01});s.on('jaw').cap(IVORY,.15,.24,1.36,.15,.35,1.37,.04,.012,{k:.01})});
  s.on('head').ball(0x7a2a2e,0,.7,1.55,.13,.085,.08,{k:.03});
  s.both(()=>s.bone('ear$','head',.42,1.12,.7).ball((x,y,z)=>z>.82?rgb(0xffb7a0):rgb(G),.46,1.2,.78,.17,.18,.09,{k:.06}));
  s.both(()=>s.eye(.235,.88,1.27,.135,{iris:0x4c9a3a,lid:0xd98f2c,yaw:.2,lidPitch:-.4}));
  const k=s.kit;k.bone=s.names.head;s.both(q=>{for(let i=0;i<3;i++)k.ball(0x9a4a22,q*(.26+i*.07),.5+(i%2)*.06,1.5-i*.05,.018,{lo:1})});
  k.cyl(0x2b63d9,0,1.62,.62,.2,.2,.3,{rot:[0,0,-.12]}).cyl(0x2b63d9,0,1.47,.62,.34,.34,.05,{rot:[0,0,-.12]}).cyl(GOLD,.0,1.52,.62,.207,.207,.07,{rot:[0,0,-.12]});
  return{s,ball:[0,-.05,-.1,1.24],mouth:[0,.32,1.32],mr:.5,jaw:[.55,-.3],foot:-1.28}},

 bear(){const s=new Sculpt({h:.072,k:.16}),G=0x8a5636,L=0xe6b98a,D=0x6a3d26;
  const vest=(x,y,z)=>{return paint(0x1f8f87,z>0&&Math.abs(x)<.5?L:G,Math.min(y+.35,z>0?Math.abs(x)-.34-.12*y:.3))};
  s.bone('body',null,0,0,0).ball(vest,0,-.05,0,.92,.98,.88,{puff:1});
  s.both(()=>{s.bone('bleg$','body',.45,-.75,.1).cap(G,.42,-.7,.05,.5,-1.12,.12,.33,.27,{k:.18}).ball(D,.52,-1.22,.24,.27,.17,.36,{k:.1});
   s.bone('fleg$','body',.78,.3,.1).cap(G,.76,.3,.08,1.18,.02,.45,.24,.2,{k:.14}).ball(D,1.24,-.02,.52,.23,.22,.22,{k:.08})});
  s.bone('tail','body',0,-.4,-.85).ball(G,0,-.4,-.88,.16);
  s.bone('head','body',0,.75,.15).ball(G,0,1.12,.25,.64,.58,.56,{k:.1}).ball(L,0,1.02,.72,.33,.25,.3,{k:.1});
  s.bone('jaw','head',0,.88,.4).ball(L,0,.74,.6,.28,.14,.3,{k:.09});s.cut(throat(.5,.85),0,.86,.82,.3,.17,.42,{k:.05});s.on('jaw').ball(TONGUE,0,.79,.68,.19,.07,.24,{k:.02});
  s.on('head').ball(0x2c1a18,0,1.18,.99,.12,.085,.07,{k:.02});s.both(()=>s.on('head').cap(IVORY,.13,.95,.92,.13,.85,.92,.04,.015,{k:.01}));
  s.both(()=>s.bone('ear$','head',.48,1.55,.2).ball((x,y,z)=>z>.24?rgb(L):rgb(G),.5,1.6,.2,.2,.2,.11,{k:.07}));
  s.both(()=>s.eye(.25,1.3,.7,.125,{iris:0x3a2212,lid:D,yaw:.25,lidPitch:-.4}));
  const k=s.kit;k.bone=s.names.head;k.cyl(0xd1263d,0,1.82,.18,.2,.27,.3).cyl(0x7a1020,0,1.98,.18,.2,.2,.02);k.tube(GOLD,[[0,1.99,.18],[.15,2.02,.22],[.26,1.9,.26],[.27,1.75,.27]],.02).ball(GOLD,.27,1.7,.27,[.04,.08,.04]);
  return{s,ball:[0,-.03,0,1.3],mouth:[0,.85,.86],mr:.48,jaw:[.55,-.28],foot:-1.36}},

 penguin(){const s=new Sculpt({h:.066,k:.14}),G=0x26336b,W=0xfff8ee,O=0xff9a2a;
  s.bone('body',null,0,0,0).ball((x,y,z)=>paint(W,G,Math.min(z-.1-.6*x*x,.64-y)),0,-.1,0,.74,.95,.7,{puff:1});
  s.both(()=>{s.bone('bleg$','body',.3,-.95,.15).ball(O,.32,-1.05,.3,.25,.1,.36,{k:.05});s.bone('fleg$','body',.66,.35,0).ball(G,.92,.02,0,.13,.5,.26,{k:.08,r:[0,0,.45]})});
  s.bone('head','body',0,.6,.05).ball((x,y,z)=>{return z>.1?paint(W,G,(1-Math.hypot((x-.2)/.32,(y-1.02)/.36))*.3):rgb(G)},0,1.02,.08,.56,.52,.52,{k:.12});
  s.both(()=>s.ball(0xffb3a8,.36,.82,.46,.1,.07,.06,{k:.05}));
  s.ball(O,0,.96,.66,.24,.13,.34,{k:.03});s.bone('jaw','head',0,.86,.45).ball(O,0,.76,.62,.22,.09,.32,{k:.03});s.cut(throat(.5,.8),0,.86,.86,.19,.12,.4,{k:.03});s.on('jaw').ball(TONGUE,0,.82,.68,.12,.05,.2,{k:.02});
  s.both(()=>s.eye(.2,1.16,.52,.125,{lid:0x1b2450,yaw:.22,lidPitch:-.4,size:.8}));
  const k=s.kit;k.bone=s.names.body;s.both(q=>k.ball(0xe8384f,q*.17,.5,.66,[.16,.12,.07]));k.ball(0xffd23f,0,.5,.7,.07);
  k.bone=s.names.head;k.cyl(0xe8384f,0,1.62,.02,.02,.24,.42).ball(0xfff8ee,0,1.85,.02,.09).cyl(0xfff8ee,0,1.45,.02,.25,.26,.07);
  return{s,ball:[0,-.1,0,1.16],mouth:[0,.86,.8],mr:.42,jaw:[.7,-.22],foot:-1.15}},

 raccoon(){const s=new Sculpt({h:.06,k:.12}),G=0x8d93a6,D=0x2f3040,L=0xe9e6e2;
  s.bone('body',null,0,0,0).ball((x,y,z)=>{return paint(0x2b2d3a,0xf4efe6,Math.sin(y*20+1)/20)},0,-.05,0,.55,.62,.5,{puff:1});
  s.both(()=>{s.bone('bleg$','body',.28,-.5,.1).cap(G,.28,-.5,.05,.32,-.78,.15,.17,.14).ball(D,.32,-.84,.22,.15,.09,.2,{k:.05});s.bone('fleg$','body',.45,.18,.05).cap(G,.45,.18,.05,.82,.42,.2,.13,.1).ball(D,.88,.47,.24,.13,.12,.12,{k:.05})});
  s.bone('tail','body',0,-.2,-.45);const rg=(x,y,z)=>paint(D,G,Math.sin(Math.hypot(y+.2,z+.45)*17)/17);s.cap(rg,0,-.2,-.45,.1,.25,-.95,.15,.2,{k:.08}).cap(rg,.1,.25,-.95,.15,.75,-1,.2,.1,{k:.1});
  s.bone('head','body',0,.4,.05).ball((x,y,z)=>{return z>.05?paint(D,mix3(rgb(L),rgb(G),ss(.93,1.05,y)),(1-Math.hypot((x-.24)/.3,(y-.8)/.165))*.16):rgb(G)},0,.75,.1,.56,.46,.46,{k:.08}).ball(L,0,.62,.52,.2,.15,.24,{k:.1});s.both(()=>s.ball(L,.42,.6,.22,.2,.15,.18,{k:.1}));
  s.bone('jaw','head',0,.54,.35).ball(L,0,.44,.44,.17,.09,.22,{k:.05});s.cut(throat(.35,.65),0,.52,.62,.17,.1,.26,{k:.03});s.on('jaw').ball(TONGUE,0,.48,.52,.1,.04,.15,{k:.02});
  s.on('head').ball(0x1c1520,0,.7,.76,.08,.06,.055,{k:.02});
  s.both(()=>s.bone('ear$','head',.36,1.08,.05).ball((x,y,z)=>z>.1?rgb(L):rgb(D),.4,1.16,.06,.15,.19,.07,{k:.05,r:[0,0,-.3]}));
  s.both(()=>s.eye(.21,.82,.5,.105,{iris:0xffc233,lid:D,yaw:.2,lidPitch:-.1}));
  const k=s.kit;k.bone=s.names.head;k.ball(0x7a3d20,0,1.02,.0,[.47,.3,.44]);s.both(q=>{k.add(new T.TorusGeometry(.13,.035,8,20),GOLD,{at:[q*.17,1.13,.37],rot:[-.6,0,0],gloss:.7});k.ball(0x7fd4ff,q*.17,1.13,.36,[.12,.1,.05],{gloss:1})});
  return{s,ball:[0,-.05,0,.9],mouth:[0,.52,.62],mr:.3,jaw:[.6,-.2],foot:-.95}},

 giraffe(){const s=new Sculpt({h:.092,k:.17}),G=0xffcf6b,S=0xb5622a,L=0xfff0cf; // a neck that comes up out of the clouds
  const spots=(x,y,z)=>{const a=Math.atan2(z,x)*1.6,v=y*1.55;let m=9,m2=9;for(let i=-1;i<2;i++)for(let j=-1;j<2;j++){const X=Math.floor(a)+i,Y=Math.floor(v)+j,h=Math.sin(X*91.7+Y*47.3)*437.5,g=Math.sin(X*17.7+Y*88.3)*917.5,dx=X+.5+(h-Math.floor(h)-.5)*.6-a,dy=Y+.5+(g-Math.floor(g)-.5)*.6-v,d=Math.hypot(dx,dy);if(d<m){m2=m;m=d}else if(d<m2)m2=d}return paint(S,G,(m2-m-.15)*.4)};
  s.bone('body',null,0,-5,0);for(let i=0;i<5;i++){s.bone('n'+i,i?'n'+(i-1):'body',0,-5+i,0);s.cap(spots,0,-5+i,0,0,-4+i,0,.62-i*.05,.57-i*.05,{k:.1,kb:.6})}
  s.bone('head','n4',0,0,0).ball(G,0,.35,.2,.56,.5,.62).ball(L,0,.26,.92,.38,.32,.46,{k:.25});s.both(()=>{s.ball(L,.17,.42,1.24,.13,.1,.12,{k:.12});s.cut(0x7a4a30,.17,.46,1.38,.04,.05,.05,{k:.03});s.cap(G,.2,.75,.05,.24,1.15,-.02,.075,.06,{k:.06}).ball(S,.24,1.22,-.03,.12,.12,.12,{k:.04})});
  for(let i=0;i<9;i++)s.on(i<8?'n'+Math.max(0,4-(i>>1)):'n0').ball(S,0,.3-i*.52,-.42-i*.03,.1,.32,.2,{k:.06});
  s.bone('jaw','head',0,.12,.5).ball(L,0,-.06,.85,.32,.14,.46,{k:.1});s.cut(throat(.8,1.25),0,.08,1.12,.3,.15,.5,{k:.05});s.on('jaw').ball(0xb06ab8,0,.03,.95,.17,.06,.38,{k:.02});
  s.both(()=>s.bone('ear$','head',.45,.55,0).ball((x,y,z)=>z>.02?rgb(0xffb7a0):rgb(G),.75,.6,0,.34,.15,.08,{k:.07,r:[0,-.3,.25]}));
  s.both(()=>s.eye(.4,.52,.52,.17,{iris:0x4a2a14,lid:S,yaw:.5,lidPitch:-.35}));
  const k=s.kit;k.bone=s.names.n4;k.add(new T.TorusGeometry(.52,.11,10,28),0xe8384f,{at:[0,-.55,0],rot:[1.57,0,0]});s.both(q=>k.ball(0xe8384f,q*.24,-.6,.62,[.24,.17,.1]));k.ball(GOLD,0,-.6,.7,.1);
  return{s,ball:[0,.2,.1,1],mouth:[0,.06,1.15],mr:.5,jaw:[.5,-.24],foot:-5}},

 whale(){const s=new Sculpt({h:.09,k:.2}),G=0x3f63c8,D=0x2a4399,L=0xe8f0ff;
  const skin=(x,y,z)=>{const a=Math.atan2(x,-y);const e=-.1+.12*z-y;if(e>.09)return paint(L,0x9fb6ea,(.62-Math.sin(a*22))*.05);if(e>0)return paint(L,mix3(rgb(G),rgb(D),ss(.2,.9,y)),e);let m=1;const X=Math.floor(x*2.6),Y=Math.floor(y*2.6),Z=Math.floor(z*2.6);for(let i=-1;i<2;i++)for(let j=-1;j<2;j++)for(let k=-1;k<2;k++){const h=Math.sin((X+i)*12.9+(Y+j)*78.2+(Z+k)*37.7)*43758,f=h-Math.floor(h);if(f>.45)m=Math.min(m,Math.hypot(X+i+.5-x*2.6,Y+j+.5-y*2.6,Z+k+.5-z*2.6)-(f-.45)*.75)}
   return paint(mix3(rgb(G),rgb(D),ss(.2,.9,y)),m<.2?0xa9c8ff:G,Math.min(m/2.6,-e>.09?.3:-e))};
  s.bone('body',null,0,0,0).ball(skin,0,0,-.3,1.05,.95,1.5,{puff:1});
  s.bone('tail','body',0,.05,-1.5).cap(skin,0,.05,-1.3,0,.25,-2.4,.62,.24,{k:.35,kb:.5}).both(()=>s.ball(G,.55,.35,-2.75,.62,.1,.34,{r:[0,.5,.12],k:.16}));
  s.both(()=>s.bone('fleg$','body',.95,-.35,.2).ball(G,1.45,-.5,.0,.6,.1,.3,{r:[0,.5,-.35],k:.14}));
  s.bone('head','body',0,.1,.4).ball(skin,0,.2,.75,.98,.72,.85,{k:.3});
  s.bone('jaw','head',0,-.1,.1).ball(skin,0,-.36,.8,.95,.42,.88,{k:.12});s.cut(throat(.6,1.5),0,-.08,1.35,.82,.27,1.0,{k:.08});s.on('jaw').ball(TONGUE,0,-.24,.95,.5,.12,.6,{k:.03});
  s.kit.bone=s.names.head;for(let i=0;i<11;i++){const a=(i-5)/5*1.2;s.kit.add(new T.ConeGeometry(.075,.26,10),IVORY,{at:[Math.sin(a)*.76,.02,.72+Math.cos(a)*.74],rot:[Math.PI,0,0],s:[1,1,.8],gloss:.35})}
  s.both(()=>s.eye(.8,.22,1.12,.13,{iris:0x1b2450,lid:D,yaw:.75,lidPitch:-.35}));
  const k=s.kit;k.bone=s.names.head;k.cyl(0x1c1a2e,.1,1.12,.7,.26,.24,.42,{rot:[.1,0,-.15]}).cyl(0x1c1a2e,.07,.92,.7,.42,.42,.05,{rot:[.1,0,-.15]}).cyl(0xe8384f,.08,.98,.7,.253,.253,.09,{rot:[.1,0,-.15]});
  return{s,ball:[0,0,-.1,1.6],mouth:[0,-.08,1.5],mr:.85,jaw:[.42,-.24],foot:-1}}
};
export const KINDS=Object.keys(RECIPES);
const made={};
// the giants of each finale get a finer sculpt, since you see them from right up close
export function sculptAnimal(kind,hd){const key=kind+(hd?'+':'');if(made[key])return made[key];const r=RECIPES[kind]();r.s.h*=hd?(kind==='giraffe'?.82:.64):1.1;if(hd)r.s.crisp*=.6;r.geo=r.s.build();r.bones=r.s.bones;r.names=r.s.names;delete r.s;return made[key]=r}

const Q=new T.Quaternion(),Ev=new T.Euler(),v1=V(),v2=V();
export class Actor{
 constructor(kind,size=1,hd){const d=this.d=sculptAnimal(kind,hd);this.kind=kind;this.size=size;this.g=new T.Group();this.tilt=new T.Group();this.g.add(this.tilt);
  this.mat=clay({trim:{elephant:.075,bear:.07}[kind]||0});this.mat.uniforms.uBall.value.set(...d.ball);this.m=new T.SkinnedMesh(d.geo,this.mat);this.m.frustumCulled=false;
  const B=this.b={},list=d.bones.map(b=>{const o=new T.Bone();const p=b.p>=0?d.bones[b.p].at:[0,0,0];o.position.set(b.at[0]-p[0],b.at[1]-p[1],b.at[2]-p[2]);o.rest=o.position.clone();o.at=b.at;o.root=b.p<=0;B[b.n]=o;return o});
  d.bones.forEach((b,i)=>b.p>=0?list[b.p].add(list[i]):this.m.add(list[i]));this.m.updateMatrixWorld(true);this.m.bind(new T.Skeleton(list));this.tilt.add(this.m);
  this.mouthAt=new T.Object3D();const h=B.head.at;this.mouthAt.position.set(d.mouth[0]-h[0],d.mouth[1]-h[1],d.mouth[2]-h[2]);B.head.add(this.mouthAt);
  this.t=Math.random()*20;this.puff=0;this.puffV=0;this.puffTo=0;this.open=0;this.openTo=0;this.openV=0;this.sq=0;this.sqV=0;this.blink=1+Math.random()*3;this.lid=0;this.happy=0;this.look=null;this.lean=V();this.sad=0;this.shake=0;this.grow=1;this.g.scale.setScalar(size);
  this.legs=['flegL','flegR','blegL','blegR'].map(n=>B[n]).filter(Boolean)}
 mouth(o){return this.mouthAt.getWorldPosition(o)}
 bounce(k=1){this.sqV+=9*k}
 update(dt){const B=this.b,d=this.d;this.t+=dt;const t=this.t;
  this.puffV+=((this.puffTo-this.puff)*150-this.puffV*11)*dt;this.puff+=this.puffV*dt;
  this.openV+=((this.openTo-this.open)*260-this.openV*22)*dt;this.open+=this.openV*dt;
  this.sqV+=(-this.sq*190-this.sqV*9)*dt;this.sq+=this.sqV*dt;const pf=Math.max(0,this.puff);
  const br=Math.sin(t*2.1)*.012,q=cl(this.sq,-.35,.35),sh=this.shake?Math.sin(t*46)*.03*this.shake:0;
  this.tilt.scale.set(1-q*.5+br+sh,1+q+br,1-q*.5+br-sh);this.mat.uniforms.uPuff.value=Math.min(pf,1.25);
  this.g.scale.setScalar(this.size*this.grow*(1+pf*.16));
  // bones that sit on the body ride out on its surface as it swells
  const c=d.ball,R=c[3];for(const n in B){const b=B[n];if(!b.root||n==='body')continue;const x=b.at[0]-c[0],y=b.at[1]-c[1],z=b.at[2]-c[2],l=Math.hypot(x,y,z)||1,k=Math.max(0,(R*.86-l)/l)*pf;b.position.set(b.rest.x+x*k,b.rest.y+y*k,b.rest.z+z*k)}
  const J=d.jaw;B.jaw.rotation.x=J[1]+(J[0]-J[1])*this.open;
  const nod=Math.sin(t*1.3)*.04;B.head.rotation.set(-this.open*.2+nod+this.lean.y,Math.sin(t*.7)*.07+this.lean.x,Math.sin(t*.9)*.05+this.lean.z);
  const wob=.5+this.open*.8+pf*.5;
  this.legs.forEach((l,i)=>{const up=l.at[1]>-.2;l.rotation.z=(up?Math.sin(t*(3+this.happy*9)+i*3)*(.12+this.happy*.6)*(i%2?-1:1)+(i%2?-1:1)*-.35*pf:(i%2?1:-1)*-.25*pf);l.rotation.x=Math.sin(t*(2.2+this.happy*7)+i*1.7)*(.08+pf*.2+this.happy*.25)});
  if(B.earL){const f=Math.sin(t*2.4)*.13+this.happy*Math.sin(t*22)*.35;B.earL.rotation.y=f;B.earR.rotation.y=-f}
  if(B.tail)B.tail.rotation.y=Math.sin(t*3)*.35;
  if(B.t0)for(let i=0;i<5;i++){const b=B['t'+i];b.rotation.x=Math.sin(t*2-i*.7)*.09*wob-(i<2?this.open*.12:0);b.rotation.z=Math.sin(t*1.5-i*.6)*.1}
  if(B.n0)for(let i=0;i<5;i++){const b=B['n'+i];b.rotation.z=Math.sin(t*.8-i*.5)*.05+(this.sway||0);b.rotation.x=.0+Math.sin(t*.6-i*.4)*.03+(this.reach||0)}
  // eyes follow the snacks
  this.blink-=dt;if(this.blink<-.13)this.blink=1.5+Math.random()*4;const want=this.happy>.1?1:this.blink<0?1:this.sad*.35+(this.squint||0);this.lid+=(want-this.lid)*Math.min(1,dt*26);
  let ex=Math.sin(t*.5)*.12,ey=0;if(this.look){v1.copy(this.look);this.m.worldToLocal(v1);v1.x-=B.head.at[0];v1.y-=B.head.at[1]+.3;v1.z-=B.head.at[2]+.4;const l=v1.length()||1;ex=cl(v1.x/l*.9,-.5,.5);ey=cl(-v1.y/l*.8,-.42,.42)}
  for(const s of['L','R']){const e=B['eye'+s];e.rotation.y+=(ex-e.rotation.y)*Math.min(1,dt*12);e.rotation.x+=(ey-e.rotation.x)*Math.min(1,dt*12);B['lid'+s].rotation.x=this.lid*1.7-(1-this.lid)*.72}
  this.happy=Math.max(0,this.happy-dt*.9)}
 free(){this.g.removeFromParent();this.mat.dispose();this.m.skeleton.dispose()}
}
