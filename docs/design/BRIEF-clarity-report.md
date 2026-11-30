# Build brief: battle report, learnable split/stack, human-fair difficulty (2026-11-29 13:00)

Owner's playtest of this same-rules test version: "Whew still very hard. I got to round 5 I think. Wasn't sure how to
mix my lines but by then my forces were pretty small anyway. Would be nice to have some sort of post-battle report to
see how many troops I lost. I only ended up using the reserve spot since I wasn't sure how to split."
Earlier, of the live game: "challenging but manageable up to the point where I face the mixed lines."
So three problems: (1) no account of losses; (2) splitting and the rear rank are not discoverable — the owner, who
knew they existed, could not work them; (3) it is too hard for a real person: armies shrink street by street and
arrive at street 5 too small. The bots said the opposite (smart bot wins 53% of runs) because the smart bot finds the
best line by simulating every option; a person cannot. Tune to a person-like bot from now on.
Standing constraints: "easy to play and simple enough to understand"; calm and readable; same rules for both sides;
the player can always see why they won or lost; one thumb; one real-time input at most. Words Infantry / Cavalry /
Cannons only. You own /home/claude/fp-symmetric/ only (not fp-variant-a, not fp-art/assets.js, not history.js content).

## 1. Battle report (after every battle, win or lose)
- The result sheet gains a compact report, readable at 320 wide: for each troop type on OUR side "started -> now" with
  the number lost (e.g. Infantry 36 -> 25, lost 11), and one line for the enemy ("Their 78: all down" or what was left on
  a defeat). Then the existing one-line reason. Use the troop icons; lining numerals; no walls of text.
- The Town Crier street report and the Victory / Defeated sheets use the same figures: Victory shows men raised, lost
  and standing across the run; Defeated shows the last battle's report and the run totals.
- The losses shown must equal the simulation's (check in the bot harness: started - now = counted deaths per type).

## 2. Stragglers return (softens the street-to-street squeeze; same rule for a side that survives)
- After a WON battle, half of the soldiers you lost in it (rounded down, per troop type) rejoin before the next street:
  "stragglers return". Show it on the report as a third number per type (e.g. "lost 11, 5 return") and animate them
  walking back into the group during the regroup beat. The enemy is wiped out when it loses, so the rule is symmetric in
  principle; say so nowhere, just apply it.
- This is a rules change: update data/logic and every place survivors are computed (carry-over, draft header, Victory
  totals), and the bots.

## 3. Make splitting and the second rank learnable (street 5 on)
The hidden tap did not work. Replace discovery-by-gesture with visible controls and a guided first use:
- SPLIT is a visible button: each whole block on the line-up shows a small labelled control beside its name, a seal
  reading "Split"; tapping it splits the block (second half goes to the rear slot of the same lane, or nearest empty
  slot). A split type shows "Join" on either half instead, which rejoins them. Tapping the block itself no longer
  splits (remove the tap gesture), so there is nothing to discover by accident and drag-to-move stays unambiguous.
- Replace the "½" suffix on a split block's label (it reads as "36 and a half"): show the half's real count only
  (e.g. "Infantry 18") with a small split mark (two short bars) before the name.
- REAR SLOTS read as places to put things: a clearly drawn dashed box labelled "second rank" in each lane (not a faint
  "rear"), sized like a block, which highlights when a dragged piece is over it.
- The small second seal (what follows in that lane) gets a tiny word under it: "then".
- A "Match their line" helper: on street 5 the first time, after the captions, show a button "Show me" that performs one
  sensible arrangement step by step with the ghost hand (e.g. splits your Infantry across the two lanes where they have
  Infantry in front... choose by the existing matchup logic, not by simulation; put Cannons in a second rank behind
  Infantry; leave the rest to the player), each step animated so the player sees what the controls do. The player can
  then change anything. On later line-ups a small "Suggest" button offers the same help on demand. It must only
  ever use rules the player has (split once per type, two ranks, one reserve piece).
- Teaching captions on street 5, each until the player has done the thing once this session (not timed out):
  "They stand two deep" -> "Put a block in the second rank" -> "Press Split to divide a block".
- The reserve stays as it is; the owner likes it and used it.

## 4. Difficulty for a real person
- Add a PERSON-LIKE bot to /tmp/sym-tools/ and tune to it: it steers to the gate whose type the HUD preview suggests
  (with some error: 20% of gates random), forms its line by the markers only (maximise STRONG, avoid WEAK; no
  simulation), sends the reserve to its worst lane at about 3 s, uses Suggest on streets 5-6 half the time and otherwise
  never splits or stacks, scouts never, answers the quiz right half the time.
- Targets with stragglers in: person-like bot reaches street 4 at least 85% of runs, street 5 at least 65%, clears
  street 5 about 45-55% and wins a full run about 15-25%; smart bot full-run 55-70% (do not chase it down; it is not a
  person); careless bot still reaches street 4 about half the time. Report army sizes at the start of each street for
  the person-like bot (median), since "my forces were pretty small" was the complaint: aim for a median of at least
  about 70 soldiers arriving at street 5 against an enemy of about 78.
- Prefer easing through stragglers and modest cuts to enemy sizes on streets 3-5 (10-20%) over changing unit rules.
  Keep street 6 a real finale. Street 4's enemy reserve of 54 Infantry (over half its army) should come down so that
  the reserve is a twist, not the main force (e.g. line 11 Cannons / 24 Cavalry / 24 Infantry, reserve 18 Infantry:
  tune by the bot).

## Verify (quick)
Headless Chrome via Playwright (installed; executablePath /usr/bin/google-chrome; scripts in /tmp/sym-tools/;
#test hash enables window.__fpJump). 360x640 and 320x568 with touch: a won and a lost battle report with correct
figures; stragglers walking back and the next street starting with the right army; street 5: captions persist until
done, Split and Join buttons, second-rank boxes highlight on drag, "Show me" plays through and leaves a valid line,
"Suggest" on street 6; Victory and Defeated sheets with run totals; restart; no console errors beyond the font request.
Screenshots to /tmp/sym-shots2/; LOOK at six or more (report after a win and after a loss at 320, street 5 line-up
before and after "Show me", a split block with its buttons, Victory). Run the bots (200 runs: person-like, smart,
careless) and give the table with median army sizes per street.
Build with `python3 build.py`. Aim for about 60 minutes; priority if short: sections 1, 3, 2, then 4.
Final reply, brief: what changed per section, the exact report layout and wording, the bot table against targets, what
you verified and did not, and what still seems unclear.
