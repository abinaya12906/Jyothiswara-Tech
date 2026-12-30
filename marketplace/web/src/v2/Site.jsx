import { useState, useEffect } from 'react'
import extra, { fallback } from './data.js'
import { Mock, Screens, Lightbox, Modal, money, plans } from './parts.jsx'
import { Details, Demo } from './popups.jsx'
import Enquiry from './Enquiry.jsx'
import { Layers, Phone, MessageSquare, MessageCircle, Play, Eye, Star, CircleCheck, ArrowRight, Menu, Monitor } from 'lucide-react'
import { whatsapp, phone, email, office } from './config.js'
import Extras from './Extras.jsx'
import { logo, about, faqs } from './content.js'
import './site.css'

export default function Site() {
  const [list, setList] = useState([])
  const [category, setCategory] = useState('All')
  const [search, setSearch] = useState('')
  const [plan, setPlan] = useState('Annual')
  const [screenId, setScreenId] = useState(null)
  const [popup, setPopup] = useState(null)
  const [zoom, setZoom] = useState(null)
  const [menu, setMenu] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    fetch('/api/v1/public/products')
      .then(r => { if (!r.ok) throw new Error(); return r.json() })
      .then(setList)
      .catch(() => setError('Could not load products. Please refresh in a moment.'))
  }, [])

  const lines = (text, by) => text.split(by).map(t => t.trim()).filter(Boolean)
  const products = list.map(p => {
    const filled = Object.fromEntries(Object.entries(p).filter(([, v]) => v !== '' && v != null))
    const item = { ...fallback(p), ...extra[p.name], ...filled }
    if (p.description) item.about = p.description
    if (p.tagText) item.tags = lines(p.tagText, ',')
    if (p.featureText) item.features = lines(p.featureText, '\n')
    return item
  })
  const shown = products.filter(p => (category === 'All' || p.category === category) &&
    `${p.name} ${p.tagline}`.toLowerCase().includes(search.toLowerCase()))
  const current = products.find(p => p.id === screenId) ?? products[0]
  const categories = ['All', ...new Set(products.map(p => p.category))]
  const [field, suffix] = plans[plan]
  const close = () => setPopup(null)
  const enquire = (p, message) => setPopup({ type: 'enquiry', product: p?.name, message })
  const details = (p, tab) => setPopup({ type: 'details', p, tab })
  const demo = p => setPopup({ type: 'demo', p })
  const form = { products, whatsapp, email }
  const chips = categories.map(c => <button key={c} className={c === category ? 'pill on' : 'pill'}
    onClick={() => { setCategory(c); document.getElementById('products').scrollIntoView() }}>{c}</button>)
  const brand = <a className="brand" href="#home">{logo ? <img src={logo} alt="" /> : <i><Layers size={20} /></i>}<span>Jyothiswara Tech<small>JYOTHISWARATECH.COM</small></span></a>

  return (
    <div className="v2">
      <header>{brand}
        <nav className={menu ? 'open' : ''} onClick={() => setMenu(false)}><a href="#products">Software Market</a><a href="#screens">Screens & Demos</a><a href="#pricing">Pricing</a>{about && <a href="#about">About Us</a>}{faqs.length > 0 && <a href="#faq">FAQ</a>}<a href="#contact">Contact</a></nav>
        <div className="row"><a className="call" href={'tel:' + phone.replaceAll(' ', '')}><Phone size={15} />{phone}</a><button className="btn" onClick={() => enquire()}><MessageSquare size={15} />Enquire Now</button>
          <button className="burger" aria-label="Menu" onClick={() => setMenu(!menu)}><Menu size={20} /></button></div>
      </header>

      <section id="home" className="hero">
        <h1>Software for <span>Growing<br />Businesses</span></h1>
        <p>Explore our software catalog with interactive demos, product screens, transparent INR (₹) rates and instant WhatsApp or Email enquiry.</p>
        <div className="row"><a className="btn" href="#products">Browse Software Market<ArrowRight size={16} /></a><button className="btn night" onClick={() => enquire()}><Monitor size={16} />Request Custom Demo</button></div>
        <div className="row ticks"><span className="ic"><CircleCheck size={15} />Interactive Demos</span><span className="ic"><CircleCheck size={15} />Monthly, Annual & Lifetime Rates</span><span className="ic"><CircleCheck size={15} />GST-Ready</span></div>
        <div className="row">{chips}</div>
      </section>

      <section id="products">
        <div className="row between">
          <div><small>SOFTWARE MARKET</small><h2>Explore Our Business Software Products</h2><p>Compare features, inspect screens, launch demos and check INR rates.</p></div>
          <div className="row"><input placeholder="Search ERP, POS, CRM..." onChange={e => setSearch(e.target.value)} />
            {Object.keys(plans).map(k => <button key={k} className={k === plan ? 'pill blue' : 'pill'} onClick={() => setPlan(k)}>{k}</button>)}</div>
        </div>
        <div className="row">{chips}</div>
        <div className="cards">{shown.map(p => (
          <article key={p.id}>
            <button className="media" onClick={() => details(p, 1)}><Mock p={p} /><i className="chip">{p.category}</i>{p.badge && <i className="chip second">{p.badge}</i>}<span>{p.screens.length} Screens</span></button>
            <div className="body">
              <button className="title" onClick={() => details(p, 0)}>{p.name}{p.rating && <i className="ic"><Star size={14} />{p.rating}</i>}</button>
              <small>{p.tagline}</small><p>{p.about}</p>
              <div className="row">{p.tags.map(t => <i className="tag" key={t}>{t}</i>)}</div>
              <div className="price"><small>STARTING RATE</small><strong>{money(p[field])}</strong>{suffix}<button onClick={() => details(p, 2)}>View Plans<ArrowRight size={14} /></button></div>
              <div className="row actions"><button className="btn night" onClick={() => demo(p)}><Play size={14} />Demo</button><button className="btn light" onClick={() => details(p, 1)}><Eye size={14} />Screens</button><button className="btn" onClick={() => enquire(p)}><MessageSquare size={14} />Enquire</button></div>
            </div>
          </article>))}
        </div>
        {error ? <p role="alert">{error}</p> : !shown.length && <p>No products found.</p>}
      </section>

      <section id="screens" className="white">
        <div className="row between"><div><small>VISUAL WALKTHROUGH</small><h2>Product Screens & Interactive Demos</h2><p>Inspect screens before you buy, or launch a sample demo.</p></div>
          {current && <button className="btn night" onClick={() => demo(current)}><Play size={14} />Launch {current.name} Demo</button>}</div>
        <div className="row">{products.map(p => <button key={p.id} className={p.id === current?.id ? 'pill blue' : 'pill'} onClick={() => setScreenId(p.id)}>{p.name}</button>)}</div>
        {current && <Screens p={current} zoom={i => setZoom({ p: current, i })} />}
      </section>

      <section id="pricing">
        <div className="center"><small>TRANSPARENT INR (₹) RATES</small><h2>Software Licensing & Rate Card</h2></div>
        <div className="scroll"><table>
          <thead><tr><th>Software Product</th><th>Category</th><th>Monthly</th><th>Annual</th><th>One-Time</th><th>Actions</th></tr></thead>
          <tbody>{products.map(p => <tr key={p.id}><td><b>{p.name}</b><br />{p.tags.join(' • ')}</td><td><i className="tag">{p.category}</i></td>
            <td>{money(p.monthly)}/mo</td><td className="green">{money(p.yearly)}/yr</td><td>{money(p.oneTime)}</td>
            <td><button className="btn light" onClick={() => demo(p)}><Play size={14} />Demo</button> <button className="btn" onClick={() => enquire(p)}>Enquire</button></td></tr>)}</tbody>
        </table></div>
        <p className="center">All rates are in INR (₹). GST applicable on final invoice.</p>
      </section>

      <Extras />

      <section id="contact" className="white two">
        <div><small>TALK TO OUR SOFTWARE ADVISORS</small><h2>Ready to Deploy Software for Your Business?</h2><p>Need a demo, custom module pricing or a multi-branch quote?</p>
          <p><b>Phone & WhatsApp</b><br />{phone}</p><p><b>Sales Email</b><br />{email}</p><p><b>Offices</b><br />{office}</p><p><b>Support Hours</b><br />Mon – Sat, 9:30 AM – 7:00 PM IST</p></div>
        <div className="box"><h3>Quick Product Enquiry</h3><Enquiry {...form} /></div>
      </section>

      <footer>{brand}<span>© 2026 Jyothiswara Tech</span></footer>
      <a className="float" href={'https://wa.me/' + whatsapp} target="_blank" rel="noreferrer"><MessageCircle size={18} />WhatsApp Sales</a>

      {popup?.type === 'enquiry' && <Modal close={close}><h2>Software Enquiry & Best Quote</h2><Enquiry {...form} product={popup.product} message={popup.message} done={close} /></Modal>}
      {popup?.type === 'details' && <Details key={popup.p.id} p={popup.p} start={popup.tab} close={close} zoom={i => setZoom({ p: popup.p, i })} demo={() => demo(popup.p)} enquire={m => enquire(popup.p, m)} />}
      {popup?.type === 'demo' && <Demo p={popup.p} close={close} enquire={m => enquire(popup.p, m)} />}
      {zoom && <Lightbox p={zoom.p} start={zoom.i} close={() => setZoom(null)} />}
    </div>
  )
}
