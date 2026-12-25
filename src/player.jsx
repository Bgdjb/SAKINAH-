import React, { createContext, useContext, useEffect, useRef, useState, useCallback } from 'react'
import { useStore } from './store.jsx'
import { loadJSON, getQuran, globalId } from './lib/data.js'
import { ayahUrl, surahUrl } from './lib/audio.js'

const Ctx = createContext(null)

export function PlayerProvider({ children }) {
  const { settings, set } = useStore()
  const audioRef = useRef(null)
  const metaRef = useRef({ offsets: null, counts: null })
  const recitersRef = useRef([])
  const storeRef = useRef(settings)
  const stRef = useRef(null)
  const [reciters, setReciters] = useState([])
  const [st, setSt] = useState({
    surah: null, ayah: null, mode: null, // 'ayah' | 'surah'
    playing: false, current: 0, duration: 0, loading: false, error: null,
    repeatRemaining: 1,
  })
  stRef.current = st
  useEffect(() => { storeRef.current = settings }, [settings])
  useEffect(() => { recitersRef.current = reciters }, [reciters])

  const currentReciter = () => {
    const list = recitersRef.current
    return list.find((r) => r.id === storeRef.current.reciterId) || list[0]
  }

  useEffect(() => {
    const a = new Audio()
    a.preload = 'auto'
    audioRef.current = a
    const onTime = () => setSt((s) => ({ ...s, current: a.currentTime, duration: isFinite(a.duration) ? a.duration : 0 }))
    const onPlay = () => setSt((s) => ({ ...s, playing: true, loading: false }))
    const onPause = () => setSt((s) => ({ ...s, playing: false }))
    const onWaiting = () => setSt((s) => ({ ...s, loading: true }))
    const onPlaying = () => setSt((s) => ({ ...s, loading: false }))
    a.addEventListener('timeupdate', onTime)
    a.addEventListener('loadedmetadata', onTime)
    a.addEventListener('play', onPlay)
    a.addEventListener('pause', onPause)
    a.addEventListener('waiting', onWaiting)
    a.addEventListener('playing', onPlaying)
    a.addEventListener('ended', () => {
      const s = stRef.current
      if (s.mode === 'ayah' && s.surah && s.ayah) {
        if ((s.repeatRemaining || 1) > 1) {
          const remaining = s.repeatRemaining - 1
          setSt((prev) => ({ ...prev, repeatRemaining: remaining, current: 0, loading: true }))
          a.currentTime = 0
          a.play().catch(() => {})
          return
        }
        const { counts, offsets } = metaRef.current
        const max = counts?.[s.surah] || 0
        if (s.ayah < max) {
          const nextA = s.ayah + 1
          const rec = currentReciter()
          const gid = offsets ? globalId(offsets, s.surah, nextA) : null
          if (gid && rec?.islamic) {
            a.src = ayahUrl(rec, gid)
            a.play().catch(() => {})
            setSt((prev) => ({ ...prev, ayah: nextA, playing: true, loading: true, current: 0, repeatRemaining: Math.max(1, Number(storeRef.current.ayahRepeatCount) || 1) }))
            return
          }
        }
      }
      setSt((prev) => ({ ...prev, playing: false }))
    })
    a.addEventListener('error', () => {
      const s = stRef.current
      if (s.mode === 'ayah' && s.surah) {
        const rec = currentReciter()
        const url = rec ? surahUrl(rec, s.surah) : null
        if (url) {
          a.src = url
          a.play().catch(() => {})
          setSt((prev) => ({ ...prev, mode: 'surah', ayah: null, loading: false, error: null }))
          return
        }
      }
      setSt((prev) => ({ ...prev, playing: false, loading: false, error: 'audio-error' }))
    })
    return () => {
      a.pause()
      a.removeAttribute('src')
    }
  }, [])

  useEffect(() => {
    loadJSON('reciters').then(setReciters).catch(() => {})
    getQuran().then(({ offsets, chapters }) => {
      metaRef.current = { offsets, counts: Object.fromEntries(chapters.map((c) => [c.id, c.total_verses])) }
    }).catch(() => {})
  }, [])

  const start = useCallback((s, a) => {
    const rec = currentReciter()
    const el = audioRef.current
    if (!rec || !el) return
    const { offsets } = metaRef.current
    if (rec.islamic && a && offsets) {
      const gid = globalId(offsets, s, a)
      setSt({ surah: s, ayah: a, mode: 'ayah', playing: false, current: 0, duration: 0, loading: true, error: null,
        repeatRemaining: Math.max(1, Number(storeRef.current.ayahRepeatCount) || 1) })
      el.src = ayahUrl(rec, gid)
      el.play().catch(() => {})
    } else {
      const url = surahUrl(rec, s)
      if (!url) { setSt((prev) => ({ ...prev, error: 'no-source' })); return }
      setSt({ surah: s, ayah: null, mode: 'surah', playing: false, current: 0, duration: 0, loading: true, error: null, repeatRemaining: 1 })
      el.src = url
      el.play().catch(() => {})
    }
  }, [])

  const play = useCallback((s, a = 1) => start(s, a), [start])

  const toggle = useCallback(() => {
    const el = audioRef.current
    if (!stRef.current.surah || !el) return
    if (stRef.current.playing) el.pause()
    else el.play().catch(() => {})
  }, [])

  const stop = useCallback(() => {
    const el = audioRef.current
    if (el) { el.pause(); el.removeAttribute('src') }
    setSt({ surah: null, ayah: null, mode: null, playing: false, current: 0, duration: 0, loading: false, error: null })
  }, [])

  const next = useCallback(() => {
    const s = stRef.current
    if (!s.surah) return
    const { counts } = metaRef.current
    if (s.mode === 'ayah' && s.ayah < (counts?.[s.surah] || 0)) play(s.surah, s.ayah + 1)
    else if (s.surah < 114) play(s.surah + 1, 1)
  }, [play])

  const prev = useCallback(() => {
    const s = stRef.current
    if (!s.surah) return
    if (s.mode === 'ayah' && s.ayah > 1) play(s.surah, s.ayah - 1)
    else if (s.surah > 1) play(s.surah - 1, 1)
  }, [play])

  const seek = useCallback((t) => {
    const el = audioRef.current
    if (el && isFinite(t)) { el.currentTime = t; setSt((s) => ({ ...s, current: t })) }
  }, [])

  const setRepeatCount = useCallback((count) => {
    const value = Math.max(1, Math.min(50, Number(count) || 1))
    set({ ayahRepeatCount: value })
    setSt((prev) => ({ ...prev, repeatRemaining: value }))
  }, [set])

  const setReciter = useCallback((id) => {
    set({ reciterId: id })
    const s = stRef.current
    const el = audioRef.current
    if (s.surah && el) {
      const rec = recitersRef.current.find((r) => r.id === id)
      if (rec) {
        const { offsets } = metaRef.current
        if (rec.islamic && s.ayah && offsets) {
          el.src = ayahUrl(rec, globalId(offsets, s.surah, s.ayah))
        } else {
          el.src = surahUrl(rec, s.surah)
          setSt((prev) => ({ ...prev, mode: 'surah', ayah: null }))
        }
        el.play().catch(() => {})
      }
    }
  }, [set])

  const value = {
    reciters, reciter: currentReciter(), st, play, toggle, stop, next, prev, seek, setReciter,
    repeatCount: Math.max(1, Number(settings.ayahRepeatCount) || 1), setRepeatCount,
    isPlaying: st.playing,
    highlight: st.mode === 'ayah' ? { s: st.surah, a: st.ayah } : null,
  }
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function usePlayer() {
  return useContext(Ctx)
}
