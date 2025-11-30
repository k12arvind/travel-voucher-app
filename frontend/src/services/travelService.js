import apiClient from "./apiClient";

// Create a new travel request
export async function createTravelRequest(form) {
  const payload = {
    employee_id: 1, // temporary until employee selection is wired
    employee_name: form.employee_name,
    department: form.department,
    from_city: form.origin,
    to_city: form.destination,
    departure_date: form.startDate,
    return_date: form.endDate || null,
    preferred_onward_time_window: form.preferredOnwardTimeWindow || null,
    preferred_return_time_window: form.preferredReturnTimeWindow || null,
    remarks: form.purpose,
  };

  const res = await apiClient.post("/workflow/travel-requests", payload);
  return res.data;
}

// Get dashboard statistics
export async function getDashboardData() {
  const res = await apiClient.get("/travel-dashboard");
  return res.data;
}

// Fetch a list of travel requests for listing / dashboard
// `params` can include: offset, limit, status, department, search, etc.
export async function getTravelRequests(params = {}) {
  const res = await apiClient.get("/workflow/travel-requests", {
    params,
  });
  return res.data;
}

// Get a single travel request by id
export async function getTravelRequestById(id) {
  const res = await apiClient.get(`/travel-requests/${id}`);
  return res.data;
}

// List travel requests with optional filters and pagination
export async function listTravelRequests(params = {}) {
  // params can contain { status, department, employee_name, offset, limit }
  const res = await apiClient.get("/travel-requests", {
    params
  });

  // Backend returns { items: [...], total: number, offset: number, limit: number }
  return res.data;
}

// Get requests assigned to agents
export async function getAgentAssignedRequests(offset = 0, limit = 20) {
  const res = await apiClient.get("/workflow/agent/requests", {
    params: { offset, limit }
  });
  return res.data;
}

// Get requests where agent has submitted options
export async function getAgentSubmittedOptions(offset = 0, limit = 20) {
  const res = await apiClient.get("/workflow/agent/options", {
    params: { offset, limit }
  });
  return res.data;
}

// Get flight options for a request
export async function getFlightOptionsForRequest(requestId) {
  const res = await apiClient.get("/flight-options", {
    params: { request_id: requestId }
  });
  return res.data;
}

// Submit flight options
export async function submitFlightOptions(requestId, options) {
  const res = await apiClient.post("/workflow/submit-flight-options", {
    request_id: requestId,
    options
  });
  return res.data;
}

// Select flight option
export async function selectFlightOption(requestId, optionId) {
  const res = await apiClient.post(`/workflow/select-option/${requestId}`, {
    option_id: optionId
  });
  return res.data;
}

// Approve flight option (Travel Dept)
export async function approveTravelOption(requestId, optionId) {
  const res = await apiClient.post(`/workflow/travel-requests/${requestId}/approve-option`, {
    option_id: optionId
  });
  return res.data;
}

// Issue ticket
export async function issueTicket(data) {
  const res = await apiClient.post("/workflow/issue-ticket", data);
  return res.data;
}

// Return request to agent with remarks (Travel Dept)
export async function returnToAgent(requestId, message) {
  const res = await apiClient.post(`/workflow/travel-requests/${requestId}/return-to-agent`, {
    message
  });
  return res.data;
}

// Add agent remark/comment to request (Agent)
export async function addAgentRemark(requestId, message) {
  const res = await apiClient.post(`/workflow/travel-requests/${requestId}/agent-remark`, {
    message
  });
  return res.data;
}

// Cancel travel request (Travel Dept)
export async function cancelTravelRequest(requestId, reason) {
  const res = await apiClient.post(`/workflow/travel-requests/${requestId}/cancel`, {
    reason
  });
  return res.data;
}

// Get all voucher batches
export async function getVoucherBatches() {
  const res = await apiClient.get("/voucher-batches");
  return res.data;
}

// Get voucher summary (global count across all batches)
export async function getVoucherSummary() {
  const res = await apiClient.get("/voucher-batches/summary");
  const data = res.data || {};

  // Normalize to safe numbers to avoid NaN
  return {
    total_vouchers: Number(data.total_vouchers ?? 0),
    used_vouchers: Number(data.used_vouchers ?? 0),
    remaining_vouchers: Number(data.remaining_vouchers ?? (data.total_vouchers ?? 0) - (data.used_vouchers ?? 0))
  };
}

// Get voucher usage report (detailed per-batch statistics)
export async function getVoucherUsageReport() {
  const res = await apiClient.get("/voucher-batches/usage-report");
  return res.data || [];
}

// Travel Settings (Admin only)
export async function getTravelSettings() {
  const res = await apiClient.get("/admin/travel-settings");
  return res.data;
}

export async function updateTravelSettings(payload) {
  const res = await apiClient.put("/admin/travel-settings", payload);
  return res.data;
}

// Admin voucher batch management
export async function adminCreateVoucherBatch(payload) {
  const res = await apiClient.post("/voucher-batches", payload);
  return res.data;
}

export async function adminUpdateVoucherBatch(id, payload) {
  const res = await apiClient.put(`/voucher-batches/${id}`, payload);
  return res.data;
}

export async function adminDeleteVoucherBatch(id) {
  const res = await apiClient.delete(`/voucher-batches/${id}`);
  return res.data;
}

// File upload
export async function uploadTicketPdf(file) {
  const formData = new FormData();
  formData.append("file", file);
  const res = await apiClient.post("/files/ticket-pdf", formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return res.data;
}

// Reports
export async function getTicketReport(params) {
  const res = await apiClient.get("/reports/tickets", { params });
  return res.data;
}
