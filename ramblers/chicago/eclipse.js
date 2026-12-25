/* The eclipse simulator: take a seat by the lake and watch the moon cross the sun, with all of it upside down in the water. */
import{THREE,U}from'./engine.js';
import*as L from'./layout.js';
const{clamp,lerp,sm,ECL}=L,END=92,IN=30,OUT=64,hyp=Math.hypot;
/* how far the moon's middle is from the sun's (radians, along its path) at each second */
const PATH=[[0,-.108],[20,-.034],[26,-.0068],[IN,-.0028],[OUT,.0028],[68,.0068],[74,.034],[END,.108]];
const off=t=>{let i=1;while(i<PATH.length-1&&PATH[i][0]<t)i++;const[a,x]=PATH[i-1],[b,y]=PATH[i];return lerp(x,y,clamp((t-a)/(b-a),0,1))};
/* the colours of the day, and of the two minutes in the middle of it */
const DAY=[0x3d8fd0,0x8fc8e8,0xf2e2c0,0xd8e4e0,0xb4cce0,0x7a7fb8,0xfff2d8,0x1f5878,0x64a8c0],DARK=[0x080c22,0x1b2354,0xe07a3c,0x86525c,0x262a52,0x1a1c3a,0x3c3e66,0x070b1e,0x162444];
const PU=['uSky0','uSky1','uSky2','uFogA','uFogB','uShade','uLight','uDeep','uShal'],c3=h=>[(h>>16&255)/255,(h>>8&255)/255,(h&255)/255];
export const eye=()=>({x:ECL.seat.x,y:ECL.y+5.6,z:ECL.seat.z});
export function Eclipse(O){ /* O: pop(text,sub), sfx(name), stamp() */
let G=null;
function start(){G={t:0,lx:0,ly:0,k:0,said:0,chirp:1}}
function stop(){G=null;U.uEcl.value=0;U.uTot.value=0;U.uDia.value=0}
/* the one button: on to totality, or over again once it has passed */
function press(){if(!G)return;if(G.t<IN-8){G.t=IN-8;G.said=1}else if(G.t>END-6){G.t=0;G.said=0}}
const SAY=[[20,'It is getting dark','Look at the water'],[26.4,'The diamond ring',''],[IN+.6,'Totality','The corona, and the planets'],[OUT+.4,'The diamond ring again',''],[72,'The sun is back','']];
function step(dt,ix,iy,boost){if(!G)return null;G.t=Math.min(END,G.t+dt*(boost?5:1));
 /* look around with the stick; let go and you drift back to the sun */
 const rest=Math.exp(-dt*.7);G.lx=Math.abs(ix)>.15?clamp(G.lx-ix*dt*.9,-2.6,2.6):G.lx*rest;G.ly=Math.abs(iy)>.15?clamp(G.ly-iy*dt*.7,-.45,.8):G.ly*rest;
 const t=G.t,s=off(t),a=Math.abs(s),tot=1-sm(.0032,.0072,a),dia=Math.exp(-Math.pow((a-.0052)/.0017,2));
 U.uEcl.value=1;U.uTot.value=tot;U.uDia.value=dia;U.uMoon.value.set(s*.86,s*.51);U.uEclDir.value.set(-Math.cos(ECL.elev),Math.sin(ECL.elev),0);
 const cover=clamp(1-a/.115,0,1);G.k=Math.max(.42*cover*cover*cover,tot);
 while(G.said<SAY.length&&t>=SAY[G.said][0]){const[,a1,a2]=SAY[G.said++];O.pop(a1,a2)}
 if(t>48)O.stamp();
 /* birds while it is light, crickets when they think it is night */
 if((G.chirp-=dt)<0){const night=G.k>.6;G.chirp=night?.34:2.2+Math.random()*3;O.sfx(night?'cricket':'bird')}
 return{x:ECL.seat.x,y:ECL.y+1.4,z:ECL.seat.z,yaw:Math.PI/2}}
/* after the weather has had its say, take over the sky */
function paint(rain){if(!G)return;const k=G.k;PU.forEach((n,i)=>{const d=c3(DAY[i]),e=c3(DARK[i]);U[n].value.setRGB(lerp(d[0],e[0],k),lerp(d[1],e[1],k),lerp(d[2],e[2],k),THREE.LinearSRGBColorSpace)});U.uFog.value.set(300,1100);U.uNight.value=sm(.6,1,k);U.uWet.value=0;if(rain)rain.visible=false}
return{start,stop,step,press,paint,get on(){return!!G},get state(){return G},
 label(){return!G?'':G.t<IN-8?'Skip ahead':G.t>END-6?'Again':'Watch'},
 meter(){if(!G)return['',0];const t=G.t,m=s=>`${Math.floor(s/60)}:${String(Math.floor(s%60)).padStart(2,'0')}`;return t<IN?[`Totality in ${m(Math.ceil(IN-t))}`,t/IN]:t<OUT?[`Totality · ${m(OUT-t)} left`,1-(t-IN)/(OUT-IN)]:['The moon moves on',(t-OUT)/(END-OUT)]},
 camera(dt,pos,look){if(!G)return;const e=eye(),yaw=Math.PI/2+G.lx,pitch=.015+G.ly;pos.set(e.x,e.y,e.z);look.set(e.x-Math.sin(yaw)*Math.cos(pitch)*10,e.y+Math.sin(pitch)*10,e.z-Math.cos(yaw)*Math.cos(pitch)*10)}}}
