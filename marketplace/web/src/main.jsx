import { createRoot } from 'react-dom/client'
import './index.css'
import App from './v2/Site.jsx'
import Admin from './Admin.jsx'
import Enquiries from './Enquiries.jsx'
import Manage from './Manage.jsx'
import Login from './Login.jsx'
import Settings from './Settings.jsx'
import Dashboard from './Dashboard.jsx'
import Users from './Users.jsx'

const pages = { '#admin': <Admin />, '#enquiries': <Enquiries />, '#manage': <Manage />, '#settings': <Settings />, '#dashboard': <Dashboard />, '#users': <Users /> }

createRoot(document.getElementById('root')).render(
  pages[location.hash] ? <Login>{pages[location.hash]}</Login> : <App />
)

window.addEventListener('hashchange', e => {
  if (pages[location.hash] || pages[new URL(e.oldURL).hash]) location.reload()
})
