/* The mines: three runaway cart rides through the inside of a mountain. Jump the gaps, duck the beams, grab the gold.
   Each shaft is a string of pieces (SHAFTS). You can't lose: a crash puts you back at the last lamp. The end of the line is a hole in the side of the mountain. */
import{THREE,Geo,Rig}from'./engine.js';
import{Rider}from'./models.js';
import{cartGeo}from'./world.js';
import{clamp,lerp,sm,noise,rng}from'./layout.js';
const OX=6000,OZ=0,OY=0;
/* f flat, u climb, d drop, w waves, g gap (width, step up), r rubble on the track, b beam overhead, k lamp: where you come back to,
   s a second track above with more gold on it (length, height), x collapsing trestle, e the end */
const SHAFTS=[
 {n:'Silver Lining',v:11.5,pal:[0x4a4a6e,0x6a6a92,0x2e2c4a],gem:0x7fd8ff,ore:0xdfe6f2,p:'f22 g5 f12 r f12 k u10,3 g6 f10 d14,5 f8 r f10 g7 f14 b f14 k s26,3.6 f10 g7,1.5 f10 w24 b f10 r f12 g8 k d18,7 f8 g7 f8 g7 f14 b f12 r f12 k u12,4 x20 f8 g8,-2 f12 s30,3.8 f10 b f10 r f10 g8 f12 d20,8 f10 e'},
 {n:'Wide Awake',v:13,pal:[0x6e4a34,0x966842,0x3a2620],gem:0xffb84a,ore:0xffd257,p:'f20 r f13 g7 f12 w22 k b f12 g8,2 f8 g8,2 f10 d20,9 f8 b f10 r f13 k x24 f6 g9 f12 s34,3.8 r f13 g8 f8 g8,-2 f12 k w30 b f10 b f10 r f13 g9 f10 u14,5 k f8 g9,-3 f8 g8 f8 x26 b f10 r f13 s36,4 g9 f12 d22,10 f8 r f13 g9 f10 e'},
 {n:'Gold Dust',v:14.5,pal:[0x7a3630,0xa8533a,0x3a1c24],gem:0xff6a5a,ore:0xffd257,p:'f20 g8 f10 r f13 b f10 g9 k d18,8 g9,2 f10 g9,2 f10 r f13 g9 f12 k x30 f6 b f9 b f9 r f13 s40,4 g10 f10 g10,-3 f12 k w36 r f13 g9 f9 b f9 g10 k u14,6 x28 g9 f8 r f13 g10,-4 f10 g9 f10 b f9 r f13 k s44,4 d26,12 f6 g10 f8 g10 f8 b f10 r f13 g11 f12 e'}];
export const NAMES=SHAFTS.map(s=>s.n);
function plan(sh,seed){const R=rng(seed),segs=[],ob=[],gold=[],lamps=[],P=s=>s.split(',').map(Number);let x=0,y=0,cur={pts:[[0,0]],k:0};const go=(l,f)=>{const n=Math.max(1,Math.round(l)),y0=y;for(let i=1;i<=n;i++)cur.pts.push([x+l*i/n,y0+f(i/n)]);x+=l;y=y0+f(1)},coin=(a,b,h,o=0)=>{for(let q=a;q<=b+.01;q+=1.7)gold.push([q,h(q),o])},yAt=(s,q)=>{const p=s.pts;for(let i=1;i<p.length;i++)if(p[i][0]>=q)return lerp(p[i-1][1],p[i][1],(q-p[i-1][0])/(p[i][0]-p[i-1][0]||1));return p[p.length-1][1]};
 for(const t of sh.p.split(' ')){const c=t[0],a=P(t.slice(1)||'0');const x0=x,y0=y;
  if(c==='f'){go(a[0],()=>0);if(a[0]>=10&&R()<.6)coin(x0+3,x-3,()=>y0+1.5)}
  else if(c==='u'){go(a[0],t=>a[1]*sm(0,1,t));coin(x0+2,x-2,q=>yAt(cur,q)+1.5)}else if(c==='d'){go(a[0],t=>-a[1]*sm(0,1,t));coin(x0+3,x-2,q=>yAt(cur,q)+1.5)}
  else if(c==='w'){const n=Math.round(a[0]/8);go(a[0],t=>1.5*Math.sin(t*n*Math.PI*2)*Math.sin(t*Math.PI));coin(x0+3,x-3,q=>yAt(cur,q)+1.6)}
  else if(c==='g'){segs.push(cur);x+=a[0];y+=a[1]||0;const s=(a[1]||0);coin(x0+.6,x-.4,q=>{const u=(q-x0)/a[0];return y0+s*u+2+Math.sin(u*3.14)*2.6});cur={pts:[[x,y]],k:0};go(5,()=>0)}
  else if(c==='r'){ob.push({k:'rock',x:x+1.5,y});coin(x-1.8,x+4.8,q=>y0+2.2+Math.sin(clamp((q-x0+2)/7,0,1)*3.14)*2);go(4,()=>0)}
  else if(c==='b'){ob.push({k:'beam',x:x+2.5,y});go(5,()=>0);gold.push([x0+2.5,y0+.7,0])}
  else if(c==='k'){lamps.push([x+1,y]);go(5,()=>0)}
  else if(c==='s'){const h=a[1];segs.push({pts:Array.from({length:Math.round((a[0]-9)/1.5)+1},(_,i)=>[x0+6+i*1.5,y0+h+Math.sin(i*.5)*.3]),k:1});coin(x0+7,x0+a[0]-5,()=>y0+h+1.5);gold.push([x0+a[0]-4,y0+h+2.4,1]);go(a[0]+15,()=>0);/* room to land after a big jump off the top track */ob.push({k:'rock',x:x0+a[0]*.62,y:y0})}
  else if(c==='x'){const n=cur;segs.push(n);cur={pts:[[x,y]],k:2};go(a[0],t=>-1.2*Math.sin(t*3.14));coin(x0+2,x-2,q=>yAt(cur,q)+1.5);segs.push(cur);cur={pts:[[x,y]],k:0};go(3,()=>0)}
  else if(c==='e'){go(34,()=>0)}}
 segs.push(cur);return{segs:segs.map(s=>({...s,a:s.pts[0][0],b:s.pts[s.pts.length-1][0]})),ob,gold,lamps,len:x-8,yAt}}
export function Mine(O){ /* O: scene, sfx(name,v), pop(a,b), over(shaft,gold,total,crashes) */
 const grp=new THREE.Group();grp.position.set(OX,OY,OZ);grp.visible=false;O.scene.add(grp);
 const uH={value:new THREE.Vector3()},uD={value:new THREE.Color(0x0c0a14)},uF={value:34};
 const mat=new THREE.ShaderMaterial({uniforms:{uH,uD,uF},vertexShader:'attribute vec3 color;varying vec3 vC,vP,vN;void main(){vC=color;vN=normal;vP=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:`uniform vec3 uH,uD;uniform float uF;varying vec3 vC,vP,vN;void main(){vec3 d=uH-vP;float l=length(d);vec3 n=normalize(vN);float k=max(0.,dot(n,d/l)*.6+.4)/(1.+l*l*.020);vec3 c=vC*(1.+2.1*k*vec3(1.,.86,.62));float f=smoothstep(uF*.7,uF*2.3,abs(vP.x-uH.x));gl_FragColor=vec4(mix(c,uD,f),1.);}`,side:THREE.DoubleSide});
 const glow=new THREE.ShaderMaterial({uniforms:{uH,uD,uF},vertexShader:'attribute vec3 color;varying vec3 vC,vP;void main(){vC=color;vec4 p=vec4(position,1.);\n#ifdef USE_INSTANCING\np=instanceMatrix*p;\n#endif\nvP=p.xyz;gl_Position=projectionMatrix*modelViewMatrix*p;}',fragmentShader:'uniform vec3 uH,uD;uniform float uF;varying vec3 vC,vP;void main(){gl_FragColor=vec4(mix(vC,uD,smoothstep(uF*.7,uF*2.3,abs(vP.x-uH.x))),1.);}'});
 let built=null,G=null,cart=null,rider=null,coins=null,boulder=null,planks=null;const M4=new THREE.Matrix4(),Q=new THREE.Quaternion(),E=new THREE.Euler(),P3=new THREE.Vector3(),S3=new THREE.Vector3();
 const mesh=(g,m)=>{const q=new THREE.Mesh(g.build(),m);grp.add(q);return q};
 function build(i){if(built&&built.i===i)return;if(built)for(const m of built.m){grp.remove(m);m.geometry.dispose()}const sh=SHAFTS[i],pl=plan(sh,11+i*7),R=rng(40+i),ms=[],lights=pl.lamps.map(l=>[l[0],l[1]+3.2,-1.6,1.3]);
  for(const s of pl.segs)if(s.k!==1)for(let x=s.a+7;x<s.b-3;x+=15)lights.push([x,pl.yAt(s,x)+3.4,-2.6,.9]);
  /* lantern light goes straight into the colours */const lit=(x,y,z)=>{let k=.16;for(const l of lights){const d=(l[0]-x)**2+(l[1]-y)**2*.8+(l[2]-z)**2;if(d<900)k+=l[3]*1.5/(1+d*.055)}return Math.min(1.5,k)};
  const bake=g=>{for(let q=0;q<g.p.length;q+=3){const k=lit(g.p[q],g.p[q+1],g.p[q+2]);g.c[q]*=k*1.1;g.c[q+1]*=k*.92;g.c[q+2]*=k*.86}return g};
  const mid=x=>{let y=0;for(const s of pl.segs)if(s.k!==1&&s.a<=x)y=pl.yAt(s,Math.min(x,s.b));return y},C=sh.pal,end=pl.len+30;
  /* the cavern: a rough back wall with seams of ore, a floor lost in the dark, a roof with teeth */
  for(let X=-24;X<end;X+=48){const g=new Geo(),st=2.4,f=(x,y)=>{const m=mid(clamp(x,0,pl.len)),n=noise(x*.09+i*30,y*.11),n2=noise(x*.3,y*.3+i),up=sm(9,17,y),dn=sm(-7,-15,y);return[x,m+y+(n2-.5)*1.4,-8.5-n*7+up*9+dn*6-(noise(x*.03,i*9)-.5)*8]};
   for(let x=X;x<X+48-.01;x+=st)for(let y=-16;y<18;y+=st){const a=f(x,y),b=f(x+st,y),c=f(x+st,y+st),d=f(x,y+st),n=noise(x*.12+5,y*.16+x*.03),v=noise(x*.07+y*.12,y*.05+7),col=v>.60&&v<.645?sh.ore:n<.38?C[2]:n<.62?C[0]:C[1];g.quad(a,b,c,d,col)}
   for(let k=0;k<9;k++){const x=X+R()*48,m=mid(clamp(x,0,pl.len)),up=R()<.55,h=1.5+R()*5,z=-3.5-R()*6,y=up?m+13+R()*2:m-12;g.cyl(up?.9+R()*.6:.02,up?.02:.8+R()*.7,h,R()<.5?C[0]:C[1],x,y+(up?-h/2:h/2),z,0,0,6)}
   /* old scaffolds and big quiet wheels */if(R()<.8){const x=X+8+R()*30,m=mid(clamp(x,0,pl.len)),z=-7;for(const s of[-2,2])g.rod([x+s,m-14,z],[x+s,m+9,z],.22,0x7a5a3c,.2,5);for(let k=0;k<6;k++)g.rod([x-2,m-12+k*4,z],[x+2,m-9.6+k*4,z],.12,0x8a6a46,.12,4);g.torus(2.6,.18,0x5a5058,x,m+9.5,z+.4,0,0,0,6.283,20,5);for(let k=0;k<4;k++)g.rod([x-Math.cos(k*.785)*2.6,m+9.5-Math.sin(k*.785)*2.6,z+.4],[x+Math.cos(k*.785)*2.6,m+9.5+Math.sin(k*.785)*2.6,z+.4],.09,0x5a5058,.09,4)}
   /* the tracks in this stretch */
   for(const s of pl.segs){if(s.b<X||s.a>X+48)continue;const p=s.pts;for(let k=1;k<p.length;k++){const a=p[k-1],b=p[k];if(a[0]<X||a[0]>=X+48)continue;if(s.k!==2){for(const z of[-.5,.5])g.rod([a[0],a[1],z],[b[0],b[1],z],.075,0xc4c2cc,.075,4);const n=Math.max(1,Math.round((b[0]-a[0])/1));for(let q=0;q<n;q++){const t=q/n;g.box(.26,.13,1.7,k%2?0x9a6f45:0x84603c,lerp(a[0],b[0],t),lerp(a[1],b[1],t)-.13,0)}}
     if(s.k===0&&k%5===1){const y=a[1]-.2;for(const z of[-.75,.75]){g.rod([a[0],y,z],[a[0]+(z>0?.3:-.3),y-13,z*1.8],.16,0x7a5636,.16,5);if(k+5<p.length)g.rod([a[0],y-.4,z],[p[k+4][0],p[k+4][1]-3.6,z*1.25],.09,0x6b4a30,.09,4)}g.rod([a[0],y-2.4,-.9],[a[0],y-2.4,.9],.12,0x6b4a30,.12,4)}else if(s.k===1&&k%4===1)for(const z of[-.7,.7])g.rod([a[0],a[1],z],[a[0],a[1]+9,z-2],.045,0x5a5058,.045,3)}
    if(s.k!==2)for(const[q,e]of[[p[0],-1],[p[p.length-1],1]])if(q[0]>=X&&q[0]<X+48&&q[0]>1)for(const z of[-.5,.5])g.rod([q[0],q[1],z],[q[0]+e*.9,q[1]+(z>0?.5:-.45),z],.07,0xe5803a,.05,4)}
   for(const o of pl.ob){if(o.x<X||o.x>=X+48)continue;if(o.k==='rock'){for(let q=0;q<7;q++)g.ball(.42+.2*(q%3),[0xa99a92,0x8a7c7a,0xc4b2a4][q%3],o.x-.6+(q%4)*.4,o.y+.18+(q>3?.45:0),-.6+(q*.41%1.2),1,.8,1,6)}else{for(const z of[-1.5,1.5])g.rod([o.x,o.y-.4,z],[o.x,o.y+4.6,z],.22,0x9a6f45,.2,5);g.rod([o.x,o.y+2.05,-1.7],[o.x,o.y+2.05,1.7],.30,0xd8a83a,.30,6);for(let q=-2;q<3;q++)g.box(.64,.30,.2,q%2?0x2a2430:0xf2c03a,o.x,o.y+2.05,q*.66,0,0,0);g.rod([o.x,o.y+2.3,0],[o.x,o.y+4.6,0],.2,0x9a6f45,.2,5)}}
   ms.push(mesh(bake(g),mat))}
  /* things that shine */const g=new Geo();for(const l of lights){const big=l[3]>1;g.ball(big?.30:.20,big?0xffe9a8:0xffd27a,l[0],l[1],l[2],1,1.25,1,7);g.cyl(.02,.24,.2,0x3a3040,l[0],l[1]+(big?.44:.32),l[2],0,0,6)}
  for(let k=0;k<pl.len/7;k++){const x=R()*pl.len,m=mid(x),y=m-7+R()*14,z=-6.5-R()*2,c=R()<.7?sh.gem:sh.ore;for(let q=0;q<3;q++){const a=(q-1)*.55+R()*.4,h=.7+R()*1.5;g.cyl(0,.24,h,c,x+q*.34,y+h/2,z,.35,a,5)}}ms.push(mesh(g,glow));
  /* daylight at the end */const w=new Geo(),ex=pl.len+12,ey=mid(pl.len);w.cyl(6,6,.3,0xfff6dc,ex,ey+3,0,0,1.5708,24);for(let k=0;k<14;k++){const a=k/14*6.283;w.ball(1.6,0xd9a86a,ex-.4,ey+3+Math.sin(a)*6.2,Math.cos(a)*6.2,.7,1,1,6)}ms.push(mesh(w,glow));
  /* gold, one draw */const c=new Geo();c.cyl(.40,.40,.12,0xffd257,0,0,0,1.5708,0,12);c.cyl(.27,.27,.14,0xfff0a8,0,0,0,1.5708,0,10);coins=new THREE.InstancedMesh(c.build(),glow,pl.gold.length);coins.frustumCulled=false;grp.add(coins);ms.push(coins);
  /* the planks of the falling trestles */const pk=new Geo();pk.box(.9,.12,1.8,0xa87a4c,0,-.12,0);for(const z of[-.5,.5])pk.box(1.02,.12,.12,0xc4c2cc,0,0,z);const list=[];for(const s of pl.segs)if(s.k===2)for(const q of s.pts)list.push({x:q[0],y:q[1],t:0});planks={list,m:new THREE.InstancedMesh(pk.build(),glow,Math.max(1,list.length))};planks.m.frustumCulled=false;grp.add(planks.m);ms.push(planks.m);
  if(!cart){cart=new Rig(cartGeo(new Geo(),0xa8643a),1,{hull:.02});cart.set(0,0,0,0);cart.group.rotation.order='YXZ';grp.add(cart.group);rider=new Rider('miner');cart.group.add(rider.g);const lamp=new Geo();lamp.ball(.12,0xfff6cc,0,0,0,1,1,1,7);const lm=new THREE.Mesh(lamp.build(),glow);lm.position.set(0,0,0);boulder=null}
  built={i,m:ms,...pl,mid,sh}}
 const coinK=(j)=>{const c=built.gold[j],on=!G||!G.got[j],s=on?(c[2]?1.9:1):.0001;coins.setMatrixAt(j,M4.compose(P3.set(c[0],c[1]+(on?Math.sin(T*3+c[0]*.4)*.08:0),0),Q.setFromEuler(E.set(0,T*2.6+c[0]*.3,0)),S3.setScalar(s)))};let T=0;
 const seg=(x,y,yp)=>{let b=null;for(const s of built.segs){if(x<s.a-.1||x>s.b+.1)continue;const h=built.yAt(s,x);if(yp>=h-.35&&y<=h+.02)if(!b||h>b.h)b={s,h}}return b};
 function spawn(){const l=[...built.lamps].reverse().find(l=>l[0]<=G.far)||[2,0];Object.assign(G,{x:l[0]+1,y:l[1],vy:0,v:built.sh.v*.6,on:null,st:'run',spin:0,duck:0,inv:1.1,coy:0,buf:0});const b=seg(G.x,G.y,G.y+.5);G.on=b?b.s:null}
 const crash=w=>{if(G.st!=='run'||G.inv>0)return;G.st='crash';G.ct=0;G.crashes++;G.vy=9;O.sfx('thud');O.pop(w,'')};
 return{start(i){build(i);G={i,t:0,x:3,y:0,vy:0,v:4,far:0,got:{},n:0,big:0,crashes:0,hold:false,cx:0,cy:2};spawn();G.x=3;G.v=5;grp.visible=true;for(const p of planks.list)p.t=0;for(let j=0;j<built.gold.length;j++)coinK(j);coins.instanceMatrix.needsUpdate=true},
  stop(){G=null;grp.visible=false},get on(){return!!G},get state(){return G},get plan(){return built},
  press(){if(!G)return;G.buf=.14;G.hold=true},release(){if(G)G.hold=false},
  step(dt,ix,iy,duck){if(!G)return null;T+=dt;G.t+=dt;const V=built.sh.v;if(G.st==='run'){const n=Math.max(1,Math.ceil(dt/.012)),h=dt/n;for(let q=0;q<n;q++){G.inv=Math.max(0,G.inv-h);G.buf=Math.max(0,G.buf-h);G.duck=lerp(G.duck,(duck||iy>.6)&&G.on?1:0,Math.min(1,h*18));
     let sl=0;if(G.on){sl=(built.yAt(G.on,G.x+.6)-built.yAt(G.on,G.x-.6))/1.2;G.coy=.10}else G.coy-=h;const want=clamp(V*(1-sl*.75)+ix*1.6,V*.82,V*1.45);G.v+=clamp(want-G.v,-7*h,8*h);
     if(G.buf>0&&G.coy>0){G.buf=0;G.coy=0;G.on=null;G.vy=12.4;G.y+=.05;O.sfx('jump');G.sp=1}
     const x0=G.x,yp=G.y;G.x+=G.v*h;if(G.on){if(G.x>G.on.b+.05){const nx=built.segs.find(s=>s!==G.on&&Math.abs(s.a-G.on.b)<.2);if(nx)G.on=nx;else{G.on=null;G.vy=Math.max(0,sl*G.v*.6)}}if(G.on){G.y=built.yAt(G.on,G.x);if(G.on.k===2)for(const p of planks.list)if(!p.t&&p.x<G.x-1.2&&p.x>G.x-9)p.t=.001}}
     else{G.vy-=(G.hold&&G.vy>0?17:33)*h;G.y+=G.vy*h;if(G.vy<=0){const b=seg(G.x,G.y,yp);if(b){G.on=b.s;G.y=b.h;G.vy=0;O.sfx('clank');G.sq=1;for(let k=0;k<6;k++)spark()}}if(G.y<built.mid(clamp(G.x,0,built.len))-9){G.inv=0;crash('Long way down')}}
     G.far=Math.max(G.far,G.x);
     for(const o of built.ob)if(Math.abs(o.x-G.x)<.85&&G.inv<=0){if(o.k==='rock'&&G.y<o.y+.95&&G.y>o.y-1)crash('Rubble!');if(o.k==='beam'&&G.y>o.y-.8&&G.y<o.y+1.6&&(G.duck<.5||!G.on))crash('Mind your head')}
     for(let j=0;j<built.gold.length;j++){const c=built.gold[j];if(!G.got[j]&&Math.abs(c[0]-G.x)<1.15&&Math.abs(c[1]-G.y-1.1)<1.5){G.got[j]=1;G.n+=c[2]?5:1;if(c[2])G.big++;O.sfx('coin',c[2]?2:G.n%6)}}}
    if(G.on&&(G.ck=(G.ck||0)-G.v*dt)<0){G.ck=2.6;O.sfx('click')}const l=built.lamps.find(l=>l[0]>G.lk&&l[0]<=G.x);if(G.lk===undefined)G.lk=0;if(l){G.lk=l[0];O.pop('Lamp','');O.sfx('lap')}
    if(G.x>=built.len+9){const r=[G.i,G.n,built.gold.reduce((a,c)=>a+(c[2]?5:1),0),G.crashes];O.over(...r);return null}}
   else{G.ct+=dt;G.vy-=26*dt;G.y+=G.vy*dt;G.x+=G.v*.3*dt;G.spin+=dt*9;if(G.ct>1.0){spawn();for(const p of planks.list)if(p.x>G.x-2)p.t=0}}
   /* draw */
   for(let j=0;j<built.gold.length;j++)if(Math.abs(built.gold[j][0]-G.x)<60)coinK(j);coins.instanceMatrix.needsUpdate=true;planks.list.forEach((p,j)=>{if(p.t)p.t+=dt;const f=p.t>.25?(p.t-.25)**2*16:0;planks.m.setMatrixAt(j,M4.compose(P3.set(p.x,p.y-f+(p.t&&p.t<.25?Math.sin(p.t*90)*.05:0),0),Q.setFromEuler(E.set(f*.12*(j%2?1:-1),0,f*.1)),S3.setScalar(1)))});planks.m.instanceMatrix.needsUpdate=true;
   const sl=G.on?Math.atan((built.yAt(G.on,G.x+.7)-built.yAt(G.on,G.x-.7))/1.4):clamp(G.vy*.035,-.5,.45);G.tilt=lerp(G.tilt||0,sl,Math.min(1,dt*14));G.sq=Math.max(0,(G.sq||0)-dt*5);cart.group.position.set(G.x,G.y+.06,0);cart.group.rotation.set(0,-1.5708,0);cart.group.rotation.x=G.tilt+(G.st==='crash'?-G.spin:0);cart.group.scale.set(1,1-G.sq*.14,1);cart.group.visible=!(G.inv>0&&G.inv<1&&Math.sin(G.t*40)>.2&&G.st==='run');
   const p=rider.p,d=G.duck,air=!G.on;p.hip.set(0,.52-d*.22,.18);p.lean=air?-.05:.12+d*1.25;p.fl.set(-.2,.55,-.45);p.fr.set(.2,.55,-.45);p.kl.set(-.2,1,-.4);p.kr.set(.2,1,-.4);if(air){p.hl.set(-.7,1.95,-.1);p.hr.set(.7,1.95,-.1)}else{p.hl.set(-.45,1.05-d*.2,-.55);p.hr.set(.45,1.05-d*.2,-.55)}rider.ease(dt,18);
   uH.value.set(G.x+4,G.y+2.2,1.2);if(G.on&&Math.random()<dt*9)spark();O.sparks(dt,OX,OY,OZ);return{x:OX+G.x,y:OY+G.y,z:OZ,yaw:-1.5708,speed:G.v}},
  meter(){return G?[`${built.sh.n} · ${G.n} gold · ${Math.min(100,Math.round(G.x/built.len*100))}%`,clamp(G.x/built.len,0,1)]:['',0]},label:()=>'Jump',
  camera(dt,pos,look){const k=1-Math.exp(-dt*6);G.cy=lerp(G.cy,Math.max(G.y,built.mid(clamp(G.x,0,built.len))-3),k);const tall=innerHeight>innerWidth,x=OX+G.x,y=OY+G.cy;if(tall){pos.set(x-9.5,y+6.4,OZ+12);look.set(x+7.5,y+1.2,OZ-1)}else{pos.set(x-3,y+4.8,OZ+15.5);look.set(x+6.5,y+1.4,OZ)}}};
 function spark(){O.spark(OX+G.x-.6,OY+G.y+.15,OZ+(Math.random()<.5?-.5:.5),-G.v*.35)}}
