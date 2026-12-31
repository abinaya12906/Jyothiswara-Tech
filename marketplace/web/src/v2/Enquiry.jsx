import { useState } from 'react'

export default function Enquiry({ products, product = '', message = '', whatsapp, email, done }) {
  const [status, setStatus] = useState('')
  const [sent, setSent] = useState('')

  async function send(e) {
    e.preventDefault()
    const via = e.nativeEvent.submitter.value
    const fields = Object.fromEntries(new FormData(e.target))
    const data = { ...fields, consent: fields.consent === 'on' }
    const tab = via === 'WhatsApp' ? window.open('', '_blank') : null
    setStatus('Sending...')
    const res = await fetch('/api/v1/public/enquiries', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data),
    }).catch(() => null)
    if (!res?.ok) { tab?.close(); return setStatus('Could not send. Please try again.') }
    const text = encodeURIComponent(Object.entries(fields).filter(([k, v]) => v && k !== 'consent').map(([k, v]) => `${k}: ${v}`).join('\n'))
    if (tab) tab.location = `https://wa.me/${whatsapp}?text=${text}`
    else location.href = `mailto:${email}?subject=Software enquiry&body=${text}`
    setStatus('')
    setSent(via)
  }

  if (sent) return (
    <div className="success"><h2>✓ Enquiry saved!</h2><p>Please press send in {sent} to deliver your message too.</p>
      <button className="btn" onClick={() => { setSent(''); done?.() }}>Done</button></div>
  )

  return (
    <form onSubmit={send}>
      <input name="name" placeholder="Your Name *" required />
      <input name="phone" type="tel" placeholder="Phone / WhatsApp *" required />
      <input name="company" placeholder="Business / Company" />
      <input name="email" type="email" placeholder="Email Address *" required />
      <select name="product" defaultValue={product || products[0]?.name} key={product + products.length} aria-label="Software product">
        {products.map(p => <option key={p.id}>{p.name}</option>)}
      </select>
      <select name="license" defaultValue="Annual Plan" aria-label="License preference">
        <option>Monthly Plan</option><option>Annual Plan</option><option>One-Time License</option>
      </select>
      <textarea name="message" rows="3" placeholder="Requirements / number of users" defaultValue={message} />
      <label style={{ gridColumn: '1 / -1', display: 'flex', gap: 8, fontSize: 13 }}>
        <input type="checkbox" name="consent" required /> I agree to be contacted about this enquiry.
      </label>
      <button className="btn wa" value="WhatsApp">Send on WhatsApp</button>
      <button className="btn" value="Email">Send via Email</button>
      <p role="status">{status}</p>
    </form>
  )
}
