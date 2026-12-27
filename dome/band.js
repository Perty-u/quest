// The band: one clock for sound and picture, and six little tunes played live with Web Audio.
// Everything runs in 16th notes. The show repeats every 32 bars: 0-7 groove, 8-11 break, 12-15 build, 16-31 drop.
const _=null;
export const SEC=b=>{b=((b%32)+32)%32;return b<8?'groove':b<12?'break':b<16?'build':'drop'};
const m2f=m=>440*2**((m-69)/12);
/* k kick, x bigger shout for the monsters, s snare or clap, h closed hat, o open hat; ch four chords; ba bass, two bars; le lead, four bars. Numbers are semitones above the root. */
export const TUNES={
 vesper:{bpm:123,root:33,k:'x...x...x...x...',s:'....x.......x...',h:'..x...x...x...xx',o:'..x...x...x...x.',ch:[[0,3,7,12],[-4,0,3,8],[3,7,10,15],[-2,2,5,10]],bassAt:[0,-4,3,-2],
  bass:'off',ba:[_,_,0,0,_,0,0,_,_,_,0,0,_,0,0,_, _,_,0,0,_,0,0,_,_,_,0,0,_,0,12,_],
  lead:'saw',le:[24,_,_,31,_,_,27,_,24,_,_,31,_,_,36,_, 24,_,_,32,_,_,27,_,24,_,_,32,_,_,36,_, 27,_,_,34,_,_,31,_,27,_,_,34,_,_,39,_, 26,_,_,34,_,_,29,_,26,_,_,34,_,38,_,_],vox:'hoo',vs:[]},
 toad:{wild:1,bpm:140,root:29,half:1,k:'x.....x...x.....',s:'........x.......',h:'x.xxx.x.x.xxx.xx',o:'..............x.',ch:[[0,3,7,10],[0,3,7,10],[8,12,15,19],[7,11,14,17]],bassAt:[0,0,-4,-5],
  bass:'wob',ba:[0,_,_,_,_,_,3,_,0,_,_,_,_,_,-2,_, 0,_,_,_,_,_,5,_,6,_,5,_,3,_,0,_],
  lead:'reed',le:[_,_,12,_,_,15,_,_,17,_,18,17,15,_,12,_, _,_,12,_,_,15,_,_,12,_,10,_,7,_,_,_, _,_,12,_,_,15,_,_,17,_,18,17,15,_,19,_, 18,_,17,_,15,_,12,_,11,_,_,_,_,_,_,_],vox:'croak',vs:[4,30,36,62]},
 yeti:{wild:1,bpm:122,root:33,k:'x...x...x...x...',s:'....x.......x...',h:'x.x.x.x.x.x.x.xx',o:'..x...x...x...x.',ch:[[0,3,7,10],[-4,0,3,8],[3,7,10,15],[-2,2,5,10]],bassAt:[0,-4,3,-2],
  bass:'oct',ba:[0,_,_,0,_,_,12,_,0,_,_,0,_,12,_,10, 0,_,_,0,_,_,12,_,0,_,3,_,5,_,7,_],stab:'..x..x....x..x..',
  lead:'bell',le:[24,_,_,27,_,_,31,_,_,_,29,_,27,_,_,_, 24,_,_,27,_,_,32,_,_,_,31,_,27,_,_,_, 27,_,_,31,_,_,34,_,_,_,36,_,34,_,31,_, 29,_,_,26,_,_,29,_,_,_,31,_,_,_,_,_],vox:'hoo',vs:[8,40]},
 doodle:{bpm:124,root:31,swing:.14,k:'x...x...x...x...',s:'....x.......x..x',h:'x.xxx.xxx.xxx.xx',o:'..x...x...x...x.',ch:[[0,3,7,10],[5,9,12,15],[0,3,7,10],[5,9,12,17]],bassAt:[0,5,0,5],
  bass:'slap',ba:[0,_,_,12,_,0,_,10,_,_,0,_,7,_,10,_, 0,_,12,_,_,0,_,10,_,3,_,4,_,_,_,_],stab:'x..x..x.....x.x.',
  lead:'clav',le:[12,_,15,_,17,_,_,18,17,_,15,_,12,_,_,_, _,_,17,_,_,21,_,_,24,_,21,_,17,_,_,_, 12,_,15,_,17,_,_,18,17,_,15,_,12,_,10,_, _,_,17,_,_,16,_,_,15,_,14,_,12,_,_,_],vox:'woof',vs:[12,14,44,60,62]},
 hex:{bpm:132,root:28,k:'x...x...x...x...',s:'....x.......x...',h:'xxx.xxx.xxx.xxxx',o:'..x...x...x...x.',c:'x..x..x...x.x...',ch:[[0,7,12],[0,7,12],[1,8,13],[-2,5,10]],bassAt:[0,0,1,-2],
  bass:'acid',ba:[0,0,12,0,_,0,3,0,0,12,0,_,1,0,10,12, 0,0,12,0,_,0,3,0,15,12,0,_,1,0,-2,0],
  lead:'saw',le:[24,_,_,24,_,_,25,_,24,_,_,_,19,_,_,_, 24,_,_,24,_,_,27,_,25,_,_,_,24,_,_,_, 25,_,_,25,_,_,29,_,25,_,_,_,20,_,_,_, 22,_,_,22,_,_,25,_,22,_,19,_,17,_,_,_],vox:'beep',vs:[6,7,38,39,41]},
 walrus:{wild:1,bpm:134,root:26,k:'x...x...x...x...',s:'....x.......x...',h:'..x...x...x...x.',o:'..x...x...x...x.',ch:[[0,3,7,12],[-2,2,5,10],[-4,0,3,8],[-5,-1,2,7]],bassAt:[0,-2,-4,-5],
  bass:'off',ba:[_,_,0,0,_,_,0,0,_,_,0,0,_,_,0,12, _,_,0,0,_,_,0,0,_,_,0,0,_,_,12,0],
  lead:'box',le:[24,_,24,26,27,_,24,_,31,_,_,29,27,_,26,_, 26,_,26,27,29,_,26,_,22,_,_,24,26,_,_,_, 27,_,27,29,31,_,27,_,32,_,_,31,29,_,27,_, 26,_,29,_,26,_,23,_,24,_,_,_,_,_,_,_],vox:'honk',vs:[0,3,32,35]},
 gnome:{bpm:145,half:1,wild:1,root:28,k:'x.....x.........',s:'........x.......',h:'x...x...x...x.xx',o:'..............x.',ch:[[0,3,7,12],[1,5,8,13],[0,3,7,12],[-2,1,5,10]],bassAt:[0,1,0,-2],
  bass:'rid',ba:[0,_,0,_,0,_,_,_,_,0,_,0,_,3,_,_, 0,_,0,_,0,_,_,_,6,_,_,5,_,_,3,_],
  lead:'bell',le:[24,_,_,_,25,_,_,_,24,_,_,_,30,_,_,_, 27,_,_,_,_,_,_,_,25,_,_,_,_,_,_,_, 24,_,_,_,25,_,_,_,24,_,_,_,31,_,_,_, 30,_,_,_,_,_,_,_,_,_,_,_,_,_,_,_],vox:'roar',vs:[8,40]},
};
export class Band{
 constructor(){this.ctx=null;this.id='toad';this.s=TUNES.toad;this.step=-1;this.bar=0;this.next=0;this.q=[];this.cur={t:0,step:0,bar:0,n:0,d:60/140/4};this.n=0;this.play=true;this.live=false;this.jumpTo=null;this.hit=_=>{};this.vox=0;this.kick=0;this.over=0}
 raw(){const run=this.ctx&&this.ctx.state==='running';if(run!==this.live){/* the sound card's clock and the page's clock differ: slide the queue across so the show never skips */
   const a=this.live?this.ctx.currentTime:performance.now()/1000,b=run?this.ctx.currentTime:performance.now()/1000,d=b-a;this.live=run;this.next+=d;this.cur.t+=d;for(const e of this.q)e.t+=d}
  return run?this.ctx.currentTime:performance.now()/1000}
 start(ctx){this.ctx=ctx;const c=ctx,R=c.sampleRate;
  this.out=c.createDynamicsCompressor();this.out.threshold.value=-14;this.out.ratio.value=5;this.out.attack.value=.004;this.out.release.value=.16;this.vol=c.createGain();this.vol.gain.value=this.play?.85:0;const pre=c.createGain(),sh=c.createWaveShaper(),cv=new Float32Array(1025);for(let i=0;i<1025;i++)cv[i]=Math.tanh((i/512-1)*2.3)*.92;sh.curve=cv;pre.gain.value=.38;this.out.connect(pre).connect(sh).connect(this.vol).connect(c.destination);
  this.bus();
  /* a very big round room */const len=R*3.2|0,ir=c.createBuffer(2,len,R);for(let ch=0;ch<2;ch++){const d=ir.getChannelData(ch);let lp=0;for(let i=0;i<len;i++){const t=i/len,a=.75-.6*t;lp+=((Math.random()*2-1)-lp)*Math.max(.06,a);d[i]=lp*(1-t)**2.6*(i<R*.02?0:1)}}
  this.rev=c.createConvolver();this.rev.buffer=ir;const rg=c.createGain();rg.gain.value=.55;this.rev.connect(rg).connect(this.duck);this.rg=rg;
  this.del=c.createDelay(1.5);const fb=c.createGain(),df=c.createBiquadFilter();fb.gain.value=.38;df.type='bandpass';df.frequency.value=1500;df.Q.value=.4;this.del.connect(df).connect(fb).connect(this.del);const dg=c.createGain();dg.gain.value=.4;df.connect(dg).connect(this.duck);dg.connect(this.rev);this.dg=dg;
  const mk=(sec,f)=>{const n=R*sec|0,b=c.createBuffer(1,n,R),d=b.getChannelData(0);let st={};for(let i=0;i<n;i++)d[i]=f(i/R,i,st);return b},N=()=>Math.random()*2-1,hp=(st,x,a)=>{st.l=(st.l||0)+(x-(st.l||0))*a;return x-st.l};
  this.B={k:mk(.42,(t,i,s)=>{s.p=(s.p||0)+(46+170*Math.exp(-t*34)+60*Math.exp(-t*9))/R*6.283;return Math.tanh(Math.sin(s.p)*1.9*Math.exp(-t*7.2))*(t<.4?1:(.42-t)*50)+N()*.25*Math.exp(-t*400)}),
   s:mk(.36,(t,i,s)=>(hp(s,N(),.25)*(Math.exp(-t*13))*.75+Math.sin(6.283*(185*t+3*(1-Math.exp(-t*30))))*.6*Math.exp(-t*22))),
   c:mk(.34,(t,i,s)=>{const e=t<.012?Math.exp(-t*200):t<.024?Math.exp(-(t-.012)*200):Math.exp(-(t-.024)*16);s.b=(s.b||0)+(hp(s,N(),.2)-(s.b||0))*.5;return s.b*e*1.3}),
   h:mk(.07,(t,i,s)=>hp(s,N(),.75)*Math.exp(-t*75)),o:mk(.3,(t,i,s)=>hp(s,N(),.7)*Math.exp(-t*13)*.8),
   x:mk(2.6,(t,i,s)=>hp(s,N(),.45)*(Math.exp(-t*1.9)*.7+.3*Math.exp(-t*9))),b:mk(.25,t=>(Math.sign(Math.sin(t*6.283*560))+Math.sign(Math.sin(t*6.283*845)))*.35*Math.exp(-t*17)),
   n:mk(2,()=>N()),
   /* the screen going */g:(()=>{const P=Array.from({length:70},()=>[Math.random()**1.6*1.3,1800+Math.random()*7500,9+Math.random()*30,Math.random()*.16]);return mk(2.4,(t,i,s)=>{let v=hp(s,N(),.5)*(.9*Math.exp(-t*11)+.12*Math.exp(-t*2.4));for(const[a,f,d,g]of P){const u=t-a;if(u>0&&u*d<7)v+=Math.sin(u*f*6.283)*Math.exp(-u*d)*g}return v})})(),
   /* a fist on it */p:mk(.6,(t,i,s)=>{s.p=(s.p||0)+(38+95*Math.exp(-t*22))/R*6.283;return Math.tanh(Math.sin(s.p)*2.2*Math.exp(-t*7))*.9+hp(s,N(),.4)*Math.exp(-t*30)*.35+Math.sin(t*6.283*3150)*Math.exp(-t*24)*.10}),
   /* eighteen thousand people */w:mk(4.5,(t,i,s)=>{s.a=(s.a||0)+(N()-(s.a||0))*.32;s.b=(s.b||0)+(s.a-(s.b||0))*.06;const v=Math.sin(t*6.283*(820+90*Math.sin(t*2.1)))*.05+Math.sin(t*6.283*(1130+70*Math.sin(t*1.7+1)))*.035;return((s.a-s.b)*.85+v*(.5+.5*Math.sin(t*23)))*Math.min(1,t*5)*(1-t/4.5)**1.4})}}
 /* fresh wires: whatever was still ringing or booked ahead falls silent at once */
 bus(){const c=this.ctx;if(this.duck){this.duck.disconnect();this.dry.disconnect();this.rg.disconnect();this.dg.disconnect()}this.duck=c.createGain();this.duck.connect(this.out);this.dry=c.createGain();this.dry.connect(this.out);if(this.rg){this.rg.connect(this.duck);this.dg.connect(this.duck);this.dg.connect(this.rev)}}
 /* ---- winding: the tune stops, a tape whirr takes over, and the place in the show (in bars, 0 to 32) is moved from outside ---- */
 wind(){if(this.sk)return this.pos;this.raw();this.sk=true;this.q=[];this.jumpTo=null;this.pos=((this.cur.bar%32)+32)%32+this.cur.step/16;if(this.live&&this.play){this.bus();const c=this.ctx,o=c.createOscillator(),o2=c.createOscillator(),l=c.createOscillator(),lg=c.createGain(),n=c.createBufferSource(),b=c.createBiquadFilter(),g=c.createGain(),ng=c.createGain(),t=c.currentTime;o.type='sawtooth';o2.type='square';l.type='square';l.frequency.value=13;lg.gain.value=.35;n.buffer=this.B.n;n.loop=true;ng.gain.value=.5;b.type='bandpass';b.Q.value=2.2;b.frequency.value=900;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.11,t+.06);const m=c.createGain();m.gain.value=.65;l.connect(lg).connect(m.gain);o.connect(m);o2.connect(m);n.connect(ng).connect(m);m.connect(b).connect(g).connect(this.dry);for(const x of[o,o2,l,n])x.start(t);this.wh={o,o2,l,n,b,g}}return this.pos}
 whirr(v){const w=this.wh;if(!w)return;const t=this.ctx.currentTime,k=Math.min(1,Math.abs(v)/14),f=v>0?170+420*k:430-240*k;w.o.frequency.setTargetAtTime(f,t,.05);w.o2.frequency.setTargetAtTime(f*1.51,t,.05);w.b.frequency.setTargetAtTime(f*3.4,t,.05);w.l.frequency.setTargetAtTime(9+12*k,t,.05)}
 unwind(){if(!this.sk)return;this.sk=false;const p=((this.pos%32)+32)%32,q=Math.floor(p*4+1e-4)/4,now=this.raw();if(this.wh){const w=this.wh,t=this.ctx.currentTime;w.g.gain.cancelScheduledValues(t);w.g.gain.setTargetAtTime(0,t,.03);for(const x of[w.o,w.o2,w.l,w.n])x.stop(t+.25);this.wh=null}
  this.bar=Math.floor(q);this.step=Math.round((q%1)*16)-1;this.short=false;this.next=now+.07;this.n=Math.ceil(this.n/16)*16+this.step+1;this.cur={t:now,step:Math.max(0,this.step),bar:this.bar,n:this.n-1,d:60/this.s.bpm/4}}
 buf(b,t,g,rate=1,to=this.dry,wet=0){const c=this.ctx,s=c.createBufferSource(),a=c.createGain();s.buffer=b;s.playbackRate.value=rate;a.gain.value=g;s.connect(a).connect(to);if(wet){const w=c.createGain();w.gain.value=wet;a.connect(w).connect(this.rev)}s.start(t);return s}
 /* one synth voice: list of oscillators [type, detune cents, level], a filter that falls from f0 to f1, and a volume shape */
 osc(freq,t,dur,g,o){const c=this.ctx,a=c.createGain(),f=c.createBiquadFilter();f.type=o.ft||'lowpass';f.Q.value=o.q||1;f.frequency.setValueAtTime(o.f0,t);f.frequency.exponentialRampToValueAtTime(Math.max(40,o.f1||o.f0),t+(o.fd||dur));
  a.gain.setValueAtTime(0,t);a.gain.linearRampToValueAtTime(g,t+(o.a||.004));a.gain.setTargetAtTime(g*(o.sus??1),t+(o.a||.004),o.d||.1);a.gain.setTargetAtTime(0,t+dur,o.r||.03);const end=t+dur+(o.r||.03)*7;
  for(const[ty,cents,lv,mul]of o.o){const s=c.createOscillator(),l=c.createGain();s.type=ty;s.frequency.value=freq*(mul||1);if(o.slide)s.frequency.exponentialRampToValueAtTime(freq*(mul||1)*o.slide,t+dur);s.detune.value=cents;l.gain.value=lv;s.connect(l).connect(f);s.start(t);s.stop(end)}
  f.connect(a);a.connect(o.to||this.duck);if(o.rev){const w=c.createGain();w.gain.value=o.rev;a.connect(w).connect(this.rev)}if(o.del){const w=c.createGain();w.gain.value=o.del;a.connect(w).connect(this.del)}return{a,f}}
 roar(t,L=1.5,g=.5){const c=this.ctx,out=c.createGain(),sh=c.createWaveShaper(),cv=new Float32Array(257);for(let i=0;i<257;i++)cv[i]=Math.tanh((i/128-1)*4);sh.curve=cv;out.gain.setValueAtTime(0,t);out.gain.linearRampToValueAtTime(g,t+.07);out.gain.setValueAtTime(g,t+L*.6);out.gain.linearRampToValueAtTime(0,t+L);const mix=c.createGain();mix.gain.value=.8;
  for(const[f,v]of[[74,.6],[112,.4],[55,.5]]){const o=c.createOscillator(),q=c.createGain(),l=c.createOscillator(),lg=c.createGain();o.type='sawtooth';o.frequency.setValueAtTime(f*.8,t);o.frequency.linearRampToValueAtTime(f*1.5,t+L*.25);o.frequency.exponentialRampToValueAtTime(f*.6,t+L);l.frequency.value=23+f*.1;lg.gain.value=f*.22;l.connect(lg).connect(o.frequency);q.gain.value=v;o.connect(q).connect(mix);o.start(t);o.stop(t+L+.1);l.start(t);l.stop(t+L+.1)}
  const n=c.createBufferSource(),ng=c.createGain();n.buffer=this.B.n;n.loop=true;ng.gain.value=.55;n.connect(ng).connect(mix);n.start(t);n.stop(t+L+.1);mix.connect(sh);for(const[f,q,v]of[[480,2.5,1],[1150,4,.7],[2500,4,.35]]){const b=c.createBiquadFilter(),z=c.createGain();b.type='bandpass';b.frequency.setValueAtTime(f*.7,t);b.frequency.linearRampToValueAtTime(f*1.15,t+L*.3);b.frequency.linearRampToValueAtTime(f*.6,t+L);b.Q.value=q;z.gain.value=v;sh.connect(b).connect(z).connect(out)}out.connect(this.dry);const w=c.createGain();w.gain.value=.6;out.connect(w).connect(this.rev)}
 voice(kind,t,d){if(kind==='roar')return this.roar(t,.7,.3);/* each giant's own shout, sung through two formants */const c=this.ctx,P={croak:[[92,72,.13],[78,120,.2]],hoo:[[330,392,.42]],woof:[[190,120,.14]],beep:[[880,880,.06],[1320,660,.09]],honk:[[175,140,.24],[150,118,.2]],yodel:[[392,392,.16],[587,587,.2]]}[kind],F={croak:[420,980],hoo:[330,760],woof:[560,1150],beep:[1200,2600],honk:[620,1250],yodel:[700,1500]}[kind];let at=t;
  for(const[f0,f1,l]of P){const o=c.createOscillator(),g=c.createGain();o.type=kind==='beep'?'square':'sawtooth';o.frequency.setValueAtTime(f0,at);o.frequency.exponentialRampToValueAtTime(f1,at+l);if(kind==='croak'){const v=c.createOscillator(),vg=c.createGain();v.type='square';v.frequency.value=34;vg.gain.value=.5;v.connect(vg).connect(g.gain);v.start(at);v.stop(at+l+.05)}
   g.gain.setValueAtTime(0,at);g.gain.linearRampToValueAtTime(kind==='hoo'?.3:.5,at+.02);g.gain.setTargetAtTime(0,at+l*.7,.03);for(const[i,fr]of F.entries()){const b=c.createBiquadFilter(),v=c.createGain();b.type='bandpass';b.frequency.setValueAtTime(fr*(kind==='woof'?.6:.85),at);b.frequency.linearRampToValueAtTime(fr,at+l*.4);b.Q.value=5;v.gain.value=i?.55:1.1;o.connect(b).connect(v).connect(g)}
   g.connect(this.dry);const w=c.createGain();w.gain.value=.5;g.connect(w).connect(this.rev);const w2=c.createGain();w2.gain.value=.3;g.connect(w2).connect(this.del);o.start(at);o.stop(at+l+.25);at+=l+.03}}
 sound(e){const S=this.s,t=e.t,d=e.d,i=e.step,b=((e.bar%32)+32)%32,sec=SEC(b),on=p=>p&&p[i]==='x',ch=S.ch[b%4],R=S.root,B=this.B,last=b===15&&i>=12;
  const full=sec==='drop'||sec==='groove'&&b>=2,lead=sec==='drop'||sec==='break'||b>=4&&sec==='groove';
  if(sec==='build'&&(b===13&&i%4===0||b===14&&i%2===0))this.buf(B.p,t,.75,.92+.1*(i/16),this.dry,.7);
  if(b===16&&i===0){this.buf(B.g,t,.75,1,this.dry,.5);if(S.wild)this.roar(t+.05,2.2,.5)}if(b===24&&i===0&&S.wild)this.roar(t,1.6,.42);if(b===15&&i===0)this.buf(B.g,t,.10,1.5,this.dry,.8);
  if(i===0&&(b===16||b===24||b===0)){this.buf(B.x,t,b===16?.5:.3,1,this.dry,.4);if(b===16){this.buf(B.w,t,.7,1,this.dry,.5);this.osc(m2f(R-5),t,.9,.8,{o:[['sine',0,1]],f0:300,f1:60,to:this.dry,slide:.6,r:.3})}}
  if(i===0&&b===8)this.buf(B.w,t,.35,.85,this.dry,.5);
  const kick=sec==='build'?(b<14?i%4===0:b===14?i%2===0:false):sec==='break'?false:on(S.k);
  if(kick){this.buf(B.k,t,sec==='build'?.7:.95);const g=this.duck.gain;g.cancelScheduledValues(t);g.setValueAtTime(.28,t);g.linearRampToValueAtTime(1,t+Math.min(.3,d*3.4))}
  if(sec!=='break'&&sec!=='build'&&on(S.s)&&(full||b>=1))this.buf(S.half?B.s:B.c,t,.62,S.half?.85:1,this.dry,.22);
  if(full){if(on(S.h))this.buf(B.h,t,.24+(i%4===2?.1:0));if(on(S.o))this.buf(B.o,t,.2);if(on(S.c))this.buf(B.b,t,.2,1,this.dry,.15)}
  if(sec==='build'){const den=b<13?4:b<14?2:1;if(!last&&i%den===0)this.buf(B.s,t,.16+.3*((b-12)*16+i)/64,.9+.7*((b-12)*16+i)/64,this.dry,.2);
   if(i===0&&b===12){/* riser */const c=this.ctx,L=d*60,s=c.createBufferSource(),f=c.createBiquadFilter(),g=c.createGain();s.buffer=B.n;s.loop=true;f.type='bandpass';f.Q.value=1.4;f.frequency.setValueAtTime(300,t);f.frequency.exponentialRampToValueAtTime(7000,t+L);g.gain.setValueAtTime(.02,t);g.gain.linearRampToValueAtTime(.3,t+L);g.gain.linearRampToValueAtTime(0,t+L+.03);s.connect(f).connect(g).connect(this.dry);s.start(t);s.stop(t+L+.1)}
   if(i===0&&b===14&&this.short){this.osc(200,t,d*28,.16,{o:[['sawtooth',0,1],['sawtooth',9,1]],f0:500,f1:6000,slide:4,rev:.5,to:this.dry})}}
  /* bass */const bn=S.ba[(b%2)*16+i];if(bn!==_&&bn!==undefined&&(sec==='drop'||sec==='groove')){const f=m2f(R+bn+(bn===0||S.bass!=='wob'?S.bassAt[b%4]:0)),D={
    wob:()=>{const v=this.osc(f,t,d*(sec==='drop'?5.5:4),.23,{o:[['sawtooth',-8,.5],['sawtooth',8,.5],['square',0,.4,.5],['sine',0,.9]],f0:260,f1:260,q:7,r:.03});const l=this.ctx.createOscillator(),g=this.ctx.createGain();l.frequency.value=[2,3,1.5,4,6,2,3,1][(b*3+(i>>1))%8]/(d*4);g.gain.value=sec==='drop'?900:300;v.f.frequency.cancelScheduledValues(t);v.f.frequency.setValueAtTime(sec==='drop'?1000:420,t);l.connect(g).connect(v.f.frequency);l.start(t);l.stop(t+d*7)},
    oct:()=>this.osc(f,t,d*1.6,.3,{o:[['sawtooth',0,.6],['square',5,.4]],f0:900,f1:180,q:2,fd:.18,sus:.6}),
    slap:()=>this.osc(f,t,d*1.2,.35,{o:[['sawtooth',0,.6],['square',0,.5]],f0:2600,f1:200,q:5,fd:.12,sus:.5}),
    acid:()=>this.osc(f*2,t,d*.8,.26,{o:[['sawtooth',0,1]],f0:500+2600*(.5+.5*Math.sin((b*16+i)*.049)),f1:190,q:13,fd:.13,sus:.7,del:.1}),
    off:()=>this.osc(f,t,d*.9,.27,{o:[['sawtooth',-6,.6],['sawtooth',6,.6],['sine',0,.6]],f0:700,f1:220,q:2,fd:.12}),
    rid:()=>{for(const[dt,l]of bn===0?[[0,1.3]]:[[0,2.4]]){const v=this.osc(f*2,t+dt,d*l,.34,{o:[['sawtooth',-14,.6],['sawtooth',14,.6],['square',0,.5,.5],['sine',0,.8,.5]],f0:sec==='drop'?2600:900,f1:240,q:6,fd:d*l,r:.02})}},
    psy:()=>this.osc(f,t,d*.62,.3,{o:[['sawtooth',0,.9],['sine',0,.5]],f0:1500,f1:120,q:4,fd:.09})};D[S.bass]()}
  /* chords: stabs in the groove and drop, long pads in the break and build */
  if(i===0&&(sec==='break'||sec==='build'||S.lead==='box'&&sec==='drop'||b<2)&&!(b===15))for(const n of ch)this.osc(m2f(R+24+n),t,d*15,sec==='break'?.095:.06,{o:[['sawtooth',-9,1],['sawtooth',9,1]],f0:sec==='build'?500+900*(b-12):600,f1:sec==='build'?1400+1200*(b-12):900,a:.25,r:.25,rev:.5});
  if(S.stab&&S.stab[i]==='x'&&(sec==='drop'||sec==='groove'&&b>=2))for(const n of ch)this.osc(m2f(R+24+n),t,d*.9,.075,{o:S.lead==='bell'?[['triangle',0,1],['square',3,.25],['triangle',0,.5,2]]:[['square',0,.6],['sawtooth',7,.6]],f0:sec==='drop'?3600:1500,f1:500,q:2,fd:.16,r:.05,rev:.25});
  /* tune */const ln=S.le[(b%4)*16+i];if(lead&&ln!==_&&ln!==undefined){const f=m2f(R+24+ln-(S.root<30&&ln<24?0:ln>=24?12:0)),q=(sec==='break'?1.7:sec==='groove'?.95:1.45),L={
    reed:()=>this.osc(f,t,d*1.7,.15*q,{o:[['square',0,.6],['sawtooth',10,.6]],f0:1700,f1:900,q:3,rev:.3,del:.3}),
    bell:()=>this.osc(f*2,t,d*2,.17*q,{o:[['sine',0,1],['sine',0,.35,3.01],['triangle',0,.4]],f0:6000,sus:.25,d:.2,r:.18,rev:.5,del:.35}),
    clav:()=>this.osc(f,t,d*1.1,.19*q,{o:[['square',0,.8],['sawtooth',0,.4,2]],f0:900+1500*(.5+.5*Math.sin(i*1.3)),f1:700,q:7,rev:.2,del:.25}),
    saw:()=>this.osc(f,t,d*2.2,.12*q,{o:[['sawtooth',-14,1],['sawtooth',0,1],['sawtooth',14,1]],f0:4200,f1:1300,q:1.5,rev:.4,del:.35}),
    box:()=>this.osc(f*2,t,d*1.8,.095*q,{o:[['sawtooth',-11,1],['sawtooth',11,1],['square',0,.5,.5]],f0:3400,f1:2200,a:.015,r:.05,rev:.4,del:.25}),
    squel:()=>this.osc(f*2,t,d*1.3,.12*q,{o:[['square',0,.7],['sawtooth',6,.7]],f0:500,f1:3400,q:9,fd:d,rev:.3,del:.4})};L[S.lead]()}
  if(e.vox)this.voice(S.vox,t,d)}
 schedule(){const now=this.raw(),S=this.s;if(this.sk){const p=((this.pos%32)+32)%32,b=Math.floor(p);return{beat:0,b4:(p-b)*4,bar:b,sec:SEC(b),k:p,bpm:S.bpm}}if(this.next<now-1)this.next=now+.02;
  while(this.next<now+(this.live?.16:.03)){this.step++;if(this.step>15){this.step=0;this.bar++;if(this.jumpTo!==null){this.bar=this.jumpTo;this.short=this.jumpTo===14;this.jumpTo=null}else this.short=false}
   const d=60/S.bpm/4,b=((this.bar%32)+32)%32,sec=SEC(b),e={t:this.next+(S.swing&&this.step%2?d*S.swing:0),step:this.step,bar:this.bar,n:this.n++,d};const vs=(b%4)*16+this.step;
   e.kick=sec==='build'?(b<14?this.step%4===0:b===14&&this.step%2===0):sec==='break'?false:S.k[this.step]==='x';e.vox=sec==='drop'&&S.vs.includes(vs);
   if(this.live&&this.play)try{this.sound(e)}catch(x){console.warn(x)}this.q.push(e);this.next+=d}
  /* what is being heard right now */const lag=this.live?Math.min(.12,this.ctx.outputLatency||this.ctx.baseLatency||0):0,t=now-lag;while(this.q.length&&this.q[0].t<=t){this.cur=this.q.shift();if(this.cur.kick)this.kick=1;if(this.cur.vox)this.vox=1;this.hit(this.cur)}
  const c=this.cur,f=Math.max(0,Math.min(1,(t-c.t)/c.d));return{beat:(c.n+f)/4,b4:(c.step+f)/4,bar:((c.bar%32)+32)%32,sec:SEC(c.bar),k:(((c.bar%32)+32)%32+(c.step+f)/16),bpm:S.bpm}}
 /* new tune, from the top */
 tune(id,bar=0){this.unwind();this.id=id;this.s=TUNES[id];this.step=-1;this.bar=bar;this.jumpTo=null;const now=this.raw();this.q=[];this.next=now+.08;this.n=Math.ceil(this.n/16)*16;if(this.del)this.del.delayTime.setTargetAtTime(60/this.s.bpm*.75,now,.05)}
 drop(){const b=((this.bar%32)+32)%32;if(this.jumpTo===null&&(b<13||b>15))this.jumpTo=14}
 sing(v){this.play=v;if(this.vol)this.vol.gain.setTargetAtTime(v?.85:0,this.ctx.currentTime,.05)}
 /* the rude noises */
 fx(k){if(!this.live||!this.play||this.sk)return;const c=this.ctx,t=c.currentTime+.01,D=this.dry,B=this.B,nz=(dur,f0,f1,q,g,ty='bandpass',a=.02,rate=1)=>{const s=c.createBufferSource(),f=c.createBiquadFilter(),v=c.createGain();s.buffer=B.n;s.loop=true;s.playbackRate.value=rate;f.type=ty;f.Q.value=q;f.frequency.setValueAtTime(f0,t);f.frequency.exponentialRampToValueAtTime(f1,t+dur);v.gain.setValueAtTime(0,t);v.gain.linearRampToValueAtTime(g,t+a);v.gain.setTargetAtTime(0,t+dur*.6,dur*.15);s.connect(f).connect(v).connect(D);const w=c.createGain();w.gain.value=.35;v.connect(w).connect(this.rev);s.start(t,Math.random());s.stop(t+dur*1.6);return v},lfo=(p,f,d,L)=>{const l=c.createOscillator(),g=c.createGain();l.type='triangle';l.frequency.value=f;g.gain.value=d;l.connect(g).connect(p);l.start(t);l.stop(t+L)};
  if(k==='splat'){nz(.35,1900,240,1.2,1.1,'lowpass',.004);nz(.5,700,170,5,.8,'bandpass',.03);this.osc(150,t,.12,.5,{o:[['sine',0,1]],f0:500,slide:.35,to:D,r:.05})}
  else if(k==='slurp'){const v=nz(1.0,380,2300,7,.9,'bandpass',.12);lfo(v.gain,17,.45,1.4);nz(.7,250,900,3,.4,'bandpass',.2)}
  else if(k==='heave'){for(const[f,q]of[[330,4],[620,6]]){const v=nz(.95,f*.6,f*1.5,q,.7,'bandpass',.3);lfo(v.gain,26,.4,1.4)}this.osc(95,t,.9,.28,{o:[['sawtooth',0,1]],f0:260,f1:700,slide:1.7,a:.25,to:D,r:.05})}
  else if(k==='puke'){this.roar(t,2.6,.42);for(const[f,q]of[[420,3],[900,4]]){const v=nz(2.9,f*1.2,f*.7,q,.85,'bandpass',.06);lfo(v.gain,11,.35,3.4);lfo(v.gain,19,.25,3.4)}}
  else if(k==='crack'){nz(.16,900,5200,1.5,.25,'bandpass',.12);const s=this.buf(B.s,t+.0,1.0,1.9,D,.8);this.buf(B.c,t,.9,1.6,D,.6)}
  else if(k==='sword'){nz(.7,260,3600,2.5,1.0,'bandpass',.18);this.osc(520,t+.12,.7,.09,{o:[['sawtooth',0,1],['sawtooth',14,1],['square',0,.4,1.51]],f0:5200,f1:900,slide:.6,to:D,rev:.6,r:.12})}
  else if(k==='flick'){this.osc(210,t,.16,.42,{o:[['triangle',0,1]],f0:3000,slide:4.2,to:D,rev:.2,r:.03});nz(.35,500,2400,2,.4)}
  else if(k==='squeak')this.osc(620,t,.22,.10,{o:[['triangle',0,1],['sine',0,.6,2.02]],f0:4200,slide:1.7,to:D,rev:.3,r:.05});
  else if(k==='bonk'){this.osc(230,t,.22,.6,{o:[['sine',0,1],['triangle',0,.4,1.52]],f0:1800,slide:.55,to:D,rev:.3,r:.08});nz(.09,1400,500,1,.5,'lowpass',.003)}
  else if(k==='whoosh')nz(.55,300,2100,1.6,.8,'bandpass',.15);
  else if(k==='zap')this.osc(1400,t,.9,.16,{o:[['sawtooth',-9,1],['sawtooth',9,1]],f0:6000,f1:900,slide:.09,to:D,rev:.5,r:.1})}
 cheer(g=.5){if(this.live&&this.play)this.buf(this.B.w,this.ctx.currentTime,g,1,this.dry,.4)}
}
