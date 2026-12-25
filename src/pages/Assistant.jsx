import React, { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { loadJSON, searchQuran, BASE_URL } from '../lib/data.js'
import Icon from '../components/Icon.jsx'

/* مساعد سكينة: يبحث في المحتوى الموثّق للتطبيق فقط — لا يخترع إجابات. */

const INTENTS = [
  { k: ['أتوضأ', 'وضوء', 'الوضوء', 'اتوضا'], a: 'الوضوء8 خطوات: النية والبسملة ← غسل الكفين ← المضمضة والاستنشاق ← غسل الوجه ← غسل اليدين إلى المرفقين ← مسح الرأس ← غسل الرجلين إلى الكعبين ← الدعاء بعده. فرائضه: النية، وغسل الوجه، وغسل اليدين، ومسح الرأس، وغسل الرجلين، والترتيب.', link: '/guide', linkLabel: 'افتح الكتيب المتحرّك للوضوء' },
  { k: ['أصلي', 'الصلاة', 'كيف أصلي', 'صفة الصلاة', 'أكبر وأسجد'], a: 'الصلاة: استقبال القبلة والنية ← تكبير الإحرام ← قراءة الفاتحة ← الركوع ← الرفع ← السجود ← الجلسة ← السجود الثاني ← التشهد والصلاة على النبي ﷺ ← التسليم. والأركان13 عند الشافعية تجدها كاملة في الدليل.', link: '/guide', linkLabel: 'افتح الكتيب المتحرّك للصلاة' },
  { k: ['أركان الصلاة', 'واجبات الصلاة', 'أركان', 'واجبات'], a: 'أركان الصلاة13 عند الشافعية: النية، تكبير الإحرام، القيام، الفاتحة، الركوع، الاعتدال، السجدتان، الجلوس بينهما، الجلوس الأخير، التشهد، الصلاة على النبي ﷺ، التسليمة الأولى، والترتيب. وتفصيل الواجبات والسنن والمبطلات في الدليل.', link: '/guide', linkLabel: 'راجع الأركان والواجبات' },
  { k: ['نصاب', 'زكاة', 'الزكاة', 'زكات'], a: 'نصاب الزكاة: ما يساوي85 جرامًا من الذهب أو595 جرامًا من الفضة، ويجب بعد حولان الحول (سنة قمرية) بمقدار ربع العشر (2.5%) — كما في فتوى إسلام ويب262531 و304672.', link: '/fatwa', linkLabel: 'اقرأ فتاوى الزكاة' },
  { k: ['ربا', 'فوائد', 'قرض', 'بنك'], a: 'القروض الربوية بشتى أنواعها لا تجوز، والرسوم والفوائد عليها ربا محرم — كما في فتوى إسلام ويب64299 و59355. ومن أقرض بربا فلا يلزمه إلا رد رأس المال.', link: '/fatwa', linkLabel: 'اقرأ فتاوى الربا' },
  { k: ['صيام', 'رمضان', 'أصوم', 'قضاء'], a: 'قضاء صيام رمضان واجب بكل حال، ولا يجوز تأخيره لرمضان آخر إلا لعذر، ومن أخره لغير عذر أثم وعليه فدية إطعام مسكين عن كل يوم — كما في فتوى إسلام ويب122779 و295234.', link: '/fatwa', linkLabel: 'اقرأ فتاوى الصيام' },
  { k: ['دعاء الهم', 'الهم والحزن', 'مهموم'], a: 'دعاء الهمّ والحزن: «اللَّهُمَّ إِنِّي أَعُوذُ بِكَ مِنَ الْهَمِّ وَالْحَزَنِ، وَالْعَجْزِ وَالْكَسَلِ، وَالْبُخْلِ وَالْجُبْنِ، وَضَلَعِ الدَّيْنِ وَغَلَبَةِ الرِّجَالِ» — رواه أبو داود وحسّنه الألباني.', link: '/duas', linkLabel: 'تصفّح الأدعية' },
  { k: ['الاستخارة', 'أستخير'], a: 'دعاء الاستخارة: «اللَّهُمَّ إِنِّي أَسْتَخِيرُكَ بِعِلْمِكَ، وَأَسْتَقْدِرُكَ بِقُدْرَتِكَ، وَأَسْأَلُكَ مِنْ فَضْلِكَ الْعَظِيمِ...» — رواه البخاري7563.', link: '/duas', linkLabel: 'صفحة الأدعية' },
  { k: ['التسبيح', 'سبحان الله', 'سبحة'], a: '«سُبْحَانَ اللَّهِ وَبِحَمْدِهِ»100 مرة في اليوم حجّة لا يجادل عليها أحد إلا منافق — متفق عليه. وتجد عدّادها في السبحة الإلكترونية.', link: '/tasbih', linkLabel: 'افتح السبحة' },
]

const CHIPS = ['كيف أتوضأ؟', 'كيف أصلي؟', 'ما نصاب الزكاة؟', 'دعاء الهمّ', 'حديث عن الصدق', 'كم آيات الفاتحة؟']

function norm(s) {
  return (s || '')
    .replace(/[\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g, '')
    .replace(/[\u0622\u0623\u0625\u0671]/g, '\u0627')
    .replace(/\u0649/g, '\u064A').replace(/\u0629/g, '\u0647')
    .replace(/[\u0624]/g, '\u0648').replace(/[\u0626]/g, '\u064A')
}

export default function Assistant() {
  const [q, setQ] = useState('')
  const [msgs, setMsgs] = useState([])
  const [busy, setBusy] = useState(false)
  const boxRef = useRef(null)
  const storeRef = useRef({})

  useEffect(() => { if (boxRef.current) boxRef.current.scrollTop = boxRef.current.scrollHeight }, [msgs, busy])

  const ask = async (text) => {
    const question = (text ?? q).trim()
    if (!question || busy) return
    setQ('')
    setMsgs((m) => [...m, { who: 'u', text: question }])
    setBusy(true)
    try {
      const answers = await resolve(question, storeRef.current)
      setMsgs((m) => [...m, { who: 'a', items: answers }])
    } catch {
      setMsgs((m) => [...m, { who: 'a', items: [{ text: 'تعذّر البحث الآن — حاول مرة أخرى.', src: 'خطأ في البحث' }] }])
    } finally {
      setBusy(false)
    }
  }

  return (
    <div style={{ maxWidth: 760, margin: '0 auto', paddingBottom: 120 }}>
      <div style={{ display: 'flex', gap: 10, alignItems: 'center', marginBottom: 6 }}>
        <img src={`${BASE_URL}img/ask-avatar.png`} alt="" width={44} height={44}
          style={{ borderRadius: 13, boxShadow: '0 4px 14px color-mix(in srgb, var(--green) 25%, transparent)' }} />
        <h2 style={{ fontSize: 22, fontWeight: 800, margin: 0, display: 'flex', gap: 9, alignItems: 'center' }}>
          اسأل SAKINAH
        </h2>
        <span className="chip chip-gold">بحث ذكي موثّق</span>
      </div>
      <div style={{ fontSize: 13.5, color: 'var(--muted)', lineHeight: 1.9, marginBottom: 14 }}>
        يجيب من محتوى SAKINAH الموثّق فقط (المصحف، الأذكار، الأدعية، الفتاوى، الحديث) مع ذكر المصدر — لا يخترع إجابات.
      </div>

      {/* الاقتراحات */}
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 14 }}>
        {CHIPS.map((c) => (
          <button key={c} className="st-chip" onClick={() => ask(c)} disabled={busy}>{c}</button>
        ))}
      </div>

      {/* وصول سريع للأقسام */}
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 14 }}>
        {[['/prayer', '⏰ المواقيت'], ['/qibla', '🕋 القبلة'], ['/zakat', '💰 حاسبة الزكاة'], ['/adhan', '📢 الأذانات']].map(([to, label]) => (
          <Link key={to} to={to} className="st-chip" style={{ textDecoration: 'none' }}>{label}</Link>
        ))}
      </div>

      {/* المحادثة */}
      <div ref={boxRef} style={{ display: 'grid', gap: 12, minHeight: 160, maxHeight: '52vh', overflowY: 'auto', padding: 4 }}>
        {msgs.length === 0 && (
          <div className="card" style={{ padding: 22, textAlign: 'center', color: 'var(--muted)', lineHeight: 2 }}>
            ✨ اسأل عن الصلاة والوضوء والزكاة والصيام والأدعية والحديث…<br />أو اختر سؤالًا من الأزرار بالأعلى.
          </div>
        )}
        {msgs.map((m, i) => m.who === 'u' ? (
          <div key={i} style={{ alignSelf: 'flex-end', maxWidth: '85%', background: 'linear-gradient(135deg, color-mix(in srgb, var(--gold) 20%, transparent), color-mix(in srgb, var(--green) 16%, transparent))', border: '1px solid var(--border)', padding: '10px 16px', borderRadius: '16px 16px 4px 16px', fontSize: 15.5, lineHeight: 1.9 }}>
            {m.text}
          </div>
        ) : (
          <div key={i} style={{ alignSelf: 'flex-start', maxWidth: '94%', display: 'grid', gap: 10 }}>
            {m.items.map((it, n) => (
              <div key={n} className="card" style={{ padding: '14px 18px', borderInlineStart: '3px solid var(--green)' }}>
                <div style={{ fontSize: 15.5, lineHeight: 2.1 }}>{it.text}</div>
                {it.src && <div className="source-line">{it.src}</div>}
                {it.link && (
                  <Link to={it.link} className="btn btn-green" style={{ display: 'inline-flex', marginTop: 8, textDecoration: 'none' }}>
                    {it.linkLabel} ←
                  </Link>
                )}
              </div>
            ))}
          </div>
        ))}
        {busy && (
          <div style={{ alignSelf: 'flex-start' }} className="card">
            <span className="spinner" style={{ width: 18, height: 18, display: 'inline-block', verticalAlign: -3 }} /> جارٍ البحث في المحتوى الموثّق…
          </div>
        )}
      </div>

      {/* الإدخال */}
      <form onSubmit={(e) => { e.preventDefault(); ask() }} style={{ display: 'flex', gap: 8, position: 'sticky', bottom: 14, background: 'var(--bg)', paddingTop: 10 }}>
        <input className="input" style={{ flex: 1, padding: '14px 16px', fontSize: 15.5 }} value={q} onChange={(e) => setQ(e.target.value)} placeholder="اكتب سؤالك… مثل: كيف أتوضأ؟ ما نصاب الزكاة؟" />
        <button className="btn btn-gold" type="submit" disabled={busy || !q.trim()}>اسأل</button>
      </form>
    </div>
  )
}

/* ===== محرك الإجابات ===== */
async function resolve(question, store) {
  const nq = norm(question)
  const out = []

  //1) نية مباشرة
  for (const it of INTENTS) {
    if (it.k.some((k) => question.includes(k) || nq.includes(norm(k)))) {
      out.push({ text: it.a, src: 'إجابات إرشادية من الدليل وفتاوى إسلام ويب — راجع المصدر', link: it.link, linkLabel: it.linkLabel })
    }
  }

  //2) عدد آيات سورة
  const surahQ = question.match(/آيات\s+(\S+)|سورة\s+(\S+)/)
  if (/كم|عدد/.test(question) && surahQ) {
    if (!store.chapters) store.chapters = await loadJSON('chapters')
    const name = (surahQ[1] || surahQ[2] || '').replace(/[؟?.,]/g, '')
    const c = store.chapters.chapters.find((ch) => norm(ch.name) === norm(name) || norm(ch.transliteration || '') === norm(name))
    if (c) out.push({ text: `سورة ${c.name} عدد آياتها ${c.total_verses} آية، وهي ${c.type === 'meccan' ? 'مكية' : 'مدنية'} — ترتيبها في المصحف ${c.id}.`, src: 'فهرس السور — public/data/chapters.json (مُتحقَّق)', link: `/quran/${c.id}`, linkLabel: 'افتحها في المصحف' })
  }

  //3) بحث في الأذكار والأدعية
  if (!out.length || out.length < 2) {
    if (!store.azkar) store.azkar = await loadJSON('azkar').catch(() => null)
    if (!store.duas) store.duas = await loadJSON('duas').catch(() => null)
    const hits = []
    if (store.azkar) {
      for (const c of store.azkar.categories) {
        for (const it of c.items) {
          if (norm(it.text).includes(nq) || question.split(' ').some((w) => w.length > 3 && norm(it.text).includes(norm(w)))) {
            hits.push({ text: `${it.text}`, src: `${c.title} — ${it.source}` })
            if (hits.length >= 2) break
          }
        }
        if (hits.length >= 2) break
      }
    }
    if (hits.length < 2 && store.duas) {
      for (const g of store.duas.groups) {
        for (const it of g.items) {
          if (norm(it.text).includes(nq) || question.split(' ').some((w) => w.length > 3 && norm(it.text).includes(norm(w)))) {
            hits.push({ text: `${it.title}: ${it.text}`, src: it.source, link: '/duas', linkLabel: 'صفحة الأدعية' })
            if (hits.length >= 2) break
          }
        }
        if (hits.length >= 2) break
      }
    }
    out.push(...hits)
  }

  //3b) بحث في السنن النبوية
  if (out.length < 2) {
    if (!store.sunnah) store.sunnah = await loadJSON('sunnah').catch(() => null)
    if (store.sunnah) {
      const shits = []
      for (const g of store.sunnah.groups) {
        for (const it of g.items) {
          if (norm(it.text).includes(nq) || question.split(' ').some((w) => w.length > 3 && norm(it.text).includes(norm(w)))) {
            shits.push({ text: `${it.title}: ${it.text}`, src: it.source, link: '/sunnah', linkLabel: 'صفحة السنن' })
            if (shits.length >= 2) break
          }
        }
        if (shits.length >= 2) break
      }
      out.push(...shits)
    }
  }

  //4) بحث في الحديث عند طلب صريح — في كل الكتب (البخاري ومسلم أولاً ثم السنن والمسانيد)
  if (/حديث|بخاري|مسلم|ترمذي|نسائي|أبو.?داود|ابن.?ماجه|أحمد|رياض|شمائل|الأربعون|رواه/.test(question)) {
    const order = [
      [/بخاري/, 'hadith-bukhari'], [/مسلم/, 'hadith-muslim'], [/ترمذي/, 'hadith-tirmidhi'],
      [/نسائي/, 'hadith-nasai'], [/أبو.?داود/, 'hadith-abudawud'], [/ابن.?ماجه/, 'hadith-ibnmajah'],
      [/أحمد|مسند/, 'hadith-ahmed'], [/رياض/, 'hadith-riyad'], [/شمائل/, 'hadith-shamail'],
      [/نووي|الأربعون/, 'hadith-nawawi40'], [/قدس/, 'hadith-qudsi40'],
      [/الأدب المفرد|الأدب/, 'hadith-aladab'], [/بلوغ/, 'hadith-bulugh'], [/مشكاة/, 'hadith-mishkat'],
    ]
    const named = order.find(([re]) => re.test(question))
    const key = norm(question.replace(/حديث|بخاري|مسلم|ترمذي|نسائي|أبو.?داود|ابن.?ماجه|أحمد|رياض|شمائل|الأربعون|نووي|قدس|عن|في|رواه/g, '').trim())
    if (key.length >= 3) {
      const files = named ? [named[1]] : ['hadith-bukhari', 'hadith-muslim']
      for (const file of files) {
        const data = await loadJSON(file).catch(() => null)
        if (!data) continue
        const found = data.hadiths.find((h) => norm(h.t).includes(key))
        if (found) {
          const ch = data.chapters.find((c) => c.id === found.c)
          out.push({
            text: found.t.length > 420 ? found.t.slice(0, 420) + '…' : found.t,
            src: `${data.title} — ${ch?.title || ''} · حديث ${found.n} (تحميل عند الطلب)`,
            link: '/hadith', linkLabel: named ? 'افتح الكتاب' : 'افتح الصحيحين',
          })
          break
        }
      }
    }
  }

  //5) بحث في الفتاوى (96 فتوى من مصدرين موثوقين)
  if (!out.length && /فتوى|حكم|يجوز|حرام|واجب|حلال/.test(question)) {
    if (!store.fatwas) store.fatwas = await loadJSON('fatwas').catch(() => null)
    const words = question.split(' ').filter((w) => w.length > 4)
    const f = store.fatwas?.fatwas.find((x) =>
      (x.a && norm(x.a).includes(nq)) || norm(x.title).includes(nq) || (x.q && norm(x.q).includes(nq)) ||
      words.some((w) => (x.a && norm(x.a).includes(norm(w))) || norm(x.title).includes(norm(w))))
    if (f) out.push({
      text: f.a ? `${f.title} — ${f.a}` : `${f.title}. الإجابة الكاملة منشورة على المصدر الأصلي (اضغط «صفحة الفتاوى» ثم المصدر ↗).`,
      src: `${f.src || 'إسلام ويب — مركز الفتوى'} · رقم ${f.no}${f.date ? ' · ' + f.date : ''}`,
      link: '/fatwa', linkLabel: 'صفحة الفتاوى',
    })
  }

  if (!out.length) {
    out.push({ text: 'لم أجد إجابة مطابقة في المحتوى الموثّق. جرّب صياغة أقصر — مثل: «الوضوء»، «نصاب الزكاة»، «دعاء الهم»، «حديث عن الصدق».', src: 'بحث في محتوى SAKINAH فقط' })
  }
  return out.slice(0, 3)
}
