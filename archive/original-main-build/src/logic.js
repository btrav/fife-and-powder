/* Fife & Powder - pure rules. No DOM. Loads in browser (global FP_LOGIC) and Node (module.exports). */
var FP_LOGIC = (function () {
  function num(v, fallback) {
    return (typeof v === 'number' && !isNaN(v)) ? v : fallback;
  }

  function pickIndex(n, rng) {
    var j = Math.floor(num(rng(), 0) * n);
    if (j < 0) j = 0;
    if (j >= n) j = n - 1;
    return j;
  }

  function draftOffer(allCardIds, count, rng) {
    if (typeof rng !== 'function') rng = Math.random;
    var pool = [], seen = {};
    var src = allCardIds || [];
    for (var i = 0; i < src.length; i++) {
      var id = src[i];
      if (id === undefined || id === null) continue;
      var key = typeof id + ':' + id;
      if (seen[key]) continue;
      seen[key] = true;
      pool.push(id);
    }
    var n = Math.max(0, Math.min(pool.length, Math.floor(num(count, 0))));
    // partial Fisher-Yates: the first n slots become a uniform random n-subset in random order
    for (var k = 0; k < n; k++) {
      var j = k + Math.floor(rng() * (pool.length - k));
      if (j >= pool.length) j = pool.length - 1;
      var t = pool[k]; pool[k] = pool[j]; pool[j] = t;
    }
    return pool.slice(0, n);
  }

  // ---------- M1.3: troop types, layer 1 (contract "M1.3 iteration") ----------
  // Army = { inf, cav, art } of non-negative integers; the total is capped at 999.
  var ARMY_KEYS = ['inf', 'cav', 'art'];
  var ARMY_CAP = 999;

  function count(v) {
    v = Math.floor(num(v, 0));
    return v > 0 ? v : 0;
  }

  // A clean copy: every own key of `army` (plus inf/cav/art) as a non-negative integer.
  function copyArmy(army) {
    var out = {}, k;
    for (var i = 0; i < ARMY_KEYS.length; i++) out[ARMY_KEYS[i]] = 0;
    if (army && typeof army === 'object') {
      for (k in army) if (Object.prototype.hasOwnProperty.call(army, k)) out[k] = count(army[k]);
    }
    return out;
  }

  function armyTotal(army) {
    var a = copyArmy(army), t = 0;
    for (var k in a) if (Object.prototype.hasOwnProperty.call(a, k)) t += a[k];
    return t;
  }

  // Returns a NEW army with n (floored) soldiers of `unit` added. An add that would take the total past
  // 999 is trimmed to fit. n <= 0 adds nothing (layer 1 has adds only). Does not mutate `army`.
  function addUnits(army, unit, n) {
    var out = copyArmy(army);
    if (typeof unit !== 'string' || !unit) return out;
    var add = count(n);
    var room = Math.max(0, ARMY_CAP - armyTotal(out));
    if (add > room) add = room;
    out[unit] = (out[unit] || 0) + add;
    return out;
  }

  // The type id that beats `typeId` (the type whose `beats` is typeId), or null.
  function counterOf(typeId, types) {
    var ts = types || [];
    for (var i = 0; i < ts.length; i++) {
      if (ts[i] && ts[i].beats === typeId && typeId !== undefined && typeId !== null) return ts[i].id;
    }
    return null;
  }

  // Deals `gatePairs` pairs for one stage. Eligible = deck entries whose unitOf(id) is in gateTypes (all
  // entries when gateTypes is absent or empty; also all when no entry matches, so a stage is never empty).
  // Per pair: first card uniform from the eligible entries; second uniform from eligible entries of a
  // DIFFERENT unit (if none, a different card id; if none, the same card); sides at random.
  // Independent draws with multiplicity, no depletion. rng order per pair: first, second, side.
  // weightOf (optional): id -> whole number of tickets (a drafted card can count 2x a starter card).
  function dealTypedPairs(deckIds, gatePairs, unitOf, gateTypes, rng, weightOf) {
    if (typeof rng !== 'function') rng = Math.random;
    var deck = [];
    var src0 = deckIds || [];
    for (var d0 = 0; d0 < src0.length; d0++) {
      var wt = typeof weightOf === 'function' ? Math.max(1, Math.floor(num(weightOf(src0[d0]), 1))) : 1;
      for (var w0 = 0; w0 < wt; w0++) deck.push(src0[d0]);
    }
    var n = Math.max(0, Math.floor(num(gatePairs, 0)));
    var out = [];
    if (!deck.length || !n) return out;
    var uo = typeof unitOf === 'function' ? unitOf : function () { return null; };
    var elig = deck;
    if (gateTypes && gateTypes.length) {
      elig = [];
      for (var i = 0; i < deck.length; i++) if (gateTypes.indexOf(uo(deck[i])) >= 0) elig.push(deck[i]);
      if (!elig.length) elig = deck;
    }
    for (var p = 0; p < n; p++) {
      var a = elig[pickIndex(elig.length, rng)];
      var ua = uo(a);
      var other = [], diff = [], k;
      for (k = 0; k < elig.length; k++) {
        if (uo(elig[k]) !== ua) other.push(elig[k]);
        if (elig[k] !== a) diff.push(elig[k]);
      }
      var pool = other.length ? other : diff;
      var b = pool.length ? pool[pickIndex(pool.length, rng)] : a;
      out.push(rng() < 0.5 ? [a, b] : [b, a]);
    }
    return out;
  }

  // Makes sure card `id` is a gate in at least `times` pairs (pairs from dealTypedPairs, changed in place). A
  // pair that lacks it gets it on the side whose card is of the same troop type (else either side), so a pair
  // still offers two different types. Pairs are picked spread out, never the first pair. Returns the count.
  function ensureCard(pairs, id, times, unitOf, rng) {
    if (typeof rng !== 'function') rng = Math.random;
    var uo = typeof unitOf === 'function' ? unitOf : function () { return null; };
    var have = 0, i;
    for (i = 0; i < pairs.length; i++) if (pairs[i][0] === id || pairs[i][1] === id) have++;
    var order = [1, 4, 2, 5, 3, 6, 0];
    for (var k = 0; k < order.length && have < times; k++) {
      var p = pairs[order[k]];
      if (!p || p[0] === id || p[1] === id) continue;
      var side = uo(p[0]) === uo(id) ? 0 : uo(p[1]) === uo(id) ? 1 : (rng() < 0.5 ? 0 : 1);
      p[side] = id;
      have++;
    }
    return have;
  }

  // ---------- Variant A: the planned battle (real-time, every soldier a unit) ----------
  // Three lanes. Each side starts with one block per lane (one troop type, or empty). Each type fights in
  // its own way, and the rule (Infantry > Cavalry > Cannons > Infantry) comes out of how they fight:
  //  Infantry: walks up in ranks, fires volleys in beats at medium range. Riders are big, close targets.
  //  Cavalry:  rides fast at the nearest enemy and cuts down what it reaches; guns cannot fire at riders
  //            beside them, but musket volleys empty saddles on the way in.
  //  Cannons:  stand still and fire slow heavy balls that roll through a column and knock down several in
  //            a line (packed infantry ranks); a rider next to the gun is too close to fire at.
  // A face-off ends when one side's block is gone; the survivors run to the nearest remaining fight.
  // The battle ends when one side has nobody left.
  var BT = {
    inf: { hp: 1, speed: 42, run: 75, range: 125, reload: 1.4, spacing: 9,
           hit: { inf: 0.36, cav: 0.62, art: 0.3 } },
    cav: { hp: 2, speed: 150, run: 130, reach: 8, reload: 0.55, spacing: 11, wait: 0.35,
           hit: { inf: 0.3, cav: 0.42, art: 0.55 }, dmg: { inf: 1, cav: 1, art: 1 } },
    art: { hp: 2, speed: 0, run: 32, minRange: 65, reload: 3.0, spacing: 14, first: 0.85, firstJit: 1.4,
           ballSpeed: 230, ballKills: 3, ballR: 6, ballDmg: 2 }
  };
  var MAX_UNITS = 460, MAX_BALLS = 40, MAX_PUFFS = 160, MAX_SLASH = 80;
  var TYPE_IX = { inf: 0, cav: 1, art: 2 };
  var TYPE_OF = ['inf', 'cav', 'art'];

  function makeBattle() {
    var b = { units: [], balls: [], puffs: [], slashes: [], n: 0,
              lanes: [[[], [], [], []], [[], [], [], []]],   // [side][lane] -> unit indices; lane 3 = our reserve
              hold: [0, 0, 0], reserve: { state: 0, lane: -1, commitT: -1, arriveT: -1, auto: false, n: 0, type: null },
              resX: 180, resY: 500, resW: 140, laneFall: [],
              laneX: [71, 180, 289], laneW: 92, yE: 170, yP: 410, t: 0, over: false, winner: -1,
              kills: null, events: { volley: 0, cannon: 0, hit: 0, pop: 0, bigHit: 0 }, rng: Math.random,
              laneDone: [-1, -1, -1], laneHad: [[0, 0, 0], [0, 0, 0]],
              wing: [[[0, 0], [0, 0], [0, 0]], [[0, 0], [0, 0], [0, 0]]],   // [side][lane][from left|right]
              joins: [] };   // [{ side, from, to, t, enemyThere }] when a won lane's survivors run to another
    for (var i = 0; i < MAX_UNITS; i++) {
      b.units.push({ i: i, side: 0, type: 'inf', ti: 0, hp: 1, alive: false, dead: -1, flash: 0,
                     x: 0, y: 0, hx: 0, hy: 0, row: 0, lane: 0, col: 0, cd: 0, tgt: -1, retgt: 0,
                     moving: false, sx: 0, sy: 0, by: 0 });
    }
    for (i = 0; i < MAX_BALLS; i++) b.balls.push({ alive: false, x: 0, y: 0, vx: 0, vy: 0, life: 0, side: 0, k: 0, h0: -1, h1: -1, h2: -1, h3: -1 });
    for (i = 0; i < MAX_PUFFS; i++) b.puffs.push({ t: -1, x: 0, y: 0, side: 0 });
    for (i = 0; i < MAX_SLASH; i++) b.slashes.push({ t: -1, x: 0, y: 0 });
    return b;
  }

  // geometry: { laneX: [3], laneW, yE, yP }
  function resetBattle(b, geom, rng) {
    b.n = 0; b.t = 0; b.over = false; b.winner = -1;
    b.rng = typeof rng === 'function' ? rng : Math.random;
    if (geom) {
      if (geom.laneX) b.laneX = geom.laneX.slice();
      if (geom.laneW) b.laneW = geom.laneW;
      if (typeof geom.yE === 'number') b.yE = geom.yE;
      if (typeof geom.yP === 'number') b.yP = geom.yP;
      if (typeof geom.resX === 'number') b.resX = geom.resX;
      if (typeof geom.resY === 'number') b.resY = geom.resY;
      if (typeof geom.resW === 'number') b.resW = geom.resW;
    }
    b.hold = [0, 0, 0];
    b.reserve.state = 0; b.reserve.lane = -1; b.reserve.commitT = -1; b.reserve.arriveT = -1; b.reserve.auto = false;
    b.reserve.n = 0; b.reserve.type = null;
    b.laneFall.length = 0;
    var i;
    for (i = 0; i < b.units.length; i++) { b.units[i].alive = false; b.units[i].dead = -1; }
    for (i = 0; i < b.balls.length; i++) b.balls[i].alive = false;
    for (i = 0; i < b.puffs.length; i++) b.puffs[i].t = -1;
    for (i = 0; i < b.slashes.length; i++) b.slashes[i].t = -1;
    // kills[killerSide][killerTypeIx][victimTypeIx]
    b.kills = [[[0, 0, 0], [0, 0, 0], [0, 0, 0]], [[0, 0, 0], [0, 0, 0], [0, 0, 0]]];
    // the same, per lane where the victim fell: laneKills[killerSide][lane][killerTypeIx][victimTypeIx]
    b.laneKills = [0, 1].map(function () { return [0, 1, 2].map(function () { return [[0, 0, 0], [0, 0, 0], [0, 0, 0]]; }); });
    b.laneDone = [-1, -1, -1];
    b.laneHad = [[0, 0, 0], [0, 0, 0]];
    b.wing = [[[0, 0], [0, 0], [0, 0]], [[0, 0], [0, 0], [0, 0]]];
    b.joins.length = 0;
  }

  // Formation slots of a block: rows away from the front, centred in the lane.
  function blockSlot(b, side, type, k, count) {
    var sp = BT[type].spacing;
    var perRow = Math.max(1, Math.floor(b.laneW / sp));
    var row = Math.floor(k / perRow), col = k % perRow;
    var inRow = Math.min(perRow, count - row * perRow);
    var dx = (col - (inRow - 1) / 2) * sp;
    var dy = row * sp;
    return { dx: dx, dy: side === 0 ? dy : -dy, row: row };
  }

  // Places a block of `count` soldiers of `type` for `side` in `lane`. Returns how many were placed.
  // opts (optional): { first } = seconds before this block's guns fire their first shot (a data knob for
  // the teaching street; the general rules are unchanged).
  function placeBlock(b, side, type, count, lane, opts) {
    var placed = 0;
    if (!BT[type]) return 0;
    for (var k = 0; k < count && b.n < b.units.length; k++) {
      var u = b.units[b.n++];
      var s = blockSlot(b, side, type, k, count);
      if (opts && opts.back) s.dy += side === 0 ? opts.back : -opts.back;
      u.side = side; u.type = type; u.ti = TYPE_IX[type]; u.hp = BT[type].hp; u.alive = true; u.dead = -1;
      u.flash = 0; u.hx = s.dx; u.row = s.row; u.lane = lane; u.col = lane;
      u.by = (side === 0 ? b.yP : b.yE) + s.dy;   // home y
      u.x = b.laneX[lane] + s.dx; u.y = u.by; u.sx = u.x; u.sy = u.y;
      u.tgt = -1; u.retgt = 0; u.moving = false; u.dieT = 0; u.arr = 0;
      u.ox = (b.rng() - 0.5) * 26; u.oy = (b.rng() - 0.5) * 14;
      if (type === 'inf') u.cd = BT.inf.reload * 0.75 + s.row * 0.09 + b.rng() * 0.06;   // volley in beats
      else if (type === 'art') u.cd = (opts && typeof opts.first === 'number') ? opts.first + b.rng() * 0.3
                                                                         : BT.art.first + b.rng() * BT.art.firstJit;
      else u.cd = 0;
      placed++;
    }
    b.laneHad[side][lane] += placed;
    return placed;
  }

  // The parts of a column: [{ type, n }] (a single-type column is one part).
  function colParts(col) {
    if (!col) return [];
    if (col.parts && col.parts.length) return col.parts;
    return [col];
  }
  function blockRows(type, count, laneW) {
    var per = Math.max(1, Math.floor(laneW / BT[type].spacing));
    return Math.ceil(count / per) * BT[type].spacing;
  }
  // Places a column (single or mixed: first part in front, the second part behind it).
  function placeColumn(b, side, col, lane) {
    var parts = colParts(col), back = 0, n = 0;
    for (var p = 0; p < parts.length; p++) {
      if (!parts[p] || !(parts[p].n > 0) || !BT[parts[p].type]) continue;
      n += placeBlock(b, side, parts[p].type, parts[p].n, lane,
                      { first: parts[p].first, back: back });
      back += blockRows(parts[p].type, parts[p].n, b.laneW) + 10;
    }
    return n;
  }
  // Our reserve: a block that waits behind the line (lane 3) until it is sent.
  function placeReserve(b, type, count) {
    if (!BT[type] || !(count > 0)) return 0;
    var sp = BT[type].spacing, per = Math.max(1, Math.floor(b.resW / sp)), placed = 0;
    for (var k = 0; k < count && b.n < b.units.length; k++) {
      var u = b.units[b.n++];
      var row = Math.floor(k / per), col = k % per, inRow = Math.min(per, count - row * per);
      u.side = 0; u.type = type; u.ti = TYPE_IX[type]; u.hp = BT[type].hp; u.alive = true; u.dead = -1;
      u.flash = 0; u.hx = (col - (inRow - 1) / 2) * sp; u.row = row; u.lane = 3; u.col = 3;
      u.x = b.resX + u.hx; u.y = b.resY + row * sp; u.by = u.y; u.sx = u.x; u.sy = u.y;
      u.tgt = -1; u.retgt = 0; u.moving = false; u.dieT = 0; u.arr = 0;
      u.ox = (b.rng() - 0.5) * 26; u.oy = (b.rng() - 0.5) * 14;
      u.cd = type === 'inf' ? BT.inf.reload * 0.5 + b.rng() * 0.1 : type === 'art' ? 0.8 + b.rng() * 0.6 : 0;
      placed++;
    }
    b.reserve.state = placed ? 1 : 0; b.reserve.n = placed; b.reserve.type = type;
    return placed;
  }
  var RESERVE_TRAVEL = 1.5, RESERVE_AUTO = 7.0, OPEN_HOLD = 3.0;
  // Sends the waiting reserve to `lane` (once). It runs there and joins the fight RESERVE_TRAVEL s later.
  function commitReserve(b, lane, auto) {
    var R = b.reserve;
    if (R.state !== 1 || lane < 0 || lane > 2 || b.over) return false;
    R.state = 2; R.lane = lane; R.commitT = b.t; R.arriveT = b.t + RESERVE_TRAVEL; R.auto = !!auto;
    for (var i = 0; i < b.n; i++) {
      var u = b.units[i];
      if (!u.alive || u.side !== 0 || u.lane !== 3) continue;
      u.sx = u.x; u.sy = u.y;                       // run from here
      u.arr = 1;
    }
    return true;
  }
  // Lands the reserve in its lane: in formation if the lane has none of ours, else as a wing beside them.
  function landReserve(b) {
    var R = b.reserve, to = R.lane, i, u;
    R.state = 3;
    rebuildLanes(b);
    var mineThere = b.lanes[0][to].length > 0, n = 0;
    if (mineThere) n = sendLane(b, 0, 3, to);
    else {
      var cnt = 0;
      for (i = 0; i < b.n; i++) { u = b.units[i]; if (u.alive && u.side === 0 && u.lane === 3) cnt++; }
      var k = 0;
      for (i = 0; i < b.n; i++) {
        u = b.units[i];
        if (!(u.alive && u.side === 0 && u.lane === 3)) continue;
        var s = blockSlot(b, 0, u.type, k++, cnt);
        u.hx = s.dx; u.row = s.row; u.lane = to; u.moving = true; u.tgt = -1; n++;
      }
    }
    for (i = 0; i < b.n; i++) { u = b.units[i]; if (u.side === 0 && u.arr) u.arr = 0; }
    b.laneHad[0][to] += n;
  }
  // Lane with the most enemy worth left (mode 'need': minus ours there; ties: nearest the centre); -1 if none.
  var WORTH = { inf: 1, cav: 1.5, art: 2.2 };
  function laneNeed(b, mode) {
    var best = -1, bv = -1e9;
    for (var l = 0; l < 3; l++) {
      var E = b.lanes[1][l], M = b.lanes[0][l], v = 0, j;
      if (!E.length) continue;
      for (j = 0; j < E.length; j++) v += WORTH[b.units[E[j]].type];
      if (mode === 'need') for (j = 0; j < M.length; j++) v -= WORTH[b.units[M[j]].type];
      v -= Math.abs(l - 1) * 0.01;
      if (v > bv) { bv = v; best = l; }
    }
    return best;
  }

  function addPuff(b, x, y, side) {
    for (var i = 0; i < b.puffs.length; i++) {
      var p = b.puffs[i];
      if (p.t < 0) { p.t = 0; p.x = x; p.y = y; p.side = side; return; }
    }
  }
  function addSlash(b, x, y) {
    for (var i = 0; i < b.slashes.length; i++) {
      var p = b.slashes[i];
      if (p.t < 0) { p.t = 0; p.x = x; p.y = y; return; }
    }
  }

  function damage(b, att, u, d) {
    if (!u.alive || u.hp <= 0) return;
    u.hp -= d;
    u.flash = 0.12;
    b.events.hit++;
    if (u.hp <= 0) {
      u.dieT = 0.14;           // falls a moment later: shots already on their way still land (fair beats)
      b.kills[att.side][att.ti][u.ti]++;
      if (u.lane < 3) b.laneKills[att.side][u.lane][att.ti][u.ti]++;
      b.events.pop++;
    }
  }

  function nearestIn(b, u, list) {
    var best = -1, bd = 1e9;
    for (var j = 0; j < list.length; j++) {
      var e = b.units[list[j]];
      if (e.hp <= 0) continue;
      var dx = e.x - u.x, dy = e.y - u.y, d = dx * dx + dy * dy;
      if (d < bd) { bd = d; best = list[j]; }
    }
    return best;
  }

  function rebuildLanes(b) {
    for (var s = 0; s < 2; s++) for (var l = 0; l < 4; l++) b.lanes[s][l].length = 0;
    for (var i = 0; i < b.n; i++) {
      var u = b.units[i];
      if (u.alive && u.hp > 0) b.lanes[u.side][u.lane].push(i);
    }
  }

  // Nearest lane (to `lane`) where `side` has enemies; ties: where `side` is weakest. -1 if none.
  function joinLane(b, side, lane) {
    var best = -1, bd = 9, bw = 1e9;
    for (var l = 0; l < 3; l++) {
      if (l === lane || !b.lanes[1 - side][l].length) continue;
      var d = Math.abs(l - lane);
      var w = b.lanes[side][l].length - b.lanes[1 - side][l].length;
      if (d < bd || (d === bd && w < bw)) { best = l; bd = d; bw = w; }
    }
    return best;
  }

  // Sends every living `side` soldier now in `from` to fight in `to` (they run over). They form up as a
  // wing BESIDE the block already there (on the side they come from), widening the front instead of
  // stacking on it: 4 files per wing, rows behind each other, later arrivals further out.
  var WING_FILES = 4;
  function sendLane(b, side, from, to) {
    if (to < 0 || to > 2 || from === to) return 0;
    var n = 0, dirIx = from < to ? 0 : 1, sgn = from < to ? -1 : 1;
    var w = b.wing[side][to], k0 = w[dirIx];
    var perType = [0, 0, 0];
    for (var i = 0; i < b.n; i++) {
      var u = b.units[i];
      if (!(u.alive && u.side === side && u.lane === from)) continue;
      var sp = BT[u.type].spacing, k = perType[u.ti]++;
      var file = k % WING_FILES, row = Math.floor(k / WING_FILES);
      var band = Math.floor(k0 / (WING_FILES * 3));          // a later wave stands further out
      u.hx = sgn * (b.laneW / 2 + 5 + sp / 2 + (file + band * WING_FILES) * sp);
      u.lane = to; u.moving = true; u.tgt = -1; u.row = row; n++;
    }
    w[dirIx] += n;
    return n;
  }

  // Keeps every soldier a minimum distance from the others (no blobs where blocks meet); enemies are kept
  // apart a little more so the two sides stay distinct. Cheap: x-sorted sweep would be faster, but the
  // lists are small (<= 460) and most pairs exit on the first test.
  var SEP_SAME = 7.5, SEP_FOE = 9;
  function separate(b) {
    var U = b.units, n = b.n, i, j;
    for (i = 0; i < n; i++) {
      var a = U[i];
      if (!a.alive || a.hp <= 0 || a.lane === 3) continue;
      for (j = i + 1; j < n; j++) {
        var c = U[j];
        if (!c.alive || c.hp <= 0 || c.lane === 3) continue;
        var dx = c.x - a.x;
        if (dx > SEP_FOE || dx < -SEP_FOE) continue;
        var dy = c.y - a.y;
        if (dy > SEP_FOE || dy < -SEP_FOE) continue;
        var m = a.side === c.side ? SEP_SAME : SEP_FOE;
        var d2 = dx * dx + dy * dy;
        if (d2 >= m * m) continue;
        var d = Math.sqrt(d2);
        if (d < 0.01) { dx = (i & 1) ? 0.5 : -0.5; dy = 0.3; d = 0.58; }
        var push = (m - d) * 0.5 / d;
        // guns are heavy: they barely move; everyone else shares the push
        var wa = a.type === 'art' ? 0.15 : 1, wc = c.type === 'art' ? 0.15 : 1, ws = wa + wc;
        a.x -= dx * push * 2 * wa / ws; a.y -= dy * push * 2 * wa / ws;
        c.x += dx * push * 2 * wc / ws; c.y += dy * push * 2 * wc / ws;
      }
    }
  }

  function fireBall(b, u, e) {
    for (var i = 0; i < b.balls.length; i++) {
      var ball = b.balls[i];
      if (ball.alive) continue;
      var dx = e.x - u.x, dy = e.y - u.y, d = Math.sqrt(dx * dx + dy * dy) || 1;
      var jit = (b.rng() - 0.5) * 0.08;
      var c = Math.cos(jit), s = Math.sin(jit);
      var ux = (dx * c - dy * s) / d, uy = (dx * s + dy * c) / d;
      ball.alive = true; ball.x = u.x; ball.y = u.y; ball.vx = ux * BT.art.ballSpeed; ball.vy = uy * BT.art.ballSpeed;
      ball.life = (d + 70) / BT.art.ballSpeed; ball.side = u.side; ball.k = 0; ball.owner = u;
      ball.h0 = ball.h1 = ball.h2 = ball.h3 = -1;
      addPuff(b, u.x + ux * 8, u.y + uy * 8, u.side);
      b.events.cannon++;
      return;
    }
  }

  function stepBattle(b, dt) {
    if (b.over) { fxStep(b, dt); return; }
    b.t += dt;
    rebuildLanes(b);
    var s, l, i, j;
    // the reserve: lands when it arrives; goes in by itself at RESERVE_AUTO s, or at once if our line is gone
    var R = b.reserve;
    if (R.state === 2 && b.t >= R.arriveT) { landReserve(b); rebuildLanes(b); }
    if (R.state === 1) {
      var lineLeft = b.lanes[0][0].length + b.lanes[0][1].length + b.lanes[0][2].length;
      if (b.t >= RESERVE_AUTO || !lineLeft) {
        var al = b.lanes[1][1].length ? 1 : laneNeed(b, 'worth');
        if (al >= 0) commitReserve(b, al, true);
      }
    }
    // face-offs that ended: the winners turn to the nearest remaining fight
    for (l = 0; l < 3; l++) {
      for (s = 0; s < 2; s++) {
        var mine = b.lanes[s][l], theirs = b.lanes[1 - s][l];
        if (mine.length && !theirs.length) {
          if (s === 1 && b.t < b.hold[l]) continue;          // an OPEN column holds its ground at first
          if (b.laneDone[l] < 0 && b.laneHad[1 - s][l] > 0) {
            b.laneDone[l] = s;
            if (b.laneFall.length < 3) b.laneFall.push({ lane: l, side: s, t: b.t });
          }
          var to = joinLane(b, s, l);
          if (to >= 0 && sendLane(b, s, l, to) > 0) {
            var jn = b.joins.length ? b.joins[b.joins.length - 1] : null;
            if (b.joins.length < 12 && (!jn || jn.side !== s || jn.from !== l || jn.to !== to))
              b.joins.push({ side: s, from: l, to: to, t: b.t, enemyThere: b.laneHad[1 - s][l] > 0 });
            rebuildLanes(b);   // the next lane sees who just arrived (no two blocks swapping lanes forever)
          }
        }
      }
      if (b.laneDone[l] < 0 && !b.lanes[0][l].length && !b.lanes[1][l].length &&
          b.laneHad[0][l] && b.laneHad[1][l]) { b.laneDone[l] = 2; if (b.laneFall.length < 3) b.laneFall.push({ lane: l, side: 2, t: b.t }); }
    }
    rebuildLanes(b);
    var rng = b.rng;
    for (i = 0; i < b.n; i++) {
      var u = b.units[i];
      if (u.flash > 0) u.flash -= dt;
      if (!u.alive) continue;
      if (u.lane === 3) {
        // waiting behind the line, or running to its lane (straight line, arrives on time)
        if (u.arr && R.state === 2) {
          var k3 = Math.min(1, (b.t - R.commitT) / RESERVE_TRAVEL);
          var tx3 = b.laneX[R.lane] + u.hx * 0.7, ty3 = b.yP + 26 + u.row * BT[u.type].spacing;
          u.x = u.sx + (tx3 - u.sx) * k3; u.y = u.sy + (ty3 - u.sy) * k3;
        }
        continue;
      }
      var E = b.lanes[1 - u.side][u.lane];
      var dir = u.side === 0 ? -1 : 1;       // toward the enemy
      var tx = b.laneX[u.lane] + u.hx;
      if (u.type === 'inf') {
        var P = BT.inf;
        var dxl = tx - u.x;
        if (Math.abs(dxl) > 2) {
          var mv = (u.moving ? P.run : P.speed) * dt;
          u.x += Math.max(-mv, Math.min(mv, dxl));
        } else u.moving = false;
        if (!E.length) continue;
        u.retgt -= dt;
        if (u.tgt < 0 || b.units[u.tgt].hp <= 0 || u.retgt <= 0) { u.tgt = nearestIn(b, u, E); u.retgt = 0.3; }
        if (u.tgt < 0) continue;
        var t0 = b.units[u.tgt];
        var dist = Math.abs(t0.y - u.y);           // ranks stay straight: range is measured up the lane
        var reach = P.range + u.row * P.spacing;
        if (dist > reach && !u.moving) u.y += dir * P.speed * dt;
        u.cd -= dt;
        if (u.cd <= 0 && dist <= reach && !u.moving) {
          // pick a target among those in range (spread the fire), else the nearest
          var tg = t0;
          for (j = 0; j < 3; j++) {
            var c = b.units[E[Math.floor(rng() * E.length)]];
            if (c.hp > 0 && Math.abs(c.y - u.y) <= reach) { tg = c; break; }
          }
          addPuff(b, u.x, u.y + dir * 5, u.side);
          b.events.volley++;
          if (rng() < P.hit[tg.type]) damage(b, u, tg, 1);
          u.cd = P.reload + rng() * 0.08;
        } else if (u.cd < 0) u.cd = 0;
      } else if (u.type === 'cav') {
        var C = BT.cav;
        if (b.t < C.wait || !E.length) {
          var dx0 = tx - u.x;
          if (Math.abs(dx0) > 2) u.x += Math.max(-C.run * dt, Math.min(C.run * dt, dx0));
          continue;
        }
        u.retgt -= dt;
        if (u.tgt < 0 || b.units[u.tgt].hp <= 0 || u.retgt <= 0) { u.tgt = nearestIn(b, u, E); u.retgt = 0.4; }
        if (u.tgt < 0) continue;
        var e = b.units[u.tgt];
        var ex = e.x - u.x, ey = e.y - u.y, ed = Math.sqrt(ex * ex + ey * ey) || 1;
        if (ed > C.reach + 9) {
          // ride at a point beside the target (each rider its own), so the charge stays spread out
          var ax2 = ex + u.ox, ay2 = ey + u.oy, ad = Math.sqrt(ax2 * ax2 + ay2 * ay2) || 1;
          var step = Math.min(ad, C.speed * dt);
          u.x += ax2 / ad * step; u.y += ay2 / ad * step;
          if (u.cd > 0.15) u.cd -= dt;
        } else {
          u.cd -= dt;
          if (u.cd <= 0) {
            if (rng() < C.hit[e.type]) { damage(b, u, e, C.dmg[e.type]); addSlash(b, (u.x + e.x) / 2, (u.y + e.y) / 2); }
            u.cd = C.reload + rng() * 0.1;
          }
        }
      } else {   // cannons
        var A = BT.art;
        var dxa = tx - u.x;
        if (Math.abs(dxa) > 2) u.x += Math.max(-A.run * dt, Math.min(A.run * dt, dxa));
        if (!E.length) continue;
        u.cd -= dt;
        if (u.cd <= 0) {
          var ni = nearestIn(b, u, E);
          if (ni < 0) continue;
          var ne = b.units[ni];
          var ax = ne.x - u.x, ay = ne.y - u.y;
          if (ax * ax + ay * ay < A.minRange * A.minRange) { u.cd = 0.1; continue; }   // too close to fire
          // aim at the most packed spot: a random enemy of the lane (big blocks soak more), nearest if few
          var aim = E.length > 3 ? b.units[E[Math.floor(rng() * E.length)]] : ne;
          var bx2 = aim.x - u.x, by2 = aim.y - u.y;
          if (aim.hp <= 0 || bx2 * bx2 + by2 * by2 < A.minRange * A.minRange) aim = ne;
          fireBall(b, u, aim);
          u.cd = A.reload + rng() * 0.3;
        }
      }
    }
    separate(b);
    // cannon balls roll through ranks
    for (i = 0; i < b.balls.length; i++) {
      var ball = b.balls[i];
      if (!ball.alive) continue;
      ball.x += ball.vx * dt; ball.y += ball.vy * dt; ball.life -= dt;
      if (ball.life <= 0) { ball.alive = false; continue; }
      var R2 = BT.art.ballR * BT.art.ballR;
      for (j = 0; j < b.n; j++) {
        var v = b.units[j];
        if (!v.alive || v.hp <= 0 || v.side === ball.side || v.lane === 3) continue;
        var hx = v.x - ball.x, hy = v.y - ball.y;
        if (hx * hx + hy * hy > R2) continue;
        if (j === ball.h0 || j === ball.h1 || j === ball.h2 || j === ball.h3) continue;
        if (ball.k === 0) ball.h0 = j; else if (ball.k === 1) ball.h1 = j; else if (ball.k === 2) ball.h2 = j; else ball.h3 = j;
        ball.k++;
        damage(b, ball.owner, v, BT.art.ballDmg);
        if (ball.k >= 2) b.events.bigHit++;
        if (ball.k >= BT.art.ballKills) { ball.alive = false; break; }
      }
    }
    fxStep(b, dt);
    // end: one side has nobody left (or a long stalemate: the side with more left wins)
    var a0 = 0, a1 = 0;
    for (i = 0; i < b.n; i++) if (b.units[i].alive && b.units[i].hp > 0) { if (b.units[i].side === 0) a0++; else a1++; }
    if (!a0 || !a1 || b.t > 40) {
      b.over = true;
      b.winner = a0 && (!a1 || a0 > a1) ? 0 : 1;
      if (b.t > 40) for (i = 0; i < b.n; i++) if (b.units[i].alive && b.units[i].side !== b.winner) { b.units[i].alive = false; b.units[i].dead = 0; }
    }
  }

  function fxStep(b, dt) {
    var i;
    for (i = 0; i < b.n; i++) {
      var u = b.units[i];
      if (u.alive && u.hp <= 0) { u.dieT -= dt; if (u.dieT <= 0) { u.alive = false; u.dead = 0; } }
      if (u.dead >= 0 && u.dead < 5) u.dead += dt;
      if (u.flash > 0 && b.over) u.flash -= dt;
    }
    for (i = 0; i < b.puffs.length; i++) if (b.puffs[i].t >= 0) { b.puffs[i].t += dt; if (b.puffs[i].t > 0.45) b.puffs[i].t = -1; }
    for (i = 0; i < b.slashes.length; i++) if (b.slashes[i].t >= 0) { b.slashes[i].t += dt; if (b.slashes[i].t > 0.25) b.slashes[i].t = -1; }
  }

  // Living soldiers of `side` by type: { inf, cav, art }
  function battleArmy(b, side) {
    var out = { inf: 0, cav: 0, art: 0 };
    for (var i = 0; i < b.n; i++) { var u = b.units[i]; if (u.alive && u.hp > 0 && u.side === side) out[u.type]++; }
    return out;
  }
  // Living enemy soldiers by original column
  function battleColumns(b, side) {
    var out = [0, 0, 0];
    for (var i = 0; i < b.n; i++) { var u = b.units[i]; if (u.alive && u.hp > 0 && u.side === side && u.col < 3) out[u.col]++; }
    return out;
  }

  // Living enemy soldiers by original column and type: [[inf, cav, art] x3]
  function battleColParts(b, side) {
    var out = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
    for (var i = 0; i < b.n; i++) { var u = b.units[i]; if (u.alive && u.hp > 0 && u.side === side && u.col < 3) out[u.col][u.ti]++; }
    return out;
  }

  // Matchup of my type against theirs: 'good' | 'even' | 'bad' | 'open' (I have nobody there) | 'none'.
  function matchup(mine, theirs, types) {
    if (!theirs) return 'none';
    if (!mine) return 'open';
    if (mine === theirs) return 'even';
    if (counterOf(theirs, types) === mine) return 'good';
    if (counterOf(mine, types) === theirs) return 'bad';
    return 'even';
  }

  // Starts a battle: enemy columns, our line (lineup[0..2] = type | null per lane, lineup[3] = reserve type) and
  // the OPEN-column hold (only when the street has a reserve). Shared by the game and the bots.
  function setupBattle(b, army, lineup, enemy, withReserve) {
    var l;
    for (l = 0; l < 3; l++) if (enemy[l]) placeColumn(b, 1, enemy[l], l);
    b.nEnemy = b.n;
    for (l = 0; l < 3; l++) if (lineup[l] && army[lineup[l]] > 0) placeBlock(b, 0, lineup[l], army[lineup[l]], l);
    if (withReserve && lineup[3] && army[lineup[3]] > 0) placeReserve(b, lineup[3], army[lineup[3]]);
    for (l = 0; l < 3; l++) b.hold[l] = (withReserve && enemy[l] && !b.laneHad[0][l]) ? OPEN_HOLD : 0;
  }

  // Runs a whole battle without drawing (for tests and bots). lineup: [type|null] x3 (+ reserve type);
  // enemy: [col | null] x3. opts: { reserve: bool, at: s, lane: 0..2 | 'open' | 'need' | 'auto' }.
  function simulate(army, lineup, enemy, rng, geom, opts) {
    opts = opts || {};
    var b = makeBattle();
    resetBattle(b, geom, rng);
    setupBattle(b, army, lineup, enemy, !!opts.reserve);
    var steps = 0, openLane = -1;
    for (var l = 0; l < 3; l++) if (b.hold[l] > 0) openLane = l;
    while (!b.over && steps < 5000) {
      if (b.reserve.state === 1 && opts.lane !== undefined && opts.lane !== 'auto' && b.t >= (opts.at || 0)) {
        rebuildLanes(b);
        var to = typeof opts.lane === 'number' ? opts.lane : opts.lane === 'open' ? (openLane >= 0 ? openLane : laneNeed(b, 'need')) : laneNeed(b, 'need');
        if (to >= 0) commitReserve(b, to, false);
      }
      stepBattle(b, 1 / 60); steps++;
    }
    return { winner: b.winner, t: b.t, army: battleArmy(b, 0), enemyLeft: battleColumns(b, 1), kills: b.kills,
             laneFall: b.laneFall.slice(), reserve: { lane: b.reserve.lane, at: b.reserve.commitT, auto: b.reserve.auto } };
  }

  var api = {
    draftOffer: draftOffer,
    armyTotal: armyTotal,
    addUnits: addUnits,
    counterOf: counterOf,
    dealTypedPairs: dealTypedPairs,
    ensureCard: ensureCard,
    colParts: colParts,
    placeColumn: placeColumn,
    placeReserve: placeReserve,
    commitReserve: commitReserve,
    setupBattle: setupBattle,
    battleColParts: battleColParts,
    laneNeed: laneNeed,
    OPEN_HOLD: OPEN_HOLD, RESERVE_AUTO: RESERVE_AUTO, RESERVE_TRAVEL: RESERVE_TRAVEL,
    BT: BT,
    makeBattle: makeBattle,
    resetBattle: resetBattle,
    placeBlock: placeBlock,
    blockSlot: blockSlot,
    stepBattle: stepBattle,
    sendLane: sendLane,
    battleArmy: battleArmy,
    battleColumns: battleColumns,
    matchup: matchup,
    simulate: simulate
  };
  return api;
})();
if (typeof module !== 'undefined') module.exports = FP_LOGIC;
