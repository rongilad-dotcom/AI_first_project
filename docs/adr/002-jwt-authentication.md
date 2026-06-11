# ADR-002: JWT-Based Authentication

## Status
Accepted

## Context
Need a stateless authentication mechanism suitable for a REST API that can scale horizontally without shared session storage.

## Decision
Use JSON Web Tokens (JWT) with bcryptjs for password hashing.
- Tokens expire after 7 days
- Tokens are passed via `Authorization: Bearer <token>` header
- Secret is configured via `JWT_SECRET` environment variable

## Consequences
- No server-side session storage needed
- Tokens are self-contained and stateless
- Token revocation requires additional infrastructure (not implemented; acceptable for simplicity)
- Password hashing uses bcrypt with cost factor 10
