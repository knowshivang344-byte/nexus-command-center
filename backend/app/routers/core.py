from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import desc
from sqlalchemy.orm import Session

from ..auth import get_current_user
from ..database import get_db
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
    Resource,
    Resume,
    Skill,
    Snippet,
    TimelineEvent,
    User,
    VaultFile,
)
from ..schemas import (
    ActivityLogOut,
    DailyFocusCreate,
    DailyFocusOut,
    DailyFocusUpdate,
    ProfileSettingsOut,
    ProfileSettingsUpdate,
    TimelineEventCreate,
    TimelineEventOut,
)
from ..utils import apply_updates, log_activity

router = APIRouter(prefix="/api", tags=["core"])


@router.get("/health")
def health_check():
    return {"status": "ok", "app": "NEXUS"}


@router.get("/profile", response_model=ProfileSettingsOut)
def get_profile(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    profile = db.query(ProfileSettings).filter(ProfileSettings.user_id == current_user.id).first()
    if not profile:
        profile = ProfileSettings(
            id=current_user.id,
            user_id=current_user.id,
            name=current_user.display_name,
        )
        db.add(profile)
        db.commit()
        db.refresh(profile)
    return profile


@router.put("/profile", response_model=ProfileSettingsOut)
def update_profile(
    payload: ProfileSettingsUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    profile = db.query(ProfileSettings).filter(ProfileSettings.user_id == current_user.id).first()
    if not profile:
        raise HTTPException(status_code=404, detail="Profile not found")
    apply_updates(profile, payload.model_dump(exclude_unset=True))
    if payload.name:
        current_user.display_name = payload.name
    db.commit()
    db.refresh(profile)
    return profile


@router.get("/dashboard")
def get_dashboard(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    uid = current_user.id
    active_goals_count = (
        db.query(LearningTopic)
        .filter(LearningTopic.user_id == uid, LearningTopic.status != "Completed")
        .count()
    )
    stats = {
        "certificates": db.query(Certificate).filter(Certificate.user_id == uid).count(),
        "projects": db.query(Project).filter(Project.user_id == uid).count(),
        "skills": db.query(Skill).filter(Skill.user_id == uid).count(),
        "resumes": db.query(Resume).filter(Resume.user_id == uid).count(),
        "resources": db.query(Resource).filter(Resource.user_id == uid).count(),
        "active_learning_goals": active_goals_count,
    }
    recent_files = (
        db.query(VaultFile)
        .filter(VaultFile.user_id == uid)
        .order_by(desc(VaultFile.last_opened_at), desc(VaultFile.created_at))
        .limit(5)
        .all()
    )
    recent_projects = (
        db.query(Project).filter(Project.user_id == uid).order_by(desc(Project.updated_at)).limit(5).all()
    )
    recent_certificates = (
        db.query(Certificate).filter(Certificate.user_id == uid).order_by(desc(Certificate.created_at)).limit(5).all()
    )
    favorite_resources = (
        db.query(Resource)
        .filter(Resource.user_id == uid, Resource.is_favorite.is_(True))
        .order_by(desc(Resource.updated_at))
        .limit(6)
        .all()
    )
    pinned_notes = (
        db.query(Note)
        .filter(Note.user_id == uid, Note.is_pinned.is_(True))
        .order_by(desc(Note.updated_at))
        .limit(6)
        .all()
    )
    activities = (
        db.query(ActivityLog).filter(ActivityLog.user_id == uid).order_by(desc(ActivityLog.created_at)).limit(15).all()
    )
    daily_focus = (
        db.query(DailyFocusItem)
        .filter(DailyFocusItem.user_id == uid)
        .order_by(DailyFocusItem.is_done, desc(DailyFocusItem.created_at))
        .all()
    )
    return {
        "stats": stats,
        "recent_files": [
            {
                "id": f.id,
                "original_name": f.original_name,
                "category": f.category,
                "mime_type": f.mime_type,
                "size_bytes": f.size_bytes,
                "created_at": f.created_at,
            }
            for f in recent_files
        ],
        "recent_projects": [
            {
                "id": p.id,
                "name": p.name,
                "category": p.category,
                "status": p.status,
                "updated_at": p.updated_at,
            }
            for p in recent_projects
        ],
        "recent_certificates": [
            {
                "id": c.id,
                "name": c.name,
                "issuer": c.issuer,
                "category": c.category,
                "completion_date": c.completion_date,
            }
            for c in recent_certificates
        ],
        "favorite_resources": [
            {
                "id": r.id,
                "title": r.title,
                "url": r.url,
                "resource_type": r.resource_type,
                "category": r.category,
            }
            for r in favorite_resources
        ],
        "pinned_notes": [
            {
                "id": n.id,
                "title": n.title,
                "category": n.category,
                "updated_at": n.updated_at,
            }
            for n in pinned_notes
        ],
        "activities": [ActivityLogOut.model_validate(a) for a in activities],
        "daily_focus": [DailyFocusOut.model_validate(d) for d in daily_focus],
    }


@router.get("/search")
def global_search(
    q: str = Query(..., min_length=1),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    uid = current_user.id
    term = q.strip().lower()
    if not term:
        return {"query": q, "results": {}}

    def matches(*fields) -> bool:
        return any(term in str(f or "").lower() for f in fields)

    projects = [
        {"id": p.id, "title": p.name, "subtitle": f"{p.category} · {p.status}", "section": "projects"}
        for p in db.query(Project).filter(Project.user_id == uid).all()
        if matches(p.name, p.short_description, p.category, " ".join(p.tech_stack or []))
    ][:10]

    certificates = [
        {"id": c.id, "title": c.name, "subtitle": f"{c.issuer} · {c.category}", "section": "certificates"}
        for c in db.query(Certificate).filter(Certificate.user_id == uid).all()
        if matches(c.name, c.issuer, c.category, c.description, " ".join(c.skills_covered or []))
    ][:10]

    resumes = [
        {"id": r.id, "title": r.title, "subtitle": f"{r.target_role} · {r.version}", "section": "resumes"}
        for r in db.query(Resume).filter(Resume.user_id == uid).all()
        if matches(r.title, r.target_role, r.description, r.notes)
    ][:10]

    skills = [
        {"id": s.id, "title": s.name, "subtitle": f"{s.category} · {s.proficiency}%", "section": "skills"}
        for s in db.query(Skill).filter(Skill.user_id == uid).all()
        if matches(s.name, s.category, s.notes)
    ][:10]

    notes = [
        {"id": n.id, "title": n.title, "subtitle": n.category, "section": "notes"}
        for n in db.query(Note).filter(Note.user_id == uid).all()
        if matches(n.title, n.content, n.category, " ".join(n.tags or []))
    ][:10]

    resources = [
        {"id": r.id, "title": r.title, "subtitle": f"{r.resource_type} · {r.category}", "section": "resources"}
        for r in db.query(Resource).filter(Resource.user_id == uid).all()
        if matches(r.title, r.url, r.description, r.category, " ".join(r.tags or []))
    ][:10]

    learning_paths = [
        {"id": lp.id, "title": lp.title, "subtitle": lp.category, "section": "learning"}
        for lp in db.query(LearningPath).filter(LearningPath.user_id == uid).all()
        if matches(lp.title, lp.description, lp.category)
    ][:10]

    interview_questions = [
        {"id": iq.id, "title": iq.question, "subtitle": f"{iq.category} · {iq.difficulty}", "section": "interview"}
        for iq in db.query(InterviewQuestion).filter(InterviewQuestion.user_id == uid).all()
        if matches(iq.question, iq.answer, iq.my_explanation, iq.category)
    ][:10]

    files = [
        {"id": f.id, "title": f.original_name, "subtitle": f"{f.category} · {f.mime_type}", "section": "vault"}
        for f in db.query(VaultFile).filter(VaultFile.user_id == uid).all()
        if matches(f.original_name, f.category, f.description, " ".join(f.tags or []))
    ][:10]

    jobs = [
        {"id": j.id, "title": f"{j.job_title} @ {j.company}", "subtitle": j.status, "section": "jobs"}
        for j in db.query(JobApplication).filter(JobApplication.user_id == uid).all()
        if matches(j.company, j.job_title, j.role_category, j.notes)
    ][:10]

    snippets = [
        {"id": sn.id, "title": sn.title, "subtitle": f"{sn.category} · {sn.language}", "section": "snippets"}
        for sn in db.query(Snippet).filter(Snippet.user_id == uid).all()
        if matches(sn.title, sn.code, sn.description, sn.category)
    ][:10]

    return {
        "query": q,
        "results": {
            "projects": projects,
            "certificates": certificates,
            "resumes": resumes,
            "skills": skills,
            "notes": notes,
            "resources": resources,
            "learning_paths": learning_paths,
            "interview_questions": interview_questions,
            "files": files,
            "jobs": jobs,
            "snippets": snippets,
        },
    }


@router.get("/daily-focus", response_model=list[DailyFocusOut])
def list_daily_focus(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return (
        db.query(DailyFocusItem)
        .filter(DailyFocusItem.user_id == current_user.id)
        .order_by(DailyFocusItem.is_done, desc(DailyFocusItem.created_at))
        .all()
    )


@router.post("/daily-focus", response_model=DailyFocusOut)
def create_daily_focus(
    payload: DailyFocusCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    item = DailyFocusItem(user_id=current_user.id, **payload.model_dump())
    db.add(item)
    db.commit()
    db.refresh(item)
    return item


@router.put("/daily-focus/{item_id}", response_model=DailyFocusOut)
def update_daily_focus(
    item_id: str,
    payload: DailyFocusUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    item = (
        db.query(DailyFocusItem)
        .filter(DailyFocusItem.id == item_id, DailyFocusItem.user_id == current_user.id)
        .first()
    )
    if not item:
        raise HTTPException(status_code=404, detail="Focus item not found")
    apply_updates(item, payload.model_dump(exclude_unset=True))
    db.commit()
    db.refresh(item)
    return item


@router.delete("/daily-focus/{item_id}")
def delete_daily_focus(
    item_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    item = (
        db.query(DailyFocusItem)
        .filter(DailyFocusItem.id == item_id, DailyFocusItem.user_id == current_user.id)
        .first()
    )
    if not item:
        raise HTTPException(status_code=404, detail="Focus item not found")
    db.delete(item)
    db.commit()
    return {"deleted": True}


@router.get("/timeline", response_model=list[TimelineEventOut])
def list_timeline(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return (
        db.query(TimelineEvent)
        .filter(TimelineEvent.user_id == current_user.id)
        .order_by(desc(TimelineEvent.event_date), desc(TimelineEvent.created_at))
        .all()
    )


@router.post("/timeline", response_model=TimelineEventOut)
def create_timeline_event(
    payload: TimelineEventCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    ev = TimelineEvent(user_id=current_user.id, **payload.model_dump())
    db.add(ev)
    db.commit()
    db.refresh(ev)
    log_activity(db, "added", "timeline", ev.title, ev.id, user_id=current_user.id)
    return ev


@router.delete("/timeline/{event_id}")
def delete_timeline_event(
    event_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    ev = (
        db.query(TimelineEvent)
        .filter(TimelineEvent.id == event_id, TimelineEvent.user_id == current_user.id)
        .first()
    )
    if not ev:
        raise HTTPException(status_code=404, detail="Timeline event not found")
    db.delete(ev)
    db.commit()
    return {"deleted": True}
