/* Offline play. This only steps in when the network fails: with a connection every request goes to
   the live site exactly as before. The saved copy is made by the button on the menu (shared/offline.js). */
const HOSTS=['cdn.jsdelivr.net','cdnjs.cloudflare.com'],WAIT=5000,REST=60000;
let downUntil=0;
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
const saved=async url=>{const u=new URL(url);u.search='';u.hash='';if(u.pathname.endsWith('/'))u.pathname+='index.html';
 for(const n of await caches.keys())if(n.startsWith('games-')){const c=await caches.open(n);if(!await c.match('done'))continue;const r=await c.match(u.href);if(r)return r}};
async function answer(req){
 const off=!self.navigator.onLine||Date.now()<downUntil;
 if(off){const r=await saved(req.url);if(r)return r}
 let timer;const net=fetch(req);net.catch(()=>{});
 try{return await Promise.race([net,new Promise((_,no)=>{timer=setTimeout(()=>no(new Error('slow')),WAIT)})])}
 catch(err){/* no network, or plane wifi that never answers: use the saved copy and stop asking for a minute */
  const r=await saved(req.url);if(r){downUntil=Date.now()+REST;return r}return net}
 finally{clearTimeout(timer)}
}
self.addEventListener('fetch',e=>{const q=e.request;if(q.method!=='GET'||q.headers.has('range'))return;const u=new URL(q.url);
 if(u.origin===location.origin?u.href.startsWith(self.registration.scope):HOSTS.includes(u.hostname)){if(q.cache==='reload')return;e.respondWith(answer(q))}
 /* web fonts are a nicety: without a connection, don't let them hold up the page */
 else if(u.hostname==='fonts.googleapis.com'&&!self.navigator.onLine)e.respondWith(new Response('',{headers:{'content-type':'text/css'}}))});
