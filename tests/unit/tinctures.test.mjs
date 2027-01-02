/* What a colour costs, and how its spark is told. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SPARKS, TINTS, healthOf, sparkText, stepsOf } from '../../src/core/tinctures.ts';

test('every tincture has a spark that does something', () => {
  assert.deepEqual(Object.keys(SPARKS).sort(), [...TINTS].sort());
  for (const [name, spark] of Object.entries(SPARKS)) assert.ok(Object.values(spark).some(Boolean), name);
});

test('a colour costs a quarter of the health, natural nothing', () => {
  assert.equal(healthOf(40, null), 40);
  for (const tint of TINTS) assert.equal(healthOf(40, tint), 30);
  assert.equal(healthOf(70, 'oro'), 53, 'whole numbers');
});

test('the text says what the spark does and what it costs', () => {
  assert.equal(sparkText('nero'), 'first blow: +10 damage, −25% health. It recharges next to your tower');
  for (const tint of TINTS) assert.doesNotMatch(sparkText(tint), /[{}]/);
});

test('steps add up creature and chief, never below 1, and the tower stays still', () => {
  assert.equal(stepsOf(4, {}), 4);
  assert.equal(stepsOf(2, { passi: 3 }), 5);
  assert.equal(stepsOf(1, { passi: -3 }), 1);
  assert.equal(stepsOf(0, { passi: 3 }), 0);
});
