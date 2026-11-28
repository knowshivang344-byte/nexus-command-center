import uuid
from datetime import datetime, timezone
from sqlalchemy import (
    Boolean,
    Column,
    DateTime,
    ForeignKey,
    Integer,
    JSON,
    String,
    Text,
)
from sqlalchemy.orm import relationship
from .database import Base


def generate_uuid() -> str:
    return str(uuid.uuid4())


def utcnow() -> datetime:
    return datetime.now(timezone.utc)


class User(Base):
    __tablename__ = "users"

    id = Column(String, primary_key=True, default=generate_uuid)
    username = Column(String, unique=True, nullable=False, index=True)
    display_name = Column(String, nullable=False)
    password_hash = Column(String, default="")
    role = Column(String, default="member")
    created_at = Column(DateTime, default=utcnow)


class ProfileSettings(Base):
    __tablename__ = "profile_settings"

    id = Column(String, primary_key=True, default=generate_uuid)
    user_id = Column(String, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, default="default", index=True)
    name = Column(String, default="User")
    tagline = Column(String, default="Personal Career, Security & Knowledge Hub")
    photo_file_id = Column(String, ForeignKey("vault_files.id", ondelete="SET NULL"), nullable=True)
    university = Column(String, default="")
    degree = Column(String, default="")
    specialization = Column(String, default="")
    current_semester = Column(String, default="")
    cgpa = Column(String, default="")
    career_interests = Column(JSON, default=list)
    github_url = Column(String, default="")
    linkedin_url = Column(String, default="")
    bio = Column(Text, default="")
    theme = Column(String, default="dark")
    accent_color = Column(String, default="indigo")
    sidebar_collapsed = Column(Boolean, default=False)
    dashboard_layout = Column(
        JSON,
        default=lambda: [
            {"id": "welcome", "label": "Welcome & Daily Focus", "visible": True},
            {"id": "stats", "label": "Workspace Metrics", "visible": True},
            {"id": "quick_actions", "label": "Quick Actions", "visible": True},
            {"id": "quick_access", "label": "Quick Access", "visible": True},
            {"id": "activity", "label": "Activity Timeline", "visible": True},
        ],
    )
    last_backup_at = Column(DateTime, nullable=True)
    last_backup_status = Column(String, nullable=True)
    updated_at = Column(DateTime, default=utcnow, onupdate=utcnow)


class VaultFolder(Base):
    __tablename__ = "vault_folders"

    id = Column(String, primary_key=True, default=generate_uuid)
    user_id = Column(String, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, default="default", index=True)
    name = Column(String, nullable=False)
    parent_id = Column(String, ForeignKey("vault_folders.id", ondelete="CASCADE"), nullable=True)
    created_at = Column(DateTime, default=utcnow)

    files = relationship("VaultFile", back_populates="folder")


class VaultFile(Base):
    __tablename__ = "vault_files"

    id = Column(String, primary_key=True, default=generate_uuid)
    user_id = Column(String, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, default="default", index=True)
    filename = Column(String, nullable=False)
    original_name = Column(String, nullable=False)
    mime_type = Column(String, default="application/octet-stream")
    size_bytes = Column(Integer, default=0)
    storage_path = Column(String, nullable=False)
    sha256 = Column(String, nullable=True, index=True)
    folder_id = Column(String, ForeignKey("vault_folders.id", ondelete="SET NULL"), nullable=True)
    category = Column(String, default="Miscellaneous")
    tags = Column(JSON, default=list)
    description = Column(Text, default="")
    last_opened_at = Column(DateTime, nullable=True)
    created_at = Column(DateTime, default=utcnow)
    updated_at = Column(DateTime, default=utcnow, onupdate=utcnow)

    folder = relationship("VaultFolder", back_populates="files")


class Certificate(Base):
    __tablename__ = "certificates"

    id = Column(String, primary_key=True, default=generate_uuid)
    user_id = Column(String, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, default="default", index=True)
    name = Column(String, nullable=False)
    issuer = Column(String, nullable=False)
    category = Column(String, default="Cybersecurity")
    completion_date = Column(String, nullable=True)
    expiration_date = Column(String, nullable=True)
    credential_id = Column(String, default="")
    verification_url = Column(String, default="")
    file_id = Column(String, ForeignKey("vault_files.id", ondelete="SET NULL"), nullable=True)
    description = Column(Text, default="")
    skills_covered = Column(JSON, default=list)
    tags = Column(JSON, default=list)
    notes = Column(Text, default="")
    is_favorite = Column(Boolean, default=False)
    created_at = Column(DateTime, default=utcnow)
    updated_at = Column(DateTime, default=utcnow, onupdate=utcnow)

    file = relationship("VaultFile", foreign_keys=[file_id])


class Project(Base):
    __tablename__ = "projects"

    id = Column(String, primary_key=True, default=generate_uuid)
    user_id = Column(String, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, default="default", index=True)
    name = Column(String, nullable=False)
    category = Column(String, default="Cybersecurity")
    short_description = Column(String, default="")
    detailed_description = Column(Text, default="")
    problem_statement = Column(Text, default="")
    proposed_solution = Column(Text, default="")
    architecture = Column(Text, default="")
    tech_stack = Column(JSON, default=list)
    key_features = Column(JSON, default=list)
    my_contribution = Column(Text, default="")
    status = Column(String, default="Planning")
    start_date = Column(String, nullable=True)
    completion_date = Column(String, nullable=True)
    github_url = Column(String, default="")
    live_url = Column(String, default="")
    docs_url = Column(String, default="")
    is_featured = Column(Boolean, default=False)
    personal_notes = Column(Text, default="")
    future_improvements = Column(Text, default="")
    related_certificate_ids = Column(JSON, default=list)
    related_skill_ids = Column(JSON, default=list)
    created_at = Column(DateTime, default=utcnow)
    updated_at = Column(DateTime, default=utcnow, onupdate=utcnow)

    attachments = relationship(
        "ProjectAttachment", back_populates="project", cascade="all, delete-orphan"
    )


class ProjectAttachment(Base):
    __tablename__ = "project_attachments"

    id = Column(String, primary_key=True, default=generate_uuid)
    project_id = Column(String, ForeignKey("projects.id", ondelete="CASCADE"), nullable=False)
    file_id = Column(String, ForeignKey("vault_files.id", ondelete="CASCADE"), nullable=False)
    attachment_type = Column(String, default="document")
    caption = Column(String, default="")
    created_at = Column(DateTime, default=utcnow)

    project = relationship("Project", back_populates="attachments")
    file = relationship("VaultFile")


class Resume(Base):
    __tablename__ = "resumes"

    id = Column(String, primary_key=True, default=generate_uuid)
    user_id = Column(String, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, default="default", index=True)
    title = Column(String, nullable=False)
    target_role = Column(String, default="Cybersecurity Analyst")
    version = Column(String, default="v1.0")
    upload_date = Column(String, nullable=True)
    file_id = Column(String, ForeignKey("vault_files.id", ondelete="SET NULL"), nullable=True)
    cover_letter_file_id = Column(String, ForeignKey("vault_files.id", ondelete="SET NULL"), nullable=True)
    cover_letter_text = Column(Text, default="")
    description = Column(Text, default="")
    relevant_skills = Column(JSON, default=list)
    related_project_ids = Column(JSON, default=list)
    notes = Column(Text, default="")
    tailored_jd = Column(Text, default="")
    application_notes = Column(Text, default="")
    status = Column(String, default="Draft")
    is_primary = Column(Boolean, default=False)
    parent_resume_id = Column(String, nullable=True)
    structured_content = Column(JSON, default=dict)
    created_at = Column(DateTime, default=utcnow)
    updated_at = Column(DateTime, default=utcnow, onupdate=utcnow)

    file = relationship("VaultFile", foreign_keys=[file_id])
    cover_letter_file = relationship("VaultFile", foreign_keys=[cover_letter_file_id])


class Skill(Base):
    __tablename__ = "skills"

    id = Column(String, primary_key=True, default=generate_uuid)
    user_id = Column(String, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, default="default", index=True)
    name = Column(String, nullable=False)
    category = Column(String, default="Cybersecurity")
    proficiency = Column(Integer, default=20)
    learning_status = Column(String, default="Learning")
    related_project_ids = Column(JSON, default=list)
    related_certificate_ids = Column(JSON, default=list)
    resource_ids = Column(JSON, default=list)
    notes = Column(Text, default="")
    created_at = Column(DateTime, default=utcnow)
    updated_at = Column(DateTime, default=utcnow, onupdate=utcnow)


class Resource(Base):
    __tablename__ = "resources"

    id = Column(String, primary_key=True, default=generate_uuid)
    user_id = Column(String, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, default="default", index=True)
    title = Column(String, nullable=False)
    url = Column(String, default="")
    description = Column(Text, default="")
    category = Column(String, default="Cybersecurity")
    tags = Column(JSON, default=list)
    resource_type = Column(String, default="Websites")
    related_skill_id = Column(String, ForeignKey("skills.id", ondelete="SET NULL"), nullable=True)
    related_project_id = Column(String, ForeignKey("projects.id", ondelete="SET NULL"), nullable=True)
    notes = Column(Text, default="")
    is_favorite = Column(Boolean, default=False)
    status = Column(String, default="To Learn")
    last_opened_at = Column(DateTime, nullable=True)
    created_at = Column(DateTime, default=utcnow)
    updated_at = Column(DateTime, default=utcnow, onupdate=utcnow)


class Note(Base):
    __tablename__ = "notes"

    id = Column(String, primary_key=True, default=generate_uuid)
    user_id = Column(String, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, default="default", index=True)
    title = Column(String, nullable=False)
    content = Column(Text, default="")
    category = Column(String, default="Cybersecurity Notes")
    tags = Column(JSON, default=list)
    is_pinned = Column(Boolean, default=False)
    is_favorite = Column(Boolean, default=False)
    related_project_id = Column(String, ForeignKey("projects.id", ondelete="SET NULL"), nullable=True)
    related_skill_id = Column(String, ForeignKey("skills.id", ondelete="SET NULL"), nullable=True)
    related_resource_id = Column(String, ForeignKey("resources.id", ondelete="SET NULL"), nullable=True)
    related_note_ids = Column(JSON, default=list)
    created_at = Column(DateTime, default=utcnow)
    updated_at = Column(DateTime, default=utcnow, onupdate=utcnow)


class Snippet(Base):
    __tablename__ = "snippets"

    id = Column(String, primary_key=True, default=generate_uuid)
    user_id = Column(String, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, default="default", index=True)
    title = Column(String, nullable=False)
    language = Column(String, default="bash")
    category = Column(String, default="Nmap")
    code = Column(Text, default="")
    description = Column(Text, default="")
    tags = Column(JSON, default=list)
    is_favorite = Column(Boolean, default=False)
    created_at = Column(DateTime, default=utcnow)
    updated_at = Column(DateTime, default=utcnow, onupdate=utcnow)


class LearningPath(Base):
    __tablename__ = "learning_paths"

    id = Column(String, primary_key=True, default=generate_uuid)
    user_id = Column(String, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, default="default", index=True)
    title = Column(String, nullable=False)
    category = Column(String, default="Cybersecurity")
    description = Column(Text, default="")
    target_date = Column(String, nullable=True)
    created_at = Column(DateTime, default=utcnow)
    updated_at = Column(DateTime, default=utcnow, onupdate=utcnow)

    topics = relationship(
        "LearningTopic",
        back_populates="path",
        cascade="all, delete-orphan",
        order_by="LearningTopic.sort_order",
    )


class LearningTopic(Base):
    __tablename__ = "learning_topics"

    id = Column(String, primary_key=True, default=generate_uuid)
    user_id = Column(String, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, default="default", index=True)
    path_id = Column(String, ForeignKey("learning_paths.id", ondelete="CASCADE"), nullable=False)
    parent_topic_id = Column(String, nullable=True)
    title = Column(String, nullable=False)
    status = Column(String, default="Not Started")
    notes = Column(Text, default="")
    target_date = Column(String, nullable=True)
    completed_at = Column(String, nullable=True)
    resource_ids = Column(JSON, default=list)
    certificate_id = Column(String, ForeignKey("certificates.id", ondelete="SET NULL"), nullable=True)
    project_id = Column(String, ForeignKey("projects.id", ondelete="SET NULL"), nullable=True)
    sort_order = Column(Integer, default=0)
    created_at = Column(DateTime, default=utcnow)
    updated_at = Column(DateTime, default=utcnow, onupdate=utcnow)

    path = relationship("LearningPath", back_populates="topics")


class DailyFocusItem(Base):
    __tablename__ = "daily_focus_items"

    id = Column(String, primary_key=True, default=generate_uuid)
    user_id = Column(String, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, default="default", index=True)
    title = Column(String, nullable=False)
    is_done = Column(Boolean, default=False)
    priority = Column(String, default="Medium")
    linked_type = Column(String, nullable=True)
    linked_id = Column(String, nullable=True)
    created_at = Column(DateTime, default=utcnow)


class JobApplication(Base):
    __tablename__ = "job_applications"

    id = Column(String, primary_key=True, default=generate_uuid)
    user_id = Column(String, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, default="default", index=True)
    company = Column(String, nullable=False)
    job_title = Column(String, nullable=False)
    role_category = Column(String, default="Cybersecurity Analyst")
    job_description = Column(Text, default="")
    application_url = Column(String, default="")
    date_applied = Column(String, nullable=True)
    status = Column(String, default="Interested")
    required_skills = Column(JSON, default=list)
    resume_id = Column(String, ForeignKey("resumes.id", ondelete="SET NULL"), nullable=True)
    interview_date = Column(String, nullable=True)
    notes = Column(Text, default="")
    recruiter_name = Column(String, default="")
    recruiter_contact = Column(String, default="")
    created_at = Column(DateTime, default=utcnow)
    updated_at = Column(DateTime, default=utcnow, onupdate=utcnow)


class InterviewQuestion(Base):
    __tablename__ = "interview_questions"

    id = Column(String, primary_key=True, default=generate_uuid)
    user_id = Column(String, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, default="default", index=True)
    question = Column(Text, nullable=False)
    answer = Column(Text, default="")
    my_explanation = Column(Text, default="")
    category = Column(String, default="Cybersecurity Fundamentals")
    difficulty = Column(String, default="Medium")
    status = Column(String, default="To Learn")
    is_bookmarked = Column(Boolean, default=False)
    tags = Column(JSON, default=list)
    created_at = Column(DateTime, default=utcnow)
    updated_at = Column(DateTime, default=utcnow, onupdate=utcnow)


class TimelineEvent(Base):
    __tablename__ = "timeline_events"

    id = Column(String, primary_key=True, default=generate_uuid)
    user_id = Column(String, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, default="default", index=True)
    title = Column(String, nullable=False)
    event_type = Column(String, default="milestone")
    event_date = Column(String, nullable=False)
    description = Column(Text, default="")
    entity_type = Column(String, nullable=True)
    entity_id = Column(String, nullable=True)
    created_at = Column(DateTime, default=utcnow)


class ActivityLog(Base):
    __tablename__ = "activity_logs"

    id = Column(String, primary_key=True, default=generate_uuid)
    user_id = Column(String, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, default="default", index=True)
    action = Column(String, nullable=False)
    entity_type = Column(String, nullable=False)
    entity_id = Column(String, nullable=True)
    entity_title = Column(String, nullable=False)
    created_at = Column(DateTime, default=utcnow)
