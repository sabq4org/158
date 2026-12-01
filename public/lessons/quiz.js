// Saves a lesson's quiz score for the student's teacher. Before the quiz the student types her national ID (or picks
// practice without saving); the quiz stays hidden until she does, so the first attempt the teacher reads is a real one.
// Each lesson calls LessonQuiz.gate(key, quizElement, restart) once, LessonQuiz.answer(...) as each question is answered,
// and LessonQuiz.done(right) when a quiz ends. The answers go with the score, so the teacher sees what each student chose.
// Styles follow the lesson's own text colour, so the box sits on light pages and on the dark observatory alike.
const LessonQuiz = (() => {
  const KEY = "lessonStudent";
  const toLatin = s => String(s ?? "").replace(/[٠-٩]/g, d => "٠١٢٣٤٥٦٧٨٩".indexOf(d));
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const store = {
    get() { try { return JSON.parse(sessionStorage.getItem(KEY)) || null; } catch { return null; } },
    set(v) { try { v ? sessionStorage.setItem(KEY, JSON.stringify(v)) : sessionStorage.removeItem(KEY); } catch {} },
  };
  let lesson = null, box = null, target = null, restart = null, mode = null, who = null;
  let picks = new Map();

  // The lessons write math as HTML (powers in <sup>, fractions in .fr, roots in .sq, LTR runs in .m). The teacher's panel
  // gets it as plain text: powers as ², fractions as a/b, roots as √, and each math run wrapped in a left-to-right isolate.
  const SUP = { 0: "⁰", 1: "¹", 2: "²", 3: "³", 4: "⁴", 5: "⁵", 6: "⁶", 7: "⁷", 8: "⁸", 9: "⁹", "-": "⁻", "−": "⁻", "+": "⁺", "(": "⁽", ")": "⁾", n: "ⁿ" };
  const SUB = { 0: "₀", 1: "₁", 2: "₂", 3: "₃", 4: "₄", 5: "₅", 6: "₆", 7: "₇", 8: "₈", 9: "₉" };
  const simple = t => /^[\w.²³¹⁰⁴-⁹ⁿ⁻]+$/.test(t);
  function flat(n) {
    if (n.nodeType === 3) return n.nodeValue;
    if (n.nodeType !== 1) return "";
    const tag = n.tagName.toLowerCase(), kids = () => [...n.childNodes].map(flat).join("");
    if (tag === "svg" || tag === "script" || tag === "style" || n.classList.contains("why")) return "";
    // The option's letter (أ ب ج د) is its place on screen, not part of the answer.
    if (tag === "b" && /^[أبجد]$/.test(n.textContent.trim()) && n.parentElement?.classList.contains("opt") && n === n.parentElement.firstElementChild) return "";
    if (tag === "sup" || tag === "sub") {
      const t = kids().trim(), map = tag === "sup" ? SUP : SUB;
      return [...t].every(c => map[c]) ? [...t].map(c => map[c]).join("") : `${tag === "sup" ? "^" : "_"}(${t})`;
    }
    if (n.classList.contains("fr")) {
      // A part of more than one term goes in brackets: 6x³/y³, but 4/(x + 2).
      const [a = "", b = ""] = [...n.children].map(c => flat(c).trim()), w = t => (/[\s+−=-]/.test(t) ? `(${t})` : t);
      // Followed straight by a factor (½x²), the whole fraction goes in brackets: (1/2)x².
      const f = `${w(a)}/${w(b)}`, after = n.nextSibling?.textContent || "";
      return after && !/^[\s)+−=-]/.test(after) ? `(${f})` : f;
    }
    if (n.classList.contains("sq")) { const t = [...n.children].map(flat).join("").trim(); return simple(t) ? `√${t}` : `√(${t})`; }
    if (n.classList.contains("m")) return `\u2066${kids()}\u2069`;
    if (tag === "br") return " ";
    return kids();
  }
  function plain(v, question) {
    if (question) return plain(v).replace(/^\d+\s*[.)]\s+(?=\D)/, "");
    if (v == null) return "";
    if (Array.isArray(v)) return v.map(x => plain(x)).filter(Boolean).join(" ");
    let el = v;
    if (typeof v === "string") { el = document.createElement("template"); el.innerHTML = v; el = el.content; }
    return [...(el.nodeType === 11 ? el.childNodes : [el])].map(flat).join("")
      .replace(/[\u200b\u00ad]/g, "").replace(/\s+/g, " ").trim().slice(0, 400);
  }

  const css = `
.lq { border: 1.5px dashed color-mix(in srgb, currentColor 35%, transparent); border-radius: 16px; padding: 16px 18px; margin: 0 0 14px;
  background: color-mix(in srgb, currentColor 5%, transparent); font-family: inherit; line-height: 1.7; }
.lq h3 { margin: 0 0 4px; font-size: 17px; }
.lq p { margin: 0 0 10px; opacity: .85; font-size: 14.5px; }
.lq form { display: flex; gap: 8px; flex-wrap: wrap; align-items: center; }
.lq input { font: inherit; font-size: 17px; letter-spacing: 1px; direction: ltr; text-align: center; width: 13ch; max-width: 100%; padding: 8px 12px;
  border-radius: 10px; border: 1.5px solid color-mix(in srgb, currentColor 30%, transparent); background: color-mix(in srgb, currentColor 4%, Canvas); color: inherit; }
.lq input:focus { outline: 2px solid color-mix(in srgb, currentColor 55%, transparent); outline-offset: 1px; }
.lq button { font: inherit; font-weight: 700; cursor: pointer; border-radius: 10px; padding: 8px 18px; border: 0; background: #0f766e; color: #fff; }
.lq button.lq-link { background: none; color: inherit; text-decoration: underline; font-weight: 500; padding: 8px 6px; opacity: .8; }
.lq button:disabled { opacity: .6; cursor: default; }
.lq .lq-err { color: #c2410c; font-size: 14px; margin: 8px 0 0; }
.lq .lq-row { display: flex; gap: 10px; align-items: center; flex-wrap: wrap; justify-content: space-between; }
.lq .lq-badge { display: inline-block; font-weight: 700; padding: 2px 10px; border-radius: 99px; background: color-mix(in srgb, #0f766e 18%, transparent); }
.lq.on { border-style: solid; }
.lq-toast { position: fixed; z-index: 50; bottom: max(18px, env(safe-area-inset-bottom)); inset-inline: 16px; margin: 0 auto; max-width: 420px; padding: 12px 16px;
  border-radius: 14px; background: #0f3d3a; color: #fff; font-family: inherit; font-size: 15px; line-height: 1.6; text-align: center;
  box-shadow: 0 12px 30px -10px rgba(0, 0, 0, .5); transition: opacity .3s, transform .3s; }
.lq-toast.err { background: #9a3412; }
.lq-toast.off { opacity: 0; transform: translateY(10px); pointer-events: none; }`;

  function api(path, body) {
    return fetch(path, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) })
      .then(async r => { const d = await r.json().catch(() => ({})); if (!r.ok) throw Object.assign(new Error(d.error || "error"), { status: r.status, code: d.error }); return d; });
  }

  const saved = () => who?.results?.[lesson.key];
  // The quiz ends far below the box, so its outcome also shows for a moment at the bottom of the screen.
  function toast(html, err) {
    document.querySelector(".lq-toast")?.remove();
    const t = document.createElement("div"); t.className = "lq-toast off" + (err ? " err" : ""); t.setAttribute("role", "status"); t.innerHTML = html;
    document.body.appendChild(t); requestAnimationFrame(() => t.classList.remove("off"));
    setTimeout(() => { t.classList.add("off"); setTimeout(() => t.remove(), 400); }, 5000);
  }
  const savedText = r => `${r.score} من ${r.total}`;

  function show(open, fresh = true) {
    target.hidden = !open;
    if (open && fresh && restart) restart();
  }

  function drawAsk(err) {
    mode = null; box.classList.remove("on");
    box.innerHTML = `<h3>📝 سجّلي درجتك عند معلمتك</h3>
      <p>اكتبي رقم هويتك قبل ما تبدئين، وتنحفظ درجة <b>أول محاولة</b> عند معلمتك. بعدها تقدرين تعيدين الاختبار للتدريب.</p>
      <form novalidate><input inputmode="numeric" autocomplete="off" maxlength="10" placeholder="رقم الهوية" aria-label="رقم الهوية">
        <button type="submit">ابدئي الاختبار</button><button type="button" class="lq-link" data-practice>تدرّبي بدون تسجيل</button></form>
      ${err ? `<p class="lq-err" role="alert">${esc(err)}</p>` : ""}`;
    const form = box.querySelector("form"), input = form.querySelector("input");
    input.addEventListener("input", () => { input.value = toLatin(input.value).replace(/\D/g, "").slice(0, 10); });
    form.onsubmit = async e => {
      e.preventDefault();
      const id = toLatin(input.value).replace(/\D/g, "");
      if (id.length < 9) return drawAsk("رقم الهوية لازم يكون ١٠ أرقام.");
      const btn = form.querySelector("button[type=submit]"); btn.disabled = true; btn.textContent = "لحظة…";
      try {
        const d = await api("/api/lessons/student", { id, lesson: lesson.key });
        who = { id, name: d.name, grade: d.grade || null, gradeLabel: d.gradeLabel || "", results: d.results || {} }; store.set(who);
        lesson.fits = d.fits !== false; lesson.gradeLabel = d.lessonGrade || ""; lesson.open = d.open !== false;
        drawReady();
      } catch (x) {
        drawAsk(x.status === 404 ? "ما لقينا هذا الرقم بين الطالبات. تأكدي منه أو اسألي معلمتك." : x.status === 429 ? "محاولات كثيرة، انتظري شوي وجربي." : "تعذّر الاتصال. تأكدي من الإنترنت وجربي مرة ثانية.");
      }
    };
    form.querySelector("[data-practice]").onclick = () => { mode = "practice"; drawPractice(); };
    show(false);
  }

  // Each grade has its own lessons. A student who opens another grade's lesson (from a shared link) can still practise,
  // but nothing is saved: the server refuses it too.
  function drawOtherGrade() {
    mode = "practice"; box.classList.add("on");
    box.innerHTML = `<div class="lq-row"><div><h3>هذا الدرس مو لصفك</h3>
      <p>الدرس ${lesson.gradeLabel ? `للصف ${esc(lesson.gradeLabel)}` : "لصف ثاني"}، فدرجتك فيه ما تنحفظ. تقدرين تتدربين عليه، ودروس صفك تلقينها في <a href="/lessons">مكتبة الدروس</a>.</p></div>
      <button type="button" class="lq-link" data-out>مو أنا؟</button></div>`;
    box.querySelector("[data-out]").onclick = () => { who = null; store.set(null); drawAsk(); };
    show(true);
  }

  // The teacher hid the lesson or its time ended while the page was open: she can still practise, nothing is saved.
  function drawClosed() {
    mode = "practice"; box.classList.add("on");
    box.innerHTML = `<div class="lq-row"><div><h3>🔒 الدرس انقفل</h3>
      <p>معلمتك قفلت هذا الدرس، فدرجتك فيه ما تنحفظ. تقدرين تتدربين على الاختبار.</p></div>
      <button type="button" class="lq-link" data-out>مو أنا؟</button></div>`;
    box.querySelector("[data-out]").onclick = () => { who = null; store.set(null); drawAsk(); };
    show(true, false);
  }

  function drawReady(fresh = true) {
    if (lesson.fits === false) return drawOtherGrade();
    if (lesson.open === false) return drawClosed();
    mode = "save"; box.classList.add("on");
    const r = saved();
    box.innerHTML = `<div class="lq-row"><div><h3>أهلًا يا ${esc(who.name)} 👋</h3>
      <p>${r ? `درجتك المحفوظة في هذا الدرس <span class="lq-badge">${savedText(r)}</span>. أي محاولة جديدة للتدريب وما تغيّر درجتك.` : "حلّي الاختبار تحت، ودرجتك تنحفظ عند معلمتك أول ما تخلصين."}</p></div>
      <button type="button" class="lq-link" data-out>مو أنا؟</button></div>`;
    box.querySelector("[data-out]").onclick = () => { who = null; store.set(null); drawAsk(); };
    show(true, fresh);
  }

  function drawPractice() {
    box.classList.add("on");
    box.innerHTML = `<div class="lq-row"><p style="margin:0">وضع التدريب: درجتك ما تنحفظ.</p><button type="button" class="lq-link" data-back>أبغى أسجّل درجتي</button></div>`;
    box.querySelector("[data-back]").onclick = () => drawAsk();
    show(true);
  }

  // Opened from a teacher's public page (?share=1): a visiting teacher tries the quiz, and nothing is saved or asked.
  function drawShare() {
    mode = "practice"; box.classList.add("on");
    box.innerHTML = `<p style="margin:0">👀 وضع العرض: الاختبار للتجربة، وما تنحفظ فيه أي درجة.</p>`;
    show(true);
  }

  function gate(key, el, onRestart) {
    lesson = { key }; target = el; restart = onRestart || null;
    if (!document.getElementById("lq-css")) document.head.insertAdjacentHTML("beforeend", `<style id="lq-css">${css}</style>`);
    box = document.createElement("div"); box.className = "lq"; box.setAttribute("aria-live", "polite");
    el.parentNode.insertBefore(box, el);
    if (new URLSearchParams(location.search).get("share") === "1") return drawShare();
    who = store.get();
    if (!who) return drawAsk();
    // Her scores may have changed in another tab: read them again before the quiz opens.
    drawReady();
    api("/api/lessons/student", { id: who.id, lesson: key }).then(d => {
      who.results = d.results || {}; who.grade = d.grade || null; who.gradeLabel = d.gradeLabel || ""; store.set(who);
      lesson.fits = d.fits !== false; lesson.gradeLabel = d.lessonGrade || ""; lesson.open = d.open !== false;
      if (mode === "save") drawReady(false);
    })
      .catch(x => { if (x.status === 404) { who = null; store.set(null); drawAsk(); } });
  }

  // Called by the lesson as each question is answered: its number in the book's order (from 0), whether she got it, and
  // the question, her pick and the right answer (HTML, elements, or a list of them). A later try overwrites the earlier.
  function answer(q, ok, text, pick, right) {
    if (mode !== "save") return;
    picks.set(q, { q, ok: !!ok, t: plain(text, true), p: plain(pick), r: ok ? "" : plain(right) });
  }

  // Called by the lesson when a quiz ends. In practice mode nothing leaves the page.
  async function done(right) {
    const answers = [...picks.values()]; picks = new Map();
    if (mode !== "save" || !who) return;
    const had = saved();
    try {
      const d = await api(`/api/lessons/${lesson.key}/result`, { id: who.id, score: right, answers });
      who.results[lesson.key] = { score: d.score, total: d.total, best: d.best, attempts: d.attempts }; store.set(who);
      box.innerHTML = `<div class="lq-row"><div><h3>${d.first ? "✅ انحفظت درجتك" : "محاولة تدريب"}</h3>
        <p>${d.first ? `درجتك <span class="lq-badge">${savedText(d)}</span> وصلت لمعلمتك. تقدرين تعيدين الاختبار للتدريب.`
          : `درجتك المحفوظة تبقى <span class="lq-badge">${savedText(had || d)}</span>، وهذي المحاولة ${right} من ${d.total}.`}</p></div>
        <button type="button" class="lq-link" data-out>مو أنا؟</button></div>`;
      box.querySelector("[data-out]").onclick = () => { who = null; store.set(null); drawAsk(); };
      toast(d.first ? `✅ انحفظت درجتك عند معلمتك: ${savedText(d)}` : `محاولة تدريب. درجتك المحفوظة تبقى ${savedText(had || d)}`);
    } catch (x) {
      if (x.status === 403 && x.code === "closed") { lesson.open = false; return drawClosed(); }
      if (x.status === 403) { lesson.fits = false; return drawOtherGrade(); }
      box.insertAdjacentHTML("beforeend", `<p class="lq-err" role="alert">ما قدرنا نحفظ الدرجة. تأكدي من الإنترنت وأعيدي الاختبار.</p>`);
      toast("ما قدرنا نحفظ الدرجة. تأكدي من الإنترنت وأعيدي الاختبار.", true);
    }
  }

  return { gate, answer, done };
})();
