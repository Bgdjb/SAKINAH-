import React, { createContext, useContext, useEffect, useState, useCallback } from 'react'

const KEY = 'sakinah-settings-v1'

const defaults = {
  onboarded: false,
  isMuslim: true,
  city: 'Giza',
  country: 'Egypt',
  lat: null,
  lon: null,
  method: 5,          // Egyptian General Authority of Survey
  school: 0,          // 0 = Shafi, 1 = Hanafi
  reciterId: 1,
  adhanId: 'madinah-nabawi-qusas', // الأذان الافتراضي الجديد: المسجد النبوي — محمد بن مروان قصاص
  autoAdhan: true,
  adhanAtPrayer: true,
  theme: 'dark',
  accent: 'green',
  accentCustom: '',   // لون مخصص كامل RGB (فارغ = الألوان الأصلية)
  goldCustom: '',       // لون التطبيق: green | maroon | blue | purple | teal
  backgroundCustom: '',
  wallpaper: 'ornate',
  mushafStyle: 'madani', // شكل المصحف: madani | makki | uthmani | kufi | naskh | ruqaa
  ayahRepeatCount: 1,
  mushafPageSound: true,
  bookmarks: [],      // [{s, a}]
  favorites: [],      // سور مختارة في فهرس القرآن [surahId]
  lastRead: { s: 1, a: 1 },
  tasbihTotal: 0,
}

const StoreCtx = createContext(null)

export function StoreProvider({ children }) {
  const [settings, setSettings] = useState(() => {
    try {
      const raw = localStorage.getItem(KEY)
      if (raw) {
        const parsed = { ...defaults, ...JSON.parse(raw) }
        // ترقية: الأذان الافتراضي القديم → أذان المسجد النبوي (قصاص) عند النشر
        if (parsed.adhanId === 'makkah-haram') parsed.adhanId = defaults.adhanId
        // ترقية: إزالة طرق حساب شيعية (الجعفري/طهران) → الهيئة المصرية
        if (parsed.method === 0 || parsed.method === 6) parsed.method = 5
        if (!Array.isArray(parsed.favorites)) parsed.favorites = []
        return parsed
      }
    } catch {}
    return defaults
  })

  useEffect(() => {
    try { localStorage.setItem(KEY, JSON.stringify(settings)) } catch {}
    document.documentElement.setAttribute('data-theme', settings.theme)
    document.documentElement.setAttribute('data-accent', settings.accent || 'green')
  }, [settings])

  const set = useCallback((patch) => {
    setSettings((s) => ({ ...s, ...(typeof patch === 'function' ? patch(s) : patch) }))
  }, [])

  const toggleBookmark = useCallback((s, a) => {
    setSettings((st) => {
      const has = st.bookmarks.some((b) => b.s === s && b.a === a)
      return { ...st, bookmarks: has ? st.bookmarks.filter((b) => !(b.s === s && b.a === a)) : [...st.bookmarks, { s, a }] }
    })
  }, [])

  return (
    <StoreCtx.Provider value={{ settings, set, toggleBookmark }}>
      {children}
    </StoreCtx.Provider>
  )
}

export function useStore() {
  return useContext(StoreCtx)
}
