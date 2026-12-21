import React, { useEffect, useState, useRef } from 'react'
import { Routes, Route, NavLink, useLocation } from 'react-router-dom'
import { StoreProvider, useStore } from './store.jsx'
import { PrayerProvider, usePrayer } from './prayer-context.jsx'
import { PlayerProvider, usePlayer } from './player.jsx'
import Icon from './components/Icon.jsx'
import { checkAdhanTrigger } from './lib/prayer.js'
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
import Fatwa from './pages/Fatwa.jsx'
import Guide from './pages/Guide.jsx'
import Assistant from './pages/Assistant.jsx'

const NAV = [
  { to: '/', icon: 'home', label: 'الرئيسية', end: true },
  { to: '/quran', icon: 'quran', label: 'المصحف الشريف' },
  { to: '/azkar', icon: 'azkar', label: 'الأذكار' },
  { to: '/duas', icon: 'duas', label: 'الأدعية' },
  { to: '/adhan', icon: 'adhan', label: 'الأذانات' },
  { to: '/prayer', icon: 'clock', label: 'مواقيت الصلاة' },
  { to: '/mosques', icon: 'mosque', label: 'أقرب المساجد' },
  { to: '/qibla', icon: 'qibla', label: 'اتجاه القبلة' },
  { to: '/names', icon: 'crown', label: 'أسماء الله الحسنى' },
  { to: '/virtues', icon: 'shield', label: 'الفضائل والأحاديث' },
  { to: '/hadith', icon: 'hadith', label: 'الحديث الصحيح' },
  { to: '/fatwa', icon: 'fatwa', label: 'الفتاوى' },
  { to: '/guide', icon: 'guide', label: 'دليل العبادة' },
  { to: '/assistant', icon: 'spark', label: 'اسأل سكينة' },
  { to: '/game', icon: 'game', label: 'رحلة النور' },
  { to: '/tasbih', icon: 'beads', label: 'السبحة الإلكترونية' },
  { to: '/settings', icon: 'gear', label: 'الإعدادات' },
]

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
  const audioRef = useRef(null)

  useEffect(() => {
    if (!settings.autoAdhan || !prayer.times) return
    const check = () => {
      try {
        const key = 'sakinah-adhan-fired'
        const fired = JSON.parse(localStorage.getItem(key) || '{}')
        const today = new Date().toDateString()
        const due = checkAdhanTrigger(prayer.times, new Date(), 120)
        for (const p of due) {
          if ((fired[today] || []).includes(p.key)) continue
          fired[today] = [...(fired[today] || []), p.key]
          localStorage.setItem(key, JSON.stringify(fired))
          fire(p)
        }
      } catch {}
    }
    const fire = (p) => {
      // notification (if permitted)
      try {
        if ('Notification' in window && Notification.permission === 'granted') {
          new Notification(`حان الآن وقت صلاة ${p.ar}`, {
            body: 'سكينة — Sakinah',
            icon: `${BASE_URL}icon.png`,
          })
        }
      } catch {}
      // adhan audio — may be blocked until first interaction; fallback: prompt
      const adhan = settings.adhanId || 'makkah-haram'
      const el = new Audio(`${BASE_URL}audio/adhan/${adhan}.mp3`)
      audioRef.current = el
      el.play().then(() => setPending(null)).catch(() => setPending(p))
    }
    check()
    const id = setInterval(check, 30000)
    return () => clearInterval(id)
  }, [prayer.times, settings.autoAdhan, settings.adhanId])

  if (pending) {
    return (
      <div className="toast" style={{ bottom: 150, cursor: 'pointer', maxWidth: '90vw' }}
        onClick={() => { audioRef.current?.play().catch(() => {}); setPending(null) }}>
        ⏰ حان وقت صلاة {pending.ar} — اضغط لتشغيل الأذان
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
  return (
    <div className="modal-back" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
          <b style={{ fontSize: 18 }}>كل الأقسام</b>
          <button className="btn btn-icon btn-ghost" onClick={onClose}><Icon name="close" /></button>
        </div>
        <div className="grid-3">
          {NAV.map((n) => (
            <NavLink key={n.to} to={n.to} className="tile" onClick={onClose} style={{ padding: 14 }}>
              <div className="tile-ico"><Icon name={n.icon} /></div>
              <b style={{ fontSize: 13 }}>{n.label}</b>
            </NavLink>
          ))}
        </div>
      </div>
    </div>
  )
}

function Shell() {
  const { settings } = useStore()
  const loc = useLocation()
  const [more, setMore] = useState(false)
  useEffect(() => { setMore(false); window.scrollTo(0, 0) }, [loc.pathname])

  if (!settings.onboarded) {
    return <Welcome />
  }

  return (
    <div className="shell">
      <aside className="side">
        <div className="brand">
          <div className="brand-logo">س</div>
          <div>
            <div className="brand-name h-ornate">سكينة</div>
            <div className="brand-sub">SAKINAH</div>
          </div>
        </div>
        <nav style={{ overflowY: 'auto', flex: 1 }}>
          {NAV.map((n) => (
            <NavLink key={n.to} to={n.to} end={n.end} className={({ isActive }) => 'nav-item' + (isActive ? ' active' : '')}>
              <Icon name={n.icon} /> <span>{n.label}</span>
            </NavLink>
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
          <Route path="/fatwa" element={<Fatwa />} />
          <Route path="/guide" element={<Guide />} />
          <Route path="/assistant" element={<Assistant />} />
          <Route path="/tasbih" element={<Tasbih />} />
          <Route path="/game" element={<NoorJourney />} />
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
