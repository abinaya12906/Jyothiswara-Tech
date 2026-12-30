import { useState } from 'react'
import Products from './Products.jsx'

const whatsapp = '91XXXXXXXXXX' // 91 + your 10-digit number
const phone = '+91 XXXXXXXXXX'
const email = 'your@email.com'
const city = 'Your city'

export default function App() {
  const [message, setMessage] = useState('')
  const [product, setProduct] = useState('')

  async function send(e) {
    e.preventDefault()
    const form = e.target
    setMessage('Sending...')
    try {
      const res = await fetch('/api/v1/public/enquiries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(Object.fromEntries(new FormData(form))),
      })
      if (!res.ok) throw new Error()
      form.reset()
      setProduct('')
      setMessage('Enquiry saved!')
    } catch {
      setMessage('Could not send. Please try again.')
    }
  }

  return (
    <>
      <header>
        <b>Jyothiswara Tech</b>
        <nav><a href="#home">Home</a><a href="#products">Products</a><a href="#contact">Contact</a></nav>
      </header>
      <section id="home">
        <h1>Software for <span>Growing Businesses</span></h1>
        <p>ERP, POS, CRM, HRM, Inventory and Accounting software.</p>
        <a className="button" href="#contact">Request Demo</a>
      </section>
      <Products onEnquire={setProduct} />
      <section id="contact">
        <h2>Quick Enquiry</h2>
        <form onSubmit={send}>
          <input name="name" placeholder="Name" required />
          <input name="email" type="email" placeholder="Email" required />
          <input name="phone" type="tel" placeholder="Phone" required />
          <input name="product" placeholder="Product" value={product}
            onChange={e => setProduct(e.target.value)} />
          <button className="button">Send Enquiry</button>
        </form>
        <p>{message}</p>
      </section>
      <footer>
        <p>Phone: {phone} | Email: {email} | {city}</p>
        <p>© 2026 Jyothiswara Tech</p>
      </footer>
      <a className="whatsapp" href={'https://wa.me/' + whatsapp}
        target="_blank" rel="noreferrer">WhatsApp Sales</a>
    </>
  )
}