# AgentOps AI — Autonomous IT Operations Engineer

> **From Incident Chaos to Intelligent Resolution.**
> Your AI-powered autonomous IT operations engineer.

AgentOps AI is a production-style MVP platform that helps engineering teams detect incidents, investigate failures, identify evidence-backed root causes, retrieve operational runbooks via RAG, and execute human-approved recovery safely.

---

## Problem Statement

Modern IT operations face four recurring bottlenecks:
1. **Alert Overload** across disconnected monitoring systems.
2. **Fragmented Visibility** between logs, metrics, and service health.
3. **Slow Root Cause Analysis** requiring manual correlation.
4. **Risky Recovery** when uncontrolled automation runs without human oversight.

---

## Key Features

- **Public Startup Website (`/`, `/platform`, `/architecture`, `/agents`)**: Modern SaaS presentation with interactive agent cards, workflow visualization, and live hero dashboard preview.
- **Enterprise Operations Dashboard (`/dashboard`)**: Real-time KPIs, incident trend & severity charts, service health matrix, and one-click incident simulation.
- **LangGraph Multi-Agent Engine**: Five specialized agents (**Monitoring**, **Log Analysis**, **Root Cause Analysis**, **Resolution**, **Reporting**) collaborating over shared state.
- **LLM Provider Abstraction**: Supports **Google Gemini API**, **OpenAI API**, and a deterministic **DEMO MODE** when no API key is configured.
- **ChromaDB RAG Knowledge Base**: Indexes 8 Markdown operational runbooks for semantic retrieval and citation.
- **Human-in-the-Loop Approval Gate**: Enforces explicit operator approval/rejection before executing any allowlisted simulated recovery tool, followed by automated verification.
- **Advanced Capabilities**: Incident Memory & Similar Incident Detection, Evidence-Grounded AI Investigation Chat, Automated Postmortems, and an AI Evaluation Suite.

---

## System Architecture

```text
Monitoring Inputs (Health, Latency, Error Rate, DB Pool)
        │
        ▼
Data Collection Layer (Alerts, Logs, Service Telemetry)
        │
        ▼
Central AI Orchestrator (LangGraph StateGraph)
   ├── Monitoring Agent
   ├── Log Analysis Agent
   ├── Root Cause Analysis Agent (+ Incident Memory)
   └── Resolution Agent (ChromaDB RAG Runbooks)
        │
        ▼
Human Approval Gate (APPROVE ACTION / REJECT ACTION)
        │
        ▼
Controlled Recovery Tools (Allowlisted Simulated Actions)
        │
        ▼
Recovery Verification & Reporting Agent (Postmortem)
```

---

## Technology Stack

- **Backend**: Python, FastAPI, SQLAlchemy, SQLite, LangGraph, ChromaDB, PyJWT, Bcrypt
- **LLM Integration**: Google Gemini (`google-genai`), OpenAI (`openai`), Deterministic Demo Mode
- **Frontend**: React, TypeScript, Vite, Tailwind CSS, Recharts, Lucide Icons
- **Testing**: Pytest, FastAPI TestClient

---

## Installation & Local Run Commands

### 1. Clone & Configure Environment

```bash
git clone https://github.com/Rethinavel-SK/ISAI-HACKATHON.git
cd ISAI-HACKATHON
cp .env.example .env
```

Edit `.env` to optionally configure `LLM_PROVIDER=gemini` (with `GEMINI_API_KEY`) or `LLM_PROVIDER=openai` (with `OPENAI_API_KEY`). Without keys, the platform runs in deterministic `DEMO MODE`.

### 2. Run Backend (FastAPI)

```bash
cd backend
python -m venv .venv
# Windows PowerShell:
.\.venv\Scripts\Activate.ps1
# macOS/Linux:
# source .venv/bin/activate

pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

API docs available at: `http://localhost:8000/docs`

### 3. Run Frontend (React + Vite)

```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173` in your browser.

### 4. Run Backend Tests

```bash
cd backend
.\.venv\Scripts\pytest -v
```

---

## Demo Workflow

1. Open `/dashboard` and click **Simulate DB Pool Exhaustion** (or **API Latency** / **HTTP 503**).
2. Inspect the generated alerts, logs, and the 4-step LangGraph investigation output.
3. Review the **Root Cause Analysis** evidence and **RAG Runbook Citations**.
4. In the **Human-in-the-Loop Approval Gate**, click **APPROVE ACTION**.
5. Observe simulated recovery execution, health verification, and the generated **Postmortem**.
6. Ask follow-up questions in **AI Investigation Chat** or run the **AI Evaluation Suite** at `/dashboard/evaluation`.

---

## API Documentation

| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/api/health` | Service health & active LLM mode |
| `GET` | `/api/dashboard` | Live dashboard KPIs, charts, services, incidents |
| `GET` | `/api/incidents` | List all incidents |
| `GET` | `/api/incidents/{id}` | Full incident detail, logs, agents, recommendations |
| `POST` | `/api/incidents/simulate` | Trigger simulated incident + optional auto-investigate |
| `POST` | `/api/incidents/{id}/investigate` | Run/re-run LangGraph multi-agent workflow |
| `POST` | `/api/incidents/{id}/approve` | Approve & execute allowlisted recovery + verify |
| `POST` | `/api/incidents/{id}/reject` | Reject recommended recovery action |
| `POST` | `/api/incidents/{id}/verify` | Verify service health recovery |
| `POST` | `/api/incidents/{id}/chat` | Evidence-grounded AI investigation Q&A |
| `GET` | `/api/services` | List monitored services |
| `GET` | `/api/runbooks` | List operational runbooks |
| `POST` | `/api/runbooks/search` | Semantic ChromaDB runbook retrieval |
| `GET` | `/api/postmortems` | List generated postmortem reports |
| `POST` | `/api/evaluation/run` | Run AI evaluation benchmark suite |

---

## Limitations & Future Scope

- **Simulated Telemetry & Recovery**: All incident telemetry and recovery actions in this MVP are safely simulated; production deployment would connect to live Prometheus, Kubernetes, and PagerDuty webhooks.
- **Future Scope**: Role-based approval policies, Slack/Teams interactive approval bots, and PostgreSQL + pgvector production clustering.

---

## License

MIT License — see [LICENSE](LICENSE).
