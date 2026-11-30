// Fife & Powder: music data (melodies and drum parts). All tunes are public domain (pre-1800 or traditional).
// Checked by check-tunes.js in this folder. Research notes: RESEARCH-repertoire.md.
//
// FIFE: ABC body, L:1/8 assumed, no headers. The tune's key signature is in `key` and APPLIES to every note
//   (key D = F# C#; key G = F#), as in standard ABC; ^ _ = in the body are accidentals for the rest of the bar.
//   PITCH: written at SOUNDING pitch of a D fife, i.e. one octave above the fifer's written part
//   (ABC c = C5 = MIDI 72; d' = D6 = 1175 Hz). Play as is (concert D), or transpose -2 semitones for the
//   pitch of a period 'B-flat' fife reading in D (sounds C). Never transpose DOWN an octave: fifes are shrill.
// BPM = paces per minute = beats: a quarter note in 2/4 and 4/4, a dotted quarter in 6/8. Steuben (1779): quick step 120, common step 75.
//   Strains: |: A :| |: B :| ; play A A B B. Chester has no repeats: A = bars 1-8, B = bars 9-16, play once.
//   A strain may start with a pickup (anacrusis) bar; its last bar is then short by the same amount.
//
// DRUM NOTATION (snare and bass). Tokens separated by spaces; '|' = bar line (checked, otherwise ignorable).
//   Durations are integers in TICKS = sixteenth notes (2/4 bar = 8, 6/8 bar = 12, 4/4 bar = 16).
//   R<n> / L<n>   single tap, right / left hand, lasting n ticks.            e.g. R2  L1
//   f<H><n>       flam: grace note on the other hand ~25-35 ms before H.     e.g. fR2 (= lR)
//   d<H><n>       drag (ruff): two quick grace strokes on the other hand before H.  e.g. dL2 (= rrL)
//   <N>r<n>       N-stroke roll (N = 5, 7, 9): N-1 roll strokes (double strokes RRLL..) spread over n ticks;
//                 the roll's LAST, accented stroke is the NEXT token (the release). e.g. '7r2 L2>'
//   lr<n>         long (open) roll: continuous double strokes for n ticks, ~4 doubles per 8th at 120 bpm.
//   B<n>          bass drum hit (bass line only).
//   .<n>          rest.
//   >  suffix     accent (play ~+6 dB; un-accented taps are soft, around -8 dB).  e.g. fR2>
//   Drums start on the first FULL bar of the tune; the fife plays any pickup alone (or over the roll-off).
//   snareA/bassA = one A strain, snareB/bassB = one B strain (8 bars each). Repeat with the melody.

var FP_TUNES = {
  yankeeDoodle: {
    title: "Yankee Doodle", meter: "2/4", bpm: 120, key: "D",
    source: "Familiar fife-corps form; cf. Aird, Selection of Scotch, English, Irish and Foreign Airs vol. 1 (Glasgow, 1782); William Sydney Mount MSS as given at https://ttadev.org/wiki/Yankee_Doodle_Dandy (Traditional Tune Archive)",
    fife: "d'd'e'f'|d'f'e'a|d'd'e'f'|d'2c'2|d'd'e'f'|g'f'e'd'|c'abc'|d'2d'2:||:bc'ba|bc'd'2|abag|f2a2|bc'ba|bc'd'b|ad'c'e'|d'2d'2:|",
    drum: {
      snareA: "fR2> L1 R1 fL2> R2 | 5r2 L2> R1 L1 7r2 | fR2> L1 R1 fL2> R2 | 5r2 L2> R1 L1 7r2 | fR2> L1 R1 fL2> R2 | 5r2 L2> R1 L1 7r2 | fR2> L1 R1 9r4 | R2> L2 fR2> .2",
      bassA:  "B2> .2 B2 .2 | B2> .2 B2 .2 | B2> .2 B2 .2 | B2> .2 B2 .2 | B2> .2 B2 .2 | B2> .2 B2 .2 | B2> .2 B2 .2 | B2> .2 B2> .2",
      snareB: "fR2> L1 R1 L1 R1 fL2> | 5r2 L2> R1 L1 7r2 | fR2> L1 R1 L1 R1 fL2> | 5r2 L2> R1 L1 7r2 | fR2> L1 R1 L1 R1 fL2> | 5r2 L2> R1 L1 7r2 | fR2> L1 R1 9r4 | R2> L2 fR2> .2",
      bassB:  "B2> .2 B2 .2 | B2> .2 B2 .2 | B2> .2 B2 .2 | B2> .2 B2 .2 | B2> .2 B2 .2 | B2> .2 B2 .2 | B2> .2 B2 .2 | B2> .2 B2> .2"
    }
  },
  whiteCockade: {
    title: "The White Cockade", meter: "2/4", bpm: 116, key: "G",
    source: "Aird, Selection vol. 4 (1796), No. 38, as given at https://ttadev.org/wiki/White_Cockade_(1)_(The); same tune in Rutherford (London, 1760) and the Thomas Nixon Jr./Joseph Long fife copybook (c. 1776-78)",
    fife: "g/a/|bb ba/g/|bb bg'/e'/|d'b ba/g/|fa ag/a/|bb ba/g/|ab g'f'/g'/|b'/a'/g'/f'/ e'/f'/g'/e'/|d'bb:||:b/c'/|d'bg'b|d'b bc'/d'/|d'bg'b|aa ag/a/|bb ba/g/|ab g'f'/g'/|b'/a'/g'/f'/ e'/f'/g'/e'/|d'bb:|",
    drum: {
      snareA: "fR2> L1 R1 fL2> R2 | 5r2 L2> R1 L1 7r2 | fR2> L1 R1 fL2> R2 | 5r2 L2> R1 L1 7r2 | fR2> L1 R1 fL2> R2 | 5r2 L2> R1 L1 7r2 | fR2> L1 R1 9r4 | R2> L2 fR2> .2",
      bassA:  "B2> .2 B2 .2 | B2> .2 B2 .2 | B2> .2 B2 .2 | B2> .2 B2 .2 | B2> .2 B2 .2 | B2> .2 B2 .2 | B2> .2 B2 .2 | B2> .2 B2> .2",
      snareB: "fR2> L1 R1 L1 R1 fL2> | 5r2 L2> R1 L1 7r2 | fR2> L1 R1 L1 R1 fL2> | 5r2 L2> R1 L1 7r2 | fR2> L1 R1 L1 R1 fL2> | 5r2 L2> R1 L1 7r2 | fR2> L1 R1 9r4 | R2> L2 fR2> .2",
      bassB:  "B2> .2 B2 .2 | B2> .2 B2 .2 | B2> .2 B2 .2 | B2> .2 B2 .2 | B2> .2 B2 .2 | B2> .2 B2 .2 | B2> .2 B2 .2 | B2> .2 B2> .2"
    }
  },
  roadToBoston: {
    title: "The Road to Boston", meter: "2/4", bpm: 120, key: "D",
    source: "William Morris fife MS (1776-77; Morris was fifer in Capt. Tucker's Co., 1st Regt. Hunterdon Co., N.J.), titled 'We are on our march to Boston', in G; transposed to D as modern corps play it. Via https://ttadev.org/wiki/Road_to_Boston",
    fife: "f'2 f'e'/f'/|g'f'e'd'|c'd'e'f'|d'/c'/d'/e'/ d'e'|f'2 f'e'/f'/|g'f'e'd'|c'd'e'f'|d'2d'2:||:a'2 a'g'/a'/|b'a'g'f'|g'2 g'f'/g'/|a'g'f'e'|f'2 f'e'/f'/|g'f'e'd'|c'd'e'/g'/f'/e'/|d'2d'2:|",
    drum: {
      snareA: "fR2> L1 R1 fL2> R2 | 5r2 L2> R1 L1 7r2 | fR2> L1 R1 fL2> R2 | 5r2 L2> R1 L1 7r2 | fR2> L1 R1 fL2> R2 | 5r2 L2> R1 L1 7r2 | fR2> L1 R1 9r4 | R2> L2 fR2> .2",
      bassA:  "B2> .2 B2 .2 | B2> .2 B2 .2 | B2> .2 B2 .2 | B2> .2 B2 .2 | B2> .2 B2 .2 | B2> .2 B2 .2 | B2> .2 B2 .2 | B2> .2 B2> .2",
      snareB: "fR2> L1 R1 L1 R1 fL2> | 5r2 L2> R1 L1 7r2 | fR2> L1 R1 L1 R1 fL2> | 5r2 L2> R1 L1 7r2 | fR2> L1 R1 L1 R1 fL2> | 5r2 L2> R1 L1 7r2 | fR2> L1 R1 9r4 | R2> L2 fR2> .2",
      bassB:  "B2> .2 B2 .2 | B2> .2 B2 .2 | B2> .2 B2 .2 | B2> .2 B2 .2 | B2> .2 B2 .2 | B2> .2 B2 .2 | B2> .2 B2 .2 | B2> .2 B2> .2"
    }
  },
  britishGrenadiers: {
    title: "The British Grenadiers", meter: "2/4", bpm: 116, key: "D",
    source: "Kerr, Merry Melodies vol. 3 No. 380 (c. 1880s), as given at https://ttadev.org/wiki/British_Grenadiers_(The); tune in print by 1728 as 'The New Bath' (Wikipedia)",
    fife: "a|d'ad'e'|f'g'/f'/ e'f'/g'/|a'd' f'/e'/d'/c'/|d'/d/e/f/ g/a/b/c'/|d'ad'e'|f'g'/f'/ e'f'/g'/|ad' f'/e'/d'/c'/|d'3:||:f'|a'>b'a'g'|f'>g'a'a'|b'b' a'/g'/f'/e'/|e'2c'a|d'c'/d'/ e'd'/e'/|f'e'/f'/ g'f'/g'/|a'd' f'/e'/d'/c'/|d'3:|",
    drum: {
      snareA: "fR2> L1 R1 fL2> R2 | 5r2 L2> R1 L1 7r2 | fR2> L1 R1 fL2> R2 | 5r2 L2> R1 L1 7r2 | fR2> L1 R1 fL2> R2 | 5r2 L2> R1 L1 7r2 | fR2> L1 R1 9r4 | R2> L2 fR2> .2",
      bassA:  "B2> .2 B2 .2 | B2> .2 B2 .2 | B2> .2 B2 .2 | B2> .2 B2 .2 | B2> .2 B2 .2 | B2> .2 B2 .2 | B2> .2 B2 .2 | B2> .2 B2> .2",
      snareB: "fR2> L1 R1 L1 R1 fL2> | 5r2 L2> R1 L1 7r2 | fR2> L1 R1 L1 R1 fL2> | 5r2 L2> R1 L1 7r2 | fR2> L1 R1 L1 R1 fL2> | 5r2 L2> R1 L1 7r2 | fR2> L1 R1 9r4 | R2> L2 fR2> .2",
      bassB:  "B2> .2 B2 .2 | B2> .2 B2 .2 | B2> .2 B2 .2 | B2> .2 B2 .2 | B2> .2 B2 .2 | B2> .2 B2 .2 | B2> .2 B2 .2 | B2> .2 B2> .2"
    }
  },
  successfulCampaign: {
    title: "Successful Campaign", meter: "4/4", bpm: 110, key: "G",
    source: "Thompson, Compleat Collection of 200 Favourite Country Dances vol. 3 (London, 1773), 'Successful Campain or Bath Frolick', as given at https://ttadev.org/wiki/Success_to_the_Campaign; also in Henry Livingston's MS and James Pike's MS (1785)",
    fife: "g2gb a2ac'|bgbd' g'4|g'f'e'd' e'd'c'b|c'bag gfed|g2gb a2ac'|bgbd' g'4|g'f'e'd' e'f'g'e'|f'd'e'^c' d'4:||:d'2d'=f' e'2d'2|c'2b2c'2a2|c'2c'e' d'2c'2|b2a2b2g2|g2gb a2ac'|bgbd' g'4|g'f'e'd' e'd'c'b|agab g4:|",
    drum: {
      snareA: "fR2> L1 R1 fL2> R2 5r2 L2> R1 L1 7r2 | fR2> L1 R1 fL2> R2 5r2 L2> R1 L1 7r2 | fR2> L1 R1 fL2> R2 5r2 L2> R1 L1 7r2 | fR2> L1 R1 fL2> R2 5r2 L2> R1 L1 7r2 | fR2> L1 R1 fL2> R2 5r2 L2> R1 L1 7r2 | fR2> L1 R1 fL2> R2 5r2 L2> R1 L1 7r2 | fR2> L1 R1 fL2> R2 fR2> L1 R1 9r4 | R2> L2 fR2> .2 fL4> .4",
      bassA:  "B2> .2 B2 .2 B2> .2 B2 .2 | B2> .2 B2 .2 B2> .2 B2 .2 | B2> .2 B2 .2 B2> .2 B2 .2 | B2> .2 B2 .2 B2> .2 B2 .2 | B2> .2 B2 .2 B2> .2 B2 .2 | B2> .2 B2 .2 B2> .2 B2 .2 | B2> .2 B2 .2 B2> .2 B2 .2 | B2> .2 B2> .2 B4> .4",
      snareB: "fR2> L1 R1 L1 R1 fL2> 5r2 L2> R1 L1 7r2 | fR2> L1 R1 L1 R1 fL2> 5r2 L2> R1 L1 7r2 | fR2> L1 R1 L1 R1 fL2> 5r2 L2> R1 L1 7r2 | fR2> L1 R1 L1 R1 fL2> 5r2 L2> R1 L1 7r2 | fR2> L1 R1 L1 R1 fL2> 5r2 L2> R1 L1 7r2 | fR2> L1 R1 L1 R1 fL2> 5r2 L2> R1 L1 7r2 | fR2> L1 R1 fL2> R2 fR2> L1 R1 9r4 | R2> L2 fR2> .2 fL4> .4",
      bassB:  "B2> .2 B2 .2 B2> .2 B2 .2 | B2> .2 B2 .2 B2> .2 B2 .2 | B2> .2 B2 .2 B2> .2 B2 .2 | B2> .2 B2 .2 B2> .2 B2 .2 | B2> .2 B2 .2 B2> .2 B2 .2 | B2> .2 B2 .2 B2> .2 B2 .2 | B2> .2 B2 .2 B2> .2 B2 .2 | B2> .2 B2> .2 B4> .4"
    }
  },
  welcomeHereAgain: {
    title: "Welcome Here Again", meter: "2/4", bpm: 110, key: "D",
    source: "Anon. MS, late 18th c., Vaughan Williams Memorial Library (VWMLa.093), as given at https://ttadev.org/wiki/Welcome_Here_Again; tune printed by J. Johnson, Choice Collection vol. 3 (1744). Barred here in 2/4 (same notes) to fit the quick-step drum beat",
    fife: "d/d/d ab|a>fab|d/d/d d'b|a>fe>f|d/d/d af|a>bd'e'|f'>d'e'f'|d'/d'/d' d'2:||:f'd'-d'e'/f'/|g'f'e'd'|c'ae'a|f'ae'g'|f'd'-d'e'/f'/|g'f'e'd'|c'd'e'f'|d'/d'/d' d'2:|",
    drum: {
      snareA: "fR2> L1 R1 fL2> R2 | 5r2 L2> R1 L1 7r2 | fR2> L1 R1 fL2> R2 | 5r2 L2> R1 L1 7r2 | fR2> L1 R1 fL2> R2 | 5r2 L2> R1 L1 7r2 | fR2> L1 R1 9r4 | R2> L2 fR2> .2",
      bassA:  "B2> .2 B2 .2 | B2> .2 B2 .2 | B2> .2 B2 .2 | B2> .2 B2 .2 | B2> .2 B2 .2 | B2> .2 B2 .2 | B2> .2 B2 .2 | B2> .2 B2> .2",
      snareB: "fR2> L1 R1 L1 R1 fL2> | 5r2 L2> R1 L1 7r2 | fR2> L1 R1 L1 R1 fL2> | 5r2 L2> R1 L1 7r2 | fR2> L1 R1 L1 R1 fL2> | 5r2 L2> R1 L1 7r2 | fR2> L1 R1 9r4 | R2> L2 fR2> .2",
      bassB:  "B2> .2 B2 .2 | B2> .2 B2 .2 | B2> .2 B2 .2 | B2> .2 B2 .2 | B2> .2 B2 .2 | B2> .2 B2 .2 | B2> .2 B2 .2 | B2> .2 B2> .2"
    }
  },
  roguesMarch: {
    title: "The Rogue's March", meter: "6/8", bpm: 96, key: "G",
    source: "Thompson & Son, Compleat Tutor for the Fife (London, c. 1760) and William Morris fife MS (1776-77), both in 2/4 with triplets; rendered here in the 6/8 form fife corps use (cf. Bruce & Emmett 1862). Via https://ttadev.org/wiki/Rogue%27s_March_(1)",
    fife: "b2b bc'd'|e'2e' e'3|d'2d' d'2e'|d'3 b3|b2b bc'd'|e'2e' e'3|d'2d' d'c'b|a3 g3:||:g'3 f'3|e'3 d'3|g'3 f'3|e'3 d'3|b2b bc'd'|e'2e' e'3|d'2d' g'2b|a3 g3:|",
    drum: {
      snareA: "fR4> L2 fL4> R2 | fR4> L2 R4 7r2 | fR4> L2 fL4> R2 | fR4> L2 R4 7r2 | fR4> L2 fL4> R2 | fR4> L2 R4 7r2 | fR4> L2 9r6 | R4> L2 fR4> .2",
      bassA:  "B4> .2 B4 .2 | B4> .2 B4 .2 | B4> .2 B4 .2 | B4> .2 B4 .2 | B4> .2 B4 .2 | B4> .2 B4 .2 | B4> .2 B4 .2 | B4> .2 B4> .2",
      snareB: "fR2> L2 R2 fL2> R2 L2 | fR4> L2 R4 7r2 | fR2> L2 R2 fL2> R2 L2 | fR4> L2 R4 7r2 | fR2> L2 R2 fL2> R2 L2 | fR4> L2 R4 7r2 | fR4> L2 9r6 | R4> L2 fR4> .2",
      bassB:  "B4> .2 B4 .2 | B4> .2 B4 .2 | B4> .2 B4 .2 | B4> .2 B4 .2 | B4> .2 B4 .2 | B4> .2 B4 .2 | B4> .2 B4 .2 | B4> .2 B4> .2"
    }
  },
  chester: {
    title: "Chester", meter: "4/4", bpm: 76, key: "D",
    source: "William Billings, The Singing Master's Assistant (Boston, 1778) [first version New-England Psalm-Singer, 1770]; melody from the MusicXML at https://hymnary.org/tune/chester_billings (incipit 56715 61765), transposed from F to D for fife",
    fife: "a4 b2c'2|d'4 a4|b2d'2 c'2b2|a8|a4 a2a2|a2b2 agf2|g2f2 e2d2|e8|a4 b2b2|a4 b2c'2|d'2a2 b2c'2|d'8|d'3c' b2a2|bagf e2a2|d2g2 f2e2|d8|",
    drum: {
      snareA: "fR4> .4 fL4 .4 | fR4> .4 fL4 .4 | fR4> .4 fL4 .4 | lr8 R4> .4 | fR4> .4 fL4 .4 | fR4> .4 fL4 .4 | fR4> .4 fL4 .4 | lr8 R4> .4",
      bassA:  "B4> .4 B4 .4 | B4> .4 B4 .4 | B4> .4 B4 .4 | B4> .4 B4> .4 | B4> .4 B4 .4 | B4> .4 B4 .4 | B4> .4 B4 .4 | B4> .4 B4> .4",
      snareB: "fR4> .4 fL4 .4 | fR4> .4 fL4 .4 | fR4> .4 fL4 .4 | lr8 R4> .4 | fR4> .4 fL4 .4 | fR4> .4 fL4 .4 | fR4> .4 fL4 .4 | lr8 R4> .4",
      bassB:  "B4> .4 B4 .4 | B4> .4 B4 .4 | B4> .4 B4 .4 | B4> .4 B4> .4 | B4> .4 B4 .4 | B4> .4 B4 .4 | B4> .4 B4 .4 | B4> .4 B4> .4"
    }
  },
  // stand-alone drum patterns (no fife)
  patterns: {
    street24: { meter: "2/4",
      snare: "fR2> L1 R1 fL2> R2 | 5r2 L2> R1 L1 7r2",
      bass:  "B2> .2 B2 .2 | B2> .2 B2 .2",
      note: "Loop. The plain quick-step street beat: flams on the beat, a 7-stroke roll that lands on the next downbeat." },
    street68: { meter: "6/8",
      snare: "fR4> L2 fL4> R2 | fR4> L2 R4 7r2",
      bass:  "B4> .2 B4 .2 | B4> .2 B4 .2",
      note: "Loop. 6/8 street beat (flam-tap feel, roll into the next downbeat)." },
    rollOff: { meter: "2/4",
      snare: "fR4> fL4> | lr6 R2> | lr6 L2> | fR2> L1 R1 fL2> .2",
      bass:  "B4> B4> | .6 B2> | .6 B2> | B2> .2 B2> .2",
      note: "Drum introduction: two 'attention' flams, two swelling open rolls cut off with an accent, then a bar of beat. The fifes' pickup note goes in the last eighth (.2) of bar 4; the tune's first full bar starts after it." },
    longRoll: { meter: "2/4",
      snare: "lr8 | lr8 | lr8 | lr6 R2>",
      bass:  ".8 | .8 | .8 | .6 B2>",
      note: "The Long Roll (alarm / general engagement): continuous open double-stroke roll, ~6-8 doubles per beat, swell then cut off. Loop the 'lr8' bar as long as needed." },
    toArms: { meter: "2/4",
      snare: "fR2> fL2> fR2> fL2> | 7r2 R2> 7r2 L2> | fR2> fL2> fR2> fL2> | 9r4 R2> .2",
      bass:  "B2> B2> B2> B2> | .2 B2> .2 B2> | B2> B2> B2> B2> | .4 B2> .2",
      note: "STYLIZED call to arms (urgent flams and rolls), not a transcription of the period 'To Arms' duty beat." },
    victory: { meter: "6/8",
      snare: "fR2> L2 R2 fL2> R2 L2 | fR2> L2 R2 fL2> R2 L2 | fR2> fL2> fR2> fL2> fR2> fL2> | 9r6 R4> .2",
      bass:  "B4> .2 B4 .2 | B4> .2 B4 .2 | B2> B2> B2> B2> B2> B2> | .6 B4> .2",
      note: "Flam-accent flourish for a won battle; end on the accented right-hand stroke with the bass." },
    gate: { meter: "2/4",
      snare: "5r2 fR2>",
      bass:  ".2 B2>",
      note: "One-shot accent when a gate is passed: a 5-stroke ruff into a flam, on the next beat of the street beat." },
    parley: { meter: "2/4",
      snare: "fR4> .4 | fR4> .4 | lr6 R2> | .8",
      bass:  "B4> .4 | B4> .4 | .6 B2> | .8",
      note: "STYLIZED parley / cease-fire: slow, spaced flams and one roll, then silence. Use for defeat or a truce card." }
  }
};
if (typeof module !== 'undefined') module.exports = FP_TUNES;
