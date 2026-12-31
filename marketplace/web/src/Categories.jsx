export default function Categories({ list, reload }) {
  async function call(method, name, body) {
    const res = await fetch('/api/v1/admin/categories' + (name ? '/' + encodeURIComponent(name) : ''), {
      method, headers: { 'Content-Type': 'application/json' }, body: body && JSON.stringify(body),
    })
    if (!res.ok) alert(res.status === 409 ? 'This category has products.' : 'Failed: ' + res.status)
    reload()
  }

  function add(e) {
    e.preventDefault()
    call('POST', '', Object.fromEntries(new FormData(e.target)))
    e.target.reset()
  }

  function rename(old) {
    const name = prompt('New category name', old)
    if (name) call('PUT', old, { name })
  }

  return (
    <>
      <h3>Categories</h3>
      <form onSubmit={add}>
        <input name="name" placeholder="New category" maxLength="50" required />
        <button className="button">Add category</button>
      </form>
      {list.map(c => (
        <p key={c}>{c}{' '}
          <button onClick={() => rename(c)}>Rename</button>{' '}
          <button onClick={() => confirm('Delete ' + c + '?') && call('DELETE', c)}>Delete</button>
        </p>
      ))}
    </>
  )
}