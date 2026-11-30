# Art director review: Fife & Powder, art v2

**Verdict.** The buildings are a real step up: they are solid, proportioned and lit from one side. The hat fix only half lands. At Large and Medium the pale-bound upswept brim reads as **horns, or a handlebar moustache over a dark bearded face**. The rice hat is also **still there** in every infantry icon (HUD, signboard, chips, seals), so the owner will see the old problem first.

## 1. What the owner flagged
**Hat.** The pale binding is the highest-contrast mark on the head, and it curves up like a smile. With the dark hair oval and the queue under it, the back of the head reads as a face.
- Draw the rear brim as a solid ink **inverted trapezoid "wall"**: top edge about 1.3x the head width, height about 0.35x the head, corners pushed out and up about 20°. Make the binding ink-dark at L. Drop it at M.
- Cut the hair to a thin band and a short 1 px queue. Show a paper-coloured nape between the hair and the collar, so it can't read as a beard.
- **Redraw the infantry icon** with the same hat. Right now it is the v1 cone.

**Infantryman.** He is about four heads tall with stubby legs and no shoulders. Lengthen the legs about 15%, square the shoulders 1 px wider than the hips, and add a pale cut line at the coat front opening.

**Rider and horse.** The seat is fixed. Remaining problems:
- The neck is a straight 45° plank with a tiny head (giraffe-like). Curve the crest, deepen the neck at the chest about 1.5x, and enlarge the head about 25%.
- The legs are four equal splayed strokes, like a rocking horse. Bend the hocks and knees, and make the back legs thicker at the gaskin.
- The white saddle cloth is the brightest shape on the figure. Shrink it by half or tint it ochre-pale.

**Foe.** The red cone over a white face reads as a **garden gnome**. Change it to a grenadier mitre: a rounded top, a straight-sided front plate with a pale badge, and a width about 0.8x the head at the top.

**Camera.** Keep "ours from behind, theirs from the front". It is a free side cue that survives grayscale. A shared three-quarter view would cost that cue and fight the 9 px design.

**Buildings.** The proportions are now right, but three things still look wrong:
- **Barn read.** Long low bodies with blank end walls and two black eave openings look like sheds with faces. Put one or two sash windows on every end wall. Give brick houses Williamsburg's **exterior end chimneys**, a big stack on the gable.
- **Weak shadow side.** The end-wall hatch is barely darker than the lit front. Push the shadowed walls to about 45% value with denser hatching.
- **Off-style cast shadows.** They are flat tan polygons, which break the no-flat-tone rule. Draw them as 45° hatch at 50% density.

## 2. Everything else
- **Cannons:** the best asset in the kit. Leave them alone.
- **Icons, seals, chips, doorways:** clean and readable. They only need the infantry icon fix.
- **Trees:** near trees are large pale scalloped blobs that compete with the signboards. Make the near trees darker (hatched crowns, ink trunks), or crop them out of the near plane.
- **Scene A:** the top third is red roof planes and an empty sky band, and the army sits small at the bottom. Darken and simplify the near roofs (fewer shingle lines, drop the dormers on cropped houses) so the signboards and army own the value contrast. Fill the sky band with a faint engraved cloud line or shrink it.
- **Scene B:** good. Enemy small infantry reads as a pink checker texture. That is acceptable.
- **Scene C:** the action is tiny in a large empty field, with dead space above the timer. Smoke puffs look like soap bubbles or cotton balls. Draw smoke as **hatched-underside scroll clouds** that merge into a bank along the contact line. Fallen marks are smudges. Use a 2-stroke ink X or a flat body with a dropped musket.
- **Fog** works. **Grounds and arrows** are fine.

## 3. Cohesion
The buildings are engraved. The figures are flat vector cartoon with round caps and soft shadow ellipses. To unify them:
1. **No flat tone anywhere.** Every shadow is hatched in one 45° direction that follows the light, on figures, ground ellipses, cast shadows and smoke alike.
2. **Figure detail is cut, not drawn.** At Large, put pale cut lines into the dark masses (folds, belts), as the icons already do.
3. **Value budget.** Darkest darks go only on figures, signboard frames and openings. Roofs step down to mid value at the near plane.

## 4. Phone readability (9 px)
- The three types are clear: tall, wide, round.
- Infantry and cannon sides are clear in colour and grayscale.
- **Cavalry sides nearly merge in grayscale.** The 1 px ink outline darkens the light ochre horse. Drop the outline on friendly small horses, or lift them toward paper, for about 30% value separation.
- Light ochre horses also sit low-contrast on the tan road in the march. Give them a darker belly and legs.

## 5. Punch list
1. **Redraw the infantry icon** with the new hat. It is the most visible rice hat left.
2. **Kill the horns.** Use the ink trapezoid brim, drop the pale binding at M, and add a nape gap.
3. **Make the foe a mitre, not a cone** (rounded top, front plate).
4. **End walls:** add windows and exterior end chimneys, darken them to 45% value, and hatch the cast shadows.
5. **Smoke and quiet near roofs:** hatched scroll smoke in battle, simpler and darker near roofs and trees on the march.

**Must not touch:** the palette; the cannons; the tall/wide/round type system; the side cues (solid blue vs X, light vs dark horse, elevated vs level barrel); the bracketed signboards; the seals; the hall as the vanishing-point focus; the LOD/sprite system; the UI layout and type.
