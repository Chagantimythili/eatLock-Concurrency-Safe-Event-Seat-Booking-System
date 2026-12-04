
import json
import getpass
import urllib.request
import urllib.error

email = "test@gmail.com"
password = getpass.getpass("Enter your new admin password: ")

data = json.dumps({
    "email": email,
    "password": password
}).encode("utf-8")

request = urllib.request.Request(
    "http://127.0.0.1:8000/auth/login",
    data=data,
    headers={"Content-Type": "application/json"},
    method="POST"
)

try:
    with urllib.request.urlopen(request) as response:
        result = json.loads(response.read().decode())
        print("HTTP STATUS:", response.status)
        print("MESSAGE:", result.get("message"))
        print("USER:", result.get("user"))
        print("TOKEN RECEIVED:", bool(result.get("access_token")))

except urllib.error.HTTPError as error:
    print("HTTP STATUS:", error.code)
    print("ERROR:", error.read().decode())

except Exception as error:
    print("CONNECTION ERROR:", error)
