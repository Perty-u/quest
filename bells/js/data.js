/* Everything you can read, buy, fight or be told. Numbers and words live here; behaviour lives in the other files */
import{PORTS,LAMPS}from'./world.js';
export const REV='Rev 3';

/* ===== difficulty: bullet speed, damage taken, how many enemies, enemy hull, healing, how often they fire, gold lost, shots per volley ===== */
export const DIFF={easy:{n:'Easy',d:'Slow shots, a tough ship, and nothing lost if you sink',bs:.7,dm:.42,num:.8,hp:.72,heal:2.4,cd:1.4,loss:0,vol:.7,core:.75},
 normal:{n:'Normal',d:'A fair fight. Weave and you will be fine',bs:.94,dm:.76,num:1,hp:1,heal:1.2,cd:1.06,loss:.1,vol:1,core:.95},
 hard:{n:'Hard',d:'The full bullet storm',bs:1.14,dm:1.3,num:1.35,hp:1.15,heal:.8,cd:.86,loss:.2,vol:1.3,core:1.1}};

/* ===== foes. hp in cannonballs, r hull size, sp speed, rng gun range, cd seconds between volleys ===== */
export const FOES={
 cutter:{n:'Cutter',hp:3,r:2.2,sp:15,ai:'circle',orb:17,rng:36,cd:3,xp:2,gold:3},
 gunboat:{n:'Gunboat',hp:4,r:2.4,sp:12.5,ai:'stalk',orb:22,rng:40,cd:3.4,xp:3,gold:4},
 brig:{n:'Brig',hp:8,r:3.1,sp:10.5,ai:'circle',orb:20,rng:40,cd:3.4,xp:5,gold:8},
 frigate:{n:'Frigate',hp:15,r:4,sp:9.4,ai:'circle',orb:22,rng:42,cd:3.6,xp:9,gold:14},
 fireship:{n:'Fire ship',hp:3,r:2.4,sp:17.5,ai:'ram',xp:3,gold:3},
 ketch:{n:'Bomb ketch',hp:7,r:3,sp:7.5,ai:'stalk',orb:33,rng:52,cd:3.3,xp:6,gold:9},
 layer:{n:'Mine layer',hp:6,r:2.7,sp:15,ai:'flee',rng:62,cd:1.7,xp:5,gold:8},
 ghost:{n:'Ghost ship',hp:7,r:3.1,sp:12,ai:'circle',orb:19,rng:38,cd:3,xp:6,gold:8},
 xebec:{n:'Xebec',hp:10,r:3.3,sp:15,ai:'circle',orb:19,rng:38,cd:2.9,xp:7,gold:11},
 junk:{n:'War junk',hp:18,r:4,sp:8.4,ai:'stalk',orb:23,rng:44,cd:3.8,xp:10,gold:15},
 galleass:{n:'Galleass',hp:20,r:4.3,sp:10,ai:'charge',orb:22,rng:42,cd:3.6,xp:11,gold:17},
 turtleship:{n:'Turtle ship',hp:26,r:3.8,sp:8,ai:'stalk',orb:16,rng:34,cd:3,xp:13,gold:20},
 clock:{n:'Clockwork cutter',hp:6,r:2.6,sp:14,ai:'circle',orb:18,rng:38,cd:2.6,xp:5,gold:8},
 dial:{n:'Sundial',hp:11,r:2.3,sp:4,ai:'drift',rng:46,cd:3.1,xp:7,gold:10},
 shark:{n:'Shark',hp:2,r:1.7,sp:21,ai:'bite',xp:1,gold:1,beast:1},
 serpent:{n:'Sea serpent',hp:14,r:2.2,sp:17,ai:'serpent',rng:42,cd:2.7,xp:10,gold:12,beast:1},
 hopper:{n:'Leaper',hp:12,r:3.6,sp:17,ai:'leap',xp:10,gold:15,beast:1},
 lurker:{n:'Lurker',hp:18,r:5,sp:15,ai:'lurk',xp:16,gold:30,beast:1},
 galleon:{n:'Treasure galleon',hp:18,r:4.4,sp:12,ai:'flee',rng:36,cd:3,xp:14,gold:55},
 turret:{n:'Shore gun',hp:6,r:2.2,rng:38,cd:2.5,xp:3,gold:5,land:1,ai:'land'},
 mortar:{n:'Shore mortar',hp:8,r:2.4,rng:48,cd:3.5,xp:5,gold:8,land:1,ai:'land'},
 /* bosses and their parts */
 toll:{n:'The Tollkeeper',hp:70,r:7.2,sp:3.4,ai:'toll',boss:1},
 nacre:{n:'Fort Nacre',hp:120,r:7.4,sp:0,ai:'nacre',boss:1,land:1},pearl:{n:'Pearl gun',hp:20,r:2.5,rng:52,cd:2.6,ai:'pearl',part:1,gold:6,xp:4,land:1},
 orrery:{n:'The Orrery',hp:170,r:6.8,sp:0,ai:'orrery',boss:1,land:1},planet:{n:'Planet',hp:17,r:2,ai:'planet',part:1,gold:6,xp:5},
 rime:{n:'Rimeback',hp:330,r:8.4,sp:15,ai:'rime',boss:1,beast:1},
 root:{n:'The Rootmother',hp:520,r:5.6,sp:2.6,ai:'root',boss:1,beast:1},arm:{n:'Root',hp:27,r:2.6,ai:'arm',part:1,gold:4,xp:4,beast:1},
 furnace:{n:'Old Furnace',hp:1250,r:10.6,sp:4.8,ai:'furnace',boss:1,beast:1},
 magpie:{n:'Captain Vane, the Magpie',hp:2100,r:4.4,sp:16,ai:'magpie',boss:1},
 tide:{n:'The Black Tide',hp:2700,r:6.4,sp:10.5,ai:'tide',boss:1}};
/* who sails where: [type, how common] and how tough each sea is */
export const ZONE=[
 {hp:1,dm:1,cap:6,tab:[['cutter',6],['gunboat',4],['brig',2],['shark',2]]},
 {hp:1.7,dm:1.25,cap:7,tab:[['gunboat',3],['xebec',3],['fireship',3],['brig',3],['shark',3],['layer',2]]},
 {hp:2.4,dm:1.45,cap:8,tab:[['clock',7],['dial',4],['gunboat',2],['xebec',1]]},
 {hp:3.1,dm:1.65,cap:7,tab:[['frigate',4],['hopper',3],['shark',3],['ketch',2],['brig',2]]},
 {hp:4,dm:1.85,cap:8,tab:[['ghost',5],['serpent',3],['shark',2],['layer',2],['turtleship',2]]},
 {hp:5,dm:2.05,cap:8,tab:[['fireship',4],['ketch',4],['junk',4],['serpent',2],['galleass',2]]},
 {hp:6.2,dm:2.3,cap:8,tab:[['frigate',4],['galleass',3],['xebec',4],['turtleship',2],['fireship',2]]},
 {hp:7.2,dm:2.5,cap:8,tab:[['ghost',6],['frigate',3],['serpent',2]]},
 {hp:1.6,dm:1.3,cap:6,tab:[['brig',4],['shark',3],['cutter',2],['frigate',1],['hopper',2],['ghost',1]]}];

/* ===== weapons that fire themselves. each entry says what the next level does ===== */
export const WEAPONS={
 broad:{n:'Broadside',i:'cannon',d:'Cannons on both sides fire at whatever is alongside',up:['','One more gun a side','Shots skip off the water and fly on','One more gun a side, faster reload','Every volley fires twice'],lore:'The way to win a sea fight for three hundred years: get alongside, fire everything.'},
 bow:{n:'Bow chasers',i:'bow',d:'Long guns that fire at anything ahead of you',up:['','Two shots at once','Hits harder, skips off the water','Three shots at once','Goes through everything'],lore:'For the ship that is running away. Point and be patient.'},
 swivel:{n:'Swivel guns',i:'swivel',d:'Small, quick guns that hit the nearest enemy, any direction',up:['','Fires faster','Hits harder','Fires at two enemies','A steady stream of shot'],lore:'Mounted on the rail and aimed by hand. Loud for their size.'},
 mortar:{n:'Mortar',i:'mortar',d:'Lobs a shell into the thick of them. Big blast',up:['','Bigger blast','Two shells','Hits much harder','Three shells'],lore:'It throws a bomb up so that it can come down.'},
 keg:{n:'Powder kegs',i:'keg',d:'Rolls barrels off the stern. Lead enemies over them',up:['','Two barrels at a time','Bigger blast','Three barrels, dropped more often','Barrels scatter small bombs'],lore:'Never look back to see if it worked. You will hear it.'},
 rocket:{n:'Fire arrows',i:'rocket',d:'A rack of rockets that chase enemies down',up:['','Two more rockets','Hits harder','Three more rockets','Ten rockets that set ships alight'],lore:'Korea\'s hwacha, 1409: a cart that fired a hundred rocket arrows at once.'},
 rod:{n:'Lightning rod',i:'bolt',d:'Lightning that jumps from ship to ship',up:['','Jumps to one more ship','Hits harder','Strikes more often, jumps further','Jumps to six ships'],lore:'Benjamin Franklin put up the first one in 1752. He did not aim his.'},
 mirror:{n:'Burning mirror',i:'mirror',d:'A sweeping sunbeam that burns what it touches. Weaker at night',up:['','Burns hotter','Longer beam','Turns faster, burns hotter','Two beams'],lore:'Archimedes is said to have burned a fleet this way. Nobody has made it work since.'},
 greek:{n:'Greek fire',i:'flame',d:'Flame all around the ship. Get close',up:['','Burns hotter','Reaches further','Sets ships alight','A ring of white fire'],lore:'Byzantium\'s secret weapon. It burned on water, and the recipe is lost.'}};
export const PERKS={
 oak:{n:'Thick oak',i:'hull',d:'+25 hull, and patches you up now',max:5},copper:{n:'Copper bottom',i:'sail',d:'Sail 6% faster',max:4},match:{n:'Quick match',i:'match',d:'All guns fire 8% faster',max:5},
 powder:{n:'Fine powder',i:'powder',d:'All guns hit 12% harder',max:5},long:{n:'Long guns',i:'scope',d:'Guns reach 10% further',max:3},lode:{n:'Lodestone',i:'magnet',d:'Coins and barrels float to you from further away',max:3},
 carp:{n:'Carpenter\'s mate',i:'wheel',d:'The hull mends faster',max:4},tide:{n:'Tide tables',i:'bell',d:'Boost and bell come back 12% sooner',max:4},ledger:{n:'Good ledger',i:'coin',d:'Earn 20% more doubloons',max:3},iron:{n:'Iron ram',i:'ram',d:'Ramming at speed hurts them, not you',max:3}};
export const SLOTS=5;

/* ===== the shipyard ===== */
export const YARD={
 hull:{n:'Hull',i:'hull',d:'A bigger, tougher ship',max:5,c:[45,130,320,700,1400],e:['+35 hull','+40 hull, a third mast','+45 hull','+55 hull','+70 hull, a great ship']},
 guns:{n:'Gun deck',i:'cannon',d:'One more cannon on each side',max:4,c:[60,190,520,1200],e:['4 guns a side','5 guns a side','6 guns a side','7 guns a side']},
 powder:{n:'Powder room',i:'powder',d:'Everything hits harder',max:5,c:[50,140,340,760,1500],e:['+20% damage','+20% damage','+25% damage','+25% damage','+30% damage']},
 sails:{n:'Sails',i:'sail',d:'Faster, and quicker to turn',max:4,c:[45,130,360,850],e:['+7% speed','+7% speed','+7% speed','+7% speed']},
 bell:{n:'Bell frame',i:'bell',d:'Your bell rings wider and more often',max:3,c:[90,340,980],e:['20% wider','20% sooner','30% wider, 15% sooner']}};

/* ===== seven bells, seven powers. Every one of them clears the shots around you ===== */
export const BELLS=[
 {n:'Greywick\'s bell',p:'Clear Water',d:'Clears every shot near you and shoves ships away',c:'#ffd25e'},
 {n:'The pearl bell',p:'Pearl Shell',d:'Clears shots, then nothing can hurt you for 5 seconds',c:'#ffb7c8'},
 {n:'The noon bell',p:'Noon',d:'Clears shots, then slows everyone else for 6 seconds',c:'#8dfff0'},
 {n:'The frost bell',p:'Deep Freeze',d:'Clears shots and locks nearby ships in ice',c:'#bfe9ff'},
 {n:'The root bell',p:'Deep Grasp',d:'Clears shots, and tentacles seize the nearest ships',c:'#b8e07a'},
 {n:'The cinder bell',p:'Fire Rain',d:'Clears shots and brings burning rock down on your enemies',c:'#ff9a4a'},
 {n:'The Magpie\'s bell',p:'All Guns',d:'Clears shots and fires every gun in every direction',c:'#ff6a5a'}];
export const BOSSES=[
 {k:'toll',at:[18,-112],who:'He takes a cut of everything, bells included',tip:'Circle him and slip between the streams'},
 {k:'nacre',at:[446,164],who:'The wreckers\' reef fort',tip:'Four pearl guns shield the keep. Break them first'},
 {k:'orrery',at:[214,414],who:'A brass machine that thinks it is the sky',tip:'Sink the planets, then hit the sun'},
 {k:'rime',at:[-206,424],who:'The whale that swallowed winter',tip:'Leave the red circle before he lands'},
 {k:'root',at:[-446,150],who:'What the Tangle grew around',tip:'Cut the roots and she will surface'},
 {k:'furnace',at:[-392,-320],who:'The island that swims',tip:'When he hides in his shell, keep well away'},
 {k:'magpie',at:[392,-326],who:'She has your last bell',tip:'When a red lane appears, get out of it'},
 {k:'tide',at:[0,-400],who:'Flagship of the drowned fleet',tip:'Find the gaps. Ring your bell when there are none'}];

/* ===== people. faces are drawn from these ===== */
export const FOLK={
 quill:{n:'Edda Quill',r:'harbourmaster of Greywick',skin:'#e8b894',hair:'#d9d4cc',coat:'#2f5f86',style:'bun',old:1,hat:'cap'},
 vane:{n:'Captain Vane',r:'of the Magpie',skin:'#d99a72',hair:'#7a2418',coat:'#b32a2a',style:'long',hat:'tricorn',hatc:'#23222c'},
 finch:{n:'Dr. Finch',r:'naturalist, Shellhaven',skin:'#8a5a3c',hair:'#2a211e',coat:'#5a8f5a',style:'short',specs:1,hat:'straw'},
 orsola:{n:'Orsola Brass',r:'clockmaker, Meridian',skin:'#c98a62',hair:'#3a2a24',coat:'#2f8f84',style:'bun',specs:1,lens:1},
 auk:{n:'Sister Auk',r:'of Icehollow',skin:'#f0c8ac',hair:'#e8e2d4',coat:'#dfe9ee',style:'hood',hoodc:'#6f8fa8'},
 wren:{n:'Old Wren',r:'of Mirehold',skin:'#b07a54',hair:'#8f8a80',coat:'#6a5a3c',style:'wild',old:1,beard:1},
 bruna:{n:'Bruna',r:'smith, Ashlamp',skin:'#a8653f',hair:'#1f1a1c',coat:'#7a3a2a',style:'short',scarf:'#ff9a4a'},
 pell:{n:'Pell',r:'keeper of the Gannet Stair',skin:'#e2ae86',hair:'#c0692f',coat:'#4a6f9a',style:'short',beard:1,hat:'cap'},
 rosa:{n:'Rosa',r:'baker, Greywick',skin:'#d9a07a',hair:'#4a2a1e',coat:'#e9e0cc',style:'bun',scarf:'#d2573c'},
 dunstan:{n:'Dunstan',r:'of Hob\'s Landing',skin:'#e8b894',hair:'#8a6a3a',coat:'#8a5a34',style:'short',beard:1},
 nerine:{n:'Nerine',r:'who lives below the dock',skin:'#9fd6c0',hair:'#c0492f',coat:'#2fa38c',style:'long'},
 admiral:{n:'Admiral Marr',r:'of the drowned fleet',skin:'#7fc9bf',hair:'#cfeee6',coat:'#1f4a5a',style:'short',beard:1,hat:'tricorn',hatc:'#1c3a48',ghost:1},
 ines:{n:'Inés',r:'gunner',skin:'#b87a52',hair:'#1f1816',coat:'#c94a35',style:'long',scarf:'#ffd25e'},
 tomas:{n:'Tomás',r:'carpenter',skin:'#d99a72',hair:'#6a4424',coat:'#8a6a3c',style:'short',beard:1},
 kofi:{n:'Kofi',r:'lookout',skin:'#6b442c',hair:'#17110f',coat:'#3f7fa8',style:'short'},
 mirela:{n:'Mirela',r:'bosun',skin:'#efc29c',hair:'#d9b45a',coat:'#5a4a7a',style:'bun'},
 baptiste:{n:'Baptiste',r:'navigator',skin:'#8f5f42',hair:'#2a1f1a',coat:'#e0a53a',style:'short',hat:'straw'},
 shen:{n:'Shen',r:'powder master',skin:'#e6b48c',hair:'#1a1618',coat:'#a43d2a',style:'bun'}};
/* castaways who join: [who, sea spot, bonus key, what it does, what they say] */
export const CREW=[
 ['ines',120,18,'rel','All guns fire 10% faster','Nine days on a raft. I counted every ship that did not stop. Thank you for being bad at counting.'],
 ['tomas',352,24,'mend','The hull mends twice as fast','Your ship is held together with paint. I can fix that. The holding, not the paint.'],
 ['kofi',84,410,'see','Castaways, treasure and sights show on your map','I can see further than anyone. That is how I ended up on a raft. I went for a closer look.'],
 ['mirela',-246,280,'hp','30 more hull','Is there soup? If there is soup, I will work for soup.'],
 ['baptiste',-300,190,'spd','8% more speed','I am a navigator. I was not lost. The raft was lost.'],
 ['shen',-196,-330,'dmg','All guns hit 10% harder','I make things explode. The last ship did not ask enough questions about that.']];

const P=i=>[PORTS[i].dx,PORTS[i].dz];
/* ===== the main story ===== */
export const STORY=[
 {t:'The Night the Bells Stopped',sea:0,steps:[
  {k:'loot',n:'Scoop up the floating barrels',at:[44,76],num:3,say:[['quill','You\'re awake. Good. Somebody stole the bell.'],['quill','Take the ship out and scoop up what the tide left us. Drag to steer.']],pad:'Left stick steers'},
  {k:'sink',n:'Sink the raiders',foes:[['cutter',74,44],['cutter',84,54]],say:[['quill','Raiders. Get them beside you. Your guns do the rest.']]},
  {k:'dock',p:0,xp:1,n:'Dock at Greywick',say:[['quill','Nicely done. Come in to the yellow ring and we\'ll talk.']],done:[['quill','All seven bells went quiet last night. One on every sea.'],['quill','Now the tide comes in and won\'t go out. You see the problem.']]},
  {k:'buy',n:'Buy something at the shipyard',p:0},
  {k:'visit',n:'Light the Old Lamp',pts:[[62,-24]],lamp:0,act:'Lighting the lamp',t:1.4,say:[['quill','Now light the Old Lamp, so people can see what\'s coming.']],done:[['vane','Pretty light. I have your bell, by the way.'],['vane','Go home, captain. Some things ought to stay quiet.'],['quill','That was Vane. She sold our bell to the Tollkeeper, north of here.']],cameo:1},
  {k:'boss',i:0,n:'Take the bell from the Tollkeeper',done:[['quill','That\'s our bell! Hang it on the stern and ring it when you\'re in trouble.'],['quill','Six more to go. Dr. Finch in Glass Atoll wrote to me about theirs.']]}]},
 {t:'The Pearl Fort',sea:1,steps:[
  {k:'dock',p:2,n:'Find Dr. Finch at Shellhaven',done:[['finch','Our bell is in the fort. The fort is full of wreckers. It\'s a layered problem.'],['finch','Three guns on the reef watch the way in. Start there.']]},
  {k:'sink',n:'Break the three reef guns',land:1,foes:[['turret',388,24],['turret',398,146],['turret',482,112]],done:[['finch','The way is open. Do mind the pearls. They fire them.']]},
  {k:'boss',i:1,n:'Break Fort Nacre',done:[['finch','There\'s writing inside this bell. "Isolde Marr made me, to bring them home."'],['finch','Home? Bring who home? Ask in Meridian. They write everything down.']]}]},
 {t:'Somebody Stole Noon',sea:2,steps:[
  {k:'dock',p:3,n:'Find Orsola Brass at Noon Street',done:[['orsola','You\'re late. Everyone is late. Without the bell, it hasn\'t been noon since Tuesday.'],['orsola','Our great machine has it. Turn the three sun mirrors and it will wake up and be reasonable.']]},
  {k:'visit',n:'Turn the sun mirrors',pts:[[96,392],[186,444],[268,318]],prop:'mirror',act:'Turning the mirror',t:1.3,done:[['orsola','It is awake. It is not being reasonable.']]},
  {k:'boss',i:2,n:'Stop the Orrery',done:[['orsola','Here it is, written down. Isolde Marr cast seven bells for one fleet. Forty ships.'],['orsola','Her brother was the admiral. The page after that has been torn out.'],['orsola','Try the ice. Things keep, in the ice.']]}]},
 {t:'What the Whale Swallowed',sea:3,steps:[
  {k:'dock',p:4,n:'Find Sister Auk at Icehollow',done:[['auk','The whale ate it. I watched. He looked sorry about it.'],['auk','Ring the three ice chimes and he will come up. He likes them.']]},
  {k:'visit',n:'Ring the ice chimes',pts:[[-172,340],[-240,380],[-150,384]],prop:'chime',act:'Ringing the chime',t:1.1},
  {k:'boss',i:3,n:'Get the bell back from Rimeback',done:[['auk','He\'ll be fine. He\'ll be hungry, but he\'ll be fine.'],['mirela','There\'s a logbook frozen in here, captain. "Fog. Cannot see the Isles. Listening for the bells."'],['mirela','"Listening for the bells." That\'s the last line. It\'s a hundred years old.']]}]},
 {t:'The Cut Ropes',sea:4,steps:[
  {k:'dock',p:5,n:'Find Old Wren at Mirehold',done:[['wren','Three channel lanterns went out. The ones that came on instead aren\'t lanterns.'],['wren','Light the real ones. Ignore anything that waves.']]},
  {k:'visit',n:'Relight the channel lanterns',pts:[[-330,140],[-430,70],[-380,196]],prop:'lantern',act:'Relighting the lantern',t:1.2,guard:['ghost',2]},
  {k:'boss',i:4,n:'Cut the bell free of the Rootmother',done:[['wren','You\'ve read the logbook? Then you should know the rest. My grandmother told me.'],['wren','The bells didn\'t fail that night. Wreckers cut the ropes. Forty ships full of silver, and fog.'],['wren','They only wanted one or two on the rocks. They got all forty.']]}]},
 {t:'Hot Metal',sea:5,steps:[
  {k:'dock',p:6,n:'Find Bruna at Ashlamp',done:[['bruna','Your bells are cracked. I can mend them if the forge is hot. It isn\'t.'],['bruna','Fetch me fire from the mountain. It goes cold in half a minute. Run.']]},
  {k:'visit',n:'Scoop fire from the mountain',pts:[[-306,-196]],act:'Scooping up fire',t:1.1},
  {k:'visit',n:'Run the fire back to Ashlamp',pts:[P(6)],act:'Feeding the forge',t:.6,time:34,cold:'The fire went out. Fetch some more'},
  {k:'boss',i:5,n:'Take the bell from Old Furnace',done:[['vane','Stop. Please. Every bell you ring, they come closer. Haven\'t you noticed the ghosts?'],['vane','I took the bells to keep them quiet. My family has kept them quiet for a hundred years.'],['bruna','She has the last one. She\'ll be in the Shear. She always runs home.']]}]},
 {t:'The Magpie',sea:6,steps:[
  {k:'dock',p:7,n:'Find Pell at the Gannet Stair',done:[['pell','She went through the cliffs an hour ago. Nobody follows her through the cliffs.'],['pell','I\'ve marked the way with buoys. Be quick, or she\'ll be gone.']]},
  {k:'race',n:'Chase Vane through the cliffs',pts:[[262,-262],[300,-276],[322,-312],[356,-286],[366,-318]],time:38},
  {k:'boss',i:6,n:'Beat Captain Vane',done:[['vane','Enough. You win. My great-grandmother cut those ropes.'],['vane','We\'ve been hiding the bells ever since, in case the drowned came back for us.'],['quill','They don\'t want you, girl. They want to go home. They\'re still listening for the bells.'],['vane','...Then we\'d better ring them. All of them. I\'m coming with you.']]}]},
 {t:'Seven Bells',sea:7,steps:[
  {k:'storm',at:[0,-300],T:32,n:'Ride out the storm at the mouth of the Rift',say:[['vane','That\'s the Rift. Forty ships went down there. Mind the big waves. Bow first.']]},
  {k:'boss',i:7,n:'Reach the Black Tide',done:[['admiral','...Bells. I can hear the bells.'],['admiral','Signal the fleet. All ships. We are going home.']]}]}];

/* ===== side quests ===== */
export const SIDE=[
 {id:'grain',p:0,who:'rosa',t:'The Miller\'s Grain',ask:'My grandfather kept the old windmill. Take it one sack of grain, would you? It has been turning on nothing for forty years.',steps:[{k:'visit',n:'Bring grain to the Last Windmill',pts:[[-96,60]],act:'Unloading the grain',t:1.2}],pay:90,keep:['A warm loaf every morning','+20 hull','hp',20]},
 {id:'regatta',p:1,who:'dunstan',t:'The Lantern Regatta',ask:'Six buoys, under half a minute. My record has stood for eleven years and I would hate for you to break it.',steps:[{k:'race',n:'Round the six buoys',pts:[[-40,-96],[14,-74],[36,-32],[2,-14],[-42,-22],[-54,-52]],time:27}],pay:120,keep:['The Regatta Cup','5% more speed','spd',.05]},
 {id:'parrots',p:2,who:'finch',t:'Loose Parrots',ask:'Someone left the cage open. Five of them, all very rude. They are sitting on floating crates and laughing at me.',steps:[{k:'visit',n:'Catch the parrots',pts:[[346,150],[372,50],[418,122],[404,92],[472,98]],prop:'parrot',act:'Coaxing a parrot',t:0}],pay:150,keep:['One parrot stayed','Loot floats to you from further away','mag',5]},
 {id:'comb',p:2,who:'nerine',t:'The Mermaid\'s Comb',ask:'I dropped my comb. It broke in three. You can see the bottom from your boat. I can only see the bottom of your boat.',steps:[{k:'visit',n:'Find the three pieces of the comb',pts:[[372,130],[428,20],[436,68]],prop:'comb',act:'Diving for a piece',t:1}],pay:200,keep:['Nerine\'s blessing','Big waves hurt half as much','wave',1]},
 {id:'clock',p:3,who:'orsola',t:'The Longitude Clock',ask:'This is a sea clock. It keeps Meridian time, so a ship can work out where it is. Take it to Dunstan at Hob\'s Landing. If you are hit four times it will stop, and so will my heart.',steps:[{k:'visit',n:'Carry the sea clock to Hob\'s Landing',pts:[P(1)],act:'Handing over the clock',t:.5,hits:4,cold:'The clock has stopped. Orsola will lend you another'}],pay:280,keep:['A copy of the clock','Boost and bell come back 10% sooner','cool',.1],lore:'John Harrison solved this one. In 1761 his watch crossed to Jamaica and lost about five seconds.'},
 {id:'dive',p:3,who:'orsola',t:'Halley\'s Bell',ask:'We dropped Jupiter in the canal. Also Saturn, and Mars. A Mr. Halley has lent us his diving bell. You lower it, somebody sits in it, and we all hope.',steps:[{k:'visit',n:'Raise the lost planets',pts:[[110,340],[210,350],[150,430]],prop:'planet',act:'Lowering the diving bell',t:1.6}],pay:260,keep:['A small brass Saturn','8% more damage','dmg',.08],lore:'Edmond Halley sat in his own diving bell in 1691, sixty feet down in the Thames, for an hour and a half.'},
 {id:'peng',p:4,who:'auk',t:'Penguins Adrift',ask:'The ice split in the night and four of my penguins went with it. They think it is a holiday. Bring them home before it melts.',steps:[{k:'visit',n:'Pick up the penguins',pts:[[-196,300],[-120,352],[-228,420],[-162,424]],prop:'penguin',act:'Coaxing a penguin aboard',t:0}],pay:300,keep:['One penguin, seasick','+25 hull','hp',25]},
 {id:'whale',p:4,who:'auk',t:'The White Whale',ask:'There is a white whale out past the ice. A man chased her for thirty years. Now he only wants to know she is well. Sail beside her a while.',steps:[{k:'whale',n:'Sail beside the white whale',at:[-60,250],need:12}],pay:260,keep:['A calm heart','The hull mends faster','mend',1]},
 {id:'anne',p:5,who:'wren',t:'A Name for the Dead',ask:'There is a ghost ship that will not lie down. She was the Weeping Anne. Sink her once more, then say her name where she went down.',steps:[{k:'sink',n:'Sink the Weeping Anne',foes:[['ghost',-420,130]],k2:3.2,name:'The Weeping Anne'},{k:'visit',n:'Say her name in the Ship Graveyard',pts:[[178,-124]],act:'Saying her name',t:1.6}],pay:420,keep:['The Anne\'s compass','Guns reach 8% further','rng',.08]},
 {id:'ember',p:6,who:'bruna',t:'Hot Cargo',ask:'This coal came from the mountain and it wants to go to the Obsidian Gate. Don\'t ask. It stays lit for thirty seconds.',steps:[{k:'visit',n:'Carry the coal to the Obsidian Gate',pts:[[-396,-196]],act:'Giving the coal to the Gate',t:.8,time:30,cold:'The coal went cold. Ask Bruna for another'}],pay:460,keep:['A coal that never cools','Your shots burn','burn',1]},
 {id:'kites',p:7,who:'pell',t:'Pell\'s Kites',ask:'I fly kites to see what the storm is thinking. Three of them left. One of them had my sandwich.',steps:[{k:'visit',n:'Bring back the storm kites',pts:[[290,-226],[340,-200],[276,-306]],prop:'comb',act:'Reeling in a kite',t:.8}],pay:480,keep:['A storm kite','Lightning cannot hurt you','bolt',1]}];
/* storm bells: ring one and hold out. the pure bullet-storm part of the voyage */
export const STORMS=[[-52,96,0],[402,196,1],[98,452,2],[-268,340,3],[-452,40,4],[-268,-156,5],[250,-300,6]];
/* ships that mean no harm */
export const SIGHTINGS=[
 {k:'drebbel',n:'Drebbel\'s submarine',c:[30,120],r:26,t:'A Dutchman rowed one of these under the Thames in 1620. It leaked, but only a little.'},
 {k:'paramore',n:'The Paramore',c:[150,60],r:60,t:'Edmond Halley\'s ship, 1698. The first one sent to sea just to measure something: which way compasses lie.'},
 {k:'dhow',n:'A sewn dhow',c:[300,220],r:50,t:'Her planks are stitched together with coconut rope. No nails. She rides the monsoon out and home again.'},
 {k:'caravel',n:'A caravel',c:[40,220],r:60,t:'Small, quick, and able to sail into the wind. That last part changed the map.'},
 {k:'knarr',n:'A Norse knarr',c:[-90,470],r:46,t:'A farm boat, really. One like it carried sheep to North America five hundred years before Columbus.'},
 {k:'canoe',n:'A voyaging canoe',c:[-230,190],r:60,t:'Polynesian navigators crossed the Pacific in these by stars, swells and birds. No chart, no compass.'},
 {k:'treasure',n:'A treasure ship',c:[-180,-60],r:70,t:'Zheng He sailed a fleet of these from China in 1405. Everyone who saw one wrote it down.'},
 {k:'vasa',n:'The Vasa',c:[150,-250],r:46,t:'Sweden\'s finest warship. She sailed about 1,300 metres in 1628, and she is still embarrassed.'}];
export const TREASURE=[[-120,-20],[60,130],[352,-10],[470,150],[222,300],[90,470],[-250,430],[-90,330],[-470,100],[-330,200],[-400,-290],[-240,-330],[250,-340],[410,-250]];
export const MERMAIDS=[[-34,140],[412,38],[-150,220],[-296,20],[206,-176]];
export const JOBNAMES=['Captain Half-Ear','Black Odile','The Dutch Widow','Slow Matthias','Mother Gannet','Kit Cutlass','Bad Weather Bess','Uncle Barnacle'];
export const CARGO=['forty wheels of cheese','a very heavy statue','someone\'s grandmother','the governor\'s piano','a crate of clocks, all wrong','one goose, first class'];
/* first time you meet something, one short line says what it is */
export const TIPS={barrel:['Barrel','Doubloons inside. Sail over it'],crate:['Repair crate','Sail over it to mend your hull'],bottle:['Message in a bottle','A treasure map. Sail over it'],mine:['Mine','Steer around it'],whirl:['The Maelstrom','It spins you round and flings you out'],turret:['Shore gun','It guards this shore. Sink it for gold'],galleon:['Treasure galleon','Full of gold and running. Catch her'],spout:['Waterspout','It pulls you in. Steer wide, or boost away'],roll:['Big wave coming','Point your bow at it. Side-on hurts'],cloud:['Storm cloud','Lightning and rough water underneath'],bell:['Storm bell','Sail up to it to start a bullet storm. Hold out and it pays well'],mermaid:['A mermaid','Come close. She mends ships'],raft:['Castaway','Sail up close to rescue them'],lurker:['A light under the water','That is not a lantern']};
