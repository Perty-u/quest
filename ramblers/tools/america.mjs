/* Draws ramblers/america/index.html, the map of the Ramblers levels.
   A new level: add a line to PLACES, then
     npm i us-atlas topojson-client topojson-server topojson-simplify d3-geo   (anywhere)
     NODE_LIBS=<that folder> node ramblers/tools/america.mjs
   State outlines: us-atlas (US Census Bureau, public domain data). */
import{createRequire}from'module';import{writeFileSync}from'fs';
const need=createRequire((process.env.NODE_LIBS||'.')+'/x.js'),atlas=need('us-atlas/states-albers-10m.json'),{mesh,merge,feature}=need('topojson-client'),{presimplify,simplify}=need('topojson-simplify'),{geoAlbersUsa}=need('d3-geo');
/* where: [longitude, latitude]. wide and tall: middle of the picture on each layout. fill: states tinted for this level */
const PLACES=[
 {n:'Oregon',dir:'cascadia',img:'cascadia.jpg?v=4',where:[-121.7,45.4],wide:[395,150],tall:[62,142],fill:{'41':'#8fc0a4'},say:'Kite the Columbia, sled Mount Hood'},
 {n:'Tahoe',dir:'tahoe2',img:'tahoe.jpg?v=4',where:[-120.05,39.0],wide:[88,300],tall:[48,452],fill:{'06':'#f3cf85'},say:'Emerald Bay, Rubicon, snowmobiles'},
 {n:'Yosemite',dir:'yosemite2',img:'yosemite2.jpg?v=4',where:[-119.57,37.74],wide:[118,482],tall:[141,482],fill:{},say:'Climb El Cap, eFoil the Merced'},
 {n:'Utah',dir:'utah',img:'utah.jpg?v=4',where:[-110.6,38.7],wide:[560,262],tall:[176,130],fill:{'49':'#e9a184'},say:'Slickrock, the Wave, a dinosaur'},
 {n:'Arizona',dir:'arizona',img:'arizona.jpg?v=4',where:[-111.76,34.87],wide:[500,470],tall:[236,452],fill:{'04':'#e58a5f'},say:'Sedona, the Grand Canyon, balloons'},
 {n:'Colorado',dir:'colorado',img:'colorado.jpg?v=4',where:[-105.9,39.3],wide:[655,395],tall:[258,326],fill:{'08':'#e8b84f'},say:'Nine ski hills, giant dunes, runaway mine carts'},
 {n:'Wiscago',dir:'chicago',img:'chicago.jpg?v=4',where:[-87.85,42.5],wide:[745,120],tall:[296,142],fill:{'55':'#9cc6dc','17':'#9cc6dc'},say:'Chicago to Lambeau, and two ski hills'},
 {n:'Florida',dir:'florida',img:'florida.jpg?v=4',where:[-82.2,27.9],wide:[1062,470],tall:[343,482],fill:{'12':'#eba6c6'},say:'Airboats, hollow waves, neon nights'}];
const VIEW={wide:{w:1160,h:660,r:62,at:[135,30],k:1},tall:{w:390,h:560,r:42,at:[2,176],k:.396}};
const OUT=new Set(['02','15','72','60','66','69','78']);
const T=simplify(presimplify(atlas),.9),S=T.objects.states;S.geometries=S.geometries.filter(g=>!OUT.has(g.id));
const p1=n=>+n.toFixed(1),ring=(r,z)=>{let o='',px,py;r.forEach(([x,y],i)=>{x=p1(x);y=p1(y);if(i&&x===px&&y===py)return;o+=(i?'L':'M')+x+' '+y;px=x;py=y});return o+(z?'Z':'')};
const area=r=>Math.abs(r.reduce((s,[x,y],i)=>{const[a,b]=r[(i+1)%r.length];return s+x*b-a*y},0)/2);
const polys=g=>(g.type==='Polygon'?[g.coordinates]:g.coordinates).flatMap(q=>q.filter(r=>area(r)>7).map(r=>ring(r,1))).join('');
const land=polys(merge(T,S.geometries)),lines=mesh(T,S,(a,b)=>a!==b).coordinates.map(l=>ring(l)).join('');
const tint=PLACES.flatMap(p=>Object.entries(p.fill)).map(([id,c])=>`<path d="${polys(feature(T,S.geometries.find(g=>g.id===id)).geometry)}" fill="${c}"/>`).join('');
const proj=geoAlbersUsa().scale(1300).translate([487.5,305]);
/* little drawings, by longitude and latitude */
const deco=[...[[-121.9,48.4],[-108.6,46.4],[-110,43.3],[-106.6,39.9],[-105.9,37.7],[-114.6,44.2],[-106.8,41.8],[-117,41.2]].map(q=>['m',q]),...[[-123.2,47],[-81.8,36.3],[-79.6,38.6],[-74.3,43.9],[-69.2,45.6],[-93.8,47.4],[-85,44.4],[-76.8,41.3],[-84.5,33.6],[-92.7,34.9],[-88.4,33.3]].map(q=>['t',q]),...[[-100.6,30.6],[-114,33]].map(q=>['c',q])];
const map=`<path d="${land}" fill="#6fa9ac" stroke="#6fa9ac" stroke-width="7" stroke-linejoin="round" transform="translate(3 8)" opacity=".55"/><path d="${land}" fill="#fbf0d9"/>${tint}<path d="${lines}" class="st"/><path d="${land}" class="co"/>`
 +deco.map(([k,q])=>{const[x,y]=proj(q);return`<use href="#${k}" x="${p1(x)}" y="${p1(y)}"/>`}).join('');
const pct=(v,n)=>+(v/n*100).toFixed(2)+'%';
function art(k){const V=VIEW[k],pt=p=>{const[x,y]=proj(p.where);return[p1(V.at[0]+x*V.k),p1(V.at[1]+y*V.k)]};
 return`<svg class="${k}" viewBox="0 0 ${V.w} ${V.h}" aria-hidden="true"><use href="#usa" transform="translate(${V.at}) scale(${V.k})"/>`+PLACES.map(p=>{const[x,y]=pt(p),[a,b]=p[k];return`<path class="ln" d="M${x} ${y}L${a} ${b}"/>`}).join('')+PLACES.map(p=>{const[x,y]=pt(p);return`<circle class="dot" cx="${x}" cy="${y}" r="${k==='wide'?8:5}"/>`}).join('')+'</svg>'}
const at=k=>PLACES.map((p,i)=>`.p${i}{left:${pct(p[k][0],VIEW[k].w)};top:${pct(p[k][1],VIEW[k].h)}}`).join('');
const size=(k,room)=>{const V=VIEW[k];return`--w:min(100vw,calc((100dvh - ${room}px)*${(V.w/V.h).toFixed(4)}));--r:calc(var(--w)*${(V.r/V.w).toFixed(4)});width:var(--w);aspect-ratio:${V.w}/${V.h}`};
writeFileSync(new URL('../america/index.html',import.meta.url),`<!DOCTYPE html>
<!-- made by ramblers/tools/america.mjs: change it there -->
<html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="color-scheme" content="only light">
<title>Ramblers America</title>
<style>
@font-face{font-family:"National Park";font-weight:500;src:url(national-park-latin-500-normal.woff2) format("woff2")}
@font-face{font-family:"National Park";font-weight:800;src:url(national-park-latin-800-normal.woff2) format("woff2")}
:root{color-scheme:only light;--paper:#fbf0d9;--ink:#4a2f2a;--red:#d8432b;--sun:#f0a92b;--sea:#a9cfd0}
*{box-sizing:border-box;margin:0;padding:0;-webkit-tap-highlight-color:transparent}
body{min-height:100dvh;background:var(--sea);color:var(--ink);font-family:"National Park",system-ui,sans-serif;display:flex;flex-direction:column;align-items:center;overflow-x:hidden;padding:env(safe-area-inset-top) 0 env(safe-area-inset-bottom)}
header{width:100%;height:76px;flex:none;display:flex;align-items:center;justify-content:space-between;gap:12px;padding:0 max(16px,env(safe-area-inset-right)) 0 max(16px,env(safe-area-inset-left))}
h1{font-weight:800;font-size:clamp(25px,7.4vw,46px);letter-spacing:-.01em;line-height:1;white-space:nowrap}
header a{flex:none;background:var(--paper);border:2.5px solid var(--ink);border-radius:9px;color:var(--ink);font-weight:800;font-size:16px;padding:10px 13px;text-decoration:none}
main{position:relative;margin:auto;flex:none;${size('wide',84)}}
main svg{position:absolute;inset:0;width:100%;height:100%;overflow:visible}.tall{display:none}
.st{fill:none;stroke:#4a2f2a;stroke-opacity:.26;stroke-width:1.3;stroke-linejoin:round}.co{fill:none;stroke:#4a2f2a;stroke-width:3.2;stroke-linejoin:round}
.ln{stroke:#4a2f2a;stroke-width:3;fill:none}.dot{fill:#d8432b;stroke:#4a2f2a;stroke-width:3}.tall .ln,.tall .dot{stroke-width:2}
.p{position:absolute;width:calc(var(--r)*2);height:calc(var(--r)*2);margin:calc(var(--r)*-1) 0 0 calc(var(--r)*-1);color:var(--ink);text-decoration:none;text-align:center;transition:transform .16s ease-out;border-radius:50%}
.p img{display:block;width:100%;height:100%;object-fit:cover;border-radius:50%;border:max(3px,calc(var(--r)*.065)) solid var(--ink);background:var(--paper)}
.p b{position:absolute;left:50%;bottom:calc(var(--r)*-.24);transform:translateX(-50%);background:var(--paper);border:2.5px solid var(--ink);border-radius:8px;font-weight:800;font-size:max(14px,calc(var(--r)*.31));line-height:1;padding:.26em .5em .22em;white-space:nowrap}
.p i{position:absolute;left:50%;top:calc(100% + var(--r)*.30);transform:translateX(-50%);width:max-content;max-width:210px;background:var(--ink);color:var(--paper);border-radius:7px;font-style:normal;font-weight:500;font-size:15px;line-height:1.25;padding:6px 10px;opacity:0;pointer-events:none;transition:opacity .16s}
.p:focus-visible,.p.pad-focus{z-index:3;transform:scale(1.1);outline:4px solid var(--red)!important;outline-offset:2px}.p:active{transform:scale(.96)}.p.pad-focus i,.p:focus-visible i{opacity:1}
@media (hover:hover){.p:hover{z-index:3;transform:scale(1.1)}.p:hover b,.p:focus-visible b{background:var(--sun)}.p:hover i{opacity:1}}
${at('wide')}
@media (max-aspect-ratio:1/1){main{${size('tall',92)}}.tall{display:block}.wide{display:none}.p i{display:none}${at('tall')}}
@media (max-height:480px) and (min-aspect-ratio:1/1){header{position:absolute;top:env(safe-area-inset-top);height:56px;pointer-events:none}header a{pointer-events:auto;padding:7px 11px;font-size:14px}h1{font-size:22px;white-space:normal;width:5em}main{${size('wide',8)}}}
@media (max-width:379px){header{gap:8px;padding:0 10px}header a{font-size:14px;padding:9px 10px}}
@media (prefers-reduced-motion:reduce){.p,.p i{transition:none}}
</style></head><body>
<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>
<g id="m" stroke="#4a2f2a" stroke-width="1.8" stroke-linejoin="round"><path d="M-17 9L-4-12 4 1 9-6 18 9Z" fill="#b9a68c"/><path d="M-9-4L-4-12 1-4-3-1-5-4Z" fill="#fff"/></g>
<g id="t" stroke="#4a2f2a" stroke-width="1.8" stroke-linejoin="round"><path d="M0 9V4M9 9V5" /><path d="M-6 5L0-11 6 5ZM5 6L9-4 13 6Z" fill="#5f9271"/></g>
<g id="c" stroke-linecap="round" stroke-linejoin="round" fill="none"><path id="cc" d="M0 9V-9M0 2H-6V-3M0 0H6V-6" stroke="#4a2f2a" stroke-width="7"/><path d="M0 9V-9M0 2H-6V-3M0 0H6V-6" stroke="#6b9a62" stroke-width="3.6"/></g>
<g id="usa">${map}</g></defs></svg>
<header><h1>Ramblers America</h1><a href="../../">All games</a></header>
<main>
${art('wide')}
${art('tall')}
${PLACES.map((p,i)=>`<a class="p p${i}" href="../${p.dir}/" aria-label="Ramblers ${p.n}: ${p.say}"><img src="../../thumbs/${p.img}" alt="" width="640" height="400"><b>${p.n}</b><i>${p.say}</i></a>`).join('\n')}
</main>
<script src="../../shared/pad.js"></script>
<script>Pad.game({menu:()=>document.body,back:()=>{location.href='../../';return true},help:'Stick or D-pad: choose · A: play · B: all games'})</script>
</body></html>
`);
