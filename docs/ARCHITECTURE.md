# AgentOps AI — Architecture & Safety Design

## 1. Multi-Agent LangGraph Workflow

AgentOps AI models incident response as a stateful directed graph (`backend/app/graph/workflow.py`):

1. **Monitoring Agent**: Calls `get_service_health()` and `get_service_metrics()`, evaluates alert thresholds, and classifies severity.
2. **Log Analysis Agent**: Calls `get_recent_logs()`, groups recurring error codes, and extracts factual log timestamps.
3. **Root Cause Analysis Agent**: Correlates monitoring metrics, alerts, logs, and similar historical incidents (Incident Memory) into a ranked root cause with confidence score and supporting evidence.
4. **Resolution Agent**: Queries ChromaDB (`retrieve_runbook()`) to cite operational runbooks and propose one allowlisted recovery tool with risk classification, expected result, verification procedure, and rollback guidance.
5. **Human-in-the-Loop Gate**: Pauses execution in `awaiting_approval` state until an operator explicitly clicks **APPROVE ACTION** or **REJECT ACTION**.
6. **Controlled Execution & Verification**: Executes only allowlisted simulated tools (`simulate_refresh_connection_pool`, `simulate_scale_service`, `simulate_restart_service`) and runs `verify_service_recovery()`.
7. **Reporting Agent**: Generates a structured chronological postmortem with preventive recommendations.

## 2. Safety & Security Controls

- **Zero Arbitrary Shell Execution**: Agents cannot execute shell commands, OS processes, or arbitrary code.
- **Strict Tool Allowlist**: All tools are predefined Python functions operating on simulated telemetry and SQLite records.
- **Evidence-Grounded Reasoning**: System prompts forbid fabricating evidence; Demo Mode provides deterministic, reproducible outputs when no API key is set.
- **Persistent Audit Trail**: Every agent execution, approval decision, recovery action, and postmortem is persisted in SQLite via SQLAlchemy.
