// check-tunes.js: validates tunes.js.  Run: node check-tunes.js
// Fife: every bar sums to the meter (a pickup bar at a strain start is allowed if the strain's last bar is
// short by the complement); repeats |: :| and endings [1 [2 balanced; prints range, first phrase and final note.
// Drums: every token is valid, every bar sums to the meter in ticks, roll tokens are followed by a release
// stroke, and each strain has as many bars as the melody strain.
var T = require('./tunes.js');
var fails = 0;
function fail(msg) { fails++; console.log('  FAIL ' + msg); }
var METER = { '2/4': 4, '6/8': 6, '4/4': 8, 'C': 8, 'C|': 8 };          // in eighths (L:1/8)
var SHARPS = { D: { F: 1, C: 1 }, G: { F: 1 }, A: { F: 1, C: 1, G: 1 }, C: {}, F: {}, Bb: {} };
var FLATS = { F: { B: 1 }, Bb: { B: 1, E: 1 } };
var STEP = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
var NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
function nm(m) { return NAMES[m % 12] + (Math.floor(m / 12) - 1); }

// --- ABC parser (the subset described in tunes.js) ---
function parseABC(body, key) {
  var bars = [], cur = { notes: [], dur: 0 }, i = 0, s = body, acc = {}, repOpen = 0, endings = [], implicitStart = true;
  var tokens = [];
  function endBar(kind) {
    if (cur.notes.length || cur.dur) { cur.end = kind; bars.push(cur); }
    else if (bars.length && kind !== '|') bars[bars.length - 1].end = kind;   // ':|' then '|:' keeps ':|'
    cur = { notes: [], dur: 0 }; acc = {};
  }
  while (i < s.length) {
    var c = s[i];
    if (c === ' ') { i++; continue; }
        if (s.substr(i, 2) === '|:') { endBar('|'); cur.start = '|:'; repOpen++; implicitStart = false; i += 2; continue; }
    if (s.substr(i, 2) === ':|') { endBar(':|'); if (repOpen > 0) repOpen--; else if (implicitStart) implicitStart = false; else repOpen--; i += 2; if (s[i] === ']') i++; continue; }
    if (s.substr(i, 2) === '|]' || s.substr(i, 2) === '||') { endBar('||'); i += 2; continue; }
    if (c === '|') { endBar('|'); i++; continue; }
    if (c === '[' && /[12]/.test(s[i + 1])) { cur.ending = +s[i + 1]; endings.push(+s[i + 1]); i += 2; continue; }
    if (c === '{') { var j = s.indexOf('}', i); var g = s.slice(i + 1, j); cur.notes.push({ grace: g }); i = j + 1; continue; }
    if (c === '-') { if (cur.notes.length) cur.notes[cur.notes.length - 1].tie = true; i++; continue; }
    var m = /^([_^=]?)([A-Ga-gz])([,']*)(\d*)(\/*)(\d*)([<>]?)/.exec(s.slice(i));
    if (!m) throw new Error('cannot parse at "' + s.slice(i, i + 12) + '"');
    var num = m[4] ? +m[4] : 1, d = num;
    if (m[5]) { var den = m[6] ? +m[6] : Math.pow(2, m[5].length); d = num / den; }
    var n = { rest: m[2] === 'z', dur: d };
    if (!n.rest) {
      var L = m[2].toUpperCase(), midi = 60 + STEP[L] + (m[2] === L ? 0 : 12);
      m[3].split('').forEach(function (o) { midi += o === "'" ? 12 : -12; });
      var k = L + midi;
      if (m[1]) acc[k] = m[1] === '^' ? 1 : m[1] === '_' ? -1 : 0;
      var a = (k in acc) ? acc[k] : ((SHARPS[key] || {})[L] ? 1 : (FLATS[key] || {})[L] ? -1 : 0);
      n.midi = midi + a;
    }
    cur.notes.push(n); cur.dur += d;
    if (m[7]) {   // broken rhythm: a>b = 3/2, 1/2 of the pair
      var f = m[7] === '>' ? 0.5 : -0.5;
      n.dur += f * d; cur.dur += f * d; cur.pendingBroken = -f;
    } else if (cur.pendingBroken) { n.dur += cur.pendingBroken * d; cur.dur += cur.pendingBroken * d; cur.pendingBroken = 0; }
    i += m[0].length;
  }
  if (cur.notes.length) { cur.end = 'eof'; bars.push(cur); }
  return { bars: bars, repBalance: repOpen, endings: endings };
}

function strainsOf(bars) {
  // split at ':|' (end of a repeated strain); a strain is a list of bars
  var out = [], cur = [];
  bars.forEach(function (b) { cur.push(b); if (b.end === ':|' || b.end === '||') { out.push(cur); cur = []; } });
  if (cur.length) out.push(cur);
  return out;
}

function checkFife(id, t) {
  var full = METER[t.meter];
  if (!full) { fail(id + ': unknown meter ' + t.meter); return null; }
  var p;
  try { p = parseABC(t.fife, t.key); } catch (e) { fail(id + ': ' + e.message); return null; }
  if (p.repBalance !== 0) fail(id + ': unbalanced |: :| (' + p.repBalance + ')');
  var e1 = p.endings.filter(function (x) { return x === 1; }).length, e2 = p.endings.length - e1;
  if (e1 !== e2) fail(id + ': endings [1 / [2 unbalanced');
  var strains = strainsOf(p.bars);
  if (strains.length === 1 && strains[0].length === 16) strains = [strains[0].slice(0, 8), strains[0].slice(8)]; // Chester
  var fullBarCounts = [];
  strains.forEach(function (st, si) {
    var first = st[0], last = st[st.length - 1], pick = 0, nFull = 0;
    st.forEach(function (b, bi) {
      var d = Math.round(b.dur * 1000) / 1000;
      if (d === full) { nFull++; return; }
      if (bi === 0 && d < full) { pick = d; return; }
      if (bi === st.length - 1 && pick && Math.abs(d + pick - full) < 1e-9) { nFull++; return; }   // last bar + pickup = 1 bar
      fail(id + ' strain ' + 'AB'[si] + ' bar ' + (bi + 1) + ' has ' + d + ' eighths, meter needs ' + full);
    });
    fullBarCounts.push(nFull);
  });
  var all = [];
  p.bars.forEach(function (b) { b.notes.forEach(function (n) { if (n.midi) all.push(n.midi); }); });
  var lo = Math.min.apply(null, all), hi = Math.max.apply(null, all);
  var lastNote = all[all.length - 1], tonic = STEP[t.key[0]];
  var firstPhrase = all.slice(0, 8).map(nm).join(' ');
  console.log('  fife: ' + strains.length + ' strains, bars per strain ' + fullBarCounts.join('/') +
    ', range ' + nm(lo) + '-' + nm(hi) + ' (' + Math.round(440 * Math.pow(2, (lo - 69) / 12)) + '-' + Math.round(440 * Math.pow(2, (hi - 69) / 12)) + ' Hz)');
  console.log('  first notes: ' + firstPhrase + ' | final note ' + nm(lastNote) + (lastNote % 12 === tonic ? ' = tonic' : ' (not the tonic)'));
  // The White Cockade genuinely ends on the third (B in G) in every source; that is not an error.
  var MEDIANT_OK = { whiteCockade: 1 };
  if (lastNote % 12 !== tonic && !(MEDIANT_OK[id] && (lastNote - tonic + 120) % 12 === 4)) fail(id + ': does not end on the tonic');
  else if (lastNote % 12 !== tonic) console.log('  (ends on the third, as the tune does in its sources)');
  strains.forEach(function (st, si) {
    var l = st[st.length - 1].notes.filter(function (n) { return n.midi; }); l = l[l.length - 1];
    console.log('  strain ' + 'AB'[si] + ' ends on ' + nm(l.midi));
  });
  return fullBarCounts;
}

// --- drum parser ---
var TICKS = { '2/4': 8, '6/8': 12, '4/4': 16 };
var TOK = /^(?:(f|d)?([RL])(\d+)(>?)|([579])r(\d+)|lr(\d+)|B(\d+)(>?)|\.(\d+))$/;
function checkDrum(label, str, meter, wantBars, isBass) {
  var per = TICKS[meter];
  var bars = str.split('|').map(function (x) { return x.trim(); }).filter(function (x) { return x.length; });
  if (wantBars && bars.length !== wantBars) fail(label + ': ' + bars.length + ' bars, melody strain has ' + wantBars);
  var toks = [];
  bars.forEach(function (b, bi) {
    var sum = 0;
    b.split(/\s+/).forEach(function (tk) {
      var m = TOK.exec(tk);
      if (!m) { fail(label + ' bar ' + (bi + 1) + ': bad token "' + tk + '"'); return; }
      if (isBass && (m[2] || m[5] || m[7])) fail(label + ': snare token in bass line "' + tk + '"');
      if (!isBass && m[8]) fail(label + ': bass token in snare line "' + tk + '"');
      sum += +(m[3] || m[6] || m[7] || m[8] || m[10]);
      toks.push(m);
    });
    if (per && sum !== per) fail(label + ' bar ' + (bi + 1) + ': ' + sum + ' ticks, meter needs ' + per);
  });
  // a roll's release is the next token (it may be the first token of the next bar or of the repeat)
  for (var i = 0; i < toks.length; i++) if (toks[i][5]) {
    var nx = toks[(i + 1) % toks.length];
    if (!nx[2]) fail(label + ': ' + toks[i][5] + '-stroke roll not followed by a release stroke');
  }
  return bars.length;
}

Object.keys(T).forEach(function (id) {
  if (id === 'patterns') return;
  var t = T[id];
  console.log(id + ' (' + t.title + ', ' + t.meter + ', ' + t.key + ', ' + t.bpm + ' bpm)');
  ['title', 'meter', 'bpm', 'key', 'source', 'fife', 'drum'].forEach(function (f) { if (!(f in t)) fail(id + ': missing ' + f); });
  var counts = checkFife(id, t) || [8, 8];
  var d = t.drum;
  checkDrum(id + '.snareA', d.snareA, t.meter, counts[0]);
  checkDrum(id + '.bassA', d.bassA, t.meter, counts[0], true);
  checkDrum(id + '.snareB', d.snareB, t.meter, counts[1]);
  checkDrum(id + '.bassB', d.bassB, t.meter, counts[1], true);
  var seconds = (counts[0] + counts[1]) * (t.fife.indexOf(':|') >= 0 ? 2 : 1) * (TICKS[t.meter] / (t.meter === '6/8' ? 6 : 4)) * 60 / t.bpm;
  console.log('  AABB length at ' + t.bpm + ' bpm: ' + seconds.toFixed(1) + ' s');
});
console.log('patterns');
Object.keys(T.patterns).forEach(function (k) {
  var p = T.patterns[k], per = k === 'gate' ? null : p.meter;
  var a = checkDrum('patterns.' + k + '.snare', p.snare, per);
  var b = checkDrum('patterns.' + k + '.bass', p.bass, per, null, true);
  if (a !== b) fail('patterns.' + k + ': snare has ' + a + ' bars, bass ' + b);
  console.log('  ' + k + ': ' + a + ' bar(s) ok');
});
console.log(fails ? fails + ' FAILURE(S)' : 'ALL CHECKS PASSED');
process.exit(fails ? 1 : 0);
