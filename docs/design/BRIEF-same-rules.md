# Build brief: "same rules for both sides" test version (owner-approved 2026-11-29 11:36)

You own /home/claude/fp-symmetric/ (a copy of the current game: src/data.js, src/logic.js, src/game.js, src/index.html,
build.py; src/history.js content must not change). Do not touch /home/claude/fp-variant-a/ (the live game, kept intact
for comparison) or /home/claude/fp-art/assets.js (the art kit; build.py inlines it; write small local helpers in game.js
for anything it lacks and list them).

## Why
Owner's playtest: "Wow, it's actually pretty fun to play. It's challenging but manageable up to the point where I face
the mixed lines. It's hard to counter because I can't make my own mixed lines." Advisers proposed making the reserve the
answer; the owner rejected that: "Using a reserve like this feels like a band-aid. Since the enemy can't use a reserve,
that seems odd. And not being able to split forces like the enemy does seems to me like the player is at a disadvantage
from the start." and "I'm also not convinced on the back line not being able to fire - I mean cannons should be able to
fire over their men like they did in history." They approved this direction: BOTH SIDES PLAY BY THE SAME RULES. Their
decisions: splitting allowed, once per troop type; keep fog and scouting. They also said "the reserve mechanic is pretty
interesting" — keep it. Standing constraints: "easy to play and simple enough to understand"; calm and readable (a
variant was rejected as "a little too chaotic"); the player must always see why they won or lost; nothing hidden or
changed at the moment the player commits; one thumb; one real-time input at most (the single reserve swipe).

## The rules (identical for the player and the enemy)
1. TWO RANKS PER LANE. Each of the three lanes has a FRONT slot and a REAR slot per side. Any piece may stand in either.
   - Cannons in a rear slot fire over the rank in front of them from the start (both sides).
   - Infantry or Cavalry in a rear slot hold and step up to fight when their front rank is gone.
   - A lane's front rank fights the opposing front rank as now.
2. SPLITTING. A block of one troop type may be split ONCE into two halves (floor / ceil); the halves are independent
   pieces; putting one half onto the other rejoins them. So a side fields at most six pieces. The enemy's lines in data
   follow the same limit (at most two pieces per troop type, plus its reserve piece which counts as one of them).
3. RESERVE, both sides, from street 3. One piece may wait in reserve.
   - Player: as now — one swipe per battle sends it to a lane; it arrives 1.5 s later; if never sent it joins the centre
     at 7 s.
   - Enemy: its reserve is SHOWN at the line-up (a labelled box at the top with type and count) together with its
     stated rule in plain words, and it never deviates: "Their reserve joins their weakest lane at 3 s" (weakest = the
     lane where the enemy has the smallest share of its starting men still standing; ties go to the centre); a drum and
     a flag mark that lane 1 s before it arrives. Nothing about it is random or hidden once the line-up is shown.
4. OPEN LANES, both sides. A column that nobody faces holds its ground 3 s (countdown ring), then turns inward. This
   already applies to the enemy's unfaced column; apply it equally to a player block that faces an empty enemy lane.
5. FLANK RULE, both sides. Troops that join a lane from the side — a reserve, or the survivors of a won neighbouring
   lane — attack that lane's REAR rank first if it has one; otherwise the nearest enemy. One code path for everyone.
6. Everything else is unchanged: the triangle (Infantry beats Cavalry, Cavalry beats Cannons, Cannons beat Infantry),
   unit behaviour, fixed enemy sizes, last side standing, survivors march on, gates, "Your gates", Town Crier, fog and
   scouting (see below), art, animation, sound.

## Difficulty curve (one new thing per street; keep streets 1-4 as close to the live game as possible)
| Street | New thing |
|---|---|
| 1 College Landing | the triangle (as now) |
| 2 Market Square | lopsided enemy (as now) |
| 3 Duke of Gloucester St. | reserves — now BOTH sides have one; teach "They hold a reserve too" with one caption |
| 4 The Courthouse | fog and scouting (as now; see fairness note) |
| 5 The Capitol | two ranks and splitting: the enemy shows a stacked lane and a split type, and the player is taught they can do the same |
| 6 Governor's Palace | everything together, nothing new |
Rear slots and splitting are available to the player from street 5 only (hidden before, so early line-ups look exactly
as they do today). Before street 5 the enemy does not stack or split either.

## Line-up screen (the hard part: it must stay the clearest screen in the game)
- The line-up opens exactly as today: one block per troop type in the front slots (and the reserve box from street 3).
  A player who ignores the new tools can still play.
- From street 5: each lane shows a faint REAR slot behind the front slot on the player's side; the enemy's rear ranks
  are drawn behind their fronts as now.
- Gestures (one thumb, no modes): DRAG a piece to any slot or the reserve box (dropping on an occupied slot swaps the
  two; dropping on its own other half rejoins). TAP a piece (no drag) to split it in two: the second half appears in the
  nearest empty slot (rear slot of the same lane first) and a small "joined/split" tick shows the type has used its
  split. Tap targets at least 44 px; dragging and tapping must never be confused (movement threshold).
- Markers: keep ONE seal per lane for the front-against-front matchup (STRONG / EVEN / WEAK / OPEN, and the outnumbered
  cue, which must now count both ranks of a lane). When either side has a rear rank in that lane, add a small second
  seal offset behind it for "what follows" (your next piece against their next piece), visibly secondary. No more than
  two seals per lane, no numbers.
- Teaching on street 5: first, the enemy's stacked lane pulses with the caption "They stand two deep"; then a rear slot
  on the player's side pulses with a ghost hand dragging a block into it: "So can you"; when the player first lifts a
  block, a second hint: "Tap a block to split it". Six words or fewer per caption, each shown once per session.
- Fog fairness (street 4 on): previews show one column fully and "?" for the others; the enemy's total head-count is
  always shown and now includes its reserve; rear ranks and the reserve are hidden under "?" in previews but EVERYTHING
  (both ranks of every lane, the reserve and its rule) is visible at the line-up before the player places anything.
- The FIGHT button, timer, reserve box, drag-to-swap and all existing wording stay.

## Battle and feedback
- Rear cannons visibly fire over the front rank (ball arcs over heads); held rear ranks stand at ease, then step up
  when the front is gone (a short "second line steps up" beat, no text needed).
- The enemy reserve's entry is telegraphed (drum + flag 1 s before) and drawn arriving from the top edge into its lane.
- Reason lines must cover the new cases truthfully, e.g. "Their reserve cavalry broke your left", "Your second line
  held the centre", "Your cannons behind the infantry broke their column". Words Infantry / Cavalry / Cannons only.
- Sprite LOD must account for two ranks in a lane (size by the largest piece on the field; nothing overlaps).

## Enemy lines and balance
- Rewrite streets 3-6 enemy data to the same-rules model (each: up to two pieces per type, three lanes with optional
  rear ranks from street 5, one reserve piece from street 3). Keep total enemy head-counts close to the live game for
  streets 1-4; the enemy reserve on streets 3-4 should come out of the existing totals, not be added on top. Streets 5-6
  should show the enemy using a stack and a split in a way that teaches the player what is possible (e.g. street 5:
  Infantry split across two lanes, Cannons behind one of them, Cavalry on a flank, a small reserve).
- Update the bots in a copy of the tools (/tmp/sym-tools/, starting from /tmp/va-tools/bot.js): the smart bot must be
  able to split, stack and choose a reserve; add a "plain" bot that plays well but never splits and never uses a rear
  slot, and keep the careless bot. 200 runs each.
- Targets: smart bot clears street 5 about 75-80% and street 6 about 65-75%, full-run win 30-40%; plain bot does at
  least 10 points worse than smart on streets 5 and 6 (so the new tools matter) but is not hopeless (clears street 5 at
  least 45%); careless bot still reaches street 4 about half the time; streets 1-2 clear rates unchanged from the live
  game; share of smart-bot losses in which the reason line names the enemy reserve should not exceed about a third (it
  must not become the usual way to lose). Report the table and what you tuned.

## Verify (quick, by you)
Headless Chrome via Playwright (installed; executablePath /usr/bin/google-chrome; scripts in /tmp/va-tools/,
/tmp/qa-full/run.js, /tmp/vj/shots.js; #test hash enables window.__fpJump; the font request fails in the sandbox and
falls back, which is expected). 360x640 and 320x568 with touch: streets 1-2 behave as in the live game; street 3 with
the enemy reserve (telegraph, arrival, reason line); street 4 fog then full reveal at line-up; street 5 teaching
captions, drag a block into a rear slot, tap to split, rejoin, swap, send the reserve; a battle with rear cannons firing
over a front rank and a second line stepping up, on both sides; street 6; Victory and Defeated; restart resets splits
and slots; no console errors beyond the font request; frame time in the biggest battle. Screenshots to /tmp/sym-shots/;
LOOK at eight or more (line-up on streets 3, 5 at 360 and 320 with a split and a stack, mid-battle with rear cannons,
enemy reserve arriving, result lines) and fix what is unclear: if the street-5 line-up reads as cluttered, simplify
the drawing before adding anything.
Build with `python3 build.py` (single page, one Google Fonts link allowed, nothing else external).
Aim for about 75 minutes. Priority if short: rules 1, 2, 5 and the line-up UI; then the enemy reserve (rule 3); then
balance; then teaching polish.
Final reply, brief: the rules as implemented (note any place you had to deviate), the new enemy lines per street, the
bot table (smart / plain / careless) against the targets, what you verified and what you did not, screenshots looked at
and what you fixed after looking, and what you think is still unclear or weak.
