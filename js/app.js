/* ==========================================================================
   CABFLOW — واجهة الأداة
   ==========================================================================
   كل الأرقام بتتقرأ من config.js، وكل الحساب في engine.js.
   الملف ده بيمسك الشاشة بس: الحقول، الرسم، الجداول، الحفظ، والطباعة.
   ========================================================================== */
(function () {
  'use strict';

  var cfg = window.CABFLOW_CONFIG;
  var E = window.CABFLOW_ENGINE;
  var KEY = 'cabflow.project.v1';

  function $(s) { return document.querySelector(s); }

  /* ------------------------------ أدوات نص ورقم ------------------------------ */
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function fmt(n, d) {
    var v = Number(n);
    if (!isFinite(v)) v = 0;
    var dec = (d === undefined) ? cfg.currency.decimals : d;
    return v.toLocaleString(cfg.currency.locale, {
      minimumFractionDigits: dec, maximumFractionDigits: dec
    });
  }
  function money(n) { return fmt(n) + ' ' + cfg.currency.symbol; }
  function fmtPrice(n) {
    var v = Number(n);
    if (!isFinite(v)) v = 0;
    return fmt(v, Math.abs(v - Math.round(v)) > 0.005 ? 2 : 0);
  }
  function cmLabel(mm) {
    var v = Math.round((mm / 10) * 10) / 10;
    return (v % 1 === 0 ? v.toFixed(0) : v.toFixed(1)) + ' سم';
  }
  function toast(msg) {
    var el = $('#toast');
    el.textContent = msg;
    el.classList.add('on');
    clearTimeout(toast._t);
    toast._t = setTimeout(function () { el.classList.remove('on'); }, 1800);
  }

  /* ------------------------------ الحالة ------------------------------ */
  var state = null;

  function uid() {
    return 'u' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  }

  function defaultsFor(typeId) {
    var t = E.typeOf(cfg, typeId);
    var d = t.defaults;
    return {
      type: t.id, w: d.w, h: d.h, d: d.d, plinth: d.plinth,
      thickness: cfg.rates.boardThickness, shelves: d.shelves,
      doors: d.doors, drawers: d.drawers, material: d.material, back: d.back
    };
  }

  function makeUnit(typeId) {
    var t = E.typeOf(cfg, typeId);
    var n = state.units.filter(function (u) { return u.type === t.id; }).length + 1;
    var u = defaultsFor(typeId);
    u.id = uid();
    u.name = t.name + ' ' + n;
    return u;
  }

  function freshState() {
    var s = { name: 'مشروع جديد', units: [], sel: null };
    state = s;
    var u = makeUnit('base');
    s.units.push(u);
    s.sel = u.id;
    return s;
  }

  function loadState() {
    try {
      var raw = localStorage.getItem(KEY);
      if (!raw) return null;
      var o = JSON.parse(raw);
      if (!o || !Array.isArray(o.units)) return null;
      o.units = o.units.filter(function (u) {
        return u && u.id && u.type && isFinite(Number(u.w)) && isFinite(Number(u.h)) && isFinite(Number(u.d));
      });
      return o;
    } catch (e) { return null; }
  }

  function save() {
    try {
      localStorage.setItem(KEY, JSON.stringify({
        name: state.name, units: state.units, sel: state.sel
      }));
    } catch (e) { /* المتصفح ممكن يمنع التخزين في وضع خاص */ }
  }

  function current() {
    for (var i = 0; i < state.units.length; i++) {
      if (state.units[i].id === state.sel) return state.units[i];
    }
    return null;
  }

  state = loadState() || freshState();
  if (!state.units.length) {
    var u0 = makeUnit('base');
    state.units.push(u0);
    state.sel = u0.id;
  }
  if (!current()) state.sel = state.units[0].id;

  /* ------------------------------ القوائم ------------------------------ */
  function fillSelects() {
    $('#fType').innerHTML = cfg.types.map(function (t) {
      return '<option value="' + t.id + '">' + esc(t.name) + '</option>';
    }).join('');
    $('#fDoors').innerHTML = cfg.doorOptions.map(function (o) {
      return '<option value="' + o.id + '">' + esc(o.name) + '</option>';
    }).join('');
    $('#fMat').innerHTML = cfg.materials.map(function (m) {
      return '<option value="' + m.id + '">' + esc(m.name) + ' — ' + fmt(m.sheetPrice) + ' ' + cfg.currency.symbol + '/لوح</option>';
    }).join('');
    $('#addBtns').innerHTML = cfg.types.map(function (t) {
      return '<button class="chip" type="button" data-type="' + t.id + '">+ ' + esc(t.name) + '</button>';
    }).join('');
    $('#brandEn').textContent = cfg.brand.en;
    $('#brandTag').textContent = cfg.brand.tagline;
    $('#hdrCur').textContent = cfg.currency.symbol;
    $('#footBrand').textContent = cfg.brand.en + ' · ' + cfg.brand.ar;
    $('#footNote').innerHTML = 'كل الأسعار والمعدلات في <code>js/config.js</code>';
    document.title = cfg.brand.en + ' · ' + cfg.brand.ar + ' — ' + cfg.brand.tagline;
  }

  /* ------------------------------ الوحدات ------------------------------ */
  function renderTabs() {
    var el = $('#tabs');
    if (!state.units.length) {
      el.innerHTML = '<p class="empty">مفيش وحدات لسه. اختار نوع من تحت وابدأ.</p>';
    } else {
      el.innerHTML = state.units.map(function (u, i) {
        var on = u.id === state.sel;
        return '<button class="tab' + (on ? ' on' : '') + '" type="button" data-id="' + u.id + '" role="tab" aria-selected="' + on + '">' +
          '<span class="tab-name">' + esc(u.name) + '</span>' +
          '<span class="tab-size">' + u.w + ' × ' + u.h + ' × ' + u.d + '</span>' +
          '</button>';
      }).join('');
    }
    $('#unitCount').textContent = state.units.length ? state.units.length + ' وحدة في المشروع' : '';
  }

  function selectUnit(id) {
    state.sel = id;
    save();
    fillEditor();
    renderTabs();
    renderOutputs();
  }

  /* ------------------------------ المحرر ------------------------------ */
  function toggleDrawers() {
    var u = current();
    var show = u && u.doors === 'drawers';
    $('#wrapDrawers').style.display = show ? '' : 'none';
  }

  function fillEditor() {
    var u = current();
    $('#editorCard').classList.toggle('is-disabled', !u);
    if (!u) {
      $('#edTitle').textContent = 'المقاسات';
      $('#editorNote').textContent = '';
      return;
    }
    $('#edTitle').textContent = 'مقاسات: ' + u.name;
    $('#fName').value = u.name;
    $('#fType').value = u.type;
    $('#fW').value = u.w;
    $('#fH').value = u.h;
    $('#fD').value = u.d;
    $('#fPlinth').value = u.plinth;
    $('#fThick').value = u.thickness;
    $('#fShelves').value = u.shelves;
    $('#fDoors').value = u.doors;
    $('#fDrawers').value = u.drawers;
    $('#fMat').value = u.material;
    $('#fBack').checked = !!u.back;
    toggleDrawers();
    var t = E.typeOf(cfg, u.type);
    $('#editorNote').textContent = (t.id === 'base')
      ? cfg.text.worktopNote
      : '';
  }

  function clampField(el, key, lim) {
    var u = current(); if (!u) return;
    var v = Number(el.value);
    if (!isFinite(v) || el.value === '') { el.value = u[key]; return; }
    v = Math.min(lim.max, Math.max(lim.min, v));
    el.value = v;
    if (u[key] !== v) { u[key] = v; afterChange(); }
  }

  function bindFields() {
    var L = cfg.limits;

    $('#fName').addEventListener('input', function () {
      var u = current(); if (!u) return;
      u.name = this.value || 'بدون اسم';
      $('#edTitle').textContent = 'مقاسات: ' + u.name;
      save();
      renderTabs();
    });

    $('#fType').addEventListener('change', function () {
      var u = current(); if (!u) return;
      var d = defaultsFor(this.value);
      var keepName = u.name;
      Object.keys(d).forEach(function (k) { u[k] = d[k]; });
      u.name = keepName;
      fillEditor();
      afterChange();
      toast('تم تحويل الوحدة لـ ' + E.typeOf(cfg, this.value).name);
    });

    [['#fW', 'w', L.w], ['#fH', 'h', L.h], ['#fD', 'd', L.d],
     ['#fPlinth', 'plinth', L.plinth], ['#fThick', 'thickness', L.thickness],
     ['#fShelves', 'shelves', L.shelves], ['#fDrawers', 'drawers', L.drawers]
    ].forEach(function (row) {
      var el = $(row[0]);
      el.addEventListener('input', function () {
        var u = current(); if (!u) return;
        var v = Number(el.value);
        if (!isFinite(v) || el.value === '') return;
        if (v < row[2].min || v > row[2].max) return;   // سيب المستخدم يكمّل كتابة
        u[row[1]] = v;
        afterChange();
      });
      el.addEventListener('change', function () { clampField(el, row[1], row[2]); });
      el.addEventListener('blur', function () { clampField(el, row[1], row[2]); });
    });

    $('#fDoors').addEventListener('change', function () {
      var u = current(); if (!u) return;
      u.doors = this.value;
      toggleDrawers();
      afterChange();
    });

    $('#fMat').addEventListener('change', function () {
      var u = current(); if (!u) return;
      u.material = this.value;
      afterChange();
    });

    $('#fBack').addEventListener('change', function () {
      var u = current(); if (!u) return;
      u.back = this.checked;
      afterChange();
    });

    $('#addBtns').addEventListener('click', function (e) {
      var b = e.target.closest('button[data-type]');
      if (!b) return;
      var u = makeUnit(b.getAttribute('data-type'));
      state.units.push(u);
      state.sel = u.id;
      save();
      fillEditor();
      renderTabs();
      renderOutputs();
      toast('اتضافت: ' + u.name);
      $('#editorCard').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    });

    $('#tabs').addEventListener('click', function (e) {
      var b = e.target.closest('button[data-id]');
      if (!b) return;
      selectUnit(b.getAttribute('data-id'));
    });

    $('#btnDup').addEventListener('click', function () {
      var u = current(); if (!u) return;
      var c = JSON.parse(JSON.stringify(u));
      c.id = uid();
      c.name = u.name + ' (نسخة)';
      state.units.push(c);
      state.sel = c.id;
      save(); fillEditor(); renderTabs(); renderOutputs();
      toast('اتنسخت الوحدة');
    });

    $('#btnDel').addEventListener('click', function () {
      var u = current(); if (!u) return;
      if (!confirm('تحذف "' + u.name + '" من المشروع؟')) return;
      state.units = state.units.filter(function (x) { return x.id !== u.id; });
      if (!state.units.length) {
        var n = makeUnit('base');
        state.units.push(n);
      }
      state.sel = state.units[0].id;
      save(); fillEditor(); renderTabs(); renderOutputs();
      toast('اتحذفت');
    });

    $('#projName').addEventListener('input', function () {
      state.name = this.value;
      save();
    });

    $('#btnNew').addEventListener('click', function () {
      if (!confirm('تبدأ مشروع جديد؟ المشروع الحالي هيتمسح.')) return;
      localStorage.removeItem(KEY);
      state = freshState();
      $('#projName').value = state.name;
      save(); fillEditor(); renderTabs(); renderOutputs();
      toast('مشروع جديد');
    });

    var seg = $('#viewSeg');
    if (seg) seg.addEventListener('click', function (e) {
      var b = e.target.closest('button[data-view]');
      if (!b) return;
      viewOpen = b.getAttribute('data-view') === 'open';
      renderOutputs();
    });

    $('#btnPrint').addEventListener('click', function () {
      buildPrint();
      setTimeout(function () { window.print(); }, 60);
    });
  }

  /* ------------------------------ الرسم ------------------------------ */
  var NAVY = '#182638';
  var viewOpen = false;

  function matColor(id) {
    if (id === 'back') return cfg.back.color;
    if (id === 'glass') return '#cfe6ef';
    var m = E.materialOf(cfg, id);
    return m ? m.color : '#eee';
  }

  /* حجم الخط جوه الرسم: بيتظبط عشان النص يبان ~11px على الشاشة
     مهما كان مقاس الوحدة (طويلة / عريضة / صغيرة). */
  function fsFor(W, H) {
    var C = 300, Hmax = 440, T = 11;
    var fs = Math.max(W, H) / 34;
    for (var it = 0; it < 4; it++) {
      var vbW = W + fs * 1.2 + fs * 5.2;
      var vbH = H + fs * 1.2 + fs * 3.4;
      fs = Math.max(16, Math.min(150, T * Math.max(vbW / C, vbH / Hmax)));
    }
    return Math.round(fs);
  }

  function dimH(x1, x2, y, label, fs, tk) {
    return '<g class="dim">' +
      '<line x1="' + x1 + '" y1="' + y + '" x2="' + x2 + '" y2="' + y + '"/>' +
      '<line x1="' + x1 + '" y1="' + (y - tk) + '" x2="' + x1 + '" y2="' + (y + tk) + '"/>' +
      '<line x1="' + x2 + '" y1="' + (y - tk) + '" x2="' + x2 + '" y2="' + (y + tk) + '"/>' +
      '<text x="' + ((x1 + x2) / 2) + '" y="' + (y - fs * 0.55) + '" text-anchor="middle" font-size="' + fs + '">' + esc(label) + '</text>' +
      '</g>';
  }

  function dimV(x, y1, y2, label, fs, tk, side) {
    var tx = side === 'left' ? x - fs * 0.6 : x + fs * 0.6;
    var anchor = side === 'left' ? 'end' : 'start';
    return '<g class="dim">' +
      '<line x1="' + x + '" y1="' + y1 + '" x2="' + x + '" y2="' + y2 + '"/>' +
      '<line x1="' + (x - tk) + '" y1="' + y1 + '" x2="' + (x + tk) + '" y2="' + y1 + '"/>' +
      '<line x1="' + (x - tk) + '" y1="' + y2 + '" x2="' + (x + tk) + '" y2="' + y2 + '"/>' +
      '<text x="' + tx + '" y="' + ((y1 + y2) / 2) + '" text-anchor="' + anchor + '" direction="ltr" font-size="' + fs + '" dominant-baseline="middle">' + esc(label) + '</text>' +
      '</g>';
  }

  function elevSvg(row, openDoors) {
    var m = row.built.meta;
    var W = m.W, H = m.H, P = m.P, Hc = m.Hc, t = m.t, inner = m.inner;
    var fs = fsFor(W, H);
    var padL = Math.round(fs * 1.2), padR = Math.round(fs * 5.2);
    var padT = Math.round(fs * 1.2), padB = Math.round(fs * 3.4);
    var vw = W + padL + padR, vh = H + padT + padB;
    var tk = Math.max(6, Math.round(fs * 0.45));
    var x0 = padL, y0 = padT;
    var mc = matColor(m.material);
    var out = [];

    out.push('<svg viewBox="0 0 ' + vw + ' ' + vh + '" preserveAspectRatio="xMidYMid meet" role="img" aria-label="منظر أمامي للوحدة">');

    /* الجسم */
    out.push('<rect x="' + x0 + '" y="' + y0 + '" width="' + W + '" height="' + H + '" fill="#ffffff" stroke="' + NAVY + '" stroke-width="2" vector-effect="non-scaling-stroke"/>');
    if (P > 0) {
      out.push('<rect x="' + x0 + '" y="' + (y0 + Hc) + '" width="' + W + '" height="' + P + '" fill="#e6dfd2"/>');
    }
    /* الجوانب والقمة والقاع */
    var panelStroke = ' stroke="#b6bfc9" stroke-width="1" vector-effect="non-scaling-stroke"';
    out.push('<rect x="' + x0 + '" y="' + y0 + '" width="' + t + '" height="' + Hc + '" fill="' + mc + '" opacity=".9"' + panelStroke + '/>');
    out.push('<rect x="' + (x0 + W - t) + '" y="' + y0 + '" width="' + t + '" height="' + Hc + '" fill="' + mc + '" opacity=".9"' + panelStroke + '/>');
    out.push('<rect x="' + (x0 + t) + '" y="' + y0 + '" width="' + inner + '" height="' + t + '" fill="' + mc + '" opacity=".9"' + panelStroke + '/>');
    out.push('<rect x="' + (x0 + t) + '" y="' + (y0 + Hc - t) + '" width="' + inner + '" height="' + t + '" fill="' + mc + '" opacity=".9"' + panelStroke + '/>');

    /* الرفوف */
    var sTop = y0 + t, sBot = y0 + Hc - t;
    for (var i = 1; i <= m.shelves; i++) {
      var sy = sTop + (sBot - sTop) * i / (m.shelves + 1) - t / 2;
      out.push('<rect x="' + (x0 + t) + '" y="' + sy + '" width="' + inner + '" height="' + t + '" fill="' + mc + '" opacity=".9"' + panelStroke + '/>');
    }

    var gap = cfg.defaults.doorGap;

    /* الأبواب */
    if (m.doors > 0) {
      var dw = m.doorW, dh = m.doorH;
      for (var k = 0; k < m.doors; k++) {
        var dx = x0 + gap + k * (dw + gap);
        if (openDoors) {
          out.push('<rect x="' + dx + '" y="' + (y0 + gap) + '" width="' + dw + '" height="' + dh + '" fill="none" stroke="#9aa7b5" stroke-width="1.2" stroke-dasharray="6 5" vector-effect="non-scaling-stroke"/>');
          continue;
        }
        out.push('<rect x="' + dx + '" y="' + (y0 + gap) + '" width="' + dw + '" height="' + dh + '" fill="' + mc + '" stroke="' + NAVY + '" stroke-width="1.6" vector-effect="non-scaling-stroke"/>');
        if (row.unit.doors === 'glass') {
          var f = cfg.rates.glassFrameWidth;
          out.push('<rect x="' + (dx + f) + '" y="' + (y0 + gap + f) + '" width="' + (dw - 2 * f) + '" height="' + (dh - 2 * f) + '" fill="#cfe6ef" stroke="' + NAVY + '" stroke-width="1" vector-effect="non-scaling-stroke"/>');
        }
        var nearRight = (k % 2 === 0);
        var hw = Math.max(40, Math.round(Math.min(dw * 0.45, 220)));
        var hx = nearRight ? (dx + dw - 18 - hw) : (dx + 18);
        var hy = y0 + gap + Math.max(fs * 0.5, dh * 0.09);
        out.push('<rect x="' + hx + '" y="' + hy + '" width="' + hw + '" height="' + Math.max(10, Math.round(fs * 0.28)) + '" rx="' + Math.round(fs * 0.12) + '" fill="#ef851c"/>');
      }
    }

    /* الأدراج */
    if (m.drawers > 0) {
      var fh = m.drawerFrontH, fw = W - 2 * gap;
      for (var k2 = 0; k2 < m.drawers; k2++) {
        var dy = y0 + gap + k2 * (fh + gap);
        out.push('<rect x="' + (x0 + gap) + '" y="' + dy + '" width="' + fw + '" height="' + fh + '" fill="' + mc + '" stroke="' + NAVY + '" stroke-width="1.6" vector-effect="non-scaling-stroke"/>');
        var bw = Math.round(Math.min(fw * 0.55, 360));
        out.push('<rect x="' + (x0 + W / 2 - bw / 2) + '" y="' + (dy + Math.max(fs * 0.45, fh * 0.22)) + '" width="' + bw + '" height="' + Math.max(10, Math.round(fs * 0.26)) + '" rx="' + Math.round(fs * 0.12) + '" fill="#ef851c"/>');
      }
    }

    /* المقاسات */
    out.push(dimH(x0, x0 + W, y0 + H + fs * 2.1, cmLabel(W), fs, tk));
    out.push(dimV(x0 + W + fs * 1.9, y0, y0 + H, cmLabel(H), fs, tk, 'right'));
    if (P > 0) {
      out.push('<text x="' + (x0 + W - fs * 0.6) + '" y="' + (y0 + Hc + P / 2) + '" text-anchor="start" dominant-baseline="middle" font-size="' + Math.round(fs * 0.72) + '" fill="#6b5b45">قاعدة ' + esc(cmLabel(P)) + '</text>');
    }

    out.push('</svg>');
    return out.join('');
  }

  function planSvg(row) {
    var m = row.built.meta;
    var W = m.W, D = m.D, t = m.t;
    var fs = fsFor(W, D);
    var padL = Math.round(fs * 1.2), padR = Math.round(fs * 5.2);
    var padT = Math.round(fs * 1.4), padB = Math.round(fs * 3.4);
    var vw = W + padL + padR, vh = D + padT + padB;
    var tk = Math.max(6, Math.round(fs * 0.45));
    var x0 = padL, y0 = padT;
    var mc = matColor(m.material);
    var backT = row.unit.back ? Math.max(3, cfg.back.thickness) : 0;
    var frontT = Math.max(18, Math.round(D * 0.03));
    var out = [];

    out.push('<svg viewBox="0 0 ' + vw + ' ' + vh + '" preserveAspectRatio="xMidYMid meet" role="img" aria-label="مسقط أفقي للوحدة">');
    out.push('<rect x="' + x0 + '" y="' + y0 + '" width="' + W + '" height="' + D + '" fill="#ffffff" stroke="' + NAVY + '" stroke-width="2" vector-effect="non-scaling-stroke"/>');

    /* الظهر فوق */
    if (backT) out.push('<rect x="' + x0 + '" y="' + y0 + '" width="' + W + '" height="' + Math.max(backT, 6) + '" fill="' + cfg.back.color + '" stroke="' + NAVY + '" stroke-width="1" vector-effect="non-scaling-stroke"/>');
    /* الجانبين */
    out.push('<rect x="' + x0 + '" y="' + y0 + '" width="' + t + '" height="' + D + '" fill="' + mc + '" stroke="' + NAVY + '" stroke-width="1.4" vector-effect="non-scaling-stroke"/>');
    out.push('<rect x="' + (x0 + W - t) + '" y="' + y0 + '" width="' + t + '" height="' + D + '" fill="' + mc + '" stroke="' + NAVY + '" stroke-width="1.4" vector-effect="non-scaling-stroke"/>');
    /* الرفوف في المسقط */
    if (m.shelves > 0) {
      var shelfSet = Number(cfg.defaults.shelfSetback) || 20;
      var sy = y0 + D - Math.max(frontT + 8, Math.min(D - t, shelfSet + 14));
      out.push('<line x1="' + (x0 + t) + '" y1="' + sy + '" x2="' + (x0 + W - t) + '" y2="' + sy + '" stroke="#8896a6" stroke-width="1" stroke-dasharray="5 4" vector-effect="non-scaling-stroke"/>');
    }
    /* الوش (الأبواب) تحت */
    out.push('<rect x="' + (x0 + t) + '" y="' + (y0 + D - frontT) + '" width="' + (W - 2 * t) + '" height="' + frontT + '" fill="#ef851c" opacity=".55" stroke="#d2700c" stroke-width="1" vector-effect="non-scaling-stroke"/>');
    out.push('<text x="' + (x0 + W / 2) + '" y="' + (y0 + D - frontT - fs * 0.5) + '" text-anchor="middle" font-size="' + Math.round(fs * 0.8) + '" fill="#a15c0d">الوش</text>');

    out.push(dimH(x0, x0 + W, y0 + D + fs * 2.1, cmLabel(W), fs, tk));
    out.push(dimV(x0 + W + fs * 1.9, y0, y0 + D, cmLabel(D), fs, tk, 'right'));
    out.push('</svg>');
    return out.join('');
  }

  /* ------------------------------ الجداول ------------------------------ */
  function matName(id) {
    if (id === 'back') return cfg.back.name;
    if (id === 'glass') return 'زجاج';
    var m = E.materialOf(cfg, id);
    return m ? m.name : id;
  }

  function cutRowsHtml(parts) {
    return parts.map(function (p, i) {
      return '<tr>' +
        '<td class="c idx">' + (i + 1) + '</td>' +
        '<td class="pname">' + esc(p.name) + (p.note ? '<span class="pnote">' + esc(p.note) + '</span>' : '') + '</td>' +
        '<td class="c mono">' + fmt(p.w, 0) + '</td>' +
        '<td class="c mono">' + fmt(p.h, 0) + '</td>' +
        '<td class="c mono">' + fmt(p.qty, 0) + '</td>' +
        '<td>' + esc(matName(p.material)) + '</td>' +
        '<td class="c edge">' + esc(p.bandLabel) + '</td>' +
        '</tr>';
    }).join('');
  }

  var CUT_HEAD = '<thead><tr>' +
    '<th class="c">#</th><th>القطعة</th>' +
    '<th class="c">العرض (مم)</th><th class="c">الارتفاع (مم)</th>' +
    '<th class="c">الكمية</th><th>الخامة</th><th class="c">الحواف</th>' +
    '</tr></thead>';

  function renderCut(row) {
    var parts = row.built.parts;
    var bandMm = 0, pieces = 0;
    parts.forEach(function (p) { bandMm += p.bandMm * p.qty; pieces += p.qty; });
    $('#cutTable').innerHTML = CUT_HEAD + '<tbody>' + cutRowsHtml(parts) + '</tbody>';
    $('#cutMeta').textContent = pieces + ' قطعة · ' + parts.length + ' نوع';
    $('#cutNote').textContent = cfg.text.estimateNote + ' إجمالي شريط الحواف ' + E.round1(bandMm / 1000) +
      ' متر. الحد النظري للألواح = مساحة القطع ÷ مساحة اللوح.';
  }

  function renderPrice(row) {
    var p = row.priced;
    var body = p.items.map(function (it) {
      return '<tr>' +
        '<td>' + esc(it.label) + '</td>' +
        '<td class="c mono">' + fmt(it.qty, it.unit === 'متر' || it.unit === 'م²' ? 1 : 0) + '</td>' +
        '<td class="c">' + esc(it.unit) + '</td>' +
        '<td class="c mono">' + fmtPrice(it.unitPrice) + '</td>' +
        '<td class="c mono b">' + fmt(it.total) + '</td>' +
        '</tr>';
    }).join('');

    body += '<tr class="sub"><td colspan="4">إجمالي الخامات</td><td class="c mono">' + fmt(p.subtotal) + '</td></tr>';
    body += '<tr class="sub"><td colspan="4">مصنعية ' + fmt(cfg.rates.labourPercent, 0) + '%</td><td class="c mono">' + fmt(p.labour) + '</td></tr>';
    body += '<tr class="sub"><td colspan="4">ربح ' + fmt(cfg.rates.marginPercent, 0) + '%</td><td class="c mono">' + fmt(p.margin) + '</td></tr>';

    $('#priceTable').innerHTML =
      '<thead><tr><th>البند</th><th class="c">الكمية</th><th class="c">الوحدة</th><th class="c">سعر الوحدة</th><th class="c">الإجمالي</th></tr></thead>' +
      '<tbody>' + body + '</tbody>';

    var sheets = 0, parts = [], lb = 0, lbHit = false;
    Object.keys(p.sheets).forEach(function (k) {
      var sh = p.sheets[k];
      sheets += sh.count;
      lb += sh.lowerBound;
      if (sh.lowerBound < sh.count) lbHit = true;
      parts.push(sh.name + ': ' + sh.count + ' لوح' +
        (sh.lowerBound < sh.count ? ' (الحد النظري ' + sh.lowerBound + ')' : ''));
    });
    $('#priceMeta').textContent = parts.join(' · ') + (lbHit ? ' · تقديري' : '');
    $('#unitTotal').innerHTML = '<span>إجمالي الوحدة</span><b>' + money(p.total) + '</b>';
  }

  function renderSummary(rows, tot) {
    if (!rows.length) {
      $('#sumTable').innerHTML = '';
      $('#sumMeta').textContent = '';
      $('#grand').innerHTML = '<span>الإجمالي</span><b>' + money(0) + '</b>';
      $('#sumNote').textContent = cfg.text.priceNote;
      return;
    }
    var body = rows.map(function (row, i) {
      var m = row.built.meta;
      var doorTxt = row.unit.doors === 'drawers' ? (m.drawers + ' درج')
        : (row.unit.doors === 'none' ? 'بدون' : (m.doors + ' ضلفة'));
      var sh = 0;
      Object.keys(row.priced.sheets).forEach(function (k) { sh += row.priced.sheets[k].count; });
      return '<tr' + (row.unit.id === state.sel ? ' class="on"' : '') + '>' +
        '<td class="c idx">' + (i + 1) + '</td>' +
        '<td class="pname">' + esc(row.unit.name) + '</td>' +
        '<td class="c mono">' + m.W / 10 + ' × ' + m.H / 10 + ' × ' + m.D / 10 + '</td>' +
        '<td class="c">' + doorTxt + '</td>' +
        '<td class="c mono">' + sh + '</td>' +
        '<td class="c mono b">' + fmt(row.priced.total) + '</td>' +
        '</tr>';
    }).join('');

    $('#sumTable').innerHTML =
      '<thead><tr><th class="c">#</th><th>الوحدة</th><th class="c">العرض × الارتفاع × العمق (سم)</th>' +
      '<th class="c">الأبواب</th><th class="c">ألواح</th><th class="c">الإجمالي</th></tr></thead>' +
      '<tbody>' + body + '</tbody>';

    $('#sumMeta').textContent = rows.length + ' وحدة · ' + tot.sheets + ' لوح';

    $('#grand').innerHTML =
      '<div class="g-line"><span>خامات</span><b>' + money(tot.subtotal) + '</b></div>' +
      '<div class="g-line"><span>مصنعية</span><b>' + money(tot.labour) + '</b></div>' +
      '<div class="g-line"><span>ربح</span><b>' + money(tot.margin) + '</b></div>' +
      '<div class="g-total"><span>إجمالي المشروع</span><b>' + money(tot.total) + '</b></div>';

    var together = projectSheetsTogether(rows);
    $('#sumNote').textContent = cfg.text.priceNote + ' ' + together;
  }

  /* لو المشروع اتقص كله على بعضه: عدد الألواح بيقل (تقديري، مش داخل في السعر) */
  function projectSheetsTogether(rows) {
    var groups = {};
    rows.forEach(function (row) {
      row.built.parts.forEach(function (p) {
        if (p.material === 'glass') return;
        if (!groups[p.material]) groups[p.material] = [];
        for (var i = 0; i < p.qty; i++) groups[p.material].push({ w: p.w, h: p.h, name: p.name });
      });
    });
    var total = 0, detail = [];
    Object.keys(groups).forEach(function (mid) {
      var sw = mid === 'back' ? cfg.back.sheetW : cfg.sheet.w;
      var sh = mid === 'back' ? cfg.back.sheetH : cfg.sheet.h;
      var n = E.packSheets(groups[mid], sw, sh).count;
      total += n;
      detail.push(n + ' ' + matName(mid));
    });
    if (!total) return '';
    return 'لو قصيت المشروع كله على بعضه: ' + total + ' لوح (' + detail.join(' + ') + ') — تقديري وبرّه السعر.';
  }

  /* ------------------------------ رسم كل حاجة ------------------------------ */
  function renderOutputs() {
    var u = current();
    if (!u) {
      $('#svgElev').innerHTML = '';
      $('#svgPlan').innerHTML = '';
      $('#cutTable').innerHTML = '';
      $('#priceTable').innerHTML = '';
      $('#warnBox').innerHTML = '';
      $('#drawMeta').textContent = '';
      $('#cutMeta').textContent = '';
      $('#priceMeta').textContent = '';
      $('#unitTotal').innerHTML = '';
      renderSummary([], { subtotal: 0, labour: 0, margin: 0, total: 0, sheets: 0 });
      $('#hdrTotal').textContent = fmt(0);
      return;
    }
    var row = { unit: u, built: E.buildUnit(u, cfg) };
    row.priced = E.priceUnit(row.built, u, cfg);

    $('#svgElev').innerHTML = elevSvg(row, viewOpen && row.built.meta.doors > 0);
    var seg = $('#viewSeg');
    if (seg) seg.style.display = (row.built.meta.doors > 0) ? '' : 'none';
    if (seg) {
      Array.prototype.forEach.call(seg.querySelectorAll('button'), function (b) {
        b.classList.toggle('on', (b.getAttribute('data-view') === 'open') === viewOpen);
      });
    }
    $('#svgPlan').innerHTML = planSvg(row);
    var m = row.built.meta;
    $('#drawMeta').textContent = (m.W / 10) + ' × ' + (m.H / 10) + ' × ' + (m.D / 10) + ' سم';

    $('#warnBox').innerHTML = row.built.warnings.length
      ? '<div class="warn">' + row.built.warnings.map(function (w) { return '<p>' + esc(w) + '</p>'; }).join('') + '</div>'
      : '';

    renderCut(row);
    renderPrice(row);

    var rows = E.buildAll(state.units, cfg);
    var tot = E.projectTotals(rows);
    renderSummary(rows, tot);
    $('#hdrTotal').textContent = fmt(tot.total);
  }

  function afterChange() {
    save();
    renderTabs();
    renderOutputs();
  }

  /* ------------------------------ الطباعة ------------------------------ */
  function buildPrint() {
    var rows = E.buildAll(state.units, cfg);
    var tot = E.projectTotals(rows);
    var today = new Date().toLocaleDateString('en-GB');
    var html = '';

    html += '<div class="p-doc">';
    html += '<header class="p-head">' +
      '<div class="p-brand"><b>' + esc(cfg.brand.en) + '</b><span>' + esc(cfg.brand.ar) + '</span></div>' +
      '<div class="p-doc-title">' + esc(cfg.text.printTitle) + '</div>' +
      '<div class="p-date">' + today + '</div>' +
      '</header>';
    html += '<div class="p-proj"><h1>' + esc(state.name || 'مشروع') + '</h1>' +
      '<span>' + rows.length + ' وحدة</span></div>';

    rows.forEach(function (row, i) {
      var m = row.built.meta;
      var doorTxt = row.unit.doors === 'drawers' ? (m.drawers + ' درج')
        : (row.unit.doors === 'none' ? 'بدون أبواب' : (m.doors === 1 ? 'باب واحد' : 'بابين'));
      html += '<section class="p-unit">';
      html += '<h2><span class="p-num">' + (i + 1) + '</span>' + esc(row.unit.name) + '</h2>';
      html += '<div class="p-dims">' +
        'العرض ' + m.W / 10 + ' سم · الارتفاع ' + m.H / 10 + ' سم · العمق ' + m.D / 10 + ' سم' +
        ' · القاعدة ' + m.P / 10 + ' سم · ' + esc(doorTxt) +
        ' · ' + esc(matName(row.unit.material)) +
        ' · سمك اللوح ' + m.t + ' مم</div>';
      html += '<div class="p-figs">' +
        '<figure>' + elevSvg(row) + '<figcaption>منظر أمامي</figcaption></figure>' +
        '<figure>' + planSvg(row) + '<figcaption>مسقط أفقي</figcaption></figure>' +
        '</div>';
      html += '<table class="p-table"><thead><tr><th class="c">#</th><th>القطعة</th>' +
        '<th class="c">العرض (مم)</th><th class="c">الارتفاع (مم)</th><th class="c">الكمية</th>' +
        '<th>الخامة</th><th class="c">الحواف</th></tr></thead><tbody>' +
        cutRowsHtml(row.built.parts) + '</tbody></table>';
      html += '<table class="p-table small p-totals"><tbody>' +
        '<tr><td>خامات</td><td class="c">' + money(row.priced.subtotal) + '</td></tr>' +
        '<tr><td>مصنعية ' + fmt(cfg.rates.labourPercent, 0) + '%</td><td class="c">' + money(row.priced.labour) + '</td></tr>' +
        '<tr><td>ربح ' + fmt(cfg.rates.marginPercent, 0) + '%</td><td class="c">' + money(row.priced.margin) + '</td></tr>' +
        '<tr class="p-big"><td>إجمالي الوحدة</td><td class="c">' + money(row.priced.total) + '</td></tr>' +
        '</tbody></table>';
      html += '</section>';
    });

    html += '<section class="p-unit p-summary">';
    html += '<h2>إجمالي المشروع</h2>';
    html += '<table class="p-table"><thead><tr><th class="c">#</th><th>الوحدة</th>' +
      '<th class="c">المقاس (سم)</th><th class="c">الأبواب</th><th class="c">الإجمالي</th></tr></thead><tbody>' +
      rows.map(function (row, i) {
        var m = row.built.meta;
        var doorTxt = row.unit.doors === 'drawers' ? (m.drawers + ' درج')
          : (row.unit.doors === 'none' ? 'بدون' : (m.doors + ' ضلفة'));
        return '<tr><td class="c">' + (i + 1) + '</td><td>' + esc(row.unit.name) + '</td>' +
          '<td class="c">' + m.W / 10 + ' × ' + m.H / 10 + ' × ' + m.D / 10 + '</td>' +
          '<td class="c">' + doorTxt + '</td><td class="c b">' + fmt(row.priced.total) + '</td></tr>';
      }).join('') +
      '</tbody></table>';
    html += '<div class="p-grand"><span>الإجمالي</span><b>' + money(tot.total) + '</b></div>';
    html += '<p class="p-note">' + esc(cfg.text.priceNote) + ' ' + esc(cfg.text.worktopNote) + '</p>';
    html += '<p class="p-note">' + esc(cfg.text.estimateNote) + '</p>';
    html += '</section>';
    html += '</div>';

    $('#printArea').innerHTML = html;
  }

  /* ------------------------------ التشغيل ------------------------------ */
  fillSelects();
  bindFields();
  $('#projName').value = state.name;
  fillEditor();
  renderTabs();
  renderOutputs();
  save();
})();
