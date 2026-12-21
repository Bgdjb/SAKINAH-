import React, { useState, useRef } from 'react'
import Icon from '../components/Icon.jsx'
import { GameView } from './Games.jsx'
import { SOURCES, getLevel, nextLevelId, isLevelUnlocked } from './content.js'
import { beep } from './sound.js'

function SourceLine({ id }) {
  const s = SOURCES[id]
  if (!s) return null
  return (
    <div className="g-source">
      <Icon name="book" size={14} />
      <span><b>{s.title}</b> — {s.publisher} · {s.ref}</span>
      {s.status === 'verified' && <span className="g-verified">✓ مُتحقَّق</span>}
    </div>
  )
}

export function Stars({ n, size = 20, animate = false }) {
  return (
    <span className={'g-stars' + (animate ? ' anim' : '')}>
      {[1, 2, 3].map((i) => (
        <span
          key={i}
          className={'g-star' + (i <= n ? ' on' : '')}
          style={{ fontSize: size, animationDelay: animate ? `${i * 0.3}s` : undefined }}
        >
          ★
        </span>
      ))}
    </span>
  )
}

export default function LevelEngine({ levelId, settings, progress, onLearn, onFinish, onExit, onNavigate }) {
  const level = getLevel(levelId)
  const [idx, setIdx] = useState(0)
  const [phase, setPhase] = useState('intro') // intro | play | revealed | results
  const [attempts, setAttempts] = useState(0)   // wrong attempts on current question
  const [wrongPicks, setWrongPicks] = useState([])
  const [nudge, setNudge] = useState(0)
  const [mistakes, setMistakes] = useState(0)   // wrong attempts across the level
  const [stars, setStars] = useState(0)
  const savedRef = useRef(false)

  if (!level) {
    return (
      <div className="card" style={{ padding: 30, textAlign: 'center' }}>
        <b>المرحلة غير موجودة</b>
        <div style={{ marginTop: 14 }}>
          <button className="btn btn-gold" onClick={onExit}>عودة إلى الخريطة</button>
        </div>
      </div>
    )
  }

  const q = level.questions[idx]
  const sound = settings.sound
  const showHints = settings.difficulty === 'beginner'
  const unlocked = isLevelUnlocked(levelId, progress)

  const reveal = () => { setPhase('revealed'); onLearn(q.id) }

  const registerMistake = () => {
    beep('wrong', sound)
    setMistakes((m) => m + 1)
    setAttempts((a) => a + 1)
    setNudge((n) => n + 1)
    // two strikes → reveal (matching keeps going; it self-checks per pair)
    if (q.type !== 'matching' && attempts + 1 >= 2) reveal()
  }

  const handleQuizPick = (i) => {
    if (phase !== 'play') return
    if (i === q.correct) { beep('correct', sound); reveal(); return }
    setWrongPicks((w) => (w.includes(i) ? w : [...w, i]))
    registerMistake()
  }

  const handleTry = (ok) => {
    if (phase !== 'play') return
    if (ok) { beep('correct', sound); reveal(); return }
    registerMistake()
  }

  const start = () => { setPhase('play'); beep('click', sound) }

  const retryQuestion = () => {
    setPhase('play'); setWrongPicks([]); setNudge(0); setAttempts(0)
    beep('click', sound)
  }

  const next = () => {
    if (idx + 1 < level.questions.length) {
      setIdx(idx + 1)
      setPhase('play')
      setAttempts(0); setWrongPicks([]); setNudge(0)
      beep('click', sound)
    } else {
      const s = mistakes === 0 ? 3 : mistakes <= 2 ? 2 : 1
      setStars(s)
      setPhase('results')
      beep('star', sound)
      if (!savedRef.current) {
        savedRef.current = true
        onFinish(s, mistakes)
      }
    }
  }

  const nextId = nextLevelId(levelId)
  const nextLevel = nextId ? getLevel(nextId) : null

  /* ===== intro ===== */
  if (phase === 'intro') {
    return (
      <div className="g-card g-intro">
        <div className="g-intro-badge">المرحلة {level.order} من 10</div>
        <h2 className="g-title">{level.title}</h2>
        <div className="g-meta">
          <span className="chip chip-gold">
            {level.difficulty === 'beginner' ? 'مبتدئ' : level.difficulty === 'medium' ? 'متوسط' : 'متقدم'}
          </span>
          <span className="chip">{level.questions.length} أسئلة</span>
          <span className="chip">حتى3 نجوم</span>
        </div>
        <p style={{ color: 'var(--muted)', lineHeight: 2, fontSize: 14.5 }}>
          اقرأ السؤال جيدًا واختر الإجابة. بعد كل إجابة يظهر التوضيح ومصدر المعلومة —
          فالمهم أن تتعلم، لا أن تنافس.
        </p>
        {!unlocked && <div className="g-warn">هذه المرحلة مقفلة — أكمل المرحلة السابقة أولًا.</div>}
        <div style={{ display: 'flex', gap: 10, justifyContent: 'center', marginTop: 8, flexWrap: 'wrap' }}>
          <button className="btn" onClick={onExit}><Icon name="chevR" size={16} /> خريطة العوالم</button>
          <button className="btn btn-gold" style={{ padding: '12px 34px' }} onClick={start} disabled={!unlocked}>
            ابدأ المرحلة ▶
          </button>
        </div>
      </div>
    )
  }

  /* ===== results ===== */
  if (phase === 'results') {
    return (
      <div className="g-card g-results">
        <div className="g-results-emoji">{stars === 3 ? '🏆' : stars === 2 ? '🎉' : '📖'}</div>
        <h2 className="g-title">أتممت مرحلة «{level.title}»</h2>
        <Stars n={stars} size={40} animate />
        <div className="g-stats">
          <div><b>{level.questions.length}</b><span>أسئلة</span></div>
          <div><b>{mistakes}</b><span>محاولات خاطئة</span></div>
          <div><b>{stars}</b><span>نجوم</span></div>
        </div>
        <p style={{ color: 'var(--muted)', fontSize: 14, lineHeight: 2 }}>
          تقدّمك محفوظ تلقائيًا على جهازك. أعد المرحلة لجمع3 نجوم أو تابع الرحلة.
        </p>
        <div style={{ display: 'flex', gap: 10, justifyContent: 'center', flexWrap: 'wrap', marginTop: 6 }}>
          <button className="btn" onClick={onExit}><Icon name="map" size={16} /> الخريطة</button>
          <button className="btn" onClick={() => onNavigate('restart')}>إعادة المرحلة</button>
          {nextLevel && (
            <button className="btn btn-green" onClick={() => onNavigate('next', nextLevel.id)}>
              التالية: {nextLevel.title} <Icon name="chevL" size={16} />
            </button>
          )}
          {!nextLevel && (
            <button className="btn btn-gold" onClick={() => onNavigate('complete')}>
              🏰 اكتملت المدينة! عرض الإنجازات
            </button>
          )}
        </div>
      </div>
    )
  }

  /* ===== play / revealed ===== */
  const src = SOURCES[q.source]
  const typeLabel = q.type === 'quiz' ? '🎯 اختبر معلوماتك' : q.type === 'word_order' ? '🧩 رتب الكلمات' : '🔗 طابق المعنى'
  return (
    <div className="g-card">
      <div className="g-progress-row">
        <button className="btn btn-ghost" onClick={onExit} style={{ padding: '6px 10px' }} title="خروج">
          <Icon name="chevR" size={16} />
        </button>
        <div className="g-progress">
          <div style={{ width: `${((idx + (phase === 'revealed' ? 1 : 0)) / level.questions.length) * 100}%` }} />
        </div>
        <span className="g-qcount">{idx + 1}/{level.questions.length}</span>
        <span className="g-mistakes" title="محاولات خاطئة">❌ {mistakes}</span>
      </div>

      <div className="g-qtype">{typeLabel}</div>
      <div className="g-prompt">{q.prompt}</div>

      {showHints && phase === 'play' && q.hint && (
        <div className="g-hint"><Icon name="info" size={14} /> تلميح: {q.hint}</div>
      )}

      {phase === 'play' && (
        <GameView
          q={q}
          wrongPicks={wrongPicks}
          nudge={nudge}
          onTry={handleTry}
          onPick={handleQuizPick}
          locked={false}
          sound={sound}
        />
      )}

      {phase === 'revealed' && (
        <div className="g-explain ok">
          <div className="g-explain-head"><Icon name="check" size={18} /> التوضيح</div>
          <div className="g-explain-text">{q.explanation}</div>
          {src && <SourceLine id={q.source} />}
          <div style={{ display: 'flex', gap: 10, marginTop: 14, flexWrap: 'wrap' }}>
            {attempts > 0 && (
              <button className="btn" onClick={retryQuestion}>🔁 حاول هذا السؤال مرة أخرى</button>
            )}
            <button className="btn btn-green" style={{ padding: '11px 30px' }} onClick={next}>
              {idx + 1 < level.questions.length ? 'السؤال التالي ▶' : 'إنهاء المرحلة 🏁'}
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
