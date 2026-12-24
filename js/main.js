/* ==========================================================================
   CABFLOW / كاب فلو  —  سلوك الصفحة
   كل النصوص والأسعار بتيجي من js/config.js. الملف ده مش محتاج تعديل.
   ========================================================================== */
(function () {
  'use strict';

  var CFG = window.SITE_CONFIG || {};
  var contact = CFG.contact || {};
  var pricing = CFG.pricing || {};
  var text = CFG.text || {};

  var $ = function (sel, root) { return (root || document).querySelector(sel); };
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };

  function fmt(n) {
    return new Intl.NumberFormat('en-US').format(n);
  }

  function waLink(msg) {
    var num = String(contact.whatsapp || '').replace(/[^\d]/g, '');
    var base = 'https://wa.me/' + num;
    return msg ? base + '?text=' + encodeURIComponent(msg) : base;
  }

  function tgLink() { return contact.telegram || '#'; }
  function mailLink(subject) {
    return 'mailto:' + (contact.email || '') + (subject ? '?subject=' + encodeURIComponent(subject) : '');
  }

  /* ---------- البراند ---------- */
  function applyBrand() {
    var brand = CFG.brand || {};
    $$('[data-brand-en]').forEach(function (el) { el.textContent = brand.en || 'CABFLOW'; });
    $$('[data-brand-ar]').forEach(function (el) { el.textContent = brand.ar || 'كاب فلو'; });
    if (brand.en) document.title = brand.en + ' · ' + (brand.ar || '') + ' — بلاجن سكتش أب للمطابخ';
  }

  /* ---------- بيانات التواصل ---------- */
  function applyContact() {
    $$('[data-contact="whatsapp"]').forEach(function (el) {
      el.href = waLink(contact.whatsappMessage);
      el.target = '_blank'; el.rel = 'noopener';
    });
    $$('[data-contact="telegram"]').forEach(function (el) {
      el.href = tgLink(); el.target = '_blank'; el.rel = 'noopener';
    });
    $$('[data-contact="email"]').forEach(function (el) {
      el.href = mailLink('استفسار عن كاب فلو');
      if (el.dataset.showValue !== undefined) el.textContent = contact.email || '';
    });
    $$('[data-contact="phone"]').forEach(function (el) {
      el.href = 'tel:' + String(contact.phone || '').replace(/\s/g, '');
      if (el.dataset.showValue !== undefined) el.textContent = contact.phoneDisplay || contact.phone || '';
    });
    $$('[data-value="phone"]').forEach(function (el) { el.textContent = contact.phoneDisplay || contact.phone || ''; });
    $$('[data-value="email"]').forEach(function (el) { el.textContent = contact.email || ''; });
    $$('[data-value="telegram"]').forEach(function (el) { el.textContent = contact.telegramHandle || ''; });
  }

  /* ---------- نصوص صغيرة ---------- */
  function applyText() {
    $$('[data-text="heroBadge"]').forEach(function (el) { el.textContent = text.heroBadge || ''; });
    $$('[data-text="versionRange"]').forEach(function (el) { el.textContent = text.versionRange || ''; });
    $$('[data-text="plansNote"]').forEach(function (el) { el.textContent = text.plansNote || ''; });
    $$('[data-text="year"]').forEach(function (el) { el.textContent = text.footerYear || new Date().getFullYear(); });
  }

  /* ---------- الأسعار ---------- */
  var state = { devices: 1 };

  function planById(id) {
    return (pricing.plans || []).filter(function (p) { return p.id === id; })[0];
  }

  function totalFor(plan, devices) {
    var extra = (pricing.extraDevice || {})[plan.id] || 0;
    return plan.price + extra * (devices - 1);
  }

  function buildPills() {
    (pricing.plans || []).forEach(function (plan) {
      var pill = $('[data-pill="' + plan.id + '"]');
      if (!pill) return;
      var label = $('[data-pill-label]', pill);
      if (label) label.textContent = 'اشتراك ' + plan.title + ' ' + fmt(plan.price) + '\u00A0' + (pricing.currency || 'ج');
      pill.setAttribute('href', '#pricing');
    });
  }

  function buildDevices() {
    var wrap = $('#devices');
    if (!wrap) return;
    var max = pricing.maxDevices || 5;
    var labels = { 1: 'جهاز واحد', 2: 'جهازين', 3: '3 أجهزة', 4: '4 أجهزة', 5: '5 أجهزة' };
    wrap.innerHTML = '';
    for (var i = 1; i <= max; i++) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'device-btn';
      b.setAttribute('data-devices', String(i));
      b.setAttribute('aria-pressed', i === state.devices ? 'true' : 'false');
      b.textContent = labels[i] || (i + ' أجهزة');
      wrap.appendChild(b);
    }
    wrap.addEventListener('click', function (e) {
      var btn = e.target.closest('.device-btn');
      if (!btn) return;
      state.devices = parseInt(btn.getAttribute('data-devices'), 10);
      $$('.device-btn', wrap).forEach(function (x) {
        x.setAttribute('aria-pressed', x === btn ? 'true' : 'false');
      });
      renderPlans();
    });
  }

  function renderPlans() {
    var wrap = $('#plans');
    if (!wrap) return;
    var cur = pricing.currency || 'ج';
    var extra = pricing.extraDevice || {};
    wrap.innerHTML = '';

    (pricing.plans || []).forEach(function (plan) {
      var total = totalFor(plan, state.devices);
      var n = state.devices;
      var devicesTxt = n === 1 ? 'جهاز واحد' : (n === 2 ? 'جهازين' : n + ' أجهزة');
      var perExtra = extra[plan.id] || 0;
      var extraLabel = (n - 1) === 1 ? 'جهاز إضافي' : ((n - 1) === 2 ? 'جهازين إضافيين' : (n - 1) + ' أجهزة إضافية');
      var breakdown = n === 1
        ? 'سعر الجهاز الأساسي لمدة ' + plan.title
        : fmt(plan.price) + ' ' + cur + ' اشتراك + ' + fmt(perExtra * (n - 1)) + ' ' + cur + ' لـ ' + extraLabel;

      var card = document.createElement('div');
      card.className = 'plan' + (plan.featured ? ' plan-featured' : '');

      var html = '';
      if (plan.badge) html += '<div class="plan-badge' + (plan.badgeNew ? ' new' : '') + '">' + (plan.featured ? '★ ' : '') + plan.badge + '</div>';
      html += '<h3>' + plan.title + '</h3>';
      html += '<div class="plan-price"><span class="num">' + fmt(total) + '</span><span class="cur">' + cur + '</span></div>';
      html += '<div class="plan-old">' + (plan.oldPrice && state.devices === 1 ? fmt(plan.oldPrice) + '\u00A0' + cur : '') + '</div>';
      html += '<div class="plan-tag">كل مميزات الباقات</div>';
      html += '<p class="plan-desc">اشتراك لجهازك الأساسي' + (n > 1 ? ' + ' + extraLabel : '') +
              '<br>إجمالي ' + devicesTxt + ' لمدة ' + plan.title + '</p>';
      html += '<a class="btn ' + (plan.featured ? 'btn-orange' : 'btn-primary') + ' btn-block" href="' +
              waLink('السلام عليكم، عايز أشترك في كاب فلو — باقة ' + plan.title + ' لـ' + devicesTxt + ' (إجمالي ' + fmt(total) + ' ' + cur + ')') +
              '" target="_blank" rel="noopener">اشترك · ' + fmt(total) + ' ' + cur + '</a>';
      html += '<div class="plan-breakdown">' + breakdown + '</div>';

      card.innerHTML = html;
      wrap.appendChild(card);
    });
  }

  /* ---------- فيديو ---------- */
  function setupVideo() {
    var frame = $('#videoFrame');
    if (!frame) return;
    var url = (contact.videoUrl || '').trim();
    if (!url) return;
    var yt = url.match(/(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([\w-]{6,})/);
    if (yt) {
      frame.innerHTML = '<iframe src="https://www.youtube.com/embed/' + yt[1] + '" title="فيديو شرح كاب فلو" ' +
        'style="position:absolute;inset:0;width:100%;height:100%;border:0" allowfullscreen ' +
        'allow="accelerometer;autoplay;clipboard-write;encrypted-media;gyroscope;picture-in-picture"></iframe>';
    } else {
      frame.innerHTML = '<video controls playsinline src="' + url + '"></video>';
    }
    var note = $('#videoNote');
    if (note) note.style.display = 'none';
  }

  /* ---------- قائمة الموبايل ---------- */
  function setupMenu() {
    var btn = $('#navToggle');
    var panel = $('#menuPanel');
    if (!btn || !panel) return;
    btn.addEventListener('click', function () {
      var open = panel.classList.toggle('open');
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
    panel.addEventListener('click', function (e) {
      if (e.target.closest('a')) {
        panel.classList.remove('open');
        btn.setAttribute('aria-expanded', 'false');
      }
    });
  }

  document.addEventListener('DOMContentLoaded', function () {
    applyBrand();
    applyContact();
    applyText();
    buildPills();
    buildDevices();
    renderPlans();
    setupVideo();
    setupMenu();
  });
})();
