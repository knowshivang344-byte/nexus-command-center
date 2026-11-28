from datetime import datetime
from typing import Any, Optional
from pydantic import BaseModel, ConfigDict, Field


class ORMModel(BaseModel):
    model_config = ConfigDict(from_attributes=True)


# --- Profile & Settings ---
class DashboardSectionConfig(BaseModel):
    id: str
    label: str
    visible: bool = True


class ProfileSettingsUpdate(BaseModel):
    name: Optional[str] = None
    tagline: Optional[str] = None
    photo_file_id: Optional[str] = None
    university: Optional[str] = None
    degree: Optional[str] = None
    specialization: Optional[str] = None
    current_semester: Optional[str] = None
    cgpa: Optional[str] = None
    career_interests: Optional[list[str]] = None
    github_url: Optional[str] = None
    linkedin_url: Optional[str] = None
    bio: Optional[str] = None
    theme: Optional[str] = None
    accent_color: Optional[str] = None
    sidebar_collapsed: Optional[bool] = None
    dashboard_layout: Optional[list[dict[str, Any]]] = None


class ProfileSettingsOut(ORMModel):
    id: str
    name: str
    tagline: str
    photo_file_id: Optional[str] = None
    university: str
    degree: str
    specialization: str
    current_semester: str
    cgpa: str
    career_interests: list[str] = Field(default_factory=list)
    github_url: str
    linkedin_url: str
    bio: str
    theme: str
    accent_color: str
    sidebar_collapsed: bool
    dashboard_layout: list[dict[str, Any]] = Field(default_factory=list)
    last_backup_at: Optional[datetime] = None
    last_backup_status: Optional[str] = None
    updated_at: Optional[datetime] = None


# --- Vault ---
class VaultFolderCreate(BaseModel):
    name: str
    parent_id: Optional[str] = None


class VaultFolderOut(ORMModel):
    id: str
    name: str
    parent_id: Optional[str] = None
    created_at: datetime


class VaultFileUpdate(BaseModel):
    original_name: Optional[str] = None
    folder_id: Optional[str] = None
    category: Optional[str] = None
    tags: Optional[list[str]] = None
    description: Optional[str] = None


class VaultFileOut(ORMModel):
    id: str
    filename: str
    original_name: str
    mime_type: str
    size_bytes: int
    storage_path: str
    sha256: Optional[str] = None
    folder_id: Optional[str] = None
    category: str
    tags: list[str] = Field(default_factory=list)
    description: str
    last_opened_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime


# --- Certificates ---
class CertificateCreate(BaseModel):
    name: str
    issuer: str
    category: str = "Cybersecurity"
    completion_date: Optional[str] = None
    expiration_date: Optional[str] = None
    credential_id: str = ""
    verification_url: str = ""
    file_id: Optional[str] = None
    description: str = ""
    skills_covered: list[str] = Field(default_factory=list)
    tags: list[str] = Field(default_factory=list)
    notes: str = ""
    is_favorite: bool = False


class CertificateUpdate(BaseModel):
    name: Optional[str] = None
    issuer: Optional[str] = None
    category: Optional[str] = None
    completion_date: Optional[str] = None
    expiration_date: Optional[str] = None
    credential_id: Optional[str] = None
    verification_url: Optional[str] = None
    file_id: Optional[str] = None
    description: Optional[str] = None
    skills_covered: Optional[list[str]] = None
    tags: Optional[list[str]] = None
    notes: Optional[str] = None
    is_favorite: Optional[bool] = None


class CertificateOut(ORMModel):
    id: str
    name: str
    issuer: str
    category: str
    completion_date: Optional[str] = None
    expiration_date: Optional[str] = None
    credential_id: str
    verification_url: str
    file_id: Optional[str] = None
    file: Optional[VaultFileOut] = None
    description: str
    skills_covered: list[str] = Field(default_factory=list)
    tags: list[str] = Field(default_factory=list)
    notes: str
    is_favorite: bool
    created_at: datetime
    updated_at: datetime


# --- Projects ---
class ProjectAttachmentCreate(BaseModel):
    file_id: str
    attachment_type: str = "document"
    caption: str = ""


class ProjectAttachmentOut(ORMModel):
    id: str
    project_id: str
    file_id: str
    attachment_type: str
    caption: str
    created_at: datetime
    file: Optional[VaultFileOut] = None


class ProjectCreate(BaseModel):
    name: str
    category: str = "Cybersecurity"
    short_description: str = ""
    detailed_description: str = ""
    problem_statement: str = ""
    proposed_solution: str = ""
    architecture: str = ""
    tech_stack: list[str] = Field(default_factory=list)
    key_features: list[str] = Field(default_factory=list)
    my_contribution: str = ""
    status: str = "Planning"
    start_date: Optional[str] = None
    completion_date: Optional[str] = None
    github_url: str = ""
    live_url: str = ""
    docs_url: str = ""
    is_featured: bool = False
    personal_notes: str = ""
    future_improvements: str = ""
    related_certificate_ids: list[str] = Field(default_factory=list)
    related_skill_ids: list[str] = Field(default_factory=list)


class ProjectUpdate(BaseModel):
    name: Optional[str] = None
    category: Optional[str] = None
    short_description: Optional[str] = None
    detailed_description: Optional[str] = None
    problem_statement: Optional[str] = None
    proposed_solution: Optional[str] = None
    architecture: Optional[str] = None
    tech_stack: Optional[list[str]] = None
    key_features: Optional[list[str]] = None
    my_contribution: Optional[str] = None
    status: Optional[str] = None
    start_date: Optional[str] = None
    completion_date: Optional[str] = None
    github_url: Optional[str] = None
    live_url: Optional[str] = None
    docs_url: Optional[str] = None
    is_featured: Optional[bool] = None
    personal_notes: Optional[str] = None
    future_improvements: Optional[str] = None
    related_certificate_ids: Optional[list[str]] = None
    related_skill_ids: Optional[list[str]] = None


class ProjectOut(ORMModel):
    id: str
    name: str
    category: str
    short_description: str
    detailed_description: str
    problem_statement: str
    proposed_solution: str
    architecture: str
    tech_stack: list[str] = Field(default_factory=list)
    key_features: list[str] = Field(default_factory=list)
    my_contribution: str
    status: str
    start_date: Optional[str] = None
    completion_date: Optional[str] = None
    github_url: str
    live_url: str
    docs_url: str
    is_featured: bool
    personal_notes: str
    future_improvements: str
    related_certificate_ids: list[str] = Field(default_factory=list)
    related_skill_ids: list[str] = Field(default_factory=list)
    attachments: list[ProjectAttachmentOut] = Field(default_factory=list)
    created_at: datetime
    updated_at: datetime


# --- Resumes ---
class ResumeCreate(BaseModel):
    title: str
    target_role: str = "Cybersecurity Analyst"
    version: str = "v1.0"
    upload_date: Optional[str] = None
    file_id: Optional[str] = None
    cover_letter_file_id: Optional[str] = None
    cover_letter_text: str = ""
    description: str = ""
    relevant_skills: list[str] = Field(default_factory=list)
    related_project_ids: list[str] = Field(default_factory=list)
    notes: str = ""
    tailored_jd: str = ""
    application_notes: str = ""
    status: str = "Draft"
    is_primary: bool = False
    parent_resume_id: Optional[str] = None
    structured_content: dict[str, Any] = Field(default_factory=dict)


class ResumeUpdate(BaseModel):
    title: Optional[str] = None
    target_role: Optional[str] = None
    version: Optional[str] = None
    upload_date: Optional[str] = None
    file_id: Optional[str] = None
    cover_letter_file_id: Optional[str] = None
    cover_letter_text: Optional[str] = None
    description: Optional[str] = None
    relevant_skills: Optional[list[str]] = None
    related_project_ids: Optional[list[str]] = None
    notes: Optional[str] = None
    tailored_jd: Optional[str] = None
    application_notes: Optional[str] = None
    status: Optional[str] = None
    is_primary: Optional[bool] = None
    parent_resume_id: Optional[str] = None
    structured_content: Optional[dict[str, Any]] = None


class ResumeOut(ORMModel):
    id: str
    title: str
    target_role: str
    version: str
    upload_date: Optional[str] = None
    file_id: Optional[str] = None
    file: Optional[VaultFileOut] = None
    cover_letter_file_id: Optional[str] = None
    cover_letter_file: Optional[VaultFileOut] = None
    cover_letter_text: str
    description: str
    relevant_skills: list[str] = Field(default_factory=list)
    related_project_ids: list[str] = Field(default_factory=list)
    notes: str
    tailored_jd: str
    application_notes: str
    status: str
    is_primary: bool
    parent_resume_id: Optional[str] = None
    structured_content: dict[str, Any] = Field(default_factory=dict)
    created_at: datetime
    updated_at: datetime


# --- Skills ---
class SkillCreate(BaseModel):
    name: str
    category: str = "Cybersecurity"
    proficiency: int = 20
    learning_status: str = "Learning"
    related_project_ids: list[str] = Field(default_factory=list)
    related_certificate_ids: list[str] = Field(default_factory=list)
    resource_ids: list[str] = Field(default_factory=list)
    notes: str = ""


class SkillUpdate(BaseModel):
    name: Optional[str] = None
    category: Optional[str] = None
    proficiency: Optional[int] = None
    learning_status: Optional[str] = None
    related_project_ids: Optional[list[str]] = None
    related_certificate_ids: Optional[list[str]] = None
    resource_ids: Optional[list[str]] = None
    notes: Optional[str] = None


class SkillOut(ORMModel):
    id: str
    name: str
    category: str
    proficiency: int
    learning_status: str
    related_project_ids: list[str] = Field(default_factory=list)
    related_certificate_ids: list[str] = Field(default_factory=list)
    resource_ids: list[str] = Field(default_factory=list)
    notes: str
    created_at: datetime
    updated_at: datetime


# --- Resources ---
class ResourceCreate(BaseModel):
    title: str
    url: str = ""
    description: str = ""
    category: str = "Cybersecurity"
    tags: list[str] = Field(default_factory=list)
    resource_type: str = "Websites"
    related_skill_id: Optional[str] = None
    related_project_id: Optional[str] = None
    notes: str = ""
    is_favorite: bool = False
    status: str = "To Learn"


class ResourceUpdate(BaseModel):
    title: Optional[str] = None
    url: Optional[str] = None
    description: Optional[str] = None
    category: Optional[str] = None
    tags: Optional[list[str]] = None
    resource_type: Optional[str] = None
    related_skill_id: Optional[str] = None
    related_project_id: Optional[str] = None
    notes: Optional[str] = None
    is_favorite: Optional[bool] = None
    status: Optional[str] = None


class ResourceOut(ORMModel):
    id: str
    title: str
    url: str
    description: str
    category: str
    tags: list[str] = Field(default_factory=list)
    resource_type: str
    related_skill_id: Optional[str] = None
    related_project_id: Optional[str] = None
    notes: str
    is_favorite: bool
    status: str
    last_opened_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime


# --- Notes ---
class NoteCreate(BaseModel):
    title: str
    content: str = ""
    category: str = "Cybersecurity Notes"
    tags: list[str] = Field(default_factory=list)
    is_pinned: bool = False
    is_favorite: bool = False
    related_project_id: Optional[str] = None
    related_skill_id: Optional[str] = None
    related_resource_id: Optional[str] = None
    related_note_ids: list[str] = Field(default_factory=list)


class NoteUpdate(BaseModel):
    title: Optional[str] = None
    content: Optional[str] = None
    category: Optional[str] = None
    tags: Optional[list[str]] = None
    is_pinned: Optional[bool] = None
    is_favorite: Optional[bool] = None
    related_project_id: Optional[str] = None
    related_skill_id: Optional[str] = None
    related_resource_id: Optional[str] = None
    related_note_ids: Optional[list[str]] = None


class NoteOut(ORMModel):
    id: str
    title: str
    content: str
    category: str
    tags: list[str] = Field(default_factory=list)
    is_pinned: bool
    is_favorite: bool
    related_project_id: Optional[str] = None
    related_skill_id: Optional[str] = None
    related_resource_id: Optional[str] = None
    related_note_ids: list[str] = Field(default_factory=list)
    created_at: datetime
    updated_at: datetime


# --- Snippets ---
class SnippetCreate(BaseModel):
    title: str
    language: str = "bash"
    category: str = "Nmap"
    code: str = ""
    description: str = ""
    tags: list[str] = Field(default_factory=list)
    is_favorite: bool = False


class SnippetUpdate(BaseModel):
    title: Optional[str] = None
    language: Optional[str] = None
    category: Optional[str] = None
    code: Optional[str] = None
    description: Optional[str] = None
    tags: Optional[list[str]] = None
    is_favorite: Optional[bool] = None


class SnippetOut(ORMModel):
    id: str
    title: str
    language: str
    category: str
    code: str
    description: str
    tags: list[str] = Field(default_factory=list)
    is_favorite: bool
    created_at: datetime
    updated_at: datetime


# --- Learning Tracker ---
class LearningTopicCreate(BaseModel):
    path_id: str
    parent_topic_id: Optional[str] = None
    title: str
    status: str = "Not Started"
    notes: str = ""
    target_date: Optional[str] = None
    resource_ids: list[str] = Field(default_factory=list)
    certificate_id: Optional[str] = None
    project_id: Optional[str] = None
    sort_order: int = 0


class LearningTopicUpdate(BaseModel):
    title: Optional[str] = None
    parent_topic_id: Optional[str] = None
    status: Optional[str] = None
    notes: Optional[str] = None
    target_date: Optional[str] = None
    completed_at: Optional[str] = None
    resource_ids: Optional[list[str]] = None
    certificate_id: Optional[str] = None
    project_id: Optional[str] = None
    sort_order: Optional[int] = None


class LearningTopicOut(ORMModel):
    id: str
    path_id: str
    parent_topic_id: Optional[str] = None
    title: str
    status: str
    notes: str
    target_date: Optional[str] = None
    completed_at: Optional[str] = None
    resource_ids: list[str] = Field(default_factory=list)
    certificate_id: Optional[str] = None
    project_id: Optional[str] = None
    sort_order: int
    created_at: datetime
    updated_at: datetime


class LearningPathCreate(BaseModel):
    title: str
    category: str = "Cybersecurity"
    description: str = ""
    target_date: Optional[str] = None


class LearningPathUpdate(BaseModel):
    title: Optional[str] = None
    category: Optional[str] = None
    description: Optional[str] = None
    target_date: Optional[str] = None


class LearningPathOut(ORMModel):
    id: str
    title: str
    category: str
    description: str
    target_date: Optional[str] = None
    topics: list[LearningTopicOut] = Field(default_factory=list)
    created_at: datetime
    updated_at: datetime


# --- Daily Focus ---
class DailyFocusCreate(BaseModel):
    title: str
    priority: str = "Medium"
    linked_type: Optional[str] = None
    linked_id: Optional[str] = None


class DailyFocusUpdate(BaseModel):
    title: Optional[str] = None
    is_done: Optional[bool] = None
    priority: Optional[str] = None


class DailyFocusOut(ORMModel):
    id: str
    title: str
    is_done: bool
    priority: str
    linked_type: Optional[str] = None
    linked_id: Optional[str] = None
    created_at: datetime


# --- Job Applications ---
class JobApplicationCreate(BaseModel):
    company: str
    job_title: str
    role_category: str = "Cybersecurity Analyst"
    job_description: str = ""
    application_url: str = ""
    date_applied: Optional[str] = None
    status: str = "Interested"
    required_skills: list[str] = Field(default_factory=list)
    resume_id: Optional[str] = None
    interview_date: Optional[str] = None
    notes: str = ""
    recruiter_name: str = ""
    recruiter_contact: str = ""


class JobApplicationUpdate(BaseModel):
    company: Optional[str] = None
    job_title: Optional[str] = None
    role_category: Optional[str] = None
    job_description: Optional[str] = None
    application_url: Optional[str] = None
    date_applied: Optional[str] = None
    status: Optional[str] = None
    required_skills: Optional[list[str]] = None
    resume_id: Optional[str] = None
    interview_date: Optional[str] = None
    notes: Optional[str] = None
    recruiter_name: Optional[str] = None
    recruiter_contact: Optional[str] = None


class JobApplicationOut(ORMModel):
    id: str
    company: str
    job_title: str
    role_category: str
    job_description: str
    application_url: str
    date_applied: Optional[str] = None
    status: str
    required_skills: list[str] = Field(default_factory=list)
    resume_id: Optional[str] = None
    interview_date: Optional[str] = None
    notes: str
    recruiter_name: str
    recruiter_contact: str
    created_at: datetime
    updated_at: datetime


# --- Interview Questions ---
class InterviewQuestionCreate(BaseModel):
    question: str
    answer: str = ""
    my_explanation: str = ""
    category: str = "Cybersecurity Fundamentals"
    difficulty: str = "Medium"
    status: str = "To Learn"
    is_bookmarked: bool = False
    tags: list[str] = Field(default_factory=list)


class InterviewQuestionUpdate(BaseModel):
    question: Optional[str] = None
    answer: Optional[str] = None
    my_explanation: Optional[str] = None
    category: Optional[str] = None
    difficulty: Optional[str] = None
    status: Optional[str] = None
    is_bookmarked: Optional[bool] = None
    tags: Optional[list[str]] = None


class InterviewQuestionOut(ORMModel):
    id: str
    question: str
    answer: str
    my_explanation: str
    category: str
    difficulty: str
    status: str
    is_bookmarked: bool
    tags: list[str] = Field(default_factory=list)
    created_at: datetime
    updated_at: datetime


# --- Timeline & Activity ---
class TimelineEventCreate(BaseModel):
    title: str
    event_type: str = "milestone"
    event_date: str
    description: str = ""
    entity_type: Optional[str] = None
    entity_id: Optional[str] = None


class TimelineEventOut(ORMModel):
    id: str
    title: str
    event_type: str
    event_date: str
    description: str
    entity_type: Optional[str] = None
    entity_id: Optional[str] = None
    created_at: datetime


class ActivityLogOut(ORMModel):
    id: str
    action: str
    entity_type: str
    entity_id: Optional[str] = None
    entity_title: str
    created_at: datetime
