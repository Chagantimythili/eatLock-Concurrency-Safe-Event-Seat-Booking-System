
import os
from pathlib import Path
import getpass
import psycopg
from dotenv import load_dotenv
from argon2 import PasswordHasher
from argon2.exceptions import VerifyMismatchError, VerificationError, InvalidHashError

# Load the exact backend .env file
env_path = Path(__file__).resolve().parent / ".env"
load_dotenv(env_path)

email = "test@gmail.com"
password = getpass.getpass("Enter the new admin password: ")

try:
    with psycopg.connect(
        host=os.getenv("DB_HOST"),
        dbname=os.getenv("DB_NAME"),
        user=os.getenv("DB_USER"),
        password=os.getenv("DB_PASSWORD"),
        port=int(os.getenv("DB_PORT", "5432"))
    ) as conn:

        with conn.cursor() as cur:
            cur.execute("SELECT current_database(), current_user")
            db_info = cur.fetchone()

            print("\nDatabase:", db_info[0])
            print("Database user:", db_info[1])

            cur.execute("""
                SELECT user_id, email, role, password_hash
                FROM users
                WHERE email = %s
            """, (email,))

            user = cur.fetchone()

            if not user:
                print("RESULT: Admin user not found")
            else:
                print("User ID:", user[0])
                print("Email:", user[1])
                print("Role:", user[2])
                print("Password hash exists:", bool(user[3]))

                if user[3]:
                    try:
                        result = PasswordHasher().verify(user[3], password)
                        print("PASSWORD VERIFICATION:", result)
                    except (VerifyMismatchError, VerificationError, InvalidHashError):
                        print("PASSWORD VERIFICATION: FAILED")

except Exception as e:
    print("ERROR:", str(e))
