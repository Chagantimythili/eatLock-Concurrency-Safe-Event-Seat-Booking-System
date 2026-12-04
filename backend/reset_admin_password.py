
import os
import getpass
import psycopg
from argon2 import PasswordHasher
from dotenv import load_dotenv

# Load database configuration from .env
load_dotenv()

ADMIN_EMAIL = "test@gmail.com"

def reset_admin_password():
    print("\n===== SEATLOCK ADMIN PASSWORD RESET =====")

    new_password = getpass.getpass("Enter new admin password: ")
    confirm_password = getpass.getpass("Confirm new password: ")

    if new_password != confirm_password:
        print("ERROR: Passwords do not match!")
        return

    if len(new_password) < 8:
        print("ERROR: Password must contain at least 8 characters!")
        return

    # Hash password using Argon2
    password_hasher = PasswordHasher()
    hashed_password = password_hasher.hash(new_password)

    try:
        with psycopg.connect(
            host=os.getenv("DB_HOST"),
            dbname=os.getenv("DB_NAME"),
            user=os.getenv("DB_USER"),
            password=os.getenv("DB_PASSWORD"),
            port=os.getenv("DB_PORT", "5432")
        ) as conn:

            with conn.cursor() as cur:
                cur.execute(
                    """
                    UPDATE users
                    SET password_hash = %s
                    WHERE email = %s AND role = 'ADMIN'
                    RETURNING user_id, name, email, role;
                    """,
                    (hashed_password, ADMIN_EMAIL)
                )

                admin = cur.fetchone()

                if admin:
                    print("\nSUCCESS: Admin password updated!")
                    print("User ID:", admin[0])
                    print("Name:", admin[1])
                    print("Email:", admin[2])
                    print("Role:", admin[3])
                else:
                    print("\nERROR: Admin account not found!")

    except Exception as error:
        print("\nDATABASE ERROR:", error)


if __name__ == "__main__":
    reset_admin_password()
