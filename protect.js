// Copy protection for lessons and exams: the pages only run on the school's own hosts,
// their inline code is minified before it is sent, and lesson pages carry a watermark.
// Everything is applied when a page is served, so new lessons get it with no extra work.
const fs = require("fs");
const { minify } = require("terser");

const MARK = "الثانوية 158 · أ. فائزة جبوع";
// Hosts the pages may run on, stored as hashes so a copier can't just swap the name for theirs.
const HOSTS = ["158.school", "www.158.school", "one58-cn40.onrender.com", "localhost", "127.0.0.1"];
const hash = s => { let h = 5381; for (let i = 0; i < s.length; i++) h = ((h * 33) ^ s.charCodeAt(i)) >>> 0; return h; };
const ALLOWED = HOSTS.map(hash);

// Expression that is true on an allowed host. It goes into the head guard and into every inline script.
const CHECK = `(function(h){var x=5381;for(var i=0;i<h.length;i++)x=((x*33)^h.charCodeAt(i))>>>0;return ${JSON.stringify(ALLOWED)}.indexOf(x)>-1})(location.hostname)`;

const NOTICE = `<div style="font-family:system-ui,sans-serif;direction:rtl;text-align:center;padding:80px 24px;max-width:520px;margin:auto;color:#1f2937">`
  + `<div style="font-size:56px">🔒</div><h1 style="font-size:24px;margin:16px 0 8px">هذا المحتوى من الثانوية 158</h1>`
  + `<p style="color:#6b7280;line-height:1.8">الدروس والاختبارات تعمل على موقع المدرسة فقط.</p>`
  + `<a href="https://158.school/lessons" style="color:#0f766e;font-weight:700">افتحي الدرس من 158.school</a></div>`;

// On a foreign host: stop loading, swap the page for the notice, and swap it again once parsing ends
// in case the browser kept adding the rest of the page.
const GUARD = `if(!${CHECK}){var n=function(){document.documentElement.innerHTML='<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>الثانوية 158</title></head><body>'+${JSON.stringify(NOTICE)}+'</body>'};try{window.stop()}catch(e){}n();document.addEventListener("DOMContentLoaded",n);throw new Error("158")}`;

// A faint diagonal pattern over the whole page. It never takes clicks, and it shows in screenshots and prints.
const tile = encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="340" height="220"><text x="170" y="110" direction="rtl" unicode-bidi="embed" text-anchor="middle" transform="rotate(-24 170 110)" font-family="IBM Plex Sans Arabic,Tahoma,sans-serif" font-size="17" font-weight="600" fill="#808080" fill-opacity=".09">${MARK}</text></svg>`);
const WATERMARK = `<style>#wm158{position:fixed;inset:0;z-index:2147483000;pointer-events:none;background:url("data:image/svg+xml,${tile}") repeat}`
  + `@media print{#wm158{position:fixed;-webkit-print-color-adjust:exact;print-color-adjust:exact}}</style>`
  + `<div id="wm158" aria-hidden="true"></div>`;

async function minifyJs(code, guarded) {
  const src = guarded ? `if(!${CHECK})throw new Error("158");\n${code}` : code;
  try {
    const out = await minify(src, { compress: { passes: 2 }, mangle: true, format: { comments: false } });
    return out.code;
  } catch (e) {
    console.error("protect: could not minify a script, sending it as is:", e.message);
    return src;
  }
}

// Build the protected HTML: guard first in <head>, every inline script minified and guarded, watermark before </body>.
// tail is extra markup put before </body> (the lesson's «توسّع وإثراء» scripts), outside the minifier.
async function build(html, { mark, tail = "" }) {
  const parts = [];
  const re = /<script(\s[^>]*)?>([\s\S]*?)<\/script>/gi;
  let last = 0, m;
  while ((m = re.exec(html))) {
    parts.push(html.slice(last, m.index));
    const attrs = m[1] || "";
    const inline = !/\bsrc\s*=/i.test(attrs) && !/type\s*=\s*["']?(application\/(ld\+)?json|text\/template)/i.test(attrs);
    parts.push(inline && m[2].trim() ? `<script${attrs}>${await minifyJs(m[2], true)}</script>` : m[0]);
    last = re.lastIndex;
  }
  parts.push(html.slice(last));
  let out = parts.join("");
  const guard = `<script>${(await minify(GUARD)).code}</script>`;
  out = /<head[^>]*>/i.test(out) ? out.replace(/<head[^>]*>/i, h => h + guard) : guard + out;
  // bidi.js keeps math such as «(2, -7)» left to right inside Arabic text on every lesson and exam page.
  const end = (mark ? WATERMARK : "") + tail + '<script src="/bidi.js" defer></script>';
  if (end) {
    const at = out.toLowerCase().lastIndexOf("</body>");
    out = at < 0 ? out + end : out.slice(0, at) + end + out.slice(at);
  }
  return out;
}

const cache = new Map(); // file -> { mtime, html }
async function render(file, opts) {
  const { mtimeMs } = await fs.promises.stat(file);
  const key = file + (opts.mark ? "#m" : "") + (opts.tail ? "#t" + opts.tail : "");
  const hit = cache.get(key);
  if (hit && hit.mtime === mtimeMs) return hit.html;
  const html = build(await fs.promises.readFile(file, "utf8"), opts);
  cache.set(key, { mtime: mtimeMs, html });
  html.catch(() => cache.delete(key));
  return html;
}

// Express handler serving a protected page. mark=false skips the watermark (library, forms, dashboards).
const page = (file, { mark = true, tail = "" } = {}) => (req, res, next) => {
  render(file, { mark, tail }).then(html => {
    res.set({ "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-cache", "X-Frame-Options": "SAMEORIGIN" });
    res.send(html);
  }, next);
};

// Shared lesson scripts (quiz.js, covers.js) go out minified too.
const scriptCache = new Map();
const script = file => (req, res, next) => {
  fs.promises.stat(file).then(async ({ mtimeMs }) => {
    let hit = scriptCache.get(file);
    if (!hit || hit.mtime !== mtimeMs) {
      hit = { mtime: mtimeMs, code: await minifyJs(await fs.promises.readFile(file, "utf8"), false) };
      scriptCache.set(file, hit);
    }
    res.set({ "Content-Type": "application/javascript; charset=utf-8", "Cache-Control": "no-cache" });
    res.send(hit.code);
  }).catch(next);
};

module.exports = { page, script, build, ALLOWED, hash, MARK };
