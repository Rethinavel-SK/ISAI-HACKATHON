# Runbook: API Latency Investigation

## Category
Performance & Scaling

## Severity Scope
High / Medium

## Symptoms
- P95/P99 API response times exceed SLA thresholds (`latency_ms > 800ms`).
- Request queue depth grows steadily (`request_queue_depth > 150`).
- Logs contain `SLOW_REQUEST_WARNING`, `WORKER_SATURATION`, or `QUEUE_BACKPRESSURE`.
- CPU utilization elevated above 80% without immediate 5xx failures.

## Diagnostic Steps
1. Inspect `get_service_metrics()` for `latency_ms`, `cpu_pct`, and queue depth trends.
2. Inspect `get_recent_logs()` for slow query warnings, thread-pool starvation, or upstream latency.
3. Distinguish between CPU/worker saturation (requires scaling) and downstream DB lock contention.

## Safe Remediation
- **Recommended Action**: `simulate_scale_service`
- **Risk Classification**: Low (adds horizontal replica capacity to absorb queued traffic).
- **Expected Result**: Request queue drains, P95 latency drops below 150ms, and CPU utilization normalizes under 55%.

## Verification Procedure
1. Run `verify_service_recovery()` to verify `latency_ms < 200ms` and `cpu_pct < 65%`.
2. Confirm queue depth returns to baseline.

## Rollback Guidance
If horizontal scaling increases downstream database contention, scale replicas back down and enable rate limiting on non-essential endpoints.
