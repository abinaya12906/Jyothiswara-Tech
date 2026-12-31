import { useState, useEffect } from 'react'

const statuses = ['New', 'Contacted', 'Qualified', 'Closed']

function Card({ q }) {
  const [edit, setEdit] = useState({ status: q.status || 'New', notes: q.notes ?? '', followUp: q.followUp ?? '' })
  const [message, setMessage] = useState('')
  const set = (k, v) => { setEdit({ ...edit, [k]: v }); setMessage('') }

  async function save(e) {
    e.preventDefault()
    const res = await fetch('/api/v1/admin/enquiries/' + q.id, {
      method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(edit),
    })
    if (res.ok) Object.assign(q, edit)
    setMessage(res.ok ? 'Saved' : 'Failed: ' + res.status)
  }

  return (
    <article style={{ textAlign: 'left', margin: '16px auto', maxWidth: 640 }}>
      <b>{q.name}</b> | {new Date(q.createdAt).toLocaleString()}
      <p>{q.phone} | {q.email} {q.company && '| ' + q.company}<br />{q.product} {q.license && '| ' + q.license}<br />{q.message}</p>
      <form onSubmit={save}>
        <label>Status <select value={edit.status} onChange={e => set('status', e.target.value)}>
          {statuses.map(s => <option key={s}>{s}</option>)}</select></label>
        <label>Follow-up date <input type="date" value={edit.followUp} onChange={e => set('followUp', e.target.value)} /></label>
        <textarea rows="3" maxLength="2000" placeholder="Notes" value={edit.notes} onChange={e => set('notes', e.target.value)} />
        <button className="button">Save</button>
        <span role="status">{message}</span>
      </form>
    </article>
  )
}

export default function Enquiries() {
  const [list, setList] = useState([])
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('All')

  useEffect(() => {
    fetch('/api/v1/admin/enquiries').then(r => (r.ok ? r.json() : [])).then(setList)
  }, [])

  const shown = list.filter(q => (status === 'All' || (q.status || 'New') === status) &&
    [q.name, q.email, q.phone, q.company, q.product].join(' ').toLowerCase().includes(search.toLowerCase()))

  return (
    <section>
      <h2>Customer Enquiries</h2>
      <input placeholder="Search name, phone, product..." onChange={e => setSearch(e.target.value)} />{' '}
      <select value={status} onChange={e => setStatus(e.target.value)} aria-label="Filter by status">
        {['All', ...statuses].map(s => <option key={s}>{s}</option>)}</select>
      <p>{shown.length} enquiries</p>
      {shown.map(q => <Card key={q.id} q={q} />)}
    </section>
  )
}
