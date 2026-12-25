from utils.emission_factors import EMISSION_FACTORS
from utils.date_utils import parse_date, date_to_str

VALID_CATEGORIES = ("transportation", "food", "energy")


class ValidationError(Exception):
    def __init__(self, message: str, field: str | None = None):
        super().__init__(message)
        self.message = message
        self.field = field


def validate_activity_payload(data: dict) -> dict:
    if not isinstance(data, dict):
        raise ValidationError("Request body must be a JSON object.")

    category = str(data.get("category", "")).strip().lower()
    if category not in VALID_CATEGORIES:
        raise ValidationError(
            f"Invalid category '{category}'. Must be one of: {', '.join(VALID_CATEGORIES)}.",
            field="category",
        )

    activity_type = str(data.get("activity_type", "")).strip().lower()
    cat_catalog = EMISSION_FACTORS[category]
    if activity_type not in cat_catalog:
        raise ValidationError(
            f"Invalid activity_type '{activity_type}' for category '{category}'.",
            field="activity_type",
        )

    raw_qty = data.get("quantity")
    try:
        quantity = float(raw_qty)
    except (TypeError, ValueError):
        raise ValidationError("Quantity must be a valid number.", field="quantity")

    if quantity <= 0:
        raise ValidationError("Quantity must be greater than zero.", field="quantity")
    if quantity > 100000:
        raise ValidationError("Quantity is unrealistically large (max 100,000).", field="quantity")

    raw_date = data.get("activity_date")
    try:
        parsed_date = parse_date(raw_date)
    except ValueError:
        raise ValidationError("activity_date must be in YYYY-MM-DD format.", field="activity_date")

    fuel_type = data.get("fuel_type")
    if category == "transportation":
        meta = cat_catalog[activity_type]
        fuels = meta["fuels"]
        if fuel_type:
            fuel_type = str(fuel_type).strip().lower()
            if fuel_type not in fuels:
                raise ValidationError(
                    f"Invalid fuel_type '{fuel_type}' for {activity_type}. Allowed: {', '.join(fuels.keys())}.",
                    field="fuel_type",
                )
        else:
            fuel_type = meta["default_fuel"]
    else:
        fuel_type = None

    notes = str(data.get("notes", "") or "").strip()[:300]

    return {
        "category": category,
        "activity_type": activity_type,
        "quantity": round(quantity, 3),
        "fuel_type": fuel_type,
        "activity_date": date_to_str(parsed_date),
        "notes": notes,
    }


def validate_budget_payload(data: dict) -> dict:
    if not isinstance(data, dict):
        raise ValidationError("Request body must be a JSON object.")

    result = {}
    if "daily_budget_kg" in data:
        try:
            daily = float(data["daily_budget_kg"])
        except (TypeError, ValueError):
            raise ValidationError("daily_budget_kg must be a number.", field="daily_budget_kg")
        if daily <= 0 or daily > 1000:
            raise ValidationError("daily_budget_kg must be between 0.1 and 1000.", field="daily_budget_kg")
        result["daily_budget_kg"] = round(daily, 2)

    if "monthly_budget_kg" in data:
        try:
            monthly = float(data["monthly_budget_kg"])
        except (TypeError, ValueError):
            raise ValidationError("monthly_budget_kg must be a number.", field="monthly_budget_kg")
        if monthly <= 0 or monthly > 30000:
            raise ValidationError("monthly_budget_kg must be between 1 and 30000.", field="monthly_budget_kg")
        result["monthly_budget_kg"] = round(monthly, 2)

    if "weekly_goal_days" in data:
        try:
            goal = int(data["weekly_goal_days"])
        except (TypeError, ValueError):
            raise ValidationError("weekly_goal_days must be an integer.", field="weekly_goal_days")
        if goal < 1 or goal > 7:
            raise ValidationError("weekly_goal_days must be between 1 and 7.", field="weekly_goal_days")
        result["weekly_goal_days"] = goal

    if "alerts_enabled" in data:
        result["alerts_enabled"] = bool(data["alerts_enabled"])

    if not result:
        raise ValidationError("At least one budget setting must be provided.")
    return result
