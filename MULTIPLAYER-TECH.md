# Blasonomachia — Multiplayer technology

The architecture that carries [`MULTIPLAYER.md`](MULTIPLAYER.md), and why each choice is what it is. Phase 1 is built: `server/` runs the room on a Durable Object, `src/battle/online.ts` plays it from the page, and `tools/online.mjs` proves it over the wire. The rest is design.

> **Same engine, two places.** The client draws, the server decides: the rules of `src/core/` run once more, on a machine that nobody can edit.

Three facts of the game decide almost everything here: it is **turn-based**, it is **deterministic**, and it has **perfect information**.

## 1. The server owns the game

- The client sends **intentions** ("unit 7 to 3,4, then attack 12"); the server runs the same engine — the rules of `src/core/`, unchanged — and sends the events to both.
- With a rating between strangers, results must be worth something: a client that decides outcomes makes the rating decoration. **Authority is the anti-cheat**, and there is nothing else to trust.
- The mover plays on at once, locally: same engine, same seed, so the two boards cannot disagree except by bug. A state hash after every move guards the bugs.
- **The commit boundary is already in the engine.** `attack`, `cast` and `endMove` end a move; `move` and `undo` come before. Going back before the strike stays on the client, and the server sees only the committed action.
- **Versions.** Every match pins the engine that plays it (`ENGINE_VERSION`); every message carries a protocol version. Changing creatures changes old seeds — [`DESIGN.md`](DESIGN.md) says so — and the same is true of old replays.

## 2. The runtime

One fact drives this choice: **the engine holds one game at a time** — `S` is a module global in `src/core/game.ts`. A server must give every match its own JS realm, or the engine must learn to pass its state around.

**The choice is made: Cloudflare Workers + Durable Objects, on the free plan.** The requirement behind it: free, for a restricted audience, and if the traffic outgrows it the service may come down — that is the signal to re-evaluate, not a reason to pay in advance. The phase 0 spike still verifies the engine on `workerd` before anything is built; the road is in [`MULTIPLAYER.md`](MULTIPLAYER.md), §8.

### Cloudflare Workers + Durable Objects

- **One match = one Durable Object.** Every instance has its own module scope, so "one game per realm", today a limit, becomes exactly the computation model: the engine runs unrefactored.
- **WebSocket hibernation**: idle connections cost nothing — the right shape for a slow game of turns.
- **Storage**: SQLite inside the object keeps the match; D1 holds users, matches, ratings, challenges.
- Nothing to operate, and a point of presence in Milan for the Italian audience.
- The engine is pure TypeScript with no Node APIs: it runs on `workerd` as it is.
- The cost of entry is the model itself: `wrangler`, isolates, alarms.

### The free plan, and what happens when it ends

The limits, as the Cloudflare docs state them in December 2026:

| What | Free plan | What it means here |
|---|---|---|
| Requests | 100,000 a day, Workers and objects one each | One per WebSocket connection; the messages a player sends are billed twenty to one, the ones the server sends are free. A whole match is a few dozen requests. |
| Duration of the objects | 13,000 GB-s a day | Hibernating objects are not billed: the meter runs only while a move is actually computed. |
| Rows written | 100,000 a day, object storage and D1 one each | The move that gets saved — a few rows at a time. |
| Rows read | 5 million a day, both | The state that comes back at every move. |
| Storage | 5 GB in total, both | Years of matches, replays and profiles. |

CPU is never the constraint: one move of the engine costs a fraction of a millisecond — the golden tests replay two hundred whole games in seconds.

What happens when a limit is hit, which is the point of the choice:

- Nothing is ever billed: what passes the limit **fails with an error**, and everything resets at 00:00 UTC.
- If the row limits are passed, the objects cannot even start until the reset.
- A match does not die: its state is in storage, and when the limit resets the players reconnect and go on. The clock has kept counting, which can be unfair — clamping it on resumption is a refinement, not a foundation.

When the free plan is regularly not enough, that is the traffic asking to re-evaluate: the first step is Workers Paid ($5 a month, and nothing moves), the second is the Node server below, which the thin transport adapter keeps cheap.

### Node 22 + Fastify + ws, the road not taken

- The whole toolchain is reused, `node --test` with its built-in WebSocket client included.
- A machine to keep, with restarts and TLS to manage: Fly.io, or a small VPS (Hetzner, a few euro a month) — a monthly cost from day one, which is what we do not want now.
- For the one-game engine, a worker thread per match — or the refactor to explicit state, with the golden tests holding its hand.

### Either way

- The client stays static on GitHub Pages; the online game opens one `wss://` address.
- The room logic lives in pure modules behind three thin adapters: **transport** (the WebSocket), **storage** (the saved state) and **clock** (the alarms). The runtime is a detail, and changing it stays cheap. The in-memory implementations of those adapters are the ones the tests run on — and they are the portability layer: on the day of a migration they are the first backend of the new platform, not a throwaway.
- **One repository, a `server/` folder**: the engine is shared by client and server and cannot drift. CI gains one deploy from `main`, on the paths that touch the server; branches and releases stay as they are.
- **A repository of its own is not worth it yet.** Separate pipelines, secrets and people are what ask for two repositories, and here they are had for less: pipelines split by path in the actions, secrets live in the wrangler and CI settings, and the author is one. The day the server becomes a product of its own — other games, other clients — is the day to split; by then it will be cheap, because the engine is one folder and the adapter is thin: a move, not a rewrite.
- **A server at home, with the address passed around, is not a step.** The page is served over HTTPS and cannot open a clear `ws://` — localhost is the one exception, for the developer; a home address changes; a machine has to stay on; and a match stopped halfway needs its state from somewhere. The free plan is already "up for the length of a match", with a stable address and a valid certificate. The local machine keeps its two honest roles: `wrangler dev` to develop, the memory adapters to test.

## 3. The protocol

- **WebSocket + JSON.** A turn-based game is slow; there is nothing to compress.
- **The engine hooks are the protocol.** `log`, `float`, `fx`, `clash`, `step`, `banner` are already the stream the interface plays; the server re-emits what the engine emits.
- **Perfect information means no state to hide.** The server may send the whole state to both after every move; deltas and event streams are an optimisation, not a requirement.
- Messages carry the protocol and the engine version; an old match is played by the engine version it was pinned to.

## 4. The match

- A state machine over long-lived state: `created → playing → ended`, with a result and a reason: victory, surrender, abandonment, timeout, abort.
- **The clock is the server's.** Timestamps travel in the messages, the client only counts down; a timeout is a loss, after a reconnection grace.
- **Reconnection**: match id in the address (`#sfida=…`, where `#seed=…` lives today), state always resent from the server.
- Surrender is a button; abandonment is a timeout.

## 5. The rooms

One hub service holds the presence (who has a connection, with a heartbeat), the queue and the challenge inbox: one named Durable Object.

- The queue widens its window with the wait, and on a pair the hub creates the match with a seed of its own.
- A challenge walks `open → accepted → played`, or `declined / expired / withdrawn`; the invite code is short but unguessable (about 40 bits) and expires.
- Delivery to a present opponent is immediate; to an absent one, the inbox.

## 6. The data

| Table | What it holds |
|---|---|
| `users` | id, house name, rating, deviation, guest or claimed, created |
| `matches` | id, seed, engine version, both shields, result, reason, rating deltas, replay (seed + moves, JSON), duration |
| `challenges` | id, challenger, target, parameters, state, expiry |
| match aggregates | one row per match: creatures, colours, spells, length, ending |

- **Recent opponents are a view over `matches`**: no new data.
- **The replay is the seed plus the moves**, the format the golden tests already replay.

## 7. The tests

- The room machine, the clock and the rating are pure modules, tested with `node --test` like everything else. The rating gets property tests: the sum of a closed pool never moves.
- **Integration**: two fake WebSocket clients play a whole match against a real room.
- **Smoke**: `tools/online.mjs` plays a whole match over the wire, against `wrangler dev`, and checks that the server and the engine agree on the winner.
- **The golden replays double as network replays**: the same moves, over the wire, end where they end locally.
- Almost all of the server tests run on plain Node; only the adapters know the runtime.

## 8. Security and privacy

- Authority is most of it: a client cannot assert an outcome it did not earn. Every committed move is replayed on the engine of the server — and rolled back, snapshot in hand, if it is not allowed or if it trips the engine; the clock, the alarms and the endings are the server's.
- **Tokens, not links.** The invite code opens the challenge to the first who takes it; playing it takes a hundred-bit token that never travels in the address, so passing the link on after joining gives away nothing. After the join the seat is closed.
- **Addresses never leave the server.** Players are opaque ids; no IP is shown, kept as a reference, or used as one. Nothing personal is asked: a shield is the whole player.
- The clock ends abandoned matches; a challenge nobody takes tells its maker and deletes itself; a finished match is kept for a week, for whoever comes back to see it, and then it goes.
- Every commit passes the security agent (`.opencode/agents/sicurezza.md`) and the secrets sweep (`tools/segreti.mjs`): nothing that looks like a key, a token or a private key gets in, and `.env`/`.dev.vars` never leave the machine. The map of where secrets live is `.env.example`.

What is still open in the beta, on purpose — the first games are between friends, by link:

- **No rate limits.** A stranger who finds the server can burn the daily free quota by making challenges in a loop; there is no rating to farm yet. Per-connection and per-address limits come with the queue of phase 2.
- **CORS is open to every origin**: any page can call the challenge endpoint. It closes on the site's origin at phase 2 — which stops pages, not scripts: the real brake is the limits above.
- **The link is the identity**: a token lost (another browser, another device) cannot be reclaimed, because there is no identity to prove yet. The claimable guests of phase 2 fix that.
