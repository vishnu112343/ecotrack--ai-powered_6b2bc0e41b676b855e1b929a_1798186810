"""
Analytics service computing dashboard KPIs, Recharts series, historical comparisons,
and calendar heatmap from REAL stored user activities (never random/mock numbers).
"""

from collections import defaultdict
from datetime import date, timedelta
from utils.date_utils import (
    date_to_str,
    get_last_n_days,
    get_month_bounds,
    get_week_bounds,
    parse_date,
)
from services.firestore_service import list_user_docs, get_user_budget


def _round2(val: float) -> float:
    return round(float(val), 2)


def get_budget_status(activities: list[dict], budget: dict, ref_date: date | None = None) -> dict:
    today = ref_date or date.today()
    today_s = date_to_str(today)
    m_start, m_end = get_month_bounds(today)

    daily_used = sum(float(a.get("co2_kg", 0)) for a in activities if a.get("activity_date") == today_s)
    monthly_used = sum(
        float(a.get("co2_kg", 0))
        for a in activities
        if date_to_str(m_start) <= a.get("activity_date", "") <= date_to_str(m_end)
    )

    daily_limit = float(budget.get("daily_budget_kg", 12.0))
    monthly_limit = float(budget.get("monthly_budget_kg", 360.0))

    daily_pct = round((daily_used / daily_limit) * 100, 1) if daily_limit > 0 else 0.0
    monthly_pct = round((monthly_used / monthly_limit) * 100, 1) if monthly_limit > 0 else 0.0

    alerts = []
    if budget.get("alerts_enabled", True):
        if daily_used > daily_limit:
            alerts.append({
                "level": "danger",
                "scope": "daily",
                "message": f"Daily carbon budget exceeded by {_round2(daily_used - daily_limit)} kg CO₂e.",
            })
        elif daily_pct >= 80 and daily_used > 0:
            alerts.append({
                "level": "warning",
                "scope": "daily",
                "message": f"You've used {daily_pct}% of today's carbon budget. {_round2(daily_limit - daily_used)} kg CO₂e remaining.",
            })

        if monthly_used > monthly_limit:
            alerts.append({
                "level": "danger",
                "scope": "monthly",
                "message": f"Monthly carbon budget exceeded by {_round2(monthly_used - monthly_limit)} kg CO₂e.",
            })
        elif monthly_pct >= 80 and monthly_used > 0:
            alerts.append({
                "level": "warning",
                "scope": "monthly",
                "message": f"You've used {monthly_pct}% of your monthly carbon budget.",
            })

    return {
        "daily_budget_kg": _round2(daily_limit),
        "daily_used_kg": _round2(daily_used),
        "daily_remaining_kg": _round2(max(daily_limit - daily_used, 0)),
        "daily_over_kg": _round2(max(daily_used - daily_limit, 0)),
        "daily_percent": daily_pct,
        "daily_exceeded": daily_used > daily_limit,
        "monthly_budget_kg": _round2(monthly_limit),
        "monthly_used_kg": _round2(monthly_used),
        "monthly_remaining_kg": _round2(max(monthly_limit - monthly_used, 0)),
        "monthly_over_kg": _round2(max(monthly_used - monthly_limit, 0)),
        "monthly_percent": monthly_pct,
        "monthly_exceeded": monthly_used > monthly_limit,
        "weekly_goal_days": int(budget.get("weekly_goal_days", 5)),
        "alerts_enabled": bool(budget.get("alerts_enabled", True)),
        "alerts": alerts,
    }


def compute_dashboard_summary(user_id: str, ref_date: date | None = None) -> dict:
    today = ref_date or date.today()
    today_s = date_to_str(today)
    w_start, w_end = get_week_bounds(today)
    prev_w_start = w_start - timedelta(days=7)
    prev_w_end = w_start - timedelta(days=1)
    m_start, m_end = get_month_bounds(today)

    activities = list_user_docs("activities", user_id)
    budget = get_user_budget(user_id)
    budget_status = get_budget_status(activities, budget, today)

    # Sort newest first
    activities_sorted = sorted(
        activities,
        key=lambda a: (a.get("activity_date", ""), a.get("created_at", "")),
        reverse=True,
    )

    by_date = defaultdict(lambda: {"transportation": 0.0, "food": 0.0, "energy": 0.0, "total": 0.0})
    category_month = {"transportation": 0.0, "food": 0.0, "energy": 0.0}
    category_all = {"transportation": 0.0, "food": 0.0, "energy": 0.0}

    today_total = 0.0
    week_total = 0.0
    prev_week_total = 0.0
    month_total = 0.0
    api_verified_count = 0
    estimated_count = 0

    for a in activities:
        d_str = a.get("activity_date", "")
        cat = a.get("category", "")
        co2 = float(a.get("co2_kg", 0.0))

        if a.get("source_verified"):
            api_verified_count += 1
        else:
            estimated_count += 1

        if cat in category_all:
            category_all[cat] += co2
            by_date[d_str][cat] += co2
        by_date[d_str]["total"] += co2

        if d_str == today_s:
            today_total += co2
        if date_to_str(w_start) <= d_str <= date_to_str(w_end):
            week_total += co2
        if date_to_str(prev_w_start) <= d_str <= date_to_str(prev_w_end):
            prev_week_total += co2
        if date_to_str(m_start) <= d_str <= date_to_str(m_end):
            month_total += co2
            if cat in category_month:
                category_month[cat] += co2

    # Reduction vs previous week (positive means reduction!)
    if prev_week_total > 0:
        reduction_pct = round(((prev_week_total - week_total) / prev_week_total) * 100, 1)
    else:
        reduction_pct = 0.0

    # Daily emission line chart (last 14 days)
    daily_series = []
    for d in get_last_n_days(14, today):
        ds = date_to_str(d)
        bucket = by_date[ds]
        daily_series.append({
            "date": ds,
            "label": d.strftime("%b %d"),
            "total": _round2(bucket["total"]),
            "transportation": _round2(bucket["transportation"]),
            "food": _round2(bucket["food"]),
            "energy": _round2(bucket["energy"]),
            "budget": _round2(budget_status["daily_budget_kg"]),
        })

    # Weekly bar chart (current Mon-Sun)
    weekly_series = []
    for i in range(7):
        d = w_start + timedelta(days=i)
        ds = date_to_str(d)
        bucket = by_date[ds]
        weekly_series.append({
            "date": ds,
            "day": d.strftime("%a"),
            "total": _round2(bucket["total"]),
            "transportation": _round2(bucket["transportation"]),
            "food": _round2(bucket["food"]),
            "energy": _round2(bucket["energy"]),
        })

    # Monthly emission trend (last 6 months)
    monthly_totals = defaultdict(lambda: {"transportation": 0.0, "food": 0.0, "energy": 0.0, "total": 0.0})
    for a in activities:
        d_str = a.get("activity_date", "")
        if len(d_str) >= 7:
            ym = d_str[:7]
            cat = a.get("category", "")
            co2 = float(a.get("co2_kg", 0.0))
            if cat in monthly_totals[ym]:
                monthly_totals[ym][cat] += co2
            monthly_totals[ym]["total"] += co2

    monthly_series = []
    cursor_y, cursor_m = today.year, today.month
    months_keys = []
    for _ in range(6):
        months_keys.append((cursor_y, cursor_m))
        cursor_m -= 1
        if cursor_m == 0:
            cursor_m = 12
            cursor_y -= 1
    for y, m in reversed(months_keys):
        ym = f"{y:04d}-{m:02d}"
        label = date(y, m, 1).strftime("%b %Y")
        bucket = monthly_totals[ym]
        monthly_series.append({
            "month": ym,
            "label": label,
            "total": _round2(bucket["total"]),
            "transportation": _round2(bucket["transportation"]),
            "food": _round2(bucket["food"]),
            "energy": _round2(bucket["energy"]),
        })

    # Pie chart breakdown (use monthly if any this month, else all-time)
    pie_source = category_month if month_total > 0 else category_all
    category_breakdown = [
        {"name": "Transportation", "key": "transportation", "value": _round2(pie_source["transportation"])},
        {"name": "Food", "key": "food", "value": _round2(pie_source["food"])},
        {"name": "Household Energy", "key": "energy", "value": _round2(pie_source["energy"])},
    ]

    return {
        "has_data": len(activities) > 0,
        "total_activities": len(activities),
        "today_co2_kg": _round2(today_total),
        "week_co2_kg": _round2(week_total),
        "prev_week_co2_kg": _round2(prev_week_total),
        "month_co2_kg": _round2(month_total),
        "reduction_percent": reduction_pct,
        "category_month_kg": {k: _round2(v) for k, v in category_month.items()},
        "category_all_kg": {k: _round2(v) for k, v in category_all.items()},
        "category_breakdown": category_breakdown,
        "daily_series": daily_series,
        "weekly_series": weekly_series,
        "monthly_series": monthly_series,
        "budget": budget_status,
        "recent_activities": activities_sorted[:6],
        "data_sources": {
            "api_verified_count": api_verified_count,
            "estimated_count": estimated_count,
        },
        "has_demo_data": any(a.get("is_demo") for a in activities),
    }


def compute_history_summary(
    user_id: str,
    start_date: str | None = None,
    end_date: str | None = None,
    category: str | None = None,
    heatmap_days: int = 112,
) -> dict:
    today = date.today()
    all_activities = list_user_docs("activities", user_id)
    budget = get_user_budget(user_id)
    daily_budget = float(budget.get("daily_budget_kg", 12.0))

    # Filter activities
    filtered = []
    for a in all_activities:
        d = a.get("activity_date", "")
        if start_date and d < start_date:
            continue
        if end_date and d > end_date:
            continue
        if category and category != "all" and a.get("category") != category:
            continue
        filtered.append(a)

    filtered.sort(key=lambda a: (a.get("activity_date", ""), a.get("created_at", "")), reverse=True)

    # Period totals
    total_filtered = sum(float(a.get("co2_kg", 0)) for a in filtered)
    cat_totals = {"transportation": 0.0, "food": 0.0, "energy": 0.0}
    daily_map = defaultdict(float)
    for a in filtered:
        cat = a.get("category")
        co2 = float(a.get("co2_kg", 0))
        if cat in cat_totals:
            cat_totals[cat] += co2
        daily_map[a.get("activity_date", "")] += co2

    # High-emission activities
    high_emitters = sorted(filtered, key=lambda a: float(a.get("co2_kg", 0)), reverse=True)[:5]

    # Period comparisons (this week vs last week; this month vs last month)
    w_start, w_end = get_week_bounds(today)
    pw_start = w_start - timedelta(days=7)
    pw_end = w_start - timedelta(days=1)

    m_start, m_end = get_month_bounds(today)
    pm_end = m_start - timedelta(days=1)
    pm_start = pm_end.replace(day=1)

    def _sum_range(s: date, e: date) -> float:
        ss, es = date_to_str(s), date_to_str(e)
        return _round2(sum(float(a.get("co2_kg", 0)) for a in all_activities if ss <= a.get("activity_date", "") <= es))

    this_week = _sum_range(w_start, w_end)
    last_week = _sum_range(pw_start, pw_end)
    this_month = _sum_range(m_start, m_end)
    last_month = _sum_range(pm_start, pm_end)

    # Calendar heatmap (based on all activities)
    heatmap_totals = defaultdict(lambda: {"total": 0.0, "count": 0})
    for a in all_activities:
        ds = a.get("activity_date", "")
        heatmap_totals[ds]["total"] += float(a.get("co2_kg", 0))
        heatmap_totals[ds]["count"] += 1

    heatmap = []
    for d in get_last_n_days(heatmap_days, today):
        ds = date_to_str(d)
        total = _round2(heatmap_totals[ds]["total"])
        count = heatmap_totals[ds]["count"]
        if count == 0:
            level = 0
        elif total <= daily_budget * 0.5:
            level = 1
        elif total <= daily_budget * 0.85:
            level = 2
        elif total <= daily_budget:
            level = 3
        else:
            level = 4
        heatmap.append({
            "date": ds,
            "weekday": d.weekday(),  # 0=Mon..6=Sun
            "total_co2_kg": total,
            "activity_count": count,
            "level": level,
        })

    return {
        "activities": filtered,
        "summary": {
            "count": len(filtered),
            "total_co2_kg": _round2(total_filtered),
            "active_days": len(daily_map),
            "daily_average_kg": _round2(total_filtered / len(daily_map)) if daily_map else 0.0,
            "by_category": {k: _round2(v) for k, v in cat_totals.items()},
        },
        "comparisons": {
            "this_week_kg": this_week,
            "last_week_kg": last_week,
            "week_delta_kg": _round2(this_week - last_week),
            "week_delta_pct": round(((this_week - last_week) / last_week) * 100, 1) if last_week > 0 else 0.0,
            "this_month_kg": this_month,
            "last_month_kg": last_month,
            "month_delta_kg": _round2(this_month - last_month),
            "month_delta_pct": round(((this_month - last_month) / last_month) * 100, 1) if last_month > 0 else 0.0,
        },
        "high_emission_activities": high_emitters,
        "heatmap": heatmap,
        "daily_budget_kg": _round2(daily_budget),
    }
