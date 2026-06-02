import { useState } from 'react'
import { toast } from 'react-toastify'
import { useAuth } from '../context/AuthContext'
import api from '../services/api'

const SECURITY_QUESTIONS = [
  "What was the name of your first pet?",
  "What is your mother's maiden name?",
  "What city were you born in?",
  "What was the name of your primary school?",
  "What was your childhood nickname?",
  "What is the name of your favorite childhood friend?",
  "What street did you grow up on?",
]

export default function SettingsPage() {
  const { user, refreshUser } = useAuth()

  // Security question form
  const [sqForm, setSqForm] = useState({ securityQuestion: '', securityAnswer: '', confirmAnswer: '' })
  const [sqErrors, setSqErrors] = useState({})
  const [sqLoading, setSqLoading] = useState(false)

  // Change password form
  const [cpForm, setCpForm] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' })
  const [cpErrors, setCpErrors] = useState({})
  const [cpLoading, setCpLoading] = useState(false)
  const [showCp, setShowCp] = useState(false)

  // --- Security Question ---
  const handleSqChange = (e) => {
    setSqForm({ ...sqForm, [e.target.name]: e.target.value })
    setSqErrors({ ...sqErrors, [e.target.name]: '' })
  }

  const validateSq = () => {
    const errs = {}
    if (!sqForm.securityQuestion) errs.securityQuestion = 'Please select a security question'
    if (!sqForm.securityAnswer.trim()) errs.securityAnswer = 'Security answer is required'
    else if (sqForm.securityAnswer.trim().length < 2) errs.securityAnswer = 'Answer must be at least 2 characters'
    if (!sqForm.confirmAnswer.trim()) errs.confirmAnswer = 'Please confirm your answer'
    else if (sqForm.securityAnswer.trim().toLowerCase() !== sqForm.confirmAnswer.trim().toLowerCase()) {
      errs.confirmAnswer = 'Answers do not match'
    }
    return errs
  }

  const handleSqSubmit = async (e) => {
    e.preventDefault()
    const errs = validateSq()
    if (Object.keys(errs).length > 0) { setSqErrors(errs); return }
    setSqLoading(true)
    try {
      await api.put('/auth/security-question', {
        securityQuestion: sqForm.securityQuestion,
        securityAnswer: sqForm.securityAnswer.trim(),
      })
      toast.success('Security question updated successfully!')
      setSqForm({ securityQuestion: '', securityAnswer: '', confirmAnswer: '' })
      await refreshUser()
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update security question')
    } finally {
      setSqLoading(false)
    }
  }

  // --- Change Password ---
  const handleCpChange = (e) => {
    setCpForm({ ...cpForm, [e.target.name]: e.target.value })
    setCpErrors({ ...cpErrors, [e.target.name]: '' })
  }

  const validateCp = () => {
    const errs = {}
    if (!cpForm.currentPassword) errs.currentPassword = 'Current password is required'
    if (!cpForm.newPassword) errs.newPassword = 'New password is required'
    else if (cpForm.newPassword.length < 6) errs.newPassword = 'New password must be at least 6 characters'
    if (!cpForm.confirmPassword) errs.confirmPassword = 'Please confirm your new password'
    else if (cpForm.newPassword !== cpForm.confirmPassword) errs.confirmPassword = 'Passwords do not match'
    if (cpForm.currentPassword === cpForm.newPassword) errs.newPassword = 'New password must differ from current password'
    return errs
  }

  const handleCpSubmit = async (e) => {
    e.preventDefault()
    const errs = validateCp()
    if (Object.keys(errs).length > 0) { setCpErrors(errs); return }
    setCpLoading(true)
    try {
      await api.put('/auth/change-password', {
        currentPassword: cpForm.currentPassword,
        newPassword: cpForm.newPassword,
      })
      toast.success('Password changed successfully!')
      setCpForm({ currentPassword: '', newPassword: '', confirmPassword: '' })
    } catch (err) {
      const msg = err.response?.data?.message || 'Failed to change password'
      if (msg.toLowerCase().includes('current')) {
        setCpErrors({ currentPassword: msg })
      } else {
        toast.error(msg)
      }
    } finally {
      setCpLoading(false)
    }
  }

  const fieldClass = (hasErr) =>
    `w-full border rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 transition-all bg-slate-50 ${hasErr ? 'border-red-400 focus:ring-red-400 bg-red-50' : 'border-slate-200 focus:ring-blue-500 focus:border-blue-500'}`

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h1 className="text-2xl font-bold text-slate-800">Account Settings</h1>
        <p className="text-slate-500 text-sm mt-1">Manage your security settings</p>
      </div>

      {/* Profile info */}
      <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-100">
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 bg-blue-600 rounded-2xl flex items-center justify-center text-2xl font-bold text-white uppercase">
            {user?.username?.[0]}
          </div>
          <div>
            <h2 className="text-xl font-bold text-slate-800">{user?.fullName || user?.username}</h2>
            <p className="text-slate-500 text-sm">@{user?.username}</p>
            <span className="inline-block mt-1 bg-blue-100 text-blue-700 text-xs px-2.5 py-0.5 rounded-full capitalize">
              {user?.role?.replace('_', ' ')}
            </span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Security Question Card */}
        <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-100">
          <div className="flex items-center gap-3 mb-5">
            <div className="w-10 h-10 bg-orange-100 rounded-xl flex items-center justify-center text-xl">🔐</div>
            <div>
              <h3 className="font-semibold text-slate-800">Security Question</h3>
              <p className="text-slate-500 text-xs">Used for password recovery</p>
            </div>
          </div>

          <form onSubmit={handleSqSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Select Question</label>
              <select
                name="securityQuestion"
                value={sqForm.securityQuestion}
                onChange={handleSqChange}
                className={fieldClass(!!sqErrors.securityQuestion)}
              >
                <option value="">Choose a security question...</option>
                {SECURITY_QUESTIONS.map(q => <option key={q} value={q}>{q}</option>)}
              </select>
              {sqErrors.securityQuestion && <p className="text-red-500 text-xs mt-1">⚠ {sqErrors.securityQuestion}</p>}
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Your Answer</label>
              <input
                type="text"
                name="securityAnswer"
                value={sqForm.securityAnswer}
                onChange={handleSqChange}
                placeholder="Enter your answer"
                className={fieldClass(!!sqErrors.securityAnswer)}
              />
              {sqErrors.securityAnswer && <p className="text-red-500 text-xs mt-1">⚠ {sqErrors.securityAnswer}</p>}
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Confirm Answer</label>
              <input
                type="text"
                name="confirmAnswer"
                value={sqForm.confirmAnswer}
                onChange={handleSqChange}
                placeholder="Repeat your answer"
                className={fieldClass(!!sqErrors.confirmAnswer)}
              />
              {sqErrors.confirmAnswer && <p className="text-red-500 text-xs mt-1">⚠ {sqErrors.confirmAnswer}</p>}
            </div>

            <button
              type="submit"
              disabled={sqLoading}
              className="w-full bg-orange-600 hover:bg-orange-500 disabled:opacity-60 text-white font-medium py-2.5 rounded-xl transition-all text-sm"
            >
              {sqLoading ? 'Saving...' : 'Save Security Question'}
            </button>
          </form>
        </div>

        {/* Change Password Card */}
        <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-100">
          <div className="flex items-center gap-3 mb-5">
            <div className="w-10 h-10 bg-blue-100 rounded-xl flex items-center justify-center text-xl">🔒</div>
            <div>
              <h3 className="font-semibold text-slate-800">Change Password</h3>
              <p className="text-slate-500 text-xs">Update your login password</p>
            </div>
          </div>

          <form onSubmit={handleCpSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Current Password</label>
              <div className="relative">
                <input
                  type={showCp ? 'text' : 'password'}
                  name="currentPassword"
                  value={cpForm.currentPassword}
                  onChange={handleCpChange}
                  placeholder="Your current password"
                  className={fieldClass(!!cpErrors.currentPassword) + ' pr-10'}
                />
                <button type="button" onClick={() => setShowCp(!showCp)} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 text-base">
                  {showCp ? '🙈' : '👁️'}
                </button>
              </div>
              {cpErrors.currentPassword && <p className="text-red-500 text-xs mt-1">⚠ {cpErrors.currentPassword}</p>}
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">New Password <span className="text-slate-400">(min 6 chars)</span></label>
              <input
                type="password"
                name="newPassword"
                value={cpForm.newPassword}
                onChange={handleCpChange}
                placeholder="Enter new password"
                className={fieldClass(!!cpErrors.newPassword)}
              />
              {cpErrors.newPassword && <p className="text-red-500 text-xs mt-1">⚠ {cpErrors.newPassword}</p>}
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Confirm New Password</label>
              <input
                type="password"
                name="confirmPassword"
                value={cpForm.confirmPassword}
                onChange={handleCpChange}
                placeholder="Repeat new password"
                className={fieldClass(!!cpErrors.confirmPassword)}
              />
              {cpErrors.confirmPassword && <p className="text-red-500 text-xs mt-1">⚠ {cpErrors.confirmPassword}</p>}
            </div>

            <button
              type="submit"
              disabled={cpLoading}
              className="w-full bg-blue-600 hover:bg-blue-500 disabled:opacity-60 text-white font-medium py-2.5 rounded-xl transition-all text-sm"
            >
              {cpLoading ? 'Changing...' : 'Change Password'}
            </button>
          </form>
        </div>
      </div>
    </div>
  )
}
