# Architecture Overview – Travel Vouchers App

## 1. High-Level Diagram (Logical)

```
┌─────────────────────────────────────────────────────────────┐
│                     Frontend (React SPA)                     │
│                                                              │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐     │
│  │ Travel Dept  │  │ Travel Agent │  │ Finance/Admin│     │
│  │   Layout     │  │   Layout     │  │   Layout     │     │
│  └──────────────┘  └──────────────┘  └──────────────┘     │
│                                                              │
│         │                  │                  │              │
│         └──────────────────┴──────────────────┘              │
│                            │                                 │
│                    React Router                              │
│                    API Client                                │
└────────────────────────────┬────────────────────────────────┘
                             │
                   HTTP/REST (JSON)
                             │
┌────────────────────────────┴────────────────────────────────┐
│                   Backend (FastAPI)                          │
│                                                              │
│  ┌──────────────────────────────────────────────────────┐  │
│  │                  API Routers                         │  │
│  │  • auth       • workflow    • vouchers              │  │
│  │  • travel_requests          • reports               │  │
│  │  • files      • notifications                       │  │
│  └──────────────────────────────────────────────────────┘  │
│                            │                                 │
│  ┌──────────────────────────────────────────────────────┐  │
│  │              Business Logic Layer                    │  │
│  │  • State machine validation                          │  │
│  │  • Workflow guards                                   │  │
│  │  • Voucher allocation                                │  │
│  └──────────────────────────────────────────────────────┘  │
│                            │                                 │
│  ┌──────────────────────────────────────────────────────┐  │
│  │           SQLAlchemy ORM & Models                    │  │
│  │  • User        • TravelRequest    • FlightOption    │  │
│  │  • Ticket      • VoucherBatch     • TravelSettings  │  │
│  └──────────────────────────────────────────────────────┘  │
└────────────────────────────┬────────────────────────────────┘
                             │
                         SQL Queries
                             │
┌────────────────────────────┴────────────────────────────────┐
│              Database (PostgreSQL / SQLite)                  │
└──────────────────────────────────────────────────────────────┘
```

## 2. Frontend Architecture

### Technology Stack
- **Framework:** React 18 with Vite bundler
- **Routing:** React Router v6
- **Styling:** Tailwind CSS
- **State Management:** React Context API (AuthContext)
- **HTTP Client:** Axios (via apiClient)

### Directory Structure

```
frontend/src/
├── components/          # Reusable UI components
│   ├── NotificationBell.jsx
│   ├── StatusBadge.jsx
│   └── AppErrorBoundary.jsx
├── contexts/           # React contexts
│   └── AuthContext.jsx # Authentication state
├── layouts/            # Role-based layouts
│   ├── TravelDeptLayout.jsx
│   ├── AgentLayout.jsx
│   └── FinanceLayout.jsx
├── pages/              # Page components
│   ├── travel/        # Travel department pages
│   │   ├── TravelRequests.jsx
│   │   ├── CreateRequest.jsx
│   │   ├── TravelRequestDetail.jsx
│   │   ├── TravelDashboard.jsx
│   │   ├── TravelSettingsPage.jsx
│   │   └── TravelReportsPage.jsx
│   ├── agent/         # Agent pages
│   │   ├── AgentRequests.jsx
│   │   ├── AgentRequestDetail.jsx
│   │   └── AgentOptionsSubmitted.jsx
│   └── finance/       # Finance pages
│       ├── VoucherBatches.jsx
│       ├── VoucherDashboardPage.jsx
│       └── EmployeeTickets.jsx
├── services/          # API client services
│   ├── apiClient.js   # Axios instance with auth
│   ├── authService.js # Login, logout, token mgmt
│   └── travelService.js # All API calls
├── constants/
│   └── travelOptions.js # Airlines, cities
└── App.jsx            # Main app with routing
```

### Key Patterns

**1. Role-Based Layouts**
Each role has its own layout component with:
- Custom navigation links
- Role-specific header information
- Automatic redirection if unauthorized

**2. Protected Routes**
```jsx
<ProtectedRoute roleCheck={isTravelAdmin}>
  <TravelDeptLayout />
</ProtectedRoute>
```

**3. API Client with Interceptors**
- Automatically adds JWT token to requests
- Handles 401 responses (logout + redirect)
- Centralizes error handling

**4. Context-Based Auth**
```jsx
const { user, logout } = useAuth()
```

### UX Features

**Travel Dept:**
- Dashboard with statistics cards
- Request list with status filters and search
- Compact option review interface
- Settings page for workflow configuration
- Reports with CSV export

**Agent:**
- Assigned requests queue
- Compact flight options submission form:
  - Airline dropdowns with IATA codes
  - Flight number with auto-prefix
  - Time pickers with validation
  - Date validation (no past, max 6 months)
- Options submitted history

**Finance & Admin:**
- Voucher Dashboard with summary cards
- Filters (status, vendor, expiry)
- Batches table with color-coded warnings
- CSV export functionality
- Employee tickets page

## 3. Backend Architecture

### Technology Stack
- **Framework:** FastAPI (Python 3.12)
- **ORM:** SQLAlchemy 2.0
- **Migrations:** Alembic
- **Authentication:** JWT (via python-jose)
- **Validation:** Pydantic v2
- **Database:** PostgreSQL (prod) / SQLite (dev)

### Directory Structure

```
backend/app/
├── api/                    # API route handlers
│   ├── auth.py            # Login, register, token refresh
│   ├── workflow.py        # Main workflow operations
│   ├── travel_requests.py # Request CRUD
│   ├── flight_options.py  # Flight options
│   ├── vouchers.py        # Voucher batch management
│   ├── tickets.py         # Ticket operations
│   ├── reports.py         # Reporting and CSV export
│   ├── files.py           # File upload handling
│   ├── notifications.py   # Notification system
│   ├── travel_admin.py    # Settings management
│   └── travel_dashboard.py # Dashboard stats
├── core/                   # Core utilities
│   ├── config.py          # Environment configuration
│   └── security.py        # Auth dependencies, password hashing
├── crud/                   # Database operations (if needed)
├── db/                     # Database setup
│   └── base.py            # Database session management
├── models/                 # SQLAlchemy models
│   ├── user_account.py
│   ├── travel_request.py
│   ├── flight_option.py
│   ├── ticket.py
│   ├── voucher_batch.py
│   ├── travel_settings.py
│   ├── notification.py
│   └── request_activity.py
├── schemas/                # Pydantic schemas
│   ├── user.py
│   ├── travel_request.py
│   ├── flight_option.py
│   ├── ticket.py
│   ├── voucher_batch.py
│   └── pagination.py
├── services/               # Business logic
│   └── workflow_service.py
└── main.py                 # FastAPI app creation & config
```

### Key Modules

**1. main.py**
- FastAPI app creation
- CORS configuration
- Router mounting
- Static file serving for uploads

**2. api/workflow.py**
The heart of the application, implementing the travel request lifecycle:
- `POST /workflow/travel-requests` – Create request
- `POST /workflow/submit-flight-options` – Agent submits options
- `POST /workflow/select-option/{id}` – Travel dept selects option
- `POST /workflow/travel-requests/{id}/return-to-agent` – Send back with remarks
- `POST /workflow/travel-requests/{id}/cancel` – Cancel request
- `POST /workflow/issue-ticket` – Issue ticket (voucher decrement)

**3. api/vouchers.py**
Voucher batch management:
- CRUD operations for batches
- Top-up functionality
- Summary aggregation
- Usage report generation

**4. core/security.py**
Authentication and authorization:
- `get_password_hash()` – Bcrypt hashing
- `verify_password()` – Password verification
- `create_access_token()` – JWT generation
- `get_current_user()` – Dependency for protected routes
- `require_any_role()` – Role-based access control

**5. models/travel_request.py**
Core domain model with state machine:
```python
class RequestStatus(str, Enum):
    NEW = "NEW"
    ASSIGNED_TO_AGENT = "ASSIGNED_TO_AGENT"
    OPTIONS_SUBMITTED = "OPTIONS_SUBMITTED"
    OPTION_SELECTED = "OPTION_SELECTED"
    TICKET_ISSUED = "TICKET_ISSUED"
    CANCELLED_REQUEST = "CANCELLED_REQUEST"
    NO_SUITABLE_OPTIONS = "NO_SUITABLE_OPTIONS"
```

## 4. State Machine & Workflow

### Travel Request Lifecycle

```
       NEW
        │
        ↓
 ASSIGNED_TO_AGENT ←─────┐ (return to agent)
        │                │
        ↓                │
 OPTIONS_SUBMITTED ──────┘
        │
        ├──→ NO_SUITABLE_OPTIONS (close)
        │
        ├──→ CANCELLED_REQUEST (cancel)
        │
        ↓
 OPTION_SELECTED
        │
        ↓
  TICKET_ISSUED (final)
```

### Workflow Guards

The system enforces state transitions:

| From Status | To Status | Who Can Do It | Guards |
|------------|-----------|---------------|---------|
| NEW | ASSIGNED_TO_AGENT | System (auto) | - |
| ASSIGNED_TO_AGENT | OPTIONS_SUBMITTED | Agent | Must have 1-N options |
| OPTIONS_SUBMITTED | ASSIGNED_TO_AGENT | Travel Dept | Can add remarks |
| OPTIONS_SUBMITTED | NO_SUITABLE_OPTIONS | Travel Dept | - |
| OPTIONS_SUBMITTED | CANCELLED_REQUEST | Travel Dept | Must provide reason |
| OPTIONS_SUBMITTED | OPTION_SELECTED | Travel Dept | Must select valid option |
| OPTION_SELECTED | TICKET_ISSUED | Agent or Travel Dept | Must provide PNR, PDF, voucher |

### Voucher Management

**Allocation Strategy:**
- Currently: Auto-select batch with remaining vouchers and latest expiry
- Future: Allow user to select specific batch

**Tracking:**
- Each ticket linked to voucher batch via `ticket.voucher_batch_id`
- `voucher_batch.used_vouchers` incremented on ticket issuance
- `remaining_vouchers` computed field: `total_vouchers - used_vouchers`

## 5. Security & Authorization

### Authentication Flow

1. User submits email + password to `POST /api/auth/login`
2. Backend verifies credentials
3. Backend generates JWT with user_id and role
4. Frontend stores token in localStorage
5. Frontend includes token in all subsequent requests: `Authorization: Bearer {token}`
6. Backend validates token on each request via `get_current_user` dependency

### Role-Based Access Control

Implemented using FastAPI dependencies:

```python
def require_any_role(*allowed_roles: UserRole):
    def dependency(current_user: UserAccount = Depends(get_current_user)):
        if current_user.role not in allowed_roles:
            raise HTTPException(status_code=403, detail="Not authorized")
        return current_user
    return dependency

# Usage
@router.post("/workflow/travel-requests")
def create_request(
    current_user: UserAccount = Depends(require_any_role(UserRole.TRAVEL_DEPT))
):
    ...
```

### Password Security
- Passwords hashed using bcrypt
- Never stored or transmitted in plain text
- Minimum strength requirements (can be added)

### Token Expiry
- Default: 120 minutes (configurable via `ACCESS_TOKEN_EXPIRE_MINUTES`)
- No refresh token implementation (can be added)

## 6. Data Validation

### Frontend Validation
- Date range checks (no past, max 6 months)
- Required field validation
- Format validation (email, PNR)

### Backend Validation
- Pydantic schemas enforce types and constraints
- Field validators for date logic:
  ```python
  @field_validator('departure_date')
  @classmethod
  def validate_departure_date(cls, v: date) -> date:
      if v < date.today():
          raise ValueError("Departure date cannot be in the past")
      if v > date.today() + timedelta(days=180):
          raise ValueError("Departure date cannot be more than 6 months from today")
      return v
  ```
- Model validators for cross-field checks (e.g., return_date >= departure_date)

## 7. File Handling

**Upload Flow:**
1. Frontend uploads PDF via `POST /api/files/ticket-pdf` (multipart/form-data)
2. Backend validates file type and size
3. File saved to `backend/uploads/tickets/{uuid}.pdf`
4. Returns file path
5. File path stored in `ticket.ticket_pdf_path`

**Access Control:**
- Currently: Direct file serving via FastAPI static files
- Production: Should use signed URLs (S3/Azure/GCP)

## 8. Notifications

**Current Implementation:**
- Simple notification model: `id, user_id, title, message, created_at, is_read`
- Endpoint: `GET /api/notifications`
- Mark as read: `PUT /api/notifications/{id}/read`

**Frontend:**
- `NotificationBell` component in navigation
- Shows unread count badge
- Polls periodically (can be upgraded to WebSockets)

## 9. Reporting & Analytics

**Ticket Report:**
- Endpoint: `GET /api/reports/tickets?from=YYYY-MM-DD&to=YYYY-MM-DD&format=csv`
- Returns JSON or CSV
- Includes: employee, department, route, dates, airline, PNR, voucher info

**Voucher Usage Report:**
- Endpoint: `GET /api/voucher-batches/usage-report`
- Per-batch statistics: total, used, remaining, first/last usage dates

**Dashboard Stats:**
- Endpoint: `GET /api/travel-dashboard`
- Returns: total_requests, new_requests, upcoming_travel

## 10. Error Handling

### Backend
- HTTP exceptions with appropriate status codes:
  - 400: Bad Request (validation errors)
  - 401: Unauthorized (missing/invalid token)
  - 403: Forbidden (insufficient permissions)
  - 404: Not Found (resource doesn't exist)
  - 422: Unprocessable Entity (Pydantic validation)
  - 500: Internal Server Error

### Frontend
- API client intercepts errors
- Shows user-friendly error messages
- Redirects to login on 401
- Error boundary catches React errors

## 11. Testing Strategy

**Backend Testing:**
- Unit tests: Business logic and validators
- Integration tests: API endpoints
- Use pytest fixtures for database setup

**Frontend Testing:**
- Component tests: React Testing Library
- E2E tests: Playwright or Cypress

*(Test suites are under development)*

## 12. Performance Considerations

**Backend:**
- Database connection pooling via SQLAlchemy
- Pagination on all list endpoints (default: 20 items)
- Eager loading of relationships to avoid N+1 queries
- Indexes on frequently queried fields (status, employee_id, dates)

**Frontend:**
- Code splitting by route
- Lazy loading of heavy components
- Debounced search inputs
- Caching of static data (airlines, cities)

## 13. Deployment Architecture

```
┌─────────────────────────────────────────────────────────┐
│                    Load Balancer                        │
│                   (nginx / ALB)                         │
└────────────┬────────────────────────┬───────────────────┘
             │                        │
             │                        │
┌────────────┴──────────┐   ┌────────┴──────────────────┐
│   Frontend (Static)   │   │  Backend API Servers      │
│   - React build       │   │  - Uvicorn workers        │
│   - Served by nginx   │   │  - Auto-scaling group     │
│   - CDN cached        │   │  - Health checks          │
└───────────────────────┘   └────────┬──────────────────┘
                                     │
                            ┌────────┴──────────┐
                            │   PostgreSQL      │
                            │   - Primary       │
                            │   - Read Replicas │
                            └───────────────────┘
```

## 14. Future Enhancements

**Priority 1:**
- WebSocket support for real-time notifications
- Email notifications on status changes
- Advanced search with Elasticsearch
- Audit log viewer in UI

**Priority 2:**
- Multi-tenancy support (multiple organizations)
- Approval workflows (manager approval before agent assignment)
- Budget tracking per department
- Integration with calendar systems (Google Calendar, Outlook)

**Priority 3:**
- Mobile app (React Native)
- Chatbot for request creation
- ML-based flight recommendation
- Historical price analysis

## 15. Maintenance & Operations

**Database Migrations:**
- Use Alembic for schema changes
- Always test migrations on staging first
- Keep rollback scripts ready

**Monitoring:**
- Log all state transitions
- Track API response times
- Monitor voucher utilization rates
- Alert on low voucher inventory

**Backup Strategy:**
- Daily database backups
- Retain for 30 days
- Test restore process quarterly

**Code Quality:**
- Linting: flake8 (Python), ESLint (JavaScript)
- Formatting: Black (Python), Prettier (JavaScript)
- Type checking: MyPy (Python), TypeScript (optional)

---

**Document Version:** 1.0  
**Last Updated:** 2024-11-30  
**Maintained By:** Development Team
