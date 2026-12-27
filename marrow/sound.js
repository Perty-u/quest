// Everything you hear. Each sound has a place in the room; headphones or the Quest's own speakers put it there.
import*as T from 'three';
export const SFX='w_look w_see w_behind w_closer w_here w_stay w_breath w_eyes w_run w_still w_quiet w_out d_out d_stay d_see sting0 sting1 sting2 widow croak crawler skitter roar roar2 stomp breath wheeze sniff weep giggle creak creak2 floor slam knock pound lock rattle crash glass scrape snuff flick toll hand step_grass step_wood step_stone heart crows thunder gate dirt riser musicbox waltz a_wind a_house a_cellar a_choir a_crowd a_fire'.split(' ');
const PERIOD={a_wind:16,a_house:18,a_cellar:17,a_choir:null,a_crowd:12,a_fire:6,waltz:12.48};
const f=new T.Vector3(),u=new T.Vector3(),p=new T.Vector3();
export class Sound{
 constructor(){this.b={};this.amb={};this.live=new Set();const A=window.AudioContext||window.webkitAudioContext;const c=this.c=new A();const out=this.out=c.createDynamicsCompressor();out.threshold.value=-9;out.ratio.value=14;out.attack.value=.002;out.release.value=.18;out.connect(c.destination);this.sfx=c.createGain();this.sfx.connect(out);this.air=c.createGain();this.air.connect(out);
  this.rev=c.createConvolver();this.wet=c.createGain();this.wet.gain.value=.28;this.rev.connect(this.wet);this.wet.connect(out);this.room('yard')}
 room(k){if(this.rk===k)return;this.rk=k;const[sec,lp,w]={yard:[.5,.25,.10],house:[.9,.35,.24],stone:[2.6,.5,.40],nave:[4.2,.55,.55]}[k],c=this.c,L=c.sampleRate*sec|0,b=c.createBuffer(2,L,c.sampleRate);for(let q=0;q<2;q++){const d=b.getChannelData(q);let y=0;for(let i=0;i<L;i++){y+=(Math.random()*2-1-y)*lp;d[i]=y*Math.exp(-i/L*6.5)}}this.rev.buffer=b;this.wet.gain.setTargetAtTime(w,c.currentTime,.3)}
 async load(tick){let n=0;await Promise.all(SFX.map(async k=>{try{const r=await fetch('snd/'+k+'.mp3');if(!r.ok)throw new Error(r.status);this.b[k]=await this.c.decodeAudioData(await r.arrayBuffer())}catch(e){console.warn('sound',k,e.message)}tick&&tick(++n/SFX.length)}))}
 wake(){if(this.c.state!=='running')return this.c.resume().catch(()=>{})}
 /* at: a point, or an object that moves (anything with .getWorldPosition), or nothing for inside your head */
 play(k,o={}){const b=this.b[k],c=this.c;if(!b)return{stop(){},vol(){},rate(){}};const s=c.createBufferSource(),g=c.createGain();s.buffer=b;s.playbackRate.value=o.rate||1;const t=c.currentTime+(o.wait||0);if(o.loop){s.loop=true;const P=PERIOD[k];if(P){s.loopStart=.05;s.loopEnd=.05+P}}
  const V=o.vol??1;if(o.fade){g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(V,t+o.fade)}else g.gain.value=V;s.connect(g);let pan=null;
  if(o.at){pan=c.createPanner();pan.panningModel='HRTF';pan.distanceModel='inverse';pan.refDistance=o.ref||1.6;pan.rolloffFactor=o.roll||1.1;pan.maxDistance=80;g.connect(pan);pan.connect(o.bus==='air'?this.air:this.sfx);const w=c.createGain();w.gain.value=o.wet??1;pan.connect(w);w.connect(this.rev)}else g.connect(o.bus==='air'?this.air:this.sfx);
  const h={s,g,pan,at:o.at,live:true,stop:(fd=.05)=>{if(!h.live)return;h.live=false;const n=c.currentTime;g.gain.cancelScheduledValues(n);g.gain.setTargetAtTime(0,n,fd/3);try{s.stop(n+fd*1.6)}catch(e){}},vol:(v,q=.1)=>g.gain.setTargetAtTime(v,c.currentTime,q),rate:(v,q=.1)=>s.playbackRate.setTargetAtTime(v,c.currentTime,q)};
  this.put(h);if(o.at&&o.at.getWorldPosition||o.loop)this.live.add(h);s.onended=()=>{h.live=false;this.live.delete(h);try{g.disconnect();pan&&pan.disconnect()}catch(e){}};if(o.from!==undefined)s.start(t,o.from,o.dur);else s.start(t);return h}
 put(h){if(!h.pan||!h.at)return;h.at.getWorldPosition?h.at.getWorldPosition(p):p.copy(h.at);const q=h.pan;if(q.positionX){q.positionX.value=p.x;q.positionY.value=p.y;q.positionZ.value=p.z}else q.setPosition(p.x,p.y,p.z)}
 ears(cam){const l=this.c.listener,m=cam.matrixWorld;p.setFromMatrixPosition(m);f.set(0,0,-1).transformDirection(m);u.set(0,1,0).transformDirection(m);if(l.positionX){l.positionX.value=p.x;l.positionY.value=p.y;l.positionZ.value=p.z;l.forwardX.value=f.x;l.forwardY.value=f.y;l.forwardZ.value=f.z;l.upX.value=u.x;l.upY.value=u.y;l.upZ.value=u.z}else{l.setPosition(p.x,p.y,p.z);l.setOrientation(f.x,f.y,f.z,u.x,u.y,u.z)}for(const h of this.live)this.put(h)}
 /* the air of a place: name -> loudness, everything else fades out */
 mood(m,t=1.2){for(const k in m)if(!this.amb[k]&&m[k]>0)this.amb[k]=this.play(k,{loop:true,vol:0,bus:'air'});for(const k in this.amb)this.amb[k].vol(m[k]||0,t)}
 step(kind,at,vol=.5){const i=Math.random()*4|0;this.play('step_'+kind,{at,vol,from:i*.5,dur:.47,rate:.9+Math.random()*.2,ref:1.2})}
 hush(){for(const h of[...this.live])if(!Object.values(this.amb).includes(h))h.stop(.1)}
}
