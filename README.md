# PawBlock

A tiny skyblock game in your browser, by Antler & Paw Labs.

Your own floating island, a tree, a rock, three minions that never sleep,
and a portal to the Hub. Chop, mine, farm and fight your way up: skills,
collections, gear tiers, a coin market that moves, and a bank that keeps
your money safe when a zombie gets you.

Play it here: https://antlerpaw.github.io/skyblock/

Original game. The skyblock genre inspired the mechanics, but every name,
island, item and texture here is our own. Textures are procedural pixel art
generated in code. No AI generated graphics anywhere.

## News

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
   Skills level up as you play and give permanent bonuses. Collections
   count what you gather yourself, not what you buy.
6. Build on your island: select dirt, planks, cobble or logs in the hotbar
   and place blocks. Click a placed block to pick it back up. Craft Paw
   Planks from logs in your Bag.

Death and falling into the void cost 10% of the coins in your purse.
Coins in the Bank are always safe, so deposit before a mining trip.

### Controls

Desktop:

- Click the game to capture the mouse, mouse to look, WASD to move
- Left click: break, harvest, attack, talk, collect
- Right click: place the selected block
- Space: jump, Shift: sprint
- E: talk or collect, I or Tab: Bag, 1 to 9 and mouse wheel: hotbar
- F5 or V: first person / third person camera, Esc: release cursor

Phone (landscape only, portrait shows a rotate screen):

- Left joystick to move, drag the right side to look
- HIT, JUMP, USE and PLACE buttons, tap the hotbar to select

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
in `vendor/`), `logic.mjs` is the pure game logic (skills, minions, market,
bank, saves, objectives) and `tests/logic.test.mjs` covers it:

```
node --test tests/logic.test.mjs
python3 -m http.server 8000
```

Branches: `main` is what GitHub Pages serves, `alpha` is the same game
ahead of the next release while we playtest.

Made by Antler & Paw Labs. Hand built, no AI graphics.
