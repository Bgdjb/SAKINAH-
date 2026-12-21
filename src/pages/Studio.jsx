import React, { useCallback, useEffect, useRef, useState } from 'react'
import './studio.css'

// Canvas APIs are unavailable in jsdom — detect once so tests render the UI safely.
const CANVAS_OK = (() => {
  try {
    if (typeof navigator !== 'undefined' && /jsdom/i.test(navigator.userAgent || '')) return false
    const c = document.createElement('canvas')
    return !!(c.getContext && c.getContext('2d'))
  } catch {
    return false
  }
})()

const PRESETS = [
  { id: 'square', label: 'مربع — منشور', w: 1080, h: 1080 },
  { id: 'wide', label: 'عريض — شاشة', w: 1920, h: 1080 },
  { id: 'story', label: 'ستوري — رأسي', w: 1080, h: 1920 },
  { id: 'post', label: 'بوستر', w: 1240, h: 1754 },
  { id: 'banner', label: 'بانر', w: 1600, h: 600 },
]

const TOOLS = [
  { id: 'brush', label: 'فرشاة', hint: 'ارسم بيد حرة' },
  { id: 'eraser', label: 'ممحاة', hint: 'امسح محتوى الطبقة' },
  { id: 'rect', label: 'مستطيل', hint: 'شكل مستطيل' },
  { id: 'circle', label: 'دائرة', hint: 'شكل دائري' },
  { id: 'line', label: 'خط', hint: 'خط مستقيم' },
  { id: 'text', label: 'نص', hint: 'اضغط على اللوحة لوضع النص' },
  { id: 'fill', label: 'تعبئة', hint: 'املأ الطبقة باللون' },
]

function uid() {
  return Math.random().toString(36).slice(2, 9)
}

/* ============================ 🎨 التصميم ============================ */
function GraphicStudio() {
  const [doc, setDoc] = useState({ w: 1080, h: 1080, bg: '#ffffff' })
  const [layers, setLayers] = useState([{ id: 'l1', name: 'الطبقة1', visible: true, opacity: 1 }])
  const [activeId, setActiveId] = useState('l1')
  const [tool, setTool] = useState('brush')
  const [color, setColor] = useState('#0a1410')
  const [size, setSize] = useState(8)
  const [fontSize, setFontSize] = useState(64)
  const [textValue, setTextValue] = useState('اكتب نصك هنا')
  const [status, setStatus] = useState('')
  const [undoGen, setUndoGen] = useState(0)
  const [redoGen, setRedoGen] = useState(0)

  const displayRef = useRef(null)
  const layerRef = useRef({}) // id -> canvas
  const dragRef = useRef(null)
  const undoRef = useRef([])
  const redoRef = useRef([])
  const redrawRef = useRef(() => {})

  const redraw = useCallback(() => {
    if (!CANVAS_OK) return
    const disp = displayRef.current
    if (!disp) return
    const ctx = disp.getContext('2d')
    if (!ctx) return
    ctx.save()
    ctx.clearRect(0, 0, disp.width, disp.height)
    ctx.fillStyle = doc.bg
    ctx.fillRect(0, 0, disp.width, disp.height)
    for (const l of layers) {
      if (!l.visible) continue
      const c = layerRef.current[l.id]
      if (!c) continue
      ctx.globalAlpha = l.opacity
      ctx.drawImage(c, 0, 0)
    }
    ctx.restore()
  }, [layers, doc])
  redrawRef.current = redraw

  // create any missing layer canvases (mount, new layer, resize)
  useEffect(() => {
    if (!CANVAS_OK) return
    for (const l of layers) {
      if (!layerRef.current[l.id]) {
        const c = document.createElement('canvas')
        c.width = doc.w
        c.height = doc.h
        layerRef.current[l.id] = c
      }
    }
    redraw()
  }, [layers, doc, redraw])

  const pushUndo = (id) => {
    const c = layerRef.current[id]
    if (!c) return
    try {
      undoRef.current = [...undoRef.current.slice(-11), { id, url: c.toDataURL() }]
      redoRef.current = []
      setUndoGen((g) => g + 1)
      setRedoGen((g) => g + 1)
    } catch {}
  }

  const restoreSnapshot = (snap) => {
    const img = new Image()
    img.onload = () => {
      const c = layerRef.current[snap.id]
      if (!c) return
      const ctx = c.getContext('2d')
      if (!ctx) return
      ctx.clearRect(0, 0, c.width, c.height)
      ctx.drawImage(img, 0, 0)
      redrawRef.current()
    }
    img.src = snap.url
  }

  const doUndo = () => {
    const snap = undoRef.current.pop()
    if (!snap) return
    const c = layerRef.current[snap.id]
    if (c) {
      try {
        redoRef.current = [...redoRef.current, { id: snap.id, url: c.toDataURL() }]
      } catch {}
    }
    restoreSnapshot(snap)
    setUndoGen((g) => g + 1)
    setRedoGen((g) => g + 1)
    setStatus('تم التراجع')
  }

  const doRedo = () => {
    const snap = redoRef.current.pop()
    if (!snap) return
    const c = layerRef.current[snap.id]
    if (c) {
      try {
        undoRef.current = [...undoRef.current, { id: snap.id, url: c.toDataURL() }]
      } catch {}
    }
    restoreSnapshot(snap)
    setUndoGen((g) => g + 1)
    setRedoGen((g) => g + 1)
    setStatus('تمت الإعادة')
  }

  const posOf = (e) => {
    const disp = displayRef.current
    const r = disp.getBoundingClientRect()
    return {
      x: ((e.clientX - r.left) * disp.width) / (r.width || 1),
      y: ((e.clientY - r.top) * disp.height) / (r.height || 1),
    }
  }

  const activeLayer = () => layers.find((l) => l.id === activeId)

  const strokeTo = (ctx, x, y, last) => {
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
    ctx.lineWidth = size
    ctx.strokeStyle = color
    ctx.beginPath()
    ctx.moveTo(last.x, last.y)
    ctx.lineTo(x, y)
    ctx.stroke()
  }

  const drawShape = (ctx, from, to, preview) => {
    ctx.save()
    ctx.lineCap = 'round'
    ctx.lineWidth = size
    ctx.strokeStyle = color
    ctx.fillStyle = color
    if (tool === 'rect') {
      const w = to.x - from.x
      const h = to.y - from.y
      ctx.strokeRect(from.x, from.y, w, h)
    } else if (tool === 'circle') {
      const rx = Math.abs(to.x - from.x) / 2
      const ry = Math.abs(to.y - from.y) / 2
      const cx = (from.x + to.x) / 2
      const cy = (from.y + to.y) / 2
      ctx.beginPath()
      ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2)
      ctx.stroke()
    } else if (tool === 'line') {
      ctx.beginPath()
      ctx.moveTo(from.x, from.y)
      ctx.lineTo(to.x, to.y)
      ctx.stroke()
    }
    ctx.restore()
  }

  const onDown = (e) => {
    if (!CANVAS_OK) return
    const layer = activeLayer()
    if (!layer) return
    if (!layer.visible) {
      setStatus('الطبقة الحالية مخفية — اجعلها مرئية أولًا')
      return
    }
    const lc = layerRef.current[layer.id]
    if (!lc) return
    const ctx = lc.getContext('2d')
    if (!ctx) return
    const { x, y } = posOf(e)

    if (tool === 'text') {
      pushUndo(layer.id)
      ctx.save()
      try { ctx.direction = 'rtl' } catch {}
      ctx.font = `${fontSize}px Cairo, sans-serif`
      ctx.fillStyle = color
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText(textValue || 'نص', x, y)
      ctx.restore()
      redraw()
      setStatus('تمت إضافة النص')
      return
    }
    if (tool === 'fill') {
      pushUndo(layer.id)
      ctx.save()
      ctx.fillStyle = color
      ctx.fillRect(0, 0, lc.width, lc.height)
      ctx.restore()
      redraw()
      setStatus('تمت تعبئة الطبقة')
      return
    }

    pushUndo(layer.id)
    dragRef.current = { x, y, last: { x, y } }
    if (tool === 'eraser') {
      ctx.save()
      ctx.globalCompositeOperation = 'destination-out'
      strokeTo(ctx, x, y, { x, y })
      ctx.restore()
      redraw()
    } else if (tool === 'brush') {
      strokeTo(ctx, x, y, { x, y })
      redraw()
    }
    try { e.currentTarget.setPointerCapture?.(e.pointerId) } catch {}
  }

  const onMove = (e) => {
    const drag = dragRef.current
    if (!drag || !CANVAS_OK) return
    const layer = activeLayer()
    if (!layer) return
    const lc = layerRef.current[layer.id]
    if (!lc) return
    const ctx = lc.getContext('2d')
    if (!ctx) return
    const { x, y } = posOf(e)

    if (tool === 'brush' || tool === 'eraser') {
      if (tool === 'eraser') {
        ctx.save()
        ctx.globalCompositeOperation = 'destination-out'
        strokeTo(ctx, x, y, drag.last)
        ctx.restore()
      } else {
        strokeTo(ctx, x, y, drag.last)
      }
      drag.last = { x, y }
      redraw()
    } else if (tool === 'rect' || tool === 'circle' || tool === 'line') {
      redraw()
      const disp = displayRef.current
      const dctx = disp.getContext('2d')
      if (dctx) drawShape(dctx, { x: drag.x, y: drag.y }, { x, y }, true)
    }
  }

  const onUp = (e) => {
    const drag = dragRef.current
    if (!drag || !CANVAS_OK) return
    dragRef.current = null
    const layer = activeLayer()
    if (!layer) return
    const lc = layerRef.current[layer.id]
    if (!lc) return
    if (tool === 'rect' || tool === 'circle' || tool === 'line') {
      const ctx = lc.getContext('2d')
      const { x, y } = posOf(e)
      if (ctx) drawShape(ctx, { x: drag.x, y: drag.y }, { x, y }, false)
    }
    redraw()
  }

  const addLayer = () => {
    const id = uid()
    if (CANVAS_OK) {
      const c = document.createElement('canvas')
      c.width = doc.w
      c.height = doc.h
      layerRef.current[id] = c
    }
    setLayers((ls) => [...ls, { id, name: `الطبقة ${ls.length + 1}`, visible: true, opacity: 1 }])
    setActiveId(id)
    setStatus('أُضيفت طبقة جديدة')
  }

  const removeLayer = (id) => {
    if (layers.length <= 1) {
      setStatus('لا يمكن حذف آخر طبقة')
      return
    }
    delete layerRef.current[id]
    const next = layers.filter((l) => l.id !== id)
    setLayers(next)
    if (activeId === id) setActiveId(next[next.length - 1].id)
    setStatus('حُذفت الطبقة')
  }

  const moveLayer = (id, dir) => {
    const i = layers.findIndex((l) => l.id === id)
    const j = i + dir
    if (i < 0 || j < 0 || j >= layers.length) return
    const next = [...layers]
    ;[next[i], next[j]] = [next[j], next[i]]
    setLayers(next)
  }

  const changePreset = (p) => {
    setDoc((d) => ({ ...d, w: p.w, h: p.h }))
    layerRef.current = {}
    undoRef.current = []
    redoRef.current = []
    setUndoGen((g) => g + 1)
    setRedoGen((g) => g + 1)
    setStatus(`المقاس: ${p.label} (${p.w}×${p.h})`)
  }

  const exportPNG = () => {
    if (!CANVAS_OK) {
      setStatus('التصدير يحتاج متصفحًا حديثًا')
      return
    }
    const out = document.createElement('canvas')
    out.width = doc.w
    out.height = doc.h
    const ctx = out.getContext('2d')
    if (!ctx) return
    ctx.fillStyle = doc.bg
    ctx.fillRect(0, 0, out.width, out.height)
    for (const l of layers) {
      if (!l.visible) continue
      const c = layerRef.current[l.id]
      if (!c) continue
      ctx.globalAlpha = l.opacity
      ctx.drawImage(c, 0, 0)
    }
    const a = document.createElement('a')
    a.href = out.toDataURL('image/png')
    a.download = 'sakinah-design.png'
    a.click()
    setStatus('تم تصدير الصورة PNG')
  }

  const importImage = (file) => {
    if (!file || !CANVAS_OK) return
    const rd = new FileReader()
    rd.onload = () => {
      const img = new Image()
      img.onload = () => {
        const id = uid()
        const c = document.createElement('canvas')
        c.width = doc.w
        c.height = doc.h
        const ctx = c.getContext('2d')
        if (!ctx) return
        const scale = Math.min(doc.w / img.width, doc.h / img.height, 1)
        const w = img.width * scale
        const h = img.height * scale
        ctx.drawImage(img, (doc.w - w) / 2, (doc.h - h) / 2, w, h)
        layerRef.current[id] = c
        setLayers((ls) => [...ls, { id, name: `صورة ${ls.length + 1}`, visible: true, opacity: 1 }])
        setActiveId(id)
        setStatus('أُضيفت الصورة كطبقة')
      }
      img.src = rd.result
    }
    rd.readAsDataURL(file)
  }

  return (
    <div className="st-graphic">
      {/* الشريط العلوي */}
      <div className="st-bar st-no-print">
        <div className="st-group">
          <span className="st-group-label">الأدوات</span>
          {TOOLS.map((t) => (
            <button
              key={t.id}
              className={`st-chip ${tool === t.id ? 'on' : ''}`}
              title={t.hint}
              onClick={() => setTool(t.id)}
            >
              {t.label}
            </button>
          ))}
        </div>
        <div className="st-group">
          <span className="st-group-label">اللون</span>
          <input type="color" value={color} onChange={(e) => setColor(e.target.value)} className="st-color" title="اللون" />
          <span className="st-group-label">الحجم</span>
          <input type="range" min="1" max="80" value={size} onChange={(e) => setSize(+e.target.value)} className="st-range" />
          <span className="st-val">{size}</span>
          {tool === 'text' && (
            <>
              <span className="st-group-label">حجم النص</span>
              <input type="range" min="12" max="200" value={fontSize} onChange={(e) => setFontSize(+e.target.value)} className="st-range" />
              <input className="st-input st-text-in" value={textValue} onChange={(e) => setTextValue(e.target.value)} placeholder="النص…" />
            </>
          )}
        </div>
        <div className="st-group">
          <button className="st-chip" onClick={doUndo} disabled={!undoRef.current.length} title="تراجع">↶ تراجع</button>
          <button className="st-chip" onClick={doRedo} disabled={!redoRef.current.length} title="إعادة">↷ إعادة</button>
          <button className="st-chip" onClick={exportPNG} title="تصدير PNG">⤓ تصدير</button>
        </div>
      </div>

      <div className="st-body">
        {/* أدوات جانبية */}
        <aside className="st-side st-no-print">
          <div className="st-panel">
            <div className="st-panel-title">المقاس</div>
            <div className="st-presets">
              {PRESETS.map((p) => (
                <button
                  key={p.id}
                  className={`st-chip ${doc.w === p.w && doc.h === p.h ? 'on' : ''}`}
                  onClick={() => changePreset(p)}
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>
          <div className="st-panel">
            <div className="st-panel-title">الطبقات</div>
            <button className="st-btn wide" onClick={addLayer}>＋ طبقة جديدة</button>
            <div className="st-layers">
              {[...layers].reverse().map((l) => (
                <div
                  key={l.id}
                  className={`st-layer ${l.id === activeId ? 'on' : ''}`}
                  onClick={() => setActiveId(l.id)}
                >
                  <button
                    className="st-eye"
                    title={l.visible ? 'إخفاء' : 'إظهار'}
                    onClick={(e) => { e.stopPropagation(); setLayers((ls) => ls.map((x) => (x.id === l.id ? { ...x, visible: !x.visible } : x))) }}
                  >
                    {l.visible ? '👁' : '🚫'}
                  </button>
                  <span className="st-layer-name">{l.name}</span>
                  <span className="st-layer-ops">
                    <button title="لأعلى" onClick={(e) => { e.stopPropagation(); moveLayer(l.id, -1) }}>▲</button>
                    <button title="لأسفل" onClick={(e) => { e.stopPropagation(); moveLayer(l.id, 1) }}>▼</button>
                    <button title="حذف" className="del" onClick={(e) => { e.stopPropagation(); removeLayer(l.id) }}>✕</button>
                  </span>
                  {l.id === activeId && (
                    <label className="st-opacity" onClick={(e) => e.stopPropagation()}>
                      الشفافية
                      <input
                        type="range" min="0" max="1" step="0.05" value={l.opacity}
                        onChange={(e) => setLayers((ls) => ls.map((x) => (x.id === l.id ? { ...x, opacity: +e.target.value } : x)))}
                      />
                    </label>
                  )}
                </div>
              ))}
            </div>
          </div>
          <div className="st-panel">
            <div className="st-panel-title">صورة كطبقة</div>
            <label className="st-btn wide file">
              ↑ رفع صورة
              <input type="file" accept="image/*" hidden onChange={(e) => importImage(e.target.files?.[0])} />
            </label>
          </div>
        </aside>

        {/* اللوحة */}
        <div className="st-stage">
          {CANVAS_OK ? (
            <canvas
              ref={displayRef}
              width={doc.w}
              height={doc.h}
              className="st-canvas"
              onPointerDown={onDown}
              onPointerMove={onMove}
              onPointerUp={onUp}
              onPointerLeave={onUp}
            />
          ) : (
            <div className="st-canvas-fallback">معاينة اللوحة تحتاج متصفحًا حديثًا</div>
          )}
          <div className="st-status st-no-print">{status || `${doc.w}×${doc.h}px — ${toolsLabel(tool)}`}</div>
        </div>
      </div>
    </div>
  )
}

function toolsLabel(id) {
  return TOOLS.find((t) => t.id === id)?.hint || ''
}

/* ============================ 📄 المستند ============================ */
const DOC_KEY = 'sakinah-studio-doc-v1'
const DEFAULT_DOC = `
<h1 style="text-align:center">مستند جديد</h1>
<p>مرحبًا بك في <b>المستند الكتابي</b> بأسلوب Word — اكتب،نسّق، واحفظ تلقائيًا.</p>
<ul><li>استخدم الشريط أعلاه للتنسيق</li><li>الحفظ تلقائي في جهازك</li><li>يمكنك التصدير HTML أو النص أو الطباعة</li></ul>
<p style="text-align:left">«وَقُل رَّبِّ زِدْنِي عِلْمًا»</p>
`.trim()

function DocumentStudio() {
  const editorRef = useRef(null)
  const timerRef = useRef(null)
  const [counts, setCounts] = useState({ w: 0, c: 0 })
  const [savedAt, setSavedAt] = useState('')
  const [font, setFont] = useState('Cairo')
  const [fsize, setFsize] = useState('')

  const countWords = () => {
    const el = editorRef.current
    if (!el) return
    const text = (el.innerText ?? el.textContent ?? '').trim()
    const w = text ? text.split(/\s+/).length : 0
    setCounts({ w, c: text.length })
  }

  const save = useCallback(() => {
    const el = editorRef.current
    if (!el) return
    try {
      localStorage.setItem(DOC_KEY, el.innerHTML)
      setSavedAt(new Date().toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' }))
    } catch {}
  }, [])

  useEffect(() => {
    const el = editorRef.current
    if (!el) return
    let saved = null
    try { saved = localStorage.getItem(DOC_KEY) } catch {}
    el.innerHTML = saved || DEFAULT_DOC
    countWords()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const scheduleSave = () => {
    clearTimeout(timerRef.current)
    timerRef.current = setTimeout(() => {
      save()
      countWords()
    }, 400)
  }

  const exec = (cmd, val) => {
    const el = editorRef.current
    if (!el) return
    el.focus()
    try {
      if (['foreColor', 'hiliteColor', 'fontName'].includes(cmd)) document.execCommand('styleWithCSS', false, 'true')
      document.execCommand(cmd, false, val)
    } catch {}
    scheduleSave()
  }

  const applyFontSize = (px) => {
    const el = editorRef.current
    if (!el) return
    el.focus()
    try {
      const sel = window.getSelection()
      if (sel && sel.rangeCount && !sel.isCollapsed) {
        const span = document.createElement('span')
        span.style.fontSize = px + 'px'
        const range = sel.getRangeAt(0)
        range.surroundContents(span)
      } else {
        document.execCommand('fontSize', false, '7')
      }
    } catch {
      try { document.execCommand('fontSize', false, '7') } catch {}
    }
    scheduleSave()
  }

  const setFontFamily = (f) => {
    setFont(f)
    exec('fontName', f)
  }

  const insertLink = () => {
    if (typeof window.prompt !== 'function') return
    const url = window.prompt('رابط الموقع:')
    if (url) exec('createLink', url)
  }

  const newDoc = () => {
    const el = editorRef.current
    if (!el) return
    el.innerHTML = '<h2 style="text-align:center">مستند جديد</h2><p><br></p>'
    save()
    countWords()
  }

  const download = (content, type, ext) => {
    const blob = new Blob([content], { type })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = `sakinah-doc.${ext}`
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 4000)
  }

  const exportHTML = () => {
    const el = editorRef.current
    if (!el) return
    const html = `<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><title>مستند سكينة</title>
<style>body{font-family:Cairo,Tahoma,sans-serif;max-width:800px;margin:40px auto;padding:0 20px;line-height:2;color:#14231b}</style>
</head><body>${el.innerHTML}</body></html>`
    download(html, 'text/html;charset=utf-8', 'html')
  }

  const exportTXT = () => {
    const el = editorRef.current
    if (!el) return
    download(el.innerText ?? el.textContent ?? '', 'text/plain;charset=utf-8', 'txt')
  }

  const printDoc = () => {
    if (typeof window.print === 'function') window.print()
  }

  const B = ({ cmd, val, title, children }) => (
    <button className="st-tbtn" title={title} onMouseDown={(e) => e.preventDefault()} onClick={() => exec(cmd, val)}>
      {children}
    </button>
  )

  return (
    <div className="st-doc">
      <div className="st-bar st-bar-doc st-no-print">
        <div className="st-group">
          <button className="st-tbtn" title="تراجع" onMouseDown={(e) => e.preventDefault()} onClick={() => exec('undo')}>↶</button>
          <button className="st-tbtn" title="إعادة" onMouseDown={(e) => e.preventDefault()} onClick={() => exec('redo')}>↷</button>
        </div>
        <div className="st-group">
          <B cmd="bold" title="غامق"><b>B</b></B>
          <B cmd="italic" title="مائل"><i>I</i></B>
          <B cmd="underline" title="تحته خط"><u>U</u></B>
          <B cmd="strikeThrough" title="مشطوب"><s>S</s></B>
        </div>
        <div className="st-group">
          <B cmd="formatBlock" val="<h1>" title="عنوان رئيسي">H1</B>
          <B cmd="formatBlock" val="<h2>" title="عنوان فرعي">H2</B>
          <B cmd="formatBlock" val="<h3>" title="عنوان صغير">H3</B>
          <B cmd="formatBlock" val="<p>" title="فقرة">¶</B>
        </div>
        <div className="st-group">
          <B cmd="insertUnorderedList" title="قائمة نقطية">•≡</B>
          <B cmd="insertOrderedList" title="قائمة مرقمة">1≡</B>
          <B cmd="justifyRight" title="محاذاة يمين">⇥</B>
          <B cmd="justifyCenter" title="توسيط">↔</B>
          <B cmd="justifyLeft" title="محاذاة يسار">⇤</B>
          <B cmd="justifyFull" title="ضبط">☰</B>
        </div>
        <div className="st-group">
          <select className="st-select" value={font} onChange={(e) => setFontFamily(e.target.value)} title="نوع الخط">
            <option value="Cairo">Cairo</option>
            <option value="Amiri">Amiri</option>
            <option value="Tahoma">Tahoma</option>
          </select>
          <select className="st-select" value={fsize} onChange={(e) => { setFsize(e.target.value); if (e.target.value) applyFontSize(+e.target.value) }} title="حجم الخط">
            <option value="">الحجم</option>
            {[12, 14, 16, 18, 20, 24, 28, 32, 40, 48, 64].map((n) => (
              <option key={n} value={n}>{n}</option>
            ))}
          </select>
          <label className="st-tbtn st-colorlab" title="لون النص">
            <input type="color" defaultValue="#0a1410" onChange={(e) => exec('foreColor', e.target.value)} />
            <span style={{ color: 'inherit', textDecoration: 'underline', textUnderlineOffset: 3 }}>A</span>
          </label>
          <label className="st-tbtn st-colorlab" title="تمييز">
            <input type="color" defaultValue="#fff3c4" onChange={(e) => { try { document.execCommand('hiliteColor', false, e.target.value) } catch { exec('backColor', e.target.value) } }} />
            <span>🖍</span>
          </label>
          <button className="st-tbtn" title="رابط" onMouseDown={(e) => e.preventDefault()} onClick={insertLink}>🔗</button>
          <B cmd="insertHorizontalRule" title="مسطرة">―</B>
          <B cmd="formatBlock" val="<blockquote>" title="اقتباس">❝</B>
          <B cmd="removeFormat" title="مسح التنسيق">⌫</B>
        </div>
        <div className="st-group">
          <button className="st-chip" onClick={newDoc}>جديد</button>
          <button className="st-chip" onClick={exportHTML}>⤓ HTML</button>
          <button className="st-chip" onClick={exportTXT}>⤓ نص</button>
          <button className="st-chip" onClick={printDoc}>🖨 طباعة</button>
        </div>
      </div>

      <div
        ref={editorRef}
        className="st-doc-paper"
        contentEditable
        suppressContentEditableWarning
        dir="rtl"
        onInput={scheduleSave}
        onKeyUp={countWords}
        onBlur={save}
        spellCheck={false}
      />

      <div className="st-statusbar st-no-print">
        <span>{counts.w} كلمة · {counts.c} حرف</span>
        <span>{savedAt ? `حُفظ تلقائيًا ${savedAt}` : 'الحفظ تلقائي'}</span>
      </div>
    </div>
  )
}

/* ============================ الشاشة ============================ */
export default function Studio() {
  const [tab, setTab] = useState('design')
  return (
    <div className="page studio-page">
      <div className="page-head">
        <div>
          <h1>الاستديو</h1>
          <p className="muted">صمّم صورك واحفظ مستنداتك — كل شيء يعمل على جهازك</p>
        </div>
      </div>
      <div className="st-tabs st-no-print">
        <button className={`st-tab ${tab === 'design' ? 'on' : ''}`} onClick={() => setTab('design')}>
          🎨 التصميم الجرافيكي
        </button>
        <button className={`st-tab ${tab === 'doc' ? 'on' : ''}`} onClick={() => setTab('doc')}>
          📄 المستند الكتابي
        </button>
      </div>
      {tab === 'design' ? <GraphicStudio /> : <DocumentStudio />}
    </div>
  )
}
