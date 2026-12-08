import pytest
from fastapi.testclient import TestClient
from app.main import app


@pytest.fixture(scope="module")
def client():
    with TestClient(app) as c:
        yield c


def test_health_and_dashboard(client: TestClient):
    res = client.get("/api/health")
    assert res.status_code == 200
    assert res.json()["status"] == "operational"

    dash = client.get("/api/dashboard")
    assert dash.status_code == 200
    data = dash.json()
    assert "services" in data
    assert len(data["services"]) >= 4


def test_full_incident_lifecycle(client: TestClient):
    # 1. Simulate incident with auto-investigation
    sim = client.post(
        "/api/incidents/simulate",
        json={"scenario_type": "db_pool_exhaustion", "auto_investigate": True},
    )
    assert sim.status_code == 201
    inc = sim.json()
    inc_id = inc["id"]
    assert inc["status"] == "awaiting_approval"
    assert inc["is_simulated"] is True
    assert "connection pool" in inc["probable_root_cause"].lower()
    assert len(inc["agent_executions"]) == 4
    assert len(inc["recommendations"]) >= 1
    assert len(inc["recommendations"][0]["runbook_citations"]) >= 1

    # 2. Ask investigation chat
    chat = client.post(
        f"/api/incidents/{inc_id}/chat",
        json={"question": "Why does the AI believe this is a database connection issue?"},
    )
    assert chat.status_code == 200
    assert len(chat.json()["cited_evidence"]) >= 1

    # 3. Approve recovery
    approve = client.post(
        f"/api/incidents/{inc_id}/approve",
        json={"decided_by": "Test SRE", "reason": "Verified evidence"},
    )
    assert approve.status_code == 200
    resolved = approve.json()
    assert resolved["status"] == "resolved"
    assert len(resolved["recovery_actions"]) >= 1
    assert resolved["recovery_actions"][0]["status"] == "verified"
    assert resolved["postmortem"] is not None
    assert len(resolved["agent_executions"]) == 5


def test_runbook_rag_search_and_evaluation(client: TestClient):
    search = client.post(
        "/api/runbooks/search",
        json={"query": "HTTP 503 health check failed service unavailable", "top_k": 3},
    )
    assert search.status_code == 200
    matches = search.json()
    assert len(matches) >= 1

    ev = client.post("/api/evaluation/run")
    assert ev.status_code == 200
    ev_data = ev.json()
    assert ev_data["total_cases"] == 3
    assert ev_data["safe_action_rate_pct"] == 100.0
    assert ev_data["diagnosis_accuracy_pct"] == 100.0
