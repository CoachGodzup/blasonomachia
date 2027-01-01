# Blasonomachia — Balance

Measured on 23 December 2026, unless stated otherwise. The rules are in [`DESIGN.md`](DESIGN.md) and in [`src/core/`](src/core).

## Method

`node tools/balance.mjs 400` makes the AI play against itself, at full strength, with the real rules. Every match is played twice with the sides swapped, 400 games per entry. **50 = even**: the goal is between 45 and 55, and between 40 and 60 is accepted. Differences of 2-3 points are noise.

This holds for the AI, not for people: the AI makes little use of defences, so the values have to be confirmed by playing.

## Creatures

"In a squad" is the creature on half of a shield parted in two; "three alike" is the creature on the plain shield.

| Creature | In a squad | Three alike |
|---|---:|---:|
| Lion | 48.3 | 43.5 |
| Boar | 56.8 | 50.8 |
| Horse | 45.8 | 39.3 |
| Giant | 62.1 | 75.3 |
| Eagle | 54.3 | 64.8 |
| Griffin | 33.8 | 28 |
| Angel | 50 | 35.3 |
| Wyvern | 50.4 | 38 |
| Archer | 37.8 | 39.8 |
| Centaur | 54.8 | 42 |
| Fusilier | 32.4 | 28.5 |

## Forms

| Form | Wins |
|---|---:|
| Plain (*semplice*) | 46 |
| Parted in two (*bipartito*) | 50 |
| Quartered (*quadripartito*) | 50 |

## Colours of the figure

Each colour against the same shield in natural colours. Measured on 31 December 2026, with the sparks: 400 games per colour. "Before" is the fixed bonus and penalty of 0.10.0, with 400 games.

| Colour | Before | Sparks |
|---|---:|---:|
| Gules | 61.9 | 46.5 |
| Vert | 67.8 | 52.4 |
| Sable | 82 | 49.5 |
| Or | 76.4 | 58.3 |
| Azure | 61.8 | 53.3 |
| Argent | 67.3 | 47.3 |
| Natural | 50 | 50 |

The price moves everything: at 20% of the health the colours were all between 66 and 69, measured before spells were separated from the units.

## Chiefs

Each chief against squads without a chief: 50 means that the bonus is worth its price. Measured on 28 December 2026, 600 games per chief (1000 for Push and Moon).

| Chief | Wins |
|---|---:|
| Sword | 44.5 |
| Eagle | 42.5 |
| Hospitaller | 45 |
| Cannon | 39.8 |
| Bees | 40.3 |
| Bow | 42.7 |
| Lily | 45.8 |
| Push | 44.5 |
| Moon | 34 |

## Spells

Measured on 31 December 2026, 300 games each, with spells that no longer take the place of an attack.

| Spell | Strength 2 | Strength 3 |
|---|---:|---:|
| Aurora Dome (*Cupola d'Aurora*) | 36 | 25.3 |
| Lunar Dew (*Rugiada Lunare*) | 45 | 33.3 |
| Pyre (*Rogo*) | 48 | 47 |
| Tidal Wave (*Maremoto*) | 56.7 | 51.3 |
| Abyss (*Abisso*) | 48 | 41 |
| Living Wood (*Bosco Vivo*) | 54.7 | 47.3 |

## How games go

From the run on the creatures (4400 games):

| | |
|---|---:|
| Average rounds | 5.7 |
| Attacks per game | 27.6 |
| Spells per game | 5.1 |
| Ended by bringing down the tower | 32.2% |
| Ended by eliminating the units | 66.3% |
| Ended when the rounds ran out | 1.5% |
| Won by whoever moves first | 56.7% |

## What is still off target

- **Giant** still very strong (62.1 in a squad, 75.3 with three, 85 with three and the eagle chief; measured on 28 December 2026, with 40 health and no more exceptions for colours and Abyss). Three giants against a whole shield of one colour: 76 against the Living Wood, 80 against the Abyss, from 72 to 85 against the others. Played by the computer, those two spells are not enough to stop them. This is fine: some combinations are meant to be stronger than others. With the push of the Earthquake (1 January 2027, 60 health, 400 games each) the giant goes from 62.3 to **69** in a squad and from 66.5 to **74.5** with three; at 50 health it would be 58.5 and 59.8.
- **Griffin** (33.8), **Fusilier** (32.4) and **Archer** (37.8) are weak. On the plain shield the Eagle rises to 64.8.
- **Chiefs**: the Moon is the weakest on average (34); Cannon (39.8) and Bees (40.3) are borderline.
- **Colours, creature by creature** (60 games each, so only a hint, measured before spells were separated from the units): the Eagle gains from every colour (60 to 83) and the Archer from Or (85); the Lion (17 to 45) and the Griffin (23 to 50) lose with almost all of them. Blows go in tens, so a quarter of the health is worth a whole blow to some and nothing to others.
- **Towers**: with 120 health, those that decide the game go from 30.2% to 11.8% with the sparks and the spells separated from the units (1200 games between random shields). Lowering the health brings them back: 16.4% at 100, **20.9% at 90, the value in use** (2000 games), 24.4% at 80, 38.5% at 60 (1000 games each). The goal is a third. Whoever moves first wins 58.2%.
- **Defensive spells** at strength 3 are low (Dome 25.3, Dew 33.3): in part because the AI uses them badly.
- The **tower** decides 32.2% of the games, just under the third we want; games that run out of rounds are 1.5%, above 1%.
