from pathlib import Path
from sqlalchemy.orm import Session
from app.models.entities import Service, User
from app.rag.knowledge_base import get_knowledge_base
from app.services.auth import hash_password


INITIAL_SERVICES = [
    {
        "name": "orders-api",
        "display_name": "Orders API",
        "description": "Core order ingestion and fulfillment microservice backed by PostgreSQL.",
        "owner_team": "Commerce Platform",
        "status": "healthy",
        "availability_pct": 99.98,
        "latency_ms": 44.0,
        "error_rate_pct": 0.04,
        "pool_utilization_pct": 28.0,
        "cpu_pct": 32.0,
        "memory_pct": 49.0,
    },
    {
        "name": "checkout-gateway",
        "display_name": "Checkout Gateway",
        "description": "High-throughput checkout orchestration and pricing edge gateway.",
        "owner_team": "Payments & Edge",
        "status": "healthy",
        "availability_pct": 99.99,
        "latency_ms": 58.0,
        "error_rate_pct": 0.02,
        "pool_utilization_pct": 22.0,
        "cpu_pct": 38.0,
        "memory_pct": 51.0,
    },
    {
        "name": "auth-service",
        "display_name": "Identity & Auth Service",
        "description": "JWT issuance, OAuth2 token exchange, and session verification service.",
        "owner_team": "Security Infrastructure",
        "status": "healthy",
        "availability_pct": 99.99,
        "latency_ms": 29.0,
        "error_rate_pct": 0.01,
        "pool_utilization_pct": 18.0,
        "cpu_pct": 24.0,
        "memory_pct": 41.0,
    },
    {
        "name": "inventory-worker",
        "display_name": "Inventory Sync Worker",
        "description": "Asynchronous stock reservation and warehouse event consumer.",
        "owner_team": "Supply Chain SRE",
        "status": "healthy",
        "availability_pct": 99.95,
        "latency_ms": 71.0,
        "error_rate_pct": 0.06,
        "pool_utilization_pct": 34.0,
        "cpu_pct": 41.0,
        "memory_pct": 56.0,
    },
]


def seed_initial_data(db: Session) -> None:
    for svc_data in INITIAL_SERVICES:
        existing = db.query(Service).filter(Service.name == svc_data["name"]).first()
        if not existing:
            db.add(Service(**svc_data))

    demo_email = "sre@agentops.ai"
    if not db.query(User).filter(User.email == demo_email).first():
        db.add(
            User(
                email=demo_email,
                full_name="Alex Rivera",
                role="Principal SRE",
                hashed_password=hash_password("AgentOps2026!"),
                is_active=True,
            )
        )

    db.commit()

    runbooks_dir = Path(__file__).resolve().parents[2] / "data" / "runbooks"
    kb = get_knowledge_base()
    kb.sync_from_directory(db, runbooks_dir)
