# Integration Notes – Travel Vouchers App ↔ ERP/CRM

This document is for the ERP/CRM team that will integrate with the Travel Vouchers app.

## 1. Main Integration Points

### 1.1 Employee Master

**Current State:**
- App stores basic employee info with each `TravelRequest` (employee_id, name, department)
- `employee_id` is currently an integer field

**Integration Options:**

**Option A – ERP as Source of Truth:**
- ERP provides employee lookup API
- When creating travel requests, frontend queries ERP for employee autocomplete
- Store ERP employee ID in `travel_requests.employee_id`
- Display fields (name, department) cached for convenience

**Option B – Periodic Sync:**
- ERP pushes employee master updates to this app via batch API
- This app maintains local employee cache for fast lookups

**Recommended:** Option A for real-time accuracy

### 1.2 Authentication / SSO

**Current State:**
- Simple email/password login with JWT tokens
- Three roles stored in `users.role`:
  - `TRAVEL_DEPT`
  - `TRAVEL_AGENT`
  - `FINANCE_ADMIN`

**Integration Options:**

**Option A – Keep Internal Auth:**
- Link to this app from ERP with deep links
- Users log in separately to travel app
- Simplest approach, no ERP changes needed

**Option B – SSO Integration (OAuth2 / SAML):**
- Implement OAuth2 authorization code flow
- ERP acts as identity provider
- Map ERP roles/groups to internal roles:
  ```
  ERP Group           → App Role
  ----------------------------------
  Travel_Managers     → TRAVEL_DEPT
  Travel_Agents       → TRAVEL_AGENT
  Finance_Admins      → FINANCE_ADMIN
  ```

**Option C – JWT Token from ERP:**
- ERP generates signed JWT with user info and role
- This app validates JWT signature
- Requires shared secret or public key infrastructure

**Recommended:** Option B (SSO) for production, Option A for quick integration

### 1.3 Travel Request Creation

**Current State:**
- Travel Dept creates requests directly in this app via UI
- Endpoint: `POST /api/workflow/travel-requests`

**Integration Options:**

**Option A – ERP Push (Recommended):**
- ERP calls `POST /api/workflow/travel-requests` with:
  ```json
  {
    "employee_id": 123,
    "employee_name": "John Doe",
    "department": "Engineering",
    "from_city": "Bangalore",
    "to_city": "Mumbai",
    "departure_date": "2024-12-15",
    "return_date": "2024-12-17",
    "preferred_onward_time_window": "Morning (6AM-12PM)",
    "preferred_return_time_window": "Evening (6PM-12AM)",
    "remarks": "Client meeting"
  }
  ```
- This app handles workflow, agent assignment, and ticketing
- ERP receives updates via webhooks (see 1.4)

**Option B – UI Only:**
- Requests created manually in this app
- ERP only links to travel app for travel-related operations
- Suitable for low-volume scenarios

**Option C – Hybrid:**
- Most requests created in ERP and pushed to this app
- Allow manual creation in this app for urgent cases

### 1.4 Ticket & Voucher Data Back to ERP

**Current State:**
When a ticket is issued, the system stores:
- Request ID and employee details
- Selected flight option (airline, flight number, times, PNR)
- Ticket PDF path
- Associated voucher batch and voucher number
- Issued timestamp and issued by user
- Cost information (if available)

**Integration Options:**

**Option A – ERP Polls for Tickets (Pull):**
- Endpoint: `GET /api/reports/tickets?from=YYYY-MM-DD&to=YYYY-MM-DD`
- Response includes all ticket details
- ERP calls periodically (e.g., every hour) for new tickets
- Suitable for batch reconciliation

**Option B – Webhooks (Push - Recommended):**
Add outbound webhooks from this app:

1. **On Ticket Issued:**
   ```
   POST {ERP_WEBHOOK_URL}/travel-tickets
   {
     "event": "ticket.issued",
     "timestamp": "2024-11-30T10:30:00Z",
     "ticket_id": 123,
     "request_id": 456,
     "employee_id": 789,
     "employee_name": "John Doe",
     "department": "Engineering",
     "route": "Bangalore → Mumbai",
     "departure_date": "2024-12-15",
     "return_date": "2024-12-17",
     "airline": "IndiGo (6E)",
     "pnr": "ABC123",
     "voucher_batch_id": 10,
     "voucher_number": "V-2024-001",
     "issued_by": "agent@company.com",
     "ticket_pdf_url": "https://app.company.com/api/files/tickets/123.pdf"
   }
   ```

2. **On Voucher Top-Up:**
   ```
   POST {ERP_WEBHOOK_URL}/voucher-events
   {
     "event": "voucher.topup",
     "timestamp": "2024-11-30T11:00:00Z",
     "batch_id": 10,
     "batch_name": "IndiGo Q1 2024",
     "previous_total": 100,
     "added_vouchers": 50,
     "new_total": 150,
     "performed_by": "finance@company.com"
   }
   ```

**Implementation:**
- Add webhook URL configuration in app settings
- Implement retry logic with exponential backoff
- Store webhook delivery status for monitoring

### 1.5 Cost Centres / Project Codes (Optional)

**Current State:**
- Not currently captured in travel requests

**Integration Approach:**

1. **Database Changes:**
   - Add fields to `travel_requests` table:
     - `cost_center` (VARCHAR, nullable)
     - `project_code` (VARCHAR, nullable)

2. **Frontend Changes:**
   - Add dropdowns in request creation form
   - Populate from ERP API: `GET /api/cost-centers` and `GET /api/projects`
   - Or allow ERP to pass allowed values via SSO token claims

3. **Backend Changes:**
   - Update `TravelRequestCreate` schema
   - Optional: Add validation to ensure cost center exists in ERP

4. **Reporting:**
   - Include cost center and project code in ticket reports
   - Enable grouping/filtering by these dimensions

## 2. Database Overview

**Key Tables:**

| Table | Purpose | Key Fields |
|-------|---------|-----------|
| `users` | Application users | id, email, hashed_password, role, name |
| `travel_requests` | Travel requests | id, employee_id, employee_name, department, from_city, to_city, departure_date, return_date, status |
| `flight_options` | Flight options per request | id, request_id, airline_code, flight_number, departure_time, return_airline_code, return_flight_number, return_time |
| `tickets` | Issued tickets | id, request_id, option_id, pnr, voucher_batch_id, ticket_pdf_path, issued_at, issued_by |
| `voucher_batches` | Prepaid voucher batches | id, name, vendor_name, total_vouchers, used_vouchers, expiry_date, purchase_date |
| `travel_settings` | Workflow configuration | id, max_options_per_request, agent_can_issue_ticket, travel_dept_can_issue_ticket |
| `notifications` | In-app notifications | id, user_id, title, message, created_at, is_read |
| `request_activities` | Audit trail | id, request_id, action, from_status, to_status, actor, message |

**Database Backend:**
- Development: SQLite
- **Production: PostgreSQL (recommended)**

**Connection String Format:**
```
postgresql://user:password@host:port/database
```

## 3. API Endpoints (Key Routes)

### Authentication
- `POST /api/auth/login` – Login with email/password, returns JWT token
- `POST /api/auth/register` – Register new user (admin only)
- `GET /api/auth/me` – Get current user info

### Travel Requests
- `GET /api/travel-requests` – List with filters & pagination
  - Query params: `status`, `department`, `employee_name`, `offset`, `limit`
- `POST /api/workflow/travel-requests` – Create new request
- `GET /api/travel-requests/{id}` – Get single request with details

### Workflow Operations
- `POST /api/workflow/submit-flight-options` – Agent submits options
  ```json
  {
    "request_id": 123,
    "options": [
      {
        "airline_code": "6E",
        "flight_number": "6E2345",
        "departure_time": "08:30",
        "return_airline_code": "6E",
        "return_flight_number": "6E2346",
        "return_time": "18:30"
      }
    ]
  }
  ```

- `POST /api/workflow/select-option/{request_id}` – Travel dept selects option
  ```json
  {
    "option_id": 456
  }
  ```

- `POST /api/workflow/travel-requests/{id}/return-to-agent` – Send back with remarks
  ```json
  {
    "message": "Please check flight times"
  }
  ```

- `POST /api/workflow/issue-ticket` – Issue ticket
  ```json
  {
    "request_id": 123,
    "option_id": 456,
    "pnr": "ABC123",
    "notes": "Confirmed",
    "voucher_batch_id": 10,
    "ticket_pdf_file": "<multipart upload>"
  }
  ```

- `POST /api/workflow/travel-requests/{id}/cancel` – Cancel request
  ```json
  {
    "reason": "Trip postponed"
  }
  ```

### Voucher Management
- `GET /api/voucher-batches` – List all voucher batches
  - Query params: `offset`, `limit`, `order_by`, `order_dir`
- `GET /api/voucher-batches/summary` – Aggregate totals (total/used/remaining)
- `GET /api/voucher-batches/usage-report` – Detailed per-batch report
- `POST /api/voucher-batches` – Create new batch (TRAVEL_DEPT, FINANCE_ADMIN)
- `PUT /api/voucher-batches/{id}` – Update batch
- `POST /api/voucher-batches/{id}/top-up` – Add vouchers to batch
  ```json
  {
    "additional_vouchers": 50
  }
  ```
- `DELETE /api/voucher-batches/{id}` – Delete batch

### Reports
- `GET /api/reports/tickets` – Ticket report with filters
  - Query params: `from_date`, `to_date`, `department`, `format=csv`
  - Returns JSON or CSV based on `format` parameter

### Dashboard
- `GET /api/travel-dashboard` – Travel dept dashboard stats
  ```json
  {
    "total_requests": 150,
    "new_requests": 12,
    "upcoming_travel": 8
  }
  ```

### File Uploads
- `POST /api/files/ticket-pdf` – Upload ticket PDF
  - Multipart form data with `file` field
  - Returns: `{ "file_path": "uploads/tickets/abc123.pdf" }`

## 4. Authentication & Authorization

### JWT Token Structure

**Header:**
```json
{
  "alg": "HS256",
  "typ": "JWT"
}
```

**Payload:**
```json
{
  "sub": "user@company.com",
  "user_id": 123,
  "role": "TRAVEL_DEPT",
  "exp": 1701345600
}
```

**Usage:**
- Include in requests: `Authorization: Bearer {token}`
- Token expires after `ACCESS_TOKEN_EXPIRE_MINUTES` (default: 120 min)

### Role-Based Access Control

| Endpoint Pattern | TRAVEL_DEPT | TRAVEL_AGENT | FINANCE_ADMIN |
|-----------------|-------------|--------------|---------------|
| GET /travel-requests | ✓ | ✓ (own only) | ✗ |
| POST /workflow/travel-requests | ✓ | ✗ | ✗ |
| POST /workflow/submit-flight-options | ✗ | ✓ | ✗ |
| POST /workflow/select-option | ✓ | ✗ | ✗ |
| POST /workflow/issue-ticket | ✓* | ✓* | ✗ |
| GET /voucher-batches | ✓ | ✓ (read) | ✓ |
| POST /voucher-batches | ✓ | ✗ | ✓ |
| GET /reports/tickets | ✓ | ✗ | ✓ |

*Subject to workflow settings

## 5. Deployment Considerations

### Production Requirements

1. **Database:**
   - Use PostgreSQL (not SQLite)
   - Set up regular backups
   - Enable connection pooling

2. **Security:**
   - HTTPS only (TLS 1.2+)
   - Strong `SECRET_KEY` (256-bit random)
   - Secure cookie settings
   - CORS restricted to trusted domains
   - Rate limiting enabled

3. **File Storage:**
   - Move uploads to S3/Azure Blob/GCP Storage
   - Set up CDN for ticket PDF access
   - Implement access control for PDF URLs

4. **Monitoring:**
   - Log all authentication attempts
   - Track API response times
   - Monitor voucher usage rates
   - Alert on errors and unusual patterns

5. **Audit Trail:**
   - All request state changes logged in `request_activities`
   - Voucher operations logged with user and timestamp
   - Ticket issuance tracked with issued_by field

### Scaling Considerations

- Backend is stateless, can scale horizontally
- Use Redis for session storage if needed
- Database connection pooling (e.g., PgBouncer)
- Consider read replicas for reporting queries

## 6. Integration Implementation Steps

### Phase 1: Basic Integration (1-2 weeks)
1. Set up development environment
2. Create API client / Postman collection
3. Test authentication flow
4. Implement request creation from ERP
5. Set up polling for ticket data

### Phase 2: Enhanced Integration (2-3 weeks)
1. Implement SSO (if required)
2. Add employee master lookup
3. Set up webhooks for real-time updates
4. Add cost center/project code fields
5. Implement data validation

### Phase 3: Production Readiness (1-2 weeks)
1. Security audit and penetration testing
2. Load testing and performance optimization
3. Set up monitoring and alerting
4. Create runbooks and documentation
5. User acceptance testing

## 7. Sample Integration Code

### Python Client Example

```python
import requests

class TravelAppClient:
    def __init__(self, base_url, api_key):
        self.base_url = base_url
        self.session = requests.Session()
        self.session.headers.update({
            'Authorization': f'Bearer {api_key}',
            'Content-Type': 'application/json'
        })
    
    def create_travel_request(self, employee_id, route, dates, remarks):
        """Create a new travel request from ERP"""
        payload = {
            'employee_id': employee_id,
            'employee_name': self.get_employee_name(employee_id),
            'department': self.get_employee_dept(employee_id),
            'from_city': route['from'],
            'to_city': route['to'],
            'departure_date': dates['departure'],
            'return_date': dates.get('return'),
            'remarks': remarks
        }
        
        resp = self.session.post(
            f'{self.base_url}/workflow/travel-requests',
            json=payload
        )
        resp.raise_for_status()
        return resp.json()
    
    def get_tickets(self, from_date, to_date):
        """Fetch tickets for reconciliation"""
        resp = self.session.get(
            f'{self.base_url}/reports/tickets',
            params={'from': from_date, 'to': to_date}
        )
        resp.raise_for_status()
        return resp.json()
```

## 8. Support & Next Steps

### For ERP Team

1. **Decide on Integration Approach:**
   - Authentication method (SSO vs internal)
   - Request creation flow (ERP push vs manual)
   - Data sync strategy (webhooks vs polling)

2. **Define Data Contracts:**
   - Employee ID format and mapping
   - Cost center/project code structure
   - Webhook payload formats

3. **Set Up Development Environment:**
   - Request access to staging environment
   - Obtain API credentials
   - Review API documentation at `/docs`

4. **Schedule Integration Meetings:**
   - Technical walkthrough session
   - Data mapping workshop
   - Security review
   - UAT planning

### Contact

- **Technical Lead:** [name@company.com]
- **Product Owner:** [name@company.com]
- **API Documentation:** http://localhost:8000/docs (dev) or https://travel-app.company.com/docs (prod)
