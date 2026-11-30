# Fife & Powder: synthesizing a fife-and-drum corps (notes for music.js)

## What the research says, and what I built from it
**Fife.** A fife is a narrow-bore flute played in its second and third octaves. Flute physics says the tone is
close to a sine when blown softly and gains harmonics as it is blown harder. Above about 2 kHz the tone holes act
as a high-pass filter, so high notes carry few harmonics ([UNSW, Flute acoustics](https://newt.phys.unsw.edu.au/jw/fluteacoustics.html)).
*Built:* one sine oscillator per player feeding a Chebyshev waveshaper. The shaper's 2nd and 3rd harmonics grow
with the envelope level (louder means brighter, as in a real flute), and the drive falls as the pitch rises.
Breath is a looping noise buffer through a band-pass that tracks the note. Each tongued note gets a 1.5 ms
noise burst (the chiff), a 12-28 cent upward scoop that settles in about 15 ms, and a short dip in the
envelope (deep for slow notes, shallow "du" tonguing for quick ones). Slurred notes and grace notes glide without
a new attack. Grace notes are 35 ms long, fall on the beat and take their time from the main note. The low
register is made weaker (+3 dB per octave). There is no vibrato.
**Measured** (D5/A5/D6, "clear" voice): 2nd harmonic -17 to -19 dB, 3rd -27 dB, 4th below -58 dB.
Breath noise between the harmonics is -28 to -33 dB. The chiff band is +6 to +9 dB over the sustained breath
for the first 30 ms. "Shrill" gives -12/-18 dB and "breathy" -21/-34 dB with noise at -22 to -26 dB.
Pitch error on sustained notes is below 0.2 cents (2 tunes, 154 notes).

**Snare (rope-tension field drum).** It is deep (40-50 cm shells), and its sound is "deeper, duller and darker"
than a snare drum's. Its snares matter less because the deep shell lets them move less ([VSL, field drum](https://www.vsl.co.at/academy/percussion/field-drum)).
*Built:* each stroke is a pre-rendered buffer with three parts. First, three damped batter-head modes (176 Hz × 1, 1.51, 2.09),
pitched up to 20 % sharp at the instant of a hard stroke and settling in 15 ms. Second, a gut-snare buzz:
noise band-passed at 1.7 kHz, decaying fast (about 65 ms) and amplitude-modulated by the head's motion.
Third, a 1.5 ms stick click. Accents are louder and also brighter, with more pitch drop. The left hand is
1.5 % lower and decays slightly longer. Variants: 3 dynamic layers × 2 hands × 2 = 12 buffers per tuning.
Each hit also varies its playback rate by ±1 % and its level by ±0.5 dB.
**Measured:** rope accent centroid 1.2 kHz, -20 dB after about 260 ms, body peak 182 Hz. "Tight" (B): 3.4 kHz, 226 Hz.
**Bass drum.** I render a 66 Hz fundamental with a pitch drop, as the real drum has. Phones cannot play it,
so the buffer also carries explicit 132 and 198 Hz harmonics (the "missing fundamental" cue), higher head
modes, a 260 Hz slap and a beater click. Measured: 38 % of the energy is now above 100 Hz (it was 2 %).

**Rolls and rudiments** come from the historian's notation. Flams are a soft grace stroke 30 ms ahead from
the other hand. Drags are two graces 62 and 34 ms ahead. N-stroke rolls spread N-1 double strokes over their
written length; the bounce of each double is softer and the roll builds into the release. The long roll (`lr`)
runs steady doubles at about 20 strokes a second. Roll strokes fade out after 0.17 s, so they never pile up.

## Engine
Scheduling is a look-ahead scheduler on `AudioContext.currentTime`: a 40 ms timer schedules 0.3 s ahead, with
no `setTimeout` timing ([web.dev, A tale of two clocks](https://web.dev/articles/audio-scheduling)). If timers
stall (a hidden tab), the song slides forward instead of firing a burst of late notes. Tempo changes, phrase
changes (intensity), strain jumps and stops all act at bar, phrase or strain lines that have not been scheduled
yet, so the beat never stumbles. Onsets, with humanisation off: the scheduled times are exact. Measured attack
midpoints are on average +1.2 ms from the grid, with a worst case of 5 ms on quick, softly tongued notes. Isolated
drum strokes are within 0.9 ms. Soft taps that sit under an accent's 250 ms tail read 3-7 ms late with a
threshold detector; that is masking, not timing. Humanisation, when on: a fixed lag and detune per player
(fifes 0/+7/-5/+11 ms and +1.5/-6/+5/-2.5 cents, drummers 0/+4/-3 ms), ±3 ms of jitter, a slow pitch drift,
strong beats +1 dB, the first downbeat of each phrase +1.5 dB, and every fifer breathing (60-130 ms) at the
end of each four-bar phrase.

**Cost** (headless Chrome, OfflineAudioContext, 44.1 kHz): 10 s of 3 fifes + 2 snares + bass renders in
0.44-0.6 s, about 5 % of one desktop core. With 4 fifes + 3 snares it takes 0.75-1.3 s. For comparison, 8 s
of the game's own battle sounds takes 0.6-0.9 s. Peak load is 18-20 drum buffer sources at once; on the live
test page it was 33-47 sources and 80-107 music nodes at the worst moment. Each fife is 9 nodes that live for
the whole song. **Levels** through the game's compressor and soft clip, with music volume 0.55: music alone
is -19 dB RMS with a -7 dB peak, and the battle alone is -22 dB RMS. With `duck(0.7)` the battle stands out
by about 10 dB. The mixed peak is -2.6 dBFS, under the -1 dB clip ceiling. No NaNs or clipping were found
in any of the 40 renders. The historian's 8 tunes and 8 patterns all parse, play and pass `check-tunes.js`.

## Alternatives rejected
- Additive PeriodicWave fife: one fixed spectrum, which cannot brighten with loudness or soften with pitch.
  The shaper does both for one node.
- Vibrato LFO, the old `sndFife`: not period-correct and the main thing that made it sound "synth".
- Noise-sustain rolls: they read as hiss. Real double strokes read as a drum.
- Live oscillator drums: 6-8 nodes per stroke against 2.
- Reverb: the game already has a 1.8 s convolver for the cannon. The music uses one 75 ms street echo instead.
- The first drum brightness (shelf +5 dB plus a dynamics term) gave a 6.7 kHz centroid, a modern wire snare,
  so I cut it back.

## Mobile pitfalls
- Sound starts only on a tap; call `ac.resume()` on every tap.
- iOS: Web Audio follows the silent switch, because the default audio session is "ambient". Set
  `navigator.audioSession.type = 'playback'` (iOS 17+) ([WebKit bug 237322](https://bugs.webkit.org/show_bug.cgi?id=237322)).
- Suspend the context on `visibilitychange` (hidden) and resume when visible. The scheduler recovers on its own.
- Use the context's own sample rate (44.1 or 48 kHz). The drum buffers are built at that rate.
- `onended` never fires in an OfflineAudioContext, so count concurrency from the log.

## How the game should use it
1. `FP_MUSIC.init(audio, eng.master)` inside `initAudio()`. Route music through the master, so mute and the
   limiter apply.
2. **Street:** `play(tune, {intro:'rolloff', intensity: armySize})`. Call `setIntensity()` as the army grows;
   players join on the next phrase. Use `on('beat')` with `e.time` for footsteps, and `accent('gate')` when a gate
   is passed (it lands on the beat). Retire `marchDrum()` and `sfx('fife')`, which would clash.
3. **Line-up (planning):** `stop({atBarEnd:true, ending:'cutoff'})`, or `cadence('street24', {fifes:0, snares:1})`
   at low volume. Near-silence suits a thinking screen; drums alone keep the pulse.
4. **Battle:** `duck(0.7)` for the battle's 17 s, or stop and play `cadence('longRoll')` (the alarm). Add
   `distant('street68')` for the enemy's drums. Never keep the fifes at full level over the cannon.
5. **Result:** `cadence('victory')` or `parley`. Then silence while the history item is read.
6. Change pieces at bar lines: `play()` already waits for the next bar. "Finish the bar, then a roll-off" is
   `play(next, {intro:'rolloff'})`.

Not verifiable without ears: whether the chiff, scoop and breath balance reads as wood and breath; whether
the ensemble detune sounds like a corps or merely out of tune; how dark the rope snare is on a real phone.
