import { useState, useEffect, useCallback } from 'react'
import { toast } from 'react-toastify'
import api from '../services/api'

const initialForm = { productCode: '', productName: '', quantitySold: '', unitPrice: '' }

export default function ProductsPage() {
  const [products, setProducts] = useState([])
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [form, setForm] = useState(initialForm)
  const [errors, setErrors] = useState({})
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [pagination, setPagination] = useState({ total: 0, pages: 1 })
  const LIMIT = 8

  const fetchProducts = useCallback(async () => {
    setLoading(true)
    try {
      const res = await api.get('/products', { params: { search, page, limit: LIMIT } })
      setProducts(res.data.data)
      setPagination({ total: res.data.total, pages: res.data.pages })
    } catch (err) {
      toast.error('Failed to load products')
    } finally {
      setLoading(false)
    }
  }, [search, page])

  useEffect(() => { fetchProducts() }, [fetchProducts])

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value })
    setErrors({ ...errors, [e.target.name]: '' })
  }

  const validate = () => {
    const errs = {}
    if (!form.productCode.trim()) errs.productCode = 'Product code is required'
    if (!form.productName.trim()) errs.productName = 'Product name is required'
    if (form.quantitySold === '' || Number(form.quantitySold) < 0) errs.quantitySold = 'Quantity must be >= 0'
    if (!form.unitPrice || Number(form.unitPrice) <= 0) errs.unitPrice = 'Unit price must be > 0'
    return errs
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    const errs = validate()
    if (Object.keys(errs).length > 0) { setErrors(errs); return }
    setSubmitting(true)
    try {
      await api.post('/products', { ...form, quantitySold: Number(form.quantitySold), unitPrice: Number(form.unitPrice) })
      toast.success('Product added successfully!')
      setForm(initialForm)
      setPage(1)
      fetchProducts()
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to add product')
    } finally {
      setSubmitting(false)
    }
  }

  const fmt = (n) => new Intl.NumberFormat('en-RW', { style: 'currency', currency: 'RWF', maximumFractionDigits: 0 }).format(n || 0)

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-800">Products</h1>
        <p className="text-slate-500 text-sm mt-1">Manage product catalog</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Add Product Form */}
        <div className="lg:col-span-1">
          <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-100">
            <h2 className="font-semibold text-slate-800 mb-5 flex items-center gap-2">
              <span className="w-7 h-7 bg-purple-100 text-purple-600 rounded-lg flex items-center justify-center text-sm">+</span>
              Add Product
            </h2>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Product Code *</label>
                <input
                  type="text"
                  name="productCode"
                  value={form.productCode}
                  onChange={handleChange}
                  placeholder="e.g. PROD-001"
                  className={`w-full border rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500 transition-all ${errors.productCode ? 'border-red-400 bg-red-50' : 'border-slate-200 bg-slate-50'}`}
                />
                {errors.productCode && <p className="text-red-500 text-xs mt-1">{errors.productCode}</p>}
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Product Name *</label>
                <input
                  type="text"
                  name="productName"
                  value={form.productName}
                  onChange={handleChange}
                  placeholder="Product name"
                  className={`w-full border rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500 transition-all ${errors.productName ? 'border-red-400 bg-red-50' : 'border-slate-200 bg-slate-50'}`}
                />
                {errors.productName && <p className="text-red-500 text-xs mt-1">{errors.productName}</p>}
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Quantity Sold *</label>
                <input
                  type="number"
                  name="quantitySold"
                  value={form.quantitySold}
                  onChange={handleChange}
                  placeholder="0"
                  min="0"
                  className={`w-full border rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500 transition-all ${errors.quantitySold ? 'border-red-400 bg-red-50' : 'border-slate-200 bg-slate-50'}`}
                />
                {errors.quantitySold && <p className="text-red-500 text-xs mt-1">{errors.quantitySold}</p>}
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Unit Price (RWF) *</label>
                <input
                  type="number"
                  name="unitPrice"
                  value={form.unitPrice}
                  onChange={handleChange}
                  placeholder="0.00"
                  min="0.01"
                  step="0.01"
                  className={`w-full border rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500 transition-all ${errors.unitPrice ? 'border-red-400 bg-red-50' : 'border-slate-200 bg-slate-50'}`}
                />
                {errors.unitPrice && <p className="text-red-500 text-xs mt-1">{errors.unitPrice}</p>}
              </div>
              {form.quantitySold && form.unitPrice && (
                <div className="bg-purple-50 border border-purple-200 rounded-xl p-3">
                  <p className="text-xs text-purple-600 font-medium">Estimated Total Value</p>
                  <p className="text-lg font-bold text-purple-700">{fmt(Number(form.quantitySold) * Number(form.unitPrice))}</p>
                </div>
              )}
              <button
                type="submit"
                disabled={submitting}
                className="w-full bg-purple-600 hover:bg-purple-500 disabled:opacity-60 text-white font-medium py-2.5 rounded-xl transition-all text-sm"
              >
                {submitting ? 'Adding...' : 'Add Product'}
              </button>
            </form>
          </div>
        </div>

        {/* Product List */}
        <div className="lg:col-span-2">
          <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
            <div className="p-5 border-b border-slate-100 flex flex-col sm:flex-row gap-3 items-start sm:items-center justify-between">
              <h2 className="font-semibold text-slate-800">Product Records ({pagination.total})</h2>
              <input
                type="text"
                value={search}
                onChange={(e) => { setSearch(e.target.value); setPage(1) }}
                placeholder="Search products..."
                className="border border-slate-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500 w-full sm:w-56"
              />
            </div>

            {loading ? (
              <div className="flex items-center justify-center h-48">
                <div className="w-8 h-8 border-4 border-purple-500 border-t-transparent rounded-full animate-spin"></div>
              </div>
            ) : products.length === 0 ? (
              <div className="text-center py-16 text-slate-400">
                <p className="text-4xl mb-3">📦</p>
                <p className="font-medium">No products found</p>
                <p className="text-sm mt-1">Add your first product using the form</p>
              </div>
            ) : (
              <>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead className="bg-slate-50 text-slate-600">
                      <tr>
                        {['#', 'Code', 'Product Name', 'Qty Sold', 'Unit Price', 'Total Value'].map((h) => (
                          <th key={h} className="px-4 py-3 text-left font-medium text-xs uppercase tracking-wide">{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-50">
                      {products.map((p, i) => (
                        <tr key={p._id} className="hover:bg-slate-50 transition-colors">
                          <td className="px-4 py-3 text-slate-400">{(page - 1) * LIMIT + i + 1}</td>
                          <td className="px-4 py-3 font-medium text-purple-600">{p.productCode}</td>
                          <td className="px-4 py-3 font-medium text-slate-800">{p.productName}</td>
                          <td className="px-4 py-3 text-slate-600">{p.quantitySold}</td>
                          <td className="px-4 py-3 text-slate-600">{fmt(p.unitPrice)}</td>
                          <td className="px-4 py-3 font-semibold text-green-600">{fmt(p.quantitySold * p.unitPrice)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {pagination.pages > 1 && (
                  <div className="flex items-center justify-between px-5 py-4 border-t border-slate-100">
                    <p className="text-xs text-slate-500">Page {page} of {pagination.pages} ({pagination.total} total)</p>
                    <div className="flex gap-2">
                      <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1} className="px-3 py-1.5 text-xs border border-slate-200 rounded-lg disabled:opacity-40 hover:bg-slate-50">← Prev</button>
                      {Array.from({ length: pagination.pages }, (_, i) => i + 1).map(p => (
                        <button key={p} onClick={() => setPage(p)} className={`px-3 py-1.5 text-xs rounded-lg ${page === p ? 'bg-purple-600 text-white' : 'border border-slate-200 hover:bg-slate-50'}`}>{p}</button>
                      ))}
                      <button onClick={() => setPage(p => Math.min(pagination.pages, p + 1))} disabled={page === pagination.pages} className="px-3 py-1.5 text-xs border border-slate-200 rounded-lg disabled:opacity-40 hover:bg-slate-50">Next →</button>
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
