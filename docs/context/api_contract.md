# API Contract — Travel Voucher System

Base URL: `http://localhost:8000/api`

## Authentication

### Register User
```
POST /auth/register
Body: { name, email, password, role }
Response: UserAccount
```

### Login
```
POST /auth/login
Body: { email, password, remember_me }
Response: { access_token, token_type, user, role }
```

### Get Current User
```
GET /auth/me
Headers: Authorization: Bearer <token>
Response: UserAccount
```

---

## Travel Requests

### Create Travel Request (Workflow)
```
POST /workflow/travel-requests
Headers: Authorization: Bearer <token>
Body: TravelRequestCreate {
  employee_id: int
  employee_name: str
  department: str
  from_city: str
  to_city: str
  departure_date: date (YYYY-MM-DD)
  return_date: date | null
  preferred_onward_time_window: str | null
  preferred_return_time_window: str | null
  remarks: str | null
}
Response: TravelRequest (with auto-assigned agent_id, status: ASSIGNED_TO_AGENT)
```

### List Travel Requests (Paginated)
```
GET /travel-requests?offset=0&limit=20&status=NEW&department=Marketing
Response: PaginatedResponse<TravelRequest> {
  items: TravelRequest[]
  total: int
  offset: int
  limit: int
}
```

### Get Single Travel Request
```
GET /travel-requests/{request_id}
Response: TravelRequest {
  id, employee_name, department,
  from_city, to_city,
  departure_date, return_date,
  preferred_onward_time_window, preferred_return_time_window,
  status, agent_id,
  created_at, updated_at,
  remarks,
  activities: RequestActivity[]
}
```

---

## Flight Options

### Submit Flight Options (Agent)
```
POST /workflow/submit-flight-options
Headers: Authorization: Bearer <token>
Body: {
  request_id: int
  options: FlightOptionCreate[] {
    request_id: int
    onward_airline: str
    onward_flight_number: str
    onward_departure_time: str (HH:MM)
    return_airline: str
    return_flight_number: str
    return_departure_time: str (HH:MM)
  }[]
}
Response: FlightOption[]
Note: Updates request status to OPTIONS_SUBMITTED
```

### Get Flight Options for Request
```
GET /flight-options?request_id={id}
Response: FlightOption[] {
  id, request_id,
  onward_airline, onward_flight_number, onward_departure_time,
  return_airline, return_flight_number, return_departure_time,
  is_selected, created_at
}
```

---

## Approval Workflow

### Approve Flight Option (Travel Dept)
```
POST /workflow/travel-requests/{request_id}/approve-option
Headers: Authorization: Bearer <token>
Body: { option_id: int }
Response: TravelRequest (with status: OPTION_SELECTED)
```

### Issue Ticket (Travel Dept)
```
POST /workflow/issue-ticket
Headers: Authorization: Bearer <token>
Body: {
  request_id: int
  selected_option_id: int
  voucher_batch_id: int | null  (auto-selected if null)
  pnr: str
  ticket_number: str
  final_fare_amount: float
  notes: str | null
}
Response: Ticket
Note: Updates request status to TICKET_ISSUED, decrements voucher count
```

---

## Agent Endpoints

### Get Assigned Requests
```
GET /workflow/agent/requests?offset=0&limit=20
Headers: Authorization: Bearer <token>
Response: PaginatedResponse<TravelRequest>
Filter: status = ASSIGNED_TO_AGENT
```

### Get Requests with Submitted Options
```
GET /workflow/agent/options?offset=0&limit=20
Headers: Authorization: Bearer <token>
Response: PaginatedResponse<TravelRequest>
Filter: agent_id = current_user.id AND status = OPTIONS_SUBMITTED
```

---

## Cancellations

### Cancel Travel Request
```
POST /workflow/travel-requests/{request_id}/cancel
Body: { message: str }
Response: TravelRequest (status: CANCELLED_REQUEST)
Note: Only if status != TICKET_ISSUED
```

### Cancel Ticket
```
POST /workflow/tickets/{ticket_id}/cancel
Body: { message: str }
Response: Ticket
Note: Re-credits voucher, sets status to CANCELLED_TICKET
```

---

## Voucher Batches

### List Voucher Batches
```
GET /voucher-batches?offset=0&limit=20
Response: PaginatedResponse<VoucherBatch>
```

### Create Voucher Batch
```
POST /voucher-batches
Body: {
  name: str
  vendor_name: str
  total_vouchers: int
  purchase_date: date
  expiry_date: date
  notes: str | null
}
Response: VoucherBatch
```

---

## Dashboard

### Get Travel Dashboard Stats
```
GET /travel-dashboard
Response: {
  total_requests, new_requests, assigned_requests,
  options_submitted, approved_requests, issued_tickets
}
```

---

## Common Response Codes
- 200: Success
- 401: Unauthorized (missing/invalid token)
- 403: Forbidden (insufficient permissions)
- 404: Not Found
- 422: Validation Error (Pydantic)
- 500: Internal Server Error
