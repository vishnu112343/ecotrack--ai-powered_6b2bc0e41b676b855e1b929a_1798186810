from flask import Blueprint, jsonify, request, g
from services.analytics_service import compute_dashboard_summary, compute_history_summary, get_budget_status
from services.firestore_service import get_user_budget, list_user_docs, save_user_budget
from services.groq_service import generate_recommendations, is_groq_configured
from services.gamification_service import evaluate_user_gamification
from models.schemas import ValidationError, validate_budget_payload
from utils.auth_middleware import require_auth

insights_bp = Blueprint("insights", __name__, url_prefix="/api")


@insights_bp.route("/dashboard", methods=["GET"])
@require_auth
def dashboard():
    uid = g.user["uid"]
    summary = compute_dashboard_summary(uid)
    gamification = evaluate_user_gamification(uid)

    recs = list_user_docs("recommendations", uid)
    recs.sort(key=lambda r: r.get("generated_at", ""), reverse=True)
    latest_rec = recs[0] if recs else None

    return jsonify({
        **summary,
        "streaks": gamification["streaks"],
        "badges_unlocked": gamification["unlocked_count"],
        "badges_total": gamification["total_badges"],
        "latest_recommendation": latest_rec,
    }), 200


@insights_bp.route("/budget", methods=["GET"])
@require_auth
def get_budget():
    uid = g.user["uid"]
    budget = get_user_budget(uid)
    activities = list_user_docs("activities", uid)
    status = get_budget_status(activities, budget)
    return jsonify({"budget": status}), 200


@insights_bp.route("/budget", methods=["PUT"])
@require_auth
def update_budget():
    uid = g.user["uid"]
    data = request.get_json(silent=True) or {}
    try:
        validated = validate_budget_payload(data)
    except ValidationError as exc:
        return jsonify({"error": exc.message, "field": exc.field}), 400

    saved = save_user_budget(uid, validated)
    activities = list_user_docs("activities", uid)
    status = get_budget_status(activities, saved)
    evaluate_user_gamification(uid)
    return jsonify({"budget": status, "message": "Carbon budget saved successfully."}), 200


@insights_bp.route("/history", methods=["GET"])
@require_auth
def history():
    uid = g.user["uid"]
    start_date = request.args.get("start_date", "").strip() or None
    end_date = request.args.get("end_date", "").strip() or None
    category = request.args.get("category", "").strip().lower() or None
    try:
        days = int(request.args.get("heatmap_days", "112"))
        days = max(28, min(days, 365))
    except ValueError:
        days = 112

    result = compute_history_summary(uid, start_date, end_date, category, days)
    return jsonify(result), 200


@insights_bp.route("/recommendations", methods=["GET"])
@require_auth
def list_recommendations():
    uid = g.user["uid"]
    recs = list_user_docs("recommendations", uid)
    recs.sort(key=lambda r: r.get("generated_at", ""), reverse=True)
    return jsonify({
        "ai_configured": is_groq_configured(),
        "history": recs[:10],
        "latest": recs[0] if recs else None,
    }), 200


@insights_bp.route("/recommendations/generate", methods=["POST"])
@require_auth
def generate_ai_recommendations():
    uid = g.user["uid"]
    data = request.get_json(silent=True) or {}
    focus = str(data.get("focus", "all")).strip().lower()
    if focus not in ("all", "transportation", "food", "energy"):
        focus = "all"
    result = generate_recommendations(uid, focus=focus)
    return jsonify({"result": result, "ai_configured": is_groq_configured()}), 201


@insights_bp.route("/achievements", methods=["GET"])
@require_auth
def achievements():
    uid = g.user["uid"]
    result = evaluate_user_gamification(uid)
    return jsonify(result), 200
