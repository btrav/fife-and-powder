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
    earth: '#E3D1A9', hair: '#5E4632', brick: '#B5664E', brickDk: '#84432F', shingle: '#8C7D69', shingleDk: '#6E6152', wallShade: '#A79A80', verge: '#E0DAB2', muted: '#6B5E4E', fog: '#E2D9C3',
    // campaign themes (v7): snow, fieldstone, logs, weathered boards, powder grey water
    snow: '#F7F5EE', snowLt: '#E4E5E1', snowDk: '#C9CCC8', stone: '#C4BDAE', stoneDk: '#8F887B', log: '#94734C', logDk: '#6A5136',
    board: '#A2957F', boardDk: '#7D7262', powder: '#B9BDB9', water: '#C3C8C6', rust: '#A4512F', rustDk: '#7E3A22', leaf: '#C99A3A'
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
    // campaign themes: material of the end wall and stacks, snow on the roof (defaults = Williamsburg)
    var MT = MATS[g.B.mat] || null, CM = MATS[g.B.chimMat] || null, snowy = !!o.snow;
    var chL = CM ? CM.lit : C.brick, chD = CM ? CM.dk : C.brickDk, rchL = CM ? CM.lit : C.red, rchD = CM ? CM.dk : C.redDk;
    var roofD = snowy ? C.snowDk : C.shingleDk;
    if (snowy) slopeFill = lit && !near ? C.snow : C.snowLt;
    var cdz = H * 0.2, w1 = D * 0.27, w2 = D * 0.17, h1 = H * 0.7, h1s = H * 0.84, ctop = H + R + H * 0.26;
    function endStack(zf) {
      // a big exterior brick chimney on the gable end, stepped shoulders; zf = its outer face
      var zi = zf < z0 + 0.01 ? zf + cdz : zf - cdz, zo = zf;
      var front = [[xr - w1 / 2, zo, 0], [xr + w1 / 2, zo, 0], [xr + w1 / 2, zo, h1], [xr + w2 / 2, zo, h1s], [xr + w2 / 2, zo, ctop], [xr - w2 / 2, zo, ctop], [xr - w2 / 2, zo, h1s], [xr - w1 / 2, zo, h1]];
      S.face([[xr - w1 / 2, zo, 0], [xr - w1 / 2, zi, 0], [xr - w1 / 2, zi, h1], [xr - w1 / 2, zo, h1]], lit ? chL : chD, lit ? 0 : 1, TH);
      S.face([[xr - w1 / 2, zo, h1], [xr - w1 / 2, zi, h1], [xr - w2 / 2, zi, h1s], [xr - w2 / 2, zo, h1s]], chD, 0, TH);
      S.face([[xr - w2 / 2, zo, h1s], [xr - w2 / 2, zi, h1s], [xr - w2 / 2, zi, ctop], [xr - w2 / 2, zo, ctop]], lit ? chL : chD, lit ? 0 : 1, TH);
      S.face(front, chD, 2, TH);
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
    if (type === 'front') S.face([[x0 - e, zF + e, He], [xb + e, zF + e, He], [xb + e, zm, H + R], [x0 - e, zm, H + R]], roofD, 1, OL);
    else if (type === 'hip') S.face([[xb + e, z0 - e, He], [xb + e, zF + e, He], [xr, zr1, H + R], [xr, zr0, H + R]], roofD, 1, OL);
    else S.face([[xb + e, z0 - e, He], [xb + e, zF + e, He], [xr, zF + e, H + R], [xr, z0 - e, H + R]], roofD, 1, OL);
    // 2. near end wall, in shadow
    var end;
    if (type === 'gable') end = [[x0, z0, 0], [xb, z0, 0], [xb, z0, H], [xr, z0, H + R], [x0, z0, H]];
    else if (type === 'gambrel') end = [[x0, z0, 0], [xb, z0, 0], [xb, z0, H], [xb - D * 0.2, z0, hk], [xr, z0, H + R], [xk, z0, hk], [x0, z0, H]];
    else end = [[x0, z0, 0], [xb, z0, 0], [xb, z0, H], [x0, z0, H]];
    S.face(end, MT ? MT.dk : isBrick ? C.brickDk : C.wallShade, 2, OL, 2.2);
    ctx.beginPath(); S.seg([x0, z0, H * 0.065], [xb, z0, H * 0.065]); ctx.strokeStyle = C.ink; ctx.lineWidth = OL; ctx.stroke();
    // one or two sash windows on every end wall (casing, dark glass, pale sash bars)
    var ew = Math.min(D * 0.13, H * 0.16), eh = H * 0.24, wy0 = H * 0.5, ex = ends ? [x0 + D * 0.16, xb - D * 0.16 - ew] : [x0 + D * 0.24, xb - D * 0.24 - ew];
    var nEW = g.B.endWin != null ? g.B.endWin : 2;
    if (nEW === 1) ex = [xr - ew / 2];
    for (i = 0; i < nEW; i++) {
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
      ctx.strokeStyle = snowy ? 'rgba(43,33,24,0.2)' : 'rgba(43,33,24,0.45)'; ctx.lineWidth = TH; ctx.stroke();
    }
    if (snowy) { var courses0 = courses; courses = function (eA, eB, rA, rB, n) { courses0(eA, eB, rA, rB, 1); }; }
    if (type === 'front') {
      var nl = [[x0 - e, z0 - e, He], [xb + e, z0 - e, He], [xb + e, zm, H + R], [x0 - e, zm, H + R]];
      S.face(nl, roofD, 1, OL); courses(nl[0], nl[1], nl[3], nl[2], near ? 1 : 4);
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
        S.face(hip, roofD, 2, OL);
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
      S.face([[xd - 0.04, z1 - 0.05, hb + hd - 0.02], [xd - 0.04, zd, hb + hd + rd], [xbk + rd / kk, zd, hb + hd + rd], [xbk, z1 - 0.05, hb + hd - 0.02]], snowy ? C.snow : C.shingleDk, 1, TH);
    }
    if (ends) endStack(z0 - cdz);
    // 6. chimneys with two faces and a cap
    var chim = ends ? [] : (g.rf.chim || []);
    for (i = 0; i < chim.length; i++) {
      var cw = H * 0.16, cd = H * 0.12, xc, zc;
      if (type === 'front') { xc = xb - cw; zc = zm; } else { xc = xr; zc = Math.max(zr0, Math.min(zr1, z0 + fz * chim[i])); if (type !== 'hip') zc = z0 + fz * chim[i]; }
      var xf = xc - cw / 2, xf2 = xc + cw / 2, zA = zc - cd / 2, zB = zc + cd / 2, top = H + R + H * 0.26;
      S.face([[xf, zA, roofH(xf, zA)], [xc, zA, roofH(xc, zA)], [xf2, zA, roofH(xf2, zA)], [xf2, zA, top], [xf, zA, top]], rchL, 2, TH);
      S.face([[xf, zA, roofH(xf, zA)], [xf, zB, roofH(xf, zB)], [xf, zB, top], [xf, zA, top]], lit ? rchL : rchD, 0, TH);
      S.poly([[xf - 0.03, zA - 0.03, top], [xf2 + 0.03, zA - 0.03, top], [xf2 + 0.03, zB + 0.03, top], [xf - 0.03, zB + 0.03, top]]); ctx.fillStyle = C.ink; ctx.fill();
      S.poly([[xf - 0.03, zA - 0.03, top], [xf2 + 0.03, zA - 0.03, top], [xf2 + 0.03, zA - 0.03, top - t], [xf - 0.03, zA - 0.03, top - t]]); ctx.fill();
    }
    ctx.restore();
  }
  // the public building at the street's end, facing the viewer: hipped roof receding, portico projecting
  function hall(ctx, cam, o) {
    o = o || {};
    if (themeOf(o.theme)) return endPiece(ctx, cam, o, themeOf(o.theme));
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
  function tree(ctx, cam, X, z, r, opts) {
    if (opts && opts.kind && opts.kind !== 'elm') return treeT(ctx, cam, X, z, r, opts);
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
  function fence(ctx, cam, side, x, zA, zB, opts) {
    if (opts && opts.kind === 'rail') return railFence(ctx, cam, side, x, zA, zB, opts);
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
    if (themeOf(opts.theme)) return streetT(ctx, x, y, w, opts, themeOf(opts.theme));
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
    if (themeOf(opts.theme)) return fieldT(ctx, x, y, w, opts, themeOf(opts.theme));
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
    var PT = themeOf(opts.theme), h = opts.h || w, dpr = opts.dpr || FP_ART.dpr || 1, key = w + 'x' + h + '@' + dpr + (opts.vignette === false ? 'n' : 'v') + (opts.seed || 1) + (PT ? PT.id : '');
    var c = paperCache[key];
    if (!c) {
      c = document.createElement('canvas'); c.width = Math.ceil(w * dpr); c.height = Math.ceil(h * dpr);
      var g = c.getContext('2d'); g.scale(dpr, dpr);
      g.fillStyle = PT ? PT.paper : C.paper; g.fillRect(0, 0, w, h);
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


  // ======================================================================
  // CAMPAIGN THEMES (v7). Every backdrop function takes opts.theme; with no theme (or 'williamsburg')
  // the old drawing runs untouched. See ART-DIRECTION.md, "Campaign themes".
  // ======================================================================
  var THEMES = {
    williamsburg: { id: 'williamsburg', name: 'Williamsburg', years: '1775', paper: C.paper, ground: C.paper, road: C.earth, verge: C.verge },
    boston: { id: 'boston', name: 'Boston', years: '1775-76', paper: '#E9E6DC', ground: '#E6E3D7', road: '#D5D0C3', verge: '#DCD9C9', snowFrom: 4,
      snowPaper: '#ECEDE8', kinds: ['btall', 'bclap', 'btall', 'shop', 'bgamb'], tree: 'elm', fence: null, field: 'rgba(70,90,110,0.06)' },
    trenton: { id: 'trenton', name: 'Trenton', years: '1776-77', paper: '#E8EAE6', ground: C.snow, road: '#EEEDE6', verge: '#F3F2EC', snow: true,
      kinds: ['stone', 'frame', 'stone', 'clap'], tree: 'bare', fence: 'rail', field: 'rgba(70,90,110,0.07)' },
    saratoga: { id: 'saratoga', name: 'Saratoga', years: '1777', paper: '#F3E3C4', ground: '#EEDDBA', road: '#DCC49B', verge: '#E0D3A6',
      kinds: ['cabin', 'barn'], tree: 'autumn', fence: 'rail', field: 'rgba(122,85,18,0.08)' }
  };
  function themeOf(id) {
    if (!id) return null;
    var T = typeof id === 'string' ? THEMES[id] : id;
    return T && T.id !== 'williamsburg' ? T : null;
  }
  function snowAt(T, o) {
    if (!T) return false;
    if (o && o.snow != null) return !!o.snow;
    return !!T.snow || (T.snowFrom != null && o && o.stage != null && o.stage >= T.snowFrom);
  }
  var MATS = {
    stone: { lit: C.stone, dk: C.stoneDk },
    log: { lit: C.log, dk: C.logDk },
    board: { lit: C.board, dk: C.boardDk },
    brick: { lit: C.brick, dk: C.brickDk },
    frame: { lit: C.paper, dk: C.wallShade }
  };
  // fieldstone: irregular coursed rubble, paler quoins at the corners
  function stoneWall(F, OL, TH) {
    F.rect(0, 0, 1, 1); F.fs(C.stone, null, 0);
    var r = rng(5), v = 0.03, row = 0;
    F.lines(function () {
      while (v < 0.93) {
        var hgt = 0.06 + r() * 0.035; F.seg(0, v, 1, v);
        for (var u = (row % 2) * 0.04 + r() * 0.05; u < 1; u += 0.07 + r() * 0.06) F.seg(u, v, u + (r() - 0.5) * 0.01, Math.min(0.93, v + hgt));
        v += hgt; row++;
      }
    }, 'rgba(43,33,24,0.38)', TH);
    for (var q = 0; q < 6; q++) {
      var v0 = 0.04 + q * 0.15, wq = q % 2 ? 0.05 : 0.08;
      F.rect(0, v0, wq, v0 + 0.13); F.fs('#D8D2C4', 'rgba(43,33,24,0.5)', TH);
      F.rect(1 - wq, v0, 1, v0 + 0.13); F.fs('#D8D2C4', 'rgba(43,33,24,0.5)', TH);
    }
    F.lines(function () { hatchH(F, 0, 1, 0.004, 0.07, 4); }, 'rgba(43,33,24,0.6)', TH);
  }
  // squared logs with pale chinking, notched corners
  function logWall(F, OL, TH) {
    F.rect(0, 0, 1, 1); F.fs(C.log, null, 0);
    F.lines(function () { for (var v = 0.1; v < 0.93; v += 0.1) F.seg(0, v, 1, v); }, '#E3D3B0', Math.max(TH, OL * 0.9));
    F.lines(function () { for (var v = 0.05; v < 0.93; v += 0.1) F.seg(0.03, v + 0.02, 0.97, v + 0.02); }, 'rgba(43,33,24,0.35)', TH);
    F.lines(function () { for (var v = 0; v < 0.93; v += 0.1) { F.seg(0, v + 0.01, 0.035, v + 0.09); F.seg(1, v + 0.01, 0.965, v + 0.09); } }, C.ink, TH);
  }
  // weathered vertical boards with battens
  function boardWall(F, OL, TH) {
    F.rect(0, 0, 1, 1); F.fs(C.board, null, 0);
    F.lines(function () { for (var u = 0.035; u < 1; u += 0.035) F.seg(u, 0.02, u, 0.95); }, 'rgba(43,33,24,0.32)', TH);
    F.lines(function () { hatchH(F, 0, 1, 0.004, 0.06, 3); }, 'rgba(43,33,24,0.6)', TH);
  }
  function stringCourse(F, v, TH) { F.rect(0, v, 1, v + 0.018); F.fs('#E6D9BE', 'rgba(43,33,24,0.5)', TH); }
  var BUILD_T = {
    // Boston: tall narrow town houses, three storeys of three bays, end stacks; clapboard with ridge stacks
    btall: { aspect: 0.62, top: 0.6, brick: true, roof: { type: 'gable', R: 0.36, ends: true, dorm: [0.5] }, draw: function (F, OL, TH) {
      brickWall(F, OL, TH);
      var cols = [0.12, 0.43, 0.74], i;
      stringCourse(F, 0.3, TH); stringCourse(F, 0.6, TH);
      for (i = 0; i < 3; i++) { win(F, cols[i], 0.07, cols[i] + 0.14, 0.24, OL, TH); win(F, cols[i], 0.37, cols[i] + 0.14, 0.54, OL, TH); }
      win(F, cols[0], 0.68, cols[0] + 0.14, 0.86, OL, TH); win(F, cols[2], 0.68, cols[2] + 0.14, 0.86, OL, TH);
      door(F, 0.43, 0.69, 0.57, 0.935, OL, TH, true);
      foundation(F, OL, TH);
      F.rect(0, 0, 1, 1); F.fs(null, C.ink, OL);
    } },
    bclap: { aspect: 0.78, top: 0.6, roof: { type: 'gable', R: 0.42, chim: [0.22, 0.78], dorm: [0.5] }, draw: function (F, OL, TH) {
      clapWall(F, OL, TH);
      var cols = [0.1, 0.43, 0.76], i;
      for (i = 0; i < 3; i++) { win(F, cols[i], 0.08, cols[i] + 0.14, 0.26, OL, TH, false); win(F, cols[i], 0.38, cols[i] + 0.14, 0.56, OL, TH, false); }
      win(F, cols[1], 0.68, cols[1] + 0.14, 0.86, OL, TH, false); win(F, cols[2], 0.68, cols[2] + 0.14, 0.86, OL, TH, false);
      door(F, 0.1, 0.66, 0.24, 0.935, OL, TH, false);
      foundation(F, OL, TH);
      F.rect(0, 0, 1, 1); F.fs(null, C.ink, OL);
      F.lines(function () { F.seg(0.02, 0, 0.02, 0.935); F.seg(0.98, 0, 0.98, 0.935); }, C.ink, TH);
    } },
    bgamb: { aspect: 0.95, top: 0.6, roof: { type: 'gambrel', R: 0.5, chim: [0.25, 0.75], dorm: [0.5] }, draw: function (F, OL, TH) {
      clapWall(F, OL, TH);
      var cols = [0.08, 0.31, 0.6, 0.83], i;
      for (i = 0; i < 4; i++) win(F, cols[i], 0.14, cols[i] + 0.1, 0.38, OL, TH, false);
      win(F, 0.08, 0.54, 0.18, 0.8, OL, TH, false); win(F, 0.83, 0.54, 0.93, 0.8, OL, TH, false);
      // a shop front: a bow of small panes and a hanging board
      F.rect(0.26, 0.52, 0.52, 0.86); F.fs(C.ink, C.ink, OL);
      F.lines(function () { for (var u = 0.26 + 0.052; u < 0.52; u += 0.052) F.seg(u, 0.52, u, 0.86); for (var v = 0.6; v < 0.86; v += 0.085) F.seg(0.26, v, 0.52, v); }, C.paper, TH);
      door(F, 0.6, 0.54, 0.72, 0.935, OL, TH, false);
      foundation(F, OL, TH);
      F.rect(0, 0, 1, 1); F.fs(null, C.ink, OL);
    } },
    // Trenton: fieldstone houses with stone end stacks, 1.5-storey frame houses
    stone: { aspect: 1.25, top: 0.6, mat: 'stone', chimMat: 'stone', roof: { type: 'gable', R: 0.5, ends: true, dorm: [0.5] }, draw: function (F, OL, TH) {
      stoneWall(F, OL, TH);
      var cols = [0.12, 0.44, 0.76], i;
      for (i = 0; i < 3; i++) win(F, cols[i], 0.16, cols[i] + 0.12, 0.4, OL, TH);
      win(F, cols[0], 0.55, cols[0] + 0.12, 0.8, OL, TH); win(F, cols[2], 0.55, cols[2] + 0.12, 0.8, OL, TH);
      door(F, 0.445, 0.58, 0.555, 0.935, OL, TH, false);
      F.poly([0.42, 0.56, 0.58, 0.56, 0.6, 0.52, 0.4, 0.52]); F.fs(C.stoneDk, C.ink, TH);
      foundation(F, OL, TH);
      F.rect(0, 0, 1, 1); F.fs(null, C.ink, OL);
    } },
    frame: { aspect: 1.2, top: 0.7, roof: { type: 'gable', R: 0.6, chim: [0.5], dorm: [0.25, 0.75] }, draw: function (F, OL, TH) {
      clapWall(F, OL, TH);
      var w2 = [0.1, 0.3, 0.64, 0.82], i;
      for (i = 0; i < 4; i++) { win(F, w2[i], 0.3, w2[i] + 0.1, 0.62, OL, TH, false); shutters(F, w2[i], 0.3, w2[i] + 0.1, 0.62, OL); }
      door(F, 0.46, 0.4, 0.56, 0.935, OL, TH, false);
      foundation(F, OL, TH);
      F.rect(0, 0, 1, 1); F.fs(null, C.ink, OL);
      F.lines(function () { F.seg(0.02, 0, 0.02, 0.935); F.seg(0.98, 0, 0.98, 0.935); }, C.ink, TH);
    } },
    // Saratoga: a log cabin with a fieldstone stack; an English barn with its doors on the long side
    cabin: { aspect: 1.35, top: 0.6, mat: 'log', chimMat: 'stone', endWin: 1, roof: { type: 'gable', R: 0.5, ends: true }, draw: function (F, OL, TH) {
      logWall(F, OL, TH);
      win(F, 0.16, 0.3, 0.3, 0.58, OL, TH, false);
      win(F, 0.7, 0.3, 0.84, 0.58, OL, TH, false);
      F.rect(0.42, 0.3, 0.58, 0.95); F.fs(C.boardDk, C.ink, OL);
      F.lines(function () { F.seg(0.47, 0.32, 0.47, 0.95); F.seg(0.53, 0.32, 0.53, 0.95); F.seg(0.42, 0.45, 0.58, 0.45); F.seg(0.42, 0.8, 0.58, 0.8); }, C.ink, TH);
      F.rect(0, 0, 1, 1); F.fs(null, C.ink, OL);
    } },
    barn: { aspect: 1.8, top: 0.8, mat: 'board', endWin: 0, roof: { type: 'gable', R: 0.75 }, draw: function (F, OL, TH) {
      boardWall(F, OL, TH);
      F.rect(0.36, 0.18, 0.64, 1); F.fs(C.boardDk, C.ink, OL);
      F.lines(function () { F.seg(0.5, 0.18, 0.5, 1); F.seg(0.36, 0.18, 0.5, 1); F.seg(0.5, 0.18, 0.36, 1); F.seg(0.5, 0.18, 0.64, 1); F.seg(0.64, 0.18, 0.5, 1); }, 'rgba(43,33,24,0.7)', TH * 1.4);
      F.rect(0.34, 0.15, 0.66, 0.18); F.fs(C.ink, null, 0);
      F.rect(0.12, 0.3, 0.2, 0.42); F.fs(C.ink, null, 0);
      F.rect(0.8, 0.3, 0.88, 0.42); F.fs(C.ink, null, 0);
      F.rect(0, 0, 1, 1); F.fs(null, C.ink, OL);
    } }
  };
  for (var bk in BUILD_T) BUILD[bk] = BUILD_T[bk];
  building.themeKinds = Object.keys(BUILD_T);

  // ---------- themed trees: bare winter trees, autumn hardwoods, dark pines ----------
  function bareBranches(ctx, x, y, len, ang, w, depth, r) {
    var x1 = x + Math.cos(ang) * len, y1 = y + Math.sin(ang) * len;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x1, y1); ctx.lineWidth = Math.max(0.5, w); ctx.stroke();
    if (depth <= 0) return;
    var n = 2 + (r() < 0.35 ? 1 : 0);
    for (var i = 0; i < n; i++) {
      var a = ang + (i - (n - 1) / 2) * (0.42 + r() * 0.25) + (r() - 0.5) * 0.2;
      bareBranches(ctx, x1, y1, len * (0.62 + r() * 0.18), a, w * 0.62, depth - 1, r);
    }
  }
  function treeT(ctx, cam, X, z, r, opts) {
    if (X8T[opts.kind]) return X8T[opts.kind](ctx, cam, X, z, r, opts);
    var dz = cam.dz || 2.2, kind = opts.kind, b = cam.pt(X, z / dz, 0), R = r * cam.half * b[2], sd = Math.round((X * 37 + z * 101) * 10);
    var rr = rng(sd > 0 ? sd : -sd + 3), sh = cam.pt(X + LIGHT[0] * r * 2.2, (z + LIGHT[1] * r * 2.2) / dz, 0), i;
    ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    if (kind === 'bare') {
      if (!opts.noShadow) hShadow(ctx, sh[0], sh[1], R * 0.9, R * 0.25, 1.5);
      var top = cam.pt(X, z / dz, r * 1.25);
      ctx.strokeStyle = C.ink;
      L(ctx, b[0], b[1], top[0], top[1], C.ink, Math.max(1, R * 0.16));
      ctx.strokeStyle = 'rgba(43,33,24,0.85)';
      var n = 4;
      for (i = 0; i < n; i++) bareBranches(ctx, top[0], top[1] + R * 0.1 * i, R * (0.55 + rr() * 0.2), -Math.PI / 2 + (i - (n - 1) / 2) * 0.55 + (rr() - 0.5) * 0.2, R * 0.1, R > 30 ? 3 : 2, rr);
    } else if (kind === 'pine') {
      if (!opts.noShadow) hShadow(ctx, sh[0], sh[1], R * 0.8, R * 0.22, 1.5);
      var base = cam.pt(X, z / dz, r * 0.5), apex = cam.pt(X, z / dz, r * 3.6), tiers = 4;
      L(ctx, b[0], b[1], base[0], base[1], C.ink, Math.max(1, R * 0.14));
      for (i = 0; i < tiers; i++) {
        var f0 = i / tiers, f1 = (i + 1.35) / tiers, y0 = base[1] + (apex[1] - base[1]) * f0, y1 = base[1] + (apex[1] - base[1]) * Math.min(1, f1), hw = R * 0.62 * (1 - f0 * 0.75);
        P(ctx, [b[0] - hw, y0, b[0] - hw * 0.2, y0 - (y0 - y1) * 0.15, b[0], y1, b[0] + hw * 0.2, y0 - (y0 - y1) * 0.15, b[0] + hw, y0]);
        FS(ctx, C.green, C.ink, Math.max(0.7, R * 0.04));
        ctx.beginPath(); for (var k = 0; k < 3; k++) { ctx.moveTo(b[0] + hw * (0.1 + k * 0.22), y0 - 1); ctx.lineTo(b[0] + hw * (0.05 + k * 0.12), y0 - (y0 - y1) * 0.45); }
        ctx.strokeStyle = 'rgba(241,230,207,0.35)'; ctx.lineWidth = Math.max(0.5, R * 0.025); ctx.stroke();
      }
    } else {
      // autumn hardwood: a tall trunk and a high crown of ochre or rust, hatched on the lower right
      if (!opts.noShadow) hShadow(ctx, sh[0], sh[1], R * 1.1, R * 0.3, 1.5);
      var vt = (sd >>> 0) % 4, hc = (opts.crownH || 2.6) * [1, 1.35, 0.85, 1.15][vt], c = cam.pt(X, z / dz, r * hc), near = R > 70;
      var sx = [0.95, 0.68, 1.2, 0.8][vt], sy = [1.05, 1.45, 0.78, 1.0][vt];
      var fill = opts.fill || (rr() < 0.5 ? C.leaf : C.rust);
      if (near) fill = fill === C.leaf ? C.ochre : C.rustDk;
      L(ctx, b[0], b[1], c[0], c[1] + R * 0.3, C.ink, Math.max(1.2, R * 0.15));
      L(ctx, c[0], c[1] + R * 0.5, c[0] - R * 0.45, c[1] - R * 0.1, C.ink, Math.max(0.8, R * 0.06));
      L(ctx, c[0], c[1] + R * 0.6, c[0] + R * 0.5, c[1] + R * 0.05, C.ink, Math.max(0.8, R * 0.06));
      ctx.beginPath();
      for (i = 0; i <= 30; i++) {
        var a = i / 30 * TAU, q = R * (i % 2 ? 0.84 : 1) * (1 + 0.12 * Math.sin(a * 3 + sd));
        // vt 3: two stacked lobes (a tall maple); others: round, tall oval (hickory), broad spreading oak
        if (vt === 3) q *= 1 - 0.22 * Math.max(0, Math.cos(2 * a + Math.PI));
        ctx.lineTo(c[0] + Math.cos(a) * q * sx, c[1] - R * 0.25 + Math.sin(a) * q * sy);
      }
      ctx.closePath(); FS(ctx, fill, C.ink, Math.max(0.8, R * 0.05));
      ctx.save(); ctx.clip();
      var gp = Math.max(1.8, R * 0.1);
      ctx.beginPath();
      for (var y = -R * 2; y < R * 2; y += gp) { ctx.moveTo(c[0] - R * 0.05, c[1] + y + R * 1.2); ctx.lineTo(c[0] + R * 1.6, c[1] + y - R * 0.5); }
      ctx.strokeStyle = 'rgba(43,33,24,0.42)'; ctx.lineWidth = Math.max(0.6, R * 0.04); ctx.stroke();
      if (!near) {
        ctx.beginPath();
        for (i = 0; i < 7; i++) { var lx = c[0] + (rr() - 0.7) * R * 1.2, ly = c[1] + (rr() - 0.8) * R * 1.1; ctx.moveTo(lx, ly); ctx.quadraticCurveTo(lx + R * 0.12, ly - R * 0.12, lx + R * 0.26, ly); }
        ctx.strokeStyle = 'rgba(43,33,24,0.45)'; ctx.lineWidth = Math.max(0.6, R * 0.03); ctx.stroke();
      }
      ctx.restore();
    }
    ctx.restore();
  }
  // a split-rail ("worm") fence: zigzag in plan, four rails, posts where the rails cross; snow on the top rail
  function railFence(ctx, cam, side, x, zA, zB, opts) {
    var sd = side < 0 ? -1 : 1, S = Solid(ctx, cam, sd), step = 0.42, amp = 0.07, hs = [0.07, 0.15, 0.23, 0.31], i, j;
    var pts = [];
    for (var z = zA, k = 0; z <= zB + 1e-6; z += step, k++) pts.push([x + (k % 2 ? amp : -amp), Math.min(z, zB)]);
    ctx.save(); ctx.lineCap = 'round';
    for (i = 0; i + 1 < pts.length; i++) {
      var a = pts[i], b = pts[i + 1], s = cam.s(a[1] / (cam.dz || 2.2)), lw = Math.max(0.7, 3.2 * s);
      ctx.beginPath();
      for (j = 0; j < hs.length; j++) S.seg([a[0], a[1], hs[j]], [b[0], b[1], hs[j] - 0.02]);
      ctx.strokeStyle = C.ink; ctx.lineWidth = lw; ctx.stroke();
      ctx.beginPath();
      for (j = 0; j < hs.length; j++) S.seg([a[0], a[1], hs[j] + 0.01], [b[0], b[1], hs[j] - 0.01]);
      ctx.strokeStyle = opts.snow ? C.snow : '#B99A6A'; ctx.lineWidth = Math.max(0.4, lw * (opts.snow && j ? 0.45 : 0.4)); ctx.stroke();
      if (opts.snow) { ctx.beginPath(); S.seg([a[0], a[1], hs[3] + 0.025], [b[0], b[1], hs[3] + 0.005]); ctx.strokeStyle = C.snow; ctx.lineWidth = lw * 0.9; ctx.stroke(); }
    }
    ctx.restore();
  }
  // a lantern on a post: ink post, a dark cage with a warm pane
  function lanternPost(ctx, cam, X, z) {
    var dz = cam.dz || 2.2, b = cam.pt(X, z / dz, 0), t = cam.pt(X, z / dz, 0.95), s = b[2], u = 0.09 * cam.half * s;
    ctx.save();
    L(ctx, b[0], b[1], t[0], t[1], C.ink, Math.max(1, 0.035 * cam.half * s));
    P(ctx, [t[0] - u * 0.7, t[1], t[0] + u * 0.7, t[1], t[0] + u, t[1] - u * 1.5, t[0] - u, t[1] - u * 1.5]); FS(ctx, C.ochre, C.ink, Math.max(0.8, u * 0.22));
    ctx.beginPath(); ctx.moveTo(t[0], t[1]); ctx.lineTo(t[0], t[1] - u * 1.5); ctx.strokeStyle = C.ink; ctx.lineWidth = Math.max(0.6, u * 0.15); ctx.stroke();
    P(ctx, [t[0] - u * 1.15, t[1] - u * 1.5, t[0] + u * 1.15, t[1] - u * 1.5, t[0], t[1] - u * 2.2]); FS(ctx, C.ink, null, 0);
    ctx.restore();
  }

  // ---------- the themed street: a static layer cached per camera, scrolling marks drawn live ----------
  var streetCacheT = {}, streetCacheN = 0;
  function devScaleOf(ctx) {
    try { var m = ctx.getTransform(); var s = Math.sqrt(m.a * m.a + m.b * m.b); return s > 0 ? s : 1; } catch (e) { return (root.FP_ART && root.FP_ART.dpr) || 1; }
  }
  function streetT(ctx, x, y, w, opts, T) {
    var h = opts.h || w * 2, cam = opts.cam || streetCam(w, h, opts), sc = opts.scroll || 0, far = opts.far || 30, snow = snowAt(T, opts);
    var ds = devScaleOf(ctx), key = [T.id, snow ? 1 : 0, w, h, cam.hy, cam.vx, cam.half, cam.y0, cam.D, far, ds.toFixed(2)].join(',') + (T.split != null ? ((opts.stage || 0) >= T.split ? 'b' : 'a') : '');
    var c = streetCacheT[key];
    if (!c) {
      if (streetCacheN > 12) { streetCacheT = {}; streetCacheN = 0; }
      c = document.createElement('canvas'); c.width = Math.ceil(w * ds); c.height = Math.ceil(h * ds);
      var g = c.getContext('2d'); g.scale(ds, ds);
      streetStatic(g, w, h, cam, far, T, snow, opts.stage || 0);
      streetCacheT[key] = c; streetCacheN++;
    }
    ctx.save(); ctx.translate(x, y);
    ctx.drawImage(c, 0, 0, w, h);
    streetLive(ctx, w, h, cam, sc, T, snow, opts);
    ctx.restore();
    return cam;
  }
  function camPoly(ctx, cam, pts) { ctx.beginPath(); for (var j = 0; j < pts.length; j++) { var pp = cam.pt(pts[j][0], pts[j][1], pts[j][2]); if (j) ctx.lineTo(pp[0], pp[1]); else ctx.moveTo(pp[0], pp[1]); } ctx.closePath(); }
  function ridge(ctx, w, base, amp, n, r, fill, edge, lw) {
    ctx.beginPath(); ctx.moveTo(0, base);
    var pts = [];
    for (var i = 0; i <= n; i++) pts.push(base - amp * (0.35 + 0.65 * Math.abs(Math.sin(i * 1.7 + r() * 0.8))));
    for (i = 0; i <= n; i++) { var xx = i / n * w; if (i) { var xm = (i - 0.5) / n * w; ctx.quadraticCurveTo(xm, pts[i - 1] - amp * 0.15, xx, pts[i]); } else ctx.lineTo(0, pts[0]); }
    ctx.lineTo(w, base); ctx.closePath(); FS(ctx, fill, edge, lw);
  }
  function streetStatic(ctx, w, h, cam, far, T, snow, stage) {
    if (X8[T.id]) return X8[T.id].stat(ctx, w, h, cam, far, T, stage);
    var r = rng(T.id.length * 31 + 7), i, a, b, hy = cam.hy;
    ctx.lineCap = 'round';
    // sky
    if (T.id === 'trenton') {
      // before dawn: the upper sky darker with close strokes, a pale band of dawn on the horizon
      ctx.beginPath();
      for (i = 0; i < 70; i++) { var sy = hy - 22 - Math.pow(r(), 0.7) * hy * 0.75, sx = r() * w, sl = 20 + r() * 60; ctx.moveTo(sx, sy); ctx.lineTo(sx + sl, sy); }
      ctx.strokeStyle = 'rgba(47,74,107,0.16)'; ctx.lineWidth = 0.8; ctx.stroke();
      ctx.fillStyle = 'rgba(184,134,43,0.16)'; ctx.fillRect(0, hy - 30, w, 30);
      ctx.fillStyle = 'rgba(255,250,236,0.55)'; ctx.fillRect(0, hy - 14, w, 14);
      ctx.beginPath(); for (i = 0; i < 5; i++) { ctx.moveTo(0, hy - 18 - i * 3); ctx.lineTo(w, hy - 18 - i * 3); }
      ctx.strokeStyle = 'rgba(122,85,18,0.18)'; ctx.lineWidth = 0.7; ctx.stroke();
      // a low bar of cloud catching the dawn
      ctx.beginPath(); ctx.moveTo(w * 0.08, hy - 40); ctx.lineTo(w * 0.42, hy - 40); ctx.moveTo(w * 0.55, hy - 46); ctx.lineTo(w * 0.93, hy - 46);
      ctx.strokeStyle = 'rgba(43,33,24,0.3)'; ctx.lineWidth = 1.2; ctx.stroke();
    } else {
      ctx.beginPath();
      for (i = 0; i < 26; i++) { var sy2 = hy - 8 - Math.pow(r(), 1.8) * hy * 0.55, sx2 = r() * w, sl2 = 12 + r() * 40; ctx.moveTo(sx2, sy2); ctx.lineTo(sx2 + sl2, sy2); }
      ctx.strokeStyle = T.id === 'boston' ? 'rgba(47,74,107,0.16)' : 'rgba(122,85,18,0.2)'; ctx.lineWidth = 0.8; ctx.stroke();
    }
    // horizon piece
    if (T.id === 'boston') {
      // the far shore across the harbour: low hills (Dorchester, Charlestown), hatched
      ctx.save();
      ridge(ctx, w, hy, 9, 5, r, C.paperDk, 'rgba(43,33,24,0.55)', 0.8);
      ctx.beginPath(); for (i = 0; i < 3; i++) { ctx.moveTo(0, hy - 2 - i * 2.2); ctx.lineTo(w, hy - 2 - i * 2.2); }
      ctx.strokeStyle = 'rgba(43,33,24,0.14)'; ctx.lineWidth = 0.7; ctx.stroke();
      ctx.restore();
    } else if (T.id === 'trenton') {
      // the far bank of the river: snow-covered rise with bare woods
      ridge(ctx, w, hy, 8, 6, r, '#E1E4E0', 'rgba(43,33,24,0.55)', 0.8);
    } else if (T.id === 'saratoga') {
      // hills beyond: a pale far ridge, a hatched middle ridge, the autumn tree line
      ridge(ctx, w, hy, 40, 4, r, '#EFE0C2', 'rgba(43,33,24,0.45)', 0.8);
      ridge(ctx, w, hy, 24, 6, r, '#E6D2AA', 'rgba(43,33,24,0.55)', 0.8);
      ctx.save(); ctx.beginPath(); ctx.rect(0, hy - 30, w, 30); ctx.clip();
      ctx.beginPath(); for (i = 0; i < 9; i++) { ctx.moveTo(0, hy - 3 - i * 2.4); ctx.lineTo(w, hy - 2 - i * 2.4); }
      ctx.strokeStyle = 'rgba(43,33,24,0.08)'; ctx.lineWidth = 0.7; ctx.stroke(); ctx.restore();
      for (i = 0; i < 16; i++) {
        var cx = (i + r() * 0.6) / 16 * w, cr = 4 + r() * 4, cyy = hy - cr * 0.4;
        ctx.beginPath();
        for (var kk = 0; kk <= 12; kk++) { var aa = Math.PI + kk / 12 * Math.PI, rr2 = cr * (kk % 2 ? 0.86 : 1); ctx.lineTo(cx + Math.cos(aa) * rr2, cyy + Math.sin(aa) * rr2 * 1.1); }
        ctx.lineTo(cx + cr, hy); ctx.lineTo(cx - cr, hy); ctx.closePath();
        FS(ctx, i % 3 === 0 ? '#D3B478' : i % 3 === 1 ? '#C99C7C' : '#DCC598', 'rgba(43,33,24,0.5)', 0.7);
      }
    }
    L(ctx, 0, hy, w, hy, C.ink, 1);
    // ground, verges, road
    ctx.fillStyle = snow ? C.snow : T.ground; ctx.fillRect(0, hy + 0.5, w, h - hy);
    camPoly(ctx, cam, [[-1.62, -0.3], [-1.04, -0.3], [-1.04, far], [-1.62, far]]); ctx.fillStyle = snow ? '#F1F1EC' : T.verge; ctx.fill();
    camPoly(ctx, cam, [[1.04, -0.3], [1.62, -0.3], [1.62, far], [1.04, far]]); ctx.fill();
    camPoly(ctx, cam, [[-1.04, -0.3], [1.04, -0.3], [1.04, far], [-1.04, far]]); ctx.fillStyle = snow ? '#EAE9E2' : T.road; ctx.fill();
    if (snow) {
      // trodden snow between the ruts, two pairs of wheel ruts, banks along the edges
      camPoly(ctx, cam, [[-0.34, -0.3], [0.34, -0.3], [0.34, far], [-0.34, far]]); ctx.fillStyle = 'rgba(110,120,130,0.09)'; ctx.fill();
      var ruts = [-0.56, -0.4, 0.4, 0.56];
      for (i = 0; i < 4; i++) {
        camPoly(ctx, cam, [[ruts[i] - 0.035, -0.3], [ruts[i] + 0.035, -0.3], [ruts[i] + 0.035, far], [ruts[i] - 0.035, far]]); ctx.fillStyle = 'rgba(70,80,92,0.2)'; ctx.fill();
        camPoly(ctx, cam, [[ruts[i] + 0.035, -0.3], [ruts[i] + 0.05, -0.3], [ruts[i] + 0.05, far], [ruts[i] + 0.035, far]]); ctx.fillStyle = 'rgba(43,33,24,0.22)'; ctx.fill();
      }
      for (var sd = -1; sd <= 1; sd += 2) {
        camPoly(ctx, cam, [[sd * 1.04, -0.3, 0], [sd * 1.18, -0.3, 0.06], [sd * 1.18, far, 0.06], [sd * 1.04, far, 0]]); ctx.fillStyle = C.snow; ctx.fill();
      }
    } else if (T.id === 'boston') {
      // cobbles: a stone gutter either side, the setts' tone darkening into the distance
      for (var sg = -1; sg <= 1; sg += 2) { camPoly(ctx, cam, [[sg * 0.86, -0.3], [sg * 0.94, -0.3], [sg * 0.94, far], [sg * 0.86, far]]); ctx.fillStyle = 'rgba(43,33,24,0.16)'; ctx.fill(); }
      ctx.beginPath(); for (i = 0; i < 9; i++) { a = cam.pt(-0.8 + i * 0.2, 1.5); b = cam.pt(-0.8 + i * 0.2, far); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); }
      ctx.strokeStyle = 'rgba(43,33,24,0.08)'; ctx.lineWidth = 0.7; ctx.stroke();
    } else {
      // a forest road: two ruts and a grass crown
      camPoly(ctx, cam, [[-0.2, -0.3], [0.2, -0.3], [0.2, far], [-0.2, far]]); ctx.fillStyle = 'rgba(160,150,90,0.25)'; ctx.fill();
      var ru = [-0.5, -0.36, 0.36, 0.5];
      ctx.fillStyle = 'rgba(43,33,24,0.16)';
      for (i = 0; i < 4; i++) { camPoly(ctx, cam, [[ru[i] - 0.03, -0.3], [ru[i] + 0.03, -0.3], [ru[i] + 0.03, far], [ru[i] - 0.03, far]]); ctx.fill(); }
    }
    ctx.beginPath(); a = cam.pt(-1.04, -0.3); b = cam.pt(-1.04, far); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]);
    a = cam.pt(1.04, -0.3); b = cam.pt(1.04, far); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]);
    ctx.strokeStyle = snow ? 'rgba(43,33,24,0.45)' : 'rgba(43,33,24,0.75)'; ctx.lineWidth = 1.2; ctx.stroke();
  }
  function streetLive(ctx, w, h, cam, sc, T, snow, opts) {
    if (X8[T.id]) return X8[T.id].live(ctx, w, h, cam, sc, T, opts.stage || 0);
    var i, p, q, d, xw, step, i0;
    ctx.lineCap = 'round';
    if (snow) {
      // hoof and boot prints in the trodden middle, clumps thrown up by the wheels
      step = 0.11; i0 = Math.floor(sc / step);
      ctx.beginPath();
      for (i = i0; i < i0 + 120; i++) {
        d = i * step - sc; if (d < -0.3) continue; if (d > 10) break;
        xw = (hash(i) * 2 - 1) * 0.3 + (hash(i + 5) < 0.3 ? (hash(i + 2) < 0.5 ? -0.48 : 0.48) : 0);
        p = cam.pt(xw, d); var ln = 0.028 * cam.half * p[2];
        ctx.moveTo(p[0] - ln, p[1]); ctx.quadraticCurveTo(p[0], p[1] + ln * 0.5, p[0] + ln, p[1]);
      }
      ctx.strokeStyle = 'rgba(60,70,80,0.4)'; ctx.lineWidth = Math.max(0.6, 1.2 * cam.s(0.5)); ctx.stroke();
      step = 0.5; i0 = Math.floor(sc / step);
      for (i = i0; i < i0 + 30; i++) {
        d = i * step - sc; if (d < -0.3) continue; if (d > 8) break;
        xw = (hash(i * 7) < 0.5 ? -1 : 1) * (0.7 + hash(i * 3) * 0.25);
        p = cam.pt(xw, d); var cr = 0.04 * cam.half * p[2];
        ctx.beginPath(); ctx.ellipse(p[0], p[1], cr * 1.4, cr * 0.6, 0, Math.PI, TAU); ctx.closePath();
        FS(ctx, C.snow, 'rgba(43,33,24,0.45)', Math.max(0.5, 1.1 * p[2]));
      }
    } else if (T.id === 'boston') {
      // courses of cobble setts across the street, staggered joints near the army
      step = 0.042; i0 = Math.floor(sc / step);
      ctx.beginPath();
      var joints = [];
      for (i = i0; i < i0 + 200; i++) {
        d = i * step - sc; if (d < -0.3) continue;
        p = cam.pt(0, d); q = cam.pt(0, d + step);
        if (p[1] - q[1] < 1.8) break;
        var a = cam.pt(-0.86, d), b = cam.pt(0.86, d);
        ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]);
        if (p[1] - q[1] > 3.5) joints.push([d, i]);
      }
      ctx.strokeStyle = 'rgba(43,33,24,0.2)'; ctx.lineWidth = Math.max(0.6, 1.0); ctx.stroke();
      ctx.beginPath();
      for (var j = 0; j < joints.length; j++) {
        var dd = joints[j][0], off = (joints[j][1] % 2) * 0.07;
        off = (joints[j][1] % 2) * 0.045;
        for (xw = -0.86 + 0.045 + off; xw < 0.86; xw += 0.09) { p = cam.pt(xw, dd); q = cam.pt(xw, dd + step); ctx.moveTo(p[0], p[1]); ctx.lineTo(q[0], q[1] + 0.5); }
      }
      ctx.strokeStyle = 'rgba(43,33,24,0.14)'; ctx.lineWidth = 0.8; ctx.stroke();
      // gulls drifting over the harbour
      ctx.beginPath();
      for (i = 0; i < 5; i++) {
        var gx = ((hash(i + 40) * w + sc * (14 + i * 5)) % (w + 30)) - 15, gy = cam.hy - 30 - hash(i + 50) * 70, gs = 3 + hash(i + 60) * 2.5;
        ctx.moveTo(gx - gs, gy - gs * 0.2); ctx.quadraticCurveTo(gx - gs * 0.5, gy - gs * 0.7, gx, gy); ctx.quadraticCurveTo(gx + gs * 0.5, gy - gs * 0.7, gx + gs, gy - gs * 0.2);
      }
      ctx.strokeStyle = C.ink; ctx.lineWidth = 1; ctx.stroke();
    } else {
      // fallen leaves on the road and the verges, in three inks
      step = 0.06; i0 = Math.floor(sc / step);
      var cols = [C.leaf, C.rust, C.ochreDk], paths = [[], [], []];
      for (i = i0; i < i0 + 260; i++) {
        d = i * step - sc; if (d < -0.3) continue; if (d > 9) break;
        xw = (hash(i) * 2 - 1) * 1.55;
        p = cam.pt(xw, d); paths[Math.floor(hash(i + 3) * 3)].push(p[0], p[1], 0.024 * cam.half * p[2] * (0.7 + hash(i + 8) * 0.6), hash(i + 11) * 3);
      }
      for (var k = 0; k < 3; k++) {
        ctx.beginPath(); var A = paths[k];
        for (i = 0; i < A.length; i += 4) { ctx.moveTo(A[i] + A[i + 2], A[i + 1]); ctx.ellipse(A[i], A[i + 1], A[i + 2], A[i + 2] * 0.45, A[i + 3], 0, TAU); }
        ctx.fillStyle = cols[k]; ctx.fill();
      }
    }
    if (!snow && T.id !== 'boston') {
      // grass tufts on the verges (as Williamsburg)
      step = 0.126; i0 = Math.floor(sc / step);
      ctx.beginPath();
      for (i = i0; i < i0 + 120; i++) {
        d = i * step - sc; if (d < -0.3) continue; if (d > 10) break;
        for (var sd = -1; sd <= 1; sd += 2) {
          xw = sd * (1.1 + hash(i * 3 + sd) * 0.45);
          p = cam.pt(xw, d); var th = 0.045 * cam.half * p[2];
          ctx.moveTo(p[0] - th * 0.45, p[1] - th * 0.7); ctx.quadraticCurveTo(p[0] - th * 0.1, p[1] - th * 0.2, p[0], p[1]);
          ctx.quadraticCurveTo(p[0] + th * 0.05, p[1] - th * 0.6, p[0] + th * 0.15, p[1] - th);
        }
      }
      ctx.strokeStyle = T.id === 'saratoga' ? 'rgba(122,85,18,0.45)' : 'rgba(43,74,46,0.4)'; ctx.lineWidth = 0.7; ctx.stroke();
    }
  }

  // ---------- the town (or forest) along a themed street, rendered once per street ----------
  function planT(T, seed, endZ, snow, stage) {
    if (X8[T.id]) return X8[T.id].plan(T, seed, endZ, stage || 0, rng(seed * 7919 + 13 + T.id.length * 101));
    var r = rng(seed * 7919 + 13 + T.id.length * 101), items = [], kinds = T.kinds, sd, z, k, last, h, o, gap;
    function add(it) { items.push(it); }
    if (T.id === 'saratoga') {
      var clear = [];
      for (sd = -1; sd <= 1; sd += 2) {
        if (sd < 0 || r() < 0.65) {
          var zb = sd < 0 ? 2.6 + r() * 2.5 : 5 + r() * 3, kb = kinds[Math.floor(r() * kinds.length)], hb = kb === 'barn' ? 1.25 : 1.05;
          o = { kind: kb, side: sd, x0: 2.15 + r() * 0.3, z0: zb, h: hb, snow: snow, noDormers: true, simple: zb < 2.4 };
          add({ t: 'house', o: o, z: zb });
          clear.push([sd, zb - 0.5, zb + hb * BUILD[kb].aspect + 0.4]);
        }
      }
      function cleared(sd2, z2, X) { for (var c = 0; c < clear.length; c++) if (clear[c][0] === sd2 && z2 > clear[c][1] && z2 < clear[c][2] && Math.abs(X) > 1.3) return true; return false; }
      for (sd = -1; sd <= 1; sd += 2) {
        var rows = [[1.42, 0.25, 0.5, 0.32], [2.1, 0.5, 0.75, 0.42], [3.0, 0.9, 1.0, 0.52]];
        for (var ro = 0; ro < rows.length; ro++) {
          z = -0.9 + r() * 0.5;
          while (z < endZ + 1.6) {
            var X = sd * (rows[ro][0] + r() * rows[ro][1]);
            if (!cleared(sd, z, X)) add({ t: 'tree', X: X, z: z, r: rows[ro][3] + r() * 0.1, kind: r() < 0.18 ? 'pine' : 'autumn', crownH: 2.3 + r() * 0.9 });
            z += rows[ro][2] + r() * 0.5;
          }
        }
        // the worm fence along the verge, broken now and then
        z = -0.6;
        while (z < endZ) { var len = 1.6 + r() * 2.4; add({ t: 'fence', sd: sd, x: 1.24, zA: z, zB: Math.min(endZ, z + len), z: z + len, kind: 'rail' }); z += len + 0.4 + r() * 0.9; }
      }
      return items;
    }
    for (sd = -1; sd <= 1; sd += 2) {
      z = -0.7 + r() * 0.4; last = '';
      while (z < endZ + 1.2) {
        k = kinds[Math.floor(r() * kinds.length)];
        if (k === last) k = kinds[(kinds.indexOf(k) + 1) % kinds.length];
        last = k;
        if (T.id === 'boston') h = (k === 'btall' || k === 'bclap') ? 1.95 + r() * 0.5 : 1.55 + r() * 0.3;
        else h = k === 'frame' ? 1.25 + r() * 0.2 : 1.4 + r() * 0.3;
        o = { kind: k, side: sd, x0: T.id === 'boston' ? 1.72 + r() * 0.1 : 1.72 + r() * 0.3, z0: z, h: h, simple: z < 2.4, noDormers: z < 5, snow: snow };
        add({ t: 'house', o: o, z: z });
        z += h * BUILD[k].aspect;
        if (T.id === 'boston') {
          gap = r() < 0.28 ? 0.35 + r() * 0.25 : 0.03;
          if (gap > 0.3 && r() < 0.5 && z > 2) add({ t: 'lantern', X: sd * 1.2, z: z + gap * 0.5 });
        } else {
          gap = 0.45 + r() * 0.9;
          if (gap > 0.6) add({ t: 'fence', sd: sd, x: 1.7, zA: z + 0.05, zB: z + gap - 0.05, z: z, kind: 'rail' });
          if (gap > 0.5 && r() < 0.85) add({ t: 'tree', X: sd * (1.45 + r() * 0.25), z: z + gap * 0.5, r: 0.42 + r() * 0.12, kind: 'bare' });
          if (r() < 0.4 && z > 2.5) add({ t: 'lantern', X: sd * 1.22, z: z - 0.4 });
        }
        z += gap;
      }
    }
    return items;
  }
  // town(ctx, cam, {theme, seed, endZ, stage, snow}): the whole static street layer (end piece, shadows, scenery)
  function town(ctx, cam, o) {
    o = o || {};
    var T = themeOf(o.theme), endZ = o.endZ != null ? o.endZ : 9.5, seed = o.seed || 1, i, it, items;
    if (!T) {
      // Williamsburg: the game's own plan (game.js streetPlan), for callers that want one call
      var r = rng(seed * 7919 + 13), kinds = ['brick', 'tavern', 'clap', 'shop'];
      items = [];
      for (var sd = -1; sd <= 1; sd += 2) {
        var z = -0.7 + r() * 0.4, last = '';
        while (z < endZ + 1.2) {
          var k = kinds[Math.floor(r() * kinds.length)];
          if (k === last) k = kinds[(kinds.indexOf(k) + 1) % kinds.length];
          last = k;
          var h = 1.4 + r() * 0.35, ho = { kind: k, side: sd, x0: 1.72 + r() * 0.28, z0: z, h: h, simple: z < 2.4, noDormers: z < 5 };
          items.push({ t: 'house', o: ho, z: z });
          z += h * BUILD[k].aspect;
          var gap = 0.3 + r() * 0.8;
          if (gap > 0.6) items.push({ t: 'fence', sd: sd, x: 1.7, zA: z + 0.05, zB: z + gap - 0.05, z: z });
          if (gap > 0.5 && r() < 0.8) items.push({ t: 'tree', X: sd * 1.48, z: z + gap * 0.5, r: 0.34 + r() * 0.1 });
          z += gap;
        }
      }
      hall(ctx, cam, { z0: endZ + 1.5, h: 1.55 });
    } else {
      var snow = snowAt(T, o);
      items = planT(T, seed, endZ, snow, o.stage);
      var zw = endZ + 1.5;
      if (T.id === 'boston') for (i = 0; i < items.length; i++) if (items[i].t === 'house' && items[i].z < endZ + 1) zw = Math.max(zw, items[i].z);
      endPiece(ctx, cam, { z0: zw, endZ: endZ, snow: snow, seed: seed, stage: o.stage }, T);
    }
    for (i = 0; i < items.length; i++) if (items[i].t === 'house' && items[i].z < endZ + 1) houseShadow(ctx, cam, items[i].o);
    items.sort(function (a, b) { return b.z - a.z; });
    for (i = 0; i < items.length; i++) {
      it = items[i];
      if (it.z > endZ + (T && T.cull ? T.cull : T && T.id === 'saratoga' ? 1.6 : 1)) continue;
      if (it.t === 'house') house(ctx, cam, it.o);
      else if (it.t === 'fence') fence(ctx, cam, it.sd, it.x, it.zA, it.zB, it.kind ? { kind: it.kind, snow: T && snowAt(T, o) } : undefined);
      else if (it.t === 'lantern') lanternPost(ctx, cam, it.X, it.z);
      else if (it.t === 'fn') it.draw(ctx, cam);
      else tree(ctx, cam, it.X, it.z, it.r, it.kind ? { kind: it.kind, snow: T && snowAt(T, o), crownH: it.crownH } : undefined);
    }
    return items.length;
  }

  // ---------- end pieces: what closes each street in place of the Williamsburg hall ----------
  function groundBand(ctx, cam, zA, zB, xw, fill) {
    var dz = cam.dz || 2.2;
    camPoly(ctx, cam, [[-xw, zA / dz], [xw, zA / dz], [xw, zB / dz], [-xw, zB / dz]]); ctx.fillStyle = fill; ctx.fill();
  }
  function waterLines(ctx, cam, zA, zB, gapPx, alpha) {
    var dz = cam.dz || 2.2, yA = cam.pt(0, zA / dz)[1], yB = cam.pt(0, zB / dz)[1], w = cam.w || 400;
    ctx.beginPath();
    for (var y = yB + 1; y < yA; y += gapPx) {
      var f = (y - yB) / Math.max(1, yA - yB), seg = 6 + f * 30;
      for (var x = (y * 7.3) % seg; x < w; x += seg * 1.7) { ctx.moveTo(x, y); ctx.lineTo(x + seg, y); }
    }
    ctx.strokeStyle = 'rgba(43,33,24,' + alpha + ')'; ctx.lineWidth = 0.7; ctx.stroke();
  }
  function ship(ctx, cam, X, Z, Lh, dir, so) {
    so = so || {};
    var dz = cam.dz || 2.2, S = Solid(ctx, cam, 1), s = cam.s(Z / dz), u = cam.half * s, lw = Math.max(0.6, u * 0.03);
    var x0 = X - Lh / 2, x1 = X + Lh / 2, bow = dir > 0 ? x1 : x0, stern = dir > 0 ? x0 : x1, k = dir;
    ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    // masts, yards with furled sails, stays and shrouds first, then the hull over their feet
    var masts = [[bow - k * Lh * 0.24, 3.0], [X + k * 0.02, 3.35], [stern + k * Lh * 0.2, 2.4]];
    ctx.strokeStyle = 'rgba(43,33,24,0.55)'; ctx.lineWidth = Math.max(0.4, lw * 0.4); ctx.beginPath();
    var bs = [bow + k * Lh * 0.32, Z / dz, 0.95];
    for (var m = 0; m < 3; m++) {
      var mx = masts[m][0], mh = masts[m][1];
      for (var sh = -1; sh <= 1; sh += 2) { S.seg([mx, Z, mh * 0.62], [mx + sh * 0.2, Z, 0.42]); S.seg([mx, Z, mh * 0.62], [mx + sh * 0.12, Z, 0.42]); }
      if (m === 0) S.seg([mx, Z, mh], [bs[0], Z, bs[2]]);
      else S.seg([mx, Z, mh * 0.95], [masts[m - 1][0], Z, masts[m - 1][1] * 0.7]);
    }
    ctx.stroke();
    ctx.beginPath(); S.seg([bow - k * 0.05, Z, 0.5], [bs[0], Z, bs[2]]); ctx.strokeStyle = C.ink; ctx.lineWidth = Math.max(0.8, lw * 1.4); ctx.stroke();
    for (m = 0; m < 3; m++) {
      mx = masts[m][0]; mh = masts[m][1];
      ctx.beginPath(); S.seg([mx, Z, 0.3], [mx, Z, mh]); ctx.strokeStyle = C.ink; ctx.lineWidth = Math.max(0.8, lw * (m === 1 ? 1.5 : 1.3)); ctx.stroke();
      var yards = m === 2 ? [[0.72, 0.22]] : [[0.42, 0.42], [0.66, 0.33], [0.86, 0.22]];
      for (var y = 0; y < yards.length; y++) {
        var yh = mh * yards[y][0], hw = yards[y][1] * Lh * 0.5;
        ctx.beginPath(); S.seg([mx - hw, Z, yh], [mx + hw, Z, yh]); ctx.strokeStyle = C.ink; ctx.lineWidth = Math.max(1.4, lw * 2.6); ctx.stroke();
        ctx.beginPath(); S.seg([mx - hw * 0.92, Z, yh + 0.01], [mx + hw * 0.92, Z, yh + 0.01]); ctx.strokeStyle = C.paperDk; ctx.lineWidth = Math.max(0.6, lw * 1.1); ctx.stroke();
      }
      if (m === 2) { ctx.beginPath(); S.seg([mx, Z, mh * 0.4], [mx - k * Lh * 0.28, Z, mh * 0.3]); S.seg([mx, Z, mh * 0.55], [mx - k * Lh * 0.26, Z, mh * 0.5]); ctx.strokeStyle = C.ink; ctx.lineWidth = Math.max(0.7, lw); ctx.stroke(); }
      // a long plain pennant from the truck, streaming downwind
      var pt = S.p(mx, Z, mh), pl = (m === 1 ? 0.75 : 0.4) * u;
      P(ctx, [pt[0], pt[1], pt[0] + pl, pt[1] + pl * 0.06, pt[0], pt[1] + Math.max(1.2, u * 0.05)]); ctx.fillStyle = so.pen || C.red; ctx.fill();
      if (so.pen) { ctx.strokeStyle = 'rgba(43,33,24,0.6)'; ctx.lineWidth = Math.max(0.4, lw * 0.4); ctx.stroke(); }
    }
    // hull: dark sides with an ochre strake and a row of ports, raised stern
    var hull = [[stern, Z, 0.62], [stern + k * Lh * 0.18, Z, 0.5], [bow - k * Lh * 0.1, Z, 0.42], [bow + k * 0.06, Z, 0.52], [bow - k * Lh * 0.06, Z, 0.0], [stern + k * Lh * 0.06, Z, 0.0]];
    S.poly(hull); FS(ctx, C.charcoal, C.ink, lw);
    S.poly([[stern + k * Lh * 0.04, Z, 0.36], [bow - k * Lh * 0.04, Z, 0.3], [bow - k * Lh * 0.05, Z, 0.22], [stern + k * Lh * 0.05, Z, 0.27]]); ctx.fillStyle = C.ochre; ctx.fill();
    ctx.fillStyle = C.ink;
    for (var g = 0; g < 7; g++) { var gx = stern + k * Lh * (0.14 + g * 0.11); S.poly([[gx, Z, 0.32 - g * 0.008], [gx + k * 0.06, Z, 0.32 - g * 0.008], [gx + k * 0.06, Z, 0.26 - g * 0.008], [gx, Z, 0.26 - g * 0.008]]); ctx.fill(); }
    if (so.decks === 2) { S.poly([[stern + k * Lh * 0.06, Z, 0.19], [bow - k * Lh * 0.08, Z, 0.15], [bow - k * Lh * 0.08, Z, 0.12], [stern + k * Lh * 0.06, Z, 0.16]]); ctx.fillStyle = C.ochre; ctx.fill(); ctx.fillStyle = C.ink;
      for (g = 0; g < 7; g++) { gx = stern + k * Lh * (0.15 + g * 0.11); S.poly([[gx, Z, 0.15 - g * 0.007], [gx + k * 0.06, Z, 0.15 - g * 0.007], [gx + k * 0.06, Z, 0.1 - g * 0.007], [gx, Z, 0.1 - g * 0.007]]); ctx.fill(); } }
    if (so.ensign) { var ea = S.p(stern - k * 0.02, Z, 0.95), eu = 0.34 * u; ctx.beginPath(); ctx.moveTo(ea[0], ea[1] + eu * 0.9); ctx.lineTo(ea[0], ea[1] - eu * 0.15); ctx.strokeStyle = C.ink; ctx.lineWidth = Math.max(0.6, lw); ctx.stroke(); ctx.beginPath(); ctx.rect(ea[0] - k * eu * 0.95, ea[1] - eu * 0.12, k * eu * 0.95, eu * 0.6); ctx.fillStyle = so.pen || '#F4F0E4'; ctx.fill(); ctx.strokeStyle = 'rgba(43,33,24,0.75)'; ctx.lineWidth = Math.max(0.4, lw * 0.5); ctx.stroke(); }
    ctx.beginPath(); S.seg([stern, Z, 0.02], [bow, Z, 0.02]); ctx.strokeStyle = 'rgba(241,230,207,0.8)'; ctx.lineWidth = Math.max(0.6, lw); ctx.stroke();
    ctx.restore();
  }
  function steeple(ctx, cam, X, Z, H) {
    // Christ Church ("Old North"): a brick tower, white stages, an arched belfry, a tall spire and a vane
    var S = Solid(ctx, cam, 1), dz = cam.dz || 2.2, s = cam.s(Z / dz), lw = Math.max(0.7, cam.half * s * 0.02), th = Math.max(0.5, lw * 0.5);
    var tw = 0.32, t1 = H * 0.55, i;
    ctx.save(); ctx.lineJoin = 'round';
    var side = X < 0 ? 1 : -1;
    function box(hw, h0, h1, fillF, fillS) {
      S.face([[X - hw, Z, h0], [X + hw, Z, h0], [X + hw, Z, h1], [X - hw, Z, h1]], fillF, 0, lw);
      S.face([[X + side * hw, Z, h0], [X + side * hw, Z + 2 * hw, h0], [X + side * hw, Z + 2 * hw, h1], [X + side * hw, Z, h1]], fillS, 2, lw);
    }
    // the church behind: a long roof
    S.face([[X - 0.55, Z + 0.6, H * 0.36], [X + 0.55, Z + 0.6, H * 0.36], [X, Z + 0.6, H * 0.5]], C.brickDk, 2, lw);
    S.face([[X + side * 0.55, Z + 0.6, H * 0.36], [X + side * 0.55, Z + 3.2, H * 0.36], [X, Z + 3.2, H * 0.5], [X, Z + 0.6, H * 0.5]], C.shingleDk, 1, lw);
    box(tw, 0, t1, C.brick, C.brickDk);
    ctx.beginPath(); for (i = 1; i < 6; i++) S.seg([X - tw, Z, t1 * i / 6], [X + tw, Z, t1 * i / 6]); ctx.strokeStyle = 'rgba(60,20,12,0.35)'; ctx.lineWidth = th; ctx.stroke();
    S.poly([[X - 0.07, Z, t1 * 0.55], [X + 0.07, Z, t1 * 0.55], [X + 0.07, Z, t1 * 0.75], [X - 0.07, Z, t1 * 0.75]]); ctx.fillStyle = C.ink; ctx.fill();
    box(tw * 0.8, t1, t1 + H * 0.12, C.paper, C.wallShade);
    S.poly([[X - 0.09, Z, t1 + H * 0.02], [X + 0.09, Z, t1 + H * 0.02], [X + 0.09, Z, t1 + H * 0.09], [X, Z, t1 + H * 0.105], [X - 0.09, Z, t1 + H * 0.09]]); ctx.fillStyle = C.ink; ctx.fill();
    box(tw * 0.6, t1 + H * 0.12, t1 + H * 0.2, C.paper, C.wallShade);
    S.poly([[X - 0.05, Z, t1 + H * 0.135], [X + 0.05, Z, t1 + H * 0.135], [X + 0.05, Z, t1 + H * 0.185], [X - 0.05, Z, t1 + H * 0.185]]); ctx.fillStyle = C.ink; ctx.fill();
    var sb = t1 + H * 0.2, st = H;
    S.face([[X - tw * 0.48, Z, sb], [X + tw * 0.48, Z, sb], [X, Z + tw * 0.5, st]], C.paper, 0, lw);
    S.face([[X + side * tw * 0.48, Z, sb], [X + side * tw * 0.48, Z + tw, sb], [X, Z + tw * 0.5, st]], C.wallShade, 2, lw);
    ctx.beginPath(); S.seg([X, Z + tw * 0.5, st], [X, Z + tw * 0.5, st + H * 0.05]); S.seg([X - 0.08, Z + tw * 0.5, st + H * 0.04], [X + 0.1, Z + tw * 0.5, st + H * 0.04]);
    ctx.strokeStyle = C.ink; ctx.lineWidth = lw; ctx.stroke();
    ctx.restore();
  }
  function facingBarn(ctx, cam, X, z0, hw, H, R, D) {
    // a Dutch barn, gable end to the road: wide doors in the gable, steep roof, weathered boards
    var S = Solid(ctx, cam, 1), dz = cam.dz || 2.2, s = cam.s(z0 / dz), wp = H * cam.half * s, OL = Math.max(0.6, wp * 0.016), TH = Math.max(0.4, wp * 0.008), e = 0.08, i;
    ctx.save(); ctx.lineJoin = 'round';
    var pts = [], fp = [[X - hw, z0], [X + hw, z0], [X + hw, z0 + D], [X - hw, z0 + D]], ht = H + R * 0.5;
    for (i = 0; i < 4; i++) { pts.push(fp[i]); pts.push([fp[i][0] + LIGHT[0] * ht, fp[i][1] + LIGHT[1] * ht]); }
    hullShadow(ctx, cam, hull(pts));
    S.face([[X + hw + e, z0 - e, H - 0.05], [X, z0 - e, H + R], [X, z0 + D, H + R], [X + hw + e, z0 + D, H - 0.05]], C.shingleDk, 2, OL);
    S.face([[X - hw - e, z0 - e, H - 0.05], [X, z0 - e, H + R], [X, z0 + D, H + R], [X - hw - e, z0 + D, H - 0.05]], C.shingle, 0, OL);
    ctx.beginPath(); for (i = 1; i <= 4; i++) { var f = i / 5; S.seg([X - (hw + e) * (1 - f), z0 - e, H - 0.05 + (R + 0.05) * f], [X - (hw + e) * (1 - f), z0 + D, H - 0.05 + (R + 0.05) * f]); }
    ctx.strokeStyle = 'rgba(43,33,24,0.45)'; ctx.lineWidth = TH; ctx.stroke();
    var gab = [[X - hw, z0, 0], [X + hw, z0, 0], [X + hw, z0, H], [X, z0, H + R], [X - hw, z0, H]];
    S.face(gab, C.board, 0, OL);
    ctx.save(); S.poly(gab); ctx.clip(); ctx.beginPath(); for (var u = -hw + 0.06; u < hw; u += 0.07) S.seg([X + u, z0, 0], [X + u, z0, H + R]); ctx.strokeStyle = 'rgba(43,33,24,0.3)'; ctx.lineWidth = TH; ctx.stroke(); ctx.restore();
    S.poly([[X - hw * 0.34, z0, 0], [X + hw * 0.34, z0, 0], [X + hw * 0.34, z0, H * 0.82], [X - hw * 0.34, z0, H * 0.82]]); FS(ctx, C.boardDk, C.ink, OL);
    ctx.beginPath(); S.seg([X, z0, 0], [X, z0, H * 0.82]); S.seg([X - hw * 0.34, z0, 0], [X, z0, H * 0.82]); S.seg([X, z0, H * 0.82], [X + hw * 0.34, z0, 0]);
    ctx.strokeStyle = C.ink; ctx.lineWidth = TH * 1.5; ctx.stroke();
    S.poly([[X - 0.1, z0, H + R * 0.25], [X + 0.1, z0, H + R * 0.25], [X + 0.1, z0, H + R * 0.5], [X - 0.1, z0, H + R * 0.5]]); ctx.fillStyle = C.ink; ctx.fill();
    for (i = -1; i <= 1; i += 2) { S.poly([[X + i * hw * 0.7 - 0.05, z0, H * 0.5], [X + i * hw * 0.7 + 0.05, z0, H * 0.5], [X + i * hw * 0.7 + 0.05, z0, H * 0.62], [X + i * hw * 0.7 - 0.05, z0, H * 0.62]]); ctx.fill(); }
    ctx.beginPath(); S.seg([X - hw - e, z0 - e, H - 0.05], [X, z0 - e, H + R]); S.seg([X, z0 - e, H + R], [X + hw + e, z0 - e, H - 0.05]); ctx.strokeStyle = C.ink; ctx.lineWidth = OL * 1.8; ctx.stroke();
    ctx.restore();
  }
  function endPiece(ctx, cam, o, T) {
    var dz = cam.dz || 2.2, z0 = o.z0 || 11, r = rng((o.seed || 1) * 31 + 5), i;
    if (X8[T.id]) { ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round'; X8[T.id].end(ctx, cam, z0, o.stage || 0, T, r); ctx.restore(); return; }
    ctx.save(); ctx.lineCap = 'round';
    if (T.id === 'boston') {
      // the harbour at the end of the street: water, ships at anchor, the steeple on the left, the wharf edge
      groundBand(ctx, cam, z0, 400, 60, o.snow ? '#CDD1CF' : C.water);
      waterLines(ctx, cam, z0, 400, 2.2, 0.28);
      ship(ctx, cam, 2.6, z0 + 8, 2.8, -1);
      ship(ctx, cam, -2.9, z0 + 6.5, 2.6, 1);
      ship(ctx, cam, 0.55, z0 + 3.4, 2.5, 1);
      steeple(ctx, cam, -2.35, z0 - 1.6, 5.4);
      groundBand(ctx, cam, z0 - 3, z0, 1.6, o.snow ? C.snow : T.road);
      var a = cam.pt(-1.62, z0 / dz), b = cam.pt(1.62, z0 / dz), s = a[2];
      ctx.fillStyle = C.boardDk; ctx.fillRect(a[0], a[1] - 0.06 * cam.half * s, b[0] - a[0], 0.06 * cam.half * s);
      L(ctx, a[0], a[1], b[0], b[1], C.ink, Math.max(0.8, 2 * s));
      for (i = 0; i <= 12; i++) { var px = a[0] + (b[0] - a[0]) * i / 12; L(ctx, px, a[1], px, a[1] + 0.12 * cam.half * s, C.ink, Math.max(0.7, 2.4 * s)); }
      // bollards and a coil of rope on the quay
      for (i = -1; i <= 1; i += 2) { var bp = cam.pt(i * 0.8, (z0 - 0.2) / dz, 0), bt = cam.pt(i * 0.8, (z0 - 0.2) / dz, 0.18); L(ctx, bp[0], bp[1], bt[0], bt[1], C.ink, Math.max(1.4, 0.07 * cam.half * bp[2])); }
    } else if (T.id === 'trenton') {
      // the icy river: the near bank and a landing, floes, a boat crossing with men poling; the far bank
      var zfb = z0 + 26;
      groundBand(ctx, cam, z0, zfb, 80, C.water);
      waterLines(ctx, cam, z0, zfb, 2.4, 0.3);
      groundBand(ctx, cam, zfb, 900, 80, '#EEF0EC');
      var fb = cam.pt(0, zfb / dz)[1]; L(ctx, 0, fb, cam.w || 400, fb, 'rgba(43,33,24,0.6)', 0.8);
      for (i = 0; i < 26; i++) treeT(ctx, cam, -14 + r() * 28, zfb + 1 + r() * 3, 0.9 + r() * 0.5, { kind: 'bare', noShadow: true });
      var floes = [];
      for (i = 0; i < 40; i++) floes.push([-6 + r() * 12, z0 + 0.4 + Math.pow(r(), 1.3) * 20, 0.18 + r() * 0.4]);
      floes.sort(function (p, q) { return q[1] - p[1]; });
      for (i = 0; i < floes.length; i++) {
        var F0 = floes[i], ptsF = [], n = 7;
        for (var k = 0; k < n; k++) { var an = k / n * TAU + r() * 0.5, rad = F0[2] * (0.6 + r() * 0.5); ptsF.push([F0[0] + Math.cos(an) * rad * 1.4, (F0[1] + Math.sin(an) * rad) / dz]); }
        var low = ptsF.map(function (p) { return [p[0], p[1], -0.04]; });
        camPoly(ctx, cam, low); ctx.fillStyle = C.snowDk; ctx.fill();
        camPoly(ctx, cam, ptsF); FS(ctx, C.snow, 'rgba(43,33,24,0.7)', 0.7);
      }
      // a Durham boat: long, low, pointed at both ends; men standing, poles slanting
      var S = Solid(ctx, cam, 1), BZ = z0 + 1.7, bx0 = -0.2, bx1 = 2.2, us = cam.half * cam.s(BZ / dz);
      S.poly([[bx0, BZ, 0.14], [bx1, BZ, 0.14], [bx1 - 0.22, BZ, -0.02], [bx0 + 0.22, BZ, -0.02]]); FS(ctx, C.charcoal, C.ink, Math.max(0.6, us * 0.02));
      ctx.beginPath(); S.seg([bx0 + 0.05, BZ, 0.12], [bx1 - 0.05, BZ, 0.12]); ctx.strokeStyle = C.paperDk; ctx.lineWidth = Math.max(0.5, us * 0.015); ctx.stroke();
      for (i = 0; i < 6; i++) {
        var mx = bx0 + 0.42 + i * 0.3, lean = i % 2 ? 0.06 : 0, b0 = S.p(mx, BZ, 0.13), b1 = S.p(mx + lean, BZ, 0.5), u = us;
        var cw = Math.max(1.6, u * 0.05), hw = Math.max(2.6, u * 0.085);
        // a pole slanting down into the water ahead of the poler
        if (i % 2) { var q0 = S.p(mx + 0.12, BZ, 0.58), q1 = S.p(mx - 0.45, BZ, -0.35); L(ctx, q0[0], q0[1], q1[0], q1[1], C.ink, Math.max(0.7, u * 0.018)); }
        P(ctx, [b0[0] - cw * 1.1, b0[1], b0[0] + cw * 1.1, b0[1], b1[0] + cw * 0.9, b1[1], b1[0] - cw * 0.9, b1[1]]); ctx.fillStyle = i === 2 ? C.blue : C.charcoal; ctx.fill();
        O(ctx, b1[0], b1[1] - cw * 0.7, cw * 0.75); FS(ctx, '#E9D9BC', C.ink, 0.6);
        P(ctx, [b1[0] - hw, b1[1] - cw * 1.5, b1[0] + hw, b1[1] - cw * 1.5, b1[0], b1[1] - cw * 0.9]); ctx.fillStyle = C.ink; ctx.fill();
        P(ctx, [b1[0] - hw * 0.45, b1[1] - cw * 1.5, b1[0] + hw * 0.45, b1[1] - cw * 1.5, b1[0], b1[1] - cw * 2.3]); ctx.fill();
      }
      var lp = S.p(bx0 + 0.35, BZ, 0.55); O(ctx, lp[0], lp[1], Math.max(1, us * 0.03)); ctx.fillStyle = C.ochre; ctx.fill();
      // the near bank: snow, a timber landing
      groundBand(ctx, cam, z0 - 3, z0, 60, C.snow);
      var e0 = cam.pt(-8, z0 / dz), e1 = cam.pt(8, z0 / dz); L(ctx, e0[0], e0[1], e1[0], e1[1], 'rgba(43,33,24,0.7)', 1);
      camPoly(ctx, cam, [[-0.42, (z0 - 0.2) / dz, 0.04], [0.42, (z0 - 0.2) / dz, 0.04], [0.42, (z0 + 0.9) / dz, 0.04], [-0.42, (z0 + 0.9) / dz, 0.04]]); FS(ctx, C.board, C.ink, 0.8);
      ctx.beginPath(); for (i = 1; i < 6; i++) { var pz = (z0 - 0.2 + i * 0.2) / dz, pa = cam.pt(-0.42, pz, 0.04), pb = cam.pt(0.42, pz, 0.04); ctx.moveTo(pa[0], pa[1]); ctx.lineTo(pb[0], pb[1]); }
      ctx.strokeStyle = 'rgba(43,33,24,0.5)'; ctx.lineWidth = 0.6; ctx.stroke();
      lanternPost(ctx, cam, 0.55, z0 - 0.1);
    } else {
      // Saratoga: the road climbs to a clearing and a Dutch barn; a worm fence across the field
      groundBand(ctx, cam, z0 - 2, 400, 60, T.ground);
      facingBarn(ctx, cam, 0.35, z0 + 0.6, 1.25, 0.95, 1.05, 2.6);
      for (i = -1; i <= 1; i += 2) {
        var S2 = Solid(ctx, cam, 1);
        ctx.beginPath();
        for (var rz = 0; rz < 4; rz++) { var hh = 0.07 + rz * 0.08; S2.seg([i * 1.25, z0 - 0.3, hh], [i * 4.5, z0 - 0.3 + (rz % 2) * 0.05, hh]); }
        ctx.strokeStyle = C.ink; ctx.lineWidth = Math.max(0.6, 3 * cam.s((z0 - 0.3) / dz)); ctx.stroke();
      }
    }
    ctx.restore();
  }

  // ---------- the themed battle ground: tinted lanes, quiet marks between them, props at the edges only ----------
  function fieldT(ctx, x, y, w, opts, T) {
    var h = opts.h || w * 1.5, lanes = opts.lanes || [w / 6, w / 2, w * 5 / 6], lw = opts.laneW || w * 0.28, i, k, snow = snowAt(T, opts);
    ctx.save(); ctx.translate(x, y);
    var r = rng(opts.seed || 3);
    for (i = 0; i < lanes.length; i++) {
      var l = lanes[i] - lw / 2;
      ctx.fillStyle = T.field; ctx.fillRect(l, 0, lw, h);
      ctx.beginPath();
      for (k = 0; k < h / 9; k++) { var yy = r() * h, xx = l + 4 + r() * (lw - 8), ln = 3 + r() * 5; ctx.moveTo(xx, yy); ctx.lineTo(xx + ln, yy); }
      ctx.strokeStyle = 'rgba(43,33,24,0.09)'; ctx.lineWidth = 1; ctx.stroke();
      ctx.setLineDash([2, 5]);
      L(ctx, l, 0, l, h, 'rgba(43,33,24,0.32)', 1); L(ctx, l + lw, 0, l + lw, h, 'rgba(43,33,24,0.32)', 1);
      ctx.setLineDash([]);
    }
    // between the lanes: tufts, leaves or snow ridges
    ctx.beginPath();
    var leaves = [[], []];
    for (i = 0; i + 1 < lanes.length; i++) {
      var g0 = lanes[i] + lw / 2, g1 = lanes[i + 1] - lw / 2;
      for (k = 0; k < h / 40; k++) {
        var tx = g0 + 3 + r() * Math.max(1, g1 - g0 - 6), ty = r() * h;
        if (snow) { ctx.moveTo(tx - 2.5, ty); ctx.quadraticCurveTo(tx, ty - 1.6, tx + 2.5, ty); }
        else if (T.id === 'saratoga') leaves[k % 2].push(tx, ty, r() * 3);
        else { ctx.moveTo(tx - 2.2, ty - 2); ctx.quadraticCurveTo(tx - 0.6, ty - 0.6, tx, ty); ctx.lineTo(tx + 0.4, ty - 3); }
      }
    }
    ctx.strokeStyle = snow ? 'rgba(43,33,24,0.3)' : 'rgba(43,74,46,0.26)'; ctx.lineWidth = 0.7; ctx.stroke();
    for (k = 0; k < 2; k++) { ctx.beginPath(); for (i = 0; i < leaves[k].length; i += 3) { ctx.moveTo(leaves[k][i] + 1.6, leaves[k][i + 1]); ctx.ellipse(leaves[k][i], leaves[k][i + 1], 1.6, 0.8, leaves[k][i + 2], 0, TAU); } ctx.fillStyle = k ? C.rust : C.leaf; ctx.globalAlpha = 0.75; ctx.fill(); ctx.globalAlpha = 1; }
    // edge props: never inside a lane
    var mL = lanes[0] - lw / 2 - 2, mR = lanes[lanes.length - 1] + lw / 2 + 2;
    fieldProps(ctx, T, snow, 0, mL, h, -1, rng((opts.seed || 3) + 17));
    fieldProps(ctx, T, snow, mR, w, h, 1, rng((opts.seed || 3) + 29));
    ctx.restore();
  }
  function barrel(ctx, cx, cy, s) {
    P(ctx, [cx - s * 0.42, cy - s * 0.5, cx + s * 0.42, cy - s * 0.5, cx + s * 0.5, cy, cx + s * 0.42, cy + s * 0.5, cx - s * 0.42, cy + s * 0.5, cx - s * 0.5, cy]);
    FS(ctx, C.log, C.ink, 0.9);
    L(ctx, cx - s * 0.47, cy - s * 0.22, cx + s * 0.47, cy - s * 0.22, C.ink, 0.8); L(ctx, cx - s * 0.47, cy + s * 0.22, cx + s * 0.47, cy + s * 0.22, C.ink, 0.8);
    E(ctx, cx, cy - s * 0.5, s * 0.42, s * 0.14); FS(ctx, '#B39466', C.ink, 0.8);
  }
  function fascine(ctx, cx, cy, s) {
    // a bundle of brushwood tied twice, laid along the edge
    E(ctx, cx, cy, s * 0.22, s * 0.62); FS(ctx, C.ochreDk, C.ink, 0.9);
    ctx.beginPath(); for (var i = -1; i <= 1; i++) { ctx.moveTo(cx + i * s * 0.09, cy - s * 0.55); ctx.lineTo(cx + i * s * 0.09, cy + s * 0.55); }
    ctx.strokeStyle = 'rgba(241,230,207,0.5)'; ctx.lineWidth = 0.7; ctx.stroke();
    L(ctx, cx - s * 0.22, cy - s * 0.25, cx + s * 0.22, cy - s * 0.25, C.ink, 1.1); L(ctx, cx - s * 0.22, cy + s * 0.25, cx + s * 0.22, cy + s * 0.25, C.ink, 1.1);
  }
  function drift(ctx, cx, cy, s) {
    ctx.beginPath(); ctx.moveTo(cx - s, cy); ctx.quadraticCurveTo(cx - s * 0.3, cy - s * 0.7, cx + s * 0.2, cy - s * 0.45); ctx.quadraticCurveTo(cx + s * 0.7, cy - s * 0.3, cx + s, cy); ctx.closePath();
    ctx.fillStyle = C.snow; ctx.fill();
    ctx.save(); ctx.clip(); hatchPath(ctx, cx - s, cy - s, cx + s, cy, 2.2, 0.25, 0.6); ctx.restore();
    ctx.beginPath(); ctx.moveTo(cx - s, cy); ctx.quadraticCurveTo(cx - s * 0.3, cy - s * 0.7, cx + s * 0.2, cy - s * 0.45); ctx.quadraticCurveTo(cx + s * 0.7, cy - s * 0.3, cx + s, cy);
    ctx.strokeStyle = 'rgba(43,33,24,0.6)'; ctx.lineWidth = 0.9; ctx.stroke();
  }
  function stump(ctx, cx, cy, s) {
    P(ctx, [cx - s * 0.4, cy - s * 0.2, cx + s * 0.4, cy - s * 0.2, cx + s * 0.5, cy + s * 0.35, cx - s * 0.5, cy + s * 0.35]); FS(ctx, C.logDk, C.ink, 0.9);
    E(ctx, cx, cy - s * 0.2, s * 0.4, s * 0.16); FS(ctx, '#D9C08F', C.ink, 0.8);
    E(ctx, cx, cy - s * 0.2, s * 0.2, s * 0.07); ctx.strokeStyle = 'rgba(43,33,24,0.5)'; ctx.lineWidth = 0.6; ctx.stroke();
  }
  function fieldProps(ctx, T, snow, x0, x1, h, side, r) {
    var mw = x1 - x0, cx = side < 0 ? x1 - mw * 0.55 : x0 + mw * 0.55, y, s = Math.min(16, mw * 0.8);
    if (mw < 6) return;
    ctx.save(); ctx.beginPath(); ctx.rect(x0 - 40, 0, mw + 40, h); ctx.clip(); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    if (X8[T.id]) { X8[T.id].props(ctx, x0, x1, h, side, r, cx, s, mw); ctx.restore(); return; }
    if (T.id === 'saratoga') {
      // a worm fence down the edge, with a stump now and then
      var zx = [side < 0 ? x1 - 3 : x0 + 3, side < 0 ? x0 + 1 : x1 - 1];
      for (var rl = 0; rl < 2; rl++) {
        ctx.beginPath(); for (y = -10 + rl * 3, k = 0; y < h + 20; y += 26, k++) { if (k) ctx.lineTo(zx[k % 2], y); else ctx.moveTo(zx[0], y); }
        ctx.strokeStyle = C.ink; ctx.lineWidth = 2.4; ctx.stroke();
        ctx.strokeStyle = '#B99A6A'; ctx.lineWidth = 0.9; ctx.stroke();
      }
      ctx.fillStyle = C.ink; for (y = -10, k = 0; y < h + 20; y += 26, k++) ctx.fillRect(zx[k % 2] - 1.6, y - 1, 3.2, 5.5);
      for (y = 60 + r() * 60; y < h - 20; y += 150 + r() * 120) stump(ctx, cx - side * 1, y, s * 0.8);
    } else if (T.id === 'trenton' || snow) {
      for (y = 20 + r() * 40; y < h; y += 46 + r() * 50) drift(ctx, cx + side * 3, y, s * (0.7 + r() * 0.5));
      for (y = 90 + r() * 60; y < h - 30; y += 170 + r() * 120) {
        // a fence post capped with snow
        ctx.fillStyle = C.logDk; ctx.fillRect(cx - 1.6, y - s * 0.8, 3.2, s * 0.9);
        ctx.strokeStyle = C.ink; ctx.lineWidth = 0.8; ctx.strokeRect(cx - 1.6, y - s * 0.8, 3.2, s * 0.9);
        E(ctx, cx, y - s * 0.82, 2.6, 1.3); FS(ctx, C.snow, C.ink, 0.7);
      }
      if (T.id === 'boston') for (y = 140 + r() * 80; y < h - 30; y += 200 + r() * 100) barrel(ctx, cx, y, s * 0.75);
    } else if (T.id === 'boston') {
      // the works on the heights: earth-filled barrels and fascines
      for (y = 40 + r() * 50; y < h - 20; y += 70 + r() * 60) { if (r() < 0.5) barrel(ctx, cx, y, s * 0.75); else fascine(ctx, cx, y, s); }
    }
    ctx.restore();
    var k;
  }


  // ======================================================================
  // GATE TYPE ICONS and UPGRADE ICONS: authored in a 32-unit box like the troop icons:
  // solid shapes in one ink (opts.color), detail cut in the ground colour (opts.bg), cut lines >= 1 px.
  // ======================================================================
  function arrowShape(ctx, x0, x1, y, sw, hw, hl) {
    var d = x1 > x0 ? 1 : -1;
    P(ctx, [x0, y - sw, x1 - d * hl, y - sw, x1 - d * hl, y - hw, x1, y, x1 - d * hl, y + hw, x1 - d * hl, y + sw, x0, y + sw]);
  }
  function rrect(ctx, x, y, w, h, r) {
    ctx.beginPath(); ctx.moveTo(x + r, y); ctx.lineTo(x + w - r, y); ctx.quadraticCurveTo(x + w, y, x + w, y + r); ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h); ctx.lineTo(x + r, y + h); ctx.quadraticCurveTo(x, y + h, x, y + h - r); ctx.lineTo(x, y + r); ctx.quadraticCurveTo(x, y, x + r, y); ctx.closePath();
  }
  var GATE_ICON = {
    // two arrows passing: one gives, one takes
    trade: function (ctx, fg, bg, px, big) {
      arrowShape(ctx, -14, 14, -6.5, 3.0, 7.2, 8.5); ctx.fillStyle = fg; ctx.fill();
      arrowShape(ctx, 14, -14, 6.5, 3.0, 7.2, 8.5); ctx.fill();
      if (big) { L(ctx, -11, -6.5, 2, -6.5, bg, Math.max(1, 0.9 * px)); L(ctx, 11, 6.5, -2, 6.5, bg, Math.max(1, 0.9 * px)); }
    },
    // a pair of dice, the front one turned
    risk: function (ctx, fg, bg, px, big) {
      ctx.save(); ctx.translate(-5.5, -4.5); ctx.rotate(-0.28);
      rrect(ctx, -8, -8, 16, 16, 3); ctx.fillStyle = fg; ctx.fill();
      ctx.fillStyle = bg; O(ctx, -3.8, -3.8, 2.1); ctx.fill(); O(ctx, 3.8, 3.8, 2.1); ctx.fill();
      ctx.restore();
      ctx.save(); ctx.translate(6, 5.5); ctx.rotate(0.22);
      rrect(ctx, -9.5, -9.5, 19, 19, 3.4); FS(ctx, fg, bg, Math.max(1.6, 1.1 * px));
      ctx.fillStyle = bg; O(ctx, -4.6, -4.6, 2.3); ctx.fill(); O(ctx, 0, 0, 2.3); ctx.fill(); O(ctx, 4.6, 4.6, 2.3); ctx.fill();
      ctx.restore();
    },
    // a bold "x2" struck in a seal
    multiplier: function (ctx, fg, bg, px, big) {
      O(ctx, 0, 0, 15.2); ctx.fillStyle = fg; ctx.fill();
      O(ctx, 0, 0, 12.4); ctx.strokeStyle = bg; ctx.lineWidth = Math.max(1, (big ? 0.9 : 1.1) * px); ctx.stroke();
      if (big) { ctx.fillStyle = bg; for (var i = 0; i < 16; i++) { var a = i / 16 * TAU; O(ctx, Math.cos(a) * 13.8, Math.sin(a) * 13.8, 0.7); ctx.fill(); } }
      // the x as two crossed bars, the 2 in the lining serif
      L(ctx, -9.6, -4.2, -2.6, 4.6, bg, 3.0); L(ctx, -2.6, -4.2, -9.6, 4.6, bg, 3.0);
      ctx.font = 'bold 19px ' + NUM_FONT; ctx.fillStyle = bg; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('2', 5.2, 1.4);
    }
  };
  function gateTypeIcon(ctx, kind, x, y, size, opts) {
    opts = opts || {};
    var fn = GATE_ICON[kind]; if (!fn) return;
    var s = size / 32, fg = opts.color || C.ink, bg = opts.bg || C.paper;
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    fn(ctx, fg, bg, 1 / s, size >= 22);
    ctx.restore();
  }
  var UPGRADE_ICON = {
    // a powder keg: bellied staves, two hoops, a bung, a little spilled powder
    powder: function (ctx, fg, bg, px, big, ac) {
      ctx.beginPath(); ctx.moveTo(-9, -12); ctx.quadraticCurveTo(-14, 0, -9, 12); ctx.lineTo(9, 12); ctx.quadraticCurveTo(14, 0, 9, -12); ctx.closePath();
      ctx.fillStyle = fg; ctx.fill();
      ctx.beginPath(); ctx.moveTo(-11.6, -6.5); ctx.lineTo(11.6, -6.5); ctx.moveTo(-11.6, 6.5); ctx.lineTo(11.6, 6.5);
      ctx.strokeStyle = bg; ctx.lineWidth = Math.max(1.2, 1.0 * px); ctx.stroke();
      if (big) { ctx.beginPath(); ctx.moveTo(-4, -11); ctx.quadraticCurveTo(-5.5, 0, -4, 11); ctx.moveTo(4, -11); ctx.quadraticCurveTo(5.5, 0, 4, 11); ctx.strokeStyle = bg; ctx.lineWidth = 0.6 * px; ctx.stroke(); }
      E(ctx, 0, -12, 9, 2.6); FS(ctx, fg, bg, Math.max(1, 0.8 * px));
      ctx.fillStyle = bg; O(ctx, 0, 0, 2.2); ctx.fill();
      ctx.fillStyle = fg; ctx.beginPath(); ctx.moveTo(-14, 15.5); ctx.quadraticCurveTo(-8, 12.5, -2, 15.5); ctx.closePath(); ctx.fill();
    },
    // a paper cartridge: a tube of paper, the ball's bump at one end, the twist at the other
    cartridges: function (ctx, fg, bg, px, big) {
      ctx.save(); ctx.rotate(-0.62);
      rrect(ctx, -13, -5, 21, 10, 2); ctx.fillStyle = fg; ctx.fill();
      O(ctx, 9.5, 0, 6.2); ctx.fill();
      P(ctx, [-13, -3.4, -18.5, -6.2, -18.5, 6.2, -13, 3.4]); ctx.fill();
      ctx.beginPath(); ctx.moveTo(-9, -5); ctx.lineTo(-6, 5); ctx.moveTo(-3, -5); ctx.lineTo(0, 5); if (big) { ctx.moveTo(3, -5); ctx.lineTo(5.5, 3.5); }
      ctx.strokeStyle = bg; ctx.lineWidth = Math.max(1.1, 0.9 * px); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-13.2, -4); ctx.lineTo(-13.2, 4); ctx.lineWidth = Math.max(1, 0.8 * px); ctx.stroke();
      if (big) { O(ctx, 11, -2, 1.6); ctx.fillStyle = bg; ctx.fill(); }
      ctx.restore();
    },
    // a socket bayonet: ring and socket, the elbow, a long triangular blade with its fuller
    bayonet: function (ctx, fg, bg, px, big) {
      ctx.save(); ctx.rotate(-0.78);
      rrect(ctx, -17, -4.4, 10, 8.8, 1.6); ctx.fillStyle = fg; ctx.fill();
      L(ctx, -15, -4.4, -15, 4.4, bg, Math.max(1, 0.8 * px));
      P(ctx, [-8, 2, -4.5, 2, -4.5, -1.2, -8, -1.2]); ctx.fill();
      P(ctx, [-5, -5.4, 17.5, -0.6, 17.8, 0.2, -5, 2.6]); ctx.fill();
      L(ctx, -2.5, -1.2, 12, -0.4, bg, Math.max(1, 0.8 * px));
      ctx.restore();
    },
    // grape shot: a stand of balls round a spindle, the top plate
    grapeshot: function (ctx, fg, bg, px, big) {
      var balls = [[-7, 9], [0, 9.6], [7, 9], [-7.4, 1.6], [0, 2.2], [7.4, 1.6], [-4, -5.6], [4, -5.6]], i;
      ctx.fillStyle = fg;
      L(ctx, 0, -14.5, 0, 14, fg, 2.6);
      P(ctx, [-11, 14, 11, 14, 11, 16, -11, 16]); ctx.fill();
      for (i = 0; i < balls.length; i++) { O(ctx, balls[i][0], balls[i][1], 4.6); FS(ctx, fg, bg, Math.max(1, 0.8 * px)); }
      P(ctx, [-6, -12, 6, -12, 6, -10, -6, -10]); ctx.fill();
      ctx.fillStyle = bg;
      if (big) for (i = 0; i < balls.length; i++) { O(ctx, balls[i][0] - 1.5, balls[i][1] - 1.5, 1.1); ctx.fill(); }
    },
    // crossed sabres, hilts down: curved blades, stirrup guards
    sabres: function (ctx, fg, bg, px, big) {
      for (var sd = -1; sd <= 1; sd += 2) {
        ctx.save(); ctx.scale(sd, 1);
        ctx.beginPath(); ctx.moveTo(-11, 10); ctx.quadraticCurveTo(-1, -3.5, 14, -15); ctx.quadraticCurveTo(5, -2.5, -7.2, 13.8); ctx.closePath();
        ctx.fillStyle = fg; ctx.fill();
        L(ctx, -11.4, 13.4, -14.6, 16.4, fg, 3.4);
        ctx.beginPath(); ctx.moveTo(-6, 9.4); ctx.quadraticCurveTo(-8.6, 17, -15, 15.2); ctx.strokeStyle = fg; ctx.lineWidth = 1.8; ctx.stroke();
        L(ctx, -12.8, 9.4, -5.4, 15.6, fg, 2.6);
        if (big) { ctx.beginPath(); ctx.moveTo(-5.4, 7.2); ctx.quadraticCurveTo(2.6, -1.6, 10, -10.4); ctx.strokeStyle = bg; ctx.lineWidth = 0.7 * px; ctx.stroke(); }
        ctx.restore();
      }
    },
    // the surgeon's wagon: a hooped canvas cover, the chest on the tail, two spoked wheels
    surgeon: function (ctx, fg, bg, px, big) {
      ctx.beginPath(); ctx.moveTo(-14, 3); ctx.lineTo(-14, -3); ctx.quadraticCurveTo(-13, -13, -4, -13); ctx.lineTo(6, -13); ctx.quadraticCurveTo(13, -13, 12, -3); ctx.lineTo(12, 3); ctx.closePath();
      ctx.fillStyle = fg; ctx.fill();
      ctx.beginPath(); ctx.moveTo(-6, -12.5); ctx.lineTo(-6, 2); ctx.moveTo(3, -12.5); ctx.lineTo(3, 2); ctx.strokeStyle = bg; ctx.lineWidth = Math.max(1, 0.9 * px); ctx.stroke();
      P(ctx, [-15.5, 3, 14, 3, 14, 7, -15.5, 7]); ctx.fillStyle = fg; ctx.fill();
      // the chest: a box with a lid and a handle
      P(ctx, [13, -4, 19, -4, 19, 3, 13, 3]); FS(ctx, fg, bg, Math.max(1, 0.8 * px));
      L(ctx, 13.6, -1.2, 18.4, -1.2, bg, Math.max(0.8, 0.6 * px));
      L(ctx, -15, 5, -19, 9, fg, 2);
      for (var w = -1; w <= 1; w += 2) {
        var cx = w < 0 ? -8 : 7, r = w < 0 ? 6.6 : 5.6;
        O(ctx, cx, 10, r); FS(ctx, bg, fg, Math.max(2.4, 1.2 * px));
        if (big) { ctx.beginPath(); for (var k = 0; k < 3; k++) { var a = k * Math.PI / 3; ctx.moveTo(cx + Math.cos(a) * r, 10 + Math.sin(a) * r); ctx.lineTo(cx - Math.cos(a) * r, 10 - Math.sin(a) * r); } ctx.strokeStyle = fg; ctx.lineWidth = 1.1; ctx.stroke(); }
        O(ctx, cx, 10, 1.8); ctx.fillStyle = fg; ctx.fill();
      }
    },
    // a spyglass: three draws stepping down to the eyepiece, the objective cell at the front
    scouts: function (ctx, fg, bg, px, big) {
      ctx.save(); ctx.rotate(-0.5);
      P(ctx, [-2, -5.4, 13, -6.2, 13, 6.2, -2, 5.4]); ctx.fillStyle = fg; ctx.fill();
      P(ctx, [13, -7.4, 17, -7.4, 17, 7.4, 13, 7.4]); ctx.fill();
      P(ctx, [-10, -4, -2, -4, -2, 4, -10, 4]); ctx.fill();
      P(ctx, [-16, -2.8, -10, -2.8, -10, 2.8, -16, 2.8]); ctx.fill();
      P(ctx, [-18, -1.6, -16, -1.6, -16, 1.6, -18, 1.6]); ctx.fill();
      ctx.beginPath(); ctx.moveTo(-2, -5); ctx.lineTo(-2, 5); ctx.moveTo(-10, -3.6); ctx.lineTo(-10, 3.6); ctx.moveTo(13, -6); ctx.lineTo(13, 6);
      ctx.strokeStyle = bg; ctx.lineWidth = Math.max(1, 0.85 * px); ctx.stroke();
      if (big) { L(ctx, 1, -2.6, 11, -3, bg, 0.7 * px); }
      ctx.restore();
    },
    // a recruiting drum: shell, hoops, the cords in a zigzag, sticks, a ribbon streaming from the hoop
    sergeant: function (ctx, fg, bg, px, big, ac) {
      ctx.beginPath(); ctx.moveTo(10, -9); ctx.quadraticCurveTo(14, -14, 13, -4); ctx.quadraticCurveTo(15.5, 2, 12.5, 6); ctx.lineTo(11, -1); ctx.quadraticCurveTo(12, -6, 10, -7); ctx.closePath();
      ctx.fillStyle = ac; ctx.fill();
      ctx.beginPath(); ctx.moveTo(12, -9.5); ctx.quadraticCurveTo(17, -11, 17, -2); ctx.lineTo(14.6, -5); ctx.quadraticCurveTo(15, -8, 12, -8); ctx.closePath(); ctx.fill();
      P(ctx, [-12, -6, 12, -6, 12, 10, -12, 10]); ctx.fillStyle = fg; ctx.fill();
      E(ctx, 0, -6, 12, 3.6); FS(ctx, bg, fg, Math.max(1.6, 1.1 * px));
      E(ctx, 0, 10, 12, 3.6, 0); ctx.fillStyle = fg; ctx.fill();
      ctx.beginPath(); ctx.moveTo(-12, -2.6); ctx.lineTo(12, -2.6); ctx.moveTo(-12, 7.4); ctx.lineTo(12, 7.4); ctx.strokeStyle = bg; ctx.lineWidth = Math.max(1, 0.8 * px); ctx.stroke();
      ctx.beginPath(); var zz = big ? 6 : 4; for (var i = 0; i <= zz; i++) { var xx = -10 + i * 20 / zz; ctx.lineTo(xx, i % 2 ? 6 : -1.6); } ctx.lineWidth = Math.max(1, 0.85 * px); ctx.stroke();
      L(ctx, -3, -9, -13, -16, fg, 2.2); L(ctx, 3, -9.4, 9, -17.5, fg, 2.2);
      O(ctx, -3, -9, 1.6); ctx.fillStyle = fg; ctx.fill(); O(ctx, 3, -9.4, 1.6); ctx.fill();
    }
  };
  var UPGRADE_COLOR = { powder: C.charcoal, cartridges: C.blue, bayonet: C.blue, grapeshot: C.charcoal, sabres: C.ochreDk, surgeon: C.green, scouts: C.ink, sergeant: C.blue };
  function upgradeIcon(ctx, id, x, y, size, opts) {
    opts = opts || {};
    var fn = UPGRADE_ICON[id]; if (!fn) return;
    var s = size / 32, fg = opts.color || UPGRADE_COLOR[id] || C.ink, bg = opts.bg || C.paper, big = size >= 30;
    ctx.save(); ctx.translate(x, y); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    if (opts.ring) { O(ctx, 0, 0, size / 2 - 0.5); FS(ctx, bg, fg, Math.max(1.4, size * 0.05)); ctx.scale(0.72, 0.72); }
    ctx.scale(s, s);
    fn(ctx, fg, bg, 1 / s, big, opts.accent || C.red);
    ctx.restore();
  }

  // ======================================================================
  // THE CAMPAIGN MAP: an engraved chart of the coast, Massachusetts to South Carolina.
  // North is up (a turned chart read badly at phone size). Design aspect 0.6; other boxes are filled with a mild stretch (<= 10%), so
  // MAP_PLACES (fractions of the box) hold for every box.
  // ======================================================================
  // projection: north up; the frame runs from lon -83.0 to -69.0 (Cape Cod well inside) and lat 29.5 to 48.0
  var MAP_ROT = 0, MAP_K = Math.cos(37.5 * Math.PI / 180), MAP_C = [-76.0, 38.75], MAP_SPAN = [14 * Math.cos(37.5 * Math.PI / 180), 18.5];
  function mapUV(lat, lon) {
    var X = (lon - MAP_C[0]) * MAP_K, Y = lat - MAP_C[1];
    var xr = X * Math.cos(MAP_ROT) - Y * Math.sin(MAP_ROT), yr = X * Math.sin(MAP_ROT) + Y * Math.cos(MAP_ROT);
    return [0.5 + xr / MAP_SPAN[0], 0.5 - yr / MAP_SPAN[1]];
  }
  // true positions; Williamsburg and Yorktown (12 miles apart) are drawn apart so their markers keep 30 px at 360 wide
  var MAP_GEO = {
    boston: [42.36, -71.06], saratoga: [43.0, -73.64], stonypoint: [41.24, -73.97], trenton: [40.22, -74.76],
    williamsburg: [37.5, -77.25], yorktown: [37.0, -76.25], marion: [33.82, -79.37], cowpens: [35.13, -81.82]
  };
  var MAP_TRUE = { williamsburg: [37.27, -76.71], yorktown: [37.24, -76.51] };
  var MAP_PLACES = {};
  for (var mp in MAP_GEO) { var uv = mapUV(MAP_GEO[mp][0], MAP_GEO[mp][1]); MAP_PLACES[mp] = { x: +uv[0].toFixed(3), y: +uv[1].toFixed(3) }; }
  // the mainland, Bay of Fundy to Florida, then round the back of the frame
  var COAST = [[48.6, -64.6], [47.0, -64.8], [46.2, -64.5], [45.75, -64.8], [45.5, -65.6], [45.3, -66.3], [45.1, -67.0], [44.9, -67.15], [44.65, -67.4], [44.5, -67.9], [44.4, -68.3], [44.25, -68.6],
    [44.45, -68.8], [44.6, -68.9], [44.3, -69.05], [44.0, -69.2], [43.9, -69.6], [43.75, -69.9], [43.65, -70.25], [43.45, -70.35], [43.3, -70.55], [43.08, -70.7], [42.9, -70.8], [42.75, -70.8],
    [42.66, -70.62], [42.55, -70.85], [42.45, -70.92], [42.37, -71.03], [42.3, -70.93], [42.25, -70.8], [42.1, -70.66], [41.95, -70.6], [41.77, -70.52], [41.74, -70.25], [41.78, -70.02],
    [41.95, -70.04], [42.03, -70.13], [42.05, -70.2], [42.08, -70.24], [42.07, -70.1], [42.0, -69.99], [41.85, -69.94], [41.67, -69.94], [41.65, -70.05], [41.62, -70.3], [41.55, -70.6],
    [41.53, -70.67], [41.65, -70.72], [41.75, -70.7], [41.6, -70.85], [41.5, -71.0], [41.48, -71.18], [41.7, -71.2], [41.8, -71.38], [41.6, -71.42], [41.45, -71.45], [41.37, -71.5],
    [41.33, -71.85], [41.31, -72.1], [41.27, -72.4], [41.26, -72.9], [41.15, -73.2], [41.05, -73.5], [40.95, -73.73], [40.82, -73.8], [40.75, -73.95], [40.7, -74.02], [40.65, -74.1],
    [40.55, -74.22], [40.48, -74.25], [40.45, -74.05], [40.47, -73.99], [40.4, -73.98], [40.2, -74.0], [40.0, -74.05], [39.8, -74.1], [39.6, -74.2], [39.4, -74.4], [39.2, -74.65],
    [39.0, -74.8], [38.93, -74.9], [39.1, -74.9], [39.25, -75.05], [39.42, -75.3], [39.58, -75.48], [39.68, -75.52], [39.6, -75.66], [39.38, -75.64], [39.15, -75.55], [38.95, -75.42],
    [38.78, -75.1], [38.45, -75.05], [38.2, -75.15], [37.95, -75.35], [37.6, -75.6], [37.3, -75.8], [37.12, -75.92],
    [37.3, -75.88], [37.55, -75.8], [37.8, -75.7], [38.0, -75.68], [38.2, -75.82], [38.4, -75.98], [38.65, -76.05], [38.9, -76.02], [39.1, -76.0], [39.3, -75.92], [39.5, -75.88], [39.6, -75.93],
    [39.5, -76.28], [39.3, -76.5], [39.1, -76.6], [38.9, -76.66], [38.6, -76.7], [38.38, -76.62], [38.2, -76.58], [38.15, -76.65], [38.12, -76.62], [38.0, -76.6], [37.85, -76.58],
    [37.65, -76.58], [37.6, -76.66], [37.55, -76.62], [37.42, -76.55], [37.28, -76.56], [37.22, -76.52], [37.12, -76.46], [37.02, -76.42], [36.98, -76.5], [36.93, -76.45], [36.9, -76.3],
    [36.93, -76.0], [36.55, -76.0], [36.2, -76.0], [36.05, -76.4], [35.92, -76.4], [35.85, -76.05], [35.5, -76.2], [35.3, -76.55], [35.35, -76.9], [35.1, -76.75], [34.95, -76.75],
    [34.75, -76.75], [34.68, -76.9], [34.6, -77.3], [34.45, -77.5], [34.25, -77.8], [34.0, -77.92],
    [33.85, -77.96], [33.9, -78.1], [33.9, -78.6], [33.7, -78.9], [33.5, -79.05], [33.35, -79.15], [33.2, -79.25], [33.0, -79.45], [32.8, -79.75], [32.75, -79.9], [32.65, -80.0],
    [32.55, -80.25], [32.45, -80.5], [32.3, -80.6], [32.15, -80.75], [32.03, -80.9], [31.8, -81.1], [31.5, -81.25], [31.15, -81.4], [30.7, -81.45], [30.3, -81.4], [29.9, -81.3],
    [29.5, -81.15], [29.0, -80.9], [28.5, -80.6], [27.0, -80.1], [24.0, -80.5], [24.0, -95], [52, -95], [52, -64.6]];
  var LONG_ISLAND = [[40.7, -74.02], [40.63, -74.04], [40.57, -74.0], [40.58, -73.75], [40.6, -73.4], [40.65, -73.1], [40.75, -72.75], [40.85, -72.4], [40.95, -72.1], [41.07, -71.86],
    [41.0, -72.05], [41.1, -72.2], [41.15, -72.35], [41.0, -72.6], [40.95, -72.9], [40.95, -73.2], [40.9, -73.5], [40.85, -73.75], [40.78, -73.92]];
  var NOVA_SCOTIA = [[45.8, -64.3], [45.1, -64.4], [44.6, -65.7], [43.8, -66.1], [43.45, -65.6], [44.0, -64.7], [44.5, -63.5], [44.7, -63.0], [45.0, -61.9], [45.3, -61.0], [45.7, -61.4], [45.65, -62.6], [45.9, -63.5]];
  var ISLANDS = [
    [[41.48, -70.6], [41.42, -70.45], [41.35, -70.5], [41.33, -70.8], [41.43, -70.78]],
    [[41.3, -70.2], [41.25, -69.97], [41.24, -70.2]],
    // the Outer Banks, enclosing Pamlico and Albemarle Sounds
    [[36.9, -75.99], [36.55, -75.87], [36.2, -75.74], [35.9, -75.6], [35.6, -75.46], [35.25, -75.5], [35.2, -75.7], [35.1, -76.0], [34.9, -76.25], [34.6, -76.53], [34.66, -76.5],
     [34.95, -76.2], [35.14, -75.95], [35.24, -75.62], [35.6, -75.53], [35.9, -75.67], [36.2, -75.81], [36.55, -75.93], [36.85, -76.0]]
  ];
  var RIVERS = [
    // the Hudson, Albany, Saratoga, Wood Creek to Lake Champlain and the Richelieu
    [[40.7, -74.02], [40.9, -73.93], [41.1, -73.9], [41.24, -73.96], [41.4, -73.95], [41.7, -73.95], [42.0, -73.92], [42.25, -73.8], [42.65, -73.75], [43.0, -73.62], [43.3, -73.58], [43.55, -73.42]],
    [[45.05, -73.3], [45.4, -73.25], [46.05, -73.1]],
    [[42.78, -73.68], [42.82, -73.95], [42.95, -74.6], [43.1, -75.2], [43.2, -75.6]],
    [[41.27, -72.35], [41.55, -72.6], [41.8, -72.62], [42.1, -72.6], [42.6, -72.55], [43.3, -72.4], [44.0, -72.1]],
    [[39.66, -75.56], [39.85, -75.3], [39.95, -75.13], [40.1, -74.85], [40.22, -74.76], [40.55, -75.05], [40.9, -75.1], [41.35, -74.7], [41.9, -75.2], [42.2, -75.4]],
    [[39.58, -76.05], [39.9, -76.4], [40.25, -76.9], [40.85, -76.8], [41.25, -76.85], [42.0, -76.4]],
    [[38.14, -76.63], [38.3, -76.95], [38.38, -77.1], [38.8, -77.05], [39.0, -77.25], [39.3, -77.75], [39.6, -78.3]],
    [[37.6, -76.62], [37.78, -76.76], [38.3, -77.45], [38.55, -77.9]],
    [[37.25, -76.54], [37.35, -76.65], [37.5, -76.81], [37.7, -77.1], [37.85, -77.5]],
    [[36.96, -76.47], [37.1, -76.62], [37.2, -76.78], [37.3, -77.1], [37.32, -77.25], [37.53, -77.43], [37.6, -77.9], [37.7, -78.5]],
    [[36.0, -76.65], [36.3, -77.2], [36.5, -77.6]],
    [[33.95, -77.95], [34.25, -77.95], [34.6, -78.4], [35.05, -78.85]],
    // Pee Dee and Lynches (Snow's Island between), the Santee with the Congaree and Wateree, the Broad
    [[33.35, -79.2], [33.6, -79.2], [33.85, -79.35], [34.2, -79.6], [34.6, -79.85], [35.2, -80.1]],
    [[33.85, -79.37], [34.1, -79.9], [34.5, -80.3]],
    [[33.2, -79.25], [33.35, -79.6], [33.5, -80.2], [33.65, -80.6], [33.8, -80.85], [33.99, -81.05]],
    [[33.65, -80.6], [33.8, -80.6], [34.25, -80.7], [34.7, -80.9]],
    [[33.99, -81.05], [34.5, -81.45], [35.1, -81.65], [35.4, -81.85]],
    [[32.03, -80.9], [32.3, -81.3], [33.0, -81.8], [33.5, -82.05]],
    [[44.1, -76.3], [44.6, -75.6], [45.0, -74.8], [45.4, -73.9], [45.5, -73.55], [46.05, -73.1], [46.35, -72.5], [46.8, -71.2], [47.4, -70.3], [48.1, -69.5], [48.6, -68.5]],
    [[42.88, -78.92], [43.25, -79.05]]
  ];
  var GREAT_LAKES = [
    [[43.27, -79.8], [43.42, -79.68], [43.63, -79.42], [43.8, -79.0], [43.88, -78.6], [43.95, -78.2], [43.98, -77.7], [43.93, -77.3], [44.02, -77.0], [44.18, -76.65], [44.23, -76.48],
     [44.1, -76.25], [43.85, -76.2], [43.6, -76.22], [43.46, -76.5], [43.3, -76.95], [43.26, -77.5], [43.33, -78.0], [43.37, -78.5], [43.3, -78.9], [43.25, -79.07], [43.2, -79.4], [43.22, -79.7]],
    [[42.88, -78.9], [42.55, -79.4], [42.13, -80.1], [41.9, -80.8], [41.5, -81.7], [41.4, -82.5], [41.7, -83.45], [42.0, -83.1], [42.05, -82.6], [41.98, -82.5], [42.3, -81.9],
     [42.6, -81.3], [42.65, -80.4], [42.6, -80.0], [42.85, -79.5], [42.88, -79.0]]
  ];
  var LAKES = [[[43.55, -73.42], [44.0, -73.38], [44.5, -73.3], [44.8, -73.25], [45.05, -73.3]], [[43.42, -73.71], [43.85, -73.42]]];
  // province names lettered along gentle arcs: [text, lat, lon, size, bend (+ arches up)]
  var MAP_NAMES = [['NEW YORK', 42.35, -75.7, 1, 0.5], ['PENNSYLVANIA', 40.85, -78.2, 1, 0.5], ['VIRGINIA', 37.3, -79.9, 1, 0.5], ['NORTH CAROLINA', 35.95, -79.1, 1, 0.4],
    ['S. CAROLINA', 32.9, -81.4, 0.8, 0.3], ['NEW ENGLAND', 44.15, -71.4, 0.85, 0.4], ['CANADA', 46.9, -75.0, 1, 0.3]];
  function mapBase(ctx, x, y, w, h, opts) {
    opts = opts || {};
    var i, j, r = rng(77), k = Math.min(w / 360, h / 600);
    function pt(lat, lon) { var u = mapUV(lat, lon); return [x + u[0] * w, y + u[1] * h]; }
    function path(a, close) { ctx.beginPath(); for (var n = 0; n < a.length; n++) { var p = pt(a[n][0], a[n][1]); if (n) ctx.lineTo(p[0], p[1]); else ctx.moveTo(p[0], p[1]); } if (close) ctx.closePath(); }
    ctx.save();
    ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    // the sea: paper, hatched in close horizontal strokes
    ctx.fillStyle = '#E7E2D2'; ctx.fillRect(x, y, w, h);
    ctx.beginPath();
    for (var yy = y + 2; yy < y + h; yy += 3.2 * Math.max(0.8, k)) { ctx.moveTo(x, yy); ctx.lineTo(x + w, yy); }
    ctx.strokeStyle = 'rgba(47,74,107,0.2)'; ctx.lineWidth = 0.6; ctx.stroke();
    // engraved water-lines following the coast: stroke wide in ink and paper, then lay the land over
    var lands = [COAST, LONG_ISLAND, NOVA_SCOTIA].concat(ISLANDS), ws = [6, 3.6, 1.8];
    for (j = 0; j < ws.length; j++) {
      for (i = 0; i < lands.length; i++) { path(lands[i], true); ctx.strokeStyle = 'rgba(47,74,107,0.32)'; ctx.lineWidth = ws[j] * k + 1.2; ctx.stroke(); }
      for (i = 0; i < lands.length; i++) { path(lands[i], true); ctx.strokeStyle = '#E7E2D2'; ctx.lineWidth = ws[j] * k; ctx.stroke(); }
    }
    for (i = 0; i < lands.length; i++) { path(lands[i], true); FS(ctx, C.paper, C.ink, Math.max(1, 1.3 * k)); }
    // the mountains: rows of small hatched humps along the Blue Ridge and Alleghenies
    var ridge = [[34.7, -83.9], [35.6, -82.9], [36.5, -81.7], [37.4, -80.4], [38.4, -79.5], [39.4, -78.7], [40.2, -77.7], [40.9, -76.5], [41.5, -75.6]];
    for (i = 0; i + 1 < ridge.length; i++) for (j = 0; j < 4; j++) {
      var f = j / 4, la = ridge[i][0] + (ridge[i + 1][0] - ridge[i][0]) * f + (r() - 0.5) * 0.5, lo = ridge[i][1] + (ridge[i + 1][1] - ridge[i][1]) * f - 0.5 + r() * 0.6;
      var p = pt(la, lo), mw = (6 + r() * 3) * k, mh = mw * 0.7;
      ctx.beginPath(); ctx.moveTo(p[0] - mw, p[1]); ctx.quadraticCurveTo(p[0] - mw * 0.2, p[1] - mh * 1.6, p[0] + mw * 0.15, p[1] - mh); ctx.quadraticCurveTo(p[0] + mw * 0.6, p[1] - mh * 0.6, p[0] + mw, p[1]);
      ctx.fillStyle = C.paperDk; ctx.fill(); ctx.strokeStyle = 'rgba(43,33,24,0.6)'; ctx.lineWidth = 0.8; ctx.stroke();
      ctx.beginPath(); for (var hh = 0; hh < 3; hh++) { ctx.moveTo(p[0] + mw * (0.2 + hh * 0.22), p[1] - mh * (0.85 - hh * 0.25)); ctx.lineTo(p[0] + mw * (0.05 + hh * 0.22), p[1] - 1); }
      ctx.strokeStyle = 'rgba(43,33,24,0.4)'; ctx.lineWidth = 0.6; ctx.stroke();
    }
    // rivers and lakes
    for (i = 0; i < RIVERS.length; i++) { path(RIVERS[i]); ctx.strokeStyle = 'rgba(47,74,107,0.75)'; ctx.lineWidth = Math.max(0.8, (i < 1 || (i >= 6 && i <= 9) ? 1.5 : 1.0) * k); ctx.stroke(); }
    for (i = 0; i < GREAT_LAKES.length; i++) {
      path(GREAT_LAKES[i], true); ctx.fillStyle = '#E7E2D2'; ctx.fill();
      ctx.save(); ctx.clip(); var lb = pt(44.3, -83.6), le = pt(41.4, -76); hatchRect(ctx, lb[0], lb[1], le[0], le[1], 3.2 * Math.max(0.8, k), 'rgba(47,74,107,0.25)', 0.6); ctx.restore();
      path(GREAT_LAKES[i], true); ctx.strokeStyle = C.ink; ctx.lineWidth = Math.max(0.8, k); ctx.stroke();
    }
    for (i = 0; i < LAKES.length; i++) { path(LAKES[i]); ctx.strokeStyle = C.ink; ctx.lineWidth = 3.4 * k; ctx.stroke(); ctx.strokeStyle = '#E7E2D2'; ctx.lineWidth = 2 * k; ctx.stroke(); }
    // province names, faint, lettered along gentle arcs (engravers' convention)
    ctx.fillStyle = 'rgba(43,33,24,0.4)'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    for (i = 0; i < MAP_NAMES.length; i++) {
      var nm = MAP_NAMES[i], q = pt(nm[1], nm[2]), fs = Math.max(7, Math.round(9.5 * k * (nm[3] || 1)));
      ctx.font = fs + 'px ' + FONT_SC;
      var chs = nm[0].split(''), adv = [], tot = 0, tr = fs * 0.18;
      for (j = 0; j < chs.length; j++) { adv.push(ctx.measureText(chs[j]).width + tr); tot += adv[j]; }
      var Rr = tot / Math.max(0.05, nm[4] || 0.4), a0 = -tot / 2 / Rr, run = 0;
      for (j = 0; j < chs.length; j++) {
        var an = a0 + (run + adv[j] / 2) / Rr; run += adv[j];
        ctx.save(); ctx.translate(q[0] + Math.sin(an) * Rr, q[1] + Rr - Math.cos(an) * Rr); ctx.rotate(an); ctx.fillText(chs[j], 0, 0); ctx.restore();
      }
    }
    ctx.save(); var oc = pt(33.6, -73.6); ctx.translate(oc[0], oc[1]); ctx.rotate(-0.12);
    ctx.font = 'italic ' + Math.round(15 * k) + 'px ' + FONT; ctx.fillStyle = 'rgba(43,33,24,0.42)'; ctx.fillText('Atlantic  Ocean', 0, 0); ctx.restore();
    // the compass rose, in the sea, north turned with the chart
    var cr = pt(36.4, -72.2);
    compassRose(ctx, cr[0], cr[1], 28 * k, -MAP_ROT);
    // the cartouche for the title, in the sea at the bottom right (no campaign place there)
    if (opts.cartouche !== false) cartouche(ctx, x + w * 0.66, y + h * 0.9, w * 0.5, h * 0.075, opts.title != null ? opts.title : 'The Seat of War', opts.subtitle != null ? opts.subtitle : 'in the Colonies, 1775-1781');
    // a double ruled border
    ctx.strokeStyle = C.ink; ctx.lineWidth = 2; ctx.strokeRect(x + 3, y + 3, w - 6, h - 6);
    ctx.lineWidth = 0.8; ctx.strokeRect(x + 7, y + 7, w - 14, h - 14);
    ctx.restore();
  }
  function compassRose(ctx, x, y, R, rot) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
    O(ctx, 0, 0, R * 0.62); ctx.strokeStyle = C.ink; ctx.lineWidth = 0.8; ctx.stroke();
    O(ctx, 0, 0, R * 0.55); ctx.stroke();
    for (var i = 0; i < 8; i++) {
      var a = i * Math.PI / 4 - Math.PI / 2, l = i % 2 ? R * 0.55 : R, wd = i % 2 ? R * 0.1 : R * 0.16;
      var tx = Math.cos(a) * l, ty = Math.sin(a) * l, nx = -Math.sin(a) * wd, ny = Math.cos(a) * wd;
      P(ctx, [0, 0, nx, ny, tx, ty]); FS(ctx, C.paper, C.ink, 0.8);
      P(ctx, [0, 0, -nx, -ny, tx, ty]); FS(ctx, i === 0 ? C.red : C.ink, C.ink, 0.8);
    }
    O(ctx, 0, 0, R * 0.08); FS(ctx, C.paper, C.ink, 0.8);
    // the fleur-de-lis convention for north: a small trefoil on the north point
    var ny2 = -R - R * 0.12;
    ctx.beginPath(); ctx.moveTo(0, ny2 - R * 0.14); ctx.quadraticCurveTo(R * 0.12, ny2, 0, ny2 + R * 0.06); ctx.quadraticCurveTo(-R * 0.12, ny2, 0, ny2 - R * 0.14); ctx.fillStyle = C.ink; ctx.fill();
    ctx.font = Math.round(R * 0.36) + 'px ' + FONT_SC; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = C.ink;
    ctx.fillText('N', 0, -R - R * 0.42);
    ctx.restore();
  }
  function cartouche(ctx, cx, cy, w, h, title, sub) {
    ctx.save(); ctx.lineJoin = 'round';
    var x0 = cx - w / 2, y0 = cy - h / 2;
    // scrolled ends, a ruled panel
    for (var sd = -1; sd <= 1; sd += 2) {
      var ex = cx + sd * w / 2;
      ctx.beginPath(); ctx.moveTo(ex, y0); ctx.quadraticCurveTo(ex + sd * h * 0.55, y0 - h * 0.05, ex + sd * h * 0.42, cy - h * 0.05);
      ctx.quadraticCurveTo(ex + sd * h * 0.3, cy + h * 0.2, ex + sd * h * 0.12, cy + h * 0.05);
      ctx.moveTo(ex, y0 + h); ctx.quadraticCurveTo(ex + sd * h * 0.55, y0 + h * 1.05, ex + sd * h * 0.42, cy + h * 0.05);
      ctx.strokeStyle = C.ink; ctx.lineWidth = 1.1; ctx.stroke();
      O(ctx, ex + sd * h * 0.2, cy, h * 0.08); FS(ctx, C.ink, null, 0);
    }
    ctx.fillStyle = C.paper; ctx.fillRect(x0, y0, w, h);
    ctx.strokeStyle = C.ink; ctx.lineWidth = 1.4; ctx.strokeRect(x0, y0, w, h);
    ctx.lineWidth = 0.6; ctx.strokeRect(x0 + 3, y0 + 3, w - 6, h - 6);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = C.ink;
    if (title) { ctx.font = Math.round(h * 0.4) + 'px ' + FONT_SC; ctx.fillText(title, cx, cy - (sub ? h * 0.14 : 0)); }
    if (sub) { ctx.font = 'italic ' + Math.round(h * 0.24) + 'px ' + FONT; ctx.fillText(sub, cx, cy + h * 0.24); }
    ctx.restore();
  }

  // ---------- vignettes: small roundel pictures for the eight places (read at about 44 px) ----------
  function mast(ctx, mx, base, top, yw, lw) {
    L(ctx, mx, base, mx, top, C.ink, lw);
    for (var i = 0; i < yw.length; i++) { var yy = base + (top - base) * yw[i][0]; L(ctx, mx - yw[i][1], yy, mx + yw[i][1], yy, C.ink, lw * 1.2); }
  }
  function hatchRect(ctx, x0, y0, x1, y1, gap, col, lw) { ctx.beginPath(); for (var y = y0 + gap / 2; y < y1; y += gap) { ctx.moveTo(x0, y); ctx.lineTo(x1, y); } ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.stroke(); }
  //X8-BEGIN
  // ======================================================================
  // CAMPAIGN THEMES, tier 2 and the end (v8): stonypoint (night), marion (swamp), cowpens (pine woods),
  // yorktown (siege lines). Same calls as v7: town / street / paper / field / hall with { theme, stage }.
  // Each theme is one record in X8: stat (cached street layer), live (scrolling marks), plan (scenery),
  // end (the piece that closes the street), props (battle-field edges). See ART-DIRECTION.md, "Campaign themes (v8)".
  // ======================================================================
  var NT = { sky: '#2C3444', far: '#222937', water: '#3A4456', waterLt: '#5B6780', ground: '#566070', groundLt: '#6E7887',
    bank: '#7B8492', road: '#CDD0C7', roadDk: '#B4B8B1', rock: '#666E7B', rockDk: '#434955', rockLt: '#A5ACB6', earth: '#5D5A55',
    earthLt: '#7A766E', log: '#574838', logLt: '#8A7964', moon: '#F1EEDF', rim: 'rgba(238,236,222,0.9)', glint: 'rgba(236,234,214,0.55)' };
  var SW = { water: '#6F7B70', waterDk: '#5C685E', bank: '#B6BA9C', bark: '#7A6E5E', barkDk: '#5A5046', crown: '#5F6E52', crownLt: '#7F8C6C', moss: '#B9BCAA', fog: 'rgba(238,240,230,0.62)', palm: '#4F6B49', palmLt: '#7D9370' };
  var PW = { needle: '#56704A', needleDk: '#3E5636', bark: '#8A6A4C', barkDk: '#5E4632', grass: 'rgba(150,120,50,0.5)', clay: '#D6B999', hill: '#E6DCBC' };
  var YK = { earth: '#CDB88C', earthDk: '#A8946A', wicker: '#9A7C4E', wickerDk: '#6E5634', canvas: '#F2EADA', canvasDk: '#C9BEA6', ditch: '#7E6C50', haze: 'rgba(244,238,224,0.55)' };
  THEMES.stonypoint = { id: 'stonypoint', name: 'Stony Point', years: '1779', paper: '#BFC4C9', ground: NT.ground, road: NT.road, verge: NT.bank, night: true, split: 3, cull: 1.4,
    tree: 'cedar', fence: null, field: 'rgba(246,245,234,0.55)' };
  THEMES.marion = { id: 'marion', name: 'Marion', years: '1780-81', paper: '#DFE1D2', ground: SW.water, road: '#DDD1AB', verge: SW.bank, cull: 1.6,
    tree: 'cypress', fence: null, field: 'rgba(70,90,70,0.07)' };
  THEMES.cowpens = { id: 'cowpens', name: 'Cowpens', years: '1781', paper: '#F4EBD8', ground: '#EAE0C5', road: PW.clay, verge: '#E3D8B6', cull: 1.8,
    tree: 'longleaf', fence: 'rail', field: 'rgba(122,85,18,0.06)' };
  THEMES.yorktown = { id: 'yorktown', name: 'Yorktown', years: '1781', paper: '#EFE3C9', ground: '#E3D4B0', road: '#D7C59E', verge: '#DCCFA8', cull: 1.2,
    tree: 'autumn', fence: null, field: 'rgba(110,90,60,0.08)' };

  function wp(cam, X, z, h) { return cam.pt(X, z / (cam.dz || 2.2), h || 0); }
  function wseg(ctx, cam, a, b) { var p = wp(cam, a[0], a[1], a[2]), q = wp(cam, b[0], b[1], b[2]); ctx.moveTo(p[0], p[1]); ctx.lineTo(q[0], q[1]); }
  function wpoly(ctx, cam, a) { ctx.beginPath(); for (var i = 0; i < a.length; i++) { var q = wp(cam, a[i][0], a[i][1], a[i][2]); if (i) ctx.lineTo(q[0], q[1]); else ctx.moveTo(q[0], q[1]); } ctx.closePath(); }
  function strokesH(ctx, w, y0, y1, n, r, col, lw, pw) {
    ctx.beginPath();
    for (var i = 0; i < n; i++) { var y = y1 - Math.pow(r(), pw || 1) * (y1 - y0), x = r() * w, l = 10 + r() * 40; ctx.moveTo(x, y); ctx.lineTo(x + l, y); }
    ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.stroke();
  }
  // the road and its verges: ground already filled; verge strips, the road, ruts, edges
  function roadBase(ctx, cam, far, verge, road, ruts, edge) {
    if (verge) { camPoly(ctx, cam, [[-1.62, -0.3], [-1.04, -0.3], [-1.04, far], [-1.62, far]]); ctx.fillStyle = verge; ctx.fill(); camPoly(ctx, cam, [[1.04, -0.3], [1.62, -0.3], [1.62, far], [1.04, far]]); ctx.fill(); }
    camPoly(ctx, cam, [[-1.04, -0.3], [1.04, -0.3], [1.04, far], [-1.04, far]]); ctx.fillStyle = road; ctx.fill();
    if (ruts) { ctx.fillStyle = ruts; var ru = [-0.5, -0.36, 0.36, 0.5]; for (var i = 0; i < 4; i++) { camPoly(ctx, cam, [[ru[i] - 0.03, -0.3], [ru[i] + 0.03, -0.3], [ru[i] + 0.03, far], [ru[i] - 0.03, far]]); ctx.fill(); } }
    var a = cam.pt(-1.04, -0.3), b = cam.pt(-1.04, far); ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]);
    a = cam.pt(1.04, -0.3); b = cam.pt(1.04, far); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]);
    ctx.strokeStyle = edge || 'rgba(43,33,24,0.75)'; ctx.lineWidth = 1.2; ctx.stroke();
  }
  // short marks scattered over the ground and scrolling with the march (step in depth units)
  function scatter(ctx, cam, sc, step, maxD, n0, xs, fn) {
    var i0 = Math.floor(sc / step);
    for (var i = i0; i < i0 + n0; i++) {
      var d = i * step - sc; if (d < -0.3) continue; if (d > maxD) break;
      var xw = xs(i); if (xw === null) continue;
      var p = cam.pt(xw, d); fn(p, i, cam.half * p[2]);
    }
  }
  // a rock: a lumpy dome standing on the ground, the moon-side facet lit, a crack, a hatched shadow
  function boulder(ctx, cam, X, z, r, pal, seed) {
    var b = wp(cam, X, z, 0), R = r * cam.half * b[2]; if (R < 0.7) return;
    var rr = rng(seed), pts = [b[0] - R * 1.2, b[1] + R * 0.12], i, n = 7, top = [];
    for (i = 1; i < n; i++) { var a = Math.PI + i / n * Math.PI, q = R * (0.8 + rr() * 0.3); top.push(b[0] + Math.cos(a) * q * 1.15, b[1] + Math.sin(a) * q * (0.85 + rr() * 0.2)); }
    pts = pts.concat(top, [b[0] + R * 1.2, b[1] + R * 0.12, b[0] + R * 0.3, b[1] + R * 0.26, b[0] - R * 0.5, b[1] + R * 0.24]);
    if (!pal.noShadow) hShadow(ctx, b[0] + R * 0.9, b[1] + R * 0.18, R * 0.9, R * 0.22, 1.2);
    P(ctx, pts); FS(ctx, pal.mid, C.ink, Math.max(0.6, R * 0.07));
    P(ctx, [pts[0], pts[1], top[0], top[1], top[2], top[3], top[4], top[5], b[0] - R * 0.05, b[1] - R * 0.15, b[0] - R * 0.45, b[1] + R * 0.12]); ctx.fillStyle = pal.lt; ctx.fill();
    if (R > 3) { ctx.beginPath(); ctx.moveTo(b[0] + R * 0.2, b[1] - R * 0.6); ctx.lineTo(b[0] + R * 0.35, b[1] - R * 0.15); ctx.lineTo(b[0] + R * 0.25, b[1] + R * 0.15); ctx.strokeStyle = 'rgba(20,16,12,0.6)'; ctx.lineWidth = Math.max(0.5, R * 0.05); ctx.stroke(); }
    P(ctx, pts); ctx.strokeStyle = C.ink; ctx.lineWidth = Math.max(0.6, R * 0.07); ctx.stroke();
  }
  // abatis: felled trees, butts away from the road, their sharpened branches pointing at the attackers (the viewer)
  function abatis(ctx, cam, sd, x, zA, zB, seed, pale) {
    var rr = rng(seed), z, u, lw, k, j;
    ctx.save(); ctx.lineCap = 'round';
    var trees = [];
    for (z = zB; z >= zA; z -= 0.5 + rr() * 0.25) trees.push(z);
    for (var t = 0; t < trees.length; t++) {
      z = trees[t];
      var b0 = [sd * (x + 0.38 + rr() * 0.1), z + 0.3, 0.05], b1 = [sd * (x - 0.05), z - 0.12, 0.16];
      u = cam.half * cam.s(z / (cam.dz || 2.2)); lw = Math.max(1, 0.06 * u);
      var br = [], tips = [];
      for (k = 0; k < 6; k++) {
        var f = 0.3 + k * 0.14, p = [b0[0] + (b1[0] - b0[0]) * f, b0[1] + (b1[1] - b0[1]) * f, b0[2] + (b1[2] - b0[2]) * f];
        var e = [p[0] - sd * (rr() * 0.22 - 0.05), p[1] - 0.3 - rr() * 0.18, p[2] + 0.1 + rr() * 0.25];
        br.push([p, e]);
        for (j = 0; j < 2; j++) { var m = [p[0] + (e[0] - p[0]) * 0.55, p[1] + (e[1] - p[1]) * 0.55, p[2] + (e[2] - p[2]) * 0.55], e2 = [m[0] + (j ? 1 : -1) * 0.1, m[1] - 0.16, m[2] + (j ? 0.14 : -0.02)]; br.push([m, e2]); tips.push([m, e2]); }
        tips.push([p, e]);
      }
      ctx.beginPath(); wseg(ctx, cam, b0, b1); ctx.strokeStyle = C.ink; ctx.lineWidth = lw * 1.6; ctx.stroke();
      ctx.beginPath(); wseg(ctx, cam, b0, b1); ctx.strokeStyle = NT.logLt; ctx.lineWidth = lw * 0.6; ctx.stroke();
      ctx.beginPath(); for (k = 0; k < br.length; k++) wseg(ctx, cam, br[k][0], br[k][1]); ctx.strokeStyle = C.ink; ctx.lineWidth = Math.max(0.8, lw * 0.55); ctx.stroke();
      // the sharpened, peeled points: pale
      ctx.beginPath();
      for (k = 0; k < tips.length; k++) { var A = tips[k][0], B = tips[k][1]; wseg(ctx, cam, [A[0] + (B[0] - A[0]) * 0.7, A[1] + (B[1] - A[1]) * 0.7, A[2] + (B[2] - A[2]) * 0.7], B); }
      ctx.strokeStyle = pale || '#E8E2CF'; ctx.lineWidth = Math.max(0.6, lw * 0.35); ctx.stroke();
    }
    ctx.restore();
  }
  // a stunted cedar on the rocks: a narrow dark column, moonlit on its left edge
  function cedar(ctx, cam, X, z, r, opts) {
    var b = wp(cam, X, z, 0), R = r * cam.half * b[2], t = wp(cam, X, z, r * 3.2), rr = rng(Math.round(Math.abs(X * 91 + z * 37) * 10) + 1);
    if (R < 0.5) return;
    ctx.save(); ctx.lineJoin = 'round';
    L(ctx, b[0], b[1], b[0], b[1] - R * 0.6, C.ink, Math.max(1, R * 0.18));
    var pts = [], n = 9, i;
    for (i = 0; i <= n; i++) { var f = i / n, y = b[1] - R * 0.4 + (t[1] - b[1] + R * 0.4) * f, wv = R * 0.55 * (1 - f * 0.85) * (0.8 + rr() * 0.4); pts.push([b[0] - wv, y]); }
    var rgt = [];
    for (i = n; i >= 0; i--) { var f2 = i / n, y2 = b[1] - R * 0.4 + (t[1] - b[1] + R * 0.4) * f2, wv2 = R * 0.55 * (1 - f2 * 0.85) * (0.8 + rr() * 0.4); rgt.push([b[0] + wv2, y2]); }
    var all = pts.concat(rgt), flat = [];
    for (i = 0; i < all.length; i++) flat.push(all[i][0], all[i][1]);
    P(ctx, flat); FS(ctx, opts && opts.day ? C.green : '#2E3A33', C.ink, Math.max(0.7, R * 0.05));
    ctx.beginPath(); for (i = 1; i < pts.length; i++) { ctx.moveTo(pts[i - 1][0] + 0.5, pts[i - 1][1]); ctx.lineTo(pts[i][0] + 0.5, pts[i][1]); }
    ctx.strokeStyle = opts && opts.day ? 'rgba(241,230,207,0.4)' : NT.rim; ctx.lineWidth = Math.max(0.6, R * 0.06); ctx.stroke();
    ctx.restore();
  }
  // bald cypress standing in black water: a flared, buttressed trunk, knees round its foot, a flat-topped tiered crown hung with moss
  function cypress(ctx, cam, X, z, r, opts) {
    var b = wp(cam, X, z, 0), u = cam.half * b[2], R = r * u, sd = Math.round(Math.abs(X * 53 + z * 71) * 10) + 3, rr = rng(sd), i, k;
    if (R < 0.6) return;
    var hgt = r * (opts.hgt || 5.4) * (0.85 + rr() * 0.3), t = wp(cam, X, z, hgt), lw = Math.max(0.7, R * 0.05);
    ctx.save(); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    // reflection lines on the water at the foot
    ctx.beginPath(); for (i = 0; i < 3; i++) { var yy = b[1] + R * (0.15 + i * 0.18), hw = R * (1.3 - i * 0.25); ctx.moveTo(b[0] - hw, yy); ctx.lineTo(b[0] + hw, yy); }
    ctx.strokeStyle = 'rgba(236,238,228,0.55)'; ctx.lineWidth = Math.max(0.5, R * 0.04); ctx.stroke();
    // knees: small rounded cones about the foot (in world, so they sit on the water)
    for (k = 0; k < 4; k++) {
      var kx = X + (rr() - 0.5) * r * 3.2, kz = z - r * (0.2 + rr() * 1.2), kb = wp(cam, kx, kz, 0), kr = r * 0.16 * cam.half * kb[2], kh = kr * (1.8 + rr());
      if (kr < 0.5) continue;
      ctx.beginPath(); ctx.moveTo(kb[0] - kr, kb[1]); ctx.quadraticCurveTo(kb[0] - kr * 0.3, kb[1] - kh, kb[0] + kr * 0.1, kb[1] - kh); ctx.quadraticCurveTo(kb[0] + kr * 0.4, kb[1] - kh * 0.4, kb[0] + kr, kb[1]); ctx.closePath();
      FS(ctx, SW.bark, C.ink, Math.max(0.5, kr * 0.15));
    }
    // the trunk: wide buttress flaring into the water, straight above
    var tw = R * 0.2, fl = R * 1.0;
    ctx.beginPath(); ctx.moveTo(b[0] - fl, b[1]); ctx.quadraticCurveTo(b[0] - tw * 1.2, b[1] - R * 0.25, b[0] - tw, b[1] - R * 1.4); ctx.lineTo(t[0] - tw * 0.5, t[1]);
    ctx.lineTo(t[0] + tw * 0.5, t[1]); ctx.lineTo(b[0] + tw, b[1] - R * 1.4); ctx.quadraticCurveTo(b[0] + tw * 1.2, b[1] - R * 0.25, b[0] + fl * 0.9, b[1]); ctx.closePath();
    FS(ctx, SW.bark, C.ink, lw);
    ctx.save(); ctx.clip(); hatchPath(ctx, b[0], t[1], b[0] + fl, b[1], Math.max(1.6, R * 0.1), 0.45, Math.max(0.5, R * 0.035)); ctx.restore();
    ctx.beginPath(); ctx.moveTo(b[0] - fl * 0.4, b[1]); ctx.quadraticCurveTo(b[0] - tw * 0.4, b[1] - R * 0.5, b[0] - tw * 0.3, b[1] - R * 1.6); ctx.strokeStyle = 'rgba(43,33,24,0.5)'; ctx.lineWidth = Math.max(0.5, lw * 0.6); ctx.stroke();
    // the crown: three or four flat tiers near the top, with limbs out to them
    var tiers = 3 + (rr() < 0.4 ? 1 : 0), H0 = hgt * 0.58;
    for (k = 0; k < tiers; k++) {
      var th = H0 + (hgt - H0) * (k / (tiers - 0.6)), off = (k % 2 ? 1 : -1) * r * (0.3 + rr() * 0.5), c = wp(cam, X + off, z, th), cw = R * (1.5 - k * 0.22) * (0.8 + rr() * 0.4), ch = R * (0.42 + rr() * 0.16);
      var tp = wp(cam, X, z, th - r * 0.2); L(ctx, tp[0], tp[1], c[0], c[1] + ch * 0.3, C.ink, Math.max(0.7, R * 0.07));
      ctx.beginPath();
      for (i = 0; i <= 18; i++) { var a = i / 18 * TAU, q = (i % 2 ? 0.82 : 1) * (1 + 0.1 * Math.sin(a * 3 + sd)); ctx.lineTo(c[0] + Math.cos(a) * cw * q, c[1] + Math.min(0.55, Math.sin(a)) * ch * q); }
      ctx.closePath(); FS(ctx, k === tiers - 1 ? SW.crownLt : SW.crown, C.ink, lw);
      ctx.save(); ctx.clip(); hatchPath(ctx, c[0] - cw * 0.1, c[1] - ch, c[0] + cw * 1.2, c[1] + ch, Math.max(1.6, R * 0.12), 0.35, Math.max(0.5, R * 0.03)); ctx.restore();
      // Spanish moss: grey strands hanging from the tier's underside
      ctx.beginPath();
      var nm = R > 10 ? 4 : 3;
      for (i = 0; i < nm; i++) { var mx = c[0] - cw * 0.8 + (i + rr() * 0.6) / nm * cw * 1.6, my = c[1] + ch * 0.35, ml = R * (0.35 + rr() * 0.55); ctx.moveTo(mx, my); ctx.quadraticCurveTo(mx + R * 0.08, my + ml * 0.5, mx - R * 0.04, my + ml); }
      ctx.strokeStyle = SW.moss; ctx.lineWidth = Math.max(0.7, R * 0.07); ctx.stroke();
      ctx.strokeStyle = 'rgba(43,33,24,0.35)'; ctx.lineWidth = Math.max(0.4, R * 0.02); ctx.stroke();
    }
    ctx.restore();
  }
  // palmetto: a fan of stiff spiky fronds; opts.tall = a cabbage palm on a slim trunk, else a low clump on the ground
  function fan(ctx, fx, fy, q, a0, a1, n, fill, lw) {
    ctx.beginPath(); ctx.moveTo(fx, fy);
    for (var i = 0; i <= n; i++) { var a = a0 + (a1 - a0) * i / n, qq = q * (i % 2 ? 0.72 : 1); ctx.lineTo(fx + Math.cos(a) * qq, fy + Math.sin(a) * qq); }
    ctx.closePath(); FS(ctx, fill, C.ink, lw);
    ctx.beginPath(); for (i = 0; i <= n; i += 2) { var a2 = a0 + (a1 - a0) * i / n; ctx.moveTo(fx, fy); ctx.lineTo(fx + Math.cos(a2) * q * 0.85, fy + Math.sin(a2) * q * 0.85); }
    ctx.strokeStyle = 'rgba(43,33,24,0.55)'; ctx.lineWidth = Math.max(0.4, lw * 0.6); ctx.stroke();
  }
  function palmetto(ctx, cam, X, z, r, opts) {
    var b = wp(cam, X, z, 0), R = r * cam.half * b[2], rr = rng(Math.round(Math.abs(X * 77 + z * 29) * 10) + 5), lw = Math.max(0.6, R * 0.05), i;
    if (R < 0.6) return;
    ctx.save(); ctx.lineJoin = 'round';
    if (opts.tall) {
      var t = wp(cam, X + r * 0.3, z, r * 4.2);
      ctx.beginPath(); ctx.moveTo(b[0], b[1]); ctx.quadraticCurveTo(b[0] - R * 0.1, (b[1] + t[1]) / 2, t[0], t[1]); ctx.strokeStyle = C.ink; ctx.lineWidth = Math.max(1.2, R * 0.2); ctx.stroke();
      ctx.strokeStyle = SW.bark; ctx.lineWidth = Math.max(0.6, R * 0.12); ctx.stroke();
      ctx.beginPath(); for (i = 1; i < 8; i++) { var f = i / 8, yy = b[1] + (t[1] - b[1]) * f, xx = b[0] + (t[0] - b[0]) * f * f; ctx.moveTo(xx - R * 0.1, yy); ctx.lineTo(xx + R * 0.1, yy - R * 0.06); }
      ctx.strokeStyle = C.ink; ctx.lineWidth = Math.max(0.4, R * 0.03); ctx.stroke();
      var fr = [[-2.9, -0.35], [-2.3, 0.1], [-1.6, -0.3], [-0.9, 0.2], [-0.25, -0.2], [0.35, 0.15], [-1.25, 0.6]];
      for (i = 0; i < fr.length; i++) {
        var a = fr[i][0] + (rr() - 0.5) * 0.3, L0 = R * (1.4 + rr() * 0.4), ex = t[0] + Math.cos(a) * L0, ey = t[1] + Math.sin(a) * L0 + R * 0.3;
        fan(ctx, ex, ey, R * 0.55, a - 1.0, a + 1.0, 9, i % 2 ? SW.palm : SW.palmLt, lw * 0.8);
        L(ctx, t[0], t[1], ex, ey, C.ink, Math.max(0.5, R * 0.05));
      }
    } else {
      var n = 3 + Math.floor(rr() * 2);
      for (i = 0; i < n; i++) {
        var ox = b[0] + (rr() - 0.5) * R * 1.6, a3 = -Math.PI / 2 + (rr() - 0.5) * 1.4;
        fan(ctx, ox + Math.cos(a3) * R * 0.5, b[1] + Math.sin(a3) * R * 0.5, R * (0.6 + rr() * 0.35), a3 - 1.2, a3 + 1.2, 11, i % 2 ? SW.palm : SW.palmLt, lw);
        L(ctx, ox, b[1], ox + Math.cos(a3) * R * 0.5, b[1] + Math.sin(a3) * R * 0.5, C.ink, Math.max(0.5, R * 0.05));
      }
    }
    ctx.restore();
  }
  // longleaf pine: a tall straight trunk bare to the top, a few crooked limbs ending in bursts of long needles
  function needleBurst(ctx, x, y, q, fill, lw) {
    ctx.beginPath();
    for (var i = 0; i <= 26; i++) { var a = i / 26 * TAU, qq = q * (i % 2 ? 0.8 : 1) * (1 + 0.12 * Math.sin(a * 2 + x)); ctx.lineTo(x + Math.cos(a) * qq * 1.25, y + Math.sin(a) * qq * 0.7); }
    ctx.closePath(); FS(ctx, fill, C.ink, lw);
    ctx.save(); ctx.clip(); hatchPath(ctx, x - q * 0.2, y - q, x + q * 1.4, y + q, Math.max(1.4, q * 0.22), 0.4, Math.max(0.4, lw * 0.6)); ctx.restore();
  }
  function longleaf(ctx, cam, X, z, r, opts) {
    var b = wp(cam, X, z, 0), R = r * cam.half * b[2], rr = rng(Math.round(Math.abs(X * 61 + z * 43) * 10) + 9), i;
    if (R < 0.5) return;
    var hgt = r * (opts.hgt || 8) * (0.85 + rr() * 0.3), t = wp(cam, X + r * (rr() - 0.5) * 0.6, z, hgt), lw = Math.max(0.6, R * 0.05);
    ctx.save(); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    // a long morning shadow, low sun on the left
    if (!opts.noShadow) { ctx.save(); var sh0 = wp(cam, X + r * 0.2, z, 0), sh1 = wp(cam, X + r * 6, z + r * 1.2, 0); ctx.beginPath(); ctx.moveTo(sh0[0], sh0[1] - R * 0.1); ctx.lineTo(sh1[0], sh1[1] - R * 0.06); ctx.lineTo(sh1[0], sh1[1] + R * 0.06); ctx.lineTo(sh0[0], sh0[1] + R * 0.12); ctx.closePath(); hatchPath(ctx, sh0[0], sh1[1] - R * 0.3, sh1[0], sh0[1] + R * 0.3, 2, 0.4, 0.7); ctx.restore(); }
    ctx.beginPath(); ctx.moveTo(b[0] - R * 0.17, b[1]); ctx.lineTo(t[0] - R * 0.07, t[1]); ctx.lineTo(t[0] + R * 0.07, t[1]); ctx.lineTo(b[0] + R * 0.17, b[1]); ctx.closePath();
    FS(ctx, PW.bark, C.ink, lw);
    if (R > 6) { ctx.beginPath(); for (i = 1; i < 10; i++) { var f = i / 10, yy = b[1] + (t[1] - b[1]) * f, xx = b[0] + (t[0] - b[0]) * f, hw = R * (0.17 - 0.1 * f); ctx.moveTo(xx - hw * 0.2, yy); ctx.lineTo(xx + hw, yy - R * 0.05); } ctx.strokeStyle = 'rgba(43,33,24,0.45)'; ctx.lineWidth = Math.max(0.4, R * 0.025); ctx.stroke(); }
    var nb = 5 + Math.floor(rr() * 3), tufts = [];
    for (i = 0; i < nb; i++) {
      var f2 = 0.72 + 0.28 * i / nb, sx = b[0] + (t[0] - b[0]) * f2, sy = b[1] + (t[1] - b[1]) * f2, side = i % 2 ? 1 : -1, len = R * (0.7 + rr() * 0.9) * (1.1 - f2 * 0.5);
      var ex = sx + side * len, ey = sy - len * (0.15 + rr() * 0.4);
      ctx.beginPath(); ctx.moveTo(sx, sy); ctx.quadraticCurveTo(sx + side * len * 0.5, sy + R * 0.1, ex, ey); ctx.strokeStyle = C.ink; ctx.lineWidth = Math.max(0.6, R * 0.07); ctx.stroke();
      tufts.push([ex, ey]);
    }
    tufts.push([t[0], t[1] - R * 0.2]);
    for (i = 0; i < tufts.length; i++) needleBurst(ctx, tufts[i][0], tufts[i][1], R * (0.55 + rr() * 0.2), i % 3 ? PW.needle : PW.needleDk, lw);
    ctx.restore();
  }
  var X8T = { cedar: cedar, cypress: cypress, palmetto: palmetto, longleaf: longleaf };
  // a split-rail cattle pen: four straight sides of stacked rails between doubled posts (in world, far side first)
  function pen(ctx, cam, x0, x1, z0, z1, snowy) {
    var sides = [[[x0, z1], [x1, z1]], [[x0, z0], [x0, z1]], [[x1, z0], [x1, z1]], [[x0, z0], [x1, z0]]], hs = [0.09, 0.19, 0.29], k, j;
    ctx.save(); ctx.lineCap = 'round';
    for (k = 0; k < sides.length; k++) {
      var A = sides[k][0], B = sides[k][1], zm = (A[1] + B[1]) / 2, s = cam.s(zm / (cam.dz || 2.2)), lw = Math.max(0.7, 3 * s);
      ctx.beginPath(); for (j = 0; j < hs.length; j++) wseg(ctx, cam, [A[0], A[1], hs[j]], [B[0], B[1], hs[j]]);
      ctx.strokeStyle = C.ink; ctx.lineWidth = lw; ctx.stroke();
      ctx.beginPath(); for (j = 0; j < hs.length; j++) wseg(ctx, cam, [A[0], A[1], hs[j] + 0.01], [B[0], B[1], hs[j] + 0.01]);
      ctx.strokeStyle = '#B99A6A'; ctx.lineWidth = Math.max(0.4, lw * 0.4); ctx.stroke();
      var n = Math.max(1, Math.round(Math.hypot(B[0] - A[0], B[1] - A[1]) / 0.7));
      ctx.beginPath(); for (j = 0; j <= n; j++) { var px = A[0] + (B[0] - A[0]) * j / n, pz = A[1] + (B[1] - A[1]) * j / n; wseg(ctx, cam, [px, pz, 0], [px, pz, 0.36]); }
      ctx.strokeStyle = C.ink; ctx.lineWidth = lw * 1.1; ctx.stroke();
    }
    ctx.restore();
  }
  // a gabion: a wicker basket of earth standing on end (world x, z, base height)
  function gabion(ctx, cam, X, z, h0, rad, hgt) {
    var a = wp(cam, X - rad, z, h0), b = wp(cam, X + rad, z, h0 + hgt), w = b[0] - a[0], hh = a[1] - b[1], lw = Math.max(0.5, w * 0.07);
    if (w < 0.8) return;
    ctx.fillStyle = YK.wicker; ctx.fillRect(a[0], b[1], w, hh);
    ctx.beginPath(); for (var i = 1; i < 4; i++) { var y = b[1] + hh * i / 4; ctx.moveTo(a[0], y); ctx.lineTo(b[0], y); }
    ctx.strokeStyle = 'rgba(43,33,24,0.55)'; ctx.lineWidth = Math.max(0.4, lw * 0.6); ctx.stroke();
    ctx.beginPath(); ctx.rect(b[0] - w * 0.35, b[1], w * 0.35, hh); ctx.save(); ctx.clip(); hatchPath(ctx, b[0] - w * 0.35, b[1], b[0], b[1] + hh, Math.max(1.2, w * 0.18), 0.4, 0.5); ctx.restore();
    ctx.strokeStyle = C.ink; ctx.lineWidth = lw; ctx.strokeRect(a[0], b[1], w, hh);
    E(ctx, (a[0] + b[0]) / 2, b[1], w / 2, Math.max(0.6, w * 0.18)); FS(ctx, YK.earthDk, C.ink, lw * 0.8);
  }
  // a siege battery, seen from the rear: the earth parapet's inner slope, gabions along the crest, guns at the embrasures
  function battery(ctx, cam, xA, xB, zb, guns) {
    var S = Solid(ctx, cam, 1), u = cam.half * cam.s(zb / (cam.dz || 2.2)), lw = Math.max(0.6, u * 0.012), i, H = 0.55, Dp = 0.5;
    var gx = [];
    for (i = 0; i < guns; i++) gx.push(xA + (xB - xA) * (i + 0.5) / guns);
    // the far (outer) slope top, then the inner slope facing us, cut by the embrasures
    S.face([[xA, zb + Dp, H], [xB, zb + Dp, H], [xB, zb + Dp + 0.5, 0.3], [xA, zb + Dp + 0.5, 0.3]], YK.earthDk, 1, lw);
    var pts = [[xA - 0.1, zb, 0]];
    for (i = 0; i < gx.length; i++) { pts.push([gx[i] - 0.22, zb + Dp, H], [gx[i] - 0.12, zb + Dp, H * 0.5], [gx[i] + 0.12, zb + Dp, H * 0.5], [gx[i] + 0.22, zb + Dp, H]); }
    pts.splice(1, 0, [xA, zb + Dp, H]); pts.push([xB, zb + Dp, H], [xB + 0.1, zb, 0]);
    S.face(pts, YK.earth, 0, lw);
    ctx.save(); S.poly(pts); ctx.clip(); var q0 = S.p(xA, zb, 0), q1 = S.p(xB, zb + Dp, H); ctx.beginPath();
    for (var yy = q1[1] + 3; yy < q0[1]; yy += Math.max(2.2, u * 0.03)) { ctx.moveTo(q0[0] - 4, yy); ctx.lineTo(q1[0] + 4, yy + 0.6); }
    ctx.strokeStyle = 'rgba(43,33,24,0.18)'; ctx.lineWidth = Math.max(0.4, lw * 0.6); ctx.stroke(); ctx.restore();
    // gabions along the crest, leaving the embrasures open
    var gr = 0.075;
    for (var x = xA + gr; x < xB - gr; x += gr * 2.1) { var open = false; for (i = 0; i < gx.length; i++) if (Math.abs(x - gx[i]) < 0.3) open = true; if (!open) gabion(ctx, cam, x, zb + Dp, H, gr, 0.2); }
    // the guns, from behind: a dark barrel run up into the embrasure, two wheels, the trail on a plank platform
    for (i = 0; i < gx.length; i++) {
      var g0 = gx[i];
      S.face([[g0 - 0.24, zb + 0.05, 0.01], [g0 + 0.24, zb + 0.05, 0.01], [g0 + 0.22, zb + Dp, 0.01], [g0 - 0.22, zb + Dp, 0.01]], YK.canvasDk, 0, lw * 0.7);
      ctx.beginPath(); S.seg([g0, zb + 0.05, 0.02], [g0, zb + 0.3, 0.14]); ctx.strokeStyle = C.ink; ctx.lineWidth = Math.max(1.2, u * 0.05); ctx.stroke();
      for (var sd = -1; sd <= 1; sd += 2) { var wc = S.p(g0 + sd * 0.13, zb + 0.34, 0.13); E(ctx, wc[0], wc[1], Math.max(0.9, u * 0.022), Math.max(1.6, u * 0.13)); FS(ctx, C.charcoal, C.ink, Math.max(0.5, lw * 0.7)); }
      ctx.beginPath(); S.seg([g0 - 0.12, zb + 0.34, 0.13], [g0 + 0.12, zb + 0.34, 0.13]); ctx.strokeStyle = C.ink; ctx.lineWidth = Math.max(0.8, u * 0.02); ctx.stroke();
      ctx.beginPath(); S.seg([g0, zb + 0.3, 0.2], [g0, zb + Dp + 0.08, H * 0.6]); ctx.strokeStyle = C.ink; ctx.lineWidth = Math.max(2, u * 0.1); ctx.stroke(); ctx.strokeStyle = C.charcoal; ctx.lineWidth = Math.max(1.2, u * 0.07); ctx.stroke();
      var cb = S.p(g0, zb + 0.3, 0.2); O(ctx, cb[0], cb[1], Math.max(0.9, u * 0.03)); FS(ctx, C.charcoal, C.ink, 0.6);
    }
  }
  // a zigzag approach trench across the ground: a dark ditch with its spoil bank thrown up on the far (enemy) side
  function trench(ctx, cam, pts) {
    var i, W = 0.13;
    for (i = 0; i + 1 < pts.length; i++) {
      var A = pts[i], B = pts[i + 1];
      // the spoil bank thrown up on the enemy (far) side, then the ditch itself, dark, cut into the ground
      wpoly(ctx, cam, [[A[0] - W, A[1] + W, 0], [B[0] - W, B[1] + W, 0], [B[0], B[1] + W * 2.6, 0.07], [A[0], A[1] + W * 2.6, 0.07]]); ctx.fillStyle = YK.earth; ctx.fill();
      ctx.beginPath(); wseg(ctx, cam, [A[0], A[1] + W * 2.6, 0.07], [B[0], B[1] + W * 2.6, 0.07]); ctx.strokeStyle = 'rgba(43,33,24,0.45)'; ctx.lineWidth = 0.8; ctx.stroke();
      wpoly(ctx, cam, [[A[0] - W, A[1] - W, 0], [B[0] - W, B[1] - W, 0], [B[0] + W, B[1] + W, 0], [A[0] + W, A[1] + W, 0]]); ctx.fillStyle = YK.ditch; ctx.fill();
    }
  }
  // a wedge (common) tent: canvas ridge running away from the road, front flap with its slit
  function tent(ctx, cam, X, z, sd) {
    var S = Solid(ctx, cam, 1), u = cam.half * cam.s(z / (cam.dz || 2.2)), lw = Math.max(0.5, u * 0.012), w = 0.24, hh = 0.36, D = 0.55;
    S.face([[X + sd * w, z, 0], [X + sd * w, z + D, 0], [X, z + D, hh], [X, z, hh]], YK.canvasDk, 2, lw);
    S.face([[X - w, z, 0], [X + w, z, 0], [X, z, hh]], YK.canvas, 0, lw);
    ctx.beginPath(); S.seg([X, z, hh], [X + 0.03, z, 0]); ctx.strokeStyle = C.ink; ctx.lineWidth = lw; ctx.stroke();
    ctx.beginPath(); S.seg([X, z, hh], [X, z, hh + 0.08]); ctx.stroke();
  }
  // a small house of the town, gable or side to us, with an end chimney (for distant Yorktown)
  function farHouse(ctx, cam, X, z, w, H, R, kind) {
    var S = Solid(ctx, cam, 1), u = cam.half * cam.s(z / (cam.dz || 2.2)), lw = Math.max(0.5, u * 0.012), D = 0.8;
    var wall = kind === 'brick' ? C.brick : C.paper;
    S.face([[X - w, z, H], [X + w, z, H], [X + w * 0.75, z + D * 0.5, H + R], [X - w * 0.75, z + D * 0.5, H + R]], C.shingleDk, 0, lw);
    S.face([[X - w, z, 0], [X + w, z, 0], [X + w, z, H], [X - w, z, H]], wall, 0, lw);
    ctx.fillStyle = C.ink; for (var i = -1; i <= 1; i++) { var q0 = S.p(X + i * w * 0.55 - 0.05, z, H * 0.35), q1 = S.p(X + i * w * 0.55 + 0.05, z, H * 0.7); ctx.fillRect(q0[0], q1[1], Math.max(0.6, q1[0] - q0[0]), q0[1] - q1[1]); }
    S.face([[X + w * 0.8, z + 0.2, H], [X + w * 0.98, z + 0.2, H], [X + w * 0.98, z + 0.2, H + R + 0.22], [X + w * 0.8, z + 0.2, H + R + 0.22]], C.brickDk, 0, lw);
  }

  // ---------- STONY POINT: a night march across the marsh causeway, then up the rocks to the works ----------
  function nightSky(ctx, w, hy, r, mx) {
    ctx.fillStyle = NT.sky; ctx.fillRect(0, 0, w, hy);
    strokesH(ctx, w, 0, hy - 6, 60, r, 'rgba(200,208,222,0.13)', 0.8, 0.8);
    // stars: a few small crosses, brighter ones with a dot
    ctx.beginPath(); var i;
    for (i = 0; i < 22; i++) { var sx = r() * w, sy = 76 + r() * (hy - 100), ss = 0.8 + r() * 1.4; if (Math.abs(sx - mx) < 22 && sy < hy - 30) continue; ctx.moveTo(sx - ss, sy); ctx.lineTo(sx + ss, sy); ctx.moveTo(sx, sy - ss); ctx.lineTo(sx, sy + ss); }
    ctx.strokeStyle = 'rgba(241,238,223,0.85)'; ctx.lineWidth = 0.7; ctx.stroke();
    // the moon (late July 1779: a waning moon low in the sky), a halo of engraved rings
    var my = hy - 34, mr = 9;
    ctx.beginPath(); for (i = 0; i < 3; i++) { O(ctx, mx, my, mr + 4 + i * 3.5); } ctx.strokeStyle = 'rgba(241,238,223,0.12)'; ctx.lineWidth = 1.4; ctx.stroke();
    O(ctx, mx, my, mr); FS(ctx, NT.moon, C.ink, 0.9);
    ctx.beginPath(); ctx.arc(mx + mr * 0.55, my - mr * 0.1, mr * 0.95, Math.PI * 0.62, Math.PI * 1.38, true); ctx.arc(mx, my, mr, Math.PI * 1.45, Math.PI * 0.55); ctx.closePath();
    ctx.save(); ctx.clip(); hatchRect(ctx, mx - mr, my - mr, mx + mr, my + mr, 1.4, 'rgba(43,33,24,0.45)', 0.6); ctx.restore();
    return my;
  }
  function moonPath(ctx, x, y0, y1, r) {
    ctx.beginPath();
    for (var y = y0 + 1; y < y1; y += 1.6) { var f = (y - y0) / Math.max(1, y1 - y0), hw = 3 + f * 26 * r(); ctx.moveTo(x - hw + (r() - 0.5) * 6, y); ctx.lineTo(x + hw * (0.4 + r() * 0.6), y); }
    ctx.strokeStyle = 'rgba(241,238,223,0.6)'; ctx.lineWidth = 0.8; ctx.stroke();
  }
  var X8 = {};
  X8.stonypoint = {
    stat: function (ctx, w, h, cam, far, T, stage) {
      var r = rng(173), hy = cam.hy, late = stage >= T.split, mx = w * 0.24;
      ctx.lineCap = 'round';
      nightSky(ctx, w, hy, r, mx);
      // the Hudson beyond, and the Highlands across it (Dunderberg) dark against the sky
      ridge(ctx, w, hy - 4, 26, 4, r, NT.far, 'rgba(10,8,6,0.8)', 0.8);
      ctx.fillStyle = NT.water; ctx.fillRect(0, hy - 5, w, 5.5);
      moonPath(ctx, mx, hy - 5, hy, r);
      L(ctx, 0, hy, w, hy, C.ink, 1);
      ctx.fillStyle = late ? NT.ground : NT.water; ctx.fillRect(0, hy + 0.5, w, h - hy);
      if (!late) {
        // the marsh: dark water, the moon's path on it, low grass hummocks; the causeway's banks
        moonPath(ctx, cam.pt(-2.2, 30)[0], hy + 1, hy + 60, r);
        ctx.beginPath();
        for (var i = 0; i < 70; i++) { var d = Math.pow(r(), 1.5) * 20, xs = (r() < 0.5 ? -1 : 1) * (1.5 + r() * 6), p = cam.pt(xs, d), l = 0.12 * cam.half * p[2] * (0.5 + r()); ctx.moveTo(p[0] - l, p[1]); ctx.lineTo(p[0] + l, p[1]); }
        ctx.strokeStyle = 'rgba(20,24,34,0.55)'; ctx.lineWidth = 0.8; ctx.stroke();
        for (var sd = -1; sd <= 1; sd += 2) {
          camPoly(ctx, cam, [[sd * 1.04, -0.3, 0], [sd * 1.36, -0.3, -0.05], [sd * 1.36, far, -0.05], [sd * 1.04, far, 0]]); ctx.fillStyle = NT.groundLt; ctx.fill();
          camPoly(ctx, cam, [[sd * 1.36, -0.3, -0.05], [sd * 1.44, -0.3, -0.08], [sd * 1.44, far, -0.08], [sd * 1.36, far, -0.05]]); ctx.fillStyle = NT.rockDk; ctx.fill();
        }
        roadBase(ctx, cam, far, null, NT.road, 'rgba(43,33,24,0.12)', 'rgba(20,16,12,0.8)');
      } else {
        // the rocky slope: rubble on dark ground, the road a pale worn track
        ctx.beginPath();
        for (i = 0; i < 90; i++) { d = Math.pow(r(), 1.4) * 18; xs = (r() < 0.5 ? -1 : 1) * (1.15 + r() * 5); p = cam.pt(xs, d); l = 0.05 * cam.half * p[2] * (0.5 + r()); ctx.moveTo(p[0] - l, p[1]); ctx.quadraticCurveTo(p[0], p[1] - l * 0.8, p[0] + l, p[1]); }
        ctx.strokeStyle = 'rgba(190,198,210,0.35)'; ctx.lineWidth = 0.8; ctx.stroke();
        roadBase(ctx, cam, far, NT.bank, NT.road, 'rgba(43,33,24,0.12)', 'rgba(20,16,12,0.8)');
      }
      // the road's moonlit crown
      camPoly(ctx, cam, [[-0.3, -0.3], [0.3, -0.3], [0.3, far], [-0.3, far]]); ctx.fillStyle = 'rgba(250,248,236,0.35)'; ctx.fill();
    },
    live: function (ctx, w, h, cam, sc, T, stage) {
      ctx.lineCap = 'round';
      ctx.beginPath();
      scatter(ctx, cam, sc, 0.2, 12, 80, function (i) { return (hash(i) * 2 - 1) * 0.95; }, function (p, i, u) { var l = 0.045 * u * (0.5 + hash(i + 9)); ctx.moveTo(p[0] - l, p[1]); ctx.quadraticCurveTo(p[0], p[1] - l * 0.35, p[0] + l, p[1]); });
      ctx.strokeStyle = 'rgba(43,33,24,0.32)'; ctx.lineWidth = 1; ctx.stroke();
      ctx.beginPath();
      if (stage < T.split) {
        // moonlight glinting on the marsh water as the column passes
        scatter(ctx, cam, sc, 0.14, 9, 90, function (i) { var sd = hash(i * 3) < 0.5 ? -1 : 1; return sd * (1.55 + hash(i * 5) * 2.4); }, function (p, i, u) { var l = 0.06 * u * (0.6 + hash(i + 2)); ctx.moveTo(p[0] - l, p[1]); ctx.lineTo(p[0] + l, p[1]); });
        ctx.strokeStyle = NT.glint;
      } else {
        // stones on the slope, lit on top
        scatter(ctx, cam, sc, 0.16, 9, 80, function (i) { var sd = hash(i * 3) < 0.5 ? -1 : 1; return sd * (1.12 + hash(i * 5) * 0.5); }, function (p, i, u) { var l = 0.03 * u * (0.6 + hash(i + 2)); ctx.moveTo(p[0] - l, p[1]); ctx.quadraticCurveTo(p[0], p[1] - l, p[0] + l, p[1]); });
        ctx.strokeStyle = 'rgba(214,218,224,0.6)';
      }
      ctx.lineWidth = Math.max(0.7, 1.2 * cam.s(0.5)); ctx.stroke();
    },
    plan: function (T, seed, endZ, stage, r) {
      var items = [], late = stage >= T.split, sd, z;
      function fn(z0, f) { items.push({ t: 'fn', z: z0, draw: f }); }
      for (sd = -1; sd <= 1; sd += 2) {
        if (!late) {
          // reeds and drowned snags in the marsh
          for (z = -0.8 + r() * 0.4; z < endZ + 1; z += 0.5 + r() * 0.7) (function (X, z1, n) { fn(z1, function (ctx, cam) { reeds(ctx, cam, X, z1, n); }); })(sd * (1.5 + r() * 2.5), z, 5 + Math.floor(r() * 5));
          for (z = 0.5 + r(); z < endZ; z += 2.5 + r() * 2) (function (X, z1) { fn(z1, function (ctx, cam) { snag(ctx, cam, X, z1); }); })(sd * (2.3 + r() * 1.6), z);
        } else {
          for (z = -0.8 + r() * 0.5; z < endZ + 1.2; z += 0.6 + r() * 0.8) (function (X, z1, rr, sdd) { fn(z1, function (ctx, cam) { boulder(ctx, cam, X, z1, rr, { mid: NT.rock, lt: NT.rockLt }, sdd); }); })(sd * (1.75 + r() * 2.2), z, 0.18 + r() * 0.3, Math.floor(r() * 999));
          for (z = 0.2 + r(); z < endZ + 1; z += 1.6 + r() * 1.6) (function (X, z1) { fn(z1, function (ctx, cam) { cedar(ctx, cam, X, z1, 0.3, {}); }); })(sd * (2.6 + r() * 1.5), z);
          // two lines of abatis along the slope, broken where the storming parties cut through
          for (var row = 0; row < 2; row++) {
            z = row ? 1.4 : 0.4;
            while (z < endZ) { var len = 1.2 + r() * 1.6; (function (s2, x2, a, b, k) { fn(b, function (ctx, cam) { abatis(ctx, cam, s2, x2, a, b, k); }); })(sd, row ? 2.15 : 1.42, z, Math.min(endZ, z + len), Math.floor(r() * 999)); z += len + 0.5 + r() * 1.2; }
          }
        }
      }
      return items;
    },
    end: function (ctx, cam, z0, stage, T, r) {
      var late = stage >= T.split, i;
      if (!late) {
        // the headland across the marsh: a dark rock with the works on its crown, the causeway running out to it
        groundBand(ctx, cam, z0 + 4, 900, 40, NT.water);
        moonPath(ctx, wp(cam, -2.2, 900)[0], wp(cam, 0, 900)[1], wp(cam, 0, z0 + 4)[1], r);
        groundBand(ctx, cam, z0 - 0.2, z0 + 4.5, 1.04, NT.road);
        headland(ctx, cam, z0 + 4.5, 0.8, r);
      } else {
        groundBand(ctx, cam, z0 + 2, 900, 40, NT.water);
        groundBand(ctx, cam, z0 - 1.2, z0 + 2.2, 12, NT.ground);
        headland(ctx, cam, z0 + 1.6, 1, r);
        works(ctx, cam, z0, r);
      }
    },
    props: function (ctx, x0, x1, h, side, r, cx, s, mw) {
      // night at the edges: a dark rocky margin, boulders lit on top, abatis points aimed at the field
      ctx.fillStyle = 'rgba(38,46,60,0.42)'; ctx.fillRect(x0, 0, x1 - x0, h);
      var y, ex = side < 0 ? x1 : x0;
      for (y = 30 + r() * 40; y < h - 10; y += 70 + r() * 70) {
        var bx = cx - side * 1, bs = s * (0.45 + r() * 0.3);
        P(ctx, [bx - bs, y + bs * 0.3, bx - bs * 0.7, y - bs * 0.5, bx, y - bs * 0.75, bx + bs * 0.8, y - bs * 0.35, bx + bs, y + bs * 0.3]); FS(ctx, NT.rock, C.ink, 0.9);
        P(ctx, [bx - bs * 0.7, y - bs * 0.5, bx, y - bs * 0.75, bx + bs * 0.2, y - bs * 0.1, bx - bs * 0.6, y]); ctx.fillStyle = NT.rockLt; ctx.fill();
      }
      for (y = 80 + r() * 60; y < h - 30; y += 150 + r() * 110) {
        var tx = side < 0 ? x0 + 2 : x1 - 2;
        L(ctx, tx, y - s * 1.2, tx, y + s * 1.2, C.ink, 2.6); L(ctx, tx, y - s * 1.2, tx, y + s * 1.2, NT.log, 1.2);
        for (var k = -2; k <= 2; k++) { var py = y + k * s * 0.5, qx = ex + side * -0.5 - side * 0, ix = tx + (ex - tx) * 0.95; L(ctx, tx, py, ix, py - s * 0.3, C.ink, 1.3); L(ctx, tx + (ix - tx) * 0.6, py - s * 0.18, ix, py - s * 0.3, '#E4DDC8', 0.8); }
      }
    }
  };
  function reeds(ctx, cam, X, z, n) {
    var b = wp(cam, X, z, 0), u = cam.half * b[2], i;
    if (u * 0.3 < 1) return;
    ctx.beginPath();
    for (i = 0; i < n; i++) { var ox = (hash(i + X * 7) - 0.5) * u * 0.25, hh = u * (0.22 + hash(i * 3 + z) * 0.25), lean = (hash(i + z * 3) - 0.5) * u * 0.1; ctx.moveTo(b[0] + ox, b[1]); ctx.quadraticCurveTo(b[0] + ox, b[1] - hh * 0.6, b[0] + ox + lean, b[1] - hh); }
    ctx.strokeStyle = '#1F252F'; ctx.lineWidth = Math.max(0.6, u * 0.012); ctx.stroke();
    ctx.beginPath(); for (i = 0; i < n; i += 2) { var ox2 = (hash(i + X * 7) - 0.5) * u * 0.25, hh2 = u * (0.22 + hash(i * 3 + z) * 0.25), lean2 = (hash(i + z * 3) - 0.5) * u * 0.1; ctx.moveTo(b[0] + ox2 + lean2 * 0.9 - 0.4, b[1] - hh2 * 0.85); ctx.lineTo(b[0] + ox2 + lean2 * 0.75 - 0.4, b[1] - hh2 * 0.62); }
    ctx.strokeStyle = NT.rim; ctx.lineWidth = Math.max(0.6, u * 0.012); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(b[0] - u * 0.2, b[1] + 0.5); ctx.lineTo(b[0] + u * 0.2, b[1] + 0.5); ctx.strokeStyle = NT.glint; ctx.lineWidth = Math.max(0.5, u * 0.008); ctx.stroke();
  }
  function snag(ctx, cam, X, z) {
    var b = wp(cam, X, z, 0), u = cam.half * b[2], t = wp(cam, X, z, 1.1), rr = rng(Math.round(Math.abs(X * 13 + z * 7) * 10) + 1);
    ctx.save(); ctx.lineCap = 'round';
    ctx.strokeStyle = '#1C2129'; L(ctx, b[0], b[1], t[0], t[1], '#1C2129', Math.max(1, u * 0.05));
    ctx.strokeStyle = '#1C2129'; for (var i = 0; i < 3; i++) bareBranches(ctx, t[0], t[1] + u * 0.12 * i, u * (0.18 + rr() * 0.1), -Math.PI / 2 + (i - 1) * 0.7, u * 0.025, 1, rr);
    L(ctx, b[0] - 0.6, b[1], t[0] - 0.6, t[1], NT.rim, Math.max(0.5, u * 0.01));
    ctx.restore();
  }
  // the rock of Stony Point: a dark mass, moonlit faces on the left, a line of works and a lamp on the crown
  function headland(ctx, cam, zc, k, r) {
    var S = Solid(ctx, cam, 1), u = cam.half * cam.s(zc / (cam.dz || 2.2)), lw = Math.max(0.6, u * 0.012), i, pts = [], H = 1.25 * k + 0.45;
    for (i = 0; i <= 22; i++) { var x = -8 + i * 16 / 22, n = hash(i * 3.7 + 1), hh = H * Math.exp(-Math.pow(x / 4.6, 2)) * (0.8 + 0.3 * n) + (i % 2 ? 0.06 : 0); pts.push([x, zc + Math.abs(x) * 0.12, Math.max(0, hh)]); }
    var poly = [[-9, zc - 1.5, 0]].concat(pts, [[9, zc - 1.5, 0]]);
    S.poly(poly); FS(ctx, NT.rockDk, C.ink, lw);
    // crags: the moon-side face of each knob lit, a stratum line under the crest
    for (i = 1; i < pts.length - 1; i++) {
      if (pts[i][2] <= pts[i - 1][2]) continue;
      S.poly([pts[i - 1], pts[i], [pts[i][0] + 0.15, zc - 0.6, pts[i][2] * 0.5], [pts[i - 1][0] + 0.1, zc - 0.8, pts[i - 1][2] * 0.4]]); ctx.fillStyle = NT.rock; ctx.fill();
    }
    ctx.beginPath(); for (var lv = 0.25; lv < 0.8; lv += 0.25) { for (i = 0; i < pts.length - 1; i++) if (pts[i][2] > 0.2) S.seg([pts[i][0], pts[i][1] - 0.3, pts[i][2] * lv], [pts[i + 1][0], pts[i + 1][1] - 0.3, pts[i + 1][2] * lv]); }
    ctx.strokeStyle = 'rgba(20,16,12,0.45)'; ctx.lineWidth = Math.max(0.5, lw * 0.7); ctx.stroke();
    ctx.beginPath(); for (i = 0; i < pts.length - 1; i++) if (pts[i + 1][2] > pts[i][2] - 0.02 || pts[i][0] < 0) S.seg(pts[i], pts[i + 1]); ctx.strokeStyle = NT.rim; ctx.lineWidth = Math.max(0.7, lw * 1.2); ctx.stroke();
    // the works on the crown: a low parapet line with notches, two lit windows
    var top = H * 0.95;
    S.poly([[-1.6, zc, top - 0.05], [1.6, zc, top - 0.05], [1.6, zc, top + 0.22 * k + 0.05], [-1.6, zc, top + 0.22 * k + 0.05]]); FS(ctx, NT.earth, C.ink, lw);
    ctx.fillStyle = C.ink; for (i = -2; i <= 2; i++) { S.poly([[i * 0.6 - 0.08, zc, top + 0.22 * k + 0.05], [i * 0.6 + 0.08, zc, top + 0.22 * k + 0.05], [i * 0.6 + 0.05, zc, top + 0.1 * k], [i * 0.6 - 0.05, zc, top + 0.1 * k]]); ctx.fill(); }
    ctx.fillStyle = C.ochre; for (i = 0; i < 2; i++) { var lp = S.p(-0.9 + i * 1.5, zc, top + 0.1 * k); ctx.fillRect(lp[0] - 1, lp[1] - 1.2, 2, 1.8); }
  }
  // the works across the end of the street: a ditch, a log-revetted earth parapet with embrasures and guns, abatis before it
  function works(ctx, cam, z0, r) {
    var S = Solid(ctx, cam, 1), u = cam.half * cam.s(z0 / (cam.dz || 2.2)), lw = Math.max(0.7, u * 0.014), i, W = 4.2, H = 0.62;
    groundBand(ctx, cam, z0 - 0.45, z0, W + 1, '#363C47');
    // the top of the parapet receding, then the face of logs
    S.face([[-W, z0, H], [W, z0, H], [W - 0.3, z0 + 0.7, H + 0.1], [-W + 0.3, z0 + 0.7, H + 0.1]], NT.earthLt, 0, lw);
    S.face([[-W, z0, 0], [W, z0, 0], [W, z0, H], [-W, z0, H]], NT.log, 0, lw);
    ctx.beginPath(); for (var lh = 0.1; lh < H; lh += 0.1) S.seg([-W, z0, lh], [W, z0, lh]); ctx.strokeStyle = 'rgba(20,16,12,0.75)'; ctx.lineWidth = Math.max(0.5, lw * 0.6); ctx.stroke();
    ctx.beginPath(); for (lh = 0.115; lh < H; lh += 0.1) S.seg([-W, z0, lh], [W, z0, lh]); ctx.strokeStyle = 'rgba(200,186,160,0.45)'; ctx.lineWidth = Math.max(0.4, lw * 0.4); ctx.stroke();
    // embrasures with the guns' muzzles looking down the road at us (clear of the road's centre)
    var ex = [-3.1, -1.75, 1.75, 3.1];
    for (i = 0; i < ex.length; i++) {
      var x = ex[i];
      S.poly([[x - 0.28, z0, H + 0.01], [x + 0.28, z0, H + 0.01], [x + 0.15, z0, H * 0.45], [x - 0.15, z0, H * 0.45]]); FS(ctx, '#15181E', C.ink, lw);
      var m = S.p(x, z0 - 0.02, H * 0.62), mr = Math.max(1.2, u * 0.065);
      O(ctx, m[0], m[1], mr); FS(ctx, C.charcoal, C.ink, lw); O(ctx, m[0], m[1], mr * 0.5); ctx.fillStyle = '#0E0F12'; ctx.fill();
      ctx.beginPath(); ctx.arc(m[0], m[1], mr, Math.PI * 0.9, Math.PI * 1.6); ctx.strokeStyle = NT.rim; ctx.lineWidth = Math.max(0.5, lw * 0.7); ctx.stroke();
    }
    // the parapet's moonlit crest
    ctx.beginPath(); S.seg([-W, z0, H], [W, z0, H]); ctx.strokeStyle = NT.rim; ctx.lineWidth = Math.max(0.7, lw); ctx.stroke();
    // a sentry's lantern on the parapet, and abatis before the ditch on both flanks of the road
    var lp = S.p(-0.95, z0 + 0.2, H + 0.25), lu = Math.max(1.2, u * 0.05);
    L(ctx, lp[0], lp[1], lp[0], lp[1] + lu * 3, C.ink, Math.max(0.7, lu * 0.3)); P(ctx, [lp[0] - lu, lp[1], lp[0] + lu, lp[1], lp[0] + lu * 0.7, lp[1] - lu * 1.4, lp[0] - lu * 0.7, lp[1] - lu * 1.4]); FS(ctx, C.ochre, C.ink, 0.7);
    ctx.save(); ctx.beginPath(); O(ctx, lp[0], lp[1] - lu * 0.7, lu * 4); ctx.fillStyle = 'rgba(184,134,43,0.18)'; ctx.fill(); ctx.restore();
    abatis(ctx, cam, -1, 1.45, z0 - 1.4, z0 - 0.6, 11); abatis(ctx, cam, 1, 1.45, z0 - 1.4, z0 - 0.6, 12);
    abatis(ctx, cam, -1, 2.7, z0 - 1.3, z0 - 0.6, 13); abatis(ctx, cam, 1, 2.7, z0 - 1.3, z0 - 0.6, 14);
  }

  // ---------- MARION: a sandy causeway through the cypress swamp, moss, palmettos, fog on the water ----------
  function fogBand(ctx, cam, x0, x1, z, hgt, seed) {
    var a = wp(cam, x0, z, 0), b = wp(cam, x1, z, 0), u = cam.half * a[2], top = u * hgt, n = Math.max(4, Math.round(Math.abs(b[0] - a[0]) / Math.max(6, u * 0.4))), rr = rng(seed), i;
    ctx.beginPath(); ctx.moveTo(a[0], a[1] + u * 0.03);
    for (i = 0; i <= n; i++) { var x = a[0] + (b[0] - a[0]) * i / n, y = a[1] - top * (0.5 + rr() * 0.6); if (i) ctx.quadraticCurveTo(x - (b[0] - a[0]) / n / 2, y - top * 0.5, x, y); else ctx.lineTo(x, y); }
    ctx.lineTo(b[0], b[1] + u * 0.03); ctx.closePath();
    ctx.fillStyle = SW.fog; ctx.fill();
    ctx.beginPath(); for (i = 0; i < 2; i++) { var yy = a[1] - top * (0.2 + i * 0.3); ctx.moveTo(a[0] + (b[0] - a[0]) * 0.1, yy); ctx.lineTo(a[0] + (b[0] - a[0]) * (0.6 + i * 0.3), yy); }
    ctx.strokeStyle = 'rgba(43,33,24,0.12)'; ctx.lineWidth = 0.7; ctx.stroke();
  }
  // a rice-field dike: a low earth bank running out across flooded ground, a wooden trunk (sluice) in it
  function dike(ctx, cam, sd, xA, xB, z) {
    var S = Solid(ctx, cam, sd), u = cam.half * cam.s(z / (cam.dz || 2.2)), lw = Math.max(0.5, u * 0.012);
    S.face([[xA, z, 0], [xB, z, 0], [xB, z + 0.2, 0.06], [xA, z + 0.2, 0.06]], '#9DA38A', 0, lw);
    S.face([[xA, z + 0.2, 0.06], [xB, z + 0.2, 0.06], [xB, z + 0.4, 0], [xA, z + 0.4, 0]], '#8A927C', 0, lw);
    var tx = xA + (xB - xA) * 0.4;
    S.face([[tx - 0.1, z - 0.02, 0], [tx + 0.1, z - 0.02, 0], [tx + 0.1, z - 0.02, 0.22], [tx - 0.1, z - 0.02, 0.22]], C.boardDk, 0, lw);
  }
  X8.marion = {
    stat: function (ctx, w, h, cam, far, T, stage) {
      var r = rng(211), hy = cam.hy, i;
      ctx.lineCap = 'round';
      // a humid, hazy sky; the far swamp forest as a flat-topped grey wall
      strokesH(ctx, w, 70, hy - 4, 30, r, 'rgba(60,80,60,0.1)', 0.8, 1.6);
      ctx.fillStyle = 'rgba(236,238,228,0.5)'; ctx.fillRect(0, hy - 16, w, 16);
      for (i = 0; i < 14; i++) {
        var cx = (i + r() * 0.7) / 14 * w, cw = 10 + r() * 12, ch = 6 + r() * 10, base = hy;
        ctx.beginPath(); ctx.moveTo(cx - cw, base); ctx.lineTo(cx - cw * 0.9, base - ch * 0.7); ctx.quadraticCurveTo(cx - cw * 0.5, base - ch * 1.1, cx, base - ch); ctx.quadraticCurveTo(cx + cw * 0.6, base - ch * 1.15, cx + cw * 0.95, base - ch * 0.6); ctx.lineTo(cx + cw, base); ctx.closePath();
        FS(ctx, i % 2 ? '#A9B09A' : '#B6BCA6', 'rgba(43,33,24,0.45)', 0.7);
      }
      ctx.beginPath(); for (i = 0; i < 4; i++) { ctx.moveTo(0, hy - 2 - i * 2.4); ctx.lineTo(w, hy - 2 - i * 2.4); } ctx.strokeStyle = 'rgba(236,238,228,0.6)'; ctx.lineWidth = 1.2; ctx.stroke();
      L(ctx, 0, hy, w, hy, C.ink, 1);
      // black water either side, engraved; a sandy causeway with its banks and two ruts
      ctx.fillStyle = SW.water; ctx.fillRect(0, hy + 0.5, w, h - hy);
      ctx.beginPath();
      for (i = 0; i < 110; i++) { var d = Math.pow(r(), 1.5) * 22, xs = (r() < 0.5 ? -1 : 1) * (1.4 + r() * 6), p = cam.pt(xs, d), l = 0.14 * cam.half * p[2] * (0.4 + r()); ctx.moveTo(p[0] - l, p[1]); ctx.lineTo(p[0] + l, p[1]); }
      ctx.strokeStyle = 'rgba(30,36,30,0.4)'; ctx.lineWidth = 0.8; ctx.stroke();
      for (var sd = -1; sd <= 1; sd += 2) {
        camPoly(ctx, cam, [[sd * 1.04, -0.3, 0], [sd * 1.42, -0.3, -0.04], [sd * 1.42, far, -0.04], [sd * 1.04, far, 0]]); ctx.fillStyle = SW.bank; ctx.fill();
        camPoly(ctx, cam, [[sd * 1.42, -0.3, -0.04], [sd * 1.5, -0.3, -0.06], [sd * 1.5, far, -0.06], [sd * 1.42, far, -0.04]]); ctx.fillStyle = SW.waterDk; ctx.fill();
      }
      roadBase(ctx, cam, far, null, T.road, 'rgba(43,33,24,0.12)');
      camPoly(ctx, cam, [[-0.16, -0.3], [0.16, -0.3], [0.16, far], [-0.16, far]]); ctx.fillStyle = 'rgba(120,130,80,0.18)'; ctx.fill();
    },
    live: function (ctx, w, h, cam, sc, T, stage) {
      ctx.lineCap = 'round';
      // ripples and light on the water, sand marks and pine straw on the track, grass on the banks
      ctx.beginPath();
      scatter(ctx, cam, sc, 0.12, 9, 100, function (i) { var sd = hash(i * 3) < 0.5 ? -1 : 1; return sd * (1.6 + hash(i * 5) * 2.6); }, function (p, i, u) { var l = 0.07 * u * (0.5 + hash(i + 2)); ctx.moveTo(p[0] - l, p[1]); ctx.lineTo(p[0] + l, p[1]); });
      ctx.strokeStyle = 'rgba(240,242,232,0.6)'; ctx.lineWidth = Math.max(0.7, 1.1 * cam.s(0.5)); ctx.stroke();
      ctx.beginPath();
      scatter(ctx, cam, sc, 0.16, 11, 90, function (i) { return (hash(i) * 2 - 1) * 0.95; }, function (p, i, u) { var l = 0.04 * u * (0.5 + hash(i + 9)); ctx.moveTo(p[0] - l, p[1] - l * 0.3); ctx.lineTo(p[0] + l, p[1] + l * 0.3); });
      ctx.strokeStyle = 'rgba(122,85,18,0.42)'; ctx.lineWidth = Math.max(0.6, 1.2 * cam.s(0.5)); ctx.stroke();
      ctx.beginPath();
      scatter(ctx, cam, sc, 0.1, 9, 120, function (i) { var sd = hash(i * 7) < 0.5 ? -1 : 1; return sd * (1.08 + hash(i * 3) * 0.3); }, function (p, i, u) { var th = 0.05 * u; ctx.moveTo(p[0] - th * 0.4, p[1] - th * 0.7); ctx.quadraticCurveTo(p[0] - th * 0.1, p[1] - th * 0.2, p[0], p[1]); ctx.quadraticCurveTo(p[0] + th * 0.05, p[1] - th * 0.6, p[0] + th * 0.2, p[1] - th); });
      ctx.strokeStyle = 'rgba(43,74,46,0.5)'; ctx.lineWidth = 0.8; ctx.stroke();
    },
    plan: function (T, seed, endZ, stage, r) {
      var items = [], sd, z;
      function fn(z0, f) { items.push({ t: 'fn', z: z0, draw: f }); }
      var open = stage % 2 ? 1 : -1, oz = 2.5 + r() * 2.5;   // one side opens on a flooded rice field with dikes
      for (sd = -1; sd <= 1; sd += 2) {
        var rows = [[1.8, 0.5, 1.5, 0.3], [2.9, 0.8, 1.6, 0.36], [4.3, 1.4, 1.8, 0.42]];
        for (var ro = 0; ro < rows.length; ro++) {
          z = -0.9 + r() * 0.6;
          while (z < endZ + 1.6) {
            var X = sd * (rows[ro][0] + r() * rows[ro][1]);
            if (!(sd === open && z > oz && z < oz + 2.6 && ro > 0)) (function (X2, z1, rad) { fn(z1, function (ctx, cam) { cypress(ctx, cam, X2, z1, rad, {}); }); })(X, z, rows[ro][3] + r() * 0.08);
            z += rows[ro][2] + r() * 0.7;
          }
        }
        // palmetto scrub along the banks, a cabbage palm now and then
        for (z = -0.5 + r() * 0.5; z < endZ + 0.5; z += 0.9 + r() * 1.1) (function (X2, z1, tall) { fn(z1, function (ctx, cam) { palmetto(ctx, cam, X2, z1, tall ? 0.3 : 0.26, { tall: tall }); }); })(sd * (1.42 + r() * 0.2), z, z > 2.5 && r() < 0.25);
        // river fog lying on the water
        for (z = 0.3 + r(); z < endZ + 1; z += 1.4 + r() * 1.4) (function (x0, x1, z1, k) { fn(z1, function (ctx, cam) { fogBand(ctx, cam, x0, x1, z1, 0.16 + hash(k) * 0.1, k); }); })(sd * 1.55, sd * (4 + r() * 4), z, Math.floor(r() * 999));
      }
      for (var dk = 0; dk < 3; dk++) (function (z1) { fn(z1, function (ctx, cam) { dike(ctx, cam, open, 2.0, 7.5, z1); }); })(oz + 0.3 + dk * 0.85);
      return items;
    },
    end: function (ctx, cam, z0, stage, T, r) {
      // the swamp closes in: a dark wall of cypress beyond, and a plantation gate across the track (brick piers, the gate swung open)
      groundBand(ctx, cam, z0 - 0.4, z0 + 1, 1.04, T.road);
      var i, k;
      for (i = 0; i < 18; i++) { var X = -7 + i * 0.82 + (r() - 0.5) * 0.4; if (Math.abs(X) < 1.3) X += X < 0 ? -0.8 : 0.8; cypress(ctx, cam, X, z0 + 2.6 + r() * 1.2, 0.36 + r() * 0.1, { hgt: 5 }); }
      fogBand(ctx, cam, -7, 7, z0 + 1.8, 0.35, 41);
      var S = Solid(ctx, cam, 1), u = cam.half * cam.s(z0 / (cam.dz || 2.2)), lw = Math.max(0.6, u * 0.013);
      for (var sd = -1; sd <= 1; sd += 2) {
        var px = sd * 1.25, pw = 0.17, ph = 0.95;
        // a low brick wall running off, then the pier with its cap and ball
        S.face([[sd * 1.42, z0, 0], [sd * 3.6, z0, 0], [sd * 3.6, z0, 0.42], [sd * 1.42, z0, 0.42]], C.brick, 0, lw);
        ctx.beginPath(); for (k = 1; k < 4; k++) S.seg([sd * 1.42, z0, k * 0.1], [sd * 3.6, z0, k * 0.1]); ctx.strokeStyle = 'rgba(60,20,12,0.35)'; ctx.lineWidth = Math.max(0.4, lw * 0.5); ctx.stroke();
        S.face([[sd * 1.42, z0 - 0.02, 0.42], [sd * 3.6, z0 - 0.02, 0.42], [sd * 3.6, z0 - 0.02, 0.47], [sd * 1.42, z0 - 0.02, 0.47]], C.stone, 0, lw * 0.7);
        S.face([[px - pw, z0 + pw, 0], [px - pw, z0 - pw, 0], [px - pw, z0 - pw, ph], [px - pw, z0 + pw, ph]], C.brickDk, 2, lw);
        S.face([[px - pw, z0 - pw, 0], [px + pw, z0 - pw, 0], [px + pw, z0 - pw, ph], [px - pw, z0 - pw, ph]], C.brick, 0, lw);
        S.face([[px - pw - 0.04, z0 - pw - 0.04, ph], [px + pw + 0.04, z0 - pw - 0.04, ph], [px + pw + 0.04, z0 - pw - 0.04, ph + 0.07], [px - pw - 0.04, z0 - pw - 0.04, ph + 0.07]], C.stone, 0, lw);
        var bt = S.p(px, z0 - pw, ph + 0.16); O(ctx, bt[0], bt[1], Math.max(1, u * 0.065)); FS(ctx, C.stone, C.ink, lw);
        // the gate leaf swung back toward us, boards and a brace
        var g0 = [px - sd * pw, z0 - 0.05], g1 = [px - sd * pw + sd * 0.05, z0 - 0.85];
        S.face([[g0[0], g0[1], 0.08], [g1[0], g1[1], 0.08], [g1[0], g1[1], 0.62], [g0[0], g0[1], 0.62]], C.board, 1, lw);
        ctx.beginPath(); S.seg([g0[0], g0[1], 0.1], [g1[0], g1[1], 0.6]); for (k = 1; k < 4; k++) S.seg([g0[0], g0[1], 0.08 + k * 0.135], [g1[0], g1[1], 0.08 + k * 0.135]); ctx.strokeStyle = C.ink; ctx.lineWidth = Math.max(0.5, lw * 0.8); ctx.stroke();
        cypress(ctx, cam, sd * 2.2, z0 - 0.4, 0.4, { hgt: 5.6 });
      }
    },
    props: function (ctx, x0, x1, h, side, r, cx, s, mw) {
      // black water at the edges, cypress knees standing in it, palmetto fans on the bank
      var edge = side < 0 ? x1 - 3 : x0 + 3, y, k;
      ctx.fillStyle = SW.water; if (side < 0) ctx.fillRect(x0 - 40, 0, edge - x0 + 40, h); else ctx.fillRect(edge, 0, x1 - edge + 40, h);
      ctx.beginPath(); for (y = 6; y < h; y += 5 + r() * 6) { var xx = (side < 0 ? x0 : edge) + r() * (mw - 3), l = 2 + r() * 4; ctx.moveTo(xx, y); ctx.lineTo(xx + l, y); }
      ctx.strokeStyle = 'rgba(240,242,232,0.55)'; ctx.lineWidth = 0.7; ctx.stroke();
      L(ctx, edge, 0, edge, h, 'rgba(43,33,24,0.5)', 0.9);
      for (y = 30 + r() * 40; y < h - 10; y += 55 + r() * 60) {
        for (k = 0; k < 3; k++) { var kx = cx - side * 2 + (r() - 0.5) * s * 0.9, ky = y + (r() - 0.5) * s * 0.6, kr = s * (0.12 + r() * 0.08), kh = kr * 2.4;
          ctx.beginPath(); ctx.moveTo(kx - kr, ky); ctx.quadraticCurveTo(kx - kr * 0.3, ky - kh, kx + kr * 0.1, ky - kh); ctx.quadraticCurveTo(kx + kr * 0.4, ky - kh * 0.4, kx + kr, ky); ctx.closePath(); FS(ctx, SW.bark, C.ink, 0.8); }
      }
      for (y = 90 + r() * 60; y < h - 20; y += 140 + r() * 120) fan(ctx, edge - side * 1, y, s * 0.8, side < 0 ? Math.PI * 1.1 : -Math.PI * 0.1, side < 0 ? Math.PI * 1.9 : -Math.PI * 0.9, 9, SW.palm, 0.8);
    }
  };

  // ---------- COWPENS: open longleaf pine woods, wiregrass, split-rail cattle pens, a low rise ahead, a winter morning ----------
  X8.cowpens = {
    stat: function (ctx, w, h, cam, far, T, stage) {
      var r = rng(307), hy = cam.hy, i;
      ctx.lineCap = 'round';
      // a cold clear morning: thin strokes high, a pale band of low sun on the horizon, the Blue Ridge faint far off
      strokesH(ctx, w, 70, hy - 20, 24, r, 'rgba(47,74,107,0.13)', 0.8, 1.5);
      ctx.fillStyle = 'rgba(218,180,100,0.1)'; ctx.fillRect(0, hy - 26, w, 26);
      ctx.fillStyle = 'rgba(255,250,236,0.5)'; ctx.fillRect(0, hy - 10, w, 10);
      ridge(ctx, w, hy - 2, 14, 5, r, '#E4E2DA', 'rgba(47,74,107,0.35)', 0.7);
      ctx.beginPath(); for (i = 0; i < 26; i++) { var tx = r() * w, th = 6 + r() * 9; ctx.moveTo(tx, hy); ctx.lineTo(tx, hy - th); } ctx.strokeStyle = 'rgba(43,33,24,0.4)'; ctx.lineWidth = 0.8; ctx.stroke();
      for (i = 0; i < 30; i++) { var nx = r() * w, ny = hy - 8 - r() * 7; E(ctx, nx, ny, 2.4 + r() * 1.6, 1.2 + r() * 0.6); FS(ctx, '#A2AA90', 'rgba(43,33,24,0.4)', 0.5); }
      L(ctx, 0, hy, w, hy, C.ink, 1);
      ctx.fillStyle = T.ground; ctx.fillRect(0, hy + 0.5, w, h - hy);
      // wiregrass: the open floor of the pine woods, hatched in tufts
      ctx.beginPath();
      for (i = 0; i < 150; i++) { var d = Math.pow(r(), 1.3) * 18, xs = (r() < 0.5 ? -1 : 1) * (1.1 + r() * 6), p = cam.pt(xs, d), l = 0.05 * cam.half * p[2]; ctx.moveTo(p[0] - l, p[1]); ctx.lineTo(p[0] - l * 0.3, p[1] - l * 1.2); ctx.moveTo(p[0], p[1]); ctx.lineTo(p[0] + l * 0.1, p[1] - l * 1.5); ctx.moveTo(p[0] + l * 0.3, p[1]); ctx.lineTo(p[0] + l, p[1] - l * 1.1); }
      ctx.strokeStyle = 'rgba(150,120,50,0.38)'; ctx.lineWidth = 0.7; ctx.stroke();
      roadBase(ctx, cam, far, T.verge, T.road, 'rgba(120,60,30,0.14)');
      camPoly(ctx, cam, [[-0.2, -0.3], [0.2, -0.3], [0.2, far], [-0.2, far]]); ctx.fillStyle = 'rgba(200,180,110,0.3)'; ctx.fill();
    },
    live: function (ctx, w, h, cam, sc, T, stage) {
      ctx.lineCap = 'round';
      ctx.beginPath();
      scatter(ctx, cam, sc, 0.18, 12, 80, function (i) { return (hash(i) * 2 - 1) * 0.96; }, function (p, i, u) { var l = 0.045 * u * (0.5 + hash(i + 9)); ctx.moveTo(p[0] - l, p[1]); ctx.quadraticCurveTo(p[0], p[1] - l * 0.35, p[0] + l, p[1]); });
      ctx.strokeStyle = 'rgba(110,60,30,0.38)'; ctx.lineWidth = Math.max(0.6, 1.3 * cam.s(0.5)); ctx.stroke();
      // wiregrass clumps on the verges and the open floor
      ctx.beginPath();
      scatter(ctx, cam, sc, 0.07, 10, 220, function (i) { var sd = hash(i * 7) < 0.5 ? -1 : 1; return sd * (1.08 + hash(i * 3) * 1.6); }, function (p, i, u) { var th = 0.06 * u; ctx.moveTo(p[0] - th * 0.6, p[1] - th * 0.8); ctx.quadraticCurveTo(p[0] - th * 0.1, p[1] - th * 0.2, p[0], p[1]); ctx.quadraticCurveTo(p[0] + th * 0.05, p[1] - th * 0.7, p[0] + th * 0.1, p[1] - th * 1.2); ctx.moveTo(p[0] + th * 0.1, p[1]); ctx.quadraticCurveTo(p[0] + th * 0.4, p[1] - th * 0.4, p[0] + th * 0.7, p[1] - th * 0.8); });
      ctx.strokeStyle = PW.grass; ctx.lineWidth = 0.8; ctx.stroke();
    },
    plan: function (T, seed, endZ, stage, r) {
      var items = [], sd, z;
      function fn(z0, f) { items.push({ t: 'fn', z: z0, draw: f }); }
      var pz = 3 + r() * 2.5, ps = r() < 0.5 ? -1 : 1, pens = [[ps, pz]];
      if (r() < 0.7) pens.push([-ps, pz + 2.5 + r() * 2]);
      function inPen(X, z1) { for (var k = 0; k < pens.length; k++) if (X * pens[k][0] > 2.0 && X * pens[k][0] < 4.8 && z1 > pens[k][1] - 0.4 && z1 < pens[k][1] + 2.2) return true; return false; }
      for (sd = -1; sd <= 1; sd += 2) {
        // open woods: pines scattered wide, nothing under them but grass
        var rows = [[1.6, 0.8, 1.3, 0.2], [2.8, 1.2, 1.5, 0.24], [4.4, 2.0, 1.6, 0.28]];
        for (var ro = 0; ro < rows.length; ro++) {
          z = -0.9 + r() * 0.8;
          while (z < endZ + 1.8) {
            var X = sd * (rows[ro][0] + r() * rows[ro][1]);
            if (!inPen(X, z)) (function (X2, z1, rad) { fn(z1, function (ctx, cam) { longleaf(ctx, cam, X2, z1, rad, {}); }); })(X, z, rows[ro][3] + r() * 0.05);
            z += rows[ro][2] + r() * 1.0;
          }
        }
      }
      for (var k = 0; k < pens.length; k++) (function (s2, z1) { fn(z1, function (ctx, cam) { pen(ctx, cam, s2 * 2.2, s2 * 4.5, z1, z1 + 1.8); }); })(pens[k][0], pens[k][1]);
      return items;
    },
    end: function (ctx, cam, z0, stage, T, r) {
      // the low rise ahead: the road climbs it; pines along the crest; a pen at its foot
      var S = Solid(ctx, cam, 1), zc = z0 + 3.2, i, crest = [];
      for (i = -12; i <= 12; i += 1.5) crest.push([i, zc + Math.abs(i) * 0.1, 0.42 + 0.12 * Math.sin(i * 0.7) - Math.abs(i) * 0.012]);
      var face = [[-14, z0, 0]].concat(crest, [[14, z0, 0]]);
      S.poly(face); FS(ctx, PW.hill, 'rgba(43,33,24,0.6)', 0.8);
      ctx.save(); S.poly(face); ctx.clip(); ctx.beginPath(); for (i = 1; i < 6; i++) { var f = i / 6; S.seg([-14, z0 + (zc - z0) * f, 0.42 * f], [14, z0 + (zc - z0) * f, 0.42 * f]); } ctx.strokeStyle = 'rgba(150,120,50,0.25)'; ctx.lineWidth = 0.7; ctx.stroke(); ctx.restore();
      S.poly([[-1.04, z0, 0], [1.04, z0, 0], [0.75, zc, 0.44], [-0.75, zc, 0.44]]); ctx.fillStyle = T.road; ctx.fill();
      ctx.beginPath(); S.seg([-1.04, z0, 0], [-0.75, zc, 0.44]); S.seg([1.04, z0, 0], [0.75, zc, 0.44]); ctx.strokeStyle = 'rgba(43,33,24,0.6)'; ctx.lineWidth = 0.9; ctx.stroke();
      var tr = [];
      for (i = 0; i < 16; i++) { var X = -9 + i * 1.2 + (r() - 0.5) * 0.6; if (Math.abs(X) < 1.2) continue; tr.push([X, zc + 0.3 + r() * 1.6]); }
      tr.sort(function (a, b) { return b[1] - a[1]; });
      for (i = 0; i < tr.length; i++) {
        // stand each pine on the slope: lift by drawing at its crest height
        ctx.save(); var g = wp(cam, tr[i][0], tr[i][1], 0), g2 = wp(cam, tr[i][0], tr[i][1], 0.42); ctx.translate(0, g2[1] - g[1]);
        longleaf(ctx, cam, tr[i][0], tr[i][1], 0.24, { noShadow: true }); ctx.restore();
      }
      pen(ctx, cam, 1.6, 3.8, z0 - 1.2, z0 + 0.2);
      longleaf(ctx, cam, -2.1, z0 - 0.3, 0.26, {});
    },
    props: function (ctx, x0, x1, h, side, r, cx, s, mw) {
      // a straight split-rail fence down the edge with doubled posts, wiregrass, a fallen cone or two
      var fx = side < 0 ? x0 + mw * 0.35 : x1 - mw * 0.35, y;
      ctx.beginPath(); for (y = 4; y < h; y += 6 + r() * 7) { var tx = (side < 0 ? x0 : x0) + r() * mw, th = 3 + r() * 2.5; ctx.moveTo(tx - th * 0.5, y - th); ctx.lineTo(tx, y); ctx.lineTo(tx + th * 0.4, y - th * 1.1); }
      ctx.strokeStyle = PW.grass; ctx.lineWidth = 0.8; ctx.stroke();
      for (var k = 0; k < 2; k++) { L(ctx, fx - 2.2 + k * 4.4, 0, fx - 2.2 + k * 4.4, h, C.ink, 2.6); L(ctx, fx - 2.2 + k * 4.4, 0, fx - 2.2 + k * 4.4, h, '#B99A6A', 0.9); }
      ctx.fillStyle = C.ink; for (y = 12; y < h; y += 44) { ctx.fillRect(fx - 4, y, 8, 3); }
      for (y = 60 + r() * 80; y < h - 20; y += 120 + r() * 120) { var cxx = side < 0 ? x1 - 4 : x0 + 4; E(ctx, cxx, y, 1.6, 2.8, 0.4); FS(ctx, PW.bark, C.ink, 0.7); }
    }
  };

  // ---------- YORKTOWN: the siege lines, batteries and zigzag trenches, tents behind, the river and the French fleet ----------
  X8.yorktown = {
    stat: function (ctx, w, h, cam, far, T, stage) {
      var r = rng(401), hy = cam.hy, i;
      ctx.lineCap = 'round';
      strokesH(ctx, w, 70, hy - 6, 30, r, 'rgba(122,85,18,0.2)', 0.8, 1.6);
      // powder smoke drifting over the lines
      ctx.save(); ctx.globalAlpha = 0.45; smokeBank(ctx, w * 0.22, hy - 12, w * 0.32, { h: 7, seed: 3 }); smokeBank(ctx, w * 0.84, hy - 18, w * 0.24, { h: 6, seed: 5 }); ctx.restore();
      // Gloucester Point's low shore across the river
      ctx.fillStyle = '#E2D7BA'; ctx.beginPath(); ctx.moveTo(0, hy); for (i = 0; i <= 12; i++) ctx.lineTo(i / 12 * w, hy - 3 - r() * 3); ctx.lineTo(w, hy); ctx.closePath(); FS(ctx, '#E2D7BA', 'rgba(43,33,24,0.5)', 0.7);
      L(ctx, 0, hy, w, hy, C.ink, 1);
      ctx.fillStyle = T.ground; ctx.fillRect(0, hy + 0.5, w, h - hy);
      ctx.beginPath();
      for (i = 0; i < 80; i++) { var d = Math.pow(r(), 1.3) * 16, xs = (r() < 0.5 ? -1 : 1) * (1.2 + r() * 6), p = cam.pt(xs, d), l = 0.06 * cam.half * p[2]; ctx.moveTo(p[0] - l, p[1]); ctx.quadraticCurveTo(p[0], p[1] - l * 0.4, p[0] + l, p[1]); }
      ctx.strokeStyle = 'rgba(43,33,24,0.18)'; ctx.lineWidth = 0.8; ctx.stroke();
      roadBase(ctx, cam, far, T.verge, T.road, 'rgba(43,33,24,0.17)');
    },
    live: function (ctx, w, h, cam, sc, T, stage) {
      ctx.lineCap = 'round';
      ctx.beginPath();
      scatter(ctx, cam, sc, 0.18, 12, 80, function (i) { return (hash(i) * 2 - 1) * 0.96; }, function (p, i, u) { var l = 0.05 * u * (0.5 + hash(i + 9)); ctx.moveTo(p[0] - l, p[1]); ctx.quadraticCurveTo(p[0], p[1] - l * 0.35, p[0] + l, p[1]); });
      ctx.strokeStyle = 'rgba(43,33,24,0.4)'; ctx.lineWidth = Math.max(0.6, 1.4 * cam.s(0.5)); ctx.stroke();
      ctx.beginPath();
      scatter(ctx, cam, sc, 0.14, 9, 90, function (i) { var sd = hash(i * 7) < 0.5 ? -1 : 1; return sd * (1.1 + hash(i * 3) * 0.45); }, function (p, i, u) { var th = 0.045 * u; ctx.moveTo(p[0] - th * 0.45, p[1] - th * 0.7); ctx.quadraticCurveTo(p[0] - th * 0.1, p[1] - th * 0.2, p[0], p[1]); ctx.quadraticCurveTo(p[0] + th * 0.05, p[1] - th * 0.6, p[0] + th * 0.15, p[1] - th); });
      ctx.strokeStyle = 'rgba(43,74,46,0.38)'; ctx.lineWidth = 0.7; ctx.stroke();
    },
    plan: function (T, seed, endZ, stage, r) {
      var items = [], sd, z;
      function fn(z0, f) { items.push({ t: 'fn', z: z0, draw: f }); }
      for (sd = -1; sd <= 1; sd += 2) {
        z = 1.0 + r() * 0.8;
        var last = null;
        while (z < endZ + 0.6) {
          var xA = 1.5 + r() * 0.2, xB = xA + 1.5 + r() * 0.9, g = 2;
          (function (a, b, z1, s2, n) { fn(z1 + 0.5, function (ctx, cam) { if (s2 < 0) battery(ctx, cam, -b, -a, z1, n); else battery(ctx, cam, a, b, z1, n); }); })(xA, xB, z, sd, g);
          // the zigzag trench back to the last battery
          if (last != null) {
            var zz = [], zl = last + 1.0, zn = z - 0.1, steps = Math.max(1, Math.round((zn - zl) / 0.9));
            for (var k = 0; k <= steps; k++) zz.push([sd * (k % 2 ? 3.5 : 2.6), zl + (zn - zl) * k / steps, 0]);
            (function (pts, z1) { fn(z1, function (ctx, cam) { trench(ctx, cam, pts); }); })(zz, zn);
          }
          last = z;
          // tents in a row well behind
          for (var t = 0; t < 3; t++) (function (X, z1, s2) { fn(z1, function (ctx, cam) { tent(ctx, cam, X, z1, s2); }); })(sd * (4.6 + t * 0.75 + r() * 0.2), z + 0.6 + r() * 0.4, sd);
          z += 2.4 + r() * 1.6;
        }
      }
      return items;
    },
    end: function (ctx, cam, z0, stage, T, r) {
      // the York River downstream, the French ships of the line at its mouth, the town's houses on the bluff to the left
      groundBand(ctx, cam, z0 + 0.8, 600, 80, C.water);
      waterLines(ctx, cam, z0 + 0.8, 600, 2.3, 0.26);
      ship(ctx, cam, 3.4, z0 + 12, 3.2, -1, { pen: '#F4F0E4', decks: 2, ensign: true });
      ship(ctx, cam, -2.2, z0 + 17, 3.0, 1, { pen: '#F4F0E4', decks: 2, ensign: true });
      ship(ctx, cam, 0.9, z0 + 24, 2.6, -1, { pen: '#F4F0E4' });
      // the near bank and the bluff
      groundBand(ctx, cam, z0 - 2.5, z0 + 0.8, 80, T.ground);
      var e0 = wp(cam, -9, z0 + 0.8), e1 = wp(cam, 9, z0 + 0.8); L(ctx, e0[0], e0[1], e1[0], e1[1], 'rgba(43,33,24,0.7)', 1);
      var hs = [[-4.6, 'brick', 0.5, 0.75], [-3.55, 'frame', 0.42, 0.65], [-2.6, 'brick', 0.36, 0.7], [2.9, 'frame', 0.4, 0.6], [3.9, 'brick', 0.45, 0.7]];
      for (var i = 0; i < hs.length; i++) farHouse(ctx, cam, hs[i][0], z0 + 0.1 + (i % 2) * 0.3, hs[i][2], hs[i][3], 0.32, hs[i][1]);
      // a low haze of powder smoke over the water
      var hy0 = wp(cam, 0, z0 + 30)[1], hy1 = wp(cam, 0, z0 + 2)[1];
      ctx.fillStyle = YK.haze; ctx.fillRect(0, hy0 - 6, cam.w || 400, Math.max(4, (hy1 - hy0) * 0.35));
      // the last parapet across the foot of the bluff, gabions on its crest
      battery(ctx, cam, -3.4, -1.3, z0 - 1.3, 1); battery(ctx, cam, 1.3, 3.4, z0 - 1.3, 1);
    },
    props: function (ctx, x0, x1, h, side, r, cx, s, mw) {
      // gabions (seen from above: a wicker ring of earth), fascines, a pyramid of shot
      var y, k;
      for (y = 26 + r() * 30; y < h - 16; y += 46 + r() * 40) {
        var pick = r();
        if (pick < 0.55) { var gr = s * 0.42; O(ctx, cx, y, gr); FS(ctx, YK.wicker, C.ink, 0.9); O(ctx, cx, y, gr * 0.62); FS(ctx, YK.earthDk, 'rgba(43,33,24,0.6)', 0.6);
          ctx.beginPath(); for (k = 0; k < 8; k++) { var a = k / 8 * TAU; ctx.moveTo(cx + Math.cos(a) * gr * 0.65, y + Math.sin(a) * gr * 0.65); ctx.lineTo(cx + Math.cos(a) * gr, y + Math.sin(a) * gr); } ctx.strokeStyle = 'rgba(43,33,24,0.5)'; ctx.lineWidth = 0.6; ctx.stroke(); }
        else if (pick < 0.85) fascine(ctx, cx, y, s);
        else { var bs = s * 0.16; for (k = 0; k < 3; k++) { O(ctx, cx - bs * 2 + k * bs * 2, y, bs); FS(ctx, C.charcoal, C.ink, 0.6); } O(ctx, cx - bs, y - bs * 1.6, bs); FS(ctx, C.charcoal, C.ink, 0.6); O(ctx, cx + bs, y - bs * 1.6, bs); FS(ctx, C.charcoal, C.ink, 0.6); }
      }
    }
  };

  // ---------- gate-type icons for the tier-2 gates, and the one-battle mark (v8) ----------
  // rally: three bars, an arrow rising on the shortest ("+N to your fewest")
  GATE_ICON.rally = function (ctx, fg, bg, px, big) {
    var bars = [[-15, 13], [-4.5, 5], [6, 9.5]];
    for (var i = 0; i < 3; i++) { P(ctx, [bars[i][0], 15, bars[i][0] + 8.5, 15, bars[i][0] + 8.5, 15 - bars[i][1], bars[i][0], 15 - bars[i][1]]); ctx.fillStyle = fg; ctx.fill(); }
    // the arrow over the short middle bar
    P(ctx, [-2.6, 7, 2.6, 7, 2.6, -4, 7.6, -4, 0, -15.5, -7.6, -4, -2.6, -4]); ctx.fillStyle = fg; ctx.fill();
    if (big) { L(ctx, -15, 13, -7.5, 13, bg, 0.9 * px); L(ctx, 6, 13, 13.5, 13, bg, 0.9 * px); }
  };
  // muster: tally marks struck through, and a plus (it grows with every gate passed)
  GATE_ICON.muster = function (ctx, fg, bg, px, big) {
    var xs = big ? [-14, -9, -4, 1] : [-13, -7, -1];
    for (var i = 0; i < xs.length; i++) L(ctx, xs[i], -5, xs[i], 15, fg, 3.4);
    L(ctx, -17, 11, 4.5, -2, fg, 3.2);
    P(ctx, [9.5, -15, 13.5, -15, 13.5, -10, 18.5, -10, 18.5, -6, 13.5, -6, 13.5, -1, 9.5, -1, 9.5, -6, 4.5, -6, 4.5, -10, 9.5, -10]); ctx.fillStyle = fg; ctx.fill();
  };
  // militia: a man in a round hat and fringed hunting shirt, an hourglass at his side ("for one battle")
  GATE_ICON.militia = function (ctx, fg, bg, px, big) {
    ctx.fillStyle = fg;
    E(ctx, -4, -10.5, 9, 2.6); ctx.fill();
    ctx.beginPath(); ctx.moveTo(-9, -10.5); ctx.quadraticCurveTo(-9, -17.5, -4, -17.5); ctx.quadraticCurveTo(1, -17.5, 1, -10.5); ctx.closePath(); ctx.fill();
    O(ctx, -4, -6, 3.6); ctx.fillStyle = bg; ctx.fill(); O(ctx, -4, -6, 3.6); ctx.strokeStyle = fg; ctx.lineWidth = Math.max(1.4, 1.1 * px); ctx.stroke();
    ctx.fillStyle = fg;
    P(ctx, [-13, 15, -12, 0, -8, -2.5, 0, -2.5, 4, 0, 5, 15]); ctx.fill();
    // the shirt's fringed cape and belt, cut in the ground colour
    ctx.beginPath(); ctx.moveTo(-11.5, 3.5); ctx.quadraticCurveTo(-4, 7, 3.5, 3.5); ctx.strokeStyle = bg; ctx.lineWidth = Math.max(1, 0.9 * px); ctx.stroke();
    L(ctx, -12.5, 9.5, 4.5, 9.5, bg, Math.max(1, 0.9 * px));
    if (big) { ctx.beginPath(); for (var f = -10; f <= 2; f += 2.4) { ctx.moveTo(f, 4.6); ctx.lineTo(f - 0.3, 6.6); } ctx.lineWidth = 0.7 * px; ctx.stroke(); }
    // the hourglass
    P(ctx, [8, -3, 18, -3, 18, -1.2, 14.2, 5.5, 18, 12.2, 18, 14, 8, 14, 8, 12.2, 11.8, 5.5, 8, -1.2]); ctx.fillStyle = fg; ctx.fill();
    P(ctx, [10.4, 11.6, 15.6, 11.6, 13, 8]); ctx.fillStyle = bg; ctx.fill();
  };
  // french: a fleur-de-lis (the allies' mark on French-named gates)
  GATE_ICON.french = function (ctx, fg, bg, px, big) {
    ctx.fillStyle = fg;
    // the centre petal
    ctx.beginPath(); ctx.moveTo(0, -16.5); ctx.bezierCurveTo(5.5, -10.5, 5, -3, 1.8, 3); ctx.lineTo(-1.8, 3); ctx.bezierCurveTo(-5, -3, -5.5, -10.5, 0, -16.5); ctx.closePath(); ctx.fill();
    // the side petals curling out and down
    for (var sd = -1; sd <= 1; sd += 2) {
      ctx.beginPath(); ctx.moveTo(sd * 2.4, 3.5); ctx.bezierCurveTo(sd * 3, -6, sd * 12, -11, sd * 15.5, -6.5); ctx.bezierCurveTo(sd * 17.5, -3.5, sd * 15.5, 0.5, sd * 12.2, -0.6);
      ctx.bezierCurveTo(sd * 13.6, -4, sd * 9.5, -5, sd * 7.6, 1); ctx.lineTo(sd * 6.8, 3.5); ctx.closePath(); ctx.fill();
      // the lower foot
      ctx.beginPath(); ctx.moveTo(sd * 1.6, 8.5); ctx.bezierCurveTo(sd * 3, 12.5, sd * 8, 14, sd * 10.5, 12.5); ctx.bezierCurveTo(sd * 8, 11.5, sd * 6, 9.5, sd * 5.5, 8.5); ctx.closePath(); ctx.fill();
    }
    ctx.beginPath(); ctx.moveTo(-1.8, 8); ctx.lineTo(1.8, 8); ctx.lineTo(0.8, 15.5); ctx.lineTo(-0.8, 15.5); ctx.closePath(); ctx.fill();
    // the band
    rrect(ctx, -9.5, 3.2, 19, 5, 1.2); ctx.fill();
    if (big) { L(ctx, -8, 5.7, 8, 5.7, bg, 0.8 * px); ctx.beginPath(); ctx.moveTo(0, -12); ctx.quadraticCurveTo(1.6, -6, 0, 0); ctx.strokeStyle = bg; ctx.lineWidth = 0.7 * px; ctx.stroke(); }
  };
  // militiaMark(ctx, x, y, size, {color, bg}): a small hourglass for soldiers who stay one battle only. size = the
  // figure's size (9..16 px); the mark is about 0.42 x size high (at least 5 px), centred on x, y: draw it just above the hat.
  function militiaMark(ctx, x, y, size, opts) {
    opts = opts || {};
    var hgt = Math.max(5, size * 0.42), w = hgt * 0.72, fg = opts.color || C.ink, bg = opts.bg || C.paper, lw = Math.max(0.8, hgt * 0.1);
    ctx.save(); ctx.translate(Math.round(x * 2) / 2, Math.round(y * 2) / 2); ctx.lineJoin = 'round';
    P(ctx, [-w / 2, -hgt / 2, w / 2, -hgt / 2, 0, 0, w / 2, hgt / 2, -w / 2, hgt / 2, 0, 0]); FS(ctx, bg, fg, lw);
    P(ctx, [-w * 0.28, hgt / 2, w * 0.28, hgt / 2, 0, hgt * 0.18]); ctx.fillStyle = fg; ctx.fill();
    L(ctx, -w * 0.62, -hgt / 2, w * 0.62, -hgt / 2, fg, lw * 1.3); L(ctx, -w * 0.62, hgt / 2, w * 0.62, hgt / 2, fg, lw * 1.3);
    ctx.restore();
  }

  //X8-END
  //ICONS9-BEGIN
  // ======================================================================
  // ICONS, version 9 (after docs/design/REVIEW-icons.md): the eight campaign roundels (vignette), the six historic
  // battle plates (battleIcon), the three Quick Play mode marks (modeIcon) and the state badges (wonSeal, lockMark).
  // Every picture is drawn in a 48-unit box centred on 0,0 (y down; light from the upper left).
  // k = { lod, u, s, d }: lod 2 = small (box under 30 px: the 22 px map marker; two or three flat shapes, no hatching,
  // no line under 1 px), lod 1 = medium (30-49 px: a few cut lines, hatching at 2 px gaps or more),
  // lod 0 = large (50 px and up: full). k.u = design units per screen px. See ART-DIRECTION.md, "Icons, version 9".
  // ======================================================================
  var I9 = {
    lamp: '#F2C350', lampGlow: 'rgba(242,195,80,0.35)',
    wbSky: '#F1E6CF', lawn: '#A3A774',
    harbour: '#8FA3B5',
    ice: '#EEF1F0', river: '#C9D3D7', dawn: '#EFDDAE',
    warm: '#F0E0BC', crownLt: '#D2A04A', crown: '#B8862B', crownDk: '#9A4A26', bark: '#4E3A2A',
    night: '#2C3444', moon: '#F3F0E0', rock: '#17191F', rockLt: '#4A505C',
    swamp: '#5F6E52', fox: '#5E4632', foxDk: '#3E2E22', foxEye: '#D9A642',
    clay: '#D6B999', sun: '#C9963A', cow: '#3A3632', cowLt: '#57524C', horn: '#EFE6D2', muzzle: '#8C8174',
    powder: '#C9C2B4', iron: '#2A2622', bed: '#7A5E40', flash: '#F2C350',
    steel: '#DCDFDF', steelDk: '#9EA4A7', wood: '#8F7046',
    bronze: '#9A6A3A', silver: '#A9AEB3', gold: '#B8862B'
  };
  function k9(d) { var s = d / 48; return { d: d, s: s, u: 1 / s, lod: d < 30 ? 2 : d < 50 ? 1 : 0 }; }
  // outline width for subjects (screen px -> units): 1 px at small and medium, 1.25 px at large
  function ol9(k, f) { return (k.lod === 0 ? 1.25 : 1.0) * k.u * (f || 1); }
  // 45-degree hatching ('/') clipped to the current path: never at lod 2, gaps at least 2 px
  function hatch9(ctx, k, x0, y0, x1, y1, gapPx, alpha) {
    if (k.lod === 2) return;
    hatchPath(ctx, x0, y0, x1, y1, Math.max(gapPx, 2) * k.u, alpha, 0.6 * k.u);
  }
  function hl9(ctx, k, x0, y0, x1, y1, gapPx, col) {
    if (k.lod === 2) return;
    ctx.beginPath(); for (var y = y0 + gapPx * k.u / 2; y < y1; y += gapPx * k.u) { ctx.moveTo(x0, y); ctx.lineTo(x1, y); }
    ctx.strokeStyle = col; ctx.lineWidth = 0.6 * k.u; ctx.stroke();
  }
  function fill9(ctx, col) { ctx.fillStyle = col; ctx.fillRect(-26, -26, 52, 52); }
  function band9(ctx, col, y0, y1) { ctx.fillStyle = col; ctx.fillRect(-26, y0, 52, y1 - y0); }
  function lobes9(ctx, a) { ctx.beginPath(); for (var i = 0; i < a.length; i++) { ctx.moveTo(a[i][0] + a[i][2], a[i][1]); ctx.arc(a[i][0], a[i][1], a[i][2], 0, TAU); } }

  // ---------- the eight campaign roundels ----------
  var PLACE9 = {
    // WILLIAMSBURG: the octagonal Powder Magazine (the Gunpowder Incident, 1775): a squat brick octagon under a
    // tall shingle cone with a finial. Brick and shingle-dark on paper (mid-dark on light).
    williamsburg: function (ctx, k) {
      var o = ol9(k);
      fill9(ctx, I9.wbSky); hl9(ctx, k, -26, -26, 26, 15, 3, 'rgba(43,33,24,0.10)');
      band9(ctx, I9.lawn, 15, 26); L(ctx, -26, 15, 26, 15, C.ink, o);
      if (k.lod < 2) { ctx.save(); P(ctx, [10, 15, 26, 15, 26, 20, 16, 20]); hatch9(ctx, k, 10, 15, 26, 20, 2, 0.45); ctx.restore(); }
      // three faces of the octagon: left (lit, narrow), centre (lit), right (shade)
      P(ctx, [-14, -2, -6, -1, -6, 16, -14, 15]); FS(ctx, C.brick, C.ink, o);
      P(ctx, [-6, -1, 6, -1, 6, 16, -6, 16]); FS(ctx, C.brick, C.ink, o);
      P(ctx, [6, -1, 14, -2, 14, 15, 6, 16]); FS(ctx, C.brickDk, C.ink, o);
      if (k.lod < 2) { ctx.save(); P(ctx, [6, -1, 14, -2, 14, 15, 6, 16]); hatch9(ctx, k, 6, -2, 14, 16, 2, 0.35); ctx.restore(); }
      if (k.lod === 0) { ctx.beginPath(); for (var y = 1; y < 16; y += 2) { ctx.moveTo(-13.6, y - 0.1); ctx.lineTo(-6.2, y); ctx.moveTo(-5.8, y); ctx.lineTo(5.8, y); } ctx.strokeStyle = 'rgba(43,33,24,0.22)'; ctx.lineWidth = 0.5 * k.u; ctx.stroke(); }
      // the door (arched, dark) in the centre face
      ctx.beginPath(); ctx.moveTo(-2.8, 16); ctx.lineTo(-2.8, 9); ctx.arc(0, 9, 2.8, Math.PI, 0); ctx.lineTo(2.8, 16); ctx.closePath(); FS(ctx, C.ink, null, 0);
      // the eight-sided cone: four facets show, lit left to shaded right, with ridge lines at the corners
      var ex = [-16.5, -7, 7, 16.5], ey = [-1.4, -0.2, -0.2, -1.4], ay = -19, fc = [C.shingle, C.shingle, '#7D705F', C.shingleDk];
      P(ctx, [ex[0], ey[0], 0, ay, ex[1], ey[1]]); FS(ctx, fc[0], C.ink, o);
      P(ctx, [ex[1], ey[1], 0, ay, ex[2], ey[2]]); FS(ctx, fc[1], C.ink, o);
      P(ctx, [ex[2], ey[2], 0, ay, ex[3], ey[3]]); FS(ctx, fc[3], C.ink, o);
      if (k.lod < 2) { ctx.save(); P(ctx, [ex[2], ey[2], 0, ay, ex[3], ey[3]]); hatch9(ctx, k, 0, ay, 17, 1, 2, 0.4); ctx.restore(); }
      if (k.lod === 0) { ctx.beginPath(); for (var r = 0.3; r < 1; r += 0.17) { ctx.moveTo(ex[0] * r, ay + (ey[0] - ay) * r); ctx.lineTo(ex[1] * r, ay + (ey[1] - ay) * r); ctx.lineTo(ex[2] * r, ay + (ey[2] - ay) * r); } ctx.strokeStyle = 'rgba(43,33,24,0.3)'; ctx.lineWidth = 0.5 * k.u; ctx.stroke(); }
      // the eave: a pale cornice line under the cone
      ctx.beginPath(); ctx.moveTo(ex[0], ey[0]); ctx.lineTo(ex[1], ey[1]); ctx.lineTo(ex[2], ey[2]); ctx.lineTo(ex[3], ey[3]); ctx.strokeStyle = C.ink; ctx.lineWidth = o * 1.4; ctx.stroke();
      if (k.lod < 2) { ctx.beginPath(); ctx.moveTo(ex[0] + 1, ey[0] + 1.2); ctx.lineTo(ex[1], ey[1] + 1.2); ctx.lineTo(ex[2], ey[2] + 1.2); ctx.lineTo(ex[3] - 1, ey[3] + 1.2); ctx.strokeStyle = C.paper; ctx.lineWidth = 0.9 * k.u; ctx.stroke(); }
      // finial: a ball and a short spike
      O(ctx, 0, -19.6, k.lod === 2 ? 1.5 : 1.2); FS(ctx, C.ink, null, 0); L(ctx, 0, -19.6, 0, -22.5, C.ink, Math.max(o, 1 * k.u));
    },
    // BOSTON: the Old North steeple, two lanterns hung in it ("two if by sea"): a pale needle on harbour grey-blue.
    boston: function (ctx, k) {
      var o = ol9(k);
      fill9(ctx, I9.harbour); hl9(ctx, k, -26, -26, 26, 26, 3, 'rgba(30,40,55,0.16)');
      P(ctx, [-6, 26, -6, 2, 6, 2, 6, 26]); FS(ctx, C.brick, C.ink, o);
      ctx.fillStyle = C.brickDk; ctx.fillRect(2.4, 2.6, 3.2, 24);
      if (k.lod < 2) { ctx.fillStyle = C.ink; ctx.beginPath(); ctx.moveTo(-1.4, 14); ctx.lineTo(-1.4, 9.5); ctx.arc(0, 9.5, 1.4, Math.PI, 0); ctx.lineTo(1.4, 14); ctx.fill(); }
      if (k.lod === 0) { ctx.beginPath(); for (var y = 4; y < 26; y += 2) { ctx.moveTo(-5.6, y); ctx.lineTo(5.6, y); } ctx.strokeStyle = 'rgba(43,33,24,0.25)'; ctx.lineWidth = 0.45 * k.u; ctx.stroke(); }
      P(ctx, [-5.4, 2, 5.4, 2, 5.4, -5, -5.4, -5]); FS(ctx, C.paper, C.ink, o);
      P(ctx, [-4.2, -5, 4.2, -5, 4.2, -10.5, -4.2, -10.5]); FS(ctx, C.paper, C.ink, o);
      P(ctx, [-3.2, -10.5, 3.2, -10.5, 3.2, -14, -3.2, -14]); FS(ctx, C.paper, C.ink, o);
      P(ctx, [-2.6, -14, 2.6, -14, 0, -23]); FS(ctx, C.paper, C.ink, o);
      ctx.fillStyle = '#C9BFA6'; ctx.fillRect(3, -4.6, 2, 6.2); ctx.fillRect(2.4, -10.1, 1.4, 4.8); ctx.fillRect(1.9, -13.6, 1, 3.2); P(ctx, [0, -22.4, 2.4, -14.2, 0.9, -14.2]); ctx.fill();
      var lp = [[0, -1.6, 1.8], [0, -7.8, 1.5]];
      for (var i = 0; i < 2; i++) {
        if (k.lod < 2) { O(ctx, 0, lp[i][1], lp[i][2] * 2.1); ctx.fillStyle = I9.lampGlow; ctx.fill(); }
        ctx.fillStyle = C.ink; ctx.fillRect(-lp[i][2] - 0.7, lp[i][1] - lp[i][2] * 1.3 - 0.7, lp[i][2] * 2 + 1.4, lp[i][2] * 2.6 + 1.4);
        ctx.fillStyle = I9.lamp; ctx.fillRect(-lp[i][2], lp[i][1] - lp[i][2] * 1.3, lp[i][2] * 2, lp[i][2] * 2.6);
      }
    },
    // TRENTON: the crossing: a long Durham boat in side view, one man in Continental blue standing with a pole,
    // on snow-white ice under a faint dawn band. Dark on very light; the only long flat shape.
    trenton: function (ctx, k) {
      var o = ol9(k);
      fill9(ctx, I9.ice); band9(ctx, I9.dawn, -4, 0);
      band9(ctx, I9.river, 4, 26); hl9(ctx, k, -26, 4, 26, 26, 2.6, 'rgba(60,80,95,0.25)');
      ctx.save(); ctx.translate(0, -2); ctx.scale(0.88, 0.88);
      L(ctx, 9, -17, 15, 20, C.ink, Math.max(1.6 * k.u, 1.4));
      P(ctx, [-23, 3, -18, 6, 20, 6, 22, 4.5, 18, 12.5, -15, 12.5]); FS(ctx, C.charcoal, C.ink, o);
      if (k.lod < 2) L(ctx, -18, 7.6, 19.5, 7.6, 'rgba(241,230,207,0.55)', 0.8 * k.u);
      var mx = 1;
      P(ctx, [mx - 3.2, 6.2, mx - 2.6, -4, mx - 3.8, -9, mx + 3.6, -9, mx + 3, -4, mx + 3.4, 6.2]); FS(ctx, C.blue, C.ink, o);
      if (k.lod < 2) { P(ctx, [mx - 2.4, 6.2, mx - 2, 0, mx + 2.4, 0, mx + 2.6, 6.2]); FS(ctx, '#E3D9C4', C.ink, o * 0.7); L(ctx, mx, 1, mx, 6.2, C.ink, 0.7 * k.u); }
      L(ctx, mx + 2.6, -7, 10.4, -11.5, C.blue, 2.2); L(ctx, mx + 2.6, -4.6, 11.4, -6, C.blue, 2.0);
      O(ctx, mx, -11.4, 2.4); FS(ctx, '#D8C4A4', C.ink, o * 0.8);
      ctx.save(); ctx.translate(mx, -13); ctx.beginPath(); ctx.moveTo(-5.4, -0.4); ctx.quadraticCurveTo(0, -1.6, 5.4, -0.4); ctx.lineTo(0, 1.8); ctx.closePath(); FS(ctx, C.ink, null, 0);
      ctx.beginPath(); ctx.moveTo(-2.6, -1); ctx.bezierCurveTo(-2.6, -3.6, 2.6, -3.6, 2.6, -1); ctx.closePath(); FS(ctx, C.ink, null, 0); ctx.restore();
      if (k.lod === 0) { ctx.beginPath(); ctx.moveTo(-22, 15); ctx.lineTo(-12, 15); ctx.moveTo(12, 15.5); ctx.lineTo(21, 15.5); ctx.strokeStyle = 'rgba(250,248,242,0.9)'; ctx.lineWidth = 0.8 * k.u; ctx.stroke(); }
      ctx.restore();
    },
    // SARATOGA: one autumn oak: a big round crown on a short trunk. Ochre with rust shade on warm paper (mid on light).
    saratoga: function (ctx, k) {
      var o = ol9(k), i;
      fill9(ctx, I9.warm); hl9(ctx, k, -26, -26, 26, 14, 3.2, 'rgba(122,85,18,0.14)');
      P(ctx, [-26, 15, -10, 13.6, 8, 14.6, 26, 13.4, 26, 26, -26, 26]); FS(ctx, '#C9AE74', C.ink, o);
      P(ctx, [-5.5, 16, -2.4, 11, -2, 0, 2, 0, 2.4, 11, 5.5, 16]); FS(ctx, I9.bark, C.ink, o);
      var lb = [[-9, -5, 9], [9, -5, 9], [0, -12, 10.5], [-4, 1, 7.5], [5, 1, 7.5], [-12, -12, 6.5], [11, -12, 6.5], [0, -18, 6]];
      lobes9(ctx, lb); ctx.strokeStyle = C.ink; ctx.lineWidth = o * 2; ctx.stroke(); ctx.fillStyle = I9.crown; ctx.fill();
      ctx.save(); lobes9(ctx, lb); ctx.clip();
      if (k.lod < 2) { ctx.beginPath(); for (i = 0; i < lb.length; i++) { var lx = lb[i][0] - lb[i][2] * 0.3, ly = lb[i][1] - lb[i][2] * 0.34, rr = lb[i][2] * 0.6; ctx.moveTo(lx + rr, ly); ctx.arc(lx, ly, rr, 0, TAU); } ctx.fillStyle = I9.crownLt; ctx.fill(); }
      var shade = function () { ctx.beginPath(); ctx.moveTo(-26, 6); ctx.quadraticCurveTo(4, 4, 9, -7); ctx.quadraticCurveTo(14, -16, 26, -19); ctx.lineTo(26, 26); ctx.lineTo(-26, 26); ctx.closePath(); };
      shade(); ctx.fillStyle = I9.crownDk; ctx.fill();
      if (k.lod < 2) { shade(); hatch9(ctx, k, -26, -22, 26, 12, 2.2, 0.35); }
      ctx.restore();
      if (k.lod === 0) { ctx.fillStyle = I9.crownDk; [[-18, 9], [16, 7.5], [20, 11], [-21, 12]].forEach(function (p) { P(ctx, [p[0] - 1, p[1], p[0], p[1] - 0.8, p[0] + 1, p[1], p[0], p[1] + 0.8]); ctx.fill(); }); }
    },
    // STONY POINT: a crescent moon over the black rock headland with a bare flagstaff (no flag). Night ink ground.
    stonypoint: function (ctx, k) {
      var o = ol9(k);
      fill9(ctx, I9.night); hl9(ctx, k, -26, -26, 26, 6, 2.6, 'rgba(210,216,230,0.10)');
      O(ctx, -9, -11, 7.2); ctx.fillStyle = I9.moon; ctx.fill(); O(ctx, -5.6, -13.4, 6.4); ctx.fillStyle = I9.night; ctx.fill();
      if (k.lod < 2) { ctx.beginPath(); for (var y = 12; y < 25; y += 2.6) { ctx.moveTo(-22, y); ctx.lineTo(-15, y); } ctx.strokeStyle = 'rgba(243,240,224,0.5)'; ctx.lineWidth = 0.7 * k.u; ctx.stroke(); }
      var rock = [-26, 13, -14, 10, -6, 4, 0, -1, 7, -3, 13, -1.5, 17, 4, 21, 9, 26, 10, 26, 26, -26, 26];
      P(ctx, rock); FS(ctx, I9.rock, C.ink, o);
      if (k.lod < 2) { P(ctx, [-14, 10, -6, 4, 0, -1, -3, 9]); ctx.fillStyle = I9.rockLt; ctx.fill(); }
      ctx.beginPath(); ctx.moveTo(-26, 13); ctx.lineTo(-14, 10); ctx.lineTo(-6, 4); ctx.lineTo(0, -1); ctx.lineTo(7, -3); ctx.strokeStyle = 'rgba(238,236,222,0.9)'; ctx.lineWidth = (k.lod === 2 ? 1.2 : 0.9) * k.u; ctx.stroke();
      L(ctx, 8, -2.6, 8, -20, I9.moon, (k.lod === 2 ? 1.2 : 1) * k.u);
      L(ctx, 6, -2.6, 10, -2.6, I9.moon, 0.9 * k.u);
      O(ctx, 8, -20.5, k.lod === 2 ? 1.3 : 0.9); ctx.fillStyle = I9.moon; ctx.fill();
    },
    // MARION: the Swamp Fox: a fox's head, front view (a downward triangle, two tall ears, pale cheeks), on swamp green.
    marion: function (ctx, k) {
      var o = ol9(k), i;
      fill9(ctx, I9.swamp); hl9(ctx, k, -26, -26, 26, 26, 3, 'rgba(20,30,20,0.16)');
      ctx.save(); ctx.translate(0, 1.5); ctx.scale(0.88, 0.88);
      P(ctx, [-14.5, -4, -15, -21, -4, -10]); FS(ctx, I9.fox, C.ink, o);
      P(ctx, [14.5, -4, 15, -21, 4, -10]); FS(ctx, I9.foxDk, C.ink, o);
      if (k.lod < 2) { P(ctx, [-13, -6, -13.6, -17.5, -6.5, -10]); ctx.fillStyle = C.ink; ctx.fill(); P(ctx, [13, -6, 13.6, -17.5, 6.5, -10]); ctx.fill();
        ctx.beginPath(); ctx.moveTo(-12.6, -8); ctx.lineTo(-11, -14); ctx.moveTo(-10.6, -8.6); ctx.lineTo(-9.6, -12); ctx.moveTo(12.6, -8); ctx.lineTo(11, -14); ctx.moveTo(10.6, -8.6); ctx.lineTo(9.6, -12); ctx.strokeStyle = 'rgba(241,230,207,0.75)'; ctx.lineWidth = 0.6 * k.u; ctx.stroke(); }
      var hd = [-6, -11, 0, -12, 6, -11, 13, -5, 17, 2, 12, 4.5, 4, 15, 0, 18, -4, 15, -12, 4.5, -17, 2, -13, -5];
      P(ctx, hd); FS(ctx, I9.fox, C.ink, o);
      ctx.save(); P(ctx, hd); ctx.clip(); P(ctx, [0.5, -13, 26, -13, 26, 20, 0.5, 20]); ctx.fillStyle = I9.foxDk; ctx.globalAlpha = 0.55; ctx.fill(); ctx.globalAlpha = 1;
      if (k.lod < 2) hatchPath(ctx, 0, -13, 20, 18, 2 * k.u, 0.35, 0.55 * k.u);
      if (k.lod === 0) { ctx.beginPath(); for (i = 0; i < 6; i++) { var fx = -9 + i * 3.4; ctx.moveTo(fx, -9.6); ctx.lineTo(fx * 0.8, -6.6); } ctx.strokeStyle = 'rgba(241,230,207,0.3)'; ctx.lineWidth = 0.5 * k.u; ctx.stroke(); }
      ctx.restore();
      P(ctx, [-17, 2, -12, 4.5, -4, 15, -2.4, 9, -7.4, 2.6, -12, 0.6]); FS(ctx, C.paper, C.ink, o * 0.8);
      P(ctx, [17, 2, 12, 4.5, 4, 15, 2.4, 9, 7.4, 2.6, 12, 0.6]); FS(ctx, '#DCCFB4', C.ink, o * 0.8);
      if (k.lod < 2) { ctx.beginPath(); ctx.moveTo(-15, 2.8); ctx.lineTo(-17.6, 4.4); ctx.moveTo(-13, 4); ctx.lineTo(-15, 6.4); ctx.moveTo(15, 2.8); ctx.lineTo(17.6, 4.4); ctx.moveTo(13, 4); ctx.lineTo(15, 6.4); ctx.strokeStyle = C.ink; ctx.lineWidth = 0.7 * k.u; ctx.stroke(); }
      E(ctx, 0, 16, 2.4, 1.8); FS(ctx, C.ink, null, 0);
      var ew = k.lod === 2 ? 1.6 : 1.3;
      for (i = -1; i <= 1; i += 2) {
        ctx.save(); ctx.translate(i * 5.4, -3); ctx.rotate(i * 0.42);
        E(ctx, 0, 0, 2.8, ew); FS(ctx, k.lod === 2 ? C.paper : I9.foxEye, C.ink, o * 0.8);
        if (k.lod < 2) { E(ctx, 0, 0, 0.5, ew * 0.9); ctx.fillStyle = C.ink; ctx.fill(); }
        ctx.restore();
      }
      if (k.lod < 2) { ctx.beginPath(); ctx.moveTo(-2, 0); ctx.lineTo(-1, 12); ctx.moveTo(2, 0); ctx.lineTo(1, 12); ctx.strokeStyle = 'rgba(43,33,24,0.45)'; ctx.lineWidth = 0.6 * k.u; ctx.stroke(); }
      ctx.restore();
    },
    // COWPENS: a cow's head, front view (a wide horn bar over a long face, a paper blaze), charcoal on pale red clay
    // with a low ochre sun behind. Dark on light, warm; the horns make a T where the fox makes a V.
    cowpens: function (ctx, k) {
      var o = ol9(k);
      fill9(ctx, I9.clay); hl9(ctx, k, -26, -26, 26, 26, 3.2, 'rgba(122,60,30,0.12)');
      O(ctx, 0, 9, 18.5); FS(ctx, I9.sun, null, 0);
      if (k.lod < 2) { ctx.save(); O(ctx, 0, 9, 18.5); ctx.clip(); hl9(ctx, k, -19, -10, 19, 9, 2.4, 'rgba(122,60,30,0.25)'); ctx.restore(); }
      band9(ctx, '#B98F69', 9, 26); L(ctx, -26, 9, 26, 9, C.ink, o);
      if (k.lod < 2) hl9(ctx, k, -26, 9, 26, 26, 2.6, 'rgba(70,40,20,0.25)');
      ctx.save(); ctx.translate(0, 2.5); ctx.scale(0.86, 0.86);
      ctx.beginPath();
      ctx.moveTo(-6, -8); ctx.quadraticCurveTo(-14, -8.6, -18.5, -13); ctx.quadraticCurveTo(-21.6, -16.6, -20.5, -21); ctx.quadraticCurveTo(-17.6, -15.6, -12.4, -12.6); ctx.quadraticCurveTo(-9, -11.4, -6, -12); ctx.closePath();
      ctx.moveTo(6, -8); ctx.quadraticCurveTo(14, -8.6, 18.5, -13); ctx.quadraticCurveTo(21.6, -16.6, 20.5, -21); ctx.quadraticCurveTo(17.6, -15.6, 12.4, -12.6); ctx.quadraticCurveTo(9, -11.4, 6, -12); ctx.closePath();
      FS(ctx, I9.horn, C.ink, o);
      P(ctx, [-7, -6, -15, -5, -16, -2, -8, -1.5]); FS(ctx, I9.cowLt, C.ink, o);
      P(ctx, [7, -6, 15, -5, 16, -2, 8, -1.5]); FS(ctx, I9.cow, C.ink, o);
      var hd = function () { ctx.beginPath(); ctx.moveTo(-8, -11.5); ctx.quadraticCurveTo(0, -14.2, 8, -11.5); ctx.lineTo(7.6, -3); ctx.quadraticCurveTo(6.4, 6, 5.6, 11.5); ctx.lineTo(-5.6, 11.5); ctx.quadraticCurveTo(-6.4, 6, -7.6, -3); ctx.closePath(); };
      hd(); FS(ctx, I9.cow, C.ink, o);
      if (k.lod < 2) { ctx.save(); hd(); ctx.clip(); ctx.fillStyle = I9.cowLt; ctx.fillRect(-9, -15, 6.5, 28); if (k.lod === 0) { hd(); hatchPath(ctx, 1, -14, 9, 12, 2 * k.u, 0.4, 0.5 * k.u); } ctx.restore(); }
      P(ctx, [-3, -12.4, 3, -12.4, 1.8, -4, 0.8, 4, -0.8, 4, -1.8, -4]); FS(ctx, C.paper, null, 0);
      E(ctx, 0, 11.5, 6.8, 4.4); FS(ctx, I9.muzzle, C.ink, o);
      ctx.fillStyle = C.ink; E(ctx, -2.6, 11.8, 1.2, 1.6); ctx.fill(); E(ctx, 2.6, 11.8, 1.2, 1.6); ctx.fill();
      ctx.fillStyle = k.lod === 2 ? C.paper : C.ink; E(ctx, -5.2, -3.4, 1.2, 1.4); ctx.fill(); E(ctx, 5.2, -3.4, 1.2, 1.4); ctx.fill();
      if (k.lod < 2) { ctx.fillStyle = C.paper; ctx.fillRect(-5.6, -4.2, 0.7, 0.7); ctx.fillRect(4.8, -4.2, 0.7, 0.7); }
      ctx.restore();
    },
    // YORKTOWN: a siege mortar cocked up on its timber bed, its shell arcing away on a dotted trail, an ochre flash
    // at the mouth. Charcoal on powder grey (dark on mid-light): the only bottom-heavy shape.
    yorktown: function (ctx, k) {
      var o = ol9(k);
      fill9(ctx, I9.powder); hl9(ctx, k, -26, -26, 26, 26, 3, 'rgba(60,50,40,0.13)');
      band9(ctx, '#B3A78F', 16, 26); L(ctx, -26, 16, 26, 16, C.ink, o);
      ctx.save(); ctx.setLineDash([2 * k.u, 1.8 * k.u]); ctx.beginPath(); ctx.moveTo(4, -6); ctx.quadraticCurveTo(8, -21, 13, -15); ctx.strokeStyle = C.ink; ctx.lineWidth = 1.0 * k.u; ctx.stroke(); ctx.restore();
      O(ctx, 13.4, -14, k.lod === 2 ? 2.8 : 2.3); FS(ctx, C.ink, null, 0);
      if (k.lod < 2) { L(ctx, 14.4, -15.8, 16, -18.4, C.ink, 0.8 * k.u); O(ctx, 16.4, -19, 1); ctx.fillStyle = I9.flash; ctx.fill(); }
      P(ctx, [-15, 8, 13, 8, 14, 17, -16, 17]); FS(ctx, I9.bed, C.ink, o);
      if (k.lod < 2) { L(ctx, -15.5, 12.5, 13.5, 12.5, 'rgba(43,33,24,0.6)', 0.7 * k.u); ctx.fillStyle = C.ink; O(ctx, -11, 14.8, 0.9); ctx.fill(); O(ctx, 9, 14.8, 0.9); ctx.fill(); }
      ctx.save(); ctx.translate(-1, 5); ctx.rotate(-Math.PI / 4);
      ctx.beginPath(); ctx.arc(-4, 0, 8, Math.PI / 2, Math.PI * 1.5); ctx.lineTo(4, -7); ctx.lineTo(7.4, -9.4); ctx.lineTo(9, -9.4); ctx.lineTo(9, 9.4); ctx.lineTo(7.4, 9.4); ctx.lineTo(4, 7); ctx.closePath();
      FS(ctx, I9.iron, C.ink, o);
      if (k.lod < 2) { L(ctx, -3, -7.8, -3, 7.8, 'rgba(241,230,207,0.4)', 0.9 * k.u); L(ctx, 3, -7, 3, 7, 'rgba(241,230,207,0.4)', 0.9 * k.u); ctx.beginPath(); ctx.arc(-4, 0, 6, Math.PI * 1.1, Math.PI * 1.45); ctx.strokeStyle = 'rgba(241,230,207,0.45)'; ctx.lineWidth = 1.0 * k.u; ctx.stroke(); }
      ctx.beginPath(); ctx.moveTo(9, -6); ctx.lineTo(12.6, -4.6); ctx.lineTo(11.6, -1.6); ctx.lineTo(14.6, 0); ctx.lineTo(11.6, 1.6); ctx.lineTo(12.6, 4.6); ctx.lineTo(9, 6); ctx.closePath(); FS(ctx, I9.flash, C.ink, o * 0.8);
      E(ctx, 9, 0, 1.8, 9); FS(ctx, '#0A0908', C.ink, o * 0.7);
      ctx.restore();
      O(ctx, -1, 5, k.lod === 2 ? 2 : 1.6); FS(ctx, C.charcoal, C.ink, o * 0.7);
    }
  };

  // ---------- state badges: round marks that sit ON the ring line, outside the safe circle ----------
  // badgeSize9(d): the badge diameter for an icon of diameter d (0.36 d, at least 11 px, at most 22 px; under 0.5 d)
  function badgeSize9(d) { return Math.min(22, Math.max(11, d * 0.36)); }
  // stateMarkAt(x, y, w, h, 'won' | 'lock') -> { x, y, size }: the badge centre for an icon in the box: 'won' at 1:30,
  // 'lock' at 4:30, b/6 outside the icon's edge, so it covers the ring by about a third of its width and the picture not at all.
  function stateMarkAt(x, y, w, h, which) {
    var d = Math.min(w, h), b = badgeSize9(d), r = d / 2 + b / 6, a = which === 'lock' ? Math.PI / 4 : -Math.PI / 4;
    return { x: x + w / 2 + Math.cos(a) * r, y: y + h / 2 + Math.sin(a) * r, size: b };
  }
  // wonSeal(ctx, cx, cy, size): a green seal with a paper tick and a paper rim, centred on cx, cy
  function wonSeal(ctx, cx, cy, size) {
    var r = size / 2;
    ctx.save(); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    O(ctx, cx, cy, r); ctx.fillStyle = C.paper; ctx.fill();
    O(ctx, cx, cy, r - Math.max(0.75, size * 0.06)); FS(ctx, C.green, C.ink, Math.max(0.8, size * 0.05));
    ctx.beginPath(); ctx.moveTo(cx - r * 0.42, cy + r * 0.02); ctx.lineTo(cx - r * 0.1, cy + r * 0.34); ctx.lineTo(cx + r * 0.46, cy - r * 0.32);
    ctx.strokeStyle = C.paper; ctx.lineWidth = Math.max(1.6, size * 0.15); ctx.stroke();
    ctx.restore();
  }
  // lockMark(ctx, cx, cy, size): a paper disc with an ink padlock, centred on cx, cy
  function lockMark(ctx, cx, cy, size) {
    var r = size / 2;
    ctx.save(); ctx.lineJoin = 'round';
    O(ctx, cx, cy, r - 0.5); FS(ctx, C.paper, C.ink, Math.max(1, size * 0.07));
    ctx.beginPath(); ctx.arc(cx, cy - r * 0.1, r * 0.27, Math.PI, 0); ctx.strokeStyle = C.ink; ctx.lineWidth = Math.max(1.2, size * 0.1); ctx.stroke();
    ctx.fillStyle = C.ink; ctx.fillRect(cx - r * 0.44, cy - r * 0.12, r * 0.88, r * 0.62);
    if (size >= 14) { ctx.fillStyle = C.paper; O(ctx, cx, cy + r * 0.12, r * 0.1); ctx.fill(); ctx.fillRect(cx - r * 0.04, cy + r * 0.12, r * 0.08, r * 0.22); }
    ctx.restore();
  }
  // the locked state: drain the colour but keep every value (never an alpha dim)
  function desaturate9(ctx, path) {
    ctx.save(); path(); ctx.clip(); ctx.globalCompositeOperation = 'saturation'; ctx.fillStyle = '#808080'; ctx.fillRect(-1e4, -1e4, 2e4, 2e4); ctx.restore();
  }

  // vignette(ctx, placeId, x, y, w, h, opts): the campaign roundel in the box (top-left x, y).
  //   opts.ring: true (default) | 'single' | false. v9 has one ink ring only, so true and 'single' draw the same.
  //   opts.lod: force 0 | 1 | 2.   opts.locked: grey field (values kept), the lock badge at 4:30.
  //   opts.won: the green seal at 1:30.   Badges sit on the ring line and reach past the box by up to about 0.2 d.
  function vignette(ctx, id, x, y, w, h, opts) {
    opts = opts || {};
    var fn = PLACE9[id]; if (!fn) return;
    var d = Math.min(w, h), cx = x + w / 2, cy = y + h / 2;
    if (!(d >= 8)) return;
    var k = k9(d); if (opts.lod === 0 || opts.lod === 1 || opts.lod === 2) k.lod = opts.lod;
    var ring = opts.ring !== false, rw = Math.max(1.5, d * 0.06), rim = d >= 30 ? 1 : 0.75, R = d / 2;
    ctx.save(); ctx.translate(cx, cy); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    O(ctx, 0, 0, R); ctx.fillStyle = C.paper; ctx.fill();
    var rIn = ring ? R - rim - rw * 0.5 : R - 0.5;
    ctx.save(); O(ctx, 0, 0, rIn); ctx.clip(); ctx.scale(k.s, k.s); fn(ctx, k); ctx.restore();
    if (opts.locked) desaturate9(ctx, function () { O(ctx, 0, 0, rIn); });
    if (ring) { O(ctx, 0, 0, R - rim - rw / 2); ctx.strokeStyle = C.ink; ctx.lineWidth = rw; ctx.stroke(); }
    ctx.restore();
    var m;
    if (opts.won) { m = stateMarkAt(x, y, w, h, 'won'); wonSeal(ctx, m.x, m.y, m.size); }
    if (opts.locked) { m = stateMarkAt(x, y, w, h, 'lock'); lockMark(ctx, m.x, m.y, m.size); }
  }

  // ---------- the six historic battle plates ----------
  // A square engraved plate with chamfered corners: a 2 px ink edge, a bevel band (0.08 d: paper, or the medal's
  // tint), an inner ink rule, the picture inside. Each battle is { g: ground, s: subject }; the subject is clipped
  // a little outside the inner rule, so it may run through it onto the bevel.
  function chamfer9(ctx, h, c) { P(ctx, [-h + c, -h, h - c, -h, h, -h + c, h, h - c, h - c, h, -h + c, h, -h, h - c, -h, -h + c]); }
  var BATTLE9 = {
    // BREED'S HILL: the earthen redoubt on the hill's crown, a rail fence at its foot, red coats climbing
    'breeds-hill': {
      g: function (ctx, k) { fill9(ctx, '#EDE3CB'); hl9(ctx, k, -26, -26, 26, 0, 3, 'rgba(43,33,24,0.10)'); },
      s: function (ctx, k) {
        var o = ol9(k), i;
        P(ctx, [-26, 26, -26, 8, -14, 0, -6, -3, 6, -3, 16, 2, 26, 9, 26, 26]); FS(ctx, '#7F8C55', C.ink, o);
        ctx.save(); P(ctx, [6, -3, 16, 2, 26, 9, 26, 26, 4, 26]); hatch9(ctx, k, 0, -4, 26, 26, 2.2, 0.35); ctx.restore();
        P(ctx, [-11, -2, -8, -11, 8, -11, 11, -2]); FS(ctx, '#C8AE7C', C.ink, o);
        P(ctx, [4, -11, 8, -11, 11, -2, 6, -2]); ctx.fillStyle = '#A88F60'; ctx.fill();
        L(ctx, -8, -11, 8, -11, C.ink, o * 1.3);
        if (k.lod < 2) { ctx.fillStyle = C.ink; ctx.fillRect(-3, -9.5, 2.2, 2); ctx.fillRect(2.6, -9.5, 2.2, 2); }
        ctx.beginPath(); ctx.moveTo(-26, 7); ctx.lineTo(-6, 1); ctx.moveTo(-26, 10.5); ctx.lineTo(-6, 4.5); for (i = 0; i < 4; i++) { var fx = -23 + i * 5.6, fy = 6.2 - i * 1.7; ctx.moveTo(fx, fy - 2); ctx.lineTo(fx, fy + 5); }
        ctx.strokeStyle = C.ink; ctx.lineWidth = 1.1 * k.u; ctx.stroke();
        var rc = [[8, 8], [13, 12], [18, 15.5]];
        for (i = 0; i < rc.length; i++) { var x = rc[i][0], y = rc[i][1];
          P(ctx, [x - 1.6, y + 4, x + 1.6, y + 4, x + 1.2, y - 2, x - 1.2, y - 2]); FS(ctx, C.red, C.ink, o * 0.7);
          P(ctx, [x - 2.2, y - 2.2, x + 2.2, y - 2.2, x, y - 4.2]); FS(ctx, C.ink, null, 0);
          L(ctx, x - 1, y - 1, x - 4.5, y - 6, C.ink, 0.9 * k.u);
        }
      }
    },
    // TRENTON: a gun aimed at the viewer down a snowy street between two snow-roofed gables
    trenton: {
      g: function (ctx, k) { fill9(ctx, '#DDE2E4'); band9(ctx, '#F7F5EE', -2, 26); hl9(ctx, k, -26, -26, 26, -2, 2.6, 'rgba(60,80,100,0.16)'); },
      s: function (ctx, k) {
        var o = ol9(k);
        P(ctx, [-26, 14, -26, -6, -9, -2, -9, 4]); FS(ctx, C.stone, C.ink, o);
        P(ctx, [-26, -6, -18, -17, -9, -2]); FS(ctx, C.snow, C.ink, o);
        P(ctx, [26, 14, 26, -6, 9, -2, 9, 4]); FS(ctx, C.stoneDk, C.ink, o);
        P(ctx, [26, -6, 18, -17, 9, -2]); FS(ctx, C.snow, C.ink, o);
        if (k.lod < 2) { ctx.fillStyle = C.ink; ctx.fillRect(-21, 0, 3, 4); ctx.fillRect(18, 0, 3, 4); ctx.fillStyle = I9.lamp; ctx.fillRect(-20.4, 0.6, 1.8, 2.8); }
        var wr = 6.4;
        for (var s = -1; s <= 1; s += 2) {
          O(ctx, s * 8.5, 10, wr); FS(ctx, C.paper, C.ink, o * 1.6);
          ctx.beginPath(); for (var a = 0; a < 3; a++) { var an = a / 3 * Math.PI + 0.3; ctx.moveTo(s * 8.5 + Math.cos(an) * wr, 10 + Math.sin(an) * wr); ctx.lineTo(s * 8.5 - Math.cos(an) * wr, 10 - Math.sin(an) * wr); }
          ctx.strokeStyle = C.ink; ctx.lineWidth = 1 * k.u; ctx.stroke();
          O(ctx, s * 8.5, 10, 1.6); FS(ctx, C.ink, null, 0);
        }
        P(ctx, [-4.6, 3, 4.6, 3, 4, 14, -4, 14]); FS(ctx, C.charcoal, C.ink, o);
        O(ctx, 0, 4, 5.4); FS(ctx, C.charcoal, C.ink, o); O(ctx, 0, 4, 3.6); FS(ctx, '#55504A', C.ink, o * 0.6); O(ctx, 0, 4, 2.2); FS(ctx, '#0A0908', null, 0);
        if (k.lod < 2) { ctx.beginPath(); ctx.arc(0, 4, 4.6, Math.PI * 1.05, Math.PI * 1.45); ctx.strokeStyle = 'rgba(241,230,207,0.6)'; ctx.lineWidth = 0.8 * k.u; ctx.stroke(); }
        P(ctx, [14, 20, 18, 20, 17.4, 11, 14.6, 11]); FS(ctx, C.blue, C.ink, o * 0.7); O(ctx, 16, 9.4, 1.8); FS(ctx, '#D8C4A4', C.ink, o * 0.6);
        P(ctx, [12.6, 8.4, 19.4, 8.4, 16, 6.6]); FS(ctx, C.ink, null, 0);
      }
    },
    // BEMIS HEIGHTS: Arnold's boot (the Boot Monument): a riding boot with its spur, autumn leaves, a log wall behind
    'bemis-heights': {
      g: function (ctx, k) { fill9(ctx, '#F0E3C2'); hl9(ctx, k, -26, -26, 26, -8, 3, 'rgba(122,85,18,0.12)'); },
      s: function (ctx, k) {
        var o = ol9(k), i;
        // a low log breastwork behind (Breymann's redoubt), pale enough that the boot stands clear of it
        for (i = 0; i < 2; i++) { var ly = -8 + i * 5.4; P(ctx, [-26, ly, 26, ly, 26, ly + 5, -26, ly + 5]); FS(ctx, i ? '#B39470' : '#C7AA85', C.ink, o * 0.8); if (k.lod < 2) { O(ctx, -22 + i * 3, ly + 2.5, 1.5); ctx.strokeStyle = 'rgba(43,33,24,0.55)'; ctx.lineWidth = 0.6 * k.u; ctx.stroke(); } }
        band9(ctx, '#D8B97A', 2.8, 26); L(ctx, -26, 2.8, 26, 2.8, C.ink, o);
        var lv = [[-19, 8, C.rust], [-14, 19, I9.crown], [16, 7, C.rust], [19, 18, I9.crown], [-21, 14, C.rustDk], [11, 21, C.rust]];
        if (k.lod === 2) lv = lv.slice(0, 4);
        for (i = 0; i < lv.length; i++) { var p = lv[i]; ctx.save(); ctx.translate(p[0], p[1]); ctx.rotate(i * 1.3); P(ctx, [-3.4, 0, 0, -2, 3.4, 0, 0, 2]); FS(ctx, p[2], C.ink, o * 0.7); ctx.restore(); }
        // the riding boot in profile, toe to the left: a tall shaft, the ankle, the foot, a stacked heel
        var bt = function () { ctx.beginPath(); ctx.moveTo(-3.6, -15); ctx.lineTo(6.4, -15); ctx.lineTo(6, 4); ctx.quadraticCurveTo(6.4, 9, 7, 11); ctx.lineTo(7, 15); ctx.lineTo(2, 15); ctx.lineTo(1.6, 14); ctx.lineTo(-11, 14.6); ctx.quadraticCurveTo(-15, 14.6, -14.6, 11.8); ctx.quadraticCurveTo(-13.6, 9, -6, 7.6); ctx.quadraticCurveTo(-3, 6, -3, 2); ctx.closePath(); };
        bt(); FS(ctx, '#2E241C', C.ink, o);
        ctx.save(); bt(); ctx.clip(); ctx.fillStyle = '#54453A'; ctx.fillRect(-16, -16, 4.6 + 11, 2); ctx.fillRect(-4, -16, 2.6, 32);
        ctx.beginPath(); ctx.moveTo(-14, 11.4); ctx.quadraticCurveTo(-11, 8.8, -5, 8.4); ctx.strokeStyle = 'rgba(241,230,207,0.5)'; ctx.lineWidth = 0.8 * k.u; ctx.stroke(); ctx.restore();
        // the turned-down cuff, tan
        P(ctx, [-4.6, -20, 7.4, -20, 7, -13.6, -4.2, -13.6]); FS(ctx, '#A57C52', C.ink, o);
        if (k.lod < 2) L(ctx, -4.2, -16.8, 7.2, -16.8, 'rgba(43,33,24,0.5)', 0.7 * k.u);
        // the spur at the heel: strap, neck and an ochre rowel
        L(ctx, 6.6, 11, 11.2, 10.4, C.ink, 1.6 * k.u); L(ctx, 6.6, 11, 11.2, 10.4, I9.gold, 0.8 * k.u);
        O(ctx, 12.4, 10.2, 2.4); FS(ctx, I9.gold, C.ink, o * 0.8);
        if (k.lod < 2) { O(ctx, 12.4, 10.2, 0.7); ctx.fillStyle = C.ink; ctx.fill(); }
      }
    },
    // STONY POINT: a socket bayonet point up, large, before the rock and its bare flagstaff, a crescent moon
    'stony-point': {
      g: function (ctx, k) { fill9(ctx, I9.night); hl9(ctx, k, -26, -26, 26, 26, 2.6, 'rgba(210,216,230,0.09)'); },
      s: function (ctx, k) {
        var o = ol9(k);
        O(ctx, 12, -13, 5.4); ctx.fillStyle = I9.moon; ctx.fill(); O(ctx, 14.6, -14.8, 4.8); ctx.fillStyle = I9.night; ctx.fill();
        P(ctx, [-26, 12, -20, 6, -15, 2, -10, 1, -5, 4, 26, 13, 26, 26, -26, 26]); FS(ctx, I9.rock, C.ink, o);
        L(ctx, -26, 12, -15, 2, 'rgba(238,236,222,0.8)', 0.9 * k.u);
        L(ctx, -12, 1.4, -12, -12, I9.moon, 1 * k.u);
        P(ctx, [0.4, -22, 3, -4, 3.4, 3, -0.6, 3, -1.8, -4]); FS(ctx, I9.steel, C.ink, o);
        P(ctx, [0.4, -22, 3, -4, 3.4, 3, 1.4, 3]); ctx.fillStyle = I9.steelDk; ctx.fill();
        L(ctx, 0.4, -22, 1.4, 3, C.ink, 0.6 * k.u);
        P(ctx, [-0.6, 3, 3.4, 3, 3.2, 6, 5.6, 6, 5.6, 7.6, 3.2, 7.6, 3.2, 10, -0.4, 10]); FS(ctx, I9.steelDk, C.ink, o);
        P(ctx, [-0.6, 10, 4.2, 10, 5.8, 26, -1.6, 26]); FS(ctx, '#2A2520', C.ink, o);
        P(ctx, [0.6, 10, 2.2, 10, 2.6, 26, 0.2, 26]); ctx.fillStyle = '#7A5E40'; ctx.fill();
        if (k.lod < 2) { ctx.beginPath(); ctx.moveTo(-0.6, -2); ctx.lineTo(0.4, -20); ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = 0.7 * k.u; ctx.stroke(); }
      }
    },
    // COWPENS: a curved cavalry sabre across the rails of a cattle pen
    cowpens: {
      g: function (ctx, k) { fill9(ctx, I9.clay); hl9(ctx, k, -26, -26, 26, 26, 3.2, 'rgba(122,60,30,0.12)'); },
      s: function (ctx, k) {
        var o = ol9(k), i;
        for (i = 0; i < 3; i++) { var ry = -6 + i * 8; P(ctx, [-26, ry, 26, ry - 2, 26, ry + 1, -26, ry + 3]); FS(ctx, C.ochreDk, C.ink, o * 0.8); }
        [-15, 14].forEach(function (px) { P(ctx, [px - 2, 26, px - 2, -12, px + 2, -12, px + 2, 26]); FS(ctx, C.ochreDk, C.ink, o * 0.8); });
        ctx.beginPath(); ctx.moveTo(-9, 11); ctx.quadraticCurveTo(4, 2, 20, -20); ctx.quadraticCurveTo(10, -3, -7, 14); ctx.closePath(); FS(ctx, I9.steel, C.ink, o);
        if (k.lod < 2) { ctx.beginPath(); ctx.moveTo(-8, 12.4); ctx.quadraticCurveTo(6, 1, 19, -18.6); ctx.strokeStyle = I9.steelDk; ctx.lineWidth = 0.9 * k.u; ctx.stroke(); }
        ctx.beginPath(); ctx.moveTo(-11, 9.5); ctx.lineTo(-4.6, 15.5); ctx.quadraticCurveTo(-8, 24, -17, 21); ctx.strokeStyle = C.ink; ctx.lineWidth = 2.6 * k.u; ctx.stroke(); ctx.strokeStyle = C.ochre; ctx.lineWidth = 1.2 * k.u; ctx.stroke();
        P(ctx, [-9.6, 13.4, -7, 15.8, -14.6, 22, -16.6, 19.6]); FS(ctx, C.ochre, C.ink, o);
        O(ctx, -16.4, 21.4, 1.6); FS(ctx, C.ochreDk, C.ink, o * 0.7);
      }
    },
    // REDOUBT No. 10: a felling axe biting into pointed palisade stakes, fascines at the foot, night only at the top
    'redoubt-10': {
      g: function (ctx) { fill9(ctx, '#CFC6B4'); band9(ctx, I9.night, -26, -15); },
      s: function (ctx, k) {
        var o = ol9(k), i;
        for (i = 0; i < 6; i++) { var sx = -20 + i * 8; P(ctx, [sx - 3.4, 14, sx - 3.4, -9, sx, -15 + (i % 2) * 2, sx + 3.4, -9, sx + 3.4, 14]); FS(ctx, i === 3 ? '#B38E5C' : I9.wood, C.ink, o);
          if (k.lod < 2) { P(ctx, [sx + 0.6, 14, sx + 0.6, -12, sx + 3.4, -9, sx + 3.4, 14]); ctx.fillStyle = 'rgba(43,33,24,0.3)'; ctx.fill(); } }
        for (i = 0; i < 2; i++) { var fy = 15 + i * 5; P(ctx, [-26, fy, 26, fy, 26, fy + 4.6, -26, fy + 4.6]); FS(ctx, '#A68C5E', C.ink, o * 0.8); if (k.lod < 2) { ctx.beginPath(); for (var b = -22; b < 26; b += 9) { ctx.moveTo(b, fy); ctx.lineTo(b, fy + 4.6); } ctx.strokeStyle = C.ink; ctx.lineWidth = 0.8 * k.u; ctx.stroke(); hl9(ctx, k, -26, fy, 26, fy + 4.6, 2, 'rgba(43,33,24,0.35)'); } }
        ctx.save(); ctx.translate(5, -4); ctx.rotate(-0.5);
        P(ctx, [-1.2, -1, 1.2, -1, 1.6, 26, -1.6, 26]); FS(ctx, '#C7A26E', C.ink, o);
        P(ctx, [-3, -4, 3, -4, 3, 4, -3, 4]); FS(ctx, '#55504A', C.ink, o);
        ctx.beginPath(); ctx.moveTo(-3, -4); ctx.lineTo(-11, -8); ctx.quadraticCurveTo(-13.4, 0, -11, 8); ctx.lineTo(-3, 4); ctx.closePath(); FS(ctx, I9.steel, C.ink, o);
        if (k.lod < 2) { P(ctx, [-3, 0, -11, 1, -11, 8, -3, 4]); ctx.fillStyle = 'rgba(80,88,92,0.35)'; ctx.fill(); ctx.beginPath(); ctx.moveTo(-10.4, -6.6); ctx.quadraticCurveTo(-12.4, 0, -10.4, 6.6); ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = 0.8 * k.u; ctx.stroke(); }
        ctx.restore();
        if (k.lod < 2) { ctx.beginPath(); ctx.moveTo(-1.6, -7); ctx.lineTo(-4.4, -10); ctx.moveTo(-1, -4); ctx.lineTo(-4.6, -3.4); ctx.strokeStyle = C.ink; ctx.lineWidth = 0.7 * k.u; ctx.stroke(); }
      }
    }
  };
  function medal9(m) { return m === 3 || m === 'gold' ? 3 : m === 2 || m === 'silver' ? 2 : m === 1 || m === 'bronze' ? 1 : 0; }
  var MEDAL9 = [null, ['B', I9.bronze], ['S', I9.silver], ['G', I9.gold]];
  // medalTab(ctx, cx, cy, size, medal): the round lettered tab (B / S / G) in the medal's tint, centred on cx, cy
  function medalTab(ctx, cx, cy, size, medal) {
    var m = medal9(medal); if (!m) return;
    var r = size / 2;
    ctx.save();
    O(ctx, cx, cy, r); FS(ctx, MEDAL9[m][1], C.ink, Math.max(1, size * 0.09));
    if (m === 3 && size >= 12) { ctx.beginPath(); ctx.arc(cx, cy, r * 0.74, Math.PI * 1.1, Math.PI * 1.6); ctx.strokeStyle = 'rgba(241,230,207,0.85)'; ctx.lineWidth = Math.max(0.8, size * 0.06); ctx.stroke(); }
    ctx.fillStyle = m === 2 ? C.ink : C.paper; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = 'bold ' + Math.max(7, Math.round(size * 0.62)) + 'px ' + NUM_FONT; ctx.fillText(MEDAL9[m][0], cx, cy + size * 0.05);
    ctx.restore();
  }
  // battleIcon(ctx, id, x, y, w, h, opts): the historic battle plate in the box (top-left x, y), square at
  //   d = min(w, h), centred. opts.medal: null | 'bronze' | 'silver' | 'gold' (or 0-3): the bevel band takes the tint
  //   and the lettered tab (0.26 d, at least 11 px) hangs centred on the bottom edge, half outside. opts.lod forces a level.
  function battleIcon(ctx, id, x, y, w, h, opts) {
    opts = opts || {};
    var B = BATTLE9[id]; if (!B) return;
    var d = Math.min(w, h), cx = x + w / 2, cy = y + h / 2; if (!(d >= 12)) return;
    var k = k9(d); if (opts.lod === 0 || opts.lod === 1 || opts.lod === 2) k.lod = opts.lod;
    var m = medal9(opts.medal), H = d / 2, ow = Math.max(1.5, Math.min(2.5, d * 0.035)), bev = d * 0.08, c = d * 0.15;
    var hi = H - ow / 2 - bev, ci = c * 0.7, sc = k.s * (hi / H) * 1.04;
    ctx.save(); ctx.translate(cx, cy); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    chamfer9(ctx, H - ow / 2, c); FS(ctx, m ? MEDAL9[m][1] : C.paper, null, 0);
    if (m === 3) { chamfer9(ctx, H - ow - bev * 0.35, c * 0.9); ctx.strokeStyle = 'rgba(241,230,207,0.85)'; ctx.lineWidth = Math.max(0.6, d * 0.012); ctx.stroke(); }
    ctx.save(); chamfer9(ctx, hi, ci); ctx.clip(); ctx.scale(sc, sc); B.g(ctx, k); ctx.restore();
    chamfer9(ctx, hi, ci); ctx.strokeStyle = C.ink; ctx.lineWidth = Math.max(1, d * 0.014); ctx.stroke();
    ctx.save(); chamfer9(ctx, hi + bev * 0.4, ci); ctx.clip(); chamfer9(ctx, hi, ci); ctx.clip(); ctx.scale(sc, sc); B.s(ctx, k); ctx.restore();
    chamfer9(ctx, H - ow / 2, c); ctx.strokeStyle = C.ink; ctx.lineWidth = ow; ctx.stroke();
    ctx.restore();
    if (m) medalTab(ctx, cx, cy + H, Math.max(11, d * 0.26), m);
  }

  // ---------- Quick Play mode marks: frameless emblems, ink and one accent ----------
  var MODE9 = {
    // QUICK BATTLE: a side drum with crossed sticks (the beat to arms): blue shell, red hoops, paper cord
    'quick-battle': function (ctx, k) {
      var o = ol9(k, 1.2), i;
      [[-17, -22, 7, -6], [17, -22, -7, -6]].forEach(function (s) { L(ctx, s[0], s[1], s[2], s[3], C.ink, 3.4); L(ctx, s[0], s[1], s[2], s[3], '#C7A26E', 1.6); O(ctx, s[0], s[1], 2.4); FS(ctx, '#C7A26E', C.ink, o * 0.8); });
      ctx.beginPath(); ctx.moveTo(-17, -6); ctx.lineTo(17, -6); ctx.lineTo(17, 14); ctx.ellipse(0, 14, 17, 5, 0, 0, Math.PI); ctx.closePath(); FS(ctx, C.blue, C.ink, o);
      ctx.beginPath(); for (i = 0; i <= 8; i++) { var x = -15 + i * 30 / 8, y = i % 2 ? 13 + Math.sin(i / 8 * Math.PI) * 3.5 : -1.5; if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y); }
      ctx.strokeStyle = C.paper; ctx.lineWidth = Math.max(1.4, 1.2 * k.u); ctx.stroke();
      ctx.save(); ctx.beginPath(); ctx.moveTo(5, -6); ctx.lineTo(17, -6); ctx.lineTo(17, 20); ctx.lineTo(5, 20); ctx.closePath(); hatch9(ctx, k, 4, -8, 18, 20, 2, 0.35); ctx.restore();
      ctx.beginPath(); ctx.ellipse(0, 14, 17, 5, 0, 0, Math.PI); ctx.strokeStyle = C.red; ctx.lineWidth = 3.2; ctx.stroke();
      ctx.beginPath(); ctx.ellipse(0, 14.2, 18.2, 6.4, 0, 0, Math.PI); ctx.strokeStyle = C.ink; ctx.lineWidth = o; ctx.stroke();
      ctx.beginPath(); ctx.ellipse(0, -6, 18, 6, 0, 0, TAU); FS(ctx, C.red, C.ink, o);
      ctx.beginPath(); ctx.ellipse(0, -6, 15.4, 4.4, 0, 0, TAU); FS(ctx, C.paper, C.ink, o * 0.8);
      if (k.lod < 2) { ctx.beginPath(); ctx.ellipse(-3, -6.6, 7, 1.8, 0, 0, TAU); ctx.strokeStyle = 'rgba(43,33,24,0.22)'; ctx.lineWidth = 0.6 * k.u; ctx.stroke(); }
    },
    // SKIRMISH: a fingerpost: one ink post, one ochre board pointing right, a tuft at the foot
    skirmish: function (ctx, k) {
      var o = ol9(k, 1.2);
      P(ctx, [-2.6, 22, -2.6, -20, 2.6, -21, 2.6, 22]); FS(ctx, C.charcoal, C.ink, o);
      P(ctx, [-2.6, -20, 0, -23.5, 2.6, -21]); FS(ctx, C.charcoal, C.ink, o);
      P(ctx, [-18, -14, 14, -14, 21, -7.5, 14, -1, -18, -1]); FS(ctx, C.ochre, C.ink, o);
      if (k.lod < 2) { ctx.save(); P(ctx, [-18, -5, 18, -5, 14, -1, -18, -1]); hatch9(ctx, k, -18, -6, 21, -1, 2, 0.35); ctx.restore(); L(ctx, -15, -9.5, 10, -9.5, C.ochreDk, 1.2 * k.u); }
      O(ctx, 0, -11.4, 0.9); ctx.fillStyle = C.ink; ctx.fill(); O(ctx, 0, -3.6, 0.9); ctx.fill();
      P(ctx, [-14, 22, 14, 22, 11, 19, -11, 19]); FS(ctx, '#B9A777', C.ink, o * 0.8);
      ctx.beginPath(); for (var g = -10; g <= 10; g += 4) { ctx.moveTo(g, 20); ctx.lineTo(g + 1.2, 15.5); } ctx.strokeStyle = C.ink; ctx.lineWidth = 0.9 * k.u; ctx.stroke();
    },
    // HISTORIC BATTLES: a laurel wreath round a small blank chamfered plate (the battle frame), red ribbon at the foot;
    // the plate takes the best medal's tint when opts.medal is given (ochre otherwise)
    historic: function (ctx, k, opts) {
      var o = ol9(k, 1.1), m = medal9(opts.medal), i, s;
      for (s = -1; s <= 1; s += 2) {
        ctx.beginPath(); ctx.arc(0, 1, 18, Math.PI / 2 + s * 0.3, Math.PI / 2 + s * 2.75, s < 0); ctx.strokeStyle = C.ink; ctx.lineWidth = Math.max(1.4, 1.2 * k.u); ctx.stroke();
        for (i = 0; i < 7; i++) {
          var a = Math.PI / 2 + s * (0.5 + i * 0.33), px = Math.cos(a) * 18, py = 1 + Math.sin(a) * 18;
          for (var j = -1; j <= 1; j += 2) { ctx.save(); ctx.translate(px, py); ctx.rotate(a + (s > 0 ? Math.PI : 0) + j * 0.62); E(ctx, 0, -3.8, 1.9, 4); FS(ctx, i % 2 ? C.green : '#4A6E46', C.ink, o * 0.7); ctx.restore(); }
        }
      }
      P(ctx, [-2, 18, -7, 24, -4, 24.5, 0, 20]); FS(ctx, C.red, C.ink, o * 0.7); P(ctx, [2, 18, 7, 24, 4, 24.5, 0, 20]); FS(ctx, C.red, C.ink, o * 0.7);
      O(ctx, 0, 19, 2); FS(ctx, C.red, C.ink, o * 0.7);
      var ph = 9, pc = 3;
      chamfer9(ctx, ph, pc); FS(ctx, m ? MEDAL9[m][1] : I9.gold, C.ink, o * 1.2);
      chamfer9(ctx, ph - 2.4, pc * 0.7); ctx.strokeStyle = C.ink; ctx.lineWidth = Math.max(0.8, 0.7 * k.u); ctx.stroke();
      if (m !== 1 && m !== 2) { ctx.beginPath(); ctx.moveTo(-ph + 1.4, -ph + pc + 0.6); ctx.lineTo(-ph + pc + 0.6, -ph + 1.4); ctx.strokeStyle = 'rgba(241,230,207,0.85)'; ctx.lineWidth = 0.8 * k.u; ctx.stroke(); }
    }
  };
  // modeIcon(ctx, id, x, y, size, opts): a Quick Play mode mark centred on x, y, size px across (no frame).
  //   ids: 'quick-battle' | 'skirmish' | 'historic'. opts.medal (historic only): the plate takes that medal's tint.
  function modeIcon(ctx, id, x, y, size, opts) {
    opts = opts || {};
    var fn = MODE9[id]; if (!fn || !(size >= 8)) return;
    var k = k9(size); if (opts.lod === 0 || opts.lod === 1 || opts.lod === 2) k.lod = opts.lod;
    ctx.save(); ctx.translate(x, y); ctx.scale(k.s, k.s); ctx.lineJoin = 'round'; ctx.lineCap = 'round'; fn(ctx, k, opts); ctx.restore();
  }
  //ICONS9-END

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
    THEMES: THEMES, town: town, lantern: lanternPost,
    gateTypeIcon: gateTypeIcon, upgradeIcon: upgradeIcon, militiaMark: militiaMark, GATE_TYPES: ['trade', 'risk', 'multiplier', 'rally', 'muster', 'militia', 'french'], UPGRADES: ['powder', 'cartridges', 'bayonet', 'grapeshot', 'sabres', 'surgeon', 'scouts', 'sergeant'],
    mapBase: mapBase, MAP_PLACES: MAP_PLACES, MAP_GEO: MAP_GEO, mapUV: mapUV, vignette: vignette, battleIcon: battleIcon, modeIcon: modeIcon, wonSeal: wonSeal, lockMark: lockMark, medalTab: medalTab, stateMarkAt: stateMarkAt,
    BATTLES: ['breeds-hill', 'trenton', 'bemis-heights', 'stony-point', 'cowpens', 'redoubt-10'], MODES: ['quick-battle', 'skirmish', 'historic'], PLACES: ['williamsburg', 'boston', 'trenton', 'saratoga', 'stonypoint', 'marion', 'cowpens', 'yorktown'],
    smoke: smoke, smokeBank: smokeBank, ball: ball, tracer: tracer, strike: strike, cannonBlast: cannonBlast, ballShadow: ballShadow, blast: blast, hit: hit, dust: dust
  };
  root.FP_ART = FP_ART;
})(typeof window !== 'undefined' ? window : this);
