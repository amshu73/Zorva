from __future__ import annotations

from datetime import datetime, timedelta

from config import get_settings

try:
    from openai import OpenAI
except Exception:
    OpenAI = None


settings = get_settings()

LANGUAGE_META = {
    "en": {"label": "English", "voice_locale": "en-IN"},
    "hi": {"label": "Hindi", "voice_locale": "hi-IN"},
    "kn": {"label": "Kannada", "voice_locale": "kn-IN"},
    "ta": {"label": "Tamil", "voice_locale": "ta-IN"},
    "te": {"label": "Telugu", "voice_locale": "te-IN"},
}

FALLBACK_RESPONSES = {
    "en": {
        "greeting": "I’m Zorva Saathi. Ask me about loans, insurance, safety, legal appeals, earnings, or welfare schemes.",
        "loan": "Your GigScore and earnings history can unlock formal credit. Keep insurance active, keep weekly earnings steady, and open the GigScore screen to see your current loan bracket.",
        "insurance": "If you’re active on Zorva Shield, one plan protects you across all platforms. Open Insurance, file the claim with the incident date, and keep hospital or trip evidence ready.",
        "legal": "If a platform deactivated you, don’t panic. Open Legal Shield, generate an appeal letter, and ask for written justification within 7 working days.",
        "earnings": "For higher take-home pay, work the best demand window first and avoid low-yield idle hours. Tonight, your strongest zone is Koramangala during the evening peak.",
        "schemes": "You may qualify for e-Shram, PMJAY, PMSBY, and PMJJBY. Open the schemes section and keep Aadhaar and bank details ready before you apply.",
        "safety": "If you feel unsafe, switch on Sakhi Mode or trigger SOS immediately. Share your ETA with a trusted contact, stay in lit pickup points, and avoid isolated waits after dark.",
        "women": "Sakhi Mode is built for women gig workers. It gives guardian pulse check-ins, verified women responder support, safer rest stops, and a discreet emergency phrase for fast escalation.",
        "general": "I can help you with earning strategy, claims, appeals, GigScore improvement, safety, and government schemes. Tell me what problem you want to solve today.",
    },
    "hi": {
        "greeting": "मैं ज़ोरवा साथी हूँ। आप मुझसे लोन, बीमा, सुरक्षा, लीगल अपील, कमाई या सरकारी योजनाओं के बारे में पूछ सकती हैं।",
        "loan": "आपका GigScore और कमाई का रिकॉर्ड औपचारिक लोन दिलाने में मदद कर सकता है। बीमा चालू रखें, साप्ताहिक कमाई स्थिर रखें और GigScore स्क्रीन खोलकर अपना लोन स्लैब देखें।",
        "insurance": "अगर आपका Zorva Shield सक्रिय है, तो एक ही प्लान सभी प्लेटफ़ॉर्म पर सुरक्षा देता है। Insurance स्क्रीन खोलें, घटना की तारीख के साथ claim दर्ज करें और अस्पताल या ट्रिप का सबूत तैयार रखें।",
        "legal": "अगर प्लेटफ़ॉर्म ने अकाउंट बंद किया है तो घबराइए नहीं। Legal Shield खोलें, appeal letter बनाइए और 7 working days में लिखित कारण माँगिए।",
        "earnings": "ज़्यादा कमाई के लिए पहले high-demand समय में काम करें और कम रिटर्न वाले idle घंटों को घटाएँ। आज शाम आपके लिए Koramangala सबसे मज़बूत zone है।",
        "schemes": "आप e-Shram, PMJAY, PMSBY और PMJJBY जैसी योजनाओं के लिए पात्र हो सकती हैं। आवेदन से पहले Aadhaar और bank details तैयार रखें।",
        "safety": "अगर असुरक्षित महसूस हो, तो तुरंत Sakhi Mode चालू करें या SOS दबाएँ। ETA trusted contact के साथ share करें, रोशनी वाली जगह पर रुकें और देर रात सुनसान इंतज़ार से बचें।",
        "women": "Sakhi Mode महिला gig workers के लिए बनाया गया है। इसमें guardian check-ins, verified women responder support, safer rest stops और discreet emergency phrase मिलता है।",
        "general": "मैं कमाई बढ़ाने, claim, legal appeal, GigScore सुधार, safety और schemes में मदद कर सकती हूँ। आज आपको किस समस्या का समाधान चाहिए?",
    },
    "kn": {
        "greeting": "ನಾನು Zorva Saathi. ಸಾಲ, ವಿಮೆ, ಸುರಕ್ಷತೆ, ಕಾನೂನು ಅಪೀಲ್ಸ್, ಆದಾಯ ಅಥವಾ ಸರ್ಕಾರಿ ಯೋಜನೆಗಳ ಬಗ್ಗೆ ಕೇಳಬಹುದು.",
        "loan": "ನಿಮ್ಮ GigScore ಮತ್ತು ಆದಾಯದ ಇತಿಹಾಸವು ಅಧಿಕೃತ ಸಾಲಕ್ಕೆ ಸಹಾಯ ಮಾಡಬಹುದು. ವಿಮೆ ಸಕ್ರಿಯವಾಗಿರಲಿ, ವಾರದ ಆದಾಯ ಸ್ಥಿರವಾಗಿರಲಿ, GigScore ಪರದೆಯಲ್ಲಿ ನಿಮ್ಮ ಲೋನ್ ಮಟ್ಟ ನೋಡಿ.",
        "insurance": "Zorva Shield ಸಕ್ರಿಯವಾಗಿದ್ದರೆ ಒಂದು ಪ್ಲಾನ್ ಎಲ್ಲ ಪ್ಲಾಟ್‌ಫಾರ್ಮ್‌ಗಳಿಗೂ ರಕ್ಷಣೆಯನ್ನು ಕೊಡುತ್ತದೆ. Insurance ಪರದೆ ತೆರೆಯಿರಿ, claim ಸಲ್ಲಿಸಿ, ಆಸ್ಪತ್ರೆ ಅಥವಾ trip ಸಾಕ್ಷಿಯನ್ನು ಸಿದ್ಧವಾಗಿಡಿ.",
        "legal": "ಪ್ಲಾಟ್‌ಫಾರ್ಮ್ ಖಾತೆ ಸ್ಥಗಿತಗೊಳಿಸಿದರೆ ಆತಂಕಪಡಬೇಡಿ. Legal Shield ತೆರೆಯಿರಿ, appeal letter ರಚಿಸಿ, 7 working days ಒಳಗೆ ಬರಹದ ಕಾರಣ ಕೇಳಿ.",
        "earnings": "ಹೆಚ್ಚು ಆದಾಯಕ್ಕೆ ಮೊದಲು ಉತ್ತಮ demand ಇರುವ ಸಮಯದಲ್ಲಿ ಕೆಲಸ ಮಾಡಿ ಮತ್ತು ಕಡಿಮೆ ಲಾಭದ idle ಗಂಟೆಗಳನ್ನು ಕಡಿಮೆ ಮಾಡಿ. ಇವತ್ತಿನ ಸಂಜೆ ನಿಮ್ಮ ಉತ್ತಮ zone Koramangala.",
        "schemes": "ನೀವು e-Shram, PMJAY, PMSBY ಮತ್ತು PMJJBY ಯೋಜನೆಗಳಿಗೆ ಅರ್ಹರಾಗಿರಬಹುದು. ಅರ್ಜಿ ಮುನ್ನ Aadhaar ಮತ್ತು bank ವಿವರಗಳನ್ನು ಸಿದ್ಧವಾಗಿಡಿ.",
        "safety": "ಅಸುರಕ್ಷಿತ ಅನ್ನಿಸಿದರೆ ತಕ್ಷಣ Sakhi Mode ಆನ್ ಮಾಡಿ ಅಥವಾ SOS ಬಳಸಿ. ನಿಮ್ಮ ETA ಅನ್ನು trusted contact ಜೊತೆ ಹಂಚಿಕೊಳ್ಳಿ, ಬೆಳಕು ಇರುವ pickup points ಬಳಸಿರಿ.",
        "women": "Sakhi Mode ಮಹಿಳಾ gig workers ಗಾಗಿ ವಿನ್ಯಾಸಗೊಂಡಿದೆ. ಇದರಲ್ಲಿ guardian pulse check-ins, verified women responder support, safer rest stops ಮತ್ತು discreet emergency phrase ಇದೆ.",
        "general": "ಆದಾಯ, claim, appeal, GigScore, safety ಮತ್ತು schemes ಬಗ್ಗೆ ನಾನು ಸಹಾಯ ಮಾಡಬಹುದು. ಇವತ್ತು ಯಾವ ಸಮಸ್ಯೆಗೆ ಉತ್ತರ ಬೇಕು?",
    },
    "ta": {
        "greeting": "நான் Zorva Saathi. கடன், காப்பீடு, பாதுகாப்பு, சட்ட மேல்முறையீடு, வருமானம் அல்லது அரசு திட்டங்கள் பற்றி கேட்கலாம்.",
        "loan": "உங்கள் GigScore மற்றும் வருமான வரலாறு முறையான கடனுக்கு உதவும். காப்பீட்டை செயல்பாட்டில் வைத்துக்கொள்ளுங்கள், வாராந்திர வருமானத்தை நிலையாக வைத்துக்கொள்ளுங்கள், GigScore திரையைத் திறந்து தகுதியைப் பாருங்கள்.",
        "insurance": "Zorva Shield செயல்பாட்டில் இருந்தால் ஒரு திட்டம் எல்லா platform-களிலும் பாதுகாப்பு தரும். Insurance திரையில் claim பதிவு செய்து சம்பவத் தேதியும் சான்றுகளும் தயார் வைத்துக்கொள்ளுங்கள்.",
        "legal": "Platform உங்களை deactivate செய்திருந்தால் பதற வேண்டாம். Legal Shield-ல் appeal letter உருவாக்கி 7 working days-க்குள் written justification கேளுங்கள்.",
        "earnings": "அதிக வருமானத்துக்கு first high-demand நேரத்தில் வேலை செய்யுங்கள், low-yield idle நேரத்தை குறையுங்கள். இன்று இரவு Koramangala உங்கள் best zone.",
        "schemes": "e-Shram, PMJAY, PMSBY, PMJJBY போன்ற திட்டங்களுக்கு நீங்கள் தகுதி பெறலாம். Apply செய்வதற்கு முன் Aadhaar மற்றும் bank details தயார் வைத்துக்கொள்ளுங்கள்.",
        "safety": "பாதுகாப்பற்றதாக உணர்ந்தால் உடனே Sakhi Mode-ஐ ஆன் செய்யுங்கள் அல்லது SOS அழுத்துங்கள். ETA-வை trusted contact உடன் பகிர்ந்து, வெளிச்சம் உள்ள இடங்களில் மட்டும் காத்திருங்கள்.",
        "women": "Sakhi Mode பெண்கள் gig workers க்காக உருவாக்கப்பட்டது. guardian check-ins, verified women responders, safer rest stops மற்றும் discreet emergency phrase இதில் உள்ளது.",
        "general": "வருமானம், claim, appeal, GigScore, safety, schemes ஆகியவற்றில் நான் உதவ முடியும். இன்று எந்த பிரச்சினைக்கு உதவி வேண்டும்?",
    },
    "te": {
        "greeting": "నేను Zorva Saathi. లోన్, ఇన్సూరెన్స్, సేఫ్టీ, లీగల్ అప్పీల్, ఆదాయం లేదా ప్రభుత్వ పథకాల గురించి అడగండి.",
        "loan": "మీ GigScore మరియు ఆదాయ చరిత్ర ఫార్మల్ లోన్‌కు సహాయపడుతుంది. ఇన్సూరెన్స్ యాక్టివ్‌గా ఉంచండి, వారపు ఆదాయాన్ని స్థిరంగా ఉంచండి, GigScore స్క్రీన్‌లో మీ లోన్ అర్హత చూడండి.",
        "insurance": "Zorva Shield యాక్టివ్‌గా ఉంటే ఒకే ప్లాన్ అన్ని ప్లాట్‌ఫార్మ్‌లపై రక్షణ ఇస్తుంది. Insurance స్క్రీన్‌లో claim నమోదు చేసి తేదీ, సాక్ష్యాలు సిద్ధంగా ఉంచండి.",
        "legal": "ప్లాట్‌ఫార్మ్ అకౌంట్‌ను deactivate చేస్తే భయపడకండి. Legal Shield తెరిచి appeal letter తయారు చేసి 7 working days లోపల రాతపూర్వక కారణం అడగండి.",
        "earnings": "ఎక్కువ ఆదాయం కోసం ముందు high-demand సమయాల్లో పని చేయండి, low-yield idle గంటలను తగ్గించండి. ఈ రాత్రి Koramangala మీ best zone.",
        "schemes": "మీకు e-Shram, PMJAY, PMSBY, PMJJBY వంటి పథకాలకు అర్హత ఉండొచ్చు. Apply చేసే ముందు Aadhaar, bank details సిద్ధం పెట్టండి.",
        "safety": "అసురక్షితంగా అనిపిస్తే వెంటనే Sakhi Mode ఆన్ చేయండి లేదా SOS నొక్కండి. ETAని trusted contact తో పంచుకోండి, వెలుతురు ఉన్న చోటే వేచి ఉండండి.",
        "women": "Sakhi Mode మహిళా gig workers కోసం రూపొందించబడింది. guardian pulse check-ins, verified women responders, safer rest stops, discreet emergency phrase ఇందులో ఉంటాయి.",
        "general": "ఆదాయం, claim, appeal, GigScore, safety, schemes విషయంలో నేను సహాయం చేస్తాను. ఈరోజు ఏ సమస్యకు సమాధానం కావాలి?",
    },
}

INTENT_QUICK_REPLIES = {
    "loan": ["How do I improve GigScore?", "Which banks are available?", "How much can I borrow?"],
    "insurance": ["How do I file a claim?", "What does the basic plan cover?", "Am I covered on all platforms?"],
    "legal": ["Draft my appeal", "Know my rights", "Where do I complain?"],
    "earnings": ["Best zone tonight", "How to reduce idle time?", "What is my weekly trend?"],
    "schemes": ["Which schemes fit me?", "How do I apply for e-Shram?", "Show low-income benefits"],
    "safety": ["Open SOS", "Share my ETA plan", "Nearby safe stops"],
    "women": ["Enable guardian pulse", "Show safer rest stops", "What is the stealth phrase?"],
    "general": ["How is my GigScore?", "What cover do I have?", "Show women safety mode"],
}

INTENT_ACTIONS = {
    "loan": [{"label": "Open GigScore", "route": "Score"}, {"label": "Loan Eligibility", "route": "Score"}],
    "insurance": [{"label": "Open Insurance", "route": "Shield"}, {"label": "File Claim", "route": "Shield"}],
    "legal": [{"label": "Open Legal Shield", "route": "Legal Shield"}],
    "earnings": [{"label": "Open Optimiser", "route": "Optimiser"}, {"label": "See Income", "route": "Income"}],
    "schemes": [{"label": "See Profile", "route": "Profile"}],
    "safety": [{"label": "Open SOS", "route": "SOS"}, {"label": "Open Sakhi Mode", "route": "Women Mode"}],
    "women": [{"label": "Open Sakhi Mode", "route": "Women Mode"}, {"label": "Open SOS", "route": "SOS"}],
    "general": [{"label": "Open Assistant", "route": "Saathi"}],
}


def supported_languages() -> list[dict]:
    return [{"code": code, **meta} for code, meta in LANGUAGE_META.items()]


def detect_intent(message: str, mode: str = "general") -> str:
    text = message.lower()
    if mode == "women":
        return "women"
    keyword_map = {
        "loan": ["loan", "credit", "borrow", "cibil", "score", "bank"],
        "insurance": ["insurance", "claim", "cover", "hospital", "accident", "policy"],
        "legal": ["legal", "appeal", "deactivate", "deactivation", "rights", "complaint"],
        "earnings": ["earn", "income", "zone", "trip", "peak", "optimiser", "optimize", "best time"],
        "schemes": ["scheme", "welfare", "eshram", "pmjay", "benefit", "government"],
        "women": ["women", "female", "sakhi", "guardian", "harassment"],
        "safety": ["safe", "unsafe", "sos", "night", "route", "threat"],
    }
    for intent, keywords in keyword_map.items():
        if any(keyword in text for keyword in keywords):
            return intent
    if any(greeting in text for greeting in ["hi", "hello", "namaste", "hey"]):
        return "greeting"
    return "general"


def fallback_assistant_reply(message: str, language: str, mode: str = "general") -> dict:
    normalized_language = language if language in LANGUAGE_META else "en"
    intent = detect_intent(message, mode)
    answer_bank = FALLBACK_RESPONSES.get(normalized_language, FALLBACK_RESPONSES["en"])
    reply = answer_bank.get(intent, answer_bank["general"])
    return {
        "reply": reply,
        "intent": intent,
        "language": normalized_language,
        "language_label": LANGUAGE_META[normalized_language]["label"],
        "voice_locale": LANGUAGE_META[normalized_language]["voice_locale"],
        "quick_replies": INTENT_QUICK_REPLIES.get(intent, INTENT_QUICK_REPLIES["general"]),
        "action_cards": INTENT_ACTIONS.get(intent, INTENT_ACTIONS["general"]),
        "confidence": 0.72,
    }


def assistant_reply(message: str, language: str, worker_name: str, mode: str = "general") -> dict:
    normalized_language = language if language in LANGUAGE_META else "en"
    if not settings.openai_api_key or not OpenAI:
        return fallback_assistant_reply(message, normalized_language, mode)
    try:
        client = OpenAI(api_key=settings.openai_api_key)
        response = client.chat.completions.create(
            model="gpt-4o-mini",
            messages=[
                {
                    "role": "system",
                    "content": (
                        "You are Zorva Saathi, a warm, practical financial and safety assistant for Indian gig workers. "
                        "Reply in the user's selected language. Keep answers under 120 words, grounded, and actionable. "
                        "If the topic is women safety, prioritise discreet safety planning, trusted contact check-ins, safe stops, and SOS escalation."
                    ),
                },
                {
                    "role": "user",
                    "content": (
                        f"Worker: {worker_name}\n"
                        f"Language: {LANGUAGE_META[normalized_language]['label']}\n"
                        f"Mode: {mode}\n"
                        f"Question: {message}"
                    ),
                },
            ],
            temperature=0.35,
        )
        reply = (response.choices[0].message.content or "").strip()
        fallback = fallback_assistant_reply(message, normalized_language, mode)
        fallback["reply"] = reply or fallback["reply"]
        fallback["confidence"] = 0.88
        return fallback
    except Exception:
        return fallback_assistant_reply(message, normalized_language, mode)


def women_mode_payload(worker_name: str) -> dict:
    now = datetime.utcnow()
    return {
        "mode_name": "Sakhi Mode",
        "status": "armed",
        "headline": f"{worker_name}, your late-shift protection stack is ready.",
        "safety_score": 92,
        "safety_band": "Protected",
        "guardian_pulse": {
            "enabled": True,
            "interval_minutes": 30,
            "next_check_in": (now + timedelta(minutes=23)).isoformat(),
            "share_summary": "ETA, live area, and last check-in status will be shared with your trusted circle.",
        },
        "women_responder_network": {
            "active_nearby": 7,
            "verified_responders": 18,
            "avg_response_minutes": 4,
            "coverage_note": "Priority escalation is routed through nearby verified women riders first where available.",
        },
        "stealth_phrase": "Need route review",
        "night_shift_brief": {
            "safer_zone": "Indiranagar Metro stretch",
            "avoid_after": "11:15 PM",
            "best_pickup_window": "6:30 PM - 9:30 PM",
            "advice": "Stay on lit arterial roads, avoid lone basement pickups, and pause new rides after the avoid-after window unless earnings are exceptional.",
        },
        "safe_stops": [
            {"name": "Women Lounge - Indiranagar Metro", "distance_km": 0.6, "open_until": "11:30 PM", "lighting_score": 9},
            {"name": "Shell Fuel Stop - 100 Ft Road", "distance_km": 0.9, "open_until": "24x7", "lighting_score": 8},
            {"name": "Cafe 24 - CMH Road", "distance_km": 1.1, "open_until": "12:00 AM", "lighting_score": 8},
        ],
        "priority_contacts": [
            {"name": "Women Helpline", "number": "1091"},
            {"name": "Emergency", "number": "112"},
            {"name": "Koramangala PS", "number": "+91-80-22943735"},
        ],
        "features": [
            {"title": "Guardian Pulse", "description": "Timed check-ins with auto-escalation if you miss one."},
            {"title": "Stealth SOS", "description": "Use the phrase 'Need route review' to open fast safety actions discreetly."},
            {"title": "Safer Stops", "description": "Late-night rest points ranked by lighting, footfall, and open hours."},
            {"title": "Incident Vault", "description": "Quick log flow for harassment details, time, route, and evidence notes."},
        ],
        "quick_actions": [
            {"label": "Check in now", "action": "check_in"},
            {"label": "Open SOS shield", "action": "open_sos"},
            {"label": "See safe stops", "action": "safe_stops"},
            {"label": "Review night brief", "action": "night_brief"},
        ],
    }


def women_checkin_payload(worker_name: str, status: str, eta_minutes: int | None = None, note: str | None = None) -> dict:
    next_check = datetime.utcnow() + timedelta(minutes=30)
    return {
        "status": status,
        "worker": worker_name,
        "guardian_message": f"{worker_name} checked in as {status}. Next pulse in 30 minutes.",
        "eta_minutes": eta_minutes,
        "note": note,
        "trusted_circle_notified": True,
        "next_check_in": next_check.isoformat(),
    }
