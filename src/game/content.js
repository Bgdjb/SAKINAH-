// رحلة النور | NOOR JOURNEY — content registry
// كل سؤال ديني/تعليمي هنا له مصدر ثابت في SOURCES، ولن يُنشر أي سؤال بدون مصدر.
// جميع الحقائق المخزّنة (عدد الآيات، الترتيب، الأنواع) تُتحقَّق آليًا من public/data.

export const SOURCES = {
  mushaf: {
    id: 'mushaf', title: 'المصحف الشريف', publisher: 'نص موحّد بالرسم العثماني',
    ref: 'مطابق لبيانات التطبيق — 6236 آية مُتحقّقة', status: 'verified',
  },
  data: {
    id: 'data', title: 'فهرس السور', publisher: 'Sakinah — public/data/chapters.json',
    ref: 'ترتيب السور وعدد آياتها وأنواعها (مكية/مدنية)', status: 'verified',
  },
  parts: {
    id: 'parts', title: 'تقسيم الأجزاء والصفحات', publisher: 'Sakinah — public/data/parts.json',
    ref: '30 جزءًا و604 صفحات (المصحف المدني المجدد)', status: 'verified',
  },
  tafsir: {
    id: 'tafsir', title: 'التفسير الميسر', publisher: 'مركز الملك فهد لطباعة المصحف الشريف',
    ref: 'مجمع الملك فهد —6236 مدخلًا', status: 'verified',
  },
  bukhari: {
    id: 'bukhari', title: 'صحيح البخاري', publisher: 'الإمام محمد بن إسماعيل البخاري',
    ref: 'حديث «لا تُقبل صلاة لمن لم يقرأ بفاتحة الكتاب» —756', status: 'verified',
  },
  q2185: {
    id: 'q2185', title: 'القرآن الكريم — سورة البقرة', publisher: 'نص القرآن الكريم',
    ref: 'الآية185', status: 'verified',
  },
  q971: {
    id: 'q971', title: 'القرآن الكريم — سورة القدر', publisher: 'نص القرآن الكريم',
    ref: 'الآيات1–4', status: 'verified',
  },
  q1587: {
    id: 'q1587', title: 'القرآن الكريم — سورة الحجر', publisher: 'نص القرآن الكريم',
    ref: 'الآية87', status: 'verified',
  },
  q2255: {
    id: 'q2255', title: 'القرآن الكريم — سورة البقرة', publisher: 'نص القرآن الكريم',
    ref: 'الآية255 (آية الكرسي)', status: 'verified',
  },
}

// العوالم الخمسة — العالم1 قابل للعب، والبقية معروضة بحالة «قيد المراجعة العلمية»
// (لا أزرار وهمية: البطاقات مقفلة بوضوح وغير قابلة للدخول).
export const WORLDS = [
  {
    id: 'w1', order: 1, title: 'مدينة المعرفة', emoji: '🏛️', color: '#4ca58f',
    desc: 'أسئلة وألغاز عن القرآن الكريم: السور والآيات ومعانيها ومعلوماتها الموثقة.',
    status: 'playable',
    plannedLevels: 10,
  },
  {
    id: 'w2', order: 2, title: 'رحلة السيرة', emoji: '📜', color: '#c9a44a',
    desc: 'السيرة النبوية والأحداث التاريخية الموثقة والشخصيات والأماكن.',
    status: 'review', plannedLevels: 10,
  },
  {
    id: 'w3', order: 3, title: 'حديقة الأحاديث', emoji: '🌿', color: '#5b8c5a',
    desc: 'الأحاديث الصحيحة ومصادرها ومعانيها ومبادئ التحقق منها.',
    status: 'review', plannedLevels: 10,
  },
  {
    id: 'w4', order: 4, title: 'أسرار العلوم', emoji: '🔭', color: '#3f6fa5',
    desc: 'اللغة العربية والحضارة الإسلامية والتاريخ والعلوم.',
    status: 'review', plannedLevels: 10,
  },
  {
    id: 'w5', order: 5, title: 'مكتبة الحكمة', emoji: '🦉', color: '#8a6bbf',
    desc: 'الأخلاق والمعاني والمعرفة العامة والتحديات المتقدمة.',
    status: 'review', plannedLevels: 10,
  },
]

// ===== العالم الأول: مدينة المعرفة —10 مراحل (الشريحة العمودية) =====
// types: quiz | word_order | matching
export const LEVELS = [
  {
    id: 'w1l1', worldId: 'w1', order: 1, title: 'مدخل إلى المصحف', difficulty: 'beginner',
    questions: [
      {
        id: 'w1l1q1', type: 'quiz',
        prompt: 'كم عدد سور القرآن الكريم في المصحف؟',
        options: ['114 سورة', '113 سورة', '110 سور', '99 سورة'],
        correct: 0, hint: 'رقمها ليس فرديًا ولا يقل عن مئة.',
        explanation: 'المصحف المعتمد يضم114 سورة، بين مكية ومدنية.',
        source: 'data',
      },
      {
        id: 'w1l1q2', type: 'quiz',
        prompt: 'ما أطول سورة في القرآن الكريم؟',
        options: ['سورة البقرة', 'سورة آل عمران', 'سورة النساء', 'سورة النمل'],
        correct: 0, hint: 'هي السورة الثانية في المصحف.',
        explanation: 'سورة البقرة أطول سور القرآن:286 آية.',
        source: 'data',
      },
      {
        id: 'w1l1q3', type: 'quiz',
        prompt: 'سورة الفاتحة: مكية أم مدنية؟',
        options: ['مكية', 'مدنية', 'مكية ومدنية معاً', 'لا يُعرف نوعها'],
        correct: 0, hint: 'نزلت قبل الهجرة إلى المدينة.',
        explanation: 'الفاتحة مكية — وهي أول السور في ترتيب المصحف.',
        source: 'data',
      },
    ],
  },
  {
    id: 'w1l2', worldId: 'w1', order: 2, title: 'السور القصيرة', difficulty: 'beginner',
    questions: [
      {
        id: 'w1l2q1', type: 'quiz',
        prompt: 'ما أقصر سورة في القرآن الكريم؟',
        options: ['سورة الكوثر', 'سورة الإخلاص', 'سورة العصر', 'سورة النصر'],
        correct: 0, hint: 'ثلاث آيات فقط، واسمها من الخير.',
        explanation: 'الكوثر أقصر السور:3 آيات (108).',
        source: 'data',
      },
      {
        id: 'w1l2q2', type: 'quiz',
        prompt: 'كم عدد آيات سورة الإخلاص؟',
        options: ['4 آيات', '3 آيات', '5 آيات', '6 آيات'],
        correct: 0, hint: 'أقل من خمس.',
        explanation: 'سورة الإخلاص4 آيات، وهي من السور القصيرة المكية.',
        source: 'data',
      },
      {
        id: 'w1l2q3', type: 'quiz',
        prompt: 'آية الكرسي هي آية من سورة؟',
        options: ['البقرة', 'آل عمران', 'النساء', 'الفاتحة'],
        correct: 0, hint: 'أطول آية في القرآن —255.',
        explanation: 'آية الكرسي: البقرة255 — «اللَّهُ لَا إِلَٰهَ إِلَّا هُوَ الْحَيُّ الْقَيُّومُ لَا تَأْخُذُهُ سَنَةٌ وَلَا نَوْمٌ…»',
        source: 'q2255',
      },
    ],
  },
  {
    id: 'w1l3', worldId: 'w1', order: 3, title: 'ترتيب السور', difficulty: 'beginner',
    questions: [
      {
        id: 'w1l3q1', type: 'word_order',
        prompt: 'رتب أول خمس سور في المصحف:',
        words: ['الفاتحة', 'البقرة', 'آل عمران', 'النساء', 'المائدة'],
        hint: 'ابدأ بالتي تُقرأ في كل ركعة.',
        explanation: 'هذا ترتيب السور في المصحف: الفاتحة، البقرة، آل عمران، النساء، المائدة.',
        source: 'data',
      },
      {
        id: 'w1l3q2', type: 'word_order',
        prompt: 'رتب هذه السور حسب ترتيب المصحف:',
        words: ['الكهف', 'مريم', 'طه', 'الأنبياء'],
        hint: 'كل واحدة تلي الأخرى مباشرة (18،19،20،21).',
        explanation: 'ترتيبها في المصحف: الكهف (18)، مريم (19)، طه (20)، الأنبياء (21).',
        source: 'data',
      },
      {
        id: 'w1l3q3', type: 'quiz',
        prompt: 'أي ترتيب صحيح لهذه السور في المصحف؟',
        options: ['الكوثر ← الكافرون ← النصر', 'النصر ← الكوثر ← الكافرون', 'الكافرون ← النصر ← الكوثر', 'الكوثر ← النصر ← الكافرون'],
        correct: 0, hint: 'أرقامها:108 ثم109 ثم110.',
        explanation: 'الكوثر (108)، الكافرون (109)، النصر (110) — ترتيب متصل في آخر المصحف.',
        source: 'data',
      },
    ],
  },
  {
    id: 'w1l4', worldId: 'w1', order: 4, title: 'الأجزاء والقراءة', difficulty: 'beginner',
    questions: [
      {
        id: 'w1l4q1', type: 'quiz',
        prompt: 'كم عدد أجزاء القرآن في التقسيم المعتمد؟',
        options: ['30 جزءًا', '36 جزءًا', '29 جزءًا', '60 جزءًا'],
        correct: 0, hint: 'عدد الأشهر في السنة تقريبًا!',
        explanation: 'يُقسم القرآن إلى30 جزءًا، وكل جزء يعادل1/30 من المصحف.',
        source: 'parts',
      },
      {
        id: 'w1l4q2', type: 'quiz',
        prompt: 'بفتح أي سورة يبدأ جزء عمّ (الجزء الثلاثون)؟',
        options: ['النبإ', 'النازعات', 'عبس', 'الانفطار'],
        correct: 0, hint: 'هي السورة الثامنة والسبعون في ترتيب المصحف.',
        explanation: 'جزء عمّ يبدأ من سورة النبإ (78) وينتهي بسورة الناس (114).',
        source: 'parts',
      },
      {
        id: 'w1l4q3', type: 'quiz',
        prompt: 'حديث «لا تُقبل صلاة لمن لم يقرأ بفاتحة الكتاب» مخرّج في؟',
        options: ['صحيح البخاري', 'ضعيف', 'لا أصل له', 'متفق عليه من طريق إسرائيل فقط'],
        correct: 0, hint: 'الصحيحان اثنان: البخاري ومسلم.',
        explanation: 'رواه البخاري (756) — ومن فضل الفاتحة أنها لا تصح صلاة بدونها.',
        source: 'bukhari',
      },
    ],
  },
  {
    id: 'w1l5', worldId: 'w1', order: 5, title: 'مطابقة الآيات', difficulty: 'medium',
    questions: [
      {
        id: 'w1l5q1', type: 'matching',
        prompt: 'طابق كل سورة مع عدد آياتها:',
        pairs: [['الفاتحة', '7 آيات'], ['الكوثر', '3 آيات'], ['الإخلاص', '4 آيات'], ['الفلق', '5 آيات']],
        explanation: 'الفاتحة7، الكوثر3، الإخلاص4، الفلق5 — أرقام مطابقة لفهرس السور.',
        source: 'data',
      },
      {
        id: 'w1l5q2', type: 'quiz',
        prompt: 'ما أول آية في سورة الفلق؟',
        options: ['قُلْ أَعُوذُ بِرَبِّ الْفَلَقِ', 'قُلْ هُوَ اللَّهُ أَحَدٌ', 'قُلْ يَا أَيُّهَا الْكَافِرُونَ', 'إِنَّا أَعْطَيْنَاكَ الْكَوْثَرَ'],
        correct: 0, hint: 'هي السورة التي تلي الإخلاص مباشرة.',
        explanation: 'تفتح سورة الفلق بكلمات «قُلْ أَعُوذُ بِرَبِّ الْفَلَقِ» — الفلق1.',
        source: 'mushaf',
      },
      {
        id: 'w1l5q3', type: 'quiz',
        prompt: 'ما ترتيب سورة الفلق في المصحف؟',
        options: ['113', '112', '114', '110'],
        correct: 0, hint: 'قبلها الإخلاص (112) وبعدها الناس (114).',
        explanation: 'الفلق سورة113 من المصحف، وثالث سورة في خواتيمه.',
        source: 'data',
      },
    ],
  },
  {
    id: 'w1l6', worldId: 'w1', order: 6, title: 'القرآن والرمضان', difficulty: 'medium',
    questions: [
      {
        id: 'w1l6q1', type: 'quiz',
        prompt: 'في أي شهر أنزل القرآن الكريم؟',
        options: ['رمضان', 'شوال', 'محرم', 'رجب'],
        correct: 0, hint: 'شهر الصيام.',
        explanation: '«شَهْرُ رَمَضَانَ الَّذِي أُنْزِلَ فِيهِ الْقُرْآنُ هُدًى لِلنَّاسِ» — البقرة185.',
        source: 'q2185',
      },
      {
        id: 'w1l6q2', type: 'quiz',
        prompt: 'وفق سورة القدر، في أي ليلة أنزل القرآن؟',
        options: ['ليلة القدر', 'ليلة النصف من شعبان', 'ليلة الجمعة', 'ليلة العيد'],
        correct: 0, hint: 'هي خير من ألف شهر.',
        explanation: '«إِنَّا أَنْزَلْنَاهُ فِي لَيْلَةِ الْقَدْرِ» — القدر1.',
        source: 'q971',
      },
      {
        id: 'w1l6q3', type: 'quiz',
        prompt: 'ماذا يحدث في ليلة القدر وفق سورة القدر؟',
        options: ['تنزل الملائكة والروح فيها', 'تُفتح أبواب الجنة فقط', 'تُغلق أبواب النار فقط', 'لا شيء يُذكر'],
        correct: 0, hint: 'الآية الثالثة.',
        explanation: '«تَنَزَّلُ الْمَلَائِكَةُ وَالرُّوحُ فِيهِ بِإِذْنِ رَبِّهِمْ مِنْ كُلِّ أَمْرٍ» — القدر4.',
        source: 'q971',
      },
    ],
  },
  {
    id: 'w1l7', worldId: 'w1', order: 7, title: 'سبع المثاني', difficulty: 'medium',
    questions: [
      {
        id: 'w1l7q1', type: 'quiz',
        prompt: 'ماذا أعطى الله تعالى نبيه ﷺ في سورة الحجر؟',
        options: ['سبعًا من المثانى', 'عشرًا من الأمثال', 'مئة آية', 'سورة واحدة'],
        correct: 0, hint: 'وهي تُقرأ في كل ركعة.',
        explanation: '«وَلَقَدْ آتَيْنَاكَ سَبْعًا مِنَ الْمَثَانِي وَالْقُرْآنَ الْعَظِيمَ» — الحجر87. المثانى: الفاتحة.',
        source: 'q1587',
      },
      {
        id: 'w1l7q2', type: 'quiz',
        prompt: 'كم عدد آيات سورة الفاتحة؟',
        options: ['7 آيات', '5 آيات', '9 آيات', '12 آية'],
        correct: 0, hint: 'عدد أصابع اليد الواحدة.',
        explanation: 'الفاتحة7 آيات — وهي أم الكتاب المأثورة.',
        source: 'data',
      },
      {
        id: 'w1l7q3', type: 'matching',
        prompt: 'طابق كل سورة مع آيتها الأولى:',
        pairs: [['الفاتحة', 'بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ'], ['البقرة', 'الم'], ['الكوثر', 'إِنَّا أَعْطَيْنَاكَ الْكَوْثَرَ'], ['الإخلاص', 'قُلْ هُوَ اللَّهُ أَحَدٌ']],
        explanation: 'كل آية مطابقة لما في المصحف — ابدأ قراءة أي سورة بهذه البدايات.',
        source: 'mushaf',
      },
    ],
  },
  {
    id: 'w1l8', worldId: 'w1', order: 8, title: 'التوبة والبسملة', difficulty: 'medium',
    questions: [
      {
        id: 'w1l8q1', type: 'quiz',
        prompt: 'أي سورة لا تُفتتح بالبسملة؟',
        options: ['سورة التوبة', 'سورة الأنفال', 'سورة النساء', 'سورة الحجرات'],
        correct: 0, hint: 'هي السورة التاسعة، وافتتاحها بالبيّنة.',
        explanation: 'سورة التوبة لا تبدأ بالبسملة — افتتانًا بالبيّنة، كما في كتب التفسير.',
        source: 'mushaf',
      },
      {
        id: 'w1l8q2', type: 'quiz',
        prompt: 'كم عدد آيات سورة التوبة؟',
        options: ['129 آية', '128 آية', '120 آية', '130 آية'],
        correct: 0, hint: 'أقل من مئة وثلاثين.',
        explanation: 'سورة التوبة129 آية، وهي مدنية.',
        source: 'data',
      },
      {
        id: 'w1l8q3', type: 'matching',
        prompt: 'طابق كل سورة مع نوعها (مكية/مدنية):',
        pairs: [['الفاتحة', 'مكية'], ['التوبة', 'مدنية'], ['الكوثر', 'مكية'], ['النساء', 'مدنية']],
        explanation: 'الفاتحة والكوثر مكية، والتوبة والنساء مدنية — وفق فهرس السور.',
        source: 'data',
      },
    ],
  },
  {
    id: 'w1l9', worldId: 'w1', order: 9, title: 'سورة الكوثر', difficulty: 'advanced',
    questions: [
      {
        id: 'w1l9q1', type: 'quiz',
        prompt: 'ماذا يعني «الكوثر» وفق التفسير الميسر؟',
        options: ['الخير الكثير', 'النهر فقط', 'السعة فقط', 'النور فقط'],
        correct: 0, hint: 'اسم من «الخير» و«الكثرة».',
        explanation: 'الكوثر: الخير الكثير — ومنه نهر الكوثر في الجنة، كما في التفسير الميسر لسورة الكوثر.',
        source: 'tafsir',
      },
      {
        id: 'w1l9q2', type: 'quiz',
        prompt: 'كم آيات سورة الكوثر؟',
        options: ['3 آيات', '4 آيات', '2 آية', '5 آيات'],
        correct: 0, hint: 'من أقصر سور القرآن.',
        explanation: 'الكوثر3 آيات — وأقصر سورة في القرآن.',
        source: 'data',
      },
      {
        id: 'w1l9q3', type: 'quiz',
        prompt: 'أي سورة تسبق سورة الكوثر في ترتيب المصحف؟',
        options: ['الماعون', 'النصر', 'المسد', 'الإخلاص'],
        correct: 0, hint: 'رقمها107، والكوثر108.',
        explanation: 'سورة الماعون (107) تسبق الكوثر (108) مباشرة.',
        source: 'data',
      },
    ],
  },
  {
    id: 'w1l10', worldId: 'w1', order: 10, title: 'بوابة المعرفة الكبرى', difficulty: 'advanced',
    questions: [
      {
        id: 'w1l10q1', type: 'word_order',
        prompt: 'رتب هذه السور حسب ترتيب المصحف:',
        words: ['الإخلاص', 'الفلق', 'الناس'],
        hint: 'ثلاث السور الأخيرة في المصحف (112،113،114).',
        explanation: 'الإخلاص (112)، الفلق (113)، الناس (114) — خواتيم المصحف.',
        source: 'data',
      },
      {
        id: 'w1l10q2', type: 'quiz',
        prompt: 'في أي سورة وردت «وَالْقُرْآنَ الْعَظِيمَ» مع سبع المثانى؟',
        options: ['الحجر', 'الحديد', 'القمر', 'الانشطار'],
        correct: 0, hint: 'السورة15.',
        explanation: 'سورة الحجر87 — «وَلَقَدْ آتَيْنَاكَ سَبْعًا مِنَ الْمَثَانِي وَالْقُرْآنَ الْعَظِيمَ».',
        source: 'q1587',
      },
      {
        id: 'w1l10q3', type: 'matching',
        prompt: 'طابق كل سورة مع عدد آياتها (تحدي ختامي):',
        pairs: [['البقرة', '286 آية'], ['الفاتحة', '7 آيات'], ['الكوثر', '3 آيات'], ['التوبة', '129 آية']],
        explanation: 'البقرة286 (أطولها)، الفاتحة7، الكوثر3 (أقصرها)، التوبة129.',
        source: 'data',
      },
    ],
  },
]

// بركة الألغاز اليومية: سؤال واحد يوميًا من بنك الأسئلة
export const DAILY_POOL = LEVELS.flatMap((l) => l.questions)

// شارات الإنجاز — قواعد حقيقية تُحسب من التقدم الفعلي
export const BADGES = [
  { id: 'first-step', title: 'أول خطوة', emoji: '🌟', desc: 'أكمل أول مرحلة في رحلة النور', rule: (p) => Object.keys(p.completed).length >= 1 },
  { id: 'five-star', title: 'خمس نجوم', emoji: '⭐', desc: 'اجمع3 نجوم في5 مراحل', rule: (p) => Object.values(p.completed).filter((c) => c.stars >= 3).length >= 5 },
  { id: 'encyclopedia', title: 'عالم ناشئ', emoji: '📚', desc: 'افتح15 معلومة في موسوعة المعرفة', rule: (p) => p.encyclopedia.length >= 15 },
  { id: 'city-complete', title: 'بوابة المعرفة', emoji: '🏰', desc: 'أكمل مدينة المعرفة كاملة (10 مراحل)', rule: (p) => LEVELS.every((l) => p.completed[l.id]) },
]

export function getLevel(id) {
  return LEVELS.find((l) => l.id === id)
}
export function getWorld(id) {
  return WORLDS.find((w) => w.id === id)
}
export function isLevelUnlocked(levelId, progress) {
  const level = getLevel(levelId)
  if (!level) return false
  if (level.order === 1) return true
  const prev = LEVELS.find((l) => l.worldId === level.worldId && l.order === level.order - 1)
  return prev ? !!progress.completed[prev.id] : false
}
export function nextLevelId(levelId) {
  const level = getLevel(levelId)
  if (!level) return null
  const next = LEVELS.find((l) => l.worldId === level.worldId && l.order === level.order + 1)
  return next ? next.id : null
}
export function totalStars(progress) {
  return Object.values(progress.completed).reduce((s, c) => s + (c.stars || 0), 0)
}
