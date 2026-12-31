/* La plancia e i comandi stanno fermi: né al caricamento né di turno in turno cambiano posto o misura. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { fileBrowser, pageUrl, LANGUAGES } from './browser.mjs';

const browser = fileBrowser();

const SCREENS = [
  [360, 640],
  [390, 844],
  [844, 390],
  [900, 1100],
  [1440, 900]
];

/* La propria mossa, con clic sintetici: se ne fa quanto basta a passare il turno più volte */
const move = () => {
  const G = window.blasonomachia.rules,
    u = G.ready('A')[0],
    wait = document.getElementById('btnWait');
  if (!u || document.querySelector('.hint.ai')) return;
  const tap = (q, r) =>
    document
      .querySelector(`.hex[data-q="${q}"][data-r="${r}"]`)
      ?.dispatchEvent(new MouseEvent('click', { bubbles: true }));
  tap(u.q, u.r);
  tap(u.q, u.r - 1);
  if (!wait.disabled) wait.click();
};

/* Dove stanno i pezzi della pagina: ognuno deve avere sempre lo stesso posto */
const places = () => {
  // un colpo del computer può far tremare la plancia proprio ora: qui conta il suo posto, non il tremito
  document.getElementById('board').classList.remove('shake');
  return ['.team-head', '.b .team-head', '#board', '#hintbar', '#spells', '.side-btns'].map(s => {
    const b = document.querySelector(s).getBoundingClientRect();
    return `${s} ${[b.x, b.y, b.width, b.height].map(Math.round).join(' ')}`;
  });
};

test('la plancia ha il suo posto anche prima che lo script la disegni', async () => {
  const html = await readFile(new URL('../battle.html', import.meta.url), 'utf8');
  const page = await browser.newPage({ width: 390, height: 844 });
  await page.goto(pageUrl('battle.html'));
  await page.waitFor(() => document.querySelector('.queue li'));
  const drawn = await page.eval(() => document.getElementById('board').getAttribute('viewBox'));
  assert.equal(html.match(/id="board"\s+viewBox="([^"]+)"/)?.[1], drawn);
  await page.close();
});

/* Le frasi inglesi e italiane sono lunghe diverse: si prova con tutte e due */
for (const [lang, [w, h]] of LANGUAGES.flatMap(l => SCREENS.map(s => [l, s]))) {
  test(`battaglia ${lang} a ${w}×${h}: plancia e comandi non si spostano mentre si gioca`, async () => {
    const page = await browser.newPage({ width: w, height: h, seed: 7, speed: 8, lang });
    await page.goto(pageUrl('battle.html', '#seed=classico'));
    await page.waitFor(() => document.querySelector('.queue li'));
    await page.settle();
    assert.equal(await page.eval(() => document.documentElement.lang), lang.slice(0, 2));
    assert.equal(await page.eval(() => document.documentElement.scrollWidth - innerWidth), 0);
    const start = await page.eval(places);
    for (let i = 0; i < 12; i++) {
      await page.eval(move);
      await new Promise(r => setTimeout(r, 120));
      await page.settle();
      assert.deepEqual(await page.eval(places), start);
    }
    assert.deepEqual(page.errors, []);
    await page.close();
  });
}
