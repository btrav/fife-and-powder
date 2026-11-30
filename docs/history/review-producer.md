# Producer review: Fife & Powder (2026-11-28)

Reviewer: outside mobile game producer (hybrid-casual / runner / gate games). Read: CONTRACT.md, concept.md, BOARD.md,
T-16/T-20/T-21/T-23/T-24/T-25, current-build screenshots, the owner's two reference screenshots.

## 1. Where the project is

**Proven:** the pipeline works. The single-file build runs on touch, tests and the build pass, the history content is
fact-checked, and the owner plays every build and gives clear feedback. That last one matters most. The counter
triangle is readable (title screen, "bring X").

**Not proven:** that one second of play feels good. Four iterations changed what is printed on the gates and how the
end-of-stage subtraction works. The core verb never changed: drift left or right, pass a label. The payoff never
changed either: a 1.5 s countdown on a red banner ("REDCOATS Cannons 0"). Nothing on screen fights. The owner has been
telling us the same thing in four different ways: "not reading labels", "keep it fast", "another dimension", and now
"missing the satisfaction of real-time elimination". All four mean the toy isn't fun yet. We kept answering with rules.

**Why a big army loses.** Enemy strength = base + 0.85 x your army, so growing your army barely helps (pillar 2, "no
snowballing"). The enemy is a number, not a crowd, so "Infantry 65" doesn't look like 65 of anything. The defeat screen
(67 vs 71) comes after a stage with no moment to react. The genre fantasy *is* snowballing. Pillar 2 works against it.

**Process mistakes (director and team):**
- **Balanced before the game was fun.** 20,000-40,000-run sims tuned win rates to 35-50% on a loop that is now being
  replaced. The targets came from a spreadsheet, not from play.
- **Polished the HUD on a dying loop.** T-25 has eight HUD cuts. QA checked pixel colours, tap guards at 68 ms and two
  viewports.
- **Specs were written as text, not feel.** Acceptance criteria describe structure and never describe a feeling. The
  contract is a chain of "this SUPERSEDES" sections, so no one can hold the current game in their head.
- **Requests were built literally.** "Infantry/cavalry/cannons" became a full system with draft tags and quiz
  coupling. Nobody asked what the owner wanted to feel first.
- Housekeeping: BOARD.md says T-20..T-23 are "todo" while the tickets say done or QA'd, and 5 stale tests still fail.

## 2. What the latest feedback really asks for

**Fantasy:** "My little army mows down a horde, and I can *see* my choices pay off."
**Toy:** a squad at the bottom of a lane fires up it nonstop into a visible enemy crowd walking down. Gates add men or
firepower mid-fight. Every choice shows up within a second as more enemies dropping.
**Strategy, in the owner's words "planning troops"**, should show in *how the fight looks*, e.g. cannons blasting
holes in an infantry block. It should not need a strength formula. Mixed enemy waves give the troop choice a job.

The reference ads are a known pattern. The gate runner began as a hyper-casual trope and is now a mini-game and ad
format, valued for immediate feedback and for "a strategic layer to reflex-based gameplay"
([Game Industry Library / Lancaric](https://gameindustrylibrary.com/documents/brutally-honest-the-evolution-of-gates-runner-mechanics)).
Those ads often show proxy play, not the shipped game
([AppGrowing](https://appgrowing.net/blog/en/how-last-war-uses-proxy-minigames-to-package-strategy-gameplay/)), and
retention in hits like Mob Control comes from the meta, not the core
([maf.ad](https://maf.ad/en/blog/mob-control-analysis-hybrid-casual/)). For a link-shared web game the 2-3 minute core
*is* the product, so it has to carry itself.

**Smallest test:** a throwaway one-file toy. Blue squad auto-fires. Red dots with HP walk down the lane. +N / x2 gates.
One boss with an HP number. No types, draft, history or HUD beyond a kill count.

## 3. Plan for the next three iterations

| # | Build (timebox) | Question it answers | Keep if | Kill / rethink if |
|---|---|---|---|---|
| 1 | **Toy** (new file, ~40 min to owner): lane, auto-fire, dense enemy crowd, side gates (+men, +fire rate), one boss. Hit flash, enemy pop, kill count are *in scope*: they are the core, not polish. Dev panel with 3 sliders (fire rate, enemy speed, gate size). | Is steering while shooting fun? | Owner plays 3+ runs unprompted and tunes the sliders | Owner says "fine": try a sliding-army-vs-horde collision variant instead of bullets |
| 2 | **Types in real time**, two variants picked on the title screen. A: gates change the *whole squad's* weapon (musket / cavalry charge / cannon splash). B: a mixed squad, gates add a type. Enemy waves are mixed (cavalry rush, infantry block). | Do troop choices matter and stay readable without a HUD line? | After a loss the owner can say *why* | The game needs "bring X" text to work: the rule is too abstract, so simplify |
| 3 | **Wrap**: 4-5 short waves with a boss, a pick-1-of-3 upgrade between waves (e.g. "cannons splash wider"), defeat screen with score and one history line. | Does planning between waves change how the next wave plays? | Owner picks upgrades on purpose, not at random | Draft feels like a menu: cut it to one pick per run |

**Do not touch until iteration 1 passes:** art, sound, balance sims, history content or quizzes, HUD work, T-25, Stratego
and Risk layers, viewport and tap-guard QA. Freeze the current build as "v0.3 gates" and don't fix it further.

## 4. Process changes

- **QA at prototype stage takes 5-10 minutes.** It loads on a phone-size viewport, has no console errors and holds 60
  fps with about 300 enemies. QA sends a 20 s clip or 3 screenshots and three first-time-player notes. No sims and no
  pixel checks. Full QA only on a release candidate.
- **Simulation** is worth it only once the design is frozen and you are tuning numbers. Keep it small (around 1,000 runs,
  seconds) to catch broken extremes: unwinnable, trivial, runaway. Don't aim for win-rate bands. The owner's hands
  beat the bot for feel.
- **Get builds to the owner within about 45 minutes.** Publish first, check after. Put variants A and B side by side on
  the title screen. Ask three specific questions ("Which felt better? When did you stop paying attention? Why did you
  lose?"). Put tuning sliders in the build so the owner tunes feel directly.
- **Specify by feel.** Each ticket is a reference image plus three sentences: what should feel good, what the player
  sees, and what changed. Replace CONTRACT.md with a one-page "current game" doc and archive the superseded sections.
- **Agents:** one builder who owns the whole toy file (drop the data/logic/game split for now), you as director, and one
  short QA pass. Park Design/Balance, History and Fact-check until iteration 3. Parallel design + engine agents add
  coordination cost to a 1,000-line toy.

## 5. Scope and fit for "a fun shareable artifact"

**Realistic done:** a 2-4 minute run with one lane shooter and gates. Three troop types. 4-5 Williamsburg stages, each
ending in a boss (e.g. the Governor's Palace). A pick-1-of-3 upgrade between stages. An end screen with a score and a
"beat my Williamsburg" share line. Ink-and-paper art, a fife sting on the win, a drum hit on the boss.

**Over-scoped for that goal:** the Stratego and Risk layers. Nine-card deck building. A quiz-bonus economy tied to
balance (it already forced a rule change, T-24, and a retune). Twelve lessons with quizzes. Six stages. A three-row
HUD. The 999 cap.

**History and theme, best value for least cost:**
- The theme lives in what you *see*: a redcoat horde against a blue Continental squad (the genre's red-vs-blue fits for
  free), stage names, and boss names.
- History works best as one short "Town Crier" line on the defeat and victory screens, where players wait anyway.
  Keep the quiz optional and outside the balance.
- Reuse the existing fact-checked lessons. Don't write new ones until iteration 3. Keep the "game convention" note on
  the triangle.

## 6. Top risks

| Risk | Early signal | Mitigation |
|---|---|---|
| Real-time fighting feels flat in gray-box (no hit feedback, or the phone can't draw a dense horde) | Owner's first words on the toy are "OK" not "ooh". FPS drops on the owner's phone at 200+ enemies | Hit flash, pop and numbers are part of the toy. Draw enemies as cheap batched dots. Test on the owner's phone in iteration 1 |
| Strategy and real time fight each other, and troop types turn back into hidden arithmetic | Owner can't explain a loss. A HUD line or tip is needed to make the counter work | The counter must be visible as an effect (splash, charge). Mixed waves. No hidden scaling |
| Process drift and owner fatigue: requests become spec additions, QA waits get long, scope creeps (layers, history) | More than 1 hour between owner playtests. A ticket with no feel criterion. The contract growing again | Timebox each iteration to 45-60 minutes from idea to owner. One builder. Show A/B variants. A "not now" list on the board |
