import React, { useState, useEffect } from 'react'
import {
  getTravelSettings,
  updateTravelSettings,
  getVoucherSummary,
  getVoucherBatches,
  adminCreateVoucherBatch,
  adminUpdateVoucherBatch,
  adminDeleteVoucherBatch
} from '../../services/travelService'

const TravelSettingsPage = () => {
  const [settings, setSettings] = useState(null)
  const [summary, setSummary] = useState({
    total_vouchers: 0,
    used_vouchers: 0,
    remaining_vouchers: 0
  })
  const [batches, setBatches] = useState([])
  const [loading, setLoading] = useState(true)
  const [batchesLoading, setBatchesLoading] = useState(false)
  const [error, setError] = useState('')
  const [batchesError, setBatchesError] = useState(null)
  const [success, setSuccess] = useState('')

  // Modal state
  const [showModal, setShowModal] = useState(false)
  const [editingBatch, setEditingBatch] = useState(null)
  const [batchForm, setBatchForm] = useState({
    batch_name: '',
    vendor_name: '',
    expiry_date: '',
    total_vouchers: 0
  })

  // Settings form state
  const [settingsForm, setSettingsForm] = useState({
    max_options_per_request: 3,
    allow_agent_ticket_issue: true,
    allow_travel_dept_ticket_issue: true,
    voucher_warning_threshold: 10
  })

  useEffect(() => {
    fetchAllData()
  }, [])

  const fetchAllData = async () => {
    try {
      setLoading(true)
      setBatchesLoading(true)
      setError('')
      setBatchesError(null)

      const [settingsData, summaryData, batchesData] = await Promise.all([
        getTravelSettings(),
        getVoucherSummary(),
        getVoucherBatches()
      ])

      setSettings(settingsData)
      setSettingsForm({
        max_options_per_request: settingsData.max_options_per_request,
        allow_agent_ticket_issue: settingsData.allow_agent_ticket_issue,
        allow_travel_dept_ticket_issue: settingsData.allow_travel_dept_ticket_issue,
        voucher_warning_threshold: settingsData.voucher_warning_threshold
      })

      setSummary(summaryData)

      // Normalize batches response - support both array and wrapped objects
      let list = []
      if (Array.isArray(batchesData)) {
        list = batchesData
      } else if (Array.isArray(batchesData?.items)) {
        list = batchesData.items
      } else if (Array.isArray(batchesData?.batches)) {
        list = batchesData.batches
      }

      setBatches(list)
    } catch (err) {
      console.error('Failed to load settings data', err)
      setError('Failed to load settings data')
      setBatchesError('Failed to load voucher batches')
      setBatches([])
    } finally {
      setLoading(false)
      setBatchesLoading(false)
    }
  }

  const handleSettingsSubmit = async (e) => {
    e.preventDefault()
    try {
      setError('')
      setSuccess('')

      const updated = await updateTravelSettings(settingsForm)
      setSettings(updated)
      setSuccess('Workflow settings updated successfully')

      setTimeout(() => setSuccess(''), 3000)
    } catch (err) {
      console.error('Failed to update settings', err)
      setError('Failed to update settings')
    }
  }

  const handleOpenModal = (batch = null) => {
    if (batch) {
      setEditingBatch(batch)
      setBatchForm({
        batch_name: batch.batch_name,
        vendor_name: batch.vendor_name,
        expiry_date: batch.expiry_date,
        total_vouchers: batch.total_vouchers
      })
    } else {
      setEditingBatch(null)
      setBatchForm({
        batch_name: '',
        vendor_name: '',
        expiry_date: '',
        total_vouchers: 0
      })
    }
    setShowModal(true)
  }

  const handleCloseModal = () => {
    setShowModal(false)
    setEditingBatch(null)
    setBatchForm({
      batch_name: '',
      vendor_name: '',
      expiry_date: '',
      total_vouchers: 0
    })
  }

  const handleBatchSubmit = async (e) => {
    e.preventDefault()
    try {
      setError('')
      setSuccess('')

      // Transform form data to match backend schema
      const payload = {
        name: batchForm.batch_name.trim(),
        vendor_name: batchForm.vendor_name.trim(),
        expiry_date: batchForm.expiry_date,
        total_vouchers: batchForm.total_vouchers
        // purchase_date intentionally omitted; backend will default to today
      }

      if (editingBatch) {
        await adminUpdateVoucherBatch(editingBatch.id, payload)
        setSuccess('Voucher batch updated successfully')
      } else {
        await adminCreateVoucherBatch(payload)
        setSuccess('Voucher batch created successfully')
      }

      handleCloseModal()

      // Refresh data
      setBatchesLoading(true)
      setBatchesError(null)
      const [summaryData, batchesData] = await Promise.all([
        getVoucherSummary(),
        getVoucherBatches()
      ])
      setSummary(summaryData)

      // Normalize batches response
      let list = []
      if (Array.isArray(batchesData)) {
        list = batchesData
      } else if (Array.isArray(batchesData?.items)) {
        list = batchesData.items
      } else if (Array.isArray(batchesData?.batches)) {
        list = batchesData.batches
      }
      setBatches(list)
      setBatchesLoading(false)

      setTimeout(() => setSuccess(''), 3000)
    } catch (err) {
      console.error('Failed to save batch', err)
      setError('Failed to save voucher batch')
    }
  }

  const handleDeleteBatch = async (id) => {
    if (!window.confirm('Are you sure you want to archive this batch?')) {
      return
    }

    try {
      setError('')
      setSuccess('')

      await adminDeleteVoucherBatch(id)
      setSuccess('Voucher batch archived successfully')

      // Refresh data
      setBatchesLoading(true)
      setBatchesError(null)
      const [summaryData, batchesData] = await Promise.all([
        getVoucherSummary(),
        getVoucherBatches()
      ])
      setSummary(summaryData)

      // Normalize batches response
      let list = []
      if (Array.isArray(batchesData)) {
        list = batchesData
      } else if (Array.isArray(batchesData?.items)) {
        list = batchesData.items
      } else if (Array.isArray(batchesData?.batches)) {
        list = batchesData.batches
      }
      setBatches(list)
      setBatchesLoading(false)

      setTimeout(() => setSuccess(''), 3000)
    } catch (err) {
      console.error('Failed to delete batch', err)
      setError('Failed to archive voucher batch')
    }
  }

  if (loading) {
    return (
      <div className="px-4 sm:px-6 lg:px-8">
        <div className="text-center py-10 text-sm text-gray-500">
          Loading settings...
        </div>
      </div>
    )
  }

  const remainingVouchers = summary.remaining_vouchers
  const showWarning = settings && remainingVouchers < settings.voucher_warning_threshold

  return (
    <div className="px-4 sm:px-6 lg:px-8">
      <div className="sm:flex sm:items-center">
        <div className="sm:flex-auto">
          <h1 className="text-3xl font-semibold text-gray-900">Travel Settings</h1>
          <p className="mt-2 text-sm text-gray-700">
            Manage voucher pool and workflow configuration
          </p>
        </div>
      </div>

      {error && (
        <div className="mt-4 rounded-md bg-red-100 px-4 py-3 text-sm text-red-800">
          {error}
        </div>
      )}

      {success && (
        <div className="mt-4 rounded-md bg-green-100 px-4 py-3 text-sm text-green-800">
          {success}
        </div>
      )}

      {/* Voucher Pool Summary */}
      <div className="mt-6 bg-white shadow-sm rounded-lg p-6">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">Voucher Pool Summary</h2>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
          <div className="bg-blue-50 rounded-lg p-4">
            <div className="text-sm font-medium text-blue-600">Total Vouchers</div>
            <div className="text-2xl font-bold text-blue-900">{summary.total_vouchers}</div>
          </div>
          <div className="bg-green-50 rounded-lg p-4">
            <div className="text-sm font-medium text-green-600">Used</div>
            <div className="text-2xl font-bold text-green-900">{summary.used_vouchers}</div>
          </div>
          <div className={`rounded-lg p-4 ${showWarning ? 'bg-red-50' : 'bg-gray-50'}`}>
            <div className={`text-sm font-medium ${showWarning ? 'text-red-600' : 'text-gray-600'}`}>
              Remaining {showWarning && '⚠️'}
            </div>
            <div className={`text-2xl font-bold ${showWarning ? 'text-red-900' : 'text-gray-900'}`}>
              {remainingVouchers}
            </div>
              {showWarning && (
                <div className="text-xs text-red-600 mt-1">
                  Below warning threshold
                </div>
              )}
            </div>
          </div>
        )}

        <div className="flex justify-between items-center mb-4">
          <h3 className="text-md font-semibold text-gray-900">Voucher Batches</h3>
          <button
            type="button"
            onClick={() => handleOpenModal()}
            className="inline-flex items-center justify-center rounded-md border border-transparent bg-indigo-600 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-indigo-700"
          >
            Add Batch
          </button>
        </div>

        {batchesLoading && (
          <div className="text-xs text-slate-500 px-4 py-3">Loading voucher batches...</div>
        )}

        {batchesError && (
          <div className="text-xs text-red-600 px-4 py-3">{batchesError}</div>
        )}

        {!batchesLoading && !batchesError && (() => {
          const safeBatches = Array.isArray(batches) ? batches : []

          if (safeBatches.length === 0) {
            return (
              <div className="text-xs text-slate-500 px-4 py-3 border border-slate-200 rounded-md bg-slate-50">
                No voucher batches configured yet. Use "Add Batch" to create one.
              </div>
            )
          }

          return (
            <div className="overflow-hidden shadow ring-1 ring-black ring-opacity-5 md:rounded-lg">
              <table className="min-w-full divide-y divide-gray-300">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-3 py-3.5 text-left text-sm font-semibold text-gray-900">Batch Name</th>
                    <th className="px-3 py-3.5 text-left text-sm font-semibold text-gray-900">Vendor</th>
                    <th className="px-3 py-3.5 text-left text-sm font-semibold text-gray-900">Expiry Date</th>
                    <th className="px-3 py-3.5 text-left text-sm font-semibold text-gray-900">Total</th>
                    <th className="px-3 py-3.5 text-left text-sm font-semibold text-gray-900">Used</th>
                    <th className="px-3 py-3.5 text-left text-sm font-semibold text-gray-900">Remaining</th>
                    <th className="relative py-3.5 pl-3 pr-4 sm:pr-6">
                      <span className="sr-only">Actions</span>
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200 bg-white">
                  {safeBatches.map((batch) => (
                    <tr key={batch.id}>
                      <td className="whitespace-nowrap px-3 py-4 text-sm font-medium text-gray-900">
                        {batch.batch_name}
                      </td>
                      <td className="whitespace-nowrap px-3 py-4 text-sm text-gray-500">
                        {batch.vendor_name}
                      </td>
                      <td className="whitespace-nowrap px-3 py-4 text-sm text-gray-500">
                        {new Date(batch.expiry_date).toLocaleDateString()}
                      </td>
                      <td className="whitespace-nowrap px-3 py-4 text-sm text-gray-500">
                        {batch.total_vouchers}
                      </td>
                      <td className="whitespace-nowrap px-3 py-4 text-sm text-gray-500">
                        {batch.used_vouchers}
                      </td>
                      <td className="whitespace-nowrap px-3 py-4 text-sm text-gray-500">
                        {batch.total_vouchers - batch.used_vouchers}
                      </td>
                      <td className="relative whitespace-nowrap py-4 pl-3 pr-4 text-right text-sm font-medium sm:pr-6">
                        <button
                          type="button"
                          onClick={() => handleOpenModal(batch)}
                          className="text-indigo-600 hover:text-indigo-900 mr-4"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteBatch(batch.id)}
                          className="text-red-600 hover:text-red-900"
                        >
                          Archive
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )
        })()}
      </div>

      {/* Workflow Settings */}
      <div className="mt-6 bg-white shadow-sm rounded-lg p-6">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">Workflow Settings</h2>

        <form onSubmit={handleSettingsSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700">
              Max Options Per Request
            </label>
            <input
              type="number"
              min="1"
              max="10"
              value={settingsForm.max_options_per_request}
              onChange={(e) => setSettingsForm({ ...settingsForm, max_options_per_request: parseInt(e.target.value) })}
              className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm"
            />
            <p className="mt-1 text-xs text-gray-500">
              Maximum number of flight options agents can submit per request
            </p>
          </div>

          <div className="flex items-center">
            <input
              type="checkbox"
              id="allow_agent_ticket_issue"
              checked={settingsForm.allow_agent_ticket_issue}
              onChange={(e) => setSettingsForm({ ...settingsForm, allow_agent_ticket_issue: e.target.checked })}
              className="h-4 w-4 text-indigo-600 focus:ring-indigo-500 border-gray-300 rounded"
            />
            <label htmlFor="allow_agent_ticket_issue" className="ml-2 block text-sm text-gray-700">
              Allow agents to issue tickets
            </label>
          </div>

          <div className="flex items-center">
            <input
              type="checkbox"
              id="allow_travel_dept_ticket_issue"
              checked={settingsForm.allow_travel_dept_ticket_issue}
              onChange={(e) => setSettingsForm({ ...settingsForm, allow_travel_dept_ticket_issue: e.target.checked })}
              className="h-4 w-4 text-indigo-600 focus:ring-indigo-500 border-gray-300 rounded"
            />
            <label htmlFor="allow_travel_dept_ticket_issue" className="ml-2 block text-sm text-gray-700">
              Allow travel department to issue tickets
            </label>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700">
              Voucher Warning Threshold
            </label>
            <input
              type="number"
              min="0"
              value={settingsForm.voucher_warning_threshold}
              onChange={(e) => setSettingsForm({ ...settingsForm, voucher_warning_threshold: parseInt(e.target.value) })}
              className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm"
            />
            <p className="mt-1 text-xs text-gray-500">
              Show warning when remaining vouchers fall below this number
            </p>
          </div>

          <div className="pt-4">
            <button
              type="submit"
              className="inline-flex justify-center rounded-md border border-transparent bg-indigo-600 py-2 px-4 text-sm font-medium text-white shadow-sm hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2"
            >
              Save Settings
            </button>
          </div>
        </form>
      </div>

      {/* Modal for Add/Edit Batch */}
      {showModal && (
        <div className="fixed inset-0 z-10 overflow-y-auto">
          <div className="flex min-h-full items-end justify-center p-4 text-center sm:items-center sm:p-0">
            <div className="fixed inset-0 bg-gray-500 bg-opacity-75 transition-opacity" onClick={handleCloseModal}></div>

            <div className="relative transform overflow-hidden rounded-lg bg-white px-4 pt-5 pb-4 text-left shadow-xl transition-all sm:my-8 sm:w-full sm:max-w-lg sm:p-6">
              <div className="absolute top-0 right-0 pt-4 pr-4">
                <button
                  type="button"
                  onClick={handleCloseModal}
                  className="rounded-md bg-white text-gray-400 hover:text-gray-500"
                >
                  <span className="sr-only">Close</span>
                  <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>

              <div className="sm:flex sm:items-start">
                <div className="mt-3 text-center sm:mt-0 sm:text-left w-full">
                  <h3 className="text-lg font-semibold leading-6 text-gray-900 mb-4">
                    {editingBatch ? 'Edit Voucher Batch' : 'Add Voucher Batch'}
                  </h3>

                  <form onSubmit={handleBatchSubmit} className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700">
                        Batch Name
                      </label>
                      <input
                        type="text"
                        required
                        value={batchForm.batch_name}
                        onChange={(e) => setBatchForm({ ...batchForm, batch_name: e.target.value })}
                        className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700">
                        Vendor Name
                      </label>
                      <input
                        type="text"
                        required
                        value={batchForm.vendor_name}
                        onChange={(e) => setBatchForm({ ...batchForm, vendor_name: e.target.value })}
                        className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700">
                        Expiry Date
                      </label>
                      <input
                        type="date"
                        required
                        value={batchForm.expiry_date}
                        onChange={(e) => setBatchForm({ ...batchForm, expiry_date: e.target.value })}
                        className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700">
                        Total Vouchers
                      </label>
                      <input
                        type="number"
                        required
                        min="1"
                        value={batchForm.total_vouchers}
                        onChange={(e) => setBatchForm({ ...batchForm, total_vouchers: parseInt(e.target.value) })}
                        className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm"
                      />
                    </div>

                    <div className="mt-5 sm:mt-4 sm:flex sm:flex-row-reverse">
                      <button
                        type="submit"
                        className="inline-flex w-full justify-center rounded-md border border-transparent bg-indigo-600 px-4 py-2 text-base font-medium text-white shadow-sm hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 sm:ml-3 sm:w-auto sm:text-sm"
                      >
                        {editingBatch ? 'Update' : 'Create'}
                      </button>
                      <button
                        type="button"
                        onClick={handleCloseModal}
                        className="mt-3 inline-flex w-full justify-center rounded-md border border-gray-300 bg-white px-4 py-2 text-base font-medium text-gray-700 shadow-sm hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 sm:mt-0 sm:w-auto sm:text-sm"
                      >
                        Cancel
                      </button>
                    </div>
                  </form>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default TravelSettingsPage
