/* Mosse nella pagina della battaglia: quello che le regole fanno vedere e toccare. Le regole sole sono in rules.test.mjs. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fileBrowser, pack, pageUrl } from './browser.mjs';

const chrome = fileBrowser();
const shield = (cres, nome) =>
  Buffer.from(
    JSON.stringify({
      forma: 'quadripartito',
      nome,
      campi: cres.map((cre, i) => ({
        cre,
        animale: null,
        nat: true,
        sfondo: ['rosso', 'azzurro', 'oro', 'argento'][i]
      }))
    })
  ).toString('base64url');
const hex = (q, r) => `.hex[data-q="${q}"][data-r="${r}"]`;
const shot = (p, n) => (process.env.SHOTS ? p.screenshot(`${process.env.SHOTS}/${n}.png`) : null);
const tap = (p, q, r) =>
  p.eval(s => document.querySelector(s).dispatchEvent(new MouseEvent('click', { bubbles: true })), hex(q, r));
const unit = (p, id) =>
  p.eval(i => {
    const { q, r, hp, done } = window.blasonomachia.rules.unitById(i);
    return { q, r, hp, done };
  }, id);

test('in due: scelta della pedina, anteprima della spinta e colpo', async () => {
  const p = await chrome.newPage();
  await p.goto(
    pageUrl(
      'battle.html',
      `#stemma=${shield(['cinghiale', 'gigante', 'grifone', 'arciere'], 'Uno')}&stemma2=${shield(['leone', 'viverna', 'aquila', 'angelo'], 'Due')}&seed=classico`
    )
  );
  await p.eval(() => {
    const C = window.blasonomachia.rules,
      put = (id, q, r) => Object.assign(C.unitById(id), { q, r });
    put(1, 3, 3);
    put(9, 4, 3);
    put(5, 3, 6);
    put(11, 4, 6);
  });
  await p.key('Escape');
  await new Promise(r => setTimeout(r, 450));
  const turn = await p.eval(() => document.querySelector('.turno').textContent);
  assert.equal(turn, 'Squadra 1');
  await tap(p, 3, 3);
  await p.hover('#btnNew, #zoomIn');
  await p.hover(hex(4, 3));
  await p.settle();
  assert.match(
    await p.eval(() => document.getElementById('hintbar').textContent),
    /perde 30 di salute, urta la roccia, risponde: −30/
  );
  await shot(p, 'spinta');
  await p.click(hex(4, 3));
  assert.equal((await unit(p, 9)).hp, 30);
  assert.deepEqual(await unit(p, 1), { q: 3, r: 3, hp: 40, done: true });
  assert.match(await p.eval(() => document.querySelector('.turno').textContent), /2/);
  await new Promise(r => setTimeout(r, 400));
  await tap(p, 4, 3);
  await p.key(' ');
  await new Promise(r => setTimeout(r, 400));
  await tap(p, 3, 6);
  await tap(p, 4, 6);
  assert.equal((await unit(p, 11)).q, 5, 'il grifone spinge dalla parte opposta');
  assert.deepEqual(p.errors, []);
  await p.close();
});

/* In due: il gigante della squadra 1, già scelto, in (q, 4) e un leone della squadra 2 in (4, 4) */
async function giantNear(q) {
  const p = await chrome.newPage(),
    lions = ['leone', 'leone', 'leone'];
  const arms = `#stemma=${shield(['gigante', ...lions], 'Uno')}&stemma2=${shield(['leone', ...lions], 'Due')}`;
  await p.goto(pageUrl('battle.html', arms + '&seed=classico'));
  await p.eval(at => {
    const { unitById } = window.blasonomachia.rules;
    Object.assign(unitById(1), { q: at, r: 4 });
    Object.assign(unitById(9), { q: 4, r: 4 });
  }, q);
  await p.key('Escape');
  await new Promise(r => setTimeout(r, 450));
  await tap(p, q, 4);
  return p;
}

test("gigante: l'anteprima dello spostamento mostra il terremoto", async () => {
  const p = await giantNear(2);
  await p.hover(hex(3, 4));
  await p.settle();
  assert.match(await p.eval(() => document.getElementById('hintbar').textContent), /Terremoto: −20/);
  assert.equal(
    await p.eval(() => document.querySelectorAll('.prevlayer polygon').length),
    6,
    'si vede fin dove arriva il terremoto'
  );
  assert.equal(await p.eval(() => document.querySelectorAll('.prevlayer [marker-end]').length), 1, 'e la spinta');
  await shot(p, 'terremoto-anteprima');
  await tap(p, 3, 4);
  await new Promise(r => setTimeout(r, 620));
  await shot(p, 'terremoto');
  const foe = await unit(p, 9);
  assert.deepEqual([foe.q, foe.hp], [5, 40]);
  assert.equal((await unit(p, 1)).done, true, 'il terremoto chiude la mossa');
  assert.deepEqual(p.errors, []);
  await p.close();
});

test('gigante fermo accanto a un nemico: un clic sul nemico lo scuote; col dito prima si vede, poi si colpisce', async () => {
  const p = await giantNear(3);
  const touch = (q, r) =>
    p.eval(
      s => document.querySelector(s).dispatchEvent(new PointerEvent('click', { bubbles: true, pointerType: 'touch' })),
      hex(q, r)
    );
  await touch(4, 4);
  assert.equal((await unit(p, 9)).hp, 60, 'il primo tocco fa solo vedere');
  assert.match(await p.eval(() => document.getElementById('hintbar').textContent), /−20.*Tocca di nuovo/);
  await new Promise(r => setTimeout(r, 700));
  await touch(4, 4);
  const foe = await unit(p, 9);
  assert.deepEqual([foe.q, foe.hp], [5, 40]);
  assert.deepEqual(p.errors, []);
  await p.close();
});

test('quando una pedina non ha più azioni, la mossa si chiude subito', async () => {
  const p = await chrome.newPage();
  const one = nome =>
    pack({ forma: 'semplice', nome, campi: [{ cre: 'leone', animale: null, nat: true, sfondo: 'oro' }] });
  await p.goto(pageUrl('battle.html', `#stemma=${one('Uno')}&stemma2=${one('Due')}&seed=classico`));
  await p.eval(() => {
    const C = window.blasonomachia.rules,
      mine = C.alive('A'),
      foes = C.alive('B');
    mine.forEach((u, i) => (i ? (u.done = true) : Object.assign(u, { q: 2, r: 4 })));
    foes.forEach((u, i) => {
      if (i) u.done = true;
      Object.assign(u, { q: 8, r: 8 });
    });
    C.S.mana.A = 0;
  });
  await p.key('Escape');
  await new Promise(r => setTimeout(r, 450));
  await tap(p, 2, 4);
  await p.click(hex(6, 4)); // quattro passi, nessun bersaglio, nessuna magia da lanciare
  assert.deepEqual(await unit(p, 1), { q: 6, r: 4, hp: 60, done: true });
  assert.equal(await p.eval(() => window.blasonomachia.rules.activeUnit()), null);
  await p.waitFor(() => document.querySelector('.turno')?.textContent === 'Squadra 2');
  assert.deepEqual(p.errors, []);
  await p.close();
});

test("contro il computer la partita arriva in fondo, e Modifica scudo riporta all'editor", async () => {
  const p = await chrome.newPage({ speed: 40 });
  await p.goto(pageUrl('battle.html', '#seed=prova1'));
  const title = await p.eval(async () => {
    const C = window.blasonomachia.rules,
      end = performance.now() + 40000,
      wait = document.getElementById('btnWait');
    while (!document.getElementById('btnAgain')) {
      if (performance.now() > end) throw new Error('partita troppo lunga');
      const u = C.activeUnit() || C.ready('A')[0];
      if (u && u.side === 'A')
        document
          .querySelector(`.hex[data-q="${u.q}"][data-r="${u.r}"]`)
          .dispatchEvent(new MouseEvent('click', { bubbles: true }));
      if (!wait.disabled) wait.click();
      await new Promise(r => setTimeout(r, 1));
    }
    return document.querySelector('#overlay h2').textContent;
  });
  assert.equal(title, 'Sconfitta');
  await shot(p, 'fine');
  const l = p.nextLoad();
  await p.eval(() => document.querySelector('#overlay a').click());
  await l;
  await p.eval(() => document.getElementById('goCpu').click());
  await p.waitFor(() => /battle\.html/.test(location.pathname));
  assert.deepEqual(p.errors, []);
  await p.close();
});
