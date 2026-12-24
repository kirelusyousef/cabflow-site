/* ==========================================================================
   CABFLOW / كاب فلو — ملف الإعدادات
   ==========================================================================
   كل رقم أو اسم أو سعر في الأداة موجود هنا وبس.
   عدّل القيم اللي تحت، اعمل ريفريش للصفحة، وكل حاجة بتتحدّث لوحدها.
   مفيش أي أرقام مكتوبة جوه index.html أو app.js.

   ملحوظة مهمة: الأسعار اللي تحت أرقام افتراضية للسوق المصري (ديسمبر 2026).
   مش أسعار متجر معيّن — غيّرها بأسعار الورشة أو المورد اللي بتتعامل معاه.
   ========================================================================== */

(function (root) {
root.CABFLOW_CONFIG = {

  /* ---------- 1) الاسم ---------- */
  brand: {
    en: 'CABFLOW',
    ar: 'كاب فلو',
    tagline: 'أداة تصميم وحساب المطابخ',
    sub: 'ظبّط المقاسات، شوف الرسم، وخد قايمة القص والسعر'
  },

  /* ---------- 2) العملة والأرقام ---------- */
  currency: {
    symbol: 'جنيه',
    decimals: 0,
    locale: 'en-US'            // الأرقام لاتينية (1,800) — لو عايز أرقام عربية خليها 'ar-EG'
  },

  /* ---------- 3) مقاس اللوح القياسي (مم) ---------- */
  sheet: {
    w: 2440,                   // 244 سم
    h: 1220,                   // 122 سم
    label: 'لوح قياسي 244 × 122 سم'
  },

  /* ---------- 4) الخامات (اللوح 18 مم) ----------
     كل خامة: سعر اللوح الواحد بالجنيه + لون تقريبي للرسم */
  materials: [
    { id: 'white18', name: 'أبيض 18 مم',      sheetPrice: 1450, color: '#f5f3ee' },
    { id: 'beige18', name: 'بيج 18 مم',       sheetPrice: 1550, color: '#e7dccb' },
    { id: 'mdf18',   name: 'MDF ملون 18 مم',  sheetPrice: 1950, color: '#c9b49a' },
    { id: 'hpl18',   name: 'هاي جلوس 18 مم',  sheetPrice: 2350, color: '#9aa6b2' },
    { id: 'ply18',   name: 'كونتر 18 مم',     sheetPrice: 1750, color: '#bb8f61' }
  ],

  /* ---------- 5) لوح الظهر ---------- */
  back: {
    id: 'back',
    name: 'ظهر 3 مم (HDF)',
    thickness: 3,
    sheetW: 2440,
    sheetH: 1220,
    sheetPrice: 380,
    color: '#d9d4c8'
  },

  /* ---------- 6) الأسعار والمعدلات ----------
     كل الأسعار بالجنيه. النِسب بالنسبة المئوية. */
  rates: {
    boardThickness: 18,          // سمك اللوح الافتراضي (مم)
    edgeBandingPerMeter: 12,     // شريط الحواف — جنيه للمتر الطولي
    hingePrice: 28,              // مفصلة — جنيه للواحدة
    hingesPerDoor: 2,            // عدد المفصلات للباب العادي
    hingeTallFromMm: 1200,       // الباب الأطول من كده بياخد مفصلات أكتر
    hingesTallDoor: 3,           // عدد المفصلات للباب الطويل
    runnerPricePerDrawer: 130,   // طقم مجرى درج — جنيه للدرج
    handlePrice: 35,             // مقبض — جنيه للواحد
    glassPerM2: 850,             // زجاج الشيش — جنيه للمتر المربع
    glassFrameWidth: 70,         // عرض خشب الإطار حوالين الزجاج (مم)
    shelfPinPrice: 1.5,          // بنوز الرف — جنيه للبوز
    shelfPinsPerShelf: 4,        // عدد البنوز للرف
    labourPercent: 30,           // مصنعية = نسبة من الخامات
    marginPercent: 15            // ربح = نسبة من (خامات + مصنعية)
  },

  /* ---------- 7) قياسات ثابتة في التصنيع (مم) ---------- */
  defaults: {
    doorGap: 3,                  // الفتحة بين الضلفة والضلفة والجسم
    shelfSetback: 20,            // الرف متراجع عن وش الوحدة
    drawerSideClearance: 13,     // خلوص المجرى على كل ناحية
    drawerBoxDepthBack: 60,      // صندوق الدرج أقصر من عمق الوحدة
    drawerBoxMaxHeight: 200,
    drawerBoxMinHeight: 90,
    drawerFrontClearance: 60     // الفرق بين واجهة الدرج وصندوقه
  },

  /* ---------- 8) أنواع الوحدات + القيم الافتراضية ----------
     المقاسات كلها بالسنتيمتر. */
  types: [
    {
      id: 'base', name: 'مطبخ سفلي', short: 'سفلي',
      defaults: { w: 60, h: 85, d: 60, plinth: 10, shelves: 1, doors: 'double', drawers: 3, material: 'white18', back: true }
    },
    {
      id: 'wall', name: 'مطبخ علوي', short: 'علوي',
      defaults: { w: 60, h: 70, d: 35, plinth: 0, shelves: 1, doors: 'double', drawers: 3, material: 'white18', back: true }
    },
    {
      id: 'tall', name: 'وحدة طويلة', short: 'طويلة',
      defaults: { w: 60, h: 220, d: 60, plinth: 10, shelves: 3, doors: 'double', drawers: 3, material: 'white18', back: true }
    },
    {
      id: 'dresser', name: 'دريسنج', short: 'دريسنج',
      defaults: { w: 120, h: 200, d: 55, plinth: 8, shelves: 2, doors: 'double', drawers: 3, material: 'mdf18', back: true }
    },
    {
      id: 'tv', name: 'وحدة تلفزيون', short: 'تلفزيون',
      defaults: { w: 180, h: 45, d: 40, plinth: 0, shelves: 1, doors: 'none', drawers: 3, material: 'mdf18', back: true }
    },
    {
      id: 'shelf', name: 'مكتبة / رفوف', short: 'مكتبة',
      defaults: { w: 90, h: 200, d: 35, plinth: 0, shelves: 4, doors: 'none', drawers: 3, material: 'white18', back: true }
    }
  ],

  /* ---------- 9) أشكال الأبواب ---------- */
  doorOptions: [
    { id: 'none',    name: 'بدون أبواب', doors: 0 },
    { id: 'single',  name: 'باب واحد',   doors: 1 },
    { id: 'double',  name: 'بابين',      doors: 2 },
    { id: 'drawers', name: 'أدراج',      doors: 0 },
    { id: 'glass',   name: 'شيش',        doors: 2 }
  ],

  /* ---------- 10) حدود الإدخال ---------- */
  limits: {
    w: { min: 20, max: 400 },
    h: { min: 20, max: 300 },
    d: { min: 15, max: 120 },
    plinth: { min: 0, max: 30 },
    thickness: { min: 9, max: 30 },
    shelves: { min: 0, max: 12 },
    drawers: { min: 1, max: 8 }
  },

  /* ---------- 11) كلام على الشاشة ---------- */
  text: {
    estimateNote: 'الألواح محسوبة بتقدير (توزيع القطع على اللوح القياسي مع السماح بتدوير القطعة). الرقم تقديري — الورشة ممكن تحتاج لوح زيادة أو أقل حسب اتجاه العرق وحواف القص.',
    worktopNote: 'الرخام / الكونتر العلوي مش محسوب في القايمة ولا في السعر.',
    priceNote: 'كل الأسعار تقديرية وبتتغير من ملف الإعدادات (js/config.js).',
    printTitle: 'عرض سعر وتفصيل قص',
    savedNote: 'بيتحفظ تلقائي على المتصفح'
  }
};
})(typeof window !== 'undefined' ? window : globalThis);
