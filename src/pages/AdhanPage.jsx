import React, { useEffect, useRef, useState } from 'react'
import { loadJSON, BASE_URL } from '../lib/data.js'
import { useStore } from '../store.jsx'
import { usePrayer } from '../prayer-context.jsx'
import Icon from '../components/Icon.jsx'
import { PageHead } from './Azkar.jsx'
import { mountYT } from '../lib/yt.js'

export default function AdhanPage() {
  const [list, setList] = useState([])
  const { settings, set } = useStore()
  const prayer = usePrayer()
  const [playing, setPlaying] = useState(null)
  const [progress, setProgress] = useState(0)
  const audioRef = useRef(null)
  const [auto, setAuto] = useState(false)
  const [yt, setYt] = useState(null)          // {id, videoId}
  const [search, setSearch] = useState('')
  const [note, setNote] = useState('')
  const ytRef = React.useRef(null)

  useEffect(() => { loadJSON('adhans').then(setList).catch(() => {}) }, [])

  const play = (a) => {
    if (playing === a.id) { stop(); return }
    stop()
    setPlaying(a.id)
    if (a.youtube) { setNote(''); setYt({ id: a.id, videoId: a.youtube }); return }
    const el = audioRef.current || (audioRef.current = new Audio())
    el.src = `${BASE_URL}audio/adhan/${a.file}`
    el.ontimeupdate = () => setProgress(el.duration ? (el.currentTime / el.duration) * 100 : 0)
    el.onended = () => { setPlaying(null); setProgress(0) }
    el.play().catch(() => { setNote('تعذّر التشغيل — تحقق من الصوت والاتصال'); setPlaying(null) })
  }

  const stop = () => {
    try { audioRef.current?.pause() } catch {}
    try { ytRef.current?.destroy() } catch {}
    ytRef.current = null
    setYt(null); setPlaying(null); setProgress(0); setNote('')
  }

  React.useEffect(() => {
    if (!yt) return
    let alive = true
    const box = document.getElementById('yt-adhan-box')
    if (!box) return
    mountYT(box, yt.videoId, {
      onEnd: () => stop(),
      onError: () => {
        if (!alive) return
        try { ytRef.current?.destroy() } catch {}
        ytRef.current = null
        setYt(null)
        setNote('تعذّر البث البعيد — جرّب مرة أخرى أو اختر أذانًا محليًا')
        setPlaying(null)
      },
    })
      .then((h) => { if (alive) ytRef.current = h; else h.destroy() })
      .catch(() => { if (alive) { setYt(null); setNote('تعذّر تحميل مشغّل البث — تحقق من الاتصال'); setPlaying(null) } })
    return () => { alive = false }
  }, [yt])

  const select = (a) => {
    set({ adhanId: a.id })
    play(a)
  }

  const shown = search
    ? list.filter((a) => a.title.includes(search) || (a.muezzin || '').includes(search) || (a.place || '').includes(search))
    : list

  const toggleAuto = (v) => {
    setAuto(v)
    set({ autoAdhan: v })
    if (v && 'Notification' in window && Notification.permission === 'default') {
      Notification.requestPermission()
    }
  }

  const previewPrayer = async () => {
    // play first minute of the chosen adhan to preview the auto call
    const a = list.find((x) => x.id === settings.adhanId) || list[0]
    if (a) play(a)
  }

  return (
    <div>
      <PageHead
        title="الأذانات"
        desc="٢٦ أذانًا بصوت أشهر المؤذنين، أذان مكة المكرمة والمسجد النبوي والمآذن الشهيرة. اختر الأذان الذي ينادى به عند كل صلاة."
        extra={
          <div style={{ display: 'flex', gap: 8 }}>
            <button className="btn" onClick={previewPrayer} disabled={!list.length}>
              <Icon name="play" size={15} /> معاينة الأذان المختار
            </button>
            {playing && <button className="btn btn-ghost" onClick={stop}><Icon name="close" size={15} /></button>}
          </div>
        }
      />

      {/* auto-adhan controls */}
      <div className="card card-gold" style={{ padding: '18px 22px', marginBottom: 18 }}>
        <div style={{ display: 'flex', gap: 14, alignItems: 'center', flexWrap: 'wrap' }}>
          <button
            className={'btn ' + (settings.autoAdhan ? 'btn-green' : '')}
            style={{ padding: '10px 20px' }}
            onClick={() => toggleAuto(!settings.autoAdhan)}
          >
            <Icon name="bell" size={16} /> تشغيل الأذان تلقائيًا عند الأذان
          </button>
          <button
            className={'btn ' + (settings.adhanAtPrayer ? 'btn-gold' : '')}
            style={{ padding: '10px 20px' }}
            onClick={() => {
              const next = !settings.adhanAtPrayer
              set({ adhanAtPrayer: next })
              if (next && 'Notification' in window && Notification.permission === 'default') {
                Notification.requestPermission()
              }
            }}
          >
            <Icon name="info" size={16} /> {settings.adhanAtPrayer ? 'الإشعار في الجهاز مُفعّل' : 'تفعيل إشعار الجهاز عند الصلاة'}
          </button>
          <div style={{ flex: 1 }} />
          <div style={{ fontSize: 13, color: 'var(--muted)', fontWeight: 700, minWidth: 200 }}>
            الأذان الحالي: <b style={{ color: 'var(--gold)' }}>{list.find((x) => x.id === settings.adhanId)?.title || '—'}</b>
          </div>
        </div>
        <div style={{ fontSize: 12.5, color: 'var(--muted)', marginTop: 10, lineHeight: 1.9 }}>
          يعمل تلقائيًا وفق مواقيت مدينتك ({settings.city}) — عند دخول وقت كل صلاة يبدأ الأذان مع إشعار في الجهاز.
          الصلاة القادمة: {prayer.next ? `${prayer.next.ar} ${prayer.times?.[prayer.next.key] || ''}` : '…'}
        </div>
      </div>

      {list.length === 0 && <div className="skeleton" style={{ height: 400 }} />}

      <div className="card" style={{ padding: 12, marginBottom: 14 }}>
        <input className="input" placeholder="🔍 ابحث باسم الأذان أو المؤذن أو المكان..."
          value={search} onChange={(e) => setSearch(e.target.value)} />
      </div>
      {search && shown.length === 0 && (
        <div className="card" style={{ padding: 20, textAlign: 'center', color: 'var(--muted)' }}>لا توجد نتائج</div>
      )}

      {yt && (
        <div className="card" style={{ padding: 14, marginBottom: 14, textAlign: 'center' }}>
          <b style={{ display: 'block', marginBottom: 8 }}>بث الأذان — المسجد النبوي (محمد بن مروان قصاص)</b>
          <div className="yt-wrap" style={{ width: '100%', maxWidth: 420, height: 220, borderRadius: 12, overflow: 'hidden', margin: '0 auto' }}>
            <div id="yt-adhan-box" style={{ width: '100%', height: '100%' }} />
          </div>
          {note && <div style={{ fontSize: 13, color: 'var(--gold)', marginTop: 8 }}>{note}</div>}
          <button className="btn" style={{ marginTop: 10 }} onClick={stop}>إيقاف</button>
        </div>
      )}
      {!yt && note && <div className="toast" style={{ position: 'static', marginBottom: 14 }}>{note}</div>}

      <div className="grid-3">
        {shown.map((a) => (
          <div key={a.id} className={'adhan-card' + (settings.adhanId === a.id ? ' selected' : '')} style={{ overflow: 'hidden' }}>
            {playing === a.id && !a.youtube && <div className="player-progress"><div style={{ width: progress + '%' }} /></div>}
            <div>
              <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
                <button className="play-fab" style={{ width: 44, height: 44, flex: '0 0 auto' }} onClick={() => play(a)}>
                  <Icon name={playing === a.id ? 'pause' : 'play'} size={18} />
                </button>
                <div style={{ minWidth: 0, flex: 1 }}>
                  <b style={{ fontSize: 14.5, display: 'block', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{a.title}</b>
                  <div style={{ fontSize: 12, color: 'var(--muted)', fontWeight: 600, marginTop: 2, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {a.muezzin} — {a.place}
                  </div>
                </div>
                {a.youtube && <span className="chip chip-green" title={a.note}>🌐 بث مباشر</span>}
                {a.tag && !a.youtube && <span className="chip chip-gold">{a.tag}</span>}
              </div>
              <div style={{ display: 'flex', gap: 8, marginTop: 12 }}>
                <button
                  className={'btn ' + (settings.adhanId === a.id ? 'btn-green' : '')}
                  style={{ flex: 1, padding: '9px 12px', fontSize: 13.5 }}
                  onClick={() => select(a)}
                >
                  {settings.adhanId === a.id ? '✓ معين للأذان التلقائي' : 'تعيين للأذان التلقائي'}
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
