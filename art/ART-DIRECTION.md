# Fife & Powder: Art Direction (ink and paper)

The look is a printed broadside or woodcut. There is a cream paper ground, flat fills, near-black ink outlines, and hatching for shade. There are no gradients, blurs or images: everything is drawn by `assets.js` (`FP_ART`).

## Palette (and what each colour means)
| Hex | Name | Meaning |
|---|---|---|
| #F1E6CF | paper | the ground; also faces, sashes, turnbacks, crossbelts, wheels |
| #E9DCBA | paper dark | lanes, the far tree line, cards |
| #2B2118 | ink | every outline, hats, gaiters, muskets, hatching |
| #9C3B2A / #8A2F20 | brick red | roofs and chimneys; the **enemy** (coats, gun carriages, labels) |
| #2F4A6B | deep blue | **our** coats, the Infantry colour in the UI |
| #B8862B / #7A5512 | ochre | **Cavalry**: our horses are light ochre, theirs dark ochre; also muzzle flash |
| #3A3632 | charcoal | **Cannons**: barrels, our carriages |
| #2B4A2E | dark green | "good" (Strong seal, reserve box, our ground arrows), shutters |
| #E3D1A9, #E0DAB2, #E2D9C3 | earth, verge, fog | derived tints for the road, the grass verges and the mist |
| #6B5E4E | muted | Even seal, small captions |
| #5E4632 | hair | (v2; kept in the palette, barely used in v3) |
| #B5664E / #84432F | brick | brick walls and chimneys, lit and shaded |
| #8C7D69 / #6E6152 | shingle | weathered wood-shingle roofs, lit and shaded (the hall alone keeps red-brown) |
| #A79A80 | wall shade | shaded frame walls (about 45% value with hatching) and tree crowns |

## Line weights by size
- Figures are authored in a 32-unit box, so `size` is the height from hat to feet in px. Outlines are set in **screen px**, not units: large 1.25 px, medium 1.0 px, detail lines 0.75 px. Small figures have **no outline**: they are flat silhouettes with only a 1 px ink outline on the horse.
- Geometric parts (muskets, legs, spokes) are clamped to at least about 1 px so they never vanish.
- Icons: solid shapes, with detail "engraved" as cut-out lines in the ground colour (at least 1 px). Internal detail (mane, bridle, 6 spokes) appears only at 22 px and up.
- Buildings: outline = wall height x 0.011 (at least 0.8 px), hatching = x 0.0055 (at least 0.5 px).

## Hatching
Use it sparingly and only where it means something. It goes on the shaded right flank of a large coat (3 strokes), the horse's belly (3 strokes), under the eaves (3-4 horizontal lines), as shingle courses on roofs, and as brick coursing in faint red. Ground arrows are hatched inside a dashed outline, so they read as marks on the ground and sit under the figures. Battle lanes get only very faint dashes, so they never compete with the figures.

## Telling things apart without colour (verify in the grayscale strip on the sheet)
- **Friend vs foe**: friends face up and right and are seen from behind. They wear a cocked hat (see the hat rule below) over brown hair with a queue, and solid coats with pale tail turnbacks. Foes face down and left and are seen from the front. Since v6 both sides wear the cocked hat; foes keep a pale face under it and a pale X of crossbelts. At the smallest LOD the cue is a dark hat over a pale face block and a light X vs a dark hat over a solid body. Horses and guns are mirrored. Enemy horses are dark (where ours are light), and enemy carriages are red with the barrel held level, where ours are elevated.
- **Three types** (silhouette first): Infantry = a thin upright stroke with a hat. Cavalry = a wide body on legs with a rider bump and a head up front. Cannons = a ring (wheel) with a thick barrel. Even at 9 px these are three different shapes: tall, wide, and round.

## Hat, version 6 (owner: "the tricorner hats need some help")
Why v1-v5 failed: v1 was a cone (rice hat), v2 an upturned crescent (horns), v5 a flat solid chevron about as wide as the shoulders and only ~4 units tall, so at 30 px it read as a bat wing or bowler, at 16 px as a bar, at 9 px as a flat cap; it had no third point, no visible crown and tape only at Large. The icon's soft bowl brim read as a sun hat.

**The rule.** Every cocked hat, on both sides (British line infantry now wear it too; `HAT.foe = 'bearskin'` restores the grenadier cap), in figures and icons, is one drawing, `tricorn(ctx, 'front', ...)`:
- **Seen from the front and above, one corner aimed at the camera.** Ours (seen from behind) use the same view; it is a convention, chosen over the true rear view because the true view from behind and above puts the apex up and reads as a cone (candidate B), and the eye-level rear view reads as a bowl or bicorne (C).
- **A deep inverted triangle, not a bar:** two side corners sharp and well past the head (hat about 1.3x the shoulders at Large and Medium, 1.6x at Small), the front corner a small beak down to the brow, sides straight or slightly concave (never a soft bowl).
- **A low round crown above the rear brim edge,** about 20% of the hat's height: visible, never the tallest read.
- **The tape is a pale V** (the top edges of the two front flaps) running from the side corners to well above the front corner, so a solid flap band shows under it. A V that hugs the outline reads as a round brim. At Large the rear brim edge is taped too (the two short lines either side of the crown), so the tape draws the plan triangle. Tape is 1 device px (the sprite cache now passes dpr internally); at dpr 1 it is drawn only at Large, and the silhouette must carry Medium and Small alone.
- **Depth by LOD** (`HAT_D.v6`): Large 1.4, Medium 1.6 (more exaggerated), Small 0.8 at 1.2x scale with a lower crown, so the hats do not stack into chevron arrows in 10 px rows. A pale cockade button sits on the foe's left flap at Large.
- The rider (0.9 scale), the gun crews and the fallen rider's hat on the ground use the same hat. The infantry icon uses it with depth 1.5, its tape cut in the ground colour (rear edge at 22 px and up).

## Animation (v5, additive)
`FP_ART.POSES` lists what each figure supports, so the game can feature-detect without try/catch:
- `infantry`: stand, aim, fire, reload, fallen
- `cavalry`: stand, gallop1, gallop2, charge, fire, fallen
- `cannon`: stand, ram, fire, fallen
- `cannonOptions`: crew, recoil
- `frames`: { stand: 2 }

**Infantry.**
- 'aim': ours (seen from behind) shoulder the butt, with the barrel rising up-screen above the shoulder. Theirs (facing us) level the musket at the viewer, foreshortened, with a muzzle ring in front of the chest.
- 'fire' is 'aim' plus a muzzle flash, so the two frames register as one motion. Ours also kick back slightly.
- 'reload': musket upright with the butt on the ground, one arm raised to the muzzle with the ramrod.
- At Small: the barrel line moves inward and up (ours) or diagonally across the body (theirs), fire adds a flash, and reload shows a raised arm and ramrod.

**Cavalry.**
- 'gallop1' has the legs gathered, 'gallop2' extended. In both the rider leans forward with the sabre raised.
- 'charge': the sabre points forward at full stretch.
- At Small the gallop legs are exaggerated, so the two frames separate.

**Cannon.**
- `recoil` (0..1, cached in 1/8 steps) slides the carriage back up to a third of a wheel diameter, rolls the spokes and tips the barrel about 3.5°.
- With `crew: true`: 'ram' puts the crewman at the muzzle with the rammer, and 'fire' puts him at the breech, arm out with the linstock, while the gun flashes. The gun alone still works.
- At Small there are no crew. 'ram' shows a rammer at the muzzle instead.

**Effects.**
- `tracer` (a pale dash with a dark edge)
- `strike` (a hatched skid mark plus a dust kick)
- `cannonBlast` (a flash with a ring of smoke; as t goes 0..1 the flash dies and the ring grows into a bank that hands over to `smokeBank`)
- `ballShadow` (hatched; smaller and fainter when the ball is high)

**prewarm** covers every pose for both sides, plus crew variants and recoil 0.25 / 0.5 / 0.75 / 1. Sprite boxes grew a little to fit the charge sabre and the ramming crew.

## Version 4 fixes (owner: "missing heads")
- **Friendly heads (Infantry, rider, cannon crew; every pose).** From top to bottom the figure reads brim, head, neck, shoulders:
  - The hat sits **on** a head-sized back-of-head oval. The crown overlaps the top of the head, and the brim extends past it on both sides.
  - The head has a thin ink edge and a darker hairline at the nape. A short neck and collar line sit below it.
  - The queue is tied with a black ribbon on the neck, below the head. It no longer starts on the head, where it read as a nose and moustache.
  - At Medium the head is a distinct blob under the hat bar. At Small there is a band of 1-2 px of hair colour between the hat bar and the coat.
- **Hair colour: powdered grey-brown #9A8A74 won** (`FP_ART.HAT.hair`). Warm brown (#6B4A30) was also tested; in grayscale it merges with the blue coat, while the powdered tone separates from both the ink hat and the coat.
- **Numerals.** `+N` on signboards, doorways and road chips is set in a lining-figure serif stack: `NUM_FONT` = 'Libre Baskerville', Baskerville, 'Times New Roman', Times, 'Liberation Serif', 'Nimbus Roman', serif. Words stay in IM Fell. Neither IM Fell nor Georgia is used for figures, because both have old-style figures and "+1" reads as "+I". Two-digit numbers are set slightly smaller, so "+10" fits the board.
- **Doorway gates** have grey-brown shingle roofs, matching the street houses. `roadChip` gains `{plain: true}`, which drops the "+" (enemy counts such as "30").

## Version 3 rules (after the art director's and period consultant's reviews)
**Friendly hat (cocked hat from behind).** The rear point is centred and aimed down at the camera:
- a wide, flat, solid-ink arrowhead about shoulder-wide;
- the side points out and slightly up, the centre point down over the nape;
- a low, flat crown, about 28% of the hat's height, never the tallest read.

Below it are a paper nape gap, a short ink queue at Large, and no hair mass, so nothing can read as a beard, a face or a moustache. Binding: (b) won, a thin pale tape along the lower brim edges at **Large only** (`FP_ART.HAT.binding = 'pale'`; `'none'` is available). Its line now runs down along the brim, so it reads as the period white tape, not a smile. Medium and Small are solid. At Small the hat is a short dark bar slightly wider than the body, with a tiny centre point down. The rider wears the same hat at 0.9 scale.

**Infantry icon.** A front view, the classic read: a low crown, the brim sweeping to two side points, and the front point down to the brow. At 22 px and up it has a pale edge line.

**Foe infantry.** A rounded black bearskin with a plain pale front plate (no crest, badge or emblem), clearly taller and rounder than our flat hat. The white crossbelt X stays, and the coat tails show white turnbacks.

**Foe cavalry.** A low dark helmet with a crest arching forward.

**Horse and rider.**
- The horse has a curved, deeper neck and a head about 25% larger.
- Its legs are thick above bent knees and hocks.
- The saddle cloth is small, with a pointed rear corner (paper-dark, not white), and a rolled cloak sits behind the saddle.
- The rider's leg is long and nearly straight, and the sabre is curved and longer than the forearm.
- At Small, our horses have no outline and a dark belly band, so they separate from the dark foe horses in grayscale.

**Cannon.**
- The friendly barrel is lowered to about 12°.
- The wheel is about half the barrel's length.
- Wedge-shaped carriage cheeks run from the trunnions down to the trail on the ground.
- Sides now differ by carriage colour (charcoal vs red) and by facing, not by barrel angle.

**Infantryman.** Legs are about 15% longer, with pale breeches over dark gaiters, and the shoulders are wider. At Large, detail is cut into dark masses with pale lines (shoulder belt, arm seam, bridle), as the icons do.

**No flat tone.** Every shadow is 45° hatching in one direction (`/`, following the light): ground ellipses under figures (`hShadow`), house and hall cast shadows, the portico shadow, tree shadows, shaded walls, the undersides of smoke and dust.

**Smoke.** Scroll clouds: overlapping lobes merged by stroke-then-fill, two curls, and the underside hatched. Use `FP_ART.smokeBank(ctx, x, y, width, {h, t, seed})` for a merged bank along a firing line; `smoke()` keeps its API.

**Buildings (Tidewater cues).**
- Brick houses (brick, shop) are drawn in red brick (#B5664E lit, #84432F shaded) with hatched courses. Frame houses (clap, tavern) are pale weatherboard.
- Roofs are weathered wood shingle in warm grey-brown (#8C7D69 lit, #6E6152 shaded), with hatched courses. Only the hall keeps a red-brown roof, so the scene's brick red now comes from walls and chimneys.
- Brick, shop and tavern get **big exterior brick chimneys on both gable ends**, with stepped shoulders. Only the front-gable frame house (clap) keeps a ridge chimney.
- Every end wall has two sash windows. The dark eave squares are gone.
- Shadowed walls sit at about 45% value: frame #A79A80 plus hatch, brick #84432F plus hatch.
- **Value budget:** the darkest darks are figures, signboard frames and openings. Near roofs (wall over 140 px, or `opts.simple`) are drawn darker and simpler, with one course line and no dormers (`opts.noDormers` is also accepted). Trees have hatched crowns on a mid-tone fill.

**API.** All v1 and v2 names, argument orders and options still work. Additions: `HAT.binding`, `smokeBank`, and the `house()` options `simple` and `noDormers`. Kinds keep their names; `brick` now uses a gable roof with end stacks instead of a hip roof.

## Earlier rules (v2), still in force
- Never stretch a front. Every kind has a fixed frontage/height aspect, and `cam.dz` (2.2) converts depth along the street into camera units. Houses are solids: a street front through a homography, a near end wall, a roof sloping back with overhang, fascia thickness and ridge, projecting dormers, and casings with lit reveals and foundations. Gaps hold fences and verge trees. Draw far to near. The hall faces the viewer, with a receding hipped roof, a cupola and a projecting portico.

## LOD thresholds
- By drawn size (`lodForSize`): 22 px and up = large, 12-21 px = medium, under 12 px = small.
- By count, for the line-up and battle (`lodForCount`, applied to the **largest block on the field** so every lane shares one scale): up to 12 = large (30 px), 13-36 = medium (16 px), above 36 = small (9 px). Spacing per LOD is in `FP_ART.SPACING` (small: Infantry 8x10, Cavalry 12x10, Cannons 14x10). These match the game's current 9/11/14 px spacing.
- On the march the size comes from perspective depth, so the front ranks are large and the back ranks medium.

## What changed from the first frames, and why
- The old figures were symbols (a rectangle body, an ellipse horse, a side-view gun) at one size. Now there are three hand-tuned LODs. Small is a separate design, not a scaled-down large one, so it stays crisp at 9 px.
- Side was mostly colour (only the hat differed). Now facing, view (back vs front), hat silhouette, face value and belts all differ.
- The style-frame horses had stick legs under a sausage body. They now have a neck, head, mane, tail, a 2-frame gallop and a raised sabre.
- Guns got spoked wheels, a tapered barrel, a trail, optional crew with a rammer, firing recoil with a blast, and a wreck pose.
- The buildings were flat skewed boxes. They are now real facades (windows with sashes, fanlights, dormers, chimneys, shutters, a tavern sign, a cupola'd hall) mapped through a projective transform onto the street walls.
- New pieces: a street with ruts, verges, fences, an engraved sky and a tree line; a paper texture; fog.
- Per an owner note, **every gate form carries the troop icon next to "+N"**: the signboard, the doorway, and the "Your road" chip (`roadChip`, with a 16 px icon).

## Performance notes
- Use `FP_ART.sprite(ctx, type, x, y, size, {side, pose, frame, dpr})` in the battle, never the direct functions. Measured headless at dpr 2: 300 sprites = 0.84 ms per frame, vs 5.9 ms drawn directly.
- `FP_ART.sprites.prewarm([30,16,9], dpr)` builds 72 sprites in about 5 ms. Call it on load or on a dpr change. Sprites are keyed by type, side, LOD, pose, frame, crew, size (rounded to 0.5 px) and dpr. A small sprite is about 20x20 device px; a large one is about 100x90.
- The march scales figures continuously. Quantise sizes (for example to 1 px steps) to cap the cache, which is roughly 3 types x 2 sides x 4 poses x 30 sizes.
- `FP_ART.paper` caches one canvas per size; draw it once per frame (one drawImage).
- Each frame, avoid drawing `house()`, `hall()`, `tree()`, `fence()` and `street()` live. Render the street, shadows and houses once to an offscreen canvas per stage (the whole scene A town takes a few ms), and redraw only the scrolling clods and tufts. If the march scrolls the town, render a tall strip once and slide it. `setLineDash` inside loops; font changes per figure. Draw sprites in y order (back rows first).
- Snap sprite positions to device pixels (`drawSprite` already does this), or small figures shimmer.

## Still weak
- **Hat (v6).** At 9 px on a dpr 1 screen it is still only a dark wedge (no tape). Foes in the reload pose raise a red arm beside the wide hat, which can read as a pennant at 9 px.
- **Fallen figures** are still smudges. A two-stroke ink X or a flat body with a dropped musket would read better.
- **Scene A** still has an empty sky band; a faint engraved cloud line would help. Scene C's action is still small in a big field.
- **Exterior chimneys** sometimes hide one end-wall window in steep perspective. Back roof slopes are only roughed in.
- **The front-gable frame house** reads as a long side-gable house from down the street.
- **The foe horse** has a thin pale bridle line that reads as a stray scratch at Medium.
- **The doorway gates** on the draft screen keep their v2 red roofs and coursed walls (per "do not touch gates"), so they no longer match the shingle roofs.
- **Fonts.** None of it has been seen with IM Fell English loaded (the screenshots use Georgia).

## Campaign themes (v7)
`FP_ART.THEMES = { williamsburg, boston, trenton, saratoga }`; each has `id, name, years, paper, ground, road, verge, kinds` (house kinds), `tree`, `fence`, `field` (lane tint), and `snow` / `snowFrom` (Boston: streets with `stage >= 4` are under snow). With no theme or `'williamsburg'` every function draws exactly as before (checked pixel-identical).
- **One call per street:** `FP_ART.town(ctx, cam, { theme, seed, endZ, stage })` draws the static layer (end piece, shadows, scenery far to near). Cache it per street, as the game does with the hall and houses. With no theme it reproduces the game's Williamsburg plan and hall.
- **Per-frame:** `street(ctx, x, y, w, { theme, stage, ... })` caches its static part (sky, horizon, road, ruts, verges) per camera and device scale, and draws only the scrolling marks live: cobble courses (Boston), prints and snow clumps (snow), leaves and tufts (Saratoga), gulls.
- `paper(..., { theme })` tints the ground; `field(..., { theme, stage })` tints the lanes, swaps the tufts between lanes (snow ridges, leaves), and puts props **only in the margins outside the outer lanes** (barrels and fascines; drifts and snow-capped posts; a worm fence and stumps).
- `house(ctx, cam, o)` accepts the new kinds `btall, bclap, bgamb` (Boston), `stone, frame` (Trenton), `cabin, barn` (Saratoga), and `o.snow`. Materials (`mat`, `chimMat`: stone, log, board) change the end wall and stacks; snow turns the roof planes to paper with one faint course. `hall(ctx, cam, { theme })` draws the theme's end piece; `tree(..., r, { kind: 'bare' | 'autumn' | 'pine' })`; `fence(..., { kind: 'rail', snow })` is a split-rail worm fence; `lantern(ctx, cam, X, z)`.
- **Boston 1775-76:** row houses packed with party-wall gaps, three-storey narrow brick (aspect 0.62, wall 2-2.5) with end stacks, clapboard with paired ridge stacks; cobbles with stone gutters; street lamps (Boston lit its streets in 1774); the street ends at a wharf on the harbour: three ship-rigged men-of-war (dark hulls with an ochre strake and ports, furled sails, plain red pennants only, no ensigns), the Christ Church steeple on the left, the Dorchester/Charlestown shore on the horizon; cool grey-blue paper.
- **Trenton 1776-77:** snow road with two pairs of ruts and trodden middle; fieldstone houses with stone stacks, 1.5-storey frame houses, snow on all roofs; bare trees, snowy rail fences, lanterns; the street ends at the icy Delaware: floes, a Durham boat with men poling and a lantern, a timber landing, the far wooded bank; a pre-dawn sky with a pale dawn band; pale blue-grey paper.
- **Saratoga 1777:** no houses: three rows of tall autumn hardwoods (ochre and rust, ~1 in 6 a dark pine) frame the road; a worm fence along the verge; one or two log cabins or English barns set back; the road ends at a Dutch barn (gable doors, the upper Hudson type) before layered hills; warm paper.
- **Rules kept:** scenery stands on the ground plane through `cam.pt` / `Solid` (never stretched), far to near; near crowns darker and simpler (value budget); every shadow hatched; signboards are untouched and still own the strongest contrast.

## Campaign map, vignettes, new icons (v7)
- `FP_ART.mapBase(ctx, x, y, w, h, { title, subtitle, cartouche })`: north-up engraved chart (lon -83 to -69, lat 29.5 to 48; design aspect 0.6, other boxes stretch at most ~11%) drawn from real latitude/longitude points: Cape Cod, Long Island and the Sound, the Hudson to Champlain and the Richelieu, Delaware and Chesapeake Bays (widened about 1.5x so they read at 360 px), the James and York and the peninsula, the Outer Banks with Pamlico Sound, Cape Fear, the Santee and Pee Dee; Lakes Ontario and Erie; hatched sea with coastal water-lines, hachured hills along the Appalachians, province names lettered on arcs clear of the markers, compass rose in the sea, title cartouche in the sea at the bottom right (covers no place).
- `FP_ART.MAP_PLACES[id] = {x, y}` (fractions of the box) from the same projection at true coordinates; only Williamsburg and Yorktown (12 miles apart) are pulled apart, to 30 px at 360 wide. `FP_ART.MAP_GEO` holds the lat/lon used; `FP_ART.mapUV(lat, lon)`.
- `FP_ART.vignette(ctx, id, x, y, w, h, { ring })`: roundels for the eight places, designed for 44 px.
- `FP_ART.gateTypeIcon(ctx, kind, x, y, size, { color, bg })` (trade, risk, multiplier) and `FP_ART.upgradeIcon(ctx, id, x, y, size, { color, bg, ring, accent })`: same hand as the troop icons (solid ink, detail cut in the ground colour; extra detail from 22 / 30 px).

## Campaign themes (v8): tier 2 and Yorktown
`FP_ART.THEMES` gains `stonypoint`, `marion`, `cowpens`, `yorktown`, drawn through the same calls with `{ theme, stage }` (town, street, paper, field, hall). Theme records may carry `split` (Stony Point: 3; places from that index on use the late scenery, and the street cache is keyed on it), `cull` (how far past `endZ` scenery is still drawn) and `night`. Each theme lives in one record `X8[id]` in assets.js: `stat` (the cached street layer), `live` (the scrolling marks), `plan` (scenery items; new item type `{ t: 'fn', z, draw }` drawn far to near with the rest), `end` (the end piece) and `props` (battle-field edges). Nothing in the v7 code paths changed: Williamsburg, Boston, Trenton and Saratoga render pixel-identical (checked by hashing 34 renders before and after).
- **Stony Point, July 1779 (night).** Sky in deep blue-grey ink with engraved strokes, a few star crosses, a pale moon with halo rings; the Highlands dark across the Hudson, the moon's path on the water. Places 1-3: a raised causeway across the marsh (dark water, reeds with moonlit tips, drowned snags), the headland ahead across the water. Places 4-6: dark rocky ground with rubble, moonlit boulders, stunted cedars, two broken lines of **abatis** (felled trees, butts away from the road, sharpened peeled points aimed at the attackers), and at the end a ditch and a **log-revetted earth parapet with four embrasures** (gun muzzles facing down the road, clear of its centre), a sentry's lantern, abatis on both flanks, the rock rising behind with the upper works and two lit windows. Battle: blue-grey paper (`#BFC4C9`), lanes washed pale, dark rocky margins with boulders and abatis points.
- **Readability at night.** The road is the palest thing on screen (`#CDD0C7` with a lighter moonlit crown), so figures, the gate posts and the enemy preview stand on a pale ground; the signboards keep their own paper and frame; the HUD draws on its own untinted paper. Scenery is kept at mid-dark values with pale rims on the moon side (`NT.rim`), never as dark as the figures' ink. Battle lanes are lighter than any figure colour (contrast with our blue about 6:1).
- **Marion, 1780-81.** Humid green-grey paper; a sandy causeway with two ruts and a grass crown between banks of black water; bald cypress (flared buttress, knees in the water, flat tiered crowns, a little Spanish moss), palmetto clumps and the odd cabbage palm on the banks, river fog lying on the water (never over the road), on one side a flooded rice field with dikes and a wooden trunk; the end piece is a plantation gate (brick piers with stone caps and balls, low brick walls, the gate leaves swung open) before a wall of cypress. Battle: water strips at the edges with knees and palmetto fans.
- **Cowpens, 1781.** Pale warm paper, a cold clear morning (low sun band, the Blue Ridge faint on the horizon); a red-clay road; open longleaf pines (tall bare trunks, crooked limbs ending in needle clumps, long hatched morning shadows), wiregrass everywhere, split-rail cattle pens set back; the end piece is the low rise the road climbs, pines on its crest, a pen at its foot. Battle: a straight rail fence and wiregrass in the margins.
- **Yorktown, autumn 1781.** Warm paper, faint powder smoke; along both verges siege **batteries** seen from the rear (earth parapet, a row of gabions on the crest, guns run up into embrasures on plank platforms), **zigzag approach trenches** with their spoil thrown up on the enemy side, wedge tents behind; the end piece is the York River with three French ships at its mouth (two two-deckers with two rows of ports and a **plain white ensign**, plain white pennants; no other flags anywhere), the town's few houses and chimneys on the bank and a last battery line. Battle: gabions (from above), fascines and stacked shot in the margins.
- **Draw cost** (360x640 at dpr 3, headless Chrome): per frame `street()` = Williamsburg 0.39 ms; Stony Point 0.13, Marion 0.17, Cowpens 0.30, Yorktown 0.16 ms (the static layer is cached per camera, scale and Stony Point's split; only the scrolling marks are live). The one-off `town()` per place: 5-25 ms (Williamsburg's 38 ms).
- New tree kinds for `tree(..., r, { kind })`: `cedar`, `cypress` (opts.hgt), `palmetto` (opts.tall), `longleaf` (opts.hgt, opts.noShadow). `ship()` (internal) takes an options object `{ pen, decks, ensign }`.

## Gate icons and the one-battle mark (v8)
- `FP_ART.gateTypeIcon(ctx, kind, x, y, size, { color, bg })` gains `rally` (three bars, an arrow rising on the shortest), `muster` (tally marks struck through, and a plus), `militia` (a man in a round hat and fringed hunting shirt with an hourglass: for one battle), `french` (a fleur-de-lis). Same hand as v7: solid ink, detail cut in the ground colour, extra cuts from 22 px. `FP_ART.GATE_TYPES` lists all seven.
- `FP_ART.militiaMark(ctx, x, y, size, { color, bg })`: a small hourglass (paper with an ink outline, sand in the lower bulb), about 0.42 x the figure's size high (at least 5 px), centred on x, y. Draw it just above the hat: `militiaMark(ctx, fx, fy - size * 0.62, size)` for a sprite drawn at (fx, fy). Reads at 12 px and up; at 9 px it is a small pale bow-tie.
- Vignettes for `stonypoint` (moon, rock, works, abatis), `marion` (cypress, moss, palmetto, fog), `cowpens` (longleaf pines, wiregrass, rail pen, low sun) and `yorktown` (gabions on the parapet, a gun's muzzle in the embrasure, a French ship with a white ensign, smoke) were redrawn to match their backdrops; the first four are unchanged.

## Icons, version 9 (owner: "take another pass at the campaign icons and historic battle icons")
Follows `docs/design/REVIEW-icons.md`. Supersedes the v7 and v8 notes on `vignette`. Proofs are in `shots/icons/` (01 before, 02 studies, 03 campaign roundels, 04 battle plates, 05 mode marks, 06 on the map). Scenery, figures, the map and every other icon render pixel-identical to v8 (113 renders were hashed before and after).

**Why v8 failed.** Each roundel was a scene of 3-5 things drawn for 44 px, so at 22 px only the ground colour survived. A second inner ring ate the picture at 60 px, Boston and Yorktown both had a ship, and the historic list reused the campaign art.

**Rule: one subject, drawn big.** Each roundel has one bold silhouette with at most two extra elements. It has one ground tone and its own value pattern, so the eight still differ in grayscale. Light comes from the upper left: lit faces are on the left, shade is on the right, and shade is hatched `/` only from 30 px up.

| Place | Subject | Ground / subject | Value | Silhouette class |
|---|---|---|---|---|
| Williamsburg | Octagonal Powder Magazine: a brick octagon, a facetted shingle cone, a finial | brick and shingle on paper, lawn strip | mid-dark on light | tower with a cone |
| Boston | Old North steeple with two lit lanterns ("two if by sea") | pale spire and brick tower on harbour grey-blue `#8FA3B5` | light on mid | tall needle |
| Trenton | Durham boat in side view, one man in Continental blue with a pole, dawn band | charcoal hull on ice white `#EEF1F0` | dark on very light | long flat hull |
| Saratoga | One autumn oak | ochre `#B8862B` crown with rust shade on warm paper | mid on light | round lollipop |
| Stony Point | Crescent moon, black rock headland, bare flagstaff (no flag) | night ink `#2C3444` | light on darkest | dark coin |
| Marion | Fox head, front view ("the Swamp Fox") | brown fox with paper cheeks on swamp green `#5F6E52` | dark on mid | V with two ears |
| Cowpens | Cow's head, front view, with a low ochre sun on a clay horizon | charcoal on red clay `#D6B999` | dark on light, warm | T (horn bar) |
| Yorktown | Siege mortar cocked on its bed, a shell on a dotted arc, an ochre flash | iron on powder grey `#C9C2B4` | dark on mid-light | squat, bottom-heavy |

**Levels of detail** (by the drawn diameter d; `opts.lod` 0/1/2 forces one):
- **Small, d < 30** (the 22 px marker): two or three flat shapes, no hatching, no engraved sky lines. Lines are at least 1 px. Eyes are paper dots; the lanterns, moon and flash stay.
- **Medium, 30-49:** adds cut lines (bands, blaze, door), the lit cap and shade, and hatching with gaps of at least 2 px.
- **Large, 50 and up:** adds brick courses, shingle courses, fur strokes, falling leaves and catchlights. Outlines are 1.25 px (1 px below 50).

**Roundel frame.** One ink ring of width `max(1.5, 0.06 d)` with a 0.75-1 px paper rim outside it, so it holds on dark grounds. There is no inner hairline. The subject sits in the safe circle (radius 0.40 d) and may touch the ring only at the bottom, at the ground line. `opts.ring`: `true` (default) and `'single'` draw the same single ring; `false` omits it. The map should not add its own second ring.

**State badges** sit on the ring line and never enter the safe circle. The badge size is `clamp(0.36 d, 11, 22)` px. Its centre sits `size/6` outside the icon's edge at 1:30 (won) or 4:30 (lock), so it covers the ring by about a third of its width. `stateMarkAt(x, y, w, h, 'won'|'lock')` returns `{x, y, size}`. `wonSeal(ctx, cx, cy, size)` draws a green seal with a paper tick and a paper rim. `lockMark(ctx, cx, cy, size)` draws a paper disc with an ink padlock. `vignette(..., { won, locked })` draws both. Locked drains the colour with a saturation composite, so values and the ink subject stay full strength; it is never alpha-dimmed.

**Historic battle plates**: `battleIcon(ctx, id, x, y, w, h, { medal, lod })`, with ids `FP_ART.BATTLES`. The plate is square with chamfered corners (chamfer 0.15 d). It has an ink edge of `clamp(0.035 d, 1.5, 2.5)` px, a bevel band 0.08 d wide, and an inner ink rule. The subject may run through the inner rule onto the bevel. **The bevel band is the medal**: paper with no medal, bronze `#9A6A3A`, silver `#A9AEB3`, or gold `#B8862B` with a paper highlight line. In grayscale, bronze is dark, gold mid and silver light. A round lettered tab (B / S / G; `clamp(0.26 d, 11)`) hangs centred on the bottom edge, half outside the plate; it is also available alone as `medalTab(ctx, cx, cy, size, medal)`.
- Breed's Hill: an earthen redoubt on the hill's crown, a rail fence at its foot, three red coats climbing.
- Trenton: a gun aimed at the viewer down a snowy street between snow-roofed gables, with a blue gunner.
- Bemis Heights: Arnold's riding boot with an ochre spur, autumn leaves, and a pale log breastwork behind it.
- Stony Point: a socket bayonet point-up on a musket muzzle, the rock with a bare flagstaff, a crescent moon, night.
- Cowpens: a curved sabre with an ochre stirrup hilt across the rails of a cattle pen, on clay.
- Redoubt No. 10: a felling axe bitten into pointed palisade stakes, fascines at the foot, night only in a band at the top.

**Mode marks**: `modeIcon(ctx, id, x, y, size, { medal, lod })`, centred and frameless, with ids `FP_ART.MODES`.
- `quick-battle`: a side drum (blue shell, red hoops, paper cord) with crossed sticks.
- `skirmish`: a fingerpost (ink post, one ochre board pointing right).
- `historic`: a laurel wreath with a red ribbon around a small chamfered plate (an echo of the battle frame). The plate takes `opts.medal`'s tint, or ochre if no medal is given.

**Period.** No flags appear anywhere in the set; the Stony Point flagstaff is bare. There are no ships, and no stars-and-stripes or Union designs.

**Still weak.** Yorktown's mortar can read as a bomb or a pot at 22 px; the shell arc is what carries it. Trenton's boat is narrow at 22 px, and the figure carries the read. Cowpens' sun mostly hides behind the head and shows only as two ochre wedges. Fox and cow are front-view and symmetric by design (the review's T against V); they are engraved and shaded so that at 64 px they do not read as badges, but they are the most emblem-like of the set.
