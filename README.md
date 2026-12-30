# Blasonomachia

> **Your coat of arms is your army.** A turn-based tactics game on an isometric hexagonal grid, a 1v1 skirmish in the browser, on computers and phones.

The name means *battle of the blazons*, on the model of *gigantomachy*. The starting idea: sending the coats of arms of Wikimedia Commons, drawn in Sodacan style, onto the battlefield.

You draw a **heraldic shield** and what you draw takes the field: every **figure** fields two units, its **colour** gives a small bonus and a small penalty, the **background** is the spell, and the **chief** (the optional band at the top) helps the whole army in exchange for 10 health per unit. You win by **bringing down the tower** of the other house or by eliminating its units.

**Status**: in development; the versions are in [`CHANGELOG.md`](CHANGELOG.md). TypeScript and Vite, no libraries in the game.

**Language**: the game is in Italian for now and will be internationalised. The documents are in English.

## Play it here

**<https://coachgodzup.github.io/blasonomachia/>**

| Page | What it does |
|---|---|
| [`index.html`](index.html) | **Entrance**: the title of the game and the menu in the mantle (play, quick battle, audio, difficulty). |
| [`scudo.html`](scudo.html) | **Shield editor**: click a field and choose figure, colour and background. Three forms: 3 identical figures, 2 + 2, or 4 different ones. Every random shield has a **seed**: typing it again gives the same shield. |
| [`battle.html`](battle.html) | **Battle** against the computer or for two on the same screen: units always at full strength, pushes and collisions, spells with a pool of mana, one tower per team. Opponent and map are generated from a reusable seed (`#seed=...`). |

**Gioca** (play) saves the coat of arms and opens the battle; **Modifica scudo** (edit shield, in the menu and at the end of a game) goes back to the editor. The shield travels in the address, so a link is enough to share it.

The first version of the battle, with numbered troops, is in the git tag `plancia-classica`.

## Running it locally

You need **Node 22.18+** and, for the tests, **Chrome**.

```
npm install
npm run dev        # local game, updates at every change
npm run build      # type check and site in dist/
npm test           # builds the site and runs all the tests
npm run check      # lint, Prettier, unit tests and the type check of the server: runs by itself before every push
npm run pr         # all the tests, then opens the pull request to develop
npm run serve      # the online server, local (wrangler dev, port 8787)
npm run deploy     # the online server, to Cloudflare
npm run lint
npm run balance    # balance simulator
```

## The online challenge (beta)

The first online game is against a friend, by link, on a server of your own:

```
npm run serve                              # the local server, in one terminal
npm run dev                                # the game, in another
node tools/online.mjs                      # a whole match between two fake players, as a smoke test
```

Then open the battle page in two tabs: **Sfida via link** in the menu makes the challenge, and the link opens it for the other player. The clock is a chess clock — 10 minutes each, 15 seconds back per move — reopening the link takes a player back into the match, and **Abbandona la sfida** in the menu ends it. To the world: `npm run deploy`, then the address it prints goes in `src/battle/online.ts`.

## The security agent

Every commit is looked at twice before it exists. First the secrets sweep (`tools/segreti.mjs`, always): it refuses `.env`, `.dev.vars` and `*.pem` outright, and looks for keys, tokens and private keys in the staged difference — by hand, `npm run segreti` sweeps the repository and the built site. Then, if there is code in the commit, the security agent (`.opencode/agents/sicurezza.md`) reviews it: OWASP Top 10 and the basic defects of this stack, ending with `VERDETTO: OK` or `VERDETTO: NO` — a NO stops the commit. It needs `opencode` on the machine; without it, it steps aside and says so (`SICUREZZA_STRICT=1` to be strict, `SICUREZZA_SKIP=1` to skip one review).

Secrets have a map: [`.env.example`](.env.example). The short of it — local development keeps them in `.dev.vars` (the worker) and `.env` with `node --env-file` (the tools); production keeps them in `wrangler secret put`; CI in the repository secrets; and the client has none at all, because everything under `src/` ships to every browser, `VITE_` variables included.

## Documents

- [`CHANGELOG.md`](CHANGELOG.md) — what went into each version.
- [`DESIGN.md`](DESIGN.md) — rules, creatures, spells, interface and sources of the drawings.
- [`MULTIPLAYER.md`](MULTIPLAYER.md) — design of the online game: the challenges, the match, the rating, the roadmap.
- [`MULTIPLAYER-TECH.md`](MULTIPLAYER-TECH.md) — architecture of the online game: authority, runtime, protocol, data.
- [`BALANCE.md`](BALANCE.md) — win rates measured with the simulator.
- [`CREDITS.md`](CREDITS.md) — authors, sources and **licences of the artwork** (Sodacan-style bestiary: CC BY-SA, CC0, CC BY).
- [`CLAUDE.md`](CLAUDE.md) — working rules: branches, tests, changelog, language.

## Contents

```
CHANGELOG.md                     # versions
DESIGN.md                        # design document
MULTIPLAYER.md                   # design of the online game
MULTIPLAYER-TECH.md              # architecture of the online game
BALANCE.md                       # balance measurements
CREDITS.md                       # credits and licences of the assets
index.html, scudo.html, battle.html  # the three pages: entrance, editor and battle
src/core/                        # the rules, without graphics: creatures, spells, maps, game, computer player
src/menu/, src/editor/, src/battle/  # the code of each page
src/shared/                      # coats of arms, icons, sounds and saves used by more than one page
src/styles/                      # colours, components and style of the pages
server/                          # the online server: the room, the Durable Object, the worker (wrangler)
public/                          # redirects from the old addresses
assets/insegne/                  # badges of the chiefs, from coats of arms on Wikimedia Commons (tools/build-insegne.py)
assets/sodacan/                  # Sodacan source SVGs + manifest (authors, licences)
assets/tokens/                   # 126 PNG tokens (17 creatures + giantess × 6 tinctures + natural)
assets/tokens-hd/                # the same tokens at 512px, for the battle board
assets/tokens-svg/               # the same figures as vectors, for the giant shield in the editor
assets/kenney/                   # spell effects, rocks, terrain, frames and buttons (Kenney, CC0)
tools/sodacan.py                 # recolours SVGs with the Sodacan palettes
tools/build-bestiary-tokens.py   # generates the bestiary tokens
tools/build-scenery.py           # extracts battle rocks and terrain from the Hexagon Pack
tools/build-title.py             # builds the title of the entrance page
tools/build-ui.py                # prepares frames, buttons and icons from the Kenney packs
tools/build-fx.py                # prepares spell animations and sounds from the original packs
tools/balance.mjs                # measures the balance of creatures, forms, colours, chiefs and spells by simulating games
tools/online.mjs                 # plays a whole online match over the wire, as a smoke test
tools/segreti.mjs                # the secrets sweep: nothing that smells of a key gets in
assets/audio/                    # music (Frank Schröter, CC BY 4.0) and sounds (CC0)
tests/                           # automated tests (Node + Chrome)
.opencode/agents/sodacan.md      # recolouring agent
.opencode/agents/sicurezza.md    # security agent: OWASP Top 10, basic defects, secrets
.claude/agents/bilanciamento.md  # balancing agent (creatures and spells, with tools/balance.mjs)
```

## Tests

`npm test` builds the site and tries it in an invisible Chrome, with real clicks, touches and keys (different Chrome path: `CHROME_PATH=...`). The rules can also be tested on their own, without a browser.

| File | What it checks |
|---|---|
| `tests/menu.test.mjs` | the entrance page |
| `tests/editor.test.mjs` | choices in the popup, colour bonuses, tutorial, shield rules, shields saved in the past, keyboard, going to the battle and back |
| `tests/golden.test.mjs` | 200 sample games: every move, damage and log line as before |
| `tests/unit/*.test.mjs` | board geometry, seeds, colours of the figures, companies and opponents, chiefs, tables of creatures and spells, shields saved or in links, the online room |
| `tests/rules.test.mjs` | the rules in the engine: pushes, water, spells, chiefs, towers, maps, victory |
| `tests/rules-page.test.mjs` | the rules seen from the page: previews, end of move, a full game against the computer |
| `tests/battle.test.mjs` | the battle page: movement, sheet, two players, spells, menu, layout at 4 sizes, zoom, sounds, end of game |
| `tests/duo.test.mjs` | full games for two, with mouse and touch: from the editor to team 2's shield, to victory, rematch and back |
| `tests/mobile.test.mjs` | phones with touch: all buttons and spells reachable, nothing over the board, no text popups |
| `tests/random.test.mjs` | hundreds of random clicks on the board, outside it, on buttons and keys: no errors and a game always in a possible state |
| `tests/assets.test.mjs` | tokens, recolouring, terrain, effects, sounds, licences and credits |

`npm run test:unit` runs only the tests without a browser (unit, rules, sample games, assets): the ones that run before every push.

The static check is `npm run lint` (ESLint).

For the values: `node tools/balance.mjs 400` makes the AI play against itself and prints the win rates of creatures, forms, colours, chiefs and spells, plus the length of the games and how they end. It is slow: with 400 games per entry it takes several minutes.

## Licences

- **Artwork** (bestiary, 17 creatures): **Sodacan-style** SVGs from Wikimedia Commons — Ashoppio, Sodacan and Heralder (CC BY-SA 4.0 / 3.0), LuminousityLotusWiki (CC0), Eugenio Hansen, OFS (CC BY-SA 3.0), CoachGodzup (CC BY 4.0, biscione and tree), Glasshouse (CC BY-SA 3.0), Doc Taxon (CC BY-SA 4.0, giantess), Wowthatsmeow (CC BY-SA 4.0) — recoloured with the Sodacan palettes (3 Inside shades + Outline; uncommon palette for details and for *natural*). CC BY-SA derivatives stay CC BY-SA. Effects and scenery: **Kenney** (Particle Pack, Hexagon Pack), CC0. Details in [`CREDITS.md`](CREDITS.md).
- **Code and documents**: no licence chosen yet; all rights reserved to the author of the repository.
