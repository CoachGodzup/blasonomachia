/* The game in English, the main language, and the choice of the language. */
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { launch, pageUrl } from './browser.mjs';

let chrome;
before(async () => {
  chrome = await launch();
});
after(() => chrome.close());

/* Words that would betray an untranslated sentence */
const ITALIAN =
  /\b(di|il|la|le|gli|un|una|con|che|per|nel|della|squadra|salute|danni|scudo|mossa|pedin\w|torre|casa|seme|forza|passi|tocca|perde|chiudi|capo|muro|campo)\b/i;
/** Everything written or read aloud on the page. */
const read = async p => {
  await p.settle();
  return p.eval(() =>
    [
      document.title,
      document.body.innerText,
      ...[...document.querySelectorAll('[aria-label],[title],[placeholder]')].flatMap(el =>
        ['aria-label', 'title', 'placeholder'].map(a => el.getAttribute(a) || '')
      ),
      ...[...document.querySelectorAll('svg text, svg title')].map(el => el.textContent)
    ].join('\n')
  );
};
const english = async (p, where) => {
  const found = (await read(p)).split('\n').filter(line => ITALIAN.test(line) || line.includes('{'));
  assert.deepEqual(found, [], where);
};
const click = (p, selector) =>
  p.eval(s => document.querySelector(s).dispatchEvent(new MouseEvent('click', { bubbles: true })), selector);

test('a browser in another language gets the editor in English', async () => {
  const p = await chrome.newPage({ lang: 'fr-FR' });
  await p.goto(pageUrl('scudo.html'));
  assert.equal(await p.eval(() => document.documentElement.lang), 'en');
  for (let i = 0; i < 4; i++) {
    await english(p, 'tutorial ' + i);
    await click(p, '#tut .go');
  }
  await click(p, '.field[data-i="0"]');
  await english(p, 'field');
  await click(p, '.chief');
  await english(p, 'chiefs');
  await click(p, '[data-key="k:croce"]');
  await click(p, '#btnPlay');
  await english(p, 'opponent');
  assert.deepEqual(p.errors, []);
  await p.close();
});

test('an English browser gets the battle in English, log included', async () => {
  const p = await chrome.newPage({ lang: 'en-GB', speed: 100 });
  await p.goto(pageUrl('battle.html', '#seed=classico'));
  await english(p, 'start');
  await p.eval(() => {
    const G = window.blasonomachia.rules;
    document.querySelector(`[data-chip="${G.alive(G.S.turn).find(G.canAct).id}"]`).click();
  });
  await english(p, 'unit chosen');
  for (const key of await p.eval(() => [...document.querySelectorAll('[data-info]')].map(b => b.dataset.info))) {
    await click(p, `[data-info="${key}"]`);
    await english(p, 'details of ' + key);
  }
  // the computer moves both sides to the end of the game
  await p.eval(() => {
    const G = window.blasonomachia.rules;
    G.S.active = null;
    for (let n = 0; !G.S.over && n < 2000; n++) {
      const { u, dest, target, aim, spell } = G.plan(G.S.turn);
      if (spell) {
        G.cast(G.S.turn, spell.bg, spell.tgt, spell.forza);
        continue;
      }
      G.select(u);
      if (dest.d) G.move(u, dest.q, dest.r, dest.d);
      if (G.S.over) break;
      if (aim) G.shootAt(u, aim);
      const foe = target && target.hp > 0 ? target : G.targetsOf(u)[0];
      if (foe) G.attack(u, foe);
      if (!G.S.over) G.endMove(u);
    }
  });
  await p.key('1'); // picks a spell: the page draws again
  await p.waitFor(() => document.querySelector('.ov-card'));
  await english(p, 'end of the game');
  assert.deepEqual(p.errors, []);
  await p.close();
});

test('defeat and draw are in English, and the result fits a small phone', async () => {
  for (const [hp, title, motto] of [
    [[20, 30], 'Defeat', 'Gaudium Derriense'],
    [[30, 30], 'Draw', 'Aequo Marte']
  ]) {
    const p = await chrome.newPage({ lang: 'en-GB', width: 360, height: 640 });
    await p.goto(pageUrl('battle.html', '#seed=classico'));
    // the last move of the last round, with one unit a side
    await p.eval(hp => {
      const G = window.blasonomachia.rules;
      ['A', 'B'].forEach((side, i) => {
        const [last, ...others] = G.alive(side);
        for (const u of others) u.hp = 0;
        Object.assign(last, { hp: hp[i], q: i ? 7 : 3, r: 4 + i, done: !!i });
      });
      G.S.round = G.MAX_ROUNDS;
    }, hp);
    await click(p, '.hex[data-q="3"][data-r="4"]');
    await click(p, '#btnWait');
    await p.waitFor(() => document.querySelector('.ov-card')?.checkVisibility({ visibilityProperty: true }));
    await english(p, title);
    const got = await p.eval(() => {
      const card = document.querySelector('.ov-card'),
        b = card.getBoundingClientRect();
      return [
        card.querySelector('h2').textContent,
        card.querySelector('svg text').textContent,
        b.left >= 0 && b.top >= 0 && b.right <= innerWidth && b.bottom <= innerHeight
      ];
    });
    assert.deepEqual(got, [title, motto, true]);
    assert.deepEqual(p.errors, []);
    await p.close();
  }
});

test('the language chosen on the title page stays, on the other pages too', async () => {
  const p = await chrome.newPage();
  await p.goto(pageUrl('index.html'));
  assert.equal(await p.eval(() => document.getElementById('goShield').textContent), 'Gioca');
  const reloaded = p.nextLoad();
  await p.click('[data-lang="en"]');
  await reloaded;
  assert.equal(await p.eval(() => document.getElementById('goShield').textContent), 'Play');
  await english(p, 'title page');
  await p.goto(pageUrl('scudo.html'));
  assert.equal(await p.eval(() => document.getElementById('btnPlay').textContent), 'Play');
  assert.deepEqual(p.errors, []);
  await p.close();
});
