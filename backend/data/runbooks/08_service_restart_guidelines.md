# Runbook: Service Restart Guidelines

## Category
Controlled Remediation

## Severity Scope
Critical / High

## Pre-Conditions
1. Root cause evidence confirms a wedged process, unresponsive health probe, or unrecoverable worker state.
2. Alternative non-disruptive actions (e.g., pool refresh or horizontal scaling) have been evaluated.
3. Explicit human-in-the-loop approval has been recorded in the audit log.

## Safety Controls
- Only allowlisted `simulate_restart_service` may be invoked.
- Arbitrary shell commands (`rm`, `kill -9`, raw SSH) are strictly prohibited.
- Post-restart `verify_service_recovery()` is mandatory before marking an incident resolved.

## Verification Procedure
1. Confirm service status transitions to `healthy`.
2. Confirm `availability_pct >= 99.9`, `error_rate_pct < 0.5`, and `latency_ms < 200`.

## Rollback Guidance
If the service fails to pass health probes within 30 seconds of restart, mark recovery as failed and escalate to manual rollback of the latest release.
