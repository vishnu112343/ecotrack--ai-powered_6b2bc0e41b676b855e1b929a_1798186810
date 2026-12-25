# EcoTrack — AI-Powered Personal Carbon Footprint Monitor

EcoTrack is a full-stack Generative AI sustainability web application that helps individuals track, visualize, and reduce their daily carbon emissions across **Transportation**, **Food Consumption**, and **Household Energy Usage**.

---

## Key Features

- **User Authentication & Per-User Isolation:** Firebase Authentication (`firebase` SDK + `firebase-admin` token verification) with automatic local-dev auth fallback when credentials are not yet configured.
- **Daily Habit Tracking (Full CRUD):** Log, edit, filter, search, and delete activities across:
  - **Transportation:** Car (petrol/diesel/hybrid/EV/CNG), Motorbike/Scooter, Bus, Train/Metro, Bicycle, Walking.
  - **Food Consumption:** Vegan, Vegetarian, Non-Vegetarian, Red Meat, Seafood, Dairy, Snacks, Hot Beverages.
  - **Household Energy:** Electricity (kWh), LPG (kg), Natural Gas (m³), Heating Oil, Electric Water Heating, Solar/Renewable Electricity.
- **Carbon Footprint Calculation Engine:** Uses `CO₂e = Activity Data × Emission Factor` (unit-labeled in `kg CO₂e`). Integrates with **Carbon Interface API** when configured, clearly distinguishing **API Verified** estimates from **Factor Est.** (DEFRA/EPA/IPCC fallback) values.
- **Personal Carbon Budget:** Daily and monthly limits with live progress bars, radial gauge, preset targets, and overrun alerts (80% warning & >100% danger).
- **AI-Powered Recommendations (Groq LLM):** Analyzes actual user activity data, historical trends, and carbon budgets via Groq's Llama LLM (`llama-3.3-70b-versatile` default) with engineered JSON prompting. Clearly discloses when `GROQ_API_KEY` is missing and falls back to data-driven rule-based advice.
- **Interactive Recharts Dashboard:** Daily emission line chart (vs budget), weekly stacked bar chart, category pie chart, 6-month trend area chart, carbon budget radial chart, KPI cards, recent activities, and empty-state guidance (plus optional clearly labeled `[DEMO]` sample data loader).
- **Historical Tracking & Emission Heatmap:** Filter by date range and category, compare this week/month vs last, inspect top high-emission activities, and visualize a 16-week calendar heatmap.
- **Gamification (Streaks & Badges):** Real-time calculation of daily tracking streaks, weekly logging goals, and 8 achievement badges (`First Step`, `Green Starter`, `Eco Warrior`, `Carbon Saver`, `Green Champion`, `Active Commuter`, `Plant Powered`, `All-Round Tracker`).

---

## Project Structure

```text
EcoTrack/
├── .gitignore
├── README.md
├── backend/
│   ├── app.py                     # Flask application factory & entrypoint
│   ├── config.py                  # Environment configuration
│   ├── firebase_config.py         # Firebase Admin SDK + Firestore init
│   ├── requirements.txt           # Python dependencies
│   ├── Dockerfile                 # Container config for GCP Cloud Run
│   ├── .env.example               # Backend env template
│   ├── models/schemas.py          # Request validation schemas
│   ├── services/
│   │   ├── carbon_engine.py       # Carbon Interface API + fallback engine
│   │   ├── firestore_service.py   # Firestore CRUD + local JSON dev fallback
│   │   ├── groq_service.py        # Groq LLM recommendations + fallback
│   │   ├── analytics_service.py   # Dashboard KPIs, charts, heatmap
│   │   └── gamification_service.py# Streaks, goals & achievement badges
│   ├── routes/
│   │   ├── health_routes.py       # GET /api/health
│   │   ├── auth_routes.py         # Auth & profile endpoints
│   │   ├── activity_routes.py     # Activity CRUD & calculation endpoints
│   │   ├── insights_routes.py     # Dashboard, budget, history, AI, badges
│   │   └── demo_routes.py         # Optional [DEMO] seed/clear endpoints
│   ├── utils/
│   │   ├── auth_middleware.py     # Token verification decorator
│   │   ├── emission_factors.py    # Curated DEFRA/EPA/IPCC factors
│   │   └── date_utils.py          # Date ranges & streak math
│   └── tests/test_backend.py      # Automated unittest suite
└── frontend/
    ├── package.json
    ├── vite.config.js
    ├── tailwind.config.js
    ├── .env.example
    └── src/
        ├── config/firebase.js
        ├── context/AuthContext.jsx
        ├── hooks/useToast.jsx
        ├── services/api.js
        ├── layouts/AppLayout.jsx
        ├── components/            # Reusable cards, modals, charts, heatmap
        └── pages/                 # Landing, Auth, Dashboard, Track, Budget, History, AI, Achievements, Profile
```

---

## Firestore Database Collections

| Collection | Purpose |
|---|---|
| `users` | User profile, name, email, household size, sustainability preferences |
| `activities` | Individual logged transportation, food, and energy records (`user_id`, `category`, `activity_type`, `quantity`, `emission_factor`, `co2_kg`, `source_verified`, `activity_date`) |
| `carbon_budgets` | Per-user daily/monthly kg CO₂e limits, weekly goal days, alert toggle |
| `emission_history` | Daily aggregated snapshots (`{user_id}_{YYYY-MM-DD}`) synced on every activity change |
| `recommendations` | Saved Groq AI / fallback recommendation batches with context snapshot |
| `achievements` | Computed unlock status and progress for all 8 achievement badges |
| `streaks` | Current streak, longest streak, active today, weekly goal progress |

---

## Setup & Installation

### 1. Backend Setup (Flask)

```bash
cd EcoTrack/backend
python -m venv .venv

# Windows PowerShell
.venv\Scripts\Activate.ps1
# macOS / Linux
# source .venv/bin/activate

pip install -r requirements.txt
cp .env.example .env   # On Windows: Copy-Item .env.example .env
python app.py
```

The backend runs on **http://127.0.0.1:5000**. Check integration status at `http://127.0.0.1:5000/api/health`.

### 2. Frontend Setup (React + Vite)

```bash
cd EcoTrack/frontend
npm install
cp .env.example .env   # On Windows: Copy-Item .env.example .env
npm run dev
```

The frontend runs on **http://localhost:5173** and proxies `/api` requests to Flask on port `5000`.

---

## External Service Configuration

> **Graceful Development Mode:** EcoTrack runs end-to-end immediately even before adding external API keys. Unconfigured integrations clearly report their status on the sidebar, Profile page, and `/api/health`.

### Firebase Setup (Authentication & Firestore)
1. Create a project at https://console.firebase.google.com/.
2. Enable **Authentication → Sign-in method → Email/Password**.
3. Create a **Firestore Database** (start in production mode with user-scoped rules).
4. **Backend Admin SDK:** Go to *Project Settings → Service Accounts → Generate new private key*. Save the JSON file outside Git (e.g., `backend/serviceAccountKey.json`) and set in `backend/.env`:
   ```env
   FIREBASE_CREDENTIALS_PATH=./serviceAccountKey.json
   ```
5. **Frontend Web SDK:** Go to *Project Settings → General → Your apps → Web app*, copy the config values into `frontend/.env`:
   ```env
   VITE_FIREBASE_API_KEY=...
   VITE_FIREBASE_AUTH_DOMAIN=...
   VITE_FIREBASE_PROJECT_ID=...
   VITE_FIREBASE_STORAGE_BUCKET=...
   VITE_FIREBASE_MESSAGING_SENDER_ID=...
   VITE_FIREBASE_APP_ID=...
   ```
6. Recommended Firestore security rules:
   ```javascript
   rules_version = '2';
   service cloud.firestore {
     match /databases/{database}/documents {
       match /{col}/{docId} {
         allow read, write: if request.auth != null && (
           request.auth.uid == docId ||
           request.auth.uid == resource.data.user_id ||
           request.auth.uid == request.resource.data.user_id
         );
       }
     }
   }
   ```

### Groq API Setup (AI Recommendations)
1. Create an API key at https://console.groq.com/keys.
2. Add it to `backend/.env` (never put it in `frontend/.env`):
   ```env
   GROQ_API_KEY=gsk_your_key_here
   GROQ_MODEL=llama-3.3-70b-versatile
   ```
3. Restart the Flask server. Visit **AI Insights** and click **Generate Recommendations**.

### Carbon Interface API Setup (Optional Verified Calculations)
1. Sign up at https://www.carboninterface.com/ and obtain an API key.
2. Add it to `backend/.env`:
   ```env
   CARBON_INTERFACE_API_KEY=your_key_here
   CARBON_INTERFACE_COUNTRY=us
   ```
3. Restart Flask. Supported electricity, natural gas, LPG, and petrol/diesel car estimates will automatically display the **API Verified** badge.

---

## REST API Endpoints Summary

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `GET` | `/api/health` | Public | Server & integration health check |
| `GET` | `/api/emission-factors` | Public | Predefined emission factor catalog |
| `POST` | `/api/auth/register` | Public | Local dev registration (when Firebase unset) |
| `POST` | `/api/auth/login` | Public | Local dev login (when Firebase unset) |
| `POST` | `/api/auth/sync` | Bearer | Sync Firebase user into Firestore `users` |
| `GET/PUT` | `/api/auth/profile` | Bearer | Read / update user profile & preferences |
| `POST` | `/api/calculate` | Bearer | Live CO₂e calculation preview |
| `GET/POST` | `/api/activities` | Bearer | List (with filters) or create activity |
| `PUT/DELETE` | `/api/activities/<id>` | Bearer | Update or delete owned activity |
| `GET` | `/api/dashboard` | Bearer | Real-time KPIs, charts, streaks, latest AI advice |
| `GET/PUT` | `/api/budget` | Bearer | Get or update carbon budget & alerts |
| `GET` | `/api/history` | Bearer | Filtered history, comparisons, heatmap |
| `GET` | `/api/recommendations` | Bearer | Latest & past recommendation batches |
| `POST` | `/api/recommendations/generate` | Bearer | Generate personalized AI / fallback advice |
| `GET` | `/api/achievements` | Bearer | Streaks, weekly goal & badges |
| `POST` | `/api/demo/seed` | Bearer | Load clearly labeled `[DEMO]` sample data |
| `DELETE` | `/api/demo/clear` | Bearer | Remove only `[DEMO]` sample data |
| `DELETE` | `/api/demo/reset-all` | Bearer | Clear all personal user records |

---

## Testing

Run the automated backend test suite:

```bash
cd EcoTrack/backend
.venv\Scripts\python.exe tests\test_backend.py
```

Test coverage includes:
- Health & integration status reporting
- Exact CO₂e calculation math across transportation, food, and energy
- Authentication flows (register, duplicate check, wrong password, missing token)
- Strict per-user data isolation (User B cannot access/edit/delete User A's records)
- Full CRUD, budget alerts, history heatmap, fallback recommendations, streaks, badges, and demo seed/clear

Build & verify frontend production bundle:

```bash
cd EcoTrack/frontend
npm run build
```

---

## Deployment (Google Cloud Platform)

### Backend → GCP Cloud Run
1. Build and deploy using the included `backend/Dockerfile`:
   ```bash
   cd EcoTrack/backend
   gcloud run deploy ecotrack-api --source . --region us-central1 --allow-unauthenticated \
     --set-env-vars "FLASK_ENV=production,CORS_ORIGINS=https://your-frontend-url" \
     --set-secrets "GROQ_API_KEY=GROQ_API_KEY:latest,CARBON_INTERFACE_API_KEY=CARBON_INTERFACE_API_KEY:latest,SECRET_KEY=SECRET_KEY:latest"
   ```
2. Set `FIREBASE_SERVICE_ACCOUNT_JSON` via Secret Manager for Firestore access.

### Frontend → Firebase Hosting / Cloud Run / Vercel
1. Set `VITE_API_BASE_URL` to your deployed Cloud Run URL in `frontend/.env.production`.
2. Run `npm run build` and deploy `frontend/dist/`.

### Quick Public Demo (Optional)
Use `ngrok http 5173` after starting both local servers (the Vite proxy forwards `/api/*` to Flask).
