import re
from pathlib import Path

import httpx
from fastapi import HTTPException

from app.core.config import settings

# 사진 저장소. SUPABASE_URL·SUPABASE_SECRET_KEY가 있으면 Supabase Storage에 올리고(배포),
# 없으면 backend/uploads 아래에 저장해 /uploads 경로로 그대로 제공한다(로컬 개발)
UPLOAD_DIR = Path(__file__).resolve().parents[2] / "uploads"
UPLOAD_URL_PREFIX = "/uploads"

POSTS = "posts"
AVATARS = "avatars"

_TIMEOUT_SECONDS = 15
_CONTENT_TYPES = {"jpg": "image/jpeg", "png": "image/png", "webp": "image/webp"}
# 업로드할 때 붙이는 이름 (uuid4().hex + 확장자)
_NAME_RE = re.compile(r"[0-9a-f]{32}\.(jpg|png|webp)")


def _use_storage() -> bool:
    return bool(settings.SUPABASE_URL and settings.SUPABASE_SECRET_KEY)


def _storage_base() -> str:
    return f"{settings.SUPABASE_URL.rstrip('/')}/storage/v1/object"


def _public_prefix(folder: str) -> str:
    if _use_storage():
        return f"{_storage_base()}/public/{settings.SUPABASE_BUCKET}/{folder}/"
    return f"{UPLOAD_URL_PREFIX}/{folder}/"


def _headers() -> dict[str, str]:
    key = settings.SUPABASE_SECRET_KEY
    return {"apikey": key, "Authorization": f"Bearer {key}"}


def _name_of(folder: str, url: str | None) -> str | None:
    """이 저장소의 해당 폴더에 올린 사진 주소면 파일 이름을, 아니면 None을 돌려준다.
    (밖의 주소나 다른 폴더의 사진을 지우거나 내 사진인 척 붙이는 일을 막는다)"""
    prefix = _public_prefix(folder)
    if not url or not url.startswith(prefix):
        return None
    name = url[len(prefix):]
    return name if _NAME_RE.fullmatch(name) else None


def is_upload_url(folder: str, url: str) -> bool:
    return _name_of(folder, url) is not None


async def save_image(folder: str, name: str, data: bytes, extension: str) -> str:
    """사진을 저장하고 화면에서 쓸 주소를 돌려준다."""
    if _use_storage():
        async with httpx.AsyncClient(timeout=_TIMEOUT_SECONDS) as client:
            resp = await client.post(
                f"{_storage_base()}/{settings.SUPABASE_BUCKET}/{folder}/{name}",
                headers={**_headers(), "Content-Type": _CONTENT_TYPES[extension]},
                content=data,
            )
        if resp.status_code >= 400:
            raise HTTPException(status_code=502, detail="사진을 저장하지 못했습니다. 잠시 후 다시 시도해 주세요")
    else:
        directory = UPLOAD_DIR / folder
        directory.mkdir(parents=True, exist_ok=True)
        (directory / name).write_bytes(data)
    return _public_prefix(folder) + name


def image_exists(folder: str, url: str | None) -> bool:
    name = _name_of(folder, url)
    if not name:
        return False
    if _use_storage():
        resp = httpx.head(url, timeout=_TIMEOUT_SECONDS)
        return resp.status_code == 200
    return (UPLOAD_DIR / folder / name).is_file()


def delete_image(folder: str, url: str | None) -> None:
    """이 저장소의 사진이면 지운다. 실패해도 요청은 성공시킨다 (남는 파일은 정리 대상일 뿐)."""
    name = _name_of(folder, url)
    if not name:
        return
    if _use_storage():
        try:
            httpx.delete(f"{_storage_base()}/{settings.SUPABASE_BUCKET}/{folder}/{name}", headers=_headers(), timeout=_TIMEOUT_SECONDS)
        except httpx.HTTPError:
            pass
    else:
        (UPLOAD_DIR / folder / name).unlink(missing_ok=True)
