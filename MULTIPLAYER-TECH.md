# Blasonomachia — Multiplayer technology

The architecture that carries [`MULTIPLAYER.md`](MULTIPLAYER.md), and why each choice is what it is. Nothing is built yet.

> **Same engine, two places.** The client draws, the server decides: the rules of `src/core/` run once more, on a machine that nobody can edit.

Three facts of the game decide almost everything here: it is **turn-based**, it is **deterministic**, and it has **perfect information**.

## 1. The server owns the game

- The client sends **intentions** ("unit 7 to 3,4, then attack 12"); the server runs the same engine — the rules of `src/core/`, unchanged — and sends the events to both.
- With a rating between strangers, results must be worth something: a client that decides outcomes makes the rating decoration. **Authority is the anti-cheat**, and there is nothing else to trust.
- The mover plays on at once, locally: same engine, same seed, so the two boards cannot disagree except by bug. A state hash after every move guards the bugs.
- **The commit boundary is already in the engine.** `attack`, `cast` and `endMove` end a move; `move` and `undo` come before. Going back before the strike stays on the client, and the server sees only the committed action.
- **Versions.** Every match pins the engine that plays it (`ENGINE_VERSION`); every message carries a protocol version. Changing creatures changes old seeds — [`DESIGN.md`](DESIGN.md) says so — and the same is true of old replays.

## 2. The runtime

One fact drives this choice: **the engine holds one game at a time** — `S` is a module global in `src/core/game.ts`. A server must give every match its own JS realm, or the engine must learn to pass its state around. Both candidates below do the first.

**The choice is deferred to the phase 0 spike**, when the engine is verified on the runtime; the road is in [`MULTIPLAYER.md`](MULTIPLAYER.md), §8.

### Cloudflare Workers + Durable Objects

- **One match = one Durable Object.** Every instance has its own module scope, so "one game per realm", today a limit, becomes exactly the computation model: the engine runs unrefactored.
- **WebSocket hibernation**: idle connections cost nothing — the right shape for a slow game of turns.
- **Storage**: SQLite inside the object keeps the match; D1 holds users, matches, ratings, challenges.
- Nothing to operate, generous to indie traffic, a point of presence in Milan for the Italian audience.
- The engine is pure TypeScript with no Node APIs: it runs on `workerd` as it is.
- The cost of entry is the model itself: `wrangler`, isolates, alarms.

### Node 22 + Fastify + ws

- The whole toolchain is reused, `node --test` with its built-in WebSocket client included.
- A process to run, restarts and TLS to manage: Fly.io, or a small VPS (Hetzner, a few euro a month).
- For the one-game engine, a worker thread per match — or the refactor to explicit state, with the golden tests holding its hand.

### What would decide it

- The spike: the engine, the golden replays and the room machine running on `workerd` speak for Cloudflare; trouble that costs more than a day of work speaks for Node.
- Taste for operations: Cloudflare is nothing to run and almost nothing to pay at the start; Node is a machine to keep, and everything familiar around it.

### Either way

- The client stays static on GitHub Pages; the online game opens one `wss://` address.
- The room logic lives in pure modules behind a thin transport adapter: the runtime is a detail, and changing it stays cheap.
- **One repository, a `server/` folder**: the engine is shared by client and server and cannot drift. CI gains one deploy from `main`; branches and releases stay as they are.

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

One hub service holds the presence (who has a connection, with a heartbeat), the queue and the challenge inbox. In the Durable Objects model it is one named object; in Node it is one module of the server.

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
- **The golden replays double as network replays**: the same moves, over the wire, end where they end locally.
- Almost all of the server tests run on plain Node; only the transport adapter knows the runtime.

## 8. Security and privacy

- Authority is most of it: a client cannot assert an outcome it did not earn.
- **Addresses never leave the server.** Players are opaque ids; no IP is shown, kept as a reference, or used as one.
- Rate limits per connection, challenges that expire, a clock that ends abandoned matches.
