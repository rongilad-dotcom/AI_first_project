const express = require('express');
const crypto = require('crypto');
const { getPool } = require('../db');

const router = express.Router();

// Get all activities for the logged-in user
router.get('/', async (req, res) => {
  try {
    const pool = getPool();
    const result = await pool.query(
      'SELECT * FROM activities WHERE user_id = $1 ORDER BY date DESC',
      [req.user.id]
    );
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

// Create a new activity
router.post('/', async (req, res) => {
  const { title, distance_km, duration_minutes, date, notes } = req.body;

  if (!title || !distance_km || !duration_minutes || !date) {
    return res.status(400).json({ error: 'Title, distance, duration, and date are required' });
  }

  try {
    const pool = getPool();
    const result = await pool.query(
      `INSERT INTO activities (user_id, title, distance_km, duration_minutes, date, notes)
       VALUES ($1, $2, $3, $4, $5, $6) RETURNING *`,
      [req.user.id, title, distance_km, duration_minutes, date, notes || null]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

// Delete an activity
router.delete('/:id', async (req, res) => {
  try {
    const pool = getPool();
    const result = await pool.query(
      'DELETE FROM activities WHERE id = $1 AND user_id = $2 RETURNING id',
      [req.params.id, req.user.id]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({ error: 'Activity not found' });
    }

    res.json({ message: 'Activity deleted' });
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

// Share an activity (generate a public link)
router.post('/:id/share', async (req, res) => {
  try {
    const pool = getPool();
    const shareToken = crypto.randomBytes(16).toString('hex');

    const result = await pool.query(
      'UPDATE activities SET is_public = TRUE, share_token = $1 WHERE id = $2 AND user_id = $3 RETURNING id',
      [shareToken, req.params.id, req.user.id]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({ error: 'Activity not found' });
    }

    res.json({ shareUrl: `/shared/${shareToken}` });
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

// Unshare an activity
router.post('/:id/unshare', async (req, res) => {
  try {
    const pool = getPool();
    const result = await pool.query(
      'UPDATE activities SET is_public = FALSE, share_token = NULL WHERE id = $1 AND user_id = $2 RETURNING id',
      [req.params.id, req.user.id]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({ error: 'Activity not found' });
    }

    res.json({ message: 'Activity is now private' });
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;
