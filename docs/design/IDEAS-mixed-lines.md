# Ideation brief: answering mixed enemy lines (Producer, 2026-11-29 08:56)

## Owner's playtest of the current build (art, animation and sound are in)
"Wow, it's actually pretty fun to play. It's challenging but manageable up to the point where I face the mixed lines.
It's hard to counter because I can't make my own mixed lines. Ideate with relevant subagents and figure out some ways to
evolve the game to keep the core experience but also account for mixed lines. Also, the reserve mechanic is pretty
interesting."

## The game as it plays now (see CURRENT-GAME.md and BRIEF-harder-battles.md in this folder for detail)
- March up a street steering under signboard gates to recruit Infantry, Cavalry, Cannons (gates come from "Your gates",
  a set the player grows by adding one gate after each street).
- Rule: Infantry beats Cavalry, Cavalry beats Cannons, Cannons beat Infantry.
- Line-up, flat top-down, three lanes: the player's army is always exactly three blocks, ONE PER TROOP TYPE; drag to
  swap blocks between lanes. Markers per lane: STRONG / EVEN / WEAK, plus "outnumbered".
- From street 3: reserves. Two blocks go in the line, one waits in a reserve box; the enemy column nobody faces is OPEN
  and holds 3 s before turning inward; ONE swipe per battle sends the reserve to a lane (arrives 1.5 s later); if never
  sent it joins the centre at 7 s.
- Battle about 10 s, every soldier drawn; lanes fight separately; survivors of a won flank run to help the centre.
- From street 4: fog (one enemy column shown in advance; scouting costs 2 Infantry to reveal more; all revealed on arrival).
- Streets 5-6: one enemy column is MIXED (e.g. Infantry 23 in front with Cannons 11 behind), shown with a split marker.
  The player cannot build a mixed lane, so there is no clean answer; the reserve is the only tool.
- Enemy sizes are fixed per street; a bigger army is simply better; no strength numbers on screen.

## Constraints that still bind (owner's words through the project)
"easy to play and simple enough to understand"; calm and readable (a variant was rejected as "a little too chaotic");
the player must always see why they won or lost; one thumb, portrait, about 3-5 minute runs; no lane-shooter clone;
keep the pillars (gates you add, three troop types, Williamsburg streets + Town Crier, ink-and-paper look).
The owner likes the reserve mechanic: build on it rather than around it.

## Producer's seed ideas (improve, replace or reject)
P1. Stack: drag one of your blocks ONTO another to make your own mixed lane (front rank / rear rank); the lane you
    vacate becomes OPEN on your side. Front screens rear, as it does for the enemy.
P2. Split: tap a block to split it in two halves that can go to different lanes (alone or stacked).
P3. Reserve flanking: a reserve sent in arrives on the FLANK of that lane and can reach the enemy's rear part directly
    (cavalry reserve rides round the infantry screen to the guns), so the reserve becomes the designed answer to a
    mixed column.
P4. Two reserve moves from street 5 (or the reserve may be split in two).
P5. Combined-arms gates in "Your gates": a sign that recruits two types at once, or an "attachment" sign (e.g. a gun
    section that always deploys behind your Infantry).
P6. Flank-turn rule made central: win a neighbouring lane and your survivors hit the mixed column's rear part first.

## What I need from each adviser
1. Diagnosis in two or three sentences: why exactly is a mixed enemy column so hard under the current rules (use the
   real numbers in src/data.js and how mixed columns fight in src/logic.js / src/game.js), and is "let the player make
   mixed lanes" really the right fix or a symptom of something else?
2. Three distinct options to evolve the game, each with: the rule in one sentence a ten-year-old could follow; the
   gesture on a phone; what decision it creates; how it shows on screen (markers, how the fight looks); how it uses or
   extends the reserve; what it costs in complexity (new rules, new UI), and what it should replace or simplify to pay
   for itself; how it changes streets 5-6 specifically.
3. Your recommendation (one option or a small combination), where it is introduced on the six-street curve (one new
   thing per street), and the cheapest way to test it in the current build.
4. One thing that must NOT be added, with the reason.
Keep it under 550 words. Do not edit project files other than your own notes file.
