/* La schermata di caricamento c'è su ogni pagina e se ne va quando la pagina è pronta. */
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { launch, pageUrl } from './browser.mjs';

let browser;
before(async () => {
  browser = await launch();
});
after(() => browser?.close());

for (const name of ['index.html', 'scudo.html', 'battle.html']) {
  test(`${name}: lo scudo di caricamento c'è nella pagina e sparisce da solo`, async () => {
    const html = await readFile(new URL(`../dist/${name}`, import.meta.url), 'utf8');
    assert.match(html, /<body>\s*<!--[^>]*-->\s*<div id="loader"/);
    const page = await browser.newPage();
    await page.goto(pageUrl(name));
    await page.waitFor(() => !document.getElementById('loader'));
    assert.deepEqual(page.errors, []);
    await page.close();
  });
}
