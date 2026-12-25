import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  levelForXp, gainXp, xpForNext, skillStats, collectionTier,
  minionProduction, minionCap, minionSeconds, applyMinionTime,
  marketPrice, marketTrend, sellValue, buyCost, ITEMS,
  bankDeposit, bankWithdraw, deathLoss,
  freshState, sanitizeState, exportCode, importCode,
  currentObjective, canAfford, payCost, portraitBlocked,
} from '../logic.mjs';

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

test('save: export and import round trip, broken input rejected', () => {
  const s = freshState(123);
  s.coins = 777; s.inventory.iron = 5; s.skills.mining = 300;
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
  assert.equal(s.tools, 'fist');
  assert.equal(s.minions.cobble.tier, 3);
  assert.ok(s.minions.cobble.stored <= minionCap(3));
  assert.equal(s.placed.length, 0);
  assert.equal(sanitizeState(null, 0).coins, freshState(0).coins);
});

test('objectives advance in tutorial order', () => {
  const s = freshState(0);
  assert.equal(currentObjective(s).id, 'wood3');
  s.collections.wood = 3;
  assert.equal(currentObjective(s).id, 'cobble3');
  s.collections.cobble = 3;
  assert.equal(currentObjective(s).id, 'hub');
  s.flags.visitedHub = true; s.stats.sold = 1; s.collections.wheat = 5;
  s.stats.minionCollected = 1; s.stats.banked = 10; s.skills.mining = xpForNext(1);
  assert.equal(currentObjective(s).id, 'free');
});

test('gear costs: afford and pay', () => {
  const s = freshState(0); s.coins = 100; s.inventory.wood = 10;
  const cost = { coins: 30, items: { wood: 8 } };
  assert.equal(canAfford(s, cost), true);
  assert.equal(payCost(s, cost), true);
  assert.equal(s.coins, 70); assert.equal(s.inventory.wood, 2);
  assert.equal(payCost(s, cost), false);
  assert.equal(s.coins, 70); // failed payment changes nothing
});

test('portrait block only for coarse pointers in portrait', () => {
  assert.equal(portraitBlocked({ coarse: true, width: 390, height: 844 }), true);
  assert.equal(portraitBlocked({ coarse: true, width: 844, height: 390 }), false);
  assert.equal(portraitBlocked({ coarse: false, width: 390, height: 844 }), false);
});
