# Build brief: Quick Play: Quick Battle, Skirmish, Historic Battles (2026-12-10, branch `quick-play`)

Owner: "add a mode where you can just jump straight into some battle... like you can do in Total War... a quick play."
Offered five ideas; the owner chose three: "Build out modes for 1, 3 and 4. I want to play each one. Then I'll let you
know." So all three must be playable and easy to find; the owner will judge them by playing on a phone.
Standing rules: easy, one thumb, calm and readable; same battle rules for both sides; no new battle rules (docs/BACKLOG.md
stays parked); Williamsburg and the campaigns must play exactly as now (same bot numbers) and saved progress keeps loading.

## Where it lives
The title screen gains a "Quick Play" button. For this test build it is ALWAYS available (even on a fresh start,
beside "Tap to start" / "Williamsburg"), and the map screen has a small "Quick Play" link too. It opens a Quick Play
sheet with three large choices, each with one line saying what it is and how long it takes:
- Quick Battle: "A random battle. Form your line and fight. About a minute."
- Skirmish: "One place: march, form your line, fight. About two minutes."
- Historic Battles: "Six famous fights with fixed armies. Can you match the record?"
Every mode ends with the normal battle report, then "Again" (same mode, new roll or same scenario), "Change" (back to
that mode's set-up) and "Back" (Quick Play sheet). Nothing in Quick Play writes campaign wins or upgrades to saved
progress; best results per historic battle and a few counters may be saved under the same key in new fields.
Kept upgrades do NOT apply by default (even fights); Quick Battle and Skirmish have an "Use my upgrades" switch, off by
default, shown only if the player owns any. Enemy upgrades: none unless a historic scenario states one.
Since a new player can reach these before the tutorial, the line-up must stand on its own: the existing "Show me" /
"Suggest" helper is available, and the first Quick Play line-up of a fresh save shows the short captions for the seals,
the reserve and two ranks once.

## 1. Quick Battle
One tap from the Quick Play sheet starts it: a random backdrop from the eight themes, a random fair pair of armies, the
line-up screen, the battle, the report. No march, no gates, no draft, no Town Crier.
- Army generation: pick a size band (small about 40, medium about 80, large about 130 soldiers a side: the first battle is
  medium, then random), give each side a random but sensible mix of the three types, the enemy formed by the same
  line-building logic campaign enemies use (two ranks, a reserve), with total strength matched so that the person-like
  bot wins about 45-55% and the smart bot nearly always. Prove the fairness with the bots over 500 generated battles and
  report the spread; reject and re-roll pairs outside a sensible band by a quick simulation estimate if needed.
- A set-up strip on the line-up (collapsed by default) lets the player re-roll, choose size (small / medium / large) and
  difficulty (Even / Outnumbered / Favoured) and toggle fog; changing anything re-rolls. Keep it to one row of controls.
- A running tally on the report sheet ("Quick battles: 3 won of 5").

## 3. Skirmish
One complete place loop: march under gates, form the line, fight, report. Set-up screen (measured layout): choose the
place (any campaign and any of its six places: show campaigns as a row of small vignettes, places as six numbered
seals with names; default random), and which gate types may appear (plain always; Trade, Risk, Multiplier, Rally,
Muster, Militia as toggles, all available in Quick Play regardless of campaign progress, default: plain plus two
random types). The starting army and starter gates are what the person-like bot typically has on arriving at that place
in that campaign (median from bot runs, precomputed into data, not simulated at run time); the enemy is that place's
fixed line. No draft and no Town Crier afterwards; the place's music and backdrop as in the campaign.

## 4. Historic Battles
Six preset fights with FIXED armies on both sides: the player only forms the line, uses the reserve, and fights.
Ids (fixed, used by the history file): breeds-hill, trenton, bemis-heights, stony-point, cowpens, redoubt-10.
- Each has: a backdrop (boston, trenton, saratoga, stonypoint, cowpens, yorktown themes), a title and year, a one-line
  briefing before the line-up, both armies with a composition that loosely reflects who had what on the day (see the
  history file's `forces` notes: e.g. no American cavalry at Breed's Hill, no cannon for the stormers at Stony Point and
  Redoubt 10, cavalry reserve at Cowpens), a fixed enemy line, and three medal thresholds by soldiers left standing
  (bronze = won, silver, gold), tuned so the person-like bot wins about 40-55%, gets silver about 15-25% and gold under 8%,
  and the smart bot can reach gold on every one. After the battle: the report, the medal, and a short "what really
  happened" note with its sources.
- These are the game's own stylised scenarios, not simulations: say so once on the Historic Battles list
  ("Stylised battles on real ground: the Crier tells what really happened").
- A list screen with the six as cards (vignette, title, year, best medal so far). All six open from the start.
- Text contract (game/src/historic-battles.js, owned by the HISTORY agent; build.py must inline it before game.js; use
  placeholders until it exists): `var FP_HISTORIC = { 'breeds-hill': { title, year, place, briefing (at most 120
  characters), forces: { ours: note, theirs: note }, afterword (40-70 words), sources: [ { title, url } ] }, ... }`.

## Verify
Bots: Williamsburg and one campaign unchanged; Quick Battle fairness over 500 generated battles per size band; each
historic battle's win / silver / gold rates for person-like and smart bots; Skirmish win rates for a sample of places.
Headless Chrome via Playwright (executablePath /usr/bin/google-chrome; #test hooks; add __fpQuick(mode, opts)): from a
FRESH save reach each mode from the title in at most three taps; play each to its report; Again / Change / Back; the
set-up controls; the first-time captions; Quick Play does not alter campaign progress; all new sheets at 320x480,
349x622 and 360x640 (measured layout: shrink, then scroll). Screenshots to /tmp/quick-shots/ and LOOK at them. No
console errors beyond the font request. Build with `cd game && python3 build.py`. Update README.md and
docs/CURRENT-GAME.md.
