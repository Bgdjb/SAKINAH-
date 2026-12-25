import React, { useEffect, useState } from 'react'
import { getCoords, findMosques, directionsLink, haversine, geocodeCity } from '../lib/geo.js'
import { useStore } from '../store.jsx'
import Icon from '../components/Icon.jsx'
import { PageHead } from './Azkar.jsx'

function fmtDist(km) {
  if (km < 1) return `${Math.round(km * 1000)} م`
  return `${km.toFixed(1)} كم`
}

export default function Mosques() {
  const { settings, set } = useStore()
  const [list, setList] = useState(null)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const [radius, setRadius] = useState(3000)
  const [center, setCenter] = useState(null)
  const [cityQ, setCityQ] = useState('')

  const searchCity = async () => {
    const q = cityQ.trim()
    if (!q) return
    setBusy(true); setErr('')
    try {
      const g = await geocodeCity(q)
      setCenter({ lat: g.lat, lon: g.lon })
      set({ lat: g.lat, lon: g.lon, city: q, country: settings.country })
      const l = await findMosques(g.lat, g.lon, radius, 60)
      setList(l)
      if (!l.length) setErr(`لا توجد مساجد مسجلة قرب «${q}» — جرّب مدينة أخرى`)
    } catch {
      setErr('تعذّر البحث عن المدينة — اكتب اسمًا واضحًا (مثال: القاهرة، الجيزة، مكة المكرمة)')
    } finally {
      setBusy(false)
    }
  }

  const search = async (r = radius) => {
    setBusy(true); setErr('')
    try {
      let c = center
      if (!c) {
        c = settings.lat != null ? { lat: settings.lat, lon: settings.lon } : await getCoords()
        setCenter(c)
        if (settings.lat == null) set({ lat: c.lat, lon: c.lon })
      }
      const l = await findMosques(c.lat, c.lon, r, 60)
      setList(l)
      try { localStorage.setItem('sakinah-mosques-cache-v1', JSON.stringify({ lat: c.lat, lon: c.lon, radius: r, savedAt: Date.now(), list: l })) } catch {}
      if (l.length === 0) setErr(`لا توجد مساجد مسجلة ضمن ${fmtDist(r / 1000)} — جرّب مسافة أبعد`)
    } catch (e) {
      try {
        const cached = JSON.parse(localStorage.getItem('sakinah-mosques-cache-v1') || 'null')
        if (cached?.list?.length) {
          setCenter({ lat: cached.lat, lon: cached.lon })
          setList(cached.list)
          setErr('يعرض التطبيق آخر مساجد تم حفظها. البحث والتحديث المباشر يحتاجان إنترنت.')
        } else {
          setErr('تم تحديد الموقع، لكن لا توجد قائمة مساجد محفوظة بعد. اتصل بالإنترنت مرة واحدة لتحميل المساجد القريبة.')
        }
      } catch {
        setErr('تم تحديد الموقع، لكن البحث عن المساجد يحتاج اتصالًا بالإنترنت لتحميل بيانات الخريطة.')
      }
    } finally {
      setBusy(false)
    }
  }

  const changeRadius = (r) => { setRadius(r); if (list) search(r) }

  // بحث تلقائي عند فتح الصفحة: يكفي وجود موقع محفوظ أو يطلب الموقع مرة واحدة
  useEffect(() => { search() /* eslint-disable-line react-hooks/exhaustive-deps */ }, [])

  return (
    <div>
      <PageHead
        title="أقرب المساجد"
        desc="بحث مباشر عن مساجد ومراكز إسلامية حول موقعك من خريطة OpenStreetMap — مع المسافة واتجاه الوصول."
        extra={
          <button className="btn btn-green" onClick={() => search()} disabled={busy}>
            <Icon name="gps" size={16} /> {busy ? 'جارٍ البحث...' : list ? 'تحديث' : 'تحديد موقعي'}
          </button>
        }
      />

      {!busy && !list && err && (
        <button className="btn btn-green" style={{ width: '100%', padding: '16px', fontSize: 16.5, marginBottom: 16 }}
          onClick={() => search()}>
          <Icon name="gps" size={20} /> ابحث عن أقرب المساجد إليّ
        </button>
      )}

      {center && (
        <div className="card" style={{ padding: 0, overflow: 'hidden', marginBottom: 14, position: 'relative' }}>
          <iframe
            title="خريطة المساجد القريبة"
            width="100%" height="300" loading="lazy" referrerPolicy="no-referrer-when-downgrade"
            style={{ border: 0, display: 'block', minHeight: 260 }}
            src={`https://www.openstreetmap.org/export/embed.html?bbox=${(() => {
              const d = Math.max(radius, 1200) / 111000
              const lonD = d / Math.max(0.2, Math.cos((center.lat * Math.PI) / 180))
              return [center.lon - lonD, center.lat - d, center.lon + lonD, center.lat + d].map((x) => x.toFixed(5)).join('%2C')
            })()}&layer=mapnik&marker=${center.lat}%2C${center.lon}`}
          />
          <a href={`https://www.openstreetmap.org/#map=15/${center.lat}/${center.lon}`} target="_blank" rel="noreferrer"
            style={{ position: 'absolute', bottom: 8, insetInlineStart: 8, background: 'var(--surface)', border: '1px solid var(--border)',
              borderRadius: 8, padding: '5px 11px', fontSize: 12, fontWeight: 700, color: 'var(--text)', textDecoration: 'none' }}>
            فتح الخريطة الكاملة ↗
          </a>
        </div>
      )}

      <div className="card" style={{ padding: 14, marginBottom: 16, display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
        <span style={{ fontSize: 13, fontWeight: 700, color: 'var(--muted)' }}>نطاق البحث:</span>
        {[[1000, 'كم'], [3000, '٣ كم'], [5000, '٥ كم'], [10000, '١٠ كم']].map(([v, label]) => (
          <button key={v} className={'btn ' + (radius === v ? 'btn-gold' : '')} style={{ padding: '7px 15px', fontSize: 13 }}
            onClick={() => changeRadius(v)}>{label}</button>
        ))}
        {center && (
          <span className="chip" style={{ marginRight: 'auto' }}>
            <Icon name="pin" size={13} /> {settings.lat != null || settings.city ? `${settings.city || 'موقعك'}` : ''}
          </span>
        )}
      </div>

      <div className="card" style={{ padding: 12, marginBottom: 14, display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
        <span style={{ fontSize: 13, fontWeight: 700, color: 'var(--muted)' }}>بديل يدوي:</span>
        <input className="input" style={{ flex: 1, minWidth: 180, padding: '9px 12px' }} value={cityQ}
          onChange={(e) => setCityQ(e.target.value)} placeholder="🔍 ابحث باسم مدينة (القاهرة، مكة...)"
          onKeyDown={(e) => { if (e.key === 'Enter') searchCity() }} />
        <button className="btn btn-gold" onClick={searchCity} disabled={busy || !cityQ.trim()}>بحث عن المدينة</button>
      </div>

      {err && (
        <div className="card" style={{ padding: 16, color: 'var(--danger)', fontWeight: 700, fontSize: 14, marginBottom: 14 }}>
          {err}
          <div style={{ marginTop: 10, display: 'flex', gap: 8 }}>
            <button className="btn btn-gold" style={{ padding: '8px 16px', fontSize: 13 }} onClick={() => search()} disabled={busy}>إعادة المحاولة</button>
          </div>
        </div>
      )}
      {busy && <div className="skeleton" style={{ height: 260 }} />}

      {!busy && !list && !err && (
        <div className="card" style={{ padding: 34, textAlign: 'center' }}>
          <div style={{ fontSize: 44, marginBottom: 10 }}><Icon name="mosque" size={46} /></div>
          <b style={{ fontSize: 16 }}>أقرب المساجد إليك</b>
          <p style={{ color: 'var(--muted)', fontSize: 14, lineHeight: 2, marginTop: 8 }}>
            اضغط الزر لتحديد موقعك تلقائيًا، وسنعرض المساجد الأقرب إليك مع المسافة وزر الاتجاهات.
            <br />المصدر: خريطة OpenStreetMap المجاورة.
          </p>
        </div>
      )}

      {!busy && list && (
        <div style={{ display: 'grid', gap: 10 }}>
          {list.length > 0 && (
            <div className="card" style={{ padding: '12px 16px', display: 'flex', gap: 10, alignItems: 'center', background: 'color-mix(in srgb, var(--green) 10%, var(--surface))' }}>
              <Icon name="mosque" size={20} style={{ color: 'var(--green)' }} />
              <b style={{ fontSize: 14.5 }}>
                وُجد {list.length.toLocaleString('ar-EG')} مسجدًا ومصلًّى — الأقرب على بُعد {fmtDist(list[0].dist)}
              </b>
            </div>
          )}
          {[...list].sort((a, b) => a.dist - b.dist).map((m, i) => (
            <div key={m.id} className="list-row">
              <div className="num-badge" style={{ borderColor: 'var(--green)' }}><span>{i + 1}</span></div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <b style={{ fontSize: 15.5 }}>{m.name}</b>
                <div style={{ fontSize: 12.5, color: 'var(--muted)', fontWeight: 600, marginTop: 3 }}>
                  {m.type} · <b style={{ color: 'var(--gold)' }}>{fmtDist(m.dist)}</b>
                </div>
              </div>
              <div style={{ display: 'flex', gap: 6 }}>
                <a className="btn" style={{ textDecoration: 'none', padding: '9px 13px', fontSize: 13 }}
                  href={directionsLink(m.lat, m.lon)} target="_blank" rel="noreferrer">
                  <Icon name="navigation" size={15} /> الاتجاهات
                </a>
                <a className="btn btn-ghost" style={{ textDecoration: 'none', padding: '9px 11px' }}
                  href={`https://www.openstreetmap.org/?mlat=${m.lat}&mlon=${m.lon}#map=19/${m.lat}/${m.lon}`}
                  target="_blank" rel="noreferrer" title="عرض على الخريطة">
                  <Icon name="map" size={16} />
                </a>
              </div>
            </div>
          ))}
          {list.length === 0 && (
            <div className="card" style={{ padding: 24, textAlign: 'center', color: 'var(--muted)' }}>
              لا توجد مساجد مسجلة قريبة — جرّب نطاقًا أوسع
            </div>
          )}
        </div>
      )}
    </div>
  )
}
