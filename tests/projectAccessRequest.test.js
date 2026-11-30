// tests/projectAccessRequest.test.js
import { describe, it, expect, beforeEach } from 'vitest';
import request from 'supertest';
import app from '../server/app.js';
import { store } from '../server/data/store.js';

describe('projectAccessRequest Feature', () => {
  beforeEach(() => {
    store.reset();
  });

  it('should successfully submit a valid project access request', async () => {
    const payload = {
      projectTitle: 'Low-power Edge Transformer Acceleration',
      description: 'Evaluating thermal profiles and quantized INT8 latency on Jetson Orin Nano for edge robotics.',
      deadline: '2026-12-15',
      equipmentId: 'eq-cse-02',
      facultyId: 'fac-02',
      preferredSlots: [
        { date: '2026-11-26', startTime: '10:00', endTime: '11:00' }
      ]
    };

    const res = await request(app)
      .post('/api/requests')
      .set('x-user-role', 'student')
      .set('x-user-id', 'stu-01')
      .send(payload);

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.projectTitle).toBe(payload.projectTitle);
    expect(res.body.data.status).toBe('pending');
    expect(res.body.data.studentId).toBe('stu-01');
    expect(res.body.data.facultyId).toBe('fac-02');
  });

  it('should reject request with short description or invalid deadline', async () => {
    const res = await request(app)
      .post('/api/requests')
      .set('x-user-role', 'student')
      .send({
        projectTitle: 'Valid Project Title',
        description: 'Too short',
        deadline: '2020-01-01', // Past deadline
        equipmentId: 'eq-cse-01',
        facultyId: 'fac-02',
        preferredSlots: [{ date: '2026-11-26', startTime: '10:00', endTime: '11:00' }]
      });

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });

  it('should reject request with missing preferred slots', async () => {
    const res = await request(app)
      .post('/api/requests')
      .set('x-user-role', 'student')
      .send({
        projectTitle: 'Valid Project Title Here',
        description: 'This is a sufficiently long description explaining experimental objectives.',
        deadline: '2026-12-30',
        equipmentId: 'eq-cse-01',
        facultyId: 'fac-02',
        preferredSlots: []
      });

    expect(res.status).toBe(400);
    expect(res.body.error.message).toContain('preferred lab time slot');
  });

  it('should list submitted requests', async () => {
    const res = await request(app).get('/api/requests');

    expect(res.status).toBe(200);
    expect(Array.isArray(res.body.data)).toBe(true);
    expect(res.body.data.length).toBeGreaterThan(0);
  });
});
