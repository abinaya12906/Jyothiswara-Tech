import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import Admin from './Admin.jsx'
import Enquiries from './Enquiries.jsx'
import Manage from './Manage.jsx'
import Login from './Login.jsx'

const pages = { '#admin': <Admin />, '#enquiries': <Enquiries />, '#manage': <Manage /> }

createRoot(document.getElementById('root')).render(
  pages[location.hash] ? <Login>{pages[location.hash]}</Login> : <App />
)

window.addEventListener('hashchange', () => location.reload())
