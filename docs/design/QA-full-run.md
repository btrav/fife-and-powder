# Fife & Powder (variant A3): QA, full natural run

QA agent, 2026-11-28. Build tested: dist/index.html (byte-current with src/; built 21:35). Opened without `#test`; `window.__fpJump` is undefined there, as it should be. Driver: /tmp/qa-full/run.js (Playwright, headless Chrome, real CDP touch, real time with no speed-up). Logs: /tmp/qa-full/n360-log.txt, /tmp/qa-full/c320-log.txt. Screenshots: /tmp/qa-full/*.png (79).

## Verdict: fix first (small fixes)
Nothing is broken. The full loop works end to end on a natural run, and every state check passed. I'd still fix the four should-fix items below before the next owner playtest, because three of them work against the brief's "the player must always see why" rule.

## What was run
- **360x640, sensible play** (gates chosen by need, line from simulating the visible army, reserve used every street from 3, scouting once, a pick in every draft, Town Crier twice):
  - Attempt 1: died on street 5 (The Capitol).
  - Attempt 2: died on street 5.
  - Attempt 3: **Victory** (38 soldiers stand).
  - "Play again" gives a clean run.
- **320x568, careless play** (random gates, default line, reserve never touched): won streets 1 and 2, then **Defeated on street 3**. Tapping to march again gives a clean run.

## Checks across consecutive streets (all pass)
- **Survivors carry over exactly.** Checked on all 13 street changes, including the +4 quiz bonus.
- **Drafted gate appears at least twice on the next street.** Seen 2 to 5 times every time. The star and the "<name>: your gate" tag show on its first gate (s2/s3 march shots, 360 and 320).
- **The "Your road" row matches the deck**, from 7 up to 11 chips. It shrinks to fit at 360.
- **Captions appear on the right street and only the first time.** Street 1 ghost hand plus "Form your line"; street 2 "Their line is uneven"; street 3 "One block waits behind: reserve"; the fog caption on the street-3 draft screen ("Fog hides their line. Scouts help."); street 5 "Mixed column: two threats in one". None reappeared on attempts 2 and 3.
- **"BEATS THEIR ..." tags** are on drafts 1 and 2 only.
- **Fog is fully lifted at every line-up** (streets 4, 5 and 6, on all three attempts).
- **Scouting works as described.** The button said "lose 3 Cannons"; exactly 3 Cannons were removed; both hidden columns were revealed (saw = 2); the button is not offered again that street.
- **A one-line reason appears after every battle.** It is always present, but see defect 1.
- **Quiz bonus.** A right answer gives +4 infantry once. The strip cannot be reopened, and a wrong answer gives +0.
- **Reserve.** One swipe lands in the chosen lane; a second swipe does nothing.
- **Restart resets everything:** army back to 6 infantry, starter deck, fog cleared, nothing marked as just drafted, lessons reset.
- **No errors, no network.** Console errors and warnings: none. Page errors: none. Non-file network requests: none (both runs).

## Frame time (largest battle measured: street 5, 136 soldiers on the field, 275 frames)
| Measure | Average | Worst |
|---|---|---|
| Time between frames | 16.7 ms | 16.8 ms |
| Script time per frame (update + draw calls) | 0.42 ms | 1.0 ms |

No frame went over 33 ms. Headless Chrome uses software drawing, and the compositor's own cost is not included in the script time. The street-6 battle (about 180 soldiers) was not measured.

## Defects
1. **should-fix: the reason line can contradict the markers and the triangle.**
   - Where: game.js:716-723 (`reasonLine`). It reports the attacker/victim pair with the most kills over the whole battle, not what broke the line.
   - Repro: street 5, attempt 2. Line was Cav / Cannons / open, with Infantry 20 in reserve sent to the right lane at 0.5 s against Cavalry 28. That right lane was marked STRONG. The left lane (Cav 17 against Infantry 40, WEAK) fell first, at 2.6 s. The line shown was "Their cavalry rode down your infantry", which a new player reads as "cavalry beats infantry".
   - Fix: build the line from the first lane of ours that fell (`bt.laneFall` entry with side 1). Add "outnumbered" when the winning type is one the loser counters.
2. **should-fix: reserve timing breaks the brief's ±10-point rule.** The bot holding the reserve to about 4 s clears street 3 at 93% and street 4 at 72%. Committing at 0 s to the OPEN lane clears them at 61% and 42%. See tuning (b).
3. **should-fix: scouting is a trap.**
   - Where: game.js:425-444; data.js `scoutCost`.
   - The cost comes from your most numerous type. In my run that was 3 Cannons, the most valuable soldiers.
   - The builder's bot (scout run, bot200.txt) wins the full run 14% of the time when it scouts, against 34% for the smart bot that never scouts. See tuning (c).
4. **minor: two things "wait" on one screen.** The reserve caption says "One block waits behind", and the OPEN lane says "waits 4 s" (game.js:2022). It is easy to read the second as *your* block or *you* waiting. Suggested wording: "holds 4 s".
5. **minor: "Their cannons broke your guns"** (street 5, attempt 1) names one type two ways (game.js:721 turns the victim into "guns").
6. **minor (decision for the owner): teaching is once per page load, not per run.** game.js:173-174 keep `hintSeen` and `taught` across runs, so a restarted run gets no captions or ghost hands. The run state itself does reset. Keep it, unless the owner wants re-teaching after a defeat; in that case, reset both in `newRun`.

**Not verified:** the 11-chip road row at 320 wide (the careless run never got that far); the reserve ghost hand in battle on street 3, which I did not catch in a screenshot.

## Bot re-run (`node /tmp/va-tools/bot.js 200 smart,careless,resOpen,resNeed`)
Identical to the builder's /tmp/va-tools/a3/bot200.txt, so the published build matches the report.

Clear rate per street:

| Bot | S1 | S2 | S3 | S4 | S5 | S6 | Full-run win |
|---|---|---|---|---|---|---|---|
| smart | 100% | 100% | 94% | 79% | 71% | 65% | 34% |
| careless | 94% | 89% | 1% | 0% | – | – | 0% |
| resOpen (reserve to OPEN at 0 s) | 100% | 100% | 61% | 42% | 71% | 47% | 9% |
| resNeed (reserve to the neediest lane at 4 s) | 100% | 100% | 93% | 72% | 64% | 46% | 20% |

## First-time-player read of the screens
- **Line-up from street 3 is busy but orderly.** The street-5 line-up has 12 text labels on the field (caption, WEAK, outnumbered, STRONG, EVEN, OPEN, waits 4 s, two block names, empty, RESERVE · Infantry 9, FIGHT) plus 7 HUD items. Everything sits in its lane column, and nothing overlaps at 360 or 320.
- **OPEN** (dashed red ring) is clear.
- **"outnumbered"** (red, under the marker) is clear and is the most useful label on the screen.
- **"waits 4 s"** is ambiguous (defect 4).
- **The reserve box** ("RESERVE · Cannons 3", with dots) is clear. It reads "RESERVE on the way" in battle.
- **The split marker for the mixed column** (two type icons, then STRONG | EVEN with a divider) reads well, helped by the split enemy chip "22 | 11" in the HUD.
- **At 320x568** nothing is clipped. The "your gate" tag reaches the paper edge but stays inside it.

## Tuning views (one change each; I ran no simulations, so the numbers are estimates)
- **(a) Street 3 wall.** The careless army arrives with about 41 soldiers against 75 (42/24/9), and both of its lanes are EVEN and outnumbered. That is a numbers cliff, not a lesson.
  - Change: **street 3 enemy to Inf 32 / Cav 20 / Cannons 9** in data.js. It keeps the lopsided shape and the OPEN/reserve lesson.
  - Check: careless should clear 25-35% and smart 95% or more.
- **(b) Reserve timing.** "Hold, then commit" is a good thing to learn. But a 30-point penalty for the natural first move (fill the gap at once) is too harsh, and it breaks the brief's rule.
  - Change: **`OPEN_HOLD` from 4.0 to 2.5 s** (logic.js:290; update the "4 s" text).
  - Effect: a reserve sent at once (it arrives at 1.5 s) still meets the column that is holding, while waiting gets less of a free ride. Aim for a gap under 10 points on streets 3-4.
- **(c) Scouting.** Not worth using now. The fog lifts before you commit, so the information only steers one draft pick and some gate choices, and it costs your best soldiers.
  - Change: **cost 2 soldiers taken from Infantry** (the cheapest type), not the most numerous, and **`scoutBoth` from 0.4 to 0.6**.
  - If it still loses to never scouting, the payoff has to grow (for example, a scouted street shows its full line on the march HUD as well), not the price shrink further.
- **(d) Caption load.** Each caption appears only once, so the clutter is the permanent labels.
  - Change: **rename "waits 4 s" to "holds 4 s" and show it only on the street-3 line-up.** The countdown ring in battle carries the rule afterwards.
  - That leaves about 11 labels on the field from street 4 on, with "outnumbered" kept everywhere.
