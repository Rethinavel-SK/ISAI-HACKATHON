# Runbook: Database Connection Timeout Procedures

## Category
Database & Persistence

## Severity Scope
Critical / High

## Symptoms
- Queries or connection acquisitions time out (`CONNECTION_TIMEOUT`, `SQLSTATE 08006`).
- Elevated `db_connection_wait_ms` and blocked application worker threads.
- Cascading HTTP 500 or 504 errors on read/write endpoints.

## Diagnostic Steps
1. Check `get_service_metrics()` for `pool_utilization_pct` and `latency_ms`.
2. Check `get_recent_logs()` for timeout patterns and affected database hostnames.
3. Determine if the timeout is caused by pool exhaustion or network partition.

## Safe Remediation
- **Recommended Action**: `simulate_refresh_connection_pool`
- **Risk Classification**: Low (clears stale/half-open sockets in the pool).
- **Expected Result**: Stale connections are recycled and query latency normalizes.

## Verification Procedure
1. Run `verify_service_recovery()` to confirm `pool_utilization_pct < 50%` and zero timeout logs.

## Rollback Guidance
If timeouts continue after pool refresh, verify primary DB reachability and switch read traffic to a healthy read replica.
