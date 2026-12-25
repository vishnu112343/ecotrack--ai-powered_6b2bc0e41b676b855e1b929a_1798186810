# 5. Application Integration, Testing and Deployment

## Objective
Integrate the frontend, backend, database, and external APIs into a complete working application. Conduct functional, integration, responsiveness, and end-to-end testing. Configure the application for local deployment and optional public demonstration through ngrok.

## Verification & Testing Commands
```bash
# Run automated backend test suite
cd backend
python tests/test_backend.py

# Build & verify frontend production bundle
cd frontend
npm install
npm run build
```

## Local Deployment & Optional Public Demo (ngrok)
1. Start backend: `cd backend && python app.py` (runs on `http://127.0.0.1:5000`)
2. Start frontend: `cd frontend && npm run dev` (runs on `http://localhost:5173`, proxies `/api` to Flask)
3. Public demo URL (optional): `ngrok http 5173`

## Production Containerization
- `backend/Dockerfile` (`python:3.12-slim` + Gunicorn) ready for Google Cloud Run deployment.
