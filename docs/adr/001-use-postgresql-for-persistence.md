# ADR-001: Use PostgreSQL for Persistence

## Status
Accepted

## Context
The application needs a database that works in cloud deployment environments. Options considered:
- SQLite (file-based, simple but not ideal for cloud containers)
- PostgreSQL (managed services available on every cloud provider)
- MongoDB (document store, overkill for relational activity data)

## Decision
Use PostgreSQL with the `pg` Node.js driver.

## Consequences
- Works with free-tier managed services (Neon, Supabase, Railway)
- Supports concurrent connections from multiple instances
- Requires `DATABASE_URL` environment variable
- Schema migrations run at startup via `db.js`
