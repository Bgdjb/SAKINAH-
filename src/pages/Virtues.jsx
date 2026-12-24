import React, { useEffect, useState } from 'react'
import { loadJSON } from '../lib/data.js'
import Icon from '../components/Icon.jsx'
import { PageHead } from './Azkar.jsx'
import { BASE_URL } from '../lib/data.js'

const TYPE_LABEL = { hadith: 'حديث شريف', quran: 'آية قرآنية' }

export default function Virtues() {
  const [data, setData] = useState(null)
  const [filter, setFilter] = useState('all')
  const [search, setSearch] = useState('')

  useEffect(() => { loadJSON('virtues').then(setData).catch(() => {}) }, [])

  if (!data) return <div className="skeleton" style={{ height: 500 }} />

  const cards = data.cards.filter((c) => {
    if (filter !== 'all' && c.type !== filter) return false
    if (search && !(c.title.includes(search) || c.text.includes(search) || (c.source || '').includes(search))) return false
    return true
  })

  return (
    <div>
      <div style={{ height: 130, borderRadius: 16, overflow: 'hidden', marginBottom: 16, position: 'relative',
        backgroundImage: `url(${BASE_URL}img/knowledge.jpg)`, backgroundSize: 'cover', backgroundPosition: 'center' }}>
        <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(to left, color-mix(in srgb, var(--green) 15%, transparent), color-mix(in srgb, var(--green) 72%, transparent))' }} />
        <b style={{ position: 'absolute', insetInlineStart: 18, bottom: 14, color: '#fff', fontSize: 18, textShadow: '0 2px 8px color-mix(in srgb, var(--green) 50%, transparent)' }}>
          📚 علمٌ موثّق بمصادرِه
        </b>
      </div>
      <PageHead title="الفضائل والأحاديث" desc={data.note} />

      <div className="filter-tabs" style={{ marginBottom: 18 }}>
        {[['all', 'الكل'], ['hadith', 'أحاديث'], ['quran', 'آيات قرآنية']].map(([v, l]) => (
          <button key={v} className={'filter-tab' + (filter === v ? ' active' : '')} onClick={() => setFilter(v)}>{l}</button>
        ))}
        <div style={{ flex: 1, minWidth: 160 }}>
          <input className="input" style={{ padding: '9px 13px' }} placeholder="🔍 بحث..."
            value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
      </div>

      <div className="grid-2">
        {cards.map((c, i) => (
          <div key={i} className="card" style={{ padding: '20px 24px', display: 'flex', flexDirection: 'column' }}>
            <div style={{ display: 'flex', gap: 10, alignItems: 'center', marginBottom: 10 }}>
              <span className={'chip ' + (c.type === 'quran' ? 'chip-gold' : 'chip-green')}>
                <Icon name={c.type === 'quran' ? 'quran' : 'shield'} size={13} /> {TYPE_LABEL[c.type]}
              </span>
            </div>
            <b style={{ fontSize: 16, color: 'var(--green)', marginBottom: 8 }}>{c.title}</b>
            <div className="quote" style={{ fontSize: 17.5, lineHeight: 2.15, flex: 1 }}>{c.text}</div>
            <div className="source-line" style={{ marginTop: 10 }}>
              {c.type === 'quran' ? 'القرآن الكريم' : 'مصدر الخبر:'} {c.source}{c.ref ? ` — ${c.ref}` : ''}
            </div>
          </div>
        ))}
      </div>
      {cards.length === 0 && <div className="card" style={{ padding: 24, textAlign: 'center', color: 'var(--muted)' }}>لا توجد نتائج</div>}
    </div>
  )
}
