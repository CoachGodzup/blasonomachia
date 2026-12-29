/* La stanza della sfida online: scudo, ingresso, mosse, orologio, resa, riconnessione. I fili sono
   in memoria: la stanza non sa in che mondo gira. Una stanza per processo: il motore tiene una partita. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as G from '../../src/core/rules.ts';
import { fromWire, toWire } from '../../src/shared/online.ts';
import { Room, companyFromShield } from '../../server/room.ts';

const SHIELD = {
  forma: 'bipartito',
  nome: 'Test',
  campi: [
    { cre: 'leone', animale: 'oro', nat: false, sfondo: 'rosso' },
    { cre: 'grifone', animale: 'rosso', nat: false, sfondo: 'oro' }
  ]
};
const DAY = 24 * 60 * 60 * 1000;

/* I fili in memoria: la casella di ogni giocatore, il salvataggio, la sveglia e l'addio. */
const memory = () => {
  const boxes = new Map(),
    sent = [];
  let saved = 0,
    alarm = 0,
    dropped = 0;
  const wires = {
    send: (token, msg) => {
      sent.push([token, msg]);
      if (!boxes.has(token)) boxes.set(token, []);
      boxes.get(token).push(msg);
    },
    save: () => (saved += 1),
    wake: when => (alarm = when),
    drop: () => (dropped += 1)
  };
  return {
    wires,
    box: token => boxes.get(token) ?? [],
    sent: () => sent,
    saved: () => saved,
    alarm: () => alarm,
    dropped: () => dropped
  };
};

/* Una stanza pronta a giocare, con i due giocatori collegati. */
const match = (code, opts) => {
  const mem = memory();
  const room = Room.create(mem.wires, code, 'ga', SHIELD, opts);
  room.join('gb', SHIELD);
  room.attach('ga');
  room.attach('gb');
  return { mem, room };
};

/* Chi ha il turno, e il suo gettone. */
const turnOf = () => {
  const side = G.S.turn;
  return { side, token: side === 'A' ? 'ga' : 'gb', other: side === 'A' ? 'gb' : 'ga' };
};

test('uno scudo dai link diventa una casata, uno scudo rotato no', () => {
  const c = companyFromShield(SHIELD, 'A');
  assert.equal(c.name, 'Casa Test');
  assert.equal(c.fields.length, 2);
  assert.equal(c.fields[0].cre, 'leone');
  const broken = { ...SHIELD, campi: [{ cre: 'leone', animale: 'rosso', nat: false, sfondo: 'rosso' }] };
  assert.equal(companyFromShield(broken, 'A'), null);
  assert.equal(companyFromShield(null, 'A'), null);
});

test('una sfida: si crea, si accetta, e i due vedono la stessa partita', () => {
  const mem = memory();
  const room = Room.create(mem.wires, 'provino', 'gettoneA', SHIELD);
  assert.equal(room.phase, 'waiting');
  assert.equal(room.join('gettoneB', SHIELD), null);
  assert.equal(room.phase, 'playing');
  const a = room.attach('gettoneA'),
    b = room.attach('gettoneB');
  assert.equal(a.t, 'sync');
  assert.equal(b.t, 'sync');
  assert.equal(a.you, 'A');
  assert.equal(b.you, 'B');
  assert.equal(a.code, 'provino');
  assert.equal(a.engine, G.ENGINE_VERSION);
  assert.equal(a.stato.round, 1);
  assert.equal(a.stato.units.length, 18); /* otto pedine per casata bipartita, più le due torri */
  assert.equal(a.clock.turn, G.S.turn);
  assert.equal(
    mem.box('gettoneA').filter(m => m.t === 'sync').length,
    1
  ); /* quando l'altro entra; quella del collegamento la ritorna attach, e la porta il socket */
});

test('una mossa valida passa di mano, e arriva a entrambi', () => {
  const { mem, room } = match('mossa');
  const { side, token, other } = turnOf();
  const u = G.ready(side)[0],
    step = [...G.reachable(u).values()].find(s => s.d > 0);
  const before = G.S.turn;
  room.message(token, {
    t: 'act',
    steps: [
      { k: 'sel', id: u.id },
      { k: 'mov', id: u.id, q: step.q, r: step.r },
      { k: 'end', id: u.id }
    ]
  });
  assert.deepEqual(
    mem
      .box(other)
      .map(m => m.t)
      .slice(-2),
    ['act', 'clock']
  );
  assert.equal(mem.box(other).at(-1).clock.turn, G.S.turn);
  assert.notEqual(G.S.turn, before);
  assert.ok(mem.alarm() > Date.now()); /* la sveglia dell'orologio è rimandata */
});

test('una mossa che le regole non permettono non tocca la partita', () => {
  const { mem, room } = match('rubata');
  const { side, token } = turnOf();
  const u = G.ready(side)[0];
  const before = toWire(G.S);
  room.message(token, {
    t: 'act',
    steps: [
      { k: 'sel', id: u.id },
      { k: 'mov', id: u.id, q: -9, r: -9 },
      { k: 'end', id: u.id }
    ]
  });
  assert.deepEqual(toWire(G.S), before);
  assert.equal(mem.box(token).at(-1).t, 'sync'); /* il server rimanda la partita vera a chi ha sbagliato */
});

test('fuori turno non si gioca', () => {
  const { mem, room } = match('impaziente');
  const idle = G.S.turn === 'A' ? 'gb' : 'ga'; /* chi non ha il turno prova lo stesso */
  const u = G.ready(G.S.turn === 'A' ? 'B' : 'A')[0];
  room.message(idle, {
    t: 'act',
    steps: [
      { k: 'sel', id: u.id },
      { k: 'end', id: u.id }
    ]
  });
  const last = mem.box(idle).at(-1);
  assert.equal(last.t, 'error');
  assert.match(last.msg, /turno/);
});

test('chi molla perde, e l\u2019altro lo sa', () => {
  const { mem, room } = match('resa');
  room.message('ga', { t: 'resign' });
  for (const token of ['ga', 'gb']) {
    const end = mem.box(token).at(-1);
    assert.equal(end.t, 'end');
    assert.equal(end.winner, 'B');
    assert.equal(end.reason, 'resa');
  }
  assert.equal(room.phase, 'over');
});

test('il tempo finito perde la partita', () => {
  const { mem, room } = match('tempo', { bank: 3000, inc: 0 });
  const turn = G.S.turn;
  room.tick(Date.now() + 60_000);
  const end = mem.box('ga').at(-1);
  assert.equal(end.t, 'end');
  assert.equal(end.reason, 'tempo');
  assert.equal(end.winner, turn === 'A' ? 'B' : 'A');
  assert.equal(room.phase, 'over');
});

test('chi si stacca lo dicono all\u2019avversario, e al ritorno rivede tutto', () => {
  const { mem, room } = match('ritorno');
  room.detach('ga');
  assert.equal(mem.box('gb').at(-1).t, 'away');
  const back = room.attach('ga');
  assert.equal(back.t, 'sync');
  assert.equal(mem.box('gb').at(-1).t, 'back');
});

test('lo stato viaggia: la mappa resta una mappa', () => {
  match('viaggio');
  const w = toWire(G.S);
  assert.ok(Array.isArray(w.map.cells));
  const back = fromWire(w);
  assert.ok(back.map.cells instanceof Map);
  assert.equal(back.map.cells.size, w.map.cells.length);
  assert.deepEqual([...back.map.cells.entries()], w.map.cells);
  assert.equal(back.units.length, G.S.units.length);
});

/* Quattro sfondi diversi: ogni magia costa 1, e al primo round il mana basta per il Rogo. */
const QUAD = {
  forma: 'quadripartito',
  nome: 'Inciampo',
  campi: [
    { cre: 'leone', animale: null, nat: true, sfondo: 'rosso' },
    { cre: 'grifone', animale: null, nat: true, sfondo: 'oro' },
    { cre: 'cavallo', animale: null, nat: true, sfondo: 'azzurro' },
    { cre: 'cinghiale', animale: null, nat: true, sfondo: 'argento' }
  ]
};

test('una mossa che fa inciampare il motore non tocca la partita', () => {
  const mem = memory();
  const room = Room.create(mem.wires, 'inciampo', 'ga', QUAD);
  room.join('gb', QUAD);
  room.attach('ga');
  const { side, token } = turnOf();
  const u = G.ready(side)[0],
    before = toWire(G.S);
  /* bersaglio di magia rotto: il motore inciampa prima di toccare qualcosa, e la partita torna com'era */
  room.message(token, {
    t: 'act',
    steps: [
      { k: 'sel', id: u.id },
      { k: 'mag', id: u.id, bg: 'rosso', tgt: null },
      { k: 'end', id: u.id }
    ]
  });
  assert.deepEqual(toWire(G.S), before);
  assert.equal(mem.box(token).at(-1).t, 'sync');
});

test('la sfida scaduta avvisa chi l\u2019ha aperta e se ne va', () => {
  const mem = memory();
  const room = Room.create(mem.wires, 'scaduta', 'ga', SHIELD);
  room.tick(Date.now() + 2 * DAY);
  const end = mem.box('ga').at(-1);
  assert.equal(end.t, 'end');
  assert.equal(end.reason, 'scaduta');
  assert.equal(room.phase, 'over');
  assert.equal(mem.dropped(), 1);
});

test('la partita finita cade dopo una settimana', () => {
  const { mem, room } = match('sett', { bank: 3000, inc: 0 });
  room.tick(Date.now() + 60_000);
  assert.equal(room.phase, 'over');
  assert.equal(mem.dropped(), 0); /* finita da poco: resta, per chi torna a vederla */
  room.tick(Date.now() + 8 * DAY);
  assert.equal(mem.dropped(), 1);
});

test('la partita finita prepara la sveglia che dopo una settimana la porta via', () => {
  const { mem, room } = match('sveglia', { bank: 3000, inc: 0 });
  room.message('ga', { t: 'resign' });
  assert.equal(room.phase, 'over');
  /* senza questa sveglia l'oggetto non si risveglia più, e la settimana non arriva mai */
  assert.equal(mem.alarm(), room.born + 7 * DAY);
  room.tick(mem.alarm() + 1);
  assert.equal(mem.dropped(), 1);
});
