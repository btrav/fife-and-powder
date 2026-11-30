# Fife & Powder — current game (planned-battle line, chosen by owner 2026-11-28 20:18)

Source of truth: /home/claude/fp-variant-a/ (src/, build.py). Published to the original "Fife & Powder" artifact
(slug 76646b94-7d90-43af-ad29-49b04ab8b402). Owner's verdict: "Variant A feels best. B was a little too chaotic."
Bar for new work: calm and readable; keep the pillars (drafted gates, three troop types, Williamsburg streets + Town
Crier, planned ink-and-paper look); real-time fun lives in the short battle; never a lane-shooter clone.

Loop: march through drafted gates -> form your line (3 blocks vs 3 enemy columns, STRONG/EVEN/WEAK markers) ->
~10 s real-time battle, every soldier drawn, flanks then centre, swipe a block to help -> draft (+ optional Town Crier).
Enemies: fixed, mixed, per street; no strength numbers; last side standing; survivors march on.

Parked: two-street choice (mockup shown, owner unsure), fighting on the march (Variant B: too chaotic), hidden pieces,
gambles/multipliers/hazards, balance sims, art pass (ink-and-paper perspective), sound polish.
Older folders: /home/claude/fife-and-powder (pre-battle builds, docs, reviews, proposals), fp-variant-b, volley-lane.

## Update 2026-11-29: art build published
- Ink-and-paper art is in (FP_ART from /home/claude/fp-art/assets.js, inlined by build.py; v3 after owner + art director
  + period consultant reviews). Perspective-street march, three figure sizes in battle, broadside draft/HUD/panels,
  IM Fell English via one Google Fonts link (Georgia fallback). Rules unchanged; bots identical. Gray-box backup:
  dist/index.graybox.html.
- Since the planned-battle choice: lopsided enemies, reserves (OPEN hold 3 s), fog + scouting (2 Infantry, 60% both),
  mixed columns on streets 5-6, drafted gates guaranteed twice next street, reason lines name what decided the fight.
- Owner rulings: gates only (no troops on pick, make it clear); words Infantry / Cavalry / Cannons only; flat top-down
  battle; figures smaller when counts are higher; gate cards show the troop icon.
- Open: signboard/chip numerals use old-style figures ("+1" reads like "+I"); Large figures overlap at tight spacing;
  no transition from march to line-up; doorway gates still have red roofs; scouting still loses for bots; reserve
  timing on street 5; sound and real-phone frame rate untested; juice/sound pass and Town Crier street report not done.
