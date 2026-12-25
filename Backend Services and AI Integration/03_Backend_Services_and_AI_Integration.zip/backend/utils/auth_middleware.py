import base64
import hashlib
import hmac
import json
import time
from functools import wraps
from flask import request, jsonify, g
from config import Config
from firebase_config import get_firebase_status


def _b64url_encode(raw: bytes) -> str:
    return base64.urlsafe_b64encode(raw).rstrip(b"=").decode("ascii")


def _b64url_decode(text: str) -> bytes:
    padding = "=" * (-len(text) % 4)
    return base64.urlsafe_b64decode(text + padding)


def hash_password(password: str, salt: str | None = None) -> tuple[str, str]:
    if not salt:
        salt = base64.urlsafe_b64encode(hashlib.sha256(f"{time.time_ns()}-{Config.SECRET_KEY}".encode()).digest()[:16]).decode("ascii")
    digest = hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), salt.encode("utf-8"), 120_000)
    return salt, base64.b64encode(digest).decode("ascii")


def verify_password(password: str, salt: str, expected_hash: str) -> bool:
    _, computed = hash_password(password, salt)
    return hmac.compare_digest(computed, expected_hash)


def create_dev_token(uid: str, email: str, name: str, expires_in: int = 86400 * 7) -> str:
    payload = {
        "uid": uid,
        "email": email,
        "name": name,
        "iat": int(time.time()),
        "exp": int(time.time()) + expires_in,
        "mode": "local_dev",
    }
    payload_b64 = _b64url_encode(json.dumps(payload, separators=(",", ":")).encode("utf-8"))
    sig = hmac.new(Config.SECRET_KEY.encode("utf-8"), payload_b64.encode("ascii"), hashlib.sha256).digest()
    return f"{payload_b64}.{_b64url_encode(sig)}"


def verify_dev_token(token: str) -> dict | None:
    parts = token.split(".")
    if len(parts) != 2:
        return None
    payload_b64, sig_b64 = parts
    expected_sig = hmac.new(Config.SECRET_KEY.encode("utf-8"), payload_b64.encode("ascii"), hashlib.sha256).digest()
    if not hmac.compare_digest(_b64url_encode(expected_sig), sig_b64):
        return None
    try:
        payload = json.loads(_b64url_decode(payload_b64).decode("utf-8"))
    except Exception:
        return None
    if payload.get("exp", 0) < int(time.time()):
        return None
    return payload


def _verify_token(token: str) -> dict | None:
    fb_status = get_firebase_status()
    if fb_status["configured"]:
        try:
            from firebase_admin import auth as fb_auth
            decoded = fb_auth.verify_id_token(token)
            return {
                "uid": decoded["uid"],
                "email": decoded.get("email", ""),
                "name": decoded.get("name", ""),
                "mode": "firebase",
            }
        except Exception:
            return None
    return verify_dev_token(token)


def require_auth(fn):
    @wraps(fn)
    def wrapper(*args, **kwargs):
        auth_header = request.headers.get("Authorization", "")
        if not auth_header.startswith("Bearer "):
            return jsonify({"error": "Authentication required. Missing Bearer token."}), 401
        token = auth_header[7:].strip()
        user = _verify_token(token)
        if not user:
            return jsonify({"error": "Invalid or expired authentication token."}), 401
        g.user = user
        return fn(*args, **kwargs)

    return wrapper
