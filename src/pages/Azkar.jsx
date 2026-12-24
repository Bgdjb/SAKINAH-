import React, { useEffect, useState } from 'react'
import { loadJSON, BASE_URL } from '../lib/data.js'
import { playAyah, speak, stopVoice, parseAyah, RECITERS, DEFAULT_RECITER } from '../lib/voice.js'
import Icon from '../components/Icon.jsx'

const CAT_COLORS = ['', 'green', 'gold', 'blue']

/* شعار زخرفي مرسوم بالذكاء الاصطناعي — لا صور حقيقية */
export function Banner({ img, title, sub }) {
  return (
    <div style={{ height: 130, borderRadius: 16, overflow: 'hidden', marginBottom: 16, position: 'relative',
      backgroundImage: `url(${BASE_URL}img/${img})`, backgroundSize: 'cover', backgroundPosition: 'center' }}>
      <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(to left, color-mix(in srgb, var(--green) 15%, transparent), color-mix(in srgb, var(--green) 72%, transparent))' }} />
      <b style={{ position: 'absolute', insetInlineStart: 18, bottom: 14, color: '#fff', fontSize: 18, textShadow: '0 2px 8px color-mix(in srgb, var(--green) 50%, transparent)' }}>
        {title}
      </b>
      {sub && (
        <span style={{ position: 'absolute', insetInlineStart: 18, top: 12, color: 'color-mix(in srgb, var(--green) 85%, transparent)', fontSize: 12.5, fontWeight: 700 }}>
          {sub}
        </span>
      )}
    </div>
  )
}

function Item({ item, color, reciter, summary }) {
  const [count, setCount] = useState(0)
  const [pop, setPop] = useState(false)
  const [listen, setListen] = useState(false)
  const [mode, setMode] = useState('full') // full | brief

  const doListen = async () => {
    if (listen) { stopVoice(); setListen(false); return }
    setListen(true)
    const ref = parseAyah(item.source)
    const done = () => setListen(false)
    if (ref) {
      await playAyah(ref.s, ref.a, reciter, {
        onEnd: done,
        onError: () => speak(item.text, { onEnd: done, onError: done }),
      })
    } else {
      speak(item.text, { onEnd: done, onError: done })
    }
  }

  const brief = item.virtue || item.note || summary || ''
  const target = item.count || 1
  const done = count >= target

  const tap = () => {
    if (done) { setCount(0); setPop(false); return }
    const next = count + 1
    setCount(next)
    setPop(false)
    // retrigger the pop animation on every tap
    requestAnimationFrame(() => requestAnimationFrame(() => setPop(true)))
    if (typeof navigator !== 'undefined' && navigator.vibrate) {
      try { navigator.vibrate(next >= target ? [30, 40, 30] : 15) } catch {}
    }
  }

  const R = 33
  const C = 2 * Math.PI * R
  const progress = Math.min(count / target, 1)

  return (
    <div className={'card ' + (done ? 'card-green' : color === 'gold' ? 'card-gold' : '')} style={{ padding: '18px 20px' }}>
      <div style={{ display: 'flex', gap: 8, marginBottom: 10, flexWrap: 'wrap' }}>
        <button className="btn" style={{ padding: '6px 13px', fontSize: 13 }} onClick={doListen}>
          {listen ? '■ إيقاف' : '🔊 استماع'}
        </button>
        <button className="btn btn-ghost" style={{ padding: '6px 13px', fontSize: 13 }}
          onClick={() => setMode(mode === 'full' ? 'brief' : 'full')}>
          {mode === 'full' ? '⚡ عرض الخلاصة' : '📜 عرض النص الكامل'}
        </button>
      </div>
      {mode === 'full' ? (
        <div className="quran-text" style={{ fontSize: 20, lineHeight: 2.3, textAlign: 'justify' }}>{item.text}</div>
      ) : (
        <div style={{ fontSize: 15.5, lineHeight: 2.1 }}>
          {brief ? (
            <><b style={{ color: 'var(--green)' }}>الخلاصة:</b> {brief}</>
          ) : (
            <span style={{ color: 'var(--muted)' }}>لا توجد خلاصة مختصرة لهذا الذكر — النص الكامل هو الأثر المأثور، ومصدره مذكور أدناه.</span>
          )}
        </div>
      )}
      <div className="dz-wrap">
        <button
          className={'dz-ring' + (done ? ' done' : '') + (pop ? ' pop' : '')}
          onClick={tap}
          title={done ? 'اضغط للتصفير' : 'اضغط للعدّ'}
          aria-label={`تكرار ${count} من ${target}`}
        >
          <svg viewBox="0 0 76 76">
            <circle className="dz-bg" cx="38" cy="38" r={R} />
            <circle
              className="dz-fg"
              cx="38" cy="38" r={R}
              strokeDasharray={C}
              strokeDashoffset={C * (1 - progress)}
            />
          </svg>
          <span className="dz-label">
            {done ? <b>✓</b> : <b>{count}</b>}
            {done ? <span>تم!</span> : <span>من {target}</span>}
          </span>
        </button>
        <div className="dz-hint">
          {done ? (
            <><b>أتممت التكرار ✓</b><br />تقبل الله — اضغط الدائرة للبدء من جديد</>
          ) : (
            <>اضغط الدائرة <b>{target - count}</b> {target - count === 1 ? 'مرة' : 'مرات'} متبقية<br />التكرار المطلوب: <b>{target}</b></>
          )}
          {target > 1 && count > 0 && !done && (
            <><br /><button className="dz-reset" onClick={() => setCount(0)}>تصفير</button></>
          )}
        </div>
      </div>
      {item.virtue && (
        <div style={{ marginTop: 10, fontSize: 13.5, color: 'var(--muted)', lineHeight: 2 }}>
          <Icon name="star" size={14} style={{ color: 'var(--gold)', verticalAlign: -2 }} /> {item.virtue}
        </div>
      )}
      <div className="source-line">{item.source}</div>
    </div>
  )
}

export default function Azkar() {
  const [data, setData] = useState(null)
  const [cat, setCat] = useState(null)
  const [showAll, setShowAll] = useState(false)
  const [search, setSearch] = useState('')
  const [reciter, setReciter] = useState(DEFAULT_RECITER)

  useEffect(() => { loadJSON('azkar').then(setData).catch(() => {}) }, [])
  useEffect(() => () => stopVoice(), [])

  const allItems = data ? data.categories.flatMap((c) => c.items.map((i) => ({ ...i, cat: c.title }))) : []
  const filtered = search
    ? allItems.filter((i) => i.text.includes(search) || (i.virtue || '').includes(search))
    : []

  if (!data) return <div className="skeleton" style={{ height: 500 }} />

  if (showAll || filtered.length > 0) {
    const items = filtered.length > 0 ? filtered : allItems
    return (
      <div>
        <PageHead title="الأذكار" desc={data.note} onBack={search || showAll ? () => { setShowAll(false); setSearch('') } : null}
          extra={<ReciterPick reciter={reciter} setReciter={setReciter} />} />
        <div className="card" style={{ padding: 12, marginBottom: 14 }}>
          <input className="input" placeholder="🔍 ابحث في جميع الأذكار..." value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        {search && filtered.length === 0 && (
          <div className="card" style={{ padding: 20, textAlign: 'center', color: 'var(--muted)' }}>لا توجد نتائج</div>
        )}
        <div style={{ display: 'grid', gap: 12 }}>
          {items.map((it, i) => (
            <div key={i}>
              <div className="chip chip-gold" style={{ marginBottom: 8 }}>{it.cat}</div>
              <Item item={it} reciter={reciter} summary={it.cat} />
            </div>
          ))}
        </div>
      </div>
    )
  }

  const active = cat ? data.categories.find((c) => c.id === cat) : null
  if (active) {
    return (
      <div>
        <PageHead title={active.title} desc={active.desc} onBack={() => setCat(null)}
          extra={<ReciterPick reciter={reciter} setReciter={setReciter} />} />
        <div style={{ display: 'grid', gap: 12 }}>
          {active.items.map((it, i) => <Item key={i} item={it} reciter={reciter} summary={active.desc} />)}
        </div>
        <div className="card" style={{ marginTop: 16, padding: 14, textAlign: 'center', fontSize: 13, color: 'var(--muted)' }}>
          مجموع تكرارات هذه الأذكار: <b style={{ color: 'var(--gold)' }}>
            {active.items.reduce((s, i) => s + (i.count || 1), 0)} مرة
          </b>
        </div>
      </div>
    )
  }

  return (
    <div>
      <Banner img="azkar-banner.jpg" title="﴿ وَاذْكُر رَّبَّكَ كَثِيرًا ﴾" sub="22 فئة · 121 ذكرًا بمصادرها" />
      <PageHead title="الأذكار" desc={data.note} extra={<ReciterPick reciter={reciter} setReciter={setReciter} />} />
      <div className="grid-3">
        {data.categories.map((c, i) => (
          <div key={c.id} className="tile" style={{ cursor: 'pointer' }} onClick={() => setCat(c.id)}>
            <div className={'tile-ico ' + CAT_COLORS[i % CAT_COLORS.length]}><Icon name="azkar" /></div>
            <b style={{ fontSize: 15 }}>{c.title}</b>
            <span style={{ fontSize: 12, color: 'var(--muted)' }}>{c.items.length} ذكرًا · {c.desc}</span>
          </div>
        ))}
        <div className="tile" style={{ cursor: 'pointer', borderStyle: 'dashed' }} onClick={() => setShowAll(true)}>
          <div className="tile-ico"><Icon name="search" /></div>
          <b style={{ fontSize: 15 }}>كل الأذكار</b>
          <span style={{ fontSize: 12, color: 'var(--muted)' }}>عرض الكل مع البحث</span>
        </div>
      </div>
    </div>
  )
}

export function ReciterPick({ reciter, setReciter }) {
  return (
    <label style={{ display: 'flex', gap: 7, alignItems: 'center', fontSize: 13, fontWeight: 700, color: 'var(--muted)' }}>
      🔊 القارئ
      <select className="input" style={{ padding: '7px 10px', fontSize: 13, width: 190 }}
        value={reciter} onChange={(e) => setReciter(e.target.value)}>
        {RECITERS.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
      </select>
    </label>
  )
}

export function PageHead({ title, desc, onBack, extra }) {
  return (
    <div style={{ marginBottom: 18 }}>
      <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
        {onBack && (
          <button className="btn" onClick={onBack} style={{ padding: '9px 13px' }}>
            <Icon name="chevR" size={16} />
          </button>
        )}
        <h2 style={{ fontSize: 22, fontWeight: 800, margin: 0 }}>{title}</h2>
        <div style={{ flex: 1 }} />
        {extra}
      </div>
      {desc && <div style={{ color: 'var(--muted)', fontSize: 13.5, marginTop: 7, lineHeight: 1.9, fontWeight: 600 }}>{desc}</div>}
    </div>
  )
}
