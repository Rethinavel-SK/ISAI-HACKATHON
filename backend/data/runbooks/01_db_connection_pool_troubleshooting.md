# Runbook: Database Connection Pool Troubleshooting

## Category
Database & Persistence

## Severity Scope
Critical / High

## Symptoms
- HTTP 500 Internal Server Error spikes on API endpoints that query PostgreSQL or relational stores.
- Connection pool utilization exceeds 90% (e.g., `db_pool_utilization_pct > 90`).
- Application logs report `QueuePool limit reached`, `TimeoutError: connection wait exceeded`, or `could not obtain connection within 5000ms`.
- Elevated connection wait time (`db_connection_wait_ms > 1000ms`).

## Diagnostic Steps
1. Inspect `get_service_metrics()` for `pool_utilization_pct` and `error_rate_pct`.
2. Inspect `get_recent_logs()` for `DB_POOL_EXHAUSTED` or `CONNECTION_WAIT_TIMEOUT` errors.
3. Verify whether a long-running transaction or leaked connection is holding pool slots.
4. Check downstream database health before restarting application pods.

## Safe Remediation
- **Recommended Action**: `simulate_refresh_connection_pool`
- **Risk Classification**: Low (gracefully drains idle/stale connections and resets pool slots without dropping active committed transactions).
- **Expected Result**: Pool utilization drops below 40%, connection wait times normalize under 50ms, and HTTP 500 errors cease.

## Verification Procedure
1. Run `verify_service_recovery()` to confirm `pool_utilization_pct < 50%` and `error_rate_pct < 0.5%`.
2. Monitor `/healthz` and database readiness probes for 2 consecutive intervals.

## Rollback Guidance
If pool refresh does not stabilize utilization within 60 seconds, escalate to database failover or temporarily throttle non-critical background workers.
