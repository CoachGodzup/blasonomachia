/* What the colour of a figure does. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TINT, TINTS, stepsOf, tintFor } from '../../src/core/tinctures.ts';

test('every tincture gives something; azure and silver take nothing away', () => {
  assert.deepEqual(Object.keys(TINT).sort(), [...TINTS].sort());
  for (const [name, effect] of Object.entries(TINT)) {
    const values = Object.values(effect);
    assert.ok(
      values.some(v => v > 0),
      name
    );
    assert.equal(
      values.some(v => v < 0),
      name !== 'azzurro' && name !== 'argento',
      name
    );
  }
});

test('a figure in natural colours has no effect', () => {
  assert.equal(tintFor(null), null);
});

test('the text says what changes', () => {
  assert.equal(tintFor('rosso').text, '+10 danni, −10 salute');
  assert.equal(tintFor('azzurro').text, '+2 passi');
  assert.equal(tintFor('argento').text, '+10 salute a round');
});

test('steps add up colour and chief, never below 1, and the tower stays still', () => {
  assert.equal(stepsOf(4, TINT.azzurro, {}), 6);
  assert.equal(stepsOf(2, TINT.oro, {}), 1);
  assert.equal(stepsOf(1, TINT.oro, {}), 1);
  assert.equal(stepsOf(2, TINT.oro, { passi: 3 }), 4);
  assert.equal(stepsOf(0, TINT.azzurro, { passi: 3 }), 0);
});
