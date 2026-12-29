/* Una sfida completa contro il server locale: due finti giocatori, una partita vera.
   Il server deve essere acceso: `npm run serve` in un altro terminale, poi `node tools/online.mjs`.
   L'indirizzo si cambia con ONLINE=https://… node tools/online.mjs */
import * as G from '../src/core/rules.ts';
import { fromWire } from '../src/shared/online.ts';

const BASE = process.env.ONLINE ?? 'http://localhost:8787';

const SHIELD = {
  forma: 'bipartito',
  nome: 'Prova Online',
  campi: [
    { cre: 'leone', animale: 'oro', nat: false, sfondo: 'rosso' },
    { cre: 'grifone', animale: 'rosso', nat: false, sfondo: 'oro' }
  ]
};

const post = async (path, body) => {
  const r = await fetch(BASE + path, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body)
  });
  if (!r.ok) throw new Error(path + ' → ' + r.status);
  return r.json();
};

/* Una WebSocket con la coda dei messaggi: si aspetta un tipo alla volta. */
const open = (code, token) =>
  new Promise((ok, ko) => {
    const ws = new WebSocket(`ws${BASE.slice(4)}/ws?sfida=${code}&token=${token}`);
    const q = [];
    ws.onopen = () =>
      ok({
        send: msg => ws.send(JSON.stringify(msg)),
        take: async (type, pred = () => true) => {
          for (;;) {
            const i = q.findIndex(m => m.t === type && pred(m));
            if (i >= 0) return q.splice(i, 1)[0];
            await new Promise(r => setTimeout(r, 5));
          }
        }
      });
    ws.onmessage = e => q.push(JSON.parse(e.data));
    ws.onerror = ko;
  });

const health = await fetch(BASE + '/health').then(r => r.json());
if (!health.ok) throw new Error('il server non è in salute: ' + JSON.stringify(health));
console.log('server in salute, motore', health.engine);

const { code, token: tokenA } = await post('/api/nuova', { stemma: SHIELD });
const { token: tokenB } = await post('/api/sfida/' + code, { stemma: SHIELD });
console.log('sfida:', code);

const A = await open(code, tokenA),
  B = await open(code, tokenB);
const sync = await A.take('sync');
await B.take('sync');

/* Una sola partita simulata: i due client condividono il motore, che è come dire che sono due copie
   deterministiche della stessa partita. Chi ha il turno chiede il piano all'IA e lo manda al server. */
G.COMP.A = sync.case.A;
G.COMP.B = sync.case.B;
G.newGame(sync.stato.seed);
Object.assign(G.S, fromWire(sync.stato));

const stepsOf = side => {
  const p = G.plan(side);
  if (!p) throw new Error('nessun piano per la squadra ' + side);
  const out = [{ k: 'sel', id: p.u.id }];
  if (p.dest.d) out.push({ k: 'mov', id: p.u.id, q: p.dest.q, r: p.dest.r });
  if (p.spell) out.push({ k: 'mag', id: p.u.id, bg: p.spell.bg, tgt: p.spell.tgt });
  if (p.target) out.push({ k: 'atk', id: p.u.id, tgt: p.target.id });
  out.push({ k: 'end', id: p.u.id });
  return out;
};

/* La mossa si gioca qui come il server la gioca là: devono fare la stessa cosa. */
const play = steps => {
  for (const s of steps) {
    const u = G.unitById(s.id);
    if (s.k === 'sel') G.select(u);
    else if (s.k === 'mov') {
      const d = G.reachable(u).get(G.key(s.q, s.r));
      G.move(u, s.q, s.r, d.d);
    } else if (s.k === 'atk') G.attack(u, G.unitById(s.tgt));
    else if (s.k === 'mag') G.cast(u, s.bg, s.tgt);
    else G.endMove(u);
  }
};

let moves = 0;
while (!G.S.over && moves < 600) {
  const side = G.S.turn,
    me = side === 'A' ? A : B,
    foe = side === 'A' ? B : A,
    steps = stepsOf(side);
  me.send({ t: 'act', steps });
  await foe.take('act', m => m.by === side); /* l'eco di propria: si aspetta quella vista dall'altro */
  play(steps);
  moves++;
}
if (!G.S.over) throw new Error('la partita non è finita');

const [endA, endB] = await Promise.all([A.take('end'), B.take('end')]);
const winner = G.S.over === 'win' ? 'A' : G.S.over === 'lose' ? 'B' : null;
if (endA.winner !== winner || endB.winner !== winner) throw new Error("il server e la partita non sono d'accordo");
console.log('mosse:', moves);
console.log(
  'finita:',
  winner === null ? 'pareggio' : 'vince la squadra ' + (winner === 'A' ? 1 : 2),
  '—',
  endA.why,
  '(' + endA.reason + ')'
);
process.exit(0);
