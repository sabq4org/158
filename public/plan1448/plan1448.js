// The operational plan on the ministry's new 1448 template. The sidebar is the template's table of contents (14 parts);
// the data lives in the same tables as /plan under sections named n_*: read once from /api/admin/plan, kept in `S`,
// and each change goes to the server and updates `S` in place. Programs are the heart: the projects matrix, the
// timeline and follow-up forms 3, 5 and 6 are all computed from them.
(() => {
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const API = "/api/admin";

  // ---------- State ----------
  const S = { meta: {}, items: [], files: [], role: null };
  const RO = () => S.role === "viewer";
  const items = sec => S.items.filter(i => i.section === sec).sort((a, b) => a.sort - b.sort || a.id - b.id);
  const meta = sec => S.meta[sec] || {};
  const lines = t => String(t || "").split("\n").map(x => x.trim()).filter(Boolean);
  const general = () => lines(meta("n_goals").general);
  const domains = () => lines(meta("n_goals").domains);
  const details = () => items("n_detail");
  const progs = () => items("n_programs");
  const byId = id => S.items.find(i => i.id === Number(id));
  const detailOf = p => (p.data.detail ? byId(p.data.detail) : null);
  const goalOf = p => String(detailOf(p)?.data.goal || p.data.goal || "");
  const num = v => { const n = Number(String(v ?? "").replace(/[٠-٩]/g, d => "٠١٢٣٤٥٦٧٨٩".indexOf(d))); return Number.isFinite(n) && n > 0 ? n : 0; };
  const WEEKS = () => Math.min(20, Math.max(14, ...progs().map(p => num(p.data.to))));

  const STATUS = { "نُفّذ": "ok", "جارٍ التنفيذ": "mid", "تأجّل": "post", "لم يُنفّذ": "no" };
  const statusPill = s => `<span class="status ${STATUS[s] || "none"}">${esc(s || "لم تُحدَّد")}</span>`;
  const NOTDONE = p => p.data.status === "لم يُنفّذ" || p.data.status === "تأجّل";
  const pctOf = p => (p.data.status === "نُفّذ" ? 100 : p.data.pct !== "" && p.data.pct != null ? num(p.data.pct) : p.data.status === "لم يُنفّذ" ? 0 : null);
  const period = p => `الفصل ${p.data.sem || "—"}${p.data.from ? ` · من الأسبوع ${num(p.data.from)} إلى ${num(p.data.to) || num(p.data.from)}` : ""}`;
  const tag = k => ({ fix: '<span class="tag fix">محتوى ثابت من الوزارة</span>', fill: '<span class="tag fill">تعبئة المدرسة</span>',
    calc: '<span class="tag calc">يُحسب تلقائيًا</span>', sample: '<span class="tag sample">نموذج من القالب، عدّليه</span>' }[k]);

  async function api(path, opts = {}) {
    const r = await fetch(API + path, { credentials: "same-origin", ...opts, headers: { ...(opts.body ? { "Content-Type": "application/json" } : {}) } });
    if (r.status === 401) { showLogin(); throw new Error("unauthorized"); }
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(j.errors?.[0] || "تعذّر الحفظ، حاولي مرة ثانية");
    return j;
  }
  const json = (method, body) => ({ method, body: JSON.stringify(body) });
  function toast(msg) {
    const t = $("#toast");
    t.textContent = msg; t.classList.add("on");
    clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove("on"), 2400);
  }

  // ---------- Fields of each kind of row (the add/edit dialog) ----------
  const opts = list => list.map(v => (Array.isArray(v) ? v : [v, v]));
  const goalOpts = () => [["", "—"], ...general().map((g, i) => [String(i + 1), `الهدف ${i + 1}: ${g}`])];
  const detailOpts = () => [["", "— بدون هدف تفصيلي —"], ...details().map(d => [String(d.id), `هـ${d.data.goal}: ${d.data.text}`])];
  const committeeFields = [{ k: "job", l: "الوظيفة" }, { k: "role", l: "العمل المكلف به", list: ["رئيسة اللجنة", "نائبة الرئيسة", "عضوة", "مقررة اللجنة"] }, { k: "name", l: "الاسم", full: true }];
  const FIELDS = {
    n_comm_admin: committeeFields,
    n_comm_excel: committeeFields,
    n_detail: [{ k: "goal", l: "الهدف العام", sel: goalOpts, full: true, req: true }, { k: "text", l: "الهدف التفصيلي (ذكي: محدد وقابل للقياس ومحدد بزمن)", t: "textarea", full: true, req: true },
      { k: "base", l: "خط الأساس", ph: "مثال: 55%" }, { k: "target", l: "المستهدف", ph: "مثال: 68%" }],
    n_swot: [{ k: "type", l: "النوع", sel: () => opts([["قوة", "نقاط القوة"], ["ضعف", "نقاط الضعف"], ["فرصة", "الفرص"], ["تهديد", "التحديات"]]), req: true }, { k: "text", l: "البند", t: "textarea", full: true, req: true }],
    n_programs: [
      { k: "name", l: "اسم البرنامج / النشاط", full: true, req: true },
      { k: "main", l: "البرنامج الرئيسي (المحور)", list: () => [...new Set(progs().map(p => p.data.main).filter(Boolean))] },
      { k: "kind", l: "النوع", sel: () => opts(["برنامج", "مبادرة", "مشروع", "نشاط"]) },
      { k: "domain", l: "المجال", sel: () => opts(["", ...domains()]) },
      { k: "goal", l: "الهدف العام", sel: goalOpts },
      { k: "detail", l: "الهدف التفصيلي (منه يأتي خط الأساس والمستهدف)", sel: detailOpts, full: true },
      { k: "how", l: "الأسلوب", ph: "ورش، اختبارات، برامج علاجية…" }, { k: "who", l: "المستهدفون" },
      { k: "sem", l: "الفصل الدراسي", sel: () => opts(["الأول", "الثاني", "الفصلان"]) },
      { k: "from", l: "من الأسبوع", t: "number" }, { k: "to", l: "إلى الأسبوع", t: "number" },
      { k: "executor", l: "المنفذ", full: true }, { k: "support", l: "الجهة الداعمة" }, { k: "outputs", l: "المخرجات" },
      { k: "aims", l: "أهداف البرنامج", t: "textarea", full: true },
      { k: "link", l: "رابط الشواهد (اختياري)", ph: "https://drive.google.com/…", full: true, ltr: true },
    ],
    follow: [{ k: "status", l: "مدى التنفيذ", sel: () => opts([["", "لم تُحدَّد"], ...Object.keys(STATUS)]) }, { k: "pct", l: "نسبة المنفذ %", t: "number" },
      { k: "reason", l: "أسباب عدم التنفيذ أو التأجيل", t: "textarea", full: true }, { k: "indicator", l: "مؤشرات أداء تحقق الهدف", t: "textarea", full: true }],
    notdone: [{ k: "followDate", l: "تاريخ متابعة التنفيذ" }, { k: "justification", l: "مبررات عدم التنفيذ", t: "textarea", full: true },
      { k: "askDate", l: "تاريخ الاستفسار" }, { k: "askType", l: "نوع الاستفسار", sel: () => opts(["", "شفوي", "كتابي"]) },
      { k: "action", l: "الإجراء المتخذ من مسؤولة متابعة التنفيذ", t: "textarea", full: true }, { k: "actionDate", l: "تاريخ اتخاذ الإجراء" }],
    n_meet: [{ k: "follower", l: "مسؤولة متابعة تنفيذ البرامج" }, { k: "executor", l: "مسؤولة تنفيذ البرامج" }, { k: "date", l: "التاريخ", ph: "مثال: 12 / 5 / 1448هـ" },
      { k: "count", l: "عدد البرامج غير المنفذة", t: "number" }, { k: "reasons", l: "أسباب عدم التنفيذ (كل سبب في سطر)", t: "textarea", full: true }],
    n_dev: [{ k: "meeting", l: "الاجتماع", sel: () => opts([["1", "اجتماع (1)"], ["2", "اجتماع (2)"]]) }, { k: "program", l: "البرنامج", sel: () => progs().map(p => [String(p.id), p.data.name]), req: true },
      { k: "from", l: "فترة التنفيذ: من" }, { k: "to", l: "إلى" }, { k: "owner", l: "المسؤولة عن التنفيذ", full: true }],
  };
  const META_FIELDS = {
    n_vmv: [{ k: "vision", l: "الرؤية", t: "textarea", full: true }, { k: "mission", l: "الرسالة", t: "textarea", full: true }, { k: "values", l: "القيم", t: "textarea", full: true }],
    n_moe: [{ k: "lines", l: "الأهداف (كل هدف في سطر)", t: "textarea", rows: 12, full: true }],
    n_sources: [{ k: "lines", l: "المصادر (كل مصدر في سطر)", t: "textarea", rows: 7, full: true }],
    n_goals: [{ k: "domains", l: "مجالات الخطة (كل مجال في سطر)", t: "textarea", rows: 5, full: true }],
  };
  const INFO = [["school", "اسم المدرسة"], ["office", "إدارة التعليم"], ["kind", "نوع الدراسة"], ["code", "الرقم الوزاري"], ["stage", "المرحلة الدراسية"], ["shared", "مستقلة / مشتركة"],
    ["rating", "الأداء العام في التقويم المدرسي"], ["students", "عدد الطالبات"], ["deputies", "عدد الوكيلات بالمدرسة"], ["admins", "عدد شاغلات الوظائف الإدارية"],
    ["teachers", "عدد شاغلات الوظائف التعليمية"], ["counselors", "عدد الموجهات الطلابيات"], ["labs", "عدد محضرات المختبرات"], ["licensed", "عدد المعلمات المرخصات"],
    ["gifted", "عدد الطالبات الموهوبات"], ["special", "عدد طالبات التربية الخاصة"]];
  const COVER = [["year", "العام الدراسي (هـ)"], ["principal", "مديرة المدرسة"], ["planHead", "رئيسة لجنة التخطيط"]];
  const OFFICER = [["name", "اسم مسؤولة المتابعة"], ["work", "جهة العمل"], ["phone", "رقم الجوال"], ["email", "البريد الإلكتروني"], ["executor", "المسؤولة عن تنفيذ البرنامج"], ["principal", "تعتمد مديرة المدرسة"]];

  // ---------- Small builders ----------
  const acts = (id, { move = true, edit = "edit" } = {}) => `<span class="acts">
    <button type="button" class="icon" data-act="${edit}" data-id="${id}" title="تعديل" aria-label="تعديل">✎</button>
    ${move ? `<button type="button" class="icon" data-act="up" data-id="${id}" title="لأعلى" aria-label="لأعلى">▲</button><button type="button" class="icon" data-act="down" data-id="${id}" title="لأسفل" aria-label="لأسفل">▼</button>` : ""}
    <button type="button" class="icon del" data-act="del" data-id="${id}" title="حذف" aria-label="حذف">🗑</button></span>`;
  const addBtn = (sec, label, preset) => `<button type="button" class="btn sm" data-act="add" data-sec="${sec}"${preset ? ` data-preset='${esc(JSON.stringify(preset))}'` : ""}>+ ${label}</button>`;
  const editMeta = sec => `<span class="acts"><button type="button" class="btn sm" data-act="meta" data-sec="${sec}">✎ تعديل</button></span>`;
  // A form of single fields saved together (school card, form 2, intro, conclusion); read-only it is plain text.
  function inline(sec, fields, ro, { cols = "grid4", area = false } = {}) {
    const m = meta(sec);
    if (ro) return area ? `<p class="prose">${esc(m[fields[0][0]] || "—")}</p>`
      : `<div class="${cols}">${fields.map(([k, l]) => `<div class="field"><label>${esc(l)}</label><div>${esc(m[k] ?? "") || "……………"}</div></div>`).join("")}</div>`;
    return `<form data-meta-form="${sec}">${area ? `<div class="field"><textarea name="${fields[0][0]}" rows="${fields[0][2] || 7}">${esc(m[fields[0][0]] || "")}</textarea></div>`
      : `<div class="${cols}">${fields.map(([k, l]) => `<div class="field${String(m[k] ?? "") === "" ? " blank" : ""}"><label for="f_${sec}_${k}">${esc(l)}</label><input id="f_${sec}_${k}" name="${k}" value="${esc(m[k] ?? "")}" placeholder="……"></div>`).join("")}</div>`}
      <div class="saverow"><button class="btn pri">حفظ</button><span class="saved"></span></div></form>`;
  }
  const table = (cols, rows, empty = "لا توجد بيانات بعد") => `<div class="scroll"><table><thead><tr>${cols.map(c => `<th${c === "" ? ' class="acts"' : ""}>${esc(c)}</th>`).join("")}</tr></thead>
    <tbody>${rows.join("") || `<tr><td class="empty" colspan="${cols.length}">${empty}</td></tr>`}</tbody></table></div>`;

  // ---------- The 14 parts (the template's table of contents) ----------
  const FOLLOW_SUBS = [["sys", "نموذج 1: أنظمة المتابعة"], ["officer", "نموذج 2: مسؤولة المتابعة"], ["exec", "نموذج 3: متابعة التنفيذ"], ["account", "نموذج 4: المساءلة"],
    ["notdone", "نموذج 5: البرامج غير المنفذة"], ["report", "نموذج 6: تقرير التقويم"], ["dev", "تطوير البرامج (اجتماعان)"]];
  let current = "intro", sub = "sys", filter = "all";

  const committeeView = sec => ro => `<div class="card"><h4>بيان بأسماء ${sec === "n_comm_admin" ? "اللجنة الإدارية" : "لجنة التميز"} ${tag("fill")}<span class="acts">${addBtn(sec, "عضوة")}</span></h4>
    ${table(["م", "الوظيفة", "العمل المكلف به", "الاسم", ...(ro ? [] : [""])], items(sec).map((r, i) => `<tr><td>${i + 1}</td><td>${esc(r.data.job)}</td><td>${esc(r.data.role)}</td>
      <td>${r.data.name ? esc(r.data.name) : '<span class="muted">……………</span>'}</td>${ro ? "" : `<td class="acts">${acts(r.id)}</td>`}</tr>`))}
    ${ro ? "" : '<p class="note">الوظيفة والعمل المكلف به من القالب، وتُكتب الأسماء بزر التعديل. نُقلت الأسماء من لجنة الخطة السابقة حسب المسمى، فراجعيها.</p>'}</div>`;
  const committeeStatus = sec => () => { const r = items(sec); const f = r.filter(x => x.data.name).length; return !r.length ? "" : f === r.length ? "ok" : "mid"; };
  const textStatus = sec => () => (meta(sec).text ? (meta(sec).sample ? "mid" : "ok") : "");

  const PARTS = [
    { key: "intro", t: "المقدمة", kind: "fill", desc: "تعريف الخطة التشغيلية من القالب، ومقدمة المدرسة.", status: textStatus("n_intro"),
      render: ro => `<div class="card"><h4>الخطة التشغيلية ${tag("fix")}</h4><p class="fix-text">هي خارطة طريق تنفيذية للمدرسة، تحدد ماذا سنحقق، وكيف سنحققه، ومتى، ومن المسؤول عنه، وكيف سنقيس أثره، بما يربط بين الواقع والمستهدفات، ويحوّل الأهداف إلى نتائج قابلة للقياس، بما يضمن تحسين جودة الأداء المدرسي، ورفع كفاءة العمل.</p></div>
        <div class="card"><h4>مقدمة المدرسة ${meta("n_intro").sample ? tag("sample") : tag("fill")}</h4>${inline("n_intro", [["text", "", 8]], ro, { area: true })}</div>` },
    { key: "admin", t: "اللجنة الإدارية", kind: "fill", desc: "أعضاء اللجنة الإدارية وأعمالهن.", status: committeeStatus("n_comm_admin"), render: committeeView("n_comm_admin") },
    { key: "excel", t: "لجنة التميز", kind: "fill", desc: "أعضاء لجنة التميز وأعمالهن.", status: committeeStatus("n_comm_excel"), render: committeeView("n_comm_excel") },
    { key: "info", t: "معلومات وبيانات عن المدرسة", kind: "fill", desc: "الخانات التعريفية الست عشرة كما في القالب، وبيانات الغلاف والتوقيع.",
      status: () => { const m = meta("n_info"), f = INFO.filter(([k]) => String(m[k] ?? "") !== "").length; return f === INFO.length ? "ok" : f ? "mid" : ""; },
      render: ro => `<div class="card"><h4>معلومات وبيانات عن المدرسة ${tag("fill")}</h4>${inline("n_info", INFO, ro)}</div>
        <div class="card"><h4>بيانات الغلاف والتوقيع</h4>${inline("n_info", COVER, ro, { cols: "grid3" })}</div>` },
    { key: "vmv", t: "الرؤية والرسالة والقيم", kind: "fix", desc: "رؤية الوزارة ورسالتها وقيمها كما في القالب، وتقبل التعديل.", status: () => (meta("n_vmv").vision ? "ok" : ""),
      render: () => { const m = meta("n_vmv"); return `<div class="card"><h4>الرؤية والرسالة والقيم ${tag("fix")}${editMeta("n_vmv")}</h4><div class="grid3">
        <div class="vm" style="background:#0f4c5c"><b>01</b><h5>الرؤية</h5>${esc(m.vision)}</div><div class="vm" style="background:#1b6fa0"><b>02</b><h5>الرسالة</h5>${esc(m.mission)}</div>
        <div class="vm" style="background:#1f8fa6"><b>03</b><h5>القيم</h5>${esc(m.values)}</div></div></div>`; } },
    { key: "moe", t: "أهداف وزارة التعليم", kind: "fix", desc: "الأهداف الاستراتيجية لوزارة التعليم.", status: () => (lines(meta("n_moe").lines).length ? "ok" : ""),
      render: () => `<div class="card"><h4>الأهداف الاستراتيجية لوزارة التعليم ${tag("fix")}${editMeta("n_moe")}</h4><ol class="nice">${lines(meta("n_moe").lines).map(x => `<li>${esc(x)}</li>`).join("")}</ol></div>` },
    { key: "sources", t: "مصادر إعداد الخطة", kind: "fix", desc: "المصادر التي بُنيت عليها الخطة.", status: () => (lines(meta("n_sources").lines).length ? "ok" : ""),
      render: () => `<div class="card"><h4>مصادر إعداد الخطة ${tag("fix")}${editMeta("n_sources")}</h4><ol class="nice">${lines(meta("n_sources").lines).map(x => `<li>${esc(x)}</li>`).join("")}</ol></div>` },
    { key: "goals", t: "الأهداف التشغيلية للخطة", kind: "fill", desc: "المجالات والأهداف العامة من القالب، وتحت كل هدف عام أهداف المدرسة التفصيلية الذكية بخط الأساس والمستهدف.",
      status: () => { const g = general(), d = details(); if (!d.length) return ""; return g.every((_, i) => d.some(x => x.data.goal === String(i + 1))) && !d.some(x => x.data.sample) && d.every(x => x.data.base && x.data.target) ? "ok" : "mid"; },
      render: ro => `<div class="card"><h4>الأهداف ${tag("fix")}</h4><div class="defs">
          <div class="fix-text"><b>الأهداف:</b> هي النتائج التي تسعى المدرسة إلى تحقيقها عبر الأنشطة والبرامج والمهام التي تؤديها. يعبّر الهدف عن فجوة ترغب المدرسة رأبها، أو نقطة قوة تريد تعظيمها، أو نقطة ضعف تريد معالجتها، أو فرصة تود الاستفادة منها، أو تحدٍّ يجب تجنبه أو تخفيفه.<br><b>عادة يبدأ الهدف بفعل:</b> تعزيز، بناء، إثراء، تدريب، تحسين، تطوير، تنمية.</div>
          <div class="fix-text"><b>تذكّري:</b> من صفات الهدف التشغيلي الذكي (SMART) أن يكون:<div class="smartlist"><span>محدد</span><span>قابل للقياس</span><span>قابل للتحقق</span><span>واقعي</span><span>محدد بزمن</span></div>
          <p style="margin:8px 0 0"><b>مثال:</b> رفع نسبة إتقان طالبات الصف الثالث ثانوي لمهارات التفكير العليا من 56% إلى 65% بنهاية العام الدراسي 1448هـ.</p></div></div></div>
        <div class="card"><h4>مجالات الخطة والأهداف العامة ${tag("fix")}${editMeta("n_goals")}</h4><div class="chips">${domains().map(x => `<span class="chip">${esc(x)}</span>`).join("")}</div></div>
        <div class="card"><h4>الأهداف العامة والتفصيلية للخطة التشغيلية ${tag("fill")}</h4>
        ${general().map((g, i) => { const ds = details().filter(d => d.data.goal === String(i + 1)), np = progs().filter(p => goalOf(p) === String(i + 1)).length;
          return `<div class="goal"><header><span class="n">الهدف ${i + 1}</span>${esc(g)}<span class="c">${ds.length} هدف تفصيلي · ${np} برنامج</span></header>
          ${ds.length ? `<div class="smart h"><div>الهدف التفصيلي</div><div>خط الأساس</div><div>المستهدف</div><div></div></div>` : ""}
          ${ds.map(d => `<div class="smart${d.data.sample ? " is-sample" : ""}"><div>${esc(d.data.text)}${d.data.sample ? tag("sample") : ""}</div><div class="bl">${esc(d.data.base || "—")}</div><div class="tg">${esc(d.data.target || "—")}</div><div>${ro ? "" : acts(d.id)}</div></div>`).join("")}
          ${ro ? "" : `<button type="button" class="addrow" data-act="add" data-sec="n_detail" data-preset='{"goal":"${i + 1}"}'>+ إضافة هدف تفصيلي</button>`}</div>`; }).join("")}
        ${ro ? "" : '<p class="note">الأهداف التفصيلية الموسومة «نموذج من القالب» هي أمثلة الوزارة نفسها: عدّليها لتناسب المدرسة (وحدّدي خط الأساس والمستهدف) أو احذفيها.</p>'}</div>` },
    { key: "swot", t: "تحليل SWOT", kind: "fill", desc: "تحليل البيئة الداخلية والخارجية للمدرسة (تحليل الواقع). القالب يقترح حتى 5 بنود لكل خانة.",
      status: () => { const t = new Set(items("n_swot").map(i => i.data.type)); return t.size === 4 ? "ok" : t.size ? "mid" : ""; },
      render: ro => `<div class="card"><h4>تحليل البيئة الداخلية والخارجية للمدرسة ${tag("fill")}</h4><div class="swot">
        ${[["قوة", "نقاط القوة", "داخلية · إيجابية", "s"], ["ضعف", "نقاط الضعف", "داخلية · سلبية", "w"], ["فرصة", "الفرص", "خارجية · إيجابية", "o"], ["تهديد", "التحديات", "خارجية · سلبية", "t"]].map(([t, title, hint, c]) => {
          const rows = items("n_swot").filter(i => i.data.type === t);
          return `<div class="sw ${c}"><h5>${title} <small>${hint}</small>${addBtn("n_swot", "بند", { type: t })}</h5><ol>${rows.map(r => `<li>${esc(r.data.text)} ${ro ? "" : `<button type="button" class="icon" data-act="edit" data-id="${r.id}" aria-label="تعديل">✎</button><button type="button" class="icon del" data-act="del" data-id="${r.id}" aria-label="حذف">🗑</button>`}</li>`).join("")}</ol>
            ${rows.length > 5 && !ro ? `<p class="note warn">${rows.length} بنود، والقالب يقترح 5 كحد أقصى.</p>` : ""}</div>`; }).join("")}</div></div>` },
    { key: "matrix", t: "مصفوفة المشاريع", kind: "calc", desc: "لكل هدف تفصيلي: مجاله وهدفه العام وخط الأساس والمستهدف، وتحته برامجه. تُبنى من «مبادرات ومشاريع» دون إعادة كتابة.", status: () => "calc",
      render: () => {
        const progTable = list => `<table class="sub"><thead><tr><th>البرنامج / النشاط</th><th>الأسلوب</th><th>المستهدفون</th><th>الفصل الدراسي</th><th>الأسبوع</th><th>المنفذ</th><th>الجهة الداعمة</th><th>المخرجات</th></tr></thead>
          <tbody>${list.map(p => `<tr><td>${esc(p.data.name)}</td><td>${esc(p.data.how)}</td><td>${esc(p.data.who)}</td><td>${esc(p.data.sem)}</td><td>${p.data.from ? `${num(p.data.from)} إلى ${num(p.data.to) || num(p.data.from)}` : ""}</td><td>${esc(p.data.executor)}</td><td>${esc(p.data.support)}</td><td>${esc(p.data.outputs)}</td></tr>`).join("") || '<tr><td colspan="8" class="empty">لا توجد برامج مرتبطة بعد</td></tr>'}</tbody></table>`;
        const block = (domain, goalText, detail, list) => `<div class="mx"><table><tbody>
          <tr><td class="k">المجال</td><td>${esc(domain || "—")}</td></tr><tr><td class="k">الهدف العام</td><td>${esc(goalText || "—")}</td></tr>
          <tr><td class="k">الهدف التفصيلي</td><td>${detail ? esc(detail.data.text) : '<span class="muted">لم يُحدَّد</span>'}</td></tr>
          <tr><td class="k">خط الأساس</td><td>${esc(detail?.data.base || "—")}</td></tr><tr><td class="k">المستهدف</td><td>${esc(detail?.data.target || "—")}</td></tr></tbody></table>${progTable(list)}</div>`;
        const doms = list => [...new Set(list.map(p => p.data.domain).filter(Boolean))].join("، ");
        let out = "";
        general().forEach((g, i) => {
          const gi = String(i + 1);
          details().filter(d => d.data.goal === gi).forEach(d => { const list = progs().filter(p => p.data.detail === String(d.id)); if (list.length) out += block(doms(list), g, d, list); });
          const loose = progs().filter(p => goalOf(p) === gi && !detailOf(p));
          if (loose.length) out += block(doms(loose), g, null, loose);
        });
        const none = progs().filter(p => !goalOf(p));
        if (none.length) out += `<h4 class="grouphead">برامج لم تُربط بهدف بعد</h4>${block(doms(none), "", null, none)}`;
        return `<div class="card"><h4>مصفوفة المشاريع ${tag("calc")}</h4>${out || '<p class="empty">أضيفي برامج في «مبادرات ومشاريع» لتظهر هنا.</p>'}
          <p class="note">تظهر هنا الأهداف التفصيلية التي لها برامج. البرامج المرتبطة بهدف عام فقط تظهر في جدول «الهدف التفصيلي: لم يُحدَّد» تحت هدفها.</p></div>`;
      } },
    { key: "programs", t: "مبادرات ومشاريع", kind: "fill", desc: "قلب الخطة: كل برنامج يُكتب هنا مرة واحدة بحقول القالب، ومنه تُبنى المصفوفة والكشاف الزمني ونماذج المتابعة.",
      status: () => { const p = progs(); if (!p.length) return ""; return p.every(x => goalOf(x) && x.data.executor && x.data.from && x.data.domain) ? "ok" : "mid"; },
      render: ro => {
        const g = general(), all = progs();
        const groups = [...g.map((t, i) => [String(i + 1), `الهدف ${i + 1}: ${t}`]), ["", "برامج لم تُربط بهدف بعد"]];
        const shown = groups.filter(([k]) => filter === "all" || filter === k);
        const miss = p => [!goalOf(p) && "الهدف", !p.data.domain && "المجال", !p.data.from && "الأسابيع", !p.data.executor && "المنفذ"].filter(Boolean);
        const card = p => { const d = detailOf(p), m = miss(p); return `<article class="prog"><div class="h"><h5>${esc(p.data.name)}</h5>${p.data.main ? `<span class="muted" style="font-size:13px">${esc(p.data.main)}</span>` : ""}
            ${statusPill(p.data.status)}${ro ? "" : acts(p.id)}</div>
          <div class="goalline${goalOf(p) ? "" : " miss"}">${goalOf(p) ? `${esc(p.data.domain || "المجال؟")} ← الهدف ${goalOf(p)}${d ? ` ← ${esc(d.data.text)} (خط الأساس ${esc(d.data.base || "—")}، المستهدف ${esc(d.data.target || "—")})` : ""}` : "لم يُربط بهدف عام بعد"}</div>
          <div class="meta"><span>${period(p)}</span>${p.data.how ? `<span>الأسلوب: ${esc(p.data.how)}</span>` : ""}${p.data.who ? `<span>المستهدفون: ${esc(p.data.who)}</span>` : ""}
            ${p.data.executor ? `<span>المنفذ: ${esc(p.data.executor)}</span>` : ""}${p.data.support ? `<span>الجهة الداعمة: ${esc(p.data.support)}</span>` : ""}${p.data.outputs ? `<span>المخرجات: ${esc(p.data.outputs)}</span>` : ""}
            ${ro ? "" : m.map(x => `<span class="miss">ينقص: ${x}</span>`).join("")}</div></article>`; };
        return `<div class="toolbar">${addBtn("n_programs", "إضافة برنامج")}
            <button type="button" class="chipbtn" data-filter="all" aria-pressed="${filter === "all"}">الكل (${all.length})</button>
            ${groups.map(([k, t], i) => { const n = all.filter(p => goalOf(p) === k).length; return n || k ? `<button type="button" class="chipbtn" data-filter="${k}" aria-pressed="${filter === k}">${k ? `الهدف ${k}` : "غير مربوطة"} (${n})</button>` : ""; }).join("")}</div>
          ${shown.map(([k, t]) => { const list = all.filter(p => goalOf(p) === k); return list.length ? `<h4 class="grouphead">${k ? `<span class="n">الهدف ${k}</span>${esc(g[Number(k) - 1])}` : esc(t)}</h4>${list.map(card).join("")}` : ""; }).join("")
            || '<p class="card empty">لا توجد برامج بعد.</p>'}
          ${ro ? "" : '<p class="note">نُقلت البرامج وأسابيعها من الخطة السابقة، ورُبط كل برنامج رئيسي بهدف عام ومجال تقديرًا: راجعي الربط، وأكملي ما ينقص (الأسلوب والجهة الداعمة والمخرجات).</p>'}`;
      } },
    { key: "timeline", t: "الكشاف الزمني", kind: "calc", desc: "البرنامج الزمني لبرامج الخطة: تُظلَّل أسابيع كل برنامج من أسابيع تنفيذه في «مبادرات ومشاريع».", status: () => "calc",
      render: () => {
        const W = WEEKS(), wk = Array.from({ length: W }, (_, i) => i + 1);
        const semRank = s => ({ "الأول": 0, "الفصلان": 1, "الثاني": 2 }[s] ?? 3);
        const list = [...progs()].sort((a, b) => semRank(a.data.sem) - semRank(b.data.sem) || num(a.data.from) - num(b.data.from));
        const cells = (p, s) => { const on = p.data.sem === "الفصلان" || p.data.sem === (s === 1 ? "الأول" : "الثاني"); const a = num(p.data.from) || 1, b = num(p.data.to) || (num(p.data.from) ? a : W);
          return wk.map(i => `<td class="${on && i >= a && i <= b ? `on${s}` : ""}"></td>`).join(""); };
        return `<div class="card"><h4>البرنامج الزمني لبرامج الخطة التشغيلية ${tag("calc")}</h4><div class="scroll"><table class="kash">
          <thead><tr><th rowspan="2" class="pn">البرامج والأنشطة والمشاريع</th><th rowspan="2" class="ex">مسؤول التنفيذ</th><th class="sem" colspan="${W}">الفصل الدراسي الأول</th><th rowspan="2" class="gap"></th><th class="sem" colspan="${W}">الفصل الدراسي الثاني</th></tr>
          <tr>${wk.map(i => `<th>${i}</th>`).join("")}${wk.map(i => `<th>${i}</th>`).join("")}</tr></thead>
          <tbody>${list.map(p => `<tr><td class="pn">${esc(p.data.name)}</td><td class="ex">${esc(p.data.executor)}</td>${cells(p, 1)}<td class="gap"></td>${cells(p, 2)}</tr>`).join("") || `<tr><td colspan="${2 * W + 3}" class="empty">لا توجد برامج بعد</td></tr>`}</tbody></table></div>
          <p class="note">عدد الأسابيع ${W} لكل فصل (القالب 14، ويزيد تلقائيًا إذا امتد برنامج بعدها). البرنامج بلا أسابيع محددة يُظلَّل الفصل كله.</p></div>`;
      } },
    { key: "follow", t: "متابعة وتقويم وتطوير الخطة", kind: "fill", desc: "النماذج من 1 إلى 6 واجتماعا تطوير البرامج. حالة تنفيذ كل برنامج في نموذج 3 تملأ نموذجي 5 و6 تلقائيًا.",
      status: () => { const p = progs(); const s = p.filter(x => x.data.status).length; return !p.length || !s ? "" : s === p.length ? "ok" : "mid"; },
      subs: FOLLOW_SUBS, render: ro => followView(ro) },
    { key: "end", t: "الخاتمة", kind: "fill", desc: "كلمة ختامية، ويُختم ملف PDF بصفحة «وبالله التوفيق».", status: textStatus("n_end"),
      render: ro => `<div class="card"><h4>الخاتمة ${meta("n_end").sample ? tag("sample") : tag("fill")}</h4>${inline("n_end", [["text", "", 7]], ro, { area: true })}</div>` },
  ];
  const part = key => PARTS.find(p => p.key === key);

  function stats() {
    const p = progs(), done = p.filter(x => x.data.status === "نُفّذ").length, nd = p.filter(NOTDONE).length;
    const pc = n => (p.length ? Math.round((n / p.length) * 100) : 0);
    return { total: p.length, done: pc(done), notdone: pc(nd), gap: 100 - pc(done) };
  }

  function followView(ro, only) {
    const st = stats(), p = progs();
    const head = `<div class="stats"><div class="stat"><b>${st.total}</b><span>عدد البرامج الكلية</span></div><div class="stat"><b style="color:var(--green)">${st.done}%</b><span>نسبة البرامج المنفذة</span></div>
      <div class="stat"><b style="color:var(--red)">${st.notdone}%</b><span>نسبة البرامج غير المنفذة (أو المؤجلة)</span></div><div class="stat"><b style="color:var(--gold)">${st.gap}%</b><span>مقدار الفجوة</span></div></div>`;
    const tabs = `<nav class="tabs">${FOLLOW_SUBS.map(([k, t]) => `<button type="button" data-sub="${k}"${k === sub ? ' aria-current="true"' : ""}>${t}</button>`).join("")}</nav>`;
    const signs = (a, b) => `<div class="signs"><div>${a}<br><b>……………………</b><br>التاريخ والتوقيع: ……………</div><div>${b}<br><b>……………………</b><br>التاريخ والتوقيع: ……………</div></div>`;
    const V = {
      sys: () => `<div class="card"><h4><span class="formno">نموذج 1</span> متابعة وتقويم وتطوير الخطة ${tag("fix")}</h4><div class="ring">
        <div style="background:#1b6fa0"><h6>نظام المتابعة</h6><p>توظيف نموذج (2) تحديد البرنامج الزمني لبرامج الخطة التشغيلية، ونموذج (3) بيان البرامج المنفذة وغير المنفذة.</p></div>
        <div style="background:#1f8fa6"><h6>نظام المساءلة والمراقبة</h6><p>توظيف نموذج (4) مساءلة عن أسباب عدم تنفيذ برامج المدرسة.</p></div>
        <div style="background:#6b4bb8"><h6>نظام المحاسبة</h6><p>توظيف نموذج (5) بيان ببرامج الخطة غير المنفذة.</p></div>
        <div style="background:#0f4c5c"><h6>نظام التقويم</h6><p>توظيف نموذج (6) تقويم برامج خطة المدرسة. يتم التقويم باستمرار وليس في نهاية الفصل الدراسي:</p><ul><li>جمع تقارير المتابعة الإلكترونية</li><li>تحليل البيانات</li><li>تحويل الصيغة الرقمية لصيغة وصفية</li><li>تقديم تغذية راجعة</li></ul></div></div>
        <div class="fix-text" style="margin-top:12px"><b>المعالجة والتحسين المستمر:</b> تحليل نتائج التنفيذ وتحديد جوانب التحسين · اتخاذ إجراءات تصحيحية لمعالجة الانحرافات · تطوير البرامج والأنشطة وفق النتائج الفعلية · متابعة أثر التحسين لضمان استدامة التطوير.</div></div>`,
      officer: () => `<div class="card"><h4><span class="formno">نموذج 2</span> بيانات مسؤولة متابعة وتقويم خطة المدرسة ${tag("fill")}</h4>
        <div class="field" style="margin-bottom:10px"><label>المدرسة</label><div>${esc(meta("n_info").school || "")}</div></div>${inline("n_officer", OFFICER, ro, { cols: "grid3" })}
        ${signs("المسؤولة عن تنفيذ البرنامج", "تعتمد مديرة المدرسة")}</div>`,
      exec: () => `<div class="card"><h4><span class="formno">نموذج 3</span> متابعة تنفيذ برامج الخطة التشغيلية ${tag("fill")}</h4>
        ${table(["م", "اسم البرنامج", "فترة التنفيذ", "الجهة المسؤولة عن التنفيذ", "مدى التنفيذ", "نسبة المنفذ", "أسباب عدم التنفيذ", "مؤشرات أداء تحقق الهدف", ...(ro ? [] : [""])],
          p.map((x, i) => `<tr><td>${i + 1}</td><td>${esc(x.data.name)}</td><td>${period(x)}</td><td>${esc(x.data.executor)}</td>
            <td>${ro ? statusPill(x.data.status) : `<select data-status="${x.id}" aria-label="مدى التنفيذ"><option value="">—</option>${Object.keys(STATUS).map(s => `<option${s === x.data.status ? " selected" : ""}>${s}</option>`).join("")}</select>`}</td>
            <td>${pctOf(x) == null ? "" : `${pctOf(x)}%`}</td><td>${esc(x.data.reason)}</td><td>${esc(x.data.indicator)}</td>${ro ? "" : `<td class="acts"><button type="button" class="icon" data-act="follow" data-id="${x.id}" aria-label="تفاصيل المتابعة">✎</button></td>`}</tr>`))}
        <p class="note">اختاري مدى التنفيذ من القائمة مباشرة، ومن ✎ تكتبين النسبة والأسباب والمؤشرات. البرامج «لم يُنفّذ» و«تأجّل» تنتقل وحدها إلى نموذج 5.</p></div>`,
      account: () => {
        const nd = p.filter(NOTDONE), byExec = [...new Set(nd.map(x => x.data.executor).filter(Boolean))];
        return `<div class="card"><h4><span class="formno">نموذج 4</span> نظام المساءلة والمراقبة: مساءلة عن أسباب عدم تنفيذ برامج الخطة ${tag("fill")}<span class="acts">${addBtn("n_meet", "تسجيل اجتماع", { follower: meta("n_officer").name || "" })}</span></h4>
          ${items("n_meet").map(m => `<div class="letter" style="margin-bottom:12px"><p>تم بعون الله وتوفيقه اجتماع مسؤولة متابعة تنفيذ البرامج (<b>${esc(m.data.follower || "……")}</b>) مع مسؤولة تنفيذ برامج (<b>${esc(m.data.executor || "……")}</b>)${m.data.date ? ` بتاريخ ${esc(m.data.date)}` : ""} والاستفسار عن عدد البرامج غير المنفذة (<b>${esc(m.data.count ?? "…")}</b>) وأسباب عدم التنفيذ:</p>
            <ol>${lines(m.data.reasons).map(r => `<li>${esc(r)}</li>`).join("") || "<li>……</li><li>……</li>"}</ol>${ro ? "" : acts(m.id, { move: false })}
            ${signs("اسم مسؤولة التنفيذ", "اسم مسؤولة متابعة التنفيذ")}</div>`).join("") || '<p class="empty">لم يُسجَّل اجتماع مساءلة بعد.</p>'}
          ${ro || !byExec.length ? "" : `<p class="note">لديك برامج غير منفذة عند: ${byExec.map(e => `<button type="button" class="btn sm" data-act="add" data-sec="n_meet" data-preset='${esc(JSON.stringify({ executor: e, follower: meta("n_officer").name || "", count: nd.filter(x => x.data.executor === e).length, reasons: nd.filter(x => x.data.executor === e).map(x => x.data.reason).filter(Boolean).join("\n") }))}'>${esc(e)}</button>`).join(" ")} اضغطي الاسم لتسجيل اجتماع معها.</p>`}</div>`;
      },
      notdone: () => `<div class="card"><h4><span class="formno">نموذج 5</span> نظام المحاسبة: بيان ببرامج الخطة التشغيلية غير المنفذة ${tag("calc")}</h4>
        ${table(["م", "اسم البرنامج غير المنفذ", "الزمن المحدد للتنفيذ", "المسؤولة عن التنفيذ", "تاريخ متابعة التنفيذ", "مبررات عدم التنفيذ", "تاريخ الاستفسار", "الاستفسار", "الإجراء المتخذ", "تاريخ اتخاذ الإجراء", ...(ro ? [] : [""])],
          p.filter(NOTDONE).map((x, i) => `<tr><td>${i + 1}</td><td>${esc(x.data.name)} ${statusPill(x.data.status)}</td><td>${period(x)}</td><td>${esc(x.data.executor)}</td><td>${esc(x.data.followDate)}</td>
            <td>${esc(x.data.justification || x.data.reason)}</td><td>${esc(x.data.askDate)}</td><td>${esc(x.data.askType)}</td><td>${esc(x.data.action)}</td><td>${esc(x.data.actionDate)}</td>
            ${ro ? "" : `<td class="acts"><button type="button" class="icon" data-act="notdone" data-id="${x.id}" aria-label="تعبئة">✎</button></td>`}</tr>`), "لا توجد برامج غير منفذة: حدّديها من نموذج 3")}
        <div class="fix-text" style="margin-top:12px">تدوَّن برامج الخطة غير المنفذة في الفصلين الدراسيين · يُرفق شاهد من الإجراء المتخذ لعدم التنفيذ · يُلتزم بصحة المعلومات · يُلتزم بتسليم البيان في الموعد المحدد.</div>
        ${signs("توقيع المسؤولة عن التنفيذ", "توقيع المسؤولة عن متابعة التنفيذ")}</div>`,
      report: () => { const i = meta("n_info"), o = meta("n_officer");
        return `${head}<div class="card"><h4><span class="formno">نموذج 6</span> تقويم برامج الخطة التشغيلية: تقرير تقويم الخطة ${tag("calc")}</h4>
        <table><tbody><tr><th>اسم المدرسة</th><td>${esc(i.school)}</td><th>اسم المديرة</th><td>${esc(i.principal)}</td></tr>
          <tr><th>رقم الجوال</th><td>${esc(o.phone)}</td><th>البريد الإلكتروني</th><td>${esc(o.email)}</td></tr>
          <tr><th>عدد البرامج الكلية</th><td>${st.total}</td><th>نسبة البرامج المنفذة</th><td>${st.done}%</td></tr>
          <tr><th>نسبة البرامج غير المنفذة</th><td>${st.notdone}%</td><th>مقدار الفجوة</th><td>${st.gap}%</td></tr></tbody></table>
        <div class="field" style="margin-top:14px"><label>ملاحظات التقويم والتغذية الراجعة</label></div>${inline("n_report", [["notes", "", 5]], ro, { area: true })}
        <div class="fix-text" style="margin-top:12px">تدوَّن برامج الخطة غير المنفذة في الفصل الدراسي الأول والثاني · يُرفق شاهد من الإجراء المتخذ لعدم التنفيذ · يُلتزم بصحة المعلومات وبتسليم البيان في الموعد المحدد.</div>
        ${signs("اسم مسؤولة التنفيذ", "مديرة المدرسة")}</div>`; },
      dev: () => ["1", "2"].map(m => `<div class="card"><h4><span class="formno">نموذج 3</span> تطوير برامج الخطة التشغيلية: اجتماع (${m}) ${tag("fill")}<span class="acts">${addBtn("n_dev", "برنامج", { meeting: m })}</span></h4>
        ${table(["م", "المجال", "الهدف التفصيلي", "اسم البرنامج", "فترة التنفيذ: من", "إلى", "المسؤولة عن التنفيذ", ...(ro ? [] : [""])],
          items("n_dev").filter(d => (d.data.meeting || "1") === m).map((d, i) => { const pr = byId(d.data.program), dt = pr && detailOf(pr);
            return `<tr><td>${i + 1}</td><td>${esc(pr?.data.domain)}</td><td>${esc(dt?.data.text || (pr && goalOf(pr) ? general()[Number(goalOf(pr)) - 1] : ""))}</td><td>${esc(pr?.data.name || "برنامج محذوف")}</td><td>${esc(d.data.from)}</td><td>${esc(d.data.to)}</td><td>${esc(d.data.owner || pr?.data.executor)}</td>${ro ? "" : `<td class="acts">${acts(d.id)}</td>`}</tr>`; }),
          "لم يُضف برنامج لهذا الاجتماع بعد")}</div>`).join(""),
    };
    if (only) return V[only]();
    return (sub === "report" ? "" : head) + tabs + V[sub]();
  }

  // ---------- Sign in ----------
  let loginAs = "teacher";
  function showLogin(msg) {
    $("#app").hidden = true; $("#login").hidden = false; $("#loginErr").textContent = msg || "";
    $("#user").hidden = loginAs !== "teacher";
  }
  $$(".seg button").forEach(b => b.addEventListener("click", () => {
    loginAs = b.dataset.as;
    $$(".seg button").forEach(x => x.setAttribute("aria-checked", x === b));
    $("#user").hidden = loginAs !== "teacher";
    (loginAs === "teacher" ? $("#user") : $("#pw")).focus();
  }));
  $("#login").addEventListener("submit", async e => {
    e.preventDefault();
    $("#loginErr").textContent = "";
    const user = $("#user").value.replace(/[٠-٩]/g, d => "٠١٢٣٤٥٦٧٨٩".indexOf(d)).trim().toLowerCase();
    const r = await fetch(API + "/login", { method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ as: loginAs, user: loginAs === "teacher" ? user : undefined, password: $("#pw").value }) });
    if (!r.ok) { $("#loginErr").textContent = r.status === 429 ? "محاولات كثيرة، انتظري قليلًا" : r.status === 503 ? "هذا الحساب غير مفعّل بعد" : "بيانات الدخول غير صحيحة"; return; }
    $("#pw").value = "";
    load();
  });
  $("#logoutBtn").addEventListener("click", async () => { await fetch(API + "/logout", { method: "POST" }).catch(() => {}); showLogin(); });

  async function load() {
    const r = await fetch(API + "/plan", { cache: "no-store" });
    if (r.status === 401) return showLogin();
    if (r.status === 403) return showLogin("الخطة التشغيلية لإدارة المدرسة ورئيسة لجنة التخطيط");
    if (!r.ok) return showLogin("تعذّر فتح الخطة، حاولي بعد قليل");
    Object.assign(S, await r.json());
    document.body.classList.toggle("ro", RO());
    $("#login").hidden = true; $("#app").hidden = false;
    const [k, s] = location.hash.slice(1).split("/");
    if (part(k)) current = k;
    if (FOLLOW_SUBS.some(x => x[0] === s)) sub = s;
    renderAll();
  }

  // ---------- Rendering ----------
  function renderHeader() {
    const m = meta("n_info");
    $("#yearTag").textContent = m.year || "1448";
    $("#schoolLine").textContent = [m.school, m.principal && `المديرة: ${m.principal}`].filter(Boolean).join(" · ") || "الثانوية الثامنة والخمسون بعد المائة";
  }
  function renderSide() {
    const st = PARTS.map(p => p.status()), fill = PARTS.filter((p, i) => st[i] !== "calc");
    $("#doneCount").textContent = `${st.filter(s => s === "ok").length} / ${fill.length} مكتمل`;
    $("#idx").innerHTML = PARTS.map((p, i) => `<li class="${p.key === current ? "cur" : ""}"><a href="#${p.key}" data-part="${p.key}"${p.key === current ? ' aria-current="page"' : ""}><span class="num">${i + 1}</span><span class="t">${p.t}</span><span class="dot ${st[i]}"></span></a>
      ${p.subs && p.key === current ? `<ul class="sub">${p.subs.map(([k, t]) => `<li><a href="#follow/${k}" data-sub="${k}"${k === sub ? ' aria-current="true"' : ""}>${t}</a></li>`).join("")}</ul>` : ""}</li>`).join("");
  }
  function render() {
    const p = part(current), i = PARTS.indexOf(p);
    $("#main").innerHTML = `<div class="head"><div class="big">${i + 1}</div><div><h2>${p.t}${tag(p.kind)}</h2><p>${p.desc}</p></div></div>${p.render(RO())}`;
  }
  function renderAll() { renderHeader(); renderSide(); render(); }
  function go(key, s) {
    current = key; if (s) sub = s;
    history.replaceState(null, "", `#${key}${key === "follow" ? `/${sub}` : ""}`);
    $("#side").classList.remove("open");
    renderSide(); render();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }
  $("#idx").addEventListener("click", e => {
    const a = e.target.closest("a"); if (!a) return;
    e.preventDefault();
    if (a.dataset.sub) return go("follow", a.dataset.sub);
    go(a.dataset.part);
  });
  $("#togIdx").addEventListener("click", () => $("#side").classList.toggle("open"));

  // ---------- The add/edit dialog ----------
  function dialog(title, fields, data = {}) {
    return new Promise(resolve => {
      $("#dlgTitle").textContent = title; $("#dlgErr").textContent = "";
      $("#dlgBody").innerHTML = fields.map(f => {
        const v = data[f.k] ?? "", id = `d_${f.k}`;
        let input;
        if (f.sel) input = `<select id="${id}" name="${f.k}">${f.sel().map(([val, lab]) => `<option value="${esc(val)}"${String(val) === String(v) ? " selected" : ""}>${esc(lab || "—")}</option>`).join("")}</select>`;
        else if (f.t === "textarea") input = `<textarea id="${id}" name="${f.k}" rows="${f.rows || 3}">${esc(v)}</textarea>`;
        else input = `<input id="${id}" name="${f.k}" type="${f.t === "number" ? "number" : "text"}" value="${esc(v)}"${f.ph ? ` placeholder="${esc(f.ph)}"` : ""}${f.ltr ? ' dir="ltr"' : ""}${f.list ? ` list="${id}_l"` : ""}>`
          + (f.list ? `<datalist id="${id}_l">${(typeof f.list === "function" ? f.list() : f.list).map(o => `<option value="${esc(o)}">`).join("")}</datalist>` : "");
        return `<div class="field${f.full ? " full" : ""}"><label for="${id}">${esc(f.l)}${f.req ? " *" : ""}</label>${input}</div>`;
      }).join("");
      const dlg = $("#dlg"), form = $("#dlgForm");
      const done = val => { form.onsubmit = null; dlg.close(); resolve(val); };
      form.onsubmit = e => {
        e.preventDefault();
        const out = {};
        for (const f of fields) {
          const el = form.elements[f.k], v = el.value.trim();
          if (f.req && !v) { $("#dlgErr").textContent = `اكتبي «${f.l}»`; el.focus(); return; }
          out[f.k] = f.t === "number" ? (v === "" ? "" : Number(v)) : v;
        }
        done(out);
      };
      $$("[data-close]", dlg).forEach(b => { b.onclick = () => done(null); });
      dlg.oncancel = () => resolve(null);
      dlg.showModal();
      form.querySelector("input,select,textarea")?.focus();
    });
  }
  const strip = d => { const o = { ...d }; delete o.sample; return o; };
  async function saveItem(it, data) {
    const r = await api(`/plan/items/${it.id}`, json("PUT", { data }));
    Object.assign(it, r);
  }
  // A program's goal follows its detailed goal.
  const fixProgram = d => { if (d.detail) { const g = byId(d.detail); if (g) d.goal = g.data.goal; } return d; };

  $("#main").addEventListener("click", async e => {
    const f = e.target.closest("[data-filter]");
    if (f) { filter = f.dataset.filter; return render(); }
    const s = e.target.closest("[data-sub]");
    if (s) return go("follow", s.dataset.sub);
    const b = e.target.closest("[data-act]");
    if (!b) return;
    const act = b.dataset.act, it = byId(b.dataset.id);
    try {
      if (act === "add") {
        const sec = b.dataset.sec, preset = b.dataset.preset ? JSON.parse(b.dataset.preset) : {};
        const data = await dialog("إضافة", FIELDS[sec], preset);
        if (!data) return;
        const r = await api("/plan/items", json("POST", { section: sec, data: sec === "n_programs" ? fixProgram({ ...preset, ...data }) : { ...preset, ...data } }));
        S.items.push(r); toast("انحفظ");
      } else if (act === "edit") {
        const data = await dialog("تعديل", FIELDS[it.section], it.data);
        if (!data) return;
        const merged = strip({ ...it.data, ...data });
        await saveItem(it, it.section === "n_programs" ? fixProgram(merged) : merged); toast("انحفظ");
      } else if (act === "follow" || act === "notdone") {
        const data = await dialog(`${act === "follow" ? "متابعة تنفيذ" : "بيان عدم تنفيذ"}: ${it.data.name}`, FIELDS[act], it.data);
        if (!data) return;
        await saveItem(it, { ...it.data, ...data }); toast("انحفظ");
      } else if (act === "meta" && b.dataset.sec === "n_goals") {
        await editGoals();
      } else if (act === "meta") {
        const sec = b.dataset.sec, data = await dialog("تعديل", META_FIELDS[sec], meta(sec));
        if (!data) return;
        const r = await api(`/plan/meta/${sec}`, json("PUT", { data: strip({ ...meta(sec), ...data }) }));
        S.meta[sec] = r.data; toast("انحفظ");
      } else if (act === "del") {
        if (!confirm("حذف هذا العنصر؟")) return;
        const r = await api(`/plan/items/${it.id}`, { method: "DELETE" });
        const gone = new Set([it.id, ...(r.linked || [])]);
        S.items = S.items.filter(i => !gone.has(i.id));
        // A deleted detailed goal leaves its programs on the general goal only.
        if (it.section === "n_detail") for (const p of progs().filter(p => p.data.detail === String(it.id))) await saveItem(p, { ...p.data, detail: "", goal: it.data.goal });
        toast("انحذف");
      } else if (act === "up" || act === "down") {
        const r = await api(`/plan/items/${it.id}/move`, json("POST", { dir: act }));
        (r.order || []).forEach((iid, k) => { const x = byId(iid); if (x) x.sort = k; });
      }
      renderAll();
    } catch (err) { if (err.message !== "unauthorized") toast(err.message); }
  });

  // The general goals are numbered by their order, and detailed goals and programs keep that number. Each goal is its own
  // field: emptying one removes it, and every row pointing at a later goal is renumbered so it stays on the same goal.
  // A goal that still has detailed goals or programs cannot be removed.
  async function editGoals() {
    const g = general();
    const fields = [...META_FIELDS.n_goals, ...g.map((t, i) => ({ k: `g${i + 1}`, l: `الهدف العام ${i + 1}`, full: true })), { k: "gnew", l: "إضافة هدف عام جديد (اختياري)", full: true }];
    const data = await dialog("مجالات الخطة والأهداف العامة", fields, { domains: meta("n_goals").domains, ...Object.fromEntries(g.map((t, i) => [`g${i + 1}`, t])) });
    if (!data) return;
    const used = n => details().some(d => d.data.goal === n) || progs().some(p => p.data.goal === n);
    const map = {}, next = [];
    g.forEach((_, i) => {
      const v = data[`g${i + 1}`], n = String(i + 1);
      if (v) { next.push(v); map[n] = String(next.length); } else if (used(n)) throw new Error(`الهدف ${n} مرتبط بأهداف تفصيلية أو برامج: انقليها أو احذفيها أولًا`);
    });
    if (data.gnew) next.push(data.gnew);
    const r = await api("/plan/meta/n_goals", json("PUT", { data: strip({ ...meta("n_goals"), domains: data.domains, general: next.join("\n") }) }));
    S.meta.n_goals = r.data;
    for (const it of [...details(), ...progs()]) {
      const to = map[it.data.goal];
      if (it.data.goal && to && to !== it.data.goal) await saveItem(it, { ...it.data, goal: to });
    }
    toast("انحفظ");
  }

  $("#main").addEventListener("change", async e => {
    const sel = e.target.closest("select[data-status]");
    if (!sel) return;
    const it = byId(sel.dataset.status);
    try { await saveItem(it, { ...it.data, status: sel.value }); renderAll(); toast("انحفظت الحالة"); } catch (err) { toast(err.message); }
  });

  $("#main").addEventListener("submit", async e => {
    const form = e.target.closest("form[data-meta-form]");
    if (!form) return;
    e.preventDefault();
    const sec = form.dataset.metaForm, data = strip(meta(sec));
    for (const el of form.elements) if (el.name) data[el.name] = el.value.trim();
    try {
      const r = await api(`/plan/meta/${sec}`, json("PUT", { data }));
      S.meta[sec] = r.data;
      renderHeader(); renderSide();
      const out = $(".saved", form); out.textContent = "انحفظ ✓";
      setTimeout(() => { out.textContent = ""; }, 2500);
      if (sec === "n_intro" || sec === "n_end") render();
    } catch (err) { toast(err.message); }
  });

  // ---------- The PDF: every part in order, printed from the browser ----------
  $("#pdfBtn").addEventListener("click", () => {
    const m = meta("n_info"), year = m.year || "1448";
    const head = t => `<div class="p-head"><img src="/img/moe.webp" alt=""><b>${esc(t)}</b><span>الخطة التشغيلية لعام ${esc(year)}هـ · ${esc(m.school || "")}</span><img src="/img/school.webp" alt=""></div>`;
    const cover = `<div class="pp p-cover"><div class="lg"><img src="/img/moe.webp" alt=""><img src="/img/school.webp" alt=""></div><h1>الخطة التشغيلية</h1><h2>${esc(m.school || "")}</h2><h2>لعام ${esc(year)}هـ</h2>
      <p>مديرة المدرسة: <b>${esc(m.principal || "")}</b> · رئيسة لجنة التخطيط: <b>${esc(m.planHead || "")}</b></p></div>`;
    const toc = `<div class="pp">${head("المحتويات")}<div class="p-toc">${PARTS.map((p, i) => `<div><b>${i + 1}</b>${p.t}</div>`).join("")}</div></div>`;
    // The PDF holds every program, whatever goal filter is chosen on screen.
    const keep = filter;
    filter = "all";
    const body = PARTS.map(p => p.key === "follow"
      ? FOLLOW_SUBS.map(([k, t]) => `<div class="pp">${head(t)}${followView(true, k)}</div>`).join("")
      : `<div class="pp">${head(p.t)}${p.render(true)}</div>`).join("");
    filter = keep;
    const end = `<div class="pp p-sec" style="justify-content:center;padding:0"><h1>وبالله التوفيق</h1></div>`;
    $("#print").innerHTML = cover + toc + body + end;
    const imgs = $$("#print img");
    Promise.all(imgs.map(i => (i.complete ? 0 : new Promise(ok => { i.onload = i.onerror = ok; })))).then(() => document.fonts.ready).then(() => {
      const title = document.title;
      document.title = `الخطة التشغيلية ${year} - ${m.school || ""}`;
      window.print();
      setTimeout(() => { document.title = title; }, 500);
    });
  });

  load();
})();
