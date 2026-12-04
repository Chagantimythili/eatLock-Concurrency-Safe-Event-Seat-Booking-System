import requests

url = "http://127.0.0.1:8000/bookings"

data = {
    "user_id": 1,
    "seat_id": 1
}

response = requests.post(url, json=data)

print("Sent data:", data)
print("Status:", response.status_code)
print("Response:", response.text)