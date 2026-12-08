# Runbook: HTTP 500 Internal Server Error Troubleshooting

## Category
Application & API

## Severity Scope
Critical / High

## Symptoms
- Sudden increase in HTTP 500 responses (`http_5xx_rate > 2%`).
- Unhandled exceptions in request handlers, serialization failures, or downstream dependency timeouts.
- Correlated spikes in error logs with stack traces or `INTERNAL_SERVER_ERROR` codes.

## Diagnostic Steps
1. Call `get_service_health()` to determine whether the affected service is degraded or critical.
2. Call `get_recent_logs()` and group errors by `error_code` and exception type.
3. Correlate timestamps with recent deployments, database pool metrics, or upstream timeouts.

## Safe Remediation
- If caused by connection pool exhaustion, execute `simulate_refresh_connection_pool`.
- If caused by wedged worker state or memory corruption, execute `simulate_restart_service` after human approval.

## Verification Procedure
1. Confirm HTTP 500 rate returns below 0.5% via `verify_service_recovery()`.
2. Validate synthetic API health checks return HTTP 200.

## Rollback Guidance
If errors persist after remediation, roll back the most recent deployment artifact or isolate the failing route behind a circuit breaker.
