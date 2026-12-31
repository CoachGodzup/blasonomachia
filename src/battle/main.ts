/* The battle page. The rules are in src/core. */
import '../styles/tokens.css';
import '../styles/base.css';
import '../styles/battle.css';
import '../styles/components.css';
import { T, fill, houseName, plural, translatePage, unitName } from '../i18n/index.ts';
import * as G from '../core/rules.ts';
import {
  CAPO_COSTO,
  COLS,
  COMP,
  CREATURES,
  FORMS,
  HH,
  HW,
  MANA_MAX,
  PR,
  ROWS,
  SPELLS,
  TERRAIN,
  activeUnit,
  company,
  hexCenter,
  inBoard,
  isStone,
  key,
  lineCells,
  magie,
  on,
  opponentFromSeed,
  outcome,
  randomSeed,
  reachable,
  sideOf,
  spellCells,
  spellText,
  targetsOf,
  towerOf,
  unitAt,
  unitById
} from '../core/rules.ts';
import type {
  CreatureId,
  Field,
  FloatKind,
  FxKind,
  GameState,
  Hex,
  KnownSpell,
  Outcome,
  Pair,
  Point,
  Side,
  SpellSpec,
  SpellTarget,
  Step,
  Tincture,
  Unit
} from '../core/types.ts';
import { tokenHdUrl, tokenUrl, vfxUrl, type Drawing } from '../shared/assets.ts';
import * as audio from '../shared/audio.ts';
import { play as sound } from '../shared/audio.ts';
import { $, closest, esc } from '../shared/dom.ts';
import { initDifficulty } from '../shared/difficulty.ts';
import { LOOKS, OLD_CREATURES, SHIELD_PATH, drawingOf } from '../shared/heraldry.ts';
import { chiefFrom, isBeast, isForm, isTincture } from '../shared/guards.ts';
import { drawIcons, icon, type IconName } from '../shared/icons.ts';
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
import { cameraBusy, fitBoard, initZoom, lookAt, lookAway, zoomBy } from './camera.ts';
import { FX_MS, VFX, calm, fxSvg, type Effect, type Shot } from './effects.ts';
import { edgePath, hexVerts, pts, reachBorderSvg, type Vertex } from './hexes.ts';
import { DECOR, SPRITES, TREES, propSvg, shadeHex } from './scenery.ts';

type Battle = GameState & { fx: (Effect | Shot)[] };
interface LogLine {
  side: Side | 'sys';
  html: string;
  cls: string;
}
interface Floater extends Point {
  text: string;
  kind: FloatKind;
  t0: number;
}
/** Arrow left for a moment where a unit was pushed. */
interface Trail {
  from: Point;
  to: Point;
  t0: number;
}
/** What the pointer is on: an enemy to hit or a hex to walk to. */
interface Aim {
  act?: Unit;
  foe?: Unit;
  o?: Outcome;
  step?: Step;
}
interface Interface {
  hover: Pair | null;
  /** The blow the computer is about to give. */
  show: Aim | null;
  /** Chosen spell, waiting for its target. */
  spell: { bg: Tincture; forza: number; start: Hex | null } | null;
  /** Spell that cannot be cast, explained in the hint. */
  note: Tincture | null;
  /** The one open sheet of details: a team's unit card or a spell. */
  info: Side | Tincture | null;
  /** Enemy touched once, by key: a second touch strikes. */
  confirm: string | null;
}
/** Hexes to highlight, by key. */
interface BoardContext {
  act: Unit | null;
  reach: Map<string, Step>;
  atk: Set<string>;
  primary: Set<string>;
  splash: Set<string>;
  pick: Set<string>;
  spellKind: 'difesa' | 'offensiva' | null;
}

/** The shields as saved by the editor, and the seeds they came from. */
const shields: Record<Side, SavedShield | null> = { A: null, B: null };
const seeds: Record<Side, string | null> = { A: null, B: null };
const tokenId = (u: Unit) => `tk-${drawingOf(u.cre, u.donna)}-${u.tid || 'nat'}`;
const siteNote = (): string => {
  const site = ui.hover && S.map.cells.get(key(...ui.hover))?.site;
  return site ? ` · ${T.sites[site].name}: ${T.sites[site].text}` : '';
};

const BASE_FACE_RIGHT: Record<string, boolean> = {
  leone: false,
  aquila: false,
  grifone: true,
  cinghiale: false,
  lupo: false,
  viverna: false,
  serpente: false,
  cavallo: false,
  centauro: true,
  arciere: false,
  fuciliere: true,
  torre: true,
  fante: false,
  cavaliere: true,
  gigante: true,
  'gigante-femmina': false,
  albero: true,
  angelo: true
};
const artFlip = (cre: Drawing, side: Side) => !!BASE_FACE_RIGHT[cre] !== (side === 'A');

function pushFx(u: Hex, kind: FxKind, wait = 0, quiet = false): void {
  const c = hexCenter(u.q, u.r),
    fx: Effect = { x: c.x, y: c.y, kind, t0: now() + wait };
  S.fx.push(fx);
  if (kind !== 'colpo' && !quiet) sound(kind, wait);
  const game = S;
  setTimeout(() => {
    game.fx = game.fx.filter(f => f !== fx);
    if (game === S && !S.over) render();
  }, FX_MS + wait);
}

const SIDE_COL = { A: '#a32a2a', B: '#27588f' };

let S: Battle,
  duo = false,
  handover = 0, // timer del cambio di mano: finché corre, i comandi sono fermi
  aiTimer = 0,
  currentSeed = 'classico',
  log: LogLine[] = [],
  floats: Floater[] = [],
  trails: Trail[] = [];
let editHref = 'scudo.html'; // link to the editor with the current shield
const now = () => performance.now();
const ui: Interface = { hover: null, show: null, spell: null, note: null, info: null, confirm: null }; // note: magia che non si può lanciare, spiegata nel suggerimento         // spell: magia scelta, in attesa del bersaglio         // show: colpo che il computer sta per dare
const seat = (): Side => (duo ? S.turn : 'A');
const mine = () => !S.over && S.turn === seat() && !handover;
const nameOf = (u: Unit) => (u.tower ? T.creatures.torre.name : unitName(u.cre, u.tid));
const teamOf = (side: Side) => (side === 'A' ? 1 : 2);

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
on.float = (u, text, kind) => {
  const f: Floater = { ...hexCenter(u.q, u.r), text, kind, t0: now() + (kind === 'dmg' ? 150 : 0) };
  f.y -= 22 * floats.filter(o => o.x === f.x && Math.abs(o.t0 - f.t0) < 300).length;
  floats.push(f);
  setTimeout(() => {
    floats = floats.filter(o => o !== f);
  }, 1500);
};
on.fx = pushFx;
let bannerTimer = 0;
on.banner = (text, bg) => {
  const b = $('banner'),
    board = $('board');
  b.innerHTML = `<b style="--c:${LOOKS[bg].hex === '#1B1B1F' ? '#6a4fa0' : LOOKS[bg].hex}">${esc(text)}!</b>`;
  board.classList.remove('shake');
  if (!calm.matches) {
    void board.getBoundingClientRect();
    board.classList.add('shake');
  }
  clearTimeout(bannerTimer);
  bannerTimer = window.setTimeout(() => {
    b.innerHTML = '';
    board.classList.remove('shake');
  }, 1700);
};
on.clash = (a, d, far) => {
  animateClash(a, d, far);
  sound('colpo');
};
on.step = u => sound(CREATURES[u.cre].fly ? 'volo' : 'passo');

function newGame(seed?: string | null): void {
  clearTimeout(aiTimer);
  currentSeed = seed ? String(seed).trim().toLowerCase().slice(0, 32) || randomSeed() : randomSeed();
  if (!duo) COMP.B = opponentFromSeed(currentSeed);
  log = [];
  floats = [];
  trails = [];
  ui.hover = ui.show = ui.spell = ui.note = ui.confirm = null;
  anims.clear();
  lastPos.clear();
  S = Object.assign(G.newGame(currentSeed), { fx: [] });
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
    handover = window.setTimeout(() => {
      handover = 0;
    }, 350);
  }
  nextTurn();
}

/* ---------- Le due colonne: round, mana e pedine di ogni squadra ---------- */
const pips = (n: number) =>
  `<span class="pips" role="img" aria-label="${fill(T.battle.manaLeft, { n, max: MANA_MAX })}">${Array.from({ length: MANA_MAX }, (_, i) => `<i${i < n ? ' class="on"' : ''}></i>`).join('')}</span>`;
/* Dietro la figura il colore della squadra; oro se la figura è già di quel colore */
const backdrop = (u: Unit) => (u.tid === (u.side === 'A' ? 'rosso' : 'azzurro') ? ' plain' : '');
const portrait = (u: Unit) => {
  const cre = drawingOf(u.cre, u.donna);
  return `<img src="${tokenUrl(cre, u.tid)}" alt="" draggable="false"${artFlip(cre, u.side) ? ' style="transform:scaleX(-1)"' : ''}>`;
};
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
  ov.innerHTML = `<div class="overlay"><div class="cornice ov-card">${draw ? drawSvg() : lost ? defeatSvg() : achievementSvg(side)}<div class="ov-txt">${draw || lost ? '' : `<div class="ov-segno">${icon('vittoria')}</div>`}<h2 class="titolo">${draw ? T.battle.draw : lost ? T.battle.defeat : T.battle.victory}</h2><p>${draw ? '' : `${plural(T.battle.wins, S.round, { house: esc(COMP[side].name) })} `}${S.why}</p><div class="ov-btns"><button type="button" class="chunk gold" id="btnAgain">${icon('attacco')}${T.battle.again}</button><a class="chunk" href="${editHref}">${icon('scudo')}${duo ? T.battle.editShields : T.battle.editShield}</a></div></div></div></div>`;
}

function buildBoard() {
  const sprites = Object.entries(SPRITES)
    .filter(([k]) => !k.startsWith('tile-'))
    .map(([k, s]) => `<image id="sc-${k}" href="${s.src}" x="${-s.w / 2}" y="${-s.h}" width="${s.w}" height="${s.h}"/>`)
    .join('');
  // la lava non ha una tessera nei pacchetti: croste scure e vene chiare disegnate qui
  const lava = `<g id="tile-lava"><path d="M-40 -14 l18 -8 14 10 -10 9 -20 -2 Z M8 6 l20 -9 16 8 -8 12 -22 1 Z M-18 16 l12 -5 9 8 -13 6 Z" fill="#8c2a0c" opacity=".55"/><path d="M-34 6 q14 -8 26 0 t30 -8 M-4 -22 q10 8 24 4" fill="none" stroke="#ffb02e" stroke-width="4" stroke-linecap="round" opacity=".8"/></g>`;
  const tiles = Object.keys(TERRAIN)
    .filter(t => t !== 'lava')
    .map(
      t =>
        `<image id="tile-${t}" href="${SPRITES['tile-' + t].src}" x="${-HW}" y="${-HH}" width="${2 * HW}" height="${2 * HH}" preserveAspectRatio="none"/>`
    )
    .concat(lava)
    .join('');
  const looks = new Map(S.units.map(u => [tokenId(u), tokenHdUrl(drawingOf(u.cre, u.donna), u.tid)]));
  const tokens = [...looks]
    .map(([id, href]) => `<image id="${id}" href="${href}" x="-32" y="-46" width="64" height="64"/>`)
    .join('');
  fitBoard();
  $('board').innerHTML =
    `<defs>${sprites}${tiles}${tokens}<marker id="punta" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="3.200" markerHeight="3.200" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10 Z" fill="#ffd23e"/></marker></defs>` +
    ['hexlayer', 'artlayer', 'barlayer', 'prevlayer', 'fxlayer', 'floatlayer']
      .map(c => `<g class="${c}"></g>`)
      .join('');
}

function hexSvg(q: number, r: number, ctx: BoardContext): string {
  const c = hexCenter(q, r),
    k = key(q, r),
    g = S.map.cells.get(k)!,
    low = g.tile === 'acqua' || g.tile === 'lava' ? 6 : 0,
    v = hexVerts({ x: c.x, y: c.y + low }),
    top = pts(v),
    col = TERRAIN[g.tile];
  const down = ([x, y]: Vertex): Vertex => [x, y + PR - low]; // l'acqua sta un po' più in basso: si vede la riva
  const face = (fill: string, stroke: string, w: number, dash = false) =>
    `<polygon points="${top}" fill="${fill}" stroke="${stroke}" stroke-width="${w}" stroke-linejoin="round"${dash ? ' stroke-dasharray="5 3"' : ''}/>`;
  const rch = ctx.reach.get(k),
    off = ctx.spellKind === 'offensiva';
  let ov = '';
  const site = g.site
    ? `<g pointer-events="none">${propSvg([g.site, c.x, c.y + (g.site === 'tempio' ? 20 : 22), g.site === 'tempio' ? 0.78 : 0.62])}</g>`
    : '';
  if (ctx.act && !S.over && ctx.act.q === q && ctx.act.r === r) ov = face('rgba(255,214,110,.3)', 'none', 0);
  if (rch && rch.d > 0) ov = face('rgba(190,222,255,.3)', 'rgba(226,237,255,.5)', 1.1);
  if (ctx.pick.has(k)) ov = face('rgba(255,255,255,.22)', '#fff', 2, true);
  if (ctx.atk.has(k)) ov = face('rgba(232,84,68,.6)', '#ffd0c7', 3);
  if (ctx.primary.has(k))
    ov = off ? face('rgba(240,110,50,.6)', '#ffe0c4', 3) : face('rgba(60,190,150,.6)', '#c8f5e6', 3);
  else if (ctx.splash.has(k))
    ov = off ? face('rgba(240,110,50,.24)', '#ffd9bd', 1.4, true) : face('rgba(60,190,150,.24)', '#c8f5e6', 1.4, true);
  return `<g class="hex" data-hex data-q="${q}" data-r="${r}">
    <polygon points="${pts([v[2], v[3], down(v[3]), down(v[2])])}" fill="${shadeHex(col, 0.6)}"/><polygon points="${pts([v[3], v[4], down(v[4]), down(v[3])])}" fill="${shadeHex(col, 0.72)}"/>
    ${face(col, col, 1)}<use href="#tile-${g.tile}" transform="translate(${c.x.toFixed(1)} ${(c.y + low).toFixed(1)}) scale(${(q * 7 + r * 5) % 3 ? 1 : -1} ${(q * 3 + r * 11) % 4 > 1 ? 1 : -1})"/>${g.shade ? face(g.shade, 'none', 0) : ''}${face('none', 'rgba(255,255,255,.22)', 1)}${g.decor ? `<g transform="translate(${(c.x + g.x!).toFixed(1)} ${(c.y + g.y!).toFixed(1)})">${DECOR[g.decor](g.petal)}</g>` : ''}${site}${ov}<polygon class="lit" points="${top}" fill="#fff"/></g>`;
}
const at = (u: Unit) => {
  const c = hexCenter(u.q, u.r);
  return `transform="translate(${c.x.toFixed(1)} ${c.y.toFixed(1)})"`;
};
const SIZE: Partial<Record<CreatureId, number>> = { gigante: 1.5, torre: 1.75 };
/* Il gigante copre le tre righe dietro di lui: se lì c'è qualcuno diventa semitrasparente */
const hides = (u: Unit) =>
  (SIZE[u.cre] || 1) > 2 &&
  S.units.some(
    o =>
      o !== u &&
      o.hp > 0 &&
      o.r < u.r &&
      u.r - o.r <= 3 &&
      Math.abs(hexCenter(o.q, o.r).x - hexCenter(u.q, u.r).x) < HW * 1.2
  );
const tokenUse = (u: Unit) =>
  `<use href="#${tokenId(u)}" transform="translate(0 18) scale(${(artFlip(drawingOf(u.cre, u.donna), u.side) ? -1 : 1) * (SIZE[u.cre] || 1)} ${SIZE[u.cre] || 1}) translate(0 -18)"/>`;
function unitArtSvg(u: Unit): string {
  const free =
    mine() &&
    u.side === S.turn &&
    !u.done &&
    !u.tower &&
    G.canAct(u) &&
    !activeUnit()?.moved &&
    !activeUnit()?.attacked;
  const state = u.id === S.active ? ' active' : free ? ' free' : '';
  return `<g class="unit${u.done && !S.over ? ' done' : ''}" ${at(u)}>${u.tower ? '<ellipse cy="12" rx="24" ry="9" opacity=".34"/>' : `<ellipse class="base ${u.side.toLowerCase()}${state}" cy="9" rx="37" ry="19" pathLength="96"/>`}<g data-u="${u.id}"${hides(u) ? ' opacity=".55"' : ''}${isStone(u) ? ' class="pietra"' : ''}>${tokenUse(u)}${u.tower ? `<g transform="translate(-18 -50) scale(.12)">${armsSvg(u.side, 'arms' + u.side)}</g>` : ''}</g></g>`;
}
const SKULL = '☠';
const label = (text: string | number) =>
  `<text y="29" text-anchor="middle" font-size="${text === SKULL ? 17 : 14}" font-weight="700" fill="#fff" stroke="#160f08" stroke-width="2.5" paint-order="stroke">${text}</text>`;
/* Barra della salute sotto la pedina: `from` e `to` sono la parte che lampeggia, quella che si sta per perdere o recuperare */
function barSvg(u: Unit, from = u.hp, to = u.hp, text: string | number = u.hp): string {
  const w = (n: number) => ((46 * n) / u.maxHp).toFixed(1),
    low = Math.min(from, to),
    pct = low / u.maxHp,
    col = pct > 0.5 ? '#3f8f45' : pct > 0.25 ? '#b9791a' : '#b5382a';
  const change =
    from === to
      ? ''
      : `<rect class="change${to > from ? ' gain' : to <= 0 ? ' fatal' : ''}" x="${(-23 + (46 * low) / u.maxHp).toFixed(1)}" y="17" width="${w(Math.abs(from - to))}" height="14" rx="2"/>`;
  return `<rect x="-25" y="15" width="50" height="18" rx="5" fill="#160f08"/><rect x="-23" y="17" width="${w(low)}" height="14" rx="3" fill="${col}"/>${change}${label(text)}`;
}
/* Barra sotto la pedina, disco per la torre, e il segno di chi perde la mossa */
function unitUiSvg(u: Unit): string {
  const disc = (x: number, y: number, r: number, fill: string, ink: string, text: string | number, title: string) =>
    `<g transform="translate(${x} ${y})"><title>${title}</title><circle r="${r}" fill="${fill}" stroke="#2a2118" stroke-width="1.800"/><text y="${r * 0.38}" text-anchor="middle" font-size="${r * 1.15}" font-weight="700" fill="${ink}">${text}</text></g>`;
  const row = u.tower ? disc(0, 24, 17, SIDE_COL[u.side], '#fff4e2', u.hp, T.battle.towerHealth) : barSvg(u);
  const x = u.side === 'A' ? 26 : -26,
    st = isStone(u)
      ? [T.battle.stone.mark, '#d5d5d0', T.battle.stone.title]
      : u.reload || u.idle === 'ricarica'
        ? [T.battle.reload.mark, '#e3d3b4', T.battle.reload.title]
        : !u.tower && !u.done && !G.canAct(u)
          ? [T.battle.trapped.mark, '#c9a86a', T.battle.trapped.title]
          : null;
  return `<g class="unit" ${at(u)}><g data-u="${u.id}">${row}${st ? disc(x, -24, 10, st[1], '#2a2118', st[0], st[2]) : ''}</g></g>`;
}

const anims = new Map<number, { frames: Keyframe[]; dur: number; t0: number }>(),
  lastPos = new Map<number, Point>();
const shift = (x: number, y: number) => `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`;
function startAnim(u: Unit, frames: Keyframe[], dur: number): void {
  if (!calm.matches) anims.set(u.id, { frames, dur, t0: now() });
}
function trackMove(u: Unit): void {
  const c = hexCenter(u.q, u.r),
    p = lastPos.get(u.id);
  lastPos.set(u.id, c);
  if (!p || (p.x === c.x && p.y === c.y)) return;
  const dx = p.x - c.x,
    dy = p.y - c.y,
    hop = u.slid ? 0 : CREATURES[u.cre].fly ? 46 : 16; // chi è spinto striscia
  if (u.slid) {
    u.slid = false;
    const from = { transform: shift(dx, dy) };
    return startAnim(u, [from, { ...from, offset: 0.35 }, { transform: 'none' }], 650);
  } // prima il colpo, poi la scivolata
  startAnim(
    u,
    [0, 0.25, 0.5, 0.75, 1].map(t => ({ transform: shift(dx * (1 - t), dy * (1 - t) - hop * 4 * t * (1 - t)) })),
    380
  );
}
function animateClash(att: Unit, def: Unit, far: boolean): void {
  const a = hexCenter(att.q, att.r),
    d = hexCenter(def.q, def.r),
    dx = d.x - a.x,
    dy = d.y - a.y;
  if (far) {
    S.fx.push({ kind: 'freccia', ball: att.tower, x: a.x, y: a.y, dx, dy, t0: now() });
    const game = S;
    setTimeout(() => {
      game.fx = game.fx.filter(f => f.kind !== 'freccia');
    }, 320);
  }
  startAnim(
    att,
    (far ? [0, -0.05, 0] : [0, -0.15, 0.5, 0]).map(k => ({ transform: shift(dx * k, dy * k) })),
    360
  );
  startAnim(
    def,
    [0, 0, 0.16, -0.08, 0].map(k => ({ transform: shift(dx * k, dy * k) })),
    480
  );
}
function playAnims() {
  for (const [id, a] of anims) {
    const t = now() - a.t0;
    if (t >= a.dur) {
      anims.delete(id);
      continue;
    }
    $('board')
      .querySelectorAll(`[data-u="${id}"]`)
      .forEach(el => {
        el.animate(a.frames, { duration: a.dur, easing: 'ease-out' }).currentTime = t;
      });
  }
}
function boardCtx(): BoardContext {
  const act = activeUnit(),
    ctx: BoardContext = {
      act,
      reach: new Map(),
      atk: new Set(),
      primary: new Set(),
      splash: new Set(),
      pick: new Set(),
      spellKind: null
    };
  if (!act || !mine()) return ctx;
  if (ui.spell) {
    const { bg, forza, start } = ui.spell,
      sp: SpellSpec = SPELLS[bg],
      tgt = spellAim();
    ctx.spellKind = sp.dif ? 'difesa' : 'offensiva';
    if (sp.kind === 'amico' || sp.kind === 'nemico')
      for (const t of G.spellTargets(act.side, bg)) ctx.pick.add(key(t.q, t.r));
    if (sp.kind === 'linea' && start)
      for (let d = 0; d < 6; d++) {
        const c = lineCells(start.q, start.r, d, 2)[1];
        if (c) ctx.pick.add(key(...c));
      }
    if (tgt) {
      for (const [q, r] of spellCells(bg, forza, tgt)) ctx.splash.add(key(q, r));
      ctx.primary.add(key(tgt.q, tgt.r));
    }
    return ctx;
  }
  ctx.reach = reachable(act);
  for (const e of targetsOf(act)) ctx.atk.add(key(e.q, e.r));
  return ctx;
}
/* Cupole, fuochi e voragini che restano sulla plancia */
function zonesSvg(): string {
  const out: string[] = [];
  for (const z of S.zones)
    for (const [q, r] of z.cells) {
      const c = hexCenter(q, r),
        poly = hexVerts(c);
      if (z.kind === 'cupola')
        out.push(
          `<polygon points="${pts(poly)}" fill="rgba(255,214,90,.3)" stroke="#ffe08a" stroke-width="3" stroke-dasharray="6 4" stroke-linejoin="round"/>`
        );
      else
        out.push(
          `<polygon points="${pts(poly)}" fill="rgba(235,90,30,.4)" stroke="#ff9a52" stroke-width="2.5" stroke-linejoin="round"/><image class="fiamma" href="${vfxUrl('fuoco-fiamma')}" x="${(c.x - 22).toFixed(1)}" y="${(c.y - 34).toFixed(1)}" width="44" height="44"/>`
        );
    }
  for (const g of S.map.cells.values())
    if (g.wall === 'voragine') {
      const c = hexCenter(g.q, g.r);
      out.push(
        `<polygon points="${pts(hexVerts(c))}" fill="rgba(12,4,24,.88)" stroke="#6a4fa0" stroke-width="3" stroke-linejoin="round"/><ellipse cx="${c.x.toFixed(1)}" cy="${(c.y + 2).toFixed(1)}" rx="26" ry="12" fill="#000" stroke="#3b2566" stroke-width="3"/><ellipse cx="${c.x.toFixed(1)}" cy="${(c.y + 4).toFixed(1)}" rx="15" ry="6" fill="#1a0b30"/>`
      );
    }
  return out.length ? `<g pointer-events="none">${out.join('')}</g>` : '';
}
/* Riscrive un contenitore solo se è cambiato: rifarlo uguale butterebbe via l'elemento che si sta premendo, e il clic andrebbe perso */
const painted = new WeakMap<Element, string>();
const paint = (el: Element, html: string) => {
  if (painted.get(el) !== html) {
    el.innerHTML = html;
    painted.set(el, html);
  }
};
function renderBoard() {
  const svg = $<SVGSVGElement>('board'),
    layer = (c: string, html: string) => paint(svg.querySelector('.' + c)!, html),
    ctx = boardCtx(),
    t = now();
  let hexes = '';
  for (let r = 0; r < ROWS; r++) for (let q = 0; q < COLS; q++) if (inBoard(q, r)) hexes += hexSvg(q, r, ctx);
  const rim =
    S.map.edge === 'muro'
      ? [...S.map.cells.values()].map(c => edgePath(c.q, c.r, (a, b) => !inBoard(a, b))).join('')
      : '';
  layer(
    'hexlayer',
    hexes +
      zonesSvg() +
      (rim
        ? `<g pointer-events="none" fill="none" stroke-linecap="round"><path d="${rim}" stroke="#3b2a1c" stroke-width="11"/><path d="${rim}" stroke="#a98a63" stroke-width="6" stroke-dasharray="14 3"/></g>`
        : '') +
      reachBorderSvg(ctx.reach)
  );
  const units = S.units.filter(u => u.hp > 0).sort((a, b) => a.r - b.r || a.q - b.q);
  units.forEach(trackMove);
  if (units.some(u => !document.getElementById(tokenId(u)))) throw new Error('a unit has no drawing');
  const rocks = [...S.map.cells.values()]
    .filter(c => c.wall === 'roccia')
    .map(({ q, r, rock, prop = '' }) => {
      const c = hexCenter(q, r);
      return {
        r,
        svg: TREES[prop]
          ? `<g pointer-events="none"><ellipse cx="${c.x}" cy="${c.y + 12}" rx="24" ry="9" opacity=".25"/>${propSvg([prop, c.x, c.y + 18, TREES[prop]])}</g>`
          : `<g pointer-events="none"><ellipse cx="${c.x}" cy="${c.y + 12}" rx="32" ry="11" opacity=".25"/>${propSvg(['rock' + rock, c.x - 5, c.y + 18, 1])}${propSvg(['stone1', c.x + 22, c.y + 22, 0.7])}</g>`
      };
    });
  layer(
    'artlayer',
    [...units.map(u => ({ r: u.r, svg: unitArtSvg(u) })), ...rocks]
      .sort((a, b) => a.r - b.r)
      .map(x => x.svg)
      .join('')
  );
  layer('barlayer', units.map(unitUiSvg).join(''));
  layer('fxlayer', S.fx.map(f => fxSvg(f, t)).join(''));
  layer(
    'floatlayer',
    trails
      .map(({ from: a, to: b, t0 }) => {
        const d = `M${a.x.toFixed(1)} ${a.y.toFixed(1)} L${b.x.toFixed(1)} ${b.y.toFixed(1)}`;
        return `<g class="scia" fill="none" style="animation-delay:${((t0 - t) / 1000).toFixed(2)}s"><path d="${d}" stroke="#2a2118" stroke-width="13" stroke-linecap="round"/><path d="${d}" stroke="#ffd23e" stroke-width="7" marker-end="url(#punta)"/></g>`;
      })
      .join('') +
      floats
        .map(
          f =>
            `<g class="floater" transform="translate(${f.x.toFixed(1)} ${(f.y - 36).toFixed(1)})"><text text-anchor="middle" font-size="30" font-weight="700" fill="${f.kind === 'heal' ? '#b6ffc5' : '#ff8f7a'}" stroke="#160f08" stroke-width="5" paint-order="stroke" style="animation-delay:${((f.t0 - t) / 1000).toFixed(2)}s">${f.text}</text></g>`
        )
        .join('')
  );
  svg.classList.toggle('can-move', mine());
  playAnims();
}

/* ---------- Anteprima: dove finisce chi viene colpito e quanta salute perde ---------- */
const noteSvg = (x: number, y: number, text: string, col: string) =>
  `<text x="${x}" y="${y}" font-size="16" font-weight="700" fill="${col}" stroke="#160f08" stroke-width="3.5" paint-order="stroke">${text}</text>`;
const onUnit = (u: Unit, svg: string) => {
  const c = hexCenter(u.q, u.r);
  return `<g transform="translate(${c.x.toFixed(1)} ${c.y.toFixed(1)})">${svg}</g>`;
};
const noteOn = (u: Unit, text: string, col: string) => onUnit(u, noteSvg(29, 30, text, col));
/** Health each unit is about to lose, by id: drawn on its bar and written on its card. */
type Losses = Map<Unit, number>;
let losses: Losses = new Map();
const lose = (list: Losses, u: Unit, n: number) => list.set(u, Math.min(u.hp, (list.get(u) || 0) + n));
const lossSvg = (u: Unit, n: number): string => {
  const left = u.hp - n,
    much = noteSvg(u.tower ? 21 : 29, 30, `−${n}`, '#ffd9cf');
  return onUnit(
    u,
    u.tower
      ? `<circle class="change" cy="24" r="17"/>${label(left > 0 ? u.hp : SKULL)}${much}`
      : barSvg(u, u.hp, left, left > 0 ? u.hp : SKULL) + much
  );
};
function hitSvg(att: Unit, def: Unit, o: Outcome, list: Losses): string {
  const d = hexCenter(def.q, def.r),
    bump = (o.rock || o.crash) && !o.land;
  let out = '';
  if (o.land || o.rock || o.crash) {
    let e = o.land ? hexCenter(o.land.q, o.land.r) : d;
    if (bump) {
      const a = hexCenter(att.q, att.r);
      e = { x: d.x + (d.x - a.x) * 0.45, y: d.y + (d.y - a.y) * 0.45 };
    }
    if (o.land && !o.drown && !o.fall)
      out += `<g transform="translate(${e.x.toFixed(1)} ${e.y.toFixed(1)})" opacity=".55">${tokenUse(def)}</g>`;
    out += `<path d="M${d.x.toFixed(1)} ${d.y.toFixed(1)} L${e.x.toFixed(1)} ${e.y.toFixed(1)}" stroke="#2a2118" stroke-width="13" stroke-linecap="round"/><path d="M${d.x.toFixed(1)} ${d.y.toFixed(1)} L${e.x.toFixed(1)} ${e.y.toFixed(1)}" stroke="#ffd23e" stroke-width="7" marker-end="url(#punta)"/>`;
    if (o.crash) lose(list, o.crash, G.URTO);
  }
  for (const e of o.near) lose(list, e, o.blast);
  lose(list, def, o.kill ? def.hp : o.lost);
  if (o.ret) lose(list, att, o.ret);
  return out;
}
/* Puntando un esagono libero: chi potresti colpire da lì, e con che effetto */
function fromThere<T>(act: Unit, step: Step, fn: () => T): T {
  const was = { q: act.q, r: act.r, moved: act.moved };
  Object.assign(act, { q: step.q, r: step.r, moved: act.moved + step.d });
  try {
    return fn();
  } finally {
    Object.assign(act, was);
  }
}
function aim(): Aim {
  // che cosa c'è sotto il puntatore
  const act = activeUnit(),
    none: Aim = {};
  if (!act || !mine() || !ui.hover) return none;
  const foe = unitAt(...ui.hover);
  if (foe && targetsOf(act).includes(foe)) return { act, foe, o: outcome(act, foe) };
  const step = reachable(act).get(key(...ui.hover));
  return step && step.d ? { act, step } : none;
}
/* Dove cadrebbe la magia scelta, secondo il puntatore */
function dirOf(st: Hex, q: number, r: number): number {
  for (let d = 0; d < 6; d++) {
    const c = lineCells(st.q, st.r, d, 2)[1];
    if (c && c[0] === q && c[1] === r) return d;
  }
  return -1;
}
function spellAim(): SpellTarget | null {
  const act = activeUnit();
  if (!ui.spell || !act || !ui.hover) return null;
  const [q, r] = ui.hover,
    sp: SpellSpec = SPELLS[ui.spell.bg],
    other = unitAt(q, r);
  if (sp.kind === 'zona') return { q, r };
  if (sp.kind === 'amico') return other && other.side === act.side && !other.tower ? { q, r } : null;
  if (sp.kind === 'nemico') return other && other.side !== act.side && !other.tower ? { q, r } : null;
  const st = ui.spell.start,
    dir = st ? dirOf(st, q, r) : -1;
  return st && dir >= 0 ? { ...st, dir } : null;
}
function spellPreview(): string {
  const act = activeUnit(),
    tgt = spellAim();
  if (!act || !ui.spell || !tgt) return '';
  const { bg, forza } = ui.spell,
    i = forza - 1,
    cells = spellCells(bg, forza, tgt);
  const inside = (list: Unit[]) => list.filter(u => u.hp > 0 && cells.some(([q, r]) => q === u.q && r === u.r)),
    foes = [...G.alive(sideOf(act.side)), towerOf(sideOf(act.side))],
    mates = [...G.alive(act.side), towerOf(act.side)];
  if (bg === 'rosso') {
    for (const u of inside(foes)) lose(losses, u, SPELLS.rosso.danno[i]);
    return '';
  }
  if (bg === 'nero') {
    lose(losses, unitAt(tgt.q, tgt.r)!, SPELLS.nero.danno[i]);
    return '';
  }
  if (bg === 'argento')
    return inside(mates.filter(u => !u.tower))
      .map(u => {
        const n = Math.min(
          u === unitAt(tgt.q, tgt.r) ? SPELLS.argento.cura[i] : SPELLS.argento.vicini[i],
          u.maxHp - u.hp
        );
        return n ? onUnit(u, barSvg(u, u.hp, u.hp + n)) + noteOn(u, `+${n}`, '#b6ffc5') : '';
      })
      .join('');
  if (bg === 'oro')
    return inside(mates)
      .map(u => noteOn(u, T.battle.shelter, '#ffe08a'))
      .join('');
  if (bg === 'azzurro')
    return inside(foes.filter(u => !u.tower && !CREATURES[u.cre].fermo))
      .map(u => noteOn(u, '→ ' + SPELLS.azzurro.spinta[i], '#bfe0ff'))
      .join('');
  if (bg === 'verde')
    return inside(foes.filter(u => !u.tower)).length || cells.length
      ? cells
          .map(([q, r]) => {
            const c = hexCenter(q, r);
            return `<g transform="translate(${c.x.toFixed(1)} ${(c.y - 8).toFixed(1)})"><use href="#sc-abete" transform="scale(1.4)" opacity=".7"/></g>`;
          })
          .join('')
      : '';
  return '';
}
function renderPreview() {
  const a = ui.show || aim();
  let html = '';
  losses = new Map();
  if (a.act && a.foe && a.o) html = hitSvg(a.act, a.foe, a.o, losses);
  else if (a.act && a.step) {
    const { act, step } = a;
    html = fromThere(act, step, () =>
      targetsOf(act)
        .map(e => {
          // ogni bersaglio è una scelta a sé: di chi compare in più scelte si mostra la perdita più grande
          const one: Losses = new Map(),
            svg = hitSvg(act, e, { ...outcome(act, e), ret: 0 }, one);
          for (const [u, n] of one) losses.set(u, Math.max(n, losses.get(u) || 0));
          return svg;
        })
        .join('')
    );
    const n = G.quake(act);
    if (n && step.d) for (const e of G.stompTargets(act, step.q, step.r).filter(e => !G.warded(e))) lose(losses, e, n);
  }
  if (ui.spell) {
    losses = new Map();
    html = spellPreview();
  }
  html += [...losses]
    .filter(([, n]) => n > 0)
    .map(([u, n]) => lossSvg(u, n))
    .join('');
  $('board').querySelector('.prevlayer')!.innerHTML = html ? `<g pointer-events="none" fill="none">${html}</g>` : '';
}
/* Il suggerimento si vede quando dice qualcosa che la plancia non mostra; gli altri restano per chi usa un lettore di schermo */
function hintMatters(): boolean {
  if (ui.spell || ui.note || ui.confirm) return true;
  if (mine() && siteNote()) return true; // tempio o torre di guardia: che cosa danno
  const { o } = ui.show || aim();
  if (!o && !(mine() && activeUnit())) return false; // di chi è il turno lo dicono già i cerchi e lo stemma acceso
  if (duo || S.round === 1) return true;
  if (o) return !!(o.fall || o.drown || o.rock || o.crash || o.near.length || o.stun || o.mute || o.heal);
  const act = activeUnit();
  if (!act || !mine()) return false;
  const { step } = aim(),
    at = step || act,
    open = (list: Unit[]) => list.some(e => !G.warded(e));
  if (G.quake(act) && (step?.d || !act.stomped) && open(G.stompTargets(act, at.q, at.r))) return true;
  if (step || targetsOf(act).length) return false;
  return open(G.roarTargets(act)) || ![...reachable(act).values()].some(x => x.d); // ruggito, o nessuna mossa
}
/** The name of the unit, when there is only one. */
const only = (list: Unit[]) => (list.length === 1 ? nameOf(list[0]) : '');
function hintText(): string {
  if (S.over) return '';
  const act = activeUnit(),
    a = ui.show || aim();
  if (ui.spell) {
    const { bg, forza, start: st } = ui.spell,
      sp: SpellSpec = SPELLS[bg];
    const ask = T.battle.ask[sp.kind === 'linea' ? (st ? 'waveDirection' : 'waveStart') : sp.kind];
    return fill(T.battle.aiming, {
      spell: T.spells[bg].name,
      strength: forza,
      ask
    });
  }
  const note = ui.note && magie(seat()).find(x => x.bg === ui.note);
  if (note) return `<b>${T.spells[note.bg].name}</b>: ${spellWhy()}`;
  if (!duo && S.turn === 'B' && !a.foe) return T.battle.enemyTurn;
  if (a.act && a.foe && a.o) {
    const { o, foe } = a,
      bits = [
        o.fall
          ? T.battle.fallsOff
          : o.drown
            ? T.battle.sinks[o.lava ? 'lava' : 'water']
            : o.kill
              ? T.battle.kills[foe.tower ? 'tower' : 'unit']
              : fill(T.battle.loses, { amount: o.lost })
      ];
    if (o.rock || o.crash)
      bits.push(
        fill(T.battle.hits, {
          into: o.edge
            ? T.battle.wall
            : o.rock
              ? T.battle.rock
              : o.crash!.side === a.act.side && !ui.show
                ? fill(T.battle.friend, { unit: nameOf(o.crash!) })
                : nameOf(o.crash!)
        })
      );
    else if (o.land && !o.drown && !o.fall) bits.push(T.battle.pushed);
    if (o.near.length) bits.push(plural(T.battle.blast, o.near.length, { damage: o.blast, who: only(o.near) }));
    if (o.stun) bits.push(T.battle.petrifies);
    if (o.mute) bits.push(T.battle.silences);
    if (o.ret) bits.push(fill(T.battle.answers, { damage: o.ret }));
    if (o.heal) bits.push(fill(T.battle.recovers, { amount: o.heal }));
    return `${ui.show ? `${fill(T.battle.attacker, { unit: nameOf(a.act) })} ` : ''}${nameOf(foe)}: ${bits.join(', ')}${ui.confirm ? T.battle.tapAgain : ''}`;
  }
  if (!act) return siteNote().slice(3) || T.battle.chooseUnit;
  if (a.step) {
    const n = fromThere(act, a.step, () => targetsOf(act).length),
      tr = G.quake(act),
      shakes = tr && a.step.d ? G.stompTargets(act, a.step.q, a.step.r).filter(e => !G.warded(e)) : [];
    const quake = shakes.length ? `. ${plural(T.battle.quake, shakes.length, { damage: tr, who: only(shakes) })}` : '';
    return `${fill(T.battle.steps, { n: a.step.d })}${n ? plural(T.battle.fromThere, n) : ''}${quake}${siteNote()}`;
  }
  const shaken = G.quake(act) && !act.stomped ? G.stompTargets(act, act.q, act.r).filter(e => !G.warded(e)) : [];
  if (shaken.length) return plural(T.battle.endQuake, shaken.length, { damage: G.quake(act), who: only(shaken) });
  const cowed = G.roarTargets(act).filter(e => !G.warded(e));
  if (cowed.length && !targetsOf(act).length) return plural(T.battle.endRoar, cowed.length, { who: only(cowed) });
  const n = targetsOf(act).length,
    go = [...reachable(act).values()].some(x => x.d);
  return (
    (n
      ? go
        ? T.battle.attackOrMove
        : T.battle.attack
      : go
        ? fill(T.battle.move, { unit: nameOf(act) })
        : T.battle.noMove) + (act.moved && !act.attacked ? T.battle.canUndo : '')
  );
}
function renderHint() {
  if (!ui.confirm) lookAway(); // colpo dato o lasciato perdere
  const h = $('hintbar'),
    tip = hintText();
  h.className =
    'hint' +
    (hintMatters() ? '' : ' quiet') +
    (ui.spell ? ' spellmode' : !S.over && !duo && S.turn === 'B' ? ' ai' : '');
  const who =
    tip && duo ? `<span class="turno t${teamOf(S.turn)}">${fill(T.battle.team, { n: teamOf(S.turn) })}</span>` : '';
  h.innerHTML = `<div>${who}${tip}</div>`;
  h.style.visibility = tip ? '' : 'hidden';
  renderPreview();
  renderCard('A');
  renderCard('B');
  renderInfo();
}
const infoButton = (key: Side | Tincture, name: string) =>
  `<button type="button" class="info" data-info="${key}" aria-expanded="${ui.info === key}" aria-label="${fill(T.battle.detailsOf, { name: esc(name) })}" title="${T.page.details}"><span>i</span></button>`;
/* Il dettaglio aperto. Dove c'è posto sta dentro la scheda; su telefoni e tablet in piedi in un pannello solo per tutti,
   che scivola sopra il suggerimento: la pagina non si sposta. Quale dei due si vede lo decide battle.css */
interface Info {
  title: string;
  lines: string[];
}
const infoHtml = ({ lines }: Info) => lines.map(l => `<p>${l}</p>`).join('');
const details = (key: Side | Tincture, info: Info) =>
  ui.info === key ? `<div class="details">${infoHtml(info)}</div>` : '';
/** What the open *i* explains: a unit, a spell of the side to move, or nothing. */
function openInfo(): Info | null {
  if (ui.info === 'A' || ui.info === 'B') return unitInfo(cardUnit(ui.info).u);
  const spell = magie(seat()).find(m => m.bg === ui.info);
  return spell ? spellInfo(spell) : null;
}
function renderInfo() {
  const panel = $('infoPanel'),
    info = openInfo();
  panel.classList.toggle('open', !!info);
  panel.inert = !info;
  if (!info) return; // chiudendosi tiene il testo, che scivola via con lui
  paint($('infoTitle'), esc(info.title));
  paint($('infoText'), infoHtml(info));
}
function toggleInfo(key: Side | Tincture | null): void {
  ui.info = ui.info === key ? null : key;
  render();
}
/* Le abilità sono scritte «Nome: che cosa fa.», anche due di seguito */
const abilities = (text: string) => text.split(/(?<=\.) (?=[^:.]+:)/).map(l => l.replace(/^([^:.]+):/, '<b>$1</b>:'));
/* Ogni squadra ha la sua scheda: la pedina sotto il puntatore, se no quella che muove o che sta per essere colpita.
   Senza nessuno da mostrare la scheda tiene il posto, nascosta: le magie sotto non si spostano */
function cardUnit(side: Side): { u: Unit; shown: boolean } {
  const of = (u: Unit | null | undefined) => (u?.side === side ? u : null),
    u = of(ui.hover && unitAt(...ui.hover)) || of(activeUnit()) || of(ui.show?.foe);
  return { u: u || G.alive(side)[0] || towerOf(side), shown: !!u };
}
function unitInfo(u: Unit): Info {
  const mod = G.tintFor(u.tid);
  const state = isStone(u)
    ? T.battle.stone.title
    : u.reload || u.idle === 'ricarica'
      ? T.battle.reload.title
      : !u.tower && !u.done && !G.canAct(u)
        ? T.battle.trapped.title
        : u.rooted && !u.done
          ? T.battle.rooted
          : '';
  return {
    title: nameOf(u),
    lines: [
      state && `<b>${state}.</b>`,
      fill(T.battle.maxHealth, { n: u.maxHp }),
      ...abilities(T.creatures[u.cre].ability),
      CREATURES[u.cre].fly ? T.battle.flies : '',
      mod ? fill(T.battle.colour, { text: mod.text }) : ''
    ].filter(Boolean)
  };
}
function renderCard(side: Side) {
  const el = $('card' + side),
    { u, shown } = cardUnit(side);
  el.style.visibility = shown ? '' : 'hidden';
  const C = CREATURES[u.cre],
    lost = losses.get(u),
    stat = (i: IconName, label: string, v: string | number) =>
      `<span title="${label}"><i class="i-${i}">${icon(i, label)}</i>${v}</span>`;
  paint(
    el,
    `<span class="pic${backdrop(u)}">${portrait(u)}</span><h2>${nameOf(u)}${u.recruit ? T.battle.recruit : ''}</h2>${infoButton(side, nameOf(u))}<div class="stats">${stat('salute', T.battle.stats.health, `${u.hp}${lost ? `<em>→${u.hp - lost}</em>` : ''}`)}${stat('attacco', T.battle.stats.damage, u.danno + (C.range ? 0 : u.lama))}${u.tower ? '' : stat('velocita', T.battle.stats.steps, u.vel)}${C.range ? stat('tiro', T.battle.stats.range, C.range) : ''}</div>${details(side, unitInfo(u))}`
  );
}
/* ---------- Magie della squadra di turno ---------- */
const SPELL_ICON: Record<Tincture, string> = {
  oro: 'scudo-cupola',
  argento: 'cura-cuore',
  rosso: 'fuoco-colonna',
  azzurro: 'onda-cresta',
  nero: 'ombra-vortice',
  verde: 'radice-viticcio'
};
/* Le forze tra cui scegliere, per chi ne ha più di una: quelle che il mana non paga sono spente */
function strengthPicker({ bg, forza: max }: KnownSpell): string {
  if (max < 2) return '';
  const button = (n: number) =>
    `<button type="button" class="chunk" data-forza="${n}" data-of="${bg}" aria-pressed="${ui.spell?.bg === bg && ui.spell.forza === n}"${n > S.mana[seat()] ? ' disabled' : ''}>${n}</button>`;
  return `<span class="forze" role="group" aria-label="${fill(T.battle.strengthOf, { spell: T.spells[bg].name })}">${T.battle.strength}${Array.from({ length: max }, (_, i) => button(i + 1)).join('')}</span>`;
}
/* Perché questa magia ora non si può lanciare ('' se si può) */
function spellWhy(): string {
  const side = seat(),
    mana = S.mana[side],
    act = activeUnit()?.side === side ? activeUnit() : null;
  const W = T.battle.why;
  return S.over ? W.over : !mine() ? W.wait : mana < 1 ? W.noMana : !act ? W.noUnit : act.attacked ? W.acted : '';
}
/* La forza scelta, se la magia è in mano; se no la più alta che il mana paga */
const strengthOf = (m: KnownSpell) =>
  ui.spell?.bg === m.bg ? ui.spell.forza : G.bestStrength(seat(), m.bg) || m.forza;
const spellInfo = (m: KnownSpell): Info => ({
  title: T.spells[m.bg].name,
  lines: [spellText(m.bg, strengthOf(m)) + '.']
});
function spellButton(m: KnownSpell): string {
  const armed = ui.spell?.bg === m.bg,
    forza = strengthOf(m),
    why = spellWhy();
  const ready = armed || !why,
    dark = m.bg === 'argento' || m.bg === 'oro';
  return `<div class="card spell-card${armed ? ' armed' : ''}"><button type="button" class="spell${armed ? ' armed' : ''}${ready ? ' ready' : ''}" data-spell="${m.bg}" aria-pressed="${armed}" aria-disabled="${!ready}">
    <svg class="crest" viewBox="30 12 240 342" aria-hidden="true"><path d="${SHIELD_PATH}" fill="${LOOKS[m.bg].hex}" stroke="#8d6414" stroke-width="16" stroke-linejoin="round"/><image href="${vfxUrl(SPELL_ICON[m.bg])}" x="50" y="50" width="200" height="200"${dark ? ' style="filter:brightness(0) opacity(.6)"' : ''}/></svg>
    <span class="cost" aria-label="${fill(T.battle.manaCost, { n: forza })}">${forza}</span><span class="spell-txt">${T.spells[m.bg].name}</span></button>${infoButton(m.bg, T.spells[m.bg].name)}${strengthPicker(m)}${details(m.bg, spellInfo(m))}</div>`;
}
/* Ridisegnando le magie, o spostandole nell'altra colonna, il browser toglie il fuoco al pulsante: chi gioca da tastiera
   lo ritrova sullo stesso, o sulla prima magia se l'altra squadra non ha quella */
function keepSpellFocus(): () => void {
  const box = $('spells'),
    el = document.activeElement;
  if (!(el instanceof HTMLElement) || !box.contains(el)) return () => {};
  const { spell, info, forza, of } = el.dataset,
    same = spell
      ? `[data-spell="${spell}"]`
      : info
        ? `[data-info="${info}"]`
        : `[data-forza="${forza}"][data-of="${of}"]:enabled`;
  return () => {
    if (el.isConnected && document.activeElement === el) return;
    (box.querySelector<HTMLElement>(same) ?? box.querySelector<HTMLElement>('[data-spell]'))?.focus({
      preventScroll: true
    });
  };
}
function renderSpells() {
  const side = seat(),
    box = $('spells'),
    mana = S.mana[side];
  paint(
    box,
    `<div class="manabar" title="${fill(T.battle.manaHelp, { max: MANA_MAX })}">${T.battle.mana}${pips(mana)}</div><div class="spell-row">${magie(side).map(spellButton).join('')}</div>`
  );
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
function spellClick(q: number, r: number): void {
  const act = activeUnit(),
    other = unitAt(q, r);
  if (!act || !ui.spell) return;
  const { bg, forza } = ui.spell,
    sp: SpellSpec = SPELLS[bg];
  let tgt: SpellTarget | null;
  if (sp.kind === 'zona') tgt = { q, r };
  else if (sp.kind === 'amico') tgt = other && other.side === act.side && !other.tower ? { q, r } : null;
  else if (sp.kind === 'nemico') tgt = other && other.side !== act.side && !other.tower ? { q, r } : null;
  else {
    const st = ui.spell.start,
      dir = st ? dirOf(st, q, r) : -1;
    if (!st || dir < 0) {
      ui.spell.start = { q, r };
      return render();
    }
    tgt = { ...st, dir };
  }
  if (!tgt) return;
  ui.spell = null;
  G.cast(act, bg, tgt, forza);
  render();
  if (!S.over) endMove(act);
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
  renderHint();
  renderLog();
  $<HTMLButtonElement>('btnWait').disabled = !mine() || !activeUnit();
}

/* Colpo vero: se il nemico si sposta, la freccia resta un momento sulla plancia */
function hit(act: Unit, def: Unit): void {
  const from = hexCenter(def.q, def.r),
    o = G.attack(act, def);
  ui.show = null;
  if (!o.land) return;
  const t: Trail = { from, to: hexCenter(o.land.q, o.land.r), t0: now() };
  trails.push(t);
  setTimeout(() => {
    trails = trails.filter(x => x !== t);
  }, 1700);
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
function boardClick(q: number, r: number, touch = false): void {
  if (!mine() || cameraBusy()) return;
  const asked = ui.confirm;
  ui.note = ui.confirm = null;
  if (ui.spell) return spellClick(q, r);
  const act = activeUnit(),
    tgt = unitAt(q, r);
  if (tgt && tgt.side === S.turn) return pick(tgt);
  if (!act) return;
  if (tgt) {
    if (!targetsOf(act).includes(tgt)) return renderHint();
    // col dito non si passa sopra: il primo tocco fa vedere che cosa succede, il secondo colpisce
    if (touch && asked !== key(q, r)) {
      ui.confirm = key(q, r);
      ui.hover = [q, r];
      const { land } = outcome(act, tgt);
      lookAt(
        hexCenter(q, r),
        [act, land].flatMap(at => (at ? [hexCenter(at.q, at.r)] : []))
      );
      return renderHint();
    }
    lookAway(600);
    return strike(act, tgt);
  }
  const step = reachable(act).get(key(q, r));
  if (step && step.d) {
    G.move(act, q, r, step.d);
    if (S.over) return render();
    if (!G.canAct(act)) return endMove(act); // senza altre azioni la mossa si chiude subito
    render();
  } else renderHint();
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
  const game = S,
    p = G.plan('B'),
    later = (f: () => void, ms: number) => {
      aiTimer = window.setTimeout(() => {
        if (S === game && !S.over) f();
      }, ms);
    };
  if (!p) return;
  G.select(p.u);
  render();
  later(() => {
    if (p.spell) {
      G.cast(p.u, p.spell.bg, p.spell.tgt, p.spell.forza);
      render();
      return later(() => endMove(p.u), 500);
    }
    if (p.dest.d) {
      G.move(p.u, p.dest.q, p.dest.r, p.dest.d);
      render();
      if (S.over) return;
    }
    const target = p.target && p.target.hp > 0 ? p.target : p.target && targetsOf(p.u)[0];
    if (!target) return later(() => endMove(p.u), 150);
    ui.show = { act: p.u, foe: target, o: outcome(p.u, target) };
    renderHint(); // fa vedere chi colpisce e dove lo manda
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
  }, 200);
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
      else renderHint();
    }
  });
  board.addEventListener('mouseleave', () => {
    if (ui.hover) {
      ui.hover = null;
      if (ui.spell) render();
      else renderHint();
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
  duo = !!guest;
  if (duo && applyShield(guest, 'B')) store(SHIELD_2_KEY, 'B');
  else duo = false;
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
