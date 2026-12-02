const express = require("express");
const ExcelJS = require("exceljs");
const { getTeacher } = require("./settings");
const { Report } = require("./grades");

// The interactive lessons, gathered in one library, and the score each student got in a lesson's quiz.
// The first finished attempt is the one the teacher reads; later ones are practice and only raise "best".
// With it the page sends each question's answer (answers: [{ q, ok, t, p, r }] = question number in the book's order,
// right or wrong, and the question, her pick and the right answer as plain text), so the teacher sees what she chose.
// Attempts saved before answers were kept (2026-11-04) have the score only.
// These scores are for following up: they never reach the result card, its total, the early alerts or the principal's
// reports. Only the teacher who owns a lesson sees them, in her own panel: not the principal, not another teacher.
const SCHEMA = `
CREATE TABLE IF NOT EXISTS lesson_results (
  national_id  TEXT NOT NULL,
  lesson       TEXT NOT NULL,
  score        INT NOT NULL,
  total        INT NOT NULL,
  best         INT NOT NULL,
  attempts     INT NOT NULL DEFAULT 1,
  first_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
  last_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (national_id, lesson)
);
ALTER TABLE lesson_results ADD COLUMN IF NOT EXISTS answers JSONB;
CREATE TABLE IF NOT EXISTS lesson_visibility (
  lesson      TEXT PRIMARY KEY,
  mode        TEXT NOT NULL,
  opens_at    TIMESTAMPTZ,
  closes_at   TIMESTAMPTZ,
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS lesson_showcase (
  lesson      TEXT PRIMARY KEY,
  shown       BOOLEAN NOT NULL,
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);`;

// The order here is the library's order. total is the number of points the lesson's quiz gives. owner is the id of the
// teacher who gave the lesson (her sign-in account); only she sees it and its scores in her panel.
// A new lesson gets startHidden: true (the user asked, 2026-11-05): it reaches no student until its teacher shows it or
// schedules it in her panel. The lessons before that have no flag and stay shown until she hides them.
const FAIZA = 1;
const LESSONS = [
  { key: "real-numbers", name: "متجر الأعداد", title: "خصائص الأعداد الحقيقية", ref: "1-1", book: "رياضيات 2", grade: 2, pages: "12–17", total: 6,
    quiz: "6 أسئلة من «تأكد»", about: "مستودع متجر رياضي: رفوف داخل رفوف للأعداد الطبيعية والكلية والصحيحة والنسبية وغير النسبية، وسير فرز ترتّبين عليه طرود الأعداد، وآلات الخصائص عند الكاشير بنموذج مساحة للتوزيع، ومرآة النظير الجمعي والضربي، وفاتورة الزيادة بطريقتين، وتبسيط العبارات الجبرية سطرًا سطرًا.", theme: "shop", owner: FAIZA, startHidden: true },
  { key: "relations-functions", name: "مطار الدوال", title: "العلاقات والدوال", ref: "1-2", book: "رياضيات 2", grade: 2, pages: "18–24", total: 6,
    quiz: "6 أسئلة من «تأكد»", about: "مطار: لوحة مغادرة ترسمين فيها أسهم الرحلات إلى البوابات لتعرفي متى تكون العلاقة دالة ومتى تكون متباينة، وعلاقة واحدة بأربع صور، ورادار الخط الرأسي تسحبينه على المنحنيات، وأضواء المدرج للمنفصلة والمتصلة، وآلة البوابة لرمز الدالة، ولعبة برج المراقبة.", theme: "airport", owner: FAIZA, startHidden: true },
  { key: "special-functions", name: "سكة الدوال", title: "دوال خاصة", ref: "1-3", book: "رياضيات 2", grade: 2, pages: "25–30", total: 6,
    quiz: "6 أسئلة من «تأكد»", about: "سكة قطار: تبنين مخطط السكة قطعة قطعة للدالة المتعددة التعريف، وتقرئين القطع من الرسم، ودرج دالة أكبر عدد صحيح مع أجرة تأجير السيارة، ومنزلقات القيمة المطلقة تحرّكين بها الحرف V، ولعبة غرفة الإشارات.", theme: "rail", owner: FAIZA, startHidden: true },
  { key: "linear-inequalities", name: "سياج المزرعة", title: "تمثيل المتباينات الخطية ومتباينات القيمة المطلقة بيانيًا", ref: "1-4", book: "رياضيات 2", grade: 2, pages: "32–36", total: 6,
    quiz: "6 أسئلة من «تأكد»", about: "مزرعة: المتباينة مرعى والحد سياج، متصل أو متقطع. تحطين خرافًا على الحقل وتشوفين هل هي داخل منطقة الحل، وتبنين السياج بثلاث خطوات (الحد، نقطة الاختبار، التظليل)، وجدول مركز اللغات في الربع الأول، وسياج القيمة المطلقة على شكل V، ولعبة حارسة السياج.", theme: "farm", owner: FAIZA, startHidden: true },
  { key: "inequality-systems", name: "نافذة الإطلاق", title: "حل أنظمة المتباينات الخطية بيانيًا", ref: "1-5", book: "رياضيات 2", grade: 2, pages: "37–43", total: 6,
    quiz: "6 أسئلة من «تأكد»", about: "منصة إطلاق: شروط الطقس نظام متباينات، والإطلاق يصير فقط داخل المنطقة المشتركة. تقارنين منطقتي الحل وتكتشفين المجموعة الخالية، وتخططين جدول مذاكرة فاطمة، وتوجدين رؤوس منطقة الحل خطوة خطوة، ولعبة مركز التحكم تهبطين فيها المركبة داخل منطقة الحل.", theme: "launch", owner: FAIZA, startHidden: true },
  { key: "linear-programming", name: "مصنع الأثواب", title: "البرمجة الخطية والحل الأمثل", ref: "1-6", book: "رياضيات 2", grade: 2, pages: "44–49", total: 6,
    quiz: "6 أسئلة من «تأكد»", about: "مصنع أثواب وطني: القيود تحدد منطقة خطط الإنتاج الممكنة، وتحرّكين خط التكلفة لين يلمس المنطقة عند رأس فتشوفين ليش الحل الأمثل دائمًا عند الرؤوس. جدول الرؤوس للمناطق المحدودة وغير المحدودة، والخطوات السبع لحل مسائل الحياة، ولعبة مديرة المصنع.", theme: "factory", owner: FAIZA, startHidden: true },
  { key: "matrices-intro", name: "مدرجات الملعب", title: "مقدمة في المصفوفات", ref: "2-1", book: "رياضيات 2", grade: 2, pages: "62–68", total: 6,
    quiz: "6 أسئلة من «تأكد»", about: "مدرج ملعب: المصفوفة صفوف وأعمدة، وكل عنصر له مقعد عنوانه الصف ثم العمود. تحددين الرتبة وعنوان العنصر، وتصنّفين مصفوفة الصف والعمود والمربعة والصفرية وتحكمين على تساوي مصفوفتين، وتنظمين إحصائيات اللاعبين في مصفوفة وتحللينها، ولعبة حارسة المدرج.", theme: "stadium", owner: FAIZA, startHidden: true },
  { key: "matrix-operations", name: "معارض المعدّات", title: "العمليات على المصفوفات", ref: "2-2", book: "رياضيات 2", grade: 2, pages: "69–74", total: 6,
    quiz: "6 أسئلة من «تأكد»", about: "مؤسسة معدّات ثقيلة: كل فرع يرسل مصفوفة نفقات ومبيعات، والمؤسسة تجمع العناصر المتناظرة وتضرب في عدد الأسابيع. تكشفين ناتج الجمع والطرح عنصرًا عنصرًا، وتضربين في عدد ثابت وتجربين خصائص الجمع، وتحلين عمليات متعددة خطوة خطوة، ولعبة محاسبة المعرض.", theme: "equip", owner: FAIZA, startHidden: true },
  { key: "matrix-multiply", name: "مسبح البطولة", title: "ضرب المصفوفات", ref: "2-3", book: "رياضيات 2", grade: 2, pages: "75–82", total: 6,
    quiz: "6 أسئلة من «تأكد»", about: "بطولة سباحة: مصفوفة المراكز في عمود النقاط تعطي نقاط كل فريق، يعني صف في عمود. تحكمين متى يكون الضرب معرّفًا ورتبة الناتج، وتكشفين عناصر حاصل الضرب، وتشوفين إن AB لا تساوي BA غالبًا بينما التوزيع والتجميع يتحققان، ولعبة حكَمة السباق.", theme: "pool", owner: FAIZA, startHidden: true },
  { key: "determinants-cramer", name: "محمية النمر", title: "المحدّدات وقاعدة كرامر", ref: "2-4", book: "رياضيات 2", grade: 2, pages: "83–90", total: 6,
    quiz: "6 أسئلة من «تأكد»", about: "محمية نمر: مساحة إقليم النمر المثلث تنحسب بمحدّدة. تحسبين محدّدة الدرجة الثانية بالقطرين، والثالثة بقاعدة الأقطار خطوة خطوة، وتحلين أنظمة المعادلات بقاعدة كرامر وتشوفين ليش |C| = 0 ما يعطي حلًا وحيدًا، ولعبة حارسة المحمية.", theme: "reserve", owner: FAIZA, startHidden: true },
  { key: "inverse-matrices", name: "رحلة الطريق", title: "النظير الضربي للمصفوفة وأنظمة المعادلات الخطية", ref: "2-5", book: "رياضيات 2", grade: 2, pages: "91–97", total: 6,
    quiz: "6 أسئلة من «تأكد»", about: "رحلة بالسيارة من الرياض إلى جدة: محطتا وقود بسعرين، ونعرف مجموع اللترات والمبلغ، فنحل النظام بالمعادلة المصفوفية X = A⁻¹B. تتحققين هل المصفوفتان نظيرتان، وتوجدين النظير الضربي خطوة خطوة، وتحلين الأنظمة، ولعبة محطات الطريق.", theme: "road", owner: FAIZA, startHidden: true },
  { key: "complex-numbers", name: "أنوار العيد", title: "الأعداد المركبة", ref: "3-1", book: "رياضيات 2", grade: 2, pages: "108–114", total: 6,
    quiz: "6 أسئلة من «تأكد»", about: "زينة العيد في الشارع: فانوس i يلف ربع لفة كل ما ضربتي فيه، وجذور الأعداد السالبة، ولوحة عائلة الأعداد المركبة، والجمع بالأسهم على المستوى المركب، ودائرة الأنوار (الجهد = التيار × المعاوقة) في شبكة ضرب تتحول فيها i² إلى −1، ومرآة المرافق للقسمة، وسلسلة زينة تولّعينها.", theme: "eid", owner: FAIZA, startHidden: true },
  { key: "quadratic-formula", name: "نافورة جدة", title: "القانون العام والمميز", ref: "3-2", book: "رياضيات 2", grade: 2, pages: "115–122", total: 6,
    quiz: "6 أسئلة من «تأكد»", about: "نافورة كورنيش جدة: متى يكون الماء على ارتفاع معيّن؟ مرتين أو مرة أو أبد حسب المميز. اشتقاق القانون بإكمال المربع جنب مثال الكتاب، وآلة القانون العام لأي معادلة (نسبية، مكررة، غير نسبية، مركبة)، ولوحة المميز بمهماتها الأربع، وأي طريقة أسهل، ولعبة ألوان النافورة.", theme: "fountain", owner: FAIZA, startHidden: true },
  { key: "polynomials", name: "العمليات على كثيرات الحدود", title: "العمليات على كثيرات الحدود", ref: "3-3", book: "رياضيات 2", grade: 2, pages: "125–130", total: 12,
    quiz: "12 سؤال من «تأكد» و«تدريب على اختبار»", about: "تبسيط وحيدات الحد، وجمع كثيرات الحدود وطرحها وضربها، بمختبرات تفاعلية خطوة بخطوة.", theme: "lab", owner: FAIZA },
  { key: "polynomial-division", name: "ورشة القسمة", title: "قسمة كثيرات الحدود", ref: "3-4", book: "رياضيات 2", grade: 2, pages: "131–135", total: 5,
    quiz: "5 أسئلة من «تأكد» و«تدرّب»", about: "القسمة الطويلة والقسمة التركيبية في ورشة ورقية: مقص وصندوق مساحة وآلة قسمة.", theme: "paper", owner: FAIZA },
  { key: "polynomial-functions", name: "مرصد المنحنيات", title: "دوال كثيرات الحدود", ref: "3-5", book: "رياضيات 2", grade: 2, pages: "138–141", total: 15,
    quiz: "تحدي المحققة: 5 منحنيات × 3 أسئلة", about: "رحلة تحت سماء الليل: الدرجة وسلوك الطرفين والأصفار الحقيقية بمنحنيات حية.", theme: "night", owner: FAIZA },
  { key: "polynomial-equations", name: "خزانة المفاتيح", title: "حل معادلات كثيرات الحدود", ref: "3-6", book: "رياضيات 2", grade: 2, pages: "145–152", total: 6,
    quiz: "6 أسئلة من «تأكد»", about: "كل كثيرة حدود قفل وكل طريقة تحليل مفتاح: مكعب مقطوع من مكعب، وحلقة المفاتيح، والتجميع، والصورة التربيعية، وآلة حل بمنحنى حي، وخزنة تفتحينها بالحلول.", theme: "vault", owner: FAIZA },
  { key: "inductive-reasoning", name: "لوحة المحطة", title: "التبرير الاستقرائي والتخمين", ref: "1-1", book: "رياضيات 1", grade: 1, pages: "12–18", total: 6,
    quiz: "6 أسئلة من «تأكد»", about: "محطة حافلات: لوحة مواعيد آخر سطر فيها مخفي، تخمّنين موعده من النمط. تبحثين عن نمط وتضعين تخمينًا وتجدين الحد التالي، وتكتبين أمثلة حتى يظهر التخمين، وتقرئين بيانات صالون حلاقة من شكل انتشار، وتنقضين التخمينات بمثال مضاد، ولعبة رحلات المحطة.", theme: "bus", owner: FAIZA, startHidden: true },
  { key: "logic", name: "دائرة المصابيح", title: "المنطق", ref: "1-2", book: "رياضيات 1", grade: 1, pages: "19–24", total: 6,
    quiz: "6 أسئلة من «تأكد»", about: "دائرة كهربائية: كل عبارة مفتاح، فالتوالي وصل والتوازي فصل. تحكمين على عبارات الوصل والفصل والنفي، وتملئين جداول الصواب بنفسك، وتقرئين أشكال ڤن بالضغط على مناطقها، ولعبة المصابيح.", theme: "circuit", owner: FAIZA, startHidden: true },
  { key: "conditional-statements", name: "الرد الآلي", title: "العبارات الشرطية", ref: "1-3", book: "رياضيات 1", grade: 1, pages: "26–32", total: 6,
    quiz: "6 أسئلة من «تأكد»", about: "رد آلي يقول «إذا ... فاضغط ...»: تلوّنين الفرض والنتيجة، وتجدين الفرض حتى لو جاء متأخرًا أو بلا «إذا»، وتحكمين على العبارات الشرطية بجدول الصواب، وتبنين العكس والمعكوس والمعاكس الإيجابي وتشوفين أيها متكافئ، ولعبة التحويلة.", theme: "phone", owner: FAIZA, startHidden: true },
  { key: "deductive-reasoning", name: "ملف القضية", title: "التبرير الاستنتاجي", ref: "1-4", book: "رياضيات 1", grade: 1, pages: "37–44", total: 6,
    quiz: "6 أسئلة من «تأكد»", about: "سرقة لوحة من متحف وأربعة مشتبه بهم: تفتحين الأدلة فتستبعدينهم بحقائق وقواعد صائبة. تفرّقين بين التبرير الاستنتاجي والاستقرائي، وتحكمين على الاستنتاجات بقانون الفصل المنطقي مع شكل ڤن، وتربطين عبارتين بقانون القياس المنطقي، ولعبة القضايا.", theme: "detective", owner: FAIZA, startHidden: true },
  { key: "postulates-proofs", name: "لوح المسامير", title: "المسلّمات والبراهين الحرّة", ref: "1-5", book: "رياضيات 1", grade: 1, pages: "45–51", total: 6,
    quiz: "6 أسئلة من «تأكد»", about: "لوح نجارة فيه مسامير وخيط: نقطتان يمر بهما مستقيم واحد، وثلاث نقاط يمر بها مستوى واحد. تتعرفين المسلّمات السبع بأشكالها، وتحكمين على العبارات دائمًا أو أحيانًا أو أبدًا، وترتبين برهانًا حرًا خطوة خطوة، ولعبة الورشة.", theme: "blueprint", owner: FAIZA, startHidden: true },
  { key: "algebraic-proof", name: "ميزان الذهب", title: "البرهان الجبري", ref: "1-6", book: "رياضيات 1", grade: 1, pages: "53–59", total: 6,
    quiz: "6 أسئلة من «تأكد»", about: "ميزان صائغ متزن: تحلّين المعادلة خطوة خطوة دون أن يختل الميزان، وتكتبين مبرر كل خطوة. تتعرفين خصائص المساواة، وتكملين براهين ذات عمودين جبرية وهندسية، ولعبة الصائغ.", theme: "scale", owner: FAIZA, startHidden: true },
  { key: "segment-relationships", name: "محل الأقمشة", title: "إثبات علاقات بين القطع المستقيمة", ref: "1-7", book: "رياضيات 1", grade: 1, pages: "60–65", total: 6,
    quiz: "6 أسئلة من «تأكد»", about: "في محل الأقمشة: تحرّكين علامة القماش والمسطرة فترين مسلّمة المسطرة ومسلّمة جمع أطوال القطع. تحسبين أطوالًا مجهولة، وتتعرفين خصائص تطابق القطع، وتكملين براهين ذات عمودين، ولعبة القص.", theme: "fabric", owner: FAIZA, startHidden: true },
  { key: "angle-relationships", name: "مفترق الطرق", title: "إثبات علاقات بين الزوايا", ref: "1-8", book: "رياضيات 1", grade: 1, pages: "66–73", total: 6,
    quiz: "6 أسئلة من «تأكد»", about: "شارعان يتقاطعان: تديرين أحدهما فترين أن المتقابلتين بالرأس متطابقتان وأن المتجاورتين على مستقيم متكاملتان. تحسبين زوايا بمسلّمة الجمع، وتسمّين النظريات، وتكملين براهين ذات عمودين، ولعبة الإشارات.", theme: "crossroads", owner: FAIZA, startHidden: true },
  { key: "lines-transversals", name: "تقاطع السكة", title: "المستقيمات والقواطع", ref: "2-1", book: "رياضيات 1", grade: 1, pages: "86–91", total: 6,
    quiz: "6 أسئلة من «تأكد»", about: "شارع يقطع قضيبي سكة فيكوّن ثماني زوايا: تضغطين زاويتين فتعرفين اسم الزوج. تميّزين المستقيمات المتوازية والمتخالفة والمستويات المتوازية في صندوق، وتعيّنين القاطع، ولعبة المحطات.", theme: "railway", owner: FAIZA, startHidden: true },
  { key: "parallel-lines-angles", name: "سقالة البناء", title: "الزوايا والمستقيمات المتوازية", ref: "2-2", book: "رياضيات 1", grade: 1, pages: "94–100", total: 6,
    quiz: "6 أسئلة من «تأكد»", about: "لوحان متوازيان في سقالة تقطعهما دعامة: تضغطين زاوية فتضيء الزوايا المطابقة لها والمكملة. تحسبين القياس وتختارين المسلّمة أو النظرية، وتحلين معادلات، وتبرهنين النظريات 2.1 إلى 2.4، ولعبة الطوابق.", theme: "scaffold", owner: FAIZA, startHidden: true },
  { key: "slope-of-lines", name: "طريق الهدا", title: "ميل المستقيم", ref: "2-3", book: "رياضيات 1", grade: 1, pages: "109–116", total: 6,
    quiz: "6 أسئلة من «تأكد»", about: "طريق جبلي بين نقطتين على الشبكة: تحرّكين النقطتين فترين التغير الرأسي والأفقي والميل وانحدار الطريق. تحسبين الميل من نقطتين، وتستعملينه معدلَ تغير للتوقع، وتحكمين على مستقيمين بالتوازي والتعامد، ولعبة المنعطفات.", theme: "mountainroad", owner: FAIZA, startHidden: true },
  { key: "equations-of-lines", name: "باقة الجوال", title: "صيغ معادلة المستقيم", ref: "2-4", book: "رياضيات 1", grade: 1, pages: "117–124", total: 6,
    quiz: "6 أسئلة من «تأكد»", about: "عرضا جوال يمثلهما مستقيمان: الميل سعر الدقيقة والمقطع الرسوم الثابتة. تكتبين معادلة المستقيم بصيغة الميل والمقطع وصيغة الميل ونقطة، ومن نقطتين، ولمستقيم موازٍ أو عمودي، ولعبة الرسائل.", theme: "phoneplan", owner: FAIZA, startHidden: true },
  { key: "proving-lines-parallel", name: "ورشة النجّار", title: "إثبات توازي مستقيمين", ref: "2-5", book: "رياضيات 1", grade: 1, pages: "102–108", total: 6,
    quiz: "6 أسئلة من «تأكد»", about: "نجّار يدير لوحًا على عارضة حتى تتطابق الزاويتان المتناظرتان فيتوازى اللوحان. تحددين أي المستقيمين متوازيان ولماذا، وتجدين x التي تجعلهما متوازيين، وتبرهنين النظريات 2.5 إلى 2.8، ولعبة الألواح.", theme: "workshop", owner: FAIZA, startHidden: true },
  { key: "perpendicular-distance", name: "أقصر طريق", title: "الأعمدة والمسافة", ref: "2-6", book: "رياضيات 1", grade: 1, pages: "127–134", total: 6,
    quiz: "6 أسئلة من تمارين الكتاب", about: "البعد بين نقطة ومستقيم وبين مستقيمين متوازيين، بفرجار متحرك ومستوى إحداثي تسحبين فيه.", theme: "blueprint", owner: FAIZA },
  { key: "triangle-classification", name: "سدو المثلثات", title: "تصنيف المثلثات", ref: "3-1", book: "رياضيات 1-2", grade: 1, pages: "12–18", total: 6,
    quiz: "6 أسئلة من تمارين الكتاب", about: "تسحبين رؤوس المثلث على نول السدو فيصنّف نفسه حسب الزوايا والأضلاع، ثم تكملين لوحة الأنواع السبعة.", theme: "sadu", owner: FAIZA },
  { key: "triangle-angles", name: "روبوت الزوايا", title: "زوايا المثلثات", ref: "3-2", book: "رياضيات 1-2", grade: 1, pages: "20–27", total: 6,
    quiz: "6 أسئلة من تمارين الكتاب", about: "تشغّلين روبوتًا على مسار مثلث، وتقصّين زوايا المثلث وترصّينها على خط مستقيم، ثم الزاوية الخارجية والنتيجتان وورشة صيانة الروبوتات.", theme: "robot", owner: FAIZA },
  { key: "congruent-triangles", name: "المثلثات المتطابقة", title: "المثلثات المتطابقة", ref: "3-3", book: "رياضيات 1-2", grade: 1, pages: "28–35", total: 6,
    quiz: "6 أسئلة من تمارين الكتاب", about: "تركّبين قطعة في فتحة لوحة القيادة بالسحب واللف والقلب، وتطابقين العناصر المتناظرة وترتيب الرؤوس، ثم نظرية الزاوية الثالثة وبناء البرهان وورشة القطع.", theme: "puzzle", owner: FAIZA },
  { key: "congruence-sss-sas", name: "إثبات تطابق المثلثات SSS، SAS", title: "إثبات تطابق المثلثات SSS، SAS", ref: "3-4", book: "رياضيات 1-2", grade: 1, pages: "36–43", total: 6,
    quiz: "6 أسئلة من تمارين الكتاب", about: "ورشة جسور: إطار مثلث ما ينطوي، وثلاثة عيدان ما تركب إلا مثلثًا واحدًا، وعقربا ساعة يحددان الضلع الثالث، ثم المفتشة والمستوى الإحداثي والبراهين ولعبة بناء الجسر.", theme: "bridge", owner: FAIZA, startHidden: true },
  { key: "congruence-asa-aas", name: "إثبات تطابق المثلثات ASA، AAS", title: "إثبات تطابق المثلثات ASA، AAS", ref: "3-5", book: "رياضيات 1-2", grade: 1, pages: "45–51", total: 6,
    quiz: "6 أسئلة من تمارين الكتاب", about: "مسّاحة على ضفة نهر: توجّهين منظارين نحو علم في الضفة الثانية، وتنسخين مثلثًا بزاويتين وضلع، وتكشفين الزاوية الثالثة اللي تحوّل AAS إلى ASA، وتقيسين عرض النهر بمثلثين متطابقين، ثم البراهين ولعبة عبور النهر.", theme: "river", owner: FAIZA, startHidden: true },
  { key: "isosceles-equilateral", name: "المثلثات المتطابقة الضلعين والمتطابقة الأضلاع", title: "المثلثات المتطابقة الضلعين والمثلثات المتطابقة الأضلاع", ref: "3-6", book: "رياضيات 1-2", grade: 1, pages: "54–60", total: 6,
    quiz: "6 أسئلة من تمارين الكتاب", about: "مخيّم في البر: تسحبين رأس عمود الخيمة لين يتطابق الحبلان فتتطابق زاويتا القاعدة، وتطوين الخيمة على عمودها، وتقلبين النظرية، ثم المتطابق الأضلاع وزواياه الستينية، والجبر، وقبة زجاجية تقسّمينها بالمنتصفات، والبرهان، ولعبة نصب المخيّم.", theme: "tent", owner: FAIZA, startHidden: true },
  { key: "coordinate-proof", name: "المثلثات والبرهان الإحداثي", title: "المثلثات والبرهان الإحداثي", ref: "3-7", book: "رياضيات 1-2", grade: 1, pages: "62–66", total: 6,
    quiz: "6 أسئلة من «تأكد» و«تدرب وحل المسائل»", about: "شاشة ملاحة: المسافات بين الرياض وينبع وتبوك تحدد نوع المثلث، ثم تضعين المثلث في أسهل مكان على المستوى، وتكتبين الإحداثيات بالحروف (ليش 2a؟)، وتكملين برهانًا إحداثيًّا، وحاسبة المسافات، ولعبة تثبيت الدبابيس.", theme: "gps", owner: FAIZA, startHidden: true },
  { key: "isosceles-mosaic", name: "مرسم الزجاج المعشّق", title: "المثلثات المتطابقة الضلعين والمثلثات المتطابقة الأضلاع", ref: "3-6", book: "رياضيات 1-2", grade: 1, pages: "54–60", total: 6,
    quiz: "6 أسئلة من تمارين الكتاب", about: "مرسم الزجاج المعشّق: حرّكي شريحة القصّ الذهبية لين يتساوى الضلعان فتضيء زاويتا القاعدة، واطوِي اللوح الزجاجي على منصف الرأس، واقلبي النظرية، ثم كوّني المثلث المتطابق الأضلاع بالزوايا الستينية، وتحدّي لوحات الفسيفساء السريعة.", theme: "mosaic", owner: FAIZA, startHidden: true },
  { key: "coordinate-radar", name: "برج الرادار الإحداثي", title: "المثلثات والبرهان الإحداثي", ref: "3-7", book: "رياضيات 1-2", grade: 1, pages: "62–66", total: 6,
    quiz: "6 أسئلة من «تأكد» و«تدرب وحل المسائل»", about: "برج الرادار الإحداثي: حدّدي إشارات الطائرات الثلاث على شبكة الرادار، وأثبتي نوع المثلث بقانون المسافة، ثم ثبّتي المثلث عند نقطة الأصل لتصفير الإحداثيات، واستنتجي الرموز الجبرية (لماذا 2a؟)، وقودي برهان الملاحة خطوة بخطوة.", theme: "radar", owner: FAIZA, startHidden: true },
  { key: "triangle-bisectors", name: "مثلث المطبخ", title: "المنصِّفات في المثلث", ref: "4-1", book: "رياضيات 1", grade: 1, pages: "81–89", total: 6,
    quiz: "6 أسئلة من «تأكد»", about: "المغسلة والموقد والثلاجة رؤوس مثلث: الطاولة البعيدة بالتساوي عنها عند مركز الدائرة الخارجية، والسجادة التي تمسّ الأضلاع عند مركز الدائرة الداخلية. تستعملين نظريتي العمود المنصِّف ومنصِّف الزاوية وعكسيهما، وتحددين موقع المركزين، ولعبة الوصفات.", theme: "kitchen", owner: FAIZA, startHidden: true },
  { key: "medians-altitudes", name: "طاولة الزجاج", title: "القطع المتوسطة والارتفاعات في المثلث", ref: "4-2", book: "رياضيات 1", grade: 1, pages: "90–97", total: 6,
    quiz: "6 أسئلة من «تأكد»", about: "لوح زجاجي مثلث على دعامة واحدة لا يتّزن إلا عند مركز المثلث. تستعملين نظرية مركز المثلث (ثلثا القطعة المتوسطة)، وتجدين نقطة الاتزان بالإحداثيات، وتصنّفين الارتفاع والقطعة المتوسطة، وتجدين ملتقى الارتفاعات، ولعبة الألواح.", theme: "glasstable", owner: FAIZA, startHidden: true },
  { key: "triangle-inequalities", name: "برج المنقذ", title: "المتباينات في المثلث", ref: "4-3", book: "رياضيات 1", grade: 1, pages: "99–106", total: 6,
    quiz: "6 أسئلة من «تأكد»", about: "مدرِّب على برج ومتدربان في البحر: أكبر زاوية تقابل أطول ضلع. تستعملين متباينة الزاوية الخارجية، وترتّبين الزوايا من الأضلاع والأضلاع من الزوايا بالضغط بالترتيب، وتحلّين مسائل من واقع الحياة، ولعبة التمارين.", theme: "lifeguard", owner: FAIZA, startHidden: true },
  { key: "indirect-proof", name: "موسم التخفيضات", title: "البرهان غير المباشر", ref: "4-4", book: "رياضيات 1", grade: 1, pages: "107–113", total: 6,
    quiz: "6 أسئلة من «تأكد»", about: "تخفيض 25٪ ودفعتِ 80 ريالًا: افترضي أن السعر لم يتجاوز 100 فيظهر التناقض. تكتبين الافتراض الذي يبدأ به البرهان غير المباشر، وترتّبين خطوات براهين جبرية وعددية، وتحددين التناقض في برهان هندسي، ولعبة البطاقات.", theme: "sale", owner: FAIZA, startHidden: true },
  { key: "triangle-inequality", name: "خيوط الزينة", title: "متباينة المثلث", ref: "4-5", book: "رياضيات 1", grade: 1, pages: "114–120", total: 6,
    quiz: "6 أسئلة من «تأكد»", about: "ثلاث قطع من خيط الزينة لا تكوّن مثلثًا إلا إذا كان مجموع كل قطعتين أكبر من الثالثة. تحكمين على أطوال، وتجدين مدى الضلع الثالث بمنزلق، وتكملين براهين ذات عمودين، ولعبة القطع.", theme: "threads", owner: FAIZA, startHidden: true },
  { key: "inequalities-two-triangles", name: "رافعة الإطار", title: "المتباينات في مثلثين", ref: "4-6", book: "رياضيات 1", grade: 1, pages: "121–127", total: 6,
    quiz: "6 أسئلة من «تأكد»", about: "رافعة الإطار ذراعان ثابتان على مفصل: كلما اتسعت الزاوية طال الضلع المقابل. تقارنين الأضلاع والزوايا بمتباينة SAS وعكسها، وتحددين أيّ المتنزهين أبعد، وتجدين مدى x، وتكملين براهين، ولعبة الرافعات.", theme: "garage", owner: FAIZA, startHidden: true },
  { key: "polygon-angles", name: "خلايا العسل", title: "زوايا المضلع", ref: "5-1", book: "رياضيات 1", grade: 1, pages: "140–147", total: 6,
    quiz: "6 أسئلة من «تأكد»", about: "لماذا كل زاوية في خلية النحل 120°؟ تقسمين المضلع إلى مثلثات لتجدي مجموع زواياه الداخلية، وتحلين معادلات زواياه، وتجدين زاوية المضلع المنتظم وعدد أضلاعه، وتدورين حوله لتري أن الخارجية مجموعها 360°.", theme: "honey", owner: FAIZA, startHidden: true },
  { key: "parallelograms", name: "ذراع السلة", title: "متوازي الأضلاع", ref: "5-2", book: "رياضيات 1", grade: 1, pages: "149–156", total: 6,
    quiz: "6 أسئلة من «تأكد»", about: "ذراع مرمى السلة متوازي أضلاع مهما ارتفع: أضلاعه المتقابلة وزواياه المتقابلة متطابقة، والمتحالفة متكاملة، وقطراه ينصف كلٌّ منهما الآخر. تطبقين ذلك في الجبر والإحداثيات والبراهين، ولعبة الرميات.", theme: "court", owner: FAIZA, startHidden: true },
  { key: "parallelogram-tests", name: "صندوق الأدوات", title: "تمييز متوازي الأضلاع", ref: "5-3", book: "رياضيات 1", grade: 1, pages: "157–164", total: 6,
    quiz: "6 أسئلة من «تأكد»", about: "متى تبقى طبقات صندوق الأدوات أفقية؟ تميّزين متوازي الأضلاع بخمسة شروط، وتحكمين هل المعطيات كافية، وتجدين قيم المتغيرات، وتختبرين رؤوسًا على المستوى الإحداثي، وتكملين براهين، ولعبة الطبقات.", theme: "tools", owner: FAIZA, startHidden: true },
  { key: "rectangles", name: "لوحات المعرض", title: "المستطيل", ref: "5-4", book: "رياضيات 1", grade: 1, pages: "166–171", total: 6,
    quiz: "6 أسئلة من «تأكد»", about: "يقيس معلّق اللوحات قطري الإطار: إذا تساويا كانت زواياه قوائم. تتعلمين خصائص المستطيل وتطبقينها في الجبر والإحداثيات والبراهين، ولعبة اللوحات.", theme: "board", owner: FAIZA, startHidden: true },
  { key: "rhombi-squares", name: "فصوص الألماس", title: "المعين والمربع", ref: "5-5", book: "رياضيات 1", grade: 1, pages: "172–178", total: 6,
    quiz: "6 أسئلة من «تأكد»", about: "فصوص الألماس معينات: أضلاعها متطابقة وقطراها متعامدان، وإذا صارت زاويتها قائمة صارت مربعات. تتعلمين خصائص المعين والمربع وشروطهما، وتطبقينها في الجبر والإحداثيات والبراهين، ولعبة الفصوص.", theme: "gem", owner: FAIZA, startHidden: true },
  { key: "trapezoids-kites", name: "صندوق القفز", title: "شبه المنحرف وشكل الطائرة الورقية", ref: "5-6", book: "رياضيات 1", grade: 1, pages: "180–188", total: 6,
    quiz: "6 أسئلة من «تأكد»", about: "طبقات صندوق القفز أشباه منحرفات متطابقة الساقين. تتعلمين خصائص شبه المنحرف وقطعته المتوسطة، وتميزينه على المستوى الإحداثي، وتتعرفين خصائص شكل الطائرة الورقية، ولعبة القفزات.", theme: "vault", owner: FAIZA, startHidden: true },
  { key: "similar-polygons", name: "استوديو الصور", title: "المضلعات المتشابهة", ref: "6-1", book: "رياضيات 1", grade: 1, pages: "72–79", total: 6,
    quiz: "6 أسئلة من «تأكد»", about: "صورة تُطبع بمقاس جديد: تبقى كما هي إذا تغير الطول والعرض بالنسبة نفسها. تكتبين عبارة التشابه وتحددين التناظر، وتقررين هل المضلعان متشابهان وتجدين معامل التشابه، وتجدين الأضلاع المجهولة والمحيط، ولعبة طلبات الطباعة.", theme: "studio", owner: FAIZA, startHidden: true },
  { key: "similar-triangles", name: "مدينة الألعاب", title: "المثلثات المتشابهة", ref: "6-2", book: "رياضيات 1", grade: 1, pages: "80–88", total: 6,
    quiz: "6 أسئلة من «تأكد»", about: "تركي يقيس ارتفاع الأفعوانية بظله: تثبتين تشابه المثلثات بمسلمة AA ونظريتي SSS و SAS، وتجدين الأضلاع المجهولة في مثلث يقطعه مستقيم موازٍ، وتقيسين الارتفاعات بالظلال، وألعاب المدينة.", theme: "park", owner: FAIZA, startHidden: true },
  { key: "parallel-proportional", name: "قطار الشمال", title: "المستقيمات المتوازية والأجزاء المتناسبة", ref: "6-3", book: "رياضيات 1", grade: 1, pages: "90–98", total: 6,
    quiz: "6 أسئلة من «تأكد»", about: "قضيبا سكة القطار يلتقيان في نقطة التلاشي: تستعملين نظرية التناسب في المثلث وعكسها، والقطعة المنصّفة، وتقسيم القاطعين بمستقيمات متوازية، ولعبة محطات القطار.", theme: "rail", owner: FAIZA, startHidden: true },
  { key: "similar-parts", name: "عدسة الأحساء", title: "عناصر المثلثات المتشابهة", ref: "6-4", book: "رياضيات 1", grade: 1, pages: "99–105", total: 6,
    quiz: "6 أسئلة من «تأكد»", about: "مصوّرة تلتقط نخلة في الأحساء: تستعملين تناسب الارتفاعات والمنصّفات والمتوسطات في المثلثات المتشابهة، ونظرية منصّف الزاوية في المثلث، ولعبة جولة التصوير.", theme: "oasis", owner: FAIZA, startHidden: true },
  { key: "reflections", name: "موقف السوق", title: "الانعكاس", ref: "7-1", book: "رياضيات 1", grade: 1, pages: "118–125", total: 6,
    quiz: "6 أسئلة من «تأكد»", about: "أين توقف السيارة ليكون المشي إلى المتجرين أقصر؟ تعكسين الأشكال حول المحورين، وحول مستقيمات أفقية ورأسية، وحول المستقيم y = x، ولعبة قاعة المرايا.", theme: "carpark", owner: FAIZA, startHidden: true },
  { key: "translations", name: "العرض الوطني", title: "الإزاحة (الانسحاب)", ref: "7-2", book: "رياضيات 1", grade: 1, pages: "126–132", total: 6,
    quiz: "6 أسئلة من «تأكد»", about: "فرقة العرض الوطني تتحرك دون أن تستدير: ترسمين الإزاحة بقاعدة (x + a, y + b)، وتجدين القاعدة من نقطة وصورتها، وتتعرفين خصائص الإزاحة، ولعبة خطوات العرض.", theme: "parade", owner: FAIZA, startHidden: true },
  { key: "rotations", name: "مراوح الرياح", title: "الدوران", ref: "7-3", book: "رياضيات 1", grade: 1, pages: "133–139", total: 6,
    quiz: "6 أسئلة من «تأكد»", about: "ريشة مروحة رياح تدور حول محورها: تطبقين قواعد الدوران بزوايا 90° و 180° و 270° حول نقطة الأصل، وتدورين الأشكال، وتتعرفين الدورانات المتكافئة، ولعبة المزرعة.", theme: "windfarm", owner: FAIZA, startHidden: true },
  { key: "composition", name: "آثار الشاطئ", title: "تركيب التحويلات الهندسية", ref: "7-4", book: "رياضيات 1", grade: 1, pages: "141–147", total: 6,
    quiz: "6 أسئلة من «تأكد»", about: "آثار الأقدام على الشاطئ إزاحة يتبعها انعكاس: تركّبين تحويلين هندسيين، وتكتشفين أن انعكاسين يكافئان إزاحة أو دورانًا، ولعبة تتبّع الآثار.", theme: "beach", owner: FAIZA, startHidden: true },
  { key: "symmetry", name: "النقوش الإسلامية", title: "التماثل", ref: "7-5", book: "رياضيات 1", grade: 1, pages: "154–159", total: 6,
    quiz: "6 أسئلة من «تأكد»", about: "نجوم النقوش الإسلامية تنطبق على نفسها: تحددين محاور التماثل، ورتبة التماثل الدوراني ومقداره، وتماثل المجسمات حول مستوى أو محور، ولعبة ورشة النقش.", theme: "mashrabiya", owner: FAIZA, startHidden: true },
  { key: "dilations", name: "غرفة التحميض", title: "التمدد", ref: "7-6", book: "رياضيات 1", grade: 1, pages: "160–166", total: 6,
    quiz: "6 أسئلة من «تأكد»", about: "جهاز تكبير الصور في غرفة التحميض تمدد: ترسمين صورة الشكل بالتمدد في المستوى الإحداثي، وتميزين التكبير من التصغير، وتحلين مسألة جهاز التكبير، ولعبة طباعة الصور.", theme: "darkroom", owner: FAIZA, startHidden: true },
  { key: "circle-circumference", name: "العجلة الدوارة", title: "الدائرة ومحيطها", ref: "8-1", book: "رياضيات 1", grade: 1, pages: "178–185", total: 6,
    quiz: "6 أسئلة من «تأكد»", about: "العجلة الدوارة دائرة: تتعرفين نصف القطر والوتر والقطر، والدوائر المتطابقة والمتحدة في المركز، وتحسبين محيط الدائرة وقطرها، ولعبة دورات العجلة.", theme: "wheel", owner: FAIZA, startHidden: true },
  { key: "angles-arcs", name: "ساعة الحائط", title: "قياس الزوايا والأقواس", ref: "8-2", book: "رياضيات 1", grade: 1, pages: "186–193", total: 6,
    quiz: "6 أسئلة من «تأكد»", about: "عقارب الساعة تكوّن زوايا مركزية: تجدين قياس الزاوية المركزية، وتصنفين الأقواس وتجدين قياساتها، وتجمعين الأقواس المتجاورة، وتحسبين طول القوس، ولعبة ضبط الساعة.", theme: "clock", owner: FAIZA, startHidden: true },
  { key: "remainder-factor", name: "دائرة الباقي", title: "نظريتا الباقي والعوامل", ref: "3-7", book: "رياضيات 2", grade: 2, pages: "154–159", total: 6,
    quiz: "6 أسئلة من «تأكد»", about: "لوحة إلكترونيات: القسمة الطويلة والتعويض المباشر يتسابقان لنفس العدد، ودائرة التعويض التركيبي تشغّل لمبة الباقي، وكاشف عوامل تولّع لمبته خضراء عند الصفر، وورشة صيانة الدوائر.", theme: "circuit", owner: FAIZA, startHidden: true },
  { key: "roots-zeros", name: "غوص اللؤلؤ", title: "الجذور والأصفار", ref: "3-8", book: "رياضيات 2", grade: 2, pages: "160–166", total: 6,
    quiz: "6 أسئلة من «تأكد»", about: "رحلة غوص: المحور x سطح البحر وكل صفر حقيقي لؤلؤة، والتخيلية مخبّاة في الصدفة تجي توأمًا. كم لؤلؤة حسب الدرجة، وعدّاد أمواج ديكارت، وبناء الدالة من أصفارها، ورحلة غوص تجمعين فيها عقدك.", theme: "pearl", owner: FAIZA, startHidden: true },
  { key: "operations-on-functions", name: "خط التعبئة", title: "العمليات على الدوال", ref: "4-1", book: "رياضيات 2", grade: 2, pages: "178–184", total: 6,
    quiz: "6 أسئلة من «تأكد»", about: "مصنع عصير يمر فيه العدد على آلتين، ولو بدّلنا ترتيبهما تغيّر الناتج. تجمعين الدوال وتطرحينها وتضربينها وتقسمينها وتحددين المجال، وتركّبين دالتين بالأزواج المرتبة وبالصيغ، ولعبة صناديق العصير.", theme: "juice", owner: FAIZA, startHidden: true },
  { key: "inverse-functions", name: "مكتب الصرافة", title: "العلاقات والدوال العكسية", ref: "4-2", book: "رياضيات 2", grade: 2, pages: "185–189", total: 6,
    quiz: "6 أسئلة من «تأكد»", about: "مكتب صرافة يحوّل الريال إلى دولار ويرجعه، فكل دالة تلغي عمل الأخرى. تجدين العلاقة العكسية بتبديل الإحداثيين وتمثيلها حول y = x، وتوجدين معكوس الدالة وتختبرينه بالخط الأفقي، وتتحققين بالتركيب، ولعبة شبّاك الصرف.", theme: "exchange", owner: FAIZA, startHidden: true },
  { key: "square-root-functions", name: "ساعة البندول", title: "دوال ومتباينات الجذر التربيعي", ref: "4-3", book: "رياضيات 2", grade: 2, pages: "191–195", total: 6,
    quiz: "6 أسئلة من «تأكد»", about: "ساعة بندول يزيد زمن تأرجحها مع الطول لكن ببطء، لأن الطول تحت الجذر. تعيّنين مجال دالة الجذر ومداها وتمثلينها بالمنزلقات، وتقرئين التمثيل في مسائل من الواقع، وتمثلين متباينات الجذر، ولعبة دقّات الساعة.", theme: "clock", owner: FAIZA, startHidden: true },
  { key: "nth-roots", name: "مدينة المكعبات", title: "الجذر النوني", ref: "4-4", book: "رياضيات 2", grade: 2, pages: "196–200", total: 6,
    quiz: "6 أسئلة من «تأكد»", about: "مدينة من المكعبات: مربع ضلعه 4 فيه 16 مكعبًا ومكعب ضلعه 4 فيه 64. تجدين الجذر النوني، وتعدّين الجذور الحقيقية حسب الدليل والإشارة، وتبسّطين الجذور، وتعرفين متى نكتب القيمة المطلقة، ولعبة أبراج المدينة.", theme: "blocks", owner: FAIZA, startHidden: true },
  { key: "radical-expressions", name: "ورشة المستطيل الذهبي", title: "العمليات على العبارات الجذرية", ref: "4-5", book: "رياضيات 2", grade: 2, pages: "203–208", total: 6,
    quiz: "6 أسئلة من «تأكد»", about: "مستطيل ذهبي نقص منه مربعًا فيبقى مستطيل ذهبي أصغر. تبسّطين الجذور بخاصيتي الضرب والقسمة، وتجمعين الجذور المتشابهة وتضربين ثنائيات الحد، وتنطقين المقام بالمرافق، ولعبة لوحات الورشة.", theme: "golden", owner: FAIZA, startHidden: true },
  { key: "rational-exponents", name: "معرض الأجهزة", title: "الأسس النسبية", ref: "4-6", book: "رياضيات 2", grade: 2, pages: "209–214", total: 6,
    quiz: "6 أسئلة من «تأكد»", about: "ثمن برّادة ماء بعد ستة أشهر يحتاج أسًّا نسبيًا قدره نصف. تكتبين العبارة بالصورتين الأسية والجذرية، وتجدين قيم الأسس النسبية والسالبة، وتبسّطين العبارات، ولعبة رفوف المعرض.", theme: "shop", owner: FAIZA, startHidden: true },
  { key: "radical-equations", name: "قفزة التحليق", title: "حل المعادلات والمتباينات الجذرية", ref: "4-7", book: "رياضيات 2", grade: 2, pages: "215–220", total: 6,
    quiz: "6 أسئلة من «تأكد»", about: "زمن تحليق لاعبة السلة يحدد ارتفاع قفزتها. تحلين المعادلات الجذرية وتكشفين الحل الدخيل بالتمثيل البياني، وتحلين معادلات الجذر التكعيبي والنوني، والمتباينات الجذرية على خط الأعداد، ولعبة الرميات الحرة.", theme: "court", owner: FAIZA, startHidden: true },
  { key: "rational-multiply", name: "ورشة الكسور", title: "ضرب العبارات النسبية وقسمتها", ref: "5-1", book: "رياضيات 2", grade: 2, pages: "12–20", total: 6,
    quiz: "6 أسئلة من «تأكد»", about: "نبسّط العبارات النسبية كما نبسّط الكسور: تجدين القيم التي تجعلها غير معرّفة، وتخرجين −1 عاملًا مشتركًا، وتضربين وتقسمين، وتبسّطين الكسور المركّبة، ولعبة طاولة الورشة.", theme: "workshop", owner: FAIZA, startHidden: true },
  { key: "rational-add", name: "طريق الهجرة", title: "جمع العبارات النسبية وطرحها", ref: "5-2", book: "رياضيات 2", grade: 2, pages: "21–26", total: 6,
    quiz: "6 أسئلة من «تأكد»", about: "رحلة ذهاب وعودة بين مكة المكرمة والمدينة المنورة بسرعتين: تجدين المضاعف المشترك الأصغر لكثيرات الحدود، وتجمعين العبارات النسبية وتطرحينها، وتبسّطين الكسور المركّبة بطريقتين، ولعبة محطات الطريق.", theme: "highway", owner: FAIZA, startHidden: true },
  { key: "reciprocal-functions", name: "هدية التخرج", title: "تمثيل دوال المقلوب بيانيًا", ref: "5-3", book: "رياضيات 2", grade: 2, pages: "27–32", total: 6,
    quiz: "6 أسئلة من «تأكد»", about: "صديقات يتقاسمن ثمن هدية تخرج: تجدين القيم التي تجعل دالة المقلوب غير معرّفة، وتحددين خطي التقارب والمجال والمدى، وتحرّكين a و h و k لترسمي دالتك، ولعبة متجر الهدايا.", theme: "gift", owner: FAIZA, startHidden: true },
  { key: "rational-functions", name: "دورية البحر", title: "تمثيل الدوال النسبية بيانيًا", ref: "5-4", book: "رياضيات 2", grade: 2, pages: "34–39", total: 6,
    quiz: "6 أسئلة من «تأكد»", about: "متوسط سرعة قارب خفر السواحل دالة نسبية: تمثلين الدوال النسبية بخطوات، وتجدين خطوط التقارب الرأسية والأفقية بمقارنة الدرجتين، وتكتشفين نقاط الانفصال، ولعبة دوريات البحر.", theme: "patrol", owner: FAIZA, startHidden: true },
  { key: "variation-functions", name: "أرجوحة التوازن", title: "دوال التغير", ref: "5-5", book: "رياضيات 2", grade: 2, pages: "41–46", total: 6,
    quiz: "6 أسئلة من «تأكد»", about: "أرجوحة حديقة تتوازن حين يتساوى حاصل ضرب الوزن في البعد: تحلين مسائل التغير الطردي والمشترك والعكسي والمركّب، وتميزين نوع التغير من معادلته، ولعبة ألعاب الحديقة.", theme: "seesaw", owner: FAIZA, startHidden: true },
  { key: "rational-equations", name: "حملة الحي النظيف", title: "حل المعادلات والمتباينات النسبية", ref: "5-6", book: "رياضيات 2", grade: 2, pages: "47–52", total: 6,
    quiz: "6 أسئلة من «تأكد»", about: "حملة توعية في الحي تحتاج حل معادلة نسبية: تحلين المعادلات النسبية وتستثنين الحلول الدخيلة، وتحلين مسائل الحركة والعمل، وتحلين المتباينات النسبية على خط الأعداد، ولعبة مهام الحملة.", theme: "campaign", owner: FAIZA, startHidden: true },
  { key: "sequences-functions", name: "المهرجان الكشفي", title: "المتتابعات بوصفها دوال", ref: "6-1", book: "رياضيات 2", grade: 2, pages: "66–72", total: 6,
    quiz: "6 أسئلة من «تأكد»", about: "صفوف المهرجان الكشفي متتابعة حسابية: تميزين المتتابعات الحسابية والهندسية وتجدين حدودها التالية، وتمثلينها بيانيًا، وتكتبين المتتابعة الحسابية دالة خطية، ولعبة رفع الرايات.", theme: "scouts", owner: FAIZA, startHidden: true },
  { key: "arithmetic-sequences", name: "مضمار الجري", title: "المتتابعات والمتسلسلات الحسابية", ref: "6-2", book: "رياضيات 2", grade: 2, pages: "72–79", total: 6,
    quiz: "6 أسئلة من «تأكد»", about: "خطة فيصل للجري متتابعة حسابية: تكتبين صيغة الحد النوني، وتجدين الأوساط الحسابية، وتحسبين مجموع المتسلسلة الحسابية وقيمة رمز سيجما، ولعبة لفات المضمار.", theme: "track", owner: FAIZA, startHidden: true },
  { key: "geometric-sequences", name: "سلسلة الرسائل", title: "المتتابعات والمتسلسلات الهندسية", ref: "6-3", book: "رياضيات 2", grade: 2, pages: "80–87", total: 6,
    quiz: "6 أسئلة من «تأكد»", about: "رسائل البريد المتسلسلة متتابعة هندسية: تكتبين صيغة الحد النوني، وتجدين الأوساط الهندسية، وتحسبين مجموع المتسلسلة الهندسية ورمز سيجما، ولعبة تمرير الرسائل.", theme: "mail", owner: FAIZA, startHidden: true },
  { key: "infinite-geometric-series", name: "الأرجوحة", title: "المتسلسلات الهندسية اللانهائية", ref: "6-4", book: "رياضيات 2", grade: 2, pages: "88–93", total: 6,
    quiz: "6 أسئلة من «تأكد»", about: "أرجوحة تتناقص مرجحتها متسلسلة هندسية لانهائية: تميزين المتسلسلة المتقاربة من المتباعدة، وتجدين مجموعها، وتحولين الكسر الدوري إلى كسر اعتيادي، ولعبة المرجحة.", theme: "swing", owner: FAIZA, startHidden: true },
  { key: "binomial-theorem", name: "لوح الكرات", title: "نظرية ذات الحدين", ref: "6-5", book: "رياضيات 2", grade: 2, pages: "94–98", total: 6,
    quiz: "6 أسئلة من «تأكد»", about: "لوح الكرات ومثلث باسكال: تفكين ذات الحدين بمثلث باسكال والتوافيق، وبمعاملات مختلفة، وتجدين حدًا معينًا واحتمالًا بنظرية ذات الحدين، ولعبة إسقاط الكرات.", theme: "pegs", owner: FAIZA, startHidden: true },
  { key: "mathematical-induction", name: "أحجار الدومينو", title: "البرهان باستعمال مبدأ الاستقراء الرياضي", ref: "6-6", book: "رياضيات 2", grade: 2, pages: "99–102", total: 6,
    quiz: "6 أسئلة من «تأكد»", about: "أحجار الدومينو تشرح مبدأ الاستقراء الرياضي: تبرهنين صحة صيغ المجموع وقابلية القسمة بثلاث خطوات، وتثبتين خطأ جملة بمثال مضاد، ولعبة صف الدومينو.", theme: "dominoes", owner: FAIZA, startHidden: true },
];
const BY_KEY = Object.fromEntries(LESSONS.map(l => [l.key, l]));

// A teacher's public page (the user asked, 2026-12-01): one link she sends to other teachers, with every lesson she gave,
// by grade and chapter, so anyone can open a lesson and teach from it. The path is the page's address on the site.
// A visitor opens a lesson from it with ?share=1: that opens even a lesson hidden from her students, and the quiz there
// is practice only (nothing is saved: the server refuses a closed lesson's score anyway).
// The teacher picks in her panel which lessons the page shows (the user asked, 2026-12-01); a lesson with no row is shown.
// A lesson she takes off the page is off its share link too.
const SHOWCASES = [{ path: "faiza", owner: FAIZA, name: "فائزة محمد جبوع" }];
const showcaseOf = l => SHOWCASES.find(s => s.owner === l.owner) || null;
const SUBJECT = "رياضيات";

// The lessons a teacher's panel shows: the ones she owns, in her math panel (not in another subject's panel she has).
// The principal and the platform admin get none.
const panelLessons = (role, login, subject) =>
  role !== "teacher" ? [] : LESSONS.filter(l => l.owner === login && (!subject || String(subject).includes(SUBJECT)));

const idOf = v => String(v ?? "").replace(/[٠-٩]/g, d => "٠١٢٣٤٥٦٧٨٩".indexOf(d)).replace(/\D/g, "");
// The answers a quiz page sends: one per question, plain text only (the panel escapes it), numbered in the book's order.
// They are kept only when they add up to the score and cover the whole quiz, so the sheet and the score always agree.
const clip = v => String(v ?? "").replace(/[\u0000-\u0008\u000b-\u001f]/g, "").trim().slice(0, 400);
function answersOf(raw, l, score) {
  if (!Array.isArray(raw) || raw.length !== l.total) return null;
  const out = [];
  for (const a of raw) {
    const q = Number(a?.q);
    if (!Number.isInteger(q) || q < 0 || q >= l.total || out.some(x => x.q === q)) return null;
    out.push({ q, ok: a.ok === true, t: clip(a.t), p: clip(a.p), r: clip(a.r) });
  }
  if (out.filter(a => a.ok).length !== score) return null;
  return out.sort((a, b) => a.q - b.q);
}
const firstName = name => String(name || "").trim().split(/\s+/)[0] || "";

// A whole class answers on one school network at once, so the limit is per address but generous.
const WINDOW_MS = 10 * 60 * 1000;
const MAX_HITS = 300;
const hits = new Map();
const limited = ip => {
  const now = Date.now();
  const list = (hits.get(ip) || []).filter(t => now - t < WINDOW_MS);
  list.push(now);
  hits.set(ip, list);
  return list.length > MAX_HITS;
};
setInterval(() => {
  const now = Date.now();
  for (const [ip, list] of hits) if (list.every(t => now - t >= WINDOW_MS)) hits.delete(ip);
}, WINDOW_MS).unref();

// A student of any active teacher; only her first name and her grade ever leave the server.
// grade is null when her class has no grade in its name (an old "1"/"2" name): she then sees every lesson.
async function studentOf(pool, id) {
  const { rows } = await pool.query(
    "SELECT s.name, s.class FROM students s JOIN teachers t ON t.id = s.teacher_id AND t.active WHERE s.national_id = $1 ORDER BY s.teacher_id", [id]);
  if (!rows.length) return null;
  // She may be on several teachers' lists; a class that names her grade wins over an old name without one.
  const grade = rows.map(r => Report.classParts(r.class)?.grade).find(Boolean) || null;
  return { name: rows[0].name, grade };
}
// Each grade sees its own lessons only (the user asked, 2026-11-02): a student of الثاني الثانوي sees the second grade's.
const forGrade = (l, grade) => !grade || l.grade === grade;

async function resultsOf(pool, id) {
  const { rows } = await pool.query("SELECT lesson, score, total, best, attempts FROM lesson_results WHERE national_id = $1", [id]);
  return Object.fromEntries(rows.filter(r => BY_KEY[r.lesson]).map(r => [r.lesson, { score: r.score, total: r.total, best: r.best, attempts: r.attempts }]));
}

// Each lesson is shown to students, hidden, or scheduled: open from one time and closed from another (either may be left
// out). The teacher picks the times in Riyadh time; they are kept as instants. A lesson with no row is shown, unless its
// catalog entry has startHidden. Staff signed in to the panel always see and open every lesson, to check it or show it
// in class. A hidden lesson is left out of the library, its page shows a locked notice and its quiz saves nothing.
// One server runs the site, so the rows are read once and kept in memory; the panel's changes update both.
let POOL = null, vis = null;
async function visibility() {
  if (!vis && POOL) {
    const { rows } = await POOL.query("SELECT lesson, mode, opens_at, closes_at FROM lesson_visibility");
    vis = new Map(rows.map(r => [r.lesson, { mode: r.mode, opens: r.opens_at?.toISOString() || null, closes: r.closes_at?.toISOString() || null }]));
  }
  return vis || new Map();
}
const MODES = ["shown", "hidden", "scheduled"];
// Whether students can open the lesson now; a scheduled one also says whether its window is still to come or has passed.
function stateOf(l, map, now = Date.now()) {
  const v = map.get(l.key) || { mode: l.startHidden ? "hidden" : "shown", opens: null, closes: null };
  if (v.mode !== "scheduled") return { ...v, open: v.mode === "shown" };
  const o = v.opens ? Date.parse(v.opens) : -Infinity, c = v.closes ? Date.parse(v.closes) : Infinity;
  return { ...v, open: now >= o && now < c, phase: now < o ? "before" : now >= c ? "after" : "during" };
}
// A time in another year names its year.
const riyadh = iso => new Date(iso).toLocaleString("ar-SA-u-nu-latn-ca-gregory", { timeZone: "Asia/Riyadh", weekday: "long", day: "numeric", month: "long",
  ...(new Date(iso).getUTCFullYear() !== new Date().getUTCFullYear() ? { year: "numeric" } : {}), hour: "numeric", minute: "2-digit" });
// Which lessons are off the teacher's public page, read once and kept in memory like the visibility.
let pub = null;
async function showcased() {
  if (!pub && POOL) {
    const { rows } = await POOL.query("SELECT lesson, shown FROM lesson_showcase");
    pub = new Map(rows.map(r => [r.lesson, r.shown]));
  }
  return pub || new Map();
}
const onShowcase = (l, map) => !!showcaseOf(l) && map.get(l.key) !== false;

// One line on a lesson's state, for staff in the library and on its locked page.
function stateText(s) {
  if (s.mode === "shown") return "ظاهر للطالبات";
  if (s.mode === "hidden") return "مخفي عن الطالبات";
  if (s.phase === "before") return `يفتح ${riyadh(s.opens)}`;
  if (s.phase === "after") return `انقفل ${riyadh(s.closes)}`;
  return s.closes ? `مفتوح، ويقفل ${riyadh(s.closes)}` : "مفتوح للطالبات";
}
const staffOf = (app, req) => !!(typeof app.locals.readSession === "function" && app.locals.readSession(req));

function lockedPage(l, s) {
  const esc = v => String(v ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const [icon, head, line] = s.mode === "scheduled" && s.phase === "before"
    ? ["⏳", "الدرس ما فتح للحين", `يفتح ${riyadh(s.opens)}.`]
    : s.mode === "scheduled" && s.phase === "after"
      ? ["🔒", "انتهى وقت هذا الدرس", `انقفل ${riyadh(s.closes)}. لو تحتاجينه اسألي معلمتك.`]
      : ["🔒", "هذا الدرس مو متاح الحين", "معلمتك بتفتحه لكم في وقته."];
  return `<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(l.name)}</title><meta name="robots" content="noindex">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=IBM+Plex+Sans+Arabic:wght@400;600;700&display=swap">
<style>:root{--bg:#f4f7f6;--card:#fff;--ink:#12302e;--muted:#5b6f6d;--line:#dbe5e3;--accent:#0f766e;color-scheme:light dark}
@media (prefers-color-scheme:dark){:root{--bg:#0e1716;--card:#16211f;--ink:#e6f0ee;--muted:#9db1ae;--line:#26332f;--accent:#2bb3a4}}
body{margin:0;min-height:100vh;display:grid;place-items:center;padding:16px;box-sizing:border-box;background:var(--bg);color:var(--ink);font-family:"IBM Plex Sans Arabic","Segoe UI",Tahoma,sans-serif;line-height:1.8}
.box{box-sizing:border-box;background:var(--card);border:1px solid var(--line);border-radius:20px;padding:28px 24px;max-width:420px;width:100%;text-align:center}
.i{font-size:44px}h1{font-size:20px;margin:6px 0}p{color:var(--muted);margin:0 0 6px}small{color:var(--muted)}
a{display:inline-block;margin-top:14px;background:var(--accent);color:#fff;text-decoration:none;font-weight:700;border-radius:10px;padding:8px 18px}</style></head>
<body><main class="box"><div class="i">${icon}</div><small>الدرس <bdi dir="ltr">${esc(l.ref)}</bdi> · ${esc(l.title)}</small><h1>${head}</h1><p>${esc(line)}</p>
<a href="/lessons">مكتبة الدروس ←</a></main></body></html>`;
}

// The lesson's page, for students only while it is open. Staff always get it.
const gatePage = (app, key) => async (req, res, next) => {
  const l = BY_KEY[key];
  if (!l || staffOf(app, req)) return next();
  let s;
  try {
    if (req.query.share === "1" && onShowcase(l, await showcased())) return next();
    s = stateOf(l, await visibility());
  } catch (err) { console.error(err); return next(); }
  if (s.open) return next();
  res.status(403).set("Cache-Control", "no-cache").type("html").send(lockedPage(l, s));
};

function mount(app, pool) {
  POOL = pool;
  const json = express.json({ limit: "1kb" });
  const guard = fn => async (req, res) => {
    if (limited(req.ip)) return res.status(429).json({ error: "rate_limited" });
    try { await fn(req, res); } catch (err) { console.error(err); res.status(500).json({ error: "server_error" }); }
  };

  // The library lists a student's own grade only, once she gives her ID. Staff signed in to the panel (a teacher, the
  // principal, the admin) see every grade, so a teacher can open any lesson in class.
  // Students get the open lessons only; staff get all of them, each with its state.
  app.get("/api/lessons", async (req, res) => {
    res.set("Cache-Control", "no-cache");
    const staff = staffOf(app, req);
    let map;
    try { map = await visibility(); } catch (err) { console.error(err); return res.status(500).json({ error: "server_error" }); }
    const list = LESSONS.map(l => ({ l, s: stateOf(l, map) })).filter(x => staff || x.s.open);
    res.json({ staff, lessons: list.map(({ l: { key, name, title, ref, book, grade, pages, total, quiz, about, theme }, s }) =>
      ({ key, name, title, ref, book, grade, gradeLabel: Report.GRADES[grade - 1], pages, total, quiz, about, theme,
        ...(staff ? { open: s.open, state: stateText(s) } : {}) })) });
  });

  // The teacher's public page: her lessons, whether shown to her students or not, and nothing about any student.
  app.get("/api/showcase/:path", async (req, res) => {
    const sc = SHOWCASES.find(s => s.path === req.params.path);
    if (!sc) return res.status(404).json({ error: "not_found" });
    res.set("Cache-Control", "no-cache");
    let map;
    try { map = await showcased(); } catch (err) { console.error(err); return res.status(500).json({ error: "server_error" }); }
    const mine = LESSONS.filter(l => l.owner === sc.owner && onShowcase(l, map));
    res.json({ teacher: getTeacher(sc.owner)?.name || sc.name, subject: SUBJECT,
      lessons: mine.map(({ key, name, title, ref, book, grade, pages, quiz, about, theme }) =>
        ({ key, name, title, ref, book, grade, gradeLabel: Report.GRADES[grade - 1], chapter: Number(String(ref).split("-")[0]) || null, pages, quiz, about, theme })) });
  });

  // The student says who she is before the quiz; she gets her first name back and the scores she already has.
  app.post("/api/lessons/student", json, guard(async (req, res) => {
    const id = idOf(req.body?.id);
    if (id.length < 9 || id.length > 10) return res.status(400).json({ error: "invalid_id" });
    const s = await studentOf(pool, id);
    if (!s) return res.status(404).json({ error: "not_found" });
    const g = s.grade, l = BY_KEY[req.body?.lesson];
    // From a lesson's quiz: whether that lesson is for her grade (a link may have been passed on from another grade).
    // And whether it is open now: a page left open past the lesson's closing time saves nothing.
    const fit = l ? { fits: forGrade(l, g), lessonGrade: Report.GRADES[l.grade - 1],
      open: staffOf(app, req) || stateOf(l, await visibility()).open } : {};
    res.json({ name: firstName(s.name), grade: g, gradeLabel: g ? Report.GRADES[g - 1] : null, ...fit, results: await resultsOf(pool, id) });
  }));

  // A quiz of 15 questions with their texts is a few kilobytes.
  app.post("/api/lessons/:lesson/result", express.json({ limit: "24kb" }), guard(async (req, res) => {
    const l = BY_KEY[req.params.lesson];
    if (!l) return res.status(404).json({ error: "not_found" });
    const id = idOf(req.body?.id), score = Number(req.body?.score);
    if (!Number.isInteger(score) || score < 0 || score > l.total) return res.status(400).json({ error: "invalid_score" });
    const s = await studentOf(pool, id);
    if (!s) return res.status(404).json({ error: "not_found" });
    if (!forGrade(l, s.grade)) return res.status(403).json({ error: "wrong_grade" });
    if (!staffOf(app, req) && !stateOf(l, await visibility()).open) return res.status(403).json({ error: "closed" });
    const a = answersOf(req.body?.answers, l, score), answers = a ? JSON.stringify(a) : null;
    const { rows } = await pool.query(
      `INSERT INTO lesson_results (national_id, lesson, score, total, best, answers) VALUES ($1, $2, $3, $4, $3, $5)
       ON CONFLICT (national_id, lesson) DO UPDATE SET attempts = lesson_results.attempts + 1,
         best = GREATEST(lesson_results.best, EXCLUDED.score), last_at = now()
       RETURNING score, total, best, attempts`, [id, l.key, score, l.total, answers]);
    const r = rows[0];
    res.json({ first: r.attempts === 1, score: r.score, total: r.total, best: r.best, attempts: r.attempts });
  }));
}

// The panel's "الدروس" tab: the owner's students and their scores, in the lessons she owns that fit the grades she teaches.
// The overview carries each result's right/wrong marks; one lesson's page carries the full answers, for its question
// analysis and each student's answer sheet.
function mountPanel(router, pool) {
  // Her lessons and students, or the reason she has none. The principal and other teachers get nothing.
  async function mineOf(req, res) {
    if (req.role !== "teacher") { res.status(403).json({ error: "forbidden", errors: ["الدروس التفاعلية تشوفها المعلمة صاحبتها فقط"] }); return null; }
    const subject = String(getTeacher(req.tid)?.subject || "");
    return { subject, mine: panelLessons(req.role, req.login, subject) };
  }
  // Whether the lesson is on her public page, and the page's address; null when she has no page.
  const pubView = (l, map) => { const sc = showcaseOf(l); return sc ? { shown: onShowcase(l, map), path: `/${sc.path}` } : null; };
  const visView = (l, map) => { const s = stateOf(l, map); return { mode: s.mode, opens: s.opens, closes: s.closes, open: s.open, text: stateText(s) }; };
  const resultOf = (r, full) => ({ score: r.score, total: r.total, best: r.best, attempts: r.attempts, at: r.first_at,
    marks: Array.isArray(r.answers) ? r.answers.map(a => (a.ok ? 1 : 0)).join("") : null, ...(full ? { answers: r.answers || null } : {}) });

  router.get("/lessons", async (req, res) => {
    const m = await mineOf(req, res); if (!m) return;
    const { subject, mine } = m;
    if (!mine.length) return res.json({ subject, lessons: [], students: [] });
    const keys = mine.map(l => l.key);
    const { rows } = await pool.query(
      `SELECT s.national_id, s.name, s.class, s.learning_difficulty, r.lesson, r.score, r.total, r.best, r.attempts, r.first_at, r.answers
       FROM students s LEFT JOIN lesson_results r ON r.national_id = s.national_id AND r.lesson = ANY($2)
       WHERE s.teacher_id = $1 ORDER BY s.class NULLS LAST, s.name`, [req.tid, keys]);
    const students = new Map();
    for (const r of rows) {
      const s = students.get(r.national_id) || { id: r.national_id, name: r.name, class: r.class, ld: !!r.learning_difficulty, results: {} };
      if (r.lesson && BY_KEY[r.lesson]) s.results[r.lesson] = resultOf(r, false);
      students.set(r.national_id, s);
    }
    const list = [...students.values()];
    // Her lessons for the grades she teaches, and any of hers her students have already taken.
    const grades = new Set(list.map(s => Report.classParts(s.class)?.grade).filter(Boolean));
    const taken = new Set(list.flatMap(s => Object.keys(s.results)));
    const map = await visibility(), pmap = await showcased();
    const lessons = mine.filter(l => taken.has(l.key) || !grades.size || grades.has(l.grade))
      .map(l => ({ key: l.key, name: l.name, title: l.title, ref: l.ref, grade: l.grade, gradeLabel: Report.GRADES[l.grade - 1], total: l.total, vis: visView(l, map), pub: pubView(l, pmap) }));
    res.json({ subject, lessons, students: lessons.length ? list : [] });
  });

  // One lesson: every student of hers with her first attempt's answers.
  async function lessonRows(req, res) {
    const m = await mineOf(req, res); if (!m) return null;
    const l = m.mine.find(x => x.key === req.params.key);
    if (!l) { res.status(404).json({ error: "not_found", errors: ["الدرس غير موجود"] }); return null; }
    const { rows } = await pool.query(
      `SELECT s.national_id, s.name, s.class, r.score, r.total, r.best, r.attempts, r.first_at, r.answers
       FROM students s LEFT JOIN lesson_results r ON r.national_id = s.national_id AND r.lesson = $2
       WHERE s.teacher_id = $1 ORDER BY s.class NULLS LAST, s.name`, [req.tid, l.key]);
    return { l, students: rows.map(r => ({ id: r.national_id, name: r.name, class: r.class, result: r.score == null ? null : resultOf(r, true) })) };
  }
  router.get("/lessons/:key", async (req, res) => {
    const d = await lessonRows(req, res); if (!d) return;
    const { key, name, title, ref, grade, total } = d.l;
    res.json({ lesson: { key, name, title, ref, grade, gradeLabel: Report.GRADES[grade - 1], total, vis: visView(d.l, await visibility()), pub: pubView(d.l, await showcased()) }, students: d.students });
  });

  // Show, hide or schedule one of her lessons. opens and closes are instants (ISO); a schedule needs at least one.
  router.put("/lessons/:key/visibility", async (req, res) => {
    const m = await mineOf(req, res); if (!m) return;
    const l = m.mine.find(x => x.key === req.params.key);
    if (!l) return res.status(404).json({ error: "not_found", errors: ["الدرس غير موجود"] });
    const mode = req.body?.mode;
    if (!MODES.includes(mode)) return res.status(400).json({ error: "invalid", errors: ["اختاري: ظاهر أو مخفي أو مجدول"] });
    const at = v => { if (v == null || v === "") return null; const t = Date.parse(v); return Number.isFinite(t) ? new Date(t) : undefined; };
    let opens = null, closes = null;
    if (mode === "scheduled") {
      opens = at(req.body.opens); closes = at(req.body.closes);
      if (opens === undefined || closes === undefined) return res.status(400).json({ error: "invalid", errors: ["الوقت غير صحيح"] });
      if (!opens && !closes) return res.status(400).json({ error: "invalid", errors: ["حددي وقت الفتح أو وقت القفل، أو الاثنين"] });
      if (opens && closes && closes <= opens) return res.status(400).json({ error: "invalid", errors: ["وقت القفل لازم يكون بعد وقت الفتح"] });
    }
    await visibility();
    await pool.query(
      `INSERT INTO lesson_visibility (lesson, mode, opens_at, closes_at) VALUES ($1, $2, $3, $4)
       ON CONFLICT (lesson) DO UPDATE SET mode = EXCLUDED.mode, opens_at = EXCLUDED.opens_at, closes_at = EXCLUDED.closes_at, updated_at = now()`,
      [l.key, mode, opens, closes]);
    if (vis) vis.set(l.key, { mode, opens: opens?.toISOString() || null, closes: closes?.toISOString() || null });
    res.json({ vis: visView(l, await visibility()) });
  });

  // Put one of her lessons on her public page or take it off.
  router.put("/lessons/:key/showcase", async (req, res) => {
    const m = await mineOf(req, res); if (!m) return;
    const l = m.mine.find(x => x.key === req.params.key);
    if (!l || !showcaseOf(l)) return res.status(404).json({ error: "not_found", errors: ["الدرس غير موجود"] });
    if (typeof req.body?.shown !== "boolean") return res.status(400).json({ error: "invalid", errors: ["اختاري: يظهر أو ما يظهر"] });
    await showcased();
    await pool.query(
      `INSERT INTO lesson_showcase (lesson, shown) VALUES ($1, $2) ON CONFLICT (lesson) DO UPDATE SET shown = EXCLUDED.shown, updated_at = now()`,
      [l.key, req.body.shown]);
    if (pub) pub.set(l.key, req.body.shown);
    res.json({ pub: pubView(l, await showcased()) });
  });

  // The lesson as a sheet: one row per student, a column per question (✓/✗), and a second sheet of each answer.
  router.get("/lessons/:key/export", async (req, res) => {
    const d = await lessonRows(req, res); if (!d) return;
    const { l } = d, cls = String(req.query.class || "");
    // The lesson page's students: this lesson's grade (or a class name with no grade), then the class picked.
    const fits = s => { const g = Report.classParts(s.class)?.grade; return !g || g === l.grade; };
    const list = d.students.filter(s => fits(s) && (!cls || s.class === cls));
    const wb = new ExcelJS.Workbook();
    const head = ws => {
      const h = ws.getRow(1);
      h.font = { bold: true, color: { argb: "FFFFFFFF" } };
      h.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF2B2765" } };
      h.alignment = { horizontal: "center", vertical: "middle", wrapText: true };
    };
    const ws = wb.addWorksheet("الدرجات", { views: [{ rightToLeft: true, state: "frozen", ySplit: 1 }] });
    ws.columns = [["name", "الطالبة", 30], ["class", "الفصل", 20], ["score", "الدرجة", 9], ["pct", "النسبة", 9], ["attempts", "المحاولات", 10], ["best", "أفضل محاولة", 11],
      ...Array.from({ length: l.total }, (_, k) => [`q${k}`, `س${k + 1}`, 6])].map(([key, header, width]) => ({ key, header, width }));
    for (const s of list) {
      const r = s.result, row = { name: s.name, class: Report.classLabel(s.class) };
      if (!r) row.score = "لم تحل";
      else {
        Object.assign(row, { score: `${r.score} من ${r.total}`, pct: Math.round((100 * r.score) / r.total) + "%", attempts: r.attempts, best: r.best });
        for (const a of r.answers || []) row[`q${a.q}`] = a.ok ? "✓" : "✗";
      }
      ws.addRow(row);
    }
    head(ws);
    const wa = wb.addWorksheet("الإجابات", { views: [{ rightToLeft: true, state: "frozen", ySplit: 1 }] });
    wa.columns = [["name", "الطالبة", 26], ["class", "الفصل", 18], ["n", "السؤال", 8], ["t", "نص السؤال", 60], ["p", "إجابتها", 30], ["r", "الإجابة الصحيحة", 30], ["ok", "", 6]]
      .map(([key, header, width]) => ({ key, header, width }));
    const plain = v => String(v || "").replace(/[⁦-⁩]/g, "");
    for (const s of list) for (const a of s.result?.answers || [])
      wa.addRow({ name: s.name, class: Report.classLabel(s.class), n: a.q + 1, t: plain(a.t), p: plain(a.p), r: plain(a.r), ok: a.ok ? "✓" : "✗" });
    head(wa);
    const fileName = `${l.name} ${cls ? Report.classLabel(cls) : "كل الفصول"}`.replace(/[\\/:*?"<>|]/g, "-");
    res.setHeader("Content-Type", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
    res.setHeader("Content-Disposition", `attachment; filename="lesson-${l.key}.xlsx"; filename*=UTF-8''${encodeURIComponent(fileName + ".xlsx")}`);
    await wb.xlsx.write(res);
    res.end();
  });
}

module.exports = { SCHEMA, LESSONS, SHOWCASES, panelLessons, forGrade, gatePage, mount, mountPanel };
