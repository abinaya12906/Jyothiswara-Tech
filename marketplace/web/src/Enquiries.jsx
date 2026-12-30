import { useState, useEffect } from 'react'

export default function Enquiries() {
  const [list, setList] = useState([])

  useEffect(() => {
    fetch('/api/v1/admin/enquiries')
      .then(r => (r.ok ? r.json() : []))
      .then(setList)
  }, [])

  return (
    <section>
      <h2>Customer Enquiries</h2>
      {list.map(q => (
        <p key={q.id}>{q.name} | {q.email} | {q.phone} | {new Date(q.createdAt).toLocaleString()} | {q.product} | {q.company} | {q.license} | {q.message}</p>
      ))}
    </section>
  )
}
