from sqlalchemy import text
from sqlalchemy.engine import Engine
from sqlalchemy.orm import Session

from .models import ProfileSettings, User

USER_SCOPED_TABLES = [
    "profile_settings",
    "vault_folders",
    "vault_files",
    "certificates",
    "projects",
    "resumes",
    "skills",
    "resources",
    "notes",
    "snippets",
    "learning_paths",
    "learning_topics",
    "daily_focus_items",
    "job_applications",
    "interview_questions",
    "timeline_events",
    "activity_logs",
]


def run_schema_migrations(engine: Engine) -> None:
    """Safely add user_id to existing single-user SQLite tables without losing data."""
    with engine.begin() as conn:
        for table in USER_SCOPED_TABLES:
            cols = conn.execute(text(f"PRAGMA table_info({table})")).fetchall()
            if not cols:
                continue
            col_names = {c[1] for c in cols}
            if "user_id" not in col_names:
                conn.execute(
                    text(f"ALTER TABLE {table} ADD COLUMN user_id TEXT NOT NULL DEFAULT 'default'")
                )
                conn.execute(
                    text(f"CREATE INDEX IF NOT EXISTS ix_{table}_user_id ON {table}(user_id)")
                )


def ensure_default_user_migration(db: Session) -> None:
    """Ensure existing 'default' profile is linked to a User record."""
    default_user = db.query(User).filter(User.id == "default").first()
    default_profile = db.query(ProfileSettings).filter(ProfileSettings.id == "default").first()

    if default_profile and not default_user:
        user = User(
            id="default",
            username="shivang",
            display_name=default_profile.name or "Shivang",
            password_hash="",
            role="owner",
        )
        db.add(user)
        db.commit()
