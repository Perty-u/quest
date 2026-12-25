/* Shared by the Ramblers levels.
   RideMap(mode,state)     what every button does right now, with a title and a tip, for whatever you are riding
   RidePads(T,rig,renderer) the real controllers in your hands: buttons in use are gold, and looking at one brings up labels pinned to its buttons
   FirstPerson(T,o)        see it from the seat: helicopters, balloons and the parachute, on a phone and in the headset */
(()=>{
const TIPS={
 foot:['Walk into a steep wall to climb it'],climb:['Hammer A to leap your way up'],glide:['Tip: hold the trigger to dive, let go to float'],
 ebike:['Boost at a lip for big air'],mtb:['Boost at a lip for big air'],car:['On a road it steers itself'],bus:['On a road it steers itself'],solar:['On a road it steers itself'],
 truck:['Easy on the stick over ledges'],rover:['Low gravity: long jumps'],rc:['Ride up a curved wall: you fly, turn and drop back in'],moto:['Full stick and Boost for the dunes'],racer:['Point it straight and hold the trigger'],dino:['He goes where you point'],
 sled:['Any lip will throw you'],ski:['Point downhill and tuck'],foil:['Jump off the back of a swell'],efoil:['Jump off the back of a swell'],wing:['Jump off the back of a swell'],kite:['Jump, then trigger for a megaloop'],jet:['Hit the drops fast'],jetski:['Hit the ramps fast'],raft:['Keep her pointed down the rapids'],
 van:['On a road it steers itself'],board:['Point downhill and tuck'],ram:['Run straight up the cliffs'],elk:['Walk slowly and the herd follows'],moose:['You can wade the shallows'],lion:['Leap off anything high'],fly:['Up and trigger to climb'],mine:['Hold A to jump further'],steam:['Hold the trigger for more steam'],
 ferry:['Pull up beside a pier to dock'],yacht:['Take the big swells head on'],pontoon:['She floats, she flips'],swan:['Pedal gently'],skate:['Pump the walls, no need to push'],tech:['Sail across the wind'],
 airboat:['It slides: turn early, then power out'],ride:['Boost on the way up. Jump at the top'],rocket:['Wait until you are properly high'],
 heli:['Let go of everything and it hovers'],balloon:['The wind changes as you climb'],train:['Lean in the air to switch track']};
window.RideMap=(m,s={})=>{
 const l={stick:'Steer and go',trigger:'Boost',upper:s.y||'Next stamp',lower:'Menu'},r={stick:'Turn view, zoom',trigger:'Boost',lower:'Jump, then tricks'};let key=m,title=s.name||'';
 if(s.climb){key='climb';title='Climbing';l.stick='Shuffle';delete l.trigger;delete r.trigger;r.lower='Leap up';r.upper='Let go'}
 else if(s.glide){key='glide';title='Parachute';l.stick='Steer';l.trigger=r.trigger='Dive';r.upper='Cut the chute';delete r.lower}
 else if(m==='heli'){l.stick=s.fpv?'Turn, fly forward':'Fly';l.trigger=r.trigger='Up';l.grip=r.grip='Down';r.lower='Jump out'}
 else if(m==='ride'){delete l.stick;l.trigger=r.trigger='Faster';r.lower='Jump out'}
 else if(m==='rocket'){delete l.stick;delete l.trigger;delete r.trigger;r.lower='Jump out'}
 else if(m==='airboat'){l.trigger=r.trigger='Full throttle'}
 else if(m==='balloon'){l.stick='Blow along';l.trigger=r.trigger='Burner';l.grip=r.grip='Sink';r.lower='Jump out'}
 else if(m==='foot'){r.lower='Jump';r.upper='Chute, in the air'}
 else if(m==='ski'||m==='board'){l.trigger=r.trigger='Tuck'}
 else if(m==='ram'){l.trigger=r.trigger='Charge'}
 else if(m==='kite'){l.trigger=r.trigger='Boost, megaloop'}
 else if(m==='raft'){l.trigger=r.trigger='Paddle hard'}
 else if(m==='ferry'){l.trigger=r.trigger='Full steam, dock'}
 if(s.air&&!s.glide&&!s.climb)r.lower='Trick';
 let tip=(TIPS[key]||[''])[0];
 if(s.craft){const w=/^(sled|ski|board|car|van|ram|elk|moose|lion|ebike)$/.test(m)?'ride':'craft';l.upper='Change '+w;tip='Y: change '+w+'. Next: '+s.craft}
 if(s.fly){l.upper=s.fpv?'Outside view':'First person';tip=s.fpv?'Y: back outside. Turn your head to look round':'Y: first person, seen from the seat';r.stick=s.fpv?'Turn view':r.stick}
 Object.assign(l,s.left);Object.assign(r,s.right);return{title,tip,left:l,right:r}};

/* ================= the controllers in your hands ================= */
const BTN={trigger:0,grip:1,stick:3,lower:4,upper:5},NAME={left:{trigger:'Trigger',stick:'Stick',upper:'Y',lower:'X',grip:'Grip'},right:{trigger:'Trigger',stick:'Stick',upper:'B',lower:'A',grip:'Grip'}};
/* labels stack down the outer side of each hand, top button first, so two hands held together never cover each other's */
const SLOT=['trigger','upper','lower','stick','grip'];
window.RidePads=(T,rig,renderer)=>{const M=window.PadModel;if(!M)return null;
 const raw=Uint8Array.from(atob(M.b64),c=>c.charCodeAt(0)),ip=new Int16Array(raw.buffer,0,M.nv*3),ii=new Uint16Array(raw.buffer.slice(M.nv*6));
 const mat=new T.MeshBasicMaterial({vertexColors:true,fog:false,toneMapped:false});/* always in front of the scenery, but still solid to itself */
 mat.onBeforeCompile=s=>{s.vertexShader=s.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\ngl_Position.z=mix(-gl_Position.w,gl_Position.z,.02);')};
 const V=()=>new T.Vector3(),C=V(),H=V(),F=V(),N=V(),R=V(),U=V(),B=V(),A=V(),up=new T.Vector3(0,1,0),inv=new T.Matrix4(),bm=new T.Matrix4(),col=new T.Color();
 const sides=['left','right'].map((hand,h)=>{const sx=h?-1:1,g=new T.BufferGeometry(),P=new Float32Array(M.nv*3);for(let i=0;i<P.length;i++)P[i]=ip[i]*1e-5*(i%3?1:sx);const I=new Uint16Array(ii);if(h)for(let i=0;i<I.length;i+=3){const t=I[i];I[i]=I[i+1];I[i+1]=t}
  g.setAttribute('position',new T.BufferAttribute(P,3));g.setIndex(new T.BufferAttribute(I,1));g.computeVertexNormals();const n=g.attributes.normal.array,sh=new Float32Array(M.nv);for(let i=0;i<M.nv;i++)sh[i]=.50+.50*Math.max(0,n[i*3]*-.25+n[i*3+1]*.75+n[i*3+2]*.55);g.deleteAttribute('normal');g.setAttribute('color',new T.BufferAttribute(new Float32Array(M.nv*3),3));
  const grip=new T.Group();grip.visible=false;rig.add(grip);const mesh=new T.Mesh(g,mat);mesh.renderOrder=20;mesh.frustumCulled=false;grip.add(mesh);
  const at={};for(const p of M.parts)at[p.k]=new T.Vector3(p.c[0]*sx,p.c[1],p.c[2]);
  const tags={};for(const k of SLOT){const c=document.createElement('canvas');c.width=420;c.height=132;const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.minFilter=T.LinearFilter;t.generateMipmaps=false;const m=new T.Mesh(new T.PlaneGeometry(.112,.0352),new T.MeshBasicMaterial({map:t,transparent:true,depthTest:false,depthWrite:false,fog:false,toneMapped:false}));m.renderOrder=47;m.frustumCulled=false;m.visible=false;rig.add(m);tags[k]={c,t,m,text:''}}
  const lg=new T.BufferGeometry();lg.setAttribute('position',new T.BufferAttribute(new Float32Array(5*4*3),3));const li=[];for(let i=0;i<5;i++)li.push(i*4,i*4+1,i*4+2,i*4+2,i*4+1,i*4+3);lg.setIndex(li);const lines=new T.Mesh(lg,new T.MeshBasicMaterial({color:0xffd25e,transparent:true,depthTest:false,depthWrite:false,fog:false,toneMapped:false,side:T.DoubleSide}));lines.renderOrder=46;lines.frustumCulled=false;lines.visible=false;rig.add(lines);
  return{hand,h,grip,mesh,sh,at,tags,lines,use:{},key:'',g:0}});
 function paint(s,down){const k=JSON.stringify([Object.keys(s.use),down]);if(k===s.key)return;s.key=k;const a=s.mesh.geometry.attributes.color,q=a.array;for(const p of M.parts){col.set(p.k==='body'?0x4a4e5c:down[p.k]?0x4de3ff:s.use[p.k]?0xffc83a:0x2b2e38);for(let i=p.v;i<p.v+p.n;i++){q[i*3]=col.r*s.sh[i];q[i*3+1]=col.g*s.sh[i];q[i*3+2]=col.b*s.sh[i]}}a.needsUpdate=true}
 function write(s,k,text){const t=s.tags[k];if(t.text===text)return;t.text=text;if(!text)return;const x=t.c.getContext('2d'),nm=NAME[s.hand][k];x.clearRect(0,0,420,132);x.beginPath();x.roundRect(3,3,414,126,30);x.fillStyle='rgba(20,16,40,.95)';x.fill();x.strokeStyle='#ffd25e';x.lineWidth=5;x.stroke();
  x.textBaseline='middle';x.textAlign='center';x.font='900 '+(nm.length>1?30:54)+'px system-ui,sans-serif';const bw=nm.length>1?x.measureText(nm).width+26:70;x.beginPath();x.roundRect(16,66-35,bw,70,nm.length>1?18:35);x.fillStyle='#ffd25e';x.fill();x.fillStyle='#14102a';x.fillText(nm,16+bw/2,68);
  x.fillStyle='#fff';x.textAlign='left';const w=420-bw-46;let z=46,L=[text];for(;z>24;z-=2){x.font='800 '+z+'px system-ui,sans-serif';L=[];let l='';for(const q of text.split(' ')){const n=l?l+' '+q:q;if(x.measureText(n).width>w&&l){L.push(l);l=q}else l=n}L.push(l);if(L.length<=2&&L.every(q=>x.measureText(q).width<=w))break}
  L.slice(0,2).forEach((l,i)=>x.fillText(l,bw+30,68+(i-(Math.min(2,L.length)-1)/2)*(z+4)));t.t.needsUpdate=true}
 return{grips:sides.map(s=>s.grip),sides,
  set(map){for(const s of sides){s.use=map[s.hand]||{};for(const k of SLOT)write(s,k,s.use[k]||'')}},
  hide(){for(const s of sides){s.g=0;s.grip.visible=false;s.lines.visible=false;for(const k in s.tags)s.tags[k].m.visible=false}},
  update(cam,dt,off){rig.updateWorldMatrix(true,false);inv.copy(rig.matrixWorld).invert();H.setFromMatrixPosition(cam.matrixWorld).applyMatrix4(inv);F.set(0,0,-1).transformDirection(cam.matrixWorld).transformDirection(inv);const now=window.GameShell.pads(renderer.xr.getSession());
   for(const s of sides){const src=now[s.hand],b=src&&src.gamepad?src.gamepad.buttons:[],down={};for(const k in BTN)if(b[BTN[k]]&&b[BTN[k]].pressed)down[k]=1;paint(s,down);
    C.copy(s.grip.position);N.copy(H).sub(C);const d=N.length();N.divideScalar(d||1);const a=Math.acos(Math.max(-1,Math.min(1,-N.dot(F)))),on=s.grip.visible&&!off&&d>.1&&d<1.1&&a<(s.g>.05?.56:.42);
    s.g+=((on?1:0)-s.g)*(1-Math.exp(-dt*(on?9:7)));const show=s.g>.03;s.lines.visible=show;R.crossVectors(up,N).normalize();U.crossVectors(N,R);bm.makeBasis(R,U,N);const q=s.lines.geometry.attributes.position.array,z=.8+.45*s.g;let i=0;q.fill(0);
    const used=SLOT.filter(k=>s.tags[k].text);for(const k of SLOT){const t=s.tags[k],use=show&&!!t.text;t.m.visible=use;if(!use){i++;continue}const sd=s.h?1:-1;A.copy(C).addScaledVector(R,sd*.105*z).addScaledVector(U,(.012+((used.length-1)/2-used.indexOf(k))*.038)*z).addScaledVector(N,.035);t.m.position.copy(A);t.m.quaternion.setFromRotationMatrix(bm);t.m.scale.setScalar(z);t.m.material.opacity=s.g;
     B.copy(s.at[k]).applyQuaternion(s.grip.quaternion).add(C).addScaledVector(N,.012);A.addScaledVector(R,-sd*.056*z);const w=.0009;[[A,1],[A,-1],[B,1],[B,-1]].forEach(([p,e],j)=>{const o=(i*4+j)*3;q[o]=p.x+U.x*w*e;q[o+1]=p.y+U.y*w*e;q[o+2]=p.z+U.z*w*e});i++}
    s.lines.material.opacity=s.g*.9;s.lines.geometry.attributes.position.needsUpdate=true}}}};

/* ================= first person ================= */
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a)),clamp=(v,a,b)=>v<a?a:v>b?b:v;
/* one big labelled button in the lower left corner, above Menu, for whatever matters right now. Clear of the thumbs and the middle of the picture */
let styled=0;function SideButton(id,icon,go){if(!styled){styled=1;const css=document.createElement('style');css.textContent=`.sideB{position:fixed;left:max(12px,env(safe-area-inset-left));bottom:calc(58px + env(safe-area-inset-bottom));z-index:6;display:flex;align-items:center;gap:9px;background:var(--paper);color:var(--ink);border:3px solid var(--ink);border-radius:11px;padding:8px 14px 8px 10px;font-weight:800;font-size:17px;line-height:1.1;text-align:left;touch-action:manipulation}.sideB svg{width:30px;height:30px;flex:none}.sideB i{display:block;font-style:normal;font-weight:500;font-size:13px;margin-top:2px}.sideB.on{background:var(--ink);color:var(--paper)}.sideB[hidden],body:has(#gs-over:not([hidden])) .sideB,body:has(#map:not([hidden])) .sideB{display:none!important}@media (max-width:760px) and (min-height:481px){body:has(.sideB:not([hidden])) #toast{bottom:calc(126px + env(safe-area-inset-bottom))}}@media (max-height:480px){.sideB{padding:5px 11px 5px 8px;font-size:15px}.sideB svg{width:24px;height:24px}.sideB i{font-size:12px}}`;document.head.appendChild(css)}
 const b=document.createElement('button');b.id=id;b.className='sideB';b.type='button';b.hidden=true;b.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">'+icon+'</svg><span><b></b><i></i></span>';b.addEventListener('pointerdown',e=>e.stopPropagation());b.onclick=e=>{e.stopPropagation();b.blur();go()};document.body.appendChild(b);
 const T=b.querySelector('b'),I=b.querySelector('i');let was='';return(t,sub='',on=false)=>{const k=t+'|'+sub+on;if(k===was)return;was=k;b.hidden=!t;b.classList.toggle('on',on);if(t){T.textContent=t;I.textContent=sub}}}
/* out on open water: next() names the craft you would change to, or '' when there is nothing to change */
window.CraftButton=o=>{const say=SideButton('craftB','<path d="M3 17c1.6 1.4 3.2 1.4 4.8 0s3.2-1.4 4.8 0 3.2 1.4 4.8 0 2.2-1.2 3.6-.4"/><path d="M5 9h12l-3-3M19 12H7"/>',o.go);return{step(){const n=o.next();say(n?(o.title&&o.title())||'Change craft':'',n?'Next: '+n:'')}}};
/* can(): what is flying, if anything */
window.FirstPerson=(T,o)=>{const S=o.S;
 const say=SideButton('fpvB','<path d="M2 12s3.8-6.5 10-6.5S22 12 22 12s-3.8 6.5-10 6.5S2 12 2 12z"/><circle cx="12" cy="12" r="3" fill="currentColor"/>',()=>o.only?o.toggle():api.toggle());
 const button=(k,on)=>k?say(on?'Outside view':'First person',on?'Drag to look round':k==='heli'?'See it from the cockpit':k==='balloon'?'See it from the basket':k==='ride'||k==='rocket'?'See it from your seat':'See it from the harness',on):say('');
 if(o.only)return{toggle:o.toggle,step(){button(o.can(),!!S.fpv)}};
 let on=false,want=false,was='',look={y:0,p:0,t:9},lastYaw=0,pitch0=0,em='',h0=[0,1.6,0],f0=0,off=0;const q=new T.Quaternion(),qy=new T.Quaternion(),e=new T.Euler();
 const EYE=Object.assign({heli:[0,2.46,-.52],glide:[0,1.70,-.16],balloon:[0,2.05,0]},o.eye);
 function enter(k){on=true;S.fpv=k;look={y:0,p:0,t:9};if(k!=='balloon')o.setYaw(S.yaw);lastYaw=o.getYaw();pitch0=o.getPitch();S.stick=undefined}
 function leave(){on=false;S.fpv=0;o.me().visible=true;if(!o.XR.on){o.lens();o.reset()}o.setPitch(pitch0);if(was!=='balloon')o.setYaw(S.yaw)}
 const api={can:()=>!!o.can(),get on(){return on},
  toggle(){const k=o.can();if(!k)return false;if(on)leave();else enter(k);want=on;if(o.XR.on)o.toast(on?'Turn your head to look round. Y: outside':'Outside view',1.7);o.swap&&o.swap();return true},
  /* once chosen, the next flight starts in the seat too */
  step(dt){const k=o.can()||'';if(on&&(!k||k!==S.fpv))leave();if(k&&!on&&want&&was!==k)enter(k);was=k;if(on)o.me().visible=false;button(k,on)},
  /* on a flat screen */
  seat(dt){const c=o.camera,k=S.fpv,wide=innerWidth>innerHeight,fov=wide?72:84;if(c.fov!==fov||c.near!==.07){c.fov=fov;c.near=.07;c.updateProjectionMatrix()}
   const dy=wrap(o.getYaw()-lastYaw),dp=o.getPitch()-pitch0;o.setPitch(pitch0);look.p=clamp(look.p-dp*1.3,-1.25,1.1);if(Math.abs(dy)+Math.abs(dp)>1e-4)look.t=0;else look.t+=dt;
   const[x,y,z]=EYE[k];
   if(k==='balloon'){if(look.t>4)look.p*=1-Math.min(1,dt*.8);lastYaw=o.getYaw();const a=lastYaw;c.position.set(S.x+Math.sin(a)*.34,S.y+y,S.z+Math.cos(a)*.34);c.quaternion.setFromEuler(e.set(-.16+look.p,a,0,'YXZ'));return}
   look.y=clamp(look.y+dy,-2.8,2.8);if(look.t>1.2){const f=1-Math.min(1,dt*1.8);look.y*=f;look.p*=f}
   o.player.updateWorldMatrix(true,true);c.position.set(x,y,z).applyMatrix4(o.holder.matrixWorld);o.holder.getWorldQuaternion(q);qy.setFromEuler(e.set(0,S.yaw,0,'YXZ'));q.slerp(qy,k==='glide'?.45:.25);
   c.quaternion.copy(q).multiply(qy.setFromEuler(e.set((k==='glide'?-.24:-.10)+look.p,look.y,0,'YXZ')));o.setYaw(S.yaw);lastYaw=S.yaw;S.stick=undefined},
  /* in the headset: life size, sitting where the pilot sits. The horizon stays level whatever the craft does */
  rig(fr,dt){const XR=o.XR,k=on?S.fpv:'';if(k!==em){if(k){if(!fr)return false;const v=fr.getViewerPose(o.renderer.xr.getReferenceSpace());if(!v)return false;const m=v.transform.matrix;h0=[m[12],m[13],m[14]];f0=Math.atan2(m[8],m[10]);off=0;lastYaw=o.getYaw();em=k}else{em='';o.setYaw(S.yaw);o.recentre();return false}}
   if(!em)return false;const bal=em==='balloon',r=o.rig,st=o.stage;let Y;if(bal)Y=o.getYaw();else{off=wrap(off+wrap(o.getYaw()-lastYaw));o.setYaw(S.yaw);lastYaw=S.yaw;Y=S.yaw+off}
   const yw=Y-f0,c=Math.cos(yw),s=Math.sin(yw),[ex,ey,ez]=EYE[em],W=bal?Y:S.yaw,C=Math.cos(W),D=Math.sin(W),z=bal?.30:ez;r.scale.setScalar(1);r.rotation.y=yw;r.position.set(S.x+ex*C+z*D-(h0[0]*c+h0[2]*s),S.y+ey-h0[1],S.z-ex*D+z*C-(-h0[0]*s+h0[2]*c));
   st.position.set(h0[0]-Math.sin(f0)*.2,h0[1]-.95,h0[2]-Math.cos(f0)*.2);st.rotation.y=f0;const u=o.hudM;u.visible=true;u.material.opacity=1;u.position.set(-.72,.62,-.75);u.scale.setScalar(.7);u.rotation.set(-.2,.7,0,'YXZ');o.mapM.visible=o.map();o.mapM.position.set(0,.95,-1);
   if(o.QC){const p=o.QC.panel;p.visible=true;p.material.opacity=1;p.position.set(-.55,.44,-.7);p.scale.setScalar(.55);p.rotation.set(-.25,.55,0,'YXZ');o.QC.update(o.renderer.xr.getCamera(),[])}
   const cam=o.camera;if(Math.abs(cam.far-1700)>1){cam.near=.05;cam.far=1700;cam.updateProjectionMatrix()}return true}};
 return api};
})();
