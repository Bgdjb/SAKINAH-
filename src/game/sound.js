// tiny Web Audio feedback (no assets) — respects user settings at call site
let ctx = null
function ac() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext
    if (!AC) return null
    ctx = new AC()
  }
  if (ctx.state === 'suspended') ctx.resume().catch(() => {})
  return ctx
}

export function beep(kind, enabled = true) {
  if (!enabled) return
  try {
    const c = ac()
    if (!c) return
    const now = c.currentTime
    const tones = {
      click: [[520, 0, 0.06]],
      correct: [[660, 0, 0.09], [880, 0.1, 0.14]],
      wrong: [[220, 0, 0.14], [170, 0.12, 0.18]],
      star: [[740, 0, 0.08], [988, 0.09, 0.1], [1245, 0.19, 0.16]],
    }[kind] || [[520, 0, 0.06]]
    tones.forEach(([f, t, dur]) => {
      const o = c.createOscillator()
      const g = c.createGain()
      o.type = kind === 'wrong' ? 'sawtooth' : 'sine'
      o.frequency.value = f
      g.gain.setValueAtTime(0.0001, now + t)
      g.gain.exponentialRampToValueAtTime(0.12, now + t + 0.02)
      g.gain.exponentialRampToValueAtTime(0.0001, now + t + dur)
      o.connect(g).connect(c.destination)
      o.start(now + t)
      o.stop(now + t + dur + 0.02)
    })
  } catch {}
}
