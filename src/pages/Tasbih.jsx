import React, { useEffect, useRef, useState } from 'react'
import { useStore } from '../store.jsx'
import Icon from '../components/Icon.jsx'
import { PageHead } from './Azkar.jsx'

const PRESETS = [
  { id: 33, target: 33, label: '٣٣', name: 'تسبيح بعد الصلاة', phrase: 0 },
  { id: 100, target: 100, label: '١٠٠', name: 'سُبْحَانَ اللَّهِ', phrase: 0 },
  { id: '333', target: 33, label: '٣٣×٣', name: 'الحمد لله + الله أكبر', phase: true },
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
  const [vibrate, setVibrate] = useState(true)
  const total = settings.tasbihTotal || 0

  const tap = () => {
    const next = count + 1
    if (vibrate && navigator.vibrate) navigator.vibrate(18)
    if (next >= target) {
      if (navigator.vibrate && vibrate) navigator.vibrate([30, 40, 30])
      setCount(0)
      setRound((r) => r + 1)
      set((st) => ({ tasbihTotal: (st.tasbihTotal || 0) + target }))
      setFlash(true)
      setTimeout(() => setFlash(false), 1100)
      // وضع33×3: تتابع الذكر بعد كل دورة
      if (preset === '333') setPhase((p) => (p + 1) % 3)
    } else {
      setCount(next)
      set((st) => ({ tasbihTotal: (st.tasbihTotal || 0) + 1 }))
    }
  }

  useEffect(() => {
    set({ tasbihCount: count, tasbihRound: round, tasbihTarget: target, tasbihPreset: preset })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [count, round, target, preset])

  const reset = () => { setCount(0); setRound(0) }
  const pct = (count / target) * 100
  const ar = (n) => Number(n).toLocaleString('ar-EG')

  return (
    <div>
      <PageHead
        title="السبحة الإلكترونية"
        desc="عدّاد تسبيح بضغطة واحدة — مع اهتزاز خفيف عند كل تسبيحة، ودورة تكتمل عند بلوغ العدد."
        extra={
          <div style={{ display: 'flex', gap: 8 }}>
            <span className="chip chip-gold">المجموع الكلي: {total.toLocaleString('ar-EG')}</span>
          </div>
        }
      />

      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 18 }}>
        {PRESETS.map((p) => (
          <button key={p.id} className={'btn ' + (preset === String(p.id) ? 'btn-gold' : '')} style={{ padding: '9px 18px' }}
            onClick={() => { setPreset(String(p.id)); setTarget(p.target); setCount(0); setPhase(0) }}
            title={p.name}>
            {p.label} — {p.name}
          </button>
        ))}
        <button className={'btn ' + (preset === '1000' ? 'btn-gold' : '')} style={{ padding: '9px 18px' }}
          onClick={() => { setPreset('1000'); setTarget(1000); setCount(0) }}>
          ١٠٠٠ تسبيحة
        </button>
        <button className={'btn ' + (vibrate ? 'btn-green' : '')} style={{ padding: '9px 16px' }}
          onClick={() => setVibrate((v) => !v)}>
          <Icon name="beads" size={15} /> {vibrate ? 'الاهتزاز: يعمل' : 'الاهتزاز: متوقف'}
        </button>
        <button className="btn" style={{ padding: '9px 16px' }} onClick={reset}>
          <Icon name="refresh" size={15} /> تصفير
        </button>
      </div>

      {/* big tap area */}
      <div className="tasbih-big" onClick={tap} role="button" tabIndex={0}
        onKeyDown={(e) => { if (e.key === ' ') { e.preventDefault(); tap() } }}>
        <svg viewBox="0 0 200 200" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', transform: 'rotate(-90deg)' }}>
          <circle cx="100" cy="100" r="88" fill="none" stroke="color-mix(in srgb, var(--green) 12%, transparent)" strokeWidth="10" />
          <circle cx="100" cy="100" r="88" fill="none" stroke="var(--gold)" strokeWidth="10" strokeLinecap="round"
            strokeDasharray={`${(pct / 100) * 553} 553`} style={{ transition: 'stroke-dasharray .2s' }} />
        </svg>
        <div style={{ position: 'relative', zIndex: 1, textAlign: 'center' }}>
          <div className="countdown-num" style={{ fontSize: 64 }}>{ar(count)}</div>
          <div style={{ color: 'var(--muted)', fontWeight: 700, fontSize: 14 }}>من {ar(target)}</div>
          <div style={{ fontFamily: 'var(--font-quran)', fontSize: 22, marginTop: 8, color: 'var(--gold)' }}>
            {preset === '333' ? PHRASES[phase] : PHRASES[phrase % PHRASES.length]}
          </div>
          {preset === '333' && (
            <div style={{ fontSize: 12.5, color: 'var(--muted)', fontWeight: 700, marginTop: 4 }}>
              الذكر {phase + 1} من3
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
        <button className="btn btn-ghost" onClick={() => setPhrase((p) => (p + PHRASES.length - 1) % PHRASES.length)}>
          <Icon name="chevR" size={15} /> الذكر السابق
        </button>
        <button className="btn btn-ghost" onClick={() => setPhrase((p) => (p + 1) % PHRASES.length)}>
          الذكر التالي <Icon name="chevL" size={15} />
        </button>
      </div>
      )}

      <div className="card" style={{ marginTop: 22, padding: 16, fontSize: 13.5, color: 'var(--muted)', lineHeight: 2 }}>
        <Icon name="star" size={15} style={{ color: 'var(--gold)', verticalAlign: -3 }} />فضل الذكر:
        «كَلِمَتَانِ خَفِيفَتَانِ عَلَى اللِّسَانِ، ثَقِيلَتَانِ فِي الْمِيزَانِ، حَبِيبَتَانِ إِلَى الرَّحْمَٰنِ: سُبْحَانَ اللَّهِ وَبِحَمْدِهِ، سُبْحَانَ اللَّهِ الْعَظِيمِ» — رواه البخاري (6406) ومسلم (2694).
      </div>
    </div>
  )
}
