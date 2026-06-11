# ADR-004: MCP Server for AI Assistant Integration

## Status
Accepted

## Context
AI assistants (GitHub Copilot, Claude, etc.) benefit from structured access to application data via the Model Context Protocol (MCP).

## Decision
Provide a standalone MCP server (`mcp-server.js`) that:
- Runs over stdio transport
- Exposes read-only tools for public data (feed, shared activities, user stats, search)
- Connects directly to the same PostgreSQL database
- Does not expose private/authenticated data

## Consequences
- AI assistants can query public running data without API keys
- MCP server is a separate process; does not affect the web server
- Only public data is exposed — no authentication bypass risk
- Requires `@modelcontextprotocol/sdk` dependency
