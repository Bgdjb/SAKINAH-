// minimal browser globals for SSR smoke test
const storage = () => {
  const m = new Map()
  return {
    getItem: (k) => (m.has(k) ? m.get(k) : null),
    setItem: (k, v) => m.set(String(k), String(v)),
    removeItem: (k) => m.delete(k),
    clear: () => m.clear(),
  }
}
globalThis.localStorage = storage()
globalThis.sessionStorage = storage()
// pretend onboarding is complete so real pages render
globalThis.localStorage.setItem(
  'sakinah-settings-v1',
  JSON.stringify({
    onboarded: true, isMuslim: true, city: 'Giza', country: 'Egypt',
    lat: null, lon: null, method: 5, school: 0, reciterId: 1,
    adhanId: 'makkah-haram', autoAdhan: true, adhanAtPrayer: true,
    theme: 'dark', bookmarks: [{ s: 1, a: 5 }], lastRead: { s: 1, a: 1 },
    tasbihTotal: 10,
  }),
)
globalThis.window = globalThis.window || globalThis
globalThis.navigator = globalThis.navigator || { geolocation: null, vibrate: null }
globalThis.document = globalThis.document || {
  documentElement: { setAttribute() {}, getAttribute() { return null } },
  createElement: () => ({ style: {}, setAttribute() {}, appendChild() {} }),
  addEventListener() {},
  removeEventListener() {},
  body: { appendChild() {}, removeChild() {} },
}
globalThis.Audio = class Audio {
  constructor() { this.listeners = {} }
  addEventListener() {}
  removeEventListener() {}
  play() { return Promise.resolve() }
  pause() {}
  removeAttribute() {}
  set src(v) { this._src = v }
  get src() { return this._src }
}
globalThis.fetch = () => Promise.reject(new Error('offline in test'))
