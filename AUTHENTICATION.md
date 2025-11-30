# Authentication & Authorization Guide

## Overview

The Travel Vouchers Workflow API now includes JWT-based authentication with role-based access control (RBAC).

## User Roles

Three roles are available:

1. **TRAVEL_DEPT** - Travel Department staff
   - Can create travel requests
   - Can select flight options
   - Can issue tickets
   - Can view and manage voucher batches

2. **TRAVEL_AGENT** - Travel agents
   - Can create travel requests
   - Can submit flight options for requests
   - Cannot select options or issue tickets

3. **FINANCE_ADMIN** - Finance administrators
   - Can view and manage voucher batches
   - Full access to financial data

## Seed Users

Three default users are automatically created on first startup:

| Email | Password | Role |
|-------|----------|------|
| travel@company.com | password123 | TRAVEL_DEPT |
| agent@company.com | password123 | TRAVEL_AGENT |
| finance@company.com | password123 | FINANCE_ADMIN |

**Important:** Change these passwords in production!

## Authentication Endpoints

### Register a New User

```bash
POST /api/auth/register
Content-Type: application/json

{
  "name": "John Doe",
  "email": "john@company.com",
  "password": "securepassword",
  "role": "TRAVEL_DEPT"
}
```

Response:
```json
{
  "id": 4,
  "name": "John Doe",
  "email": "john@company.com",
  "role": "TRAVEL_DEPT",
  "is_active": true
}
```

### Login

```bash
POST /api/auth/login
Content-Type: application/json

{
  "email": "travel@company.com",
  "password": "password123"
}
```

Response:
```json
{
  "access_token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "token_type": "bearer",
  "user": {
    "id": 1,
    "name": "Travel Department Admin",
    "email": "travel@company.com",
    "role": "TRAVEL_DEPT",
    "is_active": true
  }
}
```

### Get Current User

```bash
GET /api/auth/me
Authorization: Bearer <access_token>
```

Response:
```json
{
  "id": 1,
  "name": "Travel Department Admin",
  "email": "travel@company.com",
  "role": "TRAVEL_DEPT",
  "is_active": true
}
```

### OAuth2 Token Endpoint

For Swagger UI and OAuth2-compatible clients:

```bash
POST /api/auth/token
Content-Type: application/x-www-form-urlencoded

username=travel@company.com&password=password123
```

## Using Authentication

### In API Requests

Include the JWT token in the Authorization header:

```bash
curl -X GET "http://localhost:8000/api/voucher-batches" \
  -H "Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
```

### In Swagger UI

1. Go to http://localhost:8000/docs
2. Click the "Authorize" button (lock icon)
3. Enter: `travel@company.com` (username) and `password123` (password)
4. Click "Authorize"
5. All subsequent API calls will include the token

## Protected Endpoints

### Workflow Endpoints

| Endpoint | Required Role(s) |
|----------|-----------------|
| POST /api/workflow/travel-requests | TRAVEL_DEPT or TRAVEL_AGENT |
| POST /api/workflow/submit-flight-options | TRAVEL_AGENT only |
| POST /api/workflow/select-option/{id} | TRAVEL_DEPT only |
| POST /api/workflow/issue-ticket | TRAVEL_DEPT only |

### Voucher Batches

| Endpoint | Required Role(s) |
|----------|-----------------|
| GET /api/voucher-batches | TRAVEL_DEPT or FINANCE_ADMIN |
| GET /api/voucher-batches/{id} | TRAVEL_DEPT or FINANCE_ADMIN |
| POST /api/voucher-batches | TRAVEL_DEPT or FINANCE_ADMIN |
| PUT /api/voucher-batches/{id} | TRAVEL_DEPT or FINANCE_ADMIN |
| DELETE /api/voucher-batches/{id} | TRAVEL_DEPT or FINANCE_ADMIN |

### Other Endpoints

All other endpoints (employees, travel requests, flight options, tickets) are currently accessible to any authenticated user.

## Example Workflow with Authentication

### 1. Login as Travel Agent

```bash
POST /api/auth/login
{
  "email": "agent@company.com",
  "password": "password123"
}
```

Save the `access_token` from the response.

### 2. Create a Travel Request

```bash
POST /api/workflow/travel-requests
Authorization: Bearer <token>
{
  "employee_id": 1,
  "from_city": "New York",
  "to_city": "Los Angeles",
  "departure_date": "2025-02-01",
  "return_date": "2025-02-05",
  "preferred_time_window": "Morning",
  "remarks": "Business meeting"
}
```

### 3. Submit Flight Options (as Travel Agent)

```bash
POST /api/workflow/submit-flight-options
Authorization: Bearer <token>
{
  "request_id": 1,
  "options": [
    {
      "request_id": 1,
      "airline": "United Airlines",
      "flight_number": "UA123",
      "depart_airport": "JFK",
      "arrive_airport": "LAX",
      "depart_time": "2025-02-01T08:00:00",
      "arrive_time": "2025-02-01T11:30:00",
      "fare_amount": 350.00,
      "cabin_class": "Economy"
    }
  ]
}
```

### 4. Login as Travel Department

```bash
POST /api/auth/login
{
  "email": "travel@company.com",
  "password": "password123"
}
```

### 5. Select Flight Option (as Travel Dept)

```bash
POST /api/workflow/select-option/1
Authorization: Bearer <new_token>
{
  "option_id": 1
}
```

### 6. Issue Ticket (as Travel Dept)

```bash
POST /api/workflow/issue-ticket
Authorization: Bearer <token>
{
  "request_id": 1,
  "selected_option_id": 1,
  "voucher_batch_id": 1,
  "pnr": "ABC123",
  "ticket_number": "0161234567890",
  "final_fare_amount": 350.00,
  "notes": "Ticket issued"
}
```

## Error Responses

### 401 Unauthorized

Missing or invalid token:
```json
{
  "detail": "Could not validate credentials"
}
```

### 403 Forbidden

User doesn't have required role:
```json
{
  "detail": "User must have one of these roles: TRAVEL_DEPT"
}
```

### 400 Bad Request

Inactive user:
```json
{
  "detail": "Inactive user"
}
```

## Security Notes

1. **JWT Tokens**: Tokens expire after 30 minutes (configurable in settings)
2. **Password Hashing**: Passwords are hashed using PBKDF2-SHA256 (built into Python, no external dependencies)
3. **HTTPS**: Always use HTTPS in production
4. **Secret Key**: Change `SECRET_KEY` in `.env` for production
5. **CORS**: Configure `allow_origins` appropriately for production

## Configuration

Edit `backend/.env`:

```env
SECRET_KEY=your-secret-key-change-in-production
ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=30
```

## Testing Different Roles

### As Travel Agent (can only submit options):

```bash
# Login
curl -X POST http://localhost:8000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"agent@company.com","password":"password123"}'

# Try to issue ticket (will fail with 403)
curl -X POST http://localhost:8000/api/workflow/issue-ticket \
  -H "Authorization: Bearer <token>" \
  -H "Content-Type: application/json" \
  -d '{...}'
```

### As Travel Dept (full workflow access):

```bash
# Login
curl -X POST http://localhost:8000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"travel@company.com","password":"password123"}'

# Can select options and issue tickets
```

### As Finance Admin (voucher batch access):

```bash
# Login
curl -X POST http://localhost:8000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"finance@company.com","password":"password123"}'

# Can view and manage voucher batches
curl -X GET http://localhost:8000/api/voucher-batches \
  -H "Authorization: Bearer <token>"
```
