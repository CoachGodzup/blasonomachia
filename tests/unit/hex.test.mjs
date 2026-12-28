/* Board geometry: coordinates, distances and lines. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as hex from '../../src/core/hex.ts';

const cells = [];
for (let r = 0; r < hex.ROWS; r++) for (let q = 0; q < hex.COLS; q++) if (hex.inBoard(q, r)) cells.push([q, r]);

test('odd rows are one hex shorter', () => {
  assert.equal(cells.length, 77);
  assert.equal(hex.inBoard(8, 0), true);
  assert.equal(hex.inBoard(8, 1), false);
  for (const [q, r] of [
    [-1, 0],
    [0, -1],
    [0, hex.ROWS],
    [hex.COLS, 0]
  ])
    assert.equal(hex.inBoard(q, r), false, `${q},${r}`);
});

test('the six neighbours are all different and one step away, both ways', () => {
  for (const [q, r] of cells) {
    const near = hex.neighbors(q, r);
    assert.equal(new Set(near.map(n => hex.key(...n))).size, 6);
    for (const [a, b] of near) {
      assert.equal(hex.hexDist(q, r, a, b), 1);
      assert.ok(hex.neighbors(a, b).some(([c, d]) => c === q && d === r));
    }
  }
});

test('cube coordinates add up to zero and lead back to the same hex', () => {
  for (const [q, r] of cells) {
    const { x, y, z } = hex.toCube(q, r);
    assert.equal(x + y + z, 0);
    assert.deepEqual(hex.fromCube(x, y, z), [q, r]);
  }
});

test('the six directions lead to the six neighbours', () => {
  const { x, y, z } = hex.toCube(4, 4);
  assert.deepEqual(
    hex.DIRS.map(d => hex.key(...hex.fromCube(x + d.x, y + d.y, z + d.z))).sort(),
    hex
      .neighbors(4, 4)
      .map(n => hex.key(...n))
      .sort()
  );
});

test('a line goes through its target and on to the edge, one step at a time', () => {
  for (const [q, r] of cells) {
    const line = hex.hexLine(4, 4, q, r);
    assert.deepEqual(line[0], [4, 4]);
    assert.ok(
      line.some(([a, b]) => a === q && b === r),
      `${q},${r}`
    );
    line.slice(1).forEach(([a, b], i) => assert.equal(hex.hexDist(...line[i], a, b), 1));
    if (q === 4 && r === 4) continue;
    const [a, b] = line.at(-1);
    assert.ok(
      hex.neighbors(a, b).some(n => !hex.inBoard(...n)),
      `stops short of the edge towards ${q},${r}`
    );
  }
});

test('hexes are labelled like a chessboard and drawn inside the view', () => {
  assert.equal(hex.hexLabel(0, 0), 'A1');
  assert.equal(hex.hexLabel(8, 8), 'I9');
  for (const [q, r] of cells) {
    const { x, y } = hex.hexCenter(q, r);
    assert.ok(x - hex.HW >= 0 && x + hex.HW <= hex.VBW && y - hex.HH >= 0 && y + hex.HH <= hex.VBH, `${q},${r}`);
  }
});
