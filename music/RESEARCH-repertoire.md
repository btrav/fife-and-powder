# Fife & Powder: repertoire and score plan

Music data is in `tunes.js`, and `node check-tunes.js` validates it. Confidence marks: **[H]** sourced and checked, **[M]** sourced but the evidence is weak or the claim is a tradition, **[K]** from my general knowledge and not re-checked this session.

## What the game does now, and why it sounds "meh"
`game.js` plays a nine-note fanfare (`FIFE_CALL`). It isn't a real tune. The sound is a sine wave with 5.5 Hz vibrato, around A5-D6. Under the march is a loop of eight soft snare clicks (`CADENCE`). Four things are missing:
- There is no melody that anyone knows.
- There are no flams or rolls, which make a field drum recognisable.
- Only one fife plays. A corps is several fifes in near-unison.
- The vibrato is wrong. Fifes are played straight, and the edge comes from tonguing and ornaments.

## What makes fife and drum sound like fife and drum
- **Fife.** In the period it was a six-hole wooden or iron fife, "usually pitched in Bb" ([battlefields.org](https://battlefields.org/learn/articles/music-18th-century-army)) [H]. Field tunes sit in the second and third octaves. They sound about one octave above the written D-major part, roughly 600-2000 Hz, so the fife is shrill and carries outdoors.
  - Every note is tongued, with no vibrato.
  - Ornaments are short grace notes:
    - A **cut** is a quick note a step or third above, used to split repeated notes (`BB` becomes B{c}B).
    - A **tap** is a grace note below.
    - The **lift** is a grace or a quick run-up into the strong beat of a strain.
  - Period books also have "doublings": written-out sixteenth-note variations of a tune [K].
  - Recommendation for the engine: insert a cut of about 25-35 ms on every repeated pitch, and optionally on long strong-beat notes, rather than writing cuts into every tune.
- **Unison corps.** Three to six fifes play the same line. Each is a few cents off (±5-15 cents) and a few milliseconds early or late (±10 ms). That chorus is the corps sound [K]. Drums have the same small spread (±5 ms).
- **Snare (side drum).** It is rope-tensioned, with a calfskin head and gut snares, and is deep and loud ([Valley Forge Muster Roll PDF](https://valleyforgemusterroll.org/wp-content/uploads/2026/01/CONTINENTAL-ARMY-DRUMMERS.pdf)) [H]. The style is **open** rudimental:
  - Every stroke is distinct.
  - Rolls are double strokes (RRLL), not buzzes.
  - **Flams** go on most beats, and **drags** (ruffs) lead into accents.
  - **5-, 7- and 9-stroke rolls** land on the beat.
  - The **long roll** is a sustained open roll.
  - There is a big dynamic gap between accented strokes and soft taps.
- **Bass drum.** In the 18th century the company field music was fifes and side drums. Bass drums belonged mainly to bands [K, medium]. Modern corps use them on the beats. Keep the bass soft (beats 1 and 2 in 2/4, the 1 louder), or give it to the British only as a sound difference.
- **Tempo.**
  - Steuben's *Regulations* (1779) set the common step at **75** per minute and the quick step at **120**, each two feet long ([Founders Online, Hamilton Papers, editors' note](https://founders.archives.gov/documents/Hamilton/01-24-02-0270)) [H].
  - Modern corps march roughly 110-120. The Connecticut "Ancient" style is slower and heavier, about 90-100 [K].
  - In `tunes.js`, `bpm` = paces per minute, which is the quarter note in 2/4 and the dotted quarter in 6/8.
- **Form.** Two 8-bar strains, played A A B B. Each strain is usually two 4-bar phrases ending on the tonic, sometimes with a one-note pickup.
- **Start.** In modern corps the drums **roll off** (an introduction of a flam or two, swelling rolls and an accent), and the fifes come in on the pickup [K]. `patterns.rollOff` implements this.

## The tunes in `tunes.js` (all in use or in print in America by 1775-81 unless noted)

| Tune | Meter / key (fife) | Evidence | Character, use |
|---|---|---|---|
| Yankee Doodle | 2/4, D | American mentions from 1768. The earliest firm print is Aird vol. 1 (Glasgow, 1782). Copied by fifer Giles Gibbs (Ct., 1777) and by Capt. George Bush (1779) ([Fiddler's Companion](https://www.ibiblio.org/fiddlers/YA_YEK.htm)) [H] | Jaunty quick-step. First a British jeer, then taken up by the Americans. Save it for the climax. |
| The White Cockade | 2/4, G | Rutherford (London, 1760). Thomas Nixon Jr./Joseph Long fife copybook, c. 1776-78 ([TTA](https://ttadev.org/wiki/White_Cockade_(1)_(The))) [H] | Bright and swinging. Ends on the third, as in every source. |
| The Road to Boston | 2/4, D | William Morris, a New Jersey militia fifer, copied it in 1776-77 as "We are on our march to Boston" ([TTA](https://ttadev.org/wiki/Road_to_Boston)) [H] | The quintessential corps tune. Simple and singable. |
| The British Grenadiers | 2/4, D | Tune in print by 1728 as "The New Bath". Joseph Warren's patriot words "Free America" (1774) were set to it ([Wikipedia](https://en.wikipedia.org/wiki/The_British_Grenadiers)) [H] | The enemy's tune. Proud, with dotted rhythms. |
| Successful Campaign | 4/4, G | London country dance, 1764 and 1773 ("Bath Frolick"). In Henry Livingston's MS. In James Pike's MS (1785) on the same page as "To Arms" and "Drummer's Call" ([TTA](https://ttadev.org/wiki/Success_to_the_Campaign), [Morgan Library](https://themorgan.org/book/export/html/1043851)) [H] | Stately, then busy. It is 16 bars per strain, so play A B only (about 35 s). |
| Welcome Here Again | 2/4, D | In print by 1744 (Johnson). Late-18th-century English MS ([TTA](https://ttadev.org/wiki/Welcome_Here_Again)) [H]. American fife use before 1781 is not documented in my sources [M] | Dancing, with a "drum-roll" figure of repeated low Ds. |
| The Rogue's March | 6/8, G | Thompson's *Compleat Tutor for the Fife* (c. 1760). Morris MS 1776-77 ([TTA](https://ttadev.org/wiki/Rogue%27s_March_(1))). The tune for drumming men out of the army ([Wikipedia](https://en.wikipedia.org/wiki/The_Rogue%27s_March)) [H] | Mocking and plain. Punishment music. |
| Chester (Billings) | 4/4, D (written in F) | *New-England Psalm-Singer* 1770. Revised 1778 with war verses ([Wikipedia](https://en.wikipedia.org/wiki/Chester_(song))) [H]. That fifers played it in the war is tradition only [M] | Hymn and anthem. Slow (76). |

**Ruled out or flagged:**
- **The Girl I Left Behind Me / Brighton Camp.** Chappell's date of 1758 is a guess. A "c. 1770 MS" once owned by Dr Rimbault can't be checked. Kidson could date it reliably only to **1797**, and the first print is **1799** ([TTA annotation](https://tunearch.org/wiki/Annotation:Brighton_Camp)) [H]. It is probably an anachronism for 1775-81, so I left it out.
- **The World Turned Upside Down.** The surrender story first appears in Alexander Garden's *Anecdotes* (1828). It rests on a letter from Maj. William Jackson, who was in Europe at the time. No 18th-century British tune of that name has been found. The tunes later attached to the title ("When the King Enjoys His Own Again", "Derry Down", "Buttercups") are guesses from 1931-42 ([Colonial Music Institute essay, Mount Vernon](https://edit.mountvernon.org/library/digitalhistory/colonial-music-institute/essays/a-march-allegedly-played-at-yorktown)) [H]. Use it as a Town Crier myth-buster, not as music.
- **Also not period:**
  - "Downfall of Paris" (from "Ça ira", 1790) [K].
  - "President's March" and "Hail Columbia", and "Jefferson's March" (added to the fife tutor around 1804; [Journal of the American Revolution](https://allthingsliberty.com/2026/05/the-sound-of-independence/)) [H].
  - Civil War tunes [K].
  - "Three Camps" as a reveille: its first print I know of is 1812 [K, low].

## Duty calls and signals (one line each)
Meanings follow Steuben as summarised by [battlefields.org](https://battlefields.org/learn/articles/music-18th-century-army) and the [Valley Forge Muster Roll](https://valleyforgemusterroll.org/wp-content/uploads/2026/01/CONTINENTAL-ARMY-DRUMMERS.pdf) [H]. The descriptions of how each sounds are mine.
- **The General:** strike tents and prepare to march. A long, formal drum-and-fife piece. Use it for the start of a campaign or street 1.
- **The Assembly:** fall in at the colours, beaten about 30 minutes after The General. It suits the line-up screen.
- **The March:** step off. The roll-off followed by the tune.
- **To Arms:** take up muskets for an attack. Urgent flams and rolls (`patterns.toArms`, stylised).
- **The Long Roll:** alarm, general engagement. A continuous open roll (`patterns.longRoll`).
- **Reveille:** wake at daybreak. A medley of fife tunes with drum.
- **Retreat:** at sunset, for roll call and orders. It does not mean running away.
- **Tattoo:** to quarters, beaten at 9 or 10 pm. Taps shut at the inns ("turn off the taps").
- **The Parley:** asks for a meeting with the enemy, or a pause to tend the wounded. Slow, spaced beats (`patterns.parley`, stylised).
- **Cease Fire:** I could not confirm a separate period beat. Use the Parley.
- The 1776 tutor lists 17 duty pieces, including Troop, Doublings, Drums Call and the Dead March ([JAR](https://allthingsliberty.com/2026/05/the-sound-of-independence/)) [H].

## Score plan

| State | Music | Why |
|---|---|---|
| Title | **Chester**, two soft fifes in the low octave, snare with sparse flams and a roll at each phrase end | A solemn, recognisably American anthem from 1778. It tells the player this is the Revolution, not a jingle. |
| Street start | `rollOff`, then the tune's pickup | This is how a corps begins. It also covers the first second of play. |
| Streets 1-6 | One tune per street at 116-120: 1 Road to Boston, 2 White Cockade, 3 Welcome Here Again, 4 Successful Campaign (A B), 5 Road to Boston again with the full corps, 6 **Yankee Doodle** | Each AABB at about 120 bpm lasts 32-35 s, which fits one street. Every tune ends on a strain end, so loops are clean. Street 5 calls back to how far the army has come. Yankee Doodle is saved for the end. |
| Gate passed | `patterns.gate` (a 5-stroke roll into a flam) on the next beat, plus a fife cut on the next note | It is felt, not a jingle. It stays in time with the beat. |
| Line-up | Drums only: the street beat at 75 bpm (common step), snares at half level, no bass | A quiet cadence the player can think over, and Steuben's slow step. |
| Enemy revealed | **British Grenadiers** A strain, far off: low-passed, quieter, panned, and 4 bpm off our tempo, with their own bass drum | The enemy announces itself with its own regimental tune. |
| Battle start | `toArms` (2 bars), then 2 bars of `longRoll` | The alarm signal. |
| During battle | No fife. Low `longRoll` swells under the guns. A single flam on each of your own volleys. | Fifes did not play tunes under fire. Drums carry the signals and the tension. |
| Reserve committed | `toArms` at full level, with the bass drum added | A clear audio cue. |
| Victory | `victory` flourish, then the Yankee Doodle B strain | The tune the British jeered with, played back at them. |
| Defeat | `parley`, then silence (or a slow common-step beat on the drums) | **Not Rogue's March.** It is the tune for drumming out thieves and deserters, so it would insult the player. If you want it, use it as a jeer when an *enemy* lane routs. Mobs played it at Loyalists. |
| Town Crier | One drag-flam to get attention, then silence while the player reads | A crier needs a hush. |
| Final victory | Chester with the full corps, then Yankee Doodle AABB, then the `victory` flourish | Hymn first, then celebration. |

**Reactive ideas, ranked by value for cost:**
1. **The corps grows with the army.** Start with 1 fife and 1 snare. Add a fife, a snare and then a bass at army-size thresholds, each detuned and jittered, up to about 4 fifes, 3 snares and 1 bass. *Cost: low.* It reuses one voice. This is the biggest gain in "real corps" feel.
2. **Strain changes on gates.** Repeat the A strain until a gate is passed, then switch to the B strain at the next strain boundary, with a gate ruff. The music marks progress. *Cost: medium.* It needs a bar-quantised scheduler and strain-level cues, and the data is already split into strains.
3. **The enemy's drums before battle.** A faint, filtered British street beat (with bass) fades in during the last 5 s of the line-up and is cut off by our `toArms`. *Cost: low.* It is the same engine through a lowpass and a panner.
4. **Tempo follows the march speed in whole steps.** Keep 120 as the base. If the scroll speeds up or slows down, change the tempo only at bar lines, by at most ±8%. *Cost: low to medium.* Never change pitch with tempo.

## Town Crier fun facts (one per tune)
- **Yankee Doodle.** On 19 April 1775 Lord Percy's relief column marched out of Boston playing "Yankee Doodle" to mock the locals. Afterwards Americans called it "The Lexington March." [M] Source: [Fiddler's Companion](https://www.ibiblio.org/fiddlers/YA_YEK.htm).
- **The White Cockade.** In 1835, a man who had been a 12-year-old boy in 1775 remembered the Acton minutemen marching toward Concord's North Bridge to a tune he "think[s] was called the White Cockade." [H that he said so; M that it happened] Source: [Boston 1775](https://boston1775.blogspot.com/2013/04/the-questions-of-white-cockade.html).
- **The Road to Boston.** New Jersey militia fifer William Morris copied it into his tune book in 1776-77 as "We are on our march to Boston." [H] Source: [Traditional Tune Archive](https://ttadev.org/wiki/Road_to_Boston).
- **The British Grenadiers.** In 1774 the patriot Dr Joseph Warren wrote "Free America" to the Redcoats' own tune. [H] Source: [Wikipedia](https://en.wikipedia.org/wiki/The_British_Grenadiers).
- **Successful Campaign.** It began as a London dance tune, "Bath Frolick" (printed 1773). A fifer's book of 1785 copies it next to "To Arms." [H] Sources: [TTA](https://ttadev.org/wiki/Success_to_the_Campaign), [Morgan Library](https://themorgan.org/book/export/html/1043851).
- **Welcome Here Again.** This march was already in print in London in 1744, before Washington was a teenager. [H] Source: [TTA](https://ttadev.org/wiki/Welcome_Here_Again).
- **The Rogue's March.** Thieves and deserters were "drummed out" of the army to this tune. Patriot mobs played it while handling Loyalists roughly. [H / M] Source: [Wikipedia](https://en.wikipedia.org/wiki/The_Rogue%27s_March).
- **Chester.** William Billings, a one-eyed Boston tanner [K], published it in 1770. In 1778 he added verses that taunt the British generals by name. [H] Source: [Wikipedia](https://en.wikipedia.org/wiki/Chester_(song)).
- **Myth-buster.** Did the British play "The World Turned Upside Down" at Yorktown? The story first appeared in 1828, from a man who was in Europe at the time of the surrender. [H] Source: [Colonial Music Institute](https://edit.mountvernon.org/library/digitalhistory/colonial-music-institute/essays/a-march-allegedly-played-at-yorktown).
- **Drill.** Baron von Steuben set the quick step at 120 paces a minute, the same beat as the music in this game. [H] Source: [Founders Online](https://founders.archives.gov/documents/Hamilton/01-24-02-0270).
- **Tattoo.** At 9 or 10 pm the Tattoo told innkeepers to turn off the taps and soldiers to go to bed. [M] Source: [battlefields.org](https://battlefields.org/learn/articles/music-18th-century-army).

## Notes for the programmer
- **Octave and transposition.**
  - ABC in `tunes.js` is at **sounding pitch for a D fife**: one octave above the fifer's written part, so `d'` = D6 = 1175 Hz. Total range is D5-B6 (587-1976 Hz).
  - For the period B-flat fife, transpose all pitches down 2 semitones.
  - Chester alone sits in the low octave (D5-D6), on purpose, to sound soft.
- **Key signature.** The `key` field is the key signature and applies to every note (D: F# and C#; G: F#).
- **Drum timing.** Drums enter on the first full bar. A roll's accented release is the token after it.
- **How the drums were made.** The parts are built from a few standard bars: street beat, 7-stroke roll pickup, 9-stroke roll into the strain's last bar. Each tune's A and B strains use slightly different bars. All of it is standard rudimental vocabulary, not copied from any modern arrangement.
