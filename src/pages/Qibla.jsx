import React, { useEffect, useState, useRef } from 'react'
import { getCoords, qiblaBearing, haversine } from '../lib/geo.js'
import { useStore } from '../store.jsx'
import Icon from '../components/Icon.jsx'
import { PageHead } from './Azkar.jsx'

const KAABA = { lat: 21.4225, lon: 39.8262 }

function fmtBearing(b) {
  const dirs = ['شمال', 'شمال شرقي', 'شرق', 'جنوب شرقي', 'جنوب', 'جنوب غربي', 'غرب', 'شمال غربي']
  return dirs[Math.round(b / 45) % 8]
}

export default function Qibla() {
  const { settings, set } = useStore()
  const [pos, setPos] = useState(null)
  const [heading, setHeading] = useState(null)
  const [listening, setListening] = useState(false)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const [sensed, setSensed] = useState(false)     // وصلتنا أحداث بوصلة فعلية
  const [needManual, setNeedManual] = useState(false)
  const [manual, setManual] = useState(0)         // اتجاه يدوي عند غياب الحساس
  const elRef = useRef(null)
  const sensedRef = useRef(false)
  sensedRef.current = sensed

  useEffect(() => {
    // if we already have coords from onboarding, use them
    if (settings.lat != null) setPos({ lat: settings.lat, lon: settings.lon })
  }, [settings.lat, settings.lon])

  const locate = async () => {
    setBusy(true); setErr('')
    try {
      const c = await getCoords()
      setPos(c)
      if (settings.lat == null) set({ lat: c.lat, lon: c.lon })
    } catch {
      setErr('تعذّر تحديد الموقع — فعّل خدمة الموقع في المتصفح')
    } finally { setBusy(false) }
  }

  const startCompass = async () => {
    setErr('')
    try {
      if (typeof DeviceOrientationEvent !== 'undefined' && typeof DeviceOrientationEvent.requestPermission === 'function') {
        const p = await DeviceOrientationEvent.requestPermission()
        if (p !== 'granted') { setErr('لم يُسمح باستخدام البوصلة'); return }
      }
      if (typeof DeviceOrientationEvent === 'undefined') throw new Error('no sensor')
      const screenAngle = () => {
        try {
          if (screen.orientation && typeof screen.orientation.angle === 'number') return screen.orientation.angle
          if (typeof window.orientation === 'number') return window.orientation
        } catch {}
        return 0
      }
      const handler = (e) => {
        let hd = null
        if (typeof e.webkitCompassHeading === 'number' && !isNaN(e.webkitCompassHeading)) hd = e.webkitCompassHeading
        else if (typeof e.alpha === 'number' && e.alpha !== null) hd = 360 - e.alpha
        if (hd == null) return
        const a = screenAngle()
        setHeading((((hd - a) % 360) + 360) % 360)
        setSensed(true)
      }
      window.addEventListener('deviceorientationabsolute', handler, true)
      window.addEventListener('deviceorientation', handler, true)
      elRef.current = handler
      setListening(true)
    } catch {
      setErr('البوصلة غير متاحة على هذا الجهاز — استخدم شريط الاتجاه اليدوي أدناه')
    }
  }

  // تشغيل تلقائي على الأجهزة التي لا تحتاج إذنًا (أندرويد/سطح المكتب)
  useEffect(() => {
    const needsPerm = typeof DeviceOrientationEvent !== 'undefined' && typeof DeviceOrientationEvent.requestPermission === 'function'
    if (typeof DeviceOrientationEvent !== 'undefined' && !needsPerm) startCompass()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // فشل البث الحي ظهر: جاهز للاقتراح اليدوي
  useEffect(() => {
    if (!listening || sensed) return
    const t = setTimeout(() => {
      if (!sensedRef.current) setNeedManual(true)
    }, 3500)
    return () => clearTimeout(t)
  }, [listening, sensed])

  useEffect(() => () => {
    if (elRef.current) {
      window.removeEventListener('deviceorientationabsolute', elRef.current, true)
      window.removeEventListener('deviceorientation', elRef.current, true)
    }
  }, [])

  const bearing = pos ? qiblaBearing(pos.lat, pos.lon) : null
  const dist = pos ? haversine(pos.lat, pos.lon, KAABA.lat, KAABA.lon) : null
  const effHeading = heading != null ? heading : manual   // الاتجاه الفعلي: حساس أو يدوي

  return (
    <div>
      <PageHead
        title="اتجاه القبلة"
        desc="بوصلة تُظهر اتجاه الكعبة المشرّفة من موقعك — بحسب زاوية البوصلة إن توفّرت، أو بحسب خريطة اتجاهاتك."
        extra={!pos && (
          <button className="btn btn-green" onClick={locate} disabled={busy}>
            <Icon name="gps" size={16} /> {busy ? 'جارٍ التحديد...' : 'تحديد موقعي'}
          </button>
        )}
      />

      {err && <div className="card" style={{ padding: 14, color: 'var(--danger)', fontWeight: 700, marginBottom: 14 }}>{err}</div>}

      {!pos && !busy && (
        <div className="card" style={{ padding: 34, textAlign: 'center' }}>
          <Icon name="qibla" size={46} />
          <p style={{ color: 'var(--muted)', lineHeight: 2, marginTop: 10 }}>
            لعرض اتجاه القبلة نحتاج موقعك مرة واحدة فقط.
          </p>
        </div>
      )}
      {busy && <div className="skeleton" style={{ height: 320 }} />}

      {pos && (
        <div className="card card-gold" style={{ padding: '26px 20px', textAlign: 'center', marginBottom: 16 }}>
          {/* compass: dial rotates opposite heading, qibla arm points at bearing-heading */}
          <div className="compass">
            <div style={{
              position: 'absolute', inset: 12, borderRadius: '50%',
              transition: 'transform .35s ease',
              transform: `rotate(${-effHeading}deg)`,
            }}>
              <div style={{ position: 'absolute', left: '50%', top: 6, transform: 'translateX(-50%)', fontWeight: 800, color: 'var(--danger)', fontSize: 14 }}>ش</div>
              <div style={{ position: 'absolute', left: '50%', bottom: 6, transform: 'translateX(-50%)', fontWeight: 700, color: 'var(--muted)', fontSize: 14 }}>ج</div>
              <div style={{ position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)', fontWeight: 700, color: 'var(--muted)', fontSize: 14 }}>ق</div>
              <div style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', fontWeight: 700, color: 'var(--muted)', fontSize: 14 }}>غ</div>
            </div>
            <div style={{
              position: 'absolute', inset: 0, transition: 'transform .35s ease',
              transform: `rotate(${bearing != null ? ((bearing - effHeading) % 360 + 360) % 360 : 0}deg)`,
            }}>
              <div style={{
                position: 'absolute', left: '50%', top: 16, transform: 'translateX(-50%)',
                color: 'var(--green)', fontSize: 13, fontWeight: 800, whiteSpace: 'nowrap',
                background: 'color-mix(in srgb, var(--green) 14%, transparent)', padding: '3px 10px', borderRadius: 20,
              }}>🕋 القبلة</div>
              <div style={{
                position: 'absolute', left: '50%', top: 48, bottom: '50%', width: 3,
                transform: 'translateX(-50%)',
                background: 'linear-gradient(var(--green), transparent)',
                borderRadius: 3,
              }} />
            </div>
            <div style={{
              position: 'absolute', left: '50%', top: '50%', transform: 'translate(-50%,-50%)',
              width: 10, height: 10, borderRadius: '50%', background: 'var(--gold)', boxShadow: '0 0 12px var(--gold)',
            }} />
          </div>

          <div style={{ display: 'flex', gap: 26, justifyContent: 'center', flexWrap: 'wrap', marginTop: 18 }}>
            <div>
              <div style={{ fontSize: 30, fontWeight: 800, color: 'var(--green)', fontVariantNumeric: 'tabular-nums' }}>
                {bearing != null ? bearing.toFixed(1) + '°' : '—'}
              </div>
              <div style={{ fontSize: 12.5, color: 'var(--muted)', fontWeight: 700 }}>
                {bearing != null ? `نحو ${fmtBearing(bearing)}` : ''}
              </div>
            </div>
            <div>
              <div style={{ fontSize: 30, fontWeight: 800, fontVariantNumeric: 'tabular-nums' }}>
                {dist != null ? Math.round(dist).toLocaleString('ar-EG') : '—'}
              </div>
              <div style={{ fontSize: 12.5, color: 'var(--muted)', fontWeight: 700 }}>كم إلى الكعبة</div>
            </div>
          </div>

          {!listening ? (
            <button className="btn btn-green" style={{ marginTop: 18, padding: '12px 26px' }} onClick={startCompass}>
              <Icon name="compass" size={17} /> تفعيل البوصلة الحية
            </button>
          ) : sensed ? (
            <div style={{ marginTop: 16 }}>
              <span className="chip chip-green">
                <Icon name="check" size={13} /> البوصلة تعمل — {heading != null ? Math.round(heading) + '°' : 'حرّك الجهاز...'}
              </span>
              <div style={{ fontSize: 12.5, color: 'var(--muted)', marginTop: 10, lineHeight: 1.9 }}>
                وجّه أعلى الشاشة نحو الجهة التي يشير إليها مؤشر 🕋 — وأنت في اتجاه القبلة.
              </div>
            </div>
          ) : (
            <div style={{ marginTop: 16 }}>
              <span className="chip chip-gold">
                <Icon name="info" size={13} /> البوصلة: حرّك الجهاز بحركة8 — أو اضبط الاتجاه يدويًا
              </span>
            </div>
          )}

          {/* اتجاه يدوي — بديل حين لا تصل أحداث الحساس */}
          {(!sensed || needManual) && (
            <div style={{ marginTop: 14, background: 'var(--surface-2)', border: '1px solid var(--border)', borderRadius: 14, padding: '12px 16px' }}>
              <div style={{ fontSize: 12.5, fontWeight: 800, marginBottom: 8 }}>
                اضبط اتجاه هاتفك يدويًا: <span style={{ color: 'var(--gold)' }}>{Math.round(manual)}°</span> — {fmtBearing(manual)}
              </div>
              <input type="range" min={0} max={359} value={manual} style={{ width: '100%', accentColor: 'var(--green)' }}
                onChange={(e) => setManual(Number(e.target.value))} />
              <div style={{ fontSize: 11.5, color: 'var(--muted)', marginTop: 6, lineHeight: 1.8 }}>
                حرّك الشريط ليطابق الاتجاه الذي تنظر إليه الآن — وسيشير المؤشر نحو القبلة تلقائيًا.
              </div>
            </div>
          )}

          <div style={{ fontSize: 12.5, color: 'var(--muted)', marginTop: 16, lineHeight: 1.9 }}>
            الموقع: {settings.city || 'موقعك'} · {pos.lat.toFixed(3)}, {pos.lon.toFixed(3)}
            <br />الاتجاه محسوب من موقعك إلى الكعبة المشرّفة (21.42° شمالًا، 39.82° شرقًا).
          </div>
        </div>
      )}
    </div>
  )
}
