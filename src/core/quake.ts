/* The giant's earthquake. */
import { T, plural } from '../i18n/index.ts';
import { C, S, checkOver, hurt, label, then, warded } from './game.ts';
import { hexDist, inBoard, key, neighbors } from './hex.ts';
import { damageRampart, rampartsNear } from './ramparts.ts';
import { kindleQuake } from './sparks.ts';
import type { MapCell, Unit } from './types.ts';

/** Damage of the earthquake: the giant's own, with its colour and chief. 0 for everyone else. */
export const quake = (u: Unit) => (C(u).terremoto ? u.danno + u.lama : 0);
/* Nemici che il gigante scuote arrivando in (q, r): le reclute al riparo non contano */
export const stompTargets = (u: Unit, q: number, r: number) =>
  C(u).terremoto
    ? S.units.filter(e => e.side !== u.side && e.hp > 0 && !e.novice && hexDist(q, r, e.q, e.r) === 1)
    : [];
export const fellTree = (c: MapCell | undefined) => {
  if (!c?.tree) return false;
  delete c.wall;
  delete c.tree;
  delete c.prop;
  c.rock = 0;
  return true;
};

/* Il terremoto: una volta per mossa, dove il gigante arriva o dove resta */
export function stomp(u: Unit): void {
  const n = u.stomped ? 0 : quake(u);
  if (!n) return;
  const foes = stompTargets(u, u.q, u.r).filter(e => !warded(e));
  const trees = neighbors(u.q, u.r)
    .filter(([a, b]) => inBoard(a, b))
    .map(([a, b]) => S.map.cells.get(key(a, b)))
    .filter(c => c?.tree);
  const walls = rampartsNear(u.q, u.r);
  if (!foes.length && !trees.length && !walls.length) return;
  u.stomped = true;
  if (foes.length) then(u.side, plural(T.log.quake, foes.length, { who: label(foes[0]), damage: n }));
  if (trees.length) {
    for (const c of trees) fellTree(c);
    then(u.side, plural(T.log.uproots, trees.length));
  }
  for (const e of foes) if (e.hp > 0) hurt(e, n, 160);
  for (const c of walls) damageRampart(c, n, u.side, 160);
  kindleQuake(u, foes);
  checkOver();
}
