# Build brief: harder, fairer battles (owner-approved 2026-11-28 20:54)

Owner's words: "Street 1 does feel too easy. And the pairings for the end fight make things too easy." After seeing
ideas and three advisers' verdicts: "Build this. Put in mixed columns, as well. And scouting should be added as an
option, as well (perhaps a gamble beforehand to see how much visibility while sacrificing some units). Also, make sure
the cards actually do something - they didn't seem to do something in the playtesting, but maybe I missed something."
Standing constraints: "easy to play and simple enough to understand"; calm and readable (they rejected a variant as
"a little too chaotic"); the player must always be able to see why they won or lost; no hidden rules that change after
the player commits; never a lane-shooter clone.

Background reading (advisers' notes, in this folder): advice-combat-designer.md (diagnosis from the code and starting
numbers), advice-player-advocate.md (difficulty curve, complexity budget), advice-rts-designer.md, IDEAS-harder-battles.md.

## Difficulty curve: one new thing per street
| Street | New thing |
|---|---|
| 1 College Landing | The triangle, in a small real fight: enemy Cavalry 4 and Cannons 2 in two columns (third lane empty) |
| 2 Market Square | Lopsided enemy: most of its men in one column; you cannot win everywhere |
| 3 Duke of Gloucester St. | Reserves (two up, one back) |
| 4 The Courthouse | Fog and scouting |
| 5 The Capitol | A mixed enemy column |
| 6 Governor's Palace | Finale: everything together, nothing new |

## 1. Tougher, lopsided enemies
- Enemy total about 0.9x a typical sensible player's army from street 3 on (about 0.65x now); streets 1-2 gentler.
- From street 2 the enemy is lopsided: one column holds roughly half or more of its men, so that from street 3 on no
  line-up is free of a real sacrifice. Starting numbers (tune by the bot checks below): S1 Cav 4 / - / Cannons 2;
  S2 Cav 10 / Inf 14 / Cannons 4; S3 Inf 26 / Cav 14 / Cannons 5; S4 Cannons 7 / Cav 18 / Inf 34;
  S5 Inf 30 / [Inf 16 + Cannons 9 mixed] / Cav 22; S6 Cav 28 / [Inf 34 + Cannons 8 mixed] / Cannons 9 ... adjust freely.
- Keep the street-1 "slow first shot" help for the two guns only if needed; a swapped line on street 1 should lose a
  flank visibly but still usually win narrowly.

## 2. Reserves, from street 3 (replaces the mid-battle swipe-to-help everywhere)
- Rule the player learns: "One block waits. Swipe it into a lane when you choose."
- Line-up: two of your three blocks go in the line; the third sits in a clearly drawn RESERVE slot behind. Dragging still
  swaps blocks between the three lane slots and the reserve slot. The enemy column with nobody facing it is marked OPEN.
- Battle: the OPEN enemy column holds its ground for 4.0 s (a visible countdown ring on it), then turns inward to help
  its neighbours. ONE swipe per battle sends the reserve into a lane of your choice; it arrives 1.5 s later and fights
  there. After it is used, no further input. If never used, the reserve joins the centre automatically at 7 s.
- Streets 1-2: all three blocks in the line as now, and NO mid-battle input at all (the old unlimited swipe is removed).
- Teach on street 3 with a pulsing reserve slot and the ghost hand; one caption of six words or fewer.

## 3. Markers stay on, every street
STRONG / EVEN / WEAK remain (they now show a trade-off, not the answer). Add OPEN, and a marker treatment for a mixed
column (see 5). After every battle, win or lose, one plain line saying why (e.g. "Your cannons broke their centre",
"Their cavalry rode down your guns").

## 4. Fog and scouting, from street 4 (an OPTION, never required)
- Rule: "You only see part of their line until you arrive. Scouts can show you more, at a price."
- From street 4, when the next street's enemy is previewed (draft screen, and the HUD during the march) only ONE column
  is shown fully; the other two show "?" (type hidden; show the enemy's total head-count so size is never a surprise).
- Scouting is a gamble offered on the draft screen: a button "Send scouts: lose N soldiers" (N about 3, taken from your
  most numerous type; say exactly what will be lost before the tap is confirmed). Result, shown with a short reveal
  animation: usually one more column revealed, sometimes both (about 60% / 40%; tune). One scouting attempt per street.
- FAIRNESS RULE: the fog always lifts completely when you ARRIVE at the end of the street. The line-up screen shows the
  whole enemy line, mixed columns included, before you place anything. Fog affects the draft pick and the gates you take
  on the march; it never hides anything at the moment you commit your line. Nothing about the enemy changes after reveal.
- Teach on street 4 with one caption on the draft screen the first time fog appears.

## 5. Mixed enemy columns, streets 5-6
- A column made of two types together (e.g. infantry in front with cannons behind), drawn so both are visible and
  counted separately in the HUD chip and on the field.
- Marker for a face-off against a mixed column: show both halves (e.g. a split marker: STRONG vs their infantry, WEAK vs
  their cannons), by icon as well as colour. No single counter is right: the player chooses which threat to answer, and
  the reserve can answer the other.
- In battle the two parts behave as their types do (guns fire over the infantry screen; riders must get through or
  around the infantry to reach the guns).

## 6. Make the draft cards matter, visibly
The owner felt the cards did nothing. Investigate first and report what you find: does a drafted card really join the
deck and appear as a gate on later streets, and how often? (With a 6-card starter deck plus one pick, a new card may
show up in only about one draw in seven, which would explain it.) Then make it true and visible:
- A newly drafted card is GUARANTEED to appear as a gate at least twice on the very next street, and drafted cards stay
  noticeably more frequent than starter cards afterwards.
- Drafted cards are stronger than starter cards (starter gates are the small values; draft cards the bigger ones), so
  taking one changes the army you arrive with.
- Gates from drafted cards are recognisable on the road without adding reading: a small building badge or star on the
  gate; the first time a drafted gate appears, a brief float with the building's name.
- The draft screen shows "Your road": your current deck as a compact row of gate chips by type and value, and after a
  pick a short confirmation ("Foundry added to your road") with the chip joining the row.
- From street 4 on, drop the "BEATS THEIR ..." tags on draft cards (the player reads the preview, which is now partly
  fogged); keep them on streets 1-3 as teaching.

## Process
- You are the sole builder; you own /home/claude/fp-variant-a/ (src/data.js, src/logic.js, src/game.js, src/index.html;
  do not change the content of src/history.js). Build with `python3 build.py`. Follow the practical rules in
  /tmp/variant-common.md (single self-contained page, no external resources, no alert/confirm/prompt, no localStorage,
  audio only after a tap, 320x568 and up, touch-first).
- Keep what the owner has seen and liked: the gate march, the line-up screen, FIGHT button and timer, how each type
  fights, flanks-then-centre with its arrows, regroup beat, Town Crier strip and sheet, Victory and Defeated panels.
- Quick checks only. Headless Chrome via Playwright (installed; executablePath /usr/bin/google-chrome; earlier scripts in
  /tmp/va-tools/: run1.js, run2.js, t1.js, t2.js, t3.js, bot.js, spacing.js; hook window.__fpState()). At 360x640 and
  320x568 with touch: street 1 (good line and swapped line), street 2 lopsided line-up, street 3 reserve (commit early,
  commit late, never commit), street 4 fog with and without scouting (and confirm the line-up shows everything),
  street 5 mixed column markers and fight, a drafted card appearing twice on the next street with its badge, the
  "Your road" row, Town Crier still working, Victory and defeat -> restart. No console errors or network requests.
  Screenshots to /tmp/variant-a3/; LOOK at four or five with the Read tool (line-up with reserve and OPEN, mixed-column
  line-up, fogged draft screen with the scouting button, a gate with the drafted badge, mid-battle after the reserve
  arrives).
- Bot checks, 200 runs each (update /tmp/va-tools/bot.js): (a) win rate per street for a smart bot (best line by
  simulation, sensible reserve use) — aim for about 85% at street 3 falling to 55-70% at street 6 for clearing that
  street, and a full-run win rate of roughly 25-40%; (b) careless bot (random gates, default line, never uses the
  reserve) usually dies on streets 3-5; (c) reserve timing: committing to the OPEN lane at 0 s versus holding and
  committing at 4 s to the lane that most needs it — neither should be better by 10 points or more on every street;
  (d) the share of smart-bot losses in which a STRONG lane fell first (should be under about 30%, otherwise sizes are
  misleading); (e) scouting: win rate with never-scout versus always-scout from street 4 (scouting should be a fair
  trade: within a few points either way).
- Final reply, brief: what you found about the cards, what changed per section, the bot tables, what you verified and
  what you did not, what you cut for time, and what you are unsure about. Aim to finish in about 40 minutes; if you run
  short, the order of priority is sections 6, 1, 2, 3, then 5, then 4.
