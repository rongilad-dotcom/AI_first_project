# ADR-003: Public API and Activity Sharing via Tokens

## Status
Accepted

## Context
Users want to share individual running activities with non-authenticated viewers. The system also needs a public feed for discoverability.

## Decision
- Each shared activity gets a cryptographically random 32-character hex token
- Public API endpoints (`/api/public/*`) require no authentication
- Sharing is opt-in per activity; users can revoke at any time
- Public feed is paginated with configurable limit (max 50)

## Consequences
- Share URLs are unguessable (128-bit random tokens)
- No access control needed on public endpoints
- Users retain full control over what is public
- Feed endpoint could face abuse at scale (rate limiting not yet implemented)
