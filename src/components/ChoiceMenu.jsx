import React, { useEffect, useState } from 'react'
import Icon from './Icon.jsx'

export default function ChoiceMenu({ value, onChange, options = [], label = 'اختيار', disabled = false, className = '' }) {
  const [open, setOpen] = useState(false)
  const selected = options.find((x) => String(x.value) === String(value))
  useEffect(() => {
    if (!open) return
    const closeOnBack = () => setOpen(false)
    window.addEventListener('sakinah-back', closeOnBack)
    const onKey = (event) => { if (event.key === 'Escape') setOpen(false) }
    window.addEventListener('keydown', onKey)
    return () => { window.removeEventListener('sakinah-back', closeOnBack); window.removeEventListener('keydown', onKey) }
  }, [open])
  return (
    <>
      <button type="button" className={'choice-trigger ' + className} disabled={disabled}
        onClick={() => setOpen(true)} aria-haspopup="dialog" aria-expanded={open}>
        <span className="choice-current">{selected?.label || label}</span>
        <Icon name="chevR" size={16} />
      </button>
      {open && (
        <div className="choice-back" onClick={() => setOpen(false)}>
          <section className="choice-sheet" role="dialog" aria-modal="true" aria-label={label}
            onClick={(e) => e.stopPropagation()}>
            <div className="choice-head">
              <div><b>{label}</b><small>اختر من القائمة</small></div>
              <button type="button" className="btn btn-icon btn-ghost" onClick={() => setOpen(false)} aria-label="إغلاق">
                <Icon name="close" />
              </button>
            </div>
            <div className="choice-options">
              {options.map((item) => (
                <button type="button" key={String(item.value)}
                  className={'choice-option' + (String(item.value) === String(value) ? ' selected' : '')}
                  onClick={() => { onChange(item.value); setOpen(false) }}>
                  <span>{item.label}</span>
                  {String(item.value) === String(value) && <Icon name="check" size={17} />}
                </button>
              ))}
            </div>
          </section>
        </div>
      )}
    </>
  )
}
