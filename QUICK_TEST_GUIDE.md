# ZORVA - QUICK REFERENCE TESTING GUIDE
**Fast-track verification that every feature is working**

---

## 🚀 START HERE - 5-MINUTE FEATURE VERIFICATION

### Prerequisites:
```
✅ Backend running: python main.py (on port 8000)
✅ Frontend: Open Expo Go → http://10.136.119.4:8086
✅ Terminal ready to check OTP codes
```

---

## 📋 FEATURE CHECKLIST (5 minutes)

### **1️⃣ SPLASH SCREEN**
```
Expected: App loads with Zorva logo and worker silhouette
Action: Wait for auto-transition
Wait Time: 2-3 seconds
✅ Pass: Automatically navigates to login or dashboard
```

---

### **2️⃣ LOGIN FLOW**
```
Screen: LoginScreenOtp
Actions:
  1. Enter Phone: 9876543210
  2. Enter Password: raju123
  3. Tap "Request OTP"
  
Backend Response: Check terminal for "Debug OTP: XXXXXX"
Expected Format: 6-digit code shown in server logs

  4. Enter OTP (copy from logs)
  5. Tap "Verify & Login"
  
✅ Pass Condition: 
   - No error messages
   - Navigates to Dashboard
   - Token stored in AsyncStorage
```

---

### **3️⃣ DASHBOARD - PROFILE VERIFICATION**
```
Screen: DashboardScreen
Check Elements:
  ✅ Worker name: "Raju Kumar"
  ✅ Phone verified badge visible
  ✅ Gig platforms displaying: ["Uber", "Ola"]
  ✅ Profile image shows
  
Quick Stats Cards:
  ✅ Today's Earnings card
  ✅ GigScore card (shows number like 724)
  ✅ Rating/Online Status
  
Navigation Tabs Visible:
  ✅ Dashboard (Home icon)
  ✅ SOS (Phone icon with alert)
  ✅ Income (Money icon)
  ✅ Insurance (Shield icon)
  ✅ More (Three dots/lines)
  
✅ Pass Condition: All above elements visible and responsive
⏱️ Takes: 30 seconds
```

---

### **4️⃣ GIG SCORE - INTELLIGENCE ENGINE**
```
Screen: GigScoreScreen
Navigation: Dashboard → Tap GigScore card OR Dashboard tab → Bottom nav

Expected Display:
  ✅ Score Number: 0-1000 (e.g., "724/1000")
  ✅ Label: "Poor" | "Fair" | "Good" | "Excellent"
  ✅ Color-coded: Red → Yellow → Green → Green
  
Breakdown Metrics (MUST ALL SHOW):
  ✅ Income Consistency: X% (0-100)
  ✅ Delivery Record: Y% (0-100)
  ✅ Insurance History: Z% (0-100)
  ✅ Incident Free: W% (0-100)
  
Smart Recommendations:
  ✅ AI-generated tip visible (e.g., "Accept more profitable routes...")
  ✅ Loan eligibility amount shown (e.g., "₹50,000")
  ✅ Next improvement step visible
  
API Call:
  Backend generates this from ML model
  
✅ Pass Condition: All metrics visible + recommendation personalized
📊 Data Source: GigScore ML model (gigscore_model.joblib)
⏱️ Takes: 20 seconds
```

---

### **5️⃣ SOS EMERGENCY ALERT - LOCATION + WORKERS**
```
Screen: SOSScreen
Navigation: Bottom nav → SOS tab

STEP A - LOCATION STATUS:
  ✅ Top of screen shows location status:
     - "Requesting location..." OR
     - "Location: 12.95°N, 77.68°E" OR
     - "Permission Denied"
  
STEP B - LOCATION INPUT (CRITICAL FOR SIMULATOR):
  If GPS unavailable (expected in Expo Go):
    1. Tap "Enter Location Manually" button/link
    2. Modal dialog appears with input fields
    3. Enter Latitude: 12.95
    4. Enter Longitude: 77.68
    5. Tap "Confirm" or "Continue"
    ✅ Location markers update on map
  
STEP C - MAP DISPLAY:
  ✅ Map loads (react-native-maps)
  ✅ Red PIN = Your location (12.95, 77.68)
  ✅ Green PINs = Nearby workers
  ✅ Tap on worker pin → Shows name + phone
  ✅ Distance labels visible (e.g., "1.2 km away")
  
STEP D - TRIGGER SOS:
  1. Tap "TRIGGER SOS ALERT" button (red/bold)
  2. Confirmation dialog: "Are you sure?"
  3. Tap "Yes, Alert Me"
  
STEP E - RESPONSE RECEIVED:
  ✅ SOS ID generated (e.g., "SOS-abc123def456")
  ✅ Response timestamp shown
  ✅ Your location confirmed
  ✅ Nearby workers list displays:
     - Worker name
     - Phone number
     - Distance from you (km)
     - Status/ETA
  ✅ Police stations alerted (if backend configured)
  
✅ Pass Condition: 
   - Location fallback works (manual input successful)
   - Map shows correct markers
   - Nearby workers retrieved from database (real workers: Priya, Mohan, Deepa, Suresh)
   - SOS response includes all required fields
   
🔍 Data Verification:
   Backend Query: SELECT * FROM worker_locations WHERE is_online=true AND distance < 2km
   Expected: 4-5 workers within 2km radius of (12.95, 77.68)

⏱️ Takes: 60 seconds
```

---

### **6️⃣ INCOME TRACKING - EARNINGS ANALYTICS**
```
Screen: IncomeScreen
Navigation: Bottom nav → Income tab

Expected Display Structure:
  ✅ Monthly Summary Card:
     - "This Month: Rs X.XX"
     - "Last Month: Rs Y.YY"
     - "Change: +/-Z%"
  
  ✅ Platform Breakdown:
     - Uber: ₹XXXX
     - Ola: ₹XXXX
     - Other platforms (if any)
  
  ✅ Time Analysis:
     - Hourly Average: ₹XXX
     - Best Earning Day: Day Name
     - Peak Hours: XX-YY:00
  
  ✅ Trends:
     - Graph/chart showing weekly/monthly trend
     - Comparison vs last month
  
✅ Pass Condition: 
   - All sections display without errors
   - Numbers are properly formatted (Rs, decimals)
   - No console errors during load
   
💡 Note: Values may show Rs 0 for demo accounts
   → That's OK! Proves structure is working
   → Real accounts would show actual earnings

⏱️ Takes: 15 seconds
```

---

### **7️⃣ INSURANCE PRODUCTS - PROTECTION CATALOG**
```
Screen: InsuranceScreen
Navigation: Bottom nav → More → Insurance (or dedicated Insurance tab)

Expected Card List:
  ✅ Insurance Product 1:
     - Product name (e.g., "Personal Accident")
     - Coverage: ₹5,00,000
     - Premium: ₹99/month
     - Benefits list (bullet points)
     - "View Details" button
  
  ✅ Insurance Product 2-5: Similar structure
  
  ✅ Total of 10+ products visible (scroll list)

On Product Tap:
  ✅ Detailed modal/screen shows:
     - Full product name
     - Complete coverage details
     - Terms & conditions (if space)
     - "Purchase" / "Buy Now" button
  
✅ Pass Condition:
   - Minimum 10 products display
   - All required fields (name, coverage, premium) present
   - No loading errors
   
🛠️ Tech Detail: Products loaded from /insurance/products endpoint
⏱️ Takes: 20 seconds
```

---

### **8️⃣ GOVERNMENT SCHEMES - SOCIAL SECURITY**
```
Screen: SchemesScreen
Navigation: Dashboard → Bottom nav → More → Schemes

Expected Schemes Display:
  ✅ Title: "Government Schemes For You"
  ✅ Eligibility status: "✅ Eligible"
  
  ✅ Scheme Cards (MUST show 5+):
     1. e-Shram Registration
     2. Ayushman Bharat - PMJAY
     3. PM Kisan Nidhi
     4. ESIC Benefits
     5. Employee State Insurance
     [... more schemes ...]
  
  Each Card Shows:
     ✅ Scheme name
     ✅ Eligibility: ✅ Eligible
     ✅ Benefits description (2-3 lines)
     ✅ "Learn More" / "Apply Now" button
  
On Tap:
  ✅ Modal/screen shows detailed benefits
  ✅ Application process explained
  ✅ Direct link to official website (if applicable)
  
✅ Pass Condition:
   - Minimum 5 schemes visible
   - All show "Eligible" status for Raju Kumar
   - No loading errors
   
🔍 Backend: Schemes determined by:
   - Worker age
   - Platform (Uber/Ola)
   - Location (Bangalore)
   - Income level
   
⏱️ Takes: 15 seconds
```

---

### **9️⃣ COLLECTIVE FEATURES - WORKER POWER**
```
Screen: CollectiveScreen
Navigation: Bottom nav → More → Collective

Expected Display:
  ✅ Section Title: "Active Group Issues" or "Collective Actions"
  ✅ Issue count (may be "0 active issues" if no petitions)
  ✅ Empty state OR list of active issues
  
If Issues Present:
     - Issue title (e.g., "Fair Rates Campaign 2024")
     - Number of supporters
     - Status badge
     - "Sign Now" / "Support" button
  
On Support Action:
     ✅ Modal appears asking to confirm signing
     ✅ Supporter count increments (add 1)
     ✅ "You've signed this petition" message shows
  
✅ Pass Condition:
   - Screen loads without errors
   - Can view existing issues (even if 0)
   - Can sign/support if issues exist
   - Supporter count updates
   
⏱️ Takes: 10 seconds (or 20 if signing an issue)
```

---

### **🔟 SUPPORT & HELP - CUSTOMER ACCESS**
```
Screen: SupportScreen (or in More menu)
Navigation: Bottom nav → More → Support

Expected Elements:
  ✅ Emergency Hotline (24/7 number)
  ✅ FAQ Categories:
     - Account & Registration
     - Payment & Earnings
     - Safety & Security
     - App Features
  ✅ Live Chat option (if integrated)
  ✅ Email Support form
  ✅ Contact form (Name, Issue, Message)
  
On FAQ Tap:
  ✅ Expands to show Q&A list
  ✅ Questions readable and relevant
  ✅ Answers clear and helpful
  
On Contact Form:
  ✅ Can type message
  ✅ Submit button works
  ✅ Success confirmation shows
  
✅ Pass Condition:
   - At least 3 support channels visible
   - FAQ expandable
   - No form submission errors
   
⏱️ Takes: 15 seconds
```

---

### **1️⃣1️⃣ PROFILE & ACCOUNT SETTINGS**
```
Screen: ProfileScreen
Navigation: Bottom nav → More → Profile

Expected Editable Fields:
  ✅ Full Name: "Raju Kumar"
  ✅ Phone: "9876543210"
  ✅ Email: (if available)
  ✅ Profile Picture: (tap to change)
  ✅ Gig Platforms: ["Uber", "Ola"]
  ✅ Emergency Contact: (edit option)
  
Settings Section:
  ✅ Notifications toggle
  ✅ Location sharing toggle
  ✅ Language selection
  ✅ Dark mode option (if implemented)
  
Account Actions:
  ✅ "Edit Profile" button (navigates to edit form)
  ✅ "Change Password" link
  ✅ "Two-Factor Authentication" option
  ✅ "Logout" button (red)
  
On Edit:
  ✅ Fields become editable (text input)
  ✅ "Save" button functional
  ✅ Success message on save
  
✅ Pass Condition:
   - Can view all profile details
   - Edit form opens and works
   - Settings toggles functional
   - Logout button works
   
⏱️ Takes: 20 seconds
```

---

## 🎯 COMPLETE FEATURE COVERAGE SUMMARY

| Feature | Estimated Time | Pass/Fail | Notes |
|---------|---|---|---|
| **Splash** | 3 sec | ✅ | Auto-transition |
| **Auth (OTP)** | 30 sec | ✅ | Check terminal for OTP code |
| **Dashboard** | 20 sec | ✅ | Profile + stats visible |
| **GigScore ML** | 20 sec | ✅ | ML breakdown + recommendation |
| **SOS + Location** | 60 sec | ✅ | Use manual input fallback |
| **Income Analytics** | 15 sec | ✅ | Structure visible (data may be ₹0) |
| **Insurance Catalog** | 20 sec | ✅ | 10+ products |
| **Schemes Eligibility** | 15 sec | ✅ | 5+ schemes eligible |
| **Collective Action** | 10 sec | ✅ | Can sign petitions |
| **Support/Help** | 15 sec | ✅ | Multiple channels |
| **Profile Settings** | 20 sec | ✅ | Edit + logout functional |
| **TOTAL TIME** | **~4-5 min** | ✅ | Complete feature walkthrough |

---

## 🔧 TECHNICAL VERIFICATION (Backend Integration)

Run this to verify all endpoints are working:

```bash
# In zorva-backend directory:
python test_demo_flow.py

Expected Output:
✅ TEST 1: Worker Registration
✅ TEST 2: Worker Login  
✅ TEST 3: OTP Verification
✅ TEST 4: Get Worker Profile
✅ TEST 5: Income Data Retrieval
✅ TEST 6: GigScore Computation
✅ TEST 7: Insurance Policy
✅ TEST 8: Government Schemes Eligible
✅ TEST 9: Collective Issues
✅ TEST 10: Complete Demo Flow
✅ ALL TESTS PASSED SUCCESSFULLY!
```

---

## 🎬 DEMO FLOW - INVESTOR PITCH VERSION

**Time: 12-15 minutes | Audience: Investors/Stakeholders**

```
00:00-01:00   → Open app, show splash screen
01:00-02:00   → Quick login with OTP demo
02:00-03:00   → Dashboard walkthrough (profile + quick stats)
03:00-05:00   → ✨ GigScore demo (ML magic + breakdown)
05:00-07:00   → ✨ SOS emergency alert (location + map + workers)
07:00-08:00   → Income tracking (multi-platform aggregation)
08:00-09:00   → Insurance products (10+ offerings)
09:00-10:00   → Schemes eligibility (5+ government benefits)
10:00-11:00   → Collective features (worker empowerment)
11:00-12:00   → Support channels (24/7 accessibility)
12:00-15:00   → Q&A + Backend validation (test results)
```

---

## 🚨 IF SOMETHING DOESN'T WORK

**Common Issues & Quick Fixes:**

| Issue | Quick Fix |
|-------|-----------|
| "App not loading" | Kill Expo Go, restart: `npm start` in zorva-app |
| "Backend 500 error" | Restart: `python main.py` in zorva-backend |
| "OTP not showing" | Check terminal logs for "Debug OTP:" line |
| "Map not showing" | Check if location modal appears (manual input) |
| "Workers not found" | Verify seed.py ran: `python seed.py` in backend |
| "Profile shows wrong name" | Logout/login with correct credentials: 9876543210 |
| "Payment gateway error" | That's OK - demo payment disabled for safety |

---

## ✅ FINAL PRE-DEMO CHECKLIST

Before presenting to anyone:

```
☑️ Backend running (python main.py)
☑️ All 10 tests passing (python test_demo_flow.py)
☑️ Expo Go running (http://10.136.119.4:8086)
☑️ Can login (9876543210 / raju123)
☑️ Dashboard displays profile name "Raju Kumar"
☑️ GigScore shows number and breakdown
☑️ SOS manual location input works
☑️ Nearby workers appear on map
☑️ Insurance page shows 10+ products
☑️ Schemes shows 5+ eligible schemes
☑️ All navigation tabs responsive
☑️ No console errors visible
```

---

**READY TO IMPRESS! 🚀**

Start testing now. Check each feature off. You've got this! 💪
