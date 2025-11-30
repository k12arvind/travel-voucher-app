# UI Specification — Travel Voucher System

## Landing Page
- Role selection buttons: Travel Dept | Travel Agent | Finance Admin
- Each button navigates to role-specific login page

---

## Travel Department UI

### Create Travel Request Form
**Route**: `/travel/create-request`

**Layout**:
```
┌─────────────────────────────────────┐
│ Create Travel Request               │
├─────────────────────────────────────┤
│ Employee Name:    [____________]    │
│ Department:       [____________]    │
│ Origin:           [____________]    │
│ Destination:      [____________]    │
│ Start Date:       [____-__-__]      │
│ End Date:         [____-__-__]      │
│                                     │
│ ┌─ Preferred Onward Time Window ─┐ │
│ │ ○ 6-9 AM      ○ 9 AM-12 PM     │ │
│ │ ○ 12-3 PM     ○ 3-6 PM         │ │
│ │ ○ 6-9 PM      ○ 9 PM-12 AM     │ │
│ │ [Clear onward time]             │ │
│ └────────────────────────────────┘ │
│                                     │
│ ┌─ Preferred Return Time Window ─┐ │
│ │ ○ 6-9 AM      ○ 9 AM-12 PM     │ │
│ │ ○ 12-3 PM     ○ 3-6 PM         │ │
│ │ ○ 6-9 PM      ○ 9 PM-12 AM     │ │
│ │ [Clear return time]             │ │
│ └────────────────────────────────┘ │
│                                     │
│ Purpose:                            │
│ [_________________________________] │
│                                     │
│         [Cancel] [Submit Request]   │
└─────────────────────────────────────┘
```

**Validations**:
- Origin ≠ Destination
- Return Date >= Start Date
- All required fields filled

**On Success**: Navigate to requests list

---

### Travel Requests List
**Route**: `/travel/requests`

**Features**:
- Paginated table with columns: ID, Employee, Route, Dates, Status
- Click row → Navigate to detail page
- Status badges with color coding:
  - NEW (blue)
  - ASSIGNED_TO_AGENT (purple)
  - OPTIONS_SUBMITTED (yellow)
  - OPTION_SELECTED (green)
  - TICKET_ISSUED (green)

---

### Request Detail & Approval
**Route**: `/travel/requests/:id`

**Layout**:
```
┌──────────────────────────────────────────┐
│ ← Back to Requests                       │
├──────────────────────────────────────────┤
│ Travel Request #123     [STATUS_BADGE]   │
│ Created: Jan 15, 2025                    │
├──────────────────────────────────────────┤
│ Employee: Arvind Kumar                   │
│ Department: Marketing                    │
│ Route: Bangalore → Mumbai                │
│ Dates: Jan 20 - Jan 25, 2025            │
│ Preferred Onward Time: 9 AM-12 PM        │
│ Preferred Return Time: 3-6 PM            │
│ Purpose: Client meeting...               │
├──────────────────────────────────────────┤
│ Flight Options (if OPTIONS_SUBMITTED)    │
│                                          │
│ ┌─ Option 1 ─────────────────────────┐  │
│ │ Onward Journey                      │  │
│ │   Air India AI 501 at 09:30        │  │
│ │ Return Journey                      │  │
│ │   IndiGo 6E 234 at 16:45           │  │
│ │                          ○ Select   │  │
│ └─────────────────────────────────────┘  │
│                                          │
│ ┌─ Option 2 ─────────────────────────┐  │
│ │ Onward Journey                      │  │
│ │   Vistara UK 829 at 10:15          │  │
│ │ Return Journey                      │  │
│ │   Air India AI 602 at 17:30        │  │
│ │                          ○ Select   │  │
│ └─────────────────────────────────────┘  │
│                                          │
│            [Confirm Selection]           │
├──────────────────────────────────────────┤
│ Activity Timeline                        │
│ ● Jan 15, 10:30 AM - Request created    │
│ ● Jan 15, 10:31 AM - Assigned to agent  │
│ ● Jan 16, 2:45 PM - Options submitted   │
└──────────────────────────────────────────┘
```

**Interactions**:
- Radio button selection for options
- "Confirm Selection" button → Approve option
- Green success banner on approval
- Status updates to OPTION_SELECTED

---

## Travel Agent UI

### Assigned Requests
**Route**: `/agent/requests`

**Features**:
- List of requests with status ASSIGNED_TO_AGENT
- Pagination
- Click row → Navigate to detail/submit form

---

### Submit Flight Options
**Route**: `/agent/requests/:id`

**Layout**:
```
┌──────────────────────────────────────────┐
│ ← Back to Requests                       │
├──────────────────────────────────────────┤
│ Travel Request #123                      │
│ Employee: Arvind Kumar                   │
│ Route: Bangalore → Mumbai                │
│ Travel Dates: Jan 20 - Jan 25           │
│ Preferred Onward: 9 AM-12 PM             │
│ Preferred Return: 3-6 PM                 │
├──────────────────────────────────────────┤
│ Submit Flight Options    [+ Add Option]  │
│                                          │
│ ┌─ Option 1 ──────────────────────┐     │
│ │ ┌─ Onward Journey ─────────────┐ │     │
│ │ │ Airline:    [Air India    ]  │ │     │
│ │ │ Flight No:  [AI 501       ]  │ │     │
│ │ │ Depart:     [09:30] (time)   │ │     │
│ │ └──────────────────────────────┘ │     │
│ │ ┌─ Return Journey ─────────────┐ │     │
│ │ │ Airline:    [IndiGo       ]  │ │     │
│ │ │ Flight No:  [6E 234       ]  │ │     │
│ │ │ Depart:     [16:45] (time)   │ │     │
│ │ └──────────────────────────────┘ │     │
│ └──────────────────────────────────┘     │
│                                          │
│ ┌─ Option 2 ──────────────────────┐     │
│ │ (same structure)            [Remove] │ │
│ └──────────────────────────────────┘     │
│                                          │
│         [Cancel] [Submit Options]        │
└──────────────────────────────────────────┘
```

**Validations**:
- Minimum 2 options, maximum 3
- All fields required per option
- Time inputs use HTML5 `<input type="time">`

**On Success**:
- Status updates to OPTIONS_SUBMITTED
- Navigate back to requests list

---

### Options Submitted
**Route**: `/agent/options`

**Features**:
- List of requests where current agent submitted options
- Filter: status = OPTIONS_SUBMITTED
- View-only (no further action)

---

## Finance Admin UI

### Voucher Batches
**Route**: `/finance/vouchers`

**Features**:
- List of voucher batches
- Show: Name, Vendor, Total, Used, Remaining, Expiry
- Create new batch button
- Edit/Delete actions

---

## Common UI Elements

### Success Banner (Green)
```
┌────────────────────────────────────┐
│ ✓ Flight option approved!      [×] │
└────────────────────────────────────┘
```
- Auto-dismisses after 5 seconds
- Manual close button

### Error Banner (Red)
```
┌────────────────────────────────────┐
│ ✗ Failed to submit options     [×] │
└────────────────────────────────────┘
```

### Loading States
- Button: "Submitting..." (disabled, reduced opacity)
- Page: "Loading request..." (centered text)

---

## Removed Elements (v2.0)
- ❌ Single "Preferred Time Window" → Split into onward/return
- ❌ Arrival time inputs
- ❌ Fare amount inputs
- ❌ Cabin class dropdowns
- ❌ Airport codes (from/to)
