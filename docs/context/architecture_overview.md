# Architecture Overview — Travel Voucher System

## System Summary
3-role workflow system managing corporate travel vouchers:
- **Travel Department**: Creates requests, approves options, issues tickets
- **Travel Agent**: Receives assignments, submits flight options
- **Finance Admin**: Manages voucher batches

## Backend Architecture (FastAPI)

### Directory Structure
```
backend/
├── app/
│   ├── main.py              # Application entry point
│   ├── api/                 # API route handlers
│   │   ├── auth.py
│   │   ├── workflow.py      # Core workflow endpoints
│   │   ├── travel_requests.py
│   │   ├── flight_options.py
│   │   ├── tickets.py
│   │   └── vouchers.py
│   ├── models/              # SQLAlchemy ORM models
│   │   ├── travel_request.py
│   │   ├── flight_option.py
│   │   ├── ticket.py
│   │   ├── user_account.py
│   │   └── voucher_batch.py
│   ├── schemas/             # Pydantic validation schemas
│   ├── core/                # Security, config
│   ├── db/                  # Database setup
│   └── services/            # Business logic (if any)
```

### Key Backend Layers
1. **Models**: SQLAlchemy ORM entities with relationships
2. **Schemas**: Pydantic models for request/response validation
3. **API Routes**: FastAPI endpoints with dependency injection
4. **Security**: JWT token auth, role-based access control
5. **Activity Logging**: RequestActivity tracks all state changes

### Critical Backend Patterns
- Auto-seeding default users on startup
- model_rebuild() for Pydantic forward reference resolution
- Automatic agent assignment on request creation
- Activity logging on every status change

## Frontend Architecture (React + Vite)

### Directory Structure
```
frontend/
├── src/
│   ├── main.jsx
│   ├── App.jsx
│   ├── pages/
│   │   ├── travel/          # Travel Dept pages
│   │   │   ├── CreateRequest.jsx
│   │   │   ├── TravelRequests.jsx
│   │   │   └── TravelRequestDetail.jsx
│   │   ├── agent/           # Agent pages
│   │   │   ├── AgentRequests.jsx
│   │   │   ├── AgentRequestDetail.jsx
│   │   │   └── AgentOptionsSubmitted.jsx
│   │   └── finance/         # Finance pages
│   ├── services/
│   │   ├── apiClient.js     # Axios instance
│   │   ├── authService.js
│   │   └── travelService.js
│   ├── contexts/
│   │   └── AuthContext.jsx
│   ├── layouts/
│   └── components/
```

### Key Frontend Patterns
- React Context for authentication state
- Protected routes by role
- Centralized API client with token injection
- Form state management with useState
- Success/error banner components

## Database Design

### Core Entities
1. **UserAccount**: Authentication + roles
2. **Employee**: Travel requestors
3. **TravelRequest**: Round-trip travel details + preferences
4. **FlightOption**: Two-leg flight option (onward + return)
5. **Ticket**: Issued ticket with PNR
6. **VoucherBatch**: Prepaid voucher inventory
7. **RequestActivity**: Audit trail

### Key Relationships
- TravelRequest → Employee (many-to-one)
- TravelRequest → UserAccount[agent] (many-to-one)
- TravelRequest → FlightOptions (one-to-many)
- TravelRequest → Ticket (one-to-one)
- Ticket → VoucherBatch (many-to-one)
- TravelRequest → Activities (one-to-many)

## Data Flow

### Request Creation
```
Travel Dept UI → POST /api/workflow/travel-requests
→ Create TravelRequest (status: NEW)
→ Auto-assign to agent (status: ASSIGNED_TO_AGENT)
→ Log activities
→ Return request data
```

### Option Submission
```
Agent UI → POST /api/workflow/submit-flight-options
→ Create multiple FlightOptions
→ Update request status to OPTIONS_SUBMITTED
→ Log activity
→ Return options
```

### Option Approval
```
Travel Dept UI → POST /api/workflow/travel-requests/{id}/approve-option
→ Mark selected option as is_selected
→ Update request status to OPTION_SELECTED
→ Log activity
→ Return updated request
```

## Security Model
- OAuth2 password flow with JWT tokens
- Role-based endpoint protection via dependencies
- require_travel_dept, require_travel_agent decorators
- Tokens stored in HTTP-only cookies (refresh) + localStorage (access)

## Status State Machine
```
NEW
 ↓
ASSIGNED_TO_AGENT
 ↓
OPTIONS_SUBMITTED
 ↓
OPTION_SELECTED
 ↓
TICKET_ISSUED

(can branch to CANCELLED_REQUEST or CANCELLED_TICKET)
```
