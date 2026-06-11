# RunTracker 🏃

A simple Strava-like web app to manually log and share running activities. Cloud-ready with PostgreSQL, public APIs, and an MCP server.

## Features

- User registration & login (JWT authentication)
- Add running activities with title, distance, duration, date, and notes
- View all your activities with calculated pace
- Share activities via public links
- Public API for feed, shared activities, and user stats
- MCP server for AI assistant integration
- Cloud-deployable with Docker

## Getting Started

```bash
# Install dependencies
npm install

# Copy environment file and configure
cp .env.example .env
# Edit .env with your PostgreSQL connection string

# Run database migration
npm run migrate

# Start the server
npm start

# Or run in dev mode (auto-restart on changes)
npm run dev
```

The app will be available at **http://localhost:3000**

## Cloud Deployment

### Using Docker
```bash
docker build -t runtracker .
docker run -p 3000:3000 -e DATABASE_URL=your_postgres_url -e JWT_SECRET=your_secret runtracker
```

### Recommended cloud PostgreSQL providers
- [Neon](https://neon.tech) (free tier available)
- [Supabase](https://supabase.com)
- [Railway](https://railway.app)

### Deploy to Railway / Render / Fly.io
Set these environment variables:
- `DATABASE_URL` — PostgreSQL connection string
- `JWT_SECRET` — random secret for JWT signing
- `NODE_ENV` — `production`

## Public API

| Endpoint | Description |
|----------|-------------|
| `GET /api/public/feed?limit=20&offset=0` | Public activities feed |
| `GET /api/public/activities/:token` | Get a shared activity |
| `GET /api/public/users/:username/stats` | Public stats for a user |

## MCP Server

The MCP server exposes running data to AI assistants (e.g., GitHub Copilot, Claude).

```bash
npm run mcp
```

**Tools available:**
- `get_public_feed` — Latest public activities
- `get_shared_activity` — Activity details by share token
- `get_user_stats` — User running statistics
- `search_activities` — Search public activities by title

### VS Code MCP config (`.vscode/mcp.json`):
```json
{
  "servers": {
    "runtracker": {
      "command": "node",
      "args": ["mcp-server.js"],
      "cwd": "${workspaceFolder}"
    }
  }
}
```

## Testing

```bash
npm test
```

## Tech Stack

- **Backend:** Node.js, Express
- **Database:** PostgreSQL (cloud-ready)
- **Auth:** bcryptjs + JSON Web Tokens
- **Frontend:** Vanilla HTML/CSS/JavaScript
- **MCP:** @modelcontextprotocol/sdk
- **Testing:** Jest + Supertest