# Build brief: the remaining four campaigns, and fixes from the first slice (2026-12-09, branch `campaigns`)

Owner after playing the first slice (map, Boston, Trenton and Princeton, Saratoga): "I ran through the campaigns. I
liked the trade and multiplier gates. The risk ones made me anxious but also kept the game interesting. I think you're
good to continue developing the game and the next campaigns. Keep Yorktown as the end."
Read docs/design/BRIEF-campaigns.md first: everything in it still holds (flow, saving, dev sheet, contracts, standing
rules). The parked battle mechanics in docs/BACKLOG.md stay parked: no new battle rules. Williamsburg and the three
early campaigns' wins must stay valid in saved progress.

## A. The four remaining campaigns (same loop, six places each)
Tier 2 opens when all three early campaigns are won; the three can be played in any order. Yorktown opens when all
three of tier 2 are won and is the end of the game.
- STONY POINT, July 1779 (Wayne's light infantry storm a fortified headland on the Hudson at midnight). Night
  backdrop. A small, picked force: Infantry-heavy start, little else. Enemy: a fort garrison, Cannons in most lanes.
- MARION IN THE SWAMPS, 1780-81 (Francis Marion's partisans in the South Carolina low country). Swamp backdrop. A
  small, fast band: Cavalry-heavy start, short places like Trenton's pace. Enemy: mixed detachments, Cavalry (Tarleton's
  style of dragoons) prominent.
- COWPENS AND THE CAROLINAS, 1781 (Morgan at Cowpens, then Greene's campaign). Pine-barrens backdrop. Balanced start.
  Enemy: the strongest regular lines so far with full reserves.
- YORKTOWN, autumn 1781 (the siege). Earthworks-and-ships backdrop. The largest starting army; French allies appear as
  gate signs and cards (for example "French regulars +8 Infantry", "French siege guns +4 Cannons": plain plus gates
  with French names). Enemy: the largest lines in the game, all with reserves. Winning it shows a proper ending: a
  final Victory sheet for the whole war with the regiment's record across all eight campaigns (campaigns won,
  soldiers raised and lost, upgrades kept), the music's Victory chain, and a way back to the map.
Enemy upgrades: tier-2 and Yorktown enemies carry upgrades of their own from the same list of eight where it applies
to a side (for example Better powder, Grapeshot, Bayonet drill), shown clearly: icons beside "their line" on the
line-up and the draft header, named in the reason line when they mattered. This keeps "nothing they have that you
cannot have". Tier 2: one enemy upgrade each; Yorktown: two.

## B. Gate types for tier 2 ("new cards"; march only)
Every unlocked type can appear. In addition each tier-2 campaign features one new simple type:
- RALLY gate (Stony Point): "+N to your fewest troop type" (the sign shows the number and a "fewest" mark; on passing it
  names the type it chose). Ties go to the type the enemy line makes most useful... keep it simpler: ties go Infantry,
  Cavalry, Cannons in that order.
- MUSTER gate (Marion): "+2 for every gate you have passed on this place" (the sign shows its current value, which
  ticks up as you pass other gates; taken late it is strong, so the row it sits in matters).
- MILITIA gate (Cowpens): a large plus that lasts ONE battle ("+12 Infantry, for one battle"): those soldiers are drawn
  with a mark, are counted separately in the HUD and the report, and go home after the next battle whatever happens
  (they do not count for stragglers or carry over).
Yorktown features no new type: all six can appear.
The owner found risk gates anxious but good: keep their numbers, do not add more risk gates than a campaign already
has, and never put two risk gates in the same row.

## C. Fixes from the first slice
1. Upgrades are uneven (bots: powder, bayonet and surgeon are strong; sabres and grapeshot do little; three weak ones
   reach only about 20-25%). Rebalance so any single upgrade is worth roughly the same and any three land a campaign in
   the 40-50% band for the person-like bot. Reword cards to match the new numbers.
2. Saratoga with no upgrades is too hard (13%): bring it to about 20% without making it easy with three upgrades.
   Boston's place 4 is a wall (reach place 4 under 85%): ease it slightly.
3. Map labels crowd (Boston / Stony Point / Trenton; Williamsburg / Yorktown): place labels with collision avoidance,
   allow short names on the map ("Trenton", "Marion") with the full name on the place card, and leader lines if needed.
4. The small detail plates under the new gate signs are unreadable until close: make the essential information part of
   the main board at marching distance (for example a trade board showing both icons, "-4 [inf] +5 [can]"), and keep
   the plate only as extra.
5. Difficulty targets: person-like bot, each tier-2 campaign with four typical upgrades (what a player brings: one from
   Williamsburg, three from the early tier) about 25-35%; with six about 45-55%. Yorktown with seven upgrades about
   30-40%: the hardest thing in the game but fair. Reaching place 4 at least 85% in all.
6. Update README.md and docs/CURRENT-GAME.md to describe the campaigns, gate types, upgrades, saving and the dev sheet.

## Contracts (same pattern as before; call if present, fall back if not)
ART (art/assets.js, art agent): FP_ART.THEMES gains stonypoint | marion | cowpens | yorktown, used through the same
town / street / paper / field / hall calls with { theme, stage }; FP_ART.gateTypeIcon gains kinds rally | muster |
militia; a small "allies" mark FP_ART.gateTypeIcon(ctx, 'french', ...) for French-named gates; FP_ART.militiaMark for
the one-battle soldiers if the art agent provides it (else draw a simple hat-band dot).
HISTORY (game/src/campaign-history.js, history agent): FP_CAMPAIGN_HISTORY gains stonypoint, marion, cowpens, yorktown
in the same shape (name, years, flavour, six places, lessons).

## Verify
As in the first brief, plus: tier unlocking from saved progress (three early wins open tier 2; three tier-2 wins open
Yorktown), each new gate type passed, drafted and shown in "Your gates", militia leaving after one battle with correct
report figures, enemy upgrades shown and applied, the final ending after Yorktown, old saved progress from the first
slice still loading. Bot tables for all seven campaigns at the upgrade counts above; Williamsburg unchanged from main.
Screenshots to /tmp/camp2-shots/ and LOOK at them: map with all eight open at 320x480 and 360x640, each new campaign's
march, line-up and battle, each new sign at marching distance, the ending.
