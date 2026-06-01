import { useState, useEffect, useCallback } from 'react'
import { toast } from 'react-toastify'
import api from '../services/api'

const initialForm = {
  invoiceNumber: '', customerId: '', productId: '',
  salesDate: new Date().toISOString().split('T')[0],
  paymentMethod: '', totalAmountPaid: ''
}

const PAYMENT_METHODS = ['Cash', 'Credit Card', 'Debit Card', 'Mobile Money', 'Bank Transfer', 'Cheque']

export default function SalesPage() {
  const [sales, setSales] = useState([])
  const [customers, setCustomers] = useState([])
  const [products, setProducts] = useState([])
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [form, setForm] = useState(initialForm)
  const [errors, setErrors] = useState({})
  const [editId, setEditId] = useState(null)
  const [deleteId, setDeleteId] = useState(null)
  const [search, setSearch] = useState('')
  const [filterPayment, setFilterPayment] = useState('')
  const [filterStart, setFilterStart] = useState('')
  const [filterEnd, setFilterEnd] = useState('')
  const [page, setPage] = useState(1)
  const [pagination, setPagination] = useState({ total: 0, pages: 1 })
  const LIMIT = 8

  const fetchSales = useCallback(async () => {
    setLoading(true)
    try {
      const params = { page, limit: LIMIT }
      if (search) params.search = search
      if (filterPayment) params.paymentMethod = filterPayment
      if (filterStart) params.startDate = filterStart
      if (filterEnd) params.endDate = filterEnd
      const res = await api.get('/sales', { params })
      setSales(res.data.data)
      setPagination({ total: res.data.total, pages: res.data.pages })
    } catch (err) {
      toast.error('Failed to load sales')
    } finally {
      setLoading(false)
    }
  }, [search, filterPayment, filterStart, filterEnd, page])

  useEffect(() => { fetchSales() }, [fetchSales])

  useEffect(() => {
    const fetchDropdowns = async () => {
      try {
        const [cRes, pRes] = await Promise.all([
          api.get('/customers', { params: { limit: 1000 } }),
          api.get('/products', { params: { limit: 1000 } })
        ])
        setCustomers(cRes.data.data)
        setProducts(pRes.data.data)
      } catch (err) { console.error(err) }
    }
    fetchDropdowns()
  }, [])

  // Auto-calculate total when product changes
  useEffect(() => {
    if (form.productId) {
      const product = products.find(p => p._id === form.productId)
      if (product) {
        setForm(f => ({ ...f, totalAmountPaid: (product.quantitySold * product.unitPrice).toFixed(2) }))
      }
    }
  }, [form.productId, products])

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value })
    setErrors({ ...errors, [e.target.name]: '' })
  }

  const validate = () => {
    const errs = {}
    if (!form.invoiceNumber.trim()) errs.invoiceNumber = 'Invoice number is required'
    if (!form.customerId) errs.customerId = 'Customer is required'
    if (!form.productId) errs.productId = 'Product is required'
    if (!form.salesDate) errs.salesDate = 'Sales date is required'
    if (!form.paymentMethod) errs.paymentMethod = 'Payment method is required'
    if (!form.totalAmountPaid || Number(form.totalAmountPaid) <= 0) errs.totalAmountPaid = 'Total amount must be > 0'
    return errs
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    const errs = validate()
    if (Object.keys(errs).length > 0) { setErrors(errs); return }
    setSubmitting(true)
    try {
      const payload = { ...form, totalAmountPaid: Number(form.totalAmountPaid) }
      if (editId) {
        await api.put(`/sales/${editId}`, payload)
        toast.success('Sale updated successfully!')
        setEditId(null)
      } else {
        await api.post('/sales', payload)
        toast.success('Sale recorded successfully!')
      }
      setForm(initialForm)
      setPage(1)
      fetchSales()
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save sale')
    } finally {
      setSubmitting(false)
    }
  }

  const handleEdit = (sale) => {
    setEditId(sale._id)
    setForm({
      invoiceNumber: sale.invoiceNumber,
      customerId: sale.customerId?._id || '',
      productId: sale.productId?._id || '',
      salesDate: new Date(sale.salesDate).toISOString().split('T')[0],
      paymentMethod: sale.paymentMethod,
      totalAmountPaid: sale.totalAmountPaid
    })
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const handleDelete = async () => {
    if (!deleteId) return
    try {
      await api.delete(`/sales/${deleteId}`)
      toast.success('Sale deleted successfully!')
      setDeleteId(null)
      fetchSales()
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to delete sale')
    }
  }

  const cancelEdit = () => {
    setEditId(null)
    setForm(initialForm)
    setErrors({})
  }

  const fmt = (n) => new Intl.NumberFormat('en-RW', { style: 'currency', currency: 'RWF', maximumFractionDigits: 0 }).format(n || 0)

  const selectedProduct = products.find(p => p._id === form.productId)

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-800">Sales</h1>
        <p className="text-slate-500 text-sm mt-1">Record and manage sales transactions</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Sale Form */}
        <div className="lg:col-span-1">
          <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-100">
            <h2 className="font-semibold text-slate-800 mb-5 flex items-center gap-2">
              <span className={`w-7 h-7 ${editId ? 'bg-orange-100 text-orange-600' : 'bg-green-100 text-green-600'} rounded-lg flex items-center justify-center text-sm`}>
                {editId ? '✏️' : '+'}
              </span>
              {editId ? 'Update Sale' : 'New Sale'}
            </h2>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Invoice Number *</label>
                <input
                  type="text"
                  name="invoiceNumber"
                  value={form.invoiceNumber}
                  onChange={handleChange}
                  placeholder="e.g. INV-2026-001"
                  className={`w-full border rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-green-500 transition-all ${errors.invoiceNumber ? 'border-red-400 bg-red-50' : 'border-slate-200 bg-slate-50'}`}
                />
                {errors.invoiceNumber && <p className="text-red-500 text-xs mt-1">{errors.invoiceNumber}</p>}
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Customer *</label>
                <select
                  name="customerId"
                  value={form.customerId}
                  onChange={handleChange}
                  className={`w-full border rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-green-500 transition-all ${errors.customerId ? 'border-red-400 bg-red-50' : 'border-slate-200 bg-slate-50'}`}
                >
                  <option value="">Select customer...</option>
                  {customers.map(c => (
                    <option key={c._id} value={c._id}>{c.customerNumber} — {c.firstName} {c.lastName}</option>
                  ))}
                </select>
                {errors.customerId && <p className="text-red-500 text-xs mt-1">{errors.customerId}</p>}
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Product *</label>
                <select
                  name="productId"
                  value={form.productId}
                  onChange={handleChange}
                  className={`w-full border rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-green-500 transition-all ${errors.productId ? 'border-red-400 bg-red-50' : 'border-slate-200 bg-slate-50'}`}
                >
                  <option value="">Select product...</option>
                  {products.map(p => (
                    <option key={p._id} value={p._id}>{p.productCode} — {p.productName} ({fmt(p.unitPrice)})</option>
                  ))}
                </select>
                {errors.productId && <p className="text-red-500 text-xs mt-1">{errors.productId}</p>}
              </div>

              {selectedProduct && (
                <div className="bg-green-50 border border-green-200 rounded-xl p-3 text-xs">
                  <p className="text-green-700 font-medium">Product Details</p>
                  <p className="text-green-600 mt-1">Qty: {selectedProduct.quantitySold} × {fmt(selectedProduct.unitPrice)} = <strong>{fmt(selectedProduct.quantitySold * selectedProduct.unitPrice)}</strong></p>
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Sales Date *</label>
                <input
                  type="date"
                  name="salesDate"
                  value={form.salesDate}
                  onChange={handleChange}
                  className={`w-full border rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-green-500 transition-all ${errors.salesDate ? 'border-red-400 bg-red-50' : 'border-slate-200 bg-slate-50'}`}
                />
                {errors.salesDate && <p className="text-red-500 text-xs mt-1">{errors.salesDate}</p>}
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Payment Method *</label>
                <select
                  name="paymentMethod"
                  value={form.paymentMethod}
                  onChange={handleChange}
                  className={`w-full border rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-green-500 transition-all ${errors.paymentMethod ? 'border-red-400 bg-red-50' : 'border-slate-200 bg-slate-50'}`}
                >
                  <option value="">Select payment method...</option>
                  {PAYMENT_METHODS.map(m => <option key={m} value={m}>{m}</option>)}
                </select>
                {errors.paymentMethod && <p className="text-red-500 text-xs mt-1">{errors.paymentMethod}</p>}
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Total Amount Paid (RWF) *</label>
                <input
                  type="number"
                  name="totalAmountPaid"
                  value={form.totalAmountPaid}
                  onChange={handleChange}
                  placeholder="0.00"
                  min="0.01"
                  step="0.01"
                  className={`w-full border rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-green-500 transition-all ${errors.totalAmountPaid ? 'border-red-400 bg-red-50' : 'border-slate-200 bg-slate-50'}`}
                />
                {errors.totalAmountPaid && <p className="text-red-500 text-xs mt-1">{errors.totalAmountPaid}</p>}
              </div>

              <div className="flex gap-2">
                <button
                  type="submit"
                  disabled={submitting}
                  className={`flex-1 ${editId ? 'bg-orange-600 hover:bg-orange-500' : 'bg-green-600 hover:bg-green-500'} disabled:opacity-60 text-white font-medium py-2.5 rounded-xl transition-all text-sm`}
                >
                  {submitting ? 'Saving...' : editId ? 'Update Sale' : 'Record Sale'}
                </button>
                {editId && (
                  <button type="button" onClick={cancelEdit} className="px-4 py-2.5 border border-slate-200 rounded-xl text-sm hover:bg-slate-50 transition-all">
                    Cancel
                  </button>
                )}
              </div>
            </form>
          </div>
        </div>

        {/* Sales List */}
        <div className="lg:col-span-2">
          <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
            {/* Filters */}
            <div className="p-5 border-b border-slate-100 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="font-semibold text-slate-800">Sales Records ({pagination.total})</h2>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
                <input
                  type="text"
                  value={search}
                  onChange={(e) => { setSearch(e.target.value); setPage(1) }}
                  placeholder="Search invoice/customer..."
                  className="border border-slate-200 rounded-xl px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-green-500"
                />
                <select
                  value={filterPayment}
                  onChange={(e) => { setFilterPayment(e.target.value); setPage(1) }}
                  className="border border-slate-200 rounded-xl px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-green-500"
                >
                  <option value="">All Payments</option>
                  {PAYMENT_METHODS.map(m => <option key={m} value={m}>{m}</option>)}
                </select>
                <input
                  type="date"
                  value={filterStart}
                  onChange={(e) => { setFilterStart(e.target.value); setPage(1) }}
                  className="border border-slate-200 rounded-xl px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-green-500"
                />
                <input
                  type="date"
                  value={filterEnd}
                  onChange={(e) => { setFilterEnd(e.target.value); setPage(1) }}
                  className="border border-slate-200 rounded-xl px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-green-500"
                />
              </div>
            </div>

            {loading ? (
              <div className="flex items-center justify-center h-48">
                <div className="w-8 h-8 border-4 border-green-500 border-t-transparent rounded-full animate-spin"></div>
              </div>
            ) : sales.length === 0 ? (
              <div className="text-center py-16 text-slate-400">
                <p className="text-4xl mb-3">🛒</p>
                <p className="font-medium">No sales found</p>
                <p className="text-sm mt-1">Record your first sale using the form</p>
              </div>
            ) : (
              <>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead className="bg-slate-50 text-slate-600">
                      <tr>
                        {['Invoice', 'Customer', 'Product', 'Date', 'Payment', 'Amount', 'Actions'].map(h => (
                          <th key={h} className="px-3 py-3 text-left font-medium text-xs uppercase tracking-wide">{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-50">
                      {sales.map(s => (
                        <tr key={s._id} className="hover:bg-slate-50 transition-colors">
                          <td className="px-3 py-3 font-medium text-green-600 text-xs">{s.invoiceNumber}</td>
                          <td className="px-3 py-3 text-slate-800 text-xs">
                            <p className="font-medium">{s.customerId?.firstName} {s.customerId?.lastName}</p>
                            <p className="text-slate-400">{s.customerId?.customerNumber}</p>
                          </td>
                          <td className="px-3 py-3 text-slate-600 text-xs max-w-[100px] truncate">{s.productId?.productName}</td>
                          <td className="px-3 py-3 text-slate-500 text-xs">{new Date(s.salesDate).toLocaleDateString()}</td>
                          <td className="px-3 py-3">
                            <span className="inline-block bg-blue-50 text-blue-700 text-xs px-2 py-0.5 rounded-full">{s.paymentMethod}</span>
                          </td>
                          <td className="px-3 py-3 font-semibold text-green-600 text-xs">{fmt(s.totalAmountPaid)}</td>
                          <td className="px-3 py-3">
                            <div className="flex gap-1">
                              <button
                                onClick={() => handleEdit(s)}
                                className="p-1.5 bg-orange-50 text-orange-600 rounded-lg hover:bg-orange-100 transition-colors text-xs"
                                title="Edit"
                              >✏️</button>
                              <button
                                onClick={() => setDeleteId(s._id)}
                                className="p-1.5 bg-red-50 text-red-600 rounded-lg hover:bg-red-100 transition-colors text-xs"
                                title="Delete"
                              >🗑️</button>
                            </div>
                          </td>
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
                      {Array.from({ length: Math.min(pagination.pages, 5) }, (_, i) => i + 1).map(p => (
                        <button key={p} onClick={() => setPage(p)} className={`px-3 py-1.5 text-xs rounded-lg ${page === p ? 'bg-green-600 text-white' : 'border border-slate-200 hover:bg-slate-50'}`}>{p}</button>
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

      {/* Delete Confirmation Modal */}
      {deleteId && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl p-6 max-w-sm w-full shadow-2xl">
            <div className="text-center">
              <div className="w-14 h-14 bg-red-100 rounded-full flex items-center justify-center text-3xl mx-auto mb-4">🗑️</div>
              <h3 className="text-lg font-bold text-slate-800 mb-2">Delete Sale</h3>
              <p className="text-slate-500 text-sm mb-6">Are you sure you want to delete this sale? This action cannot be undone.</p>
              <div className="flex gap-3">
                <button onClick={() => setDeleteId(null)} className="flex-1 py-2.5 border border-slate-200 rounded-xl text-sm hover:bg-slate-50 transition-all">Cancel</button>
                <button onClick={handleDelete} className="flex-1 py-2.5 bg-red-600 hover:bg-red-500 text-white rounded-xl text-sm font-medium transition-all">Delete</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
