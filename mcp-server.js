const { Server } = require('@modelcontextprotocol/sdk/server/index.js');
const { StdioServerTransport } = require('@modelcontextprotocol/sdk/server/stdio.js');
const {
  CallToolRequestSchema,
  ListToolsRequestSchema
} = require('@modelcontextprotocol/sdk/types.js');
require('dotenv').config();
const { Pool } = require('pg');

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false
});

const server = new Server(
  { name: 'runtracker-mcp', version: '1.0.0' },
  { capabilities: { tools: {} } }
);

// Define available tools
server.setRequestHandler(ListToolsRequestSchema, async () => ({
  tools: [
    {
      name: 'get_public_feed',
      description: 'Get the latest public running activities from all users',
      inputSchema: {
        type: 'object',
        properties: {
          limit: { type: 'number', description: 'Max activities to return (1-50)', default: 10 }
        }
      }
    },
    {
      name: 'get_shared_activity',
      description: 'Get details of a shared running activity by its share token',
      inputSchema: {
        type: 'object',
        properties: {
          token: { type: 'string', description: 'The share token from the activity URL' }
        },
        required: ['token']
      }
    },
    {
      name: 'get_user_stats',
      description: 'Get public running statistics for a user by username',
      inputSchema: {
        type: 'object',
        properties: {
          username: { type: 'string', description: 'The username to look up' }
        },
        required: ['username']
      }
    },
    {
      name: 'search_activities',
      description: 'Search public activities by title keyword',
      inputSchema: {
        type: 'object',
        properties: {
          query: { type: 'string', description: 'Search keyword for activity titles' },
          limit: { type: 'number', description: 'Max results (1-20)', default: 10 }
        },
        required: ['query']
      }
    }
  ]
}));

// Handle tool calls
server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name, arguments: args } = request.params;

  try {
    switch (name) {
      case 'get_public_feed': {
        const limit = Math.min(args?.limit || 10, 50);
        const result = await pool.query(
          `SELECT a.title, a.distance_km, a.duration_minutes, a.date, a.notes, a.share_token, u.username
           FROM activities a JOIN users u ON a.user_id = u.id
           WHERE a.is_public = TRUE
           ORDER BY a.created_at DESC LIMIT $1`,
          [limit]
        );
        const activities = result.rows.map(a => ({
          ...a,
          pace_min_per_km: (a.duration_minutes / parseFloat(a.distance_km)).toFixed(2)
        }));
        return { content: [{ type: 'text', text: JSON.stringify(activities, null, 2) }] };
      }

      case 'get_shared_activity': {
        const result = await pool.query(
          `SELECT a.title, a.distance_km, a.duration_minutes, a.date, a.notes, u.username
           FROM activities a JOIN users u ON a.user_id = u.id
           WHERE a.share_token = $1 AND a.is_public = TRUE`,
          [args.token]
        );
        if (result.rows.length === 0) {
          return { content: [{ type: 'text', text: 'Activity not found or not public.' }] };
        }
        const activity = result.rows[0];
        activity.pace_min_per_km = (activity.duration_minutes / parseFloat(activity.distance_km)).toFixed(2);
        return { content: [{ type: 'text', text: JSON.stringify(activity, null, 2) }] };
      }

      case 'get_user_stats': {
        const result = await pool.query(
          `SELECT 
             COUNT(*) as total_runs,
             COALESCE(SUM(a.distance_km), 0) as total_distance_km,
             COALESCE(SUM(a.duration_minutes), 0) as total_duration_minutes,
             COALESCE(AVG(a.distance_km), 0) as avg_distance_km,
             COALESCE(AVG(a.duration_minutes), 0) as avg_duration_minutes
           FROM activities a JOIN users u ON a.user_id = u.id
           WHERE u.username = $1 AND a.is_public = TRUE`,
          [args.username]
        );
        const stats = { username: args.username, ...result.rows[0] };
        return { content: [{ type: 'text', text: JSON.stringify(stats, null, 2) }] };
      }

      case 'search_activities': {
        const limit = Math.min(args?.limit || 10, 20);
        const result = await pool.query(
          `SELECT a.title, a.distance_km, a.duration_minutes, a.date, a.share_token, u.username
           FROM activities a JOIN users u ON a.user_id = u.id
           WHERE a.is_public = TRUE AND a.title ILIKE $1
           ORDER BY a.date DESC LIMIT $2`,
          [`%${args.query}%`, limit]
        );
        return { content: [{ type: 'text', text: JSON.stringify(result.rows, null, 2) }] };
      }

      default:
        return { content: [{ type: 'text', text: `Unknown tool: ${name}` }], isError: true };
    }
  } catch (err) {
    return { content: [{ type: 'text', text: `Error: ${err.message}` }], isError: true };
  }
});

async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error('RunTracker MCP server running on stdio');
}

main().catch(err => {
  console.error('MCP server failed:', err);
  process.exit(1);
});
