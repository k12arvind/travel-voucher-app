import React, { useState } from 'react'
import { Link } from 'react-router-dom'
import { getTicketReport } from '../../services/travelService'

export default function TravelReportsPage() {
  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')
  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)

  const loadReport = async () => {
    setLoading(true)
    setError(null)
    try {
      const data = await getTicketReport({
        start_date: startDate || undefined,
        end_date: endDate || undefined,
      })
      setRows(data)
    } catch (err) {
      console.error('Failed to load report:', err)
      setError('Failed to load report')
    } finally {
      setLoading(false)
    }
  }

  const downloadCsv = () => {
    if (!rows.length) return

    const header = [
      'Request ID',
      'Employee',
      'Department',
      'From',
      'To',
      'Departure Date',
      'Return Date',
      'PNR',
      'Voucher Batch',
      'Notes',
      'Ticket Created At',
    ]

    const csvRows = [
      header.join(','),
      ...rows.map(r =>
        [
          r.request_id,
          `"${r.employee_name}"`,
          `"${r.department || ''}"`,
          `"${r.from_city}"`,
          `"${r.to_city}"`,
          r.departure_date,
          r.return_date || '',
          `"${r.pnr}"`,
          `"${r.voucher_batch_name || ''}"`,
          `"${(r.notes || '').replace(/"/g, '""')}"`,
          r.ticket_created_at,
        ].join(',')
      ),
    ]

    const blob = new Blob([csvRows.join('\n')], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = 'travel-tickets-report.csv'
    link.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="px-4 sm:px-6 lg:px-8">
      <div className="sm:flex sm:items-center">
        <div className="sm:flex-auto">
          <h1 className="text-3xl font-semibold text-gray-900">Travel Reports</h1>
          <p className="mt-2 text-sm text-gray-700">
            View and export ticket issuance reports
          </p>
        </div>
      </div>

      {/* Date Range Controls */}
      <div className="mt-6 bg-white shadow-sm rounded-lg p-4">
        <div className="flex flex-wrap items-end gap-3 text-sm">
          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">Start Date</label>
            <input
              type="date"
              className="border border-gray-300 rounded-md px-3 py-2"
              value={startDate}
              onChange={e => setStartDate(e.target.value)}
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">End Date</label>
            <input
              type="date"
              className="border border-gray-300 rounded-md px-3 py-2"
              value={endDate}
              onChange={e => setEndDate(e.target.value)}
            />
          </div>
          <button
            type="button"
            className="px-4 py-2 rounded-md bg-indigo-600 text-white hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed"
            onClick={loadReport}
            disabled={loading}
          >
            {loading ? 'Loading...' : 'Load Report'}
          </button>

          {rows.length > 0 && (
            <button
              type="button"
              className="px-4 py-2 rounded-md border border-gray-300 bg-white text-gray-700 hover:bg-gray-50 ml-auto"
              onClick={downloadCsv}
            >
              Download CSV
            </button>
          )}
        </div>
      </div>

      {/* Error Message */}
      {error && (
        <div className="mt-4 rounded-md bg-red-100 px-4 py-3 text-sm text-red-800">
          {error}
        </div>
      )}

      {/* Results Table */}
      {rows.length > 0 && (
        <div className="mt-6 flex flex-col">
          <div className="-my-2 -mx-4 overflow-x-auto sm:-mx-6 lg:-mx-8">
            <div className="inline-block min-w-full py-2 align-middle md:px-6 lg:px-8">
              <div className="overflow-hidden shadow ring-1 ring-black ring-opacity-5 md:rounded-lg">
                <table className="min-w-full divide-y divide-gray-300">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-3 py-3.5 text-left text-sm font-semibold text-gray-900">Request ID</th>
                      <th className="px-3 py-3.5 text-left text-sm font-semibold text-gray-900">Employee</th>
                      <th className="px-3 py-3.5 text-left text-sm font-semibold text-gray-900">Department</th>
                      <th className="px-3 py-3.5 text-left text-sm font-semibold text-gray-900">Route</th>
                      <th className="px-3 py-3.5 text-left text-sm font-semibold text-gray-900">Dates</th>
                      <th className="px-3 py-3.5 text-left text-sm font-semibold text-gray-900">PNR</th>
                      <th className="px-3 py-3.5 text-left text-sm font-semibold text-gray-900">Voucher Batch</th>
                      <th className="px-3 py-3.5 text-left text-sm font-semibold text-gray-900">Ticket Created</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200 bg-white">
                    {rows.map((row, idx) => (
                      <tr key={idx}>
                        <td className="whitespace-nowrap px-3 py-4 text-sm text-gray-900">
                          <Link
                            to={`/travel/requests/${row.request_id}`}
                            className="text-indigo-600 hover:text-indigo-900"
                          >
                            #{row.request_id}
                          </Link>
                        </td>
                        <td className="px-3 py-4 text-sm text-gray-900">
                          {row.employee_name}
                        </td>
                        <td className="px-3 py-4 text-sm text-gray-500">
                          {row.department || '-'}
                        </td>
                        <td className="px-3 py-4 text-sm text-gray-900">
                          {row.from_city} → {row.to_city}
                        </td>
                        <td className="whitespace-nowrap px-3 py-4 text-sm text-gray-500">
                          {new Date(row.departure_date).toLocaleDateString()}
                          {row.return_date && ` - ${new Date(row.return_date).toLocaleDateString()}`}
                        </td>
                        <td className="whitespace-nowrap px-3 py-4 text-sm text-gray-900 font-mono">
                          {row.pnr}
                        </td>
                        <td className="px-3 py-4 text-sm text-gray-500">
                          {row.voucher_batch_name || '-'}
                        </td>
                        <td className="whitespace-nowrap px-3 py-4 text-sm text-gray-500">
                          {new Date(row.ticket_created_at).toLocaleDateString()}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="mt-4 text-sm text-gray-700">
                Showing {rows.length} ticket{rows.length !== 1 ? 's' : ''}
              </div>
            </div>
          </div>
        </div>
      )}

      {!loading && rows.length === 0 && !error && (
        <div className="mt-8 text-center py-12 bg-white rounded-lg border border-gray-200">
          <p className="text-gray-500">No tickets found. Load a report to see results.</p>
        </div>
      )}
    </div>
  )
}
