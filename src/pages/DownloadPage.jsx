import React, { useEffect, useState } from 'react'
import { BASE_URL } from '../lib/data.js'
import Icon from '../components/Icon.jsx'

/* مركز التحميل — حفظ محتوى سكينة الموثّق على الجهاز لقراءته بدون إنترنت. */

const DATA_FILES = [
  'quran.json', 'chapters.json', 'parts.json', 'tafsir.json', 'reciters.json',
  'adhans.json', 'azkar.json', 'duas.json', 'tasbih.json', 'sunnah.json', 'fatwas.json',
  'asma.json', 'virtues.json',
  'hadith-bukhari.json', 'hadith-muslim.json', 'hadith-nawawi40.json',
  'hadith-qudsi40.json', 'hadith-riyad.json', 'hadith-shamail.json',
  'hadith-abudawud.json', 'hadith-ahmed.json', 'hadith-ibnmajah.json',
  'hadith-nasai.json', 'hadith-tirmidhi.json', 'hadith-aladab.json',
  'hadith-bulugh.json', 'hadith-mishkat.json',
]

const GROUPS = [
  {
    title: 'العمل بدون إنترنت', icon: 'download',
    items: [
      {
        id: 'offline-pack', offline: true,
        name: 'تنزيل حزمة سكينة الكاملة',
        desc: 'التطبيق نفسه + المصحف والتفسير + 14 كتابًا من الحديث + الأذكار والأدعية + الأذانات الصوتية — يُحفظ في المتصفح مرة واحدة، وبعدها يعمل كل شيء بدون إنترنت.',
      },
    ],
  },
  {
    title: 'القرآن الكريم', icon: 'quran',
    items: [
      { id: 'quran', name: 'المصحف كاملًا', desc: '6236 آية برواية ورش — مع البيانات', file: 'quran.json' },
      { id: 'chapters', name: 'فهرس السور', desc: '114 سورة: الأسماء والأنواع وعدد الآيات', file: 'chapters.json' },
      { id: 'parts', name: 'فهرس الأجزاء', desc: '30 جزءًا: حدود الآيات في كل جزء', file: 'parts.json' },
      { id: 'tafsir', name: 'التفسير الميسر + ابن كثير + السعدي', desc: 'تلاوات موثقة لأكثر من 2000 آية', file: 'tafsir.json' },
      { id: 'reciters', name: 'فهرس القراء', desc: '40 قارئًا مع روابط تلاواتهم', file: 'reciters.json' },
    ],
  },
  {
    title: 'الأذكار والأدعية', icon: 'azkar',
    items: [
      { id: 'azkar', name: 'الأذكار الكاملة', desc: '121 ذكرًا للصباح والمساء والأدعية — مع المصادر', file: 'azkar.json' },
      { id: 'duas', name: 'الأدعية المختارة', desc: '56 دعاءً قرآنيًا ونبويًا بمصادرها', file: 'duas.json' },
      { id: 'sunnah', name: 'السنن النبوية', desc: '35 سنة نبوية بمصادرها', file: 'sunnah.json' },
      { id: 'tasbih', name: 'بيانات التسبيح', desc: 'الذكر المأثور وحكمه', file: 'tasbih.json' },
    ],
  },
  {
    title: 'المعرفة والتوثيق', icon: 'hadith',
    items: [
      { id: 'hadith-bukhari', name: 'صحيح البخاري', desc: '7277 حديثًا كاملًا — كبير الحجم', file: 'hadith-bukhari.json', big: true },
      { id: 'hadith-muslim', name: 'صحيح مسلم', desc: '7459 حديثًا كاملًا — كبير الحجم', file: 'hadith-muslim.json', big: true },
      { id: 'hadith-nawawi40', name: 'الأربعون النووية', desc: '42 حديثًا مع اختيارات النووي', file: 'hadith-nawawi40.json', big: true },
      { id: 'hadith-qudsi40', name: 'الأربعون القدسية', desc: '40 حديثًا قرسيًا بمصادرها', file: 'hadith-qudsi40.json', big: true },
      { id: 'hadith-riyad', name: 'رياض الصالحين', desc: '1896 حديثًا في 20 كتابًا', file: 'hadith-riyad.json', big: true },
      { id: 'hadith-shamail', name: 'الشمائل المحمدية', desc: '402 أحاديث في صفاته ﷺ', file: 'hadith-shamail.json', big: true },
      { id: 'hadith-abudawud', name: 'سنن أبي داود', desc: '5276 حديثًا — كبير الحجم', file: 'hadith-abudawud.json', big: true },
      { id: 'hadith-tirmidhi', name: 'الجامع للترمذي', desc: '4053 أحاديث ومتونها', file: 'hadith-tirmidhi.json', big: true },
      { id: 'hadith-nasai', name: 'سنن النسائي', desc: '5768 حديثًا — كبير الحجم', file: 'hadith-nasai.json', big: true },
      { id: 'hadith-ibnmajah', name: 'سنن ابن ماجه', desc: '4345 حديثًا — كبير الحجم', file: 'hadith-ibnmajah.json', big: true },
      { id: 'hadith-ahmed', name: 'مسند الإمام أحمد', desc: '1374 حديثًا مختارات من المسند', file: 'hadith-ahmed.json', big: true },
      { id: 'hadith-aladab', name: 'الأدب المفرد', desc: '1326 حديثًا للإمام البخاري', file: 'hadith-aladab.json', big: true },
      { id: 'hadith-bulugh', name: 'بلوغ المرام', desc: '1767 حديثًا في الأحكام', file: 'hadith-bulugh.json', big: true },
      { id: 'hadith-mishkat', name: 'مشكاة المصابيح', desc: '4428 حديثًا', file: 'hadith-mishkat.json', big: true },
      { id: 'fatwas', name: 'الفتاوى الموثقة', desc: '96 فتوى بأرقامها ومراجعها', file: 'fatwas.json' },
      { id: 'asma', name: 'أسماء الله الحسنى', desc: '99 اسمًا مع معانيها', file: 'asma.json' },
      { id: 'virtues', name: 'الفضائل والأحاديث', desc: '29 بطاقة موثقة بمصادرها', file: 'virtues.json' },
      { id: 'adhans', name: 'فهرس الأذانات', desc: '51 أذانًا — 47 ملفًا داخل التطبيق', file: 'adhans.json' },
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

/* حزمة العمل بدون إنترنت — تكتب في نفس مخزن الـ service worker ليعمل التطبيق بلا شبكة */
function OfflinePack({ onMsg }) {
  const [state, setState] = useState('idle') // idle | busy | done | err
  const [prog, setProg] = useState({ done: 0, total: 0 })

  const go = async () => {
    if (!('caches' in window)) { onMsg('متصفحك لا يدعم التخزين المحلي — جرّب Chrome أو Edge'); return }
    setState('busy')
    try {
      const cache = await caches.open('sakinah-offline-v3')
      const urls = [
        BASE_URL, `${BASE_URL}index.html`, `${BASE_URL}manifest.webmanifest`, `${BASE_URL}icon.png`,
        ...DATA_FILES.map((f) => `${BASE_URL}data/${f}`),
      ]
      // ملفات الأذان الصوتية من الفهرس، وملفات التطبيق المبنية حتى يعمل دون شبكة.
      const failures = []
      try {
        const response = await fetch(`${BASE_URL}data/adhans.json`)
        if (!response.ok) throw new Error('adhans index unavailable')
        const adhans = await response.json()
        for (const a of adhans) if (a.file) urls.push(`${BASE_URL}audio/adhan/${a.file}`)
      } catch { failures.push('فهرس الأذانات') }
      try {
        const shell = await fetch(`${BASE_URL}index.html`)
        if (!shell.ok) throw new Error('app shell unavailable')
        const html = await shell.text()
        for (const match of html.matchAll(/(?:src|href)=[\"']([^\"']+\.(?:js|css))[^\"']*[\"']/g)) {
          const asset = new URL(match[1], window.location.href).href
          if (asset.startsWith(window.location.origin)) urls.push(asset)
        }
      } catch { failures.push('ملفات تشغيل التطبيق') }
      const uniqueUrls = [...new Set(urls)]
      setProg({ done: 0, total: uniqueUrls.length })
      let done = 0
      for (const u of uniqueUrls) {
        try {
          if (!(await cache.match(u))) {
            const res = await fetch(u)
            if (!res.ok) throw new Error(`HTTP ${res.status}`)
            await cache.put(u, res.clone())
          }
        } catch { failures.push(u.split('/').pop() || u) }
        done += 1
        setProg({ done, total: uniqueUrls.length })
      }
      if (failures.length) {
        setState('err')
        onMsg(`اكتمل حفظ ${uniqueUrls.length - failures.length} من ${uniqueUrls.length} عنصرًا. تعذّر حفظ ${failures.length} عناصر؛ أعد المحاولة مع اتصال ثابت.`)
      } else {
        setState('done')
        onMsg(`✓ اكتملت الحزمة بنجاح: ${uniqueUrls.length} عنصرًا محفوظًا على جهازك، بما فيها القرآن والأذكار والكتب والأذانات وملفات تشغيل التطبيق.`)
      }
    } catch {
      setState('err')
      onMsg('تعذّر تجهيز الحزمة — تحقق من الاتصال وأعد المحاولة')
    }
  }

  const pct = prog.total ? Math.round((prog.done / prog.total) * 100) : 0
  return (
    <div className="card" style={{ padding: 15, display: 'flex', gap: 13, alignItems: 'center' }}>
      <div className="tile-ico" style={{ width: 46, height: 46, flexShrink: 0 }}>
        <Icon name="download" size={20} />
      </div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontWeight: 800, fontSize: 15 }}>{state === 'done' ? '✓ الحزمة محفوظة في جهازك' : 'تنزيل حزمة سكينة الكاملة'}</div>
        <div style={{ fontSize: 12.5, color: 'var(--muted)', marginTop: 3, lineHeight: 1.7 }}>
          {state === 'busy'
            ? `جارٍ الحفظ… ${prog.done} من ${prog.total} ملفًا (${pct}%)`
            : 'التطبيق + القرآن والتفسير + 14 كتابًا من الحديث + الأذكار والأدعية + الأذانات — لكل شيء بدون إنترنت.'}
        </div>
        {state === 'busy' && (
          <div style={{ height: 6, background: 'color-mix(in srgb, var(--green) 18%, transparent)', borderRadius: 4, marginTop: 7, overflow: 'hidden' }}>
            <div style={{ width: `${pct}%`, height: '100%', background: 'var(--green)', transition: 'width .3s' }} />
          </div>
        )}
      </div>
      <button
        className={'btn ' + (state === 'done' ? 'btn-green' : 'btn-gold')}
        onClick={go} disabled={state === 'busy'}
        style={{ flexShrink: 0, minWidth: 110 }}
      >
        {state === 'busy' ? `${pct}%` : state === 'done' ? 'تحديث الحزمة' : state === 'err' ? 'إعادة المحاولة' : 'تنزيل الكل'}
      </button>
    </div>
  )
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
  useEffect(() => { if (!msg) return; const t = setTimeout(() => setMsg(''), 8000); return () => clearTimeout(t) }, [msg])

  const total = GROUPS.reduce((n, g) => n + g.items.length, 0)

  return (
    <div style={{ maxWidth: 860, margin: '0 auto' }}>
      <h2 style={{ fontSize: 22, fontWeight: 800, display: 'flex', gap: 9, alignItems: 'center', margin: '2px 0 4px' }}>
        <Icon name="download" /> مركز التحميل
      </h2>
      <div style={{ fontSize: 13.5, color: 'var(--muted)', lineHeight: 1.9, marginBottom: 16 }}>
        نزّل الحزمة الكاملة بضغطة واحدة لحفظ القرآن والتفسير والأذكار والكتب والأذانات وملفات تشغيل التطبيق داخل مساحة التطبيق، لتعمل دون إنترنت. ويمكنك تنزيل أي ملف منفردًا عند الحاجة.
      </div>

      {msg && <div className="toast" style={{ position: 'sticky', top: 8, zIndex: 5, marginBottom: 12 }}>{msg}</div>}

      {GROUPS.map((g) => (
        <section key={g.title} style={{ marginBottom: 22 }}>
          <div className="section-title" style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <Icon name={g.icon} size={16} /> {g.title}
          </div>
          <div style={{ display: 'grid', gap: 10 }}>
            {g.items.map((it) => (it.offline
              ? <OfflinePack key={it.id} onMsg={setMsg} />
              : <Card key={it.id} item={it} onMsg={setMsg} />))}
          </div>
        </section>
      ))}

    </div>
  )
}
