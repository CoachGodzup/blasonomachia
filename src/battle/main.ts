/* The battle page. The rules are in src/core. */
import '../styles/tokens.css';
import '../styles/base.css';
import '../styles/battle.css';
import '../styles/components.css';
import { T, fill, houseName, plural, translatePage } from '../i18n/index.ts';
import * as G from '../core/rules.ts';
import {
  CAPO_COSTO,
  COMP,
  CREATURES,
  FORMS,
  SPELLS,
  activeUnit,
  company,
  hexCenter,
  key,
  magie,
  on,
  opponentFromSeed,
  outcome,
  randomSeed,
  reachable,
  targetsOf,
  unitAt,
  unitById
} from '../core/rules.ts';
import type { Field, FxKind, Hex, Pair, Shove, Side, SpellSpec, Step, Tincture, Unit } from '../core/types.ts';
import { vfxUrl } from '../shared/assets.ts';
import * as audio from '../shared/audio.ts';
import { play as sound } from '../shared/audio.ts';
import { $, closest, esc, paint } from '../shared/dom.ts';
import { initDifficulty } from '../shared/difficulty.ts';
import { LOOKS, OLD_CREATURES } from '../shared/heraldry.ts';
import { chiefFrom, isBeast, isForm, isTincture } from '../shared/guards.ts';
import { drawIcons, icon } from '../shared/icons.ts';
import {
  SHIELD_2_KEY,
  SHIELD_KEY,
  hashParam,
  packShield,
  readShield,
  setAddress,
  shieldFromHash,
  write,
  type SavedShield
} from '../shared/storage.ts';
import { achievementSvg, armsSvg, defeatSvg, drawSvg } from './arms.ts';
import {
  animateClash,
  backdrop,
  buildBoard,
  fadeAway,
  motionLeft,
  portrait,
  renderBoard,
  resetMotion
} from './board.ts';
import { cameraBusy, fitBoard, initZoom, lookAt, lookAway, zoomBy } from './camera.ts';
import { FX_MS, VFX, calm, type Effect } from './effects.ts';
import { quakeFrom, renderPanels } from './preview.ts';
import { dirOf, keepSpellFocus, pips, renderSpells, spellTargetAt, spellWhy } from './spells.ts';
import {
  S,
  duo,
  floats,
  handover,
  mine,
  nameOf,
  now,
  seat,
  setDuo,
  setHandover,
  setS,
  teamOf,
  tokenId,
  trails,
  ui,
  type Floater,
  type LogLine,
  type Trail
} from './state.ts';

/** The shields as saved by the editor, and the seeds they came from. */
const shields: Record<Side, SavedShield | null> = { A: null, B: null };
const seeds: Record<Side, string | null> = { A: null, B: null };

let editHref = 'scudo.html'; // link to the editor with the current shield
let aiTimer = 0;
let currentSeed = 'classico';
let log: LogLine[] = [];
let bannerTimer = 0;

function shakeBoard(): void {
  if (calm.matches) return;
  const board = $('board');
  board.classList.remove('shake');
  void board.getBoundingClientRect();
  board.classList.add('shake');
}
function pushFx(u: Hex, kind: FxKind, wait = 0, quiet = false): void {
  const c = hexCenter(u.q, u.r),
    fx: Effect = { x: c.x, y: c.y, kind, t0: now() + wait };
  S.fx.push(fx);
  if (kind !== 'colpo' && !quiet) sound(kind === 'terremoto' ? 'colpo' : kind, wait);
  const game = S;
  if (kind === 'terremoto')
    setTimeout(() => {
      if (game === S) shakeBoard();
    }, wait);
  setTimeout(() => {
    game.fx = game.fx.filter(f => f !== fx);
    if (game === S && !S.over) render();
  }, FX_MS + wait);
}

function applyShield(o: SavedShield | null, side: Side = 'A'): boolean {
  if (!o || !isForm(o.forma) || !Array.isArray(o.campi)) return false;
  const fields: Field[] = [];
  for (let i = 0; i < FORMS[o.forma].fields; i++) {
    const c = o.campi[i] || {},
      nat = !!c.nat;
    if (!isTincture(c.sfondo) || (!nat && (!isTincture(c.animale) || c.animale === c.sfondo))) return false;
    fields.push({
      bg: c.sfondo,
      animal: nat || !isTincture(c.animale) ? null : c.animale,
      cre: isBeast(c.cre) ? c.cre : OLD_CREATURES[c.cre ?? ''] || 'leone',
      nat,
      donna: !!c.donna
    });
  }
  const raw = String(o.nome || '')
    .trim()
    .replace(/\s+/g, ' ')
    .slice(0, 24);
  COMP[side] = company(
    raw ? houseName(raw) : duo ? fill(T.battle.team, { n: teamOf(side) }) : T.houses.nameless,
    o.forma,
    fields,
    chiefFrom(o.capo)
  );
  seeds[side] =
    String(o.seme || '')
      .toLowerCase()
      .replace(/[^a-z0-9]/g, '')
      .slice(0, 12) || null;
  shields[side] = o;
  return true;
}

/* ---------- Agganci delle regole ---------- */
on.log = (side, html, cls = '') => {
  log.push({ side, html, cls });
  if (log.length > 120) log.shift();
};
on.float = (u, text, kind, wait = 0) => {
  const delay = kind === 'dmg' ? Math.max(150, wait) : 0,
    f: Floater = { ...hexCenter(u.q, u.r), text, kind, t0: now() + delay };
  f.y -= 22 * floats.filter(o => o.x === f.x && Math.abs(o.t0 - f.t0) < 300).length;
  floats.push(f);
  setTimeout(() => {
    floats.splice(floats.indexOf(f), 1);
  }, 1350 + delay);
};
on.fx = (at, kind, wait = 0, quiet) => {
  pushFx(at, kind, wait, quiet);
  if ('id' in at && (at as Unit).hp <= 0) fadeAway(at as Unit, wait);
};
on.banner = (text, bg) => {
  const b = $('banner');
  b.innerHTML = `<b style="--c:${LOOKS[bg].hex === '#1B1B1F' ? '#6a4fa0' : LOOKS[bg].hex}">${esc(text)}!</b>`;
  shakeBoard();
  clearTimeout(bannerTimer);
  bannerTimer = window.setTimeout(() => {
    b.innerHTML = '';
    $('board').classList.remove('shake');
  }, 1700);
};
on.clash = (a, d, far) => {
  animateClash(a, d, far);
  sound('colpo');
  if (CREATURES[a.cre].sparpaglia) sound('rosso', G.flightOf(a));
};
on.step = u => sound(CREATURES[u.cre].fly ? 'volo' : 'passo');

function newGame(seed?: string | null): void {
  clearTimeout(aiTimer);
  currentSeed = seed ? String(seed).trim().toLowerCase().slice(0, 32) || randomSeed() : randomSeed();
  if (!duo) COMP.B = opponentFromSeed(currentSeed);
  log = [];
  floats.length = 0;
  trails.length = 0;
  ui.hover = ui.show = ui.spell = ui.note = ui.confirm = null;
  resetMotion();
  setS(Object.assign(G.newGame(currentSeed), { fx: [] }));
  const edge = S.map.edge === 'vuoto' ? T.battle.edgeVoid : fill(T.battle.edgeWall, { damage: G.URTO });
  on.log('sys', `${fill(T.battle.intro, { map: S.map.name, a: esc(COMP.A.name), b: esc(COMP.B.name) })} ${edge}`);
  for (const s of ['A', 'B'] as const) {
    const { capo, name } = COMP[s],
      text = capo
        ? fill(T.battle.chief, { name: T.chiefs[capo].name, text: T.chiefs[capo].text, cost: CAPO_COSTO })
        : fill(T.battle.arms, { house: name });
    $('house' + s).textContent = name;
    $('capo' + s).innerHTML =
      `<svg viewBox="30 12 240 342" role="img" aria-label="${esc(text)}"><title>${esc(text)}</title>${armsSvg(s, 'crest' + s)}</svg>`;
  }
  $<HTMLAnchorElement>('btnEdit').href = editHref;
  $('btnRematch').lastChild!.textContent = duo ? T.battle.sameMap : T.battle.sameOpponent;
  const seme = (side: Side, text: string) => (seeds[side] ? `${text}: <code>${seeds[side]}</code><br>` : '');
  $('seedLine').innerHTML =
    `${T.battle.spellHelp}<br>${duo ? seme('A', fill(T.battle.seedOfTeam, { n: 1 })) + seme('B', fill(T.battle.seedOfTeam, { n: 2 })) : seme('A', T.battle.seedOfShield)}${duo ? T.battle.map : T.battle.opponent}: <code>#seed=${esc(currentSeed)}</code>`;
  buildBoard();
  G.startRound(1);
  setAddress('#seed=' + encodeURIComponent(currentSeed) + (duo ? '&due=1' : ''));
  nextTurn();
}
function nextTurn() {
  render();
  if (!S.over && !duo && S.turn === 'B') aiTimer = window.setTimeout(aiTurn, 650);
}
function endMove(u: Unit): void {
  const was = S.turn;
  ui.spell = ui.note = ui.confirm = null;
  G.endMove(u);
  if (duo && S.turn !== was) {
    // un doppio clic non muove la pedina dell'altro
    clearTimeout(handover);
    setHandover(
      window.setTimeout(() => {
        setHandover(0);
      }, 350)
    );
  }
  nextTurn();
}

function renderStatus() {
  $('roundLabel').textContent = fill(T.battle.round, { n: S.round });
  document.body.classList.toggle('duo', duo);
  // in due le magie stanno nella colonna di chi muove
  const column = $('team' + seat());
  if ($('spells').parentElement !== column) $('card' + seat()).after($('spells'));
  const chip = (u: Unit) => {
    const stuck = !u.done && !G.canAct(u),
      t = `${fill(T.battle.chip, { unit: nameOf(u), team: teamOf(u.side), hp: u.hp })}${u.done ? T.battle.chipMoved : stuck ? T.battle.chipTrapped : ''}`;
    return `<li class="${u.id === S.active ? 'active' : u.done || stuck ? 'done' : ''}${backdrop(u)}" data-chip="${u.id}" title="${t}" aria-label="${t}">${portrait(u)}</li>`;
  };
  for (const s of ['A', 'B'] as const) {
    $('team' + s).classList.toggle('now', !S.over && S.turn === s);
    paint($('mana' + s), `${T.battle.mana}${pips(S.mana[s])}`);
    paint($('queue' + s), G.alive(s).map(chip).join(''));
  }
  const ov = $('overlay');
  if (!S.over) {
    ov.innerHTML = '';
    return;
  }
  const lost = S.over === 'lose' && !duo,
    draw = S.over === 'draw',
    side = S.over === 'lose' ? 'B' : 'A';
  if (ov.innerHTML) return;
  ov.innerHTML = `<div class="overlay"><div class="cornice ov-card">${draw ? drawSvg() : lost ? defeatSvg() : achievementSvg(side)}<div class="ov-txt">${draw || lost ? '' : `<div class="ov-segno">${icon('vittoria')}</div>`}<h2 class="titolo">${draw ? T.battle.draw : lost ? T.battle.defeat : T.battle.victory}</h2><p>${draw ? '' : `${plural(T.battle.wins, S.round, { house: esc(COMP[side].name) })} `}${S.why}</p><div class="ov-btns"><button type="button" class="chunk gold" id="btnAgain">${icon('attacco')}${T.battle.again}</button><a class="chunk" href="${editHref}">${icon('scudo')}${duo ? T.battle.editShields : T.battle.editShield}</a></div></div></div></div></div>`;
}

function toggleSpell(bg: Tincture, forza?: number): void {
  const m = magie(seat()).find(x => x.bg === bg);
  if (!m) return;
  ui.note = ui.confirm = null;
  if (spellWhy())
    ui.note = bg; // non si può lanciare: il suggerimento dice che cosa fa e perché
  else if (forza && ui.spell?.bg === bg) ui.spell.forza = forza;
  else ui.spell = ui.spell?.bg === bg ? null : { bg, forza: forza || G.bestStrength(seat(), bg), start: null };
  render();
}
/** Nothing left to do with this unit, and no mana for a spell in the meantime. */
const isSpent = (u: Unit) => !G.canAct(u) && S.mana[u.side] < 1;
function spellClick(q: number, r: number): void {
  if (!ui.spell) return;
  const { bg, forza } = ui.spell,
    sp: SpellSpec = SPELLS[bg];
  if (sp.kind === 'linea' && (!ui.spell.start || dirOf(ui.spell.start, q, r) < 0)) {
    ui.spell.start = { q, r };
    return render();
  }
  const tgt = spellTargetAt(q, r);
  if (!tgt) return;
  ui.spell = null;
  G.cast(S.turn, bg, tgt, forza);
  const act = activeUnit();
  if (act && !S.over && isSpent(act)) return endMove(act);
  nextTurn();
}
function renderLog() {
  const list = $('logList');
  list.innerHTML = log
    .map(e =>
      e.cls === 'sep'
        ? `<div class="log-sep">${e.html}</div>`
        : `<div class="log-line ${e.side === 'A' ? 'la' : e.side === 'B' ? 'lb' : ''}">${e.html}</div>`
    )
    .join('');
  list.scrollTop = list.scrollHeight;
}
function render(): void {
  for (const u of S.units) if (!document.getElementById(tokenId(u))) return;
  const refocus = keepSpellFocus();
  renderStatus();
  renderSpells();
  refocus();
  renderBoard();
  renderPanels();
  renderLog();
  $<HTMLButtonElement>('btnWait').disabled = !mine() || !activeUnit();
}
function toggleInfo(key: Side | Tincture | null): void {
  ui.info = ui.info === key ? null : key;
  render();
}

/* Colpo vero: se qualcuno si sposta, la sua freccia resta un momento sulla plancia */
function hit(act: Unit, def: Unit): void {
  leaveTrails(act, () => {
    const o = G.attack(act, def);
    return [{ foe: def, o }, ...o.flung];
  });
}
/** Does the blow, and leaves on the board the arrows of whoever it moves. */
function leaveTrails(att: Unit, blow: () => { foe: Unit; o: Shove }[]): void {
  const at = new Map(S.units.map(u => [u, hexCenter(u.q, u.r)])),
    delay = calm.matches ? 0 : G.flightOf(att),
    pushed = blow();
  ui.show = null;
  for (const { foe, o } of pushed) {
    if (!o.land) continue;
    const t: Trail = { from: at.get(foe)!, to: hexCenter(o.land.q, o.land.r), t0: now() + delay };
    trails.push(t);
    setTimeout(() => {
      trails.splice(trails.indexOf(t), 1);
    }, 1700 + delay);
  }
}

/* ---------- Comandi ---------- */
function strike(act: Unit, def: Unit): void {
  hit(act, def);
  if (S.over) return render();
  if (CREATURES[act.cre].fugge && G.canAct(act)) return render(); // l'aquila può ancora allontanarsi
  endMove(act);
}
function pick(u: Unit | null): void {
  const act = activeUnit();
  if (!u || u.tower || u.side !== S.turn || u.done || !G.canAct(u) || (act && (act.moved || act.attacked))) return;
  G.select(u);
  render();
}
/** Moves the board closer to a blow, keeping in view the attacker and the hexes where the pushed would land. */
function lookAtBlow(act: Unit, tgt: Unit): void {
  const { land, flung } = outcome(act, tgt);
  lookAt(
    hexCenter(tgt.q, tgt.r),
    [act, land, ...flung.map(f => f.o.land)].flatMap(at => (at ? [hexCenter(at.q, at.r)] : []))
  );
}
/** Moves the board closer to an earthquake, with everyone it strikes in view. */
function lookAtQuake(step: Step, blows: G.QuakeBlow[]): void {
  lookAt(
    hexCenter(step.q, step.r),
    blows.flatMap(({ foe, o }) => [foe, o.land].flatMap(at => (at ? [hexCenter(at.q, at.r)] : [])))
  );
}
/** The giant walks to `step`, or stays where it is, and shakes the ground: like a blow, it ends the move. */
function shakeFrom(act: Unit, step: Step): void {
  lookAway(600);
  if (step.d) G.move(act, step.q, step.r, step.d);
  if (S.over) return render();
  endMove(act);
}
/** The bombard shoots at an empty hex: like a blow, it ends the move. */
function shell(act: Unit, at: Hex): void {
  lookAway(600);
  leaveTrails(act, () => G.shootAt(act, at));
  if (S.over) return render();
  endMove(act);
}
/** Moves the board closer to a shot at an empty hex, with whoever it throws back in view. */
function lookAtShell(act: Unit, at: Hex): void {
  lookAt(
    hexCenter(at.q, at.r),
    G.scatter(act, at).flatMap(({ foe, o }) => [foe, o.land].flatMap(h => (h ? [hexCenter(h.q, h.r)] : [])))
  );
}
function boardClick(q: number, r: number, touch = false): void {
  if (!mine() || cameraBusy()) return;
  const asked = ui.confirm;
  ui.note = ui.confirm = null;
  if (ui.spell) return spellClick(q, r);
  const act = activeUnit(),
    tgt = unitAt(q, r);
  // col dito non si passa sopra: il primo tocco fa vedere che cosa succede, il secondo colpisce
  const untold = touch && asked !== key(q, r),
    ask = (look: () => void) => {
      ui.confirm = key(q, r);
      ui.hover = [q, r];
      look();
      renderPanels();
    };
  if (tgt && tgt.side === S.turn) return pick(tgt);
  if (!act) return;
  if (tgt) {
    const blows = G.quakeBlows(act),
      shaken = blows.some(b => b.foe === tgt),
      here = { q: act.q, r: act.r, d: 0 };
    if (!shaken && !targetsOf(act).includes(tgt)) return renderPanels();
    if (untold) return ask(() => (shaken ? lookAtQuake(here, blows) : lookAtBlow(act, tgt)));
    if (shaken) return shakeFrom(act, here);
    lookAway(600);
    return strike(act, tgt);
  }
  const step = reachable(act).get(key(q, r));
  if (step && step.d) {
    const blows = quakeFrom(act, step);
    if (blows.length) return untold ? ask(() => lookAtQuake(step, blows)) : shakeFrom(act, step);
    G.move(act, q, r, step.d);
    if (S.over) return render();
    if (isSpent(act)) return endMove(act); // senza altre azioni la mossa si chiude subito
    render();
    return;
  }
  const at = G.aimsOf(act).find(a => a.q === q && a.r === r);
  if (!at) return renderPanels();
  if (untold) return ask(() => lookAtShell(act, at));
  shell(act, at);
}
const pass = () => {
  const u = activeUnit();
  if (u && mine()) endMove(u);
};
function back(): void {
  ui.note = ui.confirm = null;
  if (ui.spell) {
    if (ui.spell.start) ui.spell.start = null;
    else ui.spell = null;
    return render();
  }
  const u = activeUnit();
  if (!u || !mine()) return;
  if (u.moved && !u.attacked) {
    if (G.undo(u)) on.log(u.side, T.log.undone);
  } else if (!u.attacked) S.active = null;
  render();
}

/* ---------- Computer ---------- */
function aiTurn() {
  const left = motionLeft(); // chi è stato spinto finisce di scivolare
  if (left) {
    aiTimer = window.setTimeout(aiTurn, left);
    return;
  }
  const game = S,
    p = G.plan('B'),
    later = (f: () => void, ms: number) => {
      aiTimer = window.setTimeout(() => {
        if (S === game && !S.over) f();
      }, ms);
    };
  if (!p) return;
  const { spell } = p;
  if (spell)
    return later(() => {
      G.cast('B', spell.bg, spell.tgt, spell.forza);
      nextTurn();
    }, 200);
  G.select(p.u);
  render();
  const quakes = quakeFrom(p.u, p.dest).length > 0;
  if (quakes) {
    ui.show = { act: p.u, step: p.dest };
    renderPanels(); // fa vedere dove arriva il gigante e chi scuote
  }
  later(
    () => {
      ui.show = null;
      if (p.dest.d) {
        G.move(p.u, p.dest.q, p.dest.r, p.dest.d);
        render();
        if (S.over) return;
      }
      const { aim } = p;
      if (aim) {
        ui.show = { act: p.u, aim };
        renderPanels(); // fa vedere dove cade il colpo e chi spinge via
        return later(() => {
          leaveTrails(p.u, () => G.shootAt(p.u, aim));
          render();
          later(() => endMove(p.u), 60);
        }, 700);
      }
      const target = p.target && p.target.hp > 0 ? p.target : p.target && targetsOf(p.u)[0];
      if (!target) return later(() => endMove(p.u), quakes && p.dest.d ? 800 : 150);
      ui.show = { act: p.u, foe: target, o: outcome(p.u, target) };
      renderPanels(); // fa vedere chi colpisce e dove lo manda
      later(() => {
        hit(p.u, target);
        render();
        const to = G.retreat(p.u);
        if (to) {
          G.move(p.u, to.q, to.r, to.d);
          render();
        }
        later(() => endMove(p.u), to ? 300 : 60);
      }, 700);
    },
    quakes ? 900 : 200
  );
}

/* ---------- Avvio ---------- */
function init() {
  const board = $<SVGSVGElement>('board');
  initZoom(board);
  const hexOf = (e: Event): Pair | null => {
    const g = closest<SVGElement>(e, '[data-hex]');
    return g ? [Number(g.dataset.q), Number(g.dataset.r)] : null;
  };
  board.addEventListener('click', e => {
    const h = hexOf(e);
    if (h) boardClick(...h, e instanceof PointerEvent && e.pointerType === 'touch');
  });
  board.addEventListener('mouseover', e => {
    const h = hexOf(e);
    if (String(h) !== String(ui.hover)) {
      ui.hover = h;
      ui.note = null;
      if (ui.spell) render();
      else renderPanels();
    }
  });
  board.addEventListener('mouseleave', () => {
    if (ui.hover) {
      ui.hover = null;
      if (ui.spell) render();
      else renderPanels();
    }
  });
  new Set(
    Object.values(VFX)
      .flat()
      .map(l => l[0])
  ).forEach(name => {
    new Image().src = vfxUrl(name);
  });
  for (const s of ['A', 'B'] as const)
    $('team' + s).addEventListener('click', e => {
      const c = closest(e, '[data-chip]'),
        i = closest(e, '[data-info]');
      if (c && mine()) pick(unitById(Number(c.dataset.chip)));
      if (i) toggleInfo(i.dataset.info as Side | Tincture);
      // chi clicca col mouse non deve lasciare il fuoco sul pulsante: lo spazio chiude la mossa
      if (e.detail > 0 && document.activeElement instanceof HTMLElement) document.activeElement.blur();
    });
  $('btnWait').addEventListener('click', pass);
  $('spells').addEventListener('click', e => {
    const f = closest(e, '[data-forza]');
    if (f) return toggleSpell(f.dataset.of as Tincture, Number(f.dataset.forza));
    const b = closest(e, '[data-spell]');
    if (b) toggleSpell(b.dataset.spell as Tincture);
  });
  $('infoClose').addEventListener('click', () => toggleInfo(null));
  // il pannello si chiude anche toccando altrove; al computer il dettaglio nella scheda resta aperto mentre si gioca
  document.addEventListener(
    'click',
    e => {
      if (!ui.info || closest(e, '[data-info], #infoPanel') || !$('infoPanel').checkVisibility()) return;
      ui.info = null;
      render();
    },
    true
  );
  $('overlay').addEventListener('click', e => {
    if (closest(e, '#btnAgain')) newGame();
  });
  $('btnNew').addEventListener('click', () => {
    $('menu').hidePopover();
    newGame();
  });
  $('btnRematch').addEventListener('click', () => {
    $('menu').hidePopover();
    newGame(currentSeed);
  });
  $('logPanel').addEventListener('toggle', renderLog);
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') return back();
    if (e.key === ' ') {
      if (e.target instanceof HTMLButtonElement) return;
      e.preventDefault();
      return pass();
    }
    if (e.ctrlKey || e.metaKey) return;
    if (/^[1-6]$/.test(e.key)) {
      const m = magie(seat())[+e.key - 1];
      if (m) toggleSpell(m.bg);
    }
    if (e.key === '+') zoomBy(1.4);
    if (e.key === '-') zoomBy(1 / 1.4);
    if (e.key === '0') fitBoard();
  });
  const store = (key: string, side: Side) => {
    if (shields[side]) write(key, JSON.stringify(shields[side]));
  };
  const guest = shieldFromHash('stemma2') || (/[#&]due=1/.test(location.hash) ? readShield(SHIELD_2_KEY) : null);
  setDuo(!!guest);
  if (duo && applyShield(guest, 'B')) store(SHIELD_2_KEY, 'B');
  else setDuo(false);
  const seed = hashParam('seed');
  if (applyShield(shieldFromHash()) || applyShield(readShield(SHIELD_KEY))) store(SHIELD_KEY, 'A');
  if (shields.A) editHref = 'scudo.html#stemma=' + packShield(shields.A);
  initDifficulty(level => (G.DIFFICULTY.B = level));
  newGame(seed);
}

translatePage(T.battle.title);
drawIcons();
audio.initAudio();
/* Handle for the browser console and for the tests, which drive the real page */
declare global {
  interface Window {
    blasonomachia: { rules: typeof G; audio: typeof audio };
  }
}
window.blasonomachia = { rules: G, audio };
init();
