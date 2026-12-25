# 3. Backend Services and AI Integration

## Objective
Develop a Flask-based backend to process application requests, perform carbon calculations, manage user records, and communicate with external services. Integrate Firebase Firestore for persistent storage, Groq API for personalized eco-friendly recommendations, and Carbon Interface API for emission data verification.

## Key Modules Included
- **Flask App & Blueprints:** `backend/app.py` + `routes/` (`health`, `auth`, `activity`, `insights`, `demo`).
- **Firebase Firestore Integration:** `backend/firebase_config.py`, `backend/services/firestore_service.py` (with automatic local JSON dev fallback when credentials are unset).
- **Groq AI Recommendations:** `backend/services/groq_service.py` (`llama-3.3-70b-versatile`) with structured JSON parsing and rule-based fallback.
- **Carbon Interface API:** `backend/services/carbon_engine.py` with `API Verified` vs `Factor Est.` badges.
- **Auth & Validation:** `backend/utils/auth_middleware.py`, `backend/models/schemas.py`.
