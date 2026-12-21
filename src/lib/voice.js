/* استماع للأذكار والأدعية:
   - الآيات القرآنية: تلاوة مشاهير القراء من cdn.islamic.network ( streamed عند الطلب ).
   - غير القرآني: قراءة آلية من الجهاز (speechSynthesis) — مُعلَنة بوضوح للمستخدم. */

import { loadJSON } from './data.js'

export const RECITERS = [
  { id: 'ar.alafasy', name: 'مشاري راشد العفاسي' },
  { id: 'ar.minshawi', name: 'محمد صديق المنشاوي' },
  { id: 'ar.abdurrahmaansudais', name: 'عبد الرحمن السديس' },
]

const CIRCUM = new URLSearchParams(typeof location !== 'undefined' ? location.search : '')
export const DEFAULT_RECITER = 'ar.alafasy'

let audio = null
export function stopVoice() {
  try { audio && audio.pause() } catch {}
  audio = null
  try { typeof speechSynthesis !== 'undefined' && speechSynthesis.cancel() } catch {}
}

/** "سورة البقرة 2:255" أو "2:255" → {s, a} */
export function parseAyah(str) {
  if (!str) return null
  const m = String(str).match(/(\d{1,3})\s*[:：]\s*(\d{1,3})/)
  if (!m) return null
  const s = Number(m[1]); const a = Number(m[2])
  if (s < 1 || s > 114 || a < 1) return null
  return { s, a }
}

async function gidOf(s, a) {
  const ch = await loadJSON('chapters')
  return (ch.offsets[String(s)] ?? 0) + a
}

/** يشغّل الآية بصوت القارئ المختار. يعيد وظيفة إيقاف. */
export async function playAyah(s, a, reciterId, { onEnd, onError } = {}) {
  stopVoice()
  try {
    const gid = await gidOf(s, a)
    const el = new Audio(`https://cdn.islamic.network/quran/audio/128/${reciterId || DEFAULT_RECITER}/${gid}.mp3`)
    el.onended = () => onEnd && onEnd()
    el.onerror = () => onError && onError(new Error('audio-load'))
    audio = el
    await el.play()
    return () => stopVoice()
  } catch (e) {
    onError && onError(e)
    return () => {}
  }
}

/** قراءة آلية من الجهاز (لغير الآيات). */
export function speak(text, { onEnd, onError } = {}) {
  stopVoice()
  try {
    if (typeof speechSynthesis === 'undefined' || typeof SpeechSynthesisUtterance === 'undefined') {
      onError && onError(new Error('tts-unsupported'))
      return () => {}
    }
    const u = new SpeechSynthesisUtterance(text)
    u.lang = 'ar-SA'
    u.rate = 0.9
    const voices = speechSynthesis.getVoices()
    const ar = voices.find((v) => (v.lang || '').toLowerCase().startsWith('ar'))
    if (ar) u.voice = ar
    u.onend = () => onEnd && onEnd()
    u.onerror = () => onError && onError(new Error('tts-error'))
    speechSynthesis.speak(u)
    return () => { try { speechSynthesis.cancel() } catch {} }
  } catch (e) {
    onError && onError(e)
    return () => {}
  }
}
