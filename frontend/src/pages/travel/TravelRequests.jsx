import React, { useState, useEffect, useMemo } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { listTravelRequests } from '../../services/travelService'
import { StatusBadge } from '../../components/StatusBadge'

const TravelRequests = () => {
  const [searchParams] = useSearchParams()
  const initialFilter = searchParams.get('filter') || 'all'

  const [requests, setRequests] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [statusFilter, setStatusFilter] = useState(initialFilter)
  const [filters, setFilters] = useState({
    status: '',
    department: '',
    search: ''
  })
  const [pagination, setPagination] = useState({
    offset: 0,
    limit: 20,
    total: 0
  })
  const [search, setSearch] = useState('')
  const [sortBy, setSortBy] = useState('created_desc')
  const [onlyUpcoming, setOnlyUpcoming] = useState(false)

  const statusCounts = useMemo(() => {
    const counts = {
      all: requests.length,
      new: 0,
      assigned: 0,
      optionsSubmitted: 0,
      awaitingTicket: 0,
      ticketsIssued: 0,
      closed: 0
    }

    for (const r of requests) {
      switch (r.status) {
        case 'NEW':
          counts.new++
          break
        case 'ASSIGNED_TO_AGENT':
          counts.assigned++
          break
        case 'OPTIONS_SUBMITTED':
          counts.optionsSubmitted++
          break
        case 'OPTION_SELECTED':
          counts.awaitingTicket++
          break
        case 'TICKET_ISSUED':
          counts.ticketsIssued++
          break
        case 'CANCELLED_REQUEST':
        case 'CANCELLED_TICKET':
          counts.closed++
          break
        default:
          break
      }
    }

    return counts
  }, [requests])

  const summaryStats = useMemo(() => {
    const now = new Date()
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1)

    return {
      totalOpen: requests.filter(r => !['CANCELLED_REQUEST', 'CANCELLED_TICKET'].includes(r.status)).length,
      awaitingOptions: requests.filter(r => r.status === 'ASSIGNED_TO_AGENT').length,
      awaitingTicket: requests.filter(r => r.status === 'OPTION_SELECTED').length,
      ticketsThisMonth: requests.filter(r =>
        r.status === 'TICKET_ISSUED' && new Date(r.updated_at || r.created_at) >= startOfMonth
      ).length
    }
  }, [requests])

  const filteredRequests = useMemo(() => {
    if (statusFilter === 'all') return requests

    return requests.filter(r => {
      switch (statusFilter) {
        case 'new':
          return r.status === 'NEW'
        case 'assigned':
          return r.status === 'ASSIGNED_TO_AGENT'
        case 'optionsSubmitted':
          return r.status === 'OPTIONS_SUBMITTED'
        case 'awaitingTicket':
          return r.status === 'OPTION_SELECTED'
        case 'ticketsIssued':
          return r.status === 'TICKET_ISSUED'
        case 'closed':
          return ['CANCELLED_REQUEST', 'CANCELLED_TICKET'].includes(r.status)
        case 'upcoming': {
          // Filter for upcoming travel in next 7 days
          const now = new Date()
          const sevenDaysFromNow = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000)
          const departureDate = new Date(r.departure_date)
          return departureDate >= now && departureDate <= sevenDaysFromNow
        }
        default:
          return true
      }
    })
  }, [requests, statusFilter])

  const filteredBySearch = useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q) return filteredRequests

    return filteredRequests.filter(r => {
      const haystack = [
        r.employee_name,
        r.department,
        r.from_city,
        r.to_city,
        r.remarks,
        r.ticket?.pnr,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()

      return haystack.includes(q)
    })
  }, [filteredRequests, search])

  const sortedRequests = useMemo(() => {
    const list = [...filteredBySearch]

    switch (sortBy) {
      case 'departure_asc':
        list.sort((a, b) => new Date(a.departure_date) - new Date(b.departure_date))
        break
      case 'last_updated_desc':
        list.sort((a, b) => new Date(b.updated_at || b.created_at) - new Date(a.updated_at || a.created_at))
        break
      case 'created_desc':
      default:
        list.sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
        break
    }

    return list
  }, [filteredBySearch, sortBy])

  const finalRequests = useMemo(() => {
    if (!onlyUpcoming) return sortedRequests

    const now = new Date()
    const sevenDaysAhead = new Date()
    sevenDaysAhead.setDate(now.getDate() + 7)

    return sortedRequests.filter(r => {
      const dep = new Date(r.departure_date)
      return dep >= now && dep <= sevenDaysAhead
    })
  }, [sortedRequests, onlyUpcoming])

  useEffect(() => {
    fetchRequests()
  }, [pagination.offset])

  const fetchRequests = async () => {
    try {
      setLoading(true)
      setError('')

      const data = await listTravelRequests({
        status: filters.status || undefined,
        department: filters.department || undefined,
        employee_name: filters.search || undefined,
        offset: pagination.offset,
        limit: pagination.limit
      })

      // Backend returns: { items: [...], total: number, offset: number, limit: number }
      const items = Array.isArray(data) ? data : data.items || []
      const totalCount = typeof data.total === 'number' ? data.total : items.length

      setRequests(items)
      setPagination(prev => ({ ...prev, total: totalCount }))
    } catch (err) {
      console.error('Failed to load travel requests', err)
      setError('Failed to load travel requests')
    } finally {
      setLoading(false)
    }
  }

  const handleApplyFilters = () => {
    setPagination(prev => ({ ...prev, offset: 0 }))
    fetchRequests()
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

  return (
    <div className="px-4 sm:px-6 lg:px-8">
      <div className="sm:flex sm:items-center">
        <div className="sm:flex-auto">
          <h1 className="text-3xl font-semibold text-gray-900">Travel Requests</h1>
          <p className="mt-2 text-sm text-gray-700">
            Manage all travel requests and their status
          </p>
        </div>
        <div className="mt-4 sm:mt-0 sm:ml-16 sm:flex-none">
          <Link
            to="/travel/create"
            className="inline-flex items-center justify-center rounded-md border border-transparent bg-indigo-600 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-indigo-700"
          >
            New Request
          </Link>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="bg-white overflow-hidden shadow rounded-lg">
          <div className="p-5">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <div className="rounded-md bg-indigo-500 p-3">
                  <svg className="h-6 w-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                  </svg>
                </div>
              </div>
              <div className="ml-5 w-0 flex-1">
                <dl>
                  <dt className="text-sm font-medium text-gray-500 truncate">Total Open Requests</dt>
                  <dd className="text-3xl font-semibold text-gray-900">{summaryStats.totalOpen}</dd>
                </dl>
              </div>
            </div>
          </div>
        </div>

        <div className="bg-white overflow-hidden shadow rounded-lg">
          <div className="p-5">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <div className="rounded-md bg-yellow-500 p-3">
                  <svg className="h-6 w-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                </div>
              </div>
              <div className="ml-5 w-0 flex-1">
                <dl>
                  <dt className="text-sm font-medium text-gray-500 truncate">Awaiting Options</dt>
                  <dd className="text-3xl font-semibold text-gray-900">{summaryStats.awaitingOptions}</dd>
                </dl>
              </div>
            </div>
          </div>
        </div>

        <div className="bg-white overflow-hidden shadow rounded-lg">
          <div className="p-5">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <div className="rounded-md bg-orange-500 p-3">
                  <svg className="h-6 w-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 5v2m0 4v2m0 4v2M5 5a2 2 0 00-2 2v3a2 2 0 110 4v3a2 2 0 002 2h14a2 2 0 002-2v-3a2 2 0 110-4V7a2 2 0 00-2-2H5z" />
                  </svg>
                </div>
              </div>
              <div className="ml-5 w-0 flex-1">
                <dl>
                  <dt className="text-sm font-medium text-gray-500 truncate">Awaiting Ticket</dt>
                  <dd className="text-3xl font-semibold text-gray-900">{summaryStats.awaitingTicket}</dd>
                </dl>
              </div>
            </div>
          </div>
        </div>

        <div className="bg-white overflow-hidden shadow rounded-lg">
          <div className="p-5">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <div className="rounded-md bg-green-500 p-3">
                  <svg className="h-6 w-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                </div>
              </div>
              <div className="ml-5 w-0 flex-1">
                <dl>
                  <dt className="text-sm font-medium text-gray-500 truncate">Tickets This Month</dt>
                  <dd className="text-3xl font-semibold text-gray-900">{summaryStats.ticketsThisMonth}</dd>
                </dl>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Search and Sort */}
      <div className="mt-6 flex flex-wrap items-center gap-3 mb-4">
        <input
          type="text"
          placeholder="Search by employee, city, department, PNR..."
          className="border rounded-md px-3 py-2 text-sm flex-1 min-w-[250px]"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <select
          className="border rounded-md px-3 py-2 text-sm"
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value)}
        >
          <option value="created_desc">Newest first</option>
          <option value="departure_asc">Earliest departure</option>
          <option value="last_updated_desc">Last updated</option>
        </select>
        <label className="flex items-center gap-2 text-xs text-slate-600 ml-auto">
          <input
            type="checkbox"
            checked={onlyUpcoming}
            onChange={(e) => setOnlyUpcoming(e.target.checked)}
          />
          Show only trips starting in next 7 days
        </label>
      </div>

      {/* Filters */}
      <div className="mt-2 bg-white shadow-sm rounded-lg p-4">
        <div className="flex flex-wrap gap-3 items-end">
          <div>
            <label className="text-xs font-medium text-gray-500">Status</label>
            <select
              value={filters.status}
              onChange={(e) => setFilters({ ...filters, status: e.target.value })}
              className="mt-1 border rounded-md px-2 py-1 text-sm"
            >
              <option value="">All</option>
              <option value="NEW">New</option>
              <option value="APPROVED">Approved</option>
              <option value="REJECTED">Rejected</option>
              <option value="ASSIGNED_TO_AGENT">Assigned to Agent</option>
              <option value="OPTIONS_SUBMITTED">Options Submitted</option>
              <option value="OPTION_SELECTED">Option Selected</option>
              <option value="TICKET_ISSUED">Ticketed</option>
              <option value="CANCELLED_REQUEST">Cancelled</option>
            </select>
          </div>

          <div>
            <label className="text-xs font-medium text-gray-500">Department</label>
            <input
              type="text"
              value={filters.department}
              onChange={(e) => setFilters({ ...filters, department: e.target.value })}
              className="mt-1 border rounded-md px-2 py-1 text-sm"
              placeholder="e.g. Marketing"
            />
          </div>

          <div className="flex-1">
            <label className="text-xs font-medium text-gray-500">Search</label>
            <input
              type="text"
              value={filters.search}
              onChange={(e) => setFilters({ ...filters, search: e.target.value })}
              className="mt-1 border rounded-md px-2 py-1 text-sm w-full"
              placeholder="Employee or route"
            />
          </div>

          <button
            type="button"
            className="px-4 py-2 rounded-md bg-indigo-600 text-white text-sm hover:bg-indigo-700"
            onClick={handleApplyFilters}
          >
            Apply
          </button>
        </div>
      </div>

      {/* Status Filter Chips */}
      <div className="mt-6 flex flex-wrap gap-2 text-xs">
        {[
          ['all', `All (${statusCounts.all})`],
          ['new', `New (${statusCounts.new})`],
          ['assigned', `Assigned (${statusCounts.assigned})`],
          ['optionsSubmitted', `Options Submitted (${statusCounts.optionsSubmitted})`],
          ['awaitingTicket', `Awaiting Ticket (${statusCounts.awaitingTicket})`],
          ['ticketsIssued', `Tickets Issued (${statusCounts.ticketsIssued})`],
          ['closed', `Closed (${statusCounts.closed})`]
        ].map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setStatusFilter(key)}
            className={
              'px-3 py-1 rounded-full border ' +
              (statusFilter === key
                ? 'bg-slate-900 text-white border-slate-900'
                : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50')
            }
          >
            {label}
          </button>
        ))}
      </div>

      {error && (
        <div className="mt-4 rounded-md bg-red-100 px-4 py-3 text-sm text-red-800">
          {error}
        </div>
      )}

      {loading ? (
        <div className="mt-8 text-center py-10 text-sm text-gray-500">
          Loading travel requests...
        </div>
      ) : finalRequests.length === 0 ? (
        <div className="mt-8 text-center py-10 text-sm text-gray-500">
          No travel requests found.
        </div>
      ) : (
        <div className="mt-8 flex flex-col">
        <div className="-my-2 -mx-4 overflow-x-auto sm:-mx-6 lg:-mx-8">
          <div className="inline-block min-w-full py-2 align-middle md:px-6 lg:px-8">
            <div className="overflow-hidden shadow ring-1 ring-black ring-opacity-5 md:rounded-lg">
              <table className="min-w-full divide-y divide-gray-300">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-3 py-3.5 text-left text-sm font-semibold text-gray-900">ID</th>
                    <th className="px-3 py-3.5 text-left text-sm font-semibold text-gray-900">Employee</th>
                    <th className="px-3 py-3.5 text-left text-sm font-semibold text-gray-900">Route</th>
                    <th className="px-3 py-3.5 text-left text-sm font-semibold text-gray-900">Dates</th>
                    <th className="px-3 py-3.5 text-left text-sm font-semibold text-gray-900">Status</th>
                    <th className="px-3 py-3.5 text-left text-sm font-semibold text-gray-900">Created</th>
                    <th className="relative py-3.5 pl-3 pr-4 sm:pr-6">
                      <span className="sr-only">Actions</span>
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200 bg-white">
                  {finalRequests.map((request) => (
                    <tr key={request.id}>
                      <td className="whitespace-nowrap px-3 py-4 text-sm text-gray-900">#{request.id}</td>
                      <td className="px-3 py-4 text-sm text-gray-900">
                        <div className="font-medium">{request.employee_name}</div>
                        <div className="text-gray-500 text-xs">{request.department}</div>
                        {request.preferred_time_window && (
                          <div className="text-gray-400 text-xs mt-1">
                            🕒 {request.preferred_time_window}
                          </div>
                        )}
                      </td>
                      <td className="px-3 py-4 text-sm text-gray-900">
                        {request.from_city} → {request.to_city}
                      </td>
                      <td className="whitespace-nowrap px-3 py-4 text-sm text-gray-500">
                        <div className="flex items-center gap-2">
                          <span>
                            {new Date(request.departure_date).toLocaleDateString()}
                            {request.return_date && ` - ${new Date(request.return_date).toLocaleDateString()}`}
                          </span>
                          {(() => {
                            const today = new Date()
                            const depDate = new Date(request.departure_date)
                            today.setHours(0, 0, 0, 0)
                            depDate.setHours(0, 0, 0, 0)
                            return today.getTime() === depDate.getTime()
                          })() && (
                            <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-red-100 text-red-800">
                              Today
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="whitespace-nowrap px-3 py-4 text-sm">
                        <StatusBadge status={request.status} />
                      </td>
                      <td className="whitespace-nowrap px-3 py-4 text-sm text-gray-500">
                        {new Date(request.created_at).toLocaleDateString()}
                      </td>
                      <td className="relative whitespace-nowrap py-4 pl-3 pr-4 text-right text-sm font-medium sm:pr-6">
                        <Link
                          to={`/travel/requests/${request.id}`}
                          className="text-indigo-600 hover:text-indigo-900"
                        >
                          View
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Pagination Controls */}
            <div className="flex items-center justify-between border-t border-gray-200 bg-white px-4 py-3 sm:px-6 mt-4">
              <div className="flex flex-1 justify-between sm:hidden">
                <button
                  onClick={handlePrevPage}
                  disabled={pagination.offset === 0}
                  className="relative inline-flex items-center rounded-md border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Previous
                </button>
                <button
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
                    of <span className="font-medium">{pagination.total}</span> results
                  </p>
                </div>
                <div>
                  <nav className="isolate inline-flex -space-x-px rounded-md shadow-sm">
                    <button
                      onClick={handlePrevPage}
                      disabled={pagination.offset === 0}
                      className="relative inline-flex items-center rounded-l-md px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      Previous
                    </button>
                    <button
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
          </div>
        </div>
        </div>
      )}
    </div>
  )
}

export default TravelRequests
