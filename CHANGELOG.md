# Changelog

What went into each version, newest first. Up to 0.10.0 the game was in Italian only, so the names of that time are given in Italian where it helps.

## Unreleased

### Added

- **Bombard**: a new shooter, fragile and slow (1 step). It aims at any hex from 3 to 5 away, empty ones too: it hurts the enemy there and pushes away everybody around, friends included. Seeds of random shields now give different shields.

### Changed

- **Shots**: the bombard lobs a flaming grenade that bursts where it lands, the fusilier fires a bullet with flash and smoke. Whoever is pushed slides away after the burst, unhurt or not, and whoever falls is seen falling.
- **Board**: an orange outline shows where the chosen bombard can shoot, brighter where the shot does something.
- **Effects**: spells and blows play their animations in full again; on the published site most of them were cut short.
- **Colours**: a spent spark comes back to whoever starts the round next to its own tower.
- **Creatures**: one scale of health, from the giant (80) to the eagle (20). Whoever walks is sturdier, whoever flies or shoots is more fragile. Health, damage and steps change for almost everyone.
- **Lion**: roars after a blow too, if it has moved; 30 damage, without Assault.
- **Horse**: the Charge also gives +10 damage.
- **Angel**: instead of healing, it shields the friends next to it: 10 damage less from the next blow. A golden shield on the board shows who is covered.
- **Eagle**: 20 damage, and the Dive: +10 to towers.
- **Giant**: the Earthquake also pushes the enemies next to it 1 hex away, with the usual collisions and falls (not towers, nor other giants), and it ends the move, like a blow.
- **Giant**: before it moves, the board shows the hexes that will shake, who is pushed and where; then the ground shakes when it lands. The computer's giant announces its earthquake too. Next to an enemy, a click on that enemy is enough to shake it without moving. On a touch screen the first touch shows, the second one does it.

### Fixed

- **Giant**: after a first step with an earthquake, a second step promised another one that never came. Felling a tree alone no longer uses up the earthquake.

## 0.10.1 — 2026-12-31

### Added

- **English**, now the main language of the game: a browser set to Italian still gets Italian, every other one gets English. The title page has the two buttons to choose, and the choice stays.
- In English the tinctures have their heraldic names (*Or*, *argent*, *gules*, *azure*, *sable*, *vert*) and follow the figure: *Lion Or*, *Eagle Gules*.
- The page titles, the descriptions for search engines and the social preview are in English.

### Changed

- **Colours**: every coloured figure now carries a *spark*, a small version of the spell of its colour, which goes off by itself once a game: gules sets fire to the hex of the enemy, vert roots it and deals 10 more damage, sable deals 10 more, azure pushes, Or softens the first blow and survives the Abyss once, argent heals. In exchange every colour takes away a quarter of the health. It replaces the fixed bonuses and penalties.
- **Spells** no longer use up a unit: they are cast at any moment of your turn, with or without a unit chosen, and the only limit is the mana.
- **Giant**: its card and the hint say how the earthquake works, and the earthquake is no longer lost by casting a spell.
- **Towers** have 90 health instead of 120.
- **Battle screen** redrawn: one column for each house, red on the left and blue on the right, with its arms, its units and its mana. The spells are on the side of whoever is moving. On upright phones and tablets the houses become two banners above the board, and all the spells are in view.
- **Mana** stands out above the spells, and every spell carries its cost.
- **One ring under each unit**, in the colour of its team: it pulses under the unit that is moving and turns, dashed, under those you can choose.
- **Health** is written on every unit.
- **Damage preview**: the health about to be lost blinks in the bar, with the damage next to it and a skull for a fatal blow. It replaces the red labels.
- **Less text**: abilities and spells are read by opening the *i* on their card; on phones and upright tablets they all open in the same sliding panel. The hint no longer says whose turn it is, and from the second round it appears only when it says something the board does not show.
- **Touch**: the first touch on an enemy shows what the blow does, the second one strikes.
- **Phones**: at the first touch on an enemy the board moves closer to the blow, so that health and damage can be read, and goes back by itself afterwards. It never does so if you have chosen a zoom of your own.
- **End of the battle**: the scene fades to grey, and the result comes 0.7 seconds later. Losing against the computer shows the bored skeleton of the arms of Derry on a black shield, under a white flag, with the motto *Gaudium Derriense* (the joy of Derry), instead of the arms of the winner; a draw has its own arms too, with two clasped hands, three white feathers and the motto *Aequo Marte* (an even battle). Every helmet has a torse.
- **Computer opponent**: its blow is announced for longer before it lands.

### Fixed

- The column of the spells no longer moves by a pixel when a blow is announced.
- In the maps with a wall around them, the first line of the log showed `${G.URTO}` instead of the damage.
- The giant turns semi-transparent when a unit stands up to three rows behind it, so it no longer hides it.

## 0.10.0 — 2026-12-29

### Changed

- **Giant**: 60 health. It no longer strikes or answers: its Earthquake deals 20 damage to every enemy next to it, at every move, even if it stays where it is.
- **Lion**: new ability, the roar. If it moves and does not attack, the enemies next to it cannot move at their next move. It has its own sound.
- **Towers**: nothing damages them in the first round.
- **Eagle**: 20 health, and no more double damage to towers.
- **Griffin**: 40 health and 5 steps.
- **Horse**: 50 health. **Archer**: 30 damage. **Fusilier**: 40 health and 40 damage.
- **Push chief** (*capo di spinta*): it moves giants too, and a collision with the edge wall costs 20.
- **Spells** can be cast weaker than the shield allows, for less mana.
- **Colours**: gold takes away 1 step instead of 2; green gives 20 health instead of 10; black takes away 2 steps and no health; azure gives 1 step, with no penalty; silver gives back 10 health at every round, for 1 step less.
- **Plain shield**: a single large figure, and 8 units like the other shields instead of 6 with 20 more health.
- **Red Moors** (*Lande Rosse*): two pools of lava. They work like water: walkers stop, flyers cross, whoever is pushed in is out.
- **Island Lake** (*Lago dell'Isola*) replaces the River Ford: a lake to walk round, with a narrow island where only flyers can take shelter.
- **Temples and watchtowers** are always at the same places: a temple behind each side, the watchtowers in the middle.
- **The castle of each house** takes the place of its tower: a turreted palace, shaded and coloured in the house tincture.
- **Temples, watchtowers and trees** come from coats of arms: a classical temple, the tower of the Barbavara, and a fir.
- **Link preview**: redrawn with the lettering of the entrance page.

### Fixed

- The button back to the entrance page, in the shield editor, was too narrow for its text.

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
