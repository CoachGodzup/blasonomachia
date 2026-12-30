/* Disegna l'anteprima per i social, public/social.png (1280×640): lo scudo, la scritta della pagina d'ingresso e una battaglia.
   In inglese, la lingua principale.
   Scudo e plancia sono quelli veri del gioco, presi dal sito costruito. Uso: npx vite build && node tools/build-social.mjs */
import { readFileSync, rmSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { launch, pageUrl } from '../tests/browser.mjs';
import en from '../src/i18n/en.json' with { type: 'json' };

const path = p => fileURLToPath(new URL('../' + p, import.meta.url));
const pack = o => Buffer.from(JSON.stringify(o)).toString('base64url');
const field = (cre, animale, sfondo) => ({ cre, animale, nat: false, sfondo });
const shield = (nome, campi) => pack({ forma: campi.length === 2 ? 'bipartito' : 'quadripartito', nome, campi });
const ours = shield('Uno', [field('cinghiale', 'oro', 'rosso'), field('grifone', 'rosso', 'oro')]);
const theirs = shield('Due', [
  field('cavallo', 'argento', 'verde'),
  field('centauro', 'argento', 'azzurro'),
  field('fuciliere', 'nero', 'argento'),
  field('viverna', 'nero', 'oro')
]);
/* La scena sul Lago dell'Isola (seme lago2): un cinghiale sta per spingere un cavallo in acqua, due grifoni si sono
   ritirati sull'isola, gli altri tengono le rive e le torri di guardia. Una coppia [q, r] per pedina, nell'ordine dei campi. */
const SCENE = {
  A: [
    [0, 3],
    [3, 2],
    [2, 6],
    [0, 1],
    [3, 4],
    [4, 4],
    [1, 6],
    [3, 6]
  ],
  B: [
    [1, 3],
    [5, 2],
    [6, 3],
    [6, 5],
    [6, 2],
    [4, 6],
    [6, 1],
    [6, 6]
  ]
};
const BOARD = path('dist/_social-board.png');

// the second half of the title of the entrance: «Your coat of arms is your army»
const motto = en.page.menuTitle.split(': ')[1];
const tagline = motto[0].toUpperCase() + motto.slice(1);

const chrome = await launch();
try {
  const battle = await chrome.newPage({ width: 1440, height: 900, lang: 'en-GB' });
  // in due (due=1): il computer non muove mentre si prepara la scena
  await battle.goto(pageUrl('battle.html', `#stemma=${ours}&stemma2=${theirs}&seed=lago2&due=1`));
  await battle.key('Escape');
  await new Promise(r => setTimeout(r, 800));
  await battle.eval(scene => {
    const G = window.blasonomachia.rules;
    for (const side of ['A', 'B']) G.alive(side).forEach((u, i) => ([u.q, u.r] = scene[side][i]));
    G.S.turn = 'A';
  }, SCENE);
  await battle.key('Escape'); // ridisegna
  await new Promise(r => setTimeout(r, 500));
  const hex = ([q, r]) => `.hex[data-q="${q}"][data-r="${r}"]`;
  await battle.click(hex(SCENE.A[0]));
  await battle.hover(hex(SCENE.B[0]));
  await new Promise(r => setTimeout(r, 1000));
  await battle.screenshot(BOARD);
  const board = await battle.eval(() => {
    // il rettangolo che contiene gli esagoni, con un filo di margine: la plancia intera ha anche i bottoni dello zoom
    const hex = [...document.querySelectorAll('.hex')].map(h => h.getBoundingClientRect()),
      x = Math.min(...hex.map(r => r.left)) - 8,
      y = Math.min(...hex.map(r => r.top)) - 24;
    return { x, y, w: Math.max(...hex.map(r => r.right)) + 8 - x, h: Math.max(...hex.map(r => r.bottom)) + 8 - y };
  });
  await battle.close();

  // lo sfondo è quello della pagina d'ingresso
  const menu = await chrome.newPage();
  await menu.goto(pageUrl('index.html'));
  const ground = await menu.eval(() => getComputedStyle(document.body).background);
  await menu.close();

  const card = await chrome.newPage({ width: 1280, height: 640, lang: 'en-GB' });
  await card.goto(pageUrl('scudo.html', `#stemma=${ours}`));
  await card.key('Escape');
  await new Promise(r => setTimeout(r, 800));
  const title = 'data:image/svg+xml;base64,' + readFileSync(path('assets/menu/titolo.svg')).toString('base64');
  await card.eval(
    async (title, b, ground, tagline, addChief) => {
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
      <p>${tagline}</p>
      <div class="field-of-battle"><img src="_social-board.png" alt=""></div>`;
      box.className = 'social';
      box.style.background = ground;
      const shield = document.getElementById('shield');
      // fuori la targhetta che invita ad aggiungere il capo
      [...shield.querySelectorAll('text')]
        .find(t => t.textContent === addChief)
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
    ground,
    tagline,
    en.editor.addChief
  );
  await new Promise(r => setTimeout(r, 500));
  await card.screenshot(path('public/social.png'));
  await card.close();
} finally {
  rmSync(BOARD, { force: true });
  await chrome.close();
}
console.log('public/social.png');
