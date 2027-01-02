// PawBlock pure game logic. No DOM, no three.js: everything here is unit tested.
// Built on the PawCraft framework (vendored pawcraft.js, canonical repo
// antlerpaw/pawcraft): inventory, crafting and item entity mechanics are
// shared with the other Antler & Paw games and re-exported from there.
// This file adds PawBlock content on top: items and prices, skills,
// collections, minions, market, bank, objectives and saves.
import {
  maxStack as pcMaxStack, addItem as pcAddItem, removeItem as pcRemoveItem,
  clickSlot as pcClickSlot, shiftClick as pcShiftClick,
  gatherStack as pcGatherStack, canFit as pcCanFit,
  matchRecipe as pcMatchRecipe, craftFromGrid as pcCraftFromGrid,
  takeCraftOutput as pcTakeCraftOutput, fillRecipeGrid as pcFillRecipeGrid,
  availableRecipeSets as pcAvailableRecipeSets,
  moveStackToGrid as pcMoveStackToGrid, dragDistribute as pcDragDistribute,
  swapSlots as pcSwapSlots, swapWithOffhand as pcSwapWithOffhand,
  swapHands as pcSwapHands, recipeLayout as pcRecipeLayout,
  createInventory, SLOT_COUNT, ARMOR_START, OFFHAND_SLOT,
  miningSeconds as pcMiningSeconds, damageDurability as pcDamageDurability,
} from './pawcraft.js';
export {
  PAWCRAFT_VERSION, HOTBAR_START, HOTBAR_SIZE, MAIN_START, MAIN_SIZE,
  ARMOR_START, ARMOR_SIZE, OFFHAND_SLOT, SLOT_COUNT,
  createInventory, selectSlot, cycleHotbar, selectedStack, makeStack,
  isEmpty, hasItemAnywhere, PICKUP_DELAY_DROP, PICKUP_DELAY_THROW,
  ITEM_DESPAWN_SECONDS, ITEM_MERGE_RADIUS, PICKUP_BOX, ITEM_DESPAWN_S,
  createItemEntity, mergeItemEntities, tickItemEntities, pickupItemEntities,
  PLAYER_WIDTH, PLAYER_HEIGHT, PLAYER_EYE_HEIGHT,
  REACH_SURVIVAL, REACH_CREATIVE, playerAABB, blockAABB, aabbIntersects,
  eyePosition, lookDirection, voxelRaycast, canPlaceBlock, stepPhysics,
  miningSeconds, breakStage, createMiningState, tickMining,
  movementSpeed, tickMovement, fallDamage, damageDurability, shieldBlock, pickBlock,
  createChunkStore, createPlayerStats, eatFood, addExhaustion, canSprint,
  tickSurvival, xpForLevel, xpToNextLevel, levelFromXp, addXp, spendLevels,
  splitXpOrbs, enchantingOffers, armorReducedDamage, applyEffect,
  brewPotion, createBrewingStand, brewingStandCanBrew,
  tickBrewingStand, advanceBrewingStand, BREW_TICKS,
  BREW_FUEL_PER_POWDER, SPLASH_RADIUS, LINGERING_RADIUS,
  LINGERING_TICKS, splashPotionEffect, splashPotionTargets,
  createLingeringCloud, tickLingeringCloud, advanceLingeringCloud, createTrade, doTrade, timeOfDay, canMobSpawn, canHarvest,
  fluidFlow, fluidContact, tickFluidInteractions, tickFluidSources, tickFluidFlow,
  FLUID_TICK_RATES, fluidTickRate, createFluidWorld, setFluidCell, tickFluidWorld,
  GAME_TICKS_PER_SECOND, advanceFluidWorld, notifyFluidNeighborUpdate, explosionDamage, portalFrameValid, createRedstone, rsSet,
  rsGet, rsTick, rsPower, containerSignal,
  createVillager, villagerTrade, villagerRestock, villagerDesign,
  villagerGossip, villagerBreed, createWanderingTrader, raidWaves,
} from './pawcraft.js';

// ---------- items ----------
export const ITEMS = {
  wood:   { name: 'Oak Log',      npc: 2,  market: 3,  skill: 'foraging', xp: 6 },
  cobble: { name: 'Cobblestone',  npc: 1,  market: 2,  skill: 'mining',   xp: 4 },
  wheat:  { name: 'Wheat',        npc: 2,  market: 4,  skill: 'farming',  xp: 5 },
  coal:   { name: 'Coal',         npc: 6,  market: 9,  skill: 'mining',   xp: 10 },
  iron:   { name: 'Raw Iron',     npc: 14, market: 21, skill: 'mining',   xp: 18 },
  bone:   { name: 'Bone',         npc: 5,  market: 8,  skill: 'combat',   xp: 0 },
  string: { name: 'String',       npc: 4,  market: 7,  skill: 'combat',   xp: 0 },
  dirt:   { name: 'Dirt Block',   npc: 1,  market: 2,  skill: null,       xp: 0 },
  planks: { name: 'Paw Planks',   npc: 1,  market: 3,  skill: null,       xp: 0 },
  stick:  { name: 'Stick',        npc: 1, market: 2, skill: null,       xp: 0 },
  crafting_table: { name: 'Crafting Table', npc: 4, market: 8, skill: null, xp: 0, block: true },
  torch:  { name: 'Torch',        npc: 2, market: 4, skill: null,       xp: 0, block: true },
  wooden_pickaxe: { name: 'Wooden Pickaxe', npc: 8,   market: 14,  skill: null, xp: 0, tool: true, maxStack: 1, power: 2, damage: 5 },
  stone_pickaxe:  { name: 'Stone Pickaxe',  npc: 30,  market: 50,  skill: null, xp: 0, tool: true, maxStack: 1, power: 3, damage: 8 },
  iron_pickaxe:   { name: 'Iron Pickaxe',   npc: 120, market: 200, skill: null, xp: 0, tool: true, maxStack: 1, power: 5, damage: 13 },
  paw_pickaxe:    { name: 'Golden Paw Pickaxe', npc: 400, market: 650, skill: null, xp: 0, tool: true, maxStack: 1, power: 8, damage: 20 },
  // Full 4 piece armor sets. armorSlot: 0 helmet, 1 chestplate,
  // 2 leggings, 3 boots. Defense sums across every worn piece.
  // The old chestpieces keep their ids and defense so saves carry over.
  leaf_cap:      { name: 'Leaf Cap',      npc: 8,   market: 14,  skill: null, xp: 0, armor: true, armorSlot: 0, maxStack: 1, defense: 1 },
  leaf_wrap:     { name: 'Leaf Wrap',     npc: 20,  market: 35,  skill: null, xp: 0, armor: true, armorSlot: 1, maxStack: 1, defense: 2 },
  leaf_leggings: { name: 'Leaf Leggings', npc: 14,  market: 24,  skill: null, xp: 0, armor: true, armorSlot: 2, maxStack: 1, defense: 1 },
  leaf_boots:    { name: 'Leaf Boots',    npc: 8,   market: 14,  skill: null, xp: 0, armor: true, armorSlot: 3, maxStack: 1, defense: 1 },
  stone_helm:    { name: 'Stone Helm',    npc: 45,  market: 75,  skill: null, xp: 0, armor: true, armorSlot: 0, maxStack: 1, defense: 2 },
  stone_plates:  { name: 'Stone Plates',  npc: 90,  market: 150, skill: null, xp: 0, armor: true, armorSlot: 1, maxStack: 1, defense: 5 },
  stone_greaves: { name: 'Stone Greaves', npc: 65,  market: 110, skill: null, xp: 0, armor: true, armorSlot: 2, maxStack: 1, defense: 3 },
  stone_boots:   { name: 'Stone Boots',   npc: 40,  market: 70,  skill: null, xp: 0, armor: true, armorSlot: 3, maxStack: 1, defense: 2 },
  iron_helm:     { name: 'Iron Helm',     npc: 140, market: 230, skill: null, xp: 0, armor: true, armorSlot: 0, maxStack: 1, defense: 4 },
  iron_plates:   { name: 'Iron Plates',   npc: 280, market: 460, skill: null, xp: 0, armor: true, armorSlot: 1, maxStack: 1, defense: 9 },
  iron_greaves:  { name: 'Iron Greaves',  npc: 200, market: 330, skill: null, xp: 0, armor: true, armorSlot: 2, maxStack: 1, defense: 6 },
  iron_boots:    { name: 'Iron Boots',    npc: 120, market: 200, skill: null, xp: 0, armor: true, armorSlot: 3, maxStack: 1, defense: 4 },
  ender_pearl: { name: 'Ender Pearl', npc: 50, market: 80, skill: null, xp: 0, maxStack: 16 },
  egg:         { name: 'Egg',         npc: 2,  market: 4,  skill: null, xp: 0, maxStack: 16 },
  snowball:    { name: 'Snowball',    npc: 1,  market: 2,  skill: null, xp: 0, maxStack: 16 },
  sign:        { name: 'Sign',        npc: 3,  market: 6,  skill: null, xp: 0, maxStack: 16 },
  iron_ingot:  { name: 'Iron Ingot',  npc: 30, market: 45, skill: null, xp: 0 },
  furnace:     { name: 'Furnace',     npc: 12, market: 20, skill: null, xp: 0, block: true },
  chest:       { name: 'Chest',       npc: 10, market: 16, skill: null, xp: 0, block: true },
  bread:       { name: 'Bread',       npc: 8,  market: 12, skill: null, xp: 0 },
  bone_meal:   { name: 'Bone Meal',   npc: 2,  market: 3,  skill: null, xp: 0 },
  bow:         { name: 'Bow',         npc: 60, market: 90, skill: null, xp: 0, weapon: true, maxStack: 1, power: 1, damage: 9 },
  shield:      { name: 'Shield',      npc: 70, market: 110, skill: null, xp: 0, maxStack: 1 },
  wooden_sword:{ name: 'Wooden Sword',npc: 10, market: 16, skill: null, xp: 0, weapon: true, maxStack: 1, power: 1, damage: 8 },
  stone_sword: { name: 'Stone Sword', npc: 40, market: 65, skill: null, xp: 0, weapon: true, maxStack: 1, power: 1, damage: 12 },
  iron_sword:  { name: 'Iron Sword',  npc: 150,market: 240,skill: null, xp: 0, weapon: true, maxStack: 1, power: 1, damage: 17 },
  wooden_axe:  { name: 'Wooden Axe',  npc: 10, market: 16, skill: null, xp: 0, tool: true, maxStack: 1, power: 2, damage: 7 },
  stone_axe:   { name: 'Stone Axe',   npc: 40, market: 65, skill: null, xp: 0, tool: true, maxStack: 1, power: 3, damage: 11 },
  iron_axe:    { name: 'Iron Axe',    npc: 150,market: 240,skill: null, xp: 0, tool: true, maxStack: 1, power: 5, damage: 15 },
};
for (const id of ['wood', 'cobble', 'dirt', 'planks']) ITEMS[id].block = true;
// Minecraft Java durability pools: wood 59, stone 131, iron 250, gold 32
// (the Golden Paw pickaxe is our gold tier), bow 384, shield 336. Armor:
// leaf = leather (55/80/75/65), stone = chainmail and iron share
// 165/240/225/195. A stack carries its wear as stack.damage; the bar and
// the tooltip read maxDurability from here, never from the stack.
export const DURABILITY = {
  wooden_pickaxe: 59, wooden_axe: 59, wooden_sword: 59,
  stone_pickaxe: 131, stone_axe: 131, stone_sword: 131,
  iron_pickaxe: 250, iron_axe: 250, iron_sword: 250,
  paw_pickaxe: 32, bow: 384, shield: 336,
  leaf_cap: 55, leaf_wrap: 80, leaf_leggings: 75, leaf_boots: 65,
  stone_helm: 165, stone_plates: 240, stone_greaves: 225, stone_boots: 195,
  iron_helm: 165, iron_plates: 240, iron_greaves: 225, iron_boots: 195,
};
for (const [id, max] of Object.entries(DURABILITY)) ITEMS[id].maxDurability = max;
export const maxDurabilityOf = (id) => ITEMS[id]?.maxDurability || 0;
// Remaining durability of a stack, or null for items that never wear.
export function durabilityLeft(stack) {
  const max = stack && maxDurabilityOf(stack.id);
  if (!max) return null;
  return Math.max(0, max - Math.floor(stack.damage || 0));
}
// Tradable resources shown by the Merchant and the Market. Gear and the
// stack-to-16 items live in ITEMS but are not market rows.
export const RESOURCE_IDS = ['wood', 'cobble', 'wheat', 'coal', 'iron', 'iron_ingot', 'bone',
  'string', 'dirt', 'planks', 'stick', 'crafting_table', 'torch', 'bread'];
export const BLOCK_IDS = Object.keys(ITEMS).filter((id) => ITEMS[id].block);
export const TOOL_ITEM_BY_TIER = { wood: 'wooden_pickaxe', stone: 'stone_pickaxe', iron: 'iron_pickaxe', paw: 'paw_pickaxe' };
export const ARMOR_ITEM_BY_TIER = { leaf: 'leaf_wrap', stone: 'stone_plates', iron: 'iron_plates' };
// Full sets in armor slot order: helmet, chestplate, leggings, boots.
export const ARMOR_SETS = {
  leaf: ['leaf_cap', 'leaf_wrap', 'leaf_leggings', 'leaf_boots'],
  stone: ['stone_helm', 'stone_plates', 'stone_greaves', 'stone_boots'],
  iron: ['iron_helm', 'iron_plates', 'iron_greaves', 'iron_boots'],
};
export const ARMOR_SLOT_NAMES = ['helmet', 'chestplate', 'leggings', 'boots'];
export const armorSetDefense = (tierId) =>
  (ARMOR_SETS[tierId] || []).reduce((sum, id) => sum + (ITEMS[id].defense || 0), 0);

// ---------- PawCraft adapters ----------
// Canonical PawCraft slot layout: 0-8 hotbar, 9-35 main, 36-39 armor,
// 40 offhand (41 slots). These thin wrappers pass PawBlock item defs to
// the framework and keep state.inventory, a derived count cache of the
// 36 storage slots, in sync for skills, market, minions and objectives.
export const maxStack = (id) => pcMaxStack(id, ITEMS);
export const emptySlots = () => Array(SLOT_COUNT).fill(null);
export function syncCounts(state) {
  const counts = {};
  for (let i = 0; i < ARMOR_START; i++) {
    const st = state.slots[i];
    if (st) counts[st.id] = (counts[st.id] || 0) + st.count;
  }
  state.inventory = counts;
  return counts;
}
export function validStack(raw) {
  if (!raw || typeof raw !== 'object' || !ITEMS[raw.id]) return null;
  const n = Math.floor(raw.count);
  if (!Number.isFinite(n) || n <= 0) return null;
  const stack = { id: raw.id, count: Math.min(n, maxStack(raw.id)) };
  // Worn gear keeps its wear through saves, chests and the cursor. A
  // stack worn to zero is broken and gone, like Minecraft.
  const max = maxDurabilityOf(raw.id);
  if (max && stack.count === 1) {
    const dmg = Math.floor(raw.damage);
    if (Number.isFinite(dmg) && dmg >= max) return null;
    if (Number.isFinite(dmg) && dmg > 0) stack.damage = dmg;
  }
  return stack;
}
// Return a whole stack (cursor, crafting grid) to storage without losing
// its wear: damaged gear goes into an empty slot as the same object,
// everything else merges through addItem. Returns the leftover stack
// that did not fit, or null when it all fit.
export function returnStack(state, stack) {
  if (!stack) return null;
  if (stack.damage > 0 && maxDurabilityOf(stack.id)) {
    const free = state.slots.slice(0, ARMOR_START).findIndex((st) => !st);
    if (free >= 0) { state.slots[free] = { ...stack, count: 1 }; syncCounts(state); return null; }
    return { ...stack, count: 1 };
  }
  const left = addItem(state, stack.id, stack.count);
  return left > 0 ? { id: stack.id, count: left } : null;
}
// Wear the item in a slot by amount. At zero durability the stack breaks
// and the slot clears. Items without a durability pool are untouched.
// Returns { broken, left, id } (left is null for items that never wear).
export function wearSlot(state, index, amount = 1) {
  const stack = state.slots[index];
  if (!stack || !maxDurabilityOf(stack.id))
    return { broken: false, left: null, id: stack?.id || null };
  const r = pcDamageDurability(stack, amount, { maxDurability: maxDurabilityOf(stack.id) });
  delete stack.maxDurability; // pool lives in ITEMS, not on the stack
  if (r.broken) state.slots[index] = null;
  syncCounts(state);
  return { broken: r.broken, left: r.left, id: stack.id };
}
export const wearHeld = (state, amount = 1) => wearSlot(state, state.selected || 0, amount);
// One mob hit wears every worn armor piece by 1, Minecraft style.
export function wearArmor(state, amount = 1) {
  const broken = [];
  for (let i = 0; i < 4; i++) {
    const r = wearSlot(state, ARMOR_START + i, amount);
    if (r.broken) broken.push(r.id);
  }
  return broken;
}
export const countItem = (state, id) => {
  let total = 0;
  for (let i = 0; i < ARMOR_START; i++) {
    const st = state.slots[i];
    if (st && st.id === id) total += st.count;
  }
  return total;
};
export function addItem(state, id, count) {
  const left = ITEMS[id] ? pcAddItem(state, id, count, ITEMS) : Math.max(0, Math.floor(count || 0));
  syncCounts(state);
  return left;
}
export function removeItem(state, id, count) {
  const removed = pcRemoveItem(state, id, count);
  syncCounts(state);
  return removed;
}
export const canFit = (state, id, count) => pcCanFit(state, id, count, ITEMS);
export function clickSlot(inv, index, button, cursor) {
  const next = pcClickSlot(inv, index, button, cursor, ITEMS);
  if (inv.slots.length === SLOT_COUNT && inv.inventory) syncCounts(inv);
  return next;
}
export function shiftClick(state, index) {
  const moved = pcShiftClick(state, index, ITEMS);
  syncCounts(state);
  return moved;
}
export function gatherStack(state, index, cursor) {
  const next = pcGatherStack(state, index, cursor, ITEMS);
  syncCounts(state);
  return next;
}
export function heldStats(state) {
  const st = state.slots[state.selected || 0];
  const def = st && ITEMS[st.id];
  if (def && (def.tool || def.weapon)) return { power: def.power || 1, damage: def.damage, name: def.name, id: st.id };
  return { power: 1, damage: 3, name: 'Bare Paw', id: null };
}
// ---------- block breaking (Minecraft hardness model) ----------
// Hardness values follow the public wiki model (minecraft.wiki/w/
// Breaking): seconds = hardness * 1.5 / toolSpeed with a correct
// tool, hardness * 5 by hand or with the wrong tool type. Crack
// overlay stages 0 to 9 come from PawCraft breakStage/tickMining.
export const BLOCK_HARDNESS = {
  // resource nodes
  wood: 2, cobble: 2, wheat: 0, coal: 3, iron: 3,
  // placed blocks
  dirt: 0.5, planks: 2, crafting_table: 2.5, torch: 0,
  furnace: 3.5, chest: 2.5,
};
// Which tool type mines a block at full speed, null = any hand.
export const BLOCK_TOOL = {
  wood: 'axe', planks: 'axe', crafting_table: 'axe', chest: 'axe',
  cobble: 'pickaxe', coal: 'pickaxe', iron: 'pickaxe', furnace: 'pickaxe',
  dirt: 'shovel', wheat: null, torch: null,
};
// Java tool speeds: hand 1, wood 2, stone 4, iron 6, gold 12.
// The Golden Paw pickaxe is our gold-tier tool.
export const TOOL_SPEED = {
  wooden_pickaxe: 2, stone_pickaxe: 4, iron_pickaxe: 6, paw_pickaxe: 12,
  wooden_axe: 2, stone_axe: 4, iron_axe: 6,
};
export const toolTypeOf = (toolId) =>
  !toolId ? null : toolId.endsWith('_pickaxe') ? 'pickaxe'
  : toolId.endsWith('_axe') ? 'axe' : null;
// Seconds to break block/node id holding toolId (null = bare paw).
// 0 means instant break, like wheat and torches in Minecraft.
export function breakSecondsFor(id, toolId = null) {
  const hardness = BLOCK_HARDNESS[id];
  if (!(hardness > 0)) return 0;
  const wanted = BLOCK_TOOL[id];
  const type = toolTypeOf(toolId);
  // Speed bonus only from the preferred tool type, but the harsh
  // no-harvest penalty applies to blocks that require a pickaxe or shovel;
  // axes speed up wood but are not required to harvest it.
  const speed = type && type === wanted ? (TOOL_SPEED[toolId] || 1) : 1;
  const canHarvest = wanted !== 'pickaxe' && wanted !== 'shovel' || type === wanted;
  return pcMiningSeconds(hardness, speed, canHarvest);
}

export function armorDefense(state) {
  // Defense sums across all four worn pieces. A piece in the wrong
  // slot gives nothing (sanitize moves it back to storage on load).
  let total = 0;
  for (let i = 0; i < 4; i++) {
    const st = state.slots[ARMOR_START + i];
    if (st && ITEMS[st.id]?.armor && ITEMS[st.id].armorSlot === i)
      total += ITEMS[st.id].defense || 0;
  }
  return total;
}
export const armorSlotOf = (stackOrId) => {
  const id = typeof stackOrId === 'string' ? stackOrId : stackOrId?.id;
  const def = id && ITEMS[id];
  return def?.armor ? def.armorSlot : -1;
};
export const canPlaceInArmor = (stack, idx) =>
  !!stack && armorSlotOf(stack) === idx;
// Anywhere means storage, armor slots and offhand. PawCraft countItem
// is storage only, so worn pieces need this wider check.
export const hasArmorPiece = (state, id) =>
  state.slots.some((st) => st && st.id === id);
export const missingArmorPieces = (state, tierId) =>
  (ARMOR_SETS[tierId] || []).filter((id) => !hasArmorPiece(state, id));
export const ownsArmorSet = (state, tierId) =>
  !!ARMOR_SETS[tierId] && missingArmorPieces(state, tierId).length === 0;
// Granting a set equips each missing piece into its empty armor slot.
// Pieces whose slot is taken go to storage, so the grant only fits when
// storage has a free slot for each of those. Checked before paying.
export function canGrantArmorSet(state, tierId) {
  const needStorage = missingArmorPieces(state, tierId)
    .filter((id) => state.slots[ARMOR_START + ITEMS[id].armorSlot]).length;
  const free = state.slots.slice(0, ARMOR_START).filter((st) => !st).length;
  return free >= needStorage;
}
export function grantArmorSet(state, tierId) {
  if (!ARMOR_SETS[tierId] || !canGrantArmorSet(state, tierId)) return null;
  const granted = missingArmorPieces(state, tierId);
  for (const id of granted) {
    const slot = ARMOR_START + ITEMS[id].armorSlot;
    if (!state.slots[slot]) state.slots[slot] = { id, count: 1 };
    else addItem(state, id, 1);
  }
  syncCounts(state);
  return granted;
}

// ---------- crafting recipes (PawBlock content, PawCraft matching) ----------
// Recipes may carry a collection unlock, Hypixel style: the recipe only
// crafts once that collection reaches the tier. Basics (planks, sticks,
// table, wooden gear, stone sword and axe) never lock, so the first
// island loop always works. Locked recipes stay visible in the recipe
// book, greyed out with a lock and the requirement in the tooltip.
export const RECIPES = [
  { id: 'planks', output: { id: 'planks', count: 4 }, shapeless: ['wood'] },
  { id: 'stick', output: { id: 'stick', count: 4 }, pattern: ['P', 'P'], key: { P: 'planks' } },
  { id: 'crafting_table', output: { id: 'crafting_table', count: 1 }, pattern: ['PP', 'PP'], key: { P: 'planks' } },
  { id: 'torch', output: { id: 'torch', count: 4 }, pattern: ['C', 'S'], key: { C: 'coal', S: 'stick' }, unlock: { collection: 'coal', tier: 1 } },
  { id: 'wooden_pickaxe', output: { id: 'wooden_pickaxe', count: 1 },
    pattern: ['PPP', ' S ', ' S '], key: { P: 'planks', S: 'stick' } },
  { id: 'stone_pickaxe', output: { id: 'stone_pickaxe', count: 1 },
    pattern: ['CCC', ' S ', ' S '], key: { C: 'cobble', S: 'stick' }, unlock: { collection: 'cobble', tier: 1 } },
  { id: 'iron_pickaxe', output: { id: 'iron_pickaxe', count: 1 },
    pattern: ['III', ' S ', ' S '], key: { I: 'iron_ingot', S: 'stick' }, unlock: { collection: 'iron', tier: 1 } },
  { id: 'furnace', output: { id: 'furnace', count: 1 },
    pattern: ['CCC', 'C C', 'CCC'], key: { C: 'cobble' }, unlock: { collection: 'cobble', tier: 1 } },
  { id: 'chest', output: { id: 'chest', count: 1 },
    pattern: ['PPP', 'P P', 'PPP'], key: { P: 'planks' }, unlock: { collection: 'wood', tier: 1 } },
  { id: 'bread', output: { id: 'bread', count: 1 },
    pattern: ['WWW'], key: { W: 'wheat' }, unlock: { collection: 'wheat', tier: 1 } },
  { id: 'bone_meal', output: { id: 'bone_meal', count: 3 }, shapeless: ['bone'], unlock: { collection: 'bone', tier: 1 } },
  { id: 'bow', output: { id: 'bow', count: 1 },
    pattern: [' ST', 'S T', ' ST'], key: { S: 'stick', T: 'string' }, unlock: { collection: 'string', tier: 1 } },
  { id: 'shield', output: { id: 'shield', count: 1 },
    pattern: ['PIP', 'PPP', ' P '], key: { P: 'planks', I: 'iron_ingot' }, unlock: { collection: 'iron', tier: 1 } },
  { id: 'sign', output: { id: 'sign', count: 3 },
    pattern: ['PPP', 'PPP', ' S '], key: { P: 'planks', S: 'stick' }, unlock: { collection: 'wood', tier: 1 } },
  { id: 'wooden_sword', output: { id: 'wooden_sword', count: 1 },
    pattern: ['P', 'P', 'S'], key: { P: 'planks', S: 'stick' } },
  { id: 'stone_sword', output: { id: 'stone_sword', count: 1 },
    pattern: ['C', 'C', 'S'], key: { C: 'cobble', S: 'stick' } },
  { id: 'iron_sword', output: { id: 'iron_sword', count: 1 },
    pattern: ['I', 'I', 'S'], key: { I: 'iron_ingot', S: 'stick' }, unlock: { collection: 'iron', tier: 1 } },
  { id: 'wooden_axe', output: { id: 'wooden_axe', count: 1 },
    pattern: ['PP', 'PS', ' S'], key: { P: 'planks', S: 'stick' } },
  { id: 'stone_axe', output: { id: 'stone_axe', count: 1 },
    pattern: ['CC', 'CS', ' S'], key: { C: 'cobble', S: 'stick' } },
  { id: 'iron_axe', output: { id: 'iron_axe', count: 1 },
    pattern: ['II', 'IS', ' S'], key: { I: 'iron_ingot', S: 'stick' }, unlock: { collection: 'iron', tier: 1 } },
  // Armor sets: helmet, chestplate, leggings, boots in the classic
  // shapes. Leaf is woven from wheat, stone from cobble, iron from
  // ingots. Each set unlocks from its material collection.
  { id: 'leaf_cap', output: { id: 'leaf_cap', count: 1 },
    pattern: ['WWW', 'W W'], key: { W: 'wheat' }, unlock: { collection: 'wheat', tier: 1 } },
  { id: 'leaf_wrap', output: { id: 'leaf_wrap', count: 1 },
    pattern: ['W W', 'WWW', 'WWW'], key: { W: 'wheat' }, unlock: { collection: 'wheat', tier: 1 } },
  { id: 'leaf_leggings', output: { id: 'leaf_leggings', count: 1 },
    pattern: ['WWW', 'W W', 'W W'], key: { W: 'wheat' }, unlock: { collection: 'wheat', tier: 1 } },
  { id: 'leaf_boots', output: { id: 'leaf_boots', count: 1 },
    pattern: ['W W', 'W W'], key: { W: 'wheat' }, unlock: { collection: 'wheat', tier: 1 } },
  { id: 'stone_helm', output: { id: 'stone_helm', count: 1 },
    pattern: ['CCC', 'C C'], key: { C: 'cobble' }, unlock: { collection: 'cobble', tier: 2 } },
  { id: 'stone_plates', output: { id: 'stone_plates', count: 1 },
    pattern: ['C C', 'CCC', 'CCC'], key: { C: 'cobble' }, unlock: { collection: 'cobble', tier: 2 } },
  { id: 'stone_greaves', output: { id: 'stone_greaves', count: 1 },
    pattern: ['CCC', 'C C', 'C C'], key: { C: 'cobble' }, unlock: { collection: 'cobble', tier: 2 } },
  { id: 'stone_boots', output: { id: 'stone_boots', count: 1 },
    pattern: ['C C', 'C C'], key: { C: 'cobble' }, unlock: { collection: 'cobble', tier: 2 } },
  { id: 'iron_helm', output: { id: 'iron_helm', count: 1 },
    pattern: ['III', 'I I'], key: { I: 'iron_ingot' }, unlock: { collection: 'iron', tier: 2 } },
  { id: 'iron_plates', output: { id: 'iron_plates', count: 1 },
    pattern: ['I I', 'III', 'III'], key: { I: 'iron_ingot' }, unlock: { collection: 'iron', tier: 2 } },
  { id: 'iron_greaves', output: { id: 'iron_greaves', count: 1 },
    pattern: ['III', 'I I', 'I I'], key: { I: 'iron_ingot' }, unlock: { collection: 'iron', tier: 2 } },
  { id: 'iron_boots', output: { id: 'iron_boots', count: 1 },
    pattern: ['I I', 'I I'], key: { I: 'iron_ingot' }, unlock: { collection: 'iron', tier: 2 } },
];
// Collection unlocks. collectionTier and COLLECTION_TIERS live below;
// both are ready by the time anything calls these.
export function recipeUnlocked(state, recipe) {
  if (!recipe?.unlock) return true;
  const have = state?.collections?.[recipe.unlock.collection] || 0;
  return collectionTier(have).tier >= recipe.unlock.tier;
}
// Null when unlocked. Otherwise everything the UI needs to say why:
// which collection, which tier, and how far along the player is.
export function recipeUnlockInfo(state, recipe) {
  if (!recipe?.unlock || recipeUnlocked(state, recipe)) return null;
  const { collection, tier } = recipe.unlock;
  return {
    collection, tier,
    collectionName: ITEMS[collection]?.name || collection,
    have: state?.collections?.[collection] || 0,
    need: COLLECTION_TIERS[tier - 1] ?? 0,
  };
}
export const unlockedRecipes = (state, recipes = RECIPES) =>
  recipes.filter((r) => recipeUnlocked(state, r));
// Every recipe a collection tier rewards, for the skills panel and the
// tier up toast. Sorted by tier, then recipe order.
export function collectionRewards(collectionId, state = null) {
  return RECIPES
    .filter((r) => r.unlock?.collection === collectionId)
    .map((r) => ({
      recipeId: r.id, outputId: r.output.id, tier: r.unlock.tier,
      need: COLLECTION_TIERS[r.unlock.tier - 1] ?? 0,
      unlocked: state ? recipeUnlocked(state, r) : null,
    }))
    .sort((a, b) => a.tier - b.tier);
}
// Without a state this is the raw PawCraft shape match. With a state,
// locked recipes do not match, so the output slot stays empty for them.
export const matchRecipe = (grid, size, recipes = RECIPES, state = null) =>
  pcMatchRecipe(grid, size, state ? unlockedRecipes(state, recipes) : recipes);
export const craftFromGrid = (grid, size, recipes = RECIPES) => pcCraftFromGrid(grid, size, recipes);
// Take the crafting output onto the cursor. Shift click crafts the
// maximum the grid allows, up to one full output stack (Minecraft).
// Locked recipes never craft, even laid out by hand in the grid.
export function takeCraftOutput(state, grid, size, cursor, { shift = false } = {}) {
  const r = pcTakeCraftOutput(state, grid, size, unlockedRecipes(state),
    { shift, cursor, defs: ITEMS });
  syncCounts(state);
  return r;
}
export function fillRecipeGrid(state, grid, size, recipe, opts = {}) {
  const info = recipeUnlockInfo(state, recipe);
  if (info)
    return { filled: 0, sets: 0, missing: {}, layout: pcRecipeLayout(recipe, size),
      locked: true, unlock: info };
  const r = pcFillRecipeGrid(state, grid, size, recipe, { ...opts, defs: ITEMS });
  syncCounts(state);
  return r;
}
export const availableRecipeSets = (state, recipe) => pcAvailableRecipeSets(state, recipe);
export const recipeLayout = (recipe, size) => pcRecipeLayout(recipe, size);
export function moveStackToGrid(state, index, grid, size) {
  const moved = pcMoveStackToGrid(state, index, grid, ITEMS, size);
  syncCounts(state);
  return moved;
}
export function dragDistribute(cursor, refs, button) {
  return pcDragDistribute(cursor, refs, button, ITEMS);
}
export function swapSlots(state, a, b) { pcSwapSlots(state, a, b); syncCounts(state); }
export function swapWithOffhand(state, index) { pcSwapWithOffhand(state, index); syncCounts(state); }
export function swapHands(state) { pcSwapHands(state); syncCounts(state); }

// ---------- chest storage (DAO #576 step 4) ----------
// One 27 slot chest storage per island, like the single furnace: every
// placed chest opens the same storage. Slots are plain stacks, saved
// with the state and sanitized on load.
export const CHEST_SIZE = 27;
export const emptyChestSlots = () => Array(CHEST_SIZE).fill(null);
// DAO #576 step 5: every placed chest owns its storage, keyed by position.
// Legacy saves had one island-wide chestSlots array; it migrates into the
// first chest opened so nothing is lost.
export const chestKey = (x, y, z) => `${Math.round(x)},${Math.round(y)},${Math.round(z)}`;
export function chestSlotsFor(state, x, y, z) {
  if (!state.chests || typeof state.chests !== 'object') state.chests = {};
  const key = chestKey(x, y, z);
  if (!Array.isArray(state.chests[key])) {
    const legacy = Array.isArray(state.chestSlots) && state.chestSlots.some(Boolean)
      ? state.chestSlots : null;
    state.chests[key] = legacy
      ? legacy.slice(0, CHEST_SIZE).concat(Array(CHEST_SIZE).fill(null)).slice(0, CHEST_SIZE)
      : emptyChestSlots();
    if (legacy) state.chestSlots = emptyChestSlots();
  }
  return state.chests[key];
}
export function takeChestContents(state, x, y, z) {
  const key = chestKey(x, y, z);
  const slots = state.chests?.[key];
  if (state.chests) delete state.chests[key];
  return Array.isArray(slots) ? slots.filter(Boolean) : [];
}

// ---------- furnace (Minecraft smelting) ----------
// Raw iron smelts into iron ingots, 10 seconds per item. Coal burns
// 80 seconds (8 items), planks and logs 15, a stick 5.
export const SMELT_RECIPES = { iron: 'iron_ingot' };
export const FUEL_SECONDS = { coal: 80, planks: 15, wood: 15, stick: 5 };
export const SMELT_SECONDS = 10;
export const emptyFurnace = () =>
  ({ input: null, fuel: null, output: null, progress: 0, fuelLeft: 0 });
export function tickFurnace(state, dt) {
  if (!Number.isFinite(dt) || dt < 0) return false;
  const f = state.furnace || (state.furnace = emptyFurnace());
  // A hand-edited save must not spin the loop: NaN fuel or progress
  // past one item would make elapsed NaN or negative forever.
  if (!Number.isFinite(f.fuelLeft) || f.fuelLeft < 0) f.fuelLeft = 0;
  if (!Number.isFinite(f.progress) || f.progress < 0) f.progress = 0;
  if (f.progress > SMELT_SECONDS) f.progress = SMELT_SECONDS;
  let changed = false;
  let remaining = dt;
  while (remaining > 0) {
    const outId = f.input ? SMELT_RECIPES[f.input.id] : null;
    const canSmelt = !!outId && (!f.output ||
      (f.output.id === outId && f.output.count < maxStack(outId)));
    if (!canSmelt) {
      if (f.progress !== 0) {
        f.progress = 0;
        changed = true;
      }
      // Lit fuel keeps burning even when the input runs out or output is full.
      // Never start another fuel item while there is nothing to smelt.
      if (f.fuelLeft > 0) {
        f.fuelLeft = Math.max(0, f.fuelLeft - remaining);
        changed = true;
      }
      break;
    }
    if (f.fuelLeft <= 0) {
      const fuelSeconds = f.fuel && FUEL_SECONDS[f.fuel.id];
      if (!fuelSeconds) break;
      f.fuelLeft = fuelSeconds;
      f.fuel.count -= 1;
      if (f.fuel.count <= 0) f.fuel = null;
      changed = true;
    }

    const untilSmelt = SMELT_SECONDS - f.progress;
    const elapsed = Math.min(remaining, f.fuelLeft, untilSmelt);
    // Corrupt zero fuel or progress must never make a large-dt tick spin.
    if (!(elapsed > 0) || !Number.isFinite(elapsed)) break;
    f.progress += elapsed;
    f.fuelLeft -= elapsed;
    remaining -= elapsed;
    changed = true;
    if (f.progress >= SMELT_SECONDS) {
      f.progress -= SMELT_SECONDS;
      f.input.count -= 1;
      if (f.input.count <= 0) f.input = null;
      if (f.output) f.output.count += 1;
      else f.output = { id: outId, count: 1 };
    }
  }
  if (f.progress !== 0 && dt === 0) {
    const outId = f.input ? SMELT_RECIPES[f.input.id] : null;
    const canSmelt = !!outId && (!f.output ||
      (f.output.id === outId && f.output.count < maxStack(outId)));
    if (!canSmelt) {
      f.progress = 0;
      changed = true;
    }
  }
  return changed;
}
// Closing the inventory returns grid items; leftovers are reported so the
// caller can drop them as item entities instead of deleting them.
export function returnGridItems(state, grid) {
  const leftover = [];
  for (let i = 0; i < grid.length; i++) {
    if (!grid[i]) continue;
    const left = returnStack(state, grid[i]);
    if (left) leftover.push(left);
    grid[i] = null;
  }
  return leftover;
}



// ---------- skills ----------
export const SKILLS = ['mining', 'farming', 'foraging', 'combat'];
export const MAX_LEVEL = 25;
// XP needed to go from level L to L+1. Level 1 is the start.
export const xpForNext = (level) => 40 + (level - 1) * 35 + Math.floor(Math.pow(level - 1, 1.7) * 6);

export function levelForXp(totalXp) {
  let level = 1, rest = Math.max(0, Math.floor(totalXp || 0));
  while (level < MAX_LEVEL && rest >= xpForNext(level)) { rest -= xpForNext(level); level++; }
  return { level, into: rest, need: level >= MAX_LEVEL ? 0 : xpForNext(level) };
}

// Returns { xp, leveledUp, level } after gaining. Pure.
export function gainXp(currentXp, amount) {
  const before = levelForXp(currentXp).level;
  const xp = Math.max(0, (currentXp || 0) + Math.max(0, amount || 0));
  const level = levelForXp(xp).level;
  return { xp, level, leveledUp: level > before };
}

// ---------- island progression ----------
// Cumulative XP thresholds and rewards are deliberately independent from
// skill XP so existing shop, minion and skill behavior remains unchanged.
export const ISLAND_PROGRESSION_VERSION = 1;
export const ISLAND_LEVEL_THRESHOLDS = [0, 100, 250, 500, 900, 1450, 2200, 3200, 4500, 6200, 8300];
export const ISLAND_ACTION_XP = Object.freeze({
  mining: 4, crafting: 8, selling: 2,
});
export const ISLAND_LEVEL_REWARDS = Object.freeze({
  2: { unlocks: ['expanded_storage'], multiplier: 1.02 },
  3: { unlocks: ['decorative_blocks'], multiplier: 1.04 },
  5: { unlocks: ['advanced_crafting'], multiplier: 1.08 },
  8: { unlocks: ['island_farming'], multiplier: 1.12 },
  10: { unlocks: ['island_showcase'], multiplier: 1.15 },
});
export const createIslandProgress = () => ({ version: ISLAND_PROGRESSION_VERSION, xp: 0 });

function cleanIslandXp(xp) {
  return Number.isFinite(xp) && xp > 0 ? Math.min(Number.MAX_SAFE_INTEGER, Math.floor(xp)) : 0;
}
export function islandLevelForXp(xp) {
  const total = cleanIslandXp(xp);
  let level = 1;
  while (level < ISLAND_LEVEL_THRESHOLDS.length && total >= ISLAND_LEVEL_THRESHOLDS[level]) level++;
  const current = ISLAND_LEVEL_THRESHOLDS[level - 1];
  const next = ISLAND_LEVEL_THRESHOLDS[level] ?? null;
  return { level, xp: total, into: total - current, need: next === null ? 0 : next - current,
    progress: next === null ? 1 : (total - current) / (next - current), nextXp: next };
}
export function islandLevelReward(level) {
  const rewards = [];
  for (let n = 2; n <= Math.min(ISLAND_LEVEL_THRESHOLDS.length, Math.floor(level)); n++) {
    const reward = ISLAND_LEVEL_REWARDS[n];
    if (reward) rewards.push({ level: n, unlocks: [...reward.unlocks], multiplier: reward.multiplier });
  }
  return { unlocks: rewards.flatMap((r) => r.unlocks), multiplier: rewards.reduce((m, r) => Math.max(m, r.multiplier), 1), rewards };
}
export function grantIslandXp(progress, amount) {
  const before = islandLevelForXp(progress?.xp);
  const gained = cleanIslandXp(amount);
  const xp = Math.min(Number.MAX_SAFE_INTEGER, before.xp + gained);
  const after = islandLevelForXp(xp);
  return { progress: { version: ISLAND_PROGRESSION_VERSION, xp }, gained, level: after.level,
    previousLevel: before.level, levelsGained: after.level - before.level,
    rewards: islandLevelReward(after.level).rewards.filter((r) => r.level > before.level) };
}
export function islandXpForAction(progress, action, amount = 1) {
  if (!Object.hasOwn(ISLAND_ACTION_XP, action) || !Number.isFinite(amount) || amount < 0)
    return { ok: false, reason: 'invalid', progress: { version: ISLAND_PROGRESSION_VERSION, xp: cleanIslandXp(progress?.xp) }, gained: 0 };
  const count = Math.floor(amount);
  const result = grantIslandXp(progress, ISLAND_ACTION_XP[action] * count);
  return { ok: true, action, ...result };
}
export function serializeIslandProgress(progress) {
  return JSON.stringify({ version: ISLAND_PROGRESSION_VERSION, xp: cleanIslandXp(progress?.xp) });
}
export function deserializeIslandProgress(json) {
  try {
    const raw = typeof json === 'string' ? JSON.parse(json) : json;
    if (!raw || typeof raw !== 'object' || Array.isArray(raw) || (raw.version != null && (!Number.isInteger(raw.version) || raw.version < 1 || raw.version > ISLAND_PROGRESSION_VERSION))) return null;
    return { version: ISLAND_PROGRESSION_VERSION, xp: cleanIslandXp(raw.xp) };
  } catch { return null; }
}

// Fortune is separate per skill, Hypixel style: Mining Fortune only
// helps mined drops, Farming Fortune crops, Foraging Fortune logs and
// Combat Fortune mob loot. Each is the chance of one bonus drop.
export function fortuneForSkill(skills, skill) {
  const level = levelForXp(skills?.[skill] || 0).level;
  if (skill === 'combat') return Math.min(0.4, (level - 1) * 0.02);
  if (skill === 'mining' || skill === 'farming' || skill === 'foraging')
    return Math.min(0.5, (level - 1) * 0.03);
  return 0;
}

// Small permanent stat bonuses per skill level, shown in the skills panel.
export function skillStats(skills) {
  const lv = (s) => levelForXp(skills?.[s] || 0).level;
  const fortunes = {
    mining: fortuneForSkill(skills, 'mining'),
    farming: fortuneForSkill(skills, 'farming'),
    foraging: fortuneForSkill(skills, 'foraging'),
    combat: fortuneForSkill(skills, 'combat'),
  };
  return {
    maxHp: 100 + (lv('combat') - 1) * 4 + (lv('farming') - 1) * 2,
    damageBonus: (lv('combat') - 1) * 1,
    speedBonus: Math.min(0.35, (lv('foraging') - 1) * 0.02),
    fortunes,
    fortune: fortunes.mining, // legacy alias: mining fortune
  };
}

// ---------- collections ----------
export const COLLECTION_TIERS = [10, 50, 150, 400, 1000];
export function collectionTier(count) {
  let tier = 0;
  for (const t of COLLECTION_TIERS) if ((count || 0) >= t) tier++;
  const next = COLLECTION_TIERS[tier] ?? null;
  return { tier, next, progress: next ? Math.min(1, (count || 0) / next) : 1 };
}

// ---------- tools and gear ----------
export const TOOL_TIERS = [
  { id: 'fist',  name: 'Bare Paw',     power: 1, damage: 3,  cost: null },
  { id: 'wood',  name: 'Wooden Tools', power: 2, damage: 5,  cost: { coins: 30,  items: { wood: 8 } } },
  { id: 'stone', name: 'Stone Tools',  power: 3, damage: 8,  cost: { coins: 120, items: { cobble: 24, wood: 8 } } },
  { id: 'iron',  name: 'Iron Tools',   power: 5, damage: 13, cost: { coins: 450, items: { iron: 12, coal: 8 } } },
  { id: 'paw',   name: 'Golden Paw Set', power: 8, damage: 20, cost: { coins: 1500, items: { iron: 24, bone: 16, string: 16 } } },
];
// Merchant armor tiers sell the full 4 piece set. Defense is the set
// total, summed across helmet, chestplate, leggings and boots.
export const ARMOR_TIERS = [
  { id: 'none',  name: 'No Armor',        defense: 0,                    pieces: [],               cost: null },
  { id: 'leaf',  name: 'Leaf Armor Set',  defense: armorSetDefense('leaf'),  pieces: ARMOR_SETS.leaf,  cost: { coins: 60,  items: { wheat: 24 } } },
  { id: 'stone', name: 'Stone Armor Set', defense: armorSetDefense('stone'), pieces: ARMOR_SETS.stone, cost: { coins: 260, items: { cobble: 64 } } },
  { id: 'iron',  name: 'Iron Armor Set',  defense: armorSetDefense('iron'),  pieces: ARMOR_SETS.iron,  cost: { coins: 800, items: { iron: 20, coal: 12 } } },
];
export const tierIndex = (list, id) => Math.max(0, list.findIndex((t) => t.id === id));

export function canAfford(state, cost) {
  if (!cost) return true;
  if ((state.coins || 0) < (cost.coins || 0)) return false;
  for (const [id, n] of Object.entries(cost.items || {}))
    if (countItem(state, id) < n) return false;
  return true;
}
export function payCost(state, cost) {
  if (!canAfford(state, cost)) return false;
  state.coins -= cost.coins || 0;
  for (const [id, n] of Object.entries(cost.items || {})) removeItem(state, id, n);
  return true;
}

// ---------- minions ----------
// One minion per resource kind at MVP. They produce into their own storage,
// online and offline, capped by storage. Upgrading raises speed and cap.
export const MINION_DEFS = {
  cobble: { name: 'Cobble Minion', item: 'cobble', baseSeconds: 20 },
  wood:   { name: 'Wood Minion',   item: 'wood',   baseSeconds: 26 },
  wheat:  { name: 'Wheat Minion',  item: 'wheat',  baseSeconds: 16 },
};
export const MINION_MAX_TIER = 3;
// A single offline interval is capped to keep long absences bounded and to
// avoid turning corrupt timestamps into unbounded simulation work.
export const MAX_OFFLINE_MS = 7 * 24 * 60 * 60 * 1000;
export const minionSeconds = (kind, tier) =>
  Math.max(5, Math.round(MINION_DEFS[kind].baseSeconds * Math.pow(0.72, tier - 1)));
export const minionCap = (tier) => [64, 160, 384][tier - 1] || 64;
export const minionUpgradeCost = (kind, tier) =>
  !MINION_DEFS[kind] || !Number.isInteger(tier) || tier < 1 || tier >= MINION_MAX_TIER
    ? null
    : { coins: [0, 150, 600][tier], items: { [MINION_DEFS[kind].item]: [0, 40, 128][tier] } };

// Upgrade one minion only when its current tier and the player's resources are valid.
// Carry is a fraction of a production cycle, so preserve that fraction as speed changes.
export function upgradeMinion(state, kind) {
  if (!state || typeof state !== 'object' || !MINION_DEFS[kind] ||
      !state.minions || typeof state.minions !== 'object') return false;
  const minion = state.minions[kind];
  if (!minion || typeof minion !== 'object' || !Number.isInteger(minion.tier) ||
      minion.tier < 1 || minion.tier >= MINION_MAX_TIER) return false;
  const cost = minionUpgradeCost(kind, minion.tier);
  if (!cost || !canAfford(state, cost)) return false;
  const oldSeconds = minionSeconds(kind, minion.tier);
  const carry = Number.isFinite(minion.carry) ? Math.max(0, Math.min(oldSeconds, minion.carry)) : 0;
  if (!payCost(state, cost)) return false;
  minion.tier++;
  minion.carry = carry / oldSeconds * minionSeconds(kind, minion.tier);
  minion.stored = Number.isSafeInteger(minion.stored)
    ? Math.min(minionCap(minion.tier), Math.max(0, minion.stored)) : 0;
  return true;
}

// Items a minion produces between two timestamps, respecting the storage cap.
// Fractional progress is carried in minion.carry (seconds) so nothing is lost
// to rounding between sessions.
export function minionProduction(minion, fromMs, toMs) {
  const def = MINION_DEFS[minion?.kind];
  const safeCarry = Number.isFinite(minion?.carry) && minion.carry >= 0 ? minion.carry : 0;
  if (!def || !Number.isFinite(fromMs) || !Number.isFinite(toMs) || toMs <= fromMs)
    return { produced: 0, carry: safeCarry, full: false };
  const tier = Math.max(1, Math.min(MINION_MAX_TIER,
    Number.isFinite(minion.tier) ? Math.floor(minion.tier) : 1));
  const stored = Number.isFinite(minion.stored) ? Math.min(minionCap(tier), Math.max(0, Math.floor(minion.stored))) : 0;
  const per = minionSeconds(minion.kind, tier);
  const elapsed = Math.min(MAX_OFFLINE_MS / 1000, (toMs - fromMs) / 1000 + Math.min(per, safeCarry));
  const room = Math.max(0, minionCap(tier) - stored);
  const possible = Math.floor(elapsed / per);
  const produced = Math.min(possible, room);
  // When storage fills up the clock stops: no banked production past the cap.
  const carry = produced < possible ? 0 : elapsed - produced * per;
  return { produced, carry, full: room - produced <= 0 };
}

// Apply elapsed time to all minions in place. Returns a summary for the
// welcome back message: { cobble: 12, ... } only for kinds that produced.
export function applyMinionTime(state, nowMs) {
  if (!state || typeof state !== 'object' || !Number.isFinite(nowMs)) return {};
  const from = Number.isFinite(state.lastSeen) ? state.lastSeen : nowMs;
  if (!state.minions || typeof state.minions !== 'object') state.minions = freshState(nowMs).minions;
  const summary = {};
  for (const kind of Object.keys(MINION_DEFS)) {
    const m = state.minions[kind];
    if (!m || typeof m !== 'object') continue;
    m.kind = kind;
    const r = minionProduction(m, from, nowMs);
    if (r.produced > 0) {
      m.stored = (m.stored || 0) + r.produced;
      summary[m.kind] = (summary[m.kind] || 0) + r.produced;
    }
    m.carry = r.carry;
  }
  state.lastSeen = Math.max(from, nowMs);
  return summary;
}

// Collect every known minion without losing output when inventory space runs
// out. The callback returns the amount it actually accepted.
export function collectMinionStorage(state, giveItem) {
  if (!state || typeof state !== 'object' || !state.minions ||
      typeof state.minions !== 'object' || typeof giveItem !== 'function')
    return { collected: {}, total: 0, remaining: 0 };
  const collected = {};
  let total = 0, remaining = 0;
  for (const [kind, def] of Object.entries(MINION_DEFS)) {
    const minion = state.minions[kind];
    if (!minion || typeof minion !== 'object') continue;
    const stored = Number.isSafeInteger(minion.stored) ? Math.max(0, minion.stored) : 0;
    if (stored === 0) { minion.stored = 0; continue; }
    let accepted = 0;
    try { accepted = giveItem(def.item, stored); } catch { accepted = 0; }
    accepted = Number.isFinite(accepted) ? Math.min(stored, Math.max(0, Math.floor(accepted))) : 0;
    minion.stored = stored - accepted;
    if (accepted) {
      collected[kind] = accepted;
      total += accepted;
      state.stats ??= {};
      state.stats.minionCollected = (Number.isSafeInteger(state.stats.minionCollected) ? state.stats.minionCollected : 0) + accepted;
    }
    if (!minion.stored) minion.carry = 0;
    remaining += minion.stored;
  }
  return { collected, total, remaining };
}

// ---------- market ----------
// Deterministic prices: same for everyone at the same wall clock time, no
// server needed. Prices swing around the base value in 4 minute buckets,
// smoothed between buckets so they drift instead of jumping.
export const MARKET_BUCKET_MS = 4 * 60 * 1000;
function hash01(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
  return ((h >>> 0) % 10000) / 10000;
}
export function marketPrice(itemId, nowMs) {
  const base = ITEMS[itemId]?.market ?? 1;
  if (!Number.isFinite(nowMs)) return base;
  const bucket = Math.floor(nowMs / MARKET_BUCKET_MS);
  const frac = (nowMs % MARKET_BUCKET_MS) / MARKET_BUCKET_MS;
  const wave = (b) => {
    const r = hash01(itemId + ':' + b);
    return 0.62 + r * 0.95; // 0.62x .. 1.57x of base
  };
  const mult = wave(bucket) * (1 - frac) + wave(bucket + 1) * frac;
  return Math.max(1, Math.round(base * mult * 10) / 10);
}
export function marketTrend(itemId, nowMs) {
  const now = marketPrice(itemId, nowMs);
  const later = marketPrice(itemId, nowMs + MARKET_BUCKET_MS / 2);
  return later > now * 1.02 ? 'up' : later < now * 0.98 ? 'down' : 'flat';
}
// Selling pays the listed price rounded down per item, buying costs the
// listed price rounded up plus a small spread. NPC prices never move.
export const sellValue = (itemId, count, nowMs, where) =>
  Math.floor((where === 'market' ? marketPrice(itemId, nowMs) : ITEMS[itemId]?.npc || 0) *
    (Number.isFinite(count) ? Math.max(0, count) : 0));
export const buyCost = (itemId, count, nowMs) =>
  Math.ceil(marketPrice(itemId, nowMs) * 1.15 *
    (Number.isFinite(count) ? Math.max(0, count) : 0));

// Complete a shop transaction only when every side can be applied. Results
// report the actual amount and price so UI callers can render one outcome.
export function tradeItem(state, itemId, count, nowMs, { side = 'sell', where = 'market' } = {}) {
  const n = Number.isFinite(count) ? Math.floor(count) : 0;
  if (!state || !ITEMS[itemId] || !RESOURCE_IDS.includes(itemId) || n <= 0 ||
      !['sell', 'buy'].includes(side) || !['market', 'npc'].includes(where) ||
      (side === 'buy' && where !== 'market'))
    return { ok: false, reason: 'invalid', count: 0, coins: 0 };

  if (side === 'sell') {
    const sold = Math.min(n, countItem(state, itemId));
    if (!sold) return { ok: false, reason: 'stock', count: 0, coins: 0 };
    const value = sellValue(itemId, sold, nowMs, where);
    const room = MAX_COINS - cleanCoins(state.coins);
    const payable = value > room ? Math.floor(room * sold / value) : sold;
    if (!payable) return { ok: false, reason: 'wallet-full', count: 0, coins: 0 };
    const paid = sellValue(itemId, payable, nowMs, where);
    if (!paid || removeItem(state, itemId, payable) !== payable)
      return { ok: false, reason: 'stock', count: 0, coins: 0 };
    const credited = creditCoins(state, paid);
    state.stats ||= {};
    state.stats.sold = Math.min(Number.MAX_SAFE_INTEGER, (Number.isSafeInteger(state.stats.sold) ? state.stats.sold : 0) + payable);
    return { ok: true, count: payable, coins: credited };
  }

  const cost = buyCost(itemId, n, nowMs);
  if (!cost) return { ok: false, reason: 'invalid', count: 0, coins: 0 };
  if (cleanCoins(state.coins) < cost) return { ok: false, reason: 'coins', count: 0, coins: 0 };
  if (!canFit(state, itemId, n)) return { ok: false, reason: 'inventory-full', count: 0, coins: 0 };
  state.coins = cleanCoins(state.coins) - cost;
  addItem(state, itemId, n);
  return { ok: true, count: n, coins: cost };
}

// ---------- bank ----------
// Keep both purses inside JavaScript's exact integer range. This is far above
// any intended progression, while preventing saves/rewards from rounding.
export const MAX_COINS = Number.MAX_SAFE_INTEGER;
const cleanCoins = (value) => Number.isFinite(value)
  ? Math.min(MAX_COINS, Math.max(0, Math.floor(value))) : 0;
// Credit as much as fits and return the amount actually added.
export function creditCoins(state, amount) {
  const current = cleanCoins(state.coins);
  const requested = cleanCoins(amount);
  const credited = Math.min(requested, MAX_COINS - current);
  state.coins = current + credited;
  return credited;
}
export function bankDeposit(state, amount) {
  const coins = cleanCoins(state.coins);
  const bank = cleanCoins(state.bank);
  const n = Math.min(cleanCoins(amount), coins, MAX_COINS - bank);
  state.coins = coins - n;
  state.bank = bank + n;
  return n;
}
export function bankWithdraw(state, amount) {
  const bank = cleanCoins(state.bank);
  const coins = cleanCoins(state.coins);
  const n = Math.min(cleanCoins(amount), bank, MAX_COINS - coins);
  state.bank = bank - n;
  state.coins = coins + n;
  return n;
}
// Death costs a slice of the purse. Banked coins are safe.
export const deathLoss = (purse) => Math.floor((Number.isFinite(purse) ? Math.max(0, purse) : 0) * 0.1);
// Skyblock death: you keep your whole inventory, armor, offhand,
// crafting grid and cursor. Only 10% of the purse is lost. Returns
// the coins lost.
export function applyDeath(state) {
  const loss = deathLoss(state.coins);
  state.coins = Math.max(0, (state.coins || 0) - loss);
  state.stats = state.stats || {};
  state.stats.deaths = (state.stats.deaths || 0) + 1;
  return loss;
}

// ---------- tutorial objectives ----------
export const OBJECTIVES = [
  { id: 'wood3', text: 'Chop 3 Oak Logs from the tree', target: 3, progress: (s) => s.collections.wood || 0, skill: 'foraging', reward: 20 },
  { id: 'cobble3', text: 'Mine 3 Cobblestone from the rock', target: 3, progress: (s) => s.collections.cobble || 0, skill: 'mining', reward: 20 },
  { id: 'craft1', text: 'Press E: craft planks, sticks, a table', target: 1, progress: (s) => s.stats.crafted || 0, skill: 'foraging', reward: 20 },
  { id: 'hub', text: 'Step on the portal and visit the Hub', target: 1, progress: (s) => s.flags.visitedHub ? 1 : 0, skill: 'combat', reward: 20 },
  { id: 'sell1', text: 'Sell something to the Merchant', target: 1, progress: (s) => s.stats.sold || 0, skill: 'farming', reward: 20 },
  { id: 'wheat5', text: 'Harvest 5 Wheat on the Farm island', target: 5, progress: (s) => s.collections.wheat || 0, skill: 'farming', reward: 30 },
  { id: 'minion1', text: 'Collect from a minion on your island', target: 1, progress: (s) => s.stats.minionCollected || 0, skill: 'mining', reward: 30 },
  { id: 'bank1', text: 'Deposit coins in the Bank', target: 1, progress: (s) => s.stats.banked || 0, skill: 'combat', reward: 30 },
  { id: 'skill2', text: 'Reach level 2 in any skill', target: 2, progress: (s) => Math.max(...SKILLS.map((k) => levelForXp(s.skills[k] || 0).level)), skill: 'foraging', reward: 40 },
  { id: 'free', text: 'Free play: grow skills, gear and coins', check: () => false },
];
export function objectiveProgress(objective, state) {
  if (!objective.progress || !objective.target) return null;
  const current = Math.min(objective.target, Math.max(0, objective.progress(state)));
  return { current, target: objective.target, percent: Math.floor(current / objective.target * 100),
    remaining: objective.target - current };
}
for (const objective of OBJECTIVES) {
  if (objective.progress) objective.check = (state) => objectiveProgress(objective, state).remaining === 0;
}
// Completed rewards are recorded with the skill XP in the same save.
export function awardObjectiveRewards(state) {
  state.objectiveRewards ||= {};
  const awarded = [];
  for (const objective of OBJECTIVES) {
    if (!objective.reward || state.objectiveRewards[objective.id] || !objective.check(state)) continue;
    state.objectiveRewards[objective.id] = true;
    state.skills[objective.skill] = gainXp(state.skills[objective.skill], objective.reward).xp;
    awarded.push(objective.id);
  }
  return awarded;
}
export function currentObjective(state) {
  return OBJECTIVES.find((o) => !o.check(state)) || OBJECTIVES[OBJECTIVES.length - 1];
}
export function objectiveIndex(state) {
  const i = OBJECTIVES.findIndex((o) => !o.check(state));
  return i === -1 ? OBJECTIVES.length - 1 : i;
}

// ---------- save ----------
export const SAVE_VERSION = 1;
export function freshState(nowMs = Date.now()) {
  return {
    version: SAVE_VERSION,
    coins: 25,
    bank: 0,
    // Minecraft survival starts with empty hands. No preset hotbar items.
    slots: emptySlots(), // PawCraft 41 slots: hotbar, main, armor, offhand
    selected: 0,
    inventory: {},
    collections: {},
    objectiveRewards: {},
    skills: { mining: 0, farming: 0, foraging: 0, combat: 0 },
    minions: {
      cobble: { kind: 'cobble', tier: 1, stored: 0, carry: 0 },
      wood:   { kind: 'wood',   tier: 1, stored: 0, carry: 0 },
      wheat:  { kind: 'wheat',  tier: 1, stored: 0, carry: 0 },
    },
    placed: [], // {x,y,z,id} blocks the player placed on the private island
    furnace: emptyFurnace(),
    chestSlots: emptyChestSlots(), // legacy, migrated into chests on open
    chests: {}, // "x,y,z" -> 27 slots per placed chest (#576 step 5)
    craftGrid: Array(9).fill(null), cursorStack: null,
    flags: {},
    stats: { sold: 0, minionCollected: 0, banked: 0, kills: 0, deaths: 0, crafted: 0 },
    lastSeen: nowMs,
    createdAt: nowMs,
  };
}

// Defensive merge: unknown or broken fields fall back to a fresh state, so an
// old or hand edited save never bricks the game.
export function sanitizeState(raw, nowMs = Date.now()) {
  if (!Number.isFinite(nowMs)) nowMs = Date.now();
  const base = freshState(nowMs);
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return base;
  if (raw.version !== undefined && raw.version !== SAVE_VERSION) return base;
  const num = (v, d = 0) => (Number.isFinite(v) ? Math.max(0, Math.floor(v)) : d);
  base.coins = Math.min(MAX_COINS, num(raw.coins, base.coins));
  base.bank = Math.min(MAX_COINS, num(raw.bank));
  for (const id of Object.keys(ITEMS))
    if (raw.collections?.[id] != null) base.collections[id] = num(raw.collections[id]);
  for (const s of SKILLS) base.skills[s] = num(raw.skills?.[s]);
  // Legacy tier strings from old saves, converted to items below.
  const legacyTools = TOOL_TIERS.some((t) => t.id === raw.tools) ? raw.tools : 'fist';
  const legacyArmor = typeof raw.armor === 'string' &&
    ARMOR_TIERS.some((t) => t.id === raw.armor) ? raw.armor : 'none';
  if (Array.isArray(raw.slots)) {
    // Current save format: real slots win, counts are derived from them.
    base.slots = emptySlots();
    raw.slots.slice(0, SLOT_COUNT).forEach((st, i) => { base.slots[i] = validStack(st); });
    // Intermediate format had separate armor/offhand fields. Fold them in.
    if (Array.isArray(raw.armor))
      raw.armor.slice(0, 4).forEach((st, i) => {
        const v = validStack(st);
        if (v && canPlaceInArmor(v, i) && !base.slots[ARMOR_START + i])
          base.slots[ARMOR_START + i] = v;
        else if (v) addItem(base, v.id, v.count);
      });
    const off = validStack(raw.offhand);
    if (off && !base.slots[OFFHAND_SLOT]) base.slots[OFFHAND_SLOT] = off;
    for (let i = ARMOR_START; i < OFFHAND_SLOT; i++) {
      const st = base.slots[i];
      if (st && !canPlaceInArmor(st, i - ARMOR_START)) {
        base.slots[i] = null;
        addItem(base, st.id, st.count); // back to storage, never deleted
      }
    }
    base.selected = Math.min(8, num(raw.selected));
  } else {
    // Old save migration: inventory was plain counts. Convert them into
    // real stacks, and turn the old tool/armor tiers into actual items.
    if (raw.inventory && typeof raw.inventory === 'object')
      for (const [id, n] of Object.entries(raw.inventory))
        if (ITEMS[id]) addItem(base, id, num(n));
    const toolItem = TOOL_ITEM_BY_TIER[legacyTools];
    if (toolItem) addItem(base, toolItem, 1);
    const armorItem = ARMOR_ITEM_BY_TIER[legacyArmor];
    if (armorItem) base.slots[ARMOR_START + 1] = { id: armorItem, count: 1 };
  }
  if (raw.furnace && typeof raw.furnace === 'object') {
    base.furnace = emptyFurnace();
    base.furnace.input = validStack(raw.furnace.input);
    base.furnace.fuel = validStack(raw.furnace.fuel);
    base.furnace.output = validStack(raw.furnace.output);
    base.furnace.progress = Math.min(SMELT_SECONDS - Number.EPSILON, num(raw.furnace.progress));
    base.furnace.fuelLeft = Math.min(80, num(raw.furnace.fuelLeft));
  }
  if (Array.isArray(raw.chestSlots))
    base.chestSlots = raw.chestSlots.slice(0, CHEST_SIZE).map(validStack)
      .concat(Array(CHEST_SIZE).fill(null)).slice(0, CHEST_SIZE);
  if (raw.chests && typeof raw.chests === 'object')
    for (const [key, slots] of Object.entries(raw.chests).slice(0, 128)) {
      if (!/^-?\d+,-?\d+,-?\d+$/.test(key) || !Array.isArray(slots)) continue;
      base.chests[key] = slots.slice(0, CHEST_SIZE).map(validStack)
        .concat(Array(CHEST_SIZE).fill(null)).slice(0, CHEST_SIZE);
    }
  if (Array.isArray(raw.craftGrid))
    base.craftGrid = raw.craftGrid.slice(0, 9).map(validStack)
      .concat(Array(9).fill(null)).slice(0, 9);
  base.cursorStack = validStack(raw.cursorStack);
  syncCounts(base);
  for (const kind of Object.keys(MINION_DEFS)) {
    const m = raw.minions?.[kind];
    if (!m) continue;
    base.minions[kind].tier = Math.min(MINION_MAX_TIER, Math.max(1, num(m.tier, 1)));
    base.minions[kind].stored = Math.min(minionCap(base.minions[kind].tier), num(m.stored));
    base.minions[kind].carry = Number.isFinite(m.carry)
      ? Math.min(minionSeconds(kind, base.minions[kind].tier), Math.max(0, m.carry)) : 0;
  }
  if (Array.isArray(raw.placed))
    base.placed = raw.placed
      .filter((b) => b && BLOCK_IDS.includes(b.id) &&
        [b.x, b.y, b.z].every(Number.isFinite))
      .slice(0, 600)
      .map((b) => ({ x: Math.round(b.x), y: Math.round(b.y), z: Math.round(b.z), id: b.id }));
  if (raw.flags && typeof raw.flags === 'object' && !Array.isArray(raw.flags)) base.flags = { visitedHub: raw.flags.visitedHub === true };
  for (const k of Object.keys(base.stats)) base.stats[k] = num(raw.stats?.[k]);
  for (const objective of OBJECTIVES)
    if (objective.reward && raw.objectiveRewards?.[objective.id] === true) base.objectiveRewards[objective.id] = true;
  base.lastSeen = Number.isFinite(raw.lastSeen) && raw.lastSeen >= 0 ? Math.min(nowMs, raw.lastSeen) : nowMs;
  base.createdAt = Number.isFinite(raw.createdAt) && raw.createdAt >= 0 ? raw.createdAt : nowMs;
  return base;
}

export function exportCode(state) {
  const json = JSON.stringify(sanitizeState(state, Number.isFinite(state?.lastSeen) ? state.lastSeen : Date.now()));
  const b64 = typeof Buffer !== 'undefined'
    ? Buffer.from(json, 'utf8').toString('base64')
    : btoa(unescape(encodeURIComponent(json)));
  return 'PAWBLOCK1.' + b64;
}
export function importCode(code, nowMs = Date.now()) {
  if (typeof code !== 'string') return null;
  const trimmed = code.trim();
  if (!trimmed.startsWith('PAWBLOCK1.')) return null;
  try {
    const b64 = trimmed.slice('PAWBLOCK1.'.length);
    if (!b64 || !/^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/.test(b64)) return null;
    if (typeof Buffer !== 'undefined' && Buffer.from(b64, 'base64').toString('base64') !== b64) return null;
    const json = typeof Buffer !== 'undefined'
      ? Buffer.from(b64, 'base64').toString('utf8')
      : decodeURIComponent(escape(atob(b64)));
    const parsed = JSON.parse(json);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed) || parsed.version !== SAVE_VERSION) return null;
    return sanitizeState(parsed, nowMs);
  } catch { return null; }
}

// ---------- misc shared with the renderer ----------
export const portraitBlocked = ({ coarse, width, height }) => !!coarse && height > width;
export const fmt = (n) => Math.floor(n || 0).toLocaleString('en-US');
