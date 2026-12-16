import assert from 'node:assert/strict';
import test from 'node:test';
import { createTree, drawTree } from './algorithms.js';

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
