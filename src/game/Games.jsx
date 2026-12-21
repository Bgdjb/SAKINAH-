import React, { useState, useEffect, useMemo } from 'react'
import Icon from '../components/Icon.jsx'
import { beep } from './sound.js'

function shuffle(arr) {
  const a = [...arr]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

/* ===== اختبر معلوماتك — اختيار من متعدد =====
   onPick(i) — the engine decides correctness (so it can count mistakes). */
export function QuizGame({ q, wrongPicks, onPick, locked, sound }) {
  const opts = useMemo(() => q.options.map((text, i) => ({ text, i })), [q])
  return (
    <div className="gq-options">
      {opts.map((o) => {
        const wrong = wrongPicks.includes(o.i)
        const showRight = locked && o.i === q.correct
        return (
          <button
            key={o.i}
            className={
              'gq-option' +
              (showRight ? ' right' : '') +
              (wrong ? ' wrong' : '') +
              (locked && !showRight && !wrong ? ' dim' : '')
            }
            disabled={locked || wrong}
            onClick={() => { beep('click', sound); onPick(o.i) }}
          >
            <span className="gq-letter">{['أ', 'ب', 'ج', 'د'][o.i]}</span>
            <span>{o.text}</span>
            {showRight && <Icon name="check" size={18} />}
            {wrong && <Icon name="close" size={18} />}
          </button>
        )
      })}
    </div>
  )
}

/* ===== رتب الكلمات — ترتيب ===== */
export function WordOrderGame({ q, nudge, onTry, locked, sound }) {
  const initial = useMemo(() => shuffle(q.words.map((w, i) => ({ w, i }))), [q])
  const [bank, setBank] = useState(initial)
  const [answer, setAnswer] = useState([])
  useEffect(() => { // on a wrong attempt, clear the current attempt
    if (nudge > 0) { setBank(shuffle(q.words.map((w, i) => ({ w, i })))); setAnswer([]) }
  }, [nudge, q])

  const pick = (item) => {
    if (locked) return
    beep('click', sound)
    setBank((b) => b.filter((x) => x.i !== item.i))
    setAnswer((a) => [...a, item])
  }
  const unpick = (item) => {
    if (locked) return
    beep('click', sound)
    setAnswer((a) => a.filter((x) => x.i !== item.i))
    setBank((b) => [...b, item])
  }
  const check = () => {
    if (locked || answer.length !== q.words.length) return
    const ok = answer.every((x, i) => x.w === q.words[i])
    beep(ok ? 'correct' : 'wrong', sound)
    onTry(ok)
  }

  return (
    <div className="gw">
      <div className="gw-zone gw-answer">
        <div className="gw-label">ترتيبك</div>
        <div className="gw-slots">
          {answer.map((x) => (
            <button key={x.i} className="gw-chip in" onClick={() => unpick(x)} disabled={locked}>{x.w}</button>
          ))}
          {answer.length === 0 && <span className="gw-empty">اضغط الكلمات بالترتيب الصحيح ↓</span>}
        </div>
      </div>
      <div className="gw-zone gw-bank">
        <div className="gw-label">الكلمات</div>
        <div className="gw-slots">
          {bank.map((x) => (
            <button key={x.i} className="gw-chip" onClick={() => pick(x)} disabled={locked}>{x.w}</button>
          ))}
          {bank.length === 0 && <span className="gw-empty">✓</span>}
        </div>
      </div>
      <button
        className="btn btn-gold gw-check"
        onClick={() => { beep('click', sound); check() }}
        disabled={locked || answer.length !== q.words.length}
      >
        تحقق من الترتيب ✓
      </button>
    </div>
  )
}

/* ===== طابق المعنى — مطابقة ===== */
export function MatchingGame({ q, nudge, onTry, locked, sound }) {
  const lefts = useMemo(() => q.pairs.map((p, i) => ({ text: p[0], i })), [q])
  const rightsInit = useMemo(() => shuffle(q.pairs.map((p, i) => ({ text: p[1], i }))), [q])
  const [sel, setSel] = useState(null)
  const [matched, setMatched] = useState({})   // leftIdx -> rightIdx
  const [shaking, setShaking] = useState(false)

  const shakeNow = () => {
    setShaking(false)
    requestAnimationFrame(() => setShaking(true))
    setTimeout(() => setShaking(false), 500)
  }

  const tapLeft = (i) => {
    if (locked || matched[i] !== undefined) return
    beep('click', sound)
    setSel(i === sel ? null : i)
  }
  const tapRight = (pairIdx) => {
    // right buttons carry the original pair index of their text
    if (locked || sel === null) return
    if (sel === pairIdx) {
      beep('correct', sound)
      const m = { ...matched, [sel]: pairIdx }
      setMatched(m)
      setSel(null)
      if (Object.keys(m).length === q.pairs.length) onTry(true)
    } else {
      beep('wrong', sound)
      shakeNow()
      setSel(null)
      onTry(false) // counts a mistake (does not reveal the answer)
    }
  }

  return (
    <div className={'gm' + (shaking ? ' shake' : '')}>
      <div className="gm-col">
        <div className="gw-label">الطرف الأول</div>
        {lefts.map((l) => {
          const done = matched[l.i] !== undefined
          return (
            <button
              key={l.i}
              className={'gm-item' + (done ? ' done' : '') + (sel === l.i ? ' sel' : '')}
              disabled={locked || done}
              onClick={() => tapLeft(l.i)}
            >
              {l.text} {done && <Icon name="check" size={15} />}
            </button>
          )
        })}
      </div>
      <div className="gm-col">
        <div className="gw-label">الطرف الثاني</div>
        {rightsInit.map((r) => {
          const done = Object.values(matched).includes(r.i)
          return (
            <button
              key={r.i}
              className={'gm-item alt' + (done ? ' done' : '')}
              disabled={locked || done || sel === null}
              onClick={() => tapRight(r.i)}
            >
              {r.text}
            </button>
          )
        })}
      </div>
    </div>
  )
}

export function GameView({ q, wrongPicks, nudge, onTry, onPick, locked, sound }) {
  if (q.type === 'quiz') return <QuizGame q={q} wrongPicks={wrongPicks} onPick={onPick} locked={locked} sound={sound} />
  if (q.type === 'word_order') return <WordOrderGame q={q} nudge={nudge} onTry={onTry} locked={locked} sound={sound} />
  if (q.type === 'matching') return <MatchingGame q={q} nudge={nudge} onTry={onTry} locked={locked} sound={sound} />
  return null
}
