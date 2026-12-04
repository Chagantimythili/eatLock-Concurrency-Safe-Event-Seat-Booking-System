
import asyncio
import httpx
import time
from getpass import getpass

BASE_URL = "http://127.0.0.1:8000"

TESTS = [
    {"seat_id": 8, "requests": 10},
    {"seat_id": 9, "requests": 50},
    {"seat_id": 10, "requests": 100},
]


async def login(client, email, password):
    response = await client.post(
        f"{BASE_URL}/auth/login",
        json={"email": email, "password": password}
    )

    if response.status_code != 200:
        raise Exception(
            f"Login failed for {email}: "
            f"{response.status_code} - {response.text}"
        )

    return response.json()["access_token"]


async def book_seat(client, token, seat_id, request_number):
    try:
        response = await client.post(
            f"{BASE_URL}/bookings",
            json={"seat_id": seat_id},
            headers={"Authorization": f"Bearer {token}"}
        )

        try:
            body = response.json()
        except Exception:
            body = response.text

        return {
            "request": request_number,
            "status": response.status_code,
            "response": body
        }

    except httpx.RequestError as error:
        return {
            "request": request_number,
            "status": 0,
            "response": str(error)
        }


async def run_test(client, token1, token2, seat_id, total_requests):
    print("\n" + "=" * 45)
    print(f"LOAD TEST: {total_requests} SIMULTANEOUS REQUESTS")
    print(f"TARGET SEAT: {seat_id}")
    print("=" * 45)

    tokens = [token1, token2]

    start = time.perf_counter()

    results = await asyncio.gather(*[
        book_seat(
            client,
            tokens[i % 2],
            seat_id,
            i + 1
        )
        for i in range(total_requests)
    ])

    elapsed = time.perf_counter() - start

    successful = sum(
        1 for r in results if r["status"] in (200, 201)
    )

    rejected = sum(
        1 for r in results if r["status"] == 409
    )

    unauthorized = sum(
        1 for r in results if r["status"] == 401
    )

    other_errors = total_requests - successful - rejected - unauthorized

    print("\nPERFORMANCE REPORT")
    print("-" * 35)
    print("Total Requests:", total_requests)
    print("Successful Bookings:", successful)
    print("Rejected Requests:", rejected)
    print("Unauthorized Requests:", unauthorized)
    print("Other Errors:", other_errors)
    print(f"Execution Time: {elapsed:.4f} seconds")

    if successful == 1 and rejected == total_requests - 1:
        print("\nRESULT: PASS")
        print("Double booking was prevented.")
    else:
        print("\nRESULT: CHECK REQUIRED")

    return {
        "seat_id": seat_id,
        "requests": total_requests,
        "success": successful,
        "rejected": rejected,
        "errors": unauthorized + other_errors,
        "time": elapsed
    }


async def main():
    print("\n======================================")
    print(" SEATLOCK LOAD & CONCURRENCY TEST")
    print("======================================")

    email1 = input("\nUser 1 Email: ").strip()
    password1 = getpass("User 1 Password: ")

    email2 = input("\nUser 2 Email: ").strip()
    password2 = getpass("User 2 Password: ")

    if email1.lower() == email2.lower():
        print("ERROR: Enter two different registered accounts.")
        return

    limits = httpx.Limits(
        max_connections=200,
        max_keepalive_connections=100
    )

    async with httpx.AsyncClient(
        timeout=60,
        limits=limits
    ) as client:

        try:
            print("\nLogging in User 1...")
            token1 = await login(client, email1, password1)
            print("User 1 login successful.")

            print("\nLogging in User 2...")
            token2 = await login(client, email2, password2)
            print("User 2 login successful.")

        except Exception as error:
            print("\nLOGIN ERROR:", error)
            return

        reports = []

        for test in TESTS:
            report = await run_test(
                client,
                token1,
                token2,
                test["seat_id"],
                test["requests"]
            )
            reports.append(report)

        print("\n\n==============================================")
        print("       FINAL SEATLOCK PERFORMANCE REPORT")
        print("==============================================")

        for report in reports:
            print(
                f"\nRequests: {report['requests']} | "
                f"Seat: {report['seat_id']} | "
                f"Success: {report['success']} | "
                f"Rejected: {report['rejected']} | "
                f"Errors: {report['errors']} | "
                f"Time: {report['time']:.4f}s"
            )

        if all(
            r["success"] == 1
            and r["rejected"] == r["requests"] - 1
            and r["errors"] == 0
            for r in reports
        ):
            print("\nOVERALL RESULT: ALL TESTS PASSED")
        else:
            print("\nOVERALL RESULT: CHECK REQUIRED")

        print("==============================================")


if __name__ == "__main__":
    asyncio.run(main())
