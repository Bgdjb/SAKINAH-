import React, { useState } from 'react'
import Icon from '../components/Icon.jsx'
import { PageHead, Banner } from './Azkar.jsx'

/* حاسبة الزكاة — زكاة المال (2.5%) وزكاة الفطر.
   المصدر: النصاب85 غرامًا من الذهب أو595 غرامًا من الفضة، وحولان الحول، وزكاة المال2.5% —
   فتوى الإسلام الويب رقم262531 (نصاب الذهب والفضة ونسبة الزكاة). */

const num = (v) => {
  const n = Number(String(v).replace(/[^\d.]/g, ''))
  return isFinite(n) ? n : 0
}
const fmt = (n) => n.toLocaleString('ar-EG', { maximumFractionDigits: 2 })

const Field = ({ label, hint, value, onChange, unit }) => (
  <label style={{ display: 'grid', gap: 6 }}>
    <span style={{ fontSize: 13, fontWeight: 800 }}>{label}</span>
    <span style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
      <input className="input" inputMode="decimal" value={value} placeholder="0"
        onChange={(e) => onChange(e.target.value)} style={{ flex: 1, padding: '11px 13px' }} />
      {unit && <span style={{ fontSize: 12.5, color: 'var(--muted)', fontWeight: 700, whiteSpace: 'nowrap' }}>{unit}</span>}
    </span>
    {hint && <span style={{ fontSize: 11.5, color: 'var(--muted)', fontWeight: 600 }}>{hint}</span>}
  </label>
)

export default function Zakat() {
  const [cash, setCash] = useState('')
  const [goldG, setGoldG] = useState('')
  const [goldPrice, setGoldPrice] = useState('')       // سعر غرام الذهب
  const [silverG, setSilverG] = useState('')
  const [silverPrice, setSilverPrice] = useState('')   // سعر غرام الفضة
  const [invest, setInvest] = useState('')
  const [receivables, setReceivables] = useState('')
  const [debts, setDebts] = useState('')
  const [mode, setMode] = useState('gold')             // gold | silver | manual
  const [manualNisab, setManualNisab] = useState('')
  const [showMore, setShowMore] = useState(false)      // خيارات إضافية (تظهر عند الحاجة)

  const goldVal = num(goldG) * num(goldPrice)
  const silverVal = num(silverG) * num(silverPrice)
  const wealth = num(cash) + goldVal + silverVal + num(invest) + num(receivables) - num(debts)

  const nisab = mode === 'gold'
    ? 85 * num(goldPrice)
    : mode === 'silver'
      ? 595 * num(silverPrice)
      : num(manualNisab)

  const eligible = nisab > 0 && wealth >= nisab
  const zakat = eligible ? wealth * 0.025 : 0

  return (
    <div>
      <Banner img="zakat-banner.jpg" title="﴿ خُذْ مِنْ أَمْوَالِهِمْ صَدَقَةً تُطَهِّرُهُمْ وَتُزَكِّيهِمْ بِهَا ﴾" sub="مال وفطر — بالنصاب والمصدر" />
      <PageHead
        title="حاسبة الزكاة"
        desc="زكاة المال (٢.٥٪) بحساب النصاب من الذهب أو الفضة، وزكاة الفطر لكل فرد — مع ذكر الحكم ومصدره."
      />

      <div className="card card-gold" style={{ padding: '18px 22px', marginBottom: 16 }}>
        <b style={{ fontSize: 15, display: 'flex', gap: 8, alignItems: 'center', marginBottom: 8 }}>
          <Icon name="zakat" size={18} style={{ color: 'var(--gold)' }} /> الحكم باختصار
        </b>
        <div style={{ fontSize: 13.5, color: 'var(--muted)', lineHeight: 2.1 }}>
          زكاة المال تجب في المال إذا بلغ <b style={{ color: 'var(--text)' }}>النصاب</b> وحال عليه
          <b style={{ color: 'var(--text)' }}> الحول</b> (سنة قمرية كاملة)، ونسبة الزكاة
          <b style={{ color: 'var(--text)' }}> ربع العشر (٢٫٥٪)</b>.
          النصاب: <b style={{ color: 'var(--text)' }}>٨٥ غرامًا من الذهب</b> أو
          <b style={{ color: 'var(--text)' }}> ٥٩٥ غرامًا من الفضة</b> بقيمتها السوقية.
          <span style={{ display: 'block', marginTop: 6, fontSize: 12.5 }}>
            المصدر: الإسلام الويب — فتوى رقم262531 (نصاب الذهب والفضة ونسبة الزكاة).
          </span>
        </div>
      </div>

      {/* النصاب */}
      <div className="card" style={{ padding: 18, marginBottom: 16 }}>
        <b style={{ fontSize: 14.5, display: 'block', marginBottom: 12 }}>١ · حساب النصاب</b>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 14 }}>
          {[['gold', 'بسعر الذهب (٨٥ غ)'], ['silver', 'بسعر الفضة (٥٩٥ غ)'], ['manual', 'قيمة يدوية']].map(([k, l]) => (
            <button key={k} className={'btn ' + (mode === k ? 'btn-gold' : '')} style={{ padding: '9px 16px', fontSize: 13 }}
              onClick={() => setMode(k)}>{l}</button>
          ))}
        </div>
        {mode === 'gold' && (
          <Field label="سعر غرام الذهب في بلدك" hint="اكتب سعر الغرام الواحد الآن — مثال:3000 يعني3000 من عملتك للغرام"
            value={goldPrice} onChange={setGoldPrice} unit="لكل غرام" />
        )}
        {mode === 'silver' && (
          <Field label="سعر غرام الفضة في بلدك" value={silverPrice} onChange={setSilverPrice} unit="لكل غرام" />
        )}
        {mode === 'manual' && (
          <Field label="قيمة النصاب بالعملة التي تحسب بها" hint="إن كنت تعرف القيمة مباشرة من مرجع موثوق"
            value={manualNisab} onChange={setManualNisab} />
        )}
        {nisab > 0 && (
          <div style={{ marginTop: 12, fontSize: 13.5, fontWeight: 800 }}>
            قيمة النصاب: <span style={{ color: 'var(--gold)' }}>{fmt(nisab)}</span>
          </div>
        )}
      </div>

      {/* المال */}
      <div className="card" style={{ padding: 18, marginBottom: 16 }}>
        <b style={{ fontSize: 14.5, display: 'block', marginBottom: 14 }}>٢ · أموالك الزكوية</b>
        <div className="grid-3" style={{ gap: 14 }}>
          <Field label="النقد (بنك/بيت)" value={cash} onChange={setCash} />
          {mode === 'gold' && <Field label="الذهب بالجرام" value={goldG} onChange={setGoldG} unit="غرام" />}
          {mode === 'silver' && <Field label="الفضة بالجرام" value={silverG} onChange={setSilverG} unit="غرام" />}
          <Field label="الاستثمارات والمتاجر" value={invest} onChange={setInvest} />
        </div>
        <button className="btn btn-ghost" style={{ marginTop: 12, fontSize: 13.5 }} onClick={() => setShowMore((v) => !v)}>
          {showMore ? 'إخفاء الديون ▴' : '➕ لديّ ديون (تُخصم من المال) ▾'}
        </button>
        {showMore && (
          <div className="grid-3" style={{ gap: 14, marginTop: 12 }}>
            <Field label="الديون المستحقة لك" hint="ما تعيته من الآخرين" value={receivables} onChange={setReceivables} />
            <Field label="الديون عليك الآن" hint="تُخصم من المال الزكوي" value={debts} onChange={setDebts} />
          </div>
        )}
        <div style={{ marginTop: 14, display: 'flex', justifyContent: 'space-between', fontWeight: 800, fontSize: 14.5 }}>
          <span>مجموع المال بعد الخصم</span>
          <span style={{ color: wealth >= 0 ? 'var(--green)' : 'var(--danger)' }}>{fmt(wealth)}</span>
        </div>
      </div>

      {/* النتيجة */}
      <div className="card card-gold" style={{ padding: '22px', textAlign: 'center' }}>
        {nisab === 0 ? (
          <div style={{ color: 'var(--muted)', fontWeight: 700, fontSize: 14 }}>
            اكتب قيمة النصاب أولًا (سعر الغرام ×85) لعرض حكم الزكاة.
          </div>
        ) : eligible ? (
          <>
            <div style={{ fontSize: 14, color: 'var(--muted)', fontWeight: 700 }}>واجب عليك الزكاة هذا العام</div>
            <div style={{ fontSize: 40, fontWeight: 800, color: 'var(--gold)', margin: '8px 0' }}>{fmt(zakat)}</div>
            <div style={{ fontSize: 13, color: 'var(--muted)', fontWeight: 700 }}>
              (٢٫٥٪ من {fmt(wealth)}) — تُخرجها بعد حولان الحول على مالك
            </div>
            <div style={{ fontSize: 12.5, color: 'var(--muted)', marginTop: 8, lineHeight: 1.9 }}>
              كيف تخرجها؟ احسب ما تملك اليوم، وعند تمام الحول (سنة قمرية) خُذ2.5% منه وأعطِه لمستحقيه:
              الفقراء والمساكين والعاملين عليها وما في قلوبهم — ولا تُخرجه من أصل المال ولا تصرفه في البناء والهدايا.
            </div>
          </>
        ) : (
          <>
            <div style={{ fontSize: 15, fontWeight: 800, color: 'var(--green)' }}>لا زكاة عليك الآن</div>
            <div style={{ fontSize: 13, color: 'var(--muted)', fontWeight: 700, marginTop: 6, lineHeight: 1.9 }}>
              مالك ({fmt(wealth)}) أقل من النصاب ({fmt(nisab)}) — وإن بلغ النصاب وحال الحول واجبة.
            </div>
          </>
        )}
      </div>

      {/* زكاة الفطر */}
      <div className="card" style={{ padding: 18, marginTop: 16 }}>
        <b style={{ fontSize: 14.5, display: 'block', marginBottom: 6 }}>زادكاة الفطر (لكل فرد)</b>
        <FitraCalc />
        <div style={{ fontSize: 12, color: 'var(--muted)', marginTop: 10, lineHeight: 1.9 }}>
          زكاة الفطر على المسلم القادر صاعٌ من قوت البلد (نحو2.5 كجم أرز/شعير) — وتُخرج قبل صلاة العيد،
          ومقدارها القيامي يُحدَّد بمرجع أهل العلم في بلدك.
        </div>
      </div>
    </div>
  )
}

function FitraCalc() {
  const [price, setPrice] = useState('')
  const [people, setPeople] = useState('1')
  const per = num(price)
  const total = per * Math.max(1, num(people) || 1)
  return (
    <div className="grid-3" style={{ gap: 14, marginTop: 8 }}>
      <label style={{ display: 'grid', gap: 6 }}>
        <span style={{ fontSize: 13, fontWeight: 800 }}>قيمة صاع الواحد (قوت البلد)</span>
        <input className="input" inputMode="decimal" value={price} placeholder="0"
          onChange={(e) => setPrice(e.target.value)} style={{ padding: '11px 13px' }} />
      </label>
      <label style={{ display: 'grid', gap: 6 }}>
        <span style={{ fontSize: 13, fontWeight: 800 }}>عدد الأفراد</span>
        <input className="input" inputMode="numeric" value={people} placeholder="1"
          onChange={(e) => setPeople(e.target.value)} style={{ padding: '11px 13px' }} />
      </label>
      <div style={{ display: 'grid', gap: 6, alignContent: 'end' }}>
        <span style={{ fontSize: 13, fontWeight: 800 }}>المجموع</span>
        <div style={{ padding: '11px 13px', borderRadius: 12, background: 'color-mix(in srgb, var(--gold) 14%, transparent)',
          border: '1px solid color-mix(in srgb, var(--gold) 40%, transparent)', fontWeight: 800, color: 'var(--gold)', fontSize: 16 }}>
          {per ? fmt(total) : '—'}
        </div>
      </div>
    </div>
  )
}
