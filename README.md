# Fife & Powder

A one-thumb mobile web game set in the American Revolution, from Williamsburg to Yorktown. March up a street under signboard gates
gathering Infantry, Cavalry and Cannons, form your line in three lanes, fight a short real-time battle, add one
more gate, and read the Town Crier. Ink-and-paper look, synthesized fife and drum. The whole game is one HTML file
with no assets, so it can be published as a Claude artifact or hosted anywhere.

## Layout

| Folder | What is in it |
| --- | --- |
| `game/` | The game: `src/data.js` (tuning, streets, music settings, Historic Battles numbers, Skirmish starting armies), `src/logic.js` (rules and battle simulation, Quick Battle armies), `src/game.js` (drawing, input, sound), `src/history.js` (Town Crier items), `src/campaign-history.js`, `src/historic-battles.js` and `src/ending-text.js` (the history agent's text), `build.py` |
| `art/` | The art kit `assets.js` (global `FP_ART`: figures, icons, gates, effects), the art direction notes and the asset sheet |
| `music/` | `tunes.js` (period tunes and drum parts), `music.js` (the fife-and-drum engine, global `FP_MUSIC`), research notes, a listening test page |
| `tools/` | `bot.js`: plays the rules without a browser to check balance; `quick-bot.js`: the same for Quick Play; `skirmish-data.sh`: rebuilds the Skirmish starting armies |
| `docs/` | `CURRENT-GAME.md` (how the game works now), design briefs and adviser notes, older planning docs |
| `archive/` | The earlier build without same-rules ranks, splitting and enemy reserves |

## Build and play

```
cd game && python3 build.py      # writes game/dist/index.html (committed, ready to open or publish)
```

Open `game/dist/index.html` in a browser, ideally at phone size. Adding `#test` to the URL enables test hooks
(`window.__fpJump`, `window.__fpState()`, `window.__fpMusic()`, `window.__fpQuick(mode, opts)`, `window.__fpEnding(scene, opts)`).

## Check

```
node tools/bot.js 300 person                       # Williamsburg: about 23% (unchanged since main)
node tools/bot.js 300 person boston                # an early campaign, no upgrades: about 20-26%
node tools/bot.js 300 person saratoga rand3        # randN: every run draws its own N of the eight upgrades
node tools/bot.js 300 person cowpens rand4         # tier 2 opens trade / risk / multiplier gates by default (KINDS=...)
node tools/bot.js 300 person yorktown rand7        # Yorktown: all six gate kinds
node tools/bot.js 200 careless
node tools/quick-bot.js battle 500                 # Quick Battle fairness per size band (person-like and smart bots)
node tools/quick-bot.js historic 400               # each historic battle: win / silver / gold rates
node tools/quick-bot.js skirmish 200               # Skirmish: a sample of places
sh tools/skirmish-data.sh                          # rebuild FP_DATA.skirmish from bot runs (after changing a campaign)
node music/check-tunes.js        # every bar of every tune adds up
cd music && python3 build-test.py   # builds the listening page to music/dist/index.html
```

## The game now (see docs/CURRENT-GAME.md for detail)

- Williamsburg is the tutorial (plain gates only, no upgrades). Winning it opens the campaign map.
- Eight campaigns on the map. Early tier: Boston (trade gates), Trenton and Princeton (risk gates), Saratoga
  (multiplier gates), any order. Tier 2 opens when all three are won: Stony Point (rally gates), Marion in the swamps
  (muster gates), Cowpens and the Carolinas (militia gates). Yorktown opens when tier 2 is won and ends the game with
  the ending (below). Winning a campaign adds its gate kind to every other campaign (never Williamsburg).
- The ending (after Yorktown, about three minutes untouched): the surrender field (form your line, hold to fire the salute),
  two years more (three dates on the map), the road home (Williamsburg again, the men and the music thinning out), and
  the regimental record sheet (name, figures, Share). Skip on every scene; "The ending" on the map replays it; the title
  shows the war is won. To see it without winning: Dev sheet, "Play the ending".
- Upgrades: one of three kept for good after each first win; tier-2 and Yorktown enemies carry upgrades of their own
  from the same list, shown beside their line.
- Quick Play (title, always; small link on the map): Quick Battle (a random fair battle, straight to the line-up),
  Skirmish (one place of any campaign, set-up screen, march and fight), Historic Battles (six fixed fights with medals
  and "what really happened"). Never writes campaign wins or upgrades. See docs/CURRENT-GAME.md.
- Progress is saved in localStorage under `fife-and-powder-progress-v1` (fields are only ever added). With storage
  blocked the game still works for the session.
- Dev sheet: "Dev" on the title or map: any campaign, any place, any upgrades, gate kinds, unlock all, reset.
  `#test` unlocks everything and adds `__fpCampaign`, `__fpProgress`, `__fpLine`, `__fpFight`, `__fpOpens`.

## Rules of the house

- Easy to play, simple to understand, one thumb.
- Same rules for both sides; fixed, visible enemy sizes; the player can always see why they won or lost.
- Words on screen: Infantry, Cavalry, Cannons, army.
- The published file must begin with `<!DOCTYPE html>`, load nothing external except the Google Fonts link,
  use no alert/confirm/prompt, and start sound only after a tap.

## Known open items

- No title music yet (the first tap both unlocks sound and starts the run).
- Battles are lengthened by playing at half speed; needs a look in motion on a phone.
- The Chester transcription (bars 5-16) needs checking against a score.
- Not yet tested on a real phone for frame rate, the real font, or the iPhone silent switch.
