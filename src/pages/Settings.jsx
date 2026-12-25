import React, { useState } from 'react'
import { useStore } from '../store.jsx'
import { getCoords, reverseGeocode } from '../lib/geo.js'
import { METHODS } from '../lib/prayer.js'
import { usePrayer } from '../prayer-context.jsx'
import { usePlayer } from '../player.jsx'
import Icon from '../components/Icon.jsx'
import { PageHead } from './Azkar.jsx'
import { BASE_URL } from '../lib/data.js'
import { Capacitor } from '@capacitor/core'
import { LocalNotifications } from '@capacitor/local-notifications'
import ChoiceMenu from '../components/ChoiceMenu.jsx'
import { Browser } from '@capacitor/browser'
import appPackage from '../../package.json'
import { fetchLatestAppRelease, isNewerVersion } from '../lib/app-update.js'

export default function Settings() {
  const { settings, set } = useStore()
  const prayer = usePrayer()
  const [exactPerm, setExactPerm] = useState('prompt')
  const [notifPerm, setNotifPerm] = useState(() => (
    Capacitor.isNativePlatform() ? 'prompt'
      : typeof window !== 'undefined' && 'Notification' in window ? Notification.permission : 'unsupported'
  ))
  React.useEffect(() => {
    if (Capacitor.isNativePlatform()) {
      LocalNotifications.checkPermissions().then((p) => setNotifPerm(p.display)).catch(() => {})
      LocalNotifications.checkExactNotificationSetting().then((p) => setExactPerm(p.exact_alarm)).catch(() => {})
    }
  }, [])
  const player = usePlayer()
  const [city, setCity] = useState(settings.city)
  const [country, setCountry] = useState(settings.country)
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState('')
  const [updateInfo, setUpdateInfo] = useState(null)
  const [updateChecking, setUpdateChecking] = useState(false)
  const [updateError, setUpdateError] = useState('')
  const currentVersion = appPackage.version || '1.1.0'

  const checkAppUpdate = async () => {
    setUpdateChecking(true)
    setUpdateError('')
    try {
      const release = await fetchLatestAppRelease()
      setUpdateInfo(release)
      if (!release) setUpdateError('لم يتم نشر إصدار رسمي حتى الآن.')
    } catch (error) {
      setUpdateError('تعذّر التحقق الآن. تأكد من اتصال الإنترنت ثم حاول مرة أخرى.')
    } finally {
      setUpdateChecking(false)
    }
  }

  React.useEffect(() => { checkAppUpdate() }, [])

  const installAppUpdate = async () => {
    const url = updateInfo?.apkUrl || updateInfo?.releaseUrl
    if (!url) return
    try {
      await Browser.open({ url })
    } catch {
      window.open(url, '_blank', 'noopener,noreferrer')
    }
  }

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
      let place = null
      try { place = await reverseGeocode(c.lat, c.lon) } catch {}
      const nextCity = place?.city || settings.city || 'موقعي الحالي'
      const nextCountry = place?.country || settings.country || 'مصر'
      set({ lat: c.lat, lon: c.lon, city: nextCity, country: nextCountry })
      setCity(nextCity); setCountry(nextCountry)
      setMsg(place?.city ? '✓ تم تحديد موقعك وحفظه تلقائيًا' : '✓ تم تحديد إحداثيات GPS. اسم المدينة لم يتوفر دون اتصال.')
    } catch (error) {
      const detail = String(error?.message || '')
      setMsg(detail.includes('location-permission-denied') ? 'إذن الموقع مرفوض. اسمح لـ SAKINAH بالموقع من إعدادات أندرويد.'
        : detail.includes('location-services-disabled') ? 'خدمة الموقع في الهاتف مغلقة. شغّل GPS من إعدادات الهاتف.'
        : detail.includes('location-timeout') ? 'لم يصل GPS إلى موقعك بعد. جرّب قرب نافذة أو في مكان مفتوح.'
        : 'تعذّر قراءة GPS. تأكد من تشغيل الموقع ومنح التطبيق إذن الموقع الدقيق ثم أعد المحاولة.')
    } finally {
      setBusy(false)
      setTimeout(() => setMsg(''), 3000)
    }
  }

  const toggleTheme = () => set({ theme: settings.theme === 'dark' ? 'light' : 'dark' })

  const resetAppearance = () => {
    if (confirm('إعادة المظهر والألوان والخلفية إلى الشكل الأصلي؟ لن يتم حذف القرآن أو العلامات أو آخر قراءة أو أي بيانات أخرى.')) {
      set({ theme: 'dark', accent: 'green', accentCustom: '', goldCustom: '',
        backgroundCustom: '', wallpaper: 'ornate', mushafStyle: 'madani', mushafPageSound: true })
      setMsg('✓ تمت استعادة المظهر الأصلي دون حذف بياناتك')
    }
  }

  return (
    <div>
      <PageHead title="الإعدادات" desc="الموقع وطريقة الحساب والقارئ والأذان والمظهر." />

      <div style={{ display: 'grid', gap: 16 }}>
        {/* app updates */}
        <div className="card" style={{ padding: '18px 22px' }}>
          <b style={{ fontSize: 15.5, display: 'flex', gap: 8, alignItems: 'center', marginBottom: 10 }}>
            <Icon name="download" size={18} style={{ color: 'var(--gold)' }} /> تحديث التطبيق
          </b>
          <div style={{ fontSize: 13, color: 'var(--muted)', lineHeight: 1.9 }}>
            الإصدار المثبّت: <b style={{ color: 'var(--text)' }}>{currentVersion}</b>
            {updateInfo && <span> · أحدث إصدار: <b style={{ color: 'var(--text)' }}>{updateInfo.version}</b></span>}
          </div>
          {updateInfo && isNewerVersion(updateInfo.version, currentVersion) ? (
            <div style={{ marginTop: 10 }}>
              <div style={{ color: 'var(--green)', fontWeight: 800, fontSize: 13.5 }}>يتوفر تحديث جديد لـ SAKINAH</div>
              <button className="btn btn-gold" style={{ marginTop: 10 }} onClick={installAppUpdate}>
                <Icon name="download" size={16} /> تحميل وتثبيت التحديث
              </button>
            </div>
          ) : updateInfo ? (
            <div style={{ marginTop: 8, color: 'var(--green)', fontSize: 13, fontWeight: 700 }}>✓ التطبيق محدّث إلى آخر إصدار</div>
          ) : null}
          {updateError && <div style={{ marginTop: 8, color: 'var(--muted)', fontSize: 12.5 }}>{updateError}</div>}
          <button className="btn" style={{ marginTop: 12 }} disabled={updateChecking} onClick={checkAppUpdate}>
            <Icon name="refresh" size={15} /> {updateChecking ? 'جارٍ فحص التحديثات...' : 'فحص التحديثات'}
          </button>
          <div style={{ marginTop: 9, color: 'var(--muted)', fontSize: 11.5, lineHeight: 1.8 }}>
            عند توفر إصدار موقّع بنفس مفتاح التطبيق، سيتم فتح صفحة التحميل. وافق على تثبيت APK من أندرويد؛ التحديث المتوافق يحافظ على إعداداتك وبياناتك.
          </div>
        </div>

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
            <ChoiceMenu label="طريقة حساب الصلاة" value={settings.method}
              onChange={(value) => set({ method: Number(value) })}
              options={METHODS.map((m) => ({ value: m.id, label: m.name }))} />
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
          <ChoiceMenu label="اختيار القارئ" value={settings.reciterId}
            onChange={(value) => player.setReciter(Number(value))}
            options={player.reciters.map((r) => ({ value: r.id, label: r.nameAr + (r.islamic ? ' ★' : '') }))} />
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
                  if (Capacitor.isNativePlatform()) {
                    LocalNotifications.requestPermissions().then((p) => {
                      setNotifPerm(p.display)
                      if (p.display === 'granted') prayer.refresh()
                    }).catch(() => {})
                  } else {
                    try { Notification.requestPermission().then((p) => setNotifPerm(p)).catch(() => {}) } catch {}
                  }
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
            {notifPerm !== 'granted' && notifPerm !== 'unsupported' && notifPerm !== 'denied' && (
              <button className="btn" onClick={() => {
                if (Capacitor.isNativePlatform()) {
                  LocalNotifications.requestPermissions().then((p) => { setNotifPerm(p.display); if (p.display === 'granted') prayer.refresh() }).catch(() => {})
                } else {
                  try { Notification.requestPermission().then((p) => setNotifPerm(p)).catch(() => {}) } catch {}
                }
              }}>
                <Icon name="bell" size={15} /> تفعيل الإشعارات
              </button>
            )}
            <span className="chip" style={notifPerm === 'denied' ? { color: 'var(--danger)' } : {}}>
              {notifPerm === 'granted' ? '✓ الإشعارات مسموحة'
                : notifPerm === 'denied' ? '✗ الإشعارات محظورة — فعّلها من إعدادات أندرويد'
                : notifPerm === 'unsupported' ? 'المتصفح لا يدعم الإشعارات'
                : 'الإشعارات: غير مفعّلة'}
            </span>
            {Capacitor.isNativePlatform() && (
              <span className="chip" style={exactPerm === 'denied' ? { color: 'var(--danger)' } : {}}>
                {exactPerm === 'granted' ? '✓ مواعيد دقيقة مسموحة' : 'التنبيهات الدقيقة تحتاج إذن أندرويد'}
              </span>
            )}
            {Capacitor.isNativePlatform() && exactPerm !== 'granted' && (
              <button className="btn" onClick={() => {
                LocalNotifications.changeExactNotificationSetting()
                  .then((p) => { setExactPerm(p.exact_alarm); prayer.refresh() }).catch(() => {})
              }}>
                <Icon name="clock" size={15} /> السماح بمواعيد الأذان الدقيقة
              </button>
            )}
          </div>
          <div style={{ fontSize: 12.5, color: 'var(--muted)', marginTop: 10, lineHeight: 1.9 }}>
            في نسخة Android يُجدول تذكير قبل الصلاة بخمس دقائق، ثم تنبيه عند دخول الوقت، للشهر الحالي والشهر التالي.\n            يلزم السماح بالإشعارات والتنبيهات الدقيقة من إعدادات أندرويد. صوت الأذان في الخلفية يعتمد على قناة إشعارات أندرويد؛\n            وقد يتحكم النظام في مستوى الصوت أو مدة تشغيله. في المتصفح يجب إبقاء الصفحة مفتوحة حتى تعمل التنبيهات والصوت.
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

          <div style={{ marginTop: 16 }}>
            <div style={{ fontSize: 13.5, fontWeight: 800, marginBottom: 9 }}>خلفية التطبيق</div>
            <div style={{ display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}>
              <label style={{ display: 'flex', gap: 8, alignItems: 'center', fontSize: 13, fontWeight: 700 }}>
                لون الخلفية
                <input type="color" value={settings.backgroundCustom || (settings.theme === 'dark' ? '#0a1410' : '#f5efe2')}
                  onChange={(e) => set({ backgroundCustom: e.target.value })}
                  style={{ width: 58, height: 42, border: '1px solid var(--border)', borderRadius: 10, padding: 2, background: 'var(--surface)' }} />
              </label>
              <button className={'btn ' + ((settings.wallpaper || 'ornate') === 'ornate' ? 'btn-gold' : '')}
                onClick={() => set({ wallpaper: 'ornate' })}>زخارف إسلامية</button>
              <button className={'btn ' + (settings.wallpaper === 'minimal' ? 'btn-gold' : '')}
                onClick={() => set({ wallpaper: 'minimal' })}>هادئة</button>
              <button className={'btn ' + (settings.wallpaper === 'stars' ? 'btn-gold' : '')}
                onClick={() => set({ wallpaper: 'stars' })}>نجوم</button>
              <button className={'btn ' + (settings.wallpaper === 'none' ? 'btn-gold' : '')}
                onClick={() => set({ wallpaper: 'none' })}>بدون زخرفة</button>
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
                ['royal', 'ملكي داكن', "'Amiri Quran', serif"],
                ['rose', 'وردي هادئ', "'Noto Naskh Arabic', serif"],
                ['midnight', 'ليلي فاخر', "'Scheherazade New', serif"],
                ['parchment', 'رق قديم', "'Amiri Quran', serif"],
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

        <div className="card transfer-card" style={{ padding: '20px 22px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 10 }}>
            <span className="transfer-mark">✦</span>
            <div><b style={{ fontSize: 16 }}>رقم التحويل</b><div style={{ color: 'var(--muted)', fontSize: 12.5 }}>استخدم الرقم التالي للتحويل</div></div>
          </div>
          <div dir="ltr" style={{ fontSize: 25, fontWeight: 900, letterSpacing: 1.5, textAlign: 'center', padding: '13px 8px', borderRadius: 14, background: 'var(--surface-2)', border: '1px solid var(--border)' }}>01208721657</div>
          <button className="btn btn-gold" style={{ width: '100%', marginTop: 12 }} onClick={() => { navigator.clipboard?.writeText('01208721657').then(() => setMsg('تم نسخ رقم التحويل')).catch(() => setMsg('01208721657')) }}>
            <Icon name="copy" size={16} /> نسخ الرقم
          </button>
          {msg && <div style={{ color: 'var(--gold)', fontSize: 12.5, marginTop: 8 }}>{msg}</div>}
        </div>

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
          <button className="btn" style={{ marginTop: 14 }} onClick={resetAppearance}>
            <Icon name="refresh" size={15} /> إعادة ضبط المظهر فقط
          </button>
        </div>
      </div>
    </div>
  )
}
