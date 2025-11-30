import React, { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import {
  getTravelRequestById,
  getFlightOptionsForRequest,
  submitFlightOptions,
  addAgentRemark,
  issueTicket,
  uploadTicketPdf
} from '../../services/travelService'
import { StatusBadge } from '../../components/StatusBadge'
import { AIRLINES } from '../../constants/travelOptions'

export default function AgentRequestDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [request, setRequest] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [submitting, setSubmitting] = useState(false)

  // Flight options state (minimum 2, maximum 3)
  const [options, setOptions] = useState([
    createEmptyOption(),
    createEmptyOption()
  ])

  // Submitted options from backend
  const [flightOptions, setFlightOptions] = useState([])

  // Reply to Travel Dept state
  const [replyMessage, setReplyMessage] = useState('')
  const [sendingReply, setSendingReply] = useState(false)

  // Issue ticket state
  const [showTicketForm, setShowTicketForm] = useState(false)
  const [ticketData, setTicketData] = useState({
    pnr: '',
    notes: '',
    ticket_pdf_path: ''
  })
  const [issuingTicket, setIssuingTicket] = useState(false)
  const [ticketPdfFile, setTicketPdfFile] = useState(null)
  const [uploadingPdf, setUploadingPdf] = useState(false)

  useEffect(() => {
    loadRequest()
  }, [id])

  async function loadRequest() {
    try {
      setLoading(true)
      const data = await getTravelRequestById(Number(id))
      setRequest(data)

      // Load flight options if they've been submitted
      if (data.status === 'OPTIONS_SUBMITTED' || data.status === 'OPTION_SELECTED' || data.status === 'TICKET_ISSUED') {
        try {
          const opts = await getFlightOptionsForRequest(Number(id))
          setFlightOptions(opts)
        } catch (err) {
          console.error('Failed to load flight options', err)
        }
      }
    } catch (err) {
      console.error('Failed to load travel request', err)
      setError('Failed to load travel request.')
    } finally {
      setLoading(false)
    }
  }


  function createEmptyOption() {
    return {
      onward_airline: '',
      onward_flight_number: '',
      onward_departure_time: '',
      return_airline: '',
      return_flight_number: '',
      return_departure_time: ''
    }
  }

  function handleOptionChange(index, field, value) {
    const newOptions = [...options]
    newOptions[index][field] = value
    setOptions(newOptions)
  }

  function handleAirlineChange(index, leg, airlineCode) {
    // leg: "onward" | "return"
    // Update airline field
    const fieldName = leg === "onward" ? "onward_airline" : "return_airline";
    handleOptionChange(index, fieldName, airlineCode);

    // Auto-prefix flight number if airline is selected
    if (airlineCode) {
      const flightField =
        leg === "onward" ? "onward_flight_number" : "return_flight_number";

      setOptions(prev => {
        const next = [...prev];
        const current = next[index] || {};
        const existing = current[flightField] || "";

        // Only auto-fill if nothing entered, or replace previous airline code prefix
        const suffix = existing.replace(/^[A-Z0-9]+/i, "").trim();
        const newValue = suffix ? `${airlineCode} ${suffix}` : `${airlineCode} `;

        next[index] = {
          ...current,
          [flightField]: newValue,
        };
        return next;
      });
    }
  }

  function addOption() {
    if (options.length < 3) {
      setOptions([...options, createEmptyOption()])
    }
  }

  function removeOption(index) {
    if (options.length > 2) {
      const newOptions = options.filter((_, i) => i !== index)
      setOptions(newOptions)
    }
  }

  async function handleSubmitOptions(e) {
    e.preventDefault()
    setError('')
    setSuccess('')

    // Validate all options
    for (let i = 0; i < options.length; i++) {
      const opt = options[i]
      if (!opt.onward_airline || !opt.onward_flight_number || !opt.onward_departure_time ||
          !opt.return_airline || !opt.return_flight_number || !opt.return_departure_time) {
        setError(`Option ${i + 1} is incomplete. Please fill all fields.`)
        return
      }
    }

    try {
      setSubmitting(true)

      // Format options for backend
      const formattedOptions = options.map(opt => ({
        request_id: Number(id),
        onward_airline: opt.onward_airline,
        onward_flight_number: opt.onward_flight_number,
        onward_departure_time: opt.onward_departure_time,
        return_airline: opt.return_airline,
        return_flight_number: opt.return_flight_number,
        return_departure_time: opt.return_departure_time
      }))

      await submitFlightOptions(Number(id), formattedOptions)
      setSuccess('Flight options submitted successfully!')

      setTimeout(() => {
        navigate('/agent/requests')
      }, 1500)
    } catch (err) {
      console.error('Failed to submit options:', err)
      setError(err?.response?.data?.detail || 'Failed to submit flight options')
    } finally {
      setSubmitting(false)
    }
  }

  async function handleSendReply() {
    if (!replyMessage.trim()) {
      setError('Please enter a message')
      return
    }

    try {
      setSendingReply(true)
      setError('')

      await addAgentRemark(Number(id), replyMessage)

      setSuccess('Reply sent successfully!')
      setReplyMessage('')

      // Reload request to get updated activities
      await loadRequest()

      setTimeout(() => setSuccess(''), 3000)
    } catch (err) {
      console.error('Failed to send reply:', err)
      setError(err?.response?.data?.detail || 'Failed to send reply')
    } finally {
      setSendingReply(false)
    }
  }

  async function handleIssueTicket(e) {
    e.preventDefault()
    setError('')
    setSuccess('')

    // Validation
    if (!ticketData.pnr.trim()) {
      setError('PNR is required')
      return
    }

    try {
      setIssuingTicket(true)

      const selectedOption = flightOptions.find(opt => opt.is_selected)
      if (!selectedOption) {
        setError('No flight option has been selected by Travel Dept')
        return
      }

      // Upload PDF if a file was selected
      let pdfUrl = ticketData.ticket_pdf_path.trim()
      if (ticketPdfFile) {
        try {
          setUploadingPdf(true)
          const { url } = await uploadTicketPdf(ticketPdfFile)
          pdfUrl = url
        } catch (uploadErr) {
          console.error('PDF upload failed:', uploadErr)
          setError('Failed to upload ticket PDF')
          return
        } finally {
          setUploadingPdf(false)
        }
      }

      const payload = {
        request_id: Number(id),
        selected_option_id: selectedOption.id,
        pnr: ticketData.pnr.trim(),
        ticket_number: null,
        final_fare_amount: null,
        voucher_batch_id: null,
        notes: ticketData.notes.trim() || null,
        ticket_pdf_path: pdfUrl || null
      }

      await issueTicket(payload)

      setSuccess('Ticket issued successfully!')
      setShowTicketForm(false)

      // Reload request to get updated status
      await loadRequest()

      setTimeout(() => {
        navigate('/agent/requests')
      }, 2000)
    } catch (err) {
      console.error('Failed to issue ticket:', err)
      setError(err?.response?.data?.detail || 'Failed to issue ticket')
    } finally {
      setIssuingTicket(false)
    }
  }

  function getTravelDeptRemarks() {
    if (!request?.activities) return []
    return request.activities.filter(a =>
      a.action === 'REMARKS_TO_AGENT' && a.message
    )
  }

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto py-10">
        <p className="text-gray-600">Loading request...</p>
      </div>
    )
  }

  if (error && !request) {
    return (
      <div className="max-w-4xl mx-auto py-10">
        <p className="text-red-600 mb-4">{error}</p>
        <button
          className="px-4 py-2 rounded-md bg-indigo-600 text-white text-sm font-medium"
          onClick={() => navigate('/agent/requests')}
        >
          Back to Requests
        </button>
      </div>
    )
  }

  const travelDeptRemarks = getTravelDeptRemarks()
  const canSubmitOptions = request.status === 'ASSIGNED_TO_AGENT'
  const canIssueTicket = request.status === 'OPTION_SELECTED'
  const ticketIssued = request.status === 'TICKET_ISSUED'

  const formattedDates = request.return_date
    ? `${new Date(request.departure_date).toLocaleDateString()} - ${new Date(request.return_date).toLocaleDateString()}`
    : new Date(request.departure_date).toLocaleDateString()

  // Consistent field styling for form inputs
  const baseFieldClass =
    "h-9 w-full rounded-md border border-gray-300 bg-white px-2 text-xs " +
    "focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 " +
    "placeholder:text-gray-400"

  return (
    <div className="max-w-6xl mx-auto py-4 space-y-4">
      <button
        className="px-4 py-2 rounded-md bg-gray-100 text-gray-800 text-sm font-medium"
        onClick={() => navigate('/agent/requests')}
      >
        ← Back to Requests
      </button>

      {/* Success/Error Messages */}
      {success && (
        <div className="bg-green-50 border border-green-200 text-green-800 px-4 py-3 rounded-lg">
          {success}
        </div>
      )}

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-800 px-4 py-3 rounded-lg">
          {error}
        </div>
      )}

      {/* Request Info - Compact Layout */}
      <div className="bg-white px-5 py-3 rounded-md shadow-sm mb-4">
        <div className="flex items-center justify-between mb-2">
          <h1 className="text-base font-semibold text-gray-900">
            Travel Request #{request.id}
          </h1>
          <StatusBadge status={request.status} />
        </div>

        <div className="flex flex-wrap items-center gap-x-8 gap-y-1 text-sm text-gray-700">
          <div>
            <span className="font-medium">Employee: </span>
            <span>{request.employee_name}</span>
            {request.department && (
              <span className="text-gray-500 text-xs ml-1">
                ({request.department})
              </span>
            )}
          </div>

          <div>
            <span className="font-medium">Route: </span>
            <span>{request.from_city} → {request.to_city}</span>
          </div>

          <div>
            <span className="font-medium">Travel Dates: </span>
            <span>{formattedDates}</span>
          </div>

          {(request.preferred_onward_time_window || request.preferred_return_time_window) && (
            <div>
              <span className="font-medium">Time Windows: </span>
              <span>
                {request.preferred_onward_time_window && `Onward: ${request.preferred_onward_time_window}`}
                {request.preferred_onward_time_window && request.preferred_return_time_window && ' | '}
                {request.preferred_return_time_window && `Return: ${request.preferred_return_time_window}`}
              </span>
            </div>
          )}

          {request.remarks && (
            <div className="flex-1 min-w-[220px]">
              <span className="font-medium">Purpose: </span>
              <span>{request.remarks}</span>
            </div>
          )}
        </div>
      </div>

      {/* Travel Dept Remarks Section */}
      {travelDeptRemarks.length > 0 && (
        <div className="bg-yellow-50 border border-yellow-200 rounded-xl p-6">
          <h3 className="text-lg font-semibold text-yellow-900 mb-4">
            Remarks from Travel Department
          </h3>
          {travelDeptRemarks.map((remark) => (
            <div key={remark.id} className="mb-4 last:mb-0">
              <div className="flex items-start gap-3">
                <div className="w-2 h-2 bg-yellow-500 rounded-full mt-2"></div>
                <div className="flex-1">
                  <p className="text-yellow-900 mb-1">{remark.message}</p>
                  <p className="text-xs text-yellow-600">
                    {new Date(remark.created_at).toLocaleString()} by {remark.actor}
                  </p>
                </div>
              </div>
            </div>
          ))}

          {/* Reply Section */}
          <div className="mt-6 pt-4 border-t border-yellow-200">
            <label className="block text-sm font-medium text-yellow-900 mb-2">
              Reply to Travel Department
            </label>
            <textarea
              value={replyMessage}
              onChange={(e) => setReplyMessage(e.target.value)}
              className="w-full p-3 border border-yellow-300 rounded-md focus:outline-none focus:ring-2 focus:ring-yellow-500"
              rows={3}
              placeholder="Type your response here..."
            />
            <button
              onClick={handleSendReply}
              disabled={sendingReply || !replyMessage.trim()}
              className="mt-3 px-4 py-2 bg-yellow-600 text-white rounded-md hover:bg-yellow-700 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {sendingReply ? 'Sending...' : 'Send Reply'}
            </button>
          </div>
        </div>
      )}

      {/* Display Submitted Flight Options */}
      {flightOptions.length > 0 && (
        <div className="bg-white shadow-sm rounded-xl p-6">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">Submitted Flight Options</h2>

          {flightOptions.map((option, index) => (
            <div
              key={option.id}
              className={`border rounded-lg p-4 mb-4 ${
                option.is_selected ? 'border-green-500 bg-green-50' : 'border-gray-200'
              }`}
            >
              <div className="flex items-center justify-between mb-3">
                <h3 className="font-semibold text-gray-700">Option {index + 1}</h3>
                {option.is_selected && (
                  <span className="px-2 py-1 bg-green-600 text-white text-xs rounded-full">
                    Selected by Travel Dept
                  </span>
                )}
              </div>

              {/* Onward Journey */}
              <div className="mb-3">
                <h4 className="text-xs font-semibold text-gray-500 uppercase mb-1">Onward Journey</h4>
                <div className="flex items-center gap-3">
                  <span className="font-semibold">{option.onward_airline}</span>
                  <span className="text-sm text-gray-500">{option.onward_flight_number}</span>
                  <span className="text-sm text-gray-600">at {option.onward_departure_time}</span>
                </div>
              </div>

              {/* Return Journey */}
              <div>
                <h4 className="text-xs font-semibold text-gray-500 uppercase mb-1">Return Journey</h4>
                <div className="flex items-center gap-3">
                  <span className="font-semibold">{option.return_airline}</span>
                  <span className="text-sm text-gray-500">{option.return_flight_number}</span>
                  <span className="text-sm text-gray-600">at {option.return_departure_time}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Ticket Issued Section */}
      {ticketIssued && request.ticket && (
        <div className="bg-green-50 border border-green-200 shadow-sm rounded-xl p-6">
          <div className="flex items-center gap-2 mb-4">
            <svg className="w-6 h-6 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
            </svg>
            <h2 className="text-xl font-semibold text-green-900">Ticket Issued</h2>
          </div>

          <div className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <span className="text-green-700 font-medium">Ticket Number:</span>
              <p className="text-green-900 font-semibold">{request.ticket.ticket_number}</p>
            </div>
            <div>
              <span className="text-green-700 font-medium">PNR:</span>
              <p className="text-green-900 font-semibold">{request.ticket.pnr}</p>
            </div>
            <div>
              <span className="text-green-700 font-medium">Final Fare:</span>
              <p className="text-green-900 font-semibold">₹{request.ticket.final_fare_amount}</p>
            </div>
            <div>
              <span className="text-green-700 font-medium">Issued At:</span>
              <p className="text-green-900">{new Date(request.ticket.issued_at).toLocaleString()}</p>
            </div>
          </div>

          {request.ticket.notes && (
            <div className="mt-4">
              <span className="text-green-700 font-medium">Notes:</span>
              <p className="text-green-900 mt-1">{request.ticket.notes}</p>
            </div>
          )}
        </div>
      )}

      {/* Issue Ticket Form */}
      {canIssueTicket && !showTicketForm && (
        <div className="bg-white shadow-sm rounded-xl p-6">
          <button
            onClick={() => setShowTicketForm(true)}
            className="px-6 py-3 bg-green-600 text-white rounded-md hover:bg-green-700 font-medium"
          >
            Issue Ticket
          </button>
        </div>
      )}

      {canIssueTicket && showTicketForm && (
        <div className="bg-white shadow-sm rounded-xl p-6">
          <h2 className="text-xl font-semibold text-gray-900 mb-6">Issue Ticket</h2>

          <form onSubmit={handleIssueTicket} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                PNR *
              </label>
              <input
                type="text"
                required
                value={ticketData.pnr}
                onChange={(e) => setTicketData({ ...ticketData, pnr: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-md"
                placeholder="e.g., ABC123"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Ticket PDF (optional)
              </label>
              <input
                type="file"
                accept="application/pdf"
                onChange={(e) => {
                  const file = e.target.files?.[0]
                  setTicketPdfFile(file || null)
                }}
                className="w-full px-3 py-2 border border-gray-300 rounded-md"
              />
              {ticketPdfFile && (
                <div className="mt-1 text-xs text-gray-600">
                  Selected: {ticketPdfFile.name}
                </div>
              )}
              {ticketData.ticket_pdf_path && !ticketPdfFile && (
                <div className="mt-1 text-xs text-gray-600">
                  Current: <a href={ticketData.ticket_pdf_path} target="_blank" rel="noreferrer" className="text-indigo-600 underline">View PDF</a>
                </div>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Notes (optional)
              </label>
              <textarea
                value={ticketData.notes}
                onChange={(e) => setTicketData({ ...ticketData, notes: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-md"
                rows={3}
                placeholder="Any additional notes about the ticket..."
              />
            </div>

            <div className="flex justify-end gap-3 pt-4">
              <button
                type="button"
                onClick={() => setShowTicketForm(false)}
                className="px-4 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={issuingTicket}
                className="px-6 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {uploadingPdf ? 'Uploading PDF...' : issuingTicket ? 'Issuing Ticket...' : 'Issue Ticket'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Flight Options Form - Only show when status is ASSIGNED_TO_AGENT */}
      {canSubmitOptions && (
        <section className="mt-4">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-base font-semibold text-gray-800">Submit Flight Options</h2>
            {options.length < 3 && (
              <button
                type="button"
                onClick={addOption}
                className="px-3 py-1 text-xs rounded bg-indigo-100 text-indigo-700 hover:bg-indigo-200"
              >
                + Add Option
              </button>
            )}
          </div>

          <form onSubmit={handleSubmitOptions}>
            <div className="space-y-3">
              {options.map((option, index) => (
                <div key={index} className="bg-white px-4 py-3 rounded-md shadow-sm">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-semibold text-gray-600">
                      Option {index + 1}
                    </span>
                    {options.length > 2 && (
                      <button
                        type="button"
                        onClick={() => removeOption(index)}
                        className="text-red-600 text-xs hover:text-red-800"
                      >
                        Remove
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    {/* Onward column */}
                    <div>
                      <div className="text-[11px] font-semibold text-gray-500 mb-1 uppercase tracking-wide">
                        Onward
                      </div>
                      <div className="grid grid-cols-[1.4fr_1.2fr_1fr] gap-3 items-center">
                        {/* Airline select */}
                        <div className="flex flex-col">
                          <span className="text-[11px] text-gray-500 mb-1">Airline</span>
                          <select
                            required
                            value={option.onward_airline || ""}
                            onChange={e => handleAirlineChange(index, "onward", e.target.value)}
                            className={baseFieldClass}
                          >
                            <option value="">Select airline</option>
                            {AIRLINES.map(a => (
                              <option key={a.code} value={a.code}>
                                {a.name}
                              </option>
                            ))}
                          </select>
                        </div>

                        {/* Flight number */}
                        <div className="flex flex-col">
                          <span className="text-[11px] text-gray-500 mb-1">Flight #</span>
                          <input
                            type="text"
                            required
                            className={baseFieldClass}
                            placeholder="e.g. AI 503"
                            value={option.onward_flight_number || ""}
                            onChange={e =>
                              handleOptionChange(index, "onward_flight_number", e.target.value)
                            }
                          />
                        </div>

                        {/* Departure time */}
                        <div className="flex flex-col">
                          <span className="text-[11px] text-gray-500 mb-1">Time</span>
                          <input
                            type="time"
                            required
                            className={baseFieldClass}
                            value={option.onward_departure_time || ""}
                            onChange={e =>
                              handleOptionChange(index, "onward_departure_time", e.target.value)
                            }
                          />
                        </div>
                      </div>
                    </div>

                    {/* Return column */}
                    <div>
                      <div className="text-[11px] font-semibold text-gray-500 mb-1 uppercase tracking-wide">
                        Return
                      </div>
                      <div className="grid grid-cols-[1.4fr_1.2fr_1fr] gap-3 items-center">
                        {/* Airline select */}
                        <div className="flex flex-col">
                          <span className="text-[11px] text-gray-500 mb-1">Airline</span>
                          <select
                            required
                            value={option.return_airline || ""}
                            onChange={e => handleAirlineChange(index, "return", e.target.value)}
                            className={baseFieldClass}
                          >
                            <option value="">Select airline</option>
                            {AIRLINES.map(a => (
                              <option key={a.code} value={a.code}>
                                {a.name}
                              </option>
                            ))}
                          </select>
                        </div>

                        {/* Flight number */}
                        <div className="flex flex-col">
                          <span className="text-[11px] text-gray-500 mb-1">Flight #</span>
                          <input
                            type="text"
                            required
                            className={baseFieldClass}
                            placeholder="e.g. 6E 234"
                            value={option.return_flight_number || ""}
                            onChange={e =>
                              handleOptionChange(index, "return_flight_number", e.target.value)
                            }
                          />
                        </div>

                        {/* Departure time */}
                        <div className="flex flex-col">
                          <span className="text-[11px] text-gray-500 mb-1">Time</span>
                          <input
                            type="time"
                            required
                            className={baseFieldClass}
                            value={option.return_departure_time || ""}
                            onChange={e =>
                              handleOptionChange(index, "return_departure_time", e.target.value)
                            }
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-3 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => navigate('/agent/requests')}
                className="px-4 py-2 border border-gray-300 rounded-md text-sm text-gray-700 hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="px-4 py-2 bg-indigo-600 text-white text-sm rounded-md hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {submitting ? 'Submitting...' : 'Submit Options'}
              </button>
            </div>
          </form>
        </section>
      )}

      {/* Activity Timeline - Horizontal */}
      {request.activities && request.activities.length > 0 && (
        <div className="bg-white mt-4 rounded-md shadow-sm px-4 py-3">
          <h3 className="text-sm font-semibold text-gray-800 mb-3">
            Activity Timeline
          </h3>

          <div className="relative overflow-x-visible">
            {/* horizontal base line */}
            <div className="absolute top-4 left-0 right-0 border-t border-dashed border-gray-200 pointer-events-none" />

            <div className="relative flex flex-wrap gap-x-10 gap-y-6">
              {request.activities.map((a) => (
                <div
                  key={a.id}
                  className="relative min-w-[180px] max-w-xs"
                >
                  {/* dot */}
                  <div className="flex items-center mb-1">
                    <div className="w-3 h-3 rounded-full bg-indigo-500 border-2 border-white shadow relative z-10" />
                  </div>

                  {/* text */}
                  <div className="pt-1 text-xs text-gray-700">
                    <div className="font-semibold">
                      {a.action.replace(/_/g, ' ')}
                    </div>
                    <div className="text-[11px] text-gray-500">
                      {new Date(a.created_at).toLocaleString()}
                    </div>
                    {a.message && (
                      <div className="text-[11px] text-gray-500 mt-0.5">
                        {a.message}
                      </div>
                    )}
                    {a.actor && (
                      <div className="text-[11px] text-gray-400 mt-0.5">
                        by {a.actor}
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
