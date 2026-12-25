import React, { useState } from 'react'
import { useStore } from '../store.jsx'
import { getCoords, reverseGeocode } from '../lib/geo.js'
import { METHODS } from '../lib/prayer.js'
import { usePrayer } from '../prayer-context.jsx'
import { usePlayer } from '../player.jsx'
import Icon from '../components/Icon.jsx'
import { PageHead } from './Azkar.jsx'
import SupportCard from '../components/SupportCard.jsx'
import { BASE_URL } from '../lib/data.js'

export default function Settings() {
  const { settings, set } = useStore()
  const prayer = usePrayer()
  const [notifPerm, setNotifPerm] = useState(() => (
    typeof window !== 'undefined' && 'Notification' in window ? Notification.permission : 'unsupported'
  ))
  const player = usePlayer()
  const [city, setCity] = useState(settings.city)
  const [country, setCountry] = useState(settings.country)
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState('')

  const saveCity = () => {
    if (!city.trim() || !country.trim()) return
    set({ city: city.trim(), country: country.trim(), lat: null, lon: null })
    setMsg('✓ حُفظت المدينة — جارٍ تحديث المواقيت')
    setTimeout(() => setMsg(''), 2500)
  }

  const useGps = async () => {
    setBusy(true); setMsg('')
    try {
      const c = await getCoords()
      const r = await reverseGeocode(c.lat, c.lon)
      set({ lat: c.lat, lon: c.lon, city: r.city || settings.city, country: r.country || settings.country })
      setCity(r.city || settings.city); setCountry(r.country || settings.country)
      setMsg('✓ حُدّث الموقع تلقائيًا')
    } catch {
      setMsg('تعذّر تحديد الموقع. اسمح للتطبيق باستخدام الموقع من إعدادات أندرويد ثم جرّب مرة أخرى.')
    } finally {
      setBusy(false)
      setTimeout(() => setMsg(''), 3000)
    }
  }

  const toggleTheme = () => set({ theme: settings.theme === 'dark' ? 'light' : 'dark' })

  const reset = () => {
    if (confirm('هل تريد إعادة ضبط كل إعدادات التطبيق؟')) {
      localStorage.clear()
      location.reload()
    }
  }

  return (
    <div>
      <PageHead title="الإعدادات" desc="الموقع وطريقة الحساب والقارئ والأذان والمظهر." />

      <div style={{ display: 'grid', gap: 16 }}>
        {/* location */}
        <div className="card" style={{ padding: '18px 22px' }}>
          <b style={{ fontSize: 15.5, display: 'flex', gap: 8, alignItems: 'center', marginBottom: 12 }}>
            <Icon name="pin" size={18} style={{ color: 'var(--gold)' }} /> الموقع
          </b>
          <div className="grid-2">
            <label style={{ fontSize: 13, fontWeight: 700, color: 'var(--muted)' }}>
              المدينة
              <input className="input" style={{ marginTop: 6 }} value={city} onChange={(e) => setCity(e.target.value)} placeholder="Giza" />
            </label>
            <label style={{ fontSize: 13, fontWeight: 700, color: 'var(--muted)' }}>
              الدولة
              <input className="input" style={{ marginTop: 6 }} value={country} onChange={(e) => setCountry(e.target.value)} placeholder="Egypt" />
            </label>
          </div>
          <div style={{ display: 'flex', gap: 10, marginTop: 14, flexWrap: 'wrap' }}>
            <button className="btn btn-green" onClick={useGps} disabled={busy}>
              <Icon name="gps" size={16} /> {busy ? 'جارٍ التحديد...' : 'تحديد تلقائيًا'}
            </button>
            <button className="btn btn-gold" onClick={saveCity}>حفظ المدينة</button>
            {settings.lat != null && (
              <span className="chip">إحداثيات محفوظة: {settings.lat.toFixed(3)}, {settings.lon.toFixed(3)}</span>
            )}
          </div>
          {msg && <div style={{ marginTop: 10, fontSize: 13.5, fontWeight: 700, color: 'var(--green)' }}>{msg}</div>}
        </div>

        {/* prayer calc */}
        <div className="card" style={{ padding: '18px 22px' }}>
          <b style={{ fontSize: 15.5, display: 'flex', gap: 8, alignItems: 'center', marginBottom: 12 }}>
            <Icon name="clock" size={18} style={{ color: 'var(--gold)' }} /> حساب المواقيت
          </b>
          <label style={{ fontSize: 13, fontWeight: 700, color: 'var(--muted)' }}>
            طريقة الحساب
            <select className="input" style={{ marginTop: 6 }} value={settings.method}
              onChange={(e) => set({ method: Number(e.target.value) })}>
              {METHODS.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
            </select>
          </label>
          <div style={{ display: 'flex', gap: 10, marginTop: 14, alignItems: 'center', flexWrap: 'wrap' }}>
            <span style={{ fontSize: 13, fontWeight: 700, color: 'var(--muted)' }}>مذهب العصر:</span>
            <button className={'btn ' + (settings.school === 0 ? 'btn-green' : '')} style={{ padding: '8px 18px' }}
              onClick={() => set({ school: 0 })}>شافعي</button>
            <button className={'btn ' + (settings.school === 1 ? 'btn-green' : '')} style={{ padding: '8px 18px' }}
              onClick={() => set({ school: 1 })}>حنفي</button>
          </div>
          <div style={{ fontSize: 12.5, color: 'var(--muted)', marginTop: 12 }}>
            المواقيت الحالية لـ{settings.city}: {prayer.times ? Object.entries(prayer.times).map(([k, v]) => `${k} ${v}`).join(' · ') : '…'}
          </div>
        </div>

        {/* reciter */}
        <div className="card" style={{ padding: '18px 22px' }}>
          <b style={{ fontSize: 15.5, display: 'flex', gap: 8, alignItems: 'center', marginBottom: 12 }}>
            <Icon name="mic" size={18} style={{ color: 'var(--gold)' }} /> القارئ المفضل (٤٠ قارئًا)
          </b>
          <select className="input" value={settings.reciterId} onChange={(e) => player.setReciter(Number(e.target.value))}>
            {player.reciters.map((r) => (
              <option key={r.id} value={r.id}>{r.nameAr}{r.islamic ? ' ★' : ''}</option>
            ))}
          </select>
          <div style={{ fontSize: 12.5, color: 'var(--muted)', marginTop: 8 }}>
            ★ = يدعم الاستماع آية آية مع تحديد الآية المسموعة. يمكنك تغييره أيضًا من داخل المصحف.
          </div>
        </div>

        {/* adhan */}
        <div className="card" style={{ padding: '18px 22px' }}>
          <b style={{ fontSize: 15.5, display: 'flex', gap: 8, alignItems: 'center', marginBottom: 12 }}>
            <Icon name="adhan" size={18} style={{ color: 'var(--gold)' }} /> الأذان التلقائي
          </b>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <button className={'btn ' + (settings.autoAdhan ? 'btn-green' : '')} style={{ padding: '10px 18px' }}
              onClick={() => {
                const next = !settings.autoAdhan
                set({ autoAdhan: next })
                if (next) {
                  try { Notification.requestPermission().then((p) => setNotifPerm(p)).catch(() => {}) } catch {}
                  // فتح مسار الصوت بموافقة المستخدم: نغمة أذان قصيرة
                  try {
                    const a = new Audio(`${BASE_URL}audio/adhan/makkah-haram.mp3`)
                    a.volume = 0.25
                    a.play().then(() => { setTimeout(() => { try { a.pause() } catch {} }, 1500) }).catch(() => {})
                  } catch {}
                }
              }}>
              <Icon name="bell" size={16} /> {settings.autoAdhan ? 'الأذان التلقائي مُفعّل' : 'تفعيل الأذان التلقائي'}
            </button>
            <span className="chip">الأذان: {settings.adhanId}</span>
            <a href="#/adhan" className="btn" style={{ textDecoration: 'none' }}>تغيير صوت الأذان</a>
            {'Notification' in window && notifPerm !== 'granted' && notifPerm !== 'unsupported' && notifPerm !== 'denied' && (
              <button className="btn" onClick={() => { try { Notification.requestPermission().then((p) => setNotifPerm(p)).catch(() => {}) } catch {} }}>
                <Icon name="bell" size={15} /> تفعيل الإشعارات
              </button>
            )}
            <span className="chip" style={notifPerm === 'denied' ? { color: 'var(--danger)' } : {}}>
              {notifPerm === 'granted' ? '✓ الإشعارات مسموحة'
                : notifPerm === 'denied' ? '✗ الإشعارات محظورة — فعّلها من إعدادات المتصفح'
                : notifPerm === 'unsupported' ? 'المتصفح لا يدعم الإشعارات'
                : 'الإشعارات: غير مفعّلة'}
            </span>
          </div>
          <div style={{ fontSize: 12.5, color: 'var(--muted)', marginTop: 10, lineHeight: 1.9 }}>
            عند دخول وقت كل صلاة يُشغَّل الأذان المختار تلقائيًا مع إشعار في الجهاز.
            <b style={{ color: 'var(--text)' }}> اترك التاب مفتوحًا أو ثبّت التطبيق</b> حتى يصل الأذان في وقتها،
            وإذا منع المتصفح التشغيل التلقائي تظهر نافذة كبيرة بزر «تشغيل الأذان».
          </div>
        </div>

        {/* appearance */}
        <div className="card" style={{ padding: '18px 22px' }}>
          <b style={{ fontSize: 15.5, display: 'flex', gap: 8, alignItems: 'center', marginBottom: 12 }}>
            <Icon name="theme" size={18} style={{ color: 'var(--gold)' }} /> المظهر
          </b>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <button className={'btn ' + (settings.theme === 'dark' ? 'btn-gold' : '')} style={{ padding: '10px 22px' }}
              onClick={() => set({ theme: 'dark' })}><Icon name="moon" size={16} /> داكن</button>
            <button className={'btn ' + (settings.theme === 'light' ? 'btn-gold' : '')} style={{ padding: '10px 22px' }}
              onClick={() => set({ theme: 'light' })}><Icon name="sun" size={16} /> فاتح</button>
          </div>

          {/* ألوان التطبيق */}
          <div style={{ marginTop: 16 }}>
            <div style={{ fontSize: 13.5, fontWeight: 800, marginBottom: 9 }}>لون التطبيق</div>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              {[
                ['green', 'أخضر ذهبي', '#35b97f'],
                ['maroon', 'عنابي', '#c0395b'],
                ['blue', 'أزرق', '#3b82d6'],
                ['purple', 'بنفسجي', '#8b6fe0'],
                ['teal', 'فيروزي', '#12a5a0'],
              ].map(([id, label, color]) => (
                <button key={id} className={'btn ' + (settings.accent === id ? 'btn-gold' : '')}
                  style={{ padding: '9px 15px', display: 'flex', gap: 8, alignItems: 'center' }}
                  onClick={() => set({ accent: id, accentCustom: '' })}>
                  <span style={{ width: 16, height: 16, borderRadius: '50%', background: color, border: '2px solid color-mix(in srgb, var(--green) 50%, transparent)', display: 'inline-block' }} />
                  {label}
                </button>
              ))}
            </div>
          </div>

          {/* ألوان مخصصة كاملة (RGB) */}
          <div style={{ marginTop: 14 }}>
            <div style={{ fontSize: 13.5, fontWeight: 800, marginBottom: 9 }}>🎨 ألوانك الخاصة — اختر أي لون تريده (RGB)</div>
            <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap', alignItems: 'flex-end' }}>
              <label style={{ display: 'grid', gap: 6 }}>
                <span style={{ fontSize: 12.5, fontWeight: 700, color: 'var(--muted)' }}>اللون الأساسي (الأزرار والخلفيات الملوّنة)</span>
                <span style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                  <input type="color" value={settings.accentCustom || '#35b97f'}
                    onChange={(e) => set({ accentCustom: e.target.value })}
                    style={{ width: 66, height: 44, padding: 0, border: '1.5px solid var(--border)', borderRadius: 12, background: 'var(--surface-2)', cursor: 'pointer' }} />
                  <span style={{ fontSize: 13, fontWeight: 800, color: settings.accentCustom || 'var(--muted)' }}>
                    {settings.accentCustom ? settings.accentCustom.toUpperCase() : 'الأخضر الأصلي'}
                  </span>
                </span>
              </label>
              <label style={{ display: 'grid', gap: 6 }}>
                <span style={{ fontSize: 12.5, fontWeight: 700, color: 'var(--muted)' }}>لون التذهيب (الذهبي)</span>
                <span style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                  <input type="color" value={settings.goldCustom || '#d8b35b'}
                    onChange={(e) => set({ goldCustom: e.target.value })}
                    style={{ width: 66, height: 44, padding: 0, border: '1.5px solid var(--border)', borderRadius: 12, background: 'var(--surface-2)', cursor: 'pointer' }} />
                  <span style={{ fontSize: 13, fontWeight: 800, color: settings.goldCustom || 'var(--muted)' }}>
                    {settings.goldCustom ? settings.goldCustom.toUpperCase() : 'الذهبي الأصلي'}
                  </span>
                </span>
              </label>
              {(settings.accentCustom || settings.goldCustom) && (
                <button className="btn" style={{ padding: '11px 18px' }} onClick={() => set({ accentCustom: '', goldCustom: '' })}>
                  ↺ استعادة الألوان الأصلية
                </button>
              )}
            </div>
            <div style={{ fontSize: 12, color: 'var(--muted)', marginTop: 8, lineHeight: 1.8 }}>
              يُطبَّق اللون على كامل التطبيق فورًا: الأزرار والخلفيات والتذهيب والأيقونات والتنقل — أي لون من الألوان الـ16 مليون.
            </div>
          </div>

          {/* شكل المصحف */}
          <div style={{ marginTop: 16 }}>
            <div style={{ fontSize: 13.5, fontWeight: 800, marginBottom: 9 }}>شكل المصحف (الخط)</div>
            <div className="grid-3" style={{ gap: 8 }}>
              {[
                ['madani', 'المصحف المدني', "'Amiri Quran', serif"],
                ['makki', 'مصحف مكة', "'Amiri Quran', serif"],
                ['uthmani', 'العثماني', "'Scheherazade New', serif"],
                ['kufi', 'الكوفي', "'Noto Kufi Arabic', sans-serif"],
                ['kufi2', 'كوفي حديث', "'Reem Kufi', sans-serif"],
                ['naskh', 'النسخ', "'Noto Naskh Arabic', serif"],
                ['ruqaa', 'الديواني (رقعة)', "'Aref Ruqaa', serif"],
              ].map(([id, label, font]) => (
                <button key={id} className={'btn ' + (settings.mushafStyle === id ? 'btn-gold' : '')}
                  style={{ padding: '12px 14px', textAlign: 'center', display: 'grid', gap: 4 }}
                  onClick={() => set({ mushafStyle: id })}>
                  <span style={{ fontFamily: font, fontSize: 21 }}>الرحمن</span>
                  <span style={{ fontSize: 12.5, fontWeight: 700 }}>{label}</span>
                </button>
              ))}
            </div>
            <div style={{ fontSize: 12, color: 'var(--muted)', marginTop: 8 }}>
              يُطبَّق فورًا على صفحات القراءة في المصحف.
            </div>
          </div>
        </div>

        {/* دعم واستمرار */}
        <SupportCard />

        {/* danger / info */}
        <div className="card" style={{ padding: '18px 22px' }}>
          <b style={{ fontSize: 15.5, display: 'flex', gap: 8, alignItems: 'center', marginBottom: 10 }}>
            <Icon name="info" size={18} style={{ color: 'var(--gold)' }} /> عن التطبيق
          </b>
          <div style={{ fontSize: 13.5, color: 'var(--muted)', lineHeight: 2.1 }}>
            <b style={{ color: 'var(--text)' }}>SAKINAH</b> — تطبيق إسلامي شامل: المصحف بتشريكه الكامل،
            التفسير الميسر (مجمع الملك فهد)، ٤٠ قارئًا، الأذكار والأدعية بأسانيدها، ٥١ أذانًا بصوت أشهر المؤذنين، ويُحفظ التطبيق للعمل بدون إنترنت بعد أول زيارة،96 فتوى من إسلام ويب وإسلام سؤال وجواب،
            مواقيت الصلاة مع العدّاد التلقائي، أقرب المساجد، اتجاه القبلة، أسماء الله الحسنى، والفضائل — كل نص
            ديني مرفق بمصدره.
            <br />المواقيت: Aladhan API · المساجد: OpenStreetMap · المصحف والتفسير: مصادر موثوقة مفتوحة.
          </div>
          <button className="btn" style={{ marginTop: 14, color: 'var(--danger)' }} onClick={reset}>
            <Icon name="refresh" size={15} /> إعادة ضبط التطبيق
          </button>
        </div>
      </div>
    </div>
  )
}
