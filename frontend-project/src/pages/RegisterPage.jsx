import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

// Only letters, spaces, hyphens allowed for names
const nameRegex = /^[A-Za-zÀ-ÖØ-öø-ÿ\s'-]+$/

const SECURITY_QUESTIONS = [
  "What was the name of your first pet?",
  "What is your mother's maiden name?",
  "What city were you born in?",
  "What was the name of your primary school?",
  "What was your childhood nickname?",
  "What is the name of your favorite childhood friend?",
  "What street did you grow up on?",
]

export default function RegisterPage() {
  const { register } = useAuth()
  const navigate = useNavigate()
  const [form, setForm] = useState({
    username: '', password: '', confirmPassword: '',
    fullName: '', role: 'sales_officer',
    securityQuestion: '', securityAnswer: ''
  })
  const [loading, setLoading] = useState(false)
  const [showPass, setShowPass] = useState(false)
  const [errors, setErrors] = useState({})

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value })
    setErrors({ ...errors, [e.target.name]: '' })
  }

  const validate = () => {
    const errs = {}

    if (!form.fullName.trim()) {
      errs.fullName = 'Full name is required'
    } else if (!nameRegex.test(form.fullName.trim())) {
      errs.fullName = 'Full name must contain letters only (no numbers or special characters)'
    } else if (form.fullName.trim().length < 3) {
      errs.fullName = 'Full name must be at least 3 characters'
    }

    if (!form.username.trim()) {
      errs.username = 'Username is required'
    } else if (form.username.length < 3) {
      errs.username = 'Username must be at least 3 characters'
    } else if (!/^[a-zA-Z0-9_]+$/.test(form.username)) {
      errs.username = 'Username can only contain letters, numbers and underscores'
    }

    if (!form.password) {
      errs.password = 'Password is required'
    } else if (form.password.length < 6) {
      errs.password = 'Password must be at least 6 characters'
    }

    if (!form.confirmPassword) {
      errs.confirmPassword = 'Please confirm your password'
    } else if (form.password !== form.confirmPassword) {
      errs.confirmPassword = 'Passwords do not match'
    }

    if (!form.securityQuestion) {
      errs.securityQuestion = 'Please select a security question'
    }

    if (!form.securityAnswer.trim()) {
      errs.securityAnswer = 'Security answer is required'
    } else if (form.securityAnswer.trim().length < 2) {
      errs.securityAnswer = 'Security answer must be at least 2 characters'
    }

    return errs
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    const errs = validate()
    if (Object.keys(errs).length > 0) { setErrors(errs); return }
    setLoading(true)
    const result = await register({
      username: form.username.trim(),
      password: form.password,
      fullName: form.fullName.trim(),
      role: form.role,
      securityQuestion: form.securityQuestion,
      securityAnswer: form.securityAnswer.trim(),
    })
    setLoading(false)
    if (result.success) {
      // Redirect to LOGIN — not dashboard
      navigate('/login', { state: { registered: true } })
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-blue-950 to-slate-900 flex items-center justify-center p-4">
      <div className="w-full max-w-lg">
        <div className="bg-white/5 backdrop-blur border border-white/10 rounded-3xl p-8 shadow-2xl">
          <div className="text-center mb-6">
            <div className="w-16 h-16 bg-blue-600 rounded-2xl flex items-center justify-center text-3xl font-bold text-white mx-auto mb-4">S</div>
            <h1 className="text-2xl font-bold text-white">Create Account</h1>
            <p className="text-slate-400 text-sm mt-1">Join SRMS — SalesPro Ltd</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Full Name */}
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-1.5">
                Full Name <span className="text-slate-500 text-xs">(letters only)</span>
              </label>
              <input
                type="text"
                name="fullName"
                value={form.fullName}
                onChange={handleChange}
                placeholder="e.g. Jean Pierre Habimana"
                className={`w-full bg-white/10 border rounded-xl px-4 py-3 text-white placeholder-slate-500 focus:outline-none focus:ring-1 transition-all ${errors.fullName ? 'border-red-400 focus:ring-red-400' : 'border-white/20 focus:border-blue-500 focus:ring-blue-500'}`}
              />
              {errors.fullName && <p className="text-red-400 text-xs mt-1">⚠ {errors.fullName}</p>}
            </div>

            {/* Username */}
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-1.5">
                Username <span className="text-slate-500 text-xs">(letters, numbers, underscore)</span>
              </label>
              <input
                type="text"
                name="username"
                value={form.username}
                onChange={handleChange}
                placeholder="e.g. jean_pierre"
                className={`w-full bg-white/10 border rounded-xl px-4 py-3 text-white placeholder-slate-500 focus:outline-none focus:ring-1 transition-all ${errors.username ? 'border-red-400 focus:ring-red-400' : 'border-white/20 focus:border-blue-500 focus:ring-blue-500'}`}
              />
              {errors.username && <p className="text-red-400 text-xs mt-1">⚠ {errors.username}</p>}
            </div>

            {/* Role */}
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-1.5">Role</label>
              <select
                name="role"
                value={form.role}
                onChange={handleChange}
                className="w-full bg-slate-800 border border-white/20 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all"
              >
                <option value="sales_officer">Sales Officer</option>
                <option value="admin">Admin</option>
                <option value="viewer">Viewer</option>
              </select>
            </div>

            {/* Password */}
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-1.5">
                Password <span className="text-slate-500 text-xs">(min 6 characters)</span>
              </label>
              <div className="relative">
                <input
                  type={showPass ? 'text' : 'password'}
                  name="password"
                  value={form.password}
                  onChange={handleChange}
                  placeholder="Create a strong password"
                  className={`w-full bg-white/10 border rounded-xl px-4 py-3 pr-12 text-white placeholder-slate-500 focus:outline-none focus:ring-1 transition-all ${errors.password ? 'border-red-400 focus:ring-red-400' : 'border-white/20 focus:border-blue-500 focus:ring-blue-500'}`}
                />
                <button type="button" onClick={() => setShowPass(!showPass)} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white text-lg">
                  {showPass ? '🙈' : '👁️'}
                </button>
              </div>
              {errors.password && <p className="text-red-400 text-xs mt-1">⚠ {errors.password}</p>}
            </div>

            {/* Confirm Password */}
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-1.5">Confirm Password</label>
              <input
                type="password"
                name="confirmPassword"
                value={form.confirmPassword}
                onChange={handleChange}
                placeholder="Repeat your password"
                className={`w-full bg-white/10 border rounded-xl px-4 py-3 text-white placeholder-slate-500 focus:outline-none focus:ring-1 transition-all ${errors.confirmPassword ? 'border-red-400 focus:ring-red-400' : 'border-white/20 focus:border-blue-500 focus:ring-blue-500'}`}
              />
              {errors.confirmPassword && <p className="text-red-400 text-xs mt-1">⚠ {errors.confirmPassword}</p>}
            </div>

            {/* Divider */}
            <div className="border-t border-white/10 pt-4">
              <p className="text-slate-400 text-xs mb-3 flex items-center gap-2">
                <span>🔐</span> Security Question — used for password recovery
              </p>

              {/* Security Question */}
              <div className="mb-3">
                <label className="block text-sm font-medium text-slate-300 mb-1.5">Security Question</label>
                <select
                  name="securityQuestion"
                  value={form.securityQuestion}
                  onChange={handleChange}
                  className={`w-full bg-slate-800 border rounded-xl px-4 py-3 text-white focus:outline-none focus:ring-1 transition-all ${errors.securityQuestion ? 'border-red-400 focus:ring-red-400' : 'border-white/20 focus:border-blue-500 focus:ring-blue-500'}`}
                >
                  <option value="">Select a security question...</option>
                  {SECURITY_QUESTIONS.map(q => <option key={q} value={q}>{q}</option>)}
                </select>
                {errors.securityQuestion && <p className="text-red-400 text-xs mt-1">⚠ {errors.securityQuestion}</p>}
              </div>

              {/* Security Answer */}
              <div>
                <label className="block text-sm font-medium text-slate-300 mb-1.5">
                  Security Answer <span className="text-slate-500 text-xs">(remember this exactly)</span>
                </label>
                <input
                  type="text"
                  name="securityAnswer"
                  value={form.securityAnswer}
                  onChange={handleChange}
                  placeholder="Your answer"
                  className={`w-full bg-white/10 border rounded-xl px-4 py-3 text-white placeholder-slate-500 focus:outline-none focus:ring-1 transition-all ${errors.securityAnswer ? 'border-red-400 focus:ring-red-400' : 'border-white/20 focus:border-blue-500 focus:ring-blue-500'}`}
                />
                {errors.securityAnswer && <p className="text-red-400 text-xs mt-1">⚠ {errors.securityAnswer}</p>}
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-blue-600 hover:bg-blue-500 disabled:opacity-60 disabled:cursor-not-allowed text-white font-semibold py-3 rounded-xl transition-all hover:scale-[1.02] active:scale-[0.98]"
            >
              {loading ? (
                <span className="flex items-center justify-center gap-2">
                  <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></span>
                  Creating account...
                </span>
              ) : 'Create Account'}
            </button>
          </form>

          <div className="mt-6 text-center">
            <p className="text-slate-400 text-sm">
              Already have an account?{' '}
              <Link to="/login" className="text-blue-400 hover:text-blue-300 font-medium">Sign in</Link>
            </p>
          </div>
        </div>
        <p className="text-center text-slate-600 text-xs mt-6">© 2026 SRMS — SalesPro Ltd, Huye District, Rwanda</p>
      </div>
    </div>
  )
}
