# Fife & Powder: game design review (after M1.3 playtest)

## 1. Diagnosis

**No real-time elimination.** You never fight during the march. The whole battle is `BATTLE_COUNT = 0.6` s: two numbers count down and your dots shrink by a fixed percentage. The enemy is not soldiers. It is one red bar ("REDCOATS / Infantry 81"). There is nothing to aim at, nothing dies one at a time, and you have no say once the bar arrives. The reference ads work because every shot removes one visible body, the horde keeps coming, and the boss's number drops as you hit it.

**"10 cannons vs 12 infantry" and still losing.** I found no bug in `logic.js`; the rules do what the contract says. What hurts is how they are shown, plus a hidden rubber band:
- When you lose, the red bar counts down to *enemy minus your strength* (`game.js` 1716) and stays there during the hold. If you were 12 short, the last thing on screen is your army gone and a bar reading "Infantry 12". That looks like 12 infantry beat you. They most likely saw this, the leftover gap, not the enemy's size. Look here first.
- Enemy strength is `base + 0.85 × your army` (`data.js` 49–64). Bringing more soldiers makes the enemy bigger, and the player is never told.
- A "strong mix" is weak under this rule. Against Infantry, only Cannons count 2. Infantry and Cavalry count 1, and each of them also adds 0.85 to the next enemy. Example: 30 inf + 20 cav + 10 cannons = 70 strength. At stage 3 with 30 carried in, the enemy is 58 + 26 = 84, so you lose by 14.
- Survivors are cut by a percentage, so you start every stage far behind (the draft shows "You 32 / 72"). The army never feels big.
- Drawing stops at `MAX_DOTS = 60`. Past that, a bigger army doesn't look bigger.
- Ties lose (`strength > enemy`). The stage-2 defeat screen reads "You 67 vs Enemy 67".

**One-type enemy.** With one type per stage, the answer is printed in the HUD ("bring Cannons"). The stage turns into "take the right-colour gate", and there is no reason to have a mix, which is exactly what the owner tried. Real armies are mixed, so a pure-type horde also reads as fake.

## 2. Recommendation: "Volley Lane"

Your column marches up the street and **fires on its own**. Mixed redcoat waves come down toward you. You still only drag left and right.

**What the types do in real time (the triangle becomes something you can watch):**

| Yours | Behaviour | Kills best |
|---|---|---|
| Infantry | Every man fires 1 shot/s straight ahead, mid range, 1 damage | Cavalry: they charge into musket range and drop |
| Cannons | 1 shot every 2.5 s, long range, splash radius ~3 men | Infantry: they march in dense blocks |
| Cavalry | Don't shoot. When an enemy gun is in range, 2–4 riders ride out, destroy it, and come back | Cannons: guns sit at the back, out of musket reach |

| Enemy | HP | Behaviour | Threat |
|---|---|---|---|
| Infantry | 1 | Slow dense blocks | Each one that reaches you takes 1 of yours |
| Cavalry | 2 | Fast, rides at your cannons | Takes 2 of yours (cannons first) |
| Cannon | 4 | Stays at the back, fires every 3 s | Each hit kills 2 of yours |

**Stage, second by second (about 30 s; 6 stages is about 3 min):**
- 0–2 s: banner. Scout strip shows the wave mix as icons ("mostly foot, some horse").
- 2–10 s: gate rows along one side (+3 to +9, one type each). A loose infantry block comes down the other side. Move toward the gates to grow, or toward the enemy so your muskets and cannons reach them.
- 10–20 s: wave 2 is mixed (for example 40 foot, 8 horse, 2 guns). Horse charge, guns shell your clump. You see your riders ride out to the guns. One big gate (+15) sits behind the enemy block: go through them to get it.
- 20–28 s: the stage-end objective: a barricade with an HP number (e.g. 300) that drops as you shoot it. Guns behind it fire back.
- 28–30 s: cleared. Survivors carry over as they are.

**Steering decides two things:** which gates you take, and which enemies are in your line of fire. That's the whole input. You don't need a second one.

**How you win or lose:** you lose when your last soldier falls, and you watch it happen, one body at a time. There is no strength formula, no "S / E" pill and no ×2. The defeat screen says one causal line, e.g. "Their guns killed 22: bring riders."

**Carry and difficulty:** survivors carry 100%. Each stage's waves are written by hand and do **not** scale with your army. A big army is a reward you can see. To stop snowballing, increase the authored waves by stage and keep the 999 cap.

**Draft** (pick 1 of 3, mixed list): gate cards as now, or drills ("Infantry fire 25% faster", "Cannon splash +1", "Riders +1 per sortie"). The draft shows the next stage's wave mix, so the mix you plan is a real choice. The Town Crier strip and the quiz bonus stay; the 4 recruits march in where you can see them.

## 3. Alternatives

- **Conservative: "Visible clash."** Keep the march and gates as they are. Make the enemy real marks (actual count, mixed types). The battle lasts 4–6 s: ranks meet and remove pairs, and your counter type kills 2 for 1. Drop the scaling and show true enemy count. *Trade-off:* about a week of work and legible losses, but still no shooting during the march, so only some of the ad's satisfaction.
- **Bolder: "Three columns."** Enemies come down 3 lanes. Your army is three type-columns, and dragging slides the formation so each column faces a lane. Matching counters live is the whole game, Stratego-like. *Trade-off:* the deepest strategy, but harder to read at speed, and the gate runner is gone.

## 4. Cut / park / keep

**Cut:** the strength formula, `base + scale × army`, cutting survivors by a percentage, the ×2 float and pill, "N more needed", the red enemy bar, and ties losing.
**Park:** one-type enemies (only as a tutorial wave), layers 2–3 (scouts, route map).
**Keep:** the three types with colour and shape, one-type +N gates, deck and draft, stage 1 teaching one matchup, the stage names, the speed ramp, the Town Crier strip, Defeat to one-tap restart.

## 5. Top risks and cheapest tests

1. **Performance and clutter:** 150+ marks plus tracers on a mid phone in one canvas. *Test:* a throwaway file with 300 moving dots and 60 tracers. Check for 60 fps on a real phone within 1 hour.
2. **The triangle doesn't read at speed.** *Test:* show 5 people one gray-box stage with no text, then ask "what beats horsemen? what beats guns?" Pass: 4 of 5 answer right.
3. **Steering feels pointless** (fire covers the whole lane, or gates always win). *Test:* one-stage prototype that logs the position of the army over time and its kills. Pass: players cross the lane 3+ times a stage and the gate-vs-enemy choice goes both ways. Then a balance sim of fixed waves (target: 40–50% wins for a colour-aware bot).

## 6. Design rules going forward

1. Every number on screen counts something the player can see: men, HP, gates.
2. Nothing scales from the player's choices unless the player can see it scaling.
3. A loss must be watchable, with one causal sentence after it.
4. A troop type matters through behaviour, never through a hidden multiplier.
5. One thumb, left/right. A new input needs a playtest showing the game is worse without it.
6. Something should die on screen at least every 2 seconds of a stage.
7. A bigger army must look bigger: draw it to scale or show a count beside the marks.
8. History stays optional and adds things you can see, never homework. The triangle stays a stated game convention.
