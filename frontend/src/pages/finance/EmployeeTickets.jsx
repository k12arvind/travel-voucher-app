import React, { useState, useEffect } from 'react'
import apiClient from '../../services/apiClient'

const EmployeeTickets = () => {
  const [tickets, setTickets] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [statusFilter, setStatusFilter] = useState('ALL')
  const [pagination, setPagination] = useState({
    offset: 0,
    limit: 20,
    total: 0
  })

  useEffect(() => {
    fetchTickets()
  }, [pagination.offset])

  const fetchTickets = async () => {
    try {
      setLoading(true)
      setError('')

      // Fetch tickets with pagination
      const ticketsResponse = await apiClient.get('/tickets', {
        params: {
          offset: pagination.offset,
          limit: pagination.limit
        }
      })
      const ticketsData = ticketsResponse.data.items
      setPagination(prev => ({ ...prev, total: ticketsResponse.data.total }))

      // Fetch related travel requests for each ticket
      const enrichedTickets = await Promise.all(
        ticketsData.map(async (ticket) => {
          try {
            const requestResponse = await apiClient.get(`/travel-requests/${ticket.request_id}`)
            const batchResponse = await apiClient.get(`/voucher-batches/${ticket.voucher_batch_id}`)

            return {
              ...ticket,
              travel_request: requestResponse.data,
              voucher_batch: batchResponse.data
            }
          } catch (err) {
            console.error(`Failed to fetch details for ticket ${ticket.id}`, err)
            return {
              ...ticket,
              travel_request: null,
              voucher_batch: null
            }
          }
        })
      )

      setTickets(enrichedTickets)
    } catch (err) {
      console.error('Error fetching tickets:', err)
      setError('Failed to load tickets')
    } finally {
      setLoading(false)
    }
  }

  const handlePrevPage = () => {
    setPagination(prev => ({
      ...prev,
      offset: Math.max(0, prev.offset - prev.limit)
    }))
  }

  const handleNextPage = () => {
    setPagination(prev => ({
      ...prev,
      offset: prev.offset + prev.limit
    }))
  }

  const filteredTickets = tickets.filter((ticket) => {
    if (statusFilter === 'ALL') return true
    if (statusFilter === 'TICKETED') return ticket.travel_request?.status === 'TICKET_ISSUED'
    if (statusFilter === 'CANCELLED') return ticket.travel_request?.status === 'CANCELLED'
    return true
  })

  if (loading) {
    return (
      <div className="px-4 sm:px-6 lg:px-8">
        <div className="text-center py-10">
          <p className="text-gray-600">Loading tickets...</p>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="px-4 sm:px-6 lg:px-8">
        <div className="text-center py-10">
          <p className="text-red-600">{error}</p>
          <button
            onClick={fetchTickets}
            className="mt-4 px-4 py-2 bg-indigo-600 text-white rounded-md hover:bg-indigo-700"
          >
            Retry
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="px-4 sm:px-6 lg:px-8">
      <div className="sm:flex sm:items-center sm:justify-between">
        <div className="sm:flex-auto">
          <h1 className="text-3xl font-semibold text-gray-900">Employee Tickets</h1>
          <p className="mt-2 text-sm text-gray-700">
            View all issued travel tickets
          </p>
        </div>

        <div className="mt-4 sm:mt-0">
          <label htmlFor="status-filter" className="sr-only">
            Filter by status
          </label>
          <select
            id="status-filter"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="block w-full rounded-md border-gray-300 py-2 pl-3 pr-10 text-base focus:border-indigo-500 focus:outline-none focus:ring-indigo-500 sm:text-sm"
          >
            <option value="ALL">All Tickets</option>
            <option value="TICKETED">Active Tickets</option>
            <option value="CANCELLED">Cancelled</option>
          </select>
        </div>
      </div>

      <div className="mt-8 flex flex-col">
        <div className="-my-2 -mx-4 overflow-x-auto sm:-mx-6 lg:-mx-8">
          <div className="inline-block min-w-full py-2 align-middle md:px-6 lg:px-8">
            {filteredTickets.length === 0 ? (
              <div className="text-center py-10">
                <p className="text-gray-500">No tickets found</p>
              </div>
            ) : (
              <div className="overflow-hidden shadow ring-1 ring-black ring-opacity-5 md:rounded-lg">
                <table className="min-w-full divide-y divide-gray-300">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-3 py-3.5 text-left text-sm font-semibold text-gray-900">
                        Ticket ID
                      </th>
                      <th className="px-3 py-3.5 text-left text-sm font-semibold text-gray-900">
                        Employee
                      </th>
                      <th className="px-3 py-3.5 text-left text-sm font-semibold text-gray-900">
                        Route
                      </th>
                      <th className="px-3 py-3.5 text-left text-sm font-semibold text-gray-900">
                        Travel Dates
                      </th>
                      <th className="px-3 py-3.5 text-left text-sm font-semibold text-gray-900">
                        PNR
                      </th>
                      <th className="px-3 py-3.5 text-left text-sm font-semibold text-gray-900">
                        Fare
                      </th>
                      <th className="px-3 py-3.5 text-left text-sm font-semibold text-gray-900">
                        Voucher Batch
                      </th>
                      <th className="px-3 py-3.5 text-left text-sm font-semibold text-gray-900">
                        Status
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200 bg-white">
                    {filteredTickets.map((ticket) => (
                      <tr key={ticket.id}>
                        <td className="whitespace-nowrap px-3 py-4 text-sm font-medium text-gray-900">
                          {ticket.ticket_number}
                        </td>
                        <td className="px-3 py-4 text-sm text-gray-900">
                          {ticket.travel_request ? (
                            <>
                              <div className="font-medium">{ticket.travel_request.employee_name}</div>
                              <div className="text-gray-500">{ticket.travel_request.department}</div>
                            </>
                          ) : (
                            <span className="text-gray-400">N/A</span>
                          )}
                        </td>
                        <td className="whitespace-nowrap px-3 py-4 text-sm text-gray-900">
                          {ticket.travel_request ? (
                            `${ticket.travel_request.from_city} → ${ticket.travel_request.to_city}`
                          ) : (
                            <span className="text-gray-400">N/A</span>
                          )}
                        </td>
                        <td className="whitespace-nowrap px-3 py-4 text-sm text-gray-500">
                          {ticket.travel_request ? (
                            <>
                              <div>{new Date(ticket.travel_request.departure_date).toLocaleDateString()}</div>
                              {ticket.travel_request.return_date && (
                                <div className="text-xs">
                                  to {new Date(ticket.travel_request.return_date).toLocaleDateString()}
                                </div>
                              )}
                            </>
                          ) : (
                            <span className="text-gray-400">N/A</span>
                          )}
                        </td>
                        <td className="whitespace-nowrap px-3 py-4 text-sm text-gray-500">
                          {ticket.pnr}
                        </td>
                        <td className="whitespace-nowrap px-3 py-4 text-sm font-medium text-gray-900">
                          ₹{ticket.final_fare_amount.toFixed(2)}
                        </td>
                        <td className="whitespace-nowrap px-3 py-4 text-sm text-gray-500">
                          {ticket.voucher_batch ? (
                            ticket.voucher_batch.name
                          ) : (
                            <span className="text-gray-400">N/A</span>
                          )}
                        </td>
                        <td className="whitespace-nowrap px-3 py-4 text-sm">
                          {ticket.travel_request ? (
                            <span
                              className={`inline-flex rounded-full px-2 py-1 text-xs font-semibold ${
                                ticket.travel_request.status === 'TICKET_ISSUED'
                                  ? 'bg-green-100 text-green-800'
                                  : ticket.travel_request.status === 'CANCELLED'
                                  ? 'bg-red-100 text-red-800'
                                  : 'bg-gray-100 text-gray-800'
                              }`}
                            >
                              {ticket.travel_request.status}
                            </span>
                          ) : (
                            <span className="text-gray-400">N/A</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Pagination Controls */}
      {filteredTickets.length > 0 && (
        <div className="mt-4 flex items-center justify-between border-t border-gray-200 bg-white px-4 py-3 sm:px-6">
          <div className="flex flex-1 justify-between sm:hidden">
            <button
              type="button"
              onClick={handlePrevPage}
              disabled={pagination.offset === 0}
              className="relative inline-flex items-center rounded-md border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Previous
            </button>
            <button
              type="button"
              onClick={handleNextPage}
              disabled={pagination.offset + pagination.limit >= pagination.total}
              className="relative ml-3 inline-flex items-center rounded-md border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Next
            </button>
          </div>

          <div className="hidden sm:flex sm:flex-1 sm:items-center sm:justify-between">
            <div>
              <p className="text-sm text-gray-700">
                Showing <span className="font-medium">{pagination.offset + 1}</span> to{' '}
                <span className="font-medium">
                  {Math.min(pagination.offset + pagination.limit, pagination.total)}
                </span>{' '}
                of <span className="font-medium">{pagination.total}</span> tickets
              </p>
            </div>
            <div>
              <nav className="isolate inline-flex -space-x-px rounded-md shadow-sm">
                <button
                  type="button"
                  onClick={handlePrevPage}
                  disabled={pagination.offset === 0}
                  className="relative inline-flex items-center rounded-l-md px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Previous
                </button>
                <button
                  type="button"
                  onClick={handleNextPage}
                  disabled={pagination.offset + pagination.limit >= pagination.total}
                  className="relative inline-flex items-center rounded-r-md px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Next
                </button>
              </nav>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default EmployeeTickets
