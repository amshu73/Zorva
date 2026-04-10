# Team Setup Guide

## For New Team Members

### 1. Clone the Repository
```bash
git clone https://github.com/[your-org]/zorva.git
cd zorva
```

### 2. Backend Setup

#### Option A: Python Virtual Environment (Recommended)
```bash
cd zorva-backend

# Create virtual environment
python -m venv .venv

# Activate it
# On Windows:
.\.venv\Scripts\activate
# On Mac/Linux:
source .venv/bin/activate

# Install dependencies
pip install -r requirements.txt

# Configure environment
cp .env.example .env
# Edit .env with your credentials (see below)
```

#### Option B: Using Poetry
```bash
cd zorva-backend
poetry install
poetry shell
```

### 3. Frontend Setup
```bash
cd ../zorva-app

# Install dependencies
npm install

# Start development server
npm start
# Or: npx expo start
```

### 4. Configure Environment Variables

Create `.env` file in `zorva-backend/`:

```env
# Database (default is SQLite for demo)
DATABASE_URL=sqlite+aiosqlite:///./zorva_demo.db

# Email Configuration (REQUIRED for real OTP delivery)
SMTP_SERVER=smtp.gmail.com
SMTP_PORT=587
EMAIL_FROM=your-email@gmail.com
EMAIL_PASSWORD=your-app-password

# Optional: Keep the rest as is for demo mode
SECRET_KEY=demo-key-change-in-production
RAZORPAY_KEY_ID=
RAZORPAY_KEY_SECRET=
OPENAI_API_KEY=
TWILIO_ACCOUNT_SID=
TWILIO_AUTH_TOKEN=
FIREBASE_DATABASE_URL=
```

**Getting Gmail App Password:**
1. Go to https://myaccount.google.com/security
2. Enable "2-Step Verification" (if not enabled)
3. Go to https://myaccount.google.com/apppasswords
4. Select "Mail" and "Windows Computer"
5. Copy the 16-character password
6. Paste into `.env` as `EMAIL_PASSWORD`

### 5. Run the App

**Terminal 1 - Backend:**
```bash
cd zorva-backend
python -m uvicorn main:app --host 0.0.0.0 --port 8000
```

**Terminal 2 - Frontend:**
```bash
cd zorva-app
npm start
```

The frontend will show you a QR code. Scan it with **Expo Go** app on your phone.

### 6. Test Login

- **Phone**: `9876543210`
- **Password**: `raju123`
- **OTP**: Check your email or look for debug OTP in console (demo mode)

---

## Development Workflow

### Creating a Feature Branch
```bash
git checkout -b feature/your-feature-name
```

### Committing Changes
```bash
# See changes
git status

# Stage changes
git add .

# Commit with descriptive message
git commit -m "feat: add new feature description"

# Or: git commit -m "fix: bug fix description"
# Or: git commit -m "docs: update documentation"
```

### Pushing to GitHub
```bash
git push origin feature/your-feature-name
```

Then create a Pull Request on GitHub.

### Syncing with Main
```bash
git fetch origin
git pull origin main
```

---

## Project Folder Structure

```
zorva/
│
├── zorva-backend/
│   ├── routers/
│   │   ├── auth.py          → Login, Register, OTP verification
│   │   ├── gigscore.py      → GigScore endpoints
│   │   ├── insurance.py     → Insurance data
│   │   ├── income.py        → Income optimization
│   │   ├── sos.py           → Emergency SOS
│   │   └── ...
│   ├── services/
│   │   ├── auth.py          → JWT token creation
│   │   ├── otp.py           → OTP generation & verification
│   │   ├── email_service.py → Email sending
│   │   ├── whatsapp.py      → WhatsApp messages
│   │   ├── firebase_store.py → Firebase fallback
│   │   └── ...
│   ├── models.py            → Database schemas (Worker, Insurance, etc.)
│   ├── schemas.py           → Pydantic request/response models
│   ├── main.py              → FastAPI app entry point
│   ├── config.py            → Configuration & settings
│   ├── requirements.txt     → Python dependencies
│   ├── .env.example         → Environment template
│   └── .env                 → (LOCAL ONLY, don't commit)
│
├── zorva-app/
│   ├── screens/
│   │   ├── LoginScreenOtp.js     → 2-step login UI
│   │   ├── DashboardScreen.js    → Main dashboard
│   │   ├── AssistantScreen.js    → Voice chatbot
│   │   ├── InsuranceScreen.js    → Insurance info
│   │   ├── SOSScreen.js          → Emergency SOS
│   │   └── ...
│   ├── components/
│   │   ├── LoadingSpinner.js
│   │   ├── GigScoreCard.js
│   │   ├── SOSButton.js
│   │   └── ...
│   ├── services/
│   │   ├── api.js           → HTTP client
│   │   ├── auth.js          → Login, OTP, token management
│   │   └── ...
│   ├── navigation/
│   │   ├── AuthNavigator.js → Login/Register screens
│   │   ├── AppNavigator.js  → Main app navigation
│   │   └── ...
│   ├── config.js            → Colors, constants
│   ├── App.js               → Entry point
│   ├── package.json
│   └── metro.config.js
│
├── .gitignore               → What not to commit
├── README.md                → Project overview
└── SETUP.md                 → This file
```

---

## Key Files for Each Feature

### Adding OTP to New Password Reset Feature:
- Backend: `zorva-backend/services/otp.py` (has OTP generation logic)
- Backend: `zorva-backend/routers/auth.py` (add new endpoint)
- Frontend: `zorva-app/services/auth.js` (add API call)

### Adding New Insurance Type:
- Backend: `zorva-backend/models.py` (update Insurance schema)
- Backend: `zorva-backend/routers/insurance.py` (add endpoint)
- Frontend: `zorva-app/screens/InsuranceScreen.js` (update UI)

### Connecting New Button to Backend:
1. Add endpoint in `zorva-backend/routers/[feature].py`
2. Call it from `zorva-app/services/api.js`
3. Add UI in appropriate screen
4. Ensure `worker_id` is included in all API requests!

---

## Testing Checklist Before Push

- [ ] Backend runs without errors: `python -m uvicorn main:app --reload`
- [ ] Frontend starts: `npm start`
- [ ] Can login with 9876543210 / raju123
- [ ] OTP screen appears after login
- [ ] Can submit OTP (demo or real email)
- [ ] Dashboard loads after OTP verification
- [ ] At least one feature button works

---

## Common Issues

### "Port 8000 already in use"
```bash
# On Windows:
Get-NetTCPConnection -LocalPort 8000 | Stop-Process -Force

# On Mac/Linux:
lsof -i :8000 | grep LISTEN | awk '{print $2}' | xargs kill -9
```

### "ModuleNotFoundError" (Backend)
```bash
# Ensure virtual environment is activated
# Then reinstall:
pip install -r requirements.txt
```

### "npm: command not found" (Frontend)
```bash
# Install Node.js from https://nodejs.org/
# Or use nvm: https://github.com/nvm-sh/nvm
```

### "Expo won't connect"
```bash
# Try tunnel mode:
npx expo start --tunnel

# Or reset:
npx expo start --clear
```

---

## Need Help?

1. Check existing GitHub Issues
2. Ask on team chat
3. Create a new Issue with details and error messages
