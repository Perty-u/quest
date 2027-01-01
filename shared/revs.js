/* "Rev 12 · updated Dec 23, 3:40 PM" for every game, read from the repository's own history, so
   nothing has to be bumped by hand. Fills any element with data-rev="folder/". */
window.Revs=(()=>{
 const API='https://api.github.com/repos/Perty-u/quest/commits?per_page=1&path=',KEEP=6e5,memo={};
 /* games that keep their own revision number: show that one, so the two never disagree */
 const HAND={'ship/':['index.html',/class="rev"[^>]*>(Rev \d+)</],'ship2/':['index.html',/class="rev"[^>]*>(Rev \d+)</]};
 /* projects with a repository of their own, which also keep their own number */
 const AWAY={'skooper/':['https://api.github.com/repos/Perty-u/skooper/commits?per_page=1&path=docs','https://perty-u.github.io/skooper/',/app\.js\?v=(\d+)"/]};
 const home=new URL('../',document.currentScript.src).pathname;
 const read=k=>{try{return JSON.parse(localStorage.getItem('rev2:'+k))}catch(e){return null}};
 const text=d=>d?(d.label||'Rev '+d.n)+' · updated '+new Date(d.t).toLocaleString([],{month:'short',day:'numeric',hour:'numeric',minute:'2-digit'}):'';
 async function away(p){const[log,page,num]=AWAY[p],[r,t]=await Promise.all([fetch(log),fetch(page,{cache:'no-cache'}).then(f=>f.text())]),m=num.exec(t);if(!r.ok||!m)throw 0;
  const d={p,label:'Rev '+m[1],t:(await r.json())[0].commit.committer.date,at:Date.now()};try{localStorage.setItem('rev2:'+p,JSON.stringify(d))}catch(e){}return d}
 function get(p){if(memo[p])return memo[p];const old=read(p);
  if(old&&Date.now()-old.at<KEEP)return memo[p]=Promise.resolve(old);
  if(AWAY[p])return memo[p]=away(p).catch(()=>old);
  return memo[p]=fetch(API+p.slice(0,-1)).then(async r=>{if(!r.ok)throw 0;const list=await r.json(),last=/[?&]page=(\d+)>; rel="last"/.exec(r.headers.get('link')||'');
    const h=HAND[p],m=h&&await fetch(home+p+h[0],{cache:'no-cache'}).then(f=>f.text()).then(t=>h[1].exec(t)).catch(()=>0);
    const d={p,label:m?m[1]:'',n:last?+last[1]:list.length,t:list[0].commit.committer.date,at:Date.now()};try{localStorage.setItem('rev2:'+p,JSON.stringify(d))}catch(e){}return d}).catch(()=>old)}
 const here=()=>location.pathname.slice(home.length).replace(/[^/]*$/,'');
 function fill(e){const p=e.dataset.rev||here();if(!p)return;get(p).then(d=>{e.textContent=text(d)})}
 document.querySelectorAll('[data-rev]').forEach(fill);
 return{fill,line:()=>{const d=read(here());return text(d)},load:()=>{const p=here();return p?get(p):Promise.resolve()}};
})();
