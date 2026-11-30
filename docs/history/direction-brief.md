# Direction brief (Producer, 2026-11-28 19:41)

## What happened
The owner playtested the troop-type build of Fife & Powder and said it lacked "the satisfaction of real-time enemy
elimination", that losing with a bigger-looking army was confusing, and that a one-type enemy felt weird; they want
"some balance between planning out strategy and troops while also allowing for real time fun". Two reviewers recommended
testing real-time shooting in isolation. The director built a stripped toy ("Volley Lane": a squad auto-fires up a lane at
a horde, +N gates, a barricade with hit points; no troop types, no draft, no history, no Williamsburg). Owner's verdict:

"Eh, I feel like the entire game has changed and is just basically a clone of those other gated games. Sure, it's kind
of fun, but all the things we were building toward are gone. What happened? Fife & Powder was unique. Bring it back - we
can work on incorporating real time aspects but this isn't the right direction."

## Fife & Powder's pillars (do not lose these)
1. You DRAFT the gates: between stages you pick gate cards; your deck decides which gates appear on your road.
2. Three troop types with a who-beats-whom rule: Infantry beats Cavalry, Cavalry beats Cannons, Cannons beat Infantry.
3. Colonial Williamsburg: six named stages (College Landing ... Governor's Palace) and fact-checked "Town Crier" history
   cards with a quiz (12 lessons written and verified).
4. Planned look: 2D ink-and-paper woodcut style with a perspective street camera.
5. Planning should pay off, yet it must stay "easy to play and simple enough to understand", one thumb, portrait,
   fast paced, runs of about 3 minutes. Single-file HTML canvas, no art assets (drawn in code).
The owner also floated Risk and Stratego as inspirations for "another dimension".

## Known problems in the current Fife & Powder build (all owner- or QA-confirmed)
- Nothing fights on screen: a stage is "pass 5-7 gates", then a 1.5 s number comparison.
- The enemy is a single number of a single type; its strength secretly scaled with the player's army (being removed);
  only the countering type counted double, so a mixed army was weak; losses were not legible.
- Earlier versions: the owner did not read arithmetic gate labels; conditions on gates felt odd; "pick the bigger
  number" was usually right.
- From the toy: watching your troops shoot individual redcoats down IS "kind of fun"; steering to aim works; but
  on its own it is a clone.

## What a proposal must do
Add real-time, visible enemy elimination INSIDE Fife & Powder so that the pillars are what make the real-time part
interesting (the draft and troop mix must visibly change how the fight plays), outcomes are legible ("I can see why I
lost"), enemies are mixed forces, a bigger army is simply better, and it does not read as a clone of lane-shooter ads.
