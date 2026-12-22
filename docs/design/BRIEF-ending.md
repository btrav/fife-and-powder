# Build brief: the ending, "Between the Lines, and Home" (2026-12-22, branch `ending`)

The owner has beaten the whole game and asked for "some cool ending". Two designers proposed options
(docs/design/IDEAS-ending-narrative.md and IDEAS-ending-design.md: read both); from a table of seven the owner chose:
"Do C, D, E, and B": C the surrender field, D two years more, E the road home, B the regimental record sheet.
They play in that order as one ending of about two minutes when Yorktown is won, replacing today's plain
"The War is Won" sheet. Tone: earned and human rather than triumphal; fair to both sides; honest that Yorktown did not
end the war. Standing rules: one thumb, calm and readable, measured layout (shrink to text floors, then scroll), the
ink-and-paper woodcut look, no new battle rules, campaigns and Quick Play play exactly as now (same bot numbers), saved
progress keeps loading (same key, new fields only).

## Flow
Yorktown victory report -> button "The war is won" -> Scene C -> Scene D -> Scene E -> Sheet B -> the map.
- A small "Skip" tab is always available; in a scene it jumps to the next scene, and a second tap within a second (or a
  long press) jumps to Sheet B. The ending never traps the player.
- After the first viewing the map gains a seal or small button, "The ending", that replays the whole thing from saved
  numbers, and the title screen shows that the war is won (see Sheet B for the regiment's name on the title).
- New saved fields (only add): the army left standing at Yorktown by type, the date the war was won, the regiment's
  name, ending seen. A save made before this build (Yorktown already won, no survivors stored) must still play the
  ending using a sensible stand-in (e.g. that campaign's record: raised minus fell, split by a typical mix).
- Dev sheet: "Play the ending" (with the current save, or with sample numbers if nothing is won) so the owner can see it
  without replaying Yorktown. Under #test: window.__fpEnding(scene, opts).
- All on-screen history text comes from game/src/ending-text.js (owned by the HISTORY agent; see Contract). Use
  short placeholders until it exists and never write history text yourself.

## Scene C: the surrender field (playable, 60-90 s)
Flat top-down like the battle view, on the Yorktown field tint. A road runs up the middle of the screen.
1. "Form your line one last time": the player's own surviving soldiers (the exact counts by type from the Yorktown
   victory, drawn with the usual figures) stand as blocks at the bottom; the player drags them to the RIGHT side of the
   road (same drag as the line-up, generous snapping, no wrong answers; after about 8 s without input, or on "Fall in",
   they place themselves). The French line (white-coated figures: tint the existing infantry sprite white with a
   coloured facing; if FP_ART has no such variant, draw the standard infantry with a pale coat tint, and say so) stands
   along the LEFT side. One caption line from the text file.
2. The British column marches out between the two lines from the top of the screen: red-coated figures in column,
   colours cased (flags furled: draw no flag designs), drums only (use the music engine's drum cadence, slow; NO fife
   tune here; see the text file's music note). They halt, turn off the road into the field at the bottom and ground
   their arms: figures step forward in turn, a small musket mark is left on a growing pile, they march back up and out.
   Two or three caption lines from the text file appear in turn (who came out in Cornwallis's place, and so on).
3. The salute: "Hold to fire the salute": while the thumb is held, a running fire travels down the player's own line
   from one end to the other and back (each figure fires in turn with the existing muzzle flash, smoke and musket
   sound, quick succession: a feu de joie), three passes; releasing pauses it; if never touched it fires by itself
   after a few seconds. Then the smoke clears and the scene ends on the player's own count: "N of M stand here"
   (the numbers of this player's war: soldiers raised across all campaigns, and standing now).
Keep it readable with any army size (small-figure LODs as in battle), and cheap: no per-frame allocations beyond what
the battle already does.

## Scene D: two years more (about 20 s, not playable)
The campaign map (FP_ART.mapBase with the eight markers, all won). Three dated lines from the text file appear one at
a time, each with a small mark drawn on the map at its place (lat/lon given in the text file; use FP_ART.mapUV) and a
soft drum tap; the last one holds a moment longer. One closing line. Tap advances; untouched it runs by itself.

## Scene E: the road home (playable, 90-120 s)
The Williamsburg street from the tutorial, in the perspective march view, with NO gates and no enemy ahead. The player
steers the column as usual (steering changes nothing but is alive). The column is drawn from the player's own
survivors. Eight signboards hang over the street in turn, in the order the campaigns were fought: each shows the
campaign's icon (FP_ART.vignette), its name and this player's numbers for it ("raised 112 · fell 64"), plus the upgrade
they chose after it, if any. As the column passes under each sign, a share of the men (proportional to that campaign's
part of the army) turns off down the side streets between the houses, left and right, and the music drops one player:
start with the full corps on the tune the tutorial's first street used, and thin it sign by sign to one fife and a drum
tap (FP_MUSIC.setIntensity and maxFifes), then the single fife alone finishing its strain, then silence. After the last
sign only the drummer, the fifer and a colour-bearer with a plain cased flag walk on to the Capitol end of the street,
halt, and the scene fades to paper. One caption at the start and one at the end, from the text file. Aim for 90 s at
normal march speed (about 10 s per sign); the Skip tab jumps on.

## Sheet B: the regimental record (the keepsake)
One sheet designed to be screenshotted on a phone (fits 360x640 without scrolling at the normal text size; at smaller
sizes it may shrink, and only scrolls as a last resort), in the look of a printed 18th-century muster certificate:
a title band, a woodcut device (the campaign map's cartouche style or the regiment's cased colour), then:
- The regiment's name: chosen with one tap from four generated period-plausible names (e.g. "The Williamsburg
  Volunteers", "1st Tidewater Regiment": the text file supplies the lists to combine), with "another four" to re-roll;
  a default is pre-selected so nothing blocks the player. Saved, and shown small on the title screen afterwards.
- The eight campaigns as rows: icon, name, years, "raised N · fell M", and the upgrade taken after it (icon).
- Totals: soldiers raised, fell, standing at Yorktown; campaigns won 8 of 8; the hardest day (the campaign with the
  highest share lost) in one line; historic battle medals if any (small plates); the date the war was won (the
  player's real date, written out) and one closing line from the text file.
- Buttons below the sheet area (outside what a screenshot of the sheet needs): "Share" (use navigator.share with a
  short text summary when it exists and works; otherwise copy the text to the clipboard if allowed; otherwise show
  "Take a screenshot to keep it": wrap all of this in try/catch, never an alert), "Watch again", "Campaign map".
The sheet replaces the old "The War is Won" sheet everywhere it was reachable.

## Contract with the HISTORY agent (game/src/ending-text.js; build.py must inline it before game.js)
var FP_ENDING = {
  surrender: { formCaption, captions: [3 short lines, each at most 90 characters], saluteCaption, endLine, musicNote },
  years: { lines: [ { date, text (at most 100 characters), place, lat, lon } x3 ], closing },
  home: { opening, closing },
  record: { title, closing, nameParts: { first: [...], second: [...] } },
  sources: [ { title, url } ]
};
Use every string as given; do not reword history.

## Verify
Headless Chrome via Playwright (executablePath /usr/bin/google-chrome; if require('playwright') fails set
NODE_PATH=/home/claude/.npm-global/lib/node_modules; #test hooks): the whole ending from a Yorktown win with a small,
a medium and a large surviving army; each scene alone via the hook; Skip from every scene; untouched auto-advance;
replay from the map; an old save (Yorktown won before this build); the Dev sheet entry; the record sheet at 320x480,
349x622 and 360x640 with long names and three-digit numbers; Share with navigator.share missing and with clipboard
blocked. Music state log shows drums only in C, taps in D, the corps thinning in E to silence. Frame time during the
salute and the road home with a large army. Screenshots to /tmp/ending-shots/ (several frames per scene) and LOOK at
them. `node tools/bot.js 100 person` unchanged. No console errors beyond the font request. Update README.md and
docs/CURRENT-GAME.md.
