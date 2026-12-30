import { useState, useEffect } from 'react'

export default function Login({ children }) {
  const [loggedIn, setLoggedIn] = useState(false)
  const [message, setMessage] = useState('')

  useEffect(() => {
    fetch('/api/v1/admin/me').then(r => setLoggedIn(r.ok))
  }, [])

  async function login(e) {
    e.preventDefault()
    const res = await fetch('/api/v1/admin/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(Object.fromEntries(new FormData(e.target))),
    })
    setLoggedIn(res.ok)
    if (res.status === 429) setMessage('Too many attempts. Wait one minute.')
    else if (!res.ok) setMessage('Login failed: ' + res.status)
  }

  async function logout() {
    await fetch('/api/v1/admin/logout', { method: 'POST' })
    location.reload()
  }

  if (!loggedIn) return (
    <section>
      <h2>Admin Login</h2>
      <form onSubmit={login}>
        <input name="password" type="password" placeholder="Admin password" required />
        <button className="button">Log in</button>
      </form>
      <p>{message}</p>
    </section>
  )

  return (
    <>
      <header>
        <nav><a href="#admin">Add product</a><a href="#manage">Manage</a><a href="#enquiries">Enquiries</a></nav>
        <button className="filter" onClick={logout}>Log out</button>
      </header>
      {children}
    </>
  )
}
