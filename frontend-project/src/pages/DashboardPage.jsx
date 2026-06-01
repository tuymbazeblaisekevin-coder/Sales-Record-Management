import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import api from '../services/api'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line } from 'recharts'

const StatCard = ({ title, value, icon, color, sub }) => (
  <div className={`bg-white rounded-2xl p-6 shadow-sm border border-slate-100 hover:shadow-md transition-shadow`}>
    <div className="flex items-start justify-between">
      <div>
        <p className="text-sm text-slate-500 font-medium">{title}</p>
        <p className={`text-3xl font-bold mt-1 ${color}`}>{value}</p>
        {sub && <p className="text-xs text-slate-400 mt-1">{sub}</p>}
      </div>
      <div className={`w-12 h-12 rounded-xl flex items-center justify-center text-2xl bg-slate-50`}>{icon}</div>
    </div>
  </div>
)

export default function DashboardPage() {
  const [stats, setStats] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const res = await api.get('/reports/dashboard')
        setStats(res.data.data)
      } catch (err) {
        console.error(err)
      } finally {
        setLoading(false)
      }
    }
    fetchStats()
  }, [])

  const fmt = (n) => new Intl.NumberFormat('en-RW', { style: 'currency', currency: 'RWF', maximumFractionDigits: 0 }).format(n || 0)

  if (loading) return (
    <div className="flex items-center justify-center h-64">
      <div className="w-10 h-10 border-4 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
    </div>
  )

  const chartData = [
    { name: 'Today', sales: stats?.todaySales || 0, revenue: stats?.todayRevenue || 0 },
    { name: 'This Week', sales: stats?.weeklySales || 0, revenue: stats?.weeklyRevenue || 0 },
    { name: 'This Month', sales: stats?.monthlySales || 0, revenue: stats?.monthlyRevenue || 0 },
    { name: 'All Time', sales: stats?.totalSales || 0, revenue: stats?.totalRevenue || 0 },
  ]

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-slate-800">Dashboard</h1>
        <p className="text-slate-500 text-sm mt-1">Overview of SalesPro Ltd operations</p>
      </div>

      {/* Main stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard title="Total Customers" value={stats?.totalCustomers || 0} icon="👥" color="text-blue-600" sub="Registered customers" />
        <StatCard title="Total Products" value={stats?.totalProducts || 0} icon="📦" color="text-purple-600" sub="In catalog" />
        <StatCard title="Total Sales" value={stats?.totalSales || 0} icon="🛒" color="text-green-600" sub="All transactions" />
        <StatCard title="Total Revenue" value={fmt(stats?.totalRevenue)} icon="💰" color="text-orange-600" sub="All time" />
      </div>

      {/* Period stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-gradient-to-br from-blue-600 to-blue-700 rounded-2xl p-6 text-white">
          <p className="text-blue-200 text-sm font-medium">Today's Sales</p>
          <p className="text-3xl font-bold mt-1">{stats?.todaySales || 0}</p>
          <p className="text-blue-200 text-sm mt-1">{fmt(stats?.todayRevenue)}</p>
        </div>
        <div className="bg-gradient-to-br from-purple-600 to-purple-700 rounded-2xl p-6 text-white">
          <p className="text-purple-200 text-sm font-medium">Weekly Sales</p>
          <p className="text-3xl font-bold mt-1">{stats?.weeklySales || 0}</p>
          <p className="text-purple-200 text-sm mt-1">{fmt(stats?.weeklyRevenue)}</p>
        </div>
        <div className="bg-gradient-to-br from-green-600 to-green-700 rounded-2xl p-6 text-white">
          <p className="text-green-200 text-sm font-medium">Monthly Sales</p>
          <p className="text-3xl font-bold mt-1">{stats?.monthlySales || 0}</p>
          <p className="text-green-200 text-sm mt-1">{fmt(stats?.monthlyRevenue)}</p>
        </div>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-100">
          <h3 className="font-semibold text-slate-800 mb-4">Sales Overview</h3>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
              <XAxis dataKey="name" tick={{ fontSize: 12 }} />
              <YAxis tick={{ fontSize: 12 }} />
              <Tooltip />
              <Bar dataKey="sales" fill="#3b82f6" radius={[4, 4, 0, 0]} name="Sales" />
            </BarChart>
          </ResponsiveContainer>
        </div>
        <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-100">
          <h3 className="font-semibold text-slate-800 mb-4">Revenue Trend</h3>
          <ResponsiveContainer width="100%" height={220}>
            <LineChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
              <XAxis dataKey="name" tick={{ fontSize: 12 }} />
              <YAxis tick={{ fontSize: 12 }} />
              <Tooltip formatter={(v) => fmt(v)} />
              <Line type="monotone" dataKey="revenue" stroke="#10b981" strokeWidth={2} dot={{ fill: '#10b981' }} name="Revenue" />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Bottom section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Sales */}
        <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-100">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold text-slate-800">Recent Sales</h3>
            <Link to="/sales" className="text-blue-600 text-sm hover:underline">View all</Link>
          </div>
          {stats?.recentSales?.length > 0 ? (
            <div className="space-y-3">
              {stats.recentSales.map((s) => (
                <div key={s._id} className="flex items-center justify-between py-2 border-b border-slate-50 last:border-0">
                  <div>
                    <p className="text-sm font-medium text-slate-800">
                      {s.customerId?.firstName} {s.customerId?.lastName}
                    </p>
                    <p className="text-xs text-slate-400">{s.productId?.productName}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-semibold text-green-600">{fmt(s.totalAmountPaid)}</p>
                    <p className="text-xs text-slate-400">{new Date(s.salesDate).toLocaleDateString()}</p>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-slate-400 text-sm text-center py-8">No sales recorded yet</p>
          )}
        </div>

        {/* Top Products */}
        <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-100">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold text-slate-800">Top Selling Products</h3>
            <Link to="/products" className="text-blue-600 text-sm hover:underline">View all</Link>
          </div>
          {stats?.topProducts?.length > 0 ? (
            <div className="space-y-3">
              {stats.topProducts.map((p, i) => (
                <div key={p._id} className="flex items-center gap-3 py-2 border-b border-slate-50 last:border-0">
                  <div className="w-7 h-7 bg-blue-100 text-blue-600 rounded-lg flex items-center justify-center text-xs font-bold">
                    {i + 1}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-slate-800 truncate">{p.product?.productName}</p>
                    <p className="text-xs text-slate-400">{p.totalSales} sales</p>
                  </div>
                  <p className="text-sm font-semibold text-green-600">{fmt(p.totalRevenue)}</p>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-slate-400 text-sm text-center py-8">No products sold yet</p>
          )}
        </div>
      </div>

      {/* Quick actions */}
      <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-100">
        <h3 className="font-semibold text-slate-800 mb-4">Quick Actions</h3>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {[
            { to: '/customers', label: 'Add Customer', icon: '👤', color: 'bg-blue-50 text-blue-700 hover:bg-blue-100' },
            { to: '/products', label: 'Add Product', icon: '📦', color: 'bg-purple-50 text-purple-700 hover:bg-purple-100' },
            { to: '/sales', label: 'New Sale', icon: '🛒', color: 'bg-green-50 text-green-700 hover:bg-green-100' },
            { to: '/reports', label: 'View Reports', icon: '📊', color: 'bg-orange-50 text-orange-700 hover:bg-orange-100' },
          ].map((a) => (
            <Link key={a.to} to={a.to} className={`flex flex-col items-center gap-2 p-4 rounded-xl ${a.color} transition-colors`}>
              <span className="text-2xl">{a.icon}</span>
              <span className="text-sm font-medium">{a.label}</span>
            </Link>
          ))}
        </div>
      </div>
    </div>
  )
}
