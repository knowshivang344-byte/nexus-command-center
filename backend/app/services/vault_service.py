import hashlib
import mimetypes
import re
import uuid
from datetime import datetime, timezone
from pathlib import Path
from typing import Optional
from fastapi import UploadFile
from sqlalchemy.orm import Session

from ..config import settings
from ..models import VaultFile


def sanitize_filename(name: str) -> str:
    base = Path(name).name
    cleaned = re.sub(r"[^A-Za-z0-9._-]", "_", base)
    return cleaned or "file"


async def save_upload_to_vault(
    db: Session,
    upload: UploadFile,
    user_id: str = "default",
    category: str = "Miscellaneous",
    folder_id: Optional[str] = None,
    tags: Optional[list[str]] = None,
    description: str = "",
    deduplicate: bool = True,
) -> VaultFile:
    content = await upload.read()
    sha256 = hashlib.sha256(content).hexdigest()

    if deduplicate:
        existing = (
            db.query(VaultFile)
            .filter(VaultFile.user_id == user_id, VaultFile.sha256 == sha256)
            .first()
        )
        if existing:
            full_path = settings.vault_dir / existing.storage_path
            if full_path.exists():
                return existing

    now = datetime.now(timezone.utc)
    sub_dir = settings.vault_dir / now.strftime("%Y-%m")
    sub_dir.mkdir(parents=True, exist_ok=True)

    original_name = upload.filename or "untitled"
    safe_name = sanitize_filename(original_name)
    unique_name = f"{uuid.uuid4().hex[:12]}_{safe_name}"
    target_path = sub_dir / unique_name
    target_path.write_bytes(content)

    mime_type = upload.content_type or mimetypes.guess_type(original_name)[0] or "application/octet-stream"
    rel_path = target_path.relative_to(settings.vault_dir).as_posix()

    record = VaultFile(
        user_id=user_id,
        filename=unique_name,
        original_name=original_name,
        mime_type=mime_type,
        size_bytes=len(content),
        storage_path=rel_path,
        sha256=sha256,
        folder_id=folder_id,
        category=category,
        tags=tags or [],
        description=description,
    )
    db.add(record)
    db.commit()
    db.refresh(record)
    return record


def get_vault_file_path(record: VaultFile) -> Path:
    return settings.vault_dir / record.storage_path


def delete_vault_file_disk(record: VaultFile) -> None:
    path = get_vault_file_path(record)
    if path.exists() and path.is_file():
        path.unlink(missing_ok=True)
