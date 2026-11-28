from datetime import datetime, timezone
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import desc
from sqlalchemy.orm import Session, joinedload

from ..auth import get_current_user
from ..database import get_db
from ..models import (
    InterviewQuestion,
    LearningPath,
    LearningTopic,
    Note,
    Resource,
    Snippet,
    User,
)
from ..schemas import (
    InterviewQuestionCreate,
    InterviewQuestionOut,
    InterviewQuestionUpdate,
    LearningPathCreate,
    LearningPathOut,
    LearningPathUpdate,
    LearningTopicCreate,
    LearningTopicOut,
    LearningTopicUpdate,
    NoteCreate,
    NoteOut,
    NoteUpdate,
    ResourceCreate,
    ResourceOut,
    ResourceUpdate,
    SnippetCreate,
    SnippetOut,
    SnippetUpdate,
)
from ..utils import apply_updates, log_activity

router = APIRouter(prefix="/api", tags=["knowledge"])


# --- Resources ---
@router.get("/resources", response_model=list[ResourceOut])
def list_resources(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return (
        db.query(Resource)
        .filter(Resource.user_id == current_user.id)
        .order_by(desc(Resource.is_favorite), desc(Resource.created_at))
        .all()
    )


@router.post("/resources", response_model=ResourceOut)
def create_resource(
    payload: ResourceCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    res = Resource(user_id=current_user.id, **payload.model_dump())
    db.add(res)
    db.commit()
    db.refresh(res)
    log_activity(db, "bookmarked", "resource", res.title, res.id, user_id=current_user.id)
    return res


@router.put("/resources/{res_id}", response_model=ResourceOut)
def update_resource(
    res_id: str,
    payload: ResourceUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    res = db.query(Resource).filter(Resource.id == res_id, Resource.user_id == current_user.id).first()
    if not res:
        raise HTTPException(status_code=404, detail="Resource not found")
    apply_updates(res, payload.model_dump(exclude_unset=True))
    db.commit()
    db.refresh(res)
    return res


@router.post("/resources/{res_id}/open", response_model=ResourceOut)
def mark_resource_opened(
    res_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    res = db.query(Resource).filter(Resource.id == res_id, Resource.user_id == current_user.id).first()
    if not res:
        raise HTTPException(status_code=404, detail="Resource not found")
    res.last_opened_at = datetime.now(timezone.utc)
    db.commit()
    db.refresh(res)
    return res


@router.delete("/resources/{res_id}")
def delete_resource(
    res_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    res = db.query(Resource).filter(Resource.id == res_id, Resource.user_id == current_user.id).first()
    if not res:
        raise HTTPException(status_code=404, detail="Resource not found")
    db.delete(res)
    db.commit()
    return {"deleted": True}


# --- Notes ---
@router.get("/notes", response_model=list[NoteOut])
def list_notes(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return (
        db.query(Note)
        .filter(Note.user_id == current_user.id)
        .order_by(desc(Note.is_pinned), desc(Note.updated_at))
        .all()
    )


@router.post("/notes", response_model=NoteOut)
def create_note(
    payload: NoteCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    note = Note(user_id=current_user.id, **payload.model_dump())
    db.add(note)
    db.commit()
    db.refresh(note)
    log_activity(db, "created", "note", note.title, note.id, user_id=current_user.id)
    return note


@router.put("/notes/{note_id}", response_model=NoteOut)
def update_note(
    note_id: str,
    payload: NoteUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    note = db.query(Note).filter(Note.id == note_id, Note.user_id == current_user.id).first()
    if not note:
        raise HTTPException(status_code=404, detail="Note not found")
    apply_updates(note, payload.model_dump(exclude_unset=True))
    db.commit()
    db.refresh(note)
    return note


@router.delete("/notes/{note_id}")
def delete_note(
    note_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    note = db.query(Note).filter(Note.id == note_id, Note.user_id == current_user.id).first()
    if not note:
        raise HTTPException(status_code=404, detail="Note not found")
    db.delete(note)
    db.commit()
    return {"deleted": True}


# --- Technical Snippets ---
@router.get("/snippets", response_model=list[SnippetOut])
def list_snippets(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return (
        db.query(Snippet)
        .filter(Snippet.user_id == current_user.id)
        .order_by(desc(Snippet.is_favorite), desc(Snippet.updated_at))
        .all()
    )


@router.post("/snippets", response_model=SnippetOut)
def create_snippet(
    payload: SnippetCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    sn = Snippet(user_id=current_user.id, **payload.model_dump())
    db.add(sn)
    db.commit()
    db.refresh(sn)
    log_activity(db, "saved", "snippet", sn.title, sn.id, user_id=current_user.id)
    return sn


@router.put("/snippets/{snippet_id}", response_model=SnippetOut)
def update_snippet(
    snippet_id: str,
    payload: SnippetUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    sn = db.query(Snippet).filter(Snippet.id == snippet_id, Snippet.user_id == current_user.id).first()
    if not sn:
        raise HTTPException(status_code=404, detail="Snippet not found")
    apply_updates(sn, payload.model_dump(exclude_unset=True))
    db.commit()
    db.refresh(sn)
    return sn


@router.delete("/snippets/{snippet_id}")
def delete_snippet(
    snippet_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    sn = db.query(Snippet).filter(Snippet.id == snippet_id, Snippet.user_id == current_user.id).first()
    if not sn:
        raise HTTPException(status_code=404, detail="Snippet not found")
    db.delete(sn)
    db.commit()
    return {"deleted": True}


# --- Learning Paths & Topics ---
@router.get("/learning-paths", response_model=list[LearningPathOut])
def list_learning_paths(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return (
        db.query(LearningPath)
        .filter(LearningPath.user_id == current_user.id)
        .options(joinedload(LearningPath.topics))
        .order_by(LearningPath.title)
        .all()
    )


@router.post("/learning-paths", response_model=LearningPathOut)
def create_learning_path(
    payload: LearningPathCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    lp = LearningPath(user_id=current_user.id, **payload.model_dump())
    db.add(lp)
    db.commit()
    db.refresh(lp)
    log_activity(db, "created", "learning path", lp.title, lp.id, user_id=current_user.id)
    return db.query(LearningPath).options(joinedload(LearningPath.topics)).filter(LearningPath.id == lp.id).first()


@router.put("/learning-paths/{path_id}", response_model=LearningPathOut)
def update_learning_path(
    path_id: str,
    payload: LearningPathUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    lp = (
        db.query(LearningPath)
        .filter(LearningPath.id == path_id, LearningPath.user_id == current_user.id)
        .first()
    )
    if not lp:
        raise HTTPException(status_code=404, detail="Learning path not found")
    apply_updates(lp, payload.model_dump(exclude_unset=True))
    db.commit()
    return db.query(LearningPath).options(joinedload(LearningPath.topics)).filter(LearningPath.id == lp.id).first()


@router.delete("/learning-paths/{path_id}")
def delete_learning_path(
    path_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    lp = (
        db.query(LearningPath)
        .filter(LearningPath.id == path_id, LearningPath.user_id == current_user.id)
        .first()
    )
    if not lp:
        raise HTTPException(status_code=404, detail="Learning path not found")
    db.delete(lp)
    db.commit()
    return {"deleted": True}


@router.post("/learning-topics", response_model=LearningTopicOut)
def create_learning_topic(
    payload: LearningTopicCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    lp = (
        db.query(LearningPath)
        .filter(LearningPath.id == payload.path_id, LearningPath.user_id == current_user.id)
        .first()
    )
    if not lp:
        raise HTTPException(status_code=404, detail="Learning path not found")
    topic = LearningTopic(user_id=current_user.id, **payload.model_dump())
    db.add(topic)
    db.commit()
    db.refresh(topic)
    log_activity(db, "added", "learning goal", topic.title, topic.id, user_id=current_user.id)
    return topic


@router.put("/learning-topics/{topic_id}", response_model=LearningTopicOut)
def update_learning_topic(
    topic_id: str,
    payload: LearningTopicUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    topic = (
        db.query(LearningTopic)
        .filter(LearningTopic.id == topic_id, LearningTopic.user_id == current_user.id)
        .first()
    )
    if not topic:
        raise HTTPException(status_code=404, detail="Topic not found")
    data = payload.model_dump(exclude_unset=True)
    if data.get("status") == "Completed" and not topic.completed_at and "completed_at" not in data:
        data["completed_at"] = datetime.now(timezone.utc).date().isoformat()
    apply_updates(topic, data)
    db.commit()
    db.refresh(topic)
    return topic


@router.delete("/learning-topics/{topic_id}")
def delete_learning_topic(
    topic_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    topic = (
        db.query(LearningTopic)
        .filter(LearningTopic.id == topic_id, LearningTopic.user_id == current_user.id)
        .first()
    )
    if not topic:
        raise HTTPException(status_code=404, detail="Topic not found")
    db.delete(topic)
    db.commit()
    return {"deleted": True}


# --- Interview Questions ---
@router.get("/interview-questions", response_model=list[InterviewQuestionOut])
def list_interview_questions(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return (
        db.query(InterviewQuestion)
        .filter(InterviewQuestion.user_id == current_user.id)
        .order_by(desc(InterviewQuestion.is_bookmarked), desc(InterviewQuestion.updated_at))
        .all()
    )


@router.post("/interview-questions", response_model=InterviewQuestionOut)
def create_interview_question(
    payload: InterviewQuestionCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    q = InterviewQuestion(user_id=current_user.id, **payload.model_dump())
    db.add(q)
    db.commit()
    db.refresh(q)
    log_activity(db, "added", "interview question", q.question[:60], q.id, user_id=current_user.id)
    return q


@router.put("/interview-questions/{q_id}", response_model=InterviewQuestionOut)
def update_interview_question(
    q_id: str,
    payload: InterviewQuestionUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    q = (
        db.query(InterviewQuestion)
        .filter(InterviewQuestion.id == q_id, InterviewQuestion.user_id == current_user.id)
        .first()
    )
    if not q:
        raise HTTPException(status_code=404, detail="Question not found")
    apply_updates(q, payload.model_dump(exclude_unset=True))
    db.commit()
    db.refresh(q)
    return q


@router.delete("/interview-questions/{q_id}")
def delete_interview_question(
    q_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    q = (
        db.query(InterviewQuestion)
        .filter(InterviewQuestion.id == q_id, InterviewQuestion.user_id == current_user.id)
        .first()
    )
    if not q:
        raise HTTPException(status_code=404, detail="Question not found")
    db.delete(q)
    db.commit()
    return {"deleted": True}
