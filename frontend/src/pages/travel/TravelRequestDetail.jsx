import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
  getTravelRequestById,
  getFlightOptionsForRequest,
  approveTravelOption,
  returnToAgent,
  cancelTravelRequest
} from "../../services/travelService";
import { isTravelAdmin } from "../../services/authService";
import { StatusBadge } from "../../components/StatusBadge";
import apiClient from "../../services/apiClient";

export default function TravelRequestDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [request, setRequest] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [flightOptions, setFlightOptions] = useState([]);
  const [selectedOptionId, setSelectedOptionId] = useState(null);
  const [submittingSelection, setSubmittingSelection] = useState(false);

  // Send back to agent states
  const [sendingBack, setSendingBack] = useState(false);
  const [sendBackMessage, setSendBackMessage] = useState("");
  const [showSendBackModal, setShowSendBackModal] = useState(false);

  // Close request states
  const [closing, setClosing] = useState(false);
  const [closeReason, setCloseReason] = useState("");
  const [showCloseModal, setShowCloseModal] = useState(false);

  useEffect(() => {
    async function load() {
      try {
        setLoading(true);
        setError("");
        const data = await getTravelRequestById(Number(id));
        setRequest(data);

        // Load flight options if status indicates they should exist
        if (data.status === "OPTIONS_SUBMITTED" || data.status === "OPTION_SELECTED" || data.status === "TICKET_ISSUED") {
          try {
            const options = await getFlightOptionsForRequest(Number(id));
            setFlightOptions(options);

            // Pre-select the selected option if any
            const selected = options.find(opt => opt.is_selected);
            if (selected) {
              setSelectedOptionId(selected.id);
            }
          } catch (err) {
            console.error("Failed to load flight options", err);
          }
        }
      } catch (err) {
        console.error("Failed to load travel request", err);
        setError("Failed to load travel request.");
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [id]);

  async function handleStatusChange(newStatus) {
    setIsSubmitting(true);
    setError(null);
    setSuccessMessage("");

    try {
      const res = await apiClient.patch(
        `/workflow/travel-requests/${id}/status`,
        { status: newStatus }
      );

      setRequest(res.data);

      // Show success message
      const statusMessages = {
        APPROVED: "Request approved successfully",
        REJECTED: "Request rejected",
        ASSIGNED_TO_AGENT: "Request assigned to agent"
      };

      if (statusMessages[newStatus]) {
        setSuccessMessage(statusMessages[newStatus]);
        setTimeout(() => setSuccessMessage(""), 5000);
      }

      setError(null);
    } catch (err) {
      console.error("Failed to update status:", err);
      setError(err?.response?.data?.detail || "Failed to update status");
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleConfirmSelection() {
    if (!selectedOptionId) {
      setError("Please select a flight option first");
      return;
    }

    setSubmittingSelection(true);
    setError(null);
    setSuccessMessage("");

    try {
      const res = await approveTravelOption(Number(id), selectedOptionId);
      setRequest(res);

      // Update local state to show success
      setFlightOptions(prev => prev.map(opt => ({
        ...opt,
        is_selected: opt.id === selectedOptionId
      })));

      // Show success message
      setSuccessMessage("Flight option approved successfully! Status updated to OPTION_SELECTED.");

      // Auto-clear success message after 5 seconds
      setTimeout(() => setSuccessMessage(""), 5000);

      setError(null);
    } catch (err) {
      console.error("Failed to approve option:", err);
      setError(err?.response?.data?.detail || "Failed to approve option");
    } finally {
      setSubmittingSelection(false);
    }
  }

  async function handleSendBackToAgent() {
    if (!sendBackMessage.trim()) {
      setError("Please provide a message for the agent");
      return;
    }

    if (!window.confirm("Are you sure you want to send this request back to the agent?")) {
      return;
    }

    setSendingBack(true);
    setError(null);
    setSuccessMessage("");

    try {
      const updatedRequest = await returnToAgent(Number(id), sendBackMessage);
      setRequest(updatedRequest);

      setShowSendBackModal(false);
      setSendBackMessage("");
      setSuccessMessage("Request sent back to agent with your remarks.");
      setTimeout(() => setSuccessMessage(""), 5000);

      setError(null);
    } catch (err) {
      console.error("Failed to send back to agent:", err);
      setError(err?.response?.data?.detail || "Failed to send back to agent");
    } finally {
      setSendingBack(false);
    }
  }

  async function handleCloseRequest() {
    if (!closeReason.trim()) {
      setError("Please provide a reason for closing this request");
      return;
    }

    if (!window.confirm("Are you sure you want to close this request? This action cannot be undone.")) {
      return;
    }

    setClosing(true);
    setError(null);
    setSuccessMessage("");

    try {
      await cancelTravelRequest(Number(id), closeReason);

      // Reload request to update status
      const updatedRequest = await getTravelRequestById(Number(id));
      setRequest(updatedRequest);

      setShowCloseModal(false);
      setCloseReason("");
      setSuccessMessage("Request closed successfully.");
      setTimeout(() => setSuccessMessage(""), 5000);

      setError(null);
    } catch (err) {
      console.error("Failed to close request:", err);
      setError(err?.response?.data?.detail || "Failed to close request");
    } finally {
      setClosing(false);
    }
  }

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto py-10">
        <p className="text-gray-600">Loading travel request...</p>
      </div>
    );
  }

  if (error && !request) {
    return (
      <div className="max-w-4xl mx-auto py-10">
        <p className="text-red-600 mb-4">{error || "Travel request not found."}</p>
        <button
          className="px-4 py-2 rounded-md bg-indigo-600 text-white text-sm font-medium"
          onClick={() => navigate("/travel/requests")}
        >
          Back to Requests
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto py-10 space-y-6">
      <button
        className="px-4 py-2 rounded-md bg-gray-100 text-gray-800 text-sm font-medium"
        onClick={() => navigate("/travel/requests")}
      >
        ← Back to Requests
      </button>

      {/* Success Message */}
      {successMessage && (
        <div className="bg-green-50 border border-green-200 text-green-800 px-4 py-3 rounded-lg flex items-center justify-between">
          <div className="flex items-center">
            <svg className="w-5 h-5 mr-2" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
            </svg>
            <span>{successMessage}</span>
          </div>
          <button
            onClick={() => setSuccessMessage("")}
            className="text-green-600 hover:text-green-800"
          >
            <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
            </svg>
          </button>
        </div>
      )}

      {/* Error Message */}
      {error && (
        <div className="bg-red-50 border border-red-200 text-red-800 px-4 py-3 rounded-lg flex items-center justify-between">
          <div className="flex items-center">
            <svg className="w-5 h-5 mr-2" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
            </svg>
            <span>{error}</span>
          </div>
          <button
            onClick={() => setError("")}
            className="text-red-600 hover:text-red-800"
          >
            <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
            </svg>
          </button>
        </div>
      )}

      <div className="bg-white shadow-sm rounded-xl p-6 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-xl font-semibold text-gray-900">
              Travel Request #{request.id}
            </h1>
            <p className="text-sm text-gray-500">
              Created on {new Date(request.created_at).toLocaleDateString()}
            </p>
          </div>
          <StatusBadge status={request.status} />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <h2 className="text-sm font-semibold text-gray-500 uppercase tracking-wide">
              Employee
            </h2>
            <p className="mt-1 text-gray-900">{request.employee_name}</p>
            {request.department && (
              <p className="text-sm text-gray-500">{request.department}</p>
            )}
          </div>

          <div>
            <h2 className="text-sm font-semibold text-gray-500 uppercase tracking-wide">
              Route
            </h2>
            <p className="mt-1 text-gray-900">
              {request.from_city} → {request.to_city}
            </p>
          </div>

          <div>
            <h2 className="text-sm font-semibold text-gray-500 uppercase tracking-wide">
              Dates
            </h2>
            <p className="mt-1 text-gray-900">
              {new Date(request.departure_date).toLocaleDateString()}{" "}
              {request.return_date &&
                `– ${new Date(request.return_date).toLocaleDateString()}`}
            </p>
          </div>

          {request.preferred_onward_time_window && (
            <div>
              <h2 className="text-sm font-semibold text-gray-500 uppercase tracking-wide">
                Preferred Onward Time
              </h2>
              <p className="mt-1 text-gray-900">
                {request.preferred_onward_time_window}
              </p>
            </div>
          )}

          {request.preferred_return_time_window && (
            <div>
              <h2 className="text-sm font-semibold text-gray-500 uppercase tracking-wide">
                Preferred Return Time
              </h2>
              <p className="mt-1 text-gray-900">
                {request.preferred_return_time_window}
              </p>
            </div>
          )}
        </div>

        {request.remarks && (
          <div>
            <h2 className="text-sm font-semibold text-gray-500 uppercase tracking-wide mb-1">
              Remarks / Purpose
            </h2>
            <p className="text-gray-900 whitespace-pre-line">
              {request.remarks}
            </p>
          </div>
        )}

        {/* Workflow Action Buttons */}
        {isTravelAdmin() && request.status === "NEW" && (
          <div className="mt-6 pt-6 border-t">
            <h3 className="text-sm font-semibold text-gray-700 mb-3">Actions</h3>
            <div className="flex gap-3">
              <button
                onClick={() => handleStatusChange("APPROVED")}
                disabled={isSubmitting}
                className="px-4 py-2 rounded bg-green-600 text-white hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isSubmitting ? "Processing..." : "Approve"}
              </button>
              <button
                onClick={() => handleStatusChange("REJECTED")}
                disabled={isSubmitting}
                className="px-4 py-2 rounded bg-red-600 text-white hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isSubmitting ? "Processing..." : "Reject"}
              </button>
              <button
                onClick={() => handleStatusChange("ASSIGNED_TO_AGENT")}
                disabled={isSubmitting}
                className="px-4 py-2 rounded bg-indigo-600 text-white hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isSubmitting ? "Processing..." : "Send to Agent"}
              </button>
            </div>
          </div>
        )}

        {/* Metadata */}
        <div className="mt-6 pt-6 border-t text-xs text-gray-500">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <span className="font-medium">Created:</span>{" "}
              {new Date(request.created_at).toLocaleString()}
            </div>
            <div>
              <span className="font-medium">Last Updated:</span>{" "}
              {new Date(request.updated_at).toLocaleString()}
            </div>
          </div>
        </div>
      </div>

      {/* Flight Options Section */}
      {flightOptions.length > 0 && (
        <div className="bg-white shadow-sm rounded-xl p-6">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">Flight Options</h2>

          {flightOptions.map((option) => (
            <div
              key={option.id}
              className={`border rounded-lg p-4 mb-4 ${
                selectedOptionId === option.id
                  ? 'border-indigo-500 bg-indigo-50'
                  : option.is_selected
                  ? 'border-green-500 bg-green-50'
                  : 'border-gray-200'
              }`}
            >
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  {option.is_selected && (
                    <span className="inline-block px-2 py-1 bg-green-600 text-white text-xs rounded-full mb-2">
                      Selected
                    </span>
                  )}

                  {/* Onward Journey */}
                  <div className="mb-3">
                    <h4 className="text-xs font-semibold text-gray-500 uppercase mb-1">Onward Journey</h4>
                    <div className="flex items-center gap-3">
                      <h3 className="font-semibold text-base">{option.onward_airline}</h3>
                      <span className="text-sm text-gray-500">{option.onward_flight_number}</span>
                      <span className="text-sm text-gray-600">at {option.onward_departure_time}</span>
                    </div>
                  </div>

                  {/* Return Journey */}
                  <div>
                    <h4 className="text-xs font-semibold text-gray-500 uppercase mb-1">Return Journey</h4>
                    <div className="flex items-center gap-3">
                      <h3 className="font-semibold text-base">{option.return_airline}</h3>
                      <span className="text-sm text-gray-500">{option.return_flight_number}</span>
                      <span className="text-sm text-gray-600">at {option.return_departure_time}</span>
                    </div>
                  </div>
                </div>

                {isTravelAdmin() && request.status === "OPTIONS_SUBMITTED" && (
                  <div className="ml-4">
                    <input
                      type="radio"
                      name="flight_option"
                      checked={selectedOptionId === option.id}
                      onChange={() => setSelectedOptionId(option.id)}
                      className="w-5 h-5 text-indigo-600"
                    />
                  </div>
                )}
              </div>
            </div>
          ))}

          {/* Action buttons for Travel Admin when OPTIONS_SUBMITTED */}
          {isTravelAdmin() && request.status === "OPTIONS_SUBMITTED" && (
            <div className="mt-6 flex flex-wrap gap-3">
              <button
                onClick={handleConfirmSelection}
                disabled={submittingSelection || !selectedOptionId}
                className="px-4 py-2 bg-indigo-600 text-white rounded hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {submittingSelection ? "Processing..." : "Confirm Selection"}
              </button>
              <button
                onClick={() => setShowSendBackModal(true)}
                disabled={sendingBack}
                className="px-4 py-2 bg-yellow-600 text-white rounded hover:bg-yellow-700 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Send Back to Agent
              </button>
              <button
                onClick={() => setShowCloseModal(true)}
                disabled={closing}
                className="px-4 py-2 bg-gray-600 text-white rounded hover:bg-gray-700 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Close Request
              </button>
            </div>
          )}

          {/* Action buttons for Travel Admin when OPTION_SELECTED */}
          {isTravelAdmin() && request.status === "OPTION_SELECTED" && (
            <div className="mt-6 flex flex-wrap gap-3">
              <button
                onClick={() => setShowSendBackModal(true)}
                disabled={sendingBack}
                className="px-4 py-2 bg-yellow-600 text-white rounded hover:bg-yellow-700 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Send Back to Agent
              </button>
              <button
                onClick={() => setShowCloseModal(true)}
                disabled={closing}
                className="px-4 py-2 bg-gray-600 text-white rounded hover:bg-gray-700 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Close Request
              </button>
            </div>
          )}
        </div>
      )}

      {/* Ticket Information - Display when TICKET_ISSUED */}
      {request.status === "TICKET_ISSUED" && request.ticket && (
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

          {request.ticket.ticket_pdf_path && (
            <div className="mt-4">
              <a
                href={request.ticket.ticket_pdf_path}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center px-4 py-2 bg-green-600 text-white rounded hover:bg-green-700"
              >
                <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
                Download Ticket PDF
              </a>
            </div>
          )}
        </div>
      )}

      {/* Activity Timeline */}
      {request.activities && request.activities.length > 0 && (
        <div className="bg-white shadow-sm rounded-xl p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">
            Activity Timeline
          </h2>
          <ol className="relative border-l border-gray-200">
            {request.activities.map((a) => (
              <li key={a.id} className="mb-4 ml-4">
                <div className="absolute w-3 h-3 bg-indigo-500 rounded-full mt-1.5 -left-1.5 border border-white" />
                <time className="mb-1 text-xs font-normal leading-none text-gray-400">
                  {new Date(a.created_at).toLocaleString()}
                </time>
                <p className="text-sm font-semibold text-gray-900">
                  {a.action.replace(/_/g, " ")}
                </p>
                {a.message && (
                  <p className="text-sm text-gray-600">{a.message}</p>
                )}
                {a.actor && (
                  <p className="text-xs text-gray-400 mt-1">
                    by {a.actor}
                  </p>
                )}
              </li>
            ))}
          </ol>
        </div>
      )}

      {/* Send Back to Agent Modal */}
      {showSendBackModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 max-w-md w-full mx-4">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">
              Send Back to Agent
            </h3>
            <p className="text-sm text-gray-600 mb-4">
              Provide remarks explaining why the options are not suitable. The request will go back to ASSIGNED_TO_AGENT status.
            </p>
            <textarea
              value={sendBackMessage}
              onChange={(e) => setSendBackMessage(e.target.value)}
              className="w-full p-2 border rounded-md mb-4"
              rows={4}
              placeholder="E.g., Please provide earlier flight options, or consider alternative airlines..."
            />
            <div className="flex justify-end gap-3">
              <button
                onClick={() => {
                  setShowSendBackModal(false);
                  setSendBackMessage("");
                }}
                disabled={sendingBack}
                className="px-4 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50 disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                onClick={handleSendBackToAgent}
                disabled={sendingBack || !sendBackMessage.trim()}
                className="px-4 py-2 bg-yellow-600 text-white rounded-md hover:bg-yellow-700 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {sendingBack ? "Sending..." : "Send to Agent"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Close Request Modal */}
      {showCloseModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 max-w-md w-full mx-4">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">
              Close Travel Request
            </h3>
            <p className="text-sm text-gray-600 mb-4">
              Provide a reason for closing this request. This will mark it as CANCELLED_REQUEST.
            </p>
            <textarea
              value={closeReason}
              onChange={(e) => setCloseReason(e.target.value)}
              className="w-full p-2 border rounded-md mb-4"
              rows={4}
              placeholder="E.g., No suitable options available, or employee cancelled travel plan..."
            />
            <div className="flex justify-end gap-3">
              <button
                onClick={() => {
                  setShowCloseModal(false);
                  setCloseReason("");
                }}
                disabled={closing}
                className="px-4 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50 disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                onClick={handleCloseRequest}
                disabled={closing || !closeReason.trim()}
                className="px-4 py-2 bg-gray-600 text-white rounded-md hover:bg-gray-700 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {closing ? "Closing..." : "Close Request"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
