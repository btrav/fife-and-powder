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

## Update 2026-12-10: Quick Play (branch `quick-play`, BRIEF-quick-play.md)
The owner's three picks from the "jump straight into a battle" ideas. A green "Quick Play" button on the title (always,
even on a fresh save, under "Tap to start" / "Campaign map") and a small "Quick Play" link in the map header open the Quick
Play sheet: Quick Battle, Skirmish, Historic Battles (one line and a time each, plus a tally once played). Taps from a
fresh title: Quick Battle line-up 2; Skirmish set-up 2 (march 3); Historic Battles list 2 (a battle's card 3, line-up 4).
Every mode is a one-place "campaign" (LOGIC.applyQuick) using the same line-up, battle and report; no new battle rules.
Its report keeps the rows, their line and the reason, then: the tally (Quick Battle, Skirmish) or the medal (Historic),
and Again (same mode: new roll / same place / same battle), Change (that mode's set-up), Back (the Quick Play sheet).
The report waits for a tap and the line-up never starts by itself in Quick Play. No draft, no Town Crier.
- Quick Battle: a random backdrop (any of the eight themes) and tune, a random fair pair (LOGIC.quickBattle): size band
  small ~40 / medium ~80 / large ~130 soldiers of ours (the first is medium, then random), a random sensible mix per side
  (Infantry most, Cannons fewest), the enemy in one of the four campaign line shapes (two columns + a whole reserve;
  three columns, one type split with the reserve; Infantry in two lanes with Cannons behind one and Cavalry split with
  the reserve; two Infantry-and-Cannons stacks with Cavalry split centre / reserve), always two ranks and a reserve on
  both sides. Its size is set by worth, then up to four quick simulations of a plain seal-chosen line scale it until
  that line ends near the aim (Even a coin flip; Outnumbered worse; Favoured better). Set-up: "Set-up" and "New" beside
  FIGHT; Set-up opens one row of controls over the header: size, difficulty, fog, and "Upgrades" (only if any are owned,
  off by default); any change rolls a new battle. Fog: one column and its seal shown, the rest from FIGHT (there is no
  march to scout on).
- Skirmish: set-up (measured, scrolls): campaign as a row of vignettes, place as six numbered seals with names, gate
  types (plain always; six toggles, default two at random), "Use my upgrades" if owned, the army you arrive with and
  their line, Random / March. Start: FP_DATA.skirmish (tools/skirmish-data.sh: median per type of the person-like bot's
  army on arriving at that place, and its gates: starter gates plus the most common drafted gate at each draft; upgrades
  as typical by then: none early, four in tier 2, seven at Yorktown; battle upgrades off unless switched on). Gates of a
  kind switched off are dropped; a kind switched on and absent adds its draft gates. The place's enemy, fog, music,
  backdrop and enemy upgrades are as in the campaign.
- Historic Battles: FP_DATA.historic (numbers) + FP_HISTORIC (game/src/historic-battles.js, the history agent's text).
  List of six cards (vignette, title, year, place, best medal) with "Stylised battles on real ground"; a card opens a
  sheet (briefing, both armies, medal thresholds, best) with "Form the line". After the battle: the medal (Bronze a
  win; Silver / Gold by our men left standing) and "What really happened" (the afterword in full, sources small).
- Saved under the same key, new field only: quick { qb: [won, played], sk: [won, played], best: { id: medal }, taught }.
  Quick Play never writes campaign wins, kinds, records or upgrades. The first Quick Play line-up of a fresh save
  (Williamsburg not won) shows the seal caption, the reserve captions and the two-rank captions with "Show me" once.
- Test hook: __fpQuick('sheet' | 'battle' | 'historic' | 'hist' | 'skirm' | 'skirmish', opts).
- Bots (tools/quick-bot.js, 2026-12-10). Quick Battle Even, 500 generated battles per band, person-like bot 8 tries
  each: small 46.7%, medium 50.9%, large 48.1%; smart bot (every 4th battle) 62% / 82% / 83%. Per battle the chance is
  two-humped (the line decides): about 27% of battles under 20%, 25% over 80%. Medium Outnumbered 10% (smart 34%),
  Favoured 74% (smart 95%): Outnumbered is probably too harsh. Fog and upgrades not measured.
  Historic (400 runs, person-like / smart): Breed's Hill win 47% silver+ 21% gold 5% / smart gold 29%; Trenton 47 / 21 / 5
  (smart gold 32%); Bemis Heights 56 / 19 / 6 (smart wins only 37%, gold 4%); Stony Point 50 / 19 / 6 (smart gold 78%);
  Cowpens 45 / 20 / 5 (smart gold 33%); Redoubt 10 55 / 22 / 6 (smart gold 24%).
  Skirmish (person-like, 200 each, the place's own kind): Williamsburg 4 83%, Boston 2 99%, Boston 5 84%, Trenton 3 99%,
  Saratoga 4 98%, Saratoga 6 28%, Stony Point 3 100%, Marion 4 100%, Cowpens 5 41%, Yorktown 2 100%, Yorktown 6 11%
  (late tier-2 / Yorktown places are hard without the battle upgrades a campaign player would have).
  Williamsburg and Boston `node tools/bot.js 300 person` identical to before (23%, 25%).

## Update 2026-12-22: the ending (branch `ending`, BRIEF-ending.md)
Yorktown victory report -> "The war is won" -> C surrender field -> D two years more -> E road home -> B record -> map. It
replaces the old "The War is Won" sheet. All of it is one block in game.js ("THE ENDING"), screen `ending`, state `end`
{ scene, data, C, D, E, B }; no battle rule, bot or data number changed. Every line of history is
game/src/ending-text.js (FP_ENDING), used as written; "Tidewater" is skipped in the name roll (the historian's flag).
- Way out: a "Skip" tab on every scene (next scene; twice within a second, or held 0.6 s, straight to the record).
  Untouched, everything runs by itself: about 79 s + 23 s + 90 s to the record.
- C: the player's exact army stands at the bottom; drag (or tap) each block to the right of the road, "Fall in", or 8 s
  untouched. Figure size and ranks are fitted to the army (9 to 311 checked). The garrison (54 men on foot and a mounted officer; every
  walk is a list of timed points, planC) marches down, grounds arms (the first seven muskets are thrown down, the rest laid)
  and leaves. Hold to fire: three passes of a running fire; release pauses; it fires by itself after 5 s (4 s after a pause).
  Ends on "{standing} of the {raised} you raised stand here."
- D: the map with all eight won, three dated marks (FP_ART.mapUV), one closing line; a tap moves on.
- E: the first street with a lane opened on each side; one board per campaign, in the order the player won them: icon, raised,
  fell, the upgrade kept after it. Under each, men turn off in proportion to that campaign's raised soldiers; the counts at the
  top run down to 0; drummer, fifer and colour-bearer walk on to the Capitol. Steering works and changes nothing.
- B: fits 320x480 to 390x844 without scrolling (measured levels, then it would scroll). The name choice opens by itself the
  first time (a default is already set); "Name" reopens it. Share: navigator.share, else clipboard, else "Take a
  screenshot to keep it".
- Music (states endC, endD, endE, endB): drums only (street24 at 66) in C, stopped before the salute; drum taps in D; Road to
  Boston from the full corps down in E (intensity 1, .85, .7, .5, .3, .3, 0, 0), one fife alone after the last board, silence.
- Saved (added only): finale, warWonAt, enteredAt, regName, endingSeen, wonOrder, after { campaign: upgrade }. Saves from
  before: order of wins and which upgrade followed which win are read off the key order of `won` / `picked` / `upgrades`; the
  army standing is Yorktown's raised minus fell in a typical mix, shown as "about N"; the date line reads "Entered in the
  book on" the day the record is first opened (the real date is unknown). Winning Yorktown again stores the exact army.
- Map: "The ending" (pulses until seen). Title: "The war is won" and the regiment's name. Dev sheet: "Play the ending" and
  each scene alone (sample figures if the war is not won in this save; nothing saved). Hooks: __fpEnding(scene, opts), __fpEnd().
- Stand-ins drawn in the game until the art kit has them: white-coated French infantry and unarmed redcoats from behind
  (recoloured sprites), cased colours, side drum, fife, the campaign boards on a beam, the surrender field ground.
