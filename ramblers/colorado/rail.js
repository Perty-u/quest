/* The narrow gauge. It runs up to Silverton and backs down to Durango all day long, and you can climb on at either end. */
import{THREE,Rig}from'./engine.js';
import{R0,Rider}from'./models.js';
import*as L from'./layout.js';
const{clamp,lerp,RAIL}=L,wrap=a=>Math.atan2(Math.sin(a),Math.cos(a)),hyp=Math.hypot;
export function Steam(O){ /* O: scene, land(x,z), puff, sfx(name,v), pop(a,b), over(i), bail(x,y,z,yaw,speed) */
const S_=[0];for(let i=1;i<RAIL.length;i++)S_.push(S_[i-1]+hyp(RAIL[i][0]-RAIL[i-1][0],RAIL[i][1]-RAIL[i-1][1]));const LEN=S_[S_.length-1],Y=RAIL.map(p=>O.land(p[0],p[1])+.3);for(let k=0;k<4;k++)for(let i=1;i<Y.length-1;i++)Y[i]=Math.max(O.land(...RAIL[i])+.26,(Y[i-1]+Y[i]*2+Y[i+1])/4);
const at=s=>{s=clamp(s,0,LEN-.01);let i=1;while(S_[i]<s)i++;const t=(s-S_[i-1])/(S_[i]-S_[i-1]);return[lerp(RAIL[i-1][0],RAIL[i][0],t),lerp(Y[i-1],Y[i],t),lerp(RAIL[i-1][1],RAIL[i][1],t)]};
const A=18.6,B=LEN-1.5;let r=null,me=null,s=A,v=0,dir=1,wait=6,roll=0,ch=0,sm=0,G=null,T=0;
const F=new THREE.Vector3(),U=new THREE.Vector3(),R=new THREE.Vector3(),M=new THREE.Matrix4();
function build(){if(r)return;const d=R0.steam();r=new Rig(d.g,d.bones,{hull:.02});r.gap=d.gap;O.scene.add(r.group);me=new Rider('peter');const p=me.p;p.hip.set(0,.25,0);p.lean=-.05;p.fl.set(-.16,-.10,-.62);p.fr.set(.16,-.10,-.62);p.hl.set(-.34,.22,.12);p.hr.set(.36,1.2,-.1);me.snap();me.g.matrixAutoUpdate=false;me.g.visible=false;O.scene.add(me.g)}
function place(){for(let k=0;k<4;k++){const c=s-r.gap[k],h=[1.6,.9,1.9,1.9][k],a=at(c+h),b=at(c-h);F.set(b[0]-a[0],b[1]-a[1],b[2]-a[2]).normalize();U.set(0,1,0);R.crossVectors(U,F).normalize();U.crossVectors(F,R);r.bones[k].makeBasis(R,U,F).setPosition((a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2)}
 [-1.5,-.5,.5].forEach((z,i)=>{r.bones[4+i].makeRotationX(-roll/.42).setPosition(0,.44,z).premultiply(r.bones[0])});if(me.g.visible){M.copy(r.bones[2]);U.set(0,2.74,-.4).applyMatrix4(M);if(dir<0){const q=new THREE.Matrix4().makeRotationY(Math.PI);M.multiply(q)}me.g.matrix.copy(M).setPosition(U);me.g.matrixWorldNeedsUpdate=true}}
function run(dt,push){const want=(push?15:8.5)*Math.min(1,Math.max(.12,(dir>0?B-s:s-A)/18));v+=clamp(want-v,-9*dt,2.6*dt);s+=v*dir*dt;roll+=v*dir*dt;if((ch-=v*dt)<0){ch=1.5;const e=at(s+1);O.puff(e[0],e[1]+4.2,e[2],{s:.8,v:.5,vy:3.2,g:-1,c:push?0xb9b4bc:0xe9e6ea,l:2.2,grow:1.5,a:.8});O.sfx('chuff',G?1:.3)}return dir>0?s>B-.6:s<A+.6}
return{at,LEN,
 update(dt,px,pz){T+=dt;const e=at(s),near=!!G||hyp(e[0]-px,e[2]-pz)<330;if(near)build();if(r)r.group.visible=near;if(!G){if(wait>0){wait-=dt;v=0;if(wait<=0&&near&&hyp(e[0]-px,e[2]-pz)<160)O.sfx('toot')}else if(run(dt,false)){dir*=-1;wait=9;v=0}}if(near&&r)place()},
 start(i){build();dir=i?-1:1;s=i?B:A;v=0;G={t:0,cam:null};me.g.visible=true;O.sfx('toot');place()},
 stop(){const e=at(s-r.gap[2]);G=null;me.g.visible=false;wait=7;return{x:e[0],y:e[1],z:e[2]}},
 step(dt,ix,iy,boost){if(!G)return null;G.t+=dt;if(G.t>1.4&&run(dt,boost)){const i=dir>0?1:0;dir*=-1;v=0;O.over(i);return null}me.p.hr.y=1.2+(Math.sin(G.t*4)>0&&G.t%7<2?.7:0);me.ease(dt,8);const e=at(s-r.gap[2]),q=at(s-r.gap[2]+dir*2);return{x:e[0],y:e[1]+2.7,z:e[2],yaw:Math.atan2(-(q[0]-e[0]),-(q[2]-e[2])),speed:v}},
 press(){if(!G||G.t<.6)return;const e=at(s-r.gap[2]),q=at(s-r.gap[2]+dir*2),yaw=Math.atan2(-(q[0]-e[0]),-(q[2]-e[2])),sp=v;O.bail(e[0],e[1]+3.4,e[2],yaw,sp)},
 get on(){return!!G},label:()=>'Jump off',meter:()=>[`${Math.round(v*2.237)} mph · ${Math.round(dir>0?B-s:s-A)} m to ${dir>0?'Silverton':'Durango'}`,clamp((dir>0?s-A:B-s)/(B-A),0,1)],
 camera(dt,pos,look){const c=s-r.gap[2],e=at(c),q=at(c+dir*6),yaw=Math.atan2(-(q[0]-e[0]),-(q[2]-e[2]));if(G.cam===null)G.cam=yaw;G.cam+=wrap(yaw-G.cam)*Math.min(1,dt*2);const a=G.cam+.42,d=15;pos.set(e[0]+Math.sin(a)*d,e[1]+8.4,e[2]+Math.cos(a)*d);look.set(e[0]-Math.sin(G.cam)*7,e[1]+2.4,e[2]-Math.cos(G.cam)*7)}}}
