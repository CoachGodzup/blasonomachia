/* Disegna l'anteprima per i social, public/social.png (1280×640): lo scudo, la scritta della pagina d'ingresso e una battaglia.
   Scudo e plancia sono quelli veri del gioco, presi dal sito costruito. Uso: npx vite build && node tools/build-social.mjs */
import { readFileSync, rmSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { launch, pageUrl } from '../tests/browser.mjs';

const path = p => fileURLToPath(new URL('../' + p, import.meta.url));
const pack = o => Buffer.from(JSON.stringify(o)).toString('base64url');
const field = (cre, animale, sfondo) => ({ cre, animale, nat: false, sfondo });
const shield = (nome, campi) => pack({ forma: campi.length === 2 ? 'bipartito' : 'quadripartito', nome, campi });
const ours = shield('Uno', [field('leone', 'oro', 'rosso'), field('grifone', 'rosso', 'oro')]);
const theirs = shield('Due', [
  field('cavallo', 'argento', 'verde'),
  field('centauro', 'argento', 'azzurro'),
  field('fuciliere', 'nero', 'argento'),
  field('viverna', 'nero', 'oro')
]);
const BOARD = path('dist/_social-board.png');

const chrome = await launch();
try {
  const battle = await chrome.newPage({ width: 1440, height: 900 });
  await battle.goto(pageUrl('battle.html', `#stemma=${ours}&stemma2=${theirs}&seed=classico`));
  await battle.key('Escape');
  await new Promise(r => setTimeout(r, 1500));
  await battle.screenshot(BOARD);
  const board = await battle.eval(() => {
    // il rettangolo che contiene gli esagoni, con un filo di margine: la plancia intera ha anche i bottoni dello zoom
    const hex = [...document.querySelectorAll('.hex')].map(h => h.getBoundingClientRect()),
      x = Math.min(...hex.map(r => r.left)) - 8,
      y = Math.min(...hex.map(r => r.top)) - 12;
    return { x, y, w: Math.max(...hex.map(r => r.right)) + 8 - x, h: Math.max(...hex.map(r => r.bottom)) + 8 - y };
  });
  await battle.close();

  // lo sfondo è quello della pagina d'ingresso
  const menu = await chrome.newPage();
  await menu.goto(pageUrl('index.html'));
  const ground = await menu.eval(() => getComputedStyle(document.body).background);
  await menu.close();

  const card = await chrome.newPage({ width: 1280, height: 640 });
  await card.goto(pageUrl('scudo.html', `#stemma=${ours}`));
  await card.key('Escape');
  await new Promise(r => setTimeout(r, 800));
  const title = 'data:image/svg+xml;base64,' + readFileSync(path('assets/menu/titolo.svg')).toString('base64');
  await card.eval(
    async (title, b, ground) => {
      const k = Math.min(680 / b.w, 370 / b.h),
        box = document.createElement('div');
      box.innerHTML = `<style>
        .social { position: fixed; inset: 0; z-index: 1000; }
        .social > * { position: absolute; }
        .social #shield { left: 56px; top: 56px; width: 380px; height: 544px; max-width: none; max-height: none; margin: 0; }
        .social .title { left: 478px; top: 56px; width: 764px; filter: drop-shadow(0 8px 6px rgba(15, 4, 20, 0.6)); }
        .social p { left: 478px; width: 764px; top: 188px; margin: 0; text-align: center; font-size: 30px; color: var(--cream); }
        .social .field-of-battle { left: ${860 - (b.w * k) / 2}px; top: 244px; width: ${b.w * k}px; height: ${b.h * k}px; overflow: hidden;
          border: 4px solid #e7b84a; border-radius: 16px; box-shadow: 0 10px 24px rgba(15, 4, 20, 0.6); }
        .social .field-of-battle img { position: absolute; max-width: none; width: ${1440 * k}px; left: ${-b.x * k}px; top: ${-b.y * k}px; }
      </style>
      <img class="title" src="${title}" alt="">
      <p>Il tuo stemma è il tuo esercito</p>
      <div class="field-of-battle"><img src="_social-board.png" alt=""></div>`;
      box.className = 'social';
      box.style.background = ground;
      const shield = document.getElementById('shield');
      // fuori la targhetta che invita ad aggiungere il capo
      [...shield.querySelectorAll('text')]
        .find(t => t.textContent === 'Aggiungi un capo')
        ?.closest('[role]')
        .remove();
      box.append(shield);
      const valance = document.querySelector('.valance');
      document.body.append(box);
      if (valance)
        box.prepend(Object.assign(valance.cloneNode(true), { style: 'position:absolute;top:0;left:0;right:0' }));
      await Promise.all([...box.querySelectorAll('img')].map(i => i.decode()));
    },
    title,
    board,
    ground
  );
  await new Promise(r => setTimeout(r, 500));
  await card.screenshot(path('public/social.png'));
  await card.close();
} finally {
  rmSync(BOARD, { force: true });
  await chrome.close();
}
console.log('public/social.png');
