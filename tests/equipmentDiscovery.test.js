// tests/equipmentDiscovery.test.js
import { describe, it, expect, beforeEach } from 'vitest';
import request from 'supertest';
import app from '../server/app.js';
import { store } from '../server/data/store.js';

describe('equipmentDiscovery Feature', () => {
  beforeEach(() => {
    store.reset();
  });

  it('should list all 20 seeded equipment items across 5 departments', async () => {
    const res = await request(app).get('/api/equipment');

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.total).toBe(20);
    expect(res.body.data.items.length).toBe(20);

    const depts = res.body.data.filters.departments;
    expect(depts).toContain('ECE');
    expect(depts).toContain('CSE');
    expect(depts).toContain('Mechanical');
    expect(depts).toContain('Chemistry');
    expect(depts).toContain('Physics');
  });

  it('should filter equipment by department', async () => {
    const res = await request(app).get('/api/equipment?department=CSE');

    expect(res.status).toBe(200);
    expect(res.body.data.items.length).toBe(4);
    expect(res.body.data.items.every(i => i.department === 'CSE')).toBe(true);
  });

  it('should filter equipment by availability status', async () => {
    const res = await request(app).get('/api/equipment?availability=Maintenance');

    expect(res.status).toBe(200);
    expect(res.body.data.items.every(i => i.status === 'Maintenance')).toBe(true);
  });

  it('should search equipment by keyword across name, specs, and tags', async () => {
    const res = await request(app).get('/api/equipment?q=oscilloscope');

    expect(res.status).toBe(200);
    expect(res.body.data.items.length).toBeGreaterThanOrEqual(1);
    expect(res.body.data.items[0].name.toLowerCase()).toContain('oscilloscope');
  });

  it('should retrieve single equipment details with active bookings', async () => {
    const res = await request(app).get('/api/equipment/eq-cse-01');

    expect(res.status).toBe(200);
    expect(res.body.data.id).toBe('eq-cse-01');
    expect(res.body.data.name).toContain('GPU');
    expect(typeof res.body.data.activeBookingsCount).toBe('number');
  });

  it('should return 404 for non-existent equipment', async () => {
    const res = await request(app).get('/api/equipment/eq-invalid-999');

    expect(res.status).toBe(404);
    expect(res.body.success).toBe(false);
  });
});
