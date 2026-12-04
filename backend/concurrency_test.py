
import requests
import time
from concurrent.futures import ThreadPoolExecutor, as_completed

API_URL = "http://127.0.0.1:8000/bookings"

TOTAL_USERS = 100
USER_ID = 2
SEAT_ID = 3


def book_seat(request_number):
    try:
        response = requests.post(
            API_URL,
            json={
                "user_id": USER_ID,
                "seat_id": SEAT_ID
            },
            timeout=30
        )

        print(
            f"Request {request_number} | "
            f"Status: {response.status_code} | "
            f"Response: {response.text}"
        )

        return response.status_code

    except Exception as e:
        print(f"Request {request_number} | ERROR: {repr(e)}")
        return "ERROR"


if __name__ == "__main__":

    print("Starting 100-user concurrency test...")

    start_time = time.time()
    results = []

    with ThreadPoolExecutor(max_workers=TOTAL_USERS) as executor:
        futures = [
            executor.submit(book_seat, i)
            for i in range(1, TOTAL_USERS + 1)
        ]

        for future in as_completed(futures):
            results.append(future.result())

    end_time = time.time()

    successful = results.count(200)
    rejected = results.count(409)
    not_found = results.count(404)
    errors = len(results) - successful - rejected - not_found

    print("\n========== PERFORMANCE REPORT ==========")
    print("Total Requests:", TOTAL_USERS)
    print("Successful Bookings:", successful)
    print("Rejected Bookings:", rejected)
    print("Not Found:", not_found)
    print("Other Errors:", errors)
    print("Total Execution Time:", round(end_time - start_time, 4), "seconds")
