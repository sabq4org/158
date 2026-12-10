/* Math inside Arabic text: keep it left to right.
   In a right-to-left line the browser reorders the neutral marks around Latin numbers, so «(2, -7)» showed as
   «(7- ,2)» and «4 ≤ x» as «x ≤ 4». This wraps each run of Latin math found in right-to-left text (an ordered
   pair, an interval, a negative number, a short expression) in <span dir="ltr">, which isolates it.
   Text content stays the same (only text nodes are split), so quiz checks that read textContent are not affected.
   Math already set left to right (.m, svg, KaTeX, inputs…) is skipped, and Arabic-Indic digits are left alone
   (pairs written «(س، ص)» with them follow the right-to-left convention of the textbooks). */
(function () {
  if (window.__bidiMath) return;
  window.__bidiMath = 1;
  var SKIP = "script,style,textarea,input,select,option,svg,code,pre,math,.katex,[contenteditable],.bd";
  var NEUTRAL = /[\-−–+=<>≤≥≠≈×÷*\/^√,()\[\]|]/;
  // A run: optional sign, a Latin letter/digit/bracket, then anything that is not Arabic script or sentence
  // punctuation (so Greek letters, ∠, ², units… stay inside), ending on a letter, digit or closing bracket.
  var BODY = "[^\\u0600-\\u06FF\\u0750-\\u077F\\u08A0-\\u08FF\\uFB50-\\uFDFF\\uFE70-\\uFEFF\\u2066-\\u2069«»:;·\"“”!?✓✗…\\n\\t]";
  var RUN = new RegExp("[−\\-–+]?[A-Za-z0-9(\\[√π∞|∠Δα-ωΑ-Ω]" + BODY + "*[A-Za-z0-9)\\]}°π∞′'²³ⁿα-ωΑ-Ω|]|[−\\-–][0-9]", "g");
  var dirOf = new WeakMap();

  function rtl(el) {
    var d = dirOf.get(el);
    if (d === undefined) { d = getComputedStyle(el).direction === "rtl"; dirOf.set(el, d); }
    return d;
  }
  // Keep only brackets that close inside the run, so «(مثال 3)» and «4) 58» keep their own parentheses.
  function balance(s) {
    var was = s, st = [], start = 0, end = s.length;
    for (var i = 0; i < s.length; i++) {
      var ch = s[i];
      if (ch === "(" || ch === "[") st.push(i);
      else if (ch === ")" || ch === "]") {
        if (st.length) st.pop();
        else if (/^\s*[0-9A-Za-z]{0,3}$/.test(s.slice(start, i))) start = i + 1; // «4) 58»: a list label
        else { end = i; break; }                                                 // «x = 2)»: the Arabic aside closes
      }
    }
    st = st.filter(function (i) { return i >= start && i < end; });
    if (st.length) { if (st[0] === start) start = st[0] + 1; else end = st[0]; }
    s = s.slice(start, end);
    s = s.replace(/^[\s,.]+/, "").replace(/[^A-Za-z0-9)\]}°π∞′'²³ⁿα-ωΑ-Ω|]+$/, "");
    return s && s !== was ? balance(s) : s;
  }
  function worth(s) {
    if (!/[A-Za-z0-9]/.test(s)) return false;
    if (/^[−\-–][0-9]/.test(s)) return true;                    // a negative number
    if (s.length < 3) return false;
    return NEUTRAL.test(s) || /[A-Za-z0-9] +[A-Za-z0-9]/.test(s); // operators, brackets, commas…
  }
  function fix(node) {
    var t = node.data;
    if (t.length < 2 || !/[0-9A-Za-z]/.test(t) || !/[\-−–+=<>≤≥≠≈,()\[\]×÷\/√]/.test(t)) return;
    var p = node.parentNode;
    if (!p || p.nodeType !== 1 || p.closest(SKIP) || !rtl(p)) return;
    var cuts = [], m;
    RUN.lastIndex = 0;
    while ((m = RUN.exec(t))) {
      var s = m[0], at = m.index;
      // A minus right after a letter or digit is subtraction, not a sign: start the run after it.
      if (/^[−\-–]/.test(s) && at > 0 && /[A-Za-z0-9)\]]/.test(t[at - 1])) { s = s.slice(1); at++; }
      // «مثال 1 (a)»: the number belongs to the Arabic words before it.
      var lead = s.match(/^[0-9]+(\.[0-9]+)?\s+(?=[(\[])/);
      if (lead) { s = s.slice(lead[0].length); at += lead[0].length; }
      var b = balance(s);
      at += s.indexOf(b);
      s = b;
      if (worth(s)) cuts.push([at, at + s.length]);
    }
    if (!cuts.length) return;
    var frag = document.createDocumentFragment(), last = 0;
    cuts.forEach(function (c) {
      if (c[0] > last) frag.appendChild(document.createTextNode(t.slice(last, c[0])));
      var sp = document.createElement("span");
      sp.className = "bd"; sp.dir = "ltr";
      sp.textContent = t.slice(c[0], c[1]);
      frag.appendChild(sp);
      last = c[1];
    });
    if (last < t.length) frag.appendChild(document.createTextNode(t.slice(last)));
    p.replaceChild(frag, node);
  }
  function scan(root) {
    if (!root) return;
    if (root.nodeType === 3) return fix(root);
    if (root.nodeType !== 1 || root.closest(SKIP)) return;
    var w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT), list = [], n;
    while ((n = w.nextNode())) list.push(n);
    list.forEach(fix);
  }

  var css = document.createElement("style");
  css.textContent = ".bd{unicode-bidi:isolate;direction:ltr}";
  (document.head || document.documentElement).appendChild(css);

  var queue = [], pending = false;
  function flush() {
    pending = false;
    var q = queue; queue = [];
    q.forEach(function (n) { if (n.isConnected) scan(n); });
  }
  function start() {
    scan(document.body);
    new MutationObserver(function (ms) {
      ms.forEach(function (r) {
        if (r.type === "characterData") queue.push(r.target);
        else for (var i = 0; i < r.addedNodes.length; i++) queue.push(r.addedNodes[i]);
      });
      if (queue.length && !pending) { pending = true; requestAnimationFrame(flush); }
    }).observe(document.body, { childList: true, subtree: true, characterData: true });
  }
  if (document.body) start(); else document.addEventListener("DOMContentLoaded", start);
})();
