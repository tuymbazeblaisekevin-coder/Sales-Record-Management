import { useState, useEffect, useCallback } from 'react'
import { toast } from 'react-toastify'
import { useAuth } from '../context/AuthContext'
import api from '../services/api'

const ROLES = ['admin', 'sales_officer', 'viewer']
const ROLE_COLORS = {
  admin:         'bg-yellow-100 text-yellow-700 border-yellow-200',
  sales_officer: 'bg-blue-100 text-blue-700 border-blue-200',
  viewer:        'bg-green-100 text-green-700 border-green-200',
}
const ROLE_LABELS = {
  admin: 'Admin', sales_officer: 'Sales Officer', viewer: 'Viewer',
}

// ── Strict name validation: ONLY letters and spaces ───────────────────────
const LETTERS_ONLY_RE = /^[A-Za-zÀ-ÖØ-öø-ÿ]+(\s[A-Za-zÀ-ÖØ-öø-ÿ]+)*$/
const USERNAME_RE     = /^[a-zA-Z0-9_]+$/

// Strip everything except letters and spaces in real time
const keepLettersOnly = (val) =>
  val.split('').filter(c => /[A-Za-zÀ-ÖØ-öø-ÿ ]/.test(c)).join('').replace(/\s{2,}/g, ' ')

const INIT_CREATE = {
  fullName: '', username: '', password: '', confirmPassword: '', role: 'sales_officer',
}

export default function UsersPage() {
  const { user: me } = useAuth()

  const [users, setUsers]     = useState([])
  const [loading, setLoading] = useState(true)
  const [modal, setModal]     = useState(null)   // null | {type:'edit'|'delete'|'resetpw'|'create', user?}
  const [saving, setSaving]   = useState(false)

  // create-user form state
  const [createForm, setCreateForm]     = useState(INIT_CREATE)
  const [createErrors, setCreateErrors] = useState({})
  const [showCreatePw, setShowCreatePw] = useState(false)

  // edit form state
  const [editForm, setEditForm]     = useState({ fullName: '', role: '', isActive: true })
  const [editErrors, setEditErrors] = useState({})

  // reset-password state
  const [newPw, setNewPw]   = useState('')
  const [pwError, setPwError] = useState('')
  const [showPw, setShowPw] = useState(false)


  /* ── fetch ────────────────────────────────────────────────────────── */
  const fetchUsers = useCallback(async () => {
    setLoading(true)
    try {
      const res = await api.get('/auth/users')
      setUsers(res.data.data)
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to load users')
    } finally { setLoading(false) }
  }, [])

  useEffect(() => { fetchUsers() }, [fetchUsers])

  /* ── open modals ──────────────────────────────────────────────────── */
  const openCreate  = () => { setCreateForm(INIT_CREATE); setCreateErrors({}); setShowCreatePw(false); setModal({ type: 'create' }) }
  const openEdit    = (u) => { setEditForm({ fullName: u.fullName || '', role: u.role, isActive: u.isActive }); setEditErrors({}); setModal({ type: 'edit', user: u }) }
  const openDelete  = (u) => setModal({ type: 'delete', user: u })
  const openResetPw = (u) => { setNewPw(''); setPwError(''); setShowPw(false); setModal({ type: 'resetpw', user: u }) }
  const closeModal  = () => setModal(null)

  /* ── validate create ──────────────────────────────────────────────── */
  const validateCreate = () => {
    const errs = {}
    const fn = createForm.fullName.trim()
    const un = createForm.username.trim()

    if (!fn) errs.fullName = 'Full name is required'
    else if (!LETTERS_ONLY_RE.test(fn)) errs.fullName = 'Full name must contain letters only — no numbers or symbols'
    else if (fn.length < 3) errs.fullName = 'Full name must be at least 3 characters'

    if (!un) errs.username = 'Username is required'
    else if (!USERNAME_RE.test(un)) errs.username = 'Only letters, numbers and underscores allowed'
    else if (un.length < 3) errs.username = 'Username must be at least 3 characters'

    if (!createForm.password) errs.password = 'Password is required'
    else if (createForm.password.length < 6) errs.password = 'Password must be at least 6 characters'

    if (!createForm.confirmPassword) errs.confirmPassword = 'Please confirm the password'
    else if (createForm.password !== createForm.confirmPassword) errs.confirmPassword = 'Passwords do not match'

    return errs
  }

  /* ── save new user ────────────────────────────────────────────────── */
  const handleCreate = async () => {
    const errs = validateCreate()
    if (Object.keys(errs).length) { setCreateErrors(errs); return }
    setSaving(true)
    try {
      await api.post('/auth/register', {
        fullName: createForm.fullName.trim(),
        username: createForm.username.trim().toLowerCase(),
        password: createForm.password,
        role:     createForm.role,
      })
      toast.success(`User "@${createForm.username.trim().toLowerCase()}" created successfully!`)
      closeModal()
      fetchUsers()
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to create user')
    } finally { setSaving(false) }
  }


  /* ── validate edit ────────────────────────────────────────────────── */
  const validateEdit = () => {
    const errs = {}
    const fn = editForm.fullName.trim()
    if (!fn) errs.fullName = 'Full name is required'
    else if (!LETTERS_ONLY_RE.test(fn)) errs.fullName = 'Full name must contain letters only — no numbers or symbols'
    else if (fn.length < 3) errs.fullName = 'Full name must be at least 3 characters'
    if (!editForm.role) errs.role = 'Role is required'
    return errs
  }

  /* ── save edit ────────────────────────────────────────────────────── */
  const handleEditSave = async () => {
    const errs = validateEdit()
    if (Object.keys(errs).length) { setEditErrors(errs); return }
    setSaving(true)
    try {
      await api.put(`/auth/users/${modal.user._id}`, {
        fullName: editForm.fullName.trim(),
        role:     editForm.role,
        isActive: editForm.isActive,
      })
      toast.success(`User "@${modal.user.username}" updated successfully!`)
      closeModal(); fetchUsers()
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update user')
    } finally { setSaving(false) }
  }

  /* ── delete ───────────────────────────────────────────────────────── */
  const handleDelete = async () => {
    setSaving(true)
    try {
      await api.delete(`/auth/users/${modal.user._id}`)
      toast.success(`User "@${modal.user.username}" deleted.`)
      closeModal(); fetchUsers()
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to delete user')
    } finally { setSaving(false) }
  }

  /* ── reset password ───────────────────────────────────────────────── */
  const handleResetPw = async () => {
    if (!newPw.trim()) { setPwError('New password is required'); return }
    if (newPw.length < 6) { setPwError('Password must be at least 6 characters'); return }
    setSaving(true)
    try {
      await api.put(`/auth/users/${modal.user._id}/reset-password`, { newPassword: newPw })
      toast.success(`Password reset for "@${modal.user.username}"!`)
      closeModal()
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to reset password')
    } finally { setSaving(false) }
  }

  /* ── quick toggle active ──────────────────────────────────────────── */
  const toggleActive = async (u) => {
    if (u._id === me?._id) { toast.warning("You cannot deactivate your own account"); return }
    try {
      await api.put(`/auth/users/${u._id}`, { isActive: !u.isActive })
      toast.success(`User ${!u.isActive ? 'activated' : 'deactivated'} successfully`)
      fetchUsers()
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update status')
    }
  }

  /* ── shared field class helper ────────────────────────────────────── */
  const fieldCls = (hasErr, ring = 'focus:ring-blue-500') =>
    `w-full border rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 transition-all bg-slate-50 ${
      hasErr ? 'border-red-400 bg-red-50 focus:ring-red-400' : `border-slate-200 ${ring}`
    }`


  /* ── render ───────────────────────────────────────────────────────── */
  return (
    <div className="space-y-6">

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">User Management</h1>
          <p className="text-slate-500 text-sm mt-1">Manage system users and their access roles</p>
        </div>
        <button
          onClick={openCreate}
          className="flex items-center gap-2 px-5 py-2.5 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-sm font-medium transition-all shadow-sm"
        >
          <span className="text-lg">+</span> Add New User
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {[
          { label: 'Total Users',    value: users.length,                                        color: 'bg-blue-600'   },
          { label: 'Admins',         value: users.filter(u => u.role === 'admin').length,         color: 'bg-yellow-600' },
          { label: 'Sales Officers', value: users.filter(u => u.role === 'sales_officer').length, color: 'bg-purple-600' },
          { label: 'Active',         value: users.filter(u => u.isActive).length,                color: 'bg-green-600'  },
        ].map(s => (
          <div key={s.label} className={`${s.color} rounded-2xl p-5 text-white`}>
            <p className="text-white/70 text-xs font-medium uppercase tracking-wide">{s.label}</p>
            <p className="text-3xl font-bold mt-1">{s.value}</p>
          </div>
        ))}
      </div>


      {/* Users Table */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
        <div className="p-5 border-b border-slate-100 flex items-center justify-between">
          <h2 className="font-semibold text-slate-800">All Users ({users.length})</h2>
          <span className="text-xs bg-yellow-50 text-yellow-700 border border-yellow-200 px-2.5 py-1 rounded-full font-medium">👑 Admin only</span>
        </div>

        {loading ? (
          <div className="flex items-center justify-center h-48">
            <div className="w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full animate-spin" />
          </div>
        ) : users.length === 0 ? (
          <div className="text-center py-16 text-slate-400">
            <p className="text-4xl mb-3">👤</p>
            <p className="font-medium">No users found</p>
            <button onClick={openCreate} className="mt-4 px-4 py-2 bg-blue-600 text-white rounded-xl text-sm">Add First User</button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 text-slate-600">
                <tr>
                  {['#','Username','Full Name','Role','Status','Created','Actions'].map(h => (
                    <th key={h} className="px-4 py-3 text-left font-medium text-xs uppercase tracking-wide">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {users.map((u, i) => (
                  <tr key={u._id} className={`hover:bg-slate-50 transition-colors ${u._id === me?._id ? 'bg-blue-50/40' : ''}`}>
                    <td className="px-4 py-3 text-slate-400 text-xs">{i + 1}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <div className="w-8 h-8 rounded-full bg-blue-600 flex items-center justify-center text-white text-xs font-bold uppercase shrink-0">
                          {u.username[0]}
                        </div>
                        <div>
                          <p className="text-sm font-medium text-slate-800">@{u.username}</p>
                          {u._id === me?._id && <p className="text-xs text-blue-500 font-medium">You</p>}
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-slate-700 text-sm">{u.fullName || <span className="text-slate-400 italic">—</span>}</td>
                    <td className="px-4 py-3">
                      <span className={`inline-block border text-xs px-2.5 py-1 rounded-full font-medium ${ROLE_COLORS[u.role] || 'bg-slate-100 text-slate-600 border-slate-200'}`}>
                        {ROLE_LABELS[u.role] || u.role}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <button
                        onClick={() => toggleActive(u)}
                        disabled={u._id === me?._id}
                        title={u._id === me?._id ? 'Cannot change own status' : `Click to ${u.isActive ? 'deactivate' : 'activate'}`}
                        className={`inline-flex items-center gap-1.5 text-xs px-2.5 py-1 rounded-full font-medium border transition-all
                          ${u.isActive ? 'bg-green-50 text-green-700 border-green-200 hover:bg-green-100' : 'bg-red-50 text-red-700 border-red-200 hover:bg-red-100'}
                          ${u._id === me?._id ? 'opacity-60 cursor-not-allowed' : 'cursor-pointer'}`}
                      >
                        <span className={`w-1.5 h-1.5 rounded-full ${u.isActive ? 'bg-green-500' : 'bg-red-500'}`} />
                        {u.isActive ? 'Active' : 'Inactive'}
                      </button>
                    </td>
                    <td className="px-4 py-3 text-slate-400 text-xs">{new Date(u.createdAt).toLocaleDateString()}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1">
                        <button onClick={() => openEdit(u)} className="p-1.5 bg-blue-50 text-blue-600 rounded-lg hover:bg-blue-100 transition-colors" title="Edit">✏️</button>
                        <button onClick={() => openResetPw(u)} className="p-1.5 bg-orange-50 text-orange-600 rounded-lg hover:bg-orange-100 transition-colors" title="Reset password">🔑</button>
                        {u._id !== me?._id && (
                          <button onClick={() => openDelete(u)} className="p-1.5 bg-red-50 text-red-600 rounded-lg hover:bg-red-100 transition-colors" title="Delete">🗑️</button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>


      {/* ── CREATE USER MODAL ─────────────────────────────────────────── */}
      {modal?.type === 'create' && (
        <ModalOverlay onClose={closeModal}>
          <div className="flex items-center gap-3 mb-5">
            <div className="w-10 h-10 bg-blue-600 rounded-xl flex items-center justify-center text-xl text-white font-bold">+</div>
            <div>
              <h3 className="font-bold text-slate-800 text-lg">Add New User</h3>
              <p className="text-slate-500 text-sm">Create a new system account</p>
            </div>
          </div>

          <div className="space-y-4">
            {/* Full Name */}
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Full Name * <span className="text-amber-600 font-normal">— letters only</span>
              </label>
              <input
                type="text"
                value={createForm.fullName}
                onChange={(e) => {
                  const clean = keepLettersOnly(e.target.value)
                  setCreateForm(f => ({ ...f, fullName: clean }))
                  setCreateErrors(er => ({ ...er, fullName: '' }))
                }}
                placeholder="e.g. Jean Pierre"
                maxLength={60}
                autoComplete="off"
                className={fieldCls(!!createErrors.fullName)}
              />
              {createErrors.fullName
                ? <p className="text-red-500 text-xs mt-1">⚠ {createErrors.fullName}</p>
                : <p className="text-slate-400 text-xs mt-1">Numbers, hyphens and symbols are automatically removed</p>
              }
            </div>

            {/* Username */}
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Username * <span className="text-slate-400 font-normal">(letters, numbers, underscore)</span>
              </label>
              <input
                type="text"
                value={createForm.username}
                onChange={(e) => {
                  setCreateForm(f => ({ ...f, username: e.target.value }))
                  setCreateErrors(er => ({ ...er, username: '' }))
                }}
                placeholder="e.g. jean_pierre"
                maxLength={30}
                autoComplete="off"
                className={fieldCls(!!createErrors.username)}
              />
              {createErrors.username && <p className="text-red-500 text-xs mt-1">⚠ {createErrors.username}</p>}
            </div>

            {/* Role */}
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Role</label>
              <select
                value={createForm.role}
                onChange={(e) => setCreateForm(f => ({ ...f, role: e.target.value }))}
                className={fieldCls(false)}
              >
                {ROLES.map(r => <option key={r} value={r}>{ROLE_LABELS[r]}</option>)}
              </select>
            </div>

            {/* Password */}
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Password * <span className="text-slate-400 font-normal">(min 6 characters)</span>
              </label>
              <div className="relative">
                <input
                  type={showCreatePw ? 'text' : 'password'}
                  value={createForm.password}
                  onChange={(e) => { setCreateForm(f => ({ ...f, password: e.target.value })); setCreateErrors(er => ({ ...er, password: '' })) }}
                  placeholder="Enter password"
                  className={fieldCls(!!createErrors.password) + ' pr-10'}
                />
                <button type="button" onClick={() => setShowCreatePw(v => !v)} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 text-base">{showCreatePw ? '🙈' : '👁️'}</button>
              </div>
              {createErrors.password && <p className="text-red-500 text-xs mt-1">⚠ {createErrors.password}</p>}
            </div>

            {/* Confirm Password */}
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Confirm Password *</label>
              <input
                type="password"
                value={createForm.confirmPassword}
                onChange={(e) => { setCreateForm(f => ({ ...f, confirmPassword: e.target.value })); setCreateErrors(er => ({ ...er, confirmPassword: '' })) }}
                placeholder="Repeat password"
                className={fieldCls(!!createErrors.confirmPassword)}
              />
              {createErrors.confirmPassword && <p className="text-red-500 text-xs mt-1">⚠ {createErrors.confirmPassword}</p>}
            </div>
          </div>

          <div className="flex gap-3 mt-6">
            <button onClick={closeModal} className="flex-1 py-2.5 border border-slate-200 rounded-xl text-sm text-slate-600 hover:bg-slate-50 transition-all">Cancel</button>
            <button onClick={handleCreate} disabled={saving} className="flex-1 py-2.5 bg-blue-600 hover:bg-blue-500 disabled:opacity-60 text-white rounded-xl text-sm font-medium transition-all">
              {saving ? 'Creating…' : 'Create User'}
            </button>
          </div>
        </ModalOverlay>
      )}


      {/* ── EDIT MODAL ─────────────────────────────────────────────────── */}
      {modal?.type === 'edit' && (
        <ModalOverlay onClose={closeModal}>
          <div className="flex items-center gap-3 mb-5">
            <div className="w-10 h-10 bg-blue-100 rounded-xl flex items-center justify-center text-xl">✏️</div>
            <div>
              <h3 className="font-bold text-slate-800 text-lg">Edit User</h3>
              <p className="text-slate-500 text-sm">@{modal.user.username}</p>
            </div>
          </div>
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Full Name * <span className="text-amber-600 font-normal">— letters only</span>
              </label>
              <input
                type="text"
                value={editForm.fullName}
                onChange={(e) => {
                  const clean = keepLettersOnly(e.target.value)
                  setEditForm(f => ({ ...f, fullName: clean }))
                  setEditErrors(er => ({ ...er, fullName: '' }))
                }}
                placeholder="Full name"
                maxLength={60}
                autoComplete="off"
                className={fieldCls(!!editErrors.fullName)}
              />
              {editErrors.fullName
                ? <p className="text-red-500 text-xs mt-1">⚠ {editErrors.fullName}</p>
                : <p className="text-slate-400 text-xs mt-1">Numbers, hyphens and symbols are automatically removed</p>
              }
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Role</label>
              <select value={editForm.role} onChange={(e) => setEditForm(f => ({ ...f, role: e.target.value }))} className={fieldCls(!!editErrors.role)}>
                {ROLES.map(r => <option key={r} value={r}>{ROLE_LABELS[r]}</option>)}
              </select>
              {editErrors.role && <p className="text-red-500 text-xs mt-1">⚠ {editErrors.role}</p>}
            </div>
            {modal.user._id !== me?._id && (
              <div className="flex items-center justify-between p-3 bg-slate-50 rounded-xl border border-slate-200">
                <div>
                  <p className="text-sm font-medium text-slate-700">Account Status</p>
                  <p className="text-xs text-slate-400 mt-0.5">{editForm.isActive ? 'User can log in' : 'User is blocked'}</p>
                </div>
                <button type="button" onClick={() => setEditForm(f => ({ ...f, isActive: !f.isActive }))}
                  className={`relative w-12 h-6 rounded-full transition-colors ${editForm.isActive ? 'bg-green-500' : 'bg-slate-300'}`}>
                  <span className={`absolute top-0.5 w-5 h-5 bg-white rounded-full shadow transition-transform ${editForm.isActive ? 'translate-x-6' : 'translate-x-0.5'}`} />
                </button>
              </div>
            )}
          </div>
          <div className="flex gap-3 mt-6">
            <button onClick={closeModal} className="flex-1 py-2.5 border border-slate-200 rounded-xl text-sm text-slate-600 hover:bg-slate-50 transition-all">Cancel</button>
            <button onClick={handleEditSave} disabled={saving} className="flex-1 py-2.5 bg-blue-600 hover:bg-blue-500 disabled:opacity-60 text-white rounded-xl text-sm font-medium transition-all">
              {saving ? 'Saving…' : 'Save Changes'}
            </button>
          </div>
        </ModalOverlay>
      )}


      {/* ── RESET PASSWORD MODAL ─────────────────────────────────────── */}
      {modal?.type === 'resetpw' && (
        <ModalOverlay onClose={closeModal}>
          <div className="flex items-center gap-3 mb-5">
            <div className="w-10 h-10 bg-orange-100 rounded-xl flex items-center justify-center text-xl">🔑</div>
            <div>
              <h3 className="font-bold text-slate-800 text-lg">Reset Password</h3>
              <p className="text-slate-500 text-sm">@{modal.user.username}</p>
            </div>
          </div>
          <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 mb-4 text-xs text-amber-700">
            ⚠ This will immediately change the user's password. Notify them afterwards.
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">New Password <span className="text-slate-400 font-normal">(min 6 chars)</span></label>
            <div className="relative">
              <input
                type={showPw ? 'text' : 'password'}
                value={newPw}
                onChange={(e) => { setNewPw(e.target.value); setPwError('') }}
                placeholder="Enter new password"
                className={fieldCls(!!pwError, 'focus:ring-orange-500') + ' pr-10'}
              />
              <button type="button" onClick={() => setShowPw(v => !v)} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 text-base">{showPw ? '🙈' : '👁️'}</button>
            </div>
            {pwError && <p className="text-red-500 text-xs mt-1">⚠ {pwError}</p>}
          </div>
          <div className="flex gap-3 mt-6">
            <button onClick={closeModal} className="flex-1 py-2.5 border border-slate-200 rounded-xl text-sm text-slate-600 hover:bg-slate-50 transition-all">Cancel</button>
            <button onClick={handleResetPw} disabled={saving} className="flex-1 py-2.5 bg-orange-600 hover:bg-orange-500 disabled:opacity-60 text-white rounded-xl text-sm font-medium transition-all">
              {saving ? 'Resetting…' : 'Reset Password'}
            </button>
          </div>
        </ModalOverlay>
      )}

      {/* ── DELETE MODAL ─────────────────────────────────────────────── */}
      {modal?.type === 'delete' && (
        <ModalOverlay onClose={closeModal}>
          <div className="text-center">
            <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center text-3xl mx-auto mb-4">🗑️</div>
            <h3 className="text-lg font-bold text-slate-800 mb-1">Delete User</h3>
            <p className="text-slate-500 text-sm mb-1">Are you sure you want to delete</p>
            <p className="font-bold text-slate-800 mb-2 text-lg">@{modal.user.username}</p>
            <p className="text-xs text-red-500 mb-6">⚠ This action is permanent and cannot be undone.</p>
            <div className="flex gap-3">
              <button onClick={closeModal} className="flex-1 py-2.5 border border-slate-200 rounded-xl text-sm hover:bg-slate-50 transition-all">Cancel</button>
              <button onClick={handleDelete} disabled={saving} className="flex-1 py-2.5 bg-red-600 hover:bg-red-500 disabled:opacity-60 text-white rounded-xl text-sm font-medium transition-all">
                {saving ? 'Deleting…' : 'Delete User'}
              </button>
            </div>
          </div>
        </ModalOverlay>
      )}

    </div>
  )
}

/* ── Reusable modal wrapper ──────────────────────────────────────────────── */
function ModalOverlay({ children, onClose }) {
  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" onClick={onClose}>
      <div className="bg-white rounded-2xl p-6 w-full max-w-md shadow-2xl" onClick={e => e.stopPropagation()}>
        {children}
      </div>
    </div>
  )
}
