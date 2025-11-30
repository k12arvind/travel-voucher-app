# Travel Voucher Workflow Guide

## Overview

This document describes the complete workflow for managing prepaid air-travel vouchers, from travel request creation to ticket issuance.

## Workflow Steps

### 1. Setup: Create Employees and Voucher Batches

Before processing travel requests, ensure you have:

**Create an Employee:**
```bash
POST /api/employees
{
  "name": "John Doe",
  "email": "john.doe@company.com",
  "department": "Sales",
  "phone": "+1-555-0123",
  "password": "secure_password"
}
```

**Create a Voucher Batch:**
```bash
POST /api/voucher-batches
{
  "name": "Q1 2025 Batch",
  "vendor_name": "United Airlines",
  "total_vouchers": 100,
  "purchase_date": "2025-01-01",
  "expiry_date": "2025-12-31",
  "notes": "Corporate travel vouchers for Q1"
}
```

### 2. Employee Creates Travel Request

Status: **NEW**

```bash
POST /api/workflow/travel-requests
{
  "employee_id": 1,
  "from_city": "New York",
  "to_city": "Los Angeles",
  "departure_date": "2025-02-01",
  "return_date": "2025-02-05",
  "preferred_time_window": "Morning flights preferred",
  "remarks": "Attending tech conference"
}
```

### 3. Travel Agent Submits Flight Options

Status: **NEW** → **OPTIONS_SUBMITTED**

The travel agent researches available flights and submits multiple options:

```bash
POST /api/workflow/submit-flight-options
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
    },
    {
      "request_id": 1,
      "airline": "Delta",
      "flight_number": "DL456",
      "depart_airport": "JFK",
      "arrive_airport": "LAX",
      "depart_time": "2025-02-01T10:00:00",
      "arrive_time": "2025-02-01T13:30:00",
      "fare_amount": 380.00,
      "cabin_class": "Economy"
    },
    {
      "request_id": 1,
      "airline": "American Airlines",
      "flight_number": "AA789",
      "depart_airport": "JFK",
      "arrive_airport": "LAX",
      "depart_time": "2025-02-01T14:00:00",
      "arrive_time": "2025-02-01T17:30:00",
      "fare_amount": 320.00,
      "cabin_class": "Economy"
    }
  ]
}
```

### 4. Travel Department Selects Option

Status: **OPTIONS_SUBMITTED** → **OPTION_SELECTED**

The travel department reviews the options and selects the preferred one:

```bash
POST /api/workflow/select-option/1
{
  "option_id": 1
}
```

This marks the chosen flight option with `is_selected: true` and updates the travel request status.

### 5. Travel Agent Issues Ticket

Status: **OPTION_SELECTED** → **TICKET_ISSUED**

Once the option is selected, the travel agent books the ticket and records the details:

```bash
POST /api/workflow/issue-ticket
{
  "request_id": 1,
  "selected_option_id": 1,
  "voucher_batch_id": 1,
  "pnr": "ABC123",
  "ticket_number": "0161234567890",
  "final_fare_amount": 350.00,
  "notes": "Ticket issued via corporate voucher"
}
```

**What happens automatically:**
- Ticket record is created with all booking details
- `used_vouchers` in the VoucherBatch is incremented by 1
- Travel request status is updated to TICKET_ISSUED
- The selected flight option remains marked as selected

### 6. Monitoring and Reporting

**Check Voucher Batch Status:**
```bash
GET /api/voucher-batches/1
```
Response includes:
- `total_vouchers`: 100
- `used_vouchers`: 1
- `remaining_vouchers`: 99 (computed field)

**View All Travel Requests:**
```bash
GET /api/travel-requests
```

**View Travel Request with Details:**
```bash
GET /api/travel-requests/1
```

**View All Tickets:**
```bash
GET /api/tickets
```

## Status Flow Diagram

```
NEW
 ↓
 → Agent submits flight options
 ↓
OPTIONS_SUBMITTED
 ↓
 → Travel dept selects option
 ↓
OPTION_SELECTED
 ↓
 → Agent issues ticket
 ↓
TICKET_ISSUED
```

## Error Handling

The workflow endpoints include validation:

- Cannot submit options if request is not in NEW status
- Cannot select option if request is not in OPTIONS_SUBMITTED status
- Cannot issue ticket if request is not in OPTION_SELECTED status
- Cannot issue ticket if voucher batch has no remaining vouchers
- Cannot issue ticket if the request already has a ticket

## Additional Features

### Cancel a Travel Request

```bash
PUT /api/travel-requests/{id}
{
  "status": "CANCELLED"
}
```

### Update Flight Option Details

```bash
PUT /api/flight-options/{id}
{
  "fare_amount": 360.00
}
```

### View Employee's Travel History

```bash
GET /api/travel-requests?employee_id=1
```

## API Documentation

For interactive API documentation and testing, visit:
- Swagger UI: http://localhost:8000/docs
- ReDoc: http://localhost:8000/redoc
