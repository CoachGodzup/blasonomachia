# Blasonomachia — Design

Turn-based tactics on hexagons: you draw a heraldic shield and what you draw takes the field. It is played in the browser, in three pages: [`index.html`](index.html) (entrance), [`scudo.html`](scudo.html) (editor) and [`battle.html`](battle.html) (battle). The rules are in [`src/core/`](src/core). The version with numbered troops is in the git tag `plancia-classica`, the 0.5 draft in the tag `pre-rebalancing`; the versions are in [`CHANGELOG.md`](CHANGELOG.md).

The game speaks English, its main language, and Italian. Here creatures, chiefs, maps and spells have their English name, with the Italian one in italics.

## 1. Principle

> **The shield is your army.** Every sign on the shield has one meaning only, and the goal is to bring down the enemy tower.

| On the shield | In battle |
|---|---|
| **Figure** | its units, with their abilities: two for each quarter of the shield |
| **Colour of the figure** | a spark, used once a game, for a quarter of the health |
| **Background** | the spell |
| **Division** | how the team is made up |

Before adding a rule: can you read it on the shield? If not, it does not go in.

## 2. The shield

| Form | Units | Spells | Health |
|---|---|---|---|
| Plain (*semplice*) | one large figure: 8 identical units | 1, of strength 3 | – |
| Parted in two (*bipartito*) | 2 + 2 figures: 8 units | 2, of strength 2 | – |
| Quartered (*quadripartito*) | 4 different figures: 8 units | 4, of strength 1 | – |

- Only one rule of composition: figure and background have different colours. Backgrounds can be repeated.
- Every figure can be in one of the 6 tinctures or **natural** (*al naturale*: colours outside the 6 tinctures, no bonus and no penalty).
- **Strength of the spell** = how much of the shield its colour covers: a quarter 1, half 2, three quarters or all of it 3. Two fields of the same colour give a single, stronger spell.
- No army points, empty slots or quantities to choose.

### The colour of the figure

A coloured figure carries a **spark**: a small version of the spell of its colour. It goes off by itself, once a game, the first time it can do something. Every colour costs the same, a quarter of the health; natural gives nothing and costs nothing.

| Colour | Spark | Goes off |
|---|---|---|
| Gules | the hex under the enemy burns, for this round and the next two | at the first attack the enemy survives |
| Vert | +10 damage, and the enemy is rooted | at the first attack |
| Sable | +10 damage | at the first attack |
| Azure | pushes by 1, from afar too | at the first attack on someone who can be moved |
| Or | 10 damage less; the Abyss at strength 3 leaves 10 health instead of killing | at the first damage received, spells included |
| Argent | 20 health back | at the start of a round, once wounded |

An attack on someone under a dome does not spend the spark. The Giant spends it with the Earthquake, on the healthiest of the units it shakes.

The bonus does not depend on the enemy: colours are never compared with each other, neither for attacks nor for spells.

### The chief

The band at the top of the shield, optional and only one per house. It always costs **10 health for every unit** (never the tower) and applies to all units, recruits included.

| Chief | Bonus |
|---|---|
| Sword (*spada*) | +10 damage to whoever strikes up close (not when answering) |
| Eagle (*aquila*) | +2 steps to everyone |
| Hospitaller (*ospedaliere*) | at the start of the round every wounded unit recovers 20 health |
| Cannon (*cannone*) | whoever attacks also deals 10 damage to the enemies next to the target |
| Bees (*api*) | a recruit every 2 rounds instead of 3, with 10 more health |
| Bow (*arco*) | +10 damage to archers, centaurs and fusiliers |
| Fleur-de-lis (*giglio*) | +1 mana per round |
| Ram (*spinta*) | whoever strikes up close pushes 1 hex further, giants included (never the tower); a collision with the edge wall costs 20 |
| Moon (*luna*) | whoever attacks recovers half of the damage dealt, after the answer if there is one |

- In random shields the bow only goes to armies with a shooter.
- The Eagle uses the bestiary token as its badge; the others have a badge of their own.

### The seed of the shield

Every random shield comes from a seed of 6 letters and digits, shown in the editor and in the battle menu. Typing it again gives the same shield. If the shield is then changed the seed stays, with a button to rebuild the original. Changing creatures, colours or chiefs in the code changes the shields of old seeds.

## 3. The units

Every unit always strikes at full strength, even when wounded. Health and damage are multiples of 10: the sums can be done in your head.

| Creature | Role | Health | Damage | Steps | Range | Ability |
|---|---|---:|---:|---:|---:|---|
| **Lion** (*leone*) | Ground | 40 | 20 | 4 | – | Assault: +10 damage if it takes at least 2 steps first. Roar: if it moves and does not attack, the adjacent enemies cannot move at their next move (the tower is not affected). |
| **Boar** (*cinghiale*) | Ground | 60 | 10 | 5 | – | Push: moves whoever it hits by 1. |
| **Horse** (*cavallo*) | Ground | 50 | 20 | 4 | – | Charge: if it takes at least 2 steps first, it pushes by 1. |
| **Giant** (*gigante*) | Ground | 60 | 20 | 2 | – | Never strikes and never answers; only the Ram chief can move it. Earthquake: at every move it hits all the enemies next to it and uproots the trees there. |
| **Eagle** (*aquila*) | Flying | 20 | 10 | 6 | – | Hit and run: whoever is hit answers nobody for the rest of the round; after the blow it has at least 3 steps to get away. |
| **Griffin** (*grifone*) | Flying | 40 | 20 | 5 | – | Claws: pushes whoever it hits by 1. |
| **Angel** (*angelo*) | Flying | 70 | 10 | 4 | – | Blessing: at the end of its move it gives back 10 health to the most wounded neighbour. |
| **Wyvern** (*viverna*) | Flying | 40 | 10 | 6 | 2 | Stone gaze: whoever is hit turns to stone, does not answer and loses the next move, never two in a row. |
| **Archer** (*arciere*) | Shooter | 30 | 30 | 2 | 4 | Shoots without an answer. Up close it deals 10 damage. |
| **Centaur** (*centauro*) | Shooter | 60 | 10 | 5 | 3 | Shoots without an answer, and runs. |
| **Fusilier** (*fuciliere*) | Shooter | 40 | 40 | 2 | 3 | After every attack it skips a round to reload. Up close it deals 10 damage. |

- Every creature has a different job, chosen by the author of the game: the numbers can be adjusted, the job cannot. There are no bonuses between roles.
- **Drawings outside the game**: footman and knight are ready to become alternative looks for boar and horse. Wolf, serpent and tree are set aside. Shields saved with the earlier creatures still open.

## 4. The battle

- **Board** 9×9 (odd rows have one hex less). The map comes from the seed, see below.
- **Turns**: the teams alternate, moving **one unit at a time**, chosen by whoever has the turn. The round ends when all have moved. The seed decides who starts, and it is the same in every round.
- **Move**: the unit moves and then attacks, or ends with **End move** (*Fine mossa*). On the ground nobody can be crossed; flyers pass over units, rocks and water. Until it has struck, a unit can go back (not after an earthquake). The Giant's Earthquake goes off where it arrives, or where it stands if it ends its move without having moved. Its damage follows the Sword chief; the Cannon, Moon and Ram chiefs do not apply to it.
- **Answer**: whoever is attacked up close, survives and is still adjacent answers, once per round.
- **Pushes and collisions**: the push goes in the direction of the blow. Against a rock, a wall or another unit it is a collision: 10 damage (to the unit that is bumped into as well). In water or lava, in a chasm or off the edge of a map without a wall, the unit is out of the game. Flyers do not drown: they stop on the shore.
- **Shooting**: no answer; rocks stop it, water does not.
- **Tower**: one per team, in the middle of the short side, with the shield of the house. 90 health, immobile, does not answer. At the start of the round it deals 10 damage to the closest enemy within 3 hexes and gives back 10 health to adjacent friends. In the first round both towers are safe: nothing damages them.
- **Recruits**: every three rounds a unit comes out of each tower, taken in turn from the fields of the shield. It acts at once and is safe from attacks until the next round. If the hexes around the tower are taken, it does not come out.
- **End**: whoever brings down the tower or eliminates all the units wins. After 20 rounds the tower in better shape wins; if they are even, whoever has more health on the field.

### Maps

Every seed has its map (`makeMap`). Half of the board is drawn and the other half is the same turned by 180°: nobody has an advantage.

| Map | Terrain | Rocks | Water | Edges |
|---|---|---|---|---|
| Rocky Pass (*Passo delle Rocche*) | green | 8-12 | – | you fall |
| Stone Quarry (*Cava di Pietra*) | green with an outcrop of stone | 8-12, on the stone | – | wall |
| Red Moors (*Lande Rosse*) | red with stone | 6-8, on the stone | two pools of lava | wall |
| Twin Lakes (*Laghi Gemelli*) | green | 6-8 | two lakes | you fall |
| Island Lake (*Lago dell'Isola*) | green | 4-6 | a lake in the middle, with an island of three hexes only flyers reach | you fall |
| Obsidian Gorge (*Gola d'Ossidiana*) | black with stone | 8-12, on the stone | – | wall |
| Snow Plain (*Piana di Neve*) | white | 6-8 | – | you fall |

Seven more maps are **drawn by hand** (`src/core/themes.ts`): the obstacles are always at the same places, chance only picks the details and, where there are two kinds, whether an obstacle is a rock or a tree. Each has something to push against or into.

| Map | Drawing | Its trick | Edges |
|---|---|---|---|
| Ruined Rampart (*Vallo Diroccato*) | a wall across the board, with a gate in the middle and a narrow gap on each side | the walls fall | wall |
| Forest Clearing (*Radura nel Bosco*) | firs around the path | the firs fall too | you fall |
| Lake Isthmus (*Istmo dei Laghi*) | two lakes, with the watchtowers on the shore | one shoots better there, and a push ends in the water | you fall |
| Mill Brook (*Ruscello del Mulino*) | a brook with a bridge and two fords | few places to cross | you fall |
| Mouth of the Volcano (*Bocca del Vulcano*) | a lake of lava in the middle, with cracked hexes around it | the lava grows | wall |
| Crevasse Pass (*Passo dei Crepacci*) | patches of ice next to the crevasses | the ice slides | you fall |
| Grand Canal (*Canal Grande*) | water everywhere, houses and five bridges | the bridges are the only way across | you fall |

- **Consistency**: the path always joins the two towers and goes round the lake on both sides; rocks do not touch each other. Every free hex can be reached on foot, except the island of the lake.
- **Special hexes**, a pair of each, at the same places on every map but the Ruined Rampart, which has only the temples: the **temple**, behind each side, gives back 20 health to whoever is on it at the start of the round; from the **watchtower**, on the middle column, shooters deal +10 damage.
- **Walls that fall**: every stretch has 30 health and can be attacked like an enemy, from afar too; it does not answer and the spark is not spent. A collision takes 10 from it, the Earthquake shakes those next to the giant, spells do not touch it. Where it falls one can walk and shoot through. The Ruined Rampart has no watchtowers: the wall is in their place.
- **Ice**: whoever is attacked on it slides away from the blow, whatever the attacker, to the first hex that is not ice, unless something is in the way: a crash or a crevasse, as for any push. The same goes for whoever is pushed onto it from outside. Only the attacks of the units do it: not the shots of the towers, the answers, the Earthquake or the spells that only deal damage. Walking on it is like walking on the ground. Flyers do not slide, nor do the units that nobody can push. A crevasse is a chasm that never closes.
- **Cracks**: at the start of round 4 they turn to lava, and whoever walks and stands there is out of the game. The log says so the round before.
- **Firs of the drawn maps**: the Pyre and the Earthquake bring them down, like the trees of Living Wood. Those of the other maps stay up.
- The type of terrain is only for looks, but for ice and cracks. The seed `classico` is always the Rocky Pass with the same rocks.

### Spells

The background of each field gives the spell of its colour. A spell of strength N costs N mana (+1 per round, 4 at most). It can also be cast weaker than the shield allows, paying less. It belongs to the **team**, not to a unit: it can be cast at any moment of the team's turn, with or without a unit chosen, and takes away neither the move nor the attack. The only limit is the mana. After a spell, the unit that has already moved cannot go back. Metals defend, colours attack. Only the Dome (which protects it) and the Pyre (which burns it) affect the tower.

| Background | Spell | Effect at strength 1 / 2 / 3 |
|---|---|---|
| Or | Aurora Dome (*Cupola d'Aurora*) | a dome over 1 / 7 / 19 hexes: whoever is inside takes no damage, pushes or collisions (strength 2 and 3 for the next round too) |
| Argent | Lunar Dew (*Rugiada Lunare*) | heals 30 / 50 / all of one unit and 0 / 20 / 30 of its neighbours; strength 3 removes stone |
| Gules | Pyre (*Rogo*) | 10 / 20 / 30 damage to the enemies on 1 / 7 / 7 hexes; the fire stays 1 / 2 / 2 rounds and burns 10 to whoever ends up in it |
| Azure | Tidal Wave (*Maremoto*) | a wave on a row of 3 / 5 / 9 hexes pushes enemies by 1 / 2 / 3 and deals 0 / 10 / 30 damage |
| Sable | Abyss (*Abisso*) | 20 / 40 damage to an enemy; at strength 3 it dies, giant included, unless it still carries the spark of Or, and a chasm opens for 2 rounds |
| Vert | Living Wood (*Bosco Vivo*) | 1 / 2 / 3 trees next to the target: the enemies nearby are rooted and lose 10 / 20 / 30 |

- The trees of the Living Wood are obstacles like rocks, but they can be removed: the Pyre burns them, the giant's Earthquake uproots them.
- A rooted unit does not move at its next move, but it can attack. Whoever cannot move, attack or cast loses the turn.

## 5. Balance

The win rates of creatures, forms, colours, chiefs and spells, with the method and what still needs work, are in [`BALANCE.md`](BALANCE.md).

## 6. Interface

- **Look**: everything is an object on the table. Windows in wooden frames with golden corners, carved buttons (only the main one is golden), parchment sheets, a wax seal to close, solid board-game icons. No rounded corners, website shadows or toggle switches. The style is in the sheets of `src/styles/`: `tokens.css` (colours), `base.css`, `components.css` (windows and buttons), and one or more for each page.
- **Easter egg**: in the editor popup, a click on the card of the giant already chosen switches between giant and giantess. It applies to that field, stays in the saved shield and reaches the battle. Only the drawing changes.
- **Editor**: a giant shield to click. Every field opens a popup with the figures by role, the sheet, the colour and the background. Tutorial in 4 cards, reopened with the *?* button. **Play** (*Gioca*) opens the battle.
- **Battle**: the board is the scene and fills the space. On the left the red team, on the right the blue one, each with its arms, its units, its mana and the card of a unit; the spells are in the column of whoever is moving, **End move** on the right. Abilities and spells are explained by the *i* on their card, one at a time. Behind a figure there is the colour of its team, or gold if the figure already has that colour. The single ring under a unit pulses if it is moving and turns, dashed, if it can be chosen. Before striking, the health that would be lost blinks in the bar, with the damage next to it and a skull if the unit dies.
- **Phones**: all the controls are on the screen. Upright, the two teams are banners above the board and the controls are below; in landscape the two columns stay, narrower. The first touch on an enemy shows the blow, the second one strikes. Where the hexes are too small to read, the first touch also moves the board closer, with the enemy still under the finger, and the board goes back after the blow; it ignores touches while it moves, and never changes a zoom the player has chosen. The details of the *i* open in one sliding panel over the hint, which moves nothing and closes with a touch elsewhere.
- **Two ways to play**: against the computer (easy, normal, hard) or for two on the same screen. For two, team 2 draws its shield after the first. **New battle** keeps the shields and changes the map.
- **Opponent**: generated from a seed (`#seed=...`); `classico` is always the House of the Boar (*Casa del Cinghiale*).
- **End of the game**: the winner's coat of arms appears inside the Molony achievement, with the mantling recoloured in the colour of the first field of the shield and a torse and a crown on the helmet in place of the crest; the name of the house is on a Kenney ribbon. The laurel is redrawn in the Sodacan Or palette (`assets/victory/`). Losing against the computer shows no winner's arms: a golden skeleton, seated and bored, on a sable shield, everything around it in grey, an armoured arm with a white flag as the crest, and the motto *Gaudium Derriense* (the joy of Derry). A draw shows two clasped hands on the red and blue of the two teams, with three white feathers in a coronet and the motto *Aequo Marte* (an even battle). When two people play there is always a winner to celebrate.
- **Battle menu**: the entries are inside a crowned heraldic mantle, emptied of its arms (`assets/menu/manto.webp`).
- **AI**: for each unit it tries every hex it can reach and every target, and picks the move that pays best; at lower difficulties it makes mistakes on purpose, and on easy it uses no spells.
- **Accessibility**: heraldic hatching for every tincture in the editor, keyboard (`1`–`6` spells, `Space` end move, `Esc` cancel, `+` `-` `0` zoom), *reduced motion* respected.

## 7. Bestiary

### Wikimedia Commons sources — Sodacan-style bestiary

The bestiary assets are **Sodacan-style** SVGs from Wikimedia Commons, chosen from [Ashoppio's page](https://commons.wikimedia.org/wiki/User:Ashoppio/sodacan) and from [SaluteVII's gallery](https://commons.wikimedia.org/wiki/User:SaluteVII/Gallery_of_Sodacan-style_assets). Authors, licences and changes are detailed in [`CREDITS.md`](CREDITS.md); the sources are in `assets/sodacan/src/` with metadata in `assets/sodacan/manifest.json`.

| Creature | Commons file | Author | Licence |
|---|---|---|---|
| Lion | [Coat of arms of Malawi.svg](https://commons.wikimedia.org/wiki/File:Coat_of_arms_of_Malawi.svg) (lion only) | Sodacan | CC BY-SA 3.0 |
| Eagle | [Giustenice-Stemma2.svg](https://commons.wikimedia.org/wiki/File:Giustenice-Stemma2.svg) | Ashoppio | CC BY-SA 4.0 |
| Griffin | [Silver-Gold Griffin Supporter (Heraldry).svg](https://commons.wikimedia.org/wiki/File:Silver-Gold_Griffin_Supporter_(Heraldry).svg) | Sodacan | CC BY-SA 3.0 |
| Boar | [White Boar Badge of Richard III.svg](https://commons.wikimedia.org/wiki/File:White_Boar_Badge_of_Richard_III.svg) | Sodacan | CC BY-SA 3.0 |
| Wolf | [Wolf Supporter Heraldry.svg](https://commons.wikimedia.org/wiki/File:Wolf_Supporter_Heraldry.svg) | LuminousityLotusWiki | CC0 1.0 |
| Wyvern | [Braganca Dragon.svg](https://commons.wikimedia.org/wiki/File:Braganca_Dragon.svg) | Sodacan, Eugenio Hansen OFS | CC BY-SA 3.0 |
| Serpent | [Arms of the House of Visconti (1395) - Carnation.svg](https://commons.wikimedia.org/wiki/File:Arms_of_the_House_of_Visconti_(1395)_-_Carnation.svg) (biscione only) | CoachGodzup | CC BY 4.0 |
| Centaur | [Centaur with snake tail.svg](https://commons.wikimedia.org/wiki/File:Centaur_with_snake_tail.svg) | not stated on Commons | CC BY-SA 3.0 |
| Archer | [Meuble héraldique Archer.svg](https://commons.wikimedia.org/wiki/File:Meuble_héraldique_Archer.svg), the figure in the [arms of Morsleben](https://commons.wikimedia.org/wiki/File:Wappen_Morsleben.png) | not stated on Commons | CC0 1.0 |
| Tower | [Palacio torreado01.svg](https://commons.wikimedia.org/wiki/File:Palacio_torreado01.svg) | Xavigivax | CC BY-SA 4.0 |
| Fusilier | [Coat of arms of Hetmanate.svg](https://commons.wikimedia.org/wiki/File:Coat_of_arms_of_Hetmanate.svg) | Wowthatsmeow (with elements by Sodacan, MihalyVG, Felipe Fidelis Tobias) | CC BY-SA 4.0 |
| Footman | [Coat of Arms of Posen.svg](https://commons.wikimedia.org/wiki/File:Coat_of_Arms_of_Posen.svg) | Glasshouse (with elements by Sodacan and Heralder) | CC BY-SA 3.0 |
| Knight | [Emblem of the Royal Cavalry Armory of Seville.svg](https://commons.wikimedia.org/wiki/File:Emblem_of_the_Royal_Cavalry_Armory_of_Seville.svg) | Heralder (horse and rider by Sodacan) | CC BY-SA 4.0 |
| Giant | [Coat of Arms of Posen.svg](https://commons.wikimedia.org/wiki/File:Coat_of_Arms_of_Posen.svg) and [Wildman Supporter (Heraldry).svg](https://commons.wikimedia.org/wiki/File:Wildman_Supporter_(Heraldry).svg) (club) | Glasshouse; club by Sodacan | CC BY-SA 3.0 |
| Giant (female) | [Coat of Arms of the Principality of Schwarzburg-Rudolstadt.svg](https://commons.wikimedia.org/wiki/File:Coat_of_Arms_of_the_Principality_of_Schwarzburg-Rudolstadt.svg) | Glasshouse / Doc Taxon | CC BY-SA 4.0 |
| Tree | [Bornasco-stemma.svg](https://commons.wikimedia.org/wiki/File:Bornasco-stemma.svg) | CoachGodzup | CC BY 4.0 |
| Horse | [Coat of Arms of Dartford Grammar School for Girls.svg](https://commons.wikimedia.org/wiki/File:Coat_of_Arms_of_Dartford_Grammar_School_for_Girls.svg) | ProfAuthor (horse from Arms of Kent County Council by Fenn-O-maniC, in turn from Arms of Mark Phillips) | CC BY-SA 4.0 |
| Angel | [Angelic Supporter (Heraldry).svg](https://commons.wikimedia.org/wiki/File:Angelic_Supporter_(Heraldry).svg) | Sodacan | CC BY-SA 3.0 |

**Effects and sounds**: sprites from the [Kenney Particle Pack](https://kenney.nl/assets/particle-pack) (CC0) in `assets/kenney/vfx/` (spell animations and icons); sounds in `assets/audio/`. They are rebuilt with `tools/build-fx.py`; sources in `CREDITS.md`.

**Palette and recolouring**: every tincture uses 3 *Inside* shades (light, medium, dark) + 1 *Outline* colour for the outer edges ([Sodacan color palette.svg](https://commons.wikimedia.org/wiki/File:Sodacan_color_palette.svg)); details and the *natural* version use the [uncommon palette](https://commons.wikimedia.org/wiki/File:Sodacan_uncommon_color_palette.svg): lion with Sodacan's original colours (tawny body and brown mane; in the tinctures the mane follows the body, one tone darker), eagle Brunatre with Buff beak and legs and Gules tongue, griffin with a Tenne body and the colours of the American eagle (Argent head, Brunatre wings, Or beak and legs, Sable claws, Gules tongue, natural eyes), boar Brunatre with Sable bristles and hooves, wolf Brunatre, wyvern Orange (a fantastic creature, for contrast) with Buff horns and belly plates, Sable spines and claws, Gules tongue and Argent teeth, serpent Celestial Azure, centaur with Sable hooves, horse with Argent/Sable eyes and Sable hooves; easter egg giantess with Tenne leaves and a covering of leaves on the breast. The tool `tools/sodacan.py` and the agent `.opencode/agents/sodacan.md` do the recolouring; `tools/build-bestiary-tokens.py` generates the **126 PNG tokens at 96×96** (`assets/tokens/`, `assets/tokens.json`) and the 512×512 copies (`assets/tokens-hd/`).

**Bear and mounted knight** (not used yet): if they are needed, start from [Coat of arms of Princess Marie of Denmark.svg](https://commons.wikimedia.org/wiki/File:Coat_of_arms_of_Princess_Marie_of_Denmark.svg) by Sodacan, CC BY-SA 3.0. Once used, it must be added to `CREDITS.md` too.

**Lancers** (not used yet): if they are needed, start from [Royal Coat of Arms of the Kingdom of Hawaii.svg](https://commons.wikimedia.org/wiki/File:Royal_Coat_of_Arms_of_the_Kingdom_of_Hawaii.svg) by Sodacan, CC BY-SA 3.0. This one too must be added to `CREDITS.md` once used.

**Future catalogue** (public domain files already found in the same series, or by Vinycomb): Stag Trippant, Unicorn, Dragon segreant, Double-headed eagle, Cockatrice, Basilisk, Hydra, Pegasus, Talbot, Boar passant.

### Asset pipeline

- `tools/build-bestiary-tokens.py` recolours the SVGs in `assets/sodacan/src/` (with `tools/sodacan.py`) and rasterises them.
- `tools/build-scenery.py` and `tools/build-scenery-campioni.py` extract rocks, terrain and map objects from the Kenney packs.
- `tools/build-ui.py`, `tools/build-fx.py` and `tools/build-insegne.py` prepare frames and icons, animations and sounds, and the badges of the chiefs.

## 8. Ideas on hold

- **Alternative looks** for the figures, with the same rules.
- Clicking a distant enemy to approach and attack in a single gesture.
