# Review: campaign and historic battle icons (game design)

Judged on a 360x640 phone at device scale 3. The pictures were checked at real size (22, 40, 56-60 px) and in grayscale, on paper and on the night ink (`#2C3444`). The screenshots are in `/tmp/icrev/`: `map.png`, `map-fresh.png`, `card-saratoga.png`, `skirm.png`, `sheet.png`, `hist.png`, `strip1x*.png`.

## 1. What the icons must do, and where they fail today

| Where | Size | Job |
|---|---|---|
| Campaign map marker | 22 px | Recognise the place before reading its label, tell all eight apart, and show its state (locked, open, won). The next march should invite a tap. |
| Place card | 60 px | Confirm "this is the place I tapped" and set its mood. Show won or locked without hiding the picture. |
| Skirmish row | 40 px, no labels | Pick a campaign from the picture alone; only the selected name is shown. |
| Historic list, card and Quick Play | 56-60 px | Name the battle (not the campaign) and show the best medal. |

**Problems that affect every icon.** Each icon is a scene with 3-5 things in it, drawn for 44 px. At 22 px only the ground colour survives. On the map the marker is drawn with two rings: the game's own ring plus the vignette's ring. That leaves about 16 px of picture. The won check (14 px) sits on the upper right of the picture, where it hides about a quarter of Boston and overlaps Stony Point's marker beside Trenton. A locked marker is the whole roundel at 55% alpha, which reads as mud rather than as "locked". On the 60 px card, the inner hairline ring cuts through the subject (Saratoga's crowns), and the subjects are cropped at the sides. On a fresh profile all eight markers pulse ochre, so the pulse no longer points anywhere. Pulse only the suggested next march (this is game logic, not art). The historic list reuses the campaign art, so it looks like the map again, and Breed's Hill shows a steeple and a ship.

Each icon at real size:
- **Williamsburg**: the best of the set. A red hall reads at 22 px. It is still generic ("a town hall"), and its red is the enemy colour.
- **Boston**: a steeple and a ship split the roundel and are too small at 22 px. The ship repeats Yorktown's. The red brick block pulls the eye from the steeple.
- **Trenton**: the boat and its pole-men read as a grey barcode or fence, and the ice floes are noise. It fails recognition.
- **Saratoga**: three orange blobs. It reads at a glance as "autumn" (it could be fruit). Its colour works; its meaning is weak.
- **Stony Point**: the only one that is easy to tell apart (a dark coin). The moon, fort and abatis are invisible at 22 px.
- **Marion**: two grey trunks read as columns. It is easy to confuse with Cowpens (pale trees again).
- **Cowpens**: the worst. Hairline pines and fence give the lowest contrast in the set, and at 22 px it is grey hatching.
- **Yorktown**: a ship, gabions and a gun muzzle (three subjects) on mud-tan. The ship repeats Boston's.

## 2. Redraw: eight campaign roundels

**Rule: one object per icon, drawn big.** The subject is a bold silhouette that fills at least 60% of the inner circle. The ground is one flat tone, with hatching only on the subject's shade side. There are no stars, no floes, no second building and no scenery strips. Each icon also owns a **value pattern**, so the eight still differ in grayscale.

| Place | Subject (silhouette) | Why | Ground / subject tone | Drop |
|---|---|---|---|---|
| Williamsburg | The octagonal **Powder Magazine**: a squat octagon with a tall conical roof and a finial | The Gunpowder Incident of 1775 is the game's own title. The shape is unique: a tower with a cone. | Brick `#B5664E` walls, shingle-dark roof, on paper (mid-dark on light) | The Capitol front, its windows and the cupola detail |
| Boston | The **Old North steeple**: a needle spire, tall and narrow, with two ochre lanterns | "Two if by sea": the only tall needle in the set | A pale paper spire on a cool harbour grey-blue (`#8FA3B5`) ground (light on mid) | The ship, the row house and the water hatching |
| Trenton | A **Durham boat** in side view, with one standing figure in Continental blue holding a pole | The crossing. A long low hull is the only flat horizontal shape in the set. | An ink hull with a blue figure on snow-white ice; a faint dawn band (dark on very light) | The floes, the four pole-men and the far bank |
| Saratoga | **One autumn oak**: a big round crown on a short trunk | Burgoyne lost in the woods. The only round-lollipop shape. | An ochre `#B8862B` crown with rust shade on warm paper (mid on light) | The other two trees and the hill hatching |
| Stony Point | A **crescent moon** over a black **rock headland** with a flagstaff | The night storm. Keep the strongest asset, the dark coin. | Night ink `#2C3444` ground, a paper crescent, a charcoal rock (light on darkest) | The stars, the palisade, the abatis and the lit window |
| Marion | A **fox head**, front view: a downward triangle with two tall ears and a pale muzzle | "The Swamp Fox": an instant read, and the only animal face that ends in a point | A dark fox (`#5E4632`, paper cheeks) on swamp green `#5F6E52` (dark on mid) | The cypress trees, the moss and the fog |
| Cowpens | A **cow's head**, front view: a wide horn bar over a long face with a paper blaze | It is in the name and reads at 22 px. Horns make a T, where the fox makes a V. | A charcoal cow on pale red clay `#D6B999` with a low ochre sun disc behind (dark on light, warm) | The pines, the wiregrass and the zigzag pen |
| Yorktown | A **siege mortar**: a squat bowl on its bed, with a shell arcing out in a dotted trail | The siege that ended the war: the only squat, bottom-heavy shape | A charcoal mortar with an ochre flash on powder grey `#C9C2B4` smoke (dark on mid-light) | The ships, the gabions and the river |

**Ring and frame (roundels only).** Use one ink ring of width `max(1.5, d*0.06)`. Delete the inner hairline ring at every size. The map marker must not add its own second ring: the vignette's ring is the marker. The subject lives in a **safe circle** of radius 0.40d around the centre and may touch the ring only at the bottom (ground line).

**State marks.** These are badges that sit on the ring line, never inside the safe circle. Each is no larger than 0.5d (at least 11 px) and overlaps the ring by no more than a third of its own width.
- **Won**: a green check seal at 1:30.
- **Locked**: the lock at 4:30, with the field drawn in its grayscale value. The subject keeps full ink, and the whole roundel is never alpha-dimmed.
- **Open** (the next march): the ochre pulse ring outside the ring, as now, but only on the suggested place.
- **Skirmish selection**: the ochre ring outside the ring, as now.

## 3. Historic battles: their own frame and subjects

**Frame: a square engraved plate with chamfered corners**, like a copperplate or a printer's block. Use a 2 px ink outline, a paper bevel band (0.08d) and an inner ink rule. It sits upright in the list, so it can never be mistaken for a map roundel. The subject may run through the inner rule to the bevel. **The medal is the bevel band.**
- No medal: plain paper bevel.
- Bronze: `#9A6A3A`.
- Silver: `#A9AEB3`.
- Gold: ochre `#B8862B` with a paper highlight line.

There is also a small round medal tab with its letter (B / S / G), centred on the bottom edge and hanging half outside the plate. The tab is the colour-blind cue and never covers the subject. Keep the right-hand medal in the list row as it is. The plate repeats the medal on the card and the Quick Play sheet.

| Battle | Subject that says THAT fight | Tone |
|---|---|---|
| Breed's Hill | An earthen **redoubt** (a flat-topped trapezoid) on a hill crown, with a **rail fence** along its foot and three short red-coat strokes climbing | Green hill, earth, British red accent |
| Trenton | A **gun in a snowy street**: a barrel pointing at the viewer down a lane between two snow-roofed gables | White snow, charcoal gun, blue gun crew dot |
| Bemis Heights | **Arnold's boot**: a riding boot with a spur, lying on autumn leaves before a log redoubt wall (the Boot Monument) | Ink boot, ochre and rust leaves |
| Stony Point | A **socket bayonet, point up**, large in the foreground (Wayne's unloaded muskets), with the fort's **flagstaff** on the rock behind and a crescent moon | Night ink, pale steel, paper crescent |
| Cowpens | A **curved cavalry sabre** across a **rail cattle pen** | Pale clay ground, ochre (the cavalry colour) hilt and pen |
| Redoubt 10 | A **felling axe** biting into **pointed palisade stakes**, with fascines at the foot and a dark sky sliver at the top only | Earth tan and powder grey, steel axe (not navy, so it stays apart from Stony Point) |

## 4. Quick Play mode marks

Mode marks are **frameless emblems** (no ring and no plate), 60 px, in ink with one accent colour. They read as kinds of play, not places.
- **Quick Battle**: a **side drum** with crossed sticks (the beat to arms). Continental blue shell, red hoops.
- **Skirmish**: a **fingerpost**, a post with one pointing board (pick a place and march). Ink post, ochre board.
- **Historic Battles**: a **laurel wreath** around a small blank chamfered plate, echoing the battle frame. Dark green leaves, ochre plate. When medals are earned, the plate takes the best medal's tint.

## 5. Acceptance checklist
1. Show the eight roundels as a 22 px grayscale strip with no labels. A tester names each one, and no pair is mistaken for another.
2. No two icons share a silhouette class or a dominant ground colour (see the tables above). No ship appears anywhere in the set.
3. Each subject fills at least 60% of the safe circle (or plate interior), with no more than 2 extra elements.
4. Each icon reads on cream paper, on `#2C3444` night ink, and dimmed under the card overlay.
5. Won, lock, medal and selection marks never enter the safe circle. Check this with all three states on at once.
6. Map markers have exactly one ring. No marker or badge overlaps a neighbour (Williamsburg and Yorktown, Trenton and Stony Point).
7. The six historic plates and three mode marks are never mistaken for campaign roundels in a combined screenshot.
8. The medal tint is also legible in grayscale (bronze, silver and gold differ in value), and the letter tab is present.
9. Line weights stay at 1 px or more at 22 px. There is no hatching smaller than a 2 px gap at 22 px.
