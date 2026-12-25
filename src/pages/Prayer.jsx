import React, { useEffect, useState } from 'react'
import { usePrayer } from '../prayer-context.jsx'
import { useStore } from '../store.jsx'
import { fetchMonth } from '../lib/prayer.js'
import { METHODS, PRAYERS } from '../lib/prayer.js'
import Icon from '../components/Icon.jsx'
import ChoiceMenu from '../components/ChoiceMenu.jsx'
import { PageHead } from './Azkar.jsx'

const PRAYER_COLORS = {
  Fajr: 'blue', Sunrise: 'gold', Dhuhr: 'green', Asr: 'gold', Maghrib: 'gold', Isha: 'blue',
}

export default function Prayer() {
  const prayer = usePrayer()
  const { settings, set } = useStore()
  const [month, setMonth] = useState(null)
  const [showCal, setShowCal] = useState(false)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (!showCal) return
    let alive = true
    setBusy(true)
    const now = new Date()
    fetchMonth({
      lat: settings.lat, lon: settings.lon, city: settings.city, country: settings.country,
      month: now.getMonth() + 1, year: now.getFullYear(), method: settings.method, school: settings.school,
    })
      .then((d) => { if (alive) { setMonth(d); setBusy(false) } })
      .catch(() => alive && setBusy(false))
    return () => { alive = false }
  }, [showCal, settings.method, settings.school, settings.city, settings.country, settings.lat, settings.lon])

  const today = new Date().getDate()

  return (
    <div>
      <PageHead
        title="مواقيت الصلاة"
        desc={`مواقيت ${settings.city} وفق ${METHODS.find((m) => m.id === settings.method)?.name || 'طريقة مخصصة'}`}
        extra={
          <button className="btn" onClick={() => setShowCal((v) => !v)}>
            <Icon name="map" size={15} /> {showCal ? 'إخفاء التقويم' : 'التقويم الشهري'}
          </button>
        }
      />

      {/* countdown hero */}
      <div className="hero" style={{ marginBottom: 18 }}>
        <div style={{ position: 'relative', zIndex: 1, display: 'flex', gap: 24, alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap' }}>
          <div>
            <div style={{ color: 'var(--muted)', fontWeight: 700, fontSize: 14 }}>الصلاة القادمة</div>
            <div style={{ fontSize: 36, fontWeight: 800, color: 'var(--text)' }}>
              {prayer.next?.ar || '—'} <span style={{ fontSize: 20, color: 'var(--gold)', fontVariantNumeric: 'tabular-nums' }}>{prayer.times && prayer.next ? prayer.times[prayer.next.key] : ''}</span>
            </div>
            <div style={{ color: 'var(--muted)', fontSize: 13, marginTop: 4 }}>
              {prayer.prev && prayer.times ? `أُدِّيت ${prayer.prev.ar} — ${prayer.times[prayer.prev.key]}` : '…'}
            </div>
          </div>
          <div style={{ textAlign: 'center' }}>
            <div className="countdown-num">{prayer.loading ? '--:--:--' : prayer.countdown}</div>
            <div style={{ color: 'var(--muted)', fontSize: 13, fontWeight: 700 }}>متبقٍ على الأذان</div>
          </div>
        </div>
        {prayer.error && (
          <div style={{ position: 'relative', zIndex: 1, marginTop: 12, fontSize: 13.5, color: 'var(--danger)', fontWeight: 700 }}>
            تعذّر جلب المواقيت —{' '}
            <button className="btn btn-ghost" style={{ color: 'var(--gold)', padding: '2px 8px', fontSize: 13 }} onClick={prayer.refresh}>إعادة المحاولة</button>
          </div>
        )}
      </div>

      {/* today's times */}
      <div className="section-title">مواقيت اليوم</div>
      <div className="grid-3" style={{ marginBottom: 24 }}>
        {(PRAYERS).map((p) => {
          const isNext = prayer.next?.key === p.key
          const passed = prayer.times && !isNext && !prayer.prev?.key
          const isPrev = prayer.prev?.key === p.key
          return (
            <div key={p.key} className={'tile ' + (isNext ? 'active' : '')} style={{ cursor: 'default', opacity: isPrev ? 0.55 : 1 }}>
              <div className={'tile-ico ' + PRAYER_COLORS[p.key]}><Icon name={p.icon} /></div>
              <b style={{ fontSize: 15 }}>{p.ar}</b>
              <span style={{ fontSize: 20, fontWeight: 800, color: isNext ? 'var(--gold)' : 'var(--text)', fontVariantNumeric: 'tabular-nums' }}>
                {prayer.times ? prayer.times[p.key] : '—'}
              </span>
              <span style={{ fontSize: 11.5, color: 'var(--muted)', fontWeight: 700 }}>
                {isNext ? 'التالي الآن' : isPrev ? 'أُدِّيت الآن' : p.key === 'Sunrise' ? 'نهاية وقت الفجر' : ''}
              </span>
            </div>
          )
        })}
      </div>

      {/* method selector */}
      <div className="card" style={{ padding: '18px 22px', marginBottom: 18 }}>
        <div style={{ display: 'flex', gap: 14, alignItems: 'center', flexWrap: 'wrap' }}>
          <b style={{ fontSize: 15, display: 'flex', gap: 8, alignItems: 'center' }}><Icon name="gear" size={17} /> طريقة الحساب</b>
          <div style={{ flex: 1, minWidth: 240 }}>
            <ChoiceMenu label="طريقة حساب الصلاة" value={settings.method}
              onChange={(value) => set({ method: Number(value) })}
              options={METHODS.map((m) => ({ value: m.id, label: m.name }))} />
          </div>
          <div className="chip">الحساب: {settings.school === 1 ? 'حنفي' : 'شافعي'}</div>
        </div>
        <div style={{ marginTop: 12 }}>
          <span style={{ fontSize: 13, color: 'var(--muted)', fontWeight: 700, marginLeft: 8 }}>مذهب العصر:</span>
          <button className={'btn ' + (settings.school === 0 ? 'btn-green' : '')} style={{ padding: '7px 16px', fontSize: 13 }} onClick={() => set({ school: 0 })}>شافعي</button>
          <button className={'btn ' + (settings.school === 1 ? 'btn-green' : '')} style={{ padding: '7px 16px', fontSize: 13, marginRight: 8 }} onClick={() => set({ school: 1 })}>حنفي</button>
        </div>
      </div>

      {/* monthly calendar */}
      {showCal && (
        <div className="card" style={{ padding: 20 }}>
          <b style={{ fontSize: 15.5 }}>تقويم الشهر الحالي ({settings.city})</b>
          <div style={{ overflowX: 'auto', marginTop: 12 }}>
            {busy || !month ? <div className="skeleton" style={{ height: 300 }} /> : (
              <table className="month-table">
                <thead>
                  <tr>
                    <th>اليوم</th>
                    {PRAYERS.map((p) => <th key={p.key}>{p.ar}</th>)}
                  </tr>
                </thead>
                <tbody>
                  {month.map((d) => (
                    <tr key={d.day} className={d.day === today ? 'today' : ''}>
                      <td>{d.day}</td>
                      {PRAYERS.map((p) => <td key={p.key}>{d.times[p.key]}</td>)}
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
