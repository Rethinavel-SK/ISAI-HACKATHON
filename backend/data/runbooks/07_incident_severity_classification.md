# Runbook: Incident Severity Classification

## Category
Operations Governance

## Severity Scope
All

## Classification Matrix
- **Critical (SEV-1)**: Total service outage, HTTP 503 > 5%, availability < 95%, or customer-facing core checkout/auth failure. Immediate investigation and human-approved remediation required.
- **High (SEV-2)**: Significant degradation, HTTP 500 spikes, DB pool exhaustion > 85%, or P95 latency > 800ms.
- **Medium (SEV-3)**: Localized performance degradation, non-critical worker delay, or elevated retry rates without user-facing outage.
- **Low (SEV-4)**: Informational anomalies or transient single-node blips that self-heal.

## Escalation Policy
All Critical and High incidents trigger the full multi-agent investigation pipeline and require explicit human approval before any recovery action is executed.
