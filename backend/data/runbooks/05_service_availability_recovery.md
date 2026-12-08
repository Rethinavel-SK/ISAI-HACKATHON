# Runbook: Service Availability Recovery

## Category
Availability & Resilience

## Severity Scope
Critical / High

## Symptoms
- Service availability drops below 99.5% (`availability_pct < 99.5`).
- Continuous failed readiness probes or dropped connections from load balancer.
- Dependent microservices reporting upstream connection errors.

## Diagnostic Steps
1. Call `get_service_health()` across the affected service and its upstream dependencies.
2. Call `get_recent_logs()` to determine if the failure is a process crash, resource exhaustion, or configuration drift.
3. Verify whether a controlled restart or replica scale-out is safer.

## Safe Remediation
- **Recommended Action**: `simulate_restart_service`
- **Risk Classification**: Medium (briefly cycles the service worker; requires human approval before execution).
- **Expected Result**: Service returns to `healthy` state with availability >= 99.9% and error rate < 0.5%.

## Verification Procedure
1. Execute `verify_service_recovery()` and confirm all health checks pass.
2. Confirm no new critical alerts fire for 5 minutes.

## Rollback Guidance
If service availability remains degraded after restart, fail over to the secondary availability zone and page the service owner.
