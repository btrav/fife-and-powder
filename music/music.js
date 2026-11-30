/* =====================================================================================================
   music.js  --  Fife & Powder: a synthesized fife-and-drum corps for WebAudio (no samples, no files)
   =====================================================================================================

   QUICK START (in the game)
     FP_MUSIC.init(audio, eng.master);           // the game's AudioContext and its master gain (which
                                                 // feeds the compressor/limiter, so mute and limiting apply)
     FP_MUSIC.play('yankeeDoodle', { intro: 'rolloff', intensity: 0.3 });
     FP_MUSIC.setIntensity(0.8);                 // more players join at the next 4-bar phrase
     FP_MUSIC.duck(0.6, 17);                     // 60 % down for the battle, then back up
     FP_MUSIC.stop({ atBarEnd: true, ending: 'cutoff', fade: 0.3 });
     FP_MUSIC.on('beat', function (e) { ... e.time is the exact AudioContext time of that beat ... });
     // optional, for tighter callbacks: call FP_MUSIC.tick() from requestAnimationFrame

   API
     init(ac, dest)                 uses an existing (Offline)AudioContext; dest defaults to ac.destination.
                                    Builds the music bus: song gains -> volume -> duck -> dest (+ a short
                                    outdoor slap echo). Pre-renders the drum strokes (about 25 ms of JS).
     play(id, opts)                 id: a key of FP_TUNES (tunes.js) or of the built-in tunes below.
       opts.tempo                   beats per minute (beat = quarter in 2/4 and 4/4, dotted quarter in 6/8);
                                    default: the tune's bpm
       opts.fifes 1-4, opts.snares 0-3, opts.bass true|false        the corps (default 2, 1, true)
       opts.intensity 0..1          instead of the three above: 0 = one fife and a drum tap on the beat,
                                    0.3 one fife + drum, 0.5 two fifes + bass, 0.7 two fifes, two snares,
                                    0.85 three fifes, two snares, bass; 1 = opts.maxFifes (default 3, up to 4)
                                    fifes and opts.maxSnares (default 2, up to 3) snares
       opts.intro 'rolloff'|'none'  rolloff: two bars of drum rolls that end on the tune's first downbeat
       opts.loop true|false         default true; false plays from startStrain to the end once
       opts.startStrain 'A'|'B'..   strain letter (strains are the repeat sections of the ABC, in order)
       opts.at 'bar'|'now'          when something is already playing: 'bar' (default) changes at its next
                                    bar line, so the beat never stumbles; 'now' cuts at once
       opts.ending 'cutoff'|'none'  what the drums do when a non-looping tune ends (default 'cutoff': one
                                    accented stroke with the bass on the final downbeat)
       opts.timbre 'clear'|'shrill'|'breathy'     fife voice (see FIFE TIMBRES)
       opts.tuning 'rope'|'tight'                  snare voice (see SNARE)
       opts.humanize 0..1           default 1; 0 puts every note exactly on the grid (used by the tests)
     cadence(kind, opts)            drums only: 'street24', 'street68' (loop by default), 'longroll',
                                    'toarms', 'rolloff', 'flourish' (play once). Same opts as play().
                                    opts.meter '2/4'|'6/8' picks the 6/8 version of rolloff/flourish.
     stop(opts)                     opts.atBarEnd (default true): finish the bar; opts.ending 'cutoff'|'none'
                                    (default 'cutoff' when atBarEnd); opts.fade seconds (default 0.25)
     setIntensity(x)                0..1, applied at the next 4-bar phrase boundary (or strain start)
     nextStrain()                   go to the next DIFFERENT strain (A -> B) at the next strain boundary,
                                    instead of the repeat
     accent(kind)                   a drum accent over the march, quantised: 'gate' (5-stroke roll released
                                    with a flam and the bass ON the next beat), 'flam' (next eighth), 'ruff'
                                    (drag on the next beat). Returns the AudioContext time it lands on.
     distant(id, opts) / stopDistant({fade})   a faint second corps far off (low-passed to 900 Hz, -10 dB,
                                    a later echo): a cadence or pattern name ('street68') or a tune id.
                                    Drums only unless opts.fifes is given. Not in step with the main corps.
     setTempo(bpm)                  applied at the next bar line that has not been scheduled yet
     duck(amount, seconds)          amount 0..1 = how much to take away (0.6 -> 40 % level); seconds = how
                                    long before it comes back (omit to hold until duck(0)); 80 ms attack,
                                    0.6 s release
     setVolume(v) / mute(bool)      v 0..1.5 (default 0.55: march level about 4 dB above the battle's RMS
                                    through the game's compressor; duck(0.7) puts it ~7 dB under it)
     on(type, fn) / off(type, fn)   'beat' {bar, beat, time}, 'bar' {bar, time}, 'strain' {strain, time},
                                    'end' {}. Fired from the scheduler timer within ~40 ms of e.time (or
                                    within one frame if the game calls tick() every frame): use e.time to place
                                    a footstep exactly.
     position()                     { playing, id, bar, beat, beatsPerBar, bpm, beatDur, nextBeatTime, phase }
     isPlaying(), stats()           stats: live sources/nodes, peaks, horizon
     tunes()                        list of { id, title, meter, bpm } that can be played
     render(id|cadence, opts)       -> Promise<{ buffer, log }>: renders opts.seconds (default 10) offline in
                                    an OfflineAudioContext (for tests). opts.cadence true for drum cadences.
     create(ac, dest)               a separate engine instance (FP_MUSIC itself is the default instance)
     parseAbc(str, key, meter), parseDrum(str, meter), DRUM_TOKENS, CADENCES, BUILTIN_TUNES   (exposed)

   TUNE FORMAT  (global FP_TUNES = { id: { title, meter, bpm, key, fife, drum }, ..., patterns: {...} })
     This is the historian's tunes.js (see its header for the full notation); FP_TUNES.patterns are used by
     cadence(): street24, street68, rollOff, longRoll, toArms, victory, gate, parley (the lower-case names
     rolloff, longroll, toarms, flourish -> victory also work). The intro 'rolloff' uses patterns.rollOff
     for 2/4 tunes and the built-in 6/8 roll-off for 6/8 tunes.
     meter "2/4" | "6/8" | "4/4" ;  bpm beats per minute as above ;  key "D", "G", "Ador", "Em", "Bb" ...
     fife: ABC body, L:1/8 assumed. Notes A-G a-g with , and ' ; accidentals ^ _ = (they last to the bar line,
       the key signature applies); durations 2 3/2 / // ; rests z ; bars | || |] ; repeats |: :| :: ;
       endings [1 [2 (also |1 :|2) ; grace notes {g} ; ties - .  Also accepted because historians write them:
       slurs ( ) , triplets (3abc , broken rhythm a>b a<b , chords [ceg] (the first note is played), "chord
       symbols" and !decorations! (ignored), inline [K:G] [L:1/16] fields, % comments.
       Pitch: written at the pitch a D fife sounds (tunes.js convention: c = C5 = MIDI 72), played as
       written. tune.octave: n adds n octaves; tune.octave: 'auto' moves a tune written at the fifer's
       (octave-low) pitch up until its median note is at least D5.
       Grace notes are 35 ms each, played on the beat, stealing time from the main note, slurred into it.
     drum: either { snareA, bassA, snareB, bassB } in the HISTORIAN'S NOTATION (tunes.js: space-separated
       tokens in sixteenth-note ticks: R2 L1 taps, fR2 flam, dL2 drag, 5r2 / 7r2 / 9r4 N-stroke rolls whose
       release is the next token, lr8 long roll, B2 bass, .2 rest, > suffix accent, | bars; edit
       HIST_TOKENS to change it). The lines follow the melody's strains as played (A A B B); a strain longer
       than its line goes on into the next line (Chester: one 16-bar strain = snareA then snareB). Drums start
       on the first full bar; a pickup is fife alone (or over the roll-off).
       Or a single string in the COMPACT NOTATION below (one pattern, looping from the first downbeat).
       If it does not parse, the street beat for the meter is used and a warning goes to the console.

   COMPACT DRUM NOTATION  (ABC-like; used by the built-in fallback cadences; edit DRUM_TOKENS)
     unit: a sixteenth note (L:1/16) unless the string starts with "L:1/8" (any L:1/n works)
     x tap   X accented stroke   f flam   F accented flam   d drag (ruff)   D accented drag
     r roll: open double-stroke roll filling the note's duration at the natural rate for the tempo
       (about 15 strokes a second), so r2 (an eighth) is the 4 strokes of a 5-stroke roll; write the release
       as the next stroke, usually X. r{7}3 forces 6 strokes (a 7-stroke roll) into 3 sixteenths.
     w long roll that swells (soft-loud-soft) and opens-closes-opens (slow-fast-slow): w16 = a whole 2/4 bar x2
     b bass drum alone   B accented bass   z rest
     +   joins strokes into one moment:  X+B2  = accented snare and bass, an eighth long
     >   accent prefix (>x = X)     R or L prefix: force the hand (Rx, LF); otherwise hands alternate
     duration after the token (or the group): 2 = two units, 3/2, / = half;  bars | ; repeats |: :| ::
     ; endings [1 [2 ; % comments. If a pattern has no b/B at all, the bass drum plays the beats
     (2/4: 1 and 2, 6/8: 1 and 4, 4/4: 1-4, accent on 1). The pattern loops on its own length, from the
     tune's first downbeat.

   FIFE TIMBRES (A/B in test.html)   'clear' (default), 'shrill' (louder, more 2nd/3rd harmonic),
     'breathy' (more air and chiff, softer core). SNARE TUNINGS  'rope' (default: deep, gut snares, long dark
     body, dry snare buzz) and 'tight' (higher, brighter, longer snare: closer to a modern parade drum).

   COST  (measured, see RESEARCH-synthesis.md): each fife player is 9 nodes for the whole song (one sine
     oscillator with a waveshaper for its harmonics, one looping noise buffer for breath); each drum stroke is
     2 nodes (a pre-rendered buffer source + gain) that end within 0.16-0.55 s. Scheduling horizon 0.3 s,
     timer 40 ms.
   ===================================================================================================== */
var FP_MUSIC = (function () {
  'use strict';

  // ----------------------------------------------------------------------------------------------------
  // tables you may want to change
  // ----------------------------------------------------------------------------------------------------
  var DRUM_TOKENS = {
    x: { kind: 'tap' }, X: { kind: 'tap', acc: 1 },
    f: { kind: 'flam' }, F: { kind: 'flam', acc: 1 },
    d: { kind: 'drag' }, D: { kind: 'drag', acc: 1 },
    r: { kind: 'roll' }, w: { kind: 'swell' },
    b: { kind: 'bass' }, B: { kind: 'bass', acc: 1 },
    z: { kind: 'rest' }
  };
  // drum-only cadences. 2/4 bars are 8 sixteenths, 6/8 bars 12.
  var CADENCES = {
    street24: { meter: '2/4', bpm: 112, loop: true, drum: '|: F2 x2 r2 X2 | x2 x2 r2 X2 | F2 x2 r2 X2 | r6 X2 :|' },
    street68: { meter: '6/8', bpm: 108, loop: true, drum: '|: F2 x2 x2 r4 X2 | F2 x2 x2 X2 x2 x2 | F2 x2 x2 r4 X2 | r8 X2 z2 :|' },
    longroll: { meter: '2/4', bpm: 100, loop: false, drum: 'w30 X+B2 | z8 |' },
    toarms:   { meter: '2/4', bpm: 126, loop: false, drum: 'r6 X+B2 | r6 X+B2 | r6 X+B2 | X+B2 X+B2 X+B4 | w14 X+B2 | z8 |' },
    rolloff:  { meter: '2/4', bpm: 112, loop: false, drum: 'r3 X+B r3 X+B | r6 X+B2 |' },
    rolloff68:{ meter: '6/8', bpm: 108, loop: false, drum: 'r4 X+B2 r4 X+B2 | r8 X+B2 z2 |' },
    flourish: { meter: '2/4', bpm: 112, loop: false, drum: 'D2 X2 D2 X2 | r2 X2 r2 X2 | F2 F2 r3 X | X+B4 z4 |' },
    flourish68:{ meter: '6/8', bpm: 108, loop: false, drum: 'D2 x2 x2 D2 x2 x2 | r4 X2 r4 X2 | X+B4 z8 |' }
  };
  // placeholder tunes (my transcriptions; the historian's tunes.js overrides/extends these)
  var BUILTIN_TUNES = {
    // Yankee Doodle: the common 18th-century form, in D for fife (sounds D6 region). Verse, then chorus.
    yankeeDoodle: { title: 'Yankee Doodle', meter: '2/4', bpm: 112, key: 'D', octave: 1,
      fife: '|: ddef | dfeA | ddef | d2c2 | ddef | gfed | cABc | d2d2 :|' +
            '|: BcBA | Bcd2 | ABAG | F2A2 | BcBA | BcdB | Adce | d2d2 :|',
      drum: '|: F2 x2 r2 X2 | x2 x2 r2 X2 | F2 x2 r2 X2 | r6 X2 :|' },
    // Haste to the Wedding, 6/8 quickstep, after the William Clark of Lincoln manuscript (1770, no. 25),
    // slurs removed; a pickup into each strain.
    hasteToTheWedding: { title: 'Haste to the Wedding', meter: '6/8', bpm: 108, key: 'D', octave: 1,
      fife: 'A | AFG Aaf | ede fdB | AFA BdF | EEE E2A | AFG Aaf | ede fdB | AFA faf | ddd d2 :|' +
            '|: a | afa afa | bgb bgb | afa agf | eee e3 | a3 f3 | ede fdB | AFA faf | ddd d2 :|',
      drum: '|: F2 x2 x2 r4 X2 | F2 x2 x2 X2 x2 x2 | F2 x2 x2 r4 X2 | r8 X2 z2 :|' }
  };

  // FIFE TIMBRES. c2, c3: Chebyshev weights of the waveshaper (2nd and 3rd harmonic at full drive);
  // breath: sustained air noise level; chiff: the onset noise burst; nRatio/nQ: breath band centre (x f0)
  // and width; scoop: cents below pitch at a tongued attack; drive: how hard the shaper is pushed.
  var TIMBRES = {
    clear:   { c2: 0.16, c3: 0.07, breath: 0.18, chiff: 1.9, nRatio: 1.5, nQ: 1.3, scoop: 18, drive: 0.85 },
    shrill:  { c2: 0.30, c3: 0.16, breath: 0.12, chiff: 1.5, nRatio: 2.0, nQ: 1.5, scoop: 12, drive: 0.95 },
    breathy: { c2: 0.12, c3: 0.04, breath: 0.36, chiff: 2.6, nRatio: 1.25, nQ: 0.9, scoop: 28, drive: 0.75 }
  };
  // SNARE TUNINGS: body = batter-head modes (Hz), bodyTau = their decay; sn* = the snare buzz band (Hz, Q,
  // decay s), shelf = high-shelf boost (dB) at 4 kHz, buzz = how much the snares rattle with the head,
  // click = stick click level.
  var TUNINGS = {
    rope:  { body: 176, bodyTau: 0.12, drop: 0.07, snF: 1700, snQ: 0.75, snTau: 0.065, shelf: 0, buzz: 0.45, bodyLvl: 0.55, snLvl: 1.0, click: 0.2 },
    tight: { body: 218, bodyTau: 0.085, drop: 0.05, snF: 2500, snQ: 0.8, snTau: 0.09, shelf: -2, buzz: 0.3, bodyLvl: 0.45, snLvl: 1.0, click: 0.2 }
  };
  var HORIZON = 0.3, TIMER_MS = 40, PHRASE_BARS = 4, GRACE = 0.035;

  // ----------------------------------------------------------------------------------------------------
  // small helpers
  // ----------------------------------------------------------------------------------------------------
  function warn(m) { try { if (typeof console !== 'undefined') console.warn('[FP_MUSIC] ' + m); } catch (e) {} }
  function clamp(x, a, b) { return x < a ? a : x > b ? b : x; }
  function mulberry(seed) { return function () { seed |= 0; seed = seed + 0x6D2B79F5 | 0; var t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function gauss(rng) { var u = 0, i; for (i = 0; i < 4; i++) u += rng(); return (u - 2) / 0.577; } // ~N(0,1)
  function hz(midi) { return 440 * Math.pow(2, (midi - 69) / 12); }
  function meterInfo(m) {
    var p = String(m || '2/4').split('/'), num = +p[0] || 2, den = +p[1] || 4;
    var compound = den === 8 && num % 3 === 0 && num > 3;
    var beat = compound ? 3 / den : 1 / den;           // in whole notes
    return { num: num, den: den, bar: num / den, beat: beat, beats: Math.round((num / den) / beat), compound: compound, str: num + '/' + den };
  }
  function frac(s) { var p = String(s).split('/'); return p.length > 1 ? (+p[0] || 1) / (+p[1] || 1) : +s; }

  // ----------------------------------------------------------------------------------------------------
  // key signatures
  // ----------------------------------------------------------------------------------------------------
  var LETTER_ST = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  var MAJ_FIFTHS = { C: 0, G: 1, D: 2, A: 3, E: 4, B: 5, 'F#': 6, 'C#': 7, F: -1, Bb: -2, Eb: -3, Ab: -4, Db: -5, Gb: -6, Cb: -7 };
  var MODE_SHIFT = { maj: 0, ion: 0, mix: -1, dor: -2, aeo: -3, min: -3, m: -3, phr: -4, loc: -5, lyd: 1 };
  function keyAcc(key) {
    var acc = { C: 0, D: 0, E: 0, F: 0, G: 0, A: 0, B: 0 };
    var m = /^\s*([A-Ga-g])([#b]?)\s*([A-Za-z]*)/.exec(String(key || 'C'));
    if (!m) return acc;
    var ton = m[1].toUpperCase() + m[2], mode = (m[3] || '').toLowerCase();
    var mk = mode === '' ? 'maj' : mode === 'm' ? 'm' : mode.slice(0, 3);
    // the major key with the same signature: count fifths of the tonic as a major key, then shift by mode
    var tonicFifths = { C: 0, G: 1, D: 2, A: 3, E: 4, B: 5, 'F#': 6, 'C#': 7, 'G#': 8, 'D#': 9, 'A#': 10, F: -1, Bb: -2, Eb: -3, Ab: -4, Db: -5, Gb: -6, Cb: -7 };
    var n = (tonicFifths[ton] !== undefined ? tonicFifths[ton] : 0) + (MODE_SHIFT[mk] !== undefined ? MODE_SHIFT[mk] : 0);
    var sharps = 'FCGDAEB', flats = 'BEADGCF', i;
    if (n > 0) for (i = 0; i < Math.min(7, n); i++) acc[sharps[i]] = 1;
    if (n < 0) for (i = 0; i < Math.min(7, -n); i++) acc[flats[i]] = -1;
    return acc;
  }

  // ----------------------------------------------------------------------------------------------------
  // shared tokenizer pieces: durations, bar lines, endings, fields
  // ----------------------------------------------------------------------------------------------------
  function readDur(s, i) {            // returns [multiplier, newIndex]
    var num = '', j = i;
    while (j < s.length && s[j] >= '0' && s[j] <= '9') num += s[j++];
    var v = num ? +num : 1;
    while (j < s.length && s[j] === '/') {
      j++; var den = '';
      while (j < s.length && s[j] >= '0' && s[j] <= '9') den += s[j++];
      v /= den ? +den : 2;
    }
    return [v, j];
  }
  // reads a bar-line construct at s[i] (one of | : [| ) ; returns [elements[], newIndex] or null
  function readBar(s, i) {
    var out = [], j = i, c = s[j];
    if (c === '[' && s[j + 1] === '|') { out.push({ t: 'bar', kind: '||' }); j += 2; }
    else if (c === ':') {
      var nc = 0; while (s[j] === ':') { nc++; j++; }
      if (s[j] === '|') {
        j++; if (s[j] === ']' || s[j] === '|') j++;
        if (s[j] === ':') { while (s[j] === ':') j++; out.push({ t: 'bar', kind: '::' }); }
        else out.push({ t: 'bar', kind: ':|' });
      } else out.push({ t: 'bar', kind: nc >= 2 ? '::' : ':|' });
    } else if (c === '|') {
      j++;
      if (s[j] === ':') { while (s[j] === ':') j++; out.push({ t: 'bar', kind: '|:' }); }
      else if (s[j] === '|' || s[j] === ']') { j++; out.push({ t: 'bar', kind: '||' }); if (s[j] === ':') { j++; out.push({ t: 'bar', kind: '|:' }); } }
      else out.push({ t: 'bar', kind: '|' });
    } else return null;
    // an ending right after the bar:  |1  :|2  |[1  :|[2
    var k = j; if (s[k] === '[' && s[k + 1] >= '0' && s[k + 1] <= '9') k++;
    if (s[k] >= '0' && s[k] <= '9') { var n = ''; while (s[k] >= '0' && s[k] <= '9') n += s[k++]; while (s[k] === ',' || s[k] === '-' || (s[k] >= '0' && s[k] <= '9')) k++; out.push({ t: 'ending', n: +n }); j = k; }
    return [out, j];
  }
  // expands repeats and endings into a flat list. Marks every start of a section ({t:'occ', key}) on every
  // pass, so A A B B is visible to the drum part; keys become strain letters in order of first appearance.
  function expand(els) {
    var out = [], i = 0, n = els.length, repStart = 0, pass = 1, skipping = false, guard = 0;
    function occ(k) { out.push({ t: 'occ', key: k }); }
    occ(0);
    while (i < n && guard++ < 200000) {
      var e = els[i];
      if (e.t === 'bar') {
        var k = e.kind;
        if (k === ':|' || k === '::') {
          if (skipping) { skipping = false; i++; continue; }
          if (pass === 1) { pass = 2; i = repStart; occ(repStart); continue; }
          pass = 1; repStart = i + 1;
          if (k === '::') occ(repStart);
          i++; continue;
        }
        if (k === '|:' || k === '||') { pass = 1; skipping = false; repStart = i + 1; occ(repStart); i++; continue; }
        i++; continue;
      }
      if (e.t === 'ending') { skipping = e.n !== pass; i++; continue; }
      if (e.t === 'field') { out.push(e); i++; continue; }
      if (!skipping) out.push(e);
      i++;
    }
    // keep only the last of consecutive markers, drop trailing ones, letter the keys
    var res = [], pend = null, letters = {}, nl = 0;
    for (i = 0; i < out.length; i++) {
      if (out[i].t === 'occ') { pend = out[i].key; continue; }
      if (pend !== null && (out[i].t === 'note' || out[i].t === 'rest')) {
        if (letters[pend] === undefined) letters[pend] = String.fromCharCode(65 + nl++);
        res.push({ t: 'occ', label: letters[pend] }); pend = null;
      }
      res.push(out[i]);
    }
    return res;
  }

  // ----------------------------------------------------------------------------------------------------
  // ABC subset parser (fife)
  // ----------------------------------------------------------------------------------------------------
  function parseAbc(str, key, meter) {
    var s = String(str || ''), i = 0, els = [], unit = 1 / 8, acc = keyAcc(key), barAcc = {};
    var slur = 0, slurFirst = false, tuplet = null, broken = 1, graces = null, lastNote = null, firstBarLen = null, pos = 0;
    var mi = meterInfo(meter);
    function pushNote(midi, d) {
      d *= broken; broken = 1;
      if (tuplet) { d *= tuplet.f; if (--tuplet.n <= 0) tuplet = null; }
      var el = { t: 'note', midi: midi, dur: d * unit, slur: slur > 0 && !slurFirst, tie: false, graces: graces };
      if (slur > 0) slurFirst = false;
      graces = null; els.push(el); lastNote = el; pos += el.dur;
    }
    function pushRest(d) {
      d *= broken; broken = 1;
      if (tuplet) { d *= tuplet.f; if (--tuplet.n <= 0) tuplet = null; }
      var el = { t: 'rest', dur: d * unit }; els.push(el); lastNote = el; pos += el.dur;
    }
    function readPitch(j) { // returns [midi, j] or null
      var a = 0, explicit = false, k = j;
      while (s[k] === '^' || s[k] === '_' || s[k] === '=') { explicit = true; a += s[k] === '^' ? 1 : s[k] === '_' ? -1 : 0; if (s[k] === '=') a = 0; k++; }
      var c = s[k]; if (!c || !/[A-Ga-g]/.test(c)) return null;
      var up = c.toUpperCase(), oct = c === up ? 0 : 1; k++;
      while (s[k] === ',' || s[k] === "'") { oct += s[k] === ',' ? -1 : 1; k++; }
      var bk = up + oct;
      if (explicit) barAcc[bk] = a;
      var alt = barAcc[bk] !== undefined ? barAcc[bk] : acc[up];
      return [60 + 12 * oct + LETTER_ST[up] + alt, k];
    }
    function field(name, val) {
      val = val.trim();
      if (name === 'K') { acc = keyAcc(val); barAcc = {}; }
      else if (name === 'L') unit = frac(val) || unit;
      else if (name === 'M') { mi = meterInfo(val); els.push({ t: 'field', meter: mi.str }); }
    }
    var lineStart = true;
    while (i < s.length) {
      var c = s[i];
      if (c === '\n' || c === '\r') { lineStart = true; i++; continue; }
      if (lineStart && /[A-Za-z]/.test(c) && s[i + 1] === ':' ) { // header line inside the body
        var e = s.indexOf('\n', i); if (e < 0) e = s.length; field(c, s.slice(i + 2, e)); i = e; continue;
      }
      if (c !== ' ' && c !== '\t') lineStart = false;
      if (c === ' ' || c === '\t' || c === '\\' || c === '`' || c === 'y') { i++; continue; }
      if (c === '%') { while (i < s.length && s[i] !== '\n') i++; continue; }
      if (c === '"') { i = s.indexOf('"', i + 1); i = i < 0 ? s.length : i + 1; continue; }
      if (c === '!') { var q = s.indexOf('!', i + 1); i = q < 0 ? i + 1 : q + 1; continue; }
      if (c === '|' || c === ':' || (c === '[' && s[i + 1] === '|')) {
        var b = readBar(s, i);
        if (b) {
          if (firstBarLen === null && pos > 1e-9) firstBarLen = pos;
          for (var bi = 0; bi < b[0].length; bi++) els.push(b[0][bi]);
          barAcc = {}; i = b[1]; continue;
        }
        i++; continue;
      }
      if (c === '[') {
        if (s[i + 1] >= '0' && s[i + 1] <= '9') { var n = ''; i++; while (s[i] >= '0' && s[i] <= '9') n += s[i++]; els.push({ t: 'ending', n: +n }); continue; }
        if (/[A-Za-z]/.test(s[i + 1]) && s[i + 2] === ':') { var r = s.indexOf(']', i); if (r < 0) r = s.length; field(s[i + 1], s.slice(i + 3, r)); i = r + 1; continue; }
        // chord: play the first note, with the chord's duration
        var j = i + 1, first = null;
        while (j < s.length && s[j] !== ']') { var p = readPitch(j); if (p) { if (first === null) first = p[0]; j = readDur(s, p[1])[1]; } else j++; }
        var dd = readDur(s, j + 1);
        if (first !== null) pushNote(first, dd[0]);
        i = dd[1]; continue;
      }
      if (c === '{') {
        var g = [], k2 = i + 1;
        while (k2 < s.length && s[k2] !== '}') { var gp = readPitch(k2); if (gp) { g.push(gp[0]); k2 = readDur(s, gp[1])[1]; } else k2++; }
        graces = g.length ? g : null; i = k2 + 1; continue;
      }
      if (c === '(') {
        if (s[i + 1] >= '2' && s[i + 1] <= '9') {
          var pn = +s[i + 1], qn = pn === 2 ? 3 : pn === 3 ? 2 : pn === 4 ? 3 : pn === 6 ? 2 : (mi.compound ? 3 : 2), rn = pn;
          i += 2;
          if (s[i] === ':') { i++; var qq = ''; while (s[i] >= '0' && s[i] <= '9') qq += s[i++]; if (qq) qn = +qq; if (s[i] === ':') { i++; var rr = ''; while (s[i] >= '0' && s[i] <= '9') rr += s[i++]; if (rr) rn = +rr; } }
          tuplet = { f: qn / pn, n: rn }; continue;
        }
        slur++; slurFirst = true; i++; continue;
      }
      if (c === ')') { slur = Math.max(0, slur - 1); i++; continue; }
      if (c === '-') { if (lastNote && lastNote.t === 'note') lastNote.tie = true; i++; continue; }
      if (c === '>' || c === '<') {
        var cnt = 0; while (s[i] === c) { cnt++; i++; }
        var f1 = 2 - Math.pow(0.5, cnt), f2 = Math.pow(0.5, cnt);
        if (lastNote) { var old = lastNote.dur; lastNote.dur *= c === '>' ? f1 : f2; pos += lastNote.dur - old; }
        broken = c === '>' ? f2 : f1; continue;
      }
      if (c === 'z' || c === 'x') { var rd = readDur(s, i + 1); pushRest(rd[0]); i = rd[1]; continue; }
      if (c === 'Z') { var zd = readDur(s, i + 1); pushRest(zd[0] * mi.bar / unit); i = zd[1]; continue; }
      var pt = readPitch(i);
      if (pt) { var nd = readDur(s, pt[1]); pushNote(pt[0], nd[0]); i = nd[1]; continue; }
      i++; // decorations (. ~ H T u v ...) and anything else
    }
    var flat = expand(els);
    // ties (in played order)
    var notes = [];
    for (i = 0; i < flat.length; i++) {
      var el = flat[i];
      if (el.t === 'note' || el.t === 'rest') {
        var prev = notes.length ? notes[notes.length - 1] : null;
        if (el.t === 'note' && prev && prev.t === 'note' && prev.tie && prev.midi === el.midi) { prev.dur += el.dur; prev.tie = el.tie; continue; }
        notes.push({ t: el.t, midi: el.midi, dur: el.dur, slur: !!el.slur, tie: !!el.tie, graces: el.graces || null });
      } else if (el.t === 'occ') notes.push(el);
    }
    // positions, strains (first appearance of each letter) and occurrences (every pass)
    var out = [], strains = [], occs = [], P = 0, seenL = {};
    for (i = 0; i < notes.length; i++) {
      if (notes[i].t === 'occ') { occs.push({ label: notes[i].label, pos: P }); if (!seenL[notes[i].label]) { seenL[notes[i].label] = 1; strains.push({ label: notes[i].label, pos: P }); } continue; }
      notes[i].pos = P; P += notes[i].dur; out.push(notes[i]);
    }
    var pickup = firstBarLen !== null && firstBarLen > 1e-9 && firstBarLen < mi.bar - 1e-9 ? firstBarLen : 0;
    // octave: tunes are written at sounding pitch (tunes.js convention). Only a tune whose median note is below
    // the fife's lowest note (D5) or above D7 is moved by whole octaves (it was written at the fifer's pitch).
    var ps = out.filter(function (n) { return n.t === 'note'; }).map(function (n) { return n.midi; }).sort(function (a, b) { return a - b; });
    var med = ps.length ? ps[ps.length >> 1] : 86, shift = 0;
    while (med + shift < 74) shift += 12;
    while (med + shift > 98) shift -= 12;
    return { events: out, len: P, pickup: pickup, strains: strains, occs: occs, meter: mi, autoShift: shift };
  }

  // ----------------------------------------------------------------------------------------------------
  // drum notation parsers
  // ----------------------------------------------------------------------------------------------------
  // (1) the historian's notation (tunes.js, the one the game's tunes use). Space-separated tokens, | bars,
  // durations in ticks = sixteenths, > suffix = accent. One regex per token: edit HIST_TOKENS to change it.
  var HIST_TOKENS = [
    [/^\.(\d+)$/,            function (m) { return { dur: +m[1], rest: true }; }],
    [/^([RL])(\d+)(>?)$/,     function (m) { return { dur: +m[2], strokes: [{ kind: 'tap', hand: m[1], acc: !!m[3] }] }; }],
    [/^f([RL])(\d+)(>?)$/,    function (m) { return { dur: +m[2], strokes: [{ kind: 'flam', hand: m[1], acc: !!m[3] }] }; }],
    [/^d([RL])(\d+)(>?)$/,    function (m) { return { dur: +m[2], strokes: [{ kind: 'drag', hand: m[1], acc: !!m[3] }] }; }],
    [/^(\d+)r(\d+)(>?)$/,    function (m) { return { dur: +m[2], strokes: [{ kind: 'roll', count: +m[1], acc: !!m[3] }] }; }],
    [/^lr(\d+)(>?)$/,         function (m) { return { dur: +m[1], strokes: [{ kind: 'long', acc: !!m[2] }] }; }],
    [/^B(\d+)(>?)$/,          function (m) { return { dur: +m[1], bass: m[2] ? 2 : 1 }; }]
  ];
  function parseDrumHist(str, meter) {
    var toks = String(str || '').replace(/\|/g, ' ').split(/\s+/).filter(Boolean), out = [], P = 0, hasBass = false, unit = 1 / 16;
    for (var i = 0; i < toks.length; i++) {
      var r = null;
      for (var k = 0; k < HIST_TOKENS.length && !r; k++) { var m = HIST_TOKENS[k][0].exec(toks[i]); if (m) r = HIST_TOKENS[k][1](m); }
      if (!r) return null;
      if (!r.rest) { out.push({ pos: P, dur: r.dur * unit, strokes: r.strokes || [], bass: r.bass || 0 }); if (r.bass) hasBass = true; }
      P += r.dur * unit;
    }
    return { events: out, len: P, hasBass: hasBass, ok: P > 0, bad: 0, meter: meterInfo(meter), format: 'hist' };
  }
  // a snare line and a bass line of the historian's notation, merged into one part
  function mergeParts(a, b) {
    var ev = (a ? a.events : []).concat(b ? b.events : []).sort(function (x, y) { return x.pos - y.pos; });
    return { events: ev, len: Math.max(a ? a.len : 0, b ? b.len : 0), hasBass: !!((a && a.hasBass) || (b && b.hasBass)), ok: true, format: 'hist' };
  }
  function parseDrum(str, meter) { return parseDrumHist(str, meter) || parseDrumCompact(str, meter); }
  // (2) the compact notation (documented at the top; used by the built-in cadences)
  function parseDrumCompact(str, meter) {
    var s = String(str || ''), i = 0, els = [], unit = 1 / 16, ok = 0, bad = 0;
    var lineStart = true;
    while (i < s.length) {
      var c = s[i];
      if (c === '\n' || c === '\r') { lineStart = true; i++; continue; }
      if (/[A-Za-z]/.test(c) && s[i + 1] === ':' && !/[A-Za-z0-9]/.test(s[i - 1] || ' ')) { var fm = /^[ ]*([0-9\/]*)/.exec(s.slice(i + 2)); if (c === 'L' && fm[1]) unit = frac(fm[1]) || unit; i += 2 + fm[0].length; continue; }
      if (c !== ' ' && c !== '\t') lineStart = false;
      if (c === ' ' || c === '\t' || c === ',' || c === '\\') { i++; continue; }
      if (c === '%') { while (i < s.length && s[i] !== '\n') i++; continue; }
      if (c === '"') { i = s.indexOf('"', i + 1); i = i < 0 ? s.length : i + 1; continue; }
      if (c === '|' || c === ':' || (c === '[' && s[i + 1] === '|')) { var b = readBar(s, i); if (b) { els = els.concat(b[0]); i = b[1]; continue; } i++; continue; }
      if (c === '[' && s[i + 1] >= '0' && s[i + 1] <= '9') { var n = ''; i++; while (s[i] >= '0' && s[i] <= '9') n += s[i++]; els.push({ t: 'ending', n: +n }); continue; }
      // a group: [>][R|L]token[{N}] ( + [>][R|L]token[{N}] )* duration
      var strokes = [], bass = 0, rest = false, j = i, any = false;
      for (;;) {
        var accP = false, hand = null;
        while (s[j] === '>' || s[j] === 'R' || s[j] === 'L') { if (s[j] === '>') accP = true; else hand = s[j]; j++; }
        var tk = DRUM_TOKENS[s[j]];
        if (!tk) break;
        any = true; j++;
        var count = 0;
        if (s[j] === '{') { var cc = ''; j++; while (s[j] >= '0' && s[j] <= '9') cc += s[j++]; if (s[j] === '}') j++; count = +cc || 0; }
        if (tk.kind === 'rest') rest = true;
        else if (tk.kind === 'bass') bass = Math.max(bass, tk.acc || accP ? 2 : 1);
        else strokes.push({ kind: tk.kind, acc: !!(tk.acc || accP), hand: hand, count: count });
        if (s[j] === '+') { j++; continue; }
        break;
      }
      if (!any) { if (!/\s/.test(c)) bad++; i++; continue; }
      var dd = readDur(s, j); i = dd[1]; ok++;
      els.push({ t: rest && !strokes.length && !bass ? 'rest' : 'note', dur: dd[0] * unit, strokes: strokes, bass: bass });
    }
    var flat = expand(els), out = [], P = 0, hasBass = false;
    for (i = 0; i < flat.length; i++) {
      var el = flat[i];
      if (el.t !== 'note' && el.t !== 'rest') continue;
      if (el.t === 'note') { out.push({ pos: P, dur: el.dur, strokes: el.strokes, bass: el.bass }); if (el.bass) hasBass = true; }
      P += el.dur;
    }
    return { events: out, len: P, hasBass: hasBass, ok: ok > 0 && bad <= ok * 0.2 && P > 0, bad: bad, meter: meterInfo(meter) };
  }

  // ----------------------------------------------------------------------------------------------------
  // offline DSP for the drum strokes (hand-filled AudioBuffers, deterministic)
  // ----------------------------------------------------------------------------------------------------
  function biq(type, f, Q, gainDb, sr) {
    var A = Math.pow(10, (gainDb || 0) / 40), w = 2 * Math.PI * f / sr, cs = Math.cos(w), sn = Math.sin(w), al = sn / (2 * Q), b0, b1, b2, a0, a1, a2;
    if (type === 'bp') { b0 = al; b1 = 0; b2 = -al; a0 = 1 + al; a1 = -2 * cs; a2 = 1 - al; }
    else if (type === 'lp') { b0 = (1 - cs) / 2; b1 = 1 - cs; b2 = b0; a0 = 1 + al; a1 = -2 * cs; a2 = 1 - al; }
    else if (type === 'hp') { b0 = (1 + cs) / 2; b1 = -(1 + cs); b2 = b0; a0 = 1 + al; a1 = -2 * cs; a2 = 1 - al; }
    else { // high shelf
      var sq = 2 * Math.sqrt(A) * al;
      b0 = A * ((A + 1) + (A - 1) * cs + sq); b1 = -2 * A * ((A - 1) + (A + 1) * cs); b2 = A * ((A + 1) + (A - 1) * cs - sq);
      a0 = (A + 1) - (A - 1) * cs + sq; a1 = 2 * ((A - 1) - (A + 1) * cs); a2 = (A + 1) - (A - 1) * cs - sq;
    }
    return [b0 / a0, b1 / a0, b2 / a0, a1 / a0, a2 / a0];
  }
  function filt(x, c) { var x1 = 0, x2 = 0, y1 = 0, y2 = 0; for (var i = 0; i < x.length; i++) { var y = c[0] * x[i] + c[1] * x1 + c[2] * x2 - c[3] * y1 - c[4] * y2; x2 = x1; x1 = x[i]; y2 = y1; y1 = y; x[i] = y; } return x; }
  function noise(n, rng) { var a = new Float32Array(n); for (var i = 0; i < n; i++) a[i] = rng() * 2 - 1; return a; }

  // SNARE STROKE. A rope-tension field drum (about 16 x 16 in., calfskin heads, gut snares) is deeper and
  // darker than a modern snare: the snares matter less because the deep shell lets them move less, and the
  // batter head's low modes ring longer. So: (1) a body of three damped batter-head modes (ratios ~1 : 1.5 :
  // 2.1 of an air-loaded membrane), pitched 10-30 % sharp at the instant of a hard stroke and settling in
  // ~15 ms (tension modulation); (2) the snares: white noise through a broad band-pass (1.7 kHz for gut, not
  // the 3-5 kHz of wire) and a high shelf, decaying fast (dry), and amplitude-modulated by the head's motion
  // so the buzz has the head's pitch in it (gut snares slap the head every cycle); (3) a 1.5 ms stick click.
  // Harder strokes are louder AND brighter (band-pass up, shelf up, more click, more pitch drop).
  function synthSnare(sr, T, d, hand, seed) {
    var rng = mulberry(seed), n = Math.floor(sr * 0.55), out = new Float32Array(n), i;
    var fb = T.body * (hand ? 0.985 : 1) * (1 + (rng() - 0.5) * 0.03), tauS = T.snTau * (0.8 + 0.4 * d) * (hand ? 1.06 : 1);
    var modes = [1, 1.51, 2.09], amps = [1, 0.5, 0.28], taus = [T.bodyTau, T.bodyTau * 0.55, T.bodyTau * 0.35], ph = [0, 0, 0];
    var sn = noise(n, rng); filt(sn, biq('bp', T.snF * (0.8 + 0.35 * d), T.snQ, 0, sr)); filt(sn, biq('hs', 4000, 0.7, T.shelf + 3 * d, sr)); filt(sn, biq('lp', 9000, 0.7, 0, sr));
    var ck = noise(Math.floor(sr * 0.01), rng); filt(ck, biq('hp', 3000, 0.7, 0, sr));
    var lvl = 0.16 + 0.84 * Math.pow(d, 1.25), dropAmt = T.drop * (0.6 + 1.4 * d);
    for (i = 0; i < n; i++) {
      var t = i / sr, drop = 1 + dropAmt * Math.exp(-t / 0.015), body = 0;
      for (var k = 0; k < 3; k++) { ph[k] += 2 * Math.PI * fb * modes[k] * drop / sr; body += amps[k] * Math.exp(-t / taus[k]) * Math.sin(ph[k]); }
      body *= 1 - Math.exp(-t / 0.0006);
      var ts = t - 0.0012, se = 0;
      if (ts > 0) se = (1 - Math.exp(-ts / 0.0008)) * Math.exp(-ts / tauS) * (1 - T.buzz + T.buzz * Math.abs(Math.sin(Math.PI * fb * t)));
      var c = i < ck.length ? ck[i] * Math.exp(-t / 0.0015) : 0;
      out[i] = lvl * (body * T.bodyLvl * (0.7 + 0.3 * d) + sn[i] * se * T.snLvl * 2.2 * (0.55 + 0.45 * d) + c * T.click * 3 * Math.pow(d, 1.5));
    }
    var fade = Math.floor(sr * 0.03); for (i = 0; i < fade; i++) out[n - 1 - i] *= i / fade;
    return out;
  }
  // BASS DRUM. A rope bass drum (about 26-30 in., calfskin, soft beater) has its fundamental near 60-80 Hz,
  // which a phone speaker cannot play at all. What the phone CAN play: the head's higher modes (x1.59, x2.14,
  // x2.30 of the fundamental: ~105-150 Hz, still weak), a saturated copy of the low thud (its 2nd and 3rd
  // harmonics, 130-200 Hz: the ear then hears the missing fundamental), a "slap" of noise around 260 Hz, and a
  // soft beater click (low-passed noise near 1.5 kHz). Headphones get the real 66 Hz drop as well.
  function synthBass(sr, d, seed) {
    var rng = mulberry(seed), n = Math.floor(sr * 0.9), out = new Float32Array(n), i;
    var f0 = 66 * (1 + (rng() - 0.5) * 0.03), modes = [1, 1.59, 2.14, 2.3, 3.6], amps = [1, 0.8, 0.85, 0.6, 0.35], taus = [0.38, 0.22, 0.17, 0.13, 0.07], ph = [0, 0, 0, 0, 0];
    var sl = noise(n, rng); filt(sl, biq('bp', 260, 1.1, 0, sr));
    var ck = noise(Math.floor(sr * 0.02), rng); filt(ck, biq('lp', 1600, 0.8, 0, sr)); filt(ck, biq('hp', 500, 0.7, 0, sr));
    var lvl = 0.35 + 0.65 * d, ph2 = 0, ph3 = 0;
    for (i = 0; i < n; i++) {
      var t = i / sr, drop = 1 + 0.22 * d * Math.exp(-t / 0.03), low = 0, hi = 0;
      for (var k = 0; k < 5; k++) { ph[k] += 2 * Math.PI * f0 * modes[k] * drop / sr; var v = amps[k] * Math.exp(-t / taus[k]) * Math.sin(ph[k]); if (k === 0) low += v; else hi += v; }
      var att = 1 - Math.exp(-t / 0.002);
      // explicit 2nd and 3rd harmonics of the thud (132 / 198 Hz): the "missing fundamental" cue for phones
      ph2 += 2 * Math.PI * f0 * 2 * drop / sr; ph3 += 2 * Math.PI * f0 * 3 * drop / sr;
      var harm = 0.75 * Math.exp(-t / 0.2) * Math.sin(ph2) + 0.5 * Math.exp(-t / 0.14) * Math.sin(ph3);
      var sat = Math.tanh(2.4 * low * att) / Math.tanh(2.4);        // harmonics of the thud
      var c = i < ck.length ? ck[i] * Math.exp(-t / 0.004) : 0;
      out[i] = lvl * (0.3 * low * att + 0.5 * (sat - low * att * 0.8) + harm * att + 0.9 * hi * att + 1.4 * sl[i] * Math.exp(-t / 0.06) * att + c * (0.8 + 1.2 * d));
    }
    var fade = Math.floor(sr * 0.05); for (i = 0; i < fade; i++) out[n - 1 - i] *= i / fade;
    return out;
  }
  function toBuffer(ac, data) { var b = ac.createBuffer(1, data.length, ac.sampleRate); if (b.copyToChannel) b.copyToChannel(data, 0); else b.getChannelData(0).set(data); return b; }
  var LAYERS = [0.32, 0.62, 1.0];   // grace / tap / accent
  function makeSnareBank(ac, name) {
    var T = TUNINGS[name] || TUNINGS.rope, sr = ac.sampleRate, raw = [], L, h, v, pk = 0;
    for (L = 0; L < 3; L++) { raw[L] = []; for (h = 0; h < 2; h++) { raw[L][h] = []; for (v = 0; v < 2; v++) raw[L][h][v] = synthSnare(sr, T, LAYERS[L], h, 1000 + L * 100 + h * 10 + v + (name === 'tight' ? 7 : 0)); } }
    var a = raw[2][0][0]; for (var i = 0; i < a.length; i++) pk = Math.max(pk, Math.abs(a[i]));
    var sc = 0.9 / (pk || 1), bank = [];
    for (L = 0; L < 3; L++) { bank[L] = []; for (h = 0; h < 2; h++) { bank[L][h] = []; for (v = 0; v < 2; v++) { var r = raw[L][h][v]; for (i = 0; i < r.length; i++) r[i] *= sc; bank[L][h][v] = toBuffer(ac, r); } } }
    return bank;
  }
  function makeBassBank(ac) {
    var raw = [synthBass(ac.sampleRate, 0.6, 7), synthBass(ac.sampleRate, 0.6, 8), synthBass(ac.sampleRate, 1, 9), synthBass(ac.sampleRate, 1, 10)], pk = 0, i;
    for (i = 0; i < raw[2].length; i++) pk = Math.max(pk, Math.abs(raw[2][i]));
    var sc = 0.9 / (pk || 1);
    return raw.map(function (r) { for (var j = 0; j < r.length; j++) r[j] *= sc; return toBuffer(ac, r); });
  }
  // breath noise for the fifes: 2 s of white noise, lightly low-passed (air noise falls off above ~8 kHz)
  function makeBreath(ac) { var rng = mulberry(4242), a = noise(Math.floor(ac.sampleRate * 2), rng); filt(a, biq('lp', 9000, 0.7, 0, ac.sampleRate)); return toBuffer(ac, a); }
  // waveshaper curve: y = x + c2 * 2x^2 + c3 * (4x^3 - 3x)  (Chebyshev T2, T3). A sine of amplitude a comes out
  // with a 2nd harmonic ~ c2 a^2 and a 3rd ~ c3 a^3: soft notes are almost pure, loud ones richer, which is
  // what a flute does (its spectrum is near-sinusoidal when soft and gains harmonics as it is blown harder).
  // The DC that x^2 makes is removed by a high-pass after the shaper.
  function shaperCurve(c2, c3) { var n = 2048, a = new Float32Array(n); for (var i = 0; i < n; i++) { var x = i / (n - 1) * 2 - 1; a[i] = x + c2 * 2 * x * x + c3 * (4 * x * x * x - 3 * x); } return a; }

  // ----------------------------------------------------------------------------------------------------
  // the engine
  // ----------------------------------------------------------------------------------------------------
  function create(ac, dest) {
    var E = { ac: ac, offline: typeof OfflineAudioContext !== 'undefined' && ac instanceof OfflineAudioContext };
    dest = dest || ac.destination;
    var vnow = null; function now() { return vnow !== null ? vnow : ac.currentTime; }
    E.setNow = function (t) { vnow = t; };
    var listeners = { beat: [], bar: [], strain: [], end: [] }, cbq = [], timer = null, cur = null, songs = [];
    var volume = 0.55, muted = false, log = null, stats = { live: 0, peak: 0, nodes: 0, peakNodes: 0, strokes: 0, notes: 0 };
    // buses
    var duckG = ac.createGain(), volG = ac.createGain(), slapD = ac.createDelay(0.3), slapF = ac.createBiquadFilter(), slapG = ac.createGain();
    volG.gain.value = volume; volG.connect(duckG); duckG.connect(dest);
    // a very short outdoor slap: one echo off the house fronts across the street (~25 m away -> 75 ms),
    // dull and quiet. Cheap (3 nodes) and it puts the corps in a street rather than in a box.
    slapD.delayTime.value = 0.075; slapF.type = 'lowpass'; slapF.frequency.value = 2600; slapG.gain.value = 0.13;
    volG.connect(slapD); slapD.connect(slapF); slapF.connect(slapG); slapG.connect(duckG);
    // the distant corps (the enemy's drums across the field): quiet, dull, a later and stronger echo
    var farIn = ac.createGain(), farLp = ac.createBiquadFilter(), farD = ac.createDelay(0.5), farDG = ac.createGain();
    farIn.gain.value = 0.3; farLp.type = 'lowpass'; farLp.frequency.value = 900; farLp.Q.value = 0.5; farD.delayTime.value = 0.16; farDG.gain.value = 0.35;
    farIn.connect(farLp); farLp.connect(duckG); farLp.connect(farD); farD.connect(farDG); farDG.connect(duckG);
    var farSong = null;
    var banks = {}, bassBank = null, breathBuf = null, curves = {};
    function bank(name) { if (!banks[name]) banks[name] = makeSnareBank(ac, name); return banks[name]; }
    function ensureAssets() { if (!bassBank) bassBank = makeBassBank(ac); if (!breathBuf) breathBuf = makeBreath(ac); bank('rope'); }
    function curve(name) { var T = TIMBRES[name] || TIMBRES.clear; if (!curves[name]) curves[name] = shaperCurve(T.c2, T.c3); return curves[name]; }
    function nodeMade(k) { stats.nodes += k; if (stats.nodes > stats.peakNodes) stats.peakNodes = stats.nodes; }

    function patternDef(kind) {
      var P = typeof FP_TUNES !== 'undefined' && FP_TUNES && FP_TUNES.patterns, alias = { rolloff: 'rollOff', longroll: 'longRoll', toarms: 'toArms', flourish: 'victory' };
      if (!P) return null;
      var k = P[kind] ? kind : P[alias[kind]] ? alias[kind] : null;
      if (!k) for (var x in P) if (x.toLowerCase() === String(kind).toLowerCase()) k = x;
      return k ? P[k] : null;
    }
    function patternPart(kind, meter) {
      var d = patternDef(kind); if (!d || (meter && meterInfo(d.meter).str !== meterInfo(meter).str)) return null;
      var a = d.snare ? parseDrum(d.snare, d.meter) : null, b = d.bass ? parseDrum(d.bass, d.meter) : null;
      if ((d.snare && !(a && a.ok)) || (d.bass && !(b && b.ok))) return null;
      return mergeParts(a, b);
    }
    function streetBeat(mi) { return patternPart(mi.compound ? 'street68' : 'street24', mi.str) || parseDrum((mi.compound ? CADENCES.street68 : CADENCES.street24).drum, mi.str); }
    E.patternDef = patternDef;
    function tuneById(id) {
      var T = (typeof FP_TUNES !== 'undefined' && FP_TUNES && FP_TUNES[id]) || BUILTIN_TUNES[id];
      return T || null;
    }
    // ---------------- songs ----------------
    // A song maps song position P (whole notes, monotonic) to time: t = anchorT + (P - anchorP) * spw.
    function makeSong(def, opts, startT) {
      opts = opts || {};
      var mi = meterInfo(def.meter), bpm = +opts.tempo || +def.bpm || 110;
      var song = { def: def, id: opts._id, opts: opts, mi: mi, bpm: bpm, spw: 60 / bpm / mi.beat, loop: opts.loop !== false,
                   humanize: opts.humanize === undefined ? 1 : +opts.humanize, rng: mulberry(opts.seed || ((Math.random() * 1e9) | 0)),
                   timbre: TIMBRES[opts.timbre] ? opts.timbre : 'clear', tuning: TUNINGS[opts.tuning] ? opts.tuning : 'rope',
                   gain: ac.createGain(), fifeBus: ac.createGain(), drumBus: ac.createGain(), voices: [], drummers: [], stopP: Infinity, ended: false,
                   changes: [], doneP: -Infinity, sources: [] };
      song.gain.connect(opts._far ? farIn : volG); song.fifeBus.connect(song.gain); song.drumBus.connect(song.gain);
      song.fifeBus.gain.value = 0.3 * (typeof opts.fifeLevel === 'number' ? opts.fifeLevel : 1); song.drumBus.gain.value = 0.36;   // opts.fifeLevel: fifes louder or softer against the drums
      // fife part
      song.fife = def.fife ? parseAbc(def.fife, def.key, def.meter) : null;
      if (song.fife && !song.fife.events.length) song.fife = null;
      var shift = 0;
      // tunes.js is written at sounding pitch: play as written. octave: n moves it; octave: 'auto' fits it.
      if (song.fife) shift = typeof def.octave === 'number' ? def.octave * 12 : def.octave === 'auto' ? song.fife.autoShift : 0;
      song.shift = shift;
      // drum part: a string (one looping pattern), or { snareA, bassA, snareB, bassB } lines that follow the
      // melody's strains (A A B B ...); a strain longer than its line goes on into the next line (Chester).
      var dp = null, lines = null;
      if (def.drum && typeof def.drum === 'object') {
        lines = {};
        for (var key in def.drum) { var mm = /^(snare|bass)([A-Z])$/.exec(key); if (!mm) continue; var pr = parseDrum(def.drum[key], def.meter); if (!pr || !pr.ok) { warn('drum line ' + key + ' of "' + (def.title || opts._id) + '" did not parse'); continue; } (lines[mm[2]] = lines[mm[2]] || {})[mm[1]] = pr; }
        var letters = Object.keys(lines).sort();
        letters.forEach(function (L) { lines[L] = mergeParts(lines[L].snare, lines[L].bass); });
        if (!letters.length) lines = null; else song.lineLetters = letters;
      } else if (def.drum) {
        dp = parseDrum(def.drum, def.meter);
        if (!(dp && dp.ok)) { warn('drum part of "' + (def.title || opts._id) + '" did not parse; using the street beat'); dp = null; }
      }
      if (!dp && !lines) dp = streetBeat(mi);
      song.drum = dp || { events: [], len: 0, hasBass: true };
      song.lines = lines;
      // start offset (strain)
      var S = 0, pickup = song.fife ? song.fife.pickup : 0;
      if (song.fife && opts.startStrain) {
        for (var si = 0; si < song.fife.strains.length; si++) if (song.fife.strains[si].label === String(opts.startStrain).toUpperCase()) S = song.fife.strains[si].pos;
      }
      song.S = S; song.pickup = pickup;
      if (lines && song.fife) song.drum = drumTimeline(song, lines);
      else if (lines) {   // drums only: the lines one after another, looping
        var cat = { events: [], len: 0, hasBass: false, ok: true };
        song.lineLetters.forEach(function (L) { var pt = lines[L]; pt.events.forEach(function (e) { cat.events.push({ pos: cat.len + e.pos, dur: e.dur, strokes: e.strokes, bass: e.bass }); }); cat.len += pt.len; if (pt.hasBass) cat.hasBass = true; });
        song.drum = cat;
      }
      // downbeat grid in tune position Q: Q = pickup + n * bar ; in song position P = Q - S
      var Qd = downQ(song, S);
      song.firstDown = Qd - S;      // P of the first downbeat (>= 0)
      song.gridP0 = song.firstDown; // bars at gridP0 + n * bar
      // intro
      var P0 = 0;
      if (opts.intro === 'rolloff') {
        var ro = patternPart('rolloff', mi.str) || parseDrum((mi.compound ? CADENCES.rolloff68 : CADENCES.rolloff).drum, mi.str);
        song.intro = { events: ro.events, startP: song.firstDown - ro.len };
        P0 = Math.min(0, song.intro.startP);
      }
      song.P0 = P0;
      song.anchorP = P0; song.anchorT = startT;
      // the corps
      var cfg = opts.intensity !== undefined ? intensityCfg(+opts.intensity, song) : { fifes: clamp(opts.fifes === undefined ? 2 : +opts.fifes, 0, 4), snares: clamp(opts.snares === undefined ? 1 : +opts.snares, 0, 3), tap: false, bass: opts.bass !== false };
      if (!song.fife) cfg.fifes = 0;
      song.changes.push({ P: -Infinity, cfg: cfg });
      // lane cursors
      song.fi = 0; song.fk = 0;                                  // fife: event index, loop number
      if (song.fife) { while (song.fi < song.fife.events.length && song.fife.events[song.fi].pos < S - 1e-9) song.fi++; }
      song.di = 0; song.dk = 0; song.ii = 0; song.nextBeatP = song.firstDown; song.beatN = 0;
      song.endP = song.fife ? (song.loop ? Infinity : song.fife.len - S) : (song.loop ? Infinity : song.firstDown + song.drum.len);
      song.hasEnded = false;
      // players: fixed per-player character (the ensemble roughness)
      var rp = mulberry(opts.seed ? opts.seed + 1 : 77);
      song.fifeChar = [0, 1, 2, 3].map(function (k) { return { cents: song.humanize * [1.5, -6, 5, -2.5][k] + song.humanize * (rp() - 0.5) * 3, lag: song.humanize * [0, 0.007, -0.005, 0.011][k], pan: [0, -0.32, 0.3, -0.12][k], lvl: [1, 0.9, 0.85, 0.8][k], drift: 0 }; });
      song.maxFifes = clamp(opts.maxFifes || 3, 1, 4); song.maxSnares = clamp(opts.maxSnares || 2, 1, 3);
      song.drumChar = [0, 1, 2].map(function (k) { return { lag: song.humanize * [0, 0.004, -0.003][k], pan: [0.12, -0.2, 0.25][k], rate: [1, 0.965, 1.03][k], lvl: [1, 0.9, 0.85][k], hand: 0 }; });
      return song;
    }
    function downQ(song, Q) { var bar = song.mi.bar, p = song.pickup; return p + Math.ceil((Q - p) / bar - 1e-9) * bar; }
    // the drum lines laid out under one pass of the melody, in tune position Q (loops with the melody)
    function drumTimeline(song, lines) {
      var F = song.fife, occs = F.occs, ev = [], letters = song.lineLetters;
      for (var i = 0; i < occs.length; i++) {
        var q0 = downQ(song, occs[i].pos), q1 = i + 1 < occs.length ? downQ(song, occs[i + 1].pos) : F.len + song.pickup, q = q0;
        var li = Math.max(0, letters.indexOf(occs[i].label)), guard = 0;
        while (q < q1 - 1e-9 && guard++ < 16) {
          var part = lines[letters[li % letters.length]];
          for (var j = 0; j < part.events.length; j++) { var e = part.events[j]; if (q + e.pos < q1 - 1e-9) ev.push({ pos: q + e.pos, dur: e.dur, strokes: e.strokes, bass: e.bass }); }
          q += part.len || q1; li++;
        }
      }
      return { events: ev, len: F.len, hasBass: ev.some(function (e) { return e.bass; }), aligned: true };
    }
    function intensityCfg(x, song) {
      x = clamp(x, 0, 1);
      if (x >= 0.97 && song && (song.maxFifes > 3 || song.maxSnares > 2)) return { fifes: song.maxFifes, snares: song.maxSnares, tap: false, bass: true };
      if (x < 0.2) return { fifes: 1, snares: 1, tap: true, bass: false };
      if (x < 0.4) return { fifes: 1, snares: 1, tap: false, bass: false };
      if (x < 0.6) return { fifes: 2, snares: 1, tap: false, bass: true };
      if (x < 0.85) return { fifes: 2, snares: 2, tap: false, bass: true };
      return { fifes: 3, snares: 2, tap: false, bass: true };
    }
    function cfgAt(song, P) { var c = song.changes[0].cfg; for (var i = 0; i < song.changes.length; i++) if (song.changes[i].P <= P + 1e-9) c = song.changes[i].cfg; return c; }
    function timeOf(song, P) { return song.anchorT + (P - song.anchorP) * song.spw; }
    function posOf(song, t) { return song.anchorP + (t - song.anchorT) / song.spw; }
    function barIndexAt(song, P) { return Math.floor((P - song.gridP0) / song.mi.bar + 1e-6); }
    function isPhraseStart(song, P) { var b = (P - song.gridP0) / song.mi.bar; return Math.abs(b - Math.round(b)) < 1e-6 && Math.round(b) % PHRASE_BARS === 0; }
    function nextPhraseP(song, P) { var ph = song.mi.bar * PHRASE_BARS; return song.gridP0 + Math.ceil((P - song.gridP0) / ph - 1e-9) * ph; }
    function accentAt(song, P) { // strong beats a little louder
      var inBar = (((P - song.gridP0) % song.mi.bar) + song.mi.bar) % song.mi.bar;
      if (inBar < 1e-6 || song.mi.bar - inBar < 1e-6) return isPhraseStart(song, P) ? 1.18 : 1.1;
      var b = inBar / song.mi.beat; return Math.abs(b - Math.round(b)) < 1e-6 ? 1.04 : 0.97;
    }

    // ---------------- fife voices ----------------
    function fifeVoice(song, k) {
      if (song.voices[k]) return song.voices[k];
      var T = TIMBRES[song.timbre], ch = song.fifeChar[k], t0 = ac.currentTime;
      var v = { osc: ac.createOscillator(), env: ac.createGain(), sh: ac.createWaveShaper(), hp: ac.createBiquadFilter(), lvl: ac.createGain(),
                ns: ac.createBufferSource(), nbp: ac.createBiquadFilter(), ng: ac.createGain(), pan: ac.createStereoPanner ? ac.createStereoPanner() : ac.createGain(),
                sounding: false, lastEnd: -1, T: T, ch: ch };
      v.osc.type = 'sine'; v.osc.frequency.value = 1000; v.env.gain.value = 0; v.sh.curve = curve(song.timbre);
      v.hp.type = 'highpass'; v.hp.frequency.value = 420; v.hp.Q.value = 0.7; v.lvl.gain.value = 1;
      v.ns.buffer = breathBuf; v.ns.loop = true; v.nbp.type = 'bandpass'; v.nbp.frequency.value = 1500; v.nbp.Q.value = T.nQ; v.ng.gain.value = 0;
      if (v.pan.pan) v.pan.pan.value = ch.pan;
      v.osc.connect(v.env); v.env.connect(v.sh); v.sh.connect(v.hp); v.hp.connect(v.lvl); v.lvl.connect(v.pan);
      v.ns.connect(v.nbp); v.nbp.connect(v.ng); v.ng.connect(v.pan); v.pan.connect(song.fifeBus);
      v.osc.start(t0); v.ns.start(t0, song.rng() * 1.5);
      nodeMade(9); song.voices[k] = v; return v;
    }
    // one note for one player. t: onset, dur: seconds to the next note's onset, tongued: re-articulated,
    // relEnd: if set, the note stops (rest / breath / end) at that time.
    function fifeNote(song, v, k, midi, t, dur, tongued, relEnd, acc) {
      var T = v.T, ch = v.ch, h = song.humanize;
      ch.drift = clamp(ch.drift + h * (song.rng() - 0.5) * 1.2, -3, 3);
      var cents = ch.cents + ch.drift, f = hz(midi + song.shift) * Math.pow(2, cents / 1200);
      // register: the fife's low octave is weak and its top is loud and pure; ~ +3 dB per octave
      var m = midi + song.shift, reg = Math.pow(10, clamp((m - 86) * 0.25, -4, 4) / 20);
      var drive = T.drive * clamp(1.05 - (m - 81) * 0.014, 0.55, 1.05) * (0.94 + 0.06 * acc);       // purer as it rises
      var crowd = Math.pow(Math.max(1, song.nowFifes || 1), -0.4);   // 3 fifes ~ +2.8 dB over one, not +4.8
      var lvlV = crowd * reg * ch.lvl * acc * (1 + h * (song.rng() - 0.5) * 0.08) / drive;
      var nl = crowd * reg * ch.lvl * acc;
      var g = v.env.gain, fr = v.osc.frequency, ng = v.ng.gain;
      if (tongued) {
        if (v.sounding) {            // tongue stops the air just before the note
          var gap = dur < 0.17 ? 0.016 : 0.022, dip = dur < 0.17 ? 0.28 : 0.06;   // quick notes: soft "du" tonguing
          g.setTargetAtTime(drive * dip, t - gap, gap * 0.3);
          ng.setTargetAtTime(nl * T.breath * 0.4, t - gap, gap * 0.3);
        }
        fr.setValueAtTime(f * Math.pow(2, -T.scoop * (0.7 + 0.6 * h * song.rng()) / 1200), t);   // scoop up into pitch
        fr.setTargetAtTime(f, t + 0.002, 0.014);
        g.setTargetAtTime(drive * 1.12, t, 0.0035);                 // attack with a little overshoot
        g.setTargetAtTime(drive, t + 0.025, 0.04);
        v.lvl.gain.setTargetAtTime(lvlV, t, 0.003);
        v.nbp.frequency.setValueAtTime(f * T.nRatio, t);
        ng.setTargetAtTime(nl * T.chiff * (0.85 + 0.3 * h * song.rng()), t, 0.0015);    // the chiff
        ng.setTargetAtTime(nl * T.breath, t + 0.016, 0.014);
      } else {                                                   // slurred: glide, no re-attack
        fr.setTargetAtTime(f, t, 0.004);
        g.setTargetAtTime(drive, t, 0.012);
        v.lvl.gain.setTargetAtTime(lvlV, t, 0.01);
        v.nbp.frequency.setTargetAtTime(f * T.nRatio, t, 0.004);
        ng.setTargetAtTime(nl * T.breath * 1.3, t, 0.003); ng.setTargetAtTime(nl * T.breath, t + 0.02, 0.02);
      }
      v.sounding = true; v.lastEnd = t + dur;
      if (relEnd) { g.setTargetAtTime(0, relEnd - 0.006, 0.009); ng.setTargetAtTime(0, relEnd - 0.006, 0.006); v.sounding = false; v.lastEnd = -1; }
      stats.notes++;
      if (log) log.push({ type: 'fife', player: k, t: t, midi: midi + song.shift, f: f, dur: relEnd ? relEnd - t : dur, tongued: tongued });
    }
    function scheduleFife(song, PT) {
      var F = song.fife; if (!F) return;
      var ev = F.events, n = ev.length;
      for (var guard = 0; guard < 4000; guard++) {
        if (song.fi >= n) { if (!song.loop) return; song.fi = 0; song.fk++; }
        var e = ev[song.fi], P = e.pos - song.S + song.fk * F.len;
        if (P >= PT || P >= song.stopP - 1e-9 || P >= song.endP - 1e-9) return;
        song.fi++;
        if (e.t !== 'note') continue;
        // what follows: slur / rest / phrase end decide how this note ends
        var nx = song.fi < n ? ev[song.fi] : (song.loop ? ev[0] : null);
        var endP = P + e.dur, phraseEnd = isPhraseStart(song, endP) && e.dur >= song.mi.beat * 0.66;
        var nextIsNote = nx && nx.t === 'note';
        var cfg = cfgAt(song, P), t = timeOf(song, P), dur = e.dur * song.spw, acc = accentAt(song, P);
        song.nowFifes = cfg.fifes;
        var stopping = endP >= song.stopP - 1e-9 || endP >= song.endP - 1e-9;
        for (var k = 0; k < cfg.fifes; k++) {
          var v = fifeVoice(song, k), ch = v.ch;
          var jit = song.humanize * clamp(gauss(song.rng) * 0.003, -0.008, 0.008), tt = Math.max(ac.currentTime, t + ch.lag + jit);
          var rel = null;
          if (!nextIsNote || stopping) rel = t + dur - (nx && nx.t === 'rest' ? Math.min(0.03, dur * 0.2) : 0.02);
          else if (phraseEnd && cfgAt(song, endP).fifes > 0) rel = t + dur - Math.min(dur * 0.4, 0.06 + song.humanize * song.rng() * 0.07);  // breathe
          var tongued = !e.slur || !v.sounding;
          var main = tt, mdur = dur;
          if (e.graces && e.graces.length) {            // graces on the beat, stealing from the main note
            var gl = Math.min(GRACE, dur * 0.4 / e.graces.length);
            for (var gi = 0; gi < e.graces.length; gi++) { fifeNote(song, v, k, e.graces[gi], tt + gi * gl, gl, gi === 0 ? tongued : false, null, acc * 0.9); }
            main = tt + e.graces.length * gl; mdur = dur - e.graces.length * gl; tongued = false;
          }
          fifeNote(song, v, k, e.midi, main, mdur, tongued, rel, acc);
        }
      }
    }

    // ---------------- drums ----------------
    function strokeOut(song, k) {
      if (song.drummers[k]) return song.drummers[k];
      var p = ac.createStereoPanner ? ac.createStereoPanner() : ac.createGain();
      if (p.pan) p.pan.value = song.drumChar[k].pan;
      p.connect(song.drumBus); nodeMade(1); song.drummers[k] = p; return p;
    }
    function playBuf(song, buf, t, gain, rate, out, maxLen) {
      if (stats.live > 40 && gain < 0.3) return;                     // safety cap: drop the softest strokes
      var s = ac.createBufferSource(), g = ac.createGain();
      s.buffer = buf; s.playbackRate.value = rate; g.gain.value = gain;
      s.connect(g); g.connect(out);
      var t0 = Math.max(t, ac.currentTime);
      s.start(t0);
      if (maxLen && maxLen < buf.duration) {     // short-lived roll strokes: fade out under the next stroke
        g.gain.setValueAtTime(gain, t0 + maxLen - 0.04); g.gain.linearRampToValueAtTime(0, t0 + maxLen); s.stop(t0 + maxLen + 0.005);
      } else s.stop(t0 + buf.duration);
      stats.live++; stats.strokes++; nodeMade(2); if (stats.live > stats.peak) stats.peak = stats.live;
      s.onended = function () { stats.live--; stats.nodes -= 2; try { g.disconnect(); } catch (e) {} };
      song.sources.push({ s: s, t: t0 });
      if (log) log.push({ type: 'src', t0: t0, t1: t0 + (maxLen && maxLen < buf.duration ? maxLen : buf.duration) });
      if (song.sources.length > 200) song.sources.splice(0, 100);
    }
    function snareStroke(song, k, t, layer, gain, hand, maxLen) {
      var dc = song.drumChar[k], B = bank(song.tuning), h = song.humanize;
      var rate = dc.rate * (1 + h * (song.rng() - 0.5) * 0.02);
      var g = gain * dc.lvl * (1 + h * (song.rng() - 0.5) * 0.12) * Math.pow(Math.max(1, cfgAt(song, posOf(song, t)).snares), -0.35);
      playBuf(song, B[layer][hand][(song.rng() * 2) | 0], t + dc.lag, g, rate, strokeOut(song, k), maxLen);
      if (log) log.push({ type: 'stroke', drummer: k, t: t + dc.lag, layer: layer, hand: hand, gain: g });
    }
    function bassHit(song, t, accent) {
      var out = song.bassOut || (song.bassOut = (function () { var gg = ac.createGain(); gg.gain.value = 1.05; gg.connect(song.drumBus); nodeMade(1); return gg; })());
      var h = song.humanize;
      playBuf(song, bassBank[(accent ? 2 : 0) + ((song.rng() * 2) | 0)], t + h * 0.002, (accent ? 1 : 0.72) * (1 + h * (song.rng() - 0.5) * 0.1), 1, out);
      if (log) log.push({ type: 'bass', t: t, acc: accent });
    }
    // the open roll's stroke spacing: a subdivision of the beat near 15 strokes a second, even per eighth
    function rollStep(song, target) {
      target = target || 15;
      var B = song.mi.beat * song.spw, cands = song.mi.compound ? [12, 6, 24] : [8, 4, 16, 6], best = cands[0], bd = 1e9;
      for (var i = 0; i < cands.length; i++) { var r = cands[i] / B, d = Math.abs(r - target) + (r > target + 7 ? 10 : 0); if (d < bd) { bd = d; best = cands[i]; } }
      return B / best;
    }
    function drumMoment(song, k, st, t, dur, acc) {
      var dc = song.drumChar[k], h = song.humanize, jit = h * clamp(gauss(song.rng) * 0.0025, -0.007, 0.007), tt = t + jit;
      var main = function (hand, a) { snareStroke(song, k, tt, a ? 2 : 1, (a ? 1 : 0.55) * acc, hand); };
      var hand = st.hand === 'L' ? 1 : st.hand === 'R' ? 0 : dc.hand;
      if (st.kind === 'tap') { main(hand, st.acc); dc.hand = 1 - hand; }
      else if (st.kind === 'flam') {          // grace stroke from the other hand, 30 ms ahead, low
        snareStroke(song, k, tt - 0.03 - h * song.rng() * 0.004, 0, 0.5, 1 - hand, 0.3); main(hand, st.acc); dc.hand = 1 - hand;
      } else if (st.kind === 'drag') {        // two bounced grace strokes from the other hand
        snareStroke(song, k, tt - 0.062, 0, 0.42, 1 - hand, 0.25); snareStroke(song, k, tt - 0.034, 0, 0.38, 1 - hand, 0.25); main(hand, st.acc); dc.hand = 1 - hand;
      } else if (st.kind === 'long') {        // open long roll: steady doubles near 20 a second, a slight swell
        var stp = rollStep(song, 20), nn = Math.max(2, Math.round(dur / stp)); if (nn % 2) nn--; stp = dur / nn;
        var hh = 0;
        for (var q = 0; q < nn; q++) {
          var lvq = (q % 2 ? 0.48 : 0.58) * (0.8 + 0.35 * Math.sin(Math.PI * (q + 0.5) / nn)) * (st.acc ? 1.2 : 1) * acc;
          snareStroke(song, k, tt + q * stp + h * (song.rng() - 0.5) * 0.002, 1, lvq, hh, 0.17);
          if (q % 2) hh = 1 - hh;
        }
        dc.hand = 0;
      } else if (st.kind === 'roll' || st.kind === 'swell') {
        var step = rollStep(song), n;
        if (st.count) { n = Math.max(2, st.count - 1); step = dur / n; }
        else { n = Math.max(2, Math.round(dur / step)); if (n % 2) n--; step = dur / n; }
        var hd = 0;
        if (st.kind === 'roll') {
          for (var i = 0; i < n; i++) {        // RRLL...: the bounce of each double a little softer; builds into the release
            var lv = (i % 2 ? 0.5 : 0.6) * (0.85 + 0.3 * i / n) * (st.acc ? 1.2 : 1) * acc;
            snareStroke(song, k, tt + i * step + h * (song.rng() - 0.5) * 0.002, 1, lv, hd, 0.17);
            if (i % 2) hd = 1 - hd;
          }
        } else {                                // long roll: slow-fast-slow, soft-loud-soft
          var tcur = 0, idx = 0, rMin = 1 / (step * 1.8), rMax = 1 / (step * 0.8);
          while (tcur < dur - 0.03 && idx < 400) {
            var u = tcur / dur, rate = rMin + (rMax - rMin) * Math.sin(Math.PI * u), sw = 0.3 + 0.7 * Math.sin(Math.PI * u);
            snareStroke(song, k, tt + tcur, sw > 0.75 ? 2 : 1, (idx % 2 ? 0.55 : 0.65) * sw * acc, hd, 0.2);
            if (idx % 2) hd = 1 - hd; idx++; tcur += 1 / rate;
          }
        }
        dc.hand = 0;
      }
    }
    function scheduleDrumList(song, events, baseP, PT, curName, kName, loopLen, endP, isIntro) {
      var n = events.length; if (!n) return;
      for (var guard = 0; guard < 4000; guard++) {
        if (song[curName] >= n) { if (!loopLen) return; song[curName] = 0; song[kName]++; }
        var e = events[song[curName]], P = baseP + e.pos + (loopLen ? song[kName] * loopLen : 0);
        if (P >= PT || P >= song.stopP - 1e-9 || P >= endP - 1e-9) return;
        song[curName]++;
        var cfg = cfgAt(song, P), t = timeOf(song, P), acc = accentAt(song, P);
        var nSn = isIntro ? Math.max(1, cfg.snares) : cfg.snares;
        if (!cfg.tap || isIntro) for (var k = 0; k < nSn; k++) for (var si = 0; si < e.strokes.length; si++) drumMoment(song, k, e.strokes[si], t, e.dur * song.spw, acc);
        if (e.bass && (cfg.bass || isIntro)) bassHit(song, t, e.bass === 2);
      }
    }
    function scheduleAligned(song, PT) {
      var ev = song.drum.events, n = ev.length, L = song.fife.len, S = song.S; if (!n) return;
      if (song.ai === undefined) { song.ai = 0; song.ak = 0; while (song.ai < n && ev[song.ai].pos < S - 1e-9) song.ai++; }
      for (var guard = 0; guard < 4000; guard++) {
        if (song.ai >= n) { if (!song.loop) return; song.ai = 0; song.ak++; }
        var e = ev[song.ai], P = e.pos - S + song.ak * L;
        if (P >= PT || P >= song.stopP - 1e-9 || P >= song.endP - 1e-9) return;
        song.ai++;
        var cfg = cfgAt(song, P), t = timeOf(song, P), acc = accentAt(song, P);
        if (!cfg.tap) for (var k = 0; k < cfg.snares; k++) for (var si = 0; si < e.strokes.length; si++) drumMoment(song, k, e.strokes[si], t, e.dur * song.spw, acc);
        if (e.bass && cfg.bass) bassHit(song, t, e.bass === 2);
      }
    }
    function scheduleBeats(song, PT) {
      var mi = song.mi;
      for (var guard = 0; guard < 400; guard++) {
        var P = song.nextBeatP;
        if (P >= PT || P >= song.stopP - 1e-9 || P > song.endP + 1e-9) return;
        var t = timeOf(song, P), beat = song.beatN % mi.beats, bar = Math.floor(song.beatN / mi.beats), cfg = cfgAt(song, P);
        if (P < song.endP - 1e-9) {
          if (cfg.tap && cfg.snares) snareStroke(song, 0, t + song.humanize * gauss(song.rng) * 0.002, beat === 0 ? 2 : 1, beat === 0 ? 0.55 : 0.32, beat % 2);
          if (cfg.bass && !song.drum.hasBass) {
            var strong = beat === 0 || (mi.beats === 4 && beat === 2);
            bassHit(song, t, strong);
          }
          cbq.push({ time: t, type: 'beat', bar: bar, beat: beat, song: song });
          if (beat === 0) {
            cbq.push({ time: t, type: 'bar', bar: bar, song: song });
            if (song.fife) {   // a strain (or its repeat) starts on this downbeat?
              var FL = song.fife.len, Q = ((P + song.S) % FL + FL) % FL;
              for (var si = 0; si < song.fife.occs.length; si++) {
                var sd = downQ(song, song.fife.occs[si].pos);
                if (Math.abs(((sd % FL) + FL) % FL - Q) < 1e-6) { cbq.push({ time: t, type: 'strain', strain: song.fife.occs[si].label, bar: bar, song: song }); break; }
              }
            }
          }
        }
        song.nextBeatP += mi.beat; song.beatN++;
      }
    }
    function scheduleSong(song, T) {
      if (song.ended) return;
      // a pending tempo change takes effect at the first bar line not yet scheduled
      if (song.pendingTempo) {
        if (song.tempoP === undefined) song.tempoP = song.gridP0 + Math.ceil((Math.max(song.doneP, song.P0) - song.gridP0) / song.mi.bar - 1e-9) * song.mi.bar;
        var bP = song.tempoP;
        if (posOf(song, T) >= bP) {          // finish everything before the bar line at the old tempo
          scheduleLanes(song, bP); song.doneP = Math.max(song.doneP, bP);
          song.anchorT = timeOf(song, bP); song.anchorP = bP; song.bpm = song.pendingTempo; song.spw = 60 / song.bpm / song.mi.beat;
          song.pendingTempo = 0; song.tempoP = undefined;
        }
      }
      // underrun (timers throttled, tab hidden): do not dump a burst of late notes; slide the song forward
      var nowT = now();
      if (song.doneP > -Infinity && timeOf(song, song.doneP) < nowT) song.anchorT += nowT + 0.05 - timeOf(song, song.doneP);
      var PT = posOf(song, T);
      if (song.pendingJump && song.fife) {
        var J = jumpPoint(song);
        if (J && J.P < PT) {
          scheduleLanes(song, J.P);
          song.S += J.Qt - J.Qb;
          var FE = song.fife.events; song.fi = 0; while (song.fi < FE.length && FE[song.fi].pos < J.Qt - 1e-9) song.fi++;
          if (song.drum.aligned) { var DE = song.drum.events; song.ai = 0; while (song.ai < DE.length && DE[song.ai].pos < J.Qt - 1e-9) song.ai++; }
          song.fk = song.ak = J.k; song.pendingJump = false;
          if (!song.loop) song.endP = song.fife.len - song.S + J.k * song.fife.len;
        }
      }
      scheduleLanes(song, PT);
      song.doneP = Math.max(song.doneP, PT);
      endCheck(song, PT);
    }
    // the next strain boundary (in song position) and the start of the next DIFFERENT strain to go to
    function jumpPoint(song) {
      var F = song.fife, L = F.len, occs = F.occs, from = Math.max(song.doneP, song.P0);
      for (var k = Math.max(0, song.fk - 1); k < song.fk + 3; k++) for (var i = 0; i < occs.length; i++) {
        var P = occs[i].pos - song.S + k * L;
        if (P <= from + 1e-9 || P <= 1e-9) continue;   // (not the tune's own start: called during the roll-off, the jump was used up there)
        var curL = occs[(i - 1 + occs.length) % occs.length].label, j = i, tries = 0;
        while (occs[j % occs.length].label === curL && tries++ < occs.length) j++;
        var tgt = occs[j % occs.length];
        return { P: P, Qb: occs[i].pos, Qt: tgt.pos, k: k, label: tgt.label };
      }
      return null;
    }
    function scheduleLanes(song, PT) {
      if (song.intro) scheduleDrumList(song, song.intro.events, song.intro.startP, PT, 'ii', 'ik', 0, song.firstDown, true);
      scheduleFife(song, PT);
      if (song.drum.aligned) scheduleAligned(song, PT);
      else scheduleDrumList(song, song.drum.events, song.firstDown, PT, 'di', 'dk', song.drum.len, song.endP, false);
      scheduleBeats(song, PT);
    }
    function endCheck(song, PT) {
      // the end (non-looping tune or cadence, or a stop at a bar line)
      var endAt = Math.min(song.endP, song.stopP);
      if (endAt < Infinity && PT >= endAt && !song.hasEnded) {
        song.hasEnded = true;
        var te = timeOf(song, endAt), ending = song.stopP < song.endP ? song.stopEnding : (song.opts.ending || (song.fife ? 'cutoff' : 'none'));
        if (ending === 'cutoff') {
          var cfg = cfgAt(song, endAt);
          for (var k = 0; k < Math.max(1, cfg.snares); k++) snareStroke(song, k, te, 2, 1.05, 0);
          bassHit(song, te, true);
        }
        finishSong(song, te + (ending === 'cutoff' ? 0.05 : 0), song.stopFade || 0.08);
        cbq.push({ time: te, type: 'end', song: song });
      }
    }
    function finishSong(song, t, fade) {
      song.ended = true;
      song.voices.forEach(function (v) { try { v.env.gain.cancelScheduledValues(t); v.env.gain.setTargetAtTime(0, t, 0.012); v.ng.gain.cancelScheduledValues(t); v.ng.gain.setTargetAtTime(0, t, 0.01); } catch (e) {} });
      song.sources.forEach(function (o) { if (o.t >= t + 0.06) { try { o.s.stop(t); } catch (e) {} } });
      var g = song.gain.gain, tf = t + 0.5;
      if (fade > 0.01) { g.setValueAtTime(1, t); g.linearRampToValueAtTime(0.0001, t + fade); tf = t + fade + 0.6; }
      var stopAt = tf + 0.1;
      song.voices.forEach(function (v) { try { v.osc.stop(stopAt); v.ns.stop(stopAt); } catch (e) {} });
      song.cleanupT = stopAt + 0.2;
      cbq = cbq.filter(function (c) { return c.song !== song || c.time <= t + 1e-6 || c.type === 'end'; });
    }
    function cleanup() {
      var now = ac.currentTime;
      songs = songs.filter(function (s) {
        if (s.ended && s.cleanupT && now > s.cleanupT) {
          try { s.gain.disconnect(); } catch (e) {} stats.nodes -= s.voices.length * 9; return false;
        }
        return true;
      });
    }
    function tick() {
      var now = ac.currentTime, T = now + HORIZON;
      for (var i = 0; i < songs.length; i++) scheduleSong(songs[i], T);
      // callbacks (in time order)
      if (cbq.length) {
        cbq.sort(function (a, b) { return a.time - b.time; });
        while (cbq.length && cbq[0].time <= now + 0.005) {
          var c = cbq.shift(), L = listeners[c.type] || [];
          var ev = { type: c.type, time: c.time, bar: c.bar, beat: c.beat, strain: c.strain, id: c.song ? c.song.id : null };
          for (var j = 0; j < L.length; j++) { try { L[j](ev); } catch (err) { warn(err && err.message); } }
          if (c.type === 'end' && c.song === cur) cur = null;
        }
      }
      cleanup();
      if (!songs.length && !cbq.length && timer && !E.offline) { clearInterval(timer); timer = null; }
    }
    function ensureTimer() { if (!timer && !E.offline) timer = setInterval(tick, TIMER_MS); }

    // ---------------- public ----------------
    function start(def, opts) {
      opts = opts || {};
      ensureAssets();
      if (opts.tuning && TUNINGS[opts.tuning]) bank(opts.tuning);
      var tn = now(), startT = tn + 0.06;
      if (opts._far) {
        if (farSong && !farSong.ended) stopSong(farSong, tn + 0.02, 'none', 0.5);
        var fs = makeSong(def, opts, startT); fs.far = true; songs.push(fs); farSong = fs;
        if (E.offline) scheduleSong(fs, opts._renderTo || 10); else { ensureTimer(); tick(); }
        return fs;
      }
      if (cur && !cur.ended) {
        if (opts.at === 'now') { stopSong(cur, tn + 0.02, 'none', 0.08); }
        else {   // change at the old song's next bar line that is not scheduled yet
          var bP = cur.gridP0 + Math.ceil((Math.max(cur.doneP, posOf(cur, tn + 0.02)) - cur.gridP0) / cur.mi.bar - 1e-9) * cur.mi.bar;
          startT = Math.max(startT, timeOf(cur, bP));
          stopSong(cur, startT, 'none', 0.06, bP);
        }
      }
      var song = makeSong(def, opts, startT);
      songs.push(song); cur = song;
      if (E.offline) scheduleSong(song, opts._renderTo || 10); else { ensureTimer(); tick(); }
      if (opts.intensity !== undefined) song.intensity = +opts.intensity;
      return song;
    }
    function stopSong(song, t, ending, fade, atP) {
      var P = atP !== undefined ? atP : posOf(song, t);
      if (P < song.doneP - 1e-9) {   // already scheduled past here: cancel what is beyond
        song.stopP = P; song.stopEnding = ending; song.stopFade = fade;
        song.hasEnded = false; song.endP = Math.min(song.endP, P);
        // force the end handling now
        song.doneP = Math.max(song.doneP, P);
        scheduleSongEndNow(song);
      } else { song.stopP = P; song.stopEnding = ending; song.stopFade = fade; }
    }
    function scheduleSongEndNow(song) {
      if (song.hasEnded) return;
      song.hasEnded = true;
      var te = timeOf(song, song.stopP);
      if (song.stopEnding === 'cutoff') { var cfg = cfgAt(song, song.stopP); for (var k = 0; k < Math.max(1, cfg.snares); k++) snareStroke(song, k, te, 2, 1.05, 0); bassHit(song, te, true); }
      finishSong(song, te, song.stopFade || 0.08);
      cbq.push({ time: te, type: 'end', song: song });
    }

    E.play = function (id, opts) {
      var def = tuneById(id);
      if (!def) { warn('no tune "' + id + '"'); return false; }
      opts = Object.assign({}, opts || {}); opts._id = id;
      start(def, opts); return true;
    };
    E.cadence = function (kind, opts) {
      opts = Object.assign({}, opts || {});
      if (opts.snares === undefined && opts.intensity === undefined) opts.snares = 2;
      opts._id = kind;
      var PD = patternDef(kind), compound = opts.meter && meterInfo(opts.meter).compound;
      if (PD && !(compound && (kind === 'rolloff') && !meterInfo(PD.meter).compound)) {   // the historian's pattern
        var BPM = { '2/4': 120, '6/8': 104, '4/4': 110 };
        if (opts.loop === undefined) opts.loop = /^street/.test(kind) || /^Loop/.test(PD.note || '');
        start({ title: kind, meter: PD.meter, bpm: PD.bpm || BPM[meterInfo(PD.meter).str] || 112, drum: { snareA: PD.snare || '.8', bassA: PD.bass || '.8' }, _pattern: true }, opts); return true;
      }
      var key = kind;
      if ((kind === 'rolloff' || kind === 'flourish') && compound) key = kind + '68';
      var C = CADENCES[key]; if (!C) { warn('no cadence "' + kind + '"'); return false; }
      if (opts.loop === undefined) opts.loop = C.loop;
      start({ title: kind, meter: C.meter, bpm: C.bpm, drum: C.drum }, opts); return true;
    };
    E.stop = function (opts) {
      opts = opts || {}; if (!cur || cur.ended) return;
      var atBar = opts.atBarEnd !== false, tn = now(), fade = opts.fade === undefined ? 0.25 : +opts.fade;
      var ending = opts.ending || (atBar ? 'cutoff' : 'none');
      if (atBar) {
        var bP = cur.gridP0 + Math.ceil((posOf(cur, tn + 0.03) - cur.gridP0) / cur.mi.bar - 1e-9) * cur.mi.bar;
        if (bP < cur.P0) bP = cur.gridP0;
        stopSong(cur, timeOf(cur, bP), ending, fade, bP);
      } else stopSong(cur, tn + 0.02, ending, fade);
    };
    E.setIntensity = function (x) {
      if (!cur || cur.ended) return;
      var P = nextPhraseP(cur, Math.max(cur.doneP, posOf(cur, now())));
      cur.changes.push({ P: P, cfg: intensityCfg(+x, cur) });
      cur.intensity = +x;
    };
    // go to the next different strain (A -> B) at the next strain boundary (where the repeat would start)
    E.nextStrain = function () { if (cur && !cur.ended && cur.fife && cur.fife.strains.length > 1) { cur.pendingJump = true; return true; } return false; };
    // a drum accent on demand, quantised: kind 'gate' (5-stroke ruff into a flam, landing on the next beat),
    // 'flam' (on the next eighth), 'ruff' (a drag on the next beat). Plays over the march. Returns its time.
    E.accent = function (kind, opts) {
      opts = opts || {}; kind = kind || 'gate'; ensureAssets();
      var song = cur && !cur.ended ? cur : null, tn = now(), bpm = song ? song.bpm : 120;
      if (!song) {   // nothing playing: a throwaway song only to own the strokes
        song = makeSong({ meter: '2/4', bpm: bpm, drum: 'z8' }, { loop: false, snares: 1, bass: false }, tn + 0.03);
        song.ended = true; song.cleanupT = tn + 2; songs.push(song);
      }
      var beat = song.mi.beat * song.spw, eighth = song.spw / 8, P = posOf(song, tn + (kind === 'gate' ? eighth : 0) + 0.04);
      var q = kind === 'flam' ? song.mi.beat / (song.mi.compound ? 3 : 2) : song.mi.beat;
      var Pq = song.gridP0 + Math.ceil((P - song.gridP0) / q - 1e-9) * q, tq = timeOf(song, Pq), a = opts.level || 1;
      if (kind === 'gate') {
        drumMoment(song, 0, { kind: 'roll', count: 5 }, tq - eighth, eighth, a);
        drumMoment(song, 0, { kind: 'flam', acc: true, hand: 'R' }, tq, eighth, a * 1.1);
        bassHit(song, tq, true);
      } else if (kind === 'ruff') drumMoment(song, 0, { kind: 'drag', acc: true, hand: 'R' }, tq, eighth, a * 1.1);
      else drumMoment(song, 0, { kind: 'flam', acc: true, hand: 'R' }, tq, eighth, a);
      void beat; return tq;
    };
    // a faint second corps far off (the enemy's drums): E.distant('street68') or a tune id; stopDistant()
    E.distant = function (id, opts) {
      opts = Object.assign({ snares: 2, fifes: 0, bass: true }, opts || {}); opts._far = true; opts._id = id;
      var def = tuneById(id);
      if (def) { start(def, opts); return true; }
      var PD = patternDef(id), C = CADENCES[id];
      if (PD) { start({ title: id, meter: PD.meter, bpm: opts.tempo || 104, drum: { snareA: PD.snare || '.8', bassA: PD.bass || '.8' } }, Object.assign({ loop: true }, opts)); return true; }
      if (C) { start({ title: id, meter: C.meter, bpm: C.bpm, drum: C.drum }, Object.assign({ loop: true }, opts)); return true; }
      warn('no tune or cadence "' + id + '"'); return false;
    };
    E.stopDistant = function (opts) { if (farSong && !farSong.ended) stopSong(farSong, now() + 0.02, 'none', (opts && opts.fade) || 1.5); };
    E.setTempo = function (bpm) { if (cur && !cur.ended && bpm > 20) { cur.pendingTempo = +bpm; cur.tempoP = undefined; } };
    E.duck = function (amount, seconds) {
      var tn = now(), g = duckG.gain, lvl = clamp(1 - (+amount || 0), 0, 1);
      g.cancelScheduledValues(tn); if (!E.offline) g.setValueAtTime(g.value, tn);
      g.setTargetAtTime(lvl, tn, 0.03);                       // ~80 ms to 93 %
      if (seconds > 0 && lvl < 1) g.setTargetAtTime(1, tn + seconds, 0.2);
    };
    E.setVolume = function (v) { volume = clamp(+v, 0, 1.5); if (!muted) volG.gain.setTargetAtTime(volume, ac.currentTime, 0.03); };
    E.mute = function (m) { muted = m === undefined ? !muted : !!m; volG.gain.setTargetAtTime(muted ? 0 : volume, ac.currentTime, 0.02); return muted; };
    E.slap = function (on) { slapG.gain.setTargetAtTime(on ? 0.13 : 0, ac.currentTime, 0.02); };
    E.on = function (type, fn) { (listeners[type] = listeners[type] || []).push(fn); };
    E.off = function (type, fn) { var L = listeners[type] || []; var i = L.indexOf(fn); if (i >= 0) L.splice(i, 1); };
    E.tick = tick;
    E.isPlaying = function () { return !!(cur && !cur.ended); };
    E.position = function () {
      if (!cur || cur.ended) return { playing: false };
      var P = posOf(cur, now()), mi = cur.mi, b = (P - cur.gridP0) / mi.beat, bi = Math.floor(b);
      return { playing: true, id: cur.id, bar: Math.floor(bi / mi.beats), beat: ((bi % mi.beats) + mi.beats) % mi.beats, beatsPerBar: mi.beats,
               bpm: cur.bpm, beatDur: mi.beat * cur.spw, nextBeatTime: timeOf(cur, cur.gridP0 + (bi + 1) * mi.beat), phase: b - bi };
    };
    E.stats = function () { return { liveSources: stats.live, peakSources: stats.peak, liveNodes: stats.nodes, peakNodes: stats.peakNodes, strokes: stats.strokes, notes: stats.notes, horizon: HORIZON, timerMs: TIMER_MS, songs: songs.length }; };
    E.enableLog = function () { log = []; return log; };
    E._songs = function () { return songs; };
    E.prepare = function (tuning) { ensureAssets(); if (tuning) bank(tuning); };
    E.scheduleAll = function (T) { for (var i = 0; i < songs.length; i++) scheduleSong(songs[i], T); };
    return E;
  }

  // ----------------------------------------------------------------------------------------------------
  // the default instance and the offline render helper
  // ----------------------------------------------------------------------------------------------------
  var inst = null;
  var api = {
    init: function (ac, dest) { if (inst && inst.ac === ac) return api; inst = create(ac, dest); return api; },
    create: create,
    parseAbc: parseAbc, parseDrum: parseDrum, keyAcc: keyAcc, meterInfo: meterInfo,
    DRUM_TOKENS: DRUM_TOKENS, CADENCES: CADENCES, BUILTIN_TUNES: BUILTIN_TUNES, TIMBRES: TIMBRES, TUNINGS: TUNINGS,
    tunes: function () {
      var out = [], seen = {}, src = [(typeof FP_TUNES !== 'undefined' && FP_TUNES) || {}, BUILTIN_TUNES];
      src.forEach(function (S) { Object.keys(S).forEach(function (id) { if (seen[id] || !S[id] || !S[id].fife) return; seen[id] = 1; out.push({ id: id, title: S[id].title || id, meter: S[id].meter, bpm: S[id].bpm, builtin: S === BUILTIN_TUNES }); }); });
      return out;
    },
    // render(id, { seconds, sampleRate, cadence: bool, stopAt: seconds, ...play opts }) -> Promise<{buffer, log, stats}>
    render: function (id, opts) {
      opts = Object.assign({}, opts || {});
      var secs = opts.seconds || 10, sr = opts.sampleRate || 44100, OAC = window.OfflineAudioContext || window.webkitOfflineAudioContext;
      var oc = new OAC(2, Math.floor(sr * secs), sr), dest = oc.destination;
      if (opts.chain) dest = opts.chain(oc);
      var e = create(oc, dest), log = opts.log ? e.enableLog() : null;
      // events (intensity changes, a stop) happen at virtual times: schedule up to each, act, carry on
      var acts = (opts.intensityAt || []).map(function (c) { return { t: c[0], f: function () { e.setIntensity(c[1]); } }; });
      if (opts.stopAt) acts.push({ t: opts.stopAt, f: function () { e.stop(opts.stopOpts || {}); } });
      (opts.actions || []).forEach(function (c) { acts.push({ t: c[0], f: function () { e[c[1]].apply(e, c.slice(2)); } }); });
      acts.sort(function (a, b) { return a.t - b.t; });
      // the virtual clock steps like the live timer (40 ms, 0.3 s horizon), so this is the live code path
      opts._renderTo = HORIZON;
      e.setNow(0);
      if (opts.cadence) e.cadence(id, opts); else e.play(id, opts);
      for (var tv = 0, ai = 0; tv < secs; tv += TIMER_MS / 1000) {
        e.setNow(tv);
        while (ai < acts.length && acts[ai].t <= tv) acts[ai++].f();
        e.scheduleAll(tv + HORIZON);
      }
      var t0 = performance.now();
      return oc.startRendering().then(function (buf) { return { buffer: buf, log: log, stats: e.stats(), ms: performance.now() - t0 }; });
    }
  };
  ['play', 'cadence', 'stop', 'nextStrain', 'accent', 'distant', 'stopDistant', 'setIntensity', 'setTempo', 'duck', 'setVolume', 'mute', 'slap', 'on', 'off', 'tick', 'isPlaying', 'position', 'stats', 'prepare'].forEach(function (k) {
    api[k] = function () { if (!inst) { if (k === 'isPlaying') return false; if (k === 'position') return { playing: false }; warn('call FP_MUSIC.init(audioContext, destination) first'); return; } return inst[k].apply(inst, arguments); };
  });
  return api;
})();
