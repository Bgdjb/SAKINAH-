// Client-side smoke test: jsdom + React client render, runs effects & data loads.
import { JSDOM } from 'jsdom'

const BASE = 'http://localhost:5173'
const routes = ['/', '/quran', '/quran/1', '/quran/read', '/azkar', '/duas', '/adhan', '/prayer', '/mosques', '/qibla', '/names', '/virtues', '/hadith', '/sunnah', '/fatwa', '/guide', '/assistant', '/tour360', '/download', '/zakat', '/watch', '/tasbih', '/game', '/settings']

const errors = []
const origError = console.error
console.error = (...args) => { errors.push(args.map(String).join(' ')); origError(...args) }

async function main() {
  const dom = new JSDOM('<!doctype html><html><body><div id="root"></div></body></html>', {
    url: BASE + '/',
    pretendToBeVisual: true,
  })
  const w = dom.window
  // expose browser globals
  for (const k of ['window', 'document', 'navigator', 'localStorage', 'sessionStorage',
    'HTMLElement', 'Element', 'Node', 'getComputedStyle', 'requestAnimationFrame',
    'cancelAnimationFrame', 'CustomEvent', 'Event', 'MutationObserver', 'SVGElement',
    'HTMLInputElement', 'HTMLButtonElement', 'HTMLDivElement', 'KeyboardEvent', 'MouseEvent']) {
    if (w[k] !== undefined) globalThis[k] = w[k]
  }
  globalThis.IS_REACT_ACT_ENVIRONMENT = false
  w.scrollTo = () => {}
  globalThis.scrollTo = () => {}
  // pretend onboarding completed
  w.localStorage.setItem('sakinah-settings-v1', JSON.stringify({
    onboarded: true, isMuslim: true, city: 'Giza', country: 'Egypt',
    lat: null, lon: null, method: 5, school: 0, reciterId: 1,
    adhanId: 'makkah-haram', autoAdhan: true, adhanAtPrayer: true,
    theme: 'dark', bookmarks: [{ s: 1, a: 5 }], lastRead: { s: 1, a: 1 }, tasbihTotal: 0,
  }))
  // fetch against the running dev server
  globalThis.fetch = (input, init) => {
    const url = typeof input === 'string' ? new URL(input, BASE).href : input
    return w.fetch ? w.fetch(url, init) : originalFetch(url, init)
  }
  const originalFetch = globalThis.fetch
  // Audio stub
  globalThis.Audio = class {
    constructor() { this.listeners = {}; this.currentTime = 0; this.duration = 0; this.paused = true }
    addEventListener(t, f) { (this.listeners[t] ||= []).push(f) }
    removeEventListener() {}
    play() { this.paused = false; return Promise.resolve() }
    pause() { this.paused = true }
    removeAttribute() {}
    set src(v) { this._src = v }
    get src() { return this._src }
    dispatch(t) { (this.listeners[t] || []).forEach((f) => f()) }
  }
  // use undici/node fetch for actual HTTP
  const nodeFetch = (await import('node:util')).types ? null : null
  const realFetch = (await import('node:http')).request ? globalThis.fetch : null

  // re-implement fetch via node http without browser
  const http = await import('node:http')
  const https = await import('node:https')
  globalThis.fetch = (input) => new Promise((resolve, reject) => {
    const u = new URL(input, BASE)
    const lib = u.protocol === 'https:' ? https : http
    const req = lib.get(u, (res) => {
      const chunks = []
      res.on('data', (c) => chunks.push(c))
      res.on('end', () => resolve({
        ok: res.statusCode >= 200 && res.statusCode < 300,
        status: res.statusCode,
        json: async () => JSON.parse(Buffer.concat(chunks).toString('utf8')),
        text: async () => Buffer.concat(chunks).toString('utf8'),
      }))
    })
    req.on('error', reject)
    req.setTimeout(8000, () => req.destroy(new Error('timeout')))
  })

  const React = (await import('react')).default ?? (await import('react'))
  const react = await import('react')
  const { createRoot } = await import('react-dom/client')
  const { MemoryRouter } = await import('react-router-dom')
  const { StoreProvider } = await import('../src/store.jsx')
  const { default: App } = await import('../src/App.jsx')

  const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
  let failed = 0

  for (const route of routes) {
    errors.length = 0
    const container = w.document.createElement('div')
    w.document.body.appendChild(container)
    const root = createRoot(container)
    const R = react.default || react
    try {
      root.render(
        R.createElement(StoreProvider, null,
          R.createElement(MemoryRouter, { initialEntries: [route] },
            R.createElement(App))),
      )
      await sleep(1800)
      const text = container.textContent || ''
      const html = container.innerHTML || ''
      const fatal = errors.filter((e) => !e.includes('Warning') && !e.includes('act('))
      const okLen = text.trim().length > 40
      if (!okLen) throw new Error('empty render: ' + html.slice(0, 200))
      if (fatal.length) throw new Error('console errors: ' + fatal.slice(0, 2).join(' | ').slice(0, 500))
      // content assertions per route (page must render, not the onboarding gate)
      const expect = {
        '/': 'العبادات', '/quran': 'المصحف', '/quran/1': 'الفاتحة', '/quran/read': 'المصحف الشريف',
        '/azkar': 'الأذكار', '/duas': 'الأدعية', '/adhan': 'الأذانات',
        '/prayer': 'مواقيت', '/mosques': 'المساجد', '/qibla': 'القبلة',
        '/names': 'أسماء الله', '/virtues': 'الفضائل', '/hadith': 'الحديث الصحيح', '/sunnah': 'السنن النبوية', '/fatwa': 'الفتاوى', '/guide': 'دليل العبادة', '/assistant': 'اسأل سكينة', '/tour360': 'الحرم المكي', '/download': 'مركز التحميل', '/tasbih': 'السبحة',
        '/game': 'رحلة النور', '/zakat': 'الزكاة', '/watch': 'الصلاة', '/settings': 'الإعدادات',
      }[route]
      if (expect && !text.includes(expect)) {
        throw new Error(`expected "${expect}" in output; got: ` + text.slice(0, 300))
      }
      console.log(`OK   ${route}  text=${text.length} html=${html.length}`)
    } catch (e) {
      failed++
      console.log(`FAIL ${route}  ${String(e.message).slice(0, 600)}`)
    } finally {
      root.unmount()
      container.remove()
    }
  }
  console.log(failed === 0 ? 'CLIENT SMOKE: ALL OK' : `CLIENT SMOKE: ${failed} FAILED`)
  process.exit(failed ? 1 : 0)
}

main().catch((e) => { console.log('HARNESS ERROR', e); process.exit(2) })
