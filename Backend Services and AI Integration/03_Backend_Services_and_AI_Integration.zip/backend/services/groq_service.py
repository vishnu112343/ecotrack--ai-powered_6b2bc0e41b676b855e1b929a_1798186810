"""
Groq LLM Sustainability Recommendation Service.
Analyzes the user's real transportation, food, and energy data, historical trends,
and carbon budget via Groq's OpenAI-compatible chat completions endpoint.
If GROQ_API_KEY is not configured or the request fails, returns a clearly labeled
rule-based fallback derived from the user's actual data (never disguised as AI).
"""

import json
import requests
from collections import defaultdict
from config import Config
from services.analytics_service import compute_dashboard_summary
from services.firestore_service import create_doc, list_user_docs, get_user_profile
from utils.date_utils import now_iso


def is_groq_configured() -> bool:
    return bool(Config.GROQ_API_KEY)


def _summarize_user_context(user_id: str) -> dict:
    summary = compute_dashboard_summary(user_id)
    activities = list_user_docs("activities", user_id)
    profile = get_user_profile(user_id) or {}

    type_totals = defaultdict(lambda: {"count": 0, "quantity": 0.0, "co2_kg": 0.0, "category": "", "label": "", "unit": ""})
    for a in activities:
        key = f"{a.get('category')}:{a.get('activity_type')}"
        entry = type_totals[key]
        entry["count"] += 1
        entry["quantity"] += float(a.get("quantity", 0))
        entry["co2_kg"] += float(a.get("co2_kg", 0))
        entry["category"] = a.get("category", "")
        entry["label"] = a.get("activity_label", a.get("activity_type", ""))
        entry["unit"] = a.get("unit", "")

    top_habits = sorted(type_totals.values(), key=lambda x: x["co2_kg"], reverse=True)[:8]
    for h in top_habits:
        h["quantity"] = round(h["quantity"], 2)
        h["co2_kg"] = round(h["co2_kg"], 2)

    return {
        "user_preferences": profile.get("preferences", {}),
        "total_activities": summary["total_activities"],
        "today_co2_kg": summary["today_co2_kg"],
        "week_co2_kg": summary["week_co2_kg"],
        "prev_week_co2_kg": summary["prev_week_co2_kg"],
        "month_co2_kg": summary["month_co2_kg"],
        "reduction_percent_vs_last_week": summary["reduction_percent"],
        "category_breakdown_kg": summary["category_all_kg"],
        "daily_budget_kg": summary["budget"]["daily_budget_kg"],
        "monthly_budget_kg": summary["budget"]["monthly_budget_kg"],
        "daily_budget_exceeded": summary["budget"]["daily_exceeded"],
        "monthly_budget_exceeded": summary["budget"]["monthly_exceeded"],
        "top_emission_habits": top_habits,
    }


def _build_rule_based_recommendations(ctx: dict) -> list[dict]:
    """Transparent rule-based suggestions derived directly from actual user records."""
    recs = []
    if ctx["total_activities"] == 0:
        return [
            {
                "title": "Start Logging Your Daily Habits",
                "category": "general",
                "impact_level": "medium",
                "estimated_savings_kg": 0.0,
                "description": "You haven't logged any activities yet. Record at least one trip, meal, and energy entry so EcoTrack can analyze your real footprint.",
                "action_steps": [
                    "Log today's commute under Transportation.",
                    "Record your main meals under Food Consumption.",
                    "Add daily electricity or gas use under Household Energy.",
                ],
            }
        ]

    habits = ctx["top_emission_habits"]
    cats = ctx["category_breakdown_kg"]
    dominant_cat = max(cats, key=lambda k: cats[k]) if any(cats.values()) else "transportation"

    # Car / motorbike habit
    for h in habits:
        if h["category"] == "transportation" and ("car" in h["label"].lower() or "motorbike" in h["label"].lower()):
            est = round(h["co2_kg"] * 0.45, 1)
            recs.append({
                "title": f"Shift Part of Your {h['label']} Travel",
                "category": "transportation",
                "impact_level": "high" if h["co2_kg"] >= 5 else "medium",
                "estimated_savings_kg": est,
                "description": f"Your logged {h['label']} trips ({h['quantity']} {h['unit']}) account for {h['co2_kg']} kg CO₂e. Replacing 2–3 short trips weekly with public transit, cycling, or walking significantly cuts emissions.",
                "action_steps": [
                    "Walk or cycle for errands under 3 km.",
                    "Try bus or rail for your longest regular commute once or twice a week.",
                    "Combine multiple errands into one trip to reduce cold-start fuel burn.",
                ],
            })
            break

    # Food habit
    for h in habits:
        if h["category"] == "food" and h["co2_kg"] >= 1.5 and ("meat" in h["label"].lower() or "dairy" in h["label"].lower() or "non-veg" in h["label"].lower()):
            est = round(h["co2_kg"] * 0.35, 1)
            recs.append({
                "title": f"Swap High-Emission {h['label']} Options",
                "category": "food",
                "impact_level": "high" if h["co2_kg"] >= 8 else "medium",
                "estimated_savings_kg": est,
                "description": f"{h['label']} contributes {h['co2_kg']} kg CO₂e across {h['count']} entries. Swapping even two meals per week to plant-based alternatives lowers food emissions noticeably.",
                "action_steps": [
                    "Schedule two meat-free days each week using legumes, tofu, or seasonal vegetables.",
                    "Try plant-based milk alternatives in coffee or tea.",
                    "Plan meals ahead to avoid high-emission food waste.",
                ],
            })
            break

    # Energy habit
    for h in habits:
        if h["category"] == "energy" and h["co2_kg"] > 0:
            est = round(h["co2_kg"] * 0.18, 1)
            recs.append({
                "title": f"Cut Standby & Peak {h['label']} Usage",
                "category": "energy",
                "impact_level": "medium" if h["co2_kg"] < 10 else "high",
                "estimated_savings_kg": est,
                "description": f"Your logged {h['label']} usage ({h['quantity']} {h['unit']}) generated {h['co2_kg']} kg CO₂e. Efficiency tweaks can reduce household energy emissions by 10–20%.",
                "action_steps": [
                    "Unplug chargers and turn off standby power strips overnight.",
                    "Set air conditioning 1–2°C higher in summer or heating 1°C lower in winter.",
                    "Wash clothes in cold water and air-dry when possible.",
                ],
            })
            break

    # Budget alert recommendation
    if ctx["daily_budget_exceeded"] or ctx["monthly_budget_exceeded"]:
        scope = "daily" if ctx["daily_budget_exceeded"] else "monthly"
        recs.append({
            "title": f"Bring Emissions Back Within Your {scope.title()} Budget",
            "category": dominant_cat,
            "impact_level": "high",
            "estimated_savings_kg": round(max(ctx["today_co2_kg"] - ctx["daily_budget_kg"], 1.5), 1),
            "description": f"Your {scope} footprint has exceeded your configured carbon budget. Focusing on your highest category ({dominant_cat}) will give the fastest turnaround.",
            "action_steps": [
                f"Review your highest-emission {dominant_cat} entries in History.",
                "Commit to one zero-emission commute and one vegan meal tomorrow.",
                "Re-check your progress bar at the end of the day.",
            ],
        })

    if not recs:
        recs.append({
            "title": "Keep Building Your Low-Carbon Routine",
            "category": dominant_cat,
            "impact_level": "low",
            "estimated_savings_kg": round(max(ctx["week_co2_kg"] * 0.1, 0.5), 1),
            "description": f"Your logged emissions total {ctx['month_co2_kg']} kg CO₂e this month, with {dominant_cat} as your largest category.",
            "action_steps": [
                "Continue logging daily across transportation, food, and energy.",
                "Compare weekly totals in History to maintain a downward trend.",
            ],
        })

    return recs[:4]


def _extract_json_array(text: str) -> list[dict] | None:
    cleaned = text.strip()
    if cleaned.startswith("```"):
        cleaned = cleaned.strip("`")
        if cleaned.startswith("json"):
            cleaned = cleaned[4:]
        cleaned = cleaned.strip()
    try:
        parsed = json.loads(cleaned)
        if isinstance(parsed, list):
            return parsed
        if isinstance(parsed, dict) and isinstance(parsed.get("recommendations"), list):
            return parsed["recommendations"]
    except Exception:
        start = cleaned.find("[")
        end = cleaned.rfind("]")
        if start != -1 and end != -1 and end > start:
            try:
                parsed = json.loads(cleaned[start:end + 1])
                if isinstance(parsed, list):
                    return parsed
            except Exception:
                return None
    return None


def generate_recommendations(user_id: str, focus: str = "all") -> dict:
    ctx = _summarize_user_context(user_id)

    source = "rule_based_fallback"
    model_used = None
    ai_configured = is_groq_configured()
    notice = None
    items = None

    if not ai_configured:
        notice = (
            "Groq API key is not configured in backend/.env (GROQ_API_KEY). "
            "Showing rule-based recommendations calculated directly from your logged activity data. "
            "Add your Groq API key to enable live LLM-generated advice."
        )
        items = _build_rule_based_recommendations(ctx)
    else:
        system_prompt = (
            "You are EcoTrack's expert sustainability advisor. Analyze the user's real carbon footprint data "
            "and return strictly valid JSON with a key 'recommendations' containing an array of 4 personalized, "
            "practical, non-generic sustainability recommendations. Each object must have exactly these keys: "
            "'title' (string, max 60 chars), 'category' (one of: transportation, food, energy, general), "
            "'impact_level' (one of: high, medium, low), 'estimated_savings_kg' (number, realistic kg CO2e saved per week), "
            "'description' (string citing the user's actual numbers), and 'action_steps' (array of 3 concise concrete steps). "
            "Do not invent activities not present in the data. Respond ONLY with JSON."
        )
        focus_note = f"Prioritize focus area: {focus}." if focus and focus != "all" else "Balance across their highest-emission categories."
        user_prompt = f"{focus_note}\n\nUser carbon data (JSON):\n{json.dumps(ctx, indent=2)}"

        try:
            resp = requests.post(
                Config.GROQ_API_URL,
                headers={
                    "Authorization": f"Bearer {Config.GROQ_API_KEY}",
                    "Content-Type": "application/json",
                },
                json={
                    "model": Config.GROQ_MODEL,
                    "messages": [
                        {"role": "system", "content": system_prompt},
                        {"role": "user", "content": user_prompt},
                    ],
                    "temperature": 0.4,
                    "response_format": {"type": "json_object"},
                },
                timeout=20,
            )
            if resp.status_code == 200:
                content = resp.json()["choices"][0]["message"]["content"]
                parsed = _extract_json_array(content)
                if parsed:
                    normalized = []
                    for r in parsed[:5]:
                        if not isinstance(r, dict):
                            continue
                        cat = str(r.get("category", "general")).lower()
                        if cat not in ("transportation", "food", "energy", "general"):
                            cat = "general"
                        impact = str(r.get("impact_level", "medium")).lower()
                        if impact not in ("high", "medium", "low"):
                            impact = "medium"
                        try:
                            savings = round(max(float(r.get("estimated_savings_kg", 0)), 0.0), 1)
                        except (TypeError, ValueError):
                            savings = 0.0
                        steps = r.get("action_steps") or []
                        if not isinstance(steps, list):
                            steps = [str(steps)]
                        normalized.append({
                            "title": str(r.get("title", "Sustainability Tip"))[:80],
                            "category": cat,
                            "impact_level": impact,
                            "estimated_savings_kg": savings,
                            "description": str(r.get("description", "")),
                            "action_steps": [str(s) for s in steps[:4]],
                        })
                    if normalized:
                        items = normalized
                        source = "groq_llm"
                        model_used = Config.GROQ_MODEL
            if items is None:
                notice = f"Groq API request failed (status {resp.status_code}). Showing rule-based fallback derived from your data."
                items = _build_rule_based_recommendations(ctx)
        except Exception as exc:
            notice = f"Groq API unreachable ({exc}). Showing rule-based fallback derived from your data."
            items = _build_rule_based_recommendations(ctx)

    saved = create_doc("recommendations", {
        "user_id": user_id,
        "source": source,
        "model": model_used,
        "ai_configured": ai_configured,
        "focus": focus,
        "notice": notice,
        "recommendations": items,
        "context_snapshot": {
            "total_activities": ctx["total_activities"],
            "today_co2_kg": ctx["today_co2_kg"],
            "week_co2_kg": ctx["week_co2_kg"],
            "month_co2_kg": ctx["month_co2_kg"],
            "category_breakdown_kg": ctx["category_breakdown_kg"],
        },
        "generated_at": now_iso(),
    })
    return saved
