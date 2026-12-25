/* The headset menu, the same in every game: X on the left controller opens and closes it (so does the
   left controller's own menu button, where the browser passes it on). Nothing floats in view while you
   play. The game holds still while it is open. Drawn in the headset's own space, so table scale and
   camera rigs don't matter. Pass x:1 to have X read here; games that read X themselves call toggle().
   If the headset is only tracking bare hands, or one of its own
   windows has taken the controllers, a small card says so. */
window.VRMenu=(T,renderer,o)=>{
 const W=900,H=1100,PX=.00078;
 const sheet=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;const t=new T.CanvasTexture(c);t.minFilter=T.LinearFilter;t.generateMipmaps=false;if(T.SRGBColorSpace&&'colorSpace'in t)t.colorSpace=T.SRGBColorSpace;
  const m=new T.MeshBasicMaterial({map:t,transparent:true,depthTest:false,depthWrite:false,fog:false,toneMapped:false,side:T.DoubleSide});
  const mesh=new T.Mesh(new T.PlaneGeometry(w*PX,h*PX),m);mesh.renderOrder=999;mesh.frustumCulled=false;mesh.visible=false;return{c,x:c.getContext('2d'),t,m,mesh}};
 const panel=sheet(W,H),card=sheet(700,120);
 const dots=[0,1].map(()=>{const d=new T.Mesh(new T.SphereGeometry(.008,10,8),new T.MeshBasicMaterial({color:0x4de3ff,depthTest:false,depthWrite:false,transparent:true,fog:false,toneMapped:false}));d.renderOrder=1001;d.frustumCulled=false;d.visible=false;return d});
 const rays=[0,1].map(()=>{const g=new T.BufferGeometry().setFromPoints([new T.Vector3(),new T.Vector3(0,0,-1)]),l=new T.Line(g,new T.LineBasicMaterial({color:0x4de3ff,depthTest:false,transparent:true,opacity:.8,fog:false,toneMapped:false}));l.renderOrder=1000;l.frustumCulled=false;l.visible=false;return l});
 const all=[panel.mesh,card.mesh,...dots,...rays];
 let open=false,hits=[],hover=-1,noPads=0,lastT=0,yaw=null,pitchY=0,scene=null,cam=null,game=null;const prev=new Map(),waiting=new Set();
 const box=(x,a,b,w,h,r,f,s,lw)=>{x.beginPath();x.roundRect(a,b,w,h,r);x.fillStyle=f;x.fill();if(s){x.strokeStyle=s;x.lineWidth=lw||5;x.stroke()}};
 const items=()=>[{label:'Resume',main:1,close:1,run(){}},...(o.items?o.items():[]),{label:o.upName||'All games',close:1,run(){const h=o.up||new URL('../',o.home||location.href).href;end().then(()=>location.href=h)}},{label:'Exit VR',exit:1,close:1,run:()=>end()}];
 function end(){const s=renderer.xr.getSession();return s?s.end():Promise.resolve()}
 let list=[],drawn='';
 function draw(){const x=panel.x,rest=list.slice(1,-2),rows=Math.ceil(rest.length/2),step=Math.min(122,Math.floor((H-520)/Math.max(1,rows))),h=250+rows*step+260;x.clearRect(0,0,W,H);const top=(H-h)/2;
  box(x,6,top,W-12,h,44,'rgba(20,16,44,.96)','#fff');x.textAlign='center';x.textBaseline='middle';x.fillStyle='#fff';x.font='900 54px system-ui,sans-serif';x.fillText(o.title||'Paused',W/2,top+60);
  x.font='600 30px system-ui,sans-serif';x.fillStyle='#b9c4ff';x.fillText(window.Revs?window.Revs.line():'',W/2,top+112);
  hits=[];const btn=(i,a,b,w,hh)=>{const it=list[i],on=i===hover;hits.push({i,x:a,y:b,w,h:hh});box(x,a,b,w,hh,hh/2,it.main?'#ffd23f':it.exit?'#c9362f':'#2f2a63',on?'#4de3ff':'rgba(255,255,255,.5)',on?10:4);x.fillStyle=it.main?'#1b1430':'#fff';let s=44;do{x.font='800 '+s+'px system-ui,sans-serif';s-=2}while(x.measureText(it.label).width>w-36&&s>22);x.fillText(it.label,a+w/2,b+hh/2+2)};
  btn(0,40,top+145,W-80,96);rest.forEach((it,k)=>btn(k+1,40+(k%2)*420,top+266+Math.floor(k/2)*step,rest.length%2&&k===rest.length-1?W-80:400,step-18));
  const y=top+276+rows*step;btn(list.length-2,40,y,400,104);btn(list.length-1,460,y,400,104);panel.t.needsUpdate=true}
 let said='';function drawCard(m){if(m===said)return;said=m;const x=card.x;x.clearRect(0,0,700,120);box(x,4,4,692,112,40,'rgba(27,20,48,.92)','#fff');x.fillStyle='#fff';x.textAlign='center';x.textBaseline='middle';x.font='800 46px system-ui,sans-serif';x.fillText(m,350,62,650);card.t.needsUpdate=true}
 const audio=v=>{for(const c of window.__audio||[])try{v?c.resume():c.suspend()}catch(e){}};
 function show(v){if(v===open)return;open=v;hover=-1;if(v){list=items();drawn='';draw();window.Revs&&window.Revs.load().then(()=>open&&draw())}audio(!v);
  /* whatever is being held right now must be let go before the game hears it again */
  const s=renderer.xr.getSession();if(s)for(const i of s.inputSources)waiting.add(i)}
 function toggle(){if(!open&&o.busy&&o.busy())o.back();else show(!open)}
 function pick(n){const it=list[n];if(!it)return;if(it.close){show(false);it.run()}else{audio(1);it.run();list=items();draw()}}
 /* where each controller points, met with a flat panel: both are in the headset's reference space */
 const q=new T.Quaternion(),p=new T.Vector3(),d=new T.Vector3(),iq=new T.Quaternion(),lo=new T.Vector3(),ld=new T.Vector3();
 function meet(mesh){iq.copy(mesh.quaternion).invert();lo.copy(p).sub(mesh.position).applyQuaternion(iq);ld.copy(d).applyQuaternion(iq);if(ld.z>-1e-3)return null;const t=-lo.z/ld.z;return t>0?{u:lo.x+ld.x*t,v:lo.y+ld.y*t,t}:null}
 function step(frame){const ses=renderer.xr.getSession(),space=renderer.xr.getReferenceSpace();if(!ses||!frame||!space)return;
  const view=frame.getViewerPose(space);if(view){const m=view.transform.matrix,hx=m[12],hy=m[13],hz=m[14],face=Math.atan2(m[8],m[10]);
   if(yaw===null){yaw=face;pitchY=hy}let gap=face-yaw;gap-=Math.round(gap/(Math.PI*2))*Math.PI*2;
   if(!open){if(Math.abs(gap)>1)yaw=face;pitchY=hy;card.mesh.position.set(hx-Math.sin(yaw)*1.1,pitchY-.42,hz-Math.cos(yaw)*1.1);card.mesh.rotation.set(-.35,yaw,0,'YXZ')}
   else if(!panel.mesh.visible){yaw=face;panel.mesh.position.set(hx-Math.sin(yaw)*1,hy-.12,hz-Math.cos(yaw)*1);panel.mesh.rotation.set(-.1,yaw,0,'YXZ')}}
  panel.mesh.visible=open;
  /* the real controllers if there are any; bare hands can still point and pinch in the menu */
  const Q=window.GameShell.pads(ses),real=[Q.left,Q.right].filter(Boolean),use=real.length?real:[...ses.inputSources].slice(0,2),t0=performance.now()/1000;
  noPads=real.length?0:noPads+Math.min(.1,t0-lastT);lastT=t0;/* "visible-blurred" is the headset saying one of its own windows or menus has taken the controllers */
  const away=ses.visibilityState==='visible-blurred';card.mesh.visible=!open&&(away||noPads>1.5);if(card.mesh.visible)drawCard(away?'A Quest window has the controllers':'Pick up your controllers to play');
  let n=0,newHover=-1;
  for(const src of use){const i=n++;const pose=frame.getPose(src.targetRaySpace,space),g=rawPad(src);let hit=null;
   if(pose){const t=pose.transform;p.set(t.position.x,t.position.y,t.position.z);q.set(t.orientation.x,t.orientation.y,t.orientation.z,t.orientation.w);d.set(0,0,-1).applyQuaternion(q);
    const m=open?meet(panel.mesh):null;
    if(m){const px=m.u/PX+W/2,py=H/2-m.v/PX,h=hits.find(h=>px>=h.x&&px<=h.x+h.w&&py>=h.y&&py<=h.y+h.h);if(h){newHover=h.i;hit=m}else if(Math.abs(m.u)<W*PX/2&&Math.abs(m.v)<H*PX/2)hit=m}
    rays[i].visible=open;rays[i].position.copy(p);rays[i].quaternion.copy(q);rays[i].scale.z=hit?hit.t:.3;dots[i].visible=!!hit;if(hit)dots[i].position.copy(d).multiplyScalar(hit.t).add(p)}else rays[i].visible=dots[i].visible=false;
   const now=g?g.buttons.map(b=>b.pressed):[],was=prev.get(src)||now;prev.set(src,now);const press=k=>now[k]&&!was[k];
   /* slot 7 is the menu button, except on the Pro controllers, where it is a finger sensor */if(src.handedness==='left'&&(press(7)&&![...(src.profiles||[])].some(p=>/touch-pro/.test(p))||o.x&&!open&&press(4))){toggle();if(open)return;continue}
   if(press(0)||(src.handedness==='right'&&press(4))){if(open&&newHover>=0){const k=newHover;pick(k);return}}
   if(open&&(press(5)||(src.handedness==='left'&&press(4)))){show(false);return}
   if(!open&&waiting.has(src)&&!now.slice(0,6).some(Boolean))waiting.delete(src)}
  for(;n<2;n++)rays[n].visible=dots[n].visible=false;
  if(open&&newHover!==hover){hover=newHover;draw()}}
 /* while the menu has a controller, the game reads it as untouched */
 const blocked=src=>renderer.xr.isPresenting&&(open||waiting.has(src));
 /* bare hands, and a controller that has gone away, have no buttons as far as the game can tell */
 const gone=src=>{const s=renderer.xr.getSession();return!!s&&(window.GameShell.isHand(src)||![...s.inputSources].includes(src))};
 let rawPad=src=>src.gamepad;
 const proto=window.XRInputSource&&window.XRInputSource.prototype,desc=proto&&Object.getOwnPropertyDescriptor(proto,'gamepad');
 function guard(sample){const pr=sample&&Object.getPrototypeOf(sample),ds=pr&&Object.getOwnPropertyDescriptor(pr,'gamepad');if(!ds||!ds.get||ds.get.guarded)return;
  const get=function(){const g=ds.get.call(this);if(!g)return g;if(gone(this))return null;if(!blocked(this))return g;const v=value=>({enumerable:true,value});
   return Object.create(g,{id:v(g.id),mapping:v(g.mapping),hapticActuators:v(g.hapticActuators),axes:v(Array.from(g.axes,()=>0)),buttons:v(Array.from(g.buttons,()=>({pressed:false,touched:false,value:0})))})};
  get.guarded=true;rawPad=src=>{try{return ds.get.call(src)}catch(e){return src.gamepad}};Object.defineProperty(pr,'gamepad',{configurable:true,enumerable:ds.enumerable,get})}
 /* trigger and grip events too: these listeners are added before the game's, so they can stop them */
 const hush=e=>{if(blocked(e.inputSource))e.stopImmediatePropagation()};
 window.GameShell.onSession(s=>{yaw=null;open=false;noPads=0;waiting.clear();prev.clear();
  for(const n of['selectstart','select','squeezestart','squeeze'])s.addEventListener(n,hush);
  s.addEventListener('inputsourceschange',e=>e.added.forEach(guard));[...s.inputSources].forEach(guard);
  s.addEventListener('end',()=>{if(open){open=false;audio(1)}waiting.clear();all.forEach(m=>m.visible=false)});window.Revs&&window.Revs.load()});
 window.GameShell.onMenuButton(toggle);
 const render=renderer.render.bind(renderer);
 renderer.render=(s,c)=>{if(s.isScene&&c.isPerspectiveCamera){scene=s;cam=c;
   if(renderer.xr.isPresenting){const home=c.parent||s;for(const m of all)if(m.parent!==home)home.add(m)}else for(const m of all)m.visible=false}
  render(s,c)};
 const loop=renderer.setAnimationLoop.bind(renderer);
 renderer.setAnimationLoop=fn=>{game=fn;loop(fn&&((now,frame)=>{if(renderer.xr.isPresenting){step(frame);if(open){if(scene)renderer.render(scene,cam);return}}game(now,frame)}))};
 drawCard('Pick up your controllers to play');
 return{get open(){return open},show,toggle,pick,list:()=>list,hits:()=>hits,panel:panel.mesh,card:card.mesh}
};
