import { useState, useEffect } from 'react'

const fields = [['name', 'Product name'], ['category', 'Category'], ['tagline', 'Tagline'],
  ['monthly', 'Monthly price'], ['yearly', 'Yearly price'], ['oneTime', 'One-time price'],
  ['imageUrl', 'Image path, e.g. /images/erp.png'], ['tagText', 'Tags, separated by commas']]

export default function Manage() {
  const [list, setList] = useState([])
  const [item, setItem] = useState(null)
  const load = () => fetch('/api/v1/admin/products').then(r => (r.ok ? r.json() : [])).then(setList)
  useEffect(() => { load() }, [])
  const set = (k, v) => setItem({ ...item, [k]: v })

  async function call(method, id, body) {
    const res = await fetch('/api/v1/admin/products/' + id, {
      method, headers: { 'Content-Type': 'application/json' }, body: body && JSON.stringify(body),
    })
    alert(res.ok ? 'Done' : 'Failed: ' + res.status)
    if (res.ok) { setItem(null); load() }
  }

  function save(e) {
    e.preventDefault()
    call('PUT', item.id, { ...item, monthly: +item.monthly, yearly: +item.yearly, oneTime: +item.oneTime })
  }

  return (
    <section>
      <h2>Manage Products</h2>
      {item ? (
        <form onSubmit={save}>
          {fields.map(([k, label]) => <label key={k}>{label}
            <input value={item[k]} onChange={e => set(k, e.target.value)} required={['name', 'category', 'monthly', 'yearly', 'oneTime'].includes(k)} /></label>)}
          <label>Description<textarea rows="4" value={item.description} onChange={e => set('description', e.target.value)} /></label>
          <label>Features, one per line<textarea rows="5" value={item.featureText} onChange={e => set('featureText', e.target.value)} /></label>
          <label>Status<select value={item.status || 'Published'} onChange={e => set('status', e.target.value)}>
            <option>Published</option><option>Draft</option></select></label>
          <button className="button">Save</button>
          <button type="button" className="filter" onClick={() => setItem(null)}>Cancel</button>
        </form>
      ) : list.map(p => (
        <p key={p.id}>
          {p.name} | {p.status || 'Published'}{' '}
          <button onClick={() => setItem(p)}>Edit</button>{' '}
          <button onClick={() => confirm('Delete ' + p.name + '?') && call('DELETE', p.id)}>Delete</button>
        </p>
      ))}
    </section>
  )
}
