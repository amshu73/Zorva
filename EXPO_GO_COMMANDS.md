# 📱 Zorva App - Expo Go Quick Start

## ✅ System Status (as of now)
- **Backend**: ✓ Running and healthy at `http://localhost:8000`
- **Expo Server**: ✓ Running at `http://localhost:19000`
- **Metro Bundler**: ✓ Compiling without errors
- **New Features**: ✓ All screens compiled and ready
  - 🤖 **Saathi AI** - Multilingual voice-enabled chatbot
  - 👩 **Sakhi Mode** - Women-focused safety features
  - 🏠 **More Hub** - Feature discovery interface

---

## 📲 How to Test in Expo Go (RIGHT NOW)

### Step 1: Get the QR Code
The Expo server is currently running at port 19000. On your phone's WiFi, connect to your machine:

```bash
# If you need to restart the Expo server, run:
cd "c:\Users\Amshu\OneDrive\Documents\New project\zorva\zorva-app"
npm start
```

**Visual QR Code Location:**
- Terminal will show QR code after "Waiting on http://localhost:19000"
- Or open: http://localhost:19000 in a browser

### Step 2: Open Expo Go on Your Phone
1. Download **Expo Go** from App Store or Google Play
2. Scan the QR code shown in the terminal/browser
3. App will load on your phone over local WiFi

### Step 3: Test Login
- **Phone**: `9876543210`
- **Password**: `raju123`

### Step 4: Verify New Features
After login, you'll see the **Zorva Pulse** UI with:
- **Tap "PL" (Pulse)** → See all features including:
  - Saathi AI (NEW) - Test multilingual chatbot
  - Sakhi Mode (NEW) - Women safety protection
  - All other existing features

---

## 🖥️ Backend Commands (if needed)

### Start Backend
```powershell
cd "c:\Users\Amshu\OneDrive\Documents\New project\zorva\zorva-backend"
& "c:\Users\Amshu\OneDrive\Documents\New project\.venv\Scripts\Activate.ps1"
python main.py
```

### Verify Backend Health
```bash
curl http://localhost:8000/health
# Expected: {"status":"ok","version":"1.0.0","product":"Zorva"}
```

### Test Login Endpoint
```bash
curl -X POST http://localhost:8000/auth/login \
  -H "Content-Type: application/json" \
  -d '{"phone":"9876543210","password":"raju123"}'
```

---

## 📱 Frontend/Expo Commands

### Start Expo Server
```powershell
cd "c:\Users\Amshu\OneDrive\Documents\New project\zorva\zorva-app"
npm start
```

### Custom Port (if 19000 is taken)
```powershell
npm start -- --port 19001
```

### Clear Cache & Rebuild
```powershell
npm start -- --clear
```

### Build for Android
```powershell
npm run android
```

### Build for iOS
```powershell
npm run ios
```

---

## 🔧 Network Configuration

### For Phone on Same WiFi
- **Machine Local IP**: Use `10.85.146.4` (your hotspot IP)
- **Backend Auto-Detection**: App dynamically detects host from Expo runtime
- **Backend URL**: http://10.85.146.4:8000
- **Expo Server**: http://10.85.146.4:19000

#### If Auto-Detection Fails:
Edit [zorva-app/config.js](zorva-app/config.js) line 25:
```javascript
export const API_BASE_URL = "http://10.85.146.4:8000";
```

---

## ✨ New Feature Flows to Test

### 1️⃣ Saathi AI Assistant
- **Route**: Dashboard → More (PL) → Saathi AI
- **Features**:
  - Language selection (EN, HI, KN, TA, TE)
  - Voice-enabled responses
  - Context-aware suggestions
  - Women/General modes
  - Quick replies and action cards

### 2️⃣ Sakhi Mode (Women Safety)
- **Route**: Dashboard → More (PL) → Sakhi Mode
- **Features**:
  - Guardian pulse check-ins
  - Stealth phrase activation
  - Night shift safety guidance
  - Women responder network
  - Real-time safety scoring

### 3️⃣ More Hub Discovery
- **Route**: Dashboard → More (PL)
- **All layered features in one interface**:
  - Pulse (current)
  - SOS, Legal Shield, Optimiser
  - Family Net, Collective, Profile

---

## 🐛 Troubleshooting

### Blank Screen After Login?
- Metro is compiling (watch terminal)
- Wait 10-15 seconds
- Hard refresh on phone

### "Cannot connect to backend"?
- Verify backend is running: `curl http://localhost:8000/health`
- Check phone is on same WiFi as machine
- Backend should be listening on `10.85.146.4:8000`

### Port Already in Use?
```powershell
# Find process on port 19000
Get-NetTCPConnection -LocalPort 19000

# Kill it if needed
Stop-Process -Id <PID> -Force
```

### Metro Transformer Error?
- Already fixed; if you see it again:
  - Delete node_modules: `Remove-Item -Recurse node_modules`
  - Reinstall: `npm install`
  - Restart: `npm start -- --clear`

---

## 📋 File Locations Reference

| Component | Path |
|-----------|------|
| Frontend Root | `zorva-app/` |
| Backend Root | `zorva-backend/` |
| Saathi AI Screen | [zorva-app/screens/AssistantScreen.js](zorva-app/screens/AssistantScreen.js) |
| Sakhi Mode Screen | [zorva-app/screens/WomenModeScreen.js](zorva-app/screens/WomenModeScreen.js) |
| More Hub Screen | [zorva-app/screens/MoreHubScreen.js](zorva-app/screens/MoreHubScreen.js) |
| Navigation Routes | [zorva-app/navigation/AppNavigator.js](zorva-app/navigation/AppNavigator.js) |
| Backend Support Endpoints | [zorva-backend/routers/support.py](zorva-backend/routers/support.py) |
| Support Services | [zorva-backend/services/support.py](zorva-backend/services/support.py) |

---

## ✅ Validation Checklist

- [x] Metro bundler running without "transformFile" errors
- [x] Backend health endpoint responding
- [x] Login endpoint working with demo credentials
- [x] All new screens added to navigation
- [x] Frontend support services defined
- [x] Backend support endpoints implemented
- [x] Expo server responding on port 19000
- [x] Network auto-detection configured

---

**Ready to scan the QR code and test! 🚀**
