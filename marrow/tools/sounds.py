import numpy as np, scipy.signal as sg, scipy.io.wavfile as wf, subprocess, os, sys, glob
SR=44100; R=np.random.default_rng(6); OUT='../snd/'
n=lambda s:int(s*SR)
t_=lambda s:np.arange(n(s))/SR
noise=lambda s:R.standard_normal(n(s))
def bp(x,a,b,o=2): return sg.sosfilt(sg.butter(o,[max(a,10)/(SR/2),min(b,20000)/(SR/2)],'band',output='sos'),x)
def lp(x,f,o=2): return sg.sosfilt(sg.butter(o,min(f,20000)/(SR/2),output='sos'),x)
def hp(x,f,o=2): return sg.sosfilt(sg.butter(o,f/(SR/2),'high',output='sos'),x)
def env(L,pts): # pts [(t,v)..]
    return np.interp(np.arange(L)/SR,[p[0] for p in pts],[p[1] for p in pts])
def res(x,f,q): b,a=sg.iirpeak(f/(SR/2),q); return sg.lfilter(b,a,x)
def form(x,fs,qs=None,g=None):
    return sum((g[i] if g else 1)*res(x,f,(qs[i] if qs else 8)) for i,f in enumerate(fs))
def saw(f): # f array in Hz; band-limited enough via softening
    ph=np.cumsum(f)/SR; d=f/SR; p=ph%1; y=2*p-1
    a=p<d; y[a]-= (2*(p/d)-(p/d)**2-1)[a]; b=p>1-d; q=(p-1)/d; y[b]-=(q*q+2*q+1)[b]; return y
def sine(f): return np.sin(2*np.pi*np.cumsum(f)/SR)
def slow(L,rate,seed=None): # smooth random walk -1..1
    r=np.random.default_rng(seed) if seed is not None else R
    k=int(L/SR*rate)+4; from scipy.interpolate import CubicSpline
    return np.clip(CubicSpline(np.arange(k),r.uniform(-1,1,k))(np.arange(L)/SR*rate),-1.2,1.2)
def verb(x,sec=2.,mix=.3,bright=4000,pre=.02):
    L=n(sec); ir=R.standard_normal(L)*np.exp(-np.arange(L)/SR*6.9/sec); ir=lp(ir,bright); ir=np.concatenate([np.zeros(n(pre)),ir]); ir/=np.sqrt((ir**2).sum())
    w=sg.fftconvolve(np.concatenate([x,np.zeros(L)]),ir)[:len(x)+L]; return np.concatenate([x,np.zeros(L)])*(1-mix)+w*mix
def norm(x,p=.95): x=x-np.mean(x); return x*p/(np.abs(x).max()+1e-9)
def dist(x,k): return np.tanh(norm(x)*k)/np.tanh(k)
def fade(x,a=.004,b=.05): L=len(x); return x*np.minimum(1,np.arange(L)/max(1,n(a)))*np.minimum(1,(L-np.arange(L))/max(1,n(b)))
def add(x,y,at): i=n(at); L=max(len(x),i+len(y)); o=np.zeros(L); o[:len(x)]=x; o[i:i+len(y)]+=y; return o
def pitch(x,r): return np.interp(np.arange(0,len(x)-1,r),np.arange(len(x)),x) # r<1 lower+longer
def loopify(x,P,xf=1.5): # periodic of length P with tail; returns 1.35 periods worth so loop points are free
    L=n(P);X=n(xf); y=x[:L].copy(); w=np.sin(np.linspace(0,np.pi/2,X)); y[:X]=x[:X]*w+x[L:L+X]*np.cos(np.linspace(0,np.pi/2,X)); return np.concatenate([y,y[:n(.6)]])
def save(name,x,p=.95,br=80,raw=False):
    x=norm(x,p) if not raw else x; wf.write('/tmp/s.wav',SR,(np.clip(x,-1,1)*32000).astype(np.int16))
    subprocess.run(['ffmpeg','-y','-loglevel','error','-i','/tmp/s.wav','-ac','1','-b:a',f'{br}k',OUT+name+'.mp3'],check=True)
    rms=20*np.log10(np.sqrt((x**2).mean())+1e-9); print(f'{name:12s} {len(x)/SR:5.2f}s rms {rms:6.1f}')
def load(f): sr,x=wf.read(f); x=x.astype(float)/32768; return sg.resample_poly(x,SR,sr)

# --- voices -----------------------------------------------------------------
def whisper(x,order=36,ex=None,hopms=8):
    N=1024;H=n(hopms/1000);w=np.hanning(N);o=np.zeros(len(x)+N);x=np.append(hp(x,90),np.zeros(N));src=R.standard_normal(len(x)) if ex is None else np.append(ex,np.zeros(N))[:len(x)]
    x=np.append(x[0],x[1:]-.9*x[:-1])
    for i in range(0,len(x)-N,H):
        f=x[i:i+N]*w; r=np.correlate(f,f,'full')[N-1:N+order]
        if r[0]<1e-7: continue
        r=r.copy(); r[0]*=1.0008
        from scipy.linalg import solve_toeplitz
        a=solve_toeplitz(r[:-1],r[1:]); g=np.sqrt(max(r[0]-a@r[1:],0)/N)
        o[i:i+N]+=sg.lfilter([g],np.concatenate([[1],-a]),src[i:i+N])*w
    return o[:len(x)-N]
def prev(x,sec=1.1): # reversed reverb leading in
    r=verb(x[::-1],sec,1.,5000)[::-1]; return r[:len(x)+n(sec)]
for f in glob.glob('v/*.wav'):
    k=os.path.basename(f)[:-4]; x=load(f); x=x[np.argmax(np.abs(x)>.02):]
    a=whisper(x); d=pitch(x,.74); dw=whisper(d)
    lead=.9; y=np.zeros(1); y=add(y,norm(prev(a,lead),.35),0)
    y=add(y,norm(a,.8),lead); y=add(y,norm(whisper(pitch(x,.93)),.35),lead+.045)
    y=add(y,norm(lp(dw,2500),.45),lead+.02)
    save('w_'+k,verb(y,1.2,.22,5000),br=72)
# one spoken by the demon: comb of slowed, roughened voices
def demon(k,r=.55):
    x=load(f'v/{k}.wav'); L=[pitch(x,r*q)for q in(1,.94,1.07,.5)]; y=np.zeros(1)
    for i,q in enumerate(L): y=add(y,norm(q,[.9,.6,.5,.7][i]),i*.012)
    y=y*(1+.7*np.sign(np.sin(2*np.pi*38*np.arange(len(y))/SR))); y=dist(lp(y,3800),3)+.25*norm(whisper(pitch(x,r)),1)[:0].sum()
    g=form(noise(len(y)/SR+.01)[:len(y)],[90,180,420],[3,4,5])*np.interp(np.arange(len(y)),np.arange(0,len(y),2000),np.sqrt(np.convolve(y**2,np.ones(2000)/2000,'same')[::2000])[:len(np.arange(0,len(y),2000))])
    return verb(y+norm(g,.6),2.4,.3,3000)
save('d_out',demon('out')); save('d_stay',demon('stay')); save('d_see',demon('see'))

# --- throats ----------------------------------------------------------------
def throat(s,f0,F,rough=70,rg=.6,nz=.35,drive=4,jit=.03,vows=None):
    L=n(s); f=env(L,f0)*(1+jit*slow(L,28)+.012*slow(L,110)); x=saw(f)+.7*saw(f*1.007)+.6*saw(f*.5)*env(L,[(0,0),(s*.3,1),(s,1)])
    x=x*(1-rg/2+rg/2*np.sin(2*np.pi*np.cumsum(rough*(1+.25*slow(L,9)))/SR)); x=x/2+nz*R.standard_normal(L)
    if vows is None: y=form(x,F,[7,9,10,8][:len(F)],[1,.9,.7,.45][:len(F)])
    else: # glide between formant sets
        y=0
        for i,V in enumerate(vows): y=y+form(x,V,[7,9,10,8][:len(V)],[1,.9,.7,.45])*np.clip(1-np.abs(np.linspace(0,len(vows)-1,L)-i),0,1)
    return dist(y,drive)
def scream(s,top,rough=74,seed=0):
    f=[(0,top*.45),(.07,top),(s*.35,top*1.12),(s*.7,top*.86),(s,top*.4)]
    return throat(s,f,None,rough,.9,.3,5,.045,[[900,1500,3100,4200],[1050,1750,3300,4500],[800,1300,2900,4000]])*env(n(s),[(0,0),(.03,1),(s*.7,.9),(s,0)])
# hit: sub drop + metal crash used under every jump scare
def hit(s=1.8):
    t=t_(s); sub=np.sin(2*np.pi*(38*t+30*(1-np.exp(-t*9))/3))*np.exp(-t*2.6); cr=sum(np.sin(2*np.pi*f*t+R.uniform(0,6))*np.exp(-t*R.uniform(2,7)) for f in R.uniform(180,5200,60))/8
    return 1.3*sub+.5*cr+bp(noise(s),60,7000)*np.exp(-t*16)*.6
def screech(s,lo=1200,hi=3400,k=14): # bowed cluster
    L=n(s); y=np.zeros(L)
    for i in range(k):
        a=R.uniform(lo,hi); f=env(L,[(0,a*R.uniform(.7,1.3)),(.08,a),(s,a*R.uniform(.88,1.12))])*(1+.012*np.sin(2*np.pi*R.uniform(5,9)*np.arange(L)/SR)+.006*slow(L,40)); y+=saw(f)*R.uniform(.5,1)
    return bp(y,700,9000)*env(L,[(0,0),(.02,1),(s*.5,.7),(s,0)])
def sting(kind):
    if kind==0: y=add(hit(),norm(screech(1.6),.8),0); y=add(y,norm(scream(1.2,1000),.7),.02)
    if kind==1: y=add(hit(2.2),norm(screech(1.0,500,1800,18),.9),0); y=add(y,norm(throat(1.5,[(0,190),(.1,240),(1.5,70)],[600,1100,2500],55,.95,.6,6),.9),.0)
    if kind==2: y=add(hit(1.4),norm(screech(2.0,2000,6000,10),.8),0); y=add(y,norm(scream(.8,1500,95),.8),.05); y=add(y,norm(scream(.8,1290,83),.6),.09)
    return verb(dist(y,2.2),2.0,.25,5000)
for i in range(3): save(f'sting{i}',sting(i),.98,96)
y=np.zeros(1)
for i,(a,b) in enumerate([(880,.0),(1175,.03),(620,.05),(1420,.11)]): y=add(y,norm(scream(2.3,a,60+i*13),.8),b)
save('widow',verb(dist(add(y,hit(),0),2),2.4,.28,6000),.98,96)
# the crawler: dry clicking throat, then a rising shriek
def clicks(s,rate,F=(700,1500,2600)):
    L=n(s); x=np.zeros(L); p=0.
    while p<s: x[min(L-1,n(p))]=R.uniform(.5,1); p+=1/np.interp(p,*zip(*rate))*R.uniform(.7,1.3)
    return form(x,F,[9,12,14],[1,.8,.6])
cl=clicks(2.4,[(0,16),(1.4,34),(2.4,18)]); save('croak',verb(cl,1.2,.25,4000)*1,.8)
save('crawler',verb(dist(add(norm(clicks(.8,[(0,40),(.8,90)]),.7),norm(scream(1.5,1250,110),1),.45),3),1.6,.22,6000),.98,96)
sk=np.zeros(n(1.6))
for i in range(26):
    a=norm(bp(noise(.05)*np.exp(-t_(.05)*R.uniform(80,160)),R.uniform(300,900),R.uniform(2500,6000)),R.uniform(.35,1)); sk=add(sk,a,i*.055+R.uniform(0,.02))
save('skitter',sk[:n(1.55)],.8)
# old marrow
def roar(s,f): return throat(s,[(0,f*.8),(.25,f*1.35),(s*.6,f),(s,f*.6)],None,31,.95,.9,6,.07,[[260,620,1500,2600],[480,900,2100,3000],[300,700,1700,2400]])*env(n(s),[(0,0),(.12,1),(s*.75,.85),(s,0)])
rr=add(norm(roar(3.4,58),1),norm(roar(3.2,87),.6),.05); rr=add(rr,norm(pitch(scream(1.5,700,60),.5),.5),.12); rr=add(rr,norm(hit(2.4),.8),0); save('roar',verb(dist(rr,2.6),3,.3,3500),.98,96)
save('roar2',verb(dist(add(norm(roar(1.7,74),1),norm(pitch(scream(1.,640,50),.6),.45),.05),2.4),2,.25,3500),.96)
t=t_(.9); st=np.sin(2*np.pi*(34*t+26*(1-np.exp(-t*20))/8))*np.exp(-t*7)+.5*lp(noise(.9),600)*np.exp(-t*12)+.2*bp(noise(.9),1500,5000)*np.exp(-t*22); save('stomp',verb(dist(st,2.5),1.4,.25,1500))
# wet breath in and out (loops)
def breath(s,F,rate,rasp=.4):
    L=n(s); ph=(np.arange(L)/SR*rate)%1; inn=np.where(ph<.42,np.sin(np.pi*ph/.42)**1.5,0); ou=np.where(ph>.5,np.sin(np.pi*(ph-.5)/.5)**1.3,0); x=R.standard_normal(L); a=form(x,[f*1.25 for f in F],[4,5,6]); b=form(x,F,[4,5,6]); gr=form(saw(np.full(L,33.)*(1+.2*slow(L,12)))*(x*.3+1),F,[5,6,7])
    return a*inn*.8+b*ou+gr*ou*rasp+gr*inn*rasp*.5
save('breath',breath(6.0,[420,1100,2300],.5,.5)[:n(6.0)],.7,64)
save('wheeze',breath(7.5,[700,1900,3400],.4,.18)[:n(7.5)],.7,64)
q=np.zeros(1)
for i in range(4): L=n(.2); q=add(q,form(R.standard_normal(L),[1500,2600,4800],[4,5,5])*env(L,[(0,0),(.1,1),(.2,0)])*(1+.6*np.sin(2*np.pi*45*np.arange(L)/SR)),i*.27+R.uniform(0,.04))
save('sniff',q,.8)
# weeping (the widow, before you know what she is)
y=np.zeros(1); at=.1
for i in range(7):
    s=R.uniform(.35,.8); f=R.uniform(330,430); L=n(s); v=saw(env(L,[(0,f*1.15),(s*.5,f),(s,f*.78)])*(1+.02*np.sin(2*np.pi*6.5*np.arange(L)/SR)))*(.6+.4*np.sin(2*np.pi*9*np.arange(L)/SR))+.8*R.standard_normal(L); y=add(y,form(v,[650,1150,2900],[8,9,9],[1,.5,.25])*env(L,[(0,0),(.08,1),(s,0)])*R.uniform(.5,1),at); at+=s+R.uniform(.05,.55)
save('weep',verb(y,2.4,.45,3000),.7)
# a child laughing somewhere it should not be
y=np.zeros(1); at=0
for i in range(8):
    s=.11; f=[620,700,680,640,600,560,530,470][i]; L=n(s); v=saw(np.linspace(f*1.15,f*.85,L))+.35*R.standard_normal(L); y=add(y,form(v,[950,1700,3600],[7,8,8],[1,.7,.4])*env(L,[(0,0),(.02,1),(s,0)])*(1-.06*i),at); at+=.15+.012*i
save('giggle',verb(y,2.2,.45,4500),.75)

# --- the house --------------------------------------------------------------
def creak(s,f0,seed,wob=1):
    L=n(s); rate=np.maximum(8,env(L,f0)*(1+.35*wob*slow(L,3.5,seed)+.1*slow(L,30,seed+1))); ph=np.cumsum(rate)/SR; x=np.diff(np.floor(ph),prepend=0)*(1+.4*R.standard_normal(L)); y=form(x,[310,740,1180,2100,3300],[14,18,20,16,12],[.8,1,.9,.6,.3]); return y*env(L,[(0,0),(.1,1),(s*.8,.8),(s,0)])
save('creak',verb(creak(2.6,[(0,40),(1,95),(1.8,60),(2.6,130)],5),1.4,.25),.8); save('creak2',verb(creak(1.5,[(0,120),(.8,60),(1.5,38)],9),1.2,.25),.7); save('floor',verb(creak(.55,[(0,55),(.55,85)],14,.5),.8,.2),.6)
t=t_(1.2); sl=dist(lp(noise(1.2),260)*np.exp(-t*13)*3+bp(noise(1.2),300,3500)*np.exp(-t*30)+np.sin(2*np.pi*52*t)*np.exp(-t*9)*1.5,2.2); sl=add(sl,norm(bp(noise(.2)*np.exp(-t_(.2)*40),800,4000),.35),.09); save('slam',verb(sl,2.2,.35,2600),.98)
def knock(): t=t_(.25); return lp(noise(.25),900)*np.exp(-t*38)+np.sin(2*np.pi*140*t)*np.exp(-t*30)*.9+np.sin(2*np.pi*320*t)*np.exp(-t*45)*.4
y=np.zeros(1)
for a in(0,.55,1.1): y=add(y,knock(),a)
save('knock',verb(y,1.4,.3,2500),.85)
y=np.zeros(1)
for i in range(9): y=add(y,knock()*R.uniform(.7,1.2),i*.16+R.uniform(0,.05))
save('pound',verb(dist(y,2),1.5,.28,2500),.95)
t=t_(.5); lk=np.zeros(1)
for a,g in((0,.7),(.11,1)): lk=add(lk,g*sum(np.sin(2*np.pi*f*t)*np.exp(-t*R.uniform(25,60)) for f in(820,1430,2210,3170))+bp(noise(.5),1000,6000)*np.exp(-t*90)*g*2,a)
save('lock',verb(lk,1.2,.3),.75)
y=np.zeros(1)
for i in range(16): y=add(y,norm(bp(noise(.06)*np.exp(-t_(.06)*60),900,5000),R.uniform(.3,1)),i*.07+R.uniform(0,.03))
save('rattle',verb(y,.8,.2),.75)
t=t_(1.6); y=np.zeros(1)
for i in range(18):
    f=R.uniform(500,3800); y=add(y,sum(np.sin(2*np.pi*f*m*t)*np.exp(-t*R.uniform(6,18)) for m in(1,2.76,5.4))*R.uniform(.3,1),abs(R.normal(0,.35)))
save('crash',verb(dist(add(y,sl*2,0),1.6),1.6,.25,6000),.96)
y=bp(noise(.6),2500,12000)*np.exp(-t_(.6)*22)
for i in range(30): f=R.uniform(3000,9000); a=np.sin(2*np.pi*f*t_(.15))*np.exp(-t_(.15)*R.uniform(30,70))*.35; y=add(y,a,R.exponential(.12))
save('glass',verb(y,1.2,.25,9000),.85)
t=t_(1.5); y=bp(noise(1.5),180,1900,2)*(1+.8*slow(n(1.5),22))*env(n(1.5),[(0,0),(.1,1),(1.1,.8),(1.5,0)]); y+=.5*form(saw(np.full(n(1.5),24.)*(1+.3*slow(n(1.5),8))),[220,510,900],[6,7,8]); save('scrape',verb(dist(y,2),1.2,.25,2500),.85)
t=t_(1.1); save('snuff',fade(hp(noise(1.1),2500)*np.exp(-t*5)*(1-np.exp(-t*60))+.4*bp(noise(1.1),300,900)*np.exp(-t*9)),.5)
save('flick',fade(form(np.sign(np.sin(2*np.pi*60*t_(.35)))*(R.random(n(.35))<.9)*env(n(.35),[(0,1),(.05,0),(.09,1),(.2,.2),(.25,1),(.35,0)]),[1200,3600,7000],[3,3,3])),.4)
# a bell: inharmonic partials
def bell(f,s,g=1.): t=t_(s); return sum(a*np.sin(2*np.pi*f*r*t+.3*i)*np.exp(-t*d/s*6.) for i,(r,a,d) in enumerate([(.5,.7,.6),(1,1,.8),(1.183,.8,1.1),(1.506,.5,1.3),(2,.8,1.4),(2.51,.35,2),(3.01,.3,2.6),(4.1,.2,3.6)]))*(1-np.exp(-t*300))
save('toll',verb(bell(98,6.5)+.35*bp(noise(6.5),300,3000)*np.exp(-t_(6.5)*30),3,.3,2500),.95); save('hand',verb(bell(1318,1.6)+.4*bell(1318*2.02,1.6),1.6,.3,8000),.6)
# footsteps
def step(kind):
    t=t_(.42)
    if kind=='grass': return hp(lp(noise(.42),3800),350)*(np.exp(-((t-.05)/.035)**2)+.6*np.exp(-((t-.16)/.05)**2))*(1+.7*slow(n(.42),60))+.6*lp(noise(.42),160)*np.exp(-t*30)*3
    if kind=='wood': return lp(noise(.42),420)*np.exp(-t*42)*2.6+np.sin(2*np.pi*R.uniform(85,110)*t)*np.exp(-t*24)*.8+.25*bp(noise(.42),900,3000)*np.exp(-((t-.08)/.012)**2)+norm(np.append(creak(.25,[(0,60),(.25,95)],int(R.integers(99)),.5),np.zeros(n(.42)))[:n(.42)],.12)
    return bp(noise(.42),250,2400)*np.exp(-t*55)*1.6+.5*hp(noise(.42),2500)*np.exp(-((t-.07)/.02)**2)*.5+np.sin(2*np.pi*120*t)*np.exp(-t*40)*.5
for k in('grass','wood','stone'):
    y=np.zeros(1)
    for i in range(4): y=add(y,norm(fade(step(k)),R.uniform(.8,1)),i*.5)
    save('step_'+k,np.append(y,np.zeros(n(2.0)))[:n(2.0)],.7)
def beat(): t=t_(.42); a=np.sin(2*np.pi*(44*t+24*(1-np.exp(-t*30))/30))*np.exp(-t*15); return lp(add(a,.7*a,.17),190)
save('heart',beat(),.95)
# outside
def caw(f): L=n(.38); return throat(.38,[(0,f),(.1,f*1.2),(.38,f*.8)],[1100,1900,3200],95,.8,.5,3,.05)*env(L,[(0,0),(.03,1),(.28,.7),(.38,0)])
y=np.zeros(1)
for i in range(7): y=add(y,norm(caw(R.uniform(430,560)),R.uniform(.4,1)),i*.21+R.uniform(0,.12))
fl=np.zeros(1)
for i in range(34): fl=add(fl,norm(bp(noise(.07),200,2600)*np.hanning(n(.07)),R.uniform(.3,.9)),i*.062+R.uniform(0,.05))
save('crows',verb(add(y,fl*.7,0),1.6,.25,4000),.92)
t=t_(6); th=lp(noise(6),120,3)*(np.exp(-t*.9)*(1+.8*slow(n(6),3)))*9+lp(noise(6),900)*np.exp(-t*7)*2.2+hp(noise(6),1200)*np.exp(-t*28)*1.6; save('thunder',dist(th,1.8),.95,80)
y=env(n(3.2),[(0,0),(.6,.7),(1.2,1),(3.2,0)])
t=t_(3.2); gate=form(np.diff(np.floor(np.cumsum(30+26*slow(n(3.2),2,3)+20*t)/SR),prepend=0),[480,1130,1870,2900],[30,34,30,20]); y=gate*y; y=add(norm(y,.6),norm(sum(np.sin(2*np.pi*f*t_(2))*np.exp(-t_(2)*R.uniform(2,6)) for f in(210,347,588,911,1420,2210)),1),2.3); save('gate',verb(y,2,.3,4000),.95)
# earth breaking open
t=t_(1.6); save('dirt',dist(lp(noise(1.6),700)*np.exp(-t*4)*(1+slow(n(1.6),40))+bp(noise(1.6),1500,5000)*np.exp(-t*8)*.5*(R.random(n(1.6))<.3),2),.9)
# rising dread
L=n(6); y=sum(saw(env(L,[(0,f),(6,f*R.uniform(1.5,2.1))])*(1+.01*slow(L,20)))*.2 for f in R.uniform(90,420,10)); y=lp(y,3000)*env(L,[(0,0),(5.6,1),(6,0)])**2+.4*bp(noise(6),500,6000)*env(L,[(0,0),(5.7,1),(6,0)])**3; save('riser',verb(y,.8,.2),.9)
# music box: a small tune of our own, going flat as the spring runs down
notes=[76,79,83,81,79,76,75,None,76,79,84,83,79,78,76,None,71,74,79,78,74,71,70,None,71,76,75,71,67,66,64,None]; y=np.zeros(1); at=.1
for i,m in enumerate(notes):
    if m: 
        f=440*2**((m-69)/12)*(1-.0016*i); t=t_(1.8); y=add(y,(np.sin(2*np.pi*f*2*t)+.4*np.sin(2*np.pi*f*5.4*t)*np.exp(-t*9)+.2*np.sin(2*np.pi*f*2.01*t))*np.exp(-t*3.4)*R.uniform(.7,1),at)
        y=add(y,bp(noise(.02),3000,9000)*.05,at)
    at+=.36+.004*i
y=y*(1+.0*y); L=len(y); ix=np.arange(L)+60*np.sin(2*np.pi*1.7*np.arange(L)/SR)+140*slow(L,.9); y=np.interp(ix,np.arange(L),y); save('musicbox',np.append(verb(y,1.6,.3,6000),0),.6,72)
# the gramophone: a waltz heard through eighty years of dust
def tone(m,s,br=0): t=t_(s); f=440*2**((m-69)/12); return sum(np.sin(2*np.pi*f*k*t+.2*np.sin(2*np.pi*5.5*t))/k**1.3 for k in range(1,7))*env(n(s),[(0,0),(.05,1),(s*.8,.7),(s,0)])
y=np.zeros(1); B=.52; mel=[(0,76,2),(2,72,1),(3,71,2),(5,69,1),(6,68,3),(9,76,2),(11,77,1),(12,76,3),(15,74,2),(17,72,1),(18,71,3),(21,69,3)]
for b in range(8):
    r=[45,52,40,45,50,45,40,45][b]; ch=[[57,60,64],[56,59,62],[56,59,64],[57,60,64],[57,62,65],[57,60,64],[56,59,62],[57,60,64]][b]; y=add(y,tone(r,B)*.8,b*3*B)
    for k in(1,2):
        for m in ch: y=add(y,tone(m,B*.7)*.22,(b*3+k)*B)
for a,m,l in mel: y=add(y,tone(m,l*B)*.8,a*B)
L=len(y); ix=np.arange(L)+230*np.sin(2*np.pi*.78*np.arange(L)/SR); y=np.interp(ix,np.arange(L),y); y=bp(y,420,2600,3); y=dist(y,2.4)+.05*bp(noise(L/SR+1)[:L],1500,6000)
for i in range(90): p=R.uniform(0,L/SR-.02); y=add(y,bp(noise(.004),1200,7000)*R.uniform(.05,.35),p)
L=n(24*B); y=np.append(y,np.zeros(L))[:L]; save('waltz',np.concatenate([y,y[:n(.6)]]),.6,64); print('waltz period',24*B)

# --- air: long loops ---------------------------------------------------------
def amb(P,f): X=1.5; return loopify(f(P+X+.05),P,X)
def wind(s): L=n(s); x=R.standard_normal(L); g=.55+.45*slow(L,.35,2); return bp(x,90,420)*g*1.6+res(x,540,14)*np.clip(slow(L,.3,7),0,1)*1.1+res(x,790,20)*np.clip(slow(L,.28,11),0,1)*.7+lp(x,90)*.8
save('a_wind',amb(16,wind),.6,64)
def house(s):
    L=n(s); y=sum(np.sin(2*np.pi*np.cumsum(f*(1+.004*slow(L,.4)))/SR)*(.6+.4*slow(L,.25)) for f in(41.2,43.6,61.7,65.4,97,103.8))*.5+lp(R.standard_normal(L),160)*.6
    for i in range(3): y=add(y,norm(form(lp(R.standard_normal(n(3)),500),[R.uniform(130,260),R.uniform(300,500)],[22,22])*np.hanning(n(3)),.7),R.uniform(1.6,s-4.8))[:L]
    return y
save('a_house',amb(18,house),.7,64)
def cellar(s):
    L=n(s); y=lp(R.standard_normal(L),75)*1.6+np.sin(2*np.pi*np.cumsum(35+1.5*slow(L,.3))/SR)*.5
    for i in range(14):
        t=t_(.35); f=R.uniform(900,2200); y=add(y,verb(np.sin(2*np.pi*(f*t+f*.4*t*t*4))*np.exp(-t*26),1.6,.6,5000)*R.uniform(.1,.5),R.uniform(1.6,s-2.2))[:L]
    return y
save('a_cellar',amb(17,cellar),.7,64)
def choir(s): # men humming a semitone apart, very far down
    L=n(s); y=np.zeros(L)
    for m in(33,34,40,41,45,52):
        for k in range(3): f=440*2**((m-69)/12)*(1+R.uniform(-.006,.006)); y+=form(saw(np.full(L,f)*(1+.006*np.sin(2*np.pi*R.uniform(4,5.5)*np.arange(L)/SR)+.004*slow(L,2)))+.05*R.standard_normal(L),[330,820,2400],[5,6,8],[1,.4,.08])*(.55+.45*slow(L,.35))
    return y
save('a_choir',norm(verb(amb(16,choir)[:n(16)],3,.5,2200)[:n(16)]),.7,72); 
def whisps(s): # a crowd of whispers, no words
    L=n(s); y=np.zeros(L); src=[whisper(pitch(load(f),R.uniform(.85,1.1))[::-1]) for f in glob.glob('v/*.wav')]
    for i in range(46): w=norm(src[int(R.integers(len(src)))],R.uniform(.2,.8)); p=R.uniform(0,max(.1,s-len(w)/SR-.05)); y=add(y,w,p)[:L]
    return verb(y,1.6,.35,6000)[:L]
save('a_crowd',amb(12,whisps),.7,72)
def fire(s):
    L=n(s); y=lp(R.standard_normal(L),300)*(.6+.4*slow(L,5))*.5
    for i in range(int(s*22)): y=add(y,bp(noise(.012)*np.exp(-t_(.012)*300),800,9000)*R.exponential(.5),R.uniform(0,s-.05))[:L]
    return y
save('a_fire',amb(6,fire),.6,56)
