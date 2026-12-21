import React, { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { usePrayer } from '../prayer-context.jsx'
import Icon from '../components/Icon.jsx'

/* صفحة الساعة الذكية — واجهة مصغّرة تعمل في متصفح الساعة
   (Wear OS: Chrome) بعد ربطها بالهاتف: الوقت الحالي + الصلاة القادمة والمتبقّي عليها. */

const PRAYER_KEYS = [
  { key: 'fajr', ar: 'الفجر', icon: 'dawn' },
  { key: 'sunrise', ar: 'الشروق', icon: 'sunrise' },
  { key: 'dhuhr', ar: 'الظهر', icon: 'sun' },
  { key: 'asr', ar: 'العصر', icon: 'sun' },
  { key: 'maghrib', ar: 'المغرب', icon: 'sunset' },
  { key: 'isha', ar: 'العشاء', icon: 'bed' },
]

export default function Watch() {
  const prayer = usePrayer()
  const [now, setNow] = useState(new Date())

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000)
    return () => clearInterval(id)
  }, [])

  const time = new Intl.DateTimeFormat('ar-EG', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false }).format(now)
  const date = new Intl.DateTimeFormat('ar-EG', { weekday: 'long', day: 'numeric', month: 'long' }).format(now)
  const nextKey = prayer.next?.key

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14, flexWrap: 'wrap', gap: 10 }}>
        <b style={{ fontSize: 16, display: 'flex', gap: 8, alignItems: 'center' }}>
          <Icon name="clock" size={18} style={{ color: 'var(--gold)' }} /> ساعة الصلاة — للساعات الذكية
        </b>
        <Link to="/settings" className="chip chip-gold" style={{ textDecoration: 'none' }}>العودة للتطبيق</Link>
      </div>

      <div className="watch-wrap">
        <div style={{ fontSize: 13, fontWeight: 700, opacity: .75 }}>{date}</div>
        <div className="watch-time">{time}</div>

        {prayer.loading ? (
          <div className="watch-next">جارٍ حساب المواقيت…</div>
        ) : prayer.next ? (
          <>
            <div className="watch-next">
              {prayer.next.tomorrow ? 'غدًا · ' : 'التالي · '}{prayer.next.ar}
              <span style={{ marginInlineStart: 10, color: '#fff' }}>{prayer.times?.[prayer.next.key]}</span>
            </div>
            <div className="watch-cd">{prayer.countdown}</div>
            <div style={{ fontSize: 13, fontWeight: 700, opacity: .75 }}>متبقٍ على الأذان</div>
          </>
        ) : (
          <div className="watch-next">—</div>
        )}

        <div className="watch-row">
          {PRAYER_KEYS.filter((p) => prayer.times?.[p.key]).map((p) => (
            <div key={p.key} className={'watch-chip' + (nextKey === p.key ? ' on' : '')}>
              <span style={{ fontSize: 11.5, opacity: .8 }}>{p.ar}</span>
              <b>{prayer.times[p.key]}</b>
            </div>
          ))}
        </div>

        {prayer.error && (
          <div style={{ fontSize: 12.5, color: '#ff9d9d', fontWeight: 700 }}>
            تعذّر جلب المواقيت — <button className="btn btn-ghost" style={{ padding: '2px 8px', fontSize: 12, color: '#ffd479' }}
              onClick={prayer.refresh}>إعادة المحاولة</button>
          </div>
        )}
      </div>

      <div className="card" style={{ padding: 16, marginTop: 16 }}>
        <b style={{ fontSize: 14.5, display: 'flex', gap: 8, alignItems: 'center', marginBottom: 8 }}>
          <Icon name="info" size={16} style={{ color: 'var(--gold)' }} /> كيف تستخدمها على ساعتك؟
        </b>
        <ol style={{ fontSize: 13.5, color: 'var(--muted)', lineHeight: 2.15, paddingInlineStart: 20 }}>
          <li>اربط الساعة بالهاتف (تطبيق Wear OS / Galaxy Wearable).</li>
          <li>افتح متصفح الساعة (Chrome) وادخل رابط التطبيق الدائم، ثم افتح هذه الصفحة.</li>
          <li>ضع الساعة على المعصم — يظهر الوقت والصلاة القادمة والمتبقّي عليها بخط كبير.</li>
          <li>أضف الصفحة إلى الشاشة الرئيسية للوصول السريع.</li>
        </ol>
        <div style={{ fontSize: 12.5, color: 'var(--muted)', marginTop: 8, lineHeight: 1.9 }}>
          ملاحظة صريحة: تطبيق الساعة يعمل عبر متصفح الساعة (PWA) — لا يدعم إشعارات الأذان على الساعة
          لأن أنظمة Wear OS لا تسمح بذلك لمواقع الويب؛ الإشعارات تعمل على الهاتف.
        </div>
      </div>
    </div>
  )
}
