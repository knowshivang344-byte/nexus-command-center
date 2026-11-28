import json
import shutil
import sqlite3
import tempfile
import zipfile
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Optional

from sqlalchemy.orm import Session

from ..config import settings
from ..database import engine
from ..models import (
    ActivityLog,
    Certificate,
    DailyFocusItem,
    InterviewQuestion,
    JobApplication,
    LearningPath,
    LearningTopic,
    Note,
    ProfileSettings,
    Project,
    ProjectAttachment,
    Resource,
    Resume,
    Skill,
    Snippet,
    TimelineEvent,
    VaultFile,
    VaultFolder,
)


def _serialize_row(obj: Any) -> dict[str, Any]:
    data: dict[str, Any] = {}
    for col in obj.__table__.columns:
        val = getattr(obj, col.name)
        if isinstance(val, datetime):
            val = val.isoformat()
        data[col.name] = val
    return data


def build_json_export(db: Session, user_id: Optional[str] = None) -> dict[str, Any]:
    models_map = [
        ("profile_settings", ProfileSettings),
        ("vault_folders", VaultFolder),
        ("vault_files", VaultFile),
        ("certificates", Certificate),
        ("projects", Project),
        ("resumes", Resume),
        ("skills", Skill),
        ("resources", Resource),
        ("notes", Note),
        ("snippets", Snippet),
        ("learning_paths", LearningPath),
        ("learning_topics", LearningTopic),
        ("daily_focus_items", DailyFocusItem),
        ("job_applications", JobApplication),
        ("interview_questions", InterviewQuestion),
        ("timeline_events", TimelineEvent),
        ("activity_logs", ActivityLog),
    ]
    payload: dict[str, Any] = {
        "exported_at": datetime.now(timezone.utc).isoformat(),
        "app": "NEXUS",
        "version": "2.0",
        "user_id": user_id or "all",
        "data": {},
    }
    for key, model in models_map:
        q = db.query(model)
        if user_id and hasattr(model, "user_id"):
            q = q.filter(model.user_id == user_id)
        payload["data"][key] = [_serialize_row(r) for r in q.all()]

    if user_id:
        project_ids = [p["id"] for p in payload["data"]["projects"]]
        atts = (
            db.query(ProjectAttachment)
            .filter(ProjectAttachment.project_id.in_(project_ids))
            .all()
            if project_ids
            else []
        )
    else:
        atts = db.query(ProjectAttachment).all()
    payload["data"]["project_attachments"] = [_serialize_row(a) for a in atts]
    return payload


def create_full_backup(db: Session, user_id: str = "default") -> dict[str, Any]:
    timestamp = datetime.now(timezone.utc).strftime("%Y%m%d_%H%M%S")
    backup_filename = f"nexus_backup_{timestamp}.zip"
    backup_path = settings.backups_dir / backup_filename

    export_data = build_json_export(db, user_id=None)

    with tempfile.TemporaryDirectory() as tmpdir:
        tmp_db = Path(tmpdir) / "nexus.db"
        src_conn = sqlite3.connect(settings.db_path)
        dst_conn = sqlite3.connect(tmp_db)
        with dst_conn:
            src_conn.backup(dst_conn)
        dst_conn.close()
        src_conn.close()

        with zipfile.ZipFile(backup_path, "w", zipfile.ZIP_DEFLATED) as zf:
            zf.write(tmp_db, arcname="nexus.db")
            zf.writestr("export.json", json.dumps(export_data, indent=2))
            if settings.vault_dir.exists():
                for file_path in settings.vault_dir.rglob("*"):
                    if file_path.is_file():
                        arc = Path("vault") / file_path.relative_to(settings.vault_dir)
                        zf.write(file_path, arcname=arc.as_posix())

    profile = db.query(ProfileSettings).filter(ProfileSettings.user_id == user_id).first()
    if profile:
        profile.last_backup_at = datetime.now(timezone.utc)
        profile.last_backup_status = f"Success ({backup_filename})"
        db.commit()

    return {
        "filename": backup_filename,
        "size_bytes": backup_path.stat().st_size,
        "created_at": datetime.now(timezone.utc).isoformat(),
        "path": str(backup_path),
    }


def list_backups() -> list[dict[str, Any]]:
    items = []
    if not settings.backups_dir.exists():
        return items
    for p in sorted(settings.backups_dir.glob("nexus_backup_*.zip"), reverse=True):
        stat = p.stat()
        items.append(
            {
                "filename": p.name,
                "size_bytes": stat.st_size,
                "created_at": datetime.fromtimestamp(stat.st_mtime, timezone.utc).isoformat(),
            }
        )
    return items


def restore_full_backup(zip_bytes: bytes) -> dict[str, Any]:
    with tempfile.TemporaryDirectory() as tmpdir:
        tmp_zip = Path(tmpdir) / "restore.zip"
        tmp_zip.write_bytes(zip_bytes)

        extract_dir = Path(tmpdir) / "extracted"
        extract_dir.mkdir(parents=True, exist_ok=True)
        with zipfile.ZipFile(tmp_zip, "r") as zf:
            for member in zf.namelist():
                if ".." in Path(member).parts:
                    raise ValueError("Unsafe path in backup archive")
            zf.extractall(extract_dir)

        restored_db = extract_dir / "nexus.db"
        if not restored_db.exists():
            raise ValueError("Backup archive does not contain nexus.db")

        engine.dispose()

        for suffix in ["", "-wal", "-shm"]:
            target = Path(f"{settings.db_path}{suffix}")
            if target.exists() and suffix:
                target.unlink(missing_ok=True)

        shutil.copy2(restored_db, settings.db_path)

        restored_vault = extract_dir / "vault"
        if restored_vault.exists():
            if settings.vault_dir.exists():
                shutil.rmtree(settings.vault_dir)
            shutil.copytree(restored_vault, settings.vault_dir)
        else:
            settings.vault_dir.mkdir(parents=True, exist_ok=True)

    return {"status": "restored", "restored_at": datetime.now(timezone.utc).isoformat()}
