# Zorva 🚀

**Financial protection platform for gig workers** - Built with React Native (Expo), FastAPI, and Firebase.

Zorva helps gig workers with insurance, income optimization, legal support, family protection, and emergency SOS features.

---

## 🎯 Quick Start

### Backend Setup
```bash
cd zorva-backend
pip install -r requirements.txt
cp .env.example .env

# Edit .env with your actual credentials:
# - EMAIL_FROM: your-email@gmail.com
# - EMAIL_PASSWORD: your-app-password (from https://myaccount.google.com/apppasswords)
# - TWILIO_* : (optional, for WhatsApp OTP)

python -m uvicorn main:app --host 0.0.0.0 --port 8000
```

### Frontend Setup
```bash
cd zorva-app
npm install
npm start
# Scan QR code in Expo Go OR visit exp://your-ip:8082
```

---

## 📋 Demo Credentials
```
Phone: 9876543210
Password: raju123
```

After clicking "Send OTP", you'll receive an OTP via email (or see debug OTP in demo mode).

---

## 🔑 Key Features

✅ **OTP-based 2-step Login** - Secure authentication with email/WhatsApp OTP
✅ **Voice Chatbot (Saathi AI)** - Multilingual AI assistant
✅ **Insurance Module** - Health & accident coverage display
✅ **Income Optimization** - GigScore tracking
✅ **Legal Support** - Legal aid resources
✅ **Family Protection** - Family member management
✅ **Women Safety Mode** - Dedicated safety features
✅ **Emergency SOS** - Quick alert system

---

## 🛠️ Technology Stack

| Layer | Tech |
|-------|------|
| **Frontend** | React Native, Expo, AsyncStorage |
| **Backend** | FastAPI, SQLAlchemy, PostgreSQL/SQLite |
| **Auth** | JWT + 2-step OTP |
| **Storage** | Firebase Realtime DB (with fallback) |
| **Payments** | Razorpay (demo mode available) |
| **AI** | OpenAI (demo mode available) |

---

## 📧 Email Configuration (OTP Delivery)

### Option 1: Gmail (Recommended)
1. Enable 2-Step Verification: https://myaccount.google.com/security
2. Generate App Password: https://myaccount.google.com/apppasswords
3. Fill in `.env`:
   ```
   EMAIL_FROM=your-email@gmail.com
   EMAIL_PASSWORD=your-16-char-app-password
   ```

### Option 2: Other SMTP Providers
```env
SMTP_SERVER=smtp-mail.outlook.com  # for Outlook
SMTP_PORT=587
EMAIL_FROM=your-email@outlook.com
EMAIL_PASSWORD=your-password
```

---

## 🚀 Development Workflow

1. **Pull latest**: `git pull origin main`
2. **Create feature branch**: `git checkout -b feature/your-feature`
3. **Make changes**: Backend in `zorva-backend/`, Frontend in `zorva-app/`
4. **Test locally**: Run both servers and test in Expo Go
5. **Commit**: `git commit -m "feat: description"`
6. **Push**: `git push origin feature/your-feature`
7. **Create Pull Request** on GitHub

---

## 📁 Project Structure

```
zorva/
├── zorva-backend/          # FastAPI Python server
│   ├── routers/            # API endpoints
│   ├── services/           # Business logic (email, OTP, auth)
│   ├── models.py           # Database schemas
│   ├── config.py           # Configuration
│   ├── requirements.txt    # Python dependencies
│   └── .env                # (Local only, don't commit)
│
├── zorva-app/              # React Native Expo app
│   ├── screens/            # App screens
│   ├── components/         # Reusable components
│   ├── services/           # API & auth services
│   ├── navigation/         # Navigation setup
│   ├── config.js           # Colors & constants
│   └── package.json        # JS dependencies
│
└── README.md               # This file
```

---

## 🧪 Testing

### Backend Health Check
```bash
curl http://10.85.146.4:8000/health
```

### Login Flow
```bash
# Step 1: Request OTP
curl -X POST http://10.85.146.4:8000/auth/login \
  -H "Content-Type: application/json" \
  -d '{"phone":"9876543210","password":"raju123"}'

# Step 2: Verify OTP (use debug_otp from response)
curl -X POST http://10.85.146.4:8000/auth/verify-login-otp \
  -H "Content-Type: application/json" \
  -d '{"request_id":"xxx","otp_code":"123456"}'
```

---

## 🔐 Important: Environment Variables

**NEVER commit `.env` file!** It contains:
- Email credentials
- JWT secrets
- API keys
- Firebase credentials

Always use `.env.example` as template and keep actual `.env` local only.

---

## 🐛 Troubleshooting

| Issue | Solution |
|-------|----------|
| Backend won't start | Kill old processes: `Get-NetTCPConnection -LocalPort 8000 \| Stop-Process` |
| Port 8000 in use | Change port or kill conflicting process |
| OTP not sending | Check `.env` has EMAIL_FROM and EMAIL_PASSWORD |
| App can't reach backend | Verify backend is running at `http://10.85.146.4:8000` |
| Expo won't load | Try: `expo start --tunnel` or update Expo CLI |

---

## 📞 Support

For issues or questions, create a GitHub Issue or contact the team.

---

## 📝 Notes

- All external services (Firebase, Razorpay, OpenAI, Twilio) have **demo fallback modes**
- Local SQLite database used if PostgreSQL not configured
- When pushing to GitHub, ensure `.env` is in `.gitignore`
- Team members should copy `.env.example` → `.env` and fill in their own credentials
