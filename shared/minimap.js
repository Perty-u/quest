/* A small round map for the HUD. North is always up, so it never spins; the arrow is you, the red dot is the next goal.
   MiniMap({base:()=>canvas of the whole world, open:[[x0,z0,x1,z1]] water past its edge, x0,z0,x1,z1, me:()=>({x,z,yaw}), goal:()=>({x,z})|null, marks:()=>[[x,z,done]], span:()=>metres from centre to rim, ink, paper, tap}) */
window.MiniMap=o=>{const N=240,R=108,c=document.createElement('canvas');c.width=c.height=N;c.id='mini';c.setAttribute('role','button');c.setAttribute('aria-label','Open the map');
 const s=document.createElement('style');s.textContent='#mini{display:block;width:112px;height:112px;margin:8px 0 0;cursor:pointer;pointer-events:auto;touch-action:none}@media (max-height:480px){#mini{width:88px;height:88px;margin-top:6px}}body:has(#gs-over:not([hidden])) #mini,body:has(#map:not([hidden])) #mini{visibility:hidden}';document.head.append(s);
 const x=c.getContext('2d'),ink=o.ink||'#4a2f2a',paper=o.paper||'#fbf0d9';let base=null,span=0,sea=[];
 const make=()=>{try{base=o.base();if(o.open){const d=base.getContext('2d'),w=base.width/(o.x1-o.x0),c=(v,a,b)=>Math.max(a+8,Math.min(b-8,v));sea=o.open.map(b=>{const p=d.getImageData((c((b[0]+b[2])/2,o.x0,o.x1)-o.x0)*w|0,(c((b[1]+b[3])/2,o.z0,o.z1)-o.z0)*w|0,1,1).data;return[...b,`rgb(${p[0]},${p[1]},${p[2]})`]})}}catch(e){console.error(e)}};setTimeout(make,o.wait||350);
 if(o.tap)c.addEventListener('click',e=>{e.stopPropagation();o.tap()});
 const api={c,draw(){if(!base)return false;const m=o.me(),want=o.span?o.span():110;span=span?span+(want-span)*.08:want;const k=R/span,bk=base.width/(o.x1-o.x0);
  x.clearRect(0,0,N,N);x.save();x.beginPath();x.arc(120,120,R,0,7);x.clip();x.fillStyle=o.off||'#d9cba6';x.fillRect(0,0,N,N);for(const b of sea){x.fillStyle=b[4];x.fillRect(120+(b[0]-m.x)*k,120+(b[1]-m.z)*k,(b[2]-b[0])*k,(b[3]-b[1])*k)}x.imageSmoothingEnabled=true;
  x.drawImage(base,120-(m.x-o.x0)*k,120-(m.z-o.z0)*k,base.width/bk*k,(o.z1-o.z0)*k);
  const at=(a,b)=>[120+(a-m.x)*k,120+(b-m.z)*k];
  for(const[a,b,done]of o.marks?o.marks():[]){const[p,q]=at(a,b);if(Math.hypot(p-120,q-120)>R)continue;x.beginPath();x.arc(p,q,6.5,0,7);x.fillStyle=done?'#9a8f86':'#fff6e0';x.fill();x.lineWidth=2.5;x.strokeStyle=ink;x.stroke()}
  /* other players, held at the rim when they are off the map */
  for(const[a,b,col]of o.others?o.others():[]){let[p,q]=at(a,b);const d=Math.hypot(p-120,q-120);if(d>R-9){p=120+(p-120)/d*(R-9);q=120+(q-120)/d*(R-9)}x.beginPath();x.arc(p,q,9,0,7);x.fillStyle=col;x.fill();x.lineWidth=3;x.strokeStyle=ink;x.stroke()}
  x.restore();x.lineWidth=7;x.strokeStyle=ink;x.beginPath();x.arc(120,120,R,0,7);x.stroke();x.lineWidth=2.5;x.strokeStyle=paper;x.beginPath();x.arc(120,120,R-4.5,0,7);x.stroke();
  const g=o.goal&&o.goal();if(g){let[p,q]=at(g.x,g.z);const d=Math.hypot(p-120,q-120),far=d>R-8;if(far){p=120+(p-120)/d*(R-3);q=120+(q-120)/d*(R-3)}x.fillStyle='#d8432b';x.strokeStyle='#fff6e0';x.lineWidth=3.5;x.beginPath();
   if(far){const a=Math.atan2(q-120,p-120);x.moveTo(p+Math.cos(a)*14,q+Math.sin(a)*14);x.lineTo(p+Math.cos(a+2.3)*13,q+Math.sin(a+2.3)*13);x.lineTo(p+Math.cos(a-2.3)*13,q+Math.sin(a-2.3)*13);x.closePath()}else x.arc(p,q,10,0,7);x.stroke();x.fill()}
  x.fillStyle=ink;x.beginPath();x.arc(120,14,13,0,7);x.fill();x.fillStyle=paper;x.font='800 18px Arial,sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText('N',120,15);
  x.save();x.translate(120,120);x.rotate(-m.yaw);x.beginPath();x.moveTo(0,-19);x.lineTo(13,13);x.lineTo(0,6);x.lineTo(-13,13);x.closePath();x.lineJoin='round';x.lineWidth=7;x.strokeStyle='#2a1f2e';x.stroke();x.fillStyle='#ffc23c';x.fill();x.restore();
  if(api.tex)api.tex.needsUpdate=true;return true},
  /* in the headset it rides above the info card and fades with it */
  card(THREE,hud,y=.27,size=.30){api.tex=new THREE.CanvasTexture(c);api.tex.colorSpace=THREE.SRGBColorSpace;const m=new THREE.Mesh(new THREE.PlaneGeometry(size,size),new THREE.MeshBasicMaterial({map:api.tex,transparent:true,fog:false,depthTest:false,toneMapped:false}));m.position.set(0,y,.002);m.renderOrder=31;m.onBeforeRender=()=>{m.material.opacity=hud.material.opacity};hud.add(m);return m}};
 return api};
