import uuid
from flask import Blueprint, request, jsonify, g
from firebase_config import get_firebase_status
from services.firestore_service import (
    find_user_by_email,
    get_user_profile,
    upsert_user_profile,
    save_user_budget,
)
from utils.auth_middleware import (
    create_dev_token,
    hash_password,
    require_auth,
    verify_password,
)
from utils.date_utils import now_iso
from config import Config

auth_bp = Blueprint("auth", __name__, url_prefix="/api/auth")


def _safe_profile(doc: dict) -> dict:
    return {
        "uid": doc.get("user_id") or doc.get("id"),
        "email": doc.get("email", ""),
        "name": doc.get("name", ""),
        "bio": doc.get("bio", ""),
        "location": doc.get("location", ""),
        "household_size": doc.get("household_size", 1),
        "preferences": doc.get("preferences", {
            "diet_goal": "balanced",
            "commute_goal": "low_carbon",
            "unit_system": "metric",
        }),
        "created_at": doc.get("created_at"),
        "updated_at": doc.get("updated_at"),
    }


@auth_bp.route("/register", methods=["POST"])
def register():
    """Local development registration endpoint (used when Firebase Auth is not configured)."""
    if get_firebase_status()["configured"]:
        return jsonify({
            "error": "Firebase Auth is active. Register via Firebase SDK on the frontend, then call POST /api/auth/sync."
        }), 400

    data = request.get_json(silent=True) or {}
    email = str(data.get("email", "")).strip().lower()
    password = str(data.get("password", ""))
    name = str(data.get("name", "")).strip()

    if not name or len(name) < 2:
        return jsonify({"error": "Please enter your full name (at least 2 characters)."}), 400
    if not email or "@" not in email or "." not in email.split("@")[-1]:
        return jsonify({"error": "Please enter a valid email address."}), 400
    if len(password) < 6:
        return jsonify({"error": "Password must be at least 6 characters long."}), 400

    if find_user_by_email(email):
        return jsonify({"error": "An account with this email already exists."}), 409

    uid = uuid.uuid4().hex
    salt, pw_hash = hash_password(password)
    profile = upsert_user_profile(uid, {
        "email": email,
        "name": name,
        "password_salt": salt,
        "password_hash": pw_hash,
        "bio": "",
        "location": "",
        "household_size": 1,
        "preferences": {
            "diet_goal": "balanced",
            "commute_goal": "low_carbon",
            "unit_system": "metric",
        },
        "auth_provider": "local_dev",
        "created_at": now_iso(),
    })

    # Seed default budget record
    save_user_budget(uid, {
        "daily_budget_kg": Config.DEFAULT_DAILY_BUDGET_KG,
        "monthly_budget_kg": Config.DEFAULT_MONTHLY_BUDGET_KG,
        "weekly_goal_days": Config.DEFAULT_WEEKLY_GOAL_DAYS,
        "alerts_enabled": True,
    })

    token = create_dev_token(uid, email, name)
    return jsonify({
        "token": token,
        "user": _safe_profile(profile),
        "auth_mode": "local_dev",
    }), 201


@auth_bp.route("/login", methods=["POST"])
def login():
    """Local development login endpoint (used when Firebase Auth is not configured)."""
    if get_firebase_status()["configured"]:
        return jsonify({
            "error": "Firebase Auth is active. Sign in via Firebase SDK on the frontend, then call POST /api/auth/sync."
        }), 400

    data = request.get_json(silent=True) or {}
    email = str(data.get("email", "")).strip().lower()
    password = str(data.get("password", ""))

    if not email or not password:
        return jsonify({"error": "Email and password are required."}), 400

    user = find_user_by_email(email)
    if not user or not verify_password(password, user.get("password_salt", ""), user.get("password_hash", "")):
        return jsonify({"error": "Invalid email or password."}), 401

    uid = user.get("user_id") or user.get("id")
    token = create_dev_token(uid, user["email"], user.get("name", ""))
    return jsonify({
        "token": token,
        "user": _safe_profile(user),
        "auth_mode": "local_dev",
    }), 200


@auth_bp.route("/sync", methods=["POST"])
@require_auth
def sync_firebase_user():
    """Ensure authenticated Firebase user has a Firestore profile document."""
    data = request.get_json(silent=True) or {}
    uid = g.user["uid"]
    existing = get_user_profile(uid)
    name = str(data.get("name") or g.user.get("name") or (existing or {}).get("name") or g.user.get("email", "EcoTracker").split("@")[0]).strip()
    profile = upsert_user_profile(uid, {
        "email": g.user.get("email") or (existing or {}).get("email", ""),
        "name": name,
        "auth_provider": g.user.get("mode", "firebase"),
    })
    return jsonify({"user": _safe_profile(profile)}), 200


@auth_bp.route("/profile", methods=["GET"])
@require_auth
def get_profile():
    uid = g.user["uid"]
    profile = get_user_profile(uid)
    if not profile:
        profile = upsert_user_profile(uid, {
            "email": g.user.get("email", ""),
            "name": g.user.get("name") or "EcoTracker",
            "auth_provider": g.user.get("mode", "firebase"),
        })
    return jsonify({"user": _safe_profile(profile)}), 200


@auth_bp.route("/profile", methods=["PUT"])
@require_auth
def update_profile():
    uid = g.user["uid"]
    data = request.get_json(silent=True) or {}
    updates = {}
    if "name" in data:
        name = str(data["name"]).strip()
        if len(name) < 2:
            return jsonify({"error": "Name must be at least 2 characters."}), 400
        updates["name"] = name[:80]
    if "bio" in data:
        updates["bio"] = str(data["bio"]).strip()[:240]
    if "location" in data:
        updates["location"] = str(data["location"]).strip()[:100]
    if "household_size" in data:
        try:
            hs = int(data["household_size"])
            if hs < 1 or hs > 20:
                return jsonify({"error": "Household size must be between 1 and 20."}), 400
            updates["household_size"] = hs
        except (TypeError, ValueError):
            return jsonify({"error": "Household size must be a whole number."}), 400
    if "preferences" in data and isinstance(data["preferences"], dict):
        current = (get_user_profile(uid) or {}).get("preferences", {})
        prefs = {**current}
        for key in ("diet_goal", "commute_goal", "unit_system"):
            if key in data["preferences"]:
                prefs[key] = str(data["preferences"][key]).strip()[:40]
        updates["preferences"] = prefs

    profile = upsert_user_profile(uid, updates)
    return jsonify({"user": _safe_profile(profile), "message": "Profile updated successfully."}), 200
