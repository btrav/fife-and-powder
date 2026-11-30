# RTS designer notes: harder end-of-street fight (2026-11-28)

Diagnosis in one line: the line-up is easy because an all-green line almost always exists (street 2: 25 Infantry vs 8 Cavalry). The fix is not to hide the answer. It is to make sure there is no perfect answer, so the markers show a trade-off.

## 1. What survives the shrink
- **Total War.** Carries over: *deployment on ground* (T3) and *win a flank, roll up the centre*. The build already plays flanks first, then the centre ("Flank won! On to the centre"), so this is half built. Does not survive: formations, facing and unit-by-unit control. They need a big screen and constant input, and they make the game more chaotic.
- **Age of Empires.** Carries over: the *counter triangle* (already the core) and *build-order commitment*: what you draft decides what you can field (A2, later). Does not survive: the villager economy and scouting. Both are long-horizon management, and in a 3-minute run a hidden column (A1) only gives you a loss you couldn't read.
- **Command & Conquer.** Carries over: *combined-arms columns* (C1, late streets only) and *one support power* (C2, later). Does not survive: base building and tech trees. The march through gates already does that job, and a second build layer adds a second game.

## 2. Verdicts
| Idea | Verdict | Reason |
|---|---|---|
| T1 Reserves | later | Duplicates the existing swipe-to-help; adds timing pressure |
| T2 Morale/routs | keep (folded into flank bonus) | Fast flank wins should matter; show it, don't explain it |
| T3 Terrain | keep | One static, readable rule; matchup vs ground; Williamsburg flavour |
| T4 Enemy redeploys | drop | Feels like a coin flip; undoes your planning |
| A1 Scouting | drop | Losses you can't read break the planning promise |
| A2 Upgrades in draft | later | Good, but a draft change, not a fight fix |
| A3 Boom/rush supply | drop | Payoff too far away to read |
| C1 Mixed columns | later | Strong for streets 5-6 once the triangle is learned |
| C2 Support power | later | Fine one-tap fun; test after the package |
| C3 Enemy reinforcements | drop for now | Needs T1; punishes without warning; drifts toward Variant B |
| S1 Markers off | drop | Keep the markers honest instead; hiding them hurts "easy" |
| S2 Split troops | drop | Fiddly drag maths on a phone |
| S3 Unequal columns | keep | Data-only change that kills the perfect line |
| S4 Real street 1 | keep | Two tiny columns teach that a wrong lane loses |

## 3. Package (one new rule: terrain)
1. **Lopsided enemy (S3, no new rule).** *"The enemy puts most of its men in one column."* The counter-type block is now too small for the big column, so you choose: send the right type and lose narrowly, or send your biggest block of the wrong type. You also choose which lane to give up. On screen: the column sizes you already see, plus a line where at least one marker is always WEAK. Echoes AoE: a hard counter in small numbers loses to mass.
2. **Flank roll-up (T2-lite, tuning of existing behaviour).** *"Win a side lane and your survivors charge the centre from the side and hit harder."* A cheap fast win on a flank can pay for a weak centre, so where you lose matters, not just how often. On screen: the existing green flank arrow, made bigger, with a short "FLANKED!" stagger on the centre. Echoes the Total War flank charge and rout.
3. **One ground feature per street (T3, the one new rule).** *"Each street has one spot that helps one troop type: a fence for Infantry, a rise for Cannons, a green for Cavalry."* The best ground and the best matchup now point to different lanes. On screen: one inked icon in the lane, and a marker that counts it (e.g. EVEN becomes STRONG when the right type is on the ground). Echoes Total War deployment.

**How they interact.** S3 means you can't win all three lanes. Flank roll-up tells you which loss you can afford: give up a side and you lose the roll-up. Terrain shifts which lane is cheap to win, and it changes every street, so no line works twice. The markers stay on and stay true. They now show a trade-off, not the answer.

## 4. Street 1
Two green cannons with empty flanks give no decision at all. Instead, use two small columns: left Cavalry 4, right Cannons 2 (slow first shot kept), with Infantry and Cavalry gates. A swapped line loses one flank, but the other flank's roll-up still wins narrowly, so street 1 teaches the roll-up gently. No terrain until street 2.

## 5. Where I disagree with the producer
- T1 + C3 as the core means two new rules plus real-time timing. That is the "chaotic" direction the owner rejected, and the existing swipe-to-help already covers "a choice during the fight". Make the plan the decision and let the battle pay it off.
- S1 (markers off) makes the game harder by hiding information, not by asking a better question. With S3 in place the markers stop being the answer, so keep them.
- Terrain is right, but as the *only* new rule, not as flavour on top of reserves.

## 6. Cheapest test
1. Edit `stages` in `src/data.js` only (no code): concentrate streets 2-4. Example for street 2: `cav 4 / inf 22 / art 2`, so the Cannons-vs-Infantry counter is too small. Play it and ask "did I hesitate?"
2. Raise the damage bonus for flank survivors joining the centre (one constant) and add the "FLANKED!" text.
3. Only if 1+2 feel right, add terrain: one icon, one multiplier, and the marker update.
