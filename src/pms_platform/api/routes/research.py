"""Research index + analyst API routes."""

from __future__ import annotations

from dataclasses import asdict
from datetime import date
from pathlib import Path
from typing import Any

from fastapi import APIRouter, Depends, File, Form, HTTPException, Query, UploadFile
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from pms_platform.api.deps import get_current_user, get_db
from pms_platform.documents.analyst import (
    generate_research_ask,
    generate_research_brief,
    get_saved_brief,
    list_saved_briefs,
    preview_research_brief,
)
from pms_platform.documents.coverage import (
    company_overview,
    ensure_research_company,
    list_book_firms,
    researched_company_returns,
    record_review,
    run_coverage_briefs,
    securities_needing_coverage,
)
from pms_platform.documents.goals import create_goal, list_goals, update_goal
from pms_platform.documents.indexer import (
    index_research_corpus,
    index_status,
    index_uploaded_file,
)
from pms_platform.documents.scan import ui_corpus_dir
from pms_platform.documents.search import list_linked_pages, search_research_pages
from pms_platform.documents.xai_client import XaiConfigError, XaiRequestError
from pms_platform.models.user import User

router = APIRouter()


class IndexResponse(BaseModel):
    root: str | None
    scanned: int
    inserted: int
    updated: int
    unchanged: int
    skipped: int
    errors: int
    removed: int


class SearchHitResponse(BaseModel):
    page_id: int
    document_id: int
    relative_path: str
    page_number: int
    title: str | None
    security_id: str | None
    snippet: str
    rank: float


class BriefRequest(BaseModel):
    security_id: str | None = None
    query_name: str | None = None
    extra_question: str | None = None
    as_of: date | None = None
    force_refresh: bool = False


class EnsureCompanyRequest(BaseModel):
    name: str = Field(min_length=2, max_length=128)
    nse_symbol: str | None = None
    bse_code: str | None = None


class EnsureCompanyResponse(BaseModel):
    security_id: str
    display_name: str


class ResearchReturnRow(BaseModel):
    security_id: str
    name: str
    nse_symbol: str | None
    bse_code: str | None
    added_on: str | None
    since_added_pct: float | None
    last_12m_pct: float | None
    since_selected_pct: float | None


class SavedBriefItem(BaseModel):
    cache_id: int
    security_id: str | None
    company: str
    created_at: str | None
    token_in: int | None
    token_out: int | None
    summary: str


class BriefPreviewResponse(BaseModel):
    approx_tokens: int
    sent_tokens: int
    page_count: int
    notes: list[str]
    warn: bool
    output_cap: int
    company: str


class AskRequest(BaseModel):
    question: str = Field(min_length=1)
    security_id: str | None = None
    as_of: date | None = None
    force_refresh: bool = False


class AnalystResponse(BaseModel):
    kind: str
    response: dict[str, Any]
    cache_hit: bool
    cache_id: int | None
    model: str | None
    token_in: int | None
    token_out: int | None
    chunk_ids: list[int]
    called_llm: bool
    security_id: str | None = None


class GoalResponse(BaseModel):
    goal_id: int
    security_id: str
    title: str
    rationale: str | None
    priority: int
    status: str
    source_cache_id: int | None
    created_by_user: str | None
    created_at: str
    updated_at: str


class ReviewCreateRequest(BaseModel):
    decision: str
    note: str | None = None


class GoalCreateRequest(BaseModel):
    security_id: str
    title: str = Field(min_length=1)
    rationale: str | None = None
    priority: int = 0
    status: str = "accepted"
    source_cache_id: int | None = None


class GoalUpdateRequest(BaseModel):
    title: str | None = Field(default=None, min_length=1)
    rationale: str | None = None
    priority: int | None = None
    status: str | None = None


def _goal_response(goal: Any) -> GoalResponse:
    return GoalResponse(
        goal_id=goal.goal_id,
        security_id=goal.security_id,
        title=goal.title,
        rationale=goal.rationale,
        priority=goal.priority,
        status=goal.status,
        source_cache_id=goal.source_cache_id,
        created_by_user=goal.created_by_user,
        created_at=goal.created_at.isoformat(),
        updated_at=goal.updated_at.isoformat(),
    )


@router.post("/index", response_model=IndexResponse)
def post_index(
    session: Session = Depends(get_db),
    _user: User | None = Depends(get_current_user),
) -> IndexResponse:
    result = index_research_corpus(session)
    return IndexResponse(**asdict(result))


_ALLOWED_UPLOAD_SUFFIXES = {".pdf", ".md", ".markdown", ".txt"}


def _safe_upload_name(filename: str) -> str:
    name = Path(filename).name.strip()
    if not name or name in {".", ".."}:
        raise ValueError("invalid filename")
    # Collapse path separators / control chars.
    cleaned = "".join(ch if ch.isalnum() or ch in "._- " else "_" for ch in name).strip()
    if not cleaned:
        raise ValueError("invalid filename")
    suffix = Path(cleaned).suffix.lower()
    if suffix not in _ALLOWED_UPLOAD_SUFFIXES:
        raise ValueError(f"unsupported type {suffix or '(none)'}; use pdf, md, or txt")
    return cleaned


@router.post("/upload")
async def post_upload(
    file: UploadFile = File(...),
    security_id: str | None = Form(default=None),
    session: Session = Depends(get_db),
    _user: User | None = Depends(get_current_user),
) -> dict[str, object]:
    """Store a note in the UI corpus and index it (works without RESEARCH_DIR)."""
    raw_name = file.filename or "note.txt"
    try:
        safe_name = _safe_upload_name(raw_name)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc

    content = await file.read()
    if not content:
        raise HTTPException(status_code=400, detail="Uploaded file is empty")
    if len(content) > 25 * 1024 * 1024:
        raise HTTPException(status_code=400, detail="File too large (max 25MB)")

    dest_dir = ui_corpus_dir(ensure=True)
    dest = dest_dir / safe_name
    dest.write_bytes(content)
    action = index_uploaded_file(
        session,
        dest,
        relative_path=safe_name,
        security_id=(security_id.strip() or None) if security_id else None,
    )
    status = index_status(session)
    return {
        "filename": safe_name,
        "action": action,
        "document_count": status["document_count"],
        "page_count": status["page_count"],
    }


@router.get("/status")
@router.get("/documents")
def get_status(
    session: Session = Depends(get_db),
    _user: User | None = Depends(get_current_user),
) -> dict[str, object]:
    return index_status(session)


@router.get("/search", response_model=list[SearchHitResponse])
def get_search(
    q: str = Query(min_length=1),
    security_id: str | None = None,
    limit: int = Query(default=20, ge=1, le=100),
    as_of: date | None = None,
    session: Session = Depends(get_db),
    _user: User | None = Depends(get_current_user),
) -> list[SearchHitResponse]:
    hits = search_research_pages(
        session,
        q,
        security_id=security_id,
        limit=limit,
        as_of=as_of,
        linked_only=bool(security_id),
    )
    if not hits and security_id:
        hits = list_linked_pages(session, security_id, limit=limit)
    return [
        SearchHitResponse(
            page_id=hit.page_id,
            document_id=hit.document_id,
            relative_path=hit.relative_path,
            page_number=hit.page_number,
            title=hit.title,
            security_id=hit.security_id,
            snippet=hit.snippet,
            rank=hit.rank,
        )
        for hit in hits
    ]


@router.get("/briefs", response_model=list[SavedBriefItem])
def get_briefs(
    limit: int = Query(default=40, ge=1, le=100),
    session: Session = Depends(get_db),
    _user: User | None = Depends(get_current_user),
) -> list[SavedBriefItem]:
    return [SavedBriefItem(**item) for item in list_saved_briefs(session, limit=limit)]


@router.get("/briefs/{cache_id}", response_model=AnalystResponse)
def get_brief(
    cache_id: int,
    session: Session = Depends(get_db),
    _user: User | None = Depends(get_current_user),
) -> AnalystResponse:
    result = get_saved_brief(session, cache_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Brief not found")
    return AnalystResponse(
        kind=result.kind,
        response=result.response,
        cache_hit=result.cache_hit,
        cache_id=result.cache_id,
        model=result.model,
        token_in=result.token_in,
        token_out=result.token_out,
        chunk_ids=result.chunk_ids,
        called_llm=result.called_llm,
        security_id=result.security_id,
    )


@router.post("/brief/preview", response_model=BriefPreviewResponse)
def post_brief_preview(
    body: BriefRequest,
    session: Session = Depends(get_db),
    _user: User | None = Depends(get_current_user),
) -> BriefPreviewResponse:
    if not body.security_id and not body.query_name:
        raise HTTPException(status_code=400, detail="security_id or query_name required")
    preview = preview_research_brief(
        session,
        security_id=body.security_id,
        query_name=body.query_name,
        extra_question=body.extra_question,
        as_of=body.as_of,
    )
    return BriefPreviewResponse(**preview)


@router.post("/brief", response_model=AnalystResponse)
def post_brief(
    body: BriefRequest,
    session: Session = Depends(get_db),
    _user: User | None = Depends(get_current_user),
) -> AnalystResponse:
    if not body.security_id and not body.query_name:
        raise HTTPException(status_code=400, detail="security_id or query_name required")
    try:
        result = generate_research_brief(
            session,
            security_id=body.security_id,
            query_name=body.query_name,
            extra_question=body.extra_question,
            as_of=body.as_of,
            force_refresh=body.force_refresh,
        )
    except XaiConfigError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc
    except XaiRequestError as exc:
        raise HTTPException(status_code=502, detail=str(exc)) from exc
    return AnalystResponse(
        kind=result.kind,
        response=result.response,
        cache_hit=result.cache_hit,
        cache_id=result.cache_id,
        model=result.model,
        token_in=result.token_in,
        token_out=result.token_out,
        chunk_ids=result.chunk_ids,
        called_llm=result.called_llm,
    )


@router.post("/ask", response_model=AnalystResponse)
def post_ask(
    body: AskRequest,
    session: Session = Depends(get_db),
    _user: User | None = Depends(get_current_user),
) -> AnalystResponse:
    try:
        result = generate_research_ask(
            session,
            question=body.question,
            security_id=body.security_id,
            as_of=body.as_of,
            force_refresh=body.force_refresh,
        )
    except XaiConfigError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc
    except XaiRequestError as exc:
        raise HTTPException(status_code=502, detail=str(exc)) from exc
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    return AnalystResponse(
        kind=result.kind,
        response=result.response,
        cache_hit=result.cache_hit,
        cache_id=result.cache_id,
        model=result.model,
        token_in=result.token_in,
        token_out=result.token_out,
        chunk_ids=result.chunk_ids,
        called_llm=result.called_llm,
    )


@router.get("/goals", response_model=list[GoalResponse])
def get_goals(
    security_id: str | None = None,
    include_dismissed: bool = False,
    open_only: bool = False,
    session: Session = Depends(get_db),
    _user: User | None = Depends(get_current_user),
) -> list[GoalResponse]:
    goals = list_goals(
        session,
        security_id=security_id,
        include_dismissed=include_dismissed,
        open_only=open_only,
    )
    return [_goal_response(g) for g in goals]


@router.post("/goals", response_model=GoalResponse, status_code=201)
def post_goal(
    body: GoalCreateRequest,
    session: Session = Depends(get_db),
    user: User | None = Depends(get_current_user),
) -> GoalResponse:
    created_by = user.email if user is not None else None
    try:
        goal = create_goal(
            session,
            security_id=body.security_id,
            title=body.title,
            rationale=body.rationale,
            priority=body.priority,
            status=body.status,
            source_cache_id=body.source_cache_id,
            created_by_user=created_by,
        )
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    return _goal_response(goal)


@router.patch("/goals/{goal_id}", response_model=GoalResponse)
def patch_goal(
    goal_id: int,
    body: GoalUpdateRequest,
    session: Session = Depends(get_db),
    _user: User | None = Depends(get_current_user),
) -> GoalResponse:
    try:
        goal = update_goal(
            session,
            goal_id,
            title=body.title,
            rationale=body.rationale,
            priority=body.priority,
            status=body.status,
        )
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    if goal is None:
        raise HTTPException(status_code=404, detail="Goal not found")
    return _goal_response(goal)


@router.post("/companies", response_model=EnsureCompanyResponse)
def post_company(
    body: EnsureCompanyRequest,
    session: Session = Depends(get_db),
    _user: User | None = Depends(get_current_user),
) -> EnsureCompanyResponse:
    try:
        sec = ensure_research_company(
            session,
            body.name,
            nse_symbol=body.nse_symbol,
            bse_code=body.bse_code,
        )
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    return EnsureCompanyResponse(
        security_id=sec.security_id,
        display_name=sec.canonical_name or sec.portfolio_name,
    )


@router.get("/returns", response_model=list[ResearchReturnRow])
def get_research_returns(
    from_date: date | None = None,
    session: Session = Depends(get_db),
    _user: User | None = Depends(get_current_user),
) -> list[ResearchReturnRow]:
    return [ResearchReturnRow(**row) for row in researched_company_returns(session, from_date=from_date)]


@router.get("/companies/{security_id}/overview")
def get_company_overview(
    security_id: str,
    session: Session = Depends(get_db),
    _user: User | None = Depends(get_current_user),
) -> dict[str, object]:
    overview = company_overview(session, security_id)
    if overview is None:
        raise HTTPException(status_code=404, detail="Company not found")
    return overview


@router.post("/companies/{security_id}/reviews", status_code=201)
def post_company_review(
    security_id: str,
    body: ReviewCreateRequest,
    session: Session = Depends(get_db),
    user: User | None = Depends(get_current_user),
) -> dict[str, object]:
    try:
        row = record_review(
            session,
            security_id,
            decision=body.decision,
            note=body.note,
            created_by=user.email if user is not None else None,
        )
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    if row is None:
        raise HTTPException(status_code=404, detail="Company not found")
    return {
        "review_id": row.review_id,
        "security_id": row.security_id,
        "decision": row.decision,
        "note": row.note,
        "created_at": row.created_at.isoformat() if row.created_at else None,
    }


@router.get("/firms")
def get_firms(
    session: Session = Depends(get_db),
    _user: User | None = Depends(get_current_user),
) -> list[dict[str, str]]:
    """Holdings + watchlist firms available for search/brief."""
    return [
        {"security_id": f.security_id, "display_name": f.display_name, "source": f.source}
        for f in list_book_firms(session)
    ]


@router.get("/coverage")
def get_coverage(
    limit: int = Query(default=50, ge=1, le=200),
    session: Session = Depends(get_db),
    _user: User | None = Depends(get_current_user),
) -> list[dict[str, str]]:
    items = securities_needing_coverage(session, limit=limit)
    return [{"security_id": i.security_id, "reason": i.reason} for i in items]


@router.post("/coverage/run")
def post_coverage_run(
    limit: int = Query(default=10, ge=1, le=50),
    dry_run: bool = True,
    session: Session = Depends(get_db),
    _user: User | None = Depends(get_current_user),
) -> list[dict[str, object]]:
    try:
        return run_coverage_briefs(session, limit=limit, dry_run=dry_run)
    except XaiConfigError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc
