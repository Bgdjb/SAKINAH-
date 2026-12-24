import React from 'react'
import Icon from './Icon.jsx'
import { activeDonations } from '../lib/monetize.js'

/* بطاقة الدعم — تظهر في الإعدادات. روابط التبرعات تُضبط من src/lib/monetize.js */
export default function SupportCard() {
  const channels = activeDonations()
  return (
    <div className="card" style={{ padding: '18px 22px' }}>
      <b style={{ fontSize: 15.5, display: 'flex', gap: 8, alignItems: 'center', marginBottom: 10 }}>
        <Icon name="heart" size={18} style={{ color: 'var(--gold)' }} /> دعم استمرار سكينة
      </b>
      <div style={{ fontSize: 13.5, color: 'var(--muted)', lineHeight: 2.1 }}>
        سكينة مجانية بالكامل: بلا اشتراك، و<b style={{ color: 'var(--text)' }}>بلا إعلانات في المصحف والأذكار والأدعية</b> —
        تبرعك الصغير يساعد على إضافة المحتوى الموثّق وصيانة التطبيق وتطويره.
      </div>
      {channels.length > 0 ? (
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 14 }}>
          {channels.map((c) => (
            <a key={c.id} className="btn btn-gold" href={c.url} target="_blank" rel="noreferrer" style={{ textDecoration: 'none' }}>
              <Icon name="heart" size={15} /> {c.label}
            </a>
          ))}
        </div>
      ) : (
        <div style={{ fontSize: 12.5, color: 'var(--muted)', marginTop: 12 }}>
          قنوات التبرع скоро تُفعَّل — أضف روابطك في ملف <code style={{ color: 'var(--gold)' }}>src/lib/monetize.js</code> وستظهر هنا مباشرة.
        </div>
      )}
    </div>
  )
}
