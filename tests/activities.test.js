const request = require('supertest');
const jwt = require('jsonwebtoken');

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

const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key-change-in-production';

function generateToken(userId = 1, username = 'testuser') {
  return jwt.sign({ id: userId, username }, JWT_SECRET, { expiresIn: '7d' });
}

describe('Activity Routes', () => {
  let token;

  beforeAll(() => {
    token = generateToken();
  });

  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('GET /api/activities', () => {
    it('should return user activities', async () => {
      mockPoolInstance.query.mockResolvedValueOnce({
        rows: [
          { id: 1, title: 'Morning Run', distance_km: 5, duration_minutes: 30, date: '2026-06-10' },
          { id: 2, title: 'Evening Jog', distance_km: 3, duration_minutes: 20, date: '2026-06-09' }
        ]
      });

      const res = await request(app)
        .get('/api/activities')
        .set('Authorization', `Bearer ${token}`);

      expect(res.status).toBe(200);
      expect(res.body).toHaveLength(2);
      expect(res.body[0].title).toBe('Morning Run');
    });

    it('should reject unauthenticated requests', async () => {
      const res = await request(app).get('/api/activities');
      expect(res.status).toBe(401);
    });

    it('should reject invalid tokens', async () => {
      const res = await request(app)
        .get('/api/activities')
        .set('Authorization', 'Bearer invalidtoken');
      expect(res.status).toBe(401);
    });
  });

  describe('POST /api/activities', () => {
    it('should create a new activity', async () => {
      const activity = {
        title: 'Morning Run',
        distance_km: 5.5,
        duration_minutes: 30,
        date: '2026-06-10',
        notes: 'Felt great!'
      };

      mockPoolInstance.query.mockResolvedValueOnce({
        rows: [{ id: 1, user_id: 1, ...activity, is_public: false, share_token: null }]
      });

      const res = await request(app)
        .post('/api/activities')
        .set('Authorization', `Bearer ${token}`)
        .send(activity);

      expect(res.status).toBe(201);
      expect(res.body.title).toBe('Morning Run');
      expect(res.body.distance_km).toBe(5.5);
    });

    it('should reject activity with missing required fields', async () => {
      const res = await request(app)
        .post('/api/activities')
        .set('Authorization', `Bearer ${token}`)
        .send({ title: 'Incomplete Run' });

      expect(res.status).toBe(400);
      expect(res.body.error).toContain('required');
    });
  });

  describe('DELETE /api/activities/:id', () => {
    it('should delete an activity', async () => {
      mockPoolInstance.query.mockResolvedValueOnce({ rowCount: 1, rows: [{ id: 1 }] });

      const res = await request(app)
        .delete('/api/activities/1')
        .set('Authorization', `Bearer ${token}`);

      expect(res.status).toBe(200);
      expect(res.body.message).toBe('Activity deleted');
    });

    it('should return 404 for non-existent activity', async () => {
      mockPoolInstance.query.mockResolvedValueOnce({ rowCount: 0, rows: [] });

      const res = await request(app)
        .delete('/api/activities/999')
        .set('Authorization', `Bearer ${token}`);

      expect(res.status).toBe(404);
    });
  });

  describe('POST /api/activities/:id/share', () => {
    it('should share an activity and return share URL', async () => {
      mockPoolInstance.query.mockResolvedValueOnce({ rowCount: 1, rows: [{ id: 1 }] });

      const res = await request(app)
        .post('/api/activities/1/share')
        .set('Authorization', `Bearer ${token}`);

      expect(res.status).toBe(200);
      expect(res.body.shareUrl).toMatch(/^\/shared\/[a-f0-9]+$/);
    });

    it('should return 404 if activity not found', async () => {
      mockPoolInstance.query.mockResolvedValueOnce({ rowCount: 0, rows: [] });

      const res = await request(app)
        .post('/api/activities/999/share')
        .set('Authorization', `Bearer ${token}`);

      expect(res.status).toBe(404);
    });
  });

  describe('POST /api/activities/:id/unshare', () => {
    it('should make activity private', async () => {
      mockPoolInstance.query.mockResolvedValueOnce({ rowCount: 1, rows: [{ id: 1 }] });

      const res = await request(app)
        .post('/api/activities/1/unshare')
        .set('Authorization', `Bearer ${token}`);

      expect(res.status).toBe(200);
      expect(res.body.message).toBe('Activity is now private');
    });
  });
});
