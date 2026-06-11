const express = require('express');
const { getPool } = require('../db');

const router = express.Router();

// Get a shared activity by token
router.get('/activities/:token', async (req, res) => {
  try {
    const pool = getPool();
    const result = await pool.query(
      `SELECT a.title, a.distance_km, a.duration_minutes, a.date, a.notes, a.created_at, u.username
       FROM activities a JOIN users u ON a.user_id = u.id
       WHERE a.share_token = $1 AND a.is_public = TRUE`,
      [req.params.token]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Shared activity not found' });
    }

    const activity = result.rows[0];
    const pace = (activity.duration_minutes / parseFloat(activity.distance_km)).toFixed(2);

    res.json({
      ...activity,
      pace_min_per_km: pace
    });
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

// Get all public activities (feed)
router.get('/feed', async (req, res) => {
  const limit = Math.min(parseInt(req.query.limit) || 20, 50);
  const offset = parseInt(req.query.offset) || 0;

  try {
    const pool = getPool();
    const result = await pool.query(
      `SELECT a.title, a.distance_km, a.duration_minutes, a.date, a.notes, a.share_token, a.created_at, u.username
       FROM activities a JOIN users u ON a.user_id = u.id
       WHERE a.is_public = TRUE
       ORDER BY a.created_at DESC
       LIMIT $1 OFFSET $2`,
      [limit, offset]
    );

    res.json({
      activities: result.rows.map(a => ({
        ...a,
        pace_min_per_km: (a.duration_minutes / parseFloat(a.distance_km)).toFixed(2)
      })),
      limit,
      offset
    });
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

// Get public stats for a user
router.get('/users/:username/stats', async (req, res) => {
  try {
    const pool = getPool();
    const result = await pool.query(
      `SELECT 
         COUNT(*) as total_runs,
         COALESCE(SUM(a.distance_km), 0) as total_distance_km,
         COALESCE(SUM(a.duration_minutes), 0) as total_duration_minutes,
         COALESCE(AVG(a.distance_km), 0) as avg_distance_km,
         COALESCE(AVG(a.duration_minutes), 0) as avg_duration_minutes
       FROM activities a JOIN users u ON a.user_id = u.id
       WHERE u.username = $1 AND a.is_public = TRUE`,
      [req.params.username]
    );

    if (result.rows[0].total_runs === '0') {
      return res.status(404).json({ error: 'No public activities found for this user' });
    }

    res.json({
      username: req.params.username,
      ...result.rows[0]
    });
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;
