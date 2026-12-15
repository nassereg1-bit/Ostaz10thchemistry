"use strict";
/* أستاذ كيمياء عاشر – منصة المثالي
   وضعان:
   1) تجريبي محلي: قاعدة معرفة مدمجة بمطابقة كلمات مفتاحية (تعمل فورًا بلا خادم).
   2) ذكاء حقيقي: إذا مُلئ API_URL في config.js تُرسل الأسئلة إلى الخادم الوسيط.
   لا يوجد أي مفتاح API في هذا الملف، ولن يوجد أبدًا. */

const CFG = window.USTAZ_CONFIG || { API_URL: "", SPEECH_LANG: "ar-KW", SPEECH_RATE: 0.95 };

/* ---------------- دروس الكتاب (بحسب الفهرس) ---------------- */
const UNITS = [
  { unit: "الوحدة الأولى: الإلكترونات في الذرات ودورية العناصر", lessons: [
    { id: "u1c1l1", name: "الدرس (1-1): علم الكيمياء", page: 20 },
    { id: "u1c1l2", name: "الدرس (1-2): تطوّر النماذج الذرية", page: 26 },
    { id: "u1c1l3", name: "الدرس (1-3): أعداد الكم", page: 34 },
    { id: "u1c1l4", name: "الدرس (1-4): قواعد الترتيب الإلكتروني في الذرات", page: 45 },
    { id: "u1c1l5", name: "الدرس (1-5): تطبيقات على قواعد الترتيب الإلكتروني", page: 56 },
    { id: "u1c2l1", name: "الدرس (2-1): تطوّر الجدول الدوري", page: 65 },
    { id: "u1c2l2", name: "الدرس (2-2): تقسيم العناصر", page: 72 },
    { id: "u1c2l3", name: "الدرس (2-3): الميول الدورية (التدرج في الخواص)", page: 80 }
  ]},
  { unit: "الوحدة الثانية: الروابط الكيميائية (الأيونية، التساهمية، التناسقية)", lessons: [
    { id: "u2c1l1", name: "الدرس (1-1): الترتيب الإلكتروني", page: 105 },
    { id: "u2c1l2", name: "الدرس (1-2): الرابطة الأيونية والمركبات الأيونية", page: 112 },
    { id: "u2c1l3", name: "الدرس (1-3): خواص المركبات الأيونية", page: 120 },
    { id: "u2c2l1", name: "الدرس (2-1): الرابطة التساهمية والمركبات التساهمية", page: 128 },
    { id: "u2c2l2", name: "الدرس (2-2): خواص المركبات التساهمية", page: 136 },
    { id: "u2c2l3", name: "الدرس (2-3): الرابطة التناسقية", page: 142 }
  ]}
];

const SUGGESTIONS = [
  "اشرح تطوّر النماذج الذرية",
  "ما أعداد الكم الأربعة؟",
  "اشرح قاعدة هوند بمثال",
  "كيف أكتب الترتيب الإلكتروني للحديد؟",
  "لماذا يقل نصف القطر الذري عبر الدورة؟",
  "ما الفرق بين الرابطة الأيونية والتساهمية؟",
  "كيف أرسم تركيب لويس لثاني أكسيد الكربون؟",
  "ما الرابطة التناسقية؟ أعطني مثالًا"
];

/* ---------------- الرسوم التوضيحية (SVG أصلية) ---------------- */
function svgWrap(inner, caption) {
  return `<figure class="diagram"><svg viewBox="0 0 440 240" role="img" aria-label="${caption}">${inner}</svg><figcaption>${caption}</figcaption></figure>`;
}
const DIAGRAMS = {
  atom() {
    let orbits = "", dots = "";
    [46, 78, 108].forEach((r, i) => {
      orbits += `<circle cx="220" cy="120" r="${r}" fill="none" stroke="#0e7c7b" stroke-width="1.6" stroke-dasharray="5 4"/>`;
      const n = [2, 6, 4][i];
      for (let k = 0; k < n; k++) {
        const a = (2 * Math.PI * k) / n + i * 0.7;
        dots += `<circle cx="${(220 + r * Math.cos(a)).toFixed(1)}" cy="${(120 + r * Math.sin(a)).toFixed(1)}" r="6" fill="#c99a2c" stroke="#8a6a14"/>`;
      }
    });
    return svgWrap(`${orbits}${dots}<circle cx="220" cy="120" r="24" fill="#0f3b57"/><text x="220" y="126" text-anchor="middle" fill="#fff" font-size="13" font-weight="bold">النواة</text>
      <text x="220" y="232" text-anchor="middle" fill="#5b6b73" font-size="13">الإلكترونات حول النواة في مستويات طاقة</text>`,
      "نموذج مبسّط للذرة: نواة موجبة وإلكترونات في مستويات طاقة");
  },
  orbitals() {
    const box = (x, y, label, arrows) => `<rect x="${x}" y="${y}" width="52" height="42" rx="6" fill="#fff" stroke="#0f3b57" stroke-width="1.6"/>
      <text x="${x + 26}" y="${y + 27}" text-anchor="middle" font-size="17" fill="#0e7c7b" font-weight="bold">${arrows}</text>
      <text x="${x + 26}" y="${y + 60}" text-anchor="middle" font-size="13" fill="#1c2b33">${label}</text>`;
    return svgWrap(`<text x="220" y="30" text-anchor="middle" font-size="15" font-weight="bold" fill="#0f3b57">أفلاك تحت المستوى p: ثلاثة أفلاك متعامدة</text>
      ${box(70, 60, "px", "↑↓")}${box(194, 60, "py", "↑")}${box(318, 60, "pz", "↑")}
      <text x="220" y="185" text-anchor="middle" font-size="14" fill="#5b6b73">قاعدة هوند: إلكترون في كل فلك أولًا باتجاه واحد، ثم الازدواج</text>
      <text x="220" y="212" text-anchor="middle" font-size="14" fill="#5b6b73">سعة s = 2 · p = 6 · d = 10 · f = 14 إلكترونًا</text>`,
      "تمثيل الأفلاك بالصناديق والأسهم (مبدأ باولي وقاعدة هوند)");
  },
  periodic() {
    const cell = (x, y, s, fill) => `<rect x="${x}" y="${y}" width="40" height="40" rx="5" fill="${fill}" stroke="#fff" stroke-width="2"/>
      <text x="${x + 20}" y="${y + 26}" text-anchor="middle" font-size="15" font-weight="bold" fill="#0f3b57">${s}</text>`;
    let g = "";
    const rows = [
      [["H","#bfe3cd"],["","",""],["","",""],["","",""],["","",""],["","",""],["","",""],["He","#f6d8a8"]],
      [["Li","#f6b8b8"],["Be","#f6d8a8"],["B","#cfe3f5"],["C","#cfe3f5"],["N","#cfe3f5"],["O","#cfe3f5"],["F","#cfe3f5"],["Ne","#f6d8a8"]],
      [["Na","#f6b8b8"],["Mg","#f6d8a8"],["Al","#cfe3f5"],["Si","#cfe3f5"],["P","#cfe3f5"],["S","#cfe3f5"],["Cl","#cfe3f5"],["Ar","#f6d8a8"]]
    ];
    rows.forEach((row, r) => row.forEach((c, i) => { if (c[0]) g += cell(52 + i * 42, 42 + r * 42, c[0], c[1]); }));
    return svgWrap(`<text x="220" y="28" text-anchor="middle" font-size="15" font-weight="bold" fill="#0f3b57">الجدول الدوري (جزء منه): دورات أفقية ومجموعات رأسية</text>${g}
      <text x="220" y="205" text-anchor="middle" font-size="13.5" fill="#5b6b73">القطاع s يسارًا · القطاع p يمينًا · الغازات النبيلة في أقصى اليمين</text>
      <text x="220" y="228" text-anchor="middle" font-size="13.5" fill="#5b6b73">عبر الدورة ← يقل نصف القطر وتزداد السالبية الكهربائية</text>`,
      "جدول دوري مصغّر: ترتيب العناصر بحسب العدد الذري");
  },
  ionic() {
    return svgWrap(`<circle cx="110" cy="105" r="52" fill="#f6d8a8" stroke="#c99a2c" stroke-width="2"/>
      <text x="110" y="100" text-anchor="middle" font-size="19" font-weight="bold" fill="#0f3b57">Na</text>
      <text x="110" y="124" text-anchor="middle" font-size="13" fill="#5b6b73">يفقد e⁻</text>
      <circle cx="330" cy="105" r="52" fill="#cfe3f5" stroke="#0e7c7b" stroke-width="2"/>
      <text x="330" y="100" text-anchor="middle" font-size="19" font-weight="bold" fill="#0f3b57">Cl</text>
      <text x="330" y="124" text-anchor="middle" font-size="13" fill="#5b6b73">يكتسب e⁻</text>
      <defs><marker id="arr" markerWidth="9" markerHeight="9" refX="7" refY="3" orient="auto"><path d="M0,0 L8,3 L0,6 Z" fill="#b3261e"/></marker></defs>
      <line x1="172" y1="88" x2="262" y2="88" stroke="#b3261e" stroke-width="2.4" marker-end="url(#arr)"/>
      <circle cx="218" cy="72" r="8" fill="#b3261e"/><text x="218" y="77" text-anchor="middle" font-size="11" fill="#fff">e⁻</text>
      <text x="220" y="190" text-anchor="middle" font-size="15" fill="#1c2b33">Na⁺ + Cl⁻ ← تجاذب كهروستاتيكي = رابطة أيونية (NaCl)</text>
      <text x="220" y="216" text-anchor="middle" font-size="13.5" fill="#5b6b73">انتقال كامل للإلكترون من فلز إلى لافلز</text>`,
      "تكوّن الرابطة الأيونية بانتقال إلكترون");
  },
  covalent() {
    return svgWrap(`<circle cx="165" cy="110" r="72" fill="#cfe3f5" fill-opacity=".65" stroke="#0e7c7b" stroke-width="2"/>
      <circle cx="275" cy="110" r="72" fill="#f6d8a8" fill-opacity=".65" stroke="#c99a2c" stroke-width="2"/>
      <text x="128" y="118" text-anchor="middle" font-size="21" font-weight="bold" fill="#0f3b57">H</text>
      <text x="312" y="118" text-anchor="middle" font-size="21" font-weight="bold" fill="#0f3b57">H</text>
      <circle cx="208" cy="96" r="8" fill="#b3261e"/><circle cx="232" cy="124" r="8" fill="#b3261e"/>
      <text x="220" y="215" text-anchor="middle" font-size="15" fill="#1c2b33">زوج إلكترونات مشترك بين الذرتين = رابطة تساهمية أحادية</text>`,
      "الرابطة التساهمية: مشاركة زوج من الإلكترونات");
  },
  coordinate() {
    return svgWrap(`<rect x="52" y="62" width="150" height="92" rx="14" fill="#e6f5ec" stroke="#1a7f4b" stroke-width="2"/>
      <text x="127" y="100" text-anchor="middle" font-size="18" font-weight="bold" fill="#0f3b57">NH₃</text>
      <text x="127" y="128" text-anchor="middle" font-size="14" fill="#1a7f4b">زوج حرّ :N</text>
      <rect x="238" y="62" width="150" height="92" rx="14" fill="#fdecea" stroke="#b3261e" stroke-width="2"/>
      <text x="313" y="100" text-anchor="middle" font-size="18" font-weight="bold" fill="#0f3b57">H⁺</text>
      <text x="313" y="128" text-anchor="middle" font-size="14" fill="#b3261e">فلك فارغ</text>
      <defs><marker id="arr2" markerWidth="9" markerHeight="9" refX="7" refY="3" orient="auto"><path d="M0,0 L8,3 L0,6 Z" fill="#0f3b57"/></marker></defs>
      <line x1="206" y1="108" x2="232" y2="108" stroke="#0f3b57" stroke-width="2.6" marker-end="url(#arr2)"/>
      <text x="220" y="196" text-anchor="middle" font-size="15" fill="#1c2b33">المانح يعطي الزوج كله ← المستقبِل يستقبله في فلك فارغ</text>
      <text x="220" y="222" text-anchor="middle" font-size="14" fill="#5b6b73">الناتج: أيون الأمونيوم NH₄⁺</text>`,
      "الرابطة التناسقية: ذرة مانحة وذرة مستقبِلة");
  },
  lewis() {
    return svgWrap(`<text x="220" y="42" text-anchor="middle" font-size="16" font-weight="bold" fill="#0f3b57">تركيب لويس لثاني أكسيد الكربون CO₂</text>
      <text x="96" y="132" text-anchor="middle" font-size="26" font-weight="bold" fill="#0f3b57">O</text>
      <text x="220" y="132" text-anchor="middle" font-size="26" font-weight="bold" fill="#0f3b57">C</text>
      <text x="344" y="132" text-anchor="middle" font-size="26" font-weight="bold" fill="#0f3b57">O</text>
      <line x1="122" y1="112" x2="192" y2="112" stroke="#0e7c7b" stroke-width="3"/>
      <line x1="122" y1="128" x2="192" y2="128" stroke="#0e7c7b" stroke-width="3"/>
      <line x1="248" y1="112" x2="318" y2="112" stroke="#0e7c7b" stroke-width="3"/>
      <line x1="248" y1="128" x2="318" y2="128" stroke="#0e7c7b" stroke-width="3"/>
      <circle cx="78" cy="104" r="5" fill="#b3261e"/><circle cx="78" cy="136" r="5" fill="#b3261e"/>
      <circle cx="362" cy="104" r="5" fill="#b3261e"/><circle cx="362" cy="136" r="5" fill="#b3261e"/>
      <text x="220" y="196" text-anchor="middle" font-size="14.5" fill="#5b6b73">رابطتان ثنائيتان، وكل ذرة حولها 8 إلكترونات (قاعدة الثمانيات)</text>`,
      "تركيب لويس: النقاط إلكترونات حرة والخطوط روابط");
  },
  trends() {
    return svgWrap(`<defs><marker id="arr3" markerWidth="9" markerHeight="9" refX="7" refY="3" orient="auto"><path d="M0,0 L8,3 L0,6 Z" fill="#0e7c7b"/></marker></defs>
      <text x="220" y="34" text-anchor="middle" font-size="15" font-weight="bold" fill="#0f3b57">عبر الدورة من اليسار إلى اليمين</text>
      <circle cx="86" cy="105" r="44" fill="#f6d8a8" stroke="#c99a2c" stroke-width="2"/><text x="86" y="112" text-anchor="middle" font-size="17" font-weight="bold">Na</text>
      <circle cx="196" cy="105" r="34" fill="#cfe3f5" stroke="#0e7c7b" stroke-width="2"/><text x="196" y="112" text-anchor="middle" font-size="16" font-weight="bold">Si</text>
      <circle cx="292" cy="105" r="25" fill="#cfe3f5" stroke="#0e7c7b" stroke-width="2"/><text x="292" y="111" text-anchor="middle" font-size="15" font-weight="bold">Cl</text>
      <line x1="60" y1="180" x2="380" y2="180" stroke="#0e7c7b" stroke-width="2.4" marker-end="url(#arr3)"/>
      <text x="220" y="208" text-anchor="middle" font-size="14" fill="#1c2b33">يقل نصف القطر الذري · تزداد طاقة التأين والسالبية الكهربائية</text>`,
      "الميول الدورية عبر الدورة الواحدة");
  }
};

/* ---------------- قاعدة المعرفة التجريبية ----------------
   شروح من صياغة أستاذ كيمياء عاشر، مبنية على موضوعات الكتاب لا على نصه. */
const KB = [
 { id:"models", lesson:"u1c1l2", diagram:"atom",
   keys:["نماذج الذره","نموذج الذره","دالتون","طومسون","رذرفورد","تطور النماذج","بودينج","كعكه الزبيب"],
   title:"تطوّر النماذج الذرية",
   answer:`أهلًا بك يا بطل. فكرة النماذج الذرية أنها تطوّرت كلما ظهرت تجربة جديدة لا يفسّرها النموذج القديم:\n\n1) دالتون: الذرة كرة مصمتة لا تتجزأ، وذرات العنصر الواحد متماثلة.\n2) طومسون: بعد اكتشاف الإلكترون، تخيّل الذرة كرة موجبة الشحنة تنغرس فيها إلكترونات سالبة، مثل حبّات الزبيب في الكعكة.\n3) رذرفورد: تجربة صفيحة الذهب أظهرت أن معظم جسيمات ألفا تمرّ، وقليلًا منها ينحرف بشدة؛ فاستنتج أن الذرة معظمها فراغ، وفي مركزها نواة صغيرة كثيفة موجبة، والإلكترونات تدور حولها.\n4) بور: الإلكترونات في مستويات طاقة محددة، ولا تشعّ طاقة ما دامت في مستواها.\n5) النموذج الحديث (الكمّي): لا نحدد مكان الإلكترون بدقة، بل منطقة احتمال وجوده وتسمى الفلك.\n\nمثال يربطها: انحراف جسيمات ألفا لا يفسّره نموذج طومسون، لكنه دليل مباشر على النواة عند رذرفورد.`,
   follow:"سؤال لك: ما التجربة التي هدمت نموذج طومسون؟ ولماذا؟" },
 { id:"bohr", lesson:"u1c1l2", diagram:"atom",
   keys:["بور","طيف","الاثاره","الحاله المستقره","مستويات الطاقه","انبعاث"],
   title:"نموذج بور وطيف الانبعاث",
   answer:`في نموذج بور تدور الإلكترونات حول النواة في مستويات طاقة محددة مرقّمة n = 1، 2، 3… وكلما ابتعد المستوى عن النواة زادت طاقته.\n\nعندما يمتص الإلكترون كمًّا محددًا من الطاقة (فوتونًا) يقفز إلى مستوى أعلى، ونقول إن الذرة في حالة إثارة، وهي حالة غير مستقرة. سرعان ما يعود الإلكترون إلى مستواه الأصلي ويطلق الطاقة التي امتصها على هيئة ضوء له طول موجي محدد.\n\nلهذا يعطي كل عنصر طيف انبعاث خطّيًا مميزًا له كبصمة الإصبع، ونستخدمه في التعرف على العناصر.\n\nتنبيه امتحاني: الطاقة الممتصة أو المنبعثة تساوي دائمًا الفرق بين طاقتي المستويين، ولا يقفز الإلكترون إلا إذا كانت طاقة الفوتون مساوية لهذا الفرق تمامًا.`,
   follow:"جرّب: إلكترون عاد من n=3 إلى n=2، هل يمتص طاقة أم يطلقها؟" },
 { id:"quantum", lesson:"u1c1l3", diagram:"orbitals",
   keys:["اعداد الكم","عدد الكم","الكم الرئيسي","الكم الثانوي","الكم المغناطيسي","الكم المغزلي","السبين"],
   title:"أعداد الكم الأربعة",
   answer:`أعداد الكم هي «عنوان» الإلكترون الكامل داخل الذرة، ولا يتشابه إلكترونان في الأعداد الأربعة كلها:\n\n1) الرئيسي n: يحدد مستوى الطاقة الرئيسي وبُعد الإلكترون عن النواة، وقيمه 1، 2، 3… وسعة المستوى القصوى 2n² إلكترونًا.\n2) الثانوي l: يحدد شكل الفلك ونوع تحت المستوى؛ l=0 يعني s، وl=1 يعني p، وl=2 يعني d، وl=3 يعني f. وقيمه من صفر إلى n−1.\n3) المغناطيسي ml: يحدد اتجاه الفلك في الفراغ، وقيمه من −l إلى +l، وعددها هو عدد أفلاك تحت المستوى.\n4) المغزلي ms: يحدد اتجاه دوران الإلكترون حول محوره، وقيمتاه +½ أو −½، ونمثّله بسهم لأعلى أو لأسفل.\n\nمثال: إلكترون في 3p له n=3 وl=1، وml إحدى القيم −1 أو 0 أو +1 بحسب الفلك.`,
   follow:"سؤال سريع: ما قيم l الممكنة عندما n=3؟ وما تحت المستويات المقابلة؟" },
 { id:"orbitals", lesson:"u1c1l3", diagram:"orbitals",
   keys:["الافلاك","الفلك","اشكال الافلاك","سعه تحت المستوى","عدد الافلاك"],
   title:"الأفلاك وأشكالها وسعتها",
   answer:`الفلك منطقة حول النواة يزداد فيها احتمال وجود الإلكترون، وليس مسارًا محددًا كما في نموذج بور.\n\n• تحت المستوى s: فلك واحد كروي الشكل، سعته إلكترونان.\n• تحت المستوى p: ثلاثة أفلاك (px، py، pz) على شكل فصّين متقابلين، متعامدة الاتجاهات، سعتها 6 إلكترونات.\n• تحت المستوى d: خمسة أفلاك، سعتها 10 إلكترونات.\n• تحت المستوى f: سبعة أفلاك، سعتها 14 إلكترونًا.\n\nأفلاك تحت المستوى الواحد متماثلة في الشكل والطاقة والسعة، وتختلف فقط في الاتجاه في الفراغ.\n\nقاعدة تحفظك: عدد الأفلاك = 2l+1، والسعة القصوى = ضعف عدد الأفلاك لأن كل فلك يسع إلكترونين متعاكسي الدوران.`,
   follow:"احسب بنفسك: كم فلكًا في تحت المستوى d؟ وما سعته القصوى؟" },
 { id:"config-rules", lesson:"u1c1l4", diagram:"orbitals",
   keys:["الترتيب الالكتروني","قواعد الترتيب","اوفباو","باولي","هوند","مبدا البناء","الاستبعاد"],
   title:"قواعد الترتيب الإلكتروني",
   answer:`ثلاث قواعد تحكم توزيع الإلكترونات، احفظها بترتيب تطبيقها:\n\n1) مبدأ أوفباو (البناء التصاعدي): تُملأ تحت المستويات الأقل طاقة أولًا. الترتيب العملي: 1s ثم 2s ثم 2p ثم 3s ثم 3p ثم 4s ثم 3d ثم 4p… لاحظ أن 4s قبل 3d لأنه أقل طاقة منه عند الملء.\n2) مبدأ باولي للاستبعاد: كل فلك يسع إلكترونين كحد أقصى، بشرط تعاكس اتجاه دورانهما (سهم لأعلى وسهم لأسفل).\n3) قاعدة هوند: عند ملء أفلاك متساوية الطاقة (مثل أفلاك p الثلاثة) يوضع إلكترون واحد في كل فلك أولًا وباتجاه دوران واحد، ثم يبدأ الازدواج.\n\nمثال النيتروجين (7): 1s² 2s² 2p³، وفي 2p ثلاثة إلكترونات منفردة في الأفلاك الثلاثة، لا زوج ومنفرد.`,
   follow:"طبّق: اكتب الترتيب الإلكتروني للأكسجين (8) ومثّل أفلاك 2p بالصناديق." },
 { id:"config-apps", lesson:"u1c1l5", diagram:"orbitals",
   keys:["ترتيب الحديد","ترتيب الكروم","ترتيب النحاس","استثناء","نصف ممتلئ","ممتلئ تماما","ترتيب الايون","كاتيون","انيون"],
   title:"تطبيقات الترتيب الإلكتروني واستثناءاته",
   answer:`عند كتابة الترتيب تذكّر: مجموع الأسس يساوي العدد الذري للذرة المتعادلة.\n\nمثال الحديد Fe (26): ‏1s² 2s² 2p⁶ 3s² 3p⁶ 4s² 3d⁶.\n\nاستثناءان مشهوران لأن نصف الامتلاء والامتلاء التام ل تحت المستوى d أكثر استقرارًا:\n• الكروم Cr (24): ينتهي بـ 4s¹ 3d⁵ لا 4s² 3d⁴.\n• النحاس Cu (29): ينتهي بـ 4s¹ 3d¹⁰ لا 4s² 3d⁹.\n\nأما الأيونات: الكاتيون يفقد إلكترونات من أعلى مستوى طاقة أولًا، فأيون Fe²⁺ يفقد إلكتروني 4s قبل 3d فيصبح …3d⁶. والأنيون يكتسب إلكترونات تكمل تحت المستوى التالي، فأيون Cl⁻ ترتيبه مثل الأرجون تمامًا.\n\nخطأ شائع: إخراج إلكترونات 3d قبل 4s عند تكوين أيونات العناصر الانتقالية.`,
   follow:"اكتب ترتيب أيون Zn²⁺ وعلّل من أين خرج الإلكترونان." },
 { id:"periodic-dev", lesson:"u1c2l1", diagram:"periodic",
   keys:["تطور الجدول الدوري","مندليف","موزلي","نيولاندز","الجدول الدوري الحديث"],
   title:"تطوّر الجدول الدوري",
   answer:`رتّب العلماء العناصر أولًا بحسب الكتلة الذرية، فظهرت مشكلات عند عناصر لا تتوافق خواصها مع مواضعها.\n\nمندليف رتّب بحسب الكتلة مع مراعاة الخواص، وترك فراغات لعناصر لم تُكتشف بعد وتنبأ بخواصها، وصدقت تنبؤاته لاحقًا.\n\nالحل جاء مع موزلي الذي أثبت أن الأساس الصحيح للترتيب هو العدد الذري (عدد البروتونات) لا الكتلة، فاختفت معظم الشذوذات.\n\nالجدول الحديث: 7 دورات أفقية و18 مجموعة رأسية، والعناصر مرتبة تصاعديًا بحسب العدد الذري، فتتكرر الخواص دوريًا لأن الترتيب الإلكتروني الخارجي يتكرر.\n\nجملة تحفظها للامتحان: خواص العناصر دالة دورية لعددها الذري.`,
   follow:"لماذا كان الترتيب بالعدد الذري أفضل من الترتيب بالكتلة الذرية؟" },
 { id:"classification", lesson:"u1c2l2", diagram:"periodic",
   keys:["تقسيم العناصر","القطاعات","القطاع s","القطاع p","القطاع d","القطاع f","الفلزات","اللافلزات","اشباه الفلزات","المجموعات","الدورات"],
   title:"تقسيم العناصر وقطاعات الجدول الدوري",
   answer:`يُقسّم الجدول إلى قطاعات بحسب تحت المستوى الذي يُملأ أخيرًا:\n\n• القطاع s: المجموعتان 1 و2 (الفلزات القلوية والقلوية الأرضية).\n• القطاع p: المجموعات 13 إلى 18، وفيه الفلزات وأشباه الفلزات واللافلزات والغازات النبيلة.\n• القطاع d: العناصر الانتقالية الرئيسية في الوسط.\n• القطاع f: اللانثانيدات والأكتينيدات أسفل الجدول (عناصر انتقالية داخلية).\n\nالدورة هي الصف الأفقي ورقمها يساوي أكبر عدد كم رئيسي مشغول، والمجموعة هي العمود الرأسي وعناصرها متشابهة الخواص لتشابه ترتيبها الخارجي.\n\nالفلزات يسار الخط المتعرج وأسفله، واللافلزات يمينه وأعلاه، وأشباه الفلزات على جانبيه ولها خواص وسطية.\n\nمثال: الكلور في الدورة الثالثة والمجموعة 17 والقطاع p.`,
   follow:"حدّد الدورة والمجموعة والقطاع لعنصر الكالسيوم (20)." },
 { id:"trends-radius", lesson:"u1c2l3", diagram:"trends",
   keys:["نصف القطر","الحجم الذري","الميول الدوريه","التدرج","نصف قطر الايون"],
   title:"نصف القطر الذري والأيوني",
   answer:`نصف القطر الذري نصف المسافة بين نواتي ذرتين متماثلتين مرتبطتين.\n\nعبر الدورة من اليسار إلى اليمين يقل نصف القطر: لأن الشحنة النووية تزداد فتجذب الإلكترونات بقوة أكبر، بينما مستوى الطاقة الخارجي نفسه تقريبًا.\n\nوفي المجموعة من أعلى إلى أسفل يزداد نصف القطر: لأن مستويات طاقة جديدة تُضاف فتبتعد الإلكترونات الخارجية عن النواة، ويزداد حجب الإلكترونات الداخلية.\n\nأما الأيونات: الكاتيون أصغر من ذرته لأنه فقد إلكترونات وربما مستوى كاملًا (Na⁺ أصغر من Na)، والأنيون أكبر من ذرته لأنه اكتسب إلكترونات زادت التنافر بينها (Cl⁻ أكبر من Cl).\n\nتنبيه: عند مقارنة عناصر متجاورة في الدورة، الأكبر نصف قطر هو الأيسر.`,
   follow:"رتّب تصاعديًا بحسب نصف القطر: Na وMg وCl، مع التعليل." },
 { id:"trends-energy", lesson:"u1c2l3", diagram:"trends",
   keys:["طاقه التاين","السالبيه الكهربائيه","الكهروسالبيه","الميل الالكتروني","النشاط الكيميائي"],
   title:"طاقة التأين والسالبية الكهربائية",
   answer:`طاقة التأين: الطاقة اللازمة لنزع إلكترون من ذرة غازية متعادلة في حالتها المستقرة لتكوين أيون موجب.\n\nعبر الدورة تزداد طاقة التأين عمومًا لأن نصف القطر يقل والجذب النووي يشتد، وفي المجموعة تقل لأسفل لأن الإلكترون الخارجي أبعد وأكثر حجبًا. الغازات النبيلة أعلى طاقات تأين لاستقرار ترتيبها.\n\nالسالبية الكهربائية: قدرة الذرة في الرابطة على جذب إلكترونات الرابطة نحوها. تزداد عبر الدورة وتقل في المجموعة لأسفل، والفلور أعلاها قيمة بين العناصر.\n\nعلاقة تجمعهما: كلما صغر نصف القطر وازدادت الشحنة النووية الفعالة، صعب نزع الإلكترون (طاقة تأين عالية) واشتد جذب إلكترونات الرابطة (سالبية عالية).\n\nلذلك الفلزات يسار الجدول تميل لفقد الإلكترونات، واللافلزات يمينه تميل لاكتسابها أو مشاركتها.`,
   follow:"أيهما أعلى سالبية كهربائية: الأكسجين أم الكبريت؟ علّل." },
 { id:"ionic", lesson:"u2c1l2", diagram:"ionic",
   keys:["الرابطه الايونيه","مركبات ايونيه","انتقال الالكترون","كلوريد الصوديوم","شبكه بلوريه","تجاذب كهروستاتيكي"],
   title:"الرابطة الأيونية والمركبات الأيونية",
   answer:`تتكون الرابطة الأيونية عندما ينتقل إلكترون أو أكثر انتقالًا كاملًا من ذرة فلز إلى ذرة لافلز، غالبًا لتصل كل منهما إلى ترتيب غاز نبيل مستقر.\n\nمثال كلوريد الصوديوم: الصوديوم (2,8,1) يفقد إلكترونه الخارجي فيصبح Na⁺ بترتيب النيون، والكلور (2,8,7) يكتسبه فيصبح Cl⁻ بترتيب الأرجون. ثم تتجاذب الأيونات المختلفة الشحنة تجاذبًا كهروستاتيكيًا قويًا، وهذا التجاذب هو الرابطة الأيونية.\n\nفي الحالة الصلبة تترتب الأيونات في شبكة بلورية منتظمة، كل أيون محاط بأيونات مخالفة الشحنة من كل الجهات، لا في جزيئات منفصلة؛ لذلك صيغة NaCl نسبة عددية لا جزيء.\n\nشرط التكوين غالبًا: فرق كبير في السالبية الكهربائية بين العنصرين.`,
   follow:"اشرح تكوّن أكسيد المغنيسيوم MgO بانتقال الإلكترونات." },
 { id:"ionic-props", lesson:"u2c1l3", diagram:"ionic",
   keys:["خواص المركبات الايونيه","توصيل التيار","درجه الانصهار الايوني","ذوبان المركبات الايونيه"],
   title:"خواص المركبات الأيونية",
   answer:`خواصها تنبع من قوة التجاذب في الشبكة البلورية:\n\n• درجات انصهار وغليان مرتفعة، لأن كسر الشبكة يحتاج طاقة كبيرة.\n• صلبة هشّة: إذا انزلقت طبقة أيونات تقابلت شحنات متماثلة فتنافرت وتكسّرت البلورة.\n• لا توصّل التيار في الحالة الصلبة لأن الأيونات ثابتة في مواضعها، لكنها توصّل عند الانصهار أو الذوبان في الماء لأن الأيونات تصبح حرة الحركة.\n• كثير منها يذوب في الماء لأن جزيئات الماء القطبية تحيط بالأيونات وتفصلها عن الشبكة.\n\nجملة امتحانية جاهزة: التوصيل يحتاج جسيمات مشحونة حرة الحركة، وهذا لا يتوفر في البلورة الصلبة.\n\nانتبه: بعض المركبات الأيونية شحيحة الذوبان عمليًا، فلا تعمّم الذوبان على الجميع.`,
   follow:"علّل: كلوريد الصوديوم الصلب لا يوصل، ومحلولُه يوصل التيار." },
 { id:"covalent", lesson:"u2c2l1", diagram:"covalent",
   keys:["الرابطه التساهميه","مشاركه الالكترونات","احاديه","ثنائيه","ثلاثيه","جزيء الهيدروجين","جزيء الاكسجين","جزيء النيتروجين"],
   title:"الرابطة التساهمية",
   answer:`تتكون الرابطة التساهمية بمشاركة زوج أو أكثر من الإلكترونات بين ذرتين، غالبًا لافلزيتين، بحيث تصل كل ذرة إلى ترتيب مستقر دون انتقال كامل للإلكترونات.\n\n• أحادية: زوج مشترك واحد، مثل H–H في جزيء الهيدروجين وH–Cl.\n• ثنائية: زوجان مشتركان، مثل O=O في جزيء الأكسجين.\n• ثلاثية: ثلاثة أزواج مشتركة، مثل N≡N في جزيء النيتروجين، وهي قوية جدًا لذلك النيتروجين خامل نسبيًا.\n\nالماء H₂O فيه رابطتان تساهميتان أحاديتان، وكل هيدروجين يشارك الأكسجين بزوج.\n\nالفرق الجوهري عن الأيونية: هنا مشاركة لا انتقال، والناتج جزيئات منفصلة لا شبكة أيونات.`,
   follow:"كم رابطة تساهمية في جزيء الميثان CH₄؟ وما نوعها؟" },
 { id:"lewis", lesson:"u2c2l1", diagram:"lewis",
   keys:["لويس","تركيب لويس","رمز لويس","النقاط","قاعده الثمانيات","الزوج الحر"],
   title:"رموز وتراكيب لويس",
   answer:`رمز لويس يمثل إلكترونات التكافؤ (الخارجية) بنقاط حول رمز العنصر، توزع منفردة أولًا على الجهات الأربع ثم تزدوج.\n\nخطوات تركيب لويس لجزيء:\n1) احسب مجموع إلكترونات التكافؤ لكل الذرات (وأضف للشحنة السالبة واطرح للموجبة).\n2) ضع الذرة الأقل سالبية في المركز غالبًا (الهيدروجين طرفي دائمًا).\n3) صل الذرات بروابط أحادية، ثم وزّع الباقي أزواجًا حرة على الذرات الطرفية حتى تكتمل ثمانياتها.\n4) إن لم تكتمل ثمانية الذرة المركزية، حوّل زوجًا حرًا من ذرة طرفية إلى رابطة إضافية (ثنائية أو ثلاثية).\n\nمثال CO₂: المجموع 16 إلكترونًا، وينتهي برابطتين ثنائيتين O=C=O وزوجين حرين على كل أكسجين.\n\nاستثناءات الثمانيات: الهيدروجين يكتفي بإلكترونين، وبعض المركبات مثل BF₃ ناقصة الثمانية.`,
   follow:"ارسم تركيب لويس للأمونيا NH₃ وحدّد الزوج الحر." },
 { id:"covalent-props", lesson:"u2c2l2", diagram:"covalent",
   keys:["خواص المركبات التساهميه","قطبي","غير قطبي","قوى بين الجزيئات","ذوبان التساهمي"],
   title:"خواص المركبات التساهمية والقطبية",
   answer:`المركبات التساهمية جزيئات منفصلة، والقوى بين الجزيئات أضعف بكثير من الروابط داخلها، لذلك:\n\n• درجات انصهار وغليان منخفضة عمومًا مقارنة بالأيونية.\n• لا توصّل التيار عادة لأنها لا تحتوي أيونات ولا إلكترونات حرة.\n• الذوبان يتبع قاعدة «المثيل يذيب المثيل»: القطبية تذوب في الماء القطبي غالبًا، وغير القطبية تذوب في مذيبات غير قطبية.\n\nقطبية الرابطة تنشأ من فرق السالبية: الإلكترونات تنجذب نحو الذرة الأعلى سالبية فتظهر عليها شحنة جزئية سالبة δ⁻ وعلى الأخرى δ⁺، مثل رابطة H–Cl.\n\nلكن قطبية الجزيء كله تعتمد أيضًا على شكله: CO₂ روابطه قطبية لكن الجزيء غير قطبي لتماثله، بينما الماء قطبي لانحناء شكله.\n\nاستثناء يذكر في الامتحان: بعض التساهمية شبكية ضخمة مثل الألماس والغرافيت فدرجات انصهارها عالية جدًا.`,
   follow:"علّل: الماء يذيب السكر ولا يذيب الزيت." },
 { id:"coordinate", lesson:"u2c2l3", diagram:"coordinate",
   keys:["الرابطه التناسقيه","مانحه","مستقبله","الامونيوم","الهيدرونيوم","زوج حر"],
   title:"الرابطة التناسقية",
   answer:`الرابطة التناسقية رابطة تساهمية خاصة: زوج الإلكترونات المشترك فيها يأتي كله من ذرة واحدة مانحة تملك زوجًا حرًا، وتستقبله ذرة أو أيون مستقبِل لديه فلك فارغ.\n\nالمثال الأشهر أيون الأمونيوم: في الأمونيا NH₃ لدى النيتروجين زوج حر، فإذا اقترب أيون هيدروجين H⁺ بفلكه الفارغ منحه النيتروجين الزوج كله فتكونت رابطة تناسقية ونشأ NH₄⁺.\n\nومثال آخر أيون الهيدرونيوم H₃O⁺: أكسجين الماء يمنح زوجًا حرًا لأيون H⁺.\n\nبعد تكوّنها لا تختلف الرابطة التناسقية في خواصها عن التساهمية العادية، والفرق فقط في مصدر زوج الإلكترونات عند التكوين.\n\nشرطاها للحفظ: مانح عنده زوج حر، ومستقبِل عنده فلك فارغ.`,
   follow:"في أيون الهيدرونيوم، من المانح ومن المستقبِل؟" },
 { id:"naming", lesson:"u2c1l2", diagram:"ionic",
   keys:["تسميه المركبات","صيغه المركب","صيغ المركبات","اكسيد المغنيسيوم","نتريد المغنيسيوم","رابع كلوريد الكربون"],
   title:"صيغ المركبات وتسميتها",
   answer:`في المركبات الأيونية توازن الشحنات حتى يتعادل المركب: اكتب شحنة الكاتيون والأنيون، ثم بدّل الأرقام أعدادًا سفلية وبسّط النسبة.\n\nأمثلة: Mg²⁺ مع O²⁻ يعطيان MgO بنسبة 1:1، وMg²⁺ مع N³⁻ يعطيان Mg₃N₂ (نتريد المغنيسيوم)، وAl³⁺ مع Cl⁻ يعطيان AlCl₃.\n\nفي المركبات التساهمية الثنائية تُستخدم البادئات العددية: أحادي، ثنائي، ثلاثي، رباعي… مثل رابع كلوريد الكربون CCl₄، وثاني أكسيد الكربون CO₂، وأول أكسيد الكربون CO.\n\nتذكّر أن الأنيونات الأحادية تنتهي غالبًا بـ«يد»: كلوريد، أكسيد، نتريد، كبريتيد.\n\nخطأ شائع: كتابة شحنات الأيونات داخل صيغة المركب المتعادل؛ الصيغة النهائية بلا شحنات.`,
   follow:"اكتب صيغة مركب الألومنيوم مع الأكسجين وسمِّه." },
 { id:"science", lesson:"u1c1l1", diagram:"atom",
   keys:["علم الكيمياء","فروع الكيمياء","السلامه في المختبر","الماده"],
   title:"علم الكيمياء وفروعه",
   answer:`الكيمياء علم يدرس المادة: تركيبها وخواصها والتغيرات التي تطرأ عليها والطاقة المصاحبة لهذه التغيرات.\n\nمن فروعها: الكيمياء العضوية (مركبات الكربون)، وغير العضوية، والتحليلية (التعرف على مكونات المواد وكمياتها)، والفيزيائية (الطاقة وسرعات التفاعلات)، والكيمياء الحيوية (عمليات الكائنات الحية).\n\nفي المختبر السلامة أولًا: نظارة واقية ومعطف، لا تذوّق ولا شم مباشر، أضف الحمض إلى الماء لا العكس عند التخفيف، واعرف مكان طفاية الحريق ومغسلة العينين قبل البدء.\n\nاربطها بحياتك: الأدوية والبلاستيك والأسمدة ومعالجة الماء كلها تطبيقات كيميائية، وفهم الذرة والروابط في هذا الكتاب هو أساسها جميعًا.`,
   follow:"اذكر فرع الكيمياء الذي يدرس سرعة التفاعلات والطاقة المصاحبة لها." }
];

const FALLBACK = {
  answer: `سؤال جميل، لكنه خارج موضوعات الوضع التجريبي الحالية أو يحتاج صياغة أوضح.\n\nأنا أشرح الآن من دروس الكتاب: النماذج الذرية، أعداد الكم، الترتيب الإلكتروني، الجدول الدوري وتقسيم العناصر، الميول الدورية، والروابط الأيونية والتساهمية والتناسقية وخواص مركباتها وتراكيب لويس.\n\nجرّب أن تسألني مثلًا: «اشرح قاعدة هوند» أو «لماذا يقل نصف القطر عبر الدورة؟» أو اختر درسًا من القائمة ثم اسأل عنه. وعند ربط نموذج الذكاء الاصطناعي الحقيقي سأجيب عن أي سؤال في الكتاب شرحًا مفصلًا.`,
  follow: "ما الدرس الذي تريد أن نبدأ به؟",
  diagram: null
};

/* ---------------- أدوات نصية ---------------- */
function normalize(s) {
  return String(s || "")
    .toLowerCase()
    .replace(/[\u064B-\u0652\u0640]/g, "")          // تشكيل وتطويل
    .replace(/[إأآا]/g, "ا").replace(/ى/g, "ي").replace(/ة/g, "ه")
    .replace(/ؤ/g, "و").replace(/ئ/g, "ي")
    .replace(/[٠-٩]/g, d => "٠١٢٣٤٥٦٧٨٩".indexOf(d))
    .replace(/\s+/g, " ").trim();
}
function findAnswer(question, lessonId) {
  const q = normalize(question);
  let best = null, bestScore = 0;
  for (const topic of KB) {
    let score = 0;
    for (const k of topic.keys) if (q.includes(normalize(k))) score += normalize(k).length;
    if (lessonId && topic.lesson === lessonId && score > 0) score += 6;
    if (score > bestScore) { bestScore = score; best = topic; }
  }
  return bestScore >= 4 ? best : null;
}

/* ---------------- واجهة المحادثة ---------------- */
const chatEl = document.getElementById("chat");
const questionEl = document.getElementById("question");
const micStatus = document.getElementById("micStatus");
let currentLesson = null;
let voiceOn = true;

function addMessage(who, text, opts = {}) {
  const div = document.createElement("div");
  div.className = "msg " + (who === "student" ? "student" : "teacher");
  const head = document.createElement("div");
  head.className = "who";
  head.textContent = who === "student" ? "الطالب" : "أستاذ كيمياء عاشر";
  div.appendChild(head);
  const body = document.createElement("div");
  body.textContent = text;
  div.appendChild(body);
  if (opts.diagram && DIAGRAMS[opts.diagram]) {
    const holder = document.createElement("div");
    holder.innerHTML = DIAGRAMS[opts.diagram]();
    div.appendChild(holder.firstElementChild);
  }
  if (opts.audioResult) {
    const b = document.createElement("button");
    b.type = "button"; b.className = "listen-btn";
    b.textContent = "🔊 اسمع الشرح بصوت الأستاذ";
    b.addEventListener("click", () => {
      const r = opts.audioResult;
      // إعادة الاستماع بالتدفق نفسه: تبدأ أول جملة سريعًا بدل انتظار الصوت كاملًا.
      if (CFG.API_URL && r.spoken) { streamVoice(r.spoken); return; }
      speakResult(r, true);
    });
    div.appendChild(b);
  }
  if (opts.follow) {
    const f = document.createElement("div");
    f.className = "follow";
    f.textContent = "✍️ " + opts.follow;
    div.appendChild(f);
  }
  chatEl.appendChild(div);
  div.scrollIntoView({ behavior: "smooth", block: "end" });
  return div;
}

/* ---------------- الصوت: نطق الردود ---------------- */
let currentAudio = null;
let currentAudioUrl = null;
let voiceSession = 0;

function stopVoice() {
  voiceSession++; // يلغي أي تدفق صوتي قديم ما زال يجلب جُمله
  if ("speechSynthesis" in window) window.speechSynthesis.cancel();
  if (currentAudio) {
    currentAudio.pause();
    currentAudio = null;
  }
  if (currentAudioUrl) {
    URL.revokeObjectURL(currentAudioUrl);
    currentAudioUrl = null;
  }
}

// تشغيل صوت Gemini الطبيعي القادم من الخادم؛ عند أي عطل نرجع لصوت المتصفح.
function speakResult(result, force) {
  if (!voiceOn && !force) return;
  stopVoice();
  const fallbackText = result.spoken ||
    (result.answer + (result.follow ? " " + result.follow : ""));
  if (!result.audio || !result.audio.data) {
    if (!CFG.API_URL) speak(fallbackText, force);
    return;
  }
  try {
    const binary = atob(result.audio.data);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
    const blob = new Blob([bytes], { type: result.audio.mimeType || "audio/wav" });
    currentAudioUrl = URL.createObjectURL(blob);
    currentAudio = new Audio(currentAudioUrl);
    currentAudio.onended = stopVoice;
    // عند وجود صوت الأستاذ الطبيعي لا نشغّل صوت المتصفح المتقطّع تلقائيًا أبدًا:
    // إن منع كروم التشغيل التلقائي ننتظر ضغطة الطالب على زر «اسمع الشرح».
    currentAudio.onerror = () => { stopVoice(); };
    const played = currentAudio.play();
    if (played && played.catch) {
      played.catch(() => { stopVoice(); });
    }
  } catch (_) {}
}

async function streamVoice(spoken) {
  const session = ++voiceSession;
  if (currentAudio) { currentAudio.pause(); currentAudio = null; }
  // تقسيم إلى جُمل ثم دمج القصير منها: أول مقطع قصير ليبدأ الكلام سريعًا،
  // وباقي المقاطع أطول قليلًا حتى لا تتقطع الجُمل ولا تكثر طلبات الصوت.
  const sentences = (spoken.match(/[^.!؟]+[.!؟]?/g) || [spoken])
    .map(x => x.trim()).filter(Boolean);
  const chunks = [];
  let buf = "";
  for (const sentence of sentences) {
    const limit = chunks.length === 0 ? 70 : 150;
    if (buf && buf.length + sentence.length + 1 > limit) { chunks.push(buf); buf = sentence; }
    else buf = buf ? buf + " " + sentence : sentence;
  }
  if (buf) chunks.push(buf);

  async function fetchChunk(text) {
    for (let i = 0; i < 3; i++) {
      try {
        const res = await fetch(CFG.API_URL, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ mode: "audio", spoken: text }) });
        const d = await res.json();
        if (d.audio && d.audio.data) {
          const binary = atob(d.audio.data);
          const bytes = new Uint8Array(binary.length);
          for (let j = 0; j < binary.length; j++) bytes[j] = binary.charCodeAt(j);
          return URL.createObjectURL(new Blob([bytes], { type: d.audio.mimeType || "audio/wav" }));
        }
      } catch (_) {}
    }
    return null;
  }

  // جلب المقاطع بالتوازي (3 في وقت واحد) أثناء تشغيل ما وصل،
  // فيصل المقطع التالي جاهزًا قبل انتهاء الحالي غالبًا.
  const pending = new Array(chunks.length);
  let nextToFetch = 0;
  async function fetcher() {
    while (nextToFetch < chunks.length && session === voiceSession) {
      const i = nextToFetch++;
      pending[i] = fetchChunk(chunks[i]);
      await pending[i];
    }
  }
  const fetchers = [fetcher(), fetcher(), fetcher()];

  for (let i = 0; i < chunks.length; i++) {
    while (!pending[i]) await new Promise(r => setTimeout(r, 30));
    const url = await pending[i];
    if (session !== voiceSession) { if (url) URL.revokeObjectURL(url); break; }
    if (!url) continue;
    const audio = new Audio(url);
    currentAudio = audio;
    const finished = new Promise(resolve => {
      audio.onended = resolve;
      audio.onerror = resolve;
    });
    try { await audio.play(); }
    catch (_) { URL.revokeObjectURL(url); break; } // منع المتصفح التشغيل التلقائي: زر الاستماع يعيد المحاولة بضغطة الطالب
    await finished;
    URL.revokeObjectURL(url);
    if (session !== voiceSession) break;
  }
  await Promise.allSettled(fetchers);
}
function speak(text, force) {
  if ((!voiceOn && !force) || !("speechSynthesis" in window)) return;
  window.speechSynthesis.cancel();
  const clean = text.replace(/[*_#>`]/g, "").replace(/\s+/g, " ").trim();
  // تقسيم النص الطويل حتى لا يتوقف النطق في بعض المتصفحات
  const parts = clean.match(/[^.!؟\n]+[.!؟]?/g) || [clean];
  const voices = window.speechSynthesis.getVoices();
  const arabic = voices.find(v => v.lang && v.lang.toLowerCase().startsWith("ar"));
  for (const part of parts) {
    if (!part.trim()) continue;
    const u = new SpeechSynthesisUtterance(part.trim());
    u.lang = arabic ? arabic.lang : (CFG.SPEECH_LANG || "ar-SA");
    if (arabic) u.voice = arabic;
    u.rate = CFG.SPEECH_RATE || 0.95;
    window.speechSynthesis.speak(u);
  }
}
if ("speechSynthesis" in window) window.speechSynthesis.getVoices();

const voiceToggle = document.getElementById("voiceToggle");
voiceToggle.addEventListener("click", () => {
  voiceOn = !voiceOn;
  voiceToggle.textContent = voiceOn ? "🔊 الصوت: يعمل" : "🔇 الصوت: صامت";
  voiceToggle.setAttribute("aria-pressed", String(voiceOn));
  if (!voiceOn) stopVoice();
});

/* ---------------- الميكروفون: التعرف الصوتي ---------------- */
const micBtn = document.getElementById("micBtn");
const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
let recognizer = null, listening = false;

if (!Recognition) {
  micBtn.title = "المتصفح لا يدعم التعرف الصوتي";
}
micBtn.addEventListener("click", () => {
  if (!Recognition) {
    micStatus.textContent = "متصفحك الحالي لا يدعم السؤال بالميكروفون. جرّب Google Chrome على الكمبيوتر أو أندرويد، أو اكتب سؤالك نصيًا.";
    return;
  }
  if (listening && recognizer) { recognizer.stop(); return; }
  recognizer = new Recognition();
  recognizer.lang = CFG.SPEECH_LANG || "ar-KW";
  recognizer.interimResults = true;
  recognizer.continuous = false;
  let finalText = "";
  recognizer.onstart = () => {
    listening = true;
    micBtn.classList.add("listening");
    micStatus.textContent = "🎙 أستمع إليك الآن… تكلّم بالعربية ثم توقّف.";
    stopVoice();
  };
  recognizer.onresult = (e) => {
    let interim = "";
    for (const r of e.results) {
      if (r.isFinal) finalText += r[0].transcript;
      else interim += r[0].transcript;
    }
    questionEl.value = (finalText + interim).trim();
  };
  recognizer.onerror = (e) => {
    const msgs = {
      "not-allowed": "لم يُسمح باستخدام الميكروفون. فعّل إذن الميكروفون لهذا الموقع من إعدادات المتصفح ثم حاول مجددًا.",
      "no-speech": "لم أسمع صوتًا. قرّب الميكروفون وحاول مرة أخرى.",
      "network": "التعرف الصوتي يحتاج اتصالًا بالإنترنت في هذا المتصفح.",
      "language-not-supported": "لغة التعرف الصوتي المضبوطة غير مدعومة هنا؛ بدّل SPEECH_LANG في config.js إلى ar-SA."
    };
    micStatus.textContent = msgs[e.error] || ("حدثت مشكلة في الميكروفون: " + e.error);
  };
  recognizer.onend = () => {
    listening = false;
    micBtn.classList.remove("listening");
    if (questionEl.value.trim()) {
      micStatus.textContent = "";
      ask(questionEl.value.trim());
      questionEl.value = "";
    } else if (!micStatus.textContent) {
      micStatus.textContent = "";
    }
  };
  try { recognizer.start(); }
  catch (_) { micStatus.textContent = "تعذّر بدء الميكروفون الآن، حاول بعد لحظة."; }
});

/* ---------------- إرسال السؤال ---------------- */
async function ask(question) {
  if (!question) return;
  addMessage("student", question);
  const typing = addMessage("teacher", "أفكّر في الشرح المناسب لك…");
  typing.classList.add("typing");
  const sendBtn = document.getElementById("sendBtn");
  sendBtn.disabled = true;
  try {
    let result;
    if (CFG.API_URL) {
      result = await askServer(question);
    } else {
      await new Promise(r => setTimeout(r, 450));
      const topic = findAnswer(question, currentLesson && currentLesson.id);
      result = topic
        ? { answer: topic.answer, follow: topic.follow, diagram: topic.diagram }
        : FALLBACK;
    }
    typing.remove();
    addMessage("teacher", result.answer, { diagram: result.diagram, follow: result.follow, audioResult: result });
    if (CFG.API_URL && result.spoken && voiceOn) {
      streamVoice(result.spoken);
    } else
    speakResult(result);
  } catch (err) {
    typing.remove();
    addMessage("teacher",
      "عذرًا، تعذّر الاتصال بخادم أستاذ كيمياء عاشر الآن. تحقق من الاتصال أو من رابط API_URL في config.js، ثم حاول مرة أخرى. وفي أثناء ذلك جرّب سؤالًا من الأسئلة المقترحة.",
      { follow: "هل تريد أن نراجع درسًا من القائمة حتى يعود الاتصال؟" });
  } finally {
    sendBtn.disabled = false;
  }
}

async function askServer(question) {
  let lastErr;
  for (let attempt = 0; attempt < 3; attempt++) {
    try { return await askServerOnce(question); }
    catch (e) { lastErr = e; await new Promise(r => setTimeout(r, 3000)); }
  }
  throw lastErr;
}
async function askServerOnce(question) {
  const res = await fetch(CFG.API_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      question,
      lesson: currentLesson ? currentLesson.name : "الكتاب كله"
    })
  });
  if (!res.ok) throw new Error("server " + res.status);
  const data = await res.json();
  return {
    answer: data.answer || "لم يصلني رد واضح، أعد صياغة السؤال من فضلك.",
    spoken: data.spoken || null,
    audio: data.audio && data.audio.data ? data.audio : null,
    follow: data.follow || null,
    diagram: DIAGRAMS[data.diagram] ? data.diagram : null
  };
}

document.getElementById("askForm").addEventListener("submit", (e) => {
  e.preventDefault();
  const q = questionEl.value.trim();
  if (!q) return;
  questionEl.value = "";
  ask(q);
});
questionEl.addEventListener("keydown", (e) => {
  if (e.key === "Enter" && !e.shiftKey) {
    e.preventDefault();
    document.getElementById("askForm").requestSubmit();
  }
});

/* ---------------- قائمة الدروس والأسئلة المقترحة ---------------- */
const lessonList = document.getElementById("lessonList");
const contextName = document.getElementById("contextName");
for (const unit of UNITS) {
  const h = document.createElement("div");
  h.className = "unit-title";
  h.textContent = unit.unit;
  lessonList.appendChild(h);
  for (const lesson of unit.lessons) {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "lesson-btn";
    b.dataset.id = lesson.id;
    b.innerHTML = "";
    b.appendChild(document.createTextNode(lesson.name));
    const small = document.createElement("small");
    small.textContent = "صفحة " + lesson.page + " في الكتاب";
    b.appendChild(small);
    b.addEventListener("click", () => {
      currentLesson = lesson;
      contextName.textContent = lesson.name;
      document.querySelectorAll(".lesson-btn").forEach(x => x.classList.toggle("active", x.dataset.id === lesson.id));
      const topics = KB.filter(x => x.lesson === lesson.id);
      if (topics.length) {
        addMessage("student", "اشرح لي " + lesson.name.replace(/^الدرس \([^)]+\):\s*/, ""));
        for (const topic of topics) {
          const spoken = topic.answer.replace(/[•\n]+/g, ". ").replace(/Na⁺/g,"أيون الصُّودِيُوم الموجب").replace(/Cl⁻/g,"أيون الكُلُور السالب").replace(/NaCl/g,"كلوريد الصُّودِيُوم").replace(/MgO/g,"أُكْسِيد المَغْنِيسِيُوم").replace(/H₂O/g,"الماء").replace(/الصوديوم/g,"الصُّودِيُوم").replace(/الكلور/g,"الكُلُور").replace(/الإلكترون/g,"الإِلِكْتْرُون");
          const result = { answer: topic.answer, spoken, follow: topic.follow, diagram: topic.diagram };
          addMessage("teacher", result.answer, { diagram: result.diagram, follow: result.follow, audioResult: result });
          if (voiceOn && CFG.API_URL) streamVoice(spoken);
        }
      } else {
        ask("اشرح لي " + lesson.name.replace(/^الدرس \([^)]+\):\s*/, "") + " شرحًا مفصلًا بمثال");
      }
    });
    lessonList.appendChild(b);
  }
}
document.getElementById("clearContext").addEventListener("click", () => {
  currentLesson = null;
  contextName.textContent = "الكتاب كله";
  document.querySelectorAll(".lesson-btn").forEach(x => x.classList.remove("active"));
});

const chipsEl = document.getElementById("chips");
for (const s of SUGGESTIONS) {
  const c = document.createElement("button");
  c.type = "button";
  c.className = "chip";
  c.textContent = s;
  c.addEventListener("click", () => ask(s));
  chipsEl.appendChild(c);
}

/* ---------------- بدء التشغيل ---------------- */
const badge = document.getElementById("modeBadge");
if (CFG.API_URL) { badge.textContent = "ذكاء اصطناعي متصل"; badge.classList.add("live"); }
addMessage("teacher",
  "أهلًا بك في منصة المثالي، أنا أستاذ كيمياء عاشر، مدرّسك الخاص لكيمياء الصف العاشر.\n" +
  (CFG.API_URL
    ? "اسألني كتابة أو بالميكروفون عن أي درس في الكتاب، وسأشرح لك بالتفصيل وبصوت ورسم توضيحي، كأننا جالسان معًا في البيت."
    : "أنا الآن في الوضع التجريبي: أشرح موضوعات الكتاب الأساسية من قاعدة معرفة مدمجة، كتابة وصوتًا وبرسوم توضيحية. اسألني كتابة أو بالميكروفون، أو اختر درسًا من القائمة."),
  { follow: "من أين تحب أن نبدأ: النماذج الذرية، أم الترتيب الإلكتروني، أم الروابط؟" });
