#!/usr/bin/env python3
"""
Lightweight static + gallery API server for SJRT Richmond.
Serves static files and provides authenticated endpoints to add/remove gallery photos
stored in gallery-data.json and Galeria/uploads/.
"""

import base64
import hashlib
import hmac
import json
import os
import re
import secrets
import time
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlparse

BASE_DIR = Path(__file__).resolve().parent
DATA_FILE = BASE_DIR / "gallery-data.json"
CONTENT_FILE = BASE_DIR / "site-content.json"
UPLOADS_DIR = BASE_DIR / "Galeria" / "uploads"

ADMIN_USER = os.environ.get("SJRT_ADMIN_USER", "admin")
ADMIN_PASS = os.environ.get("SJRT_ADMIN_PASS", "sjrt2026")
ADMIN_PASS_HASH = hashlib.sha256(ADMIN_PASS.encode("utf-8")).hexdigest()

ALLOWED_EXTENSIONS = {".jpg", ".jpeg", ".png", ".webp", ".gif"}
MAX_UPLOAD_BYTES = 15 * 1024 * 1024  # 15 MB

# Active session tokens: token -> {"user": str, "expires": float}
SESSIONS: dict[str, dict] = {}
SESSION_TTL_SECONDS = 60 * 60 * 12  # 12 hours


def load_gallery_data() -> dict:
    if not DATA_FILE.exists():
        return {"photos": []}
    with DATA_FILE.open("r", encoding="utf-8") as f:
        data = json.load(f)
    if "photos" not in data or not isinstance(data["photos"], list):
        data = {"photos": []}
    return data


def save_gallery_data(data: dict) -> None:
    tmp_file = DATA_FILE.with_suffix(".json.tmp")
    with tmp_file.open("w", encoding="utf-8") as f:
        json.dump(data, f, indent=2, ensure_ascii=False)
    tmp_file.replace(DATA_FILE)


def load_site_content() -> dict:
    if CONTENT_FILE.exists():
        with CONTENT_FILE.open("r", encoding="utf-8") as f:
            data = json.load(f)
    else:
        data = load_gallery_data()
    data.setdefault("photos", [])
    data.setdefault("videos", [])
    data.setdefault("events", [])
    return data


def save_site_content(data: dict) -> None:
    tmp_file = CONTENT_FILE.with_suffix(".json.tmp")
    with tmp_file.open("w", encoding="utf-8") as f:
        json.dump(data, f, indent=2, ensure_ascii=False)
    tmp_file.replace(CONTENT_FILE)
    save_gallery_data({"photos": data.get("photos", [])})


def sort_photos_desc(photos: list[dict]) -> list[dict]:
    return sorted(
        photos,
        key=lambda p: (p.get("date", ""), int(p.get("createdAt", 0))),
        reverse=True,
    )


def sanitize_filename(name: str) -> str:
    stem = Path(name).stem
    ext = Path(name).suffix.lower()
    if ext not in ALLOWED_EXTENSIONS:
        ext = ".jpg"
    safe_stem = re.sub(r"[^a-zA-Z0-9_-]+", "-", stem).strip("-") or "photo"
    return f"{safe_stem[:50]}{ext}"


def get_session_user(headers) -> str | None:
    auth_header = headers.get("Authorization", "")
    if not auth_header.startswith("Bearer "):
        return None
    token = auth_header[7:].strip()
    session = SESSIONS.get(token)
    if not session:
        return None
    if session["expires"] < time.time():
        SESSIONS.pop(token, None)
        return None
    return session["user"]


class GalleryHandler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(BASE_DIR), **kwargs)

    def send_json(self, status: int, payload: dict) -> None:
        body = json.dumps(payload, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(body)

    def read_json_body(self) -> dict | None:
        try:
            length = int(self.headers.get("Content-Length", "0"))
        except ValueError:
            return None
        if length <= 0 or length > MAX_UPLOAD_BYTES + 2 * 1024 * 1024:
            return None
        raw = self.rfile.read(length)
        try:
            return json.loads(raw.decode("utf-8"))
        except Exception:
            return None

    def do_GET(self) -> None:
        parsed = urlparse(self.path)
        if parsed.path == "/api/content":
            content = load_site_content()
            content["photos"] = sort_photos_desc(content["photos"])
            self.send_json(200, content)
            return
        if parsed.path == "/api/gallery":
            content = load_site_content()
            self.send_json(200, {"photos": sort_photos_desc(content["photos"])})
            return
        if parsed.path == "/api/auth/status":
            user = get_session_user(self.headers)
            self.send_json(200, {"authenticated": user is not None, "user": user})
            return
        if parsed.path == "/":
            self.path = "/code.html"
        super().do_GET()

    def do_POST(self) -> None:
        parsed = urlparse(self.path)

        if parsed.path == "/api/login":
            body = self.read_json_body()
            if not body:
                self.send_json(400, {"error": "Invalid request body"})
                return
            username = str(body.get("username", "")).strip()
            password = str(body.get("password", ""))
            pass_hash = hashlib.sha256(password.encode("utf-8")).hexdigest()
            user_ok = hmac.compare_digest(username.lower(), ADMIN_USER.lower())
            pass_ok = hmac.compare_digest(pass_hash, ADMIN_PASS_HASH)
            if not (user_ok and pass_ok):
                self.send_json(401, {"error": "Invalid username or password"})
                return
            token = secrets.token_hex(32)
            SESSIONS[token] = {
                "user": ADMIN_USER,
                "expires": time.time() + SESSION_TTL_SECONDS,
            }
            self.send_json(200, {"token": token, "user": ADMIN_USER})
            return

        if parsed.path == "/api/logout":
            auth_header = self.headers.get("Authorization", "")
            if auth_header.startswith("Bearer "):
                SESSIONS.pop(auth_header[7:].strip(), None)
            self.send_json(200, {"ok": True})
            return

        if parsed.path == "/api/gallery/add":
            user = get_session_user(self.headers)
            if not user:
                self.send_json(401, {"error": "Authentication required"})
                return
            body = self.read_json_body()
            if not body:
                self.send_json(400, {"error": "Invalid request body"})
                return

            title = str(body.get("title", "")).strip() or "SJRT Performance"
            album = str(body.get("album", "")).strip() or "General"
            date_str = str(body.get("date", "")).strip()
            if not re.match(r"^\d{4}-\d{2}-\d{2}$", date_str):
                date_str = time.strftime("%Y-%m-%d")

            image_data = str(body.get("imageData", "")).strip()
            filename = str(body.get("filename", "photo.jpg")).strip()

            if not image_data.startswith("data:image/"):
                self.send_json(400, {"error": "A valid image file is required"})
                return

            try:
                header, b64_payload = image_data.split(",", 1)
                raw_bytes = base64.b64decode(b64_payload, validate=True)
            except Exception:
                self.send_json(400, {"error": "Invalid base64 image data"})
                return

            if len(raw_bytes) > MAX_UPLOAD_BYTES:
                self.send_json(400, {"error": "Image exceeds 15 MB limit"})
                return

            # Infer extension from mime type if filename lacks one
            mime_match = re.search(r"data:image/([a-zA-Z0-9+]+);", header)
            if mime_match and Path(filename).suffix.lower() not in ALLOWED_EXTENSIONS:
                ext_map = {"jpeg": ".jpg", "jpg": ".jpg", "png": ".png", "webp": ".webp", "gif": ".gif"}
                inferred_ext = ext_map.get(mime_match.group(1).lower(), ".jpg")
                filename = f"{Path(filename).stem}{inferred_ext}"

            UPLOADS_DIR.mkdir(parents=True, exist_ok=True)
            ts_ms = int(time.time() * 1000)
            safe_name = f"{ts_ms}-{sanitize_filename(filename)}"
            target_path = UPLOADS_DIR / safe_name
            target_path.write_bytes(raw_bytes)

            new_photo = {
                "id": f"photo-{ts_ms}-{secrets.token_hex(3)}",
                "src": f"./Galeria/uploads/{safe_name}",
                "title": title,
                "album": album,
                "date": date_str,
                "createdAt": ts_ms,
            }

            content = load_site_content()
            content["photos"].append(new_photo)
            content["photos"] = sort_photos_desc(content["photos"])
            save_site_content(content)

            self.send_json(201, {"photo": new_photo, "photos": content["photos"], "content": content})
            return

        if parsed.path == "/api/gallery/delete":
            user = get_session_user(self.headers)
            if not user:
                self.send_json(401, {"error": "Authentication required"})
                return
            body = self.read_json_body()
            if not body or not body.get("id"):
                self.send_json(400, {"error": "Photo id is required"})
                return

            photo_id = str(body["id"])
            content = load_site_content()
            removed = None
            remaining = []
            for p in content["photos"]:
                if p.get("id") == photo_id and removed is None:
                    removed = p
                else:
                    remaining.append(p)

            if removed is None:
                self.send_json(404, {"error": "Photo not found"})
                return

            content["photos"] = sort_photos_desc(remaining)
            save_site_content(content)

            # Remove uploaded file from disk only if it lives in Galeria/uploads/
            src = str(removed.get("src", ""))
            if src.startswith("./Galeria/uploads/"):
                rel_name = Path(src).name
                candidate = (UPLOADS_DIR / rel_name).resolve()
                if candidate.parent == UPLOADS_DIR.resolve() and candidate.exists():
                    candidate.unlink()

            self.send_json(200, {"ok": True, "photos": content["photos"], "content": content})
            return

        if parsed.path == "/api/videos/add":
            user = get_session_user(self.headers)
            if not user:
                self.send_json(401, {"error": "Authentication required"})
                return
            body = self.read_json_body()
            if not body:
                self.send_json(400, {"error": "Invalid request body"})
                return
            title = str(body.get("title", "")).strip() or "Performance Video"
            src = str(body.get("src", "")).strip()
            if not src:
                self.send_json(400, {"error": "Video path or URL is required"})
                return
            content = load_site_content()
            new_vid = {"id": f"vid-{int(time.time()*1000)}-{secrets.token_hex(2)}", "src": src, "title": title}
            content["videos"].insert(0, new_vid)
            save_site_content(content)
            self.send_json(201, {"video": new_vid, "videos": content["videos"], "content": content})
            return

        if parsed.path == "/api/videos/delete":
            user = get_session_user(self.headers)
            if not user:
                self.send_json(401, {"error": "Authentication required"})
                return
            body = self.read_json_body()
            if not body or not body.get("id"):
                self.send_json(400, {"error": "Video id is required"})
                return
            vid_id = str(body["id"])
            content = load_site_content()
            content["videos"] = [v for v in content["videos"] if v.get("id") != vid_id]
            save_site_content(content)
            self.send_json(200, {"ok": True, "videos": content["videos"], "content": content})
            return

        if parsed.path == "/api/events/add":
            user = get_session_user(self.headers)
            if not user:
                self.send_json(401, {"error": "Authentication required"})
                return
            body = self.read_json_body()
            if not body:
                self.send_json(400, {"error": "Invalid request body"})
                return
            content = load_site_content()
            new_evt = {
                "id": f"evt-{int(time.time()*1000)}-{secrets.token_hex(2)}",
                "day": str(body.get("day", "01")).strip()[:4],
                "month": str(body.get("month", "JAN")).strip().upper()[:6],
                "category": str(body.get("category", "EVENT")).strip().upper(),
                "title": str(body.get("title", "SJRT Event")).strip(),
                "location": str(body.get("location", "Richmond, VA")).strip(),
                "time": str(body.get("time", "TBD")).strip(),
                "cta": str(body.get("cta", "REGISTER NOW")).strip().upper(),
            }
            content["events"].insert(0, new_evt)
            save_site_content(content)
            self.send_json(201, {"event": new_evt, "events": content["events"], "content": content})
            return

        if parsed.path == "/api/events/delete":
            user = get_session_user(self.headers)
            if not user:
                self.send_json(401, {"error": "Authentication required"})
                return
            body = self.read_json_body()
            if not body or not body.get("id"):
                self.send_json(400, {"error": "Event id is required"})
                return
            evt_id = str(body["id"])
            content = load_site_content()
            content["events"] = [e for e in content["events"] if e.get("id") != evt_id]
            save_site_content(content)
            self.send_json(200, {"ok": True, "events": content["events"], "content": content})
            return

        self.send_json(404, {"error": "Not found"})


def main() -> None:
    port = int(os.environ.get("PORT", "8080"))
    server = ThreadingHTTPServer(("0.0.0.0", port), GalleryHandler)
    print(f"SJRT Richmond server running at http://localhost:{port}/gallery.html")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        server.server_close()


if __name__ == "__main__":
    main()
