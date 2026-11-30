# Proposal: Creative Director — "Take the Street"

## 1. Identity
Fife & Powder is the only game where you build your own road through Colonial Williamsburg by drafting the town's trades as gates, then march a mixed militia of three troop types into enemy formations you can read at a glance. The mix you recruited decides how each street is won.

**What the toy threw away:** the draft, troop types, named streets, the Town Crier and the woodcut look. **The one thing that made it read as a clone:** the faceless red horde. Once the enemy has no type, your mix stops mattering, gates shrink to "+N", and a KILLS counter becomes the goal.

## 2. Direction
- **The march and the fight are one scene.** Each street alternates gate pairs and enemy *formations*. There is no separate number comparison at the end.
- **Formations are blocks of one type**, drawn as woodcut pieces (a line of redcoats, a troop of dragoons, a gun battery). They hold the left or right side of the street with their count printed on them. A street mixes 2-3 of them.
- **Each type fights in its own visible way.** Infantry fire volleys straight ahead. Cavalry ride out of the column and hit the nearest block. Cannons send a ball long range ahead of the column. A drag left or right chooses which block you engage.
- **One visible rule:** each of your soldiers knocks down one enemy figure. If it is the type that beats them, it knocks down two. Where a formation reaches your column, the two sides trade figures one for one. You see your men fall, so you can see why you lost.
- **The draft builds the street.** Your deck's cards are the buildings along the road, and a gate is that building's doorway (Horse Fair, Printing Office). Drafting the Powder Magazine puts it on the next street.
- **The Town Crier reports your street.** Its headline is your result ("Market Square held: 24 dragoons turned back"), followed by the existing verified lesson. No new history.
- **Rejected:** hidden Stratego pieces, because they break "I can see why I lost". A town map, because of scope; maybe later as a between-stage screen.

## 3. Thirty seconds of Market Square
0s: The street opens. Ahead on the left is a block of dragoons marked "Cavalry 20". On the right is a battery marked "Cannons 8". My column has 15 blue Infantry and 20 gold Cavalry.
4s: Doorways come up: Tavern Recruiting +7 on the left, Saddler's Shop +5 on the right. My thumb slides left and the blue file grows.
9s: The dragoons trot in. I hold left. Blue volleys hit them and two horsemen fall per shot, which I can see. Their count drops 20, 14, 6.
14s: I swing right. My gold riders peel off at the battery and the guns topple. A ball still lands in my blue file, and three men fall.
20s: Two more doorways, then the last block: mixed infantry at the square's end. My cannons open up.
28s: The square is clear and the broadside slides in.

## 4. Pillars in those 30 seconds
1. **Draft:** the doorways are cards I chose, and the Saddler's Shop is there because I drafted it.
2. **Types:** each block is beaten by a different file of mine, and I can see it.
3. **Williamsburg:** a named street, buildings named for trades, and the Crier's report.
4. **Woodcut:** the blocks are broadside figures on an ink street.
5. **Simple:** one drag, one rule, about 30 s per street, so about 3 minutes a run. More troops simply means more fire.

## 5. Do NOT
- No one-colour horde and no endless spawning. Every enemy is a typed, counted block.
- No KILLS score, and no tracer streams as the reward. The reward is the street taken.
- No bare-number or multiplier gates on an empty road. Every gate is a named, typed building.

## 6. Smallest playable change to the current build
Keep the gates, draft, stages and quiz. Replace the 1.5 s comparison with **two typed enemy blocks**, one on each side of the last stretch of the street, drawn as rows of figures that advance. While your column is opposite a block, it removes figures at a steady rate, one per soldier per volley and two for the counter type. Contact trades figures one for one. Remove the enemy scaling from `data.js`. All three types can shoot the same way for this test. The test is whether choosing which block to face, using the mix you drafted, feels like Fife & Powder.
