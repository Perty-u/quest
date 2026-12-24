// Gulp! You are the monkey in the basket. Feed the sky circus until it floats, then set off the burps.
import * as T from 'three';
import * as L from './look.js';
import {Actor,sculptAnimal} from './cast.js';
import * as St from './stage.js';
import {Snd} from './sound.js';
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),cl=(x,a,b)=>x<a?a:x>b?b:x,rnd=(a,b)=>a+Math.random()*(b-a),pick=a=>a[Math.random()*a.length|0],$=i=>document.getElementById(i),PI=Math.PI,ez=x=>x*x*(3-2*x);
const G=8,EYE=V(0,1.62,.14),HOT=[0xff3d6e,0xffd23f,0x2ed3b7,0x5a8dff,0xff8fd0,0xffffff];

// ---------- renderer, scene, player ----------
const R=new T.WebGLRenderer({antialias:true,powerPreference:GameShell.power.phone?'default':'high-performance'});let px=GameShell.power.sharp(1.75);R.setPixelRatio(px);GameShell.power.on(()=>{px=GameShell.power.sharp(1.75);R.setPixelRatio(px)});R.xr.enabled=true;R.xr.setReferenceSpaceType('local');R.xr.setFoveation(1);$('view').append(R.domElement);
const S=new T.Scene(),cam=new T.PerspectiveCamera(62,1,.04,1400),rig=new T.Group();rig.add(cam);S.add(rig);let xs=1,portrait=false;
function fit(){const w=innerWidth,h=innerHeight;R.setSize(w,h);cam.aspect=w/h;portrait=h>w;cam.fov=portrait?76:h<480?58:60;cam.updateProjectionMatrix();xs=cl(Math.tan(cam.fov*PI/360)*cam.aspect/.98,.34,1)}
addEventListener('resize',()=>{if(!R.xr.isPresenting)fit()});fit();
const vr=()=>R.xr.isPresenting;

// ---------- settings and saves ----------
const DIFF={easy:{assist:1.7,stay:1.6,rate:.62,flight:3,pies:5,regen:11,max:4,name:'Easy'},normal:{assist:1.1,stay:1.1,rate:1,flight:2.3,pies:5,regen:0,max:5,name:'Normal'},hard:{assist:.62,stay:.78,rate:1.5,flight:1.75,pies:3,regen:0,max:6,name:'Daredevil'}};
let save={diff:'normal',best:[0,0,0,0],stars:[0,0,0,0],endless:0};try{save=Object.assign(save,JSON.parse(localStorage.getItem('gulp-1')||'{}'))}catch(e){}
const keep=()=>{try{localStorage.setItem('gulp-1',JSON.stringify(save))}catch(e){}};
export const ACTS=[
 {sky:'dawn',name:'Breakfast in the Clouds',secs:75,mix:['hippo','elephant','penguin'],ride:['drum','cloud'],coons:0,swing:0,hoops:0,stars:[5000,12000,22000],boss:'duchess',css:'linear-gradient(#7f9fe0,#ffd3b0 60%,#f3a9b4)'},
 {sky:'noon',name:'Raccoon Air Raid',secs:80,mix:['lion','elephant','hippo','penguin'],ride:['drum','cloud'],coons:1,swing:0,hoops:.4,stars:[6000,15000,26000],boss:'bandit',css:'linear-gradient(#1a6fd6,#5fb4f0 60%,#e8f6ff)'},
 {sky:'dusk',name:'Sunset Trapeze',secs:85,mix:['penguin','bear','lion','penguin'],ride:['cloud','drum'],coons:.6,swing:.55,hoops:1,stars:[7000,18000,30000],boss:'necks',css:'linear-gradient(#4a2f86,#c2558f 45%,#ffa24e)'},
 {sky:'night',name:'The Midnight Feast',secs:90,mix:['bear','lion','elephant','hippo','penguin'],ride:['cloud','drum'],coons:1,swing:.35,hoops:.8,stars:[7000,20000,32000],boss:'whale',css:'linear-gradient(#0d1548,#27458f 55%,#38c7a0)'}];
const BOSS={duchess:{say:'Duchess',kind:'elephant',size:6.6,at:[0,2.4,-25],need:18},bandit:{say:'Bandit King',kind:'raccoon',size:6.2,at:[0,3,-21],need:18,ride:'rballoon',throws:1},necks:{say:'Neck Sisters',kind:'giraffe',size:2.5,at:[0,6.2,-15],need:7,n:3},whale:{say:'Old Boom',kind:'whale',size:7.6,at:[0,2.6,-28],need:24}};

// ---------- world ----------
let ready=false,W,basket,sling,pies=[],shelf=[];const dyn=new T.Group();S.add(dyn);
const near=L.clay({near:1}),stuff=L.clay({}),snackMesh=(n,m=stuff)=>new T.Mesh(St.SNACK[n](),m);
const hands=[0,1].map(i=>{const g=new T.Group(),o={i,g,pos:V(),q:new T.Quaternion(),hist:[],held:null,item:null,down:false,press:false,lift:false,src:null,cool:0,vis:false};S.add(g);return o});
const rays=[new T.Group(),new T.Group()];rig.add(...rays);
function addGloves(){for(const h of hands){h.m=[0,1].map(q=>{const m=new T.Mesh(St.gloveGeo[q](),near);m.position.set(0,-.012,.055);m.rotation.z=h.i?-.9:.9;m.scale.x=h.i?1:-1;h.g.add(m);m.visible=!q;return m});
 const b=new T.Mesh(new T.CylinderGeometry(.0022,.0022,1,6).rotateX(PI/2).translate(0,0,-.5),new T.MeshBasicMaterial({color:0xffe27a,transparent:true,opacity:.85,fog:false}));b.visible=false;h.g.add(b);h.beam=b}}

// confetti, crumbs, sparks and cloud puffs share two instanced meshes
const NP=720,bits=new T.InstancedMesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({side:T.DoubleSide,toneMapped:false}),NP),NB=130,blobs=new T.InstancedMesh(new T.SphereGeometry(1,10,8),L.clay({}),NB);
{const g=blobs.geometry,n=g.attributes.position.count,one=(k,v)=>new T.BufferAttribute(new Float32Array(n*k).fill(v),k);g.setAttribute('color',one(4,1));g.setAttribute('colB',one(4,1));g.setAttribute('fx',one(3,0))}
const pool=(m,n)=>{m.frustumCulled=false;S.add(m);const c=new T.Color(0xffffff);const o=new T.Object3D();o.scale.setScalar(0);o.updateMatrix();for(let i=0;i<n;i++){m.setMatrixAt(i,o.matrix);m.setColorAt(i,c)}return Array.from({length:n},()=>({life:0,p:V(),v:V(),r:V(),w:V(),s:1,g:1,max:1,flat:1}))};
const pb=pool(bits,NP),pc=pool(blobs,NB);let ib=0,ic=0;const O=new T.Object3D(),col=new T.Color();
function bit(p,v,s,c,life,g=2.6,flat=1){const q=pb[ib];q.p.copy(p);q.v.copy(v);q.w.set(rnd(-9,9),rnd(-9,9),rnd(-9,9));q.r.set(rnd(0,6),rnd(0,6),0);q.s=s;q.life=q.max=life;q.g=g;q.flat=flat;bits.setColorAt(ib,col.set(c));bits.instanceColor.needsUpdate=true;ib=(ib+1)%NP}
function blob(p,v,s,c,life,g=0,grow=0){const q=pc[ic];q.p.copy(p);q.v.copy(v);q.s=s;q.life=q.max=life;q.g=g;q.flat=grow;blobs.setColorAt(ic,col.set(c));blobs.instanceColor.needsUpdate=true;ic=(ic+1)%NB}
const _v=V(),_p=V(),_q=V(),_d=V(),_e=V();
const ball3=k=>{do _v.set(rnd(-1,1),rnd(-1,1),rnd(-1,1));while(_v.lengthSq()>1);return _v.multiplyScalar(k)};
function confetti(p,n,k,s=.1){for(let i=0;i<n;i++)bit(p,ball3(k).add(_e.set(0,k*.35,0)),s*rnd(.6,1.5),HOT[i%6],rnd(1.2,2.6),3)}
function crumbs(p,c,n=7,k=2.4,s=.05){for(let i=0;i<n;i++)blob(p,ball3(k).add(_e.set(0,1.2,1)),s*rnd(.6,1.4),c,rnd(.35,.7),7)}
function poof(p,n,k,s){for(let i=0;i<n;i++)blob(p,ball3(k),s*rnd(.6,1.3),0xffffff,rnd(.5,1),0,1)}
function stepBits(dt){for(let i=0;i<NP;i++){const q=pb[i];if(q.life<=0)continue;q.life-=dt;q.v.y-=q.g*dt;q.v.multiplyScalar(1-1.5*dt);q.p.addScaledVector(q.v,dt);q.r.addScaledVector(q.w,dt);O.position.copy(q.p);O.rotation.set(q.r.x,q.r.y,q.r.z);O.scale.setScalar(q.life>0?q.s*Math.min(1,q.life*4):0);O.updateMatrix();bits.setMatrixAt(i,O.matrix)}bits.instanceMatrix.needsUpdate=true;O.rotation.set(0,0,0);
 for(let i=0;i<NB;i++){const q=pc[i];if(q.life<=0)continue;q.life-=dt;q.v.y-=q.g*dt;q.v.multiplyScalar(1-1.2*dt);q.p.addScaledVector(q.v,dt);const k=cl(q.life/q.max,0,1);O.position.copy(q.p);O.scale.setScalar(q.s*(q.flat?Math.sin(Math.sqrt(k)*PI)*1.2:k));O.updateMatrix();blobs.setMatrixAt(i,O.matrix)}blobs.instanceMatrix.needsUpdate=true}
// the burp itself: a rippling bubble of air
const waves=Array.from({length:7},()=>{const m=new T.Mesh(new T.SphereGeometry(1,32,20),new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.FrontSide,uniforms:{k:{value:0},c:{value:new T.Color(0xc8ff7a)}},vertexShader:'varying vec3 n,e,p;void main(){p=position;vec4 w=modelMatrix*vec4(position,1.);n=normalize(mat3(modelMatrix)*position);e=normalize(cameraPosition-w.xyz);gl_Position=projectionMatrix*viewMatrix*w;}',fragmentShader:'varying vec3 n,e,p;uniform float k;uniform vec3 c;void main(){float f=pow(1.-abs(dot(n,e)),2.);float r=.6+.4*sin(p.y*22.-k*26.);gl_FragColor=vec4(c,f*r*(1.-k)*.85);\n#include <colorspace_fragment>\n}'}));m.visible=false;m.frustumCulled=false;S.add(m);return{m,t:1,R:1}});
function wave(p,R,c=0xc8ff7a){const w=waves.find(w=>w.t>=1)||waves[0];w.t=0;w.R=R;w.m.position.copy(p);w.m.material.uniforms.c.value.set(c);w.m.visible=true}
// comic words that pop in the world, always the same size to your eye
const words=Array.from({length:9},()=>{const c=document.createElement('canvas');c.width=640;c.height=176;const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.generateMipmaps=false;t.minFilter=T.LinearFilter;const m=new T.Mesh(new T.PlaneGeometry(1,.275),new T.MeshBasicMaterial({map:t,transparent:true,depthTest:false,toneMapped:false}));m.visible=false;m.renderOrder=20;S.add(m);return{c,t,m,life:0,p:V(),s:1,tilt:0}});let iw=0;
function say(txt,p,s=1,color='#ffe14a',life=1){const w=words[iw];iw=(iw+1)%words.length;const x=w.c.getContext('2d');x.clearRect(0,0,640,176);let z=108;x.font=`${z}px Chango,system-ui`;const m=x.measureText(txt).width;if(m>590){z*=590/m;x.font=`${z}px Chango,system-ui`}x.textAlign='center';x.textBaseline='middle';x.lineJoin='round';x.lineWidth=z*.3;x.strokeStyle='#2a1240';x.strokeText(txt,320,92);x.lineWidth=z*.1;x.strokeStyle='#fff';x.strokeText(txt,320,88);x.fillStyle=color;x.fillText(txt,320,88);w.t.needsUpdate=true;w.life=w.max=life;w.p.copy(p);w.s=s;w.tilt=rnd(-.13,.13);w.m.visible=true}
function stepWords(dt){cam.getWorldPosition(_p);for(const w of words){if(w.life<=0)continue;w.life-=dt;if(w.life<=0){w.m.visible=false;continue}const a=w.max-w.life,d=w.p.distanceTo(_p),k=Math.min(1,a*7),b=k<1?k*1.25:1+.25*Math.exp(-(a-.14)*12)*Math.cos((a-.14)*30);w.p.y+=d*.03*dt;w.m.position.copy(w.p);w.m.lookAt(_p);w.m.rotateZ(w.tilt);w.m.scale.setScalar(d*.42*w.s*b*(vr()?.8:1)*(portrait?.8:1));w.m.material.opacity=Math.min(1,w.life*4)}}

// ---------- the run ----------
let mode='title',act=0,D=DIFF.normal,run=null,t=0,guests=[],coons=[],shots=[],toms=[],gifts=[],hoops=[],visit=null,boss=null,shake=0,flash=0,duel=null,parade=[],lastFed=[];
const pan=p=>cl(p.x/12,-.8,.8);
const clearAll=()=>{for(const l of[guests,coons,shots,toms,gifts,hoops,parade])for(const o of l.splice(0))o.kill();if(visit){visit.kill();visit=null}boss=null;for(const h of hands)drop(h);armed=null};

class Guest{
 constructor(kind,o={}){Object.assign(this,{kind,need:o.need||(kind==='penguin'?2:3),fed:0,st:'in',t:0,size:o.size||rnd(1.15,1.6),base:o.base,amp:0,boss:!!o.boss,vel:V(),pos:V(),last:V(),fuse:8,stay:(o.stay||17)*D.stay});
  this.root=new T.Group();const a=this.a=new Actor(kind,this.size,this.boss);a.look=EYE;a.openTo=.55;this.root.add(a.g);dyn.add(this.root);const f=a.d.foot*this.size;this.rideN=o.ride;this.swing=o.ride==='trapeze';
  if(o.ride){const r=this.ride=St.prop(o.ride),k=this.size*(o.ride==='rballoon'?1.25:1);r.scale.setScalar(k);r.position.y=o.ride==='drum'?f-.41*k:o.ride==='trapeze'?f-.04:o.ride==='rballoon'?-.22*k:f-.24*k;if(o.ride==='cloud')r.rotation.y=rnd(0,6);this.root.add(r)}
  this.ph=rnd(0,6);this.w=rnd(1.25,1.6);this.up=o.up||16;this.root.position.copy(this.base);this.root.position.y-=this.up;this.face=Math.atan2(EYE.x-this.base.x,EYE.z-this.base.z);a.g.rotation.y=this.face;this.root.updateMatrixWorld(true);a.mouth(this.last)}
 get r(){return this.a.d.mr*this.size*this.a.grow}
 mouth(o){return o.copy(this.pos)}
 at(o,dt){o.copy(this.pos).addScaledVector(this.vel,dt);return o}
 can(){return this.st==='hungry'||this.st==='full'||(this.st==='in'&&this.t>.7)}
 feed(n,how={}){const a=this.a;this.fed+=n;if(how.c)run.streak++;const big=this.boss?1.9:1,x=pan(this.pos),m=mult();a.bounce(this.boss?.5:1);a.happy=1;a.openTo=0;this.chew=.42;Snd.gulp(x,run.streak,big);if(Math.random()<.4)Snd.yum(x,big);crumbs(this.pos,how.c||0xffd9a0,this.boss?14:8,this.boss?5:2.4,this.boss?.14:.055*this.size);
  const far=Math.max(0,this.pos.distanceTo(EYE)-13)|0,pts=(10+far)*n*m*(how.gold?3:1);score(pts);run.fedN++;
  if(this.st==='full')return this.burp(1);
  a.puffTo=Math.min(1,this.fed/this.need)*(this.boss?.95:1);
  if(this.fed>=this.need){this.st='full';this.t=0;score(50*m);Snd.full(x,big);a.puffTo=this.boss?1.06:1;if(this.boss){this.fuse=2.1;Snd.roll(1.9);Snd.duck(2.4,.05)}else this.letGo();if(!run.toldFull&&!this.boss){run.toldFull=1;tell('Full! Hit it again for a big burp')}}
  else say(how.gold?'GOLDEN GULP!':pick(['GULP!','NOM!','YUM!','CHOMP!','GULP!']),_q.copy(this.pos).add(_e.set(0,this.size*.9,0)),how.gold?.8:.5,how.gold?'#ffd23f':'#fff')}
 letGo(){if(this.ride){const r=this.ride;this.ride=null;r.getWorldPosition(_p);S.attach(r);falling.push({m:r,v:this.swing?3:-2.5,t:2.4})}}
 burp(chain,auto){if(this.st==='burp')return;const x=pan(this.pos),big=this.boss?2.6:1;this.st='burp';this.t=0;const a=this.a;a.puffTo=0;a.puffV=-3;a.openTo=1.15;a.grow=1;run.burps++;run.bestChain=Math.max(run.bestChain,chain);lastFed.push(this.kind);const RR=this.boss?60:(6.2+this.size*1.6)*(auto?.75:1);
  Snd.burp(x,big,chain);buzz(this.boss?1:.6,this.boss?600:160);wave(this.pos,this.boss?46:RR,this.hot?0xff8a3c:0xc8ff7a);confetti(this.pos,this.boss?320:46,this.boss?22:7.5,this.boss?.34:.13);shake=Math.max(shake,this.boss?1:.25);
  if(this.boss){flash=.36;Snd.duck(1.2,.05);say('BUUURRRP!',_q.copy(this.pos).add(_e.set(0,5,0)),1.5,'#c8ff7a',2.6);score(1500*mult())}
  else{const pts=(auto?50:100*chain)*mult();score(pts);say(chain>1?`BURP x${chain}!`:'BURP!',_q.copy(this.pos).add(_e.set(0,this.size*1.2,0)),.62+Math.min(chain,6)*.1,['#c8ff7a','#c8ff7a','#7dffd0','#7de0ff','#ffd23f','#ff9de0','#ff9de0'][Math.min(chain,6)],1.1);Snd.whizz(x)}
  const c=this.pos.clone();const near=(o,p)=>p.distanceTo(c)<RR+(o.size||1)*.6;let i=0;
  for(const g of guests)if(g!==this&&g.st!=='burp'&&g.st!=='gone'&&near(g,g.pos)){if(g.boss)later(.2,()=>g.can()&&g.st!=='full'&&g.feed(1));else if(g.st==='full')later(.22+i++*.06,()=>g.st==='full'&&g.burp(chain+1));else later(.25,()=>g.can()&&g.st!=='full'&&g.feed(1))}
  for(const q of coons)if(!q.out&&near(q,q.pos))later(.12,()=>q.pop(1));for(const m of toms.slice())if(near(m,m.p))m.burst();
  if(!this.boss){this.from=this.root.position.clone();const s=Math.sign(this.from.x||rnd(-1,1));this.to=V(s*rnd(2.6,4.5),rnd(3,5.2),3);this.mid=this.from.clone().add(ball3(4)).add(_e.set(0,6,2))}}
 kill(){this.a.free();this.root.removeFromParent();if(this.ride)this.ride.removeFromParent();this.dead=true}
 step(dt){const a=this.a,r=this.root;this.t+=dt;const q=this.t;
  if(this.st==='in'){const k=Math.min(1,q/(this.boss?3.4:1.15)),e=1+2.2*Math.pow(k-1,3)+1.2*Math.pow(k-1,2);r.position.copy(this.base);r.position.y-=this.up*(1-e);if(this.swing)this.sway(dt,k);if(k>=1){this.st='hungry';this.t=0}}
  else if(this.st==='hungry'){if(this.swing)this.sway(dt,1);else{r.position.x=this.base.x+Math.sin(q*.5+this.ph)*(this.boss?1.2:.35);r.position.y=this.base.y+Math.sin(q*1.1+this.ph)*(this.boss?.5:.22)}
   if(!this.boss&&q>this.stay){this.st='leave';this.t=0;a.sad=1}}
  else if(this.st==='leave'){r.position.y-=dt*(1+q*5)*(this.swing?-1:1);if(q>2.6)this.kill()}
  else if(this.st==='full'){this.fuse-=dt;const hot=cl(1-this.fuse/3,0,1);a.shake=hot*(this.boss?1.2:1);a.mat.uniforms.uBlush.value=.25+hot*.75;a.openTo=0;
   if(!this.boss){r.position.y+=dt*(r.position.y<7?.42:.05);r.position.x+=Math.sin(q*.9+this.ph)*dt*.5;let b=null,bd=16;for(const g of guests)if(g!==this&&g.st==='full'){const d=g.root.position.distanceTo(r.position);if(d<bd&&d>3.4){bd=d;b=g}}if(b)r.position.addScaledVector(_v.copy(b.root.position).sub(r.position).normalize(),dt*.8);else if(r.position.z<-8)r.position.z+=dt*.35;a.g.rotation.z=Math.sin(q*1.7+this.ph)*.16}
   if(this.fuse<=0)this.burp(1,!this.boss)}
  else if(this.st==='burp'){if(this.boss){a.openTo=q<1.2?1.1:.3;a.happy=1;r.position.y=this.base.y+Math.sin(q*1.4)*.8;if(q>1.2)a.puffTo=.25}
   else{const k=Math.max(0,(q-.28)/1.35);if(k>=1){confetti(r.position,14,3);poof(r.position,5,2,.35);this.kill()}else{const e=k*k*(1.6-.6*k),u=1-e;r.position.set(this.from.x*u*u+this.mid.x*2*u*e+this.to.x*e*e,this.from.y*u*u+this.mid.y*2*u*e+this.to.y*e*e,this.from.z*u*u+this.mid.z*2*u*e+this.to.z*e*e);const w=k*26;r.position.x+=Math.cos(w)*1.1*k;r.position.y+=Math.sin(w)*1.1*k;a.g.rotation.x=k*15;a.g.rotation.z=k*19;a.grow=1-k*.55;a.sqV+=Math.sin(w*3)*2;if(k>0&&Math.random()<.7)bit(r.position,ball3(1),.1,pick(HOT),1.2)}}}
  if(this.dead)return;
  if(this.chew>0){this.chew-=dt;if(this.chew<=0&&this.st==='hungry')a.openTo=.55}
  a.update(dt);r.updateMatrixWorld(true);a.mouth(this.pos);if(dt>0){_v.copy(this.pos).sub(this.last).divideScalar(dt);this.vel.lerp(_v,.35);if(this.vel.length()>9)this.vel.setLength(9)}this.last.copy(this.pos)}
 sway(dt,k){const a=Math.sin(t*this.w+this.ph)*.62*k,L=9*this.size,y=this.base.y+L;this.root.position.set(this.base.x+Math.sin(a)*L*.62,y-Math.cos(a)*L+(1-k)*16,this.base.z);this.root.rotation.z=a*.62}
}
const falling=[],timers=[];const later=(d,f)=>timers.push({d,f,run});

class Coon{
 constructor(){this.size=rnd(1.15,1.35);this.a=new Actor('raccoon',this.size);this.a.squint=.28;this.a.openTo=.25;this.root=new T.Group();this.root.add(this.a.g);const r=St.prop('rballoon');r.scale.setScalar(this.size*1.25);r.position.y=-.22*this.size;this.root.add(r);dyn.add(this.root);this.t=0;this.pos=V();this.vel=V();this.last=V();this.s=Math.random()<.5?-1:1;this.y=rnd(4,8);this.z=rnd(-13,-19);this.lobAt=rnd(2.2,3.4);this.lobs=0;this.ph=rnd(0,6);this.step(0)}
 get r(){return this.size*.62}
 at(o,dt){return o.copy(this.pos).addScaledVector(this.vel,dt)}
 can(){return!this.out&&this.t>.6}
 feed(){score(80*mult());say('GOTCHA!',this.pos,.55,'#ff9de0');run.streak++;this.pop()}
 pop(blast){if(this.out)return;this.out=.001;this.vx=rnd(-3,3);Snd.splat(pan(this.pos));Snd.whizz(pan(this.pos));if(blast){score(120*mult());say('BLOWN AWAY!',this.pos,.6,'#7de0ff')}poof(this.pos,6,3,.3);confetti(this.pos,14,4);run.coons++;this.a.openTo=1;this.a.happy=0;this.a.look=null;
  if(Math.random()<.35&&shelf.length<2)giftItem(pick(['popcorn','melon','chili']),this.pos)}
 kill(){this.a.free();this.root.removeFromParent();this.dead=true}
 step(dt){this.t+=dt;const q=this.t,r=this.root,W=11.5*xs;if(this.out){this.out+=dt;const k=this.out;r.position.x+=(this.vx+Math.sin(k*11)*7)*dt;r.position.y+=(9-k*9+Math.cos(k*13)*5)*dt;r.position.z-=9*dt;r.rotation.z+=dt*8;r.scale.setScalar(Math.max(.05,1-k*.4));if(k>2)return this.kill()}
  else{const k=Math.min(1,q/2.2),e=1-Math.pow(1-k,3);r.position.set(this.s*(W+14*(1-e))*Math.cos(q*.28+this.ph*0),this.y+Math.sin(q*1.1+this.ph)*.7,this.z+Math.sin(q*.5)*2);r.rotation.z=Math.sin(q*1.3)*.07;this.a.g.rotation.y=Math.atan2(-r.position.x,EYE.z-r.position.z);
   this.lobAt-=dt*D.rate;this.a.openTo=this.lobAt<.5?.9:.25;if(this.lobAt<.35&&!this.wind){this.wind=1;this.a.bounce(-.8)}
   if(this.lobAt<=0&&mode==='act'){this.lobAt=rnd(4.2,6);this.wind=0;this.lobs++;lob(this.pos)}if(q>30){this.s*=1;this.out=.001;this.vx=this.s*9}}
  this.a.look=EYE;this.a.update(dt);r.updateMatrixWorld(true);this.a.mouth(this.pos);if(dt>0)this.vel.copy(this.pos).sub(this.last).divideScalar(dt).clampLength(0,8);this.last.copy(this.pos)}
}
const TG=2,_s=new T.Line3(),seg=(q,a,b)=>_s.set(a,b).closestPointToPoint(q,true,_v).distanceTo(q);function lob(from,sp=0){const h=head(_d);if(!vr()){h.y-=.12;h.z-=.35}const T1=D.flight+sp*.25,to=_q.copy(h).add(_e.set(rnd(-.14,.14)+sp*.2,rnd(-.16,.02),0));const m=snackMesh('tomato');m.scale.setScalar(2);dyn.add(m);const p=from.clone(),v=solve(p,to,T1,TG);Snd.lob(pan(p));
 const o={m,p,v,t:0,T:T1,size:.3,near:9,step(dt){this.t+=dt;this.v.y-=TG*dt;const p0=this.p.clone();this.p.addScaledVector(this.v,dt);m.position.copy(this.p);m.rotation.x+=dt*5;m.rotation.z+=dt*3;const k=cl((this.T-this.t)/1.2,0,1);m.scale.setScalar(1.5+k*2.6);
   if(this.back){for(const c of coons)if(!c.out&&c.pos.distanceTo(this.p)<1.4){c.feed();score(120*mult());say('RIGHT BACK AT YA!',this.p,.7,'#ff6a4a',1.3);return this.burst()}for(const g of guests)if(g.can()&&g.pos.distanceTo(this.p)<g.r+.5){g.feed(1);return this.burst()}if(this.t>4)this.kill();return}
   const h=head(_p),d=h.distanceTo(this.p);if(vr()){for(const q of hands)if(q.vis&&seg(q.pos,p0,this.p)<.22){this.swat(q);return}
     if(d<.2)return this.hit();if(this.p.z>h.z+.35){if(!this.gone){this.gone=1;score(40*mult());say('DODGED!',_q.set(h.x,h.y+.35,h.z-1.4),.5,'#7dffd0')}if(this.t>this.T+1)this.kill()}}
   else if(d<.3||this.t>this.T)this.hit()},
  swat(q){if(this.back)return;this.back=1;this.t=0;run.swats++;score(30*mult());Snd.swat(pan(this.p));if(q)buzz(.9,70,q.i);let c=null,b=1e9;for(const k of coons)if(!k.out){const e=k.pos.distanceTo(this.p);if(e<b){b=e;c=k}}if(!c&&boss&&boss.st==='hungry')c=boss;
   if(c){const tt=.55+c.pos.distanceTo(this.p)/38;this.v.copy(solve(this.p,c.at(_q,tt),tt,TG))}else this.v.set(rnd(-4,4),8,-16);crumbs(this.p,0xff4a2a,5,1.2,.02)},
  hit(){this.burst();shake=.6;splat();buzz(1,240);run.streak=0;hyp();if(run.pies>0){run.pies--;const m=pies[run.pies];if(m){m.visible=false;m.getWorldPosition(_p);crumbs(_p,0xe6a552,12,1.1,.02)}Snd.uhoh();if(run.pies<=0)later(.7,()=>finish(false))}hud()},
  burst(){Snd.splat(pan(this.p));crumbs(this.p,0xff3a24,12,this.t>this.T*.8?1:3,this.t>this.T*.8?.022:.09);this.kill()},kill(){m.removeFromParent();const i=toms.indexOf(this);if(i>=0)toms.splice(i,1)}};toms.push(o);
 if(!run.toldTom){run.toldTom=1;tell(vr()?'Tomato! Swat it with your hand, or dodge':'Tomato! Tap it to swat it back')}}
// splats slide down in front of your eyes for a moment
const goo=new T.Group();cam.add(goo);goo.position.z=-.62;let gooT=0;
function splat(){gooT=1.3;if(!goo.children.length)for(let i=0;i<9;i++){const m=new T.Mesh(new T.CircleGeometry(1,18),new T.MeshBasicMaterial({color:i%3?0xe8331e:0xff5a3a,transparent:true,depthTest:false,toneMapped:false}));m.renderOrder=30;goo.add(m)}goo.children.forEach((m,i)=>{const a=i*2.4,r=i<2?.03:rnd(.12,.3);m.position.set(Math.cos(a)*r*(portrait?.55:1.2),Math.sin(a)*r,0);const s=i<2?.05:rnd(.012,.04);m.scale.set(s,s*rnd(.8,1.2),1)})}

// ---------- gifts, hoops, the little visitor who eats from your hand ----------
function gift(){const s=Math.random()<.5?-1:1,m=St.prop('gift');dyn.add(m);m.scale.setScalar(1.7);const z=rnd(-9,-13),y=rnd(3.2,5.5),kind=pick(['popcorn','melon','chili']);const o={m,size:1,pos:V(),vel:V(-s*1.5,0,0),t:0,r:.95,can:()=>!o.dead,at:(q,dt)=>q.copy(o.pos).addScaledVector(o.vel,dt),
 feed(){Snd.coin();confetti(o.pos,30,4.5,.1);score(40*mult());giftItem(kind,o.pos);o.kill()},step(dt){o.t+=dt;m.position.set(s*(11*xs+4)-s*1.5*o.t,y+Math.sin(o.t*1.7)*.35,z);m.rotation.z=Math.sin(o.t*2)*.12;m.rotation.y=o.t*.5;o.pos.copy(m.position);o.pos.y+=.55;if(o.t>(22*xs+8)/1.5)o.kill()},kill(){o.dead=1;m.removeFromParent()}};o.step(0);gifts.push(o)}
const NAMES={popcorn:'Popcorn: feeds five at once',melon:'Melon bomb: feeds everyone near it',chili:'Chili: instant burp'};
function giftItem(kind,from){if(shelf.length>=2)return;const m=snackMesh(kind,near);S.add(m);const it={kind,m,t:0,from:from.clone(),slot:shelf.length};shelf.push(it);say(kind.toUpperCase()+'!',_q.copy(from).add(_e.set(0,1,0)),.55,'#ffd23f');if(!run['told'+kind]){run['told'+kind]=1;tell(NAMES[kind])}hud()}
function stepShelf(dt){shelf.forEach((it,i)=>{it.slot=i;it.t=Math.min(1,it.t+dt*1.5);const e=ez(it.t);_q.set(.55+i*.21,St.RAIL+.02+Math.sin(t*3+i)*.008,-.5);if(!it.held){it.m.position.lerpVectors(it.from,_q,e);it.m.position.y+=Math.sin(e*PI)*1.5;it.m.scale.setScalar(1.25+(1-e)*4);it.m.rotation.set(.3,t*1.2,0)}})}
function takeShelf(i){const it=shelf.splice(i,1)[0];if(!it)return null;it.m.removeFromParent();hud();Snd.click();return it.kind}
function hoop(){const m=St.prop('hoop'),f=St.prop('fire');m.add(f);const x=rnd(-6,6)*xs,y=rnd(3.4,5.6),z=rnd(-7,-8.5);dyn.add(m);const o={m,t:0,pos:V(x,y,z),step(dt){o.t+=dt;const k=Math.min(1,o.t/1.2),out=Math.max(0,o.t-24);m.position.set(x+Math.sin(o.t*.6)*1.6*xs,y+(1-ez(k))*12+out*out*4,z);m.rotation.y=Math.sin(o.t*.7)*.25;f.scale.setScalar(1+Math.sin(t*23)*.025);f.rotation.z=t*1.5;o.pos.copy(m.position);if(out>2)o.kill()},kill(){o.dead=1;m.removeFromParent()}};o.step(0);hoops.push(o);if(!run.toldHoop){run.toldHoop=1;tell('Through the fire hoop is worth triple')}}
function visitor(){const s=portrait?1:Math.random()<.5?-1:1,k=pick(['penguin','elephant','lion','hippo','bear']),a=new Actor(k,.2),root=new T.Group();root.add(a.g);const c=St.prop('cloud');c.scale.setScalar(.2);c.position.y=a.d.foot*.2-.045;root.add(c);dyn.add(root);const at=vr()?V(s*.44,1.34,-.95):V(s*(portrait?.36:.8),portrait?1.28:1.42,-1.45);
 const o=visit={a,root,at,need:3,fed:0,t:0,pos:V(),size:.2,cool:0,step(dt){o.t+=dt;o.cool-=dt;const e=1-Math.pow(1-Math.min(1,o.t/2.2),3),lv=o.bye?Math.pow(o.bye,2)*5:0;root.position.set(at.x+s*(1-e)*5+s*lv,at.y+(1-e)*1.4+lv*1.5+Math.sin(o.t*2)*.018,at.z-(1-e)*4-lv);a.g.rotation.y=Math.atan2(-root.position.x*.8,EYE.z-root.position.z);a.look=o.hand||head(o.eye||(o.eye=V()));a.openTo=o.chew>0?Math.abs(Math.sin(o.chew*22)):o.hand?1:.6;if(o.chew>0)o.chew-=dt;a.update(dt);root.updateMatrixWorld(true);a.mouth(o.pos);if(o.bye)o.bye+=dt;if(o.bye>1.8||(!o.bye&&o.t>16&&(o.bye=.01)>1))o.kill()},
  nibble(h){if(o.bye||o.cool>0||o.t<1.2)return false;o.cool=.42;o.chew=.35;o.fed++;a.puffTo=o.fed/o.need;a.bounce(.7);a.happy=1;Snd.gulp(pan(o.pos),o.fed*2+3,.55);crumbs(o.pos,0xffd9a0,7,.5,.009);if(h)buzz(.35,60,h.i);score(25*mult());
   if(o.fed>=o.need){o.bye=.01;Snd.burp(0,.42);say('AWW!',_q.copy(o.pos).add(_e.set(0,.3,0)),.5,'#ff9de0');confetti(o.pos,24,1.3,.025);giftItem(pick(['popcorn','melon','chili']),o.pos)}return true},kill(){a.free();root.removeFromParent();visit=null}};
 if(!run.toldVisit){run.toldVisit=1;tell(vr()?'A little one! Hold out a snack and let it eat from your hand':'A little one! Tap it to feed it by hand')}}

// ---------- throwing ----------
const solve=(p,to,tt,g=G)=>V((to.x-p.x)/tt,(to.y-p.y)/tt+.5*g*tt,(to.z-p.z)/tt);
const targets=()=>[...guests,...coons,...gifts].filter(o=>o.can());
// follow the throw forward in time and see whose mouth it nearly reaches
function lead(p,v,tol){let best=null,bs=1;for(const o of targets()){for(let s=.08;s<3.2;s+=.045){_p.set(p.x+v.x*s,p.y+v.y*s-.5*G*s*s,p.z+v.z*s);if(_p.y<-14)break;const d=o.at(_q,s).distanceTo(_p),k=d/(o.r*1.05+tol*(.2+s*v.length()*.055));if(k<bs){bs=k;best={o,t:s}}}}return best}
function launch(p,v,kind,o={}){const tol=(o.tol||1)*D.assist,L=o.lock||lead(p,v,tol),special=!St.BASIC.includes(kind);const m=snackMesh(kind);dyn.add(m);const s={m,p:p.clone(),v:v.clone(),kind,t:0,pow:o.pow||1,o:L&&L.o,T:L?L.t:0,gold:0,trail:0,size0:1.2,spin:V(rnd(-9,9),rnd(-9,9),rnd(-9,9)),free:o.free};
 if(s.o){s.v.copy(solve(s.p,s.o.at(_q,s.T),s.T));s.o.a&&(s.o.a.openTo=1)}if(kind==='popcorn'&&!o.free)s.burstAt=Math.min(.42,s.T?s.T*.5:.42);s.step=dt=>stepShot(s,dt);s.kill=()=>{m.removeFromParent();s.dead=1};shots.push(s);if(!o.free)run.shots++;return s}
const TINT={donut:0xff6fae,cupcake:0xfff0f6,melonslice:0xff4a5e,banana:0xffd931,pretzel:0xa8602a,peanut:0xdca765,popcorn:0xfff5cf,melon:0xff4a5e,chili:0xff2a1a};
function stepShot(s,dt){s.t+=dt;const a=s.p.clone();
 if(s.o&&!s.o.dead&&s.o.can()){const left=s.T-s.t;if(left<=dt*1.2){s.p.copy(s.o.at(_q,0));return land(s)}s.v.copy(solve(s.p,s.o.at(_q,left),left));if(s.o.a){s.o.a.look=s.p;if(left<.55)s.o.a.openTo=1.05}}else s.o=null;
 s.p.addScaledVector(s.v,dt);s.p.y-=.5*G*dt*dt;s.v.y-=G*dt;
 for(const h of hoops)if(!s.gold&&a.z>h.pos.z&&s.p.z<=h.pos.z){const k=(a.z-h.pos.z)/(a.z-s.p.z);if(Math.hypot(a.x+(s.p.x-a.x)*k-h.pos.x,a.y+(s.p.y-a.y)*k-h.pos.y)<1.55){s.gold=1;Snd.hoop();for(let i=0;i<16;i++)bit(h.pos,ball3(5),.09,pick([0xffd23f,0xff8a1e]),.8)}}
 if(s.burstAt&&s.t>s.burstAt){const list=targets().filter(o=>o.fed!==undefined).sort((x,y)=>x.pos.distanceTo(s.p)-y.pos.distanceTo(s.p)).slice(0,5);Snd.bonk(pan(s.p));for(let i=0;i<Math.max(5,list.length);i++){const o=list[i%Math.max(1,list.length)],tt=o?.35+o.pos.distanceTo(s.p)/24+i*.03:0;const q=launch(s.p,o?V():_e.copy(s.v).add(ball3(6)),'popcorn',{free:1,lock:o?{o,t:tt}:null,tol:.01});q.size0=.6}confetti(s.p,16,5);return s.kill()}
 if(!s.o){if(s.p.y<-13||s.t>4.5){if(!s.free&&!s.hitAny){if(run.streak>=5)Snd.bonk(pan(s.p));run.streak=0;hyp()}return s.kill()}
  for(const o of targets()){if(o.pos.distanceTo(s.p)<o.r*1.1){s.o=o;return land(s)}if(o.a&&!s.bonk&&o.root){_d.copy(o.root.position);if(_d.distanceTo(s.p)<o.size*(.85+(o.a.puff||0)*.4)){if(o.st==='full'){s.o=o;return land(s)}s.bonk=1;s.v.multiplyScalar(-.35);s.v.y=4;o.a.bounce(-.6);o.a.sad=.6;setTimeout(()=>o.a.sad=0,500);Snd.bonk(pan(s.p));say('BONK',s.p,.4,'#fff')}}}}
 const k=Math.min(1,s.t*3.2);s.m.position.copy(s.p);s.m.scale.setScalar(s.size0*(1+k*3.1));s.m.rotation.x+=s.spin.x*dt;s.m.rotation.y+=s.spin.y*dt;s.m.rotation.z+=s.spin.z*dt;
 s.trail-=dt;if(s.trail<0&&s.t>.06){s.trail=.026;const c=s.gold?0xffd23f:s.pow>1?pick(HOT):TINT[s.kind];bit(s.p,ball3(.5),s.pow>1||s.gold?.11:.055,c,.5,0)}}
function land(s){const o=s.o,how={gold:s.gold,c:TINT[s.kind]};s.hitAny=1;s.kill();const p=s.p.clone();if(s.kind==='chili'&&o.burp&&!o.boss){score(60*mult());o.hot=1;o.letGo();o.st='full';o.a.puffTo=1.1;o.fuse=.42;o.a.puffV=9;later(.36,()=>!o.dead&&o.burp(2));for(let i=0;i<20;i++)bit(o.pos,ball3(5),.12,pick([0xff5a1e,0xffb02e]),.9);say('SPICY!',p,.65,'#ff6a3a')}
 else o.feed((s.pow>1&&o.st!=='full'?2:1)+(s.kind==='melon'?1:0)+(s.kind==='chili'?2:0),how);
 if(s.kind==='melon'){wave(p,7,0xff6a7a);Snd.splat(pan(p));crumbs(p,0xff4a5e,22,8,.13);for(const g of guests.slice())if(g!==o&&g.can()&&g.pos.distanceTo(p)<9)g.feed(1)}hyp()}

// ---------- score ----------
const STEP=6,mult=()=>Math.min(5,1+(run.streak/STEP|0));
function score(n){run.score+=Math.round(n);hudDirty=1}
function hyp(){const h=boss?2:run.streak>=12?2:run.streak>=5?1:0;if(h!==run.hy){run.hy=h;Snd.hype(h)}hudDirty=1}
let hudDirty=1,tip='',tipT=0;const tell=s=>{tip=s;tipT=5;hudDirty=1};
function buzz(k,ms,i){if(!vr())return;for(const h of hands)if(i===undefined||h.i===i){const g=h.src&&h.src.gamepad,a=g&&g.hapticActuators&&g.hapticActuators[0];try{a&&a.pulse&&a.pulse(k,ms)}catch(e){}}}
const head=o=>cam.getWorldPosition(o);

// ---------- running an act ----------
function begin(o){clearAll();if(!o.duel)duel=null;D=DIFF[o.diff||save.diff];act=o.act;const A=ACTS[act];run={score:0,streak:0,t:0,secs:o.secs||A.secs,A,pies:D.pies,fedN:0,burps:0,coons:0,swats:0,shots:0,bestChain:0,next:.4,coonAt:rnd(7,10),giftAt:rnd(13,18),hoopAt:rnd(6,10),visitAt:rnd(16,22),regen:D.regen,endless:!!o.endless,duel:!!o.duel,hy:-1,told:0};lastFed=[];for(const s of shelf.splice(0))s.m.removeFromParent();
 pies.forEach((p,i)=>p.visible=i<run.pies);mode='act';L.setSky(A.sky);Snd.start();Snd.tune(A.sky);Snd.hype(0);showUI();hud();say(o.duel?`PLAYER ${duel.who+1}, GO!`:o.endless?'ENDLESS!':`ACT ${act+1}`,V(0,3.4,-8),1,'#ffd23f',1.8);
 tell(vr()?'Grab the sling and pull back. Or squeeze a trigger for a snack and throw it!':matchMedia('(pointer:coarse)').matches?'Drag back and let go to fire. Quick tap to toss.':'Drag back and let go to fire. Click to toss.')}
function spot(){for(let n=0;n<26;n++){const z=-rnd(9.5,19),x=rnd(-.66,.66)*-z*xs,y=1.35+rnd(-.1,portrait?.42:.27)*-z;let ok=1;for(const g of guests){if(g.st==='burp'||g.st==='leave')continue;const b=g.root.position,ang=Math.hypot(x/z-b.x/b.z,(y-1.6)/z-(b.y-1.6)/b.z);if(ang<(portrait?.17:.21)||Math.hypot(x-b.x,y-b.y,z-b.z)<3.6){ok=0;break}}if(ok)return V(x,y,z)}return null}
function director(dt){const A=run.A,hard=run.endless?Math.min(1.8,1+run.t/150):1;run.t+=dt;
 const live=guests.filter(g=>g.st==='in'||g.st==='hungry').length,cap=boss?0:Math.min(D.max+(hard>1.3?1:0),2+run.t/9);run.next-=dt;
 if(run.next<=0&&live<cap){const p=spot();if(p){const sw=guests.filter(g=>g.swing).length<2&&Math.random()<A.swing,k=sw?pick(['penguin','bear']):pick(A.mix);if(sw){p.y=rnd(2.6,4.4);p.x*=.7}guests.push(new Guest(k,{base:p,ride:sw?'trapeze':pick(A.ride),size:rnd(1.1,1.5)*(p.z<-15?1.2:1)*(portrait?.86:1),up:sw?0:15}))}run.next=live<2?.35:rnd(.8,1.7)/hard}
 if(A.coons){run.coonAt-=dt*D.rate*hard*A.coons;if(run.coonAt<=0&&coons.length<(boss?1:2)){coons.push(new Coon);run.coonAt=rnd(8,12);if(!run.toldC){run.toldC=1;tell('Raccoons! Knock them out of the sky')}}}
 run.giftAt-=dt;if(run.giftAt<=0){run.giftAt=rnd(17,24);gift()}
 if(A.hoops&&!boss){run.hoopAt-=dt*A.hoops;if(run.hoopAt<=0&&!hoops.length){run.hoopAt=rnd(13,18);hoop()}}
 run.visitAt-=dt;if(run.visitAt<=0&&!visit&&shelf.length<2&&!boss){run.visitAt=rnd(20,27);visitor()}
 if(D.regen&&run.pies<D.pies){run.regen-=dt;if(run.regen<=0){run.regen=D.regen;pies[run.pies].visible=true;run.pies++;hud()}}
 if(run.endless)return;
 if(!boss&&run.t>run.secs){if(run.duel)return finish(true);finale()}
 if(boss){run.bt+=dt;const B=run.B;if(B.throws&&run.bt>4&&!run.done){run.throwAt=(run.throwAt||0)-dt*D.rate;if(run.throwAt<=0){run.throwAt=rnd(4,5.5);const n=save.diff==='easy'?1:2;for(let i=0;i<n;i++)later(i*.3,()=>boss&&boss.st==='hungry'&&lob(boss.pos,i))}}
  const left=run.bosses.filter(b=>b.st!=='burp'&&!b.dead);if(!run.done&&!left.length){run.done=1;run.won=1;later(4,()=>finish(true))}
  if(!run.done&&run.bt>62){run.done=1;later(.5,()=>finish(true))}}}
function finale(){const B=run.B=BOSS[run.A.boss];run.bt=0;run.bosses=[];for(const g of guests)if(g.st==='hungry'||g.st==='in'){g.st='leave';g.t=0}else if(g.st==='full')later(rnd(.1,.7),()=>g.st==='full'&&g.burp(2));for(const h of hoops)h.t=Math.max(h.t,24);Snd.horn();Snd.duck(3,.1);buzz(.5,900);later(2.6,()=>{Snd.speed(1.13);run.hy=-1;hyp()});
 const n=B.n||1,need=Math.round(B.need*(save.diff==='easy'?.7:save.diff==='hard'?1.25:1));for(let i=0;i<n;i++){const x=n>1?(i-1)*6.2*Math.max(.66,xs):0,g=new Guest(B.kind,{boss:1,need,size:B.size*(n===1?Math.max(.62,Math.min(1,xs+.25)):Math.max(.75,xs)),base:V(x,B.at[1]+(i===1&&n>1?1.6:0),B.at[2]-(i===1&&n>1?2.5:0)),ride:B.ride,up:B.kind==='whale'?34:22});if(n>1){g.a.reach=.055;g.a.sway=(i-1)*.03}guests.push(g);run.bosses.push(g);if(!i)boss=g}
 later(1.6,()=>say(B.say.toUpperCase()+'!',V(0,B.at[1]+(n>1?6:7.5)*(portrait?.8:1),B.at[2]+4),1.25,'#ffd23f',2.6));for(let i=0;i<26;i++)later(.7+i*.05,()=>poof(V(rnd(-9,9)*xs,-5,B.at[2]+rnd(-2,5)),2,5,1.5));tell('Fill them up!')}
function finish(ok){if(mode!=='act')return;mode='results';run.ok=ok;const A=run.A;let stars=ok&&!run.endless&&!run.duel?A.stars.filter(s=>run.score>=s).length:0;if(ok&&!run.endless&&!run.duel)stars=Math.max(1,stars);run.stars=stars;for(const l of[coons,toms,gifts,hoops,shots])for(const o of l.splice(0))o.kill();if(visit)visit.kill();for(const g of guests)if(g.st!=='burp'&&g.st!=='full'){g.st='leave';g.t=0;g.boss=false}boss=null;Snd.speed(1);Snd.hype(0);for(const h of hands)drop(h);
 if(ok)Snd.fanfare();else Snd.uhoh();if(run.duel){duel.s[duel.who]=run.score;duel.d[duel.who]=D.name;duel.who++}
 else if(run.endless){run.record=run.score>save.endless;save.endless=Math.max(save.endless,run.score)}else if(ok){run.record=run.score>save.best[act];save.best[act]=Math.max(save.best[act],run.score);save.stars[act]=Math.max(save.stars[act],stars)}keep();
 const k=lastFed.filter((n,i,a)=>i<1||n!==a[i-1]).slice(-7);later(1.2,()=>k.forEach((n,i)=>later(i*1.75,()=>march(n))));later(ok?1:.4,()=>showUI())}
// everyone you filled up floats by to say thanks
function march(kind){if(kind==='giraffe'||kind==='whale')return;const a=new Actor(kind,1.25);a.puff=a.puffTo=1;a.openTo=.2;a.look=EYE;dyn.add(a.g);const o={t:0,step(dt){o.t+=dt;const e=o.t;a.g.position.set((13-e*2.1)*Math.max(.7,xs),(vr()?4.6:3.9)+Math.sin(e*1.5)*.5+(portrait?1.6:0),-13);a.g.rotation.y=-.35+Math.sin(e)*.2;a.g.rotation.z=Math.sin(e*1.8)*.12;a.happy=Math.max(a.happy,.3);a.update(dt);if(e>15)o.kill()},kill(){o.dead=1;a.free()}};parade.push(o)}

// ---------- hands and slingshot ----------
let armed=null,pull={on:false,p:REST0(),k:0,hand:null,kind:null,v:V(),lock:null};function REST0(){return St.REST.clone()}
const dots=new T.InstancedMesh(new T.SphereGeometry(1,8,6),new T.MeshBasicMaterial({color:0xffffff,toneMapped:false,transparent:true,opacity:.92}),26);dots.frustumCulled=false;dots.visible=false;S.add(dots);
let nextSnack=pick(St.BASIC);const newSnack=()=>{const n=nextSnack;do nextSnack=pick(St.BASIC);while(nextSnack===n);return n};
let load=null;function setLoad(k){if(load){if(load.kind===k)return;load.removeFromParent();load=null}if(k){load=snackMesh(k,near);load.scale.setScalar(1.15);S.add(load);load.kind=k}}
function drop(h){if(h.item){h.item.removeFromParent();h.item=null}h.held=null;if(pull.hand===h){pull.on=false;pull.hand=null;setLoad(null);Snd.pull(0)}}
function hold(h,kind){drop(h);h.held=kind;h.item=snackMesh(kind,near);h.item.position.set(0,-.035,-.075);h.g.add(h.item)}
function grabSling(h,kind){pull.on=true;pull.hand=h;if(h){if(h.item){h.item.removeFromParent();h.item=null}h.held=null}setLoad(kind||newSnack());recoil=0;Snd.click();if(h)buzz(.4,40,h.i)}
function aimSling(p){pull.p.copy(p);_d.copy(St.REST).sub(p);const l=_d.length();pull.k=cl(l/.46,0,1);pull.v.copy(_d).normalize().multiplyScalar(9+pull.k*25);if(l<.05)pull.v.set(0,2,-9)}
function showArc(){const on=pull.on&&pull.k>.12;dots.visible=on;if(!on){pull.lock=null;return}const p=St.REST,L=pull.lock=lead(p,pull.v,(vr()?.9:1.15)*D.assist);const v=L?solve(p,L.o.at(_q,L.t),L.t):pull.v,T1=L?L.t:1.5;if(L&&L.o.a){L.o.a.look=p;if(L.o.st==='hungry')L.o.a.openTo=1}
 for(let i=0;i<26;i++){const s=(i+(t*3)%1)/26*T1;O.position.set(p.x+v.x*s,p.y+v.y*s-.5*G*s*s,p.z+v.z*s);O.rotation.set(0,0,0);O.scale.setScalar(s<.02?0:.011+O.position.distanceTo(EYE)*(vr()?.0058:.0065)*(L?1.25:1));O.updateMatrix();dots.setMatrixAt(i,O.matrix)}dots.instanceMatrix.needsUpdate=true;dots.material.color.set(L?0xffe14a:0xffffff)}
function fire(){const kind=load?load.kind:newSnack(),k=pull.k;pull.on=false;const h=pull.hand;pull.hand=null;setLoad(null);dots.visible=false;if(k<.14){Snd.pull(0);return}if(!fire2(kind,k))return;Snd.fire(k);if(h)buzz(.8,90,h.i);recoil=1}
let recoil=0;function fire2(kind,k){if(mode!=='act')return false;launch(St.REST,pull.v,kind,{pow:k>.82?2:1,tol:vr()?.9:1.15,lock:pull.lock});return true}
function toss(p,v,kind,tol,lock){if(mode!=='act')return;launch(p,v,kind,{tol,lock});Snd.toss()}
const bandA=V(),UP=V(0,1,0);
function stepSling(dt){const u=sling.userData;if(!pull.on){pull.k=0;recoil=Math.max(0,recoil-dt*3.2);pull.p.lerp(St.REST,Math.min(1,dt*30));if(recoil>0)_q.copy(St.REST).addScaledVector(_d.copy(pull.v).normalize(),Math.sin(recoil*22)*.07*recoil);else _q.copy(St.REST);u.pouch.position.copy(_q)}else{u.pouch.position.copy(pull.p);Snd.pull(pull.k);if(pull.hand&&Math.random()<pull.k*.5)buzz(pull.k*.35,16,pull.hand.i)}
 u.pouch.lookAt(_p.copy(St.REST).add(_e.set(0,0,-1)));u.pouch.rotateX(PI/2);if(pull.on){u.pouch.quaternion.setFromUnitVectors(UP,_d.copy(St.REST).sub(pull.p).normalize())}
 u.bands.forEach((b,i)=>{const a=St.TIP[i],e=bandA.copy(u.pouch.position);e.x+=(i?1:-1)*.06;b.position.copy(a);_d.copy(e).sub(a);const l=_d.length();b.scale.set(.017/(1+l),l,.017/(1+l));b.quaternion.setFromUnitVectors(UP,_d.normalize())});
 if(!pull.on){const k=mode==='act'?armed||nextSnack:null;if(k!==(load?load.kind:null))setLoad(k)}if(load){load.visible=pull.on||recoil<.55;load.position.copy(u.pouch.position).addScaledVector(pull.on?_d.copy(St.REST).sub(pull.p).normalize():_d.set(0,.55,-.8),.055);load.rotation.set(.5,t*1.5,0)}}

// ---------- headset ----------
let cal=0,lastRef=null;const boards={};
function recentre(){cal=2}
function xrHands(frame,dt){GameShell.readHands(R,rays,frame);if(cal>0&&--cal===0){const c=cam.position.clone(),e=new T.Euler().setFromQuaternion(cam.quaternion,'YXZ');rig.rotation.y=-e.y;c.applyAxisAngle(UP,-e.y);rig.position.copy(EYE).setZ(-.1).sub(c);rig.updateMatrixWorld(true)}
 for(const h of hands){const r=rays[h.i];h.src=r.userData.src;h.vis=h.g.visible=!!r.visible&&!!h.src;if(!h.vis){if(pull.hand===h||h.held)drop(h);h.down=false;continue}r.updateMatrixWorld(true);r.matrixWorld.decompose(h.g.position,h.g.quaternion,_p);h.g.updateMatrixWorld(true);h.pos.set(0,-.01,-.02).applyMatrix4(h.g.matrixWorld);h.hist.push({p:h.pos.clone(),t:performance.now()/1000});if(h.hist.length>6)h.hist.shift();
  const g=h.src.gamepad,b=g?g.buttons:[],now=!!((b[0]&&b[0].value>.45)||(b[1]&&b[1].value>.55));h.press=now&&!h.down;h.lift=!now&&h.down;h.down=now;h.trig=!!(b[0]&&b[0].pressed);h.trigP=h.trig&&!h.was;h.was=h.trig;h.m[0].visible=!now;h.m[1].visible=now;for(const m of h.m)m.rotation.z=h.i?-.9:.9}
 if(board.on){board.point();return}
 for(const h of hands){if(!h.vis)continue;const d=h.pos.distanceTo(St.REST);
  if(mode==='act'){
   if(h.press){let i=shelf.findIndex(s=>s.t>=1&&s.m.position.distanceTo(h.pos)<.22);if(i>=0)hold(h,takeShelf(i));else if(d<.27&&!pull.on)grabSling(h);else hold(h,newSnack())}
   else if(h.down&&h.held&&d<.12&&!pull.on)grabSling(h,h.held);
   if(visit&&!visit.bye){const n=h.pos.distanceTo(visit.pos);if(n<.34){visit.hand=h.pos;if(!h.held&&!h.down&&!h.tease){h.tease=snackMesh('peanut',near);h.tease.position.set(0,-.03,-.09);h.tease.scale.setScalar(.7);h.g.add(h.tease)}if(n<.19&&visit.nibble(h)){if(h.held){h.item.scale.multiplyScalar(.75)}if(visit&&visit.bye)drop(h)}}else if(visit.hand===h.pos)visit.hand=null}
   if(h.tease&&(!visit||visit.bye||h.pos.distanceTo(visit.pos)>.36)){h.tease.removeFromParent();h.tease=null}}
  // boop anything soft that drifts within reach
  h.cool-=dt;if(h.cool<0)for(const g of guests)if(g.st==='full'&&!g.boss&&g.root.position.distanceTo(h.pos)<g.size*1.45){h.cool=.6;g.a.bounce(1);g.root.position.addScaledVector(_v.copy(g.root.position).sub(h.pos).normalize(),.6);Snd.bonk(pan(g.pos));buzz(.5,60,h.i)}
  if(pull.on&&pull.hand===h){if(h.lift)fire();else{_q.copy(h.pos).sub(St.REST);if(_q.z<0)_q.z*=.3;_q.clampLength(0,.62);aimSling(_q.add(St.REST))}}
  else if(h.lift&&h.held){const k=h.held,a=h.hist[0],b=h.hist[h.hist.length-1],v=b.p.clone().sub(a.p).divideScalar(Math.max(.02,b.t-a.t)),sp=v.length();if(sp<1.15){v.set(0,0,-1).applyQuaternion(h.g.quaternion).multiplyScalar(14);v.y+=2.4}else v.multiplyScalar(cl(2.5,0,30/sp)).setLength(cl(sp*2.6,9,31));drop(h);toss(h.pos,v,k,sp<1.15?1.5:2.3);buzz(.35,40,h.i)}}
}
// the signboard you point at in VR
const board=(()=>{const c=document.createElement('canvas');c.width=1280;c.height=860;const tx=new T.CanvasTexture(c);tx.colorSpace=T.SRGBColorSpace;tx.anisotropy=4;const m=new T.Mesh(new T.PlaneGeometry(2.1,2.1*860/1280),new T.MeshBasicMaterial({map:tx,transparent:true,toneMapped:false}));m.position.set(0,1.98,-2.5);m.rotation.x=-.03;m.renderOrder=5;m.visible=false;S.add(m);let btn=[],hov=-1,draw=()=>{};const x=c.getContext('2d');
 const rr=(a,b,w,h,r,f,s,l=6)=>{x.beginPath();x.roundRect(a,b,w,h,r);x.fillStyle=f;x.fill();if(s){x.strokeStyle=s;x.lineWidth=l;x.stroke()}},txt=(s,a,b,z,f,al='center',font='Chango')=>{x.font=`${z}px ${font},system-ui`;x.textAlign=al;x.textBaseline='middle';x.fillStyle=f;x.fillText(s,a,b)};
 const star=(a,b,r,on)=>{x.beginPath();for(let i=0;i<10;i++){const q=i%2?r*.45:r,k=-PI/2+i*PI/5;x.lineTo(a+Math.cos(k)*q,b+Math.sin(k)*q)}x.closePath();x.fillStyle=on?'#ffd23f':'rgba(255,255,255,.25)';x.fill()};
 const B={on:false,m,rr,txt,star,x,
  show(f){draw=f;B.on=true;m.visible=true;hov=-1;B.redraw()},hide(){B.on=false;m.visible=false;for(const h of hands)if(h.beam)h.beam.visible=false},
  redraw(){btn=[];x.clearRect(0,0,1280,860);rr(10,10,1260,840,60,'rgba(42,18,64,.94)','#ffd23f',12);draw(B);tx.needsUpdate=true},
  button(label,a,b,w,h,run,o={}){const i=btn.length,on=i===hov;btn.push({a,b,w,h,run});rr(a,b,w,h,o.r||h/2,o.f||'#e8384f',on?'#fff':'rgba(255,255,255,.35)',on?12:5);if(label)txt(label,a+w/2,b+h/2+3,o.z||40,o.c||'#fff')},
  point(){let n=-1;m.updateMatrixWorld();for(const h of hands){h.beam.visible=h.vis;if(!h.vis)continue;_p.setFromMatrixPosition(h.g.matrixWorld);_d.set(0,0,-1).applyQuaternion(h.g.quaternion);m.worldToLocal(_q.copy(_p));_e.copy(_p).add(_d);m.worldToLocal(_e);_e.sub(_q);const k=-_q.z/_e.z;h.beam.scale.z=k>0&&k<9?k:3;if(k>0){const a=((_q.x+_e.x*k)/2.1+.5)*1280,b=(.5-(_q.y+_e.y*k)/(2.1*860/1280))*860,i=btn.findIndex(q=>a>q.a&&a<q.a+q.w&&b>q.b&&b<q.b+q.h);if(i>=0){n=i;if(h.trigP){Snd.start();Snd.click();buzz(.5,40,h.i);const f=btn[i].run;f();if(B.on)B.redraw();return}}}}if(n!==hov){hov=n;B.redraw()}}};return B})();
// small score plate on the left of the rail
const plate=(()=>{const c=document.createElement('canvas');c.width=512;c.height=300;const tx=new T.CanvasTexture(c);tx.colorSpace=T.SRGBColorSpace;const m=new T.Mesh(new T.PlaneGeometry(.36,.211),new T.MeshBasicMaterial({map:tx,transparent:true,toneMapped:false}));m.position.set(-.57,1.08,-.79);m.rotation.set(-.55,.28,0,'YXZ');m.visible=false;S.add(m);const c2=document.createElement('canvas');c2.width=512;c2.height=300;const t2=new T.CanvasTexture(c2);t2.colorSpace=T.SRGBColorSpace;const tipm=new T.Mesh(m.geometry,new T.MeshBasicMaterial({map:t2,transparent:true,toneMapped:false}));tipm.position.set(.6,1.1,-.82);tipm.rotation.set(-.5,-.28,0,'YXZ');tipm.visible=false;S.add(tipm);let was='';
 return{m,tipm,draw(){const x=c.getContext('2d');x.clearRect(0,0,512,300);x.beginPath();x.roundRect(6,6,500,288,36);x.fillStyle='#2a1240';x.fill();x.lineWidth=10;x.strokeStyle='#ffd23f';x.stroke();x.textAlign='center';x.textBaseline='middle';x.fillStyle='#fff';x.font='84px Chango,system-ui';x.fillText(run.score.toLocaleString(),256,92,460);x.fillStyle='#ffd23f';x.font='56px Chango,system-ui';x.fillText('x'+mult(),92,188);for(let i=0;i<STEP;i++){x.beginPath();x.arc(172+i*52,188,18,0,7);x.fillStyle=i<(mult()>=5?STEP:run.streak%STEP)?'#ff6fae':'rgba(255,255,255,.2)';x.fill()}const k=barK();x.fillStyle='rgba(255,255,255,.2)';x.beginPath();x.roundRect(40,240,432,24,12);x.fill();x.fillStyle=boss?'#c8ff7a':'#2ed3b7';x.beginPath();x.roundRect(40,240,Math.max(24,432*k),24,12);x.fill();tx.needsUpdate=true;
  if(tip!==was){was=tip;const y=c2.getContext('2d');y.clearRect(0,0,512,300);y.beginPath();y.roundRect(6,6,500,288,36);y.fillStyle='#fff3dc';y.fill();y.lineWidth=10;y.strokeStyle='#e8384f';y.stroke();y.fillStyle='#2a1240';y.textAlign='center';y.textBaseline='middle';y.font='700 48px "Baloo 2",system-ui';const L=[''];for(const w of tip.split(' ')){const q=L[L.length-1];if(y.measureText(q+' '+w).width>440&&q)L.push(w);else L[L.length-1]=q?q+' '+w:w}const h=Math.min(56,250/L.length);L.forEach((q,i)=>y.fillText(q,256,154+(i-(L.length-1)/2)*h,450));t2.needsUpdate=true}}}})();
const barK=()=>boss&&run.bosses?cl(run.bosses.reduce((a,b)=>a+Math.min(b.fed,b.need),0)/run.bosses.reduce((a,b)=>a+b.need,0),0,1):run.endless?1:cl(1-run.t/run.secs,0,1);

// ---------- screens: the same choices as a page on phones and as a signboard in VR ----------
const fmt=n=>n.toLocaleString();
export const UI={play(i){begin({act:i})},endless(){begin({act:1+(Math.random()*3|0),endless:1})},duel(){duel={who:0,s:[],d:[]};mode='hand';showUI()},duelGo(d){begin({act:duel.act??(duel.act=1+(Math.random()*3|0)),duel:1,diff:d,secs:75})},diff(d){save.diff=d;keep();showUI()},title(){clearAll();mode='title';duel=null;Snd.tune('dawn');Snd.hype(0);L.setSky('dawn');titleCast();showUI()},again(){run.endless?UI.endless():begin({act})},next(){act<3?begin({act:act+1}):UI.title()},resume(){paused=false;showUI()},pause(){if(mode==='act'){paused=true;Snd.pull(0);showUI()}}};
let paused=false;
const starRow=n=>'<i class="st">'+[1,2,3].map(i=>`<svg viewBox="0 0 24 24" class="${i<=n?'on':''}"><path d="M12 1.8l3.1 6.6 7.2.9-5.3 5 1.4 7.1L12 17.8l-6.4 3.6L7 14.300l-5.300-5 7.200-.9z"/></svg>`).join('')+'</i>';
const chips=()=>`<div class="chips" role="group" aria-label="Difficulty">${Object.entries(DIFF).map(([k,d])=>`<button data-do="diff" data-a="${k}" class="${save.diff===k?'sel':''}" aria-pressed="${save.diff===k}">${d.name}</button>`).join('')}</div>`;
const who=()=>duel.s[0]===duel.s[1]?'It\u2019s a tie!':`Player ${duel.s[0]>duel.s[1]?1:2} wins!`;
function showUI(){const p=$('panel');document.body.dataset.mode=paused?'pause':mode;$('hud').hidden=!(mode==='act');$('shellrow').hidden=mode==='act'&&!paused;
 if(vr()){vrUI();return}board.hide();
 if(mode==='act'&&!paused){p.hidden=true;return}p.hidden=false;let h='';
 if(paused)h=`<h2>Paused</h2><div class="btns"><button class="big" data-do="resume">Keep playing</button><button data-do="again">Start again</button><button data-do="title">Main menu</button></div>`;
 else if(mode==='title')h=`<div class="acts">${ACTS.map((a,i)=>`<button data-do="play" data-a="${i}" style="background:${a.css}"><b>Act ${i+1}</b><span>${a.name}</span>${starRow(save.stars[i])}</button>`).join('')}</div>${chips()}<div class="btns two"><button data-do="duel">Two players</button><button data-do="endless">Endless${save.endless?` <small>best ${fmt(save.endless)}</small>`:''}</button></div>`;
 else if(mode==='hand'){const second=duel.who===1;h=`<h2>Player ${duel.who+1}</h2><p>${second?`Player 1 scored <b>${fmt(duel.s[0])}</b>. Hand it over, then pick a level.`:'75 seconds each, same sky. Pick your level.'}</p><div class="btns">${Object.entries(DIFF).map(([k,d])=>`<button class="${k==='normal'?'big':''}" data-do="duelGo" data-a="${k}">${d.name}</button>`).join('')}</div>`}
 else if(mode==='results'){if(duel){if(duel.who===1){mode='hand';return showUI()}h=`<h2>${who()}</h2><p class="vs"><b>${fmt(duel.s[0])}</b><span>Player 1, ${duel.d[0]}</span><b>${fmt(duel.s[1])}</b><span>Player 2, ${duel.d[1]}</span></p><div class="btns"><button class="big" data-do="duel">Rematch</button><button data-do="title">Main menu</button></div>`}
  else h=`<h2>${run.ok?run.won?'Bravo!':'Show\u2019s over!':'The raccoons got the pies!'}</h2>${run.endless||!run.ok?'':starRow(run.stars)}<p class="score">${fmt(run.score)}${run.record?' <small>New best!</small>':''}</p><p>${run.burps} burps, longest chain ${run.bestChain}. ${run.swats} tomatoes swatted.</p><div class="btns">${run.ok&&!run.endless&&act<3?'<button class="big" data-do="next">Next act</button><button data-do="again">Play again</button>':'<button class="big" data-do="again">Play again</button>'}<button data-do="title">Main menu</button></div>`}
 p.innerHTML=h}
$('panel').addEventListener('click',e=>{const b=e.target.closest('[data-do]');if(!b)return;Snd.start();Snd.click();const f=b.dataset.do;if(f==='again'||f==='title')paused=false;UI[f](f==='play'?+b.dataset.a:b.dataset.a)});
$('pause').onclick=()=>UI.pause();
function vrUI(){$('panel').hidden=true;paused=false;const W=1280;if(mode==='act'){board.hide();return}
 if(mode==='results'&&duel&&duel.who===1)mode='hand';
 const lev=(B,y,go)=>Object.entries(DIFF).forEach(([k,d],i)=>B.button(d.name,90+i*375,y,350,96,()=>go(k),{f:(go===UI.diff&&save.diff===k)||(go!==UI.diff&&k==='normal')?'#e8384f':'#5a3a86'}));
 if(mode==='title')board.show(B=>{B.txt('Gulp!',W/2,95,120,'#ffd23f');ACTS.forEach((a,i)=>{const X=70+i*290,c=a.css.match(/#[0-9a-f]{6}/g),g=B.x.createLinearGradient(0,180,0,520);g.addColorStop(0,c[0]);g.addColorStop(.6,c[1]);g.addColorStop(1,c[2]);B.button('',X,180,270,340,()=>UI.play(i),{f:g,r:36});B.txt('Act '+(i+1),X+135,250,54,'#fff');const w=a.name.split(' '),l=Math.ceil(w.length/2);B.x.shadowColor='rgba(30,10,50,.6)';B.x.shadowBlur=10;B.txt(w.slice(0,l).join(' '),X+135,325,34,'#fff','center','"Baloo 2"');B.txt(w.slice(l).join(' '),X+135,368,34,'#fff','center','"Baloo 2"');B.x.shadowBlur=0;for(let s=0;s<3;s++)B.star(X+75+s*60,460,26,s<save.stars[i])});lev(B,555,UI.diff);B.button('Two players',90,690,540,110,UI.duel,{f:'#1f9d94'});B.button('Endless',650,690,540,110,UI.endless,{f:'#1f9d94'})});
 else if(mode==='hand')board.show(B=>{B.txt('Player '+(duel.who+1),W/2,170,110,'#ffd23f');B.txt(duel.who?`Player 1 scored ${fmt(duel.s[0])}`:'75 seconds each, same sky',W/2,320,52,'#fff');B.txt(duel.who?'Swap the headset, then pick a level':'Pick your level',W/2,410,44,'#d9c8ff');lev(B,540,UI.duelGo);B.button('Main menu',440,700,400,90,UI.title,{f:'#5a3a86'})});
 else board.show(B=>{if(duel){B.txt(who(),W/2,150,96,'#ffd23f');for(const i of[0,1]){B.txt(fmt(duel.s[i]),340+i*600,360,92,'#fff');B.txt(`Player ${i+1}, ${duel.d[i]}`,340+i*600,460,42,'#d9c8ff')}B.button('Rematch',190,640,430,120,UI.duel);B.button('Main menu',660,640,430,120,UI.title,{f:'#5a3a86'});return}
  B.txt(run.ok?run.won?'Bravo!':'Show\u2019s over!':'The raccoons got the pies!',W/2,130,run.ok?110:70,'#ffd23f');if(run.ok&&!run.endless)for(let s=0;s<3;s++)B.star(W/2-150+s*150,270,64,s<run.stars);B.txt(fmt(run.score),W/2,420,100,'#fff');B.txt(run.record?'New best!':`${run.burps} burps, longest chain ${run.bestChain}`,W/2,520,46,'#d9c8ff');const nx=run.ok&&!run.endless&&act<3;if(nx)B.button('Next act',80,640,360,120,UI.next);B.button('Play again',nx?460:190,640,nx?360:430,120,UI.again,{f:nx?'#5a3a86':'#e8384f'});B.button('Main menu',nx?840:660,640,nx?360:430,120,UI.title,{f:'#5a3a86'})})}
const ICON={popcorn:'<path fill="#fff0d6" d="M6 14h20l-3 15H9z"/><path fill="#d9273c" d="M9.500 14h3.500l1 15h-3zM19 14h3.500l-2 15H18z"/><g fill="#fff5cf" stroke="#e0b95a" stroke-width=".8"><circle cx="9" cy="11" r="4"/><circle cx="16" cy="8" r="5"/><circle cx="23" cy="11" r="4"/></g>',melon:'<circle cx="16" cy="17" r="12" fill="#5fc25a"/><path d="M10 7c-4 7-4 13 0 20M16 5v24M22 7c4 7 4 13 0 20" fill="none" stroke="#1f6e35" stroke-width="3"/>',chili:'<path d="M5 9c4 13 13 18 24 18C22 24 17 18 15 8z" fill="#ff2a1a"/><path d="M4 9c3-3 8-4 12-1M9 7c-1-3 0-5 2-6" fill="none" stroke="#3f9e3a" stroke-width="3.500" stroke-linecap="round"/>'};
function hud(){hudDirty=0;if(!run)return;$('score').textContent=fmt(run.score);$('mult').textContent='x'+mult();$('streak').style.setProperty('--k',mult()>=5?1:run.streak%STEP/STEP);$('pies').innerHTML=Array.from({length:D.pies},(_,i)=>`<svg viewBox="0 0 24 16" class="${i<run.pies?'':'off'}"><path fill="#c9ccd8" d="M1 7h22l-3 8H4z"/><path fill="#e6a552" d="M1 8C2 1 22 1 23 8z"/><path stroke="#b3123a" stroke-width="1.400" d="M8 6l1-2.500M12 5.500V3M16 6l-1-2.500"/></svg>`).join('');$('pies').setAttribute('aria-label',run.pies+' pies left');
 [0,1].forEach(i=>{const b=$('sp'+i),s=shelf[i];b.hidden=!s;if(s)b.innerHTML=`<svg viewBox="0 0 32 32">${ICON[s.kind]}</svg>`});$('arm').hidden=!armed;if(armed)$('arm').textContent=armed[0].toUpperCase()+armed.slice(1)+' is loaded';plate.draw()}
for(const i of[0,1])$('sp'+i).onclick=e=>{e.stopPropagation();useShelf(i);e.currentTarget.blur()};
function useShelf(i){if(!shelf[i]||armed)return;armed=takeShelf(i);hud()}
const flatSnack=()=>{const k=armed||newSnack();if(armed){armed=null;hudDirty=1}return k};

// ---------- touch and mouse: drag back like a real sling, or tap to toss ----------
let ptr=null,yaw=0,pitch=0,yawT=0,pitchT=0,throwT=0;const ray=new T.Raycaster(),ndc=new T.Vector2();const el=R.domElement;
const scr=(p,o)=>{o.copy(p).project(cam);return{x:(o.x+1)/2*innerWidth,y:(1-o.y)/2*innerHeight,ok:o.z<1}};
el.addEventListener('pointerdown',e=>{Snd.start();if(mode!=='act'||paused||ptr)return;ptr={id:e.pointerId,x:e.clientX,y:e.clientY,cx:e.clientX,cy:e.clientY,t:performance.now(),drag:false};try{el.setPointerCapture(e.pointerId)}catch(_){}});
el.addEventListener('pointermove',e=>{if(!ptr||e.pointerId!==ptr.id)return;ptr.cx=e.clientX;ptr.cy=e.clientY;if(!ptr.drag&&Math.hypot(ptr.cx-ptr.x,ptr.cy-ptr.y)>14){ptr.drag=true;grabSling(null,flatSnack())}});
const upP=e=>{if(!ptr||e.pointerId!==ptr.id)return;const p=ptr;ptr=null;if(p.drag){if(pull.on)fire()}else if(e.type==='pointerup')tap(p.x,p.y)};el.addEventListener('pointerup',upP);el.addEventListener('pointercancel',e=>{if(ptr&&ptr.drag){pull.on=false;setLoad(null);Snd.pull(0)}ptr=null});
function flatAim(dx,dy){const s=Math.min(innerWidth,innerHeight),yw=cl(dx/s*1.7,-1,1),pt=cl(dy/s*1.55-.1,-.2,.95),k=cl(Math.hypot(dx,dy)/s/.32,.2,1);pull.k=k;_d.set(-Math.sin(yw)*Math.cos(pt),Math.sin(pt),-Math.cos(yw)*Math.cos(pt));pull.v.copy(_d).multiplyScalar(17+k*9);pull.p.copy(St.REST).addScaledVector(_d,-k*.34);yawT=yw*.16;pitchT=0}
function tap(x,y){for(const m of toms.slice()){if(m.back)continue;const s=scr(m.p,_q);if(s.ok&&Math.hypot(s.x-x,s.y-y)<85){m.swat();throwT=1;return}}
 if(visit&&!visit.bye){const s=scr(visit.pos,_q);if(Math.hypot(s.x-x,s.y-y)<95){visit.nibble();throwT=1;return}}
 ndc.set(x/innerWidth*2-1,1-y/innerHeight*2);ray.setFromCamera(ndc,cam);let best=null,bd=.075+.05*D.assist;for(const o of targets()){_d.copy(o.root&&o.a&&!o.boss?_q.copy(o.pos).lerp(o.root.position,.4):o.pos).sub(ray.ray.origin);const w=Math.atan(o.r*(o.boss?1.5:1.3)/_d.length()),a=Math.max(0,_d.normalize().angleTo(ray.ray.direction)-w*.6);if(a<bd){bd=a;best=o}}
 const p=V(.3,1.3,-.55),v=ray.ray.direction.clone().multiplyScalar(23);v.y+=1.6;const k=flatSnack();toss(p,v,k,.5,best?{o:best,t:.32+best.pos.distanceTo(p)/27}:null);throwT=1}
// gamepad and keys
let padAim={x:0,y:.25},padOn=false;const keys={};addEventListener('keydown',e=>{if(e.repeat)return;keys[e.code]=1;if(e.code==='Escape'){if(paused)UI.resume();else UI.pause()}if(mode==='act'&&!paused){if(e.code==='Digit1')useShelf(0);if(e.code==='Digit2')useShelf(1);if(e.code==='KeyX')swatNear()}});addEventListener('keyup',e=>keys[e.code]=0);
function swatNear(){const m=toms.filter(m=>!m.back).sort((a,b)=>b.t/b.T-a.t/a.T)[0];if(m)m.swat();else if(visit&&!visit.bye)visit.nibble();throwT=1}
if(window.Pad)Pad.game({menu:()=>vr()||(mode==='act'&&!paused)?null:$('ui'),back:()=>{if(paused)UI.resume();return true},pause:()=>UI.pause(),labels:{'#sp0':3,'#pause':9},help:'Stick: aim · Hold A: pull, let go to fire · X: swat or hand-feed · Y: special',
 release(){if(padOn){padOn=false;pull.on=false;setLoad(null);Snd.pull(0)}},play(p,dt){padAim.x=cl(padAim.x+(p.lx+p.rx)*dt*1.5,-1,1);padAim.y=cl(padAim.y-(p.ly+p.ry)*dt*1.1,-.2,.95);const h=p.held(0)||p.held(7);if(h&&!padOn&&!pull.on){padOn=true;padK=.2;Snd.start();grabSling(null,flatSnack())}if(padOn){padK=Math.min(1,padK+dt*1.6);const s=Math.min(innerWidth,innerHeight);flatAim(-padAim.x*s/1.7,(padAim.y+.1)*s/1.55);pull.k=padK;pull.v.setLength(17+padK*9);if(!h){padOn=false;fire()}}if(p.hit(2)||p.hit(1))swatNear();if(p.hit(3))useShelf(0)}});let padK=0;

// ---------- title show ----------
function titleCast(){for(const g of guests.splice(0))g.kill();const list=portrait?[['elephant',-1.9,4.9,-13,1.25,'drum'],['lion',2.5,4.3,-12,1.15,'cloud'],['penguin',.4,7.4,-14,1.1,'trapeze']]:[['elephant',-6.4,3.4,-15,1.75,'drum'],['lion',6.2,3.1,-14,1.6,'cloud'],['hippo',-10.6,5.8,-21,1.7,'cloud'],['bear',10.4,6.2,-20,1.7,'trapeze']];
 for(const[k,x,y,z,s,r]of list){const g=new Guest(k,{base:V(x,y,z),size:s,ride:r,stay:1e6,up:r==='trapeze'?0:14});guests.push(g)}}

// ---------- frame ----------
function tick(dt){t+=dt;L.skyStep(dt);W.step(dt,t);
 if(!paused){for(let i=timers.length-1;i>=0;i--){const q=timers[i];if((q.d-=dt)<=0){timers.splice(i,1);if(q.run===run)q.f()}}
  if(mode==='act')director(dt);
  for(const l of[guests,coons,shots,gifts,hoops,parade]){for(const o of l.slice())if(!o.dead)o.step(dt);for(let i=l.length-1;i>=0;i--)if(l[i].dead)l.splice(i,1)}for(const m of toms.slice())m.step(dt);if(visit)visit.step(dt);
  for(let i=falling.length-1;i>=0;i--){const f=falling[i];f.t-=dt;f.v+=(f.v>0?9:-9)*dt;f.m.position.y+=f.v*dt;if(f.t<=0){f.m.removeFromParent();falling.splice(i,1)}}
  stepBits(dt);stepWords(dt);stepShelf(dt)}
 for(const w of waves)if(w.t<1){w.t+=dt*(w.R>20?.75:1.9);w.m.scale.setScalar(.3+w.R*(1-Math.pow(1-Math.min(1,w.t),3)));w.m.material.uniforms.k.value=Math.min(1,w.t);if(w.t>=1)w.m.visible=false}
 flash=Math.max(0,flash-dt*.7);L.U.u_flash.value=flash;shake=Math.max(0,shake-dt*1.7);
 if(gooT>0){gooT-=dt;goo.visible=gooT>0;goo.children.forEach((m,i)=>{m.position.y-=dt*(.02+(i%4)*.03);m.scale.y+=dt*.02;m.material.opacity=Math.min(.94,gooT*2)})}
 basket.userData.flame.scale.set(1+Math.sin(t*31)*.06,1+Math.sin(t*23)*.12+(shake>.3?.5:0),1+Math.cos(t*29)*.06);
 if(ptr&&ptr.drag)flatAim(ptr.cx-ptr.x,ptr.cy-ptr.y);else if(!padOn){yawT=0}
 stepSling(dt);showArc();if(tipT>0){tipT-=dt;if(tipT<=0)hudDirty=1}
 if(!vr()){yaw+=(yawT-yaw)*Math.min(1,dt*6);const y=Math.sin(t*.55)*.02,up=mode==='title'?(portrait?.2:-.03):portrait?.2:.115;cam.position.set(Math.sin(t*.3)*.015,EYE.y+.03+y,.42);cam.rotation.set(up+Math.sin(t*61)*shake*.012,-yaw*-1+Math.sin(t*53)*shake*.012,Math.sin(t*.37)*.006,'YXZ');flatHands(dt)}
 if(hudDirty)hud();const bk=barK2();if(bk!==lastBar){lastBar=bk;$('bar').style.setProperty('--k',bk/100);if(vr()&&run)plate.draw()}$('tip').textContent=tipT>0&&mode==='act'?tip:'';plate.tipm.visible=vr()&&mode==='act'&&tipT>0;plate.m.visible=vr()&&mode==='act'}
let lastBar=-1;const barK2=()=>run&&mode==='act'?Math.round(barK()*100):0;
function flatHands(dt){throwT=Math.max(0,throwT-dt*3.6);const L0=hands[0],R0=hands[1],pl=pull.on;const k=portrait?.55:1,on=mode==='act';for(const h of hands){h.g.visible=on;for(const m of h.m)m.rotation.z=h.i?-.2:.2;h.m[1].visible=h.i===1&&pl;h.m[0].visible=!h.m[1].visible;if(h.beam)h.beam.visible=false}if(!on)return;
 L0.g.position.set(-.5*k,1.285+Math.sin(t*1.7)*.008,-.6);L0.g.rotation.set(.95,-.25,0);
 if(pl){R0.g.position.copy(pull.p).add(_e.set(.0,-.01,.05));R0.g.rotation.set(.1,0,0)}else{const e=Math.sin(throwT*PI);R0.g.position.set(.5*k-e*.12,1.285+e*.12+Math.sin(t*1.9)*.008,-.6-e*.28);R0.g.rotation.set(.95-e*1.7,.25,0)}}
let last=0,slow=0,frames=0;
function frame(now,fr){const dt=Math.min(.05,Math.max(0,(now-last)/1000||0));last=now;if(vr()){xrHands(fr,dt);tick(dt)}else{tick(dt);// step the picture down a notch on slow phones
  if(++frames>90&&dt>1.8/(GameShell.power.rate||60)&&!document.hidden){if(++slow>70&&px>1){px=Math.max(1,px-.35);R.setPixelRatio(px);slow=0}}else slow=Math.max(0,slow-.5)}
 R.render(S,cam)}
addEventListener('visibilitychange',()=>{if(document.hidden&&!vr())UI.pause()});

// ---------- opening ----------
async function boot(){const bar=$('loadk'),step=async(k,f)=>{bar.style.setProperty('--k',k);await new Promise(r=>setTimeout(r,0));return f()};
 try{await Promise.all([document.fonts.load('40px Chango'),document.fonts.load('700 20px "Baloo 2"')])}catch(e){}
 L.setSky('dawn',true);await step(.05,()=>{L.cloudTex();S.add(L.skyDome(),L.cloudSea())});
 const ks=['elephant','hippo','lion','bear','penguin','raccoon'];for(let i=0;i<ks.length;i++)await step(.1+i*.055,()=>sculptAnimal(ks[i]));for(const[i,k]of['elephant','raccoon','giraffe','whale'].entries())await step(.52+i*.045,()=>sculptAnimal(k,true));
 await step(.72,()=>St.cloudGeo.forEach(f=>f()));await step(.78,()=>{W=St.farWorld(S)});await step(.86,()=>{basket=St.basket();sling=St.slingshot();S.add(basket,sling);addGloves()});
 await step(.92,()=>{for(const n in St.SNACK)St.SNACK[n]();for(let i=0;i<5;i++){const m=snackMesh('pie',near);m.scale.setScalar(.82);m.position.set(-.86+i*.105+(i>2?-.26:0),St.RAIL-.065+(i>2?.045:0),-.5+(i>2?.02:0));m.position.set(-.85+(i%3)*.17+(i>2?.085:0),St.RAIL-.068+(i>2?.05:0),-.5);S.add(m);pies.push(m)}});
 await step(.97,()=>{titleCast();tick(.001);for(const o of['drum','trapeze','hoop','fire','rballoon','gift'])St.prop(o);R.compile(S,cam)});
 ready=true;$('load').remove();document.body.dataset.ready=1;showUI();
 // headset
 const vb=$('vr');vb.onclick=async()=>{Snd.start();try{const s=await navigator.xr.requestSession('immersive-vr',{optionalFeatures:['local-floor','hand-tracking'].slice(0,1)});await R.xr.setSession(s);cal=8;ptr=null;paused=false;showUI();s.addEventListener('end',()=>{rig.position.set(0,0,0);rig.rotation.set(0,0,0);board.hide();for(const h of hands)drop(h);fit();if(mode==='act')paused=true;showUI()})}catch(e){console.warn(e)}};
 if(window.GameShell){GameShell.row($('shellrow'),()=>vb);GameShell.vrMenu(T,R,{x:1,title:'Gulp!',items:()=>[...(mode==='act'?[{label:'Start again',close:1,run(){duel?UI.duel():UI.again()}}]:[]),{label:'Main menu',close:1,run:UI.title},{label:'Recentre view',close:1,run:recentre}]})}
 R.setAnimationLoop(frame)}
window.__g={tick,render:()=>R.render(S,cam),R,S,cam,get s(){return{mode,run,guests,coons,toms,shots,gifts,hoops,visit,boss,shelf,pull,hands,duel,paused,board,save,D}},UI,targets,toss,tap,launch,finale,finish,gift,hoop,visitor,lob,Coon,Guest,solve,V,useShelf,later,recentre,stop(){R.setAnimationLoop(null)},score:n=>score(n)};
boot();
