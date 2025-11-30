from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import JSONResponse
from fastapi.exceptions import RequestValidationError
from starlette.status import HTTP_500_INTERNAL_SERVER_ERROR
import logging
from app.api import vouchers, employees, travel_requests, flight_options, tickets, workflow, auth, travel_dashboard, travel_admin, files, reports, notifications
from app.db.base import engine, Base, SessionLocal
from app.models import Employee, VoucherBatch, TravelRequest, FlightOption, Ticket, UserAccount, UserRole, RequestActivity
from app.models.travel_settings import TravelSettings
from app.core.security import get_password_hash

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(name)s - %(message)s",
)
logger = logging.getLogger(__name__)

Base.metadata.create_all(bind=engine)

app = FastAPI(
    title="Travel Vouchers Workflow API",
    description="API for managing prepaid air-travel vouchers workflow with authentication",
    version="2.0.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.on_event("startup")
def seed_users():
    """
    Seed default users for each role on startup.

    NOTE: This system is designed to have exactly ONE travel agent who handles all requests.
    All travel requests are automatically assigned to this single agent.
    """
    db = SessionLocal()
    try:
        defaults = [
            {
                "name": "Travel Admin",
                "email": "travel.admin@example.com",
                "password_hash": get_password_hash("Password123!"),
                "role": UserRole.TRAVEL_DEPT,
                "is_active": True
            },
            {
                "name": "Agent One",  # Single agent for the entire system
                "email": "agent@example.com",
                "password_hash": get_password_hash("Password123!"),
                "role": UserRole.TRAVEL_AGENT,
                "is_active": True
            },
            {
                "name": "Finance Admin",
                "email": "finance.admin@example.com",
                "password_hash": get_password_hash("Password123!"),
                "role": UserRole.FINANCE_ADMIN,
                "is_active": True
            }
        ]

        for user_info in defaults:
            existing = db.query(UserAccount).filter(UserAccount.email == user_info["email"]).first()
            if existing:
                # Update existing user to ensure is_active is True
                existing.is_active = True
                existing.name = user_info["name"]  # Update name to match seeding data
                continue

            user = UserAccount(**user_info)
            db.add(user)

        db.commit()
        logger.info("✓ Default users seeded (password: Password123!)")

        # Log the single agent info
        agent = db.query(UserAccount).filter(UserAccount.role == UserRole.TRAVEL_AGENT).first()
        if agent:
            logger.info(f"  Single agent: {agent.name} ({agent.email})")
    except Exception:
        logger.exception("Failed to seed default users")
        db.rollback()
    finally:
        db.close()


@app.on_event("startup")
def seed_demo_employee():
    db = SessionLocal()
    try:
        # Check if an employee with id=1 already exists
        existing = db.query(Employee).filter(Employee.id == 1).first()
        if existing:
            return

        demo_employee = Employee(
            id=1,
            name="Arvind Kumar",
            email="arvind@company.com",
            department="Marketing",
            phone=None,
            hashed_password=get_password_hash("password123"),
            is_active=True
        )

        db.add(demo_employee)
        db.commit()
        print("✓ Seeded demo employee with id=1 (Arvind Kumar)")
    except Exception:
        logging.exception("Failed to seed demo employee")
        db.rollback()
    finally:
        db.close()


# Global exception handlers
@app.exception_handler(Exception)
async def global_exception_handler(request: Request, exc: Exception):
    """Catch-all exception handler for unhandled errors"""
    logger.exception("Unhandled exception: %s %s", request.method, request.url)
    return JSONResponse(
        status_code=HTTP_500_INTERNAL_SERVER_ERROR,
        content={"detail": "Internal server error"},
    )


@app.exception_handler(RequestValidationError)
async def validation_exception_handler(request: Request, exc: RequestValidationError):
    """Handle validation errors with proper logging"""
    logger.warning("Validation error: %s %s - %s", request.method, request.url, exc.errors())
    return JSONResponse(
        status_code=422,
        content={"detail": exc.errors()},
    )


app.include_router(auth.router, prefix="/api/auth", tags=["authentication"])
app.include_router(employees.router, prefix="/api/employees", tags=["employees"])
app.include_router(vouchers.router, prefix="/api/voucher-batches", tags=["voucher-batches"])
app.include_router(travel_requests.router, prefix="/api/travel-requests", tags=["travel-requests"])
app.include_router(flight_options.router, prefix="/api/flight-options", tags=["flight-options"])
app.include_router(tickets.router, prefix="/api/tickets", tags=["tickets"])
app.include_router(workflow.router, prefix="/api/workflow", tags=["workflow"])
app.include_router(travel_dashboard.router, prefix="/api", tags=["travel-dashboard"])
app.include_router(travel_admin.router, prefix="/api/admin", tags=["travel-admin"])
app.include_router(files.router, prefix="/api", tags=["files"])
app.include_router(reports.router, prefix="/api", tags=["reports"])
app.include_router(notifications.router, prefix="/api", tags=["notifications"])

# Mount static files directory for uploaded ticket PDFs
app.mount("/static/tickets", StaticFiles(directory="uploads/tickets"), name="tickets")


@app.get("/")
def root():
    return {
        "message": "Travel Vouchers Workflow API",
        "version": "2.0.0",
        "docs": "/docs"
    }
