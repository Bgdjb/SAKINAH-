// Prayer times via Aladhan API (fetched in the user's browser)
const PRAYERS = [
  { key: 'Fajr', ar: 'الفجر', icon: 'dawn' },
  { key: 'Sunrise', ar: 'الشروق', icon: 'sunrise' },
  { key: 'Dhuhr', ar: 'الظهر', icon: 'sun' },
  { key: 'Asr', ar: 'العصر', icon: 'sun-low' },
  { key: 'Maghrib', ar: 'المغرب', icon: 'sunset' },
  { key: 'Isha', ar: 'العشاء', icon: 'moon' },
]
const REAL_PRAYERS = PRAYERS.filter((p) => p.key !== 'Sunrise')

export const METHODS = [
  { id: 0, name: 'الجعفري (الشيعة)' },
  { id: 1, name: 'جامعة العلوم الإسلامية — كراتشي' },
  { id: 2, name: 'الجمعية الإسلامية بأمريكا الشمالية' },
  { id: 3, name: 'رابطة العالم الإسلامي' },
  { id: 4, name: 'جامعة أم القرى — مكة المكرمة' },
  { id: 5, name: 'الهيئة المصرية العامة للمساحة' },
  { id: 6, name: 'معهد الجيوفيزياء — طهران' },
  { id: 7, name: 'منطقة الخليج' },
  { id: 8, name: 'الكويت' },
  { id: 9, name: 'قطر' },
  { id: 10, name: 'سنغافورة' },
  { id: 11, name: 'الاتحاد الإسلامي بفرنسا' },
  { id: 12, name: 'الإمارات — رئاسة الشؤون الإسلامية' },
  { id: 13, name: 'ديانت — تركيا' },
  { id: 99, name: 'مخصص' },
]

export { PRAYERS, REAL_PRAYERS }

function parseTime(str) {
  // "05:12 (EET)" -> "05:12"
  return String(str).split(' ')[0]
}

function toMinutes(hhmm) {
  const [h, m] = hhmm.split(':').map(Number)
  return h * 60 + m
}

function ddmmYYYY(d) {
  const dd = String(d.getDate()).padStart(2, '0')
  const mm = String(d.getMonth() + 1).padStart(2, '0')
  return `${dd}-${mm}-${d.getFullYear()}`
}

function cachedGet(url, tag) {
  const ckey = `sakinah-cache-${tag}`
  return fetch(url)
    .then((r) => { if (!r.ok) throw new Error('http ' + r.status); return r.json() })
    .then((j) => {
      try { sessionStorage.setItem(ckey, JSON.stringify(j)) } catch {}
      return j
    })
    .catch((e) => {
      try {
        const raw = sessionStorage.getItem(ckey)
        if (raw) return JSON.parse(raw)
      } catch {}
      throw e
    })
}

export async function fetchTimings({ lat, lon, date = new Date(), method = 5, school = 0 }) {
  const url = `https://api.aladhan.com/v1/timings/${ddmmYYYY(date)}?latitude=${lat}&longitude=${lon}&method=${method}&school=${school}`
  const j = await cachedGet(url, `t-${lat}-${lon}-${method}-${school}`)
  if (j.code !== 200) throw new Error(j.status || 'api error')
  const t = j.data.timings
  const out = {}
  for (const p of PRAYERS) out[p.key] = parseTime(t[p.key])
  return {
    times: out,
    hijri: j.data.date.hijri,
    greg: j.data.date.readable,
    timezone: j.data.timezone,
  }
}

export async function fetchTimingsByCity({ city, country, date = new Date(), method = 5, school = 0 }) {
  const url = `https://api.aladhan.com/v1/timingsByCity/${ddmmYYYY(date)}?city=${encodeURIComponent(city)}&country=${encodeURIComponent(country)}&method=${method}&school=${school}`
  const j = await cachedGet(url, `tc-${city}-${country}-${method}-${school}`)
  if (j.code !== 200) throw new Error(j.status || 'api error')
  const t = j.data.timings
  const out = {}
  for (const p of PRAYERS) out[p.key] = parseTime(t[p.key])
  return {
    times: out,
    hijri: j.data.date.hijri,
    greg: j.data.date.readable,
    timezone: j.data.timezone,
  }
}

export async function fetchMonth({ lat, lon, month, year, method = 5, school = 0, city, country }) {
  let url, tag
  if (lat != null && lon != null) {
    url = `https://api.aladhan.com/v1/calendar/${year}/${month}?latitude=${lat}&longitude=${lon}&method=${method}&school=${school}`
    tag = `m-${lat}-${lon}-${month}-${year}-${method}-${school}`
  } else {
    url = `https://api.aladhan.com/v1/calendarByCity/${year}/${month}?city=${encodeURIComponent(city)}&country=${encodeURIComponent(country)}&method=${method}&school=${school}`
    tag = `mc-${city}-${country}-${month}-${year}-${method}-${school}`
  }
  const j = await cachedGet(url, tag)
  if (j.code !== 200) throw new Error('api error')
  return j.data.map((d) => {
    const t = d.timings
    const times = {}
    for (const p of PRAYERS) times[p.key] = parseTime(t[p.key])
    return {
      day: Number(d.date.gregorian.date.split('-')[0]),
      greg: d.date.readable,
      hijri: d.date.hijri,
      times,
    }
  })
}

// which prayer is next & how much remains — uses device local time
export function nextPrayerInfo(times, now = new Date()) {
  const nowMin = now.getHours() * 60 + now.getMinutes() + now.getSeconds() / 60
  const order = REAL_PRAYERS
  // build today's timeline
  let next = null
  let prev = null
  for (const p of order) {
    const m = toMinutes(times[p.key])
    if (m > nowMin) { next = { ...p, minutes: m }; break }
    prev = { ...p, minutes: m }
  }
  if (!next) {
    // next is tomorrow's Fajr
    next = { ...order[0], minutes: toMinutes(times.Fajr) + 24 * 60, tomorrow: true }
  }
  const remainingSec = Math.max(0, Math.round((next.minutes - nowMin) * 60))
  return { next, prev, remainingSec }
}

export function fmtCountdown(totalSec) {
  const h = Math.floor(totalSec / 3600)
  const m = Math.floor((totalSec % 3600) / 60)
  const s = Math.floor(totalSec % 60)
  const pad = (x) => String(x).padStart(2, '0')
  return `${pad(h)}:${pad(m)}:${pad(s)}`
}

export function isPassed(hhmm, now = new Date()) {
  return toMinutes(hhmm) <= now.getHours() * 60 + now.getMinutes()
}

// Adhan trigger engine helpers: returns list of prayers that just started within window
export function checkAdhanTrigger(times, now = new Date(), windowSec = 300) {
  const nowSec = now.getHours() * 3600 + now.getMinutes() * 60 + now.getSeconds()
  const fired = []
  for (const p of REAL_PRAYERS) {
    const [h, m] = times[p.key].split(':').map(Number)
    const tSec = h * 3600 + m * 60
    const diff = nowSec - tSec
    if (diff >= 0 && diff <= windowSec) fired.push(p)
  }
  return fired
}
