import os
from dotenv import load_dotenv

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
load_dotenv(os.path.join(BASE_DIR, ".env"))


class Config:
    ENV = os.getenv("FLASK_ENV", "development")
    DEBUG = os.getenv("FLASK_DEBUG", "true").lower() in ("true", "1", "yes")
    PORT = int(os.getenv("FLASK_PORT", "5000"))
    SECRET_KEY = os.getenv("SECRET_KEY", "ecotrack-dev-secret-change-in-production")

    CORS_ORIGINS = [
        origin.strip()
        for origin in os.getenv(
            "CORS_ORIGINS", "http://localhost:5173,http://127.0.0.1:5173"
        ).split(",")
        if origin.strip()
    ]

    # Firebase
    FIREBASE_CREDENTIALS_PATH = os.getenv("FIREBASE_CREDENTIALS_PATH", "").strip()
    FIREBASE_SERVICE_ACCOUNT_JSON = os.getenv("FIREBASE_SERVICE_ACCOUNT_JSON", "").strip()

    # Groq LLM
    GROQ_API_KEY = os.getenv("GROQ_API_KEY", "").strip()
    GROQ_MODEL = os.getenv("GROQ_MODEL", "llama-3.3-70b-versatile").strip()
    GROQ_API_URL = "https://api.groq.com/openai/v1/chat/completions"

    # Carbon Interface API
    CARBON_INTERFACE_API_KEY = os.getenv("CARBON_INTERFACE_API_KEY", "").strip()
    CARBON_INTERFACE_COUNTRY = os.getenv("CARBON_INTERFACE_COUNTRY", "us").strip().lower()
    CARBON_INTERFACE_API_URL = "https://www.carboninterface.com/api/v1/estimates"

    # Local fallback storage (only used when Firebase credentials are not configured)
    LOCAL_DATA_DIR = os.path.join(BASE_DIR, "data")
    LOCAL_STORE_PATH = os.path.join(LOCAL_DATA_DIR, "local_store.json")

    # Defaults
    DEFAULT_DAILY_BUDGET_KG = 12.0
    DEFAULT_MONTHLY_BUDGET_KG = 360.0
    DEFAULT_WEEKLY_GOAL_DAYS = 5
