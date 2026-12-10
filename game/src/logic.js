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
  // PACE: the battle is time-stretched by this factor for watching (the game sets b.pace; bots default to 1). The
  // simulation itself is untouched: b.t, every timer, speed and reload are simulation seconds and the game plays one
  // simulation second in PACE real seconds, so a line-up has exactly the same fight, PACE times longer (bots at 1000
  // runs: identical within noise). Two variants are kept for trials, both OFF because each moved the bots' results:
  // RECUT=1 (reloads PACE times shorter, 1/PACE of the chance per shot: more volleys with less damage each; the
  // person-like bot won ~4 points more) and BALL_REAL=1 (cannon balls fly at their natural speed in real time, so they
  // land sooner in simulation time: ~3 points more).
  var DEFAULT_PACE = 1, RECUT = typeof process !== 'undefined' && process.env && process.env.RECUT === '1';
  var BALL_REAL = typeof process !== 'undefined' && process.env && process.env.BALL_REAL === '1';
  function setDefaultPace(k) { DEFAULT_PACE = k > 0 ? k : 1; }
  var MAX_UNITS = 460, MAX_BALLS = 40, MAX_PUFFS = 160, MAX_SLASH = 80;
  var TYPE_IX = { inf: 0, cav: 1, art: 2 };
  var TYPE_OF = ['inf', 'cav', 'art'];

  function makeBattle() {
    var b = { units: [], balls: [], puffs: [], slashes: [], n: 0,
              lanes: [[[], [], [], []], [[], [], [], []]],   // [side][lane] -> unit indices; lane 3 = our reserve
              hold: [[0, 0, 0], [0, 0, 0]],   // [side][lane]: an OPEN block (nobody faces it) holds its ground until t
              reserve: { state: 0, lane: -1, commitT: -1, arriveT: -1, auto: false, n: 0, type: null },
              eres: { state: 0, lane: -1, commitT: -1, arriveT: -1, n: 0, type: null },   // the enemy's reserve
              steps: [], lineup: null, start: [[0, 0, 0], [0, 0, 0]],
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
    if (!(b.pace > 0)) b.pace = DEFAULT_PACE;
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
    b.hold = [[0, 0, 0], [0, 0, 0]];
    var E0 = b.eres; E0.state = 0; E0.lane = -1; E0.commitT = -1; E0.arriveT = -1; E0.n = 0; E0.type = null;
    b.steps.length = 0; b.lineup = null; b.start = [[0, 0, 0], [0, 0, 0]];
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
    // kills by where the killer stood at the start: laneKillsO[killerSide][victim lane][orig], orig 0 front rank,
    // 1 rear rank, 2 reserve, 3 came over from another lane
    b.laneKillsO = [0, 1].map(function () { return [0, 1, 2].map(function () { return [0, 0, 0, 0]; }); });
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
      u.rank = opts && opts.rear ? 1 : 0; u.orig = u.rank; u.flank = 0; u.from = lane;
      u.xr = opts && opts.xr ? opts.xr : 0; u.xt = opts && opts.xt ? opts.xt : type;   // drawing: rows of the rank in front
      u.mil = 0;   // militia (one battle only): tagged after placing, see markMilitia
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
  // Places a column: its front rank, and (two ranks) its rear rank one block-depth + 10 behind it. The same
  // for both sides. The rear rank holds (cannons there fire over the front from the start) until the front is gone.
  function placeColumn(b, side, col, lane) {
    var parts = colParts(col), back = 0, n = 0, xr = 0, xt = null, k = 0;
    for (var p = 0; p < parts.length && k < 2; p++) {
      if (!parts[p] || !(parts[p].n > 0) || !BT[parts[p].type]) continue;
      n += placeBlock(b, side, parts[p].type, parts[p].n, lane,
                      { first: parts[p].first, back: back, rear: k === 1, xr: xr, xt: xt });
      var per = Math.max(1, Math.floor(b.laneW / BT[parts[p].type].spacing));
      back += blockRows(parts[p].type, parts[p].n, b.laneW) + 10;
      xr = Math.ceil(parts[p].n / per); xt = parts[p].type; k++;
    }
    return n;
  }
  // how far behind the front rank a rear rank stands (front block depth + 10), for drawing the line-up
  function rearBack(type, n, laneW) { return BT[type] && n > 0 ? blockRows(type, n, laneW) + 10 : 0; }
  // A reserve: a block that waits (lane 3) until it is sent. Ours waits in the box behind our line; theirs
  // waits off the top of the field (shown in a box at the top of the screen) and comes in from the top edge.
  function placeReserve(b, type, count, side) {
    side = side === 1 ? 1 : 0;
    if (!BT[type] || !(count > 0)) return 0;
    var sp = BT[type].spacing, per = Math.max(1, Math.floor(b.resW / sp)), placed = 0;
    for (var k = 0; k < count && b.n < b.units.length; k++) {
      var u = b.units[b.n++];
      var row = Math.floor(k / per), col = k % per, inRow = Math.min(per, count - row * per);
      u.side = side; u.type = type; u.ti = TYPE_IX[type]; u.hp = BT[type].hp; u.alive = true; u.dead = -1;
      u.flash = 0; u.hx = (col - (inRow - 1) / 2) * sp; u.row = row; u.lane = 3; u.col = 3;
      u.x = b.resX + u.hx; u.y = side ? b.yE - 230 - row * sp : b.resY + row * sp; u.by = u.y; u.sx = u.x; u.sy = u.y;
      u.tgt = -1; u.retgt = 0; u.moving = false; u.dieT = 0; u.arr = 0;
      u.rank = 0; u.orig = 2; u.flank = 0; u.from = 3; u.xr = 0; u.xt = type;
      u.mil = 0;   // militia (one battle only): tagged after placing, see markMilitia
      u.ox = (b.rng() - 0.5) * 26; u.oy = (b.rng() - 0.5) * 14;
      u.cd = type === 'inf' ? BT.inf.reload * 0.5 + b.rng() * 0.1 : type === 'art' ? 0.8 + b.rng() * 0.6 : 0;
      placed++;
    }
    var R = side ? b.eres : b.reserve;
    R.state = placed ? 1 : 0; R.n = placed; R.type = type;
    return placed;
  }
  var RESERVE_TRAVEL = 1.5, RESERVE_AUTO = 7.0, OPEN_HOLD = 3.0;
  // the enemy's reserve: its lane is marked (drum + flag) at ENEMY_RES_AT - ENEMY_RES_TRAVEL, and it joins the
  // lane where they have the smallest share of their starting men still standing at ENEMY_RES_AT (ties: centre)
  var ENEMY_RES_AT = 3.0, ENEMY_RES_TRAVEL = 1.0;
  function weakestLane(b) {
    var live = [0, 0, 0], best = -1, bv = 9, i, l;
    for (i = 0; i < b.n; i++) { var u = b.units[i]; if (u.alive && u.hp > 0 && u.side === 1 && u.col < 3) live[u.col]++; }
    var order = [1, 0, 2];
    for (i = 0; i < 3; i++) {
      l = order[i];
      if (!(b.start[1][l] > 0)) continue;
      var v = live[l] / b.start[1][l];
      if (v < bv - 1e-9) { bv = v; best = l; }
    }
    return best < 0 ? 1 : best;
  }
  function commitEnemyReserve(b) {
    var R = b.eres;
    if (R.state !== 1 || b.over) return false;
    R.state = 2; R.lane = weakestLane(b); R.commitT = b.t; R.arriveT = b.t + ENEMY_RES_TRAVEL;
    for (var i = 0; i < b.n; i++) {
      var u = b.units[i];
      if (!u.alive || u.side !== 1 || u.lane !== 3) continue;
      // from the top edge of the field, above their lane
      u.sx = b.laneX[R.lane] + u.hx * 0.7; u.sy = b.yE - 120 - u.row * BT[u.type].spacing; u.x = u.sx; u.y = u.sy; u.arr = 1;
    }
    return true;
  }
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
  // Lands a reserve (either side) in its lane: in formation if the lane has none of that side, else as a wing
  // beside them. It joins from the side, so it goes for that lane's rear rank first (the flank rule).
  function landReserve(b, side) {
    side = side === 1 ? 1 : 0;
    var R = side ? b.eres : b.reserve, to = R.lane, i, u;
    R.state = 3;
    rebuildLanes(b);
    var mineThere = b.lanes[side][to].length > 0, n = 0;
    if (mineThere) n = sendLane(b, side, 3, to);
    else {
      var cnt = 0;
      for (i = 0; i < b.n; i++) { u = b.units[i]; if (u.alive && u.side === side && u.lane === 3) cnt++; }
      var k = 0;
      for (i = 0; i < b.n; i++) {
        u = b.units[i];
        if (!(u.alive && u.side === side && u.lane === 3)) continue;
        var s = blockSlot(b, side, u.type, k++, cnt);
        u.hx = s.dx; u.row = s.row; u.lane = to; u.moving = true; u.tgt = -1; u.flank = 1; u.rank = 0; n++;
      }
    }
    for (i = 0; i < b.n; i++) { u = b.units[i]; if (u.side === side && u.arr) u.arr = 0; }
    b.laneHad[side][to] += n;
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
      if (u.lane < 3) { b.laneKills[att.side][u.lane][att.ti][u.ti]++; b.laneKillsO[att.side][u.lane][att.orig || 0]++; }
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

  // The flank rule (both sides): troops that joined a lane from the side (a reserve, or the winners of the
  // lane next door) go for that lane's rear rank first while it holds; otherwise the nearest enemy.
  var REAR_LIST = [];
  function targetIn(b, u, list) {
    if (u.flank) {
      REAR_LIST.length = 0;
      for (var j = 0; j < list.length; j++) if (b.units[list[j]].rank === 1) REAR_LIST.push(list[j]);
      if (REAR_LIST.length) return nearestIn(b, u, REAR_LIST);
    }
    return nearestIn(b, u, list);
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
      u.lane = to; u.moving = true; u.tgt = -1; u.row = row; u.rank = 0; u.flank = 1; u.xr = 0; n++;
      if (u.orig !== 2) { u.orig = 3; u.from = from; }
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
      var bs = BT.art.ballSpeed * (BALL_REAL ? (b.pace || 1) : 1);   // a ball flies at its own speed in real time
      ball.alive = true; ball.x = u.x; ball.y = u.y; ball.vx = ux * bs; ball.vy = uy * bs;
      ball.life = (d + 70) / bs; ball.side = u.side; ball.k = 0; ball.owner = u;
      ball.h0 = ball.h1 = ball.h2 = ball.h3 = -1;
      addPuff(b, u.x + ux * 8, u.y + uy * 8, u.side);
      b.events.cannon++;
      return;
    }
  }

  // dt: simulation seconds; fxDt (optional): real seconds for the drawn effects (puffs, slashes, the fallen)
  function stepBattle(b, dt, fxDt) {
    var pk = b.pace || 1, ipk = RECUT ? 1 / pk : 1;
    if (fxDt === undefined) fxDt = dt * pk;
    if (b.over) { fxStep(b, dt, fxDt); return; }
    b.t += dt;
    rebuildLanes(b);
    var s, l, i, j;
    // the reserve: lands when it arrives; goes in by itself at RESERVE_AUTO s, or at once if our line is gone
    var R = b.reserve;
    if (R.state === 2 && b.t >= R.arriveT) { landReserve(b, 0); rebuildLanes(b); }
    var ER = b.eres;
    if (ER.state === 1) {
      var theirLeft = b.lanes[1][0].length + b.lanes[1][1].length + b.lanes[1][2].length;
      if (b.t >= ENEMY_RES_AT - ENEMY_RES_TRAVEL || !theirLeft) commitEnemyReserve(b);
    }
    if (ER.state === 2 && b.t >= ER.arriveT) { landReserve(b, 1); rebuildLanes(b); }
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
          if (b.t < b.hold[s][l]) continue;          // an OPEN block (either side) holds its ground at first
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
    // a rear rank steps up when nobody of its side stands in front of it in that lane any more
    for (s = 0; s < 2; s++) for (l = 0; l < 3; l++) {
      var Ls = b.lanes[s][l], held = 0, front = 0;
      for (j = 0; j < Ls.length; j++) { if (b.units[Ls[j]].rank === 1) held++; else front++; }
      if (!held || front) continue;
      for (j = 0; j < Ls.length; j++) b.units[Ls[j]].rank = 0;
      if (b.steps.length < 8) b.steps.push({ side: s, lane: l, t: b.t });
    }
    var rng = b.rng;
    for (i = 0; i < b.n; i++) {
      var u = b.units[i];
      if (u.flash > 0) u.flash -= fxDt;
      if (!u.alive) continue;
      if (u.lane === 3) {
        if (u.side === 1) {
          // their reserve: in from the top edge, down to the back of its lane (arrives on time)
          if (u.arr && ER.state === 2) {
            var ke = Math.min(1, (b.t - ER.commitT) / ENEMY_RES_TRAVEL);
            var tye = b.yE - 34 - u.row * BT[u.type].spacing;
            u.y = u.sy + (tye - u.sy) * ke;
          }
          continue;
        }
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
      if (u.rank === 1 && u.type !== 'art') {
        // a held rear rank stands at ease behind its front rank (it steps up when the front is gone)
        if (u.cd > 0.3) u.cd -= dt;
        continue;
      }
      if (u.type === 'inf') {
        var P = BT.inf;
        var dxl = tx - u.x;
        if (Math.abs(dxl) > 2) {
          var mv = (u.moving ? P.run : P.speed) * dt;
          u.x += Math.max(-mv, Math.min(mv, dxl));
        } else u.moving = false;
        if (!E.length) continue;
        u.retgt -= dt;
        if (u.tgt < 0 || b.units[u.tgt].hp <= 0 || u.retgt <= 0) { u.tgt = targetIn(b, u, E); u.retgt = 0.3; }
        if (u.tgt < 0) continue;
        var t0 = b.units[u.tgt];
        var dist = Math.abs(t0.y - u.y);           // ranks stay straight: range is measured up the lane
        var reach = P.range + u.row * P.spacing;
        if (dist > reach && !u.moving) u.y += dir * P.speed * dt;
        u.cd -= dt;
        if (u.cd <= 0 && dist <= reach && !u.moving) {
          // pick a target among those in range (spread the fire), else the nearest
          var tg = t0;
          for (j = 0; j < 3 && !(u.flank && t0.rank === 1); j++) {
            var c = b.units[E[Math.floor(rng() * E.length)]];
            if (c.hp > 0 && Math.abs(c.y - u.y) <= reach) { tg = c; break; }
          }
          addPuff(b, u.x, u.y + dir * 5, u.side);
          b.events.volley++;
          var MD = b.mods && b.mods[u.side];
          var ph = P.hit[tg.type] * ipk;
          if (MD) ph *= (MD.infHit || 1) * (tg.type === 'cav' ? MD.infVsCav || 1 : 1);
          if (rng() < ph) damage(b, u, tg, 1);
          u.cd = (P.reload + rng() * 0.08) * ipk;
          if (MD && MD.infReload) u.cd *= MD.infReload;
        } else if (u.cd < 0) u.cd = 0;
      } else if (u.type === 'cav') {
        var C = BT.cav;
        if (b.t < C.wait || !E.length) {
          var dx0 = tx - u.x;
          if (Math.abs(dx0) > 2) u.x += Math.max(-C.run * dt, Math.min(C.run * dt, dx0));
          continue;
        }
        u.retgt -= dt;
        if (u.tgt < 0 || b.units[u.tgt].hp <= 0 || u.retgt <= 0) { u.tgt = targetIn(b, u, E); u.retgt = 0.4; }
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
            var MC = b.mods && b.mods[u.side], pc = C.hit[e.type] * ipk;
            if (MC && e.type === 'art' && MC.cavVsArt) pc *= MC.cavVsArt;
            if (MC && MC.cavHit) pc *= MC.cavHit;
            if (rng() < pc) { damage(b, u, e, C.dmg[e.type]); addSlash(b, (u.x + e.x) / 2, (u.y + e.y) / 2); }
            u.cd = (C.reload + rng() * 0.1) * ipk;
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
          var fr0 = u.flank ? targetIn(b, u, E) : -1;
          var aim = fr0 >= 0 && b.units[fr0].rank === 1 ? b.units[fr0] : E.length > 3 ? b.units[E[Math.floor(rng() * E.length)]] : ne;
          var bx2 = aim.x - u.x, by2 = aim.y - u.y;
          if (aim.hp <= 0 || bx2 * bx2 + by2 * by2 < A.minRange * A.minRange) aim = ne;
          fireBall(b, u, aim);
          u.cd = (A.reload + rng() * 0.3) * ipk;
          var MA = b.mods && b.mods[u.side];
          if (MA && MA.artReload) u.cd *= MA.artReload;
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
        if (ipk === 1 || rng() < ipk) damage(b, ball.owner, v, BT.art.ballDmg);
        if (ball.k >= 2) b.events.bigHit++;
        var MB = b.mods && b.mods[ball.side];
        if (ball.k >= BT.art.ballKills + (MB && MB.ballKills ? MB.ballKills : 0)) { ball.alive = false; break; }
      }
    }
    fxStep(b, dt, fxDt);
    // end: one side has nobody left (or a long stalemate: the side with more left wins)
    var a0 = 0, a1 = 0;
    for (i = 0; i < b.n; i++) if (b.units[i].alive && b.units[i].hp > 0) { if (b.units[i].side === 0) a0++; else a1++; }
    if (!a0 || !a1 || b.t > 40) {
      b.over = true;
      b.winner = a0 && (!a1 || a0 > a1) ? 0 : 1;
      if (b.t > 40) for (i = 0; i < b.n; i++) if (b.units[i].alive && b.units[i].side !== b.winner) { b.units[i].alive = false; b.units[i].dead = 0; }
    }
  }

  function fxStep(b, dt, fx) {
    var i;
    if (fx === undefined) fx = dt;
    for (i = 0; i < b.n; i++) {
      var u = b.units[i];
      if (u.alive && u.hp <= 0) { u.dieT -= dt; if (u.dieT <= 0) { u.alive = false; u.dead = 0; } }
      if (u.dead >= 0 && u.dead < 5) u.dead += fx;
      if (u.flash > 0 && b.over) u.flash -= fx;
    }
    for (i = 0; i < b.puffs.length; i++) if (b.puffs[i].t >= 0) { b.puffs[i].t += fx; if (b.puffs[i].t > 0.45) b.puffs[i].t = -1; }
    for (i = 0; i < b.slashes.length; i++) if (b.slashes[i].t >= 0) { b.slashes[i].t += fx; if (b.slashes[i].t > 0.25) b.slashes[i].t = -1; }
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

  // ---------- one setup for both sides ----------
  // A side = { cols: [col | null] x3, reserve: { type, n } | null }, col = { type, n } | { parts: [front, rear] }.
  // The enemy of a stage in data: stage.enemy (cols) + stage.enemyReserve.
  function placeSide(b, side, S) {
    for (var l = 0; l < 3; l++) if (S.cols[l]) placeColumn(b, side, S.cols[l], l);
    if (S.reserve && S.reserve.n > 0) placeReserve(b, S.reserve.type, S.reserve.n, side);
  }
  function lineupTypes(S) {
    var out = { front: [null, null, null], rear: [null, null, null], res: S.reserve && S.reserve.n > 0 ? S.reserve.type : null };
    for (var l = 0; l < 3; l++) {
      var P = colParts(S.cols[l]).filter(function (p) { return p && p.n > 0; });
      out.front[l] = P[0] ? P[0].type : null; out.rear[l] = P[1] ? P[1].type : null;
    }
    return out;
  }
  // Enemy first (the game places it at the start of the street), then ours. holds: the OPEN-lane rule (from the
  // reserve streets): a block that nobody faces holds its ground OPEN_HOLD s, on either side.
  function placeEnemy(b, theirs) { placeSide(b, 1, theirs); b.nEnemy = b.n; b.theirs = theirs; }
  function placeOurs(b, mine, holds) {
    b.n = b.nEnemy; b.laneHad[0] = [0, 0, 0]; b.reserve.state = 0; b.reserve.n = 0; b.reserve.type = null;
    placeSide(b, 0, mine);
    for (var s = 0; s < 2; s++) for (var l = 0; l < 3; l++) {
      b.start[s][l] = b.laneHad[s][l];
      b.hold[s][l] = holds && b.laneHad[s][l] && !b.laneHad[1 - s][l] ? OPEN_HOLD : 0;
    }
    b.lineup = [lineupTypes(mine), lineupTypes(b.theirs || { cols: [null, null, null] })];
  }
  // the old line format: lineup[0..2] = type | null per lane, lineup[3] = reserve type; one block per type
  function sideOf(army, lineup, withReserve) {
    var S = { cols: [null, null, null], reserve: null };
    for (var l = 0; l < 3; l++) if (lineup[l] && army[lineup[l]] > 0) S.cols[l] = { type: lineup[l], n: army[lineup[l]] };
    if (withReserve && lineup[3] && army[lineup[3]] > 0) S.reserve = { type: lineup[3], n: army[lineup[3]] };
    return S;
  }
  function enemyOf(enemy) { return enemy && enemy.cols ? enemy : { cols: enemy || [null, null, null], reserve: null }; }
  function setupBattle(b, army, lineup, enemy, withReserve) {
    placeEnemy(b, enemyOf(enemy));
    placeOurs(b, sideOf(army, lineup, withReserve), withReserve);
  }

  // Runs a whole battle without drawing (for tests and bots).
  // mine: a side (see placeSide) or, old style, simulate(army, lineup, enemy, ...) with lineup [type|null] x3 (+ reserve).
  // theirs: a side or [col|null] x3. opts: { reserve (holds), at: s, lane: 0..2 | 'open' | 'need' | 'auto' }.
  function simulateSides(mine, theirs, rng, geom, opts) {
    opts = opts || {};
    var b = makeBattle();
    if (opts.pace > 0) b.pace = opts.pace;
    resetBattle(b, geom, rng);
    b.mods = opts.mods || opts.emods ? [opts.mods || null, opts.emods || null] : null;   // upgrades: each side its own
    var SDT = 1 / (60 * b.pace);   // the game's step: one simulation step per 60 Hz frame
    placeEnemy(b, enemyOf(theirs));
    placeOurs(b, mine, !!opts.reserve);
    if (opts.militia) markMilitia(b, opts.militia);
    var steps = 0, openLane = -1;
    for (var l = 0; l < 3; l++) if (b.hold[1][l] > 0) openLane = l;
    while (!b.over && steps < 5000 * b.pace) {
      if (b.reserve.state === 1 && opts.lane !== undefined && opts.lane !== 'auto' && b.t >= (opts.at || 0)) {
        rebuildLanes(b);
        var to = typeof opts.lane === 'number' ? opts.lane : opts.lane === 'open' ? (openLane >= 0 ? openLane : laneNeed(b, 'need')) : laneNeed(b, 'need');
        if (to >= 0) commitReserve(b, to, false);
      }
      stepBattle(b, SDT); steps++;
    }
    return { winner: b.winner, t: b.t, army: battleArmy(b, 0), enemyLeft: battleColumns(b, 1), kills: b.kills,
             laneFall: b.laneFall.slice(), reserve: { lane: b.reserve.lane, at: b.reserve.commitT, auto: b.reserve.auto },
             eres: { lane: b.eres.lane }, steps: b.steps.slice(), reason: reasonLine(b, b.winner === 0), b: opts.keep ? b : null };
  }
  function simulate(army, lineup, enemy, rng, geom, opts) {
    return simulateSides(sideOf(army, lineup, !!(opts && opts.reserve)), enemy, rng, geom, opts);
  }

  // ---------- why the battle went as it did (one plain line; words Infantry / Cavalry / Cannons only) ----------
  // Built from the first lane decided: won = the first lane we took, lost = the first lane of ours that fell; and
  // who did the most killing there: a front rank, a rear rank (cannons firing over / a second line that stepped
  // up), a reserve, or winners that came over from the lane next door.
  var VERB = { inf: ' shot down ', cav: ' rode down ', art: ' broke ' };
  var PL = { inf: 'infantry', cav: 'cavalry', art: 'cannons' };
  var LANE_AT = ['on the left', 'in the centre', 'on the right'], LANE_NAME = ['left', 'centre', 'right'];
  function reasonLine(b, won, types) {
    if (!b || !b.kills) return '';
    types = types || DEFAULT_TYPES;
    var TI = TYPE_OF, side = won ? 0 : 1, i, a, v;
    var LU = b.lineup || [lineupTypes({ cols: [null, null, null] }), lineupTypes({ cols: [null, null, null] })];
    function top(K) {
      var bestA = -1, bestN = 0;
      for (a = 0; a < 3; a++) { var n = K[a][0] + K[a][1] + K[a][2]; if (n > bestN) { bestN = n; bestA = a; } }
      if (bestA < 0) return null;
      var bestV = 0;
      for (v = 1; v < 3; v++) if (K[bestA][v] > K[bestA][bestV]) bestV = v;
      return { a: TI[bestA], v: TI[bestV] };
    }
    var falls = b.laneFall || [], f = null, g = null;
    for (i = 0; i < falls.length; i++) if (falls[i].side === side) { if (!f) f = falls[i]; else if (!g) g = falls[i]; }
    if (!f) {
      // no lane was decided on its own (the battle ended at once): the lane where this side did the most killing
      var bl = -1, bn = 0;
      for (var q = 0; q < 3; q++) { var KQ = b.laneKills[side][q], nq = 0; for (a = 0; a < 3; a++) nq += KQ[a][0] + KQ[a][1] + KQ[a][2]; if (nq > bn) { bn = nq; bl = q; } }
      if (bl >= 0) f = { lane: bl, t: b.t, side: side };
    }
    var k = f && b.laneKills ? top(b.laneKills[side][f.lane]) : null;
    if (!k) {
      k = top(b.kills[side]);
      if (!k) return '';
      return (won ? 'Your ' : 'Their ') + PL[k.a] + VERB[k.a] + (won ? 'their ' : 'your ') + PL[k.v];
    }
    var L = f.lane, O = b.laneKillsO[side][L], me = LU[side], them = LU[1 - side];
    var oTop = 0;
    for (i = 1; i < 4; i++) if (O[i] > O[oTop]) oTop = i;
    var who = won ? 'Your ' : 'Their ', whose = won ? 'their ' : 'your ';
    // next lane our winners went to (won), for the "then ..." clause
    function thenClause(head, mw) {
      var next = -1;
      for (i = 0; i < b.joins.length; i++) if (b.joins[i].side === 0 && b.joins[i].from === L) { next = b.joins[i].to; break; }
      if (next < 0 && g) next = g.lane;
      return next >= 0 ? head + (mw === 'good' ? ', then the ' : ', then took the ') + LANE_NAME[next] : head + ' ' + LANE_AT[L];
    }
    if (oTop === 2 && me.res) {
      // a reserve did it
      if (won) return thenClause('Your reserve ' + PL[me.res] + ' took their ' + PL[k.v], 'good');
      return 'Their reserve ' + PL[me.res] + ' broke your ' + LANE_NAME[L];
    }
    if (oTop === 1 && me.rear[L]) {
      var rt = me.rear[L], ft = me.front[L];
      if (rt === 'art') return who + 'cannons behind the ' + (ft && ft !== 'art' ? PL[ft] : 'line') + ' broke ' + whose + LANE_NAME[L];
      return won ? 'Your second line held the ' + LANE_NAME[L] : 'Their second line broke your ' + LANE_NAME[L];
    }
    if (oTop === 3) {
      var from = -1;
      for (i = 0; i < b.joins.length; i++) { var j = b.joins[i]; if (j.side === side && j.to === L && j.t <= f.t + 0.01) { from = j.from; break; } }
      if (from >= 0 && from < 3) return who + PL[k.a] + ' from the ' + LANE_NAME[from] + VERB[k.a] + whose + LANE_NAME[L];
    }
    if (won) {
      var mw = matchup(k.a, k.v, types);
      var head = 'Your ' + PL[k.a] + (mw === 'bad' ? ' outnumbered their ' + PL[k.v] : mw === 'even' ? ' beat their ' + PL[k.v] : ' took their ' + PL[k.v]);
      return thenClause(head, mw);
    }
    // lost to their front rank; a two-rank column whose rear also cut in: name both
    var pa = me.front[L], pb = me.rear[L];
    if (pa && pb && pa !== pb && O[1] > 0 && O[0] > 0 && O[1] * 3 >= O[0])
      return 'Their ' + PL[pa] + ' and ' + PL[pb] + ' broke your ' + PL[k.v] + ' ' + LANE_AT[L];
    var ml = matchup(k.v, k.a, types);   // ours against theirs
    if (ml === 'good') return 'Their ' + PL[k.a] + ' outnumbered your ' + PL[k.v] + ' ' + LANE_AT[L];
    if (ml === 'even') return 'Your ' + LANE_NAME[L] + ' gave way to their ' + PL[k.a];
    return 'Their ' + PL[k.a] + VERB[k.a] + 'your ' + PL[k.v] + ' ' + LANE_AT[L];
  }
  var DEFAULT_TYPES = [{ id: 'inf', beats: 'cav' }, { id: 'cav', beats: 'art' }, { id: 'art', beats: 'inf' }];

  // ---------- the battle report (the same figures the result sheet, Town Crier, Victory and Defeated show) ----------
  // Per troop type of OUR side: started (placed in this battle), now (standing at the end), lost, and on a won
  // battle the stragglers who rejoin before the next street: floor(lost * frac) (frac 0.5 = half). Enemy: started
  // and still standing. deaths[t] = soldiers of ours of type t the enemy killed (equals lost unless a 40 s
  // stalemate removed the loser's last men).
  // Militia (the one-battle soldiers of a militia gate): n of our placed Infantry are tagged u.mil, spread evenly over
  // every Infantry piece (front, rear, halves, reserve). They fight exactly like Infantry; the report counts them apart,
  // they give no stragglers and they go home after the battle. Returns how many were tagged.
  function markMilitia(b, n) {
    var list = [], i;
    for (i = 0; i < b.n; i++) { var u = b.units[i]; if (u.side === 0 && u.type === 'inf' && u.alive) list.push(u); }
    n = Math.min(count(n), list.length);
    for (i = 0; i < list.length; i++) list[i].mil = Math.floor((i + 1) * n / list.length) > Math.floor(i * n / list.length) ? 1 : 0;
    return n;
  }
  function battleReport(b, frac) {
    frac = typeof frac === 'number' ? frac : 0.5;
    var won = b.winner === 0, i, u;
    var R = { won: won, rows: [], start: 0, now: 0, lost: 0, back: 0, enemyStart: 0, enemyLeft: 0, deaths: { inf: 0, cav: 0, art: 0 },
              mil: { start: 0, now: 0, lost: 0 } };
    var st = { inf: 0, cav: 0, art: 0 }, nw = { inf: 0, cav: 0, art: 0 };
    for (i = 0; i < b.n; i++) {
      u = b.units[i];
      if (u.side === 0 && u.mil) { R.mil.start++; if (u.alive && u.hp > 0) R.mil.now++; else R.mil.lost++; }
      else if (u.side === 0) { st[u.type]++; if (u.alive && u.hp > 0) nw[u.type]++; }
      else { R.enemyStart++; if (u.alive && u.hp > 0) R.enemyLeft++; }
    }
    for (var a = 0; a < 3; a++) for (var v = 0; v < 3; v++) R.deaths[TYPE_OF[v]] += b.kills ? b.kills[1][a][v] : 0;
    for (i = 0; i < 3; i++) {
      var t = TYPE_OF[i], lost = st[t] - nw[t], back = won ? Math.floor(lost * frac) : 0;
      R.rows.push({ type: t, start: st[t], now: nw[t], lost: lost, back: back, after: nw[t] + back });
      R.start += st[t]; R.now += nw[t]; R.lost += lost; R.back += back;
    }
    return R;
  }
  // the army that marches on after a won battle: the standing men plus the stragglers
  function armyAfter(report) {
    var out = { inf: 0, cav: 0, art: 0 };
    for (var i = 0; i < report.rows.length; i++) out[report.rows[i].type] = report.rows[i].after;
    return out;
  }

  // ---------- the line-up as slots (shared by the game, the "Show me" / "Suggest" helper and the bots) ----------
  // slots[7]: 0-2 the front of each lane, 3 the reserve, 4-6 the rear of each lane; each { type, n, half } | null.
  function cloneSlots(s) { return s.map(function (p) { return p ? { type: p.type, n: p.n, half: !!p.half } : null; }); }
  function piecesOfType(s, t) { var c = 0; for (var i = 0; i < s.length; i++) if (s[i] && s[i].type === t) c++; return c; }
  // a rear piece with nobody in front of it moves up to the front; returns the lanes that moved
  function normalizeSlots(s) {
    var moved = [];
    for (var l = 0; l < 3; l++) if (!s[l] && s[4 + l]) { s[l] = s[4 + l]; s[4 + l] = null; moved.push(l); }
    return moved;
  }
  function swapSlotsPure(s, a, b) { var t = s[a]; s[a] = s[b]; s[b] = t; return normalizeSlots(s); }
  // where the second half goes when the piece in slot i splits: the rear slot of its lane, else the nearest empty
  // front, else a rear slot behind another front, else the reserve (res: reserve streets). -1 if nowhere.
  function splitDest(s, i, res) {
    var l = i < 3 ? i : i >= 4 ? i - 4 : -1, cand = [], k;
    if (l >= 0 && i < 3) cand.push(4 + l);
    var c = l < 0 ? 1 : l;
    var lanes = [0, 1, 2].sort(function (x, y) { return Math.abs(x - c) - Math.abs(y - c) || Math.abs(x - 1) - Math.abs(y - 1); });
    for (k = 0; k < 3; k++) if (lanes[k] !== l || i >= 4) cand.push(lanes[k]);
    for (k = 0; k < 3; k++) if (lanes[k] !== l && s[lanes[k]]) cand.push(4 + lanes[k]);
    if (res) cand.push(3);
    for (k = 0; k < cand.length; k++) if (cand[k] !== i && !s[cand[k]]) return cand[k];
    return -1;
  }
  function canSplit(s, i) { var P = s[i]; return !!P && !P.half && P.n >= 2 && piecesOfType(s, P.type) === 1; }
  // splits the piece in slot i (once per type): the bigger half stays, the other goes to splitDest. Returns the slot.
  function splitPure(s, i, res) {
    if (!canSplit(s, i)) return -1;
    var to = splitDest(s, i, res);
    if (to < 0) return -1;
    var P = s[i], hi = Math.ceil(P.n / 2);
    s[i] = { type: P.type, n: hi, half: true };
    s[to] = { type: P.type, n: P.n - hi, half: true };
    normalizeSlots(s);
    return to;
  }
  // rejoins the two halves of the type in slot i, into slot i. Returns the slot the other half left, or -1.
  function joinPure(s, i) {
    var P = s[i];
    if (!P || !P.half) return -1;
    for (var j = 0; j < s.length; j++) if (j !== i && s[j] && s[j].type === P.type) {
      s[i] = { type: P.type, n: P.n + s[j].n, half: false }; s[j] = null;
      normalizeSlots(s);
      return j;
    }
    return -1;
  }
  function sideOfSlots(s, res) {
    var S = { cols: [null, null, null], reserve: null };
    for (var l = 0; l < 3; l++) {
      var f = s[l], r = s[4 + l];
      if (f && r) S.cols[l] = { parts: [{ type: f.type, n: f.n }, { type: r.type, n: r.n }] };
      else if (f || r) S.cols[l] = { type: (f || r).type, n: (f || r).n };
    }
    if (res && s[3]) S.reserve = { type: s[3].type, n: s[3].n };
    return S;
  }

  // ---------- reading the line by its markers (what the screen shows; no simulation) ----------
  // enemy: [col | null] x3 (col = { type, n } or { parts }). Per lane with an enemy: the front seal (STRONG +3,
  // EVEN 0, WEAK -3, OPEN -4), the "what follows" seal (+-1.5), the outnumbered cue (-2), cannons behind a front of
  // another type (+1.5: they fire over it), and a small size term; lanes weigh by how many men they hold.
  function markScore(s, enemy, types) {
    types = types || DEFAULT_TYPES;
    var ew = [0, 0, 0], maxW = 0, l, sc = 0, p;
    for (l = 0; l < 3; l++) { var P = colParts(enemy[l]); for (p = 0; p < P.length; p++) ew[l] += P[p].n * WORTH[P[p].type]; maxW = Math.max(maxW, ew[l]); }
    var MS = { good: 3, even: 0, bad: -3 };
    for (l = 0; l < 3; l++) {
      var E = colParts(enemy[l]), f = s[l], r = s[4 + l];
      if (!E.length) { continue; }
      var wgt = 0.5 + ew[l] / (maxW || 1), ls = 0;
      if (!f) { sc += -4 * wgt; continue; }
      var tf = E[0].type, tr = E[1] ? E[1].type : null, m = matchup(f.type, tf, types);
      ls += MS[m] || 0;
      if (r || tr) ls += (MS[matchup((r || f).type, tr || tf, types)] || 0) * 0.5;
      var mw = f.n * WORTH[f.type] + (r ? r.n * WORTH[r.type] : 0);
      if (ew[l] >= 2 * mw) ls -= 2;
      if (r && r.type === 'art' && f.type !== 'art') ls += 1.5;
      ls += 1.5 * Math.min(1.5, mw * (m === 'good' ? 1.6 : m === 'bad' ? 0.6 : 1) / (ew[l] || 1));
      sc += ls * wgt;
    }
    if (s[3]) sc += 0.5;
    return sc;
  }
  // The helper's reading of a line: the same matchups, weighed by the counts the player sees (no simulation).
  // Per lane, our men's worth times how well each piece fares against what it faces (STRONG x2, EVEN x1, WEAK x0.5;
  // cannons behind a front rank count at once, a second line of Infantry / Cavalry at 0.8), against theirs the same
  // way; a lane scores the log of the ratio (capped), weighted by the men in it. Our reserve and a free block join
  // the worst lane; their reserve joins the lane where they do best. An uncovered enemy lane is a big minus.
  // How many of type b that n of type a can beat in one lane, from one-lane duels of this simulation
  // (n of 5..40): a power law per pair, E = c * n^k (the triangle is far from linear: big batteries are strong,
  // Infantry beats Cavalry only by a little, a few riders scatter many guns).
  var BEAT = { art: { inf: [1.48, 1.24], cav: [0.05, 1.87], art: [1, 1] },
               cav: { art: [11.7, 0.31], inf: [1.07, 1.07], cav: [1, 1] },
               inf: { cav: [0.52, 1.09], art: [0.47, 0.9], inf: [1, 1] } };
  function beats(a, n, b) { var q = BEAT[a][b]; return n > 0 ? q[0] * Math.pow(n, q[1]) : 0; }
  // a lane: (front f, rear r) against (front ef, rear er): our capacity against their front type over their size
  // in that type, and the same the other way; the lane scores the log of the two ratios (geometric mean)
  function laneForce(f, r, ef, er) {
    if (!f) return 0;
    var cap = beats(f.type, f.n, ef.type) + (r ? (r.type === 'art' ? 1 : 0.8) * beats(r.type, r.n, (r.type === 'art' ? ef : er || ef).type) : 0);
    var size = ef.n + (er ? er.n * WORTH[er.type] / WORTH[ef.type] : 0);
    return cap / Math.max(1, size);
  }
  function estScore(s, enemy, types, eres) {
    types = types || DEFAULT_TYPES;
    var ours = [0, 0, 0], theirs = [0, 0, 0], raw = [0, 0, 0], maxRaw = 0, l, sc = 0, free = 0, open = 0;
    for (l = 0; l < 3; l++) {
      var E = colParts(enemy[l]).filter(function (p) { return p && p.n > 0; }), f = s[l], r = s[4 + l];
      for (var p = 0; p < E.length; p++) raw[l] += E[p].n * WORTH[E[p].type];
      maxRaw = Math.max(maxRaw, raw[l]);
      if (!E.length) { if (f) free += f.n * WORTH[f.type] + (r ? r.n * WORTH[r.type] : 0); ours[l] = -1; continue; }
      if (!f) { open++; ours[l] = 0; theirs[l] = raw[l]; continue; }
      ours[l] = laneForce(f, r, E[0], E[1]);
      theirs[l] = laneForce(E[0], E[1], f, r);
      // a small front rank before a bigger second line goes down first and leaves the second line to fight alone
      if (r && r.type !== 'art' && f.n * WORTH[f.type] < 0.6 * r.n * WORTH[r.type]) ours[l] *= 0.6;
      if (f.n * WORTH[f.type] < 0.3 * raw[l]) ours[l] *= 0.7;
    }
    function ratio(i) { return ours[i] / Math.max(1, theirs[i]); }
    function worst() { var b = -1; for (var i = 0; i < 3; i++) if (ours[i] > 0 && (b < 0 || ratio(i) < ratio(b))) b = i; return b; }
    function best() { var b = -1; for (var i = 0; i < 3; i++) if (ours[i] > 0 && (b < 0 || ratio(i) > ratio(b))) b = i; return b; }
    var w;
    // joiners add to a lane's ratio in proportion to what they could beat there on their own
    if (eres && eres.n > 0 && (w = best()) >= 0) theirs[w] += 0.8 * laneForce(eres, null, s[w], null);
    if (s[3] && (w = worst()) >= 0) ours[w] += 0.8 * laneForce(s[3], null, colParts(enemy[w])[0], colParts(enemy[w])[1]);
    if (free && (w = worst()) >= 0) ours[w] += free * 0.6 / Math.max(1, raw[w]);
    for (l = 0; l < 3; l++) {
      if (ours[l] < 0 || !raw[l]) continue;
      var wgt = 0.5 + raw[l] / (maxRaw || 1);
      // a lane is won or lost (a steep curve around even), and a big win frees men to help the next lane
      var lr = ours[l] <= 0 ? -4 : 0.5 * Math.log(ours[l] / Math.max(0.01, theirs[l]));
      var pw = 1 / (1 + Math.exp(-4 * lr));
      sc += wgt * ((2 * pw - 1) * 1.5 + 0.3 * Math.max(-1.5, Math.min(1.5, lr)));
    }
    return sc - open * 1.5;
  }
  // every placement of the pieces of `army` the player can make (each type whole or, if allowed, split once;
  // a rear slot only behind a front; the reserve if res): calls fn(slots)
  function eachLine(army, res, deep, maxSplits, fn) {
    var T = TYPE_OF.filter(function (t) { return army[t] > 0; });
    var slotsAll = [0, 1, 2].concat(res ? [3] : []).concat(deep ? [4, 5, 6] : []);
    for (var mask = 0; mask < (1 << T.length); mask++) {
      var nsp = 0, pieces = [], k;
      for (k = 0; k < T.length; k++) {
        var n = army[T[k]];
        if (mask & (1 << k)) { if (!deep || n < 8) { nsp = 99; break; } nsp++; var hi = Math.ceil(n / 2); pieces.push({ type: T[k], n: hi, half: true }, { type: T[k], n: n - hi, half: true }); }
        else pieces.push({ type: T[k], n: n, half: false });
      }
      if (nsp > maxSplits) continue;
      var cur = [null, null, null, null, null, null, null];
      (function place(i) {
        if (i === pieces.length) {
          for (var q = 0; q < 3; q++) if (cur[4 + q] && !cur[q]) return;
          fn(cur); return;
        }
        for (var j = 0; j < slotsAll.length; j++) {
          var sl = slotsAll[j];
          if (cur[sl]) continue;
          // the two halves of a type are interchangeable only when equal
          cur[sl] = pieces[i]; place(i + 1); cur[sl] = null;
        }
      })(0);
    }
  }
  // the main seals a line shows: how many lanes are STRONG and how many WEAK or OPEN
  function seals(c, enemy, types) {
    var out = { strong: 0, weak: 0 };
    for (var l = 0; l < 3; l++) {
      var E = colParts(enemy[l]);
      if (!E.length) continue;
      if (!c[l]) { out.weak++; continue; }
      var m = matchup(c[l].type, E[0].type, types || DEFAULT_TYPES);
      if (m === 'good') out.strong++; else if (m === 'bad') out.weak++;
    }
    return out;
  }
  // a line that shows both tools plainly: a type split across two lanes (or a lane and the reserve), and a second
  // rank of another type than its front
  function teachable(c) {
    var halves = [], rear = false, i;
    for (i = 0; i < 7; i++) if (c[i] && c[i].half) halves.push(i < 3 ? i : i === 3 ? 3 : i - 4);
    for (i = 0; i < 3; i++) if (c[4 + i] && c[i] && c[4 + i].type !== c[i].type) rear = true;
    return halves.length === 2 && halves[0] !== halves[1] && rear;
  }
  // the best line by its markers. opts: { res, deep, maxSplits (0: whole blocks only), from (slots, to prefer
  // fewer moves) }. Returns slots.
  function markerLine(army, enemy, opts, types) {
    opts = opts || {};
    var best = null, bs = -1e9, from = opts.from, fromSeals = from && opts.est ? seals(from, enemy, types) : null;
    var keepWhole = {};
    if (fromSeals) {
      var big = null;
      for (var fz = 0; fz < 7; fz++) { var fp = from[fz]; if (!fp || fp.half) continue; if (!big || fp.n * WORTH[fp.type] > big.n * WORTH[big.type]) big = fp;
        if (fz < 3 && colParts(enemy[fz]).length && matchup(fp.type, colParts(enemy[fz])[0].type, types || DEFAULT_TYPES) === 'good') keepWhole[fp.type] = true; }
      if (big) keepWhole[big.type] = true;
    }
    eachLine(army, !!opts.res, !!opts.deep, opts.maxSplits || 0, function (cur) {
      // teach: only lines that use a split and a second rank (the first "Show me" shows both controls)
      if (opts.teach && !teachable(cur)) return;
      // the helper never shows the player a line with fewer STRONG or more WEAK seals than the one they have
      if (fromSeals && !opts.teach) { var cs = seals(cur, enemy, types); if (cs.weak > fromSeals.weak || cs.strong < fromSeals.strong) return;
        // and it changes a line only to fix a WEAK / OPEN lane or to use the two-rank tools (a split, a second rank)
        if (cs.weak === fromSeals.weak && !cur.some(function (p, ix) { return p && (p.half || ix >= 4); })) return; }
      // nor breaks up the hammer: the biggest block, or a block that already stands STRONG at the front
      if (fromSeals && !opts.teach) for (var hz = 0; hz < 7; hz++) if (cur[hz] && cur[hz].half && keepWhole[cur[hz].type]) return;
      var sc = opts.est ? estScore(cur, enemy, types, opts.eres) : markScore(cur, enemy, types);
      if (from) for (var i = 0; i < 7; i++) { var a = cur[i], b = from[i]; if (!(a && b && a.type === b.type && a.n === b.n) && (a || b)) sc -= 0.15; }
      if (sc > bs + 1e-9) { bs = sc; best = cloneSlots(cur); }
    });
    return best;
  }
  // "Show me" / "Suggest": the moves that take the line `slots` to the best line by its markers (one split at most),
  // as the player would make them: [{ kind: 'join' | 'split', slot } | { kind: 'move', from, to }]. Every step uses
  // only the player's rules (split once per type, two ranks, one reserve piece). Returns { ops, slots: final }.
  var SUGGEST_MARGIN = 0.75;
  // The helper's rule (Show me and Suggest): first fix WEAK or OPEN lanes by swapping whole blocks by their seals;
  // then split the Cannons, one half where they stand and the other in the second rank behind your biggest front
  // block of another type, where it fires over that block. (Checked against the battle in the bot harness, it
  // does better than the whole-block line on streets 5 and 6; it is chosen by the seals and the counts, without
  // running a battle.) Returns the line, or null when there is nothing to change.
  var GUN_SPLIT_MIN = 6;
  function gunsBehind(slots, enemy, res, types) {
    var army = { inf: 0, cav: 0, art: 0 }, i, l;
    for (i = 0; i < slots.length; i++) if (slots[i]) army[slots[i].type] += slots[i].n;
    var T = cloneSlots(slots), fs = seals(T, enemy, types), changed = false;
    // (a line with a split is first made whole again, so the plan starts from whole blocks)
    for (i = 0; i < 7; i++) if (T[i] && T[i].half) joinPure(T, i);
    if (fs.weak || T.some(function (p, ix) { return p && !p.half && ix >= 4; })) {
      var m = markerLine(army, enemy, { res: res }, types), ms = m ? seals(m, enemy, types) : null;
      if (m && (ms.weak < fs.weak || (ms.weak === fs.weak && ms.strong > fs.strong))) { T = m; changed = true; }
    }
    var whole = cloneSlots(T);
    var g = -1;
    for (i = 0; i < 7; i++) if (T[i] && T[i].type === 'art') g = g < 0 ? i : 99;
    // the guns' piece must be whole, big enough to halve, and standing in a front facing them or in the reserve
    var ok = g >= 0 && g !== 99 && !T[g].half && T[g].n >= GUN_SPLIT_MIN && (g === 3 || (g < 3 && colParts(enemy[g]).length));
    var host = -1;
    if (ok) for (l = 0; l < 3; l++) if (l !== g && T[l] && T[l].type !== 'art' && !T[4 + l] && colParts(enemy[l]).length &&
                                     (host < 0 || T[l].n * WORTH[T[l].type] > T[host].n * WORTH[T[host].type])) host = l;
    if (ok && host >= 0) {
      var hi = Math.ceil(T[g].n / 2);
      T[4 + host] = { type: 'art', n: T[g].n - hi, half: true };
      T[g] = { type: 'art', n: hi, half: true };
      changed = true;
    }
    return changed ? { whole: whole, line: T, gun: ok && host >= 0 ? { at: g, to: 4 + host } : null } : null;
  }
  // "Show me" / "Suggest": the moves that take the line `slots` to the helper's line, as the player would make
  // them: [{ kind: 'join' | 'split', slot } | { kind: 'move', from, to }]: halves are joined first, whole blocks
  // dragged to their lanes, then the Cannons split and their second half dragged into the second rank. Every step
  // uses only the player's rules (split once per type, two ranks, one reserve piece). Returns { ops, slots: final }.
  function suggestLine(slots, enemy, res, types, eres, teach) {
    var S = cloneSlots(slots), ops = [], i;
    var plan = gunsBehind(slots, enemy, res, types);
    if (!plan) return { ops: ops, slots: S };
    for (i = 0; i < 7; i++) if (S[i] && S[i].half) { ops.push({ kind: 'join', slot: i }); joinPure(S, i); }
    movesTo(S, plan.whole, ops);
    if (plan.gun) {
      var g = -1;
      for (i = 0; i < 7; i++) if (S[i] && S[i].type === 'art') g = i;
      if (g >= 0) {
        ops.push({ kind: 'split', slot: g });
        var at = splitPure(S, g, res);
        if (at >= 0 && at !== plan.gun.to) { ops.push({ kind: 'move', from: at, to: plan.gun.to }); swapSlotsPure(S, at, plan.gun.to); }
      }
    }
    return { ops: ops, slots: S };
  }
  // drags (swaps) that take S to target, fronts first, then rears, then the reserve; appends to ops
  function movesTo(S, target, ops) {
    var lock = [false, false, false, false, false, false, false], order = [0, 1, 2, 4, 5, 6, 3], i;
    for (var o = 0; o < order.length; o++) {
      var j = order[o], want = target[j];
      if (!want) continue;
      var at = -1;
      for (i = 0; i < 7; i++) if (!lock[i] && S[i] && S[i].type === want.type && S[i].n === want.n) { at = i; if (i === j) break; }
      if (at < 0) continue;
      if (at !== j) { ops.push({ kind: 'move', from: at, to: j }); swapSlotsPure(S, at, j); }
      lock[j] = true;
    }
  }


  // ---------- campaigns, gate kinds and upgrades (data in FP_DATA; one code path for the game and the bots) ----------
  // A campaign is data: FP_DATA.campaigns[] { id, stages, startArmy, starterDeck, featured, music, ... }. Applying one
  // swaps those into the live data object (FP_DATA.stages etc.), so the rest of the game and the bots read the same
  // fields as before. Williamsburg is the first entry and points at the original arrays: applying it restores them.
  function findCampaign(D, id) {
    var C = (D && D.campaigns) || [];
    for (var i = 0; i < C.length; i++) if (C[i].id === id) return C[i];
    return null;
  }
  function upgradeById(D, id) {
    var U = (D && D.upgrades) || [];
    for (var i = 0; i < U.length; i++) if (U[i].id === id) return U[i];
    return null;
  }
  // the battle modifiers of a set of upgrade ids (null when none changes the battle): see FP_DATA.upgrades[].mods
  function upgradeMods(D, ids) {
    var M = null;
    for (var i = 0; ids && i < ids.length; i++) {
      var u = upgradeById(D, ids[i]);
      if (!u || !u.mods) continue;
      M = M || {};
      for (var k in u.mods) if (Object.prototype.hasOwnProperty.call(u.mods, k)) {
        var v = u.mods[k];
        if (k === 'ballKills') M[k] = (M[k] || 0) + v; else M[k] = (M[k] || 1) * v;
      }
    }
    return M;
  }
  // gate kinds open in a campaign: its featured kind, plus those unlocked by campaigns won (never in the tutorial)
  function kindsFor(camp, unlocked) {
    var out = [];
    if (!camp || camp.tutorial) return out;
    if (camp.featured) out.push(camp.featured);
    for (var i = 0; unlocked && i < unlocked.length; i++) if (out.indexOf(unlocked[i]) < 0) out.push(unlocked[i]);
    return out;
  }
  // the draft pool (card ids, data order): Williamsburg = draft cards with no set (as always); a campaign = its own
  // draft cards plus the draft cards of every gate kind open in it
  function draftPoolOf(D, camp, kinds) {
    var out = [], cs = D.cards || [];
    for (var i = 0; i < cs.length; i++) {
      var c = cs[i];
      if (!c.draft) continue;
      if (!camp || camp.tutorial) { if (!c.set) out.push(c.id); continue; }
      if (c.set === camp.id || (kinds && kinds.indexOf(c.set) >= 0)) out.push(c.id);
    }
    return out;
  }
  // progress: { won: { id: true }, upgrades: [ids], kinds: [kind ids] }
  function applyCampaign(D, id, progress) {
    if (!D._base) D._base = { stages: D.stages, startArmy: D.startArmy, starterDeck: D.starterDeck, stragglers: D.stragglers,
                              scoutCost: D.scoutCost, streets: D.music && D.music.streets,
                              minI: D.music && D.music.streetMinIntensity, title: D.music && D.music.title };
    var B = D._base, camp = findCampaign(D, id) || findCampaign(D, 'williamsburg');
    var P = progress || {}, ups = camp && !camp.tutorial ? (P.upgrades || []) : [];
    var kinds = kindsFor(camp, P.kinds || []);
    D.campaign = camp;
    D.stages = camp && camp.stages ? camp.stages : B.stages;
    D.startArmy = camp && camp.startArmy ? camp.startArmy : B.startArmy;
    D.starterDeck = camp && camp.starterDeck ? camp.starterDeck : B.starterDeck;
    D.stragglers = B.stragglers; D.scoutCost = B.scoutCost; D.noFog = false;
    if (D.music) {
      D.music.streets = camp && camp.tunes ? camp.tunes : B.streets;
      D.music.streetMinIntensity = camp && camp.minIntensity ? camp.minIntensity : B.minI;
    }
    D.draftPool = draftPoolOf(D, camp, kinds);
    D.kindsOpen = kinds;
    D.upgradesOn = ups.slice();
    D.mods = upgradeMods(D, ups);
    // the enemy's own upgrades (tier 2 and Yorktown): from the same list, battle numbers only
    D.enemyUpgrades = camp && camp.enemyUpgrades ? camp.enemyUpgrades.slice() : [];
    D.emods = upgradeMods(D, D.enemyUpgrades);
    // the upgrades that are numbers outside the battle
    var sa = {}, k;
    for (k in D.startArmy) if (Object.prototype.hasOwnProperty.call(D.startArmy, k)) sa[k] = D.startArmy[k];
    for (var i = 0; i < ups.length; i++) {
      var u = upgradeById(D, ups[i]);
      if (!u) continue;
      if (u.stragglers) D.stragglers = u.stragglers;
      if (u.scoutCost !== undefined) D.scoutCost = u.scoutCost;
      if (u.noFog) D.noFog = true;
      if (u.startAdd) for (k in u.startAdd) sa[k] = (sa[k] || 0) + u.startAdd[k];
    }
    if (ups.length) D.startArmy = sa;
    return camp;
  }
  // a stage stands two deep (rear slots, splitting): data flag `deep`, else from street 5 (Williamsburg)
  function stageDeep(st, index) { return st && st.deep !== undefined ? !!st.deep : index >= 4; }

  // Gate kinds. plus (default): +value of unit. trade: pay `pay` of `from` for `value` of unit (pro rata if short; never
  // below zero). risk: odds [a, b] = a in b to gain `value`, else lose `lose` (not below zero). mult: unit times
  // `factor`, gaining at most `cap`. roll (risk only) is a number in [0, 1).
  // rally: +value to the fewest troop type (ties: Infantry, Cavalry, Cannons). muster: +per for every gate already passed
  // on this place (passed = that count). militia: +value of unit for ONE battle: out.militia, the army is unchanged
  // (the caller keeps them apart; they go home after the next battle).
  function fewestType(army) {
    var best = TYPE_OF[0];
    for (var i = 1; i < 3; i++) if (((army && army[TYPE_OF[i]]) || 0) < ((army && army[best]) || 0)) best = TYPE_OF[i];
    return best;
  }
  function gateValue(card, passed) {
    var k = card.kind;
    if (k === 'muster') return count(card.per || 2) * count(passed);
    return count(card.value);
  }
  function gateUnit(card, army) { return card.kind === 'rally' ? fewestType(army) : card.unit; }
  function gateResult(army, card, roll, passed) {
    var k = card.kind || 'plus', u = gateUnit(card, army), a = copyArmy(army), before = a[u] || 0;
    var out = { kind: k, unit: u, gained: 0, from: card.from || null, paid: 0, lost: 0, win: true, army: a, militia: 0 };
    if (k === 'militia') { out.militia = count(card.value); out.gained = out.militia; return out; }
    if (k === 'rally' || k === 'muster') { a = addUnits(a, u, gateValue(card, passed)); out.gained = Math.max(0, (a[u] || 0) - before); out.army = a; return out; }
    if (k === 'trade') {
      var have = a[card.from] || 0, paid = Math.min(have, count(card.pay));
      var got = paid >= card.pay ? count(card.value) : Math.round(count(card.value) * paid / Math.max(1, card.pay));
      a[card.from] = have - paid; out.paid = paid;
      a = addUnits(a, u, got);
    } else if (k === 'risk') {
      var o = card.odds || [1, 2];
      out.win = num(roll, 0) < o[0] / o[1];
      if (out.win) a = addUnits(a, u, card.value);
      else { var l = Math.min(before, count(card.lose)); a[u] = before - l; out.lost = l; }
    } else if (k === 'mult') {
      a = addUnits(a, u, Math.min(count(card.cap), before * (Math.max(1, card.factor || 2) - 1)));
    } else a = addUnits(a, u, card.value);
    out.gained = Math.max(0, (a[u] || 0) - before);
    out.army = a;
    return out;
  }
  // expected { gain (of card.unit), cost (soldiers of card.from or of the unit lost) } for an army (bots, helpers)
  function gateEV(army, card, passed) {
    var k = card.kind || 'plus', have = (army && army[card.unit]) || 0;
    if (k === 'rally') return { gain: card.value, cost: 0, costType: null, unit: fewestType(army) };
    if (k === 'muster') return { gain: gateValue(card, passed), cost: 0, costType: null };
    if (k === 'militia') return { gain: card.value * 0.5, cost: 0, costType: null };   // one battle only: worth about half
    if (k === 'trade') { var h = (army && army[card.from]) || 0, p = Math.min(h, card.pay);
      return { gain: p >= card.pay ? card.value : Math.round(card.value * p / Math.max(1, card.pay)), cost: p, costType: card.from }; }
    if (k === 'risk') { var q = card.odds[0] / card.odds[1]; return { gain: q * card.value - (1 - q) * Math.min(have, card.lose), cost: 0, costType: null }; }
    if (k === 'mult') return { gain: Math.min(card.cap, have * ((card.factor || 2) - 1)), cost: 0, costType: null };
    return { gain: card.value, cost: 0, costType: null };
  }
  // the words of a gate: big (at most four characters, on the board with the troop icon), small (under it), line
  // (the draft card's sentence). names: { inf: 'Infantry', ... }
  function gateWords(card, names) {
    var N = function (t) { return (names && names[t]) || t; }, k = card.kind || 'plus', u = N(card.unit);
    if (k === 'trade') return { big: '+' + card.value, small: '−' + card.pay + ' ' + N(card.from),
                                line: 'A −' + card.pay + ' ' + N(card.from) + ' +' + card.value + ' ' + u + ' gate' };
    if (k === 'risk') { var o = card.odds[0] + ' in ' + card.odds[1], r = (card.odds[1] - card.odds[0]) + ' in ' + card.odds[1];
      return { big: '+' + card.value, small: o + ' · else −' + card.lose,
               line: 'A risk gate: ' + o + ' +' + card.value + ' ' + u + ', ' + r + ' −' + card.lose }; }
    if (k === 'mult') return { big: 'x' + (card.factor || 2), small: 'up to +' + card.cap,
                               line: 'A x' + (card.factor || 2) + ' ' + u + ' gate (up to +' + card.cap + ')' };
    if (k === 'rally') return { big: '+' + card.value, small: 'to your fewest',
                                line: 'A rally gate: +' + card.value + ' to your fewest troop type' };
    if (k === 'muster') return { big: '+' + (card.per || 2) + '/gate', small: '+' + (card.per || 2) + ' per gate passed',
                                 line: 'A muster gate: +' + (card.per || 2) + ' ' + u + ' for every gate passed on this place' };
    if (k === 'militia') return { big: '+' + card.value, small: 'one battle',
                                  line: 'A militia gate: +' + card.value + ' ' + u + ', for one battle' };
    return { big: '+' + card.value, small: '', line: 'A +' + card.value + ' ' + u + ' gate' + (card.french ? ' (French allies)' : '') };
  }
  // no row holds two risk gates: a pair dealt with two is given, in place of its second, a deck card that is not a risk
  // gate and of another troop type (rng is only drawn when a pair needs it, so decks without risk gates deal as before)
  function noTwoRisks(pairs, deck, cardOf, rng) {
    if (typeof rng !== 'function') rng = Math.random;
    for (var i = 0; i < pairs.length; i++) {
      var A = cardOf(pairs[i][0]), B = cardOf(pairs[i][1]);
      if (!A || !B || A.kind !== 'risk' || B.kind !== 'risk') continue;
      var keep = A.id === B.id || rng() < 0.5 ? 0 : 1, K = keep ? B : A, pool = [];
      for (var j = 0; j < deck.length; j++) { var c = cardOf(deck[j]); if (c && c.kind !== 'risk' && c.unit !== K.unit) pool.push(deck[j]); }
      if (!pool.length) for (j = 0; j < deck.length; j++) { c = cardOf(deck[j]); if (c && c.kind !== 'risk') pool.push(deck[j]); }
      if (pool.length) pairs[i][1 - keep] = pool[pickIndex(pool.length, rng)];
    }
    return pairs;
  }
  // which of the player's upgrades bore on a battle's deciding lane (for the reason line): names, or ''
  function upgradeNote(b, won, D, ids) {
    if (!b || !b.kills || !ids || !ids.length) return '';
    var K = b.kills[0], tot = [0, 0, 0], a, v, used = [];
    for (a = 0; a < 3; a++) tot[a] = K[a][0] + K[a][1] + K[a][2];
    for (var i = 0; i < ids.length; i++) {
      var u = upgradeById(D, ids[i]);
      if (!u || !u.mods) continue;
      var m = u.mods, n = 0;
      if (m.infHit || m.infReload) n += tot[0];
      if (m.infVsCav) n += K[0][1];
      if (m.artReload || m.ballKills) n += tot[2] * (m.ballKills ? K[2][0] / Math.max(1, tot[2]) : 1);
      if (m.cavVsArt) n += K[1][2];
      if (m.cavHit) n += tot[1];
      var all = tot[0] + tot[1] + tot[2];
      if (n >= Math.max(6, 0.4 * all)) used.push({ name: u.name, n: n });
    }
    used.sort(function (p, q) { return q.n - p.n; });
    return used.slice(0, 1).map(function (x) { return x.name; }).join('');
  }

  // which of the ENEMY's upgrades bore on a battle (by their kills; for the reason line on a loss): a name, or ''
  function enemyUpgradeNote(b, D, ids) {
    if (!b || !b.kills || !ids || !ids.length) return '';
    var K = b.kills[1], tot = [0, 0, 0], a, best = '', bn = 0;
    for (a = 0; a < 3; a++) tot[a] = K[a][0] + K[a][1] + K[a][2];
    for (var i = 0; i < ids.length; i++) {
      var u = upgradeById(D, ids[i]);
      if (!u || !u.mods) continue;
      var m = u.mods, n = 0;
      if (m.infHit || m.infReload) n += tot[0];
      if (m.infVsCav) n += K[0][1];
      if (m.artReload || m.ballKills) n += tot[2];
      if (m.cavVsArt) n += K[1][2];
      if (m.cavHit) n += tot[1];
      if (n >= Math.max(5, 0.3 * (tot[0] + tot[1] + tot[2])) && n > bn) { bn = n; best = u.name; }
    }
    return best;
  }
  // ---------- Quick Play (2026-12-10): Quick Battle armies, and a one-place "campaign" for every Quick Play mode ----------
  // Nothing here changes a rule: a quick battle is an ordinary two-rank place with a reserve on both sides, its enemy
  // built by the same rules as the campaign lines (at most two pieces per type, a split type in halves, a rear rank only
  // behind a front, the reserve one piece).
  var QB_SIZE = { small: 40, medium: 80, large: 130 };
  // enemy strength against ours (worth), per difficulty: tuned so the person-like bot wins about half of Even battles
  var QB_K = { even: 1.18, outnumbered: 1.42, favoured: 0.98 };
  function qbMix(rng) {
    // a sensible mix: Infantry the most, Cannons the fewest, Cavalry in between (shares of the soldiers)
    var si = 0.34 + 0.3 * rng(), sa = 0.1 + 0.14 * rng(), sc = Math.max(0.12, 1 - si - sa), t = si + sa + sc;
    return { inf: si / t, cav: sc / t, art: sa / t };
  }
  function qbCounts(mix, worth) {
    // soldiers of each type so that their worth adds up to `worth`
    var per = mix.inf * WORTH.inf + mix.cav * WORTH.cav + mix.art * WORTH.art, n = worth / per;
    return { inf: Math.max(3, Math.round(n * mix.inf)), cav: Math.max(2, Math.round(n * mix.cav)), art: Math.max(2, Math.round(n * mix.art)) };
  }
  function armyWorth(a) { return (a.inf || 0) * WORTH.inf + (a.cav || 0) * WORTH.cav + (a.art || 0) * WORTH.art; }
  function halves(t, n) { var hi = Math.ceil(n / 2); return [{ type: t, n: hi }, { type: t, n: n - hi }]; }
  function shuffled(a, rng) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = pickIndex(i + 1, rng), x = a[i]; a[i] = a[j]; a[j] = x; } return a; }
  // the enemy's line from its army, one of the four shapes the campaign places use (lanes shuffled or mirrored)
  function qbLine(E, rng) {
    var shape = pickIndex(4, rng), cols = [null, null, null], res = null, T = shuffled(TYPE_OF, rng), mirror = rng() < 0.5, h, g, c;
    if (shape === 0) {
      // two columns and an open lane, the third type whole in reserve (places 1-3)
      var lanes = shuffled([0, 1, 2], rng);
      cols[lanes[0]] = { type: T[0], n: E[T[0]] }; cols[lanes[1]] = { type: T[1], n: E[T[1]] }; res = { type: T[2], n: E[T[2]] };
    } else if (shape === 1) {
      // three columns, one type split between a lane and the reserve (place 4)
      h = halves(T[0], E[T[0]]);
      var L3 = shuffled([{ type: T[1], n: E[T[1]] }, { type: T[2], n: E[T[2]] }, h[0]], rng);
      cols = L3; res = h[1];
    } else if (shape === 2) {
      // Infantry in two lanes, Cannons behind one of them, Cavalry split between the third lane and the reserve (place 5)
      h = halves('inf', E.inf); c = halves('cav', E.cav);
      cols = [h[0], { parts: [h[1], { type: 'art', n: E.art }] }, c[0]]; res = c[1];
      if (rng() < 0.5) { var t0 = cols[0]; cols[0] = cols[1]; cols[1] = t0; }
    } else {
      // two stacks: Infantry with Cannons behind on both flanks, Cavalry split between the centre and the reserve (place 6)
      h = halves('inf', E.inf); g = halves('art', E.art); c = halves('cav', E.cav);
      cols = [{ parts: [h[0], g[0]] }, c[0], { parts: [h[1], g[1]] }]; res = c[1];
    }
    if (mirror) cols = [cols[2], cols[1], cols[0]];
    return { cols: cols, reserve: res && res.n > 0 ? res : null, shape: shape };
  }
  // a small seeded generator (the line's lanes stay the same while the enemy is scaled)
  function qbRng(seed) { var s = (seed * 4294967296) | 0; return function () { s = s + 0x6D2B79F5 | 0; var t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  // the field the game uses for a two-rank place with an enemy reserve (game.js setGeom)
  var QB_GEOM = { laneX: [71, 180, 289], laneW: 92, yE: 212, yP: 398, resX: 180, resY: 530, resW: 136 };
  // how one battle went for us, -1 (wiped out, they all stand) .. +1 (all of ours stand)
  function qbMargin(army, enemy, rng) {
    var s = markerLine(army, enemy.cols, { res: true, deep: false, maxSplits: 0 });
    var r = simulateSides(sideOfSlots(s, true), enemy, rng, QB_GEOM, { reserve: true, lane: 'need', at: 3, keep: true });
    var R = battleReport(r.b, 0.5);
    return r.winner === 0 ? R.now / Math.max(1, R.start) : -R.enemyLeft / Math.max(1, R.enemyStart);
  }
  var QB_AIM = { even: -0.05, outnumbered: -0.35, favoured: 0.25 }, QB_TRIES = 4;
  // a random fair battle: { army, enemy: { cols, reserve }, size, diff, tries }. o: { size, diff }. The enemy is built from
  // its own random mix and shape, sized by worth, then scaled (up to QB_TRIES quick simulations of a line chosen by the
  // seals) until a plain line ends close to the aim for the difficulty.
  function quickBattle(rng, o) {
    if (typeof rng !== 'function') rng = Math.random;
    o = o || {};
    var size = QB_SIZE[o.size] ? o.size : 'medium', diff = QB_K[o.diff] ? o.diff : 'even';
    var target = QB_SIZE[size] * (0.9 + 0.2 * rng());
    var mine = qbCounts(qbMix(rng), target * 1.45);   // ~1.45 worth per soldier in a typical mix
    var mixE = qbMix(rng), lineSeed = rng(), k = QB_K[diff], aim = QB_AIM[diff], line = null, tries = 0;
    for (var t = 0; t < (o.tries === undefined ? QB_TRIES : o.tries) + 1; t++) {
      line = qbLine(qbCounts(mixE, armyWorth(mine) * k), qbRng(lineSeed));
      if (t === (o.tries === undefined ? QB_TRIES : o.tries)) break;
      var m = qbMargin(mine, line, rng);
      tries++;
      if (Math.abs(m - aim) < 0.12) break;
      k *= Math.max(0.6, Math.min(1.6, 1 + 0.6 * (m - aim)));
    }
    return { army: mine, enemy: { cols: line.cols, reserve: line.reserve }, shape: line.shape, size: size, diff: diff, tries: tries };
  }
  // a one-place "campaign" for Quick Play: spec { id, name, theme, tunes, pace, stage, startArmy, starterDeck, kinds,
  // upgrades, enemyUpgrades }. Sets the same live fields as applyCampaign (no draft pool, no start bonuses); applying a
  // real campaign afterwards restores everything as before.
  function applyQuick(D, spec) {
    if (!D._base) D._base = { stages: D.stages, startArmy: D.startArmy, starterDeck: D.starterDeck, stragglers: D.stragglers,
                              scoutCost: D.scoutCost, streets: D.music && D.music.streets,
                              minI: D.music && D.music.streetMinIntensity, title: D.music && D.music.title };
    var B = D._base, ups = spec.upgrades || [];
    var camp = { id: spec.id || 'quick', name: spec.name || 'Quick Play', quick: true, tutorial: false, theme: spec.theme || 'williamsburg',
                 stageWord: spec.stageWord || 'Place', pace: spec.pace || 1, featured: null, years: spec.years || '' };
    D.campaign = camp;
    D.stages = [spec.stage];
    D.startArmy = spec.startArmy || { inf: 0, cav: 0, art: 0 };
    D.starterDeck = spec.starterDeck && spec.starterDeck.length ? spec.starterDeck : B.starterDeck;
    D.stragglers = B.stragglers; D.scoutCost = B.scoutCost; D.noFog = false;
    if (D.music) { D.music.streets = [spec.tune || (spec.tunes && spec.tunes[0]) || B.streets[0]]; D.music.streetMinIntensity = [spec.minIntensity || 0]; }
    D.draftPool = [];
    D.kindsOpen = (spec.kinds || []).slice();
    D.upgradesOn = ups.slice();
    D.mods = upgradeMods(D, ups);
    for (var i = 0; i < ups.length; i++) { var u = upgradeById(D, ups[i]); if (u && u.stragglers) D.stragglers = u.stragglers; }
    D.enemyUpgrades = (spec.enemyUpgrades || []).slice();
    D.emods = upgradeMods(D, D.enemyUpgrades);
    return camp;
  }
  // medal by soldiers left standing: 0 none (lost), 1 bronze (won), 2 silver, 3 gold. medals: { silver, gold }
  function medalFor(won, standing, medals) {
    if (!won) return 0;
    if (medals && standing >= medals.gold) return 3;
    if (medals && standing >= medals.silver) return 2;
    return 1;
  }

  var api = {
    quickBattle: quickBattle, applyQuick: applyQuick, medalFor: medalFor, armyWorth: armyWorth, QB_SIZE: QB_SIZE, QB_K: QB_K,
    battleReport: battleReport, armyAfter: armyAfter,
    cloneSlots: cloneSlots, normalizeSlots: normalizeSlots, swapSlotsPure: swapSlotsPure, splitDest: splitDest,
    canSplit: canSplit, splitPure: splitPure, joinPure: joinPure, sideOfSlots: sideOfSlots,
    markScore: markScore, estScore: estScore, markerLine: markerLine, suggestLine: suggestLine,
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
    placeEnemy: placeEnemy, placeOurs: placeOurs, simulateSides: simulateSides, reasonLine: reasonLine,
    rearBack: rearBack, weakestLane: weakestLane, colPartsOf: colParts,
    ENEMY_RES_AT: ENEMY_RES_AT, ENEMY_RES_TRAVEL: ENEMY_RES_TRAVEL,
    battleColParts: battleColParts,
    laneNeed: laneNeed,
    OPEN_HOLD: OPEN_HOLD, RESERVE_AUTO: RESERVE_AUTO, RESERVE_TRAVEL: RESERVE_TRAVEL,
    BT: BT,
    makeBattle: makeBattle,
    resetBattle: resetBattle,
    placeBlock: placeBlock,
    blockSlot: blockSlot,
    stepBattle: stepBattle,
    setDefaultPace: setDefaultPace,
    sendLane: sendLane,
    battleArmy: battleArmy,
    battleColumns: battleColumns,
    matchup: matchup,
    simulate: simulate,
    findCampaign: findCampaign, upgradeById: upgradeById, upgradeMods: upgradeMods, kindsFor: kindsFor,
    draftPoolOf: draftPoolOf, applyCampaign: applyCampaign, stageDeep: stageDeep, gateResult: gateResult, gateEV: gateEV,
    gateWords: gateWords, upgradeNote: upgradeNote, markMilitia: markMilitia, fewestType: fewestType, gateValue: gateValue,
    gateUnit: gateUnit, noTwoRisks: noTwoRisks, enemyUpgradeNote: enemyUpgradeNote
  };
  return api;
})();
if (typeof module !== 'undefined') module.exports = FP_LOGIC;
