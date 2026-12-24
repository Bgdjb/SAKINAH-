import React, { useRef, useEffect } from 'react'
import { ADSENSE_CLIENT } from '../lib/monetize.js'

/* مساحة إعلانية — لا تظهر إطلاقًا قبل ضبط معرّف الناشر في src/lib/monetize.js.
   تُوضع في الصفحات الترفيهية فقط (ممنوع: المصحف، الأذكار، الأدعية، الصلاة). */
export default function AdSlot({ slot = '1234567890' }) {
  const ref = useRef(null)
  const done = useRef(false)

  useEffect(() => {
    if (!ADSENSE_CLIENT || done.current) return
    done.current = true
    try {
      if (!document.querySelector('script[data-sakinah-ads]')) {
        const s = document.createElement('script')
        s.async = true
        s.dataset.sakinah = '1'
        s.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${ADSENSE_CLIENT}`
        document.head.appendChild(s)
      }
      ;(window.adsbygoogle = window.adsbygoogle || []).push({})
    } catch {}
  }, [])

  if (!ADSENSE_CLIENT) return null

  return (
    <div style={{ margin: '18px 0', textAlign: 'center' }}>
      <ins
        className="adsbygoogle"
        ref={ref}
        style={{ display: 'block', minWidth: 250, minHeight: 90 }}
        data-ad-client={ADSENSE_CLIENT}
        data-ad-slot={slot}
        data-ad-format="auto"
        data-full-width-responsive="true"
      />
    </div>
  )
}
