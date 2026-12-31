import { useState, useEffect } from 'react'
import Categories from './Categories.jsx'

const fields = [['name', 'Product name'], ['tagline', 'Tagline'],
  ['monthly', 'Monthly price'], ['yearly', 'Yearly price'], ['oneTime', 'One-time price'],
  ['imageUrl', 'Image path, e.g. /images/erp.png'], ['tagText', 'Tags, separated by commas']]

export default function Manage() {
  const [list, setList] = useState([])
  const [item, setItem] = useState(null)
  const [categories, setCategories] = useState([])
  const loadCategories = () => fetch('/api/v1/admin/categories').then(r => (r.ok ? r.json() : [])).then(setCategories)
  useEffect(() => { loadCategories() }, [])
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

  async function upload(e) {
    const file = e.target.files[0]
    if (!file) return
    const data = new FormData()
    data.append('file', file)
    const res = await fetch('/api/v1/admin/upload', { method: 'POST', body: data })
    if (!res.ok) return alert('Upload failed: use PNG, JPG or WEBP up to 2 MB.')
    const { url } = await res.json()
    setItem(current => ({ ...current, imageUrl: url }))
  }

  async function addScreen(e) {
    const input = e.target
    const file = input.files[0]
    if (!file) return
    const data = new FormData()
    data.append('file', file)
    const res = await fetch('/api/v1/admin/upload', { method: 'POST', body: data })
    input.value = ''
    if (!res.ok) return alert('Upload failed: use PNG, JPG or WEBP up to 2 MB.')
    const { url } = await res.json()
    setItem(current => ({ ...current, screenText: [current.screenText, 'Screen | New screen | ' + url].filter(Boolean).join('\n') }))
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
          <label>Category<select value={item.category} onChange={e => set('category', e.target.value)}>
            {categories.map(c => <option key={c}>{c}</option>)}</select></label>
          <label>Upload image (saved when you click Save)<input type="file" accept="image/png,image/jpeg,image/webp" onChange={upload} /></label>
          {item.imageUrl && <img src={item.imageUrl} alt="Preview" style={{ maxWidth: '100%' }} />}
          <label>Description<textarea rows="4" value={item.description} onChange={e => set('description', e.target.value)} /></label>
          <label>Features, one per line<textarea rows="5" value={item.featureText} onChange={e => set('featureText', e.target.value)} /></label>
          <label>Pricing plans, one per line: Monthly, Annual or One-Time | Plan name | Price
            <textarea rows="4" placeholder="Monthly | Business | 4999" value={item.planText ?? ''} onChange={e => set('planText', e.target.value)} /></label>
          <label>Screens, one per line: Tag | Title | Image path
            <textarea rows="4" placeholder="Billing | GST Invoice Screen | /uploads/example.png" value={item.screenText ?? ''} onChange={e => set('screenText', e.target.value)} /></label>
          <label>Upload a screen image (adds a new line above)<input type="file" accept="image/png,image/jpeg,image/webp" onChange={addScreen} /></label>
          <label>FAQ, one per line: Question | Answer
            <textarea rows="4" placeholder="Is training included? | Yes, we train your staff." value={item.faqText ?? ''} onChange={e => set('faqText', e.target.value)} /></label>
          <label>Status<select value={item.status || 'Published'} onChange={e => set('status', e.target.value)}>
            <option>Published</option><option>Draft</option></select></label>
          <button className="button">Save</button>
          <button type="button" className="filter" onClick={() => setItem(null)}>Cancel</button>
        </form>
      ) : <>
        <Categories list={categories} reload={() => { loadCategories(); load() }} />
        <h3>Products</h3>
        {list.map(p => (
        <p key={p.id}>
          {p.name} | {p.status || 'Published'}{' '}
          <button onClick={() => setItem(p)}>Edit</button>{' '}
          <button onClick={() => confirm('Delete ' + p.name + '?') && call('DELETE', p.id)}>Delete</button>
        </p>
        ))}
      </>}
    </section>
  )
}
