import { useState, useEffect, useCallback } from 'react'
import { toast } from 'react-toastify'
import api from '../services/api'

const initialForm = { productCode: '', productName: '', quantitySold: '', unitPrice: '' }

// ── Patterns ────────────────────────────────────────────────────────────────
// Product name: ONLY letters and spaces — NO digits, NO hyphens, NO symbols
const PROD_NAME_FULL  = /^[A-Za-zÀ-ÖØ-öø-ÿ]+(\s[A-Za-zÀ-ÖØ-öø-ÿ]+)*$/
// Product code: letters, digits, hyphens, underscores
const PROD_CODE_FULL  = /^[A-Za-z0-9\-_]+$/

// Real-time filter for product name: keep ONLY letters and single spaces
const keepLettersOnly = (val) =>
  val
    .split('')
    .filter(c => /[A-Za-zÀ-ÖØ-öø-ÿ ]/.test(c))
    .join('')
    .replace(/\s{2,}/g, ' ')

export default function ProductsPage() {
  const [products, setProducts]   = useState([])
  const [loading, setLoading]     = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [form, setForm]     = useState(initialForm)
  const [errors, setErrors] = useState({})
  const [search, setSearch] = useState('')
  const [page, setPage]     = useState(1)
  const [pagination, setPagination] = useState({ total: 0, pages: 1 })
  const LIMIT = 8

  /* ── fetch ─────────────────────────────────────────────────────────── */
  const fetchProducts = useCallback(async () => {
    setLoading(true)
    try {
      const res = await api.get('/products', { params: { search, page, limit: LIMIT } })
      setProducts(res.data.data)
      setPagination({ total: res.data.total, pages: res.data.pages })
    } catch { toast.error('Failed to load products') }
    finally   { setLoading(false) }
  }, [search, page])

  useEffect(() => { fetchProducts() }, [fetchProducts])

  /* ── onChange handlers ─────────────────────────────────────────────── */
  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value })
    setErrors({ ...errors, [e.target.name]: '' })
  }

  // Product name: keep ONLY letters and spaces (strip everything else instantly)
  const handleProductNameChange = (e) => {
    const clean = keepLettersOnly(e.target.value)
    setForm({ ...form, productName: clean })
    setErrors({ ...errors, productName: '' })
  }

  /* ── validation ────────────────────────────────────────────────────── */
  const validate = () => {
    const errs = {}

    if (!form.productCode.trim()) {
      errs.productCode = 'Product code is required'
    } else if (!PROD_CODE_FULL.test(form.productCode.trim())) {
      errs.productCode = 'Product code: letters, numbers, hyphens and underscores only'
    } else if (form.productCode.trim().length < 2) {
      errs.productCode = 'Product code must be at least 2 characters'
    }

    if (!form.productName.trim()) {
      errs.productName = 'Product name is required'
    } else if (!PROD_NAME_FULL.test(form.productName.trim())) {
      // This catches anything that slipped through (e.g. pasted text)
      errs.productName = 'Product name must contain letters only — no numbers or symbols'
    } else if (form.productName.trim().length < 2) {
      errs.productName = 'Product name must be at least 2 characters'
    }

    if (form.quantitySold === '' || form.quantitySold === null || form.quantitySold === undefined) {
      errs.quantitySold = 'Quantity sold is required'
    } else if (isNaN(Number(form.quantitySold)) || Number(form.quantitySold) < 0) {
      errs.quantitySold = 'Quantity sold must be 0 or more'
    } else if (!Number.isInteger(Number(form.quantitySold))) {
      errs.quantitySold = 'Quantity sold must be a whole number (no decimals)'
    }

    if (!form.unitPrice) {
      errs.unitPrice = 'Unit price is required'
    } else if (isNaN(Number(form.unitPrice)) || Number(form.unitPrice) <= 0) {
      errs.unitPrice = 'Unit price must be a number greater than 0'
    }

    return errs
  }

  /* ── submit ────────────────────────────────────────────────────────── */
  const handleSubmit = async (e) => {
    e.preventDefault()
    const errs = validate()
    if (Object.keys(errs).length) { setErrors(errs); return }

    setSubmitting(true)
    try {
      await api.post('/products', {
        productCode:  form.productCode.trim().toUpperCase(),
        productName:  form.productName.trim(),
        quantitySold: Number(form.quantitySold),
        unitPrice:    Number(form.unitPrice),
      })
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

  const fmt = (n) =>
    new Intl.NumberFormat('en-RW', { style: 'currency', currency: 'RWF', maximumFractionDigits: 0 }).format(n || 0)

  const cls = (field) =>
    `w-full border rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500 transition-all ${
      errors[field] ? 'border-red-400 bg-red-50' : 'border-slate-200 bg-slate-50'
    }`

  /* ── render ────────────────────────────────────────────────────────── */
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-800">Products</h1>
        <p className="text-slate-500 text-sm mt-1">
          Manage product catalog — unit price is set once and cannot be changed
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* ── Form ── */}
        <div className="lg:col-span-1">
          <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-100">
            <h2 className="font-semibold text-slate-800 mb-5 flex items-center gap-2">
              <span className="w-7 h-7 bg-purple-100 text-purple-600 rounded-lg flex items-center justify-center text-sm font-bold">+</span>
              Add Product
            </h2>

            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Product Code */}
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Product Code * <span className="text-slate-400 font-normal">(e.g. PROD-001)</span>
                </label>
                <input
                  type="text"
                  name="productCode"
                  value={form.productCode}
                  onChange={handleChange}
                  placeholder="PROD-001"
                  maxLength={20}
                  className={cls('productCode')}
                />
                {errors.productCode && <p className="text-red-500 text-xs mt-1">⚠ {errors.productCode}</p>}
              </div>

              {/* Product Name — letters only, stripped in real time */}
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Product Name *
                  <span className="ml-1 text-slate-400 font-normal">(letters only — numbers/symbols not allowed)</span>
                </label>
                <input
                  type="text"
                  name="productName"
                  value={form.productName}
                  onChange={handleProductNameChange}
                  placeholder="e.g. Samsung Television"
                  maxLength={100}
                  className={cls('productName')}
                />
                {errors.productName
                  ? <p className="text-red-500 text-xs mt-1">⚠ {errors.productName}</p>
                  : <p className="text-slate-400 text-xs mt-1">Numbers, hyphens and symbols are automatically removed</p>
                }
              </div>

              {/* Quantity Sold */}
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Quantity Sold * <span className="text-slate-400 font-normal">(whole number ≥ 0)</span>
                </label>
                <input
                  type="number"
                  name="quantitySold"
                  value={form.quantitySold}
                  onChange={handleChange}
                  placeholder="0"
                  min="0"
                  step="1"
                  className={cls('quantitySold')}
                />
                {errors.quantitySold && <p className="text-red-500 text-xs mt-1">⚠ {errors.quantitySold}</p>}
              </div>

              {/* Unit Price — set once, permanently fixed */}
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Unit Price (RWF) *
                </label>
                <input
                  type="number"
                  name="unitPrice"
                  value={form.unitPrice}
                  onChange={handleChange}
                  placeholder="e.g. 150000"
                  min="1"
                  step="any"
                  className={cls('unitPrice')}
                />
                {errors.unitPrice
                  ? <p className="text-red-500 text-xs mt-1">⚠ {errors.unitPrice}</p>
                  : <p className="text-amber-600 text-xs mt-1 flex items-center gap-1">
                      🔒 Unit price cannot be changed after saving
                    </p>
                }
              </div>

              {/* Live total preview */}
              {form.quantitySold !== '' && form.unitPrice &&
               Number(form.quantitySold) >= 0 && Number(form.unitPrice) > 0 && (
                <div className="bg-purple-50 border border-purple-200 rounded-xl p-3">
                  <p className="text-xs text-purple-600 font-medium">Total Value Preview</p>
                  <p className="text-xl font-bold text-purple-700 mt-0.5">
                    {fmt(Number(form.quantitySold) * Number(form.unitPrice))}
                  </p>
                  <p className="text-xs text-purple-500 mt-0.5">
                    {form.quantitySold} units × {fmt(Number(form.unitPrice))}
                  </p>
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full bg-purple-600 hover:bg-purple-500 disabled:opacity-60 text-white font-medium py-2.5 rounded-xl transition-all text-sm"
              >
                {submitting ? 'Adding…' : 'Add Product'}
              </button>
            </form>
          </div>
        </div>

        {/* ── List ── */}
        <div className="lg:col-span-2">
          <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
            <div className="p-5 border-b border-slate-100 flex flex-col sm:flex-row gap-3 items-start sm:items-center justify-between">
              <h2 className="font-semibold text-slate-800">Product Records ({pagination.total})</h2>
              <input
                type="text"
                value={search}
                onChange={(e) => { setSearch(e.target.value); setPage(1) }}
                placeholder="Search by name or code…"
                className="border border-slate-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500 w-full sm:w-56"
              />
            </div>

            {loading ? (
              <div className="flex items-center justify-center h-48">
                <div className="w-8 h-8 border-4 border-purple-500 border-t-transparent rounded-full animate-spin" />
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
                        {['#', 'Code', 'Product Name', 'Qty Sold', 'Unit Price', 'Total Value'].map(h => (
                          <th key={h} className="px-4 py-3 text-left font-medium text-xs uppercase tracking-wide">{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-50">
                      {products.map((p, i) => (
                        <tr key={p._id} className="hover:bg-slate-50 transition-colors">
                          <td className="px-4 py-3 text-slate-400 text-xs">{(page - 1) * LIMIT + i + 1}</td>
                          <td className="px-4 py-3 font-medium text-purple-600 text-xs">{p.productCode}</td>
                          <td className="px-4 py-3 font-medium text-slate-800 text-xs">{p.productName}</td>
                          <td className="px-4 py-3 text-slate-600 text-xs">{p.quantitySold}</td>
                          <td className="px-4 py-3 text-slate-600 text-xs font-medium">{fmt(p.unitPrice)}</td>
                          <td className="px-4 py-3 font-semibold text-green-600 text-xs">
                            {fmt(p.quantitySold * p.unitPrice)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {pagination.pages > 1 && (
                  <div className="flex items-center justify-between px-5 py-4 border-t border-slate-100">
                    <p className="text-xs text-slate-500">
                      Page {page} of {pagination.pages} ({pagination.total} total)
                    </p>
                    <div className="flex gap-2">
                      <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1}
                        className="px-3 py-1.5 text-xs border border-slate-200 rounded-lg disabled:opacity-40 hover:bg-slate-50">← Prev</button>
                      {Array.from({ length: pagination.pages }, (_, i) => i + 1).map(p => (
                        <button key={p} onClick={() => setPage(p)}
                          className={`px-3 py-1.5 text-xs rounded-lg ${page === p ? 'bg-purple-600 text-white' : 'border border-slate-200 hover:bg-slate-50'}`}>{p}</button>
                      ))}
                      <button onClick={() => setPage(p => Math.min(pagination.pages, p + 1))} disabled={page === pagination.pages}
                        className="px-3 py-1.5 text-xs border border-slate-200 rounded-lg disabled:opacity-40 hover:bg-slate-50">Next →</button>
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
