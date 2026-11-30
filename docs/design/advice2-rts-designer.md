# RTS designer, round 2: answering mixed lines (2026-11-29)

## 1. Diagnosis
Street 5 is inf 42 | inf 23 + guns 11 | cav 29 against one block per type (screenshot: Inf 77, Cav 44, Cannons 22). There are four threats and three answers. Cannons are wanted twice, against the 42 and against the 23 in front. Targeting goes for the nearest enemy (`nearestIn`), so whatever you send into the centre spends itself on the infantry screen while the guns behind keep firing. The real problem is that you can't put two answers into one lane, in order. Mixed lanes are one way to do that. Depth is cheaper: a second answer that arrives later and reaches the rear rank.

## 2. Options

**A. Reserve hunts its prey (P3, trimmed).** *"Your reserve rides round and attacks the enemy it beats first."*
- Gesture: the same one swipe.
- Decision: the reserve becomes the planned answer to the rear rank, so you choose which type to hold back.
- On screen: the reserve curves round the lane edge to the guns, and a small prey icon sits on the reserve box.
- Cost: one targeting rule, no new UI.
- Streets 5-6: hold Cavalry back, guns left and Infantry right, then swipe Cavalry into the centre. It hits the 11 guns and leaves the 23 for later.

**B. Second line, planned (Total War depth).** *"Drop your reserve behind a block to make a second line; it steps in when the front line breaks."*
- Gesture: drag the reserve onto a lane in the line-up instead of swiping in battle.
- Decision: you can commit before the fight and stay calm, or keep the swipe for flexibility.
- On screen: a dashed rear rank in the lane, and the marker splits like the enemy's.
- Cost: one optional gesture, and it uses the existing auto-join.
- Pays for itself by removing timing stress. Streets 5-6: a planned two-rank answer to a two-rank column.

**C. Flank hits the rear (P6).** *"Win a side lane and your survivors charge the back of the centre."*
- Gesture: none.
- Decision: which flank you win fast now matters.
- On screen: the existing flank arrow lands on the rear rank, with a "FLANKED!" text.
- Cost: one targeting rule.
- Streets 5-6: on 5, beat the cav 29 quickly with Infantry and the survivors reach the 11 guns.

## 3. Recommendation
Use A + C. They share one rule: **"troops arriving from outside a lane go for the enemy they beat."** That covers both the reserve and flank survivors, so it is one idea with two uses. Add B only if the playtest shows the swipe's timing hurts on 5-6.

The one-new-thing-per-street curve is unchanged. The rule arrives with reserves on street 3, where the prey icon on the box teaches it, and pays off at 5-6 when the mixed column appears. The split marker should then say "send the reserve here".

**Cheapest test:** in `logic.js`, give units that come via `landReserve` / `sendLane` a target filter (prefer `beats[u.type]` in E, else nearest). That is about 10 lines. Run the bots on 5-6 with `lane:'need'` and compare win rates, then play street 5 once. The detour path is art polish later.

## 4. Must NOT add
**P2 Split and P4 two reserve moves.** Each adds a second real-time decision or drag maths during the battle. That is the "a little too chaotic" road. The reserve works because it is *one* swipe; keep it one.
