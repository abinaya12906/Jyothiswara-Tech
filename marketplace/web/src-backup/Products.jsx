import { useState, useEffect } from 'react'

const plans = {
  Monthly: ['monthly', '/mo'],
  Annual: ['yearly', '/yr'],
  'One-Time': ['oneTime', ' one-time'],
}

export default function Products() {
  const [products, setProducts] = useState([])
  const [selected, setSelected] = useState('All')
  const [search, setSearch] = useState('')
  const [plan, setPlan] = useState('Annual')

  useEffect(() => {
    fetch('/api/v1/public/products').then(r => r.json()).then(setProducts).catch(console.error)
  }, [])

  const categories = ['All', ...new Set(products.map(p => p.category))]
  const shown = products.filter(p =>
    (selected === 'All' || p.category === selected) &&
    p.name.toLowerCase().includes(search.toLowerCase()))
  const [field, suffix] = plans[plan]
  const pill = (value, current, set) => (
    <button key={value} className={value === current ? 'button' : 'filter'}
      onClick={() => set(value)}>{value}</button>
  )

  return (
    <section id="products">
      <h2>Explore Our Business Software Products</h2>
      <div className="bar">
        <input placeholder="Search ERP, POS, CRM..." onChange={e => setSearch(e.target.value)} />
        <div>{Object.keys(plans).map(k => pill(k, plan, setPlan))}</div>
      </div>
      <div className="bar">{categories.map(c => pill(c, selected, setSelected))}</div>
      <div className="grid">
        {shown.map(p => (
          <article key={p.id}>
            {p.imageUrl && <img src={p.imageUrl} alt={p.name + ' screenshot'} />}
            <small>{p.category}</small>
            <h3>{p.name}</h3>
            <p className="price">₹{p[field].toLocaleString('en-IN')}<small>{suffix}</small></p>
            <a className="button" href="#contact">Enquire</a>
          </article>
        ))}
      </div>
      {shown.length === 0 && <p>No products found.</p>}
    </section>
  )
}
