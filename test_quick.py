#!/usr/bin/env python3
"""
Quick Zorva App Feature Test
Focuses on critical endpoints
"""

import requests
import json

BASE_URL = "http://localhost:8000"

print("\n" + "="*60)
print("  QUICK ZORVA FEATURE TEST")
print("="*60)

# 1. Health
print("\n[1] Testing health endpoint...")
try:
    res = requests.get(f"{BASE_URL}/health", timeout=5)
    if res.status_code == 200:
        print("[PASS] Health check - Backend responding")
    else:
        print(f"[FAIL] Health - Status {res.status_code}")
except Exception as e:
    print(f"[FAIL] Health - {e}")
    exit(1)

# 2. Login
print("\n[2] Testing login endpoint...")
try:
    login_payload = {"phone": "+91-9876543210", "password": "raju123"}
    res = requests.post(f"{BASE_URL}/auth/login", json=login_payload, timeout=20)
    if res.status_code == 200:
        data = res.json()
        if data.get("success"):
            request_id = data["data"]["request_id"]
            otp = data["data"]["debug_otp"]
            print(f"[PASS] Login - OTP sent (code: {otp})")
        else:
            print(f"[FAIL] Login - {data.get('message')}")
            exit(1)
    else:
        print(f"[FAIL] Login - Status {res.status_code}")
        exit(1)
except Exception as e:
    print(f"[FAIL] Login - {e}")
    exit(1)

# 3. OTP Verification
print("\n[3] Testing OTP verification endpoint...")
try:
    otp_payload = {"request_id": request_id, "otp_code": otp}
    res = requests.post(f"{BASE_URL}/auth/verify-login-otp", json=otp_payload, timeout=10)
    if res.status_code == 200:
        data = res.json()
        if data.get("success"):
            token = data["data"]["token"]
            worker_id = data["data"]["worker_id"]
            gigscore = data["data"].get("gigscore", "N/A")
            print(f"[PASS] OTP verified - GigScore: {gigscore}")
        else:
            print(f"[FAIL] OTP - {data.get('message')}")
            exit(1)
    else:
        print(f"[FAIL] OTP - Status {res.status_code}")
        exit(1)
except Exception as e:
    print(f"[FAIL] OTP - {e}")
    exit(1)

headers = {"Authorization": f"Bearer {token}", "Content-Type": "application/json"}

# 4. Income Summary
print("\n[4] Testing income summary endpoint...")
try:
    res = requests.get(f"{BASE_URL}/income/summary", headers=headers, timeout=10)
    if res.status_code == 200:
        summary = res.json().get("data", {})
        print(f"[PASS] Income - This month: ₹{summary.get('total_this_month', 0)}")
    else:
        print(f"[FAIL] Income summary - Status {res.status_code}")
except Exception as e:
    print(f"[FAIL] Income - {e}")

# 5. GigScore Compute
print("\n[5] Testing GigScore compute endpoint...")
try:
    res = requests.get(f"{BASE_URL}/gigscore/compute", headers=headers, timeout=10)
    if res.status_code == 200:
        gs = res.json().get("data", {})
        print(f"[PASS] GigScore - Score: {gs.get('score', 'N/A')}, Label: {gs.get('label', 'N/A')}")
    else:
        print(f"[FAIL] GigScore - Status {res.status_code}")
except Exception as e:
    print(f"[FAIL] GigScore - {e}")

# 6. SOS Trigger
print("\n[6] Testing SOS trigger endpoint...")
try:
    sos_payload = {"latitude": 12.9352, "longitude": 77.6245}
    res = requests.post(f"{BASE_URL}/sos/trigger", headers=headers, json=sos_payload, timeout=10)
    if res.status_code == 200:
        sos_data = res.json().get("data", {})
        sos_id = sos_data.get("sos_id")
        nearby = len(sos_data.get("nearby_workers", []))
        print(f"[PASS] SOS triggered - ID: {sos_id}, Nearby workers: {nearby}")
        
        # Cancel SOS
        print("\n[7] Testing SOS cancel endpoint...")
        try:
            cancel_payload = {"sos_id": sos_id}
            res = requests.post(f"{BASE_URL}/sos/cancel", headers=headers, json=cancel_payload, timeout=10)
            if res.status_code == 200:
                print(f"[PASS] SOS cancelled")
            else:
                print(f"[FAIL] SOS cancel - Status {res.status_code}")
        except Exception as e:
            print(f"[FAIL] SOS cancel - {e}")
    else:
        print(f"[FAIL] SOS trigger - Status {res.status_code}")
except Exception as e:
    print(f"[FAIL] SOS - {e}")

# 8. Manual Income Entry
print("\n[8] Testing manual income entry endpoint...")
try:
    income_payload = {
        "platform": "swiggy",
        "amount": 250.75,
        "date": "2026-04-07",
        "hours_worked": 2.5,
        "notes": "Test entry"
    }
    res = requests.post(f"{BASE_URL}/income/manual-entry", headers=headers, json=income_payload, timeout=15)
    if res.status_code == 200:
        data = res.json()
        print(f"[PASS] Manual income - {data.get('message', 'Created')}")
    else:
        print(f"[FAIL] Manual income - Status {res.status_code}")
except Exception as e:
    print(f"[FAIL] Manual income - {e}")

# 9. Insurance
print("\n[9] Testing insurance endpoint...")
try:
    res = requests.get(f"{BASE_URL}/insurance/policy", headers=headers, timeout=10)
    if res.status_code == 200:
        policy = res.json().get("data", {})
        print(f"[PASS] Insurance - Status: {policy.get('status', 'N/A')}, Plan: {policy.get('plan', 'N/A')}")
    else:
        print(f"[FAIL] Insurance - Status {res.status_code}")
except Exception as e:
    print(f"[FAIL] Insurance - {e}")

# 10. Optimiser
print("\n[10] Testing optimiser endpoint...")
try:
    res = requests.get(f"{BASE_URL}/optimiser/recommendations", headers=headers, timeout=10)
    if res.status_code == 200:
        opt = res.json().get("data", {})
        zones = len(opt.get("best_zones", []))
        print(f"[PASS] Optimiser - {zones} recommended zones")
    else:
        print(f"[FAIL] Optimiser - Status {res.status_code}")
except Exception as e:
    print(f"[FAIL] Optimiser - {e}")

print("\n" + "="*60)
print("  TEST COMPLETED")
print("="*60 + "\n")
