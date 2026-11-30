/* Fife & Powder: ink-and-paper art kit.
 * Plain script, no modules, no dependencies. Exposes one global, FP_ART.
 * Every drawing function is (ctx, x, y, size, opts) and draws centred on x, y.
 * Figures are authored in a 32-unit box (hat to feet = 32 units = `size` px).
 * Friend/foe rule: friends face UP/RIGHT (back view, dark head), foes face DOWN/LEFT (front view, pale face,
 * light crossbelts). Both sides' line infantry wear the v6 cocked hat (tricorn): see HAT and tricorn().
 */
(function (root) {
  'use strict';

  var C = {
    paper: '#F1E6CF', paperDk: '#E9DCBA', ink: '#2B2118',
    red: '#9C3B2A', redDk: '#8A2F20', blue: '#2F4A6B',
    ochre: '#B8862B', ochreDk: '#7A5512', charcoal: '#3A3632', green: '#2B4A2E',
    earth: '#E3D1A9', hair: '#5E4632', brick: '#B5664E', brickDk: '#84432F', shingle: '#8C7D69', shingleDk: '#6E6152', wallShade: '#A79A80', verge: '#E0DAB2', muted: '#6B5E4E', fog: '#E2D9C3'
  };
  var FONT = "'IM Fell English', Georgia, serif";
  var FONT_SC = "'IM Fell English SC', Georgia, serif";
  // numerals and "+" in a lining-figure serif (IM Fell and Georgia have old-style figures: "+1" reads "+I")
  var NUM_FONT = "'Libre Baskerville', Baskerville, 'Times New Roman', Times, 'Liberation Serif', 'Nimbus Roman', serif";
  var TYPE_COLOR = { inf: C.blue, cav: C.ochreDk, gun: C.charcoal };
  var TAU = Math.PI * 2;

  function normType(t) {
    if (t === 'art' || t === 'cannon' || t === 'cannons' || t === 'gun') return 'gun';
    if (t === 'cav' || t === 'cavalry') return 'cav';
    return 'inf';
  }

  // ---------- small path helpers ----------
  function P(ctx, a) {
    ctx.beginPath(); ctx.moveTo(a[0], a[1]);
    for (var i = 2; i < a.length; i += 2) ctx.lineTo(a[i], a[i + 1]);
    ctx.closePath();
  }
  function FS(ctx, fill, stroke, lw) {
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke && lw > 0) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.stroke(); }
  }
  function L(ctx, x0, y0, x1, y1, col, lw) {
    ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1);
    ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.stroke();
  }
  function PL(ctx, a, col, lw) {
    ctx.beginPath(); ctx.moveTo(a[0], a[1]);
    for (var i = 2; i < a.length; i += 2) ctx.lineTo(a[i], a[i + 1]);
    ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.stroke();
  }
  function O(ctx, x, y, r) { ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); }
  function E(ctx, x, y, rx, ry, rot) { ctx.beginPath(); ctx.ellipse(x, y, rx, ry, rot || 0, 0, TAU); }
  function rng(seed) {
    var s = (seed | 0) || 1;
    return function () { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
  }
  function hash(i) { var x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }
  var SHADOW = 'rgba(43,33,24,0.16)';

  // LOD: 0 large (22+ px), 1 medium (12-21 px), 2 small (under 12 px)
  function lodForSize(size) { return size >= 22 ? 0 : size >= 12 ? 1 : 2; }
  // the size to use for a field whose largest block holds n figures
  var LOD_SIZE = [30, 16, 9];
  function lodForCount(n) { return n <= 12 ? 0 : n <= 36 ? 1 : 2; }
  // centre-to-centre spacing [x, y] for blocks, per LOD (px)
  var SPACING = {
    inf: [[21, 34], [11, 19], [8, 10]],
    cav: [[36, 34], [20, 19], [12, 10]],
    gun: [[38, 30], [21, 17], [14, 10]]
  };

  // ======================================================================
  // FIGURES
  // ======================================================================
  // px = how many design units make one screen pixel (1 / scale)

  function blastShape(ctx, x, y, r, ang) {
    // muzzle blast: an 8-point star stretched along the shot
    ctx.save(); ctx.translate(x, y); ctx.rotate(ang);
    ctx.beginPath();
    for (var i = 0; i < 16; i++) {
      var a = i / 16 * TAU, rr = (i % 2 ? 0.42 : 1) * r * (Math.abs(Math.cos(a)) * 0.6 + 0.55);
      var px = Math.cos(a) * rr * (Math.cos(a) > 0 ? 1.5 : 0.6), py = Math.sin(a) * rr;
      if (i) ctx.lineTo(px, py); else ctx.moveTo(px, py);
    }
    ctx.closePath();
    ctx.restore();
  }

  // hatched ground shadow (no flat tone): 45-degree strokes clipped to an ellipse
  function hShadow(ctx, x, y, rx, ry, px) {
    ctx.save(); E(ctx, x, y, rx, ry); ctx.clip();
    var st = Math.max(1.5, 1.7 * px);
    ctx.beginPath();
    for (var i = -rx - ry * 2; i < rx + ry * 2; i += st) { ctx.moveTo(x + i - ry, y + ry); ctx.lineTo(x + i + ry, y - ry); }
    ctx.strokeStyle = 'rgba(43,33,24,0.5)'; ctx.lineWidth = Math.max(0.5, 0.6 * px); ctx.stroke();
    ctx.restore();
  }

  // Friendly head from behind with a cocked hat whose REAR POINT is centred and aimed down at the camera:
  // a wide, flat ink chevron (side points out and slightly up), a low crown, a thin band of hair,
  // a short queue and a paper nape above the collar. hx, hy = head centre, k = scale.
  // HAT.binding: 'pale' (default, chosen by eye: thin pale tape along the brim at Large only) or 'none'.
  // HAT.hair: the back-of-head colour ('#9A8A74' powdered grey-brown, chosen; '#6B4A30' warm brown also tested).
  // HAT.style: 'v6' (chosen) | 'chevron' (v5) | 'point' | 'tri3q' | 'boat' (the rejected v6 candidates, kept for comparison)
  // HAT.foe: 'tricorn' (v6: British line infantry in cocked hats) | 'bearskin' (v3-v5 grenadier cap)
  // Call FP_ART.sprites.clear() after changing either.
  var HAT = { style: 'v6', foe: 'tricorn', binding: 'pale', hair: '#9A8A74', tipBack: 0.2, tipFront: -1.3, tipSmallBack: -10.0, tipSmallFront: -9.4 };
  // device pixels per CSS px of the canvas being drawn (set by the sprite cache), so tape lines can be 1 device px
  var CUR_DPR = 1;
  function curDpr() { return CUR_DPR || 1; }
  // tape (worsted binding) width in design units: about 1 device px, never thinner than 0.55 units; 0 = do not draw
  function tapeW(lod, px) {
    var d = curDpr(), dev = px / d;
    if (lod === 2) return d >= 2 ? dev : 0;
    if (d < 2) return lod === 0 ? px : 0;
    return Math.max(0.55, dev * 1.05);
  }
  // Hat v6: the cocked hat (tricorn). Origin = centre of the brim line on the head; W = half-width (design units).
  // view 'front': one corner aimed at the camera (point down), two side corners out, a low crown above the rear brim.
  //   The worsted tape is drawn as a pale TRIANGLE: the rear brim edge across the top + the V of the two front flaps.
  // view 'back3q': seen from behind and above (true view): rear brim nearest (bottom), front point away (up).
  // view 'boat': seen from behind at eye level: the rear brim as a band with the corners out, crown above.
  // d = depth (how far above the camera looks down), tw = tape width (0 = none), ck = draw the cockade.
  // front view geometry for depth d: [side corner y, front point y, rear edge y, crown top y]
  function frontGeo(d, cr) { return [-1.2 - d * 0.7, 1.0 + d * 2.3, -1.9 - d * 1.5, -1.9 - d * 1.5 - (cr || 2.0)]; }
  function tricorn(ctx, view, W, d, tw, ck, inkCol, paleCol, rear, cr) {
    var ink = inkCol || C.ink, pale = paleCol || C.paper;
    if (view === 'front') {
      var G = frontGeo(d, cr), yS = G[0], yF = G[1], yR = G[2], yC = G[3];
      ctx.beginPath();
      ctx.moveTo(-W - 0.4, yS - 0.7);
      ctx.quadraticCurveTo(-W * 0.55, yR + 0.25, -2.8, yR);
      ctx.bezierCurveTo(-2.9, yC, 2.9, yC, 2.8, yR);
      ctx.quadraticCurveTo(W * 0.55, yR + 0.25, W + 0.4, yS - 0.7);
      ctx.quadraticCurveTo(W * 0.45, (yS + yF) * 0.5 - 0.1, 0.8, yF - 0.45); ctx.lineTo(0, yF + 0.25); ctx.lineTo(-0.8, yF - 0.45);
      ctx.quadraticCurveTo(-W * 0.45, (yS + yF) * 0.5 - 0.1, -W - 0.4, yS - 0.7);
      ctx.closePath(); ctx.fillStyle = ink; ctx.fill();
      if (tw) {
        // the V: top edges of the two front flaps, from the side corners to well above the front corner,
        // so the flap faces show as a solid band under it (a V hugging the outline reads as a round brim)
        var cx = W - Math.max(1.0, tw * 1.2) * 1.2, vy = yF - Math.max(1.6, 0.4 * (yF - yR));
        ctx.beginPath();
        ctx.moveTo(-cx, yS - 0.35); ctx.quadraticCurveTo(-cx * 0.5, (yS + vy) * 0.5 + 0.25, 0, vy);
        ctx.quadraticCurveTo(cx * 0.5, (yS + vy) * 0.5 + 0.25, cx, yS - 0.35);
        if (rear) { // the rear brim edge, hidden behind the crown in the middle (Large only)
          ctx.moveTo(-cx, yS - 0.55); ctx.quadraticCurveTo(-cx * 0.6, yR + 0.6, -2.7, yR + 0.45);
          ctx.moveTo(cx, yS - 0.55); ctx.quadraticCurveTo(cx * 0.6, yR + 0.6, 2.7, yR + 0.45);
        }
        ctx.strokeStyle = pale; ctx.lineWidth = tw; ctx.lineCap = 'round'; ctx.lineJoin = 'miter'; ctx.stroke(); ctx.lineCap = 'butt'; ctx.lineJoin = 'round';
      }
      if (ck) { // cockade on the wearer's left (viewer's right when facing us): a pale button on the flap
        O(ctx, W * 0.42, (yS + yF) * 0.5 + 0.1, 0.6); ctx.fillStyle = pale; ctx.fill();
      }
    } else if (view === 'back3q') {
      var yB = 0.2, ax = -0.5, ay = -4.6 - d * 1.2;
      ctx.beginPath();
      ctx.moveTo(-W - 0.3, yB - 0.7);
      ctx.quadraticCurveTo(-W * 0.45, ay * 0.45, ax, ay);
      ctx.quadraticCurveTo(W * 0.45, ay * 0.45, W + 0.3, yB - 0.7);
      ctx.quadraticCurveTo(W * 0.5, yB + 2.0, 0, yB + 2.1);
      ctx.quadraticCurveTo(-W * 0.5, yB + 2.0, -W - 0.3, yB - 0.7);
      ctx.closePath(); ctx.fillStyle = ink; ctx.fill();
      if (tw) {
        var j = Math.max(0.9, tw * 1.1), cx2 = W - j * 1.2;
        ctx.beginPath();
        ctx.moveTo(-cx2, yB - 0.5); ctx.quadraticCurveTo(-W * 0.42, ay * 0.4 + j * 0.5, ax, ay + j * 1.3);
        ctx.quadraticCurveTo(W * 0.42, ay * 0.4 + j * 0.5, cx2, yB - 0.5);
        ctx.moveTo(-cx2, yB - 0.3); ctx.quadraticCurveTo(0, yB + 1.3, cx2, yB - 0.3);
        ctx.strokeStyle = pale; ctx.lineWidth = tw; ctx.lineCap = 'round'; ctx.stroke(); ctx.lineCap = 'butt';
      }
    } else { // 'boat'
      ctx.beginPath();
      ctx.moveTo(-W - 0.3, -2.9);
      ctx.quadraticCurveTo(-W * 0.5, -1.2, -2.7, -1.3);
      ctx.bezierCurveTo(-2.5, -4.9, 2.5, -4.9, 2.7, -1.3);
      ctx.quadraticCurveTo(W * 0.5, -1.2, W + 0.3, -2.9);
      ctx.quadraticCurveTo(W * 0.6, 1.4, 0, 1.7);
      ctx.quadraticCurveTo(-W * 0.6, 1.4, -W - 0.3, -2.9);
      ctx.closePath(); ctx.fillStyle = ink; ctx.fill();
      if (tw) {
        var cx3 = W - 1.0;
        ctx.beginPath(); ctx.moveTo(-cx3, -2.2); ctx.quadraticCurveTo(0, 0.4, cx3, -2.2);
        ctx.strokeStyle = pale; ctx.lineWidth = tw; ctx.lineCap = 'round'; ctx.stroke(); ctx.lineCap = 'butt';
      }
    }
  }
  // which view each side uses at each style: ours are seen from behind, theirs from the front
  // per style: depth d and half-width W at [large, medium, small]
  var HAT_D = { point: [0.4, 0.4, 0.4], deep: [1.3, 1.3, 1.3], top: [2.1, 2.1, 2.1], v6: [1.4, 1.6, 0.8], tri3q: [0.5, 0.5, 0.5], boat: [0.4, 0.4, 0.4] };
  var HAT_W = { point: [7.0, 7.6, 7.2], deep: [7.4, 8.0, 8.2], top: [7.6, 8.2, 8.2], v6: [7.4, 8.0, 8.4], tri3q: [7.0, 7.6, 7.2], boat: [7.0, 7.6, 7.2] };
  function hatD(lod) { return (HAT_D[HAT.style] || HAT_D.v6)[lod || 0]; }
  function hatW(lod) { return (HAT_W[HAT.style] || HAT_W.v6)[lod || 0]; }
  // translate so the front corner of a front-view hat lands at y = tip (head-centred coordinates)
  function frontAt(ctx, tip, d) { ctx.translate(0, tip - frontGeo(d)[1]); }
  function hatView(side) {
    if (side) return 'front';
    return HAT.style === 'tri3q' ? 'back3q' : HAT.style === 'boat' ? 'boat' : 'front';
  }
  function friendHead(ctx, lod, hx, hy, k, px, binding) {
    ctx.save(); ctx.translate(hx, hy); ctx.scale(k, k); px /= k;
    binding = binding || HAT.binding;
    var TH = Math.max(0.6 * px, 0.5), hair = HAT.hair;
    // neck and collar line
    ctx.fillStyle = C.paper; ctx.fillRect(-1.3, 1.6, 2.6, 1.5);
    L(ctx, -1.6, 3.0, 1.6, 3.0, C.ink, TH);
    // back of the head: a full head-sized oval in a mid-value hair colour, hair combed back to the queue
    E(ctx, 0, 0.1, 2.75, 2.55); FS(ctx, hair, C.ink, TH);
    // hairline shade at the nape (back of the head, not a face), queue tied below it on the neck
    ctx.save(); E(ctx, 0, 0.1, 2.75, 2.55); ctx.clip();
    E(ctx, 0, 2.9, 2.6, 1.0); ctx.fillStyle = 'rgba(43,33,24,0.28)'; ctx.fill(); ctx.restore();
    L(ctx, 0, 2.5, 0, lod === 0 ? 4.8 : 4.2, C.ink, lod === 0 ? 1.1 : 1.3);
    if (lod === 0) { P(ctx, [0, 3.0, -1.1, 2.5, -1.1, 3.6]); ctx.fillStyle = C.ink; ctx.fill(); P(ctx, [0, 3.0, 1.1, 2.5, 1.1, 3.6]); ctx.fill(); }
    // the hat sits ON the head: crown over the top of the head, brim corners well past it on both sides
    if (HAT.style === 'chevron') {
      ctx.translate(0, -2.0);
      ctx.beginPath();
      ctx.moveTo(-6.4, -2.7); ctx.lineTo(-2.9, -2.2); ctx.quadraticCurveTo(-2.6, -3.5, 0, -3.55);
      ctx.quadraticCurveTo(2.6, -3.5, 2.9, -2.2); ctx.lineTo(6.4, -2.7); ctx.lineTo(6.1, -2.1);
      ctx.quadraticCurveTo(3.9, 0.3, 0, 1.6); ctx.quadraticCurveTo(-3.9, 0.3, -6.1, -2.1); ctx.closePath();
      ctx.fillStyle = C.ink; ctx.fill();
      if (lod === 0 && binding === 'pale') {
        ctx.beginPath(); ctx.moveTo(-5.5, -2.0); ctx.quadraticCurveTo(-3.4, 0.0, 0, 1.05); ctx.quadraticCurveTo(3.4, 0.0, 5.5, -2.0);
        ctx.strokeStyle = C.paper; ctx.lineWidth = Math.max(0.6 * px, 0.55); ctx.stroke();
      }
    } else {
      var v = hatView(0), dd = hatD(lod);
      if (v === 'front') frontAt(ctx, HAT.tipBack, dd); else ctx.translate(0, v === 'back3q' ? -1.4 : -2.3);
      tricorn(ctx, v, hatW(lod), dd, binding === 'none' ? 0 : tapeW(lod, px), false, null, null, lod === 0);
    }
    ctx.restore();
  }
  // foe grenadier: a rounded black bearskin with a plain pale front plate. hx, hy = head centre.
  function foeCap(ctx, lod, hx, hy, k, px) {
    if (HAT.foe === 'tricorn') {
      ctx.save(); ctx.translate(hx, hy); ctx.scale(k, k); frontAt(ctx, HAT.tipFront, hatD(lod));
      tricorn(ctx, 'front', hatW(lod) + 0.2, hatD(lod), tapeW(lod, (px || 1) / k), lod === 0, null, null, lod === 0);
      ctx.restore(); return;
    }
    ctx.save(); ctx.translate(hx, hy); ctx.scale(k, k);
    ctx.beginPath(); ctx.moveTo(-4.3, -2.6);
    ctx.bezierCurveTo(-5.6, -6.6, -4.9, -13.6, 0, -14.2); ctx.bezierCurveTo(4.9, -13.6, 5.6, -6.6, 4.3, -2.6); ctx.closePath();
    ctx.fillStyle = C.ink; ctx.fill();
    if (lod < 2) {
      ctx.beginPath(); ctx.moveTo(-2.4, -2.9); ctx.lineTo(-2.4, -5.6); ctx.quadraticCurveTo(0, -8.6, 2.4, -5.6); ctx.lineTo(2.4, -2.9); ctx.closePath();
      ctx.fillStyle = C.paperDk; ctx.fill();
    }
    ctx.restore();
  }

  function figInf(ctx, lod, side, pose, fr, px, noShadow) {
    var coat = side ? C.red : C.blue, m = side ? -1 : 1;
    if (pose === 'fallen') {
      ctx.save(); ctx.globalAlpha *= 0.85;
      hShadow(ctx, 0, 12.5, 15, 3.2, px);
      ctx.translate(0, 9); ctx.rotate(-1.48 * m); ctx.scale(0.8, 0.8);
      figInf(ctx, lod, side, 'stand', 0, px / 0.8, true);
      ctx.restore();
      return;
    }
    ctx.lineJoin = 'round'; ctx.lineCap = 'butt';
    if (lod === 2) { smallInf(ctx, side, pose, fr, px); return; }
    var OL = (lod === 0 ? 1.25 : 1.0) * px, TH = (lod === 0 ? 0.75 : 0.7) * px, CUT = Math.max(0.7 * px, 0.8);
    var b = (fr ? -0.8 : 0) - 1.2, lift = fr ? 1.8 : 0;
    if (!noShadow) hShadow(ctx, 0, 15.6, 7.8, 1.9, px);
    // legs: pale breeches, dark gaiters, shoes (about 15% longer than v2)
    ctx.fillStyle = C.paper;
    ctx.fillRect(-4.1, 8 + b, 3.0, 4.0); ctx.fillRect(1.1, 8 + b, 3.0, 4.0);
    ctx.strokeStyle = C.ink; ctx.lineWidth = TH;
    ctx.strokeRect(-4.1, 8 + b, 3.0, 4.0); ctx.strokeRect(1.1, 8 + b, 3.0, 4.0);
    ctx.fillStyle = C.ink;
    ctx.fillRect(-4.0, 11.6 + b, 2.8, 4.2 - b - 1.2 - lift + 1.2); ctx.fillRect(1.2, 11.6 + b, 2.8, 4.2 - b);
    ctx.fillRect(-4.6, 14.9 - lift, 3.6, 1.0); ctx.fillRect(1.0, 14.9, 3.6, 1.0);
    // coat, square shoulders
    P(ctx, [-5.8, -5.6 + b, 5.8, -5.6 + b, 7.2, 9.6 + b, -7.2, 9.6 + b]);
    FS(ctx, coat, C.ink, OL);
    if (side === 0) {
      // back view: split tails with pale turnbacks, one pale shoulder belt (cut line)
      L(ctx, 0, 2.5 + b, 0, 9.6 + b, C.ink, TH);
      if (lod === 0) {
        P(ctx, [-0.7, 4.4 + b, -0.7, 9.1 + b, -3.9, 9.1 + b]); ctx.fillStyle = C.paper; ctx.fill();
        P(ctx, [0.7, 4.4 + b, 0.7, 9.1 + b, 3.9, 9.1 + b]); ctx.fill();
        L(ctx, 4.4, -5.2 + b, -5.4, 4.6 + b, C.paper, Math.max(1.4, 0.9 * px));
        L(ctx, -4.2, -1 + b, -3.6, 6 + b, C.paper, CUT * 0.8);
      }
    } else {
      ctx.beginPath();
      ctx.moveTo(-4.9, -5 + b); ctx.lineTo(4.9, 7.6 + b);
      ctx.moveTo(4.9, -5 + b); ctx.lineTo(-4.9, 7.6 + b);
      ctx.strokeStyle = C.paper; ctx.lineWidth = Math.max(lod === 0 ? 1.9 : 1.6, 1.1 * px); ctx.stroke();
      if (lod === 0) {
        O(ctx, 0, 1.3 + b, 1.1); ctx.fillStyle = C.ink; ctx.fill();
        P(ctx, [-1.4, 9.4 + b, -6.6, 9.4 + b, -6.0, 6.6 + b]); ctx.fillStyle = C.paper; ctx.fill();
        P(ctx, [1.4, 9.4 + b, 6.6, 9.4 + b, 6.0, 6.6 + b]); ctx.fill();
      }
    }
    if (lod === 0) {
      ctx.beginPath();
      for (var i = 0; i < 3; i++) { var yy = -2.6 + i * 3.8 + b; ctx.moveTo(3.8 + i * 0.4, yy + 0.4); ctx.lineTo(6.0 + i * 0.5, yy + 2.6); }
      ctx.strokeStyle = 'rgba(43,33,24,0.6)'; ctx.lineWidth = 0.7 * px; ctx.stroke();
    }
    // arms and musket by pose: stand, aim, fire (= aim + flash), reload, crew (no musket)
    var aimP = pose === 'aim' || pose === 'fire', fire = pose === 'fire', reload = pose === 'reload';
    var mw = Math.max(1.5, 1.1 * px), sw = Math.max(2.6, 1.6 * px), hands;
    function arm(pts) { P(ctx, pts); FS(ctx, coat, C.ink, OL); }
    if (aimP && side === 0) {
      // ours, from behind: butt in the right shoulder, barrel rising up-screen above the shoulder
      var kick = fire ? 0.7 : 0;
      arm([-m * 4.6, -5.0 + b, -m * 6.6, -5.6 + b, -m * 1.8, -10.0 + b, m * 2.6, -10.6 + b, m * 2.4, -8.8 + b, -m * 1.4, -7.4 + b]);
      L(ctx, m * 4.3, -4.4 + b + kick, m * 3.0, -19.6 + b + kick, C.ink, mw);
      L(ctx, m * 4.3, -4.4 + b + kick, m * 4.0, -8.6 + b + kick, C.ink, sw);
      L(ctx, m * 3.0, -19.6 + b + kick, m * 2.8, -23.4 + b + kick, C.ink, Math.max(0.8, 0.8 * px));
      arm([m * 4.4, -5.6 + b, m * 6.9, -5.8 + b, m * 8.4, -3.4 + b, m * 6.6, -2.4 + b, m * 4.8, -4.0 + b]);
      hands = [[m * 2.6, -9.6 + b], [m * 5.0, -4.2 + b]];
      if (fire) { blastShape(ctx, m * 2.8, -26.4 + b, 3.8, -Math.PI / 2); FS(ctx, C.ochre, C.ink, TH); }
    } else if (aimP) {
      // theirs, facing us: barrel levelled at the viewer, foreshortened, muzzle ring in front of the chest
      arm([m * 4.4, -5.4 + b, m * 6.9, -4.6 + b, m * 7.6, -1.8 + b, m * 5.2, -3.0 + b]);
      L(ctx, m * 4.8, -6.6 + b, m * 1.2, 0.8 + b, C.ink, mw * 1.3);
      L(ctx, m * 4.8, -6.6 + b, m * 3.8, -4.4 + b, C.ink, sw);
      arm([-m * 4.4, -5.4 + b, -m * 6.6, -4.4 + b, -m * 0.6, -0.2 + b, m * 0.8, -1.8 + b]);
      O(ctx, m * 1.1, 1.0 + b, 1.35); ctx.fillStyle = C.ink; ctx.fill();
      O(ctx, m * 1.1, 1.0 + b, 0.55); ctx.fillStyle = C.paper; ctx.fill();
      hands = [[m * 0.2, -1.2 + b], [m * 5.4, -3.2 + b]];
      if (fire) { blastShape(ctx, m * 1.1, 4.4 + b, 5.2, Math.PI / 2); FS(ctx, C.ochre, C.ink, TH); O(ctx, m * 1.1, 2.0 + b, 1.5); ctx.fillStyle = C.paper; ctx.fill(); }
    } else if (reload) {
      // musket upright, butt on the ground, one arm raised to the muzzle with the ramrod
      var rx2 = m * 7.6;
      arm([-m * 4.4, -5 + b, -m * 6.6, -4.2 + b, m * 5.0, 0.4 + b, m * 4.8, 2.0 + b, -m * 5.6, -2.0 + b]);
      L(ctx, rx2, 15.2, rx2, -10.4 + b, C.ink, mw);
      L(ctx, rx2, 11.0, rx2, 15.2, C.ink, sw);
      L(ctx, rx2 - m * 0.3, -10.4 + b, rx2 - m * 0.3, -19.4 + b, C.ink, Math.max(0.8, 0.7 * px));
      arm([m * 4.4, -5.6 + b, m * 6.8, -6.0 + b, m * 8.6, -17.6 + b, m * 6.8, -17.8 + b]);
      hands = [[m * 7.6, -18.4 + b], [m * 6.6, 1.0 + b]];
    } else {
      arm([m * 4.4, -5 + b, m * 6.9, -4.2 + b, m * 8.0, 2.6 + b, m * 5.9, 3.0 + b]);
      arm([-m * 4.4, -5 + b, -m * 6.9, -4.2 + b, -m * 7.9, 4.6 + b, -m * 5.8, 4.9 + b]);
      if (lod === 0) { L(ctx, m * 6.2, -3.6 + b, m * 7.0, 1.6 + b, C.paper, CUT * 0.7); }
      if (pose !== 'crew') {
        var mx = m * 7.1;
        L(ctx, mx, 7.8 + b, mx, -17 + b, C.ink, mw);
        L(ctx, mx, 3.2 + b, mx, 7.8 + b, C.ink, sw);
        L(ctx, mx, -17 + b, mx, -21.5 + b, C.ink, Math.max(0.8, 0.8 * px));
      }
      hands = [[m * 7.0, 2.9 + b], [-m * 6.9, 5.3 + b]];
    }
    ctx.fillStyle = C.paper; ctx.strokeStyle = C.ink; ctx.lineWidth = TH;
    if (lod === 0) for (var hi = 0; hi < hands.length; hi++) { O(ctx, hands[hi][0], hands[hi][1], 1.1); ctx.fill(); ctx.stroke(); }
    // head and headgear
    if (side === 0) {
      friendHead(ctx, lod, 0, -8.5 + b, 1, px);
    } else {
      O(ctx, 0, -8.3 + b, 3.4);
      FS(ctx, C.paper, C.ink, OL * 0.9);
      if (lod === 0) { ctx.fillStyle = C.ink; O(ctx, -1.25, -8.3 + b, 0.5); ctx.fill(); O(ctx, 1.25, -8.3 + b, 0.5); ctx.fill(); }
      foeCap(ctx, lod, 0, -8.3 + b, 1, px);
    }
  }

  // small LOD cocked hat: a short dark bar slightly wider than the body, a tiny centre point down
  // y of the small hat origin so a front-view hat's corner lands at HAT.tipSmall*
  var SMALL_HAT_K = 1.2;
  function smallHatY(side) {
    if (HAT.style === 'chevron' && !side) return -14.6;
    var v = hatView(side);
    if (v !== 'front') return v === 'back3q' ? -12.6 : -13.4;
    return (side ? HAT.tipSmallFront : HAT.tipSmallBack) - frontGeo(hatD(2), 1.3)[1] * SMALL_HAT_K;
  }
  function smallHat(ctx, x, y, k, px, side) {
    ctx.save(); ctx.translate(x, y); ctx.scale(k, k);
    if (HAT.style === 'chevron' && !side) {
      P(ctx, [-7.6, -2.6, 7.6, -2.6, 6.8, 0.6, 1.8, 0.6, 0, 2.4, -1.8, 0.6, -6.8, 0.6]);
      ctx.fillStyle = C.ink; ctx.fill();
    } else {
      // 9 px: exaggerated, about 1.4x the shoulders, scaled up so the three corners survive
      var v = hatView(side || 0), dd = hatD(2);
      ctx.scale(SMALL_HAT_K, SMALL_HAT_K);
      tricorn(ctx, v, hatW(2), dd, px ? tapeW(2, px / (k * SMALL_HAT_K)) : 0, false, null, null, false, 1.3);
    }
    ctx.restore();
  }
  function smallCap(ctx, x, y, k) {
    ctx.save(); ctx.translate(x, y); ctx.scale(k, k);
    ctx.beginPath(); ctx.moveTo(-4.9, 0); ctx.lineTo(-4.9, -7.4); ctx.quadraticCurveTo(-4.9, -12.4, 0, -12.4); ctx.quadraticCurveTo(4.9, -12.4, 4.9, -7.4); ctx.lineTo(4.9, 0); ctx.closePath();
    ctx.fillStyle = C.ink; ctx.fill();
    ctx.restore();
  }
  function smallInf(ctx, side, pose, fr, px) {
    var coat = side ? C.red : C.blue, m = side ? -1 : 1;
    ctx.fillStyle = C.ink;
    ctx.fillRect(-5.4, 4.4, 4.2, 11.6 - (fr ? 2.4 : 0));
    ctx.fillRect(1.2, 4.4, 4.2, 11.6);
    var mwS = Math.max(3.2, 0.95 * px), aimS = pose === 'aim' || pose === 'fire';
    if (pose === 'reload') { L(ctx, m * 8.8, -9, m * 8.8, 15.6, C.ink, mwS); L(ctx, m * 8.4, -9, m * 8.4, -21, C.ink, Math.max(1.6, 0.6 * px)); }
    else if (!aimS) L(ctx, m * 8.8, -19, m * 8.8, 7, C.ink, mwS);
    if (side === 0) {
      ctx.fillStyle = coat; ctx.fillRect(-6.2, -9.4, 12.4, 14.4);
      ctx.fillStyle = HAT.hair; ctx.fillRect(-3.6, -13.8, 7.2, 4.6);
      smallHat(ctx, 0, smallHatY(0), 1, px, 0);
    } else {
      ctx.fillStyle = coat; ctx.fillRect(-6.2, -6.4, 12.4, 11.4);
      ctx.beginPath(); ctx.moveTo(-5.4, -6); ctx.lineTo(5.4, 4.6); ctx.moveTo(5.4, -6); ctx.lineTo(-5.4, 4.6);
      ctx.strokeStyle = C.paper; ctx.lineWidth = Math.max(2.4, 0.7 * px); ctx.stroke();
      if (HAT.foe === 'tricorn') {
        ctx.fillStyle = C.paper; ctx.fillRect(-3.0, -11.4, 6.0, 5.2);
        smallHat(ctx, 0, smallHatY(1), 1, px, 1);
      } else smallCap(ctx, 0, -9.9, 1);
    }
    if (pose === 'reload') L(ctx, m * 5.6, -8.6, m * 7.6, -19, coat, Math.max(3.4, 1 * px));
    if (aimS) {
      if (side === 0) { L(ctx, m * 5.8, -8.4, m * 3.6, -22, C.ink, mwS); L(ctx, -m * 5.0, -8.6, m * 2.6, -11.6, coat, Math.max(3.2, 0.9 * px)); }
      else { L(ctx, m * 6.4, -7.0, m * 1.0, 3.6, C.ink, mwS * 1.2); }
    }
    if (pose === 'fire') {
      if (side === 0) blastShape(ctx, m * 3.4, -25.5, 5.0, -Math.PI / 2);
      else { blastShape(ctx, m * 2.6, 4.6, 6.4, Math.PI * 0.62); }
      FS(ctx, C.ochre, C.ink, 0.6 * px);
    }
  }

  // leg strokes [hip/shoulder, knee or hock, hoof]: bent knees in front, hocks angled back behind
  var CAV_LEGS = [
    [[6.4, 5.4, 9.8, 10.4, 12.6, 15.4], [8.6, 5.6, 9.4, 10.6, 8.6, 15.6], [-7.2, 5.2, -10.2, 10.2, -9.2, 15.6], [-4.8, 5.6, -7.0, 10.6, -4.6, 15.2]],
    [[6.4, 5.4, 8.0, 10.6, 6.6, 15.6], [8.6, 5.6, 11.8, 9.2, 13.6, 12.6], [-7.2, 5.2, -9.0, 10.6, -7.0, 15.6], [-4.8, 5.6, -8.6, 9.4, -11.4, 13.2]]
  ];
  function horseNeckHead(ctx, b) {
    ctx.beginPath();
    ctx.moveTo(3.4, -1.6 + b);
    ctx.quadraticCurveTo(6.2, -10.2 + b, 10.4, -11.4 + b);
    ctx.lineTo(10.9, -14.0 + b); ctx.lineTo(12.6, -11.6 + b);
    ctx.quadraticCurveTo(16.8, -8.6 + b, 19.8, -4.8 + b);
    ctx.quadraticCurveTo(20.6, -2.6 + b, 18.4, -1.6 + b);
    ctx.lineTo(13.6, -3.6 + b);
    ctx.quadraticCurveTo(11.6, -1.2 + b, 11.6, 3.8 + b);
    ctx.closePath();
  }
  // foe dragoon helmet: a low dark skullcap with a crest arching forward
  function foeHelmet(ctx, hx, hy, px) {
    ctx.save(); ctx.translate(hx, hy);
    ctx.beginPath(); ctx.moveTo(-3.3, -0.6); ctx.quadraticCurveTo(-3.4, -4.2, 0, -4.3); ctx.quadraticCurveTo(3.4, -4.2, 3.4, -0.6); ctx.closePath();
    ctx.fillStyle = C.ink; ctx.fill();
    L(ctx, 2.4, -0.8, 5.0, -0.2, C.ink, 1.2);
    ctx.beginPath(); ctx.moveTo(-3.6, -2.0); ctx.quadraticCurveTo(-2.4, -8.0, 4.2, -5.6);
    ctx.quadraticCurveTo(0.8, -6.0, -1.0, -3.6); ctx.closePath(); ctx.fill();
    ctx.restore();
  }

  function figCav(ctx, lod, side, pose, fr, px) {
    var coat = side ? C.red : C.blue, horse = side ? C.ochreDk : C.ochre, cloth = side ? C.redDk : C.paperDk;
    ctx.save();
    if (side) ctx.scale(-1, 1);
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    if (pose === 'fallen') { fallenCav(ctx, lod, side, px, horse, cloth); ctx.restore(); return; }
    if (lod === 2) { smallCav(ctx, side, pose, fr, px, horse, coat); ctx.restore(); return; }
    var gal = pose === 'gallop1' || pose === 'gallop2' || pose === 'charge', g1 = pose === 'gallop1' || (pose === 'charge' && fr);
    var lf = gal ? (g1 ? 1 : 0) : fr;
    var OL = (lod === 0 ? 1.25 : 1.0) * px, TH = 0.75 * px, b = gal ? (g1 ? -1.0 : 0.3) : (fr ? -0.7 : 0), i;
    hShadow(ctx, 0, 15.7, 13.5, 2.1, px);
    // legs: thicker above the knee and hock
    var legs = CAV_LEGS[lf];
    for (i = 0; i < 4; i++) {
      var g = legs[i];
      L(ctx, g[0], g[1] + b, g[2], g[3] + b * 0.5, C.ink, Math.max(lod === 0 ? 3.0 : 3.0, 1.4 * px));
      L(ctx, g[2], g[3] + b * 0.5, g[4], g[5], C.ink, Math.max(lod === 0 ? 1.9 : 2.3, 1.1 * px));
    }
    // tail
    ctx.beginPath(); ctx.moveTo(-10, 0.5 + b); ctx.quadraticCurveTo(-15.5, 3 + b, -14.6, 11 + b);
    ctx.strokeStyle = C.ink; ctx.lineWidth = Math.max(2.4, 1.3 * px); ctx.stroke();
    // body, curved deep neck, larger head
    E(ctx, 0, 2.8 + b, 10.8, 5.2); FS(ctx, horse, C.ink, OL);
    horseNeckHead(ctx, b); FS(ctx, horse, C.ink, OL);
    ctx.beginPath(); ctx.moveTo(4.4, -2.4 + b); ctx.quadraticCurveTo(6.6, -9.6 + b, 10.2, -10.8 + b);
    ctx.strokeStyle = C.ink; ctx.lineWidth = Math.max(1.8, 1 * px); ctx.stroke();
    if (lod === 0) {
      O(ctx, 14.4, -7.6 + b, 0.75); ctx.fillStyle = C.ink; ctx.fill();
      // bridle and reins as pale cut lines, belly shade hatched
      L(ctx, 13.4, -9.6 + b, 17.4, -3.0 + b, C.paper, 0.7 * px);
      ctx.beginPath();
      ctx.moveTo(-6.5, 5.8 + b); ctx.lineTo(-3.4, 7.3 + b);
      ctx.moveTo(-2.2, 6.6 + b); ctx.lineTo(1, 7.7 + b);
      ctx.moveTo(2.4, 6.4 + b); ctx.lineTo(5.4, 7.0 + b);
      ctx.moveTo(-8.6, 4.6 + b); ctx.lineTo(-6.6, 6.6 + b);
      ctx.strokeStyle = 'rgba(43,33,24,0.65)'; ctx.lineWidth = 0.7 * px; ctx.stroke();
    }
    // small saddle cloth with a pointed rear corner, rolled cloak behind the saddle
    P(ctx, [-4.2, -1.2 + b, 2.4, -1.2 + b, 2.8, 3.4 + b, -2.6, 3.4 + b, -5.4, 5.0 + b]); FS(ctx, cloth, C.ink, TH);
    E(ctx, -4.6, -1.8 + b, 2.0, 1.1); FS(ctx, side ? C.red : C.blue, C.ink, TH);
    // rider: upright (leaning forward at the gallop), a long nearly straight leg down the horse's side
    var rx = -1.0;
    ctx.save();
    if (gal) { ctx.translate(rx, -1.6 + b); ctx.transform(1, 0, -0.24, 1, 0, 0); ctx.translate(-rx, 1.6 - b); }
    P(ctx, [rx - 3.1, -10.6 + b, rx + 2.7, -10.6 + b, rx + 3.4, -1.6 + b, rx - 3.9, -1.6 + b]); FS(ctx, coat, C.ink, OL);
    PL(ctx, [rx + 0.4, -2 + b, rx + 2.4, 3.4 + b], C.ink, 3.6);
    PL(ctx, [rx + 0.4, -2 + b, rx + 2.4, 3.4 + b], C.paper, 2.0);
    PL(ctx, [rx + 2.4, 3.0 + b, rx + 3.0, 9.0 + b], C.ink, 2.9);
    if (side) L(ctx, rx - 2.6, -9.8 + b, rx + 2.8, -2.4 + b, C.paper, Math.max(1.5, 1 * px));
    else if (lod === 0) L(ctx, rx + 2.2, -10.0 + b, rx - 2.8, -2.6 + b, C.paper, Math.max(1.2, 0.8 * px));
    var chg = pose === 'charge', hand = chg ? [10.2, -8.6] : pose === 'fire' ? [7.4, -7.6] : [5.4, -13.4];
    L(ctx, rx + 2.2, -8.8 + b, hand[0], hand[1] + b, C.ink, 3.2);
    L(ctx, rx + 2.2, -8.8 + b, hand[0], hand[1] + b, coat, 1.6);
    // slightly curved sabre, longer than the forearm
    var tip = chg ? [24.6, -9.4] : pose === 'fire' ? [20.0, -4.6] : [9.0, -25.6], mid = chg ? [17.4, -9.6] : pose === 'fire' ? [13.6, -7.8] : [8.6, -19.2];
    ctx.beginPath(); ctx.moveTo(hand[0], hand[1] + b); ctx.quadraticCurveTo(mid[0] + 1.4, mid[1] + b, tip[0], tip[1] + b);
    ctx.strokeStyle = C.ink; ctx.lineWidth = Math.max(1.0, 0.9 * px); ctx.stroke();
    // head and headgear
    if (side === 0) friendHead(ctx, lod, rx - 0.1, -12.9 + b, 0.9, px);
    else {
      O(ctx, rx - 0.1, -13.2 + b, 3); FS(ctx, C.paper, C.ink, OL * 0.9);
      foeHelmet(ctx, rx - 0.1, -13.6 + b, px);
    }
    ctx.restore();
    ctx.restore();
  }

  function smallCav(ctx, side, pose, fr, px, horse, coat) {
    var lw = Math.max(3.4, 1 * px), galS = pose === 'gallop1' || pose === 'gallop2' || pose === 'charge';
    if (galS) fr = pose === 'gallop1' ? 1 : 0;
    var lean = galS ? 1.6 : 0;
    if (galS && pose === 'gallop1') { L(ctx, 8.4, 6, 4.6, 15.2, C.ink, lw); L(ctx, -8.4, 6, -3.8, 15.2, C.ink, lw); }
    else if (galS) { L(ctx, 8.4, 6, 15.8, 12.4, C.ink, lw); L(ctx, -8.4, 6, -15.8, 12.6, C.ink, lw); }
    else if (!fr) { L(ctx, 8.4, 6, 10.4, 15.6, C.ink, lw); L(ctx, -8.4, 6, -11, 15.6, C.ink, lw); }
    else { L(ctx, 8.4, 6, 12.8, 13.4, C.ink, lw); L(ctx, -8.4, 6, -6, 15.6, C.ink, lw); }
    L(ctx, -11.5, 0, -15.5, 9, C.ink, Math.max(3, 0.9 * px));
    // friendly horses: light ochre, no dark outline (separates from the dark foe horse in grayscale)
    var edge = side ? Math.max(2.6, 0.75 * px) : 0;
    ctx.beginPath(); ctx.moveTo(-8, -2); ctx.lineTo(7, -2); ctx.arcTo(11, -2, 11, 3, 4.5); ctx.arcTo(11, 8.5, 6, 8.5, 4.5);
    ctx.lineTo(-8, 8.5); ctx.arcTo(-12.5, 8.5, -12.5, 3, 4.5); ctx.arcTo(-12.5, -2, -8, -2, 4.5); ctx.closePath();
    FS(ctx, horse, C.ink, edge);
    P(ctx, [5, 0, 10.5, -10.5, 18.2, -5.2, 16.0, -1.8, 11.4, -3.4, 11.2, 2.4]);
    FS(ctx, horse, C.ink, edge);
    if (!side) { ctx.fillStyle = C.ochreDk; ctx.fillRect(-8, 6.2, 15, 2.3); }
    if (side === 0) {
      ctx.fillStyle = coat; ctx.fillRect(-4.8 + lean * 0.5, -10, 9, 9.5);
      ctx.fillStyle = HAT.hair; ctx.fillRect(-3.2 + lean, -14.2, 6.4, 4.4);
      smallHat(ctx, -0.3 + lean, smallHatY(0) + 0.2, 0.85, px, 0);
    } else {
      ctx.fillStyle = coat; ctx.fillRect(-4.8 + lean * 0.5, -8.2, 9, 8);
      ctx.save(); ctx.translate(lean, 0);
      ctx.beginPath(); ctx.moveTo(-4.6, -10.4); ctx.quadraticCurveTo(-4.6, -15.6, 0, -15.6); ctx.quadraticCurveTo(4.6, -15.6, 4.6, -10.4); ctx.closePath(); ctx.fillStyle = C.ink; ctx.fill();
      ctx.beginPath(); ctx.moveTo(-4.6, -12.4); ctx.quadraticCurveTo(-3, -20, 5.6, -16.6); ctx.lineTo(1, -14.6); ctx.closePath(); ctx.fill();
      ctx.restore();
    }
    if (pose === 'fire') L(ctx, 4, -6, 16, -9, C.ink, Math.max(1.6, 0.8 * px));
    if (pose === 'charge') L(ctx, 4 + lean, -7, 21, -8, C.ink, Math.max(1.8, 0.8 * px));
    else if (galS) L(ctx, 3.6 + lean, -9, 7.6 + lean, -21, C.ink, Math.max(1.6, 0.8 * px));
  }

  function fallenCav(ctx, lod, side, px, horse, cloth) {
    ctx.globalAlpha *= 0.78;
    var OL = (lod === 2 ? 2.6 : lod === 0 ? 1.25 * px : 1.0 * px);
    hShadow(ctx, 0, 14.8, 16, 2.4, px);
    var lw = lod === 2 ? 3.4 : Math.max(2, 1.2 * px);
    L(ctx, -6, 12, -13, 14.6, C.ink, lw); L(ctx, -3, 13, -9, 15.6, C.ink, lw);
    L(ctx, 5, 12.5, 11, 15.2, C.ink, lw); L(ctx, 6.5, 11.8, 13.8, 13.2, C.ink, lw);
    L(ctx, -10.5, 9, -16, 12.5, C.ink, lw);
    E(ctx, 0, 9.8, 11, 4.4); FS(ctx, horse, C.ink, OL);
    P(ctx, [7, 8, 12, 5.4, 18.2, 9.4, 16.6, 12.2, 9, 12.6]); FS(ctx, horse, C.ink, OL);
    if (lod < 2) { P(ctx, [-5, 5.8, 3, 5.8, 3.2, 10, -5.2, 10]); FS(ctx, cloth, C.ink, 0.75 * px); }
    // the rider's hat (ours) or helmet (theirs) on the ground
    if (side === 0) { smallHat(ctx, -11, 13.6, 0.8); }
    else { ctx.beginPath(); ctx.moveTo(-14.6, 15.6); ctx.quadraticCurveTo(-14.6, 11.4, -11.4, 11.4); ctx.quadraticCurveTo(-8.2, 11.4, -8.2, 15.6); ctx.closePath(); ctx.fillStyle = C.ink; ctx.fill(); }
  }

  function coat2(side) { return side ? C.red : C.blue; }
  function barrelPoly(ctx, B, M, rB, rM) {
    var dx = M[0] - B[0], dy = M[1] - B[1], l = Math.sqrt(dx * dx + dy * dy); dx /= l; dy /= l;
    var nx = -dy, ny = dx;
    P(ctx, [B[0] + nx * rB, B[1] + ny * rB, M[0] + nx * rM, M[1] + ny * rM, M[0] - nx * rM, M[1] - ny * rM, B[0] - nx * rB, B[1] - ny * rB]);
    return [dx, dy, nx, ny];
  }

  function figGun(ctx, lod, side, pose, fr, px, crew, recoil) {
    recoil = Math.max(0, Math.min(1, recoil || 0));
    var carriage = side ? C.redDk : C.charcoal;
    ctx.save();
    if (side) ctx.scale(-1, 1);
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    var OL = (lod === 0 ? 1.25 : 1.0) * px, TH = 0.75 * px, i;
    if (crew && lod < 2 && pose !== 'fallen') {
      if (pose === 'ram') {
        // crewman at the muzzle driving the rammer home
        ctx.save(); ctx.translate(25.2, 1.2); ctx.scale(0.8, 0.8); figInf(ctx, 1, side, 'crew', fr, px / 0.8); ctx.restore();
        L(ctx, 29.6, -6.4, 15.2, -3.6, C.ochreDk, Math.max(1.3, 0.9 * px));
        L(ctx, 29.6, -6.4, 31.6, -6.8, C.ink, Math.max(1.8, 1 * px));
        O(ctx, 21.4, -4.4, 1.0); FS(ctx, C.paper, C.ink, TH);
      } else if (pose === 'fire') {
        // crewman at the breech, arm out, touching off with the linstock
        ctx.save(); ctx.translate(-19.6, 1.2); ctx.scale(0.8, 0.8); figInf(ctx, 1, side, 'crew', fr, px / 0.8); ctx.restore();
        L(ctx, -15.2, -5.6, -9.2, -1.6, coat2(side), Math.max(2.4, 1.2 * px));
        L(ctx, -9.4, -1.8, -6.8, 0.0, C.ochreDk, Math.max(1.1, 0.8 * px));
        O(ctx, -6.6, 0.1, 1.2); FS(ctx, C.ochre, C.ink, TH);
      } else {
        ctx.save(); ctx.translate(-21.5, 1.2); ctx.scale(0.8, 0.8);
        figInf(ctx, 1, side, 'crew', fr, px / 0.8);
        ctx.restore();
        L(ctx, -16.6, -15.5, -13.8, 14.5, C.ochreDk, Math.max(1.3, 0.9 * px));
        P(ctx, [-17.8, -15.5, -15.4, -16.2, -15.8, -18.8, -18.2, -18.1]); FS(ctx, C.ink, null, 0);
      }
    }
    // recoil: the whole carriage slides back along its trail (up to a third of a wheel diameter), barrel tips slightly
    var RS = 5.6 * recoil;
    if (RS) ctx.translate(-RS, 0);
    if (pose === 'fallen') {
      ctx.globalAlpha *= 0.8;
      hShadow(ctx, 0, 15.2, 16, 2.2, px);
      P(ctx, [-17, 13.6, 1, 10.8, 1.6, 13.4, -16.4, 16]); FS(ctx, carriage, C.ink, lod === 2 ? 2.4 : OL);
      barrelPoly(ctx, [-9, 11.2], [12, 12.2], 3.1, 2.2); FS(ctx, C.charcoal, C.ink, lod === 2 ? 2.4 : OL);
      E(ctx, 9, 14.4, 7.4, 2.4); FS(ctx, C.paper, C.ink, lod === 2 ? 2.8 : OL * 1.2);
      if (lod < 2) { L(ctx, 3, 14.2, 15, 14.6, C.ink, TH); L(ctx, 9, 12.3, 9, 16.5, C.ink, TH); }
      ctx.restore(); return;
    }
    if (lod === 2) {
      L(ctx, -1, 8, -17, 15, carriage, 6);
      ctx.lineCap = 'butt';
      var Bs = side ? [-10, 1.5] : [-10, 2.6], Ms = side ? [18, -0.4 - 1.2 * recoil] : [17.4, -3.2 - 1.2 * recoil];
      L(ctx, Bs[0], Bs[1], Ms[0], Ms[1], C.charcoal, 9.5);
      O(ctx, -1, 8.6, 7.6); FS(ctx, C.paper, C.ink, Math.max(4, 1.1 * px));
      O(ctx, -1, 8.6, 2.8); ctx.fillStyle = C.ink; ctx.fill();
      if (pose === 'ram') { L(ctx, 17.2, -2.2, 31.0, -5.4, C.ochreDk, 2.6); L(ctx, 29.4, -5.0, 32.4, -5.8, C.ink, 3.6); }
      if (pose === 'fire') {
        var ang = Math.atan2(Ms[1] - Bs[1], Ms[0] - Bs[0]);
        blastShape(ctx, Ms[0] + Math.cos(ang) * 6, Ms[1] + Math.sin(ang) * 6, 6.5, ang);
        FS(ctx, C.ochre, C.ink, 0.7 * px);
      }
      ctx.restore(); return;
    }
    hShadow(ctx, -1, 15.6, 15.5, 2.1, px);
    // carriage cheeks: a wedge from the trunnions down to the trail on the ground
    P(ctx, [4.2, -1.6, 4.4, 5.2, -17.4, 15.6, -20.6, 13.2]); FS(ctx, carriage, C.ink, OL);
    if (lod === 0) L(ctx, 2.6, 0.6, -18.2, 13.4, side ? C.red : C.muted, 0.8 * px);
    // barrel
    var rec = pose === 'fire' ? 1.8 : 0;
    var B = side ? [-8.5, 2] : [-8.5, 1.6], M = side ? [17, 0.6] : [16.6, -3.6];
    if (recoil) { var ta = -0.06 * recoil, tc = Math.cos(ta), ts = Math.sin(ta), TX = 1.4, TY = -0.3;
      B = [TX + (B[0] - TX) * tc - (B[1] - TY) * ts, TY + (B[0] - TX) * ts + (B[1] - TY) * tc];
      M = [TX + (M[0] - TX) * tc - (M[1] - TY) * ts, TY + (M[0] - TX) * ts + (M[1] - TY) * tc]; }
    var d0 = M[0] - B[0], d1 = M[1] - B[1], dl = Math.sqrt(d0 * d0 + d1 * d1); d0 /= dl; d1 /= dl;
    B = [B[0] - d0 * rec, B[1] - d1 * rec]; M = [M[0] - d0 * rec, M[1] - d1 * rec];
    var v = barrelPoly(ctx, B, M, 3.3, 2.3); FS(ctx, C.charcoal, C.ink, OL);
    O(ctx, B[0] - v[0] * 1.6, B[1] - v[1] * 1.6, 1.7); FS(ctx, C.charcoal, C.ink, TH);
    L(ctx, M[0] - v[0] * 1.3 + v[2] * 2.7, M[1] - v[1] * 1.3 + v[3] * 2.7, M[0] - v[0] * 1.3 - v[2] * 2.7, M[1] - v[1] * 1.3 - v[3] * 2.7, C.ink, OL);
    if (lod === 0) L(ctx, B[0] + v[0] * 3 - v[2] * 1.7, B[1] + v[1] * 3 - v[3] * 1.7, M[0] - v[0] * 3 - v[2] * 1.1, M[1] - v[1] * 3 - v[3] * 1.1, C.paper, 0.8 * px);
    // trunnion pin on the cheek
    O(ctx, 1.4, -0.3, 1.2); FS(ctx, C.ink, null, 0);
    // wheel (about half the barrel's length across)
    var WY = 7.4, WR = 8.4;
    O(ctx, -1, WY, WR); FS(ctx, C.paper, side ? C.redDk : C.ink, OL * 1.35);
    if (side) { O(ctx, -1, WY, WR + 0.7); ctx.strokeStyle = C.ink; ctx.lineWidth = TH; ctx.stroke(); }
    if (lod === 0) { O(ctx, -1, WY, WR - 1.5); ctx.strokeStyle = C.ink; ctx.lineWidth = TH; ctx.stroke(); }
    var ns = lod === 0 ? 3 : 2, rot = (fr ? 0.5 : 0) - RS / WR;
    ctx.beginPath();
    for (i = 0; i < ns; i++) {
      var a = rot + i * Math.PI / ns;
      ctx.moveTo(-1 + Math.cos(a) * (WR - 1), WY + Math.sin(a) * (WR - 1));
      ctx.lineTo(-1 - Math.cos(a) * (WR - 1), WY - Math.sin(a) * (WR - 1));
    }
    ctx.strokeStyle = C.ink; ctx.lineWidth = Math.max(0.9, 0.85 * px); ctx.stroke();
    O(ctx, -1, WY, 1.9); ctx.fillStyle = C.ink; ctx.fill();
    if (pose === 'fire') {
      blastShape(ctx, M[0] + v[0] * 5.5, M[1] + v[1] * 5.5, 5.6, Math.atan2(v[1], v[0]));
      FS(ctx, C.ochre, C.ink, TH);
      blastShape(ctx, M[0] + v[0] * 4.5, M[1] + v[1] * 4.5, 2.6, Math.atan2(v[1], v[0]));
      ctx.fillStyle = C.paper; ctx.fill();
    }
    ctx.restore();
  }

  var FIG = { inf: figInf, cav: figCav, gun: figGun };
  // sprite boxes in design units [x, y, w, h], symmetric in x so both sides fit
  var BOX = { inf: [-20, -30, 40, 49], cav: [-27, -29, 54, 47], gun: [-34, -23, 68, 41] };

  function drawFigure(kind, ctx, x, y, size, opts) {
    opts = opts || {};
    var t = normType(kind), lod = opts.lod != null ? opts.lod : lodForSize(size);
    var s = size / 32, pd = CUR_DPR;
    CUR_DPR = opts.dpr || (root.FP_ART && root.FP_ART.dpr) || 1;
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    if (t === 'gun') figGun(ctx, lod, opts.side ? 1 : 0, opts.pose || 'stand', opts.frame ? 1 : 0, 1 / s, !!opts.crew, opts.recoil || 0);
    else FIG[t](ctx, lod, opts.side ? 1 : 0, opts.pose || 'stand', opts.frame ? 1 : 0, 1 / s);
    ctx.restore(); CUR_DPR = pd;
  }

  // ---------- sprite cache ----------
  var cache = {}, cacheN = 0;
  function spriteFor(kind, size, opts, dpr) {
    var t = normType(kind), lod = opts.lod != null ? opts.lod : lodForSize(size);
    var side = opts.side ? 1 : 0, pose = opts.pose || 'stand', fr = opts.frame ? 1 : 0, crew = opts.crew ? 1 : 0;
    var rc = t === 'gun' ? Math.round(Math.max(0, Math.min(1, opts.recoil || 0)) * 8) / 8 : 0;
    var q = Math.round(size * 2) / 2;
    var key = t + side + lod + pose + fr + crew + (rc ? 'r' + rc : '') + '@' + q + 'x' + dpr;
    var sp = cache[key];
    if (sp) return sp;
    var box = BOX[t], s = q / 32;
    var cw = Math.ceil(box[2] * s * dpr) + 2, ch = Math.ceil(box[3] * s * dpr) + 2;
    var c = document.createElement('canvas'); c.width = cw; c.height = ch;
    var g = c.getContext('2d');
    var ox = Math.round(-box[0] * s * dpr) + 1, oy = Math.round(-box[1] * s * dpr) + 1;
    g.translate(ox, oy); g.scale(s * dpr, s * dpr);
    var pd = CUR_DPR; CUR_DPR = dpr;
    if (t === 'gun') figGun(g, lod, side, pose, fr, 1 / s, !!crew, rc);
    else FIG[t](g, lod, side, pose, fr, 1 / s);
    CUR_DPR = pd;
    sp = { c: c, ox: ox / dpr, oy: oy / dpr, w: cw / dpr, h: ch / dpr };
    cache[key] = sp; cacheN++;
    return sp;
  }
  function drawSprite(ctx, kind, x, y, size, opts) {
    opts = opts || {};
    var dpr = opts.dpr || FP_ART.dpr || 1;
    var sp = spriteFor(kind, size, opts, dpr);
    var dx = Math.round((x - sp.ox) * dpr) / dpr, dy = Math.round((y - sp.oy) * dpr) / dpr;
    ctx.drawImage(sp.c, dx, dy, sp.w, sp.h);
  }
  // poses each figure type supports (feature-detect these instead of try/catch)
  var POSES = {
    infantry: ['stand', 'aim', 'fire', 'reload', 'fallen'],
    cavalry: ['stand', 'gallop1', 'gallop2', 'charge', 'fire', 'fallen'],
    cannon: ['stand', 'ram', 'fire', 'fallen'],
    cannonOptions: ['crew', 'recoil'],
    frames: { stand: 2 }
  };
  var PW = { inf: POSES.infantry, cav: POSES.cavalry, gun: POSES.cannon };
  function prewarm(sizes, dpr) {
    dpr = dpr || FP_ART.dpr || 1;
    var kinds = ['inf', 'cav', 'gun'];
    for (var a = 0; a < sizes.length; a++) for (var k = 0; k < 3; k++) for (var sd = 0; sd < 2; sd++) {
      var ps = PW[kinds[k]];
      for (var p = 0; p < ps.length; p++) for (var f = 0; f < 2; f++) {
        if (ps[p] !== 'stand' && f) continue;
        spriteFor(kinds[k], sizes[a], { side: sd, pose: ps[p], frame: f }, dpr);
        if (kinds[k] === 'gun' && ps[p] !== 'fallen') spriteFor('gun', sizes[a], { side: sd, pose: ps[p], frame: f, crew: true }, dpr);
      }
      if (kinds[k] === 'gun') for (var r = 1; r <= 4; r++) {
        spriteFor('gun', sizes[a], { side: sd, recoil: r / 4 }, dpr);
        spriteFor('gun', sizes[a], { side: sd, recoil: r / 4, crew: true }, dpr);
      }
    }
    return cacheN;
  }

  // ======================================================================
  // ICONS (HUD chips, gates, markers): a 32-unit box, solid engraved shapes
  // ======================================================================
  var ICON_HAT_D = 1.5;
  function iconInf(ctx, fg, bg, px, big) {
    L(ctx, 11, 15, 11, -10.5, fg, Math.max(2.6, 1.2 * px));
    L(ctx, 11, -10.5, 11, -16, fg, Math.max(1.3, 0.9 * px));
    ctx.beginPath(); ctx.moveTo(-10.5, 15.5); ctx.lineTo(-10, 4); ctx.quadraticCurveTo(-9, -1.2, -3, -1.6);
    ctx.lineTo(3, -1.6); ctx.quadraticCurveTo(9, -1.2, 9.4, 4); ctx.lineTo(9.6, 15.5); ctx.closePath();
    ctx.fillStyle = fg; ctx.fill();
    ctx.beginPath(); ctx.moveTo(-7.2, 1); ctx.lineTo(6.4, 14.4); ctx.moveTo(6.6, 1); ctx.lineTo(-7, 14.4);
    ctx.strokeStyle = bg; ctx.lineWidth = Math.max(2.3, 1 * px); ctx.stroke();
    O(ctx, -0.4, -4.6, 4.6); FS(ctx, bg, fg, Math.max(2.2, 1 * px));
    // v6 front-view tricorn, the same drawing as the figures: one corner down to the brow, two side corners
    // well past the head, a low crown; the tape cut in the ground colour as a triangle (rear edge + V)
    if (HAT.style === 'chevron') {
      ctx.beginPath();
      ctx.moveTo(-13.6, -12.6); ctx.lineTo(-5.0, -11.8); ctx.quadraticCurveTo(-4.4, -15.2, -0.4, -15.3);
      ctx.quadraticCurveTo(3.6, -15.2, 4.2, -11.8); ctx.lineTo(12.8, -12.6);
      ctx.quadraticCurveTo(6.4, -9.8, -0.4, -6.0); ctx.quadraticCurveTo(-7.2, -9.8, -13.4, -12.2); ctx.closePath();
      ctx.fillStyle = fg; ctx.fill();
    } else {
      var ik = 1.06, idp = ICON_HAT_D;
      ctx.save(); ctx.translate(-0.4, -5.4 - frontGeo(idp)[1] * ik); ctx.scale(ik, ik);
      tricorn(ctx, 'front', 10.2, idp, Math.max(1.0, (big ? 0.7 : 0.8) * px) / ik, false, fg, bg, big);
      ctx.restore();
    }
  }
  function iconCav(ctx, fg, bg, px, big) {
    ctx.beginPath();
    ctx.moveTo(-10, 15.5); ctx.lineTo(-9.4, 3); ctx.quadraticCurveTo(-8.4, -9, 0, -13.4);
    ctx.lineTo(1.2, -17.4); ctx.lineTo(4.8, -13.4); ctx.quadraticCurveTo(9.6, -10.6, 14.8, -2);
    ctx.quadraticCurveTo(15.6, 1.8, 12.4, 2.8); ctx.quadraticCurveTo(9.2, 3.2, 6.4, 0.6);
    ctx.lineTo(3.6, -0.4); ctx.quadraticCurveTo(1.4, 7.4, 7.6, 15.5); ctx.closePath();
    ctx.fillStyle = fg; ctx.fill();
    O(ctx, 4.4, -7.4, Math.max(1.6, 0.8 * px)); ctx.fillStyle = bg; ctx.fill();
    if (big) {
      ctx.beginPath(); ctx.moveTo(-6.6, 12); ctx.quadraticCurveTo(-6.6, -3, -0.6, -9.6);
      ctx.strokeStyle = bg; ctx.lineWidth = 1.3 * px; ctx.stroke();
      L(ctx, 4, 0.2, 10.4, -6.4, bg, 1.1 * px);
    }
  }
  function iconGun(ctx, fg, bg, px, big) {
    var k = big ? 1 : 1.25;
    L(ctx, -3, 6, -15.4, 14.6, fg, 4.4 * k);
    var v = barrelPoly(ctx, [-12.5, 4.4], [15.6, -9.2], 4.4 * k, 3.2 * k); ctx.fillStyle = fg; ctx.fill();
    L(ctx, 15.6 - v[0] * 2 + v[2] * 3.6, -9.2 - v[1] * 2 + v[3] * 3.6, 15.6 - v[0] * 2 - v[2] * 3.6, -9.2 - v[1] * 2 - v[3] * 3.6, bg, Math.max(1.4, 0.8 * px));
    O(ctx, -2, 6.6, big ? 8.8 : 9.2); FS(ctx, bg, fg, Math.max(big ? 3.4 : 4.4, 1.5 * px));
    var n = big ? 3 : 2;
    ctx.beginPath();
    for (var i = 0; i < n; i++) {
      var a = 0.3 + i * Math.PI / n;
      ctx.moveTo(-2 + Math.cos(a) * 7, 6.6 + Math.sin(a) * 7); ctx.lineTo(-2 - Math.cos(a) * 7, 6.6 - Math.sin(a) * 7);
    }
    ctx.strokeStyle = fg; ctx.lineWidth = Math.max(big ? 1.8 : 2.6, 0.9 * px); ctx.stroke();
    O(ctx, -2, 6.6, big ? 2.6 : 3.4); ctx.fillStyle = fg; ctx.fill();
  }
  var ICON = { inf: iconInf, cav: iconCav, gun: iconGun };
  function icon(ctx, x, y, size, opts) {
    opts = opts || {};
    var t = normType(opts.type), fg = opts.color || TYPE_COLOR[t], bg = opts.bg || C.paper;
    var s = size / 32;
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    if (opts.ring) {
      O(ctx, 0, 0, 15.2); FS(ctx, bg, fg, Math.max(1.8, 1.2 / s));
      O(ctx, 0, 0, 12.6); ctx.lineWidth = Math.max(0.7, 0.7 / s); ctx.stroke();
      ctx.scale(0.66, 0.66); s *= 0.66;
    }
    ICON[t](ctx, fg, bg, 1 / s, size * (opts.ring ? 0.66 : 1) >= 22);
    ctx.restore();
  }

  // ======================================================================
  // MARKERS
  // ======================================================================
  var SEAL_COL = { strong: C.green, even: C.muted, weak: C.redDk, open: C.redDk };
  function seal(ctx, x, y, size, opts) {
    opts = opts || {};
    var k = opts.kind || 'strong', r = size / 2, col = SEAL_COL[k] || C.ink, i;
    ctx.save(); ctx.translate(x, y); ctx.lineCap = 'butt'; ctx.lineJoin = 'miter';
    O(ctx, 0, 0, r * 0.96); ctx.fillStyle = C.paper; ctx.fill();
    if (k === 'open') {
      ctx.setLineDash([r * 0.38, r * 0.27]);
      O(ctx, 0, 0, r * 0.86); ctx.strokeStyle = col; ctx.lineWidth = Math.max(2, r * 0.13); ctx.stroke();
      ctx.restore(); return;
    }
    O(ctx, 0, 0, r * 0.88); ctx.strokeStyle = col; ctx.lineWidth = Math.max(2, r * 0.13); ctx.stroke();
    O(ctx, 0, 0, r * 0.64); ctx.lineWidth = Math.max(0.8, r * 0.045); ctx.stroke();
    if (size >= 30) {
      ctx.fillStyle = col;
      for (i = 0; i < 18; i++) { var a = i / 18 * TAU; O(ctx, Math.cos(a) * r * 0.74, Math.sin(a) * r * 0.74, Math.max(0.6, r * 0.035)); ctx.fill(); }
    }
    ctx.strokeStyle = col; ctx.fillStyle = col;
    var gw = Math.max(2.2, r * 0.16);
    if (k === 'strong') {
      PL(ctx, [-r * 0.36, r * 0.0, -r * 0.1, r * 0.27, r * 0.38, -r * 0.3], col, gw);
    } else if (k === 'even') {
      L(ctx, -r * 0.32, -r * 0.13, r * 0.32, -r * 0.13, col, gw * 0.9);
      L(ctx, -r * 0.32, r * 0.15, r * 0.32, r * 0.15, col, gw * 0.9);
    } else if (k === 'weak') {
      P(ctx, [-r * 0.1, -r * 0.4, r * 0.1, -r * 0.4, r * 0.05, r * 0.12, -r * 0.05, r * 0.12]); ctx.fill();
      O(ctx, 0, r * 0.29, r * 0.085); ctx.fill();
    }
    ctx.restore();
  }
  function outnumbered(ctx, x, y, size, opts) {
    var s = size / 32;
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.lineJoin = 'miter';
    ctx.beginPath(); ctx.moveTo(-12, -14); ctx.lineTo(12, -14); ctx.lineTo(12, 0);
    ctx.quadraticCurveTo(12, 10, 0, 16); ctx.quadraticCurveTo(-12, 10, -12, 0); ctx.closePath();
    FS(ctx, C.redDk, C.ink, Math.max(1.5, 1 / s));
    PL(ctx, [-7, -8.5, 0, -2.5, 7, -8.5], C.paper, 3.4);
    PL(ctx, [-7, -0.5, 0, 5.5, 7, -0.5], C.paper, 3.4);
    ctx.restore();
  }
  function starPath(ctx, R, r2) {
    ctx.beginPath();
    for (var i = 0; i < 10; i++) {
      var a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r2 : R;
      if (i) ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); else ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
    }
    ctx.closePath();
  }
  function star(ctx, x, y, size, opts) {
    var r = size / 2;
    ctx.save(); ctx.translate(x, y); ctx.lineJoin = 'round';
    O(ctx, 0, 0, r * 0.95); FS(ctx, C.paper, C.ink, Math.max(1.2, r * 0.11));
    ctx.translate(0, r * 0.04);
    starPath(ctx, r * 0.7, r * 0.3); FS(ctx, C.ochre, C.ink, Math.max(0.8, r * 0.07));
    ctx.restore();
  }
  function flag(ctx, x, y, size, opts) {
    opts = opts || {};
    var s = size / 32, col = opts.side ? C.red : C.blue, w = opts.frame ? 1 : 0;
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    hShadow(ctx, -6, 15.8, 8, 1.6, 1 / s);
    L(ctx, -8, 16, -8, -15, C.ink, Math.max(1.8, 1 / s));
    O(ctx, -8, -16.4, 1.7); ctx.fillStyle = C.ink; ctx.fill();
    ctx.beginPath(); ctx.moveTo(-8, -14.6);
    ctx.quadraticCurveTo(-1, -17 + w * 2, 5, -14.2); ctx.quadraticCurveTo(10.5, -11.8 - w * 2, 16, -13.4);
    ctx.lineTo(10.4, -7.8); ctx.lineTo(16, -2.4);
    ctx.quadraticCurveTo(10, -3.6 - w * 2, 4.6, -4.6); ctx.quadraticCurveTo(-1.6, -6 + w * 2, -8, -3.6); ctx.closePath();
    FS(ctx, col, C.ink, Math.max(1.1, 0.9 / s));
    ctx.beginPath(); ctx.moveTo(2.2, -13.6); ctx.lineTo(2.2, -5.6); ctx.moveTo(4.6, -13.8); ctx.lineTo(4.6, -5.2);
    ctx.strokeStyle = 'rgba(43,33,24,0.55)'; ctx.lineWidth = 0.8 / s; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-14, 16); ctx.lineTo(-2, 16); ctx.strokeStyle = C.ink; ctx.lineWidth = 1 / s; ctx.stroke();
    ctx.restore();
  }
  // an arrow painted on the ground: hatched, under the figures. size = length.
  function arrow(ctx, x, y, size, opts) {
    opts = opts || {};
    var ang = opts.angle != null ? opts.angle : -Math.PI / 2, col = opts.color || C.green;
    var l = size / 2, w = size * 0.13, hw = size * 0.26, hl = size * 0.32;
    ctx.save(); ctx.translate(x, y); ctx.rotate(ang);
    P(ctx, [-l, -w, l - hl, -w, l - hl, -hw, l, 0, l - hl, hw, l - hl, w, -l, w]);
    ctx.globalAlpha = opts.alpha != null ? opts.alpha : 0.8;
    ctx.save(); ctx.clip();
    ctx.beginPath();
    for (var i = -l - hw * 2; i < l + hw; i += Math.max(3, size * 0.05)) { ctx.moveTo(i, -hw); ctx.lineTo(i + hw * 1.2, hw); }
    ctx.strokeStyle = col; ctx.lineWidth = Math.max(0.8, size * 0.012); ctx.stroke();
    ctx.restore();
    P(ctx, [-l, -w, l - hl, -w, l - hl, -hw, l, 0, l - hl, hw, l - hl, w, -l, w]);
    ctx.setLineDash([Math.max(3, size * 0.05), Math.max(2, size * 0.03)]);
    ctx.strokeStyle = col; ctx.lineWidth = Math.max(1.2, size * 0.018); ctx.stroke();
    ctx.restore();
  }

  // ======================================================================
  // GATES
  // ======================================================================
  function signText(ctx, n, x, y, px, col) {
    ctx.font = Math.round(px * 0.92) + 'px ' + NUM_FONT; ctx.fillStyle = col; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.fillText('+' + n, x, y);
  }
  function board(ctx, x, y, w, h, type, n) {
    var t = normType(type), col = TYPE_COLOR[t];
    ctx.save(); ctx.lineJoin = 'miter';
    ctx.fillStyle = 'rgba(43,33,24,0.18)'; ctx.fillRect(x - w / 2 + w * 0.04, y - h / 2 + w * 0.05, w, h);
    ctx.fillStyle = C.paper; ctx.fillRect(x - w / 2, y - h / 2, w, h);
    ctx.strokeStyle = C.ink; ctx.lineWidth = Math.max(1.4, w * 0.032); ctx.strokeRect(x - w / 2, y - h / 2, w, h);
    var ins = w * 0.06;
    ctx.lineWidth = Math.max(0.7, w * 0.01); ctx.strokeStyle = col;
    ctx.strokeRect(x - w / 2 + ins, y - h / 2 + ins, w - ins * 2, h - ins * 2);
    // wood grain shade along the lower edge
    ctx.beginPath();
    for (var i = 0; i < 5; i++) { var gx = x + w * (0.12 + i * 0.07); ctx.moveTo(gx, y + h / 2 - ins * 0.25); ctx.lineTo(gx + w * 0.05, y + h / 2 - ins * 0.9); }
    ctx.strokeStyle = 'rgba(43,33,24,0.5)'; ctx.lineWidth = Math.max(0.6, w * 0.008); ctx.stroke();
    icon(ctx, x - w * 0.24, y + h * 0.02, h * 0.66, { type: t, color: col });
    var nd = String(n).length;
    signText(ctx, n, x - w * (nd > 1 ? 0.04 : 0.02), y + h * 0.04, Math.round(h * 0.6 * (nd > 1 ? 0.78 : 1)), col);
    ctx.restore();
  }
  // hanging signboard: size = board width; x, y = board centre. opts.hang 'left'|'right' = wall side
  function signboard(ctx, x, y, size, opts) {
    opts = opts || {};
    var w = size, h = w * 0.6, dir = opts.hang === 'right' ? 1 : -1;
    var barY = y - h / 2 - w * 0.2, wallX = x + dir * w * 0.78, endX = x - dir * w * 0.52;
    ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    // iron bracket: arm, diagonal brace, scroll
    L(ctx, wallX, barY, endX, barY, C.ink, Math.max(1.6, w * 0.035));
    L(ctx, wallX, barY + w * 0.3, wallX - dir * w * 0.42, barY, C.ink, Math.max(1, w * 0.018));
    ctx.beginPath(); ctx.arc(wallX - dir * w * 0.17, barY + w * 0.08, w * 0.07, 0, TAU * 0.8);
    ctx.lineWidth = Math.max(0.8, w * 0.014); ctx.stroke();
    ctx.fillStyle = C.ink; ctx.fillRect(wallX - (dir > 0 ? 0 : w * 0.04), barY - w * 0.06, w * 0.04, w * 0.42);
    O(ctx, endX, barY, Math.max(1.4, w * 0.03)); ctx.fill();
    // chains
    var cx0 = x - w * 0.36, cx1 = x + w * 0.36;
    ctx.setLineDash([Math.max(1.5, w * 0.03), Math.max(1, w * 0.018)]);
    L(ctx, cx0, barY, cx0, y - h / 2, C.ink, Math.max(1, w * 0.018));
    L(ctx, cx1, barY, cx1, y - h / 2, C.ink, Math.max(1, w * 0.018));
    ctx.setLineDash([]);
    board(ctx, x, y, w, h, opts.type, opts.n != null ? opts.n : 5);
    if (opts.drafted) star(ctx, x + w * 0.5, y - h * 0.5, Math.max(14, w * 0.3));
    ctx.restore();
  }
  // a building-front doorway gate for the draft screen: size = width; x, y = centre
  function doorway(ctx, x, y, size, opts) {
    opts = opts || {};
    var w = size, h = w * 1.12, t = normType(opts.type), col = TYPE_COLOR[t];
    var top = y - h / 2, wallTop = top + h * 0.3, bot = y + h / 2, l = x - w * 0.44, r = x + w * 0.44;
    var lw = Math.max(1.2, w * 0.022);
    ctx.save(); ctx.lineJoin = 'round';
    // chimney, roof
    ctx.fillStyle = C.red; ctx.fillRect(x + w * 0.2, top + h * 0.04, w * 0.1, h * 0.2);
    ctx.strokeStyle = C.ink; ctx.lineWidth = lw * 0.8; ctx.strokeRect(x + w * 0.2, top + h * 0.04, w * 0.1, h * 0.2);
    P(ctx, [x - w * 0.52, wallTop, x, top + h * 0.02, x + w * 0.52, wallTop]); FS(ctx, C.shingle, C.ink, lw);
    ctx.save(); P(ctx, [x - w * 0.52, wallTop, x, top + h * 0.02, x + w * 0.52, wallTop]); ctx.clip();
    ctx.beginPath();
    for (var i = 1; i < 6; i++) { var yy = top + h * 0.02 + (wallTop - top - h * 0.02) * i / 6; ctx.moveTo(x - w, yy); ctx.lineTo(x + w, yy); }
    ctx.strokeStyle = 'rgba(43,33,24,0.45)'; ctx.lineWidth = Math.max(0.6, w * 0.008); ctx.stroke();
    ctx.restore();
    // wall with brick coursing
    ctx.fillStyle = C.paper; ctx.fillRect(l, wallTop, r - l, bot - wallTop);
    ctx.beginPath();
    for (var yb = wallTop + h * 0.05; yb < bot; yb += h * 0.05) { ctx.moveTo(l, yb); ctx.lineTo(r, yb); }
    ctx.strokeStyle = 'rgba(156,59,42,0.35)'; ctx.lineWidth = Math.max(0.6, w * 0.007); ctx.stroke();
    // eave shadow
    ctx.beginPath();
    for (var e = 0; e < 3; e++) { var ye = wallTop + h * (0.012 + e * 0.014); ctx.moveTo(l, ye); ctx.lineTo(r, ye); }
    ctx.strokeStyle = 'rgba(43,33,24,0.55)'; ctx.lineWidth = Math.max(0.6, w * 0.008); ctx.stroke();
    ctx.strokeStyle = C.ink; ctx.lineWidth = lw; ctx.strokeRect(l, wallTop, r - l, bot - wallTop);
    // door with fanlight
    var dw = w * 0.24, dt = bot - h * 0.3;
    ctx.fillStyle = C.ink; ctx.fillRect(x - dw / 2, dt, dw, bot - dt);
    ctx.beginPath(); ctx.arc(x, dt, dw / 2, Math.PI, 0); ctx.closePath(); FS(ctx, C.paper, C.ink, lw * 0.8);
    ctx.beginPath(); for (var k = 1; k < 4; k++) { var a = Math.PI + k * Math.PI / 4; ctx.moveTo(x, dt); ctx.lineTo(x + Math.cos(a) * dw / 2, dt + Math.sin(a) * dw / 2); }
    ctx.lineWidth = Math.max(0.5, w * 0.007); ctx.stroke();
    L(ctx, x, dt + h * 0.03, x, bot - h * 0.02, C.paper, Math.max(0.6, w * 0.008));
    L(ctx, l - w * 0.04, bot, r + w * 0.04, bot, C.ink, lw * 1.4);
    // board over the door
    board(ctx, x, wallTop + h * 0.2, w * 0.7, w * 0.34, t, opts.n != null ? opts.n : 5);
    if (opts.drafted) {
      flag(ctx, x + w * 0.06, top - h * 0.1, h * 0.36, { side: 0 });
      star(ctx, r, wallTop + h * 0.04, Math.max(14, w * 0.24));
    }
    ctx.restore();
  }

  // "Your road" chip: [icon +N] in a small printed box. size = chip height (22 typical, icon 16 px).
  // opts.filled = the gate just drafted (type colour ground, paper ink). Returns the chip width.
  function roadChip(ctx, x, y, size, opts) {
    opts = opts || {};
    var t = normType(opts.type), col = TYPE_COLOR[t], h = size, fs = Math.round(h * 0.66);
    ctx.save();
    ctx.font = Math.round(fs * 0.92) + 'px ' + NUM_FONT;
    var txt = (opts.plain ? '' : '+') + (opts.n != null ? opts.n : 3), tw = ctx.measureText(txt).width;
    var is = Math.round(h * 0.74), w = Math.round(h * 0.2 + is + h * 0.08 + tw + h * 0.28);
    if (opts.measure) { ctx.restore(); return w; }
    var l = Math.round(x - w / 2) + 0.5, tp = Math.round(y - h / 2) + 0.5;
    var fg = opts.filled ? C.paper : col;
    ctx.fillStyle = opts.filled ? col : C.paper; ctx.fillRect(l, tp, w, h);
    ctx.strokeStyle = col; ctx.lineWidth = 1; ctx.strokeRect(l, tp, w, h);
    icon(ctx, l + h * 0.2 + is / 2, y, is, { type: t, color: fg, bg: opts.filled ? col : C.paper });
    ctx.fillStyle = fg; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.fillText(txt, l + h * 0.2 + is + h * 0.08, y + h * 0.04);
    if (opts.drafted) star(ctx, l + w, tp, Math.max(11, h * 0.55));
    ctx.restore();
    return w;
  }

  // ======================================================================
  // BUILDINGS: facades drawn through a projective map, so they sit on a
  // perspective street (opts.quad) or stand flat (no quad).
  // ======================================================================
  function homography(q) {
    var x0 = q[0], y0 = q[1], x1 = q[2], y1 = q[3], x2 = q[4], y2 = q[5], x3 = q[6], y3 = q[7];
    var dx1 = x1 - x2, dx2 = x3 - x2, dx3 = x0 - x1 + x2 - x3, dy1 = y1 - y2, dy2 = y3 - y2, dy3 = y0 - y1 + y2 - y3;
    var a, b, c, d, e, f, g, h;
    if (Math.abs(dx3) < 1e-6 && Math.abs(dy3) < 1e-6) { a = x1 - x0; b = x3 - x0; c = x0; d = y1 - y0; e = y3 - y0; f = y0; g = 0; h = 0; }
    else {
      var den = dx1 * dy2 - dx2 * dy1;
      g = (dx3 * dy2 - dx2 * dy3) / den; h = (dx1 * dy3 - dx3 * dy1) / den;
      a = x1 - x0 + g * x1; b = x3 - x0 + h * x3; c = x0; d = y1 - y0 + g * y1; e = y3 - y0 + h * y3; f = y0;
    }
    return function (u, v) { var w = g * u + h * v + 1; return [(a * u + b * v + c) / w, (d * u + e * v + f) / w]; };
  }
  function Facade(ctx, map, k) {
    var F = {
      k: k,
      mv: function (u, v) { var p = map(u, v); ctx.moveTo(p[0], p[1]); },
      ln: function (u, v) { var p = map(u, v); ctx.lineTo(p[0], p[1]); },
      poly: function (a) { ctx.beginPath(); F.mv(a[0], a[1]); for (var i = 2; i < a.length; i += 2) F.ln(a[i], a[i + 1]); ctx.closePath(); },
      rect: function (u0, v0, u1, v1) { F.poly([u0, v0, u1, v0, u1, v1, u0, v1]); },
      seg: function (u0, v0, u1, v1) { F.mv(u0, v0); F.ln(u1, v1); },
      arc: function (cu, cv, ru, rv, a0, a1, n) { for (var i = 0; i <= n; i++) { var a = a0 + (a1 - a0) * i / n; F.ln(cu + Math.cos(a) * ru, cv + Math.sin(a) * rv); } },
      fs: function (fill, stroke, lw) { FS(ctx, fill, stroke, lw); },
      lines: function (fn, col, lw) { ctx.beginPath(); fn(); ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.stroke(); }
    };
    return F;
  }
  function hatchH(F, u0, u1, v0, v1, n) { for (var i = 0; i < n; i++) { var v = v0 + (v1 - v0) * (i + 0.5) / n; F.seg(u0, v, u1, v); } }
  // window: casing, dark opening, lit reveal on the right and bottom (light from the upper left), sash bars
  function win(F, u0, v0, u1, v1, OL, TH, trim) {
    if (trim !== false) { F.rect(u0 - 0.014, v0 - 0.022, u1 + 0.014, v1 + 0.022); F.fs(C.paper, C.ink, TH); }
    F.rect(u0, v0, u1, v1); F.fs(C.ink, null, 0);
    var ru = (u1 - u0) * 0.14, rv = (v1 - v0) * 0.08;
    F.poly([u1 - ru, v0 + rv, u1, v0, u1, v1, u0, v1, u0 + ru * 0.5, v1 - rv, u1 - ru, v1 - rv]); F.fs(C.paperDk, null, 0);
    F.lines(function () {
      var um = (u0 + u1 - ru) / 2; F.seg(um, v0 + rv * 0.5, um, v1 - rv);
      for (var i = 1; i < 3; i++) { var v = v0 + (v1 - rv - v0) * i / 3; F.seg(u0, v, u1 - ru, v); }
    }, C.paper, TH);
    if (trim !== false) {
      F.rect(u0 - 0.02, v0 - 0.05, u1 + 0.02, v0 - 0.022); F.fs(C.paper, C.ink, TH);
      F.lines(function () { F.seg(u0 - 0.024, v1 + 0.026, u1 + 0.024, v1 + 0.026); }, C.ink, OL);
    }
  }
  // door: casing, dark leaf, lit reveal at the right, fanlight optional
  function door(F, u0, v0, u1, v1, OL, TH, fan) {
    F.rect(u0 - 0.015, v0 - 0.02, u1 + 0.015, v1); F.fs(C.paper, C.ink, TH);
    F.rect(u0, v0, u1, v1); F.fs(C.ink, null, 0);
    var ru = (u1 - u0) * 0.16;
    F.rect(u1 - ru, v0, u1, v1); F.fs(C.paperDk, null, 0);
    F.lines(function () { var um = (u0 + u1 - ru) / 2; F.seg(um, v0 + 0.05, um, v1 - 0.02); F.seg(u0 + 0.01, (v0 + v1) / 2, u1 - ru - 0.01, (v0 + v1) / 2); }, C.paper, TH);
    if (fan) {
      var ctx = F._ctx, um = (u0 + u1) / 2, ur = (u1 - u0) / 2 + 0.015;
      ctx.beginPath(); F.mv(u0 - 0.015, v0 - 0.02); F.arc(um, v0 - 0.02, ur, 0.07, Math.PI, 2 * Math.PI, 8); ctx.closePath(); F.fs(C.paper, C.ink, TH);
      F.lines(function () { for (var k = 1; k < 4; k++) { var a = Math.PI + k * Math.PI / 4; F.seg(um, v0 - 0.02, um + Math.cos(a) * ur, v0 - 0.02 + Math.sin(a) * 0.07); } }, C.ink, TH);
    }
    F.lines(function () { F.seg(u0 - 0.05, v1, u1 + 0.05, v1); F.seg(u0 - 0.04, v1 - 0.018, u1 + 0.04, v1 - 0.018); }, C.ink, OL);
  }
  function foundation(F, OL, TH) {
    F.rect(0, 0.935, 1, 1); F.fs(C.paperDk, null, 0);
    F.lines(function () { F.seg(0, 0.957, 1, 0.957); F.seg(0, 0.979, 1, 0.979); }, 'rgba(43,33,24,0.45)', TH);
    F.lines(function () { F.seg(0, 0.935, 1, 0.935); }, C.ink, OL);
  }
  function shutters(F, u0, v0, u1, v1, OL) {
    var w = (u1 - u0) * 0.42;
    F.rect(u0 - w - 0.012, v0, u0 - 0.014, v1); F.fs(C.green, C.ink, OL * 0.6);
    F.rect(u1 + 0.014, v0, u1 + w + 0.012, v1); F.fs(C.green, C.ink, OL * 0.6);
  }
  function chimney(F, u0, u1, v0, v1, OL) {
    F.rect(u0, v0, u1, v1); F.fs(C.red, C.ink, OL);
    F.rect(u0 - 0.008, v0 - 0.03, u1 + 0.008, v0); F.fs(C.ink, null, 0);
  }
  function brickWall(F, OL, TH) {
    F.rect(0, 0, 1, 1); F.fs(C.brick, null, 0);
    F.lines(function () { for (var v = 0.045; v < 0.93; v += 0.042) F.seg(0, v, 1, v); }, 'rgba(60,20,12,0.3)', TH);
    F.lines(function () { hatchH(F, 0, 1, 0.004, 0.07, 4); }, 'rgba(43,33,24,0.6)', TH);
  }
  function clapWall(F, OL, TH) {
    F.rect(0, 0, 1, 1); F.fs(C.paper, null, 0);
    F.lines(function () { for (var v = 0.07; v < 0.93; v += 0.07) F.seg(0, v, 1, v); }, 'rgba(43,33,24,0.28)', TH);
    F.lines(function () { hatchH(F, 0, 1, 0.004, 0.06, 3); }, 'rgba(43,33,24,0.6)', TH);
  }
  function roofLines(F, pts, vTop, n, TH) {
    ctx_save_clip(F, pts);
    F.lines(function () { for (var i = 1; i <= n; i++) { var v = vTop * i / (n + 1); F.seg(-0.2, v, 1.2, v); } }, 'rgba(43,33,24,0.5)', TH);
    F._ctx.restore();
  }
  function ctx_save_clip(F, pts) { F._ctx.save(); F.poly(pts); F._ctx.clip(); }
  function flatDormer(F, u, OL) {
    F.poly([u, -0.04, u + 0.07, -0.04, u + 0.07, -0.2, u + 0.035, -0.27, u, -0.2]); F.fs(C.paper, C.ink, OL);
    F.rect(u + 0.015, -0.17, u + 0.055, -0.06); F.fs(C.ink, null, 0);
  }

  // Each kind: aspect = frontage / wall height (never stretched), top = roof height over wall height (flat view),
  // roof = how the solid version roofs it (R = rise / wall height), chim / dorm = positions along the frontage.
  var BUILD = {
    brick: { aspect: 1.35, top: 0.64, brick: true, roof: { type: 'gable', R: 0.5, ends: true, dorm: [0.33, 0.67] }, draw: function (F, OL, TH) {
      brickWall(F, OL, TH);
      var cols = [0.1, 0.29, 0.62, 0.81], i;
      for (i = 0; i < 4; i++) { win(F, cols[i], 0.17, cols[i] + 0.09, 0.4, OL, TH); win(F, cols[i], 0.55, cols[i] + 0.09, 0.8, OL, TH); }
      door(F, 0.455, 0.6, 0.545, 0.935, OL, TH, true);
      foundation(F, OL, TH);
      F.rect(0, 0, 1, 1); F.fs(null, C.ink, OL);
      if (F.solid) return;
      chimney(F, 0.17, 0.25, -0.62, -0.28, OL); chimney(F, 0.75, 0.83, -0.62, -0.28, OL);
      var roof = [-0.03, 0, 1.03, 0, 0.86, -0.38, 0.14, -0.38];
      F.poly(roof); F.fs(C.shingle, C.ink, OL); roofLines(F, roof, -0.38, 4, TH);
      flatDormer(F, 0.32, OL); flatDormer(F, 0.62, OL);
    } },
    clap: { aspect: 1.0, top: 0.74, roof: { type: 'front', R: 0.5, chim: [0.5] }, draw: function (F, OL, TH) {
      clapWall(F, OL, TH);
      F.poly([0, 0, 1, 0, 0.5, -0.5]); F.fs(C.paper, null, 0);
      ctx_save_clip(F, [0, 0, 1, 0, 0.5, -0.5]);
      F.lines(function () { for (var v = -0.06; v > -0.5; v -= 0.07) F.seg(0, v, 1, v); }, 'rgba(43,33,24,0.28)', TH);
      F._ctx.restore();
      win(F, 0.44, -0.3, 0.56, -0.12, OL, TH, false);
      var w = [0.14, 0.72];
      for (var i = 0; i < 2; i++) { win(F, w[i], 0.14, w[i] + 0.14, 0.38, OL, TH, false); shutters(F, w[i], 0.14, w[i] + 0.14, 0.38, OL); }
      win(F, 0.14, 0.54, 0.28, 0.8, OL, TH, false); shutters(F, 0.14, 0.54, 0.28, 0.8, OL);
      door(F, 0.63, 0.52, 0.79, 0.935, OL, TH, false);
      foundation(F, OL, TH);
      F.poly([0, 1, 0, 0, 0.5, -0.5, 1, 0, 1, 1]); F.fs(null, C.ink, OL);
      F.lines(function () { F.seg(0.02, 0, 0.02, 0.935); F.seg(0.98, 0, 0.98, 0.935); }, C.ink, TH);
      if (F.solid) return;
      chimney(F, 0.6, 0.7, -0.66, -0.36, OL);
      F.poly([-0.06, 0.03, 0.5, -0.56, 1.06, 0.03, 0.97, 0.03, 0.5, -0.45, 0.03, 0.03]); F.fs(C.shingleDk, C.ink, OL);
    } },
    tavern: { aspect: 1.5, top: 0.5, roof: { type: 'gambrel', R: 0.46, ends: true, dorm: [0.3, 0.7] }, draw: function (F, OL, TH) {
      clapWall(F, OL, TH);
      var cols = [0.08, 0.24, 0.66, 0.82], i;
      for (i = 0; i < 4; i++) win(F, cols[i], 0.16, cols[i] + 0.1, 0.38, OL, TH, false);
      win(F, 0.08, 0.54, 0.18, 0.8, OL, TH, false); win(F, 0.24, 0.54, 0.34, 0.8, OL, TH, false);
      door(F, 0.445, 0.54, 0.555, 0.935, OL, TH, false);
      F.rect(0.4, 0.47, 0.6, 0.52); F.fs(C.redDk, C.ink, OL * 0.8);
      foundation(F, OL, TH);
      F.rect(0, 0, 1, 1); F.fs(null, C.ink, OL);
      // hanging tavern sign with a tankard
      F.lines(function () { F.seg(0.74, 0.5, 0.96, 0.5); F.seg(0.74, 0.58, 0.86, 0.5); }, C.ink, OL);
      F.rect(0.79, 0.53, 0.95, 0.78); F.fs(C.paper, C.ink, OL);
      F.rect(0.835, 0.6, 0.895, 0.73); F.fs(C.ink, null, 0);
      F._ctx.beginPath(); F.mv(0.895, 0.62); F.arc(0.9, 0.665, 0.022, 0.035, -Math.PI / 2, Math.PI / 2, 6); F.fs(null, C.ink, OL);
      F.rect(0.828, 0.585, 0.902, 0.6); F.fs(C.paper, C.ink, TH);
      if (F.solid) return;
      chimney(F, 0.1, 0.17, -0.5, -0.22, OL); chimney(F, 0.83, 0.9, -0.5, -0.22, OL);
      var roof = [-0.03, 0, 1.03, 0, 0.92, -0.22, 0.66, -0.38, 0.34, -0.38, 0.08, -0.22];
      F.poly(roof); F.fs(C.shingle, C.ink, OL); roofLines(F, roof, -0.38, 4, TH);
      F.lines(function () { F.seg(0.08, -0.22, 0.92, -0.22); }, C.ink, OL * 0.8);
    } },
    shop: { aspect: 1.1, top: 0.62, brick: true, roof: { type: 'gable', R: 0.44, ends: true, dorm: [0.5] }, draw: function (F, OL, TH) {
      brickWall(F, OL, TH);
      var i;
      for (i = 0; i < 3; i++) win(F, 0.12 + i * 0.29, 0.15, 0.21 + i * 0.29, 0.37, OL, TH);
      F.rect(0.08, 0.56, 0.52, 0.88); F.fs(C.ink, C.ink, OL);
      F.rect(0.46, 0.56, 0.52, 0.88); F.fs(C.paperDk, null, 0);
      F.lines(function () {
        for (var u = 0.08 + 0.055; u < 0.47; u += 0.055) F.seg(u, 0.56, u, 0.88);
        for (var v = 0.56 + 0.08; v < 0.88; v += 0.08) F.seg(0.08, v, 0.46, v);
      }, C.paper, TH);
      F.rect(0.06, 0.88, 0.54, 0.915); F.fs(C.paper, C.ink, TH);
      F.poly([0.03, 0.56, 0.57, 0.56, 0.54, 0.48, 0.06, 0.48]); F.fs(C.redDk, C.ink, OL);
      door(F, 0.66, 0.55, 0.8, 0.935, OL, TH, false);
      F._ctx.beginPath(); F.mv(0.63, 0.53); F.ln(0.73, 0.47); F.ln(0.83, 0.53); F._ctx.closePath(); F.fs(C.paper, C.ink, OL);
      foundation(F, OL, TH);
      F.rect(0, 0, 1, 1); F.fs(null, C.ink, OL);
      if (F.solid) return;
      chimney(F, 0.72, 0.8, -0.6, -0.25, OL);
      var roof = [-0.03, 0, 1.03, 0, 0.84, -0.34, 0.16, -0.34];
      F.poly(roof); F.fs(C.shingle, C.ink, OL); roofLines(F, roof, -0.34, 3, TH);
      flatDormer(F, 0.465, OL);
    } },
    yard: { aspect: 1.3, top: 0.42, draw: function (F, OL, TH) {
      var ctx = F._ctx;
      F.lines(function () { F.seg(0.5, 0.2, 0.5, 0.66); }, C.ink, OL * 2.2);
      ctx.beginPath();
      for (var i = 0; i <= 24; i++) {
        var a = i / 24 * TAU, rr = 0.26 + (i % 2 ? 0.035 : 0);
        var u = 0.5 + Math.cos(a) * rr * 0.8, v = 0.0 + Math.sin(a) * rr * 1.25;
        if (i) F.ln(u, v); else F.mv(u, v);
      }
      ctx.closePath(); F.fs(C.paper, C.ink, OL);
      F.lines(function () { for (var j = 0; j < 7; j++) { var v = -0.06 + j * 0.05; F.seg(0.5 + 0.02 * j - 0.02, v, 0.7, v + 0.03); } }, 'rgba(43,47,30,0.65)', TH);
      F.lines(function () { F.seg(0, 0.7, 1, 0.7); F.seg(0, 0.9, 1, 0.9); }, C.ink, OL);
      for (var u0 = 0.01; u0 < 0.99; u0 += 0.05) {
        F.poly([u0, 1, u0, 0.64, u0 + 0.014, 0.6, u0 + 0.028, 0.64, u0 + 0.028, 1]); F.fs(C.paper, C.ink, TH * 1.2);
      }
    } },
    hall: { aspect: 2.3, top: 0.8, roof: { type: 'hip', R: 0.34 }, draw: function (F, OL, TH) {
      brickWall(F, OL, TH);
      var i, ctx = F._ctx;
      for (i = 0; i < 6; i++) {
        var u = [0.06, 0.16, 0.26, 0.68, 0.78, 0.88][i];
        win(F, u, 0.16, u + 0.06, 0.36, OL, TH);
        ctx.beginPath(); F.mv(u, 0.84); F.ln(u, 0.58); F.arc(u + 0.03, 0.58, 0.03, 0.06, Math.PI, 2 * Math.PI, 6); F.ln(u + 0.06, 0.84); ctx.closePath();
        F.fs(C.ink, null, 0);
        F.lines(function () { F.seg(u + 0.03, 0.54, u + 0.03, 0.84); F.seg(u, 0.68, u + 0.06, 0.68); }, C.paper, TH);
      }
      win(F, 0.44, 0.16, 0.56, 0.36, OL, TH);
      door(F, 0.46, 0.6, 0.54, 0.935, OL, TH, true);
      foundation(F, OL, TH);
      F.rect(0, 0, 1, 1); F.fs(null, C.ink, OL);
      if (F.solid) return;
      F.rect(0.38, 0.5, 0.62, 0.6); F.fs(C.paper, C.ink, OL);
      F.lines(function () { for (var c = 0; c < 4; c++) F.seg(0.4 + c * 0.066, 0.5, 0.4 + c * 0.066, 0.935); }, C.ink, OL);
      F.poly([0.36, 0.5, 0.64, 0.5, 0.5, 0.38]); F.fs(C.paper, C.ink, OL);
      chimney(F, 0.12, 0.16, -0.5, -0.22, OL); chimney(F, 0.84, 0.88, -0.5, -0.22, OL);
      var roof = [-0.02, 0, 1.02, 0, 0.9, -0.3, 0.1, -0.3];
      F.poly(roof); F.fs(C.redDk, C.ink, OL); roofLines(F, roof, -0.3, 3, TH);
      F.rect(0.45, -0.42, 0.55, -0.28); F.fs(C.paper, C.ink, OL);
      F.rect(0.465, -0.58, 0.535, -0.42); F.fs(C.paper, C.ink, OL);
      ctx.beginPath(); F.mv(0.485, -0.44); F.ln(0.485, -0.52); F.arc(0.5, -0.52, 0.015, 0.03, Math.PI, 2 * Math.PI, 5); F.ln(0.515, -0.44); ctx.closePath(); F.fs(C.ink, null, 0);
      ctx.beginPath(); F.mv(0.458, -0.58); F.arc(0.5, -0.58, 0.042, 0.13, Math.PI, 2 * Math.PI, 10); ctx.closePath(); F.fs(C.charcoal, C.ink, OL);
      F.lines(function () { F.seg(0.5, -0.71, 0.5, -0.8); }, C.ink, OL * 1.2);
    } }
  };
  // building(ctx, x, y, size, {kind, quad}) — FLAT elevation (or a front mapped onto quad). See house() for solids.
  function building(ctx, x, y, size, opts) {
    opts = opts || {};
    var B = BUILD[opts.kind] || BUILD.brick, q = opts.quad, wallH;
    if (!q) {
      wallH = size / (1 + B.top); var wallW = wallH * B.aspect, top = y + size / 2 - wallH;
      q = [x - wallW / 2, top, x + wallW / 2, top, x + wallW / 2, top + wallH, x - wallW / 2, top + wallH];
    } else wallH = (Math.abs(q[7] - q[1]) + Math.abs(q[5] - q[3])) / 2;
    var F = Facade(ctx, homography(q), wallH);
    F._ctx = ctx; F.solid = !!opts.solid;
    var OL = Math.max(0.8, wallH * 0.011), TH = Math.max(0.5, wallH * 0.0055);
    ctx.save(); ctx.lineJoin = 'round'; ctx.lineCap = 'butt';
    B.draw(F, OL, TH);
    ctx.restore();
  }
  building.kinds = Object.keys(BUILD);
  building.aspect = function (k) { return (BUILD[k] || BUILD.brick).aspect; };

  // ======================================================================
  // SOLID BUILDINGS on the street camera.
  // World units: x across the street (road half-width = 1), z along it (same unit), h up.
  // cam.dz converts z to camera depth (default 2.2). Light from the upper left and ahead:
  // fronts on the right of the street are lit, fronts on the left in half tone, end walls
  // facing the viewer in shadow; cast shadows fall right and toward the viewer.
  // ======================================================================
  var LIGHT = [0.42, -0.34];
  function hull(pts) {
    pts.sort(function (a, b) { return a[0] - b[0] || a[1] - b[1]; });
    function cr(o, a, b) { return (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]); }
    var lo = [], up = [], i;
    for (i = 0; i < pts.length; i++) { while (lo.length >= 2 && cr(lo[lo.length - 2], lo[lo.length - 1], pts[i]) <= 0) lo.pop(); lo.push(pts[i]); }
    for (i = pts.length - 1; i >= 0; i--) { while (up.length >= 2 && cr(up[up.length - 2], up[up.length - 1], pts[i]) <= 0) up.pop(); up.push(pts[i]); }
    return lo.slice(0, -1).concat(up.slice(0, -1));
  }
  function Solid(ctx, cam, sd) {
    var dz = cam.dz || 2.2;
    var S = {
      p: function (x, z, h) { return cam.pt(sd * x, z / dz, h); },
      poly: function (a) {
        ctx.beginPath();
        for (var i = 0; i < a.length; i++) { var q = S.p(a[i][0], a[i][1], a[i][2]); if (i) ctx.lineTo(q[0], q[1]); else ctx.moveTo(q[0], q[1]); }
        ctx.closePath();
      },
      seg: function (a, b) { var p = S.p(a[0], a[1], a[2]), q = S.p(b[0], b[1], b[2]); ctx.moveTo(p[0], p[1]); ctx.lineTo(q[0], q[1]); },
      // fill a world polygon, then engrave it: shade 0 none, 1 half tone, 2 shadow
      face: function (a, fill, shade, lw, gap) {
        S.poly(a); FS(ctx, fill, C.ink, lw);
        if (!shade) return;
        ctx.save(); S.poly(a); ctx.clip();
        var x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
        for (var i = 0; i < a.length; i++) { var q = S.p(a[i][0], a[i][1], a[i][2]); x0 = Math.min(x0, q[0]); x1 = Math.max(x1, q[0]); y0 = Math.min(y0, q[1]); y1 = Math.max(y1, q[1]); }
        var g = gap || (shade === 2 ? 2.4 : 4), hgt = y1 - y0;
        ctx.beginPath();
        for (var x = x0 - hgt; x < x1; x += g) { ctx.moveTo(x, y1); ctx.lineTo(x + hgt, y0); }
        ctx.strokeStyle = shade === 2 ? 'rgba(43,33,24,0.5)' : 'rgba(43,33,24,0.28)'; ctx.lineWidth = Math.max(0.5, lw * 0.6); ctx.stroke();
        ctx.restore();
        S.poly(a); ctx.strokeStyle = C.ink; ctx.lineWidth = lw; ctx.stroke();
      }
    };
    return S;
  }
  // fill the current path with 45-degree hatching (no flat tone): bbox in screen px
  function hatchPath(ctx, x0, y0, x1, y1, gap, alpha, lw) {
    ctx.save(); ctx.clip();
    var h = y1 - y0; ctx.beginPath();
    for (var x = x0 - h; x < x1; x += gap) { ctx.moveTo(x, y1); ctx.lineTo(x + h, y0); }
    ctx.strokeStyle = 'rgba(43,33,24,' + alpha + ')'; ctx.lineWidth = lw || 0.8; ctx.stroke();
    ctx.restore();
  }
  function hullShadow(ctx, cam, hl) {
    var dz = cam.dz || 2.2, x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9, i;
    ctx.beginPath();
    for (i = 0; i < hl.length; i++) { var q = cam.pt(hl[i][0], hl[i][1] / dz, 0); if (i) ctx.lineTo(q[0], q[1]); else ctx.moveTo(q[0], q[1]); x0 = Math.min(x0, q[0]); x1 = Math.max(x1, q[0]); y0 = Math.min(y0, q[1]); y1 = Math.max(y1, q[1]); }
    ctx.closePath();
    hatchPath(ctx, x0, y0, x1, y1, 2.6, 0.42, 0.8);
  }
  function houseGeo(o) {
    var B = BUILD[o.kind] || BUILD.brick, rf = B.roof || { type: 'gable', R: 0.4 };
    var H = o.h || 1.6, fz = o.frontage || H * B.aspect, x0 = o.x0 != null ? o.x0 : 1.7, D = o.depth || Math.min(2.2, fz * 0.9);
    return { B: B, rf: rf, H: H, fz: fz, x0: x0, D: D, z0: o.z0 || 0, R: H * rf.R, xb: x0 + D, zF: (o.z0 || 0) + fz };
  }
  // ground shadow of a house (draw all shadows before the houses)
  function houseShadow(ctx, cam, o) {
    var g = houseGeo(o), sd = o.side < 0 ? -1 : 1, dz = cam.dz || 2.2, ht = g.H + g.R * 0.55, pts = [], i;
    var fp = [[g.x0, g.z0], [g.xb, g.z0], [g.xb, g.zF], [g.x0, g.zF]];
    for (i = 0; i < 4; i++) { var X = sd * fp[i][0], Z = fp[i][1]; pts.push([X, Z]); pts.push([X + LIGHT[0] * ht, Z + LIGHT[1] * ht]); }
    hullShadow(ctx, cam, hull(pts));
  }
  // house(ctx, cam, {kind, side:-1|1, x0 (front setback), z0 (near end), h (wall height), depth})
  function house(ctx, cam, o) {
    var g = houseGeo(o), sd = o.side < 0 ? -1 : 1, S = Solid(ctx, cam, sd), dz = cam.dz || 2.2;
    var H = g.H, R = g.R, x0 = g.x0, xb = g.xb, z0 = g.z0, zF = g.zF, fz = g.fz, D = g.D, xr = x0 + D / 2;
    var e = 0.1 * H, t = 0.045 * H, type = g.rf.type, i;
    var wallPx = H * cam.half * cam.s(z0 / dz), OL = Math.max(0.7, wallPx * 0.011), TH = Math.max(0.45, wallPx * 0.0055);
    var near = wallPx > 140 || !!o.simple, nC = near ? 1 : 0;
    var lit = sd > 0, frontShade = lit ? 0 : 1, slopeFill = lit && !near ? C.shingle : C.shingleDk, isBrick = !!g.B.brick;
    var cdz = H * 0.2, w1 = D * 0.27, w2 = D * 0.17, h1 = H * 0.7, h1s = H * 0.84, ctop = H + R + H * 0.26;
    function endStack(zf) {
      // a big exterior brick chimney on the gable end, stepped shoulders; zf = its outer face
      var zi = zf < z0 + 0.01 ? zf + cdz : zf - cdz, zo = zf;
      var front = [[xr - w1 / 2, zo, 0], [xr + w1 / 2, zo, 0], [xr + w1 / 2, zo, h1], [xr + w2 / 2, zo, h1s], [xr + w2 / 2, zo, ctop], [xr - w2 / 2, zo, ctop], [xr - w2 / 2, zo, h1s], [xr - w1 / 2, zo, h1]];
      S.face([[xr - w1 / 2, zo, 0], [xr - w1 / 2, zi, 0], [xr - w1 / 2, zi, h1], [xr - w1 / 2, zo, h1]], lit ? C.brick : C.brickDk, lit ? 0 : 1, TH);
      S.face([[xr - w1 / 2, zo, h1], [xr - w1 / 2, zi, h1], [xr - w2 / 2, zi, h1s], [xr - w2 / 2, zo, h1s]], C.brickDk, 0, TH);
      S.face([[xr - w2 / 2, zo, h1s], [xr - w2 / 2, zi, h1s], [xr - w2 / 2, zi, ctop], [xr - w2 / 2, zo, ctop]], lit ? C.brick : C.brickDk, lit ? 0 : 1, TH);
      S.face(front, C.brickDk, 2, TH);
      ctx.beginPath(); for (var hh = 0.12; hh < ctop; hh += H * 0.09) { var ww = hh < h1 ? w1 : w2; S.seg([xr - ww / 2, zo, hh], [xr + ww / 2, zo, hh]); }
      ctx.strokeStyle = 'rgba(30,12,8,0.35)'; ctx.lineWidth = TH; ctx.stroke();
      S.poly([[xr - w2 / 2 - 0.03, zo - 0.03, ctop], [xr + w2 / 2 + 0.03, zo - 0.03, ctop], [xr + w2 / 2 + 0.03, zi + 0.03, ctop], [xr - w2 / 2 - 0.03, zi + 0.03, ctop]]); ctx.fillStyle = C.ink; ctx.fill();
    }
    ctx.save(); ctx.lineJoin = 'round'; ctx.lineCap = 'butt';
    var k = type === 'front' ? R / (fz / 2) : R / (D / 2), He = H - e * k, zm = z0 + fz / 2;
    var xk = x0 + D * 0.2, hk = H + R * 0.66;
    function roofH(x, z) {
      if (type === 'front') return H + R * (1 - Math.abs(z - zm) / (fz / 2));
      var h = H + R * (1 - Math.abs(x - xr) / (D / 2));
      if (type === 'hip') h = Math.min(h, H + R * (1 - (z - z0) / (D / 2)), H + R * (1 - (zF - z) / (D / 2)));
      return h;
    }
    var zr0 = Math.min(z0 + D / 2, zm), zr1 = Math.max(zF - D / 2, zm);
    var ends = !!g.rf.ends && type !== 'front' && type !== 'hip';
    if (ends) endStack(zF + cdz);
    // 1. far / back slopes
    if (type === 'front') S.face([[x0 - e, zF + e, He], [xb + e, zF + e, He], [xb + e, zm, H + R], [x0 - e, zm, H + R]], C.shingleDk, 1, OL);
    else if (type === 'hip') S.face([[xb + e, z0 - e, He], [xb + e, zF + e, He], [xr, zr1, H + R], [xr, zr0, H + R]], C.shingleDk, 1, OL);
    else S.face([[xb + e, z0 - e, He], [xb + e, zF + e, He], [xr, zF + e, H + R], [xr, z0 - e, H + R]], C.shingleDk, 1, OL);
    // 2. near end wall, in shadow
    var end;
    if (type === 'gable') end = [[x0, z0, 0], [xb, z0, 0], [xb, z0, H], [xr, z0, H + R], [x0, z0, H]];
    else if (type === 'gambrel') end = [[x0, z0, 0], [xb, z0, 0], [xb, z0, H], [xb - D * 0.2, z0, hk], [xr, z0, H + R], [xk, z0, hk], [x0, z0, H]];
    else end = [[x0, z0, 0], [xb, z0, 0], [xb, z0, H], [x0, z0, H]];
    S.face(end, isBrick ? C.brickDk : C.wallShade, 2, OL, 2.2);
    ctx.beginPath(); S.seg([x0, z0, H * 0.065], [xb, z0, H * 0.065]); ctx.strokeStyle = C.ink; ctx.lineWidth = OL; ctx.stroke();
    // one or two sash windows on every end wall (casing, dark glass, pale sash bars)
    var ew = Math.min(D * 0.13, H * 0.16), eh = H * 0.24, wy0 = H * 0.5, ex = ends ? [x0 + D * 0.16, xb - D * 0.16 - ew] : [x0 + D * 0.24, xb - D * 0.24 - ew];
    for (i = 0; i < 2; i++) {
      var u0 = ex[i], u1 = u0 + ew, c0 = ew * 0.16;
      S.poly([[u0 - c0, z0, wy0 - c0], [u1 + c0, z0, wy0 - c0], [u1 + c0, z0, wy0 + eh + c0], [u0 - c0, z0, wy0 + eh + c0]]); FS(ctx, C.paperDk, C.ink, TH);
      S.poly([[u0, z0, wy0], [u1, z0, wy0], [u1, z0, wy0 + eh], [u0, z0, wy0 + eh]]); ctx.fillStyle = C.ink; ctx.fill();
      ctx.beginPath(); S.seg([(u0 + u1) / 2, z0, wy0], [(u0 + u1) / 2, z0, wy0 + eh]); S.seg([u0, z0, wy0 + eh / 2], [u1, z0, wy0 + eh / 2]);
      ctx.strokeStyle = C.paperDk; ctx.lineWidth = TH; ctx.stroke();
    }
    // 3. the street front, through the projective map (true proportions: frontage = h * aspect)
    var q = sd < 0
      ? [S.p(x0, z0, H), S.p(x0, zF, H), S.p(x0, zF, 0), S.p(x0, z0, 0)]
      : [S.p(x0, zF, H), S.p(x0, z0, H), S.p(x0, z0, 0), S.p(x0, zF, 0)];
    var Q = [q[0][0], q[0][1], q[1][0], q[1][1], q[2][0], q[2][1], q[3][0], q[3][1]];
    building(ctx, 0, 0, 0, { kind: o.kind, quad: Q, solid: true });
    if (frontShade) {
      var fr = type === 'front' ? [[x0, z0, 0], [x0, zF, 0], [x0, zF, H], [x0, zm, H + R], [x0, z0, H]] : [[x0, z0, 0], [x0, zF, 0], [x0, zF, H], [x0, z0, H]];
      ctx.save(); S.poly(fr); ctx.clip();
      var a = S.p(x0, z0, 0), b = S.p(x0, zF, H + R);
      ctx.beginPath();
      for (var yy = Math.min(a[1], b[1]); yy < Math.max(a[1], b[1]); yy += 3) { ctx.moveTo(Math.min(a[0], b[0]) - 4, yy); ctx.lineTo(Math.max(a[0], b[0]) + 4, yy + 2); }
      ctx.strokeStyle = 'rgba(43,33,24,0.14)'; ctx.lineWidth = 0.7; ctx.stroke();
      ctx.restore();
    }
    // 4. roof planes toward the street, with shingle courses
    function courses(eA, eB, rA, rB, n) {
      ctx.beginPath();
      for (var j = 1; j <= n; j++) {
        var f = j / (n + 1);
        S.seg([eA[0] + (rA[0] - eA[0]) * f, eA[1] + (rA[1] - eA[1]) * f, eA[2] + (rA[2] - eA[2]) * f], [eB[0] + (rB[0] - eB[0]) * f, eB[1] + (rB[1] - eB[1]) * f, eB[2] + (rB[2] - eB[2]) * f]);
      }
      ctx.strokeStyle = 'rgba(43,33,24,0.45)'; ctx.lineWidth = TH; ctx.stroke();
    }
    if (type === 'front') {
      var nl = [[x0 - e, z0 - e, He], [xb + e, z0 - e, He], [xb + e, zm, H + R], [x0 - e, zm, H + R]];
      S.face(nl, C.shingleDk, 1, OL); courses(nl[0], nl[1], nl[3], nl[2], near ? 1 : 4);
      ctx.beginPath(); S.seg([x0 - e, zm, H + R], [xb + e, zm, H + R]); ctx.strokeStyle = C.ink; ctx.lineWidth = OL * 1.5; ctx.stroke();
      // barge boards along the front gable, eave fascia on the near side
      S.poly([[x0 - e, z0 - e, He], [x0 - e, zm, H + R], [x0 - e, zm, H + R - t], [x0 - e, z0 - e, He - t]]); ctx.fillStyle = C.ink; ctx.fill();
      S.poly([[x0 - e, zm, H + R], [x0 - e, zF + e, He], [x0 - e, zF + e, He - t], [x0 - e, zm, H + R - t]]); ctx.fill();
      S.poly([[x0 - e, z0 - e, He], [xb + e, z0 - e, He], [xb + e, z0 - e, He - t], [x0 - e, z0 - e, He - t]]); ctx.fill();
    } else if (type === 'gambrel') {
      var hke = hk, lo = [[x0 - e, z0 - e, He], [x0 - e, zF + e, He], [xk, zF + e, hke], [xk, z0 - e, hke]];
      var hi = [[xk, z0 - e, hke], [xk, zF + e, hke], [xr, zF + e, H + R], [xr, z0 - e, H + R]];
      S.face(hi, slopeFill, 0, OL); courses(hi[0], hi[1], hi[3], hi[2], near ? 1 : 2);
      S.face(lo, slopeFill, 0, OL); courses(lo[0], lo[1], lo[3], lo[2], near ? 1 : 3);
      S.poly([[x0 - e, z0 - e, He], [xk, z0 - e, hke], [xr, z0 - e, H + R], [xr, z0 - e, H + R - t], [xk, z0 - e, hke - t], [x0 - e, z0 - e, He - t]]); ctx.fillStyle = C.ink; ctx.fill();
    } else {
      var fs = type === 'hip' ? [[x0 - e, z0 - e, He], [x0 - e, zF + e, He], [xr, zr1, H + R], [xr, zr0, H + R]] : [[x0 - e, z0 - e, He], [x0 - e, zF + e, He], [xr, zF + e, H + R], [xr, z0 - e, H + R]];
      S.face(fs, slopeFill, 0, OL); courses(fs[0], fs[1], fs[3], fs[2], near ? 1 : 4);
      if (type === 'hip') {
        var hip = [[x0 - e, z0 - e, He], [xb + e, z0 - e, He], [xr, zr0, H + R]];
        S.face(hip, C.shingleDk, 2, OL);
        S.poly([[x0 - e, z0 - e, He], [xb + e, z0 - e, He], [xb + e, z0 - e, He - t], [x0 - e, z0 - e, He - t]]); ctx.fillStyle = C.ink; ctx.fill();
      } else {
        S.poly([[x0 - e, z0 - e, He], [xr, z0 - e, H + R], [xr, z0 - e, H + R - t], [x0 - e, z0 - e, He - t]]); ctx.fillStyle = C.ink; ctx.fill();
        S.poly([[xr, z0 - e, H + R], [xb + e, z0 - e, He], [xb + e, z0 - e, He - t], [xr, z0 - e, H + R - t]]); ctx.fill();
      }
      ctx.beginPath(); S.seg([xr, type === 'hip' ? zr0 : z0 - e, H + R], [xr, type === 'hip' ? zr1 : zF + e, H + R]); ctx.strokeStyle = C.ink; ctx.lineWidth = OL * 1.5; ctx.stroke();
    }
    // front eave fascia (roof thickness)
    if (type !== 'front') { S.poly([[x0 - e, z0 - e, He], [x0 - e, zF + e, He], [x0 - e, zF + e, He - t], [x0 - e, z0 - e, He - t]]); ctx.fillStyle = C.ink; ctx.fill(); }
    // 5. dormers projecting from the front slope
    var dorm = g.rf.dorm || [];
    if (type !== 'front' && !near && !o.noDormers) for (i = 0; i < dorm.length; i++) {
      var zd = z0 + fz * dorm[i], wd = Math.min(0.42, fz * 0.14), z1 = zd - wd / 2, z2 = zd + wd / 2;
      var xd = type === 'gambrel' ? xk + 0.02 : x0 + D * 0.14, hb = roofH(xd, zd), hd = H * 0.24, rd = H * 0.1;
      var kk = type === 'gambrel' ? (H + R - hk) / (xr - xk) : k, xbk = xd + hd / kk;
      S.face([[xd, z1, hb], [xd, z1, hb + hd], [xbk, z1, hb + hd]], C.paper, 2, TH);
      S.face([[xd, z1, hb], [xd, z2, hb], [xd, z2, hb + hd], [xd, zd, hb + hd + rd], [xd, z1, hb + hd]], C.paper, frontShade, TH);
      S.poly([[xd, z1 + wd * 0.25, hb + hd * 0.15], [xd, z2 - wd * 0.25, hb + hd * 0.15], [xd, z2 - wd * 0.25, hb + hd * 0.85], [xd, z1 + wd * 0.25, hb + hd * 0.85]]); ctx.fillStyle = C.ink; ctx.fill();
      S.face([[xd - 0.04, z1 - 0.05, hb + hd - 0.02], [xd - 0.04, zd, hb + hd + rd], [xbk + rd / kk, zd, hb + hd + rd], [xbk, z1 - 0.05, hb + hd - 0.02]], C.shingleDk, 1, TH);
    }
    if (ends) endStack(z0 - cdz);
    // 6. chimneys with two faces and a cap
    var chim = ends ? [] : (g.rf.chim || []);
    for (i = 0; i < chim.length; i++) {
      var cw = H * 0.16, cd = H * 0.12, xc, zc;
      if (type === 'front') { xc = xb - cw; zc = zm; } else { xc = xr; zc = Math.max(zr0, Math.min(zr1, z0 + fz * chim[i])); if (type !== 'hip') zc = z0 + fz * chim[i]; }
      var xf = xc - cw / 2, xf2 = xc + cw / 2, zA = zc - cd / 2, zB = zc + cd / 2, top = H + R + H * 0.26;
      S.face([[xf, zA, roofH(xf, zA)], [xc, zA, roofH(xc, zA)], [xf2, zA, roofH(xf2, zA)], [xf2, zA, top], [xf, zA, top]], C.red, 2, TH);
      S.face([[xf, zA, roofH(xf, zA)], [xf, zB, roofH(xf, zB)], [xf, zB, top], [xf, zA, top]], lit ? C.red : C.redDk, 0, TH);
      S.poly([[xf - 0.03, zA - 0.03, top], [xf2 + 0.03, zA - 0.03, top], [xf2 + 0.03, zB + 0.03, top], [xf - 0.03, zB + 0.03, top]]); ctx.fillStyle = C.ink; ctx.fill();
      S.poly([[xf - 0.03, zA - 0.03, top], [xf2 + 0.03, zA - 0.03, top], [xf2 + 0.03, zA - 0.03, top - t], [xf - 0.03, zA - 0.03, top - t]]); ctx.fill();
    }
    ctx.restore();
  }
  // the public building at the street's end, facing the viewer: hipped roof receding, portico projecting
  function hall(ctx, cam, o) {
    o = o || {};
    var dz = cam.dz || 2.2, S = Solid(ctx, cam, 1), H = o.h || 1.5, w = H * BUILD.hall.aspect / 2, z0 = o.z0 || 8, Dp = o.depth || 2.2, R = H * 0.34, e = 0.1 * H, t = 0.045 * H;
    var wallPx = H * cam.half * cam.s(z0 / dz), OL = Math.max(0.6, wallPx * 0.011), TH = Math.max(0.4, wallPx * 0.0055), i;
    ctx.save(); ctx.lineJoin = 'round';
    // ground shadow (falls right and toward the viewer)
    var pts = [], ht = H + R * 0.5, fp = [[-w, z0], [w, z0], [w, z0 + Dp], [-w, z0 + Dp], [-w * 0.2, z0 - 0.5], [w * 0.2, z0 - 0.5]];
    for (i = 0; i < fp.length; i++) { pts.push(fp[i]); pts.push([fp[i][0] + LIGHT[0] * ht, fp[i][1] + LIGHT[1] * ht]); }
    hullShadow(ctx, cam, hull(pts));
    // hipped roof: back, side hips, front slope
    var He = H - e * R / (Dp / 2), zr = z0 + Dp / 2, xr = w - Dp / 2;
    S.face([[-w - e, z0 - e, He], [-xr, zr, H + R], [-w - e, z0 + Dp + e, He]], C.red, 0, OL);
    S.face([[w + e, z0 - e, He], [xr, zr, H + R], [w + e, z0 + Dp + e, He]], C.redDk, 2, OL);
    // front wall
    var a = S.p(-w, z0, H), b = S.p(w, z0, H), c = S.p(w, z0, 0), d = S.p(-w, z0, 0);
    building(ctx, 0, 0, 0, { kind: 'hall', quad: [a[0], a[1], b[0], b[1], c[0], c[1], d[0], d[1]], solid: true });
    var fsl = [[-w - e, z0 - e, He], [w + e, z0 - e, He], [xr, zr, H + R], [-xr, zr, H + R]];
    S.face(fsl, C.redDk, 0, OL);
    ctx.beginPath();
    for (i = 1; i <= 3; i++) { var f = i / 4; S.seg([-w - e + (w + e - xr) * f, z0 - e + (zr - z0 + e) * f, He + (H + R - He) * f], [w + e - (w + e - xr) * f, z0 - e + (zr - z0 + e) * f, He + (H + R - He) * f]); }
    ctx.strokeStyle = 'rgba(43,33,24,0.45)'; ctx.lineWidth = TH; ctx.stroke();
    S.poly([[-w - e, z0 - e, He], [w + e, z0 - e, He], [w + e, z0 - e, He - t], [-w - e, z0 - e, He - t]]); ctx.fillStyle = C.ink; ctx.fill();
    ctx.beginPath(); S.seg([-xr, zr, H + R], [xr, zr, H + R]); ctx.strokeStyle = C.ink; ctx.lineWidth = OL * 1.5; ctx.stroke();
    // chimneys
    for (i = -1; i <= 1; i += 2) {
      var cx = i * w * 0.7, cw = 0.12, top = H + R + 0.3;
      S.face([[cx - cw, zr - cw, H + R * 0.6], [cx + cw, zr - cw, H + R * 0.6], [cx + cw, zr - cw, top], [cx - cw, zr - cw, top]], C.red, i > 0 ? 2 : 0, TH);
      S.poly([[cx - cw - 0.03, zr - cw - 0.03, top], [cx + cw + 0.03, zr - cw - 0.03, top], [cx + cw + 0.03, zr + cw, top], [cx - cw - 0.03, zr + cw, top]]); ctx.fillStyle = C.ink; ctx.fill();
    }
    // cupola on the ridge: base, drum with an arched opening, dome, finial
    var cb = 0.26, cz = zr, ch0 = H + R - 0.05;
    S.face([[-cb, cz - cb, ch0], [cb, cz - cb, ch0], [cb, cz - cb, ch0 + 0.22], [-cb, cz - cb, ch0 + 0.22]], C.paper, 0, TH);
    S.face([[cb, cz - cb, ch0], [cb, cz + cb, ch0], [cb, cz + cb, ch0 + 0.22], [cb, cz - cb, ch0 + 0.22]], C.paper, 2, TH);
    var cd2 = 0.18, h1 = ch0 + 0.22, h2 = h1 + 0.38;
    S.face([[-cd2, cz - cd2, h1], [cd2, cz - cd2, h1], [cd2, cz - cd2, h2], [-cd2, cz - cd2, h2]], C.paper, 0, TH);
    S.face([[cd2, cz - cd2, h1], [cd2, cz + cd2, h1], [cd2, cz + cd2, h2], [cd2, cz - cd2, h2]], C.paper, 2, TH);
    S.poly([[-0.06, cz - cd2, h1 + 0.05], [0.06, cz - cd2, h1 + 0.05], [0.06, cz - cd2, h2 - 0.1], [-0.06, cz - cd2, h2 - 0.1]]); ctx.fillStyle = C.ink; ctx.fill();
    ctx.beginPath();
    for (i = 0; i <= 10; i++) { var aa = Math.PI * i / 10, pp = S.p(-Math.cos(aa) * (cd2 + 0.03), cz - cd2, h2 + Math.sin(aa) * 0.24); if (i) ctx.lineTo(pp[0], pp[1]); else ctx.moveTo(pp[0], pp[1]); }
    ctx.closePath(); FS(ctx, C.charcoal, C.ink, TH);
    ctx.beginPath(); S.seg([0, cz - cd2, h2 + 0.24], [0, cz - cd2, h2 + 0.42]); ctx.strokeStyle = C.ink; ctx.lineWidth = OL; ctx.stroke();
    // portico projecting toward the street: steps, columns, pediment, two roof slopes
    var pw = w * 0.2, pd = 0.42, ph = H * 0.62, pr = H * 0.18, zp = z0 - pd;
    S.face([[-pw - 0.12, zp - 0.14, 0], [pw + 0.12, zp - 0.14, 0], [pw + 0.12, zp - 0.14, 0.06], [-pw - 0.12, zp - 0.14, 0.06]], C.paper, 0, TH);
    S.face([[-pw - 0.12, zp - 0.14, 0.06], [pw + 0.12, zp - 0.14, 0.06], [pw + 0.12, z0, 0.06], [-pw - 0.12, z0, 0.06]], C.paperDk, 0, TH);
    // the portico's shadow on the front wall, to its right
    S.poly([[pw, z0, 0.06], [pw + pd * 1.2, z0, 0.06], [pw + pd * 1.2, z0, ph], [pw, z0, ph + pr]]);
    var sa = S.p(pw, z0, 0), sb = S.p(pw + pd * 1.2, z0, ph + pr); hatchPath(ctx, sa[0] - 2, sb[1] - 2, sb[0] + 2, sa[1] + 2, 2.2, 0.5, 0.7);
    ctx.beginPath();
    for (i = 0; i < 4; i++) { var cxx = -pw + 0.05 + i * (2 * pw - 0.1) / 3; S.seg([cxx, zp, 0.06], [cxx, zp, ph]); }
    ctx.strokeStyle = C.ink; ctx.lineWidth = Math.max(1, wallPx * 0.028); ctx.stroke();
    ctx.beginPath();
    for (i = 0; i < 4; i++) { var cx2 = -pw + 0.05 + i * (2 * pw - 0.1) / 3; S.seg([cx2 - 0.012, zp, 0.08], [cx2 - 0.012, zp, ph - 0.02]); }
    ctx.strokeStyle = C.paper; ctx.lineWidth = Math.max(0.4, wallPx * 0.008); ctx.stroke();
    S.face([[-pw, zp, ph - 0.1], [pw, zp, ph - 0.1], [pw, zp, ph], [-pw, zp, ph]], C.paper, 0, TH);
    S.face([[-pw - 0.04, zp - 0.02, ph], [pw + 0.04, zp - 0.02, ph], [0, zp - 0.02, ph + pr]], C.paper, 0, TH);
    S.face([[-pw - 0.04, zp - 0.02, ph], [0, zp - 0.02, ph + pr], [0, z0, ph + pr], [-pw - 0.04, z0, ph]], C.red, 0, TH);
    S.face([[0, zp - 0.02, ph + pr], [pw + 0.04, zp - 0.02, ph], [pw + 0.04, z0, ph], [0, z0, ph + pr]], C.redDk, 2, TH);
    ctx.restore();
  }
  // a street tree: crown shaded on the lower right, shadow cast right and toward the viewer
  function tree(ctx, cam, X, z, r) {
    var dz = cam.dz || 2.2, b = cam.pt(X, z / dz, 0), c = cam.pt(X, z / dz, r * 1.7), R = r * cam.half * b[2], sh = cam.pt(X + LIGHT[0] * r * 1.7, (z + LIGHT[1] * r * 1.7) / dz, 0);
    ctx.save();
    hShadow(ctx, sh[0], sh[1], R * 1.1, R * 0.32, 1.5);
    L(ctx, b[0], b[1], c[0], c[1], C.ink, Math.max(1, R * 0.16));
    ctx.beginPath();
    for (var i = 0; i <= 28; i++) { var a = i / 28 * TAU, rr = R * (i % 2 ? 0.86 : 1); ctx.lineTo(c[0] + Math.cos(a) * rr, c[1] - R * 0.3 + Math.sin(a) * rr * 0.92); }
    ctx.closePath(); FS(ctx, C.wallShade, C.ink, Math.max(0.8, R * 0.06));
    ctx.save(); ctx.clip();
    ctx.beginPath();
    var gp = Math.max(1.8, R * 0.11);
    for (var y = -R * 2; y < R * 2; y += gp) { ctx.moveTo(c[0] - R * 1.2, c[1] + y + R * 1.2); ctx.lineTo(c[0] + R * 1.2, c[1] + y - R * 1.2); }
    ctx.strokeStyle = 'rgba(43,33,24,0.35)'; ctx.lineWidth = Math.max(0.6, R * 0.035); ctx.stroke();
    ctx.beginPath();
    for (y = -R * 2; y < R * 2; y += gp) { ctx.moveTo(c[0] - R * 0.1, c[1] + y + R * 1.2); ctx.lineTo(c[0] + R * 1.6, c[1] + y - R * 0.6); }
    ctx.strokeStyle = 'rgba(43,33,24,0.45)'; ctx.lineWidth = Math.max(0.6, R * 0.04); ctx.stroke();
    ctx.restore(); ctx.restore();
  }
  // a white picket fence along x (abs) from zA to zB on one side of the street
  function fence(ctx, cam, side, x, zA, zB) {
    var sd = side < 0 ? -1 : 1, S = Solid(ctx, cam, sd), dz = cam.dz || 2.2, hgt = 0.34, step = 0.13;
    ctx.save();
    ctx.beginPath(); S.seg([x, zA, hgt * 0.35], [x, zB, hgt * 0.35]); S.seg([x, zA, hgt * 0.8], [x, zB, hgt * 0.8]);
    ctx.strokeStyle = C.ink; ctx.lineWidth = 0.8; ctx.stroke();
    for (var z = zA; z <= zB; z += step) {
      var w = step * 0.42, s = cam.s(z / dz);
      S.poly([[x, z, 0], [x, z + w, 0], [x, z + w, hgt], [x, z + w / 2, hgt + 0.05], [x, z, hgt]]);
      FS(ctx, C.paper, C.ink, Math.max(0.5, 1.2 * s));
    }
    ctx.restore();
  }

  // ======================================================================
  // GROUNDS
  // ======================================================================
  function streetCam(w, h, o) {
    o = o || {};
    var cam = { w: w, h: h, hy: o.hy != null ? o.hy : h * 0.34, vx: o.vx != null ? o.vx : w / 2, y0: o.y0 != null ? o.y0 : h, half: o.half || w * 0.44, D: o.D || 1, dz: o.dz || 2.2 };
    cam.s = function (d) { return cam.D / (cam.D + Math.max(d, -0.9 * cam.D)); };
    cam.pt = function (xw, d, hh) { var s = cam.s(d); return [cam.vx + xw * cam.half * s, cam.hy + (cam.y0 - cam.hy) * s - (hh || 0) * cam.half * s, s]; };
    cam.depthAtY = function (y) { var s = (y - cam.hy) / (cam.y0 - cam.hy); return cam.D / s - cam.D; };
    return cam;
  }
  // street(ctx, x, y, w, {h, cam, scroll, far}) — x, y = top-left of the view
  function street(ctx, x, y, w, opts) {
    opts = opts || {};
    var h = opts.h || w * 2, cam = opts.cam || streetCam(w, h, opts), sc = opts.scroll || 0, far = opts.far || 30;
    var i, p, q, a, b;
    ctx.save(); ctx.translate(x, y); ctx.lineCap = 'round';
    function poly(pts) { ctx.beginPath(); for (var j = 0; j < pts.length; j++) { var pp = cam.pt(pts[j][0], pts[j][1], pts[j][2]); if (j) ctx.lineTo(pp[0], pp[1]); else ctx.moveTo(pp[0], pp[1]); } ctx.closePath(); }
    var r = rng(7);
    // engraved sky: sparse horizontal strokes, denser toward the horizon
    ctx.beginPath();
    for (i = 0; i < 26; i++) {
      var sy = cam.hy - 8 - Math.pow(r(), 1.8) * cam.hy * 0.55, sx = r() * w, sl = 12 + r() * 40;
      ctx.moveTo(sx, sy); ctx.lineTo(sx + sl, sy);
    }
    ctx.strokeStyle = 'rgba(43,33,24,0.13)'; ctx.lineWidth = 0.8; ctx.stroke();
    // distant tree crowns behind the town
    for (i = 0; i < 9; i++) {
      var cx = (i + 0.3 + r() * 0.4) / 9 * w, cr = 7 + r() * 9, cyy = cam.hy - cr * 0.6;
      ctx.beginPath();
      for (var kk = 0; kk <= 14; kk++) { var aa = Math.PI + kk / 14 * Math.PI, rr = cr * (kk % 2 ? 0.88 : 1); ctx.lineTo(cx + Math.cos(aa) * rr, cyy + Math.sin(aa) * rr * 1.1); }
      ctx.lineTo(cx + cr, cam.hy); ctx.lineTo(cx - cr, cam.hy); ctx.closePath();
      FS(ctx, C.paperDk, 'rgba(43,33,24,0.6)', 0.8);
      ctx.beginPath(); for (kk = 0; kk < 4; kk++) { var hy2 = cyy - cr * 0.3 + kk * cr * 0.28; ctx.moveTo(cx + cr * 0.1, hy2); ctx.lineTo(cx + cr * 0.75, hy2 + 2); }
      ctx.strokeStyle = 'rgba(43,33,24,0.35)'; ctx.lineWidth = 0.7; ctx.stroke();
    }
    // far tree line on the horizon
    ctx.beginPath(); ctx.moveTo(0, cam.hy);
    for (var tx = 0; tx <= w; tx += 6) ctx.lineTo(tx, cam.hy - 4 - r() * 7);
    ctx.lineTo(w, cam.hy); ctx.closePath(); FS(ctx, C.paperDk, 'rgba(43,33,24,0.55)', 0.8);
    ctx.beginPath(); for (i = 0; i < 4; i++) { ctx.moveTo(0, cam.hy - 1.5 - i * 2); ctx.lineTo(w, cam.hy - 1.5 - i * 2); }
    ctx.strokeStyle = 'rgba(43,33,24,0.12)'; ctx.lineWidth = 0.7; ctx.stroke();
    L(ctx, 0, cam.hy, w, cam.hy, C.ink, 1);
    // ground beyond the verges
    ctx.fillStyle = C.paper; ctx.fillRect(0, cam.hy + 0.5, w, h - cam.hy);
    // verges
    poly([[-1.62, -0.3], [-1.04, -0.3], [-1.04, far], [-1.62, far]]); ctx.fillStyle = C.verge; ctx.fill();
    poly([[1.04, -0.3], [1.62, -0.3], [1.62, far], [1.04, far]]); ctx.fill();
    // road
    poly([[-1.04, -0.3], [1.04, -0.3], [1.04, far], [-1.04, far]]); ctx.fillStyle = C.earth; ctx.fill();
    // ruts: tapered by perspective for free
    var ruts = [-0.5, -0.36, 0.36, 0.5];
    ctx.fillStyle = 'rgba(43,33,24,0.16)';
    for (i = 0; i < 4; i++) { poly([[ruts[i] - 0.03, -0.3], [ruts[i] + 0.03, -0.3], [ruts[i] + 0.03, far], [ruts[i] - 0.03, far]]); ctx.fill(); }
    // crown of the road: a few long faint strokes
    ctx.beginPath();
    for (i = 0; i < 3; i++) { a = cam.pt(-0.1 + i * 0.1, -0.3); b = cam.pt(-0.1 + i * 0.1, far); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); }
    ctx.strokeStyle = 'rgba(43,33,24,0.06)'; ctx.lineWidth = 1; ctx.stroke();
    // clods and stones (scroll with the march)
    var step = 0.18, i0 = Math.floor(sc / step);
    for (i = i0; i < i0 + 90; i++) {
      var d = i * step - sc; if (d < -0.3) continue; if (d > 14) break;
      var xw = (hash(i) * 2 - 1) * 0.96;
      p = cam.pt(xw, d); var len = 0.05 * cam.half * p[2] * (0.5 + hash(i + 9));
      ctx.beginPath(); ctx.moveTo(p[0] - len, p[1]); ctx.quadraticCurveTo(p[0], p[1] - len * 0.35, p[0] + len, p[1]);
      ctx.strokeStyle = 'rgba(43,33,24,0.42)'; ctx.lineWidth = Math.max(0.5, 1.6 * p[2]); ctx.stroke();
    }
    // road edges
    ctx.beginPath(); a = cam.pt(-1.04, -0.3); b = cam.pt(-1.04, far); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]);
    a = cam.pt(1.04, -0.3); b = cam.pt(1.04, far); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]);
    ctx.strokeStyle = 'rgba(43,33,24,0.75)'; ctx.lineWidth = 1.2; ctx.stroke();
    // grass tufts on the verges
    ctx.beginPath();
    for (i = i0; i < i0 + 120; i++) {
      d = i * step * 0.7 - sc; if (d < -0.3) continue; if (d > 10) break;
      for (var sd = -1; sd <= 1; sd += 2) {
        xw = sd * (1.1 + hash(i * 3 + sd) * 0.45);
        p = cam.pt(xw, d); var th = 0.045 * cam.half * p[2];
        ctx.moveTo(p[0] - th * 0.45, p[1] - th * 0.7); ctx.quadraticCurveTo(p[0] - th * 0.1, p[1] - th * 0.2, p[0], p[1]);
        ctx.quadraticCurveTo(p[0] + th * 0.05, p[1] - th * 0.6, p[0] + th * 0.15, p[1] - th);
        ctx.moveTo(p[0] + th * 0.1, p[1]); ctx.quadraticCurveTo(p[0] + th * 0.3, p[1] - th * 0.3, p[0] + th * 0.55, p[1] - th * 0.55);
      }
    }
    ctx.strokeStyle = 'rgba(43,74,46,0.4)'; ctx.lineWidth = 0.7; ctx.stroke();
    // fences along the outer verge
    if (opts.fence !== false) {
      for (sd = -1; sd <= 1; sd += 2) {
        ctx.beginPath();
        for (var hh = 0; hh < 2; hh++) { a = cam.pt(sd * 1.6, -0.3, 0.05 + hh * 0.07); b = cam.pt(sd * 1.6, far, 0.05 + hh * 0.07); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); }
        ctx.strokeStyle = C.ink; ctx.lineWidth = 0.9; ctx.stroke();
        var ps = 0.35, j0 = Math.floor(sc / ps);
        for (i = j0; i < j0 + 60; i++) {
          d = i * ps - sc; if (d < -0.3) continue; if (d > 12) break;
          a = cam.pt(sd * 1.6, d, 0); b = cam.pt(sd * 1.6, d, 0.15);
          L(ctx, a[0], a[1], b[0], b[1], C.ink, Math.max(0.7, 2.6 * a[2]));
        }
      }
    }
    ctx.restore();
    return cam;
  }

  // field(ctx, x, y, w, {h, lanes:[cx..], laneW}) — the flat battle ground
  function field(ctx, x, y, w, opts) {
    opts = opts || {};
    var h = opts.h || w * 1.5, lanes = opts.lanes || [w / 6, w / 2, w * 5 / 6], lw = opts.laneW || w * 0.28, i;
    ctx.save(); ctx.translate(x, y);
    var r = rng(opts.seed || 3);
    for (i = 0; i < lanes.length; i++) {
      var l = lanes[i] - lw / 2;
      ctx.fillStyle = 'rgba(122,85,18,0.07)'; ctx.fillRect(l, 0, lw, h);
      ctx.beginPath();
      for (var k = 0; k < h / 9; k++) { var yy = r() * h, xx = l + 4 + r() * (lw - 8), ln = 3 + r() * 5; ctx.moveTo(xx, yy); ctx.lineTo(xx + ln, yy); }
      ctx.strokeStyle = 'rgba(43,33,24,0.10)'; ctx.lineWidth = 1; ctx.stroke();
      ctx.setLineDash([2, 5]);
      L(ctx, l, 0, l, h, 'rgba(43,33,24,0.32)', 1); L(ctx, l + lw, 0, l + lw, h, 'rgba(43,33,24,0.32)', 1);
      ctx.setLineDash([]);
    }
    // tufts between the lanes
    ctx.beginPath();
    for (i = 0; i + 1 < lanes.length; i++) {
      var g0 = lanes[i] + lw / 2, g1 = lanes[i + 1] - lw / 2;
      for (k = 0; k < h / 40; k++) {
        var tx = g0 + 3 + r() * Math.max(1, g1 - g0 - 6), ty = r() * h;
        ctx.moveTo(tx - 2.2, ty - 2); ctx.quadraticCurveTo(tx - 0.6, ty - 0.6, tx, ty); ctx.lineTo(tx + 0.4, ty - 3);
        ctx.moveTo(tx + 0.6, ty); ctx.quadraticCurveTo(tx + 1.4, ty - 1, tx + 2.4, ty - 1.6);
      }
    }
    ctx.strokeStyle = 'rgba(43,74,46,0.26)'; ctx.lineWidth = 0.7; ctx.stroke();
    ctx.restore();
  }

  // paper(ctx, x, y, w, {h, seed, vignette}) — cached texture, one drawImage per frame
  var paperCache = {};
  function paper(ctx, x, y, w, opts) {
    opts = opts || {};
    var h = opts.h || w, dpr = opts.dpr || FP_ART.dpr || 1, key = w + 'x' + h + '@' + dpr + (opts.vignette === false ? 'n' : 'v') + (opts.seed || 1);
    var c = paperCache[key];
    if (!c) {
      c = document.createElement('canvas'); c.width = Math.ceil(w * dpr); c.height = Math.ceil(h * dpr);
      var g = c.getContext('2d'); g.scale(dpr, dpr);
      g.fillStyle = C.paper; g.fillRect(0, 0, w, h);
      var r = rng(opts.seed || 1), n = Math.floor(w * h / 260), i;
      g.lineCap = 'round';
      for (i = 0; i < n; i++) {
        var px = r() * w, py = r() * h, a = r() * Math.PI, l = 2 + r() * 7;
        g.strokeStyle = r() < 0.7 ? 'rgba(43,33,24,0.045)' : 'rgba(255,250,235,0.5)';
        g.lineWidth = 0.6 + r() * 0.6;
        g.beginPath(); g.moveTo(px, py); g.lineTo(px + Math.cos(a) * l, py + Math.sin(a) * l); g.stroke();
      }
      for (i = 0; i < n / 6; i++) { g.fillStyle = 'rgba(122,85,18,' + (0.05 + r() * 0.08) + ')'; g.fillRect(r() * w, r() * h, 1, 1); }
      if (opts.vignette !== false) {
        for (i = 0; i < 18; i++) {
          g.strokeStyle = 'rgba(92,62,30,0.014)'; g.lineWidth = 6 + i * 2.2;
          g.strokeRect(0, 0, w, h);
        }
      }
      paperCache[key] = c;
    }
    ctx.drawImage(c, x, y, w, h);
  }

  // fog over a hidden column: size = width; opts.h height, opts.q draws "?"
  function fog(ctx, x, y, size, opts) {
    opts = opts || {};
    var w = size, h = opts.h || size * 0.55, t = opts.t || 0, i, r = rng(opts.seed || 11);
    var blobs = [];
    for (i = 0; i < 9; i++) {
      var a = i / 9 * TAU, bx = Math.cos(a) * w * 0.36, by = Math.sin(a) * h * 0.3;
      blobs.push([bx + Math.sin(t + i) * 2, by, h * (0.26 + r() * 0.12)]);
    }
    blobs.push([0, 0, h * 0.4]);
    ctx.save(); ctx.translate(x, y);
    ctx.beginPath(); for (i = 0; i < blobs.length; i++) { ctx.moveTo(blobs[i][0] + blobs[i][2], blobs[i][1]); ctx.arc(blobs[i][0], blobs[i][1], blobs[i][2], 0, TAU); }
    ctx.strokeStyle = 'rgba(43,33,24,0.7)'; ctx.lineWidth = 2.2; ctx.stroke();
    ctx.fillStyle = C.fog; ctx.fill();
    ctx.beginPath();
    for (i = 0; i < 4; i++) { var yy = -h * 0.24 + i * h * 0.16, x0 = -w * 0.34 + (i % 2) * w * 0.08; ctx.moveTo(x0, yy); ctx.lineTo(x0 + w * 0.5, yy); }
    ctx.setLineDash([6, 4]); ctx.strokeStyle = 'rgba(43,33,24,0.3)'; ctx.lineWidth = 1; ctx.stroke(); ctx.setLineDash([]);
    if (opts.q) {
      ctx.font = Math.round(h * 0.55) + 'px ' + FONT; ctx.fillStyle = C.ink; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('?', 0, h * 0.02);
    }
    ctx.restore();
  }

  // ======================================================================
  // EFFECTS (t = 0..1 age)
  // ======================================================================
  function puffs(ctx, list, lw, fill) {
    ctx.beginPath(); for (var i = 0; i < list.length; i++) { ctx.moveTo(list[i][0] + list[i][2], list[i][1]); ctx.arc(list[i][0], list[i][1], list[i][2], 0, TAU); }
    ctx.strokeStyle = C.ink; ctx.lineWidth = lw; ctx.stroke(); ctx.fillStyle = fill; ctx.fill();
  }
  // scroll cloud: overlapping lobes merged by stroke-then-fill, a curl on top, the underside hatched (45 degrees)
  function cloud(ctx, list, lw, alpha) {
    var x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9, i;
    for (i = 0; i < list.length; i++) { x0 = Math.min(x0, list[i][0] - list[i][2]); x1 = Math.max(x1, list[i][0] + list[i][2]); y0 = Math.min(y0, list[i][1] - list[i][2]); y1 = Math.max(y1, list[i][1] + list[i][2]); }
    ctx.beginPath(); for (i = 0; i < list.length; i++) { ctx.moveTo(list[i][0] + list[i][2], list[i][1]); ctx.arc(list[i][0], list[i][1], list[i][2], 0, TAU); }
    ctx.strokeStyle = C.ink; ctx.lineWidth = lw; ctx.stroke(); ctx.fillStyle = '#F5EDDA'; ctx.fill();
    ctx.save();
    ctx.beginPath(); for (i = 0; i < list.length; i++) { ctx.moveTo(list[i][0] + list[i][2], list[i][1]); ctx.arc(list[i][0], list[i][1], list[i][2], 0, TAU); } ctx.clip();
    ctx.beginPath(); ctx.rect(x0, y0 + (y1 - y0) * 0.55, x1 - x0, (y1 - y0) * 0.45); ctx.clip();
    var h = y1 - y0, gap = Math.max(1.8, lw * 2.4);
    ctx.beginPath(); for (var x = x0 - h; x < x1; x += gap) { ctx.moveTo(x, y1); ctx.lineTo(x + h, y0); }
    ctx.strokeStyle = 'rgba(43,33,24,' + (0.5 * alpha) + ')'; ctx.lineWidth = Math.max(0.5, lw * 0.6); ctx.stroke();
    ctx.restore();
    // scroll curls on the two largest lobes
    for (i = 0; i < Math.min(2, list.length); i++) {
      var q = list[i]; ctx.beginPath(); ctx.arc(q[0] + q[2] * 0.1, q[1] - q[2] * 0.1, q[2] * 0.45, Math.PI * 0.9, Math.PI * 2.1);
      ctx.arc(q[0] + q[2] * 0.25, q[1] - q[2] * 0.05, q[2] * 0.2, Math.PI * 2.1, Math.PI * 3.2);
      ctx.strokeStyle = 'rgba(43,33,24,0.55)'; ctx.lineWidth = Math.max(0.5, lw * 0.7); ctx.stroke();
    }
  }
  function smoke(ctx, x, y, size, opts) {
    opts = opts || {};
    var t = opts.t != null ? opts.t : 0.3, r = size / 2 * (0.55 + t * 0.6), sd = opts.seed || 1;
    ctx.save(); ctx.globalAlpha *= 1 - t * t;
    var list = [[x, y - t * r * 0.4, r * 0.6]];
    for (var i = 0; i < 4; i++) { var a = hash(sd + i) * TAU; list.push([x + Math.cos(a) * r * 0.6, y + Math.sin(a) * r * 0.35 - t * r * 0.4, r * (0.36 + hash(sd + i + 5) * 0.18)]); }
    cloud(ctx, list, Math.max(0.8, size * 0.05), 1);
    ctx.restore();
  }
  // a merged bank of smoke along a firing line: x, y = centre, size = width, opts.h = depth, opts.t = age
  function smokeBank(ctx, x, y, size, opts) {
    opts = opts || {};
    var w = size, h = opts.h || size * 0.22, t = opts.t != null ? opts.t : 0.3, sd = opts.seed || 7, n = Math.max(3, Math.round(w / (h * 0.9))), list = [], i;
    ctx.save(); ctx.globalAlpha *= 1 - t * t * 0.7;
    for (i = 0; i < n; i++) {
      var f = n === 1 ? 0.5 : i / (n - 1), rr = h * (0.5 + hash(sd + i) * 0.3) * (0.8 + t * 0.4);
      list.push([x - w / 2 + f * w, y + (hash(sd + i * 3) - 0.5) * h * 0.4 - t * h * 0.3, rr]);
      if (i % 2) list.push([x - w / 2 + f * w + h * 0.3, y - h * 0.35 - t * h * 0.3, rr * 0.7]);
    }
    list.sort(function (a, b) { return b[2] - a[2]; });
    cloud(ctx, list, Math.max(0.8, h * 0.06), 1);
    ctx.restore();
  }
  // musket-ball tracer: a short pale dash with a dark edge, for the instant of a volley. size = length (4-6 px)
  function tracer(ctx, x, y, size, opts) {
    opts = opts || {};
    var dx = opts.dx != null ? opts.dx : 0, dy = opts.dy != null ? opts.dy : -1, l = Math.sqrt(dx * dx + dy * dy) || 1, h = size / 2;
    dx /= l; dy /= l;
    ctx.save(); ctx.lineCap = 'round';
    L(ctx, x - dx * h, y - dy * h, x + dx * h, y + dy * h, C.ink, Math.max(2.2, size * 0.42));
    L(ctx, x - dx * h * 0.8, y - dy * h * 0.8, x + dx * h * 0.7, y + dy * h * 0.7, '#FBF5E6', Math.max(1, size * 0.2));
    ctx.restore();
  }
  // a cannon ball striking the ground and bouncing: hatched skid mark behind, dust kicked up at the impact
  function strike(ctx, x, y, size, opts) {
    opts = opts || {};
    var t = opts.t != null ? opts.t : 0.2, dx = opts.dx != null ? opts.dx : 0, dy = opts.dy != null ? opts.dy : -1, l = Math.sqrt(dx * dx + dy * dy) || 1;
    dx /= l; dy /= l;
    var nx = -dy, ny = dx, len = size * 1.3, w = size * 0.16;
    ctx.save();
    ctx.beginPath(); ctx.moveTo(x + nx * w, y + ny * w); ctx.lineTo(x - dx * len, y - dy * len); ctx.lineTo(x - nx * w, y - ny * w); ctx.closePath();
    var bx0 = Math.min(x, x - dx * len) - w, bx1 = Math.max(x, x - dx * len) + w, by0 = Math.min(y, y - dy * len) - w, by1 = Math.max(y, y - dy * len) + w;
    ctx.globalAlpha *= 1 - t * 0.5;
    hatchPath(ctx, bx0, by0, bx1, by1, Math.max(1.6, size * 0.1), 0.6, Math.max(0.6, size * 0.04));
    ctx.beginPath(); ctx.moveTo(x + nx * w, y + ny * w); ctx.lineTo(x - dx * len, y - dy * len); ctx.lineTo(x - nx * w, y - ny * w);
    ctx.strokeStyle = 'rgba(43,33,24,0.55)'; ctx.lineWidth = Math.max(0.6, size * 0.04); ctx.stroke();
    ctx.restore();
    dust(ctx, x + dx * size * 0.1, y - size * 0.15, size * (0.7 + t * 0.4), { t: t, seed: opts.seed || 5 });
    ctx.save(); ctx.globalAlpha *= 1 - t; ctx.fillStyle = C.ink;
    for (var i = 0; i < 4; i++) { var a = -Math.PI / 2 + (hash(i + (opts.seed || 5)) - 0.5) * 2.2, r = size * (0.35 + t * 0.6) * (0.6 + hash(i + 9) * 0.5); ctx.fillRect(x + Math.cos(a) * r, y + Math.sin(a) * r * 0.7, Math.max(1, size * 0.06), Math.max(1, size * 0.06)); }
    ctx.restore();
  }
  // a large cannon muzzle blast with a ring of smoke; as t goes 0..1 the flash dies and the ring grows into a bank
  function cannonBlast(ctx, x, y, size, opts) {
    opts = opts || {};
    var ang = opts.angle != null ? opts.angle : -Math.PI / 2, t = opts.t != null ? opts.t : 0, sd = opts.seed || 13;
    var ca = Math.cos(ang), sa = Math.sin(ang), list = [], i, R = size * (0.32 + t * 0.42);
    for (i = 0; i < 8; i++) {
      var a = i / 8 * TAU, ex = Math.cos(a) * R * (1.25 + 0.2 * Math.cos(a)), ey = Math.sin(a) * R * 0.75;
      list.push([x + ex * ca - ey * sa + ca * size * 0.25 * t, y + ex * sa + ey * ca + sa * size * 0.25 * t, size * (0.15 + t * 0.2) * (0.8 + hash(sd + i) * 0.4)]);
    }
    list.sort(function (p, q) { return q[2] - p[2]; });
    ctx.save(); ctx.globalAlpha *= 1 - t * t * 0.4;
    cloud(ctx, list, Math.max(0.8, size * 0.03), 1);
    ctx.restore();
    if (t < 0.7) {
      var k = 1 - t / 0.7;
      ctx.save(); ctx.lineJoin = 'round';
      blastShape(ctx, x + ca * size * 0.2, y + sa * size * 0.2, size * 0.42 * (0.6 + k * 0.4), ang); FS(ctx, C.ochre, C.ink, Math.max(0.8, size * 0.03));
      blastShape(ctx, x + ca * size * 0.12, y + sa * size * 0.12, size * 0.2 * (0.6 + k * 0.4), ang); ctx.fillStyle = '#FBF5E6'; ctx.fill();
      ctx.restore();
    }
  }
  // the ground shadow of a cannon ball in flight: h = height above the ground 0..1 (smaller and fainter when high)
  function ballShadow(ctx, x, y, size, opts) {
    opts = opts || {};
    var h = Math.max(0, Math.min(1, opts.h != null ? opts.h : 0.3)), k = 1 - h * 0.45;
    ctx.save(); ctx.globalAlpha *= 1 - h * 0.4;
    hShadow(ctx, x, y, size * 0.6 * k, size * 0.22 * k, Math.max(0.5, size * 0.03));
    E(ctx, x, y, size * 0.6 * k, size * 0.22 * k); ctx.strokeStyle = 'rgba(43,33,24,0.35)'; ctx.lineWidth = 0.6; ctx.stroke();
    ctx.restore();
  }
  function ball(ctx, x, y, size, opts) {
    opts = opts || {};
    var dx = opts.dx != null ? opts.dx : 0, dy = opts.dy != null ? opts.dy : -1, l = Math.sqrt(dx * dx + dy * dy) || 1, r = size / 2;
    dx /= l; dy /= l;
    var nx = -dy, ny = dx;
    ctx.save(); ctx.lineCap = 'round';
    for (var i = -1; i <= 1; i++) {
      var tl = size * (i ? 1.6 : 2.6);
      L(ctx, x - dx * r * 1.4 + nx * i * r * 0.55, y - dy * r * 1.4 + ny * i * r * 0.55, x - dx * (r + tl) + nx * i * r * 0.55, y - dy * (r + tl) + ny * i * r * 0.55, 'rgba(43,33,24,0.55)', Math.max(0.7, size * 0.1));
    }
    O(ctx, x, y, r); ctx.fillStyle = C.ink; ctx.fill();
    O(ctx, x - r * 0.3, y - r * 0.3, r * 0.28); ctx.fillStyle = C.paper; ctx.fill();
    ctx.restore();
  }
  function blast(ctx, x, y, size, opts) {
    opts = opts || {};
    var ang = opts.angle != null ? opts.angle : -Math.PI / 2;
    ctx.save(); ctx.lineJoin = 'round';
    blastShape(ctx, x, y, size / 2, ang); FS(ctx, C.ochre, C.ink, Math.max(0.8, size * 0.05));
    blastShape(ctx, x - Math.cos(ang) * size * 0.08, y - Math.sin(ang) * size * 0.08, size * 0.24, ang); ctx.fillStyle = C.paper; ctx.fill();
    ctx.restore();
  }
  function hit(ctx, x, y, size, opts) {
    opts = opts || {};
    var t = opts.t != null ? opts.t : 0.3, r0 = size * (0.15 + t * 0.25), r1 = size * (0.32 + t * 0.2);
    ctx.save(); ctx.globalAlpha *= 1 - t; ctx.lineCap = 'round';
    ctx.beginPath();
    for (var i = 0; i < 7; i++) { var a = i / 7 * TAU + 0.3; ctx.moveTo(x + Math.cos(a) * r0, y + Math.sin(a) * r0); ctx.lineTo(x + Math.cos(a) * r1, y + Math.sin(a) * r1); }
    ctx.strokeStyle = C.ink; ctx.lineWidth = Math.max(1, size * 0.08); ctx.stroke();
    O(ctx, x, y, r0 * 0.6); ctx.fillStyle = C.ochre; ctx.fill();
    ctx.restore();
  }
  function dust(ctx, x, y, size, opts) {
    opts = opts || {};
    var t = opts.t != null ? opts.t : 0.3, r = size / 2 * (0.6 + t * 0.5), sd = opts.seed || 3;
    ctx.save(); ctx.globalAlpha *= (1 - t) * 0.9;
    var list = [];
    for (var i = 0; i < 4; i++) list.push([x + (hash(sd + i) - 0.5) * r * 1.6, y + (hash(sd + i + 3) - 0.5) * r * 0.5, r * (0.3 + hash(sd + i + 7) * 0.2)]);
    cloud(ctx, list, Math.max(0.6, size * 0.035), 0.8);
    ctx.fillStyle = 'rgba(122,85,18,0.5)';
    for (i = 0; i < 6; i++) ctx.fillRect(x + (hash(sd + i * 2) - 0.5) * r * 2, y + (hash(sd + i * 5) - 0.5) * r * 0.8, 1, 1);
    ctx.restore();
  }

  var FP_ART = {
    COLORS: C, FONT: FONT, FONT_SC: FONT_SC, TYPE_COLOR: TYPE_COLOR,
    dpr: (typeof window !== 'undefined' && window.devicePixelRatio) || 1,
    POSES: POSES, lodForSize: lodForSize, lodForCount: lodForCount, LOD_SIZE: LOD_SIZE, SPACING: SPACING,
    // figures (direct, uncached)
    HAT: HAT,
    infantry: function (ctx, x, y, size, opts) { drawFigure('inf', ctx, x, y, size, opts); },
    cavalry: function (ctx, x, y, size, opts) { drawFigure('cav', ctx, x, y, size, opts); },
    cannon: function (ctx, x, y, size, opts) { drawFigure('gun', ctx, x, y, size, opts); },
    figure: function (ctx, x, y, size, opts) { drawFigure((opts && opts.type) || 'inf', ctx, x, y, size, opts); },
    // cached
    sprite: drawSprite,
    sprites: { get: spriteFor, prewarm: prewarm, clear: function () { cache = {}; cacheN = 0; }, count: function () { return cacheN; } },
    icon: icon, seal: seal, outnumbered: outnumbered, star: star, flag: flag, arrow: arrow,
    signboard: signboard, doorway: doorway, roadChip: roadChip, board: function (ctx, x, y, size, opts) { opts = opts || {}; board(ctx, x, y, size, size * 0.6, opts.type, opts.n); },
    building: building, homography: homography, house: house, houseShadow: houseShadow, hall: hall, tree: tree, fence: fence, LIGHT: LIGHT,
    streetCam: streetCam, street: street, field: field, paper: paper, fog: fog,
    smoke: smoke, smokeBank: smokeBank, ball: ball, tracer: tracer, strike: strike, cannonBlast: cannonBlast, ballShadow: ballShadow, blast: blast, hit: hit, dust: dust
  };
  root.FP_ART = FP_ART;
})(typeof window !== 'undefined' ? window : this);
