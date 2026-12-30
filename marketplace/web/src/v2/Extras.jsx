import { CircleCheck, Quote } from 'lucide-react'
import { about, whyUs, testimonials, faqs } from './content.js'
import './extras.css'

export default function Extras() {
  return (
    <>
      {whyUs.length > 0 && <section id="why" className="white">
        <h2 className="center">Why Choose Us</h2>
        <div className="boxes">{whyUs.map(([title, text]) => <div className="box" key={title}><CircleCheck size={22} /><h3>{title}</h3><p>{text}</p></div>)}</div>
      </section>}

      {testimonials.length > 0 && <section id="testimonials">
        <h2 className="center">What Our Customers Say</h2>
        <div className="boxes">{testimonials.map(([words, name, company]) => <div className="box" key={words}><Quote size={22} /><p>{words}</p><b>{name}</b><br />{company}</div>)}</div>
      </section>}

      {about && <section id="about" className="white center">
        <h2>About Us</h2><p className="narrow">{about}</p>
      </section>}

      {faqs.length > 0 && <section id="faq">
        <h2 className="center">Frequently Asked Questions</h2>
        <div className="narrow">{faqs.map(([q, a]) => <details className="box" key={q}><summary>{q}</summary><p>{a}</p></details>)}</div>
      </section>}
    </>
  )
}
