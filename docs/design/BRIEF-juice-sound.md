# Build brief: juice, sound and finishing touches (owner: "OK keep going", 2026-11-29)

The ink-and-paper art build is in and the owner is happy with the direction. This pass adds feel and finish WITHOUT
changing any rule or number (data.js and logic.js outcomes must stay identical; run the smart and careless bots, 200
runs, and compare with /tmp/variant-a4/bot-final.txt). You own /home/claude/fp-variant-a/ (src/game.js, src/index.html,
build.py; data.js/logic.js only if a draw-only field is unavoidable; never history.js content). Do NOT edit
/home/claude/fp-art/assets.js: the artist is revising it right now (friendly figures get visible heads, sign numerals
change to lining figures, doorway roofs change); your `python3 build.py` inlines the newest copy.
The owner's standing bar: "easy to play and simple enough to understand", calm and readable (they rejected a variant as
"a little too chaotic"), so juice must clarify what happened, never add noise.

## 1. Juice (short, purposeful, cheap)
- Gates: when the army passes a signboard, the new troops visibly run in from that side and join the ranks while the
  HUD count ticks up; a small stamp-like pop on the board.
- March to line-up: replace the hard cut with a brief transition (about 0.6-0.8 s): the street view eases up/fades into
  the flat field as the army fans out into its blocks.
- Volleys: a rank fires together (muzzle blasts in a row, one smoke bank, a few enemies drop a beat later); cannon:
  visible recoil, the ball's trail, soldiers knocked down along its line; cavalry: dust and a short lunge on contact.
- Impact: 1-2 px screen shake only on cannon hits that fell 2+ soldiers and on a block breaking; a brief (60-90 ms)
  slow-down when a lane is decided, with the flank flag stamping in.
- Result: the result sheet stamps in; survivors' counts tick; the reason line appears a beat later.
- Draft: the picked gate lifts and flies into "Your road" (exists) with a stamp sound; scouting reveal flips the chip.
- Reduce-motion: respect `prefers-reduced-motion` (skip shake, slow-down and the transition).

## 2. Sound (WebAudio only, synthesized, no files; created/resumed on first tap; try/catch; mute toggle as now)
- March: a field-drum cadence that follows the marching tempo and tightens with the speed ramp; a soft fife phrase
  (an ORIGINAL simple motif of your own, not an existing tune) at street start and on Victory.
- Battle: musket volley as a short crackle of noise bursts (not one click per soldier; cap voices), cannon as a low boom
  with a tail, hooves as a quick rumble on a charge, a light "rout" drum roll when a lane breaks.
- UI: signboard pass (wood knock + small bell), stamp for picks/results, page rustle for sheets, a muted thud on defeat.
- Mix: quiet by default, nothing harsh; master gain around -12 dB; total simultaneous voices capped (about 12).

## 3. Finishing touches
- Town Crier street report: when the Town Crier sheet is opened after a street, it begins with one line on how that
  street went, taken from the existing reason line (e.g. "At The Courthouse: your cavalry took their cannons, then
  the centre."), then the lesson as now. No new history claims; the layout must stay stable when answering.
- Large figures overlap at tight spacing (shoulder to shoulder Infantry, touching cannon wheels): draw-only fix — choose
  the figure size from the actual spacing as well as the count (step down a size, or scale within a size) so neighbours
  never overlap by more than about 15%.
- A big reserve spills out of its box: make the box grow/wrap or the figures step down a size so they stay inside.
- The enemy at the far end of the street is a small mass: make it more legible (slightly larger figures, a pale ground
  patch or banner behind them) without hiding the hall.
- Victory screen worth sharing: the six street names with a seal each, survivors by type, and one line of summary.

## Verify
Headless Chrome via Playwright (installed; executablePath /usr/bin/google-chrome; scripts in /tmp/va-tools/,
/tmp/qa-full/run.js; #test hash enables window.__fpJump; the font request fails in the sandbox and falls back to
Georgia, which is expected). 360x640 and 320x568 with touch: street 1 naturally, then streets 3-6, Victory, Defeated;
no console errors apart from the font request; frame time on the march, during the transition and in the biggest
battle (average and worst ms); confirm audio nodes are only created after the first tap and that muting silences
everything; confirm reduced-motion path. Screenshots to /tmp/variant-juice/; LOOK at six or more (gate pass with troops
joining, mid-transition, volley, cannon hit, result sheet, Town Crier with the street report, Victory).
Aim for about 45 minutes; priority if short: section 3 fixes, then 1, then 2.
Final reply, brief: what was added per section, what was cut, frame times, bot comparison, what you could not verify
(you cannot hear the sound: describe each sound's design instead), and what still looks or feels weak.
