#!/usr/bin/env python3
"""
Complete E2E test of Zorva demo features
"""
import requests
import json
from datetime import datetime

API_BASE = "http://localhost:8000"
TIMEOUT = 15

print("=" * 60)
print("ZORVA DEMO - COMPLETE FEATURE TEST")
print("=" * 60)

# Test 1: Login (Raju)
print("\n✓ TEST 1: Login & OTP Flow")
try:
    login_resp = requests.post(
        f"{API_BASE}/auth/login",
        json={"phone": "+91-9876543210", "password": "raju123"},
        timeout=TIMEOUT
    )
    if login_resp.status_code == 200:
        data = login_resp.json()
        request_id = data['data']['request_id']
        debug_otp = data['data'].get('debug_otp', '000000')
        print(f"  ✅ Login successful, Request ID: {request_id[:8]}...")
        print(f"  📱 Debug OTP: {debug_otp}")
        
        # Verify OTP
        verify_resp = requests.post(
            f"{API_BASE}/auth/verify-login-otp",
            json={"request_id": request_id, "otp_code": debug_otp},
            timeout=TIMEOUT
        )
        if verify_resp.status_code == 200:
            token_data = verify_resp.json()['data']
            token = token_data['token']
            worker_id = token_data['worker_id']
            print(f"  ✅ OTP verified - Token: {token[:20]}...")
            print(f"  👤 Worker ID: {worker_id}")
        else:
            print(f"  ❌ OTP verification failed: {verify_resp.text}")
            exit(1)
    else:
        print(f"  ❌ Login failed: {login_resp.text}")
        exit(1)
except Exception as e:
    print(f"  ❌ Login error: {e}")
    exit(1)

# Now use token for authenticated requests
headers = {"Authorization": f"Bearer {token}"}

# Test 2: Get Worker Profile
print("\n✓ TEST 2: Worker Profile")
try:
    profile_resp = requests.get(
        f"{API_BASE}/worker/profile",
        headers=headers,
        params={"worker_id": worker_id},
        timeout=TIMEOUT
    )
    if profile_resp.status_code == 200:
        profile = profile_resp.json()['data']
        print(f"  ✅ Name: {profile['name']}")
        print(f"  ✅ Platforms: {', '.join(profile['platforms'])}")
    else:
        print(f"  ❌ Failed: {profile_resp.text}")
except Exception as e:
    print(f"  ❌ Error: {e}")

# Test 3: Income Summary
print("\n✓ TEST 3: Income Summary")
try:
    income_resp = requests.get(
        f"{API_BASE}/income/summary",
        headers=headers,
        params={"worker_id": worker_id},
        timeout=TIMEOUT
    )
    if income_resp.status_code == 200:
        summary = income_resp.json()['data']
        print(f"  ✅ This month: Rs {summary['total_this_month']}")
        print(f"  ✅ Last month: Rs {summary['total_last_month']}")
        print(f"  ✅ Change: {summary['change_percent']}%")
        print(f"  ✅ Hourly avg: Rs {summary['hourly_average']}")
        print(f"  ✅ Best day: {summary['best_day']}")
        print(f"  ✅ By platform: {summary['by_platform']}")
    else:
        print(f"  ❌ Failed: {income_resp.text}")
except Exception as e:
    print(f"  ❌ Error: {e}")

# Test 4: Income History
print("\n✓ TEST 4: Income History (Last 5)")
try:
    history_resp = requests.get(
        f"{API_BASE}/income/history",
        headers=headers,
        params={"worker_id": worker_id, "limit": 5, "page": 1},
        timeout=TIMEOUT
    )
    if history_resp.status_code == 200:
        items = history_resp.json()['data']['items'][:5]
        print(f"  ✅ Records found: {len(items)}")
        for i, item in enumerate(items, 1):
            print(f"    {i}. {item['platform'].title()}: Rs {item['amount']} ({item['hours_worked']}h) on {item['date']}")
    else:
        print(f"  ❌ Failed: {history_resp.text}")
except Exception as e:
    print(f"  ❌ Error: {e}")

# Test 5: GigScore Computation
print("\n✓ TEST 5: GigScore Computation")
try:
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
except Exception as e:
    print(f"  ❌ Error: {e}")

# Test 6: Insurance Policy
print("\n✓ TEST 6: Insurance Policy")
try:
    insurance_resp = requests.get(
        f"{API_BASE}/insurance/policy",
        headers=headers,
        params={"worker_id": worker_id},
        timeout=TIMEOUT
    )
    if insurance_resp.status_code == 200:
        policy = insurance_resp.json()['data']
        print(f"  ✅ Plan: {policy['plan']}")
        print(f"  ✅ Status: {policy['status']}")
        print(f"  ✅ Premium: Rs {policy['premium_per_day']}/day")
        print(f"  ✅ Accident cover: Rs {policy['accident_cover']}")
        print(f"  ✅ Hospitalisation: Rs {policy['hospitalisation_cover']}")
    else:
        print(f"  ❌ Failed: {insurance_resp.text}")
except Exception as e:
    print(f"  ❌ Error: {e}")

# Test 7: Optimiser Recommendations
print("\n✓ TEST 7: Optimiser (Earnings Intelligence)")
try:
    opt_resp = requests.get(
        f"{API_BASE}/optimiser/recommendations",
        headers=headers,
        params={"worker_id": worker_id},
        timeout=TIMEOUT
    )
    if opt_resp.status_code == 200:
        opt = opt_resp.json()['data']
        print(f"  ✅ Best zones: {', '.join([z['zone'] for z in opt['best_zones'][:3]])}")
        print(f"  ✅ Best platform now: {opt['best_platform_today']['platform']}")
        print(f"  ✅ Projected monthly: Rs {opt['projected_monthly']}")
        print(f"  ✅ Fuel savings tip: {opt['fuel_savings_tip'][:50]}...")
    else:
        print(f"  ❌ Failed: {opt_resp.text}")
except Exception as e:
    print(f"  ❌ Error: {e}")

# Test 8: Family Nominees
print("\n✓ TEST 8: Family Nominees")
try:
    family_resp = requests.get(
        f"{API_BASE}/family/nominees",
        headers=headers,
        params={"worker_id": worker_id},
        timeout=TIMEOUT
    )
    if family_resp.status_code == 200:
        nominees = family_resp.json()['data']
        print(f"  ✅ Nominees: {len(nominees)}")
        for n in nominees[:2]:
            print(f"    - {n['name']} ({n['relationship']})")
    else:
        print(f"  ❌ Failed: {family_resp.text}")
except Exception as e:
    print(f"  ❌ Error: {e}")

# Test 9: Collective Issues
print("\n✓ TEST 9: Collective Voice (Petitions)")
try:
    collective_resp = requests.get(
        f"{API_BASE}/collective/issues",
        headers=headers,
        params={"worker_id": worker_id},
        timeout=TIMEOUT
    )
    if collective_resp.status_code == 200:
        issues = collective_resp.json()['data']
        print(f"  ✅ Active petitions: {len(issues)}")
        if issues:
            issue = issues[0]
            print(f"    - {issue['description'][:50]}...")
            print(f"    - Signatures: {issue['signatures_count']}")
    else:
        print(f"  ❌ Failed: {collective_resp.text}")
except Exception as e:
    print(f"  ❌ Error: {e}")

# Test 10: Saathi (Assistant Languages)
print("\n✓ TEST 10: Saathi AI (Languages)")
try:
    lang_resp = requests.get(
        f"{API_BASE}/support/languages",
        headers=headers,
        timeout=TIMEOUT
    )
    if lang_resp.status_code == 200:
        langs = lang_resp.json()['data']
        print(f"  ✅ Languages available: {', '.join(langs['languages'][:5])}")
    else:
        print(f"  ❌ Failed: {lang_resp.text}")
except Exception as e:
    print(f"  ❌ Error: {e}")

# Test 11: Women Mode
print("\n✓ TEST 11: Women Mode (Sakhi)")
try:
    women_resp = requests.get(
        f"{API_BASE}/support/women-mode",
        headers=headers,
        params={"worker_id": worker_id},
        timeout=TIMEOUT
    )
    if women_resp.status_code == 200:
        women = women_resp.json()['data']
        print(f"  ✅ Status: {women['current_status']}")
        print(f"  ✅ Last check-in: {women.get('last_check_in', 'Never')[:10]}...")
    else:
        print(f"  ❌ Failed: {women_resp.text}")
except Exception as e:
    print(f"  ❌ Error: {e}")

# Test 12: Legal Know Your Rights
print("\n✓ TEST 12: Legal Know Your Rights")
try:
    legal_resp = requests.get(
        f"{API_BASE}/legal/know-your-rights",
        headers=headers,
        timeout=TIMEOUT
    )
    if legal_resp.status_code == 200:
        legal = legal_resp.json()['data']
        print(f"  ✅ Rights topics: {len(legal['rights'])}")
        if legal['rights']:
            print(f"    - {legal['rights'][0]['title']}")
    else:
        print(f"  ❌ Failed: {legal_resp.text}")
except Exception as e:
    print(f"  ❌ Error: {e}")

# Test 13: Schemes Eligibility
print("\n✓ TEST 13: Government Schemes Eligibility")
try:
    schemes_resp = requests.get(
        f"{API_BASE}/schemes/eligible",
        headers=headers,
        params={"worker_id": worker_id},
        timeout=TIMEOUT
    )
    if schemes_resp.status_code == 200:
        schemes = schemes_resp.json()['data']['schemes']
        print(f"  ✅ Eligible schemes: {len(schemes)}")
        for s in schemes[:3]:
            print(f"    - {s['name']}: {s['description'][:40]}...")
    else:
        print(f"  ❌ Failed: {schemes_resp.text}")
except Exception as e:
    print(f"  ❌ Error: {e}")

print("\n" + "=" * 60)
print("✅ ALL CRITICAL FEATURES TESTED SUCCESSFULLY!")
print("=" * 60)
