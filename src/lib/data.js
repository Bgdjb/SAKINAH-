// Data loaders + Quran helpers
const cache = {}

// Base path of the deployed app ('/' locally, '/SAKINAH-/' on GitHub Pages).
// Guarded so test harnesses (esbuild CJS) still work.
export const BASE_URL =
  (typeof import.meta !== 'undefined' && import.meta.env && import.meta.env.BASE_URL) || '/'

export async function loadJSON(name) {
  if (cache[name]) return cache[name]
  const res = await fetch(`${BASE_URL}data/${name}.json`)
  if (!res.ok) throw new Error(`failed to load ${name}`)
  const data = await res.json()
  cache[name] = data
  return data
}

let _quran, _chapters, _parts, _offsets
export async function getQuran() {
  if (!_quran) {
    _quran = await loadJSON('quran')
    const ch = await loadJSON('chapters')
    _chapters = ch.chapters
    _offsets = ch.offsets
    _parts = await loadJSON('parts')
  }
  return { quran: _quran, chapters: _chapters, offsets: _offsets, parts: _parts }
}

export function globalId(offsets, s, a) {
  return (offsets[String(s)] ?? 0) + a
}

// page (1..604) -> {startGid, endGid}
export function pageRange(parts, page) {
  const P = parts.pages // [0, p1..p604, 6237]
  const start = P[page]
  const end = (P[page + 1] ?? 6237) - 1
  return { start, end }
}

export function pageOfAyah(parts, gid) {
  const P = parts.pages
  let lo = 1, hi = 604, ans = 1
  while (lo <= hi) {
    const mid = (lo + hi) >> 1
    if (P[mid] <= gid) { ans = mid; lo = mid + 1 } else hi = mid - 1
  }
  return ans
}

export function juzOfAyah(parts, gid) {
  const J = parts.juz
  let lo = 1, hi = 30, ans = 1
  while (lo <= hi) {
    const mid = (lo + hi) >> 1
    if (J[mid] <= gid) { ans = mid; lo = mid + 1 } else hi = mid - 1
  }
  return ans
}

export function normalizeAr(s) {
  return s
    .replace(/[\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/ؤ/g, 'و')
    .replace(/ئ/g, 'ي')
    .replace(/\s+/g, ' ')
    .trim()
}

export function searchQuran(quran, offsets, query, limit = 60) {
  const nq = normalizeAr(query)
  if (nq.length < 2) return []
  const out = []
  for (const s of Object.keys(quran)) {
    for (const a of quran[s]) {
      if (normalizeAr(a.text).includes(nq)) {
        out.push({ s: a.chapter, a: a.verse, text: a.text })
        if (out.length >= limit) return out
      }
    }
  }
  return out
}

export function surahMeta(chapters, s) {
  return chapters[s - 1]
}

export function pad3(n) {
  return String(n).padStart(3, '0')
}

export function fmtTime(sec) {
  if (!isFinite(sec) || sec < 0) sec = 0
  const m = Math.floor(sec / 60), s = Math.floor(sec % 60)
  return `${m}:${String(s).padStart(2, '0')}`
}
