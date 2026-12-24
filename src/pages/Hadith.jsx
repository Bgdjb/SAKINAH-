import React, { useEffect, useMemo, useState } from 'react'
import { loadJSON } from '../lib/data.js'
import Icon from '../components/Icon.jsx'
import { Banner } from './Azkar.jsx'

const BOOKS = [
  { id: 'bukhari', file: 'hadith-bukhari', label: 'صحيح البخاري', badge: 'الإمام البخاري' },
  { id: 'muslim', file: 'hadith-muslim', label: 'صحيح مسلم', badge: 'الإمام مسلم' },
  { id: 'nawawi40', file: 'hadith-nawawi40', label: 'الأربعون النووية', badge: 'الإمام النووي' },
  { id: 'qudsi40', file: 'hadith-qudsi40', label: 'الأربعون القدسية', badge: 'الإمام النووي' },
  { id: 'riyad', file: 'hadith-riyad', label: 'رياض الصالحين', badge: 'الإمام النووي' },
  { id: 'shamail', file: 'hadith-shamail', label: 'الشمائل المحمدية', badge: 'الإمام الترمذي' },
  { id: 'abudawud', file: 'hadith-abudawud', label: 'سنن أبي داود', badge: 'الإمام أبو داود' },
  { id: 'tirmidhi', file: 'hadith-tirmidhi', label: 'الجامع للترمذي', badge: 'الإمام الترمذي' },
  { id: 'nasai', file: 'hadith-nasai', label: 'سنن النسائي', badge: 'الإمام النسائي' },
  { id: 'ibnmajah', file: 'hadith-ibnmajah', label: 'سنن ابن ماجه', badge: 'الإمام ابن ماجه' },
  { id: 'ahmed', file: 'hadith-ahmed', label: 'مسند الإمام أحمد', badge: 'الإمام أحمد' },
  { id: 'aladab', file: 'hadith-aladab', label: 'الأدب المفرد', badge: 'الإمام البخاري' },
  { id: 'bulugh', file: 'hadith-bulugh', label: 'بلوغ المرام', badge: 'ابن حجر العسقلاني' },
  { id: 'mishkat', file: 'hadith-mishkat', label: 'مشكاة المصابيح', badge: 'الإمام التبريزي' },
]

const cache = {}
const PAGE = 40

function normalize(s) {
  return (s || '')
    .replace(/[\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g, '')
    .replace(/[\u0622\u0623\u0625\u0671]/g, '\u0627')
    .replace(/\u0649/g, '\u064A')
    .replace(/\u0629/g, '\u0647')
    .replace(/[\u0624]/g, '\u0648')
    .replace(/[\u0626]/g, '\u064A')
}

function HadithCard({ h, chapterTitle, bookLabel, index }) {
  const [copied, setCopied] = useState(false)
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(`${h.t}\n\n(${bookLabel} — ${chapterTitle}، حديث ${h.n})`)
      setCopied(true)
      setTimeout(() => setCopied(false), 1600)
    } catch {}
  }
  return (
    <div className="card hd-item">
      <div className="hd-meta">
        <span className="chip chip-gold">{bookLabel}</span>
        <span className="hd-chapter">{chapterTitle}</span>
        <span className="hd-no">حديث {h.n}</span>
        <button className="btn btn-ghost hd-copy" onClick={copy} title="نسخ">
          {copied ? '✓ نُسخ' : '⧉ نسخ'}
        </button>
      </div>
      <div className="quran-text hd-text">{h.t}</div>
      <div className="source-line">
        من {bookLabel} — {chapterTitle} · حديث رقم {h.n} من الكتاب (إجمالي: {index})
      </div>
    </div>
  )
}

export default function Hadith() {
  const [bookId, setBookId] = useState('bukhari')
  const [data, setData] = useState(cache.bukhari || null)
  const [chapter, setChapter] = useState(null)
  const [query, setQuery] = useState('')
  const [shown, setShown] = useState(PAGE)

  const book = BOOKS.find((b) => b.id === bookId)

  useEffect(() => {
    if (cache[bookId]) { setData(cache[bookId]); return }
    setData(null)
    loadJSON(book.file)
      .then((d) => { cache[bookId] = d; setData(d) })
      .catch(() => setData({ error: true }))
  }, [bookId])

  const chapterTitle = (id) => data?.chapters.find((c) => c.id === id)?.title || ''

  const results = useMemo(() => {
    if (!data || !data.hadiths) return null
    const q = normalize(query.trim())
    if (q.length >= 2) {
      const nq = normalize(q)
      return data.hadiths.filter((h) => normalize(h.t).includes(nq) || normalize(chapterTitle(h.c)).includes(nq))
    }
    if (chapter != null) return data.hadiths.filter((h) => h.c === chapter)
    return null
  }, [data, query, chapter])

  const chapterCounts = useMemo(() => {
    if (!data) return {}
    const m = {}
    for (const h of data.hadiths) m[h.c] = (m[h.c] || 0) + 1
    return m
  }, [data])

  const reset = (fn) => { fn(); setShown(PAGE) }

  if (!data) {
    return (
      <div>
        <h2 style={{ fontSize: 22, fontWeight: 800, display: 'flex', gap: 9, alignItems: 'center' }}>
          <Icon name="hadith" /> الحديث الصحيح
        </h2>
        <div className="card" style={{ padding: 24, textAlign: 'center', color: 'var(--muted)' }}>
          <span className="spinner" style={{ width: 26, height: 26, display: 'inline-block' }} /> جارٍ تحميل الحديث…
        </div>
      </div>
    )
  }
  if (data.error) {
    return <div className="card" style={{ padding: 24, textAlign: 'center' }}>تعذّر تحميل بيانات الحديث — تأكد من الاتصال ثم أعد المحاولة.</div>
  }

  const visible = results ? results.slice(0, shown) : []

  return (
    <div>
      <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap', marginBottom: 14 }}>
        <h2 style={{ fontSize: 22, fontWeight: 800, margin: 0, display: 'flex', gap: 9, alignItems: 'center' }}>
          <Icon name="hadith" /> الحديث الصحيح
        </h2>
        <div style={{ flex: 1 }} />
        <div style={{ position: 'relative', flex: '1 1 260px', maxWidth: 430 }}>
          <input
            className="input"
            placeholder="🔍 ابحث في الحديث (نص أو كتاب)..."
            value={query}
            onChange={(e) => reset(() => setQuery(e.target.value))}
          />
        </div>
      </div>

      <Banner img="hadith-banner.jpg" title="﴿ إِنَّمَا يَتَّقُ اللَّهَ مِنْ عِبَادِهِ الْعُلَمَاءُ ﴾" sub="14 كتابًا · 45,453 حديثًا" />

      {/* اختيار الكتاب */}
      <div style={{ display: 'flex', gap: 10, marginBottom: 14, flexWrap: 'wrap' }}>
        {BOOKS.map((b) => (
          <button
            key={b.id}
            className={'btn ' + (bookId === b.id ? 'btn-gold' : '')}
            style={{ fontWeight: 800 }}
            onClick={() => reset(() => { setBookId(b.id); setChapter(null) })}
          >
            {b.label}
            {data && bookId === b.id && data.count ? ` — ${data.count.toLocaleString('ar-EG')} حديث` : ''}
          </button>
        ))}
      </div>

      {query.trim().length >= 2 ? (
        /* نتائج البحث */
        <>
          <div className="chip chip-gold" style={{ marginBottom: 10 }}>
            {results.length} نتيجة في {book.label}
          </div>
          {results.length === 0 && (
            <div className="card" style={{ padding: 24, textAlign: 'center', color: 'var(--muted)' }}>لا توجد نتائج مطابقة</div>
          )}
        </>
      ) : chapter != null ? (
        /* فصل محدد */
        <div className="chip chip-gold" style={{ marginBottom: 10 }}>
          {chapterTitle(chapter)} — {results.length} حديث
        </div>
      ) : (
        /* فهرس الكتب */
        <>
          <div className="section-title" style={{ marginTop: 0 }}>أبواب {book.label}</div>
          <div className="grid-2" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(250px, 1fr))', gap: 10 }}>
            {data.chapters.map((c) => (
              <button key={c.id} className="card hd-chap" onClick={() => reset(() => setChapter(c.id))}>
                <b>{c.title}</b>
                <span>{chapterCounts[c.id] || 0} حديث</span>
              </button>
            ))}
          </div>
        </>
      )}

      {/* القائمة */}
      {results && visible.length > 0 && (
        <div style={{ display: 'grid', gap: 12, marginTop: 6 }}>
          {visible.map((h, i) => (
            <HadithCard
              key={h.i}
              h={h}
              chapterTitle={chapterTitle(h.c)}
              bookLabel={book.label}
              index={i + 1}
            />
          ))}
        </div>
      )}

      {results && shown < results.length && (
        <div style={{ textAlign: 'center', marginTop: 14 }}>
          <button className="btn" onClick={() => setShown((n) => n + PAGE)}>
            عرض المزيد ({Math.min(PAGE, results.length - shown)} من {results.length})
          </button>
        </div>
      )}

      {(chapter != null || query.trim().length >= 2) && (
        <div style={{ marginTop: 14 }}>
          <button className="btn btn-ghost" onClick={() => reset(() => { setChapter(null); setQuery('') })}>
            <Icon name="chevR" size={15} /> رجوع للفهرس
          </button>
        </div>
      )}

      <div style={{ marginTop: 18, fontSize: 13, color: 'var(--muted)', lineHeight: 2 }}>
        📚 {book.label} كاملًا — {data.count.toLocaleString('ar-EG')} حديثًا بأسانيد متصلة، من إعداد {data.author}.
        التحميل مرة واحدة ثم يعمل بدون إنترنت.
      </div>
    </div>
  )
}
