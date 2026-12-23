/* Gamepads on phones and computers, the same in every game. In menus: stick or D-pad moves, A picks,
   B goes back. In play: Start pauses, everything else is up to the game.
   Pad.game({play(p,dt), release(), menu(), custom(p), back(), pause(), help}) */
window.Pad=(()=>{
 let g={},was=[],inMenu=false,sel=null,rep=0,down=false,last=performance.now(),moving=false;
 const css=document.createElement('style');css.textContent=`.pad-focus{outline:4px solid #4de3ff!important;outline-offset:3px;filter:brightness(1.12)}
 #pad-tip{position:fixed;left:50%;top:max(10px,env(safe-area-inset-top));transform:translateX(-50%);z-index:300;max-width:min(520px,92vw);background:rgba(20,16,40,.94);color:#fff;border:2px solid #fff;border-radius:14px;padding:10px 16px;font:700 14px/1.45 system-ui,sans-serif;text-align:center;pointer-events:none}
 .pad-tag{position:fixed;z-index:160;box-sizing:border-box;min-width:22px;height:22px;padding:0 5px;border-radius:11px;background:#fff;color:#14102a;border:2px solid #14102a;font:900 12px/18px system-ui,sans-serif;text-align:center;pointer-events:none}
 .pad-tag[hidden]{display:none}`;
 document.head.appendChild(css);
 const seen=e=>!!e&&!e.disabled&&e.getClientRects().length>0&&getComputedStyle(e).visibility!=='hidden';
 const shown=id=>{const e=document.getElementById(id);return e&&!e.hidden&&seen(e)?e:null};
 function read(){let p=null;try{const all=[...(navigator.getGamepads?.()||[])].filter(Boolean);p=all.find(a=>a.mapping==='standard')||all[0]}catch(e){}return p||null}
 function stick(x=0,y=0){const m=Math.hypot(x,y);if(m<.18)return[0,0];const k=Math.min(1,(m-.18)/.77)/m;return[x*k,y*k]}
 function focus(e){if(sel&&sel!==e)sel.classList.remove('pad-focus');sel=e;if(e){e.classList.add('pad-focus');e.scrollIntoView?.({block:'nearest',inline:'nearest'})}}
 function move(list,dx,dy){if(!sel){focus(list[0]);return}const c=e=>{const r=e.getBoundingClientRect();return[r.left+r.width/2,r.top+r.height/2]},[x,y]=c(sel);let best=null,bd=1e9;
  for(const e of list){if(e===sel)continue;const[a,b]=c(e),along=(a-x)*dx+(b-y)*dy,side=Math.abs((a-x)*dy)+Math.abs((b-y)*dx);if(along<8)continue;const d=along+side*2;if(d<bd){bd=d;best=e}}
  focus(best||list[(list.indexOf(sel)+(dx+dy>0?1:-1)+list.length)%list.length])}
 function tip(){if(!g.help)return;document.getElementById('pad-tip')?.remove();const d=document.createElement('div');d.id='pad-tip';d.textContent=words(g.help,read()?kind(read()):'xbox');document.body.appendChild(d);setTimeout(()=>d.remove(),9000)}
 /* a small tag beside each on-screen button says which controller button does the same thing */
 const NAMES={xbox:['A','B','X','Y','LB','RB','LT','RT','Back','Start','','R3'],ps:['✕','○','□','△','L1','R1','L2','R2','Share','Options','','R3'],nin:['B','A','Y','X','L','R','ZL','ZR','−','+','','R3']};
 const kind=gp=>/057e|nintendo|switch|joy-?con|pro controller/i.test(gp.id)?'nin':!/xbox|045e/i.test(gp.id)&&/054c|playstation|dualsense|dualshock/i.test(gp.id)?'ps':'xbox';
 const words=(text,k)=>text.replace(/\b(Back|Start|LB|RB|LT|RT|A|B|X|Y)\b/g,w=>NAMES[k][NAMES.xbox.indexOf(w)]);
 const tags=new Map();let tagAt=0;
 const hideTags=()=>{for(const t of tags.values())t.hidden=true};
 function label(gp){const k=kind(gp);
  for(const[q,b] of Object.entries({'#gs-btn':9,...g.labels})){const e=document.querySelector(q);let t=tags.get(q);
   const r=e&&seen(e)?e.getBoundingClientRect():null,cx=r&&r.left+r.width/2,cy=r&&r.top+r.height/2,over=r&&document.elementFromPoint(cx,cy);
   if(!over||!(e===over||e.contains(over))){if(t)t.hidden=true;continue}
   if(!t){t=document.createElement('div');t.className='pad-tag';t.setAttribute('aria-hidden','true');document.body.appendChild(t);tags.set(q,t)}
   const name=typeof b==='string'?b:NAMES[k][b];if(t.textContent!==name)t.textContent=name;t.hidden=false;
   t.style.left=Math.max(2,r.left-7)+'px';t.style.top=Math.max(1,r.top-8)+'px'}}
 addEventListener('gamepadconnected',()=>setTimeout(tip,50));
 addEventListener('gamepaddisconnected',()=>{was=[];g.release?.();focus(null);hideTags()});
 function tick(now){requestAnimationFrame(tick);const dt=Math.min(.05,Math.max(0,(now-last)/1000));last=now;
  const gp=read();if(!gp||document.hidden||window.GameShell?.inVR?.()){hideTags();return}
  if(now-tagAt>200){tagAt=now;label(gp)}
  const b=gp.buttons.map(x=>x.pressed||x.value>.5),hit=i=>!!b[i]&&!was[i];
  const[lx,ly]=stick(gp.axes[0],gp.axes[1]),[rx,ry]=stick(gp.axes[2],gp.axes[3]);
  const p={lx,ly,rx,ry,dt,held:i=>!!b[i],hit,used:b.some(Boolean)||!!(lx||ly||rx||ry)};
  const root=shown('gs-over')||(g.menu?g.menu():null);
  if(g.custom?.(p)){if(!inMenu){inMenu=true;g.release?.()}focus(null);was=b;return}
  if(root){if(!inMenu){inMenu=true;g.release?.();focus(null)}
   const list=[...root.querySelectorAll('button,a[href]')].filter(seen);if(sel&&!list.includes(sel))focus(null);
   if(!sel&&p.used&&list.length){focus(list[0]);down=true;rep=.4;if(b[0]||b[9]){was=b;return}}
   const dx=(b[15]?1:0)-(b[14]?1:0)||(Math.abs(lx)>.6?Math.sign(lx):0),dy=(b[13]?1:0)-(b[12]?1:0)||(Math.abs(ly)>.6?Math.sign(ly):0);
   if(!dx&&!dy)down=false;else if(list.length&&(!down||(rep-=dt)<=0)){rep=down?.18:.4;down=true;move(list,dy?0:dx,dy)}
   if(hit(0)&&sel)sel.click();
   else if(hit(1)||hit(9)){if(g.back&&g.back(root)){}else root.querySelector('.gs-play')?.click()}}
  else{if(inMenu){inMenu=false;focus(null)}
   if(hit(9)){if(g.pause)g.pause();else{const m=shown('gs-btn');if(m)m.click()}}
   else g.play?.(p,dt)}
  was=b}
 requestAnimationFrame(tick);
 return{game(o){g=o;if(read())tip()},shown,
  /* left stick drives the same input the touch joystick does, and lets go of it once */
  drive(input,p){if(p.lx||p.ly){input.x=p.lx;input.y=p.ly;moving=true}else if(moving){input.x=input.y=0;moving=false}}}
})();
