import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { Navigate } from 'react-router-dom'

export default function HomePage() {
  const { user } = useAuth()
  if (user) return <Navigate to="/dashboard" replace />

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-blue-950 to-slate-900 text-white">
      {/* Navbar */}
      <nav className="flex items-center justify-between px-6 lg:px-16 py-5 border-b border-white/10">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-blue-600 rounded-xl flex items-center justify-center text-xl font-bold">S</div>
          <div>
            <span className="font-bold text-xl">SRMS</span>
            <span className="text-blue-400 text-sm ml-2 hidden sm:inline">SalesPro Ltd</span>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <Link to="/login" className="px-4 py-2 text-sm text-slate-300 hover:text-white transition-colors">
            Sign In
          </Link>
          <Link to="/register" className="px-5 py-2 bg-blue-600 hover:bg-blue-500 rounded-xl text-sm font-medium transition-colors">
            Get Started
          </Link>
        </div>
      </nav>

      {/* Hero */}
      <section className="px-6 lg:px-16 py-20 lg:py-32 text-center">
        <div className="max-w-4xl mx-auto">
          <div className="inline-flex items-center gap-2 bg-blue-600/20 border border-blue-500/30 rounded-full px-4 py-2 text-sm text-blue-300 mb-8">
            <span>🏢</span> SalesPro Ltd — Huye District, Rwanda
          </div>
          <h1 className="text-4xl lg:text-6xl font-bold mb-6 leading-tight">
            Sales Record
            <span className="text-blue-400"> Management</span>
            <br />System
          </h1>
          <p className="text-lg lg:text-xl text-slate-400 mb-10 max-w-2xl mx-auto">
            Digitize your sales operations. Record customers, products, and transactions with ease.
            Generate daily, weekly, and monthly reports instantly.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link
              to="/register"
              className="px-8 py-4 bg-blue-600 hover:bg-blue-500 rounded-2xl text-lg font-semibold transition-all hover:scale-105 shadow-xl shadow-blue-600/30"
            >
              Create Account →
            </Link>
            <Link
              to="/login"
              className="px-8 py-4 bg-white/10 hover:bg-white/20 border border-white/20 rounded-2xl text-lg font-semibold transition-all"
            >
              Sign In
            </Link>
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="px-6 lg:px-16 py-16 border-t border-white/10">
        <div className="max-w-6xl mx-auto">
          <h2 className="text-2xl lg:text-3xl font-bold text-center mb-12">Everything you need to manage sales</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {[
              { icon: '👥', title: 'Customer Management', desc: 'Record and manage customer details with search and filtering capabilities.' },
              { icon: '📦', title: 'Product Catalog', desc: 'Track products, quantities, and unit prices with automatic calculations.' },
              { icon: '🛒', title: 'Sales Recording', desc: 'Create invoices, link customers and products, track payment methods.' },
              { icon: '📊', title: 'Dashboard Analytics', desc: 'Real-time statistics on revenue, sales counts, and performance metrics.' },
              { icon: '📈', title: 'Reports Generation', desc: 'Daily, weekly, and monthly reports exportable to PDF and Excel.' },
              { icon: '🔐', title: 'Role-Based Access', desc: 'Admin, Sales Officer, and Viewer roles with secure JWT authentication.' },
            ].map((f) => (
              <div key={f.title} className="bg-white/5 border border-white/10 rounded-2xl p-6 hover:bg-white/10 transition-all">
                <div className="text-3xl mb-4">{f.icon}</div>
                <h3 className="font-semibold text-lg mb-2">{f.title}</h3>
                <p className="text-slate-400 text-sm">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Roles */}
      <section className="px-6 lg:px-16 py-16 border-t border-white/10">
        <div className="max-w-4xl mx-auto text-center">
          <h2 className="text-2xl lg:text-3xl font-bold mb-4">Role-Based Access Control</h2>
          <p className="text-slate-400 mb-10">Choose the right role when registering</p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
            {[
              { role: 'Admin', icon: '👑', color: 'from-yellow-600/20 to-yellow-500/10 border-yellow-500/30', desc: 'Full access to all features, user management, and system settings.' },
              { role: 'Sales Officer', icon: '💼', color: 'from-blue-600/20 to-blue-500/10 border-blue-500/30', desc: 'Record sales, manage customers and products, view reports.' },
              { role: 'Viewer', icon: '👁️', color: 'from-green-600/20 to-green-500/10 border-green-500/30', desc: 'Read-only access to view records and reports.' },
            ].map((r) => (
              <div key={r.role} className={`bg-gradient-to-br ${r.color} border rounded-2xl p-6`}>
                <div className="text-4xl mb-3">{r.icon}</div>
                <h3 className="font-bold text-lg mb-2">{r.role}</h3>
                <p className="text-slate-400 text-sm">{r.desc}</p>
              </div>
            ))}
          </div>
          <div className="mt-10">
            <Link to="/register" className="inline-flex items-center gap-2 px-8 py-4 bg-blue-600 hover:bg-blue-500 rounded-2xl text-lg font-semibold transition-all hover:scale-105">
              Register Now →
            </Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-white/10 px-6 lg:px-16 py-8 text-center text-slate-500 text-sm">
        <p>© 2026 SRMS — SalesPro Ltd, Huye District, Southern Province, Rwanda</p>
        <p className="mt-1">Developed by Masengesho Henriette</p>
      </footer>
    </div>
  )
}
