import { useState, useEffect } from 'react'
import { toast } from 'react-toastify'
import api from '../services/api'
import jsPDF from 'jspdf'
import autoTable from 'jspdf-autotable'
import * as XLSX from 'xlsx'

const REPORT_TYPES = [
  { key: 'daily', label: 'Daily Report', icon: '📅', color: 'bg-blue-600' },
  { key: 'weekly', label: 'Weekly Report', icon: '📆', color: 'bg-purple-600' },
  { key: 'monthly', label: 'Monthly Report', icon: '🗓️', color: 'bg-green-600' },
]

const SummaryCard = ({ label, value, icon, color }) => (
  <div className={`${color} rounded-2xl p-5 text-white`}>
    <div className="flex items-center justify-between">
      <div>
        <p className="text-white/70 text-xs font-medium uppercase tracking-wide">{label}</p>
        <p className="text-2xl font-bold mt-1">{value}</p>
      </div>
      <span className="text-3xl opacity-80">{icon}</span>
    </div>
  </div>
)

export default function ReportsPage() {
  const [activeTab, setActiveTab] = useState('daily')
  const [report, setReport] = useState(null)
  const [loading, setLoading] = useState(false)

  const fetchReport = async (type) => {
    setLoading(true)
    setReport(null)
    try {
      const res = await api.get(`/reports/${type}`)
      setReport(res.data)
    } catch (err) {
      toast.error('Failed to load report')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { fetchReport(activeTab) }, [activeTab])

  const fmt = (n) => new Intl.NumberFormat('en-RW', { style: 'currency', currency: 'RWF', maximumFractionDigits: 0 }).format(n || 0)

  const exportPDF = () => {
    if (!report) return
    const doc = new jsPDF()
    const title = `SRMS — ${activeTab.charAt(0).toUpperCase() + activeTab.slice(1)} Report`
    const period = `Period: ${new Date(report.period.start).toLocaleDateString()} — ${new Date(report.period.end).toLocaleDateString()}`

    doc.setFontSize(18)
    doc.setTextColor(30, 64, 175)
    doc.text('SalesPro Ltd', 14, 20)
    doc.setFontSize(13)
    doc.setTextColor(0, 0, 0)
    doc.text(title, 14, 30)
    doc.setFontSize(10)
    doc.setTextColor(100, 100, 100)
    doc.text(period, 14, 38)
    doc.text(`Generated: ${new Date().toLocaleString()}`, 14, 44)

    // Summary
    doc.setFontSize(11)
    doc.setTextColor(0, 0, 0)
    doc.text('Summary', 14, 55)
    const s = report.summary
    autoTable(doc, {
      startY: 60,
      head: [['Metric', 'Value']],
      body: [
        ['Total Sales in Period', s.totalSalesInPeriod],
        ['Revenue in Period', fmt(s.totalRevenueInPeriod)],
        ['Customers Served', s.customersServed],
        ['Products Sold', s.productsSold],
        ['Total Customers (All)', s.totalCustomers],
        ['Total Products (All)', s.totalProducts],
        ['Total Sales (All)', s.totalSales],
        ['Total Revenue (All)', fmt(s.totalRevenue)],
      ],
      theme: 'striped',
      headStyles: { fillColor: [30, 64, 175] },
    })

    // Sales table
    if (report.data?.length > 0) {
      doc.text('Sales Details', 14, doc.lastAutoTable.finalY + 10)
      autoTable(doc, {
        startY: doc.lastAutoTable.finalY + 15,
        head: [['Invoice', 'Customer', 'Product', 'Date', 'Payment', 'Amount']],
        body: report.data.map(s => [
          s.invoiceNumber,
          `${s.customerId?.firstName || ''} ${s.customerId?.lastName || ''}`,
          s.productId?.productName || '',
          new Date(s.salesDate).toLocaleDateString(),
          s.paymentMethod,
          fmt(s.totalAmountPaid),
        ]),
        theme: 'striped',
        headStyles: { fillColor: [30, 64, 175] },
        styles: { fontSize: 8 },
      })
    }

    doc.save(`SRMS_${activeTab}_report_${new Date().toISOString().split('T')[0]}.pdf`)
    toast.success('PDF exported successfully!')
  }

  const exportExcel = () => {
    if (!report) return
    const s = report.summary
    const summaryData = [
      ['SRMS — SalesPro Ltd'],
      [`${activeTab.charAt(0).toUpperCase() + activeTab.slice(1)} Report`],
      [`Period: ${new Date(report.period.start).toLocaleDateString()} — ${new Date(report.period.end).toLocaleDateString()}`],
      [],
      ['SUMMARY'],
      ['Metric', 'Value'],
      ['Total Sales in Period', s.totalSalesInPeriod],
      ['Revenue in Period', s.totalRevenueInPeriod],
      ['Customers Served', s.customersServed],
      ['Products Sold', s.productsSold],
      ['Total Customers (All)', s.totalCustomers],
      ['Total Products (All)', s.totalProducts],
      ['Total Sales (All)', s.totalSales],
      ['Total Revenue (All)', s.totalRevenue],
      [],
      ['SALES DETAILS'],
      ['Invoice No.', 'Customer', 'Product', 'Sales Date', 'Payment Method', 'Total Amount (RWF)'],
      ...report.data.map(sale => [
        sale.invoiceNumber,
        `${sale.customerId?.firstName || ''} ${sale.customerId?.lastName || ''}`,
        sale.productId?.productName || '',
        new Date(sale.salesDate).toLocaleDateString(),
        sale.paymentMethod,
        sale.totalAmountPaid,
      ])
    ]

    const ws = XLSX.utils.aoa_to_sheet(summaryData)
    const wb = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(wb, ws, `${activeTab} Report`)
    XLSX.writeFile(wb, `SRMS_${activeTab}_report_${new Date().toISOString().split('T')[0]}.xlsx`)
    toast.success('Excel exported successfully!')
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Reports</h1>
          <p className="text-slate-500 text-sm mt-1">Generate and export sales reports</p>
        </div>
        {report && (
          <div className="flex gap-2">
            <button
              onClick={exportPDF}
              className="flex items-center gap-2 px-4 py-2 bg-red-600 hover:bg-red-500 text-white rounded-xl text-sm font-medium transition-all"
            >
              📄 Export PDF
            </button>
            <button
              onClick={exportExcel}
              className="flex items-center gap-2 px-4 py-2 bg-green-600 hover:bg-green-500 text-white rounded-xl text-sm font-medium transition-all"
            >
              📊 Export Excel
            </button>
          </div>
        )}
      </div>

      {/* Tabs */}
      <div className="flex gap-2 bg-slate-100 p-1 rounded-2xl w-fit">
        {REPORT_TYPES.map(({ key, label, icon }) => (
          <button
            key={key}
            onClick={() => setActiveTab(key)}
            className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-medium transition-all ${
              activeTab === key ? 'bg-white text-slate-800 shadow-sm' : 'text-slate-500 hover:text-slate-700'
            }`}
          >
            <span>{icon}</span> {label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="flex items-center justify-center h-64">
          <div className="w-10 h-10 border-4 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
        </div>
      ) : report ? (
        <div className="space-y-6">
          {/* Period info */}
          <div className="bg-white rounded-2xl p-4 shadow-sm border border-slate-100 flex flex-wrap gap-4 items-center">
            <div>
              <p className="text-xs text-slate-500">Report Period</p>
              <p className="font-semibold text-slate-800">
                {new Date(report.period.start).toLocaleDateString()} — {new Date(report.period.end).toLocaleDateString()}
              </p>
            </div>
            <div className="h-8 w-px bg-slate-200 hidden sm:block"></div>
            <div>
              <p className="text-xs text-slate-500">Report Type</p>
              <p className="font-semibold text-slate-800 capitalize">{report.reportType}</p>
            </div>
            <div className="h-8 w-px bg-slate-200 hidden sm:block"></div>
            <div>
              <p className="text-xs text-slate-500">Generated</p>
              <p className="font-semibold text-slate-800">{new Date().toLocaleString()}</p>
            </div>
          </div>

          {/* Summary Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <SummaryCard label="Sales in Period" value={report.summary.totalSalesInPeriod} icon="🛒" color="bg-blue-600" />
            <SummaryCard label="Revenue in Period" value={fmt(report.summary.totalRevenueInPeriod)} icon="💰" color="bg-green-600" />
            <SummaryCard label="Customers Served" value={report.summary.customersServed} icon="👥" color="bg-purple-600" />
            <SummaryCard label="Products Sold" value={report.summary.productsSold} icon="📦" color="bg-orange-600" />
          </div>

          {/* All-time stats */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { label: 'Total Customers', value: report.summary.totalCustomers, icon: '👥' },
              { label: 'Total Products', value: report.summary.totalProducts, icon: '📦' },
              { label: 'Total Sales', value: report.summary.totalSales, icon: '🛒' },
              { label: 'Total Revenue', value: fmt(report.summary.totalRevenue), icon: '💰' },
            ].map(({ label, value, icon }) => (
              <div key={label} className="bg-white rounded-2xl p-5 shadow-sm border border-slate-100">
                <p className="text-xs text-slate-500 font-medium">{label}</p>
                <p className="text-xl font-bold text-slate-800 mt-1">{value}</p>
                <p className="text-lg mt-1">{icon}</p>
              </div>
            ))}
          </div>

          {/* Sales Table */}
          <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
            <div className="p-5 border-b border-slate-100">
              <h3 className="font-semibold text-slate-800">
                Sales Details — {report.data.length} record{report.data.length !== 1 ? 's' : ''}
              </h3>
            </div>
            {report.data.length === 0 ? (
              <div className="text-center py-16 text-slate-400">
                <p className="text-4xl mb-3">📊</p>
                <p className="font-medium">No sales in this period</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-slate-50 text-slate-600">
                    <tr>
                      {['#', 'Invoice No.', 'Customer', 'Product', 'Qty', 'Unit Price', 'Total Amount', 'Date', 'Payment'].map(h => (
                        <th key={h} className="px-4 py-3 text-left font-medium text-xs uppercase tracking-wide">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-50">
                    {report.data.map((s, i) => (
                      <tr key={s._id} className="hover:bg-slate-50 transition-colors">
                        <td className="px-4 py-3 text-slate-400 text-xs">{i + 1}</td>
                        <td className="px-4 py-3 font-medium text-blue-600 text-xs">{s.invoiceNumber}</td>
                        <td className="px-4 py-3 text-slate-800 text-xs">
                          {s.customerId?.firstName} {s.customerId?.lastName}
                        </td>
                        <td className="px-4 py-3 text-slate-600 text-xs">{s.productId?.productName}</td>
                        <td className="px-4 py-3 text-slate-600 text-xs">{s.productId?.quantitySold}</td>
                        <td className="px-4 py-3 text-slate-600 text-xs">{fmt(s.productId?.unitPrice)}</td>
                        <td className="px-4 py-3 font-semibold text-green-600 text-xs">{fmt(s.totalAmountPaid)}</td>
                        <td className="px-4 py-3 text-slate-500 text-xs">{new Date(s.salesDate).toLocaleDateString()}</td>
                        <td className="px-4 py-3 text-xs">
                          <span className="bg-blue-50 text-blue-700 px-2 py-0.5 rounded-full">{s.paymentMethod}</span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot className="bg-slate-50">
                    <tr>
                      <td colSpan={6} className="px-4 py-3 font-semibold text-slate-700 text-sm">Total</td>
                      <td className="px-4 py-3 font-bold text-green-700 text-sm">{fmt(report.summary.totalRevenueInPeriod)}</td>
                      <td colSpan={2}></td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            )}
          </div>
        </div>
      ) : null}
    </div>
  )
}
