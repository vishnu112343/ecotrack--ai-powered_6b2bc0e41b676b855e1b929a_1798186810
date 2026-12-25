import json
import os
from config import Config

_firebase_app = None
_firestore_db = None
_firebase_mode = "local_json"
_firebase_error = None


def init_firebase():
    """Initialize Firebase Admin SDK if credentials are provided."""
    global _firebase_app, _firestore_db, _firebase_mode, _firebase_error

    cred_path = Config.FIREBASE_CREDENTIALS_PATH
    cred_json = Config.FIREBASE_SERVICE_ACCOUNT_JSON

    if not cred_path and not cred_json:
        _firebase_mode = "local_json"
        _firebase_error = "Firebase credentials not configured in backend/.env. Using local JSON persistence for development."
        return None

    try:
        import firebase_admin
        from firebase_admin import credentials, firestore

        if cred_json:
            cert_dict = json.loads(cred_json)
            cred = credentials.Certificate(cert_dict)
        elif os.path.exists(cred_path):
            cred = credentials.Certificate(cred_path)
        else:
            _firebase_mode = "local_json"
            _firebase_error = f"FIREBASE_CREDENTIALS_PATH not found: {cred_path}. Falling back to local JSON persistence."
            return None

        if not firebase_admin._apps:
            _firebase_app = firebase_admin.initialize_app(cred)
        else:
            _firebase_app = firebase_admin.get_app()

        _firestore_db = firestore.client()
        _firebase_mode = "firestore"
        _firebase_error = None
        return _firestore_db
    except Exception as exc:
        _firebase_mode = "local_json"
        _firebase_error = f"Firebase initialization failed: {exc}. Falling back to local JSON persistence."
        return None


def get_db():
    return _firestore_db


def get_firebase_status() -> dict:
    return {
        "mode": _firebase_mode,
        "configured": _firebase_mode == "firestore",
        "auth_mode": "firebase" if _firebase_mode == "firestore" else "local_dev",
        "notice": _firebase_error,
    }
