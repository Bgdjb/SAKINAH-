import React, { useEffect, useRef, useState } from 'react'
import './guide.css'
import Icon from '../components/Icon.jsx'

/* ================= المحتوى (مُتحقَّق من مصادر) ================= */

const WUDU_STEPS = [
  { t: 'النية والبسملة', d: 'انوِ في قلبك رفع الحدث وأداء الوضوء لفرض الله، ثم قل: «بِسْمِ اللَّهِ».', icon: 'heart', tip: 'النية من فرائض الوضوء — محلها القلب.' },
  { t: 'غسل الكفين', d: 'اغسل كفيك ثلاث مرات، مبتدئًا بأصابعك ومدمجًا بينها.', icon: 'hands', tip: 'سنة متأكدة — وهي السنة القبلية الأولى.' },
  { t: 'المضمضة والاستنشاق', d: 'خذ الماء في فيك فمضمض، ثم استنشق به أنفك وانثره — ثلاث مرات.', icon: 'mouth', tip: 'بالغ في الاستنشاق إلا أن تكون صائمًا فيرفق.' },
  { t: 'غسل الوجه', d: 'اغسل وجهك ثلاث مرات: من منابت شعرك إلى ذقنك، وعرضًا ما بين أذنيك.', icon: 'face', tip: 'يدخل في الغسل تخليل اللحية الخفيفة.' },
  { t: 'غسل اليدين إلى المرفقين', d: 'اغسل يدك اليمنى ثم اليسرى إلى المرفقين — ثلاث مرات، وخلّل أصابعك.', icon: 'arms', tip: 'المرفقان يدخلان في الغسل وجوبًا.' },
  { t: 'مسح الرأس', d: 'امسح رأسك مرة واحدة من مقدّمه إلى قفاه، وامسح أذنيك معه.', icon: 'head', tip: 'المسح مرة واحدة يجزئ — والأذنان سنة على حيالهما.' },
  { t: 'غسل الرجلين إلى الكعبين', d: 'اغسل رجلك اليمنى ثم اليسرى إلى الكعبين — ثلاث مرات، وخلّل أصابعك.', icon: 'feet', tip: 'الكعبان العظمان الناتئان داخلان في الغسل.' },
  { t: 'التسلمة والدعاء', d: 'استقبل بوجهك الوجه، ثم قل شهادتك، وادعُ بدعاء الوضوء المأثور.', icon: 'dua', dua: 'اللَّهُمَّ اجْعَلْنِي مِنَ التَّوَّابِينَ وَاجْعَلْنِي مِنَ الْمُتَطَهِّرِينَ', source: 'رواه الترمذي وحسّنه الألباني' },
]

const PRAYER_STEPS = [
  { t: 'الاستقبال والنية', pose: 'stand', d: 'استقبل القبلة وانوِ الصلاة بقلبك — فالنية شرط لا تصح الصلاة بدونها.', tip: 'الوضوء شرط، واستقبال القبلة شرط، والنية شرط.' },
  { t: 'تكبير الإحرام', pose: 'takbir', d: 'ارفع يديك حذو منكبيك وقل: «اللهُ أَكْبَرُ» — هذه تكبيرة الإحرام التي بها تحرم الصلاة.', tip: 'رفع اليدين سنّة، وتكبيرة الإحرام ركن عند الجمهور.' },
  { t: 'القراءة', pose: 'qiyam', d: 'اقرأ الفاتحة في كل ركعة، ثم سورة أو ما تيسر في الركعتين الأوليين.', dua: 'اقرأ بسم الله الرحمن الرحيم — الفاتحة7 آيات', tip: 'قراءة الفاتحة ركن في كل ركعة عند الجمهور.' },
  { t: 'الركوع', pose: 'ruku', d: 'انحنِ راكعًا مستويًا وقل: «سُبْحَانَ رَبِّي الْعَظِيمِ» ثلاثًا أو أكثر.', tip: 'اضع يديك على ركبتيك ومد ظهرك واستوِ.' },
  { t: 'الرفع من الركوع', pose: 'stand2', d: 'ارفع مستويًا وقل: «سَمِعَ اللَّهُ لِمَنْ حَمِدَهُ، رَبَّنَا وَلَكَ الْحَمْدُ».', tip: 'قل: «سمع الله لمن حمده» ثم «ربنا ولك الحمد».' },
  { t: 'السجود الأول', pose: 'sujud', d: 'اسجد على الأعضاء السبعة وقل: «سُبْحَانَ رَبِّي الْأَعْلَى» ثلاثًا أو أكثر.', tip: 'الجبهة مع الأنف والركبتان وكفان وقدمان.' },
  { t: 'الجلسة بين السجدتين', pose: 'jalsa', d: 'اجلس مطمئنًا وقل: «رَبِّ اغْفِرْ لِي» — ثم اسجد السجدة الثانية.', tip: 'اجلس على قدمك اليسرى منتصبًا اليمنى.' },
  { t: 'السجود الثاني', pose: 'sujud', d: 'اسجد سجدة أخرى كما الأولى — «سُبْحَانَ رَبِّي الْأَعْلَى».', tip: 'كل ركعة فيها سجدتان.' },
  { t: 'التشهد والصلاة على النبي', pose: 'tashahhud', d: 'اجلس للتشهد الأخير واشهد، ثم صلِّ على النبي ﷺ وسلّم.', dua: 'اللَّهُمَّ صَلِّ عَلَى مُحَمَّدٍ وَعَلَى آلِ مُحَمَّدٍ', tip: 'التشهد الأخير والصلاة على النبي ﷺ من أركان الصلاة عند الشافعية.' },
  { t: 'التسليم', pose: 'salam', d: 'التحيّة بالتسليم عن يمينك وشمالك: «السَّلَامُ عَلَيْكُمْ وَرَحْمَةُ اللَّهِ».', tip: 'التسليمتان من أركان الصلاة — بها تحلّها.' },
]

const RULES = [
  {
    id: 'arkan', title: 'أركان الصلاة', sub: 'لا تصح الصلاة بتركها — إن تركها ساهيًا أتى بها ثم سجد للسهو',
    color: 'gold',
    items: [
      'النية المقترنة بتكبيرة الإحرام', 'القيام مع القدرة في الفريضة', 'تكبيرة الإحرام',
      'قراءة الفاتحة', 'الركوع', 'الاعتدال بعد الركوع', 'السجود مرتين في كل ركعة',
      'الجلوس بين السجدتين', 'الجلوس الأخير', 'التشهد في الجلوس الأخير',
      'الصلاة على النبي ﷺ بعد التشهد الأخير', 'التسليمة الأولى', 'ترتيب هذه الأركان',
    ],
    source: 'كما في فتوى إسلام ويب رقم67276 — أركان الصلاة عند الشافعية',
  },
  {
    id: 'wajibat', title: 'واجبات الصلاة', sub: 'إن تركها سهوًا جبرها سجود السهو، وإن تركها عمدًا بطلت (مذهب الحنابلة وجمهور الكتيبات)',
    color: 'green',
    items: [
      'تكبيرات الانتقال في مواضعها', '«سَمِعَ اللَّهُ لِمَنْ حَمِدَهُ» للإمام والمنفرد',
      '«رَبَّنَا وَلَكَ الْحَمْدُ» للجميع', '«سُبْحَانَ رَبِّي الْعَظِيمِ» مرة في الركوع',
      '«سُبْحَانَ رَبِّي الْأَعْلَى» مرة في السجود', '«رَبِّ اغْفِرْ لِي» بين السجدتين',
      'التشهد الأول وجلسته',
    ],
    source: 'كما في فتوى إسلام ويب رقم12455 — واجبات الصلاة وسننها',
  },
  {
    id: 'sunan', title: 'سنن الصلاة', sub: 'من ترّكها لم تبطل صلاته — لكن يُستحب سجود السهو',
    color: 'blue',
    items: [
      'رفع اليدين عند تكبيرة الإحرام والركوع والرفع', 'وضع اليد اليمنى على اليسرى',
      'دعاء الاستفتاح والاستعاذة', 'قراءة سورة بعد الفاتحة في الأولى',
      'قول «آمين» بعد الفاتحة', 'الجهر في الفجر والمغرب والعشاء والإسرار في الظهر والعصر',
      'الجلسة الاستراحة', 'الزيادة على التسبيحة في الركوع والسجود',
    ],
    source: 'مختارات من سنن الصلاة — كمذهب الجمهور',
  },
  {
    id: 'butl', title: 'مبطلات الصلاة', sub: 'من فعلها أثناء الصلاة بطلت — فانتبه لها',
    color: 'red',
    items: [
      'الكلام العمد والقهقهة', 'الأكل والشرب', 'الحدث أو النجاسة', 'انكشاف العورة',
      'استدبار القبلة أو تغيير النية', 'الالتفات الفاحش', 'ترك ركن عمدًا', 'الردة',
    ],
    source: 'من مبطلات الصلاة كما في الكتب الفقهية',
  },
]

const WUDU_FAQ = [
  { q: 'ما فرائض الوضوء؟', a: 'النية، وغسل الوجه، وغسل اليدين إلى المرفقين، ومسح الرأس، وغسل الرجلين إلى الكعبين، والترتيب بينها (عند من يقول به).' },
  { q: 'ما سنن الوضوء؟', a: 'التسمية، وغسل الكفين، والمضمضة، والاستنشاق، والاستنثار، ومسح الأذنين، ومسح الرأس استيعابًا، والابتداء بالميامن، والتكرار ثلاثًا.' },
  { q: 'ما ينقض الوضوء؟',a: 'الخارج من السبيلين، والنوم العميق، وفقاعات الدم، وزوال العقل، وأكل لحم الإبل، ومسح الفرج باليد بشهوة.' },
]

/* ================= رسوم متحركة ================= */

function WaterScene({ icon }) {
  return (
    <svg viewBox="0 0 320 180" className="gd-svg" aria-hidden="true">
      <defs>
        <linearGradient id="gwave" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#35b97f" stopOpacity=".55" />
          <stop offset="100%" stopColor="#1b6b8f" stopOpacity=".85" />
        </linearGradient>
      </defs>
      {/* قطرات متساقطة */}
      {[0, 1, 2].map((i) => (
        <circle
          key={i} className="gd-drop" cx={64 + i * 96} cy="26" r="5.5"
          fill="#7fd4ff" opacity=".9" style={{ animationDelay: `${i * 0.7}s` }}
        />
      ))}
      {/* أيقونة الخطوة */}
      <g className="gd-icon-float" stroke="#e9f1ea" strokeWidth="4" fill="none" strokeLinecap="round" strokeLinejoin="round">
        {icon === 'heart' && <path d="M160 60c-14-18-40-10-40 8 01622 30 40 42 18-1240-2640-42z" transform="translate(0,-6)" />}
        {icon === 'hands' && (<><path d="M130 96c0-16 8-26 16-26s14 8 14 16v-22c0-86-14-6-14s68 614v-10c0-86-14-6-14s68 614v18c814-628-22 30z" /><path d="M190 96c0-16-8-26-16-26s-14 8-14 16" /></>)}
        {icon === 'mouth' && (<><circle cx="160" cy="78" r="30" /><path d="M145 82c86 22 630 0" /><path d="M160 48v-12" /></>)}
        {icon === 'face' && (<><circle cx="160" cy="76" r="34" /><path d="M146 70h8M166 70h8" /><path d="M150 90c6 6 14 6 20 0" /></>)}
        {icon === 'arms' && (<><path d="M110 60h100M110 60v14l14 26M210 60v14l-14 26" /><path d="M124 100h72" /></>)}
        {icon === 'head' && (<><circle cx="160" cy="76" r="30" /><path d="M130 76h-10M190 76h10" /><path d="M140 60c10-12 30-12 40 0" /></>)}
        {icon === 'feet' && (<><path d="M120 60v40l16 6M200 60v40l-16 6" /><path d="M136 106h14M170 106h14" /></>)}
        {icon === 'dua' && (<><path d="M130 96c0-20 14-34 30-34s30 14 30 34" /><path d="M144 96c0-12 7-20 16-20s16 8 16 20" /><path d="M160 40v-8" /></>)}
      </g>
      {/* موجات متحركة */}
      <g className="gd-waves">
        <path className="gd-wave w1" d="M0 140c40-16 8016 120 0s80-16 120 0 80 16 120 0v48H0z" fill="url(#gwave)" />
        <path className="gd-wave w2" d="M0 152c40-14 8014 120 0s80-14 120 0 8014 120 0v40H0z" fill="#14425c" opacity=".7" />
      </g>
    </svg>
  )
}

function PrayerScene({ pose }) {
  // صور ظلية بسيطة (بلا ملامح) لوضعيات الصلاة
  const poses = {
    stand: (<g><circle cx="160" cy="48" r="16" /><path d="M160 66v50M160 116l-14 40M160 116l14 40M140 84h40" /></g>),
    takbir: (<g><circle cx="160" cy="48" r="16" /><path d="M160 66v50M160 116l-14 40M160 116l14 40M160 74l-24-16M160 74l24-16" /></g>),
    qiyam: (<g><circle cx="160" cy="48" r="16" /><path d="M160 66v50M160 116l-14 40M160 116l14 40M138 86c8-8 36-8 44 0-610-3810-44 0" /></g>),
    ruku: (<g><circle cx="126" cy="74" r="15" /><path d="M140 78l52 4M192 82v34M192 116l-12 40M192 116l12 40M148 82l-6 40" /></g>),
    stand2: (<g><circle cx="160" cy="48" r="16" /><path d="M160 66v50M160 116l-14 40M160 116l14 40M140 84h40" /></g>),
    sujud: (<g><circle cx="120" cy="128" r="14" /><path d="M136 124l46-24M182 100l16 6M182 106v22M182 128l-14 28M182 128l10 28M148 122l-10 34" /></g>),
    jalsa: (<g><circle cx="160" cy="66" r="15" /><path d="M160 82v30M160 112l-30 16 60 0M130 128h60M160 112l4 34" /></g>),
    tashahhud: (<g><circle cx="160" cy="64" r="15" /><path d="M160 80v28M160 108l-32 18 64 0M128 126h64M158 96l18 6" /></g>),
    salam: (<g><circle cx="164" cy="48" r="16" /><path d="M164 66v50M164 116l-14 40M164 116l14 40M144 84h40M172 44l8 4" /></g>),
  }
  return (
    <svg viewBox="0 0 320 180" className="gd-svg" aria-hidden="true">
      <defs>
        <linearGradient id="gfloor" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#d8b35b" stopOpacity=".0" />
          <stop offset="50%" stopColor="#d8b35b" stopOpacity=".45" />
          <stop offset="100%" stopColor="#d8b35b" stopOpacity=".0" />
        </linearGradient>
      </defs>
      <rect x="20" y="156" width="280" height="3" rx="1.5" fill="url(#gfloor)" />
      {/* سجادة */}
      <rect x="70" y="158" width="180" height="8" rx="4" fill="#35b97f" opacity=".25" />
      <g key={pose} className="gd-pose" stroke="#e9d9a8" strokeWidth="7" fill="none" strokeLinecap="round" strokeLinejoin="round">
        {poses[pose] || poses.stand}
      </g>
      {/* توهج هادئ */}
      <circle className="gd-glow" cx="160" cy="90" r="70" fill="#d8b35b" opacity=".05" />
    </svg>
  )
}

/* ================= الكتيب ================= */

function Booklet({ id, onBack }) {
  const isWudu = id === 'wudu'
  const isPrayer = id === 'prayer'
  const [i, setI] = useState(0)
  const [dir, setDir] = useState(1)
  const scrollRef = useRef(null)

  if (!isWudu && !isPrayer) {
    // كتيب الأركان والواجبات: أقسام قابلة للتصفح
    const sec = RULES[i]
    return (
      <div className="gd-book">
        <button className="btn btn-ghost gd-back" onClick={onBack}>← رجوع للفهرس</button>
        <div className="gd-head">
          <h2>{sec.title}</h2>
          <p className="muted">{sec.sub}</p>
          <div className="gd-progress"><span style={{ width: `${((i + 1) / RULES.length) * 100}%` }} /></div>
        </div>
        <div className="gd-rules" key={sec.id}>
          {sec.items.map((it, n) => (
            <div className={`gd-rule ${sec.color}`} style={{ animationDelay: `${n * 0.05}s` }} key={n}>
              <span className="gd-rule-mark">{sec.color === 'red' ? '✕' : sec.color === 'blue' ? '◆' : '✓'}</span>
              <span>{it}</span>
            </div>
          ))}
        </div>
        <div className="source-line">{sec.source}</div>
        <div className="gd-nav">
          <button className="btn" disabled={i === 0} onClick={() => setI(i - 1)}>← السابق</button>
          <span className="gd-dots">
            {RULES.map((r, n) => <button key={r.id} className={n === i ? 'on' : ''} onClick={() => setI(n)} aria-label={r.title} />)}
          </span>
          <button className="btn btn-gold" disabled={i === RULES.length - 1} onClick={() => setI(i + 1)}>التالي →</button>
        </div>
      </div>
    )
  }

  const steps = isWudu ? WUDU_STEPS : PRAYER_STEPS
  const step = steps[i]
  const done = i === steps.length - 1

  const go = (d) => {
    const n = i + d
    if (n < 0 || n >= steps.length) return
    setDir(d)
    setI(n)
    if (scrollRef.current) scrollRef.current.scrollTop = 0
  }

  return (
    <div className="gd-book" ref={scrollRef}>
      <button className="btn btn-ghost gd-back" onClick={onBack}>← رجوع للفهرس</button>
      <div className="gd-head">
        <h2>{isWudu ? 'كيفية الوضوء' : 'كيفية الصلاة'}</h2>
        <div className="gd-stepno">الخطوة {i + 1} من {steps.length}</div>
        <div className="gd-progress"><span style={{ width: `${((i + 1) / steps.length) * 100}%` }} /></div>
      </div>

      <div className="gd-scene" key={`${i}-${dir}`}>
        {isWudu ? <WaterScene icon={step.icon} /> : <PrayerScene pose={step.pose} />}
      </div>

      <div className="gd-card" key={`c-${i}`}>
        <h3><span className="gd-num">{i + 1}</span> {step.t}</h3>
        <p className="gd-desc">{step.d}</p>
        {step.dua && (
          <div className="gd-dua">
            <span className="gd-dua-label">دعاء</span>
            «{step.dua}»
            {step.source && <span className="gd-src">{step.source}</span>}
          </div>
        )}
        {step.tip && <div className="gd-tip">💡 {step.tip}</div>}
      </div>

      {done && (
        <div className="gd-finish">
          <div className="gd-check">✓</div>
          <b>أتممت الخطوات — تقبّل الله</b>
          <span className="muted">يمكنك المراجعة متى شئت — الدليل دائمًا بين يديك</span>
        </div>
      )}

      <div className="gd-nav">
        <button className="btn" disabled={i === 0} onClick={() => go(-1)}>← السابق</button>
        <span className="gd-dots">
          {steps.map((s, n) => (
            <button key={n} className={n === i ? 'on' : n < i ? 'past' : ''} onClick={() => { setDir(n > i ? 1 : -1); setI(n) }} aria-label={s.t} />
          ))}
        </span>
        <button className="btn btn-gold" disabled={done} onClick={() => go(1)}>التالي →</button>
      </div>
    </div>
  )
}

/* ================= الشاشة ================= */

export default function Guide() {
  const [open, setOpen] = useState(null)

  const BOOKS = [
    { id: 'wudu', title: 'كيفية الوضوء', desc: '8 خطوات مرسومة — من النية إلى الدعاء', scene: <WaterScene icon="hands" /> },
    { id: 'prayer', title: 'كيفية الصلاة', desc: '10 خطوات بوضعيات متحركة — تكبر وتركع وتسجد', scene: <PrayerScene pose="ruku" /> },
    { id: 'rules', title: 'الأركان والواجبات', desc: '13 ركنًا + الواجبات والسنن والمبطلات', scene: null },
  ]

  if (open) return (
    <div className="page gd-page">
      <Booklet id={open} onBack={() => setOpen(null)} />
    </div>
  )

  return (
    <div className="page gd-page">
      <div className="gd-hero">
        <div className="gd-hero-waves">
          <svg viewBox="0 0 1200 120" preserveAspectRatio="none">
            <path className="gd-wave w1" d="M060c150-40 30040 450 0s300-40 450 0 300 40 450 0v60H0z" fill="#35b97f" opacity=".25" />
            <path className="gd-wave w2" d="M080c150-36 30036 450 0s300-36 450 0 300 36 450 0v40H0z" fill="#1b6b8f" opacity=".4" />
          </svg>
        </div>
        <h1 style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10 }}><Icon name="guide" size={30} /> دليل العبادة</h1>
        <p>كتيب متحرّك: تعلّم الوضوء والصلاة خطوة بخطوة بألوان وموجات وصور تتحرك — للأطفال والكبار</p>
      </div>

      <div className="gd-grid">
        {BOOKS.map((b) => (
          <button className="gd-tile" key={b.id} onClick={() => setOpen(b.id)}>
            <div className="gd-tile-art">
              {b.scene || (
                <svg viewBox="0 0 320 180" className="gd-svg">
                  {[0, 1, 2, 3].map((n) => (
                    <g key={n} className="gd-listline" style={{ animationDelay: `${n * 0.3}s` }}>
                      <rect x="40" y={40 + n * 30} width="240" height="16" rx="8" fill="#d8b35b" opacity=".2" />
                      <circle cx="56" cy={48 + n * 30} r="6" fill="#35b97f" />
                    </g>
                  ))}
                </svg>
              )}
            </div>
            <b>{b.title}</b>
            <span>{b.desc}</span>
          </button>
        ))}
      </div>

      <div className="gd-faq">
        <div className="section-title">أسئلة سريعة — الوضوء</div>
        <div className="gd-faq-list">
          {WUDU_FAQ.map((f, n) => <details key={n}><summary>{f.q}</summary><p>{f.a}</p></details>)}
        </div>
        <div className="source-line">
          المحتوى على ما يُعلَّم في الكتب الفقهية المعتمدة — انظر: فتاوى إسلام ويب67276 و12455 و3682.
        </div>
      </div>
    </div>
  )
}
