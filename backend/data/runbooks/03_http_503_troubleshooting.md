# Runbook: HTTP 503 Service Unavailable Troubleshooting

## Category
Availability & Ingress

## Severity Scope
Critical

## Symptoms
- Load balancer or ingress returns HTTP 503 Service Unavailable.
- Readiness and liveness health checks fail (`health_check_status = FAILED`).
- Zero healthy upstream endpoints or worker processes unresponsive.
- Logs show `SERVICE_UNAVAILABLE`, `UPSTREAM_CONNECT_FAILED`, or `HEALTHCHECK_TIMEOUT`.

## Diagnostic Steps
1. Call `get_service_health()` to confirm availability percentage and failing health probes.
2. Review `get_recent_logs()` for crash loops, OOM kills, or port binding failures.
3. Check CPU and memory saturation in `get_service_metrics()`.

## Safe Remediation
- **Recommended Action**: `simulate_restart_service`
- **Risk Classification**: Medium (briefly cycles the service instance; active in-flight requests may retry).
- **Expected Result**: Service process restarts cleanly, health probes pass, and availability returns to >= 99.9%.

## Verification Procedure
1. Execute `verify_service_recovery()` to confirm service status is `healthy` and availability >= 99.9%.
2. Confirm HTTP 503 rate drops to 0%.

## Rollback Guidance
If the restarted service immediately fails health checks again, divert traffic to the standby region and inspect container startup logs.
