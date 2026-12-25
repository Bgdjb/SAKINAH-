/* سكينة — Service Worker: يعمل التطبيق كاملًا بدون إنترنت بعد أول زيارة.
   - التثبيت: يُخزّن هيكل التطبيق + كل ملفات البيانات (المصحف والتفسير والأحاديث والأذكار…)
   - التنقل: network-first (أعلى إصدار دائمًا) مع رجوع للنسخة المخزّنة بدون نت
   - الباقي: cache-first + إعادة تحقق بالخلفية (الصوت والصور والبيانات)
   لا نستخدم skipWaiting حتى لا يُقفل تحديث جديد أثناء استخدام التطبيق. */
const VERSION = 'sakinah-offline-v3'
const DATA = [
  'quran.json', 'chapters.json', 'parts.json', 'tafsir.json', 'reciters.json',
  'adhans.json', 'azkar.json', 'duas.json', 'tasbih.json', 'sunnah.json', 'fatwas.json',
  'asma.json', 'virtues.json',
  'hadith-bukhari.json', 'hadith-muslim.json', 'hadith-nawawi40.json',
  'hadith-qudsi40.json', 'hadith-riyad.json', 'hadith-shamail.json',
  'hadith-abudawud.json', 'hadith-ahmed.json', 'hadith-ibnmajah.json',
  'hadith-nasai.json', 'hadith-tirmidhi.json', 'hadith-aladab.json',
  'hadith-bulugh.json', 'hadith-mishkat.json',
]

async function precache() {
  const cache = await caches.open(VERSION)
  const urls = ['./', './index.html', './manifest.webmanifest', './icon.png', './audio/adhan/makkah-haram.mp3', './audio/adhan/makkah-fajr.mp3']
    .concat(DATA.map((f) => './data/' + f))
  // حزم Vite المبنية (hashed) تُقرأ من وسم index.html
  try {
    const html = await (await fetch('./index.html')).text()
    for (const m of html.matchAll(/(?:src|href)="(assets\/[^"]+)"/g)) urls.push('./' + m[1])
  } catch {}
  await Promise.allSettled(urls.map((u) => cache.add(u).catch(() => {})))
}

self.addEventListener('install', (e) => { e.waitUntil(precache()) })

self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    const keys = await caches.keys()
    await Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k)))
    await self.clients.claim()
  })())
})

self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url)
  if (e.request.method !== 'GET' || url.origin !== self.location.origin) return

  if (e.request.mode === 'navigate') {
    // network-first: الجديد أولًا، وبدون نت نرجع لآخر نسخة مخزّنة
    e.respondWith((async () => {
      try {
        const net = await fetch(e.request)
        if (net && net.ok) {
          const cache = await caches.open(VERSION)
          cache.put('./index.html', net.clone()).catch(() => {})
        }
        return net
      } catch {
        return (await caches.match('./index.html')) || (await caches.match('./')) || Response.error()
      }
    })())
    return
  }

  // cache-first مع إعادة تحقق صامتة بالخلفية
  e.respondWith((async () => {
    const cached = await caches.match(e.request)
    if (cached) {
      fetch(e.request).then((r) => {
        if (r && r.ok && r.status === 200) {
          caches.open(VERSION).then((c) => c.put(e.request, r.clone())).catch(() => {})
        }
      }).catch(() => {})
      return cached
    }
    try {
      const net = await fetch(e.request)
      if (net && net.ok && net.status === 200) {
        const c = await caches.open(VERSION)
        c.put(e.request, net.clone()).catch(() => {})
      }
      return net
    } catch {
      return Response.error()
    }
  })())
})
