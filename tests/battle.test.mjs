/* Pagina di battaglia: comandi, interfaccia, impaginazione. Le regole sono provate in rules.test.mjs. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fileBrowser, pack, pageUrl } from './browser.mjs';

const browser = fileBrowser();

const SPELL_GROUNDS = ['rosso', 'azzurro', 'oro', 'argento'];
/* Uno scudo come lo scrive l'editor: una creatura per campo, al naturale */
const shield = (cres, nome = 'Prova', grounds = SPELL_GROUNDS) => ({
  forma: { 1: 'semplice', 2: 'bipartito', 4: 'quadripartito' }[cres.length],
  nome,
  campi: cres.map((cre, i) => ({ cre, animale: null, nat: true, sfondo: grounds[i] }))
});

async function battle({ seed = 'classico', stemma, stemma2, ...opts } = {}) {
  const page = await browser.newPage(opts);
  const hash = [stemma && 'stemma=' + pack(stemma), stemma2 && 'stemma2=' + pack(stemma2), 'seed=' + seed];
  await page.goto(pageUrl('battle.html', '#' + hash.filter(Boolean).join('&')));
  page.text = sel => page.eval(s => document.querySelector(s).textContent.trim(), sel);
  page.unit = id => page.eval(i => ({ ...window.blasonomachia.rules.unitById(i) }), id);
  page.put = (id, q, r) =>
    page.eval((i, q, r) => void Object.assign(window.blasonomachia.rules.unitById(i), { q, r }), id, q, r);
  page.tap = (q, r) =>
    page.eval(s => void document.querySelector(s).dispatchEvent(new MouseEvent('click', { bubbles: true })), hex(q, r));
  page.lines = () => page.eval(() => document.querySelectorAll('#logList .log-line').length);
  return page;
}
const done = async page => {
  assert.deepEqual(page.errors, []);
  await page.close();
};
const hex = (q, r) => `.hex[data-q="${q}"][data-r="${r}"]`;
const sleep = ms => new Promise(r => setTimeout(r, ms));
/* Dopo il cambio di mano i comandi restano fermi per un attimo */
const handover = () => sleep(400);

test('clic su una casella raggiungibile: la pedina si muove', async () => {
  const p = await battle({ stemma: shield(['leone', 'leone']) });
  const u = await p.unit(1);
  await p.tap(u.q, u.r);
  const [q, r] = [u.q + 2, u.r];
  await p.hover(hex(q, r));
  assert.match(await p.text('#hintbar'), /^Muovi di 2/);
  await p.click(hex(q, r));
  assert.match(await p.text('#logList'), /Leone \(squadra 1\) si sposta in/);
  const moved = await p.unit(1);
  assert.deepEqual([moved.q, moved.r], [q, r]);
  await done(p);
});

test('passando su una pedina, torre compresa, se ne vede la scheda', async () => {
  const p = await battle({ stemma: shield(['grifone', 'leone']), stemma2: shield(['cinghiale', 'leone']) });
  const cards = await p.eval(() => {
    const G = window.blasonomachia.rules;
    return [G.alive('A')[0], G.alive('B')[0], G.towerOf('B')].map(u => [u.q, u.r]);
  });
  const names = [];
  for (const [q, r] of cards) {
    await p.hover(hex(q, r));
    names.push(await p.eval(() => document.querySelector('.unit-card:not([style*="hidden"]) h2').textContent));
  }
  assert.deepEqual(names, ['Grifone al naturale', 'Cinghiale al naturale', 'Torre']);
  await done(p);
});

test('in due: nessuno gioca da solo, il doppio clic non ruba il turno e ricaricando si resta in due', async () => {
  const p = await battle({ stemma: shield(['leone'], 'Uno'), stemma2: shield(['cavallo'], 'Due') });
  const team = () => p.text('.hint .turno');
  const pickAndPass = async () => {
    const [q, r] = await p.eval(() => {
      const G = window.blasonomachia.rules,
        side = document.querySelector('.hint .turno').textContent.endsWith('1') ? 'A' : 'B',
        u = G.ready(side)[0];
      return [u.q, u.r];
    });
    await p.tap(q, r);
    await p.eval(() => {
      const b = document.getElementById('btnWait');
      b.click();
      b.click();
    });
  };
  assert.equal(await team(), 'Squadra 1');
  await pickAndPass();
  assert.equal(await team(), 'Squadra 2');
  const lines = await p.lines();
  await sleep(900); // più del tempo di riflessione del computer
  assert.equal(await p.lines(), lines, 'nessuno gioca da solo');
  await pickAndPass();
  assert.equal(await team(), 'Squadra 1');
  assert.match(await p.eval(() => location.hash), /due=1/);
  const load = p.nextLoad();
  await p.eval(() => location.reload());
  await load;
  assert.equal(await p.text('#houseB'), 'Casa Due');
  await done(p);
});

test('Fine mossa passa la mano al computer, che poi la restituisce', async () => {
  const p = await battle({ stemma: shield(['leone', 'leone']), speed: 5 });
  const u = await p.unit(1);
  await p.tap(u.q, u.r);
  await p.click('#btnWait');
  assert.equal(await p.text('#hintbar'), 'Tocca al nemico');
  await p.waitFor(() => document.getElementById('hintbar').textContent.startsWith('Scegli quale pedina'));
  await done(p);
});

test('magia: senza mana non si arma, col mana si arma ed Esc annulla', async () => {
  const pressed = p => p.eval(() => document.querySelector('[data-spell]').getAttribute('aria-pressed'));
  const disabled = p => p.eval(() => document.querySelector('[data-spell]').getAttribute('aria-disabled'));
  const poor = await battle({ stemma: shield(['leone']) }); // forza 3 al primo round, con 1 mana: si lancia a forza 1
  const a = await poor.unit(1);
  await poor.tap(a.q, a.r);
  await poor.click('[data-spell]');
  assert.equal(await pressed(poor), 'true');
  assert.match(await poor.text('#hintbar'), /^Rogo \(forza 1\)/);
  assert.deepEqual(await poor.eval(() => [...document.querySelectorAll('[data-forza]')].map(b => b.disabled)), [
    false,
    true,
    true
  ]);
  await poor.eval(() => (window.blasonomachia.rules.S.mana.A = 3));
  await poor.key('Escape');
  await poor.click('[data-spell]');
  await poor.click('[data-forza="2"]');
  assert.match(await poor.text('#hintbar'), /^Rogo \(forza 2\)/);
  await done(poor);

  const p = await battle({ stemma: shield(['leone', 'leone', 'leone', 'leone']) }); // forza 1, costa 1
  const b = await p.unit(1);
  await p.tap(b.q, b.r);
  assert.equal(await disabled(p), 'false');
  await p.click('[data-spell]');
  assert.equal(await pressed(p), 'true');
  assert.match(await p.text('#hintbar'), /^Rogo \(forza 1\)/);
  await p.key('Escape');
  assert.equal(await pressed(p), 'false');
  await done(p);
});

test('magie dalla pagina: il Rogo su un esagono, il Maremoto su partenza e direzione', async () => {
  const p = await battle({
    stemma: shield(['leone', 'leone', 'leone', 'leone']),
    stemma2: shield(['leone', 'leone', 'leone', 'leone'])
  });
  const u = await p.unit(1);
  await p.click('[data-spell="rosso"]');
  await p.hover(hex(4, 4));
  await p.click(hex(4, 4));
  assert.match(await p.text('#logList'), /Rogo/);
  assert.ok(await p.eval(() => !!document.querySelector('.fiamma')), 'il fuoco resta sulla plancia');
  assert.equal(await p.eval(() => window.blasonomachia.rules.S.turn), 'A', 'la magia non chiude il turno');
  await p.tap(u.q, u.r);
  await p.click('#btnWait');
  await handover();

  const id = await p.eval(() => window.blasonomachia.rules.ready('B')[0].id),
    foe = await p.unit(id);
  await p.tap(foe.q, foe.r);
  await p.click('[data-spell="azzurro"]');
  await p.hover(hex(4, 2));
  await p.click(hex(4, 2));
  assert.match(await p.text('#hintbar'), /direzione dell'onda/);
  await p.hover(hex(3, 2));
  await p.click(hex(3, 2));
  assert.match(await p.text('#logList'), /Maremoto/);
  await done(p);
});

test('menu: stesso avversario, nuova battaglia, registro', async () => {
  const p = await battle({ seed: 'drago' });
  const rival = await p.text('#houseB'),
    seed = () => p.eval(() => location.hash);
  await p.click('[popovertarget="menu"]');
  await p.click('#btnRematch');
  assert.equal(await seed(), '#seed=drago');
  assert.equal(await p.text('#houseB'), rival);
  await p.click('[popovertarget="menu"]');
  await p.click('#btnNew');
  assert.notEqual(await seed(), '#seed=drago');
  const logOpen = () => p.eval(() => document.getElementById('logPanel').matches(':popover-open'));
  await p.click('[popovertarget="logPanel"]');
  assert.ok(await logOpen());
  await p.click('[popovertarget="logPanel"]');
  assert.ok(!(await logOpen()));
  await done(p);
});

const QUARTERED = shield(['leone', 'grifone', 'cinghiale', 'centauro'], 'Casa del Serpente Azzurro', [
  'oro',
  'rosso',
  'azzurro',
  'argento'
]);
for (const [w, h] of [
  [1440, 900],
  [1280, 680],
  [1024, 768],
  [390, 844]
])
  for (const [spells, stemma] of [
    [1, shield(['leone'])],
    [4, QUARTERED]
  ]) {
    test(`a ${w}×${h} con ${spells} magie niente è tagliato o coperto`, async () => {
      const p = await battle({ width: w, height: h, stemma });
      await p.settle();
      assert.equal(await p.eval(() => document.querySelectorAll('.spell').length), spells);
      const bad = await p.eval(() => {
        const out = [];
        if (document.documentElement.scrollWidth > innerWidth) out.push('scroll orizzontale');
        for (const el of document.querySelectorAll(
          '.house, .unit-card, .spell-card, .manabar, .hint, .chunk, .queue li'
        )) {
          const b = el.getBoundingClientRect();
          if (b.width && (b.left < 0 || b.right > innerWidth + 1))
            out.push('fuori schermo: ' + (el.id || el.className));
        }
        for (const el of document.querySelectorAll('.spell-txt')) {
          const b = el.getBoundingClientRect(),
            box = el.parentElement.getBoundingClientRect();
          if (b.bottom > box.bottom || b.top < box.top || el.scrollWidth > el.clientWidth + 1)
            out.push('testo fuori dal riquadro: ' + el.textContent.trim().slice(0, 40));
        }
        return out;
      });
      assert.deepEqual(bad, []);
      await p.click('[popovertarget="menu"]');
      await p.click('#btnRematch');
      await done(p);
    });
  }

test('zoom: pulsanti, tasti, rotellina e trascinamento', async () => {
  const p = await battle();
  const viewBox = () => p.eval(() => document.getElementById('board').getAttribute('viewBox').split(' ').map(Number));
  const full = await viewBox();
  assert.ok(await p.eval(() => document.getElementById('zoomOut').disabled));
  await p.click('#zoomIn');
  assert.ok((await viewBox())[2] < full[2]);
  await p.key('0');
  assert.deepEqual(await viewBox(), full);
  /* la rotellina ingrandisce tenendo fermo il punto sotto il puntatore */
  const moved = await p.eval(
    sel => {
      const b = document.getElementById('board'),
        centre = () => {
          const r = document.querySelector(sel).getBoundingClientRect();
          return [r.x + r.width / 2, r.y + r.height / 2];
        };
      const [x, y] = centre();
      b.dispatchEvent(
        new WheelEvent('wheel', { deltaY: -400, clientX: x, clientY: y, bubbles: true, cancelable: true })
      );
      const [x2, y2] = centre();
      return Math.hypot(x - x2, y - y2);
    },
    hex(4, 4)
  );
  assert.ok(moved < 4, `spostato di ${moved} px`);
  /* trascinare sposta la vista e non muove la pedina */
  const start = await viewBox(),
    lines = await p.lines();
  await p.eval(
    sel => {
      const el = document.querySelector(sel),
        r = el.getBoundingClientRect(),
        x = r.x + r.width / 2,
        y = r.y + r.height / 2;
      document.getElementById('board').setPointerCapture = () => {};
      const ev = (type, dx) =>
        el.dispatchEvent(new PointerEvent(type, { pointerId: 1, clientX: x + dx, clientY: y, bubbles: true }));
      ev('pointerdown', 0);
      ev('pointermove', 20);
      ev('pointermove', 60);
      ev('pointerup', 60);
      el.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    },
    hex(3, 4)
  );
  assert.ok((await viewBox())[0] < start[0]);
  assert.equal(await p.lines(), lines);
  for (let i = 0; i < 8; i++) await p.eval(() => document.getElementById('zoomOut').click());
  assert.deepEqual(await viewBox(), full);
  await done(p);
});

test('le torri portano lo scudo della casata e la loro salute', async () => {
  const p = await battle({ stemma: QUARTERED });
  const arms = await p.eval(() =>
    ['A', 'B'].map(s => document.getElementById('arms' + s).nextElementSibling.querySelectorAll('rect').length)
  );
  assert.equal(arms[0], 4);
  assert.ok(arms[1] >= 1);
  const health = await p.eval(() => {
    const G = window.blasonomachia.rules;
    return ['A', 'B'].map(s => document.querySelector(`.barlayer [data-u="${G.towerOf(s).id}"] text`).textContent);
  });
  assert.deepEqual(health, ['90', '90']);
  await done(p);
});

test('il terreno cambia col seed ma resta uguale a parità di seed', async () => {
  const look = async seed => {
    const p = await battle({ seed });
    const terrain = await p.eval(
      () =>
        [...document.querySelectorAll('.hex use')].map(u => u.getAttribute('href')).join() +
        document.querySelectorAll('.hex').length
    );
    await done(p);
    return terrain;
  };
  const [a, b, c] = [await look('drago'), await look('drago'), await look('torre')];
  assert.equal(a, b);
  assert.notEqual(a, c);
  assert.match(a, /tile-/);
});

test("chi cammina percorre più di un esagono e l'area si vede tutta", async () => {
  const p = await battle({ stemma: shield(['cavallo']) });
  const u = await p.unit(1);
  await p.tap(u.q, u.r);
  const n = await p.eval(
    () => [...document.querySelectorAll('.hex')].filter(h => h.innerHTML.includes('rgba(190,222,255,.3)')).length
  );
  assert.ok(n > 10, `solo ${n} esagoni raggiungibili`);
  await done(p);
});

test('suoni: la mossa suona, i pulsanti li spengono e la scelta resta', async () => {
  const p = await battle({ stemma: shield(['grifone']) });
  await p.eval(() => {
    window.heard = [];
    const play = HTMLMediaElement.prototype.play;
    HTMLMediaElement.prototype.play = function () {
      window.heard.push(
        this.src
          .split('/')
          .pop()
          .replace(/-[\w-]{8}(?=\.\w+$)/, '')
      ); // senza l'impronta messa da Vite
      return play.call(this);
    };
  });
  const u = await p.unit(1);
  await p.click(hex(u.q, u.r));
  await p.click(hex(u.q + 1, u.r));
  const heard = () => p.eval(() => window.heard.splice(0));
  const got = await heard();
  assert.ok(got.includes('volo.mp3') && got.some(f => f.startsWith('medieval-dream')), got.join());
  await p.waitFor(() => window.blasonomachia.audio.music.currentTime > 0);
  await p.click('[popovertarget="menu"]');
  await p.click('[data-audio="music"]');
  await p.click('[data-audio="sfx"]');
  assert.ok(await p.eval(() => window.blasonomachia.audio.music.paused));
  await heard();
  await p.eval(() => window.blasonomachia.audio.play('rosso'));
  assert.deepEqual(await heard(), []);
  await p.goto(pageUrl('battle.html', '?di-nuovo#seed=classico'));
  assert.deepEqual(
    await p.eval(() => [...document.querySelectorAll('[data-audio]')].map(b => b.getAttribute('aria-pressed'))),
    ['false', 'false']
  );
  await done(p);
});

/* La partita finisce con un colpo solo di `side`: l'altra squadra ha un'ultima pedina, quasi fuori gioco */
async function lastBlow(p, side) {
  await p.eval(side => {
    const G = window.blasonomachia.rules,
      foe = side === 'A' ? 'B' : 'A',
      [hero] = G.alive(side),
      [victim, ...others] = G.alive(foe);
    for (const u of others) u.hp = 0;
    Object.assign(hero, { q: 3, r: 4 });
    Object.assign(victim, { q: 4, r: 4, hp: 10 });
    if (side === 'B') for (const u of G.alive('B').slice(1)) u.done = true;
    G.DIFFICULTY.B = 1; // sotto il massimo il computer ogni tanto sbaglia apposta, e il colpo non arriverebbe
  }, side);
  if (side === 'A') {
    await p.tap(3, 4);
    await p.tap(4, 4);
  } else {
    await p.tap(4, 4); // l'ultima pedina passa, e il computer la colpisce
    await p.click('#btnWait');
  }
  await p.waitFor(() => document.querySelector('.ov-card')?.checkVisibility({ visibilityProperty: true }));
}
/* Che cosa mostra la schermata finale, e se tutte le sue immagini si aprono */
const result = p =>
  p.eval(async () => {
    const card = document.querySelector('.ov-card'),
      arms = card.querySelector('.ov-arms'),
      r = card.getBoundingClientRect(),
      hrefs = [...arms.querySelectorAll('image')].map(el => el.getAttribute('href'));
    await Promise.all(
      hrefs.map(href => {
        const img = new Image();
        img.src = href;
        return img.decode();
      })
    );
    return {
      title: card.querySelector('h2').textContent,
      label: arms.getAttribute('aria-label'),
      motto: arms.querySelector('text').textContent,
      skeleton: arms.querySelectorAll('.ov-skeleton').length,
      hands: arms.querySelectorAll('.ov-hands').length,
      crest: hrefs.map(h => h.match(/corona-ducale|corona|piume|braccio-bandiera/)?.[0]).filter(Boolean),
      torse: hrefs.map(h => h.match(/torse-([a-z]+)/)?.[1]).find(Boolean),
      laurel: !!card.querySelector('.ov-segno'),
      inside: r.left >= 0 && r.top >= 0 && r.right <= innerWidth && r.bottom <= innerHeight
    };
  });
const SIZES = [
  [1440, 900],
  [1280, 680],
  [390, 844],
  [360, 640],
  [844, 390]
];

test('sconfitta contro il computer: lo scheletro annoiato, dentro lo schermo, e si rigioca', async () => {
  const p = await battle({ stemma: shield(['leone']) });
  const rival = await p.text('#houseB');
  await lastBlow(p, 'B');
  for (const [w, h] of SIZES) {
    await p.resize(w, h);
    await p.settle();
    assert.deepEqual(
      await result(p),
      {
        title: 'Sconfitta',
        label: 'Stemma della sconfitta: uno scheletro d’oro annoiato, su nero',
        motto: 'Gaudium Derriense',
        skeleton: 1,
        hands: 0,
        crest: ['braccio-bandiera'],
        torse: 'nero',
        laurel: false,
        inside: true
      },
      `${w}×${h}`
    );
    if (process.env.SHOTS) await p.screenshot(`${process.env.SHOTS}/lose-${w}.png`);
  }
  assert.match(await p.text('.ov-card p'), new RegExp(`^${rival} vince in 1 round`), 'chi ha vinto resta scritto');
  await p.click('#btnAgain');
  assert.equal(await p.eval(() => document.querySelector('.ov-card')), null);
  await done(p);
});

test('chi vince ha il suo stemma con la corona, mai lo scheletro; in due anche se vince la squadra 2', async () => {
  const mine = shield(['leone'], 'Mia'),
    other = shield(['cinghiale'], 'Altra');
  for (const [opts, side, name] of [
    [{ stemma: mine }, 'A', 'Casa Mia'],
    [{ stemma: mine, stemma2: other }, 'A', 'Casa Mia'],
    [{ stemma: mine, stemma2: other }, 'B', 'Casa Altra']
  ]) {
    const p = await battle(opts);
    if (side === 'B') {
      // in due la squadra 2 muove a mano: prima passa la 1
      await p.eval(() => {
        const G = window.blasonomachia.rules,
          [last, ...others] = G.alive('A');
        for (const u of others) u.hp = 0;
        Object.assign(last, { q: 4, r: 4, hp: 10 });
        Object.assign(G.alive('B')[0], { q: 3, r: 4 });
      });
      await p.tap(4, 4);
      await p.click('#btnWait');
      await handover();
      await p.tap(3, 4);
      await p.tap(4, 4);
      await p.waitFor(() => document.querySelector('.ov-card')?.checkVisibility({ visibilityProperty: true }));
    } else await lastBlow(p, 'A');
    for (const [w, h] of SIZES) {
      await p.resize(w, h);
      await p.settle();
      assert.deepEqual(
        await result(p),
        {
          title: 'Vittoria!',
          label: 'Stemma di ' + name,
          motto: name,
          skeleton: 0,
          hands: 0,
          crest: ['corona'],
          torse: 'rosso',
          laurel: true,
          inside: true
        },
        `${name}, ${w}×${h}`
      );
    }
    const figures = await p.eval(() =>
      [...document.querySelectorAll('.ov-arms image[preserveAspectRatio="none"]')]
        .map(el => el.getAttribute('href'))
        .filter(href => /-(nat|oro|argento|rosso|azzurro|nero|verde)-[\w-]{8}\./.test(href))
        .map(href => href.split('.').pop())
    );
    assert.deepEqual([...new Set(figures)], ['svg'], 'le figure dello stemma sono vettoriali');
    await done(p);
  }
});

test('a fine partita la scena si spegne, e l’esito arriva dopo 0,7 secondi', async () => {
  const p = await battle({ stemma: shield(['leone']), stemma2: shield(['cinghiale']) });
  await p.eval(() => {
    const G = window.blasonomachia.rules;
    for (const u of G.alive('B').slice(1)) u.hp = 0;
    Object.assign(G.alive('A')[0], { q: 3, r: 4 });
    Object.assign(G.alive('B')[0], { q: 4, r: 4, hp: 10 });
  });
  await p.tap(3, 4);
  const seen = await p.eval(
    async sel => {
      document.querySelector(sel).dispatchEvent(new MouseEvent('click', { bubbles: true }));
      const visible = () => document.querySelector('.ov-card').checkVisibility({ visibilityProperty: true }),
        start = performance.now(),
        first = visible();
      while (!visible() && performance.now() - start < 3000) await new Promise(r => requestAnimationFrame(r));
      return { first, wait: performance.now() - start };
    },
    hex(4, 4)
  );
  assert.equal(seen.first, false);
  assert.ok(seen.wait >= 600 && seen.wait < 2500, `dopo ${Math.round(seen.wait)} ms`);
  assert.match(
    await p.eval(() => getComputedStyle(document.querySelector('.overlay')).backdropFilter),
    /grayscale\(1\)/
  );
  await p.click('#btnAgain');
  assert.equal(await p.eval(() => document.querySelector('.ov-card')), null);
  await done(p);
});

/* Si arriva al pareggio con una mossa vera: l'ultima del round, chiusa con Fine mossa */
const DRAWS = {
  'dopo 20 round': { round: 20, hp: [30, 30], why: 'Dopo 20 round le due casate sono pari.' },
  'cadute insieme': { round: 5, hp: [20, 10], fire: true, why: 'Le due casate sono cadute insieme.' }
};
for (const [how, { round, hp, fire, why }] of Object.entries(DRAWS))
  for (const [width, height, duo] of [
    [1440, 900],
    [390, 844],
    [844, 390, true]
  ])
    test(`pareggio (${how}) a ${width}×${height}${duo ? ', in due' : ''}: il popup sta nello schermo e si rigioca`, async () => {
      const p = await battle({
        stemma: shield(['leone']),
        stemma2: duo && shield(['cinghiale']),
        width,
        height
      });
      await p.eval(
        (round, hp, fire) => {
          const G = window.blasonomachia.rules,
            S = G.S;
          ['A', 'B'].forEach((s, i) => {
            const [last, ...others] = G.alive(s).filter(u => !u.tower);
            for (const u of others) u.hp = 0;
            Object.assign(last, { hp: hp[i], q: i ? 7 : 3, r: 4 + i, done: !!i });
            if (fire) S.zones.push({ kind: 'rogo', side: i ? 'A' : 'B', cells: [[last.q, last.r]], until: 9 });
          });
          S.round = round;
        },
        round,
        hp,
        !!fire
      );
      await p.tap(3, 4);
      await p.click('#btnWait');
      await p.waitFor(() => document.querySelector('.ov-card')?.checkVisibility({ visibilityProperty: true }));
      await p.settle();
      assert.deepEqual(await result(p), {
        title: 'Pareggio',
        label: 'Stemma del pareggio: due mani che si stringono, su rosso e azzurro',
        motto: 'Aequo Marte',
        skeleton: 0,
        hands: 1,
        crest: ['piume', 'corona-ducale'],
        torse: 'pari',
        laurel: false,
        inside: true
      });
      assert.equal(await p.text('.ov-card p'), why);
      assert.match(await p.text('#logList'), /Pareggio\./);
      if (process.env.SHOTS) await p.screenshot(`${process.env.SHOTS}/draw-${fire ? 'fire' : 'late'}-${width}.png`);
      // la partita nuova si guarda nell'istante del clic: se inizia il computer, poco dopo può già aver eliminato una pedina
      await p.eval(() =>
        document.addEventListener(
          'click',
          () => {
            const { S, alive } = window.blasonomachia.rules;
            window.fresh = [
              S.over,
              S.round,
              alive('A').length,
              alive('B').length,
              !!document.querySelector('.ov-card')
            ];
          },
          { once: true }
        )
      );
      await p.click('#btnAgain');
      const fresh = await p.eval(() => window.fresh);
      assert.deepEqual(fresh, [null, 1, 8, 8, false]);
      await done(p);
    });

test('senza una pedina scelta il suggerimento non si vede, tranne su tempio e torre di guardia', async () => {
  const p = await battle({ stemma: shield(['leone']), stemma2: shield(['cinghiale']) });
  const quiet = () => p.eval(() => document.getElementById('hintbar').classList.contains('quiet'));
  assert.equal(await quiet(), true);
  const site = await p.eval(() => {
    const c = [...window.blasonomachia.rules.S.map.cells.values()].find(c => c.site === 'tempio');
    return [c.q, c.r];
  });
  await p.hover(hex(...site));
  assert.equal(await quiet(), false);
  assert.match(await p.text('#hintbar'), /Tempio/);
  await done(p);
});

test('aquila: dopo il colpo può ancora allontanarsi, poi la mossa passa', async () => {
  const p = await battle({ stemma: shield(['aquila']), stemma2: shield(['gigante']) });
  const foe = await p.eval(() => window.blasonomachia.rules.alive('B')[0].id);
  await p.put(1, 3, 4);
  await p.put(foe, 4, 4);
  await p.tap(3, 4);
  await p.hover(hex(4, 4));
  assert.match(await p.text('#hintbar'), /^Squadra 1Gigante.*perde 20 di salute, non risponde più/);
  await p.click(hex(4, 4));
  assert.equal(await p.eval(() => window.blasonomachia.rules.activeUnit()?.id), 1, "tocca ancora all'aquila");
  await p.hover(hex(0, 0));
  assert.match(await p.text('#hintbar'), /Muovi/);
  await done(p);
});

test('prima di colpire: la barra di chi perde salute lampeggia, con il danno accanto e il teschio se muore', async () => {
  const p = await battle({ stemma: shield(['leone']), stemma2: shield(['cinghiale']) });
  const foe = await p.eval(() => window.blasonomachia.rules.alive('B')[0].id);
  await p.put(1, 3, 4);
  await p.put(foe, 4, 4);
  await p.tap(3, 4);
  const preview = () =>
    p.eval(() => ({
      texts: [...document.querySelectorAll('.prevlayer text')].map(t => t.textContent),
      blinking: document.querySelectorAll('.prevlayer .change').length,
      fatal: document.querySelectorAll('.prevlayer .fatal').length,
      card: document.querySelector('#cardB .stats em').textContent
    }));
  await p.hover(hex(4, 4));
  assert.deepEqual(await preview(), { texts: ['70', '−30', '60', '−20'], blinking: 2, fatal: 0, card: '→40' });
  await p.eval(id => (window.blasonomachia.rules.unitById(id).hp = 10), foe);
  await p.hover(hex(0, 0));
  await p.hover(hex(4, 4));
  assert.deepEqual(await preview(), { texts: ['☠', '−10'], blinking: 1, fatal: 1, card: '→0' });
  await p.hover(hex(0, 0));
  assert.equal(await p.eval(() => document.querySelectorAll('.prevlayer .change').length), 0);
  await done(p);
});

test("lo scudo dell'angelo si vede sulla plancia e para un danno solo, anche tra urto e scoppio", async () => {
  const p = await battle({
    stemma: { ...shield(['cinghiale', 'cinghiale']), capo: 'cannone' },
    stemma2: shield(['angelo', 'leone'])
  });
  const [angel, , , , target, covered] = await p.eval(() => window.blasonomachia.rules.alive('B').map(u => u.id));
  await p.put(1, 2, 4);
  await p.put(target, 3, 4);
  await p.put(covered, 4, 4);
  await p.put(angel, 5, 4);
  await p.eval(id => {
    const G = window.blasonomachia.rules;
    G.shieldFriends(G.unitById(id));
  }, angel);
  await p.tap(2, 4);
  assert.equal(await p.eval(() => document.querySelectorAll('.aegis').length), 1);
  await p.hover(hex(3, 4));
  const losses = await p.eval(() =>
    [...document.querySelectorAll('.prevlayer text')].map(t => t.textContent).filter(t => t.startsWith('−'))
  );
  assert.ok(losses.includes('−10'), `urto e scoppio fanno 20, lo scudo ne toglie 10: ${losses}`);
  const was = await p.unit(covered);
  await p.click(hex(3, 4));
  assert.equal((await p.unit(covered)).hp, was.hp - 10);
  assert.equal(await p.eval(() => document.querySelectorAll('.aegis').length), 0);
  await done(p);
});

test('leone: dopo essersi mosso, il suggerimento dice chi resterà immobile dopo il colpo', async () => {
  const p = await battle({ stemma: shield(['leone']), stemma2: shield(['cinghiale']) });
  const foe = await p.eval(() => window.blasonomachia.rules.alive('B')[0].id);
  await p.put(1, 2, 4);
  await p.put(foe, 4, 4);
  await p.tap(2, 4);
  await p.click(hex(3, 4));
  await p.hover(hex(4, 4));
  assert.match(await p.text('#hintbar'), /ruggito: Cinghiale.* resta immobile/);
  await p.click(hex(4, 4));
  assert.equal(await p.eval(id => window.blasonomachia.rules.unitById(id).rooted, foe), true);
  await done(p);
});

test('bombarda: si mira a un esagono vuoto, si vede chi viene spinto, e il colpo chiude la mossa', async () => {
  const p = await battle({ stemma: shield(['bombarda']), stemma2: shield(['leone']) });
  const foe = await p.eval(() => window.blasonomachia.rules.alive('B')[0].id);
  await p.put(1, 1, 4);
  await p.put(foe, 5, 4);
  await p.tap(1, 4);
  await p.hover(hex(8, 8));
  assert.match(await p.text('#hintbar'), /Muovi Bombarda.*o tira a un esagono segnato/);
  await p.hover(hex(4, 4));
  assert.match(await p.text('#hintbar'), /Tira qui: spinge via Leone/);
  assert.equal(await p.eval(() => document.querySelectorAll('.prevlayer [marker-end]').length), 1);
  await p.click(hex(4, 4));
  const { q, hp, maxHp } = await p.unit(foe);
  assert.deepEqual([q, hp], [6, maxHp]);
  assert.equal((await p.unit(1)).done, true);
  await done(p);
});

test('un cerchio per pedina: pulsa chi muove, gira chi si può scegliere, gli altri stanno fermi', async () => {
  const p = await battle({ stemma: shield(['leone']), stemma2: shield(['cavallo']) });
  const rings = () =>
    p.eval(() => {
      const count = s => document.querySelectorAll(s).length;
      return [count('.base.a'), count('.base.b'), count('.base.active'), count('.base.free')];
    });
  assert.deepEqual(await rings(), [8, 8, 0, 8]);
  const u = await p.unit(1);
  await p.tap(u.q, u.r);
  assert.deepEqual(await rings(), [8, 8, 1, 7]);
  await done(p);
});

test('dietro la figura il colore della squadra, oro se la figura ha già quel colore', async () => {
  const red = {
    forma: 'semplice',
    nome: 'Uno',
    campi: [{ cre: 'leone', nat: false, animale: 'rosso', sfondo: 'oro' }]
  };
  const p = await battle({ stemma: red, stemma2: { ...red, nome: 'Due' } });
  const plain = s => p.eval(s => document.querySelectorAll(`#queue${s} .plain`).length, s);
  assert.deepEqual([await plain('A'), await plain('B')], [8, 0]);
  await done(p);
});

test('la «i» apre un dettaglio alla volta, e non lancia la magia', async () => {
  const p = await battle({ stemma: QUARTERED });
  await p.waitFor(() => window.blasonomachia.rules.S.turn === 'A');
  const u = await p.unit(1);
  await p.tap(u.q, u.r);
  const open = () => p.eval(() => [...document.querySelectorAll('.details')].map(d => d.textContent));
  assert.deepEqual(await open(), []);
  await p.click('#cardA [data-info]');
  assert.match((await open()).join('|'), /^Salute massima 60.*Ruggito: [^|]*$/);
  await p.click('[data-info="rosso"]');
  assert.match((await open()).join('|'), /^10 danni su 1 esagono[^|]*$/);
  assert.equal(await p.eval(() => document.querySelector('.spell.armed')), null);
  await p.click('[data-info="rosso"]');
  assert.deepEqual(await open(), []);
  await done(p);
});

test('un clic lento non si perde se intanto finisce un effetto e la pagina si ridisegna', async () => {
  // quattro campi: magie di forza 1, che si possono lanciare già al primo round
  const p = await battle({
    stemma: shield(['leone', 'leone', 'leone', 'leone'], 'Uno'),
    stemma2: shield(['leone', 'leone', 'leone', 'leone'], 'Due')
  });
  const [first, second] = await p.eval(() => {
    const G = window.blasonomachia.rules,
      mine = G.ready('A').length && !document.querySelector('.hint .turno').textContent.endsWith('2') ? 'A' : 'B';
    return G.ready(mine).map(u => ({ id: u.id, q: u.q, r: u.r }));
  });
  /* Un effetto parte, e mentre il tasto è giù finisce: la pagina si ridisegna */
  const slowClick = async selector => {
    await p.settle();
    const [x, y] = await p.eval(sel => {
      const b = document.querySelector(sel).getBoundingClientRect();
      return [b.x + b.width / 2, b.y + b.height / 2];
    }, selector);
    await p.eval(() => window.blasonomachia.rules.on.fx({ q: 4, r: 4 }, 'cura', 0));
    await p.clickAt(x, y, 2500);
  };
  const active = () => p.eval(() => window.blasonomachia.rules.activeUnit()?.id);

  await slowClick(hex(first.q, first.r));
  assert.equal(await active(), first.id, 'sulla plancia');
  await slowClick(`[data-chip="${second.id}"]`);
  assert.equal(await active(), second.id, 'sulla coda dei turni');
  await slowClick('[data-spell="rosso"]');
  assert.equal(
    await p.eval(() => document.querySelector('[data-spell="rosso"]').getAttribute('aria-pressed')),
    'true',
    'sulle magie'
  );
  await done(p);
});
