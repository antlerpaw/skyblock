# PawBlock

**English** · [Polski](README.pl.md)

A tiny skyblock game in your browser, by Antler & Paw Labs.

Your own floating island, a tree, a rock, three minions that never sleep,
and a portal to the Hub. Chop, mine, farm and fight your way up: skills,
collections, gear tiers, a coin market that moves, and a bank that keeps
your money safe when a zombie gets you.

Play it here: https://antlerpaw.github.io/skyblock/

Built on the PawCraft framework: https://github.com/antlerpaw/pawcraft
The shared Minecraft-mechanics core is vendored as `pawcraft.js` in this
repo, byte-identical with the canonical PawCraft repo and with Bedwars,
so derived Antler & Paw games share one inventory, crafting and item
entity implementation instead of duplicating it.

Original game. The skyblock genre inspired the mechanics, but every name,
island, item and texture here is our own. Textures are procedural pixel art
generated in code. No AI generated graphics anywhere.

## News

- 2026-12-28: PawCraft 0.73.0 vendored byte-identical
  (sha256 258bfd8c17be), core jump from the 0.22.0
  era through activator rail use. Tests pass with
  PAWCRAFT_VERSION 0.73.0. Honest gap: the new core
  helpers are not wired into the PawBlock map or UI
  yet, full 1:1 is not claimed.


- 2026-12-27: PawCraft 0.22.0 vendored byte-identical, splash
  and lingering areas in the core (splashPotionEffect,
  splashPotionTargets, createLingeringCloud, tickLingeringCloud,
  advanceLingeringCloud): splash radius 4 with linear falloff,
  direct hit full, 1 second floor; lingering cloud radius 3
  over 600 ticks, 1/4 duration, 0.5 radius per use. Helpers
  re-exported from logic.mjs and covered by tests. Honest gap:
  no thrown potions are wired into the PawBlock map or UI yet,
  full 1:1 is not claimed.

- 2026-12-27: PawCraft 0.21.0 vendored byte-identical, brewing
  stand timing and fuel in the core (createBrewingStand,
  tickBrewingStand, advanceBrewingStand): 400 ticks per brew,
  up to 3 bottles share 1 ingredient, 20 fuel charges per blaze
  powder spent only on brew start, idle burns nothing. Helpers
  re-exported from logic.mjs and covered by tests. Honest gap:
  no brewing stand is wired into the PawBlock map or UI yet, full
  1:1 is not claimed.

- 2026-12-27: PawCraft 0.17.0 vendored byte-identical, fluid
  neighbour updates: settled generator fluid schedules
  nothing, and mining the cobble is the block update
  (notifyFluidNeighborUpdate) that wakes the water beside it
  and the lava source, so the cycle restarts when mined
  instead of on a periodic timer. Tests 52/52. Honest gap:
  the trough is too short for a level 7 water front, so the
  flowing-lava cell is a barrier in the fluid model and the
  reflow cell is inserted on the lava tick, full 1:1 is not
  claimed.

- 2026-12-27: PawCraft 0.16.0 vendored byte-identical and the
  cobble generator is wired into the frame loop: a PawCraft
  fluid world ticks per frame via advanceFluidWorld(dt) at
  20 TPS, water really flows into the middle cell on its
  5 tick clock (visible, swimmable), lava reflows and cobble
  forms on the lava 30 tick clock instead of the old 1.2 s
  timer. Tests 51/51. Honest gap: the trough is too short for
  a level 7 water front, so the flowing-lava cell is a barrier
  in the fluid model and the reflow cell is inserted on the
  lava tick, full 1:1 is not claimed.

- 2026-12-27: fps counter in the HUD next to HP (500 ms window), and
  the PAWBLOCK objectives sidebar is narrower and shorter on short
  landscape screens so world labels like the cobble generator are
  less hidden under it. Screenshot proof at 740x360, tests 49/49.
  Honest gap: the generator label can still slide under the sidebar
  depending on camera angle, it is a world sprite.

- 2026-12-27: PawCraft 0.10.1 vendored byte-identical, plus a
  frame dt clamp: a stale requestAnimationFrame timestamp after
  a slow load made dt negative and dropped the player under the
  island to a void death, now fixed in the core and here. New
  ?shot&swim proof hook puts the player in the generator water
  in third person. Phone landscape HUD: objectives sidebar no
  longer overlaps the touch buttons, mascot hides on short
  screens so controls stay clear. Tests 48/48.

- 2026-12-27: PawCraft 0.10.0 vendored byte-identical, movement
  and cobble generator. The game loop now calls PawCraft
  tickMovement: Ctrl or full joystick sprint at wiki speed,
  Shift sneak with lower eye height and edge guard, swimming in
  water, fall damage from the fall peak, step assist onto one
  block ledges, touch SNEAK and SPRINT buttons. The private
  island has a working cobblestone generator west of spawn:
  lava source and flowing lava meet flowing water, core
  tickFluidInteractions forms cobblestone, mine it and the lava
  reflows and forms more. Water on a lava source makes obsidian
  and lava from above on water makes stone in the core rules
  and tests. Lava burns, the water end swims. Tests 48/48.
  Honest gaps: generator channels are fixed, no free fluid flow
  simulation in the world yet, full 1:1 is not claimed.
- 2026-12-27: Tools, armor and food icons are the shared PawCraft
  0.8.0 hand drawn 16x16 pixel sprites from the vendored
  `pawcraft-ui.js`, byte-identical in PawCraft, Bedwars and Skyblock.
  Blocks and resources keep their local sprites.
- 2026-12-27: Hand drawn 16x16 pixel icons for every block and
  item (all 45), own PawBlock art with no Mojang textures and no
  emoji item art. Each shape is a literal 16x16 pixel map in code,
  materials recolor it (wood, stone, iron, leaf, golden paw), and
  the icons show in the inventory, hotbar, chest, furnace, cursor,
  recipe book, Merchant shop gear cards, market, collections,
  minions and world drops. Dead emoji icon fields removed from the
  item definitions, tests pin full 45 item coverage. Same swarm
  slice: Minecraft Java durability pools, wear, breaking, green to
  red slot bar and stat tooltip. Tests 45/45.
- 2026-12-27: Inventory pixel icons and control fixes. Item icons
  in the inventory, hotbar, chest, cursor and drops are now hand
  drawn 16x16 pixel sprites drawn in code, no realistic emoji item
  art. Mining and placing work without pointer lock (the click is
  no longer eaten by the lock request, middle-drag looks around),
  the top buttons no longer overlap hotbar slots 8 and 9, the
  touch guide prompt says USE like the button, and a held log or
  plank renders as a brown cube, not a thin pink slab. Tests 41/41 at that step.

- 2026-12-27: Block breaking animation, Minecraft style. Holding
  attack now mines over time instead of instant-breaking: crack
  overlay stages 0 to 9 spread over the block, dig particles fly,
  dig sound ticks every swing, and the block bursts into particles
  when it breaks. Mining time follows wiki hardness and tool speed
  (log 3s by hand, cobble 10s by hand and 1.5s with a wooden
  pickaxe, wheat and torches instant). Works for resource nodes
  and placed blocks, mouse hold and touch hold. Tests 37/37.

- 2026-12-26: PawCraft 0.6.0 villager NPC slice, byte-identical vendor. Guide Pawa (farmer), Merchant (butcher), Banker (librarian) and Market Broker (cartographer) NPCs now carry PawCraft villager professions and design: big nose, unibrow, robe, arms crossed, level badge. Coin prices stay Skyblock custom, emerald trading is core opt-in. Tests green, see PawCraft checklist for honest gaps. Full 1:1 is not claimed yet.

- 2026-12-26: PawCraft 0.5.0 vendored byte-identical. Survival
  core: Java movement speeds, fall damage, durability, shield,
  hunger, saturation, exhaustion, XP bar curve, armor, effects,
  brewing, trading, day cycle, fluids, fire, TNT, and redstone
  engine with dust decay, repeaters, comparators, torches, pistons,
  observers and hoppers. HUD UI with hearts, drumsticks, armor,
  bubbles, XP bar and crosshair. Skyblock note: Hypixel Skyblock hunger and XP are custom, so vanilla hunger and XP core is opt-in per island mode, not forced on saves.

- 2026-12-26: PawCraft 0.3.0 sync (DAO #431). The vendored core now
  carries the common physics, voxel raycast, placement and mining
  helpers, byte identical with canonical PawCraft and Bedwars.
  Skyblock center hits use the shared 4.5 block reach constant, and
  placing refuses cells intersecting the shared 0.6x1.8 player AABB.
  Honest limits: movement, node hit points and island collision are
  still game local, full 1:1 movement is not done yet.


- 2026-12-25: PawCraft 0.2.1 synced. Storage-only spending, tier-aware fit checks, shift-click armor equip with swap, armor slot validation in core, and shift-craft until ingredients or space run out, Java style.

- 2026-12-25: Skyblock rules slice. Death now keeps your whole
  inventory, armor and offhand, skyblock style: only 10% of your purse
  coins are lost and banked coins stay safe. Armor is full 4 piece sets
  (Leaf, Stone and Iron: helmet, chestplate, leggings, boots) with
  classic crafting shapes from wheat, cobble and iron ingots, and
  defense sums across every worn piece (5, 12 and 23 for a full set).
  The Merchant sells the full set and only grants the pieces you are
  missing. Collection tiers now unlock recipes: stone pickaxe and
  furnace at Cobblestone I, the Stone set at Cobblestone II, iron gear
  at Raw Iron I, the Iron set at Raw Iron II, plus torch, bread, bow,
  shield, chest, sign, bone meal and the Leaf set from their own
  collections. Locked recipes stay in the recipe book greyed out with a
  lock and the requirement, and they do not craft until unlocked.
  Basics like planks, sticks, the table and wooden gear never lock.
  Fortune is separate per skill now: mining, farming, foraging and
  combat each raise only their own bonus drop chance. Old saves keep
  their chestpieces, which are now the chest slot of each set.

- 2026-12-25: Minecraft Wiki crafting audit and furnace. Raw Iron now
  smelts into Iron Ingots in a crafted furnace (8 cobblestone ring,
  10 seconds per item, coal burns for 8), and iron tools need ingots
  like Minecraft. New wiki recipes: chest, bread, bone meal, bow,
  shield, sign, wooden/stone/iron swords and axes, stone and iron
  chestplates. The inventory uses the Java layout with player preview,
  recipe book with search and ghost patterns, drag distribution, F swap
  hands (right click talks and uses things now), number and Q hover
  keys, purple tooltip and silent crafting. Armor is chestplate only
  and no longer stacks four times, double click gather works, death
  drops the crafting grid and cursor too, and both survive a refresh.
  PawCraft 0.2.1 vendored.


- 2026-12-25: Mascot picker. Tap SKIN to choose an original chibi Live2D-style mascot (Oguri, Pai, Lumina, Tao, Raidenka, Gany, Amiya, Arona, Klee, or none), drawn in code with bobbing and blinking, no copied gacha models and no AI graphics. Choice is saved in your browser.

- 2026-12-25: Minecraft inventory, 1:1. No more preset hotbar items: you
  start with empty hands like Minecraft survival and chop your first tree
  with a fist. Real inventory with 9 hotbar slots, 27 main slots, 4 armor
  slots and an offhand. Most items stack to 64, tools and armor do not
  stack. E opens the inventory with 2x2 crafting, a placed crafting table
  opens 3x3. Craft planks, sticks, a crafting table, torches and wooden,
  stone and iron pickaxes. Left click moves whole stacks, right click
  splits half or places one, shift-click moves between hotbar and main,
  double-click gathers, clicking outside drops the held stack, Q drops
  one item and Ctrl+Q the whole stack. Harvest, loot and broken blocks
  drop item entities in the world that merge, despawn after 5 minutes and
  are picked up by walking over them. Death drops your whole inventory.
  The selected hotbar slot is your hand: it decides break power, damage
  and which block you place. Built on the PawCraft framework, see above.

- 2026-12-25: PawBlock MVP is live. Private island with tutorial objectives,
  Hub with Merchant, Banker and Market Broker, plus Farm, Forest and Mine
  islands. Four skills (Mining, Farming, Foraging, Combat) with XP levels,
  collections with tiers, three minions (cobble, wood, wheat) that produce
  online and offline with a storage cap, coins, NPC selling, a fluctuating
  market, bank deposits, tool and armor progression, building on your
  island, zombies and spiders, local save with export and import codes,
  desktop pointer lock controls and phone landscape touch controls.

## How to play

1. Chop 3 Oak Logs from the tree on your island, then mine 3 Cobblestone
   from the rock. The sidebar on the right always shows your objectives.
2. Step through the purple portal to the Hub. Talk to the Merchant to sell,
   the Banker to deposit coins, and the Market Broker to trade at moving
   prices. Portals in the Hub lead to the Farm, Forest and Mine islands.
3. Harvest wheat on the Farm, chop trees in the Forest (watch the spiders),
   and mine cobble, coal and iron in the Mine (watch the zombies). Coal
   needs Wooden Tools, iron needs Stone Tools or better.
4. Your three minions on the private island produce cobble, wood and wheat
   into their own storage, also while you are away. Storage is capped, so
   collect often and upgrade them for speed and space.
5. Spend coins and resources on better tools and armor at the Merchant.
   Bought gear is a real item: tools go into your inventory and only work
   while selected in the hotbar, armor sets equip their missing pieces
   into the helmet, chestplate, leggings and boots slots and defense
   sums across all worn pieces. Skills level up as you play and give
   permanent bonuses, including a separate fortune per skill.
   Collections count what you gather yourself, not what you buy, and
   collection tiers unlock recipes (see the Skills tab for the list).
6. Build on your island: select a block in your hotbar (dirt, planks,
   cobble, logs, crafting tables, torches) and place it. Breaking a
   placed block drops it as an item again.

### Inventory and crafting, like Minecraft

- 9 hotbar slots, 27 main slots, 4 armor slots, 1 offhand. Empty slots
  are really empty and the count only shows above 1.
- Most items stack to 64. Ender pearls, eggs, snowballs and signs stack
  to 16. Tools and armor stack to 1.
- Tools, weapons, armor, bow and shield wear down with Minecraft Java
  durability pools (wood 59, stone 131, iron 250, Golden Paw 32, bow
  384, shield 336). Breaking hard blocks, hitting mobs and taking hits
  in armor all wear gear; at zero it breaks. The slot shows the classic
  green to red durability bar under the icon once damaged, the stack
  count sits bottom right, and the purple tooltip shows attack damage,
  break power, defense, exact durability and the item id. Wear survives
  saves, chests, the cursor and dropping the item in the world.
- Left click picks up and puts down whole stacks and swaps different
  items. Right click picks up half the stack (odd stacks leave the
  smaller half behind) or places a single item. Shift-click moves a
  stack between hotbar and main inventory, or equips armor. Double-click
  gathers every stack of an item onto the cursor. Clicking outside the
  inventory drops the held stack. On phones, the Split tap toggle acts
  as right click.
- E opens the inventory with a 2x2 crafting grid. A placed crafting
  table opens 3x3 (right click it, or press F next to it). Shaped
  recipes can slide anywhere in the grid and mirror. Recipes: 1 log =
  4 planks, 2 planks vertical = 4 sticks, 4 planks = crafting table,
  coal over a stick = 4 torches, 3 planks or cobble or iron on top with
  2 sticks down the middle = pickaxe. Armor sets use the classic shapes
  (helmet, chestplate, leggings, boots) in wheat, cobble or iron ingots.
  Some recipes are locked until a collection tier unlocks them: the
  recipe book shows them greyed out with a lock and the requirement.
  Shift-click the output to craft repeatedly. Closing the inventory
  returns grid items to your bag, and anything that does not fit drops
  at your feet.
- Drops are item entities: they bob and spin in the world, merge with
  nearby stacks of the same item, can be picked up after 0.5 seconds
  (2 seconds for items you threw with Q), despawn after 5 minutes, and
  only what fits enters your inventory. Collections and skill XP count
  on pickup, not on harvest.
- Old saves migrate automatically: count-based inventories become real
  stacks and old tool and armor tiers become actual items.
- A lit furnace burns its current fuel even if its input runs out or its
  output fills. It does not consume another fuel item until it can smelt.

Mechanics follow the public wiki descriptions:
[Stack](https://minecraft.fandom.com/wiki/Stack),
[Crafting Table](https://minecraft.fandom.com/wiki/Crafting_Table) and
[Item (entity)](https://minecraft.fandom.com/wiki/Item_(entity)).

Death keeps your whole inventory, armor and offhand, skyblock style.
You respawn on your island and only lose 10% of the coins in your
purse. Coins in the Bank are always safe, so deposit before a mining
trip.

### Controls

Desktop:

- Click the game to capture the mouse, mouse to look, WASD to move
- Left click: break, harvest, attack, talk, collect
- Right click: place the selected block, or use a crafting table
- Space: jump, Ctrl: sprint, Shift: sneak with edge guard
- E: inventory and 2x2 crafting, F: talk, collect or use
- Q: drop one item, Ctrl+Q: drop the whole selected stack
- 1 to 9 and mouse wheel: select hotbar slot
- F5 or V: first person / third person camera, Esc: close or release cursor

Phone (landscape only, portrait shows a rotate screen):

- Left joystick to move, drag the right side to look
- HIT, JUMP, USE and PLACE buttons, tap the hotbar to select
- Inventory button opens the Minecraft inventory; Split tap acts as
  right click for splitting stacks and placing single items

## Honest limits

- This is a static web game. There is no server, no account and no shared
  economy. Your save lives in your browser localStorage, and minion offline
  progress is calculated from real time when you come back, like an idle
  game. Market prices are a deterministic function of the clock, so they
  move for everyone without a server, but there is no real player trading.
- A local save can be edited. Export codes are for moving your island
  between your own devices, not for proving anything. This is a cozy island
  game, not a bank vault.
- No multiplayer yet. Co-op island visits, slayer quests, dungeons, pets
  and more islands are on the roadmap after this MVP proves fun.
- Building is simple: blocks stack on your island and you can climb one
  block steps, but there is no full voxel physics or redstone.

## Development

Static site, no build step. `index.html` is the game (three.js is vendored
in `vendor/`), `pawcraft.js` is the vendored PawCraft framework core
(canonical repo: antlerpaw/pawcraft, keep it byte-identical, check with
`node ../pawcraft/tools/check-vendored.mjs`), `logic.mjs` is the PawBlock
logic on top of it (items and prices, skills, minions, market, bank,
saves, objectives) and `tests/logic.test.mjs` covers both:

```
node --test tests/logic.test.mjs
python3 -m http.server 8000
```

Branches: `main` is what GitHub Pages serves, `alpha` is the same game
ahead of the next release while we playtest.

Made by Antler & Paw Labs. Hand built, no AI graphics.
