from datetime import datetime, timedelta, timezone
from typing import Dict, Optional
from sqlalchemy.orm import Session
from app.models.entities import Alert, Incident, LogEntry, Service


SCENARIO_CATALOG: Dict[str, Dict] = {
    "db_pool_exhaustion": {
        "default_service": "orders-api",
        "title": "[SIMULATED] Database Connection Pool Exhaustion on orders-api",
        "description": (
            "Simulated incident: Sudden spike in HTTP 500 responses accompanied by "
            "98% database connection pool utilization and connection wait timeouts."
        ),
        "severity": "critical",
        "service_updates": {
            "status": "critical",
            "availability_pct": 94.2,
            "latency_ms": 1480.0,
            "error_rate_pct": 18.4,
            "pool_utilization_pct": 98.5,
            "cpu_pct": 64.0,
            "memory_pct": 76.0,
        },
        "alerts": [
            {
                "source": "Prometheus",
                "severity": "critical",
                "title": "PostgreSQL Connection Pool Saturation > 95%",
                "metric_name": "db_pool_utilization_pct",
                "metric_value": 98.5,
                "threshold_value": 85.0,
            },
            {
                "source": "API Gateway",
                "severity": "critical",
                "title": "HTTP 500 Error Rate Spike",
                "metric_name": "http_500_rate_pct",
                "metric_value": 18.4,
                "threshold_value": 2.0,
            },
        ],
        "logs": [
            ("ERROR", "DB_POOL_EXHAUSTED", "QueuePool limit of size 50 overflow 10 reached; connection wait time 5012ms exceeded threshold"),
            ("ERROR", "HTTP_500", "POST /api/v1/orders failed with 500 Internal Server Error: TimeoutError acquiring DB session"),
            ("CRITICAL", "CONNECTION_WAIT_TIMEOUT", "Database connection wait queue depth reached 142 pending requests on primary-pg-01"),
            ("WARN", "SLOW_TRANSACTION", "Transaction tx_88412 held connection for 19400ms before timing out"),
            ("ERROR", "HTTP_500", "GET /api/v1/orders/summary returned 500: could not obtain connection within 5000ms"),
        ],
    },
    "api_latency": {
        "default_service": "checkout-gateway",
        "title": "[SIMULATED] Elevated API Latency & Queue Backpressure on checkout-gateway",
        "description": (
            "Simulated incident: P95 API response time surged above 1,850ms with "
            "growing request queue depth and worker thread saturation."
        ),
        "severity": "high",
        "service_updates": {
            "status": "degraded",
            "availability_pct": 98.9,
            "latency_ms": 1860.0,
            "error_rate_pct": 1.8,
            "pool_utilization_pct": 52.0,
            "cpu_pct": 91.5,
            "memory_pct": 79.0,
        },
        "alerts": [
            {
                "source": "Prometheus",
                "severity": "high",
                "title": "P95 API Latency Exceeded 1500ms SLA",
                "metric_name": "http_request_duration_p95_ms",
                "metric_value": 1860.0,
                "threshold_value": 500.0,
            },
            {
                "source": "Ingress Controller",
                "severity": "high",
                "title": "Upstream Request Queue Growth",
                "metric_name": "request_queue_depth",
                "metric_value": 248.0,
                "threshold_value": 75.0,
            },
        ],
        "logs": [
            ("WARN", "SLOW_REQUEST_WARNING", "POST /api/v1/checkout/calculate took 1920ms (SLA target: 300ms)"),
            ("WARN", "QUEUE_BACKPRESSURE", "Worker queue depth at 248 requests; 2/2 replicas operating at 91.5% CPU"),
            ("ERROR", "WORKER_SATURATION", "Uvicorn worker pool saturated; incoming requests experiencing 1400ms queue wait"),
            ("WARN", "SLOW_REQUEST_WARNING", "GET /api/v1/checkout/shipping-rates took 1780ms due to thread-pool contention"),
        ],
    },
    "service_unavailable": {
        "default_service": "auth-service",
        "title": "[SIMULATED] HTTP 503 Service Unavailable on auth-service",
        "description": (
            "Simulated incident: auth-service is returning HTTP 503 errors and failing "
            "readiness health checks across ingress nodes."
        ),
        "severity": "critical",
        "service_updates": {
            "status": "critical",
            "availability_pct": 72.4,
            "latency_ms": 3200.0,
            "error_rate_pct": 27.6,
            "pool_utilization_pct": 30.0,
            "cpu_pct": 14.0,
            "memory_pct": 88.0,
        },
        "alerts": [
            {
                "source": "Kubernetes Ingress",
                "severity": "critical",
                "title": "HTTP 503 Service Unavailable Surge",
                "metric_name": "http_503_rate_pct",
                "metric_value": 27.6,
                "threshold_value": 1.0,
            },
            {
                "source": "Health Prober",
                "severity": "critical",
                "title": "Readiness Probe /healthz Failed 5 Consecutive Times",
                "metric_name": "healthcheck_success_pct",
                "metric_value": 0.0,
                "threshold_value": 99.0,
            },
        ],
        "logs": [
            ("CRITICAL", "HEALTHCHECK_FAILED", "Readiness probe GET /healthz failed: connection refused on port 8080"),
            ("ERROR", "HTTP_503", "Ingress returned 503 Service Unavailable for POST /api/v1/auth/token: no healthy upstream"),
            ("CRITICAL", "WORKER_UNRESPONSIVE", "Main event loop blocked or worker process exited unexpectedly (exit code 137)"),
            ("ERROR", "HTTP_503", "Upstream auth-service marked unhealthy by load balancer after 5 failed probes"),
        ],
    },
}


def generate_simulated_incident(
    db: Session,
    scenario_type: str,
    service_name: Optional[str] = None,
) -> Incident:
    spec = SCENARIO_CATALOG[scenario_type]
    target_service_name = service_name or spec["default_service"]

    service = db.query(Service).filter(Service.name == target_service_name).first()
    if not service:
        service = db.query(Service).first()
    if not service:
        raise ValueError("No services registered in database")

    now = datetime.now(timezone.utc)
    for k, v in spec["service_updates"].items():
        setattr(service, k, v)
    service.last_checked_at = now

    existing_count = db.query(Incident).count()
    incident_key = f"INC-{1001 + existing_count}"

    incident = Incident(
        incident_key=incident_key,
        title=spec["title"],
        description=spec["description"],
        scenario_type=scenario_type,
        severity=spec["severity"],
        status="open",
        is_simulated=True,
        service_id=service.id,
    )
    db.add(incident)
    db.flush()

    for idx, alert_spec in enumerate(spec["alerts"]):
        db.add(
            Alert(
                incident_id=incident.id,
                service_id=service.id,
                source=alert_spec["source"],
                severity=alert_spec["severity"],
                title=f"[SIMULATED] {alert_spec['title']}",
                metric_name=alert_spec["metric_name"],
                metric_value=alert_spec["metric_value"],
                threshold_value=alert_spec["threshold_value"],
                is_simulated=True,
                triggered_at=now - timedelta(seconds=(len(spec["alerts"]) - idx) * 15),
            )
        )

    for idx, (level, code, msg) in enumerate(spec["logs"]):
        db.add(
            LogEntry(
                incident_id=incident.id,
                service_id=service.id,
                level=level,
                error_code=code,
                message=f"[SIMULATED] {msg}",
                metadata_json={"service": service.name, "simulated": True},
                is_simulated=True,
                timestamp=now - timedelta(seconds=(len(spec["logs"]) - idx) * 8),
            )
        )

    db.commit()
    db.refresh(incident)
    return incident
