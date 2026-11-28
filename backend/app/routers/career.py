from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import desc
from sqlalchemy.orm import Session, joinedload

from ..auth import get_current_user
from ..database import get_db
from ..models import (
    Certificate,
    JobApplication,
    Project,
    ProjectAttachment,
    Resume,
    Skill,
    TimelineEvent,
    User,
)
from ..schemas import (
    CertificateCreate,
    CertificateOut,
    CertificateUpdate,
    JobApplicationCreate,
    JobApplicationOut,
    JobApplicationUpdate,
    ProjectAttachmentCreate,
    ProjectAttachmentOut,
    ProjectCreate,
    ProjectOut,
    ProjectUpdate,
    ResumeCreate,
    ResumeOut,
    ResumeUpdate,
    SkillCreate,
    SkillOut,
    SkillUpdate,
)
from ..utils import apply_updates, log_activity

router = APIRouter(prefix="/api", tags=["career"])


# --- Certificates ---
@router.get("/certificates", response_model=list[CertificateOut])
def list_certificates(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return (
        db.query(Certificate)
        .filter(Certificate.user_id == current_user.id)
        .options(joinedload(Certificate.file))
        .order_by(desc(Certificate.completion_date), desc(Certificate.created_at))
        .all()
    )


@router.post("/certificates", response_model=CertificateOut)
def create_certificate(
    payload: CertificateCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    cert = Certificate(user_id=current_user.id, **payload.model_dump())
    db.add(cert)
    db.commit()
    db.refresh(cert)
    log_activity(db, "added", "certificate", cert.name, cert.id, user_id=current_user.id)
    if cert.completion_date:
        db.add(
            TimelineEvent(
                user_id=current_user.id,
                title=f"Earned certificate: {cert.name}",
                event_type="certificate",
                event_date=cert.completion_date,
                description=f"Issued by {cert.issuer}",
                entity_type="certificate",
                entity_id=cert.id,
            )
        )
        db.commit()
    return db.query(Certificate).options(joinedload(Certificate.file)).filter(Certificate.id == cert.id).first()


@router.put("/certificates/{cert_id}", response_model=CertificateOut)
def update_certificate(
    cert_id: str,
    payload: CertificateUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    cert = (
        db.query(Certificate)
        .filter(Certificate.id == cert_id, Certificate.user_id == current_user.id)
        .first()
    )
    if not cert:
        raise HTTPException(status_code=404, detail="Certificate not found")
    apply_updates(cert, payload.model_dump(exclude_unset=True))
    db.commit()
    log_activity(db, "updated", "certificate", cert.name, cert.id, user_id=current_user.id)
    return db.query(Certificate).options(joinedload(Certificate.file)).filter(Certificate.id == cert.id).first()


@router.delete("/certificates/{cert_id}")
def delete_certificate(
    cert_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    cert = (
        db.query(Certificate)
        .filter(Certificate.id == cert_id, Certificate.user_id == current_user.id)
        .first()
    )
    if not cert:
        raise HTTPException(status_code=404, detail="Certificate not found")
    title = cert.name
    db.delete(cert)
    db.commit()
    log_activity(db, "deleted", "certificate", title, cert_id, user_id=current_user.id)
    return {"deleted": True}


# --- Projects ---
@router.get("/projects", response_model=list[ProjectOut])
def list_projects(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return (
        db.query(Project)
        .filter(Project.user_id == current_user.id)
        .options(joinedload(Project.attachments).joinedload(ProjectAttachment.file))
        .order_by(desc(Project.is_featured), desc(Project.updated_at))
        .all()
    )


@router.get("/projects/{project_id}", response_model=ProjectOut)
def get_project(
    project_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    project = (
        db.query(Project)
        .options(joinedload(Project.attachments).joinedload(ProjectAttachment.file))
        .filter(Project.id == project_id, Project.user_id == current_user.id)
        .first()
    )
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    return project


@router.post("/projects", response_model=ProjectOut)
def create_project(
    payload: ProjectCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    project = Project(user_id=current_user.id, **payload.model_dump())
    db.add(project)
    db.commit()
    db.refresh(project)
    log_activity(db, "created", "project", project.name, project.id, user_id=current_user.id)
    return get_project(project.id, current_user, db)


@router.put("/projects/{project_id}", response_model=ProjectOut)
def update_project(
    project_id: str,
    payload: ProjectUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    project = (
        db.query(Project)
        .filter(Project.id == project_id, Project.user_id == current_user.id)
        .first()
    )
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    apply_updates(project, payload.model_dump(exclude_unset=True))
    db.commit()
    log_activity(db, "updated", "project", project.name, project.id, user_id=current_user.id)
    return get_project(project.id, current_user, db)


@router.delete("/projects/{project_id}")
def delete_project(
    project_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    project = (
        db.query(Project)
        .filter(Project.id == project_id, Project.user_id == current_user.id)
        .first()
    )
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    title = project.name
    db.delete(project)
    db.commit()
    log_activity(db, "deleted", "project", title, project_id, user_id=current_user.id)
    return {"deleted": True}


@router.post("/projects/{project_id}/attachments", response_model=ProjectAttachmentOut)
def add_project_attachment(
    project_id: str,
    payload: ProjectAttachmentCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    project = (
        db.query(Project)
        .filter(Project.id == project_id, Project.user_id == current_user.id)
        .first()
    )
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    att = ProjectAttachment(project_id=project_id, **payload.model_dump())
    db.add(att)
    db.commit()
    db.refresh(att)
    log_activity(db, "attached file to", "project", project.name, project.id, user_id=current_user.id)
    return (
        db.query(ProjectAttachment)
        .options(joinedload(ProjectAttachment.file))
        .filter(ProjectAttachment.id == att.id)
        .first()
    )


@router.delete("/projects/{project_id}/attachments/{att_id}")
def remove_project_attachment(
    project_id: str,
    att_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    project = (
        db.query(Project)
        .filter(Project.id == project_id, Project.user_id == current_user.id)
        .first()
    )
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    att = (
        db.query(ProjectAttachment)
        .filter(ProjectAttachment.id == att_id, ProjectAttachment.project_id == project_id)
        .first()
    )
    if not att:
        raise HTTPException(status_code=404, detail="Attachment not found")
    db.delete(att)
    db.commit()
    return {"deleted": True}


# --- Resumes ---
@router.get("/resumes", response_model=list[ResumeOut])
def list_resumes(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return (
        db.query(Resume)
        .filter(Resume.user_id == current_user.id)
        .options(joinedload(Resume.file), joinedload(Resume.cover_letter_file))
        .order_by(desc(Resume.is_primary), desc(Resume.updated_at))
        .all()
    )


def _clear_other_primary(db: Session, user_id: str, target_role: str, exclude_id: str | None = None):
    q = db.query(Resume).filter(
        Resume.user_id == user_id,
        Resume.target_role == target_role,
        Resume.is_primary.is_(True),
    )
    if exclude_id:
        q = q.filter(Resume.id != exclude_id)
    for r in q.all():
        r.is_primary = False


@router.post("/resumes", response_model=ResumeOut)
def create_resume(
    payload: ResumeCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if payload.is_primary:
        _clear_other_primary(db, current_user.id, payload.target_role)
    resume = Resume(user_id=current_user.id, **payload.model_dump())
    db.add(resume)
    db.commit()
    db.refresh(resume)
    log_activity(db, "uploaded", "resume", f"{resume.title} ({resume.version})", resume.id, user_id=current_user.id)
    return (
        db.query(Resume)
        .options(joinedload(Resume.file), joinedload(Resume.cover_letter_file))
        .filter(Resume.id == resume.id)
        .first()
    )


@router.put("/resumes/{resume_id}", response_model=ResumeOut)
def update_resume(
    resume_id: str,
    payload: ResumeUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    resume = (
        db.query(Resume)
        .filter(Resume.id == resume_id, Resume.user_id == current_user.id)
        .first()
    )
    if not resume:
        raise HTTPException(status_code=404, detail="Resume not found")
    data = payload.model_dump(exclude_unset=True)
    if data.get("is_primary"):
        role = data.get("target_role", resume.target_role)
        _clear_other_primary(db, current_user.id, role, exclude_id=resume.id)
    apply_updates(resume, data)
    db.commit()
    log_activity(db, "updated", "resume", f"{resume.title} ({resume.version})", resume.id, user_id=current_user.id)
    return (
        db.query(Resume)
        .options(joinedload(Resume.file), joinedload(Resume.cover_letter_file))
        .filter(Resume.id == resume.id)
        .first()
    )


@router.post("/resumes/{resume_id}/new-version", response_model=ResumeOut)
def create_resume_version(
    resume_id: str,
    version: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    base = (
        db.query(Resume)
        .filter(Resume.id == resume_id, Resume.user_id == current_user.id)
        .first()
    )
    if not base:
        raise HTTPException(status_code=404, detail="Base resume not found")
    clone = Resume(
        user_id=current_user.id,
        title=base.title,
        target_role=base.target_role,
        version=version,
        file_id=base.file_id,
        cover_letter_file_id=base.cover_letter_file_id,
        cover_letter_text=base.cover_letter_text,
        description=base.description,
        relevant_skills=list(base.relevant_skills or []),
        related_project_ids=list(base.related_project_ids or []),
        notes=base.notes,
        tailored_jd=base.tailored_jd,
        application_notes=base.application_notes,
        status="Draft",
        is_primary=False,
        parent_resume_id=base.id,
        structured_content=dict(base.structured_content or {}),
    )
    db.add(clone)
    db.commit()
    db.refresh(clone)
    log_activity(db, "branched version", "resume", f"{clone.title} ({clone.version})", clone.id, user_id=current_user.id)
    return (
        db.query(Resume)
        .options(joinedload(Resume.file), joinedload(Resume.cover_letter_file))
        .filter(Resume.id == clone.id)
        .first()
    )


@router.delete("/resumes/{resume_id}")
def delete_resume(
    resume_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    resume = (
        db.query(Resume)
        .filter(Resume.id == resume_id, Resume.user_id == current_user.id)
        .first()
    )
    if not resume:
        raise HTTPException(status_code=404, detail="Resume not found")
    title = f"{resume.title} ({resume.version})"
    db.delete(resume)
    db.commit()
    log_activity(db, "deleted", "resume", title, resume_id, user_id=current_user.id)
    return {"deleted": True}


# --- Skills ---
@router.get("/skills", response_model=list[SkillOut])
def list_skills(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return (
        db.query(Skill)
        .filter(Skill.user_id == current_user.id)
        .order_by(Skill.category, desc(Skill.proficiency), Skill.name)
        .all()
    )


@router.post("/skills", response_model=SkillOut)
def create_skill(
    payload: SkillCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    skill = Skill(user_id=current_user.id, **payload.model_dump())
    db.add(skill)
    db.commit()
    db.refresh(skill)
    log_activity(db, "added", "skill", skill.name, skill.id, user_id=current_user.id)
    return skill


@router.put("/skills/{skill_id}", response_model=SkillOut)
def update_skill(
    skill_id: str,
    payload: SkillUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    skill = db.query(Skill).filter(Skill.id == skill_id, Skill.user_id == current_user.id).first()
    if not skill:
        raise HTTPException(status_code=404, detail="Skill not found")
    apply_updates(skill, payload.model_dump(exclude_unset=True))
    db.commit()
    db.refresh(skill)
    log_activity(db, "updated", "skill", skill.name, skill.id, user_id=current_user.id)
    return skill


@router.delete("/skills/{skill_id}")
def delete_skill(
    skill_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    skill = db.query(Skill).filter(Skill.id == skill_id, Skill.user_id == current_user.id).first()
    if not skill:
        raise HTTPException(status_code=404, detail="Skill not found")
    title = skill.name
    db.delete(skill)
    db.commit()
    log_activity(db, "deleted", "skill", title, skill_id, user_id=current_user.id)
    return {"deleted": True}


# --- Job Applications ---
@router.get("/jobs", response_model=list[JobApplicationOut])
def list_jobs(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return (
        db.query(JobApplication)
        .filter(JobApplication.user_id == current_user.id)
        .order_by(desc(JobApplication.updated_at))
        .all()
    )


@router.post("/jobs", response_model=JobApplicationOut)
def create_job(
    payload: JobApplicationCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    job = JobApplication(user_id=current_user.id, **payload.model_dump())
    db.add(job)
    db.commit()
    db.refresh(job)
    log_activity(db, "added", "job", f"{job.job_title} @ {job.company}", job.id, user_id=current_user.id)
    return job


@router.put("/jobs/{job_id}", response_model=JobApplicationOut)
def update_job(
    job_id: str,
    payload: JobApplicationUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    job = (
        db.query(JobApplication)
        .filter(JobApplication.id == job_id, JobApplication.user_id == current_user.id)
        .first()
    )
    if not job:
        raise HTTPException(status_code=404, detail="Job application not found")
    apply_updates(job, payload.model_dump(exclude_unset=True))
    db.commit()
    db.refresh(job)
    log_activity(db, "updated", "job", f"{job.job_title} @ {job.company}", job.id, user_id=current_user.id)
    return job


@router.delete("/jobs/{job_id}")
def delete_job(
    job_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    job = (
        db.query(JobApplication)
        .filter(JobApplication.id == job_id, JobApplication.user_id == current_user.id)
        .first()
    )
    if not job:
        raise HTTPException(status_code=404, detail="Job application not found")
    title = f"{job.job_title} @ {job.company}"
    db.delete(job)
    db.commit()
    log_activity(db, "deleted", "job", title, job_id, user_id=current_user.id)
    return {"deleted": True}
