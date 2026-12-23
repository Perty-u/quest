/* All sound is made here. No sea noise, on purpose */
import{prefs}from'./state.js';import{R,clamp}from'./util.js';
let AC=null,out=null,mus=null,busy=0,nT=0,step=0;
export function wake(){if(!AC){try{AC=new(window.AudioContext||window.webkitAudioContext)();const c=AC.createDynamicsCompressor();c.threshold.value=-14;out=AC.createGain();mus=AC.createGain();out.connect(c);mus.connect(c);c.connect(AC.destination);levels()}catch(e){return}}if(AC.state==='suspended')AC.resume()}
export function levels(){if(!AC)return;out.gain.value=prefs.sound?.9:0;mus.gain.value=prefs.music?.42:0}
let nb=null;const noiseB=()=>{if(!nb){nb=AC.createBuffer(1,AC.sampleRate,AC.sampleRate);const d=nb.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1}return nb};
function hiss(dur,f0,f1,vol,type='lowpass',at=0){if(!AC||!prefs.sound||busy>9)return;busy++;const t=AC.currentTime+at,s=AC.createBufferSource(),f=AC.createBiquadFilter(),g=AC.createGain();s.buffer=noiseB();s.loop=true;f.type=type;f.frequency.setValueAtTime(f0,t);f.frequency.exponentialRampToValueAtTime(Math.max(40,f1),t+dur);g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.001,t+dur);s.connect(f).connect(g).connect(out);s.start(t,Math.random()*.5);s.stop(t+dur);s.onended=()=>busy--}
function tone(f0,f1,dur,vol,type='sine',at=0,bus){if(!AC||(!bus&&(!prefs.sound||busy>12)))return;if(!bus)busy++;const t=AC.currentTime+at,o=AC.createOscillator(),g=AC.createGain();o.type=type;o.frequency.setValueAtTime(f0,t);if(f1!==f0)o.frequency.exponentialRampToValueAtTime(Math.max(20,f1),t+dur);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(vol,t+.008);g.gain.exponentialRampToValueAtTime(.0008,t+dur);o.connect(g).connect(bus||out);o.start(t);o.stop(t+dur+.02);if(!bus)o.onended=()=>busy--}
const gate={};const lim=(k,ms,f)=>{const n=performance.now();if(n-(gate[k]||0)<ms)return;gate[k]=n;if(AC)f()};
const bellTone=(f,v,d)=>{for(const[m,a,l]of[[.5,.5,1],[1,1,.9],[1.19,.6,.7],[1.5,.4,.55],[2,.5,.45],[2.74,.25,.3],[3.76,.14,.2]])tone(f*m,f*m*.998,d*l,v*a,'sine')};
export const sfx={
 gun:()=>lim('gun',70,()=>{hiss(.22,900,120,.34);tone(130,46,.2,.34)}),small:()=>lim('small',60,()=>{hiss(.07,2600,900,.10,'bandpass')}),foe:()=>lim('foe',90,()=>{hiss(.14,700,160,.13);tone(210,90,.1,.07,'triangle')}),
 mortar:()=>lim('mortar',120,()=>{tone(95,38,.3,.4);hiss(.2,420,90,.25)}),boom:(k=1)=>lim('boom',80,()=>{hiss(.55*k+.1,1200,60,.42*Math.min(1.3,k));tone(100,28,.5*k,.4)}),
 hit:()=>lim('hit',45,()=>{tone(320,150,.06,.10,'square');hiss(.05,1800,700,.08)}),hurt:()=>lim('hurt',120,()=>{hiss(.2,600,140,.42);tone(170,60,.24,.32,'sawtooth')}),
 coin:()=>lim('coin',45,()=>{const f=R(1250,1400);tone(f,f,.09,.10,'triangle');tone(f*1.5,f*1.5,.22,.10,'triangle',.06)}),pick:()=>{tone(520,520,.12,.14,'triangle');tone(780,780,.22,.14,'triangle',.08)},
 lev:()=>{[523,659,784,1047].forEach((f,i)=>tone(f,f,.35,.15,'triangle',i*.08))},fan:()=>{[392,523,659,784].forEach((f,i)=>{tone(f,f,.5,.14,'triangle',i*.11);tone(f/2,f/2,.5,.10,'sine',i*.11)})},
 click:()=>tone(700,520,.05,.10,'triangle'),no:()=>tone(200,150,.14,.14,'square'),boost:()=>{hiss(.55,500,2600,.22,'bandpass')},
 bell:(i=0)=>{bellTone([392,440,494,523,349,330,587][i]||392,.28,3.2)},zap:()=>lim('zap',90,()=>{hiss(.18,5200,900,.22,'highpass');tone(1400,180,.12,.07,'sawtooth')}),thunder:()=>lim('th',900,()=>{hiss(1.5,260,50,.2)}),
 whoosh:()=>lim('wh',150,()=>hiss(.3,900,2400,.12,'bandpass')),ice:()=>{[1800,2300,2900].forEach((f,i)=>tone(f,f*.98,.3,.06,'sine',i*.04))},roar:()=>lim('roar',400,()=>{tone(90,48,.9,.35,'sawtooth');hiss(.8,360,110,.28)}),warn:()=>lim('warn',250,()=>{tone(620,620,.09,.09,'square');tone(620,620,.09,.09,'square',.13)}),buy:()=>{sfx.coin();tone(300,420,.16,.16,'triangle',.08)}};
/* a small shanty in D minor, 6/8. It thins out when all is calm and drives in a fight */
const N=n=>146.83*Math.pow(2,n/12),CH=[[0,3,7],[0,3,7],[-2,2,5],[-2,2,5],[3,7,10],[-2,2,5],[-5,-1,2],[0,3,7]],MEL=[[12,null,14,15,null,14],[12,null,7,10,null,7],[10,null,12,14,null,12],[10,null,5,7,null,null],[15,null,17,19,null,17],[14,null,12,10,null,12],[11,null,12,14,11,7],[12,null,null,12,null,null]];
export function music(heat,boss,night){if(!AC||!prefs.music||AC.state!=='running')return;const now=AC.currentTime;if(nT<now-.3)nT=now+.05;const dt=boss?.155:heat>.3?.172:.2;
 while(nT<now+.25){const bar=(step/6|0)%8,b=step%6,ch=CH[bar],at=nT-now,form=(step/48|0)%4,o=night>.5?-12:0;const pl=(f,v,d,t)=>tone(f,f,d,v,t,Math.max(0,at),mus);
  if(b===0)pl(N(ch[0]-12),.20,dt*3.4,'triangle');if(b===3)pl(N(ch[2]-12),.13,dt*2.6,'triangle');if(b%3)pl(N(ch[b%3]),.06,dt*1.3,'triangle');
  if(form!==0||heat>.3){const m=MEL[bar][b];if(m!=null&&(form!==2||heat>.2)){pl(N(m+o),.085,dt*1.9,'square');pl(N(m+o)*1.004,.05,dt*1.9,'sawtooth')}}
  if((heat>.3||boss)&&b%3===0){tone(82,42,.13,boss?.5:.34,'sine',Math.max(0,at),mus)}if(boss&&b===5)pl(N(ch[0]+24),.03,.08,'square');step++;nT+=dt}}
