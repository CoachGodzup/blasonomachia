/* Pagina d'ingresso: le voci portano dove dicono, e i vecchi link con lo scudo vanno all'editor. */
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { launch, pageUrl, LANGUAGES } from './browser.mjs';

let browser;
before(async () => {
  browser = await launch();
});
after(() => browser?.close());

test('ingresso: scritta, difficoltà ricordata, voci che portano al gioco', async () => {
  const screens = [
    [1440, 900],
    [390, 844],
    [844, 390]
  ];
  for (const [lang, [width, height]] of LANGUAGES.flatMap(l => screens.map(s => [l, s]))) {
    const p = await browser.newPage({ width, height, lang });
    await p.goto(pageUrl('index.html'));
    assert.equal(await p.eval(() => document.documentElement.lang), lang.slice(0, 2));
    assert.ok(await p.eval(() => document.querySelector('h1 img').naturalWidth > 0));
    // audio, difficoltà e lingua stanno in riga, e la pagina non scorre
    const layout = await p.eval(() => ({
      rows: [...document.querySelectorAll('.toggles')].map(
        g => new Set([...g.children].map(b => Math.round(b.getBoundingClientRect().y))).size
      ),
      scroll: document.documentElement.scrollHeight - innerHeight
    }));
    assert.deepEqual(layout, { rows: [1, 1, 1], scroll: 0 }, `${lang} ${width}×${height}`);
    await p.click('[data-diff="difficile"]');
    let load = p.nextLoad();
    await p.click('#goBattle');
    await load;
    await p.waitFor(() => window.blasonomachia);
    assert.equal(await p.eval(() => window.blasonomachia.rules.DIFFICULTY.B), 1);
    await p.goto(pageUrl('index.html'));
    assert.equal(await p.eval(() => document.querySelector('[data-diff="difficile"]').ariaPressed), 'true');
    load = p.nextLoad();
    await p.click('#goShield');
    await load;
    assert.ok(await p.eval(() => location.pathname.endsWith('scudo.html')));
    assert.deepEqual(p.errors, []);
    await p.close();
  }
});

test("un vecchio link con lo scudo porta all'editor", async () => {
  const p = await browser.newPage();
  const shield = { forma: 'semplice', nome: 'Antica', campi: [{ cre: 'grifone', animale: 'oro', sfondo: 'nero' }] };
  await p.goto(pageUrl('index.html', '#stemma=' + Buffer.from(JSON.stringify(shield)).toString('base64url')));
  await p.waitFor(() => location.pathname === '/scudo.html' && document.getElementById('houseInput')?.value);
  assert.equal(await p.eval(() => document.getElementById('houseInput').value), 'Antica');
  assert.deepEqual(p.errors, []);
  await p.close();
});
