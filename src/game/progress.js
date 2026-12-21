// Progress repository — IndexedDB with localStorage fallback (per spec: durable local progress)
const DB_NAME = 'noor-journey'
const STORE = 'progress'
const KEY = 'v1'
const LS_KEY = 'noor-progress-v1'

export const DEFAULT_PROGRESS = {
  v: 1,
  completed: {},      // levelId -> { stars, date, wrong }
  encyclopedia: [],   // question ids learned
  badges: [],         // badge ids earned
  lastLevel: null,
  dailyDone: null,    // date string of last daily puzzle completed
  settings: {
    sound: true,
    motion: true,
    quality: 'balanced',   // lite | balanced | high
    difficulty: 'beginner', // beginner (hints) | advanced (no hints)
  },
}

function openDB() {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') { reject(new Error('no-idb')); return }
    const req = indexedDB.open(DB_NAME, 1)
    req.onupgradeneeded = () => {
      const db = req.result
      if (!db.objectStoreNames.contains(STORE)) db.createObjectStore(STORE)
    }
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error || new Error('idb-open-failed'))
  })
}

function lsLoad() {
  try {
    const raw = localStorage.getItem(LS_KEY)
    if (raw) return { ...DEFAULT_PROGRESS, ...JSON.parse(raw) }
  } catch {}
  return { ...DEFAULT_PROGRESS }
}
function lsSave(p) {
  try { localStorage.setItem(LS_KEY, JSON.stringify(p)) } catch {}
}

export async function loadProgress() {
  try {
    const db = await openDB()
    const val = await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE, 'readonly')
      const req = tx.objectStore(STORE).get(KEY)
      req.onsuccess = () => resolve(req.result)
      req.onerror = () => reject(req.error)
    })
    db.close()
    if (val) return { ...DEFAULT_PROGRESS, ...val, settings: { ...DEFAULT_PROGRESS.settings, ...(val.settings || {}) } }
    return { ...DEFAULT_PROGRESS }
  } catch {
    return lsLoad()
  }
}

export async function saveProgress(progress) {
  lsSave(progress) // always keep localStorage mirror (fast + fallback)
  try {
    const db = await openDB()
    await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE, 'readwrite')
      tx.objectStore(STORE).put(progress, KEY)
      tx.oncomplete = resolve
      tx.onerror = () => reject(tx.error)
    })
    db.close()
  } catch {
    /* localStorage already saved */
  }
  return progress
}

export async function patchProgress(fn) {
  const p = await loadProgress()
  const next = fn({ ...p }) || p
  return saveProgress(next)
}
