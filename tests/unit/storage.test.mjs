/* Saved and shared shields: they come from outside, so bad values must never break the game. */
import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { isBeast, isChief, isForm, isTincture } from '../../src/shared/guards.ts';
import * as storage from '../../src/shared/storage.ts';

/* The few things the browser provides to storage.ts */
const saved = new Map();
let refuse = false;
const check = () => {
  if (refuse) throw new Error('refused');
};
const fake = (name, value) => Object.defineProperty(globalThis, name, { value, configurable: true });
fake('localStorage', {
  getItem: k => (check(), saved.get(k) ?? null),
  setItem: (k, v) => void (check(), saved.set(k, v))
});
fake('location', { pathname: '/battle.html', search: '?x=1', hash: '' });
fake('history', { replaceState: (_state, _title, url) => (location.hash = url.slice(url.indexOf('#'))) });

beforeEach(() => {
  saved.clear();
  refuse = false;
  location.hash = '';
});

const SHIELD = {
  forma: 'semplice',
  nome: 'Casa d’Étè — 龍',
  campi: [{ cre: 'leone', animale: null, nat: true, sfondo: 'oro' }]
};

test('the guards accept only known values', () => {
  assert.ok(isForm('semplice') && isTincture('oro') && isChief('spada') && isBeast('leone'));
  for (const guard of [isForm, isTincture, isChief, isBeast])
    for (const bad of [undefined, null, 3, '', 'drago', 'toString', '__proto__', ['oro']])
      assert.equal(guard(bad), false, String(bad));
  assert.equal(isBeast('torre'), false);
});

test('a shield travels in the address and comes back the same', () => {
  const packed = storage.packShield(SHIELD);
  assert.match(packed, /^[A-Za-z0-9_-]+$/);
  storage.setAddress(`#stemma=${packed}&seed=abc&stemma2=${packed}`);
  assert.deepEqual(storage.shieldFromHash(), SHIELD);
  assert.deepEqual(storage.shieldFromHash('stemma2'), SHIELD);
  assert.equal(storage.hashParam('seed'), 'abc');
  assert.equal(storage.hashParam('nothing'), null);
});

test('a broken link gives no shield, and says why', t => {
  const warn = t.mock.method(console, 'warn', () => {});
  location.hash = '#stemma=abc';
  assert.equal(storage.shieldFromHash(), null);
  assert.equal(warn.mock.callCount(), 1);
});

test('a saved shield is read back, and a corrupted one is ignored with a warning', t => {
  const warn = t.mock.method(console, 'warn', () => {});
  assert.equal(storage.readShield(storage.SHIELD_KEY), null);
  storage.write(storage.SHIELD_KEY, JSON.stringify(SHIELD));
  assert.deepEqual(storage.readShield(storage.SHIELD_KEY), SHIELD);
  assert.equal(warn.mock.callCount(), 0);
  storage.write(storage.SHIELD_KEY, '{');
  assert.equal(storage.readShield(storage.SHIELD_KEY), null);
  assert.equal(warn.mock.callCount(), 1);
});

test('when the browser refuses the storage the game goes on, and says so', t => {
  const warn = t.mock.method(console, 'warn', () => {});
  refuse = true;
  storage.write('key', 'value');
  assert.equal(storage.read('key'), null);
  assert.equal(warn.mock.callCount(), 2);
});
