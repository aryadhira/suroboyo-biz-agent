# SuroboyoBiz-Agent — Implementation Plan

> Build order: backend foundation → agents → pipeline + SSE → frontend → integration.
> Phase 1 (MVP) ships a fully working end-to-end flow with mock competitor data.
> Phase 2 adds Brave Search + PostgreSQL on top.

---

## Prerequisites

Before writing any code, have these ready:
- Python 3.11+
- Node.js 20+
- An OpenAI API key (`gpt-4o-mini`)
- PostgreSQL running locally (for Phase 2; skip in Phase 1)
- Brave Search API key (for Phase 2; skip in Phase 1)

---

## Phase 1 — MVP (Mock Data, No DB)

### Step 1 — Scaffold project directories

```bash
mkdir -p backend/agents backend/tools backend/models
mkdir -p frontend
touch .env.example
```

Create `.env.example`:
```env
OPENAI_API_KEY=sk-...
OPENAI_MODEL=gpt-4o-mini
BRAVE_SEARCH_API_KEY=               # leave blank for Phase 1
DATABASE_URL=postgresql+asyncpg://user:pass@localhost:5432/suroboyo
CORS_ORIGIN=http://localhost:3000
```

Create `.env` (copy from `.env.example`, fill in `OPENAI_API_KEY`).

---

### Step 2 — Backend: dependencies

**File: `backend/requirements.txt`**
```
fastapi==0.115.0
uvicorn[standard]==0.30.0
openai==1.50.0
pydantic-settings==2.5.0
pydantic==2.9.0
httpx==0.27.0
python-dotenv==1.0.1
sse-starlette==2.1.3

# Phase 2 (comment out for now)
# sqlalchemy==2.0.35
# asyncpg==0.29.0
# alembic==1.13.3
```

Install:
```bash
cd backend && python -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
```

---

### Step 3 — Backend: config

**File: `backend/config.py`**

Loads all env vars via `pydantic-settings`. Single source of truth — every module imports from here, not from `os.environ` directly.

Fields needed:
- `openai_api_key: str`
- `openai_model: str = "gpt-4o-mini"`
- `brave_search_api_key: str = ""`
- `database_url: str = ""`
- `cors_origin: str = "http://localhost:3000"`

---

### Step 4 — Backend: Pydantic schemas

**File: `backend/models/agent_schemas.py`**

Define the input/output contract for each agent. These are the types the pipeline passes between agents.

```python
# Input to the whole pipeline
class PipelineInput(BaseModel):
    location: str        # e.g. "Surabaya Timur"
    biz_type: str        # e.g. "Coffee Shop"

# Agent 1 output
class Competitor(BaseModel):
    name: str
    area: str
    avg_price: int       # in IDR
    notes: str

class ResearchResult(BaseModel):
    competitors: list[Competitor]

# Agent 2 output
class FinancialResult(BaseModel):
    market_avg_price: int
    recommended_price: int
    hpp_estimate: int
    margin_pct: float
    notes: str

# Agent 3 output
class MenuIdea(BaseModel):
    name: str
    description: str

class CreativeResult(BaseModel):
    menu_ideas: list[MenuIdea]
    tagline: str
    interior_theme: str

# Final pipeline output (sent in SSE "complete" event)
class PipelineResult(BaseModel):
    research: ResearchResult
    financial: FinancialResult
    creative: CreativeResult
```

---

### Step 5 — Backend: Agent 1 — Researcher

**File: `backend/agents/researcher.py`**

- Accepts `location: str`, `biz_type: str`
- System prompt: role as Surabaya market researcher
- Uses OpenAI with `response_format={"type": "json_object"}` to return `ResearchResult`
- **Phase 1**: system prompt includes hardcoded mock competitor context so LLM "finds" realistic data without web search
- **Phase 2**: replace mock context with Brave Search results injected into user message

Key implementation notes:
- Use `client.beta.chat.completions.parse()` with `response_format=ResearchResult` (OpenAI structured output)
- If parse fails, retry once before raising
- Keep system prompt in Indonesian to get better local output

---

### Step 6 — Backend: Agent 2 — Financial Strategist

**File: `backend/agents/financial.py`**

- Accepts `research: ResearchResult`, `biz_type: str`
- Serializes competitor data to a readable string and injects into user message
- System prompt: Indonesian F&B financial consultant, knows HPP/COGS ratios (30–40% food cost)
- Returns `FinancialResult` via structured output

Key implementation notes:
- Format competitor list as a simple text table in the prompt, not raw JSON — LLM reasons better over readable text
- HPP = recommended_price × 0.35 (standard Indonesian F&B food cost)
- Margin = (recommended_price − hpp) / recommended_price × 100

---

### Step 7 — Backend: Agent 3 — Creative Marketer

**File: `backend/agents/marketer.py`**

- Accepts `financial: FinancialResult`, `location: str`, `biz_type: str`
- System prompt: Surabaya-native copywriter, uses "cuk", "rek", "ae", "wes" dialect markers
- Include 2–3 few-shot examples of Suroboyoan dialect taglines in the system prompt to guide quality
- Returns `CreativeResult` via structured output

Few-shot examples to embed in system prompt:
```
- "Kopi susu e enak cuk, harga e ra ngoyo!" 
- "Rek, mampir ae! Semua menu di bawah 20 ribu."
- "Warung kita, rasa e bintang lima, harga e kaki lima."
```

---

### Step 8 — Backend: Pipeline orchestrator

**File: `backend/pipeline.py`**

The pipeline is an `async generator` that yields SSE log strings and finally yields the complete result. This makes the FastAPI endpoint trivial to implement.

```python
async def run_pipeline(input: PipelineInput) -> AsyncGenerator[dict, None]:
    yield {"type": "log", "agent": 1, "message": "[INFO] Agent 1: Mulai menganalisis kawasan..."}
    research = await researcher_agent(input.location, input.biz_type)
    yield {"type": "log", "agent": 1, "message": f"[INFO] Agent 1: Menemukan {len(research.competitors)} kompetitor."}

    await asyncio.sleep(0.4)  # pacing for terminal effect

    yield {"type": "log", "agent": 2, "message": "[INFO] Agent 2: Menghitung rata-rata harga pasar..."}
    financial = await financial_agent(research, input.biz_type)
    yield {"type": "log", "agent": 2, "message": f"[INFO] Agent 2: Target HPP ditetapkan Rp {financial.hpp_estimate:,}"}

    await asyncio.sleep(0.4)

    yield {"type": "log", "agent": 3, "message": "[INFO] Agent 3: Merancang strategi marketing lokal..."}
    creative = await creative_agent(financial, input.location, input.biz_type)
    yield {"type": "log", "agent": 3, "message": "[SUCCESS] Workflow selesai!"}

    yield {"type": "complete", "results": PipelineResult(research=research, financial=financial, creative=creative).model_dump()}
```

---

### Step 9 — Backend: FastAPI app + SSE endpoint

**File: `backend/main.py`**

- Create FastAPI app with CORS middleware (allow `CORS_ORIGIN`)
- Single POST endpoint: `POST /api/run`
- Use `sse_starlette.sse.EventSourceResponse` to stream pipeline generator
- Handle exceptions: catch any agent error, emit `{"type": "error", "message": "..."}` and stop stream

```python
@app.post("/api/run")
async def run(body: PipelineInput):
    async def event_stream():
        async for event in run_pipeline(body):
            yield {"data": json.dumps(event)}

    return EventSourceResponse(event_stream())
```

Test the backend alone before touching the frontend:
```bash
uvicorn main:app --reload --port 8000
# Then: curl -N -X POST http://localhost:8000/api/run \
#   -H "Content-Type: application/json" \
#   -d '{"location":"Surabaya Timur","biz_type":"Coffee Shop"}'
```

---

### Step 10 — Frontend: scaffold

```bash
cd ..
npx create-next-app@16.2.7 frontend \
  --typescript --tailwind --eslint --app --no-src-dir --import-alias "@/*"
cd frontend
```

Clean up the default `app/page.tsx` and `app/globals.css` — remove all boilerplate content.

Configure dark mode in `tailwind.config.ts`:
```ts
darkMode: 'class',
```

Add `dark` class to `<html>` in `app/layout.tsx` so the whole app is dark by default.

---

### Step 11 — Frontend: SSE hook

**File: `frontend/lib/useAgentStream.ts`**

A custom hook that manages the `EventSource` connection lifecycle.

```ts
type LogLine = { agent: number; message: string }
type StreamState = {
  logs: LogLine[]
  result: PipelineResult | null
  error: string | null
  running: boolean
}

function useAgentStream() {
  // returns: { state, run(location, bizType) }
  // run() does a POST /api/run via fetch with ReadableStream (SSE over fetch)
  // appends log lines to state.logs as they arrive
  // sets state.result when "complete" event received
}
```

> Use `fetch` + `ReadableStream` instead of `EventSource` because `EventSource` doesn't support POST body. Pattern: `fetch('/api/run', {method:'POST', body:...})` then read the response body as a stream.

---

### Step 12 — Frontend: InputForm component

**File: `frontend/components/InputForm.tsx`**

Props: `onSubmit(location: string, bizType: string): void`, `disabled: boolean`

UI elements:
- Dropdown for **Location** — hardcoded options: `Surabaya Pusat`, `Surabaya Timur`, `Surabaya Barat`, `Surabaya Utara`, `Surabaya Selatan`
- Dropdown for **Jenis Bisnis** — options: `Coffee Shop / Kafe`, `Warung Makan`, `Barbershop`, `Laundry Kiloan`
- Button: `JALANKAN AGEN AI` — disabled + shows spinner while `disabled=true`
- Styling: dark background, green accent color (terminal feel), monospace font on labels

---

### Step 13 — Frontend: ProgressLog component

**File: `frontend/components/ProgressLog.tsx`**

Props: `logs: LogLine[]`, `running: boolean`

UI:
- `<pre>` element with monospace font, dark background (`bg-black` or `bg-zinc-950`), green text (`text-green-400`)
- Scroll to bottom automatically when new lines arrive (`useEffect` + `scrollIntoView`)
- Color-code lines: `[INFO]` = green, `[SUCCESS]` = cyan, `[ERROR]` = red
- Blinking cursor `_` shown while `running=true`
- Show placeholder text `> Menunggu input...` when `logs` is empty

---

### Step 14 — Frontend: ResultCards component

**File: `frontend/components/ResultCards.tsx`**

Props: `result: PipelineResult | null`

Renders nothing until `result` is set. Then shows 3 cards side-by-side (responsive: stack on mobile):

**Card 1 — Riset Kompetitor** (Agent 1)
- Title + icon
- Table: competitor name | area | avg price | notes

**Card 2 — Strategi Keuangan** (Agent 2)
- Market avg price
- Recommended selling price (highlighted)
- HPP estimate
- Margin %
- Notes

**Card 3 — Ide Kreatif** (Agent 3)
- Menu ideas (name + description for each)
- Tagline in a styled quote block
- Interior theme suggestion

Cards animate in with a fade-up transition when they appear.

---

### Step 15 — Frontend: Main page

**File: `frontend/app/page.tsx`**

Wire everything together:

```tsx
export default function Home() {
  const { state, run } = useAgentStream()

  return (
    <main className="min-h-screen bg-zinc-950 text-zinc-100 p-8">
      <h1>SuroboyoBiz Agent</h1>
      <InputForm onSubmit={run} disabled={state.running} />
      {(state.logs.length > 0 || state.running) && (
        <ProgressLog logs={state.logs} running={state.running} />
      )}
      <ResultCards result={state.result} />
    </main>
  )
}
```

---

### Step 16 — Integration test (end-to-end)

Start both services:
```bash
# Terminal 1
cd backend && uvicorn main:app --reload --port 8000

# Terminal 2
cd frontend && npm run dev
```

Test checklist:
- [ ] Select Surabaya Timur + Coffee Shop, click run
- [ ] Log lines appear one by one in terminal UI
- [ ] All 3 result cards appear after completion
- [ ] Button is disabled during run
- [ ] Running a second query clears previous results
- [ ] Error state displays if OPENAI_API_KEY is wrong

---

## Phase 2 — Real Data + Persistence

Do these only after Phase 1 is working end-to-end.

### Step 17 — Brave Search integration

**File: `backend/tools/web_search.py`**

```python
async def search_competitors(location: str, biz_type: str) -> str:
    """Returns raw search result text to inject into Agent 1's user message."""
    if not settings.brave_search_api_key:
        return ""  # pipeline falls back to LLM knowledge
    # Call Brave Search API: GET https://api.search.brave.com/res/v1/web/search
    # Headers: {"Accept": "application/json", "X-Subscription-Token": BRAVE_KEY}
    # Query: f"{biz_type} terdekat {location} Surabaya harga menu"
    # Extract: title + description from top 5 results
    # Return as concatenated string for prompt injection
```

Update `agents/researcher.py` to call `search_competitors()` and prepend results to the user message.

### Step 18 — PostgreSQL persistence

**File: `backend/models/db_models.py`**

SQLAlchemy models for `sessions` and `agent_results` tables.

**File: `backend/database.py`**

Async engine + session factory using `asyncpg`.

**Migration**: use Alembic to create tables (`alembic init alembic`, write first migration).

Update `pipeline.py` to save session + results to DB on completion.

Add endpoints:
- `GET /api/sessions` — paginated list
- `GET /api/sessions/{id}` — full result for one session

### Step 19 — Session history UI

Add a collapsible sidebar or second tab on the frontend showing past sessions. Clicking one re-renders the ResultCards with stored data (no re-run needed).

---

## Phase 3 — Polish

### Step 20 — Docker Compose

**File: `docker-compose.yml`**

Services: `postgres`, `backend`, `frontend`. One `docker compose up` starts everything.

### Step 21 — Expand options

- Add more business types to the dropdown
- Add more Surabaya districts
- Add "Export PDF" button using `window.print()` or a library like `jsPDF`

---

## File Creation Order (Quick Reference)

```
1.  .env.example
2.  backend/requirements.txt
3.  backend/config.py
4.  backend/models/agent_schemas.py
5.  backend/agents/__init__.py
6.  backend/agents/researcher.py
7.  backend/agents/financial.py
8.  backend/agents/marketer.py
9.  backend/pipeline.py
10. backend/main.py
--- backend done, test with curl ---
11. frontend/ (npx create-next-app)
12. frontend/lib/useAgentStream.ts
13. frontend/components/InputForm.tsx
14. frontend/components/ProgressLog.tsx
15. frontend/components/ResultCards.tsx
16. frontend/app/page.tsx
--- Phase 1 complete ---
17. backend/tools/web_search.py       (Phase 2)
18. backend/models/db_models.py       (Phase 2)
19. backend/database.py               (Phase 2)
20. docker-compose.yml                (Phase 3)
```
