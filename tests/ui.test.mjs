import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
test('skyblock eq uses hand drawn pixel icons, not emoji item icons', () => {
  assert.match(html, /function drawPixelIcon/);
  assert.match(html, /pixelIcon\(stack\.id\)/);
  assert.doesNotMatch(html, /ITEMS\[[^\]]+\]\.icon|def\.icon/);
});
test('skyblock mining works without pointer lock, middle drag looks', () => {
  assert.match(html, /mining and\s*\n?\s*\/\/ placing work without lock/);
  assert.match(html, /lookDrag/);
  assert.doesNotMatch(html, /requestPointerLock\(\{ unadjustedMovement: true \}\); if \(r\?\.catch\) r\.catch\(\(\) => canvas\.requestPointerLock\(\)\);\n    return;/);
});
test('skyblock hotbar cannot overlap top buttons, held block is a cube', () => {
  assert.match(html, /#topbtns\{[^}]*bottom:76px/);
  assert.match(html, /#hotbar\{[^}]*max-width:96vw/);
  assert.match(html, /toolInHand\.scale\.set\(\.30, \.30, \.30\)/);
});
test('skyblock guide prompt matches touch USE button', () => {
  assert.match(html, /replace\('Right click:', 'USE:'\)/);
});
import { ITEMS } from '../logic.mjs';
const logic = readFileSync(new URL('../logic.mjs', import.meta.url), 'utf8');
test('every block and item has a hand drawn 16x16 pixel map', () => {
  const art = html.slice(html.indexOf('const PIXEL_ART'), html.indexOf('const PIXEL_ICONS'));
  const shapes = [...art.matchAll(/^  (\w+): \[$/gm)].map((m) => m[1]);
  const rows = [...art.matchAll(/^    '([.A-Za-z]{16})',$/gm)].map((m) => m[1]);
  assert.ok(shapes.length >= 30, `shapes: ${shapes.length}`);
  assert.equal(rows.length, shapes.length * 16, 'every shape is exactly 16 rows of 16 pixels');
  const icons = html.slice(html.indexOf('const PIXEL_ICONS'), html.indexOf('const PIXEL_ICON_CACHE'));
  for (const id of Object.keys(ITEMS))
    assert.match(icons, new RegExp(`^  ${id}: \\['(\\w+)',`, 'm'), `missing pixel icon for ${id}`);
  for (const m of icons.matchAll(/: \['(\w+)',/g))
    assert.ok(shapes.includes(m[1]), `unknown shape ${m[1]}`);
  assert.doesNotMatch(logic, /icon: '/, 'no dead emoji icon fields left in item defs');
});
test('pixel icons reach inventory, hotbar, chest and shop', () => {
  assert.match(html, /pixelIcon\(stack\.id\)/, 'inventory and hotbar slots');
  assert.match(html, /iconFor: \(id\) => pixelIcon\(id\)/, 'chest screen');
  assert.match(html, /pixelIcon\(TOOL_ITEM_BY_TIER\[t\.id\], 'sm'\)/, 'shop tool cards');
  assert.match(html, /t\.pieces\.map\(\(id\) => pixelIcon\(id, 'sm'\)\)/, 'shop armor set cards');
  assert.match(html, /drawPixelIcon\(g, id, 64\)/, 'world drops');
});

test('skyblock inventory slots: durability bar, tooltip, stack counts', () => {
  // Durability bar under the icon, green to red, only when damaged.
  assert.match(html, /function durBarHTML/);
  assert.match(html, /\.slot \.dur\{[^}]*background:#000/);
  assert.match(html, /hsl\(\$\{Math\.round\(ratio \* 120\)\}/);
  assert.match(html, /durBarHTML\(stack\)/);
  assert.match(html, /durBarHTML\(cursorStack\)/);
  // Stack count bottom right, hidden for single items like Minecraft.
  assert.match(html, /stack\.count > 1 \? `<span class="cnt">\$\{stack\.count\}<\/span>`/);
  // Tooltip: name, stats, durability numbers, gray item id, clamped.
  assert.match(html, /function tooltipHTML/);
  assert.match(html, /Durability:<\/span> \$\{left\} \/ \$\{def\.maxDurability\}/);
  assert.match(html, /pawblock:\$\{st\.id\}/);
  assert.match(html, /innerWidth - w - 4/);
  assert.match(html, /y \+ 18 \+ h > innerHeight - 4/);
  // Wear triggers wired: mining, mob hits, armor, break toast.
  assert.match(html, /wearHeldTool\(1\); \/\/ breaking a hard block/);
  assert.match(html, /wearArmor\(state, 1\)/);
  assert.match(html, /Your \$\{ITEMS\[r\.id\]\.name\} broke/);
  // Chest tooltip adapter gets (id, stack), not a stack object.
  assert.match(html, /nameFor: \(id, st\) =>/);
});

test('skyblock tools armor food icons are the shared PawCraft sprites', () => {
  const ui = readFileSync(new URL('../pawcraft-ui.js', import.meta.url), 'utf8');
  assert.match(html, /import \{ createContainerUI, drawItemIcon, hasItemIcon \} from '.\/pawcraft-ui\.js'/);
  assert.match(html, /if \(hasItemIcon\(id\)\) \{ drawItemIcon\(g, id, S\); return; \}/);
  assert.match(ui, /export function itemIconPixels/);
  assert.match(ui, /golden_apple: 'apple'/);
});

test('skyblock fps HUD and short-landscape sidebar', () => {
  assert.match(html, /id="fps"/);
  assert.match(html, /fpsFrames \* 1000 \/ \(nowMs - fpsT\)/);
  assert.match(html, /@media\(max-width:900px\) and \(max-height:500px\)\{[\s\S]*?#sidebar\{max-width:172px/);
  assert.match(html, /#sidebar\{max-width:172px;min-width:0;right:8px;top:46px/, 'short landscape sidebar hugs right edge, clear of generator label');
  assert.match(html, /#sidebar \.obj\{display:none;[^}]*\}[\s\S]*?#sidebar \.obj\.now\{display:block\}/, 'short landscape sidebar shows current objective only');
});

test('minion bulk collect is available in normal minion panel flow', () => {
  assert.match(html, /data-act="collect-all-minions"/);
  assert.match(html, /else if \(act === 'collect-all-minions'\) collectAllMinions\(\)/);
  assert.match(html, /collectMinionStorage\(state, \(id, count\) => give\(id, count\)\)/);
  assert.match(logic, /export function collectMinionStorage/);
});

test('skyblock generator labels: text auto-fits canvas, tree cannot occlude', () => {
  // Courier New advance is 0.6em: at the old fixed 44px the 31-char
  // hint needed 818px on a 512px canvas and lost both ends.
  assert.match(html, /const fontPx = Math\.min\(44, Math\.floor\(496 \/ \(text\.length \* 0\.6\)\)\)/);
  const hint = 'lava + water = cobble, mine it!';
  const fontPx = Math.min(44, Math.floor(496 / (hint.length * 0.6)));
  assert.ok(hint.length * 0.6 * fontPx <= 496, 'hint fits the 512px label canvas');
  // Both generator labels render through the starter tree canopy.
  assert.match(html, /label\('COBBLE GENERATOR', -4, 2\.2, \.5, 0\.62, '#ffb35c', \{ depthTest: false \}\)/);
  assert.match(html, /label\('lava \+ water = cobble, mine it!', -4, 1\.55, \.5, 0\.52, '#ffffff', \{ depthTest: false \}\)/);
  assert.match(html, /depthTest: opts\.depthTest !== false/);
  assert.match(html, /if \(opts\.depthTest === false\) s\.renderOrder = 20/);
});


test('objective HUD displays shared progress and XP reward', () => {
  assert.match(html, /const progress = objectiveProgress\(o, state\)/);
  assert.match(html, /\$\{progress\.percent\}%.*, \$\{progress\.remaining\} left/);
  assert.match(html, /\+\$\{o\.reward\} \$\{o\.skill\} XP/);
});
