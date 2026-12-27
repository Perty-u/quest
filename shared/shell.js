/* One look for every game: a big "Enter VR" button and an "All games" button on home and pause
   screens. Headset: the left menu button leaves VR and lands on that screen. */
window.GameShell=(()=>{
 const home=new URL('../',document.currentScript.src).href;
 /* levels that live on the Ramblers America map go back to it; so does Wiscago when you came from it. Everything else goes back to the menu */
 const onMap=/\/ramblers\/(tahoe2|arizona|colorado|utah|yosemite2|cascadia|florida)\//.test(location.pathname)||/\/ramblers\/chicago\//.test(location.pathname)&&document.referrer.includes('/ramblers/america/'),up=onMap?home+'ramblers/america/':home,upName=onMap?'Ramblers map':'All games';
 /* remember the sound engines so the headset menu can hush them */
 window.__audio=[];for(const n of['AudioContext','webkitAudioContext']){const A=window[n];if(A)window[n]=class extends A{constructor(...a){super(...a);window.__audio.push(this)}}}
 /* Battery. Three levels, q: 0 full (computers), 1 mobile (phones and tablets start here), 2 battery saver (the button on every start and pause screen).
    Each sets how often a frame is drawn (rate) and how sharp (sharp); games read q for the rest and hear about changes through on(). Never touches the headset. */
 const power=(()=>{const phone=!!(window.matchMedia&&matchMedia('(pointer:coarse)').matches&&!matchMedia('(any-hover:hover)').matches)&&!/Quest|Oculus|Pico|\bVR\b/i.test(navigator.userAgent),told=[];
  let saver=false;try{saver=localStorage.getItem('gs-saver')==='1'}catch(e){}
  const P={phone,paused:null,get saver(){return saver},get q(){return saver?2:phone?1:0},sharp:m=>Math.min(window.devicePixelRatio||1,m*[1,.8,.6][P.q]),on:f=>told.push(f),set(v){saver=!!v;try{localStorage.setItem('gs-saver',saver?'1':'0')}catch(e){}told.forEach(f=>f(P.q))},
   /* frames a second to aim for: fewer behind a menu, very few when paused. top is the rate while playing */
   get top(){return saver?30:60},get rate(){if(P.paused&&P.paused())return[30,12,6][P.q];if(still)return[60,30,20][P.q];return P.q?P.top:0}};
  let still=false,looked=-1e9;const look=now=>{if(now-looked<120)return;looked=now;still=!!document.querySelector('#gs-over:not([hidden]),#map:has(#mapC):not([hidden]),#sheet:not([hidden]),#title:not([hidden])')};
  /* every game draws from requestAnimationFrame, so holding that back holds everything back. Screens run at 60, 90 or 120: draw on every 2nd, 3rd or 4th turn so frames stay evenly spaced */
  const raf=window.requestAnimationFrame.bind(window);let list=[],id=0,on=false,was=0,ran=-1e9,turn=0,gaps=[],hz=0;
  const pump=now=>{on=false;const g=now-was;was=now;if(g>2&&g<200){gaps.push(g);if(gaps.length>=24){hz=gaps.sort((a,b)=>a-b)[6];gaps=[]}}
   look(now);turn++;const r=P.rate;if(r){const gap=1000/r;if(hz&&turn<Math.ceil(gap/hz-.3)&&now-ran<gap*.94){if(list.length)go();return}}
   turn=0;ran=now;const due=list;list=[];for(const c of due)try{c.f(now)}catch(e){setTimeout(()=>{throw e})}if(list.length)go()};
  const go=()=>{if(!on){on=true;raf(pump)}};
  window.requestAnimationFrame=f=>{list.push({id:++id,f});go();return id};window.cancelAnimationFrame=i=>{list=list.filter(c=>c.id!==i)};
  /* screen off or another tab: stop making sound too */
  let hushed=[];const hush=()=>{const now=window.__audio.filter(c=>c.state==='running');now.forEach(c=>c.suspend());hushed=[...new Set([...hushed,...now])]};document.addEventListener('visibilitychange',()=>{if(document.hidden)hush();else wake()});
  /* in the headset: 72 frames a second, the smoothest rate it can hold without running hot, and no sound while it is off your head */
  P.headset=s=>{const f=s.supportedFrameRates&&Array.from(s.supportedFrameRates);if(f&&f.includes(72)&&s.updateTargetFrameRate)s.updateTargetFrameRate(72).catch(()=>{});s.addEventListener('visibilitychange',()=>{if(s.visibilityState==='hidden')hush();else wake()});s.addEventListener('end',wake)};
  const wake=()=>{hushed.forEach(c=>{const p=c.resume();if(p&&p.catch)p.catch(()=>{})});hushed=hushed.filter(c=>c.state!=='running')};addEventListener('pointerdown',()=>{if(hushed.length)wake()},true);
  return P})();
 /* revision stamps (shared/revs.js) */
 const stamps=[];let revs=false;const stamp=e=>{if(window.Revs)window.Revs.fill(e);else stamps.push(e);if(!revs){revs=true;const s=document.createElement('script');s.src=home+'shared/revs.js';s.onload=()=>stamps.splice(0).forEach(window.Revs.fill);document.head.appendChild(s)}};
 const sessions=[];let onMenu=null;
 /* sound off, for games without a switch of their own: everything bound for the speakers goes through one master volume per engine */
 let quiet=false,vol=1;try{quiet=localStorage.getItem('gs-quiet')==='1';const v=parseFloat(localStorage.getItem('gs-volume'));if(v>=0&&v<=1)vol=v}catch(e){}
 /* let the game play alongside music from another app, where the browser asks */
 try{if(navigator.audioSession)navigator.audioSession.type='ambient'}catch(e){}
 const masters=[],redraw=[],silent=/\/truck\//.test(location.pathname); /* Monster Valley makes no sound */
 if(window.AudioNode){const plug=AudioNode.prototype.connect;AudioNode.prototype.connect=function(to,...rest){const c=this.context;if(c&&to===c.destination&&!(window.OfflineAudioContext&&c instanceof window.OfflineAudioContext)){if(!c.__master){c.__master=c.createGain();c.__master.gain.value=loud();plug.call(c.__master,to);masters.push(c.__master)}return plug.call(this,c.__master,...rest)}return plug.call(this,to,...rest)}}
 /* the Ramblers levels have their own switch: use that one, so the two always agree */
 const own=()=>document.getElementById('mute'),loud=()=>quiet&&!own()?0:vol*vol,setGains=()=>{for(const g of masters)g.gain.setTargetAtTime(loud(),g.context.currentTime,.02)},isQuiet=()=>own()?/off/i.test(own().textContent):quiet;
 const soundLabel=()=>isQuiet()?'Turn sound on':'Turn sound off';
 function toggleSound(){if(own())own().click();else{quiet=!quiet;try{localStorage.setItem('gs-quiet',quiet?'1':'0')}catch(e){}setGains()}redraw.forEach(f=>f())}
 /* one volume for every game. turning it up also turns sound back on */
 function setVolume(v){vol=Math.round(Math.max(0,Math.min(1,v))*100)/100;try{localStorage.setItem('gs-volume',vol)}catch(e){}if(vol>0){if(isQuiet())toggleSound();dispatchEvent(new Event('gs-louder'))}setGains();redraw.forEach(f=>f())}
 /* a short note at the new volume, if the game has made any sound yet */
 function blip(){const c=(window.__audio||[]).find(c=>c.state==='running');if(!c||!vol)return;const o=c.createOscillator(),g=c.createGain(),t=c.currentTime+.05;o.type='triangle';o.frequency.value=660;g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(.16,t+.015);g.gain.exponentialRampToValueAtTime(.001,t+.22);o.connect(g);g.connect(c.destination);o.start(t);o.stop(t+.25)}
 const pct=()=>Math.round(vol*100)+'%',nudge=d=>{setVolume(Math.round(vol*10+d)/10);blip()};
 function volume(){const d=document.createElement('div');d.className='gs-vol';for(const e of['pointerdown','touchstart','mousedown','click'])d.addEventListener(e,q=>q.stopPropagation());
  const say=document.createElement('span'),out=document.createElement('output'),r=document.createElement('input');say.textContent='Volume';r.type='range';r.min=0;r.max=100;r.step=1;r.setAttribute('aria-label','Volume');
  const b=(sign,k)=>{const e=document.createElement('button'),h=document.createElement('i');e.type='button';h.textContent='Volume ';e.append(h,sign);e.onclick=q=>{q.stopPropagation();nudge(k);if(!e.classList.contains('pad-focus'))e.blur()};return e};
  r.oninput=()=>setVolume(r.value/100);r.onchange=()=>{blip();r.blur()};const show=()=>{const v=Math.round(vol*100);if(+r.value!==v)r.value=v;r.style.setProperty('--v',v+'%');out.textContent=pct()};redraw.push(show);d.append(say,b('\u2212',-1),r,b('+',1),out);show();return d}
 /* full screen (not offered where the browser can't do it, as on an iPhone) */
 const root=document.documentElement,enter=root.requestFullscreen||root.webkitRequestFullscreen,leave=document.exitFullscreen||document.webkitExitFullscreen;
 const isFull=()=>!!(document.fullscreenElement||document.webkitFullscreenElement);
 for(const n of['fullscreenchange','webkitfullscreenchange'])document.addEventListener(n,()=>redraw.forEach(f=>f()));
 function tool(label,go){const b=document.createElement('button');b.type='button';b.className='gs-tool';const say=()=>{const t=label();if(b.textContent!==t)b.textContent=t};say();redraw.push(say);b.onclick=e=>{e.stopPropagation();go();say();b.blur()};return b}
 const fullButton=()=>enter?tool(()=>isFull()?'Exit full screen':'Full screen',()=>{const p=isFull()?leave.call(document):enter.call(root);if(p&&p.catch)p.catch(()=>{})}):null;
 function tools(){const d=document.createElement('div');d.className='gs-tools';const f=fullButton();if(f){d.append(f);fulls.push(f)}
  if(!silent){d.append(tool(soundLabel,toggleSound));const m=own();if(m)new MutationObserver(()=>redraw.forEach(f=>f())).observe(m,{childList:true,characterData:true,subtree:true})}
  d.append(tool(()=>'Battery saver: '+(power.saver?'on':'off'),()=>{power.set(!power.saver);redraw.forEach(f=>f())}));return d}
 const css=document.createElement('style');css.textContent=`
 .gs-row{display:flex;flex-direction:column;gap:10px;width:min(340px,100%);margin:12px auto 0;pointer-events:auto;flex:none}
 .gs-row a,.gs-row button,.gs-play{box-sizing:border-box;display:block;width:100%;margin:0;border-radius:999px;text-align:center;font:900 20px/1.2 system-ui,sans-serif;text-decoration:none;text-shadow:none;cursor:pointer}
 .gs-row .gs-vr{background:#ffd23f;color:#1b1430;border:3px solid #fff;padding:15px;font-size:23px;box-shadow:0 5px 0 rgba(0,0,0,.35)}
 .gs-row .gs-all{background:#1b1430;color:#fff;border:3px solid #fff;padding:11px}
 .gs-row [hidden]{display:none}
 .gs-tools{display:flex;flex-wrap:wrap;gap:10px}
 .gs-row .gs-tools button,.gs-tool{flex:1 1 auto;width:auto;white-space:nowrap;border-radius:999px;border:2px solid #fff;background:#1b1430;color:#fff;padding:9px 6px;font:800 15px/1.2 system-ui,sans-serif;text-shadow:none;cursor:pointer}
 .gs-row .gs-vol{grid-column:1/-1}
.gs-vol{display:grid;grid-template-columns:auto 34px minmax(0,1fr) 34px 40px;gap:6px;align-items:center;box-sizing:border-box;width:100%;padding:2px 10px 2px 14px;border:2px solid #fff;border-radius:999px;background:#1b1430;color:#fff;font:800 15px/1.2 system-ui,sans-serif;text-shadow:none}
 .gs-row .gs-vol button{display:block!important;width:34px!important;min-width:0!important;height:36px!important;min-height:0!important;margin:0!important;padding:0!important;border:0!important;border-radius:50%!important;background:none!important;color:#fff!important;font:900 24px/1 system-ui,sans-serif!important;box-shadow:none!important}
 .gs-vol i{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}.gs-vol output{text-align:right;font-variant-numeric:tabular-nums;font-size:14px}
 .gs-vol input{-webkit-appearance:none;appearance:none;width:100%;height:36px;margin:0;background:none;cursor:pointer;touch-action:pan-y}
 .gs-vol input::-webkit-slider-runnable-track{height:8px;border-radius:4px;background:linear-gradient(90deg,#ffd23f var(--v,100%),#5a5282 var(--v,100%))}
 .gs-vol input::-moz-range-track{height:8px;border-radius:4px;background:linear-gradient(90deg,#ffd23f var(--v,100%),#5a5282 var(--v,100%))}
 .gs-vol input::-webkit-slider-thumb{-webkit-appearance:none;width:24px;height:24px;margin-top:-8px;border:3px solid #1b1430;border-radius:50%;background:#fff}
 .gs-vol input::-moz-range-thumb{width:18px;height:18px;border:3px solid #1b1430;border-radius:50%;background:#fff}
 .gs-vol :focus-visible{outline:3px solid #4de3ff;outline-offset:1px}
 .gs-rev{font:600 13px/1.3 system-ui,sans-serif;opacity:.85;text-align:center;min-height:17px;color:inherit;text-shadow:0 1px 3px #000;color:#fff}
 #gs-over{position:fixed;inset:0;z-index:200;display:flex;flex-direction:column;align-items:center;justify-content:safe center;overflow-y:auto;padding:20px;box-sizing:border-box;background:rgba(14,12,34,.62);color:#fff;font-family:system-ui,sans-serif;text-align:center}
 #gs-over h2{margin:0 0 18px;font-size:34px;text-shadow:0 3px 0 rgba(0,0,0,.5)}
 .gs-play{width:min(340px,100%);background:#fff;color:#1b1430;border:3px solid #fff;padding:12px}
 #gs-over[hidden],#gs-btn[hidden]{display:none}
 @media (max-height:480px) and (min-width:560px){#gs-over{padding-bottom:calc(12px + env(safe-area-inset-bottom))!important}#gs-over .gs-play,#gs-over .gs-row{width:min(580px,100%)!important}#gs-over .gs-play{padding-top:8px!important;padding-bottom:8px!important}#gs-over .gs-row{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:8px}#gs-over .gs-row>*{grid-column:1/-1}#gs-over .gs-new:not([hidden]),#gs-over .gs-new:not([hidden])~a.gs-all{grid-column:auto}#gs-over .gs-row .gs-all{padding-top:7px!important;padding-bottom:7px!important}#gs-over .gs-tools{grid-template-columns:repeat(3,1fr)}#gs-over .gs-tools>*{grid-column:auto}}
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
  navigator.xr.requestSession=async(...a)=>{const s=await ask(...a);session=s;power.headset(s);
   /* The Quest browser normally ends VR itself on the menu button. Where it reports the button to the page instead (slot 7), end it here. */
   const watch=()=>{if(session!==s)return;const down=[...s.inputSources].some(i=>i.handedness==='left'&&i.gamepad&&i.gamepad.buttons[7]&&i.gamepad.buttons[7].pressed);if(onMenu!=='vrmenu'){if(down&&!held){if(onMenu)onMenu();else{s.end();return}}held=down}s.requestAnimationFrame(watch)};
   /* Quit means quit. The Quest's own menu (the Meta button) takes the screen and the controllers; leaving from there can leave the
      session running behind the browser window, where its Quit and Resume don't respond. So end VR ourselves: after a few seconds
      away, or at once on a tap on the page while we are away. */
   let away=0;const quit=()=>{if(session===s)s.end().catch(()=>{})},seen=()=>s.visibilityState==='visible';
   const tap=()=>{if(!seen())quit()};addEventListener('pointerdown',tap,true);
   s.addEventListener('visibilitychange',()=>{if(seen()){clearTimeout(away);away=0}else if(!away)away=setTimeout(()=>{away=0;if(!seen())quit()},4000)});
   s.addEventListener('end',()=>{clearTimeout(away);removeEventListener('pointerdown',tap,true)});
   let held=false;sessions.forEach(f=>f(s));
   s.requestAnimationFrame(watch);s.addEventListener('end',()=>{session=null;setTimeout(()=>ends.forEach(f=>f()),120)});vrButtons.forEach(b=>b.hidden=true);s.addEventListener('end',()=>vrButtons.forEach(b=>b.hidden=!canVR));starts.forEach(f=>f());/* full screen means nothing inside the headset */
   fulls.forEach(b=>b.hidden=true);s.addEventListener('end',()=>fulls.forEach(b=>b.hidden=false));return s};
 }
 /* vr: returns the game's own Enter VR button, which this one presses */
 function row(parent,vr){const d=document.createElement('div');d.className='gs-row';
  const b=document.createElement('button');b.type='button';b.className='gs-vr';b.textContent='Enter VR';b.hidden=!canVR;b.onclick=e=>{e.stopPropagation();const t=vr();if(t)t.click()};vrButtons.push(b);
  const a=document.createElement('a');a.className='gs-all';a.href=up;a.textContent=upName;const r=document.createElement('div');r.className='gs-rev';r.dataset.rev='';const t=tools();d.append(b,a,t);if(!silent)d.append(volume());d.append(r);stamp(r);parent.appendChild(d);return d}
 /* Continue and New game. o: key (where the game keeps its save), save (the object), store() writes it, spot() says where you are or null when it is a bad moment, go(at) puts you back there.
    New game loads the page afresh, so nothing of the old one is left lying about; NEW says that has just happened. */
 let NEW=false;try{const k=sessionStorage.getItem('gs-new');if(k){sessionStorage.removeItem('gs-new');localStorage.removeItem(k);NEW=true}}catch(e){}
 function keep(o){let on=false,gone=false;const note=()=>{if(!on||gone)return;let a=null;try{a=o.spot()}catch(e){}if(a){o.save.at=a;o.store()}};setInterval(note,4000);addEventListener('pagehide',note);document.addEventListener('visibilitychange',()=>{if(document.hidden)note()});
  const n=()=>Object.keys(o.save.st||{}).length;return{note,has:()=>!!(o.save.at||n()||o.save.score),stamps:n,begin(){if(on)return;on=true;const a=o.save.at;if(a&&isFinite(a.x)&&isFinite(a.z))try{o.go(a)}catch(e){console.warn(e)}},wipe(){gone=true;try{localStorage.removeItem(o.key);sessionStorage.setItem('gs-new',o.key)}catch(e){}location.reload()}}}
 /* for games with no menu of their own: a start screen, a Menu button and a pause screen */
 function menu(o){let n=0;const over=document.createElement('div');over.id='gs-over';
  const h=document.createElement('h2');h.textContent=o.title;const play=document.createElement('button');play.type='button';play.className='gs-play';play.textContent='Play';
  over.append(h,play);const K=o.keep;let fresh=null;if(K){if(K.has())play.textContent='Continue';fresh=document.createElement('button');fresh.type='button';fresh.className='gs-all gs-new';let sure=0;const say=()=>{const n=K.stamps();fresh.textContent=sure?(n?'Erase '+n+' stamp'+(n>1?'s':'')+'? Tap again':'Start over? Tap again'):'New game'};say();fresh.hidden=!K.has();fresh.onclick=()=>{if(sure){K.wipe();return}sure=setTimeout(()=>{sure=0;say()},4000);say()}}row(over,o.vr);if(fresh)over.querySelector('.gs-all').before(fresh);const btn=document.createElement('button');btn.type='button';btn.id='gs-btn';btn.textContent='Menu';
  const show=v=>{if(!v&&K)K.begin();if(fresh&&v&&h.textContent==='Paused')fresh.hidden=false;over.hidden=!v;btn.hidden=v||!!(o.hideButton&&o.hideButton())};
  const open=()=>{if(session||(o.hideButton&&o.hideButton()))return;h.textContent='Paused';play.textContent='Resume';show(true)};
  play.onclick=()=>{show(false);play.blur()};btn.onclick=()=>{btn.blur();open()};
  document.body.append(over,btn);show(!o.closed&&!(NEW&&K));power.paused=()=>!over.hidden&&h.textContent==='Paused';
  starts.push(()=>show(false));ends.push(open);
  addEventListener('keydown',e=>{if(e.code==='Escape'){if(over.hidden)open();else show(false)}});
  document.addEventListener('visibilitychange',()=>{if(document.hidden&&!(o.hideButton&&o.hideButton()))open()});
  return{open,show,button:btn,
   /* call once per frame; true means hold the game still */
   frozen(){return !over.hidden&&!session&&++n>3}}}
 return{power,row,menu,keep,fullButton,isHand,pads,readHands,inVR:()=>!!session,onVRExit:f=>ends.push(f),onSession:f=>sessions.push(f),
  /* what the left menu button does in the headset, where the browser hands it to the page */
  onMenuButton:f=>{if(onMenu!=='vrmenu')onMenu=f},
  /* the shared headset menu (shared/vrmenu.js reads the button itself) */
  vrMenu(T,renderer,o){nearFix(renderer);const items=o.items;if(!silent)o=Object.assign({},o,{items:()=>[...(items?items():[]),...(own()?[]:[{label:soundLabel(),run:toggleSound}]),{label:'Volume \u2212',run:()=>nudge(-1)},{label:'Volume +   '+pct(),run:()=>nudge(1)}]});const m=window.VRMenu(T,renderer,Object.assign({up,upName},o));onMenu='vrmenu';return window.__vrm=m}};
})();
