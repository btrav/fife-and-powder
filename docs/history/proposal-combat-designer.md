# Proposal: the Field at the End of the Street (combat designer)

**Core idea.** The march stays the planning half. The battle becomes 8-15 s of real fighting where the triangle comes from *how each type moves and shoots*, not from a hidden multiplier. The player's one action: **tap to send the Cavalry charge** (one tap, once per battle).

## Layout
Both armies are drawn mark for mark (1 mark = 1 soldier). Enemy at top, player at bottom, about 70% of the screen apart. Each side uses the same formation: **Infantry** in a packed front line, **Cannons** in a row behind it, **Cavalry** waiting on the two wings.

## How each type fights (what you watch)
| | HP | Attack | Kills well | Kills badly |
|---|---|---|---|---|
| Infantry (circle) | 1 | musket, range 45% of field, 1 dmg every 1.5 s, walks forward slowly | Cavalry riding through its range | Cannons: they sit out of range while the line walks into fire |
| Cavalry (triangle) | 2 | melee, crosses field in ~1.5 s, 2 dmg every 0.5 s, goes for the nearest cannon | Cannons: guns cannot fire inside 15% range, so a rider on a gun is safe | Infantry: shot on the way in, bayonets fight back |
| Cannon (square) | 4 | ball every 2.5 s, whole-field range, rolls straight and kills the first 3 it passes | Infantry: packed ranks, so each ball cuts a visible lane | Cavalry: fast, spread, then too close |

Enemy Cavalry charges at a fixed time, flagged 1 s ahead (a flag over the wing). Your Cavalry waits until you tap, and charges by itself at 8 s if you never tap. The choice: go early to silence their guns before they cut your line, or wait until your muskets and guns have thinned their Infantry, which would shoot your riders. If you have no Cavalry, the button is grey. That is the draft talking.

## Win rule
**Last side standing.** Soldiers move forward until everyone is in contact, so a fight ends by about 15 s. No strength number. Survivors are exactly the marks still standing, and they march on. The enemy is fixed per stage (rolled at run start, never scaled to you), so a bigger army is simply better.

## Enemy preview and gates
Each street shows its enemy from the first step: a banner of three icons with counts (e.g. Market Square: 18 Inf, 6 Cav, 3 Cannons), and the real enemy formation sits at the street's end, growing closer. Gate reasoning becomes "their biggest block is Infantry, take Cannons", plus "I need some Cavalry for their guns". A mix wins because each enemy block needs its own answer. The draft screen shows the next enemy's mix, so you draft toward it.

## Numbers to start from
The stats above, and **gate values shrink** so the marks stay countable: Infantry +3 to +6, Cavalry +2 to +4, Cannons +1 to +2 (a gun is worth roughly 4 soldiers). Enemies run from about 12 marks (stage 1: 4 Cannons, 8 Inf) to about 70 (stage 6). Draw at most about 150 marks per side. Target: a matched army of the same size wins with about 50% left; a one-type army of the same size loses.

## Screen: show / do not show
Show the marks, cannonballs as short streaks, musket puffs, a small icon+count per type on each side counting down, the CHARGE prompt, and a 1 s cavalry flag. Do not show "x2", strength totals, AHEAD/BEHIND bars, floating damage numbers or a kill counter.

## March
Nothing fights during the march. Its job is reading the enemy and choosing gates. A lane shooter there would turn this back into the clone.

## One battle, second by second (you: 20 Inf, 6 Cav, 3 Can; enemy: 16 Inf, 4 Cav, 4 Can)
- 0 s: lines form. 1 s: both sides' guns fire and balls cut lanes through both Infantry lines (-3 to -5 each).
- 2.5 s: the enemy Cavalry flag goes up. 3.5 s: their riders charge and your musket line drops 3 of 4; the last one dies on a gun.
- 4 s: guns fire again. Your line walks into range; muskets pop and enemy Infantry thins.
- 6 s: you tap CHARGE. Riders sweep the wings, lose 2 to the remaining muskets, and 4 reach the guns.
- 7-9 s: enemy guns fall silent one by one. 9-12 s: the Infantry lines close and the bigger one wins.
- 12 s: last redcoat falls, then a 1 s tally: "You keep 11 Inf, 3 Cav, 3 Can."

## Biggest risks and cheapest tests
1. **Chaos: the player can't say why they lost.** Test: a headless sim plus 4 still frames per fight. Show 3 people and ask "what killed your Infantry?" Pass if they name the type.
2. **Charge timing doesn't matter** (always tap at once, or it never changes the result). Test: sweep charge time 0-8 s over 20 enemy mixes in the sim. Pass if the best time varies by mix and best vs worst differs by at least 20% survivors.
