from flask import Blueprint, request, jsonify, g
from models.schemas import ValidationError, validate_activity_payload
from services.carbon_engine import calculate_emission
from services.firestore_service import (
    create_doc,
    delete_doc,
    get_doc,
    list_user_docs,
    sync_emission_history_for_date,
    update_doc,
)
from services.gamification_service import evaluate_user_gamification
from utils.auth_middleware import require_auth
from utils.emission_factors import get_factor_catalog

activity_bp = Blueprint("activities", __name__, url_prefix="/api")


@activity_bp.route("/emission-factors", methods=["GET"])
def emission_factors():
    return jsonify({"factors": get_factor_catalog()}), 200


@activity_bp.route("/calculate", methods=["POST"])
@require_auth
def preview_calculation():
    """Calculate emissions without saving (live preview in activity form)."""
    data = request.get_json(silent=True) or {}
    try:
        validated = validate_activity_payload(data)
    except ValidationError as exc:
        return jsonify({"error": exc.message, "field": exc.field}), 400

    calc = calculate_emission(
        validated["category"],
        validated["activity_type"],
        validated["quantity"],
        validated["fuel_type"],
    )
    return jsonify({"calculation": calc}), 200


@activity_bp.route("/activities", methods=["GET"])
@require_auth
def list_activities():
    uid = g.user["uid"]
    category = request.args.get("category", "").strip().lower()
    start_date = request.args.get("start_date", "").strip()
    end_date = request.args.get("end_date", "").strip()
    search = request.args.get("search", "").strip().lower()

    docs = list_user_docs("activities", uid)
    filtered = []
    for d in docs:
        if category and category != "all" and d.get("category") != category:
            continue
        ad = d.get("activity_date", "")
        if start_date and ad < start_date:
            continue
        if end_date and ad > end_date:
            continue
        if search:
            haystack = f"{d.get('activity_label', '')} {d.get('category', '')} {d.get('notes', '')} {d.get('fuel_label', '')}".lower()
            if search not in haystack:
                continue
        filtered.append(d)

    filtered.sort(key=lambda a: (a.get("activity_date", ""), a.get("created_at", "")), reverse=True)
    return jsonify({
        "activities": filtered,
        "count": len(filtered),
        "total_co2_kg": round(sum(float(a.get("co2_kg", 0)) for a in filtered), 2),
    }), 200


@activity_bp.route("/activities", methods=["POST"])
@require_auth
def create_activity():
    uid = g.user["uid"]
    data = request.get_json(silent=True) or {}
    try:
        validated = validate_activity_payload(data)
    except ValidationError as exc:
        return jsonify({"error": exc.message, "field": exc.field}), 400

    calc = calculate_emission(
        validated["category"],
        validated["activity_type"],
        validated["quantity"],
        validated["fuel_type"],
    )

    record = create_doc("activities", {
        "user_id": uid,
        **calc,
        "activity_date": validated["activity_date"],
        "notes": validated["notes"],
        "is_demo": False,
    })

    sync_emission_history_for_date(uid, validated["activity_date"])
    gamification = evaluate_user_gamification(uid)

    return jsonify({
        "activity": record,
        "gamification": {
            "current_streak": gamification["streaks"]["current_streak"],
            "unlocked_count": gamification["unlocked_count"],
        },
        "message": "Activity logged successfully.",
    }), 201


@activity_bp.route("/activities/<activity_id>", methods=["PUT"])
@require_auth
def update_activity(activity_id: str):
    uid = g.user["uid"]
    existing = get_doc("activities", activity_id)
    if not existing:
        return jsonify({"error": "Activity not found."}), 404
    if existing.get("user_id") != uid:
        return jsonify({"error": "Forbidden. You can only edit your own activities."}), 403

    data = request.get_json(silent=True) or {}
    merged_input = {
        "category": data.get("category", existing.get("category")),
        "activity_type": data.get("activity_type", existing.get("activity_type")),
        "quantity": data.get("quantity", existing.get("quantity")),
        "fuel_type": data.get("fuel_type", existing.get("fuel_type")),
        "activity_date": data.get("activity_date", existing.get("activity_date")),
        "notes": data.get("notes", existing.get("notes", "")),
    }

    try:
        validated = validate_activity_payload(merged_input)
    except ValidationError as exc:
        return jsonify({"error": exc.message, "field": exc.field}), 400

    calc = calculate_emission(
        validated["category"],
        validated["activity_type"],
        validated["quantity"],
        validated["fuel_type"],
    )

    old_date = existing.get("activity_date")
    updated = update_doc("activities", activity_id, {
        **calc,
        "activity_date": validated["activity_date"],
        "notes": validated["notes"],
    })

    if old_date and old_date != validated["activity_date"]:
        sync_emission_history_for_date(uid, old_date)
    sync_emission_history_for_date(uid, validated["activity_date"])
    evaluate_user_gamification(uid)

    return jsonify({"activity": updated, "message": "Activity updated successfully."}), 200


@activity_bp.route("/activities/<activity_id>", methods=["DELETE"])
@require_auth
def delete_activity(activity_id: str):
    uid = g.user["uid"]
    existing = get_doc("activities", activity_id)
    if not existing:
        return jsonify({"error": "Activity not found."}), 404
    if existing.get("user_id") != uid:
        return jsonify({"error": "Forbidden. You can only delete your own activities."}), 403

    old_date = existing.get("activity_date")
    delete_doc("activities", activity_id)
    if old_date:
        sync_emission_history_for_date(uid, old_date)
    evaluate_user_gamification(uid)

    return jsonify({"message": "Activity deleted successfully.", "id": activity_id}), 200
