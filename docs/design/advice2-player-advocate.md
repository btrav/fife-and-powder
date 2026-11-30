# Player advocate, round 2: mixed columns

## 1. Diagnosis
The rear part of a mixed column shoots from the very first second. Cannons have no maximum range (`BT.art` has only `minRange`), so the 11 rear guns fire over the 23 Infantry while my riders are still fighting that Infantry. Whatever block I send, one of the two parts counters it, and both parts hit it at once. The marker then shows WEAK | STRONG with no overall verdict. Street 5 also has two Infantry-front columns (42 and 23+11) against my one Cannons block, so the numbers leave no clean answer even before the mixing. So the owner's frustration has all three causes, in this order: an unclear marker, unfair numbers, and only then the missing tool. Letting the player build mixed lanes treats a symptom. What a casual player needs is a mixed column that reads as a sequence: beat the front, then the back.

## 2. Options
**A. Front first (no new verb).** Rule: "The back of a column can't fight until the front breaks." Gesture: none. Decision: counter the front, and plan what fights the back. Screen: a stepped marker "① ! → ② ✓"; the rear part waits drawn in grey, then darkens when the front breaks. Reserve: it becomes the natural second wave. Cost: one rule. It replaces the contradictory split marker. Streets 5-6: they become solvable puzzles. Also retune street 5 so it has only one Infantry front.

**B. Reserve hits the back (P3+P6, same swipe).** Rule: "A reserve sent into a mixed lane goes round and hits the back part." Gesture: the existing single swipe. Decision: which lane, and when (after the front is engaged). Screen: the reserve arcs along the lane edge to the rear rank, with a short dotted path preview while dragging. Cost: one routing rule, only in mixed lanes. Streets 5-6: this is the player's own mixed lane, built in time rather than in space.

**C. Stack in line-up (P1, via the reserve only).** Rule: "Drop your reserve on a block and it marches behind it." Gesture: drag the reserve box onto a lane block. That needs a new drop target, because dropping on a block currently swaps. Decision: plan the mix now, or keep the swipe for later. Screen: two-rank block with a single marker. Cost: it collides with the swap gesture, and it removes the in-battle swipe that the owner likes.

## 3. Recommendation
**A + B together, at street 5**, as one lesson: "mixed column: beat the front, your reserve takes the back." It adds no new gesture and no hidden information, and it builds on the reserve. Street 5: one mixed column with a clean front counter available (fix the numbers). Street 6: the same idea, larger, with no new rule. Cheapest test: in logic.js, hold a column's rear part (no fire, no advance) until its front part is gone. Make a committed reserve target the rear part of a mixed lane. In game.js, draw the stepped marker. Then rerun the bots on streets 5-6 and give the owner a phone build to play.

## 4. Must NOT add
**P4, a second reserve move (or splitting the reserve).** A second real-time input is exactly what made Variant B "a little too chaotic". It also turns the reserve's one clear choice into timing juggling. P2 (splitting) is close behind: halving numbers is mental arithmetic and fiddly with one thumb.
