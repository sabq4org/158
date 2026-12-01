// The ministry's operational-plan template for 1448 (بناء الخطة التشغيلية): its fixed text, its model rows, and how the
// first plan's data (/plan) is carried into it once. The template is written in the masculine; this school is a girls'
// school, so titles are in the feminine. Rows with `sample: true` are the template's own examples.

const GENERAL = [
  "تعزيز المهارات والقيم للطالبات",
  "تحسين نواتج التعلم لدى الطالبات",
  "تحسين البيئة المدرسية المحفزة على الإبداع والابتكار",
  "تنمية ممارسات التعليم والتعلم",
  "تطوير المشاركة المجتمعية بين المدرسة ومكونات المجتمع المحلي",
];
const DOMAINS = ["الإدارة المدرسية", "التعليم والتعلم", "نواتج التعلم", "البيئة المدرسية"];

const META = {
  n_intro: {
    text: "انطلاقًا من رؤية المملكة العربية السعودية 2030 وما توليه من عناية بالتعليم وجودته، ومن الأهداف الاستراتيجية لوزارة التعليم، تأتي الخطة التشغيلية للمدرسة لعام 1448هـ لتترجم الأهداف إلى برامج ومبادرات واضحة، محددة المسؤوليات والمدد الزمنية ومؤشرات القياس.\n"
      + "وقد بُنيت الخطة على تحليل واقع المدرسة ونتائج التقويم المدرسي واختبارات نافس والتحصيلي والقدرات، بمشاركة منسوبات المدرسة، لتكون مرجعًا للعمل خلال العام الدراسي، وأداة لمتابعة الإنجاز وقياس الأثر والتحسين المستمر.",
    sample: true,
  },
  n_vmv: {
    vision: "تحقيق تعليم شامل للجميع يعزز القيم ويضعنا في صدارة المنافسة العالمية، ويمكّن الأفراد والمؤسسات والمجتمعات من اكتساب مهارات ذات جودة عالية.",
    mission: "تقديم تعليم ذي جودة عالية بكوادر مؤهلة، معزز للقيم، متاح للجميع، ضمن بيئة آمنة ومحفزة لإعداد أفراد فاعلين في المجتمع ومساهمين في صناعة وطن رائد عالميًا.",
    values: "الجودة، الالتزام، الإبداع، روح الفريق، التعلم المستمر.",
  },
  n_moe: {
    lines: [
      "ضمان وصول التعليم للجميع.",
      "تطوير بيئة مدرسية آمنة وابتكارية.",
      "تعزيز القيم والهوية الوطنية.",
      "تحسين تجربة المستفيدين.",
      "الاستثمار في الطلاب والمدارس الأولى بالرعاية.",
      "تحسين أداء المدارس، وتعزيز شراكتها مع المجتمع.",
      "رفع كفاءة الإنفاق وتعزيز الاستدامة المالية.",
      "تطوير كفاءات الموارد البشرية وتعزيز الثقافة المؤسسية.",
      "الارتقاء بمستوى التجربة الرقمية.",
      "تعزيز الحوكمة والالتزام وإدارة المخاطر.",
    ].join("\n"),
  },
  n_sources: {
    lines: [
      "نظام التعليم في المملكة العربية السعودية",
      "الأهداف الاستراتيجية لوزارة التعليم",
      "الاستبانات – المقابلات – الملاحظات",
      "تقرير التقويم المدرسي (الذاتي / الخارجي)",
      "نتائج اختبارات نافس والتحصيلي والقدرات",
    ].join("\n"),
  },
  n_goals: { domains: DOMAINS.join("\n"), general: GENERAL.join("\n") },
  n_end: {
    text: "وفي الختام، فإن هذه الخطة ثمرة عمل تشاركي بين منسوبات المدرسة، تسعى من خلالها إلى تحقيق أهدافها وتحسين نواتج التعلم وبناء بيئة مدرسية آمنة ومحفزة. وتبقى الخطة وثيقة مرنة تُراجع وتُطوّر في ضوء نتائج المتابعة والتقويم، بما يضمن استدامة التحسين.\nنسأل الله التوفيق والسداد.",
    sample: true,
  },
  n_report: { notes: "" },
};

// The template's example detailed goals (its goal pages and its SMART example), one list per general goal.
const DETAILS = [
  [0, "تنمية الالتزام بالقيم الإسلامية لدى طالبات المدرسة بمعدل 100%", "", "100%"],
  [0, "تطوير التزام الطالبات بالممارسات الصحيحة", "", ""],
  [0, "اعتزاز الطالبات بمفاهيم وأخلاق التنوع الثقافي في المجتمع", "", ""],
  [1, "رفع مستوى تحصيل طالبات الصف الثاني ثانوي في الرياضيات بنسبة 13% بنهاية العام الدراسي 1448هـ", "55%", "68%"],
  [1, "تنمية المهارات القرائية الأساسية لدى الطالبات", "", ""],
  [1, "تحقيق طالبات المدرسة نتائج متقدمة في اختبارات القدرات", "", ""],
  [1, "رفع نسبة إتقان الطالبات لمهارات التفكير العليا من 56% إلى 65% بنهاية العام الدراسي 1448هـ", "56%", "65%"],
  [2, "رفع نسبة ممارسة الطالبات للسلوكيات الإيجابية المستهدفة من 60% إلى 85% بنهاية العام الدراسي", "60%", "85%"],
  [2, "توفير مناخ آمن للتعلم والنمو نفسيًا واجتماعيًا", "", ""],
  [2, "توفير برامج وأنشطة تربوية داعمة للسلوك الإيجابي", "", ""],
  [3, "تحسين توظيف المعلمات لاستراتيجيات تدريس متنوعة ومناسبة لاحتياجات المتعلمات بنسبة 20% بنهاية الفصل الدراسي الأول", "70%", "90%"],
  [3, "رفع نسبة تنوع استراتيجيات التدريس الداعمة لاحتياجات الطالبات من 68% إلى 75% بنهاية الفصل الدراسي الأول", "68%", "75%"],
  [4, "تعزيز العمل التعاوني والعلاقات الإيجابية في المجتمع المدرسي", "", ""],
  [4, "تعزيز مشاركة الأسرة في تعلم بناتها وتحصيلهن والتحضير لمستقبلهن", "", ""],
  [4, "تعزيز الشراكة المجتمعية لدعم التعلم والتأثير الإيجابي في المجتمع المحلي", "", ""],
];

// The committee rows of the template: job, role, and which word in the first plan's job title fills the name.
const COMMITTEE = [
  ["مديرة المدرسة", "رئيسة اللجنة", "مديرة"],
  ["وكيلة الشؤون التعليمية", "عضوة", "وكيلة"],
  ["وكيلة الشؤون المدرسية", "عضوة", "وكيلة"],
  ["وكيلة شؤون الطالبات", "عضوة", "وكيلة"],
  ["الموجهة الطلابية", "عضوة", "موجهة"],
  ["رائدة النشاط", "عضوة", "رائدة"],
  ["معلمة", "عضوة", "معلمة"],
  ["معلمة", "عضوة", "معلمة"],
  ["معلمة", "عضوة", "معلمة"],
  ["مساعدة إدارية", "مقررة اللجنة", "إدارية"],
];

// The first plan's main programs, linked to the template's general goal (index) and domain. A main program not listed
// stays unlinked for the team to choose.
const MAIN_GOAL = {
  "التحول الرقمي والابتكار الذكي": [2, "التعليم والتعلم"],
  "أتخطى صعوباتي بعزيمتي": [1, "نواتج التعلم"],
  "انطلاقة نحو التميز": [1, "نواتج التعلم"],
  "معراج المعارف": [1, "نواتج التعلم"],
  "بقلمي أصنع الفرق": [0, "التعليم والتعلم"],
  "جذور تصنع المجد": [0, "البيئة المدرسية"],
  "صحتي ومدرستي مسؤوليتي": [2, "البيئة المدرسية"],
  "جسور وقيم": [4, "الإدارة المدرسية"],
};

const digits = s => String(s ?? "").replace(/[٠-٩]/g, d => "٠١٢٣٤٥٦٧٨٩".indexOf(d));
// "الأسبوع 9 – 17" → [9, 17]; a period with no week numbers is the whole semester.
function weeks(period) {
  const n = digits(period).match(/\d+/g)?.map(Number) || [];
  if (!n.length) return [1, 17];
  return n.length > 1 ? [Math.min(n[0], n[1]), Math.max(n[0], n[1])] : [n[0], n[0]];
}

function committee(members) {
  const left = [...(members || [])];
  return COMMITTEE.map(([job, role, word]) => {
    const i = left.findIndex(m => String(m.title || "").includes(word));
    const name = i >= 0 ? left.splice(i, 1)[0].name || "" : "";
    return { job, role, name };
  });
}

function build({ info = {}, programs = [], followup = [], swot = [], committees = {} }) {
  const meta = JSON.parse(JSON.stringify(META));
  meta.n_info = {
    school: info.school || "", office: info.office || "الإدارة العامة للتعليم بمنطقة الرياض", kind: "", code: info.code || "",
    stage: info.stage || "الثانوية", shared: "", rating: "", students: info.students ?? "",
    deputies: "", admins: info.admins ?? "", teachers: info.teachers ?? "", counselors: "",
    labs: "", licensed: "", gifted: "", special: "",
    year: info.year || "1448", principal: info.principal || "", planHead: info.planHead || "",
  };
  meta.n_officer = { name: info.planHead || "", work: "رئيسة لجنة التخطيط", phone: "", email: "", executor: "", principal: info.principal || "" };

  // A program's follow-up: done only when every semester row is done; not done wins; anything else recorded is in progress.
  const statusOf = id => {
    // A semester not yet recorded keeps the program from counting as done.
    const s = followup.filter(f => f.data.program === String(id)).map(f => f.data.status || "");
    if (!s.some(Boolean)) return "";
    if (s.includes("لم يُنفّذ")) return "لم يُنفّذ";
    if (s.every(x => x === "نُفّذ")) return "نُفّذ";
    return "جارٍ التنفيذ";
  };
  const progs = programs.map(p => {
    const d = p.data, [from, to] = weeks(d.period);
    const [goal, domain] = MAIN_GOAL[d.main] || ["", ""];
    return {
      name: d.sub || "", main: d.main || "", kind: d.kind || "برنامج", domain, goal: goal === "" ? "" : String(goal + 1),
      how: d.strategies || "", who: d.target || d.participants || "", aims: d.goals || "",
      sem: d.semester || "الأول", from, to, executor: d.executor || "", support: "", outputs: "", link: d.link || "",
      status: statusOf(p.id), pct: "", reason: "",
    };
  });

  return {
    meta,
    details: DETAILS.map(([g, text, base, target]) => ({ goal: String(g + 1), text, base, target, sample: true })),
    items: {
      n_comm_admin: committee(committees.admin),
      n_comm_excel: committee(committees.excel).slice(0, 9),
      n_swot: swot.map(s => ({ type: s.data.type, text: s.data.text })),
      n_programs: progs,
    },
  };
}

module.exports = { build, GENERAL, DOMAINS };
