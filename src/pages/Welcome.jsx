import React, { useState } from 'react'
import { useStore } from '../store.jsx'
import { getCoords, reverseGeocode } from '../lib/geo.js'
import Icon from '../components/Icon.jsx'
import { BASE_URL } from '../lib/data.js'

export default function Welcome() {
  const { set } = useStore()
  const [step, setStep] = useState(1)
  const [muslim, setMuslim] = useState(true)
  const [city, setCity] = useState('')
  const [country, setCountry] = useState('')
  const [coords, setCoords] = useState(null)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')

  const useGps = async () => {
    setBusy(true); setErr('')
    try {
      const { lat, lon } = await getCoords()
      setCoords({ lat, lon })
      let place = null
      try { place = await reverseGeocode(lat, lon) } catch {}
      setCity(place?.city || 'موقعي الحالي')
      setCountry(place?.country || 'مصر')
    } catch (error) {
      const detail = String(error?.message || '')
      setErr(detail.includes('location-permission-denied') ? 'اسمح لتطبيق SAKINAH باستخدام الموقع من إعدادات أندرويد.'
        : detail.includes('location-services-disabled') ? 'شغّل خدمة الموقع أو GPS من إعدادات الهاتف.'
        : 'تعذّر قراءة GPS — يمكنك إدخال مدينتك يدويًا.')
    } finally {
      setBusy(false)
    }
  }

  const start = () => {
    if (!city.trim() || !country.trim()) { setErr('اكتب مدينتك ودولتك أولًا'); return }
    set({
      onboarded: true,
      isMuslim: muslim,
      city: city.trim(),
      country: country.trim(),
      ...(coords || {}),
    })
  }

  return (
    <div style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', padding: 20 }}>
      <div style={{ maxWidth: 460, width: '100%' }}>
        <div className="hero" style={{ textAlign: 'center', padding: '34px 24px' }}>
          <img src={BASE_URL + 'icon.png'} alt="SAKINAH" style={{
            width: 92, height: 92, margin: '0 auto 16px', borderRadius: 24, objectFit: 'cover',
            boxShadow: '0 12px 34px color-mix(in srgb, var(--gold) 40%, transparent)',
          }} />
          <h1 className="h-ornate" style={{ fontSize: 38, fontWeight: 800, margin: '0 0 4px' }}>SAKINAH</h1>
          <div style={{ letterSpacing: 3, color: 'var(--muted)', fontSize: 11, fontWeight: 700, marginBottom: 14 }}>YOUR ISLAMIC COMPANION</div>
          <p style={{ color: 'var(--muted)', fontSize: 15, lineHeight: 2, margin: 0 }}>
            القرآن الكريم والتفسير و٤٠ قارئًا، والأذكار والأدعية بأسانيدها، والأذانات،
            ومواقيت الصلاة وأقرب المساجد والقبلة — كل شيء في مكان واحد.
          </p>
        </div>

        {step === 1 && (
          <div className="card card-gold" style={{ padding: 24, marginTop: 16 }}>
            <div style={{ fontWeight: 800, fontSize: 17, marginBottom: 14 }}>أهلًا بك 👋 — هل أنت مسلم؟</div>
            <div className="grid-2">
              <button className={'btn ' + (muslim ? 'btn-green' : '')} onClick={() => setMuslim(true)}
                style={{ padding: 14 }}>
                {muslim && '✓ '}نعم، مسلم
              </button>
              <button className={'btn ' + (!muslim ? 'btn-gold' : '')} onClick={() => setMuslim(false)} style={{ padding: 14 }}>
                {!muslim && '✓ '}لا، أريد التعرف
              </button>
            </div>
            {!muslim && (
              <div className="tafsir-panel" style={{ marginTop: 14 }}>
                <div className="t-head"><Icon name="info" size={15} /> عن الإسلام</div>
                الإسلام دين التوحيد: شهادة أن لا إله إلا الله وأن محمدًا رسول الله، وإقامة الصلاة
                وإيتاء الزكاة وصوم رمضان وحج البيت لمن استطاع. «إِنَّ الدِّينَ عِنْدَ اللَّهِ الْإِسْلَامُ»
                — آل عمران:19. يمكنك تصفح التطبيق كاملًا بكل سهولة.
              </div>
            )}
            <button className="btn btn-gold" style={{ width: '100%', marginTop: 16, padding: 14 }} onClick={() => setStep(2)}>
              التالي — اختر مدينتك
            </button>
          </div>
        )}

        {step === 2 && (
          <div className="card card-gold" style={{ padding: 24, marginTop: 16 }}>
            <div style={{ fontWeight: 800, fontSize: 17, marginBottom: 6 }}>ما هي مدينتك؟</div>
            <div style={{ fontSize: 13, color: 'var(--muted)', marginBottom: 14 }}>
              نحتاج مدينتك لحساب مواقيت الصلاة بدقة، وعرض الأذان، وإيجاد أقرب المساجد لك.
            </div>
            <button className="btn btn-green" style={{ width: '100%', padding: 13 }} onClick={useGps} disabled={busy}>
              <Icon name="gps" /> {busy ? 'جارٍ التحديد...' : 'تحديد موقعي تلقائيًا'}
            </button>
            <div style={{ textAlign: 'center', color: 'var(--muted)', margin: '12px 0', fontSize: 13 }}>أو اكتبها بنفسك</div>
            <div className="grid-2">
              <input className="input" placeholder="المدينة (مثل: Giza)" value={city} onChange={(e) => setCity(e.target.value)} />
              <input className="input" placeholder="الدولة (مثل: Egypt)" value={country} onChange={(e) => setCountry(e.target.value)} />
            </div>
            {err && <div style={{ color: 'var(--danger)', fontSize: 13, marginTop: 10, fontWeight: 700 }}>{err}</div>}
            <div style={{ display: 'flex', gap: 10, marginTop: 16 }}>
              <button className="btn" onClick={() => setStep(1)} style={{ flex: '0 0 auto' }}><Icon name="chevR" /></button>
              <button className="btn btn-gold" style={{ flex: 1, padding: 13 }} onClick={start}>ابدأ الاستخدام ✓</button>
            </div>
          </div>
        )}

        <div style={{ textAlign: 'center', fontSize: 12, color: 'var(--muted)', marginTop: 16 }}>
          SAKINAH — كل المحتوى موثّق بالدليل
        </div>
      </div>
    </div>
  )
}
