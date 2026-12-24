import React, { useEffect, useState } from 'react'
import { loadJSON } from '../lib/data.js'
import Icon from '../components/Icon.jsx'
import { PageHead, Banner } from './Azkar.jsx'
import { speak, stopVoice } from '../lib/voice.js'

/* السنن النبوية ﷺ — مختارات بمصادرها، مع استماع صوتي لكل سنّة. */

export default function Sunnah() {
  const [data, setData] = useState(null)
  const [search, setSearch] = useState('')
  const [playingKey, setPlayingKey] = useState(null)

  useEffect(() => { loadJSON('sunnah').then(setData).catch(() => {}) }, [])
  useEffect(() => () => stopVoice(), [])

  const listen = async (key, text) => {
    if (playingKey === key) { stopVoice(); setPlayingKey(null); return }
    stopVoice()
    setPlayingKey(key)
    speak(text, { onEnd: () => setPlayingKey(null), onError: () => setPlayingKey(null) })
  }

  if (!data) return <div className="skeleton" style={{ height: 500 }} />

  const match = (i) =>
    !search || i.text.includes(search) || i.title.includes(search) || (i.source || '').includes(search)

  const total = data.groups.reduce((s, g) => s + g.items.filter(match).length, 0)

  return (
    <div>
      <Banner img="sunnah-banner.jpg" title="﴿ وَمَا آتَاكُمُ الرَّسُولُ فَخُذُوهُ ﴾" sub={`${data.groups.reduce((s, g) => s + g.items.length, 0)} سنن مأثورة بمصادرها`} />
      <PageHead title="السنن النبوية" desc={data.note} />
      <div className="card" style={{ padding: 12, marginBottom: 16 }}>
        <input className="input" placeholder="🔍 ابحث في السنن النبوية..." value={search} onChange={(e) => setSearch(e.target.value)} />
      </div>
      {search && total === 0 && (
        <div className="card" style={{ padding: 20, textAlign: 'center', color: 'var(--muted)' }}>لا توجد نتائج</div>
      )}

      {data.groups.map((g) => {
        const items = g.items.filter(match)
        if (items.length === 0) return null
        return (
          <div key={g.id} style={{ marginBottom: 26 }}>
            <div className="section-title">
              {g.icon && <Icon name={g.icon} size={17} style={{ color: 'var(--gold)', verticalAlign: -3 }} />} {g.title}
              <span style={{ color: 'var(--muted)', fontSize: 13, fontWeight: 700, marginRight: 8 }}>{g.desc}</span>
            </div>
            <div style={{ display: 'grid', gap: 12 }}>
              {items.map((it, i) => (
                <div key={i} className="card" style={{ padding: '20px 24px' }}>
                  <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
                    <b style={{ color: 'var(--green)', fontSize: 15, flex: 1 }}>{it.title}</b>
                    <button className="btn" style={{ padding: '6px 13px', fontSize: 13 }}
                      onClick={() => listen(`${g.id}-${i}`, it.text)}>
                      {playingKey === `${g.id}-${i}` ? '■ إيقاف' : '🔊 استماع'}
                    </button>
                  </div>
                  <div className="quote" style={{ fontSize: 20, lineHeight: 2.3, textAlign: 'justify', margin: '10px 0' }}>
                    {it.text}
                  </div>
                  <div className="source-line">{it.source}</div>
                </div>
              ))}
            </div>
          </div>
        )
      })}
    </div>
  )
}
