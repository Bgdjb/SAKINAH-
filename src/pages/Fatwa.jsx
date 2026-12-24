import React, { useEffect, useMemo, useState } from 'react'
import { loadJSON } from '../lib/data.js'
import Icon from '../components/Icon.jsx'
import { Banner } from './Azkar.jsx'

export default function Fatwa() {
  const [data, setData] = useState(null)
  const [topic, setTopic] = useState('الكل')
  const [query, setQuery] = useState('')
  const [open, setOpen] = useState(null)

  useEffect(() => { loadJSON('fatwas').then(setData).catch(() => setData({ error: true })) }, [])

  const topics = useMemo(() => {
    if (!data?.fatwas) return []
    return ['الكل', ...Array.from(new Set(data.fatwas.map((f) => f.topic)))]
  }, [data])

  const list = useMemo(() => {
    if (!data?.fatwas) return []
    const q = query.trim()
    return data.fatwas.filter((f) =>
      (topic === 'الكل' || f.topic === topic) &&
      (!q || f.title.includes(q) || f.q.includes(q) || f.a.includes(q) || f.no.includes(q)),
    )
  }, [data, topic, query])

  if (!data) return <div className="skeleton" style={{ height: 500 }} />
  if (data.error) return <div className="card" style={{ padding: 24, textAlign: 'center' }}>تعذّر تحميل الفتاوى.</div>

  return (
    <div>
      <Banner img="fatwa-banner.jpg" title="﴿ فَاسْأَلُوا أَهْلَ الذِّكْرِ إِن كُنتُمْ لَا تَعْلَمُونَ ﴾" sub="96 فتوى بأرقامها ومراجعها" />
      <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap', marginBottom: 6 }}>
        <h2 style={{ fontSize: 22, fontWeight: 800, margin: 0, display: 'flex', gap: 9, alignItems: 'center' }}>
          <Icon name="fatwa" /> الفتاوى
        </h2>
        <div style={{ flex: 1 }} />
        <div style={{ position: 'relative', flex: '1 1 260px', maxWidth: 430 }}>
          <input className="input" placeholder="🔍 ابحث في الفتاوى..." value={query} onChange={(e) => setQuery(e.target.value)} />
        </div>
      </div>

      <div style={{ fontSize: 13.5, color: 'var(--muted)', lineHeight: 2, marginBottom: 12 }}>
        {data.note}
      </div>

      <div className="grid-4" style={{ marginBottom: 16 }}>
        {topics.map((t, i) => {
          const ic = t === 'الكل' ? 'grid' : t.includes('صلاة') ? 'pray' : t.includes('صيام') ? 'moon'
            : t.includes('زكاة') ? 'zakat' : t.includes('ربا') ? 'percent' : 'fatwa'
          const n = t === 'الكل' ? data.fatwas.length : data.fatwas.filter((f) => f.topic === t).length
          const on = topic === t
          return (
            <button key={t} className="tile tile-anim" style={{ animationDelay: `${i * 0.05}s`, cursor: 'pointer',
              borderColor: on ? 'var(--gold)' : undefined, background: on ? 'linear-gradient(135deg, color-mix(in srgb, var(--gold) 18%, transparent), color-mix(in srgb, var(--green) 12%, transparent))' : undefined }}
              onClick={() => setTopic(t)}>
              <div className={'tile-ico ' + (on ? 'gold' : '')}><Icon name={ic} /></div>
              <b style={{ fontSize: 14 }}>{t}</b>
              <span style={{ fontSize: 12, color: 'var(--muted)' }}>{n} فتوى</span>
            </button>
          )
        })}
      </div>

      {list.length === 0 && (
        <div className="card" style={{ padding: 24, textAlign: 'center', color: 'var(--muted)' }}>لا توجد نتائج</div>
      )}

      <div style={{ display: 'grid', gap: 12 }}>
        {list.map((f) => {
          const isOpen = open === f.no
          return (
            <div key={f.no} className={'card ' + (isOpen ? 'card-gold' : '')} style={{ padding: '16px 20px' }}>
              <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap', marginBottom: 8 }}>
                <span className="chip chip-gold">{f.topic}</span>
                <b style={{ fontSize: 15.5, flex: '1 1 220px' }}>{f.title}</b>
                <span className="hd-no">فتوى {f.no}</span>
              </div>

              {f.q && (
                <div style={{ background: 'var(--surface-2)', borderRadius: 10, padding: '10px 14px', fontSize: 14.5, lineHeight: 2, color: 'var(--muted)' }}>
                  <b style={{ color: 'var(--gold)' }}>السؤال: </b>{f.q}
                </div>
              )}

              {isOpen && f.a && (
                <div style={{ marginTop: 10, fontSize: 15.5, lineHeight: 2.15 }}>
                  <b style={{ color: 'var(--green)' }}>الجواب: </b>{f.a}
                </div>
              )}
              {isOpen && !f.a && (
                <div style={{ marginTop: 10, fontSize: 14, lineHeight: 2, color: 'var(--muted)' }}>
                  الإجابة الكاملة منشورة على المصدر الأصلي — اضغط «المصدر ↗» أدناه لقراءتها من الموقع الموثّق.
                </div>
              )}

              <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginTop: 10, flexWrap: 'wrap' }}>
                <button className="btn btn-ghost" style={{ padding: '6px 14px', fontSize: 13 }} onClick={() => setOpen(isOpen ? null : f.no)}>
                  {isOpen ? 'إخفاء ▴' : (f.a ? 'عرض الجواب ▾' : 'التفاصيل ▾')}
                </button>
                <div className="source-line" style={{ margin: 0, flex: 1 }}>
                  {f.src || 'إسلام ويب — مركز الفتوى'} · رقم {f.no}{f.date ? ` · ${f.date}` : ''}
                </div>
                <a className="btn btn-ghost" style={{ padding: '6px 12px', fontSize: 12.5, textDecoration: 'none' }}
                   href={f.url} target="_blank" rel="noopener noreferrer">
                  المصدر ↗
                </a>
              </div>
            </div>
          )
        })}
      </div>

      <div style={{ marginTop: 18, fontSize: 13, color: 'var(--muted)', lineHeight: 2 }}>
        📚 {data.fatwas.length} فتوى في {topics.length} أبواب — من مركز الفتوى بإسلام ويب ومن الإسلام سؤال وجواب،
        كل فتوى برقمها ورابطها للمراجعة الأصلية، وتعمل بدون إنترنت بعد فتح الصفحة أولًا.
      </div>
    </div>
  )
}
