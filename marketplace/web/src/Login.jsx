import { useState, useEffect } from 'react'
import { LayoutDashboard, PackagePlus, Boxes, Globe, Inbox, Users, LogOut, Layers, LogIn, ExternalLink } from 'lucide-react'
import './admin.css'

const everyone = ['SuperAdmin', 'ContentAdmin', 'SalesUser']
const content = ['SuperAdmin', 'ContentAdmin']
const links = [
  ['#dashboard', 'Dashboard', LayoutDashboard, everyone], ['#admin', 'Add product', PackagePlus, content], ['#manage', 'Manage', Boxes, content],
  ['#settings', 'Website', Globe, content], ['#enquiries', 'Enquiries', Inbox, ['SuperAdmin', 'SalesUser']], ['#users', 'Users & Log', Users, ['SuperAdmin']],
]

export default function Login({ children }) {
  const [me, setMe] = useState(null)
  const [message, setMessage] = useState('')
  const loadMe = () => fetch('/api/v1/admin/me').then(r => (r.ok ? r.json() : null)).then(setMe).catch(() => {})

  useEffect(() => { loadMe() }, [])

  async function login(e) {
    e.preventDefault()
    const res = await fetch('/api/v1/admin/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(Object.fromEntries(new FormData(e.target))),
    })
    if (res.ok) return loadMe()
    setMessage(res.status === 429 ? 'Too many attempts. Wait one minute.' : 'Login failed: ' + res.status)
  }

  async function logout() {
    await fetch('/api/v1/admin/logout', { method: 'POST' })
    location.reload()
  }

  if (!me) return (
    <div className="adm adm-login">
      <section>
        <span className="adm-brand"><i><Layers size={20} /></i><span>Jyothiswara Tech<small>ADMIN PANEL</small></span></span>
        <h2>Admin Login</h2>
        <form onSubmit={login}>
          <input name="username" placeholder="Username (empty for main admin)" autoComplete="username" />
          <input name="password" type="password" placeholder="Password" required autoComplete="current-password" />
          <button className="button"><LogIn size={16} />Log in</button>
        </form>
        <p role="status">{message}</p>
      </section>
    </div>
  )

  const allowed = links.filter(([, , , roles]) => roles.includes(me.role))
  return (
    <div className="adm">
      <header>
        <span className="adm-brand"><i><Layers size={20} /></i><span>Jyothiswara Tech<small>ADMIN PANEL</small></span></span>
        <nav>{allowed.map(([href, label, Icon]) => <a key={href} href={href} className={href === location.hash ? 'on' : ''}><Icon size={17} />{label}</a>)}</nav>
        <div className="adm-user">
          <span>{me.name}<small>{me.role}</small></span>
          <a href="./" title="View website" aria-label="View website"><ExternalLink size={17} /></a>
          <button onClick={logout}><LogOut size={16} />Log out</button>
        </div>
      </header>
      <main>{allowed.some(([href]) => href === location.hash) ? children : <section><p>Choose a page from the menu.</p></section>}</main>
    </div>
  )
}
