
from fastapi import FastAPI, HTTPException, Depends
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from fastapi.middleware.cors import CORSMiddleware

from pydantic import BaseModel, Field
from argon2 import PasswordHasher
from argon2.exceptions import (
    VerifyMismatchError,
    VerificationError,
    InvalidHashError
)
from jose import jwt, JWTError

import psycopg
from psycopg import errors

from dotenv import load_dotenv
from datetime import datetime, timedelta, timezone

import os
import logging


# --------------------------------------------------
# 1. LOAD ENVIRONMENT VARIABLES
# --------------------------------------------------

load_dotenv()

logging.basicConfig(level=logging.INFO)

logger = logging.getLogger("seatlock")

JWT_SECRET_KEY = os.getenv("JWT_SECRET_KEY")
JWT_ALGORITHM = os.getenv("JWT_ALGORITHM", "HS256")

JWT_ACCESS_TOKEN_EXPIRE_MINUTES = int(
    os.getenv("JWT_ACCESS_TOKEN_EXPIRE_MINUTES", "30")
)

if not JWT_SECRET_KEY or len(JWT_SECRET_KEY) < 32:
    raise RuntimeError(
        "JWT_SECRET_KEY must be configured with at least 32 characters"
    )


# --------------------------------------------------
# 2. FASTAPI APPLICATION
# --------------------------------------------------

app = FastAPI(
    title="SeatLock API",
    description="Concurrency-safe Event Seat Booking System",
    version="3.0.0"
)


# --------------------------------------------------
# 3. CORS CONFIGURATION - UPDATED
# --------------------------------------------------

frontend_url = os.getenv(
    "FRONTEND_URL", ""
).strip().rstrip("/")

allowed_origins = [
    "http://localhost:5173",
    "http://127.0.0.1:5173",

    # Vercel frontend deployment
    "https://eat-lock-concurrency-safe-event-seat-booking-system-nt4zgbw3r.vercel.app",

    # Vercel production project domain
    "https://eat-lock-concurrency-safe-event-sea.vercel.app",
]

# Optional additional frontend URL from Render environment
if frontend_url and frontend_url not in allowed_origins:
    allowed_origins.append(frontend_url)

logger.info("Allowed CORS origins: %s", allowed_origins)

app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

security = HTTPBearer()
password_hasher = PasswordHasher()


# --------------------------------------------------
# 4. DATABASE CONNECTION
# --------------------------------------------------

def get_connection():

    required_variables = [
        "DB_HOST",
        "DB_NAME",
        "DB_USER",
        "DB_PASSWORD"
    ]

    missing = [
        key for key in required_variables
        if not os.getenv(key)
    ]

    if missing:
        raise RuntimeError(
            f"Missing database environment variables: {', '.join(missing)}"
        )

    db_host = os.getenv("DB_HOST").strip()
    db_name = os.getenv("DB_NAME").strip()
    db_user = os.getenv("DB_USER").strip()
    db_password = os.getenv("DB_PASSWORD")
    db_port = int(os.getenv("DB_PORT", "5432"))

    ssl_mode = os.getenv("DB_SSLMODE", "disable").strip()

    try:
        connection = psycopg.connect(
            host=db_host,
            dbname=db_name,
            user=db_user,
            password=db_password,
            port=db_port,
            sslmode=ssl_mode,
            connect_timeout=10,
            channel_binding="disable"
        )

        logger.info(
            "PostgreSQL connection established successfully"
        )

        return connection

    except psycopg.Error:
        logger.exception("PostgreSQL connection error")
        raise


# --------------------------------------------------
# 5. REQUEST MODELS
# --------------------------------------------------

class RegisterRequest(BaseModel):
    name: str = Field(min_length=2, max_length=100)
    email: str = Field(min_length=5, max_length=255)
    password: str = Field(min_length=8, max_length=128)


class LoginRequest(BaseModel):
    email: str
    password: str


class BookingRequest(BaseModel):
    seat_id: int = Field(gt=0)


# --------------------------------------------------
# 6. PASSWORD HASHING
# --------------------------------------------------

def hash_password(password: str):
    return password_hasher.hash(password)


def verify_password(password: str, hashed_password: str):

    try:
        return password_hasher.verify(
            hashed_password,
            password
        )

    except (
        VerifyMismatchError,
        VerificationError,
        InvalidHashError
    ):
        return False


# --------------------------------------------------
# 7. CREATE JWT ACCESS TOKEN
# --------------------------------------------------

def create_access_token(user_id: int):

    expire = datetime.now(timezone.utc) + timedelta(
        minutes=JWT_ACCESS_TOKEN_EXPIRE_MINUTES
    )

    payload = {
        "sub": str(user_id),
        "exp": expire
    }

    return jwt.encode(
        payload,
        JWT_SECRET_KEY,
        algorithm=JWT_ALGORITHM
    )


# --------------------------------------------------
# 8. JWT AUTHENTICATION
# --------------------------------------------------

def get_current_user(
    credentials: HTTPAuthorizationCredentials = Depends(security)
):

    token = credentials.credentials

    try:
        payload = jwt.decode(
            token,
            JWT_SECRET_KEY,
            algorithms=[JWT_ALGORITHM]
        )

        user_id = int(payload.get("sub"))

    except (JWTError, TypeError, ValueError):

        raise HTTPException(
            status_code=401,
            detail="Invalid or expired access token",
            headers={"WWW-Authenticate": "Bearer"}
        )

    try:
        with get_connection() as conn:

            user = conn.execute("""
                SELECT user_id, name, email, role
                FROM users
                WHERE user_id = %s
            """, (user_id,)).fetchone()

            if user is None:
                raise HTTPException(
                    status_code=401,
                    detail="User no longer exists"
                )

            return {
                "user_id": user[0],
                "name": user[1],
                "email": user[2],
                "role": user[3]
            }

    except HTTPException:
        raise

    except Exception:

        logger.exception("Authentication database error")

        raise HTTPException(
            status_code=500,
            detail="Authentication service unavailable"
        )


# --------------------------------------------------
# 9. ADMIN AUTHORIZATION
# --------------------------------------------------

def admin_required(
    current_user: dict = Depends(get_current_user)
):

    if current_user["role"] != "ADMIN":

        raise HTTPException(
            status_code=403,
            detail="Admin access required"
        )

    return current_user


# --------------------------------------------------
# 10. HELPER FUNCTION
# --------------------------------------------------

def format_seat(seat):

    return {
        "seat_id": seat[0],
        "event_id": seat[1],
        "seat_number": seat[2],
        "status": seat[3]
    }


# --------------------------------------------------
# 11. HOME API
# --------------------------------------------------

@app.get("/")
def home():

    return {
        "message": "Welcome to SeatLock API",
        "status": "running"
    }


# --------------------------------------------------
# 12. DATABASE TEST API
# --------------------------------------------------

@app.get("/db-test")
def db_test():

    try:
        with get_connection() as conn:

            result = conn.execute("""
                SELECT
                    current_database(),
                    current_user,
                    version()
            """).fetchone()

            return {
                "message": "Database connected successfully",
                "database": result[0],
                "user": result[1],
                "status": "connected"
            }

    except Exception:

        logger.exception("DB-TEST FAILED")

        raise HTTPException(
            status_code=500,
            detail="Database connection failed. Check Render runtime logs."
        )


# --------------------------------------------------
# 13. USER REGISTRATION
# --------------------------------------------------

@app.post("/auth/register", status_code=201)
def register(request: RegisterRequest):

    name = request.name.strip()
    email = request.email.strip().lower()

    if not name or not email:

        raise HTTPException(
            status_code=400,
            detail="Name and email are required"
        )

    hashed_password = hash_password(request.password)

    try:
        with get_connection() as conn:

            user = conn.execute("""
                INSERT INTO users
                (name, email, password_hash)
                VALUES (%s, %s, %s)
                RETURNING user_id, name, email, role
            """, (
                name,
                email,
                hashed_password
            )).fetchone()

        return {
            "message": "Registration successful",
            "user_id": user[0],
            "name": user[1],
            "email": user[2],
            "role": user[3]
        }

    except errors.UniqueViolation:

        raise HTTPException(
            status_code=409,
            detail="Email already registered"
        )

    except Exception:

        logger.exception("REGISTRATION DATABASE ERROR")

        raise HTTPException(
            status_code=500,
            detail="Registration failed"
        )


# --------------------------------------------------
# 14. USER LOGIN
# --------------------------------------------------

@app.post("/auth/login")
def login(request: LoginRequest):

    email = request.email.strip().lower()

    try:
        with get_connection() as conn:

            user = conn.execute("""
                SELECT user_id, name, email, password_hash, role
                FROM users
                WHERE email = %s
            """, (email,)).fetchone()

        if user is None or not user[3]:

            raise HTTPException(
                status_code=401,
                detail="Invalid email or password"
            )

        if not verify_password(request.password, user[3]):

            raise HTTPException(
                status_code=401,
                detail="Invalid email or password"
            )

        access_token = create_access_token(user[0])

        return {
            "message": "Login successful",
            "access_token": access_token,
            "token_type": "bearer",
            "user": {
                "user_id": user[0],
                "name": user[1],
                "email": user[2],
                "role": user[4]
            }
        }

    except HTTPException:
        raise

    except Exception:

        logger.exception("LOGIN ERROR")

        raise HTTPException(
            status_code=500,
            detail="Login failed"
        )


# --------------------------------------------------
# 15. GET CURRENT LOGGED-IN USER
# --------------------------------------------------

@app.get("/auth/me")
def get_me(
    current_user: dict = Depends(get_current_user)
):

    return current_user


# --------------------------------------------------
# 16. GET ALL SEATS
# --------------------------------------------------

@app.get("/seats")
def get_seats():

    try:
        with get_connection() as conn:

            seats = conn.execute("""
                SELECT seat_id, event_id, seat_number, status
                FROM seats
                ORDER BY seat_id
            """).fetchall()

            return [format_seat(s) for s in seats]

    except Exception:

        logger.exception("GET SEATS ERROR")

        raise HTTPException(
            status_code=500,
            detail="Unable to retrieve seats"
        )


# --------------------------------------------------
# 17. GET AVAILABLE SEATS
# --------------------------------------------------

@app.get("/seats/available")
def get_available_seats():

    try:
        with get_connection() as conn:

            seats = conn.execute("""
                SELECT seat_id, event_id, seat_number, status
                FROM seats
                WHERE status = 'AVAILABLE'
                ORDER BY seat_id
            """).fetchall()

            return [format_seat(s) for s in seats]

    except Exception:

        logger.exception("GET AVAILABLE SEATS ERROR")

        raise HTTPException(
            status_code=500,
            detail="Unable to retrieve available seats"
        )


# --------------------------------------------------
# 18. BOOK A SEAT - CONCURRENCY SAFE
# --------------------------------------------------

@app.post("/bookings")
def create_booking(
    request: BookingRequest,
    current_user: dict = Depends(get_current_user)
):

    user_id = current_user["user_id"]

    try:
        with get_connection() as conn:

            with conn.transaction():

                seat = conn.execute("""
                    SELECT seat_id, status
                    FROM seats
                    WHERE seat_id = %s
                    FOR UPDATE
                """, (request.seat_id,)).fetchone()

                if seat is None:

                    raise HTTPException(
                        status_code=404,
                        detail="Seat not found"
                    )

                if seat[1] != "AVAILABLE":

                    raise HTTPException(
                        status_code=409,
                        detail="Seat is already booked"
                    )

                conn.execute("""
                    UPDATE seats
                    SET status = 'BOOKED'
                    WHERE seat_id = %s
                """, (request.seat_id,))

                booking = conn.execute("""
                    INSERT INTO bookings
                    (user_id, seat_id, status)
                    VALUES (%s, %s, 'CONFIRMED')
                    RETURNING booking_id
                """, (
                    user_id,
                    request.seat_id
                )).fetchone()

                return {
                    "message": "Seat booked successfully!",
                    "booking_id": booking[0],
                    "user_id": user_id,
                    "seat_id": request.seat_id,
                    "status": "CONFIRMED"
                }

    except HTTPException:
        raise

    except errors.UniqueViolation:

        raise HTTPException(
            status_code=409,
            detail="Seat is already booked"
        )

    except errors.ForeignKeyViolation:

        raise HTTPException(
            status_code=404,
            detail="Invalid user or seat"
        )

    except Exception:

        logger.exception("BOOKING ERROR")

        raise HTTPException(
            status_code=500,
            detail="Booking failed due to a server error"
        )


# --------------------------------------------------
# 19. CANCEL BOOKING - OWNERSHIP VERIFIED
# --------------------------------------------------

@app.put("/bookings/{booking_id}/cancel")
def cancel_booking(
    booking_id: int,
    current_user: dict = Depends(get_current_user)
):

    user_id = current_user["user_id"]

    try:
        with get_connection() as conn:

            with conn.transaction():

                booking = conn.execute("""
                    SELECT booking_id, seat_id, status
                    FROM bookings
                    WHERE booking_id = %s
                    AND user_id = %s
                    FOR UPDATE
                """, (booking_id, user_id)).fetchone()

                if booking is None:

                    raise HTTPException(
                        status_code=404,
                        detail="Booking not found"
                    )

                if booking[2] != "CONFIRMED":

                    raise HTTPException(
                        status_code=409,
                        detail="Booking is already cancelled"
                    )

                seat = conn.execute("""
                    SELECT seat_id
                    FROM seats
                    WHERE seat_id = %s
                    FOR UPDATE
                """, (booking[1],)).fetchone()

                if seat is None:

                    raise HTTPException(
                        status_code=404,
                        detail="Seat not found"
                    )

                conn.execute("""
                    UPDATE bookings
                    SET status = 'CANCELLED'
                    WHERE booking_id = %s
                    AND user_id = %s
                """, (booking_id, user_id))

                released_seat = conn.execute("""
                    UPDATE seats
                    SET status = 'AVAILABLE'
                    WHERE seat_id = %s
                    AND NOT EXISTS (
                        SELECT 1
                        FROM bookings
                        WHERE seat_id = %s
                        AND status = 'CONFIRMED'
                    )
                    RETURNING seat_id
                """, (booking[1], booking[1])).fetchone()

                return {
                    "message": "Booking cancelled successfully!",
                    "booking_id": booking[0],
                    "seat_id": booking[1],
                    "seat_status": (
                        "AVAILABLE" if released_seat
                        else "BOOKED"
                    ),
                    "status": "CANCELLED"
                }

    except HTTPException:
        raise

    except Exception:

        logger.exception("CANCEL BOOKING ERROR")

        raise HTTPException(
            status_code=500,
            detail="Booking cancellation failed"
        )


# --------------------------------------------------
# 20. BOOKING HISTORY - CURRENT USER ONLY
# --------------------------------------------------

@app.get("/bookings/me")
def get_booking_history(
    current_user: dict = Depends(get_current_user)
):

    user_id = current_user["user_id"]

    try:
        with get_connection() as conn:

            bookings = conn.execute("""
                SELECT booking_id, user_id, seat_id,
                       booking_time, status
                FROM bookings
                WHERE user_id = %s
                ORDER BY booking_time DESC
            """, (user_id,)).fetchall()

            return [
                {
                    "booking_id": b[0],
                    "user_id": b[1],
                    "seat_id": b[2],
                    "booking_time": b[3],
                    "status": b[4]
                }
                for b in bookings
            ]

    except Exception:

        logger.exception("BOOKING HISTORY ERROR")

        raise HTTPException(
            status_code=500,
            detail="Unable to retrieve booking history"
        )


# --------------------------------------------------
# 21. GET ALL EVENTS WITH LIVE SEAT COUNTS
# --------------------------------------------------

@app.get("/events")
def get_events():

    try:
        with get_connection() as conn:

            events = conn.execute("""
                SELECT
                    e.event_id,
                    e.event_name,
                    e.event_date,
                    e.venue,
                    e.total_seats,
                    COUNT(s.seat_id) FILTER (
                        WHERE s.status = 'AVAILABLE'
                    ) AS available_seats,
                    COUNT(s.seat_id) FILTER (
                        WHERE s.status = 'BOOKED'
                    ) AS booked_seats
                FROM events e
                LEFT JOIN seats s
                    ON e.event_id = s.event_id
                GROUP BY
                    e.event_id,
                    e.event_name,
                    e.event_date,
                    e.venue,
                    e.total_seats
                ORDER BY e.event_id
            """).fetchall()

            return [
                {
                    "event_id": event[0],
                    "event_name": event[1],
                    "event_date": event[2],
                    "venue": event[3],
                    "total_seats": event[4],
                    "available_seats": event[5],
                    "booked_seats": event[6]
                }
                for event in events
            ]

    except Exception:

        logger.exception("EVENTS RETRIEVAL ERROR")

        raise HTTPException(
            status_code=500,
            detail="Unable to retrieve events"
        )


# --------------------------------------------------
# 22. GET SEATS BY EVENT ID
# --------------------------------------------------

@app.get("/events/{event_id}/seats")
def get_event_seats(event_id: int):

    try:
        with get_connection() as conn:

            event = conn.execute("""
                SELECT event_id
                FROM events
                WHERE event_id = %s
            """, (event_id,)).fetchone()

            if event is None:

                raise HTTPException(
                    status_code=404,
                    detail="Event not found"
                )

            seats = conn.execute("""
                SELECT seat_id, event_id, seat_number, status
                FROM seats
                WHERE event_id = %s
                ORDER BY seat_id
            """, (event_id,)).fetchall()

            return [format_seat(seat) for seat in seats]

    except HTTPException:
        raise

    except Exception:

        logger.exception("EVENT SEATS ERROR")

        raise HTTPException(
            status_code=500,
            detail="Unable to retrieve event seats"
        )


# --------------------------------------------------
# 23. ADMIN DASHBOARD STATISTICS
# --------------------------------------------------

@app.get("/admin/dashboard/stats")
def admin_dashboard_stats(
    admin: dict = Depends(admin_required)
):

    try:
        with get_connection() as conn:

            stats = conn.execute("""
                SELECT
                    (SELECT COUNT(*) FROM users) AS total_users,
                    (SELECT COUNT(*) FROM events) AS total_events,
                    (SELECT COUNT(*) FROM bookings) AS total_bookings,
                    (SELECT COUNT(*) FROM bookings
                     WHERE status = 'CONFIRMED') AS confirmed_bookings,
                    (SELECT COUNT(*) FROM bookings
                     WHERE status = 'CANCELLED') AS cancelled_bookings,
                    (SELECT COUNT(*) FROM seats
                     WHERE status = 'AVAILABLE') AS available_seats,
                    (SELECT COUNT(*) FROM seats
                     WHERE status = 'BOOKED') AS booked_seats
            """).fetchone()

            return {
                "total_users": stats[0],
                "total_events": stats[1],
                "total_bookings": stats[2],
                "confirmed_bookings": stats[3],
                "cancelled_bookings": stats[4],
                "available_seats": stats[5],
                "booked_seats": stats[6]
            }

    except Exception:

        logger.exception("ADMIN DASHBOARD ERROR")

        raise HTTPException(
            status_code=500,
            detail="Unable to retrieve admin dashboard statistics"
        )


# --------------------------------------------------
# 24. ADMIN - VIEW ALL USERS
# --------------------------------------------------

@app.get("/admin/users")
def admin_get_users(
    admin: dict = Depends(admin_required)
):

    try:
        with get_connection() as conn:

            users = conn.execute("""
                SELECT
                    user_id,
                    name,
                    email,
                    role,
                    created_at
                FROM users
                ORDER BY user_id DESC
            """).fetchall()

            return [
                {
                    "user_id": user[0],
                    "name": user[1],
                    "email": user[2],
                    "role": user[3],
                    "created_at": user[4]
                }
                for user in users
            ]

    except Exception:

        logger.exception("ADMIN USERS ERROR")

        raise HTTPException(
            status_code=500,
            detail="Unable to retrieve users"
        )


# --------------------------------------------------
# 25. ADMIN - VIEW ALL BOOKINGS
# --------------------------------------------------

@app.get("/admin/bookings")
def admin_get_bookings(
    admin: dict = Depends(admin_required)
):

    try:
        with get_connection() as conn:

            bookings = conn.execute("""
                SELECT
                    b.booking_id,
                    b.user_id,
                    u.name,
                    u.email,
                    b.seat_id,
                    s.seat_number,
                    s.event_id,
                    e.event_name,
                    b.booking_time,
                    b.status
                FROM bookings b
                JOIN users u
                    ON b.user_id = u.user_id
                JOIN seats s
                    ON b.seat_id = s.seat_id
                JOIN events e
                    ON s.event_id = e.event_id
                ORDER BY b.booking_time DESC
            """).fetchall()

            return [
                {
                    "booking_id": b[0],
                    "user_id": b[1],
                    "user_name": b[2],
                    "email": b[3],
                    "seat_id": b[4],
                    "seat_number": b[5],
                    "event_id": b[6],
                    "event_name": b[7],
                    "booking_time": b[8],
                    "status": b[9]
                }
                for b in bookings
            ]

    except Exception:

        logger.exception("ADMIN BOOKINGS ERROR")

        raise HTTPException(
            status_code=500,
            detail="Unable to retrieve all bookings"
        )
