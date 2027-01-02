/* Colpi da lontano: la palla vola, scoppia, e solo allora chi è attorno scivola via. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fileBrowser, pack, pageUrl } from './browser.mjs';

const chrome = fileBrowser();
const shield = cre =>
  pack({ forma: 'semplice', nome: 'Prova', campi: [{ cre, animale: null, nat: true, sfondo: 'oro' }] });
/** A bombard in (1, 4), ready to shoot at the empty hex (4, 4), with a lion beyond it. */
async function readyToShoot({ water = false } = {}) {
  const p = await chrome.newPage({ width: 1200, height: 800 });
  await p.goto(pageUrl('battle.html', `#stemma=${shield('bombarda')}&stemma2=${shield('leone')}&seed=classico`));
  await p.eval(water => {
    const G = window.blasonomachia.rules;
    Object.assign(G.unitById(1), { q: 1, r: 4 });
    Object.assign(G.alive('B')[0], { q: 5, r: 4 });
    if (water) G.S.map.cells.get('6,4').wall = 'acqua';
    document.querySelector('.hex[data-q="1"][data-r="4"]').dispatchEvent(new MouseEvent('click', { bubbles: true }));
  }, water);
  return p;
}
/** Shoots, and samples ball, blast and lion until they stop. */
const shoot = p =>
  p.eval(async () => {
    const G = window.blasonomachia.rules,
      foe = G.alive('B')[0],
      style = s => {
        const el = document.querySelector(s);
        return el && getComputedStyle(el);
      },
      frames = [],
      t0 = performance.now(); // i tempi del gioco partono da qui, non da quando la plancia è ridisegnata
    document.querySelector('.hex[data-q="4"][data-r="4"]').dispatchEvent(new MouseEvent('click', { bubbles: true }));
    while (performance.now() - t0 < 1500) {
      const lion = style(`.artlayer [data-u="${foe.id}"]`),
        blast = style('.fxlayer .fx:last-child image');
      frames.push({
        t: performance.now() - t0,
        ball: Number(style('.shot')?.opacity ?? 0),
        blast: Number(blast?.opacity ?? 0),
        shift: lion ? Math.round(new DOMMatrix(lion.transform).e) : null,
        seen: lion ? Number(lion.opacity) : 0
      });
      await new Promise(r => setTimeout(r, 30));
    }
    return { frames, hp: foe.hp, max: foe.maxHp };
  });

test('chi è spinto senza danni scivola dopo lo scoppio, non prima', async () => {
  const p = await readyToShoot(),
    { frames, hp, max } = await shoot(p),
    before = frames.filter(f => f.t < 520),
    after = frames.filter(f => f.t > 1300);
  assert.equal(hp, max);
  assert.ok(before.length > 3 && after.length > 0);
  for (const f of before) assert.deepEqual([f.ball, f.blast, f.shift], [1, 0, before[0].shift], `a ${f.t} ms`);
  assert.ok(before[0].shift < -50, 'parte da dov’era');
  assert.ok(
    frames.some(f => f.blast > 0.3),
    'lo scoppio si vede'
  );
  assert.ok(frames.filter(f => f.shift < 0 && f.shift > before[0].shift).length > 2, 'la scivolata si vede');
  for (const f of after) assert.deepEqual([f.ball, f.blast, f.shift], [0, 0, 0], `a ${f.t} ms`);
  assert.deepEqual(p.errors, []);
  await p.close();
});

test('chi è spinto in acqua ci arriva e poi svanisce, non sparisce prima dello scoppio', async () => {
  const p = await readyToShoot({ water: true }),
    { frames, hp } = await shoot(p);
  assert.equal(hp, 0);
  for (const f of frames.filter(x => x.t < 520)) assert.equal(f.seen, 1, `a ${f.t} ms`);
  assert.ok(
    frames.some(f => f.seen === 1 && f.shift > -10),
    'arriva sull’acqua'
  );
  assert.equal(frames.at(-1).seen, 0);
  assert.deepEqual(p.errors, []);
  await p.close();
});

test('chi prende la bomba in pieno perde salute ma resta fermo', async () => {
  const p = await readyToShoot();
  await p.settle(); // il leone finisce di arrivare dove l'abbiamo messo
  const moved = await p.eval(async () => {
    const G = window.blasonomachia.rules,
      foe = G.alive('B')[0];
    document.querySelector('.hex[data-q="5"][data-r="4"]').dispatchEvent(new MouseEvent('click', { bubbles: true }));
    const t0 = performance.now(),
      shifts = new Set();
    while (performance.now() - t0 < 1000) {
      shifts.add(getComputedStyle(document.querySelector(`.artlayer [data-u="${foe.id}"]`)).transform);
      await new Promise(r => requestAnimationFrame(r));
    }
    return { shifts: [...shifts], lost: foe.maxHp - foe.hp };
  });
  assert.deepEqual(moved, { shifts: ['none'], lost: 20 });
  await p.close();
});

test('la bombarda scelta segna gli esagoni che raggiunge, e solo quelli', async () => {
  const p = await readyToShoot();
  const wrong = await p.eval(() => {
    const G = window.blasonomachia.rules,
      cover = new Set(G.coverOf(G.unitById(1)).map(c => `${c.q},${c.r}`));
    if (!document.querySelector('.hexlayer path[stroke="#ff9d2e"]')) return ['manca il bordo'];
    return [...document.querySelectorAll('.hex')]
      .filter(h => {
        const shown = !!h.querySelector('polygon[fill="rgba(255,160,50,.3)"], polygon[fill="rgba(255,120,20,.62)"]');
        const k = `${h.dataset.q},${h.dataset.r}`,
          foe = G.alive('B').some(u => `${u.q},${u.r}` === k);
        return !foe && shown !== cover.has(k);
      })
      .map(h => `${h.dataset.q},${h.dataset.r}`);
  });
  assert.deepEqual(wrong, []);
  await p.close();
});
