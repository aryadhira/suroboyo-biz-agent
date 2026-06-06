# Development Progress Log

## Session 1 — 2026-06-06

### Planning & Analysis

- Created `docs/ideas.md` — original project concept (Bahasa Indonesia)
- Created `docs/analysis.md` — full technical analysis:
  - System architecture diagram (3-agent sequential pipeline)
  - Tech stack decisions with rationale
  - Agent responsibilities & system prompt directions
  - API contract (SSE event types)
  - Pydantic schema design
  - Risk matrix & mitigations
  - 3-phase development plan
  - Updated web search tool from Serper/Tavily → **Brave Search API**
- Created `docs/implementation-plan.md` — step-by-step build order (16 steps for Phase 1, Phase 2 & 3 roadmap)

---

### Phase 1 Implementation — Completed ✓

#### Backend (`backend/`)

| File | Status | Notes |
|---|---|---|
| `requirements.txt` | ✓ | Pinned to `pydantic>=2.11` (Python 3.14 requires newer pydantic-core) |
| `config.py` | ✓ | `pydantic-settings` BaseSettings; loads from `.env` |
| `models/agent_schemas.py` | ✓ | Pydantic models: `PipelineInput`, `Competitor`, `ResearchResult`, `FinancialResult`, `MenuIdea`, `CreativeResult`, `PipelineResult` |
| `agents/researcher.py` | ✓ | Agent 1 — uses `client.beta.chat.completions.parse()` with `response_format=ResearchResult`; temp 0.3 |
| `agents/financial.py` | ✓ | Agent 2 — formats competitor table as readable text before injection; temp 0.2 |
| `agents/marketer.py` | ✓ | Agent 3 — Suroboyoan dialect, 3 few-shot examples in system prompt; temp 0.8 |
| `pipeline.py` | ✓ | Async generator yielding SSE JSON strings; `asyncio.sleep(0.3–0.4)` between steps for terminal effect |
| `main.py` | ✓ | FastAPI + `sse_starlette.EventSourceResponse`; CORS; `/api/run` POST + `/api/health` GET |
| `.venv/` | ✓ | Python 3.14 venv; all deps installed via `.venv/bin/pip` |

**Known issue resolved:** Python 3.14 ships on this machine. `pydantic==2.9` failed (pyo3 max 3.13). Fixed by upgrading to `pydantic>=2.11` which has pre-built 3.14 wheels.

#### Frontend (`frontend/`)

| File | Status | Notes |
|---|---|---|
| Next.js 16.2.7 scaffold | ✓ | App Router, TypeScript, Tailwind 4, no Turbopack (dev), no src dir |
| `types/pipeline.ts` | ✓ | TypeScript interfaces mirroring all Pydantic schemas |
| `lib/useAgentStream.ts` | ✓ | Custom hook using `fetch` + `ReadableStream` (not `EventSource` — needed for POST body) |
| `components/InputForm.tsx` | ✓ | Location + biz type dropdowns; spinner on disabled state |
| `components/ProgressLog.tsx` | ✓ | Terminal UI; per-agent color coding (cyan/yellow/purple); auto-scroll; blinking cursor while running |
| `components/ResultCards.tsx` | ✓ | 3 cards with fade-up animation; `Intl.NumberFormat` for IDR formatting |
| `app/globals.css` | ✓ | Dark zinc-950 background; `@keyframes fade-up` custom animation |
| `app/layout.tsx` | ✓ | `dark` class on `<html>`; updated metadata |
| `app/page.tsx` | ✓ | Single client component wiring all pieces together |

**Build verified:** `npm run build` — clean, no TypeScript errors, 0 warnings.

---

### Infrastructure

| File | Status |
|---|---|
| `.env.example` | ✓ |
| `backend/.venv/` | ✓ installed |

---

### How to Run

```bash
# 1. Copy env and fill in your OpenAI key
cp backend/.env.example backend/.env

# 2. Start backend (port 8000)
cd backend && .venv/bin/uvicorn main:app --reload --port 8000

# 3. Start frontend (port 3000)
cd frontend && npm run dev
```

Open `http://localhost:3000`.

---

---

## Session 2 — 2026-06-06

### Phase 2 — Real Data + Persistence — Completed ✓

#### Backend
| File | Status | Notes |
|---|---|---|
| `requirements.txt` | ✓ | Added `sqlalchemy>=2.0.35`, `asyncpg`, `alembic` |
| `docker-compose.yml` | ✓ | Postgres 16-alpine; service `postgres`; DB/user/pass `suroboyo`; healthcheck |
| `backend/database.py` | ✓ | `create_async_engine` + `async_sessionmaker`; `get_db` dependency |
| `backend/models/db_models.py` | ✓ | `Session` model: UUID PK, location, biz_type, status, result JSONB, error_message, created_at |
| `alembic/env.py` | ✓ | Async migration env using `asyncio.run` + `run_sync`; URL from `settings` |
| `alembic/versions/0001_create_sessions_table.py` | ✓ | Creates `sessions` table + `ix_sessions_created_at` index |
| `backend/tools/web_search.py` | ✓ | Brave Search API wrapper; silently returns `""` on missing key or error |
| `backend/agents/researcher.py` | ✓ | Calls `search_competitors()`; injects results into prompt when available |
| `backend/pipeline.py` | ✓ | Creates DB session on start (running); updates to complete/error on finish |
| `backend/main.py` | ✓ | `/api/run` now injects `db` via `Depends(get_db)`; added `GET /api/sessions` + `GET /api/sessions/{id}` |
| `backend/.env.example` | ✓ | `DATABASE_URL` updated to match docker-compose defaults |

#### Frontend
| File | Status | Notes |
|---|---|---|
| `types/pipeline.ts` | ✓ | Added `SessionSummary` type; `StreamEvent` complete now includes `session_id` |
| `lib/useAgentStream.ts` | ✓ | Added `completedAt` counter to trigger session list refresh after each run |
| `lib/useSessions.ts` | ✓ | Fetches `/api/sessions`; re-fetches on `completedAt` change; silently skips if DB unavailable |
| `components/SessionHistory.tsx` | ✓ | Collapsible list; click loads past result into ResultCards; status badge |
| `app/page.tsx` | ✓ | Wires `useSessions`, `SessionHistory`; history click scrolls to top |

**Build verified:** Backend all imports OK; `npm run build` clean.

**Bug fixed (Session 2 follow-up):**
- Removed Place Search entirely (not included in Brave Free plan).
- Rewrote `tools/web_search.py` to a two-step Web Search strategy:
  1. **Discovery search** — finds top 5 well-known businesses for the given location + biz type; extracts candidate names from result titles.
  2. **Detail search** (after 1s delay) — searches extracted names for menu/price/review snippets.
- `asyncio.sleep(1)` between calls to respect Free plan's 1 req/sec rate limit.

**Noted:** IDE hints on `requirements.txt` are VSCode pointing to system Python, not the `.venv`. Packages verified installed via `.venv/bin/python3`.

---

## Session 3 — 2026-06-06

### Marketer Agent Upgrade — Completed ✓

#### Backend
| File | Status | Notes |
|---|---|---|
| `models/agent_schemas.py` | ✓ | Added `BrandNameIdea` (name + reason), `BrandingTheme` (concept + color_palette + target_vibe); `MenuIdea` gains `suggested_price: int`; `CreativeResult` expanded to: `brand_names`, `menu_ideas`, `tagline`, `opening_promo`, `branding_theme`, `social_media_caption` |
| `agents/marketer.py` | ✓ | Full rewrite: "brand strategist + creative director lokal Surabaya" persona; rich system prompt with Suroboyoan dialect guide + quality examples; `temperature=0.95`; user message injects price positioning from Financial agent |

#### Frontend
| File | Status | Notes |
|---|---|---|
| `types/pipeline.ts` | ✓ | Added `BrandNameIdea`, `BrandingTheme` interfaces; `MenuIdea` updated with `suggested_price`; `CreativeResult` updated with all new fields |
| `components/ResultCards.tsx` | ✓ | Redesigned layout: Researcher + Financial as 2-col top row; Creative Marketer as full-width bottom section with 6 sub-panels: tagline hero, brand names, signature menu, branding concept, opening promo, social media caption |

**Build verified:** `npm run build` — clean TypeScript, 0 errors.

### What's Next — Phase 3

- [ ] More business types & Surabaya districts
- [ ] PDF export
