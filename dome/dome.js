// The screen: each act's world is painted once per frame onto a wraparound picture, then thrown on the inside of the dome.
// They are all built the same way: darkness, smoke, and one light behind the giant's head.
import * as T from 'three';import{LX,SKY}from'./giant.js';
const HEAD=`precision highp float;uniform vec3 uA,uB,uC;uniform float uT,uBt,uBeat,uE,uLit,uBack;varying vec2 vUv;
float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float no(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){return no(p)*.52+no(p*2.1+7.)*.27+no(p*4.3+3.)*.14+no(p*8.9+1.)*.07;}
float stars(vec2 a,float k){vec2 g=a*k,i=floor(g);vec2 o=vec2(h1(i),h1(i+9.))*.6+.2;float r=length(fract(g)-o);return smoothstep(.13,.0,r)*step(.72,h1(i+3.))*(.5+.5*sin(uT*2.+h1(i)*40.));}
vec2 flat2(vec3 d){return d.xy/(1.25-d.z)*2.25;}
/* rolling smoke, 0 to 1 */
float smoke(vec3 d,float k){vec2 p=flat2(d)*k;float a=fb(p*1.3+vec2(uT*.02,-uT*.05)),b=fb(p*2.2+vec2(a*2.6-uT*.03,a*1.7-uT*.06));return smoothstep(.18,.86,b*.75+a*.35);}
`;
const TAIL=`void main(){float az=(vUv.x-.5)*6.28318,el=(vUv.y-.18)*1.92;vec3 d=vec3(sin(az)*cos(el),sin(el),-cos(az)*cos(el));
 vec3 h=normalize(vec3(0.,.50,-.86));float hr=acos(clamp(dot(d,h),-1.,1.));vec3 hy=cross(vec3(1,0,0),-h);float ha=atan(dot(d,hy),d.x);
 vec3 c=world(d,az,el,hr,ha);gl_FragColor=vec4(sqrt(max(c,0.)*uLit),1.);}`;
const WORLD={
 /* blue smoke and a broken ring of light */
 vesper:`vec3 world(vec3 d,float az,float el,float hr,float ha){float s=smoke(d,1.5);float g=exp(-hr*1.35)*(.55+.75*uBack);
  vec3 c=vec3(.006,.009,.018)+mix(vec3(.10,.15,.28),vec3(.62,.74,.95),s*g)*s*s*g*1.7;float ring=exp(-pow((hr-.60)*62.,2.)),gap=smoothstep(.30,.62,no(vec2(cos(ha),sin(ha))*1.7+vec2(uT*.03,3.)));
  c+=mix(uA,vec3(1.,.95,.85),.35)*ring*gap*(.15+.75*uE*uE+.4*uBeat);c+=uA*exp(-abs(hr-.60)*9.)*.16*uE*gap*(.4+s);return c;}`,
 /* a machine shaft: ribs, cables, white light pouring down */
 hex:`vec3 world(vec3 d,float az,float el,float hr,float ha){float s=smoke(d,1.8);float up=smoothstep(.0,1.5,el);
  vec3 c=vec3(.004,.006,.012);float sh=exp(-abs(d.x)*(2.6-el*.6))*smoothstep(-.1,.9,el);c+=uB*sh*(.25+.75*s)*(.35+.5*uBack);c+=uB*s*s*exp(-hr*1.2)*.55*uBack;
  float r=el*7.-.6*abs(sin(az*1.5));float rib=smoothstep(.40,.48,abs(fract(r)-.5));float seg=smoothstep(.44,.48,abs(fract(az*5.7+floor(r)*.37)-.5));float st=max(rib,seg)*smoothstep(.25,.9,abs(az));c=mix(c,c*.15+uB*.035,st*.9);
  float lamp=step(.86,h1(vec2(floor(az*22.8),floor(r*3.))))*smoothstep(.22,.0,length(vec2(fract(az*22.8)-.5,fract(r*3.)-.5)));c+=uA*lamp*(.35+.9*uBeat)*smoothstep(.5,.9,abs(az))*step(.5,fract(uBt*.25+h1(vec2(floor(az*22.8),1.))));
  for(int i=0;i<4;i++){float k=float(i),x=az*(1.+k*.25)+.55*sin(el*(1.3+k*.4)+k*2.1+.05*sin(uT*.4))-(k-1.5)*.62;float w=abs(x);c*=mix(.08,1.,smoothstep(.016+.006*k,.028+.006*k,w));c+=uB*.10*exp(-pow((x-.018)*160.,2.))*up;}return c;}`,
 /* red fire behind black roots */
 gnome:`vec3 world(vec3 d,float az,float el,float hr,float ha){float s=smoke(d,1.7);vec3 c=vec3(.016,.002,.002)+vec3(1.,.07,.02)*s*s*(exp(-hr*1.05)*(.35+.75*uBack)+.08)*1.15;
  vec2 p=vec2(az*3.2,el*3.2);p+=vec2(fb(p*.7)-.5,fb(p*.7+9.)-.5)*2.6;float f=fb(p*2.+vec2(0.,-uT*.9))*smoothstep(1.0,-.05,el+.12*sin(az*7.));c+=mix(vec3(1.,.10,.01),vec3(1.,.72,.20),smoothstep(.42,.75,f))*smoothstep(.30,.62,f)*(.35+.65*uE+.4*uBeat);
  float r=1.;for(int i=0;i<3;i++){float k=float(i);float x=az*(1.4+k*.9)+k*3.3+(fb(vec2(el*2.+k*5.,az*.9))-.5)*1.5+el*.35*sin(k*2.+1.);float w=(.10-.055*el)/(1.+k*.3);r=min(r,smoothstep(w,w+.05,abs(fract(x)-.5)));}
  r=mix(1.,r,smoothstep(.45,1.0,abs(az)+el*.35));return c*mix(.05,1.,r);}`,
 toad:`vec3 world(vec3 d,float az,float el,float hr,float ha){float s=smoke(d,1.6);vec3 c=vec3(.003,.012,.006)+mix(vec3(.05,.34,.10),vec3(.55,1.,.28),s)*s*s*exp(-hr*1.15)*(.30+.65*uBack);
  float m=smoothstep(.50,.485,hr),cr=fb(d.xy*9.);c=mix(c,vec3(.55,.82,.26)*(.30+.55*cr)*(.55+.5*uBack),m*(.80-.55*s));c+=vec3(.4,.9,.2)*exp(-max(0.,hr-.49)*5.)*(1.-m)*.14*(1.+uBeat);
  float reed=no(vec2(az*34.,2.))*.26+no(vec2(az*11.,8.))*.22;return mix(c,vec3(.0,.006,.003),smoothstep(.0,-.02,el-reed+.05));}`,
 yeti:`vec3 world(vec3 d,float az,float el,float hr,float ha){vec3 c=mix(vec3(.02,.05,.13),vec3(.002,.004,.018),smoothstep(-.1,1.1,el));c+=stars(vec2(az*cos(el*.7),el),26.)*vec3(.6,.75,.9)*smoothstep(.35,.8,el);
  for(int i=0;i<2;i++){float k=float(i),x=az*(1.6+k*.5)+k*2.+uT*.07;float cv=.52+k*.3+.2*sin(x*1.3+uT*.13)+.18*no(vec2(x*2.,uT*.1+k));float q=el-cv;float ray=.45+.55*no(vec2(az*30.+k*9.+sin(uT*.2)*2.,uT*.5));c+=mix(vec3(.05,.75,.75),vec3(.15,.35,1.),smoothstep(0.,.45,q)+k*.3)*smoothstep(-.03,.03,q)*exp(-max(q,0.)*4.2)*ray*(.35+.35*uBeat*uE);}
  float mt=.10+.26*fb(vec2(az*2.3,1.))+.05*abs(sin(az*9.+no(vec2(az*7.,1.))*5.)),m=smoothstep(.004,-.004,el-mt);c=mix(c,vec3(.03,.06,.13)*(.6+no(vec2(az*26.+el*40.,el*12.))),m);
  float s=smoke(d,1.7);c+=vec3(.50,.72,1.)*s*s*exp(-hr*1.2)*(.30+.7*uBack)*.9;float sn=no(vec2(az*60.+uT*3.,el*46.+uT*9.));return c+smoothstep(.86,1.,sn)*vec3(.5,.65,.85)*(.25+.5*uE);}`,
 /* moonrise over cloud */
 doodle:`vec3 world(vec3 d,float az,float el,float hr,float ha){vec3 c=mix(vec3(.05,.035,.10),vec3(.006,.006,.03),smoothstep(-.1,1.1,el))+stars(vec2(az*cos(el*.7),el),24.)*.5*smoothstep(.2,.7,el);float s=smoke(d,1.5);
  float m=smoothstep(.66,.648,hr),cr=fb(d.xy*7.+3.);c=mix(c,vec3(.92,.88,.78)*(.34+.5*cr)*(.55+.55*uBack),m);c+=vec3(.45,.50,.95)*exp(-max(0.,hr-.65)*3.4)*(1.-m)*(.20+.22*uBeat*uE);
  float cl=smoothstep(.35,.8,fb(vec2(az*2.6+uT*.02,el*7.-1.))*1.1-el*.55+.12);c=mix(c,mix(vec3(.05,.035,.09),vec3(.42,.46,.72),exp(-hr*1.6)*s)*.9,cl*.9);return c+vec3(.40,.46,.85)*s*s*exp(-hr*1.3)*.3*uBack;}`,
 /* ---- where the whole room can go ---- */
 space:`vec3 world(vec3 d,float az,float el,float hr,float ha){vec3 c=vec3(.002,.002,.007);vec3 g=normalize(vec3(.35,.8,.45));float b=dot(d,g)+.10*(fb(d.xy*3.+d.z*2.)-.5);float n=fb(vec2(ha*1.6,b*7.)+d.xz*2.),n2=fb(d.zy*5.+d.x*4.+uT*.01);float band=exp(-b*b*9.);c+=mix(vec3(.10,.05,.35),mix(uA,vec3(1.,.75,.6),.4),n)*band*pow(n,1.6)*1.5;c-=band*smoothstep(.45,.75,n2)*.16;c=max(c,0.);
  c+=stars(vec2(az*cos(el*.7),el),30.)*1.1+stars(vec2(az*cos(el*.7)+4.,el*1.1+3.),52.)*.8*(.4+band)+stars(d.xz*2.+9.,17.)*uC*.9;
  /* the hole in the middle of it all */float r=hr*1.9;vec2 q=vec2(cos(ha),sin(ha))*r;float disc=exp(-pow((length(q*vec2(1.,3.1))-1.02)*3.2,2.)),sw=.55+.45*no(vec2(ha*3.+uT*.9/(.3+r),r*7.-uT*.4));float ph=exp(-pow((r-.60)*19.,2.));float hole=smoothstep(.53,.57,r);c*=mix(hole,1.,.0);c+=mix(uA,vec3(1.,.9,.75),.45)*(disc*sw*.95*(q.y>0.?hole:1.)+ph*.9)*(.55+.45*uBeat);return c+uB*exp(-hr*2.2)*.06;}`,
 melt:`vec3 pal(float x){return .5+.5*cos(6.2832*(x+vec3(0.,.33,.67)));}
 vec3 world(vec3 d,float az,float el,float hr,float ha){float k=3.14159/4.,a=ha+.25*sin(uT*.21)+.35*sin(hr*3.-uT*.4);a=abs(mod(a,2.*k)-k);vec2 p=vec2(cos(a),sin(a))*hr*2.4;float t=uT*.16;for(int i=0;i<4;i++){p=abs(p)/clamp(dot(p,p),.22,3.)-vec2(.74+.09*sin(t+float(i)),.52+.08*cos(t*1.3));}
  float v=length(p),w=sin(hr*17.-uBt*3.1416+sin(ha*8.)*.8);vec3 c=pal(v*.26+hr*.45-uT*.07)*(.10+.85*smoothstep(.55,1.,fract(v*1.35-uT*.12)))*.8;c+=pal(hr*.7-uT*.09+.4)*smoothstep(.72,1.,w)*(.35+.5*uBeat);c*=.35+.65*smoothstep(0.,.7,hr);return c*c*1.25;}`,
 walrus:`vec3 world(vec3 d,float az,float el,float hr,float ha){vec3 c=mix(vec3(.0,.012,.035),vec3(.005,.13,.20),smoothstep(-.1,1.45,el));vec2 p=d.xz/(.45+max(d.y,0.))*3.2;float t=uT*.5;for(int i=0;i<3;i++){p+=vec2(sin(p.y*1.5+t+float(i)*2.),cos(p.x*1.4-t*1.1))*.55;}
  c+=vec3(.3,.9,.95)*pow(.5+.5*sin(p.x*1.6)*sin(p.y*1.6+t),6.)*smoothstep(.35,1.3,el)*(.45+.5*uBeat*uE);float sh=pow(no(vec2(az*7.+el*1.2+uT*.05,1.))*.6+no(vec2(az*19.-uT*.12,4.))*.4,2.8);c+=vec3(.2,.75,.9)*sh*smoothstep(-.1,.9,el)*(.35+.3*uBack);
  float s=smoke(d,1.6);c+=vec3(.10,.55,.70)*s*s*exp(-hr*1.15)*(.35+.7*uBack);float k=.10+.36*pow(no(vec2(az*9.,3.)),2.)+.07*sin(az*50.+el*9.+uT);return mix(c,vec3(.0,.008,.015),smoothstep(.02,-.02,el-k));}`,
};
export class Dome{
 constructor(R){this.R=R;this.rt=new T.WebGLRenderTarget(1536,576,{depthBuffer:false,generateMipmaps:false,minFilter:T.LinearFilter,magFilter:T.LinearFilter,wrapS:T.RepeatWrapping});SKY.value=this.rt.texture;
  this.cam=new T.OrthographicCamera(-1,1,1,-1,0,1);this.q=new T.Mesh(new T.PlaneGeometry(2,2));this.q.frustumCulled=false;this.sc=new T.Scene();this.sc.add(this.q);this.m={};
  for(const k in WORLD)this.m[k]=new T.ShaderMaterial({vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:HEAD+WORLD[k]+TAIL,uniforms:LX,depthTest:false,depthWrite:false});
  this.u={uMap:{value:this.rt.texture},uWave:{value:9},uFlash:{value:0},uB:LX.uB,uT:LX.uT,uA:LX.uA,uSea:LX.uSea,uSeaY:LX.uSeaY,uCut:{value:new T.Vector4(0,1,0,0)}};
  this.mesh=new T.Mesh(new T.SphereGeometry(400,48,32),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:this.u,vertexShader:'varying vec3 vD;void main(){vD=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
   fragmentShader:`uniform sampler2D uMap;uniform float uWave,uFlash,uSea,uSeaY,uT;uniform vec3 uA,uB;uniform vec4 uCut;varying vec3 vD;void main(){vec3 d=normalize(vD);float el=asin(clamp(d.y,-1.,1.)),az=atan(d.x,-d.z);vec2 u=vec2(az/6.28318+.5,clamp(el/1.92+.18,.002,.998));vec3 c=texture2D(uMap,u).rgb;c*=c;
    float w=acos(clamp(dot(d,normalize(vec3(0.,.4,-.9))),-1.,1.))-uWave;vec3 k=mix(uB,vec3(1.),.35);c+=k*exp(-w*w*60.)*.45*smoothstep(3.,.3,uWave)+k*uFlash*exp(-max(0.,w+uWave)*.8);
    /* where a sword went through the screen */if(uCut.w>.002){float q=abs(dot(d,uCut.xyz)),z=smoothstep(.25,-.2,d.z);c+=(uA*exp(-q*60.)*1.1+vec3(1.,.9,.7)*exp(-q*420.)*2.)*uCut.w*z;}
    /* seen through water */if(uSea>.001){float y=cameraPosition.y+d.y*70.,un=uSea*smoothstep(1.5,-1.5,min(cameraPosition.y,y)-uSeaY)*smoothstep(3.,-3.,y-uSeaY);float sh=pow(.5+.5*sin(az*23.+el*3.+uT*.5+sin(az*9.-uT*.3)*2.),5.)*smoothstep(-.1,.9,el);c=mix(c,c*vec3(.16,.50,.55)+vec3(.002,.050,.075)*(.6+el)+vec3(.05,.30,.32)*sh*.45,un);}
    c+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)/170.;/* hides banding in the dark */
    gl_FragColor=vec4(c,1.);}`}));this.mesh.renderOrder=-10;this.mesh.frustumCulled=false;this.set('vesper')}
 set(k){this.q.material=this.m[k];this.k=k}
 warm(k){if(!this.m[k])return;const R=this.R,t=R.getRenderTarget(),m=this.q.material;this.q.material=this.m[k];R.setRenderTarget(this.rt);R.compile(this.sc,this.cam);R.setRenderTarget(t);this.q.material=m}
 paint(){const R=this.R,x=R.xr.enabled,t=R.getRenderTarget();R.xr.enabled=false;R.setRenderTarget(this.rt);R.render(this.sc,this.cam);R.setRenderTarget(t);R.xr.enabled=x}
}
