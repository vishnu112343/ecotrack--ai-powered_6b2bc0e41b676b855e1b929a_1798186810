"""
Unified data repository supporting Firebase Firestore (production)
and local JSON storage (development fallback when Firebase credentials are absent).

Collections:
- users
- activities
- carbon_budgets
- emission_history
- recommendations
- achievements
- streaks
"""

import json
import os
import threading
import uuid
from config import Config
from firebase_config import get_db, get_firebase_status
from utils.date_utils import now_iso

COLLECTIONS = (
    "users",
    "activities",
    "carbon_budgets",
    "emission_history",
    "recommendations",
    "achievements",
    "streaks",
)

_lock = threading.Lock()


def _load_local_store() -> dict:
    if not os.path.exists(Config.LOCAL_STORE_PATH):
        return {col: {} for col in COLLECTIONS}
    try:
        with open(Config.LOCAL_STORE_PATH, "r", encoding="utf-8") as f:
            data = json.load(f)
        for col in COLLECTIONS:
            data.setdefault(col, {})
        return data
    except Exception:
        return {col: {} for col in COLLECTIONS}


def _save_local_store(store: dict) -> None:
    os.makedirs(Config.LOCAL_DATA_DIR, exist_ok=True)
    tmp_path = Config.LOCAL_STORE_PATH + ".tmp"
    with open(tmp_path, "w", encoding="utf-8") as f:
        json.dump(store, f, indent=2)
    os.replace(tmp_path, Config.LOCAL_STORE_PATH)


def _use_firestore() -> bool:
    return get_firebase_status()["configured"] and get_db() is not None


# ---------- Generic Document Helpers ----------

def set_doc(collection: str, doc_id: str, data: dict) -> dict:
    record = {**data, "id": doc_id, "updated_at": now_iso()}
    if _use_firestore():
        get_db().collection(collection).document(doc_id).set(record)
        return record
    with _lock:
        store = _load_local_store()
        store.setdefault(collection, {})[doc_id] = record
        _save_local_store(store)
    return record


def get_doc(collection: str, doc_id: str) -> dict | None:
    if _use_firestore():
        snap = get_db().collection(collection).document(doc_id).get()
        if not snap.exists:
            return None
        return {**snap.to_dict(), "id": snap.id}
    with _lock:
        store = _load_local_store()
        return store.get(collection, {}).get(doc_id)


def update_doc(collection: str, doc_id: str, updates: dict) -> dict | None:
    existing = get_doc(collection, doc_id)
    if existing is None:
        return None
    merged = {**existing, **updates, "id": doc_id, "updated_at": now_iso()}
    if _use_firestore():
        get_db().collection(collection).document(doc_id).set(merged)
        return merged
    with _lock:
        store = _load_local_store()
        store.setdefault(collection, {})[doc_id] = merged
        _save_local_store(store)
    return merged


def delete_doc(collection: str, doc_id: str) -> bool:
    if _use_firestore():
        ref = get_db().collection(collection).document(doc_id)
        if not ref.get().exists:
            return False
        ref.delete()
        return True
    with _lock:
        store = _load_local_store()
        if doc_id not in store.get(collection, {}):
            return False
        del store[collection][doc_id]
        _save_local_store(store)
    return True


def create_doc(collection: str, data: dict) -> dict:
    doc_id = uuid.uuid4().hex
    record = {**data, "id": doc_id, "created_at": data.get("created_at") or now_iso(), "updated_at": now_iso()}
    if _use_firestore():
        get_db().collection(collection).document(doc_id).set(record)
        return record
    with _lock:
        store = _load_local_store()
        store.setdefault(collection, {})[doc_id] = record
        _save_local_store(store)
    return record


def list_user_docs(collection: str, user_id: str) -> list[dict]:
    if _use_firestore():
        query = get_db().collection(collection).where("user_id", "==", user_id).stream()
        return [{**doc.to_dict(), "id": doc.id} for doc in query]
    with _lock:
        store = _load_local_store()
        return [
            doc for doc in store.get(collection, {}).values()
            if doc.get("user_id") == user_id
        ]


def delete_user_docs(collection: str, user_id: str) -> int:
    docs = list_user_docs(collection, user_id)
    count = 0
    for d in docs:
        if delete_doc(collection, d["id"]):
            count += 1
    return count


def find_user_by_email(email: str) -> dict | None:
    target = email.strip().lower()
    if _use_firestore():
        query = get_db().collection("users").where("email", "==", target).limit(1).stream()
        for doc in query:
            return {**doc.to_dict(), "id": doc.id}
        return None
    with _lock:
        store = _load_local_store()
        for doc in store.get("users", {}).values():
            if doc.get("email", "").strip().lower() == target:
                return doc
    return None


# ---------- Domain Convenience Helpers ----------

def get_user_profile(user_id: str) -> dict | None:
    return get_doc("users", user_id)


def upsert_user_profile(user_id: str, data: dict) -> dict:
    existing = get_doc("users", user_id) or {}
    merged = {
        **existing,
        **data,
        "user_id": user_id,
        "created_at": existing.get("created_at") or now_iso(),
    }
    return set_doc("users", user_id, merged)


def get_user_budget(user_id: str) -> dict:
    doc = get_doc("carbon_budgets", user_id)
    if doc:
        return doc
    return {
        "id": user_id,
        "user_id": user_id,
        "daily_budget_kg": Config.DEFAULT_DAILY_BUDGET_KG,
        "monthly_budget_kg": Config.DEFAULT_MONTHLY_BUDGET_KG,
        "weekly_goal_days": Config.DEFAULT_WEEKLY_GOAL_DAYS,
        "alerts_enabled": True,
        "is_default": True,
    }


def save_user_budget(user_id: str, updates: dict) -> dict:
    current = get_user_budget(user_id)
    merged = {
        **current,
        **updates,
        "user_id": user_id,
        "is_default": False,
        "created_at": current.get("created_at") or now_iso(),
    }
    return set_doc("carbon_budgets", user_id, merged)


def sync_emission_history_for_date(user_id: str, activity_date: str) -> dict:
    """Recompute and persist the daily emission_history snapshot for a user + date."""
    activities = [
        a for a in list_user_docs("activities", user_id)
        if a.get("activity_date") == activity_date
    ]
    breakdown = {"transportation": 0.0, "food": 0.0, "energy": 0.0}
    total = 0.0
    for act in activities:
        cat = act.get("category")
        val = float(act.get("co2_kg", 0.0))
        if cat in breakdown:
            breakdown[cat] += val
        total += val

    doc_id = f"{user_id}_{activity_date}"
    if not activities:
        delete_doc("emission_history", doc_id)
        return {"user_id": user_id, "date": activity_date, "total_co2_kg": 0.0, "activity_count": 0}

    record = {
        "user_id": user_id,
        "date": activity_date,
        "total_co2_kg": round(total, 3),
        "transportation_kg": round(breakdown["transportation"], 3),
        "food_kg": round(breakdown["food"], 3),
        "energy_kg": round(breakdown["energy"], 3),
        "activity_count": len(activities),
    }
    return set_doc("emission_history", doc_id, record)
