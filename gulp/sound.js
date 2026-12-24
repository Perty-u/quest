// A little circus band and every silly noise, all made on the spot. No recordings.
let ac,out,mus,fx,noise;const mid=n=>440*Math.pow(2,(n-69)/12),R=(a,b)=>a+Math.random()*(b-a);
const NN={C:0,D:2,E:4,F:5,G:7,A:9,B:11},num=s=>{const m=/^([A-G])([#b]?)(\d)$/.exec(s);return NN[m[1]]+(m[2]==='#'?1:m[2]==='b'?-1:0)+(+m[3]+1)*12};
const CH={maj:[0,4,7],min:[0,3,7],7:[0,4,10]};const chord=s=>{const m=/^([A-G][#b]?)(m|7)?$/.exec(s),b=num(m[1]+'3');return{b,n:CH[m[2]==='m'?'min':m[2]||'maj'].map(i=>b+i)}};
const TUNES={
 dawn:{bpm:150,beats:3,lead:'flute',ch:'C G7 C C F C G7 C Am Em F C D7 G G7 C',mel:'E5.2 G5.2 E5.2|D5.4 B4.2|C5.2 E5.2 G5.2|A5.4 G5.2|F5.2 A5.2 F5.2|E5.4 C5.2|D5.2 E5.2 D5.2|C5.4 -.2|C5.2 E5.2 A5.2|G5.4 E5.2|A5.2 G5.2 F5.2|E5.4 G5.2|F#5.2 A5.2 C6.2|B5.4 G5.2|F5.2 D5.2 B4.2|C5.4 -.2'},
 noon:{bpm:172,beats:4,lead:'pipe',ch:'F F C7 F F D7 Gm C7 Bb F C7 F Bb F G7 C7',mel:'C5 D5 C5 A4 F4.2 A4.2|C5 D5 C5 A4 C5.4|Bb4 C5 Bb4 G4 E4.2 G4.2|A4 B4 C5 D5 C5.4|C5 D5 C5 A4 F4.2 A4.2|F#5 G5 F#5 D5 A4.2 D5.2|G5.2 F5 D5 Bb4.2 D5.2|C5 D5 E5 G5 F5.4|D5.2 F5.2 Bb5.2 A5 G5|A5.2 F5.2 C5.4|E5 F5 G5 A5 Bb5.2 G5.2|A5.2 F5.2 C5.4|D5.2 F5.2 Bb5.2 A5 G5|A5.2 F5.2 C5.4|B4 C5 D5 F5 E5.2 D5.2|C5 E5 G5 Bb5 F5.4'},
 dusk:{bpm:160,beats:3,lead:'pipe',ch:'Dm A7 Dm Gm Gm Dm A7 Dm F C Bb A7 Dm Gm A7 Dm',mel:'A4.2 D5.2 F5.2|E5.4 C#5.2|D5.2 F5.2 A5.2|Bb5.4 A5.2|G5.2 Bb5.2 G5.2|F5.4 D5.2|E5.2 F5.2 E5.2|D5.4 -.2|C5.2 F5.2 A5.2|G5.4 E5.2|F5.2 D5.2 F5.2|E5.4 A4.2|D5.2 E5.2 F5.2|G5.4 Bb5.2|A5.2 G5.2 E5.2|D5.4 -.2'},
 night:{bpm:126,beats:3,lead:'bell',ch:'G Em C D G Em Am D C G Am B7 Em C D G',mel:'D5.4 B4.2|G5.4 E5.2|E5.2 F#5.2 G5.2|A5.6|B5.4 A5.2|G5.4 B4.2|C5.2 E5.2 D5.2|D5.6|E5.4 G5.2|D5.4 B4.2|C5.2 D5.2 E5.2|F#5.4 D#5.2|G5.4 E5.2|C5.2 E5.2 G5.2|F#5.2 E5.2 A4.2|G4.6'}};
for(const t of Object.values(TUNES)){t.ch=t.ch.split(' ').map(chord);t.mel=t.mel.split('|').map(b=>{let p=0;return b.split(' ').map(q=>{const[n,l]=q.split('.'),o={at:p,len:+(l||1),n:n==='-'?0:num(n)};p+=o.len;return o})})}
let tune=TUNES.dawn,bar=0,next=0,timer=0,hype=0,cur=tune.ch[0],speed=1;
function tone(type,f,t,len,vol,to,o={}){const g=ac.createGain(),s=ac.createOscillator();s.type=type;s.frequency.setValueAtTime(f,t);if(o.to)s.frequency.exponentialRampToValueAtTime(o.to,t+(o.slide||len));if(o.vib){const v=ac.createOscillator(),d=ac.createGain();v.frequency.value=o.vibr||5.5;d.gain.value=f*o.vib;v.connect(d).connect(s.frequency);v.start(t);v.stop(t+len+.1)}
 g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(vol,t+(o.a||.008));if(o.hold)g.gain.setValueAtTime(vol,t+len*.7);g.gain.exponentialRampToValueAtTime(.0008,t+len);let n=s;if(o.lp){const l=ac.createBiquadFilter();l.type=o.ft||'lowpass';l.frequency.value=o.lp;l.Q.value=o.q||.7;s.connect(l);n=l}n.connect(g).connect(to);s.start(t);s.stop(t+len+.05);return s}
function hiss(t,len,vol,to,f,type='highpass',o={}){const s=ac.createBufferSource(),g=ac.createGain(),l=ac.createBiquadFilter();s.buffer=noise;l.type=type;l.frequency.setValueAtTime(f,t);if(o.to)l.frequency.exponentialRampToValueAtTime(o.to,t+len);l.Q.value=o.q||.8;g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.0008,t+len);s.connect(l).connect(g).connect(to);s.start(t,Math.random());s.stop(t+len+.02)}
function lead(k,n,t,len,v){const f=mid(n);if(k==='flute'){tone('sine',f,t,len*1.05,.13*v,mus,{a:.03,hold:1,vib:.006});tone('triangle',f*2,t,len*.9,.03*v,mus,{a:.03,vib:.006})}
 else if(k==='pipe'){tone('square',f,t,len*.95,.032*v,mus,{a:.012,hold:1,lp:2600,vib:.007});tone('sine',f*2,t,len*.95,.055*v,mus,{a:.012,hold:1,vib:.007});tone('sine',f*1.004,t,len*.95,.06*v,mus,{a:.012,hold:1})}
 else{tone('sine',f*2,t,1.5,.07*v,mus,{a:.003});tone('sine',f*5.4,t,.35,.018*v,mus,{a:.002});tone('triangle',f,t,.9,.045*v,mus,{a:.004})}}
function playBar(t){const T=tune,e=60/(T.bpm*speed)/2,c=cur=T.ch[bar%16],B=T.beats;let bs=c.b-12;if(bs>45)bs-=12;
 for(let b=0;b<B;b++){const x=t+b*2*e;if(b===0||(B===4&&b===2)){const f=mid(b&&B===4?bs+(bs+7>50?-5:7):bs);tone('triangle',f,x,e*1.7,.26,mus,{a:.012,hold:1});tone('sawtooth',f,x,e*1.2,.05,mus,{lp:300})}
  else for(const n of c.n)tone('square',mid(n+12),x,e*.85,.013,mus,{lp:1500});
  if(hype>0){if(b===0||(B===4&&b===2))tone('sine',120,x,.16,.28,mus,{to:45});else hiss(x,.09,.06,mus,2200,'bandpass')}
  if(hype>1){hiss(x+e,.035,.045,mus,7000);if(b===B-1&&bar%4===3)for(let i=0;i<4;i++)hiss(x+i*e/2,.06,.05+i*.015,mus,1900,'bandpass')}}
 if(hype>1&&bar%8===0)hiss(t,1.1,.06,mus,5200);
 for(const m of T.mel[bar%16])if(m.n){lead(T.lead,m.n,t+m.at*e,m.len*e,1);if(hype>1&&T.lead!=='bell')tone('sine',mid(m.n+12),t+m.at*e,.4,.03,mus,{a:.003})}
 bar++;return t+B*2*e}
const at=x=>{if(!ac.createStereoPanner||!x)return fx;const p=ac.createStereoPanner();p.pan.value=Math.max(-.8,Math.min(.8,x));p.connect(fx);return p};
let pullOsc=null;
export const Snd={
 start(){if(ac){if(ac.state!=='running')ac.resume();return}try{ac=new(window.AudioContext||window.webkitAudioContext)()}catch(e){return}out=ac.createDynamicsCompressor();out.threshold.value=-15;out.ratio.value=5;out.connect(ac.destination);mus=ac.createGain();mus.gain.value=.62;fx=ac.createGain();fx.gain.value=.9;mus.connect(out);fx.connect(out);
  noise=ac.createBuffer(1,ac.sampleRate*2,ac.sampleRate);const d=noise.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;next=ac.currentTime+.15;timer=setInterval(()=>{if(ac.state!=='running')return;if(next<ac.currentTime-.3)next=ac.currentTime+.05;while(next<ac.currentTime+.35)next=playBar(next)},90)},
 tune(n,s=1){tune=TUNES[n]||tune;bar=0;speed=s},hype(n){hype=n},speed(s){speed=s},duck(sec,v=.12){if(!ac)return;const g=mus.gain,t=ac.currentTime;g.cancelScheduledValues(t);g.setTargetAtTime(.62*v,t,.08);g.setTargetAtTime(.62,t+sec,.35)},
 // each snack in a row climbs the chord the band is playing, so good play sounds like a tune
 gulp(x=0,streak=0,big=1){if(!ac)return;const t=ac.currentTime,o=at(x);tone('sine',330/big,t,.09,.3,o,{to:140/big});tone('sine',150/big,t+.09,.13,.34,o,{to:420/big});const k=Math.min(streak,14),n=cur.n[k%3]+12*Math.min(2,Math.floor(k/3));tone('sine',mid(n+12),t+.05,.7,.13,o,{a:.003});tone('sine',mid(n+12)*3.98,t+.05,.16,.035,o,{a:.002});tone('triangle',mid(n),t+.05,.35,.06,o)},
 yum(x=0,big=1){if(!ac)return;const t=ac.currentTime+.16,f=210/big;tone('sawtooth',f,t,.38,.12,at(x),{to:f*1.3,lp:700,q:4,ft:'bandpass',a:.05,vib:.03})},
 full(x=0,big=1){if(!ac)return;const t=ac.currentTime,o=at(x);tone('triangle',160/big,t,.75,.2,o,{to:640/big,vib:.05,vibr:13});tone('sine',320/big,t,.75,.08,o,{to:1280/big,vib:.05,vibr:13})},
 // the star of the show
 burp(x=0,big=1,chain=0){if(!ac)return;const t=ac.currentTime,o=at(x),len=.38+big*.3,f=(118+chain*13)/Math.sqrt(big);const s=ac.createOscillator(),g=ac.createGain(),am=ac.createOscillator(),ag=ac.createGain(),f1=ac.createBiquadFilter(),f2=ac.createBiquadFilter(),m=ac.createGain();s.type='sawtooth';s.frequency.setValueAtTime(f*1.25,t);s.frequency.linearRampToValueAtTime(f*.95,t+len*.35);s.frequency.linearRampToValueAtTime(f*1.1,t+len*.6);s.frequency.exponentialRampToValueAtTime(f*.62,t+len);am.type='sawtooth';am.frequency.setValueAtTime(38,t);am.frequency.linearRampToValueAtTime(21,t+len);ag.gain.value=.55;
  f1.type='bandpass';f1.Q.value=3;f1.frequency.setValueAtTime(420,t);f1.frequency.linearRampToValueAtTime(760,t+len*.4);f1.frequency.linearRampToValueAtTime(330,t+len);f2.type='bandpass';f2.Q.value=5;f2.frequency.setValueAtTime(900,t);f2.frequency.linearRampToValueAtTime(1250,t+len*.4);f2.frequency.linearRampToValueAtTime(780,t+len);m.gain.value=.6;am.connect(ag).connect(m.gain);s.connect(m);m.connect(f1).connect(g);m.connect(f2).connect(g);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(1.15,t+.03);g.gain.setValueAtTime(1.05,t+len*.75);g.gain.exponentialRampToValueAtTime(.001,t+len+.06);g.connect(o);s.start(t);am.start(t);s.stop(t+len+.1);am.stop(t+len+.1);hiss(t,len,.05,o,500,'bandpass');tone('sine',70,t,.3,.35*Math.min(big,2),o,{to:36})},
 whizz(x=0){if(!ac)return;const t=ac.currentTime+.25,o=at(x);const s=tone('sawtooth',300,t,1.1,.055,o,{lp:1300,q:3,ft:'bandpass',vib:.12,vibr:27});s.frequency.linearRampToValueAtTime(760,t+.3);s.frequency.linearRampToValueAtTime(180,t+1.1)},
 fire(p=1){if(!ac)return;const t=ac.currentTime;tone('triangle',150+p*90,t,.22,.34,fx,{to:62,vib:.09,vibr:34});hiss(t,.2,.14*p,fx,700,'bandpass',{to:2400});this.pull(0)},
 toss(){if(!ac)return;hiss(ac.currentTime,.14,.09,fx,500,'bandpass',{to:1500})},
 pull(p){if(!ac)return;if(p>.02){if(!pullOsc){const s=ac.createOscillator(),g=ac.createGain(),l=ac.createBiquadFilter();s.type='sawtooth';l.type='bandpass';l.Q.value=7;g.gain.value=0;s.connect(l).connect(g).connect(fx);s.start();pullOsc={s,g,l,p:0}}const v=Math.abs(p-pullOsc.p);pullOsc.p=p;const t=ac.currentTime;pullOsc.s.frequency.setTargetAtTime(60+p*110,t,.03);pullOsc.l.frequency.setTargetAtTime(420+p*900,t,.03);pullOsc.g.gain.setTargetAtTime(Math.min(.11,v*4),t,.03)}else if(pullOsc){pullOsc.s.stop();pullOsc=null}},
 bonk(x=0){if(!ac)return;const t=ac.currentTime,o=at(x);tone('sine',620,t,.09,.24,o,{to:380});tone('square',1240,t,.03,.04,o)},
 splat(x=0){if(!ac)return;const t=ac.currentTime,o=at(x);hiss(t,.22,.34,o,900,'lowpass',{to:180});tone('sine',190,t,.13,.3,o,{to:60})},
 swat(x=0){if(!ac)return;const t=ac.currentTime,o=at(x);hiss(t,.05,.32,o,1700,'bandpass');tone('triangle',300,t,.14,.3,o,{to:900})},
 lob(x=0){if(!ac)return;const t=ac.currentTime,o=at(x);tone('sine',1150,t,1.1,.045,o,{to:480,vib:.02,a:.05})},
 coin(){if(!ac)return;const t=ac.currentTime;[0,.07,.14,.21].forEach((d,i)=>tone('sine',mid(cur.n[i%3]+24+(i>2?12:0)),t+d,.5,.1,fx,{a:.003}))},
 hoop(){if(!ac)return;const t=ac.currentTime;hiss(t,.4,.12,fx,900,'bandpass',{to:3800});tone('sine',mid(cur.n[0]+36),t,.6,.08,fx);tone('sine',mid(cur.n[1]+36),t+.06,.6,.08,fx)},
 uhoh(){if(!ac)return;const t=ac.currentTime;tone('square',mid(cur.b+7),t,.17,.06,fx,{lp:1100});tone('square',mid(cur.b+6),t+.18,.17,.06,fx,{lp:1100});tone('square',mid(cur.b),t+.36,.4,.06,fx,{lp:1100,vib:.03})},
 horn(){if(!ac)return;const t=ac.currentTime;for(const[f,d]of[[55,0],[82.5,.04],[110,.08],[164,.12]])tone('sawtooth',f,t+d,2.6,.12,fx,{a:.35,hold:1,lp:520,vib:.008});hiss(t,2.4,.09,fx,160,'lowpass')},
 roll(sec){if(!ac)return;const t=ac.currentTime;for(let d=0;d<sec;d+=.045)hiss(t+d,.05,.03+.09*d/sec,fx,1700,'bandpass');hiss(t+sec,1.3,.2,fx,4200);tone('sine',90,t+sec,.5,.5,fx,{to:35})},
 fanfare(){if(!ac)return;this.duck(2.4,.1);const t=ac.currentTime+.05;[[60,0,.16],[60,.17,.16],[60,.34,.16],[64,.51,.34],[60,.85,.16],[64,1.02,.16],[67,1.19,1.1]].forEach(([n,d,l])=>{for(const k of[0,4,7])tone('sawtooth',mid(n+k),t+d,l,.06,fx,{lp:2200,hold:1,a:.015})});hiss(t+1.19,1.4,.16,fx,4500)},
 click(){if(!ac)return;const t=ac.currentTime;tone('sine',760,t,.08,.14,fx,{to:1140})}
};
