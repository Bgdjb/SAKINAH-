import React, { createContext, useContext, useEffect, useState, useRef, useCallback } from 'react'
import { useStore } from './store.jsx'
import { fetchTimings, fetchTimingsByCity, nextPrayerInfo, fmtCountdown } from './lib/prayer.js'

const Ctx = createContext(null)

const CACHE_KEY = 'sakinah-today-cache'

export function PrayerProvider({ children }) {
  const { settings } = useStore()
  const [state, setState] = useState(() => {
    try {
      // localStorage: تبقى المواقيت اليومية حتى لو أُغلق التاب وأُعيد فتحه (أو بدون إنترنت)
      const raw = localStorage.getItem(CACHE_KEY)
      if (raw) {
        const c = JSON.parse(raw)
        if (c.date === new Date().toDateString() && c.city === settings.city && c.method === settings.method) {
          return { ...c.payload, loading: false, error: null }
        }
      }
    } catch {}
    return { loading: true, error: null, times: null, hijri: null, greg: null }
  })
  const [, force] = useState(0)

  const load = useCallback(async () => {
    setState((s) => ({ ...s, loading: true, error: null }))
    try {
      let payload
      if (settings.lat != null && settings.lon != null) {
        payload = await fetchTimings({ lat: settings.lat, lon: settings.lon, method: settings.method, school: settings.school })
      } else if (settings.city && settings.country) {
        payload = await fetchTimingsByCity({ city: settings.city, country: settings.country, method: settings.method, school: settings.school })
      } else {
        throw new Error('no-location')
      }
      setState({ ...payload, loading: false, error: null })
      try {
        localStorage.setItem(CACHE_KEY, JSON.stringify({
          date: new Date().toDateString(), city: settings.city, method: settings.method, payload,
        }))
      } catch {}
    } catch (e) {
      setState((s) => ({ ...s, loading: false, error: e.message || 'error' }))
    }
  }, [settings.lat, settings.lon, settings.city, settings.country, settings.method, settings.school])

  useEffect(() => { load() }, [load])

  // live countdown tick
  const [, setTick] = useState(0)
  useEffect(() => {
    const id = setInterval(() => setTick((t) => t + 1), 1000)
    return () => clearInterval(id)
  }, [])

  const times = state.times
  const info = times ? nextPrayerInfo(times) : null

  const value = {
    loading: state.loading,
    error: state.error,
    times,
    hijri: state.hijri,
    greg: state.greg,
    next: info?.next ?? null,
    prev: info?.prev ?? null,
    remainingSec: info?.remainingSec ?? 0,
    countdown: info ? fmtCountdown(info.remainingSec) : '--:--:--',
    refresh: load,
  }
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function usePrayer() {
  return useContext(Ctx)
}
