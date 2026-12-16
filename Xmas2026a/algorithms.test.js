import assert from 'node:assert/strict';
import test from 'node:test';
import { createTree, drawTree, palettes } from './algorithms.js';

test('spiral ornaments are deterministic and fit within the tree canopy', () => {
  const first = createTree('winter-2026', 'spiral', 3).ornaments;
  const second = createTree('winter-2026', 'spiral', 3).ornaments;

  assert.deepEqual(first, second);
  assert.equal(first.length, 28);
  for (const ornament of first) {
    assert.ok(ornament.y >= 0.12 && ornament.y <= 0.88);
    assert.ok(Math.abs(ornament.radius) <= ornament.y * 0.45);
    assert.ok(ornament.color >= 0 && ornament.color < 4);
  }
});

test('spiral ornaments add only a small, toggleable number of canvas draws', () => {
  const tree = createTree('2026', 'spiral', 1);
  let arcs = 0;
  const context = {
    arc: () => { arcs++; },
    beginPath() {}, closePath() {}, fill() {}, lineTo() {}, moveTo() {},
    restore() {}, save() {}, translate() {},
  };
  const interaction = { wind: 0, x: 0, y: 0, ripple: 0 };

  drawTree(context, tree, { palette: 'classic', mode: 'spiral', wind: 0, glow: 0, ornaments: false }, 0, 1, interaction);
  const undecoratedArcs = arcs;
  arcs = 0;
  drawTree(context, tree, { palette: 'classic', mode: 'spiral', wind: 0, glow: 0, ornaments: true }, 0, 1, interaction);

  assert.equal(undecoratedArcs, tree.length);
  assert.equal(arcs - undecoratedArcs, tree.ornaments.length);
});

test('spiral light sizes are varied and deterministic', () => {
  const first = createTree('winter-2026', 'spiral', 1);
  const second = createTree('winter-2026', 'spiral', 1);

  assert.deepEqual(first, second);
  assert.ok(new Set(first.map(particle => particle.size)).size > 1);
  assert.ok(new Set(first.ornaments.map(ornament => ornament.size)).size > 1);
});

test('flashing lights animate independently and can be made steady in every palette', () => {
  const tree = createTree('winter-2026', 'spiral', 1);
  const interaction = { wind: 0, x: 0, y: 0, ripple: 0 };
  const draw = (palette, flashingLights, time, ornaments) => {
    const alphas = [];
    const context = {
      arc() { alphas.push(this.globalAlpha); },
      beginPath() {}, closePath() {}, fill() {}, lineTo() {}, moveTo() {},
      restore() {}, save() {}, translate() {},
    };
    drawTree(context, tree, { palette, mode: 'spiral', wind: 0, glow: 3, ornaments, flashingLights }, time, 1, interaction);
    return alphas;
  };

  for (const palette of Object.keys(palettes)) {
    for (const ornaments of [false, true]) {
      const steady = draw(palette, false, 0, ornaments);
      assert.deepEqual(steady, draw(palette, false, 500, ornaments));
      const flashing = draw(palette, true, 0, ornaments);
      const later = draw(palette, true, 500, ornaments);
      assert.notDeepEqual(flashing.slice(0, tree.length), later.slice(0, tree.length));
      assert.ok(flashing.slice(0, tree.length).some((alpha, index) => alpha < steady[index]));
      if (ornaments) {
        assert.notDeepEqual(flashing.slice(tree.length), later.slice(tree.length));
      }
    }
  }
});
