// Interaction smoke test for رحلة النور — drives real clicks through the UI in jsdom.
import { JSDOM } from 'jsdom'

const BASE = 'http://localhost:5173'
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

async function main() {
  const dom = new JSDOM('<!doctype html><html><body><div id="root"></div></body></html>', {
    url: BASE + '/game', pretendToBeVisual: true,
  })
  const w = dom.window
  for (const k of ['window','document','navigator','localStorage','sessionStorage','HTMLElement','Element','Node',
    'getComputedStyle','requestAnimationFrame','cancelAnimationFrame','CustomEvent','Event','MutationObserver','SVGElement',
    'KeyboardEvent','MouseEvent']) if (w[k] !== undefined) globalThis[k] = w[k]
  w.scrollTo = () => {}; globalThis.scrollTo = () => {}
  w.confirm = () => true
  w.localStorage.setItem('sakinah-settings-v1', JSON.stringify({
    onboarded: true, city: 'Giza', country: 'Egypt', method: 5, school: 0,
    reciterId: 1, adhanId: 'makkah-haram', autoAdhan: true, adhanAtPrayer: true, theme: 'dark',
    bookmarks: [], tasbihTotal: 0,
  }))
  const http = await import('node:http'); const https = await import('node:https')
  globalThis.fetch = (input) => new Promise((res, rej) => {
    const u = new URL(input, BASE); const lib = u.protocol === 'https:' ? https : http
    const r = lib.get(u, (rs) => { const c = []; rs.on('data', (d) => c.push(d)); rs.on('end', () => res({
      ok: rs.statusCode < 400, status: rs.statusCode,
      json: async () => JSON.parse(Buffer.concat(c).toString()),
      text: async () => Buffer.concat(c).toString(),
    })) })
    r.on('error', rej); r.setTimeout(8000, () => r.destroy(new Error('timeout')))
  })
  globalThis.Audio = class { addEventListener(){} removeEventListener(){} play(){return Promise.resolve()} pause(){} removeAttribute(){} set src(v){} get src(){return ''} }
  globalThis.indexedDB = undefined // jsdom has none — exercises the localStorage fallback

  const react = await import('react'); const R = react.default || react
  const { createRoot } = await import('react-dom/client')
  const { MemoryRouter } = await import('react-router-dom')
  const { StoreProvider } = await import('../src/store.jsx')
  const { default: App } = await import('../src/App.jsx')
  const { LEVELS } = await import('../src/game/content.js')

  let failures = 0
  const check = (cond, msg) => { if (cond) console.log('  ✓ ' + msg); else { failures++; console.log('  ✗ ' + msg) } }
  const container = w.document.createElement('div')
  w.document.body.appendChild(container)
  const root = createRoot(container)
  root.render(R.createElement(StoreProvider, null,
    R.createElement(MemoryRouter, { initialEntries: ['/game'] }, R.createElement(App))))

  const $ = (sel) => container.querySelector(sel)
  const $$ = (sel) => [...container.querySelectorAll(sel)]
  const byText = (sel, text) => $$(sel).find((e) => e.textContent.includes(text))
  const click = (el) => { if (!el) throw new Error('element not found for click'); el.dispatchEvent(new w.MouseEvent('click', { bubbles: true })) }

  await sleep(1200)
  console.log('— game home —')
  check(container.textContent.includes('رحلة النور'), 'game home renders title')
  check(container.textContent.includes('NOOR JOURNEY'), 'brand EN shown')
  check(container.textContent.includes('لغز اليوم'), 'daily puzzle section shown')
  check(container.textContent.includes('خريطة العوالم'), 'world map button shown')
  // WebGL is unavailable in jsdom → fallback path must render (no crash)
  check(container.textContent.includes('غير مدعوم') || container.textContent.includes('بناء العالم') || $('canvas'), '3D backdrop fallback/loading handled')

  console.log('— world map → level1 —')
  click(byText('button', 'خريطة العوالم'))
  await sleep(250)
  check(container.textContent.includes('مدينة المعرفة'), 'world1 shown on map')
  check(container.textContent.includes('قيد المراجعة'), 'world2 shows honest review status (no fake buttons)')
  click($('.g-world.open'))
  await sleep(250)
  check(container.textContent.includes('مدخل إلى المصحف'), 'level1 listed in world page')
  const l2locked = $$('.g-level.locked').length
  check(l2locked >= 1, `locked levels displayed (${l2locked})`)
  click($$('.g-level').find((e) => e.textContent.includes('مدخل إلى المصحف')))
  await sleep(250)
  check(container.textContent.includes('مدخل إلى المصحف'), 'level intro shown')
  click(byText('button', 'ابدأ المرحلة'))
  await sleep(200)

  // answer all3 quiz questions of level1 correctly
  const L1 = LEVELS[0]
  for (let qi = 0; qi < L1.questions.length; qi++) {
    const q = L1.questions[qi]
    check(container.textContent.includes(q.prompt), `Q${qi + 1} prompt shown`)
    const opt = $$('.gq-option').find((b) => b.textContent.includes(q.options[q.correct]))
    click(opt)
    await sleep(150)
    check(container.textContent.includes('التوضيح'), `Q${qi + 1} explanation revealed`)
    const nextBtn = byText('button', qi + 1 < L1.questions.length ? 'السؤال التالي' : 'إنهاء المرحلة')
    click(nextBtn)
    await sleep(150)
  }
  check(container.textContent.includes('أتممت مرحلة'), 'results screen shown')
  check(container.textContent.includes('★★★') || $$('.g-star.on').length === 3, '3 stars for perfect run')

  console.log('— progress persisted —')
  const saved = JSON.parse(w.localStorage.getItem('noor-progress-v1') || '{}')
  check(saved.completed && saved.completed.w1l1 && saved.completed.w1l1.stars === 3, 'w1l1 saved with3 stars')
  check((saved.encyclopedia || []).length >= 3, 'encyclopedia learned ≥3')
  check((saved.badges || []).includes('first-step'), 'first-step badge earned')

  console.log('— word_order level (direct engine) —')
  const LevelEngine = (await import('../src/game/LevelEngine.jsx')).default
  const container2 = w.document.createElement('div')
  w.document.body.appendChild(container2)
  const root2 = createRoot(container2)
  let finished = null
  root2.render(R.createElement(LevelEngine, {
    levelId: 'w1l3',
    settings: { sound: false, motion: false, quality: 'lite', difficulty: 'beginner' },
    progress: {
      completed: { w1l1: { stars: 3 }, w1l2: { stars: 3 } }, encyclopedia: [], badges: [],
    },
    onLearn: () => {}, onFinish: (s, m) => { finished = { s, m } }, onExit: () => {},
    onNavigate: () => {},
  }))
  await sleep(300)
  const c2 = (sel) => container2.querySelector(sel)
  const c2all = (sel) => [...container2.querySelectorAll(sel)]
  const c2by = (sel, t) => c2all(sel).find((e) => e.textContent.includes(t))
  const c2click = (el) => { if (!el) throw new Error('c2 element missing'); el.dispatchEvent(new w.MouseEvent('click', { bubbles: true })) }
  check(container2.textContent.includes('ترتيب السور'), 'w1l3 intro')
  c2click(c2by('button', 'ابدأ المرحلة'))
  await sleep(200)
  const w3 = LEVELS[2] // w1l3
  for (const q of w3.questions) {
    if (q.type === 'word_order') {
      for (const word of q.words) {
        const chip = c2all('.gw-bank .gw-chip').find((b) => b.textContent.trim() === word)
        c2click(chip)
        await sleep(40)
      }
      c2click(c2by('button', 'تحقق من الترتيب'))
      await sleep(150)
      check(container2.textContent.includes('التوضيح'), `word_order "${q.prompt.slice(0, 20)}…" revealed`)
      c2click(c2by('button', 'السؤال التالي') || c2by('button', 'إنهاء المرحلة'))
      await sleep(120)
    } else {
      const opt = c2all('.gq-option').find((b) => b.textContent.includes(q.options[q.correct]))
      c2click(opt)
      await sleep(120)
      c2click(c2by('button', 'السؤال التالي') || c2by('button', 'إنهاء المرحلة'))
      await sleep(120)
    }
  }
  check(container2.textContent.includes('أتممت مرحلة'), 'w1l3 completed')
  check(finished && finished.s === 3, `w1l3 stars=3 (got ${finished && finished.s})`)

  console.log('— matching level (direct engine) —')
  const container3 = w.document.createElement('div')
  w.document.body.appendChild(container3)
  const root3 = createRoot(container3)
  let finished3 = null
  root3.render(R.createElement(LevelEngine, {
    levelId: 'w1l5',
    settings: { sound: false, motion: false, quality: 'lite', difficulty: 'advanced' },
    progress: {
      completed: { w1l1: { stars: 3 }, w1l2: { stars: 3 }, w1l3: { stars: 3 }, w1l4: { stars: 3 } },
      encyclopedia: [], badges: [],
    },
    onLearn: () => {}, onFinish: (s) => { finished3 = s }, onExit: () => {}, onNavigate: () => {},
  }))
  await sleep(300)
  const c3 = (sel) => container3.querySelector(sel)
  const c3all = (sel) => [...container3.querySelectorAll(sel)]
  const c3by = (sel, t) => c3all(sel).find((e) => e.textContent.includes(t))
  const c3click = (el) => { if (!el) throw new Error('c3 element missing'); el.dispatchEvent(new w.MouseEvent('click', { bubbles: true })) }
  c3click(c3by('button', 'ابدأ المرحلة'))
  await sleep(200)
  const L5 = LEVELS[4] // w1l5
  for (let qi = 0; qi < L5.questions.length; qi++) {
    const q = L5.questions[qi]
    if (q.type === 'matching') {
      for (const [left, right] of q.pairs) {
        const lBtn = [...c3all('.gm-col')[0].querySelectorAll('.gm-item')].find((b) => b.textContent.includes(left))
        c3click(lBtn)
        await sleep(60)
        const rBtn = [...c3all('.gm-col')[1].querySelectorAll('.gm-item')].find((b) => b.textContent.includes(right))
        c3click(rBtn)
        await sleep(80)
      }
      check(container3.textContent.includes('التوضيح'), 'matching auto-revealed when complete')
    } else {
      const opt = c3all('.gq-option').find((b) => b.textContent.includes(q.options[q.correct]))
      c3click(opt)
      await sleep(130)
      check(container3.textContent.includes('التوضيح'), `L5 Q${qi + 1} quiz revealed`)
    }
    c3click(c3by('button', qi + 1 < L5.questions.length ? 'السؤال التالي' : 'إنهاء المرحلة'))
    await sleep(140)
  }
  check(container3.textContent.includes('أتممت مرحلة'), 'matching level results shown')
  check(finished3 === 3, `matching stars=3 (got ${finished3})`)

  console.log(failures === 0 ? '\nGAME SMOKE: ALL OK' : `\nGAME SMOKE: ${failures} FAILED`)
  process.exit(failures ? 1 : 0)
}

main().catch((e) => { console.log('HARNESS ERROR', e); process.exit(2) })
