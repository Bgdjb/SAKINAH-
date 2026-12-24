import React, { useEffect, useState } from 'react'
import { loadJSON } from '../lib/data.js'
import { useStore } from '../store.jsx'
import Icon from '../components/Icon.jsx'
import { PageHead, Banner } from './Azkar.jsx'

export default function Names() {
  const [list, setList] = useState(null)
  const [open, setOpen] = useState(null)
  const { settings, set } = useStore()
  const [search, setSearch] = useState('')

  useEffect(() => { loadJSON('asma').then((d) => setList(d.names)).catch(() => {}) }, [])

  if (!list) return <div className="skeleton" style={{ height: 500 }} />

  const filtered = search
    ? list.filter((n) => n.name.includes(search) || n.meaning.includes(search))
    : list

  const todayN = list[Math.floor(Date.now() / 86400000) % 99]

  return (
    <div>
      <Banner img="names-banner.jpg" title="﴿ وَلِلَّهِ الْأَسْمَاءُ الْحُسْنَىٰ فَادْعُوهُ بِهَا ﴾" sub="99 اسمًا مع معانيها" />
      <PageHead
        title="أسماء الله الحسنى"
        desc="تِسْعَةٌ وَتِسْعُونَ اسْمًا — مَنْ أَحْصَاهَا دَخَلَ الْجَنَّةَ (متفق عليه). اضغط أي اسم لمعناه."
        extra={<span className="chip chip-gold">اسم اليوم: {todayN.name}</span>}
      />

      <div className="card" style={{ padding: 12, marginBottom: 16 }}>
        <input className="input" placeholder="🔍 ابحث عن اسم أو معنى..." value={search} onChange={(e) => setSearch(e.target.value)} />
      </div>

      <div className="grid-3">
        {filtered.map((n) => (
          <div key={n.n} className="name-card" style={{ cursor: 'pointer' }} onClick={() => setOpen(n)}>
            <div className="n-ar">{n.name}</div>
            <div className="n-mean">{n.meaning}</div>
          </div>
        ))}
      </div>

      {open && (
        <div className="modal-back" onClick={() => setOpen(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()} style={{ textAlign: 'center' }}>
            <div style={{ fontSize: 42, fontFamily: 'var(--font-quran)', color: 'var(--gold)', fontWeight: 800, margin: '6px 0' }}>
              {open.name}
            </div>
            <div style={{ fontSize: 13, color: 'var(--muted)', fontWeight: 700, marginBottom: 14 }}>الاسم رقم {open.n}</div>
            <div style={{ fontSize: 18, lineHeight: 2 }}>{open.meaning}</div>
            <div style={{ display: 'flex', gap: 8, justifyContent: 'center', marginTop: 20 }}>
              <button className="btn" onClick={() => {
                const idx = list.indexOf(open)
                setOpen(list[(idx + 1) % list.length])
              }}>الاسم التالي <Icon name="chevL" size={15} /></button>
              <button className="btn btn-green" onClick={() => setOpen(null)}>إغلاق</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
