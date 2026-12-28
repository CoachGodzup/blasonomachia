/* The tables of creatures, spells and chiefs: a wrong entry shows up here, not in the middle of a game. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CAPI } from '../../src/core/chiefs.ts';
import { CREATURES, ROSTER } from '../../src/core/creatures.ts';
import { SPELLS } from '../../src/core/spells.ts';
import { TINTS } from '../../src/core/tinctures.ts';
import { LOOKS, OLD_CREATURES, drawingOf } from '../../src/shared/heraldry.ts';

test('every creature can be hurt and can hurt, and shooters have a range', () => {
  for (const [id, c] of Object.entries(CREATURES)) {
    assert.ok(c.cuori > 0 && c.danno > 0 && c.vel >= 0 && c.abil, id);
    if (c.ruolo === 'tiro') assert.ok(c.range > 1 && c.vicino > 0, id);
  }
  assert.equal(ROSTER.length, 11);
  assert.ok(!ROSTER.includes('torre'));
});

test('every background colour has a spell, described at all three strengths', () => {
  assert.deepEqual(Object.keys(SPELLS).sort(), [...TINTS].sort());
  for (const [bg, spell] of Object.entries(SPELLS)) {
    for (const value of Object.values(spell)) if (Array.isArray(value)) assert.equal(value.length, 3, bg);
    for (const strength of [1, 2, 3]) assert.doesNotMatch(spell.text(strength), /undefined|NaN/, bg);
  }
});

test('every chief has a text and at least one effect', () => {
  for (const [id, { text, ...effects }] of Object.entries(CAPI)) {
    assert.ok(text, id);
    assert.ok(Object.values(effects).length && Object.values(effects).every(v => v > 0), id);
  }
});

test('every tincture can be drawn, and creatures of old shields still exist', () => {
  assert.deepEqual(Object.keys(LOOKS).sort(), [...TINTS].sort());
  for (const [old, now] of Object.entries(OLD_CREATURES)) assert.ok(ROSTER.includes(now), old);
});

test('the giantess only changes the drawing of the giant', () => {
  assert.equal(drawingOf('gigante', true), 'gigante-femmina');
  assert.equal(drawingOf('gigante', false), 'gigante');
  assert.equal(drawingOf('leone', true), 'leone');
});
