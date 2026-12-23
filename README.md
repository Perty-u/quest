# Peter's Online Games

`index.html` is the game menu. Do not put a game there.

- `monkey/` Monkey Motorcar
- `truck/` Monster Valley (moved here from the root). Cartoony arcade monster truck stunt game.
  VR: left stick steer, triggers gas, A jump/trick, B boost (chute off the mountain top), right stick snap turn (click: face truck), X reset, Y steering mode, left grip + right stick table height, X/Y shrink/grow the table.
- `ship/` Ship Game, Quest version (Rev 13). Kept as it was; Seven Bells is the rebuild.
- `bells/` Seven Bells, Ship Game rebuilt from scratch. Plain modules, no build step. Raise `REV` in `js/data.js` with every update.
  `data.js` words and numbers (difficulty, foes, weapons, shipyard, story, side quests), `world.js` the map, height and waves, `shade.js` renderer and shaders, `build.js` ships, creatures and buildings, `isles.js` islands and landmarks, `combat.js` guns, enemy patterns and bosses, `voyage.js` sailing, quests, hazards, docks and the storm run, `view.js` turns state into a picture, `ui.js` menus as data plus the page version, `vr.js` the tabletop and the board that draws the same menus, `main.js` input and loop.
  The wave sum in `world.js` is repeated in `shade.js` from the same table, so change it in `world.js` only.
  VR: left stick steer, triggers boost, B bell, A dock, Y upgrade or menu, X map, right stick turn and size of the table, grips move the table.
  Save key: seven-bells-1. Old Ship Game voyages do not carry over.
- `ramblers/yosemite2/` Ramblers Yosemite 2.0, a rebuild in the Cascadia style that sits beside the original in `ramblers/yosemite/`. Same file layout as Cascadia; after changing `layout.js`, rebake with its own `tools/bake.mjs`.
- `ramblers/utah/` Ramblers Utah, which replaces Moab on the menu (the old level is still in `ramblers/moab/`). Moab, Arches, Dinosaur, Castleton, Monument Valley, Lake Powell, the Wave, Bryce, Zion, the Narrows, the salt flats, Factory Butte and Goblin Valley in one map. Same file layout as Cascadia; after changing `layout.js`, rebake with its own `tools/bake.mjs`.
  The ground picks the ride: 4x4 on slickrock, e-moto at Factory Butte, salt racer, RC car, RAV4 and El Macho on roads, eFoil on water, eMTB elsewhere, and the allosaurus once all six fossils are found.
  `BOWLS` in `layout.js` are ridden from the inside, `WAVES` from the outside; both turn you round in the air and put you back. Boost at a bowl's lip clears it.
- `ramblers/chicago/` Ramblers Chicago. The river, the Loop, the harbor, giant dunes, a chain of lakes, Devil's Lake and a corner of Milwaukee. Same file layout as Cascadia. Eight striped ramps lead up to the L, where you become the holiday train: jump, roll, hop to the other track, or lean well out in the air to come off as a bike. It snows while you are the train, and you start in a view from behind Santa (Cam button; Y in the headset). Only one tune plays at a time. Day, night and weather run on their own clock (`skyStep` in game.js); the Sky button can hold one look. The Back Forty has a four-wheel-drive pickup: the stick is a steering wheel (up to go, down to brake then reverse); in the headset you point where to go. Off the road it can roam all the open country; Thunder Acres in the far south-west is a banked track where it grows monster tyres and flattens cars. In VR the left trigger does nothing, Y steps into whatever the big prompt names, and edges dim with speed (`edges` in game.js; Off, Light, Normal or Strong from the pause menu, or Y on the map).
  Baked building shadows come from `tools/towers.json` (`JSON.stringify(G.W.blocks)` in the running game). After changing `layout.js` or the buildings, rebake with its own `tools/bake.mjs`.
  VR: as Cascadia, plus left grip helicopter down, Y next stamp, swap boat, helicopter cockpit or home run derby. In the derby, swing a controller (or both held together) like a bat; flick the stick to change sides, B leaves.
- Shared by every Ramblers level: `shared/minimap.js` (the round HUD map, also on the headset info card) and `shared/comfort.js` (edge dimming outside Chicago, same saved setting).
  House rules from playtests: no wind sound on land vehicles, no motor sound on e-bikes, flat-out engines no busier than a cruising car (`mt` table in `sound()`), nothing sliding or glittering on water, haze without steps, and the land always drawn to the horizon (`lodCfg`, `QUAL`).
  When land hides you, `route()` in game.js finds the way ahead and behind and `way()` in engine.js opens a slot along it. In Utah, the hills over the tunnels are `hill()` in world.js, and the Narrows are waded on foot (`inSlot`, `slotY` in layout.js).
- `ramblers/cascadia/` Ramblers Cascadia. The Columbia Gorge, Portland, the coast, Mount Hood and Smith Rock in one map, drawn like a park poster.
  `layout.js` is the map plan. After changing it run `npm i pngjs` somewhere and `NODE_LIBS=<that folder> node ramblers/cascadia/tools/bake.mjs`, which rebuilds `world.bin` and `map.png`.
  `engine.js` shaders and model tools, `world.js` land and buildings, `models.js` people, rides and animals, `life.js` wildlife and dogs, `game.js` riding, camera, sound and VR.
  VR: left stick move, triggers boost (megaloop in the air), A jump/trick/leap, B glide/let go, X map, Y next stamp or swap skater, right stick turn and zoom.
