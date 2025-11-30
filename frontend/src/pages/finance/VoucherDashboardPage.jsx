import React, { useState, useEffect } from 'react'
import { getVoucherSummary, getVoucherUsageReport } from '../../services/travelService'

const VoucherDashboardPage = () => {
  const [summary, setSummary] = useState({
    total_vouchers: 0,
    used_vouchers: 0,
    remaining_vouchers: 0
  })
  const [batches, setBatches] = useState([])
  const [filteredBatches, setFilteredBatches] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  // Filter states
  const [statusFilter, setStatusFilter] = useState('all') // 'all', 'active', 'archived'
  const [vendorFilter, setVendorFilter] = useState('')
  const [expiryFilter, setExpiryFilter] = useState('all') // 'all', 'expired', 'expiring_soon', 'active'

  useEffect(() => {
    fetchDashboardData()
  }, [])

  useEffect(() => {
    applyFilters()
  }, [batches, statusFilter, vendorFilter, expiryFilter])

  const fetchDashboardData = async () => {
    try {
      setLoading(true)
      setError(null)

      const [summaryData, batchesData] = await Promise.all([
        getVoucherSummary(),
        getVoucherUsageReport()
      ])

      setSummary(summaryData)
      setBatches(batchesData)
      setFilteredBatches(batchesData)
    } catch (err) {
      console.error('Failed to fetch dashboard data:', err)
      setError('Failed to load dashboard data. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  const applyFilters = () => {
    let filtered = [...batches]
    const today = new Date()

    // Status filter
    if (statusFilter === 'active') {
      filtered = filtered.filter(b => {
        const expiryDate = new Date(b.expiry_date)
        return expiryDate >= today
      })
    } else if (statusFilter === 'archived') {
      filtered = filtered.filter(b => {
        const expiryDate = new Date(b.expiry_date)
        return expiryDate < today
      })
    }

    // Vendor filter
    if (vendorFilter.trim()) {
      filtered = filtered.filter(b =>
        b.vendor_name.toLowerCase().includes(vendorFilter.toLowerCase())
      )
    }

    // Expiry filter
    if (expiryFilter !== 'all') {
      const thirtyDaysFromNow = new Date()
      thirtyDaysFromNow.setDate(thirtyDaysFromNow.getDate() + 30)

      filtered = filtered.filter(b => {
        const expiryDate = new Date(b.expiry_date)

        if (expiryFilter === 'expired') {
          return expiryDate < today
        } else if (expiryFilter === 'expiring_soon') {
          return expiryDate >= today && expiryDate <= thirtyDaysFromNow
        } else if (expiryFilter === 'active') {
          return expiryDate > thirtyDaysFromNow
        }

        return true
      })
    }

    setFilteredBatches(filtered)
  }

  const exportBatchesToCsv = () => {
    if (filteredBatches.length === 0) {
      alert('No data to export')
      return
    }

    const headers = [
      'Batch ID',
      'Batch Name',
      'Vendor',
      'Total Vouchers',
      'Used Vouchers',
      'Remaining Vouchers',
      'Purchase Date',
      'Expiry Date',
      'First Usage',
      'Last Usage',
      'Status'
    ]

    const rows = filteredBatches.map(batch => {
      const expiryDate = new Date(batch.expiry_date)
      const isExpired = expiryDate < new Date()
      const status = isExpired ? 'Archived' : 'Active'

      return [
        batch.batch_id,
        batch.batch_name,
        batch.vendor_name,
        batch.total_vouchers,
        batch.used_vouchers,
        batch.remaining_vouchers,
        batch.purchase_date,
        batch.expiry_date,
        batch.first_usage_date || 'N/A',
        batch.last_usage_date || 'N/A',
        status
      ]
    })

    const csvContent = [
      headers.join(','),
      ...rows.map(row => row.map(cell => `"${cell}"`).join(','))
    ].join('\n')

    const blob = new Blob([csvContent], { type: 'text/csv' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `voucher-dashboard-${new Date().toISOString().split('T')[0]}.csv`
    link.click()
    URL.revokeObjectURL(url)
  }

  const getStatusBadge = (expiryDate) => {
    const expiry = new Date(expiryDate)
    const today = new Date()
    const daysUntilExpiry = Math.ceil((expiry - today) / (1000 * 60 * 60 * 24))

    if (daysUntilExpiry < 0) {
      return <span className="px-2 py-1 text-xs font-semibold rounded-full bg-gray-200 text-gray-700">Archived</span>
    } else if (daysUntilExpiry <= 30) {
      return <span className="px-2 py-1 text-xs font-semibold rounded-full bg-yellow-100 text-yellow-700">Expiring Soon</span>
    } else {
      return <span className="px-2 py-1 text-xs font-semibold rounded-full bg-green-100 text-green-700">Active</span>
    }
  }

  const getDaysUntilExpiry = (expiryDate) => {
    const expiry = new Date(expiryDate)
    const today = new Date()
    const daysUntilExpiry = Math.ceil((expiry - today) / (1000 * 60 * 60 * 24))

    if (daysUntilExpiry < 0) {
      return <span className="text-red-600">Expired {Math.abs(daysUntilExpiry)} days ago</span>
    } else if (daysUntilExpiry === 0) {
      return <span className="text-red-600">Expires today</span>
    } else if (daysUntilExpiry <= 30) {
      return <span className="text-yellow-600">{daysUntilExpiry} days</span>
    } else {
      return <span className="text-gray-600">{daysUntilExpiry} days</span>
    }
  }

  const utilizationPercentage = summary.total_vouchers > 0
    ? ((summary.used_vouchers / summary.total_vouchers) * 100).toFixed(1)
    : 0

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="text-gray-500">Loading dashboard...</div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="bg-red-50 border border-red-200 rounded-md p-4">
        <p className="text-red-800">{error}</p>
        <button
          onClick={fetchDashboardData}
          className="mt-2 px-4 py-2 bg-red-600 text-white rounded-md hover:bg-red-700"
        >
          Retry
        </button>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">Voucher Dashboard</h1>
        <button
          onClick={exportBatchesToCsv}
          className="px-4 py-2 bg-indigo-600 text-white rounded-md hover:bg-indigo-700 flex items-center gap-2"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
          </svg>
          Export CSV
        </button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-lg shadow-sm p-6 border border-gray-200">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Total Vouchers</p>
              <p className="text-3xl font-bold text-gray-900 mt-2">{summary.total_vouchers}</p>
            </div>
            <div className="bg-blue-100 rounded-full p-3">
              <svg className="w-6 h-6 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-sm p-6 border border-gray-200">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Used Vouchers</p>
              <p className="text-3xl font-bold text-gray-900 mt-2">{summary.used_vouchers}</p>
            </div>
            <div className="bg-green-100 rounded-full p-3">
              <svg className="w-6 h-6 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-sm p-6 border border-gray-200">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Remaining Vouchers</p>
              <p className="text-3xl font-bold text-gray-900 mt-2">{summary.remaining_vouchers}</p>
            </div>
            <div className={`${summary.remaining_vouchers <= 10 ? 'bg-red-100' : 'bg-yellow-100'} rounded-full p-3`}>
              <svg className={`w-6 h-6 ${summary.remaining_vouchers <= 10 ? 'text-red-600' : 'text-yellow-600'}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
          </div>
          {summary.remaining_vouchers <= 10 && (
            <p className="text-xs text-red-600 mt-2">Low stock warning!</p>
          )}
        </div>

        <div className="bg-white rounded-lg shadow-sm p-6 border border-gray-200">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Utilization</p>
              <p className="text-3xl font-bold text-gray-900 mt-2">{utilizationPercentage}%</p>
            </div>
            <div className="bg-purple-100 rounded-full p-3">
              <svg className="w-6 h-6 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
              </svg>
            </div>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-lg shadow-sm p-4 border border-gray-200">
        <div className="flex flex-wrap items-center gap-4">
          <div className="flex items-center gap-2">
            <label className="text-sm font-medium text-gray-700">Status:</label>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="border border-gray-300 rounded-md px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              <option value="all">All</option>
              <option value="active">Active</option>
              <option value="archived">Archived</option>
            </select>
          </div>

          <div className="flex items-center gap-2">
            <label className="text-sm font-medium text-gray-700">Vendor:</label>
            <input
              type="text"
              value={vendorFilter}
              onChange={(e) => setVendorFilter(e.target.value)}
              placeholder="Search vendor..."
              className="border border-gray-300 rounded-md px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div className="flex items-center gap-2">
            <label className="text-sm font-medium text-gray-700">Expiry:</label>
            <select
              value={expiryFilter}
              onChange={(e) => setExpiryFilter(e.target.value)}
              className="border border-gray-300 rounded-md px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              <option value="all">All</option>
              <option value="active">Active (30+ days)</option>
              <option value="expiring_soon">Expiring Soon (≤30 days)</option>
              <option value="expired">Expired</option>
            </select>
          </div>

          {(statusFilter !== 'all' || vendorFilter || expiryFilter !== 'all') && (
            <button
              onClick={() => {
                setStatusFilter('all')
                setVendorFilter('')
                setExpiryFilter('all')
              }}
              className="text-sm text-indigo-600 hover:text-indigo-800 font-medium"
            >
              Clear Filters
            </button>
          )}

          <div className="ml-auto text-sm text-gray-600">
            Showing {filteredBatches.length} of {batches.length} batches
          </div>
        </div>
      </div>

      {/* Batches Table */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Batch
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Vendor
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Expiry
                </th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Total
                </th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Used
                </th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Remaining
                </th>
                <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Status
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {filteredBatches.length === 0 ? (
                <tr>
                  <td colSpan="7" className="px-6 py-8 text-center text-gray-500">
                    No voucher batches found matching the current filters.
                  </td>
                </tr>
              ) : (
                filteredBatches.map((batch) => (
                  <tr key={batch.batch_id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm font-medium text-gray-900">{batch.batch_name}</div>
                      <div className="text-xs text-gray-500">ID: {batch.batch_id}</div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-900">{batch.vendor_name}</div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-900">
                        {new Date(batch.expiry_date).toLocaleDateString()}
                      </div>
                      <div className="text-xs text-gray-500">
                        {getDaysUntilExpiry(batch.expiry_date)}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm text-gray-900">
                      {batch.total_vouchers}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm text-gray-900">
                      {batch.used_vouchers}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right">
                      <span className={`text-sm font-medium ${
                        batch.remaining_vouchers <= 5
                          ? 'text-red-600'
                          : batch.remaining_vouchers <= 10
                          ? 'text-yellow-600'
                          : 'text-gray-900'
                      }`}>
                        {batch.remaining_vouchers}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-center">
                      {getStatusBadge(batch.expiry_date)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}

export default VoucherDashboardPage
