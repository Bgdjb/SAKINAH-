import React, { useEffect, useRef, useState } from 'react'
import { useStore } from '../store.jsx'
import Icon from '../components/Icon.jsx'
import { PageHead } from './Azkar.jsx'

const PRESETS = [
  { id: '33', target: 33, label: '٣٣', name: 'تسبيح بعد الصلاة' },
  { id: '100', target: 100, label: '١٠٠', name: 'سُبْحَانَ اللَّهِ' },
  { id: '333', target: 33, label: '٣٣×٣', name: 'الحمد لله + الله أكبر' },
  { id: '1000', target: 1000, label: '١٠٠٠', name: 'تسبيحة كاملة' },
]

const PHRASES = ['سُبْحَانَ اللَّهِ', 'الْحَمْدُ لِلَّهِ', 'اللَّهُ أَكْبَرُ', 'لَا إِلَٰهَ إِلَّا اللَّهُ', 'أَسْتَغْفِرُ اللَّهَ', 'اللَّهُمَّ صَلِّ عَلَى مُحَمَّدٍ']

export default function Tasbih() {
  const { settings, set } = useStore()
  // استمرار العدّ عند العودة للصفحة (محفوظ على الجهاز)
  const [count, setCount] = useState(() => settings.tasbihCount || 0)
  const [round, setRound] = useState(() => settings.tasbihRound || 0)
  const [target, setTarget] = useState(() => settings.tasbihTarget || 33)
  const [phrase, setPhrase] = useState(0)
  const [preset, setPreset] = useState(() => settings.tasbihPreset || '33')
  const [phase, setPhase] = useState(0)          // في وضع33×3:0=سبحان،1=الحمد،2=الكبرى
  const [flash, setFlash] = useState(false)      // وميض إتمام الدورة
  const [done, setDone] = useState(() => !!settings.tasbihDone) // اكتملت الدورة — الانتظار لدورة جديدة
  const [vibrate, setVibrate] = useState(() => settings.tasbihVibrate !== false)
  const [sound, setSound] = useState(() => settings.tasbihSound !== false)
  const total = settings.tasbihTotal || 0
  const audioCtx = useRef(null)

  // نقرة صغيرة (WebAudio) مع كل تسبيحة — تعمل بعد لمسة المستخدم الأولى
  const tick = () => {
    if (!sound) return
    try {
      const AC = window.AudioContext || window.webkitAudioContext
      if (!AC) return
      if (!audioCtx.current) audioCtx.current = new AC()
      const ctx = audioCtx.current
      if (ctx.state === 'suspended') ctx.resume().catch(() => {})
      const o = ctx.createOscillator()
      const g = ctx.createGain()
      o.type = 'sine'
      o.frequency.value = 920
      g.gain.setValueAtTime(0.05, ctx.currentTime)
      g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.07)
      o.connect(g)
      g.connect(ctx.destination)
      o.start()
      o.stop(ctx.currentTime + 0.08)
    } catch {}
  }

  const tap = () => {
    // بعد اكتمال الدورة: أول ضغطة تبدأ دورة جديدة من1
    if (done) {
      setDone(false)
      setCount(1)
      if (vibrate && navigator.vibrate) navigator.vibrate(16)
      tick()
      set((st) => ({ tasbihTotal: (st.tasbihTotal || 0) + 1 }))
      return
    }
    const next = count + 1
    if (vibrate && navigator.vibrate) navigator.vibrate(16)
    tick()
    if (next >= target) {
      if (vibrate && navigator.vibrate) navigator.vibrate([30, 40, 30])
      setCount(target)
      setDone(true)
      setRound((r) => r + 1)
      set((st) => ({ tasbihTotal: (st.tasbihTotal || 0) + 1 })) // كل تسبيحة تُحسب مرة واحدة فقط
      setFlash(true)
      setTimeout(() => setFlash(false), 1200)
      if (preset === '333') setPhase((p) => (p + 1) % 3)
    } else {
      setCount(next)
      set((st) => ({ tasbihTotal: (st.tasbihTotal || 0) + 1 }))
    }
  }

  useEffect(() => {
    set({ tasbihCount: count, tasbihRound: round, tasbihTarget: target, tasbihPreset: preset, tasbihDone: done })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [count, round, target, preset, done])

  const pickPreset = (p) => {
    setPreset(p.id); setTarget(p.target); setCount(0); setRound(0)
    setPhrase(0); setPhase(0); setDone(false)
  }

  const reset = () => {
    setCount(0); setRound(0); setPhrase(0); setPhase(0); setDone(false)
  }
  const pct = done ? 100 : (count / target) * 100
  const ar = (n) => Number(n).toLocaleString('ar-EG')

  return (
    <div>
      <PageHead
        title="السبحة الإلكترونية"
        desc="عدّاد تسبيح بضغطة واحدة — نقرة صوتية واهتزاز خفيف مع كل تسبيحة، ودورة تكتمل عند بلوغ العدد."
        extra={
          <div style={{ display: 'flex', gap: 8 }}>
            <span className="chip chip-gold">المجموع الكلي: {total.toLocaleString('ar-EG')}</span>
          </div>
        }
      />

      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 14 }}>
        {PRESETS.map((p) => (
          <button key={p.id} className={'btn ' + (preset === p.id ? 'btn-gold' : '')} style={{ padding: '9px 18px' }}
            onClick={() => pickPreset(p)} title={p.name}>
            {p.label} — {p.name}
          </button>
        ))}
        <button className={'btn ' + (vibrate ? 'btn-green' : '')} style={{ padding: '9px 16px' }}
          onClick={() => { const v = !vibrate; setVibrate(v); set({ tasbihVibrate: v }) }}>
          <Icon name="beads" size={15} /> {vibrate ? 'الاهتزاز: يعمل' : 'الاهتزاز: متوقف'}
        </button>
        <button className={'btn ' + (sound ? 'btn-green' : '')} style={{ padding: '9px 16px' }}
          onClick={() => { const s = !sound; setSound(s); set({ tasbihSound: s }) }}>
          <Icon name="adhan" size={15} /> {sound ? 'الصوت: يعمل' : 'الصوت: متوقف'}
        </button>
        <button className="btn" style={{ padding: '9px 16px' }} onClick={reset}>
          <Icon name="refresh" size={15} /> تصفير
        </button>
      </div>

      {/* big tap area */}
      <div className="tasbih-big" onClick={tap} role="button" tabIndex={0}
        onKeyDown={(e) => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); tap() } }}>
        <svg viewBox="0 0 200 200" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', transform: 'rotate(-90deg)' }}>
          <defs>
            <linearGradient id="tasbihGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" style={{ stopColor: 'var(--gold)' }} />
              <stop offset="100%" style={{ stopColor: 'var(--green)' }} />
            </linearGradient>
          </defs>
          <circle cx="100" cy="100" r="88" fill="none" stroke="color-mix(in srgb, var(--green) 14%, transparent)" strokeWidth="11" />
          <circle cx="100" cy="100" r="88" fill="none" stroke="url(#tasbihGrad)" strokeWidth="11" strokeLinecap="round"
            strokeDasharray={`${(pct / 100) * 553} 553`} style={{ transition: 'stroke-dasharray .25s' }} />
        </svg>
        <div style={{ position: 'relative', zIndex: 1, textAlign: 'center', padding: '0 14px' }}>
          <div className="countdown-num" style={{ fontSize: 'clamp(48px, 14vw, 64px)', lineHeight: 1.1 }}>{ar(count)}</div>
          <div style={{ color: 'var(--muted)', fontWeight: 700, fontSize: 13.5 }}>من {ar(target)}</div>
          <div style={{
            display: 'inline-block', marginTop: 9, padding: '5px 14px', borderRadius: 999,
            background: 'color-mix(in srgb, var(--gold) 16%, transparent)',
            border: '1px solid color-mix(in srgb, var(--gold) 45%, transparent)',
            fontFamily: 'var(--font-quran)', fontSize: 19, color: 'var(--gold)', maxWidth: '100%',
          }}>
            {preset === '333' ? PHRASES[phase] : PHRASES[phrase % PHRASES.length]}
          </div>
          {preset === '333' && (
            <div style={{ fontSize: 12.5, color: 'var(--muted)', fontWeight: 700, marginTop: 6 }}>
              الذكر {phase + 1} من3
            </div>
          )}
          {done && (
            <div style={{ fontSize: 12.5, color: 'var(--green)', fontWeight: 800, marginTop: 6 }}>
              ✓ تمت الدورة — اضغط لدورة جديدة
            </div>
          )}
        </div>
        {flash && <div className="tasbih-flash">✓ تمت الدورة</div>}
      </div>

      <div style={{ display: 'flex', gap: 14, justifyContent: 'center', flexWrap: 'wrap', marginTop: 18 }}>
        <div className="chip">الدورات المكتملة: <b style={{ color: 'var(--gold)' }}>{ar(round)}</b></div>
        <div className="chip">العدّاد الحالي: <b style={{ color: 'var(--gold)' }}>{ar(count)}</b></div>
      </div>

      {preset !== '333' && (
        <div style={{ display: 'flex', gap: 8, justifyContent: 'center', marginTop: 16, flexWrap: 'wrap' }}>
          {PHRASES.map((p, i) => (
            <button key={p} className={'btn ' + (phrase === i ? 'btn-gold' : '')}
              style={{ padding: '8px 14px', fontSize: 14, fontFamily: 'var(--font-quran)' }}
              onClick={() => setPhrase(i)}>
              {p}
            </button>
          ))}
        </div>
      )}

      <div className="card" style={{ marginTop: 22, padding: 16, fontSize: 13.5, color: 'var(--muted)', lineHeight: 2 }}>
        <Icon name="star" size={15} style={{ color: 'var(--gold)', verticalAlign: -3 }} />فضل الذكر:
        «كَلِمَتَانِ خَفِيفَتَانِ عَلَى اللِّسَانِ، ثَقِيلَتَانِ فِي الْمِيزَانِ، حَبِيبَتَانِ إِلَى الرَّحْمَٰنِ: سُبْحَانَ اللَّهِ وَبِحَمْدِهِ، سُبْحَانَ اللَّهِ الْعَظِيمِ» — رواه البخاري (6406) ومسلم (2694).
      </div>
    </div>
  )
}
