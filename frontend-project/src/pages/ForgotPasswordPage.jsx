import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { toast } from 'react-toastify'
import api from '../services/api'

// Step 1: enter username → fetch security question
// Step 2: enter answer + new password → reset

export default function ForgotPasswordPage() {
  const navigate = useNavigate()
  const [step, setStep] = useState(1)
  const [username, setUsername] = useState('')
  const [securityQuestion, setSecurityQuestion] = useState('')
  const [securityAnswer, setSecurityAnswer] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [errors, setErrors] = useState({})
  const [showPass, setShowPass] = useState(false)

  // Step 1 — find username and load security question
  const handleFindUser = async (e) => {
    e.preventDefault()
    if (!username.trim()) {
      setErrors({ username: 'Username is required' })
      return
    }
    setLoading(true)
    try {
      const res = await api.get(`/auth/security-question/${username.trim().toLowerCase()}`)
      setSecurityQuestion(res.data.data.securityQuestion)
      setErrors({})
      setStep(2)
    } catch (err) {
      const msg = err.response?.data?.message || 'User not found'
      setErrors({ username: msg })
    } finally {
      setLoading(false)
    }
  }

  // Step 2 — verify answer and reset password
  const handleReset = async (e) => {
    e.preventDefault()
    const errs = {}
    if (!securityAnswer.trim()) errs.securityAnswer = 'Security answer is required'
    if (!newPassword) errs.newPassword = 'New password is required'
    else if (newPassword.length < 6) errs.newPassword = 'Password must be at least 6 characters'
    if (!confirmPassword) errs.confirmPassword = 'Please confirm your new password'
    else if (newPassword !== confirmPassword) errs.confirmPassword = 'Passwords do not match'

    if (Object.keys(errs).length > 0) { setErrors(errs); return }

    setLoading(true)
    try {
      await api.post('/auth/reset-password', {
        username: username.trim().toLowerCase(),
        securityAnswer: securityAnswer.trim(),
        newPassword,
      })
      toast.success('Password reset successfully! Please sign in with your new password.')
      navigate('/login')
    } catch (err) {
      const msg = err.response?.data?.message || 'Reset failed'
      if (msg.toLowerCase().includes('answer')) {
        setErrors({ securityAnswer: msg })
      } else {
        toast.error(msg)
      }
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-blue-950 to-slate-900 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <div className="bg-white/5 backdrop-blur border border-white/10 rounded-3xl p-8 shadow-2xl">

          {/* Header */}
          <div className="text-center mb-8">
            <div className="w-16 h-16 bg-orange-600 rounded-2xl flex items-center justify-center text-3xl mx-auto mb-4">🔑</div>
            <h1 className="text-2xl font-bold text-white">Forgot Password</h1>
            <p className="text-slate-400 text-sm mt-1">
              {step === 1 ? 'Enter your username to get started' : 'Answer your security question'}
            </p>
          </div>

          {/* Step indicator */}
          <div className="flex items-center gap-2 mb-8">
            <div className={`flex-1 h-1.5 rounded-full transition-all ${step >= 1 ? 'bg-orange-500' : 'bg-white/10'}`}></div>
            <div className={`flex-1 h-1.5 rounded-full transition-all ${step >= 2 ? 'bg-orange-500' : 'bg-white/10'}`}></div>
          </div>

          {/* Step 1 */}
          {step === 1 && (
            <form onSubmit={handleFindUser} className="space-y-5">
              <div>
                <label className="block text-sm font-medium text-slate-300 mb-2">Username</label>
                <input
                  type="text"
                  value={username}
                  onChange={(e) => { setUsername(e.target.value); setErrors({}) }}
                  placeholder="Enter your username"
                  className={`w-full bg-white/10 border rounded-xl px-4 py-3 text-white placeholder-slate-500 focus:outline-none focus:ring-1 transition-all ${errors.username ? 'border-red-400 focus:ring-red-400' : 'border-white/20 focus:border-orange-500 focus:ring-orange-500'}`}
                />
                {errors.username && <p className="text-red-400 text-xs mt-1">⚠ {errors.username}</p>}
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full bg-orange-600 hover:bg-orange-500 disabled:opacity-60 text-white font-semibold py-3 rounded-xl transition-all"
              >
                {loading ? (
                  <span className="flex items-center justify-center gap-2">
                    <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></span>
                    Looking up...
                  </span>
                ) : 'Continue →'}
              </button>
            </form>
          )}

          {/* Step 2 */}
          {step === 2 && (
            <form onSubmit={handleReset} className="space-y-5">
              {/* Security Question display */}
              <div className="bg-orange-600/10 border border-orange-500/20 rounded-xl p-4">
                <p className="text-xs text-orange-400 font-medium uppercase tracking-wide mb-1">Your Security Question</p>
                <p className="text-white font-medium">{securityQuestion}</p>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-300 mb-2">Your Answer</label>
                <input
                  type="text"
                  value={securityAnswer}
                  onChange={(e) => { setSecurityAnswer(e.target.value); setErrors({ ...errors, securityAnswer: '' }) }}
                  placeholder="Enter your security answer"
                  className={`w-full bg-white/10 border rounded-xl px-4 py-3 text-white placeholder-slate-500 focus:outline-none focus:ring-1 transition-all ${errors.securityAnswer ? 'border-red-400 focus:ring-red-400' : 'border-white/20 focus:border-orange-500 focus:ring-orange-500'}`}
                />
                {errors.securityAnswer && <p className="text-red-400 text-xs mt-1">⚠ {errors.securityAnswer}</p>}
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-300 mb-2">New Password</label>
                <div className="relative">
                  <input
                    type={showPass ? 'text' : 'password'}
                    value={newPassword}
                    onChange={(e) => { setNewPassword(e.target.value); setErrors({ ...errors, newPassword: '' }) }}
                    placeholder="Enter new password (min 6 chars)"
                    className={`w-full bg-white/10 border rounded-xl px-4 py-3 pr-12 text-white placeholder-slate-500 focus:outline-none focus:ring-1 transition-all ${errors.newPassword ? 'border-red-400 focus:ring-red-400' : 'border-white/20 focus:border-orange-500 focus:ring-orange-500'}`}
                  />
                  <button type="button" onClick={() => setShowPass(!showPass)} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white text-lg">
                    {showPass ? '🙈' : '👁️'}
                  </button>
                </div>
                {errors.newPassword && <p className="text-red-400 text-xs mt-1">⚠ {errors.newPassword}</p>}
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-300 mb-2">Confirm New Password</label>
                <input
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => { setConfirmPassword(e.target.value); setErrors({ ...errors, confirmPassword: '' }) }}
                  placeholder="Repeat new password"
                  className={`w-full bg-white/10 border rounded-xl px-4 py-3 text-white placeholder-slate-500 focus:outline-none focus:ring-1 transition-all ${errors.confirmPassword ? 'border-red-400 focus:ring-red-400' : 'border-white/20 focus:border-orange-500 focus:ring-orange-500'}`}
                />
                {errors.confirmPassword && <p className="text-red-400 text-xs mt-1">⚠ {errors.confirmPassword}</p>}
              </div>

              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => { setStep(1); setErrors({}) }}
                  className="px-5 py-3 border border-white/20 text-slate-300 rounded-xl hover:bg-white/5 transition-all text-sm"
                >
                  ← Back
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="flex-1 bg-orange-600 hover:bg-orange-500 disabled:opacity-60 text-white font-semibold py-3 rounded-xl transition-all"
                >
                  {loading ? (
                    <span className="flex items-center justify-center gap-2">
                      <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></span>
                      Resetting...
                    </span>
                  ) : 'Reset Password'}
                </button>
              </div>
            </form>
          )}

          <div className="mt-6 text-center">
            <Link to="/login" className="text-slate-400 hover:text-white text-sm transition-colors">
              ← Back to Login
            </Link>
          </div>
        </div>
        <p className="text-center text-slate-600 text-xs mt-6">© 2026 SRMS — SalesPro Ltd, Huye District, Rwanda</p>
      </div>
    </div>
  )
}
