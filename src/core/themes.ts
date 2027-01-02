/* Maps drawn by hand: always the same obstacles, each with its own trick. Only the top half is drawn: the other one is the same
   turned by 180°, and the middle row reads the same from both ends.
   .  ground            #  obstacle: rock, tree, house or wall
   ~  water or lava     x  crevasse
   =  bridge            /  slanting bridge          g  ford
   *  ice               ^  cracks that turn to lava
   T  temple            V  watchtower */
import { inBoard, key, neighbors, twin } from './hex.ts';
import type { Edge, GameMap, MapCell, Pair, Terrain, ThemeId } from './types.ts';

interface Theme {
  base: Terrain;
  road: Terrain;
  liquid?: Terrain;
  obstacles: string[];
  /** Details of the bare ground: an empty word is a hex without any. */
  details: string[];
  /** Details of the water or lava. */
  waves: string[];
  edge: Edge;
  rows: string[];
}
/** Health of a wall: two blows for most units. */
export const RAMPART_HP = 30;
/** The round that opens with the cracks turning to lava. */
export const ERUPTION = 4;
const WATER = ['onde', 'ninfee', 'onde'];
export const THEMES: Record<ThemeId, Theme> = {
  vallo: {
    base: 'verde',
    road: 'pietra',
    obstacles: ['muro'],
    details: ['sassi', 'ciuffo', '', ''],
    waves: [],
    edge: 'muro',
    rows: ['....#....', '..T#....', '.....#...', '...##...', '.........']
  },
  radura: {
    base: 'verde',
    road: 'terra',
    obstacles: ['abete'],
    details: ['ciuffo', 'fiori', 'ciuffo', '', ''],
    waves: [],
    edge: 'vuoto',
    rows: ['...#..#..', '..T..#..', '...#V#...', '..#..#..', '.........']
  },
  istmo: {
    base: 'verde',
    road: 'terra',
    obstacles: ['rock', 'abete'],
    details: ['canne', 'ciuffo', '', ''],
    waves: WATER,
    edge: 'vuoto',
    rows: ['....#....', '..T..#..', '...~V~...', '...~~...', '.........']
  },
  ruscello: {
    base: 'verde',
    road: 'terra',
    obstacles: ['rock', 'abete'],
    details: ['canne', 'fiori', 'ciuffo', '', ''],
    waves: WATER,
    edge: 'vuoto',
    rows: ['...#.....', '..T..#..', '..~.V....', '..g~....', '....=....']
  },
  vulcano: {
    base: 'nero',
    road: 'pietra',
    liquid: 'lava',
    obstacles: ['rock'],
    details: ['sassi', '', '', ''],
    waves: ['bolle'],
    edge: 'muro',
    rows: ['...#.....', '..T.....', '..#.V~^..', '...^~^..', '...~~~...']
  },
  crepacci: {
    base: 'bianco',
    road: 'pietra',
    obstacles: ['cristallo', 'abete'],
    details: ['sassi', '', '', '', ''],
    waves: [],
    edge: 'vuoto',
    rows: ['.....#...', '..Tx.*..', '...xVx...', '..**.*..', '..*...*..']
  },
  venezia: {
    base: 'pietra',
    road: 'terra',
    obstacles: ['casa'],
    details: [''],
    waves: ['onde'],
    edge: 'vuoto',
    rows: ['....#~~..', '..T.==..', '..~~V~~..', '..~/~#..', '....=....']
  }
};
/** What a sign of the drawing puts on its hex; bare ground adds nothing. */
function cellOf(sign: string, { base, liquid = 'acqua' }: Theme, obstacle: string): Partial<MapCell> {
  switch (sign) {
    case '#':
      return {
        wall: 'roccia',
        prop: obstacle,
        hp: obstacle === 'muro' ? RAMPART_HP : undefined,
        tree: obstacle === 'abete'
      };
    case '~':
      return { wall: 'acqua', tile: liquid };
    case 'x':
      return { wall: 'voragine' };
    case '=':
      return { tile: 'acqua', decor: 'ponte' };
    case '/':
      return { tile: 'acqua', decor: 'ponteObliquo' };
    case 'g':
      return { tile: 'acqua', decor: 'guado' };
    case '*':
      return { ice: true };
    case '^':
      return { melts: true, decor: 'crepe' };
    case 'T':
      return { site: 'tempio' };
    case 'V':
      return { site: 'vedetta' };
    default:
      return { tile: base };
  }
}
/** The shortest walk between the two towers. */
function shortestRoad(cells: Map<string, MapCell>): MapCell[] {
  const from = new Map([['0,4', '']]),
    queue: Pair[] = [[0, 4]];
  for (const [q, r] of queue)
    for (const [a, b] of neighbors(q, r)) {
      const k = key(a, b);
      if (!inBoard(a, b) || cells.get(k)!.wall || from.has(k)) continue;
      from.set(k, key(q, r));
      queue.push([a, b]);
    }
  const road: MapCell[] = [];
  for (let k = '8,4'; k; k = from.get(k)!) road.push(cells.get(k)!);
  return road;
}
/** The map of a theme. Chance only picks the details, and which of its obstacles stands where: the same on both halves. */
export function themedMap(type: ThemeId, name: string, rnd: () => number): GameMap {
  const theme = THEMES[type],
    of = <E>(list: E[]): E => list[Math.floor(rnd() * list.length)];
  const cells = new Map<string, MapCell>();
  theme.rows.forEach((row, r) =>
    [...row].forEach((sign, q) => {
      const drawn = cellOf(sign, theme, of(theme.obstacles));
      for (const [a, b] of [[q, r], twin(q, r)])
        cells.set(key(a, b), { q: a, r: b, tile: theme.base, wall: null, road: false, ...drawn });
    })
  );
  for (const c of shortestRoad(cells))
    for (const side of [c, cells.get(key(...twin(c.q, c.r)))!]) {
      side.road = true;
      if (!side.decor && !side.ice) side.tile = theme.road;
    }
  for (const c of cells.values()) {
    c.petal = of(['#fff3d6', '#f0c94a', '#d9604c']);
    c.rock = 1 + Math.floor(rnd() * 4);
    const bare = !c.decor && !c.site && !c.ice && !c.road && (!c.wall || c.wall === 'acqua');
    c.x = bare ? (rnd() - 0.5) * 46 : 0;
    c.y = bare ? (rnd() - 0.5) * 26 : 0;
    if (bare) c.decor = of(c.wall ? theme.waves : theme.details);
  }
  return { type, name, edge: theme.edge, cells };
}
