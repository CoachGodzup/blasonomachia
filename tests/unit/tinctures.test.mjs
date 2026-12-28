/* What the colour of a figure does. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TINT, TINTS, tintFor } from '../../src/core/tinctures.ts';

test('every tincture gives something and takes something', () => {
  assert.deepEqual(Object.keys(TINT).sort(), [...TINTS].sort());
  for (const [name, effect] of Object.entries(TINT)) {
    const values = Object.values(effect);
    assert.ok(
      values.some(v => v > 0),
      name
    );
    assert.ok(
      values.some(v => v < 0),
      name
    );
  }
});

test('a figure in natural colours has no effect', () => {
  assert.equal(tintFor('leone', null), null);
});

test('the text says what changes', () => {
  assert.equal(tintFor('leone', 'rosso').text, '+10 danni da vicino (non in risposta), −10 salute');
  assert.equal(tintFor('leone', 'azzurro').text, '−10 danni (minimo 10), +2 passi');
});

test('on the giant fast colours give half the steps, and slow ones do nothing', () => {
  for (const tint of ['azzurro', 'argento']) assert.equal(tintFor('gigante', tint).vel, 1, tint);
  for (const tint of ['oro', 'nero']) assert.equal(tintFor('gigante', tint), null, tint);
  assert.deepEqual(tintFor('gigante', 'verde'), tintFor('leone', 'verde'));
});

test('asking for the giant leaves the table as it was', () => {
  tintFor('gigante', 'azzurro');
  assert.equal(TINT.azzurro.vel, 2);
});
