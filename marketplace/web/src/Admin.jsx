export default function Admin() {
  async function save(e) {
    e.preventDefault()
    const product = Object.fromEntries(new FormData(e.target))
    const res = await fetch('/api/v1/admin/products', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...product, monthly: +product.monthly,
        yearly: +product.yearly, oneTime: +product.oneTime }),
    })
    alert(res.ok ? 'Product added' : 'Failed: ' + res.status)
  }

  return (
    <section>
      <h2>Add Product</h2>
      <form onSubmit={save}>
        <input name="name" placeholder="Product name" required />
        <input name="category" placeholder="Category" required />
        <input name="monthly" type="number" min="0" placeholder="Monthly price" required />
        <input name="yearly" type="number" min="0" placeholder="Yearly price" required />
        <input name="oneTime" type="number" min="0" placeholder="One-time price" required />
        <button className="button">Save</button>
      </form>
    </section>
  )
}
