import { useState, useEffect } from 'react'
import { X, ZoomIn, ChevronLeft, ChevronRight } from 'lucide-react'

import { screenshots } from './content.js'

const stack = []

export const money = n => '₹' + Number(n).toLocaleString('en-IN')
export const plans = { Monthly: ['monthly', '/mo'], Annual: ['yearly', '/yr'], 'One-Time': ['oneTime', ' one-time'] }

export function Mock({ p, i = 0, rows = 2 }) {
  const shot = p.shots?.[i] || screenshots[p.name]?.[i] || (i === 0 ? p.imageUrl : '')
  return (
    <div className="mock">
      <div className="bar"><u /><u /><u /> {p.name} — {p.screens[i]?.[0]}<em>LIVE UI</em></div>
      {shot ? <img src={shot} alt={p.name + ' screen'} /> : <>
        <div className="stats">{p.stats.map(([a, b, c]) => <div key={a}>{a}<b>{b}</b><i>{c}</i></div>)}</div>
        {p.rows.slice(0, rows).map(([a, b, c, d]) => <div className="line" key={a}><code>{a}</code><span>{b}</span><b>{c}</b><i>{d}</i></div>)}
      </>}
    </div>
  )
}

export function Modal({ close, dark, wide, children }) {
  const [id] = useState(() => Symbol())
  useEffect(() => {
    stack.push(id)
    document.body.style.overflow = 'hidden'
    return () => {
      stack.splice(stack.indexOf(id), 1)
      if (!stack.length) document.body.style.overflow = ''
    }
  }, [id])
  useEffect(() => {
    const key = e => e.key === 'Escape' && stack.at(-1) === id && close()
    addEventListener('keydown', key)
    return () => removeEventListener('keydown', key)
  }, [close, id])
  return (
    <div className="overlay" onMouseDown={e => e.target === e.currentTarget && close()}>
      <div className={'modal' + (dark ? ' dark' : '') + (wide ? ' wide' : '')} role="dialog" aria-modal="true">
        <button className="x" onClick={close} aria-label="Close"><X size={16} /></button>{children}
      </div>
    </div>
  )
}

export function Lightbox({ p, start, close }) {
  const [i, setI] = useState(start)
  const n = p.screens.length
  return (
    <Modal dark wide close={close}>
      <Mock p={p} i={i} rows={3} />
      <div className="row between">
        <button className="btn" onClick={() => setI((i + n - 1) % n)}><ChevronLeft size={16} />Prev</button>
        <span><b>{p.screens[i][1]}</b> — Screen {i + 1} of {n}</span>
        <button className="btn" onClick={() => setI((i + 1) % n)}>Next<ChevronRight size={16} /></button>
      </div>
    </Modal>
  )
}

export function Screens({ p, zoom }) {
  return (
    <div className="screens">
      {p.screens.map(([tag, title], i) => (
        <button className="screen" key={title} onClick={() => zoom(i)}>
          <Mock p={p} i={i} /><small>{tag.toUpperCase()}</small><b>{title}</b><span><ZoomIn size={14} />Zoom Screen</span>
        </button>
      ))}
    </div>
  )
}
