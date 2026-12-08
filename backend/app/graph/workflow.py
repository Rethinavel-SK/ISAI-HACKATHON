from typing import Any, Dict, TypedDict
from langgraph.graph import END, START, StateGraph
from sqlalchemy.orm import Session
from app.agents.specialized import (
    run_log_analysis_agent,
    run_monitoring_agent,
    run_rca_agent,
    run_reporting_agent,
    run_resolution_agent,
)
from app.models.entities import AgentExecution, Incident


class InvestigationState(TypedDict, total=False):
    incident_id: int
    monitoring_data: Dict[str, Any]
    log_data: Dict[str, Any]
    rca_data: Dict[str, Any]
    resolution_data: Dict[str, Any]
    error: str
    retries: int


def run_investigation_graph(db: Session, incident: Incident) -> Dict[str, Any]:
    """Execute the stateful LangGraph multi-agent investigation up to Human Approval."""
    # Clear previous agent executions if re-running investigation
    db.query(AgentExecution).filter(AgentExecution.incident_id == incident.id).delete()
    incident.status = "investigating"
    db.commit()

    def monitoring_node(state: InvestigationState) -> InvestigationState:
        data = run_monitoring_agent(db, incident)
        return {"monitoring_data": data}

    def log_analysis_node(state: InvestigationState) -> InvestigationState:
        data = run_log_analysis_agent(db, incident)
        return {"log_data": data}

    def rca_node(state: InvestigationState) -> InvestigationState:
        data = run_rca_agent(
            db,
            incident,
            monitoring_data=state.get("monitoring_data", {}),
            log_data=state.get("log_data", {}),
        )
        return {"rca_data": data}

    def resolution_node(state: InvestigationState) -> InvestigationState:
        data = run_resolution_agent(
            db,
            incident,
            rca_data=state.get("rca_data", {}),
        )
        return {"resolution_data": data}

    def should_continue_after_monitoring(state: InvestigationState) -> str:
        if state.get("error"):
            return "end"
        return "log_analysis"

    builder = StateGraph(InvestigationState)
    builder.add_node("monitoring", monitoring_node)
    builder.add_node("log_analysis", log_analysis_node)
    builder.add_node("rca", rca_node)
    builder.add_node("resolution", resolution_node)

    builder.add_edge(START, "monitoring")
    builder.add_conditional_edges(
        "monitoring",
        should_continue_after_monitoring,
        {"log_analysis": "log_analysis", "end": END},
    )
    builder.add_edge("log_analysis", "rca")
    builder.add_edge("rca", "resolution")
    builder.add_edge("resolution", END)

    graph = builder.compile()
    final_state = graph.invoke({"incident_id": incident.id, "retries": 0})
    db.commit()
    db.refresh(incident)
    return final_state


def finalize_postmortem(db: Session, incident: Incident):
    """Run Reporting Agent after recovery verification."""
    return run_reporting_agent(db, incident)
