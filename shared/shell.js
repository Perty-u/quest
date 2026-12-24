/* One look for every game: a big "Enter VR" button and an "All games" button on home and pause
   screens. Headset: the left menu button leaves VR and lands on that screen. */
window.GameShell=(()=>{
 const home=new URL('../',document.currentScript.src).href;
 /* remember the sound engines so the headset menu can hush them */
 window.__audio=[];for(const n of['AudioContext','webkitAudioContext']){const A=window[n];if(A)window[n]=class extends A{constructor(...a){super(...a);window.__audio.push(this)}}}
 /* revision stamps (shared/revs.js) */
 const stamps=[];let revs=false;const stamp=e=>{if(window.Revs)window.Revs.fill(e);else stamps.push(e);if(!revs){revs=true;const s=document.createElement('script');s.src=home+'shared/revs.js';s.onload=()=>stamps.splice(0).forEach(window.Revs.fill);document.head.appendChild(s)}};
 const sessions=[];let onMenu=null;
 /* sound off, for games without a switch of their own: everything bound for the speakers goes through one master volume per engine */
 let quiet=false;try{quiet=localStorage.getItem('gs-quiet')==='1'}catch(e){}
 const masters=[],redraw=[],silent=/\/truck\//.test(location.pathname); /* Monster Valley makes no sound */
 if(window.AudioNode){const plug=AudioNode.prototype.connect;AudioNode.prototype.connect=function(to,...rest){const c=this.context;if(c&&to===c.destination&&!(window.OfflineAudioContext&&c instanceof window.OfflineAudioContext)){if(!c.__master){c.__master=c.createGain();c.__master.gain.value=quiet&&!document.getElementById('mute')?0:1;plug.call(c.__master,to);masters.push(c.__master)}return plug.call(this,c.__master,...rest)}return plug.call(this,to,...rest)}}
 /* the Ramblers levels have their own switch: use that one, so the two always agree */
 const own=()=>document.getElementById('mute'),isQuiet=()=>own()?/off/i.test(own().textContent):quiet;
 const soundLabel=()=>isQuiet()?'Turn sound on':'Turn sound off';
 function toggleSound(){if(own())own().click();else{quiet=!quiet;try{localStorage.setItem('gs-quiet',quiet?'1':'0')}catch(e){}for(const g of masters)g.gain.value=quiet?0:1}redraw.forEach(f=>f())}
 /* full screen (not offered where the browser can't do it, as on an iPhone) */
 const root=document.documentElement,enter=root.requestFullscreen||root.webkitRequestFullscreen,leave=document.exitFullscreen||document.webkitExitFullscreen;
 const isFull=()=>!!(document.fullscreenElement||document.webkitFullscreenElement);
 for(const n of['fullscreenchange','webkitfullscreenchange'])document.addEventListener(n,()=>redraw.forEach(f=>f()));
 function tool(label,go){const b=document.createElement('button');b.type='button';b.className='gs-tool';const say=()=>{const t=label();if(b.textContent!==t)b.textContent=t};say();redraw.push(say);b.onclick=e=>{e.stopPropagation();go();say();b.blur()};return b}
 const fullButton=()=>enter?tool(()=>isFull()?'Exit full screen':'Full screen',()=>{const p=isFull()?leave.call(document):enter.call(root);if(p&&p.catch)p.catch(()=>{})}):null;
 function tools(){const d=document.createElement('div');d.className='gs-tools';const f=fullButton();if(f){d.append(f);fulls.push(f)}
  if(!silent){d.append(tool(soundLabel,toggleSound));const m=own();if(m)new MutationObserver(()=>redraw.forEach(f=>f())).observe(m,{childList:true,characterData:true,subtree:true})}return d}
 const css=document.createElement('style');css.textContent=`
 .gs-row{display:flex;flex-direction:column;gap:10px;width:min(340px,100%);margin:12px auto 0;pointer-events:auto;flex:none}
 .gs-row a,.gs-row button,.gs-play{box-sizing:border-box;display:block;width:100%;margin:0;border-radius:999px;text-align:center;font:900 20px/1.2 system-ui,sans-serif;text-decoration:none;text-shadow:none;cursor:pointer}
 .gs-row .gs-vr{background:#ffd23f;color:#1b1430;border:3px solid #fff;padding:15px;font-size:23px;box-shadow:0 5px 0 rgba(0,0,0,.35)}
 .gs-row .gs-all{background:#1b1430;color:#fff;border:3px solid #fff;padding:11px}
 .gs-row [hidden]{display:none}
 .gs-tools{display:flex;gap:10px}
 .gs-row .gs-tools button,.gs-tool{flex:1;border-radius:999px;border:2px solid #fff;background:#1b1430;color:#fff;padding:9px 6px;font:800 15px/1.2 system-ui,sans-serif;text-shadow:none;cursor:pointer}
 .gs-rev{font:600 13px/1.3 system-ui,sans-serif;opacity:.85;text-align:center;min-height:17px;color:inherit;text-shadow:0 1px 3px #000;color:#fff}
 #gs-over{position:fixed;inset:0;z-index:200;display:flex;flex-direction:column;align-items:center;justify-content:safe center;overflow-y:auto;padding:20px;box-sizing:border-box;background:rgba(14,12,34,.62);color:#fff;font-family:system-ui,sans-serif;text-align:center}
 #gs-over h2{margin:0 0 18px;font-size:34px;text-shadow:0 3px 0 rgba(0,0,0,.5)}
 .gs-play{width:min(340px,100%);background:#fff;color:#1b1430;border:3px solid #fff;padding:12px}
 #gs-over[hidden],#gs-btn[hidden]{display:none}
 #gs-btn{position:fixed;left:50%;transform:translateX(-50%);bottom:max(8px,env(safe-area-inset-bottom));z-index:150;border:2px solid #fff;border-radius:999px;padding:8px 18px;background:rgba(27,20,48,.85);color:#fff;font:800 14px system-ui,sans-serif;cursor:pointer}`;
 document.head.appendChild(css);
 /* The Quest can report bare hands as well as, or instead of, the controllers, in any order, and swaps them
    when a controller is put down or dozes off. Games only want the real controllers: one left, one right,
    looked up again every frame. */
 const isHand=s=>!!s.hand||[...(s.profiles||[])].some(p=>/hand/i.test(p));
 const pads=ses=>{const o={left:null,right:null};if(ses)for(const s of ses.inputSources)if(o[s.handedness]===null&&!isHand(s)&&s.gamepad)o[s.handedness]=s;return o};
 const place=(obj,space,frame,ref)=>{const p=space&&ref&&frame.getPose(space,ref);obj.visible=!!p;if(p){obj.matrix.fromArray(p.transform.matrix);obj.matrix.decompose(obj.position,obj.quaternion,obj.scale);obj.matrixWorldNeedsUpdate=true}};
 /* rays[0] is always the left controller and rays[1] the right, whatever order the headset lists them in */
 function readHands(renderer,rays,frame,grips){const now=pads(renderer.xr.getSession()),ref=frame&&renderer.xr.getReferenceSpace();
  rays.forEach((c,i)=>{const s=now[i?'right':'left'];c.userData.src=s;c.userData.side=s?s.handedness:null;if(!s){c.visible=false;if(grips)grips[i].visible=false}else if(frame){place(c,s.targetRaySpace,frame,ref);if(grips)place(grips[i],s.gripSpace||s.targetRaySpace,frame,ref)}})}
 /* three.js decides what is in view in a headset with one camera covering both eyes, and works its near edge out from the eye spacing in world units.
    In a world scaled up to look like a tabletop that edge moves metres away from your head, so the further you zoom out, the more of the ground below you is skipped. Put it back at your nose. */
 function nearFix(renderer){const xr=renderer.xr;if(xr.__near)return;xr.__near=1;const up=xr.updateCamera;xr.updateCamera=function(c){up.call(xr,c);const both=xr.getCamera(),eye=both.cameras&&both.cameras[0];if(!eye||both.cameras.length<1)return;
   const L=eye.projectionMatrix.elements,M=both.projectionMatrix,e=M.elements;if(!(e[11]<0)||!(e[10]<-1))return;const f=e[14]/(e[10]+1),n=.01;e[5]=L[5];e[9]=L[9];e[10]=(f+n)/(n-f);e[14]=2*f*n/(n-f);both.projectionMatrixInverse.copy(M).invert()}}
 let canVR=false,session=null;const fulls=[],vrButtons=[],starts=[],ends=[];
 if(navigator.xr){
  navigator.xr.isSessionSupported('immersive-vr').then(ok=>{canVR=ok;for(const b of vrButtons)b.hidden=!ok}).catch(()=>{});
  const ask=navigator.xr.requestSession.bind(navigator.xr);
  navigator.xr.requestSession=async(...a)=>{const s=await ask(...a);session=s;
   /* The Quest browser normally ends VR itself on the menu button. Where it reports the button to the page instead (slot 7), end it here. */
   const watch=()=>{if(session!==s)return;const down=[...s.inputSources].some(i=>i.handedness==='left'&&i.gamepad&&i.gamepad.buttons[7]&&i.gamepad.buttons[7].pressed);if(onMenu!=='vrmenu'){if(down&&!held){if(onMenu)onMenu();else{s.end();return}}held=down}s.requestAnimationFrame(watch)};
   let held=false;sessions.forEach(f=>f(s));
   s.requestAnimationFrame(watch);s.addEventListener('end',()=>{session=null;setTimeout(()=>ends.forEach(f=>f()),120)});vrButtons.forEach(b=>b.hidden=true);s.addEventListener('end',()=>vrButtons.forEach(b=>b.hidden=!canVR));starts.forEach(f=>f());/* full screen means nothing inside the headset */
   fulls.forEach(b=>b.hidden=true);s.addEventListener('end',()=>fulls.forEach(b=>b.hidden=false));return s};
 }
 /* vr: returns the game's own Enter VR button, which this one presses */
 function row(parent,vr){const d=document.createElement('div');d.className='gs-row';
  const b=document.createElement('button');b.type='button';b.className='gs-vr';b.textContent='Enter VR';b.hidden=!canVR;b.onclick=e=>{e.stopPropagation();const t=vr();if(t)t.click()};vrButtons.push(b);
  const a=document.createElement('a');a.className='gs-all';a.href=home;a.textContent='All games';const r=document.createElement('div');r.className='gs-rev';r.dataset.rev='';const t=tools();d.append(b,a,t,r);stamp(r);parent.appendChild(d);return d}
 /* for games with no menu of their own: a start screen, a Menu button and a pause screen */
 function menu(o){let n=0;const over=document.createElement('div');over.id='gs-over';
  const h=document.createElement('h2');h.textContent=o.title;const play=document.createElement('button');play.type='button';play.className='gs-play';play.textContent='Play';
  over.append(h,play);row(over,o.vr);const btn=document.createElement('button');btn.type='button';btn.id='gs-btn';btn.textContent='Menu';
  const show=v=>{over.hidden=!v;btn.hidden=v||!!(o.hideButton&&o.hideButton())};
  const open=()=>{if(session||(o.hideButton&&o.hideButton()))return;h.textContent='Paused';play.textContent='Resume';show(true)};
  play.onclick=()=>{show(false);play.blur()};btn.onclick=()=>{btn.blur();open()};
  document.body.append(over,btn);show(!o.closed);
  starts.push(()=>show(false));ends.push(open);
  addEventListener('keydown',e=>{if(e.code==='Escape'){if(over.hidden)open();else show(false)}});
  document.addEventListener('visibilitychange',()=>{if(document.hidden&&!(o.hideButton&&o.hideButton()))open()});
  return{open,show,button:btn,
   /* call once per frame; true means hold the game still */
   frozen(){return !over.hidden&&!session&&++n>3}}}
 return{row,menu,fullButton,isHand,pads,readHands,inVR:()=>!!session,onVRExit:f=>ends.push(f),onSession:f=>sessions.push(f),
  /* what the left menu button does in the headset, where the browser hands it to the page */
  onMenuButton:f=>{if(onMenu!=='vrmenu')onMenu=f},
  /* the shared headset menu (shared/vrmenu.js reads the button itself) */
  vrMenu(T,renderer,o){nearFix(renderer);const items=o.items;if(!own()&&!silent)o=Object.assign({},o,{items:()=>[...(items?items():[]),{label:soundLabel(),run:toggleSound}]});const m=window.VRMenu(T,renderer,Object.assign({home},o));onMenu='vrmenu';return window.__vrm=m}};
})();
