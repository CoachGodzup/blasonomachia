# Blasonomachia — Multiplayer

Online play: challenges between strangers, a rating, then player profiles and their statistics. The offline game — against the computer, or two on the same screen — stays as it is; nothing in this document changes it. The architecture that carries the online game is in [`MULTIPLAYER-TECH.md`](MULTIPLAYER-TECH.md); the rules it plays are the rules of [`DESIGN.md`](DESIGN.md). The first phase is built and playable, between friends and by link (§8); the rest is on the road.

> **The field belongs to the server.** Online play is the same game — same rules, same shields, same board — where the opponent is elsewhere, the turns arrive as events and the clock is not yours.

The game text is in Italian for now; names of the online game are given in Italian with the English meaning, as in the other documents.

## 1. What is already there

The online game is cheap because the offline one is already shaped for it:

- **The rules are already the engine.** `src/core/` is the game without graphics: the same code runs on the server.
- **Everything comes from a seed.** Map, first player, the rival's shield in the offline game: all from `newGame(seed)`. The golden tests replay 200 games move by move, so a replay is a seed plus a list of moves, and the format is already tested.
- **Perfect information.** No hidden hand, no fog of war: there is no state to hide from a client. The server may tell both players everything, at every move.
- **The battle already alternates sides.** Two players on one screen is the same flow as a remote opponent, with a wait in place of the screen handover.
- **The hooks are already the event stream.** `log`, `float`, `fx`, `clash`, `step`, `banner`: what the engine emits is what the far screen will play.

## 2. The challenges

Three ways to find an opponent: two are built, one waits.

| Challenge | What it is | Where |
|---|---|---|
| **Quick match** (*sfida rapida*) | the queue pairs two strangers | phase 2 |
| **Direct challenge** (*sfida diretta*) | one player challenges another by a reference | by link in phase 1, by code in phase 2 |
| **Ghost** (*fantasma*) | beat a shield, without an opponent | on hold |

### Quick match

- The queue takes shield and rating and pairs two players, widening the window with the wait: ±100 at once, ±200 after half a minute.
- When the pair is made, the server generates the seed: a fair map, unknown to both.
- Standard clock, rated.

### Direct challenge

One player challenges another by a reference, not by being paired.

| Reference | Verdict |
|---|---|
| **Invite link** (*link d'invito*) | From phase 1: a code in the address (`#sfida=…`), before identities exist. |
| **Player code** | From phase 2: every player has a short code, guests included. |
| **House name** | The player's display name, generated on arrival (§5). |
| **Recent opponents** | A list over past matches: the most common challenge is to someone you have just played. |
| **Rematch** (*rivincita*) | At the end of a match: same shields, a new server seed. |
| The seed | Not a player. A seed is a shield: two players can share one, and one player can change it. |
| The IP address | Never. Dynamic, shared by many, and private: it does not identify a player, and it never leaves the server. |

The rules of the challenge:

- The challenger proposes the clock and whether it counts for the rating; the map is always the server's.
- Whoever is challenged sees the conditions before accepting.
- Delivery is immediate if the opponent is there, to the **challenge inbox** (*casella delle sfide*) otherwise. A challenge expires after a day.
- States: open → accepted → played, or declined / expired / withdrawn.
- Rated challenges between the same two players are capped — a few a day, the rest friendlies. Repeated rated games converge anyway; the cap keeps the ladder clean.

### Ghost, on hold

**Beat this shield** (*batti questo scudo*): the seed is the content and the computer plays the shield; anyone can try, at any time. No opponent and no identity needed, and it reuses everything: seed, AI, replays.

## 3. The match

- **The clock is a chess clock.** A bank of time plus an increment per move — 10 minutes + 15 seconds, say — owned by the server. A timeout is a loss, after a reconnection grace.
- **A match is long-lived state with an id**, not a WebSocket session. Correspondence play, later, changes the clock and nothing else.
- **Reconnection.** The state always comes back from the server, never from the client. The match id travels in the address, as the seed does today.
- **The end.** A tower falls, or a clock does. Surrender is a button; abandonment is a timeout.

## 4. The rating

- **Glicko-2, not raw ELO.** It carries a deviation, so few games and long absences weigh what they are worth. About a hundred lines, no dependencies: the game has none and keeps none.
- **Rated and friendly from the first online version.** Friendlies are what links and rematches are made of.
- Worth a property test: the sum of the ratings of a closed pool never moves.

## 5. The player

- **Claimable guests.** The first online visit hands a token kept in the browser: rated play from the start, no sign-up. The profile is claimed later, with OAuth or a magic link — never passwords.
- **House names.** Guests get a generated name from the rival vocabulary (*Casa del Lupo*, *Casa dell'Aquila*, … — `RIVAL_NAMES` in `src/core/company.ts`), extended to stay unique. A claimed profile keeps the name or renames it.
- **The avatar is the shield.** The profile shows the player's heraldic shield: the identity of the game is already the identity of the player.

## 6. Conduct

- **Chat: canned phrases only** (*Buona partita*, …). Moderation is a product, and it is not this one; free chat comes when moderation is wanted.
- **Challenges from strangers** are a toggle, closed by default: recent opponents and links only. A block list can come later.
- **Limits.** Invitations are rate-limited, challenges expire, abandoned matches end by clock.

## 7. The numbers

- **One row per match**, not a stream of events: creatures, colours, spells cast, length, how it ended.
- These are the human games that [`BALANCE.md`](BALANCE.md) and `tools/balance.mjs` today measure only between two AIs.
- The funnel worth watching: editor → battle → online.

## 8. The road

| Phase | What it brings | What it proves |
|---|---|---|
| 0 | `ENGINE_VERSION`, the protocol version, the engine verified on `workerd` | the foundations |
| 1 | Challenges by link: server authority, clock, reconnection — no identities, no rating | the whole stack, with the least product — built in December 2026, in beta |
| 2 | Guest identity, the queue, rated matches, player codes, recent opponents, the rematch | the online game |
| 3 | Claimable profiles, the ladder, replays | the future above |
| 4 | Correspondence, spectators, seasons | growth |

Each phase ships alone; phase 1 touches neither rating nor identity.

## 9. Not built

- **Peer-to-peer (WebRTC).** With strangers and a rating an authority is needed anyway; NAT and trust problems for nothing.
- **State-sync frameworks** (Colyseus and the like): built for realtime state. Turns, determinism and perfect information make them superfluous here.
- **Free chat at launch**, microservices, distributed databases. One room service and one relational database are the whole backend.
