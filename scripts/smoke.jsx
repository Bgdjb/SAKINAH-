// SSR smoke test — renders every route to string to catch render-time errors.
import './polyfill.jsx'
import React from 'react'
import { renderToString } from 'react-dom/server'
import { MemoryRouter } from 'react-router-dom'
import { StoreProvider } from '../src/store.jsx'
import App from '../src/App.jsx'

const routes = [
  '/', '/quran', '/quran/1', '/quran/2', '/quran/read', '/azkar', '/duas', '/adhan',
  '/prayer', '/mosques', '/qibla', '/names', '/virtues', '/hadith', '/sunnah', '/fatwa', '/guide', '/assistant', '/tour360', '/download', '/zakat', '/watch', '/tasbih', '/game', '/settings',
]

let failed = 0
for (const r of routes) {
  try {
    const html = renderToString(
      <StoreProvider>
        <MemoryRouter initialEntries={[r]}>
          <App />
        </MemoryRouter>
      </StoreProvider>,
    )
    if (!html || html.length < 50) throw new Error('empty output')
    console.log(`OK   ${r}  (${html.length} chars)`)
  } catch (e) {
    failed++
    console.log(`FAIL ${r}  ${e.message}`)
    if (e.stack) console.log(e.stack.split('\n').slice(1, 4).join('\n'))
  }
}
console.log(failed === 0 ? 'ALL ROUTES RENDERED' : `${failed} ROUTES FAILED`)
process.exit(failed ? 1 : 0)
