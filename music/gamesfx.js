/* gamesfx.js -- a COPY of the game's battle sound synthesis (makeEngine, sndCannon, sndMusket, sndVolley, ...)
   taken from /home/claude/fp-symmetric/src/game.js (the block from `var MAX_EVENTS` to `playSound`), so the music
   can be judged against the real cannon and muskets through the game's own compressor and soft clip.
   Do not edit here; re-copy if the game's sounds change. */
var FP_GAMESFX = (function () {
  var MAX_EVENTS = 10;
  function makeEngine(ac) {
    var E = { ac: ac, ends: [] }, sr = ac.sampleRate, i;
    function buf(sec, fill) { var n = Math.floor(sr * sec), bb = ac.createBuffer(1, n, sr), d = bb.getChannelData(0); fill(d, n); return bb; }
    E.white = buf(2, function (d, n) { for (var k = 0; k < n; k++) d[k] = Math.random() * 2 - 1; });
    E.brown = buf(3, function (d, n) { var l = 0; for (var k = 0; k < n; k++) { l = (l + 0.02 * (Math.random() * 2 - 1)) / 1.02; d[k] = l * 3.5; } });
    // reverb impulse: a stereo noise burst with an exponential 1.8 s decay, made once
    var ir = ac.createBuffer(2, Math.floor(sr * 1.8), sr);
    for (var ch = 0; ch < 2; ch++) { var dd = ir.getChannelData(ch); for (i = 0; i < dd.length; i++) dd[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / dd.length, 3); }
    var comp = ac.createDynamicsCompressor();
    comp.threshold.value = -12; comp.knee.value = 4; comp.ratio.value = 10; comp.attack.value = 0.002; comp.release.value = 0.25;
    var clip = ac.createWaveShaper(), curve = new Float32Array(1024);
    for (i = 0; i < 1024; i++) { var x = i / 511.5 - 1; curve[i] = 0.89 * Math.tanh(1.2 * x) / Math.tanh(1.2); }
    clip.curve = curve;
    E.master = ac.createGain(); E.master.gain.value = 0.45;
    E.master.connect(comp); comp.connect(clip); clip.connect(ac.destination);
    E.verb = ac.createConvolver(); E.verb.buffer = ir;
    var vg = ac.createGain(); vg.gain.value = 0.35; E.verb.connect(vg); vg.connect(E.master);
    E.musket = ac.createGain(); E.musket.gain.value = 0.8; E.musket.connect(E.master);
    E.cannon = ac.createGain(); E.cannon.gain.value = 0.9; E.cannon.connect(E.master);
    E.ui = ac.createGain(); E.ui.gain.value = 0.32; E.ui.connect(E.master);
    E.sat = ac.createWaveShaper();
    var sc = new Float32Array(512); for (i = 0; i < 512; i++) { var y = i / 255.5 - 1; sc[i] = Math.tanh(2.2 * y) / Math.tanh(2.2); }
    E.sat.curve = sc;
    return E;
  }
  function busy(E, now, dur) {
    for (var i = E.ends.length - 1; i >= 0; i--) if (E.ends[i] < now) E.ends.splice(i, 1);
    if (E.ends.length >= MAX_EVENTS) return true;
    E.ends.push(now + dur);
    return false;
  }
  function rnd(a, b) { return a + Math.random() * (b - a); }
  // a noise source through a filter into dest, with gain env: peak at t0 + att, exponential decay over dec
  function nz(E, bufN, t0, ftype, freq, q, peak, att, dec, dest, offset) {
    var ac = E.ac, src = ac.createBufferSource(); src.buffer = bufN;
    var f = ac.createBiquadFilter(); f.type = ftype; f.frequency.value = freq; f.Q.value = q;
    var g = ac.createGain();
    g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(peak, t0 + att);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + att + dec);
    src.connect(f); f.connect(g); g.connect(dest);
    src.start(t0, offset !== undefined ? offset : Math.random() * 0.8); src.stop(t0 + att + dec + 0.05);
    return { f: f, g: g };
  }
  function osc(E, t0, type, f0, f1, glide, peak, dec, dest) {
    var ac = E.ac, o = ac.createOscillator(), g = ac.createGain(); o.type = type;
    o.frequency.setValueAtTime(f0, t0); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t0 + glide);
    g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(peak, t0 + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dec);
    o.connect(g); g.connect(dest); o.start(t0); o.stop(t0 + dec + 0.05);
    return g;
  }
  function panTo(E, dest, pan) {
    if (!E.ac.createStereoPanner || !pan) return dest;
    var p = E.ac.createStereoPanner(); p.pan.value = pan; p.connect(dest); return p;
  }
  // CANNON: crack (highpassed noise, 25 ms) + boom (noise, lowpass sweeping 900 -> 120 Hz, ~1.2 s) + thump
  // (sine 125 -> 42 Hz and a triangle an octave up, saturated) + rolling thunder (brown noise under 350 Hz with
  // a slow random wobble, ~2.2 s) with two duller echoes off the houses, and a reverb send. Each shot varies.
  function sndCannon(E, t, enemy, pan) {
    var v = rnd(0.92, 1.08), dk = rnd(0.85, 1.15), out = panTo(E, E.cannon, pan || 0);
    var lvl = enemy ? 0.8 : 1;
    nz(E, E.white, t, 'highpass', rnd(1600, 2000), 0.7, (enemy ? 0.35 : 0.8) * lvl, 0.002, 0.03, out);
    var body = nz(E, E.white, t, 'lowpass', (enemy ? 650 : 900) * v, 0.9, 1.0 * lvl, 0.004, 1.2 * dk, out);
    body.f.frequency.setValueAtTime((enemy ? 650 : 900) * v, t);
    body.f.frequency.exponentialRampToValueAtTime(140 * v, t + rnd(0.4, 0.6));
    // a broad 220 Hz body layer: the part of the boom a phone speaker can play
    var bb = nz(E, E.white, t, 'bandpass', 220 * v, 0.8, 0.9 * lvl, 0.004, 0.9 * dk, out);
    var tg = E.ac.createGain(); tg.gain.value = 1; tg.connect(E.sat); E.sat.connect(out);
    osc(E, t, 'sine', 125 * v, 42 * v, 0.25, 0.6 * lvl, 0.6 * dk, tg);
    osc(E, t, 'triangle', 250 * v, 84 * v, 0.25, 0.6 * lvl, 0.5 * dk, tg);
    var thp = E.ac.createBiquadFilter(); thp.type = 'highpass'; thp.frequency.value = 110; thp.connect(out);
    var tail = nz(E, E.brown, t, 'lowpass', 380, 0.7, (enemy ? 1.1 : 0.9) * lvl, 0.05, 2.2 * dk, thp);
    var lfo = E.ac.createOscillator(), lg = E.ac.createGain(); lfo.frequency.value = rnd(4, 9); lg.gain.value = 0.15 * lvl;
    lfo.connect(lg); lg.connect(tail.g.gain); lfo.start(t); lfo.stop(t + 2.4 * dk);
    for (var e = 0; e < 2; e++) {
      var dl = E.ac.createDelay(0.5); dl.delayTime.value = e ? rnd(0.22, 0.26) : rnd(0.12, 0.16);
      var lp = E.ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = e ? 200 : 260;
      var eg = E.ac.createGain(); eg.gain.value = e ? 0.2 : 0.35;
      tail.g.connect(dl); bb.g.connect(dl); dl.connect(lp); lp.connect(eg); eg.connect(out);
    }
    var send = E.ac.createGain(); send.gain.value = enemy ? 0.5 : 0.3; body.g.connect(send); send.connect(E.verb);
    // duck the muskets under the shot
    E.musket.gain.setTargetAtTime(0.4, t, 0.01); E.musket.gain.setTargetAtTime(0.8, t + 0.25, 0.15);
  }
  // MUSKET: a low bandpassed burst (250-450 Hz, ~0.18 s) + a short lock snap (3 kHz, 10 ms) + a body that drops
  // 180 -> 70 Hz in 75 ms + a quiet lowpassed tail (~0.35 s). p = pitch factor, g = level.
  function sndMusket(E, t, p, g, dest, dull) {
    nz(E, E.white, t, 'bandpass', 350 * p, 1, 0.9 * g, 0.002, rnd(0.14, 0.22), dest);
    nz(E, E.white, t, 'highpass', 3000, 0.7, (dull ? 0.08 : 0.16) * g, 0.001, 0.01, dest);
    osc(E, t, 'triangle', 180 * p, 70 * p, 0.075, 0.55 * g, 0.12, dest);
    nz(E, E.white, t + 0.01, 'lowpass', 500, 0.7, 0.14 * g, 0.03, rnd(0.25, 0.4), dest);
  }
  // VOLLEY: a ragged cluster of 5-9 muskets over 90-220 ms (more and longer for bigger ranks), then a shared low
  // rumble (120-350 Hz, ~0.7 s). Enemy fire sits slightly lower, duller and quieter; pan by lane.
  function sndVolley(E, t, n, enemy, lane, far) {
    var k = Math.max(5, Math.min(9, Math.round(4 + n / 4))), spread = Math.min(0.22, 0.09 + n * 0.006);
    var out = panTo(E, E.musket, lane === undefined ? 0 : (lane - 1) * 0.55);
    var lvl = (enemy ? 0.75 : 1) / Math.sqrt(k / 2.5);
    for (var i = 0; i < k; i++) sndMusket(E, t + Math.random() * spread, (enemy ? 0.9 : 1) * rnd(0.88, 1.12), lvl * rnd(0.6, 1), out, enemy);
    var r = nz(E, E.white, t + 0.03, 'bandpass', 210, 0.6, (far ? 0.55 : 0.4) * (enemy ? 0.8 : 1), 0.05, rnd(0.5, 0.8), out);
    var hp = E.ac.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 120;
    r.g.disconnect(); r.g.connect(hp); hp.connect(out);
  }
  // HOOVES: a low gallop (da-da-DUM x3): lowpassed noise hits each with a soft 90 -> 55 Hz thud
  function sndHooves(E, t) {
    var out = E.musket;
    for (var b = 0; b < 3; b++) for (var h = 0; h < 3; h++) {
      var tt = t + b * 0.22 + h * 0.06 + rnd(-0.008, 0.008), g = h === 2 ? 0.5 : 0.3;
      nz(E, E.white, tt, 'bandpass', 300, 0.8, g, 0.003, 0.07, out);
      osc(E, tt, 'triangle', 150, 80, 0.05, g * 0.7, 0.09, out);
    }
  }
  // ROUT: a short low drum roll (tom-like hits swelling and dying) when a lane breaks
  function sndRout(E, t) {
    for (var i = 0; i < 12; i++) {
      var tt = t + i * 0.04, g = 0.12 + 0.3 * Math.sin(Math.PI * (i + 1) / 13);
      osc(E, tt, 'sine', 140, 95, 0.06, g, 0.09, E.musket);
      nz(E, E.white, tt, 'bandpass', 700, 1.2, g * 0.35, 0.002, 0.05, E.musket);
    }
  }
  // UI and the march (on the quiet ui bus)
  var NOTE = { D5: 587.3, E5: 659.3, 'F#5': 740, G5: 784, A5: 880, B5: 987.8, 'C#6': 1108.7, D6: 1174.7 };
  var FIFE_CALL = [['A5', 1], ['B5', 1], ['A5', 1], ['F#5', 2], ['D6', 2], ['C#6', 1], ['A5', 3]];
  var FIFE_WIN = FIFE_CALL.concat([['B5', 1], ['C#6', 1], ['D6', 2], ['A5', 1], ['F#5', 1], ['D6', 4]]);
  function sndFife(E, t0, notes, unit) {
    var ac = E.ac, o = ac.createOscillator(), g = ac.createGain(), lfo = ac.createOscillator(), lg = ac.createGain(), tt = t0, gain = 0.3;
    o.type = 'sine'; lfo.frequency.value = 5.5; lg.gain.value = 4; lfo.connect(lg); lg.connect(o.frequency);
    g.gain.setValueAtTime(0.0001, t0);
    for (var i = 0; i < notes.length; i++) {
      var d = notes[i][1] * unit;
      o.frequency.setValueAtTime(NOTE[notes[i][0]], tt);
      g.gain.setValueAtTime(0.0001, tt); g.gain.exponentialRampToValueAtTime(gain, tt + 0.025);
      g.gain.setValueAtTime(gain * 0.8, tt + d * 0.7); g.gain.exponentialRampToValueAtTime(0.0001, tt + d * 0.97);
      tt += d;
    }
    o.connect(g); g.connect(E.ui); o.start(t0); lfo.start(t0); o.stop(tt + 0.05); lfo.stop(tt + 0.05);
    return tt - t0;
  }
  function snare(E, t, acc) { nz(E, E.white, t, 'bandpass', 1900, 0.9, 0.8 * acc, 0.002, 0.07, E.ui); osc(E, t, 'triangle', 190, 150, 0.04, 0.25 * acc, 0.06, E.ui); }
  var SND_DUR = { cannon: 2.6, cannonEnemy: 2.6, musket: 0.45, volley: 1.0, volleyBig: 1.0, volleyEnemy: 1.0, hooves: 0.8, rout: 0.6,
                  gate: 0.8, tick: 0.1, stamp: 0.25, rustle: 0.35, thud: 0.5, drum: 0.35, fife: 1.6, fifeWin: 3.2 };
  // plays one sound on engine E at time t (opts: { n, enemy, lane, far, pan })
  function playSound(E, kind, t, o) {
    o = o || {};
    if (busy(E, t, SND_DUR[kind] || 0.5)) return;
    if (kind === 'cannon' || kind === 'cannonEnemy') sndCannon(E, t, kind === 'cannonEnemy' || !!o.enemy, o.pan);
    else if (kind === 'musket') sndMusket(E, t, 1, 0.9, E.musket);
    else if (kind === 'volley') sndVolley(E, t, o.n || 10, !!o.enemy, o.lane, !!o.far);
    else if (kind === 'volleyBig') sndVolley(E, t, 60, false, 1, true);
    else if (kind === 'volleyEnemy') sndVolley(E, t, 20, true, 1, false);
    else if (kind === 'hooves') sndHooves(E, t);
    else if (kind === 'rout') sndRout(E, t);
    else if (kind === 'gate') { nz(E, E.white, t, 'bandpass', 950, 4, 1, 0.002, 0.04, E.ui, 0); nz(E, E.white, t + 0.07, 'bandpass', 950, 4, 0.6, 0.002, 0.035, E.ui, 0.1); osc(E, t + 0.05, 'sine', 1568, 1560, 0.6, 0.18, 0.7, E.ui); }
    else if (kind === 'tick') nz(E, E.white, t, 'bandpass', 1300, 4, 0.6, 0.002, 0.03, E.ui);
    else if (kind === 'stamp') { osc(E, t, 'sine', 120, 55, 0.12, 0.9, 0.16, E.ui); nz(E, E.white, t, 'lowpass', 1400, 0.7, 0.6, 0.002, 0.06, E.ui); }
    else if (kind === 'rustle') { var r = nz(E, E.white, t, 'bandpass', 3800, 0.8, 0.3, 0.03, 0.3, E.ui); r.g.gain.setValueAtTime(0.12, t + 0.12); r.g.gain.exponentialRampToValueAtTime(0.25, t + 0.17); r.g.gain.exponentialRampToValueAtTime(0.0001, t + 0.33); }
    else if (kind === 'thud') { osc(E, t, 'sine', 68, 38, 0.4, 0.9, 0.45, E.ui); osc(E, t, 'triangle', 136, 76, 0.3, 0.35, 0.3, E.ui); nz(E, E.white, t, 'lowpass', 300, 0.7, 0.5, 0.005, 0.3, E.ui); }
    else if (kind === 'drum') { snare(E, t, 1); snare(E, t + 0.11, 0.6); snare(E, t + 0.22, 0.9); }
    else if (kind === 'fife') sndFife(E, t + 0.05, FIFE_CALL, 0.13);
    else if (kind === 'fifeWin') sndFife(E, t + 0.2, FIFE_WIN, 0.14);
  }

  return { makeEngine: makeEngine, playSound: playSound, MAX_EVENTS: MAX_EVENTS };
})();
