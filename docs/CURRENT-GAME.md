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

## Update 2026-12-09: all eight campaigns (branch `campaigns`, BRIEF-campaigns-2.md)
Flow: title -> Williamsburg (tutorial, unchanged; bots identical to main) -> campaign map. Early tier (any order):
Boston, Trenton and Princeton, Saratoga. Tier 2 opens when all three are won (any order): Stony Point, Marion in the
swamps, Cowpens and the Carolinas. Yorktown opens when tier 2 is won; winning it shows "The War is Won": every
campaign with the figures of its winning run, soldiers raised and lost, upgrades kept, the Victory music, a way back
to the map. Losing a campaign returns to the map with nothing lost. Each campaign: six places, its own starting army,
starter gates, enemy lines (fixed, visible; fog from place 3), tunes and art theme; reserve, two ranks and splitting on
every place. No new battle rules (docs/BACKLOG.md stays parked).

Gate kinds (march only; a campaign features one, and winning it adds that kind's draft cards everywhere but
Williamsburg). Everything that decides a pick is printed on the board itself, readable at marching distance:
- Trade (Boston): "-4 [Infantry] +5 [Cannons]"; pro rata if short, never below zero.
- Risk (Trenton): "+9 [Infantry]" / "or -3", plate "2 in 3 pays"; a stamp shows the roll. Never two in one row.
- Multiplier (Saratoga): "x2 [Cavalry]" / "up to +8".
- Rally (Stony Point): "+N [icon of your fewest type, live]" / "to fewest"; ties Infantry, Cavalry, Cannons.
- Muster (Marion): "+value [icon]" / "+2 a gate": +2 for every gate already passed on this place (ticks up).
- Militia (Cowpens): "+12 [Infantry]" / "one battle": they stand in the Infantry block for the next battle only, marked
  on the field, counted apart in the HUD and in the report ("Militia 40 -> 35, lost 5, go home"); no stragglers.
- Yorktown: all six can appear, plus plain gates with French names and a lily mark (French Regulars +8 Infantry,
  French Siege Guns +4 Cannons, French Hussars +5 Cavalry, Lauzun's Legion, French Gunners).

Upgrades (kept for good; player only, never in Williamsburg; rebalanced so each is worth about the same):
Better powder (muskets hit 8% more often; cannons fire 8% faster) · Paper cartridges (Infantry fire 25% faster) ·
Bayonet drill (Infantry hit Cavalry 30% more often) · Grapeshot (each ball goes through three more men) · Sabres and
remounts (Cavalry strike 50% more often) · Surgeon's wagon (60% of stragglers come back, not 50%) · Scouts (scouting
costs nobody; +5 Cavalry at the start) · Recruiting sergeant (+4 Infantry at the start).
Enemy upgrades from the same list: Stony Point Grapeshot, Marion Sabres and remounts, Cowpens Bayonet drill, Yorktown
Better powder and Grapeshot. Shown as "Theirs" icons beside FIGHT, beside "their line" on the draft header, on the
place card, and named in a lost battle's reason line ("(their Grapeshot told)").

Saving: localStorage key `fife-and-powder-progress-v1` { won, upgrades, kinds, picked, seenKinds, record, warWon }
(record and warWon added; first-slice saves load unchanged). Map labels use short names with collision avoidance and
leader lines. Dev sheet unchanged in use; all eight campaigns are startable from it.
Person-bot targets met (2026-12-09): early three 18-26% with none, 44-52% with three; tier 2 29-36% with four,
45-52% with six; Yorktown 31% with seven; reach place 4 >= 87% everywhere.
