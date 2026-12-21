import React, { useEffect, useRef, useState } from 'react'
import { BASE_URL } from '../lib/data.js'
import Icon from '../components/Icon.jsx'

/* جولات360 — تصفّح مصوّر للحرم المكي والحرم المدني بالسحب والتكبير. */

const SPOTS = [
  {
    id: 'makkah',
    name: 'الحرم المكي',
    sub: 'المسجد الحرام — مكة المكرمة',
    img: `${BASE_URL}img/makkah-haram.jpg`,
    facts: [
      { t: 'أول بيت وُضع للناس', q: 'إِنَّ أَوَّلَ بَيْتٍ وُضِعَ لِلنَّاسِ الَّذِي بِبَكَّةَ مُبَارَكًا وَهُدًى لِلْعَالَمِينَ', s: 'آل عمران3:96' },
      { t: 'مَوضع تأسيس البيت', q: 'وَإِذْ نُوَّئْنَا لِإِبْرَاهِيمَ مَكَانَ الْبَيْتِ أَن لَّا تُشْرِكْ بِي شَيْئًا', s: 'الحج22:26' },
      { t: 'أمر الطواف به', q: 'وَلْيَطَّوَّفُوا بِالْبَيْتِ الْعَتِيقِ', s: 'الحج22:29' },
    ],
    credit: 'صورة بانورامية للتعريف بالمكان',
  },
  {
    id: 'madinah',
    name: 'الحرم المدني',
    sub: 'المسجد النبوي — المدينة المنورة',
    img: `${BASE_URL}img/madinah-haram.jpg`,
    facts: [
      { t: 'ثاني المساجد ومحبوبه', q: 'لَا تُشَدُّ الرِّحَالُ إِلَّا إِلَى ثَلَاثَةِ مَسَاجِدِ: المسجد الحرام، ومسجدي هذا، والمسجد الأقصى', s: 'متفق عليه (البخاري ومسلم)' },
      { t: 'روضة من رياض الجنة', q: 'بَيْنَ بَيْتِي وَمِنْبَرِي رَوْضَةٌ مِنْ رِيَاضِ الْجَنَّةِ', s: 'متفق عليه (البخاري ومسلم)' },
      { t: 'مكان قبر النبي ﷺ', q: 'لَوْلَا أَنْ تُفْنَدَ لَدُفِنَ فِي الْمَسْجِدِ', s: 'رواه البخاري' },
    ],
    credit: 'صورة بانورامية للتعريف بالمكان',
  },
]

export default function Tour360() {
  const [spot, setSpot] = useState(0)
  const [pos, setPos] = useState({ x: 0, y: 0, z: 1 })
  const [hinted, setHinted] = useState(false)
  const boxRef = useRef(null)
  const drag = useRef(null)

  const s = SPOTS[spot]

  useEffect(() => { setPos({ x: 0, y: 0, z: 1 }); setHinted(false) }, [spot])

  const clamp = (p) => {
    const box = boxRef.current
    if (!box) return p
    const mx = ((p.z - 1) * box.clientWidth) / 2 + 40
    const my = ((p.z - 1) * box.clientHeight) / 2 + 40
    return { ...p, x: Math.max(-mx, Math.min(mx, p.x)), y: Math.max(-my, Math.min(my, p.y)) }
  }

  const onDown = (e) => {
    drag.current = { sx: e.clientX, sy: e.clientY, ox: pos.x, oy: pos.y }
    e.currentTarget.setPointerCapture?.(e.pointerId)
    if (!hinted) setHinted(true)
  }
  const onMove = (e) => {
    if (!drag.current) return
    const { sx, sy, ox, oy } = drag.current
    setPos(clamp({ ...pos, x: ox + (e.clientX - sx), y: oy + (e.clientY - sy) }))
  }
  const onUp = () => { drag.current = null }

  const zoomBy = (d) => setPos((p) => clamp({ ...p, z: Math.max(1, Math.min(3, +(p.z + d).toFixed(2))) }))
  const reset = () => setPos({ x: 0, y: 0, z: 1 })

  const fullscreen = () => {
    const el = boxRef.current
    if (!el) return
    if (document.fullscreenElement) document.exitFullscreen?.()
    else el.requestFullscreen?.().catch(() => {})
  }

  return (
    <div style={{ maxWidth: 980, margin: '0 auto' }}>
      <h2 style={{ fontSize: 22, fontWeight: 800, display: 'flex', gap: 9, alignItems: 'center', margin: '2px 0 4px' }}>
        <Icon name="camera" /> جولات360 — الحرمان الشريفان
      </h2>
      <div style={{ fontSize: 13.5, color: 'var(--muted)', lineHeight: 1.9, marginBottom: 12 }}>
        اسحب الصورة لتدوير المشهد، وقرّب/أبعد بالأزرار — للتعريف بالمكان ومشاهدته.
      </div>

      {/* اختيار المكان */}
      <div style={{ display: 'flex', gap: 8, marginBottom: 12, flexWrap: 'wrap' }}>
        {SPOTS.map((sp, i) => (
          <button key={sp.id} className={'btn ' + (i === spot ? 'btn-gold' : 'btn-ghost')} onClick={() => setSpot(i)}>
            {sp.name}
          </button>
        ))}
      </div>

      {/* المشهد */}
      <div
        ref={boxRef}
        className="t360-box"
        onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp}
        onWheel={(e) => { e.preventDefault(); zoomBy(e.deltaY > 0 ? -0.12 : 0.12) }}
        style={{ backgroundImage: `url(${s.img})` }}
      >
        <div className="t360-img" style={{
          backgroundImage: `url(${s.img})`,
          transform: `translate(calc(-50% + ${pos.x}px), calc(-50% + ${pos.y}px)) scale(${pos.z})`,
        }} />
        {!hinted && <div className="t360-hint">↔ اسحب لتدوير المشهد</div>}
        <div className="t360-ctrl">
          <button className="t360-btn" onClick={() => zoomBy(0.3)} title="تكبير">＋</button>
          <button className="t360-btn" onClick={() => zoomBy(-0.3)} title="تصغير">－</button>
          <button className="t360-btn" onClick={reset} title="إعادة التصويب">⟲</button>
          <button className="t360-btn" onClick={fullscreen} title="ملء الشاشة">⛶</button>
        </div>
        <div className="t360-badge">{s.sub}</div>
      </div>

      {/* معلومات موثّقة */}
      <div style={{ display: 'grid', gap: 10, marginTop: 14 }}>
        <b style={{ fontSize: 16 }}>{s.name} — لماذا هو مقدّس؟</b>
        {s.facts.map((f, i) => (
          <div key={i} className="card" style={{ padding: '13px 16px', borderInlineStart: '3px solid var(--gold)' }}>
            <div style={{ fontWeight: 800, fontSize: 14.5, marginBottom: 4 }}>{f.t}</div>
            <div style={{ fontSize: 15.5, lineHeight: 2, color: 'var(--text)' }}>«{f.q}»</div>
            <div className="source-line">{f.s}</div>
          </div>
        ))}
        <div style={{ fontSize: 12, color: 'var(--muted)', textAlign: 'center' }}>{s.credit} — المصادر أعلاه من الكتاب والسنة.</div>
      </div>
    </div>
  )
}
