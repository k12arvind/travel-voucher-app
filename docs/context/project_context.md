# Project Context — Travel Voucher System

## Overview
A web application for managing corporate travel requests, agent-submitted flight options, and travel department approvals for prepaid round-trip vouchers.

## Key Users
1. Travel Requestor (Travel Dept user)
2. Travel Agent
3. Travel Department Approver
4. Finance Admin (voucher batch management)

## High-Level Flow
1. Travel Dept creates a round-trip travel request (departure date + return date).
2. Request auto-assigns to an available travel agent.
3. Agent submits 2-3 flight options, each containing:
   - Onward leg: airline / flight number / departure time
   - Return leg: airline / flight number / departure time
4. Travel Dept views options and approves one.
5. Travel Dept issues ticket using a voucher batch.
6. System updates statuses and logs all activities.

## Status Workflow
- NEW → ASSIGNED_TO_AGENT → OPTIONS_SUBMITTED → OPTION_SELECTED → TICKET_ISSUED
- Can be CANCELLED_REQUEST or CANCELLED_TICKET at appropriate stages

## Key Constraints
- These are prepaid vouchers → fare, cabin class, arrival times are NOT captured.
- Origin/destination and travel dates are fixed from the request.
- Preferred time windows exist separately for onward and return legs.
- Departure times are time-of-day only (e.g., "09:30"), not full datetime.

## Technologies
- Backend: FastAPI (Python), SQLAlchemy ORM, Pydantic v2
- Frontend: React + Vite + Tailwind CSS
- DB: SQLite (dev), supports PostgreSQL
- Auth: JWT-based authentication with role-based access control

## Critical Data Model Changes (v2.0)
- `end_date` → `return_date`
- `preferred_time_window` → `preferred_onward_time_window` + `preferred_return_time_window`
- Flight Options completely restructured to two-leg system
- Removed fields: `depart_airport`, `arrive_airport`, `depart_time` (datetime), `arrive_time`, `fare_amount`, `cabin_class`
- Added fields: `onward_airline`, `onward_flight_number`, `onward_departure_time`, `return_airline`, `return_flight_number`, `return_departure_time`

## Required Guarantee
Any assistant must maintain consistency between:
- Backend SQLAlchemy models ([backend/app/models/](backend/app/models/))
- Pydantic schemas ([backend/app/schemas/](backend/app/schemas/))
- API endpoints ([backend/app/api/](backend/app/api/))
- Frontend forms ([frontend/src/pages/](frontend/src/pages/))
- Frontend detail pages
- Workflow logic

## Important Implementation Details
- Pydantic schemas require `model_rebuild()` calls to resolve forward references
- Activity logging tracks all state transitions
- Auto-assignment picks first active TRAVEL_AGENT user
- Voucher batches are auto-selected by earliest expiry date
