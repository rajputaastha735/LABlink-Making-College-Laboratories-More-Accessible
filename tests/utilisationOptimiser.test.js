// tests/utilisationOptimiser.test.js
import { describe, it, expect, beforeEach } from 'vitest';
import request from 'supertest';
import app from '../server/app.js';
import { store } from '../server/data/store.js';

describe('utilisationOptimiser Feature & Admin Access Control', () => {
  beforeEach(() => {
    store.reset();
  });

  it('should restrict optimiser access: student role receives 403 Forbidden', async () => {
    const res = await request(app)
      .get('/api/optimiser')
      .set('x-user-role', 'student')
      .set('x-user-id', 'stu-01');

    expect(res.status).toBe(403);
    expect(res.body.success).toBe(false);
  });

  it('should restrict optimiser access: faculty role receives 403 Forbidden', async () => {
    const res = await request(app)
      .get('/api/optimiser')
      .set('x-user-role', 'faculty')
      .set('x-user-id', 'fac-01');

    expect(res.status).toBe(403);
    expect(res.body.success).toBe(false);
  });

  it('should allow admin role to retrieve utilisation metrics and department analytics', async () => {
    const res = await request(app)
      .get('/api/optimiser')
      .set('x-user-role', 'admin')
      .set('x-user-id', 'adm-01');

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);

    const { overview, departmentMetrics, equipmentMetrics, underusedEquipment, recommendations } = res.body.data;

    // Overview KPIs
    expect(overview.totalEquipmentCount).toBe(20);
    expect(typeof overview.averageCampusUtilisation).toBe('number');
    expect(typeof overview.underusedCount).toBe('number');

    // 5 Departments
    expect(departmentMetrics.length).toBe(5);
    const deptNames = departmentMetrics.map(d => d.department);
    expect(deptNames).toContain('ECE');
    expect(deptNames).toContain('CSE');
    expect(deptNames).toContain('Mechanical');
    expect(deptNames).toContain('Chemistry');
    expect(deptNames).toContain('Physics');

    // Equipment Metrics & Underused
    expect(equipmentMetrics.length).toBe(20);
    expect(Array.isArray(underusedEquipment)).toBe(true);

    // Strategic Actionable Recommendations
    expect(Array.isArray(recommendations)).toBe(true);
    expect(recommendations.length).toBeGreaterThan(0);
    expect(recommendations[0]).toHaveProperty('title');
    expect(recommendations[0]).toHaveProperty('description');
    expect(recommendations[0]).toHaveProperty('impact');
  });
});
