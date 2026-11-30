# Build brief: campaign map and the first three campaigns (2026-11-29, branch `campaigns`)

Owner's direction, in their words:
- "I see Williamsburg as kind of the intro/tutorial. So only simple gates for that campaign. The future ones should
  unlock the other types of gates."
- "After Williamsburg, I'd like to see the campaign map open up with 7 different campaigns (including the swamp fox
  Marion, Boston, Trenton, etc.) each with their own backdrops."
- "Consider each campaign as starting with its own army. With upgrades that stay (so semi rogue-like). And a general
  progression of campaigns (starts with 3 early ones, then 3 mid to late ones, then final at Yorktown)."
- "begin making the new campaigns similar to Williamsburg but with the new cards, upgrades, art, etc (just not the new
  proposed mechanics)". The parked mechanics are in docs/BACKLOG.md: do NOT build any of them.
Standing rules: easy to play, simple to understand, one thumb, calm and readable; same battle rules for both sides;
fixed visible enemy sizes; the player can always see why they won or lost; words Infantry / Cavalry / Cannons / army.
Williamsburg must play exactly as it does on `main` (same bot numbers).

## This slice
The map with all eight places, and the three EARLY campaigns playable: Boston, Trenton and Princeton, Saratoga.
Stony Point, Marion in the swamps, Cowpens and the Carolinas, and Yorktown appear on the map as locked ("to come").

## Flow
Title -> Williamsburg (unchanged). Winning Williamsburg opens the CAMPAIGN MAP. From then on the title offers
"Campaign map" as well as "Williamsburg". The three early campaigns can be played in any order. Winning all three
unlocks the mid-to-late tier (not playable yet: show "to come"). After a campaign is WON the player picks one upgrade
of three, kept for good. Losing a campaign returns to the map with nothing lost.
Progress (campaigns won, upgrades owned, gate types unlocked) is saved in localStorage inside try/catch under one key;
if storage is unavailable or empty the game still works and progress lasts for the session. Under the #test hash
everything is unlocked and `window.__fpCampaign(id)`, `window.__fpProgress(obj)` exist for tests.

## The map screen
A period engraving of the colonies' coast, portrait, ink on paper: eight named places with a small vignette each, a
dotted road linking them in tiers (Williamsburg; then Boston, Trenton, Saratoga; then three; then Yorktown), a ribbon
or seal on each campaign won, a lock on those not open with one line saying what opens them. Tap a place: a card with
its name and years, one line of flavour, its starting army, the gate type it features, and "March". A row of owned
upgrades along the bottom. Must fit 320x480 to 360x640 using the measured-layout rule already in the game (shrink to
the text floors, then scroll).

## A campaign
Same loop as Williamsburg: six streets (here "places"), march under gates, form the line, battle, add one more gate,
Town Crier. All Williamsburg rules are on from the first street (reserve on both sides, two ranks, splitting,
Show me/Suggest stay available); fog and scouting from street 3. No tutorial captions except one for the campaign's
new gate type the first time it appears.
- Own starting army and own starting gates (the army does not carry over):
  Boston: militia, mostly Infantry (e.g. Infantry 14, Cannons 2 arriving by street 3 via gates: "Knox's guns").
  Trenton and Princeton: a small mixed force (e.g. Infantry 8, Cavalry 2, Cannons 3), shorter streets, faster.
  Saratoga: Infantry and Cannons strong, little Cavalry (e.g. Infantry 12, Cannons 4, Cavalry 0).
  These are starting points: tune with the bots.
- Own enemy lines, fixed and shown as now, with a character: Boston's enemy is Infantry-heavy regulars; Trenton's has
  Cannons in the second rank (Hessian guns) and is smaller; Saratoga's is large with a strong reserve.
- Own backdrop (see Art), own tunes per street chosen from the eight in music/tunes.js (config only), own six place
  names and Town Crier items (see History).
- Difficulty: with NO upgrades the person-like bot wins each early campaign about 20-30% of runs and reaches place 4
  at least 85%; with three typical upgrades about 40-50%. The careless bot rarely wins. Report the tables.

## New gate types (march only; these are the "new cards")
Gates still come as now (check how rows are laid out in data.js / game.js and keep that). Each campaign FEATURES one
new type: it appears on that campaign's streets from the start and among its draft cards. Winning the campaign adds
the type to the card pool of every other campaign except Williamsburg, which keeps plain plus gates for ever.
- TRADE gate (Boston): gives up some of one troop type for more of another, both printed on the sign
  ("-4 Infantry  +5 Cannons"). Never takes a type below zero; if you cannot pay in full it gives pro rata.
- RISK gate (Trenton and Princeton): odds printed on the sign as pips or a plain fraction ("2 in 3: +9 Infantry,
  1 in 3: -3"). Rolled as you pass, with a stamp showing the result. Expected value a little above a plain gate.
- MULTIPLIER gate (Saratoga): "x2 Cavalry" doubles one troop type, with a printed cap ("up to +15"). Rare.
Each needs: a signboard that reads at marching speed (icon + at most four characters big, detail small), a chip in
the "Your gates" row, a draft card with the line "A x2 Cavalry gate (up to +15)" style wording, a one-time caption,
and the bots must understand it. Art supplies icons via FP_ART (see Art); fall back to plain drawing if missing.

## Upgrades (kept for good; numbers only, no new battle rules)
After a campaign win: "Choose one to keep" with three cards drawn from those not owned. Owned upgrades show on the
map, on the line-up header as small icons, and the battle report names any that mattered in the reason line where
that is cheap to do. Starting list (tune the numbers):
Better powder (muskets and cannons +10% damage) · Paper cartridges (Infantry fire 10% faster) · Bayonet drill
(Infantry's edge over Cavalry larger) · Grapeshot (Cannons' edge over Infantry larger) · Sabres and remounts
(Cavalry's edge over Cannons larger) · Surgeon's wagon (stragglers 50% -> 65%) · Scouts (scouting costs 1, not 2) ·
Recruiting sergeant (every campaign starts with +4 Infantry).
The player's upgrades apply to the player only; that is the one place the sides differ, and it must be visible.
Early-tier enemies have none. Upgrades do not apply in Williamsburg.

## Contracts with the two other agents working in parallel
ART (art/assets.js, owned by the art agent; do not edit): the game should call these if present and fall back to the
current Williamsburg drawing if not:
- `FP_ART.THEMES[campaignId]` with campaignId in williamsburg | boston | trenton | saratoga: palette and options, and
  the existing street / ground / house / paper drawing functions accept `{ theme: campaignId }`.
- `FP_ART.vignette(ctx, placeId, x, y, w, h)`: small picture for a map place (all eight ids: the four above plus
  stonypoint | marion | cowpens | yorktown). `FP_ART.mapBase(ctx, x, y, w, h)`: the engraved coast and paper.
- `FP_ART.gateTypeIcon(ctx, kind, x, y, size, opts)` with kind trade | risk | multiplier.
- `FP_ART.upgradeIcon(ctx, id, x, y, size, opts)` with ids powder | cartridges | bayonet | grapeshot | sabres |
  surgeon | scouts | sergeant.
HISTORY (game/src/campaign-history.js, owned by the history agent; build.py must inline it before game.js):
`var FP_CAMPAIGN_HISTORY = { boston: { places: [six {id, name}], lessons: [...] }, trenton: {...}, saratoga: {...} }`
with lessons in exactly the shape used in game/src/history.js (id, stageId = a place id, title, body, quiz
{question, options, answerIndex}, sources). Until the file exists use placeholder place names and no lessons.

## Verify
Bots (tools/bot.js) extended to play any campaign with a given upgrade set; Williamsburg numbers unchanged from main.
Headless Chrome via Playwright (executablePath /usr/bin/google-chrome; #test hooks): Williamsburg win -> map; each of
the three campaigns start to finish by jumping; each gate type passed, drafted and shown in "Your gates"; the upgrade
pick and its effect in a battle; saved progress survives a reload and the game works with storage blocked; map and all
new sheets at 320x480, 349x622, 360x640. Screenshots to /tmp/camp-shots/ and LOOK at them. No console errors beyond
the font request. Build with `cd game && python3 build.py`.
