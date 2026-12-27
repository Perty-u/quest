/* "Save all games for offline" on the menu page. The file list comes from the repository itself, so a new
   game is included as soon as it has a card on the menu; nothing here needs updating. Every file is checked
   against the repository before the copy counts as saved. sw.js serves the copy when there is no network. */
(()=>{
 if(!('serviceWorker'in navigator)||!window.caches||!window.crypto||!crypto.subtle)return;
 const home=new URL('./',location.href).href,TREE='https://api.github.com/repos/Perty-u/quest/git/trees/main?recursive=1';
 const LIBS=['https://cdn.jsdelivr.net/npm/three@0.186.1/build/three.module.js','https://cdn.jsdelivr.net/npm/three@0.186.1/build/three.core.js','https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js'];
 const box=document.createElement('div');box.id='offline';box.innerHTML='<button type="button"></button><p role="status"></p>';
 const css=document.createElement('style');css.textContent='#offline{margin-top:26px;text-align:center;max-width:520px}#offline button{font:700 18px system-ui,sans-serif;color:#12102a;background:#ffd23f;border:3px solid #fff;border-radius:999px;padding:12px 24px;cursor:pointer}#offline button:disabled{opacity:.6;cursor:default}#offline p{margin-top:10px;font-size:15px}';
 document.head.append(css);document.querySelector('main').after(box);
 const btn=box.querySelector('button'),say=t=>{box.querySelector('p').textContent=t};
 const games=[...document.querySelectorAll('main a[href]')].map(a=>a.getAttribute('href'));
 /* a page of shortcuts, like the Ramblers map, brings along every game it points to */
 const MAPS=['ramblers/america/'];let more=null;
 const deeper=async()=>{if(more)return;const m=[];for(const p of MAPS.filter(p=>games.includes(p))){const r=await fetch(home+p);if(!r.ok)throw new Error('map');const d=new DOMParser().parseFromString(await r.text(),'text/html');for(const a of d.querySelectorAll('main a[href]')){const u=new URL(a.getAttribute('href'),home+p).href;if(u.startsWith(home)&&u.length>home.length)m.push(u.slice(home.length))}}games.push(...m);more=m};
 const wanted=p=>!p.includes('/tools/')&&(p==='index.html'||p==='sw.js'||p.startsWith('shared/')||p.startsWith('thumbs/')||p.startsWith('ship2/')||p.startsWith('marrow/')||games.some(g=>p.startsWith(g)));
 const sha=async b=>{const h=new TextEncoder().encode(`blob ${b.byteLength}\0`),a=new Uint8Array(h.length+b.byteLength);a.set(h);a.set(new Uint8Array(b),h.length);return[...new Uint8Array(await crypto.subtle.digest('SHA-1',a))].map(v=>v.toString(16).padStart(2,'0')).join('')};
 const mine=async()=>{for(const n of await caches.keys())if(n.startsWith('games-')){const c=await caches.open(n),d=await c.match('done');if(d)return{name:n,c,...await d.json()}}return null};
 const files=async()=>{await deeper();const r=await fetch(TREE);if(!r.ok)throw new Error('list');const t=await r.json();return t.tree.filter(f=>f.type==='blob'&&wanted(f.path))};
 const same=(old,list)=>old&&list.length===Object.keys(old.files).length&&list.every(f=>old.files[f.path]===f.sha);
 const when=t=>new Date(t).toLocaleString([],{month:'short',day:'numeric',hour:'numeric',minute:'2-digit'});
 async function show(){const old=await mine();
  if(!old){btn.textContent='Save all games for offline';say('Do this on each device you want to play on.');return}
  btn.textContent='Update offline copy';say(`Saved on this device ${when(old.at)}. Open this same page to play without a connection.`);
  if(!navigator.onLine)return;try{if(same(old,await files())){btn.textContent='Offline copy is up to date'}else say(`Saved on this device ${when(old.at)}. The games have changed since then.`)}catch(e){}}
 let halt=false;
 async function save(){btn.disabled=true;let name='';try{
  say('Checking the list of games');await navigator.serviceWorker.register('sw.js');await navigator.serviceWorker.ready;
  const list=await files(),old=await mine();if(same(old,list)){await show();return}
  const total=list.reduce((n,f)=>n+f.size,0)+2.8e6;let got=0;halt=false;name='games-'+Date.now();const c=await caches.open(name),mb=n=>(n/1e6).toFixed(0);
  const tick=n=>{if(halt)return;got+=n;say(`Saving ${mb(got)} of ${mb(total)} MB. Keep this page open.`)};
  const jobs=[...LIBS.map(u=>async()=>{let r=old&&await old.c.match(u);if(!r){r=await fetch(u,{cache:'reload'});if(!r.ok)throw new Error('library')}await c.put(u,r);tick(2.8e6/3)}),
   ...list.map(f=>async()=>{const u=home+f.path;if(old&&old.files[f.path]===f.sha){const r=await old.c.match(u);if(r){await c.put(u,r);tick(f.size);return}}
    const r=await fetch(u,{cache:'reload'});if(!r.ok)throw new Error(f.path);const b=await r.arrayBuffer();if(await sha(b)!==f.sha)throw new Error('stale');
    await c.put(u,new Response(b,{headers:{'content-type':r.headers.get('content-type')||'application/octet-stream'}}));tick(f.size)})];
  await Promise.all(Array.from({length:4},async()=>{for(let j;!halt&&(j=jobs.shift());)await j()}));
  await c.put('done',new Response(JSON.stringify({at:Date.now(),files:Object.fromEntries(list.map(f=>[f.path,f.sha]))})));
  for(const n of await caches.keys())if(n.startsWith('games-')&&n!==name)await caches.delete(n);
  if(navigator.storage&&navigator.storage.persist)navigator.storage.persist().catch(()=>{});await show();
 }catch(e){halt=true;if(name)await caches.delete(name);say(e.message==='stale'?'The site is still publishing an update. Try again in a few minutes.':'That did not finish. Check your connection and try again.')}finally{btn.disabled=false}}
 btn.onclick=save;show();
})();
