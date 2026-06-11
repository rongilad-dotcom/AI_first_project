const request = require('supertest');

const mockPoolInstance = {
  query: jest.fn(),
  connect: jest.fn().mockResolvedValue({ query: jest.fn(), release: jest.fn() }),
  end: jest.fn()
};

jest.mock('pg', () => ({
  Pool: jest.fn(() => mockPoolInstance)
}));

jest.mock('../db', () => ({
  getPool: () => mockPoolInstance,
  migrate: jest.fn().mockResolvedValue()
}));

const { app } = require('../server');

describe('Public API Routes', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('GET /api/public/activities/:token', () => {
    it('should return a shared activity', async () => {
      mockPoolInstance.query.mockResolvedValueOnce({
        rows: [{
          title: 'Morning Run',
          distance_km: '5.00',
          duration_minutes: 30,
          date: '2026-06-10',
          notes: 'Great run!',
          username: 'testuser',
          created_at: '2026-06-10T08:00:00Z'
        }]
      });

      const res = await request(app).get('/api/public/activities/abc123token');

      expect(res.status).toBe(200);
      expect(res.body.title).toBe('Morning Run');
      expect(res.body.username).toBe('testuser');
      expect(res.body.pace_min_per_km).toBe('6.00');
    });

    it('should return 404 for invalid token', async () => {
      mockPoolInstance.query.mockResolvedValueOnce({ rows: [] });

      const res = await request(app).get('/api/public/activities/invalidtoken');

      expect(res.status).toBe(404);
      expect(res.body.error).toBe('Shared activity not found');
    });
  });

  describe('GET /api/public/feed', () => {
    it('should return public activities feed', async () => {
      mockPoolInstance.query.mockResolvedValueOnce({
        rows: [
          { title: 'Run 1', distance_km: '5.00', duration_minutes: 30, date: '2026-06-10', share_token: 'tok1', username: 'user1', notes: null, created_at: '2026-06-10T08:00:00Z' },
          { title: 'Run 2', distance_km: '10.00', duration_minutes: 55, date: '2026-06-09', share_token: 'tok2', username: 'user2', notes: null, created_at: '2026-06-09T08:00:00Z' }
        ]
      });

      const res = await request(app).get('/api/public/feed');

      expect(res.status).toBe(200);
      expect(res.body.activities).toHaveLength(2);
      expect(res.body.activities[0].pace_min_per_km).toBe('6.00');
      expect(res.body.limit).toBe(20);
      expect(res.body.offset).toBe(0);
    });

    it('should respect limit and offset parameters', async () => {
      mockPoolInstance.query.mockResolvedValueOnce({ rows: [] });

      const res = await request(app).get('/api/public/feed?limit=5&offset=10');

      expect(res.status).toBe(200);
      expect(res.body.limit).toBe(5);
      expect(res.body.offset).toBe(10);
    });

    it('should cap limit at 50', async () => {
      mockPoolInstance.query.mockResolvedValueOnce({ rows: [] });

      const res = await request(app).get('/api/public/feed?limit=100');

      expect(res.status).toBe(200);
      expect(res.body.limit).toBe(50);
    });
  });

  describe('GET /api/public/users/:username/stats', () => {
    it('should return user stats', async () => {
      mockPoolInstance.query.mockResolvedValueOnce({
        rows: [{
          total_runs: '5',
          total_distance_km: '25.50',
          total_duration_minutes: '150',
          avg_distance_km: '5.10',
          avg_duration_minutes: '30'
        }]
      });

      const res = await request(app).get('/api/public/users/testuser/stats');

      expect(res.status).toBe(200);
      expect(res.body.username).toBe('testuser');
      expect(res.body.total_runs).toBe('5');
    });

    it('should return 404 if no public activities for user', async () => {
      mockPoolInstance.query.mockResolvedValueOnce({
        rows: [{ total_runs: '0', total_distance_km: 0, total_duration_minutes: 0, avg_distance_km: 0, avg_duration_minutes: 0 }]
      });

      const res = await request(app).get('/api/public/users/nobody/stats');

      expect(res.status).toBe(404);
    });
  });
});
