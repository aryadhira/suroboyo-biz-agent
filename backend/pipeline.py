import asyncio
import json
import uuid
from typing import AsyncGenerator

from sqlalchemy.ext.asyncio import AsyncSession

from agents.researcher import researcher_agent
from agents.financial import financial_agent
from agents.marketer import creative_agent
from models.agent_schemas import PipelineInput, PipelineResult
from models.db_models import Session


async def run_pipeline(
    input: PipelineInput, db: AsyncSession
) -> AsyncGenerator[str, None]:
    session_id = uuid.uuid4()
    db_session = Session(
        id=session_id,
        location=input.location,
        biz_type=input.biz_type,
        status="running",
    )
    db.add(db_session)
    await db.commit()

    try:
        yield _log(1, f"Memulai analisis kawasan {input.location}...")
        await asyncio.sleep(0.3)
        yield _log(1, f"Mencari kompetitor '{input.biz_type}' di {input.location}...")

        research = await researcher_agent(input.location, input.biz_type)

        names = ", ".join(c.name for c in research.competitors)
        yield _log(1, f"Menemukan {len(research.competitors)} kompetitor: {names}.")
        await asyncio.sleep(0.4)

        yield _log(2, "Menganalisis data harga pasar...")
        await asyncio.sleep(0.3)
        yield _log(2, "Menghitung rata-rata harga dan estimasi HPP...")

        financial = await financial_agent(research, input.biz_type)

        yield _log(
            2,
            f"Harga pasar rata-rata: Rp {financial.market_avg_price:,} — "
            f"Target HPP ditetapkan Rp {financial.hpp_estimate:,}.",
        )
        await asyncio.sleep(0.4)

        yield _log(3, "Merancang ide menu dan strategi marketing lokal...")
        await asyncio.sleep(0.3)
        yield _log(3, "Menyesuaikan dengan budaya dan selera arek Suroboyo...")

        creative = await creative_agent(financial, input.location, input.biz_type)

        yield _log(3, f'Tagline siap: "{creative.tagline}"')
        await asyncio.sleep(0.3)

        result = PipelineResult(research=research, financial=financial, creative=creative)

        db_session.status = "complete"
        db_session.result = result.model_dump()
        await db.commit()

        yield json.dumps({
            "type": "complete",
            "session_id": str(session_id),
            "results": result.model_dump(),
        })

    except Exception as e:
        db_session.status = "error"
        db_session.error_message = str(e)
        await db.commit()
        yield json.dumps({"type": "error", "message": str(e)})


def _log(agent: int, message: str) -> str:
    prefix = "[INFO]" if not message.startswith("[") else ""
    return json.dumps({"type": "log", "agent": agent, "message": f"{prefix} {message}".strip()})
