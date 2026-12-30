/* The words of the game: every language says the same things, and the pages hold no words of their own. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { CATALOGUES, fill, lang, plural } from '../../src/i18n/index.ts';

const file = path => readFileSync(new URL('../../' + path, import.meta.url), 'utf8');
/** Every entry of a catalogue as `path: type`, so that two languages can be compared. */
const shape = (value, path = '') =>
  value && typeof value === 'object'
    ? Object.entries(value)
        .filter(([key]) => key !== 'fem') // grammar of one language
        .flatMap(([key, v]) => shape(v, `${path}.${key}`))
    : [`${path}: ${typeof value}`];
const words = (value, path = '') =>
  typeof value === 'string'
    ? [[path, value]]
    : value && typeof value === 'object'
      ? Object.entries(value).flatMap(([key, v]) => words(v, `${path}.${key}`))
      : [];

const PAGES = ['index.html', 'scudo.html', 'battle.html', 'src/loader.html'];
/* Said the same way in every language */
const NAMES = ['Italiano', 'English', 'Blasonomachia'];
/** The body of a page, without what is not read by the player. */
const body = page =>
  file(page)
    .replace(/<head>[\s\S]*<\/head>/, '')
    .replace(/<!--[\s\S]*?-->|<script[\s\S]*?<\/script>|<!doctype[^>]*>/g, '');

test('when in doubt the game speaks English', () => assert.equal(lang, 'en'));

test('every language has the same entries, lists as long, and no empty word', () => {
  const english = shape(CATALOGUES.en);
  for (const [name, catalogue] of Object.entries(CATALOGUES)) {
    assert.deepEqual(shape(catalogue).sort(), [...english].sort(), name);
    for (const [path, word] of words(catalogue)) assert.ok(word.trim(), `${name}${path}`);
  }
});

/* The values a sentence asks for (`one` may spell out its number instead of {n}) and its markup */
const asked = word => [...new Set([...word.matchAll(/\{(\w+)\}/g)].map(m => m[1]))].filter(k => k !== 'n').sort();
const tags = word => (word.match(/<[^>]+>/g) ?? []).sort();

test('every translation asks for the same values and has the same markup as the English sentence', () => {
  const english = new Map(words(CATALOGUES.en));
  for (const [name, catalogue] of Object.entries(CATALOGUES))
    for (const [path, word] of words(catalogue)) {
      assert.deepEqual(asked(word), asked(english.get(path)), name + path);
      assert.deepEqual(tags(word), tags(english.get(path)), name + path);
    }
});

test('the pages are written in English before any script runs', () => {
  const { page, editor, battle } = CATALOGUES.en;
  for (const [name, title] of [
    ['index.html', page.menuTitle],
    ['scudo.html', editor.title],
    ['battle.html', battle.title]
  ]) {
    assert.match(file(name), /<html lang="en">/, name);
    assert.ok(file(name).includes(`<title>${title}</title>`), `${name}: the title is not the one of the catalogue`);
  }
});

test('sentences are filled in, and a missing value is an error', () => {
  assert.equal(fill('{who} e {who}, {n}', { who: 'io', n: 2 }), 'io e io, 2');
  assert.equal(fill('{who}', { who: '{n}' }), '{n}', 'a value is not filled in again');
  assert.throws(() => fill('{who}', {}), /no value for \{who\}/);
  const forms = { zero: 'nessuna', one: 'una', other: '{n} pedine' };
  assert.deepEqual(
    [0, 1, 2].map(n => plural(forms, n)),
    ['nessuna', 'una', '2 pedine']
  );
});

test('the pages take their words from the catalogue', () => {
  for (const page of PAGES) {
    const html = body(page);
    const written = [
      ...[...html.matchAll(/>([^<]+)</g)].map(m => m[1]),
      ...[...html.matchAll(/\b(?:aria-label|title|placeholder)="([^"]*)"/g)].map(m => m[1])
    ];
    for (const text of written) {
      const left = NAMES.reduce((t, name) => t.replaceAll(name, ''), text.replace(/\{\w+\}/g, ''));
      assert.doesNotMatch(left, /\p{L}{2,}/u, `${page}: «${text.trim()}» is written in the HTML`);
    }
  }
});

test('every {key} of the pages exists, and every word for the pages is used', () => {
  const html = PAGES.map(body).join('');
  const asked = new Set([...html.matchAll(/\{(\w+)\}/g)].map(m => m[1]));
  const source = readdirSync(new URL('../../src/', import.meta.url), { recursive: true })
    .filter(f => f.endsWith('.ts') && !f.startsWith('i18n'))
    .map(f => file('src/' + f))
    .join('');
  const known = Object.keys(CATALOGUES.it.page);
  for (const key of asked) assert.ok(known.includes(key), `{${key}} is not in the catalogue`);
  for (const key of known) assert.ok(asked.has(key) || source.includes(`T.page.${key}`), `${key} is not used`);
});
