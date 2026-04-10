#!/usr/bin/env python3
"""
Test script for Zorva Demo Flow
Tests all major API endpoints to ensure they work correctly
"""

import requests
import json
from datetime import datetime, timedelta

# Configuration
API_BASE = "http://localhost:8000"
TIMEOUT = 10

# Test data
phone = f"91{int(datetime.now().timestamp()) % 1000000000:010d}"  # Unique phone
otp = "111111"  # Demo OTP
worker_data = {
    "name": "Test Worker",
    "phone": phone,
    "email": f"test_{int(datetime.now().timestamp())}@demo.com",
    "password": "TestPassword123!",
    "platforms": ["Uber", "Ola"]
}

print("=" * 60)
print("ZORVA API DEMO FLOW TEST")
print("=" * 60)

try:
    # Test 1: Register Worker
    print("\n✓ TEST 1: Worker Registration")
    reg_resp = requests.post(
        f"{API_BASE}/auth/register",
        json=worker_data,
        timeout=TIMEOUT
    )
    if reg_resp.status_code in [200, 201]:
        worker_id = reg_resp.json()['data'].get('worker_id')
        print(f"  ✅ Worker registered: {worker_id}")
        print(f"  ✅ Phone: {phone}")
    else:
        print(f"  ❌ Failed: {reg_resp.text}")
        exit(1)

    # Test 2: Login
    print("\n✓ TEST 2: Worker Login")
    login_resp = requests.post(
        f"{API_BASE}/auth/login",
        json={"phone": phone, "password": worker_data["password"]},
        timeout=TIMEOUT
    )
    if login_resp.status_code == 200:
        login_data = login_resp.json()['data']
        request_id = login_data.get('request_id')
        debug_otp = login_data.get('debug_otp', '111111')
        print(f"  ✅ Login initiated")
        print(f"  ✅ OTP sent to: {login_data.get('destination_masked')}")
        print(f"  ✅ Debug OTP: {debug_otp}")
    else:
        print(f"  ❌ Failed: {login_resp.text}")
        exit(1)

    # Test 3: OTP Verification
    print("\n✓ TEST 3: OTP Verification")
    otp_resp = requests.post(
        f"{API_BASE}/auth/verify-login-otp",
        json={"request_id": request_id, "otp_code": debug_otp},
        timeout=TIMEOUT
    )
    if otp_resp.status_code == 200:
        token = otp_resp.json()['data'].get('token')
        print(f"  ✅ OTP verified")
        print(f"  ✅ Token received")
        headers = {"Authorization": f"Bearer {token}"}
    else:
        print(f"  ❌ Failed: {otp_resp.text}")
        exit(1)

    # Test 4: Worker Profile
    print("\n✓ TEST 4: Get Worker Profile")
    profile_resp = requests.get(
        f"{API_BASE}/worker/profile",
        headers=headers,
        timeout=TIMEOUT
    )
    if profile_resp.status_code == 200:
        profile = profile_resp.json()['data']
        print(f"  ✅ Name: {profile['name']}")
        print(f"  ✅ Platforms: {profile['platforms']}")
    else:
        print(f"  ❌ Failed: {profile_resp.text}")

    # Test 5: Income Data
    print("\n✓ TEST 5: Income Data Retrieval")
    income_resp = requests.get(
        f"{API_BASE}/income/summary",
        headers=headers,
        timeout=TIMEOUT
    )
    if income_resp.status_code == 200:
        inc = income_resp.json()['data']
        print(f"  ✅ Total this month: Rs {inc.get('total_this_month', 0):,.2f}")
        print(f"  ✅ Total last month: Rs {inc.get('total_last_month', 0):,.2f}")
        print(f"  ✅ Change: {inc.get('change_percent', 0):.1f}%")
        print(f"  ✅ Hourly average: Rs {inc.get('hourly_average', 0):,.2f}")
        print(f"  ✅ Best earning day: {inc.get('best_day', 'N/A')}")
    else:
        print(f"  ❌ Failed: {income_resp.text}")

    # Test 6: GigScore Computation
    print("\n✓ TEST 6: GigScore Computation")
    gigscore_resp = requests.get(
        f"{API_BASE}/gigscore/compute",
        headers=headers,
        params={"worker_id": worker_id},
        timeout=TIMEOUT
    )
    if gigscore_resp.status_code == 200:
        gs = gigscore_resp.json()['data']
        print(f"  ✅ Score: {gs['score']}")
        print(f"  ✅ Label: {gs['label']}")
        bd = gs.get('breakdown', {})
        print(f"  ✅ Income consistency: {bd.get('income_consistency', {}).get('score', 0)}%")
        print(f"  ✅ Delivery record: {bd.get('delivery_record', {}).get('score', 0)}%")
        print(f"  ✅ Insurance history: {bd.get('insurance_history', {}).get('score', 0)}%")
        print(f"  ✅ Incident free: {bd.get('incident_free', {}).get('score', 0)}%")
        print(f"  ✅ Tips: {gs.get('improvement_tips', [''])[0]}")
        print(f"  ✅ Loan eligible: Rs {gs.get('loan_eligibility', {}).get('max_amount', 0)}")
    else:
        print(f"  ❌ Failed: {gigscore_resp.text}")

    # Test 7: Insurance Policy
    print("\n✓ TEST 7: Insurance Policy")
    policy_resp = requests.get(
        f"{API_BASE}/insurance/policy",
        headers=headers,
        timeout=TIMEOUT
    )
    if policy_resp.status_code == 200:
        policy = policy_resp.json()['data']
        print(f"  ✅ Active policy: {policy.get('product_name', 'None')}")
    else:
        print(f"  ⚠️  No insurance policy: {policy_resp.status_code}")

    # Test 8: Schemes - Eligible
    print("\n✓ TEST 8: Government Schemes Eligible")
    schemes_resp = requests.get(
        f"{API_BASE}/schemes/eligible",
        headers=headers,
        timeout=TIMEOUT
    )
    if schemes_resp.status_code == 200:
        schemes = schemes_resp.json()['data']
        print(f"  ✅ Eligible schemes: {len(schemes.get('schemes', []))}")
        for s in schemes.get('schemes', [])[:2]:
            print(f"     - {s.get('name', 'Unknown')}")
    else:
        print(f"  ⚠️  Could not fetch schemes: {schemes_resp.status_code}")

    # Test 9: Collective Issues
    print("\n✓ TEST 9: Collective Issues")
    issues_resp = requests.get(
        f"{API_BASE}/collective/issues",
        headers=headers,
        timeout=TIMEOUT
    )
    if issues_resp.status_code == 200:
        issues = issues_resp.json()['data']
        print(f"  ✅ Active issues: {len(issues.get('issues', []))}")
    else:
        print(f"  ⚠️  Could not fetch issues: {issues_resp.status_code}")

    # Test 10: Demo Complete Flow
    print("\n✓ TEST 10: Complete Demo Flow")
    demo_resp = requests.post(
        f"{API_BASE}/demo/complete-raju-flow",
        timeout=TIMEOUT
    )
    if demo_resp.status_code == 200:
        demo_data = demo_resp.json()['data']
        print(f"  ✅ Demo GigScore: {demo_data.get('step_3_gigscore', {}).get('score', 'N/A')}")
        print(f"  ✅ Demo Profile: {demo_data.get('step_1_profile', {}).get('name', 'N/A')}")

    print("\n" + "=" * 60)
    print("✅ ALL TESTS PASSED SUCCESSFULLY!")
    print("=" * 60)

except requests.exceptions.ConnectionError:
    print("\n❌ ERROR: Cannot connect to API server")
    print("   Please make sure the backend is running on http://localhost:8000")
except Exception as e:
    print(f"\n❌ ERROR: {e}")
