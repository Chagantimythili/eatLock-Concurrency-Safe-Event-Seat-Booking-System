
import requests

booking_id = 1

API_URL = f"http://127.0.0.1:8000/bookings/{booking_id}/cancel"

try:
    response = requests.put(API_URL)

    print("Status:", response.status_code)
    print("Response:", response.text)

except requests.RequestException as error:
    print("Error:", error)
