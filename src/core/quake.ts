/* The giant's earthquake. */
import { T, plural } from '../i18n/index.ts';
import { C, S, checkOver, hurt, label, on, settle, shove, then, warded } from './game.ts';
import { hexDist, inBoard, key, lastStep, neighbors } from './hex.ts';
import { blankOutcome, fate } from './outcome.ts';
import { kindle, softened, sparkOf } from './sparks.ts';
import type { MapCell, Outcome, Unit } from './types.ts';

/** What the earthquake does to one of the shaken. */
export interface QuakeBlow {
  foe: Unit;
  o: Outcome;
}
/** When the giant lands, in ms: the earthquake waits for its hop to end. */
const LANDING = 380,
  STANDING = 120;

/** Damage of the earthquake: the giant's own, with its colour and chief. 0 for everyone else. */
export const quake = (u: Unit) => (C(u).terremoto ? u.danno + u.lama : 0);
/* Nemici che il gigante scuote da dov'è: le reclute al riparo e chi è sotto la cupola non contano */
const shakenBy = (u: Unit) =>
  S.units.filter(e => e.side !== u.side && e.hp > 0 && !e.novice && !warded(e) && hexDist(u.q, u.r, e.q, e.r) === 1);
export const fellTree = (c: MapCell | undefined) => {
  if (!c?.tree) return false;
  delete c.wall;
  delete c.tree;
  delete c.prop;
  c.rock = 0;
  return true;
};

function blowOn(giant: Unit, foe: Unit, push: number, extra = 0): QuakeBlow {
  const o = blankOutcome(quake(giant) + extra, false);
  let hp = foe.hp - softened(foe, o.dmg);
  if (hp > 0 && !foe.tower && !C(foe).fermo) {
    Object.assign(o, shove(foe, lastStep(giant, foe), push));
    if (o.rock || o.crash) hp -= o.bump;
  }
  Object.assign(o, fate(o, foe, hp));
  return { foe, o };
}
/** The earthquake from where the giant stands, without doing it: the preview, the computer and the real one all use this.
    It never attacks, so its spark goes to the healthiest of those who survive. */
export function quakeBlows(giant: Unit): QuakeBlow[] {
  if (!quake(giant) || giant.stomped) return [];
  const push = C(giant).spinge || 0,
    { danno = 0, spinta = 0, radica, brucia } = sparkOf(giant),
    blows = shakenBy(giant).map(foe => blowOn(giant, foe, push));
  if (!(danno || spinta || radica || brucia)) return blows;
  const left = ({ foe, o }: QuakeBlow) => foe.hp - o.lost,
    struck = blows
      .filter(({ foe, o }) => !o.kill && !foe.tower && !(spinta && C(foe).fermo))
      .sort((a, b) => left(b) - left(a))[0];
  if (!struck) return blows;
  const { foe, o } = blowOn(giant, struck.foe, push + spinta, danno);
  Object.assign(o, { spark: true, root: !!radica && !o.kill, burn: !!brucia && !o.kill });
  return blows.map(b => (b === struck ? { foe, o } : b));
}
function strikeDown(giant: Unit, { foe, o }: QuakeBlow, wait: number): void {
  hurt(foe, o.dmg, wait);
  settle(foe, o, wait + 110);
  kindle(giant, foe, o);
}
/* Il terremoto: dove il gigante arriva o dove resta. Se colpisce qualcuno chiude la mossa, come un attacco */
export function stomp(u: Unit): void {
  if (!quake(u) || u.stomped) return;
  const blows = quakeBlows(u);
  const trees = neighbors(u.q, u.r)
    .filter(([a, b]) => inBoard(a, b))
    .map(([a, b]) => S.map.cells.get(key(a, b)))
    .filter(c => c?.tree);
  if (!blows.length && !trees.length) return;
  const wait = u.moved ? LANDING : STANDING;
  on.fx(u, 'terremoto', wait);
  u.from = null; // il campo è cambiato: non si torna più indietro
  if (blows.length) then(u.side, plural(T.log.quake, blows.length, { who: label(blows[0].foe), damage: quake(u) }));
  if (trees.length) {
    for (const c of trees) fellTree(c);
    then(u.side, plural(T.log.uproots, trees.length));
  }
  for (const b of blows) strikeDown(u, b, wait);
  u.stomped = blows.length > 0;
  checkOver();
}
