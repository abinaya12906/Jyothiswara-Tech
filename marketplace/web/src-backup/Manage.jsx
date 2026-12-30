import { useState, useEffect } from 'react'

export default function Manage() {
  const [list, setList] = useState([])
  const load = () => fetch('/api/v1/public/products').then(r => r.json()).then(setList)
  useEffect(() => { load() }, [])

  async function call(method, id, body) {
    const res = await fetch('/api/v1/admin/products/' + id, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: body && JSON.stringify(body),
    })
    alert(res.ok ? 'Done' : 'Failed: ' + res.status)
    load()
  }

  function edit(p) {
    const price = prompt('New monthly price', p.monthly)
    if (price) call('PUT', p.id, { ...p, monthly: +price })
  }

  function image(p) {
    const imageUrl = prompt('Image path, e.g. /images/erp.png', p.imageUrl)
    if (imageUrl !== null) call('PUT', p.id, { ...p, imageUrl })
  }

  return (
    <section>
      <h2>Manage Products</h2>
      {list.map(p => (
        <p key={p.id}>
          {p.name} | ₹{p.monthly}{' '}
          <button onClick={() => edit(p)}>Edit price</button>{' '}
          <button onClick={() => image(p)}>Image</button>{' '}
          <button onClick={() => confirm('Delete ' + p.name + '?') && call('DELETE', p.id)}>Delete</button>
        </p>
      ))}
    </section>
  )
}
