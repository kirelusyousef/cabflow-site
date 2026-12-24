/* ==========================================================================
   CABFLOW — محرّك الحساب (بدون أي علاقة بالشاشة)
   ==========================================================================
   بياخد مقاسات الوحدة + الإعدادات، ويرجّع:
     1) قايمة القص (كل قطعة: الاسم، العرض × الارتفاع بالمم، الكمية، الخامة، الحواف)
     2) عدد الألواح لكل خامة (توزيع القطع على اللوح القياسي)
     3) تكلفة الوحدة بند بند

   كل المقاسات جوه الملف ده بالمليمتر. الإدخال بالسنتيمتر.
   ========================================================================== */
(function (root) {
  'use strict';

  var CM = 10;

  function num(v, d) {
    var n = Number(v);
    return isFinite(n) ? n : d;
  }
  function cmToMm(v) { return Math.round(num(v, 0) * CM); }
  function round1(v) { return Math.round(v * 10) / 10; }

  /* ------------------------------ قطعة قص ------------------------------ */
  function part(name, w, h, qty, material, bandMm, bandLabel, note) {
    return {
      name: name,
      w: Math.max(0, Math.round(w)),
      h: Math.max(0, Math.round(h)),
      qty: Math.max(0, Math.round(qty)),
      material: material,
      bandMm: Math.max(0, Math.round(bandMm || 0)),   // طول الشريط للقطعة الواحدة
      bandLabel: bandLabel || 'بدون',
      note: note || ''
    };
  }

  /* --------------------------- توزيع الألواح ---------------------------
     بنجرّب أكتر من طريقة ترتيب وأكتر من قاعدة اختيار، وناخد أفضل نتيجة
     (أقل عدد ألواح). MaxRects مع السماح بتدوير القطعة 90°.
     ده تقدير مهني — مش بديل عن ترتيب الورشة، ومكتوب كده في الواجهة.
     ------------------------------------------------------------------- */

  function fitsIn(f, w, h) { return f.w >= w - 1e-9 && f.h >= h - 1e-9; }

  function overlap(a, b) {
    return a.x < b.x + b.w - 1e-9 && a.x + a.w > b.x + 1e-9 &&
           a.y < b.y + b.h - 1e-9 && a.y + a.h > b.y + 1e-9;
  }

  function splitFree(free, used) {
    var out = [];
    for (var i = 0; i < free.length; i++) {
      var f = free[i];
      if (!overlap(f, used)) { out.push(f); continue; }
      if (used.x > f.x + 1e-9) out.push({ x: f.x, y: f.y, w: used.x - f.x, h: f.h });
      if (used.x + used.w < f.x + f.w - 1e-9) out.push({ x: used.x + used.w, y: f.y, w: f.x + f.w - (used.x + used.w), h: f.h });
      if (used.y > f.y + 1e-9) out.push({ x: f.x, y: f.y, w: f.w, h: used.y - f.y });
      if (used.y + used.h < f.y + f.h - 1e-9) out.push({ x: f.x, y: used.y + used.h, w: f.w, h: f.y + f.h - (used.y + used.h) });
    }
    /* شيل أي مستطيل جوه مستطيل تاني */
    var pruned = [];
    for (var a = 0; a < out.length; a++) {
      var contained = false;
      for (var b = 0; b < out.length; b++) {
        if (a === b) continue;
        var A = out[a], B = out[b];
        if (A.x >= B.x - 1e-9 && A.y >= B.y - 1e-9 &&
            A.x + A.w <= B.x + B.w + 1e-9 && A.y + A.h <= B.y + B.h + 1e-9 &&
            A.w * A.h <= B.w * B.h && a > b) { contained = true; break; }
      }
      if (!contained) pruned.push(out[a]);
    }
    return pruned;
  }

  /* كل قاعدة بترتب الفراغات بشكل مختلف، والقطع بترص بشكل مختلف */
  function score(heur, f, w, h) {
    var lw = f.w - w, lh = f.h - h;
    switch (heur) {
      case 'bssf': return [Math.min(lw, lh), Math.max(lw, lh)];
      case 'blsf': return [Math.max(lw, lh), Math.min(lw, lh)];
      case 'baf':  return [f.w * f.h - w * h, Math.min(lw, lh)];
      case 'bl':   return [f.y + h, f.x];
      default:     return [-(f.w - w), -(f.h - h)];
    }
  }

  function runStrategy(list, heur, SW, SH) {
    var sheets = [];
    for (var i = 0; i < list.length; i++) {
      var rc = list[i];
      var best = null, bestSheet = null;
      for (var s = 0; s < sheets.length; s++) {
        var cand = findSpot(sheets[s], rc, heur, SW, SH);
        if (cand && (!best || cand.s0 < best.s0 - 1e-9 ||
            (Math.abs(cand.s0 - best.s0) < 1e-9 && cand.s1 < best.s1 - 1e-9))) {
          best = cand; bestSheet = sheets[s];
        }
      }
      if (!best) {
        var sh = { free: [{ x: 0, y: 0, w: SW, h: SH }], placed: [] };
        var spot = findSpot(sh, rc, heur, SW, SH);
        if (!spot) return { sheets: sheets, unplaced: rc };
        sheets.push(sh);
        best = spot; bestSheet = sh;
      }
      var used = { x: best.x, y: best.y, w: best.w, h: best.h };
      bestSheet.free = splitFree(bestSheet.free, used);
      bestSheet.placed.push({ x: used.x, y: used.y, w: used.w, h: used.h, name: rc.name });
    }
    return { sheets: sheets, unplaced: null };
  }

  function findSpot(sheet, rc, heur, SW, SH) {
    var best = null;
    for (var i = 0; i < sheet.free.length; i++) {
      var f = sheet.free[i];
      var opts = [{ w: rc.w, h: rc.h }];
      if (rc.w !== rc.h) opts.push({ w: rc.h, h: rc.w });
      for (var k = 0; k < opts.length; k++) {
        var t = opts[k];
        if (!fitsIn(f, t.w, t.h)) continue;
        var sc = score(heur, f, t.w, t.h);
        if (!best || sc[0] < best.s0 - 1e-9 ||
            (Math.abs(sc[0] - best.s0) < 1e-9 && sc[1] < best.s1 - 1e-9)) {
          best = { x: f.x, y: f.y, w: t.w, h: t.h, s0: sc[0], s1: sc[1] };
        }
      }
    }
    return best;
  }

  var ORDERS = [
    function (a, b) { return Math.max(b.w, b.h) - Math.max(a.w, a.h) || b.w * b.h - a.w * a.h; },
    function (a, b) { return b.w * b.h - a.w * a.h || Math.max(b.w, b.h) - Math.max(a.w, a.h); },
    function (a, b) { return b.h - a.h || b.w - a.w; },
    function (a, b) { return b.w - a.w || b.h - a.h; },
    function (a, b) { return (b.w + b.h) - (a.w + a.h); }
  ];
  var HEURS = ['bssf', 'blsf', 'baf', 'bl', 'cp'];

  function packSheets(rects, SW, SH) {
    var list = [], area = 0, oversized = null;
    for (var i = 0; i < rects.length; i++) {
      var rc = rects[i];
      area += rc.w * rc.h;
      var canFit = (rc.w <= SW && rc.h <= SH) || (rc.w !== rc.h && rc.h <= SW && rc.w <= SH);
      if (!canFit) { oversized = rc; continue; }
      list.push(rc);
    }
    if (!list.length) {
      return { count: 0, waste: 0, area: area, lowerBound: 0, oversized: oversized, sheets: [], strategies: 0 };
    }

    var lowerBound = Math.max(1, Math.ceil(area / (SW * SH) - 1e-9));
    var best = null, tried = 0;

    /* لو القطع كتير بنقلل عدد المحاولات عشان السرعة تفضل زي ما هي */
    var heurs = list.length > 45 ? ['bssf', 'blsf', 'baf'] : HEURS;
    var orders = list.length > 45 ? ORDERS.slice(0, 2) : ORDERS;

    for (var o = 0; o < orders.length; o++) {
      var sorted = list.slice().sort(orders[o]);
      for (var h = 0; h < heurs.length; h++) {
        tried++;
        var res = runStrategy(sorted, heurs[h], SW, SH);
        if (res.unplaced) continue;
        if (!best || res.sheets.length < best.sheets.length) best = res;
        if (best && best.sheets.length <= lowerBound) break;
      }
      if (best && best.sheets.length <= lowerBound) break;
    }

    if (!best) {
      /* مفيش ترتيب نجح (نادر جدًا) — نرجع لواحد لكل قطعة */
      best = runStrategy(list.slice().sort(ORDERS[0]), 'bssf', SW, SH);
    }

    var count = best.sheets.length;
    var sheetArea = count * SW * SH;
    return {
      count: count,
      waste: sheetArea > 0 ? 1 - (area / sheetArea) : 0,
      area: area,
      lowerBound: lowerBound,
      oversized: oversized,
      sheets: best.sheets,
      strategies: tried
    };
  }

  /* ------------------------------ بناء الوحدة ------------------------------ */
  function typeOf(cfg, id) {
    for (var i = 0; i < cfg.types.length; i++) if (cfg.types[i].id === id) return cfg.types[i];
    return cfg.types[0];
  }

  function materialOf(cfg, id) {
    for (var i = 0; i < cfg.materials.length; i++) if (cfg.materials[i].id === id) return cfg.materials[i];
    return cfg.materials[0];
  }

  function buildUnit(u, cfg) {
    var t = Math.max(6, Math.round(num(u.thickness, cfg.rates.boardThickness)));
    var W = cmToMm(u.w), H = cmToMm(u.h), D = cmToMm(u.d);
    var P = Math.min(H - 10, cmToMm(u.plinth || 0));
    var Hc = H - P;                       // ارتفاع الجسم بدون القاعدة
    var inner = W - 2 * t;                // العرض الصافي بين الجانبين
    var gap = num(cfg.defaults.doorGap, 3);
    var mat = u.material;
    var parts = [];
    var warn = [];

    if (inner < 100) warn.push('العرض أقل من سمك اللوحين — زوّد العرض.');
    if (Hc < 100) warn.push('الارتفاع أقل من القاعدة — قلّل ارتفاع القاعدة.');

    /* --- الجسم --- */
    parts.push(part('الجوانب', D, Hc, 2, mat, Hc, 'الحافة الأمامية'));
    parts.push(part('القمة', inner, D, 1, mat, inner, 'الحافة الأمامية'));
    parts.push(part('القاع', inner, D, 1, mat, inner, 'الحافة الأمامية'));

    var shelves = Math.round(num(u.shelves, 0));
    if (shelves > 0 && inner > 120) {
      parts.push(part('الرفوف', inner - 2, Math.max(50, D - num(cfg.defaults.shelfSetback, 20)),
        shelves, mat, inner - 2, 'الحافة الأمامية'));
    }

    if (P > 0) parts.push(part('القاعدة', inner, P, 1, mat, inner, 'الحافة العلوية'));

    if (u.back) parts.push(part('الظهر', W, Hc, 1, 'back', 0, 'بدون'));

    /* --- الأبواب --- */
    var doorCount = 0, drawerCount = 0, doorH = 0, doorW = 0, drawerFrontH = 0;
    if (u.doors === 'single' || u.doors === 'double' || u.doors === 'glass') {
      doorCount = (u.doors === 'single') ? 1 : 2;
      doorW = Math.floor((W - (doorCount + 1) * gap) / doorCount);
      doorH = Hc - 2 * gap;
      var isGlass = (u.doors === 'glass');
      if (doorW < 100 || doorH < 100) warn.push('المقاس صغير على الأبواب — قلّل عدد الضلف أو زوّد المقاس.');
      parts.push(part(isGlass ? 'ضلف شيش' : 'الأبواب', doorW, doorH, doorCount, mat,
        2 * (doorW + doorH), 'الأربع حواف'));
      if (isGlass) {
        var f = num(cfg.rates.glassFrameWidth, 70);
        var gw = doorW - 2 * f, gh = doorH - 2 * f;
        if (gw > 0 && gh > 0) {
          parts.push(part('زجاج الضلف', gw, gh, doorCount, 'glass', 0, 'بدون', 'قطعة زجاج — بتتحسب بالمتر المربع'));
        } else {
          warn.push('الباب ضيق على إطار الشيش.');
        }
      }
    }

    /* --- الأدراج --- */
    if (u.doors === 'drawers') {
      drawerCount = Math.max(1, Math.round(num(u.drawers, 3)));
      var fw = W - 2 * gap;
      drawerFrontH = Math.floor((Hc - (drawerCount + 1) * gap) / drawerCount);
      if (drawerFrontH < 90) warn.push('عدد الأدراج كبير على الارتفاع — قلّل الأدراج أو زوّد الارتفاع.');
      parts.push(part('واجهات الأدراج', fw, drawerFrontH, drawerCount, mat,
        2 * (fw + drawerFrontH), 'الأربع حواف'));

      var boxH = Math.max(num(cfg.defaults.drawerBoxMinHeight, 90),
        Math.min(num(cfg.defaults.drawerBoxMaxHeight, 200),
          drawerFrontH - num(cfg.defaults.drawerFrontClearance, 60)));
      var boxW = inner - 2 * num(cfg.defaults.drawerSideClearance, 13);
      var boxD = D - num(cfg.defaults.drawerBoxDepthBack, 60);
      if (boxW > 120 && boxD > 120) {
        parts.push(part('جوانب الأدراج', boxD, boxH, 2 * drawerCount, mat, 0, 'بدون'));
        parts.push(part('مقدمة وخلف الدرج', boxW - 2 * t, boxH, 2 * drawerCount, mat,
          boxW - 2 * t, 'الحافة العلوية'));
        parts.push(part('قاع الدرج', boxW - 2, boxD - 2, drawerCount, 'back', 0, 'بدون'));
      } else {
        warn.push('العمق ضيق على صندوق الدرج — قلّل عمق المجرى أو زوّد عمق الوحدة.');
      }
    }

    /* --- قطع صغيرة --- */
    var hinges = 0;
    if (doorCount > 0) {
      var perDoor = (doorH > num(cfg.rates.hingeTallFromMm, 1200))
        ? num(cfg.rates.hingesTallDoor, 3) : num(cfg.rates.hingesPerDoor, 2);
      hinges = doorCount * perDoor;
    }

    return {
      parts: parts,
      warnings: warn,
      meta: {
        W: W, H: H, D: D, P: P, Hc: Hc, inner: inner, t: t,
        doors: doorCount, drawers: drawerCount, shelves: shelves,
        doorW: doorW, doorH: doorH, drawerFrontH: drawerFrontH,
        hinges: hinges, handles: doorCount + drawerCount,
        doorMode: u.doors, material: mat
      }
    };
  }

  /* ------------------------------ التسعير ------------------------------ */
  function priceUnit(built, u, cfg) {
    var meta = built.meta;
    var items = [];
    var sheetsByMat = {};
    var groups = {};

    built.parts.forEach(function (p) {
      if (p.material === 'glass') return;
      if (!groups[p.material]) groups[p.material] = [];
      for (var i = 0; i < p.qty; i++) groups[p.material].push({ w: p.w, h: p.h, name: p.name });
    });

    Object.keys(groups).forEach(function (mid) {
      var isBack = (mid === 'back');
      var sw = isBack ? cfg.back.sheetW : cfg.sheet.w;
      var sh = isBack ? cfg.back.sheetH : cfg.sheet.h;
      var price = isBack ? cfg.back.sheetPrice : materialOf(cfg, mid).sheetPrice;
      var name = isBack ? cfg.back.name : materialOf(cfg, mid).name;
      var res = packSheets(groups[mid], sw, sh);
      sheetsByMat[mid] = {
        count: res.count, lowerBound: res.lowerBound, waste: res.waste,
        name: name, oversized: res.oversized
      };
      items.push({
        key: 'board:' + mid,
        label: 'ألواح ' + name,
        qty: res.count,
        unit: 'لوح',
        unitPrice: price,
        total: res.count * price
      });
    });

    /* شريط الحواف */
    var bandMm = 0;
    built.parts.forEach(function (p) { bandMm += p.bandMm * p.qty; });
    var bandM = bandMm / 1000;
    items.push({
      key: 'band', label: 'شريط الحواف',
      qty: round1(bandM), unit: 'متر',
      unitPrice: cfg.rates.edgeBandingPerMeter,
      total: bandM * cfg.rates.edgeBandingPerMeter
    });

    /* زجاج */
    var glassMm2 = 0;
    built.parts.forEach(function (p) { if (p.material === 'glass') glassMm2 += p.w * p.h * p.qty; });
    if (glassMm2 > 0) {
      var gm2 = glassMm2 / 1e6;
      items.push({
        key: 'glass', label: 'زجاج الشيش',
        qty: round1(gm2), unit: 'م²',
        unitPrice: cfg.rates.glassPerM2,
        total: gm2 * cfg.rates.glassPerM2
      });
    }

    if (meta.hinges > 0) items.push({
      key: 'hinge', label: 'مفصلات', qty: meta.hinges, unit: 'مفصلة',
      unitPrice: cfg.rates.hingePrice, total: meta.hinges * cfg.rates.hingePrice
    });

    if (meta.drawers > 0) items.push({
      key: 'runner', label: 'مجاري الأدراج', qty: meta.drawers, unit: 'طقم',
      unitPrice: cfg.rates.runnerPricePerDrawer, total: meta.drawers * cfg.rates.runnerPricePerDrawer
    });

    if (meta.handles > 0) items.push({
      key: 'handle', label: 'مقابض', qty: meta.handles, unit: 'مقبض',
      unitPrice: cfg.rates.handlePrice, total: meta.handles * cfg.rates.handlePrice
    });

    if (meta.shelves > 0 && cfg.rates.shelfPinPrice > 0) {
      var pins = meta.shelves * cfg.rates.shelfPinsPerShelf;
      items.push({
        key: 'pin', label: 'بنوز الرفوف', qty: pins, unit: 'بوز',
        unitPrice: cfg.rates.shelfPinPrice, total: pins * cfg.rates.shelfPinPrice
      });
    }

    var subtotal = items.reduce(function (s, it) { return s + it.total; }, 0);
    var labour = subtotal * num(cfg.rates.labourPercent, 0) / 100;
    var margin = (subtotal + labour) * num(cfg.rates.marginPercent, 0) / 100;
    var total = subtotal + labour + margin;

    return {
      items: items,
      sheets: sheetsByMat,
      bandM: bandM,
      subtotal: subtotal,
      labour: labour,
      margin: margin,
      total: total
    };
  }

  /* ------------------------------ أدوات مساعدة ------------------------------ */
  function sheetSummary(sheets) {
    var total = 0, wasteArea = 0, sheetArea = 0;
    Object.keys(sheets).forEach(function (k) {
      total += sheets[k].count;
    });
    return total;
  }

  function buildAll(units, cfg) {
    var out = [];
    units.forEach(function (u) {
      var built = buildUnit(u, cfg);
      var priced = priceUnit(built, u, cfg);
      out.push({ unit: u, built: built, priced: priced });
    });
    return out;
  }

  function projectTotals(list) {
    var t = { subtotal: 0, labour: 0, margin: 0, total: 0, sheets: 0, doors: 0, drawers: 0, bandM: 0 };
    list.forEach(function (row) {
      t.subtotal += row.priced.subtotal;
      t.labour += row.priced.labour;
      t.margin += row.priced.margin;
      t.total += row.priced.total;
      t.sheets += sheetSummary(row.priced.sheets);
      t.doors += row.built.meta.doors;
      t.drawers += row.built.meta.drawers;
      t.bandM += row.priced.bandM;
    });
    return t;
  }

  root.CABFLOW_ENGINE = {
    buildUnit: buildUnit,
    priceUnit: priceUnit,
    packSheets: packSheets,
    buildAll: buildAll,
    projectTotals: projectTotals,
    typeOf: typeOf,
    materialOf: materialOf,
    round1: round1
  };
})(typeof window !== 'undefined' ? window : globalThis);
