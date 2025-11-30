# Travel Vouchers App

Internal web app to manage travel requests, flight option workflows, and prepaid ticket vouchers.

## Tech Stack

- **Backend:** Python 3.12, FastAPI, SQLAlchemy, Alembic
- **Frontend:** React (Vite), Tailwind CSS, React Router
- **Database:** PostgreSQL (production), SQLite (development)
- **Auth / Roles:** JWT-based authentication with role-based access control
  - `TRAVEL_DEPT`
  - `TRAVEL_AGENT`
  - `FINANCE_ADMIN`

## Project Structure

```
travel-vouchers-app/
├── backend/               # FastAPI application
│   ├── alembic/          # Database migrations
│   ├── app/
│   │   ├── api/          # API route handlers
│   │   ├── core/         # Security and configuration
│   │   ├── crud/         # Database operations
│   │   ├── db/           # Database setup
│   │   ├── models/       # SQLAlchemy models
│   │   ├── schemas/      # Pydantic schemas
│   │   ├── services/     # Business logic
│   │   └── main.py       # Application entry point
│   ├── uploads/          # Uploaded ticket PDFs
│   ├── requirements.txt  # Python dependencies
│   ├── .env.example      # Environment variables template
│   └── alembic.ini       # Alembic configuration
├── frontend/             # React SPA
│   ├── src/
│   │   ├── components/   # Reusable components
│   │   ├── contexts/     # React contexts (Auth, etc.)
│   │   ├── layouts/      # Layout components for each role
│   │   ├── pages/        # Page components
│   │   ├── services/     # API client services
│   │   └── App.jsx       # Main app component
│   ├── public/           # Static assets
│   ├── .env.example      # Environment variables template
│   └── package.json      # npm dependencies
└── docs/                 # Documentation
    ├── integration-notes.md
    └── architecture-overview.md
```

## Local Development

### 1. Backend

```bash
cd backend
python -m venv venv
source venv/bin/activate          # On macOS/Linux
# .\venv\Scripts\activate         # On Windows

pip install -r requirements.txt

# Copy and configure environment variables
cp .env.example .env
# Edit .env with your configuration

# Run database migrations
alembic upgrade head

# Start the development server
uvicorn app.main:app --reload
```

**Backend defaults:**
- Runs on: `http://localhost:8000`
- API endpoints: `http://localhost:8000/api/*`
- Reads config from environment variables (`.env` file). See `backend/.env.example`.

### 2. Frontend

```bash
cd frontend
npm install

# Copy and configure environment variables
cp .env.example .env.development
# Edit .env.development if needed (defaults to http://localhost:8000/api)

# Start the development server
npm run dev
```

**Frontend defaults:**
- Runs on: `http://localhost:5173`
- Expects API at `http://localhost:8000/api` via `VITE_API_BASE_URL` (see `frontend/.env.example`)

## Portals & Roles

### Travel Department (TRAVEL_DEPT)

**Responsibilities:**
- Create travel requests (employee, route, dates, purpose)
- View all travel requests with status filters
- Review submitted flight options from agents
- Select preferred option or send back to agent with remarks
- Close request if no suitable options available
- Issue tickets (if allowed by workflow settings)
- Manage voucher pool and workflow settings
- View ticket reports and export to CSV

**Key Features:**
- Dashboard with request statistics
- Request list with advanced filtering (status, department, employee, dates)
- Voucher summary indicator in navigation bar
- Settings page for workflow configuration:
  - Max flight options per request
  - Who can issue tickets (agent vs travel dept)
  - Voucher warning threshold

### Travel Agent (TRAVEL_AGENT)

**Responsibilities:**
- View "Assigned Requests" queue
- Submit up to N flight options per request (onward + return)
- Issue tickets when workflow allows
- Add remarks and respond to travel department feedback

**Key Features:**
- Compact flight options form:
  - Airline dropdowns with IATA codes
  - Flight number with auto-prefix from airline code
  - Time pickers for onward/return flights
  - Date validation (no past dates, max 6 months ahead)
- Options submitted queue
- Ticket issuance:
  - Upload ticket PDF
  - Provide PNR and notes
  - Automatic voucher decrement

### Finance & Admin (FINANCE_ADMIN)

**Responsibilities:**
- Manage voucher batches (add, edit, archive, top-up)
- Monitor voucher pool summary (total/used/remaining)
- View employee tickets and voucher usage reports
- Export voucher and ticket data to CSV

**Key Features:**
- Voucher Dashboard:
  - Summary cards (total, used, remaining, utilization %)
  - Filters (status, vendor, expiry)
  - Batches table with expiry tracking
  - CSV export
- Employee Tickets page with comprehensive filtering
- Voucher batch management with validation

## High-Level Workflow

1. **Travel Dept creates a travel request**
   - Employee details, route, dates, purpose

2. **System auto-assigns the request to the single Travel Agent**

3. **Travel Agent submits up to `max_options_per_request` flight options**
   - Each option includes onward and optionally return journey details

4. **Travel Dept reviews:**
   - Can send back to agent with remarks
   - Can close request as "no suitable options"
   - Or select one of the options for ticketing

5. **When an option is selected:**
   - Ticket can be issued (by agent or travel dept based on settings)
   - PNR entered, ticket PDF uploaded
   - Voucher count automatically decremented from selected batch

6. **Reporting:**
   - Travel Dept: View tickets in date range, export CSV
   - Finance/Admin: Voucher usage and remaining pool analytics

## API Documentation

Once the backend is running, visit:
- **Swagger UI:** `http://localhost:8000/docs`
- **ReDoc:** `http://localhost:8000/redoc`

## Running Tests

```bash
cd backend
pytest
```

*(Test suite is under development)*

## Integration with ERP/CRM

This app is designed to be integrated with an internal ERP/CRM product.

See [`docs/integration-notes.md`](docs/integration-notes.md) for:
- Proposed integration points
- API endpoints for external systems
- Authentication/SSO options
- Data synchronization strategies

See [`docs/architecture-overview.md`](docs/architecture-overview.md) for:
- High-level architecture diagram
- Module organization
- Security and state management details

## Deployment

### Backend Deployment

1. Set up PostgreSQL database
2. Configure environment variables (`.env`)
3. Run migrations: `alembic upgrade head`
4. Deploy using:
   - **Docker:** Build container with `uvicorn app.main:app --host 0.0.0.0 --port 8000`
   - **Direct:** Use Gunicorn with Uvicorn workers
   - **Cloud:** Deploy to AWS/Azure/GCP with managed services

### Frontend Deployment

```bash
cd frontend
npm run build
```

Deploy the `dist/` folder to:
- Static hosting (Netlify, Vercel, S3 + CloudFront)
- Nginx/Apache reverse proxy
- Integrated with backend container

### Production Checklist

- [ ] Use PostgreSQL instead of SQLite
- [ ] Set strong `SECRET_KEY` in backend `.env`
- [ ] Configure HTTPS and secure cookies
- [ ] Set `CORS_ORIGINS` to trusted domains only
- [ ] Enable rate limiting and API throttling
- [ ] Set up backup strategy for database
- [ ] Configure logging and monitoring
- [ ] Review and audit user permissions

## License

Internal use only - proprietary software for [Your Company Name].

## Support

For questions or issues, contact:
- Development Team: [dev-team@company.com]
- Documentation: See `docs/` folder
