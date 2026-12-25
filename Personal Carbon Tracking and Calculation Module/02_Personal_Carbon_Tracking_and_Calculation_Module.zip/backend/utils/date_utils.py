from datetime import datetime, date, timedelta, timezone


def today_str() -> str:
    return date.today().isoformat()


def now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


def parse_date(value: str | None) -> date:
    if not value:
        return date.today()
    if isinstance(value, date) and not isinstance(value, datetime):
        return value
    text = str(value).strip()[:10]
    return datetime.strptime(text, "%Y-%m-%d").date()


def date_to_str(d: date) -> str:
    return d.isoformat()


def get_week_bounds(ref: date | None = None) -> tuple[date, date]:
    d = ref or date.today()
    start = d - timedelta(days=d.weekday())  # Monday
    end = start + timedelta(days=6)
    return start, end


def get_last_n_days(n: int, ref: date | None = None) -> list[date]:
    d = ref or date.today()
    return [d - timedelta(days=i) for i in range(n - 1, -1, -1)]


def get_month_bounds(ref: date | None = None) -> tuple[date, date]:
    d = ref or date.today()
    start = d.replace(day=1)
    if d.month == 12:
        next_month = d.replace(year=d.year + 1, month=1, day=1)
    else:
        next_month = d.replace(month=d.month + 1, day=1)
    end = next_month - timedelta(days=1)
    return start, end


def calculate_streaks(activity_dates: set[str], ref: date | None = None) -> dict:
    """Calculate current streak and longest streak from a set of YYYY-MM-DD strings."""
    if not activity_dates:
        return {"current_streak": 0, "longest_streak": 0, "active_today": False}

    today = ref or date.today()
    parsed = sorted({parse_date(d) for d in activity_dates if d})
    if not parsed:
        return {"current_streak": 0, "longest_streak": 0, "active_today": False}

    date_set = set(parsed)
    active_today = today in date_set

    # Longest streak
    longest = 1
    run = 1
    for i in range(1, len(parsed)):
        if (parsed[i] - parsed[i - 1]).days == 1:
            run += 1
            longest = max(longest, run)
        else:
            run = 1

    # Current streak (counts up to today, or yesterday if nothing logged yet today)
    anchor = today if active_today else (today - timedelta(days=1))
    current = 0
    cursor = anchor
    while cursor in date_set:
        current += 1
        cursor -= timedelta(days=1)

    return {
        "current_streak": current,
        "longest_streak": longest,
        "active_today": active_today,
    }
