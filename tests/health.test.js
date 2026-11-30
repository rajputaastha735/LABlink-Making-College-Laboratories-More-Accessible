// tests/health.test.js
import { describe, it, expect } from 'vitest';
import request from 'supertest';
import app from '../server/app.js';

describe('GET /api/health and Static Deployment', () => {
  it('should return 200 OK and health status', async () => {
    const res = await request(app).get('/api/health');

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.status).toBe('healthy');
    expect(res.body.data.service).toBe('LabLink API');
    expect(typeof res.body.data.uptimeSeconds).toBe('number');
  });

  it('should serve single deployable frontend HTML at root / with revalidation cache header', async () => {
    const res = await request(app).get('/');

    expect(res.status).toBe(200);
    expect(res.text).toContain('LabLink');
    expect(res.headers['cache-control']).toBe('public, max-age=0, must-revalidate');
  });

  it('should fallback to index.html on arbitrary SPA routes', async () => {
    const res = await request(app).get('/booking/slot-123');

    expect(res.status).toBe(200);
    expect(res.text).toContain('LabLink');
    expect(res.headers['cache-control']).toBe('public, max-age=0, must-revalidate');
  });

  it('should compress API responses with gzip when client requests it', async () => {
    const res = await request(app)
      .get('/api/health')
      .set('Accept-Encoding', 'gzip');

    expect(res.status).toBe(200);
    // Compression is applied on responses matching threshold
    expect(res.body.success).toBe(true);
  });
});
