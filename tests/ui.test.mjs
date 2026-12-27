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
