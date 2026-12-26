// «تقرير المهارات» inside an exam in the panel's «الاختبارات» tab: how well the students mastered each skill the exam
// measures, who needs reinforcement, the common wrong answers, and the remedial and enrichment plans (written by the AI
// or taken from the skills library, edited and approved by the teacher). Exports a 3-part A4 report through the browser's
// print dialog. Runs inside admin.html and uses its helpers ($, esc, api, toast, confirmBox, Report).
const SkillsReport = (() => {
  let el = null, key = "", cls = "", d = null, editing = null, busy = false, seq = 0;
  const pct = n => (n == null ? "—" : `${Math.round(n * 10) / 10}٪`);
  const short = n => { const p = String(n || "").trim().split(/\s+/); return p.length > 2 ? `${p[0]} ${p[p.length - 1]}` : p.join(" "); };
  // Latin runs (ASA, x², i) stay left to right inside Arabic text.
  // Runs on escaped text, so an entity (&amp;) is passed over as it is.
  const bidi = s => s.replace(/&#?\w+;|[A-Za-z][A-Za-z0-9²³⁴⁰¹⁵⁶⁷⁸⁹^+\-−×÷=()., ]*[A-Za-z0-9²³⁴⁰¹⁵⁶⁷⁸⁹)]|[A-Za-z]/g,
    m => (m[0] === "&" ? m : `<bdi dir="ltr">${m}</bdi>`));
  const tx = s => bidi(esc(s ?? ""));
  // The exam's maths marks, as the student's page shows them.
  const rich = s => esc(s ?? "")
    .replace(/\{([mv]):([^{}]+)\}/g, (_, t, m, _i, _s, rows = m.split(";").map(r => r.split(",")), line = "1.3px solid currentColor") =>
      `<bdi dir="ltr" style="display:inline-grid;grid-template-columns:repeat(${rows[0].length},auto);gap:0 .7em;padding:0 .4em;margin:2px .2em;vertical-align:middle;text-align:center;line-height:1.4;border-left:${line};border-right:${line}${t === "m" ? ";border-radius:.4em" : ""}">${rows.flat().map(c => `<span>${c}</span>`).join("")}</bdi>`)
    .replace(/\{p:(-?[\d.]+),(-?[\d.]+)\}/g, (_, x, y) => `<bdi dir="ltr">(${x}, ${y})</bdi>`)
    .replace(/\{r(\d*):([^{}]+)\}/g, (_, n, r) => `${n ? [...n].map(d => "⁰¹²³⁴⁵⁶⁷⁸⁹"[d]).join("") : ""}√${/^[\w²³⁴⁵⁶]+$/.test(r) ? r : `(${r})`}`)
    .replace(/\{s:([^{}]+)\}/g, (_, x) => `^(${x})`)
    .replace(/\{f:(-?)((?:<\/|[^/}])+)\/([^}]+)\}/g, (_, n, a, b) => `<bdi dir="ltr">${n ? "−" : ""}${/\s/.test(a) ? `(${a})` : a}/${/\s/.test(b) ? `(${b})` : b}</bdi>`)
    .replace(/\{d:(\d+)\}/g, (_, x) => `<bdi dir="ltr">${x}°</bdi>`)
    .replace(/\{e:([^}]+)\}/g, (_, e) => `<bdi dir="ltr">${e}</bdi>`);
  const STATUS = { mastered: ["ok", "متقنة من الجميع"], reinforce: ["w", "تحتاج تعزيز"], weak: ["r", "غير متقنة"], none: ["n", "بلا إجابات"] };
  const stPill = s => { const [c, t] = STATUS[s.status] || STATUS.none; return `<span class="skr-st ${c}">${t}</span>`; };
  const cellColor = p => p >= 100 ? ["#e3f2ec", "#0d6e6a"] : p >= 90 ? ["#bfe0d2", "#0b5a56"] : p >= 80 ? ["#f2c45a", "#4a3300"] : p >= 70 ? ["#ee9a4d", "#3d1f00"] : ["#d9534f", "#fff"];
  const barFill = s => s.status === "mastered" ? "linear-gradient(90deg,#8fc3ad,#0d6e6a)" : s.status === "weak" ? "linear-gradient(90deg,#f08a8a,#c2414b)" : "linear-gradient(90deg,#f2c45a,#b9800f)";
  const skillOf = k => d.skills.find(s => s.k === k);
  const need = () => d.skills.filter(s => s.status === "weak" || s.status === "reinforce").sort((a, b) => a.avg - b.avg);
  const SOURCE = { ai: "✦ مولّدة بالذكاء الاصطناعي من نتائج هذا الاختبار", edited: "✎ عدّلتِها", default: "خطة جاهزة من مكتبة المهارات" };

  function style() {
    if (document.getElementById("skr-css")) return;
    const css = document.createElement("style");
    css.id = "skr-css";
    css.textContent = `
.skr{padding:16px;display:grid;gap:14px}
.skr .note{font-size:12.5px}
.skr-kpis{display:grid;grid-template-columns:1.3fr repeat(4,1fr);gap:12px}
.skr-kpi{border-radius:14px;padding:12px 14px;background:var(--surface);border:1px solid var(--line);border-top-width:4px}
.skr-kpi .k{font-size:12.5px;color:var(--muted)} .skr-kpi .v{font-size:28px;font-weight:700;color:var(--ink);line-height:1.25;font-variant-numeric:tabular-nums} .skr-kpi .s{font-size:12px;color:var(--muted)}
.skr-kpi.sky{border-top-color:#3d6fd6} .skr-kpi.ok{border-top-color:var(--accent)} .skr-kpi.warn{border-top-color:#b9800f} .skr-kpi.star{border-top-color:#6b4fc9}
.skr-kpi.hero{background:linear-gradient(135deg,#2b2765,#0d6e6a);border:0;color:#fff;display:flex;gap:14px;align-items:center}
.skr-kpi.hero .k,.skr-kpi.hero .s{color:rgba(255,255,255,.82)} .skr-kpi.hero .v{color:#fff;font-size:32px}
.skr-g2{display:grid;grid-template-columns:1.05fr .95fr;gap:14px}
.skr-box{background:var(--surface);border:1px solid var(--line);border-radius:14px;padding:14px 16px;min-width:0}
.skr-box h3{font-size:15px;margin:0 0 10px;display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.skr-box h3 .tag{margin-inline-start:auto;font-size:11.5px;font-weight:500;color:var(--muted)}
.skr-dot{width:9px;height:9px;border-radius:50%;display:inline-block;background:var(--mint)}
.skr-skill{display:grid;grid-template-columns:24px 1fr auto;gap:4px 10px;align-items:center;padding:8px 0;border-bottom:1px dashed var(--line)}
.skr-skill:last-child{border-bottom:0}
.skr-skill .i{width:24px;height:24px;border-radius:7px;background:var(--accent-soft);color:var(--accent);font-size:12px;font-weight:700;display:grid;place-items:center}
.skr-skill .t{font-size:13.5px;font-weight:600} .skr-skill .t small{font-weight:400;color:var(--muted);font-size:11.5px;margin-inline:6px}
.skr-skill .p{font-weight:700;font-size:14px;font-variant-numeric:tabular-nums}
.skr-bar{grid-column:2/4;height:8px;border-radius:9px;background:var(--surface-2);border:1px solid var(--line);overflow:hidden;position:relative}
.skr-bar i{position:absolute;inset-block:0;right:0;border-radius:9px}
.skr-bar b{position:absolute;inset-block:-2px;right:90%;width:2px;background:var(--muted);opacity:.6}
.skr-st{font-size:11px;font-weight:600;border-radius:99px;padding:1px 8px;white-space:nowrap;display:inline-block}
.skr-st.ok{background:var(--good-soft);color:var(--good)} .skr-st.w{background:var(--warn-soft);color:var(--warn)} .skr-st.r{background:var(--low-soft);color:var(--low)} .skr-st.n{background:var(--surface-2);color:var(--muted)}
.skr-hmw{overflow-x:auto}
.skr-hm{border-collapse:separate;border-spacing:3px;font-size:12px;width:100%}
.skr-hm th{font-weight:600;color:var(--muted);font-size:11px}
.skr-hm td.n{white-space:nowrap;padding-inline-end:6px;max-width:150px;overflow:hidden;text-overflow:ellipsis}
.skr-hm td.c{height:20px;border-radius:5px;text-align:center;font-size:10.5px;font-weight:700;min-width:34px;font-variant-numeric:tabular-nums}
.skr-hm td.sc{font-weight:700;text-align:center;font-variant-numeric:tabular-nums}
.skr-leg{display:flex;gap:12px;font-size:11.5px;color:var(--muted);margin-top:10px;flex-wrap:wrap}
.skr-leg i{display:inline-block;width:12px;height:12px;border-radius:3px;vertical-align:-2px;margin-inline-end:4px}
.skr-mis{display:flex;gap:12px;padding:10px 12px;border-radius:12px;background:var(--warn-soft);margin-bottom:8px}
.skr-mis .ic{width:32px;height:32px;border-radius:10px;background:var(--surface);color:var(--warn);display:grid;place-items:center;font-weight:700;flex:none}
.skr-mis b{font-size:13px} .skr-mis p{font-size:12.5px;color:var(--muted);line-height:1.7;margin:2px 0 0}
.skr-mis .cnt{margin-inline-start:auto;text-align:center;flex:none} .skr-mis .cnt b{display:block;font-size:20px;color:var(--warn)} .skr-mis .cnt span{font-size:11px;color:var(--muted)}
.skr-dist{display:grid;grid-template-columns:minmax(150px,230px) 1fr 34px;gap:8px 10px;align-items:center;font-size:13px}
.skr-dist .tr{height:18px;background:var(--surface-2);border-radius:7px;position:relative;overflow:hidden}
.skr-dist .tr i{position:absolute;inset-block:0;right:0;border-radius:7px}
.skr-dist b{font-size:16px;font-variant-numeric:tabular-nums}
.skr-plan{background:var(--surface);border:1px solid var(--line);border-radius:14px}
.skr-ph{display:flex;align-items:center;gap:10px;padding:12px 16px;border-bottom:1px solid var(--line);flex-wrap:wrap}
.skr-ph h3{font-size:15px;margin:0}
.skr-badge{font-size:11.5px;font-weight:600;color:#6b4fc9;background:#f1edfc;border-radius:99px;padding:3px 10px}
@media (prefers-color-scheme: dark){.skr-badge{background:#2a2350;color:#c8bbff}}
.skr-ai{background:linear-gradient(135deg,#5b3fc4,#2b2765)!important;color:#fff!important;border:0!important}
.skr-alert{margin:10px 16px 0;padding:8px 12px;border-radius:10px;font-size:12.5px;background:var(--warn-soft);color:var(--warn)}
.skr-alert.info{background:var(--surface-2);color:var(--muted);border:1px solid var(--line)}
.skr-sum{padding:12px 16px 0;font-size:13.5px;line-height:1.9}
.skr-cols{display:grid;grid-template-columns:1fr 1fr}
.skr-col{padding:12px 16px;min-width:0} .skr-col+.skr-col{border-inline-start:1px solid var(--line)}
.skr-col h4{font-size:14px;margin:0 0 6px;display:flex;gap:8px;align-items:center;flex-wrap:wrap}
.skr-step{display:grid;grid-template-columns:66px 1fr;gap:10px;padding:10px 0;border-bottom:1px dashed var(--line)}
.skr-step:last-child{border-bottom:0}
.skr-when{font-size:11.5px;color:var(--muted);text-align:center;border-radius:10px;background:var(--surface-2);padding:6px 4px;line-height:1.45;align-self:start}
.skr-when b{display:block;color:var(--ink);font-size:13px}
.skr-what b{font-size:13.5px} .skr-what p{font-size:12.5px;color:var(--muted);line-height:1.75;margin:2px 0 0}
.skr-who{display:flex;gap:4px;flex-wrap:wrap;margin-top:5px} .skr-who span{font-size:11px;background:var(--surface-2);border:1px solid var(--line);border-radius:6px;padding:0 7px}
.skr-foot{padding:10px 16px;border-top:1px solid var(--line);font-size:12px;color:var(--muted);background:var(--surface-2);border-radius:0 0 14px 14px}
.skr-ed{display:grid;gap:8px;padding:12px 16px}
.skr-ed textarea,.skr-ed input,.skr-ed select{width:100%;font:inherit;font-size:13px}
.skr-ed textarea{min-height:58px;resize:vertical}
.skr-row{display:grid;grid-template-columns:150px 90px 70px 1fr auto;gap:6px;align-items:start;padding:8px;border:1px solid var(--line);border-radius:10px;background:var(--surface-2)}
.skr-row.en{grid-template-columns:1fr 2fr auto}
.skr-row .full{grid-column:1/-2}
.skr-ed h4{margin:6px 0 0;font-size:13.5px}
.skr-empty{padding:28px 20px;text-align:center;color:var(--muted)}
@media (max-width:1100px){.skr-kpis{grid-template-columns:repeat(2,1fr)}.skr-kpi.hero{grid-column:1/-1}.skr-g2,.skr-cols{grid-template-columns:1fr}.skr-col+.skr-col{border-inline-start:0;border-top:1px solid var(--line)}.skr-row,.skr-row.en{grid-template-columns:1fr 1fr}.skr-row .full{grid-column:1/-1}}
`;
    document.head.appendChild(css);
  }

  async function mount(host, examKey, scope) {
    style();
    // Reopening the same report keeps an edit in progress; otherwise it is fetched again, for new submissions.
    const same = key === examKey && cls === (scope || "") && d && editing;
    el = host; key = examKey; cls = scope || "";
    if (same) { render(); return; }
    editing = null; d = null; busy = false;
    el.innerHTML = '<div class="skr-empty">جاري تحليل المهارات…</div>';
    const mine = ++seq;
    try {
      const r = await api(`/exams/${encodeURIComponent(key)}/skills${cls ? `?class=${encodeURIComponent(cls)}` : ""}`);
      if (mine !== seq) return;
      d = r;
    } catch (x) {
      if (mine !== seq) return;
      el.innerHTML = `<div class="skr-empty">${x.status === 404 ? "هذا الاختبار ما له خريطة مهارات بعد." : esc((x.data?.errors || ["تعذّر تحميل تقرير المهارات. حاولي مرة ثانية."])[0])}</div>`;
      return;
    }
    render();
  }
  const reload = () => { d = null; return mount(el, key, cls); };

  function render() {
    if (!d.sat) { el.innerHTML = '<div class="skr-empty">ما فيه طالبات سلّمن الاختبار بعد. التقرير يطلع أول ما تسلّم أول طالبة.</div>'; return; }
    el.innerHTML = `<div class="skr">${kpis()}
      <div class="skr-g2">${skillsBox()}${heatBox()}</div>
      <div class="skr-g2">${misBox()}${distBox()}</div>
      ${editing ? editor() : planBox()}</div>`;
    bind();
  }

  function kpis() {
    const n = need(), ring = 2 * Math.PI * 30, mastered = d.skills.filter(s => s.status === "mastered").length;
    return `<div class="skr-kpis">
      <div class="skr-kpi hero"><svg width="74" height="74" viewBox="0 0 74 74" aria-hidden="true"><circle cx="37" cy="37" r="30" fill="none" stroke="rgba(255,255,255,.18)" stroke-width="9"/>
        <circle cx="37" cy="37" r="30" fill="none" stroke="#8fc3ad" stroke-width="9" stroke-linecap="round" stroke-dasharray="${(ring * (d.avgPct || 0)) / 100} ${ring}" transform="rotate(-90 37 37)"/></svg>
        <div><div class="k">متوسط الإتقان العام</div><div class="v">${pct(d.avgPct)}</div><div class="s">المتوسط ${d.avgScore} من ${d.exam.total} · ${d.sat} طالبة سلّمت</div></div></div>
      <div class="skr-kpi sky"><div class="k">المهارات المقيسة</div><div class="v">${d.skills.length}</div><div class="s">${d.exam.count} فقرة موزعة عليها</div></div>
      <div class="skr-kpi ok"><div class="k">متقنة من الجميع</div><div class="v">${mastered}</div><div class="s">كل طالبة ${d.thresholds.master}٪ فأعلى</div></div>
      <div class="skr-kpi warn"><div class="k">تحتاج معالجة</div><div class="v">${n.length}</div><div class="s">${d.follow.length} طالبة يحتجن متابعة</div></div>
      <div class="skr-kpi star"><div class="k">مرشحات للإثراء</div><div class="v">${d.enrich.length}</div><div class="s">أتقنّ جميع المهارات</div></div>
    </div>`;
  }

  function skillsBox() {
    return `<div class="skr-box"><h3><span class="skr-dot"></span>نسبة إتقان كل مهارة <span class="tag">الخط = حد الإتقان ${d.thresholds.master}٪</span></h3>
      ${d.skills.map((s, i) => `<div class="skr-skill" title="الفقرات: ${esc(s.items.join("، "))}"><span class="i">${i + 1}</span>
        <span class="t">${tx(s.t)}<small>درس ${esc(s.l)} · ${s.n} فقرات</small>${stPill(s)}</span><span class="p">${pct(s.avg)}</span>
        <div class="skr-bar"><i style="width:${s.avg || 0}%;background:${barFill(s)}"></i><b></b></div></div>`).join("")}</div>`;
  }

  function heatBox() {
    const rows = d.follow.slice(0, 14), more = d.follow.length - rows.length;
    const byId = Object.fromEntries(d.students.map(s => [s.id, s]));
    const body = !rows.length ? '<div class="note" style="padding:20px 0;text-align:center">كل الطالبات أتقنّ جميع المهارات 🎉</div>' : `<div class="skr-hmw"><table class="skr-hm">
      <tr><th></th>${d.skills.map((s, i) => `<th title="${esc(s.t)}">م${i + 1}</th>`).join("")}<th>الدرجة</th></tr>
      ${rows.map(f => { const st = byId[f.id]; return `<tr><td class="n" title="${esc(st.name)}${cls ? "" : ` · ${esc(Report.classLabel(st.class))}`}">${esc(short(st.name))}</td>
        ${d.skills.map(s => { const p = st.skills[s.k]; if (p == null) return '<td class="c" style="background:var(--surface-2)">—</td>';
          const [bg, fg] = cellColor(p); return `<td class="c" style="background:${bg};color:${fg}" title="${esc(s.t)}: ${p}٪">${p}</td>`; }).join("")}
        <td class="sc">${st.score}<small class="note">/${st.total}</small></td></tr>`; }).join("")}
    </table></div>`;
    return `<div class="skr-box"><h3><span class="skr-dot" style="background:#b9800f"></span>خريطة الإتقان: من يحتجن متابعة <span class="tag">مرتبة من الأقل</span></h3>${body}
      <div class="skr-leg"><span><i style="background:#bfe0d2"></i>90٪ فأعلى</span><span><i style="background:#f2c45a"></i>80–89٪</span><span><i style="background:#ee9a4d"></i>70–79٪</span><span><i style="background:#d9534f"></i>أقل من 70٪</span>
      <span style="margin-inline-start:auto">${more > 0 ? `+ ${more} طالبة أخرى في PDF · ` : ""}${d.enrich.length} طالبة أتقنّ كل المهارات</span></div></div>`;
  }

  const misLine = m => m.type === "tf" ? `في الفقرة ${m.item} اختارت ${m.count} طالبات «${esc(m.chosen)}» والصحيح «${esc(m.right)}».`
    : `في الفقرة ${m.item} اختارت ${m.count} طالبات ${rich(m.chosen)} بدل ${rich(m.right)}.`;
  function misBox() {
    const list = d.misconceptions.slice(0, 4);
    return `<div class="skr-box"><h3><span class="skr-dot" style="background:#b9800f"></span>الأخطاء الشائعة من تحليل البدائل <span class="tag">إجابة خاطئة واحدة اختارتها طالبتان فأكثر</span></h3>
      ${list.length ? list.map(m => `<div class="skr-mis"><div class="ic">!</div><div><b>${tx(skillOf(m.skill)?.t || "")}</b><p>${rich(m.q)}</p><p>${misLine(m)}</p></div>
        <div class="cnt"><b>${m.count}</b><span>طالبات</span></div></div>`).join("") : '<div class="note" style="padding:16px 0">ما فيه خطأ تكرر عند طالبتين أو أكثر. الأخطاء متفرقة.</div>'}</div>`;
  }

  function distBox() {
    const cnt = d.students.map(s => d.skills.filter(k => s.skills[k.k] != null && s.skills[k.k] < d.thresholds.master).length);
    const weakAny = d.students.filter(s => d.skills.some(k => s.skills[k.k] != null && s.skills[k.k] < d.thresholds.reinforce)).length;
    const g = [["أتقنت جميع المهارات (الإثراء)", cnt.filter(c => c === 0).length, "#6b4fc9"], ["تعزيز في مهارة واحدة", cnt.filter(c => c === 1).length, "#e0b23c"],
      ["تعزيز في مهارتين", cnt.filter(c => c === 2).length, "#ee9a4d"], ["تعزيز في 3 مهارات فأكثر", cnt.filter(c => c >= 3).length, "#d9534f"],
      [`أقل من ${d.thresholds.reinforce}٪ في مهارة أو أكثر`, weakAny, "#a83636"]];
    return `<div class="skr-box"><h3><span class="skr-dot" style="background:#6b4fc9"></span>توزيع الطالبات <span class="tag">حسب عدد المهارات تحت ${d.thresholds.master}٪</span></h3>
      <div class="skr-dist">${g.map(([t, v, c]) => `<span>${t}</span><div class="tr"><i style="width:${Math.max((v / d.sat) * 100, v ? 2 : 0)}%;background:${c}"></i></div><b style="color:${c}">${v}</b>`).join("")}</div>
      <div class="note" style="border-top:1px dashed var(--line);margin-top:12px;padding-top:8px">${d.sat} طالبة · ${esc(d.scope ? Report.classLabel(d.scope) : "جميع الفصول")}. طالبات صعوبات التعلم محسوبات بنموذجهن على المهارات نفسها.</div></div>`;
  }

  // Students a remedial step is for: those under the mastery line in its skill.
  const whoFor = k => { const s = skillOf(k); return s ? [...s.weak, ...s.reinforce] : []; };
  function planBox() {
    const p = d.plan, n = need();
    const alerts = [];
    if (p.stale) alerts.push(`<div class="skr-alert">النتائج تغيّرت بعد ${p.source === "ai" ? "توليد" : "حفظ"} هذه الخطة (سلّمت طالبات جديدات أو تغيّرت إجابات). ${d.ai ? "أعيدي التوليد أو راجعيها." : "راجعيها."}</div>`);
    if (!d.ai) alerts.push('<div class="skr-alert info">الذكاء الاصطناعي غير مفعّل في الموقع بعد، فالخطة هنا من مكتبة المهارات الجاهزة. تقدرين تعدّلينها وتعتمدينها.</div>');
    const steps = p.remedial.map(r => { const who = whoFor(r.skill);
      return `<div class="skr-step"><div class="skr-when"><b>${esc(r.session || "—")}</b>${r.minutes ? `${r.minutes} دقيقة` : ""}</div><div class="skr-what"><b>${tx(r.title)}</b><p>${tx(r.detail)}</p>
        ${who.length ? `<div class="skr-who">${who.slice(0, 10).map(s => `<span title="${s.pct}٪">${esc(short(s.name))}</span>`).join("")}${who.length > 10 ? `<span>+ ${who.length - 10}</span>` : ""}</div>` : ""}</div></div>`; }).join("");
    const recheck = p.recheck ? `<div class="skr-step"><div class="skr-when"><b>بعد أسبوع</b>إعادة قياس</div><div class="skr-what"><p>${tx(p.recheck)}</p></div></div>` : "";
    const enrich = p.enrich.map((e, i) => `<div class="skr-step"><div class="skr-when"><b>${i + 1}</b>إثراء</div><div class="skr-what"><b>${tx(e.title)}</b><p>${tx(e.detail)}</p></div></div>`).join("");
    return `<div class="skr-plan">
      <div class="skr-ph"><h3>الخطة العلاجية والخطة الإثرائية</h3><span class="skr-badge">${SOURCE[p.source] || SOURCE.default}</span>
        ${p.approved && !p.stale ? '<span class="pill good">معتمدة</span>' : '<span class="pill none">غير معتمدة</span>'}<span class="grow"></span>
        ${d.ai ? `<button class="btn sm skr-ai" data-skr-gen ${busy ? "disabled" : ""}>${busy ? "يكتب الخطة…" : p.source === "default" ? "✦ توليد بالذكاء الاصطناعي" : "✦ إعادة التوليد"}</button>` : ""}
        <button class="btn sm quiet" data-skr-edit ${busy ? "disabled" : ""}>✎ تعديل</button>
        <button class="btn sm ${p.approved && !p.stale ? "quiet" : ""}" data-skr-approve ${busy ? "disabled" : ""}>✓ ${p.approved && !p.stale ? "معتمدة" : "اعتماد الخطة"}</button>
        <button class="btn sm" data-skr-pdf>⇩ تصدير التقرير PDF</button></div>
      ${alerts.join("")}
      ${p.summary ? `<div class="skr-sum">${tx(p.summary)}</div>` : ""}
      <div class="skr-cols">
        <div class="skr-col"><h4>الخطة العلاجية <span class="skr-st w">${n.length} مهارات · ${d.follow.length} طالبة</span></h4>${steps || '<div class="note">ما فيه مهارات تحتاج معالجة.</div>'}${recheck}</div>
        <div class="skr-col"><h4>الخطة الإثرائية <span class="skr-badge">${d.enrich.length} طالبة متقنة</span></h4>${enrich || '<div class="note">ما فيه أنشطة إثرائية بعد.</div>'}
          ${d.enrich.length ? `<div class="skr-who" style="margin-top:8px">${d.enrich.map(s => `<span>${esc(short(s.name))}</span>`).join("")}</div>` : ""}</div>
      </div>
      <div class="skr-foot">${p.source === "ai" ? "✦ كُتبت الخطة آليًا من إحصاءات المهارات والأخطاء الشائعة دون إرسال أسماء الطالبات أو أرقامهن. " : ""}راجعيها وعدّليها قبل الاعتماد؛ النسخة التي في الشاشة هي التي تطلع في PDF.</div>
    </div>`;
  }

  function editor() {
    const p = editing;
    const opts = sel => `<option value="">مهارة…</option>${d.skills.map(s => `<option value="${esc(s.k)}"${s.k === sel ? " selected" : ""}>${esc(s.t)}</option>`).join("")}`;
    return `<div class="skr-plan"><div class="skr-ph"><h3>تعديل الخطة</h3><span class="grow"></span>
        <button class="btn sm quiet" data-skr-cancel>إلغاء</button><button class="btn sm" data-skr-save>حفظ التعديل</button></div>
      <div class="skr-ed">
        <h4>ملخص الأداء</h4><textarea class="in" data-f="summary" rows="3">${esc(p.summary)}</textarea>
        <h4>الخطة العلاجية</h4>
        ${p.remedial.map((r, i) => `<div class="skr-row" data-rem="${i}"><select class="in" data-f="skill">${opts(r.skill)}</select>
          <input class="in" data-f="session" value="${esc(r.session)}" placeholder="الحصة 1"><input class="in" data-f="minutes" type="number" min="0" max="90" value="${r.minutes || ""}" placeholder="دقائق">
          <input class="in" data-f="title" value="${esc(r.title)}" placeholder="عنوان الخطوة"><button class="btn sm quiet" data-del-rem="${i}" title="حذف">✕</button>
          <textarea class="in full" data-f="detail" rows="2" placeholder="النشاط">${esc(r.detail)}</textarea></div>`).join("")}
        <div><button class="btn sm quiet" data-add-rem>+ خطوة علاجية</button></div>
        <h4>إعادة القياس</h4><textarea class="in" data-f="recheck" rows="2">${esc(p.recheck)}</textarea>
        <h4>الخطة الإثرائية</h4>
        ${p.enrich.map((e, i) => `<div class="skr-row en" data-en="${i}"><input class="in" data-f="title" value="${esc(e.title)}" placeholder="عنوان النشاط">
          <textarea class="in" data-f="detail" rows="2" placeholder="التفاصيل">${esc(e.detail)}</textarea><button class="btn sm quiet" data-del-en="${i}" title="حذف">✕</button></div>`).join("")}
        <div><button class="btn sm quiet" data-add-en>+ نشاط إثرائي</button></div>
      </div></div>`;
  }
  // What the editor holds now.
  function collect() {
    const v = (root, f) => root.querySelector(`[data-f="${f}"]`)?.value ?? "";
    return {
      summary: v(el, "summary"), recheck: el.querySelector('.skr-ed > [data-f="recheck"]')?.value ?? "",
      remedial: [...el.querySelectorAll("[data-rem]")].map(r => ({ skill: v(r, "skill"), session: v(r, "session"), minutes: Number(v(r, "minutes")) || 0, title: v(r, "title"), detail: v(r, "detail") })),
      enrich: [...el.querySelectorAll("[data-en]")].map(r => ({ title: v(r, "title"), detail: v(r, "detail") })),
    };
  }
  const plainPlan = p => ({ summary: p.summary, remedial: p.remedial, recheck: p.recheck, enrich: p.enrich });

  // A save or generation belongs to the report it started on: after a switch of exam or class its answer is dropped.
  async function save(body, done) {
    const mine = seq, k = key, c = cls;
    busy = true; render();
    try {
      const r = await api(`/exams/${encodeURIComponent(k)}/plan`, { method: "PUT", body: { class: c, basis: d.hash, ...body } });
      if (mine !== seq) return;
      d.plan = { ...d.plan, ...r.plan }; editing = null; toast(done);
    } catch (x) { if (mine === seq) toast((x.data?.errors || ["تعذّر الحفظ"])[0]); }
    if (mine !== seq) return;
    busy = false; render();
  }

  function bind() {
    const q = s => el.querySelector(s);
    if (editing) {
      const keep = () => { editing = collect(); };
      q("[data-skr-cancel]").onclick = () => { editing = null; render(); };
      q("[data-skr-save]").onclick = () => save({ plan: collect(), edited: true, approved: false }, "حفظتي التعديل. اعتمديها لما تخلصين.");
      q("[data-add-rem]").onclick = () => { keep(); editing.remedial.push({ skill: need()[0]?.k || "", session: "", minutes: 15, title: "", detail: "" }); render(); };
      q("[data-add-en]").onclick = () => { keep(); editing.enrich.push({ title: "", detail: "" }); render(); };
      el.querySelectorAll("[data-del-rem]").forEach(b => b.onclick = () => { keep(); editing.remedial.splice(+b.dataset.delRem, 1); render(); });
      el.querySelectorAll("[data-del-en]").forEach(b => b.onclick = () => { keep(); editing.enrich.splice(+b.dataset.delEn, 1); render(); });
      return;
    }
    if (!q("[data-skr-edit]")) return;
    q("[data-skr-edit]").onclick = () => { editing = JSON.parse(JSON.stringify(plainPlan(d.plan))); render(); };
    q("[data-skr-approve]").onclick = async () => {
      if (d.plan.approved && !d.plan.stale) return toast("الخطة معتمدة. أي تعديل يرجعها غير معتمدة لين تعتمدينها.");
      if (!(await confirmBox("اعتماد الخطة؟", "تطلع الخطة بهذا الشكل في تقرير PDF مع توقيعك.", "اعتماد"))) return;
      save({ plan: plainPlan(d.plan), approved: true }, "اعتمدتي الخطة");
    };
    q("[data-skr-pdf]").onclick = () => exportPdf();
    q("[data-skr-gen]")?.addEventListener("click", async () => {
      if (d.plan.source !== "default" && !(await confirmBox("إعادة توليد الخطة؟", `تنكتب خطة جديدة مكان الحالية${d.plan.source === "edited" ? " وتروح تعديلاتك عليها" : ""}${d.plan.approved ? "، وترجع غير معتمدة" : ""}.`, "توليد"))) return;
      const mine = seq, k = key, c = cls;
      busy = true; render();
      try {
        const r = await api(`/exams/${encodeURIComponent(k)}/plan/generate`, { method: "POST", body: { class: c } });
        if (mine !== seq) return;
        d.plan = r.plan; toast("جهزت الخطة. راجعيها واعتمديها.");
      } catch (x) { if (mine === seq) toast((x.data?.errors || ["تعذّر توليد الخطة"])[0]); }
      if (mine !== seq) return;
      busy = false; render();
    });
  }

  // ---------- The A4 report, printed by the browser ("حفظ بصيغة PDF") ----------
  function exportPdf() {
    const p = d.plan, n = need(), ex = d.exam, origin = location.origin;
    const scope = d.scope ? Report.classLabel(d.scope) : "جميع الفصول";
    const on = cal => new Date().toLocaleDateString(`ar-SA-u-ca-${cal}-nu-latn`, { day: "numeric", month: "long", year: "numeric" });
    const issued = `${on("islamic-umalqura")} (${on("gregory")})`;
    const byId = Object.fromEntries(d.students.map(s => [s.id, s]));
    const mastered = d.skills.filter(s => s.status === "mastered").length;
    const rh = (t, side) => `<div class="rh"><b>${t}</b>${side ? `<span>${side}</span>` : ""}</div>`;
    const ORD = ["أولًا", "ثانيًا", "ثالثًا", "رابعًا", "خامسًا", "سادسًا", "سابعًا"];
    let o = 0;
    const sec = (t, side) => rh(`${ORD[o++]}: ${t}`, side);
    const card = (s, i) => {
      const mis = d.misconceptions.filter(m => m.skill === s.k).slice(0, 2);
      return `<div class="sk"><div class="hd"><span class="no">${i + 1}</span><b>${tx(s.t)}</b><span class="ls">درس ${esc(s.l)}</span><span class="pc ${s.status}">${pct(s.avg)}</span></div><div class="bd">
        <div class="facts"><div>الفقرات<b>${esc(s.items.join("، "))}</b></div><div>غير متقنة / تعزيز<b>${s.weak.length} / ${s.reinforce.length} طالبة</b></div><div>المتطلب السابق<b>${tx(s.pre)}</b></div><div>المجال<b>${esc(s.dom)}</b></div></div>
        <div class="ds">${tx(s.desc)}</div>
        ${s.weak.length ? `<div class="who"><span class="lab r">غير متقنة:</span> ${s.weak.map(x => esc(short(x.name))).join("، ")}</div>` : ""}
        ${s.reinforce.length ? `<div class="who"><span class="lab">يحتجن تعزيزًا:</span> ${s.reinforce.map(x => esc(short(x.name))).join("، ")}</div>` : ""}
        ${mis.map(m => `<div class="mc">الخطأ الشائع: ${misLine(m)}</div>`).join("")}
        <div class="ml">أساليب المعالجة المقترحة</div><ol>${s.methods.map(x => `<li>${tx(x)}</li>`).join("")}</ol></div></div>`;
    };
    const tone = s => s.status === "mastered" ? "linear-gradient(90deg,#8fc3ad,#0d6e6a)" : s.status === "weak" ? "linear-gradient(90deg,#f08a8a,#c2414b)" : "linear-gradient(90deg,#f2c45a,#b9800f)";
    const html = `<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><title>تقرير المهارات - ${esc(ex.title)}</title>
<link href="https://fonts.googleapis.com/css2?family=IBM+Plex+Sans+Arabic:wght@400;500;600;700&display=swap" rel="stylesheet">
<style>${PDF_CSS}</style></head><body>
<div class="ph"><div class="logos"><img src="${origin}/img/moe.webp" alt=""><i></i><img src="${origin}/img/school.webp" alt=""></div>
  <div class="gov"><b>وزارة التعليم</b><span>الإدارة العامة للتعليم بمنطقة الرياض</span><span>الثانوية الثامنة والخمسون بعد المائة</span></div>
  <div class="rt">${esc(ex.semester || "")}<br>${esc(ex.gradeLabel)}<br>${on("islamic-umalqura")}</div><div class="sadu"></div></div>
<main>
<div class="ttl"><span class="pill">تقرير تحليلي للاختبار</span><h1>تقرير المهارات والخطط العلاجية والإثرائية</h1><p>${tx(ex.title)}</p></div>
<div class="meta"><span>المادة: <b>${esc(ex.subject)}</b></span><span>الصف: <b>${esc(ex.gradeLabel)}</b></span><span>النطاق: <b>${esc(scope)}</b></span>${d.teacher ? `<span>المعلمة: <b>${esc(d.teacher)}</b></span>` : ""}<span>الدرجة: <b>${ex.total}</b></span><span>الفقرات: <b>${ex.count}</b></span></div>
<div class="rk"><div class="a"><b>${d.sat}</b><span>عدد الطالبات</span></div><div class="e"><b>${pct(d.avgPct)}</b><span>متوسط الإتقان</span></div>
  <div class="b"><b>${mastered} من ${d.skills.length}</b><span>مهارات متقنة من الجميع</span></div><div class="c"><b>${n.length}</b><span>مهارات تحتاج معالجة</span></div><div class="d"><b>${d.enrich.length}</b><span>مرشحات للإثراء</span></div></div>
${p.summary ? `${sec("ملخص الأداء")}<p class="sum">${tx(p.summary)}</p>` : ""}
${sec("نسبة إتقان كل مهارة", `حد الإتقان ${d.thresholds.master}٪ · التعزيز ${d.thresholds.reinforce}–${d.thresholds.master - 1}٪`)}
<div class="rbars">${d.skills.map(s => `<div class="rb"><span>${tx(s.t)}</span><div class="tr"><i style="width:${s.avg || 0}%;background:${tone(s)}"></i><em></em></div><b>${pct(s.avg)}</b>${stPill(s)}</div>`).join("")}</div>
${sec("تفصيل المهارات")}
<table class="rt"><tr><th>م</th><th>المهارة</th><th>الدرس</th><th>الفقرات</th><th>متوسط الإتقان</th><th>متقنة</th><th>تعزيز</th><th>غير متقنة</th><th>الحالة</th></tr>
${d.skills.map((s, i) => `<tr><td>${i + 1}</td><td class="l">${tx(s.t)}</td><td>${esc(s.l)}</td><td class="sm">${esc(s.items.join("، "))}</td><td><b>${pct(s.avg)}</b></td><td>${s.mastered}</td><td>${s.reinforce.length || "—"}</td><td>${s.weak.length || "—"}</td><td>${stPill(s)}</td></tr>`).join("")}</table>
${sec("الطالبات اللاتي يحتجن متابعة", d.follow.length ? `${d.follow.length} طالبة · مرتبة من الأقل` : "")}
${d.follow.length ? `<table class="rt"><tr><th>م</th><th>الطالبة</th>${d.scope ? "" : "<th>الفصل</th>"}<th>الدرجة</th><th>المهارات تحت ${d.thresholds.master}٪ (رقمها في الجدول ثالثًا)</th></tr>
${d.follow.map((f, i) => `<tr><td>${i + 1}</td><td class="l nw">${esc(byId[f.id].name)}</td>${d.scope ? "" : `<td class="nw">${esc(Report.shortClass(f.class))}</td>`}<td class="nw"><b>${f.score}</b> / ${f.total}</td>
  <td class="l">${f.skills.map(k => { const v = byId[f.id].skills[k]; return `<span class="chip ${v < d.thresholds.reinforce ? "lo" : "mid"}">م${d.skills.findIndex(x => x.k === k) + 1} · ${v}٪</span>`; }).join(" ")}</td></tr>`).join("")}</table>`
      : '<p class="sum">كل الطالبات أتقنّ جميع المهارات.</p>'}
${n.length ? `${sec("المهارات التي تحتاج إلى معالجة", "مرتبة من الأضعف")}${n.map(card).join("")}` : ""}
${sec("الخطة العلاجية", p.source === "ai" ? '<span class="aib">✦ مولّدة بالذكاء الاصطناعي' + (p.approved ? " ومعتمدة من المعلمة" : "") + "</span>" : p.approved ? "معتمدة من المعلمة" : "")}
${p.remedial.length ? `<div class="wk">${p.remedial.map(r => `<div><span class="tg">${esc(r.session || "")}${r.minutes ? ` · ${r.minutes} د` : ""}</span><b>${tx(r.title)}</b>${tx(r.detail)}
  ${whoFor(r.skill).length ? `<div class="wn">${whoFor(r.skill).map(s => esc(short(s.name))).join("، ")}</div>` : ""}</div>`).join("")}
  ${p.recheck ? `<div class="re"><span class="tg">بعد أسبوع</span><b>إعادة القياس</b>${tx(p.recheck)}</div>` : ""}</div>` : '<p class="sum">ما فيه مهارات تحتاج معالجة.</p>'}
${sec("الخطة الإثرائية للمتفوقات", `${d.enrich.length} طالبة`)}
${p.enrich.length ? `<div class="en">${p.enrich.map(e => `<div><b>${tx(e.title)}</b>${tx(e.detail)}</div>`).join("")}</div>` : ""}
${d.enrich.length ? `<div class="names"><b>المرشحات:</b> ${d.enrich.map(s => esc(short(s.name))).join("، ")}.</div>` : ""}
<div class="note">${p.source === "ai" ? "✦ أُعدّ هذا التقرير آليًا من إجابات الطالبات في الاختبار التفاعلي، والخطط مولّدة بالذكاء الاصطناعي من الإحصاءات دون أسماء الطالبات" + (p.approved ? "، وراجعتها المعلمة واعتمدتها." : "، ولم تعتمدها المعلمة بعد.") : `أُعدّ هذا التقرير آليًا من إجابات الطالبات في الاختبار التفاعلي${p.approved ? "، واعتمدت المعلمة الخطط." : "."}`}</div>
<div class="sig"><div><b>معلمة المادة</b><span>${esc(d.teacher || "")}</span></div><div><b>مديرة المدرسة</b><span>${esc(d.principal || "")}</span></div></div>
</main>
<div class="pf"><span>الثانوية الثامنة والخمسون بعد المائة · تقرير المهارات</span><span>تاريخ الإصدار: ${issued}</span></div>
<script>Promise.all([document.fonts.ready,...[...document.images].map(i=>i.complete?0:new Promise(r=>{i.onload=i.onerror=r}))]).then(()=>setTimeout(()=>print(),250));<\/script>
</body></html>`;
    const w = window.open("", "_blank");
    if (!w) return toast("المتصفح منع النافذة. اسمحي بالنوافذ المنبثقة لهذا الموقع.");
    w.document.write(html);
    w.document.close();
  }

  const PDF_CSS = `
@page{size:A4;margin:10mm 0 12mm;@bottom-center{content:"تقرير المهارات · صفحة " counter(page) " من " counter(pages);font:9px "IBM Plex Sans Arabic",Tahoma,sans-serif;color:#667085}}
@page :first{margin-top:0}
*{box-sizing:border-box;margin:0;padding:0;-webkit-print-color-adjust:exact;print-color-adjust:exact}
:root{--navy:#2b2765;--teal:#0d6e6a;--mint:#8fc3ad;--mint-soft:#eaf5f0;--ink:#1d2433;--muted:#667085;--line:#e4e8ee;--gold:#b9800f;--gold-soft:#fdf3dc;--rose:#c2414b;--rose-soft:#fdecee;--sky:#3d6fd6;--sky-soft:#eaf0fd;--violet:#6b4fc9;--violet-soft:#f1edfc}
html,body{background:#fff}
body{font-family:"IBM Plex Sans Arabic",Tahoma,sans-serif;color:var(--ink);width:210mm;margin:0 auto}
bdi{unicode-bidi:isolate}
.ph{background:var(--navy);color:#fff;height:112px;position:relative;display:flex;align-items:center;padding:0 34px;gap:18px;overflow:hidden}
.ph::before{content:"";position:absolute;left:-60px;top:-80px;width:300px;height:300px;border-radius:50%;background:radial-gradient(circle,rgba(143,195,173,.35),transparent 65%)}
.ph .sadu{position:absolute;left:0;right:0;bottom:0;height:9px;background:repeating-linear-gradient(90deg,var(--mint) 0 18px,var(--teal) 18px 36px,#fff 36px 38px)}
.logos{background:#fff;border-radius:12px;padding:7px 10px;display:flex;gap:10px;align-items:center;z-index:1}
.logos img{height:46px} .logos i{width:1px;height:38px;background:#e3e6ee}
.gov{z-index:1;line-height:1.55} .gov b{font-size:15px;display:block} .gov span{font-size:11.5px;opacity:.8;display:block}
.ph .rt{margin-inline-start:auto;text-align:left;z-index:1;font-size:11px;opacity:.88;line-height:1.7}
main{padding:18px 34px 10px}
.ttl{text-align:center;margin-bottom:12px}
.ttl .pill{display:inline-block;background:var(--mint-soft);color:var(--teal);font-weight:600;font-size:11.5px;border-radius:999px;padding:2px 12px;margin-bottom:5px}
.ttl h1{font-size:23px;color:var(--navy);line-height:1.35} .ttl p{font-size:13px;color:var(--muted)}
.meta{display:flex;flex-wrap:wrap;gap:6px;justify-content:center;margin-bottom:14px}
.meta span{font-size:11px;border:1px solid var(--line);border-radius:999px;padding:2px 10px;color:#444} .meta b{color:var(--navy);font-weight:600}
.rk{display:grid;grid-template-columns:repeat(5,1fr);gap:8px;margin-bottom:8px}
.rk div{border-radius:11px;padding:9px 6px;text-align:center} .rk b{display:block;font-size:21px;line-height:1.25} .rk span{font-size:10.5px;color:#444}
.rk .a{background:var(--sky-soft)} .rk .a b{color:var(--sky)} .rk .b{background:var(--mint-soft)} .rk .b b{color:var(--teal)}
.rk .c{background:var(--gold-soft)} .rk .c b{color:var(--gold)} .rk .d{background:var(--violet-soft)} .rk .d b{color:var(--violet)} .rk .e{background:#eceaf6} .rk .e b{color:var(--navy)}
.rh{display:flex;align-items:center;gap:8px;background:linear-gradient(90deg,#fff,#f3f2fa);border-inline-start:4px solid var(--navy);border-radius:8px;padding:6px 12px;margin:14px 0 9px;break-after:avoid}
.rh b{font-size:13.5px;color:var(--navy)} .rh span{margin-inline-start:auto;font-size:10.5px;color:var(--muted)}
.aib{color:var(--violet);background:var(--violet-soft);border-radius:999px;padding:1px 8px;font-weight:600}
.sum{font-size:12px;line-height:1.95;color:#333;text-align:justify}
.rbars{display:grid;gap:6px}
.rb{display:grid;grid-template-columns:210px 1fr 48px 96px;gap:8px;align-items:center;font-size:11.5px}
.rb .tr{height:9px;background:#eef0f4;border-radius:9px;overflow:hidden;position:relative}
.rb .tr i{position:absolute;inset-block:0;right:0;border-radius:9px} .rb .tr em{position:absolute;inset-block:0;right:90%;width:2px;background:rgba(43,39,101,.4)}
.rb b{text-align:left}
.skr-st{font-size:10px;font-weight:600;border-radius:999px;padding:1px 8px;white-space:nowrap;display:inline-block;text-align:center}
.skr-st.ok{background:var(--mint-soft);color:var(--teal)} .skr-st.w{background:var(--gold-soft);color:var(--gold)} .skr-st.r{background:var(--rose-soft);color:var(--rose)} .skr-st.n{background:#f1f2f6;color:var(--muted)}
table.rt{width:100%;border-collapse:separate;border-spacing:0;font-size:11px;border:1px solid var(--line);border-radius:9px;overflow:hidden}
table.rt th{background:var(--navy);color:#fff;font-weight:600;padding:6px;font-size:10.5px}
table.rt td{padding:5px 6px;border-top:1px solid var(--line);text-align:center;line-height:1.55}
table.rt td.l{text-align:right} table.rt td.sm{font-size:10px} table.rt tr{break-inside:avoid}
table.rt tr:nth-child(even) td{background:#fafbfd}
.lo{color:var(--rose);font-weight:700} .mid{color:var(--gold);font-weight:600}
.sk{border:1px solid var(--line);border-radius:11px;margin-bottom:10px;overflow:hidden;break-inside:avoid}
.sk .hd{display:flex;align-items:center;gap:9px;padding:7px 12px;background:#f7f7fc;border-bottom:1px solid var(--line)}
.sk .no{width:22px;height:22px;border-radius:7px;background:var(--navy);color:#fff;font-size:11.5px;font-weight:700;display:grid;place-items:center}
.sk .hd b{font-size:13px;color:var(--navy)} .sk .ls{font-size:10.5px;color:var(--muted)}
.sk .pc{margin-inline-start:auto;font-weight:700;font-size:15px;color:var(--gold)} .sk .pc.weak{color:var(--rose)}
.sk .bd{padding:8px 12px}
.facts{display:grid;grid-template-columns:repeat(4,1fr);gap:6px;margin-bottom:6px}
.facts div{background:#f6f7fa;border-radius:7px;padding:4px 8px;font-size:10px;color:var(--muted)} .facts b{display:block;color:var(--ink);font-size:11px}
.ds{font-size:11px;color:#444;line-height:1.75}
.who{font-size:11px;line-height:1.8;margin-top:3px} .lab{color:var(--gold);font-weight:700} .lab.r{color:var(--rose)}
.mc{font-size:10.8px;background:#fff8e8;border-radius:7px;padding:4px 9px;margin-top:5px;color:#7a5a12;line-height:1.7}
.sk ol{margin:5px 18px 0 0;font-size:11px;line-height:1.75;color:#333} .sk li::marker{color:var(--teal);font-weight:700}
.ml{font-size:11px;font-weight:700;color:var(--teal);margin-top:5px}
.wk{display:grid;grid-template-columns:repeat(2,1fr);gap:7px}
.wk>div{border:1px solid var(--line);border-radius:10px;padding:7px 10px;font-size:10.8px;line-height:1.75;color:#444;break-inside:avoid}
.wk b{display:block;font-size:12px;color:var(--navy)}
.tg{display:inline-block;font-size:9.5px;border-radius:999px;padding:0 8px;margin-bottom:3px;font-weight:600;background:var(--gold-soft);color:var(--gold)}
.wk .re .tg{background:var(--mint-soft);color:var(--teal)}
.wn{font-size:10px;color:var(--muted);margin-top:3px}
.en{display:grid;grid-template-columns:1fr 1fr;gap:8px}
.en div{border-radius:11px;padding:7px 11px;background:var(--violet-soft);font-size:10.8px;line-height:1.75;color:#3d3566;break-inside:avoid} .en b{display:block;font-size:12px;color:var(--violet)}
.names{font-size:10.5px;color:#555;line-height:1.8;margin-top:6px} .names b{color:var(--violet)}
.note{border:1px dashed #c9c1ee;background:#faf8ff;border-radius:9px;padding:6px 11px;font-size:10.5px;color:#5a4f8a;margin-top:12px}
.sig{display:grid;grid-template-columns:1fr 1fr;gap:60px;padding:16px 40px 6px;text-align:center;font-size:12px;break-inside:avoid}
.sig b{display:block;color:var(--navy);margin-bottom:22px} .sig span{display:block;border-top:1.5px solid var(--mint);padding-top:5px;color:#444}
.pf{height:11mm;margin-top:14px;break-inside:avoid;background:linear-gradient(90deg,var(--teal),var(--navy));color:#fff;display:flex;align-items:center;justify-content:space-between;padding:0 34px;font-size:10px}
@media screen{body{box-shadow:0 0 0 1px #ddd;margin:20px auto}}
td.nw{white-space:nowrap}
.chip{display:inline-block;font-size:10px;border-radius:999px;padding:0 7px;margin:1px 0;background:var(--gold-soft)} .chip.lo{background:var(--rose-soft)}`;

  const reset = () => { key = ""; cls = ""; d = null; editing = null; busy = false; seq++; };
  return { mount, reload, reset, editing: () => !!editing };
})();
