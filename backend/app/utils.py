from sqlalchemy.orm import Session
from .models import ActivityLog


def log_activity(
    db: Session,
    action: str,
    entity_type: str,
    entity_title: str,
    entity_id: str | None = None,
    user_id: str = "default",
) -> None:
    entry = ActivityLog(
        user_id=user_id,
        action=action,
        entity_type=entity_type,
        entity_id=entity_id,
        entity_title=entity_title,
    )
    db.add(entry)
    db.commit()


def apply_updates(instance, data: dict) -> None:
    for key, value in data.items():
        if value is not None:
            setattr(instance, key, value)
