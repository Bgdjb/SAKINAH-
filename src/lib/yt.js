/* تحميل مشغّل YouTube IFrame عند الطلب — للأذان البعيد (المسجد النبوي — قصاص). */

let apiPromise = null

export function loadYT() {
  if (typeof window === 'undefined') return Promise.reject(new Error('no-window'))
  if (window.YT && window.YT.Player) return Promise.resolve(window.YT)
  if (!apiPromise) {
    apiPromise = new Promise((res, rej) => {
      const timer = setTimeout(() => rej(new Error('yt-timeout')), 9000)
      const prev = window.onYouTubeIframeAPIReady
      window.onYouTubeIframeAPIReady = () => {
        clearTimeout(timer)
        try { prev && prev() } catch {}
        res(window.YT)
      }
      const s = document.createElement('script')
      s.src = 'https://www.youtube.com/iframe_api'
      s.async = true
      s.onerror = () => { clearTimeout(timer); apiPromise = null; rej(new Error('yt-load-failed')) }
      document.head.appendChild(s)
    })
  }
  return apiPromise
}

/** يُنشئ مشغّلًا داخل حاوية (تستبدل بالiframe) ويعيد { destroy }. */
export async function mountYT(container, videoId, { onEnd, onError } = {}) {
  const YT = await loadYT()
  return new Promise((res, rej) => {
    let destroyed = false
    let player
    try {
      player = new YT.Player(container, {
        videoId,
        playerVars: { autoplay: 1, controls: 1, rel: 0, playsinline: 1, modestbranding: 1 },
        events: {
          onReady: (e) => { try { e.target.playVideo() } catch {} },
          onEnd: () => onEnd && onEnd(),
          onError: () => { if (!destroyed) { onError && onError() } },
        },
      })
    } catch (e) { rej(e); return }
    // مهلة: إن لم يبدأ التشغيل فعليًا خلال14 ثانية (منع التشغيل التلقائي/تحميل بطيء) → خطأ
    // ويُرجع للأذان المحلي حتى لا يصمت وقت الأذان
    const guard = setTimeout(() => {
      if (destroyed) return
      try {
        const st = player.getPlayerState?.()
        const t = player.getCurrentTime?.() || 0
        if (st !== 1 || t < 0.5) { onError && onError() }
      } catch { onError && onError() }
    }, 14000)
    res({
      destroy() {
        destroyed = true
        clearTimeout(guard)
        try { player.destroy() } catch {}
      },
    })
  })
}
