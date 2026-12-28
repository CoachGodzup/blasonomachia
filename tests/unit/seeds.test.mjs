/* Seeded randomness: shared links only work if a seed always gives the same numbers. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { hashSeed, mulberry32, randomSeed } from '../../src/core/random.ts';

test('hashSeed is FNV-1a on 32 bits', () => {
  assert.equal(hashSeed(''), 2166136261);
  assert.equal(hashSeed('a'), 0xe40c292c);
  assert.notEqual(hashSeed('ab'), hashSeed('ba'));
});

test('the same seed gives the same sequence, always between 0 and 1', () => {
  const a = mulberry32(42),
    b = mulberry32(42),
    values = Array.from({ length: 1000 }, a);
  assert.deepEqual(values, Array.from({ length: 1000 }, b));
  assert.ok(values.every(v => v >= 0 && v < 1));
  assert.notEqual(mulberry32(43)(), values[0]);
});

test('a new seed is 6 characters, without the ones that look alike', () => {
  for (let i = 0; i < 500; i++) assert.match(randomSeed(), /^[abcdefghjkmnpqrstuvwxyz2-9]{6}$/);
});
