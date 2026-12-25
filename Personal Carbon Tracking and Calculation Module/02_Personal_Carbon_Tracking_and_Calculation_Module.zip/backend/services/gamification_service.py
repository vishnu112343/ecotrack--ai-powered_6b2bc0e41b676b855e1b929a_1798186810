"""
Gamification engine computing streaks, weekly goals, and achievement badges
strictly from the user's real activity history and carbon budget.
"""

from collections import defaultdict
from datetime import date, timedelta
from utils.date_utils import calculate_streaks, date_to_str, get_week_bounds, now_iso
from services.firestore_service import (
    get_user_budget,
    list_user_docs,
    set_doc,
)

BADGE_DEFINITIONS = [
    {
        "id": "first_step",
        "title": "First Step",
        "description": "Recorded your very first carbon footprint activity.",
        "icon": "Footprints",
        "category": "milestone",
    },
    {
        "id": "green_starter",
        "title": "Green Starter",
        "description": "Logged activities for 3 consecutive days.",
        "icon": "Sprout",
        "category": "streak",
    },
    {
        "id": "eco_warrior",
        "title": "Eco Warrior",
        "description": "Maintained a 7-day tracking streak.",
        "icon": "Flame",
        "category": "streak",
    },
    {
        "id": "carbon_saver",
        "title": "Carbon Saver",
        "description": "Stayed within your daily carbon budget on at least 3 logged days.",
        "icon": "ShieldCheck",
        "category": "budget",
    },
    {
        "id": "green_champion",
        "title": "Green Champion",
        "description": "Reduced your weekly emissions by at least 15% compared to the previous week.",
        "icon": "Trophy",
        "category": "reduction",
    },
    {
        "id": "active_commuter",
        "title": "Active Commuter",
        "description": "Logged 3 or more zero-emission walks or bicycle rides.",
        "icon": "Bike",
        "category": "habit",
    },
    {
        "id": "plant_powered",
        "title": "Plant Powered",
        "description": "Logged 5 or more vegetarian or vegan meals.",
        "icon": "Leaf",
        "category": "habit",
    },
    {
        "id": "full_tracker",
        "title": "All-Round Tracker",
        "description": "Tracked activities across all 3 categories: Transportation, Food, and Energy.",
        "icon": "Layers",
        "category": "milestone",
    },
]


def evaluate_user_gamification(user_id: str, ref_date: date | None = None) -> dict:
    today = ref_date or date.today()
    activities = list_user_docs("activities", user_id)
    budget = get_user_budget(user_id)
    daily_budget = float(budget.get("daily_budget_kg", 12.0))
    weekly_goal_days = int(budget.get("weekly_goal_days", 5))

    activity_dates = {a.get("activity_date") for a in activities if a.get("activity_date")}
    streak_info = calculate_streaks(activity_dates, today)

    # Daily totals
    daily_totals = defaultdict(float)
    categories_used = set()
    active_commute_count = 0
    plant_meal_count = 0
    for a in activities:
        ds = a.get("activity_date", "")
        if ds:
            daily_totals[ds] += float(a.get("co2_kg", 0.0))
        cat = a.get("category")
        if cat:
            categories_used.add(cat)
        if cat == "transportation" and a.get("activity_type") in ("walking", "bicycle"):
            active_commute_count += 1
        if cat == "food" and a.get("activity_type") in ("vegan_meal", "vegetarian_meal"):
            plant_meal_count += 1

    days_within_budget = sum(1 for total in daily_totals.values() if total <= daily_budget)

    # Weekly comparison & goal
    w_start, w_end = get_week_bounds(today)
    pw_start = w_start - timedelta(days=7)
    pw_end = w_start - timedelta(days=1)

    this_week_dates = {
        ds for ds in activity_dates
        if date_to_str(w_start) <= ds <= date_to_str(w_end)
    }
    this_week_total = sum(
        float(a.get("co2_kg", 0.0)) for a in activities
        if date_to_str(w_start) <= a.get("activity_date", "") <= date_to_str(w_end)
    )
    prev_week_total = sum(
        float(a.get("co2_kg", 0.0)) for a in activities
        if date_to_str(pw_start) <= a.get("activity_date", "") <= date_to_str(pw_end)
    )
    reduction_pct = (
        round(((prev_week_total - this_week_total) / prev_week_total) * 100, 1)
        if prev_week_total > 0 else 0.0
    )

    conditions = {
        "first_step": (len(activities) >= 1, min(len(activities), 1), 1),
        "green_starter": (streak_info["longest_streak"] >= 3, min(streak_info["longest_streak"], 3), 3),
        "eco_warrior": (streak_info["longest_streak"] >= 7, min(streak_info["longest_streak"], 7), 7),
        "carbon_saver": (days_within_budget >= 3, min(days_within_budget, 3), 3),
        "green_champion": (
            prev_week_total > 0 and this_week_total > 0 and reduction_pct >= 15.0,
            round(max(reduction_pct, 0.0), 1),
            15.0,
        ),
        "active_commuter": (active_commute_count >= 3, min(active_commute_count, 3), 3),
        "plant_powered": (plant_meal_count >= 5, min(plant_meal_count, 5), 5),
        "full_tracker": (len(categories_used) == 3, len(categories_used), 3),
    }

    badges = []
    unlocked_count = 0
    for b in BADGE_DEFINITIONS:
        unlocked, progress, target = conditions[b["id"]]
        if unlocked:
            unlocked_count += 1
        badges.append({
            **b,
            "unlocked": unlocked,
            "progress": progress,
            "target": target,
            "progress_percent": round(min((progress / target) * 100, 100.0), 0) if target > 0 else 0,
        })

    streak_record = {
        "user_id": user_id,
        "current_streak": streak_info["current_streak"],
        "longest_streak": streak_info["longest_streak"],
        "active_today": streak_info["active_today"],
        "total_logged_days": len(activity_dates),
        "total_activities": len(activities),
        "days_within_budget": days_within_budget,
        "weekly_goal": {
            "logged_days": len(this_week_dates),
            "target_days": weekly_goal_days,
            "completed": len(this_week_dates) >= weekly_goal_days,
            "progress_percent": round(min((len(this_week_dates) / weekly_goal_days) * 100, 100.0), 0)
            if weekly_goal_days > 0 else 0,
        },
        "evaluated_at": now_iso(),
    }

    # Persist into Firestore / local store collections
    set_doc("streaks", user_id, streak_record)
    set_doc("achievements", user_id, {
        "user_id": user_id,
        "badges": badges,
        "unlocked_count": unlocked_count,
        "total_badges": len(badges),
        "evaluated_at": now_iso(),
    })

    return {
        "streaks": streak_record,
        "badges": badges,
        "unlocked_count": unlocked_count,
        "total_badges": len(badges),
        "weekly_reduction_percent": reduction_pct,
    }
