# SuroboyoBiz-Agent — Project Analysis

## 1. Executive Summary

A 3-agent AI pipeline that accepts a Surabaya location + business type as input and returns a structured market research report: competitor landscape, pricing & HPP recommendation, and localized creative marketing ideas. The pipeline is sequential (chained), not parallel — each agent's output feeds the next.

---

## 2. System Architecture

### 2.1 High-Level Flow

```
User Input (Location + Biz Type)
        │
        ▼
┌───────────────────┐
│  FastAPI Backend  │ ←─── SSE stream back to UI
└────────┬──────────┘
         │
    ┌────▼─────┐        ┌────────────────┐        ┌──────────────────┐
    │ Agent 1  │──────▶ │    Agent 2     │──────▶ │    Agent 3       │
    │Researcher│        │Financial Strat │        │Creative Marketer │
    └──────────┘        └────────────────┘        └──────────────────┘
         │                     │                          │
    Competitor data      HPP + pricing              Menu names,
    (name, price,        recommendation             promos, theme
     location)          vs market avg               (Suroboyoan)
         │                     │                          │
         └─────────────────────┴──────────────────────────┘
                                │
                         ┌──────▼──────┐
                         │  PostgreSQL │  (session history, cached results)
                         └─────────────┘
```

### 2.2 Agent Responsibilities

| Agent | Input | Output | Key LLM Behavior |
|---|---|---|---|
| **Researcher** | Location + biz type | 3–5 competitors (name, avg price, notes) | Tool-use: web search; fallback: LLM-simulated |
| **Financial Strategist** | Competitor data from Agent 1 | Market avg price, recommended selling price, HPP/COGS breakdown | Pure reasoning; structured JSON output |
| **Creative Marketer** | Pricing data from Agent 2 | 1–2 menu name ideas, 1 promo line (Suroboyoan dialect), interior theme suggestion | Creative generation with locale constraint |

---

## 3. Tech Stack Breakdown

### 3.1 Backend — Python + FastAPI

| Concern | Choice | Rationale |
|---|---|---|
| Web framework | FastAPI | Async-first, built-in SSE support, Pydantic integration |
| LLM SDK | `openai` Python SDK | Direct API access, structured outputs via `response_format` |
| Agent framework | **Custom pipeline** (no CrewAI/LangGraph) | Project is a strict 3-step chain; frameworks add overhead for simple linear flow |
| Web search | **Brave Search API** | Real Surabaya competitor data; mock fallback for dev |
| DB ORM | SQLAlchemy 2.x (async) + `asyncpg` | Async compatibility with FastAPI |
| Streaming to UI | **Server-Sent Events (SSE)** | One-directional log push; simpler than WebSockets for this use case |
| Data validation | Pydantic v2 | Structured agent input/output contracts |

### 3.2 Frontend — Next.js 16.2.7 + Tailwind 4.3

| Concern | Choice |
|---|---|
| Pages | Single-page app (App Router) |
| SSE client | Native `EventSource` API (no extra lib needed) |
| UI theme | Dark mode (terminal aesthetic) |
| State management | `useState` + `useReducer` (no Redux needed) |
| Component structure | 3 clear sections: InputForm, ProgressLog, ResultCards |

### 3.3 Database — PostgreSQL

| Table | Purpose |
|---|---|
| `sessions` | Each research run (id, location, biz_type, created_at, status) |
| `agent_results` | Per-agent JSON output linked to session |
| `competitor_cache` | Optional: cache web search results by location+biz_type to reduce API costs |

---

## 4. Agent Pipeline Design

### 4.1 Chaining Strategy

All 3 agents run **sequentially** within a single backend request lifecycle. SSE events are emitted after each agent completes so the UI shows real-time progress.

```python
# Pseudocode
async def run_pipeline(location: str, biz_type: str):
    emit("[INFO] Agent 1: Analyzing competitors...")
    research_data = await researcher_agent(location, biz_type)
    emit("[INFO] Agent 2: Calculating HPP...")
    financial_data = await financial_agent(research_data)
    emit("[INFO] Agent 3: Generating creative ideas...")
    creative_data = await creative_agent(financial_data, location)
    emit("[SUCCESS] Done!")
    return {research_data, financial_data, creative_data}
```

### 4.2 System Prompts (Direction)

**Agent 1 — Researcher**
- Role: "Kamu adalah riset pasar yang ahli tentang bisnis di Surabaya."
- Task: Given location and business type, return 3–5 competitors with name, estimated price range, and area.
- Output: Structured JSON `{competitors: [{name, location, avg_price, notes}]}`
- Tool: Web search (Brave Search API) or simulated if unavailable.

**Agent 2 — Financial Strategist**
- Role: "Kamu adalah konsultan keuangan bisnis UMKM Indonesia."
- Task: Compute market average price, recommend selling price, estimate HPP (assuming 30–40% food cost ratio standard in F&B Indonesia).
- Output: Structured JSON `{market_avg, recommended_price, hpp_estimate, margin_pct}`

**Agent 3 — Creative Marketer**
- Role: "Kamu adalah copywriter lokal Surabaya yang paham budaya arek Suroboyo."
- Task: Generate 2 menu name ideas, 1 promotional tagline in Suroboyoan dialect, 1 interior/branding theme.
- Constraint: Must feel local, relatable to mahasiswa (students), within the recommended price point.
- Output: Structured JSON `{menu_ideas: [], tagline, theme}`

### 4.3 Structured Outputs

Use OpenAI's `response_format: { type: "json_schema" }` or function calling to guarantee parseable JSON from every agent. This prevents pipeline failure when Agent 2 tries to parse Agent 1's output.

---

## 5. Real-Time Logging (The "Wow Effect")

The terminal-style log is the centerpiece of the UI. Implementation:

1. Backend emits SSE events: `data: {"type":"log","message":"[INFO] Agent 1: ..."}` after each step.
2. Frontend listens via `EventSource` and appends lines to a `<pre>` or scrollable div.
3. Simulate typing delay (`asyncio.sleep(0.3)`) between log lines to feel like live execution.
4. Final event type: `{"type":"complete","data":{...full results...}}` triggers card rendering.

---

## 6. Project Structure

```
suroboyo-biz-agent/
├── backend/
│   ├── main.py                  # FastAPI app + SSE endpoint
│   ├── pipeline.py              # Agent chaining orchestrator
│   ├── agents/
│   │   ├── __init__.py
│   │   ├── researcher.py        # Agent 1
│   │   ├── financial.py         # Agent 2
│   │   └── marketer.py          # Agent 3
│   ├── tools/
│   │   └── web_search.py        # Brave Search API wrapper + mock fallback
│   ├── models/
│   │   ├── agent_schemas.py     # Pydantic I/O models per agent
│   │   └── db_models.py         # SQLAlchemy table models
│   ├── database.py              # Async DB engine + session factory
│   ├── config.py                # Env vars (OPENAI_KEY, DB_URL, SERPER_KEY)
│   └── requirements.txt
├── frontend/
│   ├── app/
│   │   ├── layout.tsx
│   │   └── page.tsx             # Single-page app
│   ├── components/
│   │   ├── InputForm.tsx        # Location dropdown + biz type + run button
│   │   ├── ProgressLog.tsx      # Terminal-style log stream
│   │   └── ResultCards.tsx      # 3 result cards (one per agent)
│   ├── lib/
│   │   └── useAgentStream.ts    # EventSource hook
│   ├── tailwind.config.ts
│   └── package.json
├── docs/
│   ├── ideas.md
│   └── analysis.md              # This file
├── docker-compose.yml           # PostgreSQL + backend + frontend
└── .env.example
```

---

## 7. API Contract

### POST `/api/run` (triggers pipeline, returns SSE stream)

**Request:**
```json
{
  "location": "Surabaya Timur",
  "biz_type": "Coffee Shop"
}
```

**SSE Event Types:**
```
data: {"type": "log", "agent": 1, "message": "[INFO] Agent 1: Menganalisis kawasan..."}
data: {"type": "log", "agent": 2, "message": "[INFO] Agent 2: Menghitung HPP..."}
data: {"type": "complete", "session_id": "abc123", "results": {...}}
data: {"type": "error", "message": "..."}
```

### GET `/api/sessions` — List past research sessions
### GET `/api/sessions/:id` — Get full results for a session

---

## 8. Data & External Dependencies

| Dependency | Purpose | Required? | Alternative |
|---|---|---|---|
| OpenAI API key | All 3 LLM agents | **Yes** | — |
| Brave Search API | Real web search for competitors | Optional for MVP | LLM-simulated mock data |
| PostgreSQL | Session/result persistence | Optional for MVP | In-memory dict |
| Google Maps API | Precise location verification | No | LLM knowledge |

**MVP path**: Start with mock competitor data + OpenAI only + no DB. Add Brave Search + Postgres in V2.

---

## 9. Risks & Mitigations

| Risk | Likelihood | Impact | Mitigation |
|---|---|---|---|
| OpenAI returns unstructured output, breaks pipeline | Medium | High | Use `json_schema` response format + Pydantic validation with retries |
| Brave Search API has no Surabaya-specific results | Medium | Medium | LLM fallback with known local context in system prompt |
| LLM hallucinates competitor prices | High | Medium | Add disclaimer in UI; treat as "estimated" not factual |
| SSE stream drops on slow networks | Low | Medium | Add reconnect logic + store results in DB for re-fetch |
| Suroboyoan dialect quality is generic | Medium | Low | Few-shot examples in system prompt with real dialect samples |

---

## 10. Development Phases

### Phase 1 — Core Pipeline (MVP)
- [ ] FastAPI app with single `/api/run` SSE endpoint
- [ ] 3 agents with hardcoded mock competitor data (no web search)
- [ ] Basic Next.js page with InputForm + ProgressLog + ResultCards
- [ ] End-to-end flow works locally

### Phase 2 — Real Data + Persistence
- [ ] Integrate Brave Search API for real Surabaya competitor search
- [ ] PostgreSQL: save sessions and results
- [ ] Session history page on frontend

### Phase 3 — Polish
- [ ] Docker Compose for one-command setup
- [ ] More business types (Warung Makan, Barbershop, Laundry, etc.)
- [ ] More Surabaya sub-districts in location dropdown
- [ ] Export report as PDF

---

## 11. Environment Variables Required

```env
OPENAI_API_KEY=sk-...
OPENAI_MODEL=gpt-4o-mini          # Cost-effective for chained calls
BRAVE_SEARCH_API_KEY=...           # Optional (for real competitor search)
DATABASE_URL=postgresql+asyncpg://user:pass@localhost:5432/suroboyo
CORS_ORIGIN=http://localhost:3000
```

> **Cost note**: Using `gpt-4o-mini` keeps costs low. 3 chained calls per run ≈ ~2,000–4,000 tokens total ≈ $0.001–0.002 per research run.
