import { useState, useEffect } from 'react'

export default function Dashboard() {
  const [data, setData] = useState(null)
  useEffect(() => {
    fetch('/api/v1/admin/dashboard').then(r => (r.ok ? r.json() : null)).then(setData)
  }, [])
  if (!data) return <section><h2>Dashboard</h2></section>
  const boxes = [['Products', data.products], ['Drafts', data.drafts], ['Enquiries', data.enquiries],
    ['New', data.newEnquiries], ['Follow-ups due', data.followUpsDue]]
  return (
    <section>
      <h2>Dashboard</h2>
      <div className="grid">{boxes.map(([label, value]) => <article key={label}><h3>{value}</h3>{label}</article>)}</div>
      <h3>Most enquired products</h3>
      {data.top.map(p => <p key={p.name}>{p.name}: {p.count}</p>)}
    </section>
  )
}
