import json
from datetime import datetime, timezone
from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile
from fastapi.responses import FileResponse, JSONResponse
from sqlalchemy import desc
from sqlalchemy.orm import Session

from ..auth import get_current_user
from ..config import settings
from ..database import get_db
from ..models import User, VaultFile, VaultFolder
from ..schemas import VaultFileOut, VaultFileUpdate, VaultFolderCreate, VaultFolderOut
from ..services.backup_service import (
    build_json_export,
    create_full_backup,
    list_backups,
    restore_full_backup,
)
from ..services.vault_service import (
    delete_vault_file_disk,
    get_vault_file_path,
    save_upload_to_vault,
)
from ..utils import apply_updates, log_activity

router = APIRouter(prefix="/api", tags=["vault-backup"])


def _require_owner(user: User) -> None:
    if user.role != "owner":
        raise HTTPException(status_code=403, detail="Full instance backup/restore is restricted to workspace owner")


# --- Vault Folders ---
@router.get("/vault/folders", response_model=list[VaultFolderOut])
def list_folders(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return (
        db.query(VaultFolder)
        .filter(VaultFolder.user_id == current_user.id)
        .order_by(VaultFolder.name)
        .all()
    )


@router.post("/vault/folders", response_model=VaultFolderOut)
def create_folder(
    payload: VaultFolderCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    folder = VaultFolder(user_id=current_user.id, **payload.model_dump())
    db.add(folder)
    db.commit()
    db.refresh(folder)
    return folder


@router.delete("/vault/folders/{folder_id}")
def delete_folder(
    folder_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    folder = (
        db.query(VaultFolder)
        .filter(VaultFolder.id == folder_id, VaultFolder.user_id == current_user.id)
        .first()
    )
    if not folder:
        raise HTTPException(status_code=404, detail="Folder not found")
    db.delete(folder)
    db.commit()
    return {"deleted": True}


# --- Vault Files ---
@router.get("/vault/files", response_model=list[VaultFileOut])
def list_files(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return (
        db.query(VaultFile)
        .filter(VaultFile.user_id == current_user.id)
        .order_by(desc(VaultFile.created_at))
        .all()
    )


@router.post("/vault/upload", response_model=VaultFileOut)
async def upload_file(
    file: UploadFile = File(...),
    category: str = Form("Miscellaneous"),
    folder_id: str | None = Form(None),
    tags: str = Form("[]"),
    description: str = Form(""),
    deduplicate: bool = Form(True),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    try:
        parsed_tags = json.loads(tags) if tags else []
        if not isinstance(parsed_tags, list):
            parsed_tags = []
    except json.JSONDecodeError:
        parsed_tags = [t.strip() for t in tags.split(",") if t.strip()]

    record = await save_upload_to_vault(
        db=db,
        upload=file,
        user_id=current_user.id,
        category=category,
        folder_id=folder_id or None,
        tags=parsed_tags,
        description=description,
        deduplicate=deduplicate,
    )
    log_activity(db, "uploaded", "file", record.original_name, record.id, user_id=current_user.id)
    return record


@router.put("/vault/files/{file_id}", response_model=VaultFileOut)
def update_vault_file(
    file_id: str,
    payload: VaultFileUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    record = (
        db.query(VaultFile)
        .filter(VaultFile.id == file_id, VaultFile.user_id == current_user.id)
        .first()
    )
    if not record:
        raise HTTPException(status_code=404, detail="File not found")
    apply_updates(record, payload.model_dump(exclude_unset=True))
    db.commit()
    db.refresh(record)
    return record


@router.delete("/vault/files/{file_id}")
def delete_vault_file(
    file_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    record = (
        db.query(VaultFile)
        .filter(VaultFile.id == file_id, VaultFile.user_id == current_user.id)
        .first()
    )
    if not record:
        raise HTTPException(status_code=404, detail="File not found")
    name = record.original_name
    delete_vault_file_disk(record)
    db.delete(record)
    db.commit()
    log_activity(db, "deleted", "file", name, file_id, user_id=current_user.id)
    return {"deleted": True}


@router.get("/vault/files/{file_id}/preview")
def preview_vault_file(
    file_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    record = (
        db.query(VaultFile)
        .filter(VaultFile.id == file_id, VaultFile.user_id == current_user.id)
        .first()
    )
    if not record:
        raise HTTPException(status_code=404, detail="File not found")
    path = get_vault_file_path(record)
    if not path.exists():
        raise HTTPException(status_code=404, detail="Stored file missing from disk")
    record.last_opened_at = datetime.now(timezone.utc)
    db.commit()
    return FileResponse(
        path=path,
        media_type=record.mime_type,
        headers={"Content-Disposition": f'inline; filename="{record.original_name}"'},
    )


@router.get("/vault/files/{file_id}/download")
def download_vault_file(
    file_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    record = (
        db.query(VaultFile)
        .filter(VaultFile.id == file_id, VaultFile.user_id == current_user.id)
        .first()
    )
    if not record:
        raise HTTPException(status_code=404, detail="File not found")
    path = get_vault_file_path(record)
    if not path.exists():
        raise HTTPException(status_code=404, detail="Stored file missing from disk")
    record.last_opened_at = datetime.now(timezone.utc)
    db.commit()
    return FileResponse(
        path=path,
        media_type=record.mime_type,
        filename=record.original_name,
    )


# --- Backup & Restore ---
@router.get("/backup/export-json")
def export_json(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    payload = build_json_export(db, user_id=current_user.id)
    return JSONResponse(
        content=payload,
        headers={"Content-Disposition": f'attachment; filename="nexus_{current_user.username}_export.json"'},
    )


@router.get("/backup/list")
def get_backups(current_user: User = Depends(get_current_user)):
    if current_user.role != "owner":
        return []
    return list_backups()


@router.post("/backup/create")
def trigger_backup(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    _require_owner(current_user)
    return create_full_backup(db, user_id=current_user.id)


@router.get("/backup/download/{filename}")
def download_backup(filename: str, current_user: User = Depends(get_current_user)):
    _require_owner(current_user)
    safe = settings.backups_dir / filename
    if safe.parent != settings.backups_dir or not safe.exists():
        raise HTTPException(status_code=404, detail="Backup file not found")
    return FileResponse(path=safe, media_type="application/zip", filename=filename)


@router.post("/backup/restore")
async def restore_backup(
    file: UploadFile = File(...),
    current_user: User = Depends(get_current_user),
):
    _require_owner(current_user)
    content = await file.read()
    try:
        return restore_full_backup(content)
    except Exception as exc:
        raise HTTPException(status_code=400, detail=f"Restore failed: {exc}")
