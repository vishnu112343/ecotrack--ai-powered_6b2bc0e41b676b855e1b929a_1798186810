# 1. Requirement Analysis and System Architecture

## Objective
Analyse the functional and technical requirements of the EcoTrack application and prepare the complete system architecture. Identify the frontend, backend, database, AI services, and external API integrations. Define the application workflow, database structure, API communication, and development environment.

## System Architecture Overview
- **Frontend:** React 18 + Vite + Tailwind CSS + Recharts + Axios (`frontend/`)
- **Backend:** Flask REST API with Blueprints & Gunicorn (`backend/`)
- **Database & Auth:** Firebase Authentication & Firestore with local JSON dev fallback (`backend/firebase_config.py`, `frontend/src/config/firebase.js`)
- **AI Service:** Groq LLM (`llama-3.3-70b-versatile`) for personalized eco recommendations
- **External Carbon API:** Carbon Interface API for verified emission estimates with DEFRA/EPA/IPCC factor fallback

```mermaid
flowchart LR
    U[User Browser] --> FE[React 18 + Vite + Tailwind CSS]
    FE -->|Axios + Bearer Token /api/*| BE[Flask REST API]
    BE --> CE[Carbon Engine]
    BE --> DB[Firestore / Local JSON Fallback]
    BE --> AI[Groq LLM API]
    CE -.-> CI[Carbon Interface API]
```

## Firestore Collections
`users`, `activities`, `carbon_budgets`, `emission_history`, `recommendations`, `achievements`, `streaks`

## Included Files (Original Relative Paths Preserved)
- Documentation & repo rules: `README.md`, `.gitignore`
- Backend configuration & schemas: `backend/requirements.txt`, `backend/.env.example`, `backend/config.py`, `backend/firebase_config.py`, `backend/models/schemas.py`
- Frontend configuration: `frontend/package.json`, `frontend/.env.example`, `frontend/vite.config.js`, `frontend/tailwind.config.js`, `frontend/postcss.config.js`, `frontend/src/config/firebase.js`
