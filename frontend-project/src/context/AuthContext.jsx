import { createContext, useContext, useState, useEffect } from 'react'
import { toast } from 'react-toastify'
import api from '../services/api'

const AuthContext = createContext(null)

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const stored = localStorage.getItem('srms_user')
    const token = localStorage.getItem('srms_token')
    if (stored && token) {
      setUser(JSON.parse(stored))
      api.defaults.headers.common['Authorization'] = `Bearer ${token}`
    }
    setLoading(false)
  }, [])

  const login = async (username, password) => {
    try {
      const res = await api.post('/auth/login', { username, password })
      const { data } = res.data
      localStorage.setItem('srms_token', data.token)
      localStorage.setItem('srms_user', JSON.stringify(data))
      api.defaults.headers.common['Authorization'] = `Bearer ${data.token}`
      setUser(data)
      toast.success('Login successful! Welcome back.')
      return { success: true }
    } catch (err) {
      const msg = err.response?.data?.message || 'Login failed'
      toast.error(msg)
      return { success: false, message: msg }
    }
  }

  // register does NOT log the user in — they must sign in manually
  const register = async (formData) => {
    try {
      const res = await api.post('/auth/register', formData)
      toast.success('Account created successfully! Please sign in.')
      return { success: true, message: res.data.message }
    } catch (err) {
      const msg = err.response?.data?.message || 'Registration failed'
      toast.error(msg)
      return { success: false, message: msg }
    }
  }

  const logout = () => {
    localStorage.removeItem('srms_token')
    localStorage.removeItem('srms_user')
    delete api.defaults.headers.common['Authorization']
    setUser(null)
    toast.info('You have been logged out.')
  }

  // Update user in context (e.g. after setting security question)
  const refreshUser = async () => {
    try {
      const res = await api.get('/auth/me')
      const updated = { ...user, ...res.data.data }
      localStorage.setItem('srms_user', JSON.stringify(updated))
      setUser(updated)
    } catch (err) {
      console.error('Failed to refresh user', err)
    }
  }

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout, refreshUser }}>
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}
