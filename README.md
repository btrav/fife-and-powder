# Fife & Powder

A one-thumb mobile web game set in Revolutionary-era Williamsburg. March up a street under signboard gates
gathering Infantry, Cavalry and Cannons, form your line in three lanes, fight a short real-time battle, add one
more gate, and read the Town Crier. Ink-and-paper look, synthesized fife and drum. The whole game is one HTML file
with no assets, so it can be published as a Claude artifact or hosted anywhere.

## Layout

| Folder | What is in it |
| --- | --- |
| `game/` | The game: `src/data.js` (tuning, streets, music settings), `src/logic.js` (rules and battle simulation), `src/game.js` (drawing, input, sound), `src/history.js` (Town Crier items), `build.py` |
| `art/` | The art kit `assets.js` (global `FP_ART`: figures, icons, gates, effects), the art direction notes and the asset sheet |
| `music/` | `tunes.js` (period tunes and drum parts), `music.js` (the fife-and-drum engine, global `FP_MUSIC`), research notes, a listening test page |
| `tools/` | `bot.js`: plays the rules without a browser to check balance |
| `docs/` | `CURRENT-GAME.md` (how the game works now), design briefs and adviser notes, older planning docs |
| `archive/` | The earlier build without same-rules ranks, splitting and enemy reserves |

## Build and play

```
cd game && python3 build.py      # writes game/dist/index.html (committed, ready to open or publish)
```

Open `game/dist/index.html` in a browser, ideally at phone size. Adding `#test` to the URL enables test hooks
(`window.__fpJump`, `window.__fpState()`, `window.__fpMusic()`).

## Check

```
node tools/bot.js 200 person     # person-like bot: full-run win rate should be about 20-25%
node tools/bot.js 200 smart
node tools/bot.js 200 careless
node music/check-tunes.js        # every bar of every tune adds up
cd music && python3 build-test.py   # builds the listening page to music/dist/index.html
```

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
