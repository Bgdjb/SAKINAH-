// Quran audio helpers — URL patterns for each source
import { pad3 } from './data'

// ayah-level (enables highlighting) — 15 of the 40 reciters support it
export function ayahUrl(reciter, gid) {
  if (!reciter.islamic) return null
  return `https://cdn.islamic.network/quran/audio/128/${reciter.islamic}/${gid}.mp3`
}

// surah-level — mp3quran covers 39 of the 40 reciters (all 114 surahs)
export function surahUrl(reciter, s) {
  if (reciter.mp3quran) return `${reciter.mp3quran}${pad3(s)}.mp3`
  if (reciter.quranicaudio) {
    let folder = reciter.quranicaudio
    if (!folder.endsWith('/')) folder += '/'
    if (folder.startsWith('http')) return `${folder}${pad3(s)}.mp3`
    return `https://download.quranicaudio.com/quran/${folder}${pad3(s)}.mp3`
  }
  if (reciter.islamic) return `https://cdn.islamic.network/quran/audio-surah/128/${reciter.islamic}/${s}.mp3`
  return null
}
