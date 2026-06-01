import { useState, useEffect, useCallback } from 'react'
import { toast } from 'react-toastify'
import api from '../services/api'

const initialForm = { customerNumber: '', firstName: '', lastName: '', telephone: '', address: '' }

export default function CustomersPage() {
  const [customers, setCustomers] = useState([])
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [form, setForm] = useState(initialForm)
  const [errors, setErrors] = useState({})
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [pagination, setPagination] = useState({ total: 0, pages: 1 })
  const LIMIT = 8

  const fetchCustomers = useCallback(async () => {
    setLoading(true)
    try {
      const res = await api.get('/customers', { params: { search, page, limit: LIMIT } })
      setCustomers(res.data.data)
      setPagination({ total: res.data.total, pages: res.data.pages })
    } catch (err) {
      toast.error('Failed to load customers')
    } finally {
      setLoading(false)
    }
  }, [search, page])

  useEffect(() => { fetchCustomers() }, [fetchCustomers])

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value })
    setErrors({ ...errors, [e.target.name]: '' })
  }

  const validate = () => {
    const errs = {}
    if (!form.customerNumber.trim()) errs.customerNumber = 'Customer number is required'
    if (!form.firstName.trim()) errs.firstName = 'First name is required'
    if (!form.lastName.trim()) errs.lastName = 'Last name is required'
    if (!form.telephone.trim()) errs.telephone = 'Telephone is required'
    return errs
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    const errs = validate()
    if (Object.keys(errs).length > 0) { setErrors(errs); return }
    setSubmitting(true)
    try {
      await api.post('/customers', form)
      toast.success('Customer added successfully!')
      setForm(initialForm)
      setPage(1)
      fetchCustomers()
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to add customer')
    } finally {
      setSubmitting(false)
    }
  }

  const handleSearch = (e) => {
    setSearch(e.target.value)
    setPage(1)
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-800">Customers</h1>
        <p className="text-slate-500 text-sm mt-1">Manage customer records</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Add Customer Form */}
        <div className="lg:col-span-1">
          <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-100">
            <h2 className="font-semibold text-slate-800 mb-5 flex items-center gap-2">
              <span className="w-7 h-7 bg-blue-100 text-blue-600 rounded-lg flex items-center justify-center text-sm">+</span>
              Add Customer
            </h2>
            <form onSubmit={handleSubmit} className="space-y-4">
              {[
                { name: 'customerNumber', label: 'Customer Number *', placeholder: 'e.g. CUST-001' },
                { name: 'firstName', label: 'First Name *', placeholder: 'First name' },
                { name: 'lastName', label: 'Last Name *', placeholder: 'Last name' },
                { name: 'telephone', label: 'Telephone *', placeholder: 'e.g. +250788000000' },
                { name: 'address', label: 'Address', placeholder: 'Address (optional)' },
              ].map(({ name, label, placeholder }) => (
                <div key={name}>
                  <label className="block text-xs font-medium text-slate-600 mb-1">{label}</label>
                  <input
                    type="text"
                    name={name}
                    value={form[name]}
                    onChange={handleChange}
                    placeholder={placeholder}
                    className={`w-full border rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all ${errors[name] ? 'border-red-400 bg-red-50' : 'border-slate-200 bg-slate-50'}`}
                  />
                  {errors[name] && <p className="text-red-500 text-xs mt-1">{errors[name]}</p>}
                </div>
              ))}
              <button
                type="submit"
                disabled={submitting}
                className="w-full bg-blue-600 hover:bg-blue-500 disabled:opacity-60 text-white font-medium py-2.5 rounded-xl transition-all text-sm"
              >
                {submitting ? 'Adding...' : 'Add Customer'}
              </button>
            </form>
          </div>
        </div>

        {/* Customer List */}
        <div className="lg:col-span-2">
          <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
            <div className="p-5 border-b border-slate-100 flex flex-col sm:flex-row gap-3 items-start sm:items-center justify-between">
              <h2 className="font-semibold text-slate-800">Customer Records ({pagination.total})</h2>
              <input
                type="text"
                value={search}
                onChange={handleSearch}
                placeholder="Search customers..."
                className="border border-slate-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 w-full sm:w-56"
              />
            </div>

            {loading ? (
              <div className="flex items-center justify-center h-48">
                <div className="w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
              </div>
            ) : customers.length === 0 ? (
              <div className="text-center py-16 text-slate-400">
                <p className="text-4xl mb-3">👥</p>
                <p className="font-medium">No customers found</p>
                <p className="text-sm mt-1">Add your first customer using the form</p>
              </div>
            ) : (
              <>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead className="bg-slate-50 text-slate-600">
                      <tr>
                        {['#', 'Cust. No.', 'Name', 'Telephone', 'Address', 'Date'].map((h) => (
                          <th key={h} className="px-4 py-3 text-left font-medium text-xs uppercase tracking-wide">{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-50">
                      {customers.map((c, i) => (
                        <tr key={c._id} className="hover:bg-slate-50 transition-colors">
                          <td className="px-4 py-3 text-slate-400">{(page - 1) * LIMIT + i + 1}</td>
                          <td className="px-4 py-3 font-medium text-blue-600">{c.customerNumber}</td>
                          <td className="px-4 py-3 font-medium text-slate-800">{c.firstName} {c.lastName}</td>
                          <td className="px-4 py-3 text-slate-600">{c.telephone}</td>
                          <td className="px-4 py-3 text-slate-500 max-w-[120px] truncate">{c.address || '—'}</td>
                          <td className="px-4 py-3 text-slate-400 text-xs">{new Date(c.createdAt).toLocaleDateString()}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Pagination */}
                {pagination.pages > 1 && (
                  <div className="flex items-center justify-between px-5 py-4 border-t border-slate-100">
                    <p className="text-xs text-slate-500">
                      Page {page} of {pagination.pages} ({pagination.total} total)
                    </p>
                    <div className="flex gap-2">
                      <button
                        onClick={() => setPage(p => Math.max(1, p - 1))}
                        disabled={page === 1}
                        className="px-3 py-1.5 text-xs border border-slate-200 rounded-lg disabled:opacity-40 hover:bg-slate-50 transition-colors"
                      >
                        ← Prev
                      </button>
                      {Array.from({ length: pagination.pages }, (_, i) => i + 1).map(p => (
                        <button
                          key={p}
                          onClick={() => setPage(p)}
                          className={`px-3 py-1.5 text-xs rounded-lg transition-colors ${page === p ? 'bg-blue-600 text-white' : 'border border-slate-200 hover:bg-slate-50'}`}
                        >
                          {p}
                        </button>
                      ))}
                      <button
                        onClick={() => setPage(p => Math.min(pagination.pages, p + 1))}
                        disabled={page === pagination.pages}
                        className="px-3 py-1.5 text-xs border border-slate-200 rounded-lg disabled:opacity-40 hover:bg-slate-50 transition-colors"
                      >
                        Next →
                      </button>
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
