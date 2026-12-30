# Changelog

What went into each version, newest first. The game text is in Italian for now, so names in the game are given in Italian where it helps.

## Unreleased

### Added

- **Challenge by link** (*sfida via link*), the first online game, in beta: from the battle menu a challenge is made, its link goes to a friend, and the match is played on a server that owns the rules. A chess clock — 10 minutes each, 15 seconds back per move — a reconnection by reopening the link, and **Abbandona la sfida** (*resign*) in the menu. While developing it lives on the local server: `npm run serve`, then two browser tabs.
- **Sfida via link** in the battle menu creates the challenge; `#sfida=…` in the address takes or resumes it.

### Under the hood

- **Online server** (`server/`): Cloudflare Workers + Durable Objects, one match per object. The engine of `src/core/` runs on the server unrefactored, every committed move is validated and rebroadcast, the state survives the hibernation of the object, and the clock wakes it up. The room logic is pure, behind the three adapters of the design (transport, storage, clock): tested with `node --test` in `tests/unit/online.test.mjs`, and `tools/online.mjs` plays a whole match over the wire against `wrangler dev`.
- **`ENGINE_VERSION`** in the rules: every online match is pinned to the engine that plays it.
- **The room keeps itself tidy**: a move that trips the engine is rolled back; a challenge nobody takes tells its maker and deletes itself after a day; a finished match is kept a week, for whoever comes back to see it, and then it goes.
- **Security agent** (`.opencode/agents/sicurezza.md`): OWASP Top 10 and the basic defects of this stack, with the rules for secrets. Before every commit the hook hands it the staged code, and `VERDETTO: NO` stops the commit. Without `opencode` on the machine it steps aside and says so (`SICUREZZA_STRICT=1` to be strict, `SICUREZZA_SKIP=1` to skip one review).
- **Secrets stay out** (`tools/segreti.mjs`, as `npm run segreti` by hand): the same hook always sweeps the staged difference for keys, tokens and private keys, and refuses `.env`, `.dev.vars` and `*.pem`; by hand it sweeps the repository and the built site. Where secrets live is written in `.env.example` — and the client has none at all, `VITE_` variables included. A false positive is declared in the code with a `segreto-ok` line.
- `npm run check` now also type-checks the server; `npm run serve` and `npm run deploy` drive wrangler.
- **Multiplayer**: the design of the online game ([`MULTIPLAYER.md`](MULTIPLAYER.md)) and its architecture ([`MULTIPLAYER-TECH.md`](MULTIPLAYER-TECH.md)): challenges between strangers, a chess clock, a Glicko-2 rating, claimable guests, and a server that owns the game — on the free plan of Cloudflare Workers + Durable Objects, until the traffic says otherwise.

## 0.9.0 — 2026-12-28

### Added

- **New battle**: every figure on the shield fields single units that always strike at full strength, and players take turns moving one unit at a time. Pushes and collisions, new maps, temples and watchtowers. It replaces the classic board with numbered troops, which stays in the git tag `plancia-classica`.
- **Entrance page** with the title and the menu; the shield editor moved to `scudo.html`.
- **Difficulty levels** for the computer opponent: easy, normal and hard.
- **New chiefs**: bow (*arco*), push (*spinta*) and moon (*luna*).
- **Easter egg**: the giantess.
- **Loading screen**: a spinning shield while a page gets ready.
- **Phones**: every control fits on the screen, with the spells on a row that scrolls sideways.

### Changed

- **Bigger board** on computers and tablets: it takes the whole width, with the controls laid over it.
- **Spells** rebuilt for the new battle: new names and effects, still one for each background colour. A spell now costs as much mana as its strength, replaces the attack of the unit that casts it, and more than one can be cast in a round.
- The game is now called **Blasonomachia**; it was *Herald of Might and Magic*.
- **Health, damage and healing are ten times larger**. Steps, range, mana and rounds are the same.
- **Colours** give a fixed bonus and a fixed penalty, equal for every creature. Red gives +10 damage at range too, for whoever has a range.
- **Giant**: 40 health, 2 steps. Colours and the Abyss (*Abisso*) work on it as on everyone else; it still cannot be moved.
- **Chiefs**: the eagle gives +2 steps to everyone; the cross of Malta is now called Hospitaller (*ospedaliere*).
- Shorter texts for colours, creatures, chiefs and spells.
- Redrawn lion, giant, eagle, griffin and centaur, and a new victory screen.
- The figures on your shield and on the winner’s arms are vector drawings, sharp at any size.
- Seeds written down with earlier versions may give a different shield.

### Removed

- **Crown chief** (*corona*). Saved shields that had it still open, without a chief.

### Fixed

- Games for two: lost clicks, and the board that moved on phones and tablets when the panels below changed height.
- Battle: the board and the controls stay where they are while the page loads and from one turn to the next.

### Under the hood

- Vite and TypeScript, with the rules in `src/core/` separate from the pages; ESLint and Prettier.
- Unit tests, 200 sample games replayed move by move, random clicks, and full games for two.
- Documents in English, and this changelog.
- A browser test that fails if the board or the controls move during a game.

## 0.8.0 — 2026-12-19

### Added

- **Wyvern**: fast, deals little damage, but whoever it hits loses the next turn (never two in a row).
- **Fusilier**: the strongest shot from afar, then skips a turn to reload.

### Changed

- **Every creature has its own job**: the lion and the griffin can do everything, the boar runs and takes hits, the horse hits hard but falls at once, the giant is very slow and defends, the angel resists and heals the others, the archer is strong and barely moves, the centaur the opposite.
- **Eagle**: hit and run. It strikes without an answer and goes back, with half the damage it had.
- Seeds written down with earlier versions give different shields, because there are more creatures.

### Known issues

- Three green fusiliers with the cannon or bees chief, and three wyverns with the sword chief, are very strong.
- Among the colours green is worth more than the others, silver less.

## 0.7.0 — 2026-12-19

### Added

- **Two players on the same screen**: *Gioca* asks whether to challenge the computer or another person. Each player draws a shield, then they take turns.

### Changed

- **Giants are slow and powerful**: speed 1, which neither colours nor chiefs increase, and more attack. They no longer deal double damage to towers.
- **Azure** loses 12% of attack instead of 15%.

### Known issues

- Gold and black are worth more than silver and azure.
- A shield of archers only almost always loses.

## 0.6.0 — 2026-12-19

### Added

- **The shield is the army**: every figure is a troop, its colour gives a small bonus and a small penalty, the background is the spell.
- **Towers**: you win by bringing down the enemy's. They shoot at whoever comes close, send recruits and heal the friendly troops next to them.
- **Chiefs**: seven bands for the top of the shield (sword, eagle, Malta, cannon, lily, bees, crown). They help the whole army and cost 20% of its health.
- **Seeds**: every random shield has a seed that gives it back when typed again. The opponent and the map come from a seed too.
- **Generated maps**: rocks, quarry, moors, lakes, and a river with a bridge and fords.

### Changed

- **New look** for windows, buttons and icons, with artwork by Kenney.

### Known issues

- Three identical giants are too strong, above all silver or with the eagle chief.
- A shield of archers only almost always loses.
