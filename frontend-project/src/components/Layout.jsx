import { useState } from 'react'
import { Outlet, NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

/* All nav items. adminOnly = true means the link is hidden from non-admins. */
const navItems = [
  { to: '/dashboard', label: 'Dashboard',  icon: '📊' },
  { to: '/customers', label: 'Customers',  icon: '👥' },
  { to: '/products',  label: 'Products',   icon: '📦' },
  { to: '/sales',     label: 'Sales',      icon: '🛒' },
  { to: '/reports',   label: 'Reports',    icon: '📈' },
  { to: '/users',     label: 'Users',      icon: '👤', adminOnly: true },
  { to: '/settings',  label: 'Settings',   icon: '⚙️' },
]

export default function Layout() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const [sidebarOpen, setSidebarOpen] = useState(false)

  const handleLogout = () => {
    logout()
    navigate('/login')
  }

  /* Filter nav items based on role */
  const visibleNav = navItems.filter(item => !item.adminOnly || user?.role === 'admin')

  return (
    <div className="flex h-screen bg-slate-100 overflow-hidden">

      {/* Mobile overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-20 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* ── Sidebar ──────────────────────────────────────────────────── */}
      <aside className={`
        fixed lg:static inset-y-0 left-0 z-30 w-64 bg-slate-900 text-white flex flex-col
        transform transition-transform duration-300
        ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'} lg:translate-x-0
      `}>
        {/* Logo */}
        <div className="p-6 border-b border-slate-700 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-blue-600 rounded-xl flex items-center justify-center text-xl font-bold shrink-0">
              S
            </div>
            <div>
              <h1 className="font-bold text-lg leading-tight">SRMS</h1>
              <p className="text-slate-400 text-xs">SalesPro Ltd</p>
            </div>
          </div>
        </div>

        {/* Nav links */}
        <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
          {visibleNav.map(({ to, label, icon, adminOnly }) => (
            <NavLink
              key={to}
              to={to}
              onClick={() => setSidebarOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all duration-200 ${
                  isActive
                    ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/30'
                    : 'text-slate-400 hover:bg-slate-800 hover:text-white'
                }`
              }
            >
              <span className="text-lg">{icon}</span>
              <span className="flex-1">{label}</span>
              {adminOnly && (
                <span className="text-xs bg-yellow-500/20 text-yellow-400 px-1.5 py-0.5 rounded-md leading-none">
                  Admin
                </span>
              )}
            </NavLink>
          ))}
        </nav>

        {/* User card + logout */}
        <div className="p-4 border-t border-slate-700 shrink-0">
          <div className="flex items-center gap-3 mb-3 px-2">
            <div className="w-9 h-9 bg-blue-500 rounded-full flex items-center justify-center text-sm font-bold uppercase shrink-0">
              {user?.username?.[0] || 'U'}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium truncate">{user?.fullName || user?.username}</p>
              <p className="text-xs text-slate-400 capitalize">{user?.role?.replace('_', ' ')}</p>
            </div>
          </div>
          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm text-red-400 hover:bg-red-500/10 hover:text-red-300 transition-all"
          >
            <span>🚪</span> Logout
          </button>
        </div>
      </aside>

      {/* ── Main area ────────────────────────────────────────────────── */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">

        {/* Top bar */}
        <header className="bg-white border-b border-slate-200 px-4 lg:px-6 py-4 flex items-center justify-between shrink-0">
          {/* Hamburger (mobile) */}
          <button
            className="lg:hidden p-2 rounded-lg hover:bg-slate-100"
            onClick={() => setSidebarOpen(true)}
          >
            <span className="text-xl">☰</span>
          </button>

          {/* Title (desktop) */}
          <div className="hidden lg:flex items-center gap-2">
            <p className="text-sm text-slate-500">Sales Record Management System</p>
            {user?.role === 'admin' && (
              <span className="bg-yellow-100 text-yellow-700 text-xs px-2 py-0.5 rounded-full border border-yellow-200 font-medium">
                Admin
              </span>
            )}
          </div>

          {/* User badge */}
          <div className="flex items-center gap-3">
            <span className="text-sm text-slate-600 hidden sm:block">
              Welcome, <strong>{user?.fullName || user?.username}</strong>
            </span>
            <div className="w-8 h-8 bg-blue-600 rounded-full flex items-center justify-center text-white text-sm font-bold uppercase">
              {user?.username?.[0] || 'U'}
            </div>
          </div>
        </header>

        {/* Page content */}
        <main className="flex-1 overflow-y-auto p-4 lg:p-6">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
