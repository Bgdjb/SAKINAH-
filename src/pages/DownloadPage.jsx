import React, { useEffect, useState } from 'react'
import { BASE_URL } from '../lib/data.js'
import Icon from '../components/Icon.jsx'

/* مركز التحميل — حفظ محتوى سكينة الموثّق على الجهاز لقراءته بدون إنترنت. */

const GROUPS = [
  {
    title: 'القرآن الكريم', icon: 'quran',
    items: [
      { id: 'quran', name: 'المصحف كاملًا', desc: '6236 آية برواية ورش — مع البيانات', file: 'quran.json' },
      { id: 'chapters', name: 'فهرس السور', desc: '114 سورة: الأسماء والأنواع وعدد الآيات', file: 'chapters.json' },
      { id: 'parts', name: 'فهرس الأجزاء', desc: '30 جزءًا: حدود الآيات في كل جزء', file: 'parts.json' },
      { id: 'tafsir', name: 'التفسير الميسر + ابن كثير + السعدي', desc: 'تلاوات موثقة لأكثر من2000 آية', file: 'tafsir.json' },
      { id: 'reciters', name: 'فهرس القراء', desc: '40 قارئًا مع روابط تلاواتهم', file: 'reciters.json' },
    ],
  },
  {
    title: 'الأذكار والأدعية', icon: 'azkar',
    items: [
      { id: 'azkar', name: 'الأذكار الكاملة', desc: 'صباح ومساء وأدعية — مع الأحكام', file: 'azkar.json' },
      { id: 'duas', name: 'الأدعية المختارة', desc: '39 دعاءً قرآنيًا ونبوية بمصادرها', file: 'duas.json' },
      { id: 'tasbih', name: 'بيانات التسبيح', desc: 'الذكر المأثور وحكمه', file: 'tasbih.json' },
    ],
  },
  {
    title: 'المعرفة والتوثيق', icon: 'hadith',
    items: [
      { id: 'hadith-bukhari', name: 'صحيح البخاري', desc: '7277 حديثًا كاملًا — كبير الحجم', file: 'hadith-bukhari.json', big: true },
      { id: 'hadith-muslim', name: 'صحيح مسلم', desc: '7459 حديثًا كاملًا — كبير الحجم', file: 'hadith-muslim.json', big: true },
      { id: 'fatwas', name: 'الفتاوى الموثقة', desc: '96 فتوى بأرقامها ومراجعها', file: 'fatwas.json' },
      { id: 'asma', name: 'أسماء الله الحسنى', desc: '99 اسمًا مع معانيها', file: 'asma.json' },
      { id: 'virtues', name: 'الفضائل والأحاديث', desc: 'مختارات موثقة بمصادرها', file: 'virtues.json' },
      { id: 'adhans', name: 'فهرس الأذانات', desc: '29 أذانًا مع روابطها', file: 'adhans.json' },
    ],
  },
]

async function headSize(url) {
  try {
    const r = await fetch(url, { method: 'HEAD' })
    const n = Number(r.headers.get('content-length'))
    return n ? `${(n / 1024 / 1024).toFixed(1)} م.ب` : ''
  } catch { return '' }
}

function fmtSize(n) { return n > 1048576 ? `${(n / 1048576).toFixed(1)} م.ب` : `${Math.max(1, Math.round(n / 1024))} ك.ب` }

async function downloadFile(url, filename) {
  const res = await fetch(url)
  if (!res.ok) throw new Error('fetch failed')
  const blob = await res.blob()
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(a.href), 30000)
  return blob.size
}

function Card({ item, onMsg }) {
  const [state, setState] = useState('idle') // idle | busy | done | err
  const [size, setSize] = useState('')
  const url = `${BASE_URL}data/${item.file}`

  useEffect(() => { headSize(url).then(setSize) }, [url])

  const go = async () => {
    setState('busy')
    try {
      const n = await downloadFile(url, item.file)
      setSize(fmtSize(n))
      setState('done')
      onMsg(`✓ حُفظ «${item.name}» في جهازك — افتحه من الملفات في أي وقت`)
    } catch {
      setState('err')
      onMsg('تعذّر التحميل الآن — تأكد من الاتصال وأعد المحاولة')
    }
  }

  return (
    <div className="card" style={{ padding: 15, display: 'flex', gap: 13, alignItems: 'center' }}>
      <div className="tile-ico" style={{ width: 46, height: 46, flexShrink: 0 }}>
        <Icon name={item.big ? 'hadith' : 'download'} size={20} />
      </div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontWeight: 800, fontSize: 15 }}>{item.name}</div>
        <div style={{ fontSize: 12.5, color: 'var(--muted)', marginTop: 3, lineHeight: 1.7 }}>{item.desc}</div>
        <div style={{ fontSize: 11.5, color: 'var(--muted)', marginTop: 3 }}>
          {size || '…'} {item.big && '· حجم كبير'}
        </div>
      </div>
      <button className={'btn ' + (state === 'done' ? 'btn-green' : 'btn-gold')} onClick={go} disabled={state === 'busy'}
        style={{ flexShrink: 0, minWidth: 96 }}>
        {state === 'busy' ? 'جارٍ…' : state === 'done' ? '✓ حُفظ' : state === 'err' ? 'أعد المحاولة' : 'تحميل'}
      </button>
    </div>
  )
}

export default function DownloadPage() {
  const [msg, setMsg] = useState('')
  useEffect(() => { if (!msg) return; const t = setTimeout(() => setMsg(''), 6000); return () => clearTimeout(t) }, [msg])

  const total = GROUPS.reduce((n, g) => n + g.items.length, 0)

  return (
    <div style={{ maxWidth: 860, margin: '0 auto' }}>
      <h2 style={{ fontSize: 22, fontWeight: 800, display: 'flex', gap: 9, alignItems: 'center', margin: '2px 0 4px' }}>
        <Icon name="download" /> مركز التحميل
      </h2>
      <div style={{ fontSize: 13.5, color: 'var(--muted)', lineHeight: 1.9, marginBottom: 16 }}>
        احفظ ملفات المحتوى الموثّق ({total} ملفًا) على جهازك لقراءتها في أي وقت — كل ملف مفتوح المصدر داخل التطبيق نفسه.
        <b style={{ color: 'var(--gold)' }}> تنبيه:</b> تحميل الملف يحفظه في مجلد التنزيلات، ولا يُغيّر نسخة التطبيق العاملة.
      </div>

      {msg && <div className="toast" style={{ position: 'sticky', top: 8, zIndex: 5, marginBottom: 12 }}>{msg}</div>}

      {GROUPS.map((g) => (
        <section key={g.title} style={{ marginBottom: 22 }}>
          <div className="section-title" style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <Icon name={g.icon} size={16} /> {g.title}
          </div>
          <div style={{ display: 'grid', gap: 10 }}>
            {g.items.map((it) => <Card key={it.id} item={it} onMsg={setMsg} />)}
          </div>
        </section>
      ))}

      <div className="card" style={{ padding: 15, fontSize: 13, color: 'var(--muted)', lineHeight: 2 }}>
        <b style={{ color: 'var(--text)' }}>لماذا هذا مهم؟</b> — ملفات JSON هي مصدر محتوى التطبيق كله (المصحف والأذكار
        والأدعية والحديث والفتاوى). حفظها على جهازك يتيح لك الرجوع إليها حتى بدون إنترنت، وقراءتها بأي تطبيق يدعم النصوص.
      </div>
    </div>
  )
}
