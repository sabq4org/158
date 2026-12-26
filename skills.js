// «تقرير المهارات» of an interactive exam (asked 2026-12-01, the user approved the proposal the same day): every item of
// an exam belongs to one skill of the chapter, so the answers stored item by item give each student's mastery of each
// skill. The teacher gets, for one class or all of them, the skills mastered and those needing remediation, the
// students in each group, the misconceptions behind the wrong answers, and a remedial plan and an enrichment plan that
// the AI drafts from the figures (no names leave the server) and she edits and approves before the PDF prints them.
const Anthropic = require("@anthropic-ai/sdk");
const crypto = require("crypto");
const { getSettings, getTeacher } = require("./settings");
const { Report } = require("./grades");

const SCHEMA = `
CREATE TABLE IF NOT EXISTS exam_plans (
  exam         TEXT NOT NULL,
  teacher_id   INTEGER NOT NULL,
  scope        TEXT NOT NULL DEFAULT '',
  plan         JSONB NOT NULL,
  source       TEXT NOT NULL,
  data_hash    TEXT,
  approved_at  TIMESTAMPTZ,
  updated_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (exam, teacher_id, scope)
);`;

// A student masters a skill at 90% of its items and needs reinforcing from 70% (the user's choice, 2026-12-01); under
// 70% she has not mastered it. A skill is «متقنة من الجميع» when every student who sat the exam masters it.
const MASTER = 90, REINFORCE = 70;
// A wrong answer is named a misconception only when this many students chose it.
const MIS_MIN = 2;
const LETTER = { m: "أ", t: "ب", p: "ج", q: "د" };

// The skill map of each exam: its skills (one per lesson of the chapter, or a part of one), and for every model of the
// exam (the main one and the صعوبات التعلم one) the items of each skill. Every item is in exactly one skill (checked below).
const range = (p, a, b) => Array.from({ length: b - a + 1 }, (_, i) => `${p}${a + i}`);
const POLY_SKILLS = [
  { k: "imag", t: "الأعداد التخيلية وقوى i", l: "3-1", dom: "الأعداد المركبة", pre: "الجذور التربيعية وقوانين الأسس",
    desc: "تبسيط الجذر التربيعي لعدد سالب، وإيجاد قوى i، وحل معادلات مثل x² + a = 0.",
    methods: ["جدول دورة قوى i (i، −1، −i، 1) واستعمال باقي القسمة على 4.", "تبسيط √−a إلى i√a قبل أي ضرب، مع مثال مضاد √−4·√−9 ≠ 6.", "بطاقات سريعة: معادلة x² + a = 0 وحلها ±i√a."] },
  { k: "cplx", t: "العمليات على الأعداد المركبة والمرافق", l: "3-1", dom: "الأعداد المركبة", pre: "جمع الحدود المتشابهة وضرب ذات الحدين",
    desc: "جمع الأعداد المركبة وضربها، وإيجاد المرافق المركب والقيمة المطلقة.",
    methods: ["تلوين الجزء الحقيقي والتخيلي بلونين قبل الجمع.", "ضرب ذات الحدين بالتوزيع ثم استبدال i² بـ −1 كخطوة مستقلة.", "مطابقة كل عدد بمرافقه في بطاقات ثنائية."] },
  { k: "quad", t: "القانون العام والمميز", l: "3-2", dom: "المعادلات التربيعية", pre: "الصيغة العامة للمعادلة التربيعية",
    desc: "حساب المميز وتحديد عدد الجذور ونوعها، وحل المعادلة بالقانون العام.",
    methods: ["جدول: إشارة المميز ← عدد الجذور ونوعها، مع مثال لكل حالة.", "كتابة a وb وc بإشاراتها قبل التعويض.", "حل معادلتين وتحقق بالتعويض في المعادلة الأصلية."] },
  { k: "ops", t: "العمليات على كثيرات الحدود", l: "3-3", dom: "كثيرات الحدود", pre: "قوانين الأسس",
    desc: "تبسيط العبارات باستعمال قوانين الأسس، وضرب كثيرات الحدود.",
    methods: ["لوحة قوانين الأسس الخمسة مع مثال ومثال مضاد لكل قانون.", "التمييز بين (xᵃ)ᵇ وxᵃ·xᵇ بمسائل متقابلة.", "فك (a + b)² بالمربع المساحي لتجنب a² + b²."] },
  { k: "div", t: "قسمة كثيرات الحدود", l: "3-4", dom: "كثيرات الحدود", pre: "القسمة الطويلة للأعداد",
    desc: "قسمة كثيرة حدود على ذات حدين بالقسمة الطويلة أو التركيبية.",
    methods: ["قاعدة القسمة التركيبية: القاسم x − r يعني r، وx + r يعني −r.", "قسمة طويلة موجهة بخطوات ملونة (اقسم، اضرب، اطرح، أنزل).", "التحقق: الناتج × القاسم + الباقي = المقسوم."] },
  { k: "func", t: "دوال كثيرات الحدود", l: "3-5", dom: "دوال كثيرات الحدود", pre: "إيجاد قيمة دالة",
    desc: "تحديد الدرجة والمعامل الرئيس، وإيجاد قيمة الدالة، وسلوك طرفي التمثيل البياني والأصفار.",
    methods: ["ترتيب الحدود تنازليًا قبل قراءة الدرجة والمعامل الرئيس.", "تمثيلات بيانية جاهزة لتصنيف سلوك الطرفين حسب الدرجة والإشارة.", "التعويض المنظم بجدول قيم."] },
  { k: "factor", t: "التحليل ونظريتا الباقي والعوامل", l: "3-6 / 3-7", dom: "كثيرات الحدود", pre: "القسمة التركيبية",
    desc: "تحليل مجموع مكعبين وثلاثيات الحدود، وإيجاد الباقي P(r)، وتحديد العوامل.",
    methods: ["ربط الباقي بـ P(r) عمليًا: احسبي بالطريقتين وقارني.", "قاعدة: P(r) = 0 يعني أن x − r عامل (انتبهي لإشارة r).", "بطاقة قوالب مجموع المكعبين والفرق بينهما."] },
  { k: "roots", t: "الجذور والأصفار", l: "3-8", dom: "كثيرات الحدود", pre: "درجة كثيرة الحدود",
    desc: "عدد جذور معادلة كثيرة الحدود في الأعداد المركبة يساوي درجتها، بما فيها المكررة.",
    methods: ["ربط الدرجة بعدد الجذور بأمثلة من الدرجة 2 و3 و4.", "التمييز بين الجذور الحقيقية والمركبة على التمثيل البياني.", "تمرين قصير: حددي الدرجة ثم عدد الجذور."] },
];
const POLY_MAIN = {
  imag: ["m1", "m2", "m5", "m7", "t1", "t2", "p1", "p2", "p10"], cplx: ["m3", "m4", "m6", "t3", "p3", "p4"], quad: ["m8", "m9", "m10", "t4", "p5"],
  ops: ["m11", "t6", "p6"], div: ["m12", "m16", "p9"], func: ["m13", "m14", "m15", "t5", "t10", "p7"], factor: ["m17", "m18", "m19", "t7", "t8", "p8"], roots: ["m20", "t9"],
};
const TRI_SKILLS = [
  { k: "classify", t: "تصنيف المثلثات", l: "3-1", dom: "الهندسة والقياس", pre: "أنواع الزوايا",
    desc: "تصنيف المثلث بحسب زواياه وبحسب أضلاعه.",
    methods: ["جدول تصنيف مزدوج (الزوايا × الأضلاع) يملؤه الصف بمثلثات مرسومة.", "قص مثلثات ورقية وفرزها في مجموعات.", "بطاقة خروج: 4 مثلثات بقياساتها وتصنيف كل منها مرتين."] },
  { k: "angles", t: "زوايا المثلث والزاوية الخارجية", l: "3-2", dom: "الهندسة والقياس", pre: "مجموع زوايا المثلث 180°",
    desc: "إيجاد قياس زاوية داخلية أو خارجية باستعمال مجموع الزوايا ونظرية الزاوية الخارجية.",
    methods: ["الزاوية المفقودة بخطوتين ثم التحقق بجمع الزوايا الثلاث.", "قص زوايا المثلث وتجميعها على خط مستقيم.", "بطاقة خروج: 3 مسائل زاوية خارجية."] },
  { k: "corr", t: "العناصر المتناظرة في المثلثات المتطابقة", l: "3-3", dom: "التطابق", pre: "تسمية المضلعات",
    desc: "تحديد الأضلاع والزوايا المتناظرة من عبارة التطابق.",
    methods: ["أسهم تربط حروف عبارة التطابق حرفًا بحرف.", "تلوين العناصر المتناظرة بالألوان نفسها في الشكلين.", "كتابة كل التطابقات الست من عبارة واحدة."] },
  { k: "sss", t: "إثبات التطابق SSS و SAS", l: "3-4", dom: "التطابق والبرهان", pre: "الزاوية المحصورة",
    desc: "إثبات تطابق مثلثين بثلاثة أضلاع أو بضلعين والزاوية المحصورة بينهما.",
    methods: ["مثال مضاد: مثلثان متشابهان غير متطابقين لدحض AAA.", "تظليل الزاوية المحصورة في كل شكل SAS.", "فرز بطاقات المعطيات حسب المسلّمة المناسبة."] },
  { k: "asa", t: "إثبات التطابق ASA و AAS", l: "3-5", dom: "التطابق والبرهان", pre: "الضلع المحصور",
    desc: "تمييز موضع الضلع المتطابق: محصور بين الزاويتين (ASA) أو غير محصور (AAS).",
    methods: ["مخطط قرار «هل الضلع بين الزاويتين؟» قبل اختيار المسلّمة.", "تلوين الضلع والزاويتين بلونين على الرسم وتسمية الحالة.", "6 تمارين تمييز متدرجة من الرسم إلى المعطيات النصية."] },
  { k: "iso", t: "المثلثات المتطابقة الضلعين والأضلاع", l: "3-6", dom: "التطابق والبرهان", pre: "خصائص المثلث",
    desc: "خصائص المثلث المتطابق الضلعين والمتطابق الأضلاع وحل المعادلات عليها.",
    methods: ["طيّ مثلث ورقي متطابق الضلعين لاكتشاف تطابق زاويتي القاعدة.", "بطاقة «إذا وفقط إذا» مع مثال في الاتجاهين.", "مسائل جبرية قصيرة: طول ضلع بدلالة x."] },
  { k: "coord", t: "المثلثات والبرهان الإحداثي", l: "3-7", dom: "الهندسة الإحداثية", pre: "المستوى الإحداثي",
    desc: "وضع المثلث في المستوى الإحداثي وكتابة برهان إحداثي.",
    methods: ["وضع رأس الزاوية القائمة عند الأصل والضلعين على المحورين.", "استعمال قانون المسافة لإثبات تطابق ضلعين.", "مقارنة وضعين للمثلث نفسه واختيار الأسهل."] },
];
const PP_SKILLS = [
  { k: "lines", t: "المستقيمات والقواطع", l: "2-1", dom: "الهندسة", pre: "المستقيم والمستوى",
    desc: "تمييز المستقيمات المتوازية والمتخالفة والقاطع وأزواج الزوايا الناتجة.",
    methods: ["نموذج غرفة الصف: حواف متوازية ومتخالفة يشير إليها الطالبات.", "رسم قاطع على مستقيمين وتسمية أزواج الزوايا بالألوان.", "بطاقات مصطلح ↔ رسم."] },
  { k: "angles", t: "الزوايا والمستقيمات المتوازية", l: "2-2", dom: "الهندسة", pre: "الزوايا المتكاملة والمتطابقة",
    desc: "علاقات الزوايا المتناظرة والمتبادلة والمتحالفة عند توازي المستقيمين وحل المعادلات عليها.",
    methods: ["جدول: نوع الزاويتين ← متطابقتان أو متكاملتان.", "مسائل جبرية: كتابة المعادلة من العلاقة ثم الحل.", "شفافية تنزلق على القاطع لإظهار تطابق الزوايا المتناظرة."] },
  { k: "slope", t: "ميل المستقيم", l: "2-3", dom: "الهندسة الإحداثية", pre: "الإحداثيات والكسور",
    desc: "حساب الميل من نقطتين، وميل المستقيم الأفقي والرأسي، وميول المستقيمات المتوازية والمتعامدة.",
    methods: ["الميل = التغير الرأسي ÷ التغير الأفقي على شبكة مربعات.", "الأفقي صفر والرأسي غير معرّف: بطاقة «صفر مقابل غير معرّف».", "المقلوب السالب للتعامد بأمثلة متدرجة."] },
  { k: "eq", t: "صيغ معادلة المستقيم", l: "2-4", dom: "الهندسة الإحداثية", pre: "الميل والمقطع",
    desc: "كتابة معادلة المستقيم بصيغة الميل والمقطع وصيغة الميل ونقطة، وقراءة الميل منها.",
    methods: ["مطابقة الصيغتين بالرموز m وb و(x₁, y₁).", "قراءة الميل والمقطع من المعادلة ثم رسم المستقيم.", "تحويل من صيغة لأخرى بخطوتين."] },
  { k: "prove", t: "إثبات توازي مستقيمين", l: "2-5", dom: "الهندسة", pre: "عكس النظريات",
    desc: "استنتاج التوازي من تطابق الزوايا أو تساوي الميول.",
    methods: ["قارني الميلين: متساويان ← متوازيان.", "عكس نظرية الزوايا المتناظرة بمثال مرسوم.", "مسألتان: هل يتقاطع المستقيمان؟"] },
  { k: "dist", t: "الأعمدة والمسافة", l: "2-6", dom: "الهندسة الإحداثية", pre: "المستقيم العمودي",
    desc: "المسافة بين نقطة ومستقيم وبين مستقيمين متوازيين.",
    methods: ["المسافة هي القطعة العمودية: قياس بالمسطرة على أقصر طريق.", "مستقيمات أفقية ورأسية أولًا ثم المائلة.", "مسائل من الحياة: أقصر طريق إلى شارع."] },
];
const PP_MAIN = {
  lines: ["m1", "t1", "p1", "p2", "p3"], angles: ["m2", "m3", "m4", "m5", "m6", "m8", "t2", "t3", "t10", "p4", "p5"],
  slope: [...range("m", 9, 14), "t4", "t5", "t6", "p6", "p7"], eq: ["m15", "m16", "m17", "t9", "p8", "p9"], prove: ["m7", "t7"], dist: ["m18", "m19", "m20", "t8", "p10"],
};
const INV_SKILLS = [
  { k: "ops", t: "العمليات على الدوال وتركيبها", l: "4-1", dom: "الدوال", pre: "إيجاد قيمة دالة",
    desc: "جمع الدوال وطرحها وضربها وقسمتها، وتركيب دالتين وإيجاد قيمة التركيب.",
    methods: ["آلة الدوال: مخرج g يدخل f، مع أسهم ملونة لترتيب التركيب.", "مثال مضاد يبين أن f ∘ g لا تساوي g ∘ f غالبًا.", "جدول قيم صغير قبل كتابة القاعدة الجبرية."] },
  { k: "inv", t: "العلاقات والدوال العكسية", l: "4-2", dom: "الدوال", pre: "الأزواج المرتبة وحل المعادلات الخطية",
    desc: "إيجاد العلاقة العكسية بتبديل الإحداثيين، وإيجاد الدالة العكسية، واختبار الخط الأفقي، والتحقق بالتركيب.",
    methods: ["خطوات ثابتة: اكتبي y، بدّلي x وy، حلّي لـ y.", "طي ورقة التمثيل حول y = x لرؤية التماثل.", "التحقق بالتركيب: f(f⁻¹(x)) = x."] },
  { k: "sqrt", t: "دوال ومتباينات الجذر التربيعي", l: "4-3", dom: "الدوال الجذرية", pre: "حل المتباينات الخطية",
    desc: "إيجاد مجال دالة الجذر التربيعي ومداها، وتمثيلها، وتحديد منطقة حل متباينة الجذر التربيعي.",
    methods: ["قاعدة: ما تحت الجذر ≥ 0 ثم حل المتباينة لإيجاد المجال.", "الإزاحة الرأسية تغيّر المدى: مثال لكل حالة.", "اختبار نقطة في المتباينة بالتعويض."] },
  { k: "nth", t: "الجذر النوني", l: "4-4", dom: "الجذور", pre: "القوى",
    desc: "إيجاد الجذور النونية الحقيقية والجذر الرئيس، واستعمال القيمة المطلقة عند التبسيط.",
    methods: ["جدول: n زوجي أو فردي × العدد موجب أو سالب.", "بطاقات القوى (2⁵ = 32، 4³ = 64…).", "متى نحتاج القيمة المطلقة: أمثلة بأعداد سالبة."] },
  { k: "rad", t: "العمليات على العبارات الجذرية", l: "4-5", dom: "الجذور", pre: "تحليل العدد إلى عوامله",
    desc: "تبسيط العبارات الجذرية، وجمع الجذور المتشابهة وطرحها، وإنطاق المقام باستعمال المرافق.",
    methods: ["البحث عن أكبر مربع كامل يقسم العدد.", "الجذور المتشابهة مثل الحدود المتشابهة: √2 + √3 ≠ √5.", "إنطاق المقام: الضرب في الجذر أو في المرافق."] },
  { k: "exp", t: "الأسس النسبية", l: "4-6", dom: "الجذور", pre: "قوانين الأسس",
    desc: "التحويل بين الصورة الأسية والصورة الجذرية، وإيجاد قيم الأسس النسبية والسالبة.",
    methods: ["المقام دليل الجذر والبسط القوة: b^(x/y) = (ʸ√b)ˣ.", "خذي الجذر أولًا ثم القوة لتصغير الأعداد.", "الأس السالب مقلوب وليس عددًا سالبًا."] },
  { k: "eqn", t: "المعادلات والمتباينات الجذرية", l: "4-7", dom: "الجذور", pre: "حل المعادلات التربيعية",
    desc: "حل المعادلات الجذرية والتحقق من الحلول الدخيلة.",
    methods: ["اعزلي الجذر ثم ربّعي الطرفين.", "التحقق إلزامي في المعادلة الأصلية لكشف الحل الدخيل.", "تمثيل الطرفين بيانيًا لرؤية عدد الحلول."] },
];
const INV_MAIN = {
  ops: ["m1", "m2", "m3", "t1", "p1"], inv: ["m4", "m5", "m6", "t2", "t3", "p2"], sqrt: ["m7", "m8", "m9", "t4", "p10"],
  nth: ["m10", "m11", "m12", "t5", "t6", "p3", "p4"], rad: ["m13", "m14", "m15", "t7", "p5", "p6"],
  exp: ["m16", "m17", "m18", "t8", "t9", "p7", "p8"], eqn: ["m19", "m20", "t10", "p9"],
};
const INV_ENRICH = [
  { title: "تحدي الدالة ومعكوسها", detail: "إيجاد معكوس دالة جذرية مثل f(x) = √(x − 2) مع تقييد المجال والمدى، والتحقق بالتركيب." },
  { title: "معادلات بجذرين", detail: "حل معادلات مثل √(x + 7) − √x = 1 والتحقق من الحلول الدخيلة." },
  { title: "النمذجة بالأسس النسبية", detail: "نمذجة زمن تأرجح البندول T = 2π√(L/9.8) وتفسير أثر مضاعفة الطول." },
  { title: "قائدات تعلم الأقران", detail: "قيادة مجموعات المعالجة في المهارة الأضعف ببطاقة تلميحات جاهزة." },
];
const INV_LD_MAP = {
  ops: ["m1", "m2", "m3", "t1"], inv: ["m4", "m5", "m6", "t2", "t3"], sqrt: ["m7", "m8", "m9", "t4"], nth: ["m10", "m11", "m12", "t5", "t6"],
  rad: ["m13", "m14", "m15", "t7"], exp: ["m16", "m17", "m18", "t8", "t9"], eqn: ["m19", "m20", "t10"],
};
const TREL_SKILLS = [
  { k: "bis", t: "المنصِّفات في المثلث", l: "4-1", dom: "الهندسة", pre: "العمود المنصِّف ومنصِّف الزاوية",
    desc: "خصائص العمود المنصِّف ومنصِّف الزاوية، ومركزا الدائرتين الخارجية والداخلية للمثلث.",
    methods: ["طي الورق لرسم الأعمدة المنصِّفة ومنصِّفات الزوايا ومشاهدة نقطة التلاقي.", "جدول: المستقيمات ← نقطة التلاقي ← خاصيتها (بعدها عن الرؤوس أو عن الأضلاع).", "مسائل جبرية قصيرة على تساوي البعدين."] },
  { k: "med", t: "القطع المتوسطة والارتفاعات", l: "4-2", dom: "الهندسة", pre: "منتصف القطعة والتعامد",
    desc: "مركز المثلث ونسبة 2 : 1 على القطعة المتوسطة، والارتفاع وملتقى الارتفاعات.",
    methods: ["قص مثلث كرتوني وموازنته على رأس قلم عند مركزه.", "شريط مقسم ثلاثة أجزاء: جزءان من الرأس وجزء من الضلع.", "التمييز بين القطعة المتوسطة والارتفاع برسم كل منهما بلون."] },
  { k: "ineq", t: "المتباينات في المثلث", l: "4-3", dom: "الهندسة", pre: "مجموع زوايا المثلث",
    desc: "متباينة الزاوية الخارجية، والزاوية الكبرى تقابل الضلع الأطول.",
    methods: ["ترتيب الأضلاع ثم الزوايا المقابلة بأسهم.", "قياس زوايا مثلثات مرسومة ومقارنتها بأطوال أضلاعها.", "مثال عددي للزاوية الخارجية مقابل الزاويتين البعيدتين."] },
  { k: "ind", t: "البرهان غير المباشر", l: "4-4", dom: "المنطق والبرهان", pre: "نفي العبارة",
    desc: "كتابة الافتراض الأول (نفي النتيجة) والوصول إلى تناقض.",
    methods: ["بطاقات نفي: > ↔ ≤ ، فردي ↔ زوجي.", "قصة «المحقق» لشرح الوصول إلى تناقض.", "خطوات البرهان الثلاث مكتوبة على بطاقة ثابتة."] },
  { k: "tri", t: "متباينة المثلث", l: "4-5", dom: "الهندسة", pre: "جمع الأعداد ومقارنتها",
    desc: "الحكم على ثلاثة أطوال، وإيجاد مدى طول الضلع الثالث.",
    methods: ["أعواد بأطوال مختلفة لمحاولة تكوين مثلث.", "قاعدة سريعة: الفرق < الضلع الثالث < المجموع.", "اختبار أصغر ضلعين فقط مقابل الأكبر."] },
  { k: "two", t: "المتباينات في مثلثين", l: "4-6", dom: "الهندسة", pre: "الزاوية المحصورة",
    desc: "نظرية الرافعة (المتباينة SAS) وعكسها (المتباينة SSS).",
    methods: ["فرجار أو ذراعان مفصليان: كلما زادت الزاوية زاد الضلع المقابل.", "تلوين الضلعين المتطابقين والزاوية المحصورة في المثلثين.", "جدول: المعطى زاوية ← نستنتج ضلعًا، والعكس."] },
];
const TREL_MAIN = {
  bis: ["m1", "m2", "m3", "m4", "t1", "t2", "p1", "p2", "p10"], med: ["m5", "m6", "m7", "m8", "t3", "t4", "p3", "p4", "p7"],
  ineq: ["m9", "m10", "m11", "t5", "t6"], ind: ["m12", "m13", "m14", "t7", "p5"], tri: ["m15", "m16", "m17", "t8", "t9", "p8", "p9"], two: ["m18", "m19", "m20", "t10", "p6"],
};
const TREL_LD_MAP = {
  bis: ["m1", "m2", "m3", "t1", "t3"], med: ["m4", "m5", "m6", "m7", "m8", "t2", "t8", "t9"], ineq: ["m9", "m10", "m11", "m12", "t4"],
  ind: ["m13", "m14", "m15", "t7"], tri: ["m16", "m17", "m18", "t5", "t6"], two: ["m19", "m20", "t10"],
};
const TREL_ENRICH = [
  { title: "مراكز المثلث الأربعة", detail: "رسم المراكز الأربعة لمثلث واحد بالبرمجية الهندسية واكتشاف أن ثلاثة منها على مستقيم واحد (مستقيم أويلر)." },
  { title: "أين نبني المستشفى؟", detail: "اختيار موقع على أبعاد متساوية من ثلاث قرى أو من ثلاثة طرق وتبرير اختيار المركز المناسب." },
  { title: "برهان غير مباشر من الحياة", detail: "كتابة برهان غير مباشر لعبارة يومية أو عددية، ثم برهان أن للمثلث زاوية منفرجة واحدة على الأكثر." },
  { title: "قائدات تعلم الأقران", detail: "قيادة مجموعات المعالجة في المهارة الأضعف ببطاقة تلميحات جاهزة." },
];
// The whole-semester exam of grade 1 (exams.js SEM1): a skill is a group of neighbouring lessons, not one lesson, so each has enough items.
const SEM1_SKILLS = [
  { k: "logic", t: "التبرير والمنطق والعبارات الشرطية", l: "1-1 / 1-4", dom: "المنطق والبرهان", pre: "قراءة العبارات الرياضية",
    desc: "الأنماط والمثال المضاد، والوصل والفصل، والعبارات الشرطية المرتبطة، وقانونا الفصل والقياس المنطقي.",
    methods: ["جدول صواب صغير للوصل والفصل بأمثلة من الحياة.", "بطاقة واحدة للعبارة وعكسها ومعكوسها ومعاكسها الإيجابي بالألوان.", "تمييز قانون الفصل من قانون القياس بأمثلة قصيرة."] },
  { k: "proof", t: "المسلّمات والبراهين", l: "1-5 / 1-8", dom: "المنطق والبرهان", pre: "حل المعادلات الخطية",
    desc: "مسلّمات النقاط والمستقيمات والمستويات، وخصائص المساواة، والعلاقات بين القطع والزوايا.",
    methods: ["ربط كل خطوة في حل معادلة باسم خاصيتها.", "نماذج من غرفة الصف للنقطة والمستقيم والمستوى.", "مسائل جبرية على جمع القطع والزوايا المتقابلة بالرأس."] },
  { k: "par", t: "الزوايا والمستقيمات المتوازية", l: "2-1 / 2-3", dom: "الهندسة", pre: "الزوايا المتكاملة والمتطابقة",
    desc: "أزواج الزوايا الناتجة عن القاطع وعلاقاتها، وإثبات توازي مستقيمين.",
    methods: ["ترقيم الزوايا الثماني وتلوين كل زوج.", "جدول: نوع الزاويتين ← متطابقتان أو متكاملتان.", "كتابة المعادلة من العلاقة ثم حلها."] },
  { k: "coord", t: "الميل ومعادلة المستقيم والمسافة", l: "2-4 / 2-6", dom: "الهندسة الإحداثية", pre: "الإحداثيات والكسور",
    desc: "حساب الميل، وميول المتوازيات والمتعامدات، وكتابة معادلة المستقيم، والمسافة بين نقطة ومستقيم.",
    methods: ["حساب الميل على شبكة مربعات قبل القانون.", "المقلوب بإشارة معاكسة للتعامد بأمثلة متدرجة.", "المستقيمات الأفقية والرأسية أولًا في مسائل المسافة."] },
  { k: "tri", t: "تصنيف المثلثات وزواياها", l: "3-1 / 3-2", dom: "الهندسة", pre: "أنواع الزوايا",
    desc: "تصنيف المثلث، ومجموع زواياه، ونظرية الزاوية الخارجية.",
    methods: ["قص زوايا المثلث وتجميعها على خط مستقيم.", "جدول تصنيف مزدوج: الزوايا × الأضلاع.", "مسألتان على الزاوية الخارجية ثم التحقق."] },
  { k: "cong", t: "تطابق المثلثات", l: "3-3 / 3-5", dom: "التطابق والبرهان", pre: "الزاوية المحصورة والضلع المحصور",
    desc: "العناصر المتناظرة، وإثبات التطابق بـ SSS و SAS و ASA و AAS.",
    methods: ["أسهم تربط حروف عبارة التطابق حرفًا بحرف.", "مخطط قرار: هل العنصر محصور؟", "فرز بطاقات المعطيات حسب الحالة المناسبة."] },
  { k: "iso", t: "المثلثات الخاصة والبرهان الإحداثي", l: "3-6 / 3-7", dom: "التطابق والبرهان", pre: "مجموع زوايا المثلث",
    desc: "خصائص المثلث المتطابق الضلعين والمتطابق الأضلاع، ووضع المثلث في المستوى الإحداثي.",
    methods: ["طي مثلث متطابق الضلعين لاكتشاف زاويتي القاعدة.", "مسائل جبرية قصيرة على الأضلاع المتطابقة.", "وضع القاعدة على المحور الأفقي واختيار الإحداثيات الأسهل."] },
  { k: "cent", t: "المنصِّفات والقطع المتوسطة والارتفاعات", l: "4-1 / 4-2", dom: "الهندسة", pre: "منتصف القطعة والتعامد",
    desc: "مراكز المثلث وخصائصها، ونسبة 2 : 1 على القطعة المتوسطة.",
    methods: ["جدول: المستقيمات ← نقطة التلاقي ← خاصيتها.", "شريط مقسم ثلاثة أجزاء للقطعة المتوسطة.", "رسم الارتفاعات في مثلث حاد وقائم ومنفرج."] },
  { k: "ineq", t: "المتباينات والبرهان غير المباشر", l: "4-3 / 4-6", dom: "الهندسة", pre: "حل المتباينات",
    desc: "متباينات المثلث والمثلثين، والافتراض الأول في البرهان غير المباشر.",
    methods: ["قاعدة سريعة: الفرق < الضلع الثالث < المجموع.", "ترتيب الأضلاع والزوايا المقابلة بأسهم.", "بطاقات نفي: > ↔ ≤ ، متوازيان ↔ غير متوازيين."] },
];
const SEM1_MAIN = {
  logic: [...range("m", 1, 6), "t1", "t2", "t3", "p2", "p3", "p4"], proof: [...range("m", 7, 10), "t4", "t5", "p1", "p5", "p6"],
  par: [...range("m", 11, 14), "t6", "t7", "t8"], coord: [...range("m", 15, 20), "t9", "t10", "p7", "p8", "p9", "p10"],
  tri: ["m21", "m22", "m23", "t11", "t12", "q1"], cong: ["m24", "m25", "m26", "t13", "t14", "q2", "q3"], iso: [...range("m", 27, 30), "t15", "q4", "q5"],
  cent: [...range("m", 31, 34), "t16", "t17", "q6", "q7", "q8"], ineq: [...range("m", 35, 40), "t18", "t19", "t20", "q9", "q10"],
};
const SEM1_LD_MAP = {
  logic: range("m", 1, 6), proof: range("m", 7, 10), par: range("m", 11, 15), coord: range("m", 16, 20), tri: range("m", 21, 24),
  cong: range("m", 25, 28), iso: ["m29", "m30"], cent: range("m", 31, 34), ineq: range("m", 35, 40),
};
const SEM1_ENRICH = [
  { title: "برهان من فصلين", detail: "إثبات توازي مستقيمين من تطابق مثلثين، ببرهان ذي عمودين يذكر مبرر كل خطوة." },
  { title: "مدينة على الشبكة", detail: "تصميم حي بشوارع متوازية ومتعامدة، وكتابة معادلة كل شارع، واختيار موقع خدمة على أبعاد متساوية من ثلاثة أماكن." },
  { title: "مراكز المثلث الأربعة", detail: "رسم المراكز الأربعة لمثلث واحد واكتشاف أن ثلاثة منها تقع على مستقيم واحد." },
  { title: "قائدات تعلم الأقران", detail: "قيادة مجموعات المعالجة في المهارة الأضعف ببطاقة تلميحات جاهزة." },
];
// The whole-semester exam of grade 2 (exams.js SEM1_G2): skills are groups of neighbouring lessons, as in SEM1_SKILLS.
const SEM1_G2_SKILLS = [
  { k: "func", t: "الأعداد الحقيقية والعلاقات والدوال", l: "1-1 / 1-3", dom: "الدوال", pre: "ترتيب العمليات والتعويض",
    desc: "تصنيف الأعداد الحقيقية وخصائصها، وتمييز الدالة، وإيجاد قيم الدوال المتعددة التعريف ودالة أكبر عدد صحيح والقيمة المطلقة.",
    methods: ["اختبار الخط الرأسي على تمثيلات جاهزة.", "تحديد الجزء المناسب من الدالة المتعددة التعريف قبل التعويض.", "خط الأعداد لإيجاد أكبر عدد صحيح للأعداد السالبة."] },
  { k: "ineq", t: "المتباينات الخطية والبرمجة الخطية", l: "1-4 / 1-6", dom: "الجبر", pre: "تمثيل المستقيم بيانيًا",
    desc: "تمثيل المتباينات وأنظمتها، وإيجاد رؤوس منطقة الحل، والقيمة العظمى والصغرى لدالة الهدف.",
    methods: ["قاعدة: مع المساواة متصل، وبدونها متقطع.", "اختبار نقطة في كل متباينة من النظام.", "جدول الرؤوس وقيمة دالة الهدف عند كل رأس."] },
  { k: "mat", t: "المصفوفات والعمليات عليها", l: "2-1 / 2-3", dom: "المصفوفات", pre: "العمليات على الأعداد الصحيحة",
    desc: "رتبة المصفوفة وعناصرها وتساويها، وجمع المصفوفات وطرحها وضربها.",
    methods: ["قراءة العنصر: الصف أولًا ثم العمود.", "كتابة الرتبتين جنبًا إلى جنب قبل الضرب.", "تلوين الصف والعمود في كل خطوة ضرب."] },
  { k: "det", t: "المحدّدات والنظير الضربي", l: "2-4 / 2-5", dom: "المصفوفات", pre: "ضرب المصفوفات",
    desc: "إيجاد قيمة المحدّدة، وقاعدة كرامر، والنظير الضربي للمصفوفة من الرتبة 2 × 2.",
    methods: ["قطر رئيس ناقص القطر الآخر مع الانتباه للإشارات.", "حساب المحدّدة أولًا لمعرفة وجود النظير الضربي.", "التحقق بضرب المصفوفة في نظيرها."] },
  { k: "cplx", t: "الأعداد المركبة والقانون العام", l: "3-1 / 3-2", dom: "الأعداد المركبة", pre: "الجذور التربيعية وضرب ذات الحدين",
    desc: "قوى i والعمليات على الأعداد المركبة، والمميز وحل المعادلة التربيعية بالقانون العام.",
    methods: ["جدول دورة قوى i وباقي القسمة على 4.", "كتابة i² = −1 خطوة مستقلة في الضرب.", "جدول: إشارة المميز ← عدد الجذور ونوعها."] },
  { k: "poly", t: "العمليات على كثيرات الحدود وقسمتها", l: "3-3 / 3-4", dom: "كثيرات الحدود", pre: "قوانين الأسس",
    desc: "تبسيط العبارات بقوانين الأسس، وضرب كثيرات الحدود وقسمتها.",
    methods: ["التمييز بين قوة القوة وضرب القوى بمسائل متقابلة.", "فك مربع المجموع بنموذج المساحة.", "التحقق من القسمة: الناتج × القاسم + الباقي."] },
  { k: "fpoly", t: "دوال كثيرات الحدود وتحليلها وأصفارها", l: "3-5 / 3-8", dom: "كثيرات الحدود", pre: "إيجاد قيمة دالة",
    desc: "الدرجة والمعامل الرئيس وسلوك الطرفين، والتحليل، ونظريتا الباقي والعوامل، وعدد الأصفار وأنواعها.",
    methods: ["ترتيب الحدود تنازليًا قبل قراءة الدرجة والمعامل.", "ربط الباقي بقيمة الدالة: حساب بالطريقتين.", "عدّ تغيرات الإشارة في قانون ديكارت."] },
  { k: "inv", t: "العمليات على الدوال والدوال العكسية", l: "4-1 / 4-2", dom: "الدوال", pre: "إيجاد قيمة دالة",
    desc: "جمع الدوال وطرحها وتركيبها، وإيجاد الدالة العكسية.",
    methods: ["آلة الدوال: مخرج g يدخل f.", "خطوات ثابتة: بدّلي x و y ثم حلّي لـ y.", "التحقق بالتركيب."] },
  { k: "root", t: "دوال الجذر والعبارات الجذرية", l: "4-3 / 4-5", dom: "الجذور", pre: "المربعات والمكعبات الكاملة",
    desc: "مجال دالة الجذر التربيعي ومداها، والجذر النوني، وتبسيط العبارات الجذرية وإنطاق المقام.",
    methods: ["ما تحت الجذر ≥ 0 لإيجاد المجال.", "أكبر مربع كامل يقسم العدد.", "إنطاق المقام بالضرب في المرافق."] },
  { k: "exp", t: "الأسس النسبية والمعادلات الجذرية", l: "4-6 / 4-7", dom: "الجذور", pre: "قوانين الأسس",
    desc: "قيم الأسس النسبية وتبسيطها، وحل المعادلات الجذرية وكشف الحل الدخيل.",
    methods: ["المقام دليل الجذر والبسط القوة.", "الأس السالب مقلوب وليس عددًا سالبًا.", "التحقق إلزامي في المعادلة الأصلية."] },
];
const SEM1_G2_MAIN = {
  func: [...range("m", 1, 6), "t1", "t2", "t3", ...range("p", 1, 4)], ineq: [...range("m", 7, 10), "t4", "t5", "p5"],
  mat: [...range("m", 11, 16), "t6", "t7", "t8", "t10", "p6", "p7", "p8", "p10"], det: [...range("m", 17, 20), "t9", "p9"],
  cplx: [...range("m", 21, 24), "t11", "t12", "q1", "q2"], poly: ["m25", "m26", "t13", "q5"], fpoly: [...range("m", 27, 30), "t14", "t15", "q3", "q4"],
  inv: ["m31", "m32", "t16", "q6", "q7"], root: [...range("m", 33, 37), "t17", "t18", "t19", "q8"], exp: ["m38", "m39", "m40", "t20", "q9", "q10"],
};
const SEM1_G2_LD_MAP = {
  func: range("m", 1, 7), ineq: range("m", 8, 10), mat: [...range("m", 11, 16), "m19"], det: ["m17", "m18", "m20"], cplx: range("m", 21, 24),
  poly: ["m25", "m26"], fpoly: range("m", 27, 30), inv: range("m", 31, 33), root: range("m", 34, 37), exp: range("m", 38, 40),
};
const SEM1_G2_ENRICH = [
  { title: "أفضل ربح لمشروع صغير", detail: "صياغة مسألة برمجة خطية من الحياة بمتغيرين، وتمثيل منطقة الحل، وتبرير القرار الأمثل." },
  { title: "تشفير بالمصفوفات", detail: "تشفير كلمة بضربها في مصفوفة 2 × 2، ثم فك التشفير باستعمال النظير الضربي." },
  { title: "صمّمي كثيرة حدود", detail: "كتابة كثيرة حدود من الدرجة الرابعة لها صفران حقيقيان وصفران مركبان معطيان، ثم التحقق بالقسمة." },
  { title: "قائدات تعلم الأقران", detail: "قيادة مجموعات المعالجة في المهارة الأضعف ببطاقة تلميحات جاهزة." },
];
const CATALOG = {
  "grade1-semester1": { skills: SEM1_SKILLS, maps: { "grade1-semester1": SEM1_MAIN, "grade1-semester1-2": SEM1_LD_MAP }, enrich: SEM1_ENRICH },
  "grade2-semester1": { skills: SEM1_G2_SKILLS, maps: { "grade2-semester1": SEM1_G2_MAIN, "grade2-semester1-2": SEM1_G2_LD_MAP }, enrich: SEM1_G2_ENRICH },
  "triangle-relations": { skills: TREL_SKILLS, maps: { "triangle-relations": TREL_MAIN, "triangle-relations-2": TREL_LD_MAP }, enrich: TREL_ENRICH },
  "inverse-radical": { skills: INV_SKILLS, maps: { "inverse-radical": INV_MAIN, "inverse-radical-2": INV_LD_MAP }, enrich: INV_ENRICH },
  "inverse-radical-b": { skills: INV_SKILLS, maps: { "inverse-radical-b": INV_MAIN, "inverse-radical-b-2": INV_LD_MAP }, enrich: INV_ENRICH },
  "inverse-radical-c": { skills: INV_SKILLS, maps: { "inverse-radical-c": INV_MAIN, "inverse-radical-c-2": INV_LD_MAP }, enrich: INV_ENRICH },
  polynomials: { skills: POLY_SKILLS, maps: {
    polynomials: POLY_MAIN,
    "polynomials-2": { imag: ["m1", "m6", "t1", "t3"], cplx: ["m3", "m10", "t6"], quad: ["m7"], ops: ["m2", "m9", "t2", "t9", "t10"], div: ["m4"],
      func: ["t8"], factor: ["m5", "m8", "t4", "t7"], roots: ["t5"] } },
    enrich: [
      { title: "تحدي القوى الكبيرة", detail: "إيجاد i^2026 ومجموع i + i² + … + i¹⁰⁰ وتبرير النمط." },
      { title: "صمّمي كثيرة حدود", detail: "كثيرة حدود من الدرجة الرابعة لها صفران حقيقيان وصفران مركبان معطيان، ثم تحقق بالقسمة التركيبية." },
      { title: "النمذجة بالمنحنيات", detail: "نمذجة مسار نافورة أو جسر بدالة تربيعية أو تكعيبية وتفسير الأصفار في السياق." },
      { title: "قائدات تعلم الأقران", detail: "قيادة مجموعات المعالجة في المهارة الأضعف ببطاقة تلميحات جاهزة." },
    ] },
  "polynomials-b": { skills: POLY_SKILLS, maps: { "polynomials-b": POLY_MAIN }, enrich: null },
  "congruent-triangles": { skills: TRI_SKILLS, maps: {
    "congruent-triangles": { classify: ["m1", "m2", "m3", "m4", "t2", "t6", "p1", "p2", "p3", "p4"], angles: ["m5", "m6", "m7", "t1", "t8", "t9", "p9"],
      corr: ["m9", "m10", "t7"], sss: ["m11", "m12", "m13", "t3", "p6", "p7"], asa: ["m14", "m15", "m20", "p5", "p8"],
      iso: ["m8", "m16", "m17", "m18", "t4", "t5", "t10"], coord: ["m19", "p10"] },
    "congruent-triangles-2": { classify: ["m1", "m2", "t4", "t6"], angles: ["m3", "m4", "t3", "t5"], corr: ["t1"], sss: ["m5", "m6", "t2"],
      asa: ["m7", "t7", "t8"], iso: ["m8", "m9", "t9", "t10"], coord: ["m10"] } },
    enrich: [
      { title: "برهان في شكل مركّب", detail: "مثلثان متداخلان يشتركان في ضلع: برهان ذو عمودين للتطابق، ثم استنتاج بالعناصر المتناظرة." },
      { title: "مشروع هندسة السدو", detail: "تحليل نقشة سدو وتسمية مثلثاتها المتطابقة وإثبات تطابقها إحداثيًا." },
      { title: "البرهان الإحداثي المتقدم", detail: "إثبات أن القطعة الواصلة بين منتصفي ضلعين في مثلث توازي الضلع الثالث وطولها نصفه." },
      { title: "قائدات تعلم الأقران", detail: "قيادة مجموعات المعالجة في المهارة الأضعف ببطاقة تلميحات جاهزة." },
    ] },
  "parallel-perpendicular": { skills: PP_SKILLS, maps: { "parallel-perpendicular": PP_MAIN, "parallel-perpendicular-2": PP_MAIN },
    enrich: [
      { title: "مدينة على الشبكة", detail: "تصميم مخطط حي بشوارع متوازية ومتعامدة وكتابة معادلة كل شارع والتحقق بالميول." },
      { title: "أقصر طريق", detail: "إيجاد المسافة بين نقطة ومستقيم مائل بإيجاد المستقيم العمودي ونقطة التقاطع." },
      { title: "برهان التوازي", detail: "كتابة برهان ذي عمودين لتوازي مستقيمين من معطيات زوايا." },
      { title: "قائدات تعلم الأقران", detail: "قيادة مجموعات المعالجة في المهارة الأضعف ببطاقة تلميحات جاهزة." },
    ] },
};
CATALOG["polynomials-b"].enrich = CATALOG.polynomials.enrich;

// Each mapped model must put every one of its items in exactly one skill of its exam, and nothing else.
function check(EXAMS) {
  const byKey = Object.fromEntries(EXAMS.map(e => [e.key, e]));
  for (const [main, c] of Object.entries(CATALOG)) {
    if (!byKey[main]) throw new Error(`skills: no exam ${main}`);
    const keys = new Set(c.skills.map(s => s.k));
    for (const [model, map] of Object.entries(c.maps)) {
      const ex = byKey[model];
      if (!ex || (model !== main && ex.parent !== main)) throw new Error(`skills: ${model} is not a model of ${main}`);
      const seen = new Map();
      for (const [k, ids] of Object.entries(map)) {
        if (!keys.has(k)) throw new Error(`skills: ${model} maps unknown skill ${k}`);
        for (const id of ids) {
          if (!ex.byId[id]) throw new Error(`skills: ${model} has no item ${id}`);
          if (seen.has(id)) throw new Error(`skills: ${model} item ${id} is in ${seen.get(id)} and ${k}`);
          seen.set(id, k);
        }
      }
      const missing = ex.items.filter(i => !seen.has(i.id)).map(i => i.id);
      if (missing.length) throw new Error(`skills: ${model} items without a skill: ${missing.join(", ")}`);
    }
    for (const ex of EXAMS.filter(e => e.parent === main)) if (!c.maps[ex.key]) throw new Error(`skills: ${ex.key} has no skill map`);
  }
}

const labelOf = id => LETTER[id[0]] + id.slice(1);
const round1 = n => Math.round(n * 10) / 10;
const statusOf = p => (p >= MASTER ? "mastered" : p >= REINFORCE ? "reinforce" : "weak");
// The text of an answer for the misconception lines, with the exam's own maths marks ({e:…}) kept for the page to draw.
function answerText(ex, it, v) {
  if (it.type === "mcq") return it.options[v];
  if (it.type === "tf") return v ? "صح" : "خطأ";
  const c = ex.sections.find(s => s.key === it.section).choices.find(x => x[0] === v);
  return c ? `${c[0]}) ${c[1]}` : String(v);
}

// The report from the handed-in attempts. rows: { national_id, name, class, exam (model key), answers, score }.
function build(c, byKey, main, rows) {
  const students = rows.map(r => {
    const ex = byKey[r.exam], map = c.maps[r.exam];
    const skills = {};
    for (const s of c.skills) {
      const ids = map[s.k] || [];
      if (!ids.length) continue;
      const right = ids.filter(id => r.answers?.[id] === ex.byId[id].answer).length;
      skills[s.k] = Math.round((100 * right) / ids.length);
    }
    return { id: r.national_id, name: r.name, class: r.class, score: Number(r.score), total: ex.total, pct: Math.round((100 * Number(r.score)) / ex.total), skills };
  });
  const skills = c.skills.map(s => {
    const had = students.filter(st => st.skills[s.k] != null);
    const avg = had.length ? round1(had.reduce((a, st) => a + st.skills[s.k], 0) / had.length) : null;
    const group = g => had.filter(st => statusOf(st.skills[s.k]) === g).map(st => ({ id: st.id, name: st.name, pct: st.skills[s.k] })).sort((a, b) => a.pct - b.pct);
    const reinforce = group("reinforce"), weak = group("weak");
    const status = !had.length ? "none" : weak.length ? "weak" : reinforce.length ? "reinforce" : "mastered";
    return { k: s.k, t: s.t, l: s.l, dom: s.dom, pre: s.pre, desc: s.desc, methods: s.methods, items: (c.maps[main.key][s.k] || []).map(labelOf),
      n: (c.maps[main.key][s.k] || []).length, avg, status, mastered: had.length - reinforce.length - weak.length, reinforce, weak };
  });
  // The same wrong answer chosen by MIS_MIN students or more, per model and item.
  const mis = [];
  for (const model of Object.keys(c.maps)) {
    const ex = byKey[model], list = rows.filter(r => r.exam === model);
    for (const it of ex.items) {
      const count = new Map();
      for (const r of list) {
        const v = r.answers?.[it.id];
        if (v === undefined || v === it.answer) continue;
        const key = JSON.stringify(v);
        count.set(key, (count.get(key) || 0) + 1);
      }
      for (const [key, n] of count) {
        if (n < MIS_MIN) continue;
        const skill = Object.entries(c.maps[model]).find(([, ids]) => ids.includes(it.id))[0];
        mis.push({ skill, item: labelOf(it.id), ld: model !== main.key, type: it.type, q: it.q, chosen: answerText(ex, it, JSON.parse(key)), right: answerText(ex, it, it.answer), count: n });
      }
    }
  }
  mis.sort((a, b) => b.count - a.count);
  const sat = students.length;
  const avgPct = sat ? round1(students.reduce((a, s) => a + s.pct, 0) / sat) : null;
  const need = s => c.skills.filter(k => s.skills[k.k] != null && s.skills[k.k] < MASTER).length;
  const enrich = students.filter(s => need(s) === 0).map(s => ({ id: s.id, name: s.name }));
  const follow = students.filter(s => need(s) > 0).map(s => ({ id: s.id, name: s.name, class: s.class, score: s.score, total: s.total,
    skills: c.skills.filter(k => s.skills[k.k] != null && s.skills[k.k] < MASTER).map(k => k.k) })).sort((a, b) => a.score / a.total - b.score / b.total);
  return { sat, avgPct, avgScore: sat ? round1(students.reduce((a, s) => a + s.score, 0) / sat) : null, skills, students, misconceptions: mis.slice(0, 8), enrich, follow };
}

// The aggregates the AI sees: skills, figures and misconceptions, never a name or an ID.
function aiInput(main, rep, cls) {
  return {
    exam: main.title, subject: main.subject, grade: Report.GRADES[main.grade - 1], scope: cls ? Report.classLabel(cls) : "جميع الفصول",
    students: rep.sat, average_percent: rep.avgPct, thresholds: { mastered: MASTER, reinforce: REINFORCE },
    skills: rep.skills.map(s => ({ key: s.k, title: s.t, lesson: s.l, prerequisite: s.pre, description: s.desc, items: s.n, average: s.avg,
      mastered: s.mastered, needs_reinforcement: s.reinforce.length, not_mastered: s.weak.length })),
    misconceptions: rep.misconceptions.map(m => ({ skill: m.skill, item: m.item, question: m.q, chosen_wrong_answer: m.chosen, correct_answer: m.right, students: m.count })),
    enrichment_students: rep.enrich.length,
  };
}
const hashOf = v => crypto.createHash("sha256").update(JSON.stringify(v)).digest("hex").slice(0, 16);

// The plan without the AI: the catalog's methods for each skill needing work, and its enrichment ideas.
function defaultPlan(c, rep) {
  const need = rep.skills.filter(s => s.status === "weak" || s.status === "reinforce").sort((a, b) => a.avg - b.avg);
  const weakest = need[0];
  return {
    summary: !rep.sat ? "" : `متوسط الإتقان ${rep.avgPct}٪ لـ ${rep.sat} طالبة. ${rep.enrich.length} طالبة أتقنّ جميع المهارات، و${rep.follow.length} يحتجن متابعة في ${need.length} من ${rep.skills.length} مهارات${weakest ? `، أضعفها «${weakest.t}» بمتوسط ${weakest.avg}٪` : ""}.`,
    remedial: need.slice(0, 4).map((s, i) => ({ skill: s.k, session: `الحصة ${Math.floor(i / 2) + 1}`, minutes: 15, title: s.t, detail: s.methods.join(" ") })),
    recheck: need.length ? "بعد أسبوع: اختبار قصير من 5 إلى 6 فقرات في المهارات نفسها للطالبات اللاتي يحتجن تعزيزًا." : "",
    enrich: c.enrich || [],
  };
}

const PLAN_SCHEMA = {
  type: "object", additionalProperties: false, required: ["summary", "remedial", "recheck", "enrich"],
  properties: {
    summary: { type: "string" },
    remedial: { type: "array", items: { type: "object", additionalProperties: false, required: ["skill", "session", "minutes", "title", "detail"],
      properties: { skill: { type: "string" }, session: { type: "string" }, minutes: { type: "integer" }, title: { type: "string" }, detail: { type: "string" } } } },
    recheck: { type: "string" },
    enrich: { type: "array", items: { type: "object", additionalProperties: false, required: ["title", "detail"], properties: { title: { type: "string" }, detail: { type: "string" } } } },
  },
};
const SYSTEM = `أنتِ مشرفة تربوية خبيرة في تدريس الرياضيات للمرحلة الثانوية في المملكة العربية السعودية (طالبات).
تصلك نتائج اختبار مجمّعة بالمهارات (بدون أسماء)، والأخطاء الشائعة التي اختارتها الطالبات. اكتبي بالعربية الفصحى المبسطة:
- summary: ملخص أداء من 2 إلى 3 جمل، يذكر المتوسط والمهارات المتقنة وأضعف مهارة والخطأ الشائع الأبرز إن وجد. لا تخترعي أرقامًا غير الموجودة.
- remedial: خطة علاجية لأسبوع واحد من 2 إلى 5 خطوات، فقط للمهارات التي فيها طالبات «needs_reinforcement» أو «not_mastered»، الأضعف أولًا. لكل خطوة: skill (مفتاح المهارة كما هو)، session (مثل «الحصة 1»)، minutes (5 إلى 25)، title قصير، detail جملة أو جملتان عن نشاط عملي محدد يعالج الخطأ الشائع إن وجد.
- recheck: جملة عن إعادة القياس بعد أسبوع (اختبار قصير للطالبات المحتاجات فقط)، أو نص فارغ إذا ما فيه مهارات تحتاج معالجة.
- enrich: من 3 إلى 4 أنشطة إثرائية للطالبات المتقنات لجميع المهارات، مرتبطة بمحتوى الاختبار وبالبيئة السعودية عند المناسبة، وأحدها قيادة الأقران في المعالجة.
اكتبي الرموز الرياضية كما هي (مثل ASA و x² و i). لا تذكري أي اسم طالبة.`;

const LIMIT = new Map(); // teacher → generation times in the last hour
async function generate(input) {
  const client = new Anthropic({ timeout: 90_000, maxRetries: 1 });
  const res = await client.beta.messages.create({
    model: "claude-opus-5-5",
    max_tokens: 8000,
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
    output_config: { effort: "medium", format: { type: "json_schema", schema: PLAN_SCHEMA } },
    system: SYSTEM,
    messages: [{ role: "user", content: JSON.stringify(input) }],
  });
  if (res.stop_reason === "refusal") throw Object.assign(new Error("refusal"), { user: "ما قدر الذكاء الاصطناعي يكتب الخطة هالمرة. جربي مرة ثانية أو اكتبيها يدويًا." });
  const text = res.content.filter(b => b.type === "text").map(b => b.text).join("");
  return JSON.parse(text);
}
// Only what the plan may hold, and skills of this exam.
function cleanPlan(c, p) {
  const str = (v, n) => String(v ?? "").trim().slice(0, n);
  const keys = new Set(c.skills.map(s => s.k));
  return {
    summary: str(p?.summary, 1200),
    remedial: (Array.isArray(p?.remedial) ? p.remedial : []).slice(0, 8).map(r => ({ skill: keys.has(r?.skill) ? r.skill : "", session: str(r?.session, 40),
      minutes: Math.max(0, Math.min(90, parseInt(r?.minutes, 10) || 0)), title: str(r?.title, 120), detail: str(r?.detail, 600) })).filter(r => r.title || r.detail),
    recheck: str(p?.recheck, 400),
    enrich: (Array.isArray(p?.enrich) ? p.enrich : []).slice(0, 6).map(e => ({ title: str(e?.title, 120), detail: str(e?.detail, 600) })).filter(e => e.title || e.detail),
  };
}

function mountPanel(router, pool, { EXAMS, panelExams, closeExpired }) {
  check(EXAMS);
  const byKey = Object.fromEntries(EXAMS.map(e => [e.key, e]));
  const pick = (req, res) => {
    if (req.role !== "teacher") { res.status(403).json({ error: "forbidden", errors: ["تقرير المهارات تشوفه المعلمة صاحبة الاختبار فقط"] }); return null; }
    const ex = panelExams(req.role, req.login, getSettingsSubject(req)).find(e => e.key === req.params.exam);
    const main = ex && (byKey[ex.parent] || ex);
    if (!main || !CATALOG[main.key]) { res.status(404).json({ error: "not_found" }); return null; }
    return main;
  };
  const getSettingsSubject = req => getTeacher(req.tid)?.subject;
  const scopeOf = req => String(req.query.class ?? req.body?.class ?? "").slice(0, 80);

  async function reportOf(req, main) {
    const c = CATALOG[main.key], models = Object.keys(c.maps);
    for (const m of models) await closeExpired(pool, byKey[m]);
    const cls = scopeOf(req);
    const { rows } = await pool.query(
      `SELECT a.exam, a.national_id, a.answers, a.score, s.name, s.class FROM exam_attempts a
       JOIN students s ON s.national_id = a.national_id AND s.teacher_id = $1
       WHERE a.exam = ANY($2) AND a.submitted_at IS NOT NULL ${cls ? "AND s.class = $3" : ""} ORDER BY s.name`,
      cls ? [req.tid, models, cls] : [req.tid, models]);
    // A student who sat both models (a retake after the flag changed) counts once, with her main-model attempt.
    const seen = new Set(), list = [];
    for (const r of rows.sort((a, b) => (a.exam === main.key ? 0 : 1) - (b.exam === main.key ? 0 : 1))) if (!seen.has(r.national_id)) { seen.add(r.national_id); list.push(r); }
    const all = await pool.query(`SELECT DISTINCT s.class FROM exam_attempts a JOIN students s ON s.national_id = a.national_id AND s.teacher_id = $1
      WHERE a.exam = ANY($2) AND a.submitted_at IS NOT NULL AND s.class IS NOT NULL ORDER BY 1`, [req.tid, models]);
    const rep = build(c, byKey, main, list);
    return { c, cls, rep, classes: all.rows.map(r => r.class) };
  }

  router.get("/exams/:exam/skills", async (req, res) => {
    const main = pick(req, res);
    if (!main) return;
    const { c, cls, rep, classes } = await reportOf(req, main);
    const hash = hashOf(aiInput(main, rep, cls));
    const saved = (await pool.query("SELECT plan, source, data_hash, approved_at, updated_at FROM exam_plans WHERE exam = $1 AND teacher_id = $2 AND scope = $3",
      [main.key, req.tid, cls])).rows[0];
    const s = getSettings(req.tid);
    res.json({
      exam: { key: main.key, title: main.title, subject: main.subject, grade: main.grade, gradeLabel: Report.GRADES[main.grade - 1], semester: main.semester, total: main.total, count: main.items.length },
      teacher: s.teacher_name, principal: s.principal_name, scope: cls, hash, classes, thresholds: { master: MASTER, reinforce: REINFORCE },
      ai: !!(process.env.ANTHROPIC_API_KEY || process.env.ANTHROPIC_AUTH_TOKEN),
      ...rep,
      plan: saved ? { ...saved.plan, source: saved.source, stale: saved.data_hash !== hash, approved: !!saved.approved_at, updatedAt: saved.updated_at }
        : { ...defaultPlan(c, rep), source: "default", stale: false, approved: false },
    });
  });

  router.post("/exams/:exam/plan/generate", async (req, res) => {
    const main = pick(req, res);
    if (!main) return;
    if (!process.env.ANTHROPIC_API_KEY && !process.env.ANTHROPIC_AUTH_TOKEN)
      return res.status(400).json({ error: "no_ai", errors: ["الذكاء الاصطناعي غير مفعّل في الموقع بعد. تقدرين تستعملين الخطة الجاهزة وتعدّلينها."] });
    const now = Date.now(), times = (LIMIT.get(req.tid) || []).filter(t => now - t < 3600_000);
    if (times.length >= 15) return res.status(429).json({ error: "limited", errors: ["وصلتي حد التوليد لهالساعة. جربي بعد شوي."] });
    LIMIT.set(req.tid, [...times, now]);
    const { c, cls, rep } = await reportOf(req, main);
    if (!rep.sat) return res.status(400).json({ error: "empty", errors: ["ما فيه طالبات سلّمن الاختبار بعد."] });
    const input = aiInput(main, rep, cls);
    let plan;
    try { plan = cleanPlan(c, await generate(input)); }
    catch (err) {
      console.error("skills plan:", err.message);
      return res.status(502).json({ error: "ai_failed", errors: [err.user || "تعذّر توليد الخطة الحين. جربي بعد دقيقة."] });
    }
    await pool.query(`INSERT INTO exam_plans (exam, teacher_id, scope, plan, source, data_hash, approved_at, updated_at) VALUES ($1, $2, $3, $4, 'ai', $5, NULL, now())
      ON CONFLICT (exam, teacher_id, scope) DO UPDATE SET plan = EXCLUDED.plan, source = 'ai', data_hash = EXCLUDED.data_hash, approved_at = NULL, updated_at = now()`,
      [main.key, req.tid, cls, JSON.stringify(plan), hashOf(input)]);
    res.json({ ok: true, plan: { ...plan, source: "ai", stale: false, approved: false } });
  });

  // The teacher's own edit, approval, or both. Approving keeps the figures it was made on, so a later change shows.
  router.put("/exams/:exam/plan", async (req, res) => {
    const main = pick(req, res);
    if (!main) return;
    const { c, cls, rep } = await reportOf(req, main);
    const plan = cleanPlan(c, req.body?.plan);
    const prev = (await pool.query("SELECT source, data_hash FROM exam_plans WHERE exam = $1 AND teacher_id = $2 AND scope = $3", [main.key, req.tid, cls])).rows[0];
    const source = req.body?.edited ? "edited" : prev?.source || "default";
    // An edit is the teacher's reading of today's results. An approval alone keeps the results the plan was made on, so a
    // plan made before newer submissions still shows as out of date. The library plan is computed from today's results.
    const now = hashOf(aiInput(main, rep, cls));
    // basis: the results the teacher's screen was showing (the GET's hash), when it still parses.
    const basis = /^[0-9a-f]{16}$/.test(req.body?.basis || "") ? req.body.basis : now;
    const hash = req.body?.edited || !prev ? basis : prev.data_hash;
    await pool.query(`INSERT INTO exam_plans (exam, teacher_id, scope, plan, source, data_hash, approved_at, updated_at) VALUES ($1, $2, $3, $4, $5, $6, $7, now())
      ON CONFLICT (exam, teacher_id, scope) DO UPDATE SET plan = EXCLUDED.plan, source = EXCLUDED.source, data_hash = EXCLUDED.data_hash, approved_at = EXCLUDED.approved_at, updated_at = now()`,
      [main.key, req.tid, cls, JSON.stringify(plan), source, hash, req.body?.approved ? new Date() : null]);
    res.json({ ok: true, plan: { ...plan, source, stale: hash !== now, approved: !!req.body?.approved } });
  });
}

module.exports = { SCHEMA, CATALOG, MASTER, REINFORCE, check, build, defaultPlan, aiInput, cleanPlan, mountPanel };
