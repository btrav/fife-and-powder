# Ideas: the ending, and what comes after it (2026-12-11)

Owner, after beating the whole game on a phone: "After the campaign is done, it should lead to some cool ending. Give me
some ideas."
Written by a game designer (mobile roguelites). Ideas only: nothing here is designed in detail, tuned or tested.
Standing rules respected throughout: easy, one thumb, calm and readable; same battle rules for both sides; nothing
hidden; a shareable link, not an app (no accounts, no server; progress lives in localStorage and can be lost).

## Where we are today

- Winning Yorktown's sixth place shows the normal report with one extra button, "The war is won"
  (game.js `drawReport`, kind `ending`), which opens `drawEnding`: one paper sheet with a two-line intro (19 October
  1781; Treaty of Paris), eight rows (campaign, won mark, "N raised, N fell" from that campaign's last winning run),
  totals, the kept upgrade icons, and "Campaign map". The Victory music plays on.
- What the save knows about the player's run (`fife-and-powder-progress-v1`): `won`, `upgrades` (in the order picked),
  `kinds`, `record { campId: { raised, fell } }`, `warWon`, `quick` (tallies, historic medals). It does not keep the
  army left standing at Yorktown, which troop type the player leaned on, Town Crier items read, or the date of the win.
  Several ideas below need one or two new fields; the house rule "fields are only ever added" covers them.
- The ending can only be seen again by winning Yorktown again. Nothing on the title or the map changes once the war
  is won (beyond the won marks).

Good endings in short-session games do three things: they slow down (the first non-hurried screen in hours of play),
they show the player their own story back to them (not the designer's), and they change the world afterwards so the
win is still visible next time the game is opened. The ideas are judged against those three.

The game has unusually good raw material for this: the very first street is Williamsburg, and the real army marched
out of Williamsburg to Yorktown on 28 September 1781 (the Crier already says so). The war ends ten miles from where
the player started. Every design below leans on that bookend somewhere.

---

## A. The ending as a moment: six designs

History notes: every period detail below is for the history agent to fact-check before it goes on screen (the
parley drummer on 17 October 1781, the surrender ceremony of 19 October with the garrison marching out between the
French and American lines and grounding arms, O'Hara and the sword, the feu de joie, the Treaty of Paris on
3 September 1783, Evacuation Day in New York on 25 November 1783, Washington resigning his commission at Annapolis on
23 December 1783, and the doubtful "World Turned Upside Down" story, which the backlog already wants as a myth-buster).

### A1. "The Parley": a cheap set piece before the sheet (SMALL)

What happens, in order:
1. The last battle of Yorktown ends as usual, but instead of the report sliding in, the field holds still for a beat.
2. Over the enemy's side, a single British drummer figure appears on a parapet line, beating the existing `parley`
   drum pattern (the fife stops). One caption: "17 October 1781. A drummer beats a parley." (~4 s)
3. A white cloth on a stick rises beside him. Caption: "Cornwallis asks for terms." (~3 s)
4. The ink "stamp" sound; a large woodcut stamp lands centre screen: "THE WAR IS WON". The Victory chain starts. Hats
   (small ink marks) go up from every soldier of the player's still standing on the field, a ripple from the flanks to
   the centre, the same flank-then-centre order the battles use. (~4 s)
5. "Tap to read the regiment's record" opens today's sheet unchanged.

- Length: about 12 seconds, then the existing sheet.
- This player's run: the hats rise from the player's own survivors of that very battle, with their own mix of
  Infantry, Cavalry and Cannons crews, so a player who won with 9 men left sees 9 hats; a big win looks big.
- Skip / replay: a tap anywhere jumps to step 4 (the stamp is the payoff; never skip past it on the first view).
  Replay: once `warWon` is set, the map header gains a small "The war is won" seal that opens the sheet; the parley
  itself does not need replaying (it belongs to the battle).
- Build: SMALL. Reuses the battle field, the `parley` and `victory` drum patterns, the stamp sound, existing figures
  (one drummer, one flag). No new data.
- Also cheap and worth doing with it: after `warWon`, the title screen shows the regiment's colours flying and a
  "1781" seal, and the map shows a thin ink line of march from Williamsburg to Yorktown. The win stays visible.
- Risk: very low. The only risk is it is "only" a flourish; on its own it may not answer "cool ending".

### A2. "The Surrender Field": form the line one last time (MEDIUM, interactive)

What happens, in order:
1. After the parley (A1 steps 1-3), a new place card: "Surrender Field, 19 October 1781." Backdrop: the Yorktown theme,
   daylight, a road down the middle of the screen.
2. The line-up screen the player knows, with a twist: two long lines along the road instead of three lanes. The left
   side is already filled: the French (white coats, the lily mark from the French gates). The right side is empty
   and says "Your army: form the line". The player's three blocks (their real survivors of the last battle) sit at the
   bottom as on every line-up. The player drags them into the right-hand line in any order. Nothing can go wrong:
   there is no wrong order, and "Suggest" fills it. This is deliberately the same gesture as every battle, with the
   threat removed. (20-40 s, player-paced)
3. "March them out" (the FIGHT button's place, same colour, new word). The British garrison marches down the road
   between the two lines in a long column, colours cased, to the slow march (`roguesMarch` is a jeer, so not that one;
   a slow fife air or drums alone). The player does nothing but watch. (~15 s)
4. At the end of the road the column grounds arms: the muskets in the column go down rank by rank, an ink pile grows.
5. The salute. Caption: "Hold to fire a feu de joie." Holding the thumb anywhere sends a rolling fire down the
   player's own line, man by man from one end to the other (the existing volley sound, sliced per soldier), then down
   the French line, then back up the player's. Letting go stops it; holding to the end completes three runs and
   triggers the Victory chain and the stamp "THE WAR IS WON". (10-20 s)
6. The regiment's record sheet (today's sheet, or A3's card).

- Length: 60-90 seconds on first play.
- This player's run: their real survivors form the line, so the feu de joie of a 60-soldier army takes visibly longer
  than one of 15, and the player's Cannons fire their own deeper note in the run. If the save gains one field,
  `finale { inf, cav, art }`, the scene can be rebuilt later from the save for a replay. The French line is fixed
  (fair: it is not the player's).
- Skip / replay: a "Skip" ink tab in the top corner from step 1 goes straight to the stamp and sheet. Replay from the
  map seal ("See the surrender again"), using `finale` (or the Yorktown starting army if the field is missing in an old
  save).
- Build: MEDIUM. New: a two-line layout of the line-up (the drag code exists), a scripted column march (the march
  renderer already draws columns of figures), the grounding animation, hold-to-fire input. No battle simulation.
  Text from the history agent (who stood where; the sword story as a second Crier card).
- Risk: medium. (a) Tone: a surrender is a moment of defeat for real people; keep it dignified (cased colours, no
  jeers, no Rogue's March), and let the Crier tell O'Hara's sword story plainly. (b) The "form the line" step is only
  fun if it is short and impossible to get wrong; if it reads as another puzzle, cut step 2 and let "Suggest" place
  them. (c) Hold-to-fire must work on a phone that is muted (the visible smoke run must carry it alone).

### A3. "The Regimental Record": a keepsake card to share (SMALL to MEDIUM, shareable)

What happens, in order:
1. After the stamp (from A1 or A2), instead of today's scrolling sheet: one tall woodcut broadside, sized to a phone
   screen (portrait, fits without scrolling at 360x640), drawn on the canvas:
   - Heading: the regiment's name. Generated, no typing (one thumb): the player picks from three names offered,
     built from their own run, e.g. by their largest troop type and the campaign with the fewest losses: "The Boston
     Gunners", "Marion's Own Horse", "The Saratoga Line". One tap picks; a small "another" shuffles.
   - A row of eight small campaign vignettes (the map's own art) with a won seal on each, and under each the "fell"
     figure.
   - Three big numbers: soldiers raised, soldiers lost, "standing at Yorktown".
   - The kept upgrades as icons in the order the player chose them (that order is already saved; it reads like a story:
     "first Paper cartridges, last Grapeshot").
   - One line chosen from the player's record, never generic: "Fewest lost: Stony Point (4)", "Hardest won: Saratoga".
   - The date the war was won and the game's address.
2. Two buttons under the card: "Share" and "Map". Share, in order of what the browser allows:
   - `navigator.share` with a short text and the link (and, where `canShare({ files })` works, the card as a PNG from
     `canvas.toBlob`);
   - otherwise "Copy" puts the text on the clipboard;
   - otherwise (inside a sandboxed artifact frame both may be refused) the card goes full-screen with a line
     "Take a screenshot to keep it", and the text appears selectable under it.
   The text version, plain and short, e.g.:
   ```
   Fife & Powder: the war is won.
   The Saratoga Line, 11 Dec 2026
   8 campaigns won. 642 raised, 211 lost, 38 standing at Yorktown.
   Kept: Paper cartridges, Scouts, Grapeshot, ...
   <link>
   ```
- Length: 10-30 seconds (as long as the player wants).
- This player's run: it is nothing but the player's run. Two players' cards will differ, which is what makes them worth
  comparing.
- Skip / replay: "Map" leaves at once. The card is always reachable afterwards from the map seal and the title, and it
  is redrawn from the save (needs `warWonAt` date, `finale`, and the chosen name: three added fields).
- Build: SMALL for the card on screen (today's sheet rearranged), MEDIUM with share-as-image and the fallbacks tested
  in the artifact frame, Safari and Chrome on phones.
- Risk: low for the card, medium for sharing (frame permissions vary; the screenshot fallback must be good enough on
  its own). One real benefit: it doubles as the player's proof of victory if localStorage is cleared (see the "service
  code" in section B).

### A4. "The Road Home": a last walk back up the Williamsburg street (MEDIUM to LARGE, interactive)

What happens, in order:
1. After the stamp, a card: "The army marches back through Williamsburg." The march screen of the very first street,
   the tutorial's Duke of Gloucester Street, autumn light, the player's Yorktown survivors marching.
2. The gates are not choices any more. Each signboard over the street is one of the player's campaigns, in the order
   they won them, showing that campaign's vignette and record ("Boston, 1775-76: 64 raised, 12 fell"). Passing under
   each one, the soldiers of that campaign leave the column (a small group peels off to the side and waves): the march
   mechanic of gathering, run backwards. The thumb still steers, as on every march, but both sides of the road lead
   under the same sign, so there is no wrong lane; steering only chooses which side the men wave from.
3. The Town Crier stands at the last gate, the one where the game first introduced him, and reads one closing
   item (A5's cards could live here).
4. At the end of the street only the colour party is left: a drummer, a fifer, the flag. They stop. The fife plays the
   first tune of the game, the one Williamsburg opened with, once through, and the sheet or card (A3) appears.
- Length: 90-120 seconds.
- This player's run: the order of the signs is the order they won the campaigns, the numbers are theirs, the number
  of men peeling off matches their record (scaled), and the march starts with their real Yorktown survivors.
- Skip / replay: "Skip" tab to the card; replay from the map seal (needs the order of wins: one added field
  `wonOrder`, or fall back to the map's order for old saves).
- Build: MEDIUM to LARGE. The march renderer, the Williamsburg street and the signboards all exist; new: a scripted
  march with "leaving" groups, signs carrying campaign vignettes, the closing music cue. The emotional idea (the army
  shrinking to the colours, back where you began) is the strongest in this document, and it uses the game's own verb.
- Risk: medium. A long walk without choices can feel like a cutscene; keep it under two minutes and keep the thumb
  steering. Historically the army went on from Yorktown, not home through Williamsburg in that order: present it as the
  regiment's own goodbye, and let the Crier tell what really happened next.

### A5. "The Crier's Last Broadside": an epilogue in five items (SMALL to MEDIUM)

What happens, in order:
1. After the stamp, the Town Crier screen the player already knows, but headed "Last broadside". Five short items, one
   per tap, each a woodcut panel and two or three sentences, each with a line about the player's own run under it:
   - 19 October 1781, the surrender ("Your regiment had 38 standing that day.");
   - the myth-buster: did the band really play "The World Turned Upside Down"? (already wanted in the backlog);
   - 3 September 1783, the Treaty of Paris ("Your war: 8 campaigns, 642 raised.");
   - 25 November 1783, the British leave New York;
   - 23 December 1783, Washington resigns his commission ("And your regiment goes home." Last line: what became of
     Williamsburg, closing the loop with the first item the Crier ever told).
2. No quiz on the last broadside (the war is over; it is a reward, not a test), or one optional quiz with a final
   "Crier's medal".
3. Then the record sheet or card.
- Length: about 60 seconds, player-paced.
- This player's run: one personal line per item; otherwise this is history's ending, which is right for a game whose
  Crier is a pillar.
- Skip / replay: each item is one tap, "Skip all" in the corner; replay from the map seal and from the Crier gallery
  (B6).
- Build: SMALL in code (the Crier screen exists), MEDIUM in content (five fact-checked items from the history agent,
  sources listed as for the others, five panels from the art kit).
- Risk: low. On its own it is the "school" ending; it works best as the tail of A1 or A2, not as the whole ending.

### A6. "Battle Honours": the colours, stitched one campaign at a time (MEDIUM, a lasting object)

What happens:
1. From now on, every campaign won sews its name onto the regiment's colours as a battle honour (a scroll on the flag
   in ink: "BOSTON", "SARATOGA"...). The flag appears on the title and the map header; the player watches it grow
   through the whole game. (This part is added to the existing campaign wins, not to the ending.)
2. At Yorktown's end, after the stamp: the flag fills the screen with seven honours and an empty scroll. Caption:
   "Hold to sew the last honour." Holding draws "YORKTOWN" stitch by stitch (as long as the thumb is down, about
   3 seconds), with a drum roll that resolves into the Victory chain on the last stitch.
3. The flag is then raised on the title screen for good, and is the centre of the shareable card (A3).
- Length: 15-20 seconds at the end; the build-up across the whole game is the point.
- This player's run: the order of the honours is their order of wins; a small stitched number under each honour is the
  "fell" figure (a regiment's record of cost, not just glory). Optional: the flag's field colour is the cosmetic choice
  of B8, so every player's flag looks a bit different.
- Skip / replay: the hold can be skipped with a tap (it completes at once); the flag is always visible afterwards.
- Build: MEDIUM. A drawn flag with scrolls (art kit), lettering along a curve, a hold-to-draw effect; the title and map
  must make room for it.
- Risk: low to medium. It touches screens players already like (title, map); keep the flag small there. Works best
  with A3 (it gives the card its centrepiece) and makes the ending land because it was promised all game.

### Summary of A

| Design | Interactive | Length | Cost | Best paired with |
| --- | --- | --- | --- | --- |
| A1 The Parley (+ title and map change) | watch, tap | ~12 s | small | anything: it is the base |
| A2 The Surrender Field (form the line, feu de joie) | yes: form, hold to salute | 60-90 s | medium | A1 before, A3 after |
| A3 The Regimental Record card (share) | pick a name, share | 10-30 s | small (medium with image share) | everything |
| A4 The Road Home (Williamsburg, men leave) | steer the last march | 90-120 s | medium-large | A3 after |
| A5 The Crier's Last Broadside | tap through | ~60 s | small code, medium content | A1 or A2 before |
| A6 Battle Honours on the colours | hold to sew | 15-20 s (+ all game) | medium | A3 |

---

## B. After the ending: what to give a player who has finished

The save can be lost (cleared site data, private tabs, Safari removing script-written storage for sites not visited
for a while, a different phone, the artifact frame's own storage). Anything that only lives in localStorage is fragile,
and the longer the post-game, the more a player has to lose. So one cross-cutting item comes first.

### B0. A "service code" (cross-cutting, SMALL, do it with whichever post-game ships)
A short code (about 12 letters) that encodes the whole meaningful save: campaigns won (8 bits), upgrades kept (8),
gate kinds (6), war won, the regiment name pick, best medals. "Copy my service code" on the map and on the record
card; "I have a code" on the title. Written as words in the game's voice: "Orderly book: KNOX-PAPER-7TRF". No server, no
account, and the shared text of A3 can carry it, so the share is also the backup. It costs little and turns "progress
can be lost" from a fear into a shrug. Honesty rule: a code can be typed by anyone, so nothing it unlocks should
pretend to be a verified achievement (no leaderboards, which need a server anyway).

### Ranking by value for cost

| Rank | Idea | Value | Cost | Notes on lost saves |
| --- | --- | --- | --- | --- |
| 1 | B1 Campaign medals on the map | high | small | medals live in the save; the service code carries them |
| 2 | B2 Veteran war | high | medium | a separate track; losing it loses the hard-mode wins only |
| 3 | B3 Daily battle | medium-high | small | nothing to lose but a streak; the day's battle is the same for everyone |
| 4 | B4 New orders (backlog ideas, one at a time) | high but uncertain | large, each | each order is a test build; losing the save relocks them (code fixes it) |
| 5 | B5 The British side (in Quick Play first) | medium-high | medium (Quick Play) / large (campaigns) | separate track |
| 6 | B6 Town Crier gallery | medium | small | needs a new "read" field; old saves show items of won campaigns |
| 7 | B7 Cosmetic regiment colours | low-medium | small-medium | trivial to lose, trivial to re-pick |
| never | B8 Endless road | low | medium | the best score is exactly what a cleared save takes away |

B1. CAMPAIGN MEDALS ON THE MAP (first). The map already lets a player re-enter campaigns; give each campaign three
small medals shown on its map seal, each a single clear condition: Won (exists), Few losses (lost no more than a printed
number of soldiers across the six places, so the line-up matters more than gathering), Plain kit (won with your upgrades
switched off for that run, the same switch Quick Play already has). 21 new medals across the seven campaigns,
Williamsburg could get "Few losses" only. Cheap because the rules, campaigns and switch exist; valuable because it turns
seven finished campaigns into seven reasons to replay with a goal, each explained in one line, nothing hidden. Bots set
the numbers. The record card (A3) shows the medal count.

B2. VETERAN WAR (second). After `warWon`, the map offers "March again as veterans". Same campaigns, same places, same
gates; the change is the house's own fairness rule applied the other way: every enemy line carries upgrades from the
same list of eight (two in the early tier, three in tier 2, four at Yorktown), shown as today with the "Theirs" icons and
named in the reason line. The player keeps all their upgrades (they earned them) and picks none new. Its own map marks
(a veteran star) and its own ending: the same ending as before, with "Veteran" on the card. Value: high, because it
reuses everything a finisher already loves and it is fair by construction. Cost: medium, almost all of it balance with
the existing bots (target: person-like bot with eight upgrades in the 30-40% band per campaign). Save: one new field
`veteran { won }`.

B3. DAILY BATTLE (cheap, good for a shared link). One Quick Battle a day, seeded from the date, so everyone with the link
gets the same armies and the same backdrop. One try counts (again is allowed, unscored). The result is a share line like
"Fife & Powder, 12 Dec: won, 31 of 80 standing" plus a tiny three-lane glyph of the player's line. No server needed (the
seed is the date), the generator and fairness check exist (`LOGIC.quickBattle`), and it gives the link a reason to be
passed around. Save: date of last play, a streak; if lost, nothing of the war is lost.

B4. NEW ORDERS. After the war, unlock the backlog's parked mechanics one at a time as "new orders from headquarters",
each as a Skirmish-sized trial on its own campaign (high ground at Boston, the night assault at Stony Point, the ambush
at Marion, giving ground at Cowpens). High potential and a lovely framing (the war goes on as variations), but every
order is a new battle rule, and the owner has kept them parked for clarity reasons. Each is a separate design and test
build. Recommend only after B1 and B2, and only the ones that survive their own test builds; never all at once.

B5. THE BRITISH SIDE. Same rules make it free in fairness terms; the cost is content. Cheapest real version: "Other
side" on each Historic Battle (hold Breed's Hill as Howe's men attacking, or hold Redoubt 10), with the medal
thresholds tuned for the reversed fight, red coats on the player's side, `britishGrenadiers` as the tune. Medium. A
whole British campaign path (Crier text from the other side, inverted enemy lines, a different ending) is large and
needs careful tone; not before the rest.

B6. TOWN CRIER GALLERY ("The Crier's file"). A page off the map: every Crier item seen, grouped by campaign, with its
panel and sources, the unseen ones as blank broadsheets ("not yet heard"). Small, and it suits a game whose history is a
pillar; it also gives the history agent's work a second life. Needs a new field of item ids seen; for older saves,
show the items of campaigns already won.

B7. COSMETIC REGIMENT COLOURS. Pick the flag's field colour and facings for your own figures from a few period
options, earned by medals (B1) rather than handed out. Low value alone (no shop, no social layer), but cheap if tied to
A6 and B1 as rewards. Keep the player's figures clearly distinct from the enemy's in every option: readability comes
first.

B8. ENDLESS ROAD (never build). It contradicts the thing the owner just asked for, an ending; it needs ever-larger
numbers to escalate, which works against "calm and readable" and the fixed, visible enemies; and its only reward is a
best score that lives in exactly the storage that gets lost, with no server to keep or compare it. The daily battle
gives the "one more go" itch at a fraction of the cost without any of that.
(Also never: accounts, leaderboards, or anything that needs a server; a "prestige" reset that wipes progress for
power, which turns the earned upgrades into a treadmill.)

---

## Recommendation (one page)

Ship first: A1 + A3 + A6's ending beat, in that order on screen, built as one small-to-medium job.
- A1 The Parley (about 12 s: drummer, white flag, the stamp, hats rising from the player's own survivors) gives the
  game a real moment instead of a button, using only what exists.
- A3 The Regimental Record card replaces today's scrolling sheet: one phone-sized broadside with a generated regiment
  name picked with one tap, the eight campaigns with their costs, raised / lost / standing at Yorktown, the upgrades in
  the order the player chose them, one personal line, the date, and Share (text and link, image where the browser
  allows, a screenshot prompt where it does not). It carries the service code (B0), so sharing is also the backup.
- The title and map change for good after the win (colours flying, a 1781 seal, the line of march), and the map seal
  reopens the card.
- Add A6 (honours sewn through the whole game, the last one held to sew) in the same pass if the art kit can provide a
  flag quickly; it is what makes the ending feel promised rather than tacked on.
- Then, if the owner wants something bigger, A2 The Surrender Field is the best interactive ending (the player's
  familiar line-up with the threat removed, and a feu de joie fired by their own survivors). A4 The Road Home is the
  most moving but the most build; keep it for a later pass.

Post-game next: B1 Campaign medals on the map (small, gives every campaign a fresh goal), then B2 Veteran war (medium,
fair by the game's own rule). B3 Daily battle is the cheap third, chosen if growth through the link matters more than
depth for finishers. Build B0 the service code alongside whichever comes first. Never: the endless road.

Save fields to add (only added, never changed): `warWonAt` (date), `finale { inf, cav, art }` (Yorktown survivors),
`regName` (picked name), `wonOrder` (for A4 and A6), later `medals`, `veteran`, `crierSeen`.

What to measure or ask in a playtest (no analytics server: watch, ask, and a local counter on the dev sheet):
1. Watch the first view. Does the player skip? Where? Do they say anything out loud at the stamp or the hats? A good
   ending gets a sound from the player; silence plus a skip tap at second 3 means it is too slow or too vague.
2. After the card: ask "What was your regiment called, and what was its hardest campaign?" If they can answer from the
   card a minute later, the card reflects their run; if they cannot, it is decoration.
3. Do they tap Share, or take a screenshot unprompted? Ask "Who would you send this to?" On a phone, check that the
   share or fallback actually worked inside the published artifact.
4. Ask "What will you do next in the game?" before showing any post-game. If the answer is "replay Saratoga better" or
   "try it harder", that is B1 / B2 confirmed. If it is "nothing", the medals must be visible on the map without
   explanation.
5. A day or two later: did they open the link again, and why? (Dev-sheet counters: ending views, skips, shares,
   service codes copied, campaigns replayed after the war.)
6. Clear the save on purpose with one tester who has won, then hand them their service code. Does restoring feel easy,
   and does the card still read as theirs?
