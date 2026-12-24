import React, { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { usePrayer } from '../prayer-context.jsx'
import { useStore } from '../store.jsx'
import { loadJSON, getQuran, BASE_URL } from '../lib/data.js'
import Icon from '../components/Icon.jsx'
import AdSlot from '../components/AdSlot.jsx'

const SECTIONS = [
  {
    title: 'العبادات', tiles: [
      { to: '/prayer', icon: 'clock', label: 'مواقيت الصلاة', desc: 'مع العدّاد التنازلي', cls: '' },
      { to: '/adhan', icon: 'adhan', label: 'الأذانات', desc: '٥١ أذانًا — أغلبها بدون إنترنت', cls: 'green' },
      { to: '/qibla', icon: 'qibla', label: 'اتجاه القبلة', desc: 'بوصلة دقيقة', cls: '' },
      { to: '/mosques', icon: 'mosque', label: 'أقرب المساجد', desc: 'خريطة ومسافة حولك', cls: 'green' },
      { to: '/tasbih', icon: 'beads', label: 'السبحة', desc: 'عدّاد ذكي', cls: '' },
      { to: '/zakat', icon: 'zakat', label: 'حاسبة الزكاة', desc: 'النصاب وال٢٫٥٪', cls: 'green' },
      { to: '/guide', icon: 'guide', label: 'دليل العبادة', desc: 'وضوء وصلاة بخطوات متحركة', cls: 'green' },
      { to: '/sunnah', icon: 'pray', label: 'السنن النبوية', desc: '28 سنن مأثورة بالدليل', cls: '' },
    ],
  },
  {
    title: 'القرآن والذكر', tiles: [
      { to: '/quran', icon: 'quran', label: 'المصحف الشريف', desc: 'بشكله وتشكيله و٤٠ قارئًا', cls: '' },
      { to: '/azkar', icon: 'azkar', label: 'الأذكار', desc: 'صباح ومساء وصلاة...', cls: 'green' },
      { to: '/duas', icon: 'duas', label: 'الأدعية', desc: 'قرآنية ونبوية بالدليل', cls: '' },
    ],
  },
  {
    title: 'المعرفة والتوثيق', tiles: [
      { to: '/names', icon: 'crown', label: 'أسماء الله الحسنى', desc: '٩٩ اسمًا مع معانيها', cls: 'green' },
      { to: '/virtues', icon: 'shield', label: 'الفضائل والأحاديث', desc: 'أحاديث صحيحة مخرّجة', cls: '' },
      { to: '/hadith', icon: 'hadith', label: 'الحديث الصحيح', desc: '14 كتب كاملة: البخاري ومسلم والسنن', cls: 'green' },
      { to: '/fatwa', icon: 'fatwa', label: 'الفتاوى', desc: 'مختارات موثّقة بأرقامها', cls: '' },
      { to: '/assistant', icon: 'spark', label: 'اسأل سكينة', desc: 'بحث ذكي في المحتوى الموثّق', cls: 'green' },
    ],
  },
  {
    title: 'استكشف', tiles: [
      { to: '/tour360', icon: 'camera', label: 'جولات٣٦٠', desc: 'الحرم المكي والمدني', cls: '' },
      { to: '/download', icon: 'download', label: 'مركز التحميل', desc: 'احفظ المحتوى على جهازك', cls: 'green' },
      { to: '/game', icon: 'game', label: 'رحلة النور', desc: 'لعبة تعليمية: تعلّم واكتشف', cls: '' },
      { to: '/watch', icon: 'clock', label: 'ساعة الصلاة', desc: 'لوحة للساعة الذكية', cls: 'green' },
    ],
  },
]

function dayIndex() {
  const d = new Date()
  return Math.floor((d - new Date(d.getFullYear(), 0, 0)) / 86400000)
}

export default function Home() {
  const prayer = usePrayer()
  const { settings } = useStore()
  const nav = useNavigate()
  const [daily, setDaily] = useState(null)
  const [tafsir, setTafsir] = useState(null)
  const [showTafsir, setShowTafsir] = useState(false)
  const [virtue, setVirtue] = useState(null)
  const [chapters, setChapters] = useState(null)
  const [tick, setTick] = useState(0)

  useEffect(() => {
    const id = setInterval(() => setTick((t) => t + 1), 1000)
    return () => clearInterval(id)
  }, [])

  useEffect(() => {
    let alive = true
    ;(async () => {
      try {
        const { quran, chapters: chs } = await getQuran()
        if (alive) setChapters(chs)
        const i = dayIndex()
        const s = (i % 114) + 1
        const ayas = quran[String(s)]
        const a = ayas[(i * 7) % ayas.length]
        const meta = chs[s - 1]
        if (alive) setDaily({ ...a, surahName: meta.name })
        const v = await loadJSON('virtues')
        if (alive) setVirtue(v.cards[i % v.cards.length])
      } catch {}
    })()
    return () => { alive = false }
  }, [])

  const openTafsir = async () => {
    if (!daily) return
    if (!tafsir) {
      try { setTafsir(await loadJSON('tafsir')) } catch { return }
    }
    setShowTafsir((v) => !v)
  }

  const goAyah = () => {
    if (daily) nav(`/quran/${daily.chapter}?ayah=${daily.verse}`)
  }

  const hijri = prayer.hijri
  const greg = new Intl.DateTimeFormat('ar-EG', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(new Date())

  return (
    <div>
      {/* header line */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10, marginBottom: 16 }}>
        <div>
          <div style={{ fontWeight: 800, fontSize: 15 }}>{greg}</div>
          <div style={{ color: 'var(--gold)', fontWeight: 700, fontSize: 14 }}>
            {hijri ? `${hijri.day} ${hijri.month.ar} ${hijri.year} هـ` : '…'}
          </div>
        </div>
        <Link to="/settings" className="chip chip-gold" style={{ textDecoration: 'none' }}>
          <Icon name="pin" size={14} /> {settings.city}, {settings.country}
        </Link>
      </div>

      {/* next prayer hero */}
      <div className="hero">
        <div className="hero-art" style={{ backgroundImage: `url(${BASE_URL}img/hero-home.jpg)` }} aria-hidden />
        <div style={{ position: 'relative', zIndex: 1, display: 'flex', flexWrap: 'wrap', gap: 20, alignItems: 'center', justifyContent: 'space-between' }}>
          <div>
            <div style={{ color: 'var(--muted)', fontWeight: 700, fontSize: 14, marginBottom: 6 }}>
              {prayer.loading ? 'جارٍ حساب المواقيت…' : prayer.next?.tomorrow ? 'الصلاة القادمة (غدًا)' : 'الصلاة القادمة'}
            </div>
            <div style={{ fontSize: 34, fontWeight: 800, color: 'var(--text)' }}>
              {prayer.next ? prayer.next.ar : '—'}
              {prayer.times && (
                <span style={{ fontSize: 20, color: 'var(--gold)', marginRight: 12, fontVariantNumeric: 'tabular-nums' }}>
                  {prayer.times[prayer.next?.key]}
                </span>
              )}
            </div>
            <div style={{ color: 'var(--muted)', fontSize: 13.5, marginTop: 6 }}>
              {prayer.prev && prayer.times ? `أُدِّيت ${prayer.prev.ar} على ${prayer.times[prayer.prev.key]}` : '…'}
            </div>
          </div>
          <div style={{ textAlign: 'center' }}>
            <div className="countdown-num">{prayer.loading ? '--:--:--' : prayer.countdown}</div>
            <div style={{ color: 'var(--muted)', fontSize: 13, fontWeight: 700 }}>متبقٍ على الأذان</div>
          </div>
          <Link to="/prayer" className="btn btn-gold" style={{ textDecoration: 'none' }}>
            كل المواقيت <Icon name="chevL" size={16} />
          </Link>
        </div>
        {prayer.error && (
          <div style={{ position: 'relative', zIndex: 1, marginTop: 14, fontSize: 13, color: 'var(--danger)', fontWeight: 700 }}>
            تعذّر جلب المواقيت ({prayer.error}) —{' '}
            <button className="btn btn-ghost" style={{ padding: '2px 8px', fontSize: 12.5, color: 'var(--gold)' }} onClick={prayer.refresh}>إعادة المحاولة</button>
          </div>
        )}
      </div>

      {/* continue reading */}
      {settings.lastRead && (
        <>
          <div className="section-title">أكمل من حيث توقفت</div>
          <div className="card" style={{ padding: '16px 20px', display: 'flex', gap: 14, alignItems: 'center', flexWrap: 'wrap' }}>
            <div style={{ flex: 1, minWidth: 200 }}>
              <b style={{ fontSize: 15.5 }}>
                📖 سورة {chapters ? chapters[settings.lastRead.s - 1]?.name : '…'} — الآية {settings.lastRead.a}
              </b>
              <div style={{ fontSize: 12.5, color: 'var(--muted)', fontWeight: 600, marginTop: 4 }}>
                آخر موضع قراءة محفوظ تلقائيًا على جهازك
              </div>
            </div>
            <Link to={`/quran/${settings.lastRead.s}?ayah=${settings.lastRead.a}`} className="btn btn-gold" style={{ textDecoration: 'none' }}>
              متابعة القراءة <Icon name="chevL" size={16} />
            </Link>
          </div>
        </>
      )}

      {/* quick tiles — مجمّعة بالأقسام */}
      {SECTIONS.map((sec, si) => (
        <div key={sec.title}>
          <div className="section-title">{sec.title}</div>
          <div className="grid-4" style={{ marginBottom: 6 }}>
            {sec.tiles.map((t, i) => (
              <Link key={t.to} to={t.to} className="tile tile-anim" style={{ animationDelay: `${(i * 0.05 + si * 0.08).toFixed(2)}s` }}>
                <div className={'tile-ico ' + t.cls}><Icon name={t.icon} /></div>
                <b style={{ fontSize: 14.5 }}>{t.label}</b>
                <span style={{ fontSize: 12, color: 'var(--muted)' }}>{t.desc}</span>
              </Link>
            ))}
          </div>
        </div>
      ))}

      {/* daily ayah */}
      <div className="section-title">آية اليوم</div>
      <div className="card card-gold" style={{ padding: '22px 24px' }}>
        {daily ? (
          <>
            <div className="quran-text" style={{ fontSize: 'clamp(20px,4vw,26px)', lineHeight: 2.2, textAlign: 'justify' }}>
              {daily.text}
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 14, alignItems: 'center' }}>
              <span className="chip chip-gold">سورة {daily.surahName} — الآية {daily.verse}</span>
              <button className="btn" style={{ padding: '7px 14px', fontSize: 13 }} onClick={goAyah}>
                <Icon name="quran" size={15} /> فتح في المصحف
              </button>
              <button className="btn" style={{ padding: '7px 14px', fontSize: 13 }} onClick={openTafsir}>
                <Icon name="tafsir" size={15} /> التفسير الميسر
              </button>
            </div>
            {showTafsir && tafsir && (
              <div className="tafsir-panel" style={{ marginTop: 12 }}>
                <div className="t-head"><Icon name="tafsir" size={15} /> التفسير الميسر (مجمع الملك فهد)</div>
                {tafsir[`${daily.chapter}:${daily.verse}`] || '—'}
              </div>
            )}
          </>
        ) : (
          <div className="skeleton" style={{ height: 80 }} />
        )}
      </div>

      {/* virtue of the day */}
      <div className="section-title">فضل اليوم</div>
      {virtue && (
        <div className="card" style={{ padding: '20px 24px' }}>
          <b style={{ color: 'var(--green)', fontSize: 15 }}>{virtue.title}</b>
          <div className="quote" style={{ fontSize: 18, lineHeight: 2.1, margin: '10px 0' }}>{virtue.text}</div>
          <div className="source-line">{virtue.source}{virtue.ref ? ` — ${virtue.ref}` : ''}</div>
          <Link to="/virtues" className="btn" style={{ marginTop: 14, textDecoration: 'none', fontSize: 13, padding: '8px 16px' }}>
            كل الفضائل <Icon name="chevL" size={15} />
          </Link>
        </div>
      )}

      <AdSlot />
    </div>
  )
}
