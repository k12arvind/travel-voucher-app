# Feature Backlog — Travel Voucher System

## High Priority (Next Sprint)

### P0 - Critical Fixes
- [ ] Add client-side validation for `return_date >= departure_date`
- [ ] Implement proper time format validation (HH:MM)
- [ ] Handle one-way trips (when return_date is null)
- [ ] Fix ticket issuance to calculate actual fare (currently hardcoded to 0)
- [ ] Add confirmation dialogs before:
  - Submitting options
  - Approving options
  - Issuing tickets
  - Canceling requests/tickets

### P1 - Testing
- [ ] Write unit tests for new two-leg FlightOption model
- [ ] Write integration tests for complete workflow
- [ ] Test edge cases:
  - Missing time windows
  - Invalid time formats
  - Concurrent option submissions
- [ ] End-to-end UI testing with Playwright/Cypress

### P2 - Database
- [ ] Write Alembic migration scripts (currently using drop/recreate)
- [ ] Add database indexes for common queries
- [ ] Optimize activity log queries

---

## Medium Priority (Backlog)

### Email Notifications
- [ ] Send email to agent on assignment
- [ ] Send email to travel dept on option submission
- [ ] Send email to employee on ticket issuance
- [ ] Configurable email templates

### Enhanced Validation
- [ ] Prevent editing options after submission
- [ ] Lock request editing after assignment
- [ ] Validate airline/flight number formats
- [ ] Add duplicate flight option detection

### Reporting & Analytics
- [ ] Admin dashboard with metrics:
  - Avg time from request to approval
  - Most used airlines
  - Voucher usage trends
- [ ] Export reports to CSV/Excel
- [ ] Generate PDF tickets

### UI Improvements
- [ ] Mobile-responsive design
- [ ] Dark mode support
- [ ] Keyboard shortcuts for common actions
- [ ] Bulk operations (approve multiple, assign multiple)
- [ ] Advanced filtering and search
- [ ] Sort by multiple columns

---

## Low Priority (Nice-to-Have)

### User Management
- [ ] Password reset via email
- [ ] User profile page
- [ ] Activity history per user
- [ ] Role change audit log

### System Features
- [ ] Webhook support for external integrations
- [ ] API rate limiting
- [ ] Request caching for frequently accessed data
- [ ] Background job queue for heavy operations

### Business Logic
- [ ] Multi-city trips (more than one round trip)
- [ ] Group travel requests
- [ ] Budget tracking per department
- [ ] Approval chains (multi-level approval)
- [ ] SLA tracking (time limits per status)

### Documentation
- [ ] API documentation with examples
- [ ] User guide with screenshots
- [ ] Admin setup guide
- [ ] Deployment guide (Docker, Kubernetes)

---

## Completed (Archive)
- [x] v1.0: Basic single-leg flight system
- [x] v2.0: Two-leg round-trip system
- [x] Authentication & authorization
- [x] Auto-assignment to agents
- [x] Activity timeline
- [x] Voucher batch management
- [x] Success/error banners
- [x] Pagination
