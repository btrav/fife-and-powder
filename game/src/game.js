/* Fife & Powder - gray-box game: canvas rendering, input, loop.
   Needs FP_DATA (data.js, M1.3 shape: types, startArmy, typed cards) and FP_LOGIC (logic.js).
   FP_HISTORY (history.js) is optional. */
(function () {
  'use strict';

  // ---------- constants (logical units: the canvas is always 360 wide) ----------
  var W = 360;
  var ROAD_L = 18, ROAD_R = 342, MID = 180;
  var GATE_GAP = 8;             // visual gap only; the halves of the road are the two gates
  var GATE_H = 104;
  var HUD_H = 74;
  // Speed ramp (contract "M1.3 pace rules" 3): seconds between gate pairs 4.5 -> 3.0 over the stages. The
  // world distances stay fixed and the scroll speed rises, so lead-in and battle approach shrink in
  // proportion. Visibility: a gate is fully visible once its top clears the HUD (y = HUD_H) and is reached
  // when its middle meets the army line (H - 150); that is H - 300 >= 340 units (H >= 640 always), i.e.
  // >= 2.26 s even at the top speed (150 px/s). The first pair starts fully visible, 312 units out (2.08 s).
  var BASE_SPEED = 100;         // px per second the world scrolls toward the army, stage 1
  var PAIR_TIME_FIRST = 4.5;    // seconds between gate pairs, first stage
  var PAIR_TIME_LAST = 3.0;     // seconds between gate pairs, last stage
  var SPACING = BASE_SPEED * PAIR_TIME_FIRST;
  var LEAD = 260;               // distance from army to the bottom of the first gate pair (2.6 s at stage 1)
  var ENEMY_GAP = 300;          // distance from last pair to the enemy front rank
  var DOT_R = 3.6;              // one soldier mark
  // The field (line-up and battle): three lanes with clear gaps; enemy front at FIELD_E, ours at FIELD_P.
  var LANE_X = [71, 180, 289], LANE_W = 92;
  var FIELD_E = HUD_H + 96, FIELD_P = FIELD_E + 240;
  // the reserve slot (streets with a reserve): a box behind the centre of our line
  var RES_TOP = FIELD_P + 70, RES_H = 64, RES_W = 150, RES_Y = RES_TOP + 22;
  // Same rules for both sides: streets where the enemy holds a reserve get a third HUD row (their reserve and its
  // rule), so the field moves down by ERES_ROW; streets with two ranks (DEEP_FROM on) bring the two lines 40
  // closer so both ranks of both sides, our reserve and FIGHT fit on a 640-tall screen.
  var ERES_ROW = 28, DEEP_FROM = 4, DEEP_GAP = 186, DEEP_TOP = 14;
  var topExtra = 0;     // ERES_ROW on streets with an enemy reserve, else 0
  function setGeom(index) {
    var st = DATA.stages[index] || {};
    topExtra = st.enemyReserve ? ERES_ROW : 0;
    var dp = LOGIC.stageDeep(st, index);
    FIELD_E = HUD_H + 96 + topExtra + (dp ? DEEP_TOP : 0);
    FIELD_P = FIELD_E + (dp ? DEEP_GAP : 240);
    RES_TOP = FIELD_P + (dp ? 110 : 70);
    RES_Y = RES_TOP + 22;
  }
  function deep() { return !!run && LOGIC.stageDeep(DATA.stages[run.stageIndex], run.stageIndex); }
  var LINE_IDLE = 6;            // seconds without input on the line-up before the fight starts by itself
  // the battle plays PACE times longer than its simulation clock (outcomes unchanged: see FP_LOGIC's PACE note); every
  // number of seconds shown in the battle is simulation seconds x PACE
  var PACE = 2, SIM_DT = 1 / (60 * PACE);
  var OPEN_BEAT = 0.3;          // both lines stand (and the drum rolls) this long before the simulation starts
  var WRAP_RATE = 2.4, CAP_FROM = 19, CAP_RAMP = 0.6;   // a finished side's last men: faster; past CAP_FROM s: faster still
  function secs(simS) { return Math.round(simS * PACE); }
  var RESULT_AT = 1.1, RESULT_END = 3.0;   // after the last soldier falls (smoke drifts): the report sheet; taps from RESULT_END
  var REPORT_WAIT = 14;                    // the report marches on by itself after this long
  var TAP_DELAY = 0.35;         // seconds before an overlay accepts a tap (stops accidental picks)
  var DEFAULT_QUIZ_BONUS = 5;
  var QUIZ_UNIT = 'inf';        // contract M1.3: the quiz bonus joins as Infantry

  // Ink-and-paper palette (FP_ART.COLORS; see /home/claude/fp-art/ART-DIRECTION.md). Keys kept from the gray box.
  var ART = (typeof FP_ART !== 'undefined') ? FP_ART : null;
  var COLORS = {
    bg: '#F1E6CF',        // paper
    paper: '#F7EFDC',     // a lighter sheet for panels over the paper
    paperDk: '#E9DCBA',
    road: '#E3D1A9',
    roadEdge: '#9A8A6E',
    ink: '#2B2118',
    muted: '#6B5E4E',
    hud: '#F1E6CF',
    hudText: '#2B2118',
    hudEnemy: '#8A2F20',
    enemy: '#8A2F20',     // brick red: the enemy
    good: '#2B4A2E',      // dark green
    bad: '#8A2F20',
    barTrack: '#5a5045',
    barBehind: '#e0892b',
    barAhead: '#43b05c',
    aheadText: '#8fe39e',
    disabled: '#9A8A6E',  // button not yet accepting taps
    ochre: '#B8862B'
  };
  // Troop types: fill (type colour), fg (on that fill), onLight (text on paper), army mark, icon.
  var TYPE_STYLE = {
    inf: { fill: '#2F4A6B', fg: '#F1E6CF', onLight: '#2F4A6B', mark: 'circle', icon: 'infantry' },
    cav: { fill: '#7A5512', fg: '#F1E6CF', onLight: '#7A5512', mark: 'triangle', icon: 'cavalry' },
    art: { fill: '#3A3632', fg: '#F1E6CF', onLight: '#3A3632', mark: 'square', icon: 'cannon' }
  };
  var FALLBACK_STYLE = { fill: '#6B5E4E', fg: '#F1E6CF', onLight: '#6B5E4E', mark: 'circle', icon: '' };
  // ---------- data access ----------
  var DATA = (typeof FP_DATA !== 'undefined') ? FP_DATA : null;
  var LOGIC = (typeof FP_LOGIC !== 'undefined') ? FP_LOGIC : null;
  var HISTORY = (typeof FP_HISTORY !== 'undefined' && FP_HISTORY && FP_HISTORY.lessons &&
                 FP_HISTORY.lessons.length) ? FP_HISTORY : null;
  var LOGIC_NEEDS = ['armyTotal', 'addUnits', 'counterOf', 'dealTypedPairs', 'draftOffer', 'makeBattle',
                     'resetBattle', 'placeBlock', 'stepBattle', 'battleArmy', 'battleColumns',
                     'matchup', 'blockSlot', 'ensureCard', 'placeColumn', 'placeReserve', 'commitReserve',
                     'battleColParts', 'colParts'];

  var cardById = {};
  var allCardIds = [];
  var typeById = {};
  var typeIds = [];

  function findDataError() {
    if (!DATA) return 'data.js missing';
    if (!LOGIC) return 'logic.js missing';
    for (var i = 0; i < LOGIC_NEEDS.length; i++) {
      if (typeof LOGIC[LOGIC_NEEDS[i]] !== 'function') return 'logic.js is out of date';
    }
    if (!DATA.types || !DATA.types.length || !DATA.startArmy || typeof DATA.startArmy !== 'object') {
      return 'troop types missing in data.js';
    }
    if (!DATA.stages || !DATA.stages.length) return 'no stages in data.js';
    if (!DATA.cards || !DATA.cards.length) return 'no cards in data.js';
    if (!DATA.starterDeck || !DATA.starterDeck.length) return 'empty starter deck';
    for (var t = 0; t < DATA.types.length; t++) {
      var ty = DATA.types[t];
      if (!ty || typeof ty.id !== 'string') return 'bad troop type in data.js';
    }
    for (var c = 0; c < DATA.cards.length; c++) {
      var cd = DATA.cards[c];
      if (!cd || typeof cd.unit !== 'string') return 'cards have no troop type';
    }
    return null;
  }
  var dataError = null;
  try {
    dataError = findDataError();
    if (!dataError) {
      for (var ti = 0; ti < DATA.types.length; ti++) {
        typeById[DATA.types[ti].id] = DATA.types[ti];
        typeIds.push(DATA.types[ti].id);
      }
      for (var ci = 0; ci < DATA.cards.length; ci++) {
        cardById[DATA.cards[ci].id] = DATA.cards[ci];
        allCardIds.push(DATA.cards[ci].id);
      }
    }
  } catch (err) {
    dataError = 'unreadable data';
  }

  function getCard(id) {
    return cardById[id] || { id: id, name: String(id), unit: '', value: 0, label: '?', text: '' };
  }
  function unitOfId(id) { return getCard(id).unit; }
  function cardValue(card) {
    if (typeof card.value === 'number' && isFinite(card.value)) return Math.floor(card.value);
    var m = /-?\d+/.exec(String(card.label || ''));
    return m ? +m[0] : 0;
  }
  function cardLabel(card) {
    if (typeof card.label === 'string' && card.label) return card.label;
    return '+' + cardValue(card);
  }
  function styleOf(typeId) { return TYPE_STYLE[typeId] || FALLBACK_STYLE; }
  function typeName(typeId) {
    var t = typeById[typeId];
    return t && t.name ? String(t.name) : String(typeId || '');
  }
  function counterType(enemyType) { return LOGIC.counterOf(enemyType, DATA.types); }

  function quizBonus() {
    var b = DATA && DATA.quizBonus;
    return (typeof b === 'number' && isFinite(b) && b >= 0) ? Math.floor(b) : DEFAULT_QUIZ_BONUS;
  }

  // Stage id: data's `id` if present, else derived from the name
  // ("Duke of Gloucester St." -> "duke-of-gloucester-st", "Governor's Palace" -> "governors-palace").
  function stageId(stage) {
    if (stage && typeof stage.id === 'string' && stage.id) return stage.id;
    return String((stage && stage.name) || '').toLowerCase()
      .replace(/['’]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');
  }

  function validLesson(l) {
    return l && typeof l === 'object' && typeof l.title === 'string' && typeof l.body === 'string';
  }
  function validQuiz(q) {
    return q && typeof q.question === 'string' && q.options && q.options.length >= 2 &&
      typeof q.answerIndex === 'number' && q.answerIndex >= 0 && q.answerIndex < q.options.length;
  }

  // ---------- state ----------
  // screen: 'title' | 'run' | 'battle' | 'draft' | 'crier' (sheet over the draft or victory) | 'defeat' |
  //         'victory' | 'error'
  var screen = dataError ? 'error' : 'title';
  var screenTime = 0;  // time since the current screen (or overlay phase) appeared
  var phaseSeq = 0;    // bumps on every screen/phase change; a tap must start and end in the same phase
  var run = null;      // { stageIndex, army, deck, enemyTypes, enemyType, enemy, usedLessons, lastBattle }
  var pairs = [];      // [{ y, left: card, right: card, chosen: null|'left'|'right' }]
  var enemyLine = null; // { y } = the enemy front rank's y during the march
  var bt = null;        // the battle state (FP_LOGIC.makeBattle), reused; enemy placed at stage start
  var line = null;      // line-up screen: { order: [type x3], idle, drag, slide: [x3], form, hintDone }
  var hintSeen = false; // the ghost-hand swap hint has been shown (once per page load)
  var taught = {};      // first-time captions and hints already shown (once per page load): reserve, fog, mixed, uneven
  var shake = 0;
  // prefers-reduced-motion: no shake, no slow-down, no march-to-field transition (read live, it can change)
  var reduceMotion = false;
  try {
    var rmq = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)');
    if (rmq) { reduceMotion = !!rmq.matches; if (rmq.addEventListener) rmq.addEventListener('change', function () { reduceMotion = !!rmq.matches; }); }
  } catch (err) { /* ignore */ }
  var battleSend = null; // { id, x0, y0 } finger down during the battle (the one reserve swipe)
  var floats = [];     // [{ lines: [{ text, color }], x, y, t, dur }]
  var joiners = [];    // troops running in from a sign just passed: { type, side -1|1, t, n }
  var hudTick = {};    // HUD counts ticking up: type -> { from, to, t }
  var TRANS_T = 0.7;   // march -> line-up transition (s)
  var transSnap = null; // the last street frame, faded out over the field
  var battle = null;
  var crier = null;    // the open sheet: { lesson, quiz, answered: -1|index, correct, bonus, read, mode, layout }
                       // (the same object as run.stageCrier / run.victoryCrier, so its state persists)
  var draft = null;    // { offer: [ids], enemyType } (enemy number: run.nextEnemy)
  var speed = BASE_SPEED; // this stage's scroll speed
  var hitboxes = [];   // [{ x, y, w, h, action }] laid out by the last render of an overlay
  var armyX = MID, targetX = MID;
  var steered = false;   // the player has moved the army this stage (until then no gate is outlined)
  var stageBannerT = 0;  // seconds since the stage started (the "Stage N of M: <name>" banner)
  var BANNER_TIME = 1.5;

  // ---------- campaigns, saved progress and dev mode ----------
  // FP_DATA.campaigns is the map; LOGIC.applyCampaign swaps a campaign's stages / start / deck / tunes into DATA.
  // Progress { won, upgrades, kinds, picked, seenKinds } is kept in localStorage under one key (inside try/catch: with
  // storage blocked the game still works and progress lasts for the session).
  var PROGRESS_KEY = 'fife-and-powder-progress-v1';
  var TEST = /#test/.test(String(window.location.hash));
  var CAMP_HIST = (typeof FP_CAMPAIGN_HISTORY !== 'undefined' && FP_CAMPAIGN_HISTORY) ? FP_CAMPAIGN_HISTORY : null;
  var curCamp = 'williamsburg';
  // fields added 2026-12-09 (same key, old saves load as before): record { campId: { raised, fell } } from each campaign's
  // last winning run (the ending's whole-war record), warWon (Yorktown won once)
  // fields added 2026-12-10 (Quick Play): quick { qb: [won, played], sk: [won, played], best: { historicId: medal 1-3 }, taught }
  // fields added 2026-12-22 (the ending): finale { inf, cav, art } (the army left standing at Yorktown, last win), warWonAt
  // 'YYYY-MM-DD' (first win), enteredAt (the day the record was first opened, for wars won before the date was kept), regName,
  // endingSeen, wonOrder [campId], after { campId: upgradeId }. Old saves: wonOrder and after are read off the order in which
  // `won`, `picked` and `upgrades` were written (each win and each pick only ever appended).
  function blankQuick() { return { qb: [0, 0], sk: [0, 0], best: {}, taught: false }; }
  function blankProgress() { return { won: {}, upgrades: [], kinds: [], picked: {}, seenKinds: {}, record: {}, warWon: false, quick: blankQuick(),
    finale: null, warWonAt: '', enteredAt: '', regName: '', endingSeen: false, wonOrder: [], after: {} }; }
  function cleanProgress(o) {
    var p = blankProgress();
    if (!o || typeof o !== 'object') return p;
    var k;
    if (o.won && typeof o.won === 'object') for (k in o.won) if (o.won[k] && LOGIC.findCampaign(DATA, k)) p.won[k] = true;
    if (o.picked && typeof o.picked === 'object') for (k in o.picked) if (o.picked[k]) p.picked[k] = true;
    if (o.seenKinds && typeof o.seenKinds === 'object') for (k in o.seenKinds) if (o.seenKinds[k]) p.seenKinds[k] = true;
    (o.upgrades || []).forEach(function (u) { if (LOGIC.upgradeById(DATA, u) && p.upgrades.indexOf(u) < 0) p.upgrades.push(u); });
    (o.kinds || []).forEach(function (u) { if (DATA.gateKinds && DATA.gateKinds[u] && p.kinds.indexOf(u) < 0) p.kinds.push(u); });
    if (o.record && typeof o.record === 'object') for (k in o.record) {
      var r = o.record[k];
      if (r && LOGIC.findCampaign(DATA, k)) p.record[k] = { raised: Math.max(0, r.raised | 0), fell: Math.max(0, r.fell | 0) };
    }
    p.warWon = !!o.warWon;
    var fin = o.finale;
    if (fin && typeof fin === 'object') {
      var fa = { inf: Math.max(0, fin.inf | 0), cav: Math.max(0, fin.cav | 0), art: Math.max(0, fin.art | 0) };
      if (fa.inf + fa.cav + fa.art > 0) p.finale = fa;
    }
    if (/^\d{4}-\d\d-\d\d$/.test(o.warWonAt)) p.warWonAt = o.warWonAt;
    if (/^\d{4}-\d\d-\d\d$/.test(o.enteredAt)) p.enteredAt = o.enteredAt;
    if (typeof o.regName === 'string') p.regName = o.regName.slice(0, 60);
    p.endingSeen = !!o.endingSeen;
    var wo = Array.isArray(o.wonOrder) ? o.wonOrder : [];
    wo.concat(Object.keys(p.won)).forEach(function (x) { if (p.won[x] && p.wonOrder.indexOf(x) < 0) p.wonOrder.push(x); });
    if (o.after && typeof o.after === 'object') { for (k in o.after) if (LOGIC.findCampaign(DATA, k) && p.upgrades.indexOf(o.after[k]) >= 0) p.after[k] = o.after[k]; }
    else {
      var pk = Object.keys(p.picked).filter(function (x) { var c = LOGIC.findCampaign(DATA, x); return c && !c.finale; });
      for (var pi = 0; pi < pk.length && pi < p.upgrades.length; pi++) p.after[pk[pi]] = p.upgrades[pi];
    }
    var q = o.quick;
    if (q && typeof q === 'object') {
      ['qb', 'sk'].forEach(function (k) { if (q[k] && q[k].length === 2) p.quick[k] = [Math.max(0, q[k][0] | 0), Math.max(0, q[k][1] | 0)]; });
      if (q.best && typeof q.best === 'object') for (k in q.best) if ((q.best[k] | 0) > 0) p.quick.best[k] = Math.min(3, q.best[k] | 0);
      p.quick.taught = !!q.taught;
    }
    return p;
  }
  var progress = blankProgress(), storageOK = false;
  try {
    var raw = window.localStorage ? window.localStorage.getItem(PROGRESS_KEY) : null;
    storageOK = !!window.localStorage;
    if (raw) progress = cleanProgress(JSON.parse(raw));
  } catch (err) { storageOK = false; }
  function saveProgress() {
    try { if (window.localStorage) { window.localStorage.setItem(PROGRESS_KEY, JSON.stringify(progress)); storageOK = true; } }
    catch (err) { storageOK = false; }
  }
  // dev mode (owner's request): pick any campaign, place and upgrades from the game itself; dev starts never save wins
  var dev = { camp: 'boston', at: 0, upgrades: [] };
  function devActive() { return !!(run && run.dev); }
  function campaigns() { return DATA.campaigns || []; }
  function campOf(id) { return LOGIC.findCampaign(DATA, id); }
  function tutorial() { return !DATA.campaign || !!DATA.campaign.tutorial; }
  function stageWord() { return (DATA.campaign && DATA.campaign.stageWord) || 'Street'; }
  function isWon(id) { return !!progress.won[id]; }
  function mapOpen() { return TEST || isWon('williamsburg'); }
  function isOpen(c) { if (!c) return false; if (TEST || c.tutorial) return true; for (var i = 0; i < (c.opens || []).length; i++) if (!isWon(c.opens[i])) return false; return true; }
  function canMarch(c) { return !!c && c.playable !== false && isOpen(c); }
  function campName(id) { var c = campOf(id); return c ? c.name : id; }
  function lockLine(c) {
    if (isOpen(c)) return c.playable === false ? 'To come' : '';
    var need = (c.opens || []).filter(function (x) { return !isWon(x); }).map(campName);
    var list = need.length <= 1 ? need.join('') : need.slice(0, -1).join(', ') + ' and ' + need[need.length - 1];
    return 'Win ' + list + ' to open';
  }
  function lessonList() {
    if (tutorial()) return HISTORY ? HISTORY.lessons : [];
    var h = CAMP_HIST && DATA.campaign && CAMP_HIST[DATA.campaign.id];
    return h && h.lessons && h.lessons.length ? h.lessons : [];
  }
  // the campaign history file (when present) names each campaign's six places and gives its flavour line
  (function () {
    if (!CAMP_HIST || dataError) return;
    campaigns().forEach(function (c) {
      var h = CAMP_HIST[c.id];
      if (!h) return;
      if (typeof h.flavour === 'string' && h.flavour) c.flavour = h.flavour;
      if (typeof h.years === 'string' && h.years) c.years = h.years;
      if (c.stages && h.places) for (var i = 0; i < c.stages.length && i < h.places.length; i++) {
        var pl = h.places[i];
        if (pl && typeof pl.id === 'string') c.stages[i].id = pl.id;
        if (pl && typeof pl.name === 'string') c.stages[i].name = pl.name;
      }
    });
  })();
  // art themes: FP_ART.THEMES[campaignId] when the art kit has one (Williamsburg draws as it always has)
  function themeOpt() { var c = DATA.campaign; return c && !c.tutorial && ART && ART.THEMES && ART.THEMES[c.theme || c.id] ? (c.theme || c.id) : null; }
  function themeId() { return themeOpt() || 'williamsburg'; }
  // until the art kit has a campaign's theme: the Williamsburg drawing under a plain tint (night, swamp, pines, siege)
  var THEME_TINT = { stonypoint: 'rgba(28,38,72,0.38)', marion: 'rgba(52,84,48,0.16)', cowpens: 'rgba(96,84,40,0.12)', yorktown: 'rgba(120,84,52,0.10)' };
  function themeTint() { var c = DATA.campaign; if (!c || c.tutorial || themeOpt()) return null; return THEME_TINT[c.theme || c.id] || null; }
  function tintScreen(y0, y1) { var tn = themeTint(); if (tn) { ctx.fillStyle = tn; ctx.fillRect(0, y0, W, y1 - y0); } }
  function th(o) { var t = themeOpt(); if (t) { o.theme = t; o.stage = run ? run.stageIndex : 0; } return o; }
  // a dev start at place N: an army of about the size a player brings there
  function startArmyAt(at) {
    var a = startArmy();
    return LOGIC.addUnits(LOGIC.addUnits(LOGIC.addUnits(a, 'inf', 9 * at), 'cav', 4 * at), 'art', 2 * at);
  }
  function upgradesLeft() { return (DATA.upgrades || []).filter(function (u) { return progress.upgrades.indexOf(u.id) < 0; }); }
  // the new kinds: a rally gate's troop type is the army's fewest (live); a muster gate's value is +per for every gate
  // already passed on this place; militia join for one battle (run.mil, kept apart from run.army)
  function cardUnit(card) { return card && card.kind === 'rally' ? LOGIC.fewestType(run ? run.army : null) : card ? card.unit : ''; }
  function passedHere() { var n = 0; for (var i = 0; i < pairs.length; i++) if (pairs[i].chosen) n++; return n; }
  function liveValue(card) { return card.kind === 'muster' ? LOGIC.gateValue(card, run && screen === 'run' ? passedHere() : 0) : cardValue(card); }
  function fightArmy() { var a = run.army; return run.mil ? LOGIC.addUnits(a, 'inf', run.mil) : a; }
  function milLive() { var n = 0; if (!bt) return 0; for (var i = 0; i < bt.n; i++) { var u = bt.units[i]; if (u.mil && u.side === 0 && u.alive && u.hp > 0) n++; } return n; }
  function enemyUps() { return DATA.enemyUpgrades || []; }

  // ---------- canvas setup ----------
  var canvas = document.getElementById('game');
  var ctx = canvas.getContext('2d');
  var H = 640, cssW = 360, cssH = 640, dpr = 1;

  function armyY() { return H - 150; }

  function resize() {
    var oldCy = armyY();
    var aw = window.innerWidth || 360;
    var ah = window.innerHeight || 640;
    cssH = ah;
    cssW = Math.min(aw, Math.round(ah * 9 / 16));
    if (cssW < 1) cssW = 1;
    dpr = Math.min(window.devicePixelRatio || 1, 3);
    canvas.style.width = cssW + 'px';
    canvas.style.height = cssH + 'px';
    canvas.width = Math.round(cssW * dpr);
    canvas.height = Math.round(cssH * dpr);
    H = cssH * W / cssW;
    // Keep the world fixed relative to the army: a shrinking viewport (URL bar, keyboard) moves the
    // army line up; shift gates, enemy and floats by the same amount so nothing applies early.
    var shift = armyY() - oldCy;
    if (shift) {
      for (var i = 0; i < pairs.length; i++) pairs[i].y += shift;
      if (enemyLine) enemyLine.y += shift;
      for (var f = 0; f < floats.length; f++) floats[f].y += shift;
    }
  }
  window.addEventListener('resize', resize);
  resize();

  function setScreen(s) { screen = s; newPhase(); }
  function newPhase() { screenTime = 0; phaseSeq++; hitboxes = []; }

  function startArmy() {
    var a = {}, k;
    for (var i = 0; i < typeIds.length; i++) a[typeIds[i]] = 0;
    for (k in DATA.startArmy) {
      if (Object.prototype.hasOwnProperty.call(DATA.startArmy, k)) a = LOGIC.addUnits(a, k, DATA.startArmy[k]);
    }
    return a;
  }

  function newRun(campId, startAt, devRun) {
    if (campId) curCamp = campId;
    var dv = devRun ? dev : null;
    LOGIC.applyCampaign(DATA, curCamp, { upgrades: dv ? dv.upgrades : progress.upgrades, kinds: progress.kinds });
    if (!tutorial()) {
      // a campaign has no tutorial captions: the player has seen Williamsburg (only the new gate kind is explained)
      taught.steer = taught.uneven = taught.reserve = taught.eres = taught.reserveSwipe = taught.gatesRow = taught.fog = true;
      taught.deep = taught.rearDone = taught.splitDone = true; taught.picks = Math.max(2, taught.picks || 0);
      hintSeen = true;
    }
    run = blankRun(devRun);
    if (!tutorial()) run.flankStreets = 1;   // flank arrows still show, the slow-motion caption does not
    crier = null;
    draft = null;
    var at = Math.max(0, Math.min(DATA.stages.length - 1, startAt | 0));
    if (at > 0) run.army = startArmyAt(at);
    startStage(at);
  }
  function blankRun(devRun) {
    return {
      stageIndex: 0,
      army: startArmy(),
      deck: DATA.starterDeck.slice(),   // card ids; the draft pushes onto this
      justDrafted: null,                // the card picked at the last draft (guaranteed twice on the next street)
      seenGate: {},                     // drafted card ids whose gate has shown its name once
      fog: [true, true, true],          // which enemy columns of the coming street are visible (fog streets)
      revealT: -1,                      // seconds since the fog lifted on arrival (reveal animation), -1 = none
      order: typeIds.slice(0, 3),       // our line, left to right (each street starts from the neutral order)
      flankStreets: 0,                  // streets on which "flank won -> on to the centre" was shown
      usedLessons: {},
      lastBattle: null,                 // { army (before), kills, stage, reason }
      streets: [],                      // won streets: { name, before, after, reason } (the Victory sheet)
      gathered: LOGIC.armyTotal(startArmy()),   // soldiers who joined at gates / quiz over the run (the Victory line)
      fell: 0,                          // soldiers lost in battle for good (lost minus stragglers), over the run
      returned: 0,                      // stragglers who came back after won battles, over the run
      stageCrier: null,     // this draft's Town Crier (strip state), or null when no lesson matches
      victoryCrier: null,   // the final stage's lesson on the Victory screen (no bonus)
      camp: curCamp, dev: !!devRun
    };
  }

  // Seconds between gate pairs for a stage: 4.5, 4.2, 3.9, 3.6, 3.3, 3.0 for six stages; linear otherwise.
  function pairTimeFor(index) {
    var n = DATA.stages.length;
    var k = DATA.campaign && DATA.campaign.pace ? DATA.campaign.pace : 1;   // a campaign's own pace (Trenton: faster)
    if (n <= 1) return PAIR_TIME_FIRST * k;
    return (PAIR_TIME_FIRST + (PAIR_TIME_LAST - PAIR_TIME_FIRST) * index / (n - 1)) * k;
  }

  // The enemy of a stage as three columns: { parts: [{ type, n, first }], n (total), type (front part), mixed } | null.
  function enemyCols(index) {
    var st = DATA.stages[index], out = [null, null, null];
    var e = st && st.enemy;
    if (e && e.length) for (var i = 0; i < 3; i++) {
      if (!e[i]) continue;
      var parts = LOGIC.colParts(e[i]).filter(function (p) { return p && p.n > 0 && typeById[p.type]; });
      if (!parts.length) continue;
      var n = 0;
      for (var k = 0; k < parts.length; k++) n += parts[k].n;
      out[i] = { parts: parts, n: n, type: parts[0].type, mixed: parts.length > 1 };
    }
    return out;
  }
  function hasReserve(index) { var st = DATA.stages[index]; return !!(st && st.reserve); }
  // the enemy's reserve on a stage: { type, n } | null
  function enemyRes(index) {
    var st = DATA.stages[index], r = st && st.enemyReserve;
    return r && r.n > 0 && typeById[r.type] ? { type: r.type, n: r.n } : null;
  }
  function enemyTotal(index) { var r = enemyRes(index); return colsTotal(enemyCols(index)) + (r ? r.n : 0); }
  function stageFog(index) { var st = DATA.stages[index]; return !!(st && st.fog) && !DATA.noFog; }   // Scouts: no fog
  function colsTotal(cols) { var t = 0; for (var i = 0; i < 3; i++) if (cols[i]) t += cols[i].n; return t; }
  // fog for a street: which columns the player can see before arriving ([bool x3], all true without fog)
  function makeFog(index) {
    var st = DATA.stages[index], f = [true, true, true];
    if (!stageFog(index)) return f;
    var shown = typeof st.shown === 'number' ? st.shown : 1;
    for (var i = 0; i < 3; i++) f[i] = i === shown || !enemyCols(index)[i];
    return f;
  }
  function isDrafted(id) { return !!getCard(id).draft; }

  function startStage(index) {
    var stage = DATA.stages[index];
    run.stageIndex = index;
    run.cols = enemyCols(index);
    run.eres = enemyRes(index);
    run.pieces = null;
    setGeom(index);
    run.stageCrier = null;
    speed = SPACING / pairTimeFor(index);
    var n = Math.max(0, Math.floor(stage.gatePairs || 0));
    var dw = typeof DATA.draftWeight === 'number' ? DATA.draftWeight : 2;
    var drawn = LOGIC.dealTypedPairs(run.deck, n, unitOfId, stage.gateTypes, Math.random,
                                     function (id) { return isDrafted(id) ? dw : 1; });
    if (run.justDrafted) LOGIC.ensureCard(drawn, run.justDrafted, DATA.draftGuarantee || 2, unitOfId, Math.random);
    LOGIC.noTwoRisks(drawn, run.deck, function (id) { return cardById[id]; }, Math.random);
    run.dealt = drawn.map(function (p) { return p.slice(); });
    if (!stageFog(index)) run.fog = [true, true, true];
    run.revealT = -1;
    pairs = [];
    var cy = armyY();
    for (var i = 0; i < drawn.length; i++) {
      pairs.push({
        y: cy - LEAD - i * SPACING - GATE_H,
        left: getCard(drawn[i][0]),
        right: getCard(drawn[i][1]),
        chosen: null
      });
    }
    var lastY = drawn.length ? pairs[drawn.length - 1].y : cy - LEAD - GATE_H;
    enemyLine = { y: lastY - ENEMY_GAP };
    // the enemy formation stands at the far end of the street from the first step
    if (!bt) bt = LOGIC.makeBattle();
    bt.pace = PACE;
    LOGIC.resetBattle(bt, { laneX: LANE_X, laneW: LANE_W, yE: FIELD_E, yP: FIELD_P, resX: MID, resY: RES_Y, resW: RES_W - 14 }, Math.random);
    LOGIC.placeEnemy(bt, { cols: run.cols, reserve: run.eres });
    // the player's upgrades (never in Williamsburg), and the enemy's own (tier 2 and Yorktown)
    bt.mods = DATA.mods || DATA.emods ? [DATA.mods || null, DATA.emods || null] : null;
    floats = [];
    joiners = []; hudTick = {};
    battle = null;
    line = null;
    crier = null;
    draft = null;
    armyX = targetX = MID;
    steered = false;
    stageBannerT = 0;
    setScreen('run');
    musicTo('street');
  }

  function stragglerShare() { return typeof DATA.stragglers === 'number' ? DATA.stragglers : 0.5; }
  function isLastStage() { return run.stageIndex >= DATA.stages.length - 1; }

  // ---------- between stages ----------
  // street -> line-up -> battle -> Draft (with an optional Town Crier strip) -> next street.
  // After the final street: battle -> Victory (with the street's lesson as an optional read, no bonus).
  function afterBattleWon() {
    if (isLastStage()) { openVictory(); return; }
    if (!openDraft()) startStage(run.stageIndex + 1);
  }

  function pickLesson() {
    var LS = lessonList();
    if (!LS.length) return null;
    var id = stageId(DATA.stages[run.stageIndex]);
    var cands = [];
    for (var i = 0; i < LS.length; i++) {
      var l = LS[i];
      if (!validLesson(l) || l.stageId !== id) continue;
      var key = l.id !== undefined ? 'id:' + l.id : 'ix:' + i;
      if (run.usedLessons[key]) continue;
      cands.push({ lesson: l, key: key });
    }
    if (!cands.length) return null;
    var c = cands[Math.floor(Math.random() * cands.length)];
    run.usedLessons[c.key] = true;
    return c.lesson;
  }

  // A Town Crier for the stage just cleared, or null. mode 'draft' pays the quiz bonus, 'victory' does not.
  function makeCrier(mode) {
    var lesson = pickLesson();
    if (!lesson) return null;
    return { lesson: lesson, quiz: validQuiz(lesson.quiz) ? lesson.quiz : null, answered: -1, correct: false,
             bonus: 0, read: false, mode: mode, layout: null, report: streetReport() };
  }
  // one line on how the street just won went, from its reason line: "At The Courthouse: your cavalry ..."
  function streetReport() {
    var lb = run && run.lastBattle, r = lb && lb.reason, R = lb && lb.report;
    if (!r && !R) return '';
    var fig = R ? 'you lost ' + R.lost + (R.back ? ' and ' + R.back + ' came back' : '') + '. ' : '';
    return 'At ' + DATA.stages[lb.stage].name + ' ' + fig + (r ? r + '.' : '');
  }

  function crierDone(c) { return !!c && (c.answered >= 0 || (!c.quiz && c.read)); }

  function openCrierSheet(c) {
    if (!c || crierDone(c)) return;
    crier = c;
    resetView('crier');
    if (draft) draft.teachRow = false;
    setScreen('crier');
    sfx('rustle');
    if (musicLive()) { if (MUSIC.isPlaying()) musicTo('quiet'); MUSIC.accent('ruff', { level: 0.5 }); mlog('accent', 'crier'); }
  }

  // Skip, or continue after answering/reading: back to where the sheet was opened from.
  function closeCrier() {
    var c = crier;
    crier = null;
    if (draft) draft.scout = draft.scout === 1 ? 0 : draft.scout;
    if (c && (c.answered >= 0 || !c.quiz)) c.read = true;
    if (c && c.mode === 'victory') setScreen('victory');
    else if (draft) setScreen('draft');
    else startStage(run.stageIndex + 1);
  }

  function answerQuiz(i) {
    if (!crier || !crier.quiz || crier.answered >= 0) return;
    crier.answered = i;
    crier.correct = i === crier.quiz.answerIndex;
    if (crier.correct && crier.mode === 'draft') {
      // the bonus joins at the moment of the right answer; once only (answered >= 0 from here on)
      var before = run.army[QUIZ_UNIT] || 0;
      run.army = LOGIC.addUnits(run.army, QUIZ_UNIT, quizBonus());
      crier.bonus = (run.army[QUIZ_UNIT] || 0) - before;
      run.gathered += crier.bonus;
    }
    sfx(crier.correct ? 'stamp' : 'thud');
    newPhase();   // result phase: its own tap delay
  }

  // Three draft cards, one of each troop type, from the draft-only (bigger) cards; random order.
  function draftCards() {
    var offer = [];
    for (var t = 0; t < typeIds.length; t++) {
      var few = LOGIC.fewestType(run.army);
      var pool = (DATA.draftPool || allCardIds).filter(function (id) { return isDrafted(id) && (unitOfId(id) === typeIds[t] || (unitOfId(id) === 'any' && typeIds[t] === few)); });
      if (pool.length) offer.push(LOGIC.draftOffer(pool, 1, Math.random)[0]);
    }
    if (!offer.length) offer = LOGIC.draftOffer(allCardIds, 3, Math.random);
    return LOGIC.draftOffer(offer, offer.length, Math.random);
  }

  function openDraft() {
    if (!allCardIds.length) return false;
    var offer = draftCards();
    if (!offer || !offer.length) return false;
    var next = run.stageIndex + 1;
    run.fog = makeFog(next);
    run.eresHidden = stageFog(next) && !!enemyRes(next);
    draft = { offer: offer, cols: enemyCols(next), fog: stageFog(next), scout: 0, scoutT: -1, scoutLost: null,
              scoutSaw: 0, picked: -1, pickT: 0, caption: stageFog(next) && !taught.fog, teachRow: !taught.gatesRow };
    taught.gatesRow = true;
    if (draft.caption) taught.fog = true;
    run.stageCrier = makeCrier('draft');
    resetView('draft');
    setScreen('draft');
    sfx('rustle');
    musicTo('quiet');
    return true;
  }

  // scouting: the soldiers it costs come from Infantry (DATA.scoutType); with fewer than that many Infantry,
  // from the most numerous type
  function scoutCost() {
    var want = typeof DATA.scoutCost === 'number' ? DATA.scoutCost : 2;
    var best = DATA.scoutType || 'inf';
    if ((run.army[best] || 0) < want) {
      best = typeIds[0];
      for (var i = 1; i < typeIds.length; i++) if ((run.army[typeIds[i]] || 0) > (run.army[best] || 0)) best = typeIds[i];
    }
    var n = Math.min(run.army[best] || 0, want);
    return { type: best, n: n };
  }
  function sendScouts() {
    if (!draft || draft.scout !== 1) return;
    var c = scoutCost();
    run.army[c.type] = (run.army[c.type] || 0) - c.n;
    run.scouted = (run.scouted || 0) + c.n;
    run.army = LOGIC.addUnits(run.army, c.type, 0);
    var hidden = [];
    for (var i = 0; i < 3; i++) if (!run.fog[i]) hidden.push(i);
    var both = Math.random() < (typeof DATA.scoutBoth === 'number' ? DATA.scoutBoth : 0.6);
    if (!both && hidden.length > 1) hidden = [hidden[Math.floor(Math.random() * hidden.length)]];
    draft.revealed = hidden;
    for (var k = 0; k < hidden.length; k++) run.fog[hidden[k]] = true;
    if (both) run.eresHidden = false;   // scouts who saw the whole line saw their reserve too
    draft.scout = 2; draft.scoutT = 0; draft.scoutLost = c; draft.scoutSaw = hidden.length;
    drumCue('ruff', 0.6, 'scouts'); sfx('rustle');
    newPhase();
  }

  function pickDraft(i) {
    if (!draft || draft.picked >= 0 || i < 0 || i >= draft.offer.length) return;
    run.deck.push(draft.offer[i]);
    run.justDrafted = draft.offer[i];
    draft.picked = i; draft.pickT = 0;   // a short "sign added" beat, then march on
    taught.picks = (taught.picks || 0) + 1;
    draft.extraLine = taught.picks <= 2;
    sfx('stamp');
  }

  function openVictory() {
    run.victoryCrier = makeCrier('victory');
    run.firstWin = false;
    if (!run.dev) {
      run.firstWin = !progress.won[curCamp];
      progress.won[curCamp] = true;
      if (progress.wonOrder.indexOf(curCamp) < 0) progress.wonOrder.push(curCamp);
      var fk = DATA.campaign && DATA.campaign.featured;
      if (fk && progress.kinds.indexOf(fk) < 0) progress.kinds.push(fk);
      var fellR = run.fell + (run.scouted || 0);
      progress.record[curCamp] = { raised: Math.max(run.gathered, LOGIC.armyTotal(run.army) + fellR), fell: fellR };
      if (DATA.campaign && DATA.campaign.finale) { progress.picked[curCamp] = true; 
        if (!progress.warWon) progress.warWonAt = todayStr();   // a war won before the date was kept keeps no date
        progress.warWon = true;
        progress.finale = { inf: run.army.inf || 0, cav: run.army.cav || 0, art: run.army.art || 0 };
      }
      saveProgress();
    }
    resetView('victory');
    setScreen('victory');
    sfx('rustle');
    musicTo('victory');
  }

  // ---------- gameplay ----------
  function armyRadius(n) {
    return 6 + 5.2 * Math.sqrt(Math.max(0, n));
  }

  function passGate(pair) {
    var side = armyX < MID ? 'left' : 'right';
    pair.chosen = side;
    var card = pair[side];
    var unit = cardUnit(card), passed = passedHere() - 1;   // this pair is already marked chosen
    var before = run.army[unit] || 0, gr = null;
    var lines = [], st = styleOf(unit);
    if (card.kind) {
      // the new gate kinds (FP_LOGIC.gateResult): a trade pays first, a risk is rolled here, a x2 is capped
      var fromBefore = card.from ? run.army[card.from] || 0 : 0;
      gr = LOGIC.gateResult(run.army, card, card.kind === 'risk' ? Math.random() : 0, passed);
      run.army = gr.army;
      pair.result = gr;
      if (gr.militia) {
        run.mil = (run.mil || 0) + gr.militia; run.gathered += gr.militia;
        lines.push({ text: '+' + gr.militia + ' Militia', color: st.onLight }, { text: 'for one battle', color: COLORS.muted });
        joiners.push({ type: unit, side: side === 'left' ? -1 : 1, t: 0, n: Math.min(6, Math.max(1, Math.round(gr.militia / 2))) });
      }
      if (card.kind === 'rally' && gr.gained) lines.push({ text: 'Rallied to your fewest', color: COLORS.muted });
      if (card.kind === 'muster') lines.push({ text: passed + (passed === 1 ? ' gate' : ' gates') + ' passed x' + (card.per || 2), color: COLORS.muted });
      if (gr.paid) { lines.push({ text: '\u2212' + gr.paid + ' ' + typeName(card.from), color: styleOf(card.from).onLight });
        hudTick[card.from] = { from: fromBefore, to: run.army[card.from] || 0, t: 0 }; }
      if (gr.lost) { lines.push({ text: 'Lost the gamble: \u2212' + gr.lost + ' ' + typeName(unit), color: COLORS.bad });
        hudTick[unit] = { from: before, to: run.army[unit] || 0, t: 0 }; sfx('thud'); }
      else if (card.kind === 'risk' && gr.win) lines.unshift({ text: 'The gamble pays', color: COLORS.good });
      if (card.kind === 'trade' && !gr.paid) lines.push({ text: 'No ' + typeName(card.from) + ' to trade', color: COLORS.muted });
      if (card.kind === 'mult' && !gr.gained) lines.push({ text: 'No ' + typeName(unit) + ' to double', color: COLORS.muted });
      run.fell += gr.lost || 0;
    } else run.army = LOGIC.addUnits(run.army, unit, cardValue(card));
    var gained = (run.army[unit] || 0) - before;
    run.gathered += Math.max(0, gained);
    if (gained > 0) lines.splice(gr && gr.kind === 'risk' ? 1 : 0, 0, { text: '+' + gained + ' ' + typeName(unit), color: st.onLight });
    else if (!gr) lines.push({ text: 'Army full', color: COLORS.muted });
    else if (gr.kind === 'muster') lines.unshift({ text: 'No gates passed yet', color: COLORS.muted });
    floats.push({ lines: lines, x: armyX, y: armyY() - 70, t: 0, dur: 1.2 });
    pair.passT = 0;
    if (gained > 0) {
      // the new troops run in from the sign's side; the HUD number ticks up while they do
      joiners.push({ type: unit, side: side === 'left' ? -1 : 1, t: 0, n: Math.min(6, Math.max(1, Math.round(gained / 2))) });
      hudTick[unit] = { from: before, to: run.army[unit] || 0, t: 0 };
    }
    sfx('gate');
    musicGate();
  }

  // ---------- line-up ----------
  // Street 1: Cavalry left, the empty Cannons slot in the centre, Infantry right (EVEN and WEAK showing), with
  // the ghost hand showing the one swap that fixes it. Street 2: the neutral order. From street 3 (reserve
  // streets): three lanes and the reserve; neutral order Infantry, Cavalry, (open), Cannons back.
  // Slots: 0-2 the front of each lane, 3 the reserve, 4-6 the rear of each lane (two-rank streets only).
  // A slot holds a piece { type, n, half } (one block per type, or one of its two halves after a split).
  var REAR0 = 4, CAP_T = 2.6;
  function rearSlot(l) { return REAR0 + l; }
  function laneOfSlot(i) { return i < 3 ? i : i >= REAR0 ? i - REAR0 : -1; }
  function isRear(i) { return i >= REAR0; }
  function startLine() {
    for (var p = 0; p < pairs.length; p++) if (!pairs[p].chosen) passGate(pairs[p]);
    var res = hasReserve(run.stageIndex);
    var order = res ? ['inf', 'cav', null, 'art'] : typeIds.slice(0, 3);
    var hintFrom = 0, hintTo = 1;
    if (run.stageIndex === 0 && tutorial()) { order = ['cav', 'art', 'inf']; hintFrom = 0; hintTo = 2; }
    var slots = [null, null, null, null, null, null, null];
    var FA = fightArmy();   // militia stand in the Infantry block for this battle
    for (var o = 0; o < order.length; o++) if (order[o] && (FA[order[o]] || 0) > 0) slots[o] = { type: order[o], n: FA[order[o]], half: false };
    // where each soldier stood in the marching column (the blocks form up from there)
    var start = {}, list = clusterList(run.army), cx = clusterX(list.length, armyX), cy = armyY();
    for (var j = 0; j < typeIds.length; j++) start[typeIds[j]] = [];
    for (var q = 0; q < list.length; q++) start[list[q]].push(spiralPos(q, cx, cy));
    // short captions the first time something new appears on the line-up (each once per session)
    var caps = [], stack = -1;
    for (var m = 0; m < 3; m++) if (run.cols[m] && run.cols[m].mixed && stack < 0) stack = m;
    if (run.quick && run.quick.teach) { caps.push({ text: 'Seals: STRONG beats what it faces, WEAK loses', kind: '' }); run.quick.teach = false; }
    if (res && !taught.reserve) { caps.push({ text: 'One block waits behind: reserve', kind: 'res' }); taught.reserve = true; }
    if (run.eres && !taught.eres) { caps.push({ text: 'They hold a reserve too', kind: 'eres' }); taught.eres = true; }
    var deepNow = deep(), helper = null;
    if (deepNow && !taught.deep) {
      // the first two-rank line-up: three captions, each until the player has done the thing (this session)
      if (stack >= 0) caps.push({ text: 'They stand two deep', kind: 'stack', lane: stack });
      if (!taught.rearDone) caps.push({ text: 'Put a block in the second rank', kind: 'rear', until: 'rearDone' });
      if (!taught.splitDone) caps.push({ text: 'Press Split to divide a block', kind: 'split', until: 'splitDone' });
      taught.deep = true;
      helper = 'Show me';
    } else if (deepNow) helper = 'Suggest'; else if (run.stageIndex === 1 && !taught.uneven) { caps.push({ text: 'Their line is uneven', kind: '' }); taught.uneven = true; }
    // the last street frame, to fade out over the field (skipped with reduced motion)
    transSnap = null;
    if (!reduceMotion && !(run.quick && !run.quick.march)) {
      try {
        transSnap = document.createElement('canvas');
        transSnap.width = canvas.width; transSnap.height = canvas.height;
        transSnap.getContext('2d').drawImage(canvas, 0, 0);
      } catch (err) { transSnap = null; }
    }
    line = { tr: transSnap ? 0 : TRANS_T, slots: slots, res: res, deep: deepNow, idle: 0, drag: null,
             slide: [0, 0, 0, 0, 0, 0, 0], slideY: [0, 0, 0, 0, 0, 0, 0], form: 0,
             start: start, hint: !hintSeen, hintT: 0, hintFrom: hintFrom, hintTo: hintTo, caps: caps, capI: 0, capT: 0,
             caption: caps.length ? caps[0].text : null, splitFlash: [0, 0, 0, 0, 0, 0, 0],
             helper: helper, demo: null, btns: {} };
    line.pulse = !!(caps.length && caps[0].kind === 'res');
    hintSeen = true;
    run.pieces = slots;
    // arriving lifts the fog: every column (both ranks) and their reserve are shown before anything is placed
    run.revealed = [false, false, false];
    var hid = false;
    for (var f = 0; f < 3; f++) if (!run.fog[f]) { run.revealed[f] = true; hid = true; }
    run.fog = [true, true, true];
    run.resRevealed = run.eresHidden;
    run.eresHidden = false;
    run.revealT = hid || run.resRevealed ? 0 : -1;
    setScreen('line');
    musicTo('line');
  }
  function curCap() { return line && line.caps.length && line.capI < line.caps.length ? line.caps[line.capI] : null; }
  function lineIdleMax() {
    return LINE_IDLE + (line.hint ? 2 : 0) + (line.res ? 3 : 0) + (line.caps.length ? 1 : 0) + Math.max(0, line.caps.length - 1) * CAP_T + (line.deep ? 4 : 0);
  }
  // a caption that waits for the player (not a timed one) is still up: the line does not march off by itself
  function capWaits() { var c = curCap(); return !!(c && c.until && !taught[c.until]); }

  // the drawn depth of a piece standing in the front slot of lane l (where its rear slot begins)
  function rearY(l) {
    var f = line ? line.slots[l] : null;
    if (!f) return FIELD_P + 40;
    var sp = LOGIC.BT[f.type].spacing, per = Math.max(1, Math.floor(LANE_W / sp)), rows = Math.ceil(f.n / per);
    return FIELD_P + LOGIC.rearBack(f.type, f.n, LANE_W) + rows * rowExtra(fieldLod(), f.type);
  }
  function slotPos(i) {
    if (i === 3) return { x: MID, y: RES_Y };
    if (isRear(i)) return { x: LANE_X[i - REAR0], y: rearY(i - REAR0) };
    return { x: LANE_X[i], y: FIELD_P };
  }
  // where a piece in slot `from` slides from when it moves to slot `to` (drawing only)
  function slideFrom(to, from, dg) {
    var pa = slotPos(from), pb = slotPos(to);
    line.slide[to] = pa.x - pb.x + (dg ? dg.dx : 0); line.slideY[to] = pa.y - pb.y + (dg ? dg.dy : 0);
  }
  // a rear piece with nobody in front of it moves up to the front
  function normalizeLine() {
    for (var l = 0; l < 3; l++) {
      var r = rearSlot(l);
      if (!line.slots[l] && line.slots[r]) { line.slots[l] = line.slots[r]; line.slots[r] = null; slideFrom(l, r, null); }
    }
    run.pieces = line.slots;
  }
  function swapSlots(a, b) {
    var n = line.slots.length;
    if (a === b || a < 0 || b < 0 || a >= n || b >= n) return;
    var dg = line.drag && line.drag.slot === a ? line.drag : null;
    var pa = slotPos(a), pb = slotPos(b);
    var t = line.slots[a]; line.slots[a] = line.slots[b]; line.slots[b] = t;
    // both pieces slide from where they were
    line.slide[b] = pa.x - pb.x + (dg ? dg.dx : 0); line.slideY[b] = pa.y - pb.y + (dg ? dg.dy : 0);
    line.slide[a] = pb.x - pa.x; line.slideY[a] = pb.y - pa.y;
    normalizeLine();
    sfx('tick');
  }
  // drop a half on its other half: they join again (in the slot it was dropped on)
  function rejoin(from, to) {
    var A = line.slots[from], B = line.slots[to];
    if (!A || !B || A.type !== B.type || from === to) return false;
    line.slots[to] = { type: A.type, n: A.n + B.n, half: false };
    line.slots[from] = null;
    line.slide[to] = 0; line.slideY[to] = 0;
    line.splitFlash[to] = 0.5;
    normalizeLine();
    sfx('stamp');
    return true;
  }
  function piecesOf(type) { var c = 0; for (var i = 0; i < line.slots.length; i++) if (line.slots[i] && line.slots[i].type === type) c++; return c; }
  // the Split button of a whole block: it splits in two (once per troop type); the second half goes to the rear slot
  // of the same lane, else the nearest empty slot (LOGIC.splitDest, the same rule the helper and the bots use)
  function splitAt(i) {
    var P = line.slots[i];
    if (!line.deep || !LOGIC.canSplit(line.slots, i)) return false;
    var to = LOGIC.splitDest(line.slots, i, line.res);
    if (to < 0) return false;
    var hi = Math.ceil(P.n / 2), lo = P.n - hi;
    line.slots[i] = { type: P.type, n: hi, half: true };
    line.slots[to] = { type: P.type, n: lo, half: true };
    slideFrom(to, i, null);
    line.splitFlash[i] = line.splitFlash[to] = 0.5;
    normalizeLine();
    taught.splitDone = true;
    line.idle = 0;
    sfx('tick');
    return true;
  }
  // the Join button of a half: the other half walks over and they are one block again, where this half stands
  function joinAt(i) {
    var P = line.slots[i];
    if (!P || !P.half) return false;
    for (var j = 0; j < line.slots.length; j++) if (j !== i && line.slots[j] && line.slots[j].type === P.type) {
      line.slots[i] = { type: P.type, n: P.n + line.slots[j].n, half: false };
      line.slots[j] = null;
      line.splitFlash[i] = 0.5;
      normalizeLine();
      line.idle = 0;
      sfx('stamp');
      return true;
    }
    return false;
  }

  // ---------- "Show me" (the first two-rank line-up) and "Suggest" (later ones) ----------
  // The helper plans a line by the matchup markers and the counts (LOGIC.suggestLine, no simulation) and plays it
  // as the player would: the ghost hand presses Split / Join and drags pieces, one step at a time.
  var DEMO_REACH = 0.45, DEMO_PRESS = 0.35, DEMO_DRAG = 0.7, DEMO_REST = 0.35;
  function startHelper() {
    if (!line || line.demo || !line.helper) return;
    var plan = LOGIC.suggestLine(line.slots, run.cols, line.res, DATA.types, run.eres, line.helper === 'Show me');
    taught.helperUsed = true;
    line.idle = 0;
    if (!plan.ops.length) { line.helperNote = 'Your line already matches theirs'; line.helperNoteT = 0; return; }
    line.demo = { ops: plan.ops, i: 0, t: 0, hx: MID, hy: H - 120, x0: MID, y0: H - 120 };
    sfx('rustle');
  }
  function opTarget(op) {
    if (op.kind === 'move') { var p = slotPos(op.from); return { x: p.x, y: p.y + 14 }; }
    var b = line.btns[op.slot];
    if (b) return { x: b.x + b.w / 2, y: b.y + b.h / 2 };
    var q = slotPos(op.slot); return { x: q.x, y: q.y };
  }
  function stepDemo(dt) {
    var D = line.demo, op = D.ops[D.i];
    if (!op) { line.demo = null; line.drag = null; return; }
    D.t += dt;
    var tg = opTarget(op);
    if (D.t < DEMO_REACH) {
      var k = D.t / DEMO_REACH; k = k * k * (3 - 2 * k);
      D.hx = D.x0 + (tg.x - D.x0) * k; D.hy = D.y0 + (tg.y - D.y0) * k;
      return;
    }
    if (op.kind === 'move') {
      var pa = slotPos(op.from), pb = slotPos(op.to), m = Math.min(1, (D.t - DEMO_REACH) / DEMO_DRAG);
      m = m * m * (3 - 2 * m);
      var dx = (pb.x - pa.x) * m, dy = (pb.y - pa.y) * m;
      line.drag = { id: -1, slot: op.from, x0: pa.x, y0: pa.y, dx: dx, dy: dy, moved: true, to: op.to, demo: true };
      D.hx = pa.x + dx; D.hy = pa.y + 14 + dy;
      if (m >= 1 && !D.applied) { D.applied = true; swapSlots(op.from, op.to); line.drag = null; }
      if (D.t >= DEMO_REACH + DEMO_DRAG + DEMO_REST) nextDemoStep();
      return;
    }
    D.press = Math.min(1, (D.t - DEMO_REACH) / DEMO_PRESS);
    if (D.press >= 1 && !D.applied) { D.applied = true; if (op.kind === 'split') splitAt(op.slot); else joinAt(op.slot); }
    if (D.t >= DEMO_REACH + DEMO_PRESS + DEMO_REST + 0.2) nextDemoStep();
  }
  function nextDemoStep() {
    var D = line.demo;
    D.i++; D.t = 0; D.applied = false; D.press = 0; D.x0 = D.hx; D.y0 = D.hy;
    line.drag = null;
    if (D.i >= D.ops.length) { line.demo = null; line.helperNote = 'Your turn: change anything'; line.helperNoteT = 0; }
  }
  function demoCaption() {
    var D = line.demo, op = D && D.ops[D.i];
    if (!op) return null;
    if (op.kind === 'split') return 'Split divides a block in two';
    if (op.kind === 'join') return 'Join makes it one block again';
    return isRear(op.to) ? 'Drag a block into the second rank' : op.to === 3 ? 'Drag a block into the reserve' : 'Drag a block to its lane';
  }

  // our side as the battle takes it: { cols, reserve } from the slots
  function mySide() {
    var S = { cols: [null, null, null], reserve: null }, sl = line.slots;
    for (var l = 0; l < 3; l++) {
      var f = sl[l], r = sl[rearSlot(l)];
      if (f && r) S.cols[l] = { parts: [{ type: f.type, n: f.n }, { type: r.type, n: r.n }] };
      else if (f || r) S.cols[l] = { type: (f || r).type, n: (f || r).n };
    }
    if (line.res && sl[3]) S.reserve = { type: sl[3].type, n: sl[3].n };
    return S;
  }
  function startFight() {
    if (!line) return;
    normalizeLine();
    run.pieces = line.slots.slice();
    if (run.qfog) { run.revealed = run.qfog.map(function (v) { return !v; }); run.qfog = null; run.revealT = 0; }
    var res = line.res;
    LOGIC.placeOurs(bt, mySide(), res);
    if (run.mil) LOGIC.markMilitia(bt, run.mil);
    run.lastBattle = { army: run.army, stage: run.stageIndex, mil: run.mil || 0 };
    battle = { t: 0, endT: -1, acc: 0, ev: { volley: 0, cannon: 0, hit: 0, pop: 0, bigHit: 0 }, lastBig: 0,
               joinsSeen: 0, flanks: [], flankCounted: false, slowT: -1, regroup: null, res: res,
               resHint: res && bt.reserve.state === 1 && !taught.reserveSwipe, reason: '', stepsSeen: 0, ups: [], eresSeen: 0 };
    if (battle.resHint) taught.reserveSwipe = true;
    for (var k in bt.events) bt.events[k] = 0;
    line = null;
    battleSend = null;
    UM.n = 0; SM.n = 0; blasts.length = 0; strikes.length = 0; BM = [];
    setScreen('battle');
    if (musicLive()) musicTo('battle'); else sfx('drum');
  }

  function finishBattle() {
    var won = bt.winner === 0, R = battle.report || LOGIC.battleReport(bt, stragglerShare());
    // the army that marches on: those standing, plus (after a win) the stragglers who return
    run.army = won ? LOGIC.armyAfter(R) : LOGIC.battleArmy(bt, 0);
    if (!won && R.mil.now) run.army = LOGIC.addUnits({ inf: Math.max(0, run.army.inf - R.mil.now), cav: run.army.cav, art: run.army.art }, 'inf', 0);
    run.mil = 0;   // the militia go home after their battle, whatever happened
    run.milLost = (run.milLost || 0) + R.mil.lost;
    run.lastBattle.kills = bt.kills;
    run.lastBattle.reason = battle.reason || '';
    run.lastBattle.report = R;
    run.fell += R.lost - R.back + R.mil.lost;
    run.returned += R.back;
    if (won) run.streets.push({ stage: run.stageIndex, name: DATA.stages[run.stageIndex].name, before: R.start,
                                after: R.now + R.back, lost: R.lost, back: R.back, reason: battle.reason || '' });
    battle = null;
    if (!won) { resetView('defeat'); setScreen('defeat'); sfx('rustle'); musicTo('quiet'); return; }
    afterBattleWon();
  }

  function update(dt) {
    screenTime += dt;
    if (shake > 0) shake = Math.max(0, shake - dt * 5);
    for (var f = floats.length - 1; f >= 0; f--) {
      floats[f].t += dt;
      if (floats[f].t >= floats[f].dur) floats.splice(f, 1);
    }
    if (run && run.revealT >= 0 && run.revealT < 2) run.revealT += dt;
    if (screen === 'draft' && draft) {
      if (draft.scoutT >= 0) draft.scoutT += dt;
      if (draft.teachRow) { draft.teachT = (draft.teachT || 0) + dt; if (draft.teachT > 2.2) draft.teachRow = false; }
      if (draft.picked >= 0) { draft.pickT += dt; if (draft.pickT >= (draft.extraLine ? 2.2 : 1.6)) { draft = null; startStage(run.stageIndex + 1); return; } }
    }
    for (var jn = joiners.length - 1; jn >= 0; jn--) { joiners[jn].t += dt; if (joiners[jn].t > 0.6) joiners.splice(jn, 1); }
    for (var hk in hudTick) { hudTick[hk].t += dt; if (hudTick[hk].t > 0.5) delete hudTick[hk]; }
    musicFrame();
    if (screen === 'upgrade' && upick && upick.picked >= 0) { upick.t += dt; if (upick.t > 1.6) { upick = null; openMap(); return; } }
    if (screen === 'ending') { updateEnding(dt); return; }
    if (run && run.kindCap) { run.kindCap.t += dt; if (run.kindCap.t > 4) run.kindCap = null; }
    if (screen === 'run') {
      stageBannerT += dt;
      if (run.stageIndex === 0 && !taught.steer && tutorial()) { taught.steer = true; run.steerT = 0; }
      if (run.steerT !== undefined && run.steerT >= 0) { run.steerT += dt; if (run.steerT > 3.4) run.steerT = -1; }
      STREET.scroll += speed * dt / DEPTH_K;   // drawing only: the ground texture moves with the gates
      armyX += (targetX - armyX) * Math.min(1, dt * 14);
      var cy = armyY();
      var dy = speed * dt;
      var all = true;
      for (var i = 0; i < pairs.length; i++) {
        var p = pairs[i];
        p.y += dy;
        if (!p.tag && p.y + GATE_H > HUD_H + 30) {
          // the first time a drafted card's gate comes into view: its building's name, briefly
          p.tag = { side: null, t: 0 };
          var kc = p.left.kind || p.right.kind;
          if (kc && !progress.seenKinds[kc] && !run.kindCap) { progress.seenKinds[kc] = true; saveProgress(); run.kindCap = { kind: kc, t: 0 }; }
          var sides = ['left', 'right'];
          for (var sd = 0; sd < 2; sd++) {
            var gc = p[sides[sd]];
            if (gc.draft && !run.seenGate[gc.id]) { run.seenGate[gc.id] = true; p.tag.side = sides[sd]; break; }
          }
        }
        if (p.tag) p.tag.t += dt;
        if (p.passT !== undefined) p.passT += dt;
        if (!p.chosen && p.y + GATE_H / 2 >= cy) passGate(p);
        if (!p.chosen) all = false;
      }
      enemyLine.y += dy;
      if (enemyLine.y >= FIELD_E && all) { enemyLine.y = FIELD_E; startLine(); }
    } else if (screen === 'line') {
      line.form = Math.min(1, line.form + dt / (reduceMotion ? 0.55 : TRANS_T));
      if (line.tr < TRANS_T) { line.tr += dt; if (line.tr >= TRANS_T) transSnap = null; }
      else if (!line.drag && !line.demo && !capWaits()) line.idle += dt;
      line.hintT += dt;
      if (line.deep) for (var rr = 0; rr < 3; rr++) if (line.slots[rearSlot(rr)]) taught.rearDone = true;
      if (line.tr >= TRANS_T && line.form >= 1) {
        line.capT += dt;
        var c0 = curCap();
        // a timed caption moves on after CAP_T; one that asks for something stays until it is done
        var doneC = c0 && (c0.until ? !!taught[c0.until] : line.capT >= CAP_T);
        if (line.capI < line.caps.length - 1 && doneC) { line.capI++; line.capT = 0; line.hintT = 0; }
        else if (line.capI === line.caps.length - 1 && c0 && c0.until && taught[c0.until]) { line.capI++; line.capT = 0; }
        var cc = curCap();
        line.caption = cc ? cc.text : null;
        line.pulse = !!(cc && cc.kind === 'res');
        if (line.demo) stepDemo(dt);
      }
      if (line.helperNote) line.helperNoteT = (line.helperNoteT || 0) + dt;
      for (var s = 0; s < 7; s++) {
        line.slide[s] *= Math.max(0, 1 - dt * 12); line.slideY[s] *= Math.max(0, 1 - dt * 12);
        if (line.splitFlash[s] > 0) line.splitFlash[s] -= dt;
      }
      if (line.idle >= lineIdleMax() && !run.quick) startFight();
    } else if (screen === 'battle') {
      battle.t += dt;
      // the first flank win of the run: about 1 s at half speed while the survivors run to the centre
      var sdt = dt;
      if (battle.slowT >= 0 && battle.slowT < SLOW_TIME) { battle.slowT += dt; sdt = dt * 0.5; }
      watchLanes();
      if (battle.hitStop > 0) { battle.hitStop -= dt; sdt *= 0.3; }
      if (battle.t < OPEN_BEAT) sdt = 0;   // the opening beat: both lines in place, nobody moves yet
      // no dead time: once one side is clearly finished (a handful left against many) the end plays faster, and a
      // very long fight speeds up after CAP_FROM s (the simulation is the same either way; only the playback rate)
      var rate = 1;
      if (!bt.over) {
        var al0 = 0, al1 = 0;
        for (var ui = 0; ui < bt.n; ui++) { var uu = bt.units[ui]; if (uu.alive && uu.hp > 0) { if (uu.side) al1++; else al0++; } }
        var lo = Math.min(al0, al1), hi = Math.max(al0, al1), loStart = al0 < al1 ? bt.n - bt.nEnemy : bt.nEnemy;
        if (lo <= Math.max(2, 0.08 * loStart) && hi >= 4 * Math.max(1, lo)) rate = WRAP_RATE;
        if (battle.t > CAP_FROM) rate = Math.max(rate, 1 + (battle.t - CAP_FROM) * CAP_RAMP);
      }
      battle.rate = (battle.rate || 1) + (rate - (battle.rate || 1)) * Math.min(1, dt * 4);
      battle.acc += sdt * battle.rate / PACE;
      var steps = 0;
      while (battle.acc >= SIM_DT && steps < 8) { LOGIC.stepBattle(bt, SIM_DT, SIM_DT * PACE / battle.rate); battle.acc -= SIM_DT; steps++; }
      if (steps >= 8) battle.acc = 0;
      if (bt.over && !steps) LOGIC.stepBattle(bt, dt / PACE, dt);   // after the end: smoke and the fallen, in real time
      battleSounds();
      watchFlanks(dt);
      watchRanks(dt);
      if (battle.stampT) for (var si = 0; si < 3; si++) battle.stampT[si] += dt;
      if (bt.over) {
        if (battle.endT < 0) {
          battle.endT = 0; battle.reason = reasonLine(bt.winner === 0);
          var upn = bt.winner === 0 && DATA.upgradesOn && DATA.upgradesOn.length ? LOGIC.upgradeNote(bt, true, DATA, DATA.upgradesOn) : '';
          if (upn && battle.reason) battle.reason += ' (' + upn + ' helped)';
          // the enemy's own upgrades, named when they mattered in a lost battle
          var eun = bt.winner !== 0 && enemyUps().length ? LOGIC.enemyUpgradeNote(bt, DATA, enemyUps()) : '';
          if (eun && battle.reason) battle.reason += ' (their ' + eun + ' told)';
          battle.enemyNote = eun;
          battle.upNote = upn;
          battle.report = LOGIC.battleReport(bt, stragglerShare());   // before any straggler stands up again
          musicTo(bt.winner === 0 ? 'won' : 'lost');
          if (bt.winner === 0) startRegroup();
          if (run.quick) quickRecord();
        }
        battle.endT += dt;
        stepRegroup();
        // the report stays until the player taps (it marches on by itself after REPORT_WAIT s)
        if (battle.endT >= REPORT_WAIT && !run.quick) finishBattle();
      }
    }
  }

  // a lane just decided: its flag stamps in, a 80 ms slow-down, a light drum roll, a small shake
  function watchLanes() {
    if (!battle.ld) battle.ld = [-1, -1, -1];
    for (var l = 0; l < 3; l++) {
      if (bt.laneDone[l] === battle.ld[l]) continue;
      battle.ld[l] = bt.laneDone[l];
      if (bt.laneDone[l] !== 0 && bt.laneDone[l] !== 1) continue;
      battle.stampT = battle.stampT || [9, 9, 9];
      battle.stampT[l] = 0;
      if (!reduceMotion && !bt.over) { battle.hitStop = 0.08; shake = Math.min(1, shake + 0.5); }
      sfx('rout');
    }
  }

  // a second line stepping up (a short forward arrow in its lane, a tick); their reserve marked (drum + flag)
  function watchRanks(dt) {
    for (var u = 0; u < battle.ups.length; u++) battle.ups[u].t += dt;
    while (battle.stepsSeen < bt.steps.length) {
      var st = bt.steps[battle.stepsSeen++];
      if (bt.over) continue;
      battle.ups.push({ side: st.side, lane: st.lane, t: 0 });
      sfx('tick');
    }
    if (bt.eres.state >= 2 && !battle.eresMarked) { battle.eresMarked = true; battle.eresT = 0; drumCue('ruff', 1.2, 'enemy reserve'); }
    if (battle.eresMarked) battle.eresT += dt;
  }

  // ---------- flanks, then centre (taught by showing) ----------
  // When one of our flank blocks wins and its survivors run to the centre: ground arrows from that flank
  // to the centre. The first street where it happens also gets ~1 s at half speed and a short caption;
  // the next two such streets get the arrows only; after that nothing.
  var SLOW_TIME = 1.0, FLANK_ARROW_T = 2.2, FLANK_STREETS = 3;
  function watchFlanks(dt) {
    for (var f = 0; f < battle.flanks.length; f++) battle.flanks[f].t += dt;
    while (battle.joinsSeen < bt.joins.length) {
      var j = bt.joins[battle.joinsSeen++];
      if (j.side !== 0 || !j.enemyThere || j.from === 1 || j.to !== 1) continue;
      if (!battle.flankCounted) {
        if (run.flankStreets >= FLANK_STREETS) return;
        battle.flankCounted = true;
        battle.caption = run.flankStreets === 0;
        if (battle.caption) battle.slowT = 0;
        run.flankStreets++;
      }
      var sum = 0, cnt = 0;
      for (var i = 0; i < bt.n; i++) {
        var u = bt.units[i];
        if (u.alive && u.side === 0 && u.lane === j.to && u.moving) { sum += u.y; cnt++; }
      }
      var y = cnt ? sum / cnt : FIELD_P;
      y = Math.max(FIELD_E + 40, Math.min(FIELD_P + 20, y));
      battle.flanks.push({ from: j.from, to: j.to, y: y, t: 0 });
    }
  }

  // ground arrows (drawn under the soldiers)
  function drawFlankArrows() {
    if (!battle || !battle.flanks.length) return;
    for (var f = 0; f < battle.flanks.length; f++) {
      var fl = battle.flanks[f];
      if (fl.t > FLANK_ARROW_T) continue;
      var a = fl.t < 0.15 ? fl.t / 0.15 : fl.t > FLANK_ARROW_T - 0.4 ? (FLANK_ARROW_T - fl.t) / 0.4 : 1;
      var dir = LANE_X[fl.to] > LANE_X[fl.from] ? 1 : -1;
      var x0 = LANE_X[fl.from] - dir * 8, x1 = LANE_X[fl.to] - dir * 14;
      // hatched ground arrow (under the soldiers), with a short slide so the direction reads
      var slide = ((fl.t * 30) % 12) * dir;
      ART.arrow(ctx, (x0 + x1) / 2 + slide, fl.y, Math.abs(x1 - x0) + 10, { angle: dir > 0 ? 0 : Math.PI, color: COLORS.good, alpha: 0.9 * a });
    }
    ctx.globalAlpha = 1;
  }

  // ---------- after a won battle: the survivors regroup into the marching column (under 1 s) ----------
  // Then the stragglers (half of those lost, per type) get up where they fell and walk back into the group, one
  // after another (drawing only: the numbers are in the report; the HUD counts them in as they stand up).
  var REGROUP_T = 0.8, STRAG_AT = 1.0, STRAG_WALK = 1.3, STRAG_GAP = 0.05;
  function regroupY() { return FIELD_P + 64; }
  function startRegroup() {
    var list = [], q = 0, k, i, u;
    for (k = 0; k < typeIds.length; k++) {
      for (i = 0; i < bt.n; i++) {
        u = bt.units[i];
        if (!u.alive || u.hp <= 0 || u.side !== 0 || u.type !== typeIds[k]) continue;
        var p = spiralPos(q++, MID, regroupY());
        list.push({ u: u, x0: u.x, y0: u.y, x1: p.x, y1: p.y });
      }
    }
    battle.regroup = list;
    // stragglers: the most recently fallen of each type first (still lying on the field)
    var S = [], R = battle.report, nth = 0;
    for (k = 0; k < (R ? R.rows.length : 0); k++) {
      var row = R.rows[k], dead = [];
      if (!row.back) continue;
      for (i = 0; i < bt.n; i++) { u = bt.units[i]; if (u.side === 0 && u.type === row.type && (!u.alive || u.hp <= 0)) dead.push(u); }
      dead.sort(function (a, b) { return (a.alive ? -1 : a.dead) - (b.alive ? -1 : b.dead); });
      for (var j = 0; j < Math.min(row.back, dead.length); j++) {
        var sp = spiralPos(q++, MID, regroupY());
        S.push({ u: dead[j], x0: dead[j].x, y0: dead[j].y, x1: sp.x, y1: sp.y, t0: STRAG_AT + Math.min(1.2, nth++ * STRAG_GAP), up: false });
      }
    }
    battle.strag = S;
  }
  function stepRegroup() {
    var R = battle.regroup, i, r;
    if (!R) return;
    var m = Math.min(1, battle.endT / REGROUP_T);
    m = m * m * (3 - 2 * m);
    for (i = 0; i < R.length; i++) {
      r = R[i];
      r.u.x = r.x0 + (r.x1 - r.x0) * m;
      r.u.y = r.y0 + (r.y1 - r.y0) * m;
    }
    var S = battle.strag || [];
    for (i = 0; i < S.length; i++) {
      r = S[i];
      if (battle.endT < r.t0) continue;
      if (!r.up) { r.up = true; r.u.alive = true; r.u.hp = 1; r.u.dead = -1; r.u.dieT = 0; r.u.flash = 0; if (i === 0) drumCue('flam', 0.8, 'stragglers'); }
      var k = reduceMotion ? 1 : Math.min(1, (battle.endT - r.t0) / STRAG_WALK);
      r.u.x = r.x0 + (r.x1 - r.x0) * k;
      r.u.y = r.y0 + (r.y1 - r.y0) * k;
    }
  }

  // One plain line saying why the battle went as it did, built from the first lane that was decided:
  // lost: the first lane of ours that fell, and who broke it; won: the first lane we took, and the next one.
  // Only the type names Infantry, Cavalry and Cannons are used.
  var VERB = { inf: ' shot down ', cav: ' rode down ', art: ' broke ' };
  var PL = { inf: 'infantry', cav: 'cavalry', art: 'cannons' };
  var LANE_AT = ['on the left', 'in the centre', 'on the right'], LANE_NAME = ['left', 'centre', 'right'];
  function reasonLine(won) { return LOGIC.reasonLine(bt, won, DATA.types); }

  // sounds and shake from what happened in the battle since the last frame (throttled in sfx)
  function battleSounds() {
    var e = bt.events, o = battle.ev;
    battleFire();
    // hooves: when riders start a charge
    var riding = 0;
    if (bt.t > 0.35) for (var ri = 0; ri < bt.n && riding < 3; ri++) { var ru = bt.units[ri]; if (ru.alive && ru.type === 'cav' && ru.tgt >= 0 && UM.mv && UM.mv[ri] > 1) riding++; }
    if (riding >= 2 && !battle.riding) sfx('hooves');
    battle.riding = riding >= 2;
    if (e.bigHit > o.bigHit && !reduceMotion) shake = Math.min(1, shake + 0.6);
    for (var k in e) o[k] = e[k];
  }

  // ---------- sound (WebAudio, synthesized; created on the first tap; silent if unavailable) ----------
  // makeEngine(ac) builds the whole graph on any context (the live AudioContext, or an OfflineAudioContext for
  // the #test render hook): buses -> master gain -> compressor (-12 dB, 10:1, fast) -> soft clip at -1 dBFS.
  // Phone speakers give almost nothing under ~150 Hz, so weight comes from 100-400 Hz body, strong transients
  // and long tails; the sub layers are there for headphones only. Each sound is one "event" (however many
  // nodes it uses); at most MAX_EVENTS sound at once, newer ones are dropped. A cannon ducks the musket bus.
  var MAX_EVENTS = 10;
  var MUSKET_LEVEL = 1.0;   // musket bus level (was 0.8): the owner asked for slightly more sound from the muskets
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
    E.musket = ac.createGain(); E.musket.gain.value = MUSKET_LEVEL; E.musket.connect(E.master);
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
    E.musket.gain.setTargetAtTime(MUSKET_LEVEL * 0.5, t, 0.01); E.musket.gain.setTargetAtTime(MUSKET_LEVEL, t + 0.25, 0.15);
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
  // UI sounds (on the quiet ui bus). The music (fife tunes, the march, battle drums) is FP_MUSIC: see 'music' below.
  function snare(E, t, acc) { nz(E, E.white, t, 'bandpass', 1900, 0.9, 0.8 * acc, 0.002, 0.07, E.ui); osc(E, t, 'triangle', 190, 150, 0.04, 0.25 * acc, 0.06, E.ui); }
  var SND_DUR = { cannon: 2.6, cannonEnemy: 2.6, musket: 0.45, volley: 1.0, volleyBig: 1.0, volleyEnemy: 1.0, hooves: 0.8, rout: 0.6,
                  gate: 0.8, tick: 0.1, stamp: 0.25, rustle: 0.35, thud: 0.5, drum: 0.35 };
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
  }

  var audio = null, eng = null, muted = false, lastSfx = {};
  function initAudio() {
    if (audio) return;
    try {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) { audio = false; return; }
      audio = new AC();
      eng = makeEngine(audio);
      eng.master.gain.value = muted ? 0 : 0.45;
    } catch (err) { audio = false; eng = null; }
    musicInit();
  }
  function setMuted(m) {
    muted = m;
    try { if (eng) eng.master.gain.setTargetAtTime(m ? 0 : 0.45, audio.currentTime, 0.02); } catch (err) { /* ignore */ }
    musicMuted(m);
  }
  var SFX_GAP = { cannon: 0.12, gate: 0.08, tick: 0.05, drum: 0.2, stamp: 0.15, rustle: 0.3, thud: 0.5, hooves: 1.4, rout: 0.4, musket: 0.07 };
  function sfx(kind, opts, key) {
    if (muted || !audio || !eng) return;
    try {
      var t = audio.currentTime + 0.01, k = key || kind;
      if (lastSfx[k] !== undefined && t - lastSfx[k] < (SFX_GAP[kind] || 0.1)) return;
      lastSfx[k] = t;
      if (window.__fpSfxLog) window.__fpSfxLog.push([+t.toFixed(3), kind, opts || {}]);
      playSound(eng, kind, t, opts);
    } catch (err) { /* sound is optional */ }
  }
  // ---------- music: a synthesized fife-and-drum corps (FP_MUSIC, fp-music/music.js; tunes FP_TUNES) ----------
  // It plays through eng.master, so the mute button and the limiter apply. What plays when is decided here; the
  // tunes, volumes and corps sizes are in DATA.music. Every change waits for a bar line (or ends with the cutoff
  // stroke or a short fade); the next piece starts when the engine reports the old one ended.
  //   title: Chester (two soft fifes) | street: the street's tune after a roll-off, the corps growing with the army,
  //   a drum ruff on each gate, the B strain from the first gate | line-up: drums only at the common step, then the
  //   enemy's drums far off | battle: To Arms, then the long roll, ducked under the guns; an accent when a reserve
  //   goes in | won: the flourish, then the Yankee Doodle B strain | lost: the parley, then silence | draft and
  //   Town Crier: silence (one quiet ruff when the crier opens) | Victory: Chester, then Yankee Doodle, full corps.
  var MUS = DATA.music || {}, MUSIC = typeof FP_MUSIC !== 'undefined' && FP_MUSIC && FP_MUSIC.init ? FP_MUSIC : null;
  var mus = { on: false, state: null, next: null, nextId: null, nextT: 0, level: -1, gates: 0, distant: false, armsAt: -1, log: [], resState: 0 };
  function mlog(what, x) {
    mus.log.push({ t: audio ? +audio.currentTime.toFixed(2) : 0, screen: screen, stage: run ? run.stageIndex : -1, what: what, x: x === undefined ? null : x });
    if (mus.log.length > 600) mus.log.splice(0, 100);
  }
  function musicLive() { return mus.on && !muted && !document.hidden; }
  function mvol(k) { var v = MUS.volume && MUS.volume[k]; if (typeof v === 'number') MUSIC.setVolume(v); }
  function corpsOpts(o) {
    o = o || {}; o.timbre = MUS.timbre || 'clear'; o.tuning = MUS.tuning || 'rope'; o.maxFifes = MUS.maxFifes || 4; o.maxSnares = 3; if (typeof MUS.fifeLevel === 'number') o.fifeLevel = MUS.fifeLevel;
    return o;
  }
  function musicInit() {
    if (!MUSIC || !audio || !eng || mus.on) return;
    try {
      MUSIC.init(audio, eng.master);
      MUSIC.prepare(MUS.tuning || 'rope');
      MUSIC.on('end', function (e) {
        if (e.id === MUS.distantTune) return;
        mlog('end', e.id);
        if (!mus.next || (mus.nextId && e.id !== mus.nextId)) return;
        var f = mus.next; mus.next = null;
        if (f && musicLive()) { try { f(); } catch (err) { /* optional */ } }
      });
      MUSIC.on('strain', function (e) { if (e.id !== MUS.distantTune) mlog('strain', e.id + ':' + e.strain); });
      MUSIC.on('bar', function (e) {   // the victory strain under the report: stop at the end of its last bar
        if (mus.state === 'won' && e.id === 'yankeeDoodle' && e.bar === (MUS.victoryStrainBars || 8) - 1) { MUSIC.stop({ atBarEnd: true, ending: 'cutoff' }); mlog('stop', 'strain end'); }
        if (mus.state === 'endE' && end && end.E && end.E.solo && e.id === 'roadToBoston' && e.bar === 7) { MUSIC.stop({ atBarEnd: true, ending: 'none', fade: 0.12 }); mlog('stop', 'the fife ends its strain: silence'); }
      });
      mus.on = true;
      mlog('init', audio.sampleRate);
      musicTo(musicStateOf(), true);
    } catch (err) { mus.on = false; }
  }
  function armyIntensity() {
    var n = run ? LOGIC.armyTotal(run.army) : 0, T = MUS.intensity || [[0, 0.5]], x = T[0][1];
    for (var i = 0; i < T.length; i++) if (n >= T[i][0]) x = T[i][1];
    var mi = run && MUS.streetMinIntensity ? MUS.streetMinIntensity[run.stageIndex] || 0 : 0;
    return Math.max(x, mi);
  }
  // finish what plays (at its bar line, with the cutoff stroke, or a short fade), then fn; with nothing playing, fn now
  function musicChange(fn, how) {
    var p = MUSIC.position();
    mus.next = fn || null; mus.nextId = p.id || null; mus.nextT = audio.currentTime + 4;   // never wait over 4 s for the end
    if (p.playing) {
      if (how === 'fade') MUSIC.stop({ atBarEnd: false, ending: 'none', fade: 0.6 });
      else MUSIC.stop({ atBarEnd: true, ending: how || 'cutoff', fade: 0.25 });
    } else { mus.next = null; if (fn) fn(); }
  }
  // when the piece `id` (now playing) ends by itself, fn
  function musicThen(id, fn) { mus.next = fn; mus.nextId = id; mus.nextT = Infinity; }
  function stopDistant() { if (mus.distant) { MUSIC.stopDistant({ fade: 0.3 }); mus.distant = false; mlog('distant off'); } }
  function musicStateOf() {
    if (screen === 'title' || screen === 'map' || screen === 'upgrade' || screen === 'dev') return 'title';
    if (screen === 'run') return 'street';
    if (screen === 'line') return 'line';
    if (screen === 'battle') return bt && bt.over ? 'quiet' : 'battleResume';
    if (screen === 'ending') return end ? 'end' + end.scene : 'quiet';
    if (screen === 'victory') return 'victory';
    return 'quiet';
  }
  // enter a music state. `resume`: after unmute / init, the state is picked up where the game is (no fanfares)
  function musicTo(st, resume) {
    if (!mus.on) return;
    if (st === 'battleResume') { st = 'battle'; resume = true; }
    mus.state = st;
    if (!musicLive()) return;
    mlog('state', st);
    mus.armsAt = -1;
    if (st !== 'line' && st !== 'battle') stopDistant();
    if (/^end[CDEB]$/.test(st)) endMusic(st, resume);
    else if (st === 'title') {
      musicChange(function () { mvol('title'); MUSIC.duck(0); MUSIC.play(MUS.title || 'chester', corpsOpts({ fifes: 2, snares: 1, bass: false, loop: true })); mlog('play', 'chester x2'); }, 'fade');
    } else if (st === 'street') {
      var id = (MUS.streets || [])[run.stageIndex] || 'roadToBoston', I = armyIntensity();
      mus.gates = 0; mus.level = I;
      musicChange(function () {
        mvol('march'); MUSIC.duck(0);
        MUSIC.play(id, corpsOpts({ intro: 'rolloff', intensity: I, loop: true }));
        mlog('play', id); mlog('intensity', I);
      }, MUSIC.position().id === 'chester' ? 'fade' : 'cutoff');
    } else if (st === 'line') {
      mus.distant = false;
      musicChange(function () {
        mvol('lineup'); MUSIC.duck(0);
        MUSIC.cadence('street24', corpsOpts({ tempo: MUS.lineupTempo || 75, snares: 1, bass: false, loop: true }));
        mlog('play', 'street24 @' + (MUS.lineupTempo || 75));
      });
    } else if (st === 'battle') {
      mus.resState = bt ? bt.reserve.state : 0;
      if (!mus.distant && !resume) startDistant();
      if (resume) { mvol('battle'); musicLongRoll(); return; }
      // To Arms on the next beat of the line-up drums (the enemy's drums are cut off by it)
      var pos = MUSIC.position(), tn = audio.currentTime, at = tn + 0.08;
      if (pos.playing && pos.nextBeatTime) { at = pos.nextBeatTime - 0.06; while (at < tn + 0.25) at += pos.beatDur; }
      mus.armsAt = at; mus.next = null;
    } else if (st === 'won') {
      musicChange(function () {
        MUSIC.duck(0); mvol('result');
        MUSIC.cadence('victory', corpsOpts({ snares: 3, bass: true })); mlog('play', 'victory flourish');
        musicThen('victory', function () {
          MUSIC.play('yankeeDoodle', corpsOpts({ startStrain: 'B', loop: false, intensity: Math.max(0.5, mus.level) }));
          mlog('play', 'yankeeDoodle:B');
        });
      });
    } else if (st === 'lost') {
      musicChange(function () { MUSIC.duck(0); mvol('result'); MUSIC.cadence('parley', corpsOpts({ snares: 1, bass: true })); mlog('play', 'parley'); });
    } else if (st === 'victory') {
      musicChange(function () {
        MUSIC.duck(0); mvol('victory');
        MUSIC.play('chester', corpsOpts({ fifes: 4, snares: 3, bass: true, loop: false })); mlog('play', 'chester x4');
        musicThen('chester', function () {
          MUSIC.play('yankeeDoodle', corpsOpts({ intensity: 1, loop: false })); mlog('play', 'yankeeDoodle full');
          musicThen('yankeeDoodle', function () { MUSIC.cadence('victory', corpsOpts({ snares: 3, bass: true })); mlog('play', 'victory flourish'); });
        });
      });
    } else {   // quiet: the draft, the Town Crier, defeat
      musicChange(null);
    }
  }
  function startDistant() {
    if (mus.distant || !musicLive()) return;
    MUSIC.distant(MUS.distantTune || 'britishGrenadiers', { fifes: 0, snares: 2, bass: true, tempo: MUS.distantTempo || 116, tuning: 'tight', loop: true });
    mus.distant = true; mlog('distant', MUS.distantTune);
  }
  function musicLongRoll() {
    MUSIC.duck(MUS.battleDuck === undefined ? 0.75 : MUS.battleDuck);
    MUSIC.cadence('longRoll', corpsOpts({ snares: 2, bass: true, loop: true })); mlog('play', 'longRoll');
  }
  // called every frame
  function musicFrame() {
    if (!mus.on || !musicLive()) return;
    var tn = audio.currentTime;
    if (mus.next && tn > mus.nextT) { var f = mus.next; mus.next = null; mlog('late end'); f(); }
    if (mus.state === 'line' && line && !mus.distant && line.tr >= TRANS_T && line.idle >= lineIdleMax() - (MUS.distantLead || 5)) startDistant();
    if (mus.armsAt >= 0 && tn >= mus.armsAt) {
      mus.armsAt = -1;
      mvol('battle'); MUSIC.duck(MUS.toArmsDuck || 0);
      MUSIC.cadence('toArms', corpsOpts({ snares: 3, bass: true, at: 'now' })); mlog('play', 'toArms');
      stopDistant();
      musicThen('toArms', function () { if (mus.state === 'battle') musicLongRoll(); });
    }
    if (mus.state === 'battle' && bt) {
      if (bt.reserve.state >= 2 && mus.resState < 2) { MUSIC.accent('gate', { level: 1.4 }); mlog('accent', 'reserve'); }
      mus.resState = bt.reserve.state;
    }
  }
  // a drum cue over whatever plays (the music's own drums when they are there, else the old ui drum)
  function drumCue(kind, level, why) {
    if (musicLive()) { MUSIC.accent(kind, { level: level || 1 }); mlog('accent', why || kind); }
    else sfx('drum');
  }
  function musicGate() {
    if (!musicLive() || mus.state !== 'street') return;
    MUSIC.accent('gate'); mus.gates++;
    if (mus.gates === 1 && MUSIC.nextStrain()) mlog('nextStrain');
    mlog('accent', 'gate');
    var I = armyIntensity();
    if (I !== mus.level) { mus.level = I; MUSIC.setIntensity(I); mlog('intensity', I); }
  }
  function musicMuted(m) {
    if (!mus.on) return;
    mlog(m ? 'mute' : 'unmute');
    if (m) { mus.next = null; mus.armsAt = -1; stopDistant(); MUSIC.stop({ atBarEnd: false, ending: 'none', fade: 0.15 }); }
    else musicTo(musicStateOf(), true);
  }
  document.addEventListener('visibilitychange', function () {
    if (!audio) return;
    try {
      if (document.hidden) { audio.suspend(); mlog('hidden'); }
      else { audio.resume(); mlog('visible'); }
    } catch (err) { /* ignore */ }
  });

  // battle: who fired since the last frame, by side and lane (from the simulation's reload clocks)
  var SM = { cd: null, n: 0 };
  function battleFire() {
    var U = bt.units, n = U.length, i;
    if (!SM.cd || SM.n !== n) { SM.cd = new Float32Array(n); SM.n = n; for (i = 0; i < n; i++) SM.cd[i] = U[i].cd || 0; }
    var vol = [0, 0, 0, 0, 0, 0], gun = [0, 0, 0, 0, 0, 0];
    for (i = 0; i < bt.n; i++) {
      var u = U[i], c = u.cd || 0;
      if (u.alive && c > SM.cd[i] + 0.2) { var gI = u.side * 3 + Math.min(2, u.lane === 3 ? 1 : u.lane); if (u.type === 'inf') vol[gI]++; else if (u.type === 'art') gun[gI]++; }
      SM.cd[i] = c;
    }
    var far = fieldLod() === 2;
    for (var g = 0; g < 6; g++) {
      if (gun[g]) sfx('cannon', { enemy: g >= 3, pan: (g % 3 - 1) * 0.5 }, 'cannon' + g);
      if (vol[g]) sfx('volley', { n: vol[g], enemy: g >= 3, lane: g % 3, far: far }, 'volley' + g);
    }
  }
  SFX_GAP.volley = 0.15;

  // ---------- input ----------
  var drag = null;

  function toLogical(clientX, clientY) {
    var r = canvas.getBoundingClientRect();
    return { x: (clientX - r.left) * W / (r.width || 1), y: (clientY - r.top) * H / (r.height || 1) };
  }

  function clampArmyX(x) {
    var m = 26;
    return Math.max(ROAD_L + m, Math.min(ROAD_R - m, x));
  }

  function steerTo(x) {
    if (x !== targetX) steered = true;   // a steering input that moves the army
    targetX = x;
  }

  function hitAt(pt) {
    for (var i = hitboxes.length - 1; i >= 0; i--) {
      var b = hitboxes[i];
      if (pt.x >= b.x && pt.x <= b.x + b.w && pt.y >= b.y && pt.y <= b.y + b.h) return b;
    }
    return null;
  }

  // the line-up slot under pt (any y near our blocks; 3 = the reserve box), or -1
  function inReserveBox(pt) {
    return pt.y >= RES_TOP - 8 && pt.y <= RES_TOP + RES_H + 12 && Math.abs(pt.x - MID) <= RES_W / 2 + 12;
  }
  function slotAt(pt) {
    if (line && line.res && inReserveBox(pt)) return 3;
    if (pt.y < FIELD_P - 50 || pt.y > (line && line.res ? RES_TOP - 8 : H - 110)) return -1;
    for (var l = 0; l < 3; l++) if (Math.abs(pt.x - LANE_X[l]) <= LANE_W / 2 + 6) {
      // two ranks: the rear piece is picked below the line between the two blocks
      if (line && line.deep && line.slots[rearSlot(l)] && pt.y >= rearY(l) - 8) return rearSlot(l);
      return l;
    }
    return -1;
  }
  // where a dragged piece is dropped: the reserve box (reserve streets), the rear slot of a lane (two-rank streets,
  // a lane whose front is held, finger behind its front block), else the front of the nearest lane
  function dropSlot(x, y) {
    if (line && line.res && y >= RES_TOP - 14) return 3;
    var l = laneAt(x);
    if (line && line.deep && line.slots[l] && y >= rearY(l) - 10) return rearSlot(l);
    return l;
  }
  function laneAt(x) {
    var best = 0;
    for (var l = 1; l < 3; l++) if (Math.abs(x - LANE_X[l]) < Math.abs(x - LANE_X[best])) best = l;
    return best;
  }

  canvas.addEventListener('pointerdown', function (e) {
    e.preventDefault();
    try { canvas.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
    initAudio();
    try { if (audio && audio.state === 'suspended') audio.resume(); } catch (err) { /* ignore */ }
    var pt = toLogical(e.clientX, e.clientY);
    var hb = hitAt(pt);
    if (screen === 'line' && line && line.demo) { drag = null; return; }   // the helper is playing: hands off
    if (screen === 'line' && line && !line.drag && line.tr >= TRANS_T && !(hb && hb.action.kind !== 'block')) {
      var sl = slotAt(pt);
      if (sl >= 0 && line.slots[sl] && line.slots[sl].n > 0) {
        line.drag = { id: e.pointerId, slot: sl, x0: pt.x, y0: pt.y, dx: 0, dy: 0, moved: false, to: sl };
        line.idle = 0;
        line.hint = false;
        drag = null;
        return;
      }
    }
    if (screen === 'battle' && bt && !bt.over && bt.reserve.state === 1 && !hb) {
      battleSend = { id: e.pointerId, x0: pt.x, y0: pt.y };
      drag = null;
      return;
    }
    if (screen === 'ending' && endDown(pt, e.pointerId, hb)) { drag = null; return; }
    // early: the finger went down inside the tap guard of this screen/phase; such a touch never acts
    var sv = screen !== 'run' ? viewAt(pt) : null;
    drag = { id: e.pointerId, startX: pt.x, startY: pt.y, startTarget: targetX, seq: phaseSeq, early: screenTime < TAP_DELAY,
             startHit: hb ? actionKey(hb.action) : null, view: sv, viewY0: sv ? sv.y : 0, moved: false };
  });

  canvas.addEventListener('pointermove', function (e) {
    if (line && line.drag && line.drag.id === e.pointerId) {
      e.preventDefault();
      var lp = toLogical(e.clientX, e.clientY);
      line.drag.dx = lp.x - line.drag.x0;
      line.drag.dy = line.res || line.deep ? lp.y - line.drag.y0 : 0;
      // a drag is a drag once the finger has moved 10+ units (else the release is a tap)
      if (Math.abs(lp.x - line.drag.x0) + Math.abs(lp.y - line.drag.y0) > 10) line.drag.moved = true;
      if (line.drag.moved) line.drag.to = dropSlot(slotPos(line.drag.slot).x + line.drag.dx, lp.y);
      line.idle = 0;
      return;
    }
    if (screen === 'ending' && endMove(toLogical(e.clientX, e.clientY), e.pointerId)) { e.preventDefault(); return; }
    if (!drag || drag.id !== e.pointerId) return;
    e.preventDefault();
    var home = screen === 'ending' && end && end.scene === 'E';   // the road home steers like any march
    if (screen !== 'run' && !home) {
      // a sheet: past DRAG_SLOP CSS px the touch is a drag (it scrolls the view under it, and never taps)
      var mp = toLogical(e.clientX, e.clientY), mdy = mp.y - drag.startY;
      if (Math.abs(mp.x - drag.startX) > cssToLogical(DRAG_SLOP) || Math.abs(mdy) > cssToLogical(DRAG_SLOP)) drag.moved = true;
      if (drag.moved && drag.view) drag.view.y = Math.max(0, Math.min(drag.view.max, drag.viewY0 - mdy));
      return;
    }
    if (screen === 'run' || home) {
      var dx = toLogical(e.clientX, e.clientY).x - drag.startX;
      steerTo(clampArmyX(drag.startTarget + dx * 1.15));
    }
  });

  function endPointer(e) {
    if (line && line.drag && line.drag.id === e.pointerId) {
      var ld = line.drag;
      if (e.type !== 'pointercancel') {
        var sp0 = slotPos(ld.slot);
        if (!ld.moved) { line.drag = null; line.idle = 0; return; }   // a tap on a block does nothing (Split is a button)
        var to = dropSlot(sp0.x + ld.dx, ld.y0 + ld.dy);
        var A = line.slots[ld.slot], B = line.slots[to];
        if (to !== ld.slot && A && B && A.type === B.type) rejoin(ld.slot, to);
        else if (to !== ld.slot) swapSlots(ld.slot, to);
        else { line.slide[ld.slot] = ld.dx; line.slideY[ld.slot] = ld.dy; }
      }
      line.drag = null;
      line.idle = 0;
      return;
    }
    if (battleSend && battleSend.id === e.pointerId) {
      var bs = battleSend;
      battleSend = null;
      if (e.type === 'pointercancel' || screen !== 'battle' || bt.over) return;
      // the one reserve swipe: any swipe of 28+ units; the lane is where the finger ends
      var ep = toLogical(e.clientX, e.clientY), dxb = ep.x - bs.x0, dyb = ep.y - bs.y0;
      if (dxb * dxb + dyb * dyb >= 28 * 28) sendReserve(laneAt(ep.x));
      return;
    }
    if (end) end.skipDown = 0;
    if (screen === 'ending' && endUp(toLogical(e.clientX, e.clientY), e.pointerId, e.type === 'pointercancel')) return;
    if (!drag || drag.id !== e.pointerId) return;
    var d = drag;
    drag = null;
    if (e.type === 'pointercancel') return;
    // the tap must start and end on the same screen/phase, and start after that phase's tap guard
    // (a finger still down from steering, or from the previous screen, never picks anything)
    if (d.startHit === 'mute:') {
      var hm = hitAt(toLogical(e.clientX, e.clientY));
      if (hm && hm.action.kind === 'mute') setMuted(!muted);
      return;
    }
    if (d.startHit === 'endSkip:' && screen === 'ending') {   // Skip never waits for the tap guard
      var hs = hitAt(toLogical(e.clientX, e.clientY));
      if (hs && hs.action.kind === 'endSkip') skipTap();
      return;
    }
    if (d.moved) return;   // a drag (a scroll) never taps
    if (d.seq !== phaseSeq || d.early || screenTime < TAP_DELAY) return;
    var hb = hitAt(toLogical(e.clientX, e.clientY));
    var same = hb && actionKey(hb.action) === d.startHit;
    if (same && hb.action.kind === 'mute') { setMuted(!muted); return; }
    if (screen === 'battle' && run && run.quick) { if (same && bt && bt.over && battle && battle.endT >= RESULT_END) quickAction(hb.action); return; }
    if (screen === 'battle') { if (bt && bt.over && battle && battle.endT >= RESULT_END) finishBattle(); return; }
    if (screen === 'quick' || screen === 'qhist' || screen === 'qskirm') { if (same) quickAction(hb.action); else if (screen === 'qhist' && qp.sel && !hb) { qp.sel = null; newPhase(); } return; }
    if (screen === 'title') {
      if (same && hb.action.kind === 'dev') openDev();
      else if (same && hb.action.kind === 'map') openMap();
      else if (same && hb.action.kind === 'wburg') newRun('williamsburg');
      else if (same && hb.action.kind === 'qopen') openQuick('title');
      else if (!mapOpen() && !(hb && (hb.action.kind === 'dev' || hb.action.kind === 'qopen'))) newRun('williamsburg');
    }
    else if (screen === 'defeat') { if (tutorial() && !run.dev) newRun(); else openMap(); }
    else if (screen === 'map') {
      var mpt = toLogical(e.clientX, e.clientY);
      if (same) doMapAction(hb.action);
      else if (mapSel || mapInfo) { if (!hb) { mapSel = mapInfo = null; newPhase(); } }
      else if (!hb && mpt.y > 46 && mpt.y < H - 58) { var mk = markerAt(mpt); if (mk) doMapAction({ kind: 'place', id: mk }); }
    }
    else if (screen === 'upgrade') { if (upick && upick.picked >= 0) { if (upick.t > 0.6) openMap(); } else if (same && hb.action.kind === 'upgrade') pickUpgrade(hb.action.index); }
    else if (screen === 'dev') { if (same) devAction(hb.action); }
    else if (screen === 'line') {
      if (!same || line.demo) return;
      if (hb.action.kind === 'fight') startFight();
      else if (hb.action.kind === 'split') splitAt(hb.action.index);
      else if (hb.action.kind === 'join') joinAt(hb.action.index);
      else if (hb.action.kind === 'helper') startHelper();
      else if (/^q/.test(hb.action.kind)) quickAction(hb.action);
    }
    else if (screen === 'victory') {
      if (same && hb.action.kind === 'crier') doAction(hb.action);
      else if (same && hb.action.kind === 'again') newRun();   // only the Play again button restarts
      else if (same && hb.action.kind === 'pick') openUpgradePick(curCamp);
      else if (same && hb.action.kind === 'ending') openEnding();
      else if (same && hb.action.kind === 'map') openMap();
    } else if (screen === 'ending') {
      if (hb ? same : !d.startHit) endTap(hb ? hb.action : null);
    } else if (screen === 'draft') {
      if (same) doAction(hb.action);
    } else if (screen === 'crier') {
      if (crier && (crier.answered >= 0 || !crier.quiz)) closeCrier();   // result shown: tap anywhere
      else if (same) doAction(hb.action);
    }
  }
  canvas.addEventListener('pointerup', endPointer);
  canvas.addEventListener('pointercancel', endPointer);
  canvas.addEventListener('wheel', function (e) {
    var r = canvas.getBoundingClientRect(), v = viewAt(toLogical(e.clientX || r.left + r.width / 2, e.clientY || r.top + r.height / 2));
    if (!v) return;
    e.preventDefault();
    v.y = Math.max(0, Math.min(v.max, v.y + e.deltaY * W / cssW));
  }, { passive: false });
  canvas.addEventListener('contextmenu', function (e) { e.preventDefault(); });

  function actionKey(a) { return a ? a.kind + ':' + (a.index === undefined ? '' : a.index) : ''; }

  function sendReserve(lane) {
    if (!bt || bt.over || !battle || !battle.res) return false;
    if (!LOGIC.commitReserve(bt, lane, false)) return false;
    battle.sentT = battle.t;
    if (!musicLive()) sfx('drum');   // with music on, musicFrame() sounds the reserve going in (also an automatic one)
    return true;
  }

  function doAction(a) {
    if (!a) return;
    if (draft && draft.picked >= 0 && screen === 'draft') return;   // the pick is being added: no more taps
    if (a.kind === 'scout') { if (draft && draft.scout === 0) { draft.scout = 1; if (!scoutCost().n) sendScouts(); else newPhase(); } }
    else if (a.kind === 'scoutYes') sendScouts();
    else if (a.kind === 'scoutNo') { if (draft && draft.scout === 1) { draft.scout = 0; newPhase(); } }
    else if (a.kind === 'draft') pickDraft(a.index);
    else if (a.kind === 'crier') openCrierSheet(screen === 'victory' ? run.victoryCrier : run.stageCrier);
    else if (a.kind === 'answer') answerQuiz(a.index);
    else if (a.kind === 'skip') closeCrier();
  }

  // keyboard fallback for desktop testing
  window.addEventListener('keydown', function (e) {
    if (screen === 'error') return;
    if (screen === 'run') {
      if (e.key === 'ArrowLeft' || e.key === 'a') steerTo(clampArmyX(MID - 80));
      if (e.key === 'ArrowRight' || e.key === 'd') steerTo(clampArmyX(MID + 80));
      return;
    }
    if (e.key === 'm') { setMuted(!muted); return; }
    if (screen === 'line') {
      if (line.demo) return;
      if (e.key === 'Enter' || e.key === ' ') startFight();
      else if (e.key === 'q') swapSlots(0, 1);
      else if (e.key === 'w') swapSlots(1, 2);
      else if (e.key >= '1' && e.key <= '7') { var ks = +e.key - 1; if (line.slots[ks] && line.slots[ks].half) joinAt(ks); else splitAt(ks); }
      else if (e.key === 'h') startHelper();
      return;
    }
    if (screen === 'battle') {
      if (e.key === '1' || e.key === '2' || e.key === '3') sendReserve(+e.key - 1);
      else if ((e.key === 'Enter' || e.key === ' ') && bt.over && battle && battle.endT >= RESULT_END) { if (run.quick) quickAction({ kind: 'qagain' }); else finishBattle(); }
      return;
    }
    if (screen === 'ending' && end) {
      if (e.key === 'Escape' && end.scene !== 'B') skipTap();
      else if (e.key === ' ' || e.key === 'Enter') { if (end.scene === 'C' && end.C.phase === 'salute') { end.hold = true; end.holdId = 'key'; } else if (end.scene === 'C' && end.C.phase === 'form') fallIn(); else if (!e.repeat) endTap(null); }
      else if (end.scene === 'E' && e.key === 'ArrowLeft') targetX = clampArmyX(MID - 80);
      else if (end.scene === 'E' && e.key === 'ArrowRight') targetX = clampArmyX(MID + 80);
      return;
    }
    if (screenTime < TAP_DELAY) return;
    var n = e.key >= '1' && e.key <= '9' ? +e.key - 1 : -1;
    if (screen === 'draft') {
      if (n >= 0) pickDraft(n);
      else if (e.key === 't') openCrierSheet(run.stageCrier);
      else if (e.key === 'x' && draft.fog) doAction({ kind: draft.scout === 0 ? 'scout' : 'scoutYes' });
    } else if (screen === 'crier') {
      if (crier.answered >= 0 || !crier.quiz) { if (e.key === ' ' || e.key === 'Enter') closeCrier(); }
      else if (n >= 0 && n < crier.quiz.options.length) answerQuiz(n);
      else if (e.key === 's' || e.key === 'Escape') closeCrier();
    } else if (screen === 'victory' && e.key === 't') {
      openCrierSheet(run.victoryCrier);
    } else if (e.key === ' ' || e.key === 'Enter') {
      if (screen === 'title' || ((screen === 'defeat' || screen === 'victory') && tutorial() && !run.dev)) newRun();
    }
  });

  window.addEventListener('keyup', function (e) { if (end && end.holdId === 'key') end.hold = false; });

  // ---------- drawing helpers ----------
  // Type: IM Fell English (and its SC face) with Georgia as the fallback. The old `bold` flag is kept in every
  // call; true/false both give the roman face, 'sc' the small caps, 'it' the italic.
  var FELL = "'IM Fell English', Georgia, 'Times New Roman', serif";
  var FELL_SC = "'IM Fell English SC', Georgia, 'Times New Roman', serif";
  // IM Fell (and Georgia) set old-style figures, where 0 is a small o: bare counts use a lining serif instead
  var NUMS = "'Times New Roman', Times, 'Liberation Serif', 'Noto Serif', serif";
  function font(size, style) {
    var px = Math.round(size) + 'px ';
    if (style === 'sc') return px + FELL_SC;
    if (style === 'it') return 'italic ' + px + FELL;
    if (style === 'num') return px + NUMS;
    return px + FELL;
  }

  function fitText(text, x, y, maxW, size, bold, minSize) {
    var s = size;
    ctx.font = font(s, bold);
    while (s > (minSize || 10) && ctx.measureText(text).width > maxW) {
      s -= 1;
      ctx.font = font(s, bold);
    }
    ctx.fillText(text, x, y);
  }
  // Splits text into lines no wider than maxW in the given font (long words are broken).
  function wrapText(text, maxW, size, bold) {
    ctx.font = font(size, bold);
    var words = String(text).split(/\s+/).filter(function (w) { return w.length; });
    var lines = [], cur = '';
    for (var i = 0; i < words.length; i++) {
      var w = words[i];
      var tryLine = cur ? cur + ' ' + w : w;
      if (ctx.measureText(tryLine).width <= maxW) { cur = tryLine; continue; }
      if (cur) lines.push(cur);
      // a single word wider than the line: break it
      while (ctx.measureText(w).width > maxW && w.length > 1) {
        var k = w.length - 1;
        while (k > 1 && ctx.measureText(w.slice(0, k) + '-').width > maxW) k--;
        lines.push(w.slice(0, k) + '-');
        w = w.slice(k);
      }
      cur = w;
    }
    if (cur) lines.push(cur);
    if (!lines.length) lines.push('');
    return lines;
  }

  function drawLines(lines, x, y, size, bold, lineH) {
    ctx.font = font(size, bold);
    for (var i = 0; i < lines.length; i++) ctx.fillText(lines[i], x, y + i * lineH);
  }

  // printed matter has square corners: every box is a rect (soft = the ghost hand's rounded finger)
  function roundRect(x, y, w, h, r, soft) {
    if (!soft) r = Math.min(r, 1.5);
    r = Math.max(0, Math.min(r, w / 2, h / 2));
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.arcTo(x + w, y, x + w, y + r, r);
    ctx.lineTo(x + w, y + h - r);
    ctx.arcTo(x + w, y + h, x + w - r, y + h, r);
    ctx.lineTo(x + r, y + h);
    ctx.arcTo(x, y + h, x, y + h - r, r);
    ctx.lineTo(x, y + r);
    ctx.arcTo(x, y, x + r, y, r);
    ctx.closePath();
  }

  // paper text halo: a thin paper stroke behind the letters (used only over plain paper/ground)
  function outlinedText(text, x, y, fill) {
    ctx.lineJoin = 'round';
    ctx.miterLimit = 2;
    ctx.lineWidth = 5;
    ctx.strokeStyle = COLORS.bg;
    ctx.strokeText(text, x, y);
    ctx.fillStyle = fill;
    ctx.fillText(text, x, y);
  }

  // a printed panel: paper, ink rule, and (double) an inner hairline
  function paperBox(x, y, w, h, opts) {
    opts = opts || {};
    ctx.fillStyle = opts.fill || COLORS.paper;
    ctx.fillRect(x, y, w, h);
    ctx.lineWidth = opts.lw || 1.5;
    ctx.strokeStyle = opts.stroke || COLORS.ink;
    if (opts.dash) ctx.setLineDash(opts.dash);
    ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
    ctx.setLineDash([]);
    if (opts.double) {
      ctx.lineWidth = 0.8;
      ctx.strokeRect(x + 4, y + 4, w - 8, h - 8);
    }
  }
  // the broadside double rule (thick over thin) across [x0, x1] at y
  function doubleRule(x0, x1, y) {
    ctx.fillStyle = COLORS.ink;
    ctx.fillRect(x0, y, x1 - x0, 1.5);
    ctx.fillRect(x0, y + 4, x1 - x0, 1);
  }

  // a stamped button: type-coloured (or ink) block, ink edge, paper inner rule, small-caps paper lettering
  function button(x, y, w, h, text, size, action, opts) {
    opts = opts || {};
    var ready = screenTime >= TAP_DELAY;
    var fill = ready ? (opts.fill || COLORS.ink) : COLORS.disabled;
    ctx.fillStyle = fill;
    ctx.fillRect(x, y, w, h);
    ctx.lineWidth = 2;
    ctx.strokeStyle = COLORS.ink;
    ctx.strokeRect(x + 1, y + 1, w - 2, h - 2);
    ctx.lineWidth = 1;
    ctx.strokeStyle = 'rgba(241,230,207,0.85)';
    ctx.strokeRect(x + 5.5, y + 5.5, w - 11, h - 11);
    ctx.fillStyle = COLORS.bg;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    fitText(text, x + w / 2, y + h / 2 + 1, w - 20, size + 2, 'sc', 12);
    if (action) hitboxes.push({ x: x, y: y, w: w, h: h, action: action });
  }
  function drawCheck(x, y, s, color, lw) {
    ctx.strokeStyle = color;
    ctx.lineWidth = lw || 4;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(x - s * 0.45, y);
    ctx.lineTo(x - s * 0.1, y + s * 0.35);
    ctx.lineTo(x + s * 0.5, y - s * 0.4);
    ctx.stroke();
  }
  function drawCross(x, y, s, color) {
    ctx.strokeStyle = color;
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x - s * 0.38, y - s * 0.38); ctx.lineTo(x + s * 0.38, y + s * 0.38);
    ctx.moveTo(x + s * 0.38, y - s * 0.38); ctx.lineTo(x - s * 0.38, y + s * 0.38);
    ctx.stroke();
  }

  function poly(cx, cy, u, pts) {
    ctx.beginPath();
    for (var i = 0; i < pts.length; i += 2) {
      var px = cx + pts[i] * u, py = cy + pts[i + 1] * u;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath();
  }

  // ---------- troop icons (FP_ART.icon: solid engraved shapes), centred on cx, cy, in a box of `size` ----------
  function drawTypeIcon(typeId, cx, cy, size, fg, bg) {
    if (ART && TYPE_STYLE[typeId]) {
      ART.icon(ctx, cx, cy, size, { type: typeId, color: fg, bg: bg || COLORS.bg });
      return;
    }
    // unknown type: its first letter in a circle
    var u = size / 2;
    ctx.save();
    ctx.fillStyle = fg; ctx.strokeStyle = fg;
    ctx.lineWidth = Math.max(2, u * 0.16);
    ctx.beginPath();
    ctx.arc(cx, cy, u * 0.9, 0, Math.PI * 2);
    ctx.stroke();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = font(u * 1.1);
    ctx.fillText(typeName(typeId).charAt(0).toUpperCase() || '?', cx, cy + 1);
    ctx.restore();
  }

  // Badge: the type icon in its colour on the paper (ring: inside a printed seal ring). (cx, cy) is the centre.
  function drawBadge(typeId, cx, cy, s, ring) {
    var st = styleOf(typeId);
    if (ART && TYPE_STYLE[typeId]) { ART.icon(ctx, cx, cy, s, { type: typeId, color: st.onLight, bg: COLORS.bg, ring: !!ring }); return; }
    drawTypeIcon(typeId, cx, cy, s * 0.8, st.onLight, COLORS.bg);
  }

  // Army mark: circle (infantry), triangle (cavalry), square (cannons).
  function drawMark(typeId, x, y, r) {
    var st = styleOf(typeId);
    ctx.beginPath();
    if (st.mark === 'triangle') {
      var t = r * 1.3;
      ctx.moveTo(x, y - t);
      ctx.lineTo(x + t * 0.95, y + t * 0.7);
      ctx.lineTo(x - t * 0.95, y + t * 0.7);
      ctx.closePath();
    } else if (st.mark === 'square') {
      var q = r * 0.92;
      ctx.rect(x - q, y - q, q * 2, q * 2);
    } else {
      ctx.arc(x, y, r, 0, Math.PI * 2);
    }
    ctx.fillStyle = st.fill;
    ctx.fill();
    if (st.edge) {
      ctx.lineWidth = 1.2;
      ctx.strokeStyle = st.edge;
      ctx.stroke();
    }
  }

  // Inline chip: a printed box [icon] text in the type colour. Returns its width.
  function chipWidth(typeId, text, size) {
    ctx.font = font(size);
    return size * 1.25 + 4 + ctx.measureText(text).width + 12;
  }
  function drawChip(typeId, text, x, cy, size, edge) {
    var st = styleOf(typeId);
    var w = chipWidth(typeId, text, size), h = Math.round(size * 1.55);
    paperBox(x, cy - h / 2, w, h, { stroke: st.onLight, lw: 1 });
    drawTypeIcon(typeId, x + 5 + size * 0.62, cy, size * 1.15, st.onLight, COLORS.paper);
    ctx.fillStyle = st.onLight;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.font = font(size);
    ctx.fillText(text, x + size * 1.25 + 9, cy + 1);
    return w;
  }

  // A line of text pieces and type chips, centred (align 'center') or from x (align 'left'),
  // shrunk until it fits maxW. segs: [{ text, color } | { chip: typeId, text }]
  function richLine(segs, x, cy, maxW, size, align, edge) {
    var s = size, w, i;
    function measure() {
      var tot = 0;
      for (i = 0; i < segs.length; i++) {
        if (segs[i].chip !== undefined) tot += chipWidth(segs[i].chip, segs[i].text, s);
        else { ctx.font = font(s); tot += ctx.measureText(segs[i].text).width; }
        if (i < segs.length - 1) tot += 5;
      }
      return tot;
    }
    w = measure();
    while (s > 10 && w > maxW) { s -= 1; w = measure(); }
    var px = align === 'center' ? x - w / 2 : x;
    for (i = 0; i < segs.length; i++) {
      var g = segs[i];
      if (g.chip !== undefined) px += drawChip(g.chip, g.text, px, cy, s, edge);
      else {
        ctx.font = font(s);
        ctx.fillStyle = g.color;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText(g.text, px, cy + 1);
        px += ctx.measureText(g.text).width;
      }
      px += 5;
    }
    return s;
  }

  // Army by type as [icon] count pieces in the type colours, centred on cx. color = number colour (null: type colour).
  function armyRow(army, cx, cy, size, color) {
    var pieces = [], tot = 0, i, gap = 16;
    ctx.font = font(size + 2, 'num');
    for (i = 0; i < typeIds.length; i++) {
      var t = String(army[typeIds[i]] || 0);
      var pw = size * 1.35 + 5 + ctx.measureText(t).width;
      pieces.push({ id: typeIds[i], t: t, w: pw });
      tot += pw + (i ? gap : 0);
    }
    var x = cx - tot / 2;
    for (i = 0; i < pieces.length; i++) {
      var b = size * 1.35;
      drawBadge(pieces[i].id, x + b / 2, cy, b);
      ctx.fillStyle = styleOf(pieces[i].id).onLight;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.font = font(size + 2, 'num');
      ctx.fillText(pieces[i].t, x + b + 5, cy + 1);
      x += pieces[i].w + gap;
    }
  }

  // The rule as a picture: three seal-ringed icons in a triangle, an ink arrow from each type to the one it beats.
  function drawTriangle(cx, cy, r, badge, labels) {
    var order = typeIds.slice(0, 3);
    var pos = {};
    for (var i = 0; i < order.length; i++) {
      var a = -Math.PI / 2 + i * 2 * Math.PI / 3;
      pos[order[i]] = { x: cx + Math.cos(a) * r, y: cy + Math.sin(a) * r * 0.86 };
    }
    ctx.strokeStyle = COLORS.ink;
    ctx.fillStyle = COLORS.ink;
    for (i = 0; i < order.length; i++) {
      var from = pos[order[i]], tgt = typeById[order[i]] && pos[typeById[order[i]].beats];
      if (!tgt) continue;
      var dx = tgt.x - from.x, dy = tgt.y - from.y, d = Math.sqrt(dx * dx + dy * dy) || 1;
      var ux = dx / d, uy = dy / d, off = badge * 0.62 + 4;
      var x0 = from.x + ux * off, y0 = from.y + uy * off, x1 = tgt.x - ux * off, y1 = tgt.y - uy * off;
      ctx.lineWidth = 2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(x0, y0); ctx.lineTo(x1 - ux * 6, y1 - uy * 6);
      ctx.stroke();
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.moveTo(x0 - uy * 3.5, y0 + ux * 3.5); ctx.lineTo(x1 - ux * 10 - uy * 3.5, y1 - uy * 10 + ux * 3.5);
      ctx.stroke();
      var ah = 11;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x1 - ux * ah - uy * ah * 0.55, y1 - uy * ah + ux * ah * 0.55);
      ctx.lineTo(x1 - ux * ah * 0.7, y1 - uy * ah * 0.7);
      ctx.lineTo(x1 - ux * ah + uy * ah * 0.55, y1 - uy * ah - ux * ah * 0.55);
      ctx.closePath();
      ctx.fill();
      if (labels) {
        var mx = (x0 + x1) / 2, my = (y0 + y1) / 2;
        var nx = mx - cx, ny = my - cy, nd = Math.sqrt(nx * nx + ny * ny) || 1;
        ctx.fillStyle = COLORS.muted;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.font = font(16, 'it');
        ctx.fillText('beats', mx + nx / nd * 17, my + ny / nd * 17);
        ctx.fillStyle = COLORS.ink;
      }
    }
    for (i = 0; i < order.length; i++) {
      var p = pos[order[i]];
      drawBadge(order[i], p.x, p.y, badge, true);
      if (labels) {
        ctx.fillStyle = styleOf(order[i]).onLight;
        ctx.textAlign = 'center';
        ctx.font = font(17, 'sc');
        if (i === 0) { ctx.textBaseline = 'bottom'; ctx.fillText(typeName(order[i]), p.x, p.y - badge / 2 - 3); }
        else { ctx.textBaseline = 'top'; ctx.fillText(typeName(order[i]), p.x, p.y + badge / 2 + 4); }
      }
    }
  }

  // ---------- the march: a perspective street, for DRAWING ONLY ----------
  // The simulation stays in the flat world: x across the road (ROAD_L..ROAD_R), y down the screen, the army
  // on the line y = armyY(). Here each world point is projected: its distance ahead of the army becomes a
  // camera depth (FP_ART.streetCam), linear near the army and squeezed far away so the whole street fits in
  // front of the hall; its x becomes a fraction of the road half-width. Nothing here feeds back into play.
  var DEPTH_K = 215;            // world units per depth unit near the army
  var DEPTH_MAX = 3.9;          // the far end of the street (just in front of the hall), beyond the army
  var GATE_XW = 0.52;           // a gate board hangs over the middle of its half of the road
  var GATE_HANG = 1.25;         // board centre height, in road half-widths
  var STREET = { cam: null, camKey: '', layer: null, layerKey: '', dA: 0.35, scroll: 0, t: 0 };
  function streetCam() {
    var key = H.toFixed(2);
    if (STREET.cam && STREET.camKey === key) return STREET.cam;
    var hy = HUD_H + 58 + Math.max(0, H - 640) * 0.3;
    var cam = ART.streetCam(W, H, { hy: hy, vx: MID, y0: H, half: 158, D: 1, dz: 2.2 });
    var yA = armyY() + 24, s = (yA - hy) / (H - hy);
    STREET.dA = 1 / s - 1;
    STREET.cam = cam; STREET.camKey = key; STREET.layer = null;
    return cam;
  }
  function depthOf(dw) {
    if (dw >= 0) return STREET.dA + DEPTH_MAX * (1 - Math.exp(-dw / (DEPTH_K * DEPTH_MAX)));
    return STREET.dA + dw / DEPTH_K;
  }
  function xwOf(x) { return (x - MID) / ((ROAD_R - ROAD_L) / 2); }
  // seeded street plan: houses of true proportion on each side, yards with fences and trees between
  function srand(seed) { var s = (seed | 0) || 1; return function () { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; }
  function streetPlan(seed, endZ) {
    var r = srand(seed * 7919 + 13), items = [], kinds = ['brick', 'tavern', 'clap', 'shop'];
    for (var sd = -1; sd <= 1; sd += 2) {
      var z = -0.7 + r() * 0.4, last = '';
      while (z < endZ + 1.2) {
        var k = kinds[Math.floor(r() * kinds.length)];
        if (k === last) k = kinds[(kinds.indexOf(k) + 1) % kinds.length];
        last = k;
        var h = 1.4 + r() * 0.35, o = { kind: k, side: sd, x0: 1.72 + r() * 0.28, z0: z, h: h, simple: z < 2.4, noDormers: z < 5 };
        items.push({ t: 'house', o: o, z: z });
        z += h * ART.building.aspect(k);
        var gap = 0.3 + r() * 0.8;
        if (gap > 0.6) items.push({ t: 'fence', sd: sd, x: 1.7, zA: z + 0.05, zB: z + gap - 0.05, z: z });
        if (gap > 0.5 && r() < 0.8) items.push({ t: 'tree', X: sd * 1.48, z: z + gap * 0.5, r: 0.34 + r() * 0.1 });
        z += gap;
      }
    }
    return items;
  }
  // the static town (shadows, houses, trees, fences, the hall) rendered once per street into an offscreen canvas
  function streetLayer() {
    var cam = streetCam(), key = STREET.camKey + '@' + dpr + ':' + (run ? run.stageIndex : 0) + ':' + themeId();
    if (STREET.layer && STREET.layerKey === key) return STREET.layer;
    var c = document.createElement('canvas');
    c.width = Math.round(W * dpr * cssW / W); c.height = Math.round(H * dpr * cssH / H);
    var g = c.getContext('2d');
    g.setTransform(c.width / W, 0, 0, c.height / H, 0, 0);
    var endD = STREET.dA + DEPTH_MAX, endZ = endD * cam.dz;
    var thm = themeOpt();
    if (thm && typeof ART.town === 'function') {
      // a campaign's own town (Boston's brick rows, Trenton in the snow, Saratoga's woods): one call per street
      ART.town(g, cam, { theme: thm, seed: (run ? run.stageIndex : 0) + 1, endZ: endZ, stage: run ? run.stageIndex : 0 });
      STREET.layer = c; STREET.layerKey = key;
      return c;
    }
    var items = streetPlan((run ? run.stageIndex : 0) + 1, endZ);
    ART.hall(g, cam, { z0: endZ + 1.5, h: 1.55 });
    var i;
    for (i = 0; i < items.length; i++) if (items[i].t === 'house' && items[i].z < endZ + 1) ART.houseShadow(g, cam, items[i].o);
    items.sort(function (a, b) { return b.z - a.z; });
    for (i = 0; i < items.length; i++) {
      var it = items[i];
      if (it.z > endZ + 1) continue;
      if (it.t === 'house') ART.house(g, cam, it.o);
      else if (it.t === 'fence') ART.fence(g, cam, it.sd, it.x, it.zA, it.zB);
      else ART.tree(g, cam, it.X, it.z, it.r);
    }
    STREET.layer = c; STREET.layerKey = key;
    return c;
  }
  // the ground (road, verges, ruts, clods that scroll with the march) and the town over it
  function drawStreetScene(scroll) {
    var cam = streetCam();
    ART.paper(ctx, 0, 0, W, th({ h: H, dpr: dpr * cssW / W, seed: 4, vignette: false }));
    ART.street(ctx, 0, 0, W, th({ h: H, cam: cam, scroll: scroll, far: 30, fence: false }));
    ctx.drawImage(streetLayer(), 0, 0, W, H);
    tintScreen(0, H);
  }

  function starPath(cx, cy, r) {
    ctx.beginPath();
    for (var i = 0; i < 10; i++) {
      var a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.45 : r;
      if (i) ctx.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); else ctx.moveTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr);
    }
    ctx.closePath();
  }
  function drawStarBadge(cx, cy, r) { ART.star(ctx, cx, cy, r * 2); }


  // ---------- the new gate kinds on boards, chips and cards (FP_ART.gateTypeIcon when the art kit has it) ----------
  var ART_KIND = { trade: 'trade', risk: 'risk', mult: 'multiplier' };
  function gateWords(card) { return LOGIC.gateWords(card, { inf: 'Infantry', cav: 'Cavalry', art: 'Cannons' }); }
  // does the art kit draw this gate kind's icon? (it draws nothing for a kind it lacks): tried once on a scrap canvas
  var artKindHas = {};
  function artHasKind(kind) {
    if (artKindHas[kind] !== undefined) return artKindHas[kind];
    var ok = false;
    try {
      if (ART && typeof ART.gateTypeIcon === 'function') {
        var c = document.createElement('canvas'); c.width = c.height = 24;
        var g = c.getContext('2d'); ART.gateTypeIcon(g, kind, 12, 12, 22, { color: '#000', bg: '#fff' });
        var d = g.getImageData(0, 0, 24, 24).data;
        for (var i = 3; i < d.length; i += 4) if (d[i] > 0) { ok = true; break; }
      }
    } catch (err) { ok = false; }
    artKindHas[kind] = ok;
    return ok;
  }
  function kindIcon(kind, cx, cy, size, color, bg) {
    if (ART && typeof ART.gateTypeIcon === 'function' && artHasKind(ART_KIND[kind] || kind)) {
      try { ART.gateTypeIcon(ctx, ART_KIND[kind] || kind, cx, cy, size, { color: color, bg: bg || COLORS.paper }); return; } catch (err) { /* fall back */ }
    }
    var u = size / 2;
    ctx.save();
    ctx.strokeStyle = color; ctx.fillStyle = color; ctx.lineWidth = Math.max(1.2, size * 0.09); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    if (kind === 'trade') {
      // two arrows, one each way
      ctx.beginPath();
      ctx.moveTo(cx - u * 0.8, cy - u * 0.3); ctx.lineTo(cx + u * 0.7, cy - u * 0.3);
      ctx.moveTo(cx + u * 0.35, cy - u * 0.65); ctx.lineTo(cx + u * 0.75, cy - u * 0.3); ctx.lineTo(cx + u * 0.35, cy + u * 0.05);
      ctx.moveTo(cx + u * 0.8, cy + u * 0.35); ctx.lineTo(cx - u * 0.7, cy + u * 0.35);
      ctx.moveTo(cx - u * 0.35, cy + u * 0.0); ctx.lineTo(cx - u * 0.75, cy + u * 0.35); ctx.lineTo(cx - u * 0.35, cy + u * 0.7);
      ctx.stroke();
    } else if (kind === 'risk') {
      // a die: a square with three pips
      ctx.fillStyle = bg || COLORS.paper;
      ctx.fillRect(cx - u * 0.72, cy - u * 0.72, u * 1.44, u * 1.44);
      ctx.strokeRect(cx - u * 0.72, cy - u * 0.72, u * 1.44, u * 1.44);
      ctx.fillStyle = color;
      [[-0.38, -0.38], [0, 0], [0.38, 0.38]].forEach(function (q) { ctx.beginPath(); ctx.arc(cx + q[0] * u, cy + q[1] * u, u * 0.15, 0, Math.PI * 2); ctx.fill(); });
    } else if (kind === 'rally') {
      // three bars, the lowest one marked with an up arrow: "to your fewest"
      ctx.fillRect(cx - u * 0.75, cy - u * 0.1, u * 0.35, u * 0.75);
      ctx.fillRect(cx - u * 0.2, cy - u * 0.45, u * 0.35, u * 1.1);
      ctx.strokeRect(cx + u * 0.38, cy + u * 0.35, u * 0.35, u * 0.3);
      ctx.beginPath(); ctx.moveTo(cx + u * 0.55, cy + u * 0.2); ctx.lineTo(cx + u * 0.55, cy - u * 0.7);
      ctx.moveTo(cx + u * 0.3, cy - u * 0.45); ctx.lineTo(cx + u * 0.55, cy - u * 0.75); ctx.lineTo(cx + u * 0.8, cy - u * 0.45); ctx.stroke();
    } else if (kind === 'muster') {
      // a drum with tally strokes: grows with every gate
      ctx.strokeRect(cx - u * 0.55, cy - u * 0.25, u * 1.1, u * 0.75);
      ctx.beginPath(); ctx.moveTo(cx - u * 0.55, cy - u * 0.25); ctx.lineTo(cx, cy + u * 0.5); ctx.lineTo(cx + u * 0.55, cy - u * 0.25); ctx.stroke();
      ctx.beginPath(); for (var tq = 0; tq < 3; tq++) { ctx.moveTo(cx - u * 0.45 + tq * u * 0.3, cy - u * 0.85); ctx.lineTo(cx - u * 0.45 + tq * u * 0.3, cy - u * 0.45); } ctx.stroke();
    } else if (kind === 'militia') {
      // a round hat with a band, and a "1"
      ctx.beginPath(); ctx.ellipse(cx, cy + u * 0.25, u * 0.85, u * 0.22, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(cx - u * 0.45, cy + u * 0.2); ctx.lineTo(cx - u * 0.4, cy - u * 0.5); ctx.lineTo(cx + u * 0.4, cy - u * 0.5); ctx.lineTo(cx + u * 0.45, cy + u * 0.2); ctx.stroke();
      ctx.fillStyle = COLORS.good; ctx.fillRect(cx - u * 0.43, cy - u * 0.05, u * 0.86, u * 0.2);
    } else {
      ctx.beginPath(); ctx.arc(cx, cy, u * 0.8, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(cx - u * 0.35, cy - u * 0.35); ctx.lineTo(cx + u * 0.35, cy + u * 0.35);
      ctx.moveTo(cx + u * 0.35, cy - u * 0.35); ctx.lineTo(cx - u * 0.35, cy + u * 0.35); ctx.stroke();
    }
    ctx.restore();
  }
  // a gate board for a new kind, drawn over the art kit's board at (x, y), w wide. Everything that decides the pick is
  // on the board itself, big enough to read at marching distance (owner's playtest: the old plates were unreadable):
  // a top line of [number icon] groups ("-4 [Infantry] +5 [Cannons]") and, for most kinds, a short second line
  // ("or -3", "up to +6", "to fewest", "one battle"). The kind's mark sits in a seal on the corner; (rider) a small
  // plate under the board keeps the extra detail.
  function kindFace(card) {
    var u = cardUnit(card), k = card.kind, col = styleOf(u).onLight;
    if (k === 'trade') return { top: [{ txt: '−' + card.pay, t: card.from, col: styleOf(card.from).onLight }, { txt: '+' + card.value, t: u, col: col }] };
    if (k === 'risk') return { top: [{ txt: '+' + card.value, t: u, col: col }], bot: 'or −' + card.lose, botCol: COLORS.bad };
    if (k === 'mult') return { top: [{ txt: 'x' + (card.factor || 2), t: u, col: col }], bot: 'up to +' + card.cap, botCol: COLORS.ink };
    if (k === 'rally') return { top: [{ txt: '+' + card.value, t: u, col: col }], bot: 'to fewest', botCol: COLORS.ink };
    if (k === 'muster') return { top: [{ txt: '+' + liveValue(card), t: u, col: col }], bot: '+' + (card.per || 2) + ' a gate', botCol: COLORS.ink };
    if (k === 'militia') return { top: [{ txt: '+' + card.value, t: u, col: col, mil: true }], bot: 'one battle', botCol: COLORS.good };
    return { top: [{ txt: '+' + cardValue(card), t: u, col: col }] };
  }
  function drawKindBoard(card, x, y, w, rider) {
    var h = w * 0.6, F = kindFace(card), Wd = gateWords(card), col = F.top[F.top.length - 1].col;
    ctx.save();
    ctx.fillStyle = COLORS.paper; ctx.fillRect(x - w / 2, y - h / 2, w, h);
    ctx.strokeStyle = COLORS.ink; ctx.lineWidth = Math.max(1.4, w * 0.032); ctx.strokeRect(x - w / 2, y - h / 2, w, h);
    var ins = w * 0.06;
    ctx.lineWidth = Math.max(0.7, w * 0.01); ctx.strokeStyle = col;
    ctx.strokeRect(x - w / 2 + ins, y - h / 2 + ins, w - ins * 2, h - ins * 2);
    // the top line: groups of [number icon], scaled to fit the board
    var iw = w * 0.86, th = h * (F.bot ? 0.56 : 0.78), fs = th * 0.92, isz = th * 0.95, gap = th * 0.22, gi, tot;
    function measure() { tot = 0; ctx.font = font(fs, 'num'); for (gi = 0; gi < F.top.length; gi++) tot += ctx.measureText(F.top[gi].txt).width + isz * 0.9 + (gi ? gap : 0); }
    measure();
    while (tot > iw && fs > 6) { fs *= 0.93; isz *= 0.93; gap *= 0.93; measure(); }
    var ty = y - h / 2 + h * 0.07 + th / 2 + (F.bot ? 0 : h * 0.02), gx = x - tot / 2;
    ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
    for (gi = 0; gi < F.top.length; gi++) {
      var G = F.top[gi], tw = ctx.measureText(G.txt).width;
      if (gi) gx += gap;
      ctx.fillStyle = G.col; ctx.fillText(G.txt, gx, ty + fs * 0.06); gx += tw;
      drawTypeIcon(G.t, gx + isz * 0.45, ty, isz, G.col, COLORS.paper);
      if (G.mil) militiaDot(gx + isz * 0.62, ty - isz * 0.3, Math.max(2, isz * 0.12));
      gx += isz * 0.9;
      ctx.font = font(fs, 'num');
    }
    if (F.bot) {
      var bf = h * 0.3;
      ctx.font = font(bf, 'num');
      while (ctx.measureText(F.bot).width > iw && bf > 6) { bf -= 0.5; ctx.font = font(bf, 'num'); }
      ctx.fillStyle = F.botCol; ctx.textAlign = 'center';
      ctx.fillText(F.bot, x, y + h / 2 - h * 0.09 - bf * 0.45);
    }
    // the kind's mark, in a seal on the top-left corner (French allies: a mark on a plain board, see drawSign)
    var ks = Math.max(9, h * 0.42);
    ctx.fillStyle = COLORS.paper; ctx.beginPath(); ctx.arc(x - w / 2 + ks * 0.15, y - h / 2 + ks * 0.15, ks * 0.62, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = COLORS.ink; ctx.lineWidth = Math.max(1, w * 0.015); ctx.stroke();
    kindIcon(card.kind, x - w / 2 + ks * 0.15, y - h / 2 + ks * 0.15, ks * 0.85, COLORS.ink, COLORS.paper);
    var extra = card.kind === 'risk' ? card.odds[0] + ' in ' + card.odds[1] + ' pays' : null;
    if (rider && extra) {
      // the rider plate (extra only): hung on two short chains under the board
      var rf = Math.max(7, h * 0.26), rh = rf * 1.45;
      ctx.font = font(rf, 'num');
      var rw = Math.min(w * 1.25, ctx.measureText(extra).width + rf * 1.2), ry = y + h / 2 + rh * 0.35;
      ctx.strokeStyle = COLORS.ink; ctx.lineWidth = Math.max(0.8, w * 0.012);
      ctx.beginPath(); ctx.moveTo(x - rw * 0.3, y + h / 2); ctx.lineTo(x - rw * 0.3, ry); ctx.moveTo(x + rw * 0.3, y + h / 2); ctx.lineTo(x + rw * 0.3, ry); ctx.stroke();
      ctx.fillStyle = COLORS.paper; ctx.fillRect(x - rw / 2, ry, rw, rh);
      ctx.lineWidth = Math.max(1, w * 0.02); ctx.strokeRect(x - rw / 2, ry, rw, rh);
      ctx.fillStyle = COLORS.ink; ctx.textAlign = 'center';
      ctx.fillText(extra, x, ry + rh / 2 + 1);
    }
    ctx.restore();
  }
  // the French allies' mark (the art kit's when it has one): a small lily in a blue seal
  function frenchMark(cx, cy, size) {
    if (artHasKind('french')) {
      try { ART.gateTypeIcon(ctx, 'french', cx, cy, size, { color: COLORS.ink, bg: COLORS.paper }); return; } catch (err) { /* fall back */ }
    }
    var r = size / 2;
    ctx.save();
    ctx.fillStyle = '#2F4A6B'; ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = COLORS.ink; ctx.lineWidth = Math.max(1, size * 0.06); ctx.stroke();
    ctx.fillStyle = COLORS.paper;
    ctx.beginPath(); ctx.ellipse(cx, cy - r * 0.15, r * 0.16, r * 0.5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(cx - r * 0.36, cy - r * 0.02, r * 0.13, r * 0.36, -0.6, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(cx + r * 0.36, cy - r * 0.02, r * 0.13, r * 0.36, 0.6, 0, Math.PI * 2); ctx.fill();
    ctx.fillRect(cx - r * 0.5, cy + r * 0.3, r, r * 0.14);
    ctx.restore();
  }
  // a risk gate once rolled: a stamp over its board (green +N, or red -N)
  function drawRiskStamp(r, x, y, w) {
    var win = r.win, txt = win ? '+' + r.gained : '−' + r.lost, col = win ? COLORS.good : COLORS.bad;
    ctx.save(); ctx.translate(x, y); ctx.rotate(-0.18);
    var fs = Math.max(12, w * 0.3);
    ctx.font = font(fs, 'num');
    var tw = ctx.measureText(txt).width + fs * 0.9;
    ctx.fillStyle = 'rgba(247,239,220,0.9)'; ctx.fillRect(-tw / 2, -fs * 0.7, tw, fs * 1.4);
    ctx.strokeStyle = col; ctx.lineWidth = Math.max(2, w * 0.04); ctx.strokeRect(-tw / 2, -fs * 0.7, tw, fs * 1.4);
    ctx.fillStyle = col; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(txt, 0, 1);
    ctx.restore();
  }
  // the chip text of a card in "Your gates": plain +N, trade +N (with the kind mark), risk +N?, x2
  function chipText(cd) { if (!cd.kind) return null; var Wd = gateWords(cd); return cd.kind === 'risk' ? Wd.big + '?' : Wd.big; }
  function roadChipOf(cd, x, y, h, opts) {
    var t = chipText(cd), o = { type: cardUnit(cd), n: t === null ? cardValue(cd) : t, plain: t !== null };
    for (var k in opts) if (Object.prototype.hasOwnProperty.call(opts, k)) o[k] = opts[k];
    var w = ART.roadChip(ctx, x, y, h, o);
    if (cd.kind && !o.measure) kindIcon(cd.kind, x - w / 2, y - h / 2 + 1, h * 0.62, COLORS.ink, COLORS.paper);
    else if (cd.french && !o.measure) frenchMark(x - w / 2, y - h / 2 + 1, h * 0.55);
    return w + (cd.kind ? 4 : 0);
  }
  // one gate as a signboard hung from a bracket on the wall of its side. d = camera depth of the gate line.
  function drawSign(card, side, d, state, alpha, passT) {
    var cam = STREET.cam, sx = side === 'left' ? -1 : 1;
    var p = cam.pt(sx * GATE_XW, d, GATE_HANG), s = p[2];
    var bw = Math.max(30, 0.86 * cam.half * s), bh = bw * 0.6;
    ctx.globalAlpha = alpha * (state === 'lost' ? 0.3 : 1);
    // the bracket arm reaches the wall of the houses
    var wall = cam.pt(sx * 1.74, d, GATE_HANG), barY = p[1] - bh / 2 - bw * 0.2;
    ctx.strokeStyle = COLORS.ink; ctx.lineWidth = Math.max(1.2, bw * 0.03); ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(wall[0], barY); ctx.lineTo(p[0] + sx * bw * 0.6, barY); ctx.stroke();
    if (state === 'aim' || state === 'won') {
      // the board the army is heading for: a type-coloured frame, and a paper ground so it stands off the houses
      var col = styleOf(cardUnit(card)).onLight, m = Math.max(4, bw * 0.07);
      ctx.fillStyle = COLORS.bg;
      ctx.fillRect(p[0] - bw / 2 - m, p[1] - bh / 2 - m, bw + 2 * m, bh + 2 * m);
      ctx.lineWidth = Math.max(2.5, bw * 0.05); ctx.strokeStyle = col;
      ctx.strokeRect(p[0] - bw / 2 - m, p[1] - bh / 2 - m, bw + 2 * m, bh + 2 * m);
    }
    var pop = state === 'won' && passT !== undefined && passT < 0.35 && !reduceMotion ? Math.sin(Math.PI * passT / 0.35) : 0;
    if (pop) { ctx.save(); ctx.translate(p[0], p[1]); ctx.scale(1 + 0.1 * pop, 1 + 0.1 * pop); ctx.translate(-p[0], -p[1]); }
    ART.signboard(ctx, p[0], p[1], bw, { type: cardUnit(card), n: liveValue(card), hang: side === 'left' ? 'left' : 'right', drafted: !!card.draft });
    if (card.kind) { drawKindBoard(card, p[0], p[1], bw, true); if (card.draft) ART.star(ctx, p[0] + bw * 0.5, p[1] - bh * 0.5, Math.max(14, bw * 0.3)); }
    else if (card.french) frenchMark(p[0] - bw / 2, p[1] + bh / 2, Math.max(10, bh * 0.42));
    if (pop) {
      ctx.restore();
      // a stamp ring: the sign is taken
      var rr = passT / 0.35;
      ctx.globalAlpha = alpha * (1 - rr) * 0.8; ctx.lineWidth = 3; ctx.strokeStyle = styleOf(cardUnit(card)).onLight;
      ctx.strokeRect(p[0] - bw / 2 - 6 - rr * 10, p[1] - bh / 2 - 6 - rr * 10, bw + 12 + rr * 20, bh + 12 + rr * 20);
    }
    ctx.globalAlpha = 1;
    return { x: p[0], y: p[1], w: bw, h: bh };
  }
  // where the gate is taken: a dashed rule across the road, and a post between the two gates
  function drawGateLine(d, alpha) {
    var cam = STREET.cam, a = cam.pt(-1.04, d, 0), b = cam.pt(1.04, d, 0), m = cam.pt(0, d, 0), top = cam.pt(0, d, GATE_HANG * 0.55);
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = 'rgba(43,33,24,0.55)'; ctx.lineWidth = Math.max(1, 2.2 * a[2]);
    ctx.setLineDash([6 * a[2] + 2, 5 * a[2] + 2]);
    ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke();
    ctx.setLineDash([]);
    ctx.lineWidth = Math.max(1.5, 5 * a[2]); ctx.strokeStyle = COLORS.ink;
    ctx.beginPath(); ctx.moveTo(m[0], m[1]); ctx.lineTo(top[0], top[1]); ctx.stroke();
    ctx.fillStyle = COLORS.ink; ctx.beginPath(); ctx.arc(top[0], top[1], Math.max(1.5, 4 * a[2]), 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 1;
  }
  // the building's name over a drafted gate, the first time it shows (follows the board, ~2 s)
  function drawGateTag(p, box, alpha) {
    var t = p.tag.t, T = 2.2;
    if (t > T || !box) return;
    var card = p[p.tag.side];
    ctx.globalAlpha = (t > T - 0.4 ? (T - t) / 0.4 : 1) * Math.min(1, (alpha || 0) * 1.5);
    var tagText = card.name + ': your gate';
    ctx.font = font(16, 'it');
    var tw = Math.min(W - 20, ctx.measureText(tagText).width + 36), cx = Math.max(tw / 2 + 6, Math.min(W - tw / 2 - 6, box.x));
    var ty = Math.max(HUD_H + 40, box.y - box.h / 2 - box.w * 0.2 - 22);
    paperBox(cx - tw / 2, ty - 13, tw, 26, { lw: 1.5 });
    ART.star(ctx, cx - tw / 2 + 14, ty, 16);
    ctx.fillStyle = COLORS.ink; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    fitText(tagText, cx - tw / 2 + 26, ty + 1, tw - 32, 16, 'it', 12);
    ctx.globalAlpha = 1;
  }

  // gate pairs, far to near. A pair shows once it is within reach of the old flat screen (fading in), and
  // fades out once passed.
  function drawPairs() {
    var cy = armyY(), showAt = cy - HUD_H, aimed = false, list = [], i;
    for (i = 0; i < pairs.length; i++) {
      var p = pairs[i];
      var ls = p.chosen ? (p.chosen === 'left' ? 'won' : 'lost') : null;
      var rs = p.chosen ? (p.chosen === 'right' ? 'won' : 'lost') : null;
      if (!p.chosen && !aimed && screen === 'run' && steered) {
        aimed = true;
        if (armyX < MID) ls = 'aim'; else rs = 'aim';
      }
      var dw = cy - (p.y + GATE_H / 2);
      if (dw > showAt + 10 || dw < -40) continue;
      var a = dw > showAt - 70 ? Math.max(0, (showAt + 10 - dw) / 80) : dw < 0 ? Math.max(0, (dw + 40) / 40) : 1;
      list.push({ p: p, d: depthOf(dw), ls: ls, rs: rs, a: a, dw: dw });
    }
    list.sort(function (u, v) { return v.d - u.d; });
    for (i = 0; i < list.length; i++) {
      var L = list[i];
      var dwl = cy - (L.p.y + GATE_H / 2);
      drawGateLine(L.d, L.a * Math.max(0, Math.min(1, (dwl - 25) / 70)));
      var bl = drawSign(L.p.left, 'left', L.d, L.ls, L.a, L.p.passT);
      var br = drawSign(L.p.right, 'right', L.d, L.rs, L.a, L.p.passT);
      var rr0 = L.p.result, bx0 = L.p.chosen === 'left' ? bl : br;
      if (rr0 && rr0.kind === 'risk' && bx0) { ctx.globalAlpha = L.a; drawRiskStamp(rr0, bx0.x, bx0.y, bx0.w); ctx.globalAlpha = 1; }
      L.box = { left: bl, right: br };
    }
    for (i = 0; i < list.length; i++) {
      var pt = list[i].p;
      if (pt.tag && pt.tag.side) drawGateTag(pt, list[i].box[pt.tag.side], list[i].a);
    }
  }

  // ---------- soldiers on the field: FP_ART figures from the sprite cache ----------
  function devScale() { return dpr * cssW / W; }
  // Figure size by level of detail (chosen from the largest block on the field: up to 12 Large, 13-36 Medium,
  // more Small). The simulation keeps its own 9/11/14 spacing; the drawing only spreads the rows behind the
  // front rank a little (ROW_GAP) so the taller figures do not stand on each other's hats.
  var FIG_SIZE = [{ inf: 26, cav: 24, art: 22 }, { inf: 16, cav: 14, art: 13 }, { inf: 9, cav: 9, art: 9 }];
  var ROW_GAP = [{ inf: 17, cav: 18, art: 18 }, { inf: 12, cav: 13, art: 14 }, { inf: 10, cav: 10, art: 10 }];
  var lodCache = { key: '', lod: 2 };
  // sized by the largest piece on the field (a block, a half, one rank of a column, a reserve), either side
  function fieldLod() {
    if (!run) return 2;
    var P = run.pieces, i, pk = '';
    if (P) for (i = 0; i < P.length; i++) pk += P[i] ? P[i].n + '.' : '-';
    var key = run.stageIndex + ':' + (run.army.inf | 0) + ',' + (run.army.cav | 0) + ',' + (run.army.art | 0) + ':' + pk;
    if (lodCache.key === key) return lodCache.lod;
    var big = 0;
    if (P) { for (i = 0; i < P.length; i++) if (P[i]) big = Math.max(big, P[i].n); }
    else for (i = 0; i < typeIds.length; i++) big = Math.max(big, run.army[typeIds[i]] || 0);
    for (i = 0; i < 3; i++) if (run.cols && run.cols[i]) for (var q = 0; q < run.cols[i].parts.length; q++) big = Math.max(big, run.cols[i].parts[q].n);
    if (run.eres) big = Math.max(big, run.eres.n);
    lodCache.key = key; lodCache.lod = ART.lodForCount(big);
    return lodCache.lod;
  }
  function rowExtra(lod, type) {
    var sp = LOGIC.BT[type] ? LOGIC.BT[type].spacing : 9;
    // the row gap shrinks with the (capped) figure
    return Math.max(0, (ROW_GAP[lod][type] || 10) * figSize(lod, type) / (FIG_SIZE[lod][type] || 9) - sp);
  }
  // Neighbours in a rank stand LOGIC.BT spacing apart (9 / 11 / 14); a figure's ink is FIG_W x its size wide
  // (measured from FP_ART). The drawn size is capped so neighbours overlap by at most ~15%; when the cap
  // takes a figure well below its level's size, it is drawn one level of detail down (figLod).
  var FIG_W = { inf: 0.52, cav: 1.14, art: 1.19 }, FIG_OVERLAP = 0.85, capCache = {};
  function figCap(type) {
    if (capCache[type]) return capCache[type];
    var sp = LOGIC.BT[type] ? LOGIC.BT[type].spacing : 9;
    return (capCache[type] = Math.floor(sp / FIG_OVERLAP / (FIG_W[type] || 1) * 2) / 2);
  }
  function figSize(lod, type) { return Math.min(FIG_SIZE[lod][type] || 9, figCap(type)); }
  function figLod(lod, type) { return lod < 2 && figSize(lod, type) < (FIG_SIZE[lod][type] || 9) * 0.75 ? lod + 1 : lod; }
  function sprite(type, x, y, size, side, lod, pose, frame, crew, recoil) {
    ART.sprite(ctx, type, x, y, size, { side: side, lod: lod, pose: pose || 'stand', frame: frame || 0, dpr: devScale(), crew: !!crew,
                                        recoil: recoil ? Math.round(recoil * 8) / 8 : 0 });
  }

  // Optional FP_ART poses (infantry aim / reload, cavalry gallop1 / gallop2 / charge, cannon crew ram): a pose
  // counts as supported when it draws differently from 'stand'; otherwise the existing poses stand in.
  var poseCache = {};
  function poseOK(type, pose, crew) {
    var key = type + pose + (crew ? 'c' : '');
    if (poseCache[key] !== undefined) return poseCache[key];
    var ok = false;
    try {
      var c = document.createElement('canvas'); c.width = 64; c.height = 64;
      var g = c.getContext('2d'), base = null;
      for (var pass = 0; pass < 2; pass++) {
        g.clearRect(0, 0, 64, 64);
        ART.figure(g, 32, 36, 32, { type: type, lod: 1, side: 0, pose: pass ? pose : 'stand', frame: 0, crew: !!crew });
        var d = g.getImageData(0, 0, 64, 64).data;
        if (!pass) { base = d; continue; }
        for (var i = 3; i < d.length; i += 4) if (Math.abs(d[i] - base[i]) > 40) { ok = true; break; }
      }
    } catch (err) { ok = false; }
    return (poseCache[key] = ok);
  }
  var POSE = null;
  function poses() {
    if (POSE) return POSE;
    var PZ = ART.POSES;
    if (PZ && PZ.infantry) {
      var has = function (list, p) { return !!list && list.indexOf(p) >= 0; };
      POSE = { aim: has(PZ.infantry, 'aim'), reload: has(PZ.infantry, 'reload'), gallop: has(PZ.cavalry, 'gallop1') && has(PZ.cavalry, 'gallop2'),
               charge: has(PZ.cavalry, 'charge'), ram: has(PZ.cannon, 'ram'), recoil: has(PZ.cannonOptions, 'recoil'),
               crew: has(PZ.cannonOptions, 'crew'), flash: has(PZ.infantry, 'aim'), source: 'FP_ART.POSES' };
      return POSE;
    }
    POSE = { source: 'pixel test', recoil: false, crew: true, flash: false, aim: poseOK('inf', 'aim'), reload: poseOK('inf', 'reload'), gallop: poseOK('cav', 'gallop1') && poseOK('cav', 'gallop2'),
             charge: poseOK('cav', 'charge'), ram: poseOK('art', 'ram', true) };
    return POSE;
  }

  // per-unit drawing memory (positions last frame, a short firing pose), by unit index
  var UM = { px: null, py: null, fire: null, cd: null, n: 0, t: 0 };
  var blasts = [];      // muzzle blasts: { x, y, a, t }
  var drawList = [];
  function unitMemory() {
    var n = bt.units.length;
    if (!UM.px || UM.n !== n) {
      UM.px = new Float32Array(n); UM.py = new Float32Array(n); UM.fire = new Float32Array(n); UM.cd = new Float32Array(n); UM.mv = new Float32Array(n);
      UM.rec = new Float32Array(n); UM.shot = new Uint8Array(n);
      UM.n = n;
      for (var i = 0; i < n; i++) { UM.px[i] = bt.units[i].x; UM.py[i] = bt.units[i].y; UM.cd[i] = bt.units[i].cd || 0; }
    }
  }
  function fogHidden(u) { return u.side === 1 && run && ((screen === 'run' && !run.fog[u.col]) || (screen === 'line' && run.qfog && u.col < 3 && !run.qfog[u.col])); }
  // every soldier of the battle state, back rows first; sides: undefined = both, 0 or 1
  // Draw-only touches: a cannon kicks back when it fires, a rider lunges a step when he strikes, and a rank of
  // muskets shows its muzzle blasts together. A waiting reserve too deep for its box is drawn squeezed.
  var MAX_BLASTS = 48;
  function drawUnits(oyEnemy, sides) {
    unitMemory();
    var U = bt.units, n = bt.n, i, u, lod = fieldLod(), now = screenTime;
    var dt = Math.max(0, Math.min(0.1, now - UM.t)); UM.t = now;
    var rg = bt.reserve && bt.reserve.type ? resGeom(bt.reserve.type, bt.reserve.n) : null;
    drawList.length = 0;
    for (i = 0; i < n; i++) {
      u = U[i];
      if (sides !== undefined && u.side !== sides) continue;
      if (u.side === 1 && u.lane === 3 && (bt.eres.state < 2 || screen !== 'battle')) continue;   // waits in the box at the top
      var showDead = !u.alive && u.dead >= 0 && u.dead < 2.2;
      if (!u.alive && !showDead) continue;
      var moved = Math.abs(u.x - UM.px[i]) + Math.abs(u.y - UM.py[i]);
      UM.px[i] = u.x; UM.py[i] = u.y; UM.mv[i] = moved;
      if (u.alive && screen === 'battle') {
        // a reload that just restarted = this soldier fired (or struck)
        if ((u.cd || 0) > UM.cd[i] + 0.2) {
          UM.fire[i] = 0.2; UM.shot[i] = 1;
          var fs = figSize(lod, u.type), dir = u.side ? 1 : -1;
          if (u.type === 'art') { UM.rec[i] = 0.01; blasts.push({ x: u.x, y: u.y + dir * fs * 0.45, a: u.side ? Math.PI / 2 : -Math.PI / 2, t: 0, s: fs * 1.3, d: ART.cannonBlast ? 0.4 : 0.18, big: !!ART.cannonBlast, seed: i }); }
          else if (u.type === 'inf' && !poses().flash && blasts.length < MAX_BLASTS && (lod < 2 || i % 2 === 0))
            blasts.push({ x: u.x + (u.side ? -1 : 1) * fs * 0.12, y: u.y + dir * fs * 0.62, a: u.side ? Math.PI / 2 : -Math.PI / 2, t: 0, s: Math.max(4.5, fs * 0.42), d: 0.09 });
        }
        UM.cd[i] = u.cd || 0;
      }
      if (UM.fire[i] > 0) UM.fire[i] -= dt;
      if (UM.rec[i] > 0) { UM.rec[i] += dt; if (UM.rec[i] > 0.7) UM.rec[i] = 0; }
      var dy = u.lane === 3 ? 0 : ((u.row || 0) * rowExtra(lod, u.type) + (u.xr || 0) * rowExtra(lod, u.xt || u.type)) * (u.side ? -1 : 1);
      var yy = u.y;
      if (u.lane === 3 && rg && rg.sq < 1) yy = RES_Y + (u.y - RES_Y) * rg.sq;
      // recoil (cannon, backwards) and lunge (rider, forwards) while the firing pose lasts
      var kick = UM.fire[i] > 0 && u.alive ? UM.fire[i] / 0.2 : 0;
      var recoil = 0;
      if (u.type === 'art' && UM.rec[i] > 0 && u.alive) {
        // the carriage kicks back fast, then the crew runs it forward again
        var rt = UM.rec[i], rb = rt < 0.06 ? rt / 0.06 : Math.max(0, 1 - (rt - 0.06) / 0.6);
        if (poses().recoil) { recoil = rb; if (lod === 2) yy += (u.side ? -1 : 1) * 1 * rb; }
        else yy += (u.side ? -1 : 1) * 3.5 * rb;
      } else if (kick && u.type === 'cav') yy += (u.side ? 1 : -1) * 3.5 * Math.sin(kick * Math.PI);
      drawList.push({ u: u, x: u.x, y: yy + dy + (u.side === 1 ? oyEnemy : 0), dead: showDead, walk: moved > 0.05 && u.alive, i: i, rc: recoil });
    }
    drawList.sort(function (a, b) { return a.y - b.y; });
    for (var k = 0; k < drawList.length; k++) {
      var e = drawList[k];
      u = e.u;
      if (fogHidden(u)) continue;
      var size = figSize(lod, u.type), fl = figLod(lod, u.type);
      if (e.dead) {
        if (u.dead < HIT_BEAT && screen === 'battle') {
          // struck: a beat on his feet (with the hit mark), then he falls where he stands
          sprite(u.type, e.x, e.y, size, u.side, fl, 'stand', 0);
          ART.hit(ctx, e.x, e.y - size * 0.3, Math.max(12, size * 0.9), { t: u.dead / HIT_BEAT * 0.6 });
          continue;
        }
        ctx.globalAlpha = u.dead < 1.2 ? 1 : Math.max(0, 1 - (u.dead - 1.2) / 1.0);
        sprite(u.type, e.x, e.y, size, u.side, fl, 'fallen', 0);
        ctx.globalAlpha = 1;
        continue;
      }
      var fr = e.walk ? (Math.floor(now * 7 + e.i * 0.37) % 2) : 0;
      var pose = unitPose(u, e, fr);
      if (pose.charAt(0) === 'g') { fr = 0; }
      sprite(u.type, e.x, e.y, size, u.side, fl, pose, fr, u.type === 'art' && fl < 2 && screen === 'battle', e.rc);
      if (u.mil && u.side === 0) militiaDot(e.x, e.y - size * 0.62, Math.max(1.6, size * 0.11), size);
    }
    // hit pops on the soldiers struck this moment
    for (i = 0; i < n; i++) {
      u = U[i];
      if (!u.alive || u.flash <= 0 || (sides !== undefined && sides !== u.side) || fogHidden(u)) continue;
      var dy2 = u.lane === 3 ? 0 : ((u.row || 0) * rowExtra(lod, u.type) + (u.xr || 0) * rowExtra(lod, u.xt || u.type)) * (u.side ? -1 : 1);
      ART.hit(ctx, u.x, u.y + dy2 - figSize(lod, u.type) * 0.3 + (u.side === 1 ? oyEnemy : 0), Math.max(12, figSize(lod, u.type) * 0.9), { t: 1 - u.flash / 0.12 });
    }
  }

  // The firing cycle, from the simulation's own reload clock (u.cd counts down to the next shot):
  // Infantry: fire (0.2 s, with the muzzle blasts) -> reload, musket upright -> aim, muskets levelled, for the
  // last ~0.45 s before the next volley. Ranks start their clocks 0.09 s apart, so the line ripples.
  // Cavalry: gallop frames while riding, sabre up (charge) in the last stretch, a lunge on the strike.
  // Cannons: crew rams during the reload, fire + recoil on the shot.
  var HIT_BEAT = 0.1;
  function unitPose(u, e, fr) {
    var P = poses(), i = e.i, cd = (u.cd || 0) * (bt.pace || 1);   // real seconds to the next shot
    if (screen !== 'battle') return 'stand';
    if (UM.fire[i] > 0) return 'fire';
    if (u.type === 'inf') {
      if (e.walk || !UM.shot[i] && cd > 0.5) return 'stand';
      if (cd > 0.45 && UM.shot[i]) return P.reload ? 'reload' : 'stand';
      return P.aim ? 'aim' : 'fire';
    }
    if (u.type === 'cav') {
      if (!e.walk) return 'stand';
      var tg = u.tgt >= 0 ? bt.units[u.tgt] : null;
      if (tg && P.charge && Math.abs(tg.y - u.y) + Math.abs(tg.x - u.x) < 40) return 'charge';
      if (P.gallop && UM.mv[i] > 0.5) return fr ? 'gallop2' : 'gallop1';
      return 'stand';
    }
    if (u.type === 'art' && P.ram && UM.shot[i] && cd > 0.8 && cd < 2.2) return 'ram';
    return 'stand';
  }

  // The reserve box for a block: grows with the block's rows (up to RES_MAX_H); deeper still, the waiting
  // figures are drawn squeezed (sq < 1) so they stay inside. Drawing only.
  var RES_MAX_H = 90;
  function resGeom(type, count) {
    if (!type || !count || !LOGIC.BT[type]) return { h: RES_H, sq: 1 };
    var sp = LOGIC.BT[type].spacing, per = Math.max(1, Math.floor((RES_W - 14) / sp)), rows = Math.ceil(count / per);
    var size = figSize(fieldLod(), type), depth = (rows - 1) * sp, foot = size * 0.6 + 6, top = RES_Y - RES_TOP;
    var avail = RES_MAX_H - top - foot, sq = depth > avail && depth > 0 ? Math.max(0.3, avail / depth) : 1;
    return { h: Math.max(RES_H, Math.ceil(top + depth * sq + foot)), sq: sq };
  }

  function drawFx() {
    var i, lod = fieldLod(), ps = [20, 16, 12][lod];
    // musket smoke: the puffs of one side in one lane merge into a bank along the firing line
    var G = [];
    for (i = 0; i < bt.puffs.length; i++) {
      var p = bt.puffs[i];
      if (p.t < 0) continue;
      var g = (p.side ? 3 : 0) + laneAt(p.x), q = G[g] || (G[g] = { n: 0, x0: 1e9, x1: -1e9, y: 0, t: 0, list: [] });
      q.n++; q.x0 = Math.min(q.x0, p.x); q.x1 = Math.max(q.x1, p.x); q.y += p.y; q.t += Math.min(1, p.t / 0.45); q.list.push(i);
    }
    for (var gi = 0; gi < G.length; gi++) {
      var q2 = G[gi];
      if (!q2) continue;
      if (q2.n >= 3 && ART.smokeBank) {
        ctx.globalAlpha = 0.8;
        var drift = (q2.t / q2.n) * 8 * (gi >= 3 ? -1 : 1);
        ART.smokeBank(ctx, (q2.x0 + q2.x1) / 2, q2.y / q2.n + drift, Math.max(30, q2.x1 - q2.x0 + ps * 0.6), { h: ps * 0.62, t: q2.t / q2.n, seed: gi * 5 + 3 });
        ctx.globalAlpha = 1;
      } else {
        for (var j = 0; j < q2.list.length; j++) { var pp = bt.puffs[q2.list[j]]; ART.smoke(ctx, pp.x, pp.y, ps, { t: Math.min(1, pp.t / 0.45), seed: q2.list[j] + 1 }); }
      }
    }
    for (i = blasts.length - 1; i >= 0; i--) {
      var b0 = blasts[i];
      b0.t += 1 / 60;
      if (b0.t > (b0.d || 0.14)) { blasts.splice(i, 1); continue; }
      if (b0.big) ART.cannonBlast(ctx, b0.x, b0.y, b0.s * 0.85, { angle: b0.a, t: b0.t / b0.d, seed: b0.seed });
      else ART.blast(ctx, b0.x, b0.y, b0.s * 0.7 * (1 + b0.t * 2), { angle: b0.a });
    }
    // dust where a cannon ball struck
    for (i = strikes.length - 1; i >= 0; i--) {
      var sk = strikes[i];
      sk.t += 1 / 60;
      if (sk.t > 0.5) { strikes.splice(i, 1); continue; }
      if (ART.strike) ART.strike(ctx, sk.x, sk.y, 16, { t: sk.t / 0.5, dx: sk.dx, dy: sk.dy, seed: sk.seed });
      else ART.dust(ctx, sk.x, sk.y, 18, { t: sk.t / 0.5, seed: sk.seed });
    }
    for (i = 0; i < bt.slashes.length; i++) {
      var sl = bt.slashes[i];
      if (sl.t < 0) continue;
      ART.hit(ctx, sl.x, sl.y, 14, { t: Math.min(1, sl.t / 0.25) });
    }
    // cannon balls: a shallow arc over a moving ground shadow, a faint trail from the gun, one low bounce after
    // the first strike (the simulated ball rolls straight; the height is drawing only)
    for (i = 0; i < bt.balls.length; i++) {
      var b = bt.balls[i], M = BM[i] || (BM[i] = { on: false });
      if (!b.alive) { M.on = false; continue; }
      if (!M.on) { M.on = true; M.x0 = b.x; M.y0 = b.y; M.L = Math.max(40, b.life * 230 - 70); M.k = 0; M.hd = 0; M.over = !!(b.owner && b.owner.rank === 1); }
      var ddx = b.x - M.x0, ddy = b.y - M.y0, dist = Math.sqrt(ddx * ddx + ddy * ddy);
      if (b.k > M.k) { M.k = b.k; M.hd = dist; strikes.push({ x: b.x, y: b.y, t: 0, seed: i * 3 + b.k, dx: b.vx, dy: b.vy }); }
      var hgt = M.k === 0 ? (M.over ? 26 : 9) * Math.sin(Math.PI * Math.min(1, dist / M.L))
                          : 4 * Math.abs(Math.sin(Math.PI * Math.min(1, (dist - M.hd) / 45))) * (dist - M.hd < 45 ? 1 : 0);
      if (ART.ballShadow) ART.ballShadow(ctx, b.x, b.y + 2, 9, { h: hgt / 9 });
      else { ctx.fillStyle = 'rgba(43,33,24,0.22)'; ctx.beginPath(); ctx.ellipse(b.x, b.y + 2, 4, 1.8, 0, 0, Math.PI * 2); ctx.fill(); }
      ART.ball(ctx, b.x, b.y - hgt, 6, { dx: b.vx, dy: b.vy });
    }
  }
  var BM = [], strikes = [];
  // dust under charging horses (a few, cheap), drawn before the figures
  function drawDust() {
    if (!UM.mv) return;
    var nd = 0, i;
    for (i = 0; i < bt.n && nd < 10; i++) {
      var u = bt.units[i];
      if (!u.alive || u.type !== 'cav' || (i % 4) || !(UM.mv[i] > 0.6)) continue;
      nd++;
      ART.dust(ctx, u.x, u.y + (u.side ? -8 : 8), 16, { t: (screenTime * 2 + i * 0.13) % 1, seed: i });
    }
  }

  // the battle ground: paper, three faint lanes (cached per size)
  var fieldCache = { key: '', c: null };
  function drawLanes(res) {
    var key = H.toFixed(2) + '@' + devScale() + '@' + FIELD_E + '@' + themeId() + '@' + (themeTint() || '');
    if (fieldCache.key !== key) {
      var c = document.createElement('canvas'), sc = devScale();
      c.width = Math.round(W * sc); c.height = Math.round(H * sc);
      var g = c.getContext('2d'); g.scale(sc, sc);
      ART.paper(g, 0, 0, W, th({ h: H, dpr: sc, seed: 2 }));
      ART.field(g, 0, FIELD_E - 82, W, th({ h: H - FIELD_E + 82, lanes: LANE_X, laneW: LANE_W + 6, seed: 5 }));
      var tn = themeTint(); if (tn) { g.fillStyle = tn; g.fillRect(0, 0, W, H); }
      fieldCache.key = key; fieldCache.c = c;
    }
    ctx.drawImage(fieldCache.c, 0, 0, W, H);
  }
  // the reserve box behind the centre; pulse 0..1 for the teaching street; label above the soldiers
  function drawReserveBox(label, pulse, faded, bh) {
    var x = MID - RES_W / 2, y = RES_TOP, RES_H = bh || 64;
    ctx.globalAlpha = faded ? 0.45 : 1;
    ctx.fillStyle = COLORS.paper;
    ctx.fillRect(x, y, RES_W, RES_H);
    ctx.setLineDash([8, 5]);
    ctx.lineWidth = 2 + (pulse || 0) * 2;
    ctx.strokeStyle = COLORS.good;
    ctx.strokeRect(x, y, RES_W, RES_H);
    ctx.setLineDash([]);
    ctx.fillStyle = COLORS.good;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    fitText(label, MID, y + 11, RES_W - 12, 14, 'sc', 10);
    ctx.globalAlpha = 1;
  }

  // Matchup seal: STRONG / EVEN / WEAK / OPEN (FP_ART.seal). s = the old marker size.
  var SEAL_KIND = { good: 'strong', even: 'even', bad: 'weak', open: 'open' };
  function drawMatchup(kind, x, y, s, alpha) {
    if (kind === 'none') return;
    ctx.globalAlpha = alpha === undefined ? 1 : alpha;
    ART.seal(ctx, x, y, s * 1.25, { kind: SEAL_KIND[kind] || 'even' });
    ctx.globalAlpha = 1;
  }
  var MATCH_WORD = { good: 'STRONG', even: 'EVEN', bad: 'WEAK', open: 'OPEN' };
  var MATCH_SC = { good: 'Strong', even: 'Even', bad: 'Weak', open: 'Open' };   // the same words, set in small caps

  // flag where a face-off ended: blue = ours held it, red = theirs, faded = nobody
  function drawFlag(x, y, side) {
    ctx.globalAlpha = side === 0 || side === 1 ? 1 : 0.4;
    ART.flag(ctx, x + 6, y, 36, { side: side === 1 ? 1 : 0, frame: Math.floor(screenTime * 3) % 2 });
    ctx.globalAlpha = 1;
  }

  // a block drawn soldier by soldier (line-up screen), centred on cx with its front rank at the field line
  function drawBlock(type, count, cx, form, start, fy, width) {
    if (!count) return;
    var lod = fieldLod(), size = figSize(lod, type), ex = rowExtra(lod, type), flod = figLod(lod, type);
    var sp = LOGIC.BT[type].spacing, per = Math.max(1, Math.floor((width || LANE_W) / sp));
    if (fy === undefined) fy = FIELD_P;
    var reserve = width && width !== LANE_W;
    var sq = reserve ? resGeom(type, count).sq : 1;
    var pts = [];
    for (var k = 0; k < count; k++) {
      var row = Math.floor(k / per), col = k % per, inRow = Math.min(per, count - row * per);
      var x = cx + (col - (inRow - 1) / 2) * sp, y = fy + row * (sp + (reserve ? 0 : ex)) * sq;
      var walk = false;
      if (form < 1 && start && start[k]) {
        var e = form * form * (3 - 2 * form);
        x = start[k].x + (x - start[k].x) * e;
        y = start[k].y + (y - start[k].y) * e;
        walk = true;
      }
      pts.push([x, y, walk, k]);
    }
    pts.sort(function (a, b) { return a[1] - b[1]; });
    for (var i = 0; i < pts.length; i++) {
      var p = pts[i];
      sprite(type, p[0], p[1], size, 0, flod, 'stand', p[2] ? Math.floor(screenTime * 8 + p[3]) % 2 : 0);
    }
  }

  // enemy columns as printed chips (red icon + count) centred on the lanes. live: [[inf, cav, art] x3] or null.
  // fog: [bool x3] visible columns (hidden: a dashed "?" box). flash: [0..1 x3] reveal glow.
  // A mixed column shows both parts, each with its own icon and count.
  var TI_OF = { inf: 0, cav: 1, art: 2 };
  // flipT / which: a column just revealed flips over like a card (0.4 s): '?' face, edge-on, then its troops
  function drawEnemyCols(cols, cy, live, onDark, fog, flash, flipT, which) {
    for (var l = 0; l < 3; l++) {
      var x = LANE_X[l], col = cols[l], h = 26;
      var flipping = which && which[l] && flipT >= 0 && flipT < 0.4 && !reduceMotion && col;
      if (flipping) {
        var fk = flipT / 0.4, fsx = Math.max(0.04, Math.abs(1 - 2 * fk));
        ctx.save(); ctx.translate(x, cy); ctx.scale(fsx, 1); ctx.translate(-x, -cy);
        if (fk < 0.5) { fog = fog ? fog.slice() : [true, true, true]; fog[l] = false; }
      }
      drawEnemyCol(l, x, col, h, cy, live, fog, flash);
      if (flipping) { ctx.restore(); if (fog && which[l]) fog = fog.slice(), fog[l] = true; }
    }
  }
  function drawEnemyCol(l, x, col, h, cy, live, fog, flash) {
    {
      if (!col) {
        ctx.fillStyle = COLORS.muted;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.font = font(18);
        ctx.fillText('—', x, cy + 1);
        return;
      }
      var hidden = fog && !fog[l], w = col.mixed && !hidden ? 92 : 80;
      var bx = Math.round(x - w / 2) + 0.5, by = Math.round(cy - h / 2) + 0.5;
      ctx.fillStyle = hidden ? COLORS.bg : COLORS.paper;
      ctx.fillRect(bx, by, w, h);
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = COLORS.enemy;
      if (hidden) ctx.setLineDash([4, 3]);
      ctx.strokeRect(bx, by, w, h);
      ctx.setLineDash([]);
      ctx.fillStyle = COLORS.enemy;
      ctx.textBaseline = 'middle';
      if (hidden) {
        ctx.textAlign = 'center';
        ctx.font = font(21);
        ctx.fillText('?', x, cy + 1);
      } else if (col.mixed) {
        var half = w / 2;
        for (var p = 0; p < 2; p++) {
          var part = col.parts[p], hx = x - w / 2 + p * half;
          var cnt = live ? live[l][TI_OF[part.type]] : part.n;
          drawTypeIcon(part.type, hx + 12, cy, 18, COLORS.enemy, COLORS.paper);
          ctx.fillStyle = COLORS.enemy;
          ctx.textAlign = 'left';
          fitText(String(cnt), hx + 23, cy + 1, half - 25, 18, 'num', 11);
        }
        ctx.fillStyle = COLORS.enemy;
        ctx.fillRect(x - 0.5, cy - h / 2 + 4, 1, h - 8);
      } else {
        drawTypeIcon(col.type, x - w / 2 + 16, cy, 21, COLORS.enemy, COLORS.paper);
        ctx.fillStyle = COLORS.enemy;
        ctx.textAlign = 'left';
        var c0 = live ? live[l][0] + live[l][1] + live[l][2] : col.n;
        fitText(String(c0), x - w / 2 + 31, cy + 1, w - 36, 20, 'num', 11);
      }
      if (flash && flash[l] > 0) {
        ctx.globalAlpha = flash[l];
        ctx.lineWidth = 3; ctx.strokeStyle = COLORS.ochre;
        ctx.strokeRect(bx - 3, by - 3, w + 6, h + 6);
        ctx.globalAlpha = 1;
      }
    }
  }
  function revealFlash(t, which) {
    if (t < 0 || t > 1.6 || !which) return null;
    var a = t < 0.2 ? t / 0.2 : Math.max(0, 1 - (t - 0.2) / 1.4);
    return [which[0] ? a : 0, which[1] ? a : 0, which[2] ? a : 0];
  }

  // the marching column: every soldier one mark, in a sunflower spiral
  var clusterCache = { army: null, list: [] };
  function clusterList(army) {
    if (clusterCache.army === army) return clusterCache.list;
    var list = [];
    for (var i = 0; i < typeIds.length; i++) for (var k = 0; k < (army[typeIds[i]] || 0); k++) list.push(typeIds[i]);
    // interleave lightly so the column reads as one army: sort by type, spiral from the centre
    clusterCache.army = army;
    clusterCache.list = list;
    return list;
  }
  var SPIRAL = 5.2, GOLDEN = 2.39996323;
  function spiralPos(i, cx, cy) {
    var r = SPIRAL * Math.sqrt(i), a = i * GOLDEN;
    return { x: cx + Math.cos(a) * r, y: cy + Math.sin(a) * r * 0.8 };
  }
  function clusterX(dots, x) {
    var reach = SPIRAL * Math.sqrt(Math.max(0, dots - 1)) + DOT_R * 1.4 + 2;
    return Math.max(ROAD_L + reach, Math.min(ROAD_R - reach, x));
  }

  // The marching army in perspective: up to ARMY_FIGS figures in ranks (Infantry in front, Cavalry, then
  // Cannons at the back), in proportion to the army; the counts are in the HUD. Centred on the army's x.
  var ARMY_FIGS = 36;
  var armyFormCache = { key: '', slots: [], half: 0.3 };
  function armyForm(army) {
    var key = (army.inf | 0) + ',' + (army.cav | 0) + ',' + (army.art | 0);
    if (armyFormCache.key === key) return armyFormCache;
    var tot = 0, i, k, n = {};
    for (i = 0; i < typeIds.length; i++) tot += army[typeIds[i]] || 0;
    var cap = Math.min(ARMY_FIGS, tot), left = cap;
    for (i = 0; i < typeIds.length; i++) {
      var t = typeIds[i], c = army[t] || 0;
      n[t] = c ? Math.max(1, Math.round(c / Math.max(1, tot) * cap)) : 0;
    }
    // trim the rounding so the total is the cap
    var sum = (n.inf || 0) + (n.cav || 0) + (n.art || 0);
    while (sum > cap) { var big = 'inf'; for (i = 0; i < typeIds.length; i++) if (n[typeIds[i]] > n[big]) big = typeIds[i]; n[big]--; sum--; }
    var PER = { inf: 5, cav: 4, art: 3 }, DX = { inf: 0.13, cav: 0.17, art: 0.24 }, DD = { inf: 0.075, cav: 0.085, art: 0.1 };
    var rows = [], d = 0, half = 0.12;
    ['inf', 'cav', 'art'].forEach(function (t) {
      var m = n[t] || 0;
      while (m > 0) {
        var r = Math.min(PER[t], m);
        rows.push({ t: t, n: r, d: d, dx: DX[t] });
        half = Math.max(half, (r - 1) / 2 * DX[t] + 0.08);
        d -= DD[t]; m -= r;
      }
    });
    var slots = [], mid = d / 2, idx = 0;
    for (i = 0; i < rows.length; i++) {
      var R = rows[i];
      for (k = 0; k < R.n; k++) {
        var off = (rows[i].n % 2 === 0 && i % 2) ? 0.02 : 0;
        slots.push({ t: R.t, xw: (k - (R.n - 1) / 2) * R.dx + off, d: R.d - mid + 0.02, i: idx++ });
      }
    }
    slots.sort(function (a, b) { return b.d - a.d; });   // far rows first
    armyFormCache = { key: key, slots: slots, half: half };
    return armyFormCache;
  }
  // screen position of the army's centre on the march (for floats)
  var armyScreen = { x: MID, y: 0 };
  // the marching column's step clock: in step with the drum while the street's tune plays (two steps a beat, as the
  // figures stepped before at 120 a minute), else the screen time
  function marchClock() {
    if (screen === 'run' && musicLive() && mus.state === 'street') {
      var p = MUSIC.position();
      if (p.playing && p.bar >= 0) return (p.bar * p.beatsPerBar + p.beat + p.phase) / 2;
    }
    return screenTime;
  }
  function drawArmy(army, x) {
    var cam = streetCam(), F = armyForm(army), lim = 1.0 - F.half;
    var cxw = Math.max(-lim, Math.min(lim, xwOf(x)));
    var sc = devScale(), t = marchClock();
    var c0 = cam.pt(cxw, STREET.dA, 0);
    var cf = cam.pt(cxw, STREET.dA + (F.slots.length ? F.slots[0].d : 0), 0);
    armyScreen.x = c0[0]; armyScreen.y = cf[1] + 40;
    for (var i = 0; i < F.slots.length; i++) {
      var s = F.slots[i], p = cam.pt(cxw + s.xw, STREET.dA + s.d, 0);
      var size = Math.round(0.2 * cam.half * p[2] * (s.t === 'art' ? 1.05 : 1));
      var lod = ART.lodForSize(size);
      ART.sprite(ctx, s.t, p[0], p[1] - size * 0.48, size, { side: 0, lod: lod, frame: ((Math.floor(t * 4 + s.i * 0.5) % 2) + 2) % 2, dpr: sc });
    }
    // newly joined troops running in from the sign's side of the street to the column
    for (var j = 0; j < joiners.length; j++) {
      var J = joiners[j], m = Math.min(1, J.t / 0.55), e = 1 - (1 - m) * (1 - m);
      for (var q = 0; q < J.n; q++) {
        var dd = STREET.dA + 0.12 - q * 0.05, ax = J.side * 1.05, bx = cxw + J.side * (F.half * 0.6) + (q % 2 ? 0.04 : -0.04);
        var pp = cam.pt(ax + (bx - ax) * e, dd - 0.08 * e, 0);
        var sz = Math.round(0.2 * cam.half * pp[2]);
        ctx.globalAlpha = m > 0.85 ? (1 - m) / 0.15 : 1;
        ART.sprite(ctx, J.type, pp[0], pp[1] - sz * 0.48, sz, { side: 0, lod: ART.lodForSize(sz), frame: Math.floor(t * 9 + q) % 2, dpr: sc });
      }
      ctx.globalAlpha = 1;
    }
  }
  // the enemy waiting at the far end of the street (fog patches over the hidden columns)
  function drawMarchEnemy(oy) {
    var cam = streetCam(), cy = armyY(), U = bt.units, n = bt.n, i, sc = devScale();
    // a pale ground patch under each visible column, so the far enemy reads as three blocks before the hall
    for (var pl = 0; pl < 3; pl++) {
      if (!run.cols[pl] || !run.fog[pl]) continue;
      var dF = depthOf(cy - (FIELD_E + oy)), dB = depthOf(cy - (FIELD_E - 60 + oy));
      var pf = cam.pt(xwOf(LANE_X[pl]), dF, 0), pb = cam.pt(xwOf(LANE_X[pl]), dB, 0);
      var pw2 = Math.max(26, 1.2 * (LANE_W / 162) * cam.half * pf[2]);
      var ph2 = Math.max(8, pf[1] - pb[1] + 8);
      ctx.fillStyle = 'rgba(247,239,220,0.9)';
      ctx.beginPath(); ctx.ellipse(pf[0], pf[1] - ph2 / 2 + 3, pw2 / 2, ph2 / 2 + 3, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(138,47,32,0.55)'; ctx.lineWidth = 1; ctx.stroke();
    }
    drawList.length = 0;
    for (i = 0; i < n; i++) {
      var u = U[i];
      if (!u.alive || u.side !== 1 || fogHidden(u)) continue;
      var d = depthOf(cy - (u.y + oy));
      drawList.push({ u: u, d: d });
    }
    drawList.sort(function (a, b) { return b.d - a.d; });
    for (i = 0; i < drawList.length; i++) {
      var e = drawList[i], p = cam.pt(xwOf(e.u.x), e.d, 0);
      var size = Math.max(10, Math.round(0.31 * cam.half * p[2] * 2) / 2);
      ART.sprite(ctx, e.u.type, p[0], p[1] - size * 0.45, size, { side: 1, lod: ART.lodForSize(size), frame: 0, dpr: sc });
    }
    for (var fl = 0; fl < 3; fl++) {
      if (run.fog[fl] || !run.cols[fl]) continue;
      var fd = depthOf(cy - (FIELD_E - 14 + oy)), fp = cam.pt(xwOf(LANE_X[fl]), fd, 0);
      var fw = Math.max(46, 1.15 * (LANE_W / 162) * cam.half * fp[2]);
      ART.fog(ctx, fp[0], fp[1] - fw * 0.22, fw, { h: fw * 0.5, q: true, seed: 3 + fl * 6, t: screenTime * 0.8 });
    }
  }

  function drawFloats() {
    for (var i = 0; i < floats.length; i++) {
      var f = floats[i];
      var k = f.t / f.dur;
      var y = (screen === 'run' ? armyScreen.y - 74 : f.y) - k * 36;
      ctx.globalAlpha = k < 0.7 ? 1 : Math.max(0, 1 - (k - 0.7) / 0.3);
      // one printed slip per line (a plain gate has one; a trade or a gamble two), stacked upward
      for (var fl = 0; fl < f.lines.length; fl++) {
        var Lf = f.lines[f.lines.length - 1 - fl];
        ctx.font = font(fl === 0 && f.lines.length === 1 ? 24 : 20);
        var half = ctx.measureText(Lf.text).width / 2 + 12;
        var fx = screen === 'run' ? armyScreen.x : f.x;
        var lx = Math.max(half + 4, Math.min(W - half - 4, fx)), ly = Math.max(HUD_H + 22 + (f.lines.length - 1 - fl) * 32, y - fl * 32);
        paperBox(lx - half, ly - 16, half * 2, 32, { stroke: Lf.color, lw: 1.5 });
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = Lf.color;
        ctx.fillText(Lf.text, lx, ly + 2);
      }
      ctx.globalAlpha = 1;
    }
  }

  // HUD, printed: row 1 = our three troop counts (icon + number in the type colour), the street, mute;
  // row 2 = the enemy's three columns as red chips over the lanes. A double rule closes it.
  function drawHud(army, live) {
    ART.paper(ctx, 0, 0, W, { h: HUD_H, dpr: devScale(), seed: 9, vignette: false });
    var i, x = 10, cy = 20;
    var mil = !run ? 0 : screen === 'battle' ? milLive() : screen === 'run' || screen === 'line' ? run.mil || 0 : 0;
    if (mil && screen === 'battle') { army = { inf: Math.max(0, (army.inf || 0) - mil), cav: army.cav, art: army.art }; }
    for (i = 0; i < typeIds.length; i++) {
      drawBadge(typeIds[i], x + 11, cy, 23);
      ctx.fillStyle = styleOf(typeIds[i]).onLight;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      var tk = hudTick[typeIds[i]], shown = army[typeIds[i]] || 0, bump = 0;
      if (tk && screen === 'run') { var tm = Math.min(1, tk.t / 0.45); shown = Math.round(tk.from + (tk.to - tk.from) * tm); bump = Math.sin(Math.PI * Math.min(1, tk.t / 0.5)); }
      if (bump) { ctx.save(); ctx.translate(x + 26, cy + 2); ctx.scale(1 + 0.18 * bump, 1 + 0.18 * bump); ctx.translate(-(x + 26), -(cy + 2)); }
      fitText(String(shown), x + 26, cy + 2, 40, 24, 'num', 14);
      if (bump) ctx.restore();
      if (typeIds[i] === 'inf' && mil) {
        // the militia, counted apart: a dot and "+12" under the Infantry figure
        ctx.font = font(24, 'num'); var nw = Math.min(40, ctx.measureText(String(shown)).width);
        militiaDot(x + 29 + nw, cy - 9, 3);
        ctx.fillStyle = styleOf('inf').onLight; ctx.textAlign = 'left';
        fitText('+' + mil, x + 33 + nw, cy - 8, Math.max(16, 70 - 36 - nw), 13, 'num', 8);
      }
      x += 70;
    }
    ctx.textAlign = 'right';
    ctx.fillStyle = COLORS.ink;
    // Williamsburg: "Street 3 of 6"; a campaign's places by name: "Breed's Hill · 3 of 6"
    var hudTxt = stageWord() + ' ' + (run.stageIndex + 1) + ' of ' + DATA.stages.length, hudW = W - 44 - x - 2;
    if (run.quick) hudTxt = DATA.stages[0].name;
    else if (!tutorial()) {
      var nmT = DATA.stages[run.stageIndex].name + ' \u00b7 ' + (run.stageIndex + 1) + ' of ' + DATA.stages.length;
      ctx.font = font(floorText(13), 'sc');
      if (ctx.measureText(nmT).width <= hudW) hudTxt = nmT;   // the place's name when it fits, else "Place 5 of 6"
    }
    fitText(hudTxt, W - 44, cy + 2, hudW, 17, 'sc', 11);
    drawMute(W - 36, cy - 14);
    doubleRule(0, W, HUD_H - 6);
    if (run.eres && (screen === 'line' || screen === 'battle')) drawEnemyReserveRow();
    if (live) drawEnemyCols(run.cols, 52, screen === 'battle' ? LOGIC.battleColParts(bt, 1) : null, false,
                  screen === 'run' ? run.fog : screen === 'line' && run.qfog ? run.qfog : null, screen === 'line' ? revealFlash(run.revealT, run.revealed) : null,
                  screen === 'line' ? run.revealT : -1, screen === 'line' ? run.revealed : null);
    if (devActive()) drawDevTag();
  }

  // The enemy's reserve, under the HUD (streets with one): a dashed red box with its type, count and its rule in
  // plain words. In battle it says where it went. Pulses while "They hold a reserve too" is the caption.
  function drawEnemyReserveRow() {
    var R = run.eres, y = HUD_H - 3, h = ERES_ROW - 2, ER = bt ? bt.eres : null;
    ART.paper(ctx, 0, y - 1, W, { h: h + 4, dpr: devScale(), seed: 11, vignette: false });
    var cap = screen === 'line' ? curCap() : null, pulse = cap && cap.kind === 'eres';
    var gone = screen === 'battle' && ER && ER.state >= 2;
    ctx.globalAlpha = gone && ER.state === 3 ? 0.55 : 1;
    ctx.fillStyle = COLORS.paper; ctx.fillRect(12.5, y + 1.5, W - 25, h - 2);
    ctx.setLineDash([6, 4]); ctx.lineWidth = pulse ? 2.5 + Math.sin(screenTime * 5) : 1.5; ctx.strokeStyle = COLORS.enemy;
    ctx.strokeRect(12.5, y + 1.5, W - 25, h - 2);
    ctx.setLineDash([]);
    ctx.textBaseline = 'middle'; ctx.textAlign = 'left'; ctx.fillStyle = COLORS.enemy;
    var cy = y + h / 2 + 1, x = 20;
    ctx.font = font(14, 'sc'); ctx.fillText('Their reserve', x, cy); x += ctx.measureText('Their reserve').width + 8;
    drawTypeIcon(R.type, x + 9, cy - 1, 17, COLORS.enemy, COLORS.paper); x += 21;
    var live = R.n;
    ctx.font = font(15); ctx.fillStyle = COLORS.enemy;
    var lbl = typeName(R.type) + ' ' + live; ctx.fillText(lbl, x, cy + 1); x += ctx.measureText(lbl).width + 8;
    var rule = !gone ? 'joins their weakest lane at ' + secs(LOGIC.ENEMY_RES_AT) + ' s'
             : ER.state === 2 ? 'coming in: ' + ['left', 'centre', 'right'][ER.lane] : 'joined their ' + ['left', 'centre', 'right'][ER.lane];
    ctx.fillStyle = COLORS.ink;
    fitText(rule, x, cy + 1, W - 20 - x, 15, 'it', 10);
    ctx.globalAlpha = 1;
    if (screen === 'line' && run.resRevealed && run.revealT >= 0 && run.revealT < 1.6) {
      ctx.globalAlpha = run.revealT < 0.2 ? run.revealT / 0.2 : Math.max(0, 1 - (run.revealT - 0.2) / 1.4);
      ctx.lineWidth = 3; ctx.strokeStyle = COLORS.ochre; ctx.strokeRect(9, y - 1, W - 18, h + 4);
      ctx.globalAlpha = 1;
    }
  }

  function drawMute(x, y) {
    var s = 28;
    ctx.fillStyle = COLORS.ink;
    ctx.beginPath();                       // speaker, engraved
    ctx.moveTo(x + 6, y + 11); ctx.lineTo(x + 10, y + 11); ctx.lineTo(x + 15, y + 6);
    ctx.lineTo(x + 15, y + 22); ctx.lineTo(x + 10, y + 17); ctx.lineTo(x + 6, y + 17); ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = muted ? COLORS.enemy : COLORS.ink;
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    if (muted) { ctx.moveTo(x + 18, y + 10); ctx.lineTo(x + 24, y + 18); ctx.moveTo(x + 24, y + 10); ctx.lineTo(x + 18, y + 18); }
    else { ctx.arc(x + 15, y + 14, 6, -0.8, 0.8); ctx.moveTo(x + 15 + 10 * Math.cos(-0.8), y + 14 + 10 * Math.sin(-0.8)); ctx.arc(x + 15, y + 14, 10, -0.8, 0.8); }
    ctx.stroke();
    hitboxes.push({ x: x - 4, y: y - 4, w: s + 8, h: s + 8, action: { kind: 'mute' } });
  }

  // ---------- line-up screen ----------
  // The face-off seals of a lane. ONE seal for front against front (STRONG / EVEN / WEAK / OPEN); when either
  // side has a rear rank there, a small second seal for what follows (our next piece against their next piece).
  // me = { f: type|null, r: type|null } (our front and rear pieces in the lane).
  function laneMarks(l, me) {
    var col = run.cols[l];
    if (run.qfog && !run.qfog[l] && col) return { main: null, next: null };   // a hidden column: no seal until FIGHT
    if (!col) return { main: me.f ? 'none' : null, next: null };
    if (!me.f) return { main: 'open', next: null };
    var tf = col.parts[0].type, tr = col.parts[1] ? col.parts[1].type : null;
    var out = { main: LOGIC.matchup(me.f, tf, DATA.types), next: null };
    if (me.r || tr) out.next = LOGIC.matchup(me.r || me.f, tr || tf, DATA.types);
    return out;
  }
  function myLane(l) {
    var f = line.slots[l], r = line.deep ? line.slots[rearSlot(l)] : null;
    return { f: f ? f.type : null, r: r ? r.type : null, fn: f ? f.n : 0, rn: r ? r.n : 0 };
  }
  var WORTH = { inf: 1, cav: 1.5, art: 2.2 };
  // the size cue: their column (both ranks) is worth 2x+ ours there (both ranks)
  function outnumbered(l, me) {
    var col = run.cols[l];
    if (!col || !me.f) return false;
    var ew = 0, mw = me.fn * (WORTH[me.f] || 1) + (me.r ? me.rn * (WORTH[me.r] || 1) : 0);
    for (var p = 0; p < col.parts.length; p++) ew += col.parts[p].n * (WORTH[col.parts[p].type] || 1);
    return ew >= 2 * mw;
  }
  // a few words on a paper plate (so they never sit on figures or hatching): lines centred at x, first line at y
  function labelPlate(lines, x, y, size, color, style) {
    ctx.font = font(size, style);
    var w = 0, i;
    for (i = 0; i < lines.length; i++) w = Math.max(w, ctx.measureText(lines[i]).width);
    var lh = Math.round(size * 1.1), h = lines.length * lh + 4;
    ctx.fillStyle = 'rgba(247,239,220,0.92)';
    ctx.fillRect(x - w / 2 - 5, y - lh / 2 - 2, w + 10, h);
    ctx.fillStyle = color;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (i = 0; i < lines.length; i++) ctx.fillText(lines[i], x, y + i * lh + 1);
  }
  function markColor(kind) { return kind === 'good' ? COLORS.good : kind === 'even' ? COLORS.muted : COLORS.bad; }
  // draws the seals of one lane at (x, y); alpha for the faded battle copy; the word under the main seal when
  // `words`. The "what follows" seal sits behind the main one, small, down and to the side (a stacked coin).
  function drawLaneMarks(m, x, y, size, alpha, words, sub) {
    var k = m.main;
    if (!k) return;
    if (k === 'none') {
      if (!words) return;
      labelPlate(['free:', holdsHere() ? 'holds, then joins' : 'joins the fight'], x, y + 8, 15, COLORS.muted, 'it');
      return;
    }
    if (m.next) {
      var nx = x + size * 0.9, ny = y - 8 + size * 0.5;
      drawMatchup(m.next, nx, ny, size * 0.56, alpha === undefined ? 0.9 : alpha * 0.9);
      if (words) { ctx.fillStyle = COLORS.muted; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = font(13, 'it'); ctx.fillText('then', nx + 1, ny + size * 0.36 + 5); }
    }
    drawMatchup(k, x, y - 8, size, alpha);
    if (sub === 'outnumbered') ART.outnumbered(ctx, x + size * 0.72, y - 8 - size * 0.42, 18);
    if (!words) return;
    labelPlate([MATCH_SC[k]], x - (m.next ? 10 : 0), y + 24, 18, markColor(k), 'sc');
    if (sub) labelPlate([sub], x, y + (m.next ? 45 : 42), 15, sub === 'outnumbered' ? COLORS.bad : COLORS.ink, 'it');
  }
  function holdsHere() { return !!line && line.res; }

  // the piece label: "Infantry 38" (a half shows its own count, after a small split mark of two short bars)
  function pieceLabel(P) { return typeName(P.type) + ' ' + P.n; }
  function splitMark(x, y, color) {
    ctx.fillStyle = color;
    ctx.fillRect(x - 3, y - 6, 2, 12); ctx.fillRect(x + 1.5, y - 6, 2, 12);
  }
  // which control a piece shows on two-rank streets: 'Split' (a whole block that may split), 'Join' (a half), or null
  function pieceCtl(i) {
    var P = line.slots[i];
    if (!line.deep || !P) return null;
    if (P.half) return 'Join';
    return LOGIC.canSplit(line.slots, i) && LOGIC.splitDest(line.slots, i, line.res) >= 0 ? 'Split' : null;
  }
  // a small stamped control (ink, paper small caps); its tap target is at least 44 x 44
  var CTL_W = 38, CTL_H = 24;
  function drawCtl(text, x, y, slot, kind, hot) {
    ctx.fillStyle = hot ? COLORS.ochre : COLORS.ink;
    ctx.fillRect(x, y, CTL_W, CTL_H);
    ctx.lineWidth = 1; ctx.strokeStyle = 'rgba(241,230,207,0.8)'; ctx.strokeRect(x + 2.5, y + 2.5, CTL_W - 5, CTL_H - 5);
    ctx.fillStyle = COLORS.bg; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    fitText(text, x + CTL_W / 2, y + CTL_H / 2 + 1, CTL_W - 8, 14, 'sc', 10);
    line.btns[slot] = { x: x, y: y, w: CTL_W, h: CTL_H };
    if (!line.demo && line.form >= 1) hitboxes.push({ x: x + CTL_W / 2 - 23, y: y + CTL_H / 2 - 22, w: 46, h: 44, action: { kind: kind, index: slot } });
  }
  // label plate (and on two-rank streets the Split / Join control to its right), centred on cx
  function drawPieceLabel(P, cx, ly, slot) {
    var ctl = slot === undefined ? null : pieceCtl(slot), size = ctl ? 15 : 17;
    var fmin = floorText(10), lbl = pieceLabel(P), mark = P.half ? 9 : 0;
    // beside a Split/Join control: the words while they fit (at the text floor) inside the lane's share of the
    // width; past that (narrow screens) the troop icon stands for the word, as in the HUD
    ctx.font = font(fmin);
    var iconMode = ctl && ctx.measureText(lbl).width + mark + 8 + 2 + CTL_W > LANE_X[1] - LANE_X[0] - 6;
    ctx.font = font(size);
    var txt = iconMode ? String(P.n) : lbl, ic = iconMode ? 18 : 0;
    var tw = Math.min(ctl ? 58 - mark - ic : LANE_W + 4, ctx.measureText(txt).width), lw = tw + mark + ic + 8;
    var tot = lw + (ctl ? 2 + CTL_W : 0), x0 = cx - tot / 2;
    if (slot !== undefined && slot !== 3) x0 = Math.max(1, Math.min(W - 1 - tot, x0));
    ctx.fillStyle = 'rgba(247,239,220,0.92)'; ctx.fillRect(x0, ly - 10, lw, 20);
    if (mark) splitMark(x0 + 8, ly, styleOf(P.type).onLight);
    if (iconMode) drawTypeIcon(P.type, x0 + 4 + mark + 8, ly, 16, styleOf(P.type).onLight, COLORS.paper);
    ctx.fillStyle = styleOf(P.type).onLight;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    fitText(txt, x0 + 4 + mark + ic, ly + 1, tw + 1, size, iconMode ? 'num' : false, fmin);
    if (ctl) {
      var hot = line.demo && line.demo.ops[line.demo.i] && line.demo.ops[line.demo.i].slot === slot;
      var cap = curCap(); if (!hot && cap && cap.kind === 'split' && ctl === 'Split') hot = Math.sin(screenTime * 5) > 0;
      drawCtl(ctl, x0 + lw + 2, ly - CTL_H / 2, slot, ctl === 'Split' ? 'split' : 'join', hot);
    }
  }
  function pulseRect(x, y, w, h, a) {
    ctx.globalAlpha = a;
    ctx.lineWidth = 3; ctx.strokeStyle = COLORS.ochre;
    ctx.strokeRect(x, y, w, h);
    ctx.globalAlpha = 1;
  }

  function drawLine() {
    line.btns = {};
    var midY = (FIELD_E + FIELD_P) / 2 + 6, sl, cap = curCap(), formed = line.tr >= TRANS_T;
    var pulseA = 0.45 + 0.45 * Math.sin(screenTime * 5);
    if (line.res) {
      var rp = line.slots[3];
      var pulse = line.pulse && line.idle < 30 ? 0.5 + 0.5 * Math.sin(screenTime * 5) : 0;
      drawReserveBox(rp ? 'RESERVE · ' + pieceLabel(rp) : 'RESERVE · empty', pulse, false, resGeom(rp ? rp.type : null, rp ? rp.n : 0).h);
      if (rp && rp.half) splitMark(MID - RES_W / 2 + 9, RES_TOP + 11, COLORS.good);
      var rctl = formed && line.form >= 1 ? pieceCtl(3) : null;
      if (rctl) {
        var rhot = line.demo && line.demo.ops[line.demo.i] && line.demo.ops[line.demo.i].slot === 3;
        drawCtl(rctl, MID + RES_W / 2 + 4, RES_TOP + 1, 3, rctl === 'Split' ? 'split' : 'join', rhot);
      }
    }
    var dg = line.drag && line.drag.moved ? line.drag : null;
    // empty slots first (under the blocks): the front "empty" box, and on two-rank streets the faint rear slot
    for (sl = 0; sl < 7 && formed; sl++) {
      if (line.slots[sl] || sl === 3) continue;
      var l = laneOfSlot(sl);
      if (sl < 3) {
        ctx.setLineDash([5, 5]); ctx.lineWidth = 1.5; ctx.strokeStyle = COLORS.ink;
        ctx.strokeRect(LANE_X[sl] - 36.5, FIELD_P - 6.5, 73, 36);
        ctx.setLineDash([]);
        ctx.fillStyle = COLORS.ink; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = font(16, 'it');
        ctx.fillText('empty', LANE_X[sl], FIELD_P + 12);
      } else if (line.deep && line.slots[l]) {
        // the second rank: a dashed box the size of a small block, lit when a dragged piece is over it
        var ry = rearY(l), over = dg && dg.to === sl, hot = over || (cap && cap.kind === 'rear' && l === rearHintLane() && !dg);
        var bw2 = LANE_W - 6, bh2 = 34, bx2 = LANE_X[l] - bw2 / 2, by2 = ry - 8;
        // never over the reserve box: a box that would reach it is cut short (at least 22 tall, lifted if need be)
        if (line.res && bx2 + bw2 > MID - RES_W / 2 && bx2 < MID + RES_W / 2 && by2 + bh2 > RES_TOP - 3) {
          bh2 = Math.max(22, RES_TOP - 3 - by2); by2 = Math.min(by2, RES_TOP - 3 - bh2);
        }
        ctx.fillStyle = over ? '#F3E2B8' : hot ? 'rgba(243,226,184,' + (0.45 + 0.35 * Math.sin(screenTime * 5)) + ')' : 'rgba(247,239,220,0.75)';
        ctx.fillRect(bx2, by2, bw2, bh2);
        ctx.setLineDash([6, 4]); ctx.lineWidth = over ? 3 : hot ? 2.5 : dg ? 2 : 1.5;
        ctx.strokeStyle = over || hot ? COLORS.ochre : COLORS.ink;
        ctx.strokeRect(bx2 + 0.5, by2 + 0.5, bw2 - 1, bh2 - 1);
        ctx.setLineDash([]);
        ctx.fillStyle = over || hot ? COLORS.ink : COLORS.muted; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        fitText('second rank', LANE_X[l], by2 + bh2 / 2 + 1, bw2 - 8, 15, 'it', 11);
      }
    }
    for (sl = 0; sl < 7; sl++) {
      var P = line.slots[sl];
      if (!P) continue;
      var dragging = line.drag && line.drag.slot === sl;
      var pos = slotPos(sl);
      var cx = pos.x + (dragging ? line.drag.dx : line.slide[sl]);
      var fy = pos.y + (dragging ? line.drag.dy : line.slideY[sl]);
      drawBlock(P.type, P.n, cx, line.form, sl < 3 || sl === 3 ? line.start[P.type] : null, fy, sl === 3 ? RES_W - 14 : LANE_W);
      if (line.splitFlash[sl] > 0) pulseRect(cx - LANE_W / 2, fy - 12, LANE_W, blockDepth(P.type, P.n) + 14, Math.min(1, line.splitFlash[sl] * 2));
      if (sl === 3 || !formed || line.form < 1) continue;
      // what this piece is: under it; a front piece with a rear rank behind it is named above its front rank
      var lane = laneOfSlot(sl), behind = !isRear(sl) && line.deep;   // two-rank streets: front names go above
      var ly = fy + blockDepth(P.type, P.n) + 8;
      if (behind || (line.res && ly + 10 > RES_TOP - 2 && (isRear(sl) || Math.abs(cx - MID) < LANE_W))) {
        if (isRear(sl)) ly = Math.min(ly, RES_TOP - 12);
        else ly = fy - figSize(fieldLod(), P.type) * 0.6 - 12;
      }
      drawPieceLabel(P, cx, ly, sl);
    }
    if (dg && dg.to !== dg.slot && line.slots[dg.to] && dg.to !== 3) {
      // dropping here swaps (or joins a half with its other half)
      var tp = slotPos(dg.to), tP = line.slots[dg.to];
      pulseRect(tp.x - LANE_W / 2, tp.y - 12, LANE_W, blockDepth(tP.type, tP.n) + 14, 0.8);
    }
    if (!formed) return;
    // the seals, between the lines (they update as pieces move)
    for (var ln = 0; ln < 3; ln++) {
      var me = myLane(ln), marks = laneMarks(ln, me), sub = null;
      if (line.res && run.stageIndex === 2 && marks.main === 'open') sub = 'holds ' + secs(LOGIC.OPEN_HOLD) + ' s';
      else if (outnumbered(ln, me)) sub = 'outnumbered';
      drawLaneMarks(marks, LANE_X[ln], midY, 34, 1, true, sub);
    }
    // teaching: their stacked lane pulses
    if (cap && cap.kind === 'stack' && cap.lane >= 0) {
      var top = FIELD_E, c0 = run.cols[cap.lane];
      for (var u = 0; u < bt.nEnemy; u++) if (bt.units[u].side === 1 && bt.units[u].col === cap.lane && bt.units[u].alive) top = Math.min(top, bt.units[u].y + (bt.units[u].row || 0) * -rowExtra(fieldLod(), bt.units[u].type) - (bt.units[u].xr || 0) * rowExtra(fieldLod(), bt.units[u].xt || bt.units[u].type));
      if (c0) pulseRect(LANE_X[cap.lane] - LANE_W / 2 - 2, top - 16, LANE_W + 4, FIELD_E - top + 24, pulseA);
    }
    // header
    var hy = HUD_H + 3 + topExtra, dcap = line.demo ? demoCaption() : null;
    var note = !dcap && line.helperNote && line.helperNoteT < 3 ? line.helperNote : null;
    var capText = dcap || note || line.caption || (line.deep ? 'Drag to move \u00b7 Split divides a block' : 'Form your line: drag a block to swap');
    var lit = !!(dcap || note || line.caption);
    // "Show me" waits until the first caption has been read
    var showHelper = line.helper && formed && line.form >= 1 && !line.demo && !(line.helper === 'Show me' && line.capI === 0 && line.caps.length && !line.caps[0].until && line.capT < CAP_T);
    var hbw = showHelper ? 86 : 0, hx0 = ROAD_L + 4, hw = ROAD_R - ROAD_L - 8 - (hbw ? hbw + 4 : 0);
    paperBox(hx0, hy, hw, 28, { fill: lit ? '#F3E2B8' : COLORS.paper, lw: 1.5, stroke: lit ? COLORS.ochre : COLORS.ink });
    ctx.fillStyle = COLORS.ink;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    fitText(capText, hx0 + hw / 2, hy + 15, hw - 14, 18, 'it', 11);
    if (showHelper) {
      var hbx = hx0 + hw + 4;
      button(hbx, hy - 2, hbw, 32, line.helper, 15, null, { fill: line.helper === 'Show me' ? COLORS.good : COLORS.muted });
      hitboxes.push({ x: hbx, y: hy + 14 - 22, w: hbw, h: 44, action: { kind: 'helper' } });
    }
    // FIGHT button with the time left before the line marches on by itself
    var bw = 230, bh = 62, bx = MID - bw / 2, by = H - bh - 22;
    if (line.res) { var r3 = line.slots[3]; bh = 54; by = Math.min(H - bh - 4, Math.max(RES_TOP + resGeom(r3 ? r3.type : null, r3 ? r3.n : 0).h + 8, H - bh - 18)); }
    button(bx, by, bw, bh, 'FIGHT!', 30, { kind: 'fight' }, { fill: COLORS.enemy });
    drawRunUpgrades(6, by + 6);
    drawEnemyUpgrades(W - 6, by + 6);
    var left = run.quick ? 0 : Math.max(0, 1 - line.idle / lineIdleMax());
    if (run.quick && run.quick.mode === 'battle') drawQuickStripToggle(by, bh);
    ctx.fillStyle = 'rgba(241,230,207,0.8)';
    ctx.fillRect(bx + 24, by + bh - 12, (bw - 48) * left, 3);
    if (line.hint && line.form >= 1) drawHand();
    if (line.demo) drawDemoHand();
    else if (cap && cap.kind === 'split' && !line.drag) {
      // "Press Split": a ghost finger taps the first Split control
      var sb = null;
      for (var si = 0; si < 7 && !sb; si++) if (line.btns[si] && pieceCtl(si) === 'Split') sb = line.btns[si];
      if (sb) tapHand(sb.x + sb.w / 2, sb.y + sb.h / 2, line.hintT);
    } else if (cap && cap.kind === 'rear' && !line.drag) {
      // "So can you": a ghost hand carries the reserve (else a front block) into a rear slot
      var hl = rearHintLane(), from = line.slots[3] ? 3 : -1;
      if (hl >= 0) {
        if (from < 0) for (var q = 0; q < 3; q++) if (q !== hl && line.slots[q]) { from = q; break; }
        if (from >= 0) { var fp = slotPos(from); ghostHand(fp.x, fp.y + 14, LANE_X[hl], rearY(hl) + 10, line.hintT); }
      }
    }
  }
  // the helper's ghost hand: pressing a control, or carrying a piece
  function drawDemoHand() {
    var D = line.demo, op = D.ops[D.i];
    if (!op) return;
    var press = op.kind !== 'move' && D.t >= DEMO_REACH ? Math.sin(Math.PI * Math.min(1, D.press || 0)) : 0;
    handAt(D.hx, D.hy + 4 + press * 4, 0.95, press);
  }
  function handAt(x, y, alpha, press) {
    ctx.globalAlpha = alpha;
    ctx.fillStyle = COLORS.paper; ctx.strokeStyle = COLORS.ink; ctx.lineWidth = 2;
    roundRect(x - 5, y - 6, 10, 22, 5, true); ctx.fill(); ctx.stroke();
    roundRect(x - 11, y + 10, 24, 22, 8, true); ctx.fill(); ctx.stroke();
    ctx.lineWidth = 0.8; ctx.beginPath(); ctx.moveTo(x - 6, y + 16); ctx.lineTo(x - 6, y + 26); ctx.moveTo(x + 1, y + 16); ctx.lineTo(x + 1, y + 26); ctx.stroke();
    if (press > 0.3) { ctx.globalAlpha = alpha * press; ctx.strokeStyle = COLORS.ochre; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x, y - 6, 10 + 6 * press, 0, Math.PI * 2); ctx.stroke(); }
    ctx.globalAlpha = 1;
  }
  // a ghost finger tapping at (x, y), looping every 1.4 s
  function tapHand(x, y, t) {
    var k = (t % 1.4) / 1.4, press = k > 0.35 && k < 0.6 ? Math.sin(Math.PI * (k - 0.35) / 0.25) : 0;
    handAt(x + 4, y + 6 + press * 3, k > 0.85 ? (1 - k) / 0.15 * 0.9 : 0.9, press);
  }
  // the lane whose rear slot the "So can you" hint points at: a lane with a front piece and an empty rear
  function rearHintLane() {
    for (var l = 0; l < 3; l++) if (line.slots[l] && !line.slots[rearSlot(l)]) return l;
    return -1;
  }

  function blockDepth(type, n) {
    var sp = LOGIC.BT[type].spacing, per = Math.max(1, Math.floor(LANE_W / sp)), rows = Math.ceil(n / per);
    return (rows - 1) * (sp + rowExtra(fieldLod(), type)) + figSize(fieldLod(), type) * 0.55 + 6;
  }

  // ghost hand: shows the swap gesture (from the first block to its neighbour), on the first line-up
  function drawHand() {
    var a = line.hintFrom, b = line.hintTo;
    if (!line.slots[a]) {
      a = -1;
      for (var l = 0; l < 3; l++) if (line.slots[l]) { a = l; break; }
      if (a < 0) return;
      b = a < 2 ? a + 1 : a - 1;
    }
    ghostHand(LANE_X[a], FIELD_P + 22, LANE_X[b], FIELD_P + 22, line.hintT);
  }
  // a ghost hand moving from (x0, y0) to (x1, y1) with a dashed guide, looping every 1.8 s
  function ghostHand(x0, y0, x1, y1, t) {
    var T = 1.8, k = (t % T) / T;
    var m = k < 0.15 ? 0 : k > 0.75 ? 1 : (k - 0.15) / 0.6;
    m = m * m * (3 - 2 * m);
    var x = x0 + (x1 - x0) * m, y = y0 + (y1 - y0) * m;
    ctx.globalAlpha = k > 0.85 ? (1 - k) / 0.15 : 0.9;
    ctx.strokeStyle = COLORS.ink;
    ctx.lineWidth = 2;
    ctx.setLineDash([4, 4]);
    ctx.beginPath(); ctx.moveTo(x0, y0 - 30); ctx.lineTo(x1, y1 - 30); ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = COLORS.paper;
    ctx.strokeStyle = COLORS.ink;
    ctx.lineWidth = 2;
    roundRect(x - 5, y - 6, 10, 22, 5, true); ctx.fill(); ctx.stroke();
    roundRect(x - 11, y + 10, 24, 22, 8, true); ctx.fill(); ctx.stroke();
    ctx.lineWidth = 0.8; ctx.beginPath(); ctx.moveTo(x - 6, y + 16); ctx.lineTo(x - 6, y + 26); ctx.moveTo(x + 1, y + 16); ctx.lineTo(x + 1, y + 26); ctx.stroke();
    ctx.globalAlpha = 1;
  }

  // ---------- battle overlays ----------
  function reserveLabel() {
    var R = bt.reserve;
    if (R.state === 0) return 'RESERVE · empty';
    if (R.state === 1) return 'RESERVE · ' + typeName(R.type) + ' ' + R.n;
    if (R.state === 2) return R.auto ? 'RESERVE goes in by itself' : 'RESERVE on the way';
    return 'RESERVE sent';
  }
  function drawBattleMarks() {
    var midY = (FIELD_E + FIELD_P) / 2 + 6, R = bt.reserve;
    for (var l = 0; l < 3; l++) {
      var done = bt.laneDone[l];
      if (done >= 0) {
        var stT = battle.stampT ? battle.stampT[l] : 9, sk = reduceMotion ? 1 : Math.min(1, stT / 0.18);
        if (sk < 1) {
          ctx.save(); ctx.globalAlpha = sk;
          ctx.translate(LANE_X[l], midY - 6); ctx.scale(1 + (1 - sk) * 0.7, 1 + (1 - sk) * 0.7); ctx.translate(-LANE_X[l], -(midY - 6));
          drawFlag(LANE_X[l], midY - 6, done);
          ctx.restore();
        } else drawFlag(LANE_X[l], midY - 6, done);
        continue;
      }
      var LU = bt.lineup ? bt.lineup[0] : null;
      var me = { f: LU && bt.laneHad[0][l] ? LU.front[l] : null, r: LU ? LU.rear[l] : null };
      var hs = bt.hold[1][l] > 0 ? 1 : bt.hold[0][l] > 0 ? 0 : -1;
      if (hs >= 0) {
        if (bt.t >= bt.hold[hs][l]) continue;
        // an OPEN block (theirs red, ours green): a countdown ring while it holds its ground
        var left = 1 - bt.t / bt.hold[hs][l], x = LANE_X[l], y = midY - 8, r = 17, oc = hs ? COLORS.bad : COLORS.good;
        drawMatchup('open', x, y, 34, 1);
        ctx.beginPath(); ctx.arc(x, y, r + 7, -Math.PI / 2, -Math.PI / 2 + left * Math.PI * 2);
        ctx.lineWidth = 3; ctx.strokeStyle = oc; ctx.stroke();
        ctx.fillStyle = oc; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = font(20, 'num');
        ctx.fillText(String(Math.ceil((bt.hold[hs][l] - bt.t) * PACE)), x, y + 1);
        labelPlate([MATCH_SC.open], x, y + 36, 17, oc, 'sc');
        continue;
      }
      var marks = laneMarks(l, me);
      if (marks.main === 'open' || marks.main === 'none') continue;
      drawLaneMarks(marks, LANE_X[l], midY, 22, 0.35, false);
    }
    // a second line stepping up: a short forward arrow in its lane
    for (var ui = 0; ui < battle.ups.length; ui++) {
      var U0 = battle.ups[ui];
      if (U0.t > 0.9) continue;
      var ua = U0.t < 0.15 ? U0.t / 0.15 : (0.9 - U0.t) / 0.75, uy = U0.side ? FIELD_E - 40 : FIELD_P + 40;
      ART.arrow(ctx, LANE_X[U0.lane], uy + (U0.side ? 1 : -1) * U0.t * 20, 34, { angle: U0.side ? Math.PI / 2 : -Math.PI / 2, color: U0.side ? COLORS.bad : COLORS.good, alpha: 0.8 * ua });
    }
    // their reserve: its lane is marked with a flag and a drum 1 s before it arrives from the top edge
    var ER = bt.eres;
    if (ER.state === 2 || (ER.state === 3 && battle.eresT < 2.2)) {
      var fa = ER.state === 2 ? 0.6 + 0.4 * Math.sin(screenTime * 12) : Math.max(0, 1 - (battle.eresT - 1.2));
      ctx.globalAlpha = fa;
      ART.flag(ctx, LANE_X[ER.lane] + LANE_W / 2 - 8, FIELD_E - 62, 34, { side: 1, frame: Math.floor(screenTime * 3) % 2 });
      ctx.globalAlpha = 1;
    }
    // the reserve running to its lane: a short arrow from the box
    if (battle.res && R.state === 2) {
      var k = Math.min(1, (bt.t - R.commitT) / 1.5), x1 = LANE_X[R.lane], y0 = RES_TOP - 4, y1 = FIELD_P + 6;
      var dx = x1 - MID, dy = y1 - y0, d = Math.sqrt(dx * dx + dy * dy) || 1;
      ART.arrow(ctx, (MID + x1) / 2, (y0 + y1) / 2, d, { angle: Math.atan2(dy, dx), color: COLORS.good, alpha: 0.85 * (1 - k * 0.6) });
    }
    var captionOn = battle.caption && battle.flanks.length && battle.flanks[0].t < FLANK_ARROW_T;
    if (captionOn) {
      ctx.globalAlpha = Math.min(1, (FLANK_ARROW_T - battle.flanks[0].t) / 0.4);
      paperBox(20, H - 50, W - 40, 38, { stroke: COLORS.good, lw: 1.5 });
      ctx.fillStyle = COLORS.good;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      fitText('Flank won! On to the centre', MID, H - 30, W - 56, 21, 'sc', 13);
      ctx.globalAlpha = 1;
    } else if (battle.resHint && R.state === 1 && !bt.over) {
      // first reserve battle: the one gesture, shown once
      ghostHand(MID, RES_TOP + 30, MID, FIELD_P - 10, battle.t);
      paperBox(20, H - 50, W - 40, 38, { lw: 1.5 });
      ctx.fillStyle = COLORS.ink;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      fitText('Swipe up to send your reserve', MID, H - 30, W - 56, 19, 'it', 12);
    }
    if (bt.over && battle.endT >= RESULT_AT) drawResultSheet();
  }

  // ---------- the battle report ----------
  // One row per troop type of ours that fought: [icon] Infantry   36 → 25   lost 11   5 return
  // (the last column only after a won battle). Lining numerals. Returns the height used.
  var REP_ROW = 25;
  function drawReportRows(R, x, y, w, opts) {
    opts = opts || {};
    var rows = R.rows.filter(function (r) { return r.start > 0; }), i, cy;
    for (i = 0; i < rows.length; i++) {
      var r = rows[i], st = styleOf(r.type);
      cy = y + i * REP_ROW + REP_ROW / 2;
      if (i) { ctx.fillStyle = 'rgba(43,33,24,0.12)'; ctx.fillRect(x + 4, y + i * REP_ROW, w - 8, 1); }
      drawBadge(r.type, x + 12, cy, 21);
      ctx.textBaseline = 'middle'; ctx.textAlign = 'left'; ctx.fillStyle = st.onLight;
      fitText(typeName(r.type), x + 27, cy + 1, 66, 16, 'sc', 11);
      ctx.textAlign = 'right'; ctx.fillStyle = COLORS.ink;
      fitText(r.start + ' \u2192 ' + r.now, x + w * 0.56, cy + 1, w * 0.56 - 96, 18, 'num', 12);
      ctx.textAlign = 'left'; ctx.fillStyle = r.lost ? COLORS.bad : COLORS.muted;
      fitText('lost ' + r.lost, x + w * 0.56 + 10, cy + 1, w * 0.22, 16, 'num', 11);
      if (R.won && !opts.noBack) {
        ctx.textAlign = 'right'; ctx.fillStyle = r.back ? COLORS.good : COLORS.muted;
        fitText(r.back ? r.back + ' return' : '\u2014', x + w - 2, cy + 1, w * 0.22 - 6, 16, 'num', 11);
      }
    }
    if (R.mil && R.mil.start) {
      // the militia: counted apart, no stragglers, home after this battle
      cy = y + rows.length * REP_ROW + REP_ROW / 2;
      ctx.fillStyle = 'rgba(43,33,24,0.12)'; ctx.fillRect(x + 4, y + rows.length * REP_ROW, w - 8, 1);
      drawBadge('inf', x + 12, cy, 21); militiaDot(x + 20, cy - 8, 4);
      ctx.textBaseline = 'middle'; ctx.textAlign = 'left'; ctx.fillStyle = styleOf('inf').onLight;
      fitText('Militia', x + 27, cy + 1, 66, 16, 'sc', 11);
      ctx.textAlign = 'right'; ctx.fillStyle = COLORS.ink;
      fitText(R.mil.start + ' \u2192 ' + R.mil.now, x + w * 0.56, cy + 1, w * 0.56 - 96, 18, 'num', 12);
      ctx.textAlign = 'left'; ctx.fillStyle = R.mil.lost ? COLORS.bad : COLORS.muted;
      fitText('lost ' + R.mil.lost, x + w * 0.56 + 10, cy + 1, w * 0.22, 16, 'num', 11);
      ctx.textAlign = 'right'; ctx.fillStyle = COLORS.muted;
      fitText('go home', x + w - 2, cy + 1, w * 0.22 - 6, 16, 'it', 11);
      return (rows.length + 1) * REP_ROW;
    }
    return rows.length * REP_ROW;
  }
  function repRowCount(R) { return R.rows.filter(function (r) { return r.start > 0; }).length + (R.mil && R.mil.start ? 1 : 0); }
  // the mark on a militia soldier (the art kit's when it has one): a hat-band dot
  function militiaDot(x, y, r, fig) {
    // fig: the figure size when marking a soldier (the art kit's hourglass reads from 12 px; smaller figures get the dot)
    var sz = fig || r * 4.5;
    if (ART && typeof ART.militiaMark === 'function' && sz >= 12) { try { ART.militiaMark(ctx, x, y, sz, { color: COLORS.ink, bg: COLORS.paper }); return; } catch (err) { /* fall back */ } }
    ctx.fillStyle = COLORS.paper; ctx.beginPath(); ctx.arc(x, y, r + 1, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = COLORS.good; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  }
  function theirLineText(R) { return 'Their ' + R.enemyStart + ': ' + (R.enemyLeft ? R.enemyLeft + ' still stand' : 'all down'); }
  // the reason line, on one line or two (split at the comma, else the middle space)
  function reasonLines(text, maxW, size) {
    if (!text) return [];
    ctx.font = font(size, 'it');
    if (ctx.measureText(text).width <= maxW) return [text];
    var cut = text.indexOf(', ');
    if (cut < 0) { var mid = text.length / 2, sp = -1; for (var ci = 0; ci < text.length; ci++) if (text[ci] === ' ' && (sp < 0 || Math.abs(ci - mid) < Math.abs(sp - mid))) sp = ci; cut = sp; }
    else cut += 1;
    var two = cut > 0 ? [text.slice(0, cut).trim(), text.slice(cut).trim()] : [text];
    // halves still too wide (a narrow screen): wrap at this size instead (three lines, never squeezed below it)
    for (var hi = 0; hi < two.length; hi++) if (ctx.measureText(two[hi]).width > maxW) return wrapText(text, maxW, size, 'it');
    return two;
  }
  // the result sheet after every battle: title, the report rows, their line, the reason, and the button on
  function drawResultSheet() {
    var won = bt.winner === 0, R = battle.report;
    if (!R) return;
    if (run.quick) { drawQuickResult(); return; }
    var a = Math.min(1, (battle.endT - RESULT_AT) / 0.2);
    var nRows = repRowCount(R);
    var rl = reasonLines(battle.reason, W - 60, 17);
    var pw = W - 28, px = 14, ph = 46 + nRows * REP_ROW + 8 + 24 + rl.length * 20 + 10 + 50 + 14;
    var py = Math.max(HUD_H + 6 + topExtra, Math.min((FIELD_E + FIELD_P) / 2 - ph / 2, regroupY() - 70 - ph));
    if (!battle.stamped) { battle.stamped = true; sfx(won ? 'stamp' : 'thud'); }
    var rk = reduceMotion ? 1 : Math.min(1, (battle.endT - RESULT_AT) / 0.16), rsc = 1 + (1 - rk) * 0.08;
    ctx.save();
    ctx.translate(MID, py + ph / 2); ctx.scale(rsc, rsc); ctx.translate(-MID, -(py + ph / 2));
    ctx.globalAlpha = a;
    paperBox(px, py, pw, ph, { lw: 2, double: true });
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = font(30, 'sc'); ctx.fillStyle = won ? COLORS.good : COLORS.bad;
    ctx.fillText(won ? stageWord() + ' won!' : 'Overrun!', MID, py + 25);
    var y = py + 46;
    // the figures count down from "started" as the sheet comes in
    drawReportRows(R, px + 14, y, pw - 28);
    y += nRows * REP_ROW + 8;
    ctx.fillStyle = 'rgba(43,33,24,0.3)'; ctx.fillRect(px + 18, y - 4, pw - 36, 1);
    ctx.textAlign = 'center'; ctx.fillStyle = COLORS.enemy;
    fitText(theirLineText(R), MID, y + 10, pw - 30, 16, 'num', 11);
    y += 24;
    ctx.fillStyle = COLORS.ink;
    for (var ri = 0; ri < rl.length; ri++) fitText(rl[ri], MID, y + 9 + ri * 20, pw - 30, 17, 'it', 12);
    y += rl.length * 20 + 10;
    ctx.restore();
    ctx.globalAlpha = 1;
    // taps are taken from RESULT_END on; the bar shows the time left before it marches on by itself
    var ready = battle.endT >= RESULT_END, bw = 200, bx = MID - bw / 2, by = py + ph - 62;
    ctx.globalAlpha = a * (ready ? 1 : 0.5);
    button(bx, by, bw, 48, won ? 'March on' : 'Continue', 20, ready ? { kind: 'onward' } : null, { fill: ready ? (won ? COLORS.good : COLORS.ink) : COLORS.disabled });
    if (ready) {
      var left = Math.max(0, 1 - (battle.endT - RESULT_END) / (REPORT_WAIT - RESULT_END));
      ctx.fillStyle = 'rgba(241,230,207,0.8)'; ctx.fillRect(bx + 20, by + 48 - 10, (bw - 40) * left, 2.5);
    }
    ctx.globalAlpha = 1;
    battle.sheet = { y: py, h: ph };
  }

  // "Stage N of M: <name>" for BANNER_TIME s at stage start, just under the HUD: above the first gate
  // pair (which starts at H - 514 >= 126) and clear of every later pair, so it never covers a gate label.
  function drawStageBanner() {
    if (screen !== 'run' || stageBannerT >= BANNER_TIME) return;
    var fade = BANNER_TIME - stageBannerT;
    ctx.globalAlpha = Math.max(0, Math.min(1, fade / 0.3));
    var bh = 28, by = HUD_H + 1;
    paperBox(ROAD_L + 2, by, ROAD_R - ROAD_L - 4, bh, { lw: 1.5 });
    ctx.fillStyle = COLORS.ink;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    var fogN = !run.fog[0] || !run.fog[1] || !run.fog[2] ? ' · ' + enemyTotal(run.stageIndex) + ' men' : '';
    fitText(run.quick ? 'Skirmish: ' + DATA.stages[0].name + fogN : (tutorial() ? 'Street ' : '') + (run.stageIndex + 1) + ' of ' + DATA.stages.length + ': ' + DATA.stages[run.stageIndex].name + fogN,
      MID, by + bh / 2 + 2, ROAD_R - ROAD_L - 16, 19, false, 12);
    ctx.globalAlpha = 1;
  }

  // street 1, the first signs: one caption, once per session
  function drawSteerCaption() {
    if (screen !== 'run' || !(run.steerT >= 0.3)) return;
    var t = run.steerT - 0.3, a = t < 0.25 ? t / 0.25 : t > 2.7 ? Math.max(0, (3.1 - t) / 0.4) : 1;
    ctx.globalAlpha = a;
    var y = HUD_H + 50, w = 250;
    paperBox(MID - w / 2, y - 16, w, 32, { stroke: COLORS.ochre, lw: 2 });
    ctx.fillStyle = COLORS.ink; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    fitText('Steer under a sign to recruit', MID, y + 1, w - 20, 19, 'it', 12);
    ctx.globalAlpha = 1;
  }

  // the one caption a campaign has: its new gate kind, the first time one comes into view
  function drawKindCaption() {
    var K = run && run.kindCap;
    if (screen !== 'run' || !K || !DATA.gateKinds[K.kind]) return;
    var t = K.t, a = t < 0.25 ? t / 0.25 : t > 3.6 ? Math.max(0, (4 - t) / 0.4) : 1;
    ctx.globalAlpha = a;
    var y = HUD_H + 50, w = W - 30;
    paperBox(MID - w / 2, y - 18, w, 36, { stroke: COLORS.ochre, lw: 2 });
    kindIcon(K.kind, MID - w / 2 + 20, y, 22, COLORS.ink, COLORS.paper);
    ctx.fillStyle = COLORS.ink; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    fitText(DATA.gateKinds[K.kind].caption, MID + 14, y + 1, w - 54, 18, 'it', floorText(11));
    ctx.globalAlpha = 1;
  }

  // ---------- sheets that may not fit ----------
  // Every sheet follows one rule: measure the content each frame it is laid out; if it does not fit, tighten it
  // (each sheet's own levels: paddings first, then text, never below MIN_TEXT / MIN_TITLE CSS px); if it still does
  // not fit, the content scrolls by drag inside its view, with a fade and a chevron at the edge that has more.
  // A touch that moves more than DRAG_SLOP CSS px is a drag: it never taps anything.
  var MIN_TEXT = 11, MIN_TITLE = 15, DRAG_SLOP = 8;
  function cssToLogical(px) { return px * W / cssW; }
  function floorText(size) { return Math.max(size, cssToLogical(MIN_TEXT)); }   // a logical size that is at least 11 CSS px
  var views = {}, activeView = null;
  function resetView(key) { if (views[key]) views[key].y = 0; }
  // begins a view: clips to [top, bot] and shifts by its scroll; returns the view (view.on: it scrolls)
  function scrollBegin(key, top, bot, contentH, bg) {
    var v = views[key];
    if (!v) v = views[key] = { key: key, y: 0 };
    v.top = top; v.bot = bot; v.contentH = contentH; v.bg = bg || COLORS.paper; v.screen = screen;
    v.max = Math.max(0, Math.ceil(contentH - (bot - top)));
    v.y = Math.max(0, Math.min(v.max, v.y));
    v.on = v.max > 0;
    v.hb0 = hitboxes.length;
    activeView = v;
    ctx.save();
    if (v.on) { ctx.beginPath(); ctx.rect(0, top, W, bot - top); ctx.clip(); ctx.translate(0, -v.y); }
    return v;
  }
  function scrollEnd(v) {
    ctx.restore();
    if (!v.on) return;
    // this view's hitboxes move with the content; the parts outside the view are dropped
    for (var i = hitboxes.length - 1; i >= v.hb0; i--) {
      var b = hitboxes[i], y0 = Math.max(v.top, b.y - v.y), y1 = Math.min(v.bot, b.y + b.h - v.y);
      if (y1 - y0 < 10) hitboxes.splice(i, 1); else { b.y = y0; b.h = y1 - y0; }
    }
    if (v.noCue) { v.noCue = false; return; }
    scrollCue(v);
  }
  // "more below" (and "more above"): a fade into the sheet's paper and a small chevron
  function scrollCue(v) {
    var fade = 34;
    function band(y0, y1, down) {
      var g = ctx.createLinearGradient(0, y0, 0, y1);
      var c = v.bg, rgb = c.length === 7 ? [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)] : [247, 239, 220];
      var s = 'rgba(' + rgb.join(',') + ',';
      g.addColorStop(down ? 0 : 1, s + '0)'); g.addColorStop(down ? 1 : 0, s + '0.96)');
      ctx.fillStyle = g; ctx.fillRect(0, y0, W, y1 - y0);
    }
    function chevron(cy, down) {
      var s = 7;
      ctx.beginPath(); ctx.arc(MID, cy, 13, 0, Math.PI * 2); ctx.fillStyle = COLORS.ink; ctx.fill();
      ctx.beginPath();
      ctx.moveTo(MID - s, cy - (down ? 3 : -3)); ctx.lineTo(MID, cy + (down ? 4 : -4)); ctx.lineTo(MID + s, cy - (down ? 3 : -3));
      ctx.lineWidth = 2.5; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.strokeStyle = COLORS.bg; ctx.stroke(); ctx.lineCap = 'butt';
    }
    ctx.save();
    ctx.beginPath(); ctx.rect(0, v.top, W, v.bot - v.top); ctx.clip();
    if (v.y > 1) { band(v.top, v.top + fade * 0.6, false); }
    if (v.y < v.max - 1) { band(v.bot - fade, v.bot, true); chevron(v.bot - 16, true); }
    ctx.restore();
  }
  // the view under a finger on the current screen (the last one drawn takes the touch), or null
  function viewAt(pt) {
    var v = activeView;
    return v && v.on && v.screen === screen && pt.y >= v.top && pt.y <= v.bot ? v : null;
  }

  function dim() {
    ctx.fillStyle = 'rgba(43,33,24,0.55)';
    ctx.fillRect(0, 0, W, H);
  }

  function sheet(x, y, w, h) {
    ART.paper(ctx, x, y, w, { h: h, dpr: devScale(), seed: 6 });
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = COLORS.ink;
    ctx.strokeRect(x + 1.25, y + 1.25, w - 2.5, h - 2.5);
    ctx.lineWidth = 0.8;
    ctx.strokeRect(x + 6, y + 6, w - 12, h - 12);
  }

  function drawPanel(lines, footer, extra, footerAction) {
    // lines: [{ text, size, bold, color } | { army, size }]
    // extra (optional): drawn between the lines and the footer: a function (x, y, w) using EXTRA_H of height
    var pw = 320, lineGap = 12;
    var total = 0, i;
    for (i = 0; i < lines.length; i++) total += (lines[i].army ? lines[i].size * 1.4 : lines[i].size) + lineGap;
    var ph = total + 90 + (extra ? EXTRA_H : 0);
    var px = (W - pw) / 2, py = (H - ph) / 2;
    dim();
    sheet(px, py, pw, ph);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    var y = py + 28;
    for (i = 0; i < lines.length; i++) {
      var L = lines[i];
      if (L.army) {
        armyRow(L.army, W / 2, y + L.size * 0.7, L.size, COLORS.ink);
        y += L.size * 1.4 + lineGap;
        continue;
      }
      ctx.fillStyle = L.color || COLORS.ink;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      fitText(L.text, W / 2, y + L.size / 2 + 1, pw - 28, L.size, L.size >= 30 ? 'sc' : (L.style || L.bold), 10);
      y += L.size + lineGap;
    }
    if (extra) extra(px + 20, y + 4, pw - 40);
    if (footer) button(px + 40, py + ph - 62, pw - 80, footerAction ? 48 : 44, footer, 18, footerAction || null);
  }
  var EXTRA_H = 64;

  // Victory: the final stage's lesson as an optional read (no bonus), above the play-again control.
  function victoryExtra(x, y, w) {
    var c = run.victoryCrier;
    if (!c) return;
    if (!crierDone(c)) {
      button(x, y, w, 48, 'Read the Town Crier', 18, { kind: 'crier' }, { fill: styleOf(QUIZ_UNIT).fill });
      return;
    }
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = COLORS.muted;
    fitText(c.quiz ? (c.correct ? 'Town Crier read: right answer' : 'Town Crier read: answered')
                   : 'Town Crier read', x + w / 2, y + 24, w, 16, true, 11);
  }

  // Victory: a sheet worth keeping: every street with its seal, who stands (by type), one summary line.
  function drawVictory() {
    var S = run.streets, nS = DATA.stages.length, rowH = 27, i;
    var stand = LOGIC.armyTotal(run.army), raised = run.gathered;
    var pw = W - 24, px = 12;
    // measured rows: a street name that will not fit beside its "lost N, M back" at the text floor takes two lines
    var nameF = 18, nameMin = floorText(12), lostF = floorText(15), rows = [], rowsH = 0;
    for (i = 0; i < nS; i++) {
      var st0 = null;
      for (var s0 = 0; s0 < S.length; s0++) if (S[s0].stage === i) st0 = S[s0];
      var nm = st0 ? st0.name : DATA.stages[i].name, lt = st0 ? 'lost ' + (st0.lost || 0) + (st0.back ? ', ' + st0.back + ' back' : '') : '';
      ctx.font = font(lostF, 'num'); var ltW = lt ? ctx.measureText(lt).width : 0;
      ctx.font = font(nameMin, false); var nmW = ctx.measureText(nm).width;
      var two = lt && nmW + ltW + 12 > pw - 84;
      rows.push({ st: st0, name: nm, lost: lt, two: two, y: rowsH, h: two ? Math.round(nameMin * 1.25 + lostF * 1.25 + 8) : rowH });
      rowsH += rows[i].h;
    }
    var ph = 30 + 44 + 26 + rowsH + 12 + 34 + 30 + (run.returned ? 20 : 0) + (run.victoryCrier ? 56 : 0) + 64 + 46;
    var py = Math.max(8, (H - ph) / 2);
    var k = reduceMotion ? 1 : Math.min(1, screenTime / 0.22), sc = 1 + (1 - k) * 0.06;
    dim();
    var view = scrollBegin('victory', 0, H, ph + 16, COLORS.paper);
    ctx.save();
    ctx.globalAlpha = Math.min(1, k * 1.5);
    ctx.translate(MID, py + ph / 2); ctx.scale(sc, sc); ctx.translate(-MID, -(py + ph / 2));
    sheet(px, py, pw, ph);
    var y = py + 40;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = COLORS.good; ctx.font = font(40, 'sc');
    ctx.fillText('Victory!', MID, y);
    y += 32;
    ctx.fillStyle = COLORS.ink;
    fitText((DATA.campaign && DATA.campaign.heldLine || 'Williamsburg is held') + ': all ' + nS + ' ' + stageWord().toLowerCase() + 's won', MID, y, pw - 30, 18, 'it', 12);
    y += 12;
    doubleRule(px + 18, px + pw - 18, y);
    y += 22;
    for (i = 0; i < nS; i++) {
      var Rw = rows[i], st = Rw.st, ry = y + Rw.y + (Rw.two ? nameMin * 0.7 + 4 : rowH / 2);
      var sk = Math.max(0, Math.min(1, (screenTime - 0.25 - i * 0.12) / 0.15));
      if (reduceMotion) sk = 1;
      ctx.fillStyle = COLORS.muted; ctx.textAlign = 'right'; ctx.font = font(15, 'num');
      ctx.fillText(String(i + 1), px + 30, ry + 1);
      if (st && sk > 0) {
        ctx.save(); ctx.globalAlpha = sk;
        drawMatchup('good', px + 48, ry, 18 * (1 + (1 - sk) * 0.5), 1);
        ctx.restore();
      }
      ctx.globalAlpha = 1;
      ctx.textAlign = 'left'; ctx.fillStyle = COLORS.ink;
      ctx.font = font(lostF, 'num');
      var lw0 = Rw.lost && !Rw.two ? ctx.measureText(Rw.lost).width + 12 : 0;
      fitText(Rw.name, px + 66, ry + 1, pw - 84 - lw0, nameF, false, nameMin);
      if (Rw.lost) {
        ctx.fillStyle = COLORS.muted;
        if (Rw.two) { ctx.textAlign = 'left'; fitText(Rw.lost, px + 66, ry + nameMin * 0.6 + lostF * 0.75 + 4, pw - 84, lostF, 'num', lostF); }
        else { ctx.textAlign = 'right'; fitText(Rw.lost, px + pw - 18, ry + 1, lw0, lostF, 'num', lostF); }
      }
      if (i < nS - 1) { ctx.fillStyle = 'rgba(43,33,24,0.15)'; ctx.fillRect(px + 22, y + Rw.y + Rw.h, pw - 44, 1); }
    }
    y += rowsH + 12;
    doubleRule(px + 18, px + pw - 18, y - 6);
    armyRow(run.army, MID, y + 18, 19, null);
    y += 40;
    ctx.fillStyle = COLORS.ink; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    runTotals(MID, y, pw - 30, raised, stand);
    y += run.returned ? 44 : 24;
    ctx.restore();
    if (run.victoryCrier) { victoryExtra(px + 30, y, pw - 60); y += 56; }
    // a first win (not a dev start) gives the pick of one upgrade to keep; then the map
    var pickNow = !run.dev && !progress.picked[curCamp] && upgradesLeft().length > 0;
    if (DATA.campaign && DATA.campaign.finale) button(px + 30, y, pw - 60, 48, 'The war is won', 18, { kind: 'ending' }, { fill: COLORS.good });
    else if (pickNow) button(px + 30, y, pw - 60, 48, 'Choose an upgrade to keep', 18, { kind: 'pick' }, { fill: COLORS.good });
    else button(px + 30, y, pw - 60, 48, 'Campaign map', 18, { kind: 'map' }, { fill: COLORS.enemy });
    if (run.dev) { ctx.fillStyle = COLORS.enemy; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; fitText('Dev start: this win is not saved', MID, y + 62, pw - 30, floorText(13), 'it', floorText(11)); }
    else button(px + 70, y + 54, pw - 140, 40, 'Play again', 14, { kind: 'again' }, { fill: COLORS.muted });
    scrollEnd(view);
  }

  // the run in three figures: raised (start + gates + quiz), fell for good (lost minus stragglers, and scouts), standing
  // (fell = lost in battle minus the stragglers who came back, plus scouts; raised is never less than the two)
  function runTotals(cx, cy, maxW, raised, stand) {
    var fell = run.fell + (run.scouted || 0);
    raised = Math.max(raised, stand + fell);
    ctx.fillStyle = COLORS.ink; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    fitText('Raised ' + raised + ' \u00b7 fell ' + fell + ' \u00b7 ' + stand + ' stand', cx, cy, maxW, 17, 'num', 11);
    if (run.returned) { ctx.fillStyle = COLORS.good; fitText('Stragglers who came back: ' + run.returned, cx, cy + 20, maxW, 15, 'num', 11); }
  }

  // Defeated: the last battle's report, then the run totals
  function drawDefeat() {
    var st = DATA.stages[run.stageIndex], lb = run.lastBattle || {}, R = lb.report;
    var dmg = damageLines(lb.kills);
    var nRows = R ? repRowCount(R) : 0;
    var pw = W - 28, px = 14, ph = (tutorial() ? 0 : 20) + 60 + 26 + 22 + nRows * REP_ROW + 30 + dmg.lines.length * 22 + (dmg.tip ? 26 : 0) + 34 + (run.returned ? 20 : 0) + 70;
    var py = Math.max(8, (H - ph) / 2);
    dim();
    var view = scrollBegin('defeat', 0, H, ph + 16, COLORS.paper);
    sheet(px, py, pw, ph);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = COLORS.enemy; ctx.font = font(38, 'sc');
    ctx.fillText('Defeated', MID, py + 34);
    var y = py + 66;
    ctx.fillStyle = COLORS.ink;
    fitText('Fell at ' + stageWord().toLowerCase() + ' ' + (run.stageIndex + 1) + ' of ' + DATA.stages.length + ': ' + st.name, MID, y, pw - 30, 17, false, 11);
    y += 24;
    doubleRule(px + 18, px + pw - 18, y - 6);
    ctx.fillStyle = COLORS.muted; ctx.font = font(14, 'it'); ctx.fillText('The last battle', MID, y + 10);
    y += 22;
    if (R) { drawReportRows(R, px + 16, y, pw - 32, { noBack: true }); y += nRows * REP_ROW; ctx.textAlign = 'center'; ctx.fillStyle = COLORS.enemy; fitText(theirLineText(R), MID, y + 14, pw - 30, 16, 'num', 11); }
    y += 30;
    for (var di = 0; di < dmg.lines.length; di++) { ctx.fillStyle = COLORS.bad; ctx.textAlign = 'center'; fitText(dmg.lines[di], MID, y + 9, pw - 30, 16, false, 11); y += 22; }
    if (dmg.tip) { ctx.fillStyle = COLORS.good; ctx.textAlign = 'center'; fitText(dmg.tip, MID, y + 10, pw - 30, 16, false, 11); y += 26; }
    doubleRule(px + 18, px + pw - 18, y);
    runTotals(MID, y + 20, pw - 30, run.gathered, 0);
    button(px + 40, py + ph - 62, pw - 80, 48, tutorial() && !run.dev ? 'Tap to march again' : 'Back to the campaign map', 18, null);
    if (!tutorial()) { ctx.fillStyle = COLORS.muted; ctx.textAlign = 'center'; fitText('Nothing is lost: march again from the map', MID, py + ph - 76, pw - 30, floorText(13), 'it', floorText(11)); }
    scrollEnd(view);
  }

  // ---------- Town Crier ----------
  // One layout per lesson, computed up front for BOTH states: the footer area always reserves room for
  // the longest result line(s) plus the continue button, so nothing above it moves or changes size when
  // the player answers. Unanswered, the same footer holds the Skip row. Sizes shrink in this order:
  // title first, then spacing, then (last resort) question/option text; body never below 16.
  var CRIER_SPACING = [
    { band: 30, afterBand: 10, afterTitle: 8, afterBody: 12, rule: 12, afterQ: 8, optGap: 8, optPad: 18, optMin: 48, footGap: 10, btn: 48,
      lhTitle: 1.2, lhBody: 1.35, lhQ: 1.3, lhOpt: 1.25, lhRes: 1.25 },
    { band: 28, afterBand: 8, afterTitle: 6, afterBody: 8, rule: 8, afterQ: 6, optGap: 6, optPad: 12, optMin: 44, footGap: 6, btn: 44,
      lhTitle: 1.15, lhBody: 1.3, lhQ: 1.22, lhOpt: 1.2, lhRes: 1.2 }
  ];
  var CRIER_SIZES = [
    { title: 24, body: 18, q: 18, opt: 17, res: 18, sp: 0 },
    { title: 20, body: 17, q: 17, opt: 17, res: 17, sp: 0 },
    { title: 20, body: 16, q: 16, opt: 16, res: 16, sp: 0 },
    { title: 18, body: 16, q: 16, opt: 16, res: 16, sp: 1 },
    { title: 16, body: 16, q: 16, opt: 16, res: 16, sp: 1 },
    { title: 16, body: 16, q: 16, opt: 16, res: 15, sp: 1 },
    { title: 16, body: 16, q: 15, opt: 15, res: 15, sp: 1 },
    { title: 16, body: 16, q: 14, opt: 14, res: 14, sp: 1 }
  ];
  var CRIER_MARGIN = 6, CRIER_PAD = 14;

  // All y values are offsets from the top of the sheet's content box.
  function layoutCrier(s, textW) {
    var sp = CRIER_SPACING[s.sp];
    var L = { s: s, sp: sp, textW: textW };
    var q = crier.quiz;
    L.titleLH = Math.round(s.title * sp.lhTitle);
    L.bodyLH = Math.round(s.body * sp.lhBody);
    L.title = wrapText(crier.lesson.title, textW, s.title, true);
    L.body = wrapText(crier.lesson.body, textW, s.body, false);
    var y = sp.band + sp.afterBand;
    L.reportLH = Math.round((s.body - 1) * sp.lhBody);
    L.report = crier.report ? wrapText(crier.report, textW, s.body - 1, 'it') : [];
    L.reportY = y;
    if (L.report.length) y += L.report.length * L.reportLH + sp.afterTitle + 4;
    L.titleY = y;
    y += L.title.length * L.titleLH + sp.afterTitle;
    L.bodyY = y;
    y += L.body.length * L.bodyLH + sp.afterBody;
    L.opts = [];
    L.footH = sp.btn;
    if (q) {
      L.ruleY = y;
      y += 2 + sp.rule;
      L.qLH = Math.round(s.q * sp.lhQ);
      L.q = wrapText(q.question, textW, s.q, true);
      L.qY = y;
      y += L.q.length * L.qLH + sp.afterQ;
      L.optLH = Math.round(s.opt * sp.lhOpt);
      for (var i = 0; i < q.options.length; i++) {
        var lines = wrapText(String(q.options[i]), textW - 24 - 34, s.opt, false);
        var oh = Math.max(sp.optMin, lines.length * L.optLH + sp.optPad);
        L.opts.push({ lines: lines, y: y, h: oh });
        y += oh + sp.optGap;
      }
      // reserve the longer of the two possible result messages (the right one with the full bonus)
      L.resLH = Math.round(s.res * sp.lhRes);
      var nRes = Math.max(wrapText(resultText(true), textW, s.res, true).length,
                          wrapText(resultText(false), textW, s.res, true).length);
      L.footH = nRes * L.resLH + sp.footGap + sp.btn;
    }
    L.footY = y;
    L.h = y + L.footH;
    return L;
  }

  function resultText(correct) {
    var q = crier.quiz;
    if (correct === undefined) correct = crier.correct;
    if (correct) {
      if (crier.mode === 'victory') return 'Right!';   // no bonus on the Victory screen
      var n = crier.answered >= 0 ? crier.bonus : quizBonus();
      if (crier.answered >= 0 && n <= 0) return 'Right! (Army is full at 999.)';
      return 'Right! +' + n + ' ' + typeName(QUIZ_UNIT).toLowerCase() + ' join.';
    }
    return 'Wrong. The answer is: ' + String(q.options[q.answerIndex]);
  }

  function crierLayout() {
    var textW = W - CRIER_MARGIN * 2 - CRIER_PAD * 2;
    if (crier.layout && crier.layout.H === H && crier.layout.textW === textW && crier.layout.cssW === cssW) return crier.layout;
    var maxH = H - CRIER_MARGIN * 2 - CRIER_PAD * 2;
    var L = null;
    for (var i = 0; i < CRIER_SIZES.length; i++) {
      // every size at least MIN_TEXT CSS px (on a narrow screen the levels bottom out sooner)
      var S0 = CRIER_SIZES[i], S1 = {};
      for (var k in S0) S1[k] = k === 'sp' ? S0[k] : k === 'title' ? Math.max(S0[k], cssToLogical(MIN_TITLE)) : floorText(S0[k]);
      L = layoutCrier(S1, textW);
      if (L.h <= maxH) break;
    }
    L.overflow = L.h > maxH;   // past the last level: the whole sheet (footer included) scrolls
    L.H = H; L.cssW = cssW;
    crier.layout = L;
    return L;
  }

  function drawCrier() {
    var L = crierLayout();
    var margin = CRIER_MARGIN, pad = CRIER_PAD, sp = L.sp, textW = L.textW;
    var pw = W - margin * 2;
    var ph = Math.min(H - margin * 2, L.h + pad * 2);
    var px = margin, py = Math.max(margin, (H - ph) / 2);
    dim();
    if (crier.mode === 'victory') {
      ctx.fillStyle = '#26211b';         // over the road: cover the HUD cleanly (same tone as the dimmed HUD bar)
      ctx.fillRect(0, 0, W, HUD_H);
    }
    sheet(px, py, pw, ph);
    var x = px + pad, top = py + pad;
    var footY = py + ph - pad - L.footH;  // pinned to the sheet bottom (== top + L.footY when it fits)
    var q = crier.quiz;
    // too tall even at the last level: everything scrolls inside the sheet, the footer at the end of the content
    var view = scrollBegin('crier', py + 8, py + ph - 8, L.h + pad * 2 - 4, COLORS.paper);
    if (view.on) footY = top + L.footY;

    ctx.save();
    ctx.beginPath();
    if (!view.on) ctx.rect(px, py, pw, footY - py); else ctx.rect(px, py - 1, pw, L.h + pad * 2 + 2);
    ctx.clip();

    // band
    ctx.fillStyle = COLORS.ink;
    roundRect(x, top, textW, sp.band, 6);
    ctx.fill();
    ctx.fillStyle = COLORS.bg;
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    ctx.font = font(19, 'sc');
    ctx.fillText('Town Crier', x + 10, top + sp.band / 2 + 1);
    ctx.textAlign = 'right'; ctx.font = font(15, 'it');
    ctx.fillText(DATA.campaign && DATA.campaign.crierBand || 'Williamsburg, 1775', x + textW - 10, top + sp.band / 2 + 1);

    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    if (L.report.length) {
      ctx.fillStyle = COLORS.good;
      drawLines(L.report, x, top + L.reportY, L.s.body - 1, 'it', L.reportLH);
      ctx.fillStyle = COLORS.roadEdge;
      ctx.fillRect(x, top + L.titleY - sp.afterTitle - 1, textW, 1);
    }
    ctx.fillStyle = COLORS.ink;
    drawLines(L.title, x, top + L.titleY, L.s.title, true, L.titleLH);
    drawLines(L.body, x, top + L.bodyY, L.s.body, false, L.bodyLH);

    var answered = crier.answered >= 0;
    if (q) {
      ctx.fillStyle = COLORS.roadEdge;
      ctx.fillRect(x, top + L.ruleY, textW, 2);
      ctx.fillStyle = COLORS.ink;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      drawLines(L.q, x, top + L.qY, L.s.q, true, L.qLH);
      for (var k = 0; k < L.opts.length; k++) {
        var o = L.opts[k], oy = top + o.y;
        var isRight = answered && k === q.answerIndex;
        var isWrongPick = answered && k === crier.answered && !crier.correct;
        roundRect(x, oy, textW, o.h, 10);
        ctx.fillStyle = isRight ? '#DDE3CC' : (isWrongPick ? '#EFD6C6' : COLORS.paper);
        ctx.fill();
        ctx.lineWidth = isRight || isWrongPick ? 3 : 1.5;
        ctx.lineJoin = 'round';
        ctx.strokeStyle = isRight ? COLORS.good : (isWrongPick ? COLORS.bad : COLORS.ink);
        ctx.stroke();
        ctx.fillStyle = COLORS.ink;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        var ty = oy + (o.h - o.lines.length * L.optLH) / 2 + 1;
        drawLines(o.lines, x + 12, ty, L.s.opt, false, L.optLH);
        if (isRight) drawCheck(x + textW - 22, oy + o.h / 2, 22, COLORS.good);
        else if (isWrongPick) drawCross(x + textW - 22, oy + o.h / 2, 22, COLORS.bad);
        if (!answered && oy + o.h <= footY) hitboxes.push({ x: x, y: oy, w: textW, h: o.h, action: { kind: 'answer', index: k } });
      }
    }
    ctx.restore();

    // footer (reserved area): result + continue when answered, Skip row when not
    var btnY = footY + L.footH - sp.btn;
    if (q && !answered) {
      button(x + textW - 130, btnY, 130, sp.btn, 'Skip', 18, { kind: 'skip' }, { fill: COLORS.muted });
      ctx.fillStyle = COLORS.muted;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      fitText(crier.mode === 'victory' ? 'Test what you read' : 'Answer for +' + quizBonus() + ' ' + typeName(QUIZ_UNIT).toLowerCase(),
        x, btnY + sp.btn / 2, textW - 140, 15, true, 12);
    } else {
      if (q) {
        ctx.fillStyle = crier.correct ? COLORS.good : COLORS.bad;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        drawLines(wrapText(resultText(), textW, L.s.res, true), x, footY, L.s.res, true, L.resLH);
      }
      button(x, btnY, textW, sp.btn, crier.mode === 'victory' ? 'Back to Victory' : 'Back to the draft', 18, { kind: 'skip' });
    }
    scrollEnd(view);
  }

  // ---------- Draft ----------
  // Header: stage cleared; army by type + strength against the next enemy (live: the quiz bonus shows at
  // once); next stage; next enemy and the type to bring. Then the Town Crier strip (only if a lesson matches
  // the stage), then three cards. At H = 640 (the smallest height) with the strip: cards 116 tall, the
  // strip's button 44.

  // The Town Crier strip: tag + lesson title, then the button or the result in words.
  function drawCrierStrip(c, x, y, w, interactive, sh, sb) {
    var STRIP_H = sh || 88, STRIP_BTN = sb || 44, bf = STRIP_BTN >= 42 ? 18 : 17;
    roundRect(x, y, w, STRIP_H, 12);
    ctx.fillStyle = COLORS.paper;
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = COLORS.ink;
    ctx.stroke();
    var tag = 'Town Crier', ty = y + (STRIP_H - 8 - STRIP_BTN) / 2 + 1;
    ctx.font = font(15, 'sc');
    var tagW = ctx.measureText(tag).width + 14;
    ctx.fillStyle = COLORS.ink;
    ctx.fillRect(x + 6, ty - 11, tagW, 22);
    ctx.fillStyle = COLORS.bg;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(tag, x + 13, ty + 1);
    ctx.fillStyle = COLORS.ink;
    fitText(String(c.lesson.title), x + 14 + tagW, ty + 2, w - tagW - 22, 17, 'it', 12);

    var by = y + STRIP_H - 8 - STRIP_BTN, bx = x + 8, bw = w - 16;
    var unit = typeName(QUIZ_UNIT).toLowerCase();
    if (!crierDone(c)) {
      var text = c.quiz ? 'Read & answer: +' + quizBonus() + ' ' + unit : 'Read the Town Crier';
      button(bx, by, bw, STRIP_BTN, text, bf, interactive ? { kind: 'crier' } : null, { fill: styleOf(QUIZ_UNIT).fill });
      return;
    }
    // done: the result in words, in the button's place (nothing to claim twice)
    roundRect(bx, by, bw, STRIP_BTN, Math.min(22, STRIP_BTN / 2));
    var right = c.quiz && c.correct && c.bonus > 0;
    ctx.fillStyle = right ? '#DDE3CC' : COLORS.bg;
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = right ? COLORS.good : COLORS.roadEdge;
    ctx.stroke();
    var msg = !c.quiz ? 'Read' : right ? '+' + c.bonus + ' ' + unit + ' joined' :
              (c.correct ? 'Answered (army is full)' : 'Answered');
    ctx.font = font(18, true);
    var mw = ctx.measureText(msg).width + (right ? 26 : 0);
    var mx = bx + bw / 2 - mw / 2;
    if (right) drawCheck(mx + 9, by + STRIP_BTN / 2, 18, COLORS.good, 3.5);
    ctx.fillStyle = right ? COLORS.good : COLORS.muted;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    fitText(msg, mx + (right ? 26 : 0), by + STRIP_BTN / 2 + 1, bw - 40, 18, true, 12);
  }

  // "Your road": the deck as a row (or two) of printed chips [icon +N] in the type colour, a star on drafted
  // cards. The card just picked flies in from its gate and stays filled. Returns the height used.
  var CHIP_H = 21, CHIP_GAP = 4;
  function roadRowLayout(x, w) {
    var deck = run.deck, n = deck.length, i;
    var idx = [];
    for (i = 0; i < n; i++) idx.push(i);
    idx.sort(function (p, q) {
      var a = getCard(deck[p]), b = getCard(deck[q]);
      var ta = typeIds.indexOf(cardUnit(a)), tb = typeIds.indexOf(cardUnit(b));
      return ta - tb || (a.kind ? 1 : 0) - (b.kind ? 1 : 0) || cardValue(a) - cardValue(b) || p - q;
    });
    ctx.font = font(15, 'sc');
    var lw = ctx.measureText('Your gates').width + 10;
    var tot = lw, j0;
    for (j0 = 0; j0 < n; j0++) { var c0 = getCard(deck[idx[j0]]); tot += roadChipOf(c0, 0, 0, CHIP_H, { measure: true }) + (c0.draft ? 5 : 0) + CHIP_GAP; }
    // the label (and its line) always sits above the chips
    var out = [], cx = x, row = 0, y0 = 20;
    for (var j = 0; j < n; j++) {
      var cd = getCard(deck[idx[j]]);
      var cw = roadChipOf(cd, 0, 0, CHIP_H, { measure: true }) + (cd.draft ? 5 : 0);
      if (cx + cw > x + w && cx > x) { row++; cx = x; }
      out.push({ di: idx[j], cd: cd, x: cx + cw / 2, row: row, w: cw });
      cx += cw + CHIP_GAP;
    }
    return { chips: out, rows: row + 1, lw: lw, y0: y0 };
  }
  function drawRoadRow(x, y, w) {
    var Lr = roadRowLayout(x, w), rowH = CHIP_H + 6, n = run.deck.length;
    var newIx = draft && draft.picked >= 0 ? n - 1 : -1;
    ctx.fillStyle = COLORS.ink;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.font = font(15, 'sc');
    ctx.fillText('Your gates', x, y + 9);
    ctx.fillStyle = COLORS.muted;
    fitText('These signs hang on every ' + stageWord().toLowerCase() + ' ahead.', x + Lr.lw + 2, y + 10, w - Lr.lw - 2, 15, 'it', 11);
    // the first draft of the session: the row pulses once and says where the signs come from
    var teachT = draft && draft.teachRow && screen === 'draft' ? draft.teachT || 0 : 99;
    if (teachT < 2.2) {
      var pa = teachT < 0.2 ? teachT / 0.2 : teachT > 1.8 ? (2.2 - teachT) / 0.4 : 1;
      ctx.globalAlpha = pa * (0.55 + 0.45 * Math.sin(teachT * 7));
      ctx.lineWidth = 2.5; ctx.strokeStyle = COLORS.ochre;
      ctx.strokeRect(x - 4, y + Lr.y0 - 1, w + 8, Lr.rows * rowH + 2);
      ctx.globalAlpha = 1;
    }
    for (var j = 0; j < Lr.chips.length; j++) {
      var c = Lr.chips[j], cy = y + Lr.y0 + c.row * rowH + rowH / 2, cx = c.x - (c.cd.draft ? 2.5 : 0);
      if (c.di === newIx) {
        var k = Math.min(1, draft.pickT / 0.6); k = k * k * (3 - 2 * k);
        var fx = draft.fromX !== undefined ? draft.fromX : cx, fyy = draft.fromY !== undefined ? draft.fromY : cy;
        cx += (fx - cx) * (1 - k); cy += (fyy - cy) * (1 - k);
      }
      roadChipOf(c.cd, cx, cy, CHIP_H, { filled: c.di === newIx, drafted: !!c.cd.draft });
    }
    if (teachT < 2.2) Lr.teach = { y: y + Lr.y0 + Lr.rows * rowH, a: teachT < 0.2 ? teachT / 0.2 : teachT > 1.8 ? (2.2 - teachT) / 0.4 : 1 };
    lastRoadRow = Lr;
    return Lr.y0 + Lr.rows * rowH;
  }
  var lastRoadRow = null;
  // the one-time caption plate under the gates row (drawn last, over the cards)
  function drawRowTeach() {
    var T = lastRoadRow && lastRoadRow.teach;
    if (!T) return;
    ctx.globalAlpha = T.a;
    var ty = T.y + 18, tw = W - 60;
    paperBox(30, ty - 15, tw, 30, { stroke: COLORS.ochre, lw: 2 });
    ART.arrow(ctx, 50, ty - 22, 16, { angle: -Math.PI / 2, color: COLORS.ochre, alpha: T.a });
    ctx.globalAlpha = T.a;
    ctx.fillStyle = COLORS.ink; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    fitText('Each street deals its signs from these', MID + 6, ty + 1, tw - 30, 17, 'it', 11);
    ctx.globalAlpha = 1;
  }

  // The draft sheet is a measured layout (see "sheets that may not fit"): the header is fixed; below it the scouting
  // row, the gates row (wraps to more rows), the Town Crier strip, "Add one more gate", the three cards and the
  // "Tap one" line are measured at each level in DRAFT_LEVELS until they fit; past the last level the page scrolls.
  // Each card's height is measured from its own text (tag, name, wrapped subtitle), so text never leaves its card.
  var DRAFT_LEVELS = [
    { gap: 8, strip: 24, stripF: 17, tagH: 22, tagF: 15, name: 23, sub: 17, padT: 6, padB: 8, door: 74, crierH: 88, crierBtn: 44, label: 28, labelF: 21, foot: 30, cardMax: 126, scoutH: 38 },
    { gap: 6, strip: 22, stripF: 16, tagH: 20, tagF: 14, name: 21, sub: 16, padT: 4, padB: 6, door: 64, crierH: 80, crierBtn: 42, label: 24, labelF: 19, foot: 26, cardMax: 0, scoutH: 36 },
    { gap: 5, strip: 20, stripF: 15, tagH: 19, tagF: 13, name: 19, sub: 15, padT: 3, padB: 5, door: 58, crierH: 76, crierBtn: 40, label: 22, labelF: 18, foot: 24, cardMax: 0, scoutH: 36 },
    { gap: 5, strip: 19, stripF: 14, tagH: 18, tagF: 12, name: 17, sub: 13, padT: 3, padB: 4, door: 54, crierH: 74, crierBtn: 40, label: 22, labelF: 17, foot: 24, cardMax: 0, scoutH: 36 },
    { gap: 4, strip: 18, stripF: 12, tagH: 17, tagF: 11, name: 15, sub: 11, padT: 2, padB: 4, door: 50, crierH: 72, crierBtn: 40, label: 20, labelF: 16, foot: 22, cardMax: 0, scoutH: 36 }
  ];
  var DRAFT_X = 12, DRAFT_TX = 120;
  function draftBeats(cd) {
    if (run.stageIndex + 1 > 2) return null;   // "BEATS THEIR ..." tags on streets 1-3 only
    var beatsType = null;
    for (var bc = 0; bc < 3; bc++) {
      var dc = draft.cols[bc];
      if (!dc || !run.fog[bc]) continue;
      for (var pp = 0; pp < dc.parts.length; pp++)
        if (typeById[cardUnit(cd)] && typeById[cardUnit(cd)].beats === dc.parts[pp].type) beatsType = dc.parts[pp].type;
    }
    return beatsType;
  }
  // one card's text, measured at a level: { sTop, name: [lines], nameF, sub: [lines], subF, h }
  function draftCardText(cd, Lv, beats) {
    var tw = W - DRAFT_X * 2 - DRAFT_TX + 4;
    var nameF = Math.max(Lv.name, cssToLogical(MIN_TITLE)), subF = floorText(Lv.sub), tagF = floorText(Lv.tagF);
    // the name shrinks to fit its width (not below the title floor), then wraps
    var nf = nameF, floorN = cssToLogical(MIN_TITLE);
    ctx.font = font(nf, false);
    while (nf > floorN && ctx.measureText(String(cd.name)).width > tw) { nf -= 1; ctx.font = font(nf, false); }
    var name = wrapText(String(cd.name), tw, nf, false);
    var sub = wrapText(cd.kind ? gateWords(cd).line : 'A ' + cardLabel(cd) + ' ' + typeName(cardUnit(cd)) + ' gate' + (cd.french ? ': French allies' : ''), tw, subF, 'it');
    var sTop = beats ? Math.max(Lv.strip, Math.round(floorText(Lv.stripF) * 1.3)) : Lv.padT;
    var tagH = Math.max(Lv.tagH, Math.round(tagF * 1.35));
    var nameLH = Math.round(nf * 1.08), subLH = Math.round(subF * 1.22);
    var inner = 3 + tagH + 4 + name.length * nameLH + 1 + sub.length * subLH + Lv.padB;
    return { tw: tw, sTop: sTop, tagH: tagH, tagF: tagF, name: name, nameF: nf, nameLH: nameLH, sub: sub, subF: subF, subLH: subLH,
             inner: inner, h: sTop + Math.max(inner, Lv.door) };
  }
  function draftLayout() {
    var x = DRAFT_X, w = W - DRAFT_X * 2, best = null;
    var nres = enemyRes(run.stageIndex + 1);
    for (var li = 0; li < DRAFT_LEVELS.length; li++) {
      var Lv = DRAFT_LEVELS[li], y = 124, L = { Lv: Lv, level: li };
      if (nres) y += 28;
      L.scoutY = y;
      if (draft.fog) { if (draft.caption) y += 20; L.scoutBtnY = y; y += Lv.scoutH + 6; }
      L.roadY = y;
      var Lr = roadRowLayout(x, w);
      y += Lr.y0 + Lr.rows * (CHIP_H + 6) + 4;
      L.crierY = y;
      if (run.stageCrier) y += Lv.crierH + 6;
      L.labelY = y; y += Lv.label;
      L.cards = [];
      var cardH = 0;
      for (var i = 0; i < draft.offer.length; i++) {
        var cd = getCard(draft.offer[i]), bt0 = draftBeats(cd), T = draftCardText(cd, Lv, bt0 !== null);
        T.beatsType = bt0; L.cards.push(T); cardH = Math.max(cardH, T.h);
      }
      var n = L.cards.length;
      L.cardsY = y;
      var rest = n * cardH + Math.max(0, n - 1) * Lv.gap + Lv.foot + 4;
      // the first level that fits wins; at level 0 spare room makes the cards taller (up to cardMax)
      if (Lv.cardMax && y + rest < H) cardH = Math.min(Lv.cardMax, cardH + Math.floor((H - y - rest) / Math.max(1, n)));
      L.cardH = cardH;
      y += n * cardH + Math.max(0, n - 1) * Lv.gap;
      L.footY = y; y += Lv.foot + 4;
      L.h = y;
      best = L;
      if (L.h <= H) break;
    }
    return best;
  }

  function drawDraft(interactive) {
    ART.paper(ctx, 0, 0, W, { h: H, dpr: devScale(), seed: 3 });
    var next = DATA.stages[run.stageIndex + 1];
    var picked = draft.picked >= 0;
    if (picked) interactive = false;
    var L = draftLayout(), Lv = L.Lv;
    // the pick adds a chip (maybe a row): keep the cards where they were under the finger
    if (views.draft && draft.layH && L.h > draft.layH && picked) views.draft.y += L.h - draft.layH;
    draft.layH = L.h;
    var view = scrollBegin('draft', 0, H, L.h, COLORS.bg);
    view.noCue = picked;
    // broadside header
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = COLORS.ink;
    if (tutorial()) {
      fitText(stageWord() + ' ' + (run.stageIndex + 1) + ' won', 14, 30, W - 150, 28, false, 18);
      ctx.textAlign = 'right';
      fitText(stageWord() + ' ' + (run.stageIndex + 1) + ' of ' + DATA.stages.length, W - 14, 28, 130, 16, 'sc', 11);
    } else {
      fitText(DATA.stages[run.stageIndex].name + ' won', 14, 30, W - 90, 26, false, 15);
      ctx.textAlign = 'right';
      fitText((run.stageIndex + 1) + ' of ' + DATA.stages.length, W - 14, 28, 70, 16, 'sc', 11);
    }
    armyRow(run.army, W / 2, 50, 17, null);
    doubleRule(8, W - 8, 64);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = COLORS.enemy;
    var fogged = draft.fog && (!run.fog[0] || !run.fog[1] || !run.fog[2]);
    var eupW = enemyUpRow(W - 10, 82, 18);   // their upgrades, beside "their line"
    fitText('Next: ' + (next ? next.name : '') + (draft.fog ? ' — ' + enemyTotal(run.stageIndex + 1) + ' men:' : ' — their line:'),
            W / 2 - eupW / 2, 82, W - 24 - eupW, 17, 'it', 12);
    var rvw = draft.revealed ? [0, 1, 2].map(function (q) { return draft.revealed.indexOf(q) >= 0; }) : null;
    drawEnemyCols(draft.cols, 105, null, false, run.fog, revealFlash(draft.scoutT, rvw), draft.scoutT, rvw);

    var x = DRAFT_X, w = W - DRAFT_X * 2, gap = Lv.gap;
    var y0 = 124;
    var nres = enemyRes(run.stageIndex + 1);
    if (nres) {
      // their reserve: shown like a column (a "?" while fog hides it)
      ctx.textAlign = 'right'; ctx.textBaseline = 'middle'; ctx.fillStyle = COLORS.enemy; ctx.font = font(15, 'sc');
      ctx.fillText('+ reserve', MID - 4, y0 + 10);
      var rbx = MID + 4.5, rby = y0 - 0.5;
      ctx.fillStyle = COLORS.paper; ctx.fillRect(rbx, rby, 70, 22);
      if (run.eresHidden) ctx.setLineDash([4, 3]);
      ctx.lineWidth = 1.5; ctx.strokeStyle = COLORS.enemy; ctx.strokeRect(rbx, rby, 70, 22); ctx.setLineDash([]);
      ctx.fillStyle = COLORS.enemy; ctx.textAlign = 'center';
      if (run.eresHidden) { ctx.font = font(19); ctx.fillText('?', rbx + 35, rby + 12); }
      else { drawTypeIcon(nres.type, rbx + 14, rby + 11, 16, COLORS.enemy, COLORS.paper); ctx.textAlign = 'left'; fitText(String(nres.n), rbx + 27, rby + 12, 40, 17, 'num', 11); }
    }
    if (draft.fog) {
      y0 = L.scoutY;
      if (draft.caption) {
        ctx.fillStyle = COLORS.ink;
        ctx.textAlign = 'center';
        fitText('Fog hides their line. Scouts help.', W / 2, y0 + 8, W - 30, 16, 'it', 12);
      }
      y0 = L.scoutBtnY;
      var sc = scoutCost(), sh = Lv.scoutH;
      if (draft.scout === 0 && fogged && (sc.n > 0 || DATA.scoutCost === 0)) {
        button(x + 20, y0, w - 40, sh, sc.n ? 'Send scouts: lose ' + sc.n + ' ' + typeName(sc.type) : 'Send scouts (your Scouts: free)', 16,
               interactive ? { kind: 'scout' } : null, { fill: COLORS.muted });
      } else if (draft.scout === 1) {
        ctx.fillStyle = COLORS.ink;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        var kw = Math.round(w * 0.3);   // "Keep" and "Send" share what the question leaves
        fitText('Lose ' + sc.n + ' ' + typeName(sc.type) + '?', x + 4, y0 + sh / 2, w - 2 * kw - 20, 17, false, 11);
        button(x + w - 2 * kw - 8, y0, kw, sh, 'Send', 17, interactive ? { kind: 'scoutYes' } : null, { fill: COLORS.enemy });
        button(x + w - kw, y0, kw, sh, 'Keep', 17, interactive ? { kind: 'scoutNo' } : null, { fill: COLORS.muted });
      } else if (draft.scout === 2) {
        ctx.fillStyle = COLORS.ink;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        var lost = draft.scoutLost;
        fitText((draft.scoutSaw > 1 ? 'Scouts saw their whole line' : 'Scouts saw one more column') +
                ' (−' + lost.n + ' ' + typeName(lost.type) + ')', W / 2, y0 + sh / 2, W - 30, 16, 'it', 11);
      }
    }
    drawRoadRow(x, L.roadY, w);
    var c = run.stageCrier;
    if (c) drawCrierStrip(c, x, L.crierY, w, interactive, Lv.crierH, Lv.crierBtn);
    var n = draft.offer.length, cardH = L.cardH, top = L.cardsY;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = picked ? COLORS.good : COLORS.ink;
    fitText(picked ? getCard(draft.offer[draft.picked]).name + ' sign added' : 'Add one more gate',
            W / 2, L.labelY + Lv.label / 2, W - 24, Lv.labelF, picked ? 'it' : 'sc', 13);
    var ready = screenTime >= TAP_DELAY && interactive;
    for (var i = 0; i < n; i++) {
      var cd = getCard(draft.offer[i]), T = L.cards[i];
      var st = styleOf(cardUnit(cd));
      var y = top + i * (cardH + gap);
      var beatsType = T.beatsType, beats = beatsType !== null;
      ctx.globalAlpha = picked && i !== draft.picked ? 0.35 : 1;
      var edge = picked ? (i === draft.picked ? COLORS.good : COLORS.disabled) : !ready ? COLORS.disabled : (beats ? COLORS.good : COLORS.ink);
      paperBox(x, y, w, cardH, { stroke: edge, lw: beats || (picked && i === draft.picked) ? 3 : 2 });
      if (beats) {
        // tag strip across the top: words + check, not colour alone
        ctx.fillStyle = COLORS.good;
        ctx.fillRect(x, y, w, T.sTop);
        drawCheck(x + 16, y + T.sTop / 2, Math.min(13, T.sTop * 0.6), COLORS.bg, 2.5);
        ctx.fillStyle = COLORS.bg;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        fitText('Beats their ' + typeName(beatsType), x + 30, y + T.sTop / 2 + 1, w - 40, Math.max(Lv.stripF, floorText(Lv.stripF)), 'sc', floorText(11));
      }
      var by = y + T.sTop, bh = cardH - T.sTop - 4;
      // the gate as a building-front doorway with its troop icon and "+N" over the door
      var dw = Math.min(104, Math.floor(bh / 1.12));
      var dcx = x + 8 + 52, dcy = by + bh / 2;
      ART.doorway(ctx, dcx, dcy, dw, { type: cardUnit(cd), n: cardValue(cd) });
      if (cd.kind) drawKindBoard(cd, dcx, dcy - dw * 1.12 / 2 + dw * 1.12 * 0.3 + dw * 1.12 * 0.2, dw * 0.7, false);
      else if (cd.french) frenchMark(dcx - dw * 0.4, dcy - dw * 0.3, Math.max(14, dw * 0.22));
      if (cd.draft) ART.star(ctx, dcx + dw * 0.44, dcy - dw * 0.2, Math.max(16, dw * 0.24));
      if (picked && i === draft.picked && draft.fromX === undefined) { draft.fromX = dcx; draft.fromY = dcy; }
      // the text block (tag, name, subtitle), centred in the room under the strip
      var tx = x + DRAFT_TX, tw = T.tw;
      var ty = by + Math.max(0, Math.floor((cardH - T.sTop - T.inner) / 2)) + 3;
      var tag = typeName(cardUnit(cd));
      ctx.font = font(T.tagF, 'sc');
      var tagW = Math.min(tw, ctx.measureText(tag).width + 16), tagH = T.tagH;
      ctx.fillStyle = st.fill;
      ctx.fillRect(tx, ty, tagW, tagH);
      ctx.fillStyle = st.fg;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      fitText(tag, tx + tagW / 2, ty + tagH / 2 + 1, tagW - 8, T.tagF, 'sc', floorText(10));
      ty += tagH + 4;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillStyle = COLORS.ink;
      drawLines(T.name, tx, ty + 1, T.nameF, false, T.nameLH);
      ty += T.name.length * T.nameLH + 1;
      ctx.fillStyle = st.onLight;
      drawLines(T.sub, tx, ty, T.subF, 'it', T.subLH);
      ctx.globalAlpha = 1;
      if (interactive) hitboxes.push({ x: x, y: y, w: w, h: cardH, action: { kind: 'draft', index: i } });
    }
    // the instruction is part of the content, under the last card (never over a card)
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = COLORS.muted;
    fitText('Tap one to add it and march on', W / 2, L.footY + Lv.foot / 2 + 2, W - 30, Math.min(17, Lv.foot - 6), 'it', floorText(11));
    if (picked && draft.extraLine) {
      // first two picks: say plainly when the gate pays off
      var ey = top + (draft.picked === 0 ? cardH + gap : 0) + cardH / 2;
      paperBox(26, ey - 19, W - 52, 38, { stroke: COLORS.good, lw: 2 });
      ctx.fillStyle = COLORS.good; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      fitText('You’ll pass it on the streets ahead.', W / 2, ey + 1, W - 70, 18, 'it', 11);
    }
    drawRowTeach();
    scrollEnd(view);
  }

  // ---------- the campaign map, the upgrade pick and the dev sheet ----------
  var mapSel = null, mapInfo = null, upick = null;
  function openMap() {
    LOGIC.applyCampaign(DATA, 'williamsburg', {});   // the map sits outside any campaign
    run = null; battle = null; line = null; draft = null; crier = null;
    mapSel = null; mapInfo = null;
    resetView('map'); setScreen('map');
    sfx('rustle'); musicTo('title');
  }
  function openUpgradePick(from) {
    var left = upgradesLeft();
    if (!left.length) { progress.picked[from] = true; saveProgress(); openMap(); return; }
    for (var i = left.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = left[i]; left[i] = left[j]; left[j] = t; }
    upick = { from: from, offer: left.slice(0, DATA.upgradePick || 3).map(function (u) { return u.id; }), picked: -1, t: 0 };
    resetView('upgrade'); setScreen('upgrade'); sfx('rustle');
  }
  function pickUpgrade(i) {
    if (!upick || upick.picked >= 0 || i < 0 || i >= upick.offer.length) return;
    upick.picked = i; upick.t = 0;
    var id = upick.offer[i];
    if (progress.upgrades.indexOf(id) < 0) progress.upgrades.push(id);
    progress.picked[upick.from] = true;
    progress.after[upick.from] = id;
    saveProgress();
    sfx('stamp');
  }
  function openDev() {
    dev.upgrades = dev.touched ? dev.upgrades : progress.upgrades.slice();
    dev.back = screen === 'map' ? 'map' : 'title';
    resetView('dev'); setScreen('dev'); sfx('rustle');
  }
  function devAction(a) {
    var c;
    if (a.kind === 'devCamp') { c = campaigns()[a.index]; if (c && c.playable !== false) { dev.camp = c.id; if (dev.at >= (c.stages || DATA._base.stages).length) dev.at = 0; } }
    else if (a.kind === 'devAt') dev.at = a.index;
    else if (a.kind === 'devUp') { var u = DATA.upgrades[a.index].id, k = dev.upgrades.indexOf(u); if (k >= 0) dev.upgrades.splice(k, 1); else dev.upgrades.push(u); dev.touched = true; }
    else if (a.kind === 'devKind') { var kk = Object.keys(DATA.gateKinds)[a.index], q = progress.kinds.indexOf(kk); if (q >= 0) progress.kinds.splice(q, 1); else progress.kinds.push(kk); saveProgress(); }
    else if (a.kind === 'devAll') {
      campaigns().forEach(function (x) { if (x.playable !== false) { progress.won[x.id] = true; progress.picked[x.id] = true; } });
      Object.keys(DATA.gateKinds).forEach(function (x) { if (progress.kinds.indexOf(x) < 0) progress.kinds.push(x); });
      saveProgress(); dev.note = 'Everything unlocked';
    } else if (a.kind === 'devReset') { progress = blankProgress(); dev.upgrades = []; dev.touched = true; saveProgress(); dev.note = 'Progress reset'; }
    else if (a.kind === 'devStart') { newRun(dev.camp, dev.at, true); return; }
    else if (a.kind === 'devEnd') { openEnding(null, a.index ? 'CDEB'.charAt(a.index - 1) : 'C'); return; }
    else if (a.kind === 'devClose') { if (dev.back === 'map' && mapOpen()) openMap(); else setScreen('title'); return; }
    sfx('tick');
  }
  function doMapAction(a) {
    if (a.kind === 'place') { mapSel = a.id; mapInfo = null; resetView('mapcard'); sfx('rustle'); newPhase(); }
    else if (a.kind === 'upInfo') { mapInfo = a.id; mapSel = null; newPhase(); }
    else if (a.kind === 'march') { var c = campOf(a.id); if (canMarch(c)) newRun(c.id, 0, false); }
    else if (a.kind === 'back') { mapSel = null; mapInfo = null; newPhase(); }
    else if (a.kind === 'dev') openDev();
    else if (a.kind === 'title') setScreen('title');
    else if (a.kind === 'qopen') openQuick('map');
    else if (a.kind === 'ending') openEnding();
  }

  // the small "Dev" corner control (title and map): ink outline, 44 px target
  function devCorner(atBottom) {
    var s = 44, x = W - s - 2, y = atBottom ? H - s - 2 : 2;
    ctx.fillStyle = COLORS.muted; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = font(floorText(13), 'sc');
    ctx.strokeStyle = 'rgba(107,94,78,0.7)'; ctx.lineWidth = 1; ctx.strokeRect(x + 8.5, y + 10.5, s - 17, s - 21);
    ctx.fillText('Dev', x + s / 2, y + s / 2 + 1);
    hitboxes.push({ x: x, y: y, w: s, h: s, action: { kind: 'dev' } });
  }
  function drawDevTag() {
    ctx.save();
    ctx.font = font(floorText(11), 'sc');
    var t = 'DEV', w = ctx.measureText(t).width + 10, x = 3, y = HUD_H - 12;
    ctx.fillStyle = COLORS.enemy; ctx.fillRect(x, y, w, 14);
    ctx.fillStyle = COLORS.bg; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(t, x + w / 2, y + 8);
    ctx.restore();
  }
  // an upgrade's icon: FP_ART.upgradeIcon when present, else a seal with its initial
  function upgradeIcon(id, cx, cy, size, faded) {
    if (ART && typeof ART.upgradeIcon === 'function') {
      try { ART.upgradeIcon(ctx, id, cx, cy, size, { bg: COLORS.paper, ring: true }); return; } catch (err) { /* fall back */ }
    }
    var u = LOGIC.upgradeById(DATA, id), r = size / 2;
    ctx.save();
    ctx.fillStyle = COLORS.paper; ctx.beginPath(); ctx.arc(cx, cy, r * 0.92, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = COLORS.good; ctx.lineWidth = Math.max(1.2, size * 0.07); ctx.stroke();
    ctx.lineWidth = Math.max(0.6, size * 0.025); ctx.beginPath(); ctx.arc(cx, cy, r * 0.72, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = COLORS.good; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = font(size * 0.55, 'sc');
    var ini = u ? u.name.split(/[\s']+/).filter(function (w) { return /^[A-Z]/.test(w); }).map(function (w) { return w.charAt(0); }).join('').slice(0, 2) : '?';
    if (ini.length > 1) ctx.font = font(size * 0.42, 'sc');
    ctx.fillText(ini, cx, cy + 1);
    ctx.restore();
  }
  // the upgrades on in this run, as a small labelled stack (left of FIGHT)
  function drawRunUpgrades(x, y) {
    var ups = DATA.upgradesOn || [];
    if (!ups.length) return;
    ctx.fillStyle = COLORS.good; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = font(floorText(11), 'sc');
    var cols = ups.length > 4 ? 2 : 1, s = 22, cx = x + (cols === 2 ? 0 : s / 2 + 2);
    ctx.fillText('Yours', x + (cols === 2 ? s / 2 + 2 : s / 2 + 2), y - 9);
    for (var i = 0; i < ups.length; i++) upgradeIcon(ups[i], x + s / 2 + (i % cols) * (s + 3), y + s / 2 + Math.floor(i / cols) * (s + 3), s);
  }
  // the enemy's upgrades (tier 2 and Yorktown), mirrored on the right of FIGHT: the same icons, in their colour
  function drawEnemyUpgrades(xr, y) {
    var ups = enemyUps();
    if (!ups.length) return;
    var s = 22;
    ctx.fillStyle = COLORS.enemy; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = font(floorText(11), 'sc');
    ctx.fillText('Theirs', xr - s / 2 - 2, y - 9);
    for (var i = 0; i < ups.length; i++) {
      var cx = xr - s / 2 - 2, cy = y + s / 2 + i * (s + 3);
      upgradeIcon(ups[i], cx, cy, s);
      ctx.strokeStyle = COLORS.enemy; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(cx, cy, s / 2 + 1.5, 0, Math.PI * 2); ctx.stroke();
    }
  }
  // a row of the enemy's upgrade icons ending at xr (centre line y): returns its width
  function enemyUpRow(xr, y, s) {
    var ups = enemyUps();
    for (var i = 0; i < ups.length; i++) {
      var cx = xr - s / 2 - i * (s + 3);
      upgradeIcon(ups[ups.length - 1 - i], cx, y, s);
      ctx.strokeStyle = COLORS.enemy; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(cx, y, s / 2 + 1, 0, Math.PI * 2); ctx.stroke();
    }
    return ups.length ? ups.length * (s + 3) : 0;
  }
  function lockIcon(cx, cy, s) {
    ctx.save();
    ctx.strokeStyle = COLORS.ink; ctx.lineWidth = Math.max(1.5, s * 0.12);
    ctx.beginPath(); ctx.arc(cx, cy - s * 0.12, s * 0.26, Math.PI, 0); ctx.stroke();
    ctx.fillStyle = COLORS.ink; ctx.fillRect(cx - s * 0.38, cy - s * 0.12, s * 0.76, s * 0.55);
    ctx.fillStyle = COLORS.paper; ctx.beginPath(); ctx.arc(cx, cy + s * 0.1, s * 0.08, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
  function vignette(c, x, y, w, h) {
    if (ART && typeof ART.vignette === 'function') {
      try { ART.vignette(ctx, c.id, x, y, w, h); return; } catch (err) { /* fall back */ }
    }
    paperBox(x, y, w, h, { lw: 1.5, double: true });
    ctx.save();
    ctx.beginPath(); ctx.rect(x + 5, y + 5, w - 10, h - 10); ctx.clip();
    // a plain engraved horizon: hatched ground and a flag
    ctx.strokeStyle = 'rgba(43,33,24,0.45)'; ctx.lineWidth = 0.8;
    for (var i = 0; i < 6; i++) { ctx.beginPath(); ctx.moveTo(x, y + h * 0.62 + i * 4); ctx.lineTo(x + w, y + h * 0.6 + i * 4); ctx.stroke(); }
    ctx.fillStyle = COLORS.ink; ctx.fillRect(x + w * 0.5, y + h * 0.18, 1.5, h * 0.44);
    ctx.fillStyle = c.tier === 0 ? COLORS.good : c.tier === 3 ? COLORS.ochre : COLORS.enemy;
    ctx.fillRect(x + w * 0.5 + 1.5, y + h * 0.18, w * 0.18, h * 0.16);
    ctx.restore();
  }
  function mapBase(x, y, w, h) {
    if (ART && typeof ART.mapBase === 'function') {
      try { ART.mapBase(ctx, x, y, w, h); return; } catch (err) { /* fall back */ }
    }
    ART.paper(ctx, x, y, w, { h: h, dpr: devScale(), seed: 13 });
    // the coast (ocean to the east), hatched sea
    ctx.save();
    ctx.beginPath(); ctx.moveTo(x + w * 0.9, y);
    var pts = [[0.86, 0.1], [0.93, 0.16], [0.84, 0.3], [0.88, 0.42], [0.8, 0.5], [0.9, 0.58], [0.82, 0.7], [0.76, 0.84], [0.66, 1]];
    pts.forEach(function (q) { ctx.lineTo(x + w * q[0], y + h * q[1]); });
    ctx.lineTo(x + w, y + h); ctx.lineTo(x + w, y); ctx.closePath();
    ctx.fillStyle = 'rgba(47,74,107,0.08)'; ctx.fill();
    ctx.strokeStyle = COLORS.ink; ctx.lineWidth = 1.4; ctx.stroke();
    ctx.restore();
  }

  // the map: the art kit's engraved chart with small seal markers at FP_ART.MAP_PLACES (nearest-marker tapping, labels
  // placed beside them), or (no art kit map) a plain four-row layout. The full vignette is on the place card.
  // v9 art (one ring, won/lock badges on the ring line): a 28 px roundel (about 25 px of picture inside its ring);
  // the older kit keeps the 22 px seal inside the game's own ring.
  var V9 = !!(ART && typeof ART.vignette === 'function' && typeof ART.stateMarkAt === 'function');
  var MARK = V9 ? 28 : 22, mapMarks = [];
  // the suggested next march (the only marker that pulses): the first open, unwon campaign in map order
  function suggestedNext() { var C = campaigns(); for (var i = 0; i < C.length; i++) if (canMarch(C[i]) && !isWon(C[i].id)) return C[i].id; return null; }
  function mapLayout() {
    var hdr = 46, upH = 58, top = hdr, avail = H - hdr - upH, lf = floorText(13);
    var content = Math.max(avail, Math.round(W / 0.6 * 0.88));   // the chart stretches at most ~12%, else the map scrolls
    var AP = ART && ART.MAP_PLACES, P = [];
    campaigns().forEach(function (c, i) {
      var m = AP && AP[c.id] ? AP[c.id] : c.map || { x: 0.5, y: 0.5 };
      if (!AP) { var r = Math.max(0, Math.min(3, Math.round((m.y - 0.08) / 0.8 * 3))); m = { x: m.x, y: (r + 0.5) / 4 }; }
      P.push({ c: c, x: Math.max(MARK, Math.min(W - MARK, m.x * W)), y: top + m.y * content, i: i });
    });
    // push apart markers that crowd (they stay within a few px of their place)
    for (var it = 0; it < 30; it++) for (var a = 0; a < P.length; a++) for (var b = a + 1; b < P.length; b++) {
      var dx = P[b].x - P[a].x, dy = P[b].y - P[a].y, d = Math.sqrt(dx * dx + dy * dy) || 1, need = MARK + (V9 ? 14 : 8);
      if (d >= need) continue;
      var k = (need - d) / 2 / d; P[a].x -= dx * k; P[a].y -= dy * k; P[b].x += dx * k; P[b].y += dy * k;
    }
    // labels: the side with room (right, left, below, above), not over another marker or label
    ctx.font = font(lf, false);
    var boxes = P.map(function (p) { return { x: p.x - MARK / 2, y: p.y - MARK / 2, w: MARK, h: MARK }; });
    // the state badges (won at 1:30, lock at 4:30) reach past the roundel: labels keep clear of them too
    if (V9) P.forEach(function (p) {
      var st = isWon(p.c.id) ? 'won' : !canMarch(p.c) ? 'lock' : null; if (!st) return;
      var bm = ART.stateMarkAt(p.x - MARK / 2, p.y - MARK / 2, MARK, MARK, st);
      boxes.push({ x: bm.x - bm.size / 2 - 1, y: bm.y - bm.size / 2 - 1, w: bm.size + 2, h: bm.size + 2 });
    });
    function hits(r) { for (var q = 0; q < boxes.length; q++) { var o = boxes[q]; if (r.x < o.x + o.w && r.x + r.w > o.x && r.y < o.y + o.h && r.y + r.h > o.y) return true; } return r.x < 2 || r.x + r.w > W - 2 || r.y < top + 2 || r.y + r.h > top + content - 2; }
    // short names on the map ("Trenton", "Marion"); the full name is on the place card. Labels are placed with
    // collision avoidance: beside the marker first, then on the diagonals, then further out with a leader line.
    // Crowded markers go first (they have the fewest free spots).
    var crowd = P.map(function (p) { var n = 0; P.forEach(function (q) { if (q !== p && Math.abs(q.x - p.x) < 130 && Math.abs(q.y - p.y) < 60) n++; }); return n; });
    var order = P.map(function (p, ix) { return ix; }).sort(function (a2, b2) { return crowd[b2] - crowd[a2]; });
    order.forEach(function (ix) {
      var p = P[ix];
      var nm = p.c.short || p.c.name, tw = ctx.measureText(nm).width + 6, th = lf * 1.2;
      var sub = lockShort(p.c), sw = 0;
      if (sub) { ctx.font = font(floorText(11), 'it'); sw = ctx.measureText(sub).width + 6; ctx.font = font(lf, false); }
      var bw = Math.max(tw, sw), bh = th + (sub ? floorText(11) * 1.15 : 0);
      var gx = V9 ? 6 : 3, gy = V9 ? 5 : 2;   // v9: clear of the ochre pulse outside the ring
      var opts = [{ x: p.x + MARK / 2 + gx, y: p.y - th / 2 }, { x: p.x - MARK / 2 - gx - bw, y: p.y - th / 2 },
                  { x: p.x - bw / 2, y: p.y + MARK / 2 + gy }, { x: p.x - bw / 2, y: p.y - MARK / 2 - gy - bh },
                  { x: p.x + MARK / 2, y: p.y + MARK / 2 - 2 }, { x: p.x - MARK / 2 - bw, y: p.y + MARK / 2 - 2 },
                  { x: p.x + MARK / 2, y: p.y - MARK / 2 - bh + 2 }, { x: p.x - MARK / 2 - bw, y: p.y - MARK / 2 - bh + 2 }];
      // further out, with a leader line back to the marker
      [28, 44, 62].forEach(function (dd) {
        opts.push({ x: p.x - bw / 2, y: p.y + MARK / 2 + dd, lead: true }, { x: p.x - bw / 2, y: p.y - MARK / 2 - dd - bh, lead: true },
                  { x: p.x + MARK / 2 + dd, y: p.y - th / 2, lead: true }, { x: p.x - MARK / 2 - dd - bw, y: p.y - th / 2, lead: true });
      });
      var pick = null;
      for (var o = 0; o < opts.length; o++) { var r = { x: opts[o].x, y: opts[o].y, w: bw, h: bh }; if (!hits(r)) { pick = opts[o]; break; } }
      if (!pick) pick = opts[0];
      p.lab = { x: pick.x, y: pick.y, w: bw, h: bh, name: nm, sub: sub, lead: !!pick.lead };
      boxes.push({ x: pick.x, y: pick.y, w: bw, h: bh });
    });
    return { hdr: hdr, top: top, upH: upH, avail: avail, content: content, lf: lf, places: P };
  }
  function lockShort(c) {
    if (isOpen(c)) return c.playable === false ? 'to come' : '';
    return c.tier === 1 ? 'win Williamsburg' : c.tier === 2 ? 'win the early three' : 'win the middle three';
  }
  function drawMap() {
    var M = mapLayout(), i;
    ART.paper(ctx, 0, 0, W, { h: H, dpr: devScale(), seed: 12 });
    ctx.fillStyle = COLORS.ink; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    fitText('The Campaign Map', 14, M.hdr / 2, W - 166, 24, 'sc', cssToLogical(MIN_TITLE));
    button(W - 146, 6, 96, 34, 'Quick Play', 14, { kind: 'qopen' }, { fill: COLORS.good });
    doubleRule(8, W - 8, M.hdr - 5);
    var view = scrollBegin('map', M.top, H - M.upH, M.content, COLORS.bg);
    mapBase(0, M.top, W, M.content);
    var at = {};
    M.places.forEach(function (p) { at[p.c.id] = p; });
    ctx.save(); ctx.setLineDash([2, 4]); ctx.lineCap = 'round'; ctx.lineWidth = 2;
    (DATA.mapRoad || []).forEach(function (e) {
      var a = at[e[0]], b = at[e[1]];
      if (!a || !b) return;
      ctx.strokeStyle = isWon(e[0]) && isOpen(b.c) ? COLORS.good : 'rgba(43,33,24,0.5)';
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
    });
    ctx.restore();
    mapMarks = [];
    var nextId = suggestedNext();
    for (i = 0; i < M.places.length; i++) {
      var p = M.places[i], c = p.c, open = isOpen(c), won = isWon(c.id), go = canMarch(c);
      if (V9) {
        // the marker is the roundel itself (one ring); the kit draws the won seal and the lock on the ring line.
        // The ochre pulse sits outside the ring, on the suggested next march only.
        ART.vignette(ctx, c.id, p.x - MARK / 2, p.y - MARK / 2, MARK, MARK, { ring: 'single', won: won, locked: !go });
        if (c.id === nextId) { ctx.lineWidth = 2.2 + Math.sin(screenTime * 3); ctx.strokeStyle = COLORS.ochre; ctx.beginPath(); ctx.arc(p.x, p.y, MARK / 2 + 4, 0, Math.PI * 2); ctx.stroke(); }
      } else {
      // the marker: a small seal (the art kit's roundel), dimmed and locked when shut
      ctx.globalAlpha = go ? 1 : 0.55;
      ctx.fillStyle = COLORS.paper; ctx.beginPath(); ctx.arc(p.x, p.y, MARK / 2 + 2, 0, Math.PI * 2); ctx.fill();
      if (ART && typeof ART.vignette === 'function') ART.vignette(ctx, c.id, p.x - MARK / 2, p.y - MARK / 2, MARK, MARK, { ring: true });
      else { ctx.fillStyle = c.tier === 0 ? COLORS.good : COLORS.enemy; ctx.beginPath(); ctx.arc(p.x, p.y, MARK / 2 - 2, 0, Math.PI * 2); ctx.fill(); }
      ctx.strokeStyle = COLORS.ink; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(p.x, p.y, MARK / 2 + 2, 0, Math.PI * 2); ctx.stroke();
      ctx.globalAlpha = 1;
      if (go && !won) { ctx.lineWidth = 2.2 + Math.sin(screenTime * 3); ctx.strokeStyle = COLORS.ochre; ctx.beginPath(); ctx.arc(p.x, p.y, MARK / 2 + 6, 0, Math.PI * 2); ctx.stroke(); }
      if (!go) lockIcon(p.x + MARK / 2, p.y + MARK / 2 - 2, 13);
      if (won) drawMatchup('good', p.x + MARK / 2, p.y - MARK / 2, 14, 1);
      }
      var L = p.lab;
      if (L.lead) {
        // a leader line from the label to its marker
        var lx = Math.max(L.x, Math.min(L.x + L.w, p.x)), ly = Math.max(L.y, Math.min(L.y + L.h, p.y));
        var dxl = lx - p.x, dyl = ly - p.y, dl = Math.sqrt(dxl * dxl + dyl * dyl) || 1;
        ctx.strokeStyle = 'rgba(43,33,24,0.6)'; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(p.x + dxl / dl * (MARK / 2 + (V9 ? 6 : 3)), p.y + dyl / dl * (MARK / 2 + (V9 ? 6 : 3))); ctx.lineTo(lx, ly); ctx.stroke();
      }
      ctx.textAlign = 'left'; ctx.textBaseline = 'top'; ctx.font = font(M.lf, false);
      outlinedText(L.name, L.x + 3, L.y, open ? COLORS.ink : COLORS.muted);
      if (L.sub) { ctx.font = font(floorText(11), 'it'); outlinedText(L.sub, L.x + 3, L.y + M.lf * 1.2, COLORS.enemy); }
      mapMarks.push({ id: c.id, x: p.x, y: p.y - (view.on ? view.y : 0), lab: { x: L.x, y: L.y - (view.on ? view.y : 0), w: L.w, h: L.h } });
    }
    scrollEnd(view);
    if (progress.warWon) {
      // the war is won: the ending again, from the saved numbers (it pulses until it has been seen once)
      var ex = 8, ey = H - M.upH - 46, ew = 104;
      button(ex, ey, ew, 40, 'The ending', 14, { kind: 'ending' }, { fill: COLORS.good });
      if (!progress.endingSeen) { ctx.lineWidth = 2.2 + Math.sin(screenTime * 3); ctx.strokeStyle = COLORS.ochre; ctx.strokeRect(ex - 3, ey - 3, ew + 6, 46); }
    }
    var uy = H - M.upH;
    ART.paper(ctx, 0, uy, W, { h: M.upH, dpr: devScale(), seed: 14, vignette: false });
    doubleRule(8, W - 8, uy + 2);
    ctx.fillStyle = COLORS.ink; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.font = font(floorText(13), 'sc');
    var ups = progress.upgrades;
    ctx.fillText(ups.length ? 'Kept for good (yours only)' : 'Kept for good', 12, uy + 16);
    if (!ups.length) { ctx.fillStyle = COLORS.muted; fitText('Win a campaign to keep an upgrade', 12, uy + 38, W - 24, floorText(14), 'it', floorText(11)); }
    var step = Math.min(42, (W - 24) / Math.max(1, ups.length));
    for (i = 0; i < ups.length; i++) {
      var ux = 12 + step / 2 + i * step;
      upgradeIcon(ups[i], ux, uy + 39, Math.min(30, step - 6));
      hitboxes.push({ x: ux - Math.max(22, step / 2), y: uy + 17, w: Math.max(44, step), h: 41, action: { kind: 'upInfo', id: ups[i] } });
    }
    devCorner();
    if (mapSel) drawPlaceCard(campOf(mapSel));
    else if (mapInfo) drawUpgradeInfo(mapInfo);
  }
  // a tap on the map: the nearest marker within reach (44 px), or the label tapped
  function markerAt(pt) {
    var best = null, bd = 1e9, reach = Math.max(22, cssToLogical(26));
    for (var i = 0; i < mapMarks.length; i++) {
      var m = mapMarks[i], dx = pt.x - m.x, dy = pt.y - m.y, d = Math.sqrt(dx * dx + dy * dy);
      var inLab = pt.x >= m.lab.x && pt.x <= m.lab.x + m.lab.w && pt.y >= m.lab.y - 4 && pt.y <= m.lab.y + m.lab.h + 4;
      if (inLab) d = Math.min(d, reach - 1);
      if (d < reach && d < bd) { bd = d; best = m.id; }
    }
    return best;
  }
  function featureLine(c) {
    if (c.tutorial) return 'Plain gates only: the first campaign';
    if (c.finale) return 'Every gate type, and French allies';
    if (!c.featured || !DATA.gateKinds[c.featured]) return '';
    return 'New: ' + DATA.gateKinds[c.featured].plural;
  }
  // the place card: name, years, one line of flavour, its starting army, the gate kind it features, March
  function drawPlaceCard(c) {
    if (!c) return;
    var pw = W - 20, px = 10, tw = pw - 36, titleF = Math.max(cssToLogical(MIN_TITLE), 24), bodyF = floorText(16), smallF = floorText(14);
    var fl = wrapText(c.flavour || '', tw, bodyF, 'it'), feat = featureLine(c), lock = lockLine(c), m = canMarch(c);
    var sa = c.startArmy || (c.tutorial ? DATA._base.startArmy : null);
    var vg = ART && typeof ART.vignette === 'function' ? 64 : 0, eu = c.enemyUpgrades || [];
    var h = vg + 22 + titleF + 8 + smallF + 10 + fl.length * Math.round(bodyF * 1.3) + 12 + (sa ? smallF + 34 : 0) + (feat ? 30 : 0) + (eu.length ? 30 : 0) + (lock ? 28 : 0) + 64;
    dim();
    var py = Math.max(6, H - h - 8);
    var view = scrollBegin('mapcard', 0, H, py + h + 8, COLORS.paper);
    sheet(px, py, pw, h);
    if (vg && V9) ART.vignette(ctx, c.id, MID - 30, py + 14, 60, 60, { ring: 'single', won: isWon(c.id), locked: !canMarch(c) });
    else if (vg) { ART.vignette(ctx, c.id, MID - 30, py + 14, 60, 60, { ring: true }); if (!canMarch(c)) lockIcon(MID + 26, py + 64, 18); if (isWon(c.id)) drawMatchup('good', MID + 28, py + 18, 20, 1); }
    var y = py + vg + 22 + titleF / 2;
    ctx.fillStyle = COLORS.ink; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    fitText(c.name, MID, y, tw, titleF, 'sc', cssToLogical(MIN_TITLE));
    y += titleF / 2 + 8 + smallF / 2;
    ctx.fillStyle = COLORS.muted; fitText(c.years + (isWon(c.id) ? ' · won' : ''), MID, y, tw, smallF, 'num', smallF);
    y += smallF / 2 + 10;
    ctx.fillStyle = COLORS.ink; ctx.textBaseline = 'top';
    drawLines(fl, MID, y, bodyF, 'it', Math.round(bodyF * 1.3));
    y += fl.length * Math.round(bodyF * 1.3) + 6;
    doubleRule(px + 18, px + pw - 18, y); y += 12;
    ctx.textBaseline = 'middle';
    if (sa) {
      ctx.fillStyle = COLORS.muted; ctx.font = font(smallF, 'sc'); ctx.fillText('Starting army', MID, y + smallF / 2); y += smallF + 6;
      var sa2 = {}; for (var k in sa) sa2[k] = sa[k];
      if (!c.tutorial) progress.upgrades.forEach(function (id) { var u = LOGIC.upgradeById(DATA, id); if (u && u.startAdd) for (var q in u.startAdd) sa2[q] = (sa2[q] || 0) + u.startAdd[q]; });
      armyRow(sa2, MID, y + 12, 17, null); y += 28;
    }
    if (feat) {
      ctx.fillStyle = COLORS.ink;
      if (c.featured) { ctx.font = font(floorText(16)); var fw = ctx.measureText(feat).width; kindIcon(c.featured, MID - fw / 2 - 14, y + 12, 20, COLORS.ink, COLORS.paper); ctx.textAlign = 'center'; fitText(feat, MID + 12, y + 12, tw - 30, floorText(16), false, floorText(11)); }
      else { ctx.textAlign = 'center'; fitText(feat, MID, y + 12, tw, floorText(16), 'it', floorText(11)); }
      y += 30;
    }
    if (eu.length) {
      // the enemy's own upgrades: named, with their icons
      var eTxt = 'Their upgrades: ' + eu.map(function (id) { var u = LOGIC.upgradeById(DATA, id); return u ? u.name : id; }).join(', ');
      ctx.font = font(floorText(14), 'it'); var ew = Math.min(tw - 30 * eu.length, ctx.measureText(eTxt).width);
      for (var ei = 0; ei < eu.length; ei++) upgradeIcon(eu[ei], MID - ew / 2 - 14 - ei * 24, y + 12, 20);
      ctx.fillStyle = COLORS.enemy; ctx.textAlign = 'center';
      fitText(eTxt, MID + (eu.length - 1) * 12, y + 12, tw - 30 * eu.length, floorText(14), 'it', floorText(11));
      y += 30;
    }
    if (lock) { ctx.fillStyle = COLORS.enemy; fitText(lock, MID, y + 12, tw, floorText(16), 'it', floorText(11)); y += 28; }
    var bw = m ? (pw - 56) / 2 : pw - 80;
    if (m) { button(px + 20, py + h - 60, bw, 48, 'Back', 16, { kind: 'back' }, { fill: COLORS.muted });
             button(px + 36 + bw, py + h - 60, bw, 48, 'March', 18, { kind: 'march', id: c.id }, { fill: COLORS.enemy }); }
    else button(px + 40, py + h - 60, bw, 48, 'Back', 16, { kind: 'back' }, { fill: COLORS.muted });
    scrollEnd(view);
  }
  // ---------- QUICK PLAY (2026-12-10, BRIEF-quick-play.md): Quick Battle, Skirmish, Historic Battles ----------
  // Each mode is a one-place "campaign" (LOGIC.applyQuick) played by the same line-up, battle and report as always. Nothing
  // here writes campaign wins or upgrades: only progress.quick (tallies, best medal per historic battle, captions seen).
  var HIST_TEXT = (typeof FP_HISTORIC !== 'undefined' && FP_HISTORIC) ? FP_HISTORIC : null;
  var qp = { from: 'title', sel: null, note: false, sk: null,
             qb: { size: null, diff: 'even', fog: false, ups: false, strip: false, n: 0 } };
  var QB_SIZES = ['small', 'medium', 'large'], QB_DIFFS = ['even', 'outnumbered', 'favoured'];
  var QB_SIZE_W = { small: 'Small', medium: 'Medium', large: 'Large' }, QB_DIFF_W = { even: 'Even', outnumbered: 'Outnumbered', favoured: 'Favoured' };
  var MEDAL_W = ['', 'Bronze', 'Silver', 'Gold'], MEDAL_C = ['', '#A0672D', '#8E9499', '#C9A227'];
  function histData(id) { var L = DATA.historic || []; for (var i = 0; i < L.length; i++) if (L[i].id === id) return L[i]; return null; }
  function histText(id) {
    var h = HIST_TEXT && HIST_TEXT[id], d = histData(id) || {};
    return { title: (h && h.title) || d.title || id, year: String((h && h.year) || d.year || ''), place: (h && h.place) || '',
             briefing: (h && h.briefing) || 'Form your line and hold the field.',
             afterword: (h && h.afterword) || 'The Town Crier has not yet written what really happened here.',
             sources: (h && h.sources) || [] };
  }
  function baseStages() { return (DATA._base && DATA._base.stages) || DATA.stages; }
  function baseStreets() { return (DATA._base && DATA._base.streets) || DATA.music.streets; }
  function tunesOf(id) { var c = campOf(id); return c && c.tunes ? c.tunes : baseStreets(); }
  function rndOf(a) { return a[Math.floor(Math.random() * a.length)]; }
  function enemyArmy(cols, res) {
    var a = { inf: 0, cav: 0, art: 0 };
    (cols || []).forEach(function (c) { LOGIC.colParts(c).forEach(function (p) { if (p) a[p.type] += p.n; }); });
    if (res) a[res.type] += res.n;
    return a;
  }
  function leaveRun() {
    LOGIC.applyCampaign(DATA, 'williamsburg', {});
    run = null; battle = null; line = null; draft = null; crier = null; qp.note = false;
  }
  function openQuick(from) {
    leaveRun();
    if (from) qp.from = from;
    resetView('quick'); setScreen('quick'); sfx('rustle'); musicTo('title');
  }
  // the first Quick Play line-up of a fresh save shows the seal, reserve and two-rank captions once
  function quickTeach() {
    var fresh = !progress.quick.taught && !isWon('williamsburg');
    if (fresh) { progress.quick.taught = true; saveProgress(); return true; }
    taught.steer = taught.uneven = taught.reserve = taught.eres = taught.reserveSwipe = taught.gatesRow = taught.fog = true;
    taught.deep = taught.rearDone = taught.splitDone = true; hintSeen = true;
    return false;
  }
  function quickStart(spec, army, q) {
    LOGIC.applyQuick(DATA, spec);
    q.teach = quickTeach();
    taught.picks = Math.max(2, taught.picks || 0);
    run = blankRun(false);
    run.camp = 'quick'; run.quick = q; run.flankStreets = q.teach ? 0 : 1;
    run.army = LOGIC.addUnits(army, 'inf', 0); run.gathered = LOGIC.armyTotal(run.army);
    if (spec.deck) run.deck = spec.deck.slice();
    run.fog = makeFog(0); run.eresHidden = stageFog(0) && !!enemyRes(0);
    crier = null; draft = null; qp.note = false;
    startStage(0);
    if (!q.march) { enemyLine.y = FIELD_E; startLine(); }
  }
  // Quick Battle: a random backdrop, a random fair pair (LOGIC.quickBattle), straight to the line-up
  function startQuickBattle() {
    var o = qp.qb, size = o.size || (o.n === 0 ? 'medium' : rndOf(QB_SIZES));
    var roll = LOGIC.quickBattle(Math.random, { size: size, diff: o.diff });
    var th = rndOf(ART && ART.THEMES ? Object.keys(ART.THEMES) : ['williamsburg']);
    var stage = { id: 'quick-battle', name: 'Quick Battle', gatePairs: 0, reserve: true, deep: true,
                  enemy: roll.enemy.cols, enemyReserve: roll.enemy.reserve || undefined };
    o.n++;
    quickStart({ id: 'quick-battle', name: 'Quick Battle', theme: th, tune: rndOf(tunesOf(th)), stage: stage,
                 upgrades: o.ups ? progress.upgrades : [], startArmy: roll.army },
               roll.army, { mode: 'battle', march: false, size: size, diff: o.diff, theme: th });
    if (o.fog) {
      // fog: one column is shown, the others (and their seals) only when the battle starts
      var have = [0, 1, 2].filter(function (l) { return !!run.cols[l]; }), shown = rndOf(have);
      run.qfog = [0, 1, 2].map(function (l) { return l === shown || !run.cols[l]; });
    }
  }
  // Historic Battles: fixed armies (DATA.historic), straight to the line-up
  function startHistoric(id) {
    var h = histData(id), tx = histText(id);
    if (!h) return;
    var stage = { id: 'hist-' + id, name: tx.title, gatePairs: 0, reserve: true, deep: true, enemy: h.enemy, enemyReserve: h.enemyReserve || undefined };
    quickStart({ id: 'hist-' + id, name: tx.title, theme: h.theme, tune: h.tune, stage: stage, enemyUpgrades: h.enemyUpgrades || [], startArmy: h.army },
               h.army, { mode: 'historic', march: false, id: id });
  }
  // Skirmish: one place of any campaign, with the army and gates a player typically brings there (DATA.skirmish)
  var SK_KINDS = ['trade', 'risk', 'mult', 'rally', 'muster', 'militia'];
  function skirmInit() {
    if (qp.sk) return;
    var C = campaigns(), ks = SK_KINDS.slice().sort(function () { return Math.random() - 0.5; });
    qp.sk = { camp: rndOf(C).id, place: Math.floor(Math.random() * 6), kinds: {}, ups: false };
    qp.sk.kinds[ks[0]] = qp.sk.kinds[ks[1]] = true;
  }
  function skirmKinds() { return SK_KINDS.filter(function (k) { return qp.sk.kinds[k]; }); }
  function skirmPlace(cid, idx) {
    var c = campOf(cid), st = (c.stages || baseStages())[idx], S = DATA.skirmish && DATA.skirmish[cid] && DATA.skirmish[cid][idx];
    var army = S ? S.army : LOGIC.addUnits(LOGIC.addUnits(LOGIC.addUnits(c.startArmy || { inf: 6 }, 'inf', 9 * idx), 'cav', 4 * idx), 'art', 2 * idx);
    return { c: c, st: st, army: army, deck: S ? S.deck : (c.starterDeck || DATA._base ? (c.starterDeck || DATA._base.starterDeck) : DATA.starterDeck) };
  }
  // the gates: the place's typical deck, its kind gates only where that kind is on, plus the draft gates of every kind on
  function skirmDeck(deck, kinds) {
    var out = deck.filter(function (id) { var cd = cardById[id]; return cd && (!cd.kind || kinds.indexOf(cd.kind) >= 0); });
    kinds.forEach(function (k) {
      if (out.some(function (id) { return cardById[id].kind === k; })) return;
      DATA.cards.forEach(function (cd) { if (cd.set === k) out.push(cd.id); });
    });
    return out.length ? out : deck.slice();
  }
  function startSkirmish() {
    var sk = qp.sk, P = skirmPlace(sk.camp, sk.place), c = P.c, st = {}, k;
    for (k in P.st) if (Object.prototype.hasOwnProperty.call(P.st, k)) st[k] = P.st[k];
    st.deep = LOGIC.stageDeep(P.st, sk.place);
    var tunes = c.tunes || baseStreets();
    quickStart({ id: 'skirmish', name: st.name, theme: c.theme || c.id, tune: tunes[sk.place], pace: c.pace,
                 minIntensity: c.minIntensity ? c.minIntensity[sk.place] : 0, stage: st, kinds: skirmKinds(),
                 upgrades: sk.ups ? progress.upgrades : [], enemyUpgrades: c.enemyUpgrades || [], startArmy: P.army,
                 deck: skirmDeck(P.deck, skirmKinds()) },
               P.army, { mode: 'skirmish', march: true, camp: c.id, place: sk.place });
  }
  function openHist() { leaveRun(); qp.sel = null; resetView('qhist'); setScreen('qhist'); sfx('rustle'); musicTo('title'); }
  function openSkirm() { leaveRun(); skirmInit(); resetView('qskirm'); setScreen('qskirm'); sfx('rustle'); musicTo('title'); }
  // the battle is over: tallies and the best medal (saved; nothing else)
  function quickRecord() {
    var q = run.quick, won = bt.winner === 0, R = battle.report, Q = progress.quick;
    if (q.recorded) return;
    q.recorded = true;
    if (q.mode === 'battle') { Q.qb[1]++; if (won) Q.qb[0]++; }
    else if (q.mode === 'skirmish') { Q.sk[1]++; if (won) Q.sk[0]++; }
    else {
      var h = histData(q.id);
      q.medal = LOGIC.medalFor(won, R.now, h.medals);
      q.prev = Q.best[q.id] || 0;
      if (q.medal > q.prev) Q.best[q.id] = q.medal;
    }
    saveProgress();
  }
  function quickAction(a) {
    var k = a.kind, o = qp.qb, q = run && run.quick;
    if (k === 'qbattle') { o.strip = false; startQuickBattle(); }
    else if (k === 'qskirm') openSkirm();
    else if (k === 'qhist') openHist();
    else if (k === 'qhome') { leaveRun(); if (qp.from === 'map' && mapOpen()) openMap(); else { setScreen('title'); musicTo('title'); } }
    else if (k === 'qmenu') openQuick();
    else if (k === 'qagain') { if (!q) return; if (q.mode === 'battle') startQuickBattle(); else if (q.mode === 'skirmish') startSkirmish(); else startHistoric(q.id); }
    else if (k === 'qchange') { if (!q) return; if (q.mode === 'battle') { o.strip = true; startQuickBattle(); } else if (q.mode === 'skirmish') openSkirm(); else openHist(); }
    else if (k === 'qnote') { qp.note = true; resetView('qnote'); newPhase(); sfx('rustle'); }
    else if (k === 'qnoteClose') { qp.note = false; newPhase(); }
    // the Quick Battle set-up strip (changing anything rolls a new battle)
    else if (k === 'qsetup') { o.strip = !o.strip; if (line) line.idle = 0; sfx('tick'); }
    else if (k === 'qroll') startQuickBattle();
    else if (k === 'qsize') { o.size = QB_SIZES[(QB_SIZES.indexOf(q ? q.size : 'medium') + 1) % 3]; startQuickBattle(); }
    else if (k === 'qdiff') { o.diff = QB_DIFFS[(QB_DIFFS.indexOf(o.diff) + 1) % 3]; startQuickBattle(); }
    else if (k === 'qfog') { o.fog = !o.fog; startQuickBattle(); }
    else if (k === 'qups') { o.ups = !o.ups; startQuickBattle(); }
    // Historic Battles list
    else if (k === 'qhsel') { qp.sel = a.id; resetView('qhcard'); newPhase(); sfx('rustle'); }
    else if (k === 'qhback') { qp.sel = null; newPhase(); }
    else if (k === 'qhgo') { if (qp.sel) startHistoric(qp.sel); }
    // Skirmish set-up
    else if (k === 'qscamp') { qp.sk.camp = campaigns()[a.index].id; sfx('tick'); }
    else if (k === 'qsplace') { qp.sk.place = a.index; sfx('tick'); }
    else if (k === 'qskind') { qp.sk.kinds[SK_KINDS[a.index]] = !qp.sk.kinds[SK_KINDS[a.index]]; sfx('tick'); }
    else if (k === 'qsups') { qp.sk.ups = !qp.sk.ups; sfx('tick'); }
    else if (k === 'qsrand') { qp.sk = null; skirmInit(); sfx('tick'); }
    else if (k === 'qsgo') startSkirmish();
  }

  // ---- drawing ----
  function qpHeader(title, backAction) {
    ctx.fillStyle = COLORS.ink; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    fitText(title, 14, 25, W - 100, 26, 'sc', cssToLogical(MIN_TITLE));
    button(W - 84, 5, 76, 40, 'Back', 14, backAction, { fill: COLORS.muted });
    doubleRule(8, W - 8, 48);
  }
  function drawMedal(m, cx, cy, r) {
    if (!m) return;
    ctx.save();
    ctx.fillStyle = m === 3 ? COLORS.enemy : m === 2 ? '#2F4A6B' : COLORS.good;
    ctx.beginPath(); ctx.moveTo(cx - r * 0.7, cy - r * 1.9); ctx.lineTo(cx - r * 0.15, cy - r * 0.6); ctx.lineTo(cx + r * 0.15, cy - r * 0.6); ctx.lineTo(cx + r * 0.7, cy - r * 1.9); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fillStyle = MEDAL_C[m]; ctx.fill();
    ctx.lineWidth = Math.max(1.2, r * 0.12); ctx.strokeStyle = COLORS.ink; ctx.stroke();
    ctx.beginPath(); ctx.arc(cx, cy, r * 0.72, 0, Math.PI * 2); ctx.lineWidth = Math.max(0.6, r * 0.05); ctx.stroke();
    ctx.fillStyle = COLORS.ink; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = font(Math.max(9, r * 0.95), 'sc');
    ctx.fillText(MEDAL_W[m].charAt(0), cx, cy + 1);
    ctx.restore();
  }
  // the Quick Play sheet: three large choices (measured; scrolls when it cannot fit)
  function drawQuickSheet() {
    ART.paper(ctx, 0, 0, W, { h: H, dpr: devScale(), seed: 31 });
    var Q = progress.quick, best = 0, top = 0, k;
    for (k in Q.best) { best++; top = Math.max(top, Q.best[k] || 0); }
    var modeArt = !!(ART && typeof ART.modeIcon === 'function');
    var items = [
      { k: 'qbattle', t: 'Quick Battle', l: 'A random battle. Form your line and fight. About a minute.', s: Q.qb[1] ? 'Won ' + Q.qb[0] + ' of ' + Q.qb[1] : '', v: 'battle', mode: 'quick-battle' },
      { k: 'qskirm', t: 'Skirmish', l: 'One place: march, form your line, fight. About two minutes.', s: Q.sk[1] ? 'Won ' + Q.sk[0] + ' of ' + Q.sk[1] : '', v: 'boston', mode: 'skirmish' },
      { k: 'qhist', t: 'Historic Battles', l: 'Six famous fights with fixed armies. Can you match the record?', s: best ? 'Medals: ' + best + ' of 6' : '', v: 'yorktown', mode: 'historic' }];
    var bodyF = floorText(16), cw = W - 24, tw = cw - 96, i, hs = [];
    for (i = 0; i < 3; i++) { var ln = wrapText(items[i].l, tw, bodyF, 'it'); items[i].ln = ln; hs.push(Math.max(96, 20 + 26 + ln.length * Math.round(bodyF * 1.25) + (items[i].s ? 22 : 0) + 10)); }
    var gap = H < 600 ? 8 : 14, contentH = 56 + hs[0] + hs[1] + hs[2] + gap * 3 + 30;
    var view = scrollBegin('quick', 0, H, contentH, COLORS.bg);
    qpHeader('Quick Play', { kind: 'qhome' });
    var y = 58 + (contentH < H ? Math.min(30, (H - contentH) / 3) : 0);
    for (i = 0; i < 3; i++) {
      var it = items[i], h = hs[i];
      paperBox(12, y, cw, h, { lw: 2, double: true });
      if (modeArt) ART.modeIcon(ctx, it.mode, 14 + 6 + 30, y + h / 2, 60, it.mode === 'historic' && top ? { medal: top } : {});
      else if (it.v === 'battle') { drawBadge('inf', 40, y + h / 2 - 16, 24); drawBadge('cav', 28, y + h / 2 + 12, 24); drawBadge('art', 52, y + h / 2 + 12, 24); }
      else if (ART && ART.vignette) ART.vignette(ctx, it.v, 14 + 6, y + h / 2 - 30, 60, 60, { ring: true });
      ctx.fillStyle = COLORS.ink; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
      fitText(it.t, 88, y + 26, tw, 24, 'sc', 15);
      ctx.textBaseline = 'top'; ctx.fillStyle = COLORS.ink;
      for (var j = 0; j < it.ln.length; j++) { ctx.font = font(bodyF, 'it'); ctx.fillText(it.ln[j], 88, y + 42 + j * Math.round(bodyF * 1.25)); }
      if (it.s) { ctx.fillStyle = COLORS.good; ctx.textBaseline = 'middle'; fitText(it.s, 88, y + h - 18, tw, floorText(14), 'num', floorText(11)); }
      ctx.fillStyle = COLORS.enemy; ctx.textAlign = 'right'; ctx.textBaseline = 'middle'; ctx.font = font(28, 'sc'); ctx.fillText('›', 12 + cw - 12, y + 26);
      hitboxes.push({ x: 12, y: y, w: cw, h: h, action: { kind: it.k } });
      y += h + gap;
    }
    scrollEnd(view);
  }
  // Historic Battles: six cards, then a card's sheet (briefing, both armies, medals, Fight)
  function drawHistList() {
    ART.paper(ctx, 0, 0, W, { h: H, dpr: devScale(), seed: 32 });
    var L = DATA.historic || [], rowH = 74, noteF = floorText(14), nl = wrapText('Stylised battles on real ground: the Crier tells what really happened.', W - 32, noteF, 'it');
    var contentH = 56 + nl.length * Math.round(noteF * 1.25) + 10 + L.length * (rowH + 6) + 16;
    var view = scrollBegin('qhist', 0, H, contentH, COLORS.bg);
    qpHeader('Historic Battles', { kind: 'qmenu' });
    var y = 56;
    ctx.fillStyle = COLORS.muted; ctx.textAlign = 'center'; ctx.textBaseline = 'top';
    for (var n = 0; n < nl.length; n++) { ctx.font = font(noteF, 'it'); ctx.fillText(nl[n], MID, y + n * Math.round(noteF * 1.25)); }
    y += nl.length * Math.round(noteF * 1.25) + 10;
    for (var i = 0; i < L.length; i++) {
      var h = L[i], tx = histText(h.id), m = progress.quick.best[h.id] || 0;
      paperBox(12, y, W - 24, rowH, { lw: 1.5 });
      var plate = !!(ART && typeof ART.battleIcon === 'function');
      if (plate) ART.battleIcon(ctx, h.id, 22, y + 6, 54, 54, { medal: m || null });   // the medal tab hangs ~7 px below
      else if (ART && ART.vignette) ART.vignette(ctx, h.theme, 20, y + 9, 56, 56, { ring: true });
      ctx.fillStyle = COLORS.ink; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
      fitText(tx.title, 86, y + 26, W - 24 - 86 - 50, 20, 'sc', floorText(13));
      var subW = W - 24 - 86 - (plate ? 60 : 50), sub = tx.year + (tx.place ? ' · ' + tx.place : '');
      ctx.font = font(floorText(11), 'num'); if (plate && ctx.measureText(sub).width > subW) sub = tx.year + (tx.place ? ' · ' + tx.place.split(',')[0] : '');   // narrow screens: the town only
      ctx.fillStyle = COLORS.muted; fitText(sub, 86, y + 50, subW, floorText(14), 'num', floorText(11));
      if (m && plate) {
        ctx.textAlign = 'center'; ctx.fillStyle = COLORS.muted; ctx.font = font(floorText(12), 'it'); ctx.fillText('Best', W - 42, y + rowH / 2 - 9);
        ctx.fillStyle = COLORS.ink; fitText(MEDAL_W[m], W - 42, y + rowH / 2 + 9, 48, floorText(13), 'sc', 10);
      } else if (m) drawMedal(m, W - 40, y + rowH / 2 + 8, 14);
      else { ctx.fillStyle = COLORS.muted; ctx.textAlign = 'center'; ctx.font = font(floorText(12), 'it'); ctx.fillText('no medal', W - 42, y + rowH / 2); }
      hitboxes.push({ x: 12, y: y, w: W - 24, h: rowH, action: { kind: 'qhsel', id: h.id } });
      y += rowH + 6;
    }
    scrollEnd(view);
    if (qp.sel) drawHistCard(qp.sel);
  }
  function drawHistCard(id) {
    var h = histData(id), tx = histText(id), pw = W - 20, px = 10, tw = pw - 36;
    var titleF = Math.max(cssToLogical(MIN_TITLE), 24), bodyF = floorText(16), smallF = floorText(14);
    var bl = wrapText(tx.briefing, tw, bodyF, 'it'), E = enemyArmy(h.enemy, h.enemyReserve), best = progress.quick.best[id] || 0;
    var ht = 14 + 60 + 10 + titleF + 6 + smallF + 10 + bl.length * Math.round(bodyF * 1.3) + 10 + 2 * (smallF + 30) + 10 + smallF + 8 + (best ? smallF + 8 : 0) + 64;
    dim();
    var py = Math.max(6, H - ht - 8);
    var view = scrollBegin('qhcard', 0, H, py + ht + 8, COLORS.paper);
    sheet(px, py, pw, ht);
    if (ART && typeof ART.battleIcon === 'function') ART.battleIcon(ctx, id, MID - 30, py + 12, 60, 60, { medal: best || null });
    else if (ART && ART.vignette) ART.vignette(ctx, h.theme, MID - 30, py + 14, 60, 60, { ring: true });
    var y = py + 84 + titleF / 2;
    ctx.fillStyle = COLORS.ink; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    fitText(tx.title, MID, y, tw, titleF, 'sc', cssToLogical(MIN_TITLE));
    y += titleF / 2 + 6 + smallF / 2;
    ctx.fillStyle = COLORS.muted; fitText(tx.year + (tx.place ? ' · ' + tx.place : ''), MID, y, tw, smallF, 'num', floorText(11));
    y += smallF / 2 + 10;
    ctx.fillStyle = COLORS.ink; ctx.textBaseline = 'top';
    drawLines(bl, MID, y, bodyF, 'it', Math.round(bodyF * 1.3));
    y += bl.length * Math.round(bodyF * 1.3) + 10;
    ctx.textBaseline = 'middle';
    ctx.fillStyle = COLORS.good; ctx.font = font(smallF, 'sc'); ctx.fillText('Your army', MID, y + smallF / 2); y += smallF + 4;
    armyRow(h.army, MID, y + 12, 16, null); y += 26; ctx.textAlign = 'center';
    ctx.fillStyle = COLORS.enemy; ctx.font = font(smallF, 'sc'); ctx.fillText('Theirs' + (h.enemyReserve ? ' (with a reserve)' : ''), MID, y + smallF / 2); y += smallF + 4;
    armyRow(E, MID, y + 12, 16, null); y += 36; ctx.textAlign = 'center';
    ctx.fillStyle = COLORS.ink; fitText('Left standing: Silver ' + h.medals.silver + ' · Gold ' + h.medals.gold + ' (a win: Bronze)', MID, y + smallF / 2, tw, smallF, 'it', floorText(11));
    y += smallF + 8;
    if (best) { ctx.fillStyle = COLORS.good; fitText('Your best: ' + MEDAL_W[best], MID, y + smallF / 2, tw, smallF, 'sc', floorText(11)); }
    var bw = (pw - 56) / 2;
    button(px + 20, py + ht - 60, bw, 48, 'Back', 16, { kind: 'qhback' }, { fill: COLORS.muted });
    button(px + 36 + bw, py + ht - 60, bw, 48, 'Form the line', 16, { kind: 'qhgo' }, { fill: COLORS.enemy });
    scrollEnd(view);
  }
  // Skirmish set-up: campaign (a row of vignettes), place (six numbered seals with names), gate types, upgrades, March
  function drawSkirmSetup() {
    ART.paper(ctx, 0, 0, W, { h: H, dpr: devScale(), seed: 33 });
    var sk = qp.sk, C = campaigns(), c = campOf(sk.camp), P = skirmPlace(sk.camp, sk.place), stages = c.stages || baseStages();
    var head = floorText(14), vs = Math.min(40, (W - 20) / C.length - 4), bh = 44, gap = 6, ownUps = progress.upgrades.length > 0;
    var contentH = 56 + head + 8 + vs + 8 + head + 6 + head + 8 + 3 * (bh + gap) + head + 8 + 2 * (bh + gap) + (ownUps ? bh + gap : 0) + 10 + 2 * (head + 30) + 64;
    var view = scrollBegin('qskirm', 0, H, contentH, COLORS.bg);
    qpHeader('Skirmish', { kind: 'qmenu' });
    var y = 56, i, x = 10, w = W - 20;
    function headLine(t, right) { ctx.fillStyle = COLORS.ink; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.font = font(head, 'sc'); ctx.fillText(t, x + 2, y + head / 2);
      if (right) { ctx.textAlign = 'right'; ctx.fillStyle = COLORS.muted; fitText(right, x + w - 2, y + head / 2, w * 0.6, head, 'it', floorText(11)); } y += head + 8; }
    function toggle(bx, by, bw, label, on, action, sub) {
      paperBox(bx, by, bw, bh, { stroke: on ? COLORS.good : COLORS.ink, lw: on ? 3 : 1.2, fill: on ? '#E4EADB' : COLORS.paper });
      ctx.fillStyle = on ? COLORS.good : COLORS.ink; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
      if (on) drawCheck(bx + 12, by + bh / 2, 11, COLORS.good, 2.5);
      if (sub) kindIcon(sub, bx + 32, by + bh / 2, 18, COLORS.ink, COLORS.paper);
      fitText(label, bx + (sub ? 44 : 24), by + bh / 2 + 1, bw - (sub ? 48 : 28), floorText(14), false, floorText(11));
      hitboxes.push({ x: bx, y: by, w: bw, h: bh, action: action });
    }
    headLine('Campaign', c.name);
    var step = (w) / C.length;
    for (i = 0; i < C.length; i++) {
      var cx = x + step * i + step / 2, on = C[i].id === sk.camp;
      if (ART && ART.vignette) ART.vignette(ctx, C[i].id, cx - vs / 2, y, vs, vs, { ring: 'single' });
      if (on) { ctx.lineWidth = 3; ctx.strokeStyle = COLORS.ochre; ctx.beginPath(); ctx.arc(cx, y + vs / 2, vs / 2 + 3, 0, Math.PI * 2); ctx.stroke(); }
      hitboxes.push({ x: cx - step / 2, y: y - 4, w: step, h: vs + 8, action: { kind: 'qscamp', index: i } });
    }
    y += vs + 8;
    headLine('Place');
    var pw2 = (w - gap) / 2;
    for (i = 0; i < 6; i++) {
      var bx = x + (i % 2) * (pw2 + gap), by = y + Math.floor(i / 2) * (bh + gap), sel = i === sk.place;
      paperBox(bx, by, pw2, bh, { stroke: sel ? COLORS.ochre : COLORS.ink, lw: sel ? 3 : 1.2, fill: sel ? '#F3E2B8' : COLORS.paper });
      ctx.fillStyle = sel ? COLORS.enemy : COLORS.ink; ctx.beginPath(); ctx.arc(bx + 18, by + bh / 2, 12, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = COLORS.bg; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = font(15, 'num'); ctx.fillText(String(i + 1), bx + 18, by + bh / 2 + 1);
      ctx.fillStyle = COLORS.ink; ctx.textAlign = 'left';
      fitText(stages[i] ? stages[i].name : '', bx + 36, by + bh / 2 + 1, pw2 - 42, floorText(14), false, floorText(10));
      hitboxes.push({ x: bx, y: by, w: pw2, h: bh, action: { kind: 'qsplace', index: i } });
    }
    y += 3 * (bh + gap);
    headLine('Gates', 'plain gates always');
    var kw = (w - 2 * gap) / 3;
    for (i = 0; i < SK_KINDS.length; i++) toggle(x + (i % 3) * (kw + gap), y + Math.floor(i / 3) * (bh + gap), kw, DATA.gateKinds[SK_KINDS[i]].name, !!sk.kinds[SK_KINDS[i]], { kind: 'qskind', index: i }, SK_KINDS[i]);
    y += 2 * (bh + gap);
    if (ownUps) { toggle(x, y, w, 'Use my upgrades (' + progress.upgrades.length + ')', sk.ups, { kind: 'qsups' }); y += bh + gap; }
    y += 6;
    ctx.fillStyle = COLORS.good; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = font(head, 'sc');
    ctx.fillText('You arrive with', MID, y + head / 2); y += head + 4;
    armyRow(P.army, MID, y + 12, 16, null); y += 26; ctx.textAlign = 'center';
    var E = enemyArmy(P.st.enemy, P.st.enemyReserve);
    ctx.fillStyle = COLORS.enemy; ctx.font = font(head, 'sc'); fitText('Their line' + (P.st.fog ? ' (fog on the march)' : ''), MID, y + head / 2, w, head, 'sc', floorText(11)); y += head + 4;
    armyRow(E, MID, y + 12, 16, null); y += 34;
    var bw = (w - 2 * gap) / 3;
    button(x, y, bw, 48, 'Random', 14, { kind: 'qsrand' }, { fill: COLORS.muted });
    button(x + bw + gap, y, 2 * bw + gap, 48, 'March', 18, { kind: 'qsgo' }, { fill: COLORS.enemy });
    scrollEnd(view);
  }
  // the Quick Battle set-up strip: collapsed, two small controls beside FIGHT; open, one row of controls over the header
  function drawQuickStripToggle(by, bh) {
    var o = qp.qb, q = run.quick;
    button(4, by + 4, 60, bh - 8, o.strip ? 'Close' : 'Set-up', 12, { kind: 'qsetup' }, { fill: COLORS.muted });
    button(W - 64, by + 4, 60, bh - 8, 'New', 13, { kind: 'qroll' }, { fill: COLORS.good });
    if (!o.strip) return;
    var hy = HUD_H + 1 + topExtra, items = [
      { t: QB_SIZE_W[q.size], k: 'qsize' }, { t: QB_DIFF_W[o.diff], k: 'qdiff' }, { t: o.fog ? 'Fog on' : 'Fog off', k: 'qfog' }];
    if (progress.upgrades.length) items.push({ t: o.ups ? 'Upgrades on' : 'Upgrades off', k: 'qups' });
    var g = 4, bw = (W - 8 - g * (items.length - 1)) / items.length;
    ctx.fillStyle = 'rgba(241,230,207,0.96)'; ctx.fillRect(0, hy - 2, W, 46);
    for (var i = 0; i < items.length; i++) button(4 + i * (bw + g), hy, bw, 40, items[i].t, 12, { kind: items[i].k }, { fill: COLORS.ink });
  }
  // the report for Quick Play: the usual rows, their line and the reason; the tally or the medal; Again / Change / Back
  function drawQuickResult() {
    var won = bt.winner === 0, R = battle.report, q = run.quick;
    if (qp.note && q.mode === 'historic') { drawHistNote(q.id); return; }
    var a = Math.min(1, (battle.endT - RESULT_AT) / 0.2), nRows = repRowCount(R);
    var rl = reasonLines(battle.reason, W - 60, 17), hist = q.mode === 'historic', h = hist ? histData(q.id) : null;
    var extraH = hist ? 52 + 54 : 26;
    var pw = W - 28, px = 14, ph = 46 + nRows * REP_ROW + 8 + 24 + rl.length * 20 + 6 + extraH + 50 + 14;
    var py = Math.max(HUD_H + 6 + topExtra, Math.min((FIELD_E + FIELD_P) / 2 - ph / 2, regroupY() - 70 - ph));
    if (py + ph > H - 4) py = Math.max(4, H - 4 - ph);
    if (!battle.stamped) { battle.stamped = true; sfx(won ? 'stamp' : 'thud'); }
    ctx.globalAlpha = a;
    paperBox(px, py, pw, ph, { lw: 2, double: true });
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = font(30, 'sc'); ctx.fillStyle = won ? COLORS.good : COLORS.bad;
    ctx.fillText(won ? (hist ? histText(q.id).title + ' won' : q.mode === 'skirmish' ? 'Place won!' : 'Victory!') : 'Overrun!', MID, py + 25);
    var y = py + 46;
    drawReportRows(R, px + 14, y, pw - 28, { noBack: true });
    y += nRows * REP_ROW + 8;
    ctx.fillStyle = 'rgba(43,33,24,0.3)'; ctx.fillRect(px + 18, y - 4, pw - 36, 1);
    ctx.textAlign = 'center'; ctx.fillStyle = COLORS.enemy;
    fitText(theirLineText(R), MID, y + 10, pw - 30, 16, 'num', 11);
    y += 24;
    ctx.fillStyle = COLORS.ink;
    for (var ri = 0; ri < rl.length; ri++) fitText(rl[ri], MID, y + 9 + ri * 20, pw - 30, 17, 'it', 12);
    y += rl.length * 20 + 6;
    var Q = progress.quick;
    if (hist) {
      var m = q.medal || 0;
      if (m && ART && typeof ART.battleIcon === 'function') ART.battleIcon(ctx, q.id, px + 16, y + 2, 42, 42, { medal: m });
      else if (m) drawMedal(m, px + 40, y + 28, 15);
      ctx.textAlign = 'left'; ctx.fillStyle = m ? COLORS.ink : COLORS.bad;
      fitText(m ? MEDAL_W[m] + ' medal: ' + R.now + ' left standing' : 'No medal: the field was lost', px + (m ? 64 : 20), y + 16, pw - (m ? 84 : 40), 17, 'sc', 12);
      ctx.fillStyle = COLORS.muted;
      var nx = m < 3 ? (m < 2 ? 'Silver from ' + h.medals.silver + ' standing, gold from ' + h.medals.gold : 'Gold from ' + h.medals.gold + ' standing') : 'The best there is';
      fitText(nx + (m > (q.prev || 0) && q.prev ? ' · new best' : ''), px + (m ? 64 : 20), y + 38, pw - (m ? 84 : 40), floorText(14), 'it', floorText(11));
      y += 52;
      button(px + 30, y + 2, pw - 60, 44, 'What really happened', 15, a >= 1 ? { kind: 'qnote' } : null, { fill: styleOf('inf').fill });
      y += 54;
    } else {
      var T = q.mode === 'battle' ? Q.qb : Q.sk;
      ctx.fillStyle = COLORS.good; ctx.textAlign = 'center';
      fitText((q.mode === 'battle' ? 'Quick battles: ' : 'Skirmishes: ') + T[0] + ' won of ' + T[1], MID, y + 12, pw - 30, 16, 'num', 11);
      y += 26;
    }
    ctx.globalAlpha = 1;
    var ready = battle.endT >= RESULT_END, g = 8, bw = (pw - 28 - 2 * g) / 3, by = py + ph - 60;
    ctx.globalAlpha = a * (ready ? 1 : 0.5);
    var acts = [['Again', 'qagain', won ? COLORS.good : COLORS.enemy], ['Change', 'qchange', COLORS.ink], ['Back', 'qmenu', COLORS.muted]];
    for (var bi = 0; bi < 3; bi++) button(px + 14 + bi * (bw + g), by, bw, 46, acts[bi][0], 16, ready ? { kind: acts[bi][1] } : null, { fill: ready ? acts[bi][2] : COLORS.disabled });
    ctx.globalAlpha = 1;
    battle.sheet = { y: py, h: ph };
  }
  // "what really happened": the history file's afterword in full, its sources listed small (measured, then it scrolls)
  function drawHistNote(id) {
    var tx = histText(id), pw = W - 20, px = 10, tw = pw - 40, bodyF = floorText(16), srcF = floorText(12);
    var al = wrapText(tx.afterword, tw, bodyF, false), src = [];
    tx.sources.forEach(function (s) { var t = (s.title || '') + (s.url ? ' (' + String(s.url).replace(/^https?:\/\/(www\.)?/, '').split('/')[0] + ')' : ''); src = src.concat(wrapText(t, tw, srcF, 'it')); });
    var ph = 30 + 30 + 22 + 14 + al.length * Math.round(bodyF * 1.35) + 14 + (src.length ? srcF + 8 + src.length * Math.round(srcF * 1.3) : 0) + 16 + 60;
    dim();
    var top0 = HUD_H + topExtra + 2, py = Math.max(top0 + 4, (H - ph) / 2);
    var view = scrollBegin('qnote', top0, H, py + ph + 8 - top0, COLORS.paper);
    sheet(px, py, pw, ph);
    var y = py + 30;
    ctx.fillStyle = COLORS.enemy; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    fitText('What really happened', MID, y, tw, 24, 'sc', cssToLogical(MIN_TITLE)); y += 30;
    ctx.fillStyle = COLORS.muted; fitText(tx.title + ', ' + tx.year + (tx.place ? ' · ' + tx.place : ''), MID, y, tw, floorText(15), 'num', floorText(11)); y += 22;
    doubleRule(px + 18, px + pw - 18, y); y += 14;
    ctx.fillStyle = COLORS.ink; ctx.textBaseline = 'top'; ctx.textAlign = 'left';
    for (var i = 0; i < al.length; i++) { ctx.font = font(bodyF); ctx.fillText(al[i], px + 20, y + i * Math.round(bodyF * 1.35)); }
    y += al.length * Math.round(bodyF * 1.35) + 14;
    if (src.length) {
      ctx.fillStyle = COLORS.muted; ctx.font = font(srcF, 'sc'); ctx.fillText('Sources', px + 20, y); y += srcF + 8;
      for (i = 0; i < src.length; i++) { ctx.font = font(srcF, 'it'); ctx.fillText(src[i], px + 20, y + i * Math.round(srcF * 1.3)); }
    }
    ctx.textBaseline = 'middle';
    button(px + 40, py + ph - 60, pw - 80, 46, 'Back to the report', 15, { kind: 'qnoteClose' }, { fill: COLORS.muted });
    scrollEnd(view);
  }

  // ---------- THE ENDING (2026-12-22, BRIEF-ending.md): Yorktown won -> the surrender field (C) -> two years more (D)
  // -> the road home (E) -> the regimental record (B) -> the map ----------
  // One screen ('ending') with a scene letter. Every number is the player's own (endData); every line of history is
  // FP_ENDING (game/src/ending-text.js, the history agent's file). Nothing here touches the battle rules: the scenes are
  // drawn from their own small lists. Skip: next scene; twice within a second, or held, straight to the record.
  var ENDT = (typeof FP_ENDING !== 'undefined' && FP_ENDING) ? FP_ENDING : null;
  var end = null;      // { scene, t, data, C, D, E, B, skipAt, skipDown }
  function etext(path, dflt) {
    var o = ENDT, p = path.split('.');
    for (var i = 0; i < p.length && o != null; i++) o = o[p[i]];
    return o === undefined || o === null || o === '' ? dflt : o;
  }
  // sample figures for the Dev sheet when the war is not won in this save
  var SAMPLE_REC = [[86, 41], [104, 58], [97, 49], [131, 77], [118, 52], [109, 47], [126, 71], [148, 66]];
  var SAMPLE_ARMY = { inf: 46, cav: 19, art: 14 };
  function todayStr() { var d = new Date(), p = function (n) { return (n < 10 ? '0' : '') + n; }; return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()); }
  function dateWords(s) {
    var m = /^(\d{4})-(\d\d)-(\d\d)$/.exec(s || '');
    return m ? (+m[3]) + ' ' + ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'][m[2] - 1] + ' ' + m[1] : '';
  }
  // n soldiers split by the usual mix of an army at Yorktown's last place (for saves from before the army was kept)
  function typicalSplit(n) {
    var S = DATA.skirmish && DATA.skirmish.yorktown, m = S && S.length ? S[S.length - 1].army : { inf: 34, cav: 31, art: 24 };
    var t = m.inf + m.cav + m.art || 1, c = Math.round(n * m.cav / t), a = Math.round(n * m.art / t);
    return { inf: Math.max(0, n - c - a), cav: c, art: a };
  }
  // the numbers of this war. over (a dev win, the test hook): { army, rec: { yorktown: { raised, fell } }, sample, name, medals }
  function endData(over) {
    over = over || {};
    var sample = !!over.sample || (!progress.warWon && !over.rec), D = { sample: sample, rows: [], raised: 0, fell: 0, won: 0, approx: false };
    var C = campaigns(), order = [], i, id;
    (progress.wonOrder || []).forEach(function (x) { if (campOf(x) && order.indexOf(x) < 0) order.push(x); });
    C.forEach(function (c) { if (order.indexOf(c.id) < 0) order.push(c.id); });
    // Williamsburg is always the first and the finale always the last
    var first = order.filter(function (x) { return campOf(x).tutorial; }), lastC = order.filter(function (x) { return campOf(x).finale; });
    order = first.concat(order.filter(function (x) { return !campOf(x).tutorial && !campOf(x).finale; }), lastC);
    for (i = 0; i < order.length; i++) {
      id = order[i];
      var c = campOf(id), r = (over.rec && over.rec[id]) || (over.sample ? null : progress.record[id]);
      if (!r && (sample || over.rec)) { var s = SAMPLE_REC[C.indexOf(c)] || [90, 40]; r = { raised: s[0], fell: s[1] }; }
      var up = progress.after[id] || (sample && !c.finale ? (DATA.upgrades[i] || {}).id : null);
      D.rows.push({ c: c, id: id, raised: r ? r.raised : 0, fell: r ? r.fell : 0, known: !!r, up: up && LOGIC.upgradeById(DATA, up) ? up : null });
      if (r) { D.raised += r.raised; D.fell += r.fell; }
      if (isWon(id) || sample || over.rec) D.won++;
    }
    var last = D.rows[D.rows.length - 1], army = over.army || (sample ? SAMPLE_ARMY : progress.finale);
    if (!army) { D.approx = true; army = typicalSplit(Math.max(3, last && last.known ? last.raised - last.fell : 80)); }
    D.army = { inf: army.inf | 0, cav: army.cav | 0, art: army.art | 0 };
    D.stand = D.army.inf + D.army.cav + D.army.art;
    if (!D.stand) { D.army.inf = D.stand = 1; }
    D.raised = Math.max(D.raised, D.stand + (last ? last.fell : 0));
    var worst = null;
    D.rows.forEach(function (R) { if (R.known && R.raised > 0 && (!worst || R.fell / R.raised > worst.fell / worst.raised)) worst = R; });
    D.worst = worst;
    var best = over.medals || progress.quick.best; D.medals = [];
    (ART && ART.BATTLES || []).forEach(function (b) { if (best[b]) D.medals.push({ id: b, m: best[b] }); });
    D.name = over.name || progress.regName || '';
    D.keep = !sample && !over.rec;      // only a real, saved win writes the name and the date
    return D;
  }

  function openEnding(over, scene) {
    if (!over && run && run.dev && run.camp && campOf(run.camp).finale) {   // a dev start's win: its own army, not saved
      var f = run.fell + (run.scouted || 0);
      over = { army: run.army, rec: { yorktown: { raised: Math.max(run.gathered, LOGIC.armyTotal(run.army) + f), fell: f } } };
    }
    LOGIC.applyCampaign(DATA, 'williamsburg', {});
    run = null; battle = null; line = null; draft = null; crier = null; floats = []; joiners = [];
    end = { scene: '', t: 0, data: endData(over), skipAt: -1e9, skipDown: 0 };
    startScene(scene || 'C');
  }
  var END_NEXT = { C: 'D', D: 'E', E: 'B' };
  function startScene(s) {
    end.scene = s; end.t = 0; end.hold = false;
    if (s === 'C') initC(); else if (s === 'D') initD(); else if (s === 'E') initE(); else initB();
    setScreen('ending');
    musicTo('end' + s);
  }
  function nextScene() { if (end && END_NEXT[end.scene]) startScene(END_NEXT[end.scene]); }
  function skipTap() {
    var now = performance.now(), twice = now - end.skipAt < 1000;
    end.skipAt = now; end.skipDown = 0;
    if (twice) startScene('B'); else nextScene();
  }
  function updateEnding(dt) {
    if (!end) return;
    // the small tab held down: straight to the record
    if (end.skipDown && performance.now() - end.skipDown > 600) { end.skipDown = 0; drag = null; if (end.scene !== 'B') { startScene('B'); return; } }
    end.t += dt;
    if (end.scene === 'C') updateC(dt); else if (end.scene === 'D') updateD(dt); else if (end.scene === 'E') updateE(dt);
  }
  // the Skip tab (and the mute speaker) of a scene: always there, always takes the tap
  function endTabs(row) {
    var x = W - 62, y = 6, w = 56, h = 34;
    paperBox(x, y, w, h, { lw: 1.5 });
    ctx.fillStyle = COLORS.ink; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    fitText('Skip', x + w / 2, y + h / 2 + 1, w - 10, floorText(17), 'sc', floorText(11));
    if (row) drawMute(W - 98, 9); else { ctx.fillStyle = 'rgba(247,239,220,0.8)'; ctx.fillRect(W - 48, 47, 28, 28); drawMute(W - 48, 47); }
    hitboxes.push({ x: x - 6, y: 0, w: w + 12, h: 43, action: { kind: 'endSkip' } });
  }
  // wrapped with even lines (no single word left over on the last one)
  function evenWrap(text, w, f, style) {
    var ls = wrapText(text, w, f, style), n = ls.length;
    for (var k = 0.95; n > 1 && k > 0.5; k -= 0.05) { var t = wrapText(text, w * k, f, style); if (t.length > n) break; ls = t; }
    return ls;
  }
  // a caption slip: wrapped, on paper; fades in from t = 0
  function endCaption(text, x, y, w, t, alpha) {
    var f = floorText(17), lh = Math.round(f * 1.22), ls = evenWrap(text, w - 22, f, 'it'), h = ls.length * lh + 14;
    ctx.globalAlpha = Math.max(0, Math.min(1, t / 0.45)) * (alpha === undefined ? 1 : Math.max(0, alpha));
    paperBox(x, y, w, h, { lw: 1.5 });
    ctx.fillStyle = COLORS.ink; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    drawLines(ls, x + w / 2, y + 8 + lh / 2, f, 'it', lh);
    ctx.globalAlpha = 1;
  }
  function endVeil(a) { if (a <= 0) return; ctx.globalAlpha = Math.min(1, a); ctx.fillStyle = COLORS.bg; ctx.fillRect(0, 0, W, H); ctx.globalAlpha = 1; }

  // ----- stand-in figures (until the art kit has them): recoloured infantry sprites and two small props -----
  // 'french': our infantry in a white coat with blue cuffs and collar; 'british': our infantry seen from behind in red
  // (the pose 'crew' is the kit's infantryman without a musket).
  var tintCache = {};
  function tintSprite(mode, size, side, pose, frame) {
    var dp = devScale(), q = Math.round(size * 2) / 2, key = mode + side + pose + frame + '@' + q + 'x' + dp;
    if (tintCache[key]) return tintCache[key];
    var lod = Math.min(1, ART.lodForSize(q)), sp = ART.sprites.get('inf', q, { side: side, pose: pose, frame: frame, lod: lod }, dp), c = sp.c;
    try {
      c = document.createElement('canvas'); c.width = sp.c.width; c.height = sp.c.height;
      var g = c.getContext('2d'); g.drawImage(sp.c, 0, 0);
      var im = g.getImageData(0, 0, c.width, c.height), d = im.data, to = mode === 'french' ? [250, 246, 236] : [156, 59, 42];
      for (var i = 0; i < d.length; i += 4) {
        if (!d[i + 3]) continue;
        var bl = Math.min(1, (d[i + 2] - d[i]) / 60);   // how blue: 1 = the coat, 0 = ink, paper, hair
        if (bl <= 0.05) continue;
        for (var k = 0; k < 3; k++) d[i + k] = Math.round(d[i + k] * (1 - bl) + to[k] * bl);
      }
      g.putImageData(im, 0, 0);
      if (mode === 'french') {   // the facings: cuffs and collar
        var s = q / 32 * dp, ox = sp.ox * dp, oy = sp.oy * dp; g.fillStyle = '#2F4A6B';
        g.fillRect(ox + 5.6 * s, oy + 0.2 * s, 2.6 * s, 2 * s);
        g.fillRect(ox - 8.2 * s, oy + 1.8 * s, 2.6 * s, 2 * s);
        g.fillRect(ox - 2.2 * s, oy - 7 * s, 4.4 * s, 1.5 * s);
      }
    } catch (err) { c = sp.c; }
    return (tintCache[key] = { c: c, ox: sp.ox, oy: sp.oy, w: sp.w, h: sp.h });
  }
  function drawTint(mode, x, y, size, side, pose, frame) {
    var sp = tintSprite(mode, size, side, pose, frame), dp = devScale();
    ctx.drawImage(sp.c, Math.round((x - sp.ox) * dp) / dp, Math.round((y - sp.oy) * dp) / dp, sp.w, sp.h);
  }
  // colours in their case: a pole and a long tied bundle, no design showing. (x, y) = the hands; s = the bearer's size
  function casedColour(g, x, y, s, lean) {
    g.save(); g.translate(x, y); g.rotate(lean || 0); g.lineCap = 'round'; g.lineJoin = 'round';
    g.strokeStyle = COLORS.ink; g.lineWidth = Math.max(1.2, s * 0.07);
    g.beginPath(); g.moveTo(0, s * 0.42); g.lineTo(0, -s * 1.5); g.stroke();
    g.beginPath(); g.moveTo(0, -s * 1.42); g.quadraticCurveTo(s * 0.24, -s * 1.05, s * 0.17, -s * 0.42); g.lineTo(0, -s * 0.26); g.lineTo(-s * 0.13, -s * 0.42); g.quadraticCurveTo(-s * 0.17, -s * 1.05, 0, -s * 1.42); g.closePath();
    g.fillStyle = '#8C7D69'; g.fill(); g.lineWidth = Math.max(0.8, s * 0.04); g.stroke();
    g.beginPath(); for (var i = 0; i < 3; i++) { var yy = -s * (0.6 + i * 0.26); g.moveTo(-s * 0.15, yy); g.lineTo(s * 0.17, yy - s * 0.05); }
    g.strokeStyle = COLORS.ink; g.lineWidth = Math.max(0.7, s * 0.035); g.stroke();
    g.fillStyle = COLORS.ink; g.beginPath(); g.moveTo(-s * 0.06, -s * 1.48); g.lineTo(0, -s * 1.68); g.lineTo(s * 0.06, -s * 1.48); g.closePath(); g.fill();
    g.restore();
  }
  function sideDrum(x, y, s, red) {
    var w = s * 0.4, h = s * 0.3;
    ctx.fillStyle = red ? COLORS.bg : '#2F4A6B'; ctx.strokeStyle = COLORS.ink; ctx.lineWidth = Math.max(0.8, s * 0.04);
    ctx.fillRect(x - w / 2, y, w, h); ctx.strokeRect(x - w / 2, y, w, h);
    ctx.fillStyle = COLORS.enemy; ctx.fillRect(x - w / 2, y + h * 0.78, w, h * 0.22);
    ctx.beginPath(); ctx.ellipse(x, y, w / 2, h * 0.28, 0, 0, Math.PI * 2); ctx.fillStyle = COLORS.paper; ctx.fill(); ctx.stroke();
  }

  // ----- SCENE C: the surrender field -----
  // Our line stands along the right of the road, the French along the left; the garrison marches down between them, lays
  // its muskets on a pile in the field at the bottom and marches out again; then our line fires a running salute.
  var C_IDLE = 8, C_WALK = 150, C_SIZES = [24, 22, 20, 18, 16, 15, 14, 13, 12, 11, 10, 9, 8], C_HARD = 7;
  var C_SP = { inf: [0.62, 0.8], cav: [1.2, 0.9], art: [1.25, 0.92] };   // spacing across and along the line, x figure size
  function initC() {
    var A = end.data.army, S = end.C = { phase: 'form', t: 0, idle: 0, blocks: [], men: [], order: [], drag: null, H: 0, drops: 0,
                                         pos: 0, pass: 0, wait: 0, touched: false, auto: false, smokes: [], smokeI: 0, settled: 0, cap: 0, capT: 0 };
    for (var i = 0; i < typeIds.length; i++) if (A[typeIds[i]] > 0) S.blocks.push({ type: typeIds[i], n: A[typeIds[i]], placed: false, m0: 0 });
    S.blocks.forEach(function (b, bi) { b.m0 = S.men.length; for (var k = 0; k < b.n; k++) S.men.push({ t: b.type, b: bi, x: 0, y: 0, hx: 0, hy: 0, lx: 0, ly: 0, fire: 0, i: S.men.length, walk: false }); });
    for (i = 0; i < 44; i++) S.smokes.push({ x: 0, y: 0, t: 9, s: 10, d: 1.3, big: false, seed: i + 1 });
    layoutC();
    S.men.forEach(function (m) { m.x = m.hx; m.y = m.hy; });
  }
  // every position of the scene for this screen height (again if the window changes)
  function layoutC() {
    var S = end.C, i, k;
    S.H = H; S.top = 112; S.bot = H - 196; S.L = S.bot - S.top;
    // the figure size: the largest at which the whole army fits the right side of the road
    var depthW = 122, size = C_SIZES[C_SIZES.length - 1];
    for (i = 0; i < C_SIZES.length; i++) {
      var tot = 0;
      S.blocks.forEach(function (b) { var sp = C_SP[b.type], mx = Math.max(1, Math.floor(depthW / (sp[0] * C_SIZES[i]))); tot += Math.ceil(b.n / mx) * sp[1] * C_SIZES[i] + 6; });
      if (tot <= S.L) { size = C_SIZES[i]; break; }
    }
    S.size = size;
    // ranks: as shallow as the length of the road allows (one rank first, then the longest block doubles up)
    S.blocks.forEach(function (b) { b.files = 1; });
    for (var g = 0; g < 200; g++) {
      var len = 0, big = null;
      S.blocks.forEach(function (b) { b.len = Math.ceil(b.n / b.files) * C_SP[b.type][1] * size + 6; len += b.len; if ((b.files + 1) * C_SP[b.type][0] * size <= depthW && (!big || b.len > big.len)) big = b; });
      if (len <= S.L || !big) break;
      big.files++;
    }
    placeC();
    // the three blocks waiting at the bottom: widths by the ground they need
    var need = 0; S.blocks.forEach(function (b) { b.area = Math.sqrt(b.n) * C_SP[b.type][0] + 1.4; need += b.area; });
    var x = 12, wTot = W - 24;
    S.blocks.forEach(function (b) {
      b.w = S.blocks.length === 1 ? 200 : wTot * b.area / need; b.x = S.blocks.length === 1 ? MID : x + b.w / 2; x += b.w;
      var hs = size, sx = C_SP[b.type][0] * hs * 0.9, per = Math.max(1, Math.floor((b.w - 12) / sx)), rows = Math.ceil(b.n / per), ry = Math.min(hs * 0.72, 86 / rows);
      b.y = H - 144; b.h = rows * ry;
      for (k = 0; k < b.n; k++) {
        var m = S.men[b.m0 + k], r = Math.floor(k / per), inR = Math.min(per, b.n - r * per);
        m.hx = b.x + (k % per - (inR - 1) / 2) * sx; m.hy = b.y + r * ry;
      }
    });
    // the French: ranks along the left, about the same size as ours (never tiny)
    S.fsize = Math.max(12, Math.min(size, 20)); S.french = [];
    var fr = S.fsize > 15 ? 2 : 3, fy = S.fsize * 0.86;
    for (var yy = S.top + 8; yy < S.bot; yy += fy) for (k = 0; k < fr; k++) S.french.push(MID - 46 - k * S.fsize * 0.66, yy + (k % 2) * 2);
    planC();
  }
  // where each man of ours stands on the right of the road, block after block in the order they were placed
  function placeC() {
    var S = end.C, len = 0, seq = S.order.slice();
    S.blocks.forEach(function (b, i) { if (seq.indexOf(i) < 0) seq.push(i); });
    seq.forEach(function (i) { len += S.blocks[i].len; });
    var y = S.top + Math.max(0, (S.L - len) * 0.42) + S.size * 0.5;
    seq.forEach(function (bi) {
      var b = S.blocks[bi], sp = C_SP[b.type], x0 = MID + 40 + sp[0] * S.size / 2;
      b.ly = y + b.len / 2;
      for (var k = 0; k < b.n; k++) { var m = S.men[b.m0 + k]; m.lx = x0 + (k % b.files) * sp[0] * S.size; m.ly = y + Math.floor(k / b.files) * sp[1] * S.size; }
      y += b.len;
    });
  }
  // the garrison: every man's whole walk as timed points (seconds from "march"), so the scene has no state to go wrong
  function planC() {
    var S = end.C, R = S.red = [], RK = 14, v = 46, YH = S.bot + 2, r, f, rnd0 = srand(1781);
    S.rsize = 15;
    var T1 = (YH + 26) / v;   // the head reaches the bottom of the road
    S.T1 = T1; S.T2 = T1 + 1.6;
    var FY = H - 158, cols = 12, tIn = 0, seq = [];
    for (r = 0; r < RK; r++) for (f = 0; f < 4; f++) {
      if (r === 0 && (f === 0 || f === 3)) continue;
      var kind = r === 0 ? 'drum' : r === 2 && (f === 1 || f === 2) ? 'colour' : 'man';
      var x0 = MID + (f - 1.5) * 13, yS = -26 - r * 18, yHalt = YH - r * 18;
      var m = { k: kind, i: r * 4 + f, wp: [0, x0, yS, T1, x0, yHalt], drop: 1e9, x: 0, y: 0, side: 1, walk: false, arms: true };
      // off the road and into the field, the front ranks to the front
      var q = R.length, row = 4 - Math.floor(q / cols), col = q % cols, fx = MID + (col - (cols - 1) / 2) * 19, fyy = FY + row * 17;
      var t0 = S.T2 + r * 0.42, t1 = t0 + (r * 18 + 20) / 62, t2 = t1 + Math.max(0.3, Math.sqrt((fx - x0) * (fx - x0) + (fyy - YH - 20) * (fyy - YH - 20)) / 62);
      m.wp.push(t0, x0, yHalt, t1, MID + (fx - MID) * 0.12, YH + 20, t2, fx, fyy);
      m.fx = fx; m.fy = fyy; tIn = Math.max(tIn, t2); seq.push(m); R.push(m);
    }
    S.T3 = tIn + 0.5;
    // in turn: step forward, ground arms, round the flank and back up the road. The first few throw them down (m.hard)
    var PY = H - 52, last = 0, thrown = 0;
    seq.sort(function (a, b) { return b.fy - a.fy || Math.abs(a.fx - MID) - Math.abs(b.fx - MID); });
    seq.forEach(function (m, n) {
      var t = S.T3 + n * 0.2, sd = m.fx < MID ? -1 : 1, px = MID + sd * (6 + rnd0() * 46), py = PY - 12 + rnd0() * 6, sv = 78, x = m.fx, y = m.fy;
      function go(nx, ny, sp) { t += Math.max(0.05, Math.sqrt((nx - x) * (nx - x) + (ny - y) * (ny - y)) / sp); x = nx; y = ny; m.wp.push(t, x, y); }
      m.wp.push(t, x, y); go(px, py, 52);
      m.hard = m.k === 'man' && thrown < C_HARD; if (m.hard) thrown++;
      m.drop = t + 0.18; m.px = px - sd * 4; m.py = PY + 4 - n * 0.16 + rnd0() * 8; m.pa = (rnd0() - 0.5) * (m.hard ? 2.6 : 1) + (rnd0() < 0.5 ? 0 : Math.PI);
      t += 0.45; m.wp.push(t, x, y);
      m.turn = t; go(MID + sd * 132, py - 6, sv); go(MID + sd * 132, YH + 22, sv); go(MID + sd * 14, YH - 4, sv); go(MID + sd * 14, -40, sv);
      last = Math.max(last, t);
    });
    // the officer who led them out, mounted: he waits by the road and rides out last
    R.push({ k: 'officer', i: 99, wp: [0, MID, 6, T1, MID, YH + 24, S.T2 + 0.6, MID, YH + 24, S.T2 + 1.8, MID - 52, YH + 14, last - 7.5, MID - 52, YH + 14, last - 6.4, MID, YH, last, MID, -40], drop: 1e9, turn: last - 7.5, x: 0, y: 0, side: 1, walk: false, arms: true });
    S.T4 = last - 4.6;   // the salute may begin while the last files are leaving the road
    S.Tend = last;
    S.list = R.slice();
  }
  function walkAt(m, T) {
    var w = m.wp, n = w.length, i = 3;
    if (T <= w[0]) { m.x = w[1]; m.y = w[2]; m.walk = false; return; }
    if (T >= w[n - 3]) { m.x = w[n - 2]; m.y = w[n - 1]; m.walk = false; return; }
    while (i < n - 3 && w[i] < T) i += 3;
    var a = w[i - 3], k = w[i] > a ? (T - a) / (w[i] - a) : 1;
    m.x = w[i - 2] + (w[i + 1] - w[i - 2]) * k; m.y = w[i - 1] + (w[i + 2] - w[i - 1]) * k;
    m.walk = Math.abs(w[i + 1] - w[i - 2]) + Math.abs(w[i + 2] - w[i - 1]) > 0.5;
  }
  function placeBlock(bi, y) {
    var S = end.C, b = S.blocks[bi];
    if (b.placed) S.order.splice(S.order.indexOf(bi), 1);
    var at = S.order.length;
    if (y !== undefined) for (at = 0; at < S.order.length; at++) if (y < S.blocks[S.order[at]].ly) break;
    S.order.splice(at, 0, bi); b.placed = true;
    placeC(); S.idle = 0;
    sfx('tick');
  }
  function fallIn() { var S = end.C; S.blocks.forEach(function (b, i) { if (!b.placed) placeBlock(i); }); S.drag = null; }
  function setC(phase) { var S = end.C; S.phase = phase; S.t = 0; }
  function capC(n) { var S = end.C; if (S.cap === n) return; S.cap = n; S.capT = 0; }
  function updateC(dt) {
    var S = end.C, i, m;
    if (S.H !== H) { layoutC(); if (S.phase !== 'form') S.men.forEach(function (q) { q.x = q.lx; q.y = q.ly; }); }
    S.t += dt; S.capT += dt;
    if (S.phase === 'form') {
      var moving = 0, dg = S.drag;
      for (i = 0; i < S.men.length; i++) {
        m = S.men[i];
        var b = S.blocks[m.b], tx = b.placed ? m.lx : m.hx, ty = b.placed ? m.ly : m.hy, held = dg && dg.b === m.b && dg.moved;
        if (held) { tx = m.hx - b.x + dg.x; ty = m.hy - b.y + dg.y - 10; }
        var dx = tx - m.x, dy = ty - m.y, d = Math.sqrt(dx * dx + dy * dy), sp = C_WALK * dt;
        m.walk = d > 0.6 && !held;
        if (d <= sp || held) { m.x = tx; m.y = ty; } else { m.x += dx / d * sp; m.y += dy / d * sp; moving++; }
      }
      if (!dg && end.t > 0.6) S.idle += dt;
      if (S.idle > C_IDLE && S.order.length < S.blocks.length) fallIn();
      S.settled = S.order.length === S.blocks.length && !moving && !dg ? S.settled + dt : 0;
      if (S.settled > 0.9) {
        S.men.forEach(function (q) { q.walk = false; });
        S.fireOrder = S.men.slice().sort(function (a, c) { return a.ly - c.ly || a.lx - c.lx; });
        setC('march'); capC(1); endCorps(0.7, 'two drums and the bass');
      }
    } else if (S.phase === 'march') {
      if (S.t > S.T1 + 0.6 && S.cap < 2) capC(2);
      if (S.t > S.T3 && S.cap < 3) capC(3);
      var n = 0;
      for (i = 0; i < S.red.length; i++) { m = S.red[i]; walkAt(m, S.t); m.arms = S.t < m.drop; m.side = S.t >= m.turn ? 0 : 1; if (!m.arms) n++; }
      if (n > S.drops) { sfx(n <= C_HARD ? 'stamp' : 'tick', {}, 'ground'); S.drops = n; }
      if (S.t >= S.T4) {
        S.leave = S.t; setC('salute'); capC(4);
        if (musicLive()) { MUSIC.stop({ atBarEnd: true, ending: 'cutoff' }); mlog('stop', 'drums, before the salute'); }
      }
    } else {
      if (S.leave !== undefined) { S.leave += dt; for (i = 0; i < S.red.length; i++) walkAt(S.red[i], S.leave); if (S.leave > S.Tend) S.leave = undefined; }
      for (i = 0; i < S.men.length; i++) if (S.men[i].fire > 0) S.men[i].fire -= dt;
      for (i = 0; i < S.smokes.length; i++) if (S.smokes[i].t < 5) { S.smokes[i].t += dt; S.smokes[i].y -= dt * 7; S.smokes[i].x += dt * 3; }
      if (S.phase === 'salute') {
        if (end.hold) { S.touched = true; S.auto = false; S.wait = 0; } else S.wait += dt;
        // untouched, or left alone for a while, it fires by itself
        if (!end.hold && !S.auto && S.wait > (S.touched ? 4 : 5)) S.auto = true;
        if (end.hold || S.auto) runFire(dt);
      } else if (S.phase === 'clear') { if (S.t > 1.7) { setC('count'); sfx('stamp'); } }
      else if (S.phase === 'count' && S.t > 6.5) nextScene();
    }
  }
  // the running fire: down the line, back up, and down again, each figure in turn
  function runFire(dt) {
    var S = end.C, N = S.fireOrder.length, dur = Math.max(1.8, Math.min(3.6, 0.045 * N + 1.4)), p0 = S.pos, every = Math.max(1, Math.round(N / 36));
    S.pos = Math.min(N, p0 + dt * N / dur);
    for (var k = Math.ceil(p0); k < S.pos; k++) {
      var m = S.fireOrder[S.pass % 2 ? N - 1 - k : k];
      m.fire = 0.2;
      if (m.t === 'art' || k % every === 0) {
        var s = S.smokes[S.smokeI++ % S.smokes.length];
        s.x = m.x + 2; s.y = m.y - S.size * (m.t === 'art' ? 0.5 : 0.95); s.big = m.t === 'art'; s.t = s.big ? 0 : -0.13; s.s = Math.max(13, S.size * (s.big ? 1.6 : 1.1));
      }
      if (m.t === 'art') sfx('cannon', { pan: 0.3 }, 'salutegun'); else sfx('musket', {}, 'salute');
    }
    if (S.pos >= N) { S.pass++; S.pos = 0; if (S.pass >= 3) { end.hold = false; setC('clear'); } }
  }
  function drawMen() {
    var S = end.C, L = S.fireOrder, dp = devScale(), lod = ART.lodForSize(S.size), i;
    if (S.phase === 'form') { L = S.sorted = S.sorted || S.men.slice(); L.sort(function (a, b) { return a.y - b.y; }); }
    for (i = 0; i < L.length; i++) {
      var m = L[i];
      ART.sprite(ctx, m.t, m.x, m.y, S.size, { side: 0, lod: lod, pose: m.fire > 0 ? 'fire' : 'stand', frame: m.walk ? Math.floor(end.t * 6 + m.i * 0.37) % 2 : 0, dpr: dp });
    }
  }
  var RM = { key: '', c: null };
  function surrenderGround() {
    var key = H.toFixed(2) + '@' + devScale();
    if (RM.key !== key) {
      var c = document.createElement('canvas'), sc = devScale(), i, r = srand(19), rb = end.C.bot + 26;
      c.width = Math.round(W * sc); c.height = Math.round(H * sc);
      var g = c.getContext('2d'); g.scale(sc, sc);
      ART.paper(g, 0, 0, W, { h: H, dpr: sc, seed: 2, theme: 'yorktown' });
      g.fillStyle = 'rgba(110,104,58,0.17)'; g.fillRect(0, 0, W, H);          // autumn grass
      // the field at the bottom: trodden ground
      g.fillStyle = 'rgba(227,209,169,0.75)'; g.beginPath(); g.ellipse(MID, H - 100, 168, 92, 0, 0, Math.PI * 2); g.fill();
      // the road: bare earth, two ruts
      g.fillStyle = COLORS.road; g.fillRect(MID - 33, 0, 66, rb);
      g.strokeStyle = 'rgba(43,33,24,0.34)'; g.lineWidth = 1;
      [-33, 33].forEach(function (dx) { g.beginPath(); for (var y = 0; y < rb; y += 9) { g.moveTo(MID + dx + (r() - 0.5) * 3, y); g.lineTo(MID + dx + (r() - 0.5) * 3, y + 6); } g.stroke(); });
      g.strokeStyle = 'rgba(43,33,24,0.15)'; [-15, 15].forEach(function (dx) { g.beginPath(); g.moveTo(MID + dx, 0); for (var y = 0; y <= rb; y += 20) g.lineTo(MID + dx + (r() - 0.5) * 3, y); g.stroke(); });
      g.strokeStyle = 'rgba(43,74,46,0.34)'; g.lineWidth = 0.8; g.beginPath();
      for (i = 0; i < 150; i++) { var tx = r() * W, ty = r() * H; if (Math.abs(tx - MID) < 38 && ty < rb) continue; g.moveTo(tx - 2, ty - 2); g.lineTo(tx, ty); g.lineTo(tx + 0.6, ty - 3); }
      g.stroke();
      RM.key = key; RM.c = c;
    }
    ctx.drawImage(RM.c, 0, 0, W, H);
  }
  function drawC() {
    var S = end.C, i, m, dp = devScale(), D = end.data;
    if (S.H !== H) return;
    surrenderGround();
    // the pile of grounded arms
    if (S.drops) {
      if (S.drops > 6) { ctx.fillStyle = 'rgba(43,33,24,0.16)'; ctx.beginPath(); ctx.ellipse(MID, H - 46, 62, 13, 0, 0, Math.PI * 2); ctx.fill(); }
      ctx.lineCap = 'round';
      for (i = 0; i < S.red.length; i++) {
        m = S.red[i];
        if (m.arms || m.k === 'drum' || m.k === 'officer') continue;
        if (m.k === 'colour') { casedColour(ctx, m.px, m.py + 2, S.rsize * 0.9, m.px < MID ? 1.2 : -1.2); continue; }
        // thrown down: it bounces and swings before it lies still; laid down: it is simply there
        var age = S.phase === 'march' ? S.t - m.drop : 9, j = m.hard && age < 0.32 && !reduceMotion ? 1 - age / 0.32 : 0, pa = m.pa + j * 1.1, my = m.py - 11 * Math.abs(Math.sin(j * Math.PI * 1.5));
        var ca = Math.cos(pa), sa = Math.sin(pa);
        ctx.strokeStyle = COLORS.ink; ctx.lineWidth = 1.1; ctx.beginPath(); ctx.moveTo(m.px - ca * 9, my - sa * 9); ctx.lineTo(m.px + ca * 11, my + sa * 11); ctx.stroke();
        ctx.strokeStyle = '#6A5136'; ctx.lineWidth = 2.6; ctx.beginPath(); ctx.moveTo(m.px - ca * 9, my - sa * 9); ctx.lineTo(m.px - ca * 2, my - sa * 2); ctx.stroke();
      }
      ctx.lineCap = 'butt';
    }
    for (i = 0; i < S.french.length; i += 2) drawTint('french', S.french[i], S.french[i + 1], S.fsize, 0, 'stand', 0);
    var forming = S.phase === 'form' && S.order.length < S.blocks.length;
    if (forming) {
      // where to stand: the empty side of the road
      ctx.setLineDash([7, 5]); ctx.lineWidth = 2; ctx.strokeStyle = COLORS.good; ctx.globalAlpha = 0.45 + 0.35 * Math.sin(end.t * 4);
      ctx.strokeRect(MID + 38, S.top - 6, W - MID - 44, S.L + 10); ctx.setLineDash([]); ctx.globalAlpha = 1;
    }
    drawMen();
    if (S.phase === 'march' || S.leave !== undefined) {
      S.list.sort(function (a, b) { return a.y - b.y; });
      for (i = 0; i < S.list.length; i++) {
        m = S.list[i];
        if (m.y < -34) continue;
        var fr = m.walk ? Math.floor(end.t * 4 + m.i * 0.5) % 2 : 0, z = S.rsize;
        if (m.k === 'officer') { ART.sprite(ctx, 'cav', m.x, m.y, z * 1.3, { side: 1, lod: 1, frame: fr, dpr: dp }); continue; }
        if (m.side === 0) { drawTint('british', m.x, m.y, z, 0, 'crew', fr); continue; }
        ART.sprite(ctx, 'inf', m.x, m.y, z, { side: 1, lod: 1, pose: m.k === 'man' && m.arms ? 'stand' : 'crew', frame: fr, dpr: dp });
        if (m.k === 'drum') sideDrum(m.x, m.y + z * 0.06, z, true);
        else if (m.k === 'colour' && m.arms) casedColour(ctx, m.x + z * 0.2, m.y, z, 0.06);
      }
    }
    if (S.phase !== 'form' && S.phase !== 'march') for (i = 0; i < S.smokes.length; i++) {
      var s = S.smokes[i];
      if (s.t >= 0 && s.t < s.d) { if (s.big && s.t < 0.4 && ART.cannonBlast) ART.cannonBlast(ctx, s.x, s.y, s.s, { angle: -Math.PI / 2, t: s.t / 0.4, seed: s.seed }); else ART.smoke(ctx, s.x, s.y, s.s, { t: s.t / s.d, seed: s.seed }); }
    }
    if (forming) {
      S.blocks.forEach(function (b, bi) {
        if (b.placed || S.drag && S.drag.b === bi && S.drag.moved) return;
        drawBadge(b.type, b.x - 13, b.y - 24, 20);
        ctx.fillStyle = styleOf(b.type).onLight; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.font = font(20, 'num'); ctx.fillText(String(b.n), b.x + 1, b.y - 23);
      });
      button(MID - 75, H - 50, 150, 44, 'Fall in', 18, { kind: 'endFall' }, { fill: COLORS.good });
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.font = font(floorText(16), 'it'); outlinedText('Drag your soldiers to the right of the road', MID, H - 187, COLORS.ink);
      if (!S.drag && !S.order.length && end.t > 1.2) { var b0 = S.blocks[0]; ghostHand(b0.x, b0.y + 12, MID + 100, S.top + S.L * 0.5, end.t - 1.2); }
    }
    // the captions
    var caps = etext('surrender.captions', ['[caption 1]', '[caption 2]', '[caption 3]']), cap = '';
    if (S.cap === 0) cap = etext('surrender.formCaption', '[form caption]');
    else if (S.cap <= 3) cap = caps[S.cap - 1] || '';
    else if (S.phase === 'salute') cap = etext('surrender.saluteCaption', '[salute caption]');
    if (cap) endCaption(cap, 8, 6, W - 78, S.cap === 0 ? end.t : S.capT);
    if (S.phase === 'salute') {
      var hy = H - 112, done = (S.pass + S.pos / S.fireOrder.length) / 3, firing = end.hold || S.auto, rr = 37 + (firing ? 0 : 2.5 * Math.sin(end.t * 5));
      ctx.fillStyle = firing ? COLORS.good : COLORS.paper; ctx.beginPath(); ctx.arc(MID, hy, rr, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = COLORS.ink; ctx.lineWidth = 2; ctx.stroke();
      ctx.strokeStyle = COLORS.ochre; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(MID, hy, 45, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * done); ctx.stroke();
      ctx.fillStyle = firing ? COLORS.bg : COLORS.ink; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      fitText(end.hold ? 'Fire' : 'Hold', MID, hy + 1, 60, 24, 'sc', 14);
    } else if (S.phase === 'count') {
      var who = etext('surrender.endLine', '{standing} of {raised}').replace('{standing}', (D.approx ? 'About ' : '') + D.stand).replace('{raised}', String(D.raised));
      var f = floorText(23), ls = [who];
      ctx.font = font(f, 'num'); while (f > floorText(18) && ctx.measureText(who).width > W - 60) { f--; ctx.font = font(f, 'num'); }
      if (ctx.measureText(who).width > W - 60) ls = wrapText(who, W - 60, f, 'num');
      var ph = ls.length * f * 1.25 + 58, py = H - 40 - ph;
      ctx.globalAlpha = Math.min(1, S.t / 0.35); sheet(16, py, W - 32, ph);
      ctx.fillStyle = COLORS.ink; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      drawLines(ls, MID, py + 20 + f * 0.5, f, 'num', f * 1.25);
      armyRow(D.army, MID, py + ph - 24, 17, null);
      ctx.globalAlpha = 1;
    }
    endVeil(1 - end.t / 0.6);
    endTabs(false);
  }

  // ----- SCENE D: two years more (the campaign map, three dated lines, one closing line) -----
  function initD() {
    var L = etext('years.lines', [1, 2, 3].map(function (i) { return { date: '[date ' + i + ']', text: '[line ' + i + ']', lat: 38 + i, lon: -76 }; }));
    var S = end.D = { i: -1, t: 0, L: L, dur: [] };
    L.forEach(function (x, i) { S.dur.push(Math.max(4.2, 1.4 + String(x.text).length * 0.045) + (i === L.length - 1 ? 1.4 : 0)); });
    S.dur.push(Math.max(4.4, 1.4 + String(etext('years.closing', '')).length * 0.045));
  }
  function stepD() {
    var S = end.D;
    S.i++; S.t = 0;
    if (S.i > S.L.length) { nextScene(); return; }
    if (S.i < S.L.length) { if (musicLive()) { MUSIC.accent(S.i === S.L.length - 1 ? 'ruff' : 'flam', { level: 0.55 }); mlog('accent', 'year ' + (S.i + 1)); } else sfx('tick'); }
  }
  function updateD(dt) { var S = end.D; S.t += dt; if (S.i < 0 ? S.t > 1.1 : S.t > S.dur[S.i]) stepD(); }
  function drawD() {
    var S = end.D, i, panel = 132, mh = Math.max(H - panel, Math.round(W / 0.6 * 0.88)), D = end.data, AP = ART.MAP_PLACES || {};
    if (ART.mapBase) ART.mapBase(ctx, 0, 0, W, mh, { cartouche: false }); else mapBase(0, 0, W, mh);   // no title: it says 1775-1781
    D.rows.forEach(function (R) { var p = AP[R.id]; if (p) ART.vignette(ctx, R.id, p.x * W - 12, p.y * mh - 12, 24, 24, { ring: 'single', won: true }); });
    for (i = 0; i <= Math.min(S.i, S.L.length - 1); i++) {
      var uv = ART.mapUV(S.L[i].lat, S.L[i].lon), x = Math.max(12, Math.min(W - 12, uv[0] * W)), y = Math.max(12, Math.min(mh - 12, uv[1] * mh)), now = i === S.i;
      var k = now && !reduceMotion ? Math.min(1, S.t / 0.25) : 1, r = 6 + (1 - k) * 8, pl = S.L[i].place;
      // a small ink cross in a ring, like a surveyor's mark; the one being told is ringed in ochre
      ctx.globalAlpha = k; ctx.fillStyle = now ? '#F3E2B8' : COLORS.paper; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = COLORS.ink; ctx.lineWidth = 1.6; ctx.stroke(); ctx.lineWidth = 1.8; ctx.beginPath(); ctx.moveTo(x - r * 0.55, y - r * 0.55); ctx.lineTo(x + r * 0.55, y + r * 0.55); ctx.moveTo(x + r * 0.55, y - r * 0.55); ctx.lineTo(x - r * 0.55, y + r * 0.55); ctx.stroke();
      if (now) { ctx.strokeStyle = COLORS.ochre; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(x, y, 11 + 1.5 * Math.sin(end.t * 3.5), 0, Math.PI * 2); ctx.stroke(); }
      if (pl) { ctx.font = font(floorText(14), 'sc'); ctx.textBaseline = 'middle'; ctx.textAlign = 'left'; var tw = ctx.measureText(pl).width; outlinedText(pl, x + 16 + tw < W - 4 ? x + 16 : x - 16 - tw, y + 1, now ? COLORS.ink : COLORS.muted); }
      ctx.globalAlpha = 1;
    }
    var py = H - panel;
    ART.paper(ctx, 0, py, W, { h: panel, dpr: devScale(), seed: 14, vignette: false });
    doubleRule(8, W - 8, py + 3);
    if (S.i >= 0) {
      var closing = S.i >= S.L.length, f = floorText(18), lh = Math.round(f * 1.25), ls = evenWrap(closing ? etext('years.closing', '[years closing]') : S.L[S.i].text, W - 36, f, 'it');
      var yy = py + 10 + (panel - 10 - (closing ? 0 : 28) - ls.length * lh) / 2;
      ctx.globalAlpha = Math.min(1, S.t / 0.4); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      if (!closing) { ctx.fillStyle = COLORS.enemy; fitText(S.L[S.i].date, MID, yy + 11, W - 30, 22, 'num', floorText(13)); yy += 28; }
      ctx.fillStyle = COLORS.ink; drawLines(ls, MID, yy + lh / 2, f, 'it', lh);
      ctx.globalAlpha = 1;
    }
    endVeil(1 - end.t / 0.6);
    endTabs(false);
  }

  // ----- SCENE E: the road home (the first street, no gates, no enemy) -----
  // The march view with its own clock: `z` is the distance walked in camera depth. Eight boards hang over the street; under
  // each, that campaign's share of the men turns off into the lanes left and right, and the corps loses players.
  var E_V = 0.29, E_FIRST = 2.75, E_GAP = 2.62, E_SIDE = 0.95, E_STOP = 4.2;   // depth per second; the boards; the side lane's depth; the halt
  // the corps after each board: [intensity, volume]; after the last one the fife is alone (soloFife)
  var E_CORPS = [[0.85, 1], [0.7, 1], [0.5, 1], [0.3, 1], [0.3, 0.85], [0, 0.95], [0, 0.8]];
  function initE() {
    var D = end.data, A = D.army, S = end.E = { z: 0, v: E_V, passed: 0, men: [], left: { inf: A.inf, cav: A.cav, art: A.art }, shown: { inf: A.inf, cav: A.cav, art: A.art },
                                                t: 0, out: -1, boards: [], level: 1, vol: 1, solo: false, trio: 0 };
    armyX = targetX = MID; STREET.scroll = 0;
    // who leaves where: shares by the soldiers each campaign raised
    var tot = 0, cum = 0; D.rows.forEach(function (R) { tot += Math.max(1, R.raised); });
    S.keep = D.rows.map(function (R, i) { cum += Math.max(1, R.raised); return i === D.rows.length - 1 ? 0 : Math.round(D.stand * (1 - cum / tot)); });
    var F = armyForm(A);
    S.half = F.half; S.front = 0.3;
    F.slots.forEach(function (s) { S.front = Math.max(S.front, s.d + 0.13); });
    F.slots.forEach(function (s, i) { S.men.push({ t: s.t, xw: s.xw, d: s.d, tx: s.xw, td: s.d, i: i, out: -1 }); });
    D.rows.forEach(function () { S.boards.push(null); });
  }
  // the street with a lane opening on each side, a little ahead of the column (drawn once)
  var EL = { key: '', c: null };
  function homeLayer() {
    var cam = streetCam(), key = STREET.camKey + '@' + dpr + '@' + cssW;
    if (EL.key === key) return EL.c;
    var c = document.createElement('canvas'), i;
    c.width = canvas.width; c.height = canvas.height;
    var g = c.getContext('2d'); g.setTransform(c.width / W, 0, 0, c.height / H, 0, 0);
    var endZ = (STREET.dA + DEPTH_MAX) * cam.dz, dN = STREET.dA + E_SIDE - 0.28, dF = STREET.dA + E_SIDE + 0.42, zA = dN * cam.dz, zB = dF * cam.dz;
    ART.hall(g, cam, { z0: endZ + 1.5, h: 1.55 });
    var items = streetPlan(1, endZ).filter(function (it) {
      if (it.z > endZ + 1) return false;
      if (it.t === 'house') return it.z + it.o.h * ART.building.aspect(it.o.kind) < zA || it.z > zB;
      return it.t === 'fence' ? it.zB < zA || it.zA > zB : it.z < zA || it.z > zB;
    });
    // the two lanes: bare earth from the street to the edge of the picture
    [-1, 1].forEach(function (sd) {
      var p = [cam.pt(sd * 1.0, dN, 0), cam.pt(sd * 5, dN, 0), cam.pt(sd * 5, dF, 0), cam.pt(sd * 1.0, dF, 0)];
      g.beginPath(); p.forEach(function (q, j) { if (j) g.lineTo(q[0], q[1]); else g.moveTo(q[0], q[1]); }); g.closePath(); g.fillStyle = COLORS.road; g.fill();
      g.strokeStyle = 'rgba(43,33,24,0.4)'; g.lineWidth = 1; g.beginPath(); g.moveTo(p[0][0], p[0][1]); g.lineTo(p[1][0], p[1][1]); g.moveTo(p[2][0], p[2][1]); g.lineTo(p[3][0], p[3][1]); g.stroke();
    });
    for (i = 0; i < items.length; i++) if (items[i].t === 'house') ART.houseShadow(g, cam, items[i].o);
    items.sort(function (a, b) { return b.z - a.z; });
    items.forEach(function (it) { if (it.t === 'house') ART.house(g, cam, it.o); else if (it.t === 'fence') ART.fence(g, cam, it.sd, it.x, it.zA, it.zB); else ART.tree(g, cam, it.X, it.z, it.r); });
    EL.key = key; EL.c = c;
    return c;
  }
  // a campaign's board, drawn once at its largest and scaled with the distance
  var BW = 252, BH = 112;
  function homeBoard(R) {
    var sc = devScale(), c = document.createElement('canvas'); c.width = Math.ceil(BW * sc); c.height = Math.ceil(BH * sc);
    var g = c.getContext('2d'), keep = ctx; g.scale(sc, sc);
    ctx = g;   // the drawing helpers write to ctx
    try {
      ctx.fillStyle = COLORS.ink; ctx.fillRect(0, 0, BW, BH);
      ctx.fillStyle = COLORS.paper; ctx.fillRect(4, 4, BW - 8, BH - 8);
      ctx.strokeStyle = COLORS.ink; ctx.lineWidth = 1; ctx.strokeRect(7.5, 7.5, BW - 15, BH - 15);
      if (ART.vignette) ART.vignette(ctx, R.id, 14, (BH - 70) / 2, 70, 70, { ring: 'single' });
      var x = 94, w = BW - x - 14, u = R.up ? LOGIC.upgradeById(DATA, R.up) : null, y = u ? 28 : 40;
      ctx.fillStyle = COLORS.ink; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
      fitText(R.c.short || R.c.name, x, y, w, 25, 'sc', 14);
      fitText(R.known ? 'raised ' + R.raised + ' \u00b7 fell ' + R.fell : 'no figures kept', x, y + 27, w, 19, R.known ? 'num' : 'it', 12);
      if (u) { upgradeIcon(R.up, x + 13, y + 55, 26); ctx.fillStyle = COLORS.good; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; fitText(u.name, x + 31, y + 56, w - 31, 17, 'it', 11); }
    } finally { ctx = keep; }
    return c;
  }
  function closeRanks() {
    var S = end.E, n = { inf: 0, cav: 0, art: 0 }, by = { inf: [], cav: [], art: [] };
    S.men.forEach(function (m) { if (m.out < 0) { n[m.t]++; by[m.t].push(m); } });
    var F = armyForm(n); S.half = F.half;
    // the soldiers left take the nearest places of the smaller formation, front to back
    ['inf', 'cav', 'art'].forEach(function (t) {
      var sl = F.slots.filter(function (s) { return s.t === t; });
      by[t].sort(function (a, b) { return b.td - a.td || a.tx - b.tx; });
      by[t].forEach(function (m, i) { if (sl[i]) { m.tx = sl[i].xw; m.td = sl[i].d; } });
    });
  }
  function passBoard(k) {
    var S = end.E, D = end.data, keep = S.keep[k], go = S.left.inf + S.left.cav + S.left.art - keep, i;
    // the counts: one at a time from the type with the largest share still marching
    for (i = 0; i < go; i++) { var ty = null, bv = -1; typeIds.forEach(function (t) { var v = S.left[t] / Math.max(1, D.army[t]); if (S.left[t] > 0 && v > bv) { bv = v; ty = t; } }); if (ty) S.left[ty]--; }
    // the figures drawn: in proportion, by type, the rear and the outer files first
    var nth = 0;
    typeIds.forEach(function (t) {
      var all = 0, L = S.men.filter(function (m) { if (m.t === t) all++; return m.out < 0 && m.t === t; });
      var want = S.left[t] ? Math.max(1, Math.round(all * S.left[t] / Math.max(1, D.army[t]))) : 0;
      L.sort(function (a, b) { return a.td - b.td || Math.abs(b.tx) - Math.abs(a.tx); });
      for (var q = 0; q < L.length - want; q++) { var m = L[q]; m.sd = m.tx < -0.001 || (Math.abs(m.tx) < 0.001 && nth % 2) ? -1 : 1; m.out = S.t + 0.13 * nth++; }
    });
    closeRanks();
    S.passed = k + 1;
    if (k === S.boards.length - 1) { S.out = S.t; soloFife(); }
    else { var K = E_CORPS[Math.min(k, E_CORPS.length - 1)]; endCorps(K[0], 'board ' + (k + 1), K[1]); }
  }
  function updateE(dt) {
    var S = end.E, i, k = Math.min(1, dt * 1.6);
    S.t += dt;
    // after the last board the men turn off, the column slows, and the colour party walks on alone
    if (S.out >= 0) S.v = E_V * Math.max(0, Math.min(1, (S.out + E_STOP - S.t) / 1.2));
    S.z += S.v * dt; STREET.scroll += S.v * dt;
    armyX += (targetX - armyX) * Math.min(1, dt * 14);
    if (S.passed < S.boards.length && S.z >= E_FIRST + S.passed * E_GAP) passBoard(S.passed);
    typeIds.forEach(function (t) { if (S.shown[t] > S.left[t]) S.shown[t] = Math.max(S.left[t], S.shown[t] - dt * Math.max(6, (S.shown[t] - S.left[t]) * 1.6)); });
    for (i = 0; i < S.men.length; i++) { var m = S.men[i]; if (m.out < 0) { m.xw += (m.tx - m.xw) * k; m.d += (m.td - m.d) * k; } }
    var lead = 0.3; for (i = 0; i < S.men.length; i++) if (S.men[i].out < 0) lead = Math.max(lead, S.men[i].d + 0.13);
    S.front += (lead - S.front) * k;
    if (S.out >= 0) {
      var u = S.t - S.out - E_STOP;
      S.trio = Math.max(0, Math.min(1, u / 8.5));
      if (u > 13.2) nextScene();
    }
  }
  function endClock() {
    if (musicLive() && mus.state === 'endE') { var p = MUSIC.position(); if (p.playing && p.bar >= 0) return (p.bar * p.beatsPerBar + p.beat + p.phase) / 2; }
    return end.t * 0.9;
  }
  var EF = [], EP = [];   // the figures of the frame, far to near (objects reused from EP)
  function putFig(xw, d, t, k, i, walk) { var j = EF.length, o = EP[j] || (EP[j] = {}); o.x = xw; o.d = d; o.t = t; o.k = k; o.i = i; o.w = walk; EF.push(o); }
  function drawE() {
    var S = end.E, cam = streetCam(), D = end.data, i, k, dA = STREET.dA, dp = devScale(), clock = endClock();
    ART.paper(ctx, 0, 0, W, { h: H, dpr: dpr * cssW / W, seed: 4, vignette: false });
    ART.street(ctx, 0, 0, W, { h: H, cam: cam, scroll: STREET.scroll, far: 30, fence: false });
    ctx.drawImage(homeLayer(), 0, 0, W, H);
    // the figures: the column, those turning off, and the colour party at the head
    var lim = 1.0 - Math.max(S.half, 0.3), cx = Math.max(-lim, Math.min(lim, xwOf(armyX))), walking = S.v > 0.02;
    EF.length = 0;
    for (i = 0; i < S.men.length; i++) {
      var m = S.men[i];
      if (m.out < 0 || S.t < m.out) { putFig(cx + m.xw, dA + m.d, m.t, '', m.i, walking); continue; }
      // up the street to the mouth of the lane, then along it and out of the picture
      if (m.sx === undefined) { m.sx = cx + m.xw; m.sd0 = m.d; }
      var a = S.t - m.out, t1 = 2.1 + (m.i % 5) * 0.12, dd = E_SIDE + ((m.i % 4) - 1.5) * 0.07, x, d;
      if (a < t1) { k = a / t1; x = m.sx + (m.sd * 1.08 - m.sx) * k * k; d = m.sd0 + (dd - m.sd0) * (1 - (1 - k) * (1 - k)); }
      else { x = m.sd * (1.08 + (a - t1) * 0.55); d = dd; }
      if (Math.abs(x) <= 2.6) putFig(x, dA + d, m.t, '', m.i, true);
    }
    var ez = S.trio * S.trio * (3 - 2 * S.trio), walkT = walking || (S.trio > 0 && S.trio < 1), dT = dA + S.front + ez * 2.0, tx = cx * (1 - ez);
    putFig(tx - 0.17, dT, 'inf', 'drum', 71, walkT); putFig(tx, dT + 0.05, 'inf', 'colour', 72, walkT); putFig(tx + 0.17, dT, 'inf', 'fife', 73, walkT);
    EF.sort(function (p, q) { return q.d - p.d; });
    // the boards, far to near, on a beam across the street; everybody passes underneath
    for (k = S.boards.length - 1; k >= 0; k--) {
      var bd = dA + 0.1 + (E_FIRST + k * E_GAP - S.z);
      if (bd < dA - 0.3 || bd > dA + 3.5) continue;
      if (!S.boards[k]) S.boards[k] = homeBoard(D.rows[k]);
      var p = cam.pt(0, bd, 1.3), s = p[2], bw = 1.94 * cam.half * s, bh = bw * BH / BW, L0 = cam.pt(-1.32, bd, 0), L1 = cam.pt(-1.32, bd, 1.92), R0 = cam.pt(1.32, bd, 0), R1 = cam.pt(1.32, bd, 1.92);
      ctx.globalAlpha = bd < dA + 0.08 ? Math.max(0, (bd - dA + 0.12) / 0.2) : Math.min(1, (dA + 3.5 - bd) / 0.5);
      ctx.strokeStyle = COLORS.ink; ctx.lineCap = 'round';
      ctx.lineWidth = Math.max(1.4, 9 * s); ctx.beginPath(); ctx.moveTo(L0[0], L0[1]); ctx.lineTo(L1[0], L1[1]); ctx.moveTo(R0[0], R0[1]); ctx.lineTo(R1[0], R1[1]); ctx.stroke();
      ctx.lineWidth = Math.max(1.4, 7 * s); ctx.beginPath(); ctx.moveTo(L1[0] - 6 * s, L1[1]); ctx.lineTo(R1[0] + 6 * s, R1[1]); ctx.stroke();
      ctx.lineWidth = Math.max(1, 2.5 * s); ctx.beginPath(); ctx.moveTo(p[0] - bw * 0.36, L1[1]); ctx.lineTo(p[0] - bw * 0.36, p[1] - bh / 2); ctx.moveTo(p[0] + bw * 0.36, L1[1]); ctx.lineTo(p[0] + bw * 0.36, p[1] - bh / 2); ctx.stroke();
      ctx.drawImage(S.boards[k], p[0] - bw / 2, p[1] - bh / 2, bw, bh);
      ctx.globalAlpha = 1; ctx.lineCap = 'butt';
    }
    for (i = 0; i < EF.length; i++) {
      var o = EF[i], q = cam.pt(o.x, o.d, 0), size = Math.max(8, Math.round(0.2 * cam.half * q[2] * (o.t === 'art' ? 1.05 : 1))), yy = q[1] - size * 0.48;
      if (q[0] < -20 || q[0] > W + 20) continue;
      if (o.k === 'colour') casedColour(ctx, q[0] + size * 0.12, yy - size * 0.05, size, 0.04);
      ART.sprite(ctx, o.t, q[0], yy, size, { side: 0, lod: Math.min(o.k ? 1 : 2, ART.lodForSize(size)), pose: o.k ? 'crew' : 'stand', frame: o.w ? ((Math.floor(clock * 4 + o.i * 0.5) % 2) + 2) % 2 : 0, dpr: dp });
      if (o.k === 'drum') sideDrum(q[0] - size * 0.2, yy + size * 0.06, size, false);
      else if (o.k === 'fife') { ctx.strokeStyle = COLORS.ink; ctx.lineWidth = Math.max(1.3, size * 0.07); ctx.beginPath(); ctx.moveTo(q[0] + size * 0.04, yy - size * 0.2); ctx.lineTo(q[0] + size * 0.48, yy - size * 0.25); ctx.stroke(); }
    }
    // the strip at the top: who is still marching
    ART.paper(ctx, 0, 0, W, { h: 50, dpr: dp, seed: 9, vignette: false }); doubleRule(0, W, 45);
    armyRow({ inf: Math.ceil(S.shown.inf), cav: Math.ceil(S.shown.cav), art: Math.ceil(S.shown.art) }, 122, 24, 18, null);
    if (S.t < 7.2) endCaption(etext('home.opening', '[home opening]'), 10, 56, W - 20, S.t - 0.5, (7.2 - S.t) / 0.5);
    if (S.out >= 0 && S.t > S.out + 4) endCaption(etext('home.closing', '[home closing]'), 10, 56, W - 20, S.t - S.out - 4);
    if (S.out >= 0) endVeil((S.t - S.out - E_STOP - 11) / 2);
    endVeil(1 - end.t / 0.6);
    endTabs(true);
  }

  // ----- SHEET B: the regimental record -----
  var NAME_SKIP = { Tidewater: 1 };   // the historian: possibly a later usage, so not offered
  function regNames(n, not) {
    var P = etext('record.nameParts', { first: ['[Name 1]', '[Name 2]', '[Name 3]', '[Name 4]', '[Name 5]'], second: ['Regiment'] }), F = P.first.filter(function (x) { return !NAME_SKIP[x]; }), out = [], used = {}, g = 0;
    while (out.length < n && g++ < 300) {
      var a = F[Math.floor(Math.random() * F.length)], s = 'The ' + a + ' ' + P.second[Math.floor(Math.random() * P.second.length)];
      if (used[a] || s === not) continue;    // four different counties to choose from
      used[a] = 1; out.push(s);
    }
    return out;
  }
  function initB() {
    var D = end.data, fresh = !D.name, S = end.B = { names: regNames(4, D.name), pick: false, note: '', noteT: 0, openAt: -1 };
    if (fresh) { D.name = S.names[0]; S.openAt = 1.1; } else S.names[0] = D.name;   // the first time, the choice opens by itself
    if (D.keep) {
      progress.regName = D.name; progress.endingSeen = true;
      if (!progress.warWonAt && !progress.enteredAt) progress.enteredAt = todayStr();
      saveProgress();
    }
    resetView('ending');
    sfx('stamp');
  }
  function setRegName(s) { var D = end.data; D.name = s; if (D.keep) { progress.regName = s; saveProgress(); } }
  function endingAction(a) {
    var S = end && end.B, k = a.kind;
    if (k === 'endFall') { if (end.scene === 'C') fallIn(); return; }
    if (!S || end.scene !== 'B') return;
    if (k === 'endPick') { S.pick = true; S.openAt = -1; sfx('rustle'); newPhase(); }
    else if (k === 'endName') { setRegName(S.names[a.index]); S.pick = false; sfx('stamp'); newPhase(); }
    else if (k === 'endReroll') { S.names = regNames(4, end.data.name); sfx('tick'); }
    else if (k === 'endPickClose') { S.pick = false; newPhase(); }
    else if (k === 'endShare') shareRecord();
    else if (k === 'endAgain') { startScene('C'); sfx('rustle'); }
    else if (k === 'map') { end = null; if (mapOpen()) openMap(); else { setScreen('title'); musicTo('title'); } }
  }
  function recordDate() {
    if (!end.data.keep) return 'The war was won on ' + dateWords(todayStr());
    return progress.warWonAt ? 'The war was won on ' + dateWords(progress.warWonAt) : 'Entered in the book on ' + dateWords(progress.enteredAt || todayStr());
  }
  function hardestLine() { var w = end.data.worst; return w ? 'Hardest campaign: ' + (w.c.short || w.c.name) + ', where ' + w.fell + ' of ' + w.raised + ' fell' : ''; }
  function shareText() {
    var D = end.data;
    return 'Fife & Powder: the war is won.\n' + D.name + '\n' + D.won + ' of ' + D.rows.length + ' campaigns won. ' + D.raised + ' raised, ' + D.fell + ' fell, ' + (D.approx ? 'about ' : '') + D.stand + ' standing at Yorktown.\n' +
           (hardestLine() ? hardestLine() + '.\n' : '') + recordDate() + '.';
  }
  // Share: the phone's own sheet, else the clipboard, else "take a screenshot". Every step may be refused in a frame.
  function shareRecord() {
    var txt = shareText(), S = end.B;
    function say(s) { if (end && end.B === S) { S.note = s; S.noteT = end.t; } }
    function oldCopy() {
      var ok = false;
      try {
        var ta = document.createElement('textarea'); ta.value = txt; ta.setAttribute('readonly', ''); ta.style.cssText = 'position:fixed;left:0;top:0;opacity:0';
        document.body.appendChild(ta); ta.select(); ok = !!(document.execCommand && document.execCommand('copy')); document.body.removeChild(ta);
      } catch (err) { ok = false; }
      say(ok ? 'Copied. Paste it anywhere' : 'Take a screenshot to keep it');
    }
    function copy() {
      try { if (navigator.clipboard && navigator.clipboard.writeText) { navigator.clipboard.writeText(txt).then(function () { say('Copied. Paste it anywhere'); }, oldCopy); return; } } catch (err) { /* next */ }
      oldCopy();
    }
    try {
      if (navigator.share) { var p = navigator.share({ title: 'Fife & Powder', text: txt }); if (p && p.then) { p.then(null, function (e) { if (!e || e.name !== 'AbortError') copy(); }); return; } }
    } catch (err) { /* next */ }
    copy();
  }
  // measured: these sizes shrink to the text floors until the sheet and its buttons fit; then it scrolls
  var REC_LEVELS = [{ title: 27, name: 25, body: 17, row: 32, icon: 28, dev: 58, gap: 9, med: 28 }, { title: 25, name: 23, body: 16, row: 28, icon: 25, dev: 46, gap: 7, med: 26 },
                    { title: 23, name: 21, body: 15, row: 25, icon: 22, dev: 34, gap: 5, med: 23 }, { title: 20, name: 18, body: 13, row: 21, icon: 19, dev: 0, gap: 3, med: 20 }, { title: 18, name: 16, body: 11, row: 18, icon: 17, dev: 0, gap: 2, med: 18 }];
  function recordLayout() {
    var D = end.data, L = null, pw = W - 12, tw = pw - 32, btn = 58;
    for (var i = 0; i < REC_LEVELS.length; i++) {
      var v = REC_LEVELS[i], bf = floorText(v.body), row = Math.max(v.row, bf * 1.28), y = 18;
      L = { v: v, bf: bf, row: row, pw: pw, tw: tw, tf: Math.max(v.title, cssToLogical(MIN_TITLE)), nf: Math.max(v.name, cssToLogical(MIN_TITLE)) };
      L.yT = y + L.tf / 2; y += L.tf + 4 + v.gap;                      // the title band
      L.yR0 = y; y += 6 + v.gap;
      L.yD = y + v.dev / 2; y += v.dev + (v.dev ? 4 : 0);              // the device
      L.yN = y + L.nf / 2; y += L.nf + v.gap + 4;                      // the name
      L.hf = Math.max(floorText(11), bf - 3); L.yH = y + L.hf / 2; y += L.hf + 3;   // column heads
      L.yRows = y; y += row * D.rows.length + v.gap;
      L.yR1 = y; y += 7 + v.gap;
      L.yTot = y + bf / 2; y += bf * 1.3; L.ySt = y + bf / 2; y += bf * 1.3;
      L.worst = hardestLine(); L.yW = y + bf / 2; y += L.worst ? bf * 1.3 : 0;
      if (D.medals.length) { y += v.gap / 2; L.yM = y + v.med / 2; y += v.med + 6 + v.gap / 2; }
      L.yR2 = y + v.gap / 2; y += 3 + v.gap;
      L.yDate = y + bf / 2; y += bf * 1.3; L.close = evenWrap(etext('record.closing', '[record closing]'), tw, bf, 'it'); L.yC = y + bf / 2; y += L.close.length * bf * 1.25;
      L.h = y + 8 - 6; L.total = L.h + 6 + btn;
      if (L.total <= H) break;
    }
    // room to spare (a tall phone): the rows breathe, then the sheet sits in the middle
    var add = Math.min(10, Math.max(0, H - L.total) / D.rows.length * 0.8), dy = add * D.rows.length;
    L.row += add; ['yR1', 'yTot', 'ySt', 'yW', 'yM', 'yR2', 'yDate', 'yC'].forEach(function (k) { if (L[k] !== undefined) L[k] += dy; }); L.h += dy; L.total += dy;
    L.off = Math.max(0, (H - L.total) / 2);
    return L;
  }
  function drawB() {
    var S = end.B, D = end.data, L = recordLayout(), v = L.v, px = 6, pw = L.pw, i, bf = L.bf, fl = floorText(11);
    if (S.openAt >= 0 && end.t > S.openAt && !S.pick) { S.pick = true; S.openAt = -1; newPhase(); }
    ART.paper(ctx, 0, 0, W, { h: H, dpr: devScale(), seed: 21 });
    var view = scrollBegin('ending', 0, H, L.total, COLORS.bg);
    ctx.save(); ctx.translate(0, L.off);
    var hb0 = hitboxes.length;
    sheet(px, 6, pw, L.h);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = COLORS.ink;
    fitText(etext('record.title', '[record title]'), MID, L.yT + 3, L.tw - 8, L.tf, 'sc', cssToLogical(MIN_TITLE));
    doubleRule(px + 20, px + pw - 20, L.yR0 + 2);
    if (v.dev) {
      // the device: the regiment's colours cased, crossed behind a drum, on an engraved ground
      ctx.strokeStyle = 'rgba(43,33,24,0.55)'; ctx.lineWidth = 0.9; ctx.beginPath();
      for (i = 0; i < 6; i++) { var hy = L.yD + (i - 2.5) * v.dev * 0.13, hw = 92 - Math.abs(i - 2.5) * 16; ctx.moveTo(MID - 58 - hw * 0.8, hy); ctx.lineTo(MID - 66, hy); ctx.moveTo(MID + 66, hy); ctx.lineTo(MID + 58 + hw * 0.8, hy); }
      ctx.stroke();
      var cs = v.dev * 0.66;
      casedColour(ctx, MID - cs * 0.2, L.yD + cs * 0.5, cs, 1.02); casedColour(ctx, MID + cs * 0.2, L.yD + cs * 0.5, cs, -1.02);
      if (ART.modeIcon) ART.modeIcon(ctx, 'quick-battle', MID, L.yD + v.dev * 0.12, v.dev * 0.72);
    }
    ctx.fillStyle = COLORS.good; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    fitText(D.name, MID, L.yN + 1, L.tw - 6, L.nf, false, fl);
    // the eight campaigns, in the order they were won
    var xF = px + pw - 30 - v.icon - 8, xRa = xF - Math.max(46, bf * 2.9), xN = px + 18 + v.icon + 8;
    ctx.fillStyle = COLORS.muted; ctx.font = font(L.hf, 'sc'); ctx.textAlign = 'right';
    ctx.fillText('raised', xRa, L.yH); ctx.fillText('fell', xF, L.yH); ctx.textAlign = 'center'; ctx.fillText('kept', px + pw - 24 - v.icon / 2, L.yH);
    for (i = 0; i < D.rows.length; i++) {
      var R = D.rows[i], y = L.yRows + i * L.row, cy = y + L.row / 2;
      ctx.fillStyle = 'rgba(43,33,24,0.2)'; ctx.fillRect(px + 18, y, pw - 36, 0.8);
      if (ART.vignette) ART.vignette(ctx, R.id, px + 18, cy - v.icon / 2, v.icon, v.icon, { ring: 'single' });
      ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillStyle = COLORS.ink; ctx.font = font(bf);
      var nm = R.c.short || R.c.name, nw = ctx.measureText(nm).width, rw = xRa - bf * 1.9 - xN, yf = Math.max(fl, bf - 3);
      ctx.font = font(yf, 'num'); var both = nw + ctx.measureText(R.c.years).width + 6 <= rw;
      fitText(nm, xN, cy + 1, both ? nw + 1 : rw, bf, false, fl);
      if (both) { ctx.fillStyle = COLORS.muted; ctx.font = font(yf, 'num'); ctx.fillText(R.c.years, xN + nw + 6, cy + 1); }
      ctx.textAlign = 'right'; ctx.font = font(bf, 'num'); ctx.fillStyle = COLORS.ink; ctx.fillText(R.known ? String(R.raised) : '\u2014', xRa, cy + 1);
      ctx.fillStyle = COLORS.enemy; ctx.fillText(R.known ? String(R.fell) : '\u2014', xF, cy + 1);
      if (R.up) upgradeIcon(R.up, px + pw - 24 - v.icon / 2, cy, v.icon);
    }
    doubleRule(px + 18, px + pw - 18, L.yR1);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = COLORS.ink;
    fitText('Campaigns won ' + D.won + ' of ' + D.rows.length + ' \u00b7 raised ' + D.raised + ' \u00b7 fell ' + D.fell, MID, L.yTot, L.tw, bf, 'num', fl);
    ctx.fillStyle = COLORS.good; fitText('Standing at Yorktown: ' + (D.approx ? 'about ' : '') + D.stand, MID, L.ySt, L.tw, bf, 'num', fl);
    if (L.worst) { ctx.fillStyle = COLORS.ink; fitText(L.worst, MID, L.yW, L.tw, bf, 'num', fl); }
    for (i = 0; i < D.medals.length; i++) ART.battleIcon(ctx, D.medals[i].id, MID + (i - (D.medals.length - 1) / 2) * (v.med + 9) - v.med / 2, L.yM - v.med / 2 - 1, v.med, v.med, { medal: D.medals[i].m });
    ctx.fillStyle = 'rgba(43,33,24,0.55)'; ctx.fillRect(MID - 46, L.yR2, 92, 1);
    ctx.fillStyle = COLORS.ink; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    fitText(recordDate() + (D.sample ? ' (sample)' : ''), MID, L.yDate, L.tw, bf, 'num', fl);
    drawLines(L.close, MID, L.yC, bf, 'it', bf * 1.25);
    // under the sheet
    var by = L.h + 6 + 9;
    if (S.note && end.t - S.noteT < 5) { paperBox(6, by, W - 12, 44, { stroke: COLORS.good, lw: 2 }); ctx.fillStyle = COLORS.good; fitText(S.note, MID, by + 23, W - 30, 19, 'it', fl); }
    else {
      var bx = 6, BT = [['Name', 62, 'endPick', COLORS.good], ['Share', 66, 'endShare', styleOf('inf').fill], ['Watch again', 98, 'endAgain', COLORS.muted], ['Campaign map', 107, 'map', COLORS.enemy]];
      for (i = 0; i < BT.length; i++) { button(bx, by, BT[i][1], 44, BT[i][0], 13, { kind: BT[i][2] }, { fill: BT[i][3] }); bx += BT[i][1] + 5; }
    }
    ctx.restore();
    for (i = hb0; i < hitboxes.length; i++) hitboxes[i].y += L.off;
    scrollEnd(view);
    if (S.pick) drawNamePick();
    endVeil(1 - end.t / 0.7);
  }
  function drawNamePick() {
    var S = end.B, pw = W - 32, px = 16, rh = 48, ph = 54 + 4 * (rh + 6) + 62, py = Math.max(6, (H - ph) / 2), i;
    dim(); hitboxes = []; activeView = null;
    sheet(px, py, pw, ph);
    ctx.fillStyle = COLORS.ink; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    fitText('Name your regiment', MID, py + 30, pw - 30, 25, 'sc', cssToLogical(MIN_TITLE));
    for (i = 0; i < S.names.length; i++) {
      var y = py + 52 + i * (rh + 6), on = S.names[i] === end.data.name;
      paperBox(px + 14, y, pw - 28, rh, { stroke: on ? COLORS.good : COLORS.ink, lw: on ? 3 : 1.5, fill: on ? '#E4EADB' : COLORS.paper });
      ctx.fillStyle = on ? COLORS.good : COLORS.ink; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      fitText(S.names[i], MID, y + rh / 2 + 1, pw - 46, 20, false, floorText(11));
      hitboxes.push({ x: px + 14, y: y, w: pw - 28, h: rh, action: { kind: 'endName', index: i } });
    }
    var by = py + ph - 58, bw = (pw - 34) / 2;
    button(px + 14, by, bw, 44, 'Another four', 14, { kind: 'endReroll' }, { fill: COLORS.muted });
    button(px + 20 + bw, by, bw, 44, 'Keep it', 14, { kind: 'endPickClose' }, { fill: COLORS.good });
  }

  function drawEnding() {
    if (!end) return;
    if (end.scene === 'C') drawC(); else if (end.scene === 'D') drawD(); else if (end.scene === 'E') drawE(); else drawB();
  }

  // ----- the ending's fingers: returns true when the touch belongs to the scene -----
  function endDown(pt, id, hb) {
    if (!end) return false;
    if (hb && hb.action.kind === 'endSkip') { end.skipDown = performance.now(); return false; }
    if (hb || end.scene !== 'C') return false;
    var S = end.C;
    if (S.phase === 'form') {
      var best = -1;
      S.blocks.forEach(function (b, i) {
        var bx = b.placed ? MID + 100 : b.x, by = b.placed ? b.ly : b.y + b.h / 2, hw = b.placed ? 72 : Math.max(26, b.w / 2), hh = b.placed ? b.len / 2 : Math.max(40, b.h / 2 + 30);
        if (Math.abs(pt.x - bx) <= hw && Math.abs(pt.y - by) <= hh) best = i;
      });
      if (best >= 0) { S.drag = { id: id, b: best, x: pt.x, y: pt.y, x0: pt.x, y0: pt.y, moved: false }; S.idle = 0; return true; }
    } else if (S.phase === 'salute') { end.hold = true; end.holdId = id; return true; }
    return false;
  }
  function endMove(pt, id) {
    if (!end) return false;
    if (end.hold && end.holdId === id) return true;
    var g = end.scene === 'C' ? end.C.drag : null;
    if (!g || g.id !== id) return false;
    g.x = pt.x; g.y = pt.y; end.C.idle = 0;
    if (Math.abs(pt.x - g.x0) + Math.abs(pt.y - g.y0) > 10) g.moved = true;
    return true;
  }
  function endUp(pt, id, cancel) {
    if (!end) return false;
    if (end.hold && end.holdId === id) { end.hold = false; return true; }
    var S = end.scene === 'C' ? end.C : null, g = S && S.drag;
    if (!g || g.id !== id) return false;
    S.drag = null;
    if (cancel || S.phase !== 'form') return true;
    // generous: a tap, or any drop up the field, falls in there; only a drop back home does not
    if (!g.moved) { if (!S.blocks[g.b].placed) placeBlock(g.b); }
    else if (g.y < H - 170 || (g.x > MID + 30 && g.y < H - 130)) placeBlock(g.b, g.y);
    return true;
  }
  function endTap(a) {
    if (a) { endingAction(a); return; }
    if (end.scene === 'D') stepD();
    else if (end.scene === 'C' && end.C.phase === 'count' && end.C.t > 0.8) nextScene();
    else if (end.scene === 'B' && end.B.pick) { end.B.pick = false; newPhase(); }
  }

  // ----- the ending's music: drums only on the field, taps on the map, the corps thinning on the road, then silence -----
  function endCorps(I, why, vol) {
    if (end.scene === 'E') { end.E.level = I; end.E.vol = vol === undefined ? 1 : vol; }
    if (!musicLive()) return;
    MUSIC.setIntensity(I); mlog('corps', why + ': ' + I);
    if (vol !== undefined && MUS.volume) MUSIC.setVolume((MUS.volume.march || 0.45) * vol);
  }
  function soloFife() {
    end.E.solo = true;
    if (!musicLive()) return;
    MUSIC.play('roadToBoston', corpsOpts({ tempo: 100, fifes: 1, snares: 0, bass: false, startStrain: 'B', loop: false, ending: 'none' })); mlog('play', 'one fife alone, B strain');
  }
  function endMusic(st, resume) {
    if (st === 'endC') {
      var ph = end && end.C ? end.C.phase : 'form';
      if (ph !== 'form' && ph !== 'march') { musicChange(null, 'fade'); return; }
      musicChange(function () { mvol('lineup'); MUSIC.duck(0); MUSIC.cadence('street24', corpsOpts({ tempo: 66, snares: ph === 'march' ? 2 : 1, bass: ph === 'march', loop: true })); mlog('play', 'drums only, street24 @66'); }, 'fade');
    } else if (st === 'endE') {
      if (resume && end.E.solo) { musicChange(null, 'fade'); return; }
      musicChange(function () {
        mvol('march'); MUSIC.duck(0);
        MUSIC.play('roadToBoston', corpsOpts({ tempo: 104, intro: resume ? 'none' : 'rolloff', intensity: end.E.level, maxFifes: 4, loop: true })); mlog('play', 'roadToBoston'); mlog('intensity', end.E.level);
      }, 'fade');
    } else musicChange(null, 'fade');   // the map and the record: silence (the map's drum taps are accents)
  }
  function drawUpgradeInfo(id) {
    var u = LOGIC.upgradeById(DATA, id);
    if (!u) return;
    var pw = W - 40, px = 20, tf = floorText(16), lines = wrapText(u.text, pw - 40, tf, 'it');
    var h = 30 + 40 + 26 + lines.length * tf * 1.3 + 70, py = H - h - 70;
    dim(); sheet(px, py, pw, h);
    upgradeIcon(id, MID, py + 36, 38);
    ctx.fillStyle = COLORS.ink; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    fitText(u.name, MID, py + 74, pw - 30, 20, 'sc', cssToLogical(MIN_TITLE));
    ctx.textBaseline = 'top'; drawLines(lines, MID, py + 90, tf, 'it', Math.round(tf * 1.3));
    button(px + 50, py + h - 58, pw - 100, 46, 'Back', 16, { kind: 'back' }, { fill: COLORS.muted });
  }

  // "Choose one to keep": three upgrade cards (measured: text shrinks to its floors, then the page scrolls)
  var UP_LEVELS = [{ title: 28, name: 20, text: 16, pad: 12, gap: 10, icon: 44 }, { title: 24, name: 18, text: 15, pad: 8, gap: 8, icon: 38 },
                   { title: 20, name: 16, text: 13, pad: 6, gap: 6, icon: 32 }];
  function upgradeLayout() {
    var best = null;
    for (var li = 0; li < UP_LEVELS.length; li++) {
      var Lv = UP_LEVELS[li], tf = floorText(Lv.text), nf = Math.max(Lv.name, cssToLogical(MIN_TITLE)), tw = W - 24 - Lv.icon - 36;
      var sub = wrapText('Kept for good in every campaign after this one. Yours only: the enemy never has them, and Williamsburg stays as it is.', W - 40, floorText(Lv.text), 'it');
      var y = 18 + Lv.title + 10 + sub.length * Math.round(floorText(Lv.text) * 1.3) + 12, cards = [];
      for (var i = 0; i < upick.offer.length; i++) {
        var u = LOGIC.upgradeById(DATA, upick.offer[i]), tl = wrapText(u.text, tw, tf, 'it'), nl = wrapText(u.name, tw, nf, false);
        var ch = Math.max(Lv.icon + Lv.pad * 2, Lv.pad * 2 + nl.length * nf * 1.15 + 4 + tl.length * tf * 1.28);
        cards.push({ u: u, y: y, h: ch, tl: tl, nl: nl }); y += ch + Lv.gap;
      }
      best = { Lv: Lv, tf: tf, nf: nf, tw: tw, sub: sub, cards: cards, h: y + 40 };
      if (best.h <= H) break;
    }
    return best;
  }
  function drawUpgrade() {
    var L = upgradeLayout(), Lv = L.Lv, picked = upick.picked >= 0;
    ART.paper(ctx, 0, 0, W, { h: H, dpr: devScale(), seed: 15 });
    var view = scrollBegin('upgrade', 0, H, L.h, COLORS.bg);
    ctx.fillStyle = COLORS.good; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    fitText(picked ? 'Kept for good' : 'Choose one to keep', MID, 18 + Lv.title / 2, W - 30, Lv.title, 'sc', cssToLogical(MIN_TITLE));
    ctx.fillStyle = COLORS.ink; ctx.textBaseline = 'top';
    drawLines(L.sub, MID, 18 + Lv.title + 8, L.tf, 'it', Math.round(L.tf * 1.3));
    for (var i = 0; i < L.cards.length; i++) {
      var C = L.cards[i], x = 12, w = W - 24, me = picked && i === upick.picked;
      ctx.globalAlpha = picked && !me ? 0.35 : 1;
      paperBox(x, C.y, w, C.h, { stroke: me ? COLORS.good : screenTime >= TAP_DELAY ? COLORS.ink : COLORS.disabled, lw: me ? 3 : 2 });
      upgradeIcon(C.u.id, x + 12 + Lv.icon / 2, C.y + C.h / 2, Lv.icon);
      var tx = x + 24 + Lv.icon, ty = C.y + (C.h - (C.nl.length * L.nf * 1.15 + 4 + C.tl.length * L.tf * 1.28)) / 2;
      ctx.fillStyle = COLORS.ink; ctx.textAlign = 'left'; ctx.textBaseline = 'top';
      drawLines(C.nl, tx, ty, L.nf, false, Math.round(L.nf * 1.15)); ty += C.nl.length * L.nf * 1.15 + 4;
      ctx.fillStyle = COLORS.good; drawLines(C.tl, tx, ty, L.tf, 'it', Math.round(L.tf * 1.28));
      ctx.globalAlpha = 1;
      if (!picked) hitboxes.push({ x: x, y: C.y, w: w, h: C.h, action: { kind: 'upgrade', index: i } });
    }
    var last = L.cards[L.cards.length - 1];
    ctx.fillStyle = COLORS.muted; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    fitText(picked ? 'To the campaign map' : 'Tap one to keep it', MID, last.y + last.h + 22, W - 30, 17, 'it', floorText(11));
    scrollEnd(view);
  }

  // the dev sheet: any campaign, any place, any upgrades, gate kinds, unlock / reset (measured, then it scrolls)
  function drawDev() {
    ART.paper(ctx, 0, 0, W, { h: H, dpr: devScale(), seed: 16 });
    var C = campaigns(), kinds = Object.keys(DATA.gateKinds || {}), U = DATA.upgrades || [];
    var bh = 44, gap = H < 560 ? 4 : 6, head = floorText(14), x = 10, w = W - 20, cw = (w - gap) / 2;
    var nPlaces = (campOf(dev.camp).stages || DATA._base.stages).length;
    var h = 50 + head + 8 + Math.ceil(C.length / 2) * (bh + gap) + head + 8 + (bh + gap) + head + 8 + Math.ceil(U.length / 2) * (bh + gap) +
            head + 8 + (bh + gap) + (bh + gap) + 20 + 56 + 16 + head + 14 + (bh + gap) * 2;
    var view = scrollBegin('dev', 0, H, h, COLORS.bg);
    ctx.fillStyle = COLORS.enemy; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    fitText('Dev mode', 14, 24, W - 80, 26, 'sc', cssToLogical(MIN_TITLE));
    button(W - 60, 4, 50, 40, 'Close', 12, { kind: 'devClose' }, { fill: COLORS.muted });
    doubleRule(8, W - 8, 46);
    var y = 54, i;
    function headLine(t) { ctx.fillStyle = COLORS.ink; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.font = font(head, 'sc'); ctx.fillText(t, x + 2, y + head / 2); y += head + 8; }
    function toggle(bx, by, bw, label, on, action, disabled) {
      ctx.globalAlpha = disabled ? 0.4 : 1;
      paperBox(bx, by, bw, bh, { stroke: on ? COLORS.good : COLORS.ink, lw: on ? 3 : 1.2, fill: on ? '#E4EADB' : COLORS.paper });
      ctx.fillStyle = on ? COLORS.good : COLORS.ink; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
      if (on) drawCheck(bx + 14, by + bh / 2, 12, COLORS.good, 2.5);
      fitText(label, bx + 26, by + bh / 2 + 1, bw - 32, floorText(14), false, floorText(11));
      ctx.globalAlpha = 1;
      if (action && !disabled) hitboxes.push({ x: bx, y: by, w: bw, h: bh, action: action });
    }
    headLine('Campaign');
    for (i = 0; i < C.length; i++) toggle(x + (i % 2) * (cw + gap), y + Math.floor(i / 2) * (bh + gap), cw, (C[i].short || C[i].name) + (C[i].playable === false ? ' (to come)' : ''), dev.camp === C[i].id, { kind: 'devCamp', index: i }, C[i].playable === false);
    y += Math.ceil(C.length / 2) * (bh + gap);
    headLine('Start at ' + (campOf(dev.camp).stageWord || 'street').toLowerCase());
    var pwd = (w - gap * (nPlaces - 1)) / nPlaces;
    for (i = 0; i < nPlaces; i++) toggle(x + i * (pwd + gap), y, pwd, String(i + 1), dev.at === i, { kind: 'devAt', index: i });
    y += bh + gap;
    headLine('Upgrades for this start' + (campOf(dev.camp).tutorial ? ' (none in Williamsburg)' : ''));
    for (i = 0; i < U.length; i++) toggle(x + (i % 2) * (cw + gap), y + Math.floor(i / 2) * (bh + gap), cw, U[i].name, dev.upgrades.indexOf(U[i].id) >= 0, { kind: 'devUp', index: i });
    y += Math.ceil(U.length / 2) * (bh + gap);
    headLine('Gate types unlocked (saved)');
    var kw = (w - gap * (kinds.length - 1)) / kinds.length;
    for (i = 0; i < kinds.length; i++) toggle(x + i * (kw + gap), y, kw, DATA.gateKinds[kinds[i]].name, progress.kinds.indexOf(kinds[i]) >= 0, { kind: 'devKind', index: i });
    y += bh + gap;
    button(x, y, cw, bh, 'Unlock everything', 13, { kind: 'devAll' }, { fill: COLORS.good });
    button(x + cw + gap, y, cw, bh, 'Reset progress', 13, { kind: 'devReset' }, { fill: COLORS.enemy });
    y += bh + gap;
    ctx.fillStyle = COLORS.muted; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    fitText(dev.note || 'A dev start never saves a win', MID, y + 9, w, floorText(13), 'it', floorText(11));
    y += 20;
    button(x + 30, y, w - 60, 52, 'Start: ' + campName(dev.camp) + ', ' + (dev.at + 1), 16, { kind: 'devStart' }, { fill: COLORS.enemy });
    // the ending, without winning Yorktown: this save's numbers, or sample ones if the war is not won in it
    y += 58;
    headLine('The ending' + (progress.warWon ? '' : ' (sample figures)'));
    button(x, y, w, bh, 'Play the ending', 16, { kind: 'devEnd', index: 0 }, { fill: COLORS.good });
    y += bh + gap;
    for (i = 0; i < 4; i++) button(x + i * ((w - gap * 3) / 4 + gap), y, (w - gap * 3) / 4, bh, ['Surrender', 'Two years', 'Road home', 'Record'][i], 12, { kind: 'devEnd', index: i + 1 }, { fill: COLORS.muted });
    scrollEnd(view);
  }

  function drawTitle() {
    ART.paper(ctx, 0, 0, W, { h: H, dpr: devScale(), seed: 1 });
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = COLORS.ink;
    doubleRule(20, W - 20, H * 0.045);
    ctx.font = font(50);
    ctx.fillText('Fife & Powder', W / 2, H * 0.11);
    ctx.fillStyle = COLORS.enemy;
    ctx.font = font(19, 'sc');
    ctx.fillText('Williamsburg', W / 2, H * 0.11 + 38);
    doubleRule(20, W - 20, H * 0.11 + 56);
    ctx.fillStyle = COLORS.ink;
    ctx.font = font(20, 'it');
    if (progress.warWon) {
      ctx.fillStyle = COLORS.good; ctx.font = font(24, 'sc'); ctx.fillText('The war is won', W / 2, H * 0.25 - 2);
      if (progress.regName) { ctx.fillStyle = COLORS.ink; fitText(progress.regName, W / 2, H * 0.25 + 27, W - 40, 20, 'it', 12); }
    } else {
      ctx.fillText('Steer through gates to gather troops.', W / 2, H * 0.25);
      ctx.fillText('Then form your line and fight.', W / 2, H * 0.25 + 28);
    }
    drawTriangle(W / 2, H * 0.52, 90, 58, true);
    ctx.fillStyle = COLORS.ink;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    fitText('Face each enemy column with what beats it', W / 2, H * 0.71, W - 24, 19, 'it', 12);
    // Quick Play is always there (this test build), beside the start: one row under the main button
    var by = Math.min(H * 0.76, H - 120);
    if (mapOpen()) {
      // after Williamsburg is won: the map, or Williamsburg again
      button(W / 2 - 115, by, 230, 54, 'Campaign map', 22, { kind: 'map' }, { fill: COLORS.enemy });
      button(W / 2 - 150, by + 62, 146, 46, 'Quick Play', 17, { kind: 'qopen' }, { fill: COLORS.good });
      button(W / 2 + 4, by + 62, 130, 46, 'Williamsburg', 16, { kind: 'wburg' }, { fill: COLORS.muted });
    } else {
      button(W / 2 - 115, by, 230, 56, 'Tap to start', 24, null, { fill: COLORS.enemy });
      button(W / 2 - 90, by + 64, 180, 46, 'Quick Play', 18, { kind: 'qopen' }, { fill: COLORS.good });
    }
    devCorner(true);
  }

  // What did the damage, in plain words: the two biggest enemy-type -> our-type kill counts.
  var PLURAL = { inf: 'infantry', cav: 'cavalry', art: 'cannons' };
  function damageLines(kills) {
    var out = { lines: [], tip: '' };
    if (!kills) return out;
    var all = [];
    for (var a = 0; a < 3; a++) for (var v = 0; v < 3; v++) if (kills[1][a][v] > 0) all.push({ a: a, v: v, n: kills[1][a][v] });
    all.sort(function (p, q) { return q.n - p.n; });
    var TI = ['inf', 'cav', 'art'];
    for (var i = 0; i < Math.min(2, all.length); i++) {
      var k = all[i];
      var verb = TI[k.a] === 'art' ? ' felled ' : TI[k.a] === 'cav' ? ' rode down ' : ' shot ';
      out.lines.push('Their ' + PLURAL[TI[k.a]] + verb + k.n + ' of your ' + PLURAL[TI[k.v]]);
    }
    if (all.length) {
      var killer = TI[all[0].a], ctr = counterType(killer);
      if (ctr) out.tip = 'Tip: ' + typeName(ctr) + (/s$/.test(typeName(ctr)) ? ' beat ' : ' beats ') + typeName(killer);
    }
    return out;
  }

  function render() {
    ctx.setTransform(dpr * cssW / W, 0, 0, dpr * cssH / H, 0, 0);
    hitboxes = [];
    activeView = null;
    if (!fontsReady && screen !== 'error') {
      // wait (briefly) for IM Fell so canvas text does not flash in the fallback face
      ctx.fillStyle = COLORS.bg;
      ctx.fillRect(0, 0, W, H);
      return;
    }
    if (screen === 'error' || !ART) {
      ctx.fillStyle = COLORS.bg;
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = COLORS.ink;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      fitText('Data not loaded', W / 2, H / 2 - 16, W - 20, 26, true, 14);
      ctx.fillStyle = COLORS.muted;
      fitText('(' + (dataError || 'art kit missing') + ')', W / 2, H / 2 + 18, W - 20, 15, false, 10);
      return;
    }
    if (screen === 'title') { drawTitle(); return; }
    if (screen === 'map') { drawMap(); return; }
    if (screen === 'upgrade' && upick) { drawUpgrade(); return; }
    if (screen === 'dev') { drawDev(); return; }
    if (screen === 'quick') { drawQuickSheet(); return; }
    if (screen === 'qhist') { drawHistList(); return; }
    if (screen === 'qskirm') { drawSkirmSetup(); return; }
    if (screen === 'ending') { drawEnding(); return; }
    if (screen === 'draft' && draft) { drawDraft(true); return; }
    if (screen === 'crier' && crier && crier.mode === 'draft' && draft) {
      drawDraft(false);    // the draft stays behind the sheet; only the sheet takes taps
      drawCrier();
      return;
    }

    var sx = 0, sy = 0;
    if (screen === 'run') {
      drawStreetScene(STREET.scroll);
      drawMarchEnemy(enemyLine.y - FIELD_E);
      drawPairs();
      drawArmy(run.army, armyX);
      drawFloats();
    } else if (screen === 'line') {
      drawLanes(line.res);
      drawUnits(0, 1);
      drawLine();
      if (transSnap && line.tr < TRANS_T) {
        // the street eases up and fades into the field while the column fans out into its blocks
        var te = line.tr / TRANS_T; te = te * te * (3 - 2 * te);
        var kk = transSnap.height / H, top0 = HUD_H;
        ctx.globalAlpha = Math.max(0, 1 - 1.4 * line.tr / TRANS_T);
        ctx.drawImage(transSnap, 0, top0 * kk, transSnap.width, transSnap.height - top0 * kk, 0, top0 - te * 110, W, H - top0);
        ctx.globalAlpha = 1;
      }
    } else if (screen === 'battle' || screen === 'defeat') {
      drawLanes(false);
      if (shake > 0 && screen === 'battle' && !reduceMotion) { sx = (Math.random() - 0.5) * 4 * shake; sy = (Math.random() - 0.5) * 4 * shake; ctx.translate(sx, sy); }
      var bres = screen === 'battle' && battle && battle.res;
      if (bres && !(bt.over && battle.endT > 0.2)) drawReserveBox(reserveLabel(), 0, bt.reserve.state >= 2 || bt.over, resGeom(bt.reserve.type, bt.reserve.n).h);
      if (screen === 'battle') { drawFlankArrows(); drawDust(); }
      drawUnits(0);
      drawFx();
      if (screen === 'battle') drawBattleMarks();
    } else if (screen === 'crier' || screen === 'victory') {
      drawStreetScene(STREET.scroll);
      drawArmy(run.army, MID);
    }
    if (sx || sy) ctx.translate(-sx, -sy);
    var hudArmy = screen === 'battle' ? LOGIC.battleArmy(bt, 0) : screen === 'defeat' ? { inf: 0, cav: 0, art: 0 } : run.army;
    drawHud(hudArmy, screen === 'run' || screen === 'line' || screen === 'battle');
    drawStageBanner();
    drawSteerCaption();
    drawKindCaption();
    if (screen === 'battle') {
      // drawn above
    } else if (screen === 'crier' && crier) {
      drawCrier();
    } else if (screen === 'defeat') {
      drawDefeat();
    } else if (screen === 'victory') {
      drawVictory();
    }
  }

  // ---------- fonts: wait for IM Fell (at most 1.5 s; a blocked font request falls back to Georgia) ----------
  var fontsReady = false;
  (function () {
    function ready() { if (fontsReady) return; fontsReady = true; lodCache.key = ''; if (crier) crier.layout = null; }
    try {
      if (document.fonts && document.fonts.load) {
        Promise.all([document.fonts.load('20px "IM Fell English"'), document.fonts.load('italic 20px "IM Fell English"'),
                     document.fonts.load('20px "IM Fell English SC"')]).then(ready, ready);
        setTimeout(ready, 1500);
      } else ready();
    } catch (err) { ready(); }
  })();
  if (ART && ART.sprites && ART.sprites.prewarm) { try { ART.sprites.prewarm([9, 11, 13, 13.5, 16, 20], dpr * cssW / W); } catch (err) { /* lazy */ } }

  // ---------- loop ----------
  var last = null;
  function frame(ts) {
    if (last === null) last = ts;
    var dt = (ts - last) / 1000;
    last = ts;
    if (!(dt >= 0)) dt = 0;
    if (dt > 0.05) dt = 0.05;  // tab switches / hitches: never jump through a gate
    update(dt);
    render();
    window.requestAnimationFrame(frame);
  }
  window.requestAnimationFrame(frame);
  // automated checks only (inert unless the page URL ends in #test): start a run at street `index` with an army
  if (/#test/.test(String(window.location.hash))) {
    // sound by sound, on demand: __fpSound('cannon') plays it; __fpRender('cannon') renders it offline and
    // returns { peakDb, durTo40, bands: { low (<150 Hz), mid (150-500), high (>2 kHz) } } as shares of energy
    window.__fpSound = function (kind, opts) { initAudio(); try { if (audio && audio.state === 'suspended') audio.resume(); } catch (e) {} if (eng) playSound(eng, kind, audio.currentTime + 0.02, opts); };
    window.__fpRender = function (kinds, secs) {
      var OAC = window.OfflineAudioContext || window.webkitOfflineAudioContext, sr = 44100, len = Math.floor(sr * (secs || 4));
      var oc = new OAC(2, len, sr), E = makeEngine(oc);
      String(kinds).split('+').forEach(function (k) { playSound(E, k, 0.05); });
      return oc.startRendering().then(function (b) {
        var L = b.getChannelData(0), R = b.getChannelData(1), n = L.length, m = new Float32Array(n), pk = 0, i;
        for (i = 0; i < n; i++) { m[i] = (L[i] + R[i]) / 2; pk = Math.max(pk, Math.abs(L[i]), Math.abs(R[i])); }
        // duration to -40 dB below the peak, on 10 ms RMS windows
        var w = 441, last = 0, thr = pk * 0.01;
        for (i = 0; i + w <= n; i += w) { var e = 0; for (var j = i; j < i + w; j++) e += m[j] * m[j]; if (Math.sqrt(e / w) * 1.414 > thr) last = i + w; }
        // FFT of the whole buffer (zero-padded to a power of two)
        var N = 1; while (N < n) N <<= 1;
        var re = new Float64Array(N), im = new Float64Array(N);
        for (i = 0; i < n; i++) re[i] = m[i];
        for (var x = 1, y = 0; x < N; x++) { var bit = N >> 1; for (; y & bit; bit >>= 1) y ^= bit; y ^= bit; if (x < y) { var t = re[x]; re[x] = re[y]; re[y] = t; } }
        for (var size = 2; size <= N; size <<= 1) {
          var ang = -2 * Math.PI / size, wr = Math.cos(ang), wi = Math.sin(ang);
          for (var st = 0; st < N; st += size) { var cr = 1, ci = 0; for (var k = 0; k < size / 2; k++) {
            var a1 = st + k, b1 = a1 + size / 2, tr = re[b1] * cr - im[b1] * ci, ti = re[b1] * ci + im[b1] * cr;
            re[b1] = re[a1] - tr; im[b1] = im[a1] - ti; re[a1] += tr; im[a1] += ti; var nr = cr * wr - ci * wi; ci = cr * wi + ci * wr; cr = nr; } }
        }
        var lo = 0, mid = 0, hi = 0, tot = 0;
        for (i = 1; i < N / 2; i++) { var f = i * sr / N, p = re[i] * re[i] + im[i] * im[i]; tot += p; if (f < 150) lo += p; else if (f < 500) mid += p; else if (f > 2000) hi += p; }
        return { peakDb: +(20 * Math.log10(pk || 1e-9)).toFixed(1), durTo40: +(last / sr - 0.05).toFixed(2),
                 bands: { low: +(lo / tot).toFixed(2), mid: +(mid / tot).toFixed(2), high: +(hi / tot).toFixed(2) } };
      });
    };
    // layout checks: open the draft after street `index` with this army / deck / offer (opts.crier: 'right' | 'open' | 'none')
    window.__fpDraft = function (index, army, deck, offer, opts) {
      opts = opts || {};
      window.__fpJump(index, army, deck);
      run.stageIndex = index; screen = 'battle';
      run.lastBattle = { stage: index, reason: opts.reason || 'your cavalry rode down their cannons on the right', report: { lost: 12, back: 6, rows: [] } };
      if (!openDraft()) return false;
      if (offer) draft.offer = offer.slice();
      if (opts.crier === 'none') run.stageCrier = null;
      else if (run.stageCrier && opts.crier === 'right') { var c = run.stageCrier; if (c.quiz) { c.answered = c.quiz.answerIndex; c.correct = true; c.bonus = 4; } else c.read = true; }
      if (opts.lesson !== undefined && run.stageCrier) { run.stageCrier.lesson = HISTORY.lessons[opts.lesson]; run.stageCrier.quiz = validQuiz(run.stageCrier.lesson.quiz) ? run.stageCrier.lesson.quiz : null; run.stageCrier.layout = null; }
      if (opts.open && run.stageCrier) openCrierSheet(run.stageCrier);
      return true;
    };
    window.__fpVictory = function (army) {
      window.__fpJump(5, army || { inf: 120, cav: 88, art: 104 });
      run.streets = DATA.stages.map(function (s, i) { return { stage: i, name: s.name, lost: 100 + i, back: 50 + i }; });
      run.gathered = 999; run.fell = 432; run.returned = 210;
      openVictory();
    };
    // music: the engine's stats and position, the controller's state, and its log of changes
    window.__fpMusic = function () {
      return { on: mus.on, state: mus.state, level: mus.level, gates: mus.gates, distant: mus.distant,
               stats: MUSIC && mus.on ? MUSIC.stats() : null, position: MUSIC && mus.on ? MUSIC.position() : null,
               ctx: audio ? audio.state : String(audio) };
    };
    window.__fpMusicLog = mus.log;
    window.__fpSfxLog = null;   // set to [] to record every game sound (kind, time, opts) for an offline replay
    // offline render through the game's own master chain: music (actions: [[t, method, ...args]] on the engine)
    // over a replay of recorded game sounds ([[t, kind, opts]]); returns peak / RMS (dBFS) of the mix
    window.__fpMusicRender = function (o) {
      o = o || {};
      var sfxList = o.sfx || [], E = null, secs = o.seconds || 10;
      var chain = function (oc) { E = makeEngine(oc); for (var i = 0; i < sfxList.length; i++) playSound(E, sfxList[i][1], sfxList[i][0], sfxList[i][2] || {}); return E.master; };
      var stat = function (b) {
        var L = b.getChannelData(0), R = b.getChannelData(1), n = L.length, pk = 0, ss = 0, nan = 0, over = 0;
        for (var i = 0; i < n; i++) { var x = L[i], y = R[i]; if (x !== x || y !== y) nan++; var m = Math.max(Math.abs(x), Math.abs(y)); if (m > pk) pk = m; if (m >= 0.99) over++; ss += (x * x + y * y) / 2; }
        var win = (o.windows || []).map(function (w) { var a = Math.floor(w[0] * b.sampleRate), z = Math.min(n, Math.floor(w[1] * b.sampleRate)), e = 0; for (var j = a; j < z; j++) e += (L[j] * L[j] + R[j] * R[j]) / 2; return w[0] + '-' + w[1] + 's ' + (10 * Math.log10(e / Math.max(1, z - a) || 1e-12)).toFixed(1); });
        return { peakDb: +(20 * Math.log10(pk || 1e-9)).toFixed(2), rmsDb: +(10 * Math.log10(ss / n || 1e-12)).toFixed(2), nan: nan, samplesAt0dB: over, windows: win };
      };
      if (o.noMusic) {
        var oc = new OfflineAudioContext(2, Math.floor(44100 * secs), 44100); chain(oc);
        return oc.startRendering().then(stat);
      }
      var ropts = Object.assign({ seconds: secs, chain: chain, actions: o.actions || [] }, o.opts || {});
      return MUSIC.render(o.id, ropts).then(function (r) { var st = stat(r.buffer); st.ms = Math.round(r.ms); st.stats = r.stats; return st; });
    };
    // campaigns: start one (at a place), set the saved progress (null = blank), read it back
    window.__fpCampaign = function (id, at, ups) { if (ups) { dev.upgrades = ups.slice(); newRun(id, at || 0, true); } else newRun(id, at || 0, false); return DATA.campaign ? DATA.campaign.id : null; };
    window.__fpProgress = function (obj) { if (obj !== undefined) { progress = cleanProgress(obj || {}); saveProgress(); } return JSON.parse(JSON.stringify(progress)); };
    window.__fpScreen = function (s) { if (s === 'map') openMap(); else if (s === 'dev') openDev(); else if (s === 'upgrade') openUpgradePick(curCamp); else if (s === 'title') setScreen('title'); else if (s === 'ending') openEnding(); return screen; };
    // the ending: a scene ('C' surrender field, 'D' two years, 'E' road home, 'B' record) with opts { army, sample, rec, name,
    // medals }; without opts, this save's numbers
    window.__fpEnding = function (scene, opts) { openEnding(opts || null, scene || 'C'); return end.scene; };
    window.__fpEnd = function () {
      if (!end) return null;
      var C = end.C, E = end.E, D = end.D, X = end.data;
      return { scene: end.scene, t: end.t, screen: screen, stand: X.stand, raised: X.raised, fell: X.fell, approx: X.approx, sample: X.sample, name: X.name, army: X.army, rows: X.rows.map(function (r) { return [r.id, r.raised, r.fell, r.up]; }),
               C: C ? { phase: C.phase, t: C.t, placed: C.order.length, size: C.size, drops: C.drops, pass: C.pass, pos: C.pos, cap: C.cap, T: [C.T1, C.T2, C.T3, C.T4, C.Tend], blocks: C.blocks.map(function (b) { return [b.type, b.x, b.y + b.h / 2]; }) } : null,
               D: D ? { i: D.i } : null, E: E ? { passed: E.passed, z: E.z, left: E.left, keep: E.keep, level: E.level, solo: E.solo, trio: E.trio } : null,
               B: end.B ? { pick: end.B.pick, note: end.B.note, names: end.B.names, total: end.scene === 'B' ? recordLayout().total : 0, H: H } : null };
    };
    window.__fpStorage = function () { return storageOK; };
    // Quick Play: 'sheet' | 'battle' (opts: size, diff, fog, ups, strip) | 'historic' (opts.id) | 'hist' (the list) |
    // 'skirm' (the set-up) | 'skirmish' (opts: camp, place, kinds { trade: true, ... }, ups)
    window.__fpQuick = function (mode, opts) {
      opts = opts || {};
      if (mode === 'sheet') openQuick('title');
      else if (mode === 'battle') { for (var k in opts) qp.qb[k] = opts[k]; startQuickBattle(); }
      else if (mode === 'historic') startHistoric(opts.id || 'trenton');
      else if (mode === 'hist') openHist();
      else if (mode === 'skirm') openSkirm();
      else if (mode === 'skirmish') { skirmInit(); for (var j in opts) qp.sk[j] = opts[j]; startSkirmish(); }
      return screen;
    };
    // straight to the line-up (every gate left is taken as the army stands), and FIGHT
    window.__fpLine = function () { if (screen === 'run') { enemyLine.y = FIELD_E; startLine(); } return screen; };
    window.__fpFight = function () { if (screen === 'line') startFight(); return screen; };
    // which campaigns saved progress opens (ignoring the #test unlock)
    window.__fpOpens = function () { var o = {}; campaigns().forEach(function (c) { var ok = true; (c.opens || []).forEach(function (x) { if (!isWon(x)) ok = false; }); o[c.id] = ok; }); return o; };
    window.__fpJump = function (index, army, deck) {
      newRun();
      if (army) { run.army = LOGIC.addUnits(army, 'inf', 0); run.gathered = LOGIC.armyTotal(run.army); }
      if (deck) run.deck = deck.slice();
      hintSeen = index > 0;
      // a player who reaches this street has seen the earlier streets' captions
      if (index > 1) taught.uneven = true;
      if (index > 2) { taught.reserve = taught.eres = taught.reserveSwipe = taught.gatesRow = true; }
      if (index > 3) taught.fog = true;
      startStage(index);
    };
  }
  // read-only peek for automated checks
  window.__fpState = function () {
    return { rm: reduceMotion, tr: line ? line.tr : -1, poses: POSE, voices: eng ? eng.ends.length : 0, audio: audio ? audio.state : String(audio), muted: muted,
             shake: shake, crierReport: crier ? crier.report : run && run.stageCrier ? run.stageCrier.report : null, streets: run ? run.streets.length : 0,
             screen: screen, stage: run ? run.stageIndex : -1, army: run ? run.army : null,
             quick: run && run.quick ? { mode: run.quick.mode, size: run.quick.size, diff: run.quick.diff, id: run.quick.id, medal: run.quick.medal || 0, qfog: run.qfog || null } : null,
             qp: { strip: qp.qb.strip, note: qp.note, sel: qp.sel, sk: qp.sk, n: qp.qb.n }, theme: DATA.campaign ? DATA.campaign.theme : null,
             camp: run ? run.camp : null, dev: devActive(), ups: DATA.upgradesOn || [], mods: DATA.mods || null, pool: DATA.draftPool || null,
             mil: run ? run.mil || 0 : 0, milLost: run ? run.milLost || 0 : 0, eups: enemyUps(), emods: DATA.emods || null, bmods: bt ? bt.mods : null,
             lastReport: run && run.lastBattle && run.lastBattle.report && run.lastBattle.report.rows ? { rows: run.lastBattle.report.rows, mil: run.lastBattle.report.mil, lost: run.lastBattle.report.lost } : null,
             report: battle && battle.report ? { rows: battle.report.rows, mil: battle.report.mil } : null, milUnits: bt ? (function () { var n = 0; for (var q = 0; q < bt.n; q++) if (bt.units[q].mil) n++; return n; })() : 0,
             upick: upick ? { offer: upick.offer.slice(), picked: upick.picked } : null, mapSel: mapSel, marks: mapMarks.map(function (m) { return { id: m.id, x: m.x, y: m.y }; }),
             pairs: pairs.map(function (p) { return { l: p.left.id, r: p.right.id, chosen: p.chosen, result: p.result ? { kind: p.result.kind, gained: p.result.gained, paid: p.result.paid, lost: p.result.lost, win: p.result.win } : null }; }),
             slots: line ? line.slots.map(function (p) { return p ? p.type + p.n + (p.half ? 'h' : '') : null; }) : null,
             eres: bt ? { state: bt.eres.state, lane: bt.eres.lane, type: bt.eres.type, n: bt.eres.n } : null,
             steps: bt ? bt.steps.slice() : [], geom: { E: FIELD_E, P: FIELD_P, resTop: RES_TOP, H: H },
             over: !!(bt && bt.over), winner: bt ? bt.winner : -1, t: battle ? battle.t : 0,
             units: bt ? bt.n : 0, flanks: battle ? battle.flanks.length : 0,
             slow: !!(battle && battle.slowT >= 0 && battle.slowT < SLOW_TIME), flankStreets: run ? run.flankStreets : 0,
             crier: run && run.stageCrier ? { answered: run.stageCrier.answered, correct: run.stageCrier.correct,
                      bonus: run.stageCrier.bonus, quiz: !!run.stageCrier.quiz,
                      answerIndex: run.stageCrier.quiz ? run.stageCrier.quiz.answerIndex : -1 } : null,
             res: bt ? { state: bt.reserve.state, lane: bt.reserve.lane, at: bt.reserve.commitT, auto: bt.reserve.auto,
                         type: bt.reserve.type, n: bt.reserve.n, hold: bt.hold.map(function (h) { return h.slice(); }), t: bt.t } : null,
             laneFall: bt ? bt.laneFall.slice() : [], reason: battle ? battle.reason : '',
             fog: run ? run.fog.slice() : null, deck: run ? run.deck.slice() : null, justDrafted: run ? run.justDrafted : null,
             dealt: run && run.dealt ? run.dealt : null, cols: run ? run.cols : null,
             draft: draft ? { scout: draft.scout, picked: draft.picked, offer: draft.offer.slice(), fog: draft.fog,
                              saw: draft.scoutSaw } : null,
             report: battle && battle.report ? battle.report : null, lastReport: run && run.lastBattle ? run.lastBattle.report || null : null,
             totals: run ? { gathered: run.gathered, fell: run.fell, returned: run.returned } : null,
             line: line ? { res: line.res, deep: line.deep, caption: line.caption, helper: line.helper, demo: !!line.demo,
                            btns: line.btns, taught: { rear: !!taught.rearDone, split: !!taught.splitDone }, drag: line.drag ? { slot: line.drag.slot, to: line.drag.to, moved: line.drag.moved } : null,
                            slotXY: [0, 1, 2, 3, 4, 5, 6].map(function (i) { var p = slotPos(i); return [p.x, p.y]; }),
                            outn: [0, 1, 2].map(function (l) { return outnumbered(l, myLane(l)); }),
                            marks: [0, 1, 2].map(function (l) { var m = laneMarks(l, myLane(l)); return m.main + (m.next ? '/' + m.next : ''); }) } : null,
             hit: hitboxes.map(function (h) { return { x: h.x + h.w / 2, y: h.y + h.h / 2, kind: h.action.kind, index: h.action.index }; }) };
  };
})();
