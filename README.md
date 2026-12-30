# Blasonomachia

> **Your coat of arms is your army.** A turn-based tactics game on an isometric hexagonal grid, a 1v1 skirmish in the browser, on computers and phones.

[![A heraldic shield with boars and griffins next to a hexagonal battlefield with a lake](public/social.png)](https://coachgodzup.github.io/blasonomachia/)

The name means *battle of the blazons*, on the model of *gigantomachy*. The starting idea: sending the coats of arms of Wikimedia Commons, drawn in Sodacan style, onto the battlefield.

You draw a **heraldic shield** and what you draw takes the field: every **figure** fields its units (two for each quarter of the shield it fills), its **colour** gives a small bonus, often with a small penalty, the **background** is the spell, and the **chief** (the optional band at the top) helps the whole army in exchange for 10 health per unit. You win by **bringing down the tower** of the other house or by eliminating its units.

**Status**: in development; the versions are in [`CHANGELOG.md`](CHANGELOG.md). TypeScript and Vite, no libraries in the game.

**Languages**: English and Italian, see [below](#languages). The documents are in English.

## Play it here

**<https://coachgodzup.github.io/blasonomachia/>**

| Page | What it does |
|---|---|
| [`index.html`](index.html) | **Entrance**: the title of the game and the menu in the mantle (play, quick battle, audio, difficulty, language). |
| [`scudo.html`](scudo.html) | **Shield editor**: click a field and choose figure, colour and background. Three forms: plain (one figure, 8 identical units), parted in two (2 + 2 figures) or quartered (4 different ones). Every random shield has a **seed**: typing it again gives the same shield. |
| [`battle.html`](battle.html) | **Battle** against the computer or for two on the same screen: units always at full strength, pushes and collisions, spells with a pool of mana, one tower per team. Opponent and map are generated from a reusable seed (`#seed=...`). |

**Play** saves the coat of arms and opens the battle; **Edit shield** (in the menu and at the end of a game) goes back to the editor. The shield travels in the address, so a link is enough to share it.

The first version of the battle, with numbered troops, is in the git tag `plancia-classica`.

## Languages

English is the main language. A browser set to Italian gets Italian, every other one gets English; the two buttons on the title page change it, and the choice stays.

Every word the player sees or hears is in [`src/i18n/en.json`](src/i18n/en.json) and [`src/i18n/it.json`](src/i18n/it.json), without libraries:

- the values go where a sentence has `{placeholders}`: `"{who} moves to <b>{hex}</b>."`;
- where the number changes the sentence there are two forms, `one` and `other`;
- the HTML pages hold no sentences, only `{keys}`; the code holds none either.

To add a sentence, write it in both files. A git hook (`.githooks/pre-commit`, installed by `npm install`) stops the commit if the two do not match: same entries, same placeholders, same markup, nothing written straight into a page. It reads what is being committed, not the files on disk.

What search engines and social networks read (titles, descriptions, preview image) is in English.

## Running it locally

You need **Node 22.18+** and, for the tests, **Chrome**.

```
npm install
npm run dev        # local game, updates at every change
npm run build      # type check and site in dist/
npm test           # builds the site and runs all the tests
npm run check      # lint, Prettier and unit tests: runs by itself before every push
npm run pr         # all the tests, then opens the pull request to develop
npm run lint
npm run balance    # balance simulator
```

## Documents

- [`CHANGELOG.md`](CHANGELOG.md) — what went into each version.
- [`DESIGN.md`](DESIGN.md) — rules, creatures, spells, interface and sources of the drawings.
- [`BALANCE.md`](BALANCE.md) — win rates measured with the simulator.
- [`CREDITS.md`](CREDITS.md) — authors, sources and **licences of the artwork** (Sodacan-style bestiary: CC BY-SA, CC0, CC BY).
- [`CLAUDE.md`](CLAUDE.md) — working rules: branches, tests, changelog, language.

## Contents

```
CHANGELOG.md                     # versions
DESIGN.md                        # design document
BALANCE.md                       # balance measurements
CREDITS.md                       # credits and licences of the assets
index.html, scudo.html, battle.html  # the three pages: entrance, editor and battle
src/core/                        # the rules, without graphics: creatures, spells, maps, game, computer player; its words come from src/i18n, which follows the browser's language
src/menu/, src/editor/, src/battle/  # the code of each page
src/shared/                      # coats of arms, icons, sounds and saves used by more than one page
src/i18n/                        # every word of the game: en.json and it.json, and the few functions that fill them in
src/styles/                      # colours, components and style of the pages
public/                          # redirects from the old addresses, sitemap and link preview
assets/araldica/                 # temple, watchtower and fir of the maps, from coats of arms
assets/menu/, assets/victory/    # title and mantle of the entrance, coat of arms of the winner
assets/insegne/                  # badges of the chiefs, from coats of arms on Wikimedia Commons (tools/build-insegne.py)
assets/sodacan/                  # Sodacan source SVGs + manifest (authors, licences)
assets/tokens/                   # 126 PNG tokens (17 creatures + giantess × 6 tinctures + natural)
assets/tokens-hd/                # the same tokens at 512px, for the battle board
assets/tokens-svg/               # the same figures as vectors, for the giant shield in the editor
assets/kenney/                   # spell effects, rocks, terrain, frames and buttons (Kenney, CC0)
tools/sodacan.py                 # recolours SVGs with the Sodacan palettes
tools/build-bestiary-tokens.py   # generates the bestiary tokens
tools/build-scenery.py           # extracts battle rocks and terrain from the Hexagon Pack
tools/build-scenery-campioni.py  # extracts the other map objects from the Hexagon Pack
tools/build-insegne.py           # prepares the badges of the chiefs
tools/build-title.py             # builds the title of the entrance page
tools/build-social.mjs           # draws the link preview (public/social.png) from the built site
tools/build-ui.py                # prepares frames, buttons and icons from the Kenney packs
tools/build-fx.py                # prepares spell animations and sounds from the original packs
tools/balance.mjs                # measures the balance of creatures, forms, colours, chiefs and spells by simulating games
assets/audio/                    # music (Frank Schröter, CC BY 4.0) and sounds (CC0)
tests/                           # automated tests (Node + Chrome)
.githooks/                       # before a commit: translations; before a push: lint, format, unit tests
.opencode/agents/sodacan.md      # recolouring agent
.claude/agents/bilanciamento.md  # balancing agent (creatures and spells, with tools/balance.mjs)
.claude/agents/level-designer.md # map design agent (src/core/map.ts)
.claude/agents/asset-scout.md    # finds freely licensed images and sounds
.claude/agents/asset-auditor.md  # checks that the assets and their credits are consistent
.claude/agents/sodacan.md        # recolouring agent
```

## Tests

`npm test` builds the site and tries it in an invisible Chrome, with real clicks, touches and keys (different Chrome path: `CHROME_PATH=...`). The rules can also be tested on their own, without a browser.

| File | What it checks |
|---|---|
| `tests/menu.test.mjs` | the entrance page |
| `tests/language.test.mjs` | the game in English from the editor to the end of a game, and the choice of the language |
| `tests/loader.test.mjs` | the loading screen of every page |
| `tests/layout.test.mjs` | board and controls do not move, at 5 sizes |
| `tests/editor.test.mjs` | choices in the popup, colour bonuses, tutorial, shield rules, shields saved in the past, keyboard, going to the battle and back |
| `tests/golden.test.mjs` | 200 sample games: every move, damage and log line as before |
| `tests/unit/*.test.mjs` | board geometry, seeds, colours of the figures, companies and opponents, chiefs, tables of creatures and spells, shields saved or in links, translations that match |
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
