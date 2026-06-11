require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');
const { migrate, getPool } = require('./db');
const authMiddleware = require('./middleware/auth');
const authRoutes = require('./routes/auth');
const activityRoutes = require('./routes/activities');
const publicRoutes = require('./routes/public');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/activities', authMiddleware, activityRoutes);
app.use('/api/public', publicRoutes);

// Serve shared activity page
app.get('/shared/:token', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'shared.html'));
});

// Serve main app
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Start server
async function start() {
  await migrate();
  app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

// Export for testing
module.exports = { app, start };

if (require.main === module) {
  start().catch(err => {
    console.error('Failed to start server:', err);
    process.exit(1);
  });
}
