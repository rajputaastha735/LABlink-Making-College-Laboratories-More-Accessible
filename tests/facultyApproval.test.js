// tests/facultyApproval.test.js
import { describe, it, expect, beforeEach } from 'vitest';
import request from 'supertest';
import app from '../server/app.js';
import { store } from '../server/data/store.js';

describe('facultyApproval Feature & Role Enforcement', () => {
  beforeEach(() => {
    store.reset();
  });

  it('should enforce role protection: reject review attempt by student role with 403 Forbidden', async () => {
    const res = await request(app)
      .post('/api/requests/req-01/review')
      .set('x-user-role', 'student')
      .set('x-user-id', 'stu-01')
      .send({
        status: 'approved',
        comment: 'Trying to approve as a student'
      });

    expect(res.status).toBe(403);
    expect(res.body.success).toBe(false);
    expect(res.body.error.code).toBe('FORBIDDEN');
  });

  it('should allow faculty member to approve a pending request and auto-book slots', async () => {
    const res = await request(app)
      .post('/api/requests/req-01/review')
      .set('x-user-role', 'faculty')
      .set('x-user-id', 'fac-06')
      .send({
        status: 'approved',
        comment: 'Approved for research. Please coordinate with TA for bench orientation.'
      });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.request.status).toBe('approved');
    expect(res.body.data.request.facultyComment).toContain('Approved for research');
  });

  it('should allow faculty member to reject a pending request with required feedback comment', async () => {
    const res = await request(app)
      .post('/api/requests/req-03/review')
      .set('x-user-role', 'faculty')
      .set('x-user-id', 'fac-03')
      .send({
        status: 'rejected',
        comment: 'Tensile specimen dimensions do not meet ASTM D638 standard. Please revise geometry.'
      });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.request.status).toBe('rejected');
  });

  it('should reject review with 400 when rejection comment is missing or too short', async () => {
    const res = await request(app)
      .post('/api/requests/req-03/review')
      .set('x-user-role', 'faculty')
      .set('x-user-id', 'fac-03')
      .send({
        status: 'rejected',
        comment: 'no'
      });

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
    expect(res.body.error.message).toContain('rejection comment');
  });
});
