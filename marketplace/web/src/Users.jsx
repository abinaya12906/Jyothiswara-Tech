import { useState, useEffect } from 'react'

export default function Users() {
  const [users, setUsers] = useState([])
  const [log, setLog] = useState([])
  const get = (url, set) => fetch(url).then(r => (r.ok ? r.json() : [])).then(set)
  const load = () => { get('/api/v1/admin/users', setUsers); get('/api/v1/admin/audit', setLog) }
  useEffect(() => { load() }, [])

  async function add(e) {
    e.preventDefault()
    const form = e.target
    const res = await fetch('/api/v1/admin/users', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(Object.fromEntries(new FormData(form))),
    })
    if (res.ok) form.reset()
    alert(res.ok ? 'User added' : res.status === 409 ? 'Username already exists' : 'Check the details: password needs 10+ characters')
    load()
  }

  async function remove(u) {
    if (!confirm('Delete ' + u.username + '?')) return
    await fetch('/api/v1/admin/users/' + u.id, { method: 'DELETE' })
    load()
  }

  return (
    <section>
      <h2>Users</h2>
      <form onSubmit={add}>
        <input name="username" placeholder="Username" maxLength="50" required autoComplete="off" />
        <input name="password" type="password" placeholder="Password (10+ characters)" minLength="10" required autoComplete="new-password" />
        <select name="role" defaultValue="SalesUser" aria-label="Role"><option>SalesUser</option><option>ContentAdmin</option><option>SuperAdmin</option></select>
        <button className="button">Add user</button>
      </form>
      {users.map(u => <p key={u.id}>{u.username} | {u.role} <button onClick={() => remove(u)}>Delete</button></p>)}
      <h2>Activity log</h2>
      {log.map(a => <p key={a.id}>{new Date(a.at).toLocaleString()} | {a.user} | {a.action}</p>)}
    </section>
  )
}
