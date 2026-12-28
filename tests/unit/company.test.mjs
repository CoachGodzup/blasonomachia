/* The two companies: spells given by the shield, and the opponent drawn from a seed. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as g from '../../src/core/rules.ts';

const spellsOf = (forma, ...grounds) => {
  g.COMP.A = g.company(
    'test',
    forma,
    grounds.map(bg => ({ bg, animal: null, cre: 'leone' }))
  );
  return g.magie('A').map(s => [s.bg, s.forza, s.costo]);
};
const SEEDS = Array.from({ length: 500 }, (_, i) => 'seed' + i);

test('a spell is as strong as the share of shield of its colour, up to 3', () => {
  assert.deepEqual(spellsOf('semplice', 'rosso'), [['rosso', 3, 3]]);
  assert.deepEqual(spellsOf('bipartito', 'oro', 'nero'), [
    ['oro', 2, 2],
    ['nero', 2, 2]
  ]);
  assert.deepEqual(spellsOf('bipartito', 'verde', 'verde'), [['verde', 3, 3]]);
  assert.deepEqual(spellsOf('quadripartito', 'rosso', 'rosso', 'rosso', 'oro'), [
    ['rosso', 3, 3],
    ['oro', 1, 1]
  ]);
});

test('a company without a chief has no chief bonus', () => {
  g.COMP.A = g.company('test', 'semplice', []);
  assert.deepEqual(g.capoOf('A'), {});
  g.COMP.A = g.company('test', 'semplice', [], 'spada');
  assert.equal(g.capoOf('A').lama, 1);
});

test('a seed always gives the same opponent, and "classico" never changes', () => {
  for (const seed of SEEDS.slice(0, 20)) assert.deepEqual(g.opponentFromSeed(seed), g.opponentFromSeed(seed));
  const classic = g.opponentFromSeed('classico');
  assert.equal(classic.name, 'Casa del Cinghiale');
  assert.deepEqual(
    classic.fields.map(f => f.cre),
    ['grifone', 'cinghiale']
  );
});

test('every opponent follows the rules of the shield', () => {
  g.COMP.A = g.company('Casa del Lupo', 'semplice', []);
  for (const seed of SEEDS) {
    const { name, forma, fields, capo } = g.opponentFromSeed(seed);
    assert.notEqual(name, 'Casa del Lupo', seed);
    assert.equal(fields.length, g.FORMS[forma].fields, seed);
    assert.equal(new Set(fields.map(f => f.cre)).size, fields.length, seed);
    assert.equal(new Set(fields.map(f => f.bg)).size, fields.length, seed);
    for (const f of fields) assert.notEqual(f.animal, f.bg, seed);
    // no chief that would be useless to this army
    if (g.CAPI[capo].mira)
      assert.ok(
        fields.some(f => g.CREATURES[f.cre].ruolo === 'tiro'),
        seed
      );
    if (g.CAPI[capo].sfondamento)
      assert.ok(
        fields.some(f => g.CREATURES[f.cre].spinge),
        seed
      );
  }
});

test('the easy opponent has no chief', t => {
  const before = g.DIFFICULTY.B;
  t.after(() => (g.DIFFICULTY.B = before));
  g.DIFFICULTY.B = 0.2;
  for (const seed of SEEDS.slice(0, 50)) assert.equal(g.opponentFromSeed(seed).capo, null);
});
