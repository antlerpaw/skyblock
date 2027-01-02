import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  levelForXp, gainXp, xpForNext, skillStats, collectionTier,
  minionProduction, minionCap, minionSeconds, applyMinionTime,
  marketPrice, marketTrend, sellValue, buyCost, ITEMS,
  bankDeposit, bankWithdraw, deathLoss, applyDeath, fortuneForSkill,
  ARMOR_SETS, ARMOR_TIERS, armorSetDefense, canPlaceInArmor, RECIPES,
  recipeUnlocked, recipeUnlockInfo, collectionRewards, fillRecipeGrid,
  ownsArmorSet, missingArmorPieces, canGrantArmorSet, grantArmorSet,
  freshState, sanitizeState, exportCode, importCode, chestSlotsFor, takeChestContents,
  currentObjective, objectiveIndex, OBJECTIVES, minionUpgradeCost, upgradeMinion, canAfford, payCost, portraitBlocked,
  maxStack, addItem, removeItem, countItem, canFit, clickSlot, shiftClick,
  gatherStack, matchRecipe, takeCraftOutput, returnGridItems, heldStats,
  armorDefense, createItemEntity, mergeItemEntities, tickItemEntities,
  pickupItemEntities, ARMOR_START, OFFHAND_SLOT, ITEMS as GAME_ITEMS,
  PICKUP_DELAY_DROP, PICKUP_DELAY_THROW, ITEM_DESPAWN_SECONDS,
  ITEM_MERGE_RADIUS, PAWCRAFT_VERSION, DURABILITY, durabilityLeft,
  validStack, returnStack, wearSlot, wearHeld, wearArmor, tickFurnace,
  MAX_OFFLINE_MS, SAVE_VERSION,
  MAX_COINS, creditCoins, collectMinionStorage,
  tradeItem,
  createIslandProgress, islandLevelForXp, islandLevelReward, grantIslandXp,
  islandXpForAction, serializeIslandProgress, deserializeIslandProgress,
} from '../logic.mjs';

test('island progression: thresholds, multi-level rewards, validation and JSON migration', () => {
  const initial = createIslandProgress();
  assert.equal(islandLevelForXp(99).level, 1);
  assert.equal(islandLevelForXp(100).level, 2);
  assert.equal(islandLevelForXp(250).level, 3);
  assert.equal(islandLevelForXp(1e9).level, 11);
  const jumped = grantIslandXp(initial, 500);
  assert.equal(jumped.level, 4);
  assert.equal(jumped.levelsGained, 3);
  assert.deepEqual(jumped.rewards.map((r) => r.level), [2, 3]);
  assert.deepEqual(islandLevelReward(3).unlocks, ['expanded_storage', 'decorative_blocks']);
  assert.equal(islandXpForAction(initial, 'mining', 3).progress.xp, 12);
  assert.equal(islandXpForAction(initial, 'crafting', 2).progress.xp, 16);
  assert.equal(islandXpForAction(initial, 'selling', 2).progress.xp, 4);
  for (const amount of [-1, NaN, Infinity]) assert.equal(islandXpForAction(initial, 'mining', amount).ok, false);
  assert.equal(islandXpForAction(initial, 'unknown', 1).ok, false);
  assert.equal(initial.xp, 0, 'input is not mutated');
  assert.equal(islandLevelForXp(-1).xp, 0);
  assert.equal(islandLevelForXp(NaN).xp, 0);
  const roundTrip = deserializeIslandProgress(serializeIslandProgress(jumped.progress));
  assert.deepEqual(roundTrip, jumped.progress);
  assert.deepEqual(deserializeIslandProgress('{"version":1}'), { version: 1, xp: 0 });
  assert.equal(deserializeIslandProgress('{broken'), null);
  assert.equal(deserializeIslandProgress({ version: 2, xp: 0 }), null);
});
import * as pawcraft from '../pawcraft.js';

test('skills: level curve and level up detection', () => {
  assert.equal(levelForXp(0).level, 1);
  assert.equal(levelForXp(xpForNext(1) - 1).level, 1);
  assert.equal(levelForXp(xpForNext(1)).level, 2);
  const g = gainXp(0, xpForNext(1) + 5);
  assert.equal(g.level, 2);
  assert.equal(g.leveledUp, true);
  assert.equal(gainXp(0, 1).leveledUp, false);
  assert.ok(levelForXp(10 ** 9).level <= 25);
  const stats = skillStats({ combat: 5000, farming: 0, foraging: 0, mining: 5000 });
  assert.ok(stats.maxHp > 100 && stats.fortune > 0 && stats.fortune <= 0.5);
});

test('collections: tiers and progress', () => {
  assert.equal(collectionTier(0).tier, 0);
  assert.equal(collectionTier(10).tier, 1);
  assert.equal(collectionTier(99999).tier, 5);
  assert.equal(collectionTier(99999).next, null);
  assert.ok(collectionTier(25).progress > 0 && collectionTier(25).progress < 1);
});

test('minions: offline production with storage cap and carry', () => {
  const m = { kind: 'cobble', tier: 1, stored: 0, carry: 0 };
  const per = minionSeconds('cobble', 1);
  // exactly 10 items worth of time
  let r = minionProduction(m, 0, per * 10 * 1000);
  assert.equal(r.produced, 10);
  assert.equal(r.carry, 0);
  // half an item: nothing yet, carry kept
  r = minionProduction(m, 0, per * 500);
  assert.equal(r.produced, 0);
  assert.ok(Math.abs(r.carry - per / 2) < 0.001);
  // a week offline still stops at the cap, and does not bank time past it
  r = minionProduction(m, 0, 7 * 24 * 3600 * 1000);
  assert.equal(r.produced, minionCap(1));
  assert.equal(r.full, true);
  assert.equal(r.carry, 0);
  // nearly full storage only takes what fits
  r = minionProduction({ ...m, stored: minionCap(1) - 2 }, 0, per * 100 * 1000);
  assert.equal(r.produced, 2);
  // higher tier is faster and holds more
  assert.ok(minionSeconds('wheat', 3) < minionSeconds('wheat', 1));
  assert.ok(minionCap(3) > minionCap(1));
});

test('minions: applyMinionTime fills storage and stamps lastSeen', () => {
  const s = freshState(0);
  const summary = applyMinionTime(s, 3600 * 1000); // one hour away
  assert.ok(summary.cobble > 0 && summary.wood > 0 && summary.wheat > 0);
  assert.equal(s.lastSeen, 3600 * 1000);
  for (const m of Object.values(s.minions)) assert.ok(m.stored <= minionCap(m.tier));
  // second call with no elapsed time produces nothing new
  assert.deepEqual(applyMinionTime(s, 3600 * 1000), {});
});

test('minions: collect all validates data and preserves inventory-limited remainder', () => {
  const s = freshState(0);
  s.minions.cobble.stored = 10;
  s.minions.wood.stored = 7;
  s.minions.wheat.stored = 0;
  const received = {};
  const result = collectMinionStorage(s, (id, count) => {
    const accepted = Math.min(count, id === 'cobble' ? 6 : 0);
    received[id] = accepted;
    return accepted;
  });
  assert.deepEqual(result, { collected: { cobble: 6 }, total: 6, remaining: 11 });
  assert.deepEqual(received, { cobble: 6, wood: 0 });
  assert.equal(s.minions.cobble.stored, 4);
  assert.equal(s.minions.wood.stored, 7);
  assert.equal(s.stats.minionCollected, 6);
  assert.deepEqual(collectMinionStorage(null, () => 1), { collected: {}, total: 0, remaining: 0 });
  assert.deepEqual(collectMinionStorage(s, null), { collected: {}, total: 0, remaining: 0 });
  const bad = { minions: { cobble: { stored: NaN }, wood: null, wheat: { stored: -3 } } };
  assert.deepEqual(collectMinionStorage(bad, () => { throw new Error('full'); }),
    { collected: {}, total: 0, remaining: 0 });
  assert.equal(bad.minions.cobble.stored, 0);
  assert.equal(bad.minions.wheat.stored, 0);
});

test('island simulation rejects invalid timestamps and clamps corrupt minion values', () => {
  const raw = { kind: 'cobble', tier: 900, stored: -20, carry: Infinity };
  assert.deepEqual(minionProduction(raw, NaN, Infinity), { produced: 0, carry: 0, full: false });
  const s = freshState(10);
  s.minions.cobble = raw;
  assert.deepEqual(applyMinionTime(s, Infinity), {});
  assert.equal(s.lastSeen, 10);
  const clean = sanitizeState({ minions: { cobble: { tier: 2, stored: -1, carry: 1e300 } } }, 0);
  assert.equal(clean.minions.cobble.stored, 0);
  assert.ok(clean.minions.cobble.carry <= minionSeconds('cobble', 2));
});

test('market: deterministic, bounded, drifts over time', () => {
  const t = 1_700_000_000_000;
  assert.equal(marketPrice('iron', t), marketPrice('iron', t));
  for (const id of Object.keys(ITEMS)) {
    for (let i = 0; i < 40; i++) {
      const p = marketPrice(id, t + i * 4 * 60 * 1000);
      assert.ok(p >= 1, id);
      assert.ok(p <= ITEMS[id].market * 1.6 + 0.1, `${id} price ${p}`);
      assert.ok(p >= ITEMS[id].market * 0.6 - 0.1, `${id} price ${p}`);
    }
  }
  const prices = new Set(Array.from({ length: 24 }, (_, i) => marketPrice('wheat', t + i * 4 * 60 * 1000)));
  assert.ok(prices.size > 3, 'prices actually move');
  assert.ok(['up', 'down', 'flat'].includes(marketTrend('coal', t)));
  // buy costs more than sell at the same moment (spread), NPC is fixed
  assert.ok(buyCost('iron', 10, t) > sellValue('iron', 10, t, 'market'));
  assert.equal(sellValue('iron', 3, t, 'npc'), ITEMS.iron.npc * 3);
});

test('bank and death loss', () => {
  const s = freshState(0); s.coins = 100; s.bank = 0;
  assert.equal(bankDeposit(s, 40), 40);
  assert.equal(s.coins, 60); assert.equal(s.bank, 40);
  assert.equal(bankDeposit(s, 9999), 60); // clamped to purse
  assert.equal(bankWithdraw(s, 25), 25);
  assert.equal(s.bank, 75); assert.equal(s.coins, 25);
  assert.equal(bankWithdraw(s, -5), 0);
  assert.equal(deathLoss(95), 9);
  assert.equal(deathLoss(0), 0);
});

test('wallet and bank transfers stay exact at the safe integer ceiling', () => {
  const s = freshState(0);
  s.coins = MAX_COINS - 3;
  assert.equal(creditCoins(s, 10), 3);
  assert.equal(s.coins, MAX_COINS);
  assert.equal(creditCoins(s, 1), 0);
  s.bank = MAX_COINS - 2;
  assert.equal(bankDeposit(s, 5), 2);
  assert.equal(s.coins, MAX_COINS - 2);
  assert.equal(s.bank, MAX_COINS);
  assert.equal(bankWithdraw(s, 10), 2); // wallet room limits withdrawal
  assert.equal(s.coins, MAX_COINS);
  assert.equal(s.bank, MAX_COINS - 2);
  const repaired = sanitizeState({ coins: MAX_COINS + 99, bank: 1e300 }, 0);
  assert.equal(repaired.coins, MAX_COINS);
  assert.equal(repaired.bank, MAX_COINS);
});

test('shop trades validate and apply atomically, including wallet and inventory limits', () => {
  const s = freshState(0);
  addItem(s, 'wood', 5);
  const sold = tradeItem(s, 'wood', 3, 1_700_000_000_000, { side: 'sell', where: 'npc' });
  assert.deepEqual(sold, { ok: true, count: 3, coins: ITEMS.wood.npc * 3 });
  assert.equal(countItem(s, 'wood'), 2);
  assert.equal(s.stats.sold, 3);

  const purchaseTime = 1_700_000_000_000;
  const cost = buyCost('iron', 4, purchaseTime);
  s.coins = cost;
  const bought = tradeItem(s, 'iron', 4, purchaseTime, { side: 'buy' });
  assert.deepEqual(bought, { ok: true, count: 4, coins: cost });
  assert.equal(countItem(s, 'iron'), 4);
  assert.equal(s.coins, 0);

  const before = structuredClone(s);
  assert.equal(tradeItem(s, 'iron', 1, purchaseTime, { side: 'buy' }).reason, 'coins');
  assert.equal(tradeItem(s, 'unknown', 1, purchaseTime).reason, 'invalid');
  assert.equal(tradeItem(s, 'wood', NaN, purchaseTime).reason, 'invalid');
  assert.equal(tradeItem(s, 'wood', 1, purchaseTime, { side: 'buy', where: 'npc' }).reason, 'invalid');
  assert.equal(s.coins, before.coins);
  assert.deepEqual(s.inventory, before.inventory);

  const full = freshState(0);
  full.coins = MAX_COINS - 10;
  addItem(full, 'wood', 64);
  const expectedCount = Math.floor(10 / ITEMS.wood.npc);
  const partial = tradeItem(full, 'wood', 64, purchaseTime, { side: 'sell', where: 'npc' });
  assert.deepEqual(partial, { ok: true, count: expectedCount, coins: expectedCount * ITEMS.wood.npc });
  assert.equal(countItem(full, 'wood'), 64 - expectedCount);
  full.coins = MAX_COINS;
  const rejected = tradeItem(full, 'wood', 1, purchaseTime, { side: 'sell', where: 'npc' });
  assert.equal(rejected.reason, 'wallet-full');
  assert.equal(countItem(full, 'wood'), 64 - expectedCount);

  const packed = freshState(0);
  for (let i = 0; i < 36; i++) packed.slots[i] = { id: 'iron', count: 64 };
  // iron stacks are capped at 64, so no extra can fit.
  packed.coins = 1_000_000;
  const noRoom = tradeItem(packed, 'iron', 1, purchaseTime, { side: 'buy' });
  assert.equal(noRoom.reason, 'inventory-full');
  assert.equal(packed.coins, 1_000_000);
});

test('save: export and import round trip, broken input rejected', () => {
  const s = freshState(123);
  s.coins = 777; addItem(s, 'iron', 5); s.skills.mining = 300;
  s.minions.wood.tier = 2; s.minions.wood.stored = 33;
  s.placed.push({ x: 1, y: 1, z: 2, id: 'planks' });
  const back = importCode(exportCode(s), 456);
  assert.equal(back.coins, 777);
  assert.equal(back.inventory.iron, 5);
  assert.equal(back.skills.mining, 300);
  assert.equal(back.minions.wood.tier, 2);
  assert.equal(back.minions.wood.stored, 33);
  assert.deepEqual(back.placed, [{ x: 1, y: 1, z: 2, id: 'planks' }]);
  assert.equal(importCode('garbage'), null);
  assert.equal(importCode('PAWBLOCK1.!!!'), null);
  assert.equal(importCode(null), null);
});

test('save: sanitize repairs broken fields instead of bricking', () => {
  const s = sanitizeState({ coins: -50, skills: { mining: 'x' }, tools: 'nope', minions: { cobble: { tier: 99, stored: 99999 } }, placed: [{ x: 0, y: 0, z: 0, id: 'tnt' }] }, 0);
  assert.equal(s.coins, 0);
  assert.equal(s.skills.mining, 0);
  assert.ok(s.slots.every((st) => st === null));
  assert.equal(s.minions.cobble.tier, 3);
  assert.ok(s.minions.cobble.stored <= minionCap(3));
  assert.equal(s.placed.length, 0);
  assert.equal(sanitizeState(null, 0).coins, freshState(0).coins);
});

test('save: rejects unsupported versions and non-record roots', () => {
  assert.equal(sanitizeState({ version: SAVE_VERSION + 1, coins: 999 }, 50).coins, 25);
  assert.equal(sanitizeState([], 50).coins, 25);
  assert.equal(importCode('PAWBLOCK1.eyJ2ZXJzaW9uIjoyfQ==', 50), null);
  assert.equal(importCode('PAWBLOCK1.W10=', 50), null); // valid base64, but decoded root is an array
  assert.equal(importCode('PAWBLOCK1.eyJ2ZXJzaW9uIjoxfQ==', 50).version, SAVE_VERSION);
});

test('save: bounds numeric state, filters unknown ids and repairs stack shapes', () => {
  const clean = sanitizeState({
    coins: Infinity, bank: -2,
    slots: [{ id: 'unknown-item', count: 4 }, { id: 'wood', count: NaN }, { id: 'wood', count: 999 }],
    collections: { wood: -5, unknown: 50 },
    minions: {
      cobble: { kind: 'unknown-minion', tier: 2, stored: -3, carry: NaN },
      unknown: { kind: 'unknown', tier: 3, stored: 99 },
    },
    placed: [{ x: NaN, y: 0, z: 0, id: 'planks' }, { x: 1, y: 2, z: 3, id: 'unknown-block' }],
  }, 100);
  assert.equal(clean.coins, 25);
  assert.equal(clean.bank, 0);
  assert.deepEqual(clean.slots.slice(0, 3), [null, null, { id: 'wood', count: 64 }]);
  assert.equal(clean.collections.wood, 0);
  assert.equal(clean.collections.unknown, undefined);
  assert.equal(clean.minions.cobble.kind, 'cobble');
  assert.equal(clean.minions.cobble.stored, 0);
  assert.deepEqual(clean.placed, []);
});

test('minion offline simulation is capped and independent of partitioning', () => {
  const m = { kind: 'wood', tier: 2, stored: 0, carry: 0 };
  const cap = minionCap(m.tier);
  const end = MAX_OFFLINE_MS + 900_000;
  const once = minionProduction(m, 0, end);
  const first = minionProduction(m, 0, Math.floor(end / 2));
  const second = minionProduction({ ...m, stored: first.produced, carry: first.carry }, Math.floor(end / 2), end);
  assert.equal(once.produced, cap);
  assert.equal(once.carry, 0);
  assert.equal(first.produced + second.produced, once.produced);
  assert.equal(second.carry, once.carry);
  assert.deepEqual(minionProduction(m, 0, end), once);
});

test('objectives advance in tutorial order', () => {
  const s = freshState(0);
  assert.equal(currentObjective(s).id, 'wood3');
  s.collections.wood = 3;
  assert.equal(currentObjective(s).id, 'cobble3');
  s.collections.cobble = 3;
  assert.equal(currentObjective(s).id, 'craft1');
  s.stats.crafted = 1;
  assert.equal(currentObjective(s).id, 'hub');
  s.flags.visitedHub = true; s.stats.sold = 1; s.collections.wheat = 5;
  s.stats.minionCollected = 1; s.stats.banked = 10; s.skills.mining = xpForNext(1);
  assert.equal(currentObjective(s).id, 'free');
});

test('gear costs: afford and pay', () => {
  const s = freshState(0); s.coins = 100; addItem(s, 'wood', 10);
  const cost = { coins: 30, items: { wood: 8 } };
  assert.equal(canAfford(s, cost), true);
  assert.equal(payCost(s, cost), true);
  assert.equal(s.coins, 70); assert.equal(s.inventory.wood, 2);
  assert.equal(payCost(s, cost), false);
  assert.equal(s.coins, 70); // failed payment changes nothing
});

test('minion upgrades charge atomically and preserve cycle progress', () => {
  const s = freshState(0);
  s.coins = 150; addItem(s, 'cobble', 40);
  s.minions.cobble.carry = minionSeconds('cobble', 1) / 2;
  assert.equal(upgradeMinion(s, 'cobble'), true);
  assert.equal(s.minions.cobble.tier, 2);
  assert.equal(s.minions.cobble.carry, minionSeconds('cobble', 2) / 2);
  assert.equal(s.coins, 0);
  assert.equal(countItem(s, 'cobble'), 0);
  const snapshot = structuredClone(s);
  assert.equal(upgradeMinion(s, 'cobble'), false); // cannot afford tier 3
  assert.equal(s.coins, snapshot.coins);
  assert.equal(s.minions.cobble.tier, snapshot.minions.cobble.tier);
  assert.equal(upgradeMinion(s, 'unknown'), false);
  s.coins = 600; addItem(s, 'cobble', 128);
  assert.equal(upgradeMinion(s, 'cobble'), true);
  assert.equal(s.minions.cobble.tier, 3);
  assert.equal(upgradeMinion(s, 'cobble'), false);
  assert.equal(minionUpgradeCost('unknown', 1), null);
  assert.equal(minionUpgradeCost('wood', 0), null);
});

test('portrait block only for coarse pointers in portrait', () => {
  assert.equal(portraitBlocked({ coarse: true, width: 390, height: 844 }), true);
  assert.equal(portraitBlocked({ coarse: true, width: 844, height: 390 }), false);
  assert.equal(portraitBlocked({ coarse: false, width: 390, height: 844 }), false);
});


test('pawcraft: framework module is the shared core, logic re-exports it', () => {
  assert.equal(PAWCRAFT_VERSION, '0.73.0');
  // Canonical PawCraft core, vendored byte-identical. Logic wraps it with
  // PawBlock item defs and count sync, so wrappers differ from raw core.
  assert.equal(pawcraft.SLOT_COUNT, 41);
  const inv = pawcraft.createInventory();
  assert.equal(inv.slots.length, 41); // 9 hotbar, 27 main, 4 armor, offhand
  assert.equal(inv.selected, 0);
  assert.equal(pawcraft.clickSlot.length >= 4, true);
});

test('inventory: fresh start is empty, no preset hotbar', () => {
  const s = freshState(0);
  assert.equal(s.slots.length, 41);
  assert.ok(s.slots.every((st) => st === null));
  assert.deepEqual(s.inventory, {});
  assert.equal(heldStats(s).name, 'Bare Paw');
  assert.equal(heldStats(s).power, 1);
});

test('inventory: stack sizes 64, 16 and 1', () => {
  assert.equal(maxStack('wood'), 64);
  assert.equal(maxStack('ender_pearl'), 16);
  assert.equal(maxStack('egg'), 16);
  assert.equal(maxStack('snowball'), 16);
  assert.equal(maxStack('sign'), 16);
  assert.equal(maxStack('wooden_pickaxe'), 1);
  assert.equal(maxStack('stone_plates'), 1);
  const s = freshState(0);
  assert.equal(addItem(s, 'egg', 20), 0);
  assert.deepEqual(s.slots.slice(0, 2), [{ id: 'egg', count: 16 }, { id: 'egg', count: 4 }]);
  assert.equal(addItem(s, 'wooden_pickaxe', 2), 0);
  assert.equal(countItem(s, 'wooden_pickaxe'), 2);
  assert.ok(s.slots.filter((st) => st?.id === 'wooden_pickaxe').every((st) => st.count === 1));
});

test('inventory: addItem merges existing, then hotbar, then main, leftover returned', () => {
  const s = freshState(0);
  s.slots[20] = { id: 'wood', count: 60 }; // partial stack in main
  assert.equal(addItem(s, 'wood', 10), 0);
  assert.equal(s.slots[20].count, 64); // merged first
  assert.deepEqual(s.slots[0], { id: 'wood', count: 6 }); // then empty hotbar
  assert.equal(s.inventory.wood, 70);
  const full = freshState(0);
  full.slots = full.slots.map(() => ({ id: 'cobble', count: 64 }));
  assert.equal(addItem(full, 'wood', 5), 5); // nothing fits, all leftover
  assert.equal(canFit(full, 'wood', 1), false);
  assert.equal(addItem(full, 'cobble', 1), 1);
  assert.equal(removeItem(s, 'wood', 65), 65);
  assert.equal(countItem(s, 'wood'), 5);
  assert.equal(s.inventory.wood, 5);
});

test('inventory: left click whole stack, merge and swap', () => {
  const inv = { slots: Array(41).fill(null), inventory: {} };
  const slots = inv.slots;
  slots[0] = { id: 'wood', count: 30 };
  let cursor = clickSlot(inv, 0, 'left', null);
  assert.deepEqual(cursor, { id: 'wood', count: 30 });
  assert.equal(slots[0], null);
  cursor = clickSlot(inv, 5, 'left', cursor);
  assert.equal(cursor, null);
  assert.deepEqual(slots[5], { id: 'wood', count: 30 });
  slots[6] = { id: 'wood', count: 50 };
  cursor = clickSlot(inv, 6, 'left', { id: 'wood', count: 30 });
  assert.equal(slots[6].count, 64);
  assert.deepEqual(cursor, { id: 'wood', count: 16 }); // leftover stays on cursor
  cursor = clickSlot(inv, 6, 'left', { id: 'cobble', count: 3 });
  assert.deepEqual(slots[6], { id: 'cobble', count: 3 });
  assert.deepEqual(cursor, { id: 'wood', count: 64 }); // swapped
});

test('inventory: right click splits half (odd: cursor larger) and places one', () => {
  const inv = { slots: Array(41).fill(null), inventory: {} };
  const slots = inv.slots;
  slots[0] = { id: 'wood', count: 7 };
  let cursor = clickSlot(inv, 0, 'right', null);
  assert.deepEqual(cursor, { id: 'wood', count: 4 }); // larger half on cursor
  assert.deepEqual(slots[0], { id: 'wood', count: 3 }); // smaller half stays
  cursor = clickSlot(inv, 1, 'right', cursor);
  assert.deepEqual(slots[1], { id: 'wood', count: 1 }); // placed one
  assert.deepEqual(cursor, { id: 'wood', count: 3 });
  cursor = clickSlot(inv, 1, 'right', cursor);
  assert.equal(slots[1].count, 2);
  slots[2] = { id: 'cobble', count: 1 };
  cursor = clickSlot(inv, 2, 'right', cursor);
  assert.deepEqual(slots[2], { id: 'wood', count: 2 }); // different item swaps
  assert.deepEqual(cursor, { id: 'cobble', count: 1 });
});

test('inventory: shift-click moves hotbar to main and back with merging', () => {
  const s = freshState(0);
  s.slots[0] = { id: 'wood', count: 40 };
  s.slots[9] = { id: 'wood', count: 50 };
  assert.equal(shiftClick(s, 0), 40);
  assert.equal(s.slots[0], null);
  assert.equal(s.slots[9].count, 64);
  assert.deepEqual(s.slots[10], { id: 'wood', count: 26 });
  assert.equal(shiftClick(s, 10), 26);
  assert.deepEqual(s.slots[0], { id: 'wood', count: 26 }); // back to hotbar
  assert.equal(s.inventory.wood, 90);
});

test('inventory: double-click gather pulls stacks into the cursor', () => {
  const s = freshState(0);
  s.slots[1] = { id: 'wood', count: 20 };
  s.slots[15] = { id: 'wood', count: 50 };
  const cursor = gatherStack(s, 0, { id: 'wood', count: 10 });
  assert.equal(cursor.count, 64); // capped at max stack
  assert.equal(countItem(s, 'wood'), 16);
});

test('inventory: selected tool and armor slots drive stats', () => {
  const s = freshState(0);
  addItem(s, 'stone_pickaxe', 1);
  s.selected = 0;
  assert.equal(heldStats(s).power, 3);
  assert.equal(heldStats(s).damage, 8);
  s.selected = 1; // empty slot: fist again
  assert.equal(heldStats(s).power, 1);
  s.slots[ARMOR_START + 1] = { id: 'stone_plates', count: 1 };
  assert.equal(armorDefense(s), 5);
});

const gridOf = (size, cells) => {
  const g = Array(size * size).fill(null);
  for (const [i, id, count = 1] of cells) g[i] = { id, count };
  return g;
};

test('crafting: log to planks, sticks, table, torches, pickaxes', () => {
  assert.equal(matchRecipe(gridOf(2, [[3, 'wood']]), 2).output.id, 'planks');
  assert.equal(matchRecipe(gridOf(2, [[3, 'wood']]), 2).output.count, 4);
  // sticks: 2 planks vertical, slid to the right column
  assert.equal(matchRecipe(gridOf(2, [[1, 'planks'], [3, 'planks']]), 2).output.id, 'stick');
  assert.equal(matchRecipe(gridOf(2, [[0, 'planks'], [1, 'planks'], [2, 'planks'], [3, 'planks']]), 2).output.id, 'crafting_table');
  assert.equal(matchRecipe(gridOf(2, [[0, 'coal'], [2, 'stick']]), 2).output.count, 4);
  // wooden pickaxe needs the 3x3 table grid
  const pick = [[0, 'planks'], [1, 'planks'], [2, 'planks'], [4, 'stick'], [7, 'stick']];
  assert.equal(matchRecipe(gridOf(3, pick), 3).output.id, 'wooden_pickaxe');
  const stone = [[0, 'cobble'], [1, 'cobble'], [2, 'cobble'], [4, 'stick'], [7, 'stick']];
  assert.equal(matchRecipe(gridOf(3, stone), 3).output.id, 'stone_pickaxe');
  // wrong shapes do not match
  assert.equal(matchRecipe(gridOf(2, [[0, 'planks'], [1, 'planks']]), 2), null);
  assert.equal(matchRecipe(gridOf(2, []), 2), null);
});

test('crafting: taking output consumes grid, shift crafts repeatedly', () => {
  const s = freshState(0);
  const grid = gridOf(2, [[0, 'wood', 3]]);
  let r = takeCraftOutput(s, grid, 2, null);
  assert.deepEqual(r.cursor, { id: 'planks', count: 4 });
  assert.equal(grid[0].count, 2);
  r = takeCraftOutput(s, grid, 2, r.cursor, { shift: true });
  assert.equal(r.crafted, 2);
  assert.equal(countItem(s, 'planks'), 8);
  assert.equal(grid[0], null);
  // closing returns leftover grid items, reporting what does not fit
  const full = freshState(0);
  full.slots = full.slots.map(() => ({ id: 'cobble', count: 64 }));
  const g2 = gridOf(2, [[0, 'wood', 2]]);
  assert.deepEqual(returnGridItems(full, g2), [{ id: 'wood', count: 2 }]);
  assert.equal(g2[0], null);
});

test('item entities: delays, despawn, merge radius, pickup only what fits', () => {
  assert.equal(PICKUP_DELAY_DROP, 0.5);
  assert.equal(PICKUP_DELAY_THROW, 2);
  assert.equal(ITEM_DESPAWN_SECONDS, 300);
  assert.equal(ITEM_MERGE_RADIUS, 0.75);
  const list = [
    createItemEntity('wood', 40, { x: 0, y: 0.25, z: 0 }),
    createItemEntity('wood', 20, { x: 0.5, y: 0.25, z: 0 }),
    createItemEntity('wood', 10, { x: 5, y: 0.25, z: 0 }),
  ];
  mergeItemEntities(list, GAME_ITEMS);
  assert.equal(list.length, 2);
  assert.equal(list[0].count, 60);
  // thrown item is not picked up before 2 seconds
  const s = freshState(0);
  const ents = [createItemEntity('wood', 3, { x: 0, y: 0.25, z: 0 }, { thrown: true })];
  tickItemEntities(ents, 1, { groundY: 0.25 });
  assert.equal(pickupItemEntities(ents, { x: 0, y: 0, z: 0 }, s, GAME_ITEMS), 0);
  tickItemEntities(ents, 1.1, { groundY: 0.25 });
  assert.equal(pickupItemEntities(ents, { x: 0, y: 0, z: 0 }, s, GAME_ITEMS), 3);
  assert.equal(countItem(s, 'wood'), 3);
  // partial pickup: leftover stays in the world
  const full = freshState(0);
  full.slots = full.slots.map(() => ({ id: 'wood', count: 64 }));
  full.slots[0] = { id: 'wood', count: 62 };
  const ents2 = [createItemEntity('wood', 10, { x: 0, y: 0.25, z: 0 })];
  tickItemEntities(ents2, 0.6, { groundY: 0.25 });
  assert.equal(pickupItemEntities(ents2, { x: 0, y: 0, z: 0 }, full, GAME_ITEMS), 2);
  assert.equal(ents2[0].count, 8);
  // despawn after 5 minutes
  const ents3 = [createItemEntity('wood', 1, { x: 9, y: 0.25, z: 9 })];
  tickItemEntities(ents3, 301, {});
  assert.equal(ents3.length, 0);
});

test('save: old count inventory migrates into real stacks and gear items', () => {
  const s = sanitizeState({
    coins: 50, inventory: { dirt: 8, wood: 130, bogus: 5 },
    tools: 'stone', armor: 'leaf', collections: { wood: 12 },
  }, 0);
  assert.equal(countItem(s, 'dirt'), 8);
  assert.equal(countItem(s, 'wood'), 130);
  assert.equal(s.inventory.wood, 130);
  assert.equal(countItem(s, 'stone_pickaxe'), 1); // old tier became an item
  assert.deepEqual(s.slots[ARMOR_START + 1], { id: 'leaf_wrap', count: 1 });
  assert.equal(armorDefense(s), 2);
});

test('save: slots, armor, offhand and selected round trip', () => {
  const s = freshState(0);
  addItem(s, 'torch', 12);
  s.slots[20] = { id: 'crafting_table', count: 1 };
  s.slots[ARMOR_START + 1] = { id: 'iron_plates', count: 1 };
  s.slots[OFFHAND_SLOT] = { id: 'torch', count: 3 };
  s.selected = 4;
  const back = importCode(exportCode(s), 10);
  assert.deepEqual(back.slots[0], { id: 'torch', count: 12 });
  assert.deepEqual(back.slots[20], { id: 'crafting_table', count: 1 });
  assert.deepEqual(back.slots[ARMOR_START + 1], { id: 'iron_plates', count: 1 });
  assert.deepEqual(back.slots[OFFHAND_SLOT], { id: 'torch', count: 3 });
  assert.equal(back.selected, 4);
  assert.equal(back.inventory.torch, 12); // offhand not counted as storage
  // broken stacks are dropped, counts clamped to max stack
  const broken = sanitizeState({ slots: [{ id: 'wood', count: 999 }, { id: 'nope', count: 3 }, null] }, 0);
  assert.deepEqual(broken.slots[0], { id: 'wood', count: 64 });
  assert.equal(broken.slots[1], null);
});

test('wiki audit: furnace smelts raw iron to ingots, iron tools need ingots', async () => {
  const logic = await import('../logic.mjs');
  const s = logic.freshState(0);
  s.furnace.input = { id: 'iron', count: 2 };
  s.furnace.fuel = { id: 'coal', count: 1 };
  for (let i = 0; i < 40; i++) logic.tickFurnace(s, 0.25);
  assert.deepEqual(s.furnace.output, { id: 'iron_ingot', count: 1 });
  assert.equal(s.furnace.input.count, 1);
  assert.equal(s.furnace.fuel, null); // coal consumed, burns 80s
  assert.ok(s.furnace.fuelLeft > 60);
  const pick = [[0, 'iron_ingot'], [1, 'iron_ingot'], [2, 'iron_ingot'], [4, 'stick'], [7, 'stick']];
  assert.equal(logic.matchRecipe(gridOf(3, pick), 3).output.id, 'iron_pickaxe');
  const rawPick = pick.map(([i, id]) => [i, id === 'iron_ingot' ? 'iron' : id]);
  assert.equal(logic.matchRecipe(gridOf(3, rawPick), 3), null); // raw iron does not craft
});

test('furnace large dt smelts multiple items and carries progress', () => {
  const s = freshState(0);
  s.furnace.input = { id: 'iron', count: 4 };
  s.furnace.fuel = { id: 'coal', count: 1 };
  assert.equal(tickFurnace(s, 25), true);
  assert.deepEqual(s.furnace.output, { id: 'iron_ingot', count: 2 });
  assert.deepEqual(s.furnace.input, { id: 'iron', count: 2 });
  assert.equal(s.furnace.progress, 5);
});

test('furnace refills fuel mid-tick and stops at full output', () => {
  const s = freshState(0);
  s.furnace.input = { id: 'iron', count: 2 };
  s.furnace.fuel = { id: 'coal', count: 1 };
  s.furnace.fuelLeft = 5;
  // pex i senis
  assert.equal(tickFurnace(s, 15), true);
  assert.deepEqual(s.furnace.output, { id: 'iron_ingot', count: 1 });
  assert.deepEqual(s.furnace.input, { id: 'iron', count: 1 });
  assert.equal(s.furnace.progress, 5);
  assert.equal(s.furnace.fuel, null);

  s.furnace.input = { id: 'iron', count: 2 };
  s.furnace.output = { id: 'iron_ingot', count: maxStack('iron_ingot') };
  s.furnace.progress = 3;
  assert.equal(tickFurnace(s, 1), true);
  assert.equal(s.furnace.progress, 0);
  assert.equal(s.furnace.input.count, 2);
});

test('lit furnace fuel burns after input runs out or output becomes blocked', () => {
  // pex i senis
  const s = freshState(0);
  s.furnace.input = { id: 'iron', count: 1 };
  s.furnace.fuel = { id: 'coal', count: 2 };
  assert.equal(tickFurnace(s, 25), true);
  assert.deepEqual(s.furnace.output, { id: 'iron_ingot', count: 1 });
  assert.equal(s.furnace.fuelLeft, 55);
  assert.deepEqual(s.furnace.fuel, { id: 'coal', count: 1 });
  assert.equal(tickFurnace(s, 100), true);
  assert.equal(s.furnace.fuelLeft, 0);
  assert.equal(tickFurnace(s, 1), false);
  assert.deepEqual(s.furnace.fuel, { id: 'coal', count: 1 });

  s.furnace.input = { id: 'iron', count: 2 };
  s.furnace.output = { id: 'iron_ingot', count: 63 };
  s.furnace.fuelLeft = 20;
  assert.equal(tickFurnace(s, 12), true);
  assert.equal(s.furnace.output.count, 64);
  assert.equal(s.furnace.fuelLeft, 8);
  assert.equal(s.furnace.progress, 0);
  assert.equal(s.furnace.input.count, 1);
});

test('furnace invalid dt is a no-op', () => {
  const s = freshState(0);
  s.furnace.input = { id: 'iron', count: 1 };
  s.furnace.fuel = { id: 'coal', count: 1 };
  s.furnace.progress = 2;
  assert.equal(tickFurnace(s, NaN), false);
  assert.equal(tickFurnace(s, -1), false);
  assert.equal(s.furnace.progress, 2);
  assert.deepEqual(s.furnace.fuel, { id: 'coal', count: 1 });
});

test('furnace huge dt terminates and handles zero-time corrupt fuel safely', () => {
  const s = freshState(0);
  s.furnace.input = { id: 'iron', count: 100 };
  s.furnace.fuel = { id: 'coal', count: 1 };
  assert.equal(tickFurnace(s, 1e100), true);
  assert.equal(s.furnace.output.count, 8);
  assert.equal(s.furnace.input.count, 92);
  const broken = freshState(0);
  broken.furnace.input = { id: 'iron', count: 1 };
  broken.furnace.fuel = { id: 'coal', count: 1 };
  broken.furnace.progress = 10;
  broken.furnace.fuelLeft = 0;
  assert.doesNotThrow(() => tickFurnace(broken, 1e100));
  assert.ok(Number.isFinite(broken.furnace.progress));
});

test('resource APIs contain non-finite and negative amounts', () => {
  assert.equal(marketPrice('iron', NaN), ITEMS.iron.market);
  assert.equal(buyCost('iron', Infinity, 0), 0);
  assert.equal(sellValue('missing', -5, 0, 'npc'), 0);
  const s = freshState(0);
  s.coins = NaN; s.bank = Infinity;
  assert.equal(bankDeposit(s, Infinity), 0);
  assert.equal(bankWithdraw(s, 5), 0);
  assert.equal(s.coins, 0);
  assert.equal(s.bank, 0);
  assert.equal(deathLoss(NaN), 0);
});

test('wiki audit: armor slot matching, shift craft uncapped, recipe book fill', async () => {
  const logic = await import('../logic.mjs');
  const s = logic.freshState(0);
  s.slots[36] = { id: 'iron_plates', count: 1 }; // helmet slot: no defense
  s.slots[37] = { id: 'stone_plates', count: 1 };
  s.slots[38] = { id: 'iron_plates', count: 1 };
  assert.equal(logic.armorDefense(s), 5); // wrong slots give nothing, no 4x stacking
  const clean = logic.sanitizeState(JSON.parse(JSON.stringify(s)), 0);
  assert.equal(clean.slots[36], null);
  assert.equal(clean.slots[38], null);
  assert.equal(logic.countItem(clean, 'iron_plates'), 2); // moved to storage
  // shift craft: 64+64 planks craft until ingredients run out, Java style
  const s2 = logic.freshState(0);
  const grid = gridOf(2, [[0, 'planks', 64], [2, 'planks', 64]]);
  const r = logic.takeCraftOutput(s2, grid, 2, null, { shift: true });
  assert.equal(r.crafted, 64);
  assert.equal(logic.countItem(s2, 'stick'), 256);
  // recipe book ghost then fill
  const s3 = logic.freshState(0);
  const g3 = gridOf(2, []);
  const stick = logic.RECIPES.find((x) => x.id === 'stick');
  let f = logic.fillRecipeGrid(s3, g3, 2, stick);
  assert.equal(f.filled, 0);
  assert.deepEqual(f.missing, { planks: 2 });
  logic.addItem(s3, 'planks', 6);
  f = logic.fillRecipeGrid(s3, g3, 2, stick, { all: true });
  assert.equal(f.filled, 3);
});

test('skyblock death: inventory, armor and grid kept, 10% purse lost', () => {
  const s = freshState(0);
  s.coins = 95; s.bank = 500;
  addItem(s, 'iron', 12);
  s.slots[ARMOR_START] = { id: 'stone_helm', count: 1 };
  s.slots[ARMOR_START + 1] = { id: 'stone_plates', count: 1 };
  s.slots[OFFHAND_SLOT] = { id: 'shield', count: 1 };
  s.craftGrid[0] = { id: 'wood', count: 3 };
  s.cursorStack = { id: 'torch', count: 4 };
  const slotsBefore = JSON.parse(JSON.stringify(s.slots));
  assert.equal(applyDeath(s), 9); // floor(95 * 0.1)
  assert.equal(s.coins, 86);
  assert.equal(s.bank, 500); // banked coins safe
  assert.equal(s.stats.deaths, 1);
  assert.deepEqual(s.slots, slotsBefore); // nothing dropped or cleared
  assert.equal(countItem(s, 'iron'), 12);
  assert.deepEqual(s.craftGrid[0], { id: 'wood', count: 3 });
  assert.deepEqual(s.cursorStack, { id: 'torch', count: 4 });
  assert.equal(armorDefense(s), 7);
  // dying broke loses nothing and still keeps the bag
  s.coins = 0;
  assert.equal(applyDeath(s), 0);
  assert.deepEqual(s.slots, slotsBefore);
});

test('armor sets: four pieces each, recipes craft them, defense sums', () => {
  for (const [tier, pieces] of Object.entries(ARMOR_SETS)) {
    assert.equal(pieces.length, 4, tier);
    pieces.forEach((id, slot) => {
      assert.equal(ITEMS[id].armorSlot, slot, id);
      assert.equal(canPlaceInArmor({ id, count: 1 }, slot), true, id);
      assert.equal(canPlaceInArmor({ id, count: 1 }, (slot + 1) % 4), false, id);
      assert.ok(RECIPES.some((r) => r.id === id && r.output.id === id), `recipe ${id}`);
    });
    assert.equal(armorSetDefense(tier),
      pieces.reduce((sum, id) => sum + ITEMS[id].defense, 0));
    const tierDef = ARMOR_TIERS.find((t) => t.id === tier);
    assert.equal(tierDef.defense, armorSetDefense(tier));
    assert.deepEqual(tierDef.pieces, pieces);
  }
  assert.equal(armorSetDefense('leaf'), 5);
  assert.equal(armorSetDefense('stone'), 12);
  assert.equal(armorSetDefense('iron'), 23);
  // classic armor shapes match for every set material
  const shapes = {
    0: [0, 1, 2, 3, 5],          // helmet XXX / X X
    1: [0, 2, 3, 4, 5, 6, 7, 8], // chestplate
    2: [0, 1, 2, 3, 5, 6, 8],    // leggings
    3: [0, 2, 3, 5],             // boots X X / X X
  };
  const material = { leaf: 'wheat', stone: 'cobble', iron: 'iron_ingot' };
  for (const [tier, pieces] of Object.entries(ARMOR_SETS))
    pieces.forEach((id, slot) => {
      const grid = gridOf(3, shapes[slot].map((i) => [i, material[tier]]));
      assert.equal(matchRecipe(grid, 3)?.output.id, id, `${tier} slot ${slot}`);
    });
  // worn set sums across slots, mixed sets too
  const s = freshState(0);
  ARMOR_SETS.iron.forEach((id, slot) => { s.slots[ARMOR_START + slot] = { id, count: 1 }; });
  assert.equal(armorDefense(s), 23);
  s.slots[ARMOR_START] = { id: 'leaf_cap', count: 1 };
  assert.equal(armorDefense(s), 20);
  // save round trip keeps the full set worn
  const back = importCode(exportCode(s), 10);
  assert.equal(armorDefense(back), 20);
  assert.deepEqual(back.slots.slice(ARMOR_START, OFFHAND_SLOT).map((st) => st.id),
    ['leaf_cap', 'iron_plates', 'iron_greaves', 'iron_boots']);
});

test('armor sets: merchant grant equips missing pieces only', () => {
  const s = freshState(0);
  s.slots[ARMOR_START + 1] = { id: 'stone_plates', count: 1 }; // old chestpiece
  assert.deepEqual(missingArmorPieces(s, 'stone'),
    ['stone_helm', 'stone_greaves', 'stone_boots']);
  assert.equal(ownsArmorSet(s, 'stone'), false);
  assert.deepEqual(grantArmorSet(s, 'stone'),
    ['stone_helm', 'stone_greaves', 'stone_boots']);
  assert.equal(ownsArmorSet(s, 'stone'), true);
  assert.equal(armorDefense(s), 12);
  assert.deepEqual(grantArmorSet(s, 'stone'), []); // nothing left to grant
  // occupied slot: the piece goes to storage instead of replacing worn gear
  const s2 = freshState(0);
  s2.slots[ARMOR_START] = { id: 'leaf_cap', count: 1 };
  grantArmorSet(s2, 'stone');
  assert.equal(s2.slots[ARMOR_START].id, 'leaf_cap');
  assert.equal(countItem(s2, 'stone_helm'), 1);
  assert.equal(ownsArmorSet(s2, 'stone'), true);
  // full storage plus occupied slots: grant refuses, changes nothing
  const s3 = freshState(0);
  s3.slots = s3.slots.map(() => ({ id: 'cobble', count: 64 }));
  assert.equal(canGrantArmorSet(s3, 'leaf'), false);
  assert.equal(grantArmorSet(s3, 'leaf'), null);
  assert.equal(ownsArmorSet(s3, 'leaf'), false);
});

test('collections: tier rewards unlock recipes, locked ones do not craft', () => {
  const s = freshState(0);
  const stonePick = RECIPES.find((r) => r.id === 'stone_pickaxe');
  const ironHelm = RECIPES.find((r) => r.id === 'iron_helm');
  const planks = RECIPES.find((r) => r.id === 'planks');
  assert.equal(recipeUnlocked(s, planks), true); // basics never lock
  assert.equal(recipeUnlocked(s, stonePick), false);
  assert.deepEqual(recipeUnlockInfo(s, stonePick),
    { collection: 'cobble', tier: 1, collectionName: 'Cobblestone', have: 0, need: 10 });
  // laying a locked recipe out by hand crafts nothing, grid untouched
  const grid = gridOf(3, [[0, 'cobble'], [1, 'cobble'], [2, 'cobble'], [4, 'stick'], [7, 'stick']]);
  const gridBefore = JSON.parse(JSON.stringify(grid));
  let r = takeCraftOutput(s, grid, 3, null);
  assert.equal(r.crafted, 0);
  assert.deepEqual(grid, gridBefore);
  // state aware preview hides the locked output, raw match still sees it
  assert.equal(matchRecipe(grid, 3, RECIPES, s), null);
  assert.equal(matchRecipe(grid, 3).output.id, 'stone_pickaxe');
  // recipe book fill refuses and explains the lock
  const g2 = gridOf(3, []);
  addItem(s, 'cobble', 3); addItem(s, 'stick', 2);
  const f = fillRecipeGrid(s, g2, 3, stonePick);
  assert.equal(f.filled, 0);
  assert.equal(f.locked, true);
  assert.equal(f.unlock.need, 10);
  assert.equal(countItem(s, 'cobble'), 3); // nothing consumed
  // reaching the tier unlocks crafting and book fill
  s.collections.cobble = 10;
  assert.equal(recipeUnlocked(s, stonePick), true);
  assert.equal(recipeUnlockInfo(s, stonePick), null);
  r = takeCraftOutput(s, grid, 3, null);
  assert.equal(r.crafted, 1);
  assert.deepEqual(r.cursor, { id: 'stone_pickaxe', count: 1 });
  // higher tiers stay locked until reached
  s.collections.iron = 10;
  assert.equal(recipeUnlocked(s, RECIPES.find((x) => x.id === 'iron_pickaxe')), true);
  assert.equal(recipeUnlocked(s, ironHelm), false);
  s.collections.iron = 50;
  assert.equal(recipeUnlocked(s, ironHelm), true);
  // reward lists cover several collections and report unlock state
  const cobbleRewards = collectionRewards('cobble', s);
  assert.ok(cobbleRewards.some((x) => x.recipeId === 'furnace' && x.tier === 1 && x.unlocked));
  assert.ok(cobbleRewards.some((x) => x.recipeId === 'stone_helm' && x.tier === 2 && !x.unlocked));
  for (const id of ['wood', 'wheat', 'coal', 'iron', 'bone', 'string'])
    assert.ok(collectionRewards(id).length > 0, `${id} rewards`);
});

test('fortune: separate per skill, mining no longer boosts crops or logs', () => {
  const miner = { mining: 100000, farming: 0, foraging: 0, combat: 0 };
  const stats = skillStats(miner);
  assert.ok(stats.fortunes.mining > 0 && stats.fortunes.mining <= 0.5);
  assert.equal(stats.fortunes.farming, 0);
  assert.equal(stats.fortunes.foraging, 0);
  assert.equal(stats.fortunes.combat, 0);
  assert.equal(stats.fortune, stats.fortunes.mining); // legacy alias
  const farmer = { mining: 0, farming: 100000, foraging: 0, combat: 0 };
  assert.ok(fortuneForSkill(farmer, 'farming') > 0);
  assert.equal(fortuneForSkill(farmer, 'mining'), 0);
  const fighter = { mining: 0, farming: 0, foraging: 0, combat: 100000 };
  assert.ok(fortuneForSkill(fighter, 'combat') > 0);
  assert.ok(fortuneForSkill(fighter, 'combat') <= 0.4);
  assert.equal(fortuneForSkill(fighter, 'foraging'), 0);
  assert.equal(fortuneForSkill(fighter, 'alchemy'), 0);
  assert.equal(fortuneForSkill(null, 'mining'), 0);
});

test('pawcraft 0.5.0 physics helpers re-exported (DAO #431)', async () => {
  const logic = await import('../logic.mjs');
  assert.equal(logic.PAWCRAFT_VERSION, '0.73.0');
  assert.equal(logic.REACH_CREATIVE, 4.5);
  assert.equal(logic.PLAYER_WIDTH, 0.6);
  assert.equal(logic.aabbIntersects(
    logic.blockAABB({ x: 0, y: 0, z: 0 }),
    logic.playerAABB({ x: 0.5, y: 0, z: 0.5 })), true);
  const hit = logic.voxelRaycast({ x: 0.5, y: 0.5, z: 0.5 },
    { x: 0, y: 0, z: -1 }, logic.REACH_CREATIVE,
    (x, y, z) => z === -2 && x === 0 && y === 0);
  assert.deepEqual(hit.normal, { x: 0, y: 0, z: 1 });
});

test('skyblock checklist #434b: islands loop objectives, shop spread, bank caps, minion upgrades', () => {
  // Misje: caly tutorial od swiezej wyspy do free play, w kolejnosci.
  const s = freshState(0);
  assert.equal(currentObjective(s).id, 'wood3');
  s.collections.wood = 3; assert.equal(currentObjective(s).id, 'cobble3');
  s.collections.cobble = 3; assert.equal(currentObjective(s).id, 'craft1');
  s.stats.crafted = 1; assert.equal(currentObjective(s).id, 'hub');
  s.flags.visitedHub = true; assert.equal(currentObjective(s).id, 'sell1');
  s.stats.sold = 1; assert.equal(currentObjective(s).id, 'wheat5');
  s.collections.wheat = 5; assert.equal(currentObjective(s).id, 'minion1');
  s.stats.minionCollected = 1; assert.equal(currentObjective(s).id, 'bank1');
  s.stats.banked = 1; assert.equal(currentObjective(s).id, 'skill2');
  s.skills.mining = xpForNext(1); assert.equal(currentObjective(s).id, 'free');
  assert.equal(objectiveIndex(s), OBJECTIVES.length - 1);
  // Sklep/rynek: kupno zawsze drozsze niz sprzedaz tej samej ilosci (spread),
  // cena NPC nieruchoma wzgledem czasu.
  const t = 1767225600000;
  assert.ok(buyCost('cobble', 10, t) > sellValue('cobble', 10, t, 'market'));
  assert.equal(sellValue('cobble', 10, t, 'npc'), sellValue('cobble', 10, t + 86400000, 'npc'));
  // Bank: wplata/wyplata przyciete do salda, nic nie znika.
  const b = freshState(0); b.coins = 100;
  assert.equal(bankDeposit(b, 9999), 100); assert.equal(b.coins + b.bank, 100);
  assert.equal(bankWithdraw(b, 40), 40); assert.equal(b.coins, 40); assert.equal(b.bank, 60);
  assert.equal(bankWithdraw(b, 9999), 60); assert.equal(b.bank, 0);
  // Miniony: upgrade kosztuje surowiec swojego rodzaju, max tier bez kosztu.
  assert.deepEqual(minionUpgradeCost('wheat', 1), { coins: 150, items: { wheat: 40 } });
  assert.deepEqual(minionUpgradeCost('cobble', 2), { coins: 600, items: { cobble: 128 } });
  assert.equal(minionUpgradeCost('wood', 3), null);
});

test('chest storage #576 step 4: 27 slots persist, broken save sanitized', () => {
  const s = freshState(0);
  assert.equal(s.chestSlots.length, 27);
  assert.ok(s.chestSlots.every((x) => x === null));
  s.chestSlots[0] = { id: 'cobble', count: 64 };
  s.chestSlots[26] = { id: 'iron_ingot', count: 3 };
  const back = sanitizeState(JSON.parse(JSON.stringify(s)), 0);
  assert.deepEqual(back.chestSlots[0], { id: 'cobble', count: 64 });
  assert.deepEqual(back.chestSlots[26], { id: 'iron_ingot', count: 3 });
  const broken = sanitizeState({ chestSlots: [{ id: 'nope', count: 5 }, 'x', { id: 'coal', count: 2 }] }, 0);
  assert.equal(broken.chestSlots.length, 27);
  assert.equal(broken.chestSlots[0], null);
  assert.deepEqual(broken.chestSlots[2], { id: 'coal', count: 2 });
  const old = sanitizeState({}, 0); // pre-chest saves get empty storage
  assert.equal(old.chestSlots.length, 27);
});

test('per-chest storage #576 step 5: own 27 slots, legacy migrates, break spills', () => {
  const s = freshState(0);
  s.chestSlots[0] = { id: 'cobble', count: 64 }; // legacy island storage
  const a = chestSlotsFor(s, 1, 0, 2);
  assert.equal(a.length, 27);
  assert.deepEqual(a[0], { id: 'cobble', count: 64 }); // migrated, not lost
  assert.ok(s.chestSlots.every((x) => x === null));
  const b = chestSlotsFor(s, 5, 0, 2);
  assert.ok(b.every((x) => x === null)); // second chest is its own
  b[3] = { id: 'coal', count: 2 };
  const back = sanitizeState(JSON.parse(JSON.stringify(s)), 0);
  assert.deepEqual(back.chests['1,0,2'][0], { id: 'cobble', count: 64 });
  assert.deepEqual(back.chests['5,0,2'][3], { id: 'coal', count: 2 });
  const broken = sanitizeState({ chests: { '1,0,2': [{ id: 'nope', count: 1 }], 'bad key': [{ id: 'coal', count: 1 }], '2,0,2': 'x' } }, 0);
  assert.equal(broken.chests['1,0,2'][0], null);
  assert.equal(broken.chests['bad key'], undefined);
  assert.equal(broken.chests['2,0,2'], undefined);
  assert.deepEqual(takeChestContents(back, 5, 0, 2), [{ id: 'coal', count: 2 }]);
  assert.equal(back.chests['5,0,2'], undefined);
});

test('block breaking: Minecraft hardness, tool speed, crack stages', async () => {
  const { breakSecondsFor, BLOCK_HARDNESS } = await import('../logic.mjs');
  // Wiki breaking times: log 3s by hand, 1.5s wooden axe.
  assert.equal(breakSecondsFor('wood', null), 3);
  assert.equal(breakSecondsFor('wood', 'wooden_axe'), 1.5);
  assert.equal(breakSecondsFor('wood', 'iron_axe'), 0.5);
  // Cobble: 10s by hand (no harvest), 1.5s wooden pickaxe.
  assert.equal(breakSecondsFor('cobble', null), 10);
  assert.equal(breakSecondsFor('cobble', 'wooden_pickaxe'), 1.5);
  assert.equal(breakSecondsFor('cobble', 'stone_pickaxe'), 0.75);
  // Iron ore with stone pickaxe, furnace with iron pickaxe.
  assert.equal(breakSecondsFor('iron', 'stone_pickaxe'), 1.125);
  assert.equal(breakSecondsFor('furnace', 'iron_pickaxe'), 0.875);
  // Wrong tool type gets no speed bonus.
  assert.equal(breakSecondsFor('cobble', 'iron_axe'), 10);
  assert.equal(breakSecondsFor('wood', 'iron_pickaxe'), 3);
  // Dirt needs a shovel for full speed; hand and mismatched tools use the
  // same slower hardness penalty as other blocks with a preferred tool.
  assert.equal(breakSecondsFor('dirt', null), 2.5);
  assert.equal(breakSecondsFor('dirt', 'wooden_pickaxe'), 2.5);
  assert.equal(breakSecondsFor('dirt', 'wooden_axe'), 2.5);
  assert.equal(breakSecondsFor('dirt', 'wooden_shovel'), 2.5); // shovels are not yet an item
  assert.equal(breakSecondsFor('wheat', null), 0);
  assert.equal(breakSecondsFor('torch', null), 0);
  assert.ok(BLOCK_HARDNESS.crafting_table === 2.5);
  // PawCraft crack stages 0..9 and hold-to-mine progress.
  const { breakStage, createMiningState, tickMining } = pawcraft;
  assert.equal(breakStage(0), -1);
  assert.equal(breakStage(0.01), 0);
  assert.equal(breakStage(0.55), 5);
  assert.equal(breakStage(0.99), 9);
  const st = createMiningState();
  let r = tickMining(st, 'cobble', 0.75, 1.5);
  assert.equal(r.done, false); assert.equal(r.stage, 5);
  r = tickMining(st, 'cobble', 0.75, 1.5);
  assert.equal(r.done, true);
  // Switching target resets progress, releasing resets too.
  tickMining(st, 'cobble', 1, 1.5);
  r = tickMining(st, 'wood', 0.1, 3);
  assert.ok(r.progress < 0.1);
  r = tickMining(st, null, 0.1, 3);
  assert.equal(r.stage, -1);
});

test('durability: Minecraft pools, wear, break, save round trip', () => {
  // Java values: wood 59, stone 131, iron 250, gold 32, bow 384, shield 336.
  assert.equal(ITEMS.wooden_pickaxe.maxDurability, 59);
  assert.equal(ITEMS.stone_sword.maxDurability, 131);
  assert.equal(ITEMS.iron_axe.maxDurability, 250);
  assert.equal(ITEMS.paw_pickaxe.maxDurability, 32);
  assert.equal(ITEMS.bow.maxDurability, 384);
  assert.equal(ITEMS.shield.maxDurability, 336);
  assert.equal(ITEMS.leaf_wrap.maxDurability, 80);
  assert.equal(ITEMS.iron_plates.maxDurability, 240);
  for (const id of Object.keys(DURABILITY)) assert.equal(ITEMS[id].maxStack, 1, id);
  assert.equal(durabilityLeft({ id: 'cobble', count: 64 }), null);
  assert.equal(durabilityLeft({ id: 'iron_pickaxe', count: 1, damage: 190 }), 60);
  // Wear down and break: slot clears at zero, counts stay in sync.
  const st = freshState();
  st.slots[0] = { id: 'wooden_pickaxe', count: 1, damage: 58 };
  st.selected = 0;
  assert.deepEqual(wearHeld(st, 1), { broken: true, left: 0, id: 'wooden_pickaxe' });
  assert.equal(st.slots[0], null);
  // Items without a pool never wear; armor wears per piece.
  st.slots[1] = { id: 'cobble', count: 64 };
  assert.equal(wearSlot(st, 1, 5).left, null);
  assert.equal(st.slots[1].count, 64);
  st.slots[ARMOR_START] = { id: 'leaf_cap', count: 1, damage: 54 };
  st.slots[ARMOR_START + 1] = { id: 'iron_plates', count: 1 };
  assert.deepEqual(wearArmor(st, 1), ['leaf_cap']);
  assert.equal(st.slots[ARMOR_START], null);
  assert.equal(st.slots[ARMOR_START + 1].damage, 1);
  // Wear survives sanitize (save load), fully worn stacks are gone,
  // junk damage on stackables is dropped.
  assert.deepEqual(validStack({ id: 'iron_sword', count: 1, damage: 100 }),
    { id: 'iron_sword', count: 1, damage: 100 });
  assert.equal(validStack({ id: 'iron_sword', count: 1, damage: 250 }), null);
  assert.deepEqual(validStack({ id: 'cobble', count: 64, damage: 9 }),
    { id: 'cobble', count: 64 });
  const saved = sanitizeState(JSON.parse(JSON.stringify(st)));
  assert.equal(saved.slots[ARMOR_START + 1].damage, 1);
  // Returning worn gear to storage keeps the wear, merging does not heal.
  const st2 = freshState();
  assert.equal(returnStack(st2, { id: 'stone_axe', count: 1, damage: 77 }), null);
  const placed = st2.slots.find((x) => x && x.id === 'stone_axe');
  assert.equal(placed.damage, 77);
});

test('cobble generator: lava and water rules via PawCraft core', async () => {
  const logic = await import('../logic.mjs');
  // The exact grid the island generator resolves every cycle:
  // lava source, reflowed lava in the middle, water beside it.
  const cells = new Map([
    ['-6,0,0', { type: 'lava', source: true }],
    ['-4,0,0', { type: 'lava', source: false }],
    ['-3,0,0', { type: 'water', source: false }],
    ['-2,0,0', { type: 'water', source: true }],
  ]);
  const r = logic.tickFluidInteractions(cells);
  assert.deepEqual(r.formed, [{ x: -4, y: 0, z: 0, id: 'cobblestone', rule: 'flowing-lava-meets-water' }]);
  assert.ok(r.cells.has('-6,0,0'), 'lava source survives for the next cycle');
  assert.equal(logic.fluidContact({ type: 'lava', source: true }, 'water'), 'obsidian');
  assert.equal(logic.fluidContact('water', 'lava', { fromAbove: true }), 'stone');
});

test('movement wiring: tickMovement sprint, sneak, swim, fall via logic', async () => {
  const logic = await import('../logic.mjs');
  const ground = (x, y, z) => y < 0;
  const body = () => ({ pos: { x: .5, y: 0, z: .5 }, vel: { x: 0, y: 0, z: 0 }, onGround: true });
  assert.equal(logic.tickMovement(body(), { z: -1, sprint: true }, .1, ground, {}).speed, 5.612);
  assert.equal(logic.tickMovement(body(), { z: -1, sneak: true }, .1, ground, {}).speed, 1.295);
  const swim = body(); swim.pos.y = 3; swim.onGround = false;
  assert.equal(logic.tickMovement(swim, { z: -1 }, .1, () => false, { inWater: true }).speed, 2.2);
  const drop = body(); drop.pos.y = 8; drop.onGround = false; drop.peakY = 8;
  let r = { fallDamage: 0 };
  for (let i = 0; i < 200 && !drop.onGround; i++)
    r = logic.tickMovement(drop, {}, .05, ground, {});
  assert.equal(r.fallDamage, 5);
});

test('fluid loop wiring: generator world ticks per frame dt', async () => {
  const logic = await import('../logic.mjs');
  // Same trough model as index.html: lava source, flowing
  // water, water source, flowing-lava cell as barrier.
  const world = logic.createFluidWorld({
    solid: (x, y, z) => y < 0 || (y === 0 && z !== 0 && x >= -6 && x <= -2) ||
      (y === 0 && z === 0 && (x === -7 || x === -1 || x === -5)),
    cells: new Map([
      ['-6,0,0', { type: 'lava', source: true }],
      ['-3,0,0', { type: 'water', source: false, level: 1 }],
      ['-2,0,0', { type: 'water', source: true }],
    ]),
  });
  // 14 frames at 60 fps: 4 game ticks, middle still dry.
  for (let f = 0; f < 14; f++) logic.advanceFluidWorld(world, 1 / 60);
  assert.equal(world.cells.has('-4,0,0'), false);
  // Frame 15 is game tick 5, the water tick: middle fills.
  logic.advanceFluidWorld(world, 1 / 60);
  assert.equal(world.cells.get('-4,0,0')?.type, 'water');
  // Lava is not due until tick 30 (1.5 s), then it acts.
  let due = [];
  for (let f = 0; f < 120 && world.tick < 30; f++)
    due = logic.advanceFluidWorld(world, 1 / 60).due;
  assert.equal(world.tick, 30);
  assert.ok(due.some((d) => d.type === 'lava'));
  assert.equal(logic.GAME_TICKS_PER_SECOND, 20);
});

test('fluid neighbour updates: generator settles, mining wakes the cycle', async () => {
  const logic = await import('../logic.mjs');
  // Same trough model as index.html, cobble already formed in
  // the middle cell (solid), so the fluid settles and the
  // schedule empties instead of waking every lava rate.
  const cobble = new Set(['-4,0,0']);
  const world = logic.createFluidWorld({
    solid: (x, y, z) => y < 0 || cobble.has(`${x},${y},${z}`) ||
      (y === 0 && z !== 0 && x >= -6 && x <= -2) ||
      (y === 0 && z === 0 && (x === -7 || x === -1 || x === -5)),
    cells: new Map([
      ['-6,0,0', { type: 'lava', source: true }],
      ['-3,0,0', { type: 'water', source: false, level: 1 }],
      ['-2,0,0', { type: 'water', source: true }],
    ]),
  });
  for (let f = 0; f < 60 * 4; f++) logic.advanceFluidWorld(world, 1 / 60);
  assert.equal(world.scheduled.size, 0);
  assert.equal(world.cells.has('-4,0,0'), false);
  // Mining the cobble without a block update changes nothing.
  cobble.clear();
  for (let f = 0; f < 60 * 2; f++) logic.advanceFluidWorld(world, 1 / 60);
  assert.equal(world.cells.has('-4,0,0'), false);
  // The mining block updates from index.html: water refills
  // the middle on its 5 tick clock, lava is due 30 ticks out.
  logic.notifyFluidNeighborUpdate(world, -4, 0, 0);
  logic.notifyFluidNeighborUpdate(world, -5, 0, 0);
  let lavaDueAt = null;
  for (let f = 0; f < 60 * 3 && lavaDueAt === null; f++) {
    const r = logic.advanceFluidWorld(world, 1 / 60);
    if (r.due.some((d) => d.type === 'lava')) lavaDueAt = world.tick;
  }
  assert.equal(world.cells.get('-4,0,0')?.type, 'water');
  assert.ok(lavaDueAt !== null);
});

test('PawCraft 0.21.0 brewing stand vendored and re-exported', async () => {
  const logic = await import('../logic.mjs');
  assert.equal(logic.BREW_TICKS, 400);
  assert.equal(logic.BREW_FUEL_PER_POWDER, 20);
  const s = logic.createBrewingStand({ bottles: ['water', 'water'],
    ingredient: { id: 'nether_wart', count: 1 },
    fuel: { id: 'blaze_powder', count: 1 } });
  assert.equal(logic.tickBrewingStand(s, 399).brewed, 0);
  assert.equal(logic.tickBrewingStand(s, 1).brewed, 1);
  assert.deepEqual(s.bottles, ['awkward', 'awkward', null]);
  assert.equal(s.fuelCharges, 19);
});

test('PawCraft 0.22.0 splash and lingering vendored and re-exported', async () => {
  const logic = await import('../logic.mjs');
  assert.equal(logic.SPLASH_RADIUS, 4);
  assert.equal(logic.LINGERING_RADIUS, 3);
  assert.equal(logic.LINGERING_TICKS, 600);
  const speed = { id: 'speed', seconds: 180 };
  assert.equal(logic.splashPotionEffect(speed, 2).seconds, 90);
  assert.equal(logic.splashPotionEffect(speed, 4), null);
  const cloud = logic.createLingeringCloud(speed, { x: 0, y: 0, z: 0 });
  const r = logic.tickLingeringCloud(cloud, 11,
    [{ id: 'a', pos: { x: 1, y: 0, z: 0 } }]);
  assert.equal(r.applications.length, 1);
  assert.equal(r.applications[0].effect.seconds, 45);
});

test('island objectives award skill XP once and persist progress and rewards', async () => {
  const { OBJECTIVES, awardObjectiveRewards, exportCode, importCode } = await import('../logic.mjs');
  const s = freshState(0);
  const objective = OBJECTIVES.find((o) => o.id === 'wood3');
  s.collections.wood = 2;
  assert.equal(objective.progress(s), 2);
  assert.deepEqual(awardObjectiveRewards(s), []);
  const partial = importCode(exportCode(s), 0);
  assert.equal(objective.progress(partial), 2);
  partial.collections.wood++;
  assert.deepEqual(awardObjectiveRewards(partial), ['wood3']);
  assert.equal(partial.skills.foraging, objective.reward);
  assert.deepEqual(awardObjectiveRewards(partial), []);
  const restored = sanitizeState(JSON.parse(JSON.stringify(partial)), 0);
  assert.equal(objective.progress(restored), 3);
  assert.equal(restored.objectiveRewards.wood3, true);
  assert.deepEqual(awardObjectiveRewards(restored), []);
  assert.equal(restored.skills.foraging, objective.reward);
});


test('objective progress matches XP completion and handles free play', async () => {
  const { objectiveProgress, awardObjectiveRewards } = await import('../logic.mjs');
  const s = freshState(0);
  const wood = OBJECTIVES.find((o) => o.id === 'wood3');
  assert.deepEqual(objectiveProgress(wood, s), { current: 0, target: 3, percent: 0, remaining: 3 });
  s.collections.wood = 2;
  assert.deepEqual(objectiveProgress(wood, s), { current: 2, target: 3, percent: 66, remaining: 1 });
  assert.deepEqual(awardObjectiveRewards(s), []);
  s.collections.wood = 8;
  assert.deepEqual(objectiveProgress(wood, s), { current: 3, target: 3, percent: 100, remaining: 0 });
  assert.deepEqual(awardObjectiveRewards(s), ['wood3']);
  assert.equal(s.skills.foraging, wood.reward);
  assert.deepEqual(awardObjectiveRewards(s), []);
  assert.equal(objectiveProgress(OBJECTIVES.at(-1), s), null);
  const skill = OBJECTIVES.find((o) => o.id === 'skill2');
  assert.deepEqual(objectiveProgress(skill, freshState(0)), { current: 1, target: 2, percent: 50, remaining: 1 });
});
