/* Shared by all the Quest games: a labelled picture of both controllers that stays up,
   and a small labelled card beside each real controller when you look at it.
   Both stay faint so they don't cover the game. Keep looking at one for a moment and it turns
   solid and comes closer, big enough to read; look away and it settles back.
   map = {left:{trigger,stick,upper,lower,menu,grip}, right:{...}} with only the parts in use.
   o.tall adds a heading: map.title says what you are riding, map.tip is one line of advice, and the panel lights up
   for a few seconds whenever the title changes. o.cards:false leaves the cards off (shared/ride.js labels the real controllers). */
window.QuestControls=function(T,parent,o){
 o=o||{};const fix=o.fix||(m=>m);
 const sheet=(w,h,mw)=>{const c=document.createElement('canvas');c.width=w;c.height=h;const t=new T.CanvasTexture(c);t.minFilter=T.LinearFilter;t.generateMipmaps=false;t.anisotropy=4;
  const m=fix(new T.MeshBasicMaterial({map:t,transparent:true,depthTest:false,depthWrite:false,fog:false,toneMapped:false}));
  const mesh=new T.Mesh(new T.PlaneGeometry(mw,mw*h/w),m);mesh.renderOrder=28;mesh.frustumCulled=false;parent.add(mesh);return{c,x:c.getContext('2d'),t,m,mesh}};
 const HD=o.tall?130:0,PH=460+HD,panel=sheet(1600,PH,o.width||1),cards={left:sheet(800,460,.22),right:sheet(800,460,.22)};
 for(const k in cards)cards[k].mesh.visible=false;
 /* the games place the panel and fade it themselves, so the zoom and faintness are added only while it is being drawn */
 const REST=.2,DWELL=.65,gaze={g:0,t:0,off:0},cg={left:{g:0,t:0},right:{g:0,t:0}},near=new T.Matrix4(),keep=new T.Matrix4(),W=o.width||1;let zoomOn=false,lastT=0,flash=0,fl=0;
 panel.mesh.onBeforeRender=()=>{const m=panel.m;panel.op=m.opacity;m.opacity=panel.op*(REST+(1-REST)*Math.max(gaze.g,fl*.85));if(zoomOn){keep.copy(panel.mesh.matrixWorld);panel.mesh.matrixWorld.copy(near)}};
 panel.mesh.onAfterRender=()=>{panel.m.opacity=panel.op;if(zoomOn)panel.mesh.matrixWorld.copy(keep)};
 const NAMES={left:{trigger:'Trigger',stick:'Stick',upper:'Y',lower:'X',menu:'Menu',grip:'Grip'},right:{trigger:'Trigger',stick:'Stick',upper:'B',lower:'A',menu:'Meta',grip:'Grip'}};
 const box=(x,a,b,w,h,r,f,s)=>{x.beginPath();x.roundRect(a,b,w,h,r);x.fillStyle=f;x.fill();if(s){x.strokeStyle=s;x.lineWidth=4;x.stroke()}};
 const circ=(x,a,b,r,f,s)=>{x.beginPath();x.arc(a,b,r,0,7);x.fillStyle=f;x.fill();x.strokeStyle=s||'#8fa3ad';x.lineWidth=4;x.stroke()};
 function wrap(x,s,w){const out=[];let l='';for(const q of s.split(' ')){const n=l?l+' '+q:q;if(x.measureText(n).width>w&&l){out.push(l);l=q}else l=n}if(l)out.push(l);return out.slice(0,3)}
 /* one controller seen from above, centred at cx. side -1 is the left hand */
 function one(x,cx,hand,use){const s=hand==='left'?1:-1,cy=215;
  const P={trigger:[cx-s*52,cy-132],stick:[cx-s*30,cy-52],upper:[cx+s*46,cy-28],lower:[cx+s*26,cy+30],menu:[cx-s*34,cy+38],grip:[cx+s*50,cy+128]};
  const lit=k=>use[k]?'#ffd25e':'#3d4b53';
  box(x,cx-s*52-38,cy-152,76,62,24,lit('trigger'),'#8fa3ad');
  x.save();x.translate(cx,cy+105);x.rotate(s*-.16);box(x,-46,-50,92,190,44,'#2b363d','#8fa3ad');x.restore();
  box(x,P.grip[0]-16,P.grip[1]-44,32,88,15,lit('grip'),'#8fa3ad');
  x.beginPath();x.ellipse(cx,cy-20,98,96,0,0,7);x.fillStyle='#37444c';x.fill();x.strokeStyle='#aebfc7';x.lineWidth=4;x.stroke();
  circ(x,...P.stick,34,'#20282d');circ(x,...P.stick,21,lit('stick'));
  x.font="700 26px 'Barlow Condensed',Arial";x.textAlign='center';x.textBaseline='middle';
  for(const k of['upper','lower']){circ(x,...P[k],21,lit(k));x.fillStyle=use[k]?'#1b1206':'#c7d3d8';x.fillText(NAMES[hand][k],P[k][0],P[k][1]+1)}
  circ(x,...P.menu,11,lit('menu'));
  /* labels: the thumb buttons read toward the middle, everything else outward */
  const slot={trigger:[-s,62],stick:[-s,170],grip:[s,372],menu:[-s,278],upper:[s,128],lower:[s,252]};
  for(const k in slot){if(!use[k])continue;const[d,y]=slot[k],edge=cx+d*122,left=d<0;
   x.strokeStyle='#ffd25e';x.lineWidth=3;x.beginPath();x.moveTo(...P[k]);x.lineTo(edge-d*14,y);x.lineTo(edge,y);x.stroke();circ(x,...P[k],5,'#fff','#fff');
   x.textAlign=left?'right':'left';const tx=edge+d*8;x.font="600 24px 'Barlow Condensed',Arial";x.fillStyle='#f0c060';x.fillText(NAMES[hand][k],tx,y-22);
   x.font="700 33px 'Barlow Condensed',Arial";x.fillStyle='#fff';wrap(x,use[k],264).forEach((l,i)=>x.fillText(l,tx,y+8+i*32))}}
 let key='',title;
 function set(map){const k=JSON.stringify(map);if(k===key)return;key=k;
  const back=(q,w)=>{q.x.clearRect(0,0,w,460);box(q.x,0,0,w,460,30,'rgba(14,26,32,.93)')};
  const X=panel.x;X.clearRect(0,0,1600,PH);box(X,0,0,1600,PH,30,'rgba(14,26,32,.93)');X.save();X.translate(0,HD);one(X,420,'left',map.left||{});one(X,1180,'right',map.right||{});X.restore();
  if(HD){box(X,0,0,1600,HD-14,30,'#ffd25e');X.textBaseline='middle';X.textAlign='left';X.fillStyle='#1b1206';X.font="900 62px 'Barlow Condensed',Arial";X.fillText(map.title||'Controls',40,HD/2-4);const tw=X.measureText(map.title||'Controls').width;let z=46;do{X.font='700 '+z+"px 'Barlow Condensed',Arial";z-=2}while(X.measureText(map.tip||'').width>1600-tw-130&&z>24);X.textAlign='right';X.fillText(map.tip||'',1560,HD/2-2);if(map.title!==title){title=map.title;flash=4}}
  panel.t.needsUpdate=true;if(o.cards===false)return;
  back(cards.left,800);one(cards.left.x,400,'left',map.left||{});cards.left.t.needsUpdate=true;
  back(cards.right,800);one(cards.right.x,400,'right',map.right||{});cards.right.t.needsUpdate=true}
 const head=new T.Vector3(),fwd=new T.Vector3(),to=new T.Vector3(),inv=new T.Matrix4(),look=new T.Matrix4(),up=new T.Vector3(0,1,0),pp=new T.Vector3(),pq=new T.Quaternion(),ps=new T.Vector3(),ph=new T.Vector3(),pf=new T.Vector3(),tq=new T.Quaternion(),pi=new T.Matrix4(),ease=(a,b,k)=>a+(b-a)*Math.min(1,k);
 /* cam is the headset camera, hands a list of {hand:'left'|'right', obj:controller in the same parent} */
 function update(cam,hands){parent.updateWorldMatrix(true,false);inv.copy(parent.matrixWorld).invert();
  head.setFromMatrixPosition(cam.matrixWorld).applyMatrix4(inv);fwd.set(0,0,-1).transformDirection(cam.matrixWorld).transformDirection(inv);
  const now=performance.now()/1000,dt=Math.min(.1,Math.max(0,now-lastT));lastT=now;flash=Math.max(0,flash-dt);fl=ease(fl,flash>0?1:0,dt*5);
  /* the big panel: does the middle of your view land on it? */
  {const M=panel.mesh;M.updateWorldMatrix(true,false);M.matrixWorld.decompose(pp,pq,ps);ph.setFromMatrixPosition(cam.matrixWorld);pf.set(0,0,-1).transformDirection(cam.matrixWorld);pi.copy(M.matrixWorld).invert();
   const dist=ph.distanceTo(pp),wide=W*ps.x,zoom=Math.max(1,Math.min(2.6,.95*dist*.82/wide)),a=ph.clone().applyMatrix4(pi),b=pf.clone().transformDirection(pi),t=-a.z/b.z,k=gaze.g>.3?Math.max(1.1,zoom*.95):1.12;
   const on=M.visible&&a.z>0&&b.z<0&&Math.abs(a.x+b.x*t)<W/2*k&&Math.abs(a.y+b.y*t)<W*PH/3200*(k+.25);
   if(on){gaze.t+=dt;gaze.off=0}else if((gaze.off+=dt)>.3)gaze.t=0;
   gaze.g=ease(gaze.g,gaze.t>DWELL?1:0,dt*(gaze.t>DWELL?6:5));if(gaze.g<.004)gaze.g=0;zoomOn=gaze.g>0;M.renderOrder=gaze.g>.05?44:28;
   if(zoomOn){look.lookAt(ph,pp,up);tq.setFromRotationMatrix(look);pq.slerp(tq,gaze.g);pp.lerp(ph,.18*gaze.g);ps.multiplyScalar(1+(zoom-1)*gaze.g);near.compose(pp,pq,ps)}}
  if(o.cards===false)return;const seen={};for(const h of hands){const card=cards[h.hand];if(!card)continue;const p=new T.Vector3().setFromMatrixPosition(h.obj.matrixWorld).applyMatrix4(inv);to.copy(p).sub(head);const d=to.length(),a=to.normalize().angleTo(fwd);
   if(!(d>.12&&d<1.1&&a<(card.mesh.visible?.4:.28)))continue;seen[h.hand]=1;card.mesh.visible=true;card.mesh.position.copy(p);card.mesh.position.y+=.12;
   look.lookAt(head,card.mesh.position,up);card.mesh.quaternion.setFromRotationMatrix(look);card.mesh.renderOrder=45;
   const c=cg[h.hand];c.t+=dt;c.g=ease(c.g,c.t>.45?1:0,dt*7);card.m.opacity=REST+(1-REST)*c.g;card.mesh.scale.setScalar(1+.5*c.g);card.mesh.position.y+=.03*c.g}
  for(const k in cards)if(!seen[k]){cards[k].mesh.visible=false;cg[k].t=cg[k].g=0}}
 return{panel:panel.mesh,cards,set,update,canvas:panel.c,gaze}};
