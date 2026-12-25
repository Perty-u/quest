/* Everyone in one world: no rooms, no accounts, no names, no chat. Only where you are and what you are riding goes out.
   It travels through free public message relays (MQTT over a secure WebSocket), so it works across phones, computers and headsets,
   and players never connect to each other directly. Every message goes to both relays, so one of them being down splits nobody.
   The relays are open to anyone, so nothing that arrives is trusted: the game checks every field.
   Multi(topic, getState) -> {join(), leave(), on, peers: Map(id -> state), state: 'off'|'joining'|'on'|'lost'} */
export function Multi(topic,get,o={}){
 const URLS=o.urls||['wss://broker.emqx.io:8084/mqtt','wss://broker.hivemq.com:8884/mqtt'],MAX=24,GONE=9000;
 const id=Array.from(crypto.getRandomValues(new Uint8Array(6)),b=>(b%36).toString(36)).join(''),enc=new TextEncoder(),dec=new TextDecoder(),peers=new Map();
 let links=[],beat=0,n=0,last='',lastAt=0,on=false;
 const str=s=>{const b=enc.encode(s);return[b.length>>8,b.length&255,...b]};
 const packet=(type,body)=>{const h=[type];let l=body.length;do{let d=l%128;l=l/128|0;h.push(l?d|128:d)}while(l);return new Uint8Array([...h,...body])};
 function link(url){const L={url,ws:null,up:false,buf:new Uint8Array(0),wait:1000,timer:0,ping:0};
  const open=()=>{if(!on)return;let ws;try{ws=new WebSocket(url,'mqtt')}catch(e){return retry()}L.ws=ws;ws.binaryType='arraybuffer';L.buf=new Uint8Array(0);
   ws.onopen=()=>ws.send(packet(0x10,[...str('MQTT'),4,2,0,30,...str('rb-'+id)]));
   ws.onmessage=e=>{const a=new Uint8Array(e.data),b=new Uint8Array(L.buf.length+a.length);b.set(L.buf);b.set(a,L.buf.length);L.buf=b;read(L)};
   ws.onclose=()=>{if(L.ws!==ws)return;L.up=false;retry()};ws.onerror=()=>{}};
  const retry=()=>{clearTimeout(L.timer);if(!on)return;L.timer=setTimeout(open,L.wait);L.wait=Math.min(30000,L.wait*2)};
  L.open=open;return L}
 function read(L){for(;;){const b=L.buf;let i=1,len=0,m=1,d;do{if(i>=b.length||i>4)return;d=b[i++];len+=(d&127)*m;m*=128}while(d&128);if(len>4096){L.ws.close();return}if(b.length<i+len)return;
   const type=b[0]>>4,body=b.subarray(i,i+len);L.buf=b.slice(i+len);
   if(type===2){if(body[1]){L.ws.close();return}L.ws.send(packet(0x82,[0,1,...str(topic),0]))}
   else if(type===9){L.up=true;L.wait=1000;last=''}
   else if(type===3){const t=(body[0]<<8|body[1])+2;let q;try{q=JSON.parse(dec.decode(body.subarray(t)))}catch(e){continue}hear(q)}}}
 function hear(q){if(!q||typeof q.i!=='string'||!/^[0-9a-z]{6}$/.test(q.i)||q.i===id||!Number.isFinite(q.n))return;
  const p=peers.get(q.i);if(p&&q.n<=p.n)return;/* the second relay's copy, or a late one */
  if(q.bye){if(p){p.n=q.n;p.gone=true}return}
  if(!p&&peers.size>=MAX)return;peers.set(q.i,{...q,at:performance.now()})}
 const say=msg=>{const body=packet(0x30,[...str(topic),...enc.encode(JSON.stringify(msg))]);for(const L of links)if(L.up&&L.ws.readyState===1&&L.ws.bufferedAmount<20000)L.ws.send(body)};
 function tick(){const now=performance.now();for(const[k,p]of peers)if(now-p.at>(p.gone?2000:GONE))peers.delete(k);
  for(const L of links)if(L.up&&now-L.ping>15000){L.ping=now;if(L.ws.readyState===1)L.ws.send(new Uint8Array([0xc0,0]))}
  const s=get();if(!s)return;const j=JSON.stringify(s);/* ten times a second while moving, once a second standing still */if(j===last&&now-lastAt<1000)return;last=j;lastAt=now;say({i:id,n:++n,...s})}
 const api={id,peers,get on(){return on},
  get state(){return!on?'off':links.some(L=>L.up)?'on':links.some(L=>L.wait>2000)?'lost':'joining'},
  join(){if(on)return;on=true;links=URLS.map(link);links.forEach(L=>L.open());beat=setInterval(tick,100)},
  leave(){if(!on)return;say({i:id,n:++n,bye:1});on=false;clearInterval(beat);for(const L of links){clearTimeout(L.timer);try{L.ws.close()}catch(e){}}links=[];peers.clear()}};
 addEventListener('pagehide',()=>api.leave());
 return api}
