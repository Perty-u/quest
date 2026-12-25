/* Cul-de-Slam, moved into the map: the house from the drone shot, the hoop on the garage roof, the van,
   the eleven players and their moves. Built from the stand-alone game; the rules and physics are the same.
   Everything in here is in feet, inside one group that is scaled down and set on the ground. */
import{THREE as T,U,GLSL,ink}from'./engine.js';
const{PI,sin,cos,abs,min,max,hypot,random:rnd}=Math;
const clamp=(v,a,b)=>max(a,min(b,v)),lerp=(a,b,t)=>a+(b-a)*t,pickOf=a=>a[rnd()*a.length|0];
const store={get(k,d){try{return JSON.parse(localStorage.getItem('cds-'+k))??d}catch{return d}},set(k,v){try{localStorage.setItem('cds-'+k,JSON.stringify(v))}catch{}}};

export function Hoops(O){ /* H: scene, x, y, z, k, sfx(name,v), pop(text,colour), hint(text), flash(), over(win,a,b), shot(), dunk() */
const group=new T.Group();group.position.set(O.x,O.y,O.z);group.scale.setScalar(O.k);group.visible=false;O.scene.add(group);
const scene=group;

/* ───────── materials that take the map's own light and haze ───────── */
const VS=`attribute vec3 color;varying vec3 vN,vW,vC;varying vec2 vU;void main(){vU=uv;vC=color;vec4 p=vec4(position,1.);vec3 n=normal;
#ifdef USE_INSTANCING
 p=instanceMatrix*p;n=mat3(instanceMatrix)*n;
#endif
#ifdef USE_INSTANCING_COLOR
 vC=instanceColor;
#endif
vec4 w=modelMatrix*p;vW=w.xyz;vN=normalize(mat3(modelMatrix)*n);gl_Position=projectionMatrix*viewMatrix*w;}`;
const FS=`${GLSL}
uniform vec3 uC;uniform vec2 uRep;varying vec3 vN,vW,vC;varying vec2 vU;
#ifdef MAP
 uniform sampler2D map;
#endif
void main(){vec3 n=normalize(vN);if(!gl_FrontFacing)n=-n;vec3 c=uC;
#ifdef MAP
 c*=texture2D(map,vU*uRep).rgb;
#endif
#ifdef VC
 c*=vC;
#endif
 gl_FragColor=vec4(mist(lit(c,dot(n,uSun),0.),vW),1.);}`;
const rgb=c=>{let s=String(c).slice(1);if(s.length<6)s=[...s.slice(0,3)].map(q=>q+q).join('');const n=parseInt(s.slice(0,6),16);return new T.Vector3((n>>16&255)/255,(n>>8&255)/255,(n&255)/255)};
const mk=(c,o={})=>{const d={},u=Object.assign({},U,{uC:{value:rgb(c)},uRep:{value:new T.Vector2(1,1)}});if(o.map){d.MAP=1;u.map={value:o.map};u.uRep.value=o.map.repeat}if(o.vc)d.VC=1;return new T.ShaderMaterial({uniforms:u,defines:d,vertexShader:VS,fragmentShader:FS,side:o.side??T.FrontSide})};
const mats={};const toon=(c,o)=>o?mk(c,o):mats[c]??=mk(c);
const tex=(w,h,f)=>{const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);const t=new T.CanvasTexture(c);t.anisotropy=4;return t};
const inkM=ink({hull:.04});
function mesh(g,m,p,x=0,y=0,z=0,o){const a=new T.Mesh(g,typeof m=='string'?toon(m):m);a.position.set(x,y,z);p?.add(a);if(o){const b=new T.Mesh(g,inkM);b.userData.hull=1;a.add(b)}return a}
const box=(w,h,d,c,x,y,z,p=group)=>mesh(new T.BoxGeometry(w,h,d),c,p,x,y,z);
/* join everything that moves together into one mesh per material, so a player costs a handful of draws, not eighty */
const vcM=mk('#ffffff',{vc:1}),mapMats=new Map(),keep=new Set();
function weld(o){for(const c of[...o.children])if(!c.isMesh||c.userData.live||keep.has(c))weld(c);
 const lots=new Map(),gone=[],HP=[],HN=[];
 for(const m of o.children){if(!m.isMesh||m.isInstancedMesh||m.userData.live||m.userData.hull||keep.has(m)||!m.material.uniforms?.uC)continue;if(m.children.some(c=>!c.userData.hull))continue;
  const u=m.material.uniforms,map=u.map?.value,key=map?map.source.uuid+m.material.side:'vc';let q=lots.get(key);if(!q){let mm=vcM;if(map){mm=mapMats.get(key);if(!mm){const t=map.clone();t.repeat.set(1,1);t.needsUpdate=true;mapMats.set(key,mm=mk('#ffffff',{map:t,side:m.material.side}))}}lots.set(key,q={m:mm,P:[],N:[],U:[],C:[]})}
  m.updateMatrix();const g=(m.geometry.index?m.geometry.toNonIndexed():m.geometry.clone()).applyMatrix4(m.matrix),P=g.attributes.position,N=g.attributes.normal,V=g.attributes.uv,rep=u.uRep.value,col=u.uC.value;
  for(let i=0;i<P.count;i++){q.P.push(P.getX(i),P.getY(i),P.getZ(i));q.N.push(N.getX(i),N.getY(i),N.getZ(i));q.U.push(V?V.getX(i)*(map?rep.x:1):0,V?V.getY(i)*(map?rep.y:1):0);if(map)q.C.push(1,1,1);else q.C.push(col.x,col.y,col.z)}
  if(m.children.length)for(let i=0;i<P.count;i++){HP.push(P.getX(i),P.getY(i),P.getZ(i));HN.push(N.getX(i),N.getY(i),N.getZ(i))}
  gone.push(m)}
 for(const m of gone)o.remove(m);
 const geo=(P,N,U_,C)=>{const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('normal',new T.Float32BufferAttribute(N,3));if(U_)g.setAttribute('uv',new T.Float32BufferAttribute(U_,2));if(C)g.setAttribute('color',new T.Float32BufferAttribute(C,3));return g};
 for(const q of lots.values()){const a=new T.Mesh(geo(q.P,q.N,q.U,q.C),q.m);a.userData.hull=1;o.add(a)}
 if(HP.length){const a=new T.Mesh(geo(HP,HN),inkM);a.userData.hull=1;o.add(a)}}

/* ───────── roster ───────── units are feet, stats 1–5 */
const SK='#f2c6a4',SK2='#e8b48e';
const txt=(g,s,x,y,px,c,o)=>{g.font=`${px}px "Alfa Slab One",Rockwell,serif`;g.textAlign='center';g.textBaseline='middle';if(o){g.strokeStyle=o;g.lineWidth=px*.16;g.lineJoin='round';g.strokeText(s,x,y)}g.fillStyle=c;g.fillText(s,x,y)};
const heart=(g,x,y,s)=>{g.beginPath();g.moveTo(x,y+s);g.bezierCurveTo(x-s*1.6,y-s*.3,x-s*.6,y-s*1.2,x,y-s*.35);g.bezierCurveTo(x+s*.6,y-s*1.2,x+s*1.6,y-s*.3,x,y+s);g.fill()};
const BOY={h:.56,hs:1.3,skin:SK,hair:'#5f402a',fringe:1,shirt:'#cf2b36',shorts:'#1d2743',shortsDraw(g){g.fillStyle='#fff';g.fillRect(0,60,128,22)},shoe:'#d6413c',sole:'#fff',sock:'#222',mouth:'grin',brow:'#4a3020'};
const R=[
{id:'varsity',n:'Varsity',t:'Team photo, front row, criss-cross. Still in that mode.',st:[3,4,4,4],sp:['Criss-Cross','Float on a slab of gym floor. Next shot can’t miss, be stolen or be blocked.','lotus',1],
 a:{skin:SK,hair:'#3a2519',buzz:1,tank:1,shirt:'#17171a',draw(g){g.fillStyle='#d0262c';g.fillRect(0,84,512,74);g.fillStyle='#17171a';txt(g,'LIONS',256,122,42,'#fff','#17171a')},shorts:'#17171a',shoe:'#8c8a84',sole:'#d8d4c8',sock:'#ddd',mouth:'flat',brow:'#3a2519'}},
{id:'catch',n:'Big Catch',t:'Youngest on the driveway. Biggest dunks by a mile. Won’t put the fish down.',st:[3,2,6,3],boom:1,sp:['Reel It In','Hook the rim and fly to it, or hook the ball right out of their hands.','reel',0],
 a:{h:.8,hs:1.16,skin:'#f6cbb0',hair:'#8d6b48',band:'#f4694c',swoop:1,tail:1,fish:1,shirt:'#f28d76',draw(g){g.fillStyle='#e67a63';g.fillRect(170,0,172,14);g.fillRect(240,0,32,128);g.fillStyle='#b9513f';for(let i=0;i<4;i++){g.beginPath();g.arc(256,34+i*27,5,0,7);g.fill()}},shorts:'#4f6f9c',shoe:'#f4f1ea',sole:'#f4694c',sock:'#fff',mouth:'grin',brow:'#6d4f35'}},
{id:'hoist',n:'The Hoist',t:'One dad, one toddler, zero need to jump.',st:[3,3,5,3],duo:'lift',sp:['Up, Up & Away','Dunk from anywhere on the driveway.','air',1],
 a:{skin:SK,hair:'#3b2a20',cap:'#6f9c86',capDraw(g){g.fillStyle='#7a4126';g.fillRect(206,150,100,52);g.fillStyle='#f0b469';g.fillRect(220,170,72,9)},shirt:'#262931',draw(g){g.fillStyle='#8fa9cc';g.fillRect(170,0,172,26);g.fillStyle='#191b21';g.fillRect(248,20,16,70)},shorts:'#5d7da5',shoe:'#8d8f94',sole:'#eee',mouth:'smile',brow:'#3b2a20'},
 k:{h:.5,hs:1.4,skin:'#f7cfb4',hair:'#b98d5f',curls:1,shirt:'#bfc2c8',draw(g){g.fillStyle='#c8242f';heart(g,236,70,17);heart(g,276,70,17);g.fillStyle='#eaa1a6';for(let i=0;i<6;i++)heart(g,206+i*20,112+(i%2)*12,6)},shorts:'#d3202e',shortsDraw(g){g.fillStyle='#fff';for(let i=0;i<14;i++)heart(g,(i*37)%128,18+(i*29)%96,5)},shoe:'#eaa8bc',sole:'#fff',sock:'#fff',mouth:'shout',brow:'#b98d5f'}},
{id:'deck',n:'Double Decker',t:'Socks, slides and a shot-caller upstairs. Hard to block.',st:[3,4,3,3],duo:'back',sp:['Gimme!','The upstairs half yanks the ball from anywhere.','magnet',0],
 a:{skin:SK,hair:'#4a3426',shirt:'#2f63b5',draw(g){g.fillStyle='#fff';g.beginPath();g.moveTo(256,56);g.lineTo(298,86);g.lineTo(290,128);g.lineTo(222,128);g.lineTo(214,86);g.fill();g.fillStyle='#2f63b5';g.beginPath();g.moveTo(226,92);g.lineTo(242,70);g.lineTo(256,86);g.lineTo(270,70);g.lineTo(286,92);g.fill();g.fillRect(230,104,52,8)},shorts:'#80807c',shoe:'#4c4a50',sole:'#333',slide:1,sock:'#fff',mouth:'ooh',brow:'#3b2a20'},k:BOY},
{id:'lift',n:'Special Delivery',t:'Turquoise cap below, red blur above. Slams arrive signed for.',st:[4,2,5,3],duo:'lift',sp:['Growth Spurt','Grow to double size for 7 seconds.','giant',0],
 a:{skin:SK2,hair:'#33241b',cap:'#19a9da',shirt:'#434c53',draw(g){g.fillStyle='#353d43';g.fillRect(248,14,16,44)},shorts:'#1b7fc4',shortsDraw(g){g.fillStyle='#f5f5f5';g.fillRect(0,0,128,40);g.fillStyle='#23262e';for(let i=0;i<5;i++)g.fillRect(0,38+i*9,128,5)},shoe:'#2b2523',sole:'#222',sandal:1,mouth:'ooh',brow:'#2b1d15'},k:BOY},
{id:'dead',n:'Deadpan',t:'Felt nothing. Documented everything.',st:[2,5,3,3],sp:['Selfie','Flash freezes the other player for 3 seconds.','freeze',0],
 a:{skin:SK,hair:'#2e211b',cap:'#2a5cb0',capDraw(g){g.fillStyle='#e0592c';g.fillRect(0,0,1024,50);g.fillStyle='#68bfe6';g.fillRect(0,64,1024,20);g.fillStyle='#16284f';g.fillRect(0,186,1024,70);g.fillStyle='#cdbb97';g.fillRect(490,0,534,256);g.fillRect(0,0,20,256)},brim:'#9c7c58',beard:'#3a2a22',shirt:'#3d4656',draw(g){g.fillStyle='#343c4a';for(let i=0;i<9;i++)g.fillRect((i*71)%512,30+(i*47)%200,60,12)},shorts:'#33363f',shoe:'#eee',sole:'#999',sock:'#222',mouth:'flat',lid:1,brow:'#2e211b'}},
{id:'henley',n:'Golden Henley',t:'Mostly here for the sunset. Occasionally scores.',st:[3,5,2,3],sp:['Golden Hour','The other player moves in slow motion for 5 seconds.','slow',0],
 a:{skin:'#f4ccb0',hair:'#5a4030',shirt:'#dcc08a',long:1,draw(g){g.fillStyle='#c9a96e';g.fillRect(248,0,16,150);g.fillRect(190,0,132,9);g.fillStyle='#fff8e6';for(let i=0;i<6;i++){g.beginPath();g.arc(256,20+i*23,5,0,7);g.fill()}},shorts:'#aec3d3',shoe:'#4a352a',sole:'#2c2320',sandal:1,mouth:'ooh',brow:'#4a3226'}},
{id:'lion',n:'Red Lion',t:'Hometown tee. Jogs like he means it.',st:[3,3,4,4],sp:['Roar','Blows the other player back and shakes the ball loose.','roar',0],
 a:{h:.95,skin:SK,hair:'#241a16',fringe:1,shirt:'#c41f2d',draw(g){txt(g,'Lions',256,78,52,'#161616','#f3f3f3')},shorts:'#1e1e22',shoe:'#ddd',sole:'#fff',sock:'#fff',mouth:'flat',brow:'#241a16'}},
{id:'flail',n:'The Flail',t:'Nobody knows where the arms are going. Least of all him.',st:[4,2,3,5],sp:['Flailnado','Spins for 4 seconds and steals on contact.','spin',0],
 a:{h:.95,skin:'#f4cdb4',hair:'#191513',fringe:1,shirt:'#1f57a8',draw(g){g.fillStyle='#b9d3b4';g.beginPath();g.ellipse(256,90,44,30,0,0,7);g.fill();g.fillStyle='#1f57a8';g.fillRect(228,84,56,12)},shorts:'#2b2b30',shoe:'#eee',sole:'#fff',sock:'#fff',mouth:'shout',brow:'#191513'}},
{id:'puddle',n:'Puddles',t:'Plays best soaked. Rain has never cancelled anything.',st:[5,3,2,4],sp:['Downpour','It pours. The other player slips for 7 seconds.','rain',0],
 a:{h:.82,hs:1.16,skin:SK,hair:'#231815',fringe:1,wet:1,shirt:'#2554bd',draw(g){g.fillStyle='#f1f1f5';g.fillRect(96,0,62,256);g.fillRect(354,0,62,256);g.fillRect(190,0,132,12);txt(g,'DUNK',256,88,38,'#fff','#12275c')},sleeve:'#f1f1f5',shorts:'#17171b',shortsDraw(g){g.fillStyle='#2554bd';g.fillRect(0,0,16,128)},shoe:'#b9bcc2',sole:'#333',sock:'#fff',watch:1,mouth:'grin',brow:'#231815'}},
{id:'blur',n:'The Blur',t:'Every photo of him is slightly out of focus.',st:[5,3,3,3],sp:['Zoomies','Ridiculous speed for 6 seconds.','zoom',0],
 a:{h:.82,hs:1.16,skin:SK2,hair:'#1e1512',fringe:1,shirt:'#1a1a1f',draw(g){g.fillStyle='#d0222f';g.fillRect(120,0,24,256);g.fillRect(368,0,24,256);g.fillStyle='#fff';g.fillRect(144,0,7,256);g.fillRect(361,0,7,256);txt(g,'2',256,92,78,'#fff')},shorts:'#1a1a1f',shortsDraw(g){g.fillStyle='#fff';g.fillRect(0,0,30,128);g.fillRect(98,0,30,128)},shoe:'#2d2d33',sole:'#eee',sock:'#fff',mouth:'smile',brow:'#1e1512'}}
];
const names=store.get('names',{});const nameOf=r=>names[r.id]||r.n;

/* ───────── characters ───────── */
function faceTex(s,ex){return tex(1024,512,(g)=>{
 g.fillStyle=s.skin;g.fillRect(0,0,1024,512);const X=256,Y=258,m=ex||s.mouth;
 g.fillStyle='#ec8f7a55';for(const d of[-1,1]){g.beginPath();g.ellipse(X+d*84,Y+44,26,17,0,0,7);g.fill()}
 if(s.beard){g.fillStyle=s.beard;g.beginPath();g.moveTo(X-150,Y-20);g.quadraticCurveTo(X-128,Y+66,X-78,Y+84);g.quadraticCurveTo(X-50,Y+46,X,Y+50);g.quadraticCurveTo(X+50,Y+46,X+78,Y+84);g.quadraticCurveTo(X+128,Y+66,X+150,Y-20);g.lineTo(X+160,Y+190);g.lineTo(X-160,Y+190);g.fill()}
 for(const d of[-1,1]){const x=X+d*50;g.fillStyle='#fff';g.strokeStyle='#2a1c18';g.lineWidth=6;g.beginPath();g.ellipse(x,Y-12,27,ex=='shout'?36:31,0,0,7);g.fill();g.stroke();
  const ly=m=='ooh'?-9:0;g.fillStyle=s.lid?'#5b5138':'#3d2c22';g.beginPath();g.arc(x-d*4,Y-9+ly,15,0,7);g.fill();g.fillStyle='#fff';g.beginPath();g.arc(x-d*4+5,Y-16+ly,5,0,7);g.fill();
  if(s.lid&&ex!='shout'){g.fillStyle=s.skin;g.fillRect(x-32,Y-50,64,31);g.fillStyle='#2a1c18';g.fillRect(x-30,Y-20,60,6)}
  g.strokeStyle=s.brow;g.lineWidth=13;g.lineCap='round';g.beginPath();const by=Y-60-(m=='shout'||m=='ooh'?10:0)+(s.lid?10:0);g.moveTo(x-26,by+(d<0?4:0));g.quadraticCurveTo(x,by-11,x+26,by+(d>0?4:0));g.stroke()}
 const my=Y+78;g.strokeStyle='#5c231e';g.lineWidth=7;g.fillStyle='#5c1a1c';
 if(s.beard){g.fillStyle=s.skin;g.beginPath();g.ellipse(X,my+4,34,12,0,0,7);g.fill();g.fillStyle='#5c1a1c'}
 if(m=='smile'){g.beginPath();g.arc(X,my-26,38,.5,PI-.5);g.stroke()}
 else if(m=='flat'){g.strokeStyle='#a8534b';g.lineWidth=9;g.beginPath();g.moveTo(X-25,my);g.lineTo(X+25,my);g.stroke()}
 else if(m=='grin'){g.beginPath();g.moveTo(X-44,my-16);g.quadraticCurveTo(X,my-6,X+44,my-16);g.quadraticCurveTo(X+30,my+34,X,my+34);g.quadraticCurveTo(X-30,my+34,X-44,my-16);g.fill();g.stroke();g.fillStyle='#fff';g.fillRect(X-32,my-9,64,14)}
 else{const r=m=='ooh'?17:34;g.beginPath();g.ellipse(X,my+4,r*(m=='ooh'?1:1.05),r*1.05,0,0,7);g.fill();g.stroke();if(m!='ooh'){g.fillStyle='#fff';g.fillRect(X-22,my-25,44,11);g.fillStyle='#e0686a';g.beginPath();g.ellipse(X,my+25,20,11,0,0,7);g.fill()}}
 if(s.wet){g.fillStyle='#bfe6ff';for(const[a,b]of[[-96,-30],[92,10],[-20,-92],[70,-80]]){g.beginPath();g.ellipse(X+a,Y+b,6,11,0,0,7);g.fill()}}
})}
const cap=(r,l)=>{const g=new T.CapsuleGeometry(r,l,4,10);g.translate(0,-l/2,0);return g};
const J=(p,x,y,z)=>{const g=new T.Group();g.position.set(x,y,z);p.add(g);return g};
function body(s){
 const root=new T.Group(),hip=J(root,0,2.75,0),b={root,hip,s,faces:{}},skin=toon(s.skin);root.scale.setScalar(s.h||1);
 b.torso=J(hip,0,0,0);
 const prof=[[.6,0],[.64,.35],[.66,.7],[.7,1.05],[.74,1.4],[.66,1.75],[.36,2.02]].map(p=>new T.Vector2(...p));
 const lg=new T.LatheGeometry(prof,24);{const q=lg.attributes.position,u=lg.attributes.uv;for(let i=0;i<q.count;i++)u.setY(i,q.getY(i)/2.02);lg.rotateY(PI)}
 const tm=mesh(lg,toon('#fff',{map:tex(512,256,(g,w,h)=>{g.fillStyle=s.shirt;g.fillRect(0,0,w,h);s.draw?.(g)})}),b.torso,0,0,0,1);tm.scale.z=.72;
 mesh(new T.SphereGeometry(.6,16,10),s.shorts,b.torso,0,0,0,1).scale.set(1.02,.55,.75);
 mesh(new T.CylinderGeometry(.24,.28,.4,10),skin,b.torso,0,2.05,0);
 const hd=b.head=J(b.torso,0,2.12,.04);hd.scale.setScalar(s.hs||1);
 b.face=mesh(new T.SphereGeometry(.8,32,24),toon('#fff',{map:b.faces['']=faceTex(s)}),hd,0,.68,0,1);b.face.scale.set(.92,1.02,.9);
 b.look=e=>{if(b.ex===e)return;b.ex=e;b.face.material.uniforms.map.value=b.faces[e]??=faceTex(s,e)};b.ex='';
 {const n=mesh(new T.SphereGeometry(.12,10,8),toon(s.skin),hd,0,.6,.74);n.scale.set(1,.9,1.1);n.receiveShadow=n.castShadow=false};
 for(const d of[-1,1])mesh(new T.SphereGeometry(.17,10,8),skin,hd,d*.74,.64,-.04,1).scale.x=.6;
 const hm=toon(s.hair);
 const dome=(r,len,tilt,m,y=.68)=>{const a=mesh(new T.SphereGeometry(r,28,14,0,PI*2,0,len),m,hd,0,y,0,1);a.rotation.x=tilt;return a};
 if(s.cap){dome(.83,1.75,-.42,hm).scale.set(.95,1,.95);
  const c=dome(.9,1.36,-.1,toon('#fff',{side:T.DoubleSide,map:tex(1024,256,(g,w,h)=>{g.fillStyle=s.cap;g.fillRect(0,0,w,h);s.capDraw?.(g);g.strokeStyle='#0003';g.lineWidth=5;for(let i=0;i<6;i++){g.beginPath();g.moveTo(85+i*171,0);g.lineTo(85+i*171,256);g.stroke()}})}),.76);c.scale.set(.96,.98,.98);
  const br=mesh(new T.CylinderGeometry(.62,.66,.07,20,1),s.brim||s.cap,hd,0,.98,.72,1);br.scale.z=.95;br.rotation.x=.16}
 else{dome(s.buzz?.84:.89,s.fringe?1.62:1.55,s.fringe?-.5:-.72,hm).scale.set(.95,1.03,.96);
  if(s.fringe)for(let i=-3;i<=3;i++){const f=mesh(new T.SphereGeometry(.22,8,6),hm,hd,i*.17,1.24-abs(i)*.05,.58-abs(i)*.07);f.scale.set(.8,s.wet?1.35:1,.55);f.rotation.z=i*.12+(s.wet?.3:0)}
  if(s.curls)for(let i=0;i<16;i++){const a=(i/15-.5)*PI*1.3+PI;mesh(new T.SphereGeometry(.25,8,6),hm,hd,sin(a)*.74,.35+(i%3)*.27,cos(a)*.66)}}
 if(s.band){const a=mesh(new T.TorusGeometry(.85,.075,8,28,PI),s.band,hd,0,.7,-.02,1);a.rotation.x=-.28;a.scale.set(1,1.06,2.6)}
 if(s.swoop)for(let i=0;i<7;i++){const f=mesh(new T.SphereGeometry(.24,8,6),i%3==1?toon('#b08a5c'):hm,hd,.5-i*.17,1.3-i*.055-(i>5?.12:0),.6-abs(i-3)*.07);f.scale.set(1,.75,.55);f.rotation.z=.4}
 if(s.tail){const q=mesh(new T.SphereGeometry(.34,12,10),hm,hd,0,.3,-.85,1);q.scale.set(.8,1.5,.7);q.rotation.x=.25;for(const d of[-1,1]){const l=mesh(new T.SphereGeometry(.2,8,6),hm,hd,d*.72,.42,.22);l.scale.set(.5,1.6,.7)}}
 const st=toon(s.sleeve||s.shirt),sh=s.shortsDraw?toon('#fff',{map:tex(128,128,(g,w,h)=>{g.fillStyle=s.shorts;g.fillRect(0,0,w,h);s.shortsDraw(g)})}):toon(s.shorts);
 b.arm=[];b.fore=[];b.hand=[];b.leg=[];b.shin=[];
 [1,-1].forEach((d,i)=>{const a=b.arm[i]=J(b.torso,d*.8,1.62,0);mesh(cap(.19,.85),skin,a,0,0,0,1);
  if(!s.tank)mesh(new T.CylinderGeometry(.27,.32,s.long?.95:.62,12),st,a,0,s.long?-.38:-.2,0,1),mesh(new T.SphereGeometry(.28,12,8),st,a,0,.06,0);
  const f=b.fore[i]=J(a,0,-.9,0);mesh(cap(.165,.75),s.long?st:skin,f,0,0,0,1);b.hand[i]=mesh(new T.SphereGeometry(.23,12,8),skin,f,0,-.98,0,1);
  if(s.watch&&!i)mesh(new T.TorusGeometry(.18,.06,6,14),'#15151a',f,0,-.72,0).rotation.x=PI/2;
  const l=b.leg[i]=J(hip,d*.33,-.1,0);mesh(cap(.24,1.05),skin,l,0,0,0);mesh(new T.CylinderGeometry(.33,.42,1.12,14),sh,l,0,-.42,0,1);
  const k=b.shin[i]=J(l,0,-1.22,0);mesh(cap(.2,1),skin,k,0,0,0,1);
  if(s.sock)mesh(new T.CylinderGeometry(.215,.215,s.slide?.5:.34,10),s.sock,k,0,s.slide?-.9:-1,0);
  const ft=mesh(new T.SphereGeometry(.3,14,10),s.sandal?skin:s.slide?s.sock:s.shoe,k,0,-1.2,.2,1);ft.scale.set(.85,.62,1.6);
  mesh(new T.BoxGeometry(.5,.1,1),s.sole,k,0,-1.36,.2);
  if(s.sandal||s.slide)for(const z of s.slide?[.34]:[.02,.42]){const q=mesh(new T.TorusGeometry(.25,.07,6,14,PI),s.shoe,k,0,-1.28,z);q.scale.z=s.slide?3:1.6}
 });
 if(s.fish){const th=mesh(cap(.08,.2),skin,b.hand[1],0,.3,.08,1);const q=b.fish=J(b.hand[0],0,0,0);mesh(new T.CylinderGeometry(.018,.018,.7,5),'#eeeeee',q,0,-.35,0);const z=J(q,0,-1.15,0);
  mesh(new T.SphereGeometry(.5,14,12),'#8f9a3c',z,0,0,0,1).scale.set(.34,1,.62);mesh(new T.SphereGeometry(.44,12,10),'#e9a24c',z,0,.02,.09).scale.set(.33,.85,.55);const t=mesh(new T.ConeGeometry(.3,.45,4),'#6f7a2e',z,0,-.62,0,1);t.scale.x=.25;mesh(new T.ConeGeometry(.2,.4,4),'#6f7a2e',z,0,.05,-.3).scale.x=.25;for(const d of[-1,1]){mesh(new T.SphereGeometry(.09,8,8),'#ffffff',z,d*.13,.3,.12);mesh(new T.SphereGeometry(.05,8,8),'#15151a',z,d*.2,.3,.13)}}
 return b}
const fq=new T.Quaternion(),fe=new T.Euler();
function makeChar(r){const a=body(r.a),c={r,a,duo:r.duo,g:new T.Group()};c.g.add(a.root);
 if(r.duo){const k=c.k=body(r.k);k.root.scale.setScalar(r.k.h);const h=J(a.torso,0,0,0);h.add(k.root);
  r.duo=='lift'?k.root.position.set(.85,2.35,.95):k.root.position.set(0,1.15,-.62)}
 c.b=c.k&&c.duo=='lift'?c.k:a;c.ph=0;c.reach=c.duo?(c.duo=='lift'?8.6:8):7*(r.a.h||1);return c}
const chars={};const charOf=r=>{let c=chars[r.id];if(!c){c=chars[r.id]=makeChar(r);for(const b of[c.a,c.k])if(b){keep.add(b.face);/* the hands are asked where they are: leave a marker behind when the mesh is joined up */b.hand.forEach((h,i)=>{if(h.children.some(q=>!q.userData.hull))return;const o=new T.Object3D();o.position.copy(h.position);h.parent.add(o);b.hand[i]=o})}weld(c.g)}return c};

/* pose: every joint eases toward a target, so anything can blend into anything */
const ease=(o,ax,v,k)=>o.rotation[ax]+=(v-o.rotation[ax])*k;
function setArm(b,i,x,z,e,k){const d=i?-1:1;ease(b.arm[i],'x',x,k);ease(b.arm[i],'z',z*d,k);ease(b.fore[i],'x',e,k)}
function setLeg(b,i,x,n,z,k,f=0){ease(b.shin[i],'z',f*(i?-1:1),k);ease(b.leg[i],'x',x,k);ease(b.shin[i],'x',n,k);ease(b.leg[i],'z',z*(i?-1:1),k)}
function pose(c,act,sp,t,dt){
 const k=1-Math.exp(-dt*16),a=c.a,run=min(1,sp/9);c.ph+=dt*(3+sp*1.05);const s=sin(c.ph),v=c.b;
 let bob=abs(cos(c.ph))*.16*run+sin(t*3)*.03,lean=run*.2,hy=0;
 if(act=='lotus')for(const i of[0,1])setLeg(a,i,-1.5+i*.12,0,.85,k,-2.05);
 else if(act=='dunk'||act=='hang')for(const i of[0,1])setLeg(a,i,-1.15+i*.6+(act=='hang'?sin(t*9)*.35:0),1.5,.2,k);
 else if(act=='jump'||act=='shoot')for(const i of[0,1])setLeg(a,i,.15,.45+i*.4,.08,k);
 else if(act=='charge'){for(const i of[0,1])setLeg(a,i,-.65,1.15,.15,k);hy=-.38}
 else if(act=='guard'){for(const i of[0,1])setLeg(a,i,-.45+(i?-s:s)*.6*run,.75,.28,k);hy=-.22}
 else if(act=='dance'){const q=sin(t*11);setLeg(a,0,-.2-max(0,q),.4+max(0,q)*1.4,.1,k);setLeg(a,1,-.2-max(0,-q),.4+max(0,-q)*1.4,.1,k);bob=abs(q)*.35}
 else if(act=='slip')for(const i of[0,1])setLeg(a,i,-1.4+i*.3,.3,.3,k);
 else{setLeg(a,0,s*run*1.05,max(0,-cos(c.ph))*1.5*run+.05,.03,k);setLeg(a,1,-s*run*1.05,max(0,cos(c.ph))*1.5*run+.05,.03,k)}
 a.hip.position.y+=(2.75+bob+hy-a.hip.position.y)*k;
 ease(a.torso,'x',act=='dunk'?.25:act=='guard'?.28:act=='slip'?-.5:lean,k);ease(a.torso,'z',act=='dance'?sin(t*5.5)*.22:act=='stun'?sin(t*7)*.12:0,k);ease(a.head,'x',act=='charge'||act=='shoot'?-.35:act=='slip'?.4:-lean*.8,k);ease(a.head,'z',act=='stun'?sin(t*6)*.3:act=='dance'?sin(t*5.5)*.2:0,k);
 const arms=b=>{const A=(...q)=>{setArm(b,0,...q,k);setArm(b,1,...q,k)};
  if(act=='lotus')A(-2.9,.35+sin(t*3)*.1,-.35);else if(act=='charge')A(-2.15,.12,-1.1);else if(act=='shoot'){setArm(b,1,-2.85,.05,-.1,k);setArm(b,0,-2.4,.5,-.3,k)}
  else if(act=='dunk'){setArm(b,1,-2.95,.05,0,k);setArm(b,0,-1.2,.7,-.4,k)}else if(act=='hang'||act=='jump')A(-3.02,.08,-.05);
  else if(act=='guard')A(-.8+sin(t*9)*.15,1.15,-.5);else if(act=='swipe'){setArm(b,1,-1.5+sin(t*30)*.5,.2,-.1,k);setArm(b,0,-.9,.8,-.4,k)}
  else if(act=='spin')A(0,1.6+sin(t*25)*.3,0);else if(act=='dance'&&b.fish){setArm(b,0,-2.1+sin(t*11)*.15,.8,-.2,k);setArm(b,1,-1.45,-.25,-1.75+sin(t*11)*.12,k)}
  else if(act=='dance'){const q=sin(t*11);setArm(b,0,-2.7,.5+q*.4,-.5,k);setArm(b,1,-2.7,.5-q*.4,-.5,k)}
  else if(act=='slip')A(-2.2+sin(t*28)*.5,1,-.2);else if(act=='stun')A(.1,.15,-.1);
  else if(act=='drib'){setArm(b,1,-.75+c.db*.35,.12,-.75+c.db*.4,k);setArm(b,0,s*.5*run-.3,.45,-.9,k)}
  else{setArm(b,0,-s*run,.1,-.35-run*1.1,k);setArm(b,1,s*run,.1,-.35-run*1.1,k)}};
 if(c.duo=='lift'){for(const i of[0,1]){setArm(a,i,-2.7,i?-.5:.08,-.05,k);setLeg(c.k,i,-.25+sin(t*8+i*3)*.25*(run+.2),.4,.08,k)}arms(c.k);ease(c.k.torso,'x',0,k);ease(c.k.head,'z',sin(t*4)*.1,k)}
 else{arms(a);if(c.k){for(const i of[0,1]){setLeg(c.k,i,-1.5,1.45,.32,k);act=='dance'||act=='hang'||act=='jump'||act=='spin'?setArm(c.k,i,-2.8,.3+sin(t*14+i)*.3,-.2,k):setArm(c.k,i,-1.15,-.1,-.55,k)}ease(c.k.torso,'x',.18,k);ease(c.k.head,'z',sin(t*4)*.12,k)}}
 const e=act=='stun'||act=='slip'?'ooh':act=='dance'||act=='dunk'||act=='hang'||act=='spin'?(c.r.id=='dead'?'':'shout'):'';a.look(e);c.k?.look(e);
 if(a.fish){c.g.updateMatrixWorld();a.hand[0].getWorldQuaternion(fq).invert();a.fish.quaternion.setFromEuler(fe.set(sin(t*5)*.18-run*.5,c.g.rotation.y+.9,sin(t*7+1)*.22)).premultiply(fq)}}

/* ───────── the house, as seen from the drone ───────── */
const siding=tex(64,64,g=>{g.fillStyle='#b9b3aa';g.fillRect(0,0,64,64);g.fillStyle='#98928a';g.fillRect(0,28,64,4);g.fillRect(0,60,64,4)});siding.wrapS=siding.wrapT=T.RepeatWrapping;
const wall=(w,h,d,x,y,z)=>{const t=siding.clone();t.repeat.set(1,h/1.6);return box(w,h,d,toon('#fff',{map:t}),x,y,z)};
const shin=tex(512,512,g=>{g.fillStyle='#6d6461';g.fillRect(0,0,512,512);for(let y=0;y<32;y++)for(let x=0;x<17;x++){g.fillStyle=`rgba(${rnd()<.5?'30,24,24':'160,148,140'},${rnd()*.22})`;g.fillRect(x*32-(y%2)*16,y*16,31,15)}g.fillStyle='#3a323466';for(let y=0;y<32;y++)g.fillRect(0,y*16+14,512,2)});
const slab=(x,w,z1,y1,z2,y2)=>{const L=hypot(z1-z2,y1-y2),a=box(w,.5,L,toon('#fff',{map:shin}),x,(y1+y2)/2,(z1+z2)/2);a.rotation.x=Math.asin((y2-y1)/L);return a};
const stone=tex(128,256,g=>{g.fillStyle='#7c6a58';g.fillRect(0,0,128,256);for(let y=0;y<13;y++)for(let x=0;x<4;x++){g.fillStyle=pickOf(['#a28a6e','#8f7a66','#b59c7d','#77685c','#9b8b7b']);g.fillRect(x*36-(y%2)*18+2,y*20+2,32,16)}});
const glass=toon('#33404a'),trim='#e9e4da',FAC={y:8.75,z:1.1,by:15.2,bz:-14};
// garage
wall(24,8.6,14,0,4.3,-7);slab(0,26.4,FAC.z,FAC.y,FAC.bz,FAC.by);box(26.4,.55,.2,trim,0,FAC.y-.1,FAC.z+.15);
for(const x of[-5.4,5.4]){box(9,7,.25,'#efebe4',x,3.5,.05);for(let i=1;i<4;i++)box(9,.08,.06,'#bdb6ab',x,i*1.75,.2)}
for(const[x,w]of[[-11.1,2.2],[0,1.6],[11.1,2.2]]){box(w,5.6,1,toon('#fff',{map:stone}),x,2.8,.25);box(w,1.9,.6,trim,x,6.6,.15);if(x){box(.45,.8,.4,'#222',x,6.5,.6);box(.3,.45,.45,'#ffdf8a',x,6.45,.62)}}
// upper storey behind the garage, then the taller right wing
wall(21,7,10,-1.5,14.5,-19);box(3,1.5,.2,glass,.5,16.6,-13.9);slab(-1.5,23,-12.6,18.2,-26,24.5);slab(5,11,-17,20.6,-30,27);
wall(22,19,16,21,9.5,-16);slab(21,24,-7,19,-24,25.5);
for(const x of[14.6,20.2]){box(5,3.6,.3,trim,x,14.8,-7.95);box(4.4,3,.3,glass,x,14.8,-7.85)}
slab(19,15,1,8.6,-8,11);box(13,.5,8,'#a79f95',19,.5,-3.5);for(const x of[13.6,25])box(.6,8,.6,trim,x,4.3,.2);box(3,6.6,.3,'#4d2f27',15,3.8,-7.9);box(4.5,.3,1.5,'#8b5f48',20.5,2,-5);box(4.5,1.8,.25,'#8b5f48',20.5,3,-5.8);
box(6,5,3.4,'#e6e1d8',19,27,-24);box(6.4,.5,3.8,'#b9b2a6',19,29.6,-24);box(.2,20,.2,'#d8d8d8',22.5,34,-23);box(4,.14,.14,'#d8d8d8',22.5,41,-23);box(2.6,.14,.14,'#d8d8d8',22.5,39.4,-23);
// ground
const flat=(g,m,x,y,z)=>{const a=mesh(g,m,scene,x,y,z);a.rotation.x=-PI/2;a.castShadow=false;return a};
const grass=tex(256,256,g=>{g.fillStyle='#78a84a';g.fillRect(0,0,256,256);for(let i=0;i<900;i++){g.fillStyle=pickOf(['#86b654','#6a9a41','#92bf5c']);g.fillRect(rnd()*256,rnd()*256,3,6)}});grass.wrapS=grass.wrapT=T.RepeatWrapping;grass.repeat.set(5,5);
flat(new T.CircleGeometry(46,40),toon('#fff',{map:grass}),3,.02,14);
const SC=76;flat(new T.CircleGeometry(38.5,56),'#8b898a',0,.05,SC);
flat(new T.RingGeometry(38.3,39.2,64),'#d9d3c6',0,.09,SC);
flat(new T.CircleGeometry(1.5,18),'#55524f',3,.1,56);flat(new T.PlaneGeometry(1,17),'#d8d5cd',-.5,.08,64).rotation.z=.25;
const DW=24,DL=38,PX=40,HZ=3.5;
const drive=tex(DW*PX,DL*PX,(g,w,h)=>{g.fillStyle='#cbbcab';g.fillRect(0,0,w,h);for(let i=0;i<2600;i++){g.fillStyle=rnd()<.5?'#b9a99822':'#e6dccd33';g.beginPath();g.arc(rnd()*w,rnd()*h,rnd()*26,0,7);g.fill()}
 g.fillStyle='#93857788';for(const z of[12.5,25,36.8])g.fillRect(0,z*PX,w,5);g.fillRect(w/2-2,0,5,h);
 const X=x=>(x+12)*PX,chalk=(c,f)=>{for(let i=0;i<3;i++){g.save();g.translate(rnd()*5-2,rnd()*5-2);g.strokeStyle=c;g.globalAlpha=.6;g.lineWidth=8;g.setLineDash([50+rnd()*60,3+rnd()*4]);g.lineCap='round';g.beginPath();f();g.stroke();g.restore()}};
 chalk('#fff',()=>{g.moveTo(X(-11.5),40);g.lineTo(X(-11.5),HZ*PX+9*PX);g.arc(X(0),HZ*PX,14.6*PX,PI-.67,.67,true);g.moveTo(X(11.5),40);g.lineTo(X(11.5),HZ*PX+9*PX)});
 chalk('#ffd9ea',()=>{g.rect(X(-4.5),20,9*PX,12*PX);g.moveTo(X(3.2),12.5*PX);g.arc(X(0),12.5*PX,3.2*PX,0,PI)});
 const star=(x,y,r,c)=>chalk(c,()=>{for(let i=0;i<6;i++)g[i?'lineTo':'moveTo'](x+sin(i*PI*.8)*r,y-cos(i*PI*.8)*r)});star(X(-9),32*PX,52,'#ffe56b');
 chalk('#9fe0ff',()=>{g.arc(X(9),31*PX,44,0,7);for(let i=0;i<8;i++){g.moveTo(X(9)+cos(i*.785)*56,31*PX+sin(i*.785)*56);g.lineTo(X(9)+cos(i*.785)*80,31*PX+sin(i*.785)*80)}});
 g.globalAlpha=.85;txt(g,'LOSER’S OUTS',X(0),29.6*PX,62,'#fff');g.globalAlpha=1});
const driveM=flat(new T.PlaneGeometry(DW,DL),toon('#fff',{map:drive}),0,.13,DL/2);
{const w=new T.Shape();w.moveTo(12,-6);w.quadraticCurveTo(14,-6,15.5,1);w.lineTo(19,1);w.quadraticCurveTo(17.5,-11,12,-12);flat(new T.ShapeGeometry(w),'#d8d2c6',0,.1,0)}
// hoop: 8 ft rim, bolted to the middle of the garage roof
const H=new T.Vector3(0,8,HZ),RR=1.02,BR=.48,hoop=new T.Group();scene.add(hoop);
const BB={x0:-2.5,x1:2.5,y0:7.5,y1:11.3,z0:1.75,z1:2};
box(5,3.8,.22,toon('#fff',{map:tex(512,384,g=>{g.fillStyle='#f4f4f0';g.fillRect(0,0,512,384);g.strokeStyle='#22222a';g.lineWidth=20;g.strokeRect(10,10,492,364);g.strokeStyle='#d0222f';g.lineWidth=16;g.strokeRect(166,170,180,140)})}),0,9.4,1.88,hoop);
for(const x of[-1.7,1.7]){const a=box(.3,.3,6.4,'#8a6a4c',x,10.6,-1.2,hoop);a.rotation.x=.12;const b=box(.3,3,.3,'#8a6a4c',x,10,.9,hoop);b.rotation.x=-.5}
const rim=J(hoop,0,8,2);{const a=mesh(new T.TorusGeometry(RR,.085,8,32),'#f0532d',rim,0,0,HZ-2);a.rotation.x=PI/2;box(.7,.3,.5,'#f0532d',0,-.05,.2,rim)}
const net=(()=>{const v=[],n=12,row=[[RR,0],[.86,-.5],[.66,-1],[.56,-1.5]];for(let j=0;j<3;j++)for(let i=0;i<n;i++){const A=(i+(j%2)/2)/n*PI*2;for(const d of[-.5,.5]){const B=A+d/n*PI*2;v.push(sin(A)*row[j][0],row[j][1],cos(A)*row[j][0],sin(B)*row[j+1][0],row[j+1][1],cos(B)*row[j+1][0])}}
 const g=new T.BufferGeometry(),pos=[];for(let i=0;i<v.length;i+=6){const a=new T.Vector3(v[i],v[i+1],v[i+2]),b=new T.Vector3(v[i+3],v[i+4],v[i+5]);const m=a.clone().add(b).multiplyScalar(.5);pos.push([a,b,m])}
 const N=new T.InstancedMesh(new T.CylinderGeometry(.03,.03,1,5),toon('#fff'),pos.length),M=new T.Matrix4(),q=new T.Quaternion(),up=new T.Vector3(0,1,0);pos.forEach(([a,b,m],i)=>{const d=b.clone().sub(a),l=d.length();q.setFromUnitVectors(up,d.normalize());N.setMatrixAt(i,M.compose(m,q,new T.Vector3(1,l,1)))});N.position.z=HZ-2;rim.add(N);return N})();
// the van: dark green, roof rack of memories, parked on the lawn
const van=J(scene,14.6,0,13);van.rotation.y=-.06;
const VG='#1f4a41',VB={x0:11.2,x1:18,y0:0,y1:6.9,z0:4.4,z1:21.6},lamps=[];
{const b=(w,h,d,c,x,y,z)=>box(w,h,d,c,x,y,z,van);const sh=new T.Shape();[[-8.6,1.3],[-8.6,3.4],[-7.2,3.9],[-5.2,6.7],[8.3,6.9],[8.6,6.4],[8.6,1.3]].forEach(([x,y],i)=>sh[i?'lineTo':'moveTo'](x,y));
 const g=new T.ExtrudeGeometry(sh,{depth:6.1,bevelEnabled:true,bevelSize:.2,bevelThickness:.2,bevelSegments:2});g.translate(0,0,-3.05);g.rotateY(-PI/2);mesh(g,VG,van,0,0,0);
 for(const s of[-1,1]){for(const[z,l]of[[-3.3,2.6],[.2,3.2],[4.2,3.4],[7.3,1.7]])b(.1,1.75,l,glass,s*3.27,5.2,z);b(.12,.9,17,'#5a7f77',s*3.25,2.2,0);for(const z of[-5.4,5.4]){const w=mesh(new T.CylinderGeometry(1.25,1.25,.9,20),'#1c1c1f',van,s*2.85,1.25,z);w.rotation.z=PI/2;const h=mesh(new T.CylinderGeometry(.7,.7,.96,14),'#c9ccd0',van,s*2.87,1.25,z);h.rotation.z=PI/2}
  lamps.push(b(.5,1.5,.15,toon('#d4262c',{own:1}),s*2.9,3.3,8.82));lamps.push(b(.9,.6,.15,toon('#ffe9b0',{own:1}),s*2.4,2.8,-8.85));b(2.5,1.8,.1,glass,s*1.4,5.3,8.8);b(.6,.8,.35,'#222',s*3.6,4.3,-5.6)}
 b(.08,5,.1,'#12302a',0,4.1,8.82);b(6.5,.6,.5,'#c9ccd0',0,1.4,9);b(6.5,.6,.5,'#c9ccd0',0,1.4,-9);b(1.5,.7,.1,'#f3f3ee',-.0,2.3,8.86);const ws=b(5.6,3,.1,glass,0,5.25,-6.28);ws.rotation.x=.62}
// the red car at the curb
{const c=J(scene,-21,0,47);c.rotation.y=.85;const b=(w,h,d,k,x,y,z)=>box(w,h,d,k,x,y,z,c);b(5.8,1.9,15,'#a81f33',0,2,0);b(5,1.7,7.6,glass,0,3.7,-.3);b(5.1,.25,6.4,'#a81f33',0,4.6,-.3);for(const x of[-2.6,2.6])for(const z of[-4.6,4.6])mesh(new T.CylinderGeometry(1.1,1.1,.7,16),'#1c1c1f',c,x,1.1,z).rotation.z=PI/2}
// lamp post, shrubs, trees
box(.35,9,.35,'#2a2a2c',22,4.5,32);box(1,1.4,1,'#ffe9ad',22,9.6,32);
const inst=(g,c,list,vary=.12)=>{const m=new T.InstancedMesh(g,toon(c),list.length),o=new T.Object3D(),k=new T.Color();list.forEach(([x,y,z,sx,sy,r=0],i)=>{o.position.set(x,y,z);o.scale.set(sx,sy,sx);o.rotation.y=r;o.updateMatrix();m.setMatrixAt(i,o.matrix);m.setColorAt(i,k.setScalar(1-vary+rnd()*vary*2))});m.frustumCulled=false;scene.add(m)};
let sd=7;const sr=()=>(sd=sd*16807%2147483647)/2147483647;
{const cone=[],trunk=[],blob=[],bush=[];const spruce=(x,z,h)=>{trunk.push([x,h*.1,z,h*.02,h*.2]);for(let i=0;i<6;i++){const f=i/6;cone.push([x,h*(.2+f*.66),z,h*.235*(1-f*.83),h*.27,sr()*6])}};
 spruce(-25,16,38);spruce(-33,4,30);spruce(37,10,36);spruce(30,22,24);
 for(const[x,z,s]of[[-15,3,2.2],[-17.5,7,2.6],[-14.6,9,1.7],[-15.5,14,2],[15,2.4,.9],[17,2.6,1.1],[19.5,2.6,1],[22,2.6,1.2],[24,28,2.6],[28,27,2.4],[26,31,2]])bush.push([x,s*.7,z,s,s*.85,sr()*6]);
 inst(new T.ConeGeometry(1,1,9),'#3d6b45',cone);inst(new T.CylinderGeometry(.6,1,1,7),'#6b4c38',trunk);inst(new T.IcosahedronGeometry(1,1),'#6f9f45',blob,.2);inst(new T.IcosahedronGeometry(1,1),'#4f7f3d',bush)}
const slabM=new T.Group();slabM.userData.live=1;scene.add(slabM);slabM.visible=false;
mesh(new T.BoxGeometry(4.4,.35,3.6),toon('#fff',{map:tex(256,256,g=>{for(let i=0;i<8;i++)for(let j=-1;j<3;j++){g.fillStyle=pickOf(['#d99a4e','#c98840','#e3a95f','#d2924a']);g.fillRect(i*32,j*110+(i%3)*37,31,109)}g.fillStyle='#2f6f78';g.fillRect(196,0,18,256)})}),slabM,0,0,0,1);

/* ───────── ball and sparks ───────── */
const ballM=mesh(new T.SphereGeometry(BR+.06,24,16),toon('#fff',{map:tex(256,128,g=>{g.fillStyle='#d9692b';g.fillRect(0,0,256,128);g.strokeStyle='#2b1710';g.lineWidth=5;for(const x of[0,64,128,192,256]){g.beginPath();g.moveTo(x,0);g.lineTo(x,128);g.stroke()}g.beginPath();g.moveTo(0,64);g.lineTo(256,64);g.stroke()})}),group,0,1,20,1);
const PN=140,parts=[],pm=new T.InstancedMesh(new T.IcosahedronGeometry(.2,0),new T.MeshBasicMaterial(),PN),po=new T.Object3D(),pc=new T.Color();pm.frustumCulled=false;scene.add(pm);
function puff(x,y,z,n,cols,sp=8,up=6,life=.8){for(let i=0;i<n;i++){if(parts.length>=PN)parts.shift();parts.push({x,y,z,vx:(rnd()-.5)*sp,vy:rnd()*up,vz:(rnd()-.5)*sp,l:life*(.6+rnd()*.6),m:life,c:pickOf(cols),s:.7+rnd()})}}
const lineM=new T.Mesh(new T.CylinderGeometry(.04,.04,1,5),new T.MeshBasicMaterial({color:'#fff'}));lineM.frustumCulled=false;lineM.visible=false;scene.add(lineM);const lA=new T.Vector3,lB=new T.Vector3,UP3=new T.Vector3(0,1,0);
const ring=flat(new T.RingGeometry(1.25,1.6,32),new T.MeshBasicMaterial({color:'#ffd23f'}),0,.2,0);ring.visible=false;
/* the shot meter floats beside you, so it reads the same on a phone and in a headset */
const meter=new T.Group();meter.visible=false;meter.userData.live=1;group.add(meter);
const bar=(w,h,c,z)=>{const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({color:c,depthTest:false,transparent:true,fog:false}));m.renderOrder=40+z;meter.add(m);return m};
bar(.95,6.3,'#2a1c18',0);bar(.7,6,'#fbf0d9',1);const green=bar(.7,1,'#42d66b',2),mark=bar(1.15,.26,'#d8432b',3);
for(const d of[.18,.3,0]){} 

/* ───────── the game ───────── */
let mode='idle',kind='duel',P=null,F=null,streak=0,score=[0,0],gt=0,phase='',pt=0,scorer=null,slowT=0,shake=0,combo=0,lastPts=0,closeup=0,wait=0,yours=false;
let diff=clamp(store.get('diff',1)|0,0,2),sel=max(0,R.findIndex(r=>r.id==store.get('who','varsity'))),foeI=1;const still=matchMedia('(prefers-reduced-motion:reduce)').matches;
const ball={p:new T.Vector3(0,1,20),v:new T.Vector3(),st:'loose',h:null,by:null,age:0,make:false,pts:2,tags:new Set,loose:0,fire:0};
const inp={x:0,z:0};
/* words and noise: all of it when you are playing, only the noise (from where you stand) when the neighbours are */
const pop=(s,c)=>{if(yours)O.pop(s,c)},hint=s=>{if(yours&&s)O.hint(s)};const hud=()=>{};
const SFX={};for(const n of['bounce','rim','board','swish','honk','roof','steal','swat','slam','whee','power','shut','perfect','roar','win','lose','splash','thunder'])SFX[n]=v=>O.sfx(n,v,yours);
function slipUp(p){if(p.slip>0||p.y>0||p.act=='dunk'||p.fx.lotus>0)return;p.slip=1.1;p.act='slip';p.ch=0;p.at=1.1;SFX.whee();if(ball.h===p){knock(new T.Vector3((rnd()-.5)*8,9,(rnd()-.5)*8));ball.by=p}}
function actor(r,me){const c=charOf(r);group.add(c.g);c.g.visible=true;c.g.scale.setScalar(1);return{c,r,me,x:0,z:20,y:0,vy:0,vx:0,vz:0,ang:PI,act:'',ch:0,cool:0,stun:0,slip:0,pow:.25,fx:{},hot:0,clear:false,db:0,ai:{t:0,gx:0,gz:20,j:0,s:1},st:{spd:r.st[0],sht:r.st[1],dnk:r.st[2],def:r.st[3]}}}
const other=p=>p===P?F:P,dh=p=>hypot(p.x-H.x,p.z-H.z),dd=(a,b)=>hypot(a.x-b.x,a.z-b.z),isT=p=>dh(p)>14.6||abs(p.x)>11.3;
const dunkR=p=>(p.r.boom?2.5:0)+(p.fx.giant>0?13:4.2+p.st.dnk*1.05+(p.c.duo=='lift'?1.4:0));
function give(p,turn){ball.st='held';ball.h=p;ball.fire=0;ball.loose=0;p.db=0;p.act=p.act=='jump'?'':p.act;if(turn&&kind=='duel'){p.clear=true}if(F)other(p).clear=false}
function place(first){for(const p of[P,F])if(p){Object.assign(p,{y:0,vy:0,vx:0,vz:0,act:'',ch:0,stun:0,slip:0,cool:0,clear:false});p.ai.t=.5}
 const o=first,d=F&&other(o);o.x=0;o.z=24;o.ang=PI;if(d){d.x=0;d.z=15;d.ang=0}give(o,false);phase='check';pt=.9;closeup=0;ball.make=false}
const loft=(from,to,hgt)=>{const g=30,ap=max(from.y,to.y)+hgt,vy=Math.sqrt(2*g*(ap-from.y)),t=vy/g+Math.sqrt(2*(ap-to.y)/g);return new T.Vector3((to.x-from.x)/t,vy,(to.z-from.z)/t)};
const tv=new T.Vector3;
function handPos(p){const b=p.c.b;b.hand[1].getWorldPosition(tv);const q=group.worldToLocal(tv.clone());b.hand[0].getWorldPosition(tv);group.worldToLocal(tv);return q.lerp(tv,p.act=='dunk'?.12:.5).add(new T.Vector3(sin(p.ang)*.25,.35,cos(p.ang)*.25))}
const win0=.7,winW=p=>(.07+p.st.sht*.016)*(p.hot>0?1.5:1)*[1.6,1,.68][diff];
function release(p,q){ // q: null = judge the meter
 const w=winW(p),c=p.ch,d=dh(p);let perf=false,pr;ball.sure=p.fx.lotus>0;
 if(ball.sure){perf=true;pr=1;p.fx.lotus=0}
 else if(q!=null)pr=q;else{const e=c<win0?win0-c:max(0,c-win0-w*2);perf=e==0;pr=perf?(d<27?1:.8):clamp(.5+p.st.sht*.05-e*1.7-max(0,d-13)*.018,.04,.72)}
 const o=F&&other(p);if(o&&!perf&&dd(o,p)<4.5)pr*=.65;
 p.act='shoot';p.vy=9;p.y=max(p.y,.02);p.at=.55;p.ch=0;
 ball.p.copy(handPos(p));ball.p.y=max(ball.p.y,6.2*(p.r.a.h||1));ball.st='shot';ball.h=null;ball.by=p;ball.age=0;ball.tags.clear();ball.pts=isT(p)?3:2;ball.make=rnd()<pr;ball.loose=0;ball.perf=perf;
 const to=H.clone();if(!ball.make){const a=rnd()*PI*2,m=RR*(.9+rnd()*.45);to.x+=sin(a)*m;to.z+=cos(a)*m*.8}
 ball.v.copy(loft(ball.p,to,2.6+d*.2));ball.fire=p.hot>0||perf&&p.me&&combo>2?1:0;
 if(perf&&p.me){SFX.perfect();puff(p.x,7,p.z,10,['#42d66b','#fff'],6,5,.5)}}
function startDunk(p,far){p.act='dunk';p.dk={t:0,x:p.x,z:p.z,T:(far?.95:.55+dh(p)*.02)+(p.r.boom&&!far?.22:0),far};p.clear=false;ball.pts=isT(p)&&far?3:2;p.ang=Math.atan2(H.x-p.x,H.z-p.z);if(p.c.k)SFX.whee();slowT=far?.7:.35}
function trySteal(d){if(d.cool>0||d.stun>0)return;d.cool=.7;d.act='swipe';d.at=.3;const o=other(d);if(!o||ball.h!==o||o.act=='dunk'||o.fx.lotus>0)return;
 if(dd(d,o)<3.7){if(rnd()<(d.me?[.45,.3,.18][diff]:[.03,.12,.26][diff])+d.st.def*(d.me?.06:.035)+(o.act=='charge'?.12:0)){strip(d,o)}else if(d.me)d.stun=.22}}
function strip(d,o){o.act='';o.ch=0;o.stun=max(o.stun,.5);give(d,true);d.pow=min(1,d.pow+.2);SFX.steal();puff(o.x,3,o.z,10,['#fff','#ffd23f']);pop(d.me?pickOf(['Yoink!','Mine now!','Thank you!']):'Robbed!',d.me?'#ffd23f':'#ff8d7a')}
function jump(p){if(p.y>0||p.stun>0||p.cool>0)return;p.vy=p.fx.giant>0?8:12.5;p.y=.01;p.act='jump';p.at=.8;p.cool=.5}
function knock(v){ball.st='loose';ball.h=null;ball.make=false;ball.loose=0;ball.v.copy(v);ball.fire=0}
function swat(d,s){knock(new T.Vector3((ball.p.x-d.x)*2+(rnd()-.5)*14,9,10+rnd()*10));ball.by=d;s.cool=.5;d.pow=min(1,d.pow+.25);SFX.swat();shake=.4;puff(ball.p.x,ball.p.y,ball.p.z,16,['#fff','#ff8d7a']);pop(d.me?pickOf(['Off my driveway!','Nope!','Denied!']):'Swatted!',d.me?'#ffd23f':'#ff8d7a')}
function special(p){if(p.pow<1||phase!='live'||p.stun>0||p.act=='dunk')return;const k=p.r.sp[2],o=F&&other(p);if(p.r.sp[3]&&(ball.h!==p||p.clear)){if(p.me)hint(p.clear?'Take it back past the chalk line first':'You need the ball for that one');return}
 if(k=='magnet'&&(ball.h===p||o?.fx.lotus>0)){if(p.me)hint('Can’t grab it right now');return}
 if(k=='reel'&&(ball.h===p&&p.clear||o?.fx.lotus>0||ball.st=='thru'||ball.st=='fly')){if(p.me)hint(ball.h===p?'Take it back past the chalk line first':'Can’t hook it right now');return}
 p.pow=0;SFX.power();pop(p.r.sp[0]+'!','#ffd23f');puff(p.x,4,p.z,24,['#ffd23f','#fff','#d0222f'],12,10);
 if(k=='air'){p.act='';startDunk(p,true)}
 if(k=='giant')p.fx.giant=7;if(k=='zoom')p.fx.zoom=6;if(k=='spin')p.fx.spin=4;if(k=='lotus'){p.act='';p.fx.lotus=8;if(p.me)hint('Can’t miss. Shoot from anywhere!')}
 if(k=='rain'){p.fx.rain=7}
 if(o&&k=='slow')p.fx.slow=5;
 if(k=='reel'&&ball.h===p){p.act='';startDunk(p,true)}
 else if(k=='magnet'||k=='reel'){if(o&&ball.h===o){o.act='';o.ch=0;o.stun=.8}const turn=ball.h===o;ball.st='fly';ball.h=null;ball.to=p;ball.turn=turn||ball.by!==p}
 if(k=='freeze'){O.flash();SFX.shut();if(o){o.stun=3;if(o.act=='charge')o.act=''}}
 if(k=='roar'){SFX.roar();shake=.7;if(o){const a=Math.atan2(o.x-p.x,o.z-p.z);o.stun=1.5;o.kx=sin(a)*26;o.kz=cos(a)*26;if(ball.h===o){o.act='';knock(new T.Vector3(sin(a)*-5,10,cos(a)*-5));ball.by=o}}}}

function press(){if(mode!='play'||phase!='live')return;const p=P;if(p.stun>0||p.slip>0)return;
 if(ball.h===p){if(p.act=='dunk')return;if(p.clear){pop('Take it back!');hint('Dribble out past the white chalk arc, then score');return}if(dh(p)<dunkR(p)&&!(p.fx.lotus>0)&&p.y<=0)startDunk(p);else if(p.fx.lotus>0)release(p);else{p.act='charge';p.ch=0}}
 else if(F){const o=F;if(ball.st=='shot'||ball.h===o&&(o.act=='charge'||o.act=='dunk')||ball.st=='loose'&&ball.p.y>6)jump(p);else trySteal(p)}}
function unpress(){if(P?.act=='charge'&&phase=='live'&&ball.h===P)release(P)}
/* opponent brain */
function brain(p,dt){const o=other(p),a=p.ai,D=clamp([.02,.3,.75][diff]+streak*[.05,.08,.1][diff],0,1.15);let gx=p.x,gz=p.z,f=1;a.t-=dt;if(p.pow>=1&&rnd()<dt*[.15,.5,1.2][diff])special(p);
 if(ball.h===p){if(p.act=='charge'){if(p.ch>.6)release(p,clamp(.26+p.st.sht*.045+D*.2+[-.12,0,.1][diff]+(dd(o,p)>6?.12:0)-max(0,dh(p)-14)*.02,.1,.85));return[0,0]}
  if(p.act=='dunk')return[0,0];
  if(p.clear){gx=p.x*.6;gz=23}
  else{if(a.t<=0){a.t=.6+rnd()*.8;a.m=rnd()<.25+p.st.dnk*.07?'drive':'spot';a.gx=(rnd()-.5)*20;a.gz=9+rnd()*13}
   const free=dd(o,p)>4.6||o.y>.5;if(a.m=='drive'){gx=H.x+(o.x>p.x?-2.5:2.5)*(dh(p)>7?1:.2);gz=H.z+1.5;if(dh(p)<dunkR(p)&&!(o.y>.5)){startDunk(p);return[0,0]}}else{gx=a.gx;gz=a.gz;if(free&&rnd()<dt*(1.1+D)){p.act='charge';p.ch=0;return[0,0]}if(hypot(gx-p.x,gz-p.z)<1.5)a.t=0}}}
 else if(ball.h===o){const m=dd(p,o);if(o.act=='charge'&&m<7||o.act=='dunk'&&m<9){a.j-=dt;if(a.j<=0){a.j=.45;if(rnd()<.12+D*.3)jump(p)}}
  const k=2.9/max(2.9,dh(o));gx=lerp(o.x,H.x,k);gz=lerp(o.z,H.z,k);if(o.clear)gz-=3;f=.8+D*.2;if(m<3.5){a.s-=dt;if(a.s<=0){a.s=1.3+rnd()*1.6-D*.6;trySteal(p)}}}
 else{const t=clamp(ball.p.y/12,0,1);gx=ball.p.x+ball.v.x*t*.5;gz=max(2,ball.p.z+ball.v.z*t*.5);if(ball.st=='shot'&&ball.make)gz+=3;if(ball.p.y>6&&ball.p.y<10&&dd(p,ball.p)<3&&ball.st=='loose'&&rnd()<dt*3)jump(p)}
 const dx=gx-p.x,dz=gz-p.z,l=hypot(dx,dz);return l<.4?[0,0]:[dx/l*f*min(1,l/1.5),dz/l*f*min(1,l/1.5)]}

function move(p,dt){const o=F&&other(p);let wt=1;if(o?.fx.slow>0)wt=.4;const t=dt*wt;
 for(const k in p.fx)if(p.fx[k]>0)p.fx[k]-=dt;p.cool-=dt;if(p.at>0&&(p.at-=dt)<=0&&p.act!='charge'&&p.act!='dunk')p.act='';
 if(phase=='live')p.pow=min(1,p.pow+dt*.022);
 if(p.kx||p.kz){p.x+=p.kx*dt;p.z+=p.kz*dt;p.kx*=1-dt*4;p.kz*=1-dt*4;if(abs(p.kx)+abs(p.kz)<1)p.kx=p.kz=0}
 if(p.act=='dunk'){const d=p.dk;if(d.hang!=null){d.hang-=dt;if(d.hang<=0){p.act='';p.y=max(.01,p.y);p.vy=0;p.at=0}return}
  d.t+=dt/d.T;const u=min(1,d.t),e=u*u*(3-2*u),top=max(0,8.9-p.c.reach*p.c.g.scale.y*(p.c.duo=='back'?.85:1));const tx=H.x+(d.x-H.x)*.06,tz=H.z+RR+(p.c.duo=='lift'?1.7:.75);p.x=lerp(d.x,tx,e);p.z=lerp(d.z,tz,e);p.y=top*e+sin(u*PI)*(p.r.boom?9:d.far?7:2.4);
  if(o&&o.y>.4&&u>.3&&u<.8&&dd(o,p)<3.4&&!d.far&&!d.chk){d.chk=1;if(rnd()<(p.r.boom?.15:.45)){p.act='';p.vy=0;ball.p.copy(handPos(p));swat(o,p);return}}
  if(u>=1){d.hang=.55;p.act='dunk';ball.st='thru';ball.h=null;ball.by=p;ball.p.set(H.x,H.y-.2,H.z);ball.v.set(0,-14,0);ball.make=true;ball.tags.clear();ball.tags.add('dunk');rim.rotation.x=.4;shake=.8;SFX.slam();puff(H.x,8,H.z,26,['#fff','#ffd23f','#f0532d'],14,8);if(p.r.boom){shake=1.5;rim.rotation.x=.75;puff(p.x,1,p.z,50,['#fff','#e9dfd0','#f28d76'],34,9,.9);honkT=1.8;SFX.honk();SFX.roar();if(o){const a=Math.atan2(o.x-p.x,o.z-p.z);o.kx=sin(a)*24;o.kz=abs(cos(a))*24}}goal()}return}
 if(p.act=='hang')return;
 const run=hypot(p.vx,p.vz);if(o?.fx.rain>0&&run>7&&rnd()<dt*.9&&phase=='live')slipUp(p);
 p.slip-=dt;p.stun-=dt;let mx=0,mz=0;
 if(phase=='live'&&p.stun<=0&&p.slip<=0)[mx,mz]=p.me?[inp.x,inp.z]:brain(p,t);
 if(p.act=='dunk')return;
 let sp=8.6+p.st.spd*1.05;if(ball.h===p)sp*=.92;if(!p.me)sp*=[.72,.84,.96][diff]+min(.14,streak*.03);if(p.hot>0)sp*=1.1;if(p.fx.zoom>0)sp*=1.9;if(p.act=='charge')sp*=.12;if(p.fx.lotus>0)sp*=.7;if(p.fx.giant>0)sp*=1.05;if(p.y>0)sp*=.6;
 const ac=1-Math.exp(-t*(p.slip>0?1.5:10));p.vx+=(mx*sp-p.vx)*ac;p.vz+=(mz*sp-p.vz)*ac;p.x+=p.vx*t;p.z+=p.vz*t;
 if(o&&p.act!='dunk'&&o.act!='dunk'&&p.y<3){const l=dd(p,o),r=p.fx.giant>0||o.fx.giant>0?3:2;if(l<r&&l>.01){const w=(r-l)/l*(p.fx.giant>0?.05:.5);p.x+=(p.x-o.x)*w;p.z+=(p.z-o.z)*w}}
 p.x=clamp(p.x,-13.5,VB.x0-1);p.z=clamp(p.z,1.9,36);
 if(p.y>0||p.vy>0){p.vy-=32*t;p.y+=p.vy*t;if(p.y<=0){p.y=0;p.vy=0;if(p.act=='jump'||p.act=='shoot')p.act='';puff(p.x,.3,p.z,4,['#e9dfd0'],5,2,.3)}}
 if(p.act=='charge'){p.ch+=t/.72;if(p.ch>1.15)p.me?release(p):0}
 if(p.fx.spin>0&&o&&ball.h===o&&!(o.fx.lotus>0)&&o.act!='dunk'&&dd(p,o)<4.3)strip(p,o);
 if(ball.h===p&&p.clear&&dh(p)>14.8){p.clear=false;if(p.me){SFX.perfect();hint('')}}
 const face=p.act=='charge'||p.act=='shoot'?Math.atan2(H.x-p.x,H.z-p.z):hypot(p.vx,p.vz)>2&&(ball.h===p||ball.st!='held')?Math.atan2(p.vx,p.vz):o&&ball.h===o?Math.atan2(o.x-p.x,o.z-p.z):p.ang;
 let da=(face-p.ang+PI*3)%(PI*2)-PI;p.ang+=da*(1-Math.exp(-t*12))}

function hitBox(b,c,e){const x=clamp(c.x,b.x0,b.x1),y=clamp(c.y,b.y0,b.y1),z=clamp(c.z,b.z0,b.z1),dx=c.x-x,dy=c.y-y,dz=c.z-z,l=hypot(dx,dy,dz);if(l>=BR)return 0;let nx=dx/l,ny=dy/l,nz=dz/l;if(l<1e-4){nx=0;ny=0;nz=1;c.z=b.z1+BR}else{c.x=x+nx*BR;c.y=y+ny*BR;c.z=z+nz*BR}const v=ball.v,n=v.x*nx+v.y*ny+v.z*nz;if(n<0){v.x-=(1+e)*n*nx;v.y-=(1+e)*n*ny;v.z-=(1+e)*n*nz}return -n}
const GAR={x0:-12,x1:12,y0:0,y1:8.4,z0:-14,z1:.2},WNG={x0:10,x1:32,y0:0,y1:19,z0:-24,z1:-8},UP={x0:-12,x1:10,y0:11,y1:19,z0:-24,z1:-14};
let honkT=0,lastB=0;
function phys(dt){const b=ball,p=b.p,v=b.v;b.age+=dt;const py=p.y;v.y-=30*dt;p.addScaledVector(v,dt);
 if(b.st=='thru'){if(p.y<BR){p.y=BR;v.y=abs(v.y)*.6;v.x*=.8;v.z*=.8;if(v.y>2)SFX.bounce(.5)}return}
 const guided=b.make&&b.st=='shot';
 if(v.y<0&&py>=H.y&&p.y<H.y&&hypot(p.x-H.x,p.z-H.z)<(guided?RR:RR-.12)){b.st='thru';v.x*=.15;v.z*=.15;v.y*=.55;goal();return}
 if(!guided){const dx=p.x-H.x,dz=p.z-H.z,l=hypot(dx,dz)||.01,qx=H.x+dx/l*RR,qz=H.z+dz/l*RR,ex=p.x-qx,ey=p.y-H.y,ez=p.z-qz,e=hypot(ex,ey,ez);
  if(e<BR+.07){const nx=ex/e,ny=ey/e,nz=ez/e,n=v.x*nx+v.y*ny+v.z*nz;p.set(qx+nx*(BR+.08),H.y+ny*(BR+.08),qz+nz*(BR+.08));if(n<0){v.x-=1.6*n*nx;v.y-=1.6*n*ny;v.z-=1.6*n*nz;if(-n>3){SFX.rim();rim.rotation.x=.07;b.st='loose';b.tags.add('rim')}}v.x+=(rnd()-.5)*.6}
  const h=hitBox(BB,p,.6);if(h>2){SFX.board();b.st='loose';b.tags.add('board')}}
 if(!guided||p.z>6){const h=hitBox(VB,p,.6);if(h>1.5){b.st='loose';b.tags.add('van');if(honkT<=0){honkT=1.6;SFX.honk();pop('Van!');puff(p.x,p.y,p.z,8,['#ffcc44'])}}}
 if(hitBox(GAR,p,.5)>4)SFX.board();hitBox(WNG,p,.5);hitBox(UP,p,.5);
 // roof: the ball lands, thinks about it, rolls back down
 if(abs(p.x)<13.2&&p.z<FAC.z+.2&&p.z>FAC.bz){const sl=(FAC.by-FAC.y)/(FAC.z-FAC.bz),ry=FAC.y+.3+(FAC.z-p.z)*sl+BR*1.1;if(p.y<ry&&p.y>ry-2.2){const L=hypot(1,sl),ny=1/L,nz=sl/L,n=v.y*ny+v.z*nz;p.y=ry;if(n<0){v.y-=1.45*n*ny;v.z-=1.45*n*nz;if(-n>3){SFX.roof();if(!b.tags.has('roof')&&b.st!='thru'){b.tags.add('roof');pop('Roof ball!')}}b.st='loose'}v.z+=9*dt;if(abs(p.x)<3.1&&p.z>-4)v.x+=(p.x>=0?22:-22)*dt}}
 if(p.y<BR){p.y=BR;const h=-v.y;if(v.y<0)v.y=h>2?h*.68:0;v.x*=.86;v.z*=.86;if(h>3)SFX.bounce(min(1,h/18));if(b.st=='shot')b.st='loose';b.tags.add('floor');if(h<=2){v.x*=1-dt*1.5;v.z*=1-dt*1.5}}
 if(abs(p.x)>25||p.z>44)v.x*=.9,v.z*=.9;
 if(b.st=='shot'&&b.age<.45&&F&&!b.sure){const d=other(b.by),r=d.c.reach*d.c.g.scale.y+1;if(d.y>.5&&hypot(d.x-p.x,d.z-p.z)<3.1&&p.y<d.y+r&&!(b.by.c.duo=='back'&&rnd()<.6&&(b.age=1))){swat(d,b.by);return}}
 if(b.st=='loose'){b.loose+=dt;for(const a of[P,F].filter(Boolean)){if(a.stun>0||a.slip>0||a.cool>0&&a===b.by&&b.loose<.25)continue;const r=a.c.reach*a.c.g.scale.y;if(hypot(a.x-p.x,a.z-p.z)<(a.fx.giant>0?3.6:2.3)&&p.y<a.y+r&&b.loose>.12&&(v.y<4||p.y<4)){const turn=b.by!==a;give(a,turn);SFX.bounce(.4);if(a.me&&turn&&F)hint('Your ball. Take it back past the chalk line');break}}
  if(b.st=='loose'&&(b.loose>6||b.loose>1.3&&p.y<4&&(p.x<-15||p.z>37.5||p.x>18))){const a=dd(P,p)<dd(F,p)?P:F;pop('Neighbor toss!');b.st='fly';b.to=a;b.turn=b.by!==a}}}
function goal(){const p=ball.by,t=ball.tags;let n=ball.pts;net.scale.set(1.15,1.5,1.15);SFX.swish();puff(H.x,7.2,H.z,12,['#fff','#ffd23f'],5,3,.6);
 p.hotN=(p.hotN||0)+1;if(F)other(p).hotN=0,other(p).hot=0;p.pow=min(1,p.pow+.3);if(F)other(p).pow=min(1,other(p).pow+.2);
 let m=t.has('dunk')?p.r.boom?pickOf(['Kaboom!','Catch of the day!','Garage: destroyed!','Reel big slam!']):pickOf(p.c.k?['Airborne!','Wheee-slam!','Kid slam!']:['Slam!','Boomshaka-driveway!','Garage rattler!']):t.has('van')?'Off the van!':t.has('roof')?'Off the roof!':t.has('board')?'Bank’s open!':ball.perf?pickOf(['Perfect!','Swish!','All net!']):n==3?'From the street!':'Bucket!';
 if(t.has('van')||t.has('roof'))n+=1;
 score[p.me?0:1]+=n;lastPts=n;if(p.hotN>=3){if(!(p.hot>0))m='Heating up!';p.hot=1;SFX.power()}
 pop(m,p.me?'#ffd23f':'#ff8d7a');hud();phase='scored';pt=2.5;scorer=p;hint('')}


function step(dt){
 gt+=dt;honkT-=dt;if(slowT>0)slowT-=dt;const sp=slowT>0?.5:1;dt*=sp;
 pt-=dt;if(phase=='check'&&pt<=0){phase='live';if(gt<4)hint('Hold Shoot, let go in the green')}
 if(phase=='scored'){if(pt<1.7&&scorer.act!='dunk'){closeup=1;scorer.act='dance';scorer.at=9;scorer.vx=scorer.vz=0;scorer.ang+=((0-scorer.ang+PI*3)%(PI*2)-PI)*min(1,dt*9);const l=other(scorer);l.act='stun';l.at=9;l.vx=l.vz=0;const q=scorer.x>0?-4.2:4.2;l.x+=(scorer.x+q-l.x)*min(1,dt*9);l.z+=(max(2,scorer.z-2.5)-l.z)*min(1,dt*9)}
  if(pt<=0){if(max(...score)>=21){finish();return}place(other(scorer));pop(F===ball.h?'D up!':'Your ball')}}
 for(const p of[P,F])if(p)move(p,dt);
 if(ball.st=='held'){const p=ball.h,h=p.c.duo=='lift'?4.4:2.9*(p.r.a.h||1)*p.c.g.scale.y;if(p.act=='charge'||p.act=='dunk'||p.fx.lotus>0){const q=handPos(p);ball.p.lerp(q,min(1,dt*30))}
  else{const o=p.db;p.db+=dt*(7.5+hypot(p.vx,p.vz)*.22);const u=abs(cos(p.db));if(Math.floor(p.db/PI+.5)!=Math.floor(o/PI+.5))SFX.bounce(.45);p.c.db=1-u;const r=p.c.duo=='lift'?.9:1.05;ball.p.set(p.x-cos(p.ang)*r+sin(p.ang)*(p.c.duo=='lift'?2:.9),BR+u*(h-BR)+p.y,p.z+sin(p.ang)*r+cos(p.ang)*(p.c.duo=='lift'?2:.9))}ball.v.set(p.vx,0,p.vz)}
 else if(ball.st=='fly'){const a=ball.to;tv.set(a.x,4+a.y,a.z).sub(ball.p);const l=tv.length();if(l<2)give(a,ball.turn);else ball.p.addScaledVector(tv.normalize(),min(l,dt*48))}
 else{const n=Math.ceil(dt/.006);for(let i=0;i<n&&ball.st!='held'&&ball.st!='fly';i++)phys(dt/n);}
 {const ok=q=>!q||Number.isFinite(q.x+q.y+q.z+q.vx+q.vz+(q.kx||0)+(q.kz||0));if(phase=='live'&&(!Number.isFinite(ball.p.x+ball.p.y+ball.p.z+ball.v.x+ball.v.y+ball.v.z)||!ok(P)||!ok(F))){for(const p of[P,F])if(p)p.kx=p.kz=0;ball.v.set(0,0,0);if(F){place(ball.by===P?F:P);phase='live';pop('Neighbor toss!')}else{P.x=0;P.z=24;P.y=P.vx=P.vz=P.vy=0;give(P)}}
  else if(ball.st=='shot'&&ball.age>4){ball.st='loose';ball.loose=6.1}}
 if(ball.fire||ball.h?.hot>0)puff(ball.p.x,ball.p.y,ball.p.z,1,['#ff7b1c','#ffd23f','#f03a1c'],2,4,.45);
 for(const p of[P,F])if(p?.fx.zoom>0&&rnd()<.4)puff(p.x,.5,p.z,1,['#fff'],3,2,.4)}
function finish(){mode='end';phase='';closeup=0;wait=5;const w=score[0]>score[1];scorer=w?P:F;const c=w?P:F,l=w?F:P;c.act='dance';c.at=99;l.act='stun';l.at=99;meter.visible=false;if(yours){w?SFX.win():SFX.lose();O.over(w,score[0],score[1],R.indexOf(F.r))}}
function clearStage(){for(const k in chars){group.remove(chars[k].g);chars[k].g.scale.setScalar(1)}P=F=null;meter.visible=false}
function rest(){clearStage();mode='idle';yours=false;wait=0;ball.st='loose';ball.h=null;ballM.visible=false;ring.visible=false;parts.length=0}
function startGame(a,b,mine){clearStage();for(const k in chars)chars[k].lift=0;yours=mine;P=actor(R[a],mine);F=actor(R[b],false);score=[0,0];gt=0;mode='play';scorer=null;streak=0;place(P);pop('vs '+nameOf(F.r))}
const two=()=>{const a=rnd()*R.length|0;let b;do b=rnd()*R.length|0;while(b==a);return[a,b]};
function view(dt){const t=gt;
 for(const p of[P,F]){if(!p||mode!='play')continue;const c=p.c;const s=lerp(c.g.scale.x,p.fx.giant>0?1.8:1,min(1,dt*8));c.g.scale.setScalar(s);const lot=p.fx.lotus>0;c.lift=lerp(c.lift||0,lot?2.3+sin(t*3)*.3:0,min(1,dt*6));c.g.position.set(p.x,p.y+c.lift-(p.act=='slip'?1.6:0),p.z);c.g.rotation.y=p.fx.spin>0?t*22:p.ang;
  if(lot){slabM.position.set(p.x,p.y+c.lift+2.2*(p.r.a.h||1),p.z);slabM.rotation.y=p.ang;if(rnd()<.35)puff(p.x,p.y+c.lift+1.6,p.z,1,['#ffd23f','#fff'],4,1,.7)}
  const o=F&&other(p);let a=p.act=='dunk'?(p.dk.hang!=null?'hang':'dunk'):p.act;if(p.stun>0&&p.stun<9&&a!='dance')a='stun';if(lot)a='lotus';if(p.fx.spin>0)a='spin';if(!a)a=ball.h===p?'drib':o&&ball.h===o&&dd(p,o)<12?'guard':'';pose(c,a,hypot(p.vx,p.vz),t,dt)}
 slabM.visible=mode=='play'&&!!(P?.fx.lotus>0||F?.fx.lotus>0);ballM.position.copy(ball.p);ballM.rotation.x+=ball.v.z*dt*.8+dt*2;ballM.rotation.z-=ball.v.x*dt*.8;ballM.visible=mode=='play';
 {const q=[P,F].find(p=>p?.r.boom&&(p.act=='dunk'&&p.dk.far&&p.dk.hang==null||ball.st=='fly'&&ball.to===p));lineM.visible=!!q&&mode=='play';if(lineM.visible){q.c.a.hand[0].getWorldPosition(lA);group.worldToLocal(lA);lB.copy(ball.st=='fly'?ball.p:H).sub(lA);const l=lB.length();lineM.position.copy(lA).addScaledVector(lB,.5);lineM.scale.set(1,l,1);lineM.quaternion.setFromUnitVectors(UP3,lB.normalize())}}
 rim.rotation.x+=(0-rim.rotation.x)*min(1,dt*9);net.scale.lerp(tv.set(1,1,1),min(1,dt*5));hoop.position.x=still?0:sin(t*60)*shake*.12;
 const bl=honkT>0&&sin(honkT*18)>0;lamps.forEach((l,i)=>l.material.uniforms.uC.value.copy(bl?lampOn:lampC[i]));
 let i=0;for(let j=parts.length;j--;){const q=parts[j];q.l-=dt;if(q.l<=0){parts.splice(j,1);continue}q.vy-=12*dt;q.x+=q.vx*dt;q.y=max(.1,q.y+q.vy*dt);q.z+=q.vz*dt;po.position.set(q.x,q.y,q.z);po.rotation.set(q.l*9,q.l*7,0);po.scale.setScalar(q.s*min(1,q.l/q.m*1.6));po.updateMatrix();pm.setMatrixAt(i,po.matrix);pm.setColorAt(i++,pc.set(q.c))}pm.count=i;pm.instanceMatrix.needsUpdate=true;if(pm.instanceColor)pm.instanceColor.needsUpdate=true;
 ring.visible=mode=='play'&&yours&&!closeup;if(P&&ring.visible){ring.position.set(P.x,.2,P.z);ring.scale.setScalar(P.c.g.scale.x*(1+(P.hot>0?sin(t*10)*.1:0)))}
 const on=yours&&mode=='play'&&P.act=='charge'&&!(P.fx.lotus>0);meter.visible=on;if(on){const w=winW(P)*2,sc=1.15,y=v=>-3+6*clamp(v/sc,0,1);meter.position.set(P.x+3,P.y+4.2,P.z);green.scale.y=6*w/sc;green.position.y=y(win0+w/2);mark.position.y=y(P.ch)}}

const lampC=lamps.map(l=>l.material.uniforms.uC.value.clone()),lampOn=new T.Vector3(1,.85,.35);
/* Christmas: strings of bulbs along every eave, up the peaks and round the spruces; they twinkle */
const xmas=(()=>{const P=[],run=(a,b,gap=1.1,sag=0)=>{const d=Math.hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2]),n=Math.max(1,Math.round(d/gap));for(let i=0;i<=n;i++){const t=i/n;P.push([lerp(a[0],b[0],t),lerp(a[1],b[1],t)-sag*Math.sin((t*d/6%1)*PI),lerp(a[2],b[2],t)])}};
 run([-13.2,8.5,1.45],[13.2,8.5,1.45],1.05,.35);run([-13.2,8.9,1.2],[-13.2,15.4,-14],1.1);run([13.2,8.9,1.2],[13.2,15.4,-14],1.1);run([-13,18.4,-12.4],[10,18.4,-12.4],1.1,.3);run([9.6,19.3,-6.6],[32.4,19.3,-6.6],1.1,.35);run([9.8,19.6,-6.8],[9.8,26,-23],1.2);run([32.2,19.6,-6.8],[32.2,26,-23],1.2);run([12.8,8.9,1.1],[25.4,8.9,1.1],1,.3);
 for(const x of[-11.1,0,11.1])run([x,.6,.85],[x,6,.85],.8);for(const x of[-10,10])run([x,7.4,.3],[x,8,.3],.5);
 for(const[x,z,h]of[[-25,16,38],[-33,4,30],[37,10,36],[30,22,24]])for(let i=0;i<46;i++){const f=i/46,a=i*.82,r=h*.235*(1-f*.8)*1.02;P.push([x+Math.cos(a)*r,h*(.12+f*.7),z+Math.sin(a)*r])}
 /* a row down each side of the drive */
 run([-12.6,.5,3],[-12.6,.5,37],2.2);run([12.6,.5,23],[12.6,.5,37],2.2);
 const m=new T.InstancedMesh(new T.IcosahedronGeometry(.27,0),new T.MeshBasicMaterial({fog:false}),P.length),o=new T.Object3D(),c=new T.Color(),C=['#ff3b30','#2ecc55','#3a8bff','#ffd23f','#fff4d6'];
 P.forEach((p,i)=>{o.position.set(...p);o.updateMatrix();m.setMatrixAt(i,o.matrix);m.setColorAt(i,c.set(C[i%5]))});m.userData.live=1;m.frustumCulled=false;group.add(m);
 let t=0,ph=0;return dt=>{if((t-=dt)>0)return;t=.55;ph++;for(let i=0;i<P.length;i++){const dim=(i*7+ph)%9<2;m.setColorAt(i,c.set(C[i%5]).multiplyScalar(dim?.45:1.15))}m.instanceColor.needsUpdate=true}})();
keep.add(van);for(const l of lamps)keep.add(l);keep.add(ballM);keep.add(rim);keep.add(net);keep.add(ring);keep.add(lineM);
weld(group);
const camP=new T.Vector3(),camL=new T.Vector3(),want=new T.Vector3(),at=new T.Vector3();let camOn=false;
return{group,roster:R,name:i=>nameOf(R[i]),get sel(){return sel},get playing(){return yours},get mode(){return mode},get score(){return score},get ball(){return ball},get P(){return P},get F(){return F},get phase(){return phase},inp,
 /* take the court as your player against someone else; give an index to swap who you are */
 start(i,foe){if(i!==undefined){sel=(i+R.length)%R.length;store.set('who',R[sel].id)}let b=foe??foeI;if(b===sel||b===undefined)b=(sel+1+(rnd()*(R.length-1)|0))%R.length;foeI=b;camOn=false;startGame(sel,b,true)},
 nextFoe(){let o;do o=rnd()*R.length|0;while(o==sel||o==foeI);foeI=o},
 stop(){rest()},
 press(){if(yours)press()},unpress(){if(yours)unpress()},special(){if(yours&&P)special(P)},
 /* what the two buttons should say right now */
 label(){if(!yours||mode!='play')return'Play on';const has=ball.h===P;return has?P.fx.lotus>0?'Sure shot':P.clear?'Clear':dh(P)<dunkR(P)&&!(P.fx.lotus>0)?'Dunk!':'Shoot':ball.st!='held'||F.act=='charge'||F.act=='dunk'?'Jump':'Steal'},
 spLabel(){return yours&&P?{n:P.r.sp[0],k:P.pow}:{n:'',k:0}},
 /* near: simulate and draw. far: asleep */
 step(dt,d){const see=d<190||yours;group.visible=see;if(!see){if(mode!='idle')rest();return}xmas(dt);
  if(!yours){if(d>95){if(mode!='idle')rest();return}if(mode=='idle'){const[a,b]=two();startGame(a,b,false)}}
  if(mode=='play'){step(dt)}else if(mode=='end'){gt+=dt;if((wait-=dt)<=0&&!yours){const[a,b]=two();startGame(a,b,false)}}
  if(mode!='idle'){view(mode=='end'?dt:dt);ballM.visible=mode=='play'}},
 /* where to watch from, in map units */
 camera(dt,pos,look){const p=P||{x:0,z:20,y:0,c:{duo:0}};if(closeup&&scorer){const u=scorer.c.duo?1.35:1;want.set(scorer.x*.95,scorer.y+5.4*u,scorer.z+14*u);at.set(scorer.x,scorer.y+3.2*u,scorer.z)}
  else{const z=max(p.z,F&&F.z>p.z+4?F.z-2:0,9);want.set(p.x*.5,19,z+22);at.set(p.x*.3,3.6,lerp(HZ,p.z,.52))}
  if(!camOn){camOn=true;camP.copy(want);camL.copy(at)}const e=1-Math.exp(-dt*3.4);camP.lerp(want,e);camL.lerp(at,e);
  pos.copy(camP).multiplyScalar(O.k).add(group.position);look.copy(camL).multiplyScalar(O.k).add(group.position)}
}}
