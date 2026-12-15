"""
Tambahkan sel ini di Google Colab tepat SEBELUM bagian menjalankan ngrok/uvicorn (Bagian H),
atau ganti definisi endpoint /predict dan /history di sel Bagian H dengan blok ini.

Simpan secrets berikut di Colab Secrets (ikon kunci di sidebar kiri Colab):
  1. NGROK_AUTHTOKEN       : token ngrok Anda
  2. GOOGLE_CLIENT_ID      : Client ID dari Google Cloud Console
  3. GOOGLE_CLIENT_SECRET  : Client Secret dari Google Cloud Console (JANGAN taruh di React!)
  4. JWT_SECRET            : (opsional) string acak panjang untuk tanda tangan JWT
"""

import os
import json
import time
import hmac
import base64
import hashlib
import secrets
import urllib.parse
import urllib.request
import urllib.error
from typing import Optional

from fastapi import Depends, Header, HTTPException
from pydantic import BaseModel, Field
from google.oauth2 import id_token as google_id_token
from google.auth.transport import requests as google_requests


def _get_secret(key: str, default: str = "") -> str:
    val = ""
    if "userdata" in globals() and userdata is not None:
        try:
            val = userdata.get(key) or ""
        except Exception:
            val = ""
    return (val or os.environ.get(key, "") or default).strip()


GOOGLE_CLIENT_ID = _get_secret("GOOGLE_CLIENT_ID")
GOOGLE_CLIENT_SECRET = _get_secret("GOOGLE_CLIENT_SECRET")

_JWT_FILE = os.path.join(os.path.dirname(DB_PATH), ".jwt_secret")
JWT_SECRET = _get_secret("JWT_SECRET")
if not JWT_SECRET:
    if os.path.exists(_JWT_FILE):
        with open(_JWT_FILE, "r", encoding="utf-8") as _f:
            JWT_SECRET = _f.read().strip()
    else:
        JWT_SECRET = secrets.token_urlsafe(48)
        with open(_JWT_FILE, "w", encoding="utf-8") as _f:
            _f.write(JWT_SECRET)

JWT_EXPIRES_SEC = 7 * 24 * 3600  # 7 hari


# 1. Skema Tabel Users + Kolom user_id di inference_results
conn.execute(
    """
    CREATE TABLE IF NOT EXISTS users (
        user_id       INTEGER PRIMARY KEY AUTOINCREMENT,
        email         TEXT NOT NULL UNIQUE,
        name          TEXT NOT NULL,
        avatar_url    TEXT,
        password_hash TEXT,
        password_salt TEXT,
        auth_provider TEXT NOT NULL DEFAULT 'email',
        google_sub    TEXT UNIQUE,
        role          TEXT DEFAULT 'Petani / Kebun',
        location      TEXT DEFAULT '',
        created_at    TEXT DEFAULT CURRENT_TIMESTAMP
    )
    """
)
try:
    conn.execute("ALTER TABLE inference_results ADD COLUMN user_id INTEGER")
except Exception:
    pass
conn.commit()


# 2. Helper PBKDF2 & JWT HS256 (standar Python tanpa dependensi tambahan)
def _hash_password(password: str, salt: Optional[str] = None):
    salt = salt or secrets.token_hex(16)
    dk = hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), salt.encode("utf-8"), 200_000)
    return base64.b64encode(dk).decode("ascii"), salt


def _verify_password(password: str, stored_hash: str, salt: str) -> bool:
    if not stored_hash or not salt:
        return False
    calc_hash, _ = _hash_password(password, salt)
    return hmac.compare_digest(calc_hash, stored_hash)


def _b64url_encode(data: bytes) -> str:
    return base64.urlsafe_b64encode(data).rstrip(b"=").decode("ascii")


def _b64url_decode(text: str) -> bytes:
    pad = "=" * (-len(text) % 4)
    return base64.urlsafe_b64decode(text + pad)


def _create_jwt(user_id: int, email: str) -> str:
    now = int(time.time())
    header = _b64url_encode(json.dumps({"alg": "HS256", "typ": "JWT"}).encode("utf-8"))
    payload = _b64url_encode(
        json.dumps({"sub": str(user_id), "email": email, "iat": now, "exp": now + JWT_EXPIRES_SEC}).encode("utf-8")
    )
    signing_input = f"{header}.{payload}".encode("ascii")
    sig = hmac.new(JWT_SECRET.encode("utf-8"), signing_input, hashlib.sha256).digest()
    return f"{header}.{payload}.{_b64url_encode(sig)}"


def _decode_jwt(token: str) -> Optional[dict]:
    try:
        parts = token.split(".")
        if len(parts) != 3:
            return None
        header_b64, payload_b64, sig_b64 = parts
        signing_input = f"{header_b64}.{payload_b64}".encode("ascii")
        expected_sig = hmac.new(JWT_SECRET.encode("utf-8"), signing_input, hashlib.sha256).digest()
        if not hmac.compare_digest(_b64url_decode(sig_b64), expected_sig):
            return None
        payload = json.loads(_b64url_decode(payload_b64).decode("utf-8"))
        if int(payload.get("exp", 0)) < int(time.time()):
            return None
        return payload
    except Exception:
        return None


def _row_to_user(row) -> dict:
    return {
        "user_id": row[0],
        "email": row[1],
        "name": row[2],
        "avatar_url": row[3],
        "auth_provider": row[4],
        "role": row[5],
        "location": row[6] or "",
        "created_at": row[7],
    }


def _get_user_by_id(user_id: int) -> Optional[dict]:
    row = conn.execute(
        "SELECT user_id, email, name, avatar_url, auth_provider, role, location, created_at "
        "FROM users WHERE user_id = ?",
        (user_id,),
    ).fetchone()
    return _row_to_user(row) if row else None


def get_optional_user(authorization: Optional[str] = Header(default=None)) -> Optional[dict]:
    if not authorization or not authorization.lower().startswith("bearer "):
        return None
    token = authorization.split(" ", 1)[1].strip()
    payload = _decode_jwt(token)
    if not payload:
        return None
    return _get_user_by_id(int(payload["sub"]))


def require_user(user: Optional[dict] = Depends(get_optional_user)) -> dict:
    if not user:
        raise HTTPException(status_code=401, detail="Sesi tidak valid atau telah berakhir. Silakan masuk ulang.")
    return user


# 3. Skema Request Body
class RegisterBody(BaseModel):
    name: str = Field(min_length=2, max_length=100)
    email: str = Field(min_length=5, max_length=180)
    password: str = Field(min_length=8, max_length=128)
    role: str = "Petani / Kebun"
    location: str = ""


class LoginBody(BaseModel):
    email: str
    password: str


class GoogleAuthBody(BaseModel):
    code: str


class ProfilePatchBody(BaseModel):
    name: Optional[str] = Field(default=None, min_length=2, max_length=100)
    role: Optional[str] = None
    location: Optional[str] = None


# 4. Endpoint Autentikasi & Profil
@app.post("/auth/register")
def auth_register(body: RegisterBody):
    email = body.email.strip().lower()
    if "@" not in email or "." not in email.split("@")[-1]:
        raise HTTPException(status_code=400, detail="Format email tidak valid.")

    existing = conn.execute("SELECT user_id FROM users WHERE email = ?", (email,)).fetchone()
    if existing:
        raise HTTPException(status_code=409, detail="Email sudah terdaftar. Silakan masuk.")

    pw_hash, pw_salt = _hash_password(body.password)
    cur = conn.execute(
        "INSERT INTO users (email, name, password_hash, password_salt, auth_provider, role, location) "
        "VALUES (?, ?, ?, ?, 'email', ?, ?)",
        (email, body.name.strip(), pw_hash, pw_salt, body.role.strip(), body.location.strip()),
    )
    conn.commit()
    user = _get_user_by_id(cur.lastrowid)
    return {"access_token": _create_jwt(user["user_id"], user["email"]), "token_type": "bearer", "user": user}


@app.post("/auth/login")
def auth_login(body: LoginBody):
    email = body.email.strip().lower()
    row = conn.execute(
        "SELECT user_id, password_hash, password_salt, auth_provider FROM users WHERE email = ?",
        (email,),
    ).fetchone()
    if not row:
        raise HTTPException(status_code=401, detail="Email atau kata sandi salah.")

    user_id, pw_hash, pw_salt, provider = row
    if not pw_hash:
        raise HTTPException(
            status_code=400,
            detail=f"Akun ini terdaftar melalui {provider}. Gunakan tombol Masuk dengan Google.",
        )
    if not _verify_password(body.password, pw_hash, pw_salt):
        raise HTTPException(status_code=401, detail="Email atau kata sandi salah.")

    user = _get_user_by_id(user_id)
    return {"access_token": _create_jwt(user["user_id"], user["email"]), "token_type": "bearer", "user": user}


@app.post("/auth/google")
def auth_google(body: GoogleAuthBody):
    if not GOOGLE_CLIENT_ID or not GOOGLE_CLIENT_SECRET:
        raise HTTPException(
            status_code=500,
            detail="GOOGLE_CLIENT_ID atau GOOGLE_CLIENT_SECRET belum diset di Colab Secrets.",
        )

    # Tukar authorization code dengan token menggunakan Client Secret di sisi server
    form_data = urllib.parse.urlencode(
        {
            "code": body.code,
            "client_id": GOOGLE_CLIENT_ID,
            "client_secret": GOOGLE_CLIENT_SECRET,
            "redirect_uri": "postmessage",
            "grant_type": "authorization_code",
        }
    ).encode("utf-8")

    req = urllib.request.Request(
        "https://oauth2.googleapis.com/token",
        data=form_data,
        headers={"Content-Type": "application/x-www-form-urlencoded"},
        method="POST",
    )
    try:
        with urllib.request.urlopen(req, timeout=12) as resp:
            token_resp = json.loads(resp.read().decode("utf-8"))
    except urllib.error.HTTPError as e:
        err_body = e.read().decode("utf-8", errors="ignore")
        raise HTTPException(status_code=401, detail=f"Gagal menukar kode OAuth Google: {err_body}")

    raw_id_token = token_resp.get("id_token")
    if not raw_id_token:
        raise HTTPException(status_code=401, detail="Google tidak mengembalikan id_token.")

    try:
        id_info = google_id_token.verify_oauth2_token(
            raw_id_token, google_requests.Request(), GOOGLE_CLIENT_ID
        )
    except Exception as e:
        raise HTTPException(status_code=401, detail=f"Verifikasi id_token Google gagal: {e}")

    if not id_info.get("email_verified"):
        raise HTTPException(status_code=403, detail="Email Google belum terverifikasi.")

    google_sub = id_info["sub"]
    email = id_info["email"].strip().lower()
    name = (id_info.get("name") or email.split("@")[0]).strip()
    avatar = id_info.get("picture")

    row = conn.execute(
        "SELECT user_id FROM users WHERE google_sub = ? OR email = ?",
        (google_sub, email),
    ).fetchone()

    if row:
        user_id = row[0]
        conn.execute(
            "UPDATE users SET google_sub = COALESCE(google_sub, ?), avatar_url = COALESCE(?, avatar_url) "
            "WHERE user_id = ?",
            (google_sub, avatar, user_id),
        )
        conn.commit()
    else:
        cur = conn.execute(
            "INSERT INTO users (email, name, avatar_url, auth_provider, google_sub) "
            "VALUES (?, ?, ?, 'google', ?)",
            (email, name, avatar, google_sub),
        )
        conn.commit()
        user_id = cur.lastrowid

    user = _get_user_by_id(user_id)
    return {"access_token": _create_jwt(user["user_id"], user["email"]), "token_type": "bearer", "user": user}


@app.get("/auth/me")
def auth_me(user: dict = Depends(require_user)):
    return {"user": user}


@app.patch("/auth/me")
def auth_update_me(body: ProfilePatchBody, user: dict = Depends(require_user)):
    new_name = body.name.strip() if body.name else user["name"]
    new_role = body.role.strip() if body.role is not None else user["role"]
    new_loc = body.location.strip() if body.location is not None else user["location"]
    conn.execute(
        "UPDATE users SET name = ?, role = ?, location = ? WHERE user_id = ?",
        (new_name, new_role, new_loc, user["user_id"]),
    )
    conn.commit()
    return {"user": _get_user_by_id(user["user_id"])}


# 5. Perbarui /predict dan /history agar menyimpan & memfilter per user_id
app.router.routes = [
    r for r in app.router.routes if getattr(r, "path", None) not in ("/predict", "/history")
]


@app.post("/predict")
async def predict_mangga_auth(
    file: UploadFile = File(...),
    user: Optional[dict] = Depends(get_optional_user),
):
    ext = os.path.splitext(file.filename or "upload.jpg")[1] or ".jpg"
    contents = await file.read()
    with tempfile.NamedTemporaryFile(suffix=ext, delete=False) as tmp:
        tmp.write(contents)
        tmp_path = tmp.name

    try:
        hasil = prediksi_citra_baru(tmp_path, simpan=True, tampilkan=False)
        inf_id = hasil.get("_inference_id")
        if user and inf_id:
            conn.execute(
                "UPDATE inference_results SET user_id = ? WHERE inference_id = ?",
                (user["user_id"], inf_id),
            )
            conn.commit()

        img_id = hasil.get("image_id")
        clean_b64 = None
        if img_id:
            row = conn.execute("SELECT final_path FROM images WHERE image_id = ?", (img_id,)).fetchone()
            if row and row[0] and os.path.exists(row[0]):
                with open(row[0], "rb") as f:
                    clean_b64 = "data:image/png;base64," + base64.b64encode(f.read()).decode("ascii")

        hasil["gambar_bersih_base64"] = clean_b64
        return {"status": "success", "data": hasil}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
    finally:
        if os.path.exists(tmp_path):
            os.remove(tmp_path)


@app.get("/history")
def riwayat_inferensi_auth(
    limit: int = 30,
    user: Optional[dict] = Depends(get_optional_user),
):
    if user:
        rows = conn.execute(
            "SELECT inference_id, image_id, predicted_label, confidence, grade, skor_mutu, perlu_cek_manual, alasan, created_at "
            "FROM inference_results WHERE user_id = ? ORDER BY inference_id DESC LIMIT ?",
            (user["user_id"], limit),
        ).fetchall()
    else:
        rows = conn.execute(
            "SELECT inference_id, image_id, predicted_label, confidence, grade, skor_mutu, perlu_cek_manual, alasan, created_at "
            "FROM inference_results WHERE user_id IS NULL ORDER BY inference_id DESC LIMIT ?",
            (limit,),
        ).fetchall()

    data = [
        {
            "inference_id": r[0],
            "image_id": r[1],
            "kelas": r[2],
            "keyakinan": round(float(r[3]), 4) if r[3] is not None else None,
            "grade": r[4],
            "skor_mutu": r[5],
            "perlu_cek_manual": bool(r[6]),
            "alasan": json.loads(r[7]) if r[7] else [],
            "created_at": r[8],
        }
        for r in rows
    ]
    return {"status": "success", "data": data}
