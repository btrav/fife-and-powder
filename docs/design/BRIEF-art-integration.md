# Build brief: put the ink-and-paper art into the game (owner: "continue building out the game", 2026-11-28 23:18)

The owner approved the art direction ("Good start. Going in the right direction"; "UI is surprisingly good though, and
nice font choice") and asked for the art to go into the game. A visual designer built an art kit in /home/claude/fp-art/:
- assets.js: one global `FP_ART`, pure canvas-2D drawing functions `(ctx, x, y, size, opts)`, a sprite cache
  (`sprite`, `sprites.prewarm/get/clear`), LOD helpers (`lodForSize`, `lodForCount`, `SPACING`), figures for both sides
  at three sizes (Infantry / Cavalry / Cannon; poses: two walk frames, firing, fallen), troop icons, seals (strong, even,
  weak, open, outnumbered cue), drafted star, flank flag, ground arrow, gates (hanging signboard, building-front doorway,
  road chip), six building fronts and `house` solids, grounds (perspective street with a depth-to-screen helper, flat
  three-lane battle ground, cached paper texture with vignette, fog), effects (musket smoke, cannon ball with trail,
  muzzle blast, hit pop, dust).
- ART-DIRECTION.md: palette, line weights, hatching rules, LOD thresholds, performance notes. READ IT.
- asset-sheet.html / sheet-src.html: how every function is called, including three composed phone-size scenes
  (march, line-up, mid-battle) — these scenes are your visual target. Shots in /home/claude/fp-art/shots/ (look at
  scene-2x-sceneA.png, scene-2x-sceneB.png, scene-2x-sceneC.png, sheet-2x-gates.png, sheet-2x-icons.png).
The designer is revising assets.js RIGHT NOW (hats, enemy caps, horses, cannon carriage, buildings, smoke) and has been
told to keep the FP_ART API backward compatible. So: do not copy drawing code out of assets.js and do not edit it.
Load it as its own script: make build.py inline /home/claude/fp-art/assets.js as an extra script (before game.js) at
build time, so a rebuild picks up the newest art. If something you need is missing from FP_ART, write a small local
helper in game.js and list it in your report.

Also for look and layout reference, my three style frames (SVG/HTML): /home/claude/fp-styles/project/FrameMarch.dc.html,
FrameBattle.dc.html, FrameDraft.dc.html (broadside header with a double rule, period type, chips, seals, stamped FIGHT
button, gate cards as building fronts with troop icon + "+N", "Your road" chips with icons).

## What to do
Re-skin the whole game in this style WITHOUT changing any rule, number, flow, wording decision or input:
1. Type: IM Fell English and IM Fell English SC via one Google Fonts <link> in index.html (allowed by the host), with
   Georgia as the fallback; wait for `document.fonts.load(...)` (with a timeout) before first draw so canvas text does not
   flash; all on-screen text in these faces; sizes may shrink to fit but body text stays 15 px or more at 360 wide.
   The words Infantry, Cavalry and Cannons only (owner's rule).
2. The march becomes the PERSPECTIVE STREET (scene A): the army at the bottom marching up a colonial street lined with
   building solids, gates as signboards hung from brackets on the buildings left and right carrying troop icon + "+N"
   (+ star when drafted, "your gate" tag as now), the enemy line waiting at the far end (fog patches for hidden columns),
   the hall at the street's end. Keep gameplay identical: the same lateral steering, the same moment a gate is taken,
   the same timing and speed ramp; keep the simulation in the existing flat "world" coordinates and only PROJECT for
   drawing using FP_ART's street helper, so nothing about which gate you take can change. Gates must be readable at
   least 1.5 s before they are taken (they grow as they approach). Render static street layers once per street into an
   offscreen canvas and scroll/animate only what must move (see the performance notes); if true scrolling of buildings
   is too costly, scroll ground texture and gates and keep the building rows static with a subtle parallax.
3. Line-up and battle (scenes B and C), flat top-down as now: paper ground with three lanes, FP_ART figures for every
   soldier on both sides with the LOD rule (size chosen by the largest block on the field: up to 12 Large, 13-36 Medium,
   more than 36 Small — the owner asked for "smaller when numbers are higher"), walk frames while moving, firing pose on a
   volley, fallen figures left briefly where they drop then fading, seals for STRONG / EVEN / WEAK / OPEN and the
   outnumbered cue, the reserve box, flank flag, ground arrows, musket smoke, cannon balls with trails, muzzle blast, hit
   pops. Use the sprite cache; 300 figures per frame must stay well inside 16 ms.
4. Draft screen (FrameDraft): broadside page; each offered gate drawn as a building-front doorway with troop icon and
   "+N" (the owner specifically asked: "Adding a gate card should also show an icon depending on what type of unit");
   "Your road" chips with icons; fogged enemy preview chips; scouting button; Town Crier strip; all existing states and
   confirmations keep working.
5. HUD, title, Town Crier sheet, Victory and Defeated panels, banners, captions and hints: same content and behaviour,
   restyled as printed matter (paper, ink rules, small caps labels, seals). Title screen keeps the who-beats-whom
   triangle, drawn with the troop icons.
6. Sound, tap guard, resize handling, restart, test hooks: unchanged.

## Constraints
- You own /home/claude/fp-variant-a/ (src/data.js, src/logic.js, src/game.js, src/index.html, build.py); do not change
  src/history.js content, do not edit /home/claude/fp-art/. Rules and numbers in data.js / logic.js must not change:
  the bots in /tmp/va-tools/bot.js must give the same results as before (run smart and careless, 100 runs, and compare
  with /tmp/variant-a4/bot-final.txt).
- Single self-contained page after `python3 build.py` apart from the one Google Fonts link; no other external
  resources; no alert/confirm/prompt; no localStorage; 320x568 and up; touch-first.
- Keep a copy of the pre-art build at /home/claude/fp-variant-a/dist/index.graybox.html before you start.
- Verify with headless Chrome via Playwright (installed; executablePath /usr/bin/google-chrome; scripts in /tmp/va-tools/
  and /tmp/qa-full/run.js; #test hash enables window.__fpJump): play street 1 naturally by touch, then jump through
  streets 3, 4, 5, 6 and Victory / Defeated; no console errors (a failed font request in the sandbox is expected and
  must not break anything: test with the font blocked and confirm the Georgia fallback path); measure frame time on the
  march and in the biggest battle (average and worst ms; headless is software rendering). Screenshots to
  /tmp/variant-art/ at 360x640 and 320x568: title, march early and with a gate close, line-up on streets 2, 3 and 5,
  mid-battle small and large, result banner, draft (plain, fogged, after pick), Town Crier, Victory, Defeated. LOOK at
  eight or more with the Read tool and fix what reads badly: figure/ground contrast, text over busy areas, gates lost
  against buildings, clipped text at 320.
- Aim for about 60 minutes. If time runs short, priority: battle and line-up figures + seals, HUD/type, draft screen,
  then the perspective march (fall back to a flat street in the new style and say so), then the remaining panels.
- Final reply, brief: what was re-skinned, what fell back or was cut, frame-time numbers, bot comparison, the
  screenshots you looked at and what you fixed after looking, and what still looks weak.
