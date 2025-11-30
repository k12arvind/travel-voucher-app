# Data Models — Travel Voucher System

## TravelRequest

### Database Model (SQLAlchemy)
```python
class TravelRequest(Base):
    __tablename__ = "travel_requests"

    id: int (PK)
    employee_id: int (FK → employees.id)
    employee_name: str
    department: str
    from_city: str
    to_city: str
    departure_date: date
    return_date: date | null
    preferred_onward_time_window: str | null
    preferred_return_time_window: str | null
    status: RequestStatus (enum)
    agent_id: int | null (FK → user_accounts.id)
    remarks: str | null
    created_at: datetime
    updated_at: datetime

    # Relationships
    employee: Employee
    agent: UserAccount
    flight_options: List[FlightOption]
    ticket: Ticket | None
    activities: List[RequestActivity]
```

### RequestStatus Enum
```python
NEW
APPROVED
REJECTED
ASSIGNED_TO_AGENT
OPTIONS_SUBMITTED
OPTION_SELECTED
TICKET_ISSUED
CANCELLED
CANCELLED_REQUEST
CANCELLED_TICKET
```

### Pydantic Schemas
- **TravelRequestCreate**: Input for creating request
- **TravelRequestUpdate**: Partial update fields
- **TravelRequestBase**: Shared base fields
- **TravelRequest**: Full response with relationships

### Validation Rules
- `from_city` ≠ `to_city`
- `return_date` >= `departure_date` (if provided)
- Time windows are optional strings (e.g., "6-9 AM")

---

## FlightOption

### Database Model (SQLAlchemy)
```python
class FlightOption(Base):
    __tablename__ = "flight_options"

    id: int (PK)
    request_id: int (FK → travel_requests.id)

    # Onward leg
    onward_airline: str
    onward_flight_number: str
    onward_departure_time: str  # HH:MM format

    # Return leg
    return_airline: str
    return_flight_number: str
    return_departure_time: str  # HH:MM format

    is_selected: bool (default: False)
    created_at: datetime

    # Relationships
    travel_request: TravelRequest
    ticket: Ticket | None
```

### Pydantic Schemas
- **FlightOptionCreate**: Input for creating option
- **FlightOptionUpdate**: Partial update fields
- **FlightOptionBase**: Shared base fields (both legs)
- **FlightOption**: Full response

### Notes
- Departure times are **time-of-day only**, not full datetime
- No fare, cabin class, or arrival information (prepaid vouchers)
- Each option represents a **complete round trip**

---

## Ticket

### Database Model (SQLAlchemy)
```python
class Ticket(Base):
    __tablename__ = "tickets"

    id: int (PK)
    request_id: int (FK → travel_requests.id)
    selected_option_id: int (FK → flight_options.id)
    voucher_batch_id: int (FK → voucher_batches.id)
    pnr: str
    ticket_number: str
    final_fare_amount: float
    notes: str | null
    created_at: datetime

    # Relationships
    travel_request: TravelRequest
    selected_option: FlightOption
    voucher_batch: VoucherBatch
```

---

## VoucherBatch

### Database Model (SQLAlchemy)
```python
class VoucherBatch(Base):
    __tablename__ = "voucher_batches"

    id: int (PK)
    name: str
    vendor_name: str
    total_vouchers: int
    used_vouchers: int (default: 0)
    purchase_date: date
    expiry_date: date
    notes: str | null

    # Computed
    remaining_vouchers: int (computed: total - used)

    # Relationships
    tickets: List[Ticket]
```

### Validation Rules
- `total_vouchers` > 0
- `expiry_date` > `purchase_date`

---

## UserAccount

### Database Model (SQLAlchemy)
```python
class UserAccount(Base):
    __tablename__ = "user_accounts"

    id: int (PK)
    name: str
    email: str (unique)
    password_hash: str
    role: UserRole (enum)
    is_active: bool (default: True)
    created_at: datetime
```

### UserRole Enum
```python
TRAVEL_DEPT
TRAVEL_AGENT
FINANCE_ADMIN
```

---

## Employee

### Database Model (SQLAlchemy)
```python
class Employee(Base):
    __tablename__ = "employees"

    id: int (PK)
    name: str
    email: str (unique)
    department: str
    phone: str | null
    hashed_password: str
    is_active: bool (default: True)

    # Relationships
    travel_requests: List[TravelRequest]
```

---

## RequestActivity

### Database Model (SQLAlchemy)
```python
class RequestActivity(Base):
    __tablename__ = "request_activities"

    id: int (PK)
    request_id: int (FK → travel_requests.id)
    action: str
    from_status: str | null
    to_status: str | null
    actor: str | null  # email
    message: str | null
    created_at: datetime

    # Relationships
    request: TravelRequest
```

### Common Actions
- REQUEST_CREATED
- ASSIGNED_TO_AGENT
- OPTIONS_SUBMITTED
- OPTION_SELECTED / OPTION_APPROVED
- TICKET_ISSUED
- REQUEST_CANCELLED
- TICKET_CANCELLED
