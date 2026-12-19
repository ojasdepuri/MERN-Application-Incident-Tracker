# Known limitations

- Accounts have no roles, invitations, email verification, password reset, or tenant/workspace isolation; all registered users share the same incident data.
- Updates are request/response only; there are no WebSocket or server-sent-event notifications.
- The alert webhook accepts one simplified JSON payload shape and does not verify signatures or deduplicate alerts. It requires a signed-in user session, so external monitoring systems need a service-token integration before direct production use.
- Status changes follow a fixed workflow (`open` → `investigating` → `resolved`, with `resolved` → `investigating` to reopen). Per-team custom workflows are not supported.
- The seeded data is representative sample data, not production telemetry.
- The UI is English-only and has no audit export, attachments, or incident assignment feature.
- Statistics are computed when requested and are not cached; very large collections may need targeted indexes or pre-aggregation.
- The Docker Compose setup is intended for local evaluation, not hardened production operation. Configure TLS, secrets, backups, and monitoring for deployment.
