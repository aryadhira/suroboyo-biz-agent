import uuid

from fastapi import Depends, FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sse_starlette.sse import EventSourceResponse

from config import settings
from database import get_db
from models.agent_schemas import PipelineInput
from models.db_models import Session
from pipeline import run_pipeline

app = FastAPI(title="SuroboyoBiz Agent API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=[settings.cors_origin],
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.post("/api/run")
async def run(body: PipelineInput, db: AsyncSession = Depends(get_db)):
    async def event_stream():
        async for event in run_pipeline(body, db):
            yield {"data": event}

    return EventSourceResponse(event_stream())


@app.get("/api/sessions")
async def list_sessions(
    limit: int = 20,
    offset: int = 0,
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(Session)
        .order_by(Session.created_at.desc())
        .limit(limit)
        .offset(offset)
    )
    sessions = result.scalars().all()
    return [
        {
            "id": str(s.id),
            "location": s.location,
            "biz_type": s.biz_type,
            "status": s.status,
            "created_at": s.created_at.isoformat(),
        }
        for s in sessions
    ]


@app.get("/api/sessions/{session_id}")
async def get_session(session_id: str, db: AsyncSession = Depends(get_db)):
    try:
        parsed_id = uuid.UUID(session_id)
    except ValueError:
        raise HTTPException(status_code=400, detail="Invalid session ID")

    result = await db.execute(select(Session).where(Session.id == parsed_id))
    session = result.scalar_one_or_none()

    if not session:
        raise HTTPException(status_code=404, detail="Session not found")

    return {
        "id": str(session.id),
        "location": session.location,
        "biz_type": session.biz_type,
        "status": session.status,
        "result": session.result,
        "error_message": session.error_message,
        "created_at": session.created_at.isoformat(),
    }


@app.get("/api/health")
async def health():
    return {"status": "ok"}
