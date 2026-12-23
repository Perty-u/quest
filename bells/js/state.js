/* The saved voyage (G), the numbers it adds up to (ST), and what is on the water right now (S) */
import{clamp,hyp}from'./util.js';import{PORTS}from'./world.js';import{DIFF,PERKS,WEAPONS,CREW,SIDE}from'./data.js';
export const KEY='seven-bells-1',PREF='seven-bells-prefs';
export const fresh=(diff='normal')=>({v:1,diff,gold:0,lvl:1,xp:0,pend:0,wpn:{broad:1},perks:{},yard:{hull:0,guns:0,powder:0,sails:0,bell:0},crew:[],bells:[],bell:-1,main:{c:0,s:0,st:{}},side:{},sided:[],job:null,jobN:0,track:'main',lamps:[],ports:[],sights:[],ships:[],storms:{},maps:[],dug:[],mer:{},tips:{},seen:{},log:[],liv:0,kills:0,sunk:0,time:0,day:.4,port:0,won:0,tries:{},hp:0,x:PORTS[0].dx+8,z:PORTS[0].dz+14,way:null,fog:''});
export let G=fresh();export const setG=g=>{G=g;ST=stats()};
export const prefs=Object.assign({music:1,sound:1,shake:1,zoom:1,best:0},read(PREF)||{});
function read(k){try{return JSON.parse(localStorage.getItem(k))}catch(e){return null}}
export const savePrefs=()=>{try{localStorage.setItem(PREF,JSON.stringify(prefs))}catch(e){}};
/* a voyage kept by the page host across an update counts too */
export const load=()=>{const d=globalThis.claude?.hot?.data;const g=d&&d.v===1&&d.main?d:read(KEY);return g&&g.v===1?Object.assign(fresh(),g):null};
export function save(){if(S.mode!=='story'||!S.started)return;G.hp=ship.hp;G.x=ship.x;G.z=ship.z;G.fog=fogOut();try{localStorage.setItem(KEY,JSON.stringify(G))}catch(e){}}
try{globalThis.claude?.hot?.snapshot(()=>{save();return S.mode==='story'?G:null})}catch(e){}

/* chart fog: 48 x 48 squares you have been near */
export const FN=48,fog=new Uint8Array(FN*FN);export const fogIn=s=>{for(let i=0;i<fog.length;i++)fog[i]=s&&s[i]==='1'?1:0},fogOut=()=>fog.join('');

const keep=k=>{let s=0;for(const q of SIDE)if(G.sided.includes(q.id)&&q.keep[2]===k)s+=q.keep[3];return s},has=k=>CREW.some((c,i)=>c[3]===k&&G.crew.includes(i));
export{keep as kept};
export const D=()=>DIFF[G.diff]||DIFF.normal;
export function stats(g=G){const p=k=>g.perks[k]||0,y=g.yard;return{
 hp:Math.round(100+[0,35,75,120,175,245][y.hull]+25*p('oak')+(has('hp')?30:0)+keep('hp')),dmg:[1,1.2,1.4,1.65,1.9,2.2][y.powder]*(1+.12*p('powder'))*(has('dmg')?1.1:1)*(1+keep('dmg')),
 spd:24*(1+.07*y.sails+.06*p('copper')+(has('spd')?.08:0)+keep('spd')),turn:4.2+.5*y.sails,rate:Math.pow(.92,p('match'))*(has('rel')?.9:1),rng:1+.1*p('long')+keep('rng'),guns:3+y.guns,
 mend:(1+1.3*p('carp')+keep('mend'))*(has('mend')?2:1)*(DIFF[g.diff]||DIFF.normal).heal,mag:9+5*p('lode')+keep('mag'),loot:1+.2*p('ledger'),cool:Math.pow(.88,p('tide'))*(1-keep('cool')),
 bellR:19*(y.bell>0?1.2:1)*(y.bell>2?1.25:1),bellCd:26*(y.bell>1?.8:1)*(y.bell>2?.85:1),ram:p('iron')*5*(1+.2*y.hull),burn:keep('burn'),see:has('see')}}
export let ST=stats();export const restat=()=>{const o=ST.hp;ST=stats();if(ST.hp>o)ship.hp+=ST.hp-o;ship.hp=Math.min(ship.hp,ST.hp)};
export const xpNeed=()=>9+G.lvl*7;

export const ship={x:0,z:0,vx:0,vz:0,a:0,roll:0,hp:100,hit:0,calm:9,inv:0,boost:0,boostCd:0,bellCd:0,shield:0,slow:0,bank:0};
export const S={mode:'title',started:false,paused:false,time:0,dead:0,foes:[],shots:[],orbs:[],shells:[],mines:[],kegs:[],loot:[],parts:[],zaps:[],nums:[],queue:[],spouts:[],cloud:null,boss:null,sea:0,night:0,storm:0,heat:0,shake:0,flash:0,docked:-1,spawnT:3,cam:{x:0,z:0},run:null,cd:{},circle:null,fill:0,beam:0,freeze:0,win:0,friends:[],talk:null};
export const clearSea=()=>{for(const k of['foes','shots','orbs','shells','mines','kegs','loot','parts','zaps','nums','queue','spouts','friends'])S[k]=[];S.boss=null;S.cloud=null;S.circle=null;S.fill=0};
export const dS=o=>hyp(o.x-ship.x,o.z-ship.z);
export const addGold=n=>{G.gold+=n};
/* hooks the menus fill in */
export const UI={say(){},talk(){},pop(){},hud(){},card(){}};
