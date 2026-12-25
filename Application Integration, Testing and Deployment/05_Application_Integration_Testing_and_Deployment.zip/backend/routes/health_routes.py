from flask import Blueprint, jsonify
from firebase_config import get_firebase_status
from services.groq_service import is_groq_configured
from services.carbon_engine import is_carbon_api_configured
from config import Config

health_bp = Blueprint("health", __name__, url_prefix="/api")


@health_bp.route("/health", methods=["GET"])
def health_check():
    fb = get_firebase_status()
    return jsonify({
        "status": "ok",
        "service": "EcoTrack API",
        "integrations": {
            "firebase": fb,
            "groq_ai": {
                "configured": is_groq_configured(),
                "model": Config.GROQ_MODEL if is_groq_configured() else None,
                "notice": None if is_groq_configured() else "GROQ_API_KEY not set in backend/.env. Using rule-based fallback.",
            },
            "carbon_interface": {
                "configured": is_carbon_api_configured(),
                "country": Config.CARBON_INTERFACE_COUNTRY,
                "notice": None if is_carbon_api_configured() else "CARBON_INTERFACE_API_KEY not set. Using DEFRA/EPA/IPCC fallback factors.",
            },
        },
    }), 200
