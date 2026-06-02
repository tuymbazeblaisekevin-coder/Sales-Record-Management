import { useState, useEffect, useCallback } from 'react'
import { toast } from 'react-toastify'
import api from '../services/api'

const initialForm = { customerNumber: '', firstName: '', lastName: '', telephone: '', address: '' }

// ── Strict "letters only" for names ────────────────────────────────────────
// ONLY letters (a-z, A-Z, accented chars) and a single space between words.
// NO hyphens, NO digits, NO apostrophes, NO dashes, NO symbols at all.
const LETTERS_ONLY_RE = /^[A-Za-zÀ-ÖØ-öø-ÿ]+(\s[A-Za-zÀ-ÖØ-öø-ÿ]+)*$/

// Real-time filter: keep ONLY letters and spaces (strip everything else instantly)
const keepLettersOnly = (val) =>
  val
    .split('')
    .filter(c => /[A-Za-zÀ-ÖØ-öø-ÿ ]/.test(c))   // letters + space ONLY
    .join('')
    .replace(/\s{2,}/g, ' ')                        // collapse multiple spaces to one

// Customer number: letters, digits, hyphens only (e.g. CUST-001)
const CUST_NUM_RE = /^[A-Za-z0-9-]+$/
// Phone: +, digits, spaces, dashes, parentheses
const PHONE_RE = /^\+?[\d\s\-(). ]{7,20}$/

export default function CustomersPage() {
  const [customers, setCustomers]   = useState([])
  const [loading, setLoading]       = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [form, setForm]     = useState(initialForm)
  const [errors, setErrors] = useState({})
  const [search, setSearch] = useState('')
  const [page, setPage]     = useState(1)
  const [pagination, setPagination] = useState({ total: 0, pages: 1 })
  const LIMIT = 8

  /* ── fetch ─────────────────────────────────────────────────────────── */
  const fetchCustomers = useCallback(async () => {
    setLoading(true)
    try {
      const res = await api.get('/customers', { params: { search, page, limit: LIMIT } })
      setCustomers(res.data.data)
      setPagination({ total: res.data.total, pages: res.data.pages })
    } catch { toast.error('Failed to load customers') }
    finally   { setLoading(false) }
  }, [search, page])

  useEffect(() => { fetchCustomers() }, [fetchCustomers])

  /* ── onChange ──────────────────────────────────────────────────────── */
  const handleChange = (e) => {
    setForm(f => ({ ...f, [e.target.name]: e.target.value }))
    setErrors(er => ({ ...er, [e.target.name]: '' }))
  }

  // Name fields: strip EVERYTHING except letters and spaces as the user types
  const handleNameChange = (e) => {
    const clean = keepLettersOnly(e.target.value)
    setForm(f => ({ ...f, [e.target.name]: clean }))
    setErrors(er => ({ ...er, [e.target.name]: '' }))
  }

  /* ── validation ────────────────────────────────────────────────────── */
  const validate = () => {
    const errs = {}
    const fn = form.firstName.trim()
    const ln = form.lastName.trim()
    const cn = form.customerNumber.trim()
    const tel = form.telephone.trim()

    if (!cn) {
      errs.customerNumber = 'Customer number is required'
    } else if (!CUST_NUM_RE.test(cn)) {
      errs.customerNumber = 'Only letters, digits and hyphens (e.g. CUST-001)'
    }

    if (!fn) {
      errs.firstName = 'First name is required'
    } else if (!LETTERS_ONLY_RE.test(fn)) {
      errs.firstName = 'First name must contain letters only — no numbers, hyphens or symbols'
    } else if (fn.length < 2) {
      errs.firstName = 'First name must be at least 2 characters'
    }

    if (!ln) {
      errs.lastName = 'Last name is required'
    } else if (!LETTERS_ONLY_RE.test(ln)) {
      errs.lastName = 'Last name must contain letters only — no numbers, hyphens or symbols'
    } else if (ln.length < 2) {
      errs.lastName = 'Last name must be at least 2 characters'
    }

    if (!tel) {
      errs.telephone = 'Telephone is required'
    } else if (!PHONE_RE.test(tel)) {
      errs.telephone = 'Enter a valid phone number (e.g. +250788000000)'
    }

    if (form.address.trim() && form.address.trim().length < 3) {
      errs.address = 'Address must be at least 3 characters'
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
      await api.post('/customers', {
        customerNumber: form.customerNumber.trim().toUpperCase(),
        firstName:      form.firstName.trim(),
        lastName:       form.lastName.trim(),
        telephone:      form.telephone.trim(),
        address:        form.address.trim(),
      })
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

  const cls = (field) =>
    `w-full border rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all ${
      errors[field] ? 'border-red-400 bg-red-50' : 'border-slate-200 bg-slate-50'
    }`

  /* ── render ────────────────────────────────────────────────────────── */
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-800">Customers</h1>
        <p className="text-slate-500 text-sm mt-1">Manage customer records</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

        {/* ── Add Customer Form ── */}
        <div className="lg:col-span-1">
          <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-100">
            <h2 className="font-semibold text-slate-800 mb-5 flex items-center gap-2">
              <span className="w-7 h-7 bg-blue-100 text-blue-600 rounded-lg flex items-center justify-center text-sm font-bold">+</span>
              Add Customer
            </h2>

            <form onSubmit={handleSubmit} className="space-y-4">

              {/* Customer Number */}
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Customer Number *
                  <span className="ml-1 text-slate-400 font-normal">(e.g. CUST-001)</span>
                </label>
                <input
                  type="text"
                  name="customerNumber"
                  value={form.customerNumber}
                  onChange={handleChange}
                  placeholder="CUST-001"
                  maxLength={20}
                  className={cls('customerNumber')}
                />
                {errors.customerNumber && (
                  <p className="text-red-500 text-xs mt-1 flex items-center gap-1">
                    <span>⚠</span>{errors.customerNumber}
                  </p>
                )}
              </div>

              {/* First Name */}
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  First Name *
                  <span className="ml-1 text-amber-600 font-normal">— letters only</span>
                </label>
                <input
                  type="text"
                  name="firstName"
                  value={form.firstName}
                  onChange={handleNameChange}
                  placeholder="e.g. Jean"
                  maxLength={50}
                  autoComplete="off"
                  className={cls('firstName')}
                />
                {errors.firstName ? (
                  <p className="text-red-500 text-xs mt-1 flex items-center gap-1">
                    <span>⚠</span>{errors.firstName}
                  </p>
                ) : (
                  <p className="text-xs mt-1 text-slate-400">
                    Numbers, hyphens and symbols are automatically removed
                  </p>
                )}
              </div>

              {/* Last Name */}
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Last Name *
                  <span className="ml-1 text-amber-600 font-normal">— letters only</span>
                </label>
                <input
                  type="text"
                  name="lastName"
                  value={form.lastName}
                  onChange={handleNameChange}
                  placeholder="e.g. Habimana"
                  maxLength={50}
                  autoComplete="off"
                  className={cls('lastName')}
                />
                {errors.lastName ? (
                  <p className="text-red-500 text-xs mt-1 flex items-center gap-1">
                    <span>⚠</span>{errors.lastName}
                  </p>
                ) : (
                  <p className="text-xs mt-1 text-slate-400">
                    
                  </p>
                )}
              </div>

              {/* Telephone */}
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Telephone *
                  <span className="ml-1 text-slate-400 font-normal">(e.g. +250788000000)</span>
                </label>
                <input
                  type="text"
                  name="telephone"
                  value={form.telephone}
                  onChange={handleChange}
                  placeholder="+250788000000"
                  maxLength={20}
                  className={cls('telephone')}
                />
                {errors.telephone && (
                  <p className="text-red-500 text-xs mt-1 flex items-center gap-1">
                    <span>⚠</span>{errors.telephone}
                  </p>
                )}
              </div>

              {/* Address */}
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Address
                  <span className="ml-1 text-slate-400 font-normal">(optional)</span>
                </label>
                <input
                  type="text"
                  name="address"
                  value={form.address}
                  onChange={handleChange}
                  placeholder="e.g. Huye District, Rwanda"
                  maxLength={100}
                  className={cls('address')}
                />
                {errors.address && (
                  <p className="text-red-500 text-xs mt-1 flex items-center gap-1">
                    <span>⚠</span>{errors.address}
                  </p>
                )}
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full bg-blue-600 hover:bg-blue-500 disabled:opacity-60 text-white font-medium py-2.5 rounded-xl transition-all text-sm"
              >
                {submitting ? 'Adding…' : 'Add Customer'}
              </button>
            </form>
          </div>
        </div>

        {/* ── Customer List ── */}
        <div className="lg:col-span-2">
          <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
            <div className="p-5 border-b border-slate-100 flex flex-col sm:flex-row gap-3 items-start sm:items-center justify-between">
              <h2 className="font-semibold text-slate-800">Customer Records ({pagination.total})</h2>
              <input
                type="text"
                value={search}
                onChange={(e) => { setSearch(e.target.value); setPage(1) }}
                placeholder="Search by name or number…"
                className="border border-slate-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 w-full sm:w-56"
              />
            </div>

            {loading ? (
              <div className="flex items-center justify-center h-48">
                <div className="w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full animate-spin" />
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
                        {['#', 'Cust. No.', 'Name', 'Telephone', 'Address', 'Date'].map(h => (
                          <th key={h} className="px-4 py-3 text-left font-medium text-xs uppercase tracking-wide">{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-50">
                      {customers.map((c, i) => (
                        <tr key={c._id} className="hover:bg-slate-50 transition-colors">
                          <td className="px-4 py-3 text-slate-400 text-xs">{(page - 1) * LIMIT + i + 1}</td>
                          <td className="px-4 py-3 font-medium text-blue-600 text-xs">{c.customerNumber}</td>
                          <td className="px-4 py-3 font-medium text-slate-800 text-xs">{c.firstName} {c.lastName}</td>
                          <td className="px-4 py-3 text-slate-600 text-xs">{c.telephone}</td>
                          <td className="px-4 py-3 text-slate-500 text-xs max-w-[120px] truncate">{c.address || '—'}</td>
                          <td className="px-4 py-3 text-slate-400 text-xs">{new Date(c.createdAt).toLocaleDateString()}</td>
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
                    <div className="flex gap-2 flex-wrap">
                      <button
                        onClick={() => setPage(p => Math.max(1, p - 1))}
                        disabled={page === 1}
                        className="px-3 py-1.5 text-xs border border-slate-200 rounded-lg disabled:opacity-40 hover:bg-slate-50"
                      >← Prev</button>
                      {Array.from({ length: pagination.pages }, (_, i) => i + 1).map(p => (
                        <button
                          key={p}
                          onClick={() => setPage(p)}
                          className={`px-3 py-1.5 text-xs rounded-lg ${page === p ? 'bg-blue-600 text-white' : 'border border-slate-200 hover:bg-slate-50'}`}
                        >{p}</button>
                      ))}
                      <button
                        onClick={() => setPage(p => Math.min(pagination.pages, p + 1))}
                        disabled={page === pagination.pages}
                        className="px-3 py-1.5 text-xs border border-slate-200 rounded-lg disabled:opacity-40 hover:bg-slate-50"
                      >Next →</button>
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
