# ADR-005: Vanilla HTML/CSS/JS Frontend

## Status
Accepted

## Context
The project aims for simplicity. Frontend framework options:
- React/Vue/Svelte (powerful but adds build tooling complexity)
- Vanilla HTML/CSS/JS (no build step, immediate deployability)

## Decision
Use vanilla HTML, CSS, and JavaScript served as static files from the Express server.

## Consequences
- Zero build step — static files served directly
- No framework lock-in
- Suitable for the current scope (single-page auth + activity management)
- May need migration to a framework if UI complexity grows significantly
