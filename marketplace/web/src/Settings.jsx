import { useState, useEffect } from 'react'

const groups = {
  'Banner': [['heroTitle', 'Banner title'], ['heroHighlight', 'Highlighted words'], ['heroText', 'Banner description', 3]],
  'Menu names': [['menuProducts', 'Products menu'], ['menuScreens', 'Screens menu'], ['menuPricing', 'Pricing menu'], ['menuContact', 'Contact menu']],
  'Contact': [['phone', 'Phone'], ['whatsapp', 'WhatsApp: 91 + number, digits only'], ['email', 'Email'], ['office', 'Office'], ['hours', 'Support hours'], ['logo', 'Logo path']],
  'Content': [['about', 'About Us', 4], ['whyUs', 'Why Us, one per line: Title | Text', 4], ['testimonials', 'Testimonials: Words | Name | Company', 4], ['faqs', 'FAQ: Question | Answer', 4]],
  'Pages': [['privacy', 'Privacy Policy', 6], ['terms', 'Terms', 6]],
  'SEO': [['seoTitle', 'Page title (about 60 characters)'], ['seoDescription', 'Description (about 155 characters)', 3]],
}

export default function Settings() {
  const [values, setValues] = useState(null)

  useEffect(() => {
    fetch('/api/v1/public/settings').then(r => (r.ok ? r.json() : Promise.reject())).then(setValues)
      .catch(() => alert('Could not load settings. Check the API, then refresh.'))
  }, [])

  async function save(e) {
    e.preventDefault()
    const res = await fetch('/api/v1/admin/settings', {
      method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(values),
    })
    alert(res.ok ? 'Saved' : 'Failed: ' + res.status)
  }

  if (!values) return <section><h2>Website Settings</h2></section>
  return (
    <section>
      <h2>Website Settings</h2>
      <p>Empty boxes keep the default text.</p>
      <form onSubmit={save}>
        {Object.entries(groups).map(([title, fields]) => (
          <fieldset key={title} style={{ display: 'grid', gap: 8 }}>
            <legend>{title}</legend>
            {fields.map(([key, label, rows]) => {
              const props = { value: values[key] ?? '', onChange: e => setValues({ ...values, [key]: e.target.value }) }
              return <label key={key}>{label}<br />{rows ? <textarea rows={rows} style={{ width: '100%' }} {...props} /> : <input style={{ width: '100%', boxSizing: 'border-box' }} {...props} />}</label>
            })}
          </fieldset>
        ))}
        <button className="button">Save</button>
      </form>
    </section>
  )
}
