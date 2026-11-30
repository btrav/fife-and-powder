# Fife & Powder — shared contract (owned by Producer; agents do not edit)

Roguelite gate-drafting runner set in Revolutionary-era Williamsburg. Shareable web artifact,
played one-thumb in portrait on a phone. Milestone M0 = gray-box: rectangles and text only, no art, no sound.

## Design pillars (from the pressure test)
1. The in-run choice must survive: gates come from the player's deck (a pool) and appear as RANDOM
   left/right pairs. The player steers to pick one of each pair.
2. No snowballing: enemy strength scales partly with the player's crowd; comeback gates favour small crowds.
3. No dominant strategy: multipliers carry a cost or condition; order matters (add before multiply).
4. Three verbs only: add, multiply, gamble. 8 cards. Runs of about 5 minutes (6 stages; M0 may ship 3).
5. Easy to play: drag only, card text of six words or fewer, instant restart.

## Files and owners
| File | Owner | Purpose |
|---|---|---|
| docs/concept.md | Design | One-page concept |
| src/data.js | Design | Cards, starter deck, stages (data only, no logic) |
| src/logic.js | Engine | Pure rules, no DOM. Testable in Node |
| src/game.js | Engine | Canvas rendering, input, game loop |
| src/index.html | Engine | Page shell with CSS; loads data.js, logic.js, game.js by relative script tags |
| tests/*.js | QA | Node tests |
| build.py, docs/CONTRACT.md, tickets/BOARD.md | Producer | |

## Data interface (src/data.js)
Plain script. Must work both in a browser and in Node:

```js
var FP_DATA = {
  cards: [ /* Card */ ],
  starterDeck: [ /* card ids; repeats allowed */ ],
  stages: [ /* Stage */ ]
};
if (typeof module !== 'undefined') module.exports = FP_DATA;
```

Card:
```js
{ id: 'recruiting-table', name: 'Recruiting Table', verb: 'add' | 'multiply' | 'gamble',
  label: '+10',              // short text drawn on the gate, 6 chars or fewer
  text: 'Ten recruits join', // six words or fewer
  effect: Effect }
```

Effect (declarative; logic.js interprets it):
```js
{ type: 'add', value: 10 }
{ type: 'mul', value: 2 }
{ type: 'div', value: 2 }                       // round down, minimum 1
{ type: 'sub', value: 5 }                       // minimum 1
{ type: 'if', maxCrowd: 20, then: Effect, else: Effect }   // condition on current crowd (also minCrowd)
{ type: 'chance', outcomes: [ { p: 0.5, effect: Effect }, { p: 0.5, effect: Effect } ] }
{ type: 'seq', effects: [ Effect, Effect ] }    // apply in order (e.g. cost then benefit)
```

Stage:
```js
{ name: 'Market Square', gatePairs: 4,          // number of left/right gate pairs
  enemy: { base: 12, scale: 0.35 } }            // enemy strength = round(base + scale * crowdAtStageStart)
```

Crowd rules: integer, minimum 1 while alive, hard cap 999. Starting crowd 10.
Battle at the end of each stage: crowd = crowd - enemyStrength. If crowd <= 0 the run is lost.

## Logic interface (src/logic.js)
```js
var FP_LOGIC = {
  applyEffect(crowd, effect, rng) -> newCrowd,        // rng() returns [0,1)
  enemyStrength(stage, crowdAtStageStart) -> int,
  drawPairs(deckIds, count, rng) -> [[idLeft, idRight], ...],  // two different cards per pair when deck allows
  resolveBattle(crowd, strength) -> { crowd, survived }
};
if (typeof module !== 'undefined') module.exports = FP_LOGIC;
```

## Page rules (hosting constraints)
- Final output is ONE html file (build.py inlines the three scripts). No external scripts, fonts, images or network calls.
- No alert/confirm/prompt. No localStorage dependence (state lives in variables).
- Portrait, touch first (pointer events), also works with mouse. Canvas scales to the viewport; 60fps target.
- `<meta name="viewport" content="width=device-width, initial-scale=1">` (no viewport-fit=cover).
- Prevent page scroll while dragging (touch-action: none on the canvas).

## Ticket rules
- One agent per ticket. Edit only the files your ticket lists.
- When finished, append a "Handoff" section to your ticket file (what you did, anything unfinished, open questions)
  and set `status: review`. Only QA sets `status: done`.

---
# M1 additions (Producer, 2026-11-28)

## Producer decisions
- Stage names use the short forms in src/data.js. Each stage also gets a stable `id` (kebab-case) in data.js.
- Run target: 4.5 to 5 minutes for a full 6-stage win. Engine paces a stage at about 4.5 s per gate pair plus
  lead-in and battle; data sets `gatePairs` to 5-7 per stage (about 30 s a stage). Between-stage steps add ~15-20 s.
- Between-stage order after a cleared stage: battle result -> Town Crier (history) -> Draft -> next stage.
  After the final stage: Town Crier -> Victory (no draft).

## New files and owners
| File | Owner | Purpose |
|---|---|---|
| src/history.js | History (Design) | Town Crier lessons, data only |
| src/index.html | Engine | now loads FOUR scripts in order: data.js, history.js, logic.js, game.js |

## Draft
- After each cleared stage except the last, offer 3 different cards drawn uniformly at random from ALL of
  FP_DATA.cards. The player must pick exactly one; its id is pushed onto run.deck (duplicates allowed). No skip.
- Logic: `FP_LOGIC.draftOffer(allCardIds, count, rng) -> [ids]` (distinct; fewer if the pool is smaller).
- The draft screen shows each card's label (large), name, verb, and its `text` field. Tap a card to pick it.

## Data additions (src/data.js, owner Design/Balance)
- Stage gains `id: 'market-square'`.
- `FP_DATA.quizBonus` = integer recruits added for a correct quiz answer (wrong answer: nothing).

## History interface (src/history.js)
```js
var FP_HISTORY = {
  lessons: [ {
    id: 'gunpowder-incident',
    stageId: 'market-square',          // which stage's Town Crier it belongs to (2 lessons per stage)
    title: 'The Gunpowder Incident',   // five words or fewer
    body: 'Two short sentences, 45 words or fewer in total.',
    quiz: { question: '...', options: ['A', 'B', 'C'], answerIndex: 1 },   // exactly 3 options
    sources: [ { title: '...', url: 'https://...' } ]   // at least one reputable source per lesson; NOT shown in game
  } ]
};
if (typeof module !== 'undefined') module.exports = FP_HISTORY;
```
Engine: after a cleared stage pick one lesson at random whose stageId matches (avoid repeating within a run);
show title + body as a "Town Crier" broadside with a Skip button and the quiz below it; answering shows
right/wrong, and a correct answer adds FP_DATA.quizBonus to the crowd (clamped). If no lesson matches, skip the step.

## Producer decision (user-approved, 2026-11-28 11:06)
- Stage display names: "The Wharf" -> "College Landing"; "Courthouse Green" -> "The Courthouse".
  Stage ids stay `the-wharf` and `courthouse-green` so lessons keep matching. Producer applies this to
  src/data.js and docs/concept.md after T-05 hands off (data.js is locked by the Balance agent until then).

## M1.1 addition: conditional gate labels (user feedback 2026-11-28: "?" labels are confusing)
- A card whose top-level effect is `{ type: 'if', ... }` carries three extra data fields and NO "?" in `label`:
  `when: 'Crowd 30 or less'` (plain words, five words or fewer), `thenLabel: '+20'`, `elseLabel: '+3'` (six chars or fewer each).
  `label` stays as the headline form used where no crowd is known (same as thenLabel).
- On a gate, the engine evaluates the condition against the CURRENT crowd every frame and shows the label that
  will actually apply (thenLabel or elseLabel) large, with the `when` text small beneath plus a clear met / not met
  marker that does not rely on colour alone. What the gate shows is what the player gets.
- On the draft screen a conditional card shows both outcomes: thenLabel with the `when` text, and "otherwise" elseLabel.
- "?" is reserved for gamble (chance) gates only.

---
# M1.2 iteration: glanceable gates (user playtest feedback 2026-11-28 14:15)
Feedback: army-size conditions on gates feel odd and, once shown as "otherwise", make the choice too easy; the player
does not read gate labels; "crowd" should be "army". This section SUPERSEDES "M1.1 addition: conditional gate labels"
and any earlier rule it conflicts with.

## Rules
1. Wording: every on-screen "crowd" becomes "army" (HUD "ARMY", quiz/draft/battle text, floats). Code identifiers may stay.
2. No conditions on cards: no card's effect may contain `{type:'if'}` anywhere. Remove `when`, `thenLabel`, `elseLabel`.
   Multipliers pay a flat up-front cost via `seq` (e.g. sub 8 then mul 2, label "-8 x2"); non-integer `mul` values are allowed
   (logic rounds down).
3. Every card has `risk: 'safe' | 'bold'` and `icon: '<key>'`.
   safe = a certain gain (adds). bold = multipliers with a cost, and gambles (`chance`).
4. Gates are glanceable: a gate shows ONLY its icon and its `label` (very large), with colour AND shape by kind:
   safe / bold / gamble (a bold card whose effect contains `chance`; label shows both outcomes and the gate carries a "?"
   mark) / hazard. No card name, no verb tag, no sentence text on gates. Reading happens on the draft screen, which shows
   icon, name, risk tag, label and `text` for each offered card.
5. Safe-vs-bold dealing: each gate pair is one safe card and one bold card drawn from the deck:
   pick one entry uniformly from the deck's safe entries and one uniformly from its bold entries (independent draws with
   the deck's multiplicities, no depletion), then assign left/right at random. If the deck has no safe or no bold
   entries, fall back to FP_LOGIC.drawPairs behaviour for that pair.
6. Hazard gates: `FP_DATA.hazardCards` is a list of Card objects with `risk: 'hazard'` (never in decks or drafts).
   A stage may carry `hazard: { cardId: 'tax-collector', pairs: 1 }`. For such a stage choose `pairs` distinct pair
   indices uniformly from 1..gatePairs-1 (never the first pair); in each chosen pair one side, picked at random,
   is replaced by the hazard card. The player always passes one gate of every pair (no way to skip a pair).
7. Logic (Engine): `FP_LOGIC.dealStagePairs(deckIds, gatePairs, hazard, riskOf, rng) -> [[leftId, rightId], ...]`
   where `hazard` is the stage's hazard object or null and `riskOf(id)` returns 'safe' | 'bold' | 'hazard'.
   Existing functions keep working unchanged.
8. Draft: unchanged (3 distinct from all FP_DATA.cards, pick 1), but the draft screen must make safe vs bold obvious.

---
# M1.3 iteration: troop types, layer 1 (user direction 2026-11-28 17:37)
The owner wants a second dimension beyond numbers: infantry, cavalry and cannons, with a who-beats-whom rule, and it
must stay easy to play and simple to understand. This section SUPERSEDES the M1.2 card rules (safe/bold/gamble/hazard,
multipliers, dealStagePairs) for the live game. Old logic functions stay in logic.js for their tests but are unused.

## Player-facing rules (keep to exactly these; nothing hidden, no arithmetic required)
1. Three troop types, each with a colour AND an icon: Infantry (blue), Cavalry (gold), Cannons (charcoal).
2. One rule: Cannons beat Infantry, Cavalry beats Cannons, Infantry beats Cavalry.
3. Each stage's enemy is ONE type with a strength number, shown from the start of the stage, with the answer spelled out:
   e.g. "Enemy: Cavalry 60 - bring Infantry".
4. A gate is one troop icon + one number in that type's colour (e.g. gold "+6" = six cavalry). Nothing else on the gate.
5. In battle every soldier counts 1; soldiers of the type that beats the enemy count 2. Your strength must exceed the
   enemy's strength. The HUD shows your current strength against this stage's enemy live (number and a bar).
6. Stage 1 uses only two troop types on its gates, to teach one matchup.

## Data (src/data.js)
```js
var FP_DATA = {
  types: [ { id: 'inf', name: 'Infantry', beats: 'cav' }, { id: 'cav', name: 'Cavalry', beats: 'art' },
           { id: 'art', name: 'Cannons', beats: 'inf' } ],
  startArmy: { inf: 10, cav: 0, art: 0 },
  cards: [ { id, name, unit: 'inf'|'cav'|'art', value: 6, icon, label: '+6', text } ],   // adds only in layer 1
  starterDeck: [ ids ],                      // must contain all three unit types
  stages: [ { id, name, gatePairs, gateTypes: ['inf','art'] /* optional: restrict gate types this stage */,
              enemy: { type: 'cav' | null /* null = drawn at run start */, base, scale } } ],
  quizBonus: 8                                // added as Infantry
};
```
Stage ids, names and order stay as they are (lessons key on ids).

## Logic (src/logic.js, pure, Node-loadable; add these, keep all existing functions working)
- Army = `{ inf, cav, art }` non-negative integers; total capped at 999 (an add that would exceed the cap is trimmed).
- `armyTotal(army)`; `addUnits(army, unit, n) -> army` (new object).
- `counterOf(typeId, types) -> typeId` that beats it.
- `battleStrength(army, enemyType, types) -> int` = sum of counts, with the countering type counted twice.
- `typedEnemyStrength(stage, armyTotalAtStageStart) -> int` = round(base + scale * total).
- `resolveTypedBattle(army, enemyType, enemyStrength, types) -> { survived, strength, army }`: survived iff
  strength > enemyStrength. Survivors: each type's count is multiplied by (strength - enemyStrength) / strength and
  rounded down; if survived and the total would be 0, one soldier of the largest type remains.
- `rollEnemyTypes(stages, types, rng) -> [typeId per stage]`: a stage's fixed `enemy.type` is kept; null ones are drawn
  uniformly from the types, never equal to the previous stage's type.
- `dealTypedPairs(deckIds, gatePairs, unitOf, gateTypes, rng) -> [[leftId, rightId], ...]`: eligible entries are the
  deck entries whose unit is in gateTypes (all if gateTypes is absent). For each pair: first card uniform from the
  eligible entries; second uniform from eligible entries of a DIFFERENT unit type (if none, a different card; if none,
  the same card); random sides. Independent draws with multiplicity, no depletion.
- Draft unchanged: `draftOffer` gives 3 distinct cards from all FP_DATA.cards; the picked id joins the deck.

## Flow changes
- Enemy types for the whole run are rolled once at run start. The draft screen shows the NEXT stage's enemy type and
  the troop type to bring, so drafting has a purpose.
- Quiz bonus adds Infantry. Restart resets army, deck and enemy types.

## M1.3 pace rules (owner-approved 2026-11-28 17:47; supersede earlier flow/pacing rules where they conflict)
1. Battles resolve themselves: result shown for about 1.5 s (2 s at most), no tap needed. Defeat still stops on the
   Defeated screen.
2. One between-stage screen: the Draft. The Town Crier is opt-in from it: a strip on the draft screen shows the lesson
   title and a button "Read & answer: +N infantry". Tapping it opens the existing Town Crier sheet (lesson + quiz, same
   stable layout, Skip returns); after answering or skipping the player returns to the draft screen, where the strip
   shows the result (bonus claimed / answered / not read) and cannot be claimed twice. Picking a card starts the next
   stage. New flow: stage -> battle (auto) -> Draft (with optional Town Crier) -> next stage.
   After the final stage: battle (auto) -> Victory; the Victory screen offers that stage's lesson as an optional read
   (no bonus).
3. Speed ramp: seconds between gate pairs by stage = 4.5, 4.2, 3.9, 3.6, 3.3, 3.0 (stage 1 to 6; for other stage
   counts interpolate linearly from 4.5 to 3.0). A gate must be fully visible for at least 1.5 s before the army
   reaches it. Lead-in and battle approach shrink in proportion.
4. Target: a full win takes about 3 to 3.5 minutes for a player who skips the history, under 5 for one who reads it all.

## M1.3 rule change: when enemy strength is fixed (Producer, 2026-11-28)
Problem found in T-23: with enemy strength = round(base + scale * army total at stage start) and scale 0.85, the quiz
bonus raises the next enemy almost as much as it helps, so reading the history is nearly worthless.
Rule: the NEXT stage's enemy strength is fixed at the moment the previous battle ends, from the surviving army total,
BEFORE any quiz bonus. Stage 1 uses the starting army. The draft header shows that fixed number; a quiz bonus raises
only the player's side. (`typedEnemyStrength(stage, total)` is unchanged; only the moment it is called changes.)

## M1.3 retune and simplicity cuts (Producer, after QA T-22, 2026-11-28)
- Data (applied by Producer, verified with tests/balance-sim-m13.js, 20,000 runs): quizBonus 4; cavalry cards 5/7/9 like
  the other types (fixes cannon-enemy stages being ~20 points harder); stage bases 10, 47, 58, 65, 72, 81.
  Result: colour-aware 47.8% reading / 28.4% skipping; numbers-only 11.7% / 3.6%; random under 1%.
- Waived: the T-21 criterion asking for the triangle during play (QA advised against more HUD).
- Simplicity cuts for the engine (ticket T-25):
  1. One place for the strength number during play: keep the pill under the army ("S / E"); HUD row 3 becomes just the
     bar and a state word.
  2. Never show "BEHIND". Until ahead, the state reads "N more needed" (N = enemy strength - your strength + 1); once
     ahead, a check mark and "AHEAD".
  3. HUD row 1 drops the stage name; show "Stage N of M: <name>" as a banner for ~1.5 s at stage start instead.
  4. The "x2 vs <type>" float appears only in stages 1 and 2.
  5. No aim outline on a gate until the player has moved the army this stage.
  6. Draft tag reads "BEATS <ENEMY TYPE>" (e.g. "BEATS INFANTRY"), not "BEATS NEXT ENEMY (<type>)".
  7. Town Crier sheet header no longer shows "Army N".
  8. Victory: only an explicit "Play again" button restarts; other taps do nothing.
