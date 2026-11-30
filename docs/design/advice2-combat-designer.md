# Combat designer, round 2: answering mixed lines (2026-11-29)

## 1. Diagnosis
In `logic.js` a mixed column is two blocks in one lane: the front part sits in front and the rear part stands one block-depth plus 10 px behind it. The key is how each type picks its target:
- **Cavalry** go for the nearest enemy, so they ride into the screen. Against Infantry 23 in front of Cannons 11 (street 5), your riders hit the infantry, which shoot riders at 0.62 per volley, and never reach the guns.
- **Infantry** spread their fire over whatever is in range, so they hurt the rear only partly.
- **Cannons** aim at a random enemy, so they are the only type that touches both parts.
- **A reserve that lands** forms a wing beside your block and also picks the nearest enemy, so it hits the front too.
- Meanwhile the rear guns shell the lane every 3 s.

So the counter to the rear part can never reach it. The problem is **access, not composition**. A player-made mixed lane would hit the same nearest-target rule: your rear half would also fight their front. Making mixed lanes is a symptom fix.

## 2. Options
**O1. Flank reserve**
- **Rule:** "Your reserve goes round the side and hits the back of the column."
- **Gesture:** the existing reserve swipe.
- **Decision:** reserve to the mixed column's rear, or plug the OPEN lane.
- **On screen:**
  - A curved arrow round the lane edge when the reserve is sent.
  - The reserve chip reads "→ back".
  - Reason line: "Your cavalry rode round to their guns".
- **Simulation:** a landed reserve gets `flank=1`. Its target choice is limited to the last living part of the lane, and to the whole lane once that part is gone. Cavalry already ride at their target. Guns cannot fire inside 65 px, so a cavalry reserve that reaches them is safe from them.
- **Cost:** one rule and one arrow. Nothing new to tap.
- **Streets 5-6:** the mixed centre has a designed answer. A Cavalry reserve of about 15 or more should clear 11 guns in about 3 s. Sent at 0.5 s, it lands at 2.0 s.

**O2. Stack (P1)**
- **Rule:** drag a block onto another to stand one behind the other.
- **Gesture:** drag-onto, which clashes with drag-to-swap.
- **Decision:** concentrate, or cover a lane.
- **Cost:** high.
  - Your side can have two OPEN lanes.
  - Six markers instead of three.
  - The rear part needs its own targeting rule anyway.
  - It breaks "one block per type", the most readable thing on screen.

**O3. Flank turn central (P6)**
- **Rule:** "Win a lane next door and your survivors hit the back of the next column."
- **Gesture:** none; it is decided at line-up.
- **Decision:** put your fastest win next to the mixed column.
- **Simulation:** the same `flank` flag, set in `sendLane`.
- **Cost:** zero UI. It reuses the existing turn-inward.
- **Streets 5-6:**
  - **S5:** Infantry beating the right-hand Cavalry 29 then hits the guns from behind.
  - **S6:** Cavalry on the right Cannons 10 win fast and ride on to the centre guns.

## 3. Recommendation
**O1 + O3 as one rule: "anything that joins a lane from the side hits the back of the column first."** It is one rule with two uses (the reserve and winning flanks) and one code path (target the last living part).
- **Where on the curve:** street 5 teaches it together with the mixed column. They are one idea, a threat and its answer. Caption: "Mixed column: hit it from the side".
- **Streets 1-4** are unchanged, because the rule does nothing without a rear part.
- **Numbers:** keep the S5 and S6 columns. Tune only if the bots below miss.

**Cheapest test: add a flag in `logic.js` and run the 200-run bots.** Compare the current build against the flag build, and add a `resMix` bot (reserve to the mixed lane at 0.5 s).
- **Targets:** smart S5 71% → about 80%, S6 65% → about 75%. resMix should not beat resNeed by more than 10 points, so the reserve stays a choice.
- **Check S3-S4:** they should be identical.
- **Read the reason lines** in 20 S5 losses: each should name a lane, not "cavalry beat infantry".

## 4. Do not add
**Player stacking or splitting (P1/P2).**
- They double the markers.
- They make the drag gesture ambiguous.
- They create OPEN lanes on your own side.
- Under nearest-target rules they would not even work without the flank rule.

The flank rule alone gives the answer while keeping one block per type. Also skip a second reserve move (P4): two real-time inputs is how variant B became chaotic.
