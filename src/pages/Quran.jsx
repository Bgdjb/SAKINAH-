import React, { useEffect, useState, useRef, useMemo } from 'react'
import { useParams, useSearchParams, useNavigate, Link } from 'react-router-dom'
import { getQuran, searchQuran, pageOfAyah, juzOfAyah, globalId, loadJSON } from '../lib/data.js'
import { useStore } from '../store.jsx'
import { usePlayer } from '../player.jsx'
import Icon from '../components/Icon.jsx'

export default function Quran() {
  const { surah } = useParams()
  const [searchParams] = useSearchParams()
  const nav = useNavigate()
  const [data, setData] = useState(null)
  const [tab, setTab] = useState(surah ? 'read' : 'list')
  const [query, setQuery] = useState('')
  const [results, setResults] = useState(null)
  const [tafsir, setTafsir] = useState(null)
  const [openTafsir, setOpenTafsir] = useState(null) // ayah number
  const { settings, set, toggleBookmark } = useStore()
  const player = usePlayer()
  const ayahRefs = useRef({})

  useEffect(() => { getQuran().then(setData).catch(() => {}) }, [])
  useEffect(() => { setTab(surah ? 'read' : 'list') }, [surah])

  // remember last read position (surah + first visible ayah = surah entry point)
  useEffect(() => {
    if (surah) set({ lastRead: { s: Number(surah), a: Number(searchParams.get('ayah') || 1) } })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [surah])

  const s = surah ? Number(surah) : null
  const meta = data && s ? data.chapters[s - 1] : null
  const ayas = data && s ? data.quran[String(s)] : null

  // scroll to ayah param
  useEffect(() => {
    const a = searchParams.get('ayah')
    if (a && ayahRefs.current[a]) {
      setTimeout(() => ayahRefs.current[a].scrollIntoView({ behavior: 'smooth', block: 'center' }), 250)
      setOpenTafsir(Number(a))
    }
  }, [searchParams, data, s])

  const openTafsirFor = async (a) => {
    if (openTafsir === a) { setOpenTafsir(null); return }
    setOpenTafsir(a)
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

  const reader = useMemo(() => {
    if (!meta || !ayas) return null
    const bismillah = s !== 1 && s !== 9
    const gidOf = (a) => globalId(data.offsets, s, a)
    return (
      <div className="mushaf">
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
                  {a.text}
                  <span className="ayah-num">{a.verse}</span>
                  <span className={'ayah-tools' + (openTafsir === a.verse || active ? ' show' : '')}>
                    <button className={'tool-btn' + (active ? ' on' : '')} title="استماع من هنا"
                      onClick={() => (active && player.isPlaying ? player.toggle() : player.play(s, a.verse))}>
                      <Icon name={active && player.isPlaying ? 'pause' : 'play'} size={14} />
                    </button>
                    <button className={'tool-btn' + (openTafsir === a.verse ? ' on' : '')} title="التفسير"
                      onClick={() => openTafsirFor(a.verse)}>
                      <Icon name="tafsir" size={14} />
                    </button>
                    <button className={'tool-btn' + (isBookmarked(a.verse) ? ' on' : '')} title="علامة"
                      onClick={() => toggleBookmark(s, a.verse)}>
                      <Icon name="bookmark" size={14} />
                    </button>
                  </span>
                  {openTafsir === a.verse && (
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
        <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 18, gap: 10 }}>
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
  }, [meta, ayas, s, data, player.highlight, player.isPlaying, openTafsir, tafsir, settings.bookmarks])

  return (
    <div>
      <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap', marginBottom: 16 }}>
        <h2 style={{ fontSize: 22, fontWeight: 800, margin: 0, display: 'flex', gap: 9, alignItems: 'center' }}>
          <Icon name="quran" /> المصحف الشريف
        </h2>
        <div style={{ flex: 1 }} />
        {tab === 'list' && (
          <div style={{ position: 'relative', flex: '1 1 260px', maxWidth: 420 }}>
            <input className="input" placeholder="🔍 ابحث في القرآن الكريم..." value={query} onChange={(e) => doSearch(e.target.value)} />
          </div>
        )}
        {tab === 'read' && (
          <Link to="/quran" className="btn" style={{ textDecoration: 'none' }}><Icon name="chevR" size={15} /> الفهرس</Link>
        )}
      </div>

      {/* reciter picker */}
      {tab === 'read' && player.reciters.length > 0 && (
        <div className="card" style={{ padding: 12, marginBottom: 16, display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
          <span className="chip"><Icon name="mic" size={14} /> القارئ</span>
          <select
            className="input"
            style={{ flex: 1, minWidth: 200, padding: '9px 12px' }}
            value={settings.reciterId}
            onChange={(e) => player.setReciter(Number(e.target.value))}
          >
            {player.reciters.map((r) => (
              <option key={r.id} value={r.id}>
                {r.nameAr}{r.note ? ` — ${r.note}` : ''} {r.islamic ? '★' : ''}
              </option>
            ))}
          </select>
          <span style={{ fontSize: 12, color: 'var(--muted)', fontWeight: 600 }}>
            ★ = تشغيل آية آية مع تحديد المُسموع
          </span>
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
              {settings.bookmarks.length > 0 && (
                <div style={{ marginBottom: 16 }}>
                  <div className="section-title" style={{ marginTop: 0 }}>العلامات المرجعية</div>
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    {settings.bookmarks.map((b, i) => (
                      <Link key={i} to={`/quran/${b.s}?ayah=${b.a}`} className="chip chip-gold" style={{ textDecoration: 'none' }}>
                        <Icon name="bookmark" size={13} /> {data?.chapters[b.s - 1]?.name} : {b.a}
                      </Link>
                    ))}
                  </div>
                </div>
              )}
              <div style={{ display: 'grid', gap: 9 }}>
                {(data?.chapters || Array.from({ length: 114 }, (_, i) => ({ id: i + 1, name: '...', total_verses: 0, type: '' }))).map((c, i) => (
                  <Link key={c.id} to={`/quran/${c.id}`} className="list-row">
                    <div className="num-badge"><span>{c.id}</span></div>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontWeight: 800, fontSize: 16.5, fontFamily: 'var(--font-quran)' }}>{c.name}</div>
                      <div style={{ fontSize: 12, color: 'var(--muted)', fontWeight: 600, marginTop: 2 }}>
                        {c.transliteration} · {c.type === 'meccan' ? 'مكية' : 'مدنية'} · {c.total_verses} آية
                      </div>
                    </div>
                    <Icon name="chevL" size={18} style={{ color: 'var(--muted)' }} />
                  </Link>
                ))}
                {!data && <div className="skeleton" style={{ height: 400 }} />}
              </div>
            </>
          )}
        </>
      )}

      {tab === 'read' && <div>{reader || <div className="skeleton" style={{ height: 500 }} />}</div>}
    </div>
  )
}
