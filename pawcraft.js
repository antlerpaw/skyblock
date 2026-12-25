// PawCraft framework v0.1.0
// Canonical repo: https://github.com/antlerpaw/pawcraft
// This is a vendored copy. Keep it byte-identical across Antler & Paw games
// (Skyblock/PawBlock, Bedwars, ...) and sync changes back to the canonical
// repo. Games register their own item definitions with registerItems() and
// build their rules on top of this shared Minecraft-mechanics core.
//
// Mechanics follow Minecraft 1:1 where it matters. Sources:
//   https://minecraft.fandom.com/wiki/Stack
//   https://minecraft.fandom.com/wiki/Crafting_Table
//   https://minecraft.fandom.com/wiki/Item_(entity)

// ---------- item registry ----------
// Built-in common items. Games merge in their own definitions (prices,
// skills, icons) with registerItems(). A definition may set:
//   max: explicit stack size, tool: true (stacks to 1), armor: true (1),
//   block: placeable, power/damage for tools, defense for armor.
export const PAWCRAFT_VERSION = '0.1.0';
export const ITEM_DEFS = {
  wood: { name: 'Oak Log', block: true },
  planks: { name: 'Planks', block: true },
  stick: { name: 'Stick' },
  crafting_table: { name: 'Crafting Table', block: true },
  torch: { name: 'Torch', block: true },
  cobble: { name: 'Cobblestone', block: true },
  dirt: { name: 'Dirt', block: true },
  coal: { name: 'Coal' },
  iron: { name: 'Raw Iron' },
  wooden_pickaxe: { name: 'Wooden Pickaxe', tool: true, power: 2, damage: 5 },
  stone_pickaxe: { name: 'Stone Pickaxe', tool: true, power: 3, damage: 8 },
  iron_pickaxe: { name: 'Iron Pickaxe', tool: true, power: 5, damage: 13 },
  // Stack to 16 in Minecraft.
  ender_pearl: { name: 'Ender Pearl', max: 16 },
  egg: { name: 'Egg', max: 16 },
  snowball: { name: 'Snowball', max: 16 },
  sign: { name: 'Sign', max: 16 },
};
export function registerItems(defs) {
  for (const [id, def] of Object.entries(defs || {}))
    ITEM_DEFS[id] = { ...(ITEM_DEFS[id] || {}), ...def };
  return ITEM_DEFS;
}
export const itemDef = (id) => ITEM_DEFS[id] || null;

// ---------- inventory core ----------
// 36 storage slots: 0-8 hotbar, 9-35 main inventory (27). Plus 4 armor
// slots and 1 offhand slot. Most items stack to 64, ender pearls, eggs,
// snowballs and signs stack to 16, tools and armor do not stack (1).
export const HOTBAR_SIZE = 9, MAIN_SIZE = 27, SLOT_COUNT = 36, ARMOR_SIZE = 4;
export function maxStack(id) {
  const def = ITEM_DEFS[id];
  if (!def) return 64;
  if (def.max) return def.max;
  if (def.tool || def.armor) return 1;
  return 64;
}
export const emptySlots = () => Array(SLOT_COUNT).fill(null);
export const emptyArmor = () => Array(ARMOR_SIZE).fill(null);
export function createInventory() {
  return { slots: emptySlots(), armor: emptyArmor(), offhand: null, selected: 0, inventory: {} };
}
export const makeStack = (id, count = 1) =>
  ITEM_DEFS[id] && count > 0 ? { id, count: Math.min(Math.floor(count), maxStack(id)) } : null;
export function validStack(raw) {
  if (!raw || typeof raw !== 'object' || !ITEM_DEFS[raw.id]) return null;
  const n = Math.floor(raw.count);
  if (!Number.isFinite(n) || n <= 0) return null;
  return { id: raw.id, count: Math.min(n, maxStack(raw.id)) };
}
// inv.inventory is a derived count cache of the 36 slots, kept in sync so
// game systems (skills, market, objectives) can keep reading plain counts.
export function syncCounts(inv) {
  const counts = {};
  for (const st of inv.slots || []) if (st) counts[st.id] = (counts[st.id] || 0) + st.count;
  inv.inventory = counts;
  return counts;
}
export const countItem = (inv, id) =>
  (inv.slots || []).reduce((sum, st) => sum + (st && st.id === id ? st.count : 0), 0);
export const hasItemAnywhere = (inv, id) =>
  countItem(inv, id) > 0 || (inv.armor || []).some((st) => st && st.id === id) ||
  !!(inv.offhand && inv.offhand.id === id);
// Add count of id: merge into existing partial stacks first (hotbar, then
// main), then empty hotbar slots, then empty main slots. Returns the
// leftover that did not fit. Nothing is silently deleted.
export function addItem(inv, id, count) {
  if (!ITEM_DEFS[id] || !(count > 0)) return Math.max(0, Math.floor(count || 0));
  let left = Math.floor(count);
  const max = maxStack(id);
  for (let i = 0; i < SLOT_COUNT && left; i++) {
    const st = inv.slots[i];
    if (st && st.id === id && st.count < max) {
      const move = Math.min(max - st.count, left);
      st.count += move; left -= move;
    }
  }
  for (let i = 0; i < SLOT_COUNT && left; i++) {
    if (!inv.slots[i]) {
      const move = Math.min(max, left);
      inv.slots[i] = { id, count: move }; left -= move;
    }
  }
  syncCounts(inv);
  return left;
}
export function canFit(inv, id, count) {
  const probe = { slots: inv.slots.map((st) => (st ? { ...st } : null)), inventory: {} };
  return addItem(probe, id, count) === 0;
}
// Remove count of id, main inventory first so the hotbar survives longest.
// Returns how many were actually removed.
export function removeItem(inv, id, count) {
  let left = Math.floor(count || 0), removed = 0;
  const order = [...Array(MAIN_SIZE).keys()].map((i) => i + HOTBAR_SIZE)
    .concat([...Array(HOTBAR_SIZE).keys()]);
  for (const i of order) {
    if (!left) break;
    const st = inv.slots[i];
    if (st && st.id === id) {
      const take = Math.min(st.count, left);
      st.count -= take; left -= take; removed += take;
      if (st.count <= 0) inv.slots[i] = null;
    }
  }
  syncCounts(inv);
  return removed;
}
// One inventory click on slots[index] with the cursor stack.
// Left: pick up / put down the whole stack, merge same item, swap different.
// Right: empty cursor picks up half rounded up (odd stack: cursor gets the
// larger half, the slot keeps the smaller half); holding a stack places
// one; a different item swaps. Returns the new cursor stack (or null).
export function clickSlot(slots, index, cursor, button = 'left') {
  const slot = slots[index] || null;
  if (button === 'right') {
    if (!cursor) {
      if (!slot) return null;
      const take = Math.ceil(slot.count / 2);
      slots[index] = slot.count - take > 0 ? { id: slot.id, count: slot.count - take } : null;
      return { id: slot.id, count: take };
    }
    if (!slot) {
      slots[index] = { id: cursor.id, count: 1 };
      return cursor.count > 1 ? { id: cursor.id, count: cursor.count - 1 } : null;
    }
    if (slot.id === cursor.id && slot.count < maxStack(slot.id)) {
      slot.count += 1;
      return cursor.count > 1 ? { id: cursor.id, count: cursor.count - 1 } : null;
    }
    if (slot.id !== cursor.id) { slots[index] = cursor; return slot; }
    return cursor; // same item but the slot is full: nothing moves
  }
  if (!cursor) { slots[index] = null; return slot; }
  if (!slot) { slots[index] = cursor; return null; }
  if (slot.id === cursor.id) {
    const move = Math.min(maxStack(slot.id) - slot.count, cursor.count);
    slot.count += move;
    return cursor.count - move > 0 ? { id: cursor.id, count: cursor.count - move } : null;
  }
  slots[index] = cursor;
  return slot;
}
// Shift-click: hotbar <-> main inventory. Merges into the other region
// first, then empty slots there. Leftover stays in the source slot.
export function shiftClick(inv, index) {
  const st = inv.slots[index];
  if (!st) return 0;
  const target = index < HOTBAR_SIZE
    ? [...Array(MAIN_SIZE).keys()].map((i) => i + HOTBAR_SIZE)
    : [...Array(HOTBAR_SIZE).keys()];
  let left = st.count;
  for (const i of target) {
    if (!left) break;
    const t = inv.slots[i];
    if (t && t.id === st.id && t.count < maxStack(st.id)) {
      const move = Math.min(maxStack(st.id) - t.count, left);
      t.count += move; left -= move;
    }
  }
  for (const i of target) {
    if (!left) break;
    if (!inv.slots[i]) {
      const move = Math.min(maxStack(st.id), left);
      inv.slots[i] = { id: st.id, count: move }; left -= move;
    }
  }
  const moved = st.count - left;
  inv.slots[index] = left > 0 ? { id: st.id, count: left } : null;
  syncCounts(inv);
  return moved;
}
// Double-click gather: pull every stack of the cursor item into the
// cursor, up to its max stack. Returns the new cursor.
export function gatherStack(inv, cursor) {
  if (!cursor) return cursor;
  let room = maxStack(cursor.id) - cursor.count;
  for (let i = 0; i < SLOT_COUNT && room > 0; i++) {
    const st = inv.slots[i];
    if (st && st.id === cursor.id) {
      const take = Math.min(st.count, room);
      st.count -= take; room -= take; cursor.count += take;
      if (st.count <= 0) inv.slots[i] = null;
    }
  }
  syncCounts(inv);
  return cursor;
}
export const gatherToCursor = gatherStack;
export const selectedStack = (inv) => inv.slots?.[inv.selected || 0] || null;
export function heldStats(inv) {
  const st = selectedStack(inv);
  const def = st && ITEM_DEFS[st.id];
  if (def && def.tool) return { power: def.power || 1, damage: def.damage || 3, name: def.name, id: st.id };
  return { power: 1, damage: 3, name: 'Bare Paw', id: null };
}
export const armorDefense = (inv) =>
  (inv.armor || []).reduce((sum, st) => sum + (st ? (ITEM_DEFS[st.id]?.defense || 0) : 0), 0);

// ---------- crafting ----------
// 2x2 grid in the inventory, 3x3 at a crafting table. Shaped recipes can
// slide anywhere in the grid and mirror horizontally. Shapeless recipes
// match in any arrangement.
export const RECIPES = [
  { id: 'planks', output: { id: 'planks', count: 4 }, shapeless: ['wood'] },
  { id: 'stick', output: { id: 'stick', count: 4 }, pattern: ['P', 'P'], key: { P: 'planks' } },
  { id: 'crafting_table', output: { id: 'crafting_table', count: 1 }, pattern: ['PP', 'PP'], key: { P: 'planks' } },
  { id: 'torch', output: { id: 'torch', count: 4 }, pattern: ['C', 'S'], key: { C: 'coal', S: 'stick' } },
  { id: 'wooden_pickaxe', output: { id: 'wooden_pickaxe', count: 1 },
    pattern: ['PPP', ' S ', ' S '], key: { P: 'planks', S: 'stick' } },
  { id: 'stone_pickaxe', output: { id: 'stone_pickaxe', count: 1 },
    pattern: ['CCC', ' S ', ' S '], key: { C: 'cobble', S: 'stick' } },
  { id: 'iron_pickaxe', output: { id: 'iron_pickaxe', count: 1 },
    pattern: ['III', ' S ', ' S '], key: { I: 'iron', S: 'stick' } },
];
function trimmedGrid(grid, size) {
  let minX = size, maxX = -1, minY = size, maxY = -1;
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++)
    if (grid[y * size + x]) {
      minX = Math.min(minX, x); maxX = Math.max(maxX, x);
      minY = Math.min(minY, y); maxY = Math.max(maxY, y);
    }
  if (maxX < 0) return null;
  const rows = [];
  for (let y = minY; y <= maxY; y++) {
    const row = [];
    for (let x = minX; x <= maxX; x++) row.push(grid[y * size + x]?.id || null);
    rows.push(row);
  }
  return rows;
}
export function matchRecipe(grid, size, recipes = RECIPES) {
  const rows = trimmedGrid(grid, size);
  if (!rows) return null;
  const flat = rows.flat().filter(Boolean);
  for (const recipe of recipes) {
    if (recipe.shapeless) {
      const want = [...recipe.shapeless].sort(), got = [...flat].sort();
      if (want.length === got.length && want.every((id, i) => id === got[i])) return recipe;
      continue;
    }
    const pat = recipe.pattern;
    if (pat.length !== rows.length || pat[0].length !== rows[0].length) continue;
    for (const mirror of [false, true]) {
      let ok = true;
      for (let y = 0; y < pat.length && ok; y++)
        for (let x = 0; x < pat[0].length && ok; x++) {
          const ch = pat[y][mirror ? pat[0].length - 1 - x : x];
          const wantId = ch === ' ' ? null : recipe.key[ch];
          if ((rows[y][x] || null) !== wantId) ok = false;
        }
      if (ok) return recipe;
    }
  }
  return null;
}
export function consumeCraft(grid) {
  for (let i = 0; i < grid.length; i++) {
    if (!grid[i]) continue;
    grid[i].count -= 1;
    if (grid[i].count <= 0) grid[i] = null;
  }
}
// Take the crafting output. Normal click puts one craft on the cursor
// (merging with a same-item cursor). Shift-click crafts repeatedly into
// the inventory while the recipe still matches and the output fits.
// Returns { cursor, crafted }.
export function craftFromGrid(inv, grid, size, cursor, { shift = false, recipes = RECIPES } = {}) {
  if (shift) {
    let crafted = 0;
    for (;;) {
      const recipe = matchRecipe(grid, size, recipes);
      if (!recipe || !canFit(inv, recipe.output.id, recipe.output.count)) break;
      consumeCraft(grid);
      addItem(inv, recipe.output.id, recipe.output.count);
      crafted++;
    }
    return { cursor, crafted };
  }
  const recipe = matchRecipe(grid, size, recipes);
  if (!recipe) return { cursor, crafted: 0 };
  const out = recipe.output;
  if (cursor && (cursor.id !== out.id || cursor.count + out.count > maxStack(out.id)))
    return { cursor, crafted: 0 };
  consumeCraft(grid);
  return { cursor: { id: out.id, count: (cursor?.count || 0) + out.count }, crafted: 1 };
}
export const takeCraftOutput = craftFromGrid;
// Closing the inventory returns grid items to the inventory. Returns the
// leftover stacks that did not fit, so the caller can drop them as items.
export function returnGridItems(inv, grid) {
  const leftover = [];
  for (let i = 0; i < grid.length; i++) {
    if (!grid[i]) continue;
    const left = addItem(inv, grid[i].id, grid[i].count);
    if (left > 0) leftover.push({ id: grid[i].id, count: left });
    grid[i] = null;
  }
  return leftover;
}

// ---------- item entities ----------
// Dropped items can be picked up after 10 ticks (0.5s), items thrown by a
// player after 40 ticks (2s). Same stackable items merge within 0.75
// blocks if the total fits the max stack. Items despawn after 6000 ticks
// (5 minutes). The pickup box reaches 1 block horizontally and 0.5
// vertically from the player.
export const PICKUP_DELAY_DROP = 0.5;
export const PICKUP_DELAY_THROW = 2;
export const ITEM_DESPAWN_SECONDS = 300;
export const ITEM_MERGE_RADIUS = 0.75;
export const PICKUP_BOX = { horizontal: 1, vertical: 0.5 };
// Backwards-friendly aliases.
export const PICKUP_DELAY_DROPPED_S = PICKUP_DELAY_DROP;
export const PICKUP_DELAY_THROWN_S = PICKUP_DELAY_THROW;
export const ITEM_DESPAWN_S = ITEM_DESPAWN_SECONDS;

export function createItemEntity(id, count, x, y, z, { thrown = false, vx = 0, vy = 0, vz = 0, meta = null } = {}) {
  return {
    id, count, x, y, z, vx, vy, vz, thrown, meta,
    age: 0, delay: thrown ? PICKUP_DELAY_THROW : PICKUP_DELAY_DROP,
  };
}
export const canMergeEntities = (a, b) =>
  a.id === b.id && a.count + b.count <= maxStack(a.id) &&
  Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z) <= ITEM_MERGE_RADIUS;
// Merge a list of {id,count,x,y,z} entities in place. A full stack keeps
// the remainder in the other entity. Returns the list.
export function mergeItemEntities(list) {
  for (let i = 0; i < list.length; i++) {
    for (let j = list.length - 1; j > i; j--) {
      const a = list[i], b = list[j];
      if (a.id === b.id && Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z) <= ITEM_MERGE_RADIUS) {
        const move = Math.min(maxStack(a.id) - a.count, b.count);
        if (move > 0) { a.count += move; b.count -= move; }
        if (b.count <= 0) list.splice(j, 1);
      }
    }
  }
  return list;
}
export const inPickupBox = (e, pos) =>
  Math.abs(e.x - pos.x) <= PICKUP_BOX.horizontal &&
  Math.abs(e.z - pos.z) <= PICKUP_BOX.horizontal &&
  Math.abs(e.y - pos.y) <= PICKUP_BOX.vertical + 0.5;
// Advance item entities: gravity, ground rest, merging, despawn, pickup.
// entities is mutated in place. opts: { inventory, playerPos, groundY }
// where groundY is a number or (x, z) => y. Pickup only takes what fits
// in the inventory; the leftover stays in the world. Returns
// { pickups: [{id, count, meta}], despawned: [...] }.
export function tickItemEntities(entities, dt, { inventory = null, playerPos = null, groundY = 0 } = {}) {
  const pickups = [], despawned = [];
  const groundAt = typeof groundY === 'function' ? groundY : () => groundY;
  for (let i = entities.length - 1; i >= 0; i--) {
    const e = entities[i];
    e.age = (e.age || 0) + dt;
    if (e.age >= ITEM_DESPAWN_SECONDS) { despawned.push(e); entities.splice(i, 1); continue; }
    e.vy = (e.vy || 0) - 18 * dt;
    e.x += (e.vx || 0) * dt; e.y += e.vy * dt; e.z += (e.vz || 0) * dt;
    e.vx = (e.vx || 0) * Math.pow(0.02, dt);
    e.vz = (e.vz || 0) * Math.pow(0.02, dt);
    const g = groundAt(e.x, e.z) + 0.25;
    if (e.y <= g) { e.y = g; e.vy = 0; }
  }
  mergeItemEntities(entities);
  if (inventory && playerPos) {
    for (let i = entities.length - 1; i >= 0; i--) {
      const e = entities[i];
      if ((e.age || 0) < (e.delay ?? PICKUP_DELAY_DROP)) continue;
      if (!inPickupBox(e, playerPos)) continue;
      const left = addItem(inventory, e.id, e.count);
      const taken = e.count - left;
      if (taken > 0) pickups.push({ id: e.id, count: taken, meta: e.meta || null });
      e.count = left;
      if (e.count <= 0) entities.splice(i, 1);
    }
  }
  return { pickups, despawned };
}

// ---------- DOM UI helpers (browser only, no-ops without a document) ----------
// Slot markup shared by the hotbar and the inventory screen. The count
// only shows above 1, like Minecraft. Empty slots render empty.
export function slotHTML(stack, { selected = false, attrs = '', title = '' } = {}) {
  const def = stack && ITEM_DEFS[stack.id];
  const icon = def ? (def.icon || '') : '';
  const name = title || (def ? def.name : '');
  const cnt = stack && stack.count > 1 ? `<span class="cnt">${stack.count}</span>` : '';
  return `<div class="slot${selected ? ' sel' : ''}" ${attrs} title="${name}">` +
    (stack ? `<span class="ic">${icon}</span>${cnt}` : '') + `</div>`;
}
// Render the 9 hotbar slots into el and wire selection taps. Returns a
// render() the game calls whenever slots or selection change.
export function createHotbarUI(el, { getInventory, onSelect } = {}) {
  if (!el || typeof document === 'undefined') return { render() {} };
  const render = () => {
    const inv = getInventory();
    el.innerHTML = inv.slots.slice(0, HOTBAR_SIZE)
      .map((st, i) => slotHTML(st, { selected: i === (inv.selected || 0), attrs: `data-slot="${i}"` }))
      .join('');
  };
  el.addEventListener('pointerdown', (e) => {
    const s = e.target.closest?.('[data-slot]');
    if (s && onSelect) onSelect(+s.dataset.slot);
  });
  render();
  return { render };
}
// Render a grid of slots (main inventory, armor, crafting grid, ...)
// into el. attrsFor(index) supplies data attributes for click handling,
// which stays in the game because cursor and panel rules are game UI.
export function createInventoryUI(el, { getStacks, attrsFor = () => '' } = {}) {
  if (!el || typeof document === 'undefined') return { render() {} };
  const render = () => {
    el.innerHTML = getStacks()
      .map((st, i) => slotHTML(st, { attrs: attrsFor(i, st) })).join('');
  };
  render();
  return { render };
}
