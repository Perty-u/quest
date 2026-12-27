const m=require('mespeak');const fs=require('fs');
m.loadConfig(require('mespeak/src/mespeak_config.json'));m.loadVoice(require('mespeak/voices/en/en-rp.json'));
const L={look:"dont, look, away",see:"I see you",behind:"behind you",closer:"come closer",here:"you should not have come",stay:"stay with us",breath:"can you hear it breathing",eyes:"close your eyes",run:"run",still:"we are still here",quiet:"be quiet. he hears you",out:"no one gets out"};
for(const k in L){const b=m.speak(L[k],{rawdata:'buffer',speed:k=='run'?80:105,pitch:35,variant:'f5',wordgap:3});fs.mkdirSync('v',{recursive:true});fs.writeFileSync('v/'+k+'.wav',Buffer.from(b));console.log(k,b.length)}
