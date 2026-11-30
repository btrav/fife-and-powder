# Proposal: "Choose the street, form the line" (board-game designer)

## Ideas considered
- **Two streets per stage (Risk-style choice of fight). KEEP.** Rule: "Pick the street whose enemy you'd rather fight." Decision: which enemy mix suits my army and my deck. Time: 1 tap, on the draft screen. On screen: the enemy you chose stands at the top of the street the whole march.
- **Know the next enemy when drafting. KEEP** (already a pillar). Both streets' mixes sit above the three cards, so the card you take is aimed at the street you will take.
- **Form your line (left / centre / right). KEEP. This is the core.** Rule: "Each of your three troop blocks fights the enemy column in front of it; the type that beats the other counts double." Decision: you rarely have a counter for every column, so who do you put where, and which column do you give up? Time: 2-3 s, drag one block onto another to swap, then FIRE. On screen: three separate clashes, with each counter soldier dropping two enemies.
- **Flanks then centre. KEEP (rides on the line).** Rule: "Whoever is left standing on the flanks runs to help in the centre." The battle becomes a short story: flanks clash, survivors pour inward, centre decides. You can see why you lost: "my right flank broke and their riders swamped my centre".
- **Stratego hidden pieces. HOLD.** Guessing goes against "I can see why I lost", and scouting needs either gate conditions (rejected before) or a fourth troop job.
- **Reserves. HOLD.** A tap-to-commit reserve during the battle is the best real-time add-on later, but not before the line reads cleanly.
- **Fortification only Cannons break. HOLD.** A fourth rule; maybe a single redoubt at Governor's Palace once the triangle is learned.

## The run (6 streets, about 3 min)
1. College Landing: one enemy column (Cannons) in the centre, no line screen; the gates teach "Cavalry beats Cannons". March about 18 s, battle 4 s.
2. Stages 2-6, each about 30 s:
   - **PLAN 1 (about 5 s):** draft screen = two streets on top (each shown as three coloured columns with counts), three cards below. Tap a street, tap a card.
   - March about 15-18 s: gates add troops by type; the chosen enemy's three columns stay visible at the far end of the street.
   - **PLAN 2 (about 3 s):** the march halts, your army snaps into three type blocks facing the enemy's columns. Each pairing shows a green or red crossed-sabres marker that updates live as you swap. Tap FIRE.
   - Battle about 5 s, every soldier drawn and every hit animated. Survivors march on.
- Enemy counts are fixed per street and never scale with your army.

## Worked example (Market Square)
Army: Infantry 30, Cavalry 30, Cannons 5. Enemy: Cavalry 25 | Infantry 15 | Cavalry 20.
- Naive line (Cavalry centre): Infantry crushes the left, and the right is cavalry against cavalry, but in the centre 30 Cavalry meet 15 Infantry that count double: a dead heat, the centre empties, and the line is ragged.
- Planned line: Infantry left (60 vs 25, about 17 survive), Cavalry right (30 vs 20, 10 survive), the 5 Cannons sacrificed in the centre (10 vs 15, 5 enemy Infantry left). Then 27 survivors run into the centre and sweep the 5. On screen: the guns go down, then blue and gold pour in from both sides.

## Information shown
- Draft: both streets' full mixes.
- March: the chosen mix, plus your three counts.
- Line: win or lose markers per column, not numbers.
- After the battle: a 1 s replay strip showing each column's result.

## Riskiest rule
Flanks-run-to-centre. Teach it without text at Market Square: the first line screen opens with one losing pairing pulsing red and a ghost thumb dragging the swap. The first battle runs the flank-to-centre charge in slow motion with arrows on the ground. Stage 1 has only a centre column, so the centre is already "where it ends".
