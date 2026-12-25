"""
Optional demonstration data endpoints.
All seeded activities are explicitly flagged with `is_demo: True` and labeled
in the UI as Demonstration Data. Users can clear all demo or personal records anytime.
"""

from datetime import date, timedelta
from flask import Blueprint, jsonify, g
from services.carbon_engine import calculate_emission
from services.firestore_service import (
    create_doc,
    delete_doc,
    delete_user_docs,
    list_user_docs,
    sync_emission_history_for_date,
)
from services.gamification_service import evaluate_user_gamification
from utils.auth_middleware import require_auth
from utils.date_utils import date_to_str

demo_bp = Blueprint("demo", __name__, url_prefix="/api/demo")


@demo_bp.route("/seed", methods=["POST"])
@require_auth
def seed_demo_data():
    uid = g.user["uid"]
    today = date.today()

    # Clear previous demo items to prevent duplicate stacking
    existing = list_user_docs("activities", uid)
    for a in existing:
        if a.get("is_demo"):
            delete_doc("activities", a["id"])

    # 14 days of realistic sample habits (flagged is_demo=True)
    plan = [
        # (days_ago, category, activity_type, quantity, fuel_type, notes)
        (0, "transportation", "car", 12, "petrol", "[DEMO] Morning commute"),
        (0, "food", "vegetarian_meal", 2, None, "[DEMO] Lunch & dinner"),
        (0, "energy", "electricity", 8.5, None, "[DEMO] Daily household power"),
        (1, "transportation", "bus", 14, "diesel", "[DEMO] City bus trip"),
        (1, "food", "non_vegetarian_meal", 1, None, "[DEMO] Dinner"),
        (1, "food", "vegan_meal", 1, None, "[DEMO] Oatmeal & veggies"),
        (1, "energy", "electricity", 7.8, None, "[DEMO] Daily usage"),
        (2, "transportation", "bicycle", 6, "none", "[DEMO] Bike ride to park"),
        (2, "food", "vegan_meal", 2, None, "[DEMO] Plant-based day"),
        (2, "energy", "lpg", 0.4, None, "[DEMO] Home cooking"),
        (3, "transportation", "car", 22, "petrol", "[DEMO] Client visit"),
        (3, "food", "red_meat_meal", 1, None, "[DEMO] Weekend barbecue"),
        (3, "energy", "electricity", 11.2, None, "[DEMO] AC usage"),
        (4, "transportation", "train", 18, "electric", "[DEMO] Metro commute"),
        (4, "food", "vegetarian_meal", 2, None, "[DEMO] Home meals"),
        (4, "energy", "electricity", 6.5, None, "[DEMO] Low usage day"),
        (5, "transportation", "walking", 3.5, "none", "[DEMO] Grocery walk"),
        (5, "food", "dairy", 2, None, "[DEMO] Yogurt & cheese"),
        (5, "energy", "natural_gas", 1.2, None, "[DEMO] Heating"),
        (6, "transportation", "car", 15, "hybrid", "[DEMO] Errands"),
        (6, "food", "seafood_meal", 1, None, "[DEMO] Dinner out"),
        (6, "energy", "electricity", 7.2, None, "[DEMO] Household power"),
        (8, "transportation", "car", 28, "petrol", "[DEMO] Highway trip"),
        (8, "food", "non_vegetarian_meal", 2, None, "[DEMO] Restaurant meals"),
        (8, "energy", "electricity", 12.0, None, "[DEMO] Laundry & dryer"),
        (9, "transportation", "bus", 10, "diesel", "[DEMO] Office commute"),
        (9, "food", "vegetarian_meal", 2, None, "[DEMO] Meals"),
        (10, "transportation", "car", 18, "petrol", "[DEMO] Commute"),
        (10, "energy", "lpg", 0.6, None, "[DEMO] Cooking"),
        (12, "transportation", "bicycle", 8, "none", "[DEMO] Weekend ride"),
        (12, "food", "vegan_meal", 2, None, "[DEMO] Meals"),
        (13, "transportation", "car", 25, "petrol", "[DEMO] Family visit"),
        (13, "energy", "electricity", 9.4, None, "[DEMO] Daily usage"),
        (16, "transportation", "train", 20, "electric", "[DEMO] Day trip"),
        (19, "food", "non_vegetarian_meal", 2, None, "[DEMO] Meals"),
        (22, "energy", "electricity", 10.5, None, "[DEMO] Usage"),
        (25, "transportation", "car", 14, "petrol", "[DEMO] Commute"),
    ]

    touched_dates = set()
    created_count = 0
    for days_ago, cat, atype, qty, fuel, notes in plan:
        d_str = date_to_str(today - timedelta(days=days_ago))
        calc = calculate_emission(cat, atype, qty, fuel)
        # Always mark demo seeded entries as predefined factor estimates
        create_doc("activities", {
            "user_id": uid,
            **calc,
            "activity_date": d_str,
            "notes": notes,
            "is_demo": True,
        })
        touched_dates.add(d_str)
        created_count += 1

    for ds in touched_dates:
        sync_emission_history_for_date(uid, ds)
    evaluate_user_gamification(uid)

    return jsonify({
        "message": f"Loaded {created_count} clearly labeled demonstration records.",
        "created_count": created_count,
    }), 201


@demo_bp.route("/clear", methods=["DELETE"])
@require_auth
def clear_demo_data():
    uid = g.user["uid"]
    existing = list_user_docs("activities", uid)
    touched_dates = set()
    removed = 0
    for a in existing:
        if a.get("is_demo"):
            touched_dates.add(a.get("activity_date"))
            delete_doc("activities", a["id"])
            removed += 1
    for ds in touched_dates:
        if ds:
            sync_emission_history_for_date(uid, ds)
    evaluate_user_gamification(uid)
    return jsonify({"message": f"Removed {removed} demonstration records.", "removed": removed}), 200


@demo_bp.route("/reset-all", methods=["DELETE"])
@require_auth
def reset_all_user_data():
    uid = g.user["uid"]
    deleted = 0
    for col in ("activities", "emission_history", "recommendations", "achievements", "streaks"):
        deleted += delete_user_docs(col, uid)
    evaluate_user_gamification(uid)
    return jsonify({"message": f"Cleared {deleted} personal records.", "deleted": deleted}), 200
