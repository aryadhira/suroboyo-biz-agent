# Suroboyo Biz Agent

Web app that runs 3 sequential AI agents to produce a complete market research report and business starter kit for a chosen location in Surabaya.

## What It Does

Pick a Surabaya district and business type, then watch three agents run in real-time:

1. **Researcher** — Searches the web (Brave Search API) for real competitors in that area, extracts names, prices, and notes.
2. **Financial Strategist** — Analyzes competitor pricing, calculates HPP, recommends a sell price, and estimates gross margin.
3. **Creative Marketer** — Produces a full business starter kit: brand name options with rationale, signature menu items with prices, a Suroboyoan tagline, opening promo strategy, branding concept, and an IG/TikTok caption.

Results are streamed live via Server-Sent Events and saved to PostgreSQL for later review.

## Tech Stack

| Layer | Tech |
|---|---|
| Backend | Python 3.14 + FastAPI + uvicorn |
| AI | OpenAI `gpt-4o-mini` (structured outputs via Pydantic) |
| Web Search | Brave Search API (two-step competitor discovery) |
| Database | PostgreSQL 16 + SQLAlchemy 2 async + asyncpg + Alembic |
| Frontend | Next.js 16.2.7 + Tailwind CSS 4 + TypeScript |
| Streaming | Server-Sent Events (`sse-starlette` + `fetch` + `ReadableStream`) |

## Prerequisites

- Python 3.12+ (tested on 3.14)
- Node.js 20+
- Docker (for PostgreSQL)
- OpenAI API key
- Brave Search API key (optional — falls back to LLM knowledge if not set)

## Getting Started

### 1. Start PostgreSQL

```bash
docker compose up -d
```

### 2. Set up the backend

```bash
cd backend
python3 -m venv .venv
.venv/bin/pip install -r requirements.txt

cp .env.example .env
# Edit .env — add your OPENAI_API_KEY (and BRAVE_SEARCH_API_KEY if you have one)

# Run database migrations
.venv/bin/alembic upgrade head

# Start the API server
.venv/bin/uvicorn main:app --reload --port 8000
```

### 3. Start the frontend

```bash
cd frontend
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Environment Variables

All config lives in `backend/.env`. See `backend/.env.example` for the full list:

| Variable | Required | Description |
|---|---|---|
| `OPENAI_API_KEY` | Yes | Your OpenAI API key |
| `OPENAI_MODEL` | No | Model to use (default: `gpt-4o-mini`) |
| `BRAVE_SEARCH_API_KEY` | No | Brave Search key for real competitor data |
| `DATABASE_URL` | Yes | PostgreSQL connection string (asyncpg driver) |
| `CORS_ORIGIN` | No | Frontend origin for CORS (default: `http://localhost:3000`) |

## Project Structure

```
.
├── backend/
│   ├── agents/
│   │   ├── researcher.py       # Agent 1 — competitor research
│   │   ├── financial.py        # Agent 2 — pricing & margin analysis
│   │   └── marketer.py         # Agent 3 — brand & creative output
│   ├── models/
│   │   ├── agent_schemas.py    # Pydantic schemas for all agent I/O
│   │   └── db_models.py        # SQLAlchemy session model
│   ├── tools/
│   │   └── web_search.py       # Brave Search two-step competitor finder
│   ├── alembic/                # Database migrations
│   ├── config.py               # pydantic-settings config loader
│   ├── database.py             # Async SQLAlchemy engine + session factory
│   ├── pipeline.py             # Sequential agent orchestrator (async generator)
│   └── main.py                 # FastAPI app + SSE endpoint
├── frontend/
│   ├── app/                    # Next.js App Router
│   ├── components/
│   │   ├── InputForm.tsx       # Location + business type dropdowns
│   │   ├── ProgressLog.tsx     # Live terminal-style log viewer
│   │   ├── ResultCards.tsx     # Research, financial, and creative results
│   │   └── SessionHistory.tsx  # Past session browser
│   ├── lib/
│   │   ├── useAgentStream.ts   # SSE streaming hook
│   │   └── useSessions.ts      # Session history fetching hook
│   └── types/pipeline.ts       # TypeScript interfaces mirroring Pydantic schemas
├── docker-compose.yml
└── docs/
    ├── analysis.md             # Architecture decisions and agent design
    └── design/                 # UI mockup reference
```

## API Endpoints

| Method | Path | Description |
|---|---|---|
| `POST` | `/api/run` | Run the 3-agent pipeline; streams SSE events |
| `GET` | `/api/sessions` | List past sessions (paginated) |
| `GET` | `/api/sessions/{id}` | Get full result for a session |
| `GET` | `/api/health` | Health check |

### SSE Event Types

```jsonc
// Progress log line
{ "type": "log", "agent": 1, "message": "Searching competitors..." }

// Pipeline complete
{ "type": "complete", "session_id": "uuid", "results": { ... } }

// Error
{ "type": "error", "message": "Something went wrong" }
```

## How the Brave Search Integration Works

The Researcher agent uses a two-step search strategy to stay within Brave's Free plan (1 req/sec):

1. **Discovery** — queries `"top best {biz_type} in {location} Surabaya recommended"` to find well-known business names.
2. **Detail** (after 1s delay) — searches extracted names together to fetch menu/price/review snippets.

If `BRAVE_SEARCH_API_KEY` is not set, the agent falls back to GPT's training knowledge.
