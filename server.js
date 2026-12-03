const fs = require("fs");
const path = require("path");
const express = require("express");
const compression = require("compression");
const { Pool } = require("pg");
const mountAdmin = require("./admin");
const { loadSettings, getSettings, getSchool, listTeachers, maxOf, termTitleOf } = require("./settings");
const grades = require("./grades");
const school = require("./school");
const feedback = require("./feedback");
const staff = require("./staff");
const alerts = require("./alerts");
const lessons = require("./lessons");
const exams = require("./exams");
const protect = require("./protect");
const plan = require("./plan");

if (!process.env.DATABASE_URL) {
  console.error("DATABASE_URL is not set");
  process.exit(1);
}

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  // Render's external URLs need SSL; internal ones work either way.
  ssl: /localhost|127\.0\.0\.1/.test(process.env.DATABASE_URL) ? false : { rejectUnauthorized: false },
  // Reuse connections for a while; opening a new TLS connection to the database costs more than the query.
  idleTimeoutMillis: 120000,
});
pool.on("error", err => console.error("Idle database connection dropped", err.message));

const SCHEMA = `
CREATE TABLE IF NOT EXISTS students (
  national_id     TEXT PRIMARY KEY,
  name            TEXT NOT NULL,
  class           TEXT,
  test1           NUMERIC,
  test2           NUMERIC,
  test_avg        NUMERIC,
  participation   NUMERIC,
  projects        NUMERIC,
  lateness        NUMERIC,
  learning_style  TEXT,
  email           TEXT
);
-- Set by the teacher; such a student stays in her class but out of its average.
ALTER TABLE students ADD COLUMN IF NOT EXISTS learning_difficulty BOOLEAN NOT NULL DEFAULT false;
-- Homework and the final exam count once the teacher sets their maximum. Notes are hers alone and never leave the panel.
-- Lateness is the teacher's alone: her panel and the early alerts read it, the student's card never does.
ALTER TABLE students ADD COLUMN IF NOT EXISTS homework NUMERIC;
ALTER TABLE students ADD COLUMN IF NOT EXISTS final_exam NUMERIC;
ALTER TABLE students ADD COLUMN IF NOT EXISTS notes TEXT;
-- The third and fourth tests join the first two in the exam average once graded.
ALTER TABLE students ADD COLUMN IF NOT EXISTS test3 NUMERIC;
ALTER TABLE students ADD COLUMN IF NOT EXISTS test4 NUMERIC;
CREATE TABLE IF NOT EXISTS lookups (
  id          SERIAL PRIMARY KEY,
  national_id TEXT NOT NULL,
  kind        TEXT NOT NULL,
  device      TEXT,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS lookups_national_id ON lookups (national_id, created_at DESC);`;

const app = express();
app.set("trust proxy", 1);
app.use(compression());
// The lookup takes no more than an ID. The panel reads its own, bigger bodies (a student's notes), in admin.js.
app.use("/api/lookup", express.json({ limit: "1kb" }));

// Simple per-IP limit so nobody can walk through ID numbers.
const WINDOW_MS = 10 * 60 * 1000;
const MAX_LOOKUPS = 30;
const hits = new Map();
function rateLimited(ip) {
  const now = Date.now();
  const list = (hits.get(ip) || []).filter(t => now - t < WINDOW_MS);
  list.push(now);
  hits.set(ip, list);
  return list.length > MAX_LOOKUPS;
}
setInterval(() => {
  const now = Date.now();
  for (const [ip, list] of hits) if (list.every(t => now - t >= WINDOW_MS)) hits.delete(ip);
}, WINDOW_MS).unref();

const num = v => (v === null ? null : Number(v));

// Each teacher sees who looked up her card and when; a failed log must never block the student.
const deviceOf = req => (/iphone|ipad|android|mobile/i.test(req.get("user-agent") || "") ? "جوال" : "كمبيوتر");
const logLookup = (tid, id, kind, req) =>
  pool.query("INSERT INTO lookups (teacher_id, national_id, kind, device) VALUES ($1, $2, $3, $4)", [tid, id, kind, deviceOf(req)])
    .catch(err => console.error("lookup log failed", err.message));

// What a card prints besides the grades: the teacher's own texts and limits.
async function siteOf(tid) {
  const s = getSettings(tid);
  const cal = await school.now(pool, tid).catch(() => null);
  return { teacher: tid, subject: s.subject, gradeLabel: s.grade_label, termTitle: termTitleOf(s, cal), teacherName: s.teacher_name,
    principalName: s.principal_name, max: maxOf(s), compareChart: s.compare_chart };
}

// A student taught by several teachers gets a card from each, in the subjects whose teachers opened their results.
app.post("/api/lookup", async (req, res) => {
  if (rateLimited(req.ip)) return res.status(429).json({ error: "rate_limited" });
  const id = String(req.body?.id || "").replace(/\D/g, "");
  if (id.length < 9 || id.length > 10) return res.status(400).json({ error: "invalid_id" });
  // The platform admin's switch closes the page for every teacher.
  if (!getSchool().site_open) return res.status(403).json({ error: "closed", message: getSchool().site_closed_message });
  try {
    const { rows } = await pool.query(`SELECT s.*, c.track FROM students s JOIN teachers t ON t.id = s.teacher_id AND t.active
      LEFT JOIN classes c ON c.teacher_id = s.teacher_id AND c.name = s.class WHERE s.national_id = $1 ORDER BY s.teacher_id`, [id]);
    if (!rows.length) return res.status(404).json({ error: "not_found" });
    const open = rows.filter(s => getSettings(s.teacher_id).lookup_open);
    if (!open.length) return res.status(403).json({ error: "closed", message: getSettings(rows[0].teacher_id).closed_message });
    const results = await Promise.all(open.map(async s => {
      logLookup(s.teacher_id, s.national_id, "view", req);
      // A student with learning difficulties is not compared with her class.
      const [history, classStats, site] = await Promise.all([grades.history(pool, s.teacher_id, s.national_id),
        s.learning_difficulty ? null : grades.classStats(pool, s.teacher_id, s.class), siteOf(s.teacher_id)]);
      return {
        id: s.national_id,
        name: s.name,
        class: s.class,
        classLabel: grades.Report.classLabel(s.class),
        track: s.track || "",
        test1: num(s.test1),
        test2: num(s.test2),
        test3: num(s.test3),
        test4: num(s.test4),
        testAvg: num(s.test_avg),
        participation: num(s.participation),
        projects: num(s.projects),
        homework: num(s.homework),
        finalExam: num(s.final_exam),
        learningStyle: s.learning_style || "",
        email: s.email || "",
        // Only the class average leaves the server, never a classmate's score or name.
        classStats,
        history,
        site,
      };
    }));
    res.json({ results });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "server_error" });
  }
});

// Public texts and limits the lookup page opens with. With one teacher they are hers, as before there were several;
// with more, each card brings its own and the page names only the school's.
app.get("/api/site", async (req, res) => {
  res.set("Cache-Control", "no-store");
  try {
    const { rows } = await pool.query("SELECT DISTINCT teacher_id FROM students");
    const ids = new Set(rows.map(r => r.teacher_id));
    const teaching = listTeachers().filter(t => t.active && ids.has(t.id));
    const first = teaching[0] || listTeachers()[0];
    const one = teaching.length <= 1 && first ? await siteOf(first.id) : null;
    const s = getSettings(first?.id);
    res.json({
      ...(one || { gradeLabel: school.STAGE, termTitle: "", teacherName: "", principalName: s.principal_name, max: maxOf(s), compareChart: s.compare_chart }),
      teachers: teaching.length,
      open: getSchool().site_open && (!teaching.length || teaching.some(t => getSettings(t.id).lookup_open)),
      closedMessage: getSchool().site_open ? s.closed_message : getSchool().site_closed_message,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "server_error" });
  }
});

app.post("/api/lookup/pdf", async (req, res) => {
  if (rateLimited(req.ip)) return res.status(429).json({ error: "rate_limited" });
  const id = String(req.body?.id || "").replace(/\D/g, "");
  const tid = Number(req.body?.teacher) || 0;
  const { rowCount } = await pool.query("SELECT 1 FROM students WHERE teacher_id = $1 AND national_id = $2", [tid, id]).catch(() => ({ rowCount: 0 }));
  if (rowCount) logLookup(tid, id, "pdf", req);
  res.json({ ok: true });
});

app.get("/healthz", (req, res) => res.send("ok"));
// Libraries and logos rarely change: let browsers keep them for a week. Pages always revalidate.
const WEEK = 7 * 24 * 3600 * 1000;
app.get("/vendor/html2canvas.min.js", (req, res) => res.sendFile(require.resolve("html2canvas/dist/html2canvas.min.js"), { maxAge: WEEK }));
app.get("/vendor/jspdf.umd.min.js", (req, res) => res.sendFile(require.resolve("jspdf/dist/jspdf.umd.min.js"), { maxAge: WEEK }));
// Interactive lessons: separate pages, not linked from the lookup, gathered in the library at /lessons.
// Served through protect.js: they run only on the school's hosts, their code is minified, and lessons carry a watermark.
// A lesson with a file in public/lessons/enrich/ also gets the «توسّع وإثراء» button: higher-order thinking questions
// for the strongest students, added to the page as it is served (enrich.js draws it, the lesson's file holds the questions).
const enrichDir = path.join(__dirname, "public", "lessons", "enrich");
const enriched = new Set(fs.existsSync(enrichDir) ? fs.readdirSync(enrichDir).filter(f => f.endsWith(".js")).map(f => f.slice(0, -3)) : []);
// ?v= changes with each file's content, so the CDN in front of the site never keeps an old copy (or an old 404).
const ver = file => require("crypto").createHash("sha1").update(fs.readFileSync(file)).digest("hex").slice(0, 8);
const enrichVer = fs.existsSync(path.join(__dirname, "public", "lessons", "enrich.js")) ? ver(path.join(__dirname, "public", "lessons", "enrich.js")) : "0";
const enrichTail = name => enriched.has(name) ? `<script src="/lessons/enrich.js?v=${enrichVer}"></script><script src="/lessons/enrich/${name}.js?v=${ver(path.join(enrichDir, `${name}.js`))}"></script>` : "";
const page = (file, name) => protect.page(path.join(__dirname, "public", "lessons", file), { mark: !/^(index|showcase|polynomials-(attendance|feedback|dashboard))\.html$/.test(file), tail: enrichTail(name) });
for (const js of ["quiz.js", "covers.js", "enrich.js"]) app.get(`/lessons/${js}`, protect.script(path.join(__dirname, "public", "lessons", js)));
for (const name of enriched) app.get(`/lessons/enrich/${name}.js`, protect.script(path.join(enrichDir, `${name}.js`)));
app.get(["/lessons", "/lessons/"], page("index.html"));
// The achievement test: a new test from the chapter's question bank each time (?book=…&ch=…), for the lessons that are open.
app.get(["/lessons/achievement", "/lessons/achievement/"], page("achievement.html"));
for (const name of Object.keys(lessons.BANKS)) app.get(`/lessons/bank/${name}.js`, protect.script(path.join(__dirname, "public", "lessons", "bank", `${name}.js`)));
// A teacher's public page of her lessons, to send to other teachers (158.school/faiza).
for (const sc of lessons.SHOWCASES) app.get([`/${sc.path}`, `/${sc.path}/`], page("showcase.html"));
for (const name of ["real-numbers", "relations-functions", "special-functions", "linear-inequalities", "inequality-systems", "linear-programming", "matrices-intro", "matrix-operations", "matrix-multiply", "determinants-cramer", "inverse-matrices", "complex-numbers", "quadratic-formula", "polynomials", "polynomial-functions", "polynomial-division", "polynomial-equations", "inductive-reasoning", "logic", "conditional-statements", "deductive-reasoning", "postulates-proofs", "algebraic-proof", "segment-relationships", "angle-relationships", "lines-transversals", "parallel-lines-angles", "slope-of-lines", "equations-of-lines", "proving-lines-parallel", "perpendicular-distance", "triangle-classification", "triangle-angles", "congruent-triangles", "congruence-sss-sas", "congruence-asa-aas", "isosceles-equilateral", "coordinate-proof", "isosceles-mosaic", "coordinate-radar", "triangle-bisectors", "medians-altitudes", "triangle-inequalities", "indirect-proof", "triangle-inequality", "inequalities-two-triangles", "polygon-angles", "parallelograms", "parallelogram-tests", "rectangles", "rhombi-squares", "trapezoids-kites", "remainder-factor", "roots-zeros", "operations-on-functions", "inverse-functions", "square-root-functions", "nth-roots", "radical-expressions", "rational-exponents", "radical-equations", "similar-polygons", "similar-triangles", "parallel-proportional", "similar-parts", "rational-multiply", "rational-add", "reciprocal-functions", "rational-functions", "variation-functions", "rational-equations", "reflections", "translations", "rotations", "composition", "symmetry", "dilations", "sequences-functions", "arithmetic-sequences", "geometric-sequences", "infinite-geometric-series", "binomial-theorem", "mathematical-induction", "circle-circumference", "angles-arcs", "arcs-chords", "inscribed-angles", "tangents", "secants-tangents", "special-segments", "circle-equation", "sample-spaces", "permutations-probability", "geometric-probability", "independent-events", "mutually-exclusive", "right-triangle-trig", "angles-radians", "trig-any-angle", "law-of-sines", "law-of-cosines", "circular-functions", "trig-graphs", "inverse-trig", "function-notation", "function-graphs", "continuity-limits", "extrema-rates", "parent-functions", "function-composition", "inverse-relations", "exponential-functions", "exponential-equations", "logarithmic-functions", "log-properties", "log-equations", "common-logarithms", "trig-identities", "verifying-identities", "sum-difference", "double-half-angle", "trig-equations", "parabolas", "ellipses-circles", "hyperbolas", "identifying-conics", "vectors-intro", "vectors-coordinate", "dot-product", "vectors-3d", "dot-cross-3d", "polar-coordinates", "polar-rectangular", "complex-demoivre", "experiments-surveys", "statistical-analysis", "conditional-probability", "probability-distributions", "normal-distribution", "binomial-distributions", "limits-graphically", "limits-algebraically", "tangent-velocity", "derivatives", "area-integration", "fundamental-theorem"])
  app.get([`/lessons/${name}`, `/lessons/${name}/`, `/lessons/${name}.html`], lessons.gatePage(app, name), page(`${name}.html`, name));
// The model lesson's attendees sign in and rate it here; the teacher reads both on the dashboard after signing in to the panel.
app.get(["/lessons/polynomials/attendance", "/lessons/polynomials/attendance/"], page("polynomials-attendance.html"));
app.get(["/lessons/polynomials/feedback", "/lessons/polynomials/feedback/"], page("polynomials-feedback.html"));
app.get(["/lessons/polynomials/dashboard", "/lessons/polynomials/feedback/results"], page("polynomials-dashboard.html"));
feedback.mount(app, pool);
lessons.mount(app, pool);
// Interactive exams: one page reads any exam from the API; the answer key stays on the server.
const examPage = protect.page(path.join(__dirname, "public", "exams", "exam.html"));
app.get(["/exams/:exam", "/exams/:exam/"], (req, res, next) => (exams.EXAMS.some(e => e.key === req.params.exam)
  ? examPage(req, res, next) : next()));
exams.mount(app, pool);
// The operational plan's portal: behind the panel's sign-in, linked from the panel only.
app.get(["/plan", "/plan/"], (req, res) => res.sendFile(path.join(__dirname, "public", "plan", "index.html"), { headers: { "Cache-Control": "no-cache" } }));
// The plan on the ministry's new 1448 template (its sidebar is the template's table of contents); same API and tables as /plan.
app.get(["/plan1448", "/plan1448/"], (req, res) => res.sendFile(path.join(__dirname, "public", "plan1448", "index.html"), { headers: { "Cache-Control": "no-cache" } }));
// Dedicated Lavender Haze teacher flagship page for Faiza Jabo (keeps /faiza showcase intact).
app.get(["/faizah", "/faizah/", "/teacher", "/teacher/", "/faiza-profile", "/faiza-profile/"], (req, res) =>
  res.sendFile(path.join(__dirname, "public", "faiza.html"), { headers: { "Cache-Control": "no-cache" } }));
app.use("/img", express.static(path.join(__dirname, "public", "img"), { maxAge: WEEK }));
app.use("/fonts", express.static(path.join(__dirname, "public", "fonts"), { maxAge: WEEK }));
// The raw page files would skip the protection, so only their routes above serve them.
app.use(["/lessons", "/exams"], (req, res, next) => {
  let p; try { p = decodeURIComponent(req.path); } catch { return res.status(400).end(); }
  return /\.html?\/?$/i.test(p) ? res.status(404).end() : next();
});
app.use(express.static(path.join(__dirname, "public"), { setHeaders: res => res.setHeader("Cache-Control", "no-cache") }));

// The teachers' table and the teacher on every row come last, once every table they touch exists.
const adminReady = [SCHEMA, grades.SCHEMA, feedback.SCHEMA, lessons.SCHEMA, exams.SCHEMA, mountAdmin.SCHEMA, staff.SCHEMA, alerts.SCHEMA, plan.SCHEMA, require("./skills").SCHEMA].reduce((p, sql) => p.then(() => pool.query(sql)), Promise.resolve())
  .then(() => recomputeTestAvg()).then(() => school.load(pool)).then(() => loadSettings(pool)).then(() => mountAdmin(app, pool));

// The stored exam average follows Report.testAvg. When that rule changes (2026-12-01: the two highest tests), every saved
// average is brought in line once at start-up; a row already right is left alone, so later starts change nothing.
async function recomputeTestAvg() {
  const { rows } = await pool.query("SELECT teacher_id, national_id, test1, test2, test3, test4, test_avg FROM students WHERE test1 IS NOT NULL AND test2 IS NOT NULL");
  let n = 0;
  for (const r of rows) {
    const avg = grades.Report.testAvg(r);
    if (avg == null || (r.test_avg != null && Number(r.test_avg) === avg)) continue;
    await pool.query("UPDATE students SET test_avg = $1 WHERE teacher_id IS NOT DISTINCT FROM $2 AND national_id = $3", [avg, r.teacher_id, r.national_id]);
    n++;
  }
  if (n) console.log(`Exam average recomputed for ${n} students`);
}

const port = process.env.PORT || 3000;
adminReady
  .then(() => app.listen(port, () => console.log(`Listening on ${port}`)))
  .catch(err => { console.error("Database setup failed", err); process.exit(1); });
