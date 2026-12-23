/* One look for every game: a big "Enter VR" button and an "All games" button on home and pause
   screens. Headset: the left menu button leaves VR and lands on that screen. */
window.GameShell=(()=>{
 const home=new URL('../',document.currentScript.src).href;
 const css=document.createElement('style');css.textContent=`
 .gs-row{display:flex;flex-direction:column;gap:10px;width:min(340px,100%);margin:12px auto 0;pointer-events:auto;flex:none}
 .gs-row a,.gs-row button,.gs-play{box-sizing:border-box;display:block;width:100%;margin:0;border-radius:999px;text-align:center;font:900 20px/1.2 system-ui,sans-serif;text-decoration:none;text-shadow:none;cursor:pointer}
 .gs-row .gs-vr{background:#ffd23f;color:#1b1430;border:3px solid #fff;padding:15px;font-size:23px;box-shadow:0 5px 0 rgba(0,0,0,.35)}
 .gs-row .gs-all{background:#1b1430;color:#fff;border:3px solid #fff;padding:11px}
 .gs-row [hidden]{display:none}
 #gs-over{position:fixed;inset:0;z-index:200;display:flex;flex-direction:column;align-items:center;justify-content:safe center;overflow-y:auto;padding:20px;box-sizing:border-box;background:rgba(14,12,34,.62);color:#fff;font-family:system-ui,sans-serif;text-align:center}
 #gs-over h2{margin:0 0 18px;font-size:34px;text-shadow:0 3px 0 rgba(0,0,0,.5)}
 .gs-play{width:min(340px,100%);background:#fff;color:#1b1430;border:3px solid #fff;padding:12px}
 #gs-over[hidden],#gs-btn[hidden]{display:none}
 #gs-btn{position:fixed;left:50%;transform:translateX(-50%);bottom:max(8px,env(safe-area-inset-bottom));z-index:150;border:2px solid #fff;border-radius:999px;padding:8px 18px;background:rgba(27,20,48,.85);color:#fff;font:800 14px system-ui,sans-serif;cursor:pointer}`;
 document.head.appendChild(css);
 let canVR=false,session=null;const vrButtons=[],starts=[],ends=[];
 if(navigator.xr){
  navigator.xr.isSessionSupported('immersive-vr').then(ok=>{canVR=ok;for(const b of vrButtons)b.hidden=!ok}).catch(()=>{});
  const ask=navigator.xr.requestSession.bind(navigator.xr);
  navigator.xr.requestSession=async(...a)=>{const s=await ask(...a);session=s;
   /* The Quest browser normally ends VR itself on the menu button. Where it reports the button to the page instead (slot 7), end it here. */
   const watch=()=>{if(session!==s)return;if([...s.inputSources].some(i=>i.handedness==='left'&&i.gamepad&&i.gamepad.buttons[7]&&i.gamepad.buttons[7].pressed)){s.end();return}s.requestAnimationFrame(watch)};
   s.requestAnimationFrame(watch);s.addEventListener('end',()=>{session=null;setTimeout(()=>ends.forEach(f=>f()),120)});vrButtons.forEach(b=>b.hidden=true);s.addEventListener('end',()=>vrButtons.forEach(b=>b.hidden=!canVR));starts.forEach(f=>f());return s};
 }
 /* vr: returns the game's own Enter VR button, which this one presses */
 function row(parent,vr){const d=document.createElement('div');d.className='gs-row';
  const b=document.createElement('button');b.type='button';b.className='gs-vr';b.textContent='Enter VR';b.hidden=!canVR;b.onclick=e=>{e.stopPropagation();const t=vr();if(t)t.click()};vrButtons.push(b);
  const a=document.createElement('a');a.className='gs-all';a.href=home;a.textContent='All games';d.append(b,a);parent.appendChild(d);return d}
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
 return{row,menu,inVR:()=>!!session,onVRExit:f=>ends.push(f)};
})();
