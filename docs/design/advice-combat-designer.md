# Combat designer notes: harder end-of-street fights (2026-11-28)

## 1. Diagnosis (from data.js / logic.js / game.js; read only, no sims run)
- Your army always forms **exactly one block per type**, so the line-up is one of only 6 orderings. The enemy columns contain all three types on streets 2, 3, 4 and 6, so **a line with three STRONG matchups exists on 4 of 6 streets**. Street 5 (inf/art/inf) still allows STRONG-STRONG-EVEN with no WEAK. Street 1 has one column. **So 6 of 6 streets have a line with no WEAK.** The markers spell it out.
- After the line is set, the fight comes down to **type matchup times block size**. The marker ignores numbers: 4 cannons marked STRONG against 12 infantry can still lose. Armies outnumber the enemy by a wide margin (screenshot: 38 soldiers against 23; by rough worth about 47 against 31, about 1.5x). Winners then turn inward automatically (`joinLane`), so three STRONG wins snowball.
- **The swipe hardly changes outcomes.** It is unlimited, moves a whole block one lane, and the auto turn-inward already does that job. Its only real use is leaving a lane early, and that frees the enemy column there. In a three-STRONG line it does almost nothing. (Reasoned from the code; check 3 below measures it.)
- **Verdict:** the puzzle is the main problem (too few orderings, always solvable). The numbers are second (the enemy is too small). There is no decision after FIGHT because nothing is ever scarce.

## 2. Ideas
| Idea | Verdict | Decision it creates | Legibility risk |
|---|---|---|---|
| T1 Reserves | **keep** | which lane goes uncovered; when to commit | low (you watch it run in) |
| T2 Morale/routs | later | win one lane fast | medium (hidden break point) |
| T3 Terrain | later | best ground vs best counter | high if the percentages are hidden |
| T4 Enemy redeploys | drop | guessing | high |
| A1 Scouting | drop | troops vs information | breaks "see why I lost" |
| A2 Draft upgrades | later | build identity | low, but it is a draft change, not a battle change |
| A3 Boom/rush | drop | invest now | hard to read |
| C1 Mixed columns | later | which threat to answer | medium (blurs the triangle) |
| C2 Support power | later | aim and timing | second button, risks the chaos B had |
| C3 Enemy reinforcements | **keep** | the reason to hold the reserve | low if signalled |
| S1 Markers off | drop | none, only a memory test | raises it |
| S2 Split troops | drop | allocation | fiddly |
| S3 Unequal columns | **keep (as tuning)** | what to give up | low |
| S4 Real street 1 | **keep** | first real matchup | low |

## 3. Recommended design (three changes)
**A. Two up, one back (streets 3 to 6).** Two blocks go in the line; the third waits behind the centre as the reserve. One enemy column is always unopposed (marked OPEN). An unopposed column **holds its ground for 4.0 s** (a drum ticks) and then turns inward like any winner. Committing the reserve takes **one swipe up a lane, once per battle**. The reserve arrives **1.5 s** later whatever its type. This **replaces** the free sideways swipe. Every line now leaves one lane open, so every line has a cost.

**B. Enemy reserve (C3).** At line-up an enemy reserve card shows its **type and count**. At **4.0 s** a drum and a flag mark its lane: **the lane where the enemy has the fewest men left**, which is a stated rule. It arrives at **5.5 s**. The tension: use your reserve on the open lane before 4 s, or keep it for the flag.

**C. Numbers (estimates, to tune by bot).** Main columns L / C / R, then the reserve:
- S1: Cav 4 / Cannons 2 (first shot 1.8 s) / none
- S2: Cav 10 / Inf 14 / Cannons 4
- S3: Inf 22 / Cav 14 / Cannons 5, reserve Cav 8
- S4: Cannons 7 / Cav 16 / Inf 28, reserve Inf 14
- S5: Inf 28 / Cannons 9 / Inf 28, reserve Cav 14
- S6: Cav 24 / Inf 40 / Cannons 11, reserve Cav 18

Target: enemy worth about 0.9x a typical army from street 3 (it is about 0.65x now).

**One battle, street 4.** Army: Inf 40, Cav 18, Cannons 9. The line is Cav on the left against the guns (STRONG), Inf in the centre against the cavalry (STRONG), the right lane OPEN against 26 infantry, and the Cannons in reserve. The card reads "Reserve: 14 Infantry".
- 0.35 s: the cavalry charge the guns.
- 1 s: centre volleys begin, and the right-hand drum starts ticking.
- 2 s: the player sends the cannons right.
- 3.5 s: the guns arrive and balls roll through the packed ranks.
- 4 s: the enemy flag goes up on the left, where its guns are nearly gone.
- 5.5 s: 14 fresh infantry hit the tired cavalry (WEAK), and the left lane falls.
- 8 s: the right lane is won; the gunners turn inward and hit those infantry.
- The fight is won narrowly.

If the player had held the cannons for the flag, the 26 open infantry would have swamped the centre at 4 s. A first-time player can say either story in one sentence.

## 4. Markers and street 1
Keep the markers on every street. With an open lane they no longer solve the fight, and they keep losses explainable. Add OPEN on the uncovered lane and a type icon on the enemy reserve card. After the battle, show one line built from `kills` / `joins`, for example "Their reserve Infantry broke your Cavalry". Street 1: use S4 (above), with no reserve. Street 2 also has no reserve.

## 5. Likely failures and cheap checks (200 bot runs each, same drafts and seeds)
1. **One reserve play dominates** and the decision collapses into a fourth slot. Compare bot A (commit to the OPEN lane at 0 s), bot B (commit to the flag lane at 4 s) and bot C (best of both). If A or B wins **10 or more points** more often on every street, change the hold time (3 to 5 s) or the reserve size.
2. **Snowball losses that feel unexplained.** For the best-play bot, record win rate per street (target: S3 85%, S6 55 to 70%) and the army carried forward. Also record the share of losses where a lane marked STRONG fell first. If that is over 30%, the marker is lying about size: retune the numbers or add a size cue. Also measure the old swipe: bot with swipe against bot without, on the current build. If the difference is under 5 points, it confirms the diagnosis.

## 6. Where I disagree with the producer
- **S1 (markers off): no.** The markers are not the cause; the 6 orderings are. Removing them only takes away legibility.
- **T3 (terrain) now: no.** Hidden percentages go against "see why I lost". Bring it in later as a visible feature with a plain effect.
- **T1 needs the hold rule.** Without the 4 s hold on an unopposed column, the open column piles in at 0 s and the reserve is just a fourth slot.
- **C3 lane: a stated rule, not chance.**
- **The free swipe should go.** Two real-time inputs is the start of B's chaos.
