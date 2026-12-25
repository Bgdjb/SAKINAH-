import React, { useEffect, useState, useRef } from 'react'
import { App as CapacitorApp } from '@capacitor/app'
import { Capacitor } from '@capacitor/core'
import { LocalNotifications } from '@capacitor/local-notifications'
import { Routes, Route, NavLink, useLocation, useNavigate } from 'react-router-dom'
import { StoreProvider, useStore } from './store.jsx'
import { PrayerProvider, usePrayer } from './prayer-context.jsx'
import { PlayerProvider, usePlayer } from './player.jsx'
import Icon from './components/Icon.jsx'
import { checkAdhanTrigger, fetchMonth, REAL_PRAYERS } from './lib/prayer.js'
import { loadJSON, fmtTime, BASE_URL } from './lib/data.js'

import Welcome from './pages/Welcome.jsx'
import Home from './pages/Home.jsx'
import Quran from './pages/Quran.jsx'
import Azkar from './pages/Azkar.jsx'
import Duas from './pages/Duas.jsx'
import AdhanPage from './pages/AdhanPage.jsx'
import Prayer from './pages/Prayer.jsx'
import Mosques from './pages/Mosques.jsx'
import Qibla from './pages/Qibla.jsx'
import Names from './pages/Names.jsx'
import Virtues from './pages/Virtues.jsx'
import Tasbih from './pages/Tasbih.jsx'
import Settings from './pages/Settings.jsx'
import NoorJourney from './game/NoorJourney.jsx'
import Hadith from './pages/Hadith.jsx'
import Sunnah from './pages/Sunnah.jsx'
import Fatwa from './pages/Fatwa.jsx'
import Guide from './pages/Guide.jsx'
import Assistant from './pages/Assistant.jsx'
import Tour360 from './pages/Tour360.jsx'
import DownloadPage from './pages/DownloadPage.jsx'
import Zakat from './pages/Zakat.jsx'
import Watch from './pages/Watch.jsx'
import { mountYT } from './lib/yt.js'

const NAV_GROUPS = [
  {
    title: 'العبادات', items: [
      { to: '/prayer', icon: 'clock', label: 'مواقيت الصلاة' },
      { to: '/adhan', icon: 'adhan', label: 'الأذانات' },
      { to: '/qibla', icon: 'qibla', label: 'اتجاه القبلة' },
      { to: '/mosques', icon: 'mosque', label: 'أقرب المساجد' },
      { to: '/tasbih', icon: 'beads', label: 'السبحة الإلكترونية' },
      { to: '/zakat', icon: 'zakat', label: 'حاسبة الزكاة' },
      { to: '/guide', icon: 'guide', label: 'دليل العبادة' },
      { to: '/sunnah', icon: 'pray', label: 'السنن النبوية' },
    ],
  },
  {
    title: 'القرآن والذكر', items: [
      { to: '/quran', icon: 'quran', label: 'المصحف الشريف' },
      { to: '/azkar', icon: 'azkar', label: 'الأذكار' },
      { to: '/duas', icon: 'duas', label: 'الأدعية' },
    ],
  },
  {
    title: 'المعرفة والتوثيق', items: [
      { to: '/names', icon: 'crown', label: 'أسماء الله الحسنى' },
      { to: '/virtues', icon: 'shield', label: 'الفضائل والأحاديث' },
      { to: '/hadith', icon: 'hadith', label: 'الحديث الصحيح' },
      { to: '/fatwa', icon: 'fatwa', label: 'الفتاوى' },
      { to: '/assistant', icon: 'spark', label: 'اسأل SAKINAH' },
    ],
  },
  {
    title: 'استكشف والأدوات', items: [
      { to: '/tour360', icon: 'camera', label: 'جولات360' },
      { to: '/download', icon: 'download', label: 'مركز التحميل' },
      { to: '/game', icon: 'game', label: 'رحلة النور' },
      { to: '/watch', icon: 'clock', label: 'ساعة الصلاة (ساعة ذكية)' },
      { to: '/settings', icon: 'gear', label: 'الإعدادات' },
    ],
  },
]
const NAV = NAV_GROUPS.flatMap((g) => g.items)

const BOTTOM = [
  { to: '/', icon: 'home', label: 'الرئيسية', end: true },
  { to: '/quran', icon: 'quran', label: 'المصحف' },
  { to: '/azkar', icon: 'azkar', label: 'الأذكار' },
  { to: '/prayer', icon: 'clock', label: 'المواقيت' },
]

function AdhanEngine() {
  const { settings } = useStore()
  const prayer = usePrayer()
  const [pending, setPending] = useState(null)
  const [active, setActive] = useState(null)   // {prayer, adhan, mode: 'audio' | 'yt'}
  const [note, setNote] = useState('')
  const audioRef = useRef(null)
  const ytRef = useRef(null)
  const adhansRef = useRef(null)

  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return
    let cancelled = false
    let appListener
    const syncNativeReminders = async () => {
      try {
        // Separate Android channels: full adhan sound at prayer time, gentle reminder 5 minutes earlier.
        await LocalNotifications.createChannel({
          id: 'sakinah-adhan-v2',
          name: 'أذان الصلاة',
          description: 'تنبيه وقت الصلاة بصوت الأذان',
          importance: 5,
          visibility: 1,
          sound: 'adhan',
          vibration: true,
        })
        await LocalNotifications.createChannel({
          id: 'sakinah-reminder-v2',
          name: 'تذكير قبل الصلاة',
          description: 'تذكير قبل دخول وقت الصلاة بخمس دقائق',
          importance: 4,
          visibility: 1,
          vibration: true,
        })
        const pending = await LocalNotifications.getPending()
        const old = (pending.notifications || []).filter((n) => n.id >= 400000 && n.id < 440000)
        if (old.length) await LocalNotifications.cancel({ notifications: old.map((n) => ({ id: n.id })) })
        if (!settings.autoAdhan || !prayer.times) return
        const permission = await LocalNotifications.checkPermissions()
        if (permission.display !== 'granted') return
        const now = new Date()
        const currentMonth = { month: now.getMonth() + 1, year: now.getFullYear() }
        const nextDate = new Date(now.getFullYear(), now.getMonth() + 1, 1)
        const nextMonth = { month: nextDate.getMonth() + 1, year: nextDate.getFullYear() }
        const query = (x) => fetchMonth({
          lat: settings.lat, lon: settings.lon, city: settings.city, country: settings.country,
          month: x.month, year: x.year, method: settings.method, school: settings.school,
        })
        const results = await Promise.allSettled([query(currentMonth), query(nextMonth)])
        if (cancelled) return
        const notices = []
        const addDay = (period, day, times) => {
          for (let i = 0; i < REAL_PRAYERS.length; i++) {
            const prayerItem = REAL_PRAYERS[i]
            const [hour, minute] = String(times[prayerItem.key] || '').split(':').map(Number)
            if (!Number.isFinite(hour) || !Number.isFinite(minute)) continue
            const at = new Date(period.year, period.month - 1, day, hour, minute, 0, 0)
            if (at <= now) continue
            const baseId = 400000 + period.month * 1000 + day * 10 + i
            const reminderAt = new Date(at.getTime() - 5 * 60 * 1000)
            if (reminderAt > now) {
              notices.push({
                id: baseId + 20000,
                title: 'اقترب موعد الصلاة',
                body: 'باقي خمس دقائق على صلاة ' + prayerItem.ar,
                schedule: { at: reminderAt, allowWhileIdle: true },
                channelId: 'sakinah-reminder-v2',
              })
            }
            notices.push({
              id: baseId,
              title: 'حان وقت صلاة ' + prayerItem.ar,
              body: 'SAKINAH — حان الآن وقت الصلاة',
              schedule: { at, allowWhileIdle: true },
              channelId: 'sakinah-adhan-v2',
            })
          }
        }
        for (let m = 0; m < results.length; m++) {
          if (results[m].status !== 'fulfilled') continue
          const period = m === 0 ? currentMonth : nextMonth
          for (const day of results[m].value) addDay(period, day.day, day.times)
        }
        if (results[0].status !== 'fulfilled') addDay(currentMonth, now.getDate(), prayer.times)
        if (!cancelled && notices.length) await LocalNotifications.schedule({ notifications: notices })
      } catch (error) {
        // Do not hide this behind a fake success; Settings exposes the notification and exact-alarm permissions.
        console.warn('SAKINAH prayer reminder scheduling failed:', error)
      }
    }
    syncNativeReminders()
    CapacitorApp.addListener('appStateChange', ({ isActive }) => {
      if (isActive) syncNativeReminders()
    }).then((handle) => { appListener = handle }).catch(() => {})
    return () => { cancelled = true; appListener?.remove() }
  }, [settings.autoAdhan, settings.lat, settings.lon, settings.city, settings.country, settings.method, settings.school, prayer.times])

  const close = () => {
    try { audioRef.current?.pause() } catch {}
    try { ytRef.current?.destroy() } catch {}
    ytRef.current = null
    setActive(null); setNote(''); setPending(null)
  }

  // تشغيل أذان محلي مع حماية من الحظر
  const playLocal = (p, file, fallbackNote) => {
    const name = String(file || 'makkah-haram')
    const filename = name.endsWith('.mp3') ? name : name + '.mp3'
    const el = new Audio(`${BASE_URL}audio/adhan/${filename}`)
    audioRef.current = el
    el.play().then(() => { setNote(fallbackNote || ''); setActive({ prayer: p, adhan: null, mode: 'audio' }) })
      .catch(() => setPending(p))
  }

  useEffect(() => {
    if (!settings.autoAdhan || !prayer.times || Capacitor.isNativePlatform()) return
    const check = () => {
      try {
        const key = 'sakinah-adhan-fired'
        const fired = JSON.parse(localStorage.getItem(key) || '{}')
        const today = new Date().toDateString()
        for (const k of Object.keys(fired)) if (k !== today) delete fired[k]
        const shifted = { ...prayer.times }
        for (const p of REAL_PRAYERS) {
          const [h, m] = String(prayer.times[p.key]).split(':').map(Number)
          const before = new Date(2000, 0, 1, h, m - 5, 0)
          shifted[p.key] = before.getHours().toString().padStart(2, '0') + ':' + before.getMinutes().toString().padStart(2, '0')
        }
        const reminders = checkAdhanTrigger(shifted, new Date(), 45)
        for (const p of reminders) {
          const mark = 'before-' + p.key
          if ((fired[today] || []).includes(mark)) continue
          fired[today] = [...(fired[today] || []), mark]
          try {
            if ('Notification' in window && Notification.permission === 'granted') {
              new Notification('اقترب موعد الصلاة', {
                body: 'باقي خمس دقائق على صلاة ' + p.ar,
                icon: BASE_URL + 'icon.png',
              })
            }
          } catch {}
        }
        const due = checkAdhanTrigger(prayer.times, new Date(), 300)
        for (const p of due) {
          const mark = 'at-' + p.key
          if ((fired[today] || []).includes(mark)) continue
          fired[today] = [...(fired[today] || []), mark]
          fire(p)
        }
        localStorage.setItem(key, JSON.stringify(fired))
      } catch {}
    }
    const fire = async (p) => {
      try {
        if ('Notification' in window && Notification.permission === 'granted') {
          new Notification('حان الآن وقت صلاة ' + p.ar, {
            body: 'SAKINAH',
            icon: BASE_URL + 'icon.png',
          })
        }
      } catch {}
      try {
        if (!adhansRef.current) adhansRef.current = await loadJSON('adhans')
        const adhan = adhansRef.current.find((a) => a.id === settings.adhanId) || adhansRef.current[0]
        playLocal(p, adhan?.fallback || adhan?.file || 'makkah-haram.mp3')
      } catch {
        playLocal(p)
      }
    }
    check()
    const id = setInterval(check, 15000)
    const onVis = () => { if (!document.hidden) check() }
    document.addEventListener('visibilitychange', onVis)
    return () => { clearInterval(id); document.removeEventListener('visibilitychange', onVis) }
  }, [prayer.times, settings.autoAdhan, settings.adhanId])

  // بث أذان المسجد النبوي (يوتيوب) مع رجوع للأذان المحلي عند التعذّر
  useEffect(() => {
    if (!active || active.mode !== 'yt') return
    let alive = true
    const box = document.getElementById('adhan-yt-box')
    if (!box) return
    mountYT(box, active.adhan.youtube, {
      onEnd: close,
      onError: () => {
        if (!alive) return
        try { ytRef.current?.destroy() } catch {}
        ytRef.current = null
        const p = active.prayer
        const fb = active.adhan.fallback || 'makkah-haram'
        setActive(null)
        setTimeout(() => {
          playLocal(p, fb, 'تعذّر البث البعيد — شُغَّل الأذان المحلي البديل (الحرم المكي)')
        }, 50)
      },
    })
      .then((h) => { if (alive) ytRef.current = h; else h.destroy() })
      .catch(() => {
        if (!alive) return
        const p = active.prayer
        const fb = active.adhan.fallback || 'makkah-haram'
        setActive(null)
        setTimeout(() => {
          playLocal(p, fb, 'تعذّر تحميل مشغّل البث — شُغَّل الأذان المحلي البديل (الحرم المكي)')
        }, 50)
      })
    return () => { alive = false }
  }, [active])

  if (pending) {
    // المتصفح منع التشغيل التلقائي → نافذة كبيرة بزر واحد تفتح الأذان فورًا
    return (
      <div className="adhan-overlay" style={{ zIndex: 130 }}>
        <div className="adhan-overlay-card" style={{ cursor: 'pointer' }}
          onClick={() => {
            const p = pending; setPending(null)
            try { Notification.requestPermission().catch(() => {}) } catch {}
            const fb = settings.adhanId === 'madinah-nabawi-qusas' ? 'makkah-haram' : undefined
            playLocal(p, fb, fb ? 'شُغَّل الأذان المحلي البديل (الحرم المكي)' : '')
          }}>
          <div style={{ fontSize: 44, textAlign: 'center' }}>🕌</div>
          <b style={{ fontSize: 17 }}>حان الآن وقت صلاة {pending.ar}</b>
          <span style={{ fontSize: 13.5, color: 'var(--muted)', textAlign: 'center', lineHeight: 1.9 }}>
            المُتصفح منع التشغيل التلقائي — اضغط في أي مكان لتشغيل الأذان الآن
          </span>
          <button className="btn btn-gold" style={{ marginTop: 4, fontSize: 15, padding: '11px 26px' }}>
            🔊 تشغيل الأذان
          </button>
        </div>
      </div>
    )
  }

  if (active) {
    return (
      <div className="adhan-overlay">
        <div className="adhan-overlay-card">
          {active.mode === 'yt' ? (
            <div className="yt-wrap" style={{ width: 280, height: 158, borderRadius: 12, overflow: 'hidden', margin: '0 auto' }}>
              <div id="adhan-yt-box" style={{ width: '100%', height: '100%' }} />
            </div>
          ) : (
            <div style={{ fontSize: 40, textAlign: 'center' }}>🕌</div>
          )}
          <b style={{ fontSize: 16 }}>أذان {active.prayer?.ar || 'الصلاة'}</b>
          <span style={{ fontSize: 13, color: 'var(--muted)', textAlign: 'center', lineHeight: 1.8 }}>
            {active.adhan ? `${active.adhan.title} — ${active.adhan.muezzin}` : 'الأذان المنصوب'}
          </span>
          {note && <span style={{ fontSize: 12.5, color: 'var(--gold-2, #e7c777)', textAlign: 'center' }}>{note}</span>}
          <button className="btn btn-gold" onClick={close} style={{ marginTop: 6 }}>إيقاف الأذان</button>
        </div>
      </div>
    )
  }
  return null
}

function PlayerBar() {
  const { st, toggle, stop, next, prev, seek, reciter } = usePlayer()
  if (!st.surah) return null
  const pct = st.duration ? (st.current / st.duration) * 100 : 0
  return (
    <div className="player-bar">
      <div className="progress"><div style={{ width: pct + '%' }} /></div>
      <button className="btn btn-icon btn-ghost" onClick={prev} title="السابق"><Icon name="prev" /></button>
      <button className="play-fab" onClick={toggle}>
        <Icon name={st.playing ? 'pause' : 'play'} size={22} />
      </button>
      <button className="btn btn-icon btn-ghost" onClick={next} title="التالي"><Icon name="next" /></button>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontWeight: 800, fontSize: 14, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
          {st.mode === 'ayah' && st.ayah ? `سورة رقم ${st.surah} — الآية ${st.ayah}` : `سورة رقم ${st.surah}`}
        </div>
        <div style={{ fontSize: 12, color: 'var(--muted)', display: 'flex', gap: 8, alignItems: 'center' }}>
          <span>{reciter?.nameAr || reciter?.name || ''}</span>
          <span>•</span>
          <span style={{ fontVariantNumeric: 'tabular-nums' }}>{fmtTime(st.current)} / {fmtTime(st.duration)}</span>
          {st.error && <span style={{ color: 'var(--danger)' }}>تعذّر التحميل</span>}
        </div>
        <input
          type="range" min="0" max={st.duration || 0} value={st.current || 0}
          onChange={(e) => seek(Number(e.target.value))}
          style={{ width: '100%', accentColor: 'var(--gold)', height: 4, marginTop: 2 }}
          disabled={!st.duration}
        />
      </div>
      <button className="btn btn-icon btn-ghost" onClick={stop} title="إيقاف"><Icon name="close" /></button>
    </div>
  )
}

function MoreSheet({ open, onClose }) {
  if (!open) return null
  let idx = 0
  return (
    <div className="modal-back" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
          <b style={{ fontSize: 18, display: 'flex', gap: 8, alignItems: 'center' }}>
            <Icon name="grid" size={18} /> كل الأقسام
          </b>
          <button className="btn btn-icon btn-ghost" onClick={onClose}><Icon name="close" /></button>
        </div>
        {NAV_GROUPS.map((g) => (
          <div key={g.title} style={{ marginBottom: 16 }}>
            <div className="nav-group" style={{ padding: '0 2px 8px' }}>{g.title}</div>
            <div className="grid-3">
              {g.items.map((n) => {
                const delay = (idx++) * 0.04
                return (
                  <NavLink key={n.to} to={n.to} className="tile tile-anim" onClick={onClose}
                    style={{ padding: 14, animationDelay: `${delay}s` }}>
                    <div className="tile-ico"><Icon name={n.icon} /></div>
                    <b style={{ fontSize: 13 }}>{n.label}</b>
                  </NavLink>
                )
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

function Shell() {
  const { settings } = useStore()
  const loc = useLocation()
  const navigate = useNavigate()
  const routeStack = useRef([])
  const lastPath = useRef(loc.pathname)

  /* تدفئة مسبق: نحمّل الملفات الصغيرة في الخلفية بعد الجاهزية حتى
     تفتح الصفحات فورًا بدون شاشة تحميل (وبعد أول زيارة تأتي من الكاش). */
  useEffect(() => {
    const warm = () => {
      ['chapters', 'parts', 'reciters', 'adhans', 'azkar', 'duas', 'tasbih',
        'sunnah', 'virtues', 'asma', 'fatwas', 'quran'].forEach((f) => loadJSON(f).catch(() => {}))
    }
    const id = 'requestIdleCallback' in window
      ? requestIdleCallback(warm, { timeout: 4000 })
      : setTimeout(warm, 2500)
    return () => {
      if (typeof id === 'number' && 'cancelIdleCallback' in window) cancelIdleCallback(id)
      else clearTimeout(id)
    }
  }, [])
  const [more, setMore] = useState(false)
  const [bootLoading, setBootLoading] = useState(true)
  useEffect(() => { const timer = setTimeout(() => setBootLoading(false), 1250); return () => clearTimeout(timer) }, [])
  useEffect(() => {
    if (lastPath.current !== loc.pathname) {
      routeStack.current.push(lastPath.current)
      lastPath.current = loc.pathname
    }
    setMore(false)
    window.scrollTo(0, 0)
  }, [loc.pathname])

  // Android hardware back button: close the current sheet or return one route at a time.
  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return
    let listener
    let alive = true
    CapacitorApp.addListener('backButton', () => {
      if (document.querySelector('.choice-back')) { window.dispatchEvent(new Event('sakinah-back')); return }
      if (document.querySelector('.mushaf.app-fullscreen')) { window.dispatchEvent(new Event('sakinah-exit-fullscreen')); return }
      if (more) { setMore(false); return }
      const previous = routeStack.current.pop()
      if (previous) navigate(previous)
      else if (loc.pathname !== '/') navigate('/')
    }).then((handle) => { if (alive) listener = handle; else handle.remove() }).catch(() => {})
    return () => { alive = false; listener?.remove() }
  }, [loc.pathname, more, navigate])

  // ألوان مخصصة بالكامل (RGB) — تُطبَّق على كل التطبيق فورًا
  useEffect(() => {
    const root = document.documentElement
    const shade = (hex, t) => {
      try {
        const n = parseInt(hex.slice(1), 16)
        let r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255
        if (t > 0) { r = Math.round(r * (1 - t)); g = Math.round(g * (1 - t)); b = Math.round(b * (1 - t)) }
        else { const k = -t; r = Math.round(r + (255 - r) * k); g = Math.round(g + (255 - g) * k); b = Math.round(b + (255 - b) * k) }
        return '#' + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1)
      } catch { return null }
    }
    root.setAttribute('data-wallpaper', settings.wallpaper || 'ornate')
    if (settings.backgroundCustom && /^#[0-9a-fA-F]{6}$/.test(settings.backgroundCustom)) {
      root.style.setProperty('--bg', settings.backgroundCustom)
      root.style.setProperty('--bg-2', settings.backgroundCustom)
    } else {
      root.style.removeProperty('--bg')
      root.style.removeProperty('--bg-2')
    }
    if (settings.accentCustom && /^#[0-9a-fA-F]{6}$/.test(settings.accentCustom)) {
      root.style.setProperty('--green', settings.accentCustom)
      const d = shade(settings.accentCustom, 0.18)
      if (d) root.style.setProperty('--green-2', d)
    } else {
      root.style.removeProperty('--green'); root.style.removeProperty('--green-2')
    }
    if (settings.goldCustom && /^#[0-9a-fA-F]{6}$/.test(settings.goldCustom)) {
      root.style.setProperty('--gold', settings.goldCustom)
      const l = shade(settings.goldCustom, -0.32)
      if (l) root.style.setProperty('--gold-2', l)
    } else {
      root.style.removeProperty('--gold'); root.style.removeProperty('--gold-2')
    }
  }, [settings.accentCustom, settings.goldCustom, settings.backgroundCustom, settings.wallpaper])

  if (!settings.onboarded) {
    return <Welcome />
  }

  return (
    <div className="shell">
      <aside className="side">
        <div className="brand">
          <img className="brand-logo" src={BASE_URL + 'icon.png'} alt="SAKINAH" style={{ objectFit: 'cover' }} />
          <div>
            <div className="brand-name h-ornate">SAKINAH</div>
            <div className="brand-sub">Your Islamic Companion</div>
          </div>
        </div>
        <nav style={{ overflowY: 'auto', flex: 1 }}>
          {NAV_GROUPS.map((g) => (
            <div key={g.title}>
              <div className="nav-group">{g.title}</div>
              {g.items.map((n) => (
                <NavLink key={n.to} to={n.to} end={n.end} className={({ isActive }) => 'nav-item' + (isActive ? ' active' : '')}>
                  <Icon name={n.icon} /> <span>{n.label}</span>
                </NavLink>
              ))}
            </div>
          ))}
        </nav>
        <div style={{ fontSize: 11, color: 'var(--muted)', textAlign: 'center', padding: '10px 4px 0', borderTop: '1px solid var(--border-soft)' }}>
          كل المحتوى موثّق بالدليل
        </div>
      </aside>

      <main className="main">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/quran" element={<Quran />} />
          <Route path="/quran/:surah" element={<Quran />} />
          <Route path="/azkar" element={<Azkar />} />
          <Route path="/duas" element={<Duas />} />
          <Route path="/adhan" element={<AdhanPage />} />
          <Route path="/prayer" element={<Prayer />} />
          <Route path="/mosques" element={<Mosques />} />
          <Route path="/qibla" element={<Qibla />} />
          <Route path="/names" element={<Names />} />
          <Route path="/virtues" element={<Virtues />} />
          <Route path="/hadith" element={<Hadith />} />
          <Route path="/sunnah" element={<Sunnah />} />
          <Route path="/fatwa" element={<Fatwa />} />
          <Route path="/guide" element={<Guide />} />
          <Route path="/assistant" element={<Assistant />} />
          <Route path="/tasbih" element={<Tasbih />} />
          <Route path="/game" element={<NoorJourney />} />
          <Route path="/tour360" element={<Tour360 />} />
          <Route path="/download" element={<DownloadPage />} />
          <Route path="/zakat" element={<Zakat />} />
          <Route path="/watch" element={<Watch />} />
          <Route path="/settings" element={<Settings />} />
        </Routes>
      </main>

      <nav className="bottom-nav">
        {BOTTOM.map((n) => (
          <NavLink key={n.to} to={n.to} end={n.end} className={({ isActive }) => (isActive ? 'active' : '')}>
            <Icon name={n.icon} />
            <span>{n.label}</span>
          </NavLink>
        ))}
        <a onClick={(e) => { e.preventDefault(); setMore(true) }} style={{ cursor: 'pointer' }}>
          <Icon name="plus" />
          <span>المزيد</span>
        </a>
      </nav>

      <MoreSheet open={more} onClose={() => setMore(false)} />
      {bootLoading && <div className="sakinah-splash" aria-label="SAKINAH"><div className="splash-orbit"><img src={BASE_URL + 'icon.png'} alt="" /></div><div className="splash-word">SAKINAH</div><div className="splash-sub">رفيقك إلى الطمأنينة</div><div className="splash-track"><span /></div></div>}
      <PlayerBar />
      <AdhanEngine />
    </div>
  )
}

export default function App() {
  return (
    <PrayerProvider>
      <PlayerProvider>
        <Shell />
      </PlayerProvider>
    </PrayerProvider>
  )
}
