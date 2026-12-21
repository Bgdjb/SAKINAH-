import React, { useState, useEffect, useRef, useCallback } from 'react'
import Icon from '../components/Icon.jsx'
import LevelEngine, { Stars } from './LevelEngine.jsx'
import { QuizGame } from './Games.jsx'
import {
  WORLDS, LEVELS, BADGES, DAILY_POOL, SOURCES,
  getLevel, getWorld, isLevelUnlocked, totalStars,
} from './content.js'
import { loadProgress, saveProgress, patchProgress, DEFAULT_PROGRESS } from './progress.js'
import { createScene } from './scene3d.js'
import { beep } from './sound.js'
import './game.css'

/* =================3D backdrop ================= */
function Backdrop({ quality, motion }) {
  const ref = useRef(null)
  const [state, setState] = useState('loading')
  useEffect(() => {
    let disposed = false
    let cleanup = null
    setState('loading')
    createScene(ref.current, { quality, motion })
      .then((d) => {
        if (disposed) { if (d) d(); return }
        if (d) { cleanup = d; setState('ok') } else setState('no-webgl')
      })
      .catch(() => { if (!disposed) setState('no-webgl') })
    return () => { disposed = true; if (cleanup) cleanup() }
  }, [quality, motion])
  return (
    <div className="g-backdrop" ref={ref}>
      {state === 'loading' && <div className="g-backdrop-note">… جارٍ بناء العالم</div>}
      {state === 'no-webgl' && (
        <div className="g-backdrop-fallback">
          <span>🌙</span>
          <div>عرض ثلاثي الأبعاد غير مدعوم على هذا الجهاز — الخريطة تعمل بشكل كامل بدونه.</div>
        </div>
      )}
    </div>
  )
}

/* ================= helpers ================= */
function findQuestion(qid) {
  for (const l of LEVELS) {
    const q = l.questions.find((x) => x.id === qid)
    if (q) return { q, level: l }
  }
  return null
}
function dailyIndex() {
  const d = new Date()
  return Math.floor((d - new Date(d.getFullYear(), 0, 0)) / 86400000)
}
const todayKey = () => new Date().toDateString()

/* ================= screens ================= */
function GameHome({ progress, go, onLearn, onDailyDone, settings }) {
  const doneCount = Object.keys(progress.completed).length
  const stars = totalStars(progress)
  const next = LEVELS.find((l) => !progress.completed[l.id]) || LEVELS[0]
  const daily = DAILY_POOL[dailyIndex() % DAILY_POOL.length]
  const dailyDone = progress.dailyDone === todayKey()
  const [dailyPhase, setDailyPhase] = useState(dailyDone ? 'done' : 'question')
  const [dailyWrong, setDailyWrong] = useState([])
  const [dailyRevealed, setDailyRevealed] = useState(dailyDone)

  const answerDaily = (i) => {
    if (dailyPhase !== 'question') return
    if (i === daily.correct) {
      beep('correct', settings.sound)
      setDailyRevealed(true)
      setDailyPhase('revealed')
      onLearn(daily.id)
      onDailyDone()
    } else {
      beep('wrong', settings.sound)
      setDailyWrong((w) => (w.includes(i) ? w : [...w, i]))
    }
  }

  return (
    <div className="g-home">
      <div className="g-hero">
        <Backdrop quality={settings.quality} motion={settings.motion} />
        <div className="g-hero-overlay">
          <div className="g-logo">ن</div>
          <h1 className="g-brand">رحلة النور</h1>
          <div className="g-brand-en">NOOR JOURNEY</div>
          <p className="g-slogan">تعلّم، اكتشف، وانطلق في رحلة المعرفة</p>
          <div className="g-statbar">
            <span>⭐ {stars} نجمة</span>
            <span>🏰 {doneCount}/10 مراحل</span>
            <span>📚 {progress.encyclopedia.length} معلومة</span>
          </div>
        </div>
      </div>

      <div className="g-actions">
        <button className="btn btn-gold g-big" onClick={() => { beep('click', settings.sound); go({ n: 'play', levelId: next.id }) }}>
          <Icon name="play" size={18} /> {doneCount === 0 ? 'ابدأ الرحلة' : doneCount >= 10 ? 'أعد التحدي' : `متابعة: ${next.title}`}
        </button>
        <button className="btn btn-green g-big" onClick={() => { beep('click', settings.sound); go({ n: 'map' }) }}>
          <Icon name="map" size={18} /> خريطة العوالم
        </button>
      </div>

      {/* daily puzzle */}
      <div className="section-title">لغز اليوم التعليمي</div>
      <div className="g-card">
        {dailyPhase === 'question' && (
          <>
            <div className="g-qtype">🎯 سؤال يومي</div>
            <div className="g-prompt">{daily.prompt}</div>
            <QuizGame q={daily} wrongPicks={dailyWrong} onPick={answerDaily} locked={false} sound={settings.sound} />
          </>
        )}
        {dailyRevealed && (
          <div className="g-explain ok">
            <div className="g-explain-head"><Icon name="check" size={18} /> {dailyDone || dailyPhase === 'revealed' ? 'التوضيح' : ''}</div>
            <div className="g-explain-text">{daily.explanation}</div>
            <div className="g-source">
              <Icon name="book" size={14} />
              <span><b>{SOURCES[daily.source]?.title}</b> — {SOURCES[daily.source]?.ref}</span>
            </div>
            <div style={{ marginTop: 10, color: 'var(--muted)', fontSize: 13.5, fontWeight: 700 }}>
              {dailyDone || dailyPhase === 'revealed' ? 'أُضيفت إلى موسوعة المعرفة ✓ يتجدد لغز الغد.' : ''}
            </div>
          </div>
        )}
        {dailyDone && dailyPhase === 'question' && (
          <div style={{ color: 'var(--green)', fontWeight: 800 }}>✓ أجبت عن لغز اليوم — عُد غدًا لسؤال جديد.</div>
        )}
      </div>

      <div className="section-title">أقسام اللعبة</div>
      <div className="grid-3">
        <div className="tile" style={{ cursor: 'pointer' }} onClick={() => go({ n: 'map' })}>
          <div className="tile-ico green"><Icon name="map" /></div>
          <b>خريطة العوالم</b><span style={{ fontSize: 12, color: 'var(--muted)' }}>5 عوالم ومراحلها</span>
        </div>
        <div className="tile" style={{ cursor: 'pointer' }} onClick={() => go({ n: 'ency' })}>
          <div className="tile-ico"><Icon name="quran" /></div>
          <b>موسوعة المعرفة</b><span style={{ fontSize: 12, color: 'var(--muted)' }}>ما تعلّمته في الرحلة</span>
        </div>
        <div className="tile" style={{ cursor: 'pointer' }} onClick={() => go({ n: 'badges' })}>
          <div className="tile-ico gold"><Icon name="shield" /></div>
          <b>الإنجازات</b><span style={{ fontSize: 12, color: 'var(--muted)' }}>شاراتك التعليمية</span>
        </div>
        <div className="tile" style={{ cursor: 'pointer' }} onClick={() => go({ n: 'settings' })}>
          <div className="tile-ico"><Icon name="gear" /></div>
          <b>إعدادات اللعبة</b><span style={{ fontSize: 12, color: 'var(--muted)' }}>الصوت والحركة والجودة</span>
        </div>
      </div>
    </div>
  )
}

function WorldMap({ progress, go, settings }) {
  const doneCount = Object.keys(progress.completed).length
  return (
    <div>
      <ScreenHead title="خريطة العوالم" sub="5 عوالم — العالم الأول متاح الآن، والبقية قيد المراجعة العلمية" onBack={() => go({ n: 'home' })} />
      <div className="g-worlds">
        {WORLDS.map((w) => {
          const playable = w.status === 'playable'
          const prog = playable ? Math.round((doneCount / LEVELS.length) * 100) : 0
          return (
            <div
              key={w.id}
              className={'g-world' + (playable ? ' open' : ' locked')}
              style={{ '--w': w.color }}
              onClick={() => { if (playable) { beep('click', settings.sound); go({ n: 'world', id: w.id }) } }}
              role={playable ? 'button' : undefined}
              tabIndex={playable ? 0 : undefined}
            >
              <div className="g-world-emoji">{w.emoji}</div>
              <div className="g-world-body">
                <div className="g-world-top">
                  <b>{w.title}</b>
                  {playable
                    ? <span className="chip chip-green">متاح الآن</span>
                    : <span className="chip"><Icon name="lock" size={13} /> قيد المراجعة — قريبًا</span>}
                </div>
                <p>{w.desc}</p>
                {playable ? (
                  <>
                    <div className="g-world-bar"><div style={{ width: prog + '%' }} /></div>
                    <div className="g-world-foot">{doneCount} من {LEVELS.length} مراحل · {totalStars(progress)} نجمة</div>
                  </>
                ) : (
                  <div className="g-world-foot">10 مراحل مخطط لها — تُنشر بعد مراجعة مصادرها</div>
                )}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}

function WorldPage({ worldId, progress, go, settings }) {
  const world = getWorld(worldId)
  if (!world) return null
  const levels = LEVELS.filter((l) => l.worldId === worldId)
  return (
    <div>
      <ScreenHead title={`${world.emoji} ${world.title}`} sub={world.desc} onBack={() => go({ n: 'map' })} />
      <div className="g-levels">
        {levels.map((l) => {
          const unlocked = isLevelUnlocked(l.id, progress)
          const rec = progress.completed[l.id]
          return (
            <div
              key={l.id}
              className={'g-level' + (rec ? ' done' : '') + (unlocked ? '' : ' locked')}
              onClick={() => {
                if (!unlocked) { beep('wrong', settings.sound); return }
                beep('click', settings.sound)
                go({ n: 'play', levelId: l.id })
              }}
              role="button"
              tabIndex={0}
            >
              <div className="g-level-num">{unlocked || rec ? l.order : <Icon name="lock" size={16} />}</div>
              <div className="g-level-body">
                <b>{l.title}</b>
                <div className="g-level-meta">
                  <span>{l.difficulty === 'beginner' ? 'مبتدئ' : l.difficulty === 'medium' ? 'متوسط' : 'متقدم'}</span>
                  <span>·</span>
                  <span>{l.questions.length} أسئلة</span>
                </div>
              </div>
              {rec ? <Stars n={rec.stars} size={16} /> : unlocked ? <span className="g-level-go">▶</span> : null}
            </div>
          )
        })}
      </div>
    </div>
  )
}

function Encyclopedia({ progress, go, settings }) {
  const items = progress.encyclopedia.map(findQuestion).filter(Boolean)
  return (
    <div>
      <ScreenHead title="موسوعة المعرفة" sub={`${items.length} معلومة تعلّمتها في رحلة النور`} onBack={() => go({ n: 'home' })} />
      {items.length === 0 && (
        <div className="card" style={{ padding: 30, textAlign: 'center', color: 'var(--muted)' }}>
          <div style={{ fontSize: 40, marginBottom: 8 }}>📚</div>
          لم تُفتح أي معلومة بعد — أجب عن الأسئلة في المراحل ولغز اليوم لتُسجَّل هنا مع مصادرها.
        </div>
      )}
      <div style={{ display: 'grid', gap: 12 }}>
        {items.map(({ q, level }, i) => (
          <div key={q.id} className="g-card">
            <div className="g-ency-meta">
              <span className="chip chip-gold">{level.title}</span>
              <span className="chip">{q.type === 'quiz' ? 'سؤال' : q.type === 'word_order' ? 'ترتيب' : 'مطابقة'}</span>
            </div>
            <div className="g-prompt" style={{ fontSize: 16.5 }}>{q.prompt}</div>
            <div className="g-explain-text">{q.explanation}</div>
            <div className="g-source">
              <Icon name="book" size={14} />
              <span><b>{SOURCES[q.source]?.title}</b> — {SOURCES[q.source]?.ref}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

function Achievements({ progress, go }) {
  return (
    <div>
      <ScreenHead title="الإنجازات" sub="شارات تعليمية تُكسب بحل الألغاز فقط — لا نقاط على العبادات أبدًا" onBack={() => go({ n: 'home' })} />
      <div className="grid-3">
        {BADGES.map((b) => {
          const earned = progress.badges.includes(b.id)
          return (
            <div key={b.id} className={'g-badge' + (earned ? ' earned' : '')}>
              <div className="g-badge-emoji">{earned ? b.emoji : '🔒'}</div>
              <b>{b.title}</b>
              <p>{b.desc}</p>
              <span className={'chip ' + (earned ? 'chip-green' : '')}>{earned ? '✓ مُنحت' : 'لم تُمنح بعد'}</span>
            </div>
          )
        })}
      </div>
      <div className="card" style={{ marginTop: 18, padding: 16, fontSize: 13.5, color: 'var(--muted)', lineHeight: 2 }}>
        <Icon name="info" size={15} style={{ color: 'var(--gold)', verticalAlign: -3 }} /> المكافآت في رحلة النور تعليمية بالكامل:
        نجوم وشارات وفتح محتوى — ولا توجد أي مكافآت مرتبطة بالصلاة أو الذكر أو العبادات.
      </div>
    </div>
  )
}

function GameSettings({ progress, go, patch, settings }) {
  const set = (patchSettings) => patch((p) => ({ ...p, settings: { ...p.settings, ...patchSettings } }))
  const reset = () => {
    if (confirm('سيُحذف تقدمك في اللعبة بالكامل. هل أنت متأكد؟')) {
      saveProgress({ ...DEFAULT_PROGRESS }).then(() => location.reload())
    }
  }
  return (
    <div>
      <ScreenHead title="إعدادات اللعبة" onBack={() => go({ n: 'home' })} />
      <div style={{ display: 'grid', gap: 14 }}>
        <div className="g-card">
          <b className="g-set-title"><Icon name="adhan" size={17} /> الصوت</b>
          <button className={'btn ' + (settings.sound ? 'btn-green' : '')} style={{ marginTop: 10 }}
            onClick={() => set({ sound: !settings.sound })}>
            {settings.sound ? '🔊 مؤثرات الصوت مُفعّلة' : '🔇 الصوت متوقف'}
          </button>
        </div>
        <div className="g-card">
          <b className="g-set-title"><Icon name="azkar" size={17} /> الحركة والرسوم</b>
          <div style={{ display: 'flex', gap: 8, marginTop: 10, flexWrap: 'wrap' }}>
            <button className={'btn ' + (settings.motion ? 'btn-green' : '')} onClick={() => set({ motion: !settings.motion })}>
              {settings.motion ? '🎬 الحركة مُفعّلة' : '⏸ الحركة متوقفة'}
            </button>
          </div>
          <div style={{ fontSize: 13, color: 'var(--muted)', marginTop: 8 }}>إيقاف الحركة يقلل استهلاك البطارية ويريح من يفضل الهدوء.</div>
        </div>
        <div className="g-card">
          <b className="g-set-title"><Icon name="star" size={17} /> جودة الرسوم ثلاثية الأبعاد</b>
          <div style={{ display: 'flex', gap: 8, marginTop: 10, flexWrap: 'wrap' }}>
            {[['lite', ' economy — Lite'], ['balanced', ' — متوازن'], ['high', ' — عالية']].map(([v, l]) => (
              <button key={v} className={'btn ' + (settings.quality === v ? 'btn-gold' : '')} onClick={() => set({ quality: v })}>
                {l}
              </button>
            ))}
          </div>
          <div style={{ fontSize: 13, color: 'var(--muted)', marginTop: 8 }}>
            Lite للأجهزة الضعيفة (بدون ظلال)، Balanced هو الافتراضي، High للأجهزة القوية.
          </div>
        </div>
        <div className="g-card">
          <b className="g-set-title"><Icon name="info" size={17} /> مستوى التلميحات</b>
          <div style={{ display: 'flex', gap: 8, marginTop: 10, flexWrap: 'wrap' }}>
            <button className={'btn ' + (settings.difficulty === 'beginner' ? 'btn-green' : '')}
              onClick={() => set({ difficulty: 'beginner' })}>مبتدئ — مع تلميحات</button>
            <button className={'btn ' + (settings.difficulty === 'advanced' ? 'btn-green' : '')}
              onClick={() => set({ difficulty: 'advanced' })}>متقدم — بدون تلميحات</button>
          </div>
        </div>
        <div className="g-card">
          <b className="g-set-title" style={{ color: 'var(--danger)' }}><Icon name="refresh" size={17} /> تصفير التقدم</b>
          <button className="btn" style={{ marginTop: 10, color: 'var(--danger)' }} onClick={reset}>
            حذف كل تقدم اللعبة من هذا الجهاز
          </button>
        </div>
      </div>
    </div>
  )
}

function ScreenHead({ title, sub, onBack }) {
  return (
    <div style={{ marginBottom: 18 }}>
      <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
        <button className="btn" onClick={onBack} style={{ padding: '9px 13px' }}><Icon name="chevR" size={16} /></button>
        <h2 style={{ fontSize: 22, fontWeight: 800, margin: 0 }}>{title}</h2>
      </div>
      {sub && <div style={{ color: 'var(--muted)', fontSize: 13.5, marginTop: 8, lineHeight: 1.9, fontWeight: 600 }}>{sub}</div>}
    </div>
  )
}

/* ================= shell ================= */
export default function NoorJourney() {
  const [progress, setProgress] = useState(null)
  const [view, setView] = useState({ n: 'home' })
  const [playKey, setPlayKey] = useState(0)

  useEffect(() => { loadProgress().then(setProgress) }, [])

  const patch = useCallback(async (fn) => {
    const next = await patchProgress(fn)
    setProgress(next)
    return next
  }, [])

  const go = (v) => { setView(v); window.scrollTo(0, 0) }

  const learn = useCallback((qid) => {
    patch((p) => (p.encyclopedia.includes(qid) ? p : { ...p, encyclopedia: [...p.encyclopedia, qid] }))
  }, [patch])

  const recomputeBadges = (p) => {
    const earned = BADGES.filter((b) => b.rule(p)).map((b) => b.id)
    return { ...p, badges: [...new Set([...p.badges, ...earned])] }
  }

  const finishLevel = useCallback((levelId, stars, mistakes) => {
    patch((p) => recomputeBadges({
      ...p,
      completed: {
        ...p.completed,
        [levelId]: {
          stars: Math.max(stars, p.completed[levelId]?.stars || 0),
          date: new Date().toISOString(),
          wrong: mistakes,
        },
      },
      lastLevel: levelId,
    }))
  }, [patch])

  const onDailyDone = useCallback(() => {
    patch((p) => recomputeBadges({ ...p, dailyDone: todayKey() }))
  }, [patch])

  const onNavigate = (action, levelId) => {
    if (action === 'restart') { setPlayKey((k) => k + 1); window.scrollTo(0, 0) }
    else if (action === 'next') { setView({ n: 'play', levelId }); setPlayKey((k) => k + 1); window.scrollTo(0, 0) }
    else if (action === 'complete') go({ n: 'badges' })
  }

  if (!progress) {
    return <div className="g-loading"><div className="spinner" /> <span>… تُجهّز رحلة النور</span></div>
  }

  return (
    <div className="g-shell">
      <div className="g-topbar">
        <div className="g-topbrand">
          <span className="g-toplogo">ن</span>
          <div>
            <b>رحلة النور</b>
            <span>NOOR JOURNEY</span>
          </div>
        </div>
        <div className="g-topstats">
          <span>⭐ {totalStars(progress)}</span>
          <span>📚 {progress.encyclopedia.length}</span>
        </div>
      </div>

      {view.n === 'home' && (
        <GameHome progress={progress} go={go} onLearn={learn} onDailyDone={onDailyDone} settings={progress.settings} />
      )}
      {view.n === 'map' && <WorldMap progress={progress} go={go} settings={progress.settings} />}
      {view.n === 'world' && <WorldPage worldId={view.id} progress={progress} go={go} settings={progress.settings} />}
      {view.n === 'play' && (
        <div key={playKey}>
          <LevelEngine
            levelId={view.levelId}
            settings={progress.settings}
            progress={progress}
            onLearn={learn}
            onFinish={(s, m) => finishLevel(view.levelId, s, m)}
            onExit={() => go({ n: 'world', id: getLevel(view.levelId)?.worldId || 'w1' })}
            onNavigate={onNavigate}
          />
        </div>
      )}
      {view.n === 'ency' && <Encyclopedia progress={progress} go={go} settings={progress.settings} />}
      {view.n === 'badges' && <Achievements progress={progress} go={go} />}
      {view.n === 'settings' && <GameSettings progress={progress} go={go} patch={patch} settings={progress.settings} />}
    </div>
  )
}
