/* Telefoni, con il tocco al posto del mouse: ogni bottone si vede tutto senza scorrere, niente li copre,
   e sulla battaglia non compaiono popup di testo. */
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { launch, pageUrl } from './browser.mjs';

let browser;
before(async () => {
  browser = await launch();
});
after(() => browser?.close());

const pack = o => Buffer.from(JSON.stringify(o)).toString('base64url');
const QUARTERED = {
  forma: 'quadripartito',
  nome: 'Casa del Grifone Rampante',
  campi: ['leone', 'gigante', 'grifone', 'arciere'].map((cre, i) => ({
    cre,
    animale: null,
    nat: true,
    sfondo: ['rosso', 'azzurro', 'oro', 'argento'][i]
  }))
};
const PHONES = [
  [360, 640],
  [390, 844],
  [412, 915],
  [844, 390],
  [667, 375]
];

/* I bottoni visibili che escono dallo schermo o hanno qualcosa sopra */
const hidden = (page, selector) =>
  page.eval(
    (sel, width, height) => {
      const out = [];
      for (const el of document.querySelectorAll(sel)) {
        if (!el.checkVisibility({ visibilityProperty: true })) continue;
        const b = el.getBoundingClientRect(),
          name = el.id || el.dataset.spell || el.getAttribute('aria-label') || el.textContent.trim().slice(0, 20);
        if (b.left < 0 || b.top < 0 || b.right > width + 1 || b.bottom > height + 1) {
          out.push(`${name}: fuori schermo (${Math.round(b.x)},${Math.round(b.y)})`);
          continue;
        }
        for (const [fx, fy] of [
          [0.5, 0.5],
          [0.15, 0.2],
          [0.85, 0.2],
          [0.15, 0.8],
          [0.85, 0.8]
        ]) {
          const top = document.elementFromPoint(b.x + b.width * fx, b.y + b.height * fy);
          if (!el.contains(top)) {
            out.push(`${name}: coperto da ${top?.id || top?.getAttribute('class') || top?.tagName}`);
            break;
          }
        }
      }
      return out;
    },
    selector,
    ...page.size
  );

async function battle(width, height) {
  const page = await browser.newPage({ width, height, touch: true });
  page.size = [width, height];
  await page.goto(pageUrl('battle.html', `#stemma=${pack(QUARTERED)}&seed=classico`));
  await page.settle();
  return page;
}
const select = page =>
  page.eval(() => {
    const u = window.blasonomachia.rules.ready('A')[0] || window.blasonomachia.rules.ready('B')[0];
    document
      .querySelector(`.hex[data-q="${u.q}"][data-r="${u.r}"]`)
      .dispatchEvent(new MouseEvent('click', { bubbles: true }));
  });

for (const [w, h] of PHONES) {
  test(`battaglia a ${w}×${h}: bottoni e magie tutti visibili, anche con una pedina scelta`, async () => {
    const page = await battle(w, h);
    // il computer può avere la prima mossa: si aspetta il proprio turno
    await page.waitFor(() => window.blasonomachia.rules.ready('A').length && !document.querySelector('.hint.ai'));
    assert.equal(await page.eval(() => document.querySelectorAll('.spell').length), 4);
    assert.deepEqual(await hidden(page, 'button'), []);
    await select(page);
    await page.settle();
    assert.deepEqual(await hidden(page, 'button'), [], 'con la scheda della pedina aperta');
    await page.close();
  });

  test(`battaglia a ${w}×${h}: nessun bottone sopra la plancia e schede che non si accavallano`, async () => {
    const page = await battle(w, h);
    await page.waitFor(() => window.blasonomachia.rules.ready('A').length && !document.querySelector('.hint.ai'));
    await select(page);
    await page.settle();
    const bad = await page.eval(width => {
      const out = [];
      const covered = [...document.querySelectorAll('.hex')].filter(el => {
        const b = el.getBoundingClientRect();
        return document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2)?.closest('button, .card, .hint');
      });
      if (covered.length) out.push(`${covered.length} caselle coperte`);
      const boxes = ['#spells', '#hintbar', '#cardA', '#cardB', '.side-btns'].map(s => [
        s,
        document.querySelector(s).getBoundingClientRect()
      ]);
      boxes.forEach(([a, x], i) => {
        for (const [b, y] of boxes.slice(i + 1))
          if (x.left < y.right - 1 && y.left < x.right - 1 && x.top < y.bottom - 1 && y.top < x.bottom - 1)
            out.push(`${a} sopra ${b}`);
      });
      if (document.documentElement.scrollWidth > width) out.push('scroll orizzontale');
      const cut = [...document.querySelectorAll('.queue li')].filter(li => li.getBoundingClientRect().right > width);
      if (cut.length) out.push(`${cut.length} pedine della coda fuori schermo`);
      return out;
    }, w);
    assert.deepEqual(bad, []);
    await page.close();
  });
}

test('toccando una magia il suggerimento dice che cosa manca, o dove toccare', async () => {
  const page = await battle(390, 844);
  await page.waitFor(() => window.blasonomachia.rules.ready('A').length && !document.querySelector('.hint.ai'));
  const hint = () => page.eval(() => document.getElementById('hintbar').textContent);
  await page.click('[data-spell="rosso"]'); // senza pedina scelta
  assert.match(await hint(), /Rogo.*Scegli prima una pedina/);
  await select(page);
  await page.click('[data-spell="rosso"]'); // armata
  assert.match(await hint(), /Rogo \(forza 1\).*tocca l'esagono/i);
  assert.deepEqual(page.errors, []);
  await page.close();
});

test('i dettagli si aprono in un pannello solo, che non sposta niente e si chiude toccando altrove', async () => {
  for (const [w, h] of [...PHONES, [820, 1180]]) {
    const page = await battle(w, h);
    page.size = [w, h];
    const size = `${w}×${h}`;
    await page.waitFor(() => window.blasonomachia.rules.ready('A').length && !document.querySelector('.hint.ai'));
    await select(page);
    await page.settle();
    const places = () =>
      page.eval(() =>
        ['#board', '#hintbar', '#cardA', '#cardB', '.manabar', '.spell-row', '.side-btns'].map(s => {
          const b = document.querySelector(s).getBoundingClientRect();
          return s + [b.x, b.y, b.width, b.height].map(Math.round).join(' ');
        })
      );
    const panel = () =>
      page.eval(() => {
        const el = document.getElementById('infoPanel'),
          b = el.getBoundingClientRect();
        if (!el.checkVisibility({ visibilityProperty: true })) return null;
        return {
          title: el.querySelector('h2').textContent,
          inside: b.left >= 0 && b.top >= 0 && b.right <= innerWidth && b.bottom <= innerHeight
        };
      });
    const was = await places();
    assert.equal(await panel(), null, size);
    // dalla pedina a una magia all'altra senza chiudere: con la pedina aperta le magie restano toccabili
    for (const [key, title] of [
      ['A', 'Leone al naturale'],
      ['rosso', 'Rogo'],
      ['argento', 'Rugiada Lunare']
    ]) {
      await page.click(`[data-info="${key}"]`);
      await page.settle();
      assert.deepEqual(await panel(), { title, inside: true }, size);
      assert.deepEqual(await places(), was, `${size}, ${key}`);
      assert.deepEqual(await hidden(page, '.side-btns button'), [], `${size}, ${key}`);
    }
    await page.click('#infoClose');
    await page.settle();
    assert.equal(await panel(), null, size + ': si chiude con la ✕');
    await page.click('[data-info="rosso"]');
    await page.click('#roundLabel');
    await page.settle();
    assert.equal(await panel(), null, size + ': si chiude toccando altrove');
    assert.deepEqual(page.errors, []);
    await page.close();
  }
});

test('col tocco il primo tocco su un nemico mostra il colpo, il secondo colpisce', async () => {
  const page = await battle(390, 844);
  await page.waitFor(() => window.blasonomachia.rules.ready('A').length && !document.querySelector('.hint.ai'));
  await page.eval(() => {
    const G = window.blasonomachia.rules;
    Object.assign(G.alive('A')[0], { q: 3, r: 4 });
    Object.assign(G.alive('B')[0], { q: 4, r: 4 });
  });
  const tap = async (q, r) => {
    await page.settle();
    const at = await page.eval(
      (q, r) => {
        const b = document.querySelector(`.hex[data-q="${q}"][data-r="${r}"] .lit`).getBoundingClientRect();
        return [b.x + b.width / 2, b.y + b.height / 2];
      },
      q,
      r
    );
    await page.tapAt(...at);
  };
  const hp = () => page.eval(() => window.blasonomachia.rules.alive('B')[0].hp),
    full = await hp();
  await tap(3, 4);
  await page.waitFor(() => window.blasonomachia.rules.activeUnit());
  await tap(4, 4);
  await page.waitFor(() => /Tocca di nuovo/.test(document.getElementById('hintbar').textContent));
  assert.equal(await hp(), full, 'il primo tocco non colpisce');
  assert.ok(await page.eval(() => document.querySelector('.prevlayer .change')));
  await tap(4, 4);
  await page.waitFor(() => / attacca | colpisce /.test(document.getElementById('logList').textContent));
  assert.ok((await hp()) < full);
  assert.deepEqual(page.errors, []);
  await page.close();
});

/* Una pedina scelta e un nemico accanto; restituisce dove si trova una casella sullo schermo */
async function duel(width, height) {
  const page = await battle(width, height);
  await page.waitFor(() => window.blasonomachia.rules.ready('A').length && !document.querySelector('.hint.ai'));
  await page.eval(() => {
    const G = window.blasonomachia.rules;
    Object.assign(G.alive('A')[0], { q: 3, r: 4 });
    Object.assign(G.alive('B')[0], { q: 4, r: 4 });
  });
  page.at = (q, r) =>
    page.eval(
      (q, r) => {
        const b = document.querySelector(`.hex[data-q="${q}"][data-r="${r}"] .lit`).getBoundingClientRect();
        return [b.x + b.width / 2, b.y + b.height / 2];
      },
      q,
      r
    );
  page.view = () => page.eval(() => document.getElementById('board').getAttribute('viewBox'));
  page.zoom = async () => 893 / (await page.view()).split(' ')[2];
  await page.tapAt(...(await page.at(3, 4)));
  await page.waitFor(() => window.blasonomachia.rules.activeUnit());
  await page.settle();
  return page;
}
const WHOLE = '14.0 12.0 893.0 557.0';

test('sul telefono la plancia si avvicina al colpo, e il secondo tocco nello stesso punto colpisce', async () => {
  for (const [w, h] of PHONES) {
    const page = await duel(w, h),
      size = `${w}×${h}`;
    assert.equal(await page.view(), WHOLE, size);
    const finger = await page.at(4, 4),
      hp = await page.eval(() => window.blasonomachia.rules.alive('B')[0].hp);
    await page.tapAt(...finger);
    await page.settle();
    assert.ok((await page.zoom()) > 1.2, size + ': si avvicina');
    const now = await page.at(4, 4);
    assert.ok(Math.hypot(now[0] - finger[0], now[1] - finger[1]) < 8, `${size}: resta sotto il dito ${finger} ${now}`);
    if (process.env.SHOTS) await page.screenshot(`${process.env.SHOTS}/zoom-${w}.png`);
    await page.tapAt(...finger);
    await page.waitFor(hp => window.blasonomachia.rules.S.units.some(u => u.side === 'B' && u.hp < hp), hp);
    await page.waitFor(whole => document.getElementById('board').getAttribute('viewBox') === whole, WHOLE);
    assert.deepEqual(page.errors, []);
    await page.close();
  }
});

test('lasciando perdere il colpo la plancia torna intera', async () => {
  const page = await duel(390, 844);
  await page.tapAt(...(await page.at(4, 4)));
  await page.settle();
  assert.ok((await page.zoom()) > 1.2);
  await page.tapAt(...(await page.at(3, 4)));
  await page.settle();
  assert.equal(await page.view(), WHOLE);
  assert.deepEqual(page.errors, []);
  await page.close();
});

test('la plancia non si muove da sola se lo zoom l’ha scelto il giocatore, o se lo schermo è grande', async () => {
  const phone = await duel(390, 844);
  // sul telefono si ingrandisce con due dita: qui basta la rotella, che fa lo stesso zoom
  await phone.eval(() => {
    const board = document.getElementById('board'),
      b = board.getBoundingClientRect();
    board.dispatchEvent(
      new WheelEvent('wheel', {
        deltaY: -250,
        clientX: b.x + b.width / 2,
        clientY: b.y + b.height / 2,
        cancelable: true
      })
    );
  });
  const chosen = await phone.view();
  assert.notEqual(chosen, WHOLE);
  await phone.tapAt(...(await phone.at(4, 4)));
  await phone.settle();
  assert.equal(await phone.view(), chosen);
  await phone.close();
  const tablet = await duel(1180, 820);
  await tablet.tapAt(...(await tablet.at(4, 4)));
  await tablet.settle();
  assert.match(await tablet.eval(() => document.getElementById('hintbar').textContent), /Tocca di nuovo/);
  assert.equal(await tablet.view(), WHOLE);
  await tablet.close();
});

test('col tocco vero si sceglie la pedina, si arma una magia e la si lancia', async () => {
  const page = await battle(390, 844);
  await page.waitFor(() => window.blasonomachia.rules.ready('A').length && !document.querySelector('.hint.ai'));
  const tap = async selector => {
    await page.settle();
    const [x, y] = await page.eval(sel => {
      const b = document.querySelector(sel).getBoundingClientRect();
      return [b.x + b.width / 2, b.y + b.height / 2];
    }, selector);
    await page.tapAt(x, y);
  };
  const u = await page.eval(() => {
    const { q, r } = window.blasonomachia.rules.ready('A')[0];
    return { q, r };
  });
  await tap(`.hex[data-q="${u.q}"][data-r="${u.r}"]`);
  await page.waitFor(() => window.blasonomachia.rules.activeUnit());
  await tap('[data-spell="rosso"]');
  await page.waitFor(() => document.querySelector('.spell.armed'));
  await tap('.hex[data-q="4"][data-r="4"]');
  await page.waitFor(() => / lancia /.test(document.getElementById('logList').textContent));
  assert.deepEqual(page.errors, []);
  await page.close();
});

test('la plancia sta ferma mentre si tocca: se si spostasse, il clic finirebbe su un’altra casella', async () => {
  // anche tablet e scrivania: lì la plancia si stringe o si allarga se le schede sotto cambiano altezza
  for (const [w, h] of [...PHONES, [768, 1024], [820, 1180], [1000, 700], [1100, 800], [1280, 680], [1440, 900]]) {
    const page = await battle(w, h);
    await page.waitFor(() => window.blasonomachia.rules.ready('A').length && !document.querySelector('.hint.ai'));
    const sweep = () =>
      page.eval(() => {
        const board = document.getElementById('board'),
          where = () => JSON.stringify(board.getBoundingClientRect()),
          first = where(),
          moved = [];
        // tutte le caselle: pedine con schede lunghe e corte, torri, caselle vuote e speciali
        for (const hex of [...document.querySelectorAll('.hex')]) {
          const { q, r } = hex.dataset;
          document
            .querySelector(`.hex[data-q="${q}"][data-r="${r}"]`)
            .dispatchEvent(new MouseEvent('mouseover', { bubbles: true }));
          if (where() !== first) moved.push(q + ',' + r);
        }
        return moved.slice(0, 5);
      });
    assert.deepEqual(await sweep(), [], `${w}×${h}, nessuna pedina scelta`);
    await select(page);
    assert.deepEqual(await sweep(), [], `${w}×${h}, con una pedina scelta`);
    await page.close();
  }
});

test('editor sui telefoni: bottoni visibili, e le scelte dei popup si raggiungono', async () => {
  for (const [w, h] of PHONES) {
    const page = await browser.newPage({ width: w, height: h, touch: true });
    page.size = [w, h];
    await page.goto(pageUrl('scudo.html'));
    const size = `${w}×${h}`;
    await page.settle();
    assert.deepEqual(await hidden(page, '#tut button'), [], size + ': tutorial');
    await page.key('Escape');
    assert.deepEqual(await hidden(page, 'button'), [], size + ': scudo');
    for (const opener of ['.field[data-i="0"]', '.chief']) {
      await page.click(opener);
      await page.settle();
      const lost = await page.eval(() =>
        [...document.querySelectorAll('#pop button')]
          .filter(el => {
            if (!el.checkVisibility()) return false;
            el.scrollIntoView({ block: 'nearest' });
            const b = el.getBoundingClientRect(),
              top = document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2);
            return !el.contains(top);
          })
          .map(el => el.getAttribute('aria-label') || el.textContent.trim().slice(0, 20))
      );
      assert.deepEqual(lost, [], `${size}: popup di ${opener}`);
      await page.key('Escape');
    }
    await page.click('#btnPlay');
    await page.settle();
    assert.deepEqual(await hidden(page, '#modes button'), [], size + ': come giocare');
    assert.deepEqual(page.errors, []);
    await page.close();
  }
});
