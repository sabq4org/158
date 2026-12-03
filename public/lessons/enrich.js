// «توسّع وإثراء»: higher-order thinking questions for the strongest students, added to any lesson page.
// The server adds this script and the lesson's own file (public/lessons/enrich/<lesson>.js) before </body>;
// that file calls Enrich.mount({ lesson, title, items }). Everything is drawn inside a shadow root, so the lesson's
// own styles never reach it and it never touches the lesson's layout: a floating button opens a side panel.
//
// An item: { kind, level, q, choices?, answer?, hint, solution }
//   kind     the book's name for the question type: «اكتشفي الخطأ»، «تحدٍّ»، «تبرير»، «مسألة مفتوحة»، «من الحياة»
//   level    the thinking level: «تحليل»، «تقويم»، «إبداع»
//   q        the question. $...$ is math, written left to right; ^2 or ^{..} is a power, _1 or _{..} a subscript.
//   choices  optional: the answer is checked on the spot. answer is the index of the right choice (shown mixed).
//            Without choices the student writes her answer for herself, then opens the model solution.
//   hint     one nudge, shown on request.  solution: the model solution; each line is a step.
// Nothing is sent to the server: what a student solved is kept on her own device only.
(function () {
  if (window.Enrich) return;
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const mathHtml = s => esc(s)
    .replace(/\^\{([^}]*)\}/g, "<sup>$1</sup>").replace(/\^([0-9a-zA-Z]+)/g, "<sup>$1</sup>")
    .replace(/_\{([^}]*)\}/g, "<sub>$1</sub>").replace(/_([0-9a-zA-Z]+)/g, "<sub>$1</sub>");
  const rich = s => String(s).split(/(\$[^$]*\$)/).map(part => part.startsWith("$") && part.endsWith("$") && part.length > 1
    ? `<span class="m" dir="ltr">${mathHtml(part.slice(1, -1))}</span>` : esc(part)).join("").replace(/\n/g, "<br>");

  const CSS = `
:host { all: initial; }
* { box-sizing: border-box; }
.wrap { font-family: "IBM Plex Sans Arabic", Tahoma, system-ui, sans-serif; direction: rtl; color: #1e1b4b; }
.fab { position: fixed; left: 16px; bottom: 16px; z-index: 2147482000; display: flex; align-items: center; gap: 8px;
  border: 0; border-radius: 999px; padding: 12px 18px 12px 16px; cursor: pointer; font: inherit; font-weight: 700; font-size: 15px;
  color: #fff; background: linear-gradient(135deg, #6d28d9, #9333ea 55%, #c026d3); box-shadow: 0 10px 28px -8px rgba(109,40,217,.65), 0 0 0 3px rgba(255,255,255,.9); }
.fab:hover { transform: translateY(-1px); } .fab:focus-visible { outline: 3px solid #fbbf24; outline-offset: 3px; }
.fab .star { font-size: 18px; color: #fde68a; }
.fab .cnt { background: rgba(255,255,255,.22); border-radius: 999px; padding: 1px 8px; font-size: 12.5px; }
.shade { position: fixed; inset: 0; z-index: 2147482001; background: rgba(15,10,40,.45); opacity: 0; pointer-events: none; transition: opacity .2s; }
.panel { position: fixed; top: 0; bottom: 0; left: 0; z-index: 2147482002; width: min(560px, 100vw); background: #faf8ff;
  transform: translateX(-102%); transition: transform .28s ease, visibility 0s linear .28s; visibility: hidden;
  display: flex; flex-direction: column; box-shadow: 0 0 40px rgba(30,27,75,.3); }
.open .shade { opacity: 1; pointer-events: auto; } .open .panel { transform: none; visibility: visible; transition: transform .28s ease; }
.head { padding: 18px 20px 14px; color: #fff; background: radial-gradient(120% 140% at 100% 0%, #a855f7 0%, #6d28d9 45%, #3b0764 100%); position: relative; }
.head h2 { margin: 0; font-size: 21px; display: flex; align-items: center; gap: 8px; }
.head p { margin: 6px 0 0; font-size: 13.5px; opacity: .88; line-height: 1.7; }
.close { position: absolute; left: 12px; top: 12px; width: 36px; height: 36px; border-radius: 50%; border: 0; cursor: pointer;
  background: rgba(255,255,255,.18); color: #fff; font-size: 20px; line-height: 1; }
.close:focus-visible { outline: 3px solid #fbbf24; }
.bar { margin-top: 12px; height: 8px; border-radius: 99px; background: rgba(255,255,255,.22); overflow: hidden; }
.bar i { display: block; height: 100%; width: 0; background: #fde68a; border-radius: 99px; transition: width .3s; }
.prog { margin-top: 6px; font-size: 12.5px; opacity: .9; }
.list { flex: 1; overflow-y: auto; padding: 16px 16px 40px; -webkit-overflow-scrolling: touch; }
.card { background: #fff; border: 1px solid #e9e3fb; border-radius: 16px; padding: 16px; margin-bottom: 14px; box-shadow: 0 2px 10px -6px rgba(76,29,149,.25); }
.card.done { border-color: #a7f3d0; }
.tags { display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 10px; align-items: center; }
.num { width: 26px; height: 26px; border-radius: 50%; display: inline-grid; place-items: center; background: #ede9fe; color: #5b21b6; font-weight: 700; font-size: 13px; }
.tag { font-size: 12.5px; font-weight: 700; padding: 3px 10px; border-radius: 99px; background: #f3e8ff; color: #6b21a8; }
.lvl { font-size: 12px; padding: 3px 9px; border-radius: 99px; border: 1px solid #fcd34d; color: #92400e; background: #fffbeb; }
.ok { margin-inline-start: auto; color: #047857; font-size: 13px; font-weight: 700; }
.q { font-size: 16px; line-height: 1.95; margin: 0 0 12px; }
.m { font-family: "Cambria Math", "STIX Two Math", "Times New Roman", serif; font-size: 1.08em; unicode-bidi: isolate; white-space: nowrap; }
.m sup, .m sub { font-size: .72em; }
.choices { display: grid; gap: 8px; grid-template-columns: 1fr 1fr; margin-bottom: 10px; }
.ch { font: inherit; font-size: 15px; text-align: start; padding: 10px 12px; border-radius: 12px; border: 1.5px solid #ddd6fe; background: #fff; cursor: pointer; color: inherit; min-height: 44px; }
.ch:hover { border-color: #a78bfa; } .ch:focus-visible { outline: 3px solid #a78bfa; outline-offset: 1px; }
.ch.right { border-color: #10b981; background: #ecfdf5; } .ch.wrong { border-color: #f43f5e; background: #fff1f2; }
.ch[disabled] { cursor: default; }
.say { font-size: 14px; margin: 4px 0 10px; font-weight: 700; } .say.g { color: #047857; } .say.r { color: #be123c; }
textarea { width: 100%; min-height: 70px; font: inherit; font-size: 15px; padding: 10px 12px; border-radius: 12px; border: 1.5px solid #ddd6fe; resize: vertical; margin-bottom: 10px; background: #fff; color: inherit; }
textarea:focus { outline: none; border-color: #8b5cf6; }
.btns { display: flex; flex-wrap: wrap; gap: 8px; }
.b { font: inherit; font-size: 14px; font-weight: 700; border-radius: 10px; padding: 8px 14px; cursor: pointer; border: 1.5px solid #ddd6fe; background: #fff; color: #5b21b6; min-height: 40px; }
.b.p { background: #6d28d9; border-color: #6d28d9; color: #fff; }
.b:focus-visible { outline: 3px solid #fbbf24; outline-offset: 2px; }
.hint, .sol { margin-top: 12px; border-radius: 12px; padding: 12px 14px; font-size: 15px; line-height: 1.95; }
.hint { background: #fffbeb; border: 1px dashed #f59e0b; color: #78350f; }
.sol { background: #f5f3ff; border-inline-start: 4px solid #7c3aed; }
.sol b { color: #5b21b6; }
.foot { text-align: center; color: #6b7280; font-size: 13px; line-height: 1.8; padding: 4px 10px; }
@media (max-width: 560px) { .fab { left: 12px; bottom: 12px; padding: 10px 14px; font-size: 14px; } .panel { width: 100vw; } }
@media (prefers-reduced-motion: reduce) { .panel, .open .panel, .shade, .bar i { transition: none; } }
@media print { .fab, .shade { display: none; } }`;

  // The data lists the right choice wherever it was written (often first). Show the choices in an order mixed by the
  // lesson and question, the same on every visit; data-k keeps each choice's own index. A scale such as
  // «صحيحة دائمًا / أحيانًا / أبدًا» or «صحيح / خطأ» keeps its written order.
  const order = (choices, seed) => {
    const idx = choices.map((_, k) => k);
    if (/^صحيح/.test(choices[0])) return idx;
    let h = 2166136261;
    for (const ch of seed) h = Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0;
    for (let k = idx.length - 1; k > 0; k--) {
      h = Math.imul(h ^ (h >>> 15), 2246822507) >>> 0;
      const j = h % (k + 1); [idx[k], idx[j]] = [idx[j], idx[k]];
    }
    return idx;
  };

  function mount({ lesson, title, items }) {
    if (!items || !items.length || document.getElementById("enrich158")) return;
    const KEY = "enrich158:" + lesson;
    let solved = {};
    try { solved = JSON.parse(localStorage.getItem(KEY) || "{}") || {}; } catch (e) { solved = {}; }
    const save = () => { try { localStorage.setItem(KEY, JSON.stringify(solved)); } catch (e) {} };

    const host = document.createElement("div");
    host.id = "enrich158";
    const root = host.attachShadow({ mode: "open" });
    root.innerHTML = `<style>${CSS}</style><div class="wrap">
  <button class="fab" type="button" aria-haspopup="dialog"><span class="star">✦</span>توسّع وإثراء<span class="cnt"></span></button>
  <div class="shade"></div>
  <section class="panel" role="dialog" aria-modal="true" aria-labelledby="eh" tabindex="-1">
    <div class="head"><button class="close" type="button" aria-label="إغلاق">×</button>
      <h2 id="eh"><span>✦</span> توسّع وإثراء</h2>
      <p>أسئلة مهارات التفكير العليا في درس «${esc(title)}». فكّري فيها بهدوء، استعيني بالتلميح عند الحاجة، ثم قارني إجابتك بالحل النموذجي.</p>
      <div class="bar"><i></i></div><div class="prog"></div></div>
    <div class="list"></div>
  </section></div>`;
    const $ = s => root.querySelector(s);
    const wrap = $(".wrap"), list = $(".list"), panel = $(".panel"), fab = $(".fab");

    const progress = () => {
      const n = items.filter((_, i) => solved[i]).length;
      $(".bar i").style.width = (100 * n / items.length) + "%";
      $(".prog").textContent = n === items.length ? `أنجزتِ الأسئلة كلها (${n} من ${n}) 🌟` : `أنجزتِ ${n} من ${items.length}`;
      fab.querySelector(".cnt").textContent = n ? `${n}/${items.length}` : items.length;
    };
    const markDone = (i, card) => {
      solved[i] = 1; save(); card.classList.add("done");
      if (!card.querySelector(".ok")) card.querySelector(".tags").insertAdjacentHTML("beforeend", `<span class="ok">✓ أُنجز</span>`);
      progress();
    };

    items.forEach((it, i) => {
      const card = document.createElement("article");
      card.className = "card" + (solved[i] ? " done" : "");
      const mc = Array.isArray(it.choices) && it.choices.length;
      card.innerHTML = `<div class="tags"><span class="num">${i + 1}</span><span class="tag">${esc(it.kind)}</span>${it.level ? `<span class="lvl">${esc(it.level)}</span>` : ""}${solved[i] ? `<span class="ok">✓ أُنجز</span>` : ""}</div>
<p class="q">${rich(it.q)}</p>
${mc ? `<div class="choices">${order(it.choices, lesson + i).map(k => `<button class="ch" type="button" data-k="${k}">${rich(it.choices[k])}</button>`).join("")}</div><div class="say" aria-live="polite"></div>`
     : `<textarea placeholder="اكتبي فكرتك أو إجابتك هنا… (تبقى عندك فقط)" aria-label="إجابتك"></textarea>`}
<div class="btns">${it.hint ? `<button class="b hb" type="button">💡 تلميح</button>` : ""}<button class="b p sb" type="button">${mc ? "الحل النموذجي" : "قارني بالحل النموذجي"}</button></div>
${it.hint ? `<div class="hint" hidden>${rich(it.hint)}</div>` : ""}<div class="sol" hidden><b>الحل:</b><br>${rich(it.solution)}</div>`;
      const hb = card.querySelector(".hb");
      if (hb) hb.onclick = () => { const h = card.querySelector(".hint"); h.hidden = !h.hidden; };
      card.querySelector(".sb").onclick = () => {
        const s = card.querySelector(".sol"); s.hidden = !s.hidden;
        if (!mc && !s.hidden) markDone(i, card);
      };
      if (mc) card.querySelectorAll(".ch").forEach(b => b.onclick = () => {
        const k = +b.dataset.k, say = card.querySelector(".say");
        if (k === it.answer) {
          card.querySelectorAll(".ch").forEach(x => { x.disabled = true; });
          b.classList.add("right"); say.className = "say g"; say.textContent = "إجابة صحيحة، أحسنتِ! اقرئي الحل لتتأكدي من طريقتك.";
          markDone(i, card);
        } else {
          b.classList.add("wrong"); b.disabled = true; say.className = "say r"; say.textContent = "ليست هذه. راجعي فكرتك، أو افتحي التلميح، وجرّبي مرة ثانية.";
        }
      });
      list.appendChild(card);
    });
    list.insertAdjacentHTML("beforeend", `<p class="foot">هذه الأسئلة للتوسّع ولا تدخل في درجة الدرس.<br>تُحفظ إنجازاتك على جهازك فقط.</p>`);
    progress();

    let last = null;
    const open = () => { last = document.activeElement; wrap.classList.add("open"); panel.focus(); };
    const close = () => { wrap.classList.remove("open"); (last && last.focus ? last : fab).focus(); };
    fab.onclick = open; $(".close").onclick = close; $(".shade").onclick = close;
    // Keys typed inside the panel stay in it, so a lesson's own keyboard shortcuts (next slide…) don't fire.
    panel.addEventListener("keydown", e => { e.stopPropagation(); if (e.key === "Escape") close(); });
    document.body.appendChild(host);

    // Some lessons keep their own bar fixed at the bottom (slide buttons…). Lift the button above whatever fixed
    // or sticky element sits in its corner, so it never covers the lesson's controls.
    const fixedAncestor = el => { for (; el && el !== document.body && el !== document.documentElement; el = el.parentElement) {
      const pos = getComputedStyle(el).position; if (pos === "fixed" || pos === "sticky") return el; } return null; };
    const lift = () => {
      let top = innerHeight;
      for (const x of [20, 70, 120, 170, 220]) for (const dy of [20, 45, 70]) {
        for (const el of document.elementsFromPoint(x, innerHeight - dy)) {
          if (el === host) continue;
          const f = fixedAncestor(el);
          if (f) { const r = f.getBoundingClientRect(); if (r.height < innerHeight * 0.6) top = Math.min(top, r.top); }
        }
      }
      fab.style.bottom = (top < innerHeight ? Math.round(innerHeight - top + 12) : 16) + "px";
    };
    lift(); setTimeout(lift, 800); addEventListener("resize", lift);
  }

  window.Enrich = { mount };
})();
