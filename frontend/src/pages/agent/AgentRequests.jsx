import React, { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { getAgentAssignedRequests } from '../../services/travelService'
import { LoadingState, ErrorState } from '../../components/LoadingState'

export default function AgentRequests() {
  const [requests, setRequests] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [pagination, setPagination] = useState({
    offset: 0,
    limit: 20,
    total: 0
  })

  useEffect(() => {
    loadRequests()
  }, [pagination.offset])

  async function loadRequests() {
    try {
      setLoading(true)
      setError('')
      const data = await getAgentAssignedRequests(pagination.offset, pagination.limit)
      setRequests(data.items)
      setPagination(prev => ({ ...prev, total: data.total }))
    } catch (err) {
      console.error('Error fetching assigned requests:', err)
      setError('Failed to load assigned requests')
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

  if (loading) {
    return <LoadingState message="Loading assigned requests..." />
  }

  if (error) {
    return <ErrorState message={error} />
  }

  return (
    <div className="px-4 sm:px-6 lg:px-8">
      <div className="sm:flex sm:items-center">
        <div className="sm:flex-auto">
          <h1 className="text-3xl font-semibold text-gray-900">Assigned Requests</h1>
          <p className="mt-2 text-sm text-gray-700">
            Travel requests assigned to you for processing
          </p>
        </div>
      </div>

      {requests.length === 0 ? (
        <div className="mt-8 text-center py-12 bg-white rounded-lg border border-gray-200">
          <p className="text-gray-500">No requests assigned yet</p>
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
                      <th className="relative py-3.5 pl-3 pr-4 sm:pr-6">
                        <span className="sr-only">Actions</span>
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200 bg-white">
                    {requests.map((request) => (
                      <tr key={request.id}>
                        <td className="whitespace-nowrap px-3 py-4 text-sm text-gray-900">#{request.id}</td>
                        <td className="px-3 py-4 text-sm text-gray-900">
                          <div className="font-medium">{request.employee_name}</div>
                          <div className="text-gray-500 text-xs">{request.department}</div>
                        </td>
                        <td className="px-3 py-4 text-sm text-gray-900">
                          {request.from_city} → {request.to_city}
                        </td>
                        <td className="whitespace-nowrap px-3 py-4 text-sm text-gray-500">
                          {new Date(request.departure_date).toLocaleDateString()}
                          {request.return_date && ` - ${new Date(request.return_date).toLocaleDateString()}`}
                        </td>
                        <td className="whitespace-nowrap px-3 py-4 text-sm">
                          <span className="inline-flex rounded-full px-2 text-xs font-semibold leading-5 bg-yellow-100 text-yellow-800">
                            {request.status.replace(/_/g, ' ')}
                          </span>
                        </td>
                        <td className="relative whitespace-nowrap py-4 pl-3 pr-4 text-right text-sm font-medium sm:pr-6">
                          <Link
                            to={`/agent/requests/${request.id}`}
                            className="text-indigo-600 hover:text-indigo-900"
                          >
                            Submit Options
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
