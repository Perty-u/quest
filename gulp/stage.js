// Everything that isn't an animal: basket, balloon, slingshot, snacks, clouds, islands, props.
import * as T from 'three';
import {Sculpt,Kit,mix3,rgb,paint,vnoise} from './sculpt.js';
import {clay,cloudMat,U,glowTex} from './look.js';
const PI=Math.PI,RED=0xd9273c,CREAM=0xfff0d6,GOLD=0xffc233,TEAL=0x1f9d94,WOOD=0x9a5b2e,DARK=0x5e3418;
const ss=(a,b,x)=>{x=Math.min(1,Math.max(0,(x-a)/(b-a)));return x*x*(3-2*x)};
// n crisp stripes around a lathe: every second one is c0, the ones between take turns through the rest
const stripes=(n,c0,...cs)=>(x,y,z,uv)=>{const u=uv[0]*n;return paint(cs[(Math.floor(u/2+.25)%cs.length+cs.length)%cs.length],c0,Math.sin((u+.5)*PI)*.1)};
export const once=f=>{let v;return()=>v||(v=f())};
const mesh=(g,m)=>new T.Mesh(g,m);

// ---------- your basket ----------
export const RAIL=.95,FRONT=-.66,REST=new T.Vector3(0,1.27,FRONT+.03),TIP=[new T.Vector3(-.235,1.31,FRONT-.02),new T.Vector3(.235,1.31,FRONT-.02)];
const rr=(w,d,r,y,n=6)=>{const p=[];for(const[x,z,a]of[[w-r,d-r,0],[-w+r,d-r,1],[-w+r,-d+r,2],[w-r,-d+r,3]])for(let i=0;i<=n;i++){const t=(a+i/n)*PI/2;p.push([x+Math.cos(t)*r,y,z+Math.sin(t)*r])}return p};
export function basket(){const g=new T.Group(),k=new Kit(),W=.98,D=.7;
 for(let i=0;i<17;i++){const y=.04+i*.052;k.tube((x,yy,z)=>{const u=Math.sin((Math.abs(x)>W-.1?z:x)*62+(i%2)*PI);return u>0?0xd69a52:0xa86a30},rr(W+Math.sin(i/16*PI)*.03,D+Math.sin(i/16*PI)*.03,.2,y),.031,{closed:1,seg:100,n:4,ao:()=>.55+i/16*.45})}
 k.tube((x,y,z)=>{const u=((Math.abs(x)>W-.06?z:x)*4+40)%1;return u<.1?GOLD:RED},rr(W+.02,D+.02,.2,RAIL-.01),.052,{closed:1,seg:180,n:10,gloss:.25});
 for(let i=0;i<9;i++)k.box(i%2?0xa9703c:0xb97f47,-.88+i*.22,.0,0,.212,.05,1.34);
 for(const x of[-W+.09,W-.09])for(const z of[-D+.09,D-.09]){k.rod(DARK,[x,0,z],[x,2.6,z],.028,.022);k.ball(GOLD,x,RAIL+.06,z,.045,{gloss:.6});k.ball(GOLD,x,2.62,z,.04,{gloss:.6})}
 // bunting and lamps across the front, above your sight line
 const fl=[RED,GOLD,TEAL,CREAM],a=W-.09,z=-D+.09;const sag=(t,s)=>2.56-Math.sin(t*PI)*s;
 const pts=[];for(let i=0;i<=16;i++)pts.push([-a+i/16*a*2,sag(i/16,.13),z]);k.tube(DARK,pts,.007,{seg:30,n:4});
 for(let i=0;i<13;i++){const t=(i+.5)/13,x=-a+t*a*2,y=sag(t,.13);const f=new T.BufferGeometry();f.setAttribute('position',new T.Float32BufferAttribute([-.055,0,0,.055,0,0,0,-.12,.008, .055,0,0,-.055,0,0,0,-.12,.008],3));f.computeVertexNormals();k.add(f,fl[i%4],{at:[x,y,z]})}
 for(const x of[-a,a]){k.rod(DARK,[x,2.5,z],[x*.88,2.46,z],.012);k.cyl(GOLD,x*.88,2.4,z,.04,.04,.018).ball(0xffe9a8,x*.88,2.34,z,[.042,.055,.042],{glow:1}).cyl(GOLD,x*.88,2.285,z,.022,.034,.016)}
 // snack shelf on the right, pie shelf on the left
 k.box(WOOD,.66,RAIL-.1,-.5,.52,.03,.22).box(WOOD,-.66,RAIL-.1,-.5,.52,.03,.22);
 g.add(mesh(k.geo(),clay({near:1})));
 // the balloon overhead
 const b=new Kit(),pr=[];for(let i=0;i<=26;i++){const t=i/26,a=t*2.55;const r=Math.sin(a)*4.6*(1+.12*Math.cos(a));pr.push([Math.max(r,.001),11.6+Math.cos(a)*5.1-(t>.8?(t-.8)*3.4:0)])}pr.reverse();
 {const st=stripes(20,CREAM,RED,TEAL);b.lathe((x,y,z,uv)=>y<7.9?GOLD:st(x,y,z,uv),pr,{n:80})};
 const lm=new T.Mesh(b.geo(),clay({side:T.DoubleSide}));g.add(lm);
 const c=new Kit();for(const x of[-W+.09,W-.09])for(const z of[-D+.09,D-.09])c.rod(DARK,[x,2.6,z],[x*2.35,7.25,z*3.2],.014,.014,{n:5});
 c.cyl(0x6b6f80,0,3.15,0,.16,.2,.28,{gloss:.5});for(const s of[-1,1])c.rod(0x8a5a30,[s*(W-.09),2.6,-D+.09],[0,3.05,0],.02).rod(0x8a5a30,[s*(W-.09),2.6,D-.09],[0,3.05,0],.02);
 g.add(mesh(c.geo(),clay({})));
 const f=new Kit();f.lathe((x,y)=>mix3(rgb(0xfff2a0),rgb(0xff7a1a),ss(.1,1.3,y)),[[.001,0],[.13,.1],[.17,.32],[.1,.8],[.001,1.35]],{n:14,glow:1});const flame=mesh(f.geo(),clay({near:1}));flame.position.y=3.28;g.add(flame);g.userData.flame=flame;return g}

export function slingshot(){const g=new T.Group(),s=new Sculpt({h:.02,k:.06,crisp:.012});const w=(x,y,z)=>paint(0xc07a3c,0x9a5626,Math.sin(y*46+Math.sin(x*26)*1.6)*.02);
 s.cap(w,0,.5,FRONT-.05,0,1.0,FRONT-.05,.062,.066).cap(w,0,1,FRONT-.05,-.15,1.12,FRONT-.04,.062,.052).cap(w,0,1,FRONT-.05,.15,1.12,FRONT-.04,.062,.052);s.both(()=>s.cap(w,.15,1.12,FRONT-.04,.235,1.36,FRONT-.02,.052,.042).ball(GOLD,.238,1.39,FRONT-.02,.052,.045,.052,{k:.012}));
 const k=s.kit;for(const y of[.86,.9,.94])k.add(new T.TorusGeometry(.068,.016,8,20),RED,{at:[0,y,FRONT-.05],rot:[PI/2,0,0]});for(const x of[-1,1])k.add(new T.TorusGeometry(.05,.013,8,18),RED,{at:[x*.231,1.31,FRONT-.02],rot:[PI/2,x*-.35,0]});
 k.add(new T.TorusGeometry(.0001,.0001,3,3),RED,{});s.gloss=.12;g.add(mesh(s.build(),clay({near:1})));
 const bk=new Kit().cyl(0xffffff,0,.5,0,.5,.5,1,{n:8}),bg=bk.geo(),bm=clay({near:1,tint:0xff5a3c});g.userData.bands=[0,1].map(()=>{const m=mesh(bg,bm);g.add(m);return m});
 const p=new Kit();p.lathe(0x7a3f1f,[[.001,-.03],[.05,-.024],[.078,.008],[.084,.03],[.074,.012],[.045,-.014],[.001,-.018]],{n:20});const pg=p.geo();pg.scale(.74,.74,.74);const pouch=mesh(pg,clay({near:1,side:T.DoubleSide}));g.add(pouch);g.userData.pouch=pouch;return g}

// ---------- hands ----------
const glove=grab=>{const s=new Sculpt({h:.0085,k:.026,crisp:.006}),W=0xfffaf0;s.pad=.01;
 s.ball(W,0,0,-.02,.046,.026,.052);if(grab){for(let i=0;i<4;i++){const x=-.034+i*.0225;s.cap(W,x,.004,-.062,x,-.03,-.078,.0155,.015).cap(W,x,-.03,-.078,x*.9,-.046,-.046,.015,.014)}s.cap(W,-.04,-.006,-.02,-.026,-.042,-.05,.017,.015)}
 else{for(let i=0;i<4;i++){const x=-.034+i*.0225;s.cap(W,x,.002,-.06,x*1.45,-.006,-.118+Math.abs(i-1.6)*.008,.0155,.0145)}s.cap(W,-.036,-.002,-.01,-.082,-.004,-.052,.017,.0155)}
 s.cap(0x7a4a2a,0,-.002,.06,0,-.004,.2,.03,.036,{k:.004});const k=s.kit;k.add(new T.TorusGeometry(.036,.0155,10,24),RED,{at:[0,0,.045]});k.add(new T.TorusGeometry(.0375,.007,8,24),GOLD,{at:[0,0,.066]});for(const x of[-.018,0,.018])k.rod(0xd9cdbd,[x,.0245,-.036],[x,.0275,-.002],.0022,.0022,{n:5});return s.build()};
export const gloveGeo=[once(()=>glove(0)),once(()=>glove(1))];

// ---------- snacks: about 12 cm, scaled up in flight ----------
const sprinkle=(k,n,R,y,r)=>{const C=[0xffffff,0x49d6ff,0xffe14a,0x7cf08a,0xff4f7f];for(let i=0;i<n;i++){const a=i*2.4,q=R+Math.sin(i*5.1)*r*.55;k.rod(C[i%5],[Math.cos(a)*q,y,Math.sin(a)*q],[Math.cos(a)*q+Math.cos(i*7)*.014,y+.001,Math.sin(a)*q+Math.sin(i*7)*.014],.0038,.0038,{n:4})}};
export const SNACK={
 donut:once(()=>{const k=new Kit();k.add(new T.TorusGeometry(.044,.027,14,30),0xe0a050,{rot:[PI/2,0,0]}).add(new T.TorusGeometry(.044,.0275,12,30),0xff6fae,{at:[0,.0055,0],rot:[PI/2,0,0],s:[1.02,1.02,.86],gloss:.55});sprinkle(k,22,.044,.0315,.03);return k.geo()}),
 cupcake:once(()=>{const k=new Kit();k.lathe(stripes(24,0x26a596,0x36c9b4),[[.001,-.05],[.036,-.05],[.05,0],[.001,0]],{n:24});for(const[y,r]of[[.005,.054],[.027,.042],[.046,.028],[.062,.014]])k.ball(0xfff0f6,0,y,0,[r,r*.42,r]);k.ball(RED,0,.078,0,.015,{gloss:1});return k.geo()}),
 melonslice:once(()=>{const s=new Sculpt({h:.0085,k:.004,crisp:.004});s.ball((x,y,z)=>{const r=Math.hypot(x,y);return r>.066?rgb(0x2f9e45):r>.059?rgb(0xf3ffd9):paint(0xff4a5e,0x2a1010,Math.min(...[[0,-.035],[.03,-.022],[-.03,-.022],[.015,-.045],[-.016,-.046]].map(p=>Math.hypot((x-p[0])*1.6,y-p[1])-.0068)))},0,0,0,.075,.075,.02);s.cut(0xff4a5e,0,.075,0,.12,.075,.1,{k:.002});return s.build()}),
 banana:once(()=>{const s=new Sculpt({h:.009,k:.008,crisp:.006});const p=[[-.07,.035],[-.04,.0],[0,-.014],[.04,.0],[.07,.035]];for(let i=0;i<4;i++)s.cap(0xffd931,p[i][0],p[i][1],0,p[i+1][0],p[i+1][1],0,i?.021:.013,i<3?.021:.013);s.cap(0x6b4a1e,.07,.035,0,.079,.054,0,.0075,.007);s.ball(0x6b4a1e,-.073,.04,0,.009);return s.build()}),
 pretzel:once(()=>{const k=new Kit();k.tube((x,y,z)=>0xa8602a,[[-.03,-.05,.008],[.02,.0,.008],[.058,.03,0],[.04,.062,0],[.004,.03,0],[-.004,.03,0],[-.04,.062,0],[-.058,.03,0],[-.02,0,-.008],[.03,-.05,-.008]],.0145,{seg:60,n:8,gloss:.35});for(let i=0;i<16;i++){const a=i*2.4;k.box(0xffffff,Math.sin(a)*.05,.03+Math.cos(a)*.03,.014,.006,.006,.006)}return k.geo()}),
 peanut:once(()=>{const s=new Sculpt({h:.01,k:.03});s.ball(0xdca765,-.034,0,0,.037).ball(0xdca765,.036,.004,0,.041);s.noise=(x,y,z)=>Math.sin(x*190)*Math.sin(Math.atan2(y,z)*8)*.0016;return s.build()}),
 // the special ones
 popcorn:once(()=>{const k=new Kit();k.lathe(stripes(16,CREAM,RED),[[.001,-.07],[.038,-.07],[.056,.03],[.05,.03]],{n:32});for(let i=0;i<22;i++){const a=i*2.4,r=Math.sqrt(i/22)*.05;k.ball(i%3?0xfff5cf:0xffdf7a,Math.cos(a)*r,.034+(1-i/22)*.032,Math.sin(a)*r,.0165,{lo:1})}return k.geo()}),
 melon:once(()=>{const k=new Kit();k.add(new T.SphereGeometry(.075,40,18),(x,y,z,uv)=>{const a=Math.atan2(z,x)*9/PI+Math.sin(y*80)*.22;return((a%2)+2)%2<.8?0x1f6e35:0x6fce62},{gloss:.55});k.rod(DARK,[0,.072,0],[.012,.095,0],.006);return k.geo()}),
 chili:once(()=>{const s=new Sculpt({h:.0095,k:.01,crisp:.005});const p=[[-.055,.03],[-.02,.012],[.02,.004],[.055,.014],[.082,.036]],r=[.026,.027,.022,.015,.005];for(let i=0;i<4;i++)s.cap(0xff2a1a,p[i][0],p[i][1],0,p[i+1][0],p[i+1][1],0,r[i],r[i+1]);s.ball(0x3f9e3a,-.066,.036,0,.016,.022,.022).cap(0x3f9e3a,-.07,.038,0,-.092,.062,0,.0085,.007);s.gloss=.7;return s.build()}),
 tomato:once(()=>{const s=new Sculpt({h:.013,k:.02});for(let i=0;i<5;i++){const a=i/5*6.283;s.ball(0xf23a24,Math.cos(a)*.03,0,Math.sin(a)*.03,.05,.052,.05)}s.gloss=.65;for(let i=0;i<5;i++){const a=i/5*6.283+.4;s.cap(0x3f9e3a,0,.05,0,Math.cos(a)*.042,.047,Math.sin(a)*.042,.009,.004,{k:.004})}return s.build()}),
 pie:once(()=>{const k=new Kit();k.lathe(0xc9ccd8,[[.001,-.02],[.05,-.02],[.075,.008],[.079,.008]],{n:28,gloss:.5});k.lathe((x,y,z,uv)=>0xe6a552,[[.076,.006],[.082,.016],[.072,.024],[.06,.02],[.001,.028]],{n:28});for(let i=-2;i<3;i++){k.box(0xf0bd70,i*.024,.028,0,.011,.01,Math.sqrt(1-(i*.024/.066)**2)*.13);k.box(0xf0bd70,0,.031,i*.024,Math.sqrt(1-(i*.024/.066)**2)*.13,.01,.011)}for(let i=0;i<16;i++)k.ball(0xb3123a,Math.cos(i*2.4)*Math.sqrt(i/16)*.056,.024,Math.sin(i*2.4)*Math.sqrt(i/16)*.056,.012,{lo:1,gloss:.8});return k.geo()})};
export const BASIC=['donut','cupcake','melonslice','banana','pretzel','peanut'];

// ---------- what the animals ride on ----------
const puffs=(n,w,h,d,seed,hh=.3)=>{const s=new Sculpt({h:hh,k:hh*2.2});const r=i=>{const q=Math.sin(seed*91.7+i*47.77)*43758.5;return q-Math.floor(q)};for(let i=0;i<n;i++){const a=r(i)*6.283,q=Math.sqrt(r(i+50)),R=(.32+.3*r(i+99)*(1-q*.6))*h;s.ball(0xffffff,Math.cos(a)*q*(w-R),(r(i+20)*.75-.2)*h*(1-q*.7),Math.sin(a)*q*(d-R),R,R*.92,R)}s.ball(0xffffff,0,-h*.18,0,w*.8,h*.35,d*.8);s.noise=(x,y,z)=>-Math.abs(vnoise(x/h*3.2+seed,y/h*3.2,z/h*3.2)-.5)*h*.13;s.pad=h*.1;s.ao=hh*2;return s.build()};
export const cloudGeo=[once(()=>puffs(20,9,7,6,1,1.4)),once(()=>puffs(16,7,8,6,2,1.4)),once(()=>puffs(24,13,6,7,3,1.5)),once(()=>puffs(9,1.5,.8,1.2,4,.13))];
let cm;export const cMat=()=>cm||(cm=cloudMat());
const M=once(()=>clay({})),M2=once(()=>clay({side:T.DoubleSide}));
export const PROP={
 cloud:()=>mesh(cloudGeo[3](),cMat()),
 drum:once(()=>{const k=new Kit();k.lathe((x,y,z,uv)=>y>.305||y<-.305?GOLD:stripes(16,CREAM,RED)(x,y,z,uv),[[.001,-.4],[1.25,-.4],[1.25,-.31],[1.12,-.3],[.98,.3],[1.08,.31],[1.08,.4],[.98,.41],[.001,.41]],{n:48});for(let i=0;i<12;i++){const a=i/12*6.283;k.ball(0xffeeb0,Math.cos(a)*1.09,.355,Math.sin(a)*1.09,.055,{lo:1,glow:1})}return k.geo()}),
 trapeze:once(()=>{const k=new Kit();for(const s of[-1,1])k.rod(0xe8d9b8,[s*.95,0,0],[s*.95,9,0],.03,.03,{n:6}).ball(GOLD,s*.95,0,0,.08);k.rod(GOLD,[-1.05,0,0],[1.05,0,0],.06);return k.geo()}),
 hoop:once(()=>{const k=new Kit();k.add(new T.TorusGeometry(1.5,.12,10,48),(x,y)=>Math.floor((Math.atan2(y,x)/PI+1)*8)%2?RED:CREAM);k.add(new T.TorusGeometry(1.5,.05,8,48),GOLD,{at:[0,0,.1]});for(const s of[-1,1])k.rod(DARK,[s*.9,1.3,0],[s*.25,4,0],.02,.02,{n:4});return k.geo()}),
 fire:once(()=>{const k=new Kit();for(let i=0;i<22;i++){const a=i/22*6.283,r=1.62,h=.26+.18*Math.abs(Math.sin(i*2.7));k.add(new T.ConeGeometry(.11,h,6),(x,y)=>y>.05?0xffe45c:0xff8a1e,{at:[Math.cos(a)*(r+h/2-.05),Math.sin(a)*(r+h/2-.05),0],rot:[0,0,a-PI/2],glow:1})}return k.geo()}),
 rballoon:once(()=>{const k=new Kit(),p=[];for(let i=0;i<=14;i++){const a=i/14*2.5;p.push([Math.max(.001,Math.sin(a)*1.05*(1+.1*Math.cos(a))),2.9+Math.cos(a)*1.2])}p.reverse();k.lathe((x,y,z,uv)=>{return stripes(10,0x6c4aa8,0x39324e)(x,y,z,uv)},p,{n:40});k.add(new T.PlaneGeometry(.55,.5),0xc9a14a,{at:[.35,3.1,1.0],rot:[-.1,.35,.2]});
  for(const x of[-.42,.42])for(const z of[-.34,.34])k.rod(DARK,[x,-.1,z],[x*1.25,2.05,z*1.3],.015,.015,{n:4});k.box(WOOD,0,-.42,0,1,.62,.8).box(DARK,0,-.15,0,1.08,.09,.88).box(DARK,0,-.7,0,1.08,.09,.88);for(const x of[-.3,0,.3])k.box(DARK,x,-.42,.405,.03,.5,.02);for(let i=0;i<4;i++)k.ball(0xf23a24,-.3+i*.2,-.05,.28,.1,{gloss:.5});return k.geo()}),
 gift:once(()=>{const k=new Kit(),p=[];for(let i=0;i<=12;i++){const a=i/12*2.7;p.push([Math.max(.001,Math.sin(a)*.42),.78+Math.cos(a)*.5])}p.reverse();k.lathe(stripes(8,0xfff6d8,0xffd23f),p,{n:32,gloss:.4});k.rod(CREAM,[0,.32,0],[0,.02,0],.008,.008,{n:4});k.box(0x36c9b4,0,-.2,0,.42,.38,.42).box(0xe8384f,0,-.2,0,.09,.39,.43).box(0xe8384f,0,-.2,0,.43,.39,.09).box(0x2aa896,0,-.02,0,.46,.08,.46);k.ball(0xe8384f,-.08,.05,0,[.09,.055,.05]).ball(0xe8384f,.08,.05,0,[.09,.055,.05]);return k.geo()}),
 parade:once(()=>{const k=new Kit();k.add(new T.SphereGeometry(1,14,10),0xffffff);return k.geo()})};
export const prop=n=>n==='cloud'?PROP.cloud():mesh(PROP[n](),n==='rballoon'||n==='gift'||n==='drum'?M2():M());

// ---------- the far world ----------
function bigTop(k,x,y,z,r,c1,c2){const n=16;k.lathe(stripes(n,c2,c1),[[r,0],[r*1.02,r*.42]],{n:n*3,m:new T.Matrix4().makeTranslation(x,y,z)});const p=[];for(let i=0;i<=8;i++){const t=i/8;p.push([r*1.14*(1-t)+.02,r*.4+r*.95*Math.pow(t,1.5)])}k.lathe(stripes(n,c2,c1),p,{n:n*3,m:new T.Matrix4().makeTranslation(x,y,z)});for(let i=0;i<n;i++){const a=(i+.5)/n*6.283;k.ball(GOLD,x+Math.sin(a)*r*1.12,y+r*.37,z+Math.cos(a)*r*1.12,r*.05,{lo:1,glow:.4})}
 k.rod(DARK,[x,y+r*1.2,z],[x,y+r*1.75,z],r*.02);k.add(new T.ConeGeometry(r*.12,r*.4,5),RED,{at:[x+r*.18,y+r*1.62,z],rot:[0,0,-PI/2]});k.box(0x3a1420,x,y+r*.2,z+r*1.0,r*.42,r*.42,.12)}
const islandGeo=v=>{const s=new Sculpt({h:v===2?1.6:.9,k:1.6,crisp:.5}),R=v===2?17:8,H=v===2?15:9,r=i=>{const q=Math.sin(v*31.7+i*17.77)*43758.5;return q-Math.floor(q)};
 const rock=(x,y,z)=>{const t=y+vnoise(x*.6,0,z*.6)*1.1;if(t>-.75)return mix3(rgb(0x5fae3e),rgb(0x9bd457),vnoise(x*.35+9,1,z*.35));return mix3(rgb(0x7a5a6a),rgb(0xc79a86),.5+.5*Math.sin(y*1.7+vnoise(x*.3,y*.3,z*.3)*5))};
 s.ball(rock,0,-1,0,R,1.9,R*.8);s.ball(rock,0,-H*.32,0,R*.78,H*.36,R*.62);s.ball(rock,R*.12,-H*.62,0,R*.46,H*.38,R*.4);s.ball(rock,-R*.1,-H*.95,0,R*.17,H*.3,R*.16);for(let i=0;i<6;i++){const a=i*1.05+v;s.ball(rock,Math.cos(a)*R*.72,-.9,Math.sin(a)*R*.56,R*.32,1.6+r(i),R*.3)}
 s.noise=(x,y,z)=>y<-1?(vnoise(x*.55,y*.55,z*.55)-.5)*1.7+(vnoise(x*1.4,y*.7,z*1.4)-.5)*.6:(vnoise(x*.4,2,z*.4)-.5)*.4;s.pad=1;s.ao=1.2;const k=s.kit;
 const tree=(x,z,q)=>{k.rod(0x7a4a2a,[x,.3,z],[x,2*q,z],.16*q,.1*q);for(let i=0;i<4;i++)k.ball([0xff9ec4,0x57a845,0xffc56b,0x3f9a52][(v+i>>1)%4],x+Math.sin(i*2.1)*.55*q,(2.2+i*.42)*q,z+Math.cos(i*2.1)*.55*q,(1.05-i*.12)*q,{mid:1,ao:(X,Y)=>.62+Y*.38})};
 if(v===0){bigTop(k,0,.7,0,4,RED,CREAM);tree(5.6,1.5,1);tree(-5.6,2,1.2);tree(4.6,-3,1.1)}else if(v===1){tree(-3,0,1.5);tree(1,-2.5,1.2);tree(3.8,1.6,1.3);tree(-5,2.4,.9);k.rod(CREAM,[.4,.6,2],[.4,6,2],.12);for(let i=0;i<5;i++)k.add(new T.ConeGeometry(.35,1,3),[GOLD,RED,TEAL][i%3],{at:[.95,5.6-i*.8,2],rot:[0,0,-PI/2]})}
 else{bigTop(k,0,.8,0,8.2,RED,CREAM);bigTop(k,-11.5,.4,2,3.2,TEAL,CREAM);bigTop(k,11.5,.4,2,3.2,0x6a3fc0,CREAM);for(let i=0;i<7;i++)tree(Math.cos(i*.9+.3)*13.4,Math.sin(i*.9+.3)*9.6,1+r(i)*.6);
  const fx=8.6,fy=8.2,fz=-6;for(const q of[-1,1])k.rod(0xe8d9b8,[fx+q*3,.6,fz],[fx,fy,fz],.18);k.add(new T.TorusGeometry(6,.18,8,48),0xfff0d6,{at:[fx,fy,fz]});for(let i=0;i<12;i++){const a=i/12*6.283;k.rod(0xfff0d6,[fx,fy,fz],[fx+Math.cos(a)*6,fy+Math.sin(a)*6,fz],.07,.07,{n:4});k.ball([RED,GOLD,TEAL][i%3],fx+Math.cos(a)*6,fy+Math.sin(a)*6-.5,fz,.62,{lo:1});k.ball(0xfff3c0,fx+Math.cos(a+.26)*6,fy+Math.sin(a+.26)*6,fz+.2,.17,{lo:1,glow:1})}}
 return s.build()};
export const ISLE=[0,1,2].map(v=>once(()=>islandGeo(v)));
const farBalloon=once(()=>{const k=new Kit(),p=[];for(let i=0;i<=12;i++){const a=i/12*2.55;p.push([Math.max(.001,Math.sin(a)*(1+.12*Math.cos(a))),1.5+Math.cos(a)*1.12])}p.reverse();k.lathe(stripes(12,0xffffff,0xffe2c0),p,{n:36});k.box(0x8a5a30,0,-.22,0,.32,.26,.32);for(const x of[-.14,.14])k.rod(DARK,[x,-.1,0],[x*2.6,.7,0],.012,.012,{n:3});return k.geo()});

export function farWorld(scene){const o=new T.Object3D(),W={};
 // cumulus banks: near ones frame the show, far ones pile up on the horizon
 const spots=[[],[],[]];const R=i=>{const q=Math.sin(i*127.1+3.3)*43758.5453;return q-Math.floor(q)};
 for(let i=0;i<72;i++){const far=i<46,a=far?i/46*6.283+R(i)*.1:0,d=far?150+R(i+7)*150:0,s=i%2?1:-1;spots[i%3].push(far?{x:Math.sin(a)*d,z:Math.cos(a)*d,y:-15+R(i+3)*12+(i%5===0?14:0),s:3.2+R(i+5)*3.8,v:0,r:R(i)*6}:{x:s*(30+R(i)*58),z:-(i-46)*10.6+50,y:-13+R(i+2)*10+(i%6===0?16:0),s:1.1+R(i+4)*1.8,v:2.4,r:R(i)*6})}
 W.clouds=spots.map((l,i)=>{const m=new T.InstancedMesh(cloudGeo[i](),cMat(),l.length);m.frustumCulled=false;m.userData.l=l;scene.add(m);return m});
 W.isles=[[0,-34,-64,-3,1.1],[1,31,-46,-6,1],[0,44,-128,2,1.5],[1,-58,-158,6,1.6],[1,-29,-215,-5,1.2],[0,60,-240,9,1.7]].map(([v,x,z,y,s],i)=>{const m=mesh(ISLE[v](),M2());m.position.set(x,y,z);m.scale.setScalar(s);m.rotation.y=i*.7-.4;m.userData.y=y;scene.add(m);return m});
 const h=W.hero=mesh(ISLE[2](),M2());h.position.set(17,2,-118);h.scale.setScalar(1.5);h.rotation.y=-.12;scene.add(h);
 const fb=W.fleet=new T.InstancedMesh(farBalloon(),clay({side:T.DoubleSide}),26);fb.frustumCulled=false;const cols=[0xff5a5f,0xffc94a,0x3cc7b6,0x8f6df0,0xff8fc0,0x5aa8ff],c=new T.Color();W.fl=[];for(let i=0;i<26;i++){W.fl.push({x:(R(i)-.5)*230,y:4+R(i+9)*52,z:-75-R(i+4)*150,s:2.4+R(i+2)*3.2,p:R(i)*9});fb.setColorAt(i,c.set(cols[i%6]))}scene.add(fb);
 W.step=(dt,t)=>{for(const m of W.clouds){m.userData.l.forEach((c,i)=>{if(c.v){c.z+=c.v*dt;if(c.z>70)c.z-=276}o.position.set(c.x,c.y,c.z);o.rotation.set(0,c.r,0);o.scale.setScalar(c.s);o.updateMatrix();m.setMatrixAt(i,o.matrix)});m.instanceMatrix.needsUpdate=true}
  W.isles.forEach((m,i)=>{m.position.z+=2.4*dt;if(m.position.z>70)m.position.z-=330;m.position.y=m.userData.y+Math.sin(t*.25+i*2)*.9});h.position.y=2+Math.sin(t*.2)*1.2;
  W.fl.forEach((b,i)=>{o.position.set(b.x+Math.sin(t*.07+b.p)*6,b.y+Math.sin(t*.23+b.p*3)*2,b.z);o.rotation.set(0,b.p,Math.sin(t*.4+b.p)*.05);o.scale.setScalar(b.s);o.updateMatrix();fb.setMatrixAt(i,o.matrix)});fb.instanceMatrix.needsUpdate=true};
 return W}
export{glowTex};
