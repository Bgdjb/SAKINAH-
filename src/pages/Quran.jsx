import React, { useEffect, useState, useRef, useMemo, useCallback } from 'react'
import { useParams, useSearchParams, useNavigate, Link } from 'react-router-dom'
import { getQuran, searchQuran, pageOfAyah, juzOfAyah, pageRange, globalId, loadJSON } from '../lib/data.js'
import { useStore } from '../store.jsx'
import { usePlayer } from '../player.jsx'
import Icon from '../components/Icon.jsx'
import ChoiceMenu from '../components/ChoiceMenu.jsx'
import { Capacitor } from '@capacitor/core'

const MUSHAF_STYLES = [
  { id: 'madani', name: 'المصحف المدني (عثماني)', font: "'Amiri Quran', serif", pg: 'pg-cream' },
  { id: 'makki', name: 'مصحف مكة (أخضر)', font: "'Amiri Quran', serif", pg: 'pg-green' },
  { id: 'uthmani', name: 'الخط العثماني (شههرزاده)', font: "'Scheherazade New', serif", pg: 'pg-warm' },
  { id: 'kufi', name: 'الخط الكوفي', font: "'Noto Kufi Arabic', sans-serif", pg: 'pg-white' },
  { id: 'kufi2', name: 'الكوفي الحديث', font: "'Reem Kufi', sans-serif", pg: 'pg-green' },
  { id: 'naskh', name: 'الخط النسخ', font: "'Noto Naskh Arabic', serif", pg: 'pg-cream' },
  { id: 'ruqaa', name: 'الخط الديواني (رقعة)', font: "'Aref Ruqaa', serif", pg: 'pg-white' },
  { id: 'royal', name: 'مصحف ملكي داكن', font: "'Amiri Quran', serif", pg: 'pg-navy' },
  { id: 'rose', name: 'مصحف وردي هادئ', font: "'Noto Naskh Arabic', serif", pg: 'pg-rose' },
  { id: 'midnight', name: 'مصحف ليلي فاخر', font: "'Scheherazade New', serif", pg: 'pg-black' },
  { id: 'parchment', name: 'مصحف الرق القديم', font: "'Amiri Quran', serif", pg: 'pg-parchment' },
]

export default function Quran() {
  const { surah } = useParams()
  const [searchParams] = useSearchParams()
  const nav = useNavigate()
  const [data, setData] = useState(null)
  const pageRoute = surah === 'read'          // /quran/read → وضع الصفحة مباشرة
  const [tab, setTab] = useState(surah ? 'read' : 'list')
  const [view, setView] = useState('surah') // 'surah' | 'juz'
  const [readMode, setReadMode] = useState(pageRoute ? 'page' : 'surah') // 'surah' | 'page'
  const [page, setPage] = useState(1)          // وضع الصفحة (1..604)
  const { settings, set, toggleBookmark } = useStore()
  const [isFullscreen, setIsFullscreen] = useState(false)
  const mushafRef = useRef(null)
  const pageTouch = useRef(null)
  const pageAudio = useRef(null)
  const flipTo = useCallback((next) => {
    const value = Math.max(1, Math.min(604, Number(next) || 1))
    if (page === value) return
    setPage(value)
    if (settings.mushafPageSound !== false) {
        try {
          const AC = window.AudioContext || window.webkitAudioContext
          if (AC) {
            if (!pageAudio.current) pageAudio.current = new AC()
            const ctx = pageAudio.current
            if (ctx.state === 'suspended') ctx.resume().catch(() => {})
            const length = Math.floor(ctx.sampleRate * 0.14)
            const buffer = ctx.createBuffer(1, length, ctx.sampleRate)
            const channel = buffer.getChannelData(0)
            for (let i = 0; i < length; i++) channel[i] = (Math.random() * 2 - 1) * (1 - i / length)
            const source = ctx.createBufferSource()
            const filter = ctx.createBiquadFilter()
            const gain = ctx.createGain()
            source.buffer = buffer
            filter.type = 'bandpass'
            filter.frequency.value = 1450
            gain.gain.value = 0.045
            source.connect(filter); filter.connect(gain); gain.connect(ctx.destination)
            source.start()
          }
        } catch {}
      }
  }, [settings.mushafPageSound, page])
  useEffect(() => {
    const sync = () => setIsFullscreen(Boolean(document.fullscreenElement))
    const exitFromBack = () => {
      if (document.fullscreenElement) { try { document.exitFullscreen?.() } catch {} }
      setIsFullscreen(false)
    }
    document.addEventListener('fullscreenchange', sync)
    window.addEventListener('sakinah-exit-fullscreen', exitFromBack)
    return () => {
      document.removeEventListener('fullscreenchange', sync)
      window.removeEventListener('sakinah-exit-fullscreen', exitFromBack)
    }
  }, [])
  const toggleMushafFullscreen = async () => {
    if (isFullscreen) {
      try { if (document.fullscreenElement) await document.exitFullscreen() } catch {}
      setIsFullscreen(false)
      return
    }
    if (Capacitor.isNativePlatform() || !mushafRef.current?.requestFullscreen) {
      setIsFullscreen(true)
      return
    }
    try {
      await mushafRef.current.requestFullscreen()
    } catch {
      setIsFullscreen(true)
    }
  }
  const chaptersName = (id) => (data ? data.chapters[id - 1]?.name || `سورة ${id}` : '…')
  const [query, setQuery] = useState('')
  const [results, setResults] = useState(null)
  const [tafsir, setTafsir] = useState(null)
  const [openTafsir, setOpenTafsir] = useState(null) // ayah number
  const player = usePlayer()
  const ayahRefs = useRef({})

  useEffect(() => { getQuran().then(setData).catch(() => {}) }, [])
  useEffect(() => { setTab(surah ? 'read' : 'list') }, [surah])

  // remember last read position (surah + first visible ayah = surah entry point)
  useEffect(() => {
    if (surah && surah !== 'read') set({ lastRead: { s: Number(surah), a: Number(searchParams.get('ayah') || 1) } })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [surah])

  const s = surah && !pageRoute ? Number(surah) : null
  const meta = data && s ? data.chapters[s - 1] : null
  const ayas = data && s ? data.quran[String(s)] : null

  // آيات الصفحة الحالية في وضع المصحف (نص متصل عبر السور)
  const pageAyas = useMemo(() => {
    if (!data || readMode !== 'page') return null
    const { start, end } = pageRange(data.parts, page)
    const out = []
    for (let sn = 1; sn <= 114; sn++) {
      const off = data.offsets[String(sn)] ?? 0
      const count = data.chapters[sn - 1]?.total_verses || 0
      const sStart = off + 1
      const sEnd = off + count
      if (sEnd < start || sStart > end) continue
      const from = Math.max(start, sStart)
      const to = Math.min(end, sEnd)
      const list = data.quran[String(sn)] || []
      for (let g = from; g <= to; g++) {
        const verse = g - off
        const row = list.find((x) => x.verse === verse) || list[verse - 1]
        if (row) out.push({ s: sn, verse, text: row.text, firstSurah: g === sStart })
      }
    }
    return out
  }, [data, readMode, page])

  // scroll to ayah param (يدعم وضع الصفحة ووضع السورة)
  useEffect(() => {
    const a = searchParams.get('ayah')
    if (!a || !data) return
    if (readMode === 'page') {
      const sn = s || (settings.lastRead?.s || 1)
      const gid = globalId(data.offsets, sn, Number(a))
      const pg = pageOfAyah(data.parts, gid)
      if (pg !== page) { setPage(pg); return }
    }
    const t = setTimeout(() => {
      const sn = s || settings.lastRead?.s || 1
      const el = ayahRefs.current[a] || ayahRefs.current[`${sn}:${a}`]
      if (el) { el.scrollIntoView({ behavior: 'smooth', block: 'center' }); setOpenTafsir(`${sn}:${a}`) }
    }, 300)
    return () => clearTimeout(t)
  }, [searchParams, data, s, readMode, page])

  // تهيئة الصفحة عند فتح وضع الصفحة
  useEffect(() => {
    if (!data || readMode !== 'page') return
    const a = searchParams.get('ayah')
    let gid
    if (a && s) gid = globalId(data.offsets, s, Number(a))
    else if (settings.lastRead) gid = globalId(data.offsets, settings.lastRead.s, settings.lastRead.a)
    else gid = 1
    setPage(pageOfAyah(data.parts, gid))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data, readMode])

  // حفظ آخر قراءة من وضع الصفحة
  useEffect(() => {
    if (!data || readMode !== 'page' || !pageAyas || pageAyas.length === 0) return
    set({ lastRead: { s: pageAyas[0].s, a: pageAyas[0].verse } })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pageAyas])

  const openTafsirFor = async (key) => {
    if (openTafsir === key) { setOpenTafsir(null); return }
    setOpenTafsir(key)
    if (!tafsir) {
      try { setTafsir(await loadJSON('tafsir')) } catch {}
    }
  }

  const doSearch = (q) => {
    setQuery(q)
    if (q.trim().length < 2) { setResults(null); return }
    if (data) setResults(searchQuran(data.quran, data.offsets, q))
  }

  const isBookmarked = (a) => settings.bookmarks.some((b) => b.s === s && b.a === a)

  const st = MUSHAF_STYLES.find((x) => x.id === settings.mushafStyle) || MUSHAF_STYLES[0]

  const tafsirPanel = (key, sr, name, ayahNum) => (
    <span style={{ display: 'block' }}>
      <span className="tafsir-panel" style={{ display: 'block' }}>
        <span className="t-head" style={{ display: 'flex' }}>
          <Icon name="tafsir" size={15} /> التفسير الميسر — {name} {ayahNum}
          {' '}<span style={{ color: 'var(--muted)', fontWeight: 600 }}>(مجمع الملك فهد)</span>
        </span>
        {tafsir ? (tafsir[key] || '—') : <span className="spinner" style={{ width: 22, height: 22 }} />}
      </span>
    </span>
  )

  const reader = useMemo(() => {
    if (readMode === 'page') {
      if (!data || !pageAyas || pageAyas.length === 0) return <div className="skeleton" style={{ height: 500 }} />
      const first = pageAyas[0]
      const juzNo = juzOfAyah(data.parts, globalId(data.offsets, first.s, first.verse))
      return (
        <div ref={mushafRef} className={'mushaf pg-mode ' + st.pg + (isFullscreen ? ' app-fullscreen' : '')} style={{ fontFamily: st.font }}
          onTouchStart={(e) => { pageTouch.current = e.touches[0]?.clientX ?? null }}
          onTouchEnd={(e) => {
            if (pageTouch.current == null) return
            const delta = e.changedTouches[0].clientX - pageTouch.current
            pageTouch.current = null
            if (Math.abs(delta) > 55) flipTo(page + (delta < 0 ? 1 : -1))
          }}>
          <div className="pg-head">
            <span>الجزء {juzNo}</span>
            <span className="pg-head-num">{page}</span>
            <span>سورة {data.chapters[first.s - 1].name}</span>
          </div>
          <div key={page} className="mushaf-frame page-flip-in">
            <div className="ayah-body aya-flow">
              {pageAyas.map((r, i) => {
                const active = player.highlight?.s === r.s && player.highlight?.a === r.verse
                const newSurah = r.firstSurah && (i === 0 || pageAyas[i - 1].s !== r.s)
                const showBis = newSurah && r.s !== 1 && r.s !== 9
                const key = `${r.s}:${r.verse}`
                return (
                  <React.Fragment key={key}>
                    {newSurah && <span className="mz-divider">﴿ سورة {data.chapters[r.s - 1].name} ﴾</span>}
                    {showBis && <span className="mz-bis">بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ</span>}
                    <span ref={(el) => (ayahRefs.current[key] = el)} className={'ayah' + (active ? ' active' : '')}
                      id={`ayah-${key}`}>
                      {r.text?.trim()}
                      <span className="ayah-num">{r.verse}</span>
                      <span className={'ayah-tools' + (openTafsir === key || active ? ' show' : '')}>
                        <button className={'tool-btn' + (active ? ' on' : '')} title="استماع من هنا"
                          onClick={() => (active && player.isPlaying ? player.toggle() : player.play(r.s, r.verse))}>
                          <Icon name={active && player.isPlaying ? 'pause' : 'play'} size={14} />
                        </button>
                        <button className={'tool-btn' + (openTafsir === key ? ' on' : '')} title="التفسير"
                          onClick={() => openTafsirFor(key)}>
                          <Icon name="tafsir" size={14} />
                        </button>
                        <button className={'tool-btn' + (settings.bookmarks.some((b) => b.s === r.s && b.a === r.verse) ? ' on' : '')} title="علامة"
                          onClick={() => toggleBookmark(r.s, r.verse)}>
                          <Icon name="bookmark" size={14} />
                        </button>
                      </span>
                    </span>{' '}
                    {openTafsir === key && tafsirPanel(key, r.s, data.chapters[r.s - 1].name, r.verse)}
                  </React.Fragment>
                )
              })}
            </div>
          </div>
          <div className="page-foot">
            <button className="btn" disabled={page <= 1} onClick={() => flipTo(page - 1)}>
              <Icon name="chevR" size={16} /> الصفحة السابقة
            </button>
            <div className="page-jump">
              <input className="input" type="number" min={1} max={604} value={page} style={{ width: 92, padding: '8px 10px', textAlign: 'center' }}
                onChange={(e) => flipTo(e.target.value)} />
              <span style={{ fontSize: 13, color: 'var(--muted)', fontWeight: 700 }}>من 604</span>
            </div>
            <button className="btn" onClick={() => set({ mushafPageSound: settings.mushafPageSound === false })} title="صوت تقليب الصفحات">
              <Icon name={settings.mushafPageSound === false ? 'volume-x' : 'volume-2'} size={15} />
              {settings.mushafPageSound === false ? 'الصوت متوقف' : 'صوت الورق'}
            </button>
            <button className="btn" onClick={toggleMushafFullscreen} title="ملء الشاشة">
              <Icon name={isFullscreen ? 'minimize' : 'maximize'} size={15} />
              {isFullscreen ? 'إنهاء ملء الشاشة' : 'ملء الشاشة'}
            </button>
            <button className="btn" disabled={page >= 604} onClick={() => flipTo(page + 1)}>
              الصفحة التالية <Icon name="chevL" size={16} />
            </button>
          </div>
        </div>
      )
    }
    if (!meta || !ayas) return null
    const bismillah = s !== 1 && s !== 9
    const gidOf = (a) => globalId(data.offsets, s, a)
    return (
      <div ref={mushafRef} className={'mushaf ' + st.pg + (isFullscreen ? ' app-fullscreen' : '')} style={{ fontFamily: st.font }}>
        <div className="surah-fs-row" style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 8 }}>
          <button className="btn" onClick={toggleMushafFullscreen}><Icon name={isFullscreen ? 'minimize' : 'maximize'} size={15} /> {isFullscreen ? 'إنهاء ملء الشاشة' : 'ملء الشاشة'}</button>
        </div>
        <div className="surah-head">
          <div className="chip chip-gold" style={{ marginBottom: 8 }}>
            الجزء {juzOfAyah(data.parts, gidOf(1))} · الصفحة {pageOfAyah(data.parts, gidOf(1))}
          </div>
          <div className="surah-title">سُورَةُ {meta.name}</div>
          <div style={{ color: 'var(--muted)', fontSize: 13.5, marginTop: 4, fontWeight: 600 }}>
            {meta.type === 'meccan' ? 'مكية' : 'مدنية'} · {meta.total_verses} آية
          </div>
        </div>
        <div className="mushaf-frame">
          {bismillah && <div className="bismillah">بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ</div>}
          <div className="ayah-body">
            {ayas.map((a) => {
              const active = player.highlight?.s === s && player.highlight?.a === a.verse
              return (
                <span
                  key={a.verse}
                  ref={(el) => (ayahRefs.current[a.verse] = el)}
                  className={'ayah' + (active ? ' active' : '')}
                  id={`ayah-${a.verse}`}
                >
                  {a.text?.trim()}
                  <span className="ayah-num">{a.verse}</span>
                  <span className={'ayah-tools' + (openTafsir === `${s}:${a.verse}` || active ? ' show' : '')}>
                    <button className={'tool-btn' + (active ? ' on' : '')} title="استماع من هنا"
                      onClick={() => (active && player.isPlaying ? player.toggle() : player.play(s, a.verse))}>
                      <Icon name={active && player.isPlaying ? 'pause' : 'play'} size={14} />
                    </button>
                    <button className={'tool-btn' + (openTafsir === `${s}:${a.verse}` ? ' on' : '')} title="التفسير"
                      onClick={() => openTafsirFor(`${s}:${a.verse}`)}>
                      <Icon name="tafsir" size={14} />
                    </button>
                    <button className={'tool-btn' + (isBookmarked(a.verse) ? ' on' : '')} title="علامة"
                      onClick={() => toggleBookmark(s, a.verse)}>
                      <Icon name="bookmark" size={14} />
                    </button>
                  </span>{' '}
                  {openTafsir === `${s}:${a.verse}` && (
                    <span style={{ display: 'block' }}>
                      <span className="tafsir-panel" style={{ display: 'block' }}>
                        <span className="t-head" style={{ display: 'flex' }}>
                          <Icon name="tafsir" size={15} /> التفسير الميسر — {meta.name} {a.verse}
                          {' '}<span style={{ color: 'var(--muted)', fontWeight: 600 }}>(مجمع الملك فهد)</span>
                        </span>
                        {tafsir ? (tafsir[`${s}:${a.verse}`] || '—') : <span className="spinner" style={{ width: 22, height: 22 }} />}
                      </span>
                    </span>
                  )}
                </span>
              )
            })}
          </div>
        </div>

        {/* surah nav */}
        <div className="surah-nav" style={{ display: 'flex', justifyContent: 'space-between', marginTop: 18, gap: 10 }}>
          <button className="btn" disabled={s <= 1} onClick={() => nav(`/quran/${s - 1}`)}>
            <Icon name="chevR" size={16} /> السابقة
          </button>
          <button className="btn btn-green" onClick={() => player.play(s, 1)}>
            <Icon name="play" size={16} /> تشغيل السورة {player.reciter ? `— ${player.reciter.nameAr}` : ''}
          </button>
          <button className="btn" disabled={s >= 114} onClick={() => nav(`/quran/${s + 1}`)}>
            التالية <Icon name="chevL" size={16} />
          </button>
        </div>
      </div>
    )
  }, [meta, ayas, s, data, readMode, page, pageAyas, player.highlight, player.isPlaying, player.repeatCount, openTafsir, tafsir, settings.bookmarks, settings.mushafStyle, settings.mushafPageSound, flipTo, isFullscreen])

  return (
    <div>
      <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap', marginBottom: 16 }}>
        <h2 style={{ fontSize: 22, fontWeight: 800, margin: 0, display: 'flex', gap: 9, alignItems: 'center' }}>
          <Icon name="quran" /> المصحف الشريف
        </h2>
        <div style={{ flex: 1 }} />
        {tab === 'list' && (
          <Link to="/quran/read" className="btn btn-green" style={{ textDecoration: 'none', flexShrink: 0 }}>
            📖 قراءة المصحف
          </Link>
        )}
        {tab === 'list' && (
          <div style={{ position: 'relative', flex: '1 1 260px', maxWidth: 420 }}>
            <input className="input" placeholder="🔍 ابحث في القرآن الكريم..." value={query} onChange={(e) => doSearch(e.target.value)} />
          </div>
        )}
        {tab === 'read' && (
          <Link to="/quran" className="btn" style={{ textDecoration: 'none' }}><Icon name="chevR" size={15} /> الفهرس</Link>
        )}
      </div>

      {/* شريط وضع القراءة + شكل المصحف */}
      {tab === 'read' && (
        <div className="card" style={{ padding: 10, marginBottom: 14, display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
          <div className="filter-tabs" style={{ margin: 0 }}>
            <button className={'filter-tab' + (readMode === 'surah' ? ' active' : '')}
              onClick={() => { if (!s) nav(`/quran/${settings.lastRead?.s || 1}`); else setReadMode('surah') }}>
              عرض السورة
            </button>
            <button className={'filter-tab' + (readMode === 'page' ? ' active' : '')}
              onClick={() => setReadMode('page')}>
              صفحة المصحف
            </button>
          </div>
          <div style={{ flex: 1 }} />
          <label style={{ fontSize: 13, fontWeight: 700, color: 'var(--muted)', display: 'flex', gap: 7, alignItems: 'center' }}>
            شكل المصحف
            <div style={{ width: 210 }}><ChoiceMenu label="شكل المصحف" value={settings.mushafStyle}
              onChange={(value) => set({ mushafStyle: value })}
              options={MUSHAF_STYLES.map((x) => ({ value: x.id, label: x.name }))} /></div>
          </label>
        </div>
      )}

      {/* reciter picker */}
      {tab === 'read' && player.reciters.length > 0 && (
        <div className="card" style={{ padding: 12, marginBottom: 16, display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
          <span className="chip"><Icon name="mic" size={14} /> القارئ</span>
          <div style={{ flex: 1, minWidth: 200 }}>
            <ChoiceMenu label="اختيار القارئ" value={settings.reciterId}
              onChange={(value) => player.setReciter(Number(value))}
              options={player.reciters.map((r) => ({ value: r.id, label: r.nameAr + (r.note ? ` — ${r.note}` : '') + (r.islamic ? ' ★' : '') }))} />
          </div>
          <span style={{ fontSize: 12, color: 'var(--muted)', fontWeight: 600 }}>
            ★ = تشغيل آية آية مع تحديد المُسموع
          </span>
          <label style={{ display: 'flex', gap: 8, alignItems: 'center', fontSize: 13, fontWeight: 700 }}>
            تكرار الآية
            <div style={{ width: 145 }}><ChoiceMenu label="تكرار الآية" value={player.repeatCount}
              disabled={!player.reciter?.islamic} onChange={(value) => player.setRepeatCount(Number(value))}
              options={[1, 2, 3, 5, 10, 20, 50].map((n) => ({ value: n, label: n === 1 ? 'مرة واحدة' : n + ' مرات' }))} /></div>
          </label>
        </div>
      )}

      {tab === 'list' && (
        <>
          {results ? (
            <div>
              <div style={{ fontWeight: 800, marginBottom: 10, color: 'var(--gold)' }}>
                {results.length} نتيجة للبحث "{query}"
              </div>
              <div style={{ display: 'grid', gap: 10 }}>
                {results.map((r, i) => (
                  <div key={i} className="list-row" style={{ cursor: 'pointer', flexDirection: 'column', alignItems: 'flex-start', gap: 6 }}
                    onClick={() => { setResults(null); setQuery(''); nav(`/quran/${r.s}?ayah=${r.a}`) }}>
                    <span className="chip chip-gold">{data.chapters[r.s - 1].name} — {r.a}</span>
                    <span className="quran-text" style={{ fontSize: 19, lineHeight: 2 }}>{r.text}</span>
                  </div>
                ))}
                {results.length === 0 && <div className="card" style={{ padding: 20, textAlign: 'center', color: 'var(--muted)' }}>لا توجد نتائج</div>}
              </div>
            </div>
          ) : (
            <>
              {/* آخر قراءة */}
              {settings.lastRead && (
                <div className="card card-gold" style={{ padding: '13px 16px', display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap', marginBottom: 14 }}>
                  <span style={{ fontSize: 22 }}>📖</span>
                  <div style={{ flex: 1, minWidth: 170 }}>
                    <b style={{ fontSize: 14.5 }}>
                      آخر قراءة: سورة {chaptersName(settings.lastRead.s)} — الآية {settings.lastRead.a}
                    </b>
                    <div style={{ fontSize: 12, color: 'var(--muted)', fontWeight: 600, marginTop: 2 }}>محفوظة تلقائيًا على جهازك</div>
                  </div>
                  <button className="btn btn-green" style={{ padding: '9px 15px', fontSize: 13.5 }}
                    onClick={() => nav(`/quran/${settings.lastRead.s}?ayah=${settings.lastRead.a}`)}>
                    متابعة <Icon name="chevL" size={15} />
                  </button>
                </div>
              )}

              {/* المختارات */}
              <div className="section-title" style={{ marginTop: 0 }}>
                المختارات
                <span style={{ color: 'var(--muted)', fontSize: 12.5, fontWeight: 700, marginRight: 8 }}>
                  {settings.favorites.length ? `${settings.favorites.length} سورة` : 'اضغط ★ في أي سورة لإضافتها هنا'}
                </span>
              </div>
              {settings.favorites.length > 0 && (
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 6 }}>
                  {settings.favorites.map((fid) => (
                    <button key={fid} className="chip chip-gold" style={{ border: 'none', cursor: 'pointer', fontFamily: 'inherit' }}
                      onClick={() => nav(`/quran/${fid}`)}>
                      <Icon name="bookmark" size={13} /> {chaptersName(fid)}
                    </button>
                  ))}
                </div>
              )}

              {settings.bookmarks.length > 0 && (
                <div style={{ margin: '10px 0 4px' }}>
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    {settings.bookmarks.map((b, i) => (
                      <Link key={i} to={`/quran/${b.s}?ayah=${b.a}`} className="chip" style={{ textDecoration: 'none' }}>
                        <Icon name="bookmark" size={13} /> {chaptersName(b.s)} : {b.a}
                      </Link>
                    ))}
                  </div>
                </div>
              )}

              {/* تبويبات: السور / الأجزاء */}
              <div className="filter-tabs" style={{ margin: '14px 0 12px' }}>
                {[['surah', 'السور'], ['juz', 'الأجزاء']].map(([v, l]) => (
                  <button key={v} className={'filter-tab' + (view === v ? ' active' : '')} onClick={() => setView(v)}>{l}</button>
                ))}
                <div style={{ flex: 1 }} />
                <span style={{ fontSize: 12.5, color: 'var(--muted)', fontWeight: 700, alignSelf: 'center' }}>
                  {data ? `${data.chapters.length} سورة ·30 جزءًا ·604 صفحة` : ''}
                </span>
              </div>

              {view === 'surah' ? (
                <div style={{ display: 'grid', gap: 9 }}>
                  {(data?.chapters || Array.from({ length: 114 }, (_, i) => ({ id: i + 1, name: '...', total_verses: 0, type: '' }))).map((c) => {
                    const fav = settings.favorites.includes(c.id)
                    const page = data ? pageOfAyah(data.parts, globalId(data.offsets, c.id, 1)) : 0
                    const active = player.highlight?.s === c.id
                    return (
                      <div key={c.id} className="list-row" style={{ cursor: 'pointer' }} onClick={() => nav(`/quran/${c.id}`)}>
                        <div className="num-badge"><span>{c.id}</span></div>
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div style={{ fontWeight: 800, fontSize: 16.5, fontFamily: 'var(--font-quran)' }}>{c.name}</div>
                          <div style={{ fontSize: 12, color: 'var(--muted)', fontWeight: 600, marginTop: 2 }}>
                            {page ? `صفحة ${page} · ` : ''}{c.type === 'meccan' ? 'مكية' : 'مدنية'} · {c.total_verses} آية
                          </div>
                        </div>
                        <button className="btn btn-icon btn-ghost" title={fav ? 'إزالة من المختارات' : 'أضف إلى المختارات'}
                          style={{ color: fav ? 'var(--gold)' : 'var(--muted)', fontSize: 17 }}
                          onClick={(e) => {
                            e.stopPropagation()
                            set({ favorites: fav ? settings.favorites.filter((x) => x !== c.id) : [...settings.favorites, c.id] })
                          }}>
                          {fav ? '★' : '☆'}
                        </button>
                        <button className="play-fab" style={{ width: 38, height: 38 }}
                          title="تشغيل السورة"
                          onClick={(e) => {
                            e.stopPropagation()
                            if (active && player.isPlaying) { player.toggle() } else { player.play(c.id, 1) }
                          }}>
                          <Icon name={active && player.isPlaying ? 'pause' : 'play'} size={15} />
                        </button>
                      </div>
                    )
                  })}
                  {!data && <div className="skeleton" style={{ height: 400 }} />}
                </div>
              ) : (
                <div style={{ display: 'grid', gap: 9 }}>
                  {data && Array.from({ length: 30 }, (_, j) => {
                    const juz = j + 1
                    const startGid = data.parts.juz[juz]
                    let sc = 1
                    for (let x = 114; x >= 1; x--) { if ((data.offsets[String(x)] ?? 0) < startGid) { sc = x; break } }
                    const ayah = startGid - (data.offsets[String(sc)] ?? 0)
                    return (
                      <div key={juz} className="list-row" style={{ cursor: 'pointer' }}
                        onClick={() => nav(`/quran/${sc}?ayah=${ayah}`)}>
                        <div className="num-badge"><span>{juz}</span></div>
                        <div style={{ flex: 1 }}>
                          <div style={{ fontWeight: 800, fontSize: 16 }}>الجزء {juz}</div>
                          <div style={{ fontSize: 12.5, color: 'var(--muted)', fontWeight: 600, marginTop: 2 }}>
                            يبدأ من سورة {chaptersName(sc)} — الآية {ayah}
                          </div>
                        </div>
                        <Icon name="chevL" size={18} style={{ color: 'var(--muted)' }} />
                      </div>
                    )
                  })}
                  {!data && <div className="skeleton" style={{ height: 400 }} />}
                </div>
              )}
            </>
          )}
        </>
      )}

      {tab === 'read' && <div>{reader || <div className="skeleton" style={{ height: 500 }} />}</div>}
    </div>
  )
}
