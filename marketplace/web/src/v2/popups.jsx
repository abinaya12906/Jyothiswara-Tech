import { useState } from 'react'
import { Check, Play, ZoomIn, Star, Copy } from 'lucide-react'
import { videos } from './content.js'
import { Modal, Mock, Screens, money, plans } from './parts.jsx'

export function Details({ p, start, close, zoom, demo, enquire }) {
  const [tab, setTab] = useState(start)
  const [plan, setPlan] = useState('Monthly')
  const [field, suffix] = plans[plan]
  const video = videos[p.name]?.match(/(?:youtu\.be\/|v=|embed\/|shorts\/)([\w-]{11})/)?.[1]
  const tiers = [['Standard', p[field]], ...(p.plans[plan] ?? [['Business', null], ['Enterprise', null]])]
  return (
    <Modal close={close}>
      <div className="row"><i className="chip">{p.category}</i>{p.badge && <i className="chip">{p.badge}</i>}{p.rating && <span className="ic"><Star size={14} />{p.rating}</span>}</div>
      <h2>{p.name}</h2><p>{p.tagline}</p>
      <div className="tabs">{['Overview & Features', `Product Screens (${p.screens.length})`, 'Rates & Plans (INR)'].map((t, i) =>
        <button key={t} className={i === tab ? 'on' : ''} onClick={() => setTab(i)}>{t}</button>)}</div>
      {tab === 0 && <div className="two">
        <div>
          <h4>ABOUT {p.name.toUpperCase()}</h4><p>{p.about}</p>
          {video && <><h4>DEMO VIDEO</h4><iframe className="video" src={'https://www.youtube-nocookie.com/embed/' + video}
            title={p.name + ' demo video'} allow="encrypted-media; fullscreen" allowFullScreen /></>}
          <h4>KEY CAPABILITIES</h4>{p.features.map(f => <div className="feature" key={f}><Check size={16} />{f}</div>)}
          {p.faqs?.length > 0 && <><h4>FAQ</h4>{p.faqs.map(([q, a]) => <details key={q}><summary>{q}</summary><p>{a}</p></details>)}</>}
          <h4>DEPLOYMENT OPTIONS</h4><div className="row">{p.tags.map(t => <i className="tag" key={t}>{t}</i>)}</div>
        </div>
        <div>
          <button className="screen" onClick={() => zoom(0)}><Mock p={p} /><span><ZoomIn size={14} />Zoom Screen</span></button>
          <div className="price"><small>Starting Investment</small><strong>{money(p.monthly)}</strong> /month<br />Or {money(p.oneTime)} one-time licence</div>
          <button className="btn night full" onClick={demo}><Play size={14} />Launch Interactive Demo</button>
          <button className="btn full" onClick={() => enquire()}>Request Best Quote</button>
        </div>
      </div>}
      {tab === 1 && <><p>Click any screen to inspect it in full-screen view.</p><Screens p={p} zoom={zoom} /></>}
      {tab === 2 && <>
        <div className="row">{Object.keys(plans).map(k => <button key={k} className={k === plan ? 'pill on' : 'pill'} onClick={() => setPlan(k)}>{k}</button>)}</div>
        <div className="tiers">{tiers.map(([name, price], i) => (
          <div key={name} className={i === 1 ? 'tier best' : 'tier'}>
            <b>{name}</b><strong>{price ? money(price) : 'Custom'}</strong><small>{price ? suffix : 'Ask for a quote'}</small>
            <button className="btn full" onClick={() => enquire(`I am interested in the ${name} plan (${plan}).`)}>Enquire {name} Plan</button>
          </div>))}</div>
      </>}
    </Modal>
  )
}

export function Demo({ p, close, enquire }) {
  const [module, setModule] = useState(p.modules[0])
  const [filter, setFilter] = useState('')
  const [copied, setCopied] = useState(false)
  const user = 'admin@' + p.name.split(' ')[0].toLowerCase() + '.demo'
  const rows = p.rows.filter(r => r.join(' ').toLowerCase().includes(filter.toLowerCase()))
  return (
    <Modal dark wide close={close}>
      <h3>{p.name} — Interactive Demo <i className="chip">SAMPLE DATA</i></h3>
      <div className="demo">
        <aside>
          {p.modules.map(m => <button key={m} className={m === module ? 'on' : ''} onClick={() => setModule(m)}>{m}</button>)}
          <div className="login">Demo Login<br />{user}<br />demo123
            <button onClick={() => navigator.clipboard.writeText(user + ' / demo123').then(() => setCopied(true))}><Copy size={13} />{copied ? 'Copied' : 'Copy Credentials'}</button></div>
        </aside>
        <div>
          <div className="row between"><h3>{module}</h3><input placeholder="Filter records..." onChange={e => setFilter(e.target.value)} /></div>
          <div className="mock"><div className="stats">{p.stats.map(([a, b, c]) => <div key={a}>{a}<b>{b}</b><i>{c}</i></div>)}</div>
            <h4>Recent {module} Activity</h4>
            {rows.map(([a, b, c, d]) => <div className="line" key={a}><code>{a}</code><span>{b}</span><b>{c}</b><i>{d}</i></div>)}
          </div>
        </div>
      </div>
      <div className="row between"><span>Want a walkthrough with your own business data?</span>
        <button className="btn" onClick={() => enquire(`I tried the ${p.name} demo and want a guided walkthrough.`)}>Book Guided Demo / Enquire</button></div>
    </Modal>
  )
}
